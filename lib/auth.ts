export function formatSupabaseAuthError(message: string): string {
  if (/networkerror|failed to fetch|load failed/i.test(message)) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "your Supabase URL";
    return `Cannot reach Supabase (${url}). Check your internet connection and verify your Supabase project is active and its URL is correct in frontend/.env.local.`;
  }

  return message;
}

export function formatGoogleOAuthError(message: string): string {
  if (/unsupported provider|provider is not enabled/i.test(message)) {
    return "Google sign-in is disabled for this Supabase project. Enable Google under Authentication > Providers in the Supabase dashboard, then configure the Google OAuth client ID and secret.";
  }

  return formatSupabaseAuthError(message);
}
