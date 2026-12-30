import { describe, expect, it } from 'vitest';
import { flatten } from '../src/lib/brands';
import type { ScoreboardDay } from '../src/lib/schemas';
import { brandHistory, rateSpan, watchlistFeed, weekOf } from '../src/dashboard/lib';
import { addBrand, countBySlug, loadWatchlist } from '../src/dashboard/watchlist';
import { planCard } from '../src/dashboard/account';
import { DASHBOARD_ROUTES, dashboardRoutes, isDashboardPath } from '../src/integrations/dashboard-preview';
import { dims, makeEmail } from './helpers';

function board(date: string, sends: { slug: string; industry: 'food' | 'home'; at: string; score: number }[]): ScoreboardDay {
  return {
    date,
    generated_at: new Date(`${date}T13:00:00Z`),
    rubric_version: '1.0',
    checks_version: 'unknown',
    emails: sends.map((s, i) => makeEmail({ id: `${s.slug}-${date}-${i}`, brand: s.slug.toUpperCase(), brand_slug: s.slug, industry: s.industry, sent_at: new Date(s.at), dimensions: dims(s.score) })),
  };
}

const food = ['a', 'b', 'c', 'd', 'e', 'f'];
const days = [
  board('2026-11-02', food.map((slug) => ({ slug, industry: 'food' as const, at: '2026-11-01T18:00:00Z', score: 3 }))),
  board('2026-11-20', [
    { slug: 'a', industry: 'food', at: '2026-11-19T18:00:00Z', score: 5 },
    { slug: 'a', industry: 'food', at: '2026-11-19T20:00:00Z', score: 4 },
    { slug: 'b', industry: 'food', at: '2026-11-19T19:00:00Z', score: 4 },
    { slug: 'z', industry: 'home', at: '2026-11-19T19:00:00Z', score: 2 },
    { slug: 'z', industry: 'home', at: '2026-11-19T21:00:00Z', score: 2 },
    { slug: 'z', industry: 'home', at: '2026-11-19T22:00:00Z', score: 2 },
  ]),
];
const all = flatten(days);
const end = '2026-11-19';

describe('dashboard prototype data', () => {
  it('groups the feed by send day, newest first, inside the window', () => {
    const feed = watchlistFeed(all, ['a', 'b'], end, 14);
    expect(feed.map((d) => d.date)).toEqual(['2026-11-19']);
    expect(feed[0]!.sends.map((s) => s.email.brand_slug)).toEqual(['a', 'b', 'a']);
    expect(watchlistFeed(all, ['a'], end, 30).map((d) => d.date)).toEqual(['2026-11-19', '2026-11-01']);
  });

  it('keeps every send in a brand history', () => {
    const h = brandHistory(all, 'a', end)!;
    expect(h.sends).toHaveLength(3);
    expect(h.trackedSince).toBe('2026-11-01');
    expect(h.avg30).not.toBeNull();
    expect(brandHistory(all, 'missing', end)).toBeUndefined();
  });

  it('says how many days a short weekly rate covers', () => {
    expect(rateSpan({ trackedDays: 11 })).toBe('over 11 days');
    expect(rateSpan({ trackedDays: 1 })).toBe('over 1 day');
    expect(rateSpan({ trackedDays: 30 })).toBe('');
  });

  it('starts weeks on Monday', () => {
    expect(weekOf('2026-11-19')).toBe('2026-11-16');
    expect(weekOf('2026-11-16')).toBe('2026-11-16');
  });
});

describe('saved watchlists', () => {
  // Just enough of the query builder: every step returns itself, awaiting gives the result.
  const db = (result: unknown) => {
    const q: any = new Proxy({}, { get: (_, k) => (k === 'then' ? (ok: (r: unknown) => void) => ok(result) : () => q) });
    return q;
  };

  it('reads slugs in order and throws rather than showing an empty list on failure', async () => {
    await expect(loadWatchlist(db({ data: [{ brand_slug: 'b' }, { brand_slug: 'a' }], error: null }), 'u')).resolves.toEqual(['b', 'a']);
    await expect(loadWatchlist(db({ data: null, error: { message: 'down' } }), 'u')).rejects.toThrow('down');
  });

  it('treats a repeat add as saved, a sixth brand as full, and anything else as an error', async () => {
    await expect(addBrand(db({ error: null }), 'a')).resolves.toBe('added');
    await expect(addBrand(db({ error: { code: '23505', message: 'duplicate' } }), 'a')).resolves.toBe('added');
    await expect(addBrand(db({ error: { code: 'P0001', message: 'watchlist_full' } }), 'a')).resolves.toBe('full');
    await expect(addBrand(db({ error: { code: '42501', message: 'denied' } }), 'a')).rejects.toThrow('denied');
  });

  it('counts watchers per brand, most watched first', () => {
    expect(countBySlug(['b', 'a', 'c', 'c'])).toEqual([{ slug: 'c', count: 2 }, { slug: 'a', count: 1 }, { slug: 'b', count: 1 }]);
  });
});

describe('account plan card', () => {
  const sub = { plan: 'founding_monthly', status: 'active', current_period_end: '2027-01-19T18:00:00Z', cancel_at_period_end: false };
  const canceled = { ...sub, status: 'canceled' };
  const now = new Date('2026-12-26T00:00:00Z');

  it('shows the live subscription, even behind a newer canceled one', () => {
    expect(planCard([canceled, sub], [], false, now)).toEqual({ name: 'Founding monthly', status: 'Active', date: { label: 'Renews', value: 'Jan 19, 2027' } });
    expect(planCard([{ ...sub, cancel_at_period_end: true }], [], false, now).date?.label).toBe('Access ends');
    expect(planCard([{ ...sub, status: 'past_due' }], [], false, now).status).toBe('Payment past due');
  });

  it('shows the comp, not the old subscription, for a comped former customer', () => {
    expect(planCard([canceled], [{ expires_at: null }], false, now)).toEqual({ name: 'Complimentary', status: 'Active', date: { label: 'Ends', value: 'No end date' } });
  });

  it('never gives an ended plan a renewal date, and ignores expired comps', () => {
    expect(planCard([canceled], [{ expires_at: '2026-12-01T00:00:00Z' }], false, now)).toEqual({ name: 'Founding monthly', status: 'Ended' });
  });
});

describe('dashboard routes', () => {
  const members = { PUBLIC_MEMBERS_SUPABASE_URL: 'https://x.supabase.co', PUBLIC_MEMBERS_SUPABASE_KEY: 'k' };
  const patterns = (env: Record<string, string>) => dashboardRoutes(env).map((r) => r.pattern);

  it('has every page on previews and with the explicit flag', () => {
    expect(dashboardRoutes({ VERCEL_ENV: 'preview' })).toEqual(DASHBOARD_ROUTES);
    expect(dashboardRoutes({ DASHBOARD_PREVIEW: '1' })).toEqual(DASHBOARD_ROUTES);
  });
  it('has none in CI, or in production until both members settings are there', () => {
    expect(patterns({})).toEqual([]);
    expect(patterns(members)).toEqual([]);
    expect(patterns({ VERCEL_ENV: 'production' })).toEqual([]);
    expect(patterns({ VERCEL_ENV: 'production', PUBLIC_MEMBERS_SUPABASE_URL: 'https://x.supabase.co' })).toEqual([]);
    expect(patterns({ VERCEL_ENV: 'production', ...members, PUBLIC_MEMBERS_SUPABASE_KEY: ' ' })).toEqual([]);
  });
  it('has the member and sign-in pages in production, never the admin ones', () => {
    const live = patterns({ VERCEL_ENV: 'production', ...members });
    expect(live).toEqual(expect.arrayContaining(['/app', '/app/watchlist', '/login', '/logout']));
    expect(live.filter((p) => p.startsWith('/admin'))).toEqual([]);
    expect(live).toHaveLength(DASHBOARD_ROUTES.filter((r) => !r.pattern.startsWith('/admin')).length);
  });

  it('keeps every route under /app/, /admin/ or sign-in', () => {
    for (const r of DASHBOARD_ROUTES) expect(isDashboardPath(r.pattern)).toBe(true);
    expect(isDashboardPath('/apple/')).toBe(false);
    expect(isDashboardPath('/administer/')).toBe(false);
  });
});

import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';
import { areaOf, decide, loadMember, safeNext } from '../src/lib/members';
import { membersConfig } from '../src/lib/members-config';
import { adminOverview, issueOf, memberHasAccess, rowId, type MemberRow } from '../src/dashboard/admin-data';

describe('member gate', () => {
  const member = { isAdmin: false, hasAccess: true };
  const lapsed = { isAdmin: false, hasAccess: false };
  const admin = { isAdmin: true, hasAccess: false };

  it('sends signed-out visitors to sign-in, keeping where they were going', () => {
    expect(decide('app', '/app/archive/', null)).toEqual({ kind: 'login', to: '/login/?next=%2Fapp%2Farchive%2F' });
  });

  it('lets members and admins into /app/ but not lapsed accounts', () => {
    expect(decide('app', '/app/', member).kind).toBe('allow');
    expect(decide('app', '/app/', admin).kind).toBe('allow');
    expect(decide('app', '/app/', lapsed).kind).toBe('no-access');
  });

  it('shows /admin/ only to admins and 404s everyone else, signed in or not', () => {
    expect(decide('admin', '/admin/', admin).kind).toBe('allow');
    expect(decide('admin', '/admin/', member).kind).toBe('not-found');
    expect(decide('admin', '/admin/members/x/', null).kind).toBe('not-found');
  });

  it('leaves public and sign-in pages alone', () => {
    expect(decide(null, '/', null).kind).toBe('allow');
    expect(decide('auth', '/login/', null).kind).toBe('allow');
  });

  it('classifies paths without matching look-alikes', () => {
    expect(areaOf('/app/')).toBe('app');
    expect(areaOf('/admin/jobs/')).toBe('admin');
    expect(areaOf('/login/')).toBe('auth');
    expect(areaOf('/set-password/')).toBe('auth');
    expect(areaOf('/forgot-password/')).toBe('auth');
    expect(areaOf('/apple/')).toBeNull();
    expect(areaOf('/administer/')).toBeNull();
  });

  it('only redirects back into the dashboards after sign-in', () => {
    expect(safeNext('/app/brands/')).toBe('/app/brands/');
    expect(safeNext('/admin/')).toBe('/admin/');
    expect(safeNext('//evil.example/app/')).toBe('/app/');
    expect(safeNext('https://evil.example/')).toBe('/app/');
    expect(safeNext('/privacy/')).toBe('/app/');
    expect(safeNext(null)).toBe('/app/');
  });

  it('needs both the URL and the key', () => {
    expect(membersConfig({ PUBLIC_MEMBERS_SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
    expect(membersConfig({ PUBLIC_MEMBERS_SUPABASE_URL: 'u', PUBLIC_MEMBERS_SUPABASE_KEY: 'k' })).toEqual({ url: 'u', key: 'k' });
  });
});

describe('loading the signed-in member', () => {
  const ok = { data: { user: { id: 'u1', email: 'a@example.com' } }, error: null };
  const client = (user: unknown, rpc: (name: string, args?: unknown) => unknown = () => ({ data: true, error: null })): any => ({
    auth: { getUser: async () => user },
    rpc: async (name: string, args?: unknown) => rpc(name, args),
  });

  it('asks about Inbox only', async () => {
    const calls: unknown[] = [];
    await loadMember(client(ok, (name, args) => (calls.push([name, args]), { data: name === 'has_access', error: null })));
    expect(calls).toContainEqual(['has_access', { product: 'inbox' }]);
  });

  it('treats a missing or expired session as signed out', async () => {
    await expect(loadMember(client({ data: { user: null }, error: new AuthApiError('expired', 403, 'bad_jwt') }))).resolves.toBeNull();
  });

  it('throws on an outage instead of denying a member', async () => {
    await expect(loadMember(client({ data: { user: null }, error: new AuthRetryableFetchError('down', 503) }))).rejects.toThrow('down');
    await expect(loadMember(client(ok, (name) => (name === 'has_access' ? { data: null, error: { message: 'boom' } } : { data: false, error: null })))).rejects.toThrow('has_access: boom');
  });
});

describe('admin data', () => {
  const base: MemberRow = {
    user_id: null, email: null, signed_up_at: null, last_sign_in_at: null, stripe_subscription_id: null, stripe_customer_id: null,
    plan: null, status: null, current_period_end: null, cancel_at_period_end: null, subscribed_at: null, comp_reason: null, comp_expires_at: null, is_admin: false, products: [],
  };
  const rows: MemberRow[] = [
    { ...base, user_id: 'u1', email: 'a@example.com', stripe_subscription_id: 's1', plan: 'founding_monthly', status: 'active', products: ['inbox'] },
    { ...base, user_id: 'u2', email: 'b@example.com', stripe_subscription_id: 's2', plan: 'founding_annual', status: 'past_due', products: ['inbox'] },
    { ...base, email: 'c@example.com', stripe_subscription_id: 's3', plan: 'standard_monthly', status: 'active', cancel_at_period_end: true },
    { ...base, user_id: 'u4', email: 'd@example.com', stripe_subscription_id: 's4', plan: 'founding_monthly', status: 'canceled' },
    { ...base, user_id: 'u5', email: 'e@example.com', comp_reason: 'press', products: ['inbox'] },
    { ...base, user_id: 'u6', email: 'f@example.com', is_admin: true },
  ];

  it('counts paying members and MRR from live subscriptions only', () => {
    const o = adminOverview(rows);
    expect(o.paying).toBe(3);
    expect(o.mrr).toBeCloseTo(29 + 290 / 12 + 39);
    expect(o.foundingUsed).toBe(2);
    expect(o.withAccess).toBe(4); // the unlinked purchase can't sign in yet
    expect(o.comps).toBe(1);
  });

  it('flags past due first, then unlinked purchases, then cancellations', () => {
    expect(issueOf(rows[1]!)?.label).toBe('Past due');
    expect(issueOf(rows[2]!)?.label).toBe('No login yet');
    expect(issueOf({ ...rows[2]!, user_id: 'u3' })?.label).toBe('Canceling');
    expect(issueOf(rows[0]!)).toBeNull();
    expect(memberHasAccess(rows[3]!)).toBe(false);
  });

  it('opens Inbox by product, and flags a live subscription on an unknown price', () => {
    expect(memberHasAccess({ ...rows[0]!, products: ['page'] })).toBe(false);
    expect(issueOf({ ...rows[0]!, plan: 'unknown', products: [] })?.label).toBe('Unknown price');
  });

  it('identifies unlinked purchases by their subscription', () => {
    expect(rowId(rows[2]!)).toBe('s3');
    expect(rowId(rows[0]!)).toBe('u1');
  });
});

import { monitoringDsn, reportError } from '../src/lib/monitoring';

describe('error monitoring', () => {
  it('stays off without a DSN', async () => {
    expect(monitoringDsn({})).toBeNull();
    expect(monitoringDsn({ SENTRY_DSN: '  ' })).toBeNull();
    expect(monitoringDsn({ SENTRY_DSN: 'https://k@o1.ingest.sentry.io/2' })).toBe('https://k@o1.ingest.sentry.io/2');
    await expect(reportError(new Error('x'), { path: '/app/', area: 'app' })).resolves.toBeUndefined();
  });
});
