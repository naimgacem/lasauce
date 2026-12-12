"""Sabtou Hotels end to end: applying, verification, the directory, the team.

Requires a real Postgres — see `conftest.py` for `TEST_DATABASE_URL`.
"""

from __future__ import annotations

import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models.admin_action import AdminAction
from app.models.notification import Notification
from app.models.user import User, UserRole
from tests.conftest import requires_db

pytestmark = requires_db

HOTEL = {
    "name": "Hôtel Corniche Bleue",
    "wilaya_code": 31,
    "city": "Oran",
    "address": "12 boulevard du Front de Mer, Oran",
    "phone": "+213 41 00 00 00",
    "email": "reception@corniche.example",
    "stars": 4,
    "legal_name": "SARL Corniche Bleue",
    "registration_number": "RC 31/00-1234567B23",
}


@pytest_asyncio.fixture
async def people(session_factory):
    async with session_factory() as session:
        users = {
            key: User(
                email=f"{key}@example.com",
                password_hash=hash_password("pw12345678"),
                full_name=key.title(),
                role=UserRole.admin if key == "admin" else UserRole.user,
            )
            for key in ("owner", "staff", "stranger", "admin")
        }
        session.add_all(users.values())
        await session.commit()
        for user in users.values():
            await session.refresh(user)
        return users


@pytest_asyncio.fixture
async def client(db_client: AsyncClient) -> AsyncClient:
    return db_client


def _auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


async def _apply(client: AsyncClient, user: User, **overrides) -> dict:
    res = await client.post(
        "/api/v1/staff/hotels", json={**HOTEL, **overrides}, headers=_auth(user)
    )
    assert res.status_code == 201, res.text
    return res.json()


async def _verify(client: AsyncClient, admin: User, hotel_id: str) -> dict:
    res = await client.post(f"/api/v1/admin/hotels/{hotel_id}/verify", headers=_auth(admin))
    assert res.status_code == 200, res.text
    return res.json()


# --- Applying and verification -------------------------------------------------------


async def test_application_is_private_until_verified(client, people, session_factory) -> None:
    applied = await _apply(client, people["owner"])
    hotel = applied["hotel"]
    assert applied["role"] == "owner"
    assert hotel["status"] == "pending"
    assert hotel["slug"] == "hotel-corniche-bleue"
    assert hotel["retention_days"] == 60

    listing = await client.get("/api/v1/hotels")
    assert listing.json()["total"] == 0
    assert (await client.get(f"/api/v1/hotels/{hotel['slug']}")).status_code == 404

    detail = await _verify(client, people["admin"], hotel["id"])
    assert detail["status"] == "verified"
    assert detail["verified_by"]["id"] == str(people["admin"].id)

    public = (await client.get(f"/api/v1/hotels/{hotel['slug']}")).json()
    assert public["name"] == HOTEL["name"]
    assert public["courier_available"] is True
    assert "legal_name" not in public and "payout_account" not in public
    assert (await client.get("/api/v1/hotels", params={"wilaya": 31})).json()["total"] == 1
    assert (await client.get("/api/v1/hotels", params={"q": "corniche"})).json()["total"] == 1
    assert (await client.get("/api/v1/hotels", params={"wilaya": 16})).json()["total"] == 0

    async with session_factory() as session:
        audit = (await session.execute(select(AdminAction))).scalars().all()
        assert [a.action for a in audit] == ["verify_hotel"]
        assert audit[0].target_type == "hotel"
        assert audit[0].details == {"status": {"from": "pending", "to": "verified"}}
        note = (
            await session.execute(
                select(Notification).where(Notification.user_id == people["owner"].id)
            )
        ).scalar_one()
        assert note.type == "hotel_account"
        assert str(note.hotel_id) == hotel["id"]


async def test_one_pending_application_at_a_time(client, people) -> None:
    await _apply(client, people["owner"])
    res = await client.post(
        "/api/v1/staff/hotels", json={**HOTEL, "name": "Autre"}, headers=_auth(people["owner"])
    )
    assert res.status_code == 409
    assert res.json()["error"]["details"]["reason"] == "pending_application"


async def test_slugs_stay_unique(client, people) -> None:
    first = await _apply(client, people["owner"])
    await _verify(client, people["admin"], first["hotel"]["id"])
    second = await _apply(client, people["owner"])
    assert second["hotel"]["slug"] != first["hotel"]["slug"]
    assert second["hotel"]["slug"].startswith("hotel-corniche-bleue-")


async def test_application_is_validated(client, people) -> None:
    res = await client.post(
        "/api/v1/staff/hotels",
        json={**HOTEL, "wilaya_code": 99, "phone": "abc"},
        headers=_auth(people["owner"]),
    )
    assert res.status_code == 422


# --- Membership and the team ---------------------------------------------------------------


async def test_non_members_cannot_see_a_hotel(client, people) -> None:
    hotel = (await _apply(client, people["owner"]))["hotel"]
    url = f"/api/v1/staff/hotels/{hotel['id']}"
    assert (await client.get(url, headers=_auth(people["stranger"]))).status_code == 404
    assert (await client.get(url, headers=_auth(people["owner"]))).status_code == 200
    assert (await client.get(url)).status_code == 401
    # Admins use the admin console, not staff routes.
    assert (await client.get(url, headers=_auth(people["admin"]))).status_code == 404


async def test_team_management(client, people) -> None:
    hotel = (await _apply(client, people["owner"]))["hotel"]
    base = f"/api/v1/staff/hotels/{hotel['id']}"
    owner, staff = _auth(people["owner"]), _auth(people["staff"])

    unknown = await client.post(
        f"{base}/members", json={"email": "nobody@example.com"}, headers=owner
    )
    assert unknown.status_code == 404
    added = await client.post(f"{base}/members", json={"email": "STAFF@example.com"}, headers=owner)
    assert added.status_code == 201, added.text
    assert added.json()["role"] == "staff"
    dup = await client.post(f"{base}/members", json={"email": "staff@example.com"}, headers=owner)
    assert dup.status_code == 409

    mine = (await client.get("/api/v1/staff/hotels", headers=staff)).json()
    assert [m["role"] for m in mine] == ["staff"]
    # Staff do not see where the hotel's money goes.
    assert mine[0]["hotel"]["payout_account"] is None

    # Staff cannot change settings or the team; the owner cannot be removed.
    assert (await client.patch(base, json={"retention_days": 90}, headers=staff)).status_code == 403
    adding = await client.post(
        f"{base}/members", json={"email": "stranger@example.com"}, headers=staff
    )
    assert adding.status_code == 403
    removing_owner = await client.delete(f"{base}/members/{people['owner'].id}", headers=owner)
    assert removing_owner.status_code == 409

    members = (await client.get(f"{base}/members", headers=staff)).json()
    assert {m["role"] for m in members} == {"owner", "staff"}

    # A member may leave on their own.
    left = await client.delete(f"{base}/members/{people['staff'].id}", headers=staff)
    assert left.status_code == 204
    assert (await client.get(base, headers=staff)).status_code == 404


async def test_owner_settings(client, people) -> None:
    hotel = (await _apply(client, people["owner"]))["hotel"]
    base = f"/api/v1/staff/hotels/{hotel['id']}"
    owner = _auth(people["owner"])
    res = await client.patch(
        base,
        json={"retention_days": 90, "payout_method": "ccp", "payout_account": "0012345678 90"},
        headers=owner,
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["retention_days"] == 90
    assert body["payout_method"] == "ccp"
    assert (await client.patch(base, json={"retention_days": 5}, headers=owner)).status_code == 422
    assert (
        await client.patch(base, json={"retention_days": 400}, headers=owner)
    ).status_code == 422


# --- Suspension -------------------------------------------------------------------------------


async def test_suspension_hides_the_hotel_and_freezes_changes(client, people) -> None:
    hotel = (await _apply(client, people["owner"]))["hotel"]
    admin = _auth(people["admin"])
    await _verify(client, people["admin"], hotel["id"])

    no_reason = await client.post(
        f"/api/v1/admin/hotels/{hotel['id']}/suspend", json={}, headers=admin
    )
    assert no_reason.status_code == 422
    suspended = await client.post(
        f"/api/v1/admin/hotels/{hotel['id']}/suspend",
        json={"reason": "Complaints from guests"},
        headers=admin,
    )
    assert suspended.status_code == 200
    assert suspended.json()["status"] == "suspended"
    assert (await client.get(f"/api/v1/hotels/{hotel['slug']}")).status_code == 404

    owner = _auth(people["owner"])
    base = f"/api/v1/staff/hotels/{hotel['id']}"
    assert (await client.get(base, headers=owner)).status_code == 200  # reads still work
    frozen = await client.post(
        f"{base}/items", json={"title": "Chargeur", "found_area": "room"}, headers=owner
    )
    assert frozen.status_code == 403
    assert frozen.json()["error"]["details"]["reason"] == "hotel_suspended"

    again = await client.post(f"/api/v1/admin/hotels/{hotel['id']}/verify", headers=admin)
    assert again.status_code == 409
    back = await client.post(f"/api/v1/admin/hotels/{hotel['id']}/reinstate", headers=admin)
    assert back.status_code == 200 and back.json()["status"] == "verified"
    assert (await client.get(f"/api/v1/hotels/{hotel['slug']}")).status_code == 200


async def test_admin_list_puts_pending_applications_first(client, people) -> None:
    older = (await _apply(client, people["owner"], name="Hôtel Ancien"))["hotel"]
    verified = (await _apply(client, people["staff"], name="Hôtel Vérifié"))["hotel"]
    await _verify(client, people["admin"], verified["id"])
    newest = (await _apply(client, people["stranger"], name="Hôtel Récent"))["hotel"]

    listing = await client.get("/api/v1/admin/hotels", headers=_auth(people["admin"]))
    assert listing.status_code == 200
    order = [row["id"] for row in listing.json()["items"]]
    #  Both pending applications, newest first, then the verified hotel.
    assert order == [newest["id"], older["id"], verified["id"]]


async def test_admin_routes_are_admin_only(client, people) -> None:
    hotel = (await _apply(client, people["owner"]))["hotel"]
    owner = _auth(people["owner"])
    assert (await client.get("/api/v1/admin/hotels", headers=owner)).status_code == 403
    verify = await client.post(f"/api/v1/admin/hotels/{hotel['id']}/verify", headers=owner)
    assert verify.status_code == 403

    listing = await client.get(
        "/api/v1/admin/hotels", params={"status": "pending"}, headers=_auth(people["admin"])
    )
    assert listing.status_code == 200
    rows = listing.json()["items"]
    assert len(rows) == 1
    assert rows[0]["owner"]["email"] == "owner@example.com"
    assert rows[0]["members_count"] == 1
