/**
 * Sabtou Hotels — server-side reads of the public directory, for the hotel
 * pages, their metadata and the printable poster. Public endpoints only, with a
 * bare `fetch` (see `services/server/items.ts` for why).
 */

import { env } from "@/lib/env";
import { serverEnv } from "@/lib/server-env";
import { MOCK_HOTELS } from "@/services/mock/hotels";
import type { Paginated } from "@/types/api";
import type { HotelListQuery, HotelPublic } from "@/types/hotel";

const REVALIDATE_SECONDS = 60;

/** Returns null for 404s and transport failures; callers decide the UX. */
export async function fetchHotel(slug: string): Promise<HotelPublic | null> {
  if (env.useMocks) return MOCK_HOTELS.find((h) => h.slug === slug) ?? null;
  try {
    const res = await fetch(`${serverEnv.apiUrl}/hotels/${encodeURIComponent(slug)}`, {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return (await res.json()) as HotelPublic;
  } catch {
    return null;
  }
}

/** The directory page. Null when the API cannot be reached. */
export async function fetchHotels(query: HotelListQuery): Promise<Paginated<HotelPublic> | null> {
  if (env.useMocks) {
    const q = query.q?.trim().toLowerCase() ?? "";
    const items = MOCK_HOTELS.filter(
      (h) =>
        (!q || h.name.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)) &&
        (!query.wilaya || h.wilaya_code === query.wilaya),
    );
    return { items, total: items.length, page: 1, page_size: items.length, total_pages: 1 };
  }
  const params = new URLSearchParams();
  if (query.q?.trim()) params.set("q", query.q.trim().slice(0, 100));
  if (query.wilaya) params.set("wilaya", String(query.wilaya));
  if (query.page && query.page > 1) params.set("page", String(query.page));
  params.set("page_size", String(query.page_size ?? 24));
  try {
    const res = await fetch(`${serverEnv.apiUrl}/hotels?${params}`, {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    return (await res.json()) as Paginated<HotelPublic>;
  } catch {
    return null;
  }
}

/**
 * What the poster's QR code opens. No locale prefix on purpose: the site's
 * middleware sends each guest to the request form in their own language.
 */
export function hotelReportUrl(slug: string): string {
  return `${serverEnv.siteUrl}/hotels/${encodeURIComponent(slug)}/report`;
}
