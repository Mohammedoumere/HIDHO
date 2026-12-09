import React from "react";
import Link from "next/link";
import { RouteShell } from "@/components/common/RouteShell";

export default function CreateMeetingPage() {
  return (
    <RouteShell
      badge="Stage 5 Meeting Management Target"
      title="Create a HIDHO Meeting"
      description="Room creation, unique meeting code generation, invitation links, and LiveKit room provisioning will be implemented here in Stages 5 and 6."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href="/join"
          className="rounded-xl bg-[#FFBF32] px-4 py-2.5 text-sm font-bold text-[#003B2B] hover:bg-[#f2b122]"
        >
          Join Existing Meeting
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
