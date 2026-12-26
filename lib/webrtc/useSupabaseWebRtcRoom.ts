"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
  ],
  iceCandidatePoolSize: 6,
};

const MAX_MESH_MEDIA_PEERS = 16;

export interface WebRtcPeerMediaState {
  sessionId: string;
  userId: string;
  displayName: string;
  isHost: boolean;
  micEnabled: boolean;
  camEnabled: boolean;
  screenEnabled: boolean;
  camStreamId: string | null;
  screenStreamId: string | null;
}

export interface RemoteWebRtcPeer extends WebRtcPeerMediaState {
  connectionState: RTCPeerConnectionState | "connecting";
  cameraStream: MediaStream | null;
  screenStream: MediaStream | null;
  audioStream: MediaStream | null;
  isSpeaking: boolean;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
}

type SignalMessage =
  | {
      from: string;
      to: string;
      description: RTCSessionDescriptionInit;
    }
  | {
      from: string;
      to: string;
      candidate: RTCIceCandidateInit;
    };

interface PeerSlot {
  pc: RTCPeerConnection;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  pendingCandidates: RTCIceCandidateInit[];
  micSender: RTCRtpSender | null;
  camSender: RTCRtpSender | null;
  screenSender: RTCRtpSender | null;
  videoStreams: Map<string, MediaStream>;
  audioStream: MediaStream | null;
}

interface UseSupabaseWebRtcRoomParams {
  enabled: boolean;
  meetingId: string;
  sessionId: string;
  userId: string;
  displayName: string;
  isHost: boolean;
}

export function useSupabaseWebRtcRoom({
  enabled,
  meetingId,
  sessionId,
  userId,
  displayName,
  isHost,
}: UseSupabaseWebRtcRoomParams) {
  const [channelStatus, setChannelStatus] = useState<
    "connecting" | "connected" | "error"
  >("connecting");
  const [errorMessage, setErrorMessage] = useState("");
  const [capacityNotice, setCapacityNotice] = useState("");
  const [audioPlaybackBlocked, setAudioPlaybackBlocked] = useState(false);

  const [micEnabled, setMicEnabled] = useState(false);
  const [camEnabled, setCamEnabled] = useState(false);
  const [screenEnabled, setScreenEnabled] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [localSpeaking, setLocalSpeaking] = useState(false);

  const [localCameraStream, setLocalCameraStream] =
    useState<MediaStream | null>(null);
  const [localScreenStream, setLocalScreenStream] =
    useState<MediaStream | null>(null);
  const [remotePeers, setRemotePeers] = useState<RemoteWebRtcPeer[]>([]);

  const [microphones, setMicrophones] = useState<MediaDeviceOption[]>([]);
  const [cameras, setCameras] = useState<MediaDeviceOption[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceOption[]>([]);
  const [selectedMicrophone, setSelectedMicrophone] = useState("");
  const [selectedCamera, setSelectedCamera] = useState("");
  const [selectedSpeaker, setSelectedSpeaker] = useState("");

  const channelRef = useRef<RealtimeChannel | null>(null);
  const peersRef = useRef<Map<string, PeerSlot>>(new Map());
  const peerMetaRef = useRef<Map<string, WebRtcPeerMediaState>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const micStreamRef = useRef<MediaStream | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const micEnabledRef = useRef(false);
  const camEnabledRef = useRef(false);
  const screenEnabledRef = useRef(false);

  const refreshMediaDevices = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return;
    }

    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const mapKind = (kind: MediaDeviceKind) =>
        list
          .filter((d) => d.kind === kind && d.deviceId)
          .map((d, idx) => ({
            deviceId: d.deviceId,
            label: d.label || `${kind} ${idx + 1}`,
          }));

      setMicrophones(mapKind("audioinput"));
      setCameras(mapKind("videoinput"));
      setSpeakers(mapKind("audiooutput"));
    } catch {
      // Non-fatal if device enumeration fails before permission
    }
  }, []);

  const buildLocalMediaState = useCallback((): WebRtcPeerMediaState => {
    return {
      sessionId,
      userId,
      displayName,
      isHost,
      micEnabled: micEnabledRef.current,
      camEnabled: camEnabledRef.current,
      screenEnabled: screenEnabledRef.current,
      camStreamId: camStreamRef.current?.id ?? null,
      screenStreamId: screenStreamRef.current?.id ?? null,
    };
  }, [displayName, isHost, sessionId, userId]);

  const syncRemotePeersState = useCallback(() => {
    const nextList: RemoteWebRtcPeer[] = [];

    peerMetaRef.current.forEach((meta, remoteId) => {
      if (remoteId === sessionId) return;
      const slot = peersRef.current.get(remoteId);

      let cameraStream: MediaStream | null = null;
      let screenStream: MediaStream | null = null;

      if (slot) {
        if (meta.screenStreamId && slot.videoStreams.has(meta.screenStreamId)) {
          screenStream = slot.videoStreams.get(meta.screenStreamId) ?? null;
        }
        if (meta.camStreamId && slot.videoStreams.has(meta.camStreamId)) {
          cameraStream = slot.videoStreams.get(meta.camStreamId) ?? null;
        }

        // Fallback matching when track arrives slightly before metadata update
        if (!cameraStream) {
          for (const [streamId, stream] of slot.videoStreams.entries()) {
            if (streamId !== meta.screenStreamId && stream.getVideoTracks().length > 0) {
              cameraStream = stream;
              break;
            }
          }
        }
      }

      nextList.push({
        ...meta,
        connectionState: slot?.pc.connectionState ?? "connecting",
        cameraStream: meta.camEnabled ? cameraStream : null,
        screenStream: meta.screenEnabled ? screenStream : null,
        audioStream: slot?.audioStream ?? null,
        isSpeaking: false,
      });
    });

    setRemotePeers((prev) => {
      const prevSpeaking = new Map(
        prev.map((p) => [p.sessionId, p.isSpeaking]),
      );
      return nextList.map((item) => ({
        ...item,
        isSpeaking: prevSpeaking.get(item.sessionId) ?? false,
      }));
    });
  }, [sessionId]);

  const broadcastMediaState = useCallback(async () => {
    const ch = channelRef.current;
    if (!ch) return;
    const state = buildLocalMediaState();
    await ch.track(state).catch(() => null);
    await ch
      .send({
        type: "broadcast",
        event: "media-state",
        payload: state,
      })
      .catch(() => null);
  }, [buildLocalMediaState]);

  const attachLocalTracksToPeer = useCallback((slot: PeerSlot) => {
    const micTrack = micStreamRef.current?.getAudioTracks()[0];
    if (micTrack && micStreamRef.current && !slot.micSender) {
      slot.micSender = slot.pc.addTrack(micTrack, micStreamRef.current);
    }

    const camTrack = camStreamRef.current?.getVideoTracks()[0];
    if (camTrack && camStreamRef.current && !slot.camSender) {
      slot.camSender = slot.pc.addTrack(camTrack, camStreamRef.current);
    }

    const screenTrack = screenStreamRef.current?.getVideoTracks()[0];
    if (screenTrack && screenStreamRef.current && !slot.screenSender) {
      slot.screenSender = slot.pc.addTrack(screenTrack, screenStreamRef.current);
    }
  }, []);

  const destroyPeerSlot = useCallback((remoteId: string) => {
    const slot = peersRef.current.get(remoteId);
    if (slot) {
      slot.pc.onnegotiationneeded = null;
      slot.pc.onicecandidate = null;
      slot.pc.ontrack = null;
      slot.pc.onconnectionstatechange = null;
      slot.pc.close();
      peersRef.current.delete(remoteId);
    }
    const audioEl = audioElementsRef.current.get(remoteId);
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl.remove();
      audioElementsRef.current.delete(remoteId);
    }
  }, []);

  const ensurePeerConnection = useCallback(
    (remoteId: string): PeerSlot => {
      const existing = peersRef.current.get(remoteId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      const polite = sessionId < remoteId;

      const slot: PeerSlot = {
        pc,
        polite,
        makingOffer: false,
        ignoreOffer: false,
        isSettingRemoteAnswerPending: false,
        pendingCandidates: [],
        micSender: null,
        camSender: null,
        screenSender: null,
        videoStreams: new Map(),
        audioStream: null,
      };

      peersRef.current.set(remoteId, slot);

      pc.onicecandidate = (event) => {
        if (!event.candidate || !channelRef.current) return;
        void channelRef.current.send({
          type: "broadcast",
          event: "signal",
          payload: {
            from: sessionId,
            to: remoteId,
            candidate: event.candidate.toJSON(),
          } satisfies SignalMessage,
        });
      };

      pc.onnegotiationneeded = async () => {
        try {
          slot.makingOffer = true;
          await pc.setLocalDescription();
          if (pc.localDescription && channelRef.current) {
            await channelRef.current.send({
              type: "broadcast",
              event: "signal",
              payload: {
                from: sessionId,
                to: remoteId,
                description: pc.localDescription.toJSON(),
              } satisfies SignalMessage,
            });
          }
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? `WebRTC negotiation error: ${err.message}`
              : "WebRTC negotiation failed.",
          );
        } finally {
          slot.makingOffer = false;
        }
      };

      pc.ontrack = (event) => {
        const track = event.track;
        const incomingStream = event.streams[0] ?? new MediaStream([track]);

        if (track.kind === "audio") {
          slot.audioStream = incomingStream;
          let audioEl = audioElementsRef.current.get(remoteId);
          if (!audioEl) {
            audioEl = document.createElement("audio");
            audioEl.autoplay = true;
            audioEl.setAttribute("playsinline", "");
            audioEl.style.display = "none";
            document.body.appendChild(audioEl);
            audioElementsRef.current.set(remoteId, audioEl);
          }
          audioEl.srcObject = incomingStream;
          if (selectedSpeaker && "setSinkId" in audioEl) {
            void (
              audioEl as HTMLAudioElement & {
                setSinkId: (id: string) => Promise<void>;
              }
            )
              .setSinkId(selectedSpeaker)
              .catch(() => null);
          }
          void audioEl.play().catch(() => {
            setAudioPlaybackBlocked(true);
          });
        } else if (track.kind === "video") {
          slot.videoStreams.set(incomingStream.id, incomingStream);
          track.onended = () => {
            slot.videoStreams.delete(incomingStream.id);
            syncRemotePeersState();
          };
          incomingStream.onremovetrack = () => {
            if (incomingStream.getVideoTracks().length === 0) {
              slot.videoStreams.delete(incomingStream.id);
              syncRemotePeersState();
            }
          };
        }

        syncRemotePeersState();
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "failed" &&
          typeof pc.restartIce === "function"
        ) {
          pc.restartIce();
        }
        syncRemotePeersState();
      };

      attachLocalTracksToPeer(slot);
      return slot;
    },
    [
      attachLocalTracksToPeer,
      selectedSpeaker,
      sessionId,
      syncRemotePeersState,
    ],
  );

  // Manage Supabase Realtime signaling channel
  useEffect(() => {
    if (!enabled || !meetingId || !sessionId) return;

    const supabase = createClient();
    const channel = supabase.channel(`hidho-webrtc-${meetingId}`, {
      config: {
        presence: { key: sessionId },
        broadcast: { self: false },
      },
    });
    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        const presenceState = channel.presenceState<WebRtcPeerMediaState>();
        const activeEntries: Array<[string, WebRtcPeerMediaState]> = [];

        Object.entries(presenceState).forEach(([key, entries]) => {
          const latest = entries[entries.length - 1];
          if (!latest || key === sessionId) return;
          activeEntries.push([key, latest]);
        });

        activeEntries.sort(([a], [b]) => a.localeCompare(b));
        const activeIds = new Set(activeEntries.map(([key]) => key));

        if (activeEntries.length > MAX_MESH_MEDIA_PEERS) {
          setCapacityNotice(
            `Large meeting (${activeEntries.length + 1} people): direct browser WebRTC streams up to ${MAX_MESH_MEDIA_PEERS} active video/audio peers; add an unmasked LIVEKIT_API_SECRET in .env for 100-person SFU media.`,
          );
        } else {
          setCapacityNotice("");
        }

        activeEntries.forEach(([key, latest], index) => {
          peerMetaRef.current.set(key, latest);
          if (index >= MAX_MESH_MEDIA_PEERS) {
            return;
          }
          const slot = ensurePeerConnection(key);
          // Initiate initial SDP offer from the deterministic smaller sessionId
          if (sessionId < key && slot.pc.signalingState === "stable") {
            void (async () => {
              try {
                if (slot.pc.getTransceivers().length === 0) {
                  slot.pc.addTransceiver("audio", { direction: "recvonly" });
                  slot.pc.addTransceiver("video", { direction: "recvonly" });
                }
              } catch {
                // Ignore if track already triggered negotiation
              }
            })();
          }
        });

        // Clean up departed peers
        for (const existingId of Array.from(peerMetaRef.current.keys())) {
          if (!activeIds.has(existingId)) {
            peerMetaRef.current.delete(existingId);
            destroyPeerSlot(existingId);
          }
        }

        syncRemotePeersState();
      })
      .on("broadcast", { event: "host-mute-all" }, ({ payload }) => {
        const senderUserId = (payload as { hostUserId?: string })?.hostUserId;
        if (!senderUserId || isHost) return;
        if (micEnabledRef.current && micStreamRef.current) {
          micStreamRef.current.getAudioTracks().forEach((t) => {
            t.enabled = false;
          });
          micEnabledRef.current = false;
          setMicEnabled(false);
          void broadcastMediaState();
        }
      })
      .on("broadcast", { event: "media-state" }, ({ payload }) => {
        const state = payload as WebRtcPeerMediaState;
        if (!state?.sessionId || state.sessionId === sessionId) return;
        peerMetaRef.current.set(state.sessionId, state);
        syncRemotePeersState();
      })
      .on("broadcast", { event: "signal" }, async ({ payload }) => {
        const msg = payload as SignalMessage;
        if (!msg || msg.to !== sessionId || msg.from === sessionId) return;

        const slot = ensurePeerConnection(msg.from);
        const pc = slot.pc;

        try {
          if ("description" in msg) {
            const readyForOffer =
              !slot.makingOffer &&
              (pc.signalingState === "stable" ||
                slot.isSettingRemoteAnswerPending);
            const offerCollision =
              msg.description.type === "offer" && !readyForOffer;

            slot.ignoreOffer = !slot.polite && offerCollision;
            if (slot.ignoreOffer) return;

            slot.isSettingRemoteAnswerPending =
              msg.description.type === "answer";
            await pc.setRemoteDescription(msg.description);
            slot.isSettingRemoteAnswerPending = false;

            while (slot.pendingCandidates.length > 0) {
              const cand = slot.pendingCandidates.shift();
              if (cand) {
                await pc.addIceCandidate(cand).catch(() => null);
              }
            }

            if (msg.description.type === "offer") {
              await pc.setLocalDescription();
              if (pc.localDescription && channelRef.current) {
                await channelRef.current.send({
                  type: "broadcast",
                  event: "signal",
                  payload: {
                    from: sessionId,
                    to: msg.from,
                    description: pc.localDescription.toJSON(),
                  } satisfies SignalMessage,
                });
              }
            }
          } else if ("candidate" in msg) {
            if (!pc.remoteDescription) {
              slot.pendingCandidates.push(msg.candidate);
            } else {
              await pc.addIceCandidate(msg.candidate).catch((err) => {
                if (!slot.ignoreOffer) {
                  console.warn("ICE candidate error:", err);
                }
              });
            }
          }
        } catch (err) {
          setErrorMessage(
            err instanceof Error
              ? `WebRTC signaling error: ${err.message}`
              : "WebRTC signaling failed.",
          );
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setChannelStatus("connected");
          setErrorMessage("");
          await channel.track(buildLocalMediaState());
          void refreshMediaDevices();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setChannelStatus("error");
          setErrorMessage(
            "Could not connect to Supabase Realtime signaling channel. Check your network connection.",
          );
        }
      });

    const peerMap = peersRef.current;
    const metaMap = peerMetaRef.current;
    const audioMap = audioElementsRef.current;

    return () => {
      void channel.untrack().catch(() => null);
      void supabase.removeChannel(channel);
      channelRef.current = null;
      for (const id of Array.from(peerMap.keys())) {
        destroyPeerSlot(id);
      }
      metaMap.clear();
      audioMap.clear();
    };
  }, [
    broadcastMediaState,
    buildLocalMediaState,
    destroyPeerSlot,
    enabled,
    ensurePeerConnection,
    isHost,
    meetingId,
    refreshMediaDevices,
    sessionId,
    syncRemotePeersState,
  ]);

  // Web Audio API active speaker level monitor
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    let ctx: AudioContext | null = null;
    const analysers = new Map<
      string,
      { analyser: AnalyserNode; source: MediaStreamAudioSourceNode; streamId: string }
    >();

    const timer = window.setInterval(() => {
      const ensureAnalyser = (key: string, stream: MediaStream | null) => {
        if (!stream || stream.getAudioTracks().length === 0) {
          const prev = analysers.get(key);
          if (prev) {
            prev.source.disconnect();
            analysers.delete(key);
          }
          return null;
        }
        const existing = analysers.get(key);
        if (existing && existing.streamId === stream.id) {
          return existing.analyser;
        }
        if (existing) {
          existing.source.disconnect();
        }
        if (!ctx) ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          void ctx.resume().catch(() => null);
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analysers.set(key, { analyser, source, streamId: stream.id });
        return analyser;
      };

      const readLevel = (analyser: AnalyserNode | null): boolean => {
        if (!analyser) return false;
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        return sum / data.length > 14;
      };

      const localAnalyser = micEnabledRef.current
        ? ensureAnalyser("__local__", micStreamRef.current)
        : ensureAnalyser("__local__", null);
      setLocalSpeaking(readLevel(localAnalyser));

      const speakingMap = new Map<string, boolean>();
      peersRef.current.forEach((slot, remoteId) => {
        const meta = peerMetaRef.current.get(remoteId);
        const remoteAnalyser = meta?.micEnabled
          ? ensureAnalyser(remoteId, slot.audioStream)
          : ensureAnalyser(remoteId, null);
        speakingMap.set(remoteId, readLevel(remoteAnalyser));
      });

      setRemotePeers((prev) => {
        let changed = false;
        const updated = prev.map((p) => {
          const speaking = speakingMap.get(p.sessionId) ?? false;
          if (p.isSpeaking !== speaking) changed = true;
          return p.isSpeaking === speaking ? p : { ...p, isSpeaking: speaking };
        });
        return changed ? updated : prev;
      });
    }, 220);

    return () => {
      window.clearInterval(timer);
      analysers.forEach((entry) => entry.source.disconnect());
      analysers.clear();
      if (ctx) {
        void ctx.close().catch(() => null);
      }
    };
  }, [enabled]);

  const unlockAudio = useCallback(async () => {
    let blocked = false;
    for (const audioEl of audioElementsRef.current.values()) {
      try {
        await audioEl.play();
      } catch {
        blocked = true;
      }
    }
    setAudioPlaybackBlocked(blocked);
  }, []);

  const toggleMic = useCallback(async () => {
    setErrorMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        "Microphone capture requires localhost or HTTPS in modern browsers.",
      );
      return;
    }

    if (micEnabledRef.current && micStreamRef.current) {
      micStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      micEnabledRef.current = false;
      setMicEnabled(false);
      await broadcastMediaState();
      return;
    }

    try {
      if (!micStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: selectedMicrophone
            ? { deviceId: { exact: selectedMicrophone } }
            : true,
        });
        micStreamRef.current = stream;
        const track = stream.getAudioTracks()[0];
        if (track) {
          for (const slot of peersRef.current.values()) {
            if (slot.micSender) {
              await slot.micSender.replaceTrack(track);
            } else {
              slot.micSender = slot.pc.addTrack(track, stream);
            }
          }
        }
      } else {
        micStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
      }

      micEnabledRef.current = true;
      setMicEnabled(true);
      await broadcastMediaState();
      void refreshMediaDevices();
      void unlockAudio();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Microphone error: ${err.message}`
          : "Microphone permission was denied.",
      );
    }
  }, [broadcastMediaState, refreshMediaDevices, selectedMicrophone, unlockAudio]);

  const startCameraWithConstraints = useCallback(
    async (constraints: MediaTrackConstraints) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: constraints,
      });

      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = stream;
      setLocalCameraStream(stream);

      const track = stream.getVideoTracks()[0];
      if (track) {
        for (const slot of peersRef.current.values()) {
          if (slot.camSender) {
            await slot.camSender.replaceTrack(track);
          } else {
            slot.camSender = slot.pc.addTrack(track, stream);
          }
        }
      }

      camEnabledRef.current = true;
      setCamEnabled(true);
      await broadcastMediaState();
      void refreshMediaDevices();
    },
    [broadcastMediaState, refreshMediaDevices],
  );

  const toggleCamera = useCallback(async () => {
    setErrorMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        "Camera capture requires localhost or HTTPS in modern browsers.",
      );
      return;
    }

    if (camEnabledRef.current) {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
      setLocalCameraStream(null);
      for (const slot of peersRef.current.values()) {
        if (slot.camSender) {
          slot.pc.removeTrack(slot.camSender);
          slot.camSender = null;
        }
      }
      camEnabledRef.current = false;
      setCamEnabled(false);
      await broadcastMediaState();
      return;
    }

    try {
      await startCameraWithConstraints(
        selectedCamera
          ? { deviceId: { exact: selectedCamera }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Camera error: ${err.message}`
          : "Camera permission was denied.",
      );
    }
  }, [broadcastMediaState, facingMode, selectedCamera, startCameraWithConstraints]);

  const flipCamera = useCallback(async () => {
    if (!camEnabledRef.current) return;
    setErrorMessage("");
    const nextFacing = facingMode === "user" ? "environment" : "user";
    try {
      await startCameraWithConstraints({
        facingMode: nextFacing,
        width: { ideal: 1280 },
        height: { ideal: 720 },
      });
      setFacingMode(nextFacing);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? `Camera switch error: ${err.message}` : "Could not flip camera.",
      );
    }
  }, [facingMode, startCameraWithConstraints]);

  const stopScreenShare = useCallback(async () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setLocalScreenStream(null);
    for (const slot of peersRef.current.values()) {
      if (slot.screenSender) {
        slot.pc.removeTrack(slot.screenSender);
        slot.screenSender = null;
      }
    }
    screenEnabledRef.current = false;
    setScreenEnabled(false);
    await broadcastMediaState();
  }, [broadcastMediaState]);

  const toggleScreenShare = useCallback(async () => {
    setErrorMessage("");
    if (screenEnabledRef.current) {
      await stopScreenShare();
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setErrorMessage("Screen sharing is not supported in this browser.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = displayStream;
      setLocalScreenStream(displayStream);

      const track = displayStream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          void stopScreenShare();
        };
        for (const slot of peersRef.current.values()) {
          if (slot.screenSender) {
            await slot.screenSender.replaceTrack(track);
          } else {
            slot.screenSender = slot.pc.addTrack(track, displayStream);
          }
        }
      }

      screenEnabledRef.current = true;
      setScreenEnabled(true);
      await broadcastMediaState();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `Screen share error: ${err.message}`
          : "Screen sharing was cancelled.",
      );
    }
  }, [broadcastMediaState, stopScreenShare]);

  const selectDevice = useCallback(
    async (kind: MediaDeviceKind, deviceId: string) => {
      setErrorMessage("");
      if (kind === "audioinput") {
        setSelectedMicrophone(deviceId);
        if (micEnabledRef.current) {
          try {
            const newStream = await navigator.mediaDevices.getUserMedia({
              audio: { deviceId: { exact: deviceId } },
            });
            micStreamRef.current?.getTracks().forEach((t) => t.stop());
            micStreamRef.current = newStream;
            const track = newStream.getAudioTracks()[0];
            if (track) {
              for (const slot of peersRef.current.values()) {
                if (slot.micSender) {
                  await slot.micSender.replaceTrack(track);
                } else {
                  slot.micSender = slot.pc.addTrack(track, newStream);
                }
              }
            }
          } catch (err) {
            setErrorMessage(
              err instanceof Error ? err.message : "Could not switch microphone.",
            );
          }
        }
      } else if (kind === "videoinput") {
        setSelectedCamera(deviceId);
        if (camEnabledRef.current) {
          try {
            await startCameraWithConstraints({
              deviceId: { exact: deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            });
          } catch (err) {
            setErrorMessage(
              err instanceof Error ? err.message : "Could not switch camera.",
            );
          }
        }
      } else if (kind === "audiooutput") {
        setSelectedSpeaker(deviceId);
        for (const audioEl of audioElementsRef.current.values()) {
          if ("setSinkId" in audioEl) {
            await (
              audioEl as HTMLAudioElement & {
                setSinkId: (id: string) => Promise<void>;
              }
            )
              .setSinkId(deviceId)
              .catch(() => null);
          }
        }
      }
    },
    [startCameraWithConstraints],
  );

  const disconnectAll = useCallback(async () => {
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    micEnabledRef.current = false;
    camEnabledRef.current = false;
    screenEnabledRef.current = false;
    setMicEnabled(false);
    setCamEnabled(false);
    setScreenEnabled(false);
    setLocalCameraStream(null);
    setLocalScreenStream(null);

    if (channelRef.current) {
      await channelRef.current.untrack().catch(() => null);
    }
    for (const id of Array.from(peersRef.current.keys())) {
      destroyPeerSlot(id);
    }
  }, [destroyPeerSlot]);

  const broadcastHostMuteAll = useCallback(async () => {
    const ch = channelRef.current;
    if (!ch || !isHost) return;
    await ch
      .send({
        type: "broadcast",
        event: "host-mute-all",
        payload: { hostUserId: userId },
      })
      .catch(() => null);
  }, [isHost, userId]);

  return {
    channelStatus,
    errorMessage,
    capacityNotice,
    setErrorMessage,
    audioPlaybackBlocked,
    unlockAudio,
    micEnabled,
    camEnabled,
    screenEnabled,
    localSpeaking,
    localCameraStream,
    localScreenStream,
    remotePeers,
    microphones,
    cameras,
    speakers,
    selectedMicrophone,
    selectedCamera,
    selectedSpeaker,
    toggleMic,
    toggleCamera,
    flipCamera,
    toggleScreenShare,
    selectDevice,
    broadcastHostMuteAll,
    disconnectAll,
  };
}
