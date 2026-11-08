DROP POLICY IF EXISTS "worker auth read" ON public.workers;
DROP POLICY IF EXISTS "worker public read" ON public.workers;
CREATE POLICY "worker public listed read" ON public.workers FOR SELECT TO anon
  USING (is_listed = true);
CREATE POLICY "worker auth scoped read" ON public.workers FOR SELECT TO authenticated
  USING (
    is_listed = true
    OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.booking_requests r WHERE r.worker_id = workers.user_id AND r.client_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.worker_id = workers.user_id AND b.client_id = auth.uid())
  );