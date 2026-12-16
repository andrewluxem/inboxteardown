import { getVolume } from '../../../lib/content';
import { monthListText } from '../../../lib/share';

export async function GET() {
  return new Response(monthListText(await getVolume()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
