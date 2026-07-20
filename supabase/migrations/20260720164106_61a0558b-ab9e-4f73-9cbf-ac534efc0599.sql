
-- fix mutable search_path on remaining functions
alter function public.tg_touch_updated_at() set search_path = public;
alter function public.workers_within_radius(double precision, double precision, double precision) set search_path = public;

-- lock down SECURITY DEFINER helpers so only authenticated (and internal SQL) can call
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.is_admin(uuid) from public, anon;
revoke execute on function public.enforce_booking_transition() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.workers_within_radius(double precision, double precision, double precision) from public, anon;
grant execute on function public.workers_within_radius(double precision, double precision, double precision) to anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
grant execute on function public.is_admin(uuid) to authenticated;

-- Replace overly permissive history insert with participant/admin check
drop policy if exists "bsh insert via trigger" on public.booking_status_history;
create policy "bsh participants insert" on public.booking_status_history for insert to authenticated
  with check (
    exists(select 1 from public.bookings b where b.id = booking_id and (auth.uid() in (b.client_id, b.worker_id) or public.is_admin(auth.uid())))
  );
