// Saved watchlists in the members project, read and written with the signed-in
// member's own session. The database decides whose rows these are and holds
// the 5-brand cap (supabase-members/migrations/20261226020000_watchlists.sql).
import type { SupabaseClient } from '@supabase/supabase-js';

/** A member's saved brand slugs, in the order they were added. */
export async function loadWatchlist(supabase: SupabaseClient, userId: string): Promise<string[]> {
  // The filter matters for admins, who can read every member's rows.
  const { data, error } = await supabase.from('watchlist_brands').select('brand_slug').eq('user_id', userId).order('added_at').order('brand_slug');
  if (error) throw new Error(`watchlist_brands: ${error.message}`);
  return (data ?? []).map((r) => r.brand_slug as string);
}

/** Adds a brand. The caller checks that the slug is a tracked brand. */
export async function addBrand(supabase: SupabaseClient, slug: string): Promise<'added' | 'full'> {
  const { error } = await supabase.from('watchlist_brands').insert({ brand_slug: slug });
  // 23505: already on the list, for example a double click.
  if (!error || error.code === '23505') return 'added';
  if (error.message === 'watchlist_full') return 'full';
  throw new Error(`watchlist_brands insert: ${error.message}`);
}

export async function removeBrand(supabase: SupabaseClient, userId: string, slug: string): Promise<void> {
  const { error } = await supabase.from('watchlist_brands').delete().eq('user_id', userId).eq('brand_slug', slug);
  if (error) throw new Error(`watchlist_brands delete: ${error.message}`);
}

/** How many members watch each brand, most watched first. Admins only: anyone else sees just their own rows. */
export async function loadWatchCounts(supabase: SupabaseClient): Promise<{ slug: string; count: number }[]> {
  const { data, error } = await supabase.from('watchlist_brands').select('brand_slug');
  if (error) throw new Error(`watchlist_brands: ${error.message}`);
  return countBySlug((data ?? []).map((r) => r.brand_slug as string));
}

export function countBySlug(slugs: string[]): { slug: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of slugs) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts.entries()].map(([slug, count]) => ({ slug, count })).sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}
