CREATE OR REPLACE FUNCTION public.can_view_worker(_wid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.workers w WHERE w.user_id = _wid AND w.is_listed)
    OR _wid = auth.uid()
    OR public.is_admin(auth.uid())
    OR EXISTS (SELECT 1 FROM public.booking_requests r WHERE r.worker_id = _wid AND r.client_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.worker_id = _wid AND b.client_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.can_view_worker(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "port public read" ON public.portfolio_items;
CREATE POLICY "port visible read" ON public.portfolio_items FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "wc public read" ON public.worker_categories;
CREATE POLICY "wc visible read" ON public.worker_categories FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "ws public read" ON public.worker_skills;
CREATE POLICY "ws visible read" ON public.worker_skills FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "avr public read" ON public.availability_rules;
CREATE POLICY "avr visible read" ON public.availability_rules FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "ave public read" ON public.availability_exceptions;
CREATE POLICY "ave visible read" ON public.availability_exceptions FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "areas public read" ON public.service_areas;
CREATE POLICY "areas visible read" ON public.service_areas FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "custom skills public read" ON public.worker_custom_skills;
CREATE POLICY "custom skills visible read" ON public.worker_custom_skills FOR SELECT TO anon, authenticated USING (public.can_view_worker(worker_id));
DROP POLICY IF EXISTS "reviews public read" ON public.reviews;
CREATE POLICY "reviews visible read" ON public.reviews FOR SELECT TO anon, authenticated
  USING (public.can_view_worker(worker_id) OR client_id = auth.uid());

DROP POLICY IF EXISTS "cat public read" ON public.categories;
CREATE POLICY "cat named read" ON public.categories FOR SELECT TO anon, authenticated USING (char_length(btrim(name)) > 0);
DROP POLICY IF EXISTS "skill public read" ON public.skills;
CREATE POLICY "skill named read" ON public.skills FOR SELECT TO anon, authenticated USING (char_length(btrim(name)) > 0);