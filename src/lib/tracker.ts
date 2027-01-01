import { addDays, dateRange, daysBetween, formatShort, mtDate } from './dates';
import { MENTIONS_RECORDED_SINCE, type AnyTracker, type DeliveryTracker, type SeasonTracker, type Tracker } from './schemas';

/** The kinds of tracker: a file without `kind` is a Black Friday tracker. */
export type TrackerKind = 'black-friday' | 'delivery' | 'season';

export function trackerKind(t: AnyTracker): TrackerKind {
  if ('kind' in t && t.kind === 'delivery') return 'delivery';
  if ('kind' in t && t.kind === 'season') return 'season';
  return 'black-friday';
}

export function isDelivery(t: AnyTracker | undefined): t is DeliveryTracker {
  return !!t && trackerKind(t) === 'delivery';
}

export function isSeason(t: AnyTracker | undefined): t is SeasonTracker {
  return !!t && trackerKind(t) === 'season';
}

/**
 * Headline numbers shared by the tracker page and its OG image. `launched`
 * is the headline count: brands started (Black Friday / season) or brands
 * that have named an order-by date (delivery).
 */
export function trackerProgress(t: AnyTracker) {
  const days: (Tracker['days'][number] | DeliveryTracker['days'][number] | SeasonTracker['days'][number])[] = [...t.days];
  const latest = days.sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const launched = !latest
    ? 0
    : 'launched_cumulative' in latest
      ? latest.launched_cumulative
      : latest.order_by_cumulative;
  return {
    latest,
    dayN: latest ? daysBetween(t.start, latest.date) + 1 : 0,
    totalDays: dateRange(t.start, t.end).length,
    launched,
  };
}

/**
 * Tracker brands whose brand_slug is not in the board data. A per-file
 * schema cannot see the boards, so src/lib/content.ts runs this at build.
 */
export function unknownTrackerBrands(t: { brands: { brand_slug: string }[] }, boardSlugs: Iterable<string>): string[] {
  const known = new Set(boardSlugs);
  return t.brands.map((b) => b.brand_slug).filter((slug) => !known.has(slug));
}

/**
 * True when the tracker's data may be shown: the file says `published: true`
 * and has a day of data. Otherwise every surface (page, OG image, home card)
 * shows the pre-start state. `published: false` means "don't show data yet",
 * nothing more: the page stays public either way.
 */
export function showsData(t: AnyTracker | undefined): boolean {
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
export function isFinal(t: AnyTracker | undefined): boolean {
  return !!t && showsData(t) && trackerProgress(t).latest?.date === t.end;
}

/**
 * Today in Denver when the site is built. The site is rebuilt with every
 * nightly board, so pre-start wording moves to the past tense with it.
 */
export function buildDay(): string {
  return mtDate(new Date());
}

/** True once today is past the tracker's start date. */
export function hasStarted(start: string, today: string = buildDay()): boolean {
  return today > start;
}

/**
 * The pre-start sentence for the tracker index: "Tracking starts Dec 1."
 * until the start date, then "Tracking since Dec 1. The first update is
 * coming soon."
 */
export function preStartSummary(start: string, today: string = buildDay()): string {
  return hasStarted(start, today)
    ? `Tracking since ${formatShort(start)}. The first update is coming soon.`
    : `Tracking starts ${formatShort(start)}. First update ${formatShort(firstUpdate(start))}.`;
}

/**
 * "First update Nov 3" until data may be shown ("Tracking since Nov 2" once
 * today is past start), then "Day 3 of 29", then "Final". Never "Day 0".
 */
export function dayLabel(start: string, t?: AnyTracker, today: string = buildDay()): string {
  if (!t || !showsData(t)) {
    return hasStarted(start, today) ? `Tracking since ${formatShort(start)}` : `First update ${formatShort(firstUpdate(start))}`;
  }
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
export function trackerHeadline(t: AnyTracker): { count: string; rest: string } {
  const { launched } = trackerProgress(t);
  const final = isFinal(t);
  const rest = isDelivery(t)
    ? final ? 'brands named a Christmas order-by date' : 'brands have named a Christmas order-by date'
    : isSeason(t)
      ? final ? `brands ran ${seasonWords(t.season).sale}` : `brands have started ${seasonWords(t.season).sale}`
      : final ? 'brands participated in Black Friday' : 'brands have started Black Friday';
  return { count: `${launched} of ${t.cohort_size}`, rest };
}

interface SeasonWords {
  title: string;
  sale: string;
  signals: string;
}

/**
 * A season's name, what its emails mention (in plain words, for the scorer's
 * signals in data/seasons.yaml) and what its brands run, by its recurring slug (the file's
 * `season`). A season not listed here reads as "this seasonal campaign".
 */
const SEASON_WORDS: Record<string, SeasonWords> = {
  'eoy-winter-clearance': {
    title: 'End-of-Year & Winter Clearance',
    sale: 'end-of-year or winter clearance',
    signals: 'an after-Christmas, end-of-year, end-of-season, winter or New Year sale, or a clearance, markdown or warehouse sale,',
  },
  'valentines-day': {
    title: "Valentine's Day",
    sale: "Valentine's Day emails",
    signals: "Valentine's Day or Galentine's Day",
  },
};

export function seasonWords(season?: string): SeasonWords {
  return (season && SEASON_WORDS[season]) || { title: 'Seasonal tracker', sale: 'this seasonal campaign', signals: 'this season' };
}

/** What counts as a brand having started a season, in plain words. */
export function seasonStartedDefinition(season?: string): string {
  return (
    `A brand counts from its first email in our inbox that mentions ${seasonWords(season).signals} ` +
    'in the subject, preheader, body (excluding the footer) or image alt text.'
  );
}

/** "eoy-winter-clearance-2026-27" is season "eoy-winter-clearance", year "2026-27". */
export function splitSeasonSlug(slug: string): { season: string; year?: string } {
  const m = slug.match(/^(.+)-(\d{4}(?:-\d{2})?)$/);
  return m ? { season: m[1]!, year: m[2] } : { season: slug };
}

/**
 * Words that depend on the kind of tracker, for every surface that has no
 * data to show (the pre-start page, the home card, the tracker index, the
 * OG image), including before a content file exists. Only a Black Friday
 * tracker has a signup list. A season's words come from its slug.
 */
export function trackerCopy(kind: TrackerKind, start: string, today: string = buildDay(), slug = '') {
  const year = start.slice(0, 4);
  const first = formatShort(firstUpdate(start));
  const started = hasStarted(start, today);
  const when = started
    ? `Tracking since ${formatShort(start)}. The first update is coming soon.`
    : `Tracking starts ${formatShort(start)}.`;
  // The big pre-start line: "First update Dec 2", or "Tracking since Dec 1" once past start.
  const h1 = started ? { text: 'Tracking since ', accent: formatShort(start) } : { text: 'First update ', accent: first };
  if (kind === 'delivery') {
    return {
      title: `Get It In Time for Christmas ${year}`,
      card: 'Which brands in our inbox have promised Christmas delivery and named an order-by date, updated daily.',
      cardFinal: `Christmas ${year} delivery tracking has wrapped up. See which brands named an order-by date, when, and the final numbers.`,
      description: `Which brands in our inbox have named a Christmas ${year} order-by date. ${when}`,
      lede: started
        ? `${when} This page will show which brands in our inbox have promised Christmas delivery and named an order-by date, updated daily.`
        : `${when} From ${first}, this page shows which brands in our inbox have promised Christmas delivery and named an order-by date, updated daily.`,
      h1,
      definitionHeading: 'What counts',
      definition: deliveryDefinition(),
      signupList: undefined,
    };
  }
  if (kind === 'season') {
    const { season, year: seasonYear } = splitSeasonSlug(slug);
    const { title, sale } = seasonWords(season);
    return {
      title: `${title} ${(seasonYear ?? year).replace('-', '\u2013')}`,
      card: `Which brands in our inbox have started ${sale}, updated daily.`,
      cardFinal: 'This seasonal tracker has wrapped up. See which brands participated, when, and the final numbers.',
      description: `Which brands in our inbox have started ${sale}. ${when}`,
      lede: started
        ? `${when} This page will show which brands in our inbox have started ${sale}, updated daily.`
        : `${when} From ${first}, this page shows which brands in our inbox have started ${sale}, updated daily.`,
      h1,
      definitionHeading: 'What counts',
      definition: seasonStartedDefinition(season),
      signupList: undefined,
    };
  }
  return {
    title: `Black Friday ${year} tracker`,
    card: 'Which brands in our inbox have started Black Friday email, updated daily.',
    cardFinal: `Black Friday ${year} has wrapped up. See which brands in our inbox started Black Friday email, when, and the final numbers.`,
    description: `Which brands have started Black Friday ${year} email. ${when}`,
    lede: started
      ? `${when} This page will show which brands in our inbox have started Black Friday email, updated daily.`
      : `${when} From ${first}, this page shows which brands in our inbox have started Black Friday email, updated daily.`,
    h1,
    definitionHeading: 'What counts as started',
    definition: startedDefinition(),
    signupList: 'bfcm' as const,
  };
}

/**
 * What counts for the delivery tracker, in plain words. Same rule as the
 * scorer's delivery.py.
 */
export function deliveryDefinition(): string {
  return (
    'A brand has promised Christmas delivery with its first email in our inbox that ties ordering to arrival by Christmas: ' +
    'get it by Christmas or by Dec 24, holiday delivery, a shipping deadline, or order by a date for Christmas. ' +
    'Its order-by dates are the dates it says to order by. We look in the subject, preheader, body (excluding the footer) ' +
    'and image alt text; text inside images is not read yet.'
  );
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
 * labels under them: the first day, then every 7th day after it, plus the
 * marked days (default: BF and CM). A weekly label within 2 days of a
 * marked day is dropped so they don't collide.
 */
export function launchGrid(
  start: string,
  end: string,
  marks?: { date: string; top: string }[],
): { calendar: string[]; axis: Map<string, AxisMark> } {
  const calendar = dateRange(start, end);
  const { bf, cm } = blackFridayDates(Number(start.slice(0, 4)));
  const marked = (marks ?? [{ date: bf, top: 'BF' }, { date: cm, top: 'CM' }]).filter((m) => m.date >= start && m.date <= end);
  const axis = new Map<string, AxisMark>();
  let month = '';
  calendar.forEach((date, i) => {
    if (i % 7 !== 0 || marked.some((m) => Math.abs(daysBetween(date, m.date)) <= 2)) return;
    const label = formatShort(date);
    axis.set(date, { date: date.slice(5, 7) === month ? label.replace(/^\S+ /, '') : label });
    month = date.slice(5, 7);
  });
  for (const m of marked) axis.set(m.date, { top: m.top, date: formatShort(m.date) });
  return { calendar, axis };
}
