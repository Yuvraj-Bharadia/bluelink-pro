
revoke all on function public.ensure_referral_code(uuid) from public, anon, authenticated;
revoke all on function public.my_referral_code() from public, anon;
revoke all on function public.my_referrals() from public, anon;
grant execute on function public.my_referral_code() to authenticated;
grant execute on function public.my_referrals() to authenticated;
