"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Info,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Pin,
  PinOff,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Unlock,
  Users,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";
import {
  MeetingSidePanel,
  type SidePanelTab,
} from "@/components/meeting/MeetingSidePanel";
import type { ChatMessageItem, MeetingItem } from "@/lib/meetings";
import { useSupabaseWebRtcRoom } from "@/lib/webrtc/useSupabaseWebRtcRoom";

interface WebRtcRoomWorkspaceProps {
  meeting: MeetingItem;
  currentUserId: string;
  currentDisplayName: string;
  sessionId: string;
  engineReason?: "not_configured" | "masked_secret";
  messages: ChatMessageItem[];
  chatError: string;
  sendingMessage: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onLeave: () => Promise<void>;
  onEndForAll: () => Promise<void>;
  onToggleLock: () => Promise<void>;
  onRemoveParticipant: (targetUserId: string) => Promise<void>;
}

function StreamVideo({
  stream,
  muted = false,
  mirrored = false,
  contain = false,
}: {
  stream: MediaStream;
  muted?: boolean;
  mirrored?: boolean;
  contain?: boolean;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => null);
    return () => {
      el.srcObject = null;
    };
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={`h-full w-full ${contain ? "bg-black object-contain" : "object-cover"} ${
        mirrored ? "-scale-x-100" : ""
      }`}
    />
  );
}

const PAGE_SIZE = 16;

function getGridClassName(tileCount: number): string {
  if (tileCount >= 10) {
    return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";
  }
  if (tileCount >= 5) {
    return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  }
  if (tileCount >= 2) {
    return "grid-cols-1 sm:grid-cols-2";
  }
  return "grid-cols-1";
}

interface RenderTile {
  key: string;
  name: string;
  isLocal: boolean;
  isHost: boolean;
  isScreen: boolean;
  isSpeaking: boolean;
  micEnabled: boolean;
  camEnabled: boolean;
  stream: MediaStream | null;
}

export function WebRtcRoomWorkspace({
  meeting,
  currentUserId,
  currentDisplayName,
  sessionId,
  engineReason,
  messages,
  chatError,
  sendingMessage,
  onSendMessage,
  onLeave,
  onEndForAll,
  onToggleLock,
  onRemoveParticipant,
}: WebRtcRoomWorkspaceProps) {
  const isHost = meeting.hostId === currentUserId;
  const [sideTab, setSideTab] = useState<SidePanelTab>(null);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const rtc = useSupabaseWebRtcRoom({
    enabled: true,
    meetingId: meeting.id,
    sessionId,
    userId: currentUserId,
    displayName: currentDisplayName,
    isHost,
  });

  async function handleCopyInvite() {
    await navigator.clipboard.writeText(meeting.inviteLink);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  }

  async function handleLeaveCall() {
    await rtc.disconnectAll();
    await onLeave();
  }

  async function handleEndCall() {
    await rtc.disconnectAll();
    await onEndForAll();
  }

  const allTiles: RenderTile[] = [
    ...(rtc.screenEnabled && rtc.localScreenStream
      ? [
          {
            key: "local-screen",
            name: `${currentDisplayName} (Your screen)`,
            isLocal: true,
            isHost,
            isScreen: true,
            isSpeaking: false,
            micEnabled: rtc.micEnabled,
            camEnabled: true,
            stream: rtc.localScreenStream,
          },
        ]
      : []),
    ...rtc.remotePeers
      .filter((p) => p.screenEnabled && p.screenStream)
      .map((p) => ({
        key: `${p.sessionId}-screen`,
        name: `${p.displayName} (Presentation)`,
        isLocal: false,
        isHost: p.isHost,
        isScreen: true,
        isSpeaking: false,
        micEnabled: p.micEnabled,
        camEnabled: true,
        stream: p.screenStream,
      })),
    {
      key: "local-cam",
      name: currentDisplayName,
      isLocal: true,
      isHost,
      isScreen: false,
      isSpeaking: rtc.localSpeaking,
      micEnabled: rtc.micEnabled,
      camEnabled: rtc.camEnabled,
      stream: rtc.camEnabled ? rtc.localCameraStream : null,
    },
    ...rtc.remotePeers.map((p) => ({
      key: p.sessionId,
      name: p.displayName,
      isLocal: false,
      isHost: p.isHost,
      isScreen: false,
      isSpeaking: p.isSpeaking,
      micEnabled: p.micEnabled,
      camEnabled: p.camEnabled,
      stream: p.camEnabled ? p.cameraStream : null,
    })),
  ];

  // Auto-spotlight remote screen share unless user pinned a specific tile
  const effectivePinnedKey =
    pinnedKey && allTiles.some((t) => t.key === pinnedKey)
      ? pinnedKey
      : allTiles.find((t) => t.isScreen)?.key ?? null;

  const pinnedTile = effectivePinnedKey
    ? allTiles.find((t) => t.key === effectivePinnedKey) ?? null
    : null;

  const sortedUnpinned = (
    pinnedTile ? allTiles.filter((t) => t.key !== pinnedTile.key) : allTiles
  ).sort((a, b) => {
    const score = (t: RenderTile) =>
      t.isScreen ? 0 : t.isSpeaking ? 1 : t.isLocal ? 2 : t.camEnabled ? 3 : 4;
    return score(a) - score(b);
  });

  const totalPages = Math.max(1, Math.ceil(sortedUnpinned.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const pageStart = safePage * PAGE_SIZE;
  const gridTiles = sortedUnpinned.slice(pageStart, pageStart + PAGE_SIZE);

  const liveMembers = [
    {
      userId: currentUserId,
      displayName: currentDisplayName,
      micEnabled: rtc.micEnabled,
      camEnabled: rtc.camEnabled,
    },
    ...rtc.remotePeers.map((p) => ({
      userId: p.userId,
      displayName: p.displayName,
      micEnabled: p.micEnabled,
      camEnabled: p.camEnabled,
    })),
  ];

  const connectedPeerCount = rtc.remotePeers.filter(
    (peer) => peer.connectionState === "connected",
  ).length;
  const mediaConnecting = rtc.remotePeers.some(
    (peer) =>
      peer.connectionState === "new" ||
      peer.connectionState === "connecting",
  );
  const mediaFailed =
    rtc.remotePeers.length > 0 &&
    connectedPeerCount === 0 &&
    !mediaConnecting;
  const connectionLabel =
    rtc.channelStatus !== "connected"
      ? rtc.channelStatus === "connecting"
        ? "Connecting signaling..."
        : "Signaling issue"
      : rtc.remotePeers.length === 0
        ? "Waiting for participants"
        : connectedPeerCount > 0
          ? `Media connected (${connectedPeerCount}/${rtc.remotePeers.length})`
          : mediaConnecting
            ? "Connecting peer media..."
            : "Peer media disconnected";
  const connectionTone =
    rtc.channelStatus === "error" || mediaFailed
      ? "bg-red-500/20 text-red-200"
      : connectedPeerCount > 0
        ? "bg-[#08BFA8]/20 text-[#08BFA8]"
        : "bg-[#FFBF32]/20 text-[#FFBF32]";

  const renderTileCard = (tile: RenderTile, compact = false) => (
    <div
      key={tile.key}
      className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border bg-[#0A261E] transition-all ${
        compact ? "min-h-[140px]" : "min-h-[240px]"
      } ${
        tile.isSpeaking
          ? "border-[#08BFA8] ring-2 ring-[#08BFA8]/50"
          : tile.isScreen
            ? "border-[#FFBF32]/60"
            : "border-white/10"
      }`}
    >
      {tile.stream ? (
        <StreamVideo
          stream={tile.stream}
          muted={tile.isLocal}
          mirrored={tile.isLocal && !tile.isScreen}
          contain={tile.isScreen}
        />
      ) : (
        <div className="flex flex-col items-center p-4 text-center">
          <div
            className={`flex items-center justify-center rounded-full border font-extrabold ${
              compact ? "h-12 w-12 text-sm" : "h-20 w-20 text-xl"
            } ${
              tile.isLocal
                ? "border-[#08BFA8]/50 bg-[#08BFA8]/15 text-[#08BFA8]"
                : "border-[#FFBF32]/50 bg-[#FFBF32]/15 text-[#FFBF32]"
            }`}
          >
            {tile.name.slice(0, 2).toUpperCase()}
          </div>
          {!compact && (
            <p className="mt-3 text-sm font-bold text-[#FFF8E9]">
              {tile.name}
              {tile.isLocal ? " (You)" : ""}
            </p>
          )}
        </div>
      )}

      {/* Top right pin + status */}
      <div className="absolute right-3 top-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            setPinnedKey((prev) => (prev === tile.key ? null : tile.key))
          }
          title={effectivePinnedKey === tile.key ? "Unpin" : "Pin to main view"}
          className="rounded-full bg-black/50 p-1.5 text-[#FFF8E9] opacity-85 transition-opacity hover:bg-black/75 group-hover:opacity-100"
        >
          {effectivePinnedKey === tile.key ? (
            <PinOff className="h-3.5 w-3.5 text-[#FFBF32]" />
          ) : (
            <Pin className="h-3.5 w-3.5" />
          )}
        </button>

        {!tile.isScreen && (
          <span
            className={`rounded-full p-1.5 ${
              tile.micEnabled
                ? "bg-[#08BFA8]/25 text-[#08BFA8]"
                : "bg-red-500/80 text-white"
            }`}
            title={tile.micEnabled ? "Mic on" : "Mic muted"}
          >
            {tile.micEnabled ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )}
          </span>
        )}
      </div>

      {/* Bottom left label */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs">
        <span className="truncate rounded-lg bg-black/55 px-2.5 py-1 font-semibold text-[#FFF8E9]">
          {tile.name}
          {tile.isLocal && !tile.isScreen ? " (You)" : ""}
          {tile.isHost && !tile.isScreen ? " • Host" : ""}
        </span>
        {!tile.isScreen && !tile.camEnabled && (
          <span className="rounded-full bg-black/55 p-1.5 text-red-200">
            <VideoOff className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#061A14] text-[#FFF8E9]">
      {/* Google Meet-style compact top bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#003B2B] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" aria-label="HIDHO Dashboard">
            <HidhoLogo variant="light" size="sm" />
          </Link>
          <div className="h-5 w-px bg-white/15" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm font-bold text-[#FFF8E9] sm:text-base">
                {meeting.title}
              </h1>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${connectionTone}`}
              >
                <Radio className="h-3 w-3" />
                {connectionLabel}
              </span>
              {meeting.isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFBF32]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFBF32]">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-white/20"
          >
            {copiedInvite ? (
              <Check className="h-3.5 w-3.5 text-[#08BFA8]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedInvite ? "Copied" : meeting.meetingCode}
          </button>

          {isHost && (
            <>
              <button
                type="button"
                onClick={() => void rtc.broadcastHostMuteAll()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-white/20"
              >
                <MicOff className="h-3.5 w-3.5 text-[#FFBF32]" />
                Mute All
              </button>
              <button
                type="button"
                onClick={() => void onToggleLock()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-white/20"
              >
                {meeting.isLocked ? (
                  <Unlock className="h-3.5 w-3.5 text-[#FFBF32]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#FFBF32]" />
                )}
                {meeting.isLocked ? "Unlock" : "Lock"}
              </button>
              <button
                type="button"
                onClick={() => void handleEndCall()}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                End Call
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Stage */}
      <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
        <main className="flex flex-1 flex-col justify-between gap-3">
          {engineReason && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#FFBF32]/40 bg-[#FFBF32]/15 px-4 py-2.5 text-xs text-[#FFF8E9]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFBF32]" />
              <span>
                {engineReason === "masked_secret"
                  ? "LiveKit is unavailable because its API secret is masked or invalid. This room is using direct peer-to-peer media, which may fail across networks. Set the full LIVEKIT_API_SECRET in the backend .env, restart the backend, then rejoin."
                  : "LiveKit is not active, so this room is using direct peer-to-peer media. Some networks block direct media connections. Configure valid LiveKit credentials in the backend .env for reliable calls across networks."}
              </span>
            </div>
          )}

          {rtc.audioPlaybackBlocked && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FFBF32]/40 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]">
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#FFBF32]" />
                Click Enable Audio to hear other participants in this browser.
              </span>
              <button
                type="button"
                onClick={() => void rtc.unlockAudio()}
                className="rounded-full bg-[#FFBF32] px-3.5 py-1 font-bold text-[#003B2B]"
              >
                Enable Audio
              </button>
            </div>
          )}

          {rtc.capacityNotice && (
            <div className="flex items-start gap-2 rounded-xl border border-[#08BFA8]/35 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]/90">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#08BFA8]" />
              <span>{rtc.capacityNotice}</span>
            </div>
          )}

          {rtc.errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#FFBF32]/40 bg-[#FFBF32]/15 px-4 py-2.5 text-xs font-medium text-[#FFBF32]"
            >
              {rtc.errorMessage}
            </div>
          )}

          {/* Video Grid / Spotlight Stage */}
          {pinnedTile ? (
            <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="flex flex-col lg:col-span-9">
                {renderTileCard(pinnedTile)}
              </div>
              <div className="flex max-h-[calc(100vh-14rem)] flex-row gap-3 overflow-auto lg:col-span-3 lg:flex-col">
                {gridTiles.map((tile) => renderTileCard(tile, true))}
              </div>
            </div>
          ) : (
            <div
              className={`grid max-h-[calc(100vh-15rem)] min-h-[280px] flex-1 auto-rows-fr gap-3 overflow-y-auto ${getGridClassName(
                gridTiles.length + (rtc.remotePeers.length === 0 ? 1 : 0),
              )}`}
            >
              {gridTiles.map((tile) =>
                renderTileCard(tile, gridTiles.length >= 10),
              )}

              {rtc.remotePeers.length === 0 && (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0A261E]/70 p-6 text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#08BFA8]">
                    <Users className="h-3.5 w-3.5" />
                    Your meeting is ready (peer-to-peer mode)
                  </div>
                  <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#FFF8E9]/75">
                    Share code{" "}
                    <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[#FFBF32]">
                      {meeting.meetingCode}
                    </code>{" "}
                    or click Copy Invite so others join with live video and
                    voice.
                  </p>
                </div>
              )}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0A261E] px-3 py-2 text-xs text-[#FFF8E9]/85">
              <span>
                Showing {pageStart + 1}–
                {Math.min(pageStart + PAGE_SIZE, sortedUnpinned.length)} of{" "}
                {sortedUnpinned.length} tiles
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-semibold hover:bg-white/20 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="font-mono text-[11px]">
                  Page {safePage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() =>
                    setPageIndex((p) => Math.min(totalPages - 1, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-semibold hover:bg-white/20 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Device selector drawer */}
          {devicesOpen && (
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#003B2B] p-4 text-xs sm:grid-cols-3">
              <div>
                <label
                  htmlFor="rtc-mic-select"
                  className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
                >
                  Microphone
                </label>
                <select
                  id="rtc-mic-select"
                  value={rtc.selectedMicrophone}
                  onChange={(e) =>
                    void rtc.selectDevice("audioinput", e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#061A14] px-2.5 py-2 text-xs text-[#FFF8E9]"
                >
                  {rtc.microphones.length === 0 ? (
                    <option value="">Default Microphone</option>
                  ) : (
                    rtc.microphones.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label
                  htmlFor="rtc-cam-select"
                  className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
                >
                  Camera
                </label>
                <select
                  id="rtc-cam-select"
                  value={rtc.selectedCamera}
                  onChange={(e) =>
                    void rtc.selectDevice("videoinput", e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#061A14] px-2.5 py-2 text-xs text-[#FFF8E9]"
                >
                  {rtc.cameras.length === 0 ? (
                    <option value="">Default Camera</option>
                  ) : (
                    rtc.cameras.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label
                  htmlFor="rtc-spk-select"
                  className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
                >
                  Speaker
                </label>
                <select
                  id="rtc-spk-select"
                  value={rtc.selectedSpeaker}
                  onChange={(e) =>
                    void rtc.selectDevice("audiooutput", e.target.value)
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#061A14] px-2.5 py-2 text-xs text-[#FFF8E9]"
                >
                  {rtc.speakers.length === 0 ? (
                    <option value="">Default Speaker</option>
                  ) : (
                    rtc.speakers.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          )}

          {/* Google Meet-style Bottom Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#003B2B] px-4 py-2.5">
            <div className="hidden items-center gap-2 text-xs font-medium text-[#FFF8E9]/80 md:flex">
              <span>{clock}</span>
              <span className="text-white/30">|</span>
              <span className="font-mono">{meeting.meetingCode}</span>
            </div>

            <div className="mx-auto flex flex-wrap items-center gap-2.5 md:mx-0">
              <button
                type="button"
                onClick={() => void rtc.toggleMic()}
                aria-label={rtc.micEnabled ? "Mute microphone" : "Unmute microphone"}
                title={rtc.micEnabled ? "Turn off microphone" : "Turn on microphone"}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
                  rtc.micEnabled
                    ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                    : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                {rtc.micEnabled ? (
                  <Mic className="h-4 w-4" />
                ) : (
                  <MicOff className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {rtc.micEnabled ? "Mic On" : "Muted"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void rtc.toggleCamera()}
                aria-label={rtc.camEnabled ? "Turn off camera" : "Turn on camera"}
                title={rtc.camEnabled ? "Turn off camera" : "Turn on camera"}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
                  rtc.camEnabled
                    ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                    : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                {rtc.camEnabled ? (
                  <Video className="h-4 w-4" />
                ) : (
                  <VideoOff className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {rtc.camEnabled ? "Cam On" : "Cam Off"}
                </span>
              </button>

              {rtc.camEnabled && (
                <button
                  type="button"
                  onClick={() => void rtc.flipCamera()}
                  title="Switch front/rear camera"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-[#FFBF32] hover:bg-white/25"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => void rtc.toggleScreenShare()}
                title={rtc.screenEnabled ? "Stop presenting" : "Present now"}
                className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
                  rtc.screenEnabled
                    ? "bg-[#08BFA8] text-[#003B2B]"
                    : "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                }`}
              >
                <MonitorUp className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {rtc.screenEnabled ? "Presenting" : "Present"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDevicesOpen((v) => !v)}
                title="Audio & video device settings"
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  devicesOpen
                    ? "bg-[#FFBF32] text-[#003B2B]"
                    : "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleLeaveCall()}
                title="Leave call"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-xs font-bold text-white hover:bg-red-700"
              >
                <PhoneOff className="h-4 w-4" />
                <span className="hidden sm:inline">Leave</span>
              </button>
            </div>

            <div className="mx-auto flex items-center gap-1.5 md:mx-0">
              <button
                type="button"
                onClick={() =>
                  setSideTab((t) => (t === "details" ? null : "details"))
                }
                title="Meeting details"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                  sideTab === "details"
                    ? "bg-[#FFBF32] text-[#003B2B]"
                    : "text-[#FFF8E9]/80 hover:bg-white/10"
                }`}
              >
                <Info className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSideTab((t) =>
                    t === "participants" ? null : "participants",
                  )
                }
                title="People"
                className={`relative inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                  sideTab === "participants"
                    ? "bg-[#FFBF32] text-[#003B2B]"
                    : "text-[#FFF8E9]/80 hover:bg-white/10"
                }`}
              >
                <Users className="h-4 w-4" />
                <span>{liveMembers.length}</span>
              </button>
              <button
                type="button"
                onClick={() => setSideTab((t) => (t === "chat" ? null : "chat"))}
                title="Chat with everyone"
                className={`inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                  sideTab === "chat"
                    ? "bg-[#FFBF32] text-[#003B2B]"
                    : "text-[#FFF8E9]/80 hover:bg-white/10"
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>{messages.length}</span>
              </button>
            </div>
          </div>
        </main>

        {sideTab && (
          <div className="w-full lg:w-80 xl:w-96">
            <MeetingSidePanel
              activeTab={sideTab}
              onClose={() => setSideTab(null)}
              onSelectTab={(tab) => setSideTab(tab)}
              meeting={meeting}
              currentUserId={currentUserId}
              isHost={isHost}
              messages={messages}
              chatError={chatError}
              sendingMessage={sendingMessage}
              onSendMessage={onSendMessage}
              onRemoveParticipant={onRemoveParticipant}
              liveMembers={liveMembers}
            />
          </div>
        )}
      </div>
    </div>
  );
}
