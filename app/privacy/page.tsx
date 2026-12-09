import React from "react";
import { RouteShell } from "@/components/common/RouteShell";

export default function PrivacyPage() {
  return (
    <RouteShell
      badge="Legal & Privacy"
      title="HIDHO Privacy Policy"
      description="HIDHO minimizes collected data to account identity, meeting metadata, and authorized participant records protected by Supabase Row Level Security and HTTPS transport."
    >
      <ul className="list-disc space-y-2 pl-5 text-sm text-[#003B2B]/80">
        <li>
          Authentication credentials and access tokens are managed via Supabase
          Auth with server-side validation.
        </li>
        <li>
          Meeting audio and video streams are transmitted via encrypted LiveKit
          WebRTC SFU sessions and are not stored unless explicitly recorded.
        </li>
        <li>
          Chat messages are scoped strictly to authorized participants of the
          corresponding meeting room.
        </li>
      </ul>
    </RouteShell>
  );
}
