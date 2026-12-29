-- Live order tracking: one store connection per bot.
-- The credential is never readable from the browser: RLS is on and there are no policies,
-- so only the Edge Functions (service role) can read or write this table.
CREATE TABLE IF NOT EXISTS public.order_integrations (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id      uuid NOT NULL UNIQUE REFERENCES public.bots(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider    text NOT NULL,
  store_url   text NOT NULL,
  credential  text,
  enabled     boolean NOT NULL DEFAULT true,
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE public.order_integrations DROP CONSTRAINT IF EXISTS order_integrations_provider_check;
ALTER TABLE public.order_integrations
  ADD CONSTRAINT order_integrations_provider_check CHECK (provider IN ('shopify', 'woocommerce', 'custom'));

ALTER TABLE public.order_integrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.order_integrations FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS events_order_lookup_idx ON public.events (bot_id, name, created_at DESC);
