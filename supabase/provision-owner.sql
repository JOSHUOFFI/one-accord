-- Run once in the Supabase SQL editor AFTER inviting and verifying the owner account.
-- Returns no rows if the invited account does not exist or is not email-verified.
insert into public.admin_profiles(user_id,email,role,active)
select id,lower(email),'owner',true
from auth.users
where lower(email)='chi2003david@gmail.com' and email_confirmed_at is not null
on conflict(user_id) do update set email=excluded.email,role='owner',active=true;

-- Check the provisioned mapping. Do not grant INSERT/UPDATE on admin_profiles to anon/authenticated.
select user_id,email,role,active from public.admin_profiles where lower(email)='chi2003david@gmail.com';
