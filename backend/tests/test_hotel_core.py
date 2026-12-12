"""Sabtou Hotels building blocks that need no database: slugs, references,
signed media links, the category ranking, Algerian dates, and the parity
between migration 0011's frozen value sets and the models."""

from __future__ import annotations

import datetime as dt
import importlib.util
import re
from pathlib import Path

import pytest

from app.core import hotels as core
from app.core import signed_media
from app.ml.zero_shot import (
    IMAGE_PROMPTS,
    KEYWORDS,
    TEXT_PROTOTYPES,
    blend,
    keyword_categories,
    rank,
)
from app.models.admin_action import ADMIN_ACTION_VALUES, ADMIN_TARGET_VALUES
from app.models.notification import NOTIFICATION_TYPE_VALUES
from app.models.payment import PAYMENT_PURPOSE_VALUES, PAYMENT_STATUS_VALUES

# --- Slugs and references ----------------------------------------------------------


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Hôtel Corniche Bleue", "hotel-corniche-bleue"),
        ("  Hotel  El-Djazaïr  ", "hotel-el-djazair"),
        ("Résidence Tikjda & Spa", "residence-tikjda-spa"),
    ],
)
def test_slugify_folds_accents_and_punctuation(name: str, expected: str) -> None:
    assert core.slugify(name) == expected
    assert core.is_valid_slug(expected)


def test_slugify_falls_back_for_arabic_only_or_reserved_names() -> None:
    for name in ("فندق الجزائر", "Admin", "--"):
        slug = core.slugify(name)
        assert re.fullmatch(r"hotel-[0-9a-f]{6}", slug), slug
        assert core.is_valid_slug(slug)


def test_slugs_are_dot_free_and_bounded() -> None:
    assert not core.is_valid_slug("hotel.oran")
    assert not core.is_valid_slug("ab")
    assert not core.is_valid_slug("a" * 65)
    assert not core.is_valid_slug("api")
    assert core.slugify("x" * 200) == "x" * 64


def test_references_use_the_unambiguous_alphabet() -> None:
    for _ in range(200):
        ref = core.new_reference("F")
        assert re.fullmatch(r"F-[0-9A-HJKMNP-TV-Z]{6}", ref), ref
        assert not set(ref[2:]) & set("ILOU")


def test_money_rules_hold() -> None:
    assert core.SABTOU_RETURN_FEE_DZD == 500
    assert core.HOTEL_SHARE_DZD == 150
    assert core.DEFAULT_RETENTION_DAYS == 60


# --- Algerian dates ---------------------------------------------------------------------


def test_algiers_date_is_utc_plus_one() -> None:
    late_evening_utc = dt.datetime(2026, 12, 31, 23, 30, tzinfo=dt.timezone.utc)
    assert core.today_algiers(late_evening_utc) == dt.date(2027, 1, 1)
    assert core.local_date(dt.datetime(2026, 6, 1, 22, 59, tzinfo=dt.timezone.utc)) == dt.date(
        2026, 6, 1
    )
    # Naive values are taken as UTC.
    assert core.local_date(dt.datetime(2026, 6, 1, 23, 0)) == dt.date(2026, 6, 2)


# --- Signed media ---------------------------------------------------------------------------


KEY = "private/hotels/abc/items/def/0123.webp"


def _parts(url: str) -> tuple[str, int, str]:
    path, query = url.split("?", 1)
    params = dict(p.split("=", 1) for p in query.split("&"))
    return path, int(params["exp"]), params["sig"]


def test_signed_url_round_trip() -> None:
    now = 1_800_000_000.0
    path, exp, sig = _parts(signed_media.signed_url(KEY, now=now))
    assert path == f"/api/v1/hotel-media/{KEY}"
    assert exp > now
    assert signed_media.verify(KEY, exp, sig, now=now)


def test_signed_url_is_stable_within_a_bucket() -> None:
    first = signed_media.signed_url(KEY, now=1_800_000_005.0)
    later = signed_media.signed_url(KEY, now=1_800_000_300.0)
    assert first == later


def test_expired_or_tampered_links_are_refused() -> None:
    now = 1_800_000_000.0
    _, exp, sig = _parts(signed_media.signed_url(KEY, now=now))
    assert not signed_media.verify(KEY, exp, sig, now=exp + 1)
    assert not signed_media.verify(KEY.replace("abc", "xyz"), exp, sig, now=now)
    assert not signed_media.verify(KEY, exp + 600, sig, now=now)
    tampered = sig[:-1] + ("A" if sig[-1] != "A" else "B")
    assert not signed_media.verify(KEY, exp, tampered, now=now)


@pytest.mark.parametrize(
    "key",
    ["private/x.webp", "private", "/private/x.webp", "items/../private/x.webp", "a/./../private/y"],
)
def test_private_keys_are_recognised_after_normalisation(key: str) -> None:
    assert signed_media.is_private_key(key)


@pytest.mark.parametrize("key", ["items/1/a.webp", "privatex/a.webp", "items/private/a.webp"])
def test_public_keys_stay_public(key: str) -> None:
    assert not signed_media.is_private_key(key)


# --- Category ranking ------------------------------------------------------------------------


def test_rank_orders_by_similarity_and_sums_to_one() -> None:
    prototypes = {
        "phones": [1.0, 0.0, 0.0],
        "keys": [0.0, 1.0, 0.0],
        "bags-luggage": [0.0, 0.0, 1.0],
    }
    ranked = rank([0.9, 0.1, 0.0], prototypes, temperature=10.0, top=3)
    assert [slug for slug, _ in ranked] == ["phones", "keys", "bags-luggage"]
    assert sum(score for _, score in ranked) == pytest.approx(1.0)
    assert ranked[0][1] > 0.9


def test_hotel_categories_leave_out_pets() -> None:
    assert "pets" not in IMAGE_PROMPTS and "pets" not in TEXT_PROTOTYPES
    assert set(IMAGE_PROMPTS) == set(TEXT_PROTOTYPES)


@pytest.mark.parametrize(
    ("title", "expected"),
    [
        ("Passeport", "documents-cards"),
        ("جواز سفر", "documents-cards"),
        ("Chargeur d'ordinateur portable", "electronics"),
        ("laptop charger", "electronics"),
        ("Ordinateur portable HP", "laptops-tablets"),
        ("Clé USB noire", "electronics"),
        ("Clés de voiture", "keys"),
        ("المفاتيح", "keys"),
        ("Sac à dos orange", "bags-luggage"),
        ("Lunettes de soleil", "other"),
        ("ساعة يد", "jewelry-watches"),
        ("Veste en jean", "clothing"),
    ],
)
def test_lexicon_names_the_head_noun(title: str, expected: str) -> None:
    assert keyword_categories(title)[0] == expected


def test_lexicon_ignores_unknown_words_and_covers_every_category() -> None:
    assert keyword_categories("Objet bizarre") == []
    assert set(KEYWORDS) == set(TEXT_PROTOTYPES)


def test_blend_puts_the_head_first() -> None:
    model = {"laptops-tablets": 0.8, "electronics": 0.1, "phones": 0.1}
    ranked = blend(["electronics", "laptops-tablets"], model)
    assert ranked[0][0] == "electronics"
    assert sum(score for _, score in blend([], model)) == pytest.approx(1.0)


# --- Migration parity ----------------------------------------------------------------------


def _migration():
    path = Path(__file__).resolve().parents[1] / "alembic" / "versions" / "0011_sabtou_hotels.py"
    spec = importlib.util.spec_from_file_location("migration_0011", path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def test_migration_value_sets_match_the_models() -> None:
    m = _migration()
    pairs = {
        "HOTEL_STATUSES": core.HOTEL_STATUSES,
        "MEMBER_ROLES": core.MEMBER_ROLES,
        "HOTEL_AREAS": core.HOTEL_AREAS,
        "FOUND_ITEM_STATUSES": core.FOUND_ITEM_STATUSES,
        "DISPOSAL_METHODS": core.DISPOSAL_METHODS,
        "REQUEST_STATUSES": core.REQUEST_STATUSES,
        "DECLINE_REASONS": core.DECLINE_REASONS,
        "CANDIDATE_STATUSES": core.CANDIDATE_STATUSES,
        "RETURN_METHODS": core.RETURN_METHODS,
        "RETURN_STATUSES": core.RETURN_STATUSES,
        "RETURN_CANCEL_REASONS": core.RETURN_CANCEL_REASONS,
        "DELIVERY_MODES": core.DELIVERY_MODES,
        "HANDOVER_MODES": core.HANDOVER_MODES,
        "SHIPMENT_STATUSES": core.SHIPMENT_STATUSES,
        "MONEY_METHODS": core.MONEY_METHODS,
        "REQUEST_EVENT_TYPES": core.REQUEST_EVENT_TYPES,
        "ACTOR_KINDS": core.ACTOR_KINDS,
        "PAYMENT_STATUSES": PAYMENT_STATUS_VALUES,
        "PAYMENT_PURPOSES": PAYMENT_PURPOSE_VALUES,
        "NOTIFICATION_TYPES": NOTIFICATION_TYPE_VALUES,
        "ADMIN_ACTIONS": ADMIN_ACTION_VALUES,
    }
    for name, model_values in pairs.items():
        assert set(getattr(m, name)) == set(model_values), name
    assert set(m.TARGET_TYPES) == set(ADMIN_TARGET_VALUES)
