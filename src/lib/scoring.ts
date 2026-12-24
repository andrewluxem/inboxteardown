// Everything derived from dimension scores. None of these values are stored in
// content; the pipeline writes raw dimension scores only.
import { BANDS, CAPPING_DIMENSIONS, DIMENSION_KEYS, type Band, type DimensionKey } from '../config/rubric';
import type { Dimensions, Email } from './schemas';

type HasDimensions = { dimensions: Dimensions };

export function total(e: HasDimensions): number {
  return DIMENSION_KEYS.reduce((sum, k) => sum + e.dimensions[k].score, 0);
}

export function isCapped(e: HasDimensions): boolean {
  return CAPPING_DIMENSIONS.some((k) => e.dimensions[k].score === 1);
}

export function bandFor(totalScore: number, capped: boolean): Band {
  if (capped) return 'capped';
  if (totalScore >= BANDS.strong.min) return 'strong';
  if (totalScore >= BANDS.solid.min) return 'solid';
  return 'weak';
}

export function band(e: HasDimensions): Band {
  return bandFor(total(e), isCapped(e));
}

/** The dimension that dragged the email down most; ties go to rubric order. */
export function lowestDimension(e: HasDimensions): DimensionKey {
  return DIMENSION_KEYS.reduce((lo, k) => (e.dimensions[k].score < e.dimensions[lo].score ? k : lo));
}

/** The dimension responsible for a cap, if any (trust before technical_hygiene). */
export function cappingDimension(e: HasDimensions): DimensionKey | undefined {
  return CAPPING_DIMENSIONS.find((k) => e.dimensions[k].score === 1);
}

export function hasFailedCheck(e: Pick<Email, 'checks'>): boolean {
  return e.checks.some((c) => c.result === 'fail');
}

export interface Scored<T> {
  email: T;
  total: number;
  capped: boolean;
  band: Band;
}

export function score<T extends HasDimensions>(e: T): Scored<T> {
  const t = total(e);
  const capped = isCapped(e);
  return { email: e, total: t, capped, band: bandFor(t, capped) };
}

type Rankable = Pick<Email, 'brand' | 'id' | 'dimensions' | 'checks'>;
export type Ranked<T> = Scored<T> & { rank: number };

// These public checks only report findings and never set a ceiling.
export const REPORT_ONLY: ReadonlySet<string> = new Set(['Icon link labels', 'Link domains', 'Tracking parameters']);

/** Equal totals share the first visible position within the same cap group. */
export function competitionRanks() {
  const first = new Map<string, number>();
  return (total: number, capped: boolean, position: number): number => {
    const key = `${capped}:${total}`;
    if (!first.has(key)) first.set(key, position);
    return first.get(key)!;
  };
}

/** Capped sends still come last. The remaining tie breakers only order rows. */
export function rank<T extends Rankable>(emails: T[]): Ranked<T>[] {
  // Older exports can omit checks. Don't treat missing evidence as a clean pass.
  const haveChecks = emails.every((e) => e.checks.length > 0);
  const rows = emails.map((e) => ({
    ...score(e),
    failures: haveChecks ? e.checks.filter((c) => c.result === 'fail' && !REPORT_ONLY.has(c.name)).length : 0,
    lowest: e.dimensions[lowestDimension(e)].score,
  }));
  rows.sort((a, b) => {
    if (a.capped !== b.capped) return a.capped ? 1 : -1;
    if (a.total !== b.total) return b.total - a.total;
    if (a.failures !== b.failures) return a.failures - b.failures;
    if (a.lowest !== b.lowest) return b.lowest - a.lowest;
    return a.email.brand.localeCompare(b.email.brand) || a.email.id.localeCompare(b.email.id);
  });
  const rankFor = competitionRanks();
  return rows.map((row, i) => ({ ...row, rank: rankFor(row.total, row.capped, i + 1) }));
}

export interface BestWorst<T> {
  best?: Scored<T> & { tiedWith: number };
  worst?: Scored<T> & { tiedWith: number };
  worstIsCap: boolean;
}

/**
 * Best: highest total among non-capped campaigns. Worst: the first capped
 * email in leaderboard order, or failing that the lowest-scoring campaign.
 */
export function bestAndWorst<T extends Rankable & { kind: string }>(
  emails: T[],
): BestWorst<T> {
  const ranked = rank(emails);
  const campaigns = ranked.filter((s) => s.email.kind === 'campaign' && !s.capped);
  const cap = ranked.find((s) => s.capped);
  const withTies = (row: Ranked<T> | undefined) => row && ({
    ...row, tiedWith: ranked.filter((s) => s.rank === row.rank).length - 1,
  });
  return {
    best: withTies(campaigns[0]),
    worst: withTies(cap ?? (campaigns.length > 1 ? campaigns.at(-1) : undefined)),
    worstIsCap: !!cap,
  };
}

export function average(nums: number[]): number {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
}

export function median(nums: number[]): number | undefined {
  if (!nums.length) return undefined;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1]! + s[mid]!) / 2;
}
