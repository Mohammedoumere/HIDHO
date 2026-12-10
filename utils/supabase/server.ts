import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase public environment variables (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured.",
    );
  }

  return { url, key };
}

/**
 * Creates a server-side Supabase client bound to Next.js request cookies.
 * Accepts an optional pre-awaited cookieStore (Supabase snippet style) or resolves cookies() automatically.
 */
export async function createClient(providedCookieStore?: CookieStore) {
  const { url, key } = getSupabasePublicConfig();
  const cookieStore = providedCookieStore ?? (await cookies());

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is ignored.
          // Session refresh is handled by frontend/proxy.ts.
        }
      },
    },
  });
}

export const createSupabaseServerClient = createClient;
