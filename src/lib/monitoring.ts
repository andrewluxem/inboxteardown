// Error reporting for pages rendered on demand (/app/, /admin/, sign-in).
// Off unless SENTRY_DSN is set in the deploy's environment. Prerendered
// public pages never load this, and nothing runs in visitors' browsers.
//
// Privacy: no request bodies, cookies, headers or emails are sent. A report
// carries the error, the path, the dashboard area and the member's opaque
// Supabase user id when someone is signed in.
import * as Sentry from '@sentry/node';

let ready: boolean | undefined;

export function monitoringDsn(env: Record<string, string | undefined> = process.env): string | null {
  return env.SENTRY_DSN?.trim() || null;
}

function init(): boolean {
  if (ready !== undefined) return ready;
  const dsn = monitoringDsn();
  ready = !!dsn;
  if (dsn) {
    Sentry.init({
      dsn,
      environment: process.env.VERCEL_ENV ?? 'development',
      release: process.env.VERCEL_GIT_COMMIT_SHA,
      tracesSampleRate: 0,
      // Only what the report needs: no breadcrumbs from console or HTTP calls.
      defaultIntegrations: false,
    });
  }
  return ready;
}

export interface ErrorContext {
  path: string;
  area: string;
  userId?: string | null;
}

/** Report one error and wait briefly so a serverless function sends it before it freezes. */
export async function reportError(err: unknown, ctx: ErrorContext): Promise<void> {
  if (!init()) return;
  Sentry.withScope((scope) => {
    scope.setTag('area', ctx.area);
    scope.setTag('path', ctx.path);
    if (ctx.userId) scope.setUser({ id: ctx.userId });
    Sentry.captureException(err);
  });
  await Sentry.flush(2000);
}
