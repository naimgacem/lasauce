"""The Sabtou reward: unit tests (no database).

Three things must hold for the reward to stay fair, and all three are pure
functions of their inputs:

* the amount comes from the fixed scale, never from the owner;
* free text can't bid around it (`mentions_money_offer`);
* a finder choosing between claims on their found report can't see which
  claimant offered it (`ClaimService._to_read`).

The redaction test asserts on *absence*, as the paywall tests do: a check that
the UI hides the amount would pass just as happily if the API shipped it.
"""

from __future__ import annotations

import datetime as dt
import types
import uuid

import pytest

from app.core.exceptions import ValidationError
from app.core.rewards import (
    DEFAULT_REWARD_DZD,
    REWARD_SCALE_DZD,
    mentions_money_offer,
    reward_for,
)
from app.db.seed import DEFAULT_CATEGORIES
from app.models.item import ItemType
from app.schemas.category import CategorySummary
from app.services.claim_service import ClaimService
from app.services.item_service import ItemService

NOW = dt.datetime(2026, 12, 10, 12, 0, tzinfo=dt.timezone.utc)


# --- The scale ---------------------------------------------------------------


def test_every_seeded_category_has_a_reward():
    for _name, slug in DEFAULT_CATEGORIES:
        assert slug in REWARD_SCALE_DZD, slug
        assert REWARD_SCALE_DZD[slug] > 0


def test_reward_for_unknown_or_missing_category_falls_back():
    assert reward_for(None) == DEFAULT_REWARD_DZD
    assert reward_for("not-a-category") == DEFAULT_REWARD_DZD
    assert reward_for("phones") == REWARD_SCALE_DZD["phones"]


def test_category_schema_carries_its_reward():
    summary = CategorySummary(id=uuid.uuid4(), name="Phones", slug="phones")
    assert summary.model_dump()["reward_dzd"] == REWARD_SCALE_DZD["phones"]


# --- Money talk --------------------------------------------------------------


@pytest.mark.parametrize(
    "text",
    [
        "Forte récompense à qui le retrouve",
        "recompense assuree",
        "Big reward if found!",
        "مكافأة لمن يجده",
        "وللواجد مكافاة",
        "حلاوة مضمونة",
        "Je vous donne 5000 DA si vous me le rendez",
        "je te donnerai 2 000 da",
        "I'll pay you 3000 DZD",
        "نعطيك 1000 دج",
        "n3tik 100 alf",
        "Je peux vous offrir 1500 dinars",
    ],
)
def test_money_offers_are_caught(text):
    assert mentions_money_offer(text)


@pytest.mark.parametrize(
    "text",
    [
        "",
        None,
        "Il y avait environ 3000 DA en liquide et ma carte Chifa",
        "About 2,000 DA in cash and two bank cards",
        "فيه 2000 دج وبطاقة التعريف",
        "Samsung A54 noir, coque transparente, fissure en haut à gauche",
        "Je l'ai perdu dans le bus 12 dans la soirée",
        "Honda 125 keys with a red keyring",
        "Je te donne rendez-vous devant l'université Blida 1",
        "Je vous donne les détails : coque bleue, fond d'écran de ma fille",
    ],
)
def test_descriptions_and_answers_pass(text):
    assert not mentions_money_offer(text)


def test_found_reports_are_not_filtered():
    # A finder has nothing to offer; describing the cash found is not a bid.
    ItemService._check_reward_text(ItemType.found, "Récompense ?", "2000 DA inside")


def test_lost_reports_may_not_announce_a_reward():
    with pytest.raises(ValidationError) as exc:
        ItemService._check_reward_text(ItemType.lost, "iPhone perdu", "Forte récompense")
    assert exc.value.details == {"reason": "money_offer"}


# --- Hiding the reward from a finder who is still choosing -------------------


def _user(name: str) -> types.SimpleNamespace:
    return types.SimpleNamespace(
        id=uuid.uuid4(),
        full_name=name,
        email=f"{name.lower()}@example.com",
        phone=None,
        role="user",
        created_at=NOW,
    )


def _claim(*, item_type: ItemType, reporter, claimant, status="pending", reward=1000):
    item = types.SimpleNamespace(
        id=uuid.uuid4(), type=item_type, user_id=reporter.id, user=reporter, title="Phone"
    )
    return types.SimpleNamespace(
        id=uuid.uuid4(),
        item_id=item.id,
        item=item,
        claimant_id=claimant.id,
        claimant=claimant,
        status=status,
        message=None,
        answers=[],
        created_at=NOW,
        resolved_at=None,
        reward_dzd=reward,
        reward_status="promised" if status == "approved" and reward else None,
        reward_settled_at=None,
        returned_at=None,
    )


def test_finder_does_not_see_the_reward_while_choosing():
    finder, owner = _user("Finder"), _user("Owner")
    claim = _claim(item_type=ItemType.found, reporter=finder, claimant=owner)

    as_finder = ClaimService._to_read(claim, finder)
    assert as_finder.reward_dzd is None
    assert as_finder.reward_status is None
    assert as_finder.viewer_role == "finder"
    assert "1000" not in as_finder.model_dump_json()

    # The owner made the promise, so they see it.
    as_owner = ClaimService._to_read(claim, owner)
    assert as_owner.reward_dzd == 1000
    assert as_owner.viewer_role == "owner"


def test_reward_is_revealed_to_the_finder_once_approved():
    finder, owner = _user("Finder"), _user("Owner")
    claim = _claim(
        item_type=ItemType.found, reporter=finder, claimant=owner, status="approved"
    )
    read = ClaimService._to_read(claim, finder)
    assert read.reward_dzd == 1000
    assert read.reward_status == "promised"


def test_lost_report_reward_is_public_so_nothing_is_hidden():
    # On a lost report the finder is the claimant and the reward was on the
    # public report they answered, so hiding it would protect nothing.
    owner, finder = _user("Owner"), _user("Finder")
    claim = _claim(item_type=ItemType.lost, reporter=owner, claimant=finder)
    read = ClaimService._to_read(claim, finder)
    assert read.reward_dzd == 1000
    assert read.viewer_role == "finder"
    assert ClaimService._to_read(claim, owner).viewer_role == "owner"
