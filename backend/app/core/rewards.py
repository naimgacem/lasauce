"""The Sabtou reward: one fixed thank-you per category, offered by the owner.

Why a fixed scale rather than an amount each owner picks. When two people claim
the same found object, free amounts turn the claim queue into an auction: the
finder is tempted to approve whoever offers more, and a scammer can outbid the
real owner by a few dinars to walk away with a phone worth fifty times the
reward. With one amount per category, every claim on an object carries the
same reward, so money can no longer tip the decision. The finder decides on the
evidence instead (`ClaimService._evidence`), and the reward is paid in hand
only after the object has changed hands.

Sabtou never holds or moves this money. It records the promise, hides it from
the finder until a claim is approved, and records whether it was honoured.

Amounts are whole DZD and live in code, like the credit packs
(`core/pricing.py`): a scale that changes rarely needs a reviewed diff, not an
admin screen. Ladder rationale (Algeria, 2026): enough to repay a finder's trip
across town (a taxi ride, a meal), and far below the value of the object, so
that the reward thanks the finder without becoming a price for it.
"""

from __future__ import annotations

import re

#: Category slug -> reward in whole DZD. Slugs come from `app.db.seed`.
REWARD_SCALE_DZD: dict[str, int] = {
    "phones": 1000,
    "electronics": 1000,
    "laptops-tablets": 2000,
    "jewelry-watches": 1000,
    "wallets-purses": 500,
    "documents-cards": 500,
    "keys": 500,
    "bags-luggage": 500,
    "clothing": 300,
    #  A finder who keeps and feeds an animal does more than one who pockets keys.
    "pets": 2000,
    "other": 500,
}

#: Uncategorised reports, and any category added later without a row above.
DEFAULT_REWARD_DZD = REWARD_SCALE_DZD["other"]


def reward_for(category_slug: str | None) -> int:
    """The reward an owner offers for an object of this category."""
    if category_slug is None:
        return DEFAULT_REWARD_DZD
    return REWARD_SCALE_DZD.get(category_slug, DEFAULT_REWARD_DZD)


# --- Money talk --------------------------------------------------------------
#
# The fixed scale only holds if nobody can bid around it in free text: "forte
# récompense" in a lost report, or "je vous donne 5000 DA" in a claim, rebuilds
# the auction the scale exists to prevent. So claims and lost reports refuse
# (a) any reward word, and (b) an offer to pay together with an amount.
#
# An amount on its own is allowed on purpose. "About 3,000 DA in cash" is a
# normal description of a wallet's contents and a good answer to a verification
# question; refusing it would push owners to describe their things less well.
#
# Arabic script has no reliable word boundaries (prefixes such as و/ب/ال attach
# to the word), so Arabic terms match as substrings; Latin ones use \b.

_REWARD_WORDS = re.compile(
    r"\br[ée]compens\w*"  # récompense, recompense, récompensé
    r"|\breward\w*"
    r"|\bbak?ch[ie]ch\b"
    r"|\b(?:7|h)a?lawa\b|\b7alwa\b"  # Algerian "halawa", the finder's tip
    r"|مكاف[أاإئ][ةه]|مكافء[ةه]"
    r"|جائز[ةه]|جايز[ةه]"
    r"|حلاو[ةه]",
    re.IGNORECASE,
)

_CURRENCY = r"(?:da|dzd|dj|dinars?|دج|د\.?\s?ج|دينار|دنانير)"
#  Algerians often count in centimes and thousands: "100 alf" = 1,000 DA.
_MULTIPLIER = r"(?:k|alf|alef|mille|millions?|ألف|الف|آلاف|مليون|ملايين)"

_AMOUNT = re.compile(
    rf"\d[\d\s.,']*(?:\s*{_CURRENCY}|\s*{_MULTIPLIER})(?![a-z])"
    rf"|\b(?:dzd|da)\s*\d"
    rf"|\b(?:mille|million)\s+dinars?\b"
    rf"|(?:ألف|الف|مليون)\s*(?:دج|دينار)",
    re.IGNORECASE,
)

_OFFER = re.compile(
    # French: je (vous|te) donne/donnerai/offre/paie..., (vais|peux|veux) vous donner
    r"\bje\s+(?:vous\s+|te\s+|t['’]\s*|lui\s+)?"
    r"(?:donne\w*|offr\w*|pai\w*|paye\w*)\b"
    r"|\b(?:vais|peux|veux|suis\s+pr[êe]t\s+[àa])\s+(?:vous|te|t['’])\s*"
    r"(?:donner|offrir|payer|r[ée]compenser)\b"
    # English
    r"|\b(?:give|pay|offer|send)\s+you\b"
    r"|\byou(?:['’]ll|\s+will)\s+get\b"
    # Darja / Arabic, in Arabic script and in Latin "arabizi"
    r"|نعطي(?:ك|لك|كم|لكم)|نمدلك|نمدلكم|نخلص(?:ك|كم)|ندفع(?:لك|لكم)"
    r"|سأعطيك|سأدفع|أعطيك|اعطيك|أدفع\s+لك|ادفع\s+لك"
    r"|\bn3ti(?:k|lek|lk)\b|\bnmed(?:lek|lk)\b|\bnkh[ae]ls(?:ek|k)\b",
    re.IGNORECASE,
)


def mentions_money_offer(text: str | None) -> bool:
    """True when `text` names a reward or offers to pay an amount.

    Used on claim messages and answers, and on lost reports' title and
    description, where the only reward allowed is the fixed one.
    """
    if not text:
        return False
    if _REWARD_WORDS.search(text):
        return True
    return bool(_OFFER.search(text) and _AMOUNT.search(text))
