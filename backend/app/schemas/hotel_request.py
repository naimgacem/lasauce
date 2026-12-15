"""Sabtou Hotels — guest requests, the staff inbox, and returns.

The guest and staff views of a request are separate models: the guest's never
carries candidates, scores, staff notes or the secret detail.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.core.hotels import DeclineReason, DeliveryMode, HotelArea
from app.schemas.hotel import FoundItemRead

MAX_STAY_NIGHTS = 90
Phone = Field(min_length=6, max_length=32, pattern=r"^\+?[0-9 ()-]{6,32}$")


def _blank(value: Any) -> Any:
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


# --- Guest side ----------------------------------------------------------------------


class RequestCreate(BaseModel):
    """The form a guest fills in on the hotel's page. No account needed."""

    check_in: dt.date
    check_out: dt.date
    room_number: str | None = Field(default=None, max_length=16)
    booking_name: str = Field(min_length=2, max_length=120)
    booking_reference: str | None = Field(default=None, max_length=64)
    area: HotelArea | None = None
    area_detail: str | None = Field(default=None, max_length=300)
    noticed_on: dt.date | None = None
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=5, max_length=3000)
    category_id: uuid.UUID | None = None
    color: str | None = Field(default=None, max_length=80)
    brand: str | None = Field(default=None, max_length=120)
    secret_detail: str = Field(min_length=3, max_length=1000)
    #: ID card or passport number. The staff compare it with the identity taken
    #: at check-in; it is erased once the request is decided.
    id_number: str = Field(min_length=5, max_length=32, pattern=r"^[A-Za-z0-9 -]{5,32}$")
    guest_email: EmailStr
    guest_phone: str = Phone
    guest_locale: Literal["fr", "ar", "en"] = "fr"
    #: Honeypot: people never see this field; bots fill it.
    website: str | None = None

    _blanks = field_validator(
        "room_number", "booking_reference", "area_detail", "color", "brand", mode="before"
    )(_blank)

    @model_validator(mode="after")
    def _stay(self) -> RequestCreate:
        today = dt.date.today()
        if self.check_in > today + dt.timedelta(days=1):
            raise ValueError("The stay cannot start in the future")
        if self.check_out < self.check_in:
            raise ValueError("Check-out cannot be before check-in")
        if (self.check_out - self.check_in).days > MAX_STAY_NIGHTS:
            raise ValueError(f"A stay is at most {MAX_STAY_NIGHTS} nights")
        if self.noticed_on is not None and self.noticed_on < self.check_in:
            raise ValueError("The loss cannot be noticed before the stay")
        return self


class RequestCreated(BaseModel):
    """Answered once: the token is never shown again."""

    reference: str
    token: str


class HotelBrief(BaseModel):
    name: str
    slug: str
    city: str
    phone: str
    address: str


class EventRead(BaseModel):
    type: str
    actor_kind: str
    created_at: dt.datetime
    data: dict[str, Any]


class ShipmentRead(BaseModel):
    status: str
    provider: str
    tracking_number: str | None
    parcel_code: str
    delivery_mode: str
    events: list[dict[str, Any]]
    booked_at: dt.datetime | None
    handed_over_at: dt.datetime | None
    delivered_at: dt.datetime | None


class ReturnRead(BaseModel):
    id: uuid.UUID
    status: str
    method: str | None
    proxy_name: str | None
    pickup_failed_attempts: int
    collected_by_name: str | None
    delivery_mode: str | None
    recipient_name: str | None
    recipient_phone: str | None
    dest_wilaya_code: int | None
    dest_commune: str | None
    dest_address: str | None
    courier_price: int | None
    service_fee: int | None
    hotel_share: int | None
    total_amount: int | None
    quote_expires_at: dt.datetime | None
    paid_at: dt.datetime | None
    completed_at: dt.datetime | None
    canceled_at: dt.datetime | None
    cancel_reason: str | None
    shipment: ShipmentRead | None


class MatchedItemBrief(BaseModel):
    reference: str
    title: str
    photo_url: str | None


class GuestRequestRead(BaseModel):
    reference: str
    status: str
    created_at: dt.datetime
    open_until: dt.datetime
    hotel: HotelBrief
    check_in: dt.date
    check_out: dt.date
    room_number: str | None
    area: str | None
    title: str
    description: str
    color: str | None
    brand: str | None
    photos: list[str]
    events: list[EventRead]
    matched_item: MatchedItemBrief | None
    hotel_return: ReturnRead | None
    decline_reason: str | None


class ReturnChoice(BaseModel):
    method: Literal["reception", "proxy"]
    proxy_name: str | None = Field(default=None, max_length=120)

    @model_validator(mode="after")
    def _named(self) -> ReturnChoice:
        if self.method == "proxy" and not (self.proxy_name or "").strip():
            raise ValueError("Name the person who will collect the item")
        return self


class PickupCodeIssued(BaseModel):
    """The six-digit code, shown once."""

    code: str
    hotel_return: ReturnRead


class CourierChoice(BaseModel):
    delivery_mode: DeliveryMode
    wilaya_code: int = Field(ge=1, le=58)
    commune: str = Field(min_length=2, max_length=120)
    address: str | None = Field(default=None, max_length=300)
    recipient_name: str = Field(min_length=2, max_length=120)
    recipient_phone: str = Phone

    @model_validator(mode="after")
    def _address(self) -> CourierChoice:
        if self.delivery_mode == DeliveryMode.home and not (self.address or "").strip():
            raise ValueError("A home delivery needs an address")
        return self


class CourierRate(BaseModel):
    delivery_mode: str
    courier_price: int
    service_fee: int
    total_amount: int


class CourierRates(BaseModel):
    """Both delivery modes for a destination, before the guest picks one."""

    zone: int
    rates: list[CourierRate]


# --- Staff side ----------------------------------------------------------------------


class Reason(BaseModel):
    code: str
    tone: Literal["positive", "negative", "neutral"]


class CandidateRead(BaseModel):
    id: uuid.UUID
    status: str
    confidence: float
    text_score: float
    image_score: float | None
    reasons: list[Reason]
    item: FoundItemRead


class StaffRequestSummary(BaseModel):
    id: uuid.UUID
    reference: str
    status: str
    created_at: dt.datetime
    title: str
    booking_name: str
    check_in: dt.date
    check_out: dt.date
    room_number: str | None
    photo_url: str | None
    best_confidence: float | None
    candidates_count: int
    return_status: str | None


class StaffRequestList(BaseModel):
    items: list[StaffRequestSummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    counts: dict[str, int]


class StaffRequestRead(BaseModel):
    id: uuid.UUID
    reference: str
    status: str
    created_at: dt.datetime
    open_until: dt.datetime
    processing_status: str
    check_in: dt.date
    check_out: dt.date
    room_number: str | None
    booking_name: str
    booking_reference: str | None
    area: str | None
    area_detail: str | None
    noticed_on: dt.date | None
    title: str
    description: str
    category_id: uuid.UUID | None
    color: str | None
    brand: str | None
    secret_detail: str
    #: Shown to the staff until the request is decided, then erased.
    guest_id_number: str | None
    guest_email: str
    guest_phone: str
    guest_locale: str
    photos: list[str]
    decline_reason: str | None
    staff_note: str | None
    decided_at: dt.datetime | None
    matched_item: FoundItemRead | None
    candidates: list[CandidateRead]
    events: list[EventRead]
    hotel_return: ReturnRead | None


class ApproveRequest(BaseModel):
    item_id: uuid.UUID
    #: Staff confirm they compared the stay, the room, the ID number and the
    #: secret detail with the hotel's own records.
    ownership_checked: bool

    @field_validator("ownership_checked")
    @classmethod
    def _checked(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Check the guest's stay, ID number and secret detail first")
        return value


class DeclineRequest(BaseModel):
    reason: DeclineReason
    note: str | None = Field(default=None, max_length=1000)


class PickupVerify(BaseModel):
    code: str = Field(min_length=4, max_length=12)
    collected_by_name: str | None = Field(default=None, max_length=120)
    id_checked: bool = False


class StaffReturnSummary(BaseModel):
    id: uuid.UUID
    status: str
    method: str | None
    request_id: uuid.UUID
    request_reference: str
    guest_name: str
    item_reference: str
    item_title: str
    storage_location: str | None
    total_amount: int | None
    hotel_share: int | None
    updated_at: dt.datetime
    shipment: ShipmentRead | None


class EarningsRead(BaseModel):
    earned_total: int
    paid_out_total: int
    balance: int
    returns_count: int
    payouts: list[dict[str, Any]]
    recent: list[StaffReturnSummary]
