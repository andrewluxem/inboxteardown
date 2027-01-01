// Gate for the member (/app/) and admin (/admin/) dashboards. Runs only for
// pages rendered on demand; every public page is prerendered and passes
// straight through. Which deploys have dashboard routes at all is decided in
// src/integrations/dashboard-preview.ts.
import type { APIContext } from 'astro';
import { defineMiddleware } from 'astro:middleware';
import { areaOf, decide, loadMember, membersClient } from './lib/members';
import { membersConfig } from './lib/members-config';
import { reportError } from './lib/monitoring';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const path = context.url.pathname;
  const area = areaOf(path);
  if (!area) return next();

  try {
    return await gate(context, next, area, path);
  } catch (err) {
    // Any failure on a signed-in page: report it, then show a plain 500.
    await reportError(err, { path, area, userId: context.locals.member?.id });
    console.error(err);
    return new Response('Something went wrong. It has been reported.', {
      status: 500,
      headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
    });
  }
});

async function gate(
  context: APIContext,
  next: () => Promise<Response>,
  area: NonNullable<ReturnType<typeof areaOf>>,
  path: string,
): Promise<Response> {
  const config = membersConfig(import.meta.env);
  if (!config) return new Response('Member sign-in is not configured on this deploy.', { status: 503 });
  const supabase = membersClient(config, context.request, context.cookies);
  context.locals.supabase = supabase;

  const member = await loadMember(supabase);
  context.locals.member = member;

  const gate = decide(area, path, member);
  let res: Response;
  if (gate.kind === 'login') res = context.redirect(gate.to, 303);
  else if (gate.kind === 'not-found') res = new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  else if (gate.kind === 'no-access') res = context.redirect('/login/?reason=no-access', 303);
  else res = await next();

  // Signed-in pages are never cached by Vercel or the browser. Copy first:
  // a redirect Response's headers can be immutable.
  res = new Response(res.body, res);
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  return res;
}
