"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RouteShell } from "@/components/common/RouteShell";

function JoinCodeDisplay() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");

  return (
    <div className="space-y-4">
      {code && (
        <div className="rounded-2xl border border-[#08BFA8]/35 bg-[#08BFA8]/10 p-4 text-sm">
          <span className="font-semibold text-[#003B2B]">
            Meeting code detected:{" "}
          </span>
          <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-[#003B2B]">
            {code}
          </code>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/create"
          className="rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9] hover:bg-[#00271C]"
        >
          Create Meeting
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-[#003B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#003B2B] hover:bg-[#FFF8E9]"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}

export default function JoinMeetingPage() {
  return (
    <RouteShell
      badge="Stage 5 & 6 Live Room Target"
      title="Join a HIDHO Meeting"
      description="Meeting validation, participant permission checks, and server-signed LiveKit room connections will be wired here in Stages 5 and 6."
    >
      <Suspense fallback={<div className="text-sm text-[#003B2B]/60">Loading...</div>}>
        <JoinCodeDisplay />
      </Suspense>
    </RouteShell>
  );
}
