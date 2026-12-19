-- Partner program: self-contained, idempotent. Safe to run more than once.
-- (Replaces the broken trigger in the phase-4 migration, which used "$" instead of "$$".)

-- 1. Helpers / profile columns -----------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_admin    BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by TEXT;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT COALESCE((SELECT is_admin FROM public.profiles WHERE id = auth.uid()), FALSE);
$$;

-- 2. partners ------------------------------------------------------------------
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

UPDATE public.partners SET referral_code   = COALESCE(referral_code, ref_code);
UPDATE public.partners SET ref_code        = COALESCE(ref_code, referral_code);
UPDATE public.partners SET commission_rate = COALESCE(commission_rate, commission_pct, 20.00);
UPDATE public.partners SET commission_pct  = COALESCE(commission_pct, commission_rate, 20.00);
UPDATE public.partners SET brand_name      = COALESCE(brand_name, business_name);
UPDATE public.partners SET business_name   = COALESCE(business_name, brand_name);

-- 3. partner_clients -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.partner_clients (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id UUID REFERENCES public.partners(id) ON DELETE CASCADE NOT NULL,
  client_id  UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.partner_clients ADD COLUMN IF NOT EXISTS client_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.partner_clients ADD COLUMN IF NOT EXISTS client_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.partner_clients ADD COLUMN IF NOT EXISTS referred_at    TIMESTAMPTZ DEFAULT NOW();
UPDATE public.partner_clients SET client_id      = COALESCE(client_id, client_user_id);
UPDATE public.partner_clients SET client_user_id = COALESCE(client_user_id, client_id);
CREATE UNIQUE INDEX IF NOT EXISTS partner_clients_partner_client_key ON public.partner_clients (partner_id, client_id);

-- 4. commissions -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.commissions (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id  UUID REFERENCES public.partners(id) ON DELETE CASCADE NOT NULL,
  payment_id  UUID REFERENCES public.payments(id) ON DELETE CASCADE,
  amount      NUMERIC(10,2) NOT NULL DEFAULT 0,
  status      TEXT DEFAULT 'pending',
  paid_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS payment_id          UUID REFERENCES public.payments(id) ON DELETE CASCADE;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS amount              NUMERIC(10,2) DEFAULT 0;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS status              TEXT DEFAULT 'pending';
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS paid_at             TIMESTAMPTZ;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS created_at          TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS commission_amount   NUMERIC(12,2);
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS subscription_amount NUMERIC(12,2);
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS commission_rate     NUMERIC(5,2);
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS client_user_id      UUID REFERENCES auth.users(id);
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS period_start        DATE;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS period_end          DATE;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS payout_ref          TEXT;
ALTER TABLE public.commissions ADD COLUMN IF NOT EXISTS payout_id           UUID;
UPDATE public.commissions SET commission_amount = COALESCE(commission_amount, amount, 0);
-- One commission per payment (webhook retries can never double-pay)
CREATE UNIQUE INDEX IF NOT EXISTS commissions_payment_key ON public.commissions (payment_id) WHERE payment_id IS NOT NULL;

-- 5. payouts (one row per bank/UPI transfer made to a partner) ------------------------
CREATE TABLE IF NOT EXISTS public.partner_payouts (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_id UUID REFERENCES public.partners(id) ON DELETE CASCADE NOT NULL,
  amount     NUMERIC(12,2) NOT NULL,
  method     TEXT DEFAULT 'upi',
  reference  TEXT,
  details    JSONB DEFAULT '{}',
  paid_by    UUID REFERENCES auth.users(id),
  paid_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Row level security --------------------------------------------------------------
ALTER TABLE public.partners         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_clients  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_payouts  ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "partners_user_select"        ON public.partners;
DROP POLICY IF EXISTS "partners_owner"              ON public.partners;
DROP POLICY IF EXISTS "partners_admin_all"          ON public.partners;
CREATE POLICY "partners_owner"     ON public.partners FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "partners_admin_all" ON public.partners FOR ALL    USING (public.is_admin());

DROP POLICY IF EXISTS "partner_clients_user_select" ON public.partner_clients;
DROP POLICY IF EXISTS "partner_clients_owner"       ON public.partner_clients;
CREATE POLICY "partner_clients_owner" ON public.partner_clients FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.partners p WHERE p.id = partner_clients.partner_id AND p.user_id = auth.uid())
  OR public.is_admin());

DROP POLICY IF EXISTS "commissions_user_select"     ON public.commissions;
DROP POLICY IF EXISTS "commissions_owner"           ON public.commissions;
DROP POLICY IF EXISTS "commissions_admin_all"       ON public.commissions;
CREATE POLICY "commissions_owner" ON public.commissions FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.partners p WHERE p.id = commissions.partner_id AND p.user_id = auth.uid())
  OR public.is_admin());

DROP POLICY IF EXISTS "partner_payouts_owner"       ON public.partner_payouts;
CREATE POLICY "partner_payouts_owner" ON public.partner_payouts FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.partners p WHERE p.id = partner_payouts.partner_id AND p.user_id = auth.uid())
  OR public.is_admin());

-- 7. Partner saves their own payout (UPI) details. No direct UPDATE on partners is allowed. ----
CREATE OR REPLACE FUNCTION public.set_partner_payout(p_upi TEXT, p_name TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_upi IS NULL OR p_upi !~ '^[A-Za-z0-9._-]{2,}@[A-Za-z0-9]{2,}$' THEN
    RAISE EXCEPTION 'Enter a valid UPI ID (example: name@okhdfcbank)';
  END IF;
  UPDATE public.partners
     SET payout_details = jsonb_build_object('method','upi','upi_id',trim(p_upi),'account_name',left(trim(COALESCE(p_name,'')),80))
   WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'No partner account found'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_partner_payout(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_partner_payout(TEXT, TEXT) TO authenticated;

-- 8. Referral attribution at signup (fixed: $$ quoting) ------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ref_code text;
  v_partner_id uuid;
  v_partner_user_id uuid;
BEGIN
  v_ref_code := TRIM(COALESCE(new.raw_user_meta_data->>'ref', new.raw_user_meta_data->>'referred_by', ''));

  INSERT INTO public.profiles (id, full_name, referred_by)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'full_name', new.email), NULLIF(v_ref_code, ''))
  ON CONFLICT (id) DO UPDATE SET
    full_name   = COALESCE(profiles.full_name, EXCLUDED.full_name),
    referred_by = COALESCE(profiles.referred_by, NULLIF(v_ref_code, ''));

  IF v_ref_code <> '' THEN
    SELECT id, user_id INTO v_partner_id, v_partner_user_id
    FROM public.partners
    WHERE UPPER(COALESCE(ref_code, referral_code, '')) = UPPER(v_ref_code)
       OR UPPER(COALESCE(referral_code, ref_code, '')) = UPPER(v_ref_code)
    LIMIT 1;

    IF v_partner_id IS NOT NULL AND v_partner_user_id <> new.id THEN
      INSERT INTO public.partner_clients (partner_id, client_id, client_user_id, referred_at)
      VALUES (v_partner_id, new.id, new.id, NOW())
      ON CONFLICT (partner_id, client_id) DO NOTHING;
    END IF;
  END IF;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

NOTIFY pgrst, 'reload schema';
