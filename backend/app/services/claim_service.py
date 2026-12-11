"""Claim service — the "prove it's yours" handshake, and the handover after it.

Authorisation model:
  * anyone authenticated may claim an open item they do **not** own
  * only the item owner may approve or reject
  * only the claimant may withdraw
  * only the two participants may read a claim
  * after approval, only the owner of the object confirms it was returned, and
    only the finder confirms the reward (see "roles" below)

Privacy: contact details are attached by `_to_read` and **only** when the claim
is approved and the caller is a participant. Every read path goes through it, so
there is one place to audit rather than one per endpoint.

Roles. The claim is symmetric, so "the reporter" is not always the same person.
On a found report the reporter is the finder and the claimant the owner; on a
lost report it is the other way round. The handover needs the real-world roles
(who gets the object back, who is thanked), so `_owner_id` and `_finder_id`
derive them from the item type.

The Sabtou reward (see `core/rewards.py`). Its amount is fixed per category, so
every claim on an object carries the same one. Two rules here make sure it can't
be bid on anyway:
  * a finder reviewing claims on their found report never sees which claimants
    offered it (`_to_read`); they see `ClaimEvidence` instead, and the queue is
    sorted by it;
  * claims that name a reward or offer money are refused (`submit`).
The reward is paid in hand after the object is returned; Sabtou records the
promise and the finder's word on whether it was kept.
"""

from __future__ import annotations

import datetime as dt
import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
    ValidationError,
)
from app.core.logging import get_logger
from app.core.rewards import mentions_money_offer, reward_for
from app.models.claim import Claim, ClaimStatus, RewardStatus
from app.models.item import Item, ItemClosedReason, ItemStatus, ItemType
from app.models.notification import NotificationType
from app.models.user import User, UserRole
from app.repositories.claim import ClaimRepository
from app.repositories.item import ItemRepository
from app.schemas.claim import (
    ClaimClaimant,
    ClaimContact,
    ClaimCreate,
    ClaimEvidence,
    ClaimRead,
    LinkedReport,
)
from app.services.notification_service import NotificationService

logger = get_logger(__name__)

MONEY_OFFER_MESSAGE = (
    "Leave money out of your claim. The Sabtou reward is the same for everyone "
    "who claims this object, so the reporter decides on your answers alone."
)

# --- Evidence scoring ---------------------------------------------------------
#
# A few points, each tied to a fact the reviewer can read on the card. The total
# only orders the queue and picks the strength chip; the facts are shown too,
# so the reviewer can always see why one claim sits above another.

#: The notification threshold: a pairing the engine would have announced.
STRONG_LINK = 0.70
#: The two photos look alike (the image floor in `ml/scoring.py` is 0.65).
SIMILAR_PHOTO = 0.80
#: An account this old was not opened to answer this report.
ESTABLISHED_ACCOUNT = dt.timedelta(days=30)
#: Two turned-down claims elsewhere is a pattern; one is a mistake.
REJECTED_CLAIMS_FLAG = 2


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _owner_id(claim: Claim) -> uuid.UUID:
    """The person the object belongs to."""
    return claim.claimant_id if claim.item.type == ItemType.found else claim.item.user_id


def _finder_id(claim: Claim) -> uuid.UUID:
    """The person who has the object and is thanked with the reward."""
    return claim.item.user_id if claim.item.type == ItemType.found else claim.claimant_id


class ClaimService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.claims = ClaimRepository(session)
        self.items = ItemRepository(session)
        self.notifications = NotificationService(session)

    # --- Reads -------------------------------------------------------------

    @staticmethod
    def _to_read(
        claim: Claim, viewer: User, evidence: ClaimEvidence | None = None
    ) -> ClaimRead:
        """Serialise a claim for `viewer`, attaching what they have earned.

        THE privacy rule of the product. Contact details are released when the
        claim is approved and the viewer is one of the two participants — the
        owner sees the claimant's details, the claimant sees the owner's.

        And the fairness rule of the reward: on a found report, the finder does
        not learn which claimants offered the reward until they have approved
        one. On a lost report the reward is the reporter's own and public, so
        there is nothing to hide.
        """
        item = claim.item
        is_owner = item.user_id == viewer.id
        is_claimant = claim.claimant_id == viewer.id
        approved = claim.status == ClaimStatus.approved.value

        contact: ClaimContact | None = None
        if approved and (is_owner or is_claimant):
            counterpart = claim.claimant if is_owner else item.user
            contact = ClaimContact(
                full_name=counterpart.full_name,
                email=counterpart.email,
                phone=counterpart.phone,
            )

        viewer_role = None
        if viewer.id == _owner_id(claim):
            viewer_role = "owner"
        elif viewer.id == _finder_id(claim):
            viewer_role = "finder"

        reward_hidden = (
            item.type == ItemType.found and viewer_role == "finder" and not approved
        )

        return ClaimRead(
            id=claim.id,
            item_id=claim.item_id,
            status=ClaimStatus(claim.status),
            message=claim.message,
            answers=claim.answers,
            claimant=ClaimClaimant(
                id=claim.claimant.id, full_name=claim.claimant.full_name
            ),
            created_at=claim.created_at,
            resolved_at=claim.resolved_at,
            contact=contact,
            reward_dzd=None if reward_hidden else claim.reward_dzd,
            reward_status=(
                None
                if reward_hidden or claim.reward_status is None
                else RewardStatus(claim.reward_status)
            ),
            reward_settled_at=None if reward_hidden else claim.reward_settled_at,
            returned_at=claim.returned_at,
            viewer_role=viewer_role,
            evidence=evidence,
        )

    async def _get_item(self, item_id: uuid.UUID) -> Item:
        item = await self.items.get_with_relations(item_id)
        if item is None:
            raise NotFoundError("Item not found")
        return item

    async def _get_claim(self, claim_id: uuid.UUID) -> Claim:
        claim = await self.claims.get_with_relations(claim_id)
        if claim is None:
            raise NotFoundError("Claim not found")
        return claim

    @staticmethod
    def _assert_participant(claim: Claim, user: User) -> None:
        if (
            claim.item.user_id != user.id
            and claim.claimant_id != user.id
            and user.role != UserRole.admin
        ):
            raise NotFoundError("Claim not found")  # don't confirm existence

    async def get_claim(self, user: User, claim_id: uuid.UUID) -> ClaimRead:
        claim = await self._get_claim(claim_id)
        self._assert_participant(claim, user)
        return self._to_read(claim, user)

    async def list_for_item(self, user: User, item_id: uuid.UUID) -> list[ClaimRead]:
        """Owner-only: the queue of people claiming this item, strongest first.

        Pending claims are ordered by evidence, so the claim the platform can
        best vouch for is the first one the reviewer reads. Settled ones follow,
        newest first.
        """
        item = await self._get_item(item_id)
        if item.user_id != user.id and user.role != UserRole.admin:
            raise PermissionDeniedError("Only the reporter can see claims on this item")

        rows = await self.claims.list_for_item(item_id)
        scored: list[tuple[ClaimRead, int]] = []
        for claim in rows:
            claim.item = item  # already loaded; avoids a lazy-load per row
            evidence, score = await self._evidence(item, claim)
            scored.append((self._to_read(claim, user, evidence), score))

        pending = [(r, s) for r, s in scored if r.status == ClaimStatus.pending]
        settled = [(r, s) for r, s in scored if r.status != ClaimStatus.pending]
        pending.sort(key=lambda pair: (-pair[1], pair[0].created_at))
        settled.sort(key=lambda pair: pair[0].created_at, reverse=True)
        return [r for r, _ in pending + settled]

    async def list_mine(self, user: User) -> list[ClaimRead]:
        rows = await self.claims.list_for_claimant(user.id)
        return [self._to_read(c, user) for c in rows]

    async def _evidence(self, item: Item, claim: Claim) -> tuple[ClaimEvidence, int]:
        """The facts Sabtou can vouch for about one claim, and a sort score."""
        score = 0
        linked: LinkedReport | None = None

        pair = await self.claims.best_linked_match(item, claim.claimant_id)
        if pair is not None:
            match, other = pair
            posted_before = other.created_at < item.created_at
            linked = LinkedReport(
                confidence=match.confidence,
                photo_similarity=match.image_score,
                posted_before=posted_before,
                posted_at=other.created_at,
            )
            score += 2 if match.confidence >= STRONG_LINK else 1
            if posted_before:
                score += 1
            if match.image_score is not None and match.image_score >= SIMILAR_PHOTO:
                score += 1

        account_created_at = claim.claimant.created_at
        if _now() - account_created_at >= ESTABLISHED_ACCOUNT:
            score += 1

        rejected = await self.claims.count_rejected_for_claimant(claim.claimant_id, item.id)
        if rejected >= REJECTED_CLAIMS_FLAG:
            score -= 1

        # Only an owner can leave a reward unpaid; on a lost report the
        # claimant is the finder, so their record is not the question.
        unpaid = 0
        if item.type == ItemType.found:
            unpaid = await self.claims.count_unpaid_for_owner(claim.claimant_id)
            if unpaid:
                score -= 2

        strength = "strong" if score >= 3 else "medium" if score >= 1 else "weak"
        return (
            ClaimEvidence(
                linked_report=linked,
                account_created_at=account_created_at,
                rejected_claims=rejected,
                unpaid_rewards=unpaid,
                strength=strength,
            ),
            score,
        )

    # --- Commands ----------------------------------------------------------

    async def submit(
        self, user: User, item_id: uuid.UUID, data: ClaimCreate
    ) -> ClaimRead:
        item = await self._get_item(item_id)

        if item.user_id == user.id:
            raise ValidationError("You can't claim your own report")
        if item.status == ItemStatus.closed:
            raise ConflictError("This report is closed")
        if item.status == ItemStatus.claimed:
            raise ConflictError("This item has already been claimed")

        # Every question must be answered, so an owner can actually judge.
        if item.claim_questions:
            answered = {a.question for a in data.answers}
            missing = [q for q in item.claim_questions if q not in answered]
            if missing:
                raise ValidationError("Please answer all the reporter's questions")
        if not item.claim_questions and not (data.message or "").strip():
            raise ValidationError("Add a short message so the reporter can verify you")

        # No bidding around the fixed reward in free text.
        texts = [data.message or "", *(a.answer for a in data.answers)]
        if any(mentions_money_offer(text) for text in texts):
            raise ValidationError(MONEY_OFFER_MESSAGE, details={"reason": "money_offer"})

        # On a lost report the reward is the reporter's own, already public.
        # On a found report the claimant is the owner and may offer it now, at
        # the amount fixed for the object's category, never their own figure.
        if item.type == ItemType.lost:
            reward = item.reward_dzd
        elif data.offer_reward:
            reward = reward_for(item.category.slug if item.category else None)
        else:
            reward = None

        claim = Claim(
            item_id=item.id,
            claimant_id=user.id,
            message=data.message,
            answers=[a.model_dump() for a in data.answers],
            reward_dzd=reward,
        )
        self.session.add(claim)
        try:
            await self.session.flush()
        except IntegrityError as exc:
            await self.session.rollback()
            # The partial unique index caught a duplicate open claim.
            raise ConflictError("You already have a pending claim on this item") from exc

        await self.notifications.create(
            user_id=item.user_id,
            type_=NotificationType.item_claimed,
            title="Someone thinks this is theirs",
            body=f'A claim was submitted on "{item.title}". Review their answers to decide.',
            item_id=item.id,
            commit=False,
        )
        await self.session.commit()

        logger.info(
            "claim_submitted",
            extra={"item_id": str(item.id), "claim_id": str(claim.id)},
        )
        return await self.get_claim(user, claim.id)

    async def approve(self, user: User, claim_id: uuid.UUID) -> ClaimRead:
        claim = await self._get_claim(claim_id)
        item = claim.item

        if item.user_id != user.id and user.role != UserRole.admin:
            raise PermissionDeniedError("Only the reporter can approve a claim")
        if claim.status != ClaimStatus.pending.value:
            raise ConflictError(f"This claim is already {claim.status}")

        now = _now()
        claim.status = ClaimStatus.approved.value
        claim.resolved_at = now
        if claim.reward_dzd is not None:
            claim.reward_status = RewardStatus.promised.value
        item.status = ItemStatus.claimed

        # Approving one claim settles the item, so every other open claim on it
        # is answered too — leaving them pending would strand those people.
        for other in await self.claims.list_other_pending(item.id, claim.id):
            other.status = ClaimStatus.rejected.value
            other.resolved_at = now
            await self.notifications.create(
                user_id=other.claimant_id,
                type_=NotificationType.match_confirmed,
                title="This item was claimed by someone else",
                body=f'The reporter approved another claim on "{item.title}".',
                item_id=item.id,
                commit=False,
            )

        body = f'You can now contact the reporter of "{item.title}" to arrange the handover.'
        if claim.reward_dzd is not None:
            if item.type == ItemType.found:
                body += (
                    " Check the object in person, then give the finder the "
                    f"{claim.reward_dzd} DZD reward you offered."
                )
            else:
                body += (
                    f" The owner's {claim.reward_dzd} DZD reward is paid in hand "
                    "once they have their object back."
                )
        await self.notifications.create(
            user_id=claim.claimant_id,
            type_=NotificationType.match_confirmed,
            title="Your claim was approved",
            body=body,
            item_id=item.id,
            commit=False,
        )
        await self.session.commit()

        logger.info("claim_approved", extra={"claim_id": str(claim.id)})
        return await self.get_claim(user, claim.id)

    async def reject(self, user: User, claim_id: uuid.UUID) -> ClaimRead:
        claim = await self._get_claim(claim_id)

        if claim.item.user_id != user.id and user.role != UserRole.admin:
            raise PermissionDeniedError("Only the reporter can reject a claim")
        if claim.status != ClaimStatus.pending.value:
            raise ConflictError(f"This claim is already {claim.status}")

        claim.status = ClaimStatus.rejected.value
        claim.resolved_at = _now()
        await self.notifications.create(
            user_id=claim.claimant_id,
            type_=NotificationType.system,
            title="Your claim wasn't approved",
            body=f'The reporter of "{claim.item.title}" didn\'t recognise your answers.',
            item_id=claim.item_id,
            commit=False,
        )
        await self.session.commit()

        logger.info("claim_rejected", extra={"claim_id": str(claim.id)})
        return await self.get_claim(user, claim.id)

    async def withdraw(self, user: User, claim_id: uuid.UUID) -> ClaimRead:
        claim = await self._get_claim(claim_id)

        if claim.claimant_id != user.id:
            raise PermissionDeniedError("Only the claimant can withdraw a claim")
        if claim.status != ClaimStatus.pending.value:
            raise ConflictError(f"This claim is already {claim.status}")

        claim.status = ClaimStatus.withdrawn.value
        claim.resolved_at = _now()
        await self.session.commit()
        return await self.get_claim(user, claim.id)

    # --- Handover ----------------------------------------------------------

    async def confirm_return(self, user: User, claim_id: uuid.UUID) -> ClaimRead:
        """The owner has their object back: record it and close the report.

        Only the owner can say so, since only they know the object is really
        theirs and really back. Idempotent: confirming twice changes nothing.
        """
        claim = await self._get_claim(claim_id)
        if user.id != _owner_id(claim):
            raise PermissionDeniedError("Only the owner can confirm the object is back")
        if claim.status != ClaimStatus.approved.value:
            raise ConflictError("Only an approved claim can be handed over")
        if claim.returned_at is not None:
            return self._to_read(claim, user)

        now = _now()
        claim.returned_at = now
        item = claim.item
        if item.status != ItemStatus.closed:
            item.status = ItemStatus.closed
            item.closed_reason = ItemClosedReason.recovered
            item.closed_at = now

        body = f'The owner confirmed that "{item.title}" is back with them. Thank you.'
        if claim.reward_status == RewardStatus.promised.value:
            body += f" Did you receive the {claim.reward_dzd} DZD reward? Let us know."
        await self.notifications.create(
            user_id=_finder_id(claim),
            type_=NotificationType.item_closed,
            title="Object returned",
            body=body,
            item_id=item.id,
            commit=False,
        )
        await self.session.commit()

        logger.info("claim_returned", extra={"claim_id": str(claim.id)})
        return await self.get_claim(user, claim.id)

    async def settle_reward(
        self, user: User, claim_id: uuid.UUID, *, received: bool
    ) -> ClaimRead:
        """The finder's word on the reward: received, or not paid.

        `paid` is final. `unpaid` can still turn into `paid` if the owner makes
        it right, which is the point of telling them.
        """
        claim = await self._get_claim(claim_id)
        if user.id != _finder_id(claim):
            raise PermissionDeniedError("Only the finder can confirm the reward")
        if claim.status != ClaimStatus.approved.value:
            raise ConflictError("Only an approved claim has a reward to settle")
        if claim.reward_dzd is None:
            raise ConflictError("No reward was promised on this claim")
        if claim.reward_status == RewardStatus.paid.value:
            raise ConflictError("The reward is already confirmed as received")

        claim.reward_status = (
            RewardStatus.paid.value if received else RewardStatus.unpaid.value
        )
        claim.reward_settled_at = _now()

        if not received:
            await self.notifications.create(
                user_id=_owner_id(claim),
                type_=NotificationType.system,
                title="Reward reported unpaid",
                body=(
                    f'The finder says the {claim.reward_dzd} DZD reward for '
                    f'"{claim.item.title}" was not paid. Settle it with them and '
                    "ask them to confirm, or it stays on your record."
                ),
                item_id=claim.item_id,
                commit=False,
            )
        await self.session.commit()

        logger.info(
            "claim_reward_settled",
            extra={"claim_id": str(claim.id), "received": received},
        )
        return await self.get_claim(user, claim.id)
