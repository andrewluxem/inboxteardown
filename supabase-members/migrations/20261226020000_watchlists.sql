-- Saved watchlists: up to 5 brands per login, added and removed by the member
-- from /app/watchlist/. brand_slug is the scoreboard's slug; this database
-- doesn't hold the brand list, so the site checks a slug is a tracked brand
-- before adding it. Rows stay when access lapses, so a returning member finds
-- their list.

create table public.watchlist_brands (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  brand_slug text not null
    constraint watchlist_brands_slug_check check (brand_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(brand_slug) <= 80),
  added_at timestamptz not null default now(),
  primary key (user_id, brand_slug)
);

alter table public.watchlist_brands enable row level security;
revoke all on public.watchlist_brands from anon, authenticated;

-- Members can name only the brand: user_id always comes from their session.
grant select, delete on public.watchlist_brands to authenticated;
grant insert (brand_slug) on public.watchlist_brands to authenticated;

create policy watchlist_brands_select on public.watchlist_brands for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy watchlist_brands_insert on public.watchlist_brands for insert to authenticated
  with check (user_id = (select auth.uid()) and ((select public.has_access('inbox')) or (select public.is_admin())));
create policy watchlist_brands_delete on public.watchlist_brands for delete to authenticated
  using (user_id = (select auth.uid()));

-- The 5-brand cap (WATCHLIST_CAP in src/dashboard/lib.ts). The lock makes two
-- adds at once wait for each other, so they can't both see 4 and reach 6. A
-- brand already on the list passes through to the primary key.
create function public.watchlist_cap() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text, 0));
  if exists (select 1 from public.watchlist_brands w where w.user_id = new.user_id and w.brand_slug = new.brand_slug) then
    return new;
  end if;
  if (select count(*) from public.watchlist_brands w where w.user_id = new.user_id) >= 5 then
    raise exception 'watchlist_full' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.watchlist_cap() from public, anon, authenticated;

create trigger watchlist_brands_cap before insert on public.watchlist_brands
  for each row execute function public.watchlist_cap();
