import { describe, expect, it } from 'vitest';
import { canInvite, inviteMember, type Purchase } from '../supabase-members/functions/inboxteardown-stripe-webhook/invites';
import { emailLink, packLink, passwordProblem, unpackLink } from '../src/dashboard/password';

const purchase: Purchase = { stripe_subscription_id: 'sub_1', email: 'buyer@acme.com', plan: 'founding_monthly', status: 'active' };

/** A stand-in for Supabase that remembers claims across calls, as the table does. */
function supabase({ userId = null as string | null, inviteStatus = 200 } = {}) {
  const calls: { method: string; path: string; body: Record<string, unknown> | null }[] = [];
  let claimed = false;
  const send = (async (url: string, init: RequestInit) => {
    const path = url.replace('https://x.supabase.co', '');
    const method = init.method!;
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null });
    if (path.startsWith('/rest/v1/subscriptions')) return Response.json([{ user_id: userId }]);
    if (path.startsWith('/auth/v1/invite')) return Response.json({ msg: 'rate limit' }, { status: inviteStatus });
    if (method === 'POST') {
      const first = !claimed;
      claimed = true;
      return Response.json(first ? [{}] : []);
    }
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
  const run = (p = purchase) => inviteMember(p, 'https://x.supabase.co', 'key', send);
  return { calls, run, invites: () => calls.filter((c) => c.path.startsWith('/auth/')) };
}

describe('member invites', () => {
  it('invites live purchases on plans that open Inbox, and nothing else', () => {
    expect(canInvite(purchase)).toBe(true);
    expect(canInvite({ ...purchase, plan: 'teardown_monthly', status: 'trialing' })).toBe(true);
    for (const p of [{ email: null }, { plan: 'unknown' }, { plan: 'social' }, { status: 'canceled' }, { status: 'incomplete' }, { status: 'past_due' }]) {
      expect(canInvite({ ...purchase, ...p })).toBe(false);
    }
  });

  it('sends one invite, however many events a purchase brings', async () => {
    const s = supabase();
    expect(await s.run()).toBe('sent');
    expect(await s.run()).toBe('already-claimed');
    expect(s.invites().map((c) => c.body)).toEqual([{ email: 'buyer@acme.com' }]);
    expect(s.calls.find((c) => c.method === 'PATCH')!.body).toHaveProperty('sent_at');
  });

  it('sends nothing when the purchase already has a login or is not eligible', async () => {
    const linked = supabase({ userId: 'u1' });
    expect(await linked.run()).toBe('already-linked');
    expect(linked.invites()).toEqual([]);
    const ended = supabase();
    expect(await ended.run({ ...purchase, status: 'canceled' })).toBe('not-eligible');
    expect(ended.calls).toEqual([]);
  });

  it('records why an invite failed and throws for the caller to report', async () => {
    const s = supabase({ inviteStatus: 429 });
    await expect(s.run()).rejects.toThrow('invite 429');
    expect(s.calls.find((c) => c.method === 'PATCH')!.body!.error).toContain('rate limit');
  });
});

describe('set-password links', () => {
  const token = 'pkce_0123456789abcdef';

  it('accepts only invite and reset links with a plausible token, and survives the cookie', () => {
    expect(emailLink('invite', token)).toEqual({ type: 'invite', tokenHash: token });
    expect(unpackLink(packLink({ type: 'recovery', tokenHash: token }))).toEqual({ type: 'recovery', tokenHash: token });
    expect(emailLink('magiclink', token)).toBeNull();
    expect(emailLink('invite', 'short')).toBeNull();
    expect(emailLink('invite', `${token};x=1`)).toBeNull();
    expect(emailLink(null, null)).toBeNull();
    expect(unpackLink(undefined)).toBeNull();
    expect(unpackLink('invite')).toBeNull();
  });

  it('checks a password before the link is spent', () => {
    expect(passwordProblem('short', 'short')).toContain('at least 10');
    expect(passwordProblem('long enough 1', 'long enough 2')).toContain('match');
    expect(passwordProblem('long enough 1', 'long enough 1')).toBeNull();
  });
});
