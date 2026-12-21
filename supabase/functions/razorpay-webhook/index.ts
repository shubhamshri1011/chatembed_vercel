import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

// HMAC-SHA256 (hex) using the built-in Web Crypto API: no external import needed.
async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const PLAN_LIMITS: Record<string, number> = { starter: 1000, growth: 5000, scale: 15000 };
const ONE_TIME_PRICES: Record<string, Record<string, number>> = {
  starter: { monthly: 999, yearly: 9990 },
  growth: { monthly: 2499, yearly: 24990 },
  scale: { monthly: 4999, yearly: 49990 },
};
const FREE_LIMIT = 100;
const GRACE_MS = 2 * 24 * 60 * 60 * 1000; // keep the plan 2 days past the paid period (renewal retries / webhook delay)

const ok = (body: unknown = { status: 'success' }) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  try {
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') || '';
    const keyId = Deno.env.get('RAZORPAY_KEY_ID') || '';
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET') || '';
    const signature = req.headers.get('x-razorpay-signature');
    const rawBody = await req.text();

    // 1. Verify signature. Fail closed: without the secret anyone could fake a payment.
    if (!webhookSecret) {
      console.error('RAZORPAY_WEBHOOK_SECRET is not set');
      return new Response(JSON.stringify({ error: 'Webhook not configured' }), { status: 500 });
    }
    if (!signature) return new Response(JSON.stringify({ error: 'Missing signature' }), { status: 400 });
    if ((await hmacSha256Hex(webhookSecret, rawBody)) !== signature) {
      return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), { status: 400 });
    }

    const payload = JSON.parse(rawBody);
    const event: string = payload.event;
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');

    const subEntity = payload.payload?.subscription?.entity;
    const payEntity = payload.payload?.payment?.entity;

    // Look up what a Razorpay plan id means. Plan, price and limits come from OUR table, never from the browser.
    const planFor = async (razorpayPlanId?: string) => {
      if (!razorpayPlanId) return null;
      const { data } = await supabase
        .from('razorpay_plans')
        .select('plan, billing_cycle, amount')
        .eq('razorpay_plan_id', razorpayPlanId)
        .maybeSingle();
      return data as { plan: string; billing_cycle: string; amount: number } | null;
    };

    // Partner commission: recurring, only for ACTIVE partners, never on their own payments.
    const giveCommission = async (userId: string, paymentRowId: string | undefined, amountRupees: number) => {
      const { data: partnerClient } = await supabase
        .from('partner_clients')
        .select('partner_id, partners(id, user_id, status, commission_rate)')
        .or(`client_id.eq.${userId},client_user_id.eq.${userId}`)
        .maybeSingle();
      const partner = (partnerClient as any)?.partners;
      if (partnerClient && partner && paymentRowId && partner.status === 'active' && partner.user_id !== userId) {
        const rate = Number(partner.commission_rate || 20);
        const commissionAmount = Math.round(amountRupees * rate) / 100;
        const { error: comErr } = await supabase.from('commissions').insert({
          partner_id: partnerClient.partner_id,
          payment_id: paymentRowId,
          amount: commissionAmount,
          commission_amount: commissionAmount,
          subscription_amount: amountRupees,
          commission_rate: rate,
          client_user_id: userId,
          status: 'pending',
        });
        if (comErr && !/duplicate|unique/i.test(comErr.message)) console.error('Commission insert failed:', comErr.message);
      }
    };

    // ── subscription.charged: first payment and every renewal ───────────────
    if (event === 'subscription.charged' && subEntity && payEntity) {
      const userId = subEntity.notes?.user_id;
      const planInfo = await planFor(subEntity.plan_id);
      if (!userId || !planInfo) {
        console.warn('subscription.charged ignored: unknown user or plan', subEntity.id);
        return ok({ status: 'ignored_unknown' });
      }
      const paidRupees = Math.round(Number(payEntity.amount || 0)) / 100;
      if (paidRupees !== planInfo.amount) {
        console.error(`Amount mismatch for ${payEntity.id}: paid ${paidRupees}, expected ${planInfo.amount}`);
        return ok({ status: 'ignored_amount_mismatch' });
      }

      // Idempotent: the same payment id is only ever processed once.
      const { data: paymentRecord, error: payError } = await supabase
        .from('payments')
        .insert({
          user_id: userId,
          razorpay_payment_id: payEntity.id,
          razorpay_order_id: payEntity.order_id || null,
          razorpay_subscription_id: subEntity.id,
          plan: planInfo.plan,
          billing_type: planInfo.billing_cycle,
          amount: planInfo.amount,
          currency: 'INR',
          status: 'success',
        })
        .select('id')
        .single();
      if (payError) {
        if (/duplicate|unique/i.test(payError.message)) return ok({ status: 'duplicate' });
        console.error('payments insert failed:', payError.message);
        return new Response(JSON.stringify({ error: 'db_error' }), { status: 500 }); // Razorpay will retry
      }

      const periodEnd = subEntity.current_end ? subEntity.current_end * 1000 : Date.now() + 31 * 86400000;
      await supabase
        .from('profiles')
        .update({
          plan: planInfo.plan,
          plan_status: 'active',
          convos_limit: PLAN_LIMITS[planInfo.plan] ?? 1000,
          convos_used: 0, // usage resets every paid cycle
          razorpay_subscription_id: subEntity.id,
          razorpay_id: payEntity.id,
          billing_cycle: planInfo.billing_cycle,
          plan_expires_at: new Date(periodEnd + GRACE_MS).toISOString(),
          cancel_at_period_end: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      await giveCommission(userId, paymentRecord?.id, planInfo.amount);
      return ok();
    }

    // ── subscription ended (customer cancelled, finished, or payments kept failing) ──
    if (['subscription.cancelled', 'subscription.completed', 'subscription.halted'].includes(event) && subEntity) {
      const userId = subEntity.notes?.user_id;
      if (!userId) return ok({ status: 'ignored_unknown' });
      const { data: profile } = await supabase
        .from('profiles')
        .select('razorpay_subscription_id, plan_expires_at')
        .eq('id', userId)
        .maybeSingle();
      // Ignore events for an older subscription that is no longer the current one.
      if (!profile || profile.razorpay_subscription_id !== subEntity.id) return ok({ status: 'ignored_stale' });

      const paidUntil = profile.plan_expires_at ? new Date(profile.plan_expires_at).getTime() : 0;
      const downgradeNow = event === 'subscription.halted' || paidUntil <= Date.now();
      if (downgradeNow) {
        await supabase.from('profiles').update({
          plan: 'free_trial',
          plan_status: event === 'subscription.halted' ? 'payment_failed' : 'cancelled',
          convos_limit: FREE_LIMIT,
          plan_expires_at: null,
          cancel_at_period_end: false,
          razorpay_subscription_id: null,
          updated_at: new Date().toISOString(),
        }).eq('id', userId);
      } else {
        // Paid period still running: keep the plan until it ends (plan_expires_at is enforced by the chat function).
        await supabase.from('profiles').update({ plan_status: 'cancelled', cancel_at_period_end: true }).eq('id', userId);
      }
      return ok();
    }

    // ── payment.captured: one-time payment (UPI / QR / card) made through create-order ──
    // Subscription payments also fire payment.captured; those are handled by subscription.charged, so skip them.
    if (event === 'payment.captured' && payEntity && payEntity.order_id && !payEntity.subscription_id && !payEntity.invoice_id) {
      if (!keyId || !keySecret) { console.error('Razorpay keys missing'); return new Response(JSON.stringify({ error: 'not_configured' }), { status: 500 }); }
      // Read the order from Razorpay itself, so notes and amount cannot be faked.
      const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(payEntity.order_id)}`, {
        headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`) },
      });
      if (!orderRes.ok) { console.error('order fetch failed', orderRes.status); return new Response(JSON.stringify({ error: 'order_fetch_failed' }), { status: 500 }); }
      const order = await orderRes.json();
      const n = order.notes || {};
      if (n.kind !== 'one_time') return ok({ status: 'ignored_not_ours' });
      const userId: string = n.user_id;
      const plan: string = n.plan;
      const cycle: string = n.billing === 'yearly' ? 'yearly' : 'monthly';
      const price = ONE_TIME_PRICES[plan]?.[cycle];
      if (!userId || !price) return ok({ status: 'ignored_unknown' });
      const paidRupees = Math.round(Number(payEntity.amount || 0)) / 100;
      if (paidRupees !== price || Number(order.amount) / 100 !== price) {
        console.error(`One-time amount mismatch ${payEntity.id}: paid ${paidRupees}, order ${Number(order.amount) / 100}, expected ${price}`);
        return ok({ status: 'ignored_amount_mismatch' });
      }

      const { data: paymentRecord, error: payError } = await supabase
        .from('payments')
        .insert({
          user_id: userId,
          razorpay_payment_id: payEntity.id,
          razorpay_order_id: payEntity.order_id,
          razorpay_subscription_id: null,
          plan,
          billing_type: cycle,
          amount: price,
          currency: 'INR',
          status: 'success',
        })
        .select('id')
        .single();
      if (payError) {
        if (/duplicate|unique/i.test(payError.message)) return ok({ status: 'duplicate' });
        console.error('payments insert failed:', payError.message);
        return new Response(JSON.stringify({ error: 'db_error' }), { status: 500 });
      }

      // Renewing the same plan adds a period on top of the time still left; a new plan starts now.
      const { data: prof } = await supabase.from('profiles').select('plan, plan_expires_at').eq('id', userId).maybeSingle();
      const leftUntil = prof?.plan_expires_at ? new Date(prof.plan_expires_at).getTime() - GRACE_MS : 0;
      const base = prof?.plan === plan && leftUntil > Date.now() ? leftUntil : Date.now();
      const periodEnd = base + (cycle === 'yearly' ? 365 : 30) * 86400000;
      await supabase.from('profiles').update({
        plan,
        plan_status: 'active',
        convos_limit: PLAN_LIMITS[plan] ?? 1000,
        convos_used: 0,
        razorpay_subscription_id: null, // no autopay
        razorpay_id: payEntity.id,
        billing_cycle: cycle,
        plan_expires_at: new Date(periodEnd + GRACE_MS).toISOString(),
        cancel_at_period_end: false,
        updated_at: new Date().toISOString(),
      }).eq('id', userId);
      await giveCommission(userId, paymentRecord?.id, price);
      return ok();
    }

    // ── Refunds ──────────────────────────────────────────────
    if (event === 'refund.processed' || event === 'refund.created') {
      const refund = payload.payload?.refund?.entity;
      const paymentId = refund?.payment_id;
      if (paymentId) {
        const { data: paymentRecord } = await supabase
          .from('payments')
          .select('id, user_id, razorpay_subscription_id, amount')
          .eq('razorpay_payment_id', paymentId)
          .maybeSingle();

        if (paymentRecord) {
          await supabase.from('payments').update({ status: 'refunded' }).eq('id', paymentRecord.id);
          await supabase.from('commissions')
            .update({ status: 'cancelled', payout_ref: 'REVERSED_DUE_TO_REFUND' })
            .eq('payment_id', paymentRecord.id)
            .neq('status', 'paid');

          // A full refund ends the plan right away and stops further autopay (best effort).
          const fullRefund = Number(refund?.amount || 0) / 100 >= paymentRecord.amount;
          if (fullRefund && !paymentRecord.razorpay_subscription_id) {
            // One-time payment: end the plan only if this was the latest payment.
            await supabase.from('profiles').update({
              plan: 'free_trial', plan_status: 'refunded', convos_limit: FREE_LIMIT, plan_expires_at: null,
              cancel_at_period_end: false, updated_at: new Date().toISOString(),
            }).eq('id', paymentRecord.user_id).eq('razorpay_id', paymentId).is('razorpay_subscription_id', null);
          } else if (fullRefund) {
            const { data: profile } = await supabase
              .from('profiles').select('razorpay_subscription_id').eq('id', paymentRecord.user_id).maybeSingle();
            if (profile?.razorpay_subscription_id && profile.razorpay_subscription_id === paymentRecord.razorpay_subscription_id) {
              await supabase.from('profiles').update({
                plan: 'free_trial', plan_status: 'refunded', convos_limit: FREE_LIMIT, plan_expires_at: null,
                cancel_at_period_end: false, razorpay_subscription_id: null, updated_at: new Date().toISOString(),
              }).eq('id', paymentRecord.user_id);
              if (keyId && keySecret) {
                await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(paymentRecord.razorpay_subscription_id)}/cancel`, {
                  method: 'POST',
                  headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`), 'Content-Type': 'application/json' },
                  body: JSON.stringify({ cancel_at_cycle_end: 0 }),
                }).catch((e) => console.error('cancel after refund failed', e));
              }
            }
          }
        }
      }
      return ok();
    }

    // Everything else (payment.captured, subscription.activated, ...) needs no action.
    return ok({ status: 'ignored_event', event });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
});
