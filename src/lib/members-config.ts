// The members project's address. Kept apart from members.ts so astro.config.mjs
// can read it without loading the Supabase client.
export interface MembersConfig {
  url: string;
  key: string;
}

/** The members project's URL and publishable key, or null when either is unset. */
export function membersConfig(env: Record<string, string | undefined>): MembersConfig | null {
  const url = env.PUBLIC_MEMBERS_SUPABASE_URL?.trim();
  const key = env.PUBLIC_MEMBERS_SUPABASE_KEY?.trim();
  return url && key ? { url, key } : null;
}
