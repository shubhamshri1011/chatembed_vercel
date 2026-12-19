import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { corsHeaders } from '../_shared/cors.ts';

const PLAN_LIMITS: Record<string, number> = {
  free_trial: 100,
  starter: 1000,
  growth: 5000,
  pro: 15000,
  agency: 50000,
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const supabase    = createClient(supabaseUrl, serviceKey);

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt);
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify admin status
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (!profile?.is_admin) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ── Action: CHANGE USER PLAN ──
    if (action === 'change_plan') {
      const { target_user_id, plan, convos_limit } = body;
      if (!target_user_id || !plan) {
        return new Response(JSON.stringify({ error: 'target_user_id and plan required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const limit = convos_limit || PLAN_LIMITS[plan.toLowerCase()] || 1000;

      const { data: updated, error: updErr } = await supabase
        .from('profiles')
        .update({
          plan,
          convos_limit: limit,
          updated_at: new Date().toISOString(),
        })
        .eq('id', target_user_id)
        .select()
        .single();

      if (updErr) {
        return new Response(JSON.stringify({ error: updErr.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify({ status: 'success', profile: updated }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── Action: UPDATE PARTNER STATUS ──
    if (action === 'update_partner') {
      const { partner_id, status } = body;
      if (!partner_id || !status) {
        return new Response(JSON.stringify({ error: 'partner_id and status required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: updatedPartner, error: pErr } = await supabase
        .from('partners')
        .update({
          status,
          approved_at: status === 'active' ? new Date().toISOString() : null,
          approved_by: status === 'active' ? user.id : null,
        })
        .eq('id', partner_id)
        .select()
        .single();

      if (pErr) {
        return new Response(JSON.stringify({ error: pErr.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify({ status: 'success', partner: updatedPartner }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── Partner payouts ──
    // Commissions stay "pending" for HOLD_DAYS (refund window), then become payable.
    const HOLD_DAYS = 7;
    const MIN_PAYOUT = 500;
    const ok = (d: unknown, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const amt = (c: any) => Number(c.commission_amount ?? c.amount ?? 0);

    if (action === 'partner_balances') {
      const cutoff = Date.now() - HOLD_DAYS * 864e5;
      const { data: rows, error: e1 } = await supabase.from('commissions').select('partner_id,status,created_at,commission_amount,amount');
      if (e1) return ok({ error: e1.message }, 500);
      const out: Record<string, { payable: number; holding: number; paid: number }> = {};
      for (const c of rows || []) {
        const b = (out[c.partner_id] ||= { payable: 0, holding: 0, paid: 0 });
        if (c.status === 'paid') b.paid += amt(c);
        else if (c.status === 'pending') {
          if (new Date(c.created_at).getTime() <= cutoff) b.payable += amt(c); else b.holding += amt(c);
        }
      }
      return ok({ status: 'success', balances: out, hold_days: HOLD_DAYS, min_payout: MIN_PAYOUT });
    }

    if (action === 'pay_partner') {
      const { partner_id, reference, force } = body;
      if (!partner_id || !reference || String(reference).trim().length < 4) {
        return ok({ error: 'partner_id and a payment reference (UTR / transaction id) are required' }, 400);
      }
      const { data: partner } = await supabase.from('partners').select('id,status,payout_details').eq('id', partner_id).maybeSingle();
      if (!partner) return ok({ error: 'Partner not found' }, 404);
      const details = (partner as any).payout_details || {};
      if (!details.upi_id) return ok({ error: 'Partner has not added UPI details yet' }, 400);

      const cutoffIso = new Date(Date.now() - HOLD_DAYS * 864e5).toISOString();
      const { data: due, error: e2 } = await supabase.from('commissions')
        .select('id,commission_amount,amount').eq('partner_id', partner_id).eq('status', 'pending').lte('created_at', cutoffIso);
      if (e2) return ok({ error: e2.message }, 500);
      const total = Math.round((due || []).reduce((a: number, c: any) => a + amt(c), 0) * 100) / 100;
      if (!due || due.length === 0 || total <= 0) return ok({ error: 'Nothing payable yet' }, 400);
      if (total < MIN_PAYOUT && !force) return ok({ error: `Minimum payout is ₹${MIN_PAYOUT} (payable now: ₹${total})` }, 400);

      const { data: payout, error: e3 } = await supabase.from('partner_payouts').insert({
        partner_id, amount: total, method: 'upi', reference: String(reference).trim(), details, paid_by: user.id,
      }).select('id').single();
      if (e3) return ok({ error: e3.message }, 500);

      const { error: e4 } = await supabase.from('commissions')
        .update({ status: 'paid', paid_at: new Date().toISOString(), payout_ref: String(reference).trim(), payout_id: payout.id })
        .in('id', due.map((c: any) => c.id));
      if (e4) return ok({ error: 'Payout saved but commissions not marked: ' + e4.message }, 500);
      return ok({ status: 'success', amount: total, commissions: due.length, payout_id: payout.id });
    }

    return new Response(JSON.stringify({ error: 'Invalid admin action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
