-- ============================================================
-- EMBEDEASE — Universal AI Website Assistant, step 1 (database)
--
-- Adds:
--   1. bots.business_type  (ecommerce / services / education / general)
--   2. products            (catalog rows per bot, 500+ SKUs, searchable)
--   3. RLS so only the bot owner can read/write their products
--
-- The public chat function reads products with the service role key,
-- so visitors never get direct table access.
--
-- Idempotent: safe to run more than once (Supabase Dashboard -> SQL Editor).
-- Existing bots keep working: they default to business_type = 'general'.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ── 1. BUSINESS TYPE ON BOTS ──────────────────────────────────
ALTER TABLE public.bots
  ADD COLUMN IF NOT EXISTS business_type text DEFAULT 'general';

UPDATE public.bots SET business_type = 'general' WHERE business_type IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'bots_business_type_check'
  ) THEN
    ALTER TABLE public.bots
      ADD CONSTRAINT bots_business_type_check
      CHECK (business_type IN ('ecommerce', 'services', 'education', 'general'));
  END IF;
END $$;

-- ── 2. PRODUCTS (one row per product or variant line) ─────────
CREATE TABLE IF NOT EXISTS public.products (
  id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id            uuid NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  sku               text,
  name              text NOT NULL,
  description       text,
  category          text,
  brand             text,
  price             numeric(12,2),
  compare_at_price  numeric(12,2),
  currency          text DEFAULT 'INR',
  image_url         text,
  product_url       text,
  sizes             text[] DEFAULT '{}',
  colors            text[] DEFAULT '{}',
  variants          jsonb  DEFAULT '[]'::jsonb,
  stock             integer,
  is_active         boolean DEFAULT true,
  search_text       text,
  search_vec        tsvector,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);

-- If the table already exists from an earlier attempt, make sure every column is there.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sku              text,
  ADD COLUMN IF NOT EXISTS description      text,
  ADD COLUMN IF NOT EXISTS category         text,
  ADD COLUMN IF NOT EXISTS brand            text,
  ADD COLUMN IF NOT EXISTS price            numeric(12,2),
  ADD COLUMN IF NOT EXISTS compare_at_price numeric(12,2),
  ADD COLUMN IF NOT EXISTS currency         text DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS image_url        text,
  ADD COLUMN IF NOT EXISTS product_url      text,
  ADD COLUMN IF NOT EXISTS sizes            text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS colors           text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS variants         jsonb  DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS stock            integer,
  ADD COLUMN IF NOT EXISTS is_active        boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS search_text      text,
  ADD COLUMN IF NOT EXISTS search_vec       tsvector,
  ADD COLUMN IF NOT EXISTS updated_at       timestamptz DEFAULT now();

-- Keep the search columns and updated_at in sync on every insert / update.
CREATE OR REPLACE FUNCTION public.products_set_search()
RETURNS trigger AS $$
BEGIN
  NEW.search_text := lower(concat_ws(' ',
    NEW.name,
    NEW.brand,
    NEW.category,
    NEW.sku,
    array_to_string(NEW.colors, ' '),
    array_to_string(NEW.sizes, ' '),
    NEW.description
  ));
  NEW.search_vec := to_tsvector('simple', NEW.search_text);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_set_search ON public.products;
CREATE TRIGGER trg_products_set_search
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.products_set_search();

-- Fill the search columns for any rows that already exist.
UPDATE public.products SET name = name WHERE search_text IS NULL;

-- ── 3. INDEXES ────────────────────────────────────────────────
-- One SKU per bot (re-uploading a catalog updates rows instead of duplicating them).
-- Rows without a SKU are not affected (NULLs are distinct).
CREATE UNIQUE INDEX IF NOT EXISTS products_bot_sku_uq ON public.products (bot_id, sku);
CREATE INDEX IF NOT EXISTS products_bot_idx       ON public.products (bot_id);
CREATE INDEX IF NOT EXISTS products_bot_active_idx ON public.products (bot_id, is_active);
CREATE INDEX IF NOT EXISTS products_bot_price_idx ON public.products (bot_id, price);
CREATE INDEX IF NOT EXISTS products_search_vec_idx ON public.products USING gin (search_vec);
CREATE INDEX IF NOT EXISTS products_search_trgm_idx ON public.products USING gin (search_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS products_colors_idx    ON public.products USING gin (colors);
CREATE INDEX IF NOT EXISTS products_sizes_idx     ON public.products USING gin (sizes);

-- ── 4. ROW LEVEL SECURITY (tenant isolation) ──────────────────
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Only the owner of the bot can see or change its products.
DROP POLICY IF EXISTS "products_owner_all" ON public.products;
CREATE POLICY "products_owner_all" ON public.products FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.bots
    WHERE bots.id = products.bot_id AND bots.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.bots
    WHERE bots.id = products.bot_id AND bots.user_id = auth.uid()
  ));

REVOKE ALL ON public.products FROM anon;
GRANT ALL ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;

-- Make PostgREST (the Supabase API) see the new table and columns immediately
NOTIFY pgrst, 'reload schema';
