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

  it('keeps every route under /app/ or /admin/', () => {
    for (const r of DASHBOARD_ROUTES) expect(isDashboardPath(r.pattern)).toBe(true);
    expect(isDashboardPath('/apple/')).toBe(false);
    expect(isDashboardPath('/administer/')).toBe(false);
  });
});
