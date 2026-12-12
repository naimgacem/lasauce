import { request } from "@/services/http/client";
import type { GuestRequestApi } from "@/services/contracts";
import type { CourierRates, GuestRequest, HotelReturn, PickupCodeIssued } from "@/types/hotel";

/** Guests have no account: the token from their private link is their key. */
const as = (token: string) => ({ headers: { "X-Guest-Token": token }, skipAuth: true });

export const guestRequestClient: GuestRequestApi = {
  get: (token) => request<GuestRequest>("/guest/request", as(token)),
  addPhotos: (token, files) => {
    const form = new FormData();
    for (const file of files) form.append("files", file);
    return request<GuestRequest>("/guest/request/photos", {
      ...as(token),
      method: "POST",
      body: form,
      timeoutMs: 60_000,
    });
  },
  cancel: (token) => request<GuestRequest>("/guest/request/cancel", { ...as(token), method: "POST" }),
  choosePickup: (token, method, proxyName) =>
    request<PickupCodeIssued>("/guest/request/return/pickup", {
      ...as(token),
      method: "POST",
      body: { method, proxy_name: proxyName ?? null },
    }),
  rates: (token, wilaya) =>
    request<CourierRates>("/guest/request/return/rates", { ...as(token), params: { wilaya } }),
  chooseCourier: (token, payload) =>
    request<HotelReturn>("/guest/request/return/courier", {
      ...as(token),
      method: "POST",
      body: payload,
    }),
  pay: (token, method) =>
    request<HotelReturn>("/guest/request/return/pay", { ...as(token), method: "POST", body: { method } }),
};
