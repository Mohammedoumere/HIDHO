export function formatGoogleOAuthError(message: string): string {
  if (/unsupported provider|provider is not enabled/i.test(message)) {
    return "Google sign-in is disabled for this Supabase project. Enable Google under Authentication > Providers in the Supabase dashboard, then configure the Google OAuth client ID and secret.";
  }

  return message;
}
