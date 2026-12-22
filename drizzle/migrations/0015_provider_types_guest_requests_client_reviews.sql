-- 1. Provider classification -------------------------------------------------
ALTER TABLE public.workers ADD COLUMN provider_type text CHECK (provider_type IN ('company','freelancer'));
ALTER TABLE public.workers ADD COLUMN company_name text CHECK (company_name IS NULL OR char_length(company_name) <= 120);
CREATE INDEX workers_provider_type_idx ON public.workers(provider_type);

CREATE OR REPLACE FUNCTION public.guard_worker_trusted_fields()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE editable text[] := ARRAY['bio','hourly_rate','daily_rate','years_experience','languages','whatsapp_public','is_available_now','service_radius_km','provider_type','company_name','updated_at'];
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

DROP FUNCTION public.search_providers(text, uuid[], boolean, text, double precision, double precision, integer, integer);
CREATE FUNCTION public.search_providers(_q text DEFAULT ''::text, _category_ids uuid[] DEFAULT NULL::uuid[], _verified boolean DEFAULT false, _sort text DEFAULT 'rating'::text, _lat double precision DEFAULT NULL::double precision, _lng double precision DEFAULT NULL::double precision, _limit integer DEFAULT 24, _offset integer DEFAULT 0, _provider_type text DEFAULT NULL::text)
 RETURNS TABLE(user_id uuid, bio text, hourly_rate numeric, rating_avg numeric, rating_count integer, verification_status text, full_name text, avatar_url text, distance_km double precision, area_name text, lat double precision, lng double precision, radius_km numeric, provider_type text, company_name text)
 LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
  WITH needle AS (
    SELECT nullif(btrim(coalesce(_q, '')), '') AS q,
           '%' || replace(replace(replace(btrim(coalesce(_q, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS pat
  )
  SELECT w.user_id, w.bio, w.hourly_rate, w.rating_avg, w.rating_count, w.verification_status::text,
         p.full_name, p.avatar_url, a.km, a.name, a.lat, a.lng, a.radius_km, w.provider_type, w.company_name
  FROM public.workers w
  CROSS JOIN needle n
  LEFT JOIN public.display_profiles p ON p.id = w.user_id
  LEFT JOIN LATERAL (
    SELECT s.name, s.lat, s.lng, s.radius_km,
      CASE WHEN _lat IS NULL OR _lng IS NULL THEN NULL ELSE
        2 * 6371 * asin(sqrt(least(1, power(sin(radians(s.lat - _lat) / 2), 2)
          + cos(radians(_lat)) * cos(radians(s.lat)) * power(sin(radians(s.lng - _lng) / 2), 2))))
      END AS km
    FROM public.service_areas s
    WHERE s.worker_id = w.user_id
    ORDER BY 5 ASC NULLS LAST, s.created_at, s.id
    LIMIT 1
  ) a ON true
  WHERE w.is_listed
    AND (NOT coalesce(_verified, false) OR w.verification_status = 'verified')
    AND (_provider_type IS NULL OR _provider_type NOT IN ('company','freelancer') OR w.provider_type = _provider_type)
    AND (_category_ids IS NULL OR EXISTS (
      SELECT 1 FROM public.worker_categories wc WHERE wc.worker_id = w.user_id AND wc.category_id = ANY(_category_ids)))
    AND (n.q IS NULL
      OR w.bio ILIKE n.pat
      OR p.full_name ILIKE n.pat
      OR w.company_name ILIKE n.pat
      OR EXISTS (SELECT 1 FROM public.worker_categories wc JOIN public.categories c ON c.id = wc.category_id
                 WHERE wc.worker_id = w.user_id AND c.name ILIKE n.pat)
      OR EXISTS (SELECT 1 FROM public.worker_skills ws JOIN public.skills sk ON sk.id = ws.skill_id
                 WHERE ws.worker_id = w.user_id AND sk.name ILIKE n.pat)
      OR EXISTS (SELECT 1 FROM public.worker_custom_skills cs WHERE cs.worker_id = w.user_id AND cs.name ILIKE n.pat))
    AND (_sort IS DISTINCT FROM 'distance' OR a.km IS NOT NULL)
  ORDER BY
    CASE WHEN _sort = 'distance' THEN a.km END ASC NULLS LAST,
    CASE WHEN _sort = 'price_low' THEN w.hourly_rate END ASC NULLS LAST,
    CASE WHEN _sort = 'price_high' THEN w.hourly_rate END DESC NULLS LAST,
    w.rating_avg DESC NULLS LAST,
    w.user_id
  LIMIT least(greatest(coalesce(_limit, 24), 1), 50)
  OFFSET greatest(coalesce(_offset, 0), 0)
$function$;
GRANT EXECUTE ON FUNCTION public.search_providers(text, uuid[], boolean, text, double precision, double precision, integer, integer, text) TO anon, authenticated, service_role;

-- 2. Guest requests ------------------------------------------------------------
ALTER TABLE public.booking_requests ALTER COLUMN client_id DROP NOT NULL;
ALTER TABLE public.bookings ALTER COLUMN client_id DROP NOT NULL;
ALTER TABLE public.booking_requests ADD COLUMN guest_name text CHECK (guest_name IS NULL OR char_length(guest_name) BETWEEN 2 AND 80);
ALTER TABLE public.booking_requests ADD CONSTRAINT booking_requests_client_or_guest
  CHECK (client_id IS NOT NULL OR (guest_name IS NOT NULL AND client_whatsapp_number IS NOT NULL));
CREATE INDEX booking_requests_guest_number_idx ON public.booking_requests(client_whatsapp_number) WHERE client_id IS NULL;

-- Private links for guests. No policies: only the functions below can read it.
CREATE TABLE public.guest_request_tokens (
  request_id uuid PRIMARY KEY REFERENCES public.booking_requests(id) ON DELETE CASCADE,
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.guest_request_tokens TO service_role;
ALTER TABLE public.guest_request_tokens ENABLE ROW LEVEL SECURITY;

-- Runs as the caller so it can tell trusted database functions from direct API callers.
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
   IF NEW.status IN ('accepted','declined') AND auth.uid() IS DISTINCT FROM OLD.worker_id THEN RAISE EXCEPTION 'Only the service provider can answer requests'; END IF;
   IF NEW.status='cancelled' AND NOT ((OLD.client_id IS NOT NULL AND auth.uid() = OLD.client_id) OR (trusted AND OLD.client_id IS NULL)) THEN RAISE EXCEPTION 'Only the client can cancel a request'; END IF;
   IF NEW.status NOT IN ('accepted','declined','cancelled') THEN RAISE EXCEPTION 'Invalid request transition'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.guard_booking_participants()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE trusted boolean := current_user NOT IN ('anon','authenticated');
BEGIN
 IF NEW.worker_id<>OLD.worker_id OR NEW.scheduled_start<>OLD.scheduled_start OR NEW.scheduled_end<>OLD.scheduled_end THEN RAISE EXCEPTION 'Booking participants and schedule cannot be changed'; END IF;
 IF NEW.client_id IS DISTINCT FROM OLD.client_id AND NOT (trusted AND OLD.client_id IS NULL) THEN RAISE EXCEPTION 'Booking participants and schedule cannot be changed'; END IF;
 IF NEW.status<>OLD.status AND NOT public.is_admin(auth.uid()) THEN
  IF NEW.status IN ('accepted','rejected','worker_on_the_way','arrived','in_progress','completed') AND auth.uid() IS DISTINCT FROM OLD.worker_id THEN RAISE EXCEPTION 'Only the service provider can update job progress'; END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.notify_request_event()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE target uuid;
BEGIN
 IF TG_OP='INSERT' THEN
  INSERT INTO public.notifications(user_id,type,title,body,related_entity_type,related_entity_id) VALUES(NEW.worker_id,'booking_request','New service request',coalesce(NEW.service_label,'Service')||' requested'||CASE WHEN NEW.client_id IS NULL THEN ' by '||NEW.guest_name||' (guest)' ELSE '' END,'booking_request',NEW.id);
 ELSIF NEW.status<>OLD.status AND NEW.status IN ('accepted','declined','cancelled') THEN
  target := CASE WHEN NEW.status='cancelled' THEN NEW.worker_id ELSE NEW.client_id END;
  IF target IS NOT NULL THEN
   INSERT INTO public.notifications(user_id,type,title,related_entity_type,related_entity_id) VALUES(target,'request_'||NEW.status::text,'Request '||NEW.status::text,'booking_request',NEW.id);
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.notify_booking_progress()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE target uuid;
BEGIN
 IF NEW.status<>OLD.status THEN
  target := CASE WHEN NEW.status='cancelled' AND auth.uid()=NEW.client_id THEN NEW.worker_id ELSE NEW.client_id END;
  IF target IS NOT NULL THEN
   INSERT INTO public.notifications(user_id,type,title,related_entity_type,related_entity_id) VALUES(target,'booking_'||NEW.status::text,'Booking '||replace(NEW.status::text,'_',' '),'booking',NEW.id);
  END IF;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.sync_booking_calendar()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 IF NEW.status IN ('accepted','worker_on_the_way','arrived','in_progress','completed') THEN
  IF NOT EXISTS(SELECT 1 FROM public.calendar_entries WHERE booking_id=NEW.id) THEN
   INSERT INTO public.calendar_entries(worker_id,kind,title,service_label,customer_name,booking_id,starts_at,ends_at,source)
   SELECT NEW.worker_id,'booking',coalesce(c.name,'Service booking'),c.name,p.full_name,NEW.id,NEW.scheduled_start,NEW.scheduled_end,'platform'
   FROM (SELECT 1) one
   LEFT JOIN public.profiles p ON p.id=NEW.client_id
   LEFT JOIN public.categories c ON c.id=NEW.category_id;
  END IF;
 ELSIF NEW.status IN ('cancelled','rejected','refunded') THEN
  DELETE FROM public.calendar_entries WHERE booking_id=NEW.id;
 END IF;
 RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.tg_request_accept()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE new_booking uuid; rate numeric;
BEGIN
 IF NEW.status='accepted' AND OLD.status='pending' THEN
  IF auth.uid() IS DISTINCT FROM NEW.worker_id THEN RAISE EXCEPTION 'Only the service provider can accept'; END IF;
  SELECT hourly_rate INTO rate FROM public.workers WHERE user_id=NEW.worker_id;
  INSERT INTO public.bookings(client_id,worker_id,category_id,status,scheduled_start,scheduled_end,notes,price_estimate) VALUES(NEW.client_id,NEW.worker_id,NEW.category_id,'accepted',NEW.starts_at,NEW.ends_at,NEW.message,rate*extract(epoch FROM (NEW.ends_at-NEW.starts_at))/3600) RETURNING id INTO new_booking;
  IF NEW.client_id IS NULL THEN
   UPDATE public.calendar_entries SET customer_name=NEW.guest_name||' (guest)', location_text=coalesce(location_text,NEW.location_text) WHERE booking_id=new_booking;
  END IF;
  NEW.booking_id:=new_booking;
 END IF;
 RETURN NEW;
END $function$;

CREATE FUNCTION public.create_guest_request(_worker uuid, _category uuid, _starts timestamptz, _ends timestamptz, _name text, _whatsapp text, _location text, _message text DEFAULT NULL)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE nm text := btrim(coalesce(_name,'')); wa text := btrim(coalesce(_whatsapp,'')); loc text := nullif(btrim(coalesce(_location,'')),'');
        label text; req uuid; tok uuid;
BEGIN
 IF char_length(nm) < 2 OR char_length(nm) > 80 THEN RAISE EXCEPTION 'Please enter your name'; END IF;
 IF wa !~ '^\+[1-9][0-9]{7,14}$' THEN RAISE EXCEPTION 'Enter your WhatsApp number with country code'; END IF;
 IF loc IS NULL THEN RAISE EXCEPTION 'Please choose your area'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.workers WHERE user_id=_worker AND is_listed) THEN RAISE EXCEPTION 'Service provider not found'; END IF;
 IF _starts IS NULL OR _ends IS NULL OR _starts < now() + interval '30 minutes' OR _starts > now() + interval '60 days'
    OR _ends <= _starts OR _ends - _starts > interval '12 hours' THEN RAISE EXCEPTION 'Please choose a valid time'; END IF;
 IF _category IS NOT NULL THEN
  SELECT c.name INTO label FROM public.worker_categories wc JOIN public.categories c ON c.id=wc.category_id WHERE wc.worker_id=_worker AND wc.category_id=_category;
  IF label IS NULL THEN RAISE EXCEPTION 'This service provider does not offer that service'; END IF;
 END IF;
 IF EXISTS (SELECT 1 FROM public.booking_requests WHERE client_id IS NULL AND status='pending' AND worker_id=_worker AND client_whatsapp_number=wa AND starts_at > now()) THEN
  RAISE EXCEPTION 'You already have a request waiting with this service provider';
 END IF;
 IF (SELECT count(*) FROM public.booking_requests WHERE client_id IS NULL AND status='pending' AND client_whatsapp_number=wa AND starts_at > now()) >= 3 THEN
  RAISE EXCEPTION 'You have several requests waiting for a reply already';
 END IF;
 INSERT INTO public.booking_requests(worker_id, client_id, category_id, service_label, starts_at, ends_at, message, location_text, client_whatsapp_number, guest_name)
 VALUES (_worker, NULL, _category, label, _starts, _ends, nullif(left(btrim(coalesce(_message,'')),1000),''), left(loc,200), wa, nm)
 RETURNING id INTO req;
 INSERT INTO public.guest_request_tokens(request_id) VALUES (req) RETURNING token INTO tok;
 RETURN tok;
END $function$;
REVOKE ALL ON FUNCTION public.create_guest_request(uuid, uuid, timestamptz, timestamptz, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_guest_request(uuid, uuid, timestamptz, timestamptz, text, text, text, text) TO anon, authenticated, service_role;

CREATE FUNCTION public.get_guest_request(_token uuid)
 RETURNS TABLE(status text, booking_status text, service_label text, starts_at timestamptz, ends_at timestamptz, location_text text, guest_name text, worker_id uuid, provider_name text, claimed boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT r.status::text, b.status::text, r.service_label, r.starts_at, r.ends_at, r.location_text, r.guest_name, r.worker_id, p.full_name, r.client_id IS NOT NULL
 FROM public.guest_request_tokens t
 JOIN public.booking_requests r ON r.id=t.request_id
 LEFT JOIN public.bookings b ON b.id=r.booking_id
 LEFT JOIN public.profiles p ON p.id=r.worker_id
 WHERE t.token=_token
$function$;
REVOKE ALL ON FUNCTION public.get_guest_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_guest_request(uuid) TO anon, authenticated, service_role;

CREATE FUNCTION public.cancel_guest_request(_token uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE req uuid;
BEGIN
 UPDATE public.booking_requests r SET status='cancelled'
 FROM public.guest_request_tokens t
 WHERE t.token=_token AND r.id=t.request_id AND r.client_id IS NULL AND r.status='pending'
 RETURNING r.id INTO req;
 RETURN req IS NOT NULL;
END $function$;
REVOKE ALL ON FUNCTION public.cancel_guest_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_guest_request(uuid) TO anon, authenticated, service_role;

CREATE FUNCTION public.claim_guest_requests(_tokens uuid[])
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid(); n integer := 0;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=uid AND role='client') THEN RAISE EXCEPTION 'Use your client account to save bookings'; END IF;
 IF _tokens IS NULL OR cardinality(_tokens) = 0 OR cardinality(_tokens) > 20 THEN RETURN 0; END IF;
 WITH claimed AS (
  UPDATE public.booking_requests r SET client_id=uid
  FROM public.guest_request_tokens t
  WHERE t.token = ANY(_tokens) AND r.id=t.request_id AND r.client_id IS NULL AND r.worker_id<>uid
  RETURNING r.booking_id
 ), linked AS (
  UPDATE public.bookings b SET client_id=uid FROM claimed c WHERE b.id=c.booking_id AND b.client_id IS NULL RETURNING 1
 )
 SELECT count(*) INTO n FROM claimed;
 RETURN n;
END $function$;
REVOKE ALL ON FUNCTION public.claim_guest_requests(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_guest_requests(uuid[]) TO authenticated, service_role;

-- 3. Providers rate clients ---------------------------------------------------
CREATE TABLE public.client_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL,
  client_id uuid NOT NULL,
  rating_overall integer NOT NULL CHECK (rating_overall BETWEEN 1 AND 5),
  rating_punctuality integer CHECK (rating_punctuality BETWEEN 1 AND 5),
  rating_instructions integer CHECK (rating_instructions BETWEEN 1 AND 5),
  rating_respect integer CHECK (rating_respect BETWEEN 1 AND 5),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX client_reviews_worker_id_idx ON public.client_reviews(worker_id);
CREATE INDEX client_reviews_client_id_idx ON public.client_reviews(client_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.client_reviews TO authenticated;
GRANT ALL ON public.client_reviews TO service_role;
ALTER TABLE public.client_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "client reviews provider insert" ON public.client_reviews FOR INSERT TO authenticated
  WITH CHECK (worker_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = client_reviews.booking_id AND b.worker_id = auth.uid()
      AND b.client_id = client_reviews.client_id AND b.status = 'completed'));
CREATE POLICY "client reviews provider read" ON public.client_reviews FOR SELECT TO authenticated
  USING (worker_id = auth.uid() OR public.is_admin(auth.uid()));
CREATE POLICY "client reviews admin update" ON public.client_reviews FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "client reviews admin delete" ON public.client_reviews FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE FUNCTION public.client_trust(_client_ids uuid[])
 RETURNS TABLE(client_id uuid, rating_avg numeric, rating_count integer, completed_count integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT c.id,
   (SELECT round(avg(cr.rating_overall)::numeric, 1) FROM public.client_reviews cr WHERE cr.client_id=c.id),
   (SELECT count(*)::integer FROM public.client_reviews cr WHERE cr.client_id=c.id),
   (SELECT count(*)::integer FROM public.bookings b WHERE b.client_id=c.id AND b.status='completed')
 FROM (SELECT DISTINCT unnest(_client_ids) AS id) c
 WHERE auth.uid() IS NOT NULL AND c.id IS NOT NULL AND (
   c.id = auth.uid() OR public.is_admin(auth.uid())
   OR EXISTS (SELECT 1 FROM public.booking_requests r WHERE r.client_id=c.id AND r.worker_id=auth.uid())
   OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.client_id=c.id AND b.worker_id=auth.uid()))
$function$;
REVOKE ALL ON FUNCTION public.client_trust(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.client_trust(uuid[]) TO authenticated, service_role;