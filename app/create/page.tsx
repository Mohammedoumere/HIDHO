"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Check,
  Copy,
  Loader2,
  PlusCircle,
  Sparkles,
  Video,
} from "lucide-react";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import { createMeetingRequest, type MeetingItem } from "@/lib/meetings";

export default function CreateMeetingPage() {
  const router = useRouter();
  const { profile, accessToken, loading: authLoading, signOut } =
    useAuthProfile({ redirectIfUnauthenticated: true });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<"instant" | "scheduled">("instant");
  const [scheduledAt, setScheduledAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdMeeting, setCreatedMeeting] = useState<MeetingItem | null>(
    null,
  );
  const [copied, setCopied] = useState(false);

  async function handleCreate(
    e?: React.FormEvent<HTMLFormElement>,
    overrideInstantTitle?: string,
  ) {
    e?.preventDefault();
    if (!profile) return;

    setError("");
    const effectiveTitle = (overrideInstantTitle ?? title).trim();
    if (effectiveTitle.length < 2) {
      setError("Please enter a meeting title (at least 2 characters).");
      return;
    }

    if (mode === "scheduled" && !overrideInstantTitle && !scheduledAt) {
      setError("Please select a date and time for your scheduled meeting.");
      return;
    }

    setSubmitting(true);
    try {
      const startImmediately = Boolean(overrideInstantTitle) || mode === "instant";
      const meeting = await createMeetingRequest(
        {
          title: effectiveTitle,
          description: description.trim() || undefined,
          scheduledAt:
            !startImmediately && scheduledAt
              ? new Date(scheduledAt).toISOString()
              : undefined,
          startImmediately,
        },
        accessToken,
        profile.id,
      );

      if (startImmediately) {
        router.push(`/meetings/${meeting.id}`);
        return;
      }

      setCreatedMeeting(meeting);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create meeting.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyLink() {
    if (!createdMeeting) return;
    await navigator.clipboard.writeText(createdMeeting.inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <AppHeader profile={profile} onSignOut={signOut} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        {authLoading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#003B2B]/12 bg-white/80 p-8 text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-[#08BFA8]" />
            Checking authentication...
          </div>
        ) : createdMeeting ? (
          <div className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-sm sm:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#003B2B]">
              <Sparkles className="h-3.5 w-3.5 text-[#08BFA8]" />
              Meeting Scheduled
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-[#003B2B]">
              {createdMeeting.title}
            </h1>
            <p className="mt-1 text-sm text-[#003B2B]/70">
              Share this code or invitation link with participants so they can
              join when the session begins.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl border border-[#003B2B]/12 bg-[#FFF8E9]/70 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#003B2B]/65">
                  Meeting Code
                </span>
                <code className="rounded-lg bg-white px-3 py-1 font-mono font-bold text-[#003B2B]">
                  {createdMeeting.meetingCode}
                </code>
              </div>
              <div className="flex flex-col gap-2 border-t border-[#003B2B]/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="truncate font-mono text-xs text-[#003B2B]/80">
                  {createdMeeting.inviteLink}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#003B2B]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#08BFA8]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy Invite Link"}
                </button>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href={`/meetings/${createdMeeting.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
              >
                <Video className="h-4 w-4 text-[#FFBF32]" />
                Start &amp; Enter Room Now
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center rounded-xl border border-[#003B2B]/20 px-5 py-3 text-sm font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Quick 1-click Instant Meeting */}
            <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#003B2B] p-6 text-[#FFF8E9] shadow-md sm:flex-row sm:items-center">
              <div>
                <h1 className="text-xl font-extrabold sm:text-2xl">
                  Start a HIDHO Meeting
                </h1>
                <p className="mt-1 text-xs text-[#FFF8E9]/75 sm:text-sm">
                  Launch an instant live room right now or schedule one below.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  void handleCreate(
                    undefined,
                    `${profile?.displayName || "HIDHO"}'s Instant Meeting`,
                  )
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFBF32] px-5 py-3 text-sm font-bold text-[#003B2B] transition-colors hover:bg-[#f2b122] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Video className="h-4 w-4" />
                )}
                Start Instant Meeting
              </button>
            </div>

            {/* Custom / Scheduled Meeting Form */}
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-sm sm:p-8"
            >
              <h2 className="text-lg font-bold text-[#003B2B]">
                Configure Meeting Details
              </h2>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="meeting-title"
                    className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
                  >
                    Meeting Title
                  </label>
                  <input
                    id="meeting-title"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Weekly Product Standup"
                    className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="meeting-description"
                    className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
                  >
                    Agenda / Description (Optional)
                  </label>
                  <textarea
                    id="meeting-description"
                    rows={3}
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share topics, links, or class notes..."
                    className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("instant")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
                      mode === "instant"
                        ? "border-[#003B2B] bg-[#003B2B] text-[#FFF8E9]"
                        : "border-[#003B2B]/20 bg-white text-[#003B2B]"
                    }`}
                  >
                    <Video className="h-4 w-4 text-[#FFBF32]" />
                    Start Immediately
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("scheduled")}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
                      mode === "scheduled"
                        ? "border-[#003B2B] bg-[#003B2B] text-[#FFF8E9]"
                        : "border-[#003B2B]/20 bg-white text-[#003B2B]"
                    }`}
                  >
                    <CalendarClock className="h-4 w-4 text-[#08BFA8]" />
                    Schedule for Later
                  </button>
                </div>

                {mode === "scheduled" && (
                  <div>
                    <label
                      htmlFor="meeting-scheduled-at"
                      className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
                    >
                      Date &amp; Time
                    </label>
                    <input
                      id="meeting-scheduled-at"
                      type="datetime-local"
                      required
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 px-3.5 py-2.5 text-sm text-[#003B2B] focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PlusCircle className="h-4 w-4 text-[#FFBF32]" />
                  )}
                  {submitting
                    ? "Creating meeting..."
                    : mode === "instant"
                      ? "Create & Enter Meeting"
                      : "Create Scheduled Meeting"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
