"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Save, Upload, User } from "lucide-react";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { apiFetch } from "@/lib/api";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import { createClient } from "@/utils/supabase/client";

export default function ProfilePage() {
  const { profile, accessToken, loading, refreshProfile, signOut } =
    useAuthProfile({ redirectIfUnauthenticated: true });

  const [draftDisplayName, setDraftDisplayName] = useState<string | null>(null);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const displayName = draftDisplayName ?? profile?.displayName ?? "";
  const avatarUrl = draftAvatarUrl ?? profile?.avatarUrl ?? "";

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setError("Display name must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        displayName: trimmedName,
        ...(avatarUrl.trim() ? { avatarUrl: avatarUrl.trim() } : {}),
      };

      if (accessToken) {
        try {
          await apiFetch("/users/profile", {
            method: "PATCH",
            accessToken,
            body: JSON.stringify(payload),
          });
          await refreshProfile();
          setMessage("Profile saved successfully.");
          return;
        } catch {
          // Fallback to direct Supabase update if backend API is unavailable
        }
      }

      if (!profile) {
        throw new Error("Profile is not loaded.");
      }

      const supabase = createClient();
      const { error: updateErr } = await supabase
        .from("profiles")
        .update({
          display_name: trimmedName,
          avatar_url: avatarUrl.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      await refreshProfile();
      setMessage("Profile saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setError("");
    setMessage("");

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Avatar must be a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Avatar must be 2 MB or smaller.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "png";
      const filePath = `${profile.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      setDraftAvatarUrl(publicUrlData.publicUrl);
      setMessage("Avatar uploaded! Click Save Profile to apply.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Avatar upload failed. Ensure the 'avatars' bucket is configured.",
      );
    } finally {
      setUploadingAvatar(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <AppHeader profile={profile} onSignOut={signOut} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#003B2B] text-[#FFBF32]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#003B2B]">
                Your Profile
              </h1>
              <p className="text-xs text-[#003B2B]/70">
                Manage how other participants see you in HIDHO meetings.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="mt-8 flex items-center gap-2 text-sm text-[#003B2B]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#08BFA8]" />
              Loading profile...
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-6 space-y-5">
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

              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#003B2B]/10 bg-[#FFF8E9]/60 p-4">
                <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-[#003B2B] text-lg font-extrabold text-[#FFBF32]">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt="Profile avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (displayName || profile?.email || "H")
                      .slice(0, 2)
                      .toUpperCase()
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-sm font-bold text-[#003B2B]">
                    Profile Photo
                  </p>
                  <p className="text-xs text-[#003B2B]/65">
                    JPEG, PNG, or WebP up to 2 MB.
                  </p>
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#003B2B]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#003B2B] hover:bg-[#FFF8E9]">
                    {uploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-[#08BFA8]" />
                    )}
                    {uploadingAvatar ? "Uploading..." : "Upload Avatar"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/70"
                >
                  Account Email
                </label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={profile?.email ?? ""}
                  className="mt-1.5 w-full rounded-xl border border-[#003B2B]/15 bg-[#003B2B]/5 px-3.5 py-2.5 text-sm text-[#003B2B]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/70"
                >
                  Display Name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDraftDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-avatar-url"
                  className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/70"
                >
                  Avatar URL (Optional)
                </label>
                <input
                  id="profile-avatar-url"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setDraftAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 text-[#FFBF32]" />
                )}
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
