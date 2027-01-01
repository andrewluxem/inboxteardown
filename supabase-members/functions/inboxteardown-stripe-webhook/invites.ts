// Invites a new member to create their login. Off unless MEMBER_INVITES is
// "on". No Deno APIs, so vitest can import it (tests/member-invites.test.ts).

/** Plans that open the member pages on inboxteardown.com. */
const INVITED_PLANS = new Set(['founding_monthly', 'founding_annual', 'standard_monthly', 'teardown_monthly']);

export interface Purchase {
  stripe_subscription_id: string;
  email: string | null;
  plan: string;
  status: string;
}

export type InviteResult = 'not-eligible' | 'already-linked' | 'already-claimed' | 'sent';

export function canInvite(p: Purchase): boolean {
  return !!p.email && INVITED_PLANS.has(p.plan) && (p.status === 'active' || p.status === 'trialing');
}

/**
 * Sends one invite for a purchase with no login yet. Throws when the invite
 * fails, after writing the reason to member_invites.error. The claim stays, so
 * a failed invite is not retried until its member_invites row is deleted.
 */
export async function inviteMember(p: Purchase, supabaseUrl: string, serviceKey: string, send: typeof fetch = fetch): Promise<InviteResult> {
  if (!canInvite(p)) return 'not-eligible';
  const id = encodeURIComponent(p.stripe_subscription_id);
  const call = async (what: string, path: string, init: { method?: string; prefer?: string; body?: unknown } = {}): Promise<Response> => {
    const res = await send(`${supabaseUrl}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`${what} ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res;
  };

  // The database links a purchase to an existing login as it is recorded.
  const rows = (await (await call('subscription read', `/rest/v1/subscriptions?stripe_subscription_id=eq.${id}&select=user_id`)).json()) as { user_id: string | null }[];
  if (rows[0]?.user_id) return 'already-linked';

  const claimed = (await (await call('invite claim', '/rest/v1/member_invites?on_conflict=stripe_subscription_id', {
    method: 'POST',
    prefer: 'resolution=ignore-duplicates,return=representation',
    body: { stripe_subscription_id: p.stripe_subscription_id },
  })).json()) as unknown[];
  if (!claimed.length) return 'already-claimed';

  const mark = (patch: Record<string, unknown>) =>
    call('invite update', `/rest/v1/member_invites?stripe_subscription_id=eq.${id}`, { method: 'PATCH', prefer: 'return=minimal', body: patch });
  try {
    await call('invite', '/auth/v1/invite', { method: 'POST', body: { email: p.email } });
  } catch (err) {
    await mark({ error: err instanceof Error ? err.message : String(err) }).catch(() => {});
    throw err;
  }
  await mark({ sent_at: new Date().toISOString() });
  return 'sent';
}
