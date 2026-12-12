"""Sabtou Hotels: hotels, their private registers, guest requests, returns, money

Decisions worth recording:

1. **Hotel data lives in its own tables.** Nothing here touches `items`,
   `item_images` or `matches`: the public, person-to-person product keeps its
   queries, and no join can leak a hotel's register into a public list.

2. **The whole schema ships at once.** Later phases (requests, returns,
   payouts) are code-only. If anything changes after real data exists, it gets
   its own migration rather than an edit here.

3. **One `payments` table, two purposes.** A credit pack has a user and a pack;
   a courier return has a `hotel_return_id` and no user (hotel guests have no
   account). `ck_payments_purpose_shape` makes each shape structural. The
   webhook and its idempotency guard are shared; settlement branches on
   `purpose`.

4. **Idempotency stays in indexes.** `uq_hotel_shipments_return_id` makes a
   replayed payment unable to book a second courier;
   `uq_payment_refunds_payment_id` makes a double refund impossible;
   `uq_hotel_returns_active_request` allows one live return per request.

5. **Value sets are frozen copies.** The tuples below are copied from
   `app/core/hotels.py` as they were when this migration was written;
   `tests/test_hotel_schema_parity.py` checks they still agree with the models.

Downgrade is destructive: it deletes every hotel row, hotel payment, hotel
notification and hotel audit entry before restoring the old constraints.

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-11
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from pgvector.sqlalchemy import Vector
from sqlalchemy.dialects import postgresql

from alembic import op
from app.db.types import CITEXT

# revision identifiers, used by Alembic.
revision: str = "0011"
down_revision: str | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# --- Frozen value sets -----------------------------------------------------------------

HOTEL_STATUSES = ("pending", "verified", "suspended")
MEMBER_ROLES = ("owner", "staff")
HOTEL_AREAS = (
    "room",
    "bathroom",
    "restaurant",
    "pool",
    "lobby",
    "parking",
    "meeting_room",
    "other",
)
FOUND_ITEM_STATUSES = ("stored", "reserved", "returned", "disposed")
DISPOSAL_METHODS = ("donated", "destroyed", "police")
REQUEST_STATUSES = (
    "open",
    "waiting",
    "approved",
    "closed",
    "declined",
    "expired",
    "canceled",
)
DECLINE_REASONS = ("not_found", "ownership_unverified", "not_our_hotel", "duplicate", "other")
CANDIDATE_STATUSES = ("suggested", "dismissed", "approved", "expired")
RETURN_METHODS = ("reception", "proxy", "courier")
RETURN_STATUSES = (
    "awaiting_choice",
    "awaiting_pickup",
    "awaiting_payment",
    "preparing",
    "in_transit",
    "completed",
    "canceled",
)
RETURN_CANCEL_REASONS = ("guest_canceled", "hotel_unable", "shipment_failed", "other")
DELIVERY_MODES = ("stopdesk", "home")
HANDOVER_MODES = ("courier_pickup", "office_dropoff")
SHIPMENT_STATUSES = (
    "pending_booking",
    "booked",
    "handed_over",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "failed",
    "canceled",
)
MONEY_METHODS = ("ccp", "baridimob", "bank_transfer", "cash")
REQUEST_EVENT_TYPES = (
    "submitted",
    "photo_added",
    "candidate_found",
    "marked_waiting",
    "approved",
    "declined",
    "canceled",
    "expired",
    "return_chosen",
    "pickup_code_issued",
    "payment_started",
    "payment_received",
    "shipment_booked",
    "handed_over",
    "in_transit",
    "out_for_delivery",
    "delivered",
    "collected",
    "return_canceled",
    "refunded",
)
ACTOR_KINDS = ("guest", "staff", "system", "admin")
PROCESSING_STATUSES = ("pending", "embedding", "matching", "ready", "failed")

PAYMENT_STATUSES_BEFORE = ("pending", "paid", "failed", "canceled", "expired")
PAYMENT_STATUSES = (*PAYMENT_STATUSES_BEFORE, "refunded")
PAYMENT_PURPOSES = ("credits", "hotel_return")

NOTIFICATION_TYPES_BEFORE = (
    "match_found",
    "match_confirmed",
    "item_claimed",
    "item_closed",
    "system",
)
HOTEL_NOTIFICATION_TYPES = ("hotel_request", "hotel_match", "hotel_return", "hotel_account")
NOTIFICATION_TYPES = (*NOTIFICATION_TYPES_BEFORE, *HOTEL_NOTIFICATION_TYPES)

ADMIN_ACTIONS_BEFORE = (
    "suspend_user",
    "reactivate_user",
    "change_role",
    "verify_user",
    "grant_credits",
    "close_item",
    "reopen_item",
    "reprocess_item",
    "delete_image",
    "retract_match",
    "retry_failed_items",
)
HOTEL_ADMIN_ACTIONS = (
    "verify_hotel",
    "suspend_hotel",
    "reinstate_hotel",
    "refund_payment",
    "record_payout",
    "advance_shipment",
)
ADMIN_ACTIONS = (*ADMIN_ACTIONS_BEFORE, *HOTEL_ADMIN_ACTIONS)
TARGET_TYPES_BEFORE = ("user", "item", "match", "system")
HOTEL_TARGET_TYPES = ("hotel", "payment", "hotel_return")
TARGET_TYPES = ("user", "item", "match", *HOTEL_TARGET_TYPES, "system")


# --- Helpers ----------------------------------------------------------------------------


def _in(column: str, allowed: tuple[str, ...], *, nullable: bool = False) -> str:
    listed = ", ".join(repr(v) for v in allowed)
    if nullable:
        return f"{column} IS NULL OR {column} IN ({listed})"
    return f"{column} IN ({listed})"


def _id() -> sa.Column:
    return sa.Column(
        "id",
        postgresql.UUID(as_uuid=True),
        server_default=sa.text("gen_random_uuid()"),
        nullable=False,
    )


def _uuid(name: str, *, nullable: bool = True) -> sa.Column:
    return sa.Column(name, postgresql.UUID(as_uuid=True), nullable=nullable)


def _ts(name: str, *, nullable: bool = True) -> sa.Column:
    return sa.Column(name, sa.DateTime(timezone=True), nullable=nullable)


def _timestamps() -> list[sa.Column]:
    return [
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    ]


def _fk(table: str, column: str, referred: str, ondelete: str) -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint(
        [column], [f"{referred}.id"], name=f"fk_{table}_{column}_{referred}", ondelete=ondelete
    )


def _jsonb(name: str, default: str) -> sa.Column:
    return sa.Column(
        name,
        postgresql.JSONB(astext_type=sa.Text()),
        server_default=sa.text(f"'{default}'::jsonb"),
        nullable=False,
    )


def _flag(name: str, default: bool) -> sa.Column:
    return sa.Column(
        name, sa.Boolean(), server_default=sa.text("true" if default else "false"), nullable=False
    )


# --- Upgrade ----------------------------------------------------------------------------


def upgrade() -> None:
    _create_hotels()
    _create_register()
    _create_requests()
    _create_returns()
    _extend_payments()
    _extend_notifications()
    _extend_admin_actions()


def _create_hotels() -> None:
    op.create_table(
        "hotels",
        _id(),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("slug", sa.String(64), nullable=False),
        sa.Column("status", sa.String(16), server_default=sa.text("'pending'"), nullable=False),
        sa.Column("wilaya_code", sa.SmallInteger(), nullable=False),
        sa.Column("city", sa.String(120), nullable=False),
        sa.Column("address", sa.String(300), nullable=False),
        sa.Column("phone", sa.String(32), nullable=False),
        sa.Column("email", CITEXT(), nullable=True),
        sa.Column("stars", sa.SmallInteger(), nullable=True),
        sa.Column("legal_name", sa.String(200), nullable=True),
        sa.Column("registration_number", sa.String(64), nullable=True),
        sa.Column(
            "retention_days", sa.SmallInteger(), server_default=sa.text("60"), nullable=False
        ),
        _flag("courier_enabled", True),
        sa.Column("payout_method", sa.String(16), nullable=True),
        sa.Column("payout_account", sa.String(64), nullable=True),
        _uuid("created_by"),
        _ts("verified_at"),
        _uuid("verified_by"),
        _ts("suspended_at"),
        sa.Column("suspension_reason", sa.Text(), nullable=True),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotels"),
        sa.UniqueConstraint("slug", name="uq_hotels_slug"),
        _fk("hotels", "created_by", "users", "SET NULL"),
        _fk("hotels", "verified_by", "users", "SET NULL"),
        sa.CheckConstraint(
            "slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 3 AND 64",
            name="slug_format",
        ),
        sa.CheckConstraint(_in("status", HOTEL_STATUSES), name="status"),
        sa.CheckConstraint("wilaya_code BETWEEN 1 AND 58", name="wilaya_code"),
        sa.CheckConstraint("stars IS NULL OR stars BETWEEN 1 AND 5", name="stars"),
        sa.CheckConstraint("retention_days BETWEEN 14 AND 365", name="retention_days"),
        sa.CheckConstraint(
            _in("payout_method", MONEY_METHODS, nullable=True), name="payout_method"
        ),
    )
    op.create_index("ix_hotels_status_wilaya", "hotels", ["status", "wilaya_code"])

    op.create_table(
        "hotel_members",
        _id(),
        _uuid("hotel_id", nullable=False),
        _uuid("user_id", nullable=False),
        sa.Column("role", sa.String(16), nullable=False),
        _uuid("added_by"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_members"),
        _fk("hotel_members", "hotel_id", "hotels", "CASCADE"),
        _fk("hotel_members", "user_id", "users", "CASCADE"),
        _fk("hotel_members", "added_by", "users", "SET NULL"),
        sa.UniqueConstraint("hotel_id", "user_id", name="uq_hotel_members_hotel_id_user_id"),
        sa.CheckConstraint(_in("role", MEMBER_ROLES), name="role"),
    )
    op.create_index(
        "uq_hotel_members_one_owner",
        "hotel_members",
        ["hotel_id"],
        unique=True,
        postgresql_where=sa.text("role = 'owner'"),
    )
    op.create_index("ix_hotel_members_user_id", "hotel_members", ["user_id"])


def _create_register() -> None:
    op.create_table(
        "hotel_found_items",
        _id(),
        _uuid("hotel_id", nullable=False),
        sa.Column("reference", sa.String(12), nullable=False),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        _uuid("category_id"),
        sa.Column("color", sa.String(80), nullable=True),
        sa.Column("brand", sa.String(120), nullable=True),
        sa.Column("found_area", sa.String(24), nullable=False),
        sa.Column("room_number", sa.String(16), nullable=True),
        sa.Column("location_detail", sa.String(300), nullable=True),
        _ts("found_at", nullable=False),
        sa.Column("found_by_name", sa.String(120), nullable=True),
        _uuid("recorded_by"),
        sa.Column("storage_location", sa.String(120), nullable=True),
        _flag("is_document", False),
        _flag("is_cash", False),
        _flag("is_valuable", False),
        sa.Column("status", sa.String(16), server_default=sa.text("'stored'"), nullable=False),
        sa.Column("retention_until", sa.Date(), nullable=False),
        sa.Column("disposal_method", sa.String(16), nullable=True),
        _ts("disposed_at"),
        _uuid("disposed_by"),
        sa.Column("disposal_note", sa.Text(), nullable=True),
        _ts("returned_at"),
        sa.Column(
            "processing_status", sa.String(20), server_default=sa.text("'pending'"), nullable=False
        ),
        sa.Column("text_embedding", Vector(384), nullable=True),
        _jsonb("ai_suggestions", "{}"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_found_items"),
        #  RESTRICT: a hotel with a register cannot be deleted out from under it.
        _fk("hotel_found_items", "hotel_id", "hotels", "RESTRICT"),
        _fk("hotel_found_items", "category_id", "categories", "SET NULL"),
        _fk("hotel_found_items", "recorded_by", "users", "SET NULL"),
        _fk("hotel_found_items", "disposed_by", "users", "SET NULL"),
        sa.UniqueConstraint("reference", name="uq_hotel_found_items_reference"),
        sa.CheckConstraint(_in("found_area", HOTEL_AREAS), name="found_area"),
        sa.CheckConstraint(_in("status", FOUND_ITEM_STATUSES), name="status"),
        sa.CheckConstraint(
            _in("disposal_method", DISPOSAL_METHODS, nullable=True), name="disposal_method"
        ),
        sa.CheckConstraint(_in("processing_status", PROCESSING_STATUSES), name="processing_status"),
        sa.CheckConstraint(
            "(status = 'disposed') = (disposal_method IS NOT NULL)", name="disposal_consistent"
        ),
        sa.CheckConstraint(
            "NOT is_document OR disposal_method IS NULL OR disposal_method = 'police'",
            name="documents_to_police",
        ),
    )
    op.create_index(
        "ix_hotel_found_items_hotel_status_found",
        "hotel_found_items",
        ["hotel_id", "status", "found_at"],
    )
    op.create_index(
        "ix_hotel_found_items_retention",
        "hotel_found_items",
        ["hotel_id", "retention_until"],
        postgresql_where=sa.text("status = 'stored'"),
    )

    op.create_table(
        "hotel_found_item_images",
        _id(),
        _uuid("item_id", nullable=False),
        sa.Column("image_path", sa.String(1024), nullable=False),
        sa.Column("image_embedding", Vector(512), nullable=True),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_found_item_images"),
        _fk("hotel_found_item_images", "item_id", "hotel_found_items", "CASCADE"),
    )
    op.create_index("ix_hotel_found_item_images_item_id", "hotel_found_item_images", ["item_id"])


def _create_requests() -> None:
    op.create_table(
        "hotel_requests",
        _id(),
        _uuid("hotel_id", nullable=False),
        sa.Column("reference_code", sa.String(12), nullable=False),
        sa.Column("access_token_hash", sa.String(64), nullable=False),
        sa.Column("status", sa.String(16), server_default=sa.text("'open'"), nullable=False),
        _ts("open_until", nullable=False),
        sa.Column("check_in", sa.Date(), nullable=False),
        sa.Column("check_out", sa.Date(), nullable=False),
        sa.Column("room_number", sa.String(16), nullable=True),
        sa.Column("booking_name", sa.String(120), nullable=False),
        sa.Column("booking_reference", sa.String(64), nullable=True),
        sa.Column("area", sa.String(24), nullable=True),
        sa.Column("area_detail", sa.String(300), nullable=True),
        sa.Column("noticed_on", sa.Date(), nullable=True),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        _uuid("category_id"),
        sa.Column("color", sa.String(80), nullable=True),
        sa.Column("brand", sa.String(120), nullable=True),
        sa.Column("secret_detail", sa.Text(), nullable=False),
        sa.Column("guest_email", CITEXT(), nullable=False),
        sa.Column("guest_phone", sa.String(32), nullable=False),
        sa.Column("guest_locale", sa.String(5), server_default=sa.text("'fr'"), nullable=False),
        _uuid("matched_item_id"),
        _ts("decided_at"),
        _uuid("decided_by"),
        sa.Column("decline_reason", sa.String(32), nullable=True),
        sa.Column("staff_note", sa.Text(), nullable=True),
        _ts("closed_at"),
        sa.Column("submitted_ip_hash", sa.String(64), nullable=True),
        sa.Column(
            "processing_status", sa.String(20), server_default=sa.text("'pending'"), nullable=False
        ),
        sa.Column("text_embedding", Vector(384), nullable=True),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_requests"),
        _fk("hotel_requests", "hotel_id", "hotels", "RESTRICT"),
        _fk("hotel_requests", "category_id", "categories", "SET NULL"),
        _fk("hotel_requests", "matched_item_id", "hotel_found_items", "RESTRICT"),
        _fk("hotel_requests", "decided_by", "users", "SET NULL"),
        sa.UniqueConstraint("reference_code", name="uq_hotel_requests_reference_code"),
        sa.UniqueConstraint("access_token_hash", name="uq_hotel_requests_access_token_hash"),
        sa.CheckConstraint(_in("status", REQUEST_STATUSES), name="status"),
        sa.CheckConstraint(_in("area", HOTEL_AREAS, nullable=True), name="area"),
        sa.CheckConstraint(
            _in("decline_reason", DECLINE_REASONS, nullable=True), name="decline_reason"
        ),
        sa.CheckConstraint(_in("processing_status", PROCESSING_STATUSES), name="processing_status"),
        sa.CheckConstraint("check_out >= check_in", name="stay_order"),
        sa.CheckConstraint(
            "status NOT IN ('approved', 'closed') OR matched_item_id IS NOT NULL",
            name="approved_has_item",
        ),
    )
    op.create_index(
        "uq_hotel_requests_active_item",
        "hotel_requests",
        ["matched_item_id"],
        unique=True,
        postgresql_where=sa.text("status = 'approved'"),
    )
    op.execute(
        "CREATE INDEX ix_hotel_requests_hotel_status_created "
        "ON hotel_requests (hotel_id, status, created_at DESC)"
    )
    op.create_index(
        "ix_hotel_requests_open_until",
        "hotel_requests",
        ["open_until"],
        postgresql_where=sa.text("status IN ('open', 'waiting')"),
    )

    op.create_table(
        "hotel_request_images",
        _id(),
        _uuid("request_id", nullable=False),
        sa.Column("image_path", sa.String(1024), nullable=False),
        sa.Column("image_embedding", Vector(512), nullable=True),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_request_images"),
        _fk("hotel_request_images", "request_id", "hotel_requests", "CASCADE"),
    )
    op.create_index("ix_hotel_request_images_request_id", "hotel_request_images", ["request_id"])

    op.create_table(
        "hotel_request_events",
        _id(),
        _uuid("request_id", nullable=False),
        _uuid("hotel_id", nullable=False),
        sa.Column("type", sa.String(32), nullable=False),
        sa.Column("actor_kind", sa.String(8), nullable=False),
        _uuid("actor_user_id"),
        _flag("guest_visible", True),
        _jsonb("data", "{}"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_request_events"),
        _fk("hotel_request_events", "request_id", "hotel_requests", "CASCADE"),
        _fk("hotel_request_events", "hotel_id", "hotels", "RESTRICT"),
        _fk("hotel_request_events", "actor_user_id", "users", "SET NULL"),
        sa.CheckConstraint(_in("type", REQUEST_EVENT_TYPES), name="type"),
        sa.CheckConstraint(_in("actor_kind", ACTOR_KINDS), name="actor_kind"),
    )
    op.create_index(
        "ix_hotel_request_events_request_created",
        "hotel_request_events",
        ["request_id", "created_at"],
    )

    op.create_table(
        "hotel_match_candidates",
        _id(),
        _uuid("hotel_id", nullable=False),
        _uuid("request_id", nullable=False),
        _uuid("item_id", nullable=False),
        sa.Column("status", sa.String(16), server_default=sa.text("'suggested'"), nullable=False),
        sa.Column("text_score", sa.Float(), nullable=False),
        sa.Column("image_score", sa.Float(), nullable=True),
        sa.Column("confidence", sa.Float(), nullable=False),
        _jsonb("explanation", "[]"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_match_candidates"),
        _fk("hotel_match_candidates", "hotel_id", "hotels", "CASCADE"),
        _fk("hotel_match_candidates", "request_id", "hotel_requests", "CASCADE"),
        _fk("hotel_match_candidates", "item_id", "hotel_found_items", "CASCADE"),
        sa.UniqueConstraint(
            "request_id", "item_id", name="uq_hotel_match_candidates_request_id_item_id"
        ),
        sa.CheckConstraint(_in("status", CANDIDATE_STATUSES), name="status"),
        sa.CheckConstraint("confidence >= 0 AND confidence <= 1", name="confidence_range"),
    )
    op.execute(
        "CREATE INDEX ix_hotel_match_candidates_request_conf "
        "ON hotel_match_candidates (request_id, confidence DESC)"
    )
    op.execute(
        "CREATE INDEX ix_hotel_match_candidates_item_conf "
        "ON hotel_match_candidates (item_id, confidence DESC)"
    )


def _create_returns() -> None:
    op.create_table(
        "hotel_payouts",
        _id(),
        _uuid("hotel_id", nullable=False),
        sa.Column("amount", sa.Integer(), nullable=False),
        sa.Column("returns_count", sa.Integer(), nullable=False),
        sa.Column("period_end", sa.Date(), nullable=False),
        sa.Column("method", sa.String(16), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        _uuid("recorded_by"),
        sa.Column(
            "paid_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_payouts"),
        _fk("hotel_payouts", "hotel_id", "hotels", "RESTRICT"),
        _fk("hotel_payouts", "recorded_by", "users", "SET NULL"),
        sa.CheckConstraint("amount > 0", name="amount_positive"),
        sa.CheckConstraint("returns_count > 0", name="returns_count_positive"),
        sa.CheckConstraint(_in("method", MONEY_METHODS), name="method"),
    )
    op.execute("CREATE INDEX ix_hotel_payouts_hotel_paid ON hotel_payouts (hotel_id, paid_at DESC)")

    op.create_table(
        "hotel_returns",
        _id(),
        _uuid("hotel_id", nullable=False),
        _uuid("request_id", nullable=False),
        _uuid("item_id", nullable=False),
        sa.Column(
            "status", sa.String(24), server_default=sa.text("'awaiting_choice'"), nullable=False
        ),
        sa.Column("method", sa.String(16), nullable=True),
        sa.Column("proxy_name", sa.String(120), nullable=True),
        sa.Column("pickup_code_hash", sa.String(64), nullable=True),
        _ts("pickup_code_issued_at"),
        sa.Column(
            "pickup_failed_attempts", sa.SmallInteger(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column("collected_by_name", sa.String(120), nullable=True),
        sa.Column("id_checked", sa.Boolean(), nullable=True),
        sa.Column("delivery_mode", sa.String(16), nullable=True),
        sa.Column("recipient_name", sa.String(120), nullable=True),
        sa.Column("recipient_phone", sa.String(32), nullable=True),
        sa.Column("dest_wilaya_code", sa.SmallInteger(), nullable=True),
        sa.Column("dest_commune", sa.String(120), nullable=True),
        sa.Column("dest_address", sa.String(300), nullable=True),
        sa.Column("courier_provider", sa.String(32), nullable=True),
        sa.Column("courier_price", sa.Integer(), nullable=True),
        sa.Column("service_fee", sa.Integer(), nullable=True),
        sa.Column("hotel_share", sa.Integer(), nullable=True),
        sa.Column("total_amount", sa.Integer(), nullable=True),
        _ts("quote_expires_at"),
        #  No foreign key: payments already references hotel_returns.
        _uuid("settled_payment_id"),
        _ts("paid_at"),
        _ts("completed_at"),
        _ts("canceled_at"),
        sa.Column("cancel_reason", sa.String(24), nullable=True),
        sa.Column("cancel_note", sa.Text(), nullable=True),
        _ts("share_earned_at"),
        _uuid("payout_id"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_returns"),
        _fk("hotel_returns", "hotel_id", "hotels", "RESTRICT"),
        _fk("hotel_returns", "request_id", "hotel_requests", "RESTRICT"),
        _fk("hotel_returns", "item_id", "hotel_found_items", "RESTRICT"),
        _fk("hotel_returns", "payout_id", "hotel_payouts", "SET NULL"),
        sa.CheckConstraint(_in("status", RETURN_STATUSES), name="status"),
        sa.CheckConstraint(_in("method", RETURN_METHODS, nullable=True), name="method"),
        sa.CheckConstraint(
            _in("delivery_mode", DELIVERY_MODES, nullable=True), name="delivery_mode"
        ),
        sa.CheckConstraint(
            _in("cancel_reason", RETURN_CANCEL_REASONS, nullable=True), name="cancel_reason"
        ),
        sa.CheckConstraint(
            "dest_wilaya_code IS NULL OR dest_wilaya_code BETWEEN 1 AND 58",
            name="dest_wilaya_code",
        ),
        sa.CheckConstraint(
            "method IS DISTINCT FROM 'proxy' OR proxy_name IS NOT NULL", name="proxy_named"
        ),
        sa.CheckConstraint(
            "total_amount IS NULL OR (courier_price >= 0 AND service_fee > 0 "
            "AND hotel_share BETWEEN 0 AND service_fee "
            "AND total_amount = courier_price + service_fee)",
            name="amounts",
        ),
    )
    op.create_index(
        "uq_hotel_returns_active_request",
        "hotel_returns",
        ["request_id"],
        unique=True,
        postgresql_where=sa.text("status <> 'canceled'"),
    )
    op.create_index("ix_hotel_returns_hotel_status", "hotel_returns", ["hotel_id", "status"])
    op.create_index(
        "ix_hotel_returns_unpaid_share",
        "hotel_returns",
        ["hotel_id"],
        postgresql_where=sa.text("share_earned_at IS NOT NULL AND payout_id IS NULL"),
    )

    op.create_table(
        "hotel_shipments",
        _id(),
        _uuid("return_id", nullable=False),
        sa.Column("provider", sa.String(32), nullable=False),
        sa.Column("provider_ref", sa.String(64), nullable=True),
        sa.Column("tracking_number", sa.String(64), nullable=True),
        sa.Column("delivery_mode", sa.String(16), nullable=False),
        sa.Column(
            "handover_mode",
            sa.String(16),
            server_default=sa.text("'courier_pickup'"),
            nullable=False,
        ),
        sa.Column("parcel_code", sa.String(16), nullable=False),
        sa.Column(
            "status", sa.String(24), server_default=sa.text("'pending_booking'"), nullable=False
        ),
        sa.Column("price", sa.Integer(), nullable=False),
        _jsonb("events", "[]"),
        sa.Column(
            "booking_attempts", sa.SmallInteger(), server_default=sa.text("0"), nullable=False
        ),
        sa.Column("last_error", sa.String(255), nullable=True),
        _ts("booked_at"),
        _ts("handed_over_at"),
        _ts("delivered_at"),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_hotel_shipments"),
        _fk("hotel_shipments", "return_id", "hotel_returns", "CASCADE"),
        #  Settlement guard 2: one courier booking per paid return.
        sa.UniqueConstraint("return_id", name="uq_hotel_shipments_return_id"),
        sa.CheckConstraint(_in("status", SHIPMENT_STATUSES), name="status"),
        sa.CheckConstraint(_in("delivery_mode", DELIVERY_MODES), name="delivery_mode"),
        sa.CheckConstraint(_in("handover_mode", HANDOVER_MODES), name="handover_mode"),
        sa.CheckConstraint("price >= 0", name="price_non_negative"),
    )
    op.create_index(
        "ix_hotel_shipments_open",
        "hotel_shipments",
        ["status"],
        postgresql_where=sa.text("status NOT IN ('delivered', 'canceled', 'failed')"),
    )


def _extend_payments() -> None:
    op.add_column(
        "payments",
        sa.Column("purpose", sa.String(16), server_default=sa.text("'credits'"), nullable=False),
    )
    op.add_column("payments", _uuid("hotel_return_id"))
    op.add_column("payments", _ts("refunded_at"))
    op.create_foreign_key(
        "fk_payments_hotel_return_id_hotel_returns",
        "payments",
        "hotel_returns",
        ["hotel_return_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_index("ix_payments_hotel_return_id", "payments", ["hotel_return_id"])

    op.alter_column(
        "payments", "user_id", existing_type=postgresql.UUID(as_uuid=True), nullable=True
    )
    op.alter_column("payments", "pack_id", existing_type=sa.String(32), nullable=True)
    op.alter_column("payments", "credits", existing_type=sa.Integer(), nullable=True)

    op.drop_constraint(op.f("ck_payments_credits_positive"), "payments", type_="check")
    op.create_check_constraint(
        op.f("ck_payments_credits_positive"), "payments", "credits IS NULL OR credits > 0"
    )
    op.drop_constraint(op.f("ck_payments_status"), "payments", type_="check")
    op.create_check_constraint(
        op.f("ck_payments_status"), "payments", _in("status", PAYMENT_STATUSES)
    )
    op.create_check_constraint(
        op.f("ck_payments_purpose"), "payments", _in("purpose", PAYMENT_PURPOSES)
    )
    op.create_check_constraint(
        op.f("ck_payments_purpose_shape"),
        "payments",
        "(purpose = 'credits' AND user_id IS NOT NULL AND pack_id IS NOT NULL "
        "AND credits IS NOT NULL AND hotel_return_id IS NULL) OR "
        "(purpose = 'hotel_return' AND hotel_return_id IS NOT NULL "
        "AND pack_id IS NULL AND credits IS NULL)",
    )

    op.create_table(
        "payment_refunds",
        _id(),
        _uuid("payment_id", nullable=False),
        sa.Column("amount", sa.Integer(), nullable=False),
        sa.Column("method", sa.String(16), nullable=False),
        sa.Column("reference", sa.String(120), nullable=False),
        sa.Column("note", sa.Text(), nullable=False),
        _uuid("recorded_by"),
        sa.Column(
            "refunded_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        *_timestamps(),
        sa.PrimaryKeyConstraint("id", name="pk_payment_refunds"),
        _fk("payment_refunds", "payment_id", "payments", "RESTRICT"),
        _fk("payment_refunds", "recorded_by", "users", "SET NULL"),
        sa.UniqueConstraint("payment_id", name="uq_payment_refunds_payment_id"),
        sa.CheckConstraint("amount > 0", name="amount_positive"),
        sa.CheckConstraint(_in("method", MONEY_METHODS), name="method"),
    )


def _extend_notifications() -> None:
    op.add_column("notifications", _uuid("hotel_id"))
    op.add_column("notifications", _uuid("hotel_request_id"))
    op.create_foreign_key(
        "fk_notifications_hotel_id_hotels",
        "notifications",
        "hotels",
        ["hotel_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "fk_notifications_hotel_request_id_hotel_requests",
        "notifications",
        "hotel_requests",
        ["hotel_request_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.drop_constraint(op.f("ck_notifications_type"), "notifications", type_="check")
    op.create_check_constraint(
        op.f("ck_notifications_type"), "notifications", _in("type", NOTIFICATION_TYPES)
    )


def _extend_admin_actions() -> None:
    op.drop_constraint(op.f("ck_admin_actions_action"), "admin_actions", type_="check")
    op.create_check_constraint(
        op.f("ck_admin_actions_action"), "admin_actions", _in("action", ADMIN_ACTIONS)
    )
    op.drop_constraint(op.f("ck_admin_actions_target_type"), "admin_actions", type_="check")
    op.create_check_constraint(
        op.f("ck_admin_actions_target_type"), "admin_actions", _in("target_type", TARGET_TYPES)
    )


# --- Downgrade --------------------------------------------------------------------------


def downgrade() -> None:
    # Audit entries and notifications that only make sense with hotels.
    op.execute(
        "DELETE FROM admin_actions WHERE action IN ("
        + ", ".join(repr(v) for v in HOTEL_ADMIN_ACTIONS)
        + ") OR target_type IN ("
        + ", ".join(repr(v) for v in HOTEL_TARGET_TYPES)
        + ")"
    )
    op.drop_constraint(op.f("ck_admin_actions_target_type"), "admin_actions", type_="check")
    op.create_check_constraint(
        op.f("ck_admin_actions_target_type"),
        "admin_actions",
        _in("target_type", TARGET_TYPES_BEFORE),
    )
    op.drop_constraint(op.f("ck_admin_actions_action"), "admin_actions", type_="check")
    op.create_check_constraint(
        op.f("ck_admin_actions_action"), "admin_actions", _in("action", ADMIN_ACTIONS_BEFORE)
    )

    op.execute(
        "DELETE FROM notifications WHERE hotel_id IS NOT NULL OR hotel_request_id IS NOT NULL "
        "OR type IN (" + ", ".join(repr(v) for v in HOTEL_NOTIFICATION_TYPES) + ")"
    )
    op.drop_constraint(op.f("ck_notifications_type"), "notifications", type_="check")
    op.create_check_constraint(
        op.f("ck_notifications_type"), "notifications", _in("type", NOTIFICATION_TYPES_BEFORE)
    )
    op.drop_constraint(
        "fk_notifications_hotel_request_id_hotel_requests", "notifications", type_="foreignkey"
    )
    op.drop_constraint("fk_notifications_hotel_id_hotels", "notifications", type_="foreignkey")
    op.drop_column("notifications", "hotel_request_id")
    op.drop_column("notifications", "hotel_id")

    # Payments: hotel payments go, credit packs return to their old shape.
    op.drop_table("payment_refunds")
    op.execute("DELETE FROM payments WHERE purpose = 'hotel_return'")
    op.drop_constraint(op.f("ck_payments_purpose_shape"), "payments", type_="check")
    op.drop_constraint(op.f("ck_payments_purpose"), "payments", type_="check")
    op.drop_constraint(op.f("ck_payments_status"), "payments", type_="check")
    op.create_check_constraint(
        op.f("ck_payments_status"), "payments", _in("status", PAYMENT_STATUSES_BEFORE)
    )
    op.drop_constraint(op.f("ck_payments_credits_positive"), "payments", type_="check")
    op.create_check_constraint(op.f("ck_payments_credits_positive"), "payments", "credits > 0")
    op.alter_column("payments", "credits", existing_type=sa.Integer(), nullable=False)
    op.alter_column("payments", "pack_id", existing_type=sa.String(32), nullable=False)
    op.alter_column(
        "payments", "user_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False
    )
    op.drop_index("ix_payments_hotel_return_id", table_name="payments")
    op.drop_constraint("fk_payments_hotel_return_id_hotel_returns", "payments", type_="foreignkey")
    op.drop_column("payments", "refunded_at")
    op.drop_column("payments", "hotel_return_id")
    op.drop_column("payments", "purpose")

    for table in (
        "hotel_shipments",
        "hotel_returns",
        "hotel_payouts",
        "hotel_match_candidates",
        "hotel_request_events",
        "hotel_request_images",
        "hotel_requests",
        "hotel_found_item_images",
        "hotel_found_items",
        "hotel_members",
        "hotels",
    ):
        op.drop_table(table)
