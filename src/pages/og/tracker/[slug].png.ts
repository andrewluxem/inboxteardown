import type { APIContext, GetStaticPaths } from 'astro';
import { CURRENT_TRACKER, CURRENT_TRACKER_KIND, CURRENT_TRACKER_START, UPCOMING_SEASON, getTrackers } from '../../../lib/content';
import { pngResponse, renderOgPng } from '../../../lib/og';
import type { AnyTracker } from '../../../lib/schemas';
import { dayLabel, showsData, trackerCopy, trackerHeadline, trackerKind } from '../../../lib/tracker';

// One image per tracker page, including the pre-start page built while the
// current tracker has no content file. Until data may be shown (published
// with a day of data) it says "First update Nov 3" (the day after start), or
// "Tracking since Nov 2" once the build day is past start.
export const getStaticPaths = (async () => {
  const trackers = await getTrackers();
  const paths: { params: { slug: string }; props: { tracker?: AnyTracker } }[] =
    trackers.map((t) => ({ params: { slug: t.data.slug }, props: { tracker: t.data } }));
  if (!trackers.some((t) => t.data.slug === CURRENT_TRACKER)) {
    paths.push({ params: { slug: CURRENT_TRACKER }, props: {} });
  }
  if (UPCOMING_SEASON && !paths.some((p) => p.params.slug === UPCOMING_SEASON?.slug)) {
    paths.push({ params: { slug: UPCOMING_SEASON.slug }, props: {} });
  }
  return paths;
}) satisfies GetStaticPaths;

export async function GET({ props, params }: APIContext<{ tracker?: AnyTracker }>) {
  const t = props.tracker;
  // The upcoming season's early page: no counts, so a cached image never goes stale.
  if (UPCOMING_SEASON && params.slug === UPCOMING_SEASON.slug && !(t && showsData(t))) {
    const { title } = trackerCopy('season', UPCOMING_SEASON.start, undefined, UPCOMING_SEASON.slug);
    return pngResponse(await renderOgPng({ eyebrow: title, headline: [{ text: 'When brands start ' }, { text: 'emailing', accent: true }] }));
  }
  const start = t?.start ?? CURRENT_TRACKER_START;
  const copy = trackerCopy(t ? trackerKind(t) : CURRENT_TRACKER_KIND, start, undefined, t?.slug ?? CURRENT_TRACKER);
  const title = t?.title ?? copy.title;
  if (!t || !showsData(t)) {
    return pngResponse(
      await renderOgPng({
        eyebrow: title,
        headline: [{ text: copy.h1.text }, { text: copy.h1.accent, accent: true }],
      }),
    );
  }
  const { count, rest } = trackerHeadline(t);
  return pngResponse(
    await renderOgPng({
      eyebrow: `${t.title} · ${dayLabel(start, t)}`,
      headline: [{ text: count, accent: true }, { text: rest }],
    }),
  );
}
