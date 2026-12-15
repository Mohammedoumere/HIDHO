"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Video,
  CalendarClock,
  History,
  User,
  Settings,
  Shield,
  Loader2,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { QuickJoinBar } from "@/components/landing/QuickJoinBar";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import {
  listMyMeetingsRequest,
  type MeetingBuckets,
  type MeetingItem,
} from "@/lib/meetings";

function MeetingListCard({
  item,
  copiedId,
  onCopy,
}: {
  item: MeetingItem;
  copiedId: string | null;
  onCopy: (item: MeetingItem) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#003B2B]/12 bg-[#FFF8E9]/65 p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-bold text-[#003B2B]">
            {item.title}
          </p>
          <span className="rounded-full bg-[#08BFA8]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#003B2B]">
            {item.status}
          </span>
        </div>
        <p className="mt-1 font-mono text-xs text-[#003B2B]/65">
          {item.meetingCode}
          {item.scheduledAt
            ? ` • ${new Date(item.scheduledAt).toLocaleString()}`
            : ""}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onCopy(item)}
          className="inline-flex items-center gap-1 rounded-xl border border-[#003B2B]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
        >
          {copiedId === item.id ? (
            <Check className="h-3.5 w-3.5 text-[#08BFA8]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copiedId === item.id ? "Copied" : "Invite"}
        </button>

        {item.status !== "ended" && item.status !== "cancelled" && (
          <Link
            href={`/meetings/${item.id}`}
            className="inline-flex items-center gap-1 rounded-xl bg-[#003B2B] px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
          >
            Enter
            <ArrowRight className="h-3.5 w-3.5 text-[#FFBF32]" />
          </Link>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { profile, accessToken, loading, signOut } = useAuthProfile({
    redirectIfUnauthenticated: true,
  });

  const [buckets, setBuckets] = useState<MeetingBuckets>({
    live: [],
    upcoming: [],
    recent: [],
  });
  const [meetingsLoaded, setMeetingsLoaded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    listMyMeetingsRequest(accessToken, profile.id)
      .then((data) => {
        if (active) setBuckets(data);
      })
      .catch(() => null)
      .finally(() => {
        if (active) setMeetingsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [accessToken, profile]);
  const loadingMeetings = Boolean(profile) && !meetingsLoaded;

  async function handleCopyInvite(item: MeetingItem) {
    await navigator.clipboard.writeText(item.inviteLink);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <AppHeader profile={profile} onSignOut={signOut} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#003B2B]/10 bg-white/75 p-8 text-sm font-medium text-[#003B2B]/70">
            <Loader2 className="h-4 w-4 animate-spin text-[#08BFA8]" />
            Loading your HIDHO workspace...
          </div>
        ) : (
          <div className="space-y-8">
            {/* Welcome Banner */}
            <section className="flex flex-col justify-between gap-6 rounded-3xl bg-[#003B2B] p-6 text-[#FFF8E9] shadow-lg sm:p-8 lg:flex-row lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/20 px-3 py-1 text-xs font-bold text-[#08BFA8]">
                  <Shield className="h-3.5 w-3.5" />
                  Authenticated Session
                </span>
                <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Welcome, {profile?.displayName || profile?.email || "Friend"}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-[#FFF8E9]/75">
                  Start an instant meeting, join a room with an invitation code,
                  or manage your HIDHO account settings.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF32] px-5 py-3 text-sm font-bold text-[#003B2B] transition-colors hover:bg-[#f2b122]"
                >
                  <PlusCircle className="h-4 w-4" />
                  Create Meeting
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-[#FFF8E9] transition-colors hover:bg-white/20"
                >
                  <Video className="h-4 w-4 text-[#08BFA8]" />
                  Join Meeting
                </Link>
              </div>
            </section>

            {/* Quick Join + Account Cards */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#003B2B]/12 bg-white/85 p-6 lg:col-span-7">
                <h2 className="text-base font-bold text-[#003B2B]">
                  Quick Join with Meeting Code
                </h2>
                <p className="mt-1 text-xs text-[#003B2B]/70">
                  Paste an invite link or enter a meeting code to join.
                </p>
                <div className="mt-4">
                  <QuickJoinBar />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
                <Link
                  href="/profile"
                  className="flex flex-col justify-between rounded-2xl border border-[#003B2B]/12 bg-white/85 p-5 transition-colors hover:border-[#08BFA8]"
                >
                  <User className="h-6 w-6 text-[#08BFA8]" />
                  <div className="mt-4">
                    <h3 className="text-sm font-bold text-[#003B2B]">
                      Manage Profile
                    </h3>
                    <p className="mt-1 text-xs text-[#003B2B]/70">
                      Update display name and avatar photo.
                    </p>
                  </div>
                </Link>

                <Link
                  href="/settings"
                  className="flex flex-col justify-between rounded-2xl border border-[#003B2B]/12 bg-white/85 p-5 transition-colors hover:border-[#08BFA8]"
                >
                  <Settings className="h-6 w-6 text-[#FFBF32]" />
                  <div className="mt-4">
                    <h3 className="text-sm font-bold text-[#003B2B]">
                      Account Settings
                    </h3>
                    <p className="mt-1 text-xs text-[#003B2B]/70">
                      Security preferences and password management.
                    </p>
                  </div>
                </Link>
              </div>
            </section>

            {/* Live & Upcoming + Recent History */}
            <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#003B2B]/12 bg-white/85 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#003B2B]">
                    <CalendarClock className="h-4 w-4 text-[#08BFA8]" />
                    Live &amp; Upcoming Meetings
                  </h2>
                  <span className="rounded-full bg-[#08BFA8]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#003B2B]">
                    {buckets.live.length + buckets.upcoming.length}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {loadingMeetings ? (
                    <p className="text-xs text-[#003B2B]/60">
                      Loading meetings...
                    </p>
                  ) : buckets.live.length + buckets.upcoming.length === 0 ? (
                    <p className="text-sm text-[#003B2B]/70">
                      No active or scheduled meetings yet. Click{" "}
                      <Link
                        href="/create"
                        className="font-bold underline decoration-[#08BFA8]"
                      >
                        Create Meeting
                      </Link>{" "}
                      to start one.
                    </p>
                  ) : (
                    [...buckets.live, ...buckets.upcoming].map((item) => (
                      <MeetingListCard
                        key={item.id}
                        item={item}
                        copiedId={copiedId}
                        onCopy={(m) => void handleCopyInvite(m)}
                      />
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#003B2B]/12 bg-white/85 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#003B2B]">
                    <History className="h-4 w-4 text-[#FFBF32]" />
                    Recent Meeting History
                  </h2>
                  <span className="rounded-full bg-[#FFBF32]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#003B2B]">
                    {buckets.recent.length}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {loadingMeetings ? (
                    <p className="text-xs text-[#003B2B]/60">
                      Loading meeting history...
                    </p>
                  ) : buckets.recent.length === 0 ? (
                    <p className="text-sm text-[#003B2B]/70">
                      Your completed meetings will appear here once a session
                      ends.
                    </p>
                  ) : (
                    buckets.recent.map((item) => (
                      <MeetingListCard
                        key={item.id}
                        item={item}
                        copiedId={copiedId}
                        onCopy={(m) => void handleCopyInvite(m)}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
