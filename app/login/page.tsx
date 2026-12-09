import React from "react";
import Link from "next/link";
import { RouteShell } from "@/components/common/RouteShell";

export default function LoginPage() {
  return (
    <RouteShell
      badge="Stage 4 Authentication Target"
      title="Sign in to HIDHO"
      description="This route is prepared in Stage 2 and will connect to Supabase Auth (email & password login, session cookies, and NestJS JWT verification) in Stage 4."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
        >
          Create Account Route
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-[#003B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
        >
          Return Home
        </Link>
      </div>
    </RouteShell>
  );
}
