"""Public Sabtou Hotels routes: the directory and each verified hotel's page.

Only verified hotels exist here; a pending or suspended hotel answers 404.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.core.wilayas import WILAYA_CODE_MAX, WILAYA_CODE_MIN
from app.schemas.hotel import HotelListResponse, HotelPublicRead
from app.services.hotels.hotel_service import HotelService

router = APIRouter()


@router.get("", response_model=HotelListResponse, summary="Verified hotels, by name or wilaya")
async def list_hotels(
    q: str | None = Query(default=None, max_length=100),
    wilaya: int | None = Query(default=None, ge=WILAYA_CODE_MIN, le=WILAYA_CODE_MAX),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
) -> HotelListResponse:
    return await HotelService(db).public_list(q=q, wilaya=wilaya, page=page, page_size=page_size)


@router.get("/{slug}", response_model=HotelPublicRead, summary="One verified hotel")
async def get_hotel(slug: str, db: AsyncSession = Depends(get_db)) -> HotelPublicRead:
    return await HotelService(db).public_get(slug)
