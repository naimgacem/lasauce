"""Sabtou Hotels — the catalogue of rules, value sets and small helpers.

Same pattern as `app/core/pricing.py`: amounts and limits live in code, are
copied onto rows at the moment they apply (a return's fee, an item's retention
deadline), and are validated when this module is imported, so a bad edit fails
at startup rather than in front of a guest.

The value tuples below are the single source for the CHECK constraints the
models declare. Migration 0011 keeps *frozen copies* of them (a migration must
not change meaning when this file changes later); `tests/test_hotel_schema_parity.py`
asserts the two still agree.
"""

from __future__ import annotations

import datetime as dt
import enum
import re
import secrets
import unicodedata

from app.core.pricing import CHARGILY_MIN_AMOUNT_DZD


class HotelStatus(str, enum.Enum):
    #: Applied for; invisible to the public until an admin verifies it.
    pending = "pending"
    verified = "verified"
    #: Page hidden, new requests refused; staff can still read their data.
    suspended = "suspended"


class MemberRole(str, enum.Enum):
    owner = "owner"
    staff = "staff"


class HotelArea(str, enum.Enum):
    room = "room"
    bathroom = "bathroom"
    restaurant = "restaurant"
    pool = "pool"
    lobby = "lobby"
    parking = "parking"
    meeting_room = "meeting_room"
    other = "other"


class FoundItemStatus(str, enum.Enum):
    stored = "stored"
    #: Linked to an approved request: waiting for its guest.
    reserved = "reserved"
    returned = "returned"
    disposed = "disposed"


class DisposalMethod(str, enum.Enum):
    donated = "donated"
    destroyed = "destroyed"
    #: Official documents always end here.
    police = "police"


class RequestStatus(str, enum.Enum):
    open = "open"
    #: Staff looked and found nothing yet; the request stays open longer.
    waiting = "waiting"
    approved = "approved"
    closed = "closed"
    declined = "declined"
    expired = "expired"
    canceled = "canceled"


class DeclineReason(str, enum.Enum):
    not_found = "not_found"
    ownership_unverified = "ownership_unverified"
    not_our_hotel = "not_our_hotel"
    duplicate = "duplicate"
    other = "other"


class CandidateStatus(str, enum.Enum):
    suggested = "suggested"
    dismissed = "dismissed"
    approved = "approved"
    expired = "expired"


class ReturnMethod(str, enum.Enum):
    reception = "reception"
    #: Someone the guest names collects it, with the pickup code.
    proxy = "proxy"
    courier = "courier"


class ReturnStatus(str, enum.Enum):
    awaiting_choice = "awaiting_choice"
    awaiting_pickup = "awaiting_pickup"
    awaiting_payment = "awaiting_payment"
    #: Paid; the hotel packs the item for the courier.
    preparing = "preparing"
    in_transit = "in_transit"
    completed = "completed"
    canceled = "canceled"


class ReturnCancelReason(str, enum.Enum):
    guest_canceled = "guest_canceled"
    hotel_unable = "hotel_unable"
    shipment_failed = "shipment_failed"
    other = "other"


class DeliveryMode(str, enum.Enum):
    stopdesk = "stopdesk"
    home = "home"


class HandoverMode(str, enum.Enum):
    courier_pickup = "courier_pickup"
    office_dropoff = "office_dropoff"


class ShipmentStatus(str, enum.Enum):
    pending_booking = "pending_booking"
    booked = "booked"
    handed_over = "handed_over"
    in_transit = "in_transit"
    out_for_delivery = "out_for_delivery"
    delivered = "delivered"
    failed = "failed"
    canceled = "canceled"


class MoneyMethod(str, enum.Enum):
    """How money left Sabtou by hand: payouts to hotels and manual refunds."""

    ccp = "ccp"
    baridimob = "baridimob"
    bank_transfer = "bank_transfer"
    cash = "cash"


class RequestEventType(str, enum.Enum):
    submitted = "submitted"
    photo_added = "photo_added"
    candidate_found = "candidate_found"
    marked_waiting = "marked_waiting"
    approved = "approved"
    declined = "declined"
    canceled = "canceled"
    expired = "expired"
    return_chosen = "return_chosen"
    pickup_code_issued = "pickup_code_issued"
    payment_started = "payment_started"
    payment_received = "payment_received"
    shipment_booked = "shipment_booked"
    handed_over = "handed_over"
    in_transit = "in_transit"
    out_for_delivery = "out_for_delivery"
    delivered = "delivered"
    collected = "collected"
    return_canceled = "return_canceled"
    refunded = "refunded"


class ActorKind(str, enum.Enum):
    guest = "guest"
    staff = "staff"
    system = "system"
    admin = "admin"


def values(enum_cls: type[enum.Enum]) -> tuple[str, ...]:
    """The stored values of an enum, in declaration order."""
    return tuple(member.value for member in enum_cls)


def sql_in(column: str, allowed: tuple[str, ...], *, nullable: bool = False) -> str:
    """SQL for a CHECK constraint restricting `column` to `allowed`."""
    listed = ", ".join(repr(v) for v in allowed)
    if nullable:
        return f"{column} IS NULL OR {column} IN ({listed})"
    return f"{column} IN ({listed})"


HOTEL_STATUSES = values(HotelStatus)
MEMBER_ROLES = values(MemberRole)
HOTEL_AREAS = values(HotelArea)
FOUND_ITEM_STATUSES = values(FoundItemStatus)
DISPOSAL_METHODS = values(DisposalMethod)
REQUEST_STATUSES = values(RequestStatus)
DECLINE_REASONS = values(DeclineReason)
CANDIDATE_STATUSES = values(CandidateStatus)
RETURN_METHODS = values(ReturnMethod)
RETURN_STATUSES = values(ReturnStatus)
RETURN_CANCEL_REASONS = values(ReturnCancelReason)
DELIVERY_MODES = values(DeliveryMode)
HANDOVER_MODES = values(HandoverMode)
SHIPMENT_STATUSES = values(ShipmentStatus)
MONEY_METHODS = values(MoneyMethod)
REQUEST_EVENT_TYPES = values(RequestEventType)
ACTOR_KINDS = values(ActorKind)

# --- Money -------------------------------------------------------------------------

#: What a guest pays Sabtou on top of the courier's own price, per courier return.
SABTOU_RETURN_FEE_DZD = 500
#: The part of that fee owed to the hotel that packs and hands the item over.
HOTEL_SHARE_DZD = 150

# --- Time --------------------------------------------------------------------------

DEFAULT_RETENTION_DAYS = 60
RETENTION_MIN_DAYS = 14
RETENTION_MAX_DAYS = 365
#: How long a request stays open, and how long "not found yet" extends it.
REQUEST_OPEN_DAYS = 30
QUOTE_TTL_HOURS = 24

# --- Codes and limits ---------------------------------------------------------------

PICKUP_CODE_DIGITS = 6
PICKUP_MAX_FAILED = 5
MAX_REQUEST_PHOTOS = 3
MAX_FOUND_ITEM_PHOTOS = 5

SLUG_MIN_LENGTH = 3
SLUG_MAX_LENGTH = 64
#: Dot-free by construction: the frontend middleware skips any path with a dot.
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
#: Words a hotel page must never shadow (routes, brand, abuse-prone names).
RESERVED_SLUGS = frozenset(
    {
        "admin",
        "api",
        "app",
        "dashboard",
        "help",
        "hotel",
        "hotels",
        "join",
        "login",
        "logout",
        "media",
        "new",
        "poster",
        "register",
        "report",
        "request",
        "sabtou",
        "search",
        "settings",
        "staff",
        "support",
        "www",
    }
)

#: Crockford base32 without the easily confused I, L, O and U.
REFERENCE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
ITEM_REFERENCE_PREFIX = "F"
REQUEST_REFERENCE_PREFIX = "SH"


#: Algeria keeps UTC+1 all year (no daylight saving), so a fixed offset is exact
#: and needs no time-zone database on the server.
ALGIERS_TZ = dt.timezone(dt.timedelta(hours=1), "Africa/Algiers")


def today_algiers(now: dt.datetime | None = None) -> dt.date:
    """The calendar date in Algeria — what a hotel means by "today"."""
    return (now or dt.datetime.now(dt.timezone.utc)).astimezone(ALGIERS_TZ).date()


def local_date(moment: dt.datetime) -> dt.date:
    """The Algerian calendar date of an instant (naive values are taken as UTC)."""
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=dt.timezone.utc)
    return moment.astimezone(ALGIERS_TZ).date()


def slugify(name: str) -> str:
    """A URL slug from a hotel name: ASCII, lowercase, hyphen-separated.

    Accents are folded (`Hôtel Ain Témouchent` → `hotel-ain-temouchent`). A name
    written only in Arabic folds to nothing, so it falls back to a random slug
    the owner can still recognise in the address bar of their own page.
    """
    folded = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    slug = re.sub(r"[^a-z0-9]+", "-", folded.lower()).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)[:SLUG_MAX_LENGTH].strip("-")
    if len(slug) < SLUG_MIN_LENGTH or slug in RESERVED_SLUGS:
        slug = f"hotel-{secrets.token_hex(3)}"
    return slug


def is_valid_slug(slug: str) -> bool:
    return (
        SLUG_MIN_LENGTH <= len(slug) <= SLUG_MAX_LENGTH
        and SLUG_RE.fullmatch(slug) is not None
        and slug not in RESERVED_SLUGS
    )


def new_reference(prefix: str, length: int = 6) -> str:
    """A short, unambiguous reference such as `F-7K2Q9M`, to read out by phone."""
    body = "".join(secrets.choice(REFERENCE_ALPHABET) for _ in range(length))
    return f"{prefix}-{body}"


def _validate() -> None:
    if not 0 <= HOTEL_SHARE_DZD < SABTOU_RETURN_FEE_DZD:
        raise ValueError("The hotel's share must be smaller than the Sabtou fee")
    #  The smallest courier price is about 300 DZD; the total of one return must
    #  clear the payment gateway's minimum on its own.
    if SABTOU_RETURN_FEE_DZD + 300 < CHARGILY_MIN_AMOUNT_DZD:
        raise ValueError("A courier return would fall under the gateway minimum")
    if not RETENTION_MIN_DAYS <= DEFAULT_RETENTION_DAYS <= RETENTION_MAX_DAYS:
        raise ValueError("Default retention is outside its bounds")
    if REQUEST_OPEN_DAYS <= 0 or QUOTE_TTL_HOURS <= 0:
        raise ValueError("Windows must be positive")


_validate()
