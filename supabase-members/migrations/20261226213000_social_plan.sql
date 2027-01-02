-- The Social Teardown Watchlist plan: opens Social only. Any number of Stripe
-- prices can map to it (the webhook's STRIPE_PRICES_SOCIAL secret). Run this
-- after 20261226010000_product_access.sql and before setting that secret.
alter table public.subscriptions drop constraint subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check
  check (plan in ('founding_monthly', 'founding_annual', 'standard_monthly', 'teardown_monthly', 'social', 'unknown'));

insert into public.plan_products (plan, product) values ('social', 'social');
