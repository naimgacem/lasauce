"""Sabtou Hotels — request and response bodies for hotels, teams and registers.

Public, staff and guest schemas list their fields explicitly: none of them is a
pass-through of a whole model, so adding a column can never leak it.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.core.hotels import (
    RETENTION_MAX_DAYS,
    RETENTION_MIN_DAYS,
    DisposalMethod,
    FoundItemStatus,
    HotelArea,
    HotelStatus,
    MemberRole,
    MoneyMethod,
)
from app.core.wilayas import WILAYA_CODE_MAX, WILAYA_CODE_MIN
from app.models.item import ProcessingStatus
from app.schemas.category import CategorySummary

Wilaya = Annotated[int, Field(ge=WILAYA_CODE_MIN, le=WILAYA_CODE_MAX)]
Phone = Annotated[str, Field(min_length=6, max_length=32, pattern=r"^\+?[0-9 ()-]{6,32}$")]


def _blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


# --- Hotels -------------------------------------------------------------------------


class HotelApply(BaseModel):
    """What a manager fills in to put their hotel on Sabtou."""

    name: str = Field(min_length=2, max_length=160)
    wilaya_code: Wilaya
    city: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=5, max_length=300)
    phone: Phone
    email: EmailStr | None = None
    stars: int | None = Field(default=None, ge=1, le=5)
    legal_name: str | None = Field(default=None, max_length=200)
    registration_number: str | None = Field(default=None, max_length=64)

    _blank = field_validator("email", "legal_name", "registration_number", mode="before")(
        _blank_to_none
    )


class HotelUpdate(BaseModel):
    """Owner-only settings. Every field optional; absent fields are untouched."""

    name: str | None = Field(default=None, min_length=2, max_length=160)
    city: str | None = Field(default=None, min_length=2, max_length=120)
    address: str | None = Field(default=None, min_length=5, max_length=300)
    phone: Phone | None = None
    email: EmailStr | None = None
    stars: int | None = Field(default=None, ge=1, le=5)
    legal_name: str | None = Field(default=None, max_length=200)
    registration_number: str | None = Field(default=None, max_length=64)
    retention_days: int | None = Field(default=None, ge=RETENTION_MIN_DAYS, le=RETENTION_MAX_DAYS)
    courier_enabled: bool | None = None
    payout_method: MoneyMethod | None = None
    payout_account: str | None = Field(default=None, max_length=64)

    _blank = field_validator(
        "email", "legal_name", "registration_number", "payout_account", mode="before"
    )(_blank_to_none)


class HotelPublicRead(BaseModel):
    """A verified hotel as anyone may see it."""

    model_config = ConfigDict(from_attributes=True)

    slug: str
    name: str
    city: str
    wilaya_code: int
    address: str
    phone: str
    stars: int | None
    retention_days: int
    courier_available: bool


class HotelListResponse(BaseModel):
    items: list[HotelPublicRead]
    total: int
    page: int
    page_size: int
    total_pages: int


class HotelRead(BaseModel):
    """The hotel as its own staff see it. Payout details are the owner's only."""

    id: uuid.UUID
    slug: str
    name: str
    status: HotelStatus
    wilaya_code: int
    city: str
    address: str
    phone: str
    email: str | None
    stars: int | None
    legal_name: str | None
    registration_number: str | None
    retention_days: int
    courier_enabled: bool
    payout_method: MoneyMethod | None
    payout_account: str | None
    verified_at: dt.datetime | None
    suspended_at: dt.datetime | None
    suspension_reason: str | None
    created_at: dt.datetime


class MembershipRead(BaseModel):
    """One hotel the signed-in user belongs to, and their role there."""

    role: MemberRole
    hotel: HotelRead


class MemberRead(BaseModel):
    user_id: uuid.UUID
    full_name: str
    email: str
    role: MemberRole
    joined_at: dt.datetime


class MemberAdd(BaseModel):
    email: EmailStr


class HotelOverviewRead(BaseModel):
    """The figures on the staff home page."""

    items_stored: int
    items_reserved: int
    items_returned: int
    items_disposed: int
    #: Stored items whose retention ends within a week.
    items_due_soon: int
    #: Stored items whose retention has already ended.
    items_overdue: int
    members: int
    #: Guest requests still open or waiting.
    requests_open: int = 0
    #: Returns waiting for a pickup, a parcel to pack, or in transit.
    returns_active: int = 0


# --- Register -----------------------------------------------------------------------


class FoundItemCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=3000)
    category_id: uuid.UUID | None = None
    color: str | None = Field(default=None, max_length=80)
    brand: str | None = Field(default=None, max_length=120)
    found_area: HotelArea
    room_number: str | None = Field(default=None, max_length=16)
    location_detail: str | None = Field(default=None, max_length=300)
    #: Defaults to now when omitted.
    found_at: dt.datetime | None = None
    found_by_name: str | None = Field(default=None, max_length=120)
    storage_location: str | None = Field(default=None, max_length=120)
    is_document: bool = False
    is_cash: bool = False
    is_valuable: bool = False

    _blank = field_validator(
        "description",
        "color",
        "brand",
        "room_number",
        "location_detail",
        "found_by_name",
        "storage_location",
        mode="before",
    )(_blank_to_none)


class FoundItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=3000)
    category_id: uuid.UUID | None = None
    color: str | None = Field(default=None, max_length=80)
    brand: str | None = Field(default=None, max_length=120)
    found_area: HotelArea | None = None
    room_number: str | None = Field(default=None, max_length=16)
    location_detail: str | None = Field(default=None, max_length=300)
    found_at: dt.datetime | None = None
    found_by_name: str | None = Field(default=None, max_length=120)
    storage_location: str | None = Field(default=None, max_length=120)
    is_document: bool | None = None
    is_cash: bool | None = None
    is_valuable: bool | None = None


class FoundItemImageRead(BaseModel):
    id: uuid.UUID
    #: Signed, short-lived link; never a public `/media` path.
    url: str


class CategorySuggestion(BaseModel):
    slug: str
    score: float
    source: Literal["image", "text"]


class FoundItemRead(BaseModel):
    id: uuid.UUID
    reference: str
    title: str
    description: str | None
    category: CategorySummary | None
    color: str | None
    brand: str | None
    found_area: HotelArea
    room_number: str | None
    location_detail: str | None
    found_at: dt.datetime
    found_by_name: str | None
    storage_location: str | None
    is_document: bool
    is_cash: bool
    is_valuable: bool
    status: FoundItemStatus
    retention_until: dt.date
    disposal_method: DisposalMethod | None
    disposed_at: dt.datetime | None
    disposal_note: str | None
    returned_at: dt.datetime | None
    processing_status: ProcessingStatus
    category_suggestions: list[CategorySuggestion]
    images: list[FoundItemImageRead]
    created_at: dt.datetime
    updated_at: dt.datetime


class FoundItemListResponse(BaseModel):
    items: list[FoundItemRead]
    total: int
    page: int
    page_size: int
    total_pages: int


class DisposeRequest(BaseModel):
    method: DisposalMethod
    note: str | None = Field(default=None, max_length=1000)

    _blank = field_validator("note", mode="before")(_blank_to_none)


class RetentionExtend(BaseModel):
    retention_until: dt.date
