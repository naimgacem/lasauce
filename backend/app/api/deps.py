"""Shared FastAPI dependencies (dependency-injection wiring).

Endpoints depend on these rather than importing infrastructure directly, which
keeps routers thin and makes the dependencies easy to override in tests.
"""

from __future__ import annotations

import uuid

import jwt
from fastapi import Depends, Request
from fastapi.security import OAuth2PasswordBearer
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.exceptions import AuthenticationError, NotFoundError, PermissionDeniedError
from app.core.security import TOKEN_TYPE_ACCESS, decode_token
from app.db.session import get_db
from app.models.user import User, UserRole
from app.repositories.hotel import HotelMemberRepository
from app.repositories.user import UserRepository
from app.services.hotels.hotel_service import HotelMembership
from app.services.queue import JobQueue

__all__ = [
    "get_db",
    "get_redis",
    "get_queue",
    "get_settings",
    "Settings",
    "get_current_user",
    "get_current_active_user",
    "get_current_verified_user",
    "require_admin",
    "get_hotel_membership",
    "require_hotel_owner",
    "require_operational_hotel",
    "require_operational_owner",
    "HotelMembership",
]

_settings = get_settings()
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{_settings.API_V1_PREFIX}/auth/login",
    auto_error=True,
)


async def get_redis(request: Request) -> Redis:
    """Return the shared Redis client created during application startup."""
    redis: Redis | None = getattr(request.app.state, "redis", None)
    if redis is None:  # pragma: no cover - defensive
        raise RuntimeError("Redis connection is not initialised")
    return redis


async def get_queue(request: Request) -> JobQueue:
    """Background job queue.

    Deliberately tolerant where `get_redis` is strict: a request that merely
    wants to schedule an embedding must still succeed when the queue is down.
    """
    return JobQueue(getattr(request.app.state, "redis", None))


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    """Resolve the authenticated user from a bearer access token."""
    try:
        payload = decode_token(token)
    except jwt.PyJWTError as exc:
        raise AuthenticationError("Invalid or expired token") from exc

    if payload.get("type") != TOKEN_TYPE_ACCESS:
        raise AuthenticationError("Invalid token type")

    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError) as exc:
        raise AuthenticationError("Invalid token subject") from exc

    user = await UserRepository(db).get(user_id)
    if user is None:
        raise AuthenticationError("User not found")
    return user


async def get_current_active_user(
    user: User = Depends(get_current_user),
) -> User:
    if not user.is_active:
        raise AuthenticationError("Account is disabled")
    return user


async def get_current_verified_user(
    user: User = Depends(get_current_active_user),
) -> User:
    """Require a verified email — but only when REQUIRE_EMAIL_VERIFICATION is enabled.

    In the MVP default (flag off) this is a pass-through, so demos work without an
    email round-trip. Production flips the flag to gate verified-only actions.
    """
    if _settings.is_email_verification_required and not user.is_verified:
        raise PermissionDeniedError("Email verification required")
    return user


async def require_admin(
    user: User = Depends(get_current_active_user),
) -> User:
    if user.role != UserRole.admin:
        raise PermissionDeniedError("Administrator privileges required")
    return user


# --- Sabtou Hotels ------------------------------------------------------------------


async def get_hotel_membership(
    hotel_id: uuid.UUID,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
) -> HotelMembership:
    """The signed-in user's membership of the hotel in the path.

    A non-member gets 404, not 403: whether a hotel exists behind an id is
    itself information a stranger should not get. Every staff route takes the
    hotel from here, never from the request body.
    """
    member = await HotelMemberRepository(db).get_membership(hotel_id, user.id)
    if member is None:
        raise NotFoundError("Hotel not found")
    return HotelMembership(hotel=member.hotel, member=member, user=user)


async def require_hotel_owner(
    membership: HotelMembership = Depends(get_hotel_membership),
) -> HotelMembership:
    if not membership.is_owner:
        raise PermissionDeniedError("Only the hotel's owner can do this")
    return membership


async def require_operational_hotel(
    membership: HotelMembership = Depends(get_hotel_membership),
) -> HotelMembership:
    """A suspended hotel keeps read access to its data but cannot change it."""
    if membership.hotel.status == "suspended":
        raise PermissionDeniedError(
            "This hotel is suspended", details={"reason": "hotel_suspended"}
        )
    return membership


async def require_operational_owner(
    membership: HotelMembership = Depends(require_hotel_owner),
) -> HotelMembership:
    if membership.hotel.status == "suspended":
        raise PermissionDeniedError(
            "This hotel is suspended", details={"reason": "hotel_suspended"}
        )
    return membership
