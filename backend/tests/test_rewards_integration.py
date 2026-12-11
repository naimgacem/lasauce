"""The Sabtou reward end to end: offer, lock, claim, evidence, handover.

Requires a real Postgres — see `conftest.py` for `TEST_DATABASE_URL`.

The story these tests follow is the one the reward was designed for: a finder
posts a phone, the real owner and a scammer both claim it. The scammer can't
outbid the owner (amounts are fixed, money talk is refused, and the finder
can't see who offered the reward), the owner's claim rises to the top on
evidence, and the reward changes hands only after the phone does.
"""

from __future__ import annotations

import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy import select

from app.core.rewards import REWARD_SCALE_DZD
from app.core.security import create_access_token, hash_password
from app.models.category import Category
from app.models.item import Item
from app.models.match import Match
from app.models.notification import Notification
from app.models.user import User
from tests.conftest import requires_db

pytestmark = requires_db

PHONE_REWARD = REWARD_SCALE_DZD["phones"]


@pytest_asyncio.fixture
async def seeded(session_factory):
    async with session_factory() as session:
        people = {
            key: User(
                email=f"{key}@example.com",
                password_hash=hash_password("pw12345678"),
                full_name=key.title(),
            )
            for key in ("owner", "finder", "scammer")
        }
        phones = Category(name="Phones", slug="phones")
        session.add_all([*people.values(), phones])
        await session.commit()
        for obj in (*people.values(), phones):
            await session.refresh(obj)
        return {**people, "phones": phones}


@pytest_asyncio.fixture
async def client(db_client: AsyncClient) -> AsyncClient:
    return db_client


def _auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def _report(category_id, **overrides) -> dict:
    body = {
        "type": "lost",
        "title": "Samsung Galaxy A54 noir",
        "description": "Perdu dans le tramway, coque transparente, fissure en haut",
        "category_id": str(category_id),
        "lost_or_found_at": "2026-12-01T12:00:00Z",
    }
    body.update(overrides)
    return body


async def _post(client, user, body) -> dict:
    res = await client.post("/api/v1/items", json=body, headers=_auth(user))
    assert res.status_code == 201, res.text
    return res.json()


# --- Offering the reward -----------------------------------------------------


async def test_owner_offers_the_fixed_amount_never_their_own(client, seeded):
    item = await _post(
        client, seeded["owner"], _report(seeded["phones"].id, reward_offered=True)
    )
    assert item["reward_dzd"] == PHONE_REWARD

    # An amount sent by the client is not an input at all.
    res = await client.post(
        "/api/v1/items",
        json=_report(seeded["phones"].id, reward_offered=True, reward_dzd=50000),
        headers=_auth(seeded["owner"]),
    )
    assert res.status_code == 201
    assert res.json()["reward_dzd"] == PHONE_REWARD


async def test_categories_list_their_reward(client, seeded):
    res = await client.get("/api/v1/categories")
    phones = next(c for c in res.json() if c["slug"] == "phones")
    assert phones["reward_dzd"] == PHONE_REWARD


async def test_only_lost_reports_offer_a_reward(client, seeded):
    res = await client.post(
        "/api/v1/items",
        json=_report(seeded["phones"].id, type="found", reward_offered=True),
        headers=_auth(seeded["finder"]),
    )
    assert res.status_code == 422


async def test_reward_in_the_text_of_a_lost_report_is_refused(client, seeded):
    res = await client.post(
        "/api/v1/items",
        json=_report(seeded["phones"].id, description="Forte récompense à qui le trouve"),
        headers=_auth(seeded["owner"]),
    )
    assert res.status_code == 422
    assert res.json()["error"]["details"] == {"reason": "money_offer"}

    # The same words on a found report are a description, not a bid.
    await _post(
        client,
        seeded["finder"],
        _report(seeded["phones"].id, type="found", description="Portefeuille avec 2000 DA"),
    )


async def test_reward_locks_once_a_suggestion_exists(client, seeded, session_factory):
    owner = seeded["owner"]
    lost = await _post(client, owner, _report(seeded["phones"].id, reward_offered=True))

    # Before anyone could have seen it, the owner may change their mind.
    res = await client.patch(
        f"/api/v1/items/{lost['id']}", json={"reward_offered": False}, headers=_auth(owner)
    )
    assert res.status_code == 200 and res.json()["reward_dzd"] is None
    res = await client.patch(
        f"/api/v1/items/{lost['id']}", json={"reward_offered": True}, headers=_auth(owner)
    )
    assert res.json()["reward_dzd"] == PHONE_REWARD

    found = await _post(
        client, seeded["finder"], _report(seeded["phones"].id, type="found")
    )
    async with session_factory() as session:
        session.add(
            Match(
                lost_item_id=lost["id"],
                found_item_id=found["id"],
                text_score=0.8,
                combined_score=0.8,
                confidence=0.82,
            )
        )
        await session.commit()

    res = await client.patch(
        f"/api/v1/items/{lost['id']}", json={"reward_offered": False}, headers=_auth(owner)
    )
    assert res.status_code == 409
    # A category edit after the lock keeps the amount already promised.
    res = await client.patch(
        f"/api/v1/items/{lost['id']}", json={"category_id": None}, headers=_auth(owner)
    )
    assert res.status_code == 200 and res.json()["reward_dzd"] == PHONE_REWARD


# --- Claims: no bidding, evidence first --------------------------------------


async def test_money_offer_in_a_claim_is_refused(client, seeded):
    found = await _post(
        client, seeded["finder"], _report(seeded["phones"].id, type="found")
    )
    res = await client.post(
        f"/api/v1/items/{found['id']}/claims",
        json={"message": "C'est le mien, je vous donne 5000 DA", "answers": []},
        headers=_auth(seeded["scammer"]),
    )
    assert res.status_code == 422
    assert res.json()["error"]["details"] == {"reason": "money_offer"}


async def test_full_story_from_claim_to_paid_reward(client, seeded, session_factory):
    owner, finder, scammer = seeded["owner"], seeded["finder"], seeded["scammer"]

    # The owner reported the loss first; the finder posted the phone later.
    own_lost = await _post(client, owner, _report(seeded["phones"].id))
    found = await _post(
        client, finder, _report(seeded["phones"].id, type="found", title="Téléphone trouvé")
    )
    async with session_factory() as session:
        session.add(
            Match(
                lost_item_id=own_lost["id"],
                found_item_id=found["id"],
                text_score=0.86,
                image_score=0.9,
                combined_score=0.88,
                confidence=0.91,
            )
        )
        await session.commit()

    # Both claim; only the owner offers the reward. The scammer claims first.
    for user, offer in ((scammer, True), (owner, True)):
        res = await client.post(
            f"/api/v1/items/{found['id']}/claims",
            json={"message": "C'est mon téléphone", "answers": [], "offer_reward": offer},
            headers=_auth(user),
        )
        assert res.status_code == 201, res.text
        assert res.json()["reward_dzd"] == PHONE_REWARD  # the claimant sees their offer

    # The finder's queue: no rewards visible, the owner first on evidence.
    res = await client.get(f"/api/v1/items/{found['id']}/claims", headers=_auth(finder))
    queue = res.json()["items"]
    assert [c["claimant"]["id"] for c in queue] == [str(owner.id), str(scammer.id)]
    assert all(c["reward_dzd"] is None for c in queue)
    top = queue[0]["evidence"]
    assert top["linked_report"]["posted_before"] is True
    assert top["strength"] == "strong"
    assert queue[1]["evidence"]["linked_report"] is None

    # Approve the owner: the reward is revealed and promised.
    owner_claim = queue[0]["id"]
    res = await client.post(f"/api/v1/claims/{owner_claim}/approve", headers=_auth(finder))
    assert res.json()["reward_dzd"] == PHONE_REWARD
    assert res.json()["reward_status"] == "promised"

    # Only the owner can say the phone is back; only the finder, the reward.
    res = await client.post(
        f"/api/v1/claims/{owner_claim}/confirm-return", headers=_auth(finder)
    )
    assert res.status_code == 403
    res = await client.post(
        f"/api/v1/claims/{owner_claim}/reward", json={"received": True}, headers=_auth(owner)
    )
    assert res.status_code == 403

    res = await client.post(
        f"/api/v1/claims/{owner_claim}/confirm-return", headers=_auth(owner)
    )
    assert res.status_code == 200 and res.json()["returned_at"] is not None
    async with session_factory() as session:
        item = await session.get(Item, found["id"])
        assert item.status.value == "closed"
        assert item.closed_reason.value == "recovered"

    # Unpaid at first: the owner is told, and it shows on their record.
    res = await client.post(
        f"/api/v1/claims/{owner_claim}/reward", json={"received": False}, headers=_auth(finder)
    )
    assert res.json()["reward_status"] == "unpaid"
    async with session_factory() as session:
        titles = (
            await session.scalars(
                select(Notification.title).where(Notification.user_id == owner.id)
            )
        ).all()
    assert "Reward reported unpaid" in titles

    another = await _post(
        client, seeded["scammer"], _report(seeded["phones"].id, type="found")
    )
    await client.post(
        f"/api/v1/items/{another['id']}/claims",
        json={"message": "Le mien aussi", "answers": []},
        headers=_auth(owner),
    )
    res = await client.get(
        f"/api/v1/items/{another['id']}/claims", headers=_auth(seeded["scammer"])
    )
    assert res.json()["items"][0]["evidence"]["unpaid_rewards"] == 1

    # Then paid, which is final.
    res = await client.post(
        f"/api/v1/claims/{owner_claim}/reward", json={"received": True}, headers=_auth(finder)
    )
    assert res.json()["reward_status"] == "paid"
    res = await client.post(
        f"/api/v1/claims/{owner_claim}/reward", json={"received": False}, headers=_auth(finder)
    )
    assert res.status_code == 409


async def test_lost_report_reward_travels_with_the_finders_claim(client, seeded):
    owner, finder = seeded["owner"], seeded["finder"]
    lost = await _post(client, owner, _report(seeded["phones"].id, reward_offered=True))

    res = await client.post(
        f"/api/v1/items/{lost['id']}/claims",
        json={"message": "Je l'ai trouvé au terminus", "answers": []},
        headers=_auth(finder),
    )
    claim = res.json()
    assert claim["reward_dzd"] == PHONE_REWARD
    assert claim["viewer_role"] == "finder"

    await client.post(f"/api/v1/claims/{claim['id']}/approve", headers=_auth(owner))
    res = await client.post(
        f"/api/v1/claims/{claim['id']}/confirm-return", headers=_auth(owner)
    )
    assert res.status_code == 200
    res = await client.post(
        f"/api/v1/claims/{claim['id']}/reward", json={"received": True}, headers=_auth(finder)
    )
    assert res.json()["reward_status"] == "paid"


async def test_no_reward_means_nothing_to_settle(client, seeded):
    owner, finder = seeded["owner"], seeded["finder"]
    found = await _post(client, finder, _report(seeded["phones"].id, type="found"))
    claim = (
        await client.post(
            f"/api/v1/items/{found['id']}/claims",
            json={"message": "C'est le mien", "answers": []},
            headers=_auth(owner),
        )
    ).json()
    assert claim["reward_dzd"] is None
    await client.post(f"/api/v1/claims/{claim['id']}/approve", headers=_auth(finder))
    res = await client.post(
        f"/api/v1/claims/{claim['id']}/reward", json={"received": True}, headers=_auth(finder)
    )
    assert res.status_code == 409
