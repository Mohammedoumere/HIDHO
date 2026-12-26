"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Loader2, Mail } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { formatSupabaseAuthError } from "@/lib/auth";
import { createClient } from "@/utils/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo },
      );

      if (resetError) {
        setError(formatSupabaseAuthError(resetError.message));
        return;
      }

      setSent(true);
    } catch {
      setError("Failed to send reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCardShell
      title="Reset your password"
      subtitle="Enter the email address for your HIDHO account and we will send a recovery link."
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-bold text-[#003B2B] underline decoration-[#FFBF32] decoration-2 underline-offset-4 hover:text-[#08BFA8]"
          >
            Back to Sign In
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="space-y-4 rounded-2xl border border-[#08BFA8]/40 bg-[#08BFA8]/10 p-5 text-sm">
          <div className="flex items-center gap-2 font-bold text-[#003B2B]">
            <CheckCircle2 className="h-5 w-5 text-[#08BFA8]" />
            Reset link sent
          </div>
          <p className="leading-relaxed text-[#003B2B]/80">
            If an account exists for{" "}
            <strong className="font-semibold text-[#003B2B]">{email}</strong>, a
            password reset link is on its way.
          </p>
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
              htmlFor="reset-email"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="reset-email"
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

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-4 py-3 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-colors hover:bg-[#00271C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4 text-[#FFBF32]" />
            )}
            {loading ? "Sending link..." : "Send Reset Link"}
          </button>
        </form>
      )}
    </AuthCardShell>
  );
}
