/**
 * Sabtou Hotels — the shapes the hotel endpoints send and accept.
 * Field names are snake_case and mirror the backend schemas (`app/schemas/hotel.py`).
 */
import type { CategorySummary } from "./category";

export type HotelStatus = "pending" | "verified" | "suspended";
export type MemberRole = "owner" | "staff";
export type MoneyMethod = "ccp" | "baridimob" | "bank_transfer" | "cash";

export const HOTEL_AREAS = [
  "room",
  "bathroom",
  "restaurant",
  "pool",
  "lobby",
  "parking",
  "meeting_room",
  "other",
] as const;
export type HotelArea = (typeof HOTEL_AREAS)[number];

export const FOUND_ITEM_STATUSES = ["stored", "reserved", "returned", "disposed"] as const;
export type FoundItemStatus = (typeof FOUND_ITEM_STATUSES)[number];

export const DISPOSAL_METHODS = ["donated", "destroyed", "police"] as const;
export type DisposalMethod = (typeof DISPOSAL_METHODS)[number];

/** A verified hotel, as anyone sees it. */
export interface HotelPublic {
  slug: string;
  name: string;
  city: string;
  wilaya_code: number;
  address: string;
  phone: string;
  stars: number | null;
  retention_days: number;
  courier_available: boolean;
}

export interface HotelListQuery {
  q?: string;
  wilaya?: number;
  page?: number;
  page_size?: number;
}

/** The hotel as its own staff see it. Payout fields are null unless owner. */
export interface Hotel {
  id: string;
  slug: string;
  name: string;
  status: HotelStatus;
  wilaya_code: number;
  city: string;
  address: string;
  phone: string;
  email: string | null;
  stars: number | null;
  legal_name: string | null;
  registration_number: string | null;
  retention_days: number;
  courier_enabled: boolean;
  payout_method: MoneyMethod | null;
  payout_account: string | null;
  verified_at: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
  created_at: string;
}

export interface Membership {
  role: MemberRole;
  hotel: Hotel;
}

export interface HotelApplyPayload {
  name: string;
  wilaya_code: number;
  city: string;
  address: string;
  phone: string;
  email?: string | null;
  stars?: number | null;
  legal_name?: string | null;
  registration_number?: string | null;
}

export interface HotelUpdatePayload {
  name?: string;
  city?: string;
  address?: string;
  phone?: string;
  email?: string | null;
  stars?: number | null;
  legal_name?: string | null;
  registration_number?: string | null;
  retention_days?: number;
  courier_enabled?: boolean;
  payout_method?: MoneyMethod | null;
  payout_account?: string | null;
}

export interface HotelMember {
  user_id: string;
  full_name: string;
  email: string;
  role: MemberRole;
  joined_at: string;
}

export interface HotelOverview {
  items_stored: number;
  items_reserved: number;
  items_returned: number;
  items_disposed: number;
  items_due_soon: number;
  items_overdue: number;
  members: number;
}

export interface CategorySuggestion {
  slug: string;
  score: number;
  source: "image" | "text";
}

export interface FoundItemImage {
  id: string;
  /** Signed, short-lived link to the private photo. */
  url: string;
}

export interface FoundItem {
  id: string;
  reference: string;
  title: string;
  description: string | null;
  category: CategorySummary | null;
  color: string | null;
  brand: string | null;
  found_area: HotelArea;
  room_number: string | null;
  location_detail: string | null;
  found_at: string;
  found_by_name: string | null;
  storage_location: string | null;
  is_document: boolean;
  is_cash: boolean;
  is_valuable: boolean;
  status: FoundItemStatus;
  retention_until: string;
  disposal_method: DisposalMethod | null;
  disposed_at: string | null;
  disposal_note: string | null;
  returned_at: string | null;
  processing_status: "pending" | "embedding" | "matching" | "ready" | "failed";
  category_suggestions: CategorySuggestion[];
  images: FoundItemImage[];
  created_at: string;
  updated_at: string;
}

export interface FoundItemQuery {
  status?: FoundItemStatus;
  area?: HotelArea;
  category_id?: string;
  q?: string;
  due_within_days?: number;
  page?: number;
  page_size?: number;
}

export interface FoundItemPayload {
  title: string;
  description?: string | null;
  category_id?: string | null;
  color?: string | null;
  brand?: string | null;
  found_area: HotelArea;
  room_number?: string | null;
  location_detail?: string | null;
  found_at?: string | null;
  found_by_name?: string | null;
  storage_location?: string | null;
  is_document?: boolean;
  is_cash?: boolean;
  is_valuable?: boolean;
}

export type FoundItemPatch = Partial<FoundItemPayload>;

export interface DisposePayload {
  method: DisposalMethod;
  note?: string | null;
}
