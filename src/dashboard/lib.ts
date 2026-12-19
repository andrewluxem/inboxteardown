// Pure data for the dashboard prototype (src/dashboard/). Nothing here knows
// about logins: the prototype uses one fixed sample member and sample admin
// data, so every screen can be reviewed on a preview deploy before auth exists.
import { TOTAL_MAX } from '../config/rubric';
import type { IndustryKey } from '../config/industries';
import type { FlatEmail } from '../lib/brands';
import { addDays } from '../lib/dates';
import { average, score, type Scored } from '../lib/scoring';

export const WATCHLIST_CAP = 5;

/** Newest first by send time. */
export function newestFirst<T extends { sent_at: Date }>(a: T, b: T): number {
  return b.sent_at.getTime() - a.sent_at.getTime();
}

/**
 * The sample member's watchlist: the 5 brands with the most sends in the
 * industry that has the most brands, so the feed is busy and the brands
 * compete with each other, as a real member's would.
 */
export function sampleWatchlist(all: FlatEmail[]): string[] {
  const brandsBy = new Map<IndustryKey, Map<string, number>>();
  for (const e of all) {
    const m = brandsBy.get(e.industry) ?? new Map<string, number>();
    m.set(e.brand_slug, (m.get(e.brand_slug) ?? 0) + 1);
    brandsBy.set(e.industry, m);
  }
  const [, counts] = [...brandsBy.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))[0]!;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, WATCHLIST_CAP)
    .map(([slug]) => slug);
}

export interface FeedDay {
  date: string;
  sends: Scored<FlatEmail>[];
}

/** Watched brands' sends over the last `days` send days, grouped by send date, newest first. */
export function watchlistFeed(all: FlatEmail[], watched: string[], end: string, days = 14): FeedDay[] {
  const start = addDays(end, -(days - 1));
  const set = new Set(watched);
  const mine = all.filter((e) => set.has(e.brand_slug) && e.sendDate >= start && e.sendDate <= end).sort(newestFirst);
  const byDate = new Map<string, Scored<FlatEmail>[]>();
  for (const e of mine) byDate.set(e.sendDate, [...(byDate.get(e.sendDate) ?? []), score(e)]);
  return [...byDate.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([date, sends]) => ({ date, sends }));
}

export interface WeekPoint {
  /** Monday of the week (send dates). */
  week: string;
  avg: number;
  count: number;
}

/** Monday of the week containing an ISO date. */
export function weekOf(iso: string): string {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((day + 6) % 7));
}

/** Average total per send week, oldest first. */
export function weeklyTrend(emails: FlatEmail[]): WeekPoint[] {
  const byWeek = new Map<string, number[]>();
  for (const e of emails) {
    const w = weekOf(e.sendDate);
    byWeek.set(w, [...(byWeek.get(w) ?? []), score(e).total]);
  }
  return [...byWeek.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, totals]) => ({ week, avg: average(totals), count: totals.length }));
}

export interface BrandHistory {
  slug: string;
  name: string;
  industry: IndustryKey;
  trackedSince: string;
  sends: Scored<FlatEmail>[];
  avgAll: number;
  avg30: number | null;
  avg90: number | null;
  sendsPerWeek: number;
  capped: number;
  trend: WeekPoint[];
}

/** Full history for one brand, every send since tracking began. */
export function brandHistory(all: FlatEmail[], slug: string, end: string): BrandHistory | undefined {
  const mine = all.filter((e) => e.brand_slug === slug).sort(newestFirst);
  if (!mine.length) return undefined;
  const sends = mine.map(score);
  const since = mine.map((e) => e.sendDate).sort()[0]!;
  const windowAvg = (days: number) => {
    const start = addDays(end, -(days - 1));
    const totals = sends.filter((s) => s.email.sendDate >= start).map((s) => s.total);
    return totals.length ? average(totals) : null;
  };
  const spanDays = Math.max(1, Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${since}T12:00:00Z`)) / 86_400_000) + 1);
  return {
    slug,
    name: mine[0]!.brand,
    industry: mine[0]!.industry,
    trackedSince: since,
    sends,
    avgAll: average(sends.map((s) => s.total)),
    avg30: windowAvg(30),
    avg90: windowAvg(90),
    sendsPerWeek: (sends.length / spanDays) * 7,
    capped: sends.filter((s) => s.capped).length,
    trend: weeklyTrend(mine),
  };
}

export interface TrendGeometry {
  width: number;
  height: number;
  points: { x: number; y: number; week: string; avg: number; count: number }[];
  path: string;
  /** y for a given total, for gridlines. */
  yFor: (total: number) => number;
}

/** SVG geometry for a weekly trend line on a 0..TOTAL_MAX scale, drawn server-side. */
export function trendGeometry(trend: WeekPoint[], width = 640, height = 160, pad = 24): TrendGeometry {
  const yFor = (t: number) => pad + (1 - t / TOTAL_MAX) * (height - 2 * pad);
  const step = trend.length > 1 ? (width - 2 * pad) / (trend.length - 1) : 0;
  const points = trend.map((p, i) => ({ ...p, x: trend.length > 1 ? pad + i * step : width / 2, y: yFor(p.avg) }));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return { width, height, points, path, yFor };
}

/**
 * Brands for the sample admin data: the sample member's watchlist first, then
 * every other brand by number of sends. Sample members' `watch` indexes point
 * into this list, so member m1's watchlist is the one the member view shows.
 */
export function sampleBrandPool(all: FlatEmail[]): string[] {
  const first = sampleWatchlist(all);
  const counts = new Map<string, number>();
  for (const e of all) counts.set(e.brand_slug, (counts.get(e.brand_slug) ?? 0) + 1);
  const rest = [...counts.entries()]
    .filter(([slug]) => !first.includes(slug))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([slug]) => slug);
  return [...first, ...rest];
}
