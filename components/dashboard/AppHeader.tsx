"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  Video,
  User,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";
import type { HidhoUserProfile } from "@/lib/hooks/useAuthProfile";

interface AppHeaderProps {
  profile: HidhoUserProfile | null;
  onSignOut: () => Promise<void>;
}

const APP_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/create", label: "Create Meeting", icon: PlusCircle },
  { href: "/join", label: "Join Meeting", icon: Video },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppHeader({ profile, onSignOut }: AppHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#003B2B]/12 bg-[#FFF8E9]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/dashboard" aria-label="HIDHO Dashboard">
          <HidhoLogo variant="dark" size="sm" />
        </Link>

        <nav
          aria-label="Workspace navigation"
          className="hidden items-center gap-1.5 md:flex"
        >
          {APP_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#003B2B] text-[#FFF8E9]"
                    : "text-[#003B2B]/80 hover:bg-[#003B2B]/8 hover:text-[#003B2B]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${active ? "text-[#FFBF32]" : "text-[#08BFA8]"}`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {profile && (
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-xl border border-[#003B2B]/15 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#003B2B] hover:bg-white"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#003B2B] text-[10px] font-bold text-[#FFBF32]">
                {(profile.displayName || profile.email || "H")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <span className="max-w-[140px] truncate">
                {profile.displayName || profile.email}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#003B2B]/20 px-3 py-2 text-xs font-semibold text-[#003B2B] transition-colors hover:bg-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle workspace menu"
          className="inline-flex rounded-xl border border-[#003B2B]/15 bg-white p-2 text-[#003B2B] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#003B2B]/10 bg-[#FFF8E9] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {APP_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-[#003B2B] text-[#FFF8E9]"
                      : "text-[#003B2B] hover:bg-[#003B2B]/5"
                  }`}
                >
                  <Icon className="h-4 w-4 text-[#08BFA8]" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#003B2B]/20 bg-white px-3 py-2.5 text-sm font-semibold text-[#003B2B]"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
