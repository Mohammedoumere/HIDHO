"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock, Mail, User, UserPlus } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { apiFetch } from "@/lib/api";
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
        setError(signUpError.message);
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
