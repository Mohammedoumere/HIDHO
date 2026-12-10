"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  KeyRound,
  Loader2,
  LogIn,
  Video,
  CalendarClock,
} from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import {
  joinMeetingRequest,
  listMyMeetingsRequest,
  type MeetingItem,
} from "@/lib/meetings";

function JoinMeetingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";

  const { profile, accessToken, loading: authLoading, signOut } =
    useAuthProfile();

  const [codeOrLink, setCodeOrLink] = useState(initialCode);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [activeMeetings, setActiveMeetings] = useState<MeetingItem[]>([]);

  useEffect(() => {
    if (initialCode) {
      setCodeOrLink(initialCode);
    }
  }, [initialCode]);

  useEffect(() => {
    if (!profile) return;
    listMyMeetingsRequest(accessToken, profile.id)
      .then((buckets) => {
        setActiveMeetings([...buckets.live, ...buckets.upcoming]);
      })
      .catch(() => null);
  }, [accessToken, profile]);

  async function handleJoin(targetCode: string) {
    if (!profile) {
      const nextUrl = `/join${targetCode ? `?code=${encodeURIComponent(targetCode)}` : ""}`;
      router.push(`/login?redirect=${encodeURIComponent(nextUrl)}`);
      return;
    }

    const cleaned = targetCode.trim();
    if (!cleaned) {
      setError("Enter a meeting code, room ID, or invitation link.");
      return;
    }

    setError("");
    setJoining(true);
    try {
      const joined = await joinMeetingRequest(cleaned, accessToken, profile.id);
      router.push(`/meetings/${joined.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not join that meeting.",
      );
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      {profile ? (
        <AppHeader profile={profile} onSignOut={signOut} />
      ) : (
        <Navbar />
      )}

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-sm sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#003B2B]">
            <Video className="h-3.5 w-3.5 text-[#08BFA8]" />
            Join Meeting
          </span>

          <h1 className="mt-4 text-2xl font-extrabold text-[#003B2B] sm:text-3xl">
            Enter a HIDHO Meeting Room
          </h1>
          <p className="mt-1.5 text-sm text-[#003B2B]/75">
            Paste a meeting invitation link or enter the meeting code to join.
          </p>

          {authLoading ? (
            <div className="mt-6 flex items-center gap-2 text-sm text-[#003B2B]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#08BFA8]" />
              Checking session...
            </div>
          ) : !profile ? (
            <div className="mt-6 space-y-4 rounded-2xl border border-[#FFBF32]/50 bg-[#FFBF32]/15 p-5">
              <p className="text-sm font-semibold text-[#003B2B]">
                Sign in to join this meeting as an authenticated participant.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/login?redirect=${encodeURIComponent(
                    `/join${codeOrLink ? `?code=${encodeURIComponent(codeOrLink)}` : ""}`,
                  )}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
                >
                  <LogIn className="h-4 w-4 text-[#FFBF32]" />
                  Sign In to Join
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center rounded-xl border border-[#003B2B]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#003B2B]"
                >
                  Create Account
                </Link>
              </div>
            </div>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleJoin(codeOrLink);
                }}
                className="mt-6 space-y-4"
              >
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
                    htmlFor="join-meeting-input"
                    className="block text-xs font-bold uppercase tracking-wider text-[#003B2B]/75"
                  >
                    Meeting Code or Invitation Link
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/45" />
                    <input
                      id="join-meeting-input"
                      type="text"
                      required
                      value={codeOrLink}
                      onChange={(e) => {
                        setCodeOrLink(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="hidho-a1b2-c3d4 or https://.../join?code=..."
                      className="w-full rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9]/50 py-3 pl-10 pr-4 font-mono text-sm text-[#003B2B] placeholder:font-sans placeholder:text-[#003B2B]/40 focus:border-[#08BFA8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/25"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={joining}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C] disabled:opacity-60"
                >
                  {joining ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-[#FFBF32]" />
                  )}
                  {joining ? "Joining meeting..." : "Join Meeting"}
                </button>
              </form>

              {activeMeetings.length > 0 && (
                <div className="mt-8 border-t border-[#003B2B]/10 pt-6">
                  <h2 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#003B2B]/70">
                    <CalendarClock className="h-4 w-4 text-[#08BFA8]" />
                    Your Active &amp; Upcoming Meetings
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {activeMeetings.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#003B2B]/12 bg-[#FFF8E9]/60 p-3.5"
                      >
                        <div>
                          <p className="text-sm font-bold text-[#003B2B]">
                            {m.title}
                          </p>
                          <p className="font-mono text-xs text-[#003B2B]/65">
                            {m.meetingCode} • {m.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={joining}
                          onClick={() => void handleJoin(m.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFBF32] px-3.5 py-2 text-xs font-bold text-[#003B2B] hover:bg-[#f2b122]"
                        >
                          Join
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function JoinMeetingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFF8E9] text-sm text-[#003B2B]">
          Loading meeting join page...
        </div>
      }
    >
      <JoinMeetingContent />
    </Suspense>
  );
}
