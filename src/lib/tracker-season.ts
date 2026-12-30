// Generic `kind: season` tracker helpers: everything TrackerSeason.astro
// shows is computed here from the content file alone.
import { formatShort } from './dates';
import type { SeasonTheme, SeasonTracker } from './schemas';
import { median } from './scoring';
import { launchGrid, preStartLabel, seasonStartedDefinition } from './tracker';

type Brand = SeasonTracker['brands'][number];

export function hasMetric(t: Pick<SeasonTracker, 'metrics'>, metric: SeasonTracker['metrics'][number]): boolean {
  return t.metrics.includes(metric);
}

/** Brand rows sorted: pre-start brands first (alphabetically), then by first_mention, then name. */
export function seasonRows(t: Pick<SeasonTracker, 'brands'>): Brand[] {
  return [...t.brands].sort(
    (a, b) =>
      Number(!!b.pre_start) - Number(!!a.pre_start) ||
      (a.pre_start ? 0 : a.first_mention.localeCompare(b.first_mention)) ||
      a.brand.localeCompare(b.brand),
  );
}

export function mentionLabel(t: Pick<SeasonTracker, 'start'>, b: Pick<Brand, 'first_mention' | 'pre_start'>): string {
  return b.pre_start ? preStartLabel(t.start) : formatShort(b.first_mention);
}

export function seasonPreStartNote(t: Pick<SeasonTracker, 'start' | 'recorded_since'>): string {
  return (
    `Daily tracking began ${formatShort(t.start)}; brands that mentioned this season earlier ` +
    `(back to ${formatShort(t.recorded_since)}, when recording began) are marked ${preStartLabel(t.start)}.`
  );
}

export function seasonDefinition(t: Pick<SeasonTracker, 'metrics' | 'season'>): string {
  const parts = [seasonStartedDefinition(t.season)];
  if (hasMetric(t, 'order_by_dates')) {
    parts.push('Order-by dates are extracted from explicit shipping cutoff lines.');
  }
  if (hasMetric(t, 'opt_out_emails')) {
    parts.push('Opt-out emails count holiday snooze or preference messages above the footer.');
  }
  return parts.join(' ');
}

export function seasonGrid(t: Pick<SeasonTracker, 'start' | 'end' | 'deadline'>) {
  const marks = t.deadline >= t.start && t.deadline <= t.end ? [{ date: t.deadline, top: 'End' }] : [];
  return launchGrid(t.start, t.end, marks);
}

export function seasonCards(t: SeasonTracker) {
  const days = [...t.days].sort((a, b) => a.date.localeCompare(b.date));
  const latest = days.at(-1);
  const first = [...t.brands].sort((a, b) => a.first_mention.localeCompare(b.first_mention) || a.brand.localeCompare(b.brand))[0];
  const discounts = t.brands.map((b) => b.discount).filter((d): d is number => d !== null);
  const medDiscount = median(discounts);
  const totalSends = days.reduce((n, d) => n + d.sends, 0);
  const totalSeasonSends = days.reduce((n, d) => n + d.season_sends, 0);
  const avgVsBaseline = days.length
    ? Math.round(days.reduce((n, d) => n + d.sends_vs_baseline, 0) / days.length)
    : 0;
  const weightSends = t.brands.reduce((n, b) => n + b.sends_since, 0);
  const avgScore = weightSends
    ? t.brands.reduce((sum, b) => sum + b.avg_score * b.sends_since, 0) / weightSends
    : undefined;
  const extendedBrands = t.brands.filter((b) => !!b.extended_at).length;
  const optOutBrands = t.brands.filter((b) => !!b.opt_out_date).length;
  const orderByBrands = t.brands.filter((b) => !!b.first_order_by).length;
  return {
    earliest: first && { brand: first.brand, label: mentionLabel(t, first) },
    latest,
    totalSends,
    totalSeasonSends,
    avgVsBaseline,
    medianDiscount: medDiscount,
    discountCount: discounts.length,
    avgScore,
    extendedBrands,
    optOutBrands,
    orderByBrands,
  };
}

/** Overlapping Tier 2 themes sorted by send_count desc, then brand_count desc, then name. */
export function seasonThemes(t: Pick<SeasonTracker, 'themes'>): SeasonTheme[] {
  return [...(t.themes ?? [])].sort(
    (a, b) => b.send_count - a.send_count || b.brand_count - a.brand_count || a.name.localeCompare(b.name),
  );
}

/** Year-over-year delta against a previous season instance (when available). */
export function yoyDelta(
  curr: Pick<SeasonTracker, 'cohort_size' | 'brands'>,
  prev: Pick<SeasonTracker, 'cohort_size' | 'brands'>,
) {
  const currPct = curr.cohort_size ? Math.round((100 * curr.brands.length) / curr.cohort_size) : 0;
  const prevPct = prev.cohort_size ? Math.round((100 * prev.brands.length) / prev.cohort_size) : 0;
  const currMed = median(curr.brands.map((b) => b.discount).filter((d): d is number => d !== null));
  const prevMed = median(prev.brands.map((b) => b.discount).filter((d): d is number => d !== null));
  return {
    launchRateDiffPct: currPct - prevPct,
    currLaunchPct: currPct,
    prevLaunchPct: prevPct,
    medianDiscountDiff: currMed !== undefined && prevMed !== undefined ? currMed - prevMed : undefined,
  };
}

export function formatDiscount(b: Pick<Brand, 'discount' | 'up_to' | 'extra_discount'>): string {
  if (b.discount === null) return b.extra_discount ? `Extra ${b.extra_discount}%` : 'None';
  const base = b.up_to ? `Up to ${b.discount}%` : `${b.discount}%`;
  return b.extra_discount && b.extra_discount !== b.discount ? `${base} (+${b.extra_discount}%)` : base;
}

/** An end call dated before the start belongs to an earlier sale, so it is left out. */
export function brandLifecycleLabel(b: Pick<Brand, 'sale_start' | 'sale_end' | 'extended_at'>): string {
  const parts: string[] = [];
  if (b.sale_start) parts.push(`Started ${formatShort(b.sale_start)}`);
  if (b.sale_end && !(b.sale_start && b.sale_end < b.sale_start)) parts.push(`End call ${formatShort(b.sale_end)}`);
  if (b.extended_at) parts.push(`Extended ${formatShort(b.extended_at)}`);
  return parts.join('; ');
}
