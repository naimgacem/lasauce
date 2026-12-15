"""The guest's ID number on a hotel request: required, and plain characters only."""

from __future__ import annotations

import datetime as dt

import pytest
from pydantic import ValidationError

from app.schemas.hotel_request import RequestCreate

TODAY = dt.date.today()

BASE = {
    "check_in": (TODAY - dt.timedelta(days=5)).isoformat(),
    "check_out": (TODAY - dt.timedelta(days=2)).isoformat(),
    "booking_name": "Nadia Belkacem",
    "title": "Écouteurs blancs",
    "description": "Écouteurs sans fil dans leur boîtier blanc.",
    "secret_detail": "Un autocollant bleu",
    "guest_email": "nadia@example.com",
    "guest_phone": "+213 555 00 00 00",
}


def test_id_number_is_required() -> None:
    with pytest.raises(ValidationError):
        RequestCreate(**BASE)


@pytest.mark.parametrize("number", ["109876543", "AB 1234567", "100990123456789012"])
def test_card_and_passport_numbers_are_accepted(number: str) -> None:
    assert RequestCreate(**BASE, id_number=number).id_number == number


@pytest.mark.parametrize("number", ["123", "<script>", "12345678901234567890123456789012345"])
def test_malformed_numbers_are_refused(number: str) -> None:
    with pytest.raises(ValidationError):
        RequestCreate(**BASE, id_number=number)
