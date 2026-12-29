import { describe, expect, it } from 'vitest';
import { anyTrackerSchema, seasonTrackerSchema, type SeasonTracker } from '../src/lib/schemas';
import { isSeason, trackerHeadline, trackerKind, trackerProgress } from '../src/lib/tracker';
import {
  brandLifecycleLabel,
  formatDiscount,
  mentionLabel,
  seasonCards,
  seasonDefinition,
  seasonGrid,
  seasonPreStartNote,
  seasonRows,
  seasonThemes,
  yoyDelta,
} from '../src/lib/tracker-season';

const FIXTURE: SeasonTracker = {
  slug: 'eoy-winter-clearance-2026-27',
  kind: 'season',
  season: 'eoy-winter-clearance',
  year: '2026-27',
  title: 'End-of-Year & Winter Clearance 2026-27',
  start: '2026-12-26',
  end: '2027-01-30',
  deadline: '2027-01-30',
  cohort_frozen: '2026-12-25',
  published: true,
  dates_provisional: false,
  cohort_size: 4,
  recorded_since: '2026-12-21',
  metrics: ['first_mention', 'discount_depth', 'sale_start_end_extension', 'send_volume'],
  days: [
    { date: '2026-12-26', launched_cumulative: 1, sends: 6, season_sends: 2, sends_vs_baseline: 20, extension_sends: 0 },
    { date: '2026-12-27', launched_cumulative: 2, sends: 8, season_sends: 4, sends_vs_baseline: 60, extension_sends: 1 },
  ],
  brands: [
    {
      brand: 'Everlane',
      brand_slug: 'everlane',
      industry: 'fashion',
      first_mention: '2026-12-25',
      pre_start: true,
      discount: 60,
      up_to: true,
      sends_since: 3,
      season_sends: 2,
      avg_score: 27.5,
      sale_start: '2026-12-25',
      extended_at: '2026-12-27',
    },
    {
      brand: 'Wayfair',
      brand_slug: 'wayfair',
      industry: 'home',
      first_mention: '2026-12-27',
      discount: 40,
      extra_discount: 20,
      sends_since: 2,
      season_sends: 1,
      avg_score: 25.0,
      sale_start: '2026-12-27',
    },
  ],
  categories: [
    { industry: 'fashion', brands: 2, launched: 1, sends_vs_baseline: 50 },
    { industry: 'home', brands: 2, launched: 1, sends_vs_baseline: 70 },
  ],
  themes: [
    {
      slug: 'boxing-day',
      name: 'Boxing Day',
      start: '2026-12-25',
      end: '2026-12-28',
      dates_provisional: false,
      first_mention: '2026-12-26',
      brand_count: 2,
      send_count: 3,
      median_discount: 50,
      top_brands: ['Everlane', 'Wayfair'],
    },
    {
      slug: 'winter-semi-annual-sales',
      name: 'Winter Semi-Annual Sales',
      start: '2026-12-25',
      end: '2027-01-24',
      dates_provisional: true,
      first_mention: '2026-12-26',
      brand_count: 3,
      send_count: 8,
      median_discount: 75,
      top_brands: ['Bath & Body Works'],
    },
  ],
};

describe('seasonTrackerSchema', () => {
  it('accepts a valid kind: season fixture through both schemas', () => {
    const parsed = seasonTrackerSchema.parse(FIXTURE);
    expect(parsed.kind).toBe('season');
    expect(parsed.themes).toHaveLength(2);
    const viaAny = anyTrackerSchema.parse(FIXTURE);
    expect(isSeason(viaAny)).toBe(true);
    expect(trackerKind(viaAny)).toBe('season');
  });

  it('rejects season_sends exceeding sends and broken pre_start flags', () => {
    const badSends = {
      ...FIXTURE,
      days: [{ ...FIXTURE.days[0]!, season_sends: 99 }],
    };
    expect(seasonTrackerSchema.safeParse(badSends).success).toBe(false);

    const badPre = {
      ...FIXTURE,
      brands: [{ ...FIXTURE.brands[0]!, pre_start: undefined }, FIXTURE.brands[1]!],
    };
    expect(seasonTrackerSchema.safeParse(badPre).success).toBe(false);
  });

  it('rejects category brands that do not sum to cohort_size', () => {
    const badCats = {
      ...FIXTURE,
      categories: [{ industry: 'fashion', brands: 1, launched: 1, sends_vs_baseline: 10 }],
    };
    expect(seasonTrackerSchema.safeParse(badCats).success).toBe(false);
  });
});

describe('tracker-season helpers', () => {
  it('computes progress, headline, cards, rows, themes, and grid', () => {
    expect(trackerProgress(FIXTURE)).toMatchObject({ launched: 2, dayN: 2, totalDays: 36 });
    expect(trackerHeadline(FIXTURE)).toEqual({ count: '2 of 4', rest: 'brands have started end-of-year or winter clearance' });

    const cards = seasonCards(FIXTURE);
    expect(cards.earliest).toEqual({ brand: 'Everlane', label: 'Before Dec 26' });
    expect(cards.medianDiscount).toBe(50);
    expect(cards.extendedBrands).toBe(1);

    const rows = seasonRows(FIXTURE);
    expect(rows.map((r) => r.brand)).toEqual(['Everlane', 'Wayfair']);
    expect(mentionLabel(FIXTURE, rows[0]!)).toBe('Before Dec 26');
    expect(formatDiscount(rows[0]!)).toBe('Up to 60%');
    expect(formatDiscount(rows[1]!)).toBe('40% (+20%)');
    expect(brandLifecycleLabel(rows[0]!)).toBe('Started Dec 25; Extended Dec 27');

    const themes = seasonThemes(FIXTURE);
    expect(themes.map((t) => t.slug)).toEqual(['winter-semi-annual-sales', 'boxing-day']);

    const { calendar, axis } = seasonGrid(FIXTURE);
    expect(calendar).toHaveLength(36);
    expect(axis.get('2027-01-30')?.top).toBe('End');
  });

  it('computes year-over-year delta and keeps copy free of em dashes', () => {
    const prev: Pick<SeasonTracker, 'cohort_size' | 'brands'> = {
      cohort_size: 4,
      brands: [FIXTURE.brands[1]!],
    };
    expect(yoyDelta(FIXTURE, prev)).toEqual({
      launchRateDiffPct: 25,
      currLaunchPct: 50,
      prevLaunchPct: 25,
      medianDiscountDiff: 10,
    });
    expect(seasonDefinition(FIXTURE)).not.toContain('\u2014');
    expect(seasonPreStartNote(FIXTURE)).not.toContain('\u2014');
  });
});

describe('brandLifecycleLabel', () => {
  it('leaves out an end call dated before the start', () => {
    expect(brandLifecycleLabel({ sale_start: '2026-12-26', sale_end: '2026-12-23' })).toBe('Started Dec 26');
  });

  it('keeps an end call on or after the start, or with no start', () => {
    expect(brandLifecycleLabel({ sale_start: '2026-12-26', sale_end: '2026-12-26' })).toBe('Started Dec 26; End call Dec 26');
    expect(brandLifecycleLabel({ sale_start: '2026-12-24', sale_end: '2026-12-27' })).toBe('Started Dec 24; End call Dec 27');
    expect(brandLifecycleLabel({ sale_end: '2026-12-23' })).toBe('End call Dec 23');
  });
});
