"use client";

import React from "react";
import {
  VideoTrack,
  isTrackReference,
  useIsSpeaking,
  useParticipants,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import { Mic, MicOff, MonitorUp, Users, Video, VideoOff } from "lucide-react";

function getGridClassName(tileCount: number): string {
  if (tileCount >= 10) {
    return "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";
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

function ParticipantTileCard({
  trackRef,
  hostId,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  hostId: string;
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

  return (
    <div
      className={`relative flex min-h-[240px] flex-col items-center justify-center overflow-hidden rounded-3xl border bg-[#003B2B] transition-all ${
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
        <div className="flex flex-col items-center p-6 text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border text-lg font-extrabold ${
              isLocal
                ? "border-[#08BFA8]/50 bg-[#08BFA8]/15 text-[#08BFA8]"
                : "border-[#FFBF32]/50 bg-[#FFBF32]/15 text-[#FFBF32]"
            }`}
          >
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <p className="mt-3 text-sm font-bold text-[#FFF8E9]">
            {displayName}
            {isLocal ? " (You)" : ""}
          </p>
          <p className="mt-1 text-xs text-[#FFF8E9]/60">Camera is off</p>
        </div>
      )}

      {isScreenShare && (
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-[#FFBF32]">
          <MonitorUp className="h-3.5 w-3.5" />
          Screen Share
        </span>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs">
        <span className="truncate rounded-lg bg-black/55 px-2.5 py-1 font-semibold text-[#FFF8E9]">
          {displayName}
          {isLocal ? " (You)" : ""}
          {isHost ? " • Host" : ""}
        </span>

        {!isScreenShare && (
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className={`rounded-full p-1.5 ${
                isMicEnabled
                  ? "bg-[#08BFA8]/25 text-[#08BFA8]"
                  : "bg-red-500/30 text-red-200"
              }`}
              title={isMicEnabled ? "Microphone on" : "Microphone muted"}
            >
              {isMicEnabled ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5" />
              )}
            </span>
            <span
              className={`rounded-full p-1.5 ${
                isCamEnabled
                  ? "bg-[#08BFA8]/25 text-[#08BFA8]"
                  : "bg-red-500/30 text-red-200"
              }`}
              title={isCamEnabled ? "Camera on" : "Camera off"}
            >
              {isCamEnabled ? (
                <Video className="h-3.5 w-3.5" />
              ) : (
                <VideoOff className="h-3.5 w-3.5" />
              )}
            </span>
          </div>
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

  // Deduplicate camera placeholders vs published camera tracks per participant
  const orderedTiles = React.useMemo(() => {
    const screenTiles = trackRefs.filter(
      (t) => t.source === Track.Source.ScreenShare && isTrackReference(t),
    );
    const cameraTiles = trackRefs.filter(
      (t) => t.source === Track.Source.Camera,
    );
    return [...screenTiles, ...cameraTiles];
  }, [trackRefs]);

  const remoteCount = participants.filter((p) => !p.isLocal).length;
  const gridCols = getGridClassName(
    remoteCount === 0 ? orderedTiles.length + 1 : orderedTiles.length,
  );

  return (
    <div
      className={`grid max-h-[calc(100vh-16rem)] min-h-[260px] flex-1 auto-rows-fr gap-4 overflow-y-auto ${gridCols}`}
    >
      {orderedTiles.map((trackRef) => (
        <ParticipantTileCard
          key={`${trackRef.participant.identity}-${trackRef.source}`}
          trackRef={trackRef}
          hostId={hostId}
        />
      ))}

      {remoteCount === 0 && (
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#003B2B] p-6 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#08BFA8]">
            <Users className="h-3.5 w-3.5" />
            Waiting for other participants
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
  );
}
