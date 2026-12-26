import { describe, expect, it } from 'vitest';
import { flatten } from '../src/lib/brands';
import type { ScoreboardDay } from '../src/lib/schemas';
import { brandHistory, sampleBrandPool, sampleWatchlist, watchlistFeed, weekOf, WATCHLIST_CAP } from '../src/dashboard/lib';
import { SAMPLE_MEMBERS, hasAccess, overview, watchCounts } from '../src/dashboard/admin-sample';
import { DASHBOARD_ROUTES, dashboardPreviewEnabled, isDashboardPath } from '../src/integrations/dashboard-preview';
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

// Food has 6 brands, home has 1, so the sample watchlist comes from food.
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
  it('picks a full watchlist from the industry with the most brands, busiest first', () => {
    const w = sampleWatchlist(all);
    expect(w).toHaveLength(WATCHLIST_CAP);
    expect(w.slice(0, 2)).toEqual(['a', 'b']);
    expect(w).not.toContain('z');
  });

  it('puts the sample watchlist first in the admin brand pool, then the rest by sends', () => {
    const pool = sampleBrandPool(all);
    expect(pool.slice(0, 5)).toEqual(sampleWatchlist(all));
    expect(pool[5]).toBe('z');
    expect(new Set(pool).size).toBe(pool.length);
  });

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

  it('starts weeks on Monday', () => {
    expect(weekOf('2026-11-19')).toBe('2026-11-16');
    expect(weekOf('2026-11-16')).toBe('2026-11-16');
  });
});

describe('admin sample', () => {
  it('counts paying members and MRR without comps or canceled members', () => {
    const o = overview(SAMPLE_MEMBERS);
    const paying = SAMPLE_MEMBERS.filter((m) => m.plan !== 'comp' && m.status !== 'canceled');
    expect(o.paying).toBe(paying.length);
    expect(o.comps).toBe(1);
    expect(o.arr).toBeCloseTo(o.mrr * 12);
    expect(o.foundingUsed).toBeLessThanOrEqual(25);
  });

  it('only counts watchers who still have access', () => {
    const total = watchCounts(SAMPLE_MEMBERS).reduce((n, r) => n + r.count, 0);
    expect(total).toBe(SAMPLE_MEMBERS.filter(hasAccess).reduce((n, m) => n + m.watch.length, 0));
  });

  it('uses only example.com addresses and caps watchlists at 5', () => {
    for (const m of SAMPLE_MEMBERS) {
      expect(m.email.endsWith('@example.com')).toBe(true);
      expect(m.watch.length).toBeLessThanOrEqual(WATCHLIST_CAP);
    }
  });
});

describe('dashboard preview routes', () => {
  it('turns on only for preview deploys or the explicit flag', () => {
    expect(dashboardPreviewEnabled({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(dashboardPreviewEnabled({ DASHBOARD_PREVIEW: '1' })).toBe(true);
    expect(dashboardPreviewEnabled({ VERCEL_ENV: 'production' })).toBe(false);
    expect(dashboardPreviewEnabled({})).toBe(false);
  });

  it('keeps every route under /app/, /admin/ or sign-in', () => {
    for (const r of DASHBOARD_ROUTES) expect(isDashboardPath(r.pattern)).toBe(true);
    expect(isDashboardPath('/apple/')).toBe(false);
    expect(isDashboardPath('/administer/')).toBe(false);
  });
});

import { areaOf, decide, membersConfig, safeNext } from '../src/lib/members';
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

describe('admin data', () => {
  const base: MemberRow = {
    user_id: null, email: null, signed_up_at: null, last_sign_in_at: null, stripe_subscription_id: null, stripe_customer_id: null,
    plan: null, status: null, current_period_end: null, cancel_at_period_end: null, subscribed_at: null, comp_reason: null, comp_expires_at: null, is_admin: false,
  };
  const rows: MemberRow[] = [
    { ...base, user_id: 'u1', email: 'a@example.com', stripe_subscription_id: 's1', plan: 'founding_monthly', status: 'active' },
    { ...base, user_id: 'u2', email: 'b@example.com', stripe_subscription_id: 's2', plan: 'founding_annual', status: 'past_due' },
    { ...base, email: 'c@example.com', stripe_subscription_id: 's3', plan: 'standard_monthly', status: 'active', cancel_at_period_end: true },
    { ...base, user_id: 'u4', email: 'd@example.com', stripe_subscription_id: 's4', plan: 'founding_monthly', status: 'canceled' },
    { ...base, user_id: 'u5', email: 'e@example.com', comp_reason: 'press' },
    { ...base, user_id: 'u6', email: 'f@example.com', is_admin: true },
  ];

  it('counts paying members and MRR from live subscriptions only', () => {
    const o = adminOverview(rows);
    expect(o.paying).toBe(3);
    expect(o.mrr).toBeCloseTo(29 + 290 / 12 + 39);
    expect(o.foundingUsed).toBe(2);
    expect(o.withAccess).toBe(5);
    expect(o.comps).toBe(1);
  });

  it('counts access to Inbox only for plans that include it', () => {
    const active = { ...base, user_id: 'u7', status: 'active' };
    expect(memberHasAccess({ ...active, plan: 'all_access' })).toBe(true);
    expect(memberHasAccess({ ...active, plan: 'social' })).toBe(false);
    expect(memberHasAccess({ ...active, plan: 'unknown' })).toBe(false);
  });

  it('flags past due first, then unlinked purchases, then cancellations', () => {
    expect(issueOf(rows[1]!)?.label).toBe('Past due');
    expect(issueOf(rows[2]!)?.label).toBe('No login yet');
    expect(issueOf({ ...rows[2]!, user_id: 'u3' })?.label).toBe('Canceling');
    expect(issueOf(rows[0]!)).toBeNull();
    expect(memberHasAccess(rows[3]!)).toBe(false);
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
