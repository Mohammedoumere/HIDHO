import { createBrowserClient } from "@supabase/ssr";

/**
 * Creates a browser-side Supabase client using public environment variables.
 * Never expose SUPABASE_SERVICE_ROLE_KEY in frontend code.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase public environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are not configured.",
    );
  }

  return createBrowserClient(url, anonKey);
}
