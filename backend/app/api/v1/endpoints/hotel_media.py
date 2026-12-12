"""Private media for Sabtou Hotels: photos reachable only through signed links.

`GET /api/v1/hotel-media/{key}?exp=…&sig=…` serves a file under
`private/hotels/` when the link was signed by this server and has not expired.
Links are minted by the services that already checked who may see the photo
(the hotel's staff; later, the guest for their own request).
"""

from __future__ import annotations

import time

from fastapi import APIRouter, Query, Response

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.signed_media import HOTEL_PREFIX, normalise_key, verify
from app.storage import get_storage

router = APIRouter(tags=["hotels"])

CONTENT_TYPES = {
    "webp": "image/webp",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "png": "image/png",
}


@router.get(
    "/hotel-media/{key:path}", summary="Serve a private hotel photo", include_in_schema=False
)
async def serve_hotel_media(
    key: str,
    exp: int = Query(...),
    sig: str = Query(..., max_length=128),
) -> Response:
    normalised = normalise_key(key)
    if normalised != key or not normalised.startswith(HOTEL_PREFIX):
        raise NotFoundError("Media not found")
    if not verify(key, exp, sig):
        raise PermissionDeniedError("This link has expired")
    content_type = CONTENT_TYPES.get(key.rsplit(".", 1)[-1].lower())
    if content_type is None:
        raise NotFoundError("Media not found")
    try:
        data = await get_storage().open(key)
    except (FileNotFoundError, ValueError) as exc:
        raise NotFoundError("Media not found") from exc
    remaining = max(0, int(exp - time.time()))
    return Response(
        content=data,
        media_type=content_type,
        headers={
            "Cache-Control": f"private, max-age={remaining}",
            "X-Robots-Tag": "noindex",
            "Referrer-Policy": "no-referrer",
        },
    )
