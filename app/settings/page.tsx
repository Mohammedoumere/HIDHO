"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, Settings, Shield } from "lucide-react";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import { createClient } from "@/utils/supabase/client";

export default function SettingsPage() {
  const { profile, loading, signOut } = useAuthProfile({
    redirectIfUnauthenticated: true,
  });

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handlePasswordUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setUpdating(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateErr) {
        setError(updateErr.message);
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Password updated successfully.");
    } catch {
      setError("Failed to update password.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <AppHeader profile={profile} onSignOut={signOut} />

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#003B2B] text-[#08BFA8]">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#003B2B]">
                Account Settings
              </h1>
              <p className="text-xs text-[#003B2B]/70">
                Review your role status and update your security credentials.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-[#003B2B]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#08BFA8]" />
              Loading account settings...
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#003B2B]/10 bg-[#FFF8E9]/70 p-4 text-sm">
                <div className="flex items-center gap-2.5">
                  <Shield className="h-5 w-5 text-[#08BFA8]" />
                  <div>
                    <p className="font-bold text-[#003B2B]">
                      Role: {profile?.appRole === "admin" ? "System Administrator" : "Registered User"}
                    </p>
                    <p className="text-xs text-[#003B2B]/70">
                      Signed in as {profile?.email}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#003B2B]">
                  {profile?.isActive ? "Active" : "Suspended"}
                </span>
              </div>

              <form onSubmit={handlePasswordUpdate} className="space-y-4">
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#003B2B]">
                  <KeyRound className="h-4 w-4 text-[#FFBF32]" />
                  Change Password
                </h2>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {error}
                  </div>
                )}
                {message && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#08BFA8]/40 bg-[#08BFA8]/10 px-3.5 py-2.5 text-xs font-semibold text-[#003B2B]">
                    <CheckCircle2 className="h-4 w-4 text-[#08BFA8]" />
                    {message}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="settings-new-password"
                    className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/70"
                  >
                    New Password
                  </label>
                  <input
                    id="settings-new-password"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-confirm-password"
                    className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/70"
                  >
                    Confirm New Password
                  </label>
                  <input
                    id="settings-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-5 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C] disabled:opacity-60"
                >
                  {updating && <Loader2 className="h-4 w-4 animate-spin" />}
                  {updating ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
