"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { guestKeys } from "@/lib/query-keys";
import { api } from "@/services";
import type { CourierChoicePayload, GuestRequest } from "@/types/hotel";

const STORE = "sabtou-guest-requests";

export interface SavedRequest {
  token: string;
  reference: string;
  hotel: string;
}

/** Requests this browser has seen, so a guest can come back without the link. */
export function savedRequests(): SavedRequest[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORE) ?? "[]") as SavedRequest[];
  } catch {
    return [];
  }
}

export function rememberRequest(entry: SavedRequest): void {
  const rest = savedRequests().filter((r) => r.token !== entry.token);
  window.localStorage.setItem(STORE, JSON.stringify([entry, ...rest].slice(0, 10)));
}

export function forgetRequest(token: string): void {
  window.localStorage.setItem(
    STORE,
    JSON.stringify(savedRequests().filter((r) => r.token !== token)),
  );
}

/** The cache key never contains the token itself. */
function tokenKey(token: string): string {
  let hash = 0;
  for (let i = 0; i < token.length; i += 1) hash = (hash * 31 + token.charCodeAt(i)) | 0;
  return String(hash >>> 0);
}

/** Reads `#t=<token>` once, then keeps the token in memory and this device only. */
export function useGuestToken(): [string | null, (token: string | null) => void] {
  const [token, setToken] = React.useState<string | null>(null);
  React.useEffect(() => {
    const match = window.location.hash.match(/t=([A-Za-z0-9_-]{20,})/);
    if (match) {
      setToken(match[1]);
    } else {
      const last = savedRequests()[0];
      if (last) setToken(last.token);
    }
  }, []);
  return [token, setToken];
}

const ACTIVE: GuestRequest["status"][] = ["open", "waiting", "approved"];

export function useGuestRequest(token: string | null) {
  return useQuery({
    queryKey: guestKeys.request(token ? tokenKey(token) : "none"),
    queryFn: () => api.guestRequest.get(token as string),
    enabled: Boolean(token),
    retry: false,
    refetchInterval: (query) =>
      query.state.data && ACTIVE.includes(query.state.data.status) ? 20_000 : false,
  });
}

export function useGuestAction(token: string) {
  const queryClient = useQueryClient();
  const key = guestKeys.request(tokenKey(token));
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const onError = (error: Error) => toast.error(error.message);
  return {
    cancel: useMutation({
      mutationFn: () => api.guestRequest.cancel(token),
      onSuccess: (data) => queryClient.setQueryData(key, data),
      onError,
    }),
    photos: useMutation({
      mutationFn: (files: File[]) => api.guestRequest.addPhotos(token, files),
      onSuccess: (data) => queryClient.setQueryData(key, data),
      onError,
    }),
    pickup: useMutation({
      mutationFn: (vars: { method: "reception" | "proxy"; proxyName?: string }) =>
        api.guestRequest.choosePickup(token, vars.method, vars.proxyName),
      onSuccess: refresh,
      onError,
    }),
    courier: useMutation({
      mutationFn: (payload: CourierChoicePayload) => api.guestRequest.chooseCourier(token, payload),
      onSuccess: refresh,
      onError,
    }),
    pay: useMutation({
      mutationFn: (method: "edahabia" | "cib") => api.guestRequest.pay(token, method),
      onSuccess: refresh,
      onError,
    }),
  };
}
