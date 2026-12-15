import type { APIContext, GetStaticPaths } from 'astro';
import { getVolume } from '../../../lib/content';
import { pngResponse } from '../../../lib/og';
import { SHARE_CARDS, renderSharePng, type ShareCard } from '../../../lib/share';

const sizes = ['portrait', 'landscape'] as const;

export const getStaticPaths = (() =>
  (Object.keys(SHARE_CARDS) as ShareCard[]).flatMap((card) =>
    sizes.map((size) => ({ params: { file: `${card}-${size}` }, props: { card, size } })),
  )) satisfies GetStaticPaths;

export async function GET({ props }: APIContext<{ card: ShareCard; size: (typeof sizes)[number] }>) {
  return pngResponse(await renderSharePng(props.card, props.size, await getVolume()));
}
