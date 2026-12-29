import { describe, expect, it } from 'vitest';
import type { FlatEmail } from '../src/lib/brands';
import { deliveryTrackerSchema, trackerSchema } from '../src/lib/schemas';
import { blackFridayPace, christmasCutoff, earlyMentions } from '../src/lib/tracker-early';
import { trackerCopy } from '../src/lib/tracker';
import { frontmatter } from './helpers';

const season = { theme: "Valentine's Day", event: '2027-02-14', end: '2027-02-15' };
const brands = [{ slug: 'a', name: 'Alpha' }, { slug: 'b', name: 'Beta' }, { slug: 'c', name: 'Cora' }];
const mail = (brand_slug: string, sendDate: string, subject: string, preheader = '') =>
  ({ brand_slug, brand: brand_slug, sendDate, subject, preheader }) as FlatEmail;
const file = (p: string) => frontmatter(new URL(`../src/content/tracker/${p}`, import.meta.url).pathname);

describe('early mentions', () => {
  it('takes each tracked brand\'s first subject or preheader that names the season', () => {
    const got = earlyMentions([
      mail('b', '2027-01-09', 'New in', 'Galentine\u2019s picks'),
      mail('a', '2027-01-12', 'Valentine\u2019s Day gifts'),
      mail('a', '2027-01-08', 'VALENTINE\u2019S is coming'),
      mail('c', '2027-01-05', 'We love a sale'),
      mail('gone', '2027-01-02', 'Valentine\'s Day'),
    ], brands, season);
    expect(got).toEqual([
      { slug: 'a', name: 'Alpha', date: '2027-01-08', daysBefore: 37 },
      { slug: 'b', name: 'Beta', date: '2027-01-09', daysBefore: 36 },
    ]);
  });
  it('is empty with no mentions, and ignores sends after the season', () => {
    expect(earlyMentions([mail('a', '2027-02-16', 'Valentine\'s Day leftovers')], brands, season)).toEqual([]);
  });
});

describe('timing from the finished trackers', () => {
  it('lines Black Friday starts up with the same days before the event', () => {
    expect(blackFridayPace(trackerSchema.parse(file('black-friday-2026.md')), season.event)).toEqual([
      { daysBefore: 21, bfDate: '2026-11-06', started: 15, eventDate: '2027-01-24' },
      { daysBefore: 14, bfDate: '2026-11-13', started: 21, eventDate: '2027-01-31' },
      { daysBefore: 7, bfDate: '2026-11-20', started: 34, eventDate: '2027-02-07' },
      { daysBefore: 2, bfDate: '2026-11-25', started: 39, eventDate: '2027-02-12' },
      { daysBefore: 0, bfDate: '2026-11-27', started: 44, eventDate: '2027-02-14' },
    ]);
  });
  it('finds the middle Christmas order-by date', () => {
    const t = deliveryTrackerSchema.parse(file('christmas-delivery-2026.md'));
    const c = christmasCutoff(t, season.event)!;
    expect(c).toMatchInlineSnapshot(`
      {
        "brands": 26,
        "date": "2026-12-21",
        "daysBefore": 4,
        "eventDate": "2027-02-10",
      }
    `);
    expect(christmasCutoff({ ...t, brands: [] }, season.event)).toBeUndefined();
  });
});

it('names the Valentine\'s Day season', () => {
  expect(trackerCopy('season', '2027-01-24', '2027-01-20', 'valentines-day-2027').title).toBe("Valentine's Day 2027");
});
