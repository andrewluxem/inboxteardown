// The Christmas delivery tracker (`kind: delivery`): everything its page
// shows is computed here from the content file alone.
import { formatShort } from './dates';
import type { DeliveryTracker } from './schemas';
import { launchGrid } from './tracker';

type Brand = DeliveryTracker['brands'][number];
type OrderBy = Brand['order_by'][number];

/** The latest of some order-by dates (ISO dates sort as text). */
function latestOf(dates: OrderBy[]): OrderBy | undefined {
  return [...dates].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')).at(-1);
}

/**
 * The "Order by" column: the latest date the brand stated for standard
 * shipping or with no shipping method named. Personalized-only dates are
 * left out (they show as a note).
 */
export function orderByDate(b: Brand): OrderBy | undefined {
  return latestOf(b.order_by.filter((o) => !o.personalized && o.tier !== 'fast'));
}

/** The "Fastest" column: the latest date stated for a fast shipping tier. */
export function fastestDate(b: Brand): OrderBy | undefined {
  return latestOf(b.order_by.filter((o) => !o.personalized && o.tier === 'fast'));
}

/** The latest personalized-only date, shown as a note. */
export function personalizedDate(b: Brand): OrderBy | undefined {
  return latestOf(b.order_by.filter((o) => o.personalized));
}

const FALLBACK_LABEL = { pickup: 'store pickup', same_day: 'same-day delivery', egift: 'e-gift cards' } as const;

/** The table's notes column: personalized dates, countdowns, fallbacks. */
export function brandNotes(b: Brand): string[] {
  const notes: string[] = [];
  const p = personalizedDate(b);
  if (p) notes.push(`Personalized items: order by ${formatShort(p.date)}`);
  if (b.countdown_sends) notes.push(`Countdown in ${b.countdown_sends} ${b.countdown_sends === 1 ? 'email' : 'emails'}`);
  if (b.fallbacks.length) notes.push(`Too late to ship: ${b.fallbacks.map((f) => FALLBACK_LABEL[f]).join(', ')}`);
  return notes;
}

/** A date with its stated time: "Dec 21, 11:59pm PT". */
export function dateWithTime(o: OrderBy): string {
  return o.time ? `${formatShort(o.date)}, ${o.time}` : formatShort(o.date);
}

/**
 * Table rows: brands with an order-by date first, earliest first; then the
 * rest by first promise. Ties by name.
 */
export function deliveryRows(t: Pick<DeliveryTracker, 'brands'>): Brand[] {
  return [...t.brands].sort((a, b) => {
    const da = orderByDate(a)?.date ?? '9999';
    const db = orderByDate(b)?.date ?? '9999';
    return da.localeCompare(db) || a.first_promise.localeCompare(b.first_promise) || a.brand.localeCompare(b.brand);
  });
}

/** What a pre-start brand's first promise shows instead of a date: "Before Dec 1". */
export function promiseLabel(t: Pick<DeliveryTracker, 'start'>, b: Brand): string {
  return b.pre_start ? `Before ${formatShort(t.start)}` : formatShort(b.first_promise);
}

/** The live page's note on promises before start. */
export function deliveryPreStartNote(t: Pick<DeliveryTracker, 'start' | 'recorded_since'>): string {
  return (
    `Daily tracking began ${formatShort(t.start)}; brands that promised Christmas delivery earlier ` +
    `(back to ${formatShort(t.recorded_since)}, when we began recording it) are marked Before ${formatShort(t.start)}.`
  );
}

/** The four cards. */
export function deliveryCards(t: DeliveryTracker) {
  const first = [...t.brands].sort((a, b) => a.first_promise.localeCompare(b.first_promise) || a.brand.localeCompare(b.brand))[0];
  const dated = t.brands
    .map((b) => ({ brand: b.brand, o: orderByDate(b) }))
    .filter((x): x is { brand: string; o: OrderBy } => !!x.o)
    .sort((a, b) => a.o.date.localeCompare(b.o.date) || a.brand.localeCompare(b.brand));
  // the lower median: always a date some brand stated
  const median = dated.length ? dated[Math.floor((dated.length - 1) / 2)]!.o.date : undefined;
  const latestDate = dated.at(-1)?.o.date;
  const latest = [...t.days].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return {
    earliest: first && { brand: first.brand, label: promiseLabel(t, first) },
    median: median && { date: median, n: dated.length },
    latest: latestDate && { date: latestDate, brands: dated.filter((d) => d.o.date === latestDate).map((d) => d.brand) },
    share: latest && {
      date: latest.date,
      delivery: latest.delivery_sends,
      sends: latest.sends,
      pct: latest.sends ? Math.round((100 * latest.delivery_sends) / latest.sends) : 0,
    },
  };
}

/** A day's share of cohort campaign emails with a delivery promise, in percent. */
export function dayShare(d: DeliveryTracker['days'][number]): number {
  return d.sends ? Math.round((100 * d.delivery_sends) / d.sends) : 0;
}

/**
 * The cumulative chart's columns: Dec 19 (the last USPS 2026 Priority Mail
 * Express date in the contiguous US) and Dec 24 are marked.
 */
export function deliveryGrid(start: string, end: string) {
  const y = start.slice(0, 4);
  return launchGrid(start, end, [
    { date: `${y}-12-19`, top: 'USPS' },
    { date: `${y}-12-24`, top: 'Eve' },
  ]);
}

/**
 * The USPS reference line: its recommended 2026 send-by dates for the
 * contiguous US, as https://www.usps.com/holiday/holiday-shipping-dates.htm
 * states them (checked Dec 4, 2026). Static copy: nothing is fetched.
 */
export const USPS_2026 = {
  url: 'https://www.usps.com/holiday/holiday-shipping-dates.htm',
  dates: [
    { service: 'USPS Ground Advantage', date: '2026-12-17' },
    { service: 'First-Class Mail', date: '2026-12-17' },
    { service: 'Priority Mail', date: '2026-12-18' },
    { service: 'Priority Mail Express', date: '2026-12-19' },
  ],
};

/** Whole-season figures once the tracker is final. */
export function deliverySeason(t: DeliveryTracker) {
  const totalSends = t.days.reduce((n, d) => n + d.sends, 0);
  const totalDelivery = t.days.reduce((n, d) => n + d.delivery_sends, 0);
  const peak = t.days.reduce<DeliveryTracker['days'][number] | undefined>(
    (a, d) => (!a || dayShare(d) > dayShare(a) ? d : a),
    undefined,
  );
  return {
    totalSends,
    totalDelivery,
    share: totalSends ? Math.round((100 * totalDelivery) / totalSends) : 0,
    peak: peak && { date: peak.date, pct: dayShare(peak), delivery: peak.delivery_sends, sends: peak.sends },
  };
}
