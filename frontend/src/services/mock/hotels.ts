/**
 * Sabtou Hotels in mock mode. The public directory works from two fixture
 * hotels so the pages render without a backend; staff and admin actions need
 * the real API (a private register has no sensible in-browser imitation), so
 * they reject with a clear 501 instead of pretending.
 */
import { ApiError, type Paginated } from "@/types/api";
import type { GuestRequestApi, HotelStaffApi, HotelsPublicApi } from "@/services/contracts";
import type { HotelPublic } from "@/types/hotel";
import { delay } from "./data";

export const MOCK_HOTELS: HotelPublic[] = [
  {
    slug: "hotel-corniche-bleue",
    name: "Hôtel Corniche Bleue",
    city: "Oran",
    wilaya_code: 31,
    address: "Boulevard du Front de Mer, Oran",
    phone: "+213 41 00 00 00",
    stars: 4,
    retention_days: 60,
    courier_available: true,
  },
  {
    slug: "hotel-djurdjura-panorama",
    name: "Hôtel Djurdjura Panorama",
    city: "Tizi Ouzou",
    wilaya_code: 15,
    address: "Route de la Corniche, Tizi Ouzou",
    phone: "+213 26 00 00 00",
    stars: 3,
    retention_days: 60,
    courier_available: true,
  },
];

export function unsupported<T>(): Promise<T> {
  return Promise.reject(
    new ApiError({
      message: "Not available in mock mode — run the API to use Sabtou Hotels.",
      code: "MOCK_UNSUPPORTED",
      status: 501,
    }),
  );
}

export const mockHotelsApi: HotelsPublicApi = {
  async list(query) {
    await delay();
    const q = query.q?.toLowerCase() ?? "";
    const rows = MOCK_HOTELS.filter(
      (h) =>
        (!q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)) &&
        (!query.wilaya || h.wilaya_code === query.wilaya),
    );
    const result: Paginated<HotelPublic> = {
      items: rows,
      total: rows.length,
      page: 1,
      page_size: 20,
      total_pages: 1,
    };
    return result;
  },
  async get(slug) {
    await delay();
    const hotel = MOCK_HOTELS.find((h) => h.slug === slug);
    if (!hotel) throw new ApiError({ message: "Hotel not found", code: "NOT_FOUND", status: 404 });
    return hotel;
  },
  createRequest: () => unsupported(),
};

export const mockHotelStaffApi: HotelStaffApi = {
  mine: async () => [],
  apply: () => unsupported(),
  get: () => unsupported(),
  update: () => unsupported(),
  overview: () => unsupported(),
  members: () => unsupported(),
  addMember: () => unsupported(),
  removeMember: () => unsupported(),
  items: () => unsupported(),
  item: () => unsupported(),
  createItem: () => unsupported(),
  updateItem: () => unsupported(),
  addImages: () => unsupported(),
  deleteImage: () => unsupported(),
  dispose: () => unsupported(),
  extendRetention: () => unsupported(),
  requests: () => unsupported(),
  request: () => unsupported(),
  approve: () => unsupported(),
  wait: () => unsupported(),
  decline: () => unsupported(),
  rematch: () => unsupported(),
  dismiss: () => unsupported(),
  returns: async () => [],
  verifyPickup: () => unsupported(),
  handover: () => unsupported(),
  earnings: () => unsupported(),
};

export const mockGuestRequestApi: GuestRequestApi = {
  get: () => unsupported(),
  addPhotos: () => unsupported(),
  cancel: () => unsupported(),
  choosePickup: () => unsupported(),
  rates: () => unsupported(),
  chooseCourier: () => unsupported(),
  pay: () => unsupported(),
};
