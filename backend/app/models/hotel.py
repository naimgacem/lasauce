"""Sabtou Hotels — the hotel, and the people who run its lost-property desk.

A hotel is an organisation, not a user: it joins through an application made
by a signed-in Sabtou account (who becomes its owner) and stays invisible until
an administrator verifies it. Its data lives in its own `hotel_*` tables and
never mixes with the public, person-to-person reports.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.hotels import (
    DEFAULT_RETENTION_DAYS,
    HOTEL_STATUSES,
    MEMBER_ROLES,
    MONEY_METHODS,
    RETENTION_MAX_DAYS,
    RETENTION_MIN_DAYS,
    check_in,
)
from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.db.types import CITEXT

if TYPE_CHECKING:
    from app.models.user import User


class Hotel(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotels"

    name: Mapped[str] = mapped_column(String(160), nullable=False)
    #: Public address of the hotel's page. Dot-free by construction.
    slug: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(
        String(16), default="pending", server_default=text("'pending'"), nullable=False
    )

    wilaya_code: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    city: Mapped[str] = mapped_column(String(120), nullable=False)
    #: Where the courier collects parcels.
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    #: The reception's number.
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    email: Mapped[str | None] = mapped_column(CITEXT, nullable=True)
    stars: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)

    #: What an administrator checks before verifying the hotel.
    legal_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    registration_number: Mapped[str | None] = mapped_column(String(64), nullable=True)

    #: How long an unclaimed item is kept. Snapshotted onto each item when it is
    #: logged, so changing it never shortens a deadline already announced.
    retention_days: Mapped[int] = mapped_column(
        SmallInteger,
        default=DEFAULT_RETENTION_DAYS,
        server_default=text(str(DEFAULT_RETENTION_DAYS)),
        nullable=False,
    )
    courier_enabled: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("true"), nullable=False
    )

    #: Where Sabtou sends the hotel's share. Seen by the owner and admins only.
    payout_method: Mapped[str | None] = mapped_column(String(16), nullable=True)
    payout_account: Mapped[str | None] = mapped_column(String(64), nullable=True)

    created_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    verified_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    verified_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    suspended_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    suspension_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    members: Mapped[list[HotelMember]] = relationship(
        "HotelMember", back_populates="hotel", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("slug", name="uq_hotels_slug"),
        CheckConstraint(
            "slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 64",
            name="slug_format",
        ),
        CheckConstraint(check_in("status", HOTEL_STATUSES), name="status"),
        CheckConstraint("wilaya_code BETWEEN 1 AND 58", name="wilaya_code"),
        CheckConstraint("stars IS NULL OR stars BETWEEN 1 AND 5", name="stars"),
        CheckConstraint(
            f"retention_days BETWEEN {RETENTION_MIN_DAYS} AND {RETENTION_MAX_DAYS}",
            name="retention_days",
        ),
        CheckConstraint(
            check_in("payout_method", MONEY_METHODS, nullable=True), name="payout_method"
        ),
        #  The directory: verified hotels, filtered by wilaya.
        Index("ix_hotels_status_wilaya", "status", "wilaya_code"),
    )

    @property
    def is_verified(self) -> bool:
        return self.status == "verified"

    @property
    def is_suspended(self) -> bool:
        return self.status == "suspended"

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Hotel id={self.id} slug={self.slug} status={self.status}>"


class HotelMember(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_members"

    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    added_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    hotel: Mapped[Hotel] = relationship("Hotel", back_populates="members")
    user: Mapped[User] = relationship("User", foreign_keys=[user_id])

    __table_args__ = (
        UniqueConstraint("hotel_id", "user_id", name="uq_hotel_members_hotel_id_user_id"),
        CheckConstraint(check_in("role", MEMBER_ROLES), name="role"),
        #  Exactly one person answers for the hotel.
        Index(
            "uq_hotel_members_one_owner",
            "hotel_id",
            unique=True,
            postgresql_where=text("role = 'owner'"),
        ),
        Index("ix_hotel_members_user_id", "user_id"),
    )

    @property
    def is_owner(self) -> bool:
        return self.role == "owner"

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HotelMember hotel={self.hotel_id} user={self.user_id} role={self.role}>"
