"""Item service: CRUD with ownership enforcement and lifecycle transitions.

Owns the unit of work. Raises domain exceptions; never returns HTTP types.

Creating or re-describing an item schedules the embed → match pipeline. The
enqueue happens *after* the commit, never inside the transaction: a job that
starts before the row is visible would read nothing and mark the item failed.
"""

from __future__ import annotations

import datetime as dt
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
    ValidationError,
)
from app.core.logging import get_logger
from app.core.rewards import mentions_money_offer, reward_for
from app.models.item import Item, ItemClosedReason, ItemStatus, ItemType
from app.models.user import User, UserRole
from app.repositories.category import CategoryRepository
from app.repositories.claim import ClaimRepository
from app.repositories.item import ItemRepository
from app.repositories.match import MatchRepository
from app.schemas.item import ItemCreate, ItemUpdate
from app.services.queue import JobQueue

logger = get_logger(__name__)


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


#  Editing any of these changes what the item *is*, so its embedding is stale
#  and every suggestion derived from it needs recomputing. Editing a phone
#  number or claim question does not.
EMBEDDING_RELEVANT_FIELDS = frozenset(
    {"title", "description", "category_id", "color", "brand"}
)

#  Fields the matcher reads directly rather than through the embedding: the date
#  bounds the candidate window and the wilaya feeds a confidence boost. Editing
#  one leaves the vector valid but the suggestions stale, so it re-runs matching
#  alone — re-embedding an unchanged description would be wasted work.
MATCHING_RELEVANT_FIELDS = frozenset({"lost_or_found_at", "wilaya_code"})

REWARD_IN_TEXT_MESSAGE = (
    "Leave the reward out of the text. Tick the Sabtou reward option instead: "
    "its amount is fixed for each category, so no one can outbid anyone."
)


class ItemService:
    def __init__(self, session: AsyncSession, queue: JobQueue | None = None) -> None:
        self.session = session
        self.items = ItemRepository(session)
        self.categories = CategoryRepository(session)
        #  Optional so existing callers (and tests) work unchanged; a null queue
        #  simply means nothing is scheduled.
        self.queue = queue or JobQueue(None)

    async def _require_category_exists(self, category_id: uuid.UUID | None) -> None:
        if category_id is not None and await self.categories.get(category_id) is None:
            raise NotFoundError("Category not found")

    async def _reward_amount(self, category_id: uuid.UUID | None) -> int:
        """The fixed reward for a category; the owner never sets the figure."""
        category = await self.categories.get(category_id) if category_id else None
        return reward_for(category.slug if category else None)

    async def _reward_locked(self, item: Item) -> bool:
        """Once anyone could have seen the reward and acted on it, it stays put.

        A suggested match means a finder may have seen it; a claim means
        someone relied on it. Changing it after either would let an owner bait
        finders with a reward and then withdraw it.
        """
        if await ClaimRepository(self.session).count_for_item(item.id):
            return True
        live = await MatchRepository(self.session).count_live_by_item([item.id])
        return bool(live.get(item.id))

    @staticmethod
    def _check_reward_text(item_type: ItemType, *texts: str | None) -> None:
        """A lost report may not announce its own reward in free text.

        "Forte récompense" would rebuild the bidding the fixed scale prevents.
        Found reports are not checked: a finder has nothing to offer, and
        "wallet with 2,000 DA inside" is a description, not a bid.
        """
        if item_type != ItemType.lost:
            return
        if any(mentions_money_offer(text) for text in texts):
            raise ValidationError(REWARD_IN_TEXT_MESSAGE, details={"reason": "money_offer"})

    async def _get_or_404(self, item_id: uuid.UUID) -> Item:
        item = await self.items.get_with_relations(item_id)
        if item is None:
            raise NotFoundError("Item not found")
        return item

    @staticmethod
    def _assert_can_manage(item: Item, user: User) -> None:
        if item.user_id != user.id and user.role != UserRole.admin:
            raise PermissionDeniedError("You do not have permission to modify this item")

    # --- Commands ----------------------------------------------------------

    async def create_item(self, user: User, data: ItemCreate) -> Item:
        await self._require_category_exists(data.category_id)
        self._check_reward_text(data.type, data.title, data.description)
        if data.reward_offered and data.type != ItemType.lost:
            raise ValidationError("Only a lost report can offer a reward")
        reward = (
            await self._reward_amount(data.category_id) if data.reward_offered else None
        )
        item = await self.items.create(
            user_id=user.id,
            type=data.type,
            title=data.title,
            description=data.description,
            category_id=data.category_id,
            color=data.color,
            brand=data.brand,
            location_text=data.location_text,
            wilaya_code=data.wilaya_code,
            latitude=data.latitude,
            longitude=data.longitude,
            lost_or_found_at=data.lost_or_found_at,
            claim_questions=data.claim_questions,
            reward_dzd=reward,
        )
        await self.session.commit()
        await self.queue.embed_item(item.id)
        logger.info("item_created", extra={"item_id": str(item.id), "type": item.type.value})
        return await self._get_or_404(item.id)

    async def update_item(self, user: User, item_id: uuid.UUID, data: ItemUpdate) -> Item:
        item = await self._get_or_404(item_id)
        self._assert_can_manage(item, user)
        if item.status == ItemStatus.closed:
            raise ConflictError("Closed items cannot be edited")

        values = data.model_dump(exclude_unset=True)
        if "category_id" in values:
            await self._require_category_exists(values["category_id"])
        self._check_reward_text(item.type, values.get("title"), values.get("description"))
        await self._apply_reward_change(item, values)
        if values:
            await self.items.update(item, **values)
            await self.session.commit()
            if EMBEDDING_RELEVANT_FIELDS & values.keys():
                #  The embed job queues matching itself once the vector is fresh.
                await self.queue.embed_item(item.id)
            elif MATCHING_RELEVANT_FIELDS & values.keys():
                await self.queue.run_matching(item.id)
        return await self._get_or_404(item.id)

    async def _apply_reward_change(self, item: Item, values: dict) -> None:
        """Fold `reward_offered` (and a category change) into `reward_dzd`.

        Mutates `values` in place: `reward_offered` is an input, not a column.
        """
        offered = values.pop("reward_offered", None)
        wants = (item.reward_dzd is not None) if offered is None else offered
        if wants and item.type != ItemType.lost:
            raise ValidationError("Only a lost report can offer a reward")

        category_changed = (
            "category_id" in values and values["category_id"] != item.category_id
        )
        turning = wants != (item.reward_dzd is not None)
        if not turning and not (wants and category_changed):
            return
        if await self._reward_locked(item):
            if turning:
                raise ConflictError(
                    "The reward is locked once your report has a suggested match or a claim"
                )
            return  # a category edit keeps the amount already promised
        values["reward_dzd"] = (
            await self._reward_amount(values.get("category_id", item.category_id))
            if wants
            else None
        )

    async def delete_item(self, user: User, item_id: uuid.UUID) -> None:
        """Soft delete: close the item as `withdrawn` (no hard delete — preserves history)."""
        item = await self._get_or_404(item_id)
        self._assert_can_manage(item, user)
        if item.status != ItemStatus.closed:
            await self.items.update(
                item,
                status=ItemStatus.closed,
                closed_reason=ItemClosedReason.withdrawn,
                closed_at=_now(),
            )
            await self.session.commit()
            logger.info("item_withdrawn", extra={"item_id": str(item.id)})

    async def resolve_item(self, user: User, item_id: uuid.UUID) -> Item:
        """Close the item as `recovered` — the happy ending of the lifecycle."""
        item = await self._get_or_404(item_id)
        self._assert_can_manage(item, user)
        if item.status == ItemStatus.closed:
            raise ConflictError("This item is already closed")

        await self.items.update(
            item,
            status=ItemStatus.closed,
            closed_reason=ItemClosedReason.recovered,
            closed_at=_now(),
        )
        await self.session.commit()
        logger.info("item_resolved", extra={"item_id": str(item.id)})
        return await self._get_or_404(item.id)

    # --- Queries -----------------------------------------------------------

    async def get_item(self, item_id: uuid.UUID) -> Item:
        return await self._get_or_404(item_id)

    async def list_items(
        self,
        *,
        item_type: ItemType | None,
        category_id: uuid.UUID | None,
        status: ItemStatus | None,
        wilaya_code: int | None = None,
        user_id: uuid.UUID | None = None,
        q: str | None = None,
        date_from: dt.datetime | None,
        date_to: dt.datetime | None,
        page: int,
        page_size: int,
    ) -> tuple[list[Item], int]:
        items, total = await self.items.list_filtered(
            item_type=item_type,
            category_id=category_id,
            status=status,
            wilaya_code=wilaya_code,
            user_id=user_id,
            q=q,
            date_from=date_from,
            date_to=date_to,
            limit=page_size,
            offset=(page - 1) * page_size,
        )
        return list(items), total
