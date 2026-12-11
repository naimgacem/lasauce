"""Claim schemas (DTOs).

The privacy rule of the whole product lives here: `ClaimRead.contact` is only
ever populated by `ClaimService` for an **approved** claim, and only for the two
participants. No other response type carries a user's email or phone.

The fairness rule of the reward lives next to it: `ClaimRead.reward_dzd` is
withheld from the finder while they are still choosing between claims, so the
reward can never decide who gets the object. They decide on `evidence`.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.claim import ClaimStatus, RewardStatus

MAX_CLAIM_QUESTIONS = 2


class ClaimAnswer(BaseModel):
    """One answer, with the question snapshotted at submission time."""

    question: str = Field(max_length=300)
    answer: str = Field(min_length=1, max_length=500)


class ClaimCreate(BaseModel):
    message: str | None = Field(default=None, max_length=1000)
    answers: list[ClaimAnswer] = Field(default_factory=list, max_length=MAX_CLAIM_QUESTIONS)
    #  On a found report, the claimant (the owner) may offer the Sabtou reward
    #  for its category. Ignored on a lost report, whose reward is the report's own.
    offer_reward: bool = False


class ClaimContact(BaseModel):
    """Released only once a claim is approved."""

    full_name: str
    email: str
    phone: str | None


class ClaimClaimant(BaseModel):
    """Non-identifying claimant summary, safe to show the owner while pending."""

    id: uuid.UUID
    full_name: str


class LinkedReport(BaseModel):
    """The claimant's own report that the AI matched with this one, if any."""

    #  0..1 — the suggestion's confidence, as on a match card.
    confidence: float
    #  0..1 photo similarity, null when either side has no photo.
    photo_similarity: float | None = None
    #  True when the claimant's report was published before this one: they
    #  reported the object independently, not after seeing this report.
    posted_before: bool
    posted_at: dt.datetime


class ClaimEvidence(BaseModel):
    """What the reviewer sees instead of the reward: facts Sabtou can check.

    Shown only to the reporter reviewing the claim. The answers themselves are
    judged by the reporter; these are the signals the platform already has.
    """

    linked_report: LinkedReport | None = None
    account_created_at: dt.datetime
    #  The claimant's claims on other reports that were turned down.
    rejected_claims: int = 0
    #  Times a finder reported that this person did not pay a promised reward.
    unpaid_rewards: int = 0
    #  Summary used to sort the queue: strongest evidence first.
    strength: Literal["strong", "medium", "weak"]


class ClaimRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    item_id: uuid.UUID
    status: ClaimStatus
    message: str | None
    answers: list[ClaimAnswer]
    claimant: ClaimClaimant
    created_at: dt.datetime
    resolved_at: dt.datetime | None
    #  Populated only when status == approved AND the caller is a participant.
    contact: ClaimContact | None = None

    #  The Sabtou reward promised with this claim, in DZD. Null both when there
    #  is none and when the viewer is the finder still reviewing the claim.
    reward_dzd: int | None = None
    reward_status: RewardStatus | None = None
    reward_settled_at: dt.datetime | None = None
    #  The owner confirmed the object is back in their hands.
    returned_at: dt.datetime | None = None
    #  Which side of the handover the viewer is on, so the client can show the
    #  right confirmation: the owner confirms the return, the finder the reward.
    viewer_role: Literal["owner", "finder"] | None = None
    #  Reviewer only (see `ClaimEvidence`).
    evidence: ClaimEvidence | None = None


class RewardSettle(BaseModel):
    """The finder's word on the reward, once the object has changed hands."""

    received: bool


class ClaimListResponse(BaseModel):
    items: list[ClaimRead]
    total: int
