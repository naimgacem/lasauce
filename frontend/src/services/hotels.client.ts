import { request } from "@/services/http/client";
import type { HotelsPublicApi } from "@/services/contracts";
import type { Paginated } from "@/types/api";
import type { HotelPublic, RequestCreated } from "@/types/hotel";

export const hotelsClient: HotelsPublicApi = {
  list: (query) => request<Paginated<HotelPublic>>("/hotels", { params: { ...query } }),
  get: (slug) => request<HotelPublic>(`/hotels/${encodeURIComponent(slug)}`),
  createRequest: (slug, payload) =>
    request<RequestCreated>(`/hotels/${encodeURIComponent(slug)}/requests`, {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),
};
