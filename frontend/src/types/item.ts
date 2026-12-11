import type { CategorySummary } from "@/types/category";

export type ItemType = "lost" | "found";
export type ItemStatus = "open" | "matched" | "claimed" | "closed";
export type ItemClosedReason =
  | "recovered"
  | "expired"
  /** The reporter took it down. */
  | "withdrawn"
  | "duplicate"
  /** A moderator took it down. */
  | "removed";

/** ML pipeline state — orthogonal to the business `status`. */
export type ProcessingStatus =
  | "pending"
  | "embedding"
  | "matching"
  | "ready"
  | "failed";

export interface ItemImage {
  id: string;
  item_id: string;
  image_path: string;
  created_at: string;
}

export interface Item {
  id: string;
  user_id: string;
  type: ItemType;
  status: ItemStatus;
  processing_status: ProcessingStatus;
  title: string;
  description: string;
  category_id: string | null;
  category: CategorySummary | null;
  color: string | null;
  brand: string | null;
  location_text: string | null;
  /** Algerian wilaya code (1–58); the label is resolved client-side. */
  wilaya_code: number | null;
  latitude: number | null;
  longitude: number | null;
  lost_or_found_at: string;
  /** Verification questions a claimant must answer. Public — a claimant has to
   *  read them — so they must not give the answer away. */
  claim_questions: string[];
  /** The Sabtou reward the owner offers, in whole DZD; null when none.
   *  Lost reports only. The amount is fixed per category, never chosen. */
  reward_dzd: number | null;
  closed_reason: ItemClosedReason | null;
  closed_at: string | null;
  images: ItemImage[];
  created_at: string;
  updated_at: string;
}

/** Filters + pagination accepted by `GET /items`. */
export interface ItemQuery {
  type?: ItemType;
  status?: ItemStatus;
  category_id?: string;
  wilaya_code?: number;
  q?: string;
  date_from?: string;
  date_to?: string;
  user_id?: string;
  page?: number;
  page_size?: number;
}

export interface CreateItemPayload {
  type: ItemType;
  title: string;
  description: string;
  category_id?: string | null;
  color?: string | null;
  brand?: string | null;
  location_text?: string | null;
  wilaya_code?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  lost_or_found_at: string;
  claim_questions?: string[];
  /** Lost reports only: offer the Sabtou reward for the category. No amount
   *  is sent; the server applies the fixed scale. */
  reward_offered?: boolean;
}

export type UpdateItemPayload = Partial<Omit<CreateItemPayload, "type">>;
