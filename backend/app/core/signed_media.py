"""Signed, short-lived links to private media (Sabtou Hotels).

Public item photos are served by `/media/{key}` to anyone. A hotel's register
is not public, so its photos live under `private/` — a prefix `/media` refuses —
and are served by `/api/v1/hotel-media/{key}?exp=…&sig=…` only when the link
was signed by this server and has not expired.

The signature is an HMAC over the key and the expiry, with a key derived from
the JWT secret but separate from it (a leaked media link can never help forge a
session). Expiries are rounded up to ten-minute buckets so that the same photo
keeps the same URL across refetches and the browser cache still works.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import posixpath
import time
from urllib.parse import quote

from app.core.config import get_settings

settings = get_settings()

PRIVATE_PREFIX = "private/"
HOTEL_PREFIX = "private/hotels/"
_BUCKET_SECONDS = 600


def _signing_key() -> bytes:
    return hmac.new(
        settings.JWT_SECRET_KEY.encode("utf-8"), b"sabtou/private-media/v1", hashlib.sha256
    ).digest()


def normalise_key(key: str) -> str:
    """The key as storage will resolve it: forward slashes, no `..`, no leading `/`."""
    return posixpath.normpath(key.replace("\\", "/")).lstrip("/")


def is_private_key(key: str) -> bool:
    normalised = normalise_key(key)
    return normalised == PRIVATE_PREFIX.rstrip("/") or normalised.startswith(PRIVATE_PREFIX)


def _sign(key: str, exp: int) -> str:
    digest = hmac.new(_signing_key(), f"{key}\n{exp}".encode(), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


def expiry(now: float | None = None) -> int:
    current = int(now if now is not None else time.time())
    bucket_end = (current // _BUCKET_SECONDS + 1) * _BUCKET_SECONDS
    return bucket_end + settings.PRIVATE_MEDIA_TTL_SECONDS


def signed_url(key: str, *, now: float | None = None) -> str:
    """A relative URL (served through the `/api/v1` proxy) valid for ~15 minutes."""
    exp = expiry(now)
    return (
        f"{settings.API_V1_PREFIX}/hotel-media/{quote(key, safe='/')}"
        f"?exp={exp}&sig={_sign(key, exp)}"
    )


def verify(key: str, exp: int, sig: str, *, now: float | None = None) -> bool:
    current = now if now is not None else time.time()
    if exp <= current:
        return False
    return hmac.compare_digest(_sign(key, exp), sig)
