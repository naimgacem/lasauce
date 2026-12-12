import { env } from "@/lib/env";
import { useAuthStore } from "@/store/auth.store";

import { networkError, parseErrorResponse } from "./errors";
import { trySingleFlightRefresh } from "./refresh";

type Primitive = string | number | boolean;

/**
 * Whatever host the app was loaded from — a LAN IP and a tunnel URL resolve
 * their own API without any rebuild. Server components never call `request`
 * (they use `services/server/*`), so the fallback only has to be parseable.
 */
const browserOrigin =
  typeof window === "undefined" ? "http://localhost:3000" : window.location.origin;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** JSON-serialised, unless it's a FormData (sent as multipart). */
  body?: unknown;
  params?: Record<string, Primitive | undefined>;
  timeoutMs?: number;
  /** Extra headers, e.g. a hotel guest's `X-Guest-Token`. */
  headers?: Record<string, string>;
  /**
   * Send no bearer token and never refresh on 401 — for calls that are not the
   * signed-in user's (a hotel guest's private link must not borrow a session).
   */
  skipAuth?: boolean;
}

/**
 * Typed fetch core. Injects the bearer token, applies a timeout, normalises
 * the backend error envelope, and on 401 performs a single-flight refresh
 * then replays the request exactly once.
 */
export async function request<T>(
  path: string,
  options: RequestOptions = {},
  _retried = false,
): Promise<T> {
  const {
    method = "GET",
    body,
    params,
    timeoutMs = 12_000,
    headers: extraHeaders,
    skipAuth = false,
  } = options;

  // `apiUrl` is normally relative (`/api/v1`) so calls stay same-origin; `new
  // URL` can't parse that without a base. The base is ignored when apiUrl is
  // absolute, so both configurations go through the same line.
  const url = new URL(env.apiUrl + path, browserOrigin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }

  const token = skipAuth ? null : useAuthStore.getState().accessToken;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  // FormData must go over the wire untouched: the browser generates the
  // multipart boundary, so setting Content-Type ourselves would corrupt it.
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined && !isFormData
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw networkError();
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && !_retried && !skipAuth && useAuthStore.getState().refreshToken) {
    const refreshed = await trySingleFlightRefresh();
    if (refreshed) return request<T>(path, options, true);
    // refresh failed → session already cleared; guards will redirect.
  }

  if (!res.ok) throw await parseErrorResponse(res);
  // Read as text first: 204s and 202s (e.g. /rematch) come back with an empty
  // body, and res.json() throws on "" rather than returning nothing.
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
