import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

interface RouteShellProps {
  badge: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}

export function RouteShell({
  badge,
  title,
  description,
  children,
}: RouteShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8E9] text-[#003B2B]">
      <Navbar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#003B2B]/75 hover:text-[#003B2B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to HIDHO Home
        </Link>

        <div className="rounded-3xl border border-[#003B2B]/15 bg-white/85 p-6 shadow-sm sm:p-10">
          <span className="inline-flex items-center rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#003B2B]">
            {badge}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#003B2B]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#003B2B]/75 sm:text-base">
            {description}
          </p>
          {children && <div className="mt-6">{children}</div>}
        </div>
      </main>
      <Footer />
    </div>
  );
}
