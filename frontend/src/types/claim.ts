/**
 * Claim contracts — the "prove it's yours" handshake.
 *
 * `contact` is populated by the server ONLY when the claim is approved and the
 * caller is one of the two participants. The UI must never try to synthesise it.
 */

export type ClaimStatus = "pending" | "approved" | "rejected" | "withdrawn";

/**
 * The Sabtou reward on an approved claim. Sabtou never moves the money: these
 * record the finder's word on what happened at the handover.
 */
export type RewardStatus = "promised" | "paid" | "unpaid";

/** The claimant's own report that the AI paired with this one. */
export interface LinkedReport {
  /** 0..1, as on a match card. */
  confidence: number;
  /** 0..1, null when either side has no photo. */
  photo_similarity: number | null;
  /** Published before this report: they reported it independently. */
  posted_before: boolean;
  posted_at: string;
}

/** Reviewer only: what the finder sees instead of the reward. */
export interface ClaimEvidence {
  linked_report: LinkedReport | null;
  account_created_at: string;
  rejected_claims: number;
  unpaid_rewards: number;
  strength: "strong" | "medium" | "weak";
}

export interface ClaimAnswer {
  /** Snapshotted at submission time so it survives later question edits. */
  question: string;
  answer: string;
}

/** Non-identifying summary — safe to show the owner while a claim is pending. */
export interface ClaimClaimant {
  id: string;
  full_name: string;
}

/** Released only once the claim is approved. */
export interface ClaimContact {
  full_name: string;
  email: string;
  phone: string | null;
}

export interface Claim {
  id: string;
  item_id: string;
  status: ClaimStatus;
  message: string | null;
  answers: ClaimAnswer[];
  claimant: ClaimClaimant;
  created_at: string;
  resolved_at: string | null;
  contact: ClaimContact | null;
  /** Null when there is no reward, AND while a finder is still choosing
   *  between claims on their found report: the reward must not decide. */
  reward_dzd?: number | null;
  reward_status?: RewardStatus | null;
  reward_settled_at?: string | null;
  /** The owner confirmed the object is back in their hands. */
  returned_at?: string | null;
  /** Which side of the handover the viewer is on. */
  viewer_role?: "owner" | "finder" | null;
  evidence?: ClaimEvidence | null;
}

export interface CreateClaimPayload {
  message?: string;
  answers: ClaimAnswer[];
  /** Found reports: the owner offers the Sabtou reward for the category. */
  offer_reward?: boolean;
}
