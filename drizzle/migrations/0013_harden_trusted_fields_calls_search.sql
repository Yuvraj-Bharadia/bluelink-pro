-- 1. Workers: only approved profile fields are self-editable
CREATE OR REPLACE FUNCTION public.guard_worker_trusted_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE editable text[] := ARRAY['bio','hourly_rate','daily_rate','years_experience','languages','whatsapp_public','gender','age','nationality','current_lat','current_lng','is_available_now','service_radius_km','profile_completion_pct','updated_at'];
BEGIN
  -- Only direct API callers are restricted; trusted database functions and admins pass.
  IF current_user NOT IN ('anon','authenticated') OR public.is_admin(auth.uid()) THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.verification_status := 'unverified';
    NEW.rating_avg := 0;
    NEW.rating_count := 0;
    NEW.response_time_minutes_avg := NULL;
    NEW.is_listed := true;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - editable) IS DISTINCT FROM (to_jsonb(OLD) - editable) THEN
    RAISE EXCEPTION 'Verification, rating and listing details can only be changed by BlueLink';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS aa_guard_worker_trusted_fields ON public.workers;
CREATE TRIGGER aa_guard_worker_trusted_fields BEFORE INSERT OR UPDATE ON public.workers
  FOR EACH ROW EXECUTE FUNCTION public.guard_worker_trusted_fields();

-- 2. Documents: providers submit, only admins review
DROP POLICY IF EXISTS "doc owner update" ON public.worker_documents;

CREATE OR REPLACE FUNCTION public.guard_worker_document_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('anon','authenticated') OR public.is_admin(auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.file_url NOT LIKE (NEW.worker_id::text || '/%') THEN
    RAISE EXCEPTION 'Documents must be uploaded to your own folder';
  END IF;
  NEW.status := 'pending';
  NEW.reviewed_by := NULL;
  NEW.reviewed_at := NULL;
  NEW.notes := NULL;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS aa_guard_worker_document_insert ON public.worker_documents;
CREATE TRIGGER aa_guard_worker_document_insert BEFORE INSERT ON public.worker_documents
  FOR EACH ROW EXECUTE FUNCTION public.guard_worker_document_insert();

CREATE OR REPLACE FUNCTION public.mark_worker_pending_on_document()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.workers SET verification_status = 'pending' WHERE user_id = NEW.worker_id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS worker_document_marks_pending ON public.worker_documents;
CREATE TRIGGER worker_document_marks_pending AFTER INSERT ON public.worker_documents
  FOR EACH ROW EXECUTE FUNCTION public.mark_worker_pending_on_document();

-- 3. Reviews: providers may only change their reply
CREATE OR REPLACE FUNCTION public.guard_review_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('anon','authenticated') OR public.is_admin(auth.uid()) THEN RETURN NEW; END IF;
  IF (to_jsonb(NEW) - 'worker_reply') IS DISTINCT FROM (to_jsonb(OLD) - 'worker_reply') THEN
    RAISE EXCEPTION 'Only the reply to a review can be changed';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS aa_guard_review_update ON public.reviews;
CREATE TRIGGER aa_guard_review_update BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_update();

-- 4. Work areas: home-base rows are never public (owner keeps access through "areas own manage")
DROP POLICY IF EXISTS "areas visible read" ON public.service_areas;
CREATE POLICY "areas visible read" ON public.service_areas FOR SELECT TO anon, authenticated
  USING (public.can_view_worker(worker_id) AND NOT is_home_base);

-- 5. Admin check is not callable by signed-out visitors
DROP POLICY IF EXISTS "cat active read" ON public.categories;
CREATE POLICY "cat active read anon" ON public.categories FOR SELECT TO anon USING (is_active);
CREATE POLICY "cat active read" ON public.categories FOR SELECT TO authenticated
  USING (is_active OR (select public.is_admin((select auth.uid()))));
DROP POLICY IF EXISTS "skill active read" ON public.skills;
CREATE POLICY "skill active read anon" ON public.skills FOR SELECT TO anon USING (is_active);
CREATE POLICY "skill active read" ON public.skills FOR SELECT TO authenticated
  USING (is_active OR (select public.is_admin((select auth.uid()))));
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE roles && ARRAY['public','anon']::name[] AND concat(qual, ' ', with_check) ~ '(is_admin|has_role)\(') THEN
    RAISE EXCEPTION 'a policy for signed-out visitors still calls is_admin or has_role';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

-- 6. Request a call: link + notify atomically
CREATE OR REPLACE FUNCTION public.request_call(_worker uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); conv uuid; req uuid; caller text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF _worker IS NULL OR _worker = uid THEN RAISE EXCEPTION 'You cannot request a call with yourself'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.workers WHERE user_id = _worker) OR NOT public.can_view_worker(_worker) THEN
    RAISE EXCEPTION 'Service provider not found';
  END IF;
  SELECT id INTO conv FROM public.conversations
    WHERE client_id = uid AND worker_id = _worker
    ORDER BY (booking_id IS NULL) DESC, created_at LIMIT 1;
  IF conv IS NULL THEN
    INSERT INTO public.conversations(client_id, worker_id) VALUES (uid, _worker) RETURNING id INTO conv;
  END IF;
  INSERT INTO public.call_requests(requested_by, conversation_id) VALUES (uid, conv) RETURNING id INTO req;
  SELECT nullif(btrim(full_name), '') INTO caller FROM public.profiles WHERE id = uid;
  INSERT INTO public.notifications(user_id, type, title, body, related_entity_type, related_entity_id)
    VALUES (_worker, 'call_request', 'Call requested',
            coalesce(caller, 'A client') || ' would like to speak with you. Open your messages to reply.',
            'call_request', req);
  RETURN req;
END $$;
REVOKE EXECUTE ON FUNCTION public.request_call(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_call(uuid) TO authenticated, service_role;

-- 7. Search in the database, page by page (runs with the caller's own access)
CREATE OR REPLACE FUNCTION public.search_providers(
  _q text DEFAULT '', _category_ids uuid[] DEFAULT NULL, _verified boolean DEFAULT false,
  _sort text DEFAULT 'rating', _lat double precision DEFAULT NULL, _lng double precision DEFAULT NULL,
  _limit integer DEFAULT 24, _offset integer DEFAULT 0)
RETURNS TABLE(user_id uuid, bio text, hourly_rate numeric, rating_avg numeric, rating_count integer,
  verification_status text, full_name text, avatar_url text, distance_km double precision,
  area_name text, lat double precision, lng double precision, radius_km numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH needle AS (
    SELECT nullif(btrim(coalesce(_q, '')), '') AS q,
           '%' || replace(replace(replace(btrim(coalesce(_q, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS pat
  )
  SELECT w.user_id, w.bio, w.hourly_rate, w.rating_avg, w.rating_count, w.verification_status::text,
         p.full_name, p.avatar_url, a.km, a.name, a.lat, a.lng, a.radius_km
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
    AND (_category_ids IS NULL OR EXISTS (
      SELECT 1 FROM public.worker_categories wc WHERE wc.worker_id = w.user_id AND wc.category_id = ANY(_category_ids)))
    AND (n.q IS NULL
      OR w.bio ILIKE n.pat
      OR p.full_name ILIKE n.pat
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
$$;
GRANT EXECUTE ON FUNCTION public.search_providers(text, uuid[], boolean, text, double precision, double precision, integer, integer) TO anon, authenticated, service_role;