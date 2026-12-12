"""ORM models package.

Models are imported here so that Alembic's autogenerate (which targets
`app.db.base.Base.metadata`) and the test fixtures discover every table.
"""

from app.models.admin_action import AdminAction, AdminActionType, AdminTargetType
from app.models.category import Category
from app.models.claim import Claim, ClaimStatus
from app.models.credit import (
    CreditLedger,
    LedgerReason,
    MatchUnlock,
    UnlockSource,
)
from app.models.hotel import Hotel, HotelMember
from app.models.hotel_item import HotelFoundItem, HotelFoundItemImage
from app.models.hotel_request import (
    HotelMatchCandidate,
    HotelRequest,
    HotelRequestEvent,
    HotelRequestImage,
)
from app.models.hotel_return import HotelPayout, HotelReturn, HotelShipment, PaymentRefund
from app.models.item import (
    Item,
    ItemClosedReason,
    ItemStatus,
    ItemType,
    ProcessingStatus,
)
from app.models.item_image import ItemImage
from app.models.match import Match, MatchFeedback, MatchStatus
from app.models.notification import Notification, NotificationType
from app.models.payment import Payment, PaymentPurpose, PaymentStatus
from app.models.refresh_token import RefreshToken
from app.models.user import User, UserRole, UserStatus

__all__ = [
    "AdminAction",
    "AdminActionType",
    "AdminTargetType",
    "User",
    "UserRole",
    "UserStatus",
    "RefreshToken",
    "Category",
    "Item",
    "ItemType",
    "ItemStatus",
    "ItemClosedReason",
    "ProcessingStatus",
    "ItemImage",
    "Notification",
    "NotificationType",
    "Claim",
    "ClaimStatus",
    "Match",
    "MatchStatus",
    "MatchFeedback",
    "Payment",
    "PaymentPurpose",
    "PaymentStatus",
    "Hotel",
    "HotelMember",
    "HotelFoundItem",
    "HotelFoundItemImage",
    "HotelRequest",
    "HotelRequestImage",
    "HotelRequestEvent",
    "HotelMatchCandidate",
    "HotelReturn",
    "HotelShipment",
    "HotelPayout",
    "PaymentRefund",
    "CreditLedger",
    "LedgerReason",
    "MatchUnlock",
    "UnlockSource",
]
