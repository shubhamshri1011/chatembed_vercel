-- The profiles table only lets signed-in users edit a fixed list of columns.
-- Add the new profile fields so the onboarding form and Settings can save them.
-- Billing, plan and admin columns stay protected.
GRANT UPDATE (full_name, business_name, website_url, industry, gstin, phone, onboarding_done)
  ON public.profiles TO authenticated;

NOTIFY pgrst, 'reload schema';
