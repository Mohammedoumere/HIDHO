"use client";

import React, { useCallback, useState } from "react";
import {
  useLocalParticipant,
  useMediaDeviceSelect,
  useRoomContext,
} from "@livekit/components-react";
import { ConnectionState } from "livekit-client";
import {
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  RefreshCw,
  SlidersHorizontal,
  Video,
  VideoOff,
} from "lucide-react";

interface MediaControlDockProps {
  connectionState: ConnectionState;
  onError: (message: string) => void;
  onLeave: () => Promise<void>;
}

export function MediaControlDock({
  connectionState,
  onError,
  onLeave,
}: MediaControlDockProps) {
  const room = useRoomContext();
  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
    cameraTrack,
  } = useLocalParticipant();

  const [busyAction, setBusyAction] = useState<
    "mic" | "cam" | "screen" | "flip" | null
  >(null);
  const [devicesOpen, setDevicesOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const handleDeviceError = useCallback(
    (err: Error) => onError(err.message),
    [onError],
  );

  const micSelect = useMediaDeviceSelect({
    kind: "audioinput",
    room,
    onError: handleDeviceError,
  });
  const camSelect = useMediaDeviceSelect({
    kind: "videoinput",
    room,
    onError: handleDeviceError,
  });
  const speakerSelect = useMediaDeviceSelect({
    kind: "audiooutput",
    room,
    onError: handleDeviceError,
  });

  const isConnected = connectionState === ConnectionState.Connected;

  async function toggleMic() {
    if (!isConnected) {
      onError("Waiting for LiveKit room connection before enabling microphone.");
      return;
    }
    onError("");
    setBusyAction("mic");
    try {
      await room.startAudio().catch(() => null);
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (err) {
      onError(
        err instanceof Error
          ? `Microphone error: ${err.message}`
          : "Could not access microphone. Check browser permissions.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function toggleCamera() {
    if (!isConnected) {
      onError("Waiting for LiveKit room connection before enabling camera.");
      return;
    }
    onError("");
    setBusyAction("cam");
    try {
      await localParticipant.setCameraEnabled(
        !isCameraEnabled,
        !isCameraEnabled ? { facingMode } : undefined,
      );
    } catch (err) {
      onError(
        err instanceof Error
          ? `Camera error: ${err.message}`
          : "Could not access camera. Check browser permissions and HTTPS.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function flipCamera() {
    if (!isConnected || !isCameraEnabled) return;
    onError("");
    setBusyAction("flip");
    const nextFacing = facingMode === "user" ? "environment" : "user";
    try {
      const localVideoTrack = cameraTrack?.track;
      if (localVideoTrack && "restartTrack" in localVideoTrack) {
        await (
          localVideoTrack as {
            restartTrack: (opts: { facingMode: "user" | "environment" }) => Promise<void>;
          }
        ).restartTrack({ facingMode: nextFacing });
        setFacingMode(nextFacing);
      } else if (camSelect.devices.length > 1) {
        const currentIdx = camSelect.devices.findIndex(
          (d) => d.deviceId === camSelect.activeDeviceId,
        );
        const nextDevice =
          camSelect.devices[(currentIdx + 1) % camSelect.devices.length];
        if (nextDevice) {
          await camSelect.setActiveMediaDevice(nextDevice.deviceId);
          setFacingMode(nextFacing);
        }
      }
    } catch (err) {
      onError(
        err instanceof Error ? `Camera switch error: ${err.message}` : "Could not switch camera.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function toggleScreenShare() {
    if (!isConnected) {
      onError("Waiting for LiveKit room connection before sharing screen.");
      return;
    }
    onError("");
    setBusyAction("screen");
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled, {
        audio: true,
      });
    } catch (err) {
      onError(
        err instanceof Error
          ? `Screen share error: ${err.message}`
          : "Screen sharing was cancelled or is unsupported in this browser.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-3">
      {devicesOpen && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-[#003B2B] p-4 text-xs sm:grid-cols-3">
          <div>
            <label
              htmlFor="select-mic"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
            >
              Microphone
            </label>
            <select
              id="select-mic"
              value={micSelect.activeDeviceId}
              onChange={(e) =>
                void micSelect.setActiveMediaDevice(e.target.value)
              }
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#00271C] px-2.5 py-2 text-xs text-[#FFF8E9]"
            >
              {micSelect.devices.length === 0 ? (
                <option value="">Default Microphone</option>
              ) : (
                micSelect.devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Microphone ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="select-cam"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
            >
              Camera
            </label>
            <select
              id="select-cam"
              value={camSelect.activeDeviceId}
              onChange={(e) =>
                void camSelect.setActiveMediaDevice(e.target.value)
              }
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#00271C] px-2.5 py-2 text-xs text-[#FFF8E9]"
            >
              {camSelect.devices.length === 0 ? (
                <option value="">Default Camera</option>
              ) : (
                camSelect.devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Camera ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="select-speaker"
              className="block text-[10px] font-bold uppercase tracking-wider text-[#FFBF32]"
            >
              Speaker Output
            </label>
            <select
              id="select-speaker"
              value={speakerSelect.activeDeviceId}
              onChange={(e) =>
                void speakerSelect.setActiveMediaDevice(e.target.value)
              }
              className="mt-1 w-full rounded-xl border border-white/15 bg-[#00271C] px-2.5 py-2 text-xs text-[#FFF8E9]"
            >
              {speakerSelect.devices.length === 0 ? (
                <option value="">Default Speaker</option>
              ) : (
                speakerSelect.devices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Speaker ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          disabled={busyAction === "mic"}
          onClick={() => void toggleMic()}
          className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60 ${
            isMicrophoneEnabled
              ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
              : "bg-red-600 text-white hover:bg-red-700"
          }`}
        >
          {isMicrophoneEnabled ? (
            <Mic className="h-4 w-4" />
          ) : (
            <MicOff className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {isMicrophoneEnabled ? "Mic On" : "Muted"}
          </span>
        </button>

        <button
          type="button"
          disabled={busyAction === "cam"}
          onClick={() => void toggleCamera()}
          className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60 ${
            isCameraEnabled
              ? "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
              : "bg-red-600 text-white hover:bg-red-700"
          }`}
        >
          {isCameraEnabled ? (
            <Video className="h-4 w-4" />
          ) : (
            <VideoOff className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">
            {isCameraEnabled ? "Cam On" : "Cam Off"}
          </span>
        </button>

        {isCameraEnabled && (
          <button
            type="button"
            disabled={busyAction === "flip"}
            onClick={() => void flipCamera()}
            title="Switch front/rear camera"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-[#FFBF32] hover:bg-white/25 disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          disabled={busyAction === "screen"}
          onClick={() => void toggleScreenShare()}
          className={`inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors disabled:opacity-60 ${
            isScreenShareEnabled
              ? "bg-[#08BFA8] text-[#003B2B]"
              : "bg-white/15 text-[#FFF8E9] hover:bg-white/25"
          }`}
        >
          <MonitorUp className="h-4 w-4" />
          <span className="hidden sm:inline">
            {isScreenShareEnabled ? "Presenting" : "Present"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDevicesOpen((v) => !v)}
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
          onClick={() => void onLeave()}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-xs font-bold text-white hover:bg-red-700"
        >
          <PhoneOff className="h-4 w-4" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </div>
  );
}
