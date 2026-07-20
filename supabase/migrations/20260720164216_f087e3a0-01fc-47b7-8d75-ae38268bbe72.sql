
-- avatars & portfolio: authenticated read, owner write
create policy "avatars read auth" on storage.objects for select to authenticated
  using (bucket_id = 'avatars');
create policy "avatars owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "portfolio read auth" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio');
create policy "portfolio owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "portfolio owner update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "portfolio owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);

-- worker documents: strictly owner-only
create policy "docs owner read" on storage.objects for select to authenticated
  using (bucket_id = 'worker-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "docs owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'worker-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "docs owner update" on storage.objects for update to authenticated
  using (bucket_id = 'worker-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "docs owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'worker-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- message attachments & booking photos: sender-only path prefix
create policy "msg read owner" on storage.objects for select to authenticated
  using (bucket_id = 'message-attachments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "msg write owner" on storage.objects for insert to authenticated
  with check (bucket_id = 'message-attachments' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "photos read owner" on storage.objects for select to authenticated
  using (bucket_id = 'booking-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos write owner" on storage.objects for insert to authenticated
  with check (bucket_id = 'booking-photos' and (storage.foldername(name))[1] = auth.uid()::text);
