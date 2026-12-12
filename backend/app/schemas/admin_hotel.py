"""Admin console bodies for Sabtou Hotels: verification and oversight."""

from __future__ import annotations

import datetime as dt
import uuid

from pydantic import BaseModel, Field

from app.core.hotels import HotelStatus, MemberRole, MoneyMethod
from app.schemas.admin import AdminUserRef


class AdminHotelRead(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    status: HotelStatus
    wilaya_code: int
    city: str
    stars: int | None
    owner: AdminUserRef | None
    members_count: int
    items_count: int
    created_at: dt.datetime
    verified_at: dt.datetime | None


class AdminHotelMember(BaseModel):
    user: AdminUserRef
    role: MemberRole
    joined_at: dt.datetime


class AdminHotelDetail(AdminHotelRead):
    address: str
    phone: str
    email: str | None
    legal_name: str | None
    registration_number: str | None
    retention_days: int
    courier_enabled: bool
    payout_method: MoneyMethod | None
    payout_account: str | None
    verified_by: AdminUserRef | None
    suspended_at: dt.datetime | None
    suspension_reason: str | None
    members: list[AdminHotelMember]
    #: Register items by status, e.g. `{"stored": 4, "returned": 2}`.
    items_by_status: dict[str, int]


class AdminHotelDecision(BaseModel):
    """Body of verify / suspend / reinstate. A reason is required to suspend."""

    reason: str | None = Field(default=None, max_length=1000)
