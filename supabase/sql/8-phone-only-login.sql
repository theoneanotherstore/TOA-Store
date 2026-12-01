-- Phone-only customer login (WhatsApp code, no customer email). Run once in Supabase SQL Editor, BEFORE deploying the new wa-otp. Safe to re-run.

-- 1) codes are now one "auth" purpose for sign-up and log-in together
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.wa_otps'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%purpose%'
  loop execute format('alter table public.wa_otps drop constraint %I', c); end loop;
end $$;
alter table public.wa_otps add constraint wa_otps_purpose_check check (purpose in ('signup','login','auth'));

-- 2) the server finds the login identifier in auth.users (internal address for new customers, the old email for older accounts)
drop function if exists public.wa_find_account(text);
create function public.wa_find_account(p text) returns table (id uuid, name text, email text, marketing_opt_in boolean)
language sql stable security definer set search_path = public, auth as $$
  select a.id, a.name, u.email::text, a.marketing_opt_in
  from public.customer_accounts a join auth.users u on u.id = a.id
  where right(regexp_replace(coalesce(a.phone,''), '\D', '', 'g'), 10) = p limit 1
$$;
revoke all on function public.wa_find_account(text) from public, anon, authenticated;
grant execute on function public.wa_find_account(text) to service_role;

-- 3) never copy the internal address into customer_accounts (so the admin Customers screen shows phone and name only)
create or replace function public.handle_customer_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_user_meta_data->>'account_type', '') = 'customer' then
    insert into public.customer_accounts (id, name, email, phone)
    values (new.id,
            left(nullif(trim(new.raw_user_meta_data->>'name'), ''), 100),
            case when new.email like '%@wa.toa.invalid' then null else new.email end,
            left(nullif(trim(new.raw_user_meta_data->>'phone'), ''), 30))
    on conflict (id) do nothing;
  end if;
  return new;
exception when others then
  return new;
end $$;
