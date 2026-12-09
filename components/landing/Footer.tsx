import React from "react";
import Link from "next/link";
import { Mail, Globe, Shield } from "lucide-react";
import { HidhoLogo } from "../brand/HidhoLogo";

export function Footer() {
  return (
    <footer
      id="contact"
      className="border-t border-[#003B2B]/15 bg-[#00271C] text-[#FFF8E9]"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <HidhoLogo variant="light" size="md" showTagline />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#FFF8E9]/75">
              Inspired by the Afaan Oromoo concept of connecting and binding
              people together, HIDHO delivers secure, reliable group video
              conferencing for classrooms, remote teams, organizations, and
              families worldwide.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-[#FFF8E9]/70">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#08BFA8]" />
                Global SFU Infrastructure
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-[#FFBF32]" />
                Supabase Auth &amp; RLS
              </span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFBF32]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FFF8E9]/80">
              <li>
                <a href="#features" className="hover:text-[#FFF8E9]">
                  Features
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#FFF8E9]">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#security" className="hover:text-[#FFF8E9]">
                  Security
                </a>
              </li>
              <li>
                <a href="#use-cases" className="hover:text-[#FFF8E9]">
                  Who It&apos;s For
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFBF32]">
              Meetings
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FFF8E9]/80">
              <li>
                <Link href="/create" className="hover:text-[#FFF8E9]">
                  Create Meeting
                </Link>
              </li>
              <li>
                <Link href="/join" className="hover:text-[#FFF8E9]">
                  Join Meeting
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#FFF8E9]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-[#FFF8E9]">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#FFBF32]">
              Contact &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FFF8E9]/80">
              <li>
                <a
                  href="mailto:support@hidho.app"
                  className="inline-flex items-center gap-2 hover:text-[#FFF8E9]"
                >
                  <Mail className="h-4 w-4 text-[#08BFA8]" />
                  support@hidho.app
                </a>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#FFF8E9]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#FFF8E9]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#FFF8E9]/60 sm:flex-row">
          <p>HIDHO — Connecting People. Across the World.</p>
          <p>Built with Next.js, NestJS, Supabase, and LiveKit WebRTC.</p>
        </div>
      </div>
    </footer>
  );
}
