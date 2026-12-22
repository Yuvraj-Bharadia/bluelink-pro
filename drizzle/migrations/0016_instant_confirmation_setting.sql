ALTER TABLE public.workers ADD COLUMN requires_approval boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.guard_worker_trusted_fields()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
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
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'Verification, rating and listing details can only be changed by BlueLink';
  END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.guard_booking_request()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE trusted boolean := current_user NOT IN ('anon','authenticated');
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.client_id IS NULL THEN
   IF NOT trusted THEN RAISE EXCEPTION 'Use the guest booking form to request services'; END IF;
  ELSE
   IF auth.uid() IS DISTINCT FROM NEW.client_id OR NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role='client' AND is_primary) THEN RAISE EXCEPTION 'Use your client account to request services'; END IF;
   IF NEW.client_id=NEW.worker_id THEN RAISE EXCEPTION 'Cannot request your own service'; END IF;
  END IF;
  IF NEW.ends_at<=NEW.starts_at OR NEW.starts_at<=now() OR NEW.status<>'pending' OR NEW.booking_id IS NOT NULL THEN RAISE EXCEPTION 'Invalid service request'; END IF;
 ELSE
  IF NEW.worker_id<>OLD.worker_id OR NEW.starts_at<>OLD.starts_at OR NEW.ends_at<>OLD.ends_at OR NEW.category_id IS DISTINCT FROM OLD.category_id THEN RAISE EXCEPTION 'Request details cannot be changed'; END IF;
  IF NEW.client_id IS DISTINCT FROM OLD.client_id AND NOT (trusted AND OLD.client_id IS NULL) THEN RAISE EXCEPTION 'Request details cannot be changed'; END IF;
  IF NEW.guest_name IS DISTINCT FROM OLD.guest_name AND NOT trusted THEN RAISE EXCEPTION 'Request details cannot be changed'; END IF;
  IF NEW.booking_id IS DISTINCT FROM OLD.booking_id THEN RAISE EXCEPTION 'Booking links are managed automatically'; END IF;
  IF NEW.status<>OLD.status THEN
   IF OLD.status<>'pending' THEN RAISE EXCEPTION 'This request has already been answered'; END IF;
   -- Instant confirmation runs inside a trusted database function, never from the API.
   IF NEW.status IN ('accepted','declined') AND auth.uid() IS DISTINCT FROM OLD.worker_id AND NOT (trusted AND NEW.status='accepted') THEN RAISE EXCEPTION 'Only the service provider can answer requests'; END IF;
   IF NEW.status='cancelled' AND NOT ((OLD.client_id IS NOT NULL AND auth.uid() = OLD.client_id) OR (trusted AND OLD.client_id IS NULL)) THEN RAISE EXCEPTION 'Only the client can cancel a request'; END IF;
   IF NEW.status NOT IN ('accepted','declined','cancelled') THEN RAISE EXCEPTION 'Invalid request transition'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.tg_request_accept()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE new_booking uuid; rate numeric;
BEGIN
 IF NEW.status='accepted' AND OLD.status='pending' THEN
  IF auth.uid() IS DISTINCT FROM NEW.worker_id AND coalesce(current_setting('bluelink.auto_confirm', true), '') <> NEW.id::text THEN RAISE EXCEPTION 'Only the service provider can accept'; END IF;
  SELECT hourly_rate INTO rate FROM public.workers WHERE user_id=NEW.worker_id;
  INSERT INTO public.bookings(client_id,worker_id,category_id,status,scheduled_start,scheduled_end,notes,price_estimate) VALUES(NEW.client_id,NEW.worker_id,NEW.category_id,'accepted',NEW.starts_at,NEW.ends_at,NEW.message,rate*extract(epoch FROM (NEW.ends_at-NEW.starts_at))/3600) RETURNING id INTO new_booking;
  IF NEW.client_id IS NULL THEN
   UPDATE public.calendar_entries SET customer_name=NEW.guest_name||' (guest)', location_text=coalesce(location_text,NEW.location_text) WHERE booking_id=new_booking;
  END IF;
  NEW.booking_id:=new_booking;
 END IF;
 RETURN NEW;
END $function$;

-- Confirms a new request at once when the provider allows it and the time is one they published.
CREATE FUNCTION public.tg_request_auto_confirm()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE s timestamp := NEW.starts_at AT TIME ZONE 'Asia/Dubai'; e timestamp := NEW.ends_at AT TIME ZONE 'Asia/Dubai';
BEGIN
 IF NEW.status <> 'pending' THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.workers w WHERE w.user_id=NEW.worker_id AND w.is_listed AND NOT w.requires_approval) THEN RETURN NEW; END IF;
 IF s::date <> e::date THEN RETURN NEW; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.availability_rules r WHERE r.worker_id=NEW.worker_id AND r.day_of_week=extract(dow FROM s)::int AND r.start_time<=s::time AND r.end_time>=e::time) THEN RETURN NEW; END IF;
 IF EXISTS (SELECT 1 FROM public.availability_exceptions x WHERE x.worker_id=NEW.worker_id AND x.date=s::date AND x.is_blocked) THEN RETURN NEW; END IF;
 PERFORM set_config('bluelink.auto_confirm', NEW.id::text, true);
 UPDATE public.booking_requests SET status='accepted' WHERE id=NEW.id AND status='pending';
 PERFORM set_config('bluelink.auto_confirm', '', true);
 INSERT INTO public.notifications(user_id,type,title,body,related_entity_type,related_entity_id)
 VALUES (NEW.worker_id,'booking_confirmed','New booking confirmed',
   coalesce(NEW.service_label,'Service')||' on '||to_char(s,'Dy DD Mon, HH24:MI')||coalesce(' for '||NEW.guest_name,'')||'. It is in your Jobs and calendar.',
   'booking_request',NEW.id);
 RETURN NEW;
END $function$;
CREATE TRIGGER zz_request_auto_confirm AFTER INSERT ON public.booking_requests FOR EACH ROW EXECUTE FUNCTION public.tg_request_auto_confirm();

-- Same access rules, evaluated once per query instead of once per row.
DROP POLICY "client reviews provider insert" ON public.client_reviews;
DROP POLICY "client reviews provider read" ON public.client_reviews;
DROP POLICY "client reviews admin update" ON public.client_reviews;
DROP POLICY "client reviews admin delete" ON public.client_reviews;
CREATE POLICY "client reviews provider insert" ON public.client_reviews FOR INSERT TO authenticated
  WITH CHECK (worker_id = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = client_reviews.booking_id AND b.worker_id = (select auth.uid())
      AND b.client_id = client_reviews.client_id AND b.status = 'completed'));
CREATE POLICY "client reviews provider read" ON public.client_reviews FOR SELECT TO authenticated
  USING (worker_id = (select auth.uid()) OR (select public.is_admin((select auth.uid()))));
CREATE POLICY "client reviews admin update" ON public.client_reviews FOR UPDATE TO authenticated
  USING ((select public.is_admin((select auth.uid())))) WITH CHECK ((select public.is_admin((select auth.uid()))));
CREATE POLICY "client reviews admin delete" ON public.client_reviews FOR DELETE TO authenticated
  USING ((select public.is_admin((select auth.uid()))));