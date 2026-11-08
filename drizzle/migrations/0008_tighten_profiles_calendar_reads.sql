DROP POLICY IF EXISTS "profiles public read" ON public.profiles;
GRANT SELECT ON public.display_profiles TO anon, authenticated;

DROP POLICY IF EXISTS "calendar public busy read" ON public.calendar_entries;
CREATE VIEW public.provider_busy_times WITH (security_barrier = true) AS
  SELECT worker_id, starts_at, ends_at FROM public.calendar_entries;
GRANT SELECT ON public.provider_busy_times TO anon, authenticated;