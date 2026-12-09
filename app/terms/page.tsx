import React from "react";
import { RouteShell } from "@/components/common/RouteShell";

export default function TermsPage() {
  return (
    <RouteShell
      badge="Legal & Terms"
      title="HIDHO Terms of Service"
      description="Guidelines for respectful, secure, and authorized use of HIDHO video conferencing rooms."
    >
      <ul className="list-disc space-y-2 pl-5 text-sm text-[#003B2B]/80">
        <li>
          Users must only join meetings they are authorized or invited to attend.
        </li>
        <li>
          Meeting hosts hold moderation authority to mute, remove, or lock
          participants within their hosted rooms.
        </li>
        <li>
          Abuse, unauthorized scraping, or automated attacks are blocked via
          rate limiting and server-side access controls.
        </li>
      </ul>
    </RouteShell>
  );
}
