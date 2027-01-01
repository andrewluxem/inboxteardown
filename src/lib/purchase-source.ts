// Where a Watchlist buyer came from, for Stripe's client_reference_id.
// Runs in the browser on /watchlist/. It reads the address of the page the
// visitor just left and stores nothing.

/** Pages people check on the way to buying, so they are not a source. */
const NOT_A_SOURCE = new Set(['watchlist', 'terms', 'refunds', 'privacy', 'founding-welcome', 'signed-up', 'login', 'forgot-password', 'set-password', 'app', 'admin']);

/** `page-<path>` for one of our own pages ("/" is `page-home`), else null. */
export function pageSource(referrer: string, origin: string): string | null {
  let url: URL;
  try {
    url = new URL(referrer);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] && NOT_A_SOURCE.has(parts[0])) return null;
  const path = parts.join('-') || 'home';
  // Stripe takes letters, digits, dashes and underscores, up to 200 characters.
  return /^[A-Za-z0-9_-]{1,190}$/.test(path) ? `page-${path}` : null;
}
