-- Make sure the partners table has every column the partner-apply function writes.
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS referral_code   TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS ref_code        TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS brand_name      TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS brand_logo_url  TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS business_name   TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS contact_phone   TEXT;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS commission_rate NUMERIC(5,2) DEFAULT 20.00;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS commission_pct  NUMERIC(5,2) DEFAULT 20.00;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS payout_details  JSONB DEFAULT '{}';
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS status          TEXT DEFAULT 'pending';
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS approved_at     TIMESTAMPTZ;
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS approved_by     UUID REFERENCES auth.users(id);
ALTER TABLE public.partners ADD COLUMN IF NOT EXISTS notes           TEXT;

NOTIFY pgrst, 'reload schema';
