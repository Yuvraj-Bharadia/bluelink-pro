ALTER TABLE public.workers ADD COLUMN business_email_verified_at timestamptz;

CREATE TABLE public.company_email_verifications (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text NOT NULL,
  company_name text NOT NULL,
  code_hash text,
  code_expires_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  sends integer NOT NULL DEFAULT 0,
  sends_window_started_at timestamptz NOT NULL DEFAULT now(),
  last_sent_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX company_email_verifications_verified_email_idx
  ON public.company_email_verifications (lower(email)) WHERE verified_at IS NOT NULL;
GRANT ALL ON public.company_email_verifications TO service_role;
ALTER TABLE public.company_email_verifications ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only BlueLink's server reads or writes one-time codes.

CREATE OR REPLACE FUNCTION public.guard_worker_trusted_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE editable text[] := ARRAY['bio','hourly_rate','daily_rate','years_experience','languages','whatsapp_public','is_available_now','service_radius_km','provider_type','company_name','requires_approval','updated_at'];
BEGIN
  -- Only direct API callers are restricted; trusted database functions and admins pass.
  IF current_user NOT IN ('anon','authenticated') OR public.is_admin(auth.uid()) THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.verification_status := 'unverified';
    NEW.rating_avg := 0;
    NEW.rating_count := 0;
    NEW.response_time_minutes_avg := NULL;
    NEW.is_listed := true;
    NEW.gender := NULL; NEW.age := NULL; NEW.nationality := NULL;
    NEW.current_lat := NULL; NEW.current_lng := NULL;
    NEW.trust_score := 0; NEW.profile_completion_pct := 0;
    NEW.business_email_verified_at := NULL;
    IF NEW.provider_type = 'company' THEN NEW.provider_type := NULL; NEW.company_name := NULL; END IF;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'Verification, rating and listing details can only be changed by BlueLink';
  END IF;
  -- Company status needs a business email confirmed by code.
  IF NEW.provider_type = 'company' AND NEW.business_email_verified_at IS NULL THEN
    RAISE EXCEPTION 'Confirm your business email before listing as a registered company';
  END IF;
  RETURN NEW;
END $function$;