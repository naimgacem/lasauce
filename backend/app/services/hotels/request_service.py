"""Sabtou Hotels — guest requests and the staff inbox.

A guest sends a request from the hotel's page without an account and keeps a
private link to it. Staff see the request with the AI's ranked candidates from
their own register, and approve one, ask the guest to wait, or decline.
"""

from __future__ import annotations

import datetime as dt
import hashlib
import math
import uuid
from typing import Any

from fastapi import UploadFile
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.core.hotels import (
    MAX_REQUEST_PHOTOS,
    REQUEST_OPEN_DAYS,
    REQUEST_REFERENCE_PREFIX,
    new_reference,
)
from app.core.logging import get_logger
from app.core.security import generate_refresh_token, hash_refresh_token
from app.core.signed_media import signed_url
from app.models.category import Category
from app.models.hotel import Hotel, HotelMember
from app.models.hotel_item import HotelFoundItem
from app.models.hotel_request import (
    HotelMatchCandidate,
    HotelRequest,
    HotelRequestEvent,
    HotelRequestImage,
)
from app.models.hotel_return import HotelReturn
from app.models.notification import NotificationType
from app.models.user import User
from app.schemas.hotel_request import (
    ApproveRequest,
    CandidateRead,
    DeclineRequest,
    EventRead,
    GuestRequestRead,
    HotelBrief,
    MatchedItemBrief,
    Reason,
    RequestCreate,
    RequestCreated,
    ReturnRead,
    ShipmentRead,
    StaffRequestList,
    StaffRequestRead,
    StaffRequestSummary,
)
from app.services.hotels.hotel_service import HotelMembership
from app.services.hotels.register_service import item_read
from app.services.image_service import prepare_upload
from app.services.notification_service import NotificationService
from app.services.queue import JobQueue
from app.storage import get_storage

logger = get_logger(__name__)

OPEN_STATUSES = ("open", "waiting")
#: Statuses a guest can still act on (cancel, add photos).
GUEST_EDITABLE = ("open", "waiting")


def _now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def shipment_read(ret: HotelReturn) -> ShipmentRead | None:
    s = ret.shipment
    if s is None:
        return None
    return ShipmentRead(
        status=s.status,
        provider=s.provider,
        tracking_number=s.tracking_number,
        parcel_code=s.parcel_code,
        delivery_mode=s.delivery_mode,
        events=list(s.events or []),
        booked_at=s.booked_at,
        handed_over_at=s.handed_over_at,
        delivered_at=s.delivered_at,
    )


def return_read(ret: HotelReturn | None) -> ReturnRead | None:
    if ret is None:
        return None
    return ReturnRead(
        id=ret.id,
        status=ret.status,
        method=ret.method,
        proxy_name=ret.proxy_name,
        pickup_failed_attempts=ret.pickup_failed_attempts,
        collected_by_name=ret.collected_by_name,
        delivery_mode=ret.delivery_mode,
        recipient_name=ret.recipient_name,
        recipient_phone=ret.recipient_phone,
        dest_wilaya_code=ret.dest_wilaya_code,
        dest_commune=ret.dest_commune,
        dest_address=ret.dest_address,
        courier_price=ret.courier_price,
        service_fee=ret.service_fee,
        hotel_share=ret.hotel_share,
        total_amount=ret.total_amount,
        quote_expires_at=ret.quote_expires_at,
        paid_at=ret.paid_at,
        completed_at=ret.completed_at,
        canceled_at=ret.canceled_at,
        cancel_reason=ret.cancel_reason,
        shipment=shipment_read(ret),
    )


def add_event(
    session: AsyncSession,
    req: HotelRequest,
    type_: str,
    *,
    actor: str,
    user_id: uuid.UUID | None = None,
    guest_visible: bool = True,
    data: dict[str, Any] | None = None,
) -> None:
    session.add(
        HotelRequestEvent(
            request_id=req.id,
            hotel_id=req.hotel_id,
            type=type_,
            actor_kind=actor,
            actor_user_id=user_id,
            guest_visible=guest_visible,
            data=data or {},
        )
    )


async def notify_staff(
    session: AsyncSession,
    hotel_id: uuid.UUID,
    *,
    type_: NotificationType,
    title: str,
    body: str,
    request_id: uuid.UUID | None = None,
) -> None:
    members = (
        await session.execute(select(HotelMember.user_id).where(HotelMember.hotel_id == hotel_id))
    ).scalars()
    service = NotificationService(session)
    for user_id in members:
        await service.create(
            user_id=user_id,
            type_=type_,
            title=title,
            body=body,
            hotel_id=hotel_id,
            hotel_request_id=request_id,
            commit=False,
        )


def _event_reads(events: list[HotelRequestEvent], *, guest: bool) -> list[EventRead]:
    return [
        EventRead(type=e.type, actor_kind=e.actor_kind, created_at=e.created_at, data=e.data or {})
        for e in events
        if e.guest_visible or not guest
    ]


class RequestService:
    def __init__(self, session: AsyncSession, queue: JobQueue | None = None) -> None:
        self.session = session
        self.queue = queue or JobQueue(None)
        self.storage = get_storage()

    # --- Loading -----------------------------------------------------------------------

    def _options(self) -> list[Any]:
        return [
            selectinload(HotelRequest.images),
            selectinload(HotelRequest.hotel),
            selectinload(HotelRequest.matched_item).selectinload(HotelFoundItem.images),
            selectinload(HotelRequest.matched_item).selectinload(HotelFoundItem.category),
        ]

    async def by_token(self, token: str) -> HotelRequest:
        row = await self.session.execute(
            select(HotelRequest)
            .execution_options(populate_existing=True)
            .options(*self._options())
            .where(HotelRequest.access_token_hash == hash_refresh_token(token))
        )
        req = row.scalar_one_or_none()
        if req is None:
            raise NotFoundError("Request not found")
        return req

    async def _for_hotel(self, hotel_id: uuid.UUID, request_id: uuid.UUID) -> HotelRequest:
        row = await self.session.execute(
            select(HotelRequest)
            .execution_options(populate_existing=True)
            .options(*self._options())
            .where(HotelRequest.id == request_id, HotelRequest.hotel_id == hotel_id)
        )
        req = row.scalar_one_or_none()
        if req is None:
            raise NotFoundError("Request not found")
        return req

    async def _events(self, request_id: uuid.UUID) -> list[HotelRequestEvent]:
        rows = await self.session.execute(
            select(HotelRequestEvent)
            .where(HotelRequestEvent.request_id == request_id)
            .order_by(HotelRequestEvent.created_at)
        )
        return list(rows.scalars())

    async def live_return(self, request_id: uuid.UUID) -> HotelReturn | None:
        row = await self.session.execute(
            select(HotelReturn)
            .options(selectinload(HotelReturn.shipment))
            .where(HotelReturn.request_id == request_id, HotelReturn.status != "canceled")
        )
        return row.scalar_one_or_none()

    # --- Guest -------------------------------------------------------------------------

    async def create_public(
        self, slug: str, data: RequestCreate, *, client_ip: str | None
    ) -> RequestCreated:
        hotel = (
            await self.session.execute(
                select(Hotel).where(Hotel.slug == slug, Hotel.status == "verified")
            )
        ).scalar_one_or_none()
        if hotel is None:
            raise NotFoundError("Hotel not found")
        if (
            data.category_id is not None
            and await self.session.get(Category, data.category_id) is None
        ):
            raise ValidationError("Unknown category", details={"field": "category_id"})
        token = generate_refresh_token()
        reference = await self._new_reference()
        if data.website:
            #  A bot filled the hidden field: answer like a success, store nothing.
            logger.info("hotel_request_honeypot", extra={"hotel_id": str(hotel.id)})
            return RequestCreated(reference=reference, token=token)
        req = HotelRequest(
            hotel_id=hotel.id,
            reference_code=reference,
            access_token_hash=hash_refresh_token(token),
            status="open",
            open_until=_now() + dt.timedelta(days=REQUEST_OPEN_DAYS),
            check_in=data.check_in,
            check_out=data.check_out,
            room_number=data.room_number,
            booking_name=data.booking_name.strip(),
            booking_reference=data.booking_reference,
            area=data.area.value if data.area else None,
            area_detail=data.area_detail,
            noticed_on=data.noticed_on,
            title=data.title.strip(),
            description=data.description.strip(),
            category_id=data.category_id,
            color=data.color,
            brand=data.brand,
            secret_detail=data.secret_detail.strip(),
            guest_id_number=data.id_number.strip(),
            guest_email=str(data.guest_email),
            guest_phone=data.guest_phone.strip(),
            guest_locale=data.guest_locale,
            submitted_ip_hash=hashlib.sha256(client_ip.encode()).hexdigest() if client_ip else None,
        )
        self.session.add(req)
        await self.session.flush()
        add_event(self.session, req, "submitted", actor="guest")
        await notify_staff(
            self.session,
            hotel.id,
            type_=NotificationType.hotel_request,
            title=f"Nouvelle demande {reference}",
            body=f"{req.booking_name} cherche : {req.title}",
            request_id=req.id,
        )
        await self.session.commit()
        await self.queue.enqueue("process_hotel_request", str(req.id))
        logger.info("hotel_request_created", extra={"request_id": str(req.id)})
        return RequestCreated(reference=reference, token=token)

    async def _new_reference(self) -> str:
        for _ in range(10):
            reference = new_reference(REQUEST_REFERENCE_PREFIX)
            exists = await self.session.scalar(
                select(HotelRequest.id).where(HotelRequest.reference_code == reference)
            )
            if exists is None:
                return reference
        raise ConflictError("Could not allocate a reference; try again")

    async def guest_read(self, req: HotelRequest) -> GuestRequestRead:
        events = await self._events(req.id)
        ret = await self.live_return(req.id)
        item = req.matched_item if req.status in ("approved", "closed") else None
        return GuestRequestRead(
            reference=req.reference_code,
            status=req.status,
            created_at=req.created_at,
            open_until=req.open_until,
            hotel=HotelBrief(
                name=req.hotel.name,
                slug=req.hotel.slug,
                city=req.hotel.city,
                phone=req.hotel.phone,
                address=req.hotel.address,
            ),
            check_in=req.check_in,
            check_out=req.check_out,
            room_number=req.room_number,
            area=req.area,
            title=req.title,
            description=req.description,
            color=req.color,
            brand=req.brand,
            photos=[signed_url(i.image_path) for i in req.images],
            events=_event_reads(events, guest=True),
            matched_item=MatchedItemBrief(
                reference=item.reference,
                title=item.title,
                photo_url=signed_url(item.images[0].image_path) if item.images else None,
            )
            if item
            else None,
            hotel_return=return_read(ret),
            decline_reason=req.decline_reason,
        )

    async def guest_cancel(self, req: HotelRequest) -> GuestRequestRead:
        if req.status not in GUEST_EDITABLE:
            raise ConflictError("This request can no longer be canceled")
        req.status = "canceled"
        req.closed_at = _now()
        req.guest_id_number = None
        await self._expire_candidates(req.id)
        add_event(self.session, req, "canceled", actor="guest")
        await self.session.commit()
        return await self.guest_read(await self.by_token_id(req.id))

    async def by_token_id(self, request_id: uuid.UUID) -> HotelRequest:
        row = await self.session.execute(
            select(HotelRequest)
            .execution_options(populate_existing=True)
            .options(*self._options())
            .where(HotelRequest.id == request_id)
        )
        return row.scalar_one()

    async def guest_add_photos(
        self, req: HotelRequest, uploads: list[UploadFile]
    ) -> GuestRequestRead:
        if req.status not in GUEST_EDITABLE:
            raise ConflictError("This request can no longer change")
        remaining = MAX_REQUEST_PHOTOS - len(req.images)
        if not uploads:
            raise ValidationError("No photo was sent")
        if len(uploads) > remaining:
            raise ValidationError(f"You can add {max(remaining, 0)} more photo(s)")
        for upload in uploads:
            data = await prepare_upload(upload)
            key = f"private/hotels/{req.hotel_id}/requests/{req.id}/{uuid.uuid4().hex}.webp"
            await self.storage.save(key, data, "image/webp")
            self.session.add(HotelRequestImage(request_id=req.id, image_path=key))
        add_event(self.session, req, "photo_added", actor="guest", data={"count": len(uploads)})
        await self.session.commit()
        await self.queue.enqueue("process_hotel_request", str(req.id))
        return await self.guest_read(await self.by_token_id(req.id))

    # --- Staff inbox -------------------------------------------------------------------

    async def staff_list(
        self, membership: HotelMembership, *, status: str | None, page: int, page_size: int
    ) -> StaffRequestList:
        hotel_id = membership.hotel.id
        base = select(HotelRequest).where(HotelRequest.hotel_id == hotel_id)
        if status:
            base = base.where(HotelRequest.status == status)
        total = int(
            await self.session.scalar(select(func.count()).select_from(base.subquery())) or 0
        )
        rows = await self.session.execute(
            base.options(selectinload(HotelRequest.images))
            .order_by(HotelRequest.created_at.desc())
            .limit(page_size)
            .offset((page - 1) * page_size)
        )
        reqs = list(rows.scalars())
        ids = [r.id for r in reqs]
        best: dict[uuid.UUID, tuple[float, int]] = {}
        returns: dict[uuid.UUID, str] = {}
        if ids:
            agg = await self.session.execute(
                select(
                    HotelMatchCandidate.request_id,
                    func.max(HotelMatchCandidate.confidence),
                    func.count(),
                )
                .where(
                    HotelMatchCandidate.request_id.in_(ids),
                    HotelMatchCandidate.status == "suggested",
                )
                .group_by(HotelMatchCandidate.request_id)
            )
            best = {rid: (conf, count) for rid, conf, count in agg}
            ret_rows = await self.session.execute(
                select(HotelReturn.request_id, HotelReturn.status).where(
                    HotelReturn.request_id.in_(ids), HotelReturn.status != "canceled"
                )
            )
            returns = dict(ret_rows.all())
        counts_rows = await self.session.execute(
            select(HotelRequest.status, func.count())
            .where(HotelRequest.hotel_id == hotel_id)
            .group_by(HotelRequest.status)
        )
        return StaffRequestList(
            items=[
                StaffRequestSummary(
                    id=r.id,
                    reference=r.reference_code,
                    status=r.status,
                    created_at=r.created_at,
                    title=r.title,
                    booking_name=r.booking_name,
                    check_in=r.check_in,
                    check_out=r.check_out,
                    room_number=r.room_number,
                    photo_url=signed_url(r.images[0].image_path) if r.images else None,
                    best_confidence=best.get(r.id, (None, 0))[0],
                    candidates_count=best.get(r.id, (None, 0))[1],
                    return_status=returns.get(r.id),
                )
                for r in reqs
            ],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=max(1, math.ceil(total / page_size)),
            counts=dict(counts_rows.all()),
        )

    async def staff_get(
        self, membership: HotelMembership, request_id: uuid.UUID
    ) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        cand_rows = await self.session.execute(
            select(HotelMatchCandidate)
            .options(
                selectinload(HotelMatchCandidate.item).selectinload(HotelFoundItem.images),
                selectinload(HotelMatchCandidate.item).selectinload(HotelFoundItem.category),
            )
            .where(
                HotelMatchCandidate.request_id == req.id,
                HotelMatchCandidate.status.in_(("suggested", "approved")),
            )
            .order_by(HotelMatchCandidate.confidence.desc())
        )
        candidates = [
            CandidateRead(
                id=c.id,
                status=c.status,
                confidence=c.confidence,
                text_score=c.text_score,
                image_score=c.image_score,
                reasons=[Reason(**r) for r in (c.explanation or [])],
                item=item_read(c.item),
            )
            for c in cand_rows.scalars()
        ]
        events = await self._events(req.id)
        ret = await self.live_return(req.id)
        return StaffRequestRead(
            id=req.id,
            reference=req.reference_code,
            status=req.status,
            created_at=req.created_at,
            open_until=req.open_until,
            processing_status=req.processing_status,
            check_in=req.check_in,
            check_out=req.check_out,
            room_number=req.room_number,
            booking_name=req.booking_name,
            booking_reference=req.booking_reference,
            area=req.area,
            area_detail=req.area_detail,
            noticed_on=req.noticed_on,
            title=req.title,
            description=req.description,
            category_id=req.category_id,
            color=req.color,
            brand=req.brand,
            secret_detail=req.secret_detail,
            guest_id_number=req.guest_id_number,
            guest_email=req.guest_email,
            guest_phone=req.guest_phone,
            guest_locale=req.guest_locale,
            photos=[signed_url(i.image_path) for i in req.images],
            decline_reason=req.decline_reason,
            staff_note=req.staff_note,
            decided_at=req.decided_at,
            matched_item=item_read(req.matched_item) if req.matched_item else None,
            candidates=candidates,
            events=_event_reads(events, guest=False),
            hotel_return=return_read(ret),
        )

    async def _expire_candidates(self, request_id: uuid.UUID) -> None:
        await self.session.execute(
            update(HotelMatchCandidate)
            .where(
                HotelMatchCandidate.request_id == request_id,
                HotelMatchCandidate.status == "suggested",
            )
            .values(status="expired")
        )

    async def approve(
        self, membership: HotelMembership, user: User, request_id: uuid.UUID, data: ApproveRequest
    ) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        if req.status not in OPEN_STATUSES:
            raise ConflictError("Only an open request can be approved")
        item = (
            await self.session.execute(
                select(HotelFoundItem)
                .where(
                    HotelFoundItem.id == data.item_id,
                    HotelFoundItem.hotel_id == membership.hotel.id,
                )
                .with_for_update()
            )
        ).scalar_one_or_none()
        if item is None:
            raise NotFoundError("Item not found")
        if item.status != "stored":
            raise ConflictError("This item is not available", details={"reason": item.status})
        now = _now()
        item.status = "reserved"
        req.status = "approved"
        req.matched_item_id = item.id
        req.decided_at = now
        req.decided_by = user.id
        #  The staff have compared it with the check-in record; keep no copy.
        req.guest_id_number = None
        await self.session.execute(
            update(HotelMatchCandidate)
            .where(
                HotelMatchCandidate.request_id == req.id,
                HotelMatchCandidate.item_id == item.id,
            )
            .values(status="approved")
        )
        await self._expire_candidates(req.id)
        #  The item now answers this request only.
        await self.session.execute(
            update(HotelMatchCandidate)
            .where(
                HotelMatchCandidate.item_id == item.id,
                HotelMatchCandidate.request_id != req.id,
                HotelMatchCandidate.status == "suggested",
            )
            .values(status="expired")
        )
        self.session.add(HotelReturn(hotel_id=req.hotel_id, request_id=req.id, item_id=item.id))
        add_event(
            self.session,
            req,
            "approved",
            actor="staff",
            user_id=user.id,
            data={"item_reference": item.reference},
        )
        await self.session.commit()
        return await self.staff_get(membership, req.id)

    async def mark_waiting(
        self, membership: HotelMembership, user: User, request_id: uuid.UUID
    ) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        if req.status not in OPEN_STATUSES:
            raise ConflictError("Only an open request can wait")
        req.status = "waiting"
        req.open_until = _now() + dt.timedelta(days=REQUEST_OPEN_DAYS)
        add_event(self.session, req, "marked_waiting", actor="staff", user_id=user.id)
        await self.session.commit()
        return await self.staff_get(membership, req.id)

    async def decline(
        self, membership: HotelMembership, user: User, request_id: uuid.UUID, data: DeclineRequest
    ) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        if req.status not in OPEN_STATUSES:
            raise ConflictError("Only an open request can be declined")
        req.status = "declined"
        req.guest_id_number = None
        req.decline_reason = data.reason.value
        req.staff_note = (data.note or "").strip() or None
        req.decided_at = req.closed_at = _now()
        req.decided_by = user.id
        await self._expire_candidates(req.id)
        add_event(
            self.session,
            req,
            "declined",
            actor="staff",
            user_id=user.id,
            data={"reason": data.reason.value},
        )
        await self.session.commit()
        return await self.staff_get(membership, req.id)

    async def dismiss(
        self, membership: HotelMembership, request_id: uuid.UUID, candidate_id: uuid.UUID
    ) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        result = await self.session.execute(
            update(HotelMatchCandidate)
            .where(
                HotelMatchCandidate.id == candidate_id,
                HotelMatchCandidate.request_id == req.id,
                HotelMatchCandidate.status == "suggested",
            )
            .values(status="dismissed")
        )
        if result.rowcount == 0:
            raise NotFoundError("Candidate not found")
        await self.session.commit()
        return await self.staff_get(membership, req.id)

    async def rematch(self, membership: HotelMembership, request_id: uuid.UUID) -> StaffRequestRead:
        req = await self._for_hotel(membership.hotel.id, request_id)
        if req.status not in OPEN_STATUSES:
            raise ConflictError("Only an open request is matched")
        req.processing_status = "pending"
        await self.session.commit()
        await self.queue.enqueue("process_hotel_request", str(req.id))
        return await self.staff_get(membership, req.id)

    async def open_count(self, hotel_id: uuid.UUID) -> int:
        return int(
            await self.session.scalar(
                select(func.count()).where(
                    HotelRequest.hotel_id == hotel_id, HotelRequest.status.in_(OPEN_STATUSES)
                )
            )
            or 0
        )
