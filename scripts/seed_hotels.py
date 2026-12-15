"""Fill a running Sabtou stack with Sabtou Hotels demo data, through the real API.

    python scripts/seed_hotels.py                 # add the hotels demo
    python scripts/seed_hotels.py --wipe-hotels   # first delete every hotel,
                                                  # register, request and return

Needs the demo accounts of seed_demo.py (amira, yacine, sofiane, karim...) and
the admin's password in SEED_ADMIN_PASSWORD (it is never stored here: the
repository is public). Photos come from scripts/demo-data/photos when present.

What it creates (both hotels are fictional):
  - "Hôtel Les Jardins de Sabtou", Oran, verified: owner amira, staff yacine;
    ten register items, some past their deadline;
  - eight guest requests in every state: open (one in Arabic), still looking,
    declined, approved and waiting for the guest's choice, collected through a
    named person, a courier parcel in transit, and one delivered (its 150 DZD
    share shows on the hotel's earnings page);
  - "Sabtou Lodge Bouira", still waiting for verification, with three items, so
    the admin's verification queue is not empty.

Payment and courier are the prototype's simulated ones; nothing real is paid.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHOTOS = Path(__file__).resolve().parent / "demo-data" / "photos"
API = os.environ.get("SEED_API_URL", "http://localhost:8000/api/v1")
PG_USER = os.environ.get("POSTGRES_USER", "lf")
PG_DB = os.environ.get("POSTGRES_DB", "lostfound")
PASSWORD = os.environ.get("SEED_PASSWORD", "Sabtou2026")
ADMIN_EMAIL = os.environ.get("SEED_ADMIN_EMAIL", "admin@sabtou.dz")
TODAY = dt.date.today()

HOTELS = [
    {
        "owner": "amira@sabtou.dz",
        "staff": ["yacine@sabtou.dz"],
        "verify": True,
        "apply": {
            "name": "Hôtel Les Jardins de Sabtou",
            "wilaya_code": 31,
            "city": "Oran",
            "address": "12 boulevard du Front de Mer, Oran",
            "phone": "+213 41 00 00 00",
            "email": "reception@example.com",
            "stars": 4,
            "legal_name": "SARL Jardins de Sabtou (fictive)",
            "registration_number": "00/00-0000000B00",
        },
        "settings": {"payout_method": "ccp", "payout_account": "0000000000 00"},
        "items": [
            ("earbuds", "Écouteurs sans fil blancs", "room", "214", 2, "airpods-with-case.jpg",
             {"location_detail": "Table de nuit", "storage_location": "Coffre du bureau"}),
            ("watch", "Montre en acier", "pool", None, 9, "watch-steel.jpg",
             {"is_valuable": True, "storage_location": "Coffre du bureau"}),
            ("charger", "Chargeur d'ordinateur portable", "meeting_room", None, 58, "charger-laptop.jpg",
             {"brand": "HP", "storage_location": "Étagère B"}),
            ("passport", "Passeport", "lobby", None, 65, None,
             {"is_document": True, "description": "Passeport vert, trouvé sur un fauteuil du hall."}),
            ("backpack", "Sac à dos orange", "restaurant", None, 3, "backpack-orange.jpg",
             {"storage_location": "Bagagerie"}),
            ("glasses", "Lunettes de soleil noires", "pool", None, 12, "glasses-black-table.jpg",
             {"storage_location": "Étagère A"}),
            ("wallet", "Portefeuille noir", "room", "108", 6, "wallet-black-1.jpg",
             {"is_cash": False, "storage_location": "Coffre du bureau"}),
            ("scarf", "Écharpe rouge en laine", "lobby", None, 40, "scarf-red.jpg",
             {"storage_location": "Étagère A"}),
            ("keys", "Trousseau de clés avec étiquettes", "parking", None, 4, "keys-tags.jpg",
             {"storage_location": "Réception, tiroir 2"}),
            ("laptop", "Ordinateur portable HP", "meeting_room", None, 7, "laptop-hp.jpg",
             {"is_valuable": True, "storage_location": "Coffre du bureau"}),
        ],
        "requests": [
            {"key": "earbuds-open", "outcome": "open", "photo": "airpods-case-open.jpg",
             "body": {"check_in": -5, "check_out": -2, "room_number": "214", "booking_name": "Nadia Belkacem",
                      "area": "room", "title": "Écouteurs sans fil blancs",
                      "description": "Mes écouteurs blancs dans leur boîtier, oubliés sur la table de nuit le jour du départ.",
                      "secret_detail": "Un petit autocollant bleu à l'intérieur du couvercle", "id_number": "1001456719",
                      "guest_email": "nadia@example.com"}},
            {"key": "watch-delivered", "outcome": "delivered", "item": "watch", "photo": "watch-wrist.jpg",
             "courier": {"delivery_mode": "home", "wilaya_code": 16, "commune": "Bab Ezzouar",
                         "address": "Cité 5 Juillet, bâtiment 12", "recipient_name": "Karim Haddad"},
             "body": {"check_in": -12, "check_out": -9, "booking_name": "Karim Haddad", "area": "pool",
                      "title": "Montre en acier",
                      "description": "Montre homme en acier, bracelet métal, laissée près de la piscine.",
                      "secret_detail": "Gravure « K.H. 2019 » au dos", "id_number": "1002456729", "guest_email": "karim@example.com"}},
            {"key": "backpack-collected", "outcome": "collected", "item": "backpack", "proxy": "Yacine Ouali",
             "photo": "backpack-patterned.jpg",
             "body": {"check_in": -5, "check_out": -3, "booking_name": "Lina Ouali", "area": "restaurant",
                      "title": "Sac à dos orange",
                      "description": "Sac à dos orange vif avec une gourde, oublié sous la table au petit-déjeuner.",
                      "secret_detail": "Un porte-clés en forme de chameau", "id_number": "1003456739", "guest_email": "lina@example.com"}},
            {"key": "charger-ar", "outcome": "open", "locale": "ar",
             "body": {"check_in": -10, "check_out": -6, "room_number": "305", "booking_name": "سامي بن علي",
                      "area": "room", "title": "شاحن حاسوب", "description": "شاحن حاسوب محمول أسود نسيته في الغرفة.",
                      "secret_detail": "شريط لاصق أحمر على الكابل", "id_number": "1004456749", "guest_email": "sami@example.com"}},
            {"key": "wallet-transit", "outcome": "in_transit", "item": "wallet", "photo": "wallet-black-2.jpg",
             "courier": {"delivery_mode": "stopdesk", "wilaya_code": 25, "commune": "Constantine",
                         "recipient_name": "Meriem Saidi"},
             "body": {"check_in": -8, "check_out": -5, "room_number": "108", "booking_name": "Meriem Saidi",
                      "area": "room", "title": "Portefeuille noir en cuir",
                      "description": "Portefeuille noir avec ma carte de bibliothèque, oublié dans la chambre 108.",
                      "secret_detail": "Une photo de mon chat dans la poche intérieure", "id_number": "1005456759",
                      "guest_email": "meriem@example.com"}},
            {"key": "ring-waiting", "outcome": "waiting",
             "body": {"check_in": -6, "check_out": -4, "room_number": "312", "booking_name": "Anis Benmoussa",
                      "area": "bathroom", "title": "Bague en or",
                      "description": "Alliance en or jaune, retirée dans la salle de bain avant la douche.",
                      "secret_detail": "Une date gravée à l'intérieur", "id_number": "1006456769", "guest_email": "anis@example.com"}},
            {"key": "jacket-declined", "outcome": "declined",
             "body": {"check_in": -20, "check_out": -18, "booking_name": "Walid Saadi", "area": "lobby",
                      "title": "Veste en cuir marron",
                      "description": "Veste en cuir marron laissée sur un fauteuil du hall.",
                      "secret_detail": "Un ticket de métro dans la poche gauche", "id_number": "1007456779", "guest_email": "walid@example.com"}},
            {"key": "keys-choice", "outcome": "awaiting_choice", "item": "keys",
             "body": {"check_in": -6, "check_out": -3, "booking_name": "Hichem Zerrouki", "area": "parking",
                      "title": "Clés de voiture et de maison",
                      "description": "Un trousseau avec une clé de voiture et des étiquettes de couleur, perdu au parking.",
                      "secret_detail": "Une étiquette verte marquée « garage »", "id_number": "1008456789", "guest_email": "hichem@example.com"}},
        ],
    },
    {
        "owner": "sofiane@sabtou.dz",
        "staff": ["karim@sabtou.dz"],
        "verify": False,
        "apply": {
            "name": "Sabtou Lodge Bouira",
            "wilaya_code": 10,
            "city": "Bouira",
            "address": "Route de l'Université, Bouira",
            "phone": "+213 26 00 00 00",
            "stars": 3,
            "legal_name": "EURL Sabtou Lodge (fictive)",
            "registration_number": "00/00-0000000B01",
        },
        "items": [
            ("phone", "Téléphone Samsung blanc", "room", "12", 2, "samsung-white.jpg", {}),
            ("bottle", "Gourde réutilisable", "restaurant", None, 5, "bottle-reusable.jpg", {}),
            ("cardholder", "Porte-cartes noir", "lobby", None, 1, "cardholder-black.jpg", {}),
        ],
        "requests": [],
    },
]


# --- HTTP -------------------------------------------------------------------------


def call(method: str, path: str, body=None, token: str | None = None, headers=None, ok=(200, 201, 204)):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{API}{path}", data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        if e.code in ok:
            return None
        raise RuntimeError(f"{method} {path} -> {e.code}: {e.read()[:300]!r}") from None


def upload(path: str, photo: Path, token: str | None = None, headers=None) -> None:
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"files\"; "
        f"filename=\"{photo.name}\"\r\nContent-Type: image/jpeg\r\n\r\n"
    ).encode() + photo.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(f"{API}{path}", data=body, method="POST")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    with urllib.request.urlopen(req, timeout=120):
        pass


def login(email: str, password: str) -> str:
    return call("POST", "/auth/login", {"email": email, "password": password})["access_token"]


def psql(sql: str) -> str:
    cmd = ["docker", "compose", "exec", "-T", "postgres", "psql", "-v", "ON_ERROR_STOP=1", "-q",
           "-U", PG_USER, "-d", PG_DB]
    res = subprocess.run(cmd, cwd=ROOT, input=sql, capture_output=True, text=True, encoding="utf-8")
    if res.returncode != 0:
        raise RuntimeError(res.stderr.strip())
    return res.stdout


def wipe_hotels() -> None:
    """Delete every hotel row. Leaves the public demo data untouched.

    Photo files stay in the media volume (they are unreachable without their
    rows); a full `seed_demo.py --wipe` empties the volume.
    """
    psql("""
        BEGIN;
        DELETE FROM payment_refunds WHERE payment_id IN (SELECT id FROM payments WHERE purpose = 'hotel_return');
        DELETE FROM payments WHERE purpose = 'hotel_return';
        DELETE FROM notifications WHERE hotel_id IS NOT NULL OR hotel_request_id IS NOT NULL;
        DELETE FROM admin_actions WHERE target_type IN ('hotel', 'hotel_return');
        DELETE FROM hotel_shipments;
        DELETE FROM hotel_returns;
        DELETE FROM hotel_payouts;
        DELETE FROM hotel_match_candidates;
        DELETE FROM hotel_request_events;
        DELETE FROM hotel_request_images;
        DELETE FROM hotel_requests;
        DELETE FROM hotel_found_item_images;
        DELETE FROM hotel_found_items;
        DELETE FROM hotel_members;
        DELETE FROM hotels;
        COMMIT;
    """)
    print("wiped: hotels, registers, requests, returns and their payments")


def ago(days: float) -> str:
    moment = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days, hours=3)
    return moment.isoformat()


def wait_matched(hotel_id: str, token: str, timeout: int = 180) -> None:
    deadline = time.time() + timeout
    while time.time() < deadline:
        rows = call("GET", f"/staff/hotels/{hotel_id}/requests", token=token)["items"]
        pending = []
        for r in rows:
            full = call("GET", f"/staff/hotels/{hotel_id}/requests/{r['id']}", token=token)
            if full["processing_status"] in ("pending", "embedding"):
                pending.append(r["reference"])
        if not pending:
            return
        time.sleep(3)
    print(f"warning: still matching after {timeout}s; continuing")


def seed(admin_password: str) -> None:
    admin = login(ADMIN_EMAIL, admin_password)
    for spec in HOTELS:
        owner = login(spec["owner"], PASSWORD)
        hotel = call("POST", "/staff/hotels", spec["apply"], token=owner)["hotel"]
        hid = hotel["id"]
        if spec["verify"]:
            call("POST", f"/admin/hotels/{hid}/verify", {}, token=admin)
        if spec.get("settings"):
            call("PATCH", f"/staff/hotels/{hid}", spec["settings"], token=owner)
        for email in spec["staff"]:
            call("POST", f"/staff/hotels/{hid}/members", {"email": email}, token=owner)
        items: dict[str, str] = {}
        for key, title, area, room, days, photo, extra in spec["items"]:
            body = {"title": title, "found_area": area, "found_at": ago(days), **extra}
            if room:
                body["room_number"] = room
            item = call("POST", f"/staff/hotels/{hid}/items", body, token=owner)
            items[key] = item["id"]
            if photo and (PHOTOS / photo).exists():
                upload(f"/staff/hotels/{hid}/items/{item['id']}/images", PHOTOS / photo, token=owner)
        print(f"hotel: {hotel['name']} ({'verified' if spec['verify'] else 'pending'}), {len(items)} items")
        if not spec["requests"]:
            continue

        time.sleep(10)  # let the worker embed the register before the requests arrive
        tokens: dict[str, str] = {}
        for r in spec["requests"]:
            b = dict(r["body"])
            b["check_in"] = (TODAY + dt.timedelta(days=b["check_in"])).isoformat()
            b["check_out"] = (TODAY + dt.timedelta(days=b["check_out"])).isoformat()
            b.setdefault("guest_phone", "+213 555 12 34 56")
            b["guest_locale"] = r.get("locale", "fr")
            sent = call("POST", f"/hotels/{hotel['slug']}/requests", b)
            tokens[r["key"]] = sent["token"]
            if r.get("photo") and (PHOTOS / r["photo"]).exists():
                upload("/guest/request/photos", PHOTOS / r["photo"], headers={"X-Guest-Token": sent["token"]})
        wait_matched(hid, owner)

        by_title = {x["title"]: x["id"] for x in call("GET", f"/staff/hotels/{hid}/requests", token=owner)["items"]}
        links = []
        for r in spec["requests"]:
            rid = by_title[r["body"]["title"]]
            guest = {"X-Guest-Token": tokens[r["key"]]}
            base = f"/staff/hotels/{hid}/requests/{rid}"
            outcome = r["outcome"]
            if outcome == "waiting":
                call("POST", f"{base}/wait", token=owner)
            elif outcome == "declined":
                call("POST", f"{base}/decline", {"reason": "not_found"}, token=owner)
            elif outcome != "open":
                call("POST", f"{base}/approve", {"item_id": items[r["item"]], "ownership_checked": True}, token=owner)
            if outcome == "collected":
                issued = call("POST", "/guest/request/return/pickup",
                              {"method": "proxy", "proxy_name": r["proxy"]}, headers=guest)
                ret = issued["hotel_return"]["id"]
                call("POST", f"/staff/hotels/{hid}/returns/{ret}/verify-pickup",
                     {"code": issued["code"], "collected_by_name": r["proxy"], "id_checked": True}, token=owner)
            elif outcome in ("in_transit", "delivered"):
                courier = {"recipient_phone": "+213 555 98 76 54", **r["courier"]}
                call("POST", "/guest/request/return/courier", courier, headers=guest)
                paid = call("POST", "/guest/request/return/pay", {"method": "edahabia"}, headers=guest)
                call("POST", f"/staff/hotels/{hid}/returns/{paid['id']}/handover", token=owner)
                steps = 1 if outcome == "in_transit" else 3
                for _ in range(steps):
                    call("POST", f"/admin/hotel-returns/{paid['id']}/advance", token=admin)
            links.append((r["key"], outcome, tokens[r["key"]]))
        print(f"requests: {len(links)} ({', '.join(o for _, o, _ in links)})")
        print("guest links (open them in a browser; keep them private):")
        for key, outcome, token in links:
            print(f"  {key:20} {outcome:16} http://localhost:3000/fr/request#t={token}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--wipe-hotels", action="store_true", help="delete all hotel data first")
    args = ap.parse_args()
    admin_password = os.environ.get("SEED_ADMIN_PASSWORD")
    if not admin_password:
        print("set SEED_ADMIN_PASSWORD to the admin's password", file=sys.stderr)
        return 2
    if args.wipe_hotels:
        wipe_hotels()
    seed(admin_password)
    return 0


if __name__ == "__main__":
    sys.exit(main())
