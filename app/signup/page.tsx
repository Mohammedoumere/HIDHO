"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock, Mail, User, UserPlus } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { apiFetch } from "@/lib/api";
import { formatGoogleOAuthError, formatSupabaseAuthError } from "@/lib/auth";
import { createClient } from "@/utils/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [verificationSent, setVerificationSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleGoogleSignUp() {
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", "/dashboard");

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });

      if (oauthError) {
        setError(formatGoogleOAuthError(oauthError.message));
        setLoading(false);
      }
    } catch {
      setError("Unexpected error while creating your account with Google.");
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError("Display name must be at least 2 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            display_name: trimmedName,
          },
        },
      });

      if (signUpError) {
        setError(formatSupabaseAuthError(signUpError.message));
        return;
      }

      if (data.session?.access_token) {
        await apiFetch("/auth/sync-profile", {
          method: "POST",
          accessToken: data.session.access_token,
        }).catch(() => null);
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setVerificationSent(true);
    } catch {
      setError("Unexpected error while creating your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCardShell
      title="Create your HIDHO account"
      subtitle="Start hosting secure group video meetings and collaborating across the world."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-[#003B2B] underline decoration-[#FFBF32] decoration-2 underline-offset-4 hover:text-[#08BFA8]"
          >
            Sign in
          </Link>
        </>
      }
    >
      {verificationSent ? (
        <div className="space-y-4 rounded-2xl border border-[#08BFA8]/40 bg-[#08BFA8]/10 p-5 text-sm">
          <div className="flex items-center gap-2 font-bold text-[#003B2B]">
            <CheckCircle2 className="h-5 w-5 text-[#08BFA8]" />
            Verify your email address
          </div>
          <p className="leading-relaxed text-[#003B2B]/80">
            We sent a verification link to{" "}
            <strong className="font-semibold text-[#003B2B]">{email}</strong>.
            Open the link in your inbox to activate your account and sign in.
          </p>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
          >
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleSignUp()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#003B2B]/20 bg-white px-4 py-3 text-sm font-semibold text-[#003B2B] shadow-sm transition-colors hover:bg-[#FFF8E9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.27-2.09 3.57-5.17 3.57-8.85Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.96-1.08 7.95-2.92l-3.87-3c-1.08.72-2.46 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.25 14.26a7.2 7.2 0 0 1 0-4.52V6.65H1.25a12 12 0 0 0 0 10.7l4-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.77c1.77 0 3.36.61 4.61 1.81l3.45-3.45C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.65l4 3.09C6.2 6.89 8.86 4.77 12 4.77Z"
                />
              </svg>
            )}
            {loading ? "Connecting to Google..." : "Sign up with Google"}
          </button>

          <div className="my-4 flex items-center gap-3 text-xs text-[#003B2B]/50">
            <span className="h-px flex-1 bg-[#003B2B]/15" />
            or sign up with email
            <span className="h-px flex-1 bg-[#003B2B]/15" />
          </div>

          <div>
            <label
              htmlFor="signup-name"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Full Name / Display Name
            </label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="signup-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Abebe Bikila"
                className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-2.5 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-2.5 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="signup-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-2.5 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Confirm Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="signup-confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-2.5 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-4 py-3 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-colors hover:bg-[#00271C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4 text-[#FFBF32]" />
            )}
            {loading ? "Creating account..." : "Get Started"}
          </button>
        </form>
      )}
    </AuthCardShell>
  );
}
