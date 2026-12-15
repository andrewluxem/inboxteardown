import { getVolume } from '../../lib/content';
import { pngResponse } from '../../lib/og';
import { renderSharePng } from '../../lib/share';

export async function GET() {
  return pngResponse(await renderSharePng('yesterday', 'og', await getVolume()));
}
