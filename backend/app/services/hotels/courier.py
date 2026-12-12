"""The simulated courier: indicative prices by distance zone, and fake tracking.

Until Sabtou signs with a courier (ZR Express, Yalidine...), prices follow the
public rates those companies advertise: a stop desk costs 300-450 DZD and home
delivery 400-750 DZD depending on how far the parcel travels. The zone is 0 for
the hotel's own wilaya, 1 for its region, 2 for another northern region and 3
when the south is involved.
"""

from __future__ import annotations

import secrets

from app.core.hotels import REFERENCE_ALPHABET

PROVIDER = "simulated"

_SOUTH = {1, 3, 7, 8, 11, 30, 32, 33, 37, 39, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58}
_WEST = {2, 13, 14, 20, 22, 27, 29, 31, 38, 45, 46, 48}
_CENTER = {6, 9, 10, 15, 16, 17, 26, 28, 35, 42, 44}
_EAST = {4, 5, 12, 18, 19, 21, 23, 24, 25, 34, 36, 40, 41, 43}

PRICES = {
    "stopdesk": (300, 350, 400, 450),
    "home": (400, 500, 600, 750),
}

#: The steps a parcel goes through after the hotel hands it over.
TRACKING_STEPS = ("handed_over", "in_transit", "out_for_delivery", "delivered")


def region(wilaya: int) -> str:
    for name, members in (("south", _SOUTH), ("west", _WEST), ("center", _CENTER)):
        if wilaya in members:
            return name
    return "east"


def zone(origin: int, destination: int) -> int:
    if origin == destination:
        return 0
    a, b = region(origin), region(destination)
    if "south" in (a, b):
        return 3
    return 1 if a == b else 2


def price(delivery_mode: str, origin: int, destination: int) -> int:
    return PRICES[delivery_mode][zone(origin, destination)]


def tracking_number() -> str:
    return "SIM-" + "".join(secrets.choice(REFERENCE_ALPHABET) for _ in range(10))


assert len(_SOUTH | _WEST | _CENTER | _EAST) == 58, "every wilaya has one region"
