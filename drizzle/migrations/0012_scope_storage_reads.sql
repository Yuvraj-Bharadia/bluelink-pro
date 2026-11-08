DROP POLICY IF EXISTS "avatars read auth" ON storage.objects;
CREATE POLICY "avatars read auth" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (auth.uid())::text);
DROP POLICY IF EXISTS "portfolio read auth" ON storage.objects;
CREATE POLICY "portfolio read auth" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'portfolio' AND (
  (storage.foldername(name))[1] = (auth.uid())::text
  OR ((storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' AND public.can_view_worker(((storage.foldername(name))[1])::uuid))
));