"use client";

import React, { useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MessageSquare,
  Users,
  ShieldCheck,
  PhoneOff,
  LayoutGrid,
  Presentation,
  Lock,
} from "lucide-react";

type PreviewLayout = "grid" | "present";

const PREVIEW_TILES = [
  {
    id: "tile-1",
    initials: "AB",
    role: "Host",
    label: "Host Tile",
    speaking: true,
    muted: false,
    accent: "bg-[#08BFA8]/20 text-[#08BFA8] border-[#08BFA8]/40",
  },
  {
    id: "tile-2",
    initials: "LM",
    role: "Presenter",
    label: "Co-Presenter Tile",
    speaking: false,
    muted: false,
    accent: "bg-[#FFBF32]/20 text-[#FFBF32] border-[#FFBF32]/40",
  },
  {
    id: "tile-3",
    initials: "KT",
    role: "Participant",
    label: "Remote Participant",
    speaking: false,
    muted: true,
    accent: "bg-[#FFF8E9]/10 text-[#FFF8E9] border-[#FFF8E9]/20",
  },
  {
    id: "tile-4",
    initials: "SR",
    role: "Participant",
    label: "Mobile Browser Tile",
    speaking: false,
    muted: false,
    accent: "bg-[#08BFA8]/15 text-[#FFF8E9] border-[#08BFA8]/25",
  },
];

export function HeroRoomPreview() {
  const [layout, setLayout] = useState<PreviewLayout>("grid");
  const [micActive, setMicActive] = useState(true);
  const [camActive, setCamActive] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);

  return (
    <div className="relative rounded-3xl border border-[#003B2B]/15 bg-[#003B2B] p-3.5 text-[#FFF8E9] shadow-2xl shadow-[#003B2B]/20 sm:p-5">
      {/* Window Header */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/20 px-2.5 py-1 text-[11px] font-semibold text-[#08BFA8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#08BFA8]" />
            Room UI Preview
          </span>
          <span className="font-mono text-xs text-[#FFF8E9]/70">
            hidho-sync-482
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLayout("grid")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              layout === "grid"
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "bg-white/10 text-[#FFF8E9]/80 hover:bg-white/15"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setLayout("present")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              layout === "present"
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "bg-white/10 text-[#FFF8E9]/80 hover:bg-white/15"
            }`}
          >
            <Presentation className="h-3.5 w-3.5" />
            Share
          </button>
        </div>
      </div>

      {/* Main Stage + Optional Chat Drawer */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className={chatOpen ? "lg:col-span-8" : "lg:col-span-12"}>
          {layout === "grid" ? (
            <div className="grid grid-cols-2 gap-2.5">
              {PREVIEW_TILES.map((tile) => (
                <div
                  key={tile.id}
                  className={`relative flex aspect-video flex-col items-center justify-center rounded-2xl border bg-[#00271C] p-3 transition-all ${
                    tile.speaking
                      ? "border-[#08BFA8] ring-2 ring-[#08BFA8]/35"
                      : "border-white/10"
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold sm:h-12 sm:w-12 ${tile.accent}`}
                  >
                    {tile.initials}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#FFF8E9]/85">
                    <span className="font-semibold">{tile.label}</span>
                  </div>

                  {/* Tile Bottom Bar */}
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px]">
                    <span className="rounded bg-black/35 px-1.5 py-0.5 font-medium text-[#FFF8E9]/80">
                      {tile.role}
                    </span>
                    <span
                      className={`rounded-full p-1 ${
                        tile.muted
                          ? "bg-red-500/20 text-red-300"
                          : "bg-[#08BFA8]/20 text-[#08BFA8]"
                      }`}
                    >
                      {tile.muted ? (
                        <MicOff className="h-3 w-3" />
                      ) : (
                        <Mic className="h-3 w-3" />
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex aspect-video flex-col items-center justify-center rounded-2xl border border-[#08BFA8]/40 bg-[#00271C] p-4 text-center">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-semibold text-[#08BFA8]">
                  <MonitorUp className="h-3.5 w-3.5" />
                  Screen Share Canvas
                </div>
                <p className="text-sm font-semibold text-[#FFF8E9]">
                  Course Slides / Design Review
                </p>
                <p className="mt-1 text-xs text-[#FFF8E9]/60">
                  Adaptive SFU stream for desktop, tablet, and mobile browsers
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PREVIEW_TILES.map((tile) => (
                  <div
                    key={tile.id}
                    className="flex items-center justify-center rounded-xl border border-white/10 bg-[#00271C] py-2.5 text-xs font-bold text-[#FFF8E9]/85"
                  >
                    {tile.initials}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Chat Preview */}
        {chatOpen && (
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#00271C] p-3 lg:col-span-4">
            <div>
              <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FFBF32]">
                  Meeting Chat
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] text-[#08BFA8]">
                  <Lock className="h-3 w-3" />
                  Room Isolated
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl bg-white/5 p-2">
                  <div className="flex items-center justify-between text-[10px] text-[#FFF8E9]/60">
                    <span className="font-semibold text-[#08BFA8]">Host</span>
                    <span>10:02</span>
                  </div>
                  <p className="mt-1 text-[#FFF8E9]/90">
                    Welcome everyone! Screen sharing is enabled for Q&amp;A.
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 p-2">
                  <div className="flex items-center justify-between text-[10px] text-[#FFF8E9]/60">
                    <span className="font-semibold text-[#FFBF32]">
                      Participant
                    </span>
                    <span>10:03</span>
                  </div>
                  <p className="mt-1 text-[#FFF8E9]/90">
                    Audio and video look crisp on mobile Chrome.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-2.5 py-2 text-[11px] text-[#FFF8E9]/50">
              <span>Realtime room chat...</span>
              <span className="rounded bg-[#08BFA8]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#08BFA8]">
                Live
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Control Dock */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#00271C] px-3 py-2.5">
        <div className="hidden items-center gap-1.5 text-xs text-[#FFF8E9]/70 sm:flex">
          <ShieldCheck className="h-4 w-4 text-[#08BFA8]" />
          <span>Encrypted SFU</span>
        </div>

        <div className="mx-auto flex items-center gap-2 sm:mx-0">
          <button
            type="button"
            onClick={() => setMicActive((v) => !v)}
            aria-label="Toggle preview microphone"
            className={`rounded-xl p-2 transition-colors ${
              micActive
                ? "bg-white/10 text-[#FFF8E9] hover:bg-white/20"
                : "bg-red-500/20 text-red-300"
            }`}
          >
            {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCamActive((v) => !v)}
            aria-label="Toggle preview camera"
            className={`rounded-xl p-2 transition-colors ${
              camActive
                ? "bg-white/10 text-[#FFF8E9] hover:bg-white/20"
                : "bg-red-500/20 text-red-300"
            }`}
          >
            {camActive ? (
              <Video className="h-4 w-4" />
            ) : (
              <VideoOff className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setLayout((prev) => (prev === "grid" ? "present" : "grid"))
            }
            aria-label="Toggle preview screen share layout"
            className={`rounded-xl p-2 transition-colors ${
              layout === "present"
                ? "bg-[#08BFA8] text-[#003B2B]"
                : "bg-white/10 text-[#FFF8E9] hover:bg-white/20"
            }`}
          >
            <MonitorUp className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            aria-label="Toggle preview chat panel"
            className={`rounded-xl p-2 transition-colors ${
              chatOpen
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "bg-white/10 text-[#FFF8E9] hover:bg-white/20"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
          </button>

          <span className="hidden rounded-xl bg-white/10 p-2 text-[#FFF8E9]/80 sm:inline-flex">
            <Users className="h-4 w-4" />
          </span>

          <span className="inline-flex items-center gap-1 rounded-xl bg-red-600/90 px-3 py-2 text-xs font-semibold text-white">
            <PhoneOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Leave</span>
          </span>
        </div>
      </div>
    </div>
  );
}
