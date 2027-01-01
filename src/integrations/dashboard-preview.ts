// Adds the member (/app/), admin (/admin/) and sign-in pages. The pages live
// in src/dashboard/, outside src/pages/, so nothing routes to them unless this
// integration runs:
//
// - Vercel previews and DASHBOARD_PREVIEW=1 get every page.
// - Production gets the member and sign-in pages only, and only while the
//   members project's URL and key are set for Production in Vercel. Removing
//   either one and redeploying takes the pages down. Admin stays on previews.
// - CI builds never contain them.
//
// Every dashboard page renders on demand behind src/middleware.ts: /app/
// needs a member (a live subscription or a comp that includes Inbox) and
// /admin/ needs an admin. Every page is noindex, no public page links to them,
// and the sitemap filter in astro.config.mjs drops them.
import type { AstroIntegration } from 'astro';
import { membersConfig } from '../lib/members-config';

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
  { pattern: '/forgot-password', entrypoint: './src/dashboard/forgot-password.astro' },
  { pattern: '/set-password', entrypoint: './src/dashboard/set-password.astro' },
];

/** The dashboard routes a build with this environment contains. */
export function dashboardRoutes(env: Record<string, string | undefined> = process.env): typeof DASHBOARD_ROUTES {
  if (env.VERCEL_ENV === 'preview' || env.DASHBOARD_PREVIEW === '1') return DASHBOARD_ROUTES;
  if (env.VERCEL_ENV === 'production' && membersConfig(env)) return DASHBOARD_ROUTES.filter((r) => !isAdminPath(r.pattern));
  return [];
}

const isAdminPath = (path: string) => /^\/admin(\/|$)/.test(path);

export const isDashboardPath = (path: string) => /^\/(app|admin|login|logout|forgot-password|set-password)(\/|$)/.test(path);

export function dashboardPreview(): AstroIntegration {
  return {
    name: 'dashboard-preview',
    hooks: {
      'astro:config:setup': ({ injectRoute, updateConfig, logger }) => {
        const routes = dashboardRoutes();
        const admin = routes.some((r) => isAdminPath(r.pattern));
        // DashLayout links to the admin pages only in builds that have them.
        updateConfig({ vite: { define: { 'import.meta.env.DASHBOARD_ADMIN': JSON.stringify(admin) } } });
        if (!routes.length) return;
        for (const r of routes) injectRoute({ ...r, prerender: false });
        logger.info(`Member dashboard on: ${routes.length} routes rendered on demand, admin pages ${admin ? 'included' : 'left out'}`);
      },
    },
  };
}
