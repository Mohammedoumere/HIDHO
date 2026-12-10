"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, LogIn, Mail, Lock } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { apiFetch } from "@/lib/api";
import { createClient } from "@/utils/supabase/client";

function sanitizeRedirect(target: string | null): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/dashboard";
  }
  return target;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = sanitizeRedirect(searchParams.get("redirect"));
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    callbackError === "auth_callback_failed"
      ? "Email verification or reset link could not be verified. Please try again."
      : "",
  );
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (data.session?.access_token) {
        // Best-effort profile sync with NestJS backend
        await apiFetch("/auth/sync-profile", {
          method: "POST",
          accessToken: data.session.access_token,
        }).catch(() => null);
      }

      router.push(redirectPath);
      router.refresh();
    } catch {
      setError("Unexpected error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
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
          htmlFor="login-email"
          className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
        >
          Email Address
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
          <input
            id="login-email"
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
        <div className="flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#003B2B] underline decoration-[#08BFA8] underline-offset-4 hover:text-[#08BFA8]"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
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
          <LogIn className="h-4 w-4 text-[#FFBF32]" />
        )}
        {loading ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthCardShell
      title="Welcome back to HIDHO"
      subtitle="Sign in to host meetings, manage your profile, and connect with your teams."
      footer={
        <>
          New to HIDHO?{" "}
          <Link
            href="/signup"
            className="font-bold text-[#003B2B] underline decoration-[#FFBF32] decoration-2 underline-offset-4 hover:text-[#08BFA8]"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="py-6 text-sm text-[#003B2B]/60">Loading form...</div>}>
        <LoginForm />
      </Suspense>
    </AuthCardShell>
  );
}
