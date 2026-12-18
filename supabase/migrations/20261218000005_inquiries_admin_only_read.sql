-- ============================================================
-- EMBEDEASE — INQUIRIES: RESTRICT READS TO ADMINS
--
-- Problem: the original policy "admin_select_inquiries" used USING (true),
-- so ANY signed-in user (every customer) could read ALL website inquiries,
-- including other people's names, emails, phone numbers and messages.
--
-- Fix: only users with profiles.is_admin = true may read inquiries.
-- Visitors can still submit the contact form (public_insert_inquiries is kept).
-- Idempotent and safe to re-run. Requires public.is_admin() from migration
-- 20261022000004_phase4_whatsapp_partners.sql.
-- ============================================================

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

-- Replace the over-permissive read policy
DROP POLICY IF EXISTS "admin_select_inquiries" ON public.inquiries;
CREATE POLICY "admin_select_inquiries" ON public.inquiries
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- Anonymous visitors must never be able to read inquiries
REVOKE SELECT ON public.inquiries FROM anon;

-- Nobody but the service role (edge functions) may change or delete inquiries
REVOKE UPDATE, DELETE ON public.inquiries FROM anon, authenticated;
