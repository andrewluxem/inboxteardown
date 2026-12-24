// The numbers and the worked example on /how-to-read/. Both come from the
// boards at build time, so the page never quotes a figure that has gone stale.
import { BANDS, DIMENSION_KEYS, TOTAL_MAX, type Band, type DimensionKey } from '../config/rubric';
import type { FlatEmail } from './brands';
import type { Email } from './schemas';
import { REPORT_ONLY, average, bandFor, isCapped, score, type Scored } from './scoring';

type Check = Email['checks'][number];

export interface GuideExample extends Scored<FlatEmail> {
  /** A dimension the model scored and a check limited. */
  both: DimensionKey;
  failed: Check;
  unverified: Check;
}

function asExample(email: FlatEmail): GuideExample | undefined {
  const both = DIMENSION_KEYS.find((k) => email.dimensions[k].source === 'both');
  const failed = email.checks.find((c) => c.result === 'fail' && c.detail && !REPORT_ONLY.has(c.name));
  const unverified = email.checks.find((c) => c.result === 'unverified' && c.detail);
  if (!both || !failed || !unverified || isCapped(email)) return undefined;
  return { ...score(email), both, failed, unverified };
}

/**
 * The scorecard the guide walks through: `preferredId` while it is published
 * and still shows everything the guide points at, otherwise the best-scoring
 * email that does (newest on a tie). A scorecard can be taken down on request,
 * and that must not break the build. Undefined when no email qualifies.
 */
export function guideExample(emails: FlatEmail[], preferredId: string): GuideExample | undefined {
  const preferred = emails.find((e) => e.id === preferredId);
  const example = preferred && asExample(preferred);
  if (example) return example;
  return emails
    .map(asExample)
    .filter((x): x is GuideExample => x !== undefined)
    .sort((a, b) => b.total - a.total || b.email.boardDate.localeCompare(a.email.boardDate))[0];
}

export interface ScoreSpread {
  count: number;
  average: number;
  /** The totals a quarter and three quarters of the way up the sorted list. */
  middle: [number, number];
  /** One bar per total from the lowest seen to the highest, none skipped. */
  bars: { total: number; count: number; band: Exclude<Band, 'capped'> }[];
  bands: Record<Band, number>;
  dims: { key: DimensionKey; average: number }[];
}

/** How a set of emails scored. Capped emails are in `bands.capped` and the totals. */
export function scoreSpread(emails: FlatEmail[]): ScoreSpread {
  if (!emails.length) throw new Error('scoreSpread needs at least one email');
  const scored = emails.map(score);
  const totals = scored.map((s) => s.total).sort((a, b) => a - b);
  const at = (q: number) => totals[Math.floor(q * (totals.length - 1))]!;
  const bands = Object.fromEntries(Object.keys(BANDS).map((b) => [b, 0])) as Record<Band, number>;
  for (const s of scored) bands[s.band]++;
  const low = totals[0]!;
  const high = Math.min(TOTAL_MAX, totals.at(-1)!);
  return {
    count: totals.length,
    average: average(totals),
    middle: [at(0.25), at(0.75)],
    bars: Array.from({ length: high - low + 1 }, (_, i) => ({
      total: low + i,
      count: totals.filter((t) => t === low + i).length,
      band: bandFor(low + i, false) as Exclude<Band, 'capped'>,
    })),
    bands,
    dims: DIMENSION_KEYS.map((key) => ({ key, average: average(emails.map((e) => e.dimensions[key].score)) })),
  };
}
