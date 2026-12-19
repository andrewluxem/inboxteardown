// Adds the member (/app/) and admin (/admin/) dashboard prototype pages, but
// only on Vercel preview deploys or when DASHBOARD_PREVIEW=1. Production and
// CI builds never contain them. The pages live in src/dashboard/, outside
// src/pages/, so nothing routes to them unless this integration runs.
//
// Every dashboard page renders on demand behind src/middleware.ts: /app/
// needs a member (a live subscription or a comp) and /admin/ needs an admin.
// Sign-in uses the inboxteardown-members Supabase project. The watchlist is
// still one fixed sample until watchlists are stored. Every page is noindex,
// and the sitemap filter in astro.config.mjs drops /app/ and /admin/.
import type { AstroIntegration } from 'astro';

export const DASHBOARD_ROUTES: { pattern: string; entrypoint: string }[] = [
  { pattern: '/app', entrypoint: './src/dashboard/app/index.astro' },
  { pattern: '/app/archive', entrypoint: './src/dashboard/app/archive/index.astro' },
  { pattern: '/app/archive/[date]', entrypoint: './src/dashboard/app/archive/[date].astro' },
  { pattern: '/app/email/[id]', entrypoint: './src/dashboard/app/email/[id].astro' },
  { pattern: '/app/brands', entrypoint: './src/dashboard/app/brands.astro' },
  { pattern: '/app/brand/[slug]', entrypoint: './src/dashboard/app/brand/[slug].astro' },
  { pattern: '/app/watchlist', entrypoint: './src/dashboard/app/watchlist.astro' },
  { pattern: '/app/account', entrypoint: './src/dashboard/app/account.astro' },
  { pattern: '/admin', entrypoint: './src/dashboard/admin/index.astro' },
  { pattern: '/admin/members', entrypoint: './src/dashboard/admin/members/index.astro' },
  { pattern: '/admin/members/[id]', entrypoint: './src/dashboard/admin/members/[id].astro' },
  { pattern: '/admin/brands', entrypoint: './src/dashboard/admin/brands.astro' },
  { pattern: '/admin/jobs', entrypoint: './src/dashboard/admin/jobs.astro' },
  { pattern: '/login', entrypoint: './src/dashboard/login.astro' },
  { pattern: '/logout', entrypoint: './src/dashboard/logout.astro' },
];

export function dashboardPreviewEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV === 'preview' || env.DASHBOARD_PREVIEW === '1';
}

export const isDashboardPath = (path: string) => /^\/(app|admin|login|logout)(\/|$)/.test(path);

export function dashboardPreview(): AstroIntegration {
  return {
    name: 'dashboard-preview',
    hooks: {
      'astro:config:setup': ({ injectRoute, logger }) => {
        if (!dashboardPreviewEnabled()) return;
        for (const r of DASHBOARD_ROUTES) injectRoute({ ...r, prerender: false });
        logger.info(`Dashboard prototype on: ${DASHBOARD_ROUTES.length} routes under /app/, /admin/, /login/ and /logout/, rendered on demand`);
      },
    },
  };
}
