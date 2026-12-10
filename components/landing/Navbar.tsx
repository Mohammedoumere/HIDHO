"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Video,
  LogIn,
  ArrowRight,
  LayoutDashboard,
} from "lucide-react";
import { HidhoLogo } from "../brand/HidhoLogo";
import { createClient } from "@/utils/supabase/client";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#security", label: "Security" },
  { href: "#use-cases", label: "Who It's For" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        setIsSignedIn(Boolean(data.user));
      })
      .catch(() => setIsSignedIn(false));
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-[#003B2B]/10 bg-[#FFF8E9]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#08BFA8] rounded-lg"
          aria-label="HIDHO Home"
        >
          <HidhoLogo variant="dark" size="md" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-[#003B2B]/80 transition-colors hover:text-[#003B2B]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/join"
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-[#003B2B] transition-colors hover:bg-[#003B2B]/5"
          >
            <Video className="h-4 w-4 text-[#08BFA8]" />
            Join Meeting
          </Link>

          {isSignedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#003B2B] px-4 py-2 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-all hover:bg-[#00271C]"
            >
              <LayoutDashboard className="h-4 w-4 text-[#FFBF32]" />
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#003B2B]/20 bg-white/70 px-4 py-2 text-sm font-semibold text-[#003B2B] transition-all hover:border-[#003B2B]/40 hover:bg-white"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#003B2B] px-4 py-2 text-sm font-semibold text-[#FFF8E9] shadow-sm transition-all hover:bg-[#00271C]"
              >
                Get Started
                <ArrowRight className="h-4 w-4 text-[#FFBF32]" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-[#003B2B]/15 bg-white/70 p-2 text-[#003B2B] md:hidden"
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#003B2B]/10 bg-[#FFF8E9] px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-[#003B2B] hover:bg-[#003B2B]/5"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-[#003B2B]/10 pt-4">
            <Link
              href="/join"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#003B2B]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#003B2B]"
            >
              <Video className="h-4 w-4 text-[#08BFA8]" />
              Join Meeting
            </Link>
            {isSignedIn ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#FFBF32]" />
                Dashboard
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl border border-[#003B2B]/20 bg-white/80 px-4 py-2.5 text-sm font-semibold text-[#003B2B]"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9]"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
