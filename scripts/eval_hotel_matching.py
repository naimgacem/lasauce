"""Measure Sabtou Hotels' matching on a fixed test set, with the real engine.

The register (30 items) and the guest requests (30, of which 6 ask for an
object the hotel does not have) were written by the team on 14 December 2026,
before the first run, to look like a busy hotel register: look-alike objects
(three black wallets, two pairs of glasses, two gold rings, two chargers…),
items found before, during and after the stays, and requests in French, Arabic
and English. They are a controlled test, not real guests.

Every request is scored against every item exactly as the worker does it:
`_request_document` and `build_document` build the texts, the production
models encode texts and photographs, and `score_candidate` gives the
confidence. Items under 35 % are dropped and the best eight are shown to the
staff, as in `process_hotel_request`.

The requests are split before the first run into two halves (`dev`, `test`),
so that any change to the scoring can be tuned on `dev` and judged on `test`.

Runs inside the worker image, without a database:

    docker compose run --rm --no-deps \
      -v "<repo>/scripts:/eval:ro" -v "<repo>/backend/app:/app/app:ro" \
      worker python /eval/eval_hotel_matching.py
"""

from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path
from types import SimpleNamespace

from app.ml.image import encode_images
from app.ml.text import build_document, encode
from app.workers.hotel_jobs import (
    MIN_CONFIDENCE,
    NOTIFY_CONFIDENCE,
    TOP_CANDIDATES,
    _cos,
    _request_document,
    score_candidate,
)

PHOTOS = Path(__file__).parent / "demo-data" / "photos"
TODAY = dt.date(2026, 12, 14)

CATEGORY_NAMES = {
    "electronics": "Electronics", "phones": "Phones", "laptops-tablets": "Laptops & Tablets",
    "wallets-purses": "Wallets & Purses", "keys": "Keys", "bags-luggage": "Bags & Luggage",
    "jewelry-watches": "Jewelry & Watches", "documents-cards": "Documents & Cards",
    "clothing": "Clothing", "other": "Other",
}

# key: (title, description, area, room, found days ago, photo, category, colour, brand)
ITEMS = {
    "I01": ("Portefeuille noir", "Portefeuille en cuir noir avec des cartes, trouvé sur le bureau.",
            "room", "108", 6, "wallet-black-1", "wallets-purses", "noir", None),
    "I02": ("Porte-monnaie noir", "Petit porte-monnaie à fermeture éclair, quelques pièces.",
            "lobby", None, 15, "coin-purse-black", "wallets-purses", "noir", None),
    "I03": ("Porte-cartes noir", "Porte-cartes fin en cuir, vide.",
            "restaurant", None, 4, "cardholder-black", "wallets-purses", "noir", None),
    "I04": ("Écouteurs sans fil blancs", "Boîtier blanc avec deux écouteurs, sur la table de nuit.",
            "room", "214", 3, "airpods-with-case", "electronics", "blanc", "Apple"),
    "I05": ("Écouteurs filaires blancs", "Écouteurs blancs avec câble et micro.",
            "meeting_room", None, 9, "earphones-white", "electronics", "blanc", None),
    "I06": ("Casque audio noir", "Casque arceau noir et marron.",
            "lobby", None, 7, "headphones-black-brown", "electronics", "noir", None),
    "I07": ("Chargeur d'ordinateur portable", "Chargeur avec câble, trouvé en salle de réunion B.",
            "meeting_room", None, 5, "charger-laptop", "electronics", "noir", "HP"),
    "I08": ("Batterie externe noire", "Power bank noire, 10 000 mAh.",
            "room", "305", 2, "powerbank-black", "electronics", "noir", None),
    "I09": ("Ordinateur portable HP", "PC portable gris dans une housse.",
            "meeting_room", None, 7, "laptop-hp", "laptops-tablets", "gris", "HP"),
    "I10": ("Petit ordinateur portable noir", "Mini PC noir.",
            "restaurant", None, 20, "netbook-black", "laptops-tablets", "noir", None),
    "I11": ("Téléphone Samsung blanc", "Smartphone blanc, écran verrouillé.",
            "room", "112", 2, "samsung-white", "phones", "blanc", "Samsung"),
    "I12": ("iPhone noir écran fissuré", "iPhone noir, l'écran est fissuré dans un coin.",
            "pool", None, 8, "iphone-cracked", "phones", "noir", "Apple"),
    "I13": ("Montre connectée", "Montre connectée noire.",
            "room", "220", 11, "smartwatch-samsung", "jewelry-watches", "noir", "Samsung"),
    "I14": ("Montre en acier", "Montre homme, bracelet en métal.",
            "pool", None, 9, "watch-steel", "jewelry-watches", "argent", None),
    "I15": ("Bague en or gravée", "Alliance en or, gravure à l'intérieur.",
            "bathroom", "312", 5, "ring-gold-engraved", "jewelry-watches", "doré", None),
    "I16": ("Bague en or avec pierres", "Bague dorée sertie de petites pierres.",
            "restaurant", None, 14, "ring-gold-stones", "jewelry-watches", "doré", None),
    "I17": ("Bracelet argenté avec perles", "Bracelet fin en argent et perles blanches.",
            "pool", None, 3, "bracelet-silver-pearls", "jewelry-watches", "argent", None),
    "I18": ("Lunettes de soleil noires", "Lunettes de soleil, monture noire.",
            "pool", None, 12, "glasses-black-table", "other", "noir", None),
    "I19": ("Lunettes de vue", "Lunettes de vue à monture noire.",
            "room", "118", 4, "glasses-black-magazine", "other", "noir", None),
    "I20": ("Trousseau de clés avec étiquettes", "Plusieurs clés avec des étiquettes de couleur.",
            "parking", None, 4, "keys-tags", "keys", None, None),
    "I21": ("Clé de voiture noire", "Clé de voiture avec télécommande.",
            "lobby", None, 10, "carkey-black", "keys", "noir", None),
    "I22": ("Deux clés dorées", "Deux clés en laiton sur un anneau.",
            "room", "207", 4, "keys-two", "keys", "doré", None),
    "I23": ("Sac à dos orange", "Sac à dos orange vif.",
            "restaurant", None, 3, "backpack-orange", "bags-luggage", "orange", None),
    "I24": ("Sac à main rouge", "Sac à main rouge en simili cuir.",
            "lobby", None, 5, "handbag-red", "bags-luggage", "rouge", None),
    "I25": ("Sac à main beige", "Sac à main couleur crème.",
            "restaurant", None, 18, "handbag-cream", "bags-luggage", "beige", None),
    "I26": ("Écharpe rouge en laine", "Écharpe rouge.",
            "lobby", None, 40, "scarf-red", "clothing", "rouge", None),
    "I27": ("Passeport", "Passeport vert algérien trouvé dans le hall.",
            "lobby", None, 3, None, "documents-cards", "vert", None),
    "I28": ("Clé USB noire", "Clé USB noire avec cordon.",
            "meeting_room", None, 7, "usb-black-lanyard", "electronics", "noir", None),
    "I29": ("قارورة ماء قابلة لإعادة الاستعمال", "قارورة معدنية وجدت قرب المسبح.",
            "pool", None, 2, "bottle-reusable", "other", None, None),
    "I30": ("Bracelet connecté orange", "Bracelet de sport orange.",
            "room", "203", 6, "fitness-band-orange", "electronics", "orange", None),
}

# key: (target item or None, check-in days ago, check-out days ago, room, area,
#       title, description, category, colour, brand, photo)
REQUESTS = {
    "R01": ("I01", 9, 5, "108", "room", "Portefeuille noir",
            "J'ai oublié mon portefeuille noir dans la chambre 108, avec ma carte bancaire.",
            "wallets-purses", "noir", None, "wallet-black-2"),
    "R02": ("I04", 5, 2, "214", "room", "سماعات لاسلكية بيضاء",
            "نسيت سماعاتي البيضاء في علبتها على الطاولة بجانب السرير.",
            None, None, None, "airpods-case-open"),
    "R03": ("I07", 7, 4, None, "meeting_room", "Laptop charger",
            "I left my HP laptop charger in the meeting room after the conference.",
            None, None, "HP", None),
    "R04": ("I15", 7, 5, "312", "bathroom", "Alliance en or",
            "Alliance en or jaune retirée dans la salle de bain avant la douche.",
            "jewelry-watches", None, None, None),
    "R05": ("I12", 10, 7, None, "pool", "هاتف آيفون أسود",
            "ضاع هاتفي آيفون الأسود قرب المسبح، الشاشة مكسورة.",
            None, None, "Apple", None),
    "R06": ("I23", 5, 2, None, "restaurant", "Sac à dos orange",
            "Sac à dos orange oublié sous la table au petit-déjeuner.",
            None, None, None, None),
    "R07": ("I14", 11, 8, None, "pool", "Steel watch",
            "Men's steel watch with a metal strap, left on a sunbed by the pool.",
            None, None, None, None),
    "R08": ("I20", 6, 3, None, "parking", "مفاتيح",
            "حلقة فيها عدة مفاتيح عليها ملصقات ملونة، ضاعت في موقف السيارات.",
            "keys", None, None, None),
    "R09": ("I11", 4, 1, "112", "room", "Téléphone Samsung blanc",
            "Mon Samsung Galaxy blanc est resté dans la chambre.",
            "phones", None, "Samsung", None),
    "R10": ("I09", 9, 6, None, "meeting_room", "HP laptop",
            "Grey HP laptop in a sleeve, forgotten in the meeting room.",
            None, None, None, None),
    "R11": ("I18", 14, 11, None, "pool", "نظارة شمسية سوداء",
            "نسيت نظارتي الشمسية السوداء عند المسبح.",
            None, None, None, None),
    "R12": ("I19", 6, 3, "118", "room", "Lunettes de vue",
            "Mes lunettes de vue à monture noire, oubliées sur le bureau de la chambre.",
            None, None, None, None),
    "R13": ("I27", 5, 2, None, "lobby", "جواز سفر",
            "ضاع جواز سفري الأخضر في بهو الفندق.",
            "documents-cards", None, None, None),
    "R14": ("I24", 7, 4, None, "lobby", "Sac à main rouge",
            "Sac à main rouge laissé sur un fauteuil du hall.",
            None, "rouge", None, None),
    "R15": ("I17", 5, 2, None, "pool", "Silver bracelet",
            "Thin silver bracelet with small white pearls, lost near the pool.",
            None, None, None, None),
    "R16": ("I13", 13, 10, "220", "room", "ساعة ذكية سامسونغ",
            "ساعتي الذكية السوداء من سامسونغ بقيت في الغرفة.",
            None, None, "Samsung", None),
    "R17": ("I08", 4, 2, "305", "room", "Batterie externe",
            "Ma batterie externe noire est restée branchée dans la chambre 305.",
            None, None, None, None),
    "R18": ("I06", 9, 6, None, "lobby", "Black headphones",
            "Over-ear black and brown headphones left in the lobby.",
            None, None, None, None),
    "R19": ("I16", 16, 13, None, "restaurant", "خاتم ذهبي بأحجار",
            "خاتم ذهبي فيه أحجار صغيرة، ضاع في المطعم.",
            None, None, None, None),
    "R20": ("I21", 12, 9, None, "lobby", "Clé de voiture",
            "Clé de voiture noire avec télécommande, perdue à l'accueil.",
            "keys", None, None, None),
    "R21": ("I28", 9, 6, None, "meeting_room", "USB stick",
            "Black USB flash drive on a lanyard, left in the meeting room.",
            None, None, None, None),
    "R22": ("I29", 4, 1, None, "pool", "قارورة ماء معدنية",
            "نسيت قارورة الماء المعدنية قرب المسبح.",
            None, None, None, None),
    "R23": ("I22", 8, 5, "207", "room", "Deux clés",
            "Deux petites clés dorées sur un anneau, oubliées dans la chambre 207.",
            None, None, None, None),
    "R24": ("I30", 8, 5, "230", "room", "Orange fitness band",
            "Orange sports band left in my room.",
            None, None, None, None),
    # Requests for objects the hotel does not have.
    "R25": (None, 6, 3, None, "lobby", "Veste en cuir marron",
            "Veste marron laissée sur un fauteuil du hall.", None, None, None, None),
    "R26": (None, 5, 2, None, "lobby", "حقيبة سفر زرقاء",
            "حقيبة سفر زرقاء كبيرة بعجلات.", None, None, None, None),
    "R27": (None, 7, 4, None, "lobby", "Blue umbrella",
            "Folding blue umbrella left at the entrance.", None, None, None, None),
    "R28": (None, 6, 3, None, "restaurant", "Tablette iPad",
            "iPad gris dans une coque rose, oublié au restaurant.", None, None, None, None),
    "R29": (None, 6, 4, "101", "bathroom", "قلادة ذهبية",
            "قلادة ذهبية رفيعة ضاعت في الحمام.", None, None, None, None),
    "R30": (None, 5, 2, "150", "room", "Brown leather belt",
            "Brown leather belt left in room 150.", None, None, None, None),
}

LANG = {k: ("ar" if any("؀" <= c <= "ۿ" for c in v[5]) else
            "en" if k in {"R03", "R07", "R10", "R15", "R18", "R21", "R24", "R27", "R30"} else "fr")
        for k, v in REQUESTS.items()}
# Fixed before the first run: odd numbers tune, even numbers judge.
SPLIT = {k: ("dev" if int(k[1:]) % 2 else "test") for k in REQUESTS}


def _photo_vector(name: str | None):
    if not name:
        return None
    return encode_images([(PHOTOS / f"{name}.jpg").read_bytes()])[0]


def main() -> None:
    items = {}
    for key, (title, desc, area, room, ago, photo, cat, color, brand) in ITEMS.items():
        found = dt.datetime.combine(TODAY - dt.timedelta(days=ago), dt.time(11, 0))
        item = SimpleNamespace(
            title=title, description=desc, found_area=area, room_number=room,
            found_at=found.replace(tzinfo=dt.timezone.utc), category_id=cat,
            category=SimpleNamespace(name=CATEGORY_NAMES[cat]) if cat else None,
            color=color, brand=brand,
        )
        items[key] = item
    item_vectors = dict(zip(items, encode([build_document(i) for i in items.values()])))
    item_photos = {k: _photo_vector(ITEMS[k][5]) for k in items}

    rows = []
    for key, (target, cin, cout, room, area, title, desc, cat, color, brand, photo) in REQUESTS.items():
        req = SimpleNamespace(
            check_in=TODAY - dt.timedelta(days=cin), check_out=TODAY - dt.timedelta(days=cout),
            room_number=room, area=area, title=title, description=desc,
            category_id=cat, color=color, brand=brand,
        )
        vector = encode([_request_document(req)])[0]
        req_photo = _photo_vector(photo)
        scored = []
        for ikey, item in items.items():
            text_sim = _cos(vector, item_vectors[ikey])
            image_sim = None
            if req_photo is not None and item_photos[ikey] is not None:
                image_sim = _cos(req_photo, item_photos[ikey])
            confidence, _, _ = score_candidate(req, item, text_sim, image_sim)
            if confidence >= MIN_CONFIDENCE:
                scored.append((confidence, ikey))
        scored.sort(key=lambda r: -r[0])
        shown = scored[:TOP_CANDIDATES]
        ranks = [i for i, (_, ikey) in enumerate(shown, 1) if ikey == target]
        rows.append({
            "request": key, "lang": LANG[key], "split": SPLIT[key], "target": target,
            "rank": ranks[0] if ranks else None,
            "target_conf": next((c for c, k in shown if k == target), None),
            "top": [(k, round(c, 3)) for c, k in shown[:3]],
            "alert": bool(shown) and shown[0][0] >= NOTIFY_CONFIDENCE,
        })

    def summary(subset):
        with_target = [r for r in subset if r["target"]]
        without = [r for r in subset if not r["target"]]
        n = len(with_target)
        return {
            "requests_with_object": n,
            "first": sum(r["rank"] == 1 for r in with_target),
            "top3": sum(r["rank"] is not None and r["rank"] <= 3 for r in with_target),
            "shown_top8": sum(r["rank"] is not None for r in with_target),
            "correct_alerts": sum(r["rank"] == 1 and r["alert"] for r in with_target),
            "wrong_alerts": sum(r["rank"] != 1 and r["alert"] for r in with_target),
            "requests_without_object": len(without),
            "false_alerts_without_object": sum(r["alert"] for r in without),
            "nothing_shown_without_object": sum(not r["top"] for r in without),
        }

    out = {
        "all": summary(rows),
        "by_language": {lang: summary([r for r in rows if r["lang"] == lang]) for lang in ("fr", "ar", "en")},
        "by_split": {s: summary([r for r in rows if r["split"] == s]) for s in ("dev", "test")},
        "rows": rows,
    }
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
