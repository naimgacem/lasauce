"""Admin console — verifying, suspending and reinstating hotels.

Every decision is audited in the same transaction as the change, and the
hotel's owner is told what happened and, for a suspension, why.
"""

from __future__ import annotations

import datetime as dt
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.core.hotels import HotelStatus
from app.models.admin_action import AdminActionType, AdminTargetType
from app.models.hotel import Hotel
from app.models.notification import NotificationType
from app.models.user import User
from app.repositories.admin import AdminActionRepository
from app.repositories.hotel import (
    HotelFoundItemRepository,
    HotelMemberRepository,
    HotelRepository,
)
from app.schemas.admin_hotel import AdminHotelDetail, AdminHotelMember, AdminHotelRead
from app.schemas.pagination import Page
from app.services.admin.serializers import user_ref
from app.services.admin.users import _require_reason
from app.services.notification_service import NotificationService


class AdminHotelService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.hotels = HotelRepository(session)
        self.members = HotelMemberRepository(session)
        self.items = HotelFoundItemRepository(session)
        self.audit = AdminActionRepository(session)
        self.notifications = NotificationService(session)

    # --- Queries --------------------------------------------------------------------

    async def list(
        self,
        *,
        status: HotelStatus | None,
        wilaya: int | None,
        q: str | None,
        page: int,
        page_size: int,
    ) -> Page[AdminHotelRead]:
        rows, total = await self.hotels.list_for_admin(
            status=status.value if status else None,
            wilaya=wilaya,
            q=q,
            limit=page_size,
            offset=(page - 1) * page_size,
        )
        ids = [h.id for h in rows]
        owners = await self.members.owners_for_hotels(ids)
        members = await self.members.count_for_hotels(ids)
        items = await self.items.count_for_hotels(ids)
        return Page.build(
            [
                self._row(h, owners.get(h.id), members.get(h.id, 0), items.get(h.id, 0))
                for h in rows
            ],
            total=total,
            page=page,
            page_size=page_size,
        )

    @staticmethod
    def _row(hotel: Hotel, owner: User | None, members: int, items: int) -> AdminHotelRead:
        return AdminHotelRead(
            id=hotel.id,
            name=hotel.name,
            slug=hotel.slug,
            status=hotel.status,
            wilaya_code=hotel.wilaya_code,
            city=hotel.city,
            stars=hotel.stars,
            owner=user_ref(owner) if owner else None,
            members_count=members,
            items_count=items,
            created_at=hotel.created_at,
            verified_at=hotel.verified_at,
        )

    async def get(self, hotel_id: uuid.UUID) -> AdminHotelDetail:
        hotel = await self._get_or_404(hotel_id)
        members = await self.members.list_for_hotel(hotel.id)
        owner = next((m.user for m in members if m.role == "owner"), None)
        by_status = await self.items.counts_by_status(hotel.id)
        verified_by = await self.session.get(User, hotel.verified_by) if hotel.verified_by else None
        row = self._row(hotel, owner, len(members), sum(by_status.values()))
        return AdminHotelDetail(
            **row.model_dump(),
            address=hotel.address,
            phone=hotel.phone,
            email=hotel.email,
            legal_name=hotel.legal_name,
            registration_number=hotel.registration_number,
            retention_days=hotel.retention_days,
            courier_enabled=hotel.courier_enabled,
            payout_method=hotel.payout_method,
            payout_account=hotel.payout_account,
            verified_by=user_ref(verified_by) if verified_by else None,
            suspended_at=hotel.suspended_at,
            suspension_reason=hotel.suspension_reason,
            members=[
                AdminHotelMember(user=user_ref(m.user), role=m.role, joined_at=m.created_at)
                for m in members
            ],
            items_by_status=by_status,
        )

    # --- Decisions --------------------------------------------------------------------

    async def verify(
        self, admin: User, hotel_id: uuid.UUID, reason: str | None
    ) -> AdminHotelDetail:
        hotel = await self._lock_or_404(hotel_id)
        if hotel.status != HotelStatus.pending.value:
            raise ConflictError(f"This hotel is {hotel.status}, not waiting for verification")
        hotel.status = HotelStatus.verified.value
        hotel.verified_at = dt.datetime.now(dt.timezone.utc)
        hotel.verified_by = admin.id
        self._record(admin, AdminActionType.verify_hotel, hotel, reason=reason, before="pending")
        await self._notify_owner(
            hotel,
            title=f"{hotel.name} is verified",
            body=(
                "Your hotel's page is now public on Sabtou Hotels. Print the QR poster "
                "and place it at reception so guests can reach you."
            ),
        )
        await self.session.commit()
        return await self.get(hotel.id)

    async def suspend(
        self, admin: User, hotel_id: uuid.UUID, reason: str | None
    ) -> AdminHotelDetail:
        cleaned = _require_reason(reason, "suspend a hotel")
        hotel = await self._lock_or_404(hotel_id)
        if hotel.status != HotelStatus.verified.value:
            raise ConflictError(
                f"Only a verified hotel can be suspended (this one is {hotel.status})"
            )
        hotel.status = HotelStatus.suspended.value
        hotel.suspended_at = dt.datetime.now(dt.timezone.utc)
        hotel.suspension_reason = cleaned
        self._record(admin, AdminActionType.suspend_hotel, hotel, reason=cleaned, before="verified")
        await self._notify_owner(
            hotel,
            title=f"{hotel.name} is suspended",
            body=f"Your hotel's page is hidden and new requests are refused. Reason: {cleaned}",
        )
        await self.session.commit()
        return await self.get(hotel.id)

    async def reinstate(
        self, admin: User, hotel_id: uuid.UUID, reason: str | None
    ) -> AdminHotelDetail:
        hotel = await self._lock_or_404(hotel_id)
        if hotel.status != HotelStatus.suspended.value:
            raise ConflictError(
                f"Only a suspended hotel can be reinstated (this one is {hotel.status})"
            )
        hotel.status = HotelStatus.verified.value
        hotel.suspended_at = None
        hotel.suspension_reason = None
        self._record(
            admin, AdminActionType.reinstate_hotel, hotel, reason=reason, before="suspended"
        )
        await self._notify_owner(
            hotel,
            title=f"{hotel.name} is active again",
            body="Your hotel's page is public again and guests can send requests.",
        )
        await self.session.commit()
        return await self.get(hotel.id)

    # --- Helpers ------------------------------------------------------------------------

    async def _get_or_404(self, hotel_id: uuid.UUID) -> Hotel:
        hotel = await self.hotels.get(hotel_id)
        if hotel is None:
            raise NotFoundError("Hotel not found")
        return hotel

    async def _lock_or_404(self, hotel_id: uuid.UUID) -> Hotel:
        hotel = await self.hotels.lock(hotel_id)
        if hotel is None:
            raise NotFoundError("Hotel not found")
        return hotel

    def _record(
        self,
        admin: User,
        action: AdminActionType,
        hotel: Hotel,
        *,
        reason: str | None,
        before: str,
    ) -> None:
        self.audit.record(
            admin=admin,
            action=action,
            target_type=AdminTargetType.hotel,
            target_id=hotel.id,
            target_label=f"{hotel.name} ({hotel.city})",
            reason=reason.strip() if reason else None,
            details={"status": {"from": before, "to": hotel.status}},
        )

    async def _notify_owner(self, hotel: Hotel, *, title: str, body: str) -> None:
        owner = await self.members.owner_of(hotel.id)
        if owner is None:
            return
        await self.notifications.create(
            user_id=owner.id,
            type_=NotificationType.hotel_account,
            title=title,
            body=body,
            hotel_id=hotel.id,
            commit=False,
        )
