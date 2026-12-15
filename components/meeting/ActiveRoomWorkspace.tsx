"use client";

import React, { useState } from "react";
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
  Radio,
  Send,
  Trash2,
  Unlock,
  Users,
  Volume2,
} from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";
import { MediaControlDock } from "@/components/meeting/MediaControlDock";
import { ParticipantGrid } from "@/components/meeting/ParticipantGrid";
import type { ChatMessageItem, MeetingItem } from "@/lib/meetings";

interface ActiveRoomWorkspaceProps {
  meeting: MeetingItem;
  currentUserId: string;
  serverUrl: string | undefined;
  token: string | undefined;
  sfuStatusMessage: string;
  messages: ChatMessageItem[];
  chatError: string;
  sendingMessage: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onLeave: () => Promise<void>;
  onEndForAll: () => Promise<void>;
  onToggleLock: () => Promise<void>;
  onRemoveParticipant: (targetUserId: string) => Promise<void>;
}

function ConnectedRoomInner({
  meeting,
  currentUserId,
  sfuStatusMessage,
  messages,
  chatError,
  sendingMessage,
  onSendMessage,
  onLeave,
  onEndForAll,
  onToggleLock,
  onRemoveParticipant,
  roomConnectionError,
}: Omit<ActiveRoomWorkspaceProps, "serverUrl" | "token"> & {
  roomConnectionError: string;
}) {
  const room = useRoomContext();
  const connectionState = useConnectionState(room);
  const liveParticipants = useParticipants({ room });
  const { canPlayAudio, startAudio } = useAudioPlayback(room);

  const [copiedInvite, setCopiedInvite] = useState(false);
  const [sideTab, setSideTab] = useState<"chat" | "participants">("chat");
  const [chatInput, setChatInput] = useState("");
  const [mediaError, setMediaError] = useState("");

  const isHost = meeting.hostId === currentUserId;
  const dbParticipants = meeting.participants ?? [];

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

  async function handleChatSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    await onSendMessage(trimmed);
    setChatInput("");
  }

  const connectionLabel =
    connectionState === ConnectionState.Connected
      ? "LiveKit SFU Connected"
      : connectionState === ConnectionState.Reconnecting ||
          connectionState === ConnectionState.SignalReconnecting
        ? "Reconnecting..."
        : connectionState === ConnectionState.Connecting
          ? "Connecting SFU..."
          : "SFU Disconnected";

  const statusTone =
    connectionState === ConnectionState.Connected
      ? "bg-[#08BFA8]/20 text-[#08BFA8]"
      : connectionState === ConnectionState.Connecting ||
          connectionState === ConnectionState.Reconnecting ||
          connectionState === ConnectionState.SignalReconnecting
        ? "bg-[#FFBF32]/20 text-[#FFBF32]"
        : "bg-red-500/20 text-red-200";

  return (
    <div className="flex min-h-screen flex-col bg-[#00271C] text-[#FFF8E9]">
      {/* Subscribes and renders audio for all remote microphones & screen-share audio */}
      <RoomAudioRenderer />

      {/* Room Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#003B2B] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" aria-label="HIDHO Dashboard">
            <HidhoLogo variant="light" size="sm" />
          </Link>
          <div className="h-6 w-px bg-white/15" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm font-bold text-[#FFF8E9] sm:text-base">
                {meeting.title}
              </h1>
              <span className="rounded-full bg-[#08BFA8]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#08BFA8]">
                {meeting.status}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusTone}`}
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
            <p className="font-mono text-[11px] text-[#FFF8E9]/65">
              Code: {meeting.meetingCode} • Live participants:{" "}
              {liveParticipants.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-white/20"
          >
            {copiedInvite ? (
              <Check className="h-3.5 w-3.5 text-[#08BFA8]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copiedInvite ? "Link Copied" : "Copy Invite"}
          </button>

          {isHost && (
            <>
              <button
                type="button"
                onClick={() => void onToggleLock()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#FFF8E9] hover:bg-white/20"
              >
                {meeting.isLocked ? (
                  <Unlock className="h-3.5 w-3.5 text-[#FFBF32]" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[#FFBF32]" />
                )}
                {meeting.isLocked ? "Unlock" : "Lock Room"}
              </button>
              <button
                type="button"
                onClick={() => void handleEndMeeting()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                End for All
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Content: Stage + Side Panel */}
      <div className="grid flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <section className="flex flex-col justify-between gap-4 lg:col-span-8 xl:col-span-9">
          {(roomConnectionError || sfuStatusMessage) && (
            <div className="flex items-start gap-2 rounded-xl border border-[#FFBF32]/40 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]/90">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#FFBF32]" />
              <span>{roomConnectionError || sfuStatusMessage}</span>
            </div>
          )}

          {!canPlayAudio && connectionState === ConnectionState.Connected && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#FFBF32]/40 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]">
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#FFBF32]" />
                Browser autoplay blocked remote audio. Click to hear other
                participants.
              </span>
              <button
                type="button"
                onClick={() => void startAudio()}
                className="rounded-lg bg-[#FFBF32] px-3 py-1.5 font-bold text-[#003B2B]"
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

          <MediaControlDock
            connectionState={connectionState}
            onError={setMediaError}
            onLeave={handleLeaveRoom}
          />
        </section>

        {/* Side Panel: Live Chat & Participants */}
        <aside className="flex flex-col rounded-3xl border border-white/10 bg-[#003B2B] p-4 lg:col-span-4 xl:col-span-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#00271C] p-1">
            <button
              type="button"
              onClick={() => setSideTab("chat")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                sideTab === "chat"
                  ? "bg-[#FFBF32] text-[#003B2B]"
                  : "text-[#FFF8E9]/75 hover:text-[#FFF8E9]"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Chat ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setSideTab("participants")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                sideTab === "participants"
                  ? "bg-[#FFBF32] text-[#003B2B]"
                  : "text-[#FFF8E9]/75 hover:text-[#FFF8E9]"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              People ({Math.max(liveParticipants.length, dbParticipants.length)})
            </button>
          </div>

          {sideTab === "chat" ? (
            <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
              <div className="max-h-[420px] flex-1 space-y-2.5 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#FFF8E9]/55">
                    {chatError ||
                      "No messages yet. Say hello to start the conversation."}
                  </p>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-white/10 bg-[#00271C] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#FFF8E9]/60">
                        <span className="font-bold text-[#08BFA8]">
                          {msg.senderName || "Participant"}
                        </span>
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[#FFF8E9]/90">
                        {msg.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={(e) => void handleChatSubmit(e)}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={2000}
                  className="flex-1 rounded-xl border border-white/15 bg-[#00271C] px-3 py-2 text-xs text-[#FFF8E9] placeholder:text-[#FFF8E9]/45 focus:border-[#08BFA8] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingMessage || !chatInput.trim()}
                  aria-label="Send chat message"
                  className="inline-flex items-center justify-center rounded-xl bg-[#08BFA8] p-2.5 text-[#003B2B] hover:bg-[#07a994] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-3 space-y-2 overflow-y-auto">
              {dbParticipants.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#FFF8E9]/55">
                  No participants recorded yet.
                </p>
              ) : (
                dbParticipants.map((p) => {
                  const isLiveInRoom = liveParticipants.some(
                    (lp) => lp.identity.split(":")[0] === p.userId,
                  );
                  return (
                    <div
                      key={p.userId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#00271C] px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#FFF8E9]">
                          {p.displayName || "Participant"}
                          {p.userId === currentUserId ? " (You)" : ""}
                        </p>
                        <p className="text-[10px] uppercase tracking-wider text-[#08BFA8]">
                          {p.role} •{" "}
                          {isLiveInRoom
                            ? "Live in Room"
                            : p.leftAt
                              ? "Left"
                              : "Joined"}
                        </p>
                      </div>
                      {isHost && p.userId !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => void onRemoveParticipant(p.userId)}
                          title="Remove participant"
                          className="rounded-lg bg-red-500/20 p-1.5 text-red-300 hover:bg-red-500/35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </aside>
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
            ? "LiveKit rejected the participant token. Verify LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET belong to the same LiveKit Cloud project in .env and restart the backend."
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
        roomConnectionError={roomConnectionError}
      />
    </LiveKitRoom>
  );
}
