/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    supabase?: import('@supabase/supabase-js').SupabaseClient;
    member: { id: string; email: string; isAdmin: boolean; hasAccess: boolean } | null;
  }
}

interface ImportMetaEnv {
  readonly PUBLIC_MEMBERS_SUPABASE_URL?: string;
  readonly PUBLIC_MEMBERS_SUPABASE_KEY?: string;
  /** Whether this build has the /admin/ pages (src/integrations/dashboard-preview.ts). */
  readonly DASHBOARD_ADMIN?: boolean;
}
