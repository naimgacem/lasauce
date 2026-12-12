"""Fill a running Sabtou stack with realistic demo data.

    python scripts/seed_demo.py            # add the demo data
    python scripts/seed_demo.py --wipe     # first delete EVERY account, report,
                                           # photo, match, claim and payment

What it does, in order:
  1. (--wipe) empties the database tables, except categories, and the photo folder.
  2. Registers the accounts in scripts/demo-data/demo.json through the API and
     promotes the admin with `python -m app.db.create_admin`.
  3. Posts every report, in date order, with its photo, through the API, so
     validation, the image pipeline and the AI matching all run for real.
  4. Waits until the AI worker has processed every report.
  5. Closes the "recovered" pairs the real way: claim (with the Sabtou reward
     where 'claim_reward' is set), approval, the owner's "I have my object
     back", the finder's "reward received", then the owner's own report.
  6. Opens the 'pending_claims' (two people claiming the same found phone), so
     the claim queue, its evidence and the hidden reward can be shown; then the
     owners of the 'confirmed_matches' unlock and confirm their suggestion.
  7. Backdates the timestamps, so each report shows when it was posted rather
     than the minute the script ran.

Hotels: run scripts/seed_hotels.py afterwards for the Sabtou Hotels demo.

Needs: the stack running (`docker compose up -d`) and Python 3.9+ (standard
library only). Steps 1, 2 (admin), 6 and 7 use `docker compose exec`.

Passwords: every demo user gets the password in demo.json ("Sabtou2026"), or
SEED_PASSWORD if set. The admin password is never stored in the repository
(it is public): it is SEED_ADMIN_PASSWORD if set, otherwise a random one that
is printed at the end. On a server anyone can reach, set both.

Environment overrides: SEED_API_URL (default http://localhost:8000/api/v1),
POSTGRES_USER (lf), POSTGRES_DB (lostfound), COMPOSE_FILE (as docker compose reads it).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(__file__).resolve().parent / "demo-data"
API = os.environ.get("SEED_API_URL", "http://localhost:8000/api/v1")
PG_USER = os.environ.get("POSTGRES_USER", "lf")
PG_DB = os.environ.get("POSTGRES_DB", "lostfound")
TZ = dt.timezone(dt.timedelta(hours=1))  # Algeria, no daylight saving


# --- HTTP -------------------------------------------------------------------

def call(method: str, path: str, body=None, token: str | None = None, ok=(200, 201, 204)):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{API}{path}", data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        if e.code in ok:
            return None
        raise RuntimeError(f"{method} {path} -> {e.code}: {e.read()[:300]!r}") from None


def upload(item_id: str, token: str, photo: Path) -> None:
    boundary = uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"files\"; "
        f"filename=\"{photo.name}\"\r\nContent-Type: image/jpeg\r\n\r\n"
    ).encode() + photo.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(f"{API}/items/{item_id}/images", data=body, method="POST")
    req.add_header("Content-Type", f"multipart/form-data; boundary={boundary}")
    req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=120):
        pass


# --- docker compose -----------------------------------------------------------

def compose(*args: str, stdin: str | None = None) -> str:
    cmd = ["docker", "compose", *args]
    res = subprocess.run(cmd, cwd=ROOT, input=stdin, capture_output=True, text=True, encoding="utf-8")
    if res.returncode != 0:
        raise RuntimeError(f"{' '.join(cmd)} failed:\n{res.stderr.strip()}")
    return res.stdout


def psql(sql: str) -> str:
    return compose("exec", "-T", "postgres", "psql", "-v", "ON_ERROR_STOP=1", "-q",
                   "-U", PG_USER, "-d", PG_DB, stdin=sql)


def wipe() -> None:
    psql("""
        TRUNCATE users, items, item_images, matches, match_feedback, match_unlocks,
                 claims, notifications, payments, credit_ledger, refresh_tokens,
                 admin_actions, hotels, hotel_payouts, payment_refunds
                 RESTART IDENTITY CASCADE;
    """)
    compose("exec", "-T", "api", "sh", "-c", "rm -rf /app/media/* /app/media/.[!.]* 2>/dev/null; true")
    compose("exec", "-T", "redis", "redis-cli", "FLUSHDB")
    print("wiped: accounts, reports, photos, matches, claims, payments, notifications, audit log")


# --- seeding ------------------------------------------------------------------

def local(ts: str) -> dt.datetime:
    return dt.datetime.fromisoformat(ts).replace(tzinfo=TZ)


def sql_ts(d: dt.datetime) -> str:
    return f"'{d.isoformat()}'::timestamptz"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--wipe", action="store_true", help="delete all existing data first")
    ap.add_argument("--yes", action="store_true", help="do not ask for confirmation before --wipe")
    args = ap.parse_args()
    # Titles are in Arabic too; a Windows console would otherwise refuse them.
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    demo = json.loads((DATA / "demo.json").read_text(encoding="utf-8"))
    password = os.environ.get("SEED_PASSWORD") or demo["password"]
    admin_password = os.environ.get("SEED_ADMIN_PASSWORD") or secrets.token_urlsafe(12)

    if args.wipe:
        if not args.yes and input("Delete ALL accounts, reports and photos? Type yes: ").strip() != "yes":
            print("cancelled")
            return 1
        wipe()

    # 1. Accounts
    users = {a["key"]: a for a in demo["accounts"]}
    admin = demo["admin"]
    for a in [*demo["accounts"], admin]:
        pw = admin_password if a is admin else password
        call("POST", "/auth/register", {"email": a["email"], "password": pw, "full_name": a["full_name"]}, ok=(409,))
    compose("exec", "-T", "api", "python", "-m", "app.db.create_admin", admin["email"])
    tokens = {k: call("POST", "/auth/login", {"email": a["email"], "password": password})["access_token"]
              for k, a in users.items()}
    print(f"accounts: {len(users)} users + admin {admin['email']}")

    # 2. Reports, oldest first
    cats = {c["slug"]: c["id"] for c in call("GET", "/categories")}
    reports = sorted(demo["reports"], key=lambda r: r["at"])
    for r in reports:
        item = call("POST", "/items", {
            "type": r["type"], "title": r["title"], "description": r["description"],
            "category_id": cats[r["category"]], "color": r.get("color"), "brand": r.get("brand"),
            "location_text": r.get("location"), "wilaya_code": r["wilaya"],
            "lost_or_found_at": local(r["at"]).isoformat(), "claim_questions": r.get("questions", []),
            # A yes/no: the amount comes from the category (backend/app/core/rewards.py).
            "reward_offered": bool(r.get("reward")),
        }, token=tokens[r["user"]])
        r["id"] = item["id"]
        if r.get("photo"):
            upload(item["id"], tokens[r["user"]], DATA / "photos" / f"{r['photo']}.jpg")
        print(f"  {r['type']:5} {r['at'][:10]}  {r['title'][:60]}")
    print(f"reports: {len(reports)} posted")

    # 3. Wait for the AI worker
    pending = {r["id"] for r in reports}
    deadline = time.time() + 900
    while pending and time.time() < deadline:
        for item_id in list(pending):
            if call("GET", f"/items/{item_id}")["processing_status"] in ("ready", "failed"):
                pending.discard(item_id)
        if pending:
            print(f"  waiting for the AI worker: {len(pending)} reports left")
            time.sleep(5)
    if pending:
        print(f"warning: {len(pending)} reports still processing; continuing")

    # 4. Recovered pairs: the owner claims the found report, the finder approves,
    #    the owner confirms the object is back (which closes the found report),
    #    the finder confirms the reward, and the owner closes their own report.
    pairs: dict[str, dict[str, dict]] = {}
    for r in reports:
        if r.get("recovered"):
            pairs.setdefault(r["pair"], {})[r["type"]] = r
    claims = {}
    for key, p in pairs.items():
        lost, found = p["lost"], p["found"]
        answers = [{"question": q, "answer": a} for q, a in zip(found["questions"], lost["claim_answers"])]
        claim = call("POST", f"/items/{found['id']}/claims",
                     {"answers": answers, "offer_reward": bool(lost.get("claim_reward"))},
                     token=tokens[lost["user"]])
        call("POST", f"/claims/{claim['id']}/approve", token=tokens[found["user"]])
        call("POST", f"/claims/{claim['id']}/confirm-return", token=tokens[lost["user"]])
        if claim.get("reward_dzd"):
            call("POST", f"/claims/{claim['id']}/reward", {"received": True}, token=tokens[found["user"]])
        call("POST", f"/items/{lost['id']}/resolve", token=tokens[lost["user"]])
        claims[key] = claim["id"]
    print(f"recovered: {len(claims)} pairs closed through a claim and a handover")

    # 5. Pending claims, each backdated as soon as it exists (its notification
    #    is the newest on that report, so it is easy to find).
    by_pair = {(r.get("pair"), r["type"]): r for r in reports if r.get("pair")}
    for c in demo.get("pending_claims", []):
        target = by_pair[(c["pair"], c["on"])]
        answers = [{"question": q, "answer": a} for q, a in zip(target["questions"], c["answers"])]
        claim = call("POST", f"/items/{target['id']}/claims",
                     {"answers": answers, "message": c.get("message"),
                      "offer_reward": bool(c.get("offer_reward"))},
                     token=tokens[c["by"]])
        at = sql_ts(local(c["at"]))
        psql(f"UPDATE claims SET created_at={at}, updated_at={at} WHERE id='{claim['id']}';"
             f"UPDATE notifications SET created_at={at}, updated_at={at} WHERE id=("
             f"SELECT id FROM notifications WHERE item_id='{target['id']}' AND type='item_claimed' "
             f"ORDER BY created_at DESC LIMIT 1);")
    print(f"pending claims: {len(demo.get('pending_claims', []))} opened")

    # 5b. Confirmed matches: the owner spends the free unlock and confirms.
    confirmed = 0
    for c in demo.get("confirmed_matches", []):
        lost, found = by_pair[(c["pair"], "lost")], by_pair[(c["pair"], "found")]
        found_ids = re.findall(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}",
                               psql(f"SELECT id FROM matches WHERE lost_item_id='{lost['id']}' "
                                    f"AND found_item_id='{found['id']}';"))
        if not found_ids:
            print(f"warning: no suggestion links the two reports of {c['pair']}; not confirmed")
            continue
        call("POST", f"/matches/{found_ids[0]}/unlock", token=tokens[lost["user"]])
        call("POST", f"/matches/{found_ids[0]}/confirm", token=tokens[lost["user"]])
        confirmed += 1
    print(f"confirmed matches: {confirmed}")

    # 6. Backdate: accounts, reports, photos, matches, notifications, claims
    sql = ["BEGIN;"]
    for a in [*demo["accounts"], admin]:
        joined = local(a["joined"] + "T10:00")
        sql.append(f"UPDATE users SET created_at={sql_ts(joined)}, updated_at={sql_ts(joined)} WHERE email='{a['email']}';")
        sql.append(f"UPDATE credit_ledger SET created_at={sql_ts(joined)}, updated_at={sql_ts(joined)} "
                   f"WHERE user_id=(SELECT id FROM users WHERE email='{a['email']}');")
    for r in reports:
        posted = local(r["at"]) + dt.timedelta(hours=r["posted_h"])
        sql.append(f"UPDATE items SET created_at={sql_ts(posted)}, updated_at={sql_ts(posted)} WHERE id='{r['id']}';")
    sql.append("UPDATE item_images im SET created_at=i.created_at, updated_at=i.created_at FROM items i WHERE im.item_id=i.id;")
    sql.append("""UPDATE matches m SET created_at=GREATEST(l.created_at, f.created_at) + interval '3 minutes',
                  updated_at=GREATEST(l.created_at, f.created_at) + interval '3 minutes'
                  FROM items l, items f WHERE m.lost_item_id=l.id AND m.found_item_id=f.id;""")
    sql.append("UPDATE notifications n SET created_at=m.created_at, updated_at=m.created_at FROM matches m WHERE n.match_id=m.id;")
    sql.append("""UPDATE notifications n SET created_at=i.created_at + interval '5 minutes',
                  updated_at=i.created_at + interval '5 minutes'
                  FROM items i WHERE n.match_id IS NULL AND n.item_id=i.id;""")
    for key, claim_id in claims.items():
        found = pairs[key]["found"]
        claimed = local(found["at"]) + dt.timedelta(hours=found["posted_h"] + 20)
        done = claimed + dt.timedelta(hours=26)
        sql.append(f"UPDATE claims SET created_at={sql_ts(claimed)}, updated_at={sql_ts(done)}, "
                   f"resolved_at={sql_ts(claimed + dt.timedelta(hours=3))}, returned_at={sql_ts(done)}, "
                   f"reward_settled_at=CASE WHEN reward_status IS NULL THEN NULL "
                   f"ELSE {sql_ts(done + dt.timedelta(minutes=15))} END WHERE id='{claim_id}';")
        for side in ("lost", "found"):
            sql.append(f"UPDATE items SET closed_at={sql_ts(done)}, updated_at={sql_ts(done)} WHERE id='{pairs[key][side]['id']}';")
        sql.append(f"UPDATE notifications SET created_at={sql_ts(claimed)}, updated_at={sql_ts(claimed)} "
                   f"WHERE item_id IN ('{found['id']}', '{pairs[key]['lost']['id']}') AND match_id IS NULL "
                   f"AND type <> 'item_closed';")
        sql.append(f"UPDATE notifications SET created_at={sql_ts(done)}, updated_at={sql_ts(done)} "
                   f"WHERE item_id='{found['id']}' AND type='item_closed';")
    sql.append("COMMIT;")
    psql("\n".join(sql))
    print("timestamps: backdated")

    counts = psql("SELECT (SELECT count(*) FROM users), (SELECT count(*) FROM items), "
                  "(SELECT count(*) FROM item_images), (SELECT count(*) FROM matches);")
    print("done:", " ".join(counts.split()))
    print(f"\nlog in as any demo user with password {password}")
    print(f"admin: {admin['email']} / {admin_password}  (only if this run created the account)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
