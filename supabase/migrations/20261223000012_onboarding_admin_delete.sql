-- Onboarding data, admin user list, and self-service account deletion.
-- Safe to run more than once.

-- 1. New profile fields --------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS onboarding_done boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS signup_method text,
  ADD COLUMN IF NOT EXISTS referred_by text;

-- Existing users who already gave a business name are done. Others (for example Google sign-ups) will be asked once.
UPDATE public.profiles SET onboarding_done = true
WHERE COALESCE(onboarding_done, false) = false AND COALESCE(TRIM(business_name), '') <> '';

-- 2. New users: save the signup answers + how they signed up (keeps partner referral logic) ----
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_ref_code text;
  v_partner_id uuid;
  v_partner_user_id uuid;
  v_meta jsonb := COALESCE(new.raw_user_meta_data, '{}'::jsonb);
  v_biz text := NULLIF(TRIM(COALESCE(v_meta->>'business_name', '')), '');
BEGIN
  v_ref_code := TRIM(COALESCE(v_meta->>'ref', v_meta->>'referred_by', ''));

  INSERT INTO public.profiles (id, full_name, business_name, website_url, industry, phone, signup_method, onboarding_done, referred_by)
  VALUES (
    new.id,
    COALESCE(NULLIF(v_meta->>'full_name', ''), NULLIF(v_meta->>'name', ''), new.email),
    v_biz,
    NULLIF(TRIM(COALESCE(v_meta->>'website_url', '')), ''),
    NULLIF(TRIM(COALESCE(v_meta->>'industry', '')), ''),
    NULLIF(TRIM(COALESCE(v_meta->>'phone', '')), ''),
    COALESCE(new.raw_app_meta_data->>'provider', 'email'),
    v_biz IS NOT NULL,
    NULLIF(v_ref_code, '')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name       = COALESCE(profiles.full_name, EXCLUDED.full_name),
    business_name   = COALESCE(profiles.business_name, EXCLUDED.business_name),
    website_url     = COALESCE(profiles.website_url, EXCLUDED.website_url),
    industry        = COALESCE(profiles.industry, EXCLUDED.industry),
    phone           = COALESCE(profiles.phone, EXCLUDED.phone),
    signup_method   = COALESCE(profiles.signup_method, EXCLUDED.signup_method),
    onboarding_done = COALESCE(profiles.onboarding_done, false) OR EXCLUDED.onboarding_done,
    referred_by     = COALESCE(profiles.referred_by, NULLIF(v_ref_code, ''));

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

-- 3. Admin: list every user with their signup answers -------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  id uuid, email text, full_name text, business_name text, website_url text, industry text, phone text,
  plan text, plan_status text, convos_used integer, convos_limit integer, is_admin boolean,
  signed_up_at timestamptz, last_sign_in_at timestamptz, signup_method text, referred_by text,
  onboarding_done boolean, bots_count bigint, leads_count bigint
) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT COALESCE((SELECT p.is_admin FROM public.profiles p WHERE p.id = auth.uid()), false) THEN
    RAISE EXCEPTION 'Admin access required' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT u.id, u.email::text, p.full_name, p.business_name, p.website_url, p.industry, p.phone,
         p.plan, p.plan_status, p.convos_used, p.convos_limit, COALESCE(p.is_admin, false),
         u.created_at, u.last_sign_in_at,
         COALESCE(p.signup_method, u.raw_app_meta_data->>'provider', 'email'), p.referred_by,
         COALESCE(p.onboarding_done, false),
         (SELECT count(*) FROM public.bots b WHERE b.user_id = u.id),
         (SELECT count(*) FROM public.leads l WHERE l.user_id = u.id)
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  ORDER BY u.created_at DESC
  LIMIT 1000;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_users() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

-- 4. Keep payment records (tax/accounting) and partner commissions when a user is deleted ------
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.payments'::regclass AND contype = 'f'
      AND confrelid = 'auth.users'::regclass
  LOOP
    EXECUTE format('ALTER TABLE public.payments DROP CONSTRAINT %I', c.conname);
  END LOOP;
END
$$;
ALTER TABLE public.payments ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- 5. Delete my account ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_owed numeric := 0;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501'; END IF;

  IF COALESCE((SELECT is_admin FROM public.profiles WHERE id = v_uid), false) THEN
    RAISE EXCEPTION 'Admin accounts cannot be deleted here. Ask another admin to remove admin access first.';
  END IF;

  -- A partner with unpaid commission must be settled first.
  SELECT COALESCE(SUM(COALESCE(c.commission_amount, c.amount, 0)), 0) INTO v_owed
  FROM public.commissions c
  JOIN public.partners p ON p.id = c.partner_id
  WHERE p.user_id = v_uid AND c.status IN ('pending', 'approved', 'payable');
  IF v_owed > 0 THEN
    RAISE EXCEPTION 'You have unpaid partner commission (Rs %). Please contact support so we can settle it before deleting your account.', v_owed;
  END IF;

  -- Free references that have no cascade.
  UPDATE public.commissions SET client_user_id = NULL WHERE client_user_id = v_uid;
  UPDATE public.partners SET approved_by = NULL WHERE approved_by = v_uid;
  IF to_regclass('public.partner_payouts') IS NOT NULL THEN
    UPDATE public.partner_payouts SET paid_by = NULL WHERE paid_by = v_uid;
  END IF;

  -- Cascades remove profile, bots, products, leads, conversations, partner data. Payments stay without a user link.
  DELETE FROM auth.users WHERE id = v_uid;
  RETURN 'deleted';
END;
$$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

NOTIFY pgrst, 'reload schema';
