"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { AuthCardShell } from "@/components/auth/AuthCardShell";
import { createClient } from "@/utils/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setUpdated(true);
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1200);
    } catch {
      setError("Unable to update password. Please reopen the reset link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCardShell
      title="Set a new password"
      subtitle="Choose a strong password to finish recovering your HIDHO account."
      footer={
        <Link
          href="/login"
          className="font-bold text-[#003B2B] underline decoration-[#FFBF32] decoration-2 underline-offset-4 hover:text-[#08BFA8]"
        >
          Back to Sign In
        </Link>
      }
    >
      {updated ? (
        <div className="space-y-3 rounded-2xl border border-[#08BFA8]/40 bg-[#08BFA8]/10 p-5 text-sm">
          <div className="flex items-center gap-2 font-bold text-[#003B2B]">
            <CheckCircle2 className="h-5 w-5 text-[#08BFA8]" />
            Password updated
          </div>
          <p className="text-[#003B2B]/80">
            Redirecting you to your HIDHO dashboard...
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
              htmlFor="new-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              New Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="new-password"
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
              htmlFor="confirm-new-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
            >
              Confirm New Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
              <input
                id="confirm-new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-2.5 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-4 py-3 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-colors hover:bg-[#00271C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? "Updating password..." : "Update Password"}
          </button>
        </form>
      )}
    </AuthCardShell>
  );
}
