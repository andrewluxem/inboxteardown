// The early page of a season that has not started its daily tracker yet
// (TrackerEarly.astro): which brands have already named the season, read from
// the boards, and what earlier trackers say about timing. Everything here is
// computed at build; nothing is hand-entered.
import type { FlatEmail } from './brands';
import { addDays, daysBetween } from './dates';
import type { DeliveryTracker, Tracker } from './schemas';
import { emailThemes } from './themes';
import { blackFridayDates } from './tracker';
import { orderByDate } from './tracker-delivery';

export interface EarlySeason {
  /** Its tracker's slug, so the daily tracker later takes over the same URL. */
  slug: string;
  /** The day itself. */
  event: string;
  /** Daily tracking runs start..end, as in the scorer's data/seasons.yaml. */
  start: string;
  end: string;
  /** The theme in src/config/themes.ts that names the season. */
  theme: string;
}

export interface EarlyMention {
  slug: string;
  name: string;
  date: string;
  daysBefore: number;
}

/**
 * Each brand's first email whose subject or preheader names the season,
 * earliest first. Only `brands` (those tracked now) count, so the count and
 * its denominator cover the same set. Sends after the season's end don't count.
 */
export function earlyMentions(emails: FlatEmail[], brands: { slug: string; name: string }[], season: Pick<EarlySeason, 'theme' | 'event' | 'end'>): EarlyMention[] {
  const first = new Map<string, string>();
  for (const e of emails) {
    if (e.sendDate > season.end) continue;
    const seen = first.get(e.brand_slug);
    if (seen && seen <= e.sendDate) continue;
    if (emailThemes(e).some((t) => t.label === season.theme)) first.set(e.brand_slug, e.sendDate);
  }
  return brands
    .filter((b) => first.has(b.slug))
    .map((b) => ({ ...b, date: first.get(b.slug)!, daysBefore: daysBetween(first.get(b.slug)!, season.event) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/**
 * How many brands had started Black Friday so many days before it, with the
 * date the same number of days before `event`. Days the tracker has no
 * figure for are left out.
 */
export function blackFridayPace(t: Pick<Tracker, 'days' | 'end'>, event: string, daysBefore = [21, 14, 7, 2, 0]) {
  const { bf } = blackFridayDates(Number(t.end.slice(0, 4)));
  return daysBefore.flatMap((n) => {
    const day = t.days.find((d) => d.date === addDays(bf, -n));
    return day ? [{ daysBefore: n, bfDate: day.date, started: day.launched_cumulative, eventDate: addDays(event, -n) }] : [];
  });
}

/**
 * The Christmas order-by dates as days before Christmas: how many brands named
 * one and the middle date (the lower median, so always one a brand stated).
 */
export function christmasCutoff(t: Pick<DeliveryTracker, 'brands' | 'start'>, event: string) {
  const dates = t.brands.map((b) => orderByDate(b)?.date).filter((d): d is string => !!d).sort();
  const median = dates[Math.floor((dates.length - 1) / 2)];
  if (!median) return undefined;
  const daysBefore = daysBetween(median, `${t.start.slice(0, 4)}-12-25`);
  return { brands: dates.length, date: median, daysBefore, eventDate: addDays(event, -daysBefore) };
}
