# Plan — Sabtou Hotels (code → thesis → decks)

Approved plan, 11 December 2026. It replaces the earlier draft of this file.

## Context

Sabtou today is a person-to-person lost-and-found platform: public reports,
AI matching, claims, the finder's reward and paid suggestions. The critique of
Ch.6 showed its revenue (≈10 DZD per report) cannot pay a team.

The user's idea, modelled on Chargerback, adds a second product, **Sabtou
Hotels**:
- a hotel keeps a **private register** of items guests leave behind and gets a
  public page with a QR code;
- a guest sends a request with hotel details (stay dates, room, name on the
  booking);
- the AI ranks the hotel's items and staff approve;
- the item comes back at the desk, through a named person with a code, or **by
  courier booked by Sabtou with pickup at the hotel, paid online in advance**.

The initial commercial launch combines B2B partner hotels with B2C use of the
public platform across Algeria. Residents and visitors submit public reports
directly; each hotel's register stays private and separate. No university or
government data feed is required. Hotels are a practical first business segment
because guests often live far away and booking records make claims easy to check.

**User's decisions**

| Topic | Decision |
|---|---|
| Name | **Sabtou Hotels** |
| Fee | **500 DZD per courier return, 150 DZD of it to the hotel** (Sabtou keeps 350); courier price passed on at cost |
| Guests | **no account**: email + phone, access by private link |
| Unclaimed items | kept **60 days** by default |
| Joining | **sign-up form + admin approval** |
| Payment | **online, in advance** (Chargily: Edahabia/CCP or CIB), simulated until the merchant account exists |
| Courier | **simulated provider** using indicative public prices (stop desk 300–450, home 400–750 DZD) until a contract with ZR Express or Yalidine |
| Pace | speed first: phases are built to ship fast, with a cut list |

## Architecture choices

1. **Isolation by separate tables.** Hotel data never enters `items`,
   `item_images` or `matches`; P2P queries and routers are untouched.
2. **Four API surfaces:**
   - public `/hotels/*`;
   - guest `/guest/*` (header `X-Guest-Token`, never the bearer token);
   - staff `/staff/hotels/{hotel_id}/*` (bearer + membership; non-members get
     404);
   - admin `/admin/*`.
3. **Guest link.** It is `/{locale}/request#t=<token>`. The token sits in the URL
   *fragment*, so it never reaches servers or logs. Only its SHA-256 is stored,
   reusing `app/core/security.py`: `generate_refresh_token` and
   `hash_refresh_token`. The reference code `SH-XXXXXX` is only for talking to
   the hotel.
4. **Private photos.**
   - Stored under `private/hotels/...`; the public `/media`
     (`app/api/media.py serve_media`) refuses `private/` after normalising the
     path.
   - Served at `/api/v1/hotel-media/{key}?exp&sig` through HMAC-signed URLs
     that live 15 minutes.
5. **Matching inside one hotel only**, by exact search (`WHERE hotel_id=…
   ORDER BY emb <=> :q`, no HNSW). A new `app/ml/hotel_scoring.py` reuses
   `calibrate_image`, `fuse`, `lift`, `location_agreement`, `apply_margin`,
   `Reason` and `PairScore` from `app/ml/scoring.py`.
6. **Payments.**
   - `payments` gets a `purpose` column (`credits | hotel_return`). The
     webhook and `mark_paid` (guard 1) are unchanged.
   - `_settle_paid` in `billing_service.py` branches on the purpose. Guard 2 is
     a conditional UPDATE on the return, plus a unique shipment per return.
7. **Courier.** A `CourierProvider` protocol mirrors `PaymentProvider`.
   `SimulatedCourier` prices by distance zone. Booking runs in a worker job,
   never inside the webhook.
8. **Constants in code.** `app/core/hotels.py`, in the style of `pricing.py`:
   fee, share, retention, request window, code formats, validated at import.
9. **Libraries and checks.**
   - Only one new library: frontend `qrcode` (+ `@types/qrcode`) for
     server-rendered QR SVG.
   - No date library: native inputs and `Intl`.
   - Debouncing with a small in-house hook.
   - Printing via `@media print`.

## Data model: migration `backend/alembic/versions/0011_sabtou_hotels.py`

**Conventions**
- Mixins as everywhere (`UUIDPrimaryKeyMixin`, `TimestampMixin`).
- Status columns are VARCHAR + CHECK built from tuples (the tuples are frozen
  copies inside the migration).
- Constraint names are written in full. Partial unique indexes are also declared
  in the models, because tests build the schema from metadata.
- `test_hotel_schema_parity.py` checks that the migration's tuples match the
  models'.

**New tables**

| Table | What it holds |
|---|---|
| `hotels` | Name, slug (dot-free), status pending/verified/suspended, wilaya, city, address (courier pickup), phone, email, stars, legal name / registration number (for verification), `retention_days`, `courier_enabled`, payout method/account, verified/suspended fields |
| `hotel_members` | `(hotel, user)`, role owner/staff; at most one owner per hotel (partial unique) |
| `hotel_found_items` | **The register.** Reference `F-…`; title, description, category, colour, brand; `found_area`, `room_number`, `found_at`, `found_by_name`, storage place; flags `is_document` / `is_cash` / `is_valuable`; status stored → reserved → returned / disposed; `retention_until`; disposal fields (documents must go to the police: CHECK); processing status; `text_embedding vector(384)`; `ai_suggestions` |
| `hotel_found_item_images` | `image_embedding vector(512)` |
| `hotel_requests` | Reference `SH-…`, `access_token_hash`; status open / waiting / approved / closed / declined / expired / canceled; `open_until` (+30 days); `check_in` ≤ `check_out`, room, name on the booking, booking reference, area, when noticed; item fields; `secret_detail` (shown to staff only, never embedded); guest email/phone/locale; `matched_item_id`; decision fields; embedding |
| `hotel_request_images` | Request photos |
| `hotel_request_events` | Append-only timeline shown to both sides |
| `hotel_match_candidates` | `(request, item)` unique; confidence, reasons, status suggested / dismissed / approved / expired |
| `hotel_returns` | Method reception / proxy / courier; status awaiting_choice → awaiting_pickup \| awaiting_payment → preparing → in_transit → completed \| canceled; pickup code hash and attempts; proxy name; destination; quote snapshot (courier price, fee 500, share 150, total); paid / earned / payout links |
| `hotel_shipments` | Unique per return (guard 2); provider, tracking, status booked → handed_over → in_transit → out_for_delivery → delivered, events JSONB |
| `hotel_payouts` | Admin-recorded CCP/bank transfers covering earned shares |
| `payment_refunds` | Manual refunds; unique per payment |

**Changes to existing tables**
- `payments`:
  - add `purpose`, `hotel_return_id` (FK) and `refunded_at`;
  - `user_id`, `pack_id` and `credits` become nullable, constrained by a CHECK
    that ties each to the purpose;
  - add status `refunded`.
- `notifications`: add `hotel_id` and `hotel_request_id`, and types
  `hotel_request`, `hotel_match`, `hotel_return`, `hotel_account`.
- `admin_actions`:
  - new actions `verify_hotel`, `suspend_hotel`, `reinstate_hotel`,
    `refund_payment`, `record_payout`, `advance_shipment`;
  - new targets `hotel`, `payment`, `hotel_return`.
- These CHECKs are dropped and recreated with `op.f()`, as in 0010.

## Coding phases

Each phase ends working and demoable.

**End-of-phase check**
- **Backend:** `cd backend && ruff check . && TEST_DATABASE_URL=… pytest -q`.
- **Frontend:** `npm run typecheck && npm run lint && node scripts/check-messages.mjs`.
- **Never `next build` on the host:** it would break the user's dev server,
  which shares `frontend/.next`.
- **Docker:** rebuild `api` and `worker` images and `docker compose up -d`;
  migrations run on start.
- **Disk:** after builds, recompact Docker's disk (`D:\sabtou-maint\compact-docker.ps1`)
  unless it was moved to D:.

### P0. Baseline (≈0.5 day)
- **Checkpoint commit of code only, with the user's OK**: the reward feature,
  `0010_rewards.py`, scripts. Not committed: demo data, photos, `Memoire/`,
  `presentation/` (the repo is public). Then branch `feat/sabtou-hotels`.
- Optionally move Docker's disk image to D: (Docker Desktop → Settings →
  Resources → Advanced).
- Rebuild the `api` and `worker` images so the containers match the code (they
  were patched with `docker cp`). Check that `alembic current` = 0010, that the
  197 tests pass, and that the demo data is intact.
- Add `frontend/scripts/check-messages.mjs`: key parity across en/fr/ar.

### P1. Schema, hotels, team, verification, directory (≈3 days)
**Backend**
- Migration 0011 (all tables), models in `app/models/hotel*.py`, registered in
  `app/models/__init__.py`, and `app/core/hotels.py`.
- Compatibility changes in payments and notifications:
  - optional fields in `PaymentRead` / `AdminPaymentRead`;
  - user lists filtered on `purpose='credits'`;
  - admin revenue counts credits only.
- `HotelService` (apply, settings, members by email, directory, public page)
  and `AdminHotelService` (verify / suspend / reinstate, audited through
  `AdminActionRepository.record`).
- Dependencies in `app/api/deps.py`: `get_hotel_membership`,
  `require_hotel_owner`, `require_operational_hotel`.

**Frontend**
- `services/http/client.ts` gains `headers` and `skipAuth` options.
- New pieces:
  - `types/hotel.ts`;
  - the contracts `HotelsPublicApi`, `GuestRequestApi`, `HotelStaffApi`, plus
    the admin additions;
  - the clients;
  - mock stubs (`unsupported()` keeps typing exhaustive);
  - `hotelKeys`, `hotelStaffKeys`;
  - the `ROUTES` entries.
- Pages:
  - `(hotels)` group: `/hotels` directory, `/hotels/[slug]`;
  - `/hotel` picker + join form;
  - `/hotel/[hotelId]` shell, using a `ConsoleShell` extracted from
    `AdminShell`, with Overview, Team and Settings;
  - admin Hotels list and detail.
- "My hotel" in `UserMenu` (shown only to members), and notification branches
  in `notification-item.tsx`.

**Tests**
- Slug rules.
- Apply → hidden → verify → listed, with the audit row written in the same
  transaction.
- Suspended hotel → 404.
- Non-member → 404; staff on an owner-only route → 403.
- Duplicate member → 409.
- Billing tests stay green.

**Demo:** a manager applies → the admin verifies → the hotel appears in the
directory → the owner adds staff.

### P2. Register, private photos, AI category, retention, QR poster (≈2.5 days)
**Backend**
- `app/core/signed_media.py`, a `hotel_media` endpoint, and the `/media`
  refusal of `private/`.
- Public helpers extracted from `image_service.py` (sniffing, EXIF strip, WebP).
- `RegisterService`: create/edit, ≤5 photos, disposal rules (documents to the
  police; early disposal only by the owner, with a note), retention extension.
- Worker jobs `embed_hotel_item` and `embed_hotel_item_image`
  (`app/workers/hotel_jobs.py`, registered in `WorkerSettings`).
- `app/ml/zero_shot.py`: CLIP zero-shot category suggestions.

**Frontend**
- Register list (retention countdown), new-item form (photo first, AI category
  chips, area cards, room, storage place, flags), item detail (dispose, extend).
- Printable trilingual A4 poster `(print)/poster/[slug]` (server component;
  `getTranslations` per locale; QR points to `/hotels/{slug}/report` without a
  locale).

**Tests**
- Signed URLs: valid, expired, tampered.
- `/media/private/...` and `../private` → 404.
- Another hotel's staff → 404.
- Disposal rules; retention arithmetic.
- Public `/items` totals unchanged.

**Demo:** staff photograph a phone found in room 214 → "AI: Phones 87 %" →
stored until +60 days → the poster prints.

### P3. Guest requests, matching, staff inbox (≈4 days)
**Backend**
- `app/core/rate_limit.py`: a Redis fixed window, fail-open. Limits: 5 per
  10 minutes per IP, 20 per day per IP, 60 per hour per hotel. Plus a honeypot
  and a timing check, which return a 201 decoy.
- `RequestService.create_public`: token and reference returned once; event;
  console email.
- Guest routes: read, photos (≤3), cancel.
- Matching:
  - **`hotel_scoring.py` signals:**

    | Signal | Effect |
    |---|---|
    | found during the stay | +0.08 |
    | found ≤7 days after checkout | decaying bonus |
    | found before the stay | −0.15 |
    | same room | +0.10 |
    | different room for an in-room item | −0.05 |
    | same or nearby area | bonus |
    | same spot | text overlap |
    | category / colour / brand | as in `score_pair` |
    | text / image | strong-signal bonus |
    | lead over the runner-up | margin |

  - Keep the top 8 at ≥0.40; notify staff at ≥0.70.
  - Upsert never revives dismissed candidates.
  - Jobs: `embed_hotel_request`, its image job, `match_hotel_request`,
    `match_hotel_item` (a new item against open requests), crons
    `sweep_hotels` and `hotel_daily` (expire requests, retention digest).
- Inbox routes:
  - list and detail;
  - approve with an item (a checkbox confirms the guest's details were checked)
    → creates the return (`awaiting_choice`), reserves the item and expires its
    other candidates;
  - "not found yet" (+30 days), decline with a reason, dismiss, rematch.

**Frontend**
- Request form `/hotels/[slug]/report`: one page with sections Stay, Where &
  when, Item, Proof, Contact.
  - zod `superRefine` rules: check-in not in the future, check-out ≥ check-in,
    stay ≤90 nights, noticed within range, room required for room/bathroom.
  - A pydantic validator mirrors these rules.
- Sent screen: link, copy button, reference.
- Guest workspace `/request`: timeline, photos, cancel, "forget this device".
- Staff: Inbox tabs, request detail with ranked candidates (reason chips with
  positive and negative tone, `ConfidenceBar`), approve / waiting / decline
  dialogs, "possible owners" on the item page.

**Tests**
- Only the token's hash is stored.
- The decoy creates no row; the 6th request returns 429 (stub Redis).
- Date rules return 422.
- Guest A cannot read request B.
- The guest payload has no candidates, scores, staff notes or secret detail.
- **An identical item in another hotel is never a candidate.**
- Stay-window ranking.
- Approval reserves the item and expires its other candidates.
- P2P match and notification counts unchanged.

**Demo:** a guest scans the QR and submits in Arabic → the inbox shows the
phone at 91 % with "found during the stay · same room 214" → approve.

### P4. Free returns: reception and named person (≈1.5 days)
- `return_service`:
  - choose reception or proxy → 6-digit code (HMAC hash), shown once and
    emailed;
  - regenerate, reset;
  - staff `verify-pickup`: 5 failures lock it; a proxy needs "ID checked";
  - completion closes the request and marks the item returned.
- Frontend: return choice cards (courier hidden until P5), pickup code card,
  staff Tasks page, verify dialog.
- **Demo:** reception pickup with a code → closed.

### P5. Courier, online payment, refunds (≈4 days)
**Payments**
- `CheckoutRequest`: `credits` becomes optional, plus `purpose` and
  `payment_method`.
- `open_checkout` extracted from `create_checkout` (commit before the gateway).
- `_settle_paid` branches on the purpose into `HotelReturnSettlement.on_paid`
  (guard 2), then enqueues `book_hotel_shipment`.
- The webhook endpoint passes the queue in.
- Guest checkout reuses a pending payment if one is recent.
- Guest simulate endpoint: only outside production, manual provider only, the
  token's own payment only.

**Courier**
- `app/couriers/`: base, zones, simulated, factory.
- Zone prices: stop desk 300 / 350 / 400 / 450, home 400 / 500 / 600 / 750.
- Quote endpoint (total = courier price + 500, of which 150 is the share; valid
  24 h).
- Items flagged cash cannot go by courier (422).
- Staff handover (courier pickup or office drop-off), "cannot hand over" →
  refund due, admin "advance shipment" (outside production), delivered →
  return completed and share earned.
- Manual refunds: admin endpoint, audited; double refund → 409.

**Frontend**
- Courier form (mode, wilaya, commune, address, recipient), price breakdown in
  gold (money styling), Edahabia/CIB checkout, payment return banner (polling,
  simulate), tracking panel.
- Staff courier task card: "Pack F-…, write SH-…, give it to the courier at
  reception".
- Admin: returns list/sheet with Advance and Refund; payments view with a
  purpose column.

**Tests**
- The purpose CHECK rejects malformed payments.
- Credits flow regression.
- **Same webhook twice → one shipment; two concurrent settlements → one
  shipment.**
- Late payment → refund due; double refund → 409.
- Guest payments never appear in `/billing/payments`.
- Simulate with the wrong token → 404, in production → 403.
- Zone prices; delivered → share earned.

**Demo:** home delivery to Oran: 600 + 500 = 1 100 DZD → simulated payment →
pack task → handed over → advanced to delivered → share recorded. Second demo:
the hotel cannot hand over → refund → the guest chooses reception.

### P6. Earnings, payouts, admin figures (≈1.5 days)
- Staff Earnings page: earned / paid out / balance.
- Admin payouts (rows locked, the amount computed by the server, audited, owner
  notified).
- Admin overview: a hotels figure strip.
- Tests: a payout sums only unpaid earned shares; concurrent payouts → one wins.

### P7. Demo data, translations, polish, screenshots (≈2.5 days)
- **Demo data:**
  - `scripts/seed_demo.py` + `scripts/demo-data/hotels.json` +
    `hotel-photos/` (CC0, credited; not committed);
  - 2 fictional hotels (check the names aren't real), staff from the demo
    accounts;
  - ~10 items each in every state;
  - requests in every state, including a paid one in transit, a delivered one,
    a refund and a payout;
  - all created through the API (simulate / advance / verify endpoints);
  - backdating by SQL; the guest links printed at the end.
- **Translations:** native fr/ar wording; about 640 new keys per language.
- **Polish:** an RTL pass (codes and amounts in `<bdi>`), a mobile pass on the
  form and the guest page, empty/loading/error states, `noindex` on private
  pages.
- **Rebuild:** `api`, `worker` and `frontend` images, then recompact the disk.
- **Screenshots:** headless shots through `D:\sabtou-shots\shoot.mjs` (new
  `jobs-hotels.json`).

**Effort:** ≈19.5 focused working days in total (P0 0.5 · P1 3 · P2 2.5 · P3 4 ·
P4 1.5 · P5 4 · P6 1.5 · P7 2.5).

**Cut list if time runs short (saves ≈3–4 days):** link recovery, colour
zero-shot, auto-advance cron, a `/for-hotels` landing page, the admin hotels
strip, the office drop-off UI, the multi-hotel picker.

## Thesis: Memoire/, after the code

Rules: only built features; figures from the code, measurements or cited
sources; the build ends with 0 warnings.

Workflow for each chapter:
- `robocopy` to `D:\thesis-build\memoire`;
- `pdflatex → bibtex → pdflatex ×2` (`D:\TinyTeX\bin\windows`);
- render the changed pages with PyMuPDF and look at them.

Order: Ch.5 → 6 → 7 → 4 → 3 → 1–2 → front matter.

**Ch.5.** A new section "Sabtou Hotels", before "Testing and evaluation". It
covers:
- isolation and why;
- the new entities;
- matching inside one hotel;
- guests without accounts;
- the three returns;
- payment by purpose;
- the simulated courier with pickup at the hotel;
- retention and disposal;
- admin verification.

Screenshots (6–8):
- hotel page + QR;
- request form (with the Arabic version);
- staff register with the AI category;
- inbox with ranked candidates;
- guest return choice + price breakdown;
- the "to pack" task / tracking;
- the poster.

Also updated: tab:glance (routes, tests, lines, eleven migrations),
tab:entities, the fig:usecase actors, the test paragraph, the text count.

**Ch.6, rewritten.** It also fixes the earlier critique.
- **Market anchor:** DGSN, 1.3 M loss declarations in 2024; 901 coastal hotels /
  ≈104,000 beds; the partner hotels' interview figures.
- **Revenue:**
  - the return fee, 350 DZD net after the 150 share; the courier price is
    passed through;
  - plus the public side's paid suggestions.
- **Costs:** Chargily fees and a marketing line (posters, QR stands,
  envelopes, sales visits).
- **Unit economics:** per partner hotel.
- **Break-even:** in partner hotels.
- **3-year view:** P&L and cash flow.
- **Funding:** a sources-and-uses table; financing through Order 1275 →
  incubator → Startup label → ASF / ANADE.
- **Legal:** the Law 18-05 check.

**Ch.7.** The canvas:
- segments: guests paying for delivery; hotels as free users and partners;
- partners: hotels, the courier, Chargily;
- revenue: the return fee and suggestions;
- costs: servers, the hotel share, marketing;
- a new reading paragraph: "The hotel pays nothing; the guest pays for the
  delivery".

**Ch.4.**
- "For partner hotels": logistics (courier pickup at reception, drop-off
  fallback, codes) and the division of work.
- Procurement: courier contract, envelopes.
- Partners table.
- Launch stages: direct B2C reports from residents and visitors across Algeria, alongside
  B2B hotel onboarding; institutional data feeds are a possible later extension.
- Indicators.
- Risks: transit loss; the data agreement with each hotel (Law 18-07);
  documents and cash; staff adoption.

**Ch.3.**
- The hotel segment.
- Foreign competitors (Chargerback, iLost, Crowdfind, NotLost), limited by data
  localization.
- SWOT and 7Ps.

**Ch.1–2.** Two products, objectives, a phases row, roles; the innovation.

**Front matter.** Abstract, résumé (trim to keep one page), introduction,
conclusion, abbreviations, and bibliography entries for the sources already
gathered (DGSN, UNCTAD, couriers, Chargerback, hotels, airport, Edahabia,
Law 18-05, ASF).

## Decks: D:\sabtou-deck, after the thesis

**First:**
- close the deck in PowerPoint (`~$sabtou-defense.pptx` exists);
- diff its text against the generator to keep hand edits;
- back up both generators.

**Defense deck** (14 minutes or less, about 22 talk slides):
- Problem: objects end with strangers *or at a hotel desk*.
- Solution: one AI engine, two products.
- How it works: people, absorbing the reward slide, and **hotels** (request →
  match → approval → courier pickup at reception → delivery, paid online).
- Prototype: public + a **hotel screens** slide.
- Market + hotels; competition + Chargerback & co.
- Strategy: hotels first, plus a partner-hotel slide if a letter is signed.
- SWOT, organization.
- Revenue (two lines), costs & financing, break-even in hotels.
- BMC, roadmap.

Also update the appendix index, the eyebrows, the speaker split,
`rebuild_defense.ps1`'s talk count and `DEFENSE_DECK.md`.

**Pitch deck:** the same story, new screens, the October figures replaced with
the new Ch.6, and `SUPERVISOR` / the header fixed.

**Finish:**
- render with PowerPoint (VBScript);
- run `validate.py`;
- check contact sheets and timing;
- copy into `presentation/`.

## Verification
- **Each phase:**
  - `ruff` + the full `pytest` suite with `TEST_DATABASE_URL`;
  - `npm run typecheck`, `npm run lint`, the message parity script;
  - a Docker rebuild; `alembic current` = 0011;
  - the phase's demo run by hand in the browser (the user's dev server, port
    3000).
- **End to end (P7):**
  - a fresh `seed_demo.py --wipe` run reproduces every state;
  - a guest link from the seed runs the full courier path;
  - isolation tests: public `/items`, search and matching show no hotel data;
  - `/media/private/...` returns 404;
  - the test count rises from 197 and the new totals are recorded.
- **Thesis:** a full build with 0 warnings; changed pages rendered and checked.
- **Decks:** `validate.py` passes; the talk is 14 minutes or less from the notes
  timing; contact sheets checked.

## Housekeeping
- After approval, sync `docs/plan-sabtou-hotels.md` with this plan, which
  supersedes its "all to Sabtou" fee note.
- Update memory notes at the end of each phase.
- Still the user's tasks:
  - hotel manager interviews and a signed letter of interest;
  - a courier quote;
  - Chargily registration requirements;
  - a print-shop quote for envelopes and QR stands.
