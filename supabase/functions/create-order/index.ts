import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { corsHeaders } from '../_shared/cors.ts';

// One-time payment (UPI / QR / cards / netbanking) for ONE billing period. No autopay: the customer renews manually.
// Server-side source of truth for prices (INR, rupees). The browser never sends an amount.
const PLANS: Record<string, { name: string; monthly: number; yearly: number }> = {
  starter: { name: 'Starter', monthly: 999, yearly: 9990 },
  growth: { name: 'Growth', monthly: 2499, yearly: 24990 },
  scale: { name: 'Scale', monthly: 4999, yearly: 49990 },
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const keyId = Deno.env.get('RAZORPAY_KEY_ID') ?? '';
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? '';
    if (!keyId || !keySecret) return json({ error: 'Payments are not configured yet.' }, 503);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Please sign in first.' }, 401);
    const admin = createClient(supabaseUrl, serviceKey);
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    const { data: { user }, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !user) { console.error('auth failed', userErr?.message); return json({ error: 'Invalid session. Please sign in again.' }, 401); }

    const body = await req.json().catch(() => ({}));
    const plan = String(body.plan || '').toLowerCase();
    const billing = body.billing === 'yearly' ? 'yearly' : 'monthly';
    const cfg = PLANS[plan];
    if (!cfg) return json({ error: 'Invalid plan' }, 400);
    const amount = cfg[billing]; // rupees

    const { data: profile } = await admin
      .from('profiles')
      .select('plan, plan_status, plan_expires_at, razorpay_subscription_id')
      .eq('id', user.id)
      .maybeSingle();
    const running = profile?.plan_expires_at && new Date(profile.plan_expires_at).getTime() > Date.now() &&
      ['active', 'cancelled'].includes(profile.plan_status || '') && profile.plan !== 'free_trial';
    if (running && profile?.razorpay_subscription_id) {
      return json({ error: 'You already have an autopay subscription. Cancel it from Billing first.' }, 409);
    }
    if (running && profile?.plan !== plan) {
      return json({ error: 'Your current plan is paid until ' + new Date(profile!.plan_expires_at as string).toLocaleDateString('en-IN') + '. You can switch plans after that date.' }, 409);
    }

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount * 100, // paise
        currency: 'INR',
        receipt: ('ee_' + user.id.slice(0, 8) + '_' + Date.now()).slice(0, 40),
        notes: { kind: 'one_time', user_id: user.id, plan, billing },
      }),
    });
    const order = await res.json().catch(() => ({}));
    if (!res.ok || !order.id) {
      console.error('Razorpay order failed', res.status, JSON.stringify(order));
      return json({ error: order?.error?.description || 'Could not start the payment. Please try again.' }, 502);
    }
    return json({ order_id: order.id, key_id: keyId, amount: order.amount, currency: 'INR', plan, plan_name: cfg.name, billing, email: user.email });
  } catch (err: any) {
    console.error('create-order error', err?.message);
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
});
