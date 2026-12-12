import type {
  AdminActionQuery,
  AdminHotelQuery,
  AdminItemQuery,
  AdminMatchQuery,
  AdminPaymentQuery,
  AdminUserQuery,
} from "@/types/admin";
import type { FoundItemQuery, HotelListQuery } from "@/types/hotel";
import type { ItemQuery } from "@/types/item";

/** Query-key factories — the only place keys are spelled. */
export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

export const categoryKeys = {
  all: ["categories"] as const,
  tree: () => [...categoryKeys.all, "tree"] as const,
};

export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (query: ItemQuery) => [...itemKeys.lists(), query] as const,
  details: () => [...itemKeys.all, "detail"] as const,
  detail: (id: string) => [...itemKeys.details(), id] as const,
};

export const notificationKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  list: (query: object) => [...notificationKeys.lists(), query] as const,
  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
};

export const claimKeys = {
  all: ["claims"] as const,
  forItem: (itemId: string) => [...claimKeys.all, "item", itemId] as const,
  mine: () => [...claimKeys.all, "mine"] as const,
  detail: (id: string) => [...claimKeys.all, "detail", id] as const,
};

export const matchKeys = {
  all: ["matches"] as const,
  forItem: (itemId: string) => [...matchKeys.all, "item", itemId] as const,
  detail: (id: string) => [...matchKeys.all, "detail", id] as const,
};

export const billingKeys = {
  all: ["billing"] as const,
  packs: () => [...billingKeys.all, "packs"] as const,
  /**
   * Invalidated by every unlock and every settled payment. `matchKeys` is
   * invalidated alongside it — the balance and the cards it gates are one piece
   * of state to the user, and refreshing only half of it shows a card that
   * opened next to a chip that still says zero.
   */
  entitlements: () => [...billingKeys.all, "entitlements"] as const,
  payments: () => [...billingKeys.all, "payments"] as const,
  payment: (id: string) => [...billingKeys.all, "payment", id] as const,
};

/**
 * One root for the whole console, so a moderation action can refresh every
 * admin view it might have changed in a single invalidation. The cost is a few
 * extra refetches; the alternative is a stat tile disagreeing with the table
 * beneath it.
 */
export const adminKeys = {
  all: ["admin"] as const,
  stats: () => [...adminKeys.all, "stats"] as const,
  users: (query: AdminUserQuery) => [...adminKeys.all, "users", query] as const,
  user: (id: string) => [...adminKeys.all, "user", id] as const,
  items: (query: AdminItemQuery) => [...adminKeys.all, "items", query] as const,
  item: (id: string) => [...adminKeys.all, "item", id] as const,
  matches: (query: AdminMatchQuery) => [...adminKeys.all, "matches", query] as const,
  payments: (query: AdminPaymentQuery) => [...adminKeys.all, "payments", query] as const,
  payment: (id: string) => [...adminKeys.all, "payment", id] as const,
  actions: (query: AdminActionQuery) => [...adminKeys.all, "actions", query] as const,
  hotels: (query: AdminHotelQuery) => [...adminKeys.all, "hotels", query] as const,
  hotel: (id: string) => [...adminKeys.all, "hotel", id] as const,
  hotelReturns: (status?: string) => [...adminKeys.all, "hotel-returns", status ?? "all"] as const,
  hotelEarnings: (id: string) => [...adminKeys.all, "hotel-earnings", id] as const,
};

/** Sabtou Hotels — the public directory. */
export const hotelKeys = {
  all: ["hotels"] as const,
  list: (query: HotelListQuery) => [...hotelKeys.all, "list", query] as const,
  detail: (slug: string) => [...hotelKeys.all, "detail", slug] as const,
};

/**
 * Sabtou Hotels — staff data. Everything about one hotel hangs off
 * `hotel(id)`, so a mutation invalidates that one prefix.
 */
export const hotelStaffKeys = {
  all: ["hotel-staff"] as const,
  mine: () => [...hotelStaffKeys.all, "mine"] as const,
  hotel: (hotelId: string) => [...hotelStaffKeys.all, "hotel", hotelId] as const,
  detail: (hotelId: string) => [...hotelStaffKeys.hotel(hotelId), "detail"] as const,
  overview: (hotelId: string) => [...hotelStaffKeys.hotel(hotelId), "overview"] as const,
  members: (hotelId: string) => [...hotelStaffKeys.hotel(hotelId), "members"] as const,
  items: (hotelId: string, query: FoundItemQuery) =>
    [...hotelStaffKeys.hotel(hotelId), "items", query] as const,
  item: (hotelId: string, itemId: string) =>
    [...hotelStaffKeys.hotel(hotelId), "item", itemId] as const,
  requests: (hotelId: string, query: object) =>
    [...hotelStaffKeys.hotel(hotelId), "requests", query] as const,
  request: (hotelId: string, requestId: string) =>
    [...hotelStaffKeys.hotel(hotelId), "request", requestId] as const,
  returns: (hotelId: string, status?: string) =>
    [...hotelStaffKeys.hotel(hotelId), "returns", status ?? "all"] as const,
  earnings: (hotelId: string) => [...hotelStaffKeys.hotel(hotelId), "earnings"] as const,
};

/** A hotel guest's own request, keyed by a short hash of the token (never the token). */
export const guestKeys = {
  request: (tokenKey: string) => ["guest-request", tokenKey] as const,
};
