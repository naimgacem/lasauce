"""Sabtou Hotels — the private register of items guests leave behind.

Nothing here is public. Photos are stored under `private/hotels/...`, which the
public `/media` route refuses; staff see them through short-lived signed URLs.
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
    DISPOSAL_METHODS,
    FOUND_ITEM_STATUSES,
    HOTEL_AREAS,
    check_in,
)
from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin
from app.models.item import PROCESSING_STATUS_VALUES, TEXT_EMBEDDING_DIM
from app.models.item_image import IMAGE_EMBEDDING_DIM

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.hotel import Hotel


class HotelFoundItem(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_found_items"

    #  RESTRICT: a hotel with a register cannot vanish with it.
    hotel_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("hotels.id", ondelete="RESTRICT"), nullable=False
    )
    #: Short code written on the bag and read out by phone, e.g. `F-7K2Q9M`.
    reference: Mapped[str] = mapped_column(String(12), nullable=False)

    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("categories.id", ondelete="SET NULL"), nullable=True
    )
    color: Mapped[str | None] = mapped_column(String(80), nullable=True)
    brand: Mapped[str | None] = mapped_column(String(120), nullable=True)

    found_area: Mapped[str] = mapped_column(String(24), nullable=False)
    room_number: Mapped[str | None] = mapped_column(String(16), nullable=True)
    location_detail: Mapped[str | None] = mapped_column(String(300), nullable=True)
    found_at: Mapped[dt.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    found_by_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    recorded_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    #: Shelf, bag or safe where the item is kept.
    storage_location: Mapped[str | None] = mapped_column(String(120), nullable=True)

    is_document: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    #: Cash is never sent by courier.
    is_cash: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )
    is_valuable: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default=text("false"), nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(16), default="stored", server_default=text("'stored'"), nullable=False
    )
    #: Snapshot of the hotel's retention at logging time.
    retention_until: Mapped[dt.date] = mapped_column(Date, nullable=False)

    disposal_method: Mapped[str | None] = mapped_column(String(16), nullable=True)
    disposed_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    disposed_by: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    disposal_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    returned_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    processing_status: Mapped[str] = mapped_column(
        String(20), default="pending", server_default=text("'pending'"), nullable=False
    )
    text_embedding: Mapped[list[float] | None] = mapped_column(
        Vector(TEXT_EMBEDDING_DIM), nullable=True
    )
    #: What the AI proposes to the person logging the item, e.g.
    #: `{"category": [{"slug": "phones", "score": 0.87, "source": "image"}]}`.
    ai_suggestions: Mapped[dict[str, Any]] = mapped_column(
        JSONB, default=dict, server_default=text("'{}'::jsonb"), nullable=False
    )

    hotel: Mapped[Hotel] = relationship("Hotel")
    category: Mapped[Category | None] = relationship("Category")
    images: Mapped[list[HotelFoundItemImage]] = relationship(
        "HotelFoundItemImage",
        back_populates="item",
        cascade="all, delete-orphan",
        order_by="HotelFoundItemImage.created_at",
    )

    __table_args__ = (
        UniqueConstraint("reference", name="uq_hotel_found_items_reference"),
        CheckConstraint(check_in("found_area", HOTEL_AREAS), name="found_area"),
        CheckConstraint(check_in("status", FOUND_ITEM_STATUSES), name="status"),
        CheckConstraint(
            check_in("disposal_method", DISPOSAL_METHODS, nullable=True),
            name="disposal_method",
        ),
        CheckConstraint(
            check_in("processing_status", PROCESSING_STATUS_VALUES),
            name="processing_status",
        ),
        CheckConstraint(
            "(status = 'disposed') = (disposal_method IS NOT NULL)",
            name="disposal_consistent",
        ),
        #  Identity papers are never donated or destroyed: they go to the police.
        CheckConstraint(
            "NOT is_document OR disposal_method IS NULL OR disposal_method = 'police'",
            name="documents_to_police",
        ),
        Index("ix_hotel_found_items_hotel_status_found", "hotel_id", "status", "found_at"),
        #  "Due for disposal" on the overview: stored items only.
        Index(
            "ix_hotel_found_items_retention",
            "hotel_id",
            "retention_until",
            postgresql_where=text("status = 'stored'"),
        ),
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HotelFoundItem {self.reference} hotel={self.hotel_id} {self.status}>"


class HotelFoundItemImage(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "hotel_found_item_images"

    item_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hotel_found_items.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    image_path: Mapped[str] = mapped_column(String(1024), nullable=False)
    image_embedding: Mapped[list[float] | None] = mapped_column(
        Vector(IMAGE_EMBEDDING_DIM), nullable=True
    )

    item: Mapped[HotelFoundItem] = relationship("HotelFoundItem", back_populates="images")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<HotelFoundItemImage id={self.id} item={self.item_id}>"
