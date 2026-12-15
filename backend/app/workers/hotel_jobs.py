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

from sqlalchemy import select, text, update
from sqlalchemy.orm import selectinload

from app.core.logging import get_logger
from app.db.session import AsyncSessionLocal
from app.models.hotel_item import HotelFoundItem, HotelFoundItemImage
from app.storage import get_storage

logger = get_logger(__name__)

STUCK_AFTER = dt.timedelta(minutes=15)
SWEEP_BATCH = 50
#: New items arriving within this window share one rematch of the open requests.
REMATCH_DELAY_SECONDS = 15


async def enqueue_rematch(ctx: dict[str, Any], hotel_id: uuid.UUID) -> None:
    """One deferred rematch per hotel: a burst of new items triggers it once."""
    await ctx["redis"].enqueue_job(
        "rematch_open_requests",
        str(hotel_id),
        _job_id=f"rematch-open-requests:{hotel_id}",
        _defer_by=REMATCH_DELAY_SECONDS,
    )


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
            await enqueue_rematch(ctx, item.hotel_id)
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
            hotel_id = await session.scalar(
                select(HotelFoundItem.hotel_id).where(HotelFoundItem.id == image.item_id)
            )
            if hotel_id is not None:
                await enqueue_rematch(ctx, hotel_id)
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


# --- Requests: embedding and matching inside one hotel ---------------------------------

#: Candidates kept per request, and the confidence below which none is shown.
TOP_CANDIDATES = 8
MIN_CONFIDENCE = 0.35
#: Staff are notified when a candidate reaches this.
NOTIFY_CONFIDENCE = 0.70


def _cos(a: Any, b: Any) -> float:
    import math

    num = sum(x * y for x, y in zip(a, b, strict=True))
    den = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)) or 1.0
    return num / den


def _clamp(value: float) -> float:
    return max(0.0, min(1.0, value))


def score_candidate(
    req: Any, item: Any, text_sim: float, image_sim: float | None
) -> tuple[float, float, list[dict[str, str]]]:
    """Confidence that a register item answers a request, with its reasons.

    Text and photo similarity are rescaled from their typical ranges; the stay
    window, room, area, category, colour and brand then move the score.
    """
    from app.core.hotels import local_date

    reasons: list[dict[str, str]] = []
    t = _clamp((text_sim - 0.25) / 0.6)
    if image_sim is not None:
        i = _clamp((image_sim - 0.55) / 0.35)
        base = 0.55 * t + 0.45 * i
        if i >= 0.5:
            reasons.append({"code": "photo_similar", "tone": "positive"})
    else:
        base = 0.85 * t
    if t >= 0.5:
        reasons.append({"code": "text_similar", "tone": "positive"})

    found = local_date(item.found_at)
    if req.check_in <= found <= req.check_out + dt.timedelta(days=1):
        base += 0.12
        reasons.append({"code": "during_stay", "tone": "positive"})
    elif req.check_out < found <= req.check_out + dt.timedelta(days=7):
        base += 0.05
        reasons.append({"code": "after_stay", "tone": "neutral"})
    elif found < req.check_in:
        base -= 0.15
        reasons.append({"code": "before_stay", "tone": "negative"})

    if req.room_number and item.room_number:
        if req.room_number.strip().lower() == item.room_number.strip().lower():
            base += 0.10
            reasons.append({"code": "same_room", "tone": "positive"})
        elif item.found_area in ("room", "bathroom"):
            base -= 0.05
            reasons.append({"code": "other_room", "tone": "negative"})
    if req.area and req.area == item.found_area:
        base += 0.04
        reasons.append({"code": "same_area", "tone": "positive"})
    if req.category_id and item.category_id:
        if req.category_id == item.category_id:
            base += 0.05
            reasons.append({"code": "same_category", "tone": "positive"})
        else:
            base -= 0.08
            reasons.append({"code": "other_category", "tone": "negative"})
    if req.color and item.color and req.color.strip().lower() in item.color.lower():
        base += 0.03
        reasons.append({"code": "same_color", "tone": "positive"})
    if req.brand and item.brand and req.brand.strip().lower() == item.brand.strip().lower():
        base += 0.05
        reasons.append({"code": "same_brand", "tone": "positive"})
    return round(_clamp(base) * 0.99, 4), round(t, 4), reasons


def _request_document(req: Any) -> str:
    parts = [req.title.strip(), req.description.strip()]
    if req.color:
        parts.append(f"color: {req.color}")
    if req.brand:
        parts.append(f"brand: {req.brand}")
    return ". ".join(parts)


async def process_hotel_request(ctx: dict[str, Any], request_id_str: str) -> str:
    """Embed a guest's request and rank the hotel's stored items against it."""
    from sqlalchemy.dialects.postgresql import insert

    from app.ml.image import encode_images
    from app.ml.text import encode_one
    from app.models.hotel_request import (
        HotelMatchCandidate,
        HotelRequest,
        HotelRequestEvent,
        HotelRequestImage,
    )
    from app.models.notification import NotificationType
    from app.services.hotels.request_service import notify_staff

    request_id = uuid.UUID(request_id_str)
    async with AsyncSessionLocal() as session:
        #  One matching run per request at a time: a new request and its photo
        #  each enqueue a run, and two at once would announce the same match twice.
        await session.execute(
            text("SELECT pg_advisory_xact_lock(hashtext(:key))"), {"key": request_id_str}
        )
        req = (
            await session.execute(
                select(HotelRequest)
                .options(selectinload(HotelRequest.images))
                .where(HotelRequest.id == request_id)
            )
        ).scalar_one_or_none()
        if req is None or req.status not in ("open", "waiting"):
            return "skipped"
        vector = encode_one(_request_document(req))
        req.text_embedding = vector
        storage = get_storage()
        request_vectors: list[list[float]] = []
        for image in req.images:
            if image.image_embedding is None:
                blob = await storage.open(image.image_path)
                image.image_embedding = encode_images([blob])[0]
            request_vectors.append(list(image.image_embedding))

        items = list(
            (
                await session.execute(
                    select(HotelFoundItem)
                    .options(selectinload(HotelFoundItem.images))
                    .where(
                        HotelFoundItem.hotel_id == req.hotel_id,
                        HotelFoundItem.status == "stored",
                        HotelFoundItem.text_embedding.is_not(None),
                    )
                )
            ).scalars()
        )
        scored = []
        for item in items:
            text_sim = _cos(vector, item.text_embedding)
            image_sim = None
            item_vectors = [i.image_embedding for i in item.images if i.image_embedding is not None]
            if request_vectors and item_vectors:
                image_sim = max(_cos(a, b) for a in request_vectors for b in item_vectors)
            confidence, t, reasons = score_candidate(req, item, text_sim, image_sim)
            if confidence >= MIN_CONFIDENCE:
                scored.append((confidence, t, image_sim, reasons, item))
        scored.sort(key=lambda row: -row[0])

        previous = {
            c.item_id: c
            for c in (
                await session.execute(
                    select(HotelMatchCandidate).where(HotelMatchCandidate.request_id == req.id)
                )
            ).scalars()
        }
        notify = False
        for confidence, t, image_sim, reasons, item in scored[:TOP_CANDIDATES]:
            old = previous.get(item.id)
            if old is not None and old.status in ("dismissed", "approved"):
                continue  # a person's decision stands
            if confidence >= NOTIFY_CONFIDENCE and (
                old is None or old.confidence < NOTIFY_CONFIDENCE
            ):
                notify = True
            stmt = insert(HotelMatchCandidate).values(
                id=uuid.uuid4(),
                hotel_id=req.hotel_id,
                request_id=req.id,
                item_id=item.id,
                status="suggested",
                text_score=t,
                image_score=image_sim,
                confidence=confidence,
                explanation=reasons,
            )
            await session.execute(
                stmt.on_conflict_do_update(
                    constraint="uq_hotel_match_candidates_request_id_item_id",
                    set_={
                        "status": "suggested",
                        "text_score": t,
                        "image_score": image_sim,
                        "confidence": confidence,
                        "explanation": reasons,
                    },
                )
            )
        req.processing_status = "ready"
        if notify:
            session.add(
                HotelRequestEvent(
                    request_id=req.id,
                    hotel_id=req.hotel_id,
                    type="candidate_found",
                    actor_kind="system",
                    guest_visible=False,
                    data={"confidence": scored[0][0]},
                )
            )
            await notify_staff(
                session,
                req.hotel_id,
                type_=NotificationType.hotel_match,
                title=f"Objet probable pour {req.reference_code}",
                body=f"« {scored[0][4].title} » correspond à {round(scored[0][0] * 100)} %.",
                request_id=req.id,
            )
        await session.commit()
        _ = HotelRequestImage  # imported for the relationship's mapper
    logger.info(
        "hotel_request_matched",
        extra={"request_id": request_id_str, "kept": len(scored[:TOP_CANDIDATES])},
    )
    return "matched"


async def rematch_open_requests(ctx: dict[str, Any], hotel_id_str: str) -> int:
    """A new or edited register item may answer a request already waiting."""
    from app.models.hotel_request import HotelRequest

    async with AsyncSessionLocal() as session:
        ids = list(
            (
                await session.execute(
                    select(HotelRequest.id).where(
                        HotelRequest.hotel_id == uuid.UUID(hotel_id_str),
                        HotelRequest.status.in_(("open", "waiting")),
                    )
                )
            ).scalars()
        )
    for request_id in ids:
        await ctx["redis"].enqueue_job("process_hotel_request", str(request_id))
    return len(ids)


async def expire_hotel_requests(ctx: dict[str, Any]) -> int:
    """Close requests nobody answered before their deadline."""
    from app.models.hotel_request import HotelMatchCandidate, HotelRequest, HotelRequestEvent

    now = dt.datetime.now(dt.timezone.utc)
    async with AsyncSessionLocal() as session:
        rows = list(
            (
                await session.execute(
                    select(HotelRequest).where(
                        HotelRequest.status.in_(("open", "waiting")), HotelRequest.open_until < now
                    )
                )
            ).scalars()
        )
        for req in rows:
            req.status = "expired"
            req.closed_at = now
            req.guest_id_number = None
            session.add(
                HotelRequestEvent(
                    request_id=req.id, hotel_id=req.hotel_id, type="expired", actor_kind="system"
                )
            )
            await session.execute(
                update(HotelMatchCandidate)
                .where(
                    HotelMatchCandidate.request_id == req.id,
                    HotelMatchCandidate.status == "suggested",
                )
                .values(status="expired")
            )
        await session.commit()
    return len(rows)
