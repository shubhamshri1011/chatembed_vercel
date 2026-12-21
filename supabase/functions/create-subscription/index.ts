import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { corsHeaders } from '../_shared/cors.ts';

// Server-side source of truth for prices (INR, rupees). The browser never sends an amount.
const PLANS: Record<string, { name: string; monthly: number; yearly: number; convos: number }> = {
  starter: { name: 'Starter', monthly: 999, yearly: 9990, convos: 1000 },
  growth: { name: 'Growth', monthly: 2499, yearly: 24990, convos: 5000 },
  scale: { name: 'Scale', monthly: 4999, yearly: 49990, convos: 15000 },
};
// How many billing cycles the autopay mandate covers (customer can cancel anytime).
const TOTAL_COUNT: Record<string, number> = { monthly: 60, yearly: 5 };

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const keyId = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';
    if (!keyId || !keySecret) return json({ error: 'Payments are not configured yet.' }, 503);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Please sign in first.' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: 'Invalid session. Please sign in again.' }, 401);

    const body = await req.json().catch(() => ({}));
    const plan = String(body.plan || '').toLowerCase();
    const billing = body.billing === 'yearly' ? 'yearly' : 'monthly';
    const cfg = PLANS[plan];
    if (!cfg) return json({ error: 'Invalid plan' }, 400);
    const amount = cfg[billing]; // rupees

    const admin = createClient(supabaseUrl, serviceKey);
    const rzp = (path: string, method: string, payload?: unknown) =>
      fetch(`https://api.razorpay.com/v1${path}`, {
        method,
        headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`), 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : undefined,
      });

    // Block a second active subscription (cancel the current one first).
    const { data: profile } = await admin
      .from('profiles')
      .select('plan, plan_status, plan_expires_at, razorpay_subscription_id, cancel_at_period_end')
      .eq('id', user.id)
      .maybeSingle();
    const stillActive = profile?.razorpay_subscription_id && profile.plan_expires_at &&
      new Date(profile.plan_expires_at).getTime() > Date.now() &&
      ['active', 'cancelled'].includes(profile.plan_status || '');
    if (stillActive && !profile?.cancel_at_period_end) {
      return json({ error: 'You already have an active subscription. Cancel it from Billing first to switch plans.' }, 409);
    }
    if (stillActive && profile?.cancel_at_period_end) {
      return json({ error: 'Your current plan is already cancelled and runs until ' + new Date(profile.plan_expires_at).toLocaleDateString('en-IN') + '. You can subscribe again after that date.' }, 409);
    }

    // Find or create the Razorpay plan for (plan, billing)
    let { data: planRow } = await admin
      .from('razorpay_plans')
      .select('razorpay_plan_id, amount')
      .eq('plan', plan)
      .eq('billing_cycle', billing)
      .maybeSingle();

    if (!planRow || planRow.amount !== amount) {
      const res = await rzp('/plans', 'POST', {
        period: billing === 'yearly' ? 'yearly' : 'monthly',
        interval: 1,
        item: { name: `EmbedEase ${cfg.name} (${billing})`, amount: amount * 100, currency: 'INR' },
        notes: { plan, billing },
      });
      const created = await res.json();
      if (!res.ok) return json({ error: created?.error?.description || 'Could not create plan' }, 502);
      const { error: upErr } = await admin.from('razorpay_plans').upsert({
        plan, billing_cycle: billing, amount, razorpay_plan_id: created.id,
      });
      if (upErr) return json({ error: 'Could not save plan: ' + upErr.message }, 500);
      planRow = { razorpay_plan_id: created.id, amount };
    }

    // Create the subscription (this is the autopay mandate the customer approves in checkout)
    const subRes = await rzp('/subscriptions', 'POST', {
      plan_id: planRow.razorpay_plan_id,
      total_count: TOTAL_COUNT[billing],
      quantity: 1,
      customer_notify: 1,
      notes: { user_id: user.id, plan, billing, email: user.email || '' },
    });
    const sub = await subRes.json();
    if (!subRes.ok) return json({ error: sub?.error?.description || 'Could not start subscription' }, 502);

    return json({
      subscription_id: sub.id,
      key_id: keyId,
      plan,
      plan_name: cfg.name,
      billing,
      amount,
      email: user.email || '',
    });
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
});
