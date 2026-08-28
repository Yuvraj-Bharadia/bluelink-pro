
create table if not exists public.referral_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
grant select on public.referral_codes to authenticated;
grant all on public.referral_codes to service_role;
alter table public.referral_codes enable row level security;
drop policy if exists "refcode self read" on public.referral_codes;
create policy "refcode self read" on public.referral_codes for select to authenticated
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create table if not exists public.raffle_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  referral_id uuid references public.referrals(id) on delete cascade,
  reason text not null default 'referral',
  draw_name text not null default 'AED 500 Raffle',
  created_at timestamptz not null default now()
);
grant select on public.raffle_entries to authenticated;
grant all on public.raffle_entries to service_role;
alter table public.raffle_entries enable row level security;
drop policy if exists "raffle self read" on public.raffle_entries;
create policy "raffle self read" on public.raffle_entries for select to authenticated
  using (auth.uid() = user_id or public.is_admin(auth.uid()));
drop policy if exists "raffle admin all" on public.raffle_entries;
create policy "raffle admin all" on public.raffle_entries for all to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

alter table public.referrals add column if not exists code text;

create or replace function public.ensure_referral_code(_uid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare existing text; candidate text;
begin
  select code into existing from public.referral_codes where user_id = _uid;
  if existing is not null then return existing; end if;
  loop
    candidate := 'BL' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.referral_codes where code = candidate);
  end loop;
  insert into public.referral_codes(user_id, code) values (_uid, candidate)
    on conflict (user_id) do nothing;
  select code into existing from public.referral_codes where user_id = _uid;
  return existing;
end $$;
grant execute on function public.ensure_referral_code(uuid) to authenticated;

create or replace function public.my_referral_code()
returns text language sql security definer set search_path = public as $$
  select public.ensure_referral_code(auth.uid())
$$;
grant execute on function public.my_referral_code() to authenticated;

create or replace function public.my_referrals()
returns table(referee_name text, joined_at timestamptz, reward_status text)
language sql stable security definer set search_path = public as $$
  select coalesce(p.full_name, 'New worker'), r.created_at, r.reward_status
  from public.referrals r
  left join public.profiles p on p.id = r.referee_id
  where r.referrer_id = auth.uid()
  order by r.created_at desc
$$;
grant execute on function public.my_referrals() to authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen_role public.app_role := coalesce((new.raw_user_meta_data->>'role')::public.app_role, 'client');
  full_name_val text := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1));
  ref_code text := nullif(upper(trim(new.raw_user_meta_data->>'referral_code')), '');
  referrer uuid;
  new_ref_id uuid;
begin
  insert into public.profiles(id, email, full_name)
    values (new.id, new.email, full_name_val)
    on conflict (id) do nothing;

  if chosen_role not in ('client','worker') then chosen_role := 'client'; end if;
  insert into public.user_roles(user_id, role) values (new.id, chosen_role)
    on conflict do nothing;

  if lower(new.email) = 'yuvrajbharadia0@gmail.com' then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;

  insert into public.wallets(user_id) values (new.id) on conflict do nothing;

  if chosen_role = 'client' then
    insert into public.clients(user_id) values (new.id) on conflict do nothing;
  else
    insert into public.workers(user_id) values (new.id) on conflict do nothing;
    perform public.ensure_referral_code(new.id);
  end if;

  if ref_code is not null then
    select user_id into referrer from public.referral_codes where code = ref_code;
    if referrer is not null and referrer <> new.id then
      insert into public.referrals(referrer_id, referee_id, reward_status, code)
        values (referrer, new.id, 'entered', ref_code)
        on conflict (referrer_id, referee_id) do nothing
        returning id into new_ref_id;
      if new_ref_id is not null then
        insert into public.raffle_entries(user_id, referral_id, reason)
          values (referrer, new_ref_id, 'referred_a_worker'),
                 (new.id, new_ref_id, 'joined_via_referral');
        insert into public.notifications(user_id, type, title, body)
          values (referrer, 'system', 'You earned a raffle entry',
                  full_name_val || ' joined BlueLink with your referral link. You are entered into the AED 500 draw.');
      end if;
    end if;
  end if;

  return new;
end $$;

insert into public.referral_codes(user_id, code)
select w.user_id, 'BL' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
from public.workers w
where not exists (select 1 from public.referral_codes rc where rc.user_id = w.user_id)
on conflict do nothing;

insert into public.user_roles(user_id, role)
select u.id, 'admin' from auth.users u
where lower(u.email) = 'yuvrajbharadia0@gmail.com'
on conflict do nothing;
