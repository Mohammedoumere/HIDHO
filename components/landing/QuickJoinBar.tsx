"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound } from "lucide-react";

export function QuickJoinBar() {
  const router = useRouter();
  const [meetingCode, setMeetingCode] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = meetingCode.trim();
    if (!cleaned) {
      setError("Enter a meeting code or invite link.");
      return;
    }

    // Support pasting a full invite URL or a raw meeting code
    let extractedCode = cleaned;
    if (cleaned.includes("http://") || cleaned.includes("https://")) {
      try {
        const parsed = new URL(cleaned);
        const paramCode = parsed.searchParams.get("code");
        const pathPart = parsed.pathname.split("/").filter(Boolean).pop();
        extractedCode = paramCode || pathPart || cleaned;
      } catch {
        setError("That does not look like a valid meeting link.");
        return;
      }
    }

    setError("");
    router.push(`/join?code=${encodeURIComponent(extractedCode)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <label htmlFor="quick-join-code" className="sr-only">
        Meeting code or invitation link
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#003B2B]/50" />
          <input
            id="quick-join-code"
            type="text"
            value={meetingCode}
            onChange={(e) => {
              setMeetingCode(e.target.value);
              if (error) setError("");
            }}
            placeholder="Enter meeting code or link"
            className="w-full rounded-xl border border-[#003B2B]/20 bg-white py-3 pl-10 pr-4 text-sm text-[#003B2B] placeholder:text-[#003B2B]/45 focus:border-[#08BFA8] focus:outline-none focus:ring-2 focus:ring-[#08BFA8]/30"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#003B2B]/20 bg-[#FFF8E9] px-4 py-3 text-sm font-semibold text-[#003B2B] transition-colors hover:border-[#003B2B] hover:bg-white"
        >
          Join
          <ArrowRight className="h-4 w-4 text-[#08BFA8]" />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
