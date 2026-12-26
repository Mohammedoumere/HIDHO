"use client";

import React, { useMemo, useState } from "react";
import {
  VideoTrack,
  isTrackReference,
  useIsSpeaking,
  useParticipants,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  ChevronLeft,
  ChevronRight,
  Mic,
  MicOff,
  MonitorUp,
  Pin,
  PinOff,
  Users,
  VideoOff,
} from "lucide-react";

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

function getUserIdFromMetadata(metadata?: string): string | null {
  if (!metadata) return null;
  try {
    const parsed = JSON.parse(metadata) as { userId?: unknown };
    return typeof parsed.userId === "string" ? parsed.userId : null;
  } catch {
    return null;
  }
}

function getTileKey(trackRef: TrackReferenceOrPlaceholder): string {
  return `${trackRef.participant.identity}-${trackRef.source}`;
}

function ParticipantTileCard({
  trackRef,
  hostId,
  compact = false,
  isPinned = false,
  onTogglePin,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  hostId: string;
  compact?: boolean;
  isPinned?: boolean;
  onTogglePin: (key: string) => void;
}) {
  const { participant, source } = trackRef;
  const isSpeaking = useIsSpeaking(participant);
  const isScreenShare = source === Track.Source.ScreenShare;
  const isLocal = participant.isLocal;
  const isMicEnabled = participant.isMicrophoneEnabled;
  const isCamEnabled = participant.isCameraEnabled;

  const metaUserId = getUserIdFromMetadata(participant.metadata);
  const isHost =
    metaUserId === hostId || participant.identity.split(":")[0] === hostId;

  const hasLiveVideo =
    isTrackReference(trackRef) &&
    Boolean(trackRef.publication?.track) &&
    (isScreenShare || (!trackRef.publication.isMuted && isCamEnabled));

  const displayName = participant.name || "Participant";
  const tileKey = getTileKey(trackRef);

  return (
    <div
      className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border bg-[#003B2B] transition-all ${
        compact ? "min-h-[140px]" : "min-h-[180px]"
      } ${
        isSpeaking
          ? "border-[#08BFA8] ring-2 ring-[#08BFA8]/50"
          : isScreenShare
            ? "border-[#FFBF32]/60"
            : "border-white/10"
      }`}
    >
      {hasLiveVideo && isTrackReference(trackRef) ? (
        <VideoTrack
          trackRef={trackRef}
          className={`h-full w-full ${
            isScreenShare ? "bg-black object-contain" : "object-cover"
          }`}
        />
      ) : (
        <div className="flex flex-col items-center p-4 text-center">
          <div
            className={`flex items-center justify-center rounded-full border font-extrabold ${
              compact ? "h-12 w-12 text-sm" : "h-16 w-16 text-lg"
            } ${
              isLocal
                ? "border-[#08BFA8]/50 bg-[#08BFA8]/15 text-[#08BFA8]"
                : "border-[#FFBF32]/50 bg-[#FFBF32]/15 text-[#FFBF32]"
            }`}
          >
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          {!compact && (
            <p className="mt-2.5 max-w-[160px] truncate text-xs font-bold text-[#FFF8E9] sm:text-sm">
              {displayName}
              {isLocal ? " (You)" : ""}
            </p>
          )}
        </div>
      )}

      {isScreenShare && (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-[#FFBF32]">
          <MonitorUp className="h-3.5 w-3.5" />
          Screen Share
        </span>
      )}

      <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onTogglePin(tileKey)}
          title={isPinned ? "Unpin" : "Pin to spotlight"}
          className="rounded-full bg-black/50 p-1.5 text-[#FFF8E9] opacity-85 transition-opacity hover:bg-black/75 group-hover:opacity-100"
        >
          {isPinned ? (
            <PinOff className="h-3.5 w-3.5 text-[#FFBF32]" />
          ) : (
            <Pin className="h-3.5 w-3.5" />
          )}
        </button>

        {!isScreenShare && (
          <span
            className={`rounded-full p-1.5 ${
              isMicEnabled
                ? "bg-[#08BFA8]/25 text-[#08BFA8]"
                : "bg-red-500/80 text-white"
            }`}
            title={isMicEnabled ? "Microphone on" : "Microphone muted"}
          >
            {isMicEnabled ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )}
          </span>
        )}
      </div>

      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="truncate rounded-lg bg-black/55 px-2.5 py-1 font-semibold text-[#FFF8E9]">
          {displayName}
          {isLocal ? " (You)" : ""}
          {isHost ? " • Host" : ""}
        </span>

        {!isScreenShare && !isCamEnabled && (
          <span
            className="rounded-full bg-black/55 p-1.5 text-red-200"
            title="Camera off"
          >
            <VideoOff className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
    </div>
  );
}

export function ParticipantGrid({
  hostId,
  meetingCode,
}: {
  hostId: string;
  meetingCode: string;
}) {
  const participants = useParticipants();
  const trackRefs = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  const [pageIndex, setPageIndex] = useState(0);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);

  // Prioritize screen shares -> active speakers -> local user -> camera-on -> others
  const orderedTiles = useMemo(() => {
    const score = (t: TrackReferenceOrPlaceholder): number => {
      if (t.source === Track.Source.ScreenShare && isTrackReference(t)) {
        return 0;
      }
      if (t.participant.isSpeaking) return 1;
      if (t.participant.isLocal) return 2;
      if (t.participant.isCameraEnabled) return 3;
      return 4;
    };

    const filtered = trackRefs.filter(
      (t) =>
        t.source === Track.Source.Camera ||
        (t.source === Track.Source.ScreenShare && isTrackReference(t)),
    );

    return [...filtered].sort((a, b) => score(a) - score(b));
  }, [trackRefs]);

  const effectivePinnedKey =
    pinnedKey && orderedTiles.some((t) => getTileKey(t) === pinnedKey)
      ? pinnedKey
      : orderedTiles.find(
            (t) =>
              t.source === Track.Source.ScreenShare && isTrackReference(t),
          )
        ? getTileKey(
            orderedTiles.find(
              (t) =>
                t.source === Track.Source.ScreenShare && isTrackReference(t),
            )!,
          )
        : null;

  const pinnedTile = effectivePinnedKey
    ? orderedTiles.find((t) => getTileKey(t) === effectivePinnedKey) ?? null
    : null;

  const unpinnedTiles = pinnedTile
    ? orderedTiles.filter((t) => getTileKey(t) !== effectivePinnedKey)
    : orderedTiles;

  const totalPages = Math.max(1, Math.ceil(unpinnedTiles.length / PAGE_SIZE));
  const safePage = Math.min(pageIndex, totalPages - 1);
  const pageStart = safePage * PAGE_SIZE;
  const pageTiles = unpinnedTiles.slice(pageStart, pageStart + PAGE_SIZE);

  const remoteCount = participants.filter((p) => !p.isLocal).length;
  const gridCols = getGridClassName(
    remoteCount === 0 ? pageTiles.length + 1 : pageTiles.length,
  );

  const togglePin = (key: string) => {
    setPinnedKey((prev) => (prev === key ? null : key));
  };

  return (
    <div className="flex flex-1 flex-col gap-3">
      {pinnedTile ? (
        <div className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-9">
            <ParticipantTileCard
              trackRef={pinnedTile}
              hostId={hostId}
              isPinned
              onTogglePin={togglePin}
            />
          </div>
          <div className="flex max-h-[calc(100vh-16rem)] flex-row gap-3 overflow-auto lg:col-span-3 lg:flex-col">
            {pageTiles.map((trackRef) => (
              <ParticipantTileCard
                key={getTileKey(trackRef)}
                trackRef={trackRef}
                hostId={hostId}
                compact
                onTogglePin={togglePin}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`grid max-h-[calc(100vh-16rem)] min-h-[260px] flex-1 auto-rows-fr gap-3 overflow-y-auto ${gridCols}`}
        >
          {pageTiles.map((trackRef) => (
            <ParticipantTileCard
              key={getTileKey(trackRef)}
              trackRef={trackRef}
              hostId={hostId}
              compact={pageTiles.length >= 10}
              onTogglePin={togglePin}
            />
          ))}

          {remoteCount === 0 && (
            <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#0A261E]/70 p-6 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#08BFA8]">
                <Users className="h-3.5 w-3.5" />
                Your meeting is ready (up to 100 people)
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#FFF8E9]/70">
                Share meeting code{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[#FFBF32]">
                  {meetingCode}
                </code>{" "}
                or the invite link to connect audio and video in real time.
              </p>
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0A261E] px-3 py-2 text-xs text-[#FFF8E9]/85">
          <span>
            Showing {pageStart + 1}–
            {Math.min(pageStart + PAGE_SIZE, unpinnedTiles.length)} of{" "}
            {unpinnedTiles.length} tiles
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
    </div>
  );
}
