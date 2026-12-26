-- Checks per-site access on an empty, throwaway Postgres (never the live
-- project). It stubs the parts of Supabase the migrations use, runs them in
-- order, and stops at the first failed check. From the repo root:
--   createdb members_test
--   psql -v ON_ERROR_STOP=1 -d members_test -f supabase-members/tests/site-access.sql
create role anon;
create role authenticated;
create schema auth;
grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

\ir ../migrations/20261215010000_subscriptions.sql
\ir ../migrations/20261216010000_member_access.sql

-- Rows that exist before the change: an Inbox founder, a comp, an unmapped price.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-00000000000' || n)::uuid, 'u' || n || '@example.com' from generate_series(1, 8) n;
insert into public.subscriptions (stripe_subscription_id, stripe_customer_id, user_id, plan, status) values
  ('s1', 'c1', '00000000-0000-0000-0000-000000000001', 'founding_monthly', 'active'),
  ('s3', 'c3', '00000000-0000-0000-0000-000000000003', 'unknown', 'active');
insert into public.comps (user_id, reason) values ('00000000-0000-0000-0000-000000000002', 'press');

\ir ../migrations/20261219010000_owner_alerts.sql
\ir ../migrations/20261226210000_site_access.sql

insert into public.subscriptions (stripe_subscription_id, stripe_customer_id, user_id, plan, status) values
  ('s4', 'c4', '00000000-0000-0000-0000-000000000004', 'social', 'active'),
  ('s5', 'c5', '00000000-0000-0000-0000-000000000005', 'all_access', 'past_due'),
  ('s6', 'c6', '00000000-0000-0000-0000-000000000006', 'all_access', 'canceled'),
  ('s7', 'c7', '00000000-0000-0000-0000-000000000007', 'page', 'active');
insert into public.comps (user_id, reason, sites, expires_at) values
  ('00000000-0000-0000-0000-000000000006', 'expired', '{inbox}', now() - interval '1 day'),
  ('00000000-0000-0000-0000-000000000008', 'social only', '{social}', null);

create schema checks;
grant usage on schema checks to authenticated;
create function checks.expect_access(n int, want text) returns void language plpgsql as $$
declare got text;
begin
  perform set_config('test.uid', '00000000-0000-0000-0000-00000000000' || n, true);
  select coalesce(string_agg(s, ',' order by s), '') into got
    from unnest(array['inbox', 'page', 'social']) s where public.has_access(s);
  if got <> want then raise exception 'user %: opens "%", expected "%"', n, got, want; end if;
  if public.has_access() <> public.has_access('inbox') then raise exception 'user %: has_access() is not Inbox', n; end if;
end $$;

begin;
set local role authenticated;
select checks.expect_access(1, 'inbox');              -- Inbox founder, unchanged
select checks.expect_access(2, 'inbox');              -- existing comp, unchanged
select checks.expect_access(3, '');                   -- unmapped price
select checks.expect_access(4, 'social');             -- Social member
select checks.expect_access(5, 'inbox,page,social');  -- all-access, payment retrying
select checks.expect_access(6, '');                   -- canceled, comp expired
select checks.expect_access(7, 'page');               -- Page member
select checks.expect_access(8, 'social');             -- Social-only comp
commit;

-- An upgrade changes the plan on the same subscription.
update public.subscriptions set plan = 'all_access' where stripe_subscription_id = 's1';
begin;
set local role authenticated;
select checks.expect_access(1, 'inbox,page,social');
commit;

do $$
begin
  if has_function_privilege('anon', 'public.has_access(text)', 'execute')
    or has_function_privilege('anon', 'public.has_access()', 'execute')
    or has_table_privilege('authenticated', 'public.plans', 'select')
    or has_table_privilege('authenticated', 'public.price_plans', 'select')
  then raise exception 'access is wider than intended'; end if;
  begin
    update public.subscriptions set plan = 'no_such_plan' where stripe_subscription_id = 's4';
    raise exception 'a plan outside public.plans was accepted';
  exception when foreign_key_violation then null;
  end;
end $$;

\echo 'site access: all checks passed'
