"""Worker jobs for Sabtou Hotels registers.

`embed_hotel_item` reads the item's text (title, description, category, colour,
brand — the same document builder as public reports) and, while the item has no
photo-based suggestion yet, proposes a category from the words.
`embed_hotel_item_image` encodes one photo with CLIP and, for the item's first
photo, proposes a category from the picture; a photo is better evidence than
words, so its suggestion replaces the text one.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import Any

from sqlalchemy import select, update
from sqlalchemy.orm import selectinload

from app.core.logging import get_logger
from app.db.session import AsyncSessionLocal
from app.models.hotel_item import HotelFoundItem, HotelFoundItemImage
from app.storage import get_storage

logger = get_logger(__name__)

STUCK_AFTER = dt.timedelta(minutes=15)
SWEEP_BATCH = 50


def _has_image_suggestion(suggestions: dict[str, Any] | None) -> bool:
    return any(s.get("source") == "image" for s in (suggestions or {}).get("category", []))


async def embed_hotel_item(ctx: dict[str, Any], item_id_str: str) -> str:
    from app.ml.text import build_document, encode_one
    from app.ml.zero_shot import suggest_from_text

    item_id = uuid.UUID(item_id_str)
    async with AsyncSessionLocal() as session:
        try:
            row = await session.execute(
                select(HotelFoundItem)
                .options(selectinload(HotelFoundItem.category))
                .where(HotelFoundItem.id == item_id)
            )
            item = row.scalar_one_or_none()
            if item is None:
                logger.info("embed_hotel_item_missing", extra={"item_id": item_id_str})
                return "missing"
            await session.execute(
                update(HotelFoundItem)
                .where(HotelFoundItem.id == item_id)
                .values(processing_status="embedding")
            )
            await session.commit()

            vector = encode_one(build_document(item))
            from_text = suggest_from_text(
                vector,
                title=item.title,
                description=item.description,
                is_document=item.is_document,
            )
            #  Re-read under a row lock: the photo job may have written its
            #  suggestion while this one was encoding, and a photo wins.
            current = await session.scalar(
                select(HotelFoundItem.ai_suggestions)
                .where(HotelFoundItem.id == item_id)
                .with_for_update()
            )
            suggestions = dict(current or {})
            if not _has_image_suggestion(suggestions):
                suggestions["category"] = from_text
            await session.execute(
                update(HotelFoundItem)
                .where(HotelFoundItem.id == item_id)
                .values(
                    text_embedding=vector, ai_suggestions=suggestions, processing_status="ready"
                )
            )
            await session.commit()
            logger.info("hotel_item_embedded", extra={"item_id": item_id_str})
        except Exception:
            logger.exception("embed_hotel_item_failed", extra={"item_id": item_id_str})
            await session.rollback()
            await session.execute(
                update(HotelFoundItem)
                .where(HotelFoundItem.id == item_id)
                .values(processing_status="failed")
            )
            await session.commit()
            raise
    return "embedded"


async def embed_hotel_item_image(ctx: dict[str, Any], image_id_str: str) -> str:
    from app.ml.image import encode_images
    from app.ml.zero_shot import suggest_from_image

    image_id = uuid.UUID(image_id_str)
    async with AsyncSessionLocal() as session:
        try:
            image = await session.get(HotelFoundItemImage, image_id)
            if image is None:
                logger.info("embed_hotel_image_missing", extra={"image_id": image_id_str})
                return "missing"
            blob = await get_storage().open(image.image_path)
            vector = encode_images([blob])[0]
            await session.execute(
                update(HotelFoundItemImage)
                .where(HotelFoundItemImage.id == image_id)
                .values(image_embedding=vector)
            )
            #  Locked read-modify-write, paired with the text job's.
            current = await session.execute(
                select(HotelFoundItem.ai_suggestions)
                .where(HotelFoundItem.id == image.item_id)
                .with_for_update()
            )
            row = current.first()
            if row is not None and not _has_image_suggestion(row[0]):
                suggestions = dict(row[0] or {})
                suggestions["category"] = suggest_from_image(vector)
                await session.execute(
                    update(HotelFoundItem)
                    .where(HotelFoundItem.id == image.item_id)
                    .values(ai_suggestions=suggestions)
                )
            await session.commit()
            logger.info("hotel_image_embedded", extra={"image_id": image_id_str})
        except Exception:
            logger.exception("embed_hotel_image_failed", extra={"image_id": image_id_str})
            await session.rollback()
            raise
    return "embedded"


async def sweep_hotels(ctx: dict[str, Any]) -> int:
    """Re-enqueue register items whose embedding never finished."""
    cutoff = dt.datetime.now(dt.timezone.utc) - STUCK_AFTER
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(HotelFoundItem.id)
            .where(
                HotelFoundItem.status.in_(("stored", "reserved")),
                HotelFoundItem.processing_status.in_(("pending", "embedding", "failed")),
                HotelFoundItem.updated_at < cutoff,
            )
            .limit(SWEEP_BATCH)
        )
        stuck = [row[0] for row in result]
    for item_id in stuck:
        await ctx["redis"].enqueue_job("embed_hotel_item", str(item_id))
    if stuck:
        logger.info("hotel_sweep_requeued", extra={"count": len(stuck)})
    return len(stuck)
