"""Hotels and their teams: applying, the public directory, settings, members."""

from __future__ import annotations

import dataclasses
import datetime as dt
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
)
from app.core.hotels import (
    DEFAULT_RETENTION_DAYS,
    MemberRole,
    is_valid_slug,
    slugify,
    today_algiers,
)
from app.core.logging import get_logger
from app.models.hotel import Hotel, HotelMember
from app.models.notification import NotificationType
from app.models.user import User
from app.repositories.hotel import (
    HotelFoundItemRepository,
    HotelMemberRepository,
    HotelRepository,
)
from app.repositories.user import UserRepository
from app.schemas.hotel import (
    HotelApply,
    HotelListResponse,
    HotelOverviewRead,
    HotelPublicRead,
    HotelRead,
    HotelUpdate,
    MemberRead,
    MembershipRead,
)
from app.services.notification_service import NotificationService

logger = get_logger(__name__)

#: "Due soon" on the overview: stored items whose deadline is within a week.
DUE_SOON_DAYS = 7


@dataclasses.dataclass(frozen=True)
class HotelMembership:
    """The signed-in user's place in one hotel, resolved by the API dependency."""

    hotel: Hotel
    member: HotelMember
    user: User

    @property
    def is_owner(self) -> bool:
        return self.member.role == MemberRole.owner.value


def hotel_read(hotel: Hotel, *, owner_view: bool) -> HotelRead:
    return HotelRead(
        id=hotel.id,
        slug=hotel.slug,
        name=hotel.name,
        status=hotel.status,
        wilaya_code=hotel.wilaya_code,
        city=hotel.city,
        address=hotel.address,
        phone=hotel.phone,
        email=hotel.email,
        stars=hotel.stars,
        legal_name=hotel.legal_name,
        registration_number=hotel.registration_number,
        retention_days=hotel.retention_days,
        courier_enabled=hotel.courier_enabled,
        #  Where the hotel's money goes is the owner's business only.
        payout_method=hotel.payout_method if owner_view else None,
        payout_account=hotel.payout_account if owner_view else None,
        verified_at=hotel.verified_at,
        suspended_at=hotel.suspended_at,
        suspension_reason=hotel.suspension_reason,
        created_at=hotel.created_at,
    )


def hotel_public(hotel: Hotel) -> HotelPublicRead:
    return HotelPublicRead(
        slug=hotel.slug,
        name=hotel.name,
        city=hotel.city,
        wilaya_code=hotel.wilaya_code,
        address=hotel.address,
        phone=hotel.phone,
        stars=hotel.stars,
        retention_days=hotel.retention_days,
        courier_available=hotel.courier_enabled,
    )


def member_read(member: HotelMember) -> MemberRead:
    return MemberRead(
        user_id=member.user_id,
        full_name=member.user.full_name,
        email=member.user.email,
        role=member.role,
        joined_at=member.created_at,
    )


class HotelService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.hotels = HotelRepository(session)
        self.members = HotelMemberRepository(session)
        self.items = HotelFoundItemRepository(session)
        self.users = UserRepository(session)
        self.notifications = NotificationService(session)

    # --- Public -----------------------------------------------------------------

    async def public_list(
        self, *, q: str | None, wilaya: int | None, page: int, page_size: int
    ) -> HotelListResponse:
        rows, total = await self.hotels.list_public(
            q=q, wilaya=wilaya, limit=page_size, offset=(page - 1) * page_size
        )
        return HotelListResponse(
            items=[hotel_public(h) for h in rows],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=(total + page_size - 1) // page_size,
        )

    async def public_get(self, slug: str) -> HotelPublicRead:
        hotel = await self.hotels.get_by_slug(slug)
        if hotel is None or not hotel.is_verified:
            raise NotFoundError("Hotel not found")
        return hotel_public(hotel)

    # --- Applying ---------------------------------------------------------------

    async def _unique_slug(self, name: str, city: str) -> str:
        base = slugify(name)
        candidates = [base]
        city_slug = slugify(city)
        if not base.startswith("hotel-") or city_slug != base:
            candidates.append(f"{base}-{city_slug}"[:64].strip("-"))
        candidates += [f"{base}-{n}" for n in range(2, 50)]
        for candidate in candidates:
            if is_valid_slug(candidate) and not await self.hotels.slug_exists(candidate):
                return candidate
        return slugify("")  # random `hotel-xxxxxx`

    async def apply(self, user: User, data: HotelApply) -> MembershipRead:
        if await self.members.owned_pending(user.id) is not None:
            raise ConflictError(
                "You already have a hotel waiting for verification",
                details={"reason": "pending_application"},
            )
        hotel = Hotel(
            name=data.name.strip(),
            slug=await self._unique_slug(data.name, data.city),
            status="pending",
            wilaya_code=data.wilaya_code,
            city=data.city.strip(),
            address=data.address.strip(),
            phone=data.phone.strip(),
            email=data.email,
            stars=data.stars,
            legal_name=data.legal_name,
            registration_number=data.registration_number,
            retention_days=DEFAULT_RETENTION_DAYS,
            created_by=user.id,
        )
        self.session.add(hotel)
        await self.session.flush()
        member = HotelMember(hotel_id=hotel.id, user_id=user.id, role=MemberRole.owner.value)
        self.session.add(member)
        await self.session.commit()
        await self.session.refresh(hotel)
        logger.info("hotel_applied", extra={"hotel_id": str(hotel.id), "user_id": str(user.id)})
        return MembershipRead(role=MemberRole.owner, hotel=hotel_read(hotel, owner_view=True))

    # --- The signed-in user's hotels --------------------------------------------

    async def list_mine(self, user: User) -> list[MembershipRead]:
        rows = await self.members.list_for_user(user.id)
        return [
            MembershipRead(
                role=m.role, hotel=hotel_read(m.hotel, owner_view=m.role == MemberRole.owner.value)
            )
            for m in rows
        ]

    def read(self, membership: HotelMembership) -> HotelRead:
        return hotel_read(membership.hotel, owner_view=membership.is_owner)

    async def update(self, membership: HotelMembership, data: HotelUpdate) -> HotelRead:
        changes = data.model_dump(exclude_unset=True)
        hotel = membership.hotel
        for field, value in changes.items():
            if field in {"name", "city", "address", "phone"} and value is not None:
                value = value.strip()
            if (
                field in {"name", "city", "address", "phone", "retention_days", "courier_enabled"}
                and value is None
            ):
                continue  # required columns: absent means "unchanged"
            if hasattr(value, "value"):
                value = value.value
            setattr(hotel, field, value)
        await self.session.commit()
        await self.session.refresh(hotel)
        return hotel_read(hotel, owner_view=True)

    async def overview(self, membership: HotelMembership) -> HotelOverviewRead:
        hotel_id = membership.hotel.id
        counts = await self.items.counts_by_status(hotel_id)
        today = today_algiers()
        due_soon = await self.items.count_due(
            hotel_id, on_or_before=today + dt.timedelta(days=DUE_SOON_DAYS)
        )
        overdue = await self.items.count_due(hotel_id, on_or_before=today - dt.timedelta(days=1))
        members = await self.members.list_for_hotel(hotel_id)
        return HotelOverviewRead(
            items_stored=counts.get("stored", 0),
            items_reserved=counts.get("reserved", 0),
            items_returned=counts.get("returned", 0),
            items_disposed=counts.get("disposed", 0),
            items_due_soon=due_soon,
            items_overdue=overdue,
            members=len(members),
            requests_open=await self._count_open_requests(hotel_id),
            returns_active=await self._count_active_returns(hotel_id),
        )

    async def _count_open_requests(self, hotel_id: uuid.UUID) -> int:
        from app.models.hotel_request import HotelRequest

        return int(
            await self.session.scalar(
                select(func.count()).where(
                    HotelRequest.hotel_id == hotel_id,
                    HotelRequest.status.in_(("open", "waiting")),
                )
            )
            or 0
        )

    async def _count_active_returns(self, hotel_id: uuid.UUID) -> int:
        from app.models.hotel_return import HotelReturn

        return int(
            await self.session.scalar(
                select(func.count()).where(
                    HotelReturn.hotel_id == hotel_id,
                    HotelReturn.status.in_(("awaiting_pickup", "preparing", "in_transit")),
                )
            )
            or 0
        )

    # --- Team ---------------------------------------------------------------------

    async def list_members(self, membership: HotelMembership) -> list[MemberRead]:
        rows = await self.members.list_for_hotel(membership.hotel.id)
        return [member_read(m) for m in rows]

    async def add_member(self, membership: HotelMembership, email: str) -> MemberRead:
        user = await self.users.get_by_email(email.strip().lower())
        if user is None or not user.is_active:
            raise NotFoundError(
                "No active Sabtou account uses this email",
                details={"reason": "no_account"},
            )
        if await self.members.get_membership(membership.hotel.id, user.id) is not None:
            raise ConflictError(
                "This person is already on the team", details={"reason": "already_member"}
            )
        member = HotelMember(
            hotel_id=membership.hotel.id,
            user_id=user.id,
            role=MemberRole.staff.value,
            added_by=membership.user.id,
        )
        self.session.add(member)
        await self.notifications.create(
            user_id=user.id,
            type_=NotificationType.hotel_account,
            title=f"You joined {membership.hotel.name}",
            body=(
                f"{membership.user.full_name} added you to the team of "
                f"{membership.hotel.name} on Sabtou Hotels."
            ),
            hotel_id=membership.hotel.id,
            commit=False,
        )
        await self.session.commit()
        await self.session.refresh(member, attribute_names=["user"])
        return member_read(member)

    async def remove_member(self, membership: HotelMembership, user_id: uuid.UUID) -> None:
        target = await self.members.get_membership(membership.hotel.id, user_id)
        if target is None:
            raise NotFoundError("Team member not found")
        if target.role == MemberRole.owner.value:
            raise ConflictError(
                "The owner cannot be removed from the team", details={"reason": "owner"}
            )
        if not membership.is_owner and user_id != membership.user.id:
            raise PermissionDeniedError("Only the owner can remove other team members")
        await self.session.delete(target)
        await self.session.commit()
