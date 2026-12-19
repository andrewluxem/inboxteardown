// Sign-in and access checks against the inboxteardown-members Supabase
// project. Only the publishable key and the signed-in user's own session are
// used: what a user can read is decided by row security and the is_admin(),
// has_access() and admin_members() functions in the database
// (supabase-members/migrations/), never by this code alone.
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';

export interface MembersConfig {
  url: string;
  key: string;
}

/** The members project's URL and publishable key, or null when unset. */
export function membersConfig(env: Record<string, string | undefined> = import.meta.env): MembersConfig | null {
  const url = env.PUBLIC_MEMBERS_SUPABASE_URL;
  const key = env.PUBLIC_MEMBERS_SUPABASE_KEY;
  return url && key ? { url, key } : null;
}

/** A server client that reads and refreshes the session cookies for one request. */
export function membersClient(config: MembersConfig, request: Request, cookies: AstroCookies): SupabaseClient {
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({ name: c.name, value: c.value ?? '' })),
      setAll: (list) => {
        for (const { name, value, options } of list) cookies.set(name, value, { ...options, path: '/', httpOnly: true, secure: true, sameSite: 'lax' });
      },
    },
  });
}

/** Where to send someone after signing in: only back into the dashboards. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return '/app/';
  return /^\/(app|admin)(\/|$)/.test(next) ? next : '/app/';
}

export type Area = 'app' | 'admin' | 'auth' | null;

/** Which gate a path falls under. */
export function areaOf(path: string): Area {
  if (/^\/admin(\/|$)/.test(path)) return 'admin';
  if (/^\/app(\/|$)/.test(path)) return 'app';
  if (/^\/(login|logout)(\/|$)/.test(path)) return 'auth';
  return null;
}

export type Gate =
  | { kind: 'allow' }
  | { kind: 'login'; to: string }
  | { kind: 'no-access' }
  | { kind: 'not-found' };

/**
 * The decision for one request. Admins can open both dashboards; members
 * need has_access() for /app/; /admin/ is a 404 to everyone else, so its
 * existence isn't confirmed.
 */
export function decide(area: Area, path: string, user: { isAdmin: boolean; hasAccess: boolean } | null): Gate {
  if (area !== 'app' && area !== 'admin') return { kind: 'allow' };
  if (area === 'admin') {
    if (!user) return { kind: 'not-found' };
    return user.isAdmin ? { kind: 'allow' } : { kind: 'not-found' };
  }
  if (!user) return { kind: 'login', to: `/login/?next=${encodeURIComponent(path)}` };
  return user.isAdmin || user.hasAccess ? { kind: 'allow' } : { kind: 'no-access' };
}
