"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { ActiveRoomWorkspace } from "@/components/meeting/ActiveRoomWorkspace";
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

  const [livekitUrl, setLivekitUrl] = useState<string | undefined>(undefined);
  const [livekitToken, setLivekitToken] = useState<string | undefined>(
    undefined,
  );
  const [sfuStatusMessage, setSfuStatusMessage] = useState("");

  const chatRefreshInProgress = useRef(false);
  const tokenLoadedForRoomRef = useRef<string | null>(null);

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
        // If user navigated directly via shared link before joining, join cleanly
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

      setMeeting(details);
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
  }, [accessToken, loadChatMessages, meetingId, profile]);

  useEffect(() => {
    if (!authLoading && profile) {
      const timer = window.setTimeout(() => {
        void loadRoomData();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [authLoading, loadRoomData, profile]);

  // Fetch server-signed LiveKit access token once meeting membership is confirmed
  useEffect(() => {
    const resolvedMeetingId = meeting?.id;
    if (
      !resolvedMeetingId ||
      !accessToken ||
      tokenLoadedForRoomRef.current === resolvedMeetingId
    ) {
      return;
    }

    tokenLoadedForRoomRef.current = resolvedMeetingId;
    let cancelled = false;

    async function fetchToken(roomId: string, authToken: string) {
      try {
        const clientId = getOrCreateClientSessionId();
        const resp = await getLiveKitTokenRequest(roomId, authToken, clientId);
        if (cancelled) return;

        if (!resp.configured || !resp.url || !resp.token) {
          setSfuStatusMessage(
            "LiveKit is not configured on the backend. Add LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET to .env and restart the backend.",
          );
          return;
        }

        if (resp.roomName !== roomId) {
          setSfuStatusMessage(
            "Received a LiveKit token for a mismatched room.",
          );
          return;
        }

        setLivekitUrl(resolveLiveKitUrl(resp.url));
        setLivekitToken(resp.token);
        setSfuStatusMessage("");
      } catch (err) {
        if (!cancelled) {
          tokenLoadedForRoomRef.current = null;
          setSfuStatusMessage(
            err instanceof Error
              ? err.message
              : "Failed to obtain LiveKit participant token.",
          );
        }
      }
    }

    void fetchToken(resolvedMeetingId, accessToken);

    return () => {
      cancelled = true;
    };
  }, [accessToken, meeting?.id]);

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
      setMeeting(updated);
    } catch (err) {
      setSfuStatusMessage(
        err instanceof Error ? err.message : "Failed to toggle meeting lock.",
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
      <div className="flex min-h-screen items-center justify-center bg-[#00271C] text-[#FFF8E9]">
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

  return (
    <ActiveRoomWorkspace
      meeting={meeting}
      currentUserId={profile.id}
      serverUrl={livekitUrl}
      token={livekitToken}
      sfuStatusMessage={sfuStatusMessage}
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

export default function MeetingRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#00271C] text-sm text-[#FFF8E9]">
          Entering HIDHO meeting room...
        </div>
      }
    >
      <MeetingRoomContent />
    </Suspense>
  );
}
