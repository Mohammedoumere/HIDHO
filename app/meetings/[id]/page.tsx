"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type RemoteParticipant,
  type RemoteTrack,
  type RemoteTrackPublication,
} from "livekit-client";
import {
  Check,
  Copy,
  Info,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  Send,
  ShieldAlert,
  Trash2,
  Unlock,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import { HidhoLogo } from "@/components/brand/HidhoLogo";
import { resolveLiveKitUrl } from "@/lib/api";
import { useAuthProfile } from "@/lib/hooks/useAuthProfile";
import {
  endMeetingRequest,
  getLiveKitTokenRequest,
  getMeetingDetailsRequest,
  leaveMeetingRequest,
  listChatMessagesRequest,
  lockMeetingRequest,
  removeParticipantRequest,
  sendChatMessageRequest,
  type ChatMessageItem,
  type MeetingItem,
} from "@/lib/meetings";
import { createClient } from "@/utils/supabase/client";

interface RemoteMediaTile {
  participantIdentity: string;
  participantName: string;
  cameraTrack: RemoteTrack | null;
  screenTrack: RemoteTrack | null;
  audioMuted: boolean;
  isSpeaking: boolean;
}

function RemoteTrackVideo({ track }: { track: RemoteTrack }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      className="h-full w-full object-cover"
    />
  );
}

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
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Side drawer state
  const [sideTab, setSideTab] = useState<"chat" | "participants">("chat");
  const [chatInput, setChatInput] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatError, setChatError] = useState("");
  const chatRefreshInProgress = useRef(false);

  // LiveKit SFU & Local media state
  const [sfuState, setSfuState] = useState<
    "checking" | "connected" | "reconnecting" | "not_configured" | "error"
  >("checking");
  const [sfuNote, setSfuNote] = useState("");
  const [remoteTiles, setRemoteTiles] = useState<RemoteMediaTile[]>([]);

  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [screenEnabled, setScreenEnabled] = useState(false);
  const [mediaError, setMediaError] = useState("");

  const roomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const stopAllMedia = useCallback(async () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;

    if (roomRef.current) {
      await roomRef.current.disconnect(true).catch(() => null);
      roomRef.current = null;
    }

    setMicEnabled(false);
    setCamEnabled(false);
    setScreenEnabled(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopAllMedia();
    };
  }, [stopAllMedia]);

  const syncRemoteParticipants = useCallback((room: Room) => {
    const activeSpeakerIds = new Set(
      room.activeSpeakers.map((speaker) => speaker.identity),
    );
    const nextTiles: RemoteMediaTile[] = [];

    room.remoteParticipants.forEach((rp: RemoteParticipant) => {
      let cameraTrack: RemoteTrack | null = null;
      let screenTrack: RemoteTrack | null = null;
      let audioMuted = true;

      rp.trackPublications.forEach((pub: RemoteTrackPublication) => {
        if (pub.source === Track.Source.Camera && pub.track) {
          cameraTrack = pub.track;
        } else if (pub.source === Track.Source.ScreenShare && pub.track) {
          screenTrack = pub.track;
        } else if (pub.source === Track.Source.Microphone) {
          audioMuted = pub.isMuted;
        }
      });

      nextTiles.push({
        participantIdentity: rp.identity,
        participantName: rp.name || "Participant",
        cameraTrack,
        screenTrack,
        audioMuted,
        isSpeaking: activeSpeakerIds.has(rp.identity),
      });
    });

    setRemoteTiles(nextTiles);
  }, []);

  const loadChatMessages = useCallback(async (chatMeetingId: string) => {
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
        err instanceof Error ? err.message : "Could not refresh chat messages.",
      );
    } finally {
      chatRefreshInProgress.current = false;
    }
  }, [accessToken]);

  const loadRoomData = useCallback(async () => {
    if (!meetingId || !profile) return;
    try {
      const details = await getMeetingDetailsRequest(meetingId, accessToken);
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
      void loadRoomData();
    }
  }, [authLoading, loadRoomData, profile]);

  // Connect to LiveKit SFU room when configured on backend
  useEffect(() => {
    const meetingRoomId = meeting?.id;
    if (!meetingRoomId || !accessToken || roomRef.current) return;

    let cancelled = false;

    async function connectLiveKit(roomId: string, token: string) {
      try {
        const tokenResp = await getLiveKitTokenRequest(
          roomId,
          token,
        );

        if (cancelled) return;

        if (!tokenResp.configured || !tokenResp.url || !tokenResp.token) {
          setSfuState("not_configured");
          setSfuNote(
            "LiveKit is not configured. Your camera and screen are only previewed on this device; other participants cannot see or hear them. Configure LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in the backend environment, then restart the backend. For HTTPS tunnels or participants on different networks, use a reachable LiveKit Cloud wss:// URL.",
          );
          return;
        }

        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
        });

        room.on(RoomEvent.ConnectionStateChanged, (state) => {
          if (state === ConnectionState.Connected) {
            setSfuState("connected");
            setSfuNote("");
          } else if (
            state === ConnectionState.Reconnecting ||
            state === ConnectionState.SignalReconnecting
          ) {
            setSfuState("reconnecting");
          }
        });

        room.on(RoomEvent.ParticipantConnected, () =>
          syncRemoteParticipants(room),
        );
        room.on(RoomEvent.ParticipantDisconnected, () =>
          syncRemoteParticipants(room),
        );
        room.on(RoomEvent.ActiveSpeakersChanged, () =>
          syncRemoteParticipants(room),
        );
        room.on(RoomEvent.TrackMuted, () => syncRemoteParticipants(room));
        room.on(RoomEvent.TrackUnmuted, () => syncRemoteParticipants(room));
        room.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
            const el = track.attach();
            audioContainerRef.current.appendChild(el);
          }
          syncRemoteParticipants(room);
        });
        room.on(RoomEvent.TrackUnsubscribed, (track) => {
          track.detach().forEach((el) => el.remove());
          syncRemoteParticipants(room);
        });

        const wsUrl = resolveLiveKitUrl(tokenResp.url);
        await room.connect(wsUrl, tokenResp.token);

        if (cancelled) {
          await room.disconnect(true);
          return;
        }

        roomRef.current = room;
        setSfuState("connected");
        syncRemoteParticipants(room);
      } catch (err) {
        if (!cancelled) {
          setSfuState("error");
          const errorMessage =
            err instanceof Error ? err.message : "Unknown connection error.";
          setSfuNote(
            /invalid token/i.test(errorMessage)
              ? "LiveKit rejected the participant token. Verify LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET all come from the same LiveKit Cloud project, update them in the root .env, and restart the backend."
              : `LiveKit connection failed: ${errorMessage}`,
          );
        }
      }
    }

    void connectLiveKit(meetingRoomId, accessToken);

    return () => {
      cancelled = true;
    };
  }, [accessToken, meeting?.id, syncRemoteParticipants]);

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

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadChatMessages(meeting.id);
      }
    }, 3000);

    return () => window.clearInterval(intervalId);
  }, [accessToken, loadChatMessages, meeting?.id]);

  useEffect(() => {
    if (!meeting?.id) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadRoomData();
      }
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [loadRoomData, meeting?.id]);

  async function toggleMedia(kind: "audio" | "video") {
    setMediaError("");

    // If connected to LiveKit SFU, publish/unpublish tracks directly via LiveKit
    if (roomRef.current && sfuState === "connected") {
      try {
        if (kind === "audio") {
          const next = !micEnabled;
          await roomRef.current.localParticipant.setMicrophoneEnabled(next);
          setMicEnabled(next);
        } else {
          const next = !camEnabled;
          const pub = await roomRef.current.localParticipant.setTrackEnabled(
            Track.Source.Camera,
            next,
          );
          if (next && pub?.track && localVideoRef.current) {
            pub.track.attach(localVideoRef.current);
          } else if (!next && localVideoRef.current) {
            pub?.track?.detach(localVideoRef.current);
          }
          setCamEnabled(next);
        }
        return;
      } catch {
        setMediaError(
          "Camera or microphone permission was denied, or HTTPS is required on non-localhost wireless origins.",
        );
        return;
      }
    }

    // Fallback: local browser media preview when LiveKit is not yet configured
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError(
        "Browser media capture is blocked on insecure HTTP network origins. Use localhost or HTTPS.",
      );
      return;
    }

    try {
      if (!localStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: kind === "video",
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        setMicEnabled(stream.getAudioTracks().some((t) => t.enabled));
        setCamEnabled(stream.getVideoTracks().some((t) => t.enabled));
        return;
      }

      if (kind === "audio") {
        const audioTracks = localStreamRef.current.getAudioTracks();
        if (audioTracks.length === 0) {
          const extra = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          extra
            .getAudioTracks()
            .forEach((t) => localStreamRef.current?.addTrack(t));
          setMicEnabled(true);
        } else {
          const next = !micEnabled;
          audioTracks.forEach((t) => {
            t.enabled = next;
          });
          setMicEnabled(next);
        }
      } else {
        const videoTracks = localStreamRef.current.getVideoTracks();
        if (videoTracks.length === 0) {
          const extra = await navigator.mediaDevices.getUserMedia({
            video: true,
          });
          extra
            .getVideoTracks()
            .forEach((t) => localStreamRef.current?.addTrack(t));
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = localStreamRef.current;
          }
          setCamEnabled(true);
        } else {
          const next = !camEnabled;
          videoTracks.forEach((t) => {
            t.enabled = next;
          });
          setCamEnabled(next);
        }
      }
    } catch {
      setMediaError(
        "Camera or microphone permission was denied or no device was found.",
      );
    }
  }

  async function toggleScreenShare() {
    setMediaError("");

    if (roomRef.current && sfuState === "connected") {
      try {
        const next = !screenEnabled;
        const pub = await roomRef.current.localParticipant.setTrackEnabled(
          Track.Source.ScreenShare,
          next,
        );
        if (next && pub?.track && screenVideoRef.current) {
          pub.track.attach(screenVideoRef.current);
        } else if (!next && screenVideoRef.current) {
          pub?.track?.detach(screenVideoRef.current);
        }
        setScreenEnabled(next);
        return;
      } catch {
        setMediaError("Screen sharing was cancelled or is unsupported.");
        return;
      }
    }

    if (screenEnabled) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = null;
      }
      setScreenEnabled(false);
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaError("Screen sharing is not supported in this browser.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
      });
      screenStreamRef.current = displayStream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = displayStream;
      }
      setScreenEnabled(true);

      const [firstTrack] = displayStream.getVideoTracks();
      if (firstTrack) {
        firstTrack.onended = () => {
          screenStreamRef.current = null;
          setScreenEnabled(false);
        };
      }
    } catch {
      setMediaError("Screen sharing was cancelled or blocked.");
    }
  }

  async function handleCopyInvite() {
    if (!meeting) return;
    await navigator.clipboard.writeText(meeting.inviteLink);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  }

  async function handleSendMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!meeting || !chatInput.trim()) return;
    setSendingMessage(true);
    try {
      const sent = await sendChatMessageRequest(
        meeting.id,
        chatInput.trim(),
        accessToken,
      );
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
      );
      setChatInput("");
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
    await stopAllMedia();
    if (meeting) {
      await leaveMeetingRequest(meeting.id, accessToken);
    }
    router.push("/dashboard");
  }

  async function handleEndForAll() {
    if (!meeting) return;
    try {
      await stopAllMedia();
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
      setMediaError(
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
      setMediaError(
        err instanceof Error ? err.message : "Failed to remove participant.",
      );
    }
  }

  const isHost = Boolean(profile && meeting && meeting.hostId === profile.id);
  const participants = meeting?.participants ?? [];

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

  if (roomError || !meeting) {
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
    <div className="flex min-h-screen flex-col bg-[#00271C] text-[#FFF8E9]">
      {/* Hidden container for subscribed remote audio tracks */}
      <div ref={audioContainerRef} className="hidden" />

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
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  sfuState === "connected"
                    ? "bg-[#08BFA8]/20 text-[#08BFA8]"
                    : sfuState === "reconnecting"
                      ? "bg-[#FFBF32]/20 text-[#FFBF32]"
                      : "bg-white/10 text-[#FFF8E9]/70"
                }`}
              >
                <Radio className="h-3 w-3" />
                {sfuState === "connected"
                  ? "LiveKit SFU Connected"
                  : sfuState === "reconnecting"
                    ? "Reconnecting..."
                    : sfuState === "checking"
                      ? "Connecting SFU..."
                      : "Local Preview Mode"}
              </span>
              {meeting.isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFBF32]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFBF32]">
                  <Lock className="h-3 w-3" />
                  Locked
                </span>
              )}
            </div>
            <p className="font-mono text-[11px] text-[#FFF8E9]/65">
              Code: {meeting.meetingCode}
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
                onClick={() => void handleToggleLock()}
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
                onClick={() => void handleEndForAll()}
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
        {/* Video & Screen Stage */}
        <section className="flex flex-col justify-between gap-4 lg:col-span-8 xl:col-span-9">
          {sfuNote && (
            <div className="flex items-start gap-2 rounded-xl border border-[#08BFA8]/30 bg-[#003B2B] px-4 py-2.5 text-xs text-[#FFF8E9]/85">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#08BFA8]" />
              <span>{sfuNote}</span>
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

          <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
            {/* Local Camera Tile */}
            <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#003B2B]">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`h-full w-full object-cover ${
                  camEnabled ? "block" : "hidden"
                }`}
              />
              {!camEnabled && (
                <div className="flex flex-col items-center p-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#08BFA8]/40 bg-[#08BFA8]/15 text-lg font-extrabold text-[#08BFA8]">
                    {(profile?.displayName || profile?.email || "Y")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#FFF8E9]">
                    {profile?.displayName || profile?.email} (You)
                  </p>
                  <p className="mt-1 text-xs text-[#FFF8E9]/60">
                    Click Start Video or Unmute below to enable your devices.
                  </p>
                </div>
              )}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                <span className="rounded-lg bg-black/45 px-2.5 py-1 font-semibold">
                  {profile?.displayName || "You"} {isHost ? "(Host)" : ""}
                </span>
                <span
                  className={`rounded-full p-1.5 ${
                    micEnabled
                      ? "bg-[#08BFA8]/25 text-[#08BFA8]"
                      : "bg-red-500/25 text-red-300"
                  }`}
                >
                  {micEnabled ? (
                    <Mic className="h-3.5 w-3.5" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5" />
                  )}
                </span>
              </div>
            </div>

            {/* Remote Participants OR Local Screen Share */}
            {screenEnabled ? (
              <div className="relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-[#08BFA8]/40 bg-[#003B2B]">
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
                <span className="absolute bottom-3 left-3 rounded-lg bg-black/50 px-2.5 py-1 text-xs font-semibold text-[#08BFA8]">
                  Your Screen Share
                </span>
              </div>
            ) : remoteTiles.length > 0 ? (
              remoteTiles.map((tile) => (
                <div
                  key={tile.participantIdentity}
                  className={`relative flex min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-3xl border bg-[#003B2B] ${
                    tile.isSpeaking
                      ? "border-[#08BFA8] ring-2 ring-[#08BFA8]/40"
                      : "border-white/10"
                  }`}
                >
                  {tile.screenTrack ? (
                    <RemoteTrackVideo track={tile.screenTrack} />
                  ) : tile.cameraTrack ? (
                    <RemoteTrackVideo track={tile.cameraTrack} />
                  ) : (
                    <div className="flex flex-col items-center p-6 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#FFBF32]/40 bg-[#FFBF32]/15 text-base font-extrabold text-[#FFBF32]">
                        {tile.participantName.slice(0, 2).toUpperCase()}
                      </div>
                      <p className="mt-3 text-sm font-bold text-[#FFF8E9]">
                        {tile.participantName}
                      </p>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                    <span className="rounded-lg bg-black/45 px-2.5 py-1 font-semibold">
                      {tile.participantName}
                    </span>
                    <span
                      className={`rounded-full p-1.5 ${
                        tile.audioMuted
                          ? "bg-red-500/25 text-red-300"
                          : "bg-[#08BFA8]/25 text-[#08BFA8]"
                      }`}
                    >
                      {tile.audioMuted ? (
                        <MicOff className="h-3.5 w-3.5" />
                      ) : (
                        <Mic className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#003B2B] p-6 text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8]/15 px-3 py-1 text-xs font-bold text-[#08BFA8]">
                  <Users className="h-3.5 w-3.5" />
                  Waiting for remote participants
                </div>
                <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#FFF8E9]/70">
                  Share the invite link ({meeting.meetingCode}) so others can
                  join this room on desktop or mobile.
                </p>
              </div>
            )}
          </div>

          {chatError && messages.length > 0 && (
            <p role="status" className="text-[11px] text-amber-200">
              Chat refresh failed: {chatError}
            </p>
          )}

          {/* Bottom Media Control Dock */}
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#003B2B] px-4 py-3">
            <button
              type="button"
              onClick={() => void toggleMedia("audio")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                micEnabled
                  ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                  : "bg-red-500/20 text-red-200 hover:bg-red-500/30"
              }`}
            >
              {micEnabled ? (
                <Mic className="h-4 w-4 text-[#08BFA8]" />
              ) : (
                <MicOff className="h-4 w-4" />
              )}
              {micEnabled ? "Mute" : "Unmute"}
            </button>

            <button
              type="button"
              onClick={() => void toggleMedia("video")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                camEnabled
                  ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
                  : "bg-red-500/20 text-red-200 hover:bg-red-500/30"
              }`}
            >
              {camEnabled ? (
                <Video className="h-4 w-4 text-[#08BFA8]" />
              ) : (
                <VideoOff className="h-4 w-4" />
              )}
              {camEnabled ? "Stop Video" : "Start Video"}
            </button>

            <button
              type="button"
              onClick={() => void toggleScreenShare()}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                screenEnabled
                  ? "bg-[#08BFA8] text-[#003B2B]"
                  : "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
              }`}
            >
              <MonitorUp className="h-4 w-4" />
              {screenEnabled ? "Stop Sharing" : "Share Screen"}
            </button>

            <button
              type="button"
              onClick={() => void handleLeave()}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              <PhoneOff className="h-4 w-4" />
              Leave Meeting
            </button>
          </div>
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
              People ({participants.length})
            </button>
          </div>

          {sideTab === "chat" ? (
            <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
              <div className="max-h-[420px] flex-1 space-y-2.5 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#FFF8E9]/55">
                    {chatError || "No messages yet. Say hello to start the conversation."}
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
                onSubmit={(e) => void handleSendMessage(e)}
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
              {participants.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#FFF8E9]/55">
                  No participants recorded yet.
                </p>
              ) : (
                participants.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#00271C] px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#FFF8E9]">
                        {p.displayName || "Participant"}
                        {p.userId === profile?.id ? " (You)" : ""}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-[#08BFA8]">
                        {p.role} {p.leftAt ? "• Left" : "• Active"}
                      </p>
                    </div>
                    {isHost && p.userId !== profile?.id && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveParticipant(p.userId)}
                        title="Remove participant"
                        className="rounded-lg bg-red-500/20 p-1.5 text-red-300 hover:bg-red-500/35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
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
