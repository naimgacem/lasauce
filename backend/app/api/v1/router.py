"""Aggregates all versioned (`/api/v1`) routers."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    admin_hotels,
    auth,
    billing,
    categories,
    claims,
    hotel_media,
    hotel_requests,
    hotel_staff,
    hotels_public,
    images,
    items,
    matches,
    notifications,
)

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(billing.router, prefix="/billing", tags=["billing"])
api_router.include_router(categories.router, prefix="/categories", tags=["categories"])
api_router.include_router(items.router, prefix="/items", tags=["items"])
# Nested under /items/{id}/... — kept in their own modules so the item router
# stays about the item resource itself.
api_router.include_router(images.router, prefix="/items", tags=["images"])
api_router.include_router(claims.item_claims_router, prefix="/items", tags=["claims"])
api_router.include_router(claims.claims_router, prefix="/claims", tags=["claims"])
api_router.include_router(matches.item_matches_router, prefix="/items", tags=["matches"])
api_router.include_router(matches.matches_router, prefix="/matches", tags=["matches"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])

# --- Sabtou Hotels ---
api_router.include_router(hotels_public.router, prefix="/hotels", tags=["hotels"])
api_router.include_router(hotel_staff.router, prefix="/staff/hotels", tags=["hotels"])
api_router.include_router(hotel_media.router, tags=["hotels"])
api_router.include_router(admin_hotels.router, prefix="/admin", tags=["admin"])
api_router.include_router(hotel_requests.public_router, prefix="/hotels", tags=["hotels"])
api_router.include_router(hotel_requests.guest_router, prefix="/guest", tags=["hotels"])
api_router.include_router(hotel_requests.staff_router, prefix="/staff/hotels", tags=["hotels"])
api_router.include_router(hotel_requests.admin_router, prefix="/admin", tags=["admin"])
