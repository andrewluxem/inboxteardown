// Pure helpers for the set-password page, so they can be tested.
export const MIN_PASSWORD = 10;

/** Holds an emailed link's token between opening the link and sending the form. */
export const LINK_COOKIE = 'member-link';

const TYPES = ['invite', 'recovery'] as const;
export interface EmailLink {
  type: (typeof TYPES)[number];
  tokenHash: string;
}

/** The invite or reset link in these values, or null when either part is missing or malformed. */
export function emailLink(type: string | null | undefined, tokenHash: string | null | undefined): EmailLink | null {
  const known = TYPES.find((t) => t === type);
  return known && tokenHash && /^[\w-]{16,200}$/.test(tokenHash) ? { type: known, tokenHash } : null;
}

export const packLink = (link: EmailLink): string => `${link.type}.${link.tokenHash}`;

export function unpackLink(value: string | undefined): EmailLink | null {
  const dot = value?.indexOf('.') ?? -1;
  return dot < 0 ? null : emailLink(value!.slice(0, dot), value!.slice(dot + 1));
}

/** What is wrong with a new password, or null when it can be sent. */
export function passwordProblem(password: string, again: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (password !== again) return 'The two passwords don’t match.';
  return null;
}
