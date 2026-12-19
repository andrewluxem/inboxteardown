// Gate for the member (/app/) and admin (/admin/) dashboards. Runs only for
// pages rendered on demand; every public page is prerendered and passes
// straight through. Dashboard routes exist only on preview deploys for now
// (src/integrations/dashboard-preview.ts).
import type { APIContext } from 'astro';
import { defineMiddleware } from 'astro:middleware';
import { areaOf, decide, membersClient, membersConfig } from './lib/members';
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
  const config = membersConfig();
  if (!config) return new Response('Member sign-in is not configured on this deploy.', { status: 503 });
  const supabase = membersClient(config, context.request, context.cookies);
  context.locals.supabase = supabase;

  // getUser() checks the session with Supabase Auth on every request, so a
  // revoked or expired session can't be replayed from a cookie.
  const { data } = await supabase.auth.getUser();
  let member: App.Locals['member'] = null;
  if (data.user) {
    const [admin, access] = await Promise.all([supabase.rpc('is_admin'), supabase.rpc('has_access')]);
    member = { id: data.user.id, email: data.user.email ?? '', isAdmin: admin.data === true, hasAccess: access.data === true };
  }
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
