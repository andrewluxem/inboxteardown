import { addDays, dateRange, daysBetween, formatShort } from './dates';
import { MENTIONS_RECORDED_SINCE, type Tracker } from './schemas';

/** Headline numbers shared by the tracker page and its OG image. */
export function trackerProgress(t: Tracker) {
  const latest = [...t.days].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return {
    latest,
    dayN: latest ? daysBetween(t.start, latest.date) + 1 : 0,
    totalDays: dateRange(t.start, t.end).length,
    launched: latest?.launched_cumulative ?? 0,
  };
}

/**
 * Tracker brands whose brand_slug is not in the board data. A per-file
 * schema cannot see the boards, so src/lib/content.ts runs this at build.
 */
export function unknownTrackerBrands(t: Pick<Tracker, 'brands'>, boardSlugs: Iterable<string>): string[] {
  const known = new Set(boardSlugs);
  return t.brands.map((b) => b.brand_slug).filter((slug) => !known.has(slug));
}

/**
 * True when the tracker's data may be shown: the file says `published: true`
 * and has a day of data. Otherwise every surface (page, OG image, home card)
 * shows the pre-start state. `published: false` means "don't show data yet",
 * nothing more: the page stays public either way.
 */
export function showsData(t: Tracker | undefined): boolean {
  return !!t && t.published && t.days.length > 0;
}

/**
 * The date of the first update: the run the day after start publishes day 1
 * (the board dated D+1 holds the sends of D).
 */
export function firstUpdate(start: string): string {
  return addDays(start, 1);
}

/**
 * True once the tracker has its last day: its data may be shown and the
 * latest day is `end`. Nothing is added after that, so every surface (page,
 * OG image, home card, tracker index) reads as a finished record: "Final",
 * past tense, no "updated daily". The file itself is unchanged; it stays in
 * the repo as that year's record.
 */
export function isFinal(t: Tracker | undefined): boolean {
  return !!t && showsData(t) && trackerProgress(t).latest?.date === t.end;
}

/** "First update Nov 3" until data may be shown, then "Day 3 of 29", then "Final". Never "Day 0". */
export function dayLabel(start: string, t?: Tracker): string {
  if (!t || !showsData(t)) return `First update ${formatShort(firstUpdate(start))}`;
  if (isFinal(t)) return 'Final';
  const { dayN, totalDays } = trackerProgress(t);
  return `Day ${dayN} of ${totalDays}`;
}

/**
 * Whole-season figures for a finished tracker, from its file alone: total and
 * average volume, the biggest day, Black Friday itself, the five days from
 * Thanksgiving to Cyber Monday, the day half the cohort had started, and
 * the last brands to start.
 * Each day's `sends_vs_baseline` is that day's sends against one fixed
 * baseline, so the mean of the daily figures is the average day against it.
 */
export function seasonSummary(t: Tracker) {
  const { bf, cm } = blackFridayDates(Number(t.end.slice(0, 4)));
  const thanksgiving = addDays(bf, -1);
  const names = new Map([[thanksgiving, 'Thanksgiving'], [bf, 'Black Friday'], [cm, 'Cyber Monday']]);
  const days = t.days;
  const totalSends = days.reduce((n, d) => n + d.sends, 0);
  const peak = days.reduce<(typeof days)[number] | undefined>((a, d) => (!a || d.sends > a.sends ? d : a), undefined);
  const five = days.filter((d) => d.date >= thanksgiving && d.date <= cm);
  const fiveSends = five.reduce((n, d) => n + d.sends, 0);
  const half = days.find((d) => d.launched_cumulative * 2 >= t.cohort_size);
  const lastDate = t.brands.reduce((m, b) => (b.first_mention > m ? b.first_mention : m), '');
  return {
    totalSends,
    dayCount: days.length,
    sendsPerDay: days.length ? Math.round(totalSends / days.length) : 0,
    avgVsBaseline: days.length ? Math.round(days.reduce((n, d) => n + d.sends_vs_baseline, 0) / days.length) : 0,
    peak: peak && { ...peak, name: names.get(peak.date) },
    blackFriday: days.find((d) => d.date === bf),
    fiveDays: five.length === 5 ? { sends: fiveSends, share: totalSends ? Math.round((100 * fiveSends) / totalSends) : 0 } : undefined,
    half: half && { date: half.date, launched: half.launched_cumulative, daysBefore: daysBetween(half.date, bf) },
    last: lastDate ? { date: lastDate, name: names.get(lastDate), brands: t.brands.filter((b) => b.first_mention === lastDate).map((b) => b.brand).sort() } : undefined,
  };
}

/**
 * The headline in two parts, "44 of 46" and "brands have started Black
 * Friday" ("brands participated in Black Friday" once final), shared by the page,
 * its OG image and the tracker index.
 */
export function trackerHeadline(t: Tracker): { count: string; rest: string } {
  const { launched } = trackerProgress(t);
  return {
    count: `${launched} of ${t.cohort_size}`,
    rest: isFinal(t) ? 'brands participated in Black Friday' : 'brands have started Black Friday',
  };
}

/**
 * What counts as a brand having "started" Black Friday, in plain words. Same
 * rule as the scorer's bfcm.py, which decides first_mention.
 */
export function startedDefinition(): string {
  return (
    'A brand has started Black Friday with its first email in our inbox that mentions ' +
    'Black Friday, BFCM, Cyber Monday or Cyber Week, or says Early Access alongside Black Friday or Cyber wording. ' +
    'We look in the subject, preheader, body (excluding the footer) and image alt text.'
  );
}

/** What a pre-start brand's first mention shows instead of a date: "Before Nov 2". */
export function preStartLabel(start: string): string {
  return `Before ${formatShort(start)}`;
}

/** The live page's note on mentions before start (exact dates before it are not recorded). */
export function preStartNote(start: string): string {
  return (
    `Daily tracking began ${formatShort(start)}; brands that mentioned Black Friday earlier ` +
    `(back to ${formatShort(MENTIONS_RECORDED_SINCE)}, when we began recording it) are marked ${preStartLabel(start)}.`
  );
}

/**
 * Brand rows for the first-mentions table: pre-start brands first, by name
 * (their exact order before start is not known), then by first mention.
 */
export function firstMentionRows<B extends Tracker['brands'][number]>(brands: B[]): B[] {
  return [...brands].sort(
    (a, b) =>
      Number(!!b.pre_start) - Number(!!a.pre_start) ||
      (a.pre_start ? 0 : a.first_mention.localeCompare(b.first_mention)) ||
      a.brand.localeCompare(b.brand),
  );
}

/** The "Earliest mention" card: the brand with the earliest first_mention, and what to show for its date. */
export function earliestMention(t: Pick<Tracker, 'start' | 'brands'>): { brand: string; label: string } | undefined {
  const b = [...t.brands].sort((x, y) => x.first_mention.localeCompare(y.first_mention) || x.brand.localeCompare(y.brand))[0];
  if (!b) return undefined;
  return { brand: b.brand, label: b.pre_start ? preStartLabel(t.start) : formatShort(b.first_mention) };
}

/** Black Friday (the day after the fourth Thursday of November) and Cyber Monday. */
export function blackFridayDates(year: number): { bf: string; cm: string } {
  const nov1 = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  const thanksgiving = 1 + ((4 - nov1 + 7) % 7) + 21;
  const bf = `${year}-11-${String(thanksgiving + 1).padStart(2, '0')}`;
  return { bf, cm: addDays(bf, 3) };
}

export interface AxisMark {
  top?: string;
  date: string;
}

/**
 * The launch chart's columns, one per day from `start` to `end`, and the axis
 * labels under them: the first day, then every 7th day after it, plus BF and
 * CM. A weekly label within 2 days of BF or CM is dropped so they don't collide.
 */
export function launchGrid(start: string, end: string): { calendar: string[]; axis: Map<string, AxisMark> } {
  const calendar = dateRange(start, end);
  const { bf, cm } = blackFridayDates(Number(start.slice(0, 4)));
  const marked = [bf, cm].filter((d) => d >= start && d <= end);
  const axis = new Map<string, AxisMark>();
  let month = '';
  calendar.forEach((date, i) => {
    if (i % 7 !== 0 || marked.some((m) => Math.abs(daysBetween(date, m)) <= 2)) return;
    const label = formatShort(date);
    axis.set(date, { date: date.slice(5, 7) === month ? label.replace(/^\S+ /, '') : label });
    month = date.slice(5, 7);
  });
  if (marked.includes(bf)) axis.set(bf, { top: 'BF', date: formatShort(bf) });
  if (marked.includes(cm)) axis.set(cm, { top: 'CM', date: formatShort(cm) });
  return { calendar, axis };
}
