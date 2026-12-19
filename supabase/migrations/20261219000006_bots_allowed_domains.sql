-- ============================================================
-- EMBEDEASE — BOTS: add the columns the dashboard "Create Bot" form saves
--
-- Fixes: "Could not find the 'allowed_domains' column of 'bots' in the schema cache"
-- Idempotent: safe to run more than once (Supabase Dashboard -> SQL Editor).
-- ============================================================

ALTER TABLE public.bots
  ADD COLUMN IF NOT EXISTS allowed_domains text,
  ADD COLUMN IF NOT EXISTS emoji           text    DEFAULT '💬',
  ADD COLUMN IF NOT EXISTS bubble_color    text    DEFAULT '#0E6B4D',
  ADD COLUMN IF NOT EXISTS lead_capture    boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_branding   boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS auto_open       boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS knowledge_base  text,
  ADD COLUMN IF NOT EXISTS training_status text    DEFAULT 'untrained',
  ADD COLUMN IF NOT EXISTS trained_at      timestamptz,
  ADD COLUMN IF NOT EXISTS convos_count    integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS leads_count     integer DEFAULT 0;

-- Make PostgREST (the Supabase API) see the new columns immediately
NOTIFY pgrst, 'reload schema';
