"""A hotel's private register: logging items, their photos, retention, disposal.

Photos are stored under `private/hotels/{hotel}/items/{item}/…`, which the public
`/media` route refuses, and are shown to staff through signed links that expire.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import Any

from fastapi import UploadFile
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
    ValidationError,
)
from app.core.hotels import (
    ITEM_REFERENCE_PREFIX,
    MAX_FOUND_ITEM_PHOTOS,
    RETENTION_MAX_DAYS,
    DisposalMethod,
    FoundItemStatus,
    local_date,
    new_reference,
    today_algiers,
)
from app.core.logging import get_logger
from app.core.signed_media import signed_url
from app.models.category import Category
from app.models.hotel_item import HotelFoundItem, HotelFoundItemImage
from app.models.hotel_request import HotelMatchCandidate
from app.models.user import User
from app.repositories.hotel import HotelFoundItemRepository
from app.schemas.category import CategorySummary
from app.schemas.hotel import (
    CategorySuggestion,
    DisposeRequest,
    FoundItemCreate,
    FoundItemImageRead,
    FoundItemListResponse,
    FoundItemRead,
    FoundItemUpdate,
)
from app.services.hotels.hotel_service import HotelMembership
from app.services.image_service import prepare_upload
from app.services.queue import JobQueue
from app.storage import get_storage

logger = get_logger(__name__)

#: Fields that change what the AI reads: editing one re-embeds the item.
EMBEDDED_FIELDS = frozenset({"title", "description", "category_id", "color", "brand"})
#: A clock a few minutes fast on the phone must not reject an item logged now.
FUTURE_TOLERANCE = dt.timedelta(minutes=10)


def _suggestions(raw: dict[str, Any] | None) -> list[CategorySuggestion]:
    out: list[CategorySuggestion] = []
    for entry in (raw or {}).get("category", [])[:3]:
        try:
            out.append(CategorySuggestion(**entry))
        except (TypeError, ValueError):
            continue
    return out


def item_read(item: HotelFoundItem) -> FoundItemRead:
    return FoundItemRead(
        id=item.id,
        reference=item.reference,
        title=item.title,
        description=item.description,
        category=CategorySummary.model_validate(item.category) if item.category else None,
        color=item.color,
        brand=item.brand,
        found_area=item.found_area,
        room_number=item.room_number,
        location_detail=item.location_detail,
        found_at=item.found_at,
        found_by_name=item.found_by_name,
        storage_location=item.storage_location,
        is_document=item.is_document,
        is_cash=item.is_cash,
        is_valuable=item.is_valuable,
        status=item.status,
        retention_until=item.retention_until,
        disposal_method=item.disposal_method,
        disposed_at=item.disposed_at,
        disposal_note=item.disposal_note,
        returned_at=item.returned_at,
        processing_status=item.processing_status,
        category_suggestions=_suggestions(item.ai_suggestions),
        images=[FoundItemImageRead(id=i.id, url=signed_url(i.image_path)) for i in item.images],
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


class RegisterService:
    def __init__(self, session: AsyncSession, queue: JobQueue | None = None) -> None:
        self.session = session
        self.queue = queue or JobQueue(None)
        self.items = HotelFoundItemRepository(session)
        self.storage = get_storage()

    # --- Reads ----------------------------------------------------------------------

    async def list(
        self,
        membership: HotelMembership,
        *,
        status: str | None,
        area: str | None,
        category_id: uuid.UUID | None,
        q: str | None,
        due_within_days: int | None,
        page: int,
        page_size: int,
    ) -> FoundItemListResponse:
        due_before = (
            today_algiers() + dt.timedelta(days=due_within_days)
            if due_within_days is not None
            else None
        )
        rows, total = await self.items.list_for_hotel(
            membership.hotel.id,
            status=status,
            area=area,
            category_id=category_id,
            q=q,
            due_before=due_before,
            limit=page_size,
            offset=(page - 1) * page_size,
        )
        return FoundItemListResponse(
            items=[item_read(i) for i in rows],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=(total + page_size - 1) // page_size,
        )

    async def get(self, membership: HotelMembership, item_id: uuid.UUID) -> FoundItemRead:
        return item_read(await self._get(membership, item_id))

    async def _get(self, membership: HotelMembership, item_id: uuid.UUID) -> HotelFoundItem:
        item = await self.items.get_for_hotel(membership.hotel.id, item_id)
        if item is None:
            raise NotFoundError("Item not found")
        return item

    async def _reload(self, item_id: uuid.UUID, hotel_id: uuid.UUID) -> HotelFoundItem:
        self.session.expire_all()
        item = await self.items.get_for_hotel(hotel_id, item_id)
        assert item is not None
        return item

    # --- Logging an item ------------------------------------------------------------

    async def _require_category(self, category_id: uuid.UUID | None) -> None:
        if category_id is not None and await self.session.get(Category, category_id) is None:
            raise ValidationError("Unknown category", details={"field": "category_id"})

    @staticmethod
    def _check_found_at(found_at: dt.datetime) -> dt.datetime:
        if found_at.tzinfo is None:
            found_at = found_at.replace(tzinfo=dt.timezone.utc)
        if found_at > dt.datetime.now(dt.timezone.utc) + FUTURE_TOLERANCE:
            raise ValidationError(
                "The date found cannot be in the future", details={"field": "found_at"}
            )
        return found_at

    async def _new_reference(self) -> str:
        for _ in range(10):
            reference = new_reference(ITEM_REFERENCE_PREFIX)
            if not await self.items.reference_exists(reference):
                return reference
        raise ConflictError("Could not allocate a reference; try again")

    async def create(
        self, membership: HotelMembership, user: User, data: FoundItemCreate
    ) -> FoundItemRead:
        await self._require_category(data.category_id)
        found_at = self._check_found_at(data.found_at or dt.datetime.now(dt.timezone.utc))
        hotel = membership.hotel
        item = HotelFoundItem(
            hotel_id=hotel.id,
            reference=await self._new_reference(),
            title=data.title.strip(),
            description=data.description,
            category_id=data.category_id,
            color=data.color,
            brand=data.brand,
            found_area=data.found_area.value,
            room_number=data.room_number,
            location_detail=data.location_detail,
            found_at=found_at,
            found_by_name=data.found_by_name,
            recorded_by=user.id,
            storage_location=data.storage_location,
            is_document=data.is_document,
            is_cash=data.is_cash,
            is_valuable=data.is_valuable,
            status=FoundItemStatus.stored.value,
            #  Snapshot: a later change of the hotel's setting never moves this.
            retention_until=local_date(found_at) + dt.timedelta(days=hotel.retention_days),
            processing_status="pending",
        )
        self.session.add(item)
        await self.session.commit()
        logger.info(
            "hotel_item_logged",
            extra={"hotel_id": str(hotel.id), "item_id": str(item.id), "reference": item.reference},
        )
        #  After the commit: the job reads the row from its own session.
        await self.queue.embed_hotel_item(item.id)
        return item_read(await self._reload(item.id, hotel.id))

    async def update(
        self, membership: HotelMembership, item_id: uuid.UUID, data: FoundItemUpdate
    ) -> FoundItemRead:
        item = await self._get(membership, item_id)
        if item.status not in (FoundItemStatus.stored.value, FoundItemStatus.reserved.value):
            raise ConflictError("A returned or disposed item can no longer be edited")
        changes = data.model_dump(exclude_unset=True)
        if "category_id" in changes:
            await self._require_category(changes["category_id"])
        for required in (
            "title",
            "found_area",
            "found_at",
            "is_document",
            "is_cash",
            "is_valuable",
        ):
            if required in changes and changes[required] is None:
                del changes[required]
        if "found_at" in changes:
            new_found_at = self._check_found_at(changes["found_at"])
            #  Keep the same retention period, counted from the corrected date.
            period = item.retention_until - local_date(item.found_at)
            item.retention_until = local_date(new_found_at) + period
            changes["found_at"] = new_found_at
        reembed = bool(EMBEDDED_FIELDS & changes.keys())
        for field, value in changes.items():
            if hasattr(value, "value"):
                value = value.value
            if isinstance(value, str):
                value = value.strip() or None
            setattr(item, field, value)
        if reembed:
            item.processing_status = "pending"
        await self.session.commit()
        if reembed:
            await self.queue.embed_hotel_item(item.id)
        return item_read(await self._reload(item.id, membership.hotel.id))

    # --- Photos -----------------------------------------------------------------------

    async def add_images(
        self, membership: HotelMembership, item_id: uuid.UUID, uploads: list[UploadFile]
    ) -> FoundItemRead:
        item = await self._get(membership, item_id)
        if item.status in (FoundItemStatus.returned.value, FoundItemStatus.disposed.value):
            raise ConflictError("A returned or disposed item can no longer change")
        remaining = MAX_FOUND_ITEM_PHOTOS - len(item.images)
        if remaining <= 0:
            raise ConflictError(f"An item can have at most {MAX_FOUND_ITEM_PHOTOS} photos")
        if not uploads:
            raise ValidationError("No photo was sent")
        if len(uploads) > remaining:
            raise ValidationError(f"You can add {remaining} more photo(s) to this item")

        created: list[HotelFoundItemImage] = []
        stored: list[str] = []
        try:
            for upload in uploads:
                data = await prepare_upload(upload)
                key = f"private/hotels/{item.hotel_id}/items/{item.id}/{uuid.uuid4().hex}.webp"
                await self.storage.save(key, data, "image/webp")
                stored.append(key)
                image = HotelFoundItemImage(item_id=item.id, image_path=key)
                self.session.add(image)
                created.append(image)
            await self.session.commit()
        except Exception:
            await self.session.rollback()
            for key in stored:
                try:
                    await self.storage.delete(key)
                except Exception:  # noqa: BLE001 - cleanup must not mask the cause
                    logger.warning("orphan_cleanup_failed", extra={"key": key})
            raise
        for image in created:
            await self.queue.embed_hotel_item_image(image.id)
        return item_read(await self._reload(item.id, membership.hotel.id))

    async def delete_image(
        self, membership: HotelMembership, item_id: uuid.UUID, image_id: uuid.UUID
    ) -> FoundItemRead:
        item = await self._get(membership, item_id)
        image = next((i for i in item.images if i.id == image_id), None)
        if image is None:
            raise NotFoundError("Photo not found")
        key = image.image_path
        await self.session.delete(image)
        await self.session.commit()
        try:
            await self.storage.delete(key)
        except Exception:  # noqa: BLE001 - the row is gone; a stray file is harmless
            logger.warning("hotel_image_delete_failed", extra={"key": key})
        return item_read(await self._reload(item.id, membership.hotel.id))

    # --- Retention and disposal --------------------------------------------------------

    async def dispose(
        self, membership: HotelMembership, user: User, item_id: uuid.UUID, data: DisposeRequest
    ) -> FoundItemRead:
        item = await self._get(membership, item_id)
        if item.status == FoundItemStatus.reserved.value:
            raise ConflictError("This item is reserved for a guest", details={"reason": "reserved"})
        if item.status != FoundItemStatus.stored.value:
            raise ConflictError("Only a stored item can be disposed of")
        if item.is_document and data.method != DisposalMethod.police:
            raise ValidationError(
                "Identity documents are always handed to the police",
                details={"reason": "documents_to_police"},
            )
        if today_algiers() < item.retention_until:
            #  Before the deadline: the owner decides, and says why.
            if not membership.is_owner:
                raise PermissionDeniedError(
                    "Only the owner can dispose of an item before its deadline",
                    details={"reason": "before_deadline"},
                )
            if not data.note:
                raise ValidationError(
                    "Say why the item is disposed of before its deadline",
                    details={"field": "note"},
                )
        item.status = FoundItemStatus.disposed.value
        item.disposal_method = data.method.value
        item.disposed_at = dt.datetime.now(dt.timezone.utc)
        item.disposed_by = user.id
        item.disposal_note = data.note
        #  A disposed item can no longer answer anyone's request.
        await self.session.execute(
            update(HotelMatchCandidate)
            .where(
                HotelMatchCandidate.item_id == item.id, HotelMatchCandidate.status == "suggested"
            )
            .values(status="expired")
        )
        await self.session.commit()
        logger.info(
            "hotel_item_disposed",
            extra={"item_id": str(item.id), "method": data.method.value},
        )
        return item_read(await self._reload(item.id, membership.hotel.id))

    async def extend_retention(
        self, membership: HotelMembership, item_id: uuid.UUID, until: dt.date
    ) -> FoundItemRead:
        item = await self._get(membership, item_id)
        if item.status != FoundItemStatus.stored.value:
            raise ConflictError("Only a stored item has a deadline to extend")
        if until <= item.retention_until:
            raise ValidationError(
                "The new deadline must be later than the current one",
                details={"field": "retention_until"},
            )
        latest = local_date(item.found_at) + dt.timedelta(days=RETENTION_MAX_DAYS)
        if until > latest:
            raise ValidationError(
                f"An item is kept at most {RETENTION_MAX_DAYS} days",
                details={"field": "retention_until"},
            )
        item.retention_until = until
        await self.session.commit()
        return item_read(await self._reload(item.id, membership.hotel.id))
