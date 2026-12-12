"""Staff routes for Sabtou Hotels: the hotel, its team, and its private register.

Every route below `/{hotel_id}` resolves the caller's membership first; the
hotel id used by the services always comes from that membership.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (
    HotelMembership,
    get_current_active_user,
    get_db,
    get_hotel_membership,
    get_queue,
    require_operational_hotel,
    require_operational_owner,
)
from app.core.hotels import FoundItemStatus, HotelArea
from app.models.user import User
from app.schemas.hotel import (
    DisposeRequest,
    FoundItemCreate,
    FoundItemListResponse,
    FoundItemRead,
    FoundItemUpdate,
    HotelApply,
    HotelOverviewRead,
    HotelRead,
    HotelUpdate,
    MemberAdd,
    MemberRead,
    MembershipRead,
    RetentionExtend,
)
from app.services.hotels.hotel_service import HotelService
from app.services.hotels.register_service import RegisterService
from app.services.queue import JobQueue

router = APIRouter()


# --- My hotels ----------------------------------------------------------------------


@router.get("", response_model=list[MembershipRead], summary="Hotels I belong to")
async def my_hotels(
    user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)
) -> list[MembershipRead]:
    return await HotelService(db).list_mine(user)


@router.post(
    "",
    response_model=MembershipRead,
    status_code=status.HTTP_201_CREATED,
    summary="Apply to put a hotel on Sabtou Hotels",
)
async def apply(
    data: HotelApply,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> MembershipRead:
    return await HotelService(db).apply(user, data)


# --- The hotel ------------------------------------------------------------------------


@router.get("/{hotel_id}", response_model=HotelRead, summary="My hotel")
async def get_hotel(
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> HotelRead:
    return HotelService(db).read(membership)


@router.patch("/{hotel_id}", response_model=HotelRead, summary="Update settings (owner)")
async def update_hotel(
    data: HotelUpdate,
    membership: HotelMembership = Depends(require_operational_owner),
    db: AsyncSession = Depends(get_db),
) -> HotelRead:
    return await HotelService(db).update(membership, data)


@router.get("/{hotel_id}/overview", response_model=HotelOverviewRead, summary="Home figures")
async def overview(
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> HotelOverviewRead:
    return await HotelService(db).overview(membership)


# --- Team -------------------------------------------------------------------------------


@router.get("/{hotel_id}/members", response_model=list[MemberRead], summary="The team")
async def list_members(
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> list[MemberRead]:
    return await HotelService(db).list_members(membership)


@router.post(
    "/{hotel_id}/members",
    response_model=MemberRead,
    status_code=status.HTTP_201_CREATED,
    summary="Add a team member by the email of their Sabtou account (owner)",
)
async def add_member(
    data: MemberAdd,
    membership: HotelMembership = Depends(require_operational_owner),
    db: AsyncSession = Depends(get_db),
) -> MemberRead:
    return await HotelService(db).add_member(membership, data.email)


@router.delete(
    "/{hotel_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a team member (owner), or leave the team",
)
async def remove_member(
    user_id: uuid.UUID,
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await HotelService(db).remove_member(membership, user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Register -----------------------------------------------------------------------------


@router.get("/{hotel_id}/items", response_model=FoundItemListResponse, summary="The register")
async def list_items(
    item_status: FoundItemStatus | None = Query(default=None, alias="status"),
    area: HotelArea | None = Query(default=None),
    category_id: uuid.UUID | None = Query(default=None),
    q: str | None = Query(default=None, max_length=100),
    due_within_days: int | None = Query(default=None, ge=0, le=365),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> FoundItemListResponse:
    return await RegisterService(db).list(
        membership,
        status=item_status.value if item_status else None,
        area=area.value if area else None,
        category_id=category_id,
        q=q,
        due_within_days=due_within_days,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/{hotel_id}/items",
    response_model=FoundItemRead,
    status_code=status.HTTP_201_CREATED,
    summary="Log an item left by a guest",
)
async def create_item(
    data: FoundItemCreate,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> FoundItemRead:
    return await RegisterService(db, queue).create(membership, membership.user, data)


@router.get("/{hotel_id}/items/{item_id}", response_model=FoundItemRead, summary="One item")
async def get_item(
    item_id: uuid.UUID,
    membership: HotelMembership = Depends(get_hotel_membership),
    db: AsyncSession = Depends(get_db),
) -> FoundItemRead:
    return await RegisterService(db).get(membership, item_id)


@router.patch("/{hotel_id}/items/{item_id}", response_model=FoundItemRead, summary="Edit an item")
async def update_item(
    item_id: uuid.UUID,
    data: FoundItemUpdate,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> FoundItemRead:
    return await RegisterService(db, queue).update(membership, item_id, data)


@router.post(
    "/{hotel_id}/items/{item_id}/images",
    response_model=FoundItemRead,
    status_code=status.HTTP_201_CREATED,
    summary="Add photos (private)",
)
async def add_images(
    item_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
    queue: JobQueue = Depends(get_queue),
) -> FoundItemRead:
    return await RegisterService(db, queue).add_images(membership, item_id, files)


@router.delete(
    "/{hotel_id}/items/{item_id}/images/{image_id}",
    response_model=FoundItemRead,
    summary="Delete a photo",
)
async def delete_image(
    item_id: uuid.UUID,
    image_id: uuid.UUID,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> FoundItemRead:
    return await RegisterService(db).delete_image(membership, item_id, image_id)


@router.post(
    "/{hotel_id}/items/{item_id}/dispose",
    response_model=FoundItemRead,
    summary="Record that an unclaimed item was donated, destroyed or given to the police",
)
async def dispose_item(
    item_id: uuid.UUID,
    data: DisposeRequest,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> FoundItemRead:
    return await RegisterService(db).dispose(membership, membership.user, item_id, data)


@router.post(
    "/{hotel_id}/items/{item_id}/retention",
    response_model=FoundItemRead,
    summary="Keep an item longer",
)
async def extend_retention(
    item_id: uuid.UUID,
    data: RetentionExtend,
    membership: HotelMembership = Depends(require_operational_hotel),
    db: AsyncSession = Depends(get_db),
) -> FoundItemRead:
    return await RegisterService(db).extend_retention(membership, item_id, data.retention_until)
