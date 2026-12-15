"""Sabtou Hotels — a guest's request, its timeline, and the AI's candidates.

A guest has no account. They reach their request through a private link whose
token is never stored: only its SHA-256 is (`access_token_hash`), exactly like
refresh tokens. `secret_detail` is the guest's proof of ownership, shown to the
hotel's staff only, never embedded and never echoed back to anyone else.
"""

from __future__ import annotations

import datetime as dt
import uuid
from typing import TYPE_CHECKING, Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.hotels import (
    ACTOR_KINDS,
    CANDIDATE_STATUSES,
    DECLINE_REASONS,
    HOTEL_AREAS,
    REQUEST_EVENT_TYPES,
    REQUEST_STATUSES,
    sql_in,
)
from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.db.types import CITEXT
from app.models.item import PROCESSING_STATUS_VALUES, TEXT_EMBEDDING_DIM
from app.models.item_image import IMAGE_EMBEDDING_DIM

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.hotel import Hotel
    from app.models.hotel_item import HotelFoundItem


class HotelRequest(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_requests"

    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="RESTRICT"), nullable=False
    )
    #: Read out to the hotel by phone, e.g. `SH-7K2Q9M`. Grants no access.
    reference_code: Mapped[str] = mapped_column(String(12), nullable=False)
    access_token_hash: Mapped[str] = mapped_column(String(64), nullable=False)

    status: Mapped[str] = mapped_column(
        String(16), default="open", server_default=text("'open'"), nullable=False
    )
    open_until: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # --- The stay ---
    check_in: Mapped[dt.date] = mapped_column(Date, nullable=False)
    check_out: Mapped[dt.date] = mapped_column(Date, nullable=False)
    room_number: Mapped[str | None] = mapped_column(String(16), nullable=True)
    booking_name: Mapped[str] = mapped_column(String(120), nullable=False)
    booking_reference: Mapped[str | None] = mapped_column(String(64), nullable=True)
    #: Null when the guest is not sure where they left it.
    area: Mapped[str | None] = mapped_column(String(24), nullable=True)
    area_detail: Mapped[str | None] = mapped_column(String(300), nullable=True)
    noticed_on: Mapped[dt.date | None] = mapped_column(Date, nullable=True)

    # --- The item ---
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    color: Mapped[str | None] = mapped_column(String(80), nullable=True)
    brand: Mapped[str | None] = mapped_column(String(120), nullable=True)
    secret_detail: Mapped[str] = mapped_column(Text, nullable=False)
    #: ID card or passport number, compared by the staff with the identity the
    #: hotel recorded at check-in. Erased once the request is approved, declined
    #: or expires: Sabtou keeps no identity document (Law 18-07).
    guest_id_number: Mapped[str | None] = mapped_column(String(32), nullable=True)

    # --- The guest ---
    guest_email: Mapped[str] = mapped_column(CITEXT, nullable=False)
    guest_phone: Mapped[str] = mapped_column(String(32), nullable=False)
    guest_locale: Mapped[str] = mapped_column(
        String(5), default="fr", server_default=text("'fr'"), nullable=False
    )

    # --- The hotel's decision ---
    matched_item_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hotel_found_items.id", ondelete="RESTRICT"),
        nullable=True,
    )
    decided_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    decided_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    decline_reason: Mapped[str | None] = mapped_column(String(32), nullable=True)
    staff_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    closed_at: Mapped[dt.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    #: SHA-256 of the submitting IP: enough to spot abuse, useless to identify.
    submitted_ip_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)

    processing_status: Mapped[str] = mapped_column(
        String(20), default="pending", server_default=text("'pending'"), nullable=False
    )
    text_embedding: Mapped[list[float] | None] = mapped_column(
        Vector(TEXT_EMBEDDING_DIM), nullable=True
    )

    hotel: Mapped[Hotel] = relationship("Hotel")
    category: Mapped[Category | None] = relationship("Category")
    matched_item: Mapped[HotelFoundItem | None] = relationship("HotelFoundItem")
    images: Mapped[list[HotelRequestImage]] = relationship(
        "HotelRequestImage",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="HotelRequestImage.created_at",
    )

    __table_args__ = (
        UniqueConstraint("reference_code", name="uq_hotel_requests_reference_code"),
        UniqueConstraint("access_token_hash", name="uq_hotel_requests_access_token_hash"),
        CheckConstraint(sql_in("status", REQUEST_STATUSES), name="status"),
        CheckConstraint(sql_in("area", HOTEL_AREAS, nullable=True), name="area"),
        CheckConstraint(
            sql_in("decline_reason", DECLINE_REASONS, nullable=True),
            name="decline_reason",
        ),
        CheckConstraint(
            sql_in("processing_status", PROCESSING_STATUS_VALUES),
            name="processing_status",
        ),
        CheckConstraint("check_out >= check_in", name="stay_order"),
        CheckConstraint(
            "status NOT IN ('approved', 'closed') OR matched_item_id IS NOT NULL",
            name="approved_has_item",
        ),
        #  One item answers one approved request at a time.
        Index(
            "uq_hotel_requests_active_item",
            "matched_item_id",
            unique=True,
            postgresql_where=text("status = 'approved'"),
        ),
        Index(
            "ix_hotel_requests_hotel_status_created",
            "hotel_id",
            "status",
            text("created_at DESC"),
        ),
        Index(
            "ix_hotel_requests_open_until",
            "open_until",
            postgresql_where=text("status IN ('open', 'waiting')"),
        ),
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HotelRequest {self.reference_code} hotel={self.hotel_id} {self.status}>"


class HotelRequestImage(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_request_images"

    request_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hotel_requests.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    image_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    image_embedding: Mapped[list[float] | None] = mapped_column(
        Vector(IMAGE_EMBEDDING_DIM), nullable=True
    )

    request: Mapped[HotelRequest] = relationship("HotelRequest", back_populates="images")


class HotelRequestEvent(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """One line of a request's timeline. Append-only."""

    __tablename__ = "hotel_request_events"

    request_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotel_requests.id", ondelete="CASCADE"), nullable=False
    )
    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="RESTRICT"), nullable=False
    )
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    actor_kind: Mapped[str] = mapped_column(String(8), nullable=False)
    actor_user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    #: Staff-only lines (a dismissed candidate, a note) stay off the guest's view.
    guest_visible: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default=text("true"), nullable=False
    )
    data: Mapped[dict[str, Any]] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False
    )

    __table_args__ = (
        CheckConstraint(sql_in("type", REQUEST_EVENT_TYPES), name="type"),
        CheckConstraint(sql_in("actor_kind", ACTOR_KINDS), name="actor_kind"),
        Index("ix_hotel_request_events_request_created", "request_id", "created_at"),
    )


class HotelMatchCandidate(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """The AI's opinion that a register item may answer a request."""

    __tablename__ = "hotel_match_candidates"

    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="CASCADE"), nullable=False
    )
    request_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotel_requests.id", ondelete="CASCADE"), nullable=False
    )
    item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hotel_found_items.id", ondelete="CASCADE"),
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        String(16), default="suggested", server_default=text("'suggested'"), nullable=False
    )
    text_score: Mapped[float] = mapped_column(Float, nullable=False)
    image_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    #: Reason codes, `[{code, params}]`, as for public matches.
    explanation: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONB, default=list, server_default=text("'[]'::jsonb"), nullable=False
    )

    item: Mapped[HotelFoundItem] = relationship("HotelFoundItem")
    request: Mapped[HotelRequest] = relationship("HotelRequest")

    __table_args__ = (
        UniqueConstraint(
            "request_id", "item_id", name="uq_hotel_match_candidates_request_id_item_id"
        ),
        CheckConstraint(sql_in("status", CANDIDATE_STATUSES), name="status"),
        CheckConstraint("confidence >= 0 AND confidence <= 1", name="confidence_range"),
        Index(
            "ix_hotel_match_candidates_request_conf",
            "request_id",
            text("confidence DESC"),
        ),
        Index("ix_hotel_match_candidates_item_conf", "item_id", text("confidence DESC")),
    )
