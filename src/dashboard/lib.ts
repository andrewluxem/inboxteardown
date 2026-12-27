// Pure data for the dashboards (src/dashboard/). Nothing here knows about
// logins or the database: saved watchlists are read in watchlist.ts.
import { TOTAL_MAX } from '../config/rubric';
import type { IndustryKey } from '../config/industries';
import { FREE_WINDOW_DAYS, type FlatEmail } from '../lib/brands';
import { addDays } from '../lib/dates';
import { average, score, type Scored } from '../lib/scoring';

/** Brands per watchlist. The database enforces it too: watchlist_cap() in supabase-members/migrations/. */
export const WATCHLIST_CAP = 5;

/** Newest first by send time. */
export function newestFirst<T extends { sent_at: Date }>(a: T, b: T): number {
  return b.sent_at.getTime() - a.sent_at.getTime();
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
  /** Sends per 7 days, over trackedDays. */
  sendsPerWeek: number;
  /** Days from the first tracked send to the end of the window. */
  trackedDays: number;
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
  const trackedDays = Math.max(1, Math.round((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${since}T12:00:00Z`)) / 86_400_000) + 1);
  return {
    slug,
    name: mine[0]!.brand,
    industry: mine[0]!.industry,
    trackedSince: since,
    sends,
    avgAll: average(sends.map((s) => s.total)),
    avg30: windowAvg(30),
    avg90: windowAvg(90),
    sendsPerWeek: (sends.length / trackedDays) * 7,
    trackedDays,
    capped: sends.filter((s) => s.capped).length,
    trend: weeklyTrend(mine),
  };
}

/** "over 11 days" for a brand tracked too briefly for its weekly rate to stand alone, as on the public brand pages. */
export function rateSpan(h: Pick<BrandHistory, 'trackedDays'>): string {
  if (h.trackedDays >= FREE_WINDOW_DAYS) return '';
  return `over ${h.trackedDays} ${h.trackedDays === 1 ? 'day' : 'days'}`;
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
