"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useAudioPlayback,
  useConnectionState,
  useParticipants,
  useRoomContext,
} from "@livekit/components-react";
import { ConnectionState, DisconnectReason, VideoPresets } from "livekit-client";
import {
  Check,
  Copy,
  Info,
  Lock,
  MessageSquare,
  MicOff,
  Radio,
  Unlock,
  Users,
  Volume2,
} from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";
import { MediaControlDock } from "@/components/meeting/MediaControlDock";
import {
  MeetingSidePanel,
  type SidePanelTab,
} from "@/components/meeting/MeetingSidePanel";
import { ParticipantGrid } from "@/components/meeting/ParticipantGrid";
import type { ChatMessageItem, MeetingItem } from "@/lib/meetings";

interface ActiveRoomWorkspaceProps {
  meeting: MeetingItem;
  currentUserId: string;
  serverUrl: string | undefined;
  token: string | undefined;
  isFetchingToken: boolean;
  sfuStatusMessage: string;
  onRetrySfu: () => void;
  onFallbackToWebRtc?: () => void;
  messages: ChatMessageItem[];
  chatError: string;
  sendingMessage: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onLeave: () => Promise<void>;
  onEndForAll: () => Promise<void>;
  onToggleLock: () => Promise<void>;
  onMuteAll: () => Promise<void>;
  onRemoveParticipant: (targetUserId: string) => Promise<void>;
}

function ConnectedRoomInner({
  meeting,
  currentUserId,
  isFetchingToken,
  sfuStatusMessage,
  onRetrySfu,
  onFallbackToWebRtc,
  messages,
  chatError,
  sendingMessage,
  onSendMessage,
  onLeave,
  onEndForAll,
  onToggleLock,
  onMuteAll,
  onRemoveParticipant,
  roomConnectionError,
  hasToken,
}: Omit<ActiveRoomWorkspaceProps, "serverUrl" | "token"> & {
  roomConnectionError: string;
  hasToken: boolean;
}) {
  const room = useRoomContext();
  const connectionState = useConnectionState(room);
  const liveParticipants = useParticipants({ room });
  const { canPlayAudio, startAudio } = useAudioPlayback(room);

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [sideTab, setSideTab] = useState<SidePanelTab>(null);
  const [mediaError, setMediaError] = useState("");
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

  const isHost = meeting.hostId === currentUserId;

  async function handleCopyInvite() {
    await navigator.clipboard.writeText(meeting.inviteLink);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  }

  async function handleLeaveRoom() {
    await room.disconnect(true).catch(() => null);
    await onLeave();
  }

  async function handleEndMeeting() {
    await room.disconnect(true).catch(() => null);
    await onEndForAll();
  }

  const isConnectingState =
    connectionState === ConnectionState.Connecting ||
    (isFetchingToken && !hasToken);

  const connectionLabel =
    connectionState === ConnectionState.Connected
      ? "LiveKit SFU Connected"
      : connectionState === ConnectionState.Reconnecting ||
          connectionState === ConnectionState.SignalReconnecting
        ? "Reconnecting..."
        : isConnectingState
          ? "Connecting SFU..."
          : sfuStatusMessage || roomConnectionError
            ? "SFU Attention Needed"
            : "SFU Disconnected";

  const statusTone =
    connectionState === ConnectionState.Connected
      ? "bg-[#08BFA8]/20 text-[#08BFA8]"
      : isConnectingState ||
          connectionState === ConnectionState.Reconnecting ||
          connectionState === ConnectionState.SignalReconnecting
        ? "bg-[#FFBF32]/20 text-[#FFBF32]"
        : "bg-red-500/20 text-red-200";

  const liveMembers = liveParticipants.map((lp) => ({
    userId: lp.identity.split(":")[0],
    displayName: lp.name || "Participant",
    micEnabled: lp.isMicrophoneEnabled,
    camEnabled: lp.isCameraEnabled,
  }));

  return (
    <div className="flex min-h-screen flex-col bg-[#061A14] text-[#FFF8E9]">
      <RoomAudioRenderer />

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
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusTone}`}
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
                onClick={() => void onMuteAll()}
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
                onClick={() => void handleEndMeeting()}
                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                End Call
              </button>
            </>
          )}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
        <main className="flex flex-1 flex-col justify-between gap-3">
          {(roomConnectionError || sfuStatusMessage) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FFBF32]/40 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]/90">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFBF32]" />
                <span>{roomConnectionError || sfuStatusMessage}</span>
              </div>
              <div className="flex items-center gap-2">
                {onFallbackToWebRtc && (
                  <button
                    type="button"
                    onClick={onFallbackToWebRtc}
                    className="shrink-0 rounded-full bg-[#08BFA8] px-3 py-1.5 font-bold text-[#003B2B] hover:bg-[#07a994]"
                  >
                    Switch to Meet WebRTC
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRetrySfu}
                  className="shrink-0 rounded-full bg-[#FFBF32] px-3 py-1.5 font-bold text-[#003B2B] hover:bg-[#f2b122]"
                >
                  Retry SFU
                </button>
              </div>
            </div>
          )}

          {!canPlayAudio && connectionState === ConnectionState.Connected && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FFBF32]/40 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]">
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#FFBF32]" />
                Click Enable Audio to hear other participants.
              </span>
              <button
                type="button"
                onClick={() => void startAudio()}
                className="rounded-full bg-[#FFBF32] px-3 py-1 font-bold text-[#003B2B]"
              >
                Enable Audio
              </button>
            </div>
          )}

          {mediaError && (
            <div
              role="alert"
              className="rounded-xl border border-[#FFBF32]/40 bg-[#FFBF32]/15 px-4 py-2.5 text-xs font-medium text-[#FFBF32]"
            >
              {mediaError}
            </div>
          )}

          <ParticipantGrid
            hostId={meeting.hostId}
            meetingCode={meeting.meetingCode}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#003B2B] px-4 py-2">
            <div className="hidden items-center gap-2 text-xs font-medium text-[#FFF8E9]/80 md:flex">
              <span>{clock}</span>
              <span className="text-white/30">|</span>
              <span className="font-mono">{meeting.meetingCode}</span>
            </div>

            <MediaControlDock
              connectionState={connectionState}
              onError={setMediaError}
              onLeave={handleLeaveRoom}
            />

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
                className={`inline-flex h-10 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors ${
                  sideTab === "participants"
                    ? "bg-[#FFBF32] text-[#003B2B]"
                    : "text-[#FFF8E9]/80 hover:bg-white/10"
                }`}
              >
                <Users className="h-4 w-4" />
                <span>{Math.max(liveMembers.length, 1)}</span>
              </button>
              <button
                type="button"
                onClick={() => setSideTab((t) => (t === "chat" ? null : "chat"))}
                title="Chat"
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

export function ActiveRoomWorkspace({
  serverUrl,
  token,
  ...rest
}: ActiveRoomWorkspaceProps) {
  const [roomConnectionError, setRoomConnectionError] = useState("");
  const shouldConnect = Boolean(serverUrl && token);

  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={shouldConnect}
      audio={false}
      video={false}
      options={{
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          simulcast: true,
          videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
        },
      }}
      onError={(error) => {
        const msg = error?.message || "LiveKit connection error.";
        setRoomConnectionError(
          /invalid token/i.test(msg)
            ? "LiveKit rejected the participant token. You can switch immediately to built-in Meet WebRTC or fix LIVEKIT_API_SECRET in .env."
            : msg,
        );
      }}
      onDisconnected={(reason) => {
        if (
          reason !== undefined &&
          reason !== DisconnectReason.CLIENT_INITIATED
        ) {
          setRoomConnectionError(
            `Disconnected from LiveKit room (${DisconnectReason[reason] ?? reason}).`,
          );
        }
      }}
      onMediaDeviceFailure={(failure) => {
        setRoomConnectionError(
          `Media device failure${failure ? `: ${failure}` : ""}. Check browser camera and microphone permissions.`,
        );
      }}
    >
      <ConnectedRoomInner
        {...rest}
        hasToken={shouldConnect}
        roomConnectionError={roomConnectionError}
      />
    </LiveKitRoom>
  );
}
