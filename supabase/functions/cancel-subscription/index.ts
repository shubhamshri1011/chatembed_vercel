import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { corsHeaders } from '../_shared/cors.ts';

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Stops autopay. The customer keeps their plan until the end of the period they already paid for.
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

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: profile } = await admin
      .from('profiles')
      .select('razorpay_subscription_id, plan_expires_at, cancel_at_period_end')
      .eq('id', user.id)
      .maybeSingle();

    const subId = profile?.razorpay_subscription_id;
    if (!subId) return json({ error: 'You do not have an active subscription.' }, 400);
    if (profile?.cancel_at_period_end) return json({ status: 'already_cancelled', plan_expires_at: profile.plan_expires_at });

    const res = await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subId)}/cancel`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`), 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancel_at_cycle_end: 1 }),
    });
    const out = await res.json();
    // If Razorpay already cancelled it, treat as success so the UI stays in sync.
    const alreadyDone = /already|cancel/i.test(out?.error?.description || '');
    if (!res.ok && !alreadyDone) return json({ error: out?.error?.description || 'Could not cancel. Please contact support.' }, 502);

    await admin.from('profiles').update({ cancel_at_period_end: true, plan_status: 'cancelled' }).eq('id', user.id);
    return json({ status: 'cancelled', plan_expires_at: profile?.plan_expires_at });
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
});
