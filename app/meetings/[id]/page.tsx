"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { ActiveRoomWorkspace } from "@/components/meeting/ActiveRoomWorkspace";
import { WebRtcRoomWorkspace } from "@/components/meeting/WebRtcRoomWorkspace";
import { resolveLiveKitUrl } from "@/lib/api";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import {
  endMeetingRequest,
  getLiveKitTokenRequest,
  getMeetingDetailsRequest,
  getOrCreateClientSessionId,
  joinMeetingRequest,
  leaveMeetingRequest,
  listChatMessagesRequest,
  lockMeetingRequest,
  muteAllParticipantsRequest,
  removeParticipantRequest,
  sendChatMessageRequest,
  type ChatMessageItem,
  type MeetingItem,
} from "@/lib/meetings";
import { createClient } from "@/utils/supabase/client";

function MeetingRoomContent() {
  const params = useParams<{ id: string }>();
  const meetingId = params?.id ?? "";
  const router = useRouter();

  const { profile, accessToken, loading: authLoading } = useAuthProfile({
    redirectIfUnauthenticated: true,
  });

  const [meeting, setMeeting] = useState<MeetingItem | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [chatError, setChatError] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  const [engineMode, setEngineMode] = useState<
    "resolving" | "livekit" | "webrtc"
  >("resolving");
  const [webrtcReason, setWebrtcReason] = useState<
    "not_configured" | "masked_secret" | undefined
  >(undefined);
  const [livekitUrl, setLivekitUrl] = useState<string | undefined>(undefined);
  const [livekitToken, setLivekitToken] = useState<string | undefined>(
    undefined,
  );
  const [fetchingToken, setFetchingToken] = useState(false);
  const [tokenRetryNonce, setTokenRetryNonce] = useState(0);
  const [sfuStatusMessage, setSfuStatusMessage] = useState("");
  const [sessionId] = useState(() => getOrCreateClientSessionId());

  const chatRefreshInProgress = useRef(false);
  const meetingRef = useRef<MeetingItem | null>(null);

  const updateMeetingIfChanged = useCallback((next: MeetingItem) => {
    const prev = meetingRef.current;
    if (
      prev &&
      prev.id === next.id &&
      prev.status === next.status &&
      prev.isLocked === next.isLocked &&
      prev.title === next.title &&
      prev.updatedAt === next.updatedAt &&
      JSON.stringify(prev.participants ?? []) ===
        JSON.stringify(next.participants ?? [])
    ) {
      return;
    }
    meetingRef.current = next;
    setMeeting(next);
  }, []);

  const loadChatMessages = useCallback(
    async (chatMeetingId: string) => {
      if (!accessToken || chatRefreshInProgress.current) return;
      chatRefreshInProgress.current = true;
      try {
        const chatHistory = await listChatMessagesRequest(
          chatMeetingId,
          accessToken,
        );
        setMessages(chatHistory);
        setChatError("");
      } catch (err) {
        setChatError(
          err instanceof Error
            ? err.message
            : "Could not refresh chat messages.",
        );
      } finally {
        chatRefreshInProgress.current = false;
      }
    },
    [accessToken],
  );

  const loadRoomData = useCallback(async () => {
    if (!meetingId || !profile) return;
    try {
      let details: MeetingItem;
      try {
        details = await getMeetingDetailsRequest(meetingId, accessToken);
      } catch (err) {
        if (
          err instanceof Error &&
          /join this meeting/i.test(err.message)
        ) {
          details = await joinMeetingRequest(
            meetingId,
            accessToken,
            profile.id,
          );
        } else {
          throw err;
        }
      }

      updateMeetingIfChanged(details);
      setRoomError("");
      if (accessToken) {
        await loadChatMessages(details.id);
      }
    } catch (err) {
      setRoomError(
        err instanceof Error ? err.message : "Could not load meeting room.",
      );
    } finally {
      setLoadingRoom(false);
    }
  }, [accessToken, loadChatMessages, meetingId, profile, updateMeetingIfChanged]);

  useEffect(() => {
    if (!authLoading && profile) {
      const timer = window.setTimeout(() => {
        void loadRoomData();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [authLoading, loadRoomData, profile]);

  // Resolve media engine: LiveKit SFU if configured & valid, otherwise Google Meet-style WebRTC
  useEffect(() => {
    const resolvedMeetingId = meeting?.id;
    if (!resolvedMeetingId || !accessToken || engineMode === "webrtc") {
      return;
    }
    if (engineMode === "livekit" && livekitToken) {
      return;
    }

    let cancelled = false;

    async function resolveEngine(roomId: string, authToken: string) {
      setFetchingToken(true);
      try {
        const resp = await getLiveKitTokenRequest(
          roomId,
          authToken,
          sessionId,
        );
        if (cancelled) return;

        if (
          resp.mode === "webrtc" ||
          !resp.configured ||
          !resp.url ||
          !resp.token
        ) {
          setWebrtcReason(resp.reason);
          setEngineMode("webrtc");
          return;
        }

        if (resp.roomName !== roomId) {
          setWebrtcReason("not_configured");
          setEngineMode("webrtc");
          return;
        }

        setLivekitUrl(resolveLiveKitUrl(resp.url));
        setLivekitToken(resp.token);
        setSfuStatusMessage("");
        setEngineMode("livekit");
      } catch {
        if (!cancelled) {
          // If backend token endpoint is unreachable or errored, keep room usable via Meet WebRTC
          setWebrtcReason("not_configured");
          setEngineMode("webrtc");
        }
      } finally {
        if (!cancelled) {
          setFetchingToken(false);
        }
      }
    }

    const timer = window.setTimeout(() => {
      void resolveEngine(resolvedMeetingId, accessToken);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    accessToken,
    engineMode,
    livekitToken,
    meeting?.id,
    sessionId,
    tokenRetryNonce,
  ]);

  // Real-time chat & meeting state updates via Supabase Realtime
  useEffect(() => {
    if (!meeting?.id) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`meeting-room-${meeting.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_messages",
          filter: `meeting_id=eq.${meeting.id}`,
        },
        () => {
          void loadChatMessages(meeting.id);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "meeting_participants",
          filter: `meeting_id=eq.${meeting.id}`,
        },
        () => {
          void loadRoomData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "meetings",
          filter: `id=eq.${meeting.id}`,
        },
        () => {
          void loadRoomData();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadChatMessages, loadRoomData, meeting?.id]);

  useEffect(() => {
    if (!meeting?.id || !accessToken) return;
    const chatTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadChatMessages(meeting.id);
      }
    }, 3000);
    const roomTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadRoomData();
      }
    }, 5000);
    return () => {
      window.clearInterval(chatTimer);
      window.clearInterval(roomTimer);
    };
  }, [accessToken, loadChatMessages, loadRoomData, meeting?.id]);

  async function handleSendMessage(content: string) {
    if (!meeting) return;
    setSendingMessage(true);
    try {
      const sent = await sendChatMessageRequest(
        meeting.id,
        content,
        accessToken,
      );
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
      );
      setChatError("");
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : "Failed to send message.",
      );
    } finally {
      setSendingMessage(false);
    }
  }

  async function handleLeave() {
    if (meeting) {
      await leaveMeetingRequest(meeting.id, accessToken);
    }
    router.push("/dashboard");
  }

  async function handleEndForAll() {
    if (!meeting) return;
    try {
      await endMeetingRequest(meeting.id, accessToken);
      router.push("/dashboard");
    } catch (err) {
      setRoomError(
        err instanceof Error ? err.message : "Failed to end meeting.",
      );
    }
  }

  async function handleToggleLock() {
    if (!meeting) return;
    try {
      const updated = await lockMeetingRequest(
        meeting.id,
        !meeting.isLocked,
        accessToken,
      );
      updateMeetingIfChanged(updated);
    } catch (err) {
      setSfuStatusMessage(
        err instanceof Error ? err.message : "Failed to toggle meeting lock.",
      );
    }
  }

  async function handleMuteAll() {
    if (!meeting) return;
    try {
      await muteAllParticipantsRequest(meeting.id, accessToken);
    } catch (err) {
      setSfuStatusMessage(
        err instanceof Error ? err.message : "Failed to mute all participants.",
      );
    }
  }

  async function handleRemoveParticipant(targetUserId: string) {
    if (!meeting) return;
    try {
      await removeParticipantRequest(meeting.id, targetUserId, accessToken);
      await loadRoomData();
    } catch (err) {
      setSfuStatusMessage(
        err instanceof Error ? err.message : "Failed to remove participant.",
      );
    }
  }

  if (authLoading || loadingRoom) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#061A14] text-[#FFF8E9]">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#08BFA8]" />
          Entering HIDHO meeting room...
        </div>
      </div>
    );
  }

  if (roomError || !meeting || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF8E9] px-4 text-center text-[#003B2B]">
        <div className="max-w-md rounded-3xl border border-[#003B2B]/15 bg-white p-8 shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-4 text-xl font-extrabold">
            Unable to open meeting room
          </h1>
          <p className="mt-2 text-sm text-[#003B2B]/75">
            {roomError || "This meeting could not be found."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#003B2B] px-4 py-2.5 text-sm font-semibold text-[#FFF8E9]"
            >
              Dashboard
            </Link>
            <Link
              href="/join"
              className="rounded-xl border border-[#003B2B]/20 px-4 py-2.5 text-sm font-semibold text-[#003B2B]"
            >
              Try Another Code
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (engineMode === "webrtc") {
    return (
      <WebRtcRoomWorkspace
        meeting={meeting}
        currentUserId={profile.id}
        currentDisplayName={
          profile.displayName || profile.email || "HIDHO Participant"
        }
        sessionId={sessionId}
        engineReason={webrtcReason}
        messages={messages}
        chatError={chatError}
        sendingMessage={sendingMessage}
        onSendMessage={handleSendMessage}
        onLeave={handleLeave}
        onEndForAll={handleEndForAll}
        onToggleLock={handleToggleLock}
        onRemoveParticipant={handleRemoveParticipant}
      />
    );
  }

  return (
    <ActiveRoomWorkspace
      meeting={meeting}
      currentUserId={profile.id}
      serverUrl={livekitUrl}
      token={livekitToken}
      isFetchingToken={fetchingToken || engineMode === "resolving"}
      sfuStatusMessage={sfuStatusMessage}
      onRetrySfu={() => {
        setLivekitToken(undefined);
        setSfuStatusMessage("");
        setEngineMode("resolving");
        setTokenRetryNonce((n) => n + 1);
      }}
      onFallbackToWebRtc={() => {
        setEngineMode("webrtc");
      }}
      messages={messages}
      chatError={chatError}
      sendingMessage={sendingMessage}
      onSendMessage={handleSendMessage}
      onLeave={handleLeave}
      onEndForAll={handleEndForAll}
      onToggleLock={handleToggleLock}
      onMuteAll={handleMuteAll}
      onRemoveParticipant={handleRemoveParticipant}
    />
  );
}

export default function MeetingRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#061A14] text-sm text-[#FFF8E9]">
          Entering HIDHO meeting room...
        </div>
      }
    >
      <MeetingRoomContent />
    </Suspense>
  );
}
