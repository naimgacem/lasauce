"""Sabtou Hotels: a guest's request from submission to the item's return.

Requires a real Postgres — see `conftest.py` for `TEST_DATABASE_URL`.
"""

from __future__ import annotations

import datetime as dt

import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models.hotel import Hotel, HotelMember
from app.models.hotel_request import HotelRequest
from app.models.payment import Payment
from app.models.user import User, UserRole
from app.workers.hotel_jobs import score_candidate
from tests.conftest import requires_db

pytestmark = requires_db

TODAY = dt.date.today()


@pytest_asyncio.fixture
async def world(session_factory):
    async with session_factory() as session:
        people = {
            key: User(
                email=f"{key}@example.com",
                password_hash=hash_password("pw12345678"),
                full_name=key.title(),
                role=UserRole.admin if key == "admin" else UserRole.user,
            )
            for key in ("owner", "rival", "admin")
        }
        session.add_all(people.values())
        await session.flush()
        hotel = Hotel(
            name="Corniche Bleue",
            slug="corniche-bleue",
            status="verified",
            wilaya_code=31,
            city="Oran",
            address="Front de Mer",
            phone="041000000",
            retention_days=60,
        )
        other = Hotel(
            name="Djurdjura",
            slug="djurdjura",
            status="verified",
            wilaya_code=15,
            city="Tizi Ouzou",
            address="Centre",
            phone="026000000",
            retention_days=60,
        )
        session.add_all([hotel, other])
        await session.flush()
        session.add_all(
            [
                HotelMember(hotel_id=hotel.id, user_id=people["owner"].id, role="owner"),
                HotelMember(hotel_id=other.id, user_id=people["rival"].id, role="owner"),
            ]
        )
        await session.commit()
        for obj in (*people.values(), hotel, other):
            await session.refresh(obj)
        return {**people, "hotel": hotel, "other": other}


@pytest_asyncio.fixture
async def client(db_client: AsyncClient) -> AsyncClient:
    return db_client


def _auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


REQUEST = {
    "check_in": (TODAY - dt.timedelta(days=5)).isoformat(),
    "check_out": (TODAY - dt.timedelta(days=2)).isoformat(),
    "room_number": "214",
    "booking_name": "Nadia Belkacem",
    "area": "room",
    "title": "Écouteurs blancs",
    "description": "Écouteurs sans fil dans leur boîtier blanc, oubliés sur la table de nuit.",
    "secret_detail": "Un autocollant bleu à l'intérieur du boîtier",
    "id_number": "109876543",
    "guest_email": "nadia@example.com",
    "guest_phone": "+213 555 00 00 00",
    "guest_locale": "fr",
}


async def _setup(client: AsyncClient, world) -> tuple[str, dict, str]:
    owner = _auth(world["owner"])
    hid = str(world["hotel"].id)
    item = await client.post(
        f"/api/v1/staff/hotels/{hid}/items",
        headers=owner,
        json={
            "title": "Écouteurs sans fil",
            "found_area": "room",
            "room_number": "214",
            "found_at": (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3)).isoformat(),
        },
    )
    assert item.status_code == 201, item.text
    sent = await client.post("/api/v1/hotels/corniche-bleue/requests", json=REQUEST)
    assert sent.status_code == 201, sent.text
    token = sent.json()["token"]
    return hid, item.json(), token


async def test_request_to_pickup_at_reception(client, world, session_factory) -> None:
    hid, item, token = await _setup(client, world)
    guest = {"X-Guest-Token": token}
    owner = _auth(world["owner"])

    #  Only the token's hash is stored.
    async with session_factory() as session:
        stored = (await session.execute(select(HotelRequest))).scalar_one()
        assert token not in stored.access_token_hash

    mine = await client.get("/api/v1/guest/request", headers=guest)
    assert mine.status_code == 200
    body = mine.json()
    assert body["status"] == "open"
    assert "secret_detail" not in body and "candidates" not in body
    assert "id_number" not in body and "guest_id_number" not in body
    assert (
        await client.get("/api/v1/guest/request", headers={"X-Guest-Token": "x" * 40})
    ).status_code == 404

    inbox = await client.get(f"/api/v1/staff/hotels/{hid}/requests", headers=owner)
    assert inbox.json()["total"] == 1
    rid = inbox.json()["items"][0]["id"]
    #  Another hotel never sees it.
    other = await client.get(
        f"/api/v1/staff/hotels/{world['other'].id}/requests/{rid}", headers=_auth(world["rival"])
    )
    assert other.status_code == 404
    #  The staff see the ID number while they decide.
    detail = await client.get(f"/api/v1/staff/hotels/{hid}/requests/{rid}", headers=owner)
    assert detail.json()["guest_id_number"] == "109876543"

    unchecked = await client.post(
        f"/api/v1/staff/hotels/{hid}/requests/{rid}/approve",
        headers=owner,
        json={"item_id": item["id"], "ownership_checked": False},
    )
    assert unchecked.status_code == 422
    approved = await client.post(
        f"/api/v1/staff/hotels/{hid}/requests/{rid}/approve",
        headers=owner,
        json={"item_id": item["id"], "ownership_checked": True},
    )
    assert approved.status_code == 200, approved.text
    assert approved.json()["hotel_return"]["status"] == "awaiting_choice"
    #  Once compared and approved, the number is erased.
    assert approved.json()["guest_id_number"] is None
    async with session_factory() as session:
        assert (await session.execute(select(HotelRequest))).scalar_one().guest_id_number is None
    reserved = await client.get(f"/api/v1/staff/hotels/{hid}/items/{item['id']}", headers=owner)
    assert reserved.json()["status"] == "reserved"

    code = await client.post(
        "/api/v1/guest/request/return/pickup", headers=guest, json={"method": "reception"}
    )
    assert code.status_code == 200, code.text
    pin = code.json()["code"]
    return_id = code.json()["hotel_return"]["id"]

    wrong = await client.post(
        f"/api/v1/staff/hotels/{hid}/returns/{return_id}/verify-pickup",
        headers=owner,
        json={"code": "000000" if pin != "000000" else "111111"},
    )
    assert wrong.status_code == 422
    done = await client.post(
        f"/api/v1/staff/hotels/{hid}/returns/{return_id}/verify-pickup",
        headers=owner,
        json={"code": pin},
    )
    assert done.status_code == 200, done.text
    assert done.json()["status"] == "completed"
    final = (await client.get("/api/v1/guest/request", headers=guest)).json()
    assert final["status"] == "closed"


async def test_courier_return_paid_delivered_and_paid_out(client, world, session_factory) -> None:
    hid, item, token = await _setup(client, world)
    guest = {"X-Guest-Token": token}
    owner = _auth(world["owner"])
    admin = _auth(world["admin"])
    rid = (await client.get(f"/api/v1/staff/hotels/{hid}/requests", headers=owner)).json()["items"][
        0
    ]["id"]
    await client.post(
        f"/api/v1/staff/hotels/{hid}/requests/{rid}/approve",
        headers=owner,
        json={"item_id": item["id"], "ownership_checked": True},
    )

    rates = await client.get("/api/v1/guest/request/return/rates?wilaya=16", headers=guest)
    assert rates.status_code == 200
    home = next(r for r in rates.json()["rates"] if r["delivery_mode"] == "home")
    assert home["total_amount"] == home["courier_price"] + 500

    chosen = await client.post(
        "/api/v1/guest/request/return/courier",
        headers=guest,
        json={
            "delivery_mode": "home",
            "wilaya_code": 16,
            "commune": "Bab Ezzouar",
            "address": "Cité 5 juillet, bloc 3",
            "recipient_name": "Nadia Belkacem",
            "recipient_phone": "+213 555 00 00 00",
        },
    )
    assert chosen.status_code == 200, chosen.text
    assert chosen.json()["status"] == "awaiting_payment"
    paid = await client.post(
        "/api/v1/guest/request/return/pay", headers=guest, json={"method": "edahabia"}
    )
    assert paid.status_code == 200, paid.text
    assert paid.json()["status"] == "preparing"
    assert paid.json()["shipment"]["status"] == "booked"
    twice = await client.post("/api/v1/guest/request/return/pay", headers=guest, json={})
    assert twice.status_code == 409
    async with session_factory() as session:
        payments = list((await session.execute(select(Payment))).scalars())
        assert len(payments) == 1 and payments[0].purpose == "hotel_return"
        assert payments[0].user_id is None

    return_id = paid.json()["id"]
    handed = await client.post(
        f"/api/v1/staff/hotels/{hid}/returns/{return_id}/handover", headers=owner
    )
    assert handed.json()["status"] == "in_transit"
    for _ in range(3):
        step = await client.post(f"/api/v1/admin/hotel-returns/{return_id}/advance", headers=admin)
        assert step.status_code == 200, step.text
    assert step.json()["status"] == "completed"

    earnings = (await client.get(f"/api/v1/staff/hotels/{hid}/earnings", headers=owner)).json()
    assert earnings["earned_total"] == 150 and earnings["balance"] == 150
    payout = await client.post(
        f"/api/v1/admin/hotels/{hid}/payouts",
        headers=admin,
        json={"method": "ccp", "reference": "VIR-001"},
    )
    assert payout.status_code == 200, payout.text
    assert payout.json()["balance"] == 0
    again = await client.post(
        f"/api/v1/admin/hotels/{hid}/payouts",
        headers=admin,
        json={"method": "ccp", "reference": "VIR-002"},
    )
    assert again.status_code == 409


async def test_honeypot_and_stay_rules(client, world, session_factory) -> None:
    bot = await client.post(
        "/api/v1/hotels/corniche-bleue/requests", json={**REQUEST, "website": "spam"}
    )
    assert bot.status_code == 201
    async with session_factory() as session:
        assert (await session.execute(select(HotelRequest))).first() is None
    backwards = {**REQUEST, "check_out": (TODAY - dt.timedelta(days=9)).isoformat()}
    assert (
        await client.post("/api/v1/hotels/corniche-bleue/requests", json=backwards)
    ).status_code == 422


class _Obj:
    def __init__(self, **kw) -> None:
        self.__dict__.update(kw)


def test_stay_window_and_room_move_the_score() -> None:
    req = _Obj(
        check_in=TODAY - dt.timedelta(days=5),
        check_out=TODAY - dt.timedelta(days=2),
        room_number="214",
        area="room",
        category_id=None,
        color=None,
        brand=None,
    )
    during = _Obj(
        found_at=dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3),
        room_number="214",
        found_area="room",
        category_id=None,
        color=None,
        brand=None,
    )
    before = _Obj(
        **{
            **during.__dict__,
            "found_at": during.found_at - dt.timedelta(days=30),
            "room_number": "101",
        }
    )
    good, _, reasons = score_candidate(req, during, 0.7, None)
    bad, _, _ = score_candidate(req, before, 0.7, None)
    assert good > bad
    assert {"code": "same_room", "tone": "positive"} in reasons
