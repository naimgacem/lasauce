"""Admin console routes for Sabtou Hotels. Mounted under `/admin`."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Body, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db, require_admin
from app.core.hotels import HotelStatus
from app.core.wilayas import WILAYA_CODE_MAX, WILAYA_CODE_MIN
from app.models.user import User
from app.schemas.admin_hotel import AdminHotelDecision, AdminHotelDetail, AdminHotelRead
from app.schemas.pagination import Page
from app.services.admin.hotels import AdminHotelService

router = APIRouter(dependencies=[Depends(require_admin)])


@router.get("/hotels", response_model=Page[AdminHotelRead], summary="Hotels, pending first")
async def list_hotels(
    hotel_status: HotelStatus | None = Query(default=None, alias="status"),
    wilaya: int | None = Query(default=None, ge=WILAYA_CODE_MIN, le=WILAYA_CODE_MAX),
    q: str | None = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> Page[AdminHotelRead]:
    return await AdminHotelService(db).list(
        status=hotel_status, wilaya=wilaya, q=q, page=page, page_size=page_size
    )


@router.get("/hotels/{hotel_id}", response_model=AdminHotelDetail, summary="One hotel")
async def get_hotel(hotel_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> AdminHotelDetail:
    return await AdminHotelService(db).get(hotel_id)


@router.post("/hotels/{hotel_id}/verify", response_model=AdminHotelDetail, summary="Verify")
async def verify_hotel(
    hotel_id: uuid.UUID,
    data: AdminHotelDecision = Body(default_factory=AdminHotelDecision),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminHotelDetail:
    return await AdminHotelService(db).verify(admin, hotel_id, data.reason)


@router.post("/hotels/{hotel_id}/suspend", response_model=AdminHotelDetail, summary="Suspend")
async def suspend_hotel(
    hotel_id: uuid.UUID,
    data: AdminHotelDecision,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminHotelDetail:
    return await AdminHotelService(db).suspend(admin, hotel_id, data.reason)


@router.post("/hotels/{hotel_id}/reinstate", response_model=AdminHotelDetail, summary="Reinstate")
async def reinstate_hotel(
    hotel_id: uuid.UUID,
    data: AdminHotelDecision = Body(default_factory=AdminHotelDecision),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> AdminHotelDetail:
    return await AdminHotelService(db).reinstate(admin, hotel_id, data.reason)
