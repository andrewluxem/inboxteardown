// Inbox volume: how much marketing email the tracked brands send, counted
// straight from the scoreboard files. Every number here is a count of emails
// that appeared on a published board; nothing is estimated or extrapolated.
//
// Days are send days: a board dated D covers the sends of D - 1. A day whose
// board was never published (the Oct 18 outage) is a gap, not a zero, so it
// is left out of every per-day rate.
import { addDays, dateRange } from './dates';
import type { ScoreboardDay } from './schemas';

/** A brand needs this many covered days before it can join the every-day club. */
export const EVERY_DAY_MIN_DAYS = 30;
/** The "last 30 days" list: send days from last - 29 to last. */
export const MONTH_DAYS = 30;

export interface VolumeDay {
  /** Send day, YYYY-MM-DD. */
  date: string;
  /** Emails sent that day; null when no board covers the day. */
  sends: number | null;
  /** Brands that sent at least one email that day. */
  brands: number;
  /** "Black Friday" or "Cyber Monday" when the day is one. */
  label?: string;
}

export interface VolumeBrand {
  slug: string;
  name: string;
  sends: number;
  /** Covered send days from this brand's first tracked send to the last covered day. */
  daysTracked: number;
  /** Covered days with at least one send from this brand. */
  daysWithSend: number;
  perDay: number;
  /** The brand's busiest single day. */
  peak: { date: string; sends: number };
}

export interface VolumeStats {
  first: string;
  last: string;
  emails: number;
  brands: number;
  /** Send days a published board covers. */
  coveredDays: number;
  /** Every calendar day from first to last; uncovered days have sends: null. */
  days: VolumeDay[];
  peakDay: VolumeDay;
  /** Average sends per covered day over the last 7 covered days. */
  recentPerDay: number;
  /** Brands, most sends first. */
  leaderboard: VolumeBrand[];
  /** Brands that sent on every covered day since their first tracked send. */
  everyDay: VolumeBrand[];
  /** Subject lines that name a percentage. */
  percentSubjects: number;
  /** Emails per brand over the last MONTH_DAYS send days, most first. */
  month: { start: string; end: string; rows: { slug: string; name: string; sends: number }[] };
  /** The newest covered day, with its senders, most sends first. */
  latest: VolumeDay & { top: { slug: string; name: string; sends: number }[] };
}

/** Black Friday (the day after the fourth Thursday of November) and Cyber Monday. */
export function retailLabel(date: string): string | undefined {
  const [y, m] = date.split('-').map(Number) as [number, number];
  if (m !== 11 && m !== 12) return undefined;
  const nov1 = new Date(Date.UTC(y, 10, 1)).getUTCDay();
  const thanksgiving = 1 + ((4 - nov1 + 7) % 7) + 21;
  const bf = `${y}-11-${String(thanksgiving + 1).padStart(2, '0')}`;
  if (date === bf) return 'Black Friday';
  if (date === addDays(bf, 3)) return 'Cyber Monday';
  return undefined;
}

export function volumeStats(boards: ScoreboardDay[]): VolumeStats {
  if (!boards.length) throw new Error('No scoreboard data');
  const byDay = new Map<string, { slug: string; name: string; subject: string }[]>();
  for (const b of boards) {
    const day = addDays(b.date, -1);
    byDay.set(day, [...(byDay.get(day) ?? []), ...b.emails.map((e) => ({ slug: e.brand_slug, name: e.brand, subject: e.subject }))]);
  }
  const covered = [...byDay.keys()].sort();
  const first = covered[0]!;
  const last = covered.at(-1)!;

  const days: VolumeDay[] = dateRange(first, last).map((date) => {
    const es = byDay.get(date);
    const label = retailLabel(date);
    return { date, sends: es ? es.length : null, brands: es ? new Set(es.map((e) => e.slug)).size : 0, ...(label ? { label } : {}) };
  });
  const coveredDays = days.filter((d) => d.sends !== null);
  const peakDay = coveredDays.reduce((a, b) => (b.sends! > a.sends! ? b : a));
  const recent = coveredDays.slice(-7);

  const brandMap = new Map<string, { name: string; perDate: Map<string, number> }>();
  for (const date of covered) {
    for (const e of byDay.get(date)!) {
      const b = brandMap.get(e.slug) ?? { name: e.name, perDate: new Map() };
      b.name = e.name; // latest name wins
      b.perDate.set(date, (b.perDate.get(date) ?? 0) + 1);
      brandMap.set(e.slug, b);
    }
  }
  const leaderboard: VolumeBrand[] = [...brandMap.entries()]
    .map(([slug, { name, perDate }]) => {
      const dates = [...perDate.keys()].sort();
      const daysTracked = covered.filter((d) => d >= dates[0]!).length;
      const sends = [...perDate.values()].reduce((a, b) => a + b, 0);
      const peak = [...perDate.entries()].reduce((a, b) => (b[1] > a[1] || (b[1] === a[1] && b[0] < a[0]) ? b : a));
      return { slug, name, sends, daysTracked, daysWithSend: perDate.size, perDay: sends / daysTracked, peak: { date: peak[0], sends: peak[1] } };
    })
    .sort((a, b) => b.sends - a.sends || a.name.localeCompare(b.name));

  const all = [...byDay.values()].flat();
  const monthStart = addDays(last, -(MONTH_DAYS - 1));
  const monthCounts = new Map<string, { slug: string; name: string; sends: number }>();
  for (const date of covered.filter((d) => d >= monthStart)) {
    for (const e of byDay.get(date)!) {
      const row = monthCounts.get(e.slug) ?? { slug: e.slug, name: brandMap.get(e.slug)!.name, sends: 0 };
      row.sends++;
      monthCounts.set(e.slug, row);
    }
  }
  const latestCounts = new Map<string, { slug: string; name: string; sends: number }>();
  for (const e of byDay.get(last)!) {
    const row = latestCounts.get(e.slug) ?? { slug: e.slug, name: e.name, sends: 0 };
    row.sends++;
    latestCounts.set(e.slug, row);
  }
  return {
    month: { start: monthStart, end: last, rows: [...monthCounts.values()].sort((a, b) => b.sends - a.sends || a.name.localeCompare(b.name)) },
    latest: { ...coveredDays.at(-1)!, top: [...latestCounts.values()].sort((a, b) => b.sends - a.sends || a.name.localeCompare(b.name)) },
    first,
    last,
    emails: all.length,
    brands: brandMap.size,
    coveredDays: coveredDays.length,
    days,
    peakDay,
    recentPerDay: recent.reduce((n, d) => n + d.sends!, 0) / recent.length,
    leaderboard,
    everyDay: leaderboard
      .filter((b) => b.daysTracked >= EVERY_DAY_MIN_DAYS && b.daysWithSend === b.daysTracked)
      .sort((a, b) => b.daysTracked - a.daysTracked || b.sends - a.sends),
    percentSubjects: all.filter((e) => /\d\s*%/.test(e.subject)).length,
  };
}

/** The brands with the most single-day sends, one row per brand. */
export function biggestDays(stats: VolumeStats, n: number): VolumeBrand[] {
  return [...stats.leaderboard].sort((a, b) => b.peak.sends - a.peak.sends || b.sends - a.sends).slice(0, n);
}
