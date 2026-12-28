import type { APIContext, GetStaticPaths } from 'astro';
import { CURRENT_TRACKER, CURRENT_TRACKER_KIND, CURRENT_TRACKER_START, getTrackers } from '../../../lib/content';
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
  return paths;
}) satisfies GetStaticPaths;

export async function GET({ props }: APIContext<{ tracker?: AnyTracker }>) {
  const t = props.tracker;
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
