ALTER TABLE public.user_roles ADD COLUMN is_primary boolean NOT NULL DEFAULT false;
WITH preferred AS (SELECT DISTINCT ON (user_id) id FROM public.user_roles WHERE role IN ('client','worker') ORDER BY user_id, CASE WHEN role='worker' THEN 0 ELSE 1 END, created_at) UPDATE public.user_roles r SET is_primary=true FROM preferred p WHERE r.id=p.id;
CREATE UNIQUE INDEX user_roles_one_primary ON public.user_roles(user_id) WHERE is_primary;
ALTER TABLE public.user_roles ADD CONSTRAINT primary_role_not_admin CHECK (NOT is_primary OR role IN ('client','worker'));
CREATE VIEW public.account_directory WITH (security_invoker=true) AS SELECT p.id AS user_id,p.full_name,p.email,CASE r.role WHEN 'worker' THEN 'service_provider' ELSE 'client' END AS account_type,r.role AS internal_role,p.created_at FROM public.profiles p JOIN public.user_roles r ON r.user_id=p.id AND r.is_primary;
GRANT SELECT ON public.account_directory TO authenticated;
GRANT ALL ON public.account_directory TO service_role;
COMMENT ON VIEW public.account_directory IS 'Account types derived from protected user_roles; own account or admin access via underlying RLS.';
CREATE OR REPLACE FUNCTION public.select_account_type(_role text, _referral_code text DEFAULT NULL) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); selected public.app_role; referrer uuid; referral uuid;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF _role NOT IN ('client','worker') OR _role IS NULL THEN RAISE EXCEPTION 'Choose client or service provider'; END IF;
 selected:=_role::public.app_role;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account profile not found'; END IF;
 UPDATE public.user_roles SET is_primary=false WHERE user_id=uid AND is_primary;
 INSERT INTO public.user_roles(user_id,role,is_primary) VALUES(uid,selected,true) ON CONFLICT(user_id,role) DO UPDATE SET is_primary=true;
 IF selected='worker' THEN INSERT INTO public.workers(user_id) VALUES(uid) ON CONFLICT DO NOTHING;
 ELSE INSERT INTO public.clients(user_id) VALUES(uid) ON CONFLICT DO NOTHING; END IF;
 PERFORM public.ensure_referral_code(uid);
 IF nullif(trim(_referral_code),'') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.referrals WHERE referee_id=uid) THEN
  SELECT user_id INTO referrer FROM public.referral_codes WHERE code=upper(trim(_referral_code));
  IF referrer IS NOT NULL AND referrer<>uid THEN
   INSERT INTO public.referrals(referrer_id,referee_id,reward_status,code) VALUES(referrer,uid,'entered',upper(trim(_referral_code))) ON CONFLICT DO NOTHING RETURNING id INTO referral;
   IF referral IS NOT NULL THEN
    INSERT INTO public.raffle_entries(user_id,referral_id,reason) VALUES(referrer,referral,'referred_a_'||_role),(uid,referral,'joined_via_referral');
   END IF;
  END IF;
 END IF;
 RETURN _role;
END $$;
REVOKE ALL ON FUNCTION public.select_account_type(text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.select_account_type(text,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE chosen_role public.app_role:=CASE WHEN new.raw_user_meta_data->>'role'='worker' THEN 'worker'::public.app_role ELSE 'client'::public.app_role END;
 full_name_val text:=coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1));
 ref_code text:=nullif(upper(trim(new.raw_user_meta_data->>'referral_code')),''); referrer uuid; new_ref_id uuid;
BEGIN
 INSERT INTO public.profiles(id,email,full_name) VALUES(new.id,new.email,full_name_val) ON CONFLICT DO NOTHING;
 INSERT INTO public.user_roles(user_id,role,is_primary) VALUES(new.id,chosen_role,true) ON CONFLICT DO NOTHING;
 INSERT INTO public.wallets(user_id) VALUES(new.id) ON CONFLICT DO NOTHING;
 IF chosen_role='client' THEN INSERT INTO public.clients(user_id) VALUES(new.id) ON CONFLICT DO NOTHING; ELSE INSERT INTO public.workers(user_id) VALUES(new.id) ON CONFLICT DO NOTHING; END IF;
 PERFORM public.ensure_referral_code(new.id);
 IF ref_code IS NOT NULL THEN
  SELECT user_id INTO referrer FROM public.referral_codes WHERE code=ref_code;
  IF referrer IS NOT NULL AND referrer<>new.id THEN
   INSERT INTO public.referrals(referrer_id,referee_id,reward_status,code) VALUES(referrer,new.id,'entered',ref_code) ON CONFLICT DO NOTHING RETURNING id INTO new_ref_id;
   IF new_ref_id IS NOT NULL THEN
    INSERT INTO public.raffle_entries(user_id,referral_id,reason) VALUES(referrer,new_ref_id,'referred_a_'||chosen_role::text),(new.id,new_ref_id,'joined_via_referral');
    INSERT INTO public.notifications(user_id,type,title,body) VALUES(referrer,'system','You earned a raffle entry',full_name_val||' joined BlueLink with your referral link. You are entered into the AED 500 draw.');
   END IF;
  END IF;
 END IF;
 RETURN new;
END $$;