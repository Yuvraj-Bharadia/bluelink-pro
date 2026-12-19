CREATE OR REPLACE FUNCTION public.guard_worker_trusted_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE editable text[] := ARRAY['bio','hourly_rate','daily_rate','years_experience','languages','whatsapp_public','is_available_now','service_radius_km','updated_at'];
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
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'Verification, rating and listing details can only be changed by BlueLink';
  END IF;
  RETURN NEW;
END $$;
COMMENT ON COLUMN public.workers.gender IS 'DEPRECATED: unused and not writable by providers; private details must go in an owner-only table';
COMMENT ON COLUMN public.workers.age IS 'DEPRECATED: unused and not writable by providers; private details must go in an owner-only table';
COMMENT ON COLUMN public.workers.nationality IS 'DEPRECATED: unused and not writable by providers; private details must go in an owner-only table';
COMMENT ON COLUMN public.workers.trust_score IS 'DEPRECATED: unused and not writable by providers';
COMMENT ON COLUMN public.workers.profile_completion_pct IS 'DEPRECATED: unused and not writable by providers';
COMMENT ON COLUMN public.workers.current_lat IS 'DEPRECATED: unused and not writable by providers; precise locations must go in an owner-only table';
COMMENT ON COLUMN public.workers.current_lng IS 'DEPRECATED: unused and not writable by providers; precise locations must go in an owner-only table';