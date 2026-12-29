import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

// CORS inlined so this file can be pasted into the Supabase dashboard as a single file.
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/* (ORDERS-LIB-START) */
// Live order lookup for online stores. Providers: Shopify, WooCommerce, or a custom endpoint.
// The credential is only ever read here, on the server.
type OrderInteg = { provider: string; store_url: string; credential: string | null };
type OrderSummary = {
  order_number: string;
  placed_on: string | null;
  payment_status: string | null;
  order_status: string | null;
  items: string[];
  total: string | null;
  shipments: { company: string | null; tracking_number: string | null; tracking_url: string | null; status: string | null }[];
  note?: string;
};
type OrderResult = { kind: 'ok'; order: OrderSummary } | { kind: 'not_found' } | { kind: 'error'; reason: string };

// Only public https hosts are allowed (blocks localhost, IP addresses and internal names).
function safeStoreUrl(raw: string, provider: string): URL | null {
  let u: URL;
  try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  if (u.port && u.port !== '443') return null;
  const h = u.hostname.toLowerCase();
  if (!h.includes('.') || /^[\d.]+$/.test(h) || h.includes(':') || h === 'localhost') return null;
  if (/(\.local|\.internal|\.localhost|\.lan|\.home|\.corp)$/.test(h)) return null;
  if (provider === 'shopify' && !h.endsWith('.myshopify.com')) return null;
  return u;
}

async function hostIsPublic(host: string): Promise<boolean> {
  // Best effort: refuse hosts that resolve to private / loopback addresses. If DNS lookup is not permitted here, skip.
  try {
    const recs = await (Deno as any).resolveDns(host, 'A');
    for (const ip of recs as string[]) {
      const [a, b] = ip.split('.').map(Number);
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) return false;
    }
  } catch { /* not available */ }
  return true;
}

const digitsOnly = (s: unknown) => String(s || '').replace(/\D/g, '');
const last10 = (s: unknown) => digitsOnly(s).slice(-10);

function contactMatches(contact: string, emails: unknown[], phones: unknown[]): boolean {
  const c = String(contact || '').trim().toLowerCase();
  if (!c) return false;
  if (c.includes('@')) return emails.some((e) => String(e || '').trim().toLowerCase() === c);
  const p = last10(c);
  return p.length === 10 && phones.some((x) => last10(x) === p);
}

async function orderFetch(url: string, headers: Record<string, string>): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    return await fetch(url, { headers: { Accept: 'application/json', ...headers }, redirect: 'manual', signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

const orderMoney = (amt: unknown, cur: unknown) => (amt === null || amt === undefined || amt === '' ? null : `${cur === 'INR' || !cur ? '₹' : cur + ' '}${amt}`);

async function lookupOrder(integ: OrderInteg, orderRef: string, contact: string): Promise<OrderResult> {
  const base = safeStoreUrl(integ.store_url, integ.provider);
  if (!base) return { kind: 'error', reason: 'invalid_store_url' };
  if (!(await hostIsPublic(base.hostname))) return { kind: 'error', reason: 'invalid_store_url' };
  const ref = String(orderRef || '').trim().replace(/^#/, '').slice(0, 40);
  if (!ref || !/^[A-Za-z0-9._-]+$/.test(ref)) return { kind: 'not_found' };
  try {
    if (integ.provider === 'shopify') {
      if (!integ.credential) return { kind: 'error', reason: 'no_credential' };
      for (const name of [`#${ref}`, ref]) {
        const url = `https://${base.hostname}/admin/api/2024-10/orders.json?status=any&limit=3&name=${encodeURIComponent(name)}`;
        const r = await orderFetch(url, { 'X-Shopify-Access-Token': integ.credential });
        if (r.status === 401 || r.status === 403) return { kind: 'error', reason: 'auth_failed' };
        if (!r.ok) return { kind: 'error', reason: 'http_' + r.status };
        const j: any = await r.json();
        const o = (j.orders || []).find((x: any) => String(x.name || '').replace(/^#/, '').toLowerCase() === ref.toLowerCase());
        if (!o) continue;
        const emails = [o.email, o.contact_email, o.customer?.email];
        const phones = [o.phone, o.shipping_address?.phone, o.billing_address?.phone, o.customer?.phone];
        if (!contactMatches(contact, emails, phones)) return { kind: 'not_found' };
        const fulfilled = o.cancelled_at ? 'cancelled' : o.fulfillment_status === 'fulfilled' ? 'shipped' : o.fulfillment_status === 'partial' ? 'partly shipped' : 'not shipped yet';
        return {
          kind: 'ok',
          order: {
            order_number: String(o.name || ref),
            placed_on: o.created_at ? String(o.created_at).slice(0, 10) : null,
            payment_status: o.financial_status || null,
            order_status: fulfilled,
            items: (o.line_items || []).slice(0, 8).map((li: any) => `${li.quantity} x ${li.title}`),
            total: orderMoney(o.total_price, o.currency),
            shipments: (o.fulfillments || []).slice(0, 4).map((f: any) => ({
              company: f.tracking_company || null,
              tracking_number: f.tracking_number || null,
              tracking_url: f.tracking_url || null,
              status: f.shipment_status || f.status || null,
            })),
          },
        };
      }
      return { kind: 'not_found' };
    }

    if (integ.provider === 'woocommerce') {
      if (!integ.credential || !integ.credential.includes(':')) return { kind: 'error', reason: 'no_credential' };
      if (!/^\d+$/.test(ref)) return { kind: 'not_found' };
      const url = `https://${base.hostname}${base.pathname.replace(/\/+$/, '')}/wp-json/wc/v3/orders/${ref}`;
      const r = await orderFetch(url, { Authorization: 'Basic ' + btoa(integ.credential) });
      if (r.status === 404) return { kind: 'not_found' };
      if (r.status === 401 || r.status === 403) return { kind: 'error', reason: 'auth_failed' };
      if (!r.ok) return { kind: 'error', reason: 'http_' + r.status };
      const o: any = await r.json();
      if (!contactMatches(contact, [o.billing?.email], [o.billing?.phone, o.shipping?.phone])) return { kind: 'not_found' };
      let ship: OrderSummary['shipments'] = [];
      const meta = (o.meta_data || []).find((m: any) => m.key === '_wc_shipment_tracking_items');
      if (meta && Array.isArray(meta.value)) {
        ship = meta.value.slice(0, 4).map((t: any) => ({
          company: t.tracking_provider || t.custom_tracking_provider || null,
          tracking_number: t.tracking_number || null,
          tracking_url: t.custom_tracking_link || null,
          status: null,
        }));
      }
      return {
        kind: 'ok',
        order: {
          order_number: String(o.number || o.id),
          placed_on: o.date_created ? String(o.date_created).slice(0, 10) : null,
          payment_status: o.date_paid ? 'paid' : null,
          order_status: o.status || null,
          items: (o.line_items || []).slice(0, 8).map((li: any) => `${li.quantity} x ${li.name}`),
          total: orderMoney(o.total, o.currency),
          shipments: ship,
        },
      };
    }

    if (integ.provider === 'custom') {
      // The store's own endpoint does the verification: GET <url>?order_id=..&contact=..
      const u = new URL(base.toString());
      u.searchParams.set('order_id', ref);
      u.searchParams.set('contact', contact);
      const r = await orderFetch(u.toString(), integ.credential ? { Authorization: 'Bearer ' + integ.credential } : {});
      if (r.status === 404) return { kind: 'not_found' };
      if (r.status === 401 || r.status === 403) return { kind: 'error', reason: 'auth_failed' };
      if (!r.ok) return { kind: 'error', reason: 'http_' + r.status };
      const txt = (await r.text()).slice(0, 2000);
      let j: any = null;
      try { j = JSON.parse(txt); } catch { /* plain text */ }
      if (j && (j.found === false || j.error)) return { kind: 'not_found' };
      return {
        kind: 'ok',
        order: { order_number: ref, placed_on: null, payment_status: null, order_status: null, items: [], total: null, shipments: [], note: txt },
      };
    }
  } catch (e: any) {
    return { kind: 'error', reason: e?.name === 'AbortError' ? 'timeout' : 'fetch_failed' };
  }
  return { kind: 'error', reason: 'unknown_provider' };
}
/* (ORDERS-LIB-END) */

// Store connection settings for live order tracking. Verify JWT: ON.
// actions: get | save | test | remove   (always for one of the caller's own bots)
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(jwt);
    const user = u?.user;
    if (!user) return reply({ error: 'Invalid session. Please sign in again.' }, 401);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const botId = String(body.bot_id || '');
    const { data: bot } = await admin.from('bots').select('id, user_id, business_type').eq('id', botId).maybeSingle();
    if (!bot || bot.user_id !== user.id) return reply({ error: 'Bot not found' }, 404);

    const { data: cur } = await admin
      .from('order_integrations')
      .select('provider, store_url, credential, enabled')
      .eq('bot_id', botId)
      .maybeSingle();

    if (action === 'get') {
      return reply({
        connected: !!cur,
        provider: cur?.provider || null,
        store_url: cur?.store_url || '',
        enabled: cur ? !!cur.enabled : false,
        secret_set: !!cur?.credential,
      });
    }

    if (action === 'remove') {
      await admin.from('order_integrations').delete().eq('bot_id', botId);
      return reply({ ok: true });
    }

    if (action === 'save' || action === 'test') {
      const provider = String(body.provider || cur?.provider || '');
      if (!['shopify', 'woocommerce', 'custom'].includes(provider)) return reply({ error: 'Choose Shopify, WooCommerce or Custom.' }, 400);
      let storeUrl = String(body.store_url || cur?.store_url || '').trim();
      if (storeUrl && !/^https?:\/\//i.test(storeUrl)) storeUrl = 'https://' + storeUrl;
      if (provider === 'shopify') {
        const x = safeStoreUrl(storeUrl, 'shopify');
        if (x) storeUrl = 'https://' + x.hostname;
      }
      if (!safeStoreUrl(storeUrl, provider)) {
        return reply({
          error: provider === 'shopify'
            ? 'Enter your Shopify admin domain, like yourstore.myshopify.com.'
            : 'Enter a valid https:// address for your store.',
        }, 400);
      }
      let credential = typeof body.credential === 'string' ? body.credential.trim() : '';
      if (!credential) credential = cur?.credential || '';
      if (provider !== 'custom' && !credential) return reply({ error: 'Please enter the access key for your store.' }, 400);
      if (provider === 'woocommerce' && !credential.includes(':')) {
        return reply({ error: 'For WooCommerce enter the key and secret like this: ck_xxx:cs_xxx' }, 400);
      }
      if (credential.length > 500) return reply({ error: 'Access key is too long.' }, 400);

      if (action === 'test') {
        // Checks that the store accepts the key. Uses an order number that almost certainly does not exist.
        const r = await lookupOrder({ provider, store_url: storeUrl, credential }, '1', 'test@example.com');
        if (r.kind === 'error') {
          const msg: Record<string, string> = {
            auth_failed: 'The store rejected this key. Check the key and its permissions (it must be allowed to read orders).',
            invalid_store_url: 'This store address is not allowed.',
            timeout: 'The store did not respond in time.',
            no_credential: 'Please enter the access key.',
          };
          return reply({ ok: false, error: msg[r.reason] || 'Could not reach the store (' + r.reason + ').' });
        }
        return reply({ ok: true });
      }

      const enabled = body.enabled === false ? false : true;
      const { error } = await admin.from('order_integrations').upsert(
        { bot_id: botId, user_id: user.id, provider, store_url: storeUrl, credential: credential || null, enabled, updated_at: new Date().toISOString() },
        { onConflict: 'bot_id' },
      );
      if (error) return reply({ error: 'Could not save. Please try again.' }, 500);
      return reply({ ok: true });
    }

    if (action === 'toggle') {
      if (!cur) return reply({ error: 'Connect your store first.' }, 400);
      await admin.from('order_integrations').update({ enabled: body.enabled !== false, updated_at: new Date().toISOString() }).eq('bot_id', botId);
      return reply({ ok: true });
    }

    return reply({ error: 'Unknown action' }, 400);
  } catch (e: any) {
    console.error('[order-settings]', e);
    return reply({ error: 'Something went wrong.' }, 500);
  }
});
