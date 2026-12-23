-- Referral fixes: claim a referral after login (Google signup), and let partners see who they referred.
-- Safe to run more than once.

-- 1. A new user (account younger than 3 days) can attach themselves to a partner via the ref code.
CREATE OR REPLACE FUNCTION public.claim_referral(p_code text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := UPPER(TRIM(COALESCE(p_code, '')));
  v_created timestamptz;
  v_partner_id uuid;
  v_partner_user uuid;
BEGIN
  IF v_uid IS NULL THEN RETURN 'not_signed_in'; END IF;
  IF v_code = '' THEN RETURN 'no_code'; END IF;

  SELECT created_at INTO v_created FROM auth.users WHERE id = v_uid;
  IF v_created IS NULL OR v_created < now() - interval '3 days' THEN RETURN 'account_too_old'; END IF;

  IF EXISTS (SELECT 1 FROM public.partner_clients WHERE client_id = v_uid OR client_user_id = v_uid) THEN
    RETURN 'already_referred';
  END IF;

  SELECT id, user_id INTO v_partner_id, v_partner_user
  FROM public.partners
  WHERE UPPER(COALESCE(ref_code, referral_code, '')) = v_code
     OR UPPER(COALESCE(referral_code, ref_code, '')) = v_code
  LIMIT 1;
  IF v_partner_id IS NULL THEN RETURN 'invalid_code'; END IF;
  IF v_partner_user = v_uid THEN RETURN 'own_code'; END IF;

  INSERT INTO public.partner_clients (partner_id, client_id, client_user_id, referred_at)
  VALUES (v_partner_id, v_uid, v_uid, now())
  ON CONFLICT (partner_id, client_id) DO NOTHING;

  UPDATE public.profiles SET referred_by = COALESCE(referred_by, v_code) WHERE id = v_uid;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.claim_referral(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_referral(text) TO authenticated;

-- 2. Partner sees the people they referred (email is masked) and whether they have paid.
CREATE OR REPLACE FUNCTION public.partner_referrals()
RETURNS TABLE (referred_at timestamptz, email_masked text, plan text, has_paid boolean)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT pc.referred_at,
         CASE WHEN u.email IS NULL THEN '—'
              ELSE left(split_part(u.email, '@', 1), 2) || '***@' || split_part(u.email, '@', 2) END,
         COALESCE(pr.plan, 'free_trial'),
         EXISTS (SELECT 1 FROM public.payments pay WHERE pay.user_id = pc.client_id AND pay.status = 'success')
  FROM public.partner_clients pc
  JOIN public.partners p ON p.id = pc.partner_id AND p.user_id = auth.uid()
  LEFT JOIN auth.users u ON u.id = pc.client_id
  LEFT JOIN public.profiles pr ON pr.id = pc.client_id
  ORDER BY pc.referred_at DESC NULLS LAST
  LIMIT 200;
$$;
REVOKE ALL ON FUNCTION public.partner_referrals() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.partner_referrals() TO authenticated;

NOTIFY pgrst, 'reload schema';
