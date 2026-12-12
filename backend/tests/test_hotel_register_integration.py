"""A hotel's private register: logging, photos, isolation, retention, disposal.

Requires a real Postgres — see `conftest.py` for `TEST_DATABASE_URL`.
"""

from __future__ import annotations

import datetime as dt
import io

import pytest
import pytest_asyncio
from httpx import AsyncClient
from PIL import Image
from sqlalchemy import update

from app.api.deps import get_queue
from app.core.config import get_settings
from app.core.hotels import local_date
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.category import Category
from app.models.hotel import Hotel, HotelMember
from app.models.hotel_item import HotelFoundItem
from app.models.user import User
from app.services.queue import JobQueue
from app.storage import get_storage
from tests.conftest import requires_db

pytestmark = requires_db


class FakeRedis:
    def __init__(self) -> None:
        self.jobs: list[tuple[str, tuple]] = []

    async def enqueue_job(self, name: str, *args) -> None:
        self.jobs.append((name, args))


@pytest.fixture
def media_root(tmp_path, monkeypatch):
    """Photos go to a temporary folder, never to the machine's media root."""
    monkeypatch.setattr(get_settings(), "MEDIA_ROOT", str(tmp_path))
    get_storage.cache_clear()
    yield tmp_path
    get_storage.cache_clear()


@pytest.fixture
def queue():
    redis = FakeRedis()
    app.dependency_overrides[get_queue] = lambda: JobQueue(redis)
    yield redis
    app.dependency_overrides.pop(get_queue, None)


@pytest_asyncio.fixture
async def world(session_factory):
    """Two verified hotels with one owner each, plus a staff member of the first."""
    async with session_factory() as session:
        people = {
            key: User(
                email=f"{key}@example.com",
                password_hash=hash_password("pw12345678"),
                full_name=key.title(),
            )
            for key in ("owner", "staff", "rival")
        }
        phones = Category(name="Phones", slug="phones")
        docs = Category(name="Documents & cards", slug="documents-cards")
        session.add_all([*people.values(), phones, docs])
        await session.flush()
        corniche = Hotel(
            name="Corniche Bleue",
            slug="corniche-bleue",
            status="verified",
            wilaya_code=31,
            city="Oran",
            address="Front de Mer",
            phone="041000000",
            retention_days=60,
        )
        rival = Hotel(
            name="Djurdjura",
            slug="djurdjura",
            status="verified",
            wilaya_code=15,
            city="Tizi Ouzou",
            address="Centre",
            phone="026000000",
            retention_days=60,
        )
        session.add_all([corniche, rival])
        await session.flush()
        session.add_all(
            [
                HotelMember(hotel_id=corniche.id, user_id=people["owner"].id, role="owner"),
                HotelMember(hotel_id=corniche.id, user_id=people["staff"].id, role="staff"),
                HotelMember(hotel_id=rival.id, user_id=people["rival"].id, role="owner"),
            ]
        )
        await session.commit()
        for obj in (*people.values(), phones, docs, corniche, rival):
            await session.refresh(obj)
        return {
            **people,
            "phones": phones,
            "docs": docs,
            "corniche": corniche,
            "rival_hotel": rival,
        }


@pytest_asyncio.fixture
async def client(db_client: AsyncClient) -> AsyncClient:
    return db_client


def _auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def _base(world) -> str:
    return f"/api/v1/staff/hotels/{world['corniche'].id}"


def _png() -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (64, 48), (40, 90, 160)).save(buffer, format="PNG")
    return buffer.getvalue()


async def _log(client, world, user="staff", **overrides) -> dict:
    body = {
        "title": "iPhone 13 noir",
        "description": "Coque transparente, oublié sur la table de nuit",
        "category_id": str(world["phones"].id),
        "color": "noir",
        "brand": "Apple",
        "found_area": "room",
        "room_number": "214",
        "found_at": "2026-12-01T09:30:00Z",
        "found_by_name": "Nadia (ménage)",
        "storage_location": "Coffre réception, sac 3",
        "is_valuable": True,
    }
    body.update(overrides)
    res = await client.post(f"{_base(world)}/items", json=body, headers=_auth(world[user]))
    assert res.status_code == 201, res.text
    return res.json()


# --- Logging ----------------------------------------------------------------------------


async def test_logging_an_item(client, world, queue) -> None:
    item = await _log(client, world)
    assert item["reference"].startswith("F-")
    assert item["status"] == "stored"
    assert item["processing_status"] == "pending"
    assert item["category"]["slug"] == "phones"
    # Found 1 December in Algeria, kept 60 days.
    assert item["retention_until"] == (dt.date(2026, 12, 1) + dt.timedelta(days=60)).isoformat()
    assert queue.jobs == [("embed_hotel_item", (item["id"],))]


async def test_found_at_defaults_to_now_and_cannot_be_future(client, world, queue) -> None:
    item = await _log(client, world, found_at=None)
    assert local_date(
        dt.datetime.fromisoformat(item["found_at"].replace("Z", "+00:00"))
    ) == local_date(dt.datetime.now(dt.timezone.utc))
    future = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=2)).isoformat()
    res = await client.post(
        f"{_base(world)}/items",
        json={"title": "Montre", "found_area": "pool", "found_at": future},
        headers=_auth(world["staff"]),
    )
    assert res.status_code == 422


async def test_listing_and_filters(client, world, queue) -> None:
    phone = await _log(client, world)
    await _log(client, world, title="Écharpe rouge", category_id=None, found_area="restaurant")
    staff = _auth(world["staff"])
    base = f"{_base(world)}/items"
    assert (await client.get(base, headers=staff)).json()["total"] == 2
    by_area = await client.get(base, params={"area": "restaurant"}, headers=staff)
    assert [i["title"] for i in by_area.json()["items"]] == ["Écharpe rouge"]
    by_ref = await client.get(base, params={"q": phone["reference"]}, headers=staff)
    assert [i["id"] for i in by_ref.json()["items"]] == [phone["id"]]


async def test_editing_text_re_embeds_but_storage_does_not(client, world, queue) -> None:
    item = await _log(client, world)
    url = f"{_base(world)}/items/{item['id']}"
    queue.jobs.clear()
    moved = await client.patch(
        url, json={"storage_location": "Armoire"}, headers=_auth(world["staff"])
    )
    assert moved.status_code == 200
    assert queue.jobs == []
    renamed = await client.patch(
        url, json={"title": "iPhone 13 Pro"}, headers=_auth(world["staff"])
    )
    assert renamed.json()["title"] == "iPhone 13 Pro"
    assert queue.jobs == [("embed_hotel_item", (item["id"],))]
    # Correcting the date keeps the same retention period.
    redated = await client.patch(
        url, json={"found_at": "2026-12-05T10:00:00Z"}, headers=_auth(world["staff"])
    )
    assert redated.json()["retention_until"] == "2027-02-03"


# --- Isolation ------------------------------------------------------------------------------


async def test_other_hotels_cannot_reach_the_register(client, world, queue) -> None:
    item = await _log(client, world)
    rival = _auth(world["rival"])
    assert (
        await client.get(f"{_base(world)}/items/{item['id']}", headers=rival)
    ).status_code == 404
    # Even through their own hotel's path, the item does not exist for them.
    other = f"/api/v1/staff/hotels/{world['rival_hotel'].id}/items/{item['id']}"
    assert (await client.get(other, headers=rival)).status_code == 404
    assert (
        await client.get(f"/api/v1/staff/hotels/{world['rival_hotel'].id}/items", headers=rival)
    ).json()["total"] == 0


async def test_public_reports_never_include_register_items(client, world, queue) -> None:
    before = (await client.get("/api/v1/items")).json()["total"]
    await _log(client, world)
    assert (await client.get("/api/v1/items")).json()["total"] == before
    search = await client.get("/api/v1/items", params={"q": "iPhone"})
    assert search.json()["total"] == 0


# --- Private photos -----------------------------------------------------------------------------


async def test_photos_are_private_and_served_by_signed_link(
    client, world, queue, media_root
) -> None:
    item = await _log(client, world)
    files = [("files", ("phone.png", _png(), "image/png"))]
    res = await client.post(
        f"{_base(world)}/items/{item['id']}/images", files=files, headers=_auth(world["staff"])
    )
    assert res.status_code == 201, res.text
    photo = res.json()["images"][0]
    assert photo["url"].startswith(
        f"/api/v1/hotel-media/private/hotels/{world['corniche'].id}/items/{item['id']}/"
    )
    assert ("embed_hotel_item_image", (photo["id"],)) in queue.jobs

    served = await client.get(photo["url"])
    assert served.status_code == 200
    assert served.headers["content-type"] == "image/webp"
    assert served.headers["cache-control"].startswith("private")

    key = photo["url"].split("/hotel-media/", 1)[1].split("?", 1)[0]
    assert (await client.get(f"/media/{key}")).status_code == 404
    assert (await client.get(f"/media/items/../{key}")).status_code == 404

    forged = photo["url"].rsplit("sig=", 1)[0] + "sig=AAAA"
    assert (await client.get(forged)).status_code == 403
    expired = photo["url"].replace("exp=", "exp=1")  # a different expiry breaks the signature
    assert (await client.get(expired)).status_code in (403, 404)


async def test_photo_limits_and_formats(client, world, queue, media_root) -> None:
    item = await _log(client, world)
    url = f"{_base(world)}/items/{item['id']}/images"
    bad = await client.post(
        url, files=[("files", ("notes.txt", b"hello", "text/plain"))], headers=_auth(world["staff"])
    )
    assert bad.status_code == 422
    six = [("files", (f"p{i}.png", _png(), "image/png")) for i in range(6)]
    assert (await client.post(url, files=six, headers=_auth(world["staff"]))).status_code == 422


# --- Retention and disposal ----------------------------------------------------------------------


async def test_documents_always_go_to_the_police(client, world, queue, session_factory) -> None:
    item = await _log(
        client,
        world,
        title="Passeport",
        category_id=str(world["docs"].id),
        is_document=True,
        found_at="2026-01-01T09:00:00Z",
    )
    url = f"{_base(world)}/items/{item['id']}/dispose"
    donated = await client.post(url, json={"method": "donated"}, headers=_auth(world["owner"]))
    assert donated.status_code == 422
    assert donated.json()["error"]["details"]["reason"] == "documents_to_police"
    police = await client.post(url, json={"method": "police"}, headers=_auth(world["staff"]))
    assert police.status_code == 200
    assert police.json()["status"] == "disposed"
    assert police.json()["disposal_method"] == "police"


async def test_early_disposal_needs_the_owner_and_a_reason(client, world, queue) -> None:
    today = dt.datetime.now(dt.timezone.utc).isoformat()
    item = await _log(client, world, found_at=today)
    url = f"{_base(world)}/items/{item['id']}/dispose"
    by_staff = await client.post(url, json={"method": "donated"}, headers=_auth(world["staff"]))
    assert by_staff.status_code == 403
    assert by_staff.json()["error"]["details"]["reason"] == "before_deadline"
    no_note = await client.post(url, json={"method": "donated"}, headers=_auth(world["owner"]))
    assert no_note.status_code == 422
    ok = await client.post(
        url,
        json={"method": "donated", "note": "Guest called: keep nothing"},
        headers=_auth(world["owner"]),
    )
    assert ok.status_code == 200
    again = await client.post(url, json={"method": "destroyed"}, headers=_auth(world["owner"]))
    assert again.status_code == 409


async def test_reserved_items_cannot_be_disposed(client, world, queue, session_factory) -> None:
    item = await _log(client, world, found_at="2026-01-01T09:00:00Z")
    async with session_factory() as session:
        await session.execute(
            update(HotelFoundItem)
            .where(HotelFoundItem.reference == item["reference"])
            .values(status="reserved")
        )
        await session.commit()
    res = await client.post(
        f"{_base(world)}/items/{item['id']}/dispose",
        json={"method": "donated"},
        headers=_auth(world["owner"]),
    )
    assert res.status_code == 409
    assert res.json()["error"]["details"]["reason"] == "reserved"


async def test_extending_retention(client, world, queue) -> None:
    item = await _log(client, world)
    url = f"{_base(world)}/items/{item['id']}/retention"
    staff = _auth(world["staff"])
    earlier = await client.post(url, json={"retention_until": "2026-12-15"}, headers=staff)
    assert earlier.status_code == 422
    too_far = await client.post(url, json={"retention_until": "2028-01-01"}, headers=staff)
    assert too_far.status_code == 422
    later = await client.post(url, json={"retention_until": "2027-03-01"}, headers=staff)
    assert later.status_code == 200
    assert later.json()["retention_until"] == "2027-03-01"


async def test_overview_counts(client, world, queue) -> None:
    await _log(client, world, found_at="2026-01-01T09:00:00Z")  # long overdue
    await _log(client, world, found_at=dt.datetime.now(dt.timezone.utc).isoformat())
    overview = (await client.get(f"{_base(world)}/overview", headers=_auth(world["staff"]))).json()
    assert overview["items_stored"] == 2
    assert overview["items_overdue"] == 1
    assert overview["items_due_soon"] == 1
    assert overview["members"] == 2
