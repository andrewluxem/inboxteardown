-- Read-only login role for signup-alert polling of public.inboxteardown_signups.
-- Password is set out-of-band via SCRAM-SHA-256 verifier.

create role signup_alert_reader
  login
  noinherit
  nosuperuser
  nocreatedb
  nocreaterole
  noreplication
  nobypassrls
  connection limit 2;

alter role signup_alert_reader set statement_timeout = '5s';

grant select on table public.inboxteardown_signups to signup_alert_reader;

create policy inboxteardown_signups_select_alert_reader
  on public.inboxteardown_signups
  as permissive
  for select
  to signup_alert_reader
  using (true);
