-- Razorpay autopay (subscriptions). Idempotent: safe to run more than once.

-- 1. Subscription state on the profile (written only by edge functions)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_expires_at          TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cancel_at_period_end     BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS billing_cycle            TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS razorpay_id              TEXT;

-- 2. Razorpay plan ids are created once (by create-subscription) and cached here.
CREATE TABLE IF NOT EXISTS public.razorpay_plans (
  plan             TEXT NOT NULL,
  billing_cycle    TEXT NOT NULL,
  amount           INTEGER NOT NULL,          -- rupees
  razorpay_plan_id TEXT NOT NULL UNIQUE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (plan, billing_cycle)
);
ALTER TABLE public.razorpay_plans ENABLE ROW LEVEL SECURITY;  -- no policies: service role only

-- 3. Payments: link each payment to its subscription
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS razorpay_order_id        TEXT;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS billing_type             TEXT DEFAULT 'monthly';
CREATE UNIQUE INDEX IF NOT EXISTS payments_razorpay_payment_key ON public.payments (razorpay_payment_id) WHERE razorpay_payment_id IS NOT NULL;

-- 4. Users must not be able to edit billing columns themselves.
CREATE OR REPLACE FUNCTION public.prevent_profile_plan_tampering()
RETURNS trigger AS $$
BEGIN
  IF (auth.jwt() ->> 'role') = 'service_role' OR current_user = 'postgres' THEN
    RETURN new;
  END IF;

  IF (OLD.plan IS DISTINCT FROM NEW.plan) OR
     (OLD.plan_status IS DISTINCT FROM NEW.plan_status) OR
     (OLD.convos_limit IS DISTINCT FROM NEW.convos_limit) OR
     (OLD.convos_used IS DISTINCT FROM NEW.convos_used) OR
     (OLD.razorpay_id IS DISTINCT FROM NEW.razorpay_id) OR
     (OLD.razorpay_subscription_id IS DISTINCT FROM NEW.razorpay_subscription_id) OR
     (OLD.plan_expires_at IS DISTINCT FROM NEW.plan_expires_at) OR
     (OLD.cancel_at_period_end IS DISTINCT FROM NEW.cancel_at_period_end) OR
     (OLD.billing_cycle IS DISTINCT FROM NEW.billing_cycle) OR
     (OLD.is_admin IS DISTINCT FROM NEW.is_admin) THEN

    NEW.plan := OLD.plan;
    NEW.plan_status := OLD.plan_status;
    NEW.convos_limit := OLD.convos_limit;
    NEW.convos_used := OLD.convos_used;
    NEW.razorpay_id := OLD.razorpay_id;
    NEW.razorpay_subscription_id := OLD.razorpay_subscription_id;
    NEW.plan_expires_at := OLD.plan_expires_at;
    NEW.cancel_at_period_end := OLD.cancel_at_period_end;
    NEW.billing_cycle := OLD.billing_cycle;
    NEW.is_admin := OLD.is_admin;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_profile_plan_tampering ON public.profiles;
CREATE TRIGGER trg_prevent_profile_plan_tampering
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_plan_tampering();

NOTIFY pgrst, 'reload schema';
