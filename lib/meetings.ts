import { ApiClientError, apiFetch } from "@/lib/api";
import { createClient } from "@/utils/supabase/client";

export interface MeetingParticipantItem {
  meetingId: string;
  userId: string;
  role: string;
  joinedAt: string | null;
  leftAt: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface MeetingItem {
  id: string;
  hostId: string;
  meetingCode: string;
  inviteLink: string;
  title: string;
  description: string | null;
  isLocked: boolean;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  participants?: MeetingParticipantItem[];
}

export interface MeetingBuckets {
  live: MeetingItem[];
  upcoming: MeetingItem[];
  recent: MeetingItem[];
}

export interface ChatMessageItem {
  id: string;
  meetingId: string;
  senderId: string;
  senderName: string | null;
  content: string;
  createdAt: string;
  editedAt: string | null;
}

function isNetworkFailure(err: unknown): boolean {
  return !(err instanceof ApiClientError) && err instanceof TypeError;
}

function formatBackendError(err: unknown, fallbackMessage: string): never {
  if (err instanceof ApiClientError) {
    throw new Error(err.message);
  }
  if (err instanceof Error) {
    throw new Error(err.message);
  }
  throw new Error(fallbackMessage);
}

function deriveCodeFromId(id: string): string {
  return `hidho-${id.replace(/-/g, "").slice(0, 8)}`;
}

function normalizeCodeInput(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const paramCode = parsed.searchParams.get("code");
      if (paramCode) return paramCode.trim();
      const seg = parsed.pathname.split("/").filter(Boolean).pop();
      if (seg) return seg.trim();
    } catch {
      // Keep raw input
    }
  }
  return trimmed;
}

function mapSupabaseMeeting(row: Record<string, unknown>): MeetingItem {
  const id = String(row.id);
  const meetingCode =
    typeof row.meeting_code === "string" && row.meeting_code
      ? row.meeting_code
      : deriveCodeFromId(id);
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return {
    id,
    hostId: String(row.host_id),
    meetingCode,
    inviteLink: `${origin}/join?code=${encodeURIComponent(meetingCode)}`,
    title: String(row.title),
    description: typeof row.description === "string" ? row.description : null,
    isLocked: Boolean(row.is_locked ?? false),
    scheduledAt:
      typeof row.scheduled_at === "string" ? row.scheduled_at : null,
    startedAt: typeof row.started_at === "string" ? row.started_at : null,
    endedAt: typeof row.ended_at === "string" ? row.ended_at : null,
    status: String(row.status),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function createMeetingRequest(
  params: {
    title: string;
    description?: string;
    scheduledAt?: string;
    startImmediately?: boolean;
  },
  accessToken: string | null,
  userId: string,
): Promise<MeetingItem> {
  if (accessToken) {
    try {
      return await apiFetch<MeetingItem>("/meetings", {
        method: "POST",
        accessToken,
        body: JSON.stringify(params),
      });
    } catch (err) {
      if (!isNetworkFailure(err)) {
        formatBackendError(err, "Failed to create meeting.");
      }
    }
  }

  // Fallback via Supabase client if NestJS API is unreachable
  const supabase = createClient();
  const nowIso = new Date().toISOString();
  const shouldStartNow = params.startImmediately ?? !params.scheduledAt;
  const generatedCode = `hidho-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;

  const basePayload = {
    host_id: userId,
    title: params.title.trim(),
    description: params.description?.trim() || null,
    scheduled_at: params.scheduledAt || null,
    started_at: shouldStartNow ? nowIso : null,
    status: shouldStartNow ? "live" : "scheduled",
  };

  let { data, error } = await supabase
    .from("meetings")
    .insert({ ...basePayload, meeting_code: generatedCode, is_locked: false })
    .select("*")
    .single();

  if (error && error.message.includes("column")) {
    const retry = await supabase
      .from("meetings")
      .insert(basePayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    throw new Error(
      error?.message
        ? `Could not create meeting (${error.message}). Make sure the NestJS backend is running (npm --prefix backend run start:dev).`
        : "Could not create meeting. Start the NestJS backend (npm --prefix backend run start:dev).",
    );
  }

  await supabase.from("meeting_participants").upsert(
    {
      meeting_id: data.id,
      user_id: userId,
      role: "host",
      joined_at: shouldStartNow ? nowIso : null,
    },
    { onConflict: "meeting_id,user_id" },
  );

  return mapSupabaseMeeting(data as Record<string, unknown>);
}

export async function listMyMeetingsRequest(
  accessToken: string | null,
  userId: string,
): Promise<MeetingBuckets> {
  if (accessToken) {
    try {
      return await apiFetch<MeetingBuckets>("/meetings", { accessToken });
    } catch (err) {
      if (!isNetworkFailure(err)) {
        formatBackendError(err, "Failed to load meetings.");
      }
    }
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select("*")
    .eq("host_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    throw new Error(error.message);
  }

  const mapped = (data ?? []).map((row) =>
    mapSupabaseMeeting(row as Record<string, unknown>),
  );
  return {
    live: mapped.filter((m) => m.status === "live"),
    upcoming: mapped.filter((m) => m.status === "scheduled"),
    recent: mapped.filter(
      (m) => m.status === "ended" || m.status === "cancelled",
    ),
  };
}

export async function joinMeetingRequest(
  codeOrId: string,
  accessToken: string | null,
  userId: string,
): Promise<MeetingItem> {
  const cleaned = normalizeCodeInput(codeOrId);

  if (accessToken) {
    try {
      return await apiFetch<MeetingItem>("/meetings/join", {
        method: "POST",
        accessToken,
        body: JSON.stringify({ codeOrId: cleaned }),
      });
    } catch (err) {
      if (!isNetworkFailure(err)) {
        formatBackendError(err, "Failed to join meeting.");
      }
    }
  }

  const supabase = createClient();
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      cleaned,
    );

  const query = isUuid
    ? supabase.from("meetings").select("*").eq("id", cleaned).maybeSingle()
    : supabase
        .from("meetings")
        .select("*")
        .eq("meeting_code", cleaned)
        .maybeSingle();

  const { data: found, error } = await query;
  if (error || !found) {
    throw new Error(
      "Could not find or access that meeting. Ensure the NestJS backend is running (npm --prefix backend run start:dev) and check your meeting code.",
    );
  }

  if (found.status === "ended" || found.status === "cancelled") {
    throw new Error(`This meeting has already ${found.status}.`);
  }

  const nowIso = new Date().toISOString();
  await supabase.from("meeting_participants").upsert(
    {
      meeting_id: found.id,
      user_id: userId,
      role: found.host_id === userId ? "host" : "participant",
      joined_at: nowIso,
      left_at: null,
    },
    { onConflict: "meeting_id,user_id" },
  );

  return mapSupabaseMeeting(found as Record<string, unknown>);
}

export async function getMeetingDetailsRequest(
  idOrCode: string,
  accessToken: string | null,
): Promise<MeetingItem> {
  if (accessToken) {
    try {
      return await apiFetch<MeetingItem>(
        `/meetings/${encodeURIComponent(idOrCode)}`,
        { accessToken },
      );
    } catch (err) {
      if (!isNetworkFailure(err)) {
        formatBackendError(err, "Failed to load meeting.");
      }
    }
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("meetings")
    .select("*")
    .eq("id", idOrCode)
    .maybeSingle();

  if (error || !data) {
    throw new Error(
      "Unable to load meeting details. Check that the backend API is running.",
    );
  }

  return mapSupabaseMeeting(data as Record<string, unknown>);
}

export async function leaveMeetingRequest(
  meetingId: string,
  accessToken: string | null,
): Promise<void> {
  if (!accessToken) return;
  await apiFetch(`/meetings/${encodeURIComponent(meetingId)}/leave`, {
    method: "POST",
    accessToken,
  }).catch(() => null);
}

export async function endMeetingRequest(
  meetingId: string,
  accessToken: string | null,
): Promise<MeetingItem> {
  if (!accessToken) {
    throw new Error("Authentication required to end the meeting.");
  }
  return apiFetch<MeetingItem>(
    `/meetings/${encodeURIComponent(meetingId)}/end`,
    { method: "POST", accessToken },
  );
}

export async function lockMeetingRequest(
  meetingId: string,
  isLocked: boolean,
  accessToken: string | null,
): Promise<MeetingItem> {
  if (!accessToken) {
    throw new Error("Authentication required to update meeting lock state.");
  }
  return apiFetch<MeetingItem>(
    `/meetings/${encodeURIComponent(meetingId)}/lock`,
    {
      method: "PATCH",
      accessToken,
      body: JSON.stringify({ isLocked }),
    },
  );
}

export async function removeParticipantRequest(
  meetingId: string,
  targetUserId: string,
  accessToken: string | null,
): Promise<void> {
  if (!accessToken) {
    throw new Error("Authentication required.");
  }
  await apiFetch(
    `/meetings/${encodeURIComponent(meetingId)}/participants/${encodeURIComponent(targetUserId)}`,
    { method: "DELETE", accessToken },
  );
}

export async function muteAllParticipantsRequest(
  meetingId: string,
  accessToken: string | null,
): Promise<{ mode: "livekit" | "webrtc"; mutedCount: number }> {
  if (!accessToken) {
    throw new Error("Authentication required to mute participants.");
  }
  return apiFetch<{ mode: "livekit" | "webrtc"; mutedCount: number }>(
    `/meetings/${encodeURIComponent(meetingId)}/mute-all`,
    { method: "POST", accessToken },
  );
}

export async function listChatMessagesRequest(
  meetingId: string,
  accessToken: string | null,
): Promise<ChatMessageItem[]> {
  if (!accessToken) return [];
  return apiFetch<ChatMessageItem[]>(
    `/meetings/${encodeURIComponent(meetingId)}/chat`,
    { accessToken },
  );
}

export async function sendChatMessageRequest(
  meetingId: string,
  content: string,
  accessToken: string | null,
): Promise<ChatMessageItem> {
  if (!accessToken) {
    throw new Error("Authentication required to send messages.");
  }
  return apiFetch<ChatMessageItem>(
    `/meetings/${encodeURIComponent(meetingId)}/chat`,
    {
      method: "POST",
      accessToken,
      body: JSON.stringify({ content }),
    },
  );
}

export interface LiveKitTokenResponse {
  mode?: "livekit" | "webrtc";
  configured: boolean;
  reason?: "not_configured" | "masked_secret";
  url: string | null;
  token: string | null;
  roomName: string;
  identity: string;
}

export function getOrCreateClientSessionId(): string {
  if (typeof window === "undefined") {
    return "server";
  }
  const storageKey = "hidho_tab_client_id";
  const existing = window.sessionStorage.getItem(storageKey);
  if (existing && /^[a-zA-Z0-9_-]{4,32}$/.test(existing)) {
    return existing;
  }
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  window.sessionStorage.setItem(storageKey, generated);
  return generated;
}

export async function getLiveKitTokenRequest(
  meetingId: string,
  accessToken: string | null,
  clientId?: string,
): Promise<LiveKitTokenResponse> {
  if (!accessToken) {
    return {
      mode: "webrtc",
      configured: false,
      reason: "not_configured",
      url: null,
      token: null,
      roomName: meetingId,
      identity: "",
    };
  }

  return apiFetch<LiveKitTokenResponse>(
    `/meetings/${encodeURIComponent(meetingId)}/livekit-token`,
    {
      method: "POST",
      accessToken,
      body: JSON.stringify(clientId ? { clientId } : {}),
    },
  );
}
