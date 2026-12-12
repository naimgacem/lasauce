"""Sabtou Hotels repositories: hotels, their members, and their registers.

Every register query takes `hotel_id` as a required argument, and callers pass
the value from the membership dependency — never from a request body — so one
hotel's staff can only ever reach their own rows.
"""

from __future__ import annotations

import datetime as dt
import uuid
from collections.abc import Sequence

from sqlalchemy import Select, case, func, or_, select
from sqlalchemy.orm import selectinload

from app.models.hotel import Hotel, HotelMember
from app.models.hotel_item import HotelFoundItem
from app.models.user import User
from app.repositories.base import BaseRepository, like_pattern


class HotelRepository(BaseRepository[Hotel]):
    model = Hotel

    async def get_by_slug(self, slug: str) -> Hotel | None:
        result = await self.session.execute(select(Hotel).where(Hotel.slug == slug))
        return result.scalar_one_or_none()

    async def slug_exists(self, slug: str) -> bool:
        result = await self.session.execute(select(Hotel.id).where(Hotel.slug == slug))
        return result.first() is not None

    async def lock(self, hotel_id: uuid.UUID) -> Hotel | None:
        """The hotel row, locked for the rest of the transaction."""
        result = await self.session.execute(
            select(Hotel).where(Hotel.id == hotel_id).with_for_update()
        )
        return result.scalar_one_or_none()

    def _search(self, query: Select, q: str | None, wilaya: int | None) -> Select:
        if wilaya is not None:
            query = query.where(Hotel.wilaya_code == wilaya)
        if q:
            pattern = like_pattern(q.strip())
            query = query.where(
                or_(
                    func.unaccent(Hotel.name).ilike(func.unaccent(pattern)),
                    func.unaccent(Hotel.city).ilike(func.unaccent(pattern)),
                )
            )
        return query

    async def list_public(
        self, *, q: str | None, wilaya: int | None, limit: int, offset: int
    ) -> tuple[Sequence[Hotel], int]:
        base = self._search(select(Hotel).where(Hotel.status == "verified"), q, wilaya)
        total = await self.session.scalar(select(func.count()).select_from(base.subquery()))
        rows = await self.session.execute(base.order_by(Hotel.name).limit(limit).offset(offset))
        return rows.scalars().all(), int(total or 0)

    async def list_for_admin(
        self,
        *,
        status: str | None,
        wilaya: int | None,
        q: str | None,
        limit: int,
        offset: int,
    ) -> tuple[Sequence[Hotel], int]:
        base = self._search(select(Hotel), q, wilaya)
        if status is not None:
            base = base.where(Hotel.status == status)
        total = await self.session.scalar(select(func.count()).select_from(base.subquery()))
        #  Applications waiting for a decision come first; then newest first.
        waiting_first = case((Hotel.status == "pending", 0), else_=1)
        rows = await self.session.execute(
            base.order_by(waiting_first, Hotel.created_at.desc()).limit(limit).offset(offset)
        )
        return rows.scalars().all(), int(total or 0)

    async def count_by_status(self) -> dict[str, int]:
        rows = await self.session.execute(select(Hotel.status, func.count()).group_by(Hotel.status))
        return {status: int(count) for status, count in rows.all()}


class HotelMemberRepository(BaseRepository[HotelMember]):
    model = HotelMember

    async def get_membership(self, hotel_id: uuid.UUID, user_id: uuid.UUID) -> HotelMember | None:
        result = await self.session.execute(
            select(HotelMember)
            .options(selectinload(HotelMember.hotel))
            .where(HotelMember.hotel_id == hotel_id, HotelMember.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def list_for_user(self, user_id: uuid.UUID) -> Sequence[HotelMember]:
        result = await self.session.execute(
            select(HotelMember)
            .options(selectinload(HotelMember.hotel))
            .where(HotelMember.user_id == user_id)
            .order_by(HotelMember.created_at)
        )
        return result.scalars().all()

    async def list_for_hotel(self, hotel_id: uuid.UUID) -> Sequence[HotelMember]:
        result = await self.session.execute(
            select(HotelMember)
            .options(selectinload(HotelMember.user))
            .where(HotelMember.hotel_id == hotel_id)
            .order_by(HotelMember.role.desc(), HotelMember.created_at)
        )
        return result.scalars().all()

    async def owner_of(self, hotel_id: uuid.UUID) -> User | None:
        result = await self.session.execute(
            select(User)
            .join(HotelMember, HotelMember.user_id == User.id)
            .where(HotelMember.hotel_id == hotel_id, HotelMember.role == "owner")
        )
        return result.scalar_one_or_none()

    async def owned_pending(self, user_id: uuid.UUID) -> Hotel | None:
        """A hotel this user applied for that is still waiting for verification."""
        result = await self.session.execute(
            select(Hotel)
            .join(HotelMember, HotelMember.hotel_id == Hotel.id)
            .where(
                HotelMember.user_id == user_id,
                HotelMember.role == "owner",
                Hotel.status == "pending",
            )
        )
        return result.scalars().first()

    async def count_for_hotels(self, hotel_ids: Sequence[uuid.UUID]) -> dict[uuid.UUID, int]:
        if not hotel_ids:
            return {}
        rows = await self.session.execute(
            select(HotelMember.hotel_id, func.count())
            .where(HotelMember.hotel_id.in_(hotel_ids))
            .group_by(HotelMember.hotel_id)
        )
        return {hotel_id: int(count) for hotel_id, count in rows.all()}

    async def owners_for_hotels(self, hotel_ids: Sequence[uuid.UUID]) -> dict[uuid.UUID, User]:
        if not hotel_ids:
            return {}
        rows = await self.session.execute(
            select(HotelMember.hotel_id, User)
            .join(User, User.id == HotelMember.user_id)
            .where(HotelMember.hotel_id.in_(hotel_ids), HotelMember.role == "owner")
        )
        return {hotel_id: user for hotel_id, user in rows.all()}


class HotelFoundItemRepository(BaseRepository[HotelFoundItem]):
    model = HotelFoundItem

    def _loaded(self) -> Select:
        return select(HotelFoundItem).options(
            selectinload(HotelFoundItem.images), selectinload(HotelFoundItem.category)
        )

    async def get_for_hotel(self, hotel_id: uuid.UUID, item_id: uuid.UUID) -> HotelFoundItem | None:
        result = await self.session.execute(
            self._loaded().where(HotelFoundItem.id == item_id, HotelFoundItem.hotel_id == hotel_id)
        )
        return result.scalar_one_or_none()

    async def reference_exists(self, reference: str) -> bool:
        result = await self.session.execute(
            select(HotelFoundItem.id).where(HotelFoundItem.reference == reference)
        )
        return result.first() is not None

    async def list_for_hotel(
        self,
        hotel_id: uuid.UUID,
        *,
        status: str | None,
        area: str | None,
        category_id: uuid.UUID | None,
        q: str | None,
        due_before: dt.date | None,
        limit: int,
        offset: int,
    ) -> tuple[Sequence[HotelFoundItem], int]:
        conditions = [HotelFoundItem.hotel_id == hotel_id]
        if status is not None:
            conditions.append(HotelFoundItem.status == status)
        if area is not None:
            conditions.append(HotelFoundItem.found_area == area)
        if category_id is not None:
            conditions.append(HotelFoundItem.category_id == category_id)
        if due_before is not None:
            conditions.append(HotelFoundItem.status == "stored")
            conditions.append(HotelFoundItem.retention_until <= due_before)
        if q:
            pattern = like_pattern(q.strip())
            conditions.append(
                or_(
                    HotelFoundItem.reference.ilike(pattern),
                    HotelFoundItem.title.ilike(pattern),
                    HotelFoundItem.description.ilike(pattern),
                    HotelFoundItem.brand.ilike(pattern),
                    HotelFoundItem.room_number.ilike(pattern),
                )
            )
        total = await self.session.scalar(
            select(func.count()).select_from(HotelFoundItem).where(*conditions)
        )
        rows = await self.session.execute(
            self._loaded()
            .where(*conditions)
            .order_by(HotelFoundItem.found_at.desc(), HotelFoundItem.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return rows.scalars().all(), int(total or 0)

    async def counts_by_status(self, hotel_id: uuid.UUID) -> dict[str, int]:
        rows = await self.session.execute(
            select(HotelFoundItem.status, func.count())
            .where(HotelFoundItem.hotel_id == hotel_id)
            .group_by(HotelFoundItem.status)
        )
        return {status: int(count) for status, count in rows.all()}

    async def count_due(self, hotel_id: uuid.UUID, *, on_or_before: dt.date) -> int:
        result = await self.session.scalar(
            select(func.count())
            .select_from(HotelFoundItem)
            .where(
                HotelFoundItem.hotel_id == hotel_id,
                HotelFoundItem.status == "stored",
                HotelFoundItem.retention_until <= on_or_before,
            )
        )
        return int(result or 0)

    async def count_for_hotels(self, hotel_ids: Sequence[uuid.UUID]) -> dict[uuid.UUID, int]:
        if not hotel_ids:
            return {}
        rows = await self.session.execute(
            select(HotelFoundItem.hotel_id, func.count())
            .where(HotelFoundItem.hotel_id.in_(hotel_ids))
            .group_by(HotelFoundItem.hotel_id)
        )
        return {hotel_id: int(count) for hotel_id, count in rows.all()}
