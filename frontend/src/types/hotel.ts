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
  requests_open: number;
  returns_active: number;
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

// --- Guest requests, the staff inbox and returns -----------------------------------

export type RequestStatus =
  | "open"
  | "waiting"
  | "approved"
  | "closed"
  | "declined"
  | "expired"
  | "canceled";
export const REQUEST_STATUSES: RequestStatus[] = [
  "open",
  "waiting",
  "approved",
  "closed",
  "declined",
  "expired",
  "canceled",
];
export const DECLINE_REASONS = [
  "not_found",
  "ownership_unverified",
  "not_our_hotel",
  "duplicate",
  "other",
] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];
export type ReturnStatus =
  | "awaiting_choice"
  | "awaiting_pickup"
  | "awaiting_payment"
  | "preparing"
  | "in_transit"
  | "completed"
  | "canceled";
export type ReturnMethod = "reception" | "proxy" | "courier";
export type DeliveryMode = "stopdesk" | "home";
export type ShipmentStatus =
  | "pending_booking"
  | "booked"
  | "handed_over"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "failed"
  | "canceled";

export interface RequestPayload {
  check_in: string;
  check_out: string;
  room_number?: string | null;
  booking_name: string;
  booking_reference?: string | null;
  area?: HotelArea | null;
  area_detail?: string | null;
  noticed_on?: string | null;
  title: string;
  description: string;
  category_id?: string | null;
  color?: string | null;
  brand?: string | null;
  secret_detail: string;
  /** ID card or passport number, compared by the staff with the check-in. */
  id_number: string;
  guest_email: string;
  guest_phone: string;
  guest_locale: "fr" | "ar" | "en";
  website?: string;
}

export interface RequestCreated {
  reference: string;
  token: string;
}

export interface RequestEvent {
  type: string;
  actor_kind: "guest" | "staff" | "system" | "admin";
  created_at: string;
  data: Record<string, unknown>;
}

export interface Shipment {
  status: ShipmentStatus;
  provider: string;
  tracking_number: string | null;
  parcel_code: string;
  delivery_mode: DeliveryMode;
  events: { status: string; at: string }[];
  booked_at: string | null;
  handed_over_at: string | null;
  delivered_at: string | null;
}

export interface HotelReturn {
  id: string;
  status: ReturnStatus;
  method: ReturnMethod | null;
  proxy_name: string | null;
  pickup_failed_attempts: number;
  collected_by_name: string | null;
  delivery_mode: DeliveryMode | null;
  recipient_name: string | null;
  recipient_phone: string | null;
  dest_wilaya_code: number | null;
  dest_commune: string | null;
  dest_address: string | null;
  courier_price: number | null;
  service_fee: number | null;
  hotel_share: number | null;
  total_amount: number | null;
  quote_expires_at: string | null;
  paid_at: string | null;
  completed_at: string | null;
  canceled_at: string | null;
  cancel_reason: string | null;
  shipment: Shipment | null;
}

export interface GuestRequest {
  reference: string;
  status: RequestStatus;
  created_at: string;
  open_until: string;
  hotel: { name: string; slug: string; city: string; phone: string; address: string };
  check_in: string;
  check_out: string;
  room_number: string | null;
  area: HotelArea | null;
  title: string;
  description: string;
  color: string | null;
  brand: string | null;
  photos: string[];
  events: RequestEvent[];
  matched_item: { reference: string; title: string; photo_url: string | null } | null;
  hotel_return: HotelReturn | null;
  decline_reason: DeclineReason | null;
}

export interface PickupCodeIssued {
  code: string;
  hotel_return: HotelReturn;
}

export interface CourierChoicePayload {
  delivery_mode: DeliveryMode;
  wilaya_code: number;
  commune: string;
  address?: string | null;
  recipient_name: string;
  recipient_phone: string;
}

export interface CourierRates {
  zone: number;
  rates: { delivery_mode: DeliveryMode; courier_price: number; service_fee: number; total_amount: number }[];
}

export interface MatchReason {
  code: string;
  tone: "positive" | "negative" | "neutral";
}

export interface MatchCandidate {
  id: string;
  status: "suggested" | "dismissed" | "approved" | "expired";
  confidence: number;
  text_score: number;
  image_score: number | null;
  reasons: MatchReason[];
  item: FoundItem;
}

export interface StaffRequestSummary {
  id: string;
  reference: string;
  status: RequestStatus;
  created_at: string;
  title: string;
  booking_name: string;
  check_in: string;
  check_out: string;
  room_number: string | null;
  photo_url: string | null;
  best_confidence: number | null;
  candidates_count: number;
  return_status: ReturnStatus | null;
}

export interface StaffRequestList {
  items: StaffRequestSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  counts: Partial<Record<RequestStatus, number>>;
}

export interface StaffRequest {
  id: string;
  reference: string;
  status: RequestStatus;
  created_at: string;
  open_until: string;
  processing_status: string;
  check_in: string;
  check_out: string;
  room_number: string | null;
  booking_name: string;
  booking_reference: string | null;
  area: HotelArea | null;
  area_detail: string | null;
  noticed_on: string | null;
  title: string;
  description: string;
  category_id: string | null;
  color: string | null;
  brand: string | null;
  secret_detail: string;
  /** Shown until the staff decide, then erased (null). */
  guest_id_number: string | null;
  guest_email: string;
  guest_phone: string;
  guest_locale: string;
  photos: string[];
  decline_reason: DeclineReason | null;
  staff_note: string | null;
  decided_at: string | null;
  matched_item: FoundItem | null;
  candidates: MatchCandidate[];
  events: RequestEvent[];
  hotel_return: HotelReturn | null;
}

export interface StaffReturnSummary {
  id: string;
  status: ReturnStatus;
  method: ReturnMethod | null;
  request_id: string;
  request_reference: string;
  guest_name: string;
  item_reference: string;
  item_title: string;
  storage_location: string | null;
  total_amount: number | null;
  hotel_share: number | null;
  updated_at: string;
  shipment: Shipment | null;
}

export interface HotelEarnings {
  earned_total: number;
  paid_out_total: number;
  balance: number;
  returns_count: number;
  payouts: { id: string; amount: number; returns_count: number; method: string; reference: string; paid_at: string }[];
  recent: StaffReturnSummary[];
}
