-- Links a purchase to a login when both have the same email and the login has
-- confirmed it. It works in either order: a purchase finds an existing login,
-- and a login picks up waiting purchases once its email is confirmed. An
-- unconfirmed email never links, because anyone could type it. A link already
-- made is never moved here, even if the email later changes in Stripe.

create function public.link_purchase_to_login() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.user_id is null and new.email is not null then
    select u.id into new.user_id from auth.users u
    where pg_catalog.lower(u.email) = new.email
      and u.email_confirmed_at is not null
      and not u.is_sso_user
    limit 1;
  end if;
  return new;
end;
$$;

create trigger subscriptions_link_login
  before insert or update on public.subscriptions
  for each row execute function public.link_purchase_to_login();

create function public.link_login_to_purchases() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is not null and new.email_confirmed_at is not null and not new.is_sso_user then
    update public.subscriptions s set user_id = new.id
    where s.user_id is null and s.email = pg_catalog.lower(new.email);
  end if;
  return new;
end;
$$;

create trigger members_link_purchases
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.link_login_to_purchases();

revoke execute on function public.link_purchase_to_login(), public.link_login_to_purchases() from public, anon, authenticated;

-- Purchases recorded before this migration.
update public.subscriptions s set user_id = u.id
from auth.users u
where s.user_id is null and s.email = pg_catalog.lower(u.email)
  and u.email_confirmed_at is not null and not u.is_sso_user;

-- One row per purchase the webhook has claimed for an invite, so Stripe's
-- retries and repeat events never invite the same purchase twice.
create table public.member_invites (
  stripe_subscription_id text primary key
    references public.subscriptions (stripe_subscription_id) on delete cascade,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);

alter table public.member_invites enable row level security;
revoke all on table public.member_invites from anon, authenticated;
