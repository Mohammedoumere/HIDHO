"use client";

import React from "react";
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
} from "lucide-react";
import { AppHeader } from "@/components/dashboard/AppHeader";
import { QuickJoinBar } from "@/components/landing/QuickJoinBar";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";

export default function DashboardPage() {
  const { profile, loading, signOut } = useAuthProfile({
    redirectIfUnauthenticated: true,
  });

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

            {/* Upcoming & Recent Meetings (Stage 5 Wiring) */}
            <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#003B2B]/12 bg-white/85 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#003B2B]">
                    <CalendarClock className="h-4 w-4 text-[#08BFA8]" />
                    Upcoming Meetings
                  </h2>
                  <span className="rounded-full bg-[#08BFA8]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#003B2B]">
                    Stage 5
                  </span>
                </div>
                <p className="mt-4 text-sm text-[#003B2B]/70">
                  No scheduled meetings yet. Meeting creation and scheduling
                  will connect directly to your database in Stage 5.
                </p>
              </div>

              <div className="rounded-2xl border border-[#003B2B]/12 bg-white/85 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#003B2B]">
                    <History className="h-4 w-4 text-[#FFBF32]" />
                    Recent Meeting History
                  </h2>
                  <span className="rounded-full bg-[#FFBF32]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#003B2B]">
                    Stage 5
                  </span>
                </div>
                <p className="mt-4 text-sm text-[#003B2B]/70">
                  Your past meetings and participant summaries will appear here
                  after your first completed session.
                </p>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
