"""Sabtou Hotels — how an approved item travels back, and the money around it.

`hotel_returns` is the state machine of one return (desk, named person or
courier). For a courier return it carries the quote snapshot — courier price,
Sabtou fee, the hotel's share — so a price change tomorrow never changes what a
guest already paid. `hotel_shipments` is created exactly once per paid return:
its unique `return_id` is the second idempotency guard after the payment's own.

`settled_payment_id` is a plain UUID, not a foreign key: `payments` already
references `hotel_returns`, and a cycle of foreign keys buys nothing but harder
deletes.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.hotels import (
    DELIVERY_MODES,
    HANDOVER_MODES,
    MONEY_METHODS,
    RETURN_CANCEL_REASONS,
    RETURN_METHODS,
    RETURN_STATUSES,
    SHIPMENT_STATUSES,
    sql_in,
)
from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.hotel import Hotel
    from app.models.hotel_item import HotelFoundItem
    from app.models.hotel_request import HotelRequest


class HotelPayout(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """A transfer of earned shares to a hotel, recorded by an administrator."""

    __tablename__ = "hotel_payouts"

    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="RESTRICT"), nullable=False
    )
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    returns_count: Mapped[int] = mapped_column(Integer, nullable=False)
    period_end: Mapped[dt.date] = mapped_column(Date, nullable=False)
    method: Mapped[str] = mapped_column(String(16), nullable=False)
    reference: Mapped[str] = mapped_column(String(120), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    recorded_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    paid_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    __table_args__ = (
        CheckConstraint("amount > 0", name="amount_positive"),
        CheckConstraint("returns_count > 0", name="returns_count_positive"),
        CheckConstraint(sql_in("method", MONEY_METHODS), name="method"),
        Index("ix_hotel_payouts_hotel_paid", "hotel_id", text("paid_at DESC")),
    )


class HotelReturn(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_returns"

    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="RESTRICT"), nullable=False
    )
    request_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotel_requests.id", ondelete="RESTRICT"), nullable=False
    )
    item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hotel_found_items.id", ondelete="RESTRICT"),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(24),
        default="awaiting_choice",
        server_default=text("'awaiting_choice'"),
        nullable=False,
    )
    method: Mapped[str | None] = mapped_column(String(16), nullable=True)
    proxy_name: Mapped[str | None] = mapped_column(String(120), nullable=True)

    # --- Desk pickup ---
    pickup_code_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    pickup_code_issued_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    pickup_failed_attempts: Mapped[int] = mapped_column(
        SmallInteger, default=0, server_default=text("0"), nullable=False
    )
    collected_by_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    id_checked: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    # --- Courier ---
    delivery_mode: Mapped[str | None] = mapped_column(String(16), nullable=True)
    recipient_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    recipient_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    dest_wilaya_code: Mapped[int | None] = mapped_column(SmallInteger, nullable=True)
    dest_commune: Mapped[str | None] = mapped_column(String(120), nullable=True)
    dest_address: Mapped[str | None] = mapped_column(String(300), nullable=True)
    courier_provider: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # --- Quote snapshot (whole DZD) ---
    courier_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    service_fee: Mapped[int | None] = mapped_column(Integer, nullable=True)
    hotel_share: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_amount: Mapped[int | None] = mapped_column(Integer, nullable=True)
    quote_expires_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    settled_payment_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    paid_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    canceled_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancel_reason: Mapped[str | None] = mapped_column(String(24), nullable=True)
    cancel_note: Mapped[str | None] = mapped_column(Text, nullable=True)

    #: Set when the item is delivered: from then on the share is owed.
    share_earned_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    payout_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotel_payouts.id", ondelete="SET NULL"), nullable=True
    )

    hotel: Mapped[Hotel] = relationship("Hotel")
    request: Mapped[HotelRequest] = relationship("HotelRequest")
    item: Mapped[HotelFoundItem] = relationship("HotelFoundItem")
    shipment: Mapped[HotelShipment | None] = relationship(
        "HotelShipment", back_populates="hotel_return", uselist=False
    )

    __table_args__ = (
        CheckConstraint(sql_in("status", RETURN_STATUSES), name="status"),
        CheckConstraint(sql_in("method", RETURN_METHODS, nullable=True), name="method"),
        CheckConstraint(
            sql_in("delivery_mode", DELIVERY_MODES, nullable=True), name="delivery_mode"
        ),
        CheckConstraint(
            sql_in("cancel_reason", RETURN_CANCEL_REASONS, nullable=True),
            name="cancel_reason",
        ),
        CheckConstraint(
            "dest_wilaya_code IS NULL OR dest_wilaya_code BETWEEN 1 AND 58",
            name="dest_wilaya_code",
        ),
        CheckConstraint(
            "method IS DISTINCT FROM 'proxy' OR proxy_name IS NOT NULL",
            name="proxy_named",
        ),
        CheckConstraint(
            "total_amount IS NULL OR (courier_price >= 0 AND service_fee > 0 "
            "AND hotel_share BETWEEN 0 AND service_fee "
            "AND total_amount = courier_price + service_fee)",
            name="amounts",
        ),
        #  At most one live return per request; a failed handover can be retried
        #  with a new row once the old one is canceled.
        Index(
            "uq_hotel_returns_active_request",
            "request_id",
            unique=True,
            postgresql_where=text("status <> 'canceled'"),
        ),
        Index("ix_hotel_returns_hotel_status", "hotel_id", "status"),
        Index(
            "ix_hotel_returns_unpaid_share",
            "hotel_id",
            postgresql_where=text("share_earned_at IS NOT NULL AND payout_id IS NULL"),
        ),
    )


class HotelShipment(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_shipments"

    return_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotel_returns.id", ondelete="CASCADE"), nullable=False
    )
    provider: Mapped[str] = mapped_column(String(32), nullable=False)
    provider_ref: Mapped[str | None] = mapped_column(String(64), nullable=True)
    tracking_number: Mapped[str | None] = mapped_column(String(64), nullable=True)
    delivery_mode: Mapped[str] = mapped_column(String(16), nullable=False)
    handover_mode: Mapped[str] = mapped_column(
        String(16),
        default="courier_pickup",
        server_default=text("'courier_pickup'"),
        nullable=False,
    )
    #: Written on the envelope: the request's reference.
    parcel_code: Mapped[str] = mapped_column(String(16), nullable=False)
    status: Mapped[str] = mapped_column(
        String(24),
        default="pending_booking",
        server_default=text("'pending_booking'"),
        nullable=False,
    )
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    #: `[{status, at, note}]`, oldest first.
    events: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )
    booking_attempts: Mapped[int] = mapped_column(
        SmallInteger, default=0, server_default=text("0"), nullable=False
    )
    last_error: Mapped[str | None] = mapped_column(String(255), nullable=True)
    booked_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    handed_over_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    delivered_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    hotel_return: Mapped[HotelReturn] = relationship("HotelReturn", back_populates="shipment")

    __table_args__ = (
        UniqueConstraint("return_id", name="uq_hotel_shipments_return_id"),
        CheckConstraint(sql_in("status", SHIPMENT_STATUSES), name="status"),
        CheckConstraint(sql_in("delivery_mode", DELIVERY_MODES), name="delivery_mode"),
        CheckConstraint(sql_in("handover_mode", HANDOVER_MODES), name="handover_mode"),
        CheckConstraint("price >= 0", name="price_non_negative"),
        Index(
            "ix_hotel_shipments_open",
            "status",
            postgresql_where=text("status NOT IN ('delivered', 'canceled', 'failed')"),
        ),
    )


class PaymentRefund(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Money given back by hand. One per payment: a second refund is refused."""

    __tablename__ = "payment_refunds"

    payment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("payments.id", ondelete="RESTRICT"), nullable=False
    )
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    method: Mapped[str] = mapped_column(String(16), nullable=False)
    reference: Mapped[str] = mapped_column(String(120), nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=False)
    recorded_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    refunded_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    __table_args__ = (
        UniqueConstraint("payment_id", name="uq_payment_refunds_payment_id"),
        CheckConstraint("amount > 0", name="amount_positive"),
        CheckConstraint(sql_in("method", MONEY_METHODS), name="method"),
    )
