import React from "react";
import Link from "next/link";
import {
  Video,
  MessageSquare,
  MonitorUp,
  SlidersHorizontal,
  CalendarClock,
  Smartphone,
  ShieldCheck,
  Lock,
  KeyRound,
  UserCheck,
  GraduationCap,
  Building2,
  Users,
  HeartHandshake,
  PlusCircle,
  LogIn,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { HeroRoomPreview } from "@/components/landing/HeroRoomPreview";
import { QuickJoinBar } from "@/components/landing/QuickJoinBar";
import { Footer } from "@/components/landing/Footer";

const FEATURES = [
  {
    icon: Video,
    title: "SFU Group Video & Audio",
    description:
      "Crystal-clear WebRTC rooms powered by LiveKit SFU with active speaker detection, adaptive layouts, and microphone/camera device selection.",
    badge: "LiveKit SFU",
  },
  {
    icon: MessageSquare,
    title: "Live Meeting Chat",
    description:
      "Exchange real-time text messages with sender names and timestamps, synchronized per room via Supabase Realtime and strictly isolated.",
    badge: "Realtime",
  },
  {
    icon: MonitorUp,
    title: "Effortless Screen Sharing",
    description:
      "Present your entire screen, a specific application window, or a browser tab with clean stage switching for every participant.",
    badge: "HD Share",
  },
  {
    icon: SlidersHorizontal,
    title: "Comprehensive Host Controls",
    description:
      "Hosts can mute or remove participants, lock meetings against new arrivals, control access, and end sessions for everyone.",
    badge: "Host Guard",
  },
  {
    icon: CalendarClock,
    title: "Meeting Dashboard & History",
    description:
      "Create instant rooms, generate shareable invite links and codes, track upcoming sessions, and review your meeting history.",
    badge: "Organized",
  },
  {
    icon: Smartphone,
    title: "Desktop, Tablet & Mobile",
    description:
      "Responsive controls and adaptive participant grids crafted for Windows, macOS, Linux, Android, and iOS modern browsers.",
    badge: "Responsive",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create or Schedule a Meeting",
    description:
      "Sign in to your HIDHO account to launch an instant room or schedule a future session with a unique meeting code and invite link.",
  },
  {
    step: "02",
    title: "Invite & Verify Access",
    description:
      "Share the link or code. Participants authenticate cleanly and receive server-validated LiveKit access tokens before entering.",
  },
  {
    step: "03",
    title: "Collaborate in Real Time",
    description:
      "Communicate through multi-party video and audio, share screens, chat in real time, and manage the room with host controls.",
  },
];

const SECURITY_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Server-Issued Meeting Tokens",
    description:
      "LiveKit API keys never touch the browser. Every room access token is signed server-side by NestJS only after verifying participant permissions.",
  },
  {
    icon: Lock,
    title: "Supabase Auth & Row Level Security",
    description:
      "Identity is managed with secure password hashing, email verification, and database-enforced RLS policies across every table.",
  },
  {
    icon: KeyRound,
    title: "Encrypted Transport & Strict Validation",
    description:
      "All API calls run over HTTPS with Helmet security headers, CORS restrictions, rate limiting, and server-side DTO input validation.",
  },
  {
    icon: UserCheck,
    title: "Role-Based Host & Admin Privileges",
    description:
      "Host moderation actions and platform administration endpoints are protected by server-side authorization guards.",
  },
];

const TARGET_USERS = [
  {
    icon: GraduationCap,
    title: "Students & Teachers",
    detail:
      "Interactive virtual classrooms, office hours, and study groups with screen sharing and chat.",
  },
  {
    icon: Building2,
    title: "Universities & Organizations",
    detail:
      "Reliable seminars, department briefings, and cross-campus collaboration.",
  },
  {
    icon: Users,
    title: "Remote Teams & Businesses",
    detail:
      "Daily standups, client reviews, and sprint demos with crisp audio and host moderation.",
  },
  {
    icon: HeartHandshake,
    title: "Families & Communities",
    detail:
      "Simple link-based gatherings across borders on desktop or mobile browsers.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#003B2B]/10">
          {/* Subtle architectural background accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#08BFA8]/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-0 h-80 w-80 rounded-full bg-[#FFBF32]/15 blur-3xl"
          />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#003B2B]/15 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-[#003B2B] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#08BFA8]" />
                <span>Connecting People. Across the World.</span>
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#003B2B] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Connect. Communicate.{" "}
                <span className="relative inline-block text-[#003B2B]">
                  Collaborate.
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-0 -z-10 h-3 w-full rounded bg-[#FFBF32]/65"
                  />
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#003B2B]/80 sm:text-lg">
                HIDHO brings classrooms, remote teams, organizations, and
                families together in secure, high-clarity online meetings with
                group video, real-time chat, screen sharing, and host controls.
              </p>

              {/* Primary CTAs */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3.5 text-sm font-semibold text-[#FFF8E9] shadow-md shadow-[#003B2B]/15 transition-all hover:bg-[#00271C]"
                >
                  <PlusCircle className="h-4 w-4 text-[#FFBF32]" />
                  Create Meeting
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF32] px-5 py-3.5 text-sm font-bold text-[#003B2B] shadow-sm transition-all hover:bg-[#f2b122]"
                >
                  <Video className="h-4 w-4" />
                  Join Meeting
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#003B2B]/20 bg-white/75 px-4 py-3.5 text-sm font-semibold text-[#003B2B] transition-colors hover:bg-white"
                >
                  <LogIn className="h-4 w-4 text-[#08BFA8]" />
                  Sign In
                </Link>
              </div>

              {/* Quick Join by Code */}
              <div className="mt-6">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#003B2B]/60">
                  Have a meeting code or invite link?
                </p>
                <QuickJoinBar />
              </div>

              {/* Trust Highlights */}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#003B2B]/75">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#08BFA8]" />
                  No downloads required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#08BFA8]" />
                  SFU group WebRTC architecture
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#08BFA8]" />
                  Desktop &amp; mobile browsers
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroRoomPreview />
            </div>
          </div>
        </section>

        {/* Brand Meaning & Target Users Strip */}
        <section
          id="use-cases"
          className="border-b border-[#003B2B]/10 bg-[#F6EEDB]/60 py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#08BFA8]">
                  Built For Everyone Who Connects
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#003B2B] sm:text-3xl">
                  Rooted in connection, designed for reliability
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#003B2B]/75">
                <strong className="font-semibold text-[#003B2B]">HIDHO</strong>{" "}
                is inspired by the Afaan Oromoo concept of connecting and
                binding people together—making meaningful collaboration
                accessible anywhere.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TARGET_USERS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#003B2B]/10 bg-[#FFF8E9] p-5 transition-shadow hover:shadow-md"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#003B2B] text-[#FFBF32]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[#003B2B]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#003B2B]/75">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 sm:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#003B2B]">
                Core Capabilities
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#003B2B] sm:text-4xl">
                Everything a modern meeting room needs
              </h2>
              <p className="mt-3 text-base text-[#003B2B]/75">
                Engineered with dedicated audio/video infrastructure, real-time
                messaging, and host controls without visual clutter.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="flex flex-col justify-between rounded-2xl border border-[#003B2B]/12 bg-white/80 p-6 transition-all hover:-translate-y-0.5 hover:border-[#08BFA8]/50 hover:shadow-lg hover:shadow-[#003B2B]/5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#003B2B] text-[#08BFA8]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-[#FFBF32]/25 px-2.5 py-1 text-[11px] font-bold text-[#003B2B]">
                          {feature.badge}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-[#003B2B]">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#003B2B]/75">
                        {feature.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="border-y border-[#003B2B]/10 bg-white/60 py-16 sm:py-22"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#08BFA8]">
                How It Works
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#003B2B] sm:text-4xl">
                From invite link to live collaboration in seconds
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {HOW_IT_WORKS.map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-[#003B2B]/12 bg-[#FFF8E9] p-6"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFBF32] font-mono text-sm font-extrabold text-[#003B2B]">
                    {item.step}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-[#003B2B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#003B2B]/75">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security and Privacy Section */}
        <section id="security" className="bg-[#003B2B] py-16 text-[#FFF8E9] sm:py-22">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#08BFA8]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Security &amp; Privacy
                </span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#FFF8E9] sm:text-4xl">
                  Built with least-privilege access from the ground up
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#FFF8E9]/80 sm:text-base">
                  Private API keys and database credentials remain strictly on
                  the NestJS backend. Every meeting join, chat stream, and host
                  action is authenticated and authorized before media or data is
                  exchanged.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FFBF32] px-5 py-3 text-sm font-bold text-[#003B2B] transition-colors hover:bg-[#f2b122]"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/create"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold text-[#FFF8E9] transition-colors hover:bg-white/10"
                  >
                    Host a Meeting
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {SECURITY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-2xl border border-white/12 bg-[#00271C] p-5"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#08BFA8]/15 text-[#08BFA8]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-bold text-[#FFF8E9]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#FFF8E9]/75">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#003B2B]/15 bg-[#F6EEDB] p-8 sm:flex-row sm:items-center sm:p-10">
              <div>
                <h2 className="text-2xl font-extrabold text-[#003B2B] sm:text-3xl">
                  Ready to bring people together?
                </h2>
                <p className="mt-2 max-w-xl text-sm text-[#003B2B]/75 sm:text-base">
                  Start a secure HIDHO meeting or sign up to organize upcoming
                  sessions for your team, classroom, or community.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#003B2B] px-5 py-3 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 text-[#FFBF32]" />
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#003B2B]/25 bg-white px-5 py-3 text-sm font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
                >
                  Join Meeting
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
