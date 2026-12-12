import { request } from "@/services/http/client";
import type { HotelStaffApi } from "@/services/contracts";
import type { Paginated } from "@/types/api";
import type { FoundItem, Hotel, HotelMember, HotelOverview, Membership } from "@/types/hotel";

const base = (hotelId: string) => `/staff/hotels/${hotelId}`;
const item = (hotelId: string, itemId: string) => `${base(hotelId)}/items/${itemId}`;

export const hotelStaffClient: HotelStaffApi = {
  mine: () => request<Membership[]>("/staff/hotels"),
  apply: (payload) => request<Membership>("/staff/hotels", { method: "POST", body: payload }),
  get: (hotelId) => request<Hotel>(base(hotelId)),
  update: (hotelId, patch) => request<Hotel>(base(hotelId), { method: "PATCH", body: patch }),
  overview: (hotelId) => request<HotelOverview>(`${base(hotelId)}/overview`),
  members: (hotelId) => request<HotelMember[]>(`${base(hotelId)}/members`),
  addMember: (hotelId, email) =>
    request<HotelMember>(`${base(hotelId)}/members`, { method: "POST", body: { email } }),
  removeMember: (hotelId, userId) =>
    request<void>(`${base(hotelId)}/members/${userId}`, { method: "DELETE" }),
  items: (hotelId, query) =>
    request<Paginated<FoundItem>>(`${base(hotelId)}/items`, { params: { ...query } }),
  item: (hotelId, itemId) => request<FoundItem>(item(hotelId, itemId)),
  createItem: (hotelId, payload) =>
    request<FoundItem>(`${base(hotelId)}/items`, { method: "POST", body: payload }),
  updateItem: (hotelId, itemId, patch) =>
    request<FoundItem>(item(hotelId, itemId), { method: "PATCH", body: patch }),
  addImages: (hotelId, itemId, files) => {
    const form = new FormData();
    for (const file of files) form.append("files", file);
    return request<FoundItem>(`${item(hotelId, itemId)}/images`, {
      method: "POST",
      body: form,
      timeoutMs: 60_000,
    });
  },
  deleteImage: (hotelId, itemId, imageId) =>
    request<FoundItem>(`${item(hotelId, itemId)}/images/${imageId}`, { method: "DELETE" }),
  dispose: (hotelId, itemId, payload) =>
    request<FoundItem>(`${item(hotelId, itemId)}/dispose`, { method: "POST", body: payload }),
  extendRetention: (hotelId, itemId, until) =>
    request<FoundItem>(`${item(hotelId, itemId)}/retention`, {
      method: "POST",
      body: { retention_until: until },
    }),
};
