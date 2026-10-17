CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  end if;

  perform public.ensure_referral_code(new.id);

  if ref_code is not null then
    select user_id into referrer from public.referral_codes where code = ref_code;
    if referrer is not null and referrer <> new.id then
      insert into public.referrals(referrer_id, referee_id, reward_status, code)
        values (referrer, new.id, 'entered', ref_code)
        on conflict (referrer_id, referee_id) do nothing
        returning id into new_ref_id;
      if new_ref_id is not null then
        insert into public.raffle_entries(user_id, referral_id, reason)
          values (referrer, new_ref_id, 'referred_a_' || chosen_role::text),
                 (new.id, new_ref_id, 'joined_via_referral');
        insert into public.notifications(user_id, type, title, body)
          values (referrer, 'system', 'You earned a raffle entry',
                  full_name_val || ' joined BlueLink with your referral link. You are entered into the AED 500 draw.');
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- Backfill referral codes for existing clients who don't have one yet
INSERT INTO public.referral_codes (user_id, code)
SELECT ur.user_id, 'BL' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
FROM public.user_roles ur
WHERE ur.role = 'client'
  AND NOT EXISTS (SELECT 1 FROM public.referral_codes rc WHERE rc.user_id = ur.user_id);