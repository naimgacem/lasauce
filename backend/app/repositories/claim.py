"""Claim repository."""

from __future__ import annotations

import uuid
from collections.abc import Sequence

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import joinedload

from app.models.claim import Claim, ClaimStatus, RewardStatus
from app.models.item import Item, ItemType
from app.models.match import Match
from app.repositories.base import BaseRepository


class ClaimRepository(BaseRepository[Claim]):
    model = Claim

    async def get_with_relations(self, claim_id: uuid.UUID) -> Claim | None:
        """Load a claim with everything authorisation and rendering need:
        the claimant, the item, and the item's owner (for the contact reveal)."""
        result = await self.session.execute(
            select(Claim)
            .where(Claim.id == claim_id)
            .options(
                joinedload(Claim.claimant),
                joinedload(Claim.item).joinedload(Item.user),
            )
        )
        return result.unique().scalar_one_or_none()

    async def list_for_item(self, item_id: uuid.UUID) -> Sequence[Claim]:
        result = await self.session.execute(
            select(Claim)
            .where(Claim.item_id == item_id)
            .options(joinedload(Claim.claimant))
            .order_by(Claim.created_at.desc())
        )
        return result.unique().scalars().all()

    async def list_for_claimant(self, claimant_id: uuid.UUID) -> Sequence[Claim]:
        result = await self.session.execute(
            select(Claim)
            .where(Claim.claimant_id == claimant_id)
            .options(
                joinedload(Claim.claimant),
                joinedload(Claim.item).joinedload(Item.user),
            )
            .order_by(Claim.created_at.desc())
        )
        return result.unique().scalars().all()

    async def get_open_for(
        self, item_id: uuid.UUID, claimant_id: uuid.UUID
    ) -> Claim | None:
        result = await self.session.execute(
            select(Claim).where(
                Claim.item_id == item_id,
                Claim.claimant_id == claimant_id,
                Claim.status == ClaimStatus.pending.value,
            )
        )
        return result.scalar_one_or_none()

    async def list_other_pending(
        self, item_id: uuid.UUID, exclude_id: uuid.UUID
    ) -> Sequence[Claim]:
        """Pending claims on the same item, minus the one being approved."""
        result = await self.session.execute(
            select(Claim).where(
                Claim.item_id == item_id,
                Claim.id != exclude_id,
                Claim.status == ClaimStatus.pending.value,
            )
        )
        return result.scalars().all()

    async def count_for_item(self, item_id: uuid.UUID) -> int:
        """Every claim ever made on an item, whatever its state."""
        total = await self.session.scalar(
            select(func.count()).select_from(Claim).where(Claim.item_id == item_id)
        )
        return int(total or 0)

    # --- Evidence for the reviewer ----------------------------------------

    async def best_linked_match(
        self, item: Item, claimant_id: uuid.UUID
    ) -> tuple[Match, Item] | None:
        """The claimant's own report that the AI paired with `item`, best first.

        Matches are stored lost→found, so the claimant's report sits on the
        other side from `item`. Rejected and expired pairs still count: the
        question is whether the claimant reported this object independently,
        not whether the suggestion is still on screen.
        """
        if item.type == ItemType.found:
            own_side, other_side = Match.found_item_id, Match.lost_item_id
        else:
            own_side, other_side = Match.lost_item_id, Match.found_item_id
        result = await self.session.execute(
            select(Match, Item)
            .join(Item, Item.id == other_side)
            .where(own_side == item.id, Item.user_id == claimant_id)
            .order_by(Match.confidence.desc())
            .limit(1)
        )
        row = result.first()
        return (row[0], row[1]) if row else None

    async def count_rejected_for_claimant(
        self, claimant_id: uuid.UUID, exclude_item_id: uuid.UUID
    ) -> int:
        total = await self.session.scalar(
            select(func.count())
            .select_from(Claim)
            .where(
                Claim.claimant_id == claimant_id,
                Claim.item_id != exclude_item_id,
                Claim.status == ClaimStatus.rejected.value,
            )
        )
        return int(total or 0)

    async def count_unpaid_for_owner(self, user_id: uuid.UUID) -> int:
        """Rewards this person promised as the owner and a finder says went unpaid.

        The owner is the claimant on a found report and the reporter on a lost one.
        """
        total = await self.session.scalar(
            select(func.count())
            .select_from(Claim)
            .join(Item, Item.id == Claim.item_id)
            .where(
                Claim.reward_status == RewardStatus.unpaid.value,
                or_(
                    and_(Item.type == ItemType.found, Claim.claimant_id == user_id),
                    and_(Item.type == ItemType.lost, Item.user_id == user_id),
                ),
            )
        )
        return int(total or 0)

    # --- Admin -------------------------------------------------------------

    async def list_pending_for_item(self, item_id: uuid.UUID) -> Sequence[Claim]:
        result = await self.session.execute(
            select(Claim).where(
                Claim.item_id == item_id, Claim.status == ClaimStatus.pending.value
            )
        )
        return result.scalars().all()

    async def count_pending_by_item(
        self, item_ids: Sequence[uuid.UUID]
    ) -> dict[uuid.UUID, int]:
        if not item_ids:
            return {}
        result = await self.session.execute(
            select(Claim.item_id, func.count())
            .where(Claim.item_id.in_(list(item_ids)), Claim.status == ClaimStatus.pending.value)
            .group_by(Claim.item_id)
        )
        return {item_id: int(n) for item_id, n in result.all()}

    async def count_by_claimant(self, claimant_id: uuid.UUID) -> int:
        total = await self.session.scalar(
            select(func.count()).select_from(Claim).where(Claim.claimant_id == claimant_id)
        )
        return int(total or 0)
