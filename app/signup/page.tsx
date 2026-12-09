import React from "react";
import Link from "next/link";
import { RouteShell } from "@/components/common/RouteShell";

export default function SignupPage() {
  return (
    <RouteShell
      badge="Stage 4 Authentication Target"
      title="Get started with HIDHO"
      description="This registration route is prepared in Stage 2 and will connect to Supabase Auth user registration, email verification, and profile provisioning in Stages 3 and 4."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href="/login"
          className="rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
        >
          Go to Sign In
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
