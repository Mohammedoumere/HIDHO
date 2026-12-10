import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";

interface AuthCardShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthCardShell({
  title,
  subtitle,
  children,
  footer,
}: AuthCardShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <header className="border-b border-[#003B2B]/10 bg-[#FFF8E9]/90 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/" aria-label="HIDHO Home">
            <HidhoLogo variant="dark" size="md" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#003B2B]/75 transition-colors hover:text-[#003B2B]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#003B2B]/15 bg-white/90 p-6 shadow-xl shadow-[#003B2B]/5 sm:p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#003B2B]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#08BFA8]" />
            Secure Supabase Auth
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#003B2B] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-[#003B2B]/70">{subtitle}</p>

          <div className="mt-6">{children}</div>

          {footer && (
            <div className="mt-6 border-t border-[#003B2B]/10 pt-5 text-center text-sm text-[#003B2B]/75">
              {footer}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
