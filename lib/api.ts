const CONFIGURED_API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

/**
 * Resolves the NestJS API base URL for both localhost and wireless/LAN devices.
 * If NEXT_PUBLIC_API_URL points to localhost/127.0.0.1 while the browser opened
 * the app via a LAN IP (e.g. http://10.221.30.251:3000), rewrite the API host
 * to match window.location.hostname so phones/tablets on Wi-Fi reach the API.
 */
export function resolveApiBaseUrl(): string {
  if (typeof window === "undefined") {
    return CONFIGURED_API_URL;
  }
  return "/api/v1";
}

/**
 * Resolves a LiveKit WebSocket URL for wireless/LAN clients when configured
 * with localhost/127.0.0.1 in development.
 */
export function resolveLiveKitUrl(rawUrl: string): string {
  if (typeof window === "undefined") {
    return rawUrl;
  }

  try {
    const parsed = new URL(rawUrl);
    const isLocalTarget =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    const browserHost = window.location.hostname;

    if (
      isLocalTarget &&
      browserHost &&
      browserHost !== "localhost" &&
      browserHost !== "127.0.0.1"
    ) {
      parsed.hostname = browserHost;
      return parsed.toString().replace(/\/$/, "");
    }
  } catch {
    // Keep raw URL
  }

  return rawUrl;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export class NetworkApiError extends TypeError {
  constructor(message: string) {
    super(message);
    this.name = "NetworkApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { accessToken?: string } = {},
): Promise<T> {
  const { accessToken, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);

  if (!mergedHeaders.has("Content-Type") && rest.body) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (accessToken) {
    mergedHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  let response: Response;
  try {
    response = await fetch(`${resolveApiBaseUrl()}${normalizedPath}`, {
      ...rest,
      headers: mergedHeaders,
    });
  } catch (err) {
    if (err instanceof TypeError) {
      throw new NetworkApiError(
        "Cannot reach the HIDHO API server. Make sure both the Next.js frontend and NestJS backend (port 4000) are running.",
      );
    }
    throw err;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (payload && typeof payload.message === "string" && payload.message) ||
      (Array.isArray(payload?.message) ? payload.message.join(", ") : null) ||
      `Request failed with status ${response.status}`;
    throw new ApiClientError(message, response.status);
  }

  return payload as T;
}
