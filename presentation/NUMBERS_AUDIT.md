# Numbers audit — `sabtou-pitch-deck.pptx`

Every figure shown on a slide or said in the speaker notes, and where it comes
from. "Ch. n" means `thesis/chapters/0n-*.tex` as committed (thesis audit of
3 Oct 2026). Slide numbers, step numbers and years in labels are omitted.

**Rule followed:** a number is either measured on the prototype (Ch. 5) or a
cited public price (Ch. 3, Ch. 6). The only assumptions are o, b, monthly
report volume and the pack mix; the deck labels them as assumptions or
scenarios wherever they appear.

## Items to check yourself

| Item | Where | Why |
|---|---|---|
| "Ministerial Order 1275" (startup-thesis track) | S2, S24 | Not in the thesis. Taken from the reference incubation certificate ("ضمن قرار 1275"). Confirm the wording your incubator uses. |
| Film durations 77 s / 79 s / 85 s | S11 | From `frontend/src/features/landing/intro-videos.ts`, not the thesis. |
| 139 automated tests | S12 notes, S23, A8 | Thesis Ch. 5 (codebase table). `presentation/DECK_BRIEF.md` still says 136: the brief was compiled from a PDF built before the 3 Oct thesis audit. Tests added since (Oct 24 commit) are not counted. |
| Matching internals | S12 | The 24 Oct commit changed the scoring (180-day retrieval window, capped image penalty, place-name boost). The slide only states what is still true in the code: top 50 per route, floor 0.65, thresholds 55/70/85 %, boosts including "place". |
| Exchange rate and prices | S21, A6 | Consulted late September 2026. Re-check near the presentation date; if they move, update the thesis and the deck together. |

## Per slide

| Slide | Number as shown | Source |
|---|---|---|
| S2 | Master 2, GSI/ISIL, 2025/2026 | Thesis title page macros (`preamble/macros.tex`) |
| S3 | 60 routes | Ch. 5, codebase table |
| S6 | 5 steps; up to 5 photos | Ch. 5 (report wizard, "up to five photographs") |
| S7 | ≈ 0.6 s per report | Ch. 5, performance: "about six-tenths of a second" (0.50 s embed + 0.09 s matching) |
| S7 | notified from 70 % | Ch. 5, thresholds (CONF_NOTIFY = 0.70; unchanged in `backend/app/core/config.py`) |
| S7 | first unlock free, then from 200 DZD | Ch. 5 paid tier; Ch. 6 |
| S9 | 11 categories; step 2 of 5 | Screenshot `report-form.png` (Ch. 5) |
| S9 | 86 %; 13 days apart; same wilaya (Tizi Ouzou) | Screenshot `item-matches.png` (Ch. 5) |
| S9, S12 | ≥ 55 % / ≥ 70 % / ≥ 85 % | Ch. 5, matching parameters; current config identical |
| S12 | 384-d text, 512-d photos | Ch. 5, models |
| S12 | top 50 by text ∪ top 50 by photo | Ch. 5 (MATCH_TOPK = 50; unchanged) |
| S12 | floor 0.65 | Ch. 5, calibration (MATCH_IMAGE_SIM_FLOOR; unchanged) |
| S12 | 60 routes; 139 tests | Ch. 5, codebase table |
| S13 | 72 / 72; 23 / 72 | Ch. 5, cross-lingual table |
| S13 | per direction 12×6 vs 9, 2, 10, 0, 1, 1 | Ch. 5, cross-lingual table |
| S13 | 4 of 48, chance level | Ch. 5, "it found 4 of the 48 queries that involve Arabic" |
| S13 | 0.817 vs 0.276 | Ch. 5, models section (same black Samsung phone, FR vs EN) |
| S13 | 12 objects; 6 × 12 = 72 | Ch. 5, protocol |
| S14 | 7 of 8 | Ch. 5, owner verdicts |
| S14 | ≈ 0.6 s; < 40 ms (95th pct); 1.2 GB | Ch. 5, performance table and conclusions |
| S14 | 0.578 median over 712 pairs; floor 0.65; 0.861–0.949 | Ch. 5, calibration |
| S14 | rejected suggestion scored 100 % (1.000) | Ch. 5, owner verdicts |
| S14 | 56 reports (24 lost, 32 found), 39 photos, 12 wilayas, 28 Jul – 28 Sep 2026; Intel Core i7-8850H | Ch. 5, corpus table and performance table |
| S15 | 36.2 M internet users; 76.9 % | Ch. 3 (DataReportal 2025) |
| S15 | 88.71 % of 59.10 M subscriptions are mobile | Ch. 3 (ARPCE Q2 2025) |
| S15 | ≈ 66.8 % urban | Ch. 3 (Macrotrends) |
| S15 | ≈ 24 M SAM (36.2 M × 66.8 %), indicative | Ch. 3, market funnel |
| S15 | > 1.8 M students, > 130 institutions | Ch. 3 (MESRS 2024–2025) |
| S15 | Decree 20-254 | Ch. 1 and bibliography (startup.dz) |
| S17 | 200 / 500 / 1,200 DZD; 167 and 120 per unlock; save 16 % and 40 % | Ch. 5 paid tier, `backend/app/core/pricing.py`, `billing.png` |
| S17 | 420 DZD → 404.7 DZD; fee 3.6 % | Ch. 6, fee table (pack mix 50/40/10 % assumed) |
| S17 | 1.5 %, minimum 15 DZD | Ch. 6, Chargily Comfort plan |
| S18 | ≈ 4,900 DZD/month: 1,956 · 2,833 · 125 | Ch. 6 Phase 1 table; Ch. 7 canvas |
| S18 | ≈ 131,500 DZD/month, 86 % salaries | Ch. 6 Phase 2 table; Ch. 7 canvas |
| S18 | ≈ 10 DZD per report; ≈ 500 reports/month | Ch. 6 revenue model; Ch. 7 canvas |
| S21 | 0 DZD (Phase 0) | Ch. 6, Phase 0 (free tier: Oracle Always Free, or Azure for Students as fallback) |
| S21 | ≈ 4,915 DZD/month; ≈ 58,975/year | Ch. 6, Phase 1 table (parallel rate) |
| S21 | ≈ 131,475 DZD/month; 86 % | Ch. 6, Phase 2 table; Ch. 7 |
| S21 | 2,833 levies vs 1,956 infrastructure; 125 domain | Ch. 6, Phase 1 discussion |
| S21 | 276 DZD/€ and 152.39 DZD/€ (24 Sep 2026); 4,038 DZD at the official rate | Ch. 6, assumptions and Phase 1 table |
| S21 notes | moves the total by 22 % | Ch. 6, Phase 1 discussion |
| S22 | revenue per report = o × b × 404.7 DZD | Ch. 6, equation (revenue) |
| S22 | 15/5 %, 25/10 %, 32/20 % → 3.0 / 10.1 / 25.9 DZD | Ch. 6, the three factors (assumptions; o = 32 % measured on the corpus, 18 of 56) |
| S22 | break-even 1,620 / 486 / 190 reports a month | Ch. 6, break-even table, level A |
| S22 | ≈ 2,858 (one minimum wage) and ≈ 15,576 (two salaries), base | Ch. 6, break-even table, levels B and C; notes round them as in Ch. 6's conclusion ("about 2,900", "about 15,600") |
| S22 | year one at 200 / 500 / 1,000 reports a month: −51,415 / +4,025 / +256,424 DZD | Ch. 6, first-year table |
| S22 chart | slopes 25.901 / 10.117 / 3.035; levels 4,915 and 28,915 | Ch. 6, break-even figure |
| S23 | 139 tests; 94 % rehearsal match | Ch. 5 (codebase table; deployment rehearsal) |
| S23 | 11 new wilayas | Ch. 1 and conclusion (58 wilayas of the 2019 division supported) |
| S23 | ≈ 1.17 M DZD = 283,610 + 100,000 + 788,850; ANADE up to 10 M DZD; ≈ 59,000 DZD self-financed | Ch. 6, financing |
| A1 | 5.49 €/month (Hetzner CX23) | Ch. 6, hosting table |
| A2 | 76.9 %, 115.77 %, > 1.8 M, 200–1,200 DZD | Ch. 3, SWOT |
| A3 | histogram counts; median 0.578; 90th pct 0.738; 31.9 %; 0.861–0.949 → 0.60–0.85 | Ch. 5, calibration figure and text |
| A4 | 43 suggestions (23 / 7 / 1 / 12) and their mean confidences; bands 6 / 7 / 30; coverage 31 of 56 (55 %), 18 (32 %); claims 9 (4 / 2 / 3); notifications 65 (43 / 12 / 9 / 1); 0.567 / 0.567 / 0.577 | Ch. 5, matching outcomes |
| A5 | RFC 9106; 15-minute / 30-day tokens | Ch. 5, security |
| A6 | every line of the Phase 1 and Phase 2 tables; VAT 19 % → 337.6 DZD | Ch. 6 |
| A7 | fee per pack table; break-even table (levels A–C); first-year table; 2.7 unlocks per purchase; first 300 transactions free | Ch. 6 |
| A8 | 9,584 lines / 104 files / 60 routes; 139 tests / 1,413 lines; 9 migrations; 16,616 lines / 208 files; 905 keys | Ch. 5, codebase table |
| A8 notes | 872 MB worker | Ch. 5, performance table |

## Things the deck deliberately does not claim

No users, customers, signed partners, field pilot, processed payment, Arabic
report in the corpus, native app, or 69-wilaya support. Institutions are shown
as *target* partners ("none signed yet"); payments are described as simulated
until a merchant account exists; the corpus is labelled as a demonstration
corpus entered by the team.
