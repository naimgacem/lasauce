"""Sabtou Hotels — guest requests, the staff inbox, returns and earnings.

Guests are identified by the private token from their link, sent in the
`X-Guest-Token` header (never a bearer token, never in a URL the server logs).
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Header, Query, Request, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (
    HotelMembership,
    get_db,
    get_hotel_membership,
    get_queue,
    require_admin,
    require_hotel_owner,
    require_operational_hotel,
)
from app.models.hotel_request import HotelRequest
from app.models.user import User
from app.schemas.hotel_request import (
    ApproveRequest,
    CourierChoice,
    CourierRates,
    DeclineRequest,
    EarningsRead,
    GuestRequestRead,
    PickupCodeIssued,
    PickupVerify,
    RequestCreate,
    RequestCreated,
    ReturnChoice,
    ReturnRead,
    StaffRequestList,
    StaffRequestRead,
    StaffReturnSummary,
)
from app.services.hotels.request_service import RequestService
from app.services.hotels.return_service import ReturnService
from app.services.queue import JobQueue

public_router = APIRouter()
guest_router = APIRouter()
staff_router = APIRouter()
admin_router = APIRouter()


# --- Public ---------------------------------------------------------------------------


@public_router.post(
    "/{slug}/requests",
    response_model=RequestCreated,
    status_code=status.HTTP_201_CREATED,
    summary="Send a lost-item request to a hotel (no account)",
)
async def create_request(
    slug: str,
    data: RequestCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> RequestCreated:
    ip = request.client.host if request.client else None
    return await RequestService(db, queue).create_public(slug, data, client_ip=ip)


# --- Guest ----------------------------------------------------------------------------


async def get_guest_request(
    x_guest_token: str = Header(..., min_length=20, max_length=200),
    db: AsyncSession = Depends(get_db),
) -> HotelRequest:
    return await RequestService(db).by_token(x_guest_token)


@guest_router.get("/request", response_model=GuestRequestRead, summary="My request")
async def guest_request(
    req: HotelRequest = Depends(get_guest_request), db: AsyncSession = Depends(get_db)
) -> GuestRequestRead:
    return await RequestService(db).guest_read(req)


@guest_router.post("/request/photos", response_model=GuestRequestRead, summary="Add photos")
async def guest_photos(
    files: list[UploadFile] = File(...),
    req: HotelRequest = Depends(get_guest_request),
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> GuestRequestRead:
    return await RequestService(db, queue).guest_add_photos(req, files)


@guest_router.post("/request/cancel", response_model=GuestRequestRead, summary="Cancel")
async def guest_cancel(
    req: HotelRequest = Depends(get_guest_request), db: AsyncSession = Depends(get_db)
) -> GuestRequestRead:
    return await RequestService(db).guest_cancel(req)


@guest_router.post(
    "/request/return/pickup",
    response_model=PickupCodeIssued,
    summary="Collect at reception or through a named person (code shown once)",
)
async def guest_pickup(
    data: ReturnChoice,
    req: HotelRequest = Depends(get_guest_request),
    db: AsyncSession = Depends(get_db),
) -> PickupCodeIssued:
    return await ReturnService(db).choose_pickup(req, data)


@guest_router.get("/request/return/rates", response_model=CourierRates, summary="Courier prices")
async def guest_rates(
    wilaya: int = Query(ge=1, le=58),
    req: HotelRequest = Depends(get_guest_request),
    db: AsyncSession = Depends(get_db),
) -> CourierRates:
    return await ReturnService(db).courier_rates(req, wilaya)


@guest_router.post(
    "/request/return/courier", response_model=ReturnRead, summary="Choose courier delivery"
)
async def guest_courier(
    data: CourierChoice,
    req: HotelRequest = Depends(get_guest_request),
    db: AsyncSession = Depends(get_db),
) -> ReturnRead:
    return await ReturnService(db).choose_courier(req, data)


class PayBody(BaseModel):
    method: str = Field(default="edahabia", pattern="^(edahabia|cib)$")


@guest_router.post(
    "/request/return/pay",
    response_model=ReturnRead,
    summary="Pay the courier return online (simulated gateway)",
)
async def guest_pay(
    data: PayBody,
    req: HotelRequest = Depends(get_guest_request),
    db: AsyncSession = Depends(get_db),
) -> ReturnRead:
    return await ReturnService(db).pay(req, data.method)


# --- Staff ----------------------------------------------------------------------------


@staff_router.get("/{hotel_id}/requests", response_model=StaffRequestList, summary="Inbox")
async def staff_requests(
    request_status: str | None = Query(default=None, alias="status", max_length=16),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestList:
    return await RequestService(db).staff_list(
        membership, status=request_status, page=page, page_size=page_size
    )


@staff_router.get(
    "/{hotel_id}/requests/{request_id}", response_model=StaffRequestRead, summary="One request"
)
async def staff_request(
    request_id: uuid.UUID,
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestRead:
    return await RequestService(db).staff_get(membership, request_id)


@staff_router.post(
    "/{hotel_id}/requests/{request_id}/approve",
    response_model=StaffRequestRead,
    summary="Approve with one register item",
)
async def staff_approve(
    request_id: uuid.UUID,
    data: ApproveRequest,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestRead:
    return await RequestService(db).approve(membership, membership.user, request_id, data)


@staff_router.post(
    "/{hotel_id}/requests/{request_id}/wait",
    response_model=StaffRequestRead,
    summary="Not found yet: keep the request open longer",
)
async def staff_wait(
    request_id: uuid.UUID,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestRead:
    return await RequestService(db).mark_waiting(membership, membership.user, request_id)


@staff_router.post(
    "/{hotel_id}/requests/{request_id}/decline", response_model=StaffRequestRead, summary="Decline"
)
async def staff_decline(
    request_id: uuid.UUID,
    data: DeclineRequest,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestRead:
    return await RequestService(db).decline(membership, membership.user, request_id, data)


@staff_router.post(
    "/{hotel_id}/requests/{request_id}/rematch",
    response_model=StaffRequestRead,
    summary="Run the matching again",
)
async def staff_rematch(
    request_id: uuid.UUID,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> StaffRequestRead:
    return await RequestService(db, queue).rematch(membership, request_id)


@staff_router.post(
    "/{hotel_id}/requests/{request_id}/candidates/{candidate_id}/dismiss",
    response_model=StaffRequestRead,
    summary="Not this item",
)
async def staff_dismiss(
    request_id: uuid.UUID,
    candidate_id: uuid.UUID,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> StaffRequestRead:
    return await RequestService(db).dismiss(membership, request_id, candidate_id)


@staff_router.get(
    "/{hotel_id}/returns", response_model=list[StaffReturnSummary], summary="Returns and tasks"
)
async def staff_returns(
    return_status: str | None = Query(default=None, alias="status", max_length=24),
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> list[StaffReturnSummary]:
    return await ReturnService(db).staff_list(membership, status=return_status)


@staff_router.post(
    "/{hotel_id}/returns/{return_id}/verify-pickup",
    response_model=ReturnRead,
    summary="Check the pickup code and hand the item over",
)
async def staff_verify_pickup(
    return_id: uuid.UUID,
    data: PickupVerify,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> ReturnRead:
    return await ReturnService(db).verify_pickup(membership, membership.user, return_id, data)


@staff_router.post(
    "/{hotel_id}/returns/{return_id}/handover",
    response_model=ReturnRead,
    summary="The parcel was given to the courier",
)
async def staff_handover(
    return_id: uuid.UUID,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> ReturnRead:
    return await ReturnService(db).hand_over(membership, membership.user, return_id)


@staff_router.get(
    "/{hotel_id}/earnings", response_model=EarningsRead, summary="The hotel's share (owner)"
)
async def staff_earnings(
    membership: HotelMembership = Depends(require_hotel_owner),
    db: AsyncSession = Depends(get_db),
) -> EarningsRead:
    return await ReturnService(db).earnings(membership.hotel.id)


# --- Admin ----------------------------------------------------------------------------


@admin_router.get(
    "/hotel-returns", response_model=list[StaffReturnSummary], summary="Courier returns"
)
async def admin_returns(
    return_status: str | None = Query(default=None, alias="status", max_length=24),
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[StaffReturnSummary]:
    return await ReturnService(db).admin_list(status=return_status)


@admin_router.post(
    "/hotel-returns/{return_id}/advance",
    response_model=ReturnRead,
    summary="Move a simulated parcel one step",
)
async def admin_advance(
    return_id: uuid.UUID,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> ReturnRead:
    return await ReturnService(db).advance(return_id)


@admin_router.get(
    "/hotels/{hotel_id}/earnings", response_model=EarningsRead, summary="A hotel's share"
)
async def admin_earnings(
    hotel_id: uuid.UUID,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> EarningsRead:
    return await ReturnService(db).earnings(hotel_id)


class PayoutBody(BaseModel):
    method: str = Field(pattern="^(ccp|baridimob|bank_transfer|cash)$")
    reference: str = Field(min_length=2, max_length=120)


@admin_router.post(
    "/hotels/{hotel_id}/payouts",
    response_model=EarningsRead,
    summary="Record a transfer covering every unpaid share",
)
async def admin_payout(
    hotel_id: uuid.UUID,
    data: PayoutBody,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> EarningsRead:
    return await ReturnService(db).record_payout(
        hotel_id, admin, method=data.method, reference=data.reference
    )
