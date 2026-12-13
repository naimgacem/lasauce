# Sabtou — Pitch-Deck Brief

**For:** the agent building the thesis-defense presentation (PowerPoint).
**Compiled:** 6 October 2026, from this repository's code, the thesis sources in
`thesis/`, and checks run on this machine.
**Status:** this file is the single source of truth for the deck. Read all of it
before you start.

> If you cannot read this repository, ask the user to upload: this file, the 12
> PNG files in `thesis/figures/`, and `frontend/src/app/icon.svg`. Everything
> else you need is written below.

---

## 1. Fill-ins — ask the user for anything still blank

| # | Item | Value | Used on |
|---|------|-------|---------|
| 1 | Presenter name(s) | `________` (the thesis title page still says TODO) | S1, S16 |
| 2 | Solo or team? If team: who did what | `________` | S16; "I" vs "we" in notes |
| 3 | Supervisor (and incubator co-supervisor/mentor, if any) | `________` | S1, S21 |
| 4 | Defense date | `________` | S1 |
| 5 | Speaking time | **15 min** (default) | timing, cut list (§4) |
| 6 | Deck language | **English** (default; the thesis is in English) | everything |
| 7 | Live demo URL | `________` or "local demo" | S7, S21 (QR code) |
| 8 | Is the site deployed yet? | yes / no | S20 ("Done" vs "Next") |
| 9 | Meaning of the name "Sabtou" | believed to be Algerian Darija for "found it". **Confirm before using it** | S1 notes, S21 |
| 10 | University / faculty logos | optional: `thesis/figures/logo-uamob.png`, `logo-faculty.png` (not in the repo yet) | S1 |
| 11 | Show the French + Arabic tagline on the cover? | yes (default), only if Arabic renders correctly | S1 |

Ask once, at the start, for every blank item. If the user says to skip one, put a
visible bracketed placeholder on the slide (e.g. `[Supervisor name]`) and list
every remaining placeholder in your final message.

If the language is French: translate everything, including notes, and use French
number formatting (`4 915 DZD`, `0,578`).

---

## 2. The assignment

| | |
|---|---|
| **Deliverable** | A **native, editable PowerPoint deck** (`.pptx`, 16:9, 13.333 × 7.5 in) with **speaker notes on every slide**, plus a PDF copy. Real text boxes, native charts, shapes for diagrams; images only for screenshots and the logo. Never a slide that is one flat picture. |
| **Occasion** | Master's thesis defense: Department of Computer Science, Akli Mohand Oulhadj University of Bouira (UAMOB), specialty GSI/ISIL, 2025/2026. The department uses a **startup-format thesis**: 7 chapters (project → innovation → market → organization → prototype → finance → business model). An earlier thesis in this format was done with the University of Bouira incubator. |
| **What the deck is** | A **startup pitch** that also takes a computer-science jury through all seven chapters. It keeps the pitch rhythm (a story, one idea per slide, big numbers, product visuals) and the academic substance (method, measurements, stated limits). |
| **Audience** | Computer-science professors, who will probe the AI and the architecture, and probably incubator or economic members, who will probe the market, the business model and the money. |
| **Length** | Main deck: 21 slides, about 15½ minutes (timing in §4). Then a "Backup" section for questions (§6). |
| **Output** | Folder `presentation/`: `sabtou-pitch.pptx`, `sabtou-pitch.pdf`, `NUMBERS_AUDIT.md`, and `assets/` (logo PNG, screenshot crops, QR code). |
| **Thesis sources** | `thesis/chapters/01…07-*.tex`, `thesis/chapters/conclusion.tex`, `thesis/frontmatter/abstract.tex`. Compiled PDF, current as of 2 Oct 2026: `D:\thesis-build\main.pdf` (82 pages). |

### What the jury must remember
1. **The problem is structural.** A lost report and a found report can exist in
   the same city in the same week and never meet, because nothing compares them.
   Sabtou compares them automatically, by meaning (Arabic, French, English) and by
   photo.
2. **It is built, and it works.** The full cycle runs from report to handover.
   Measured: 72/72 cross-language matches; 7 of the 8 suggestions judged by their
   owners were correct.
3. **It is cheap to run.** Two open AI models on a CPU: 1.2 GB of memory, no GPU,
   no per-request AI fees. The pilot costs about 4,900 DZD/month, legal levies
   included.
4. **The model is fair.** Reporting, searching and claiming are free, and finders
   never pay. People pay only to unlock a result, and the first unlock is free.
5. **The remaining risk is commercial, not technical.** It is about volume and
   conversion. The first launch pairs direct B2C public reports with B2B hotel
   partners; universities and government facilities are possible later
   integrations, not launch dependencies.

---

## 3. Ground rules (non-negotiable)

1. **Numbers come only from §7.** Use no market sizes in dollars, no "X % of lost
   items are never recovered", no user counts, no growth curves, and no revenue
   projections beyond the thesis's three scenarios. The user rejected an earlier
   draft of the thesis for invented numbers. The rule: a number is either measured
   on the prototype or a cited public price.
2. **Label what is assumed.** There are only four assumptions: o (share of reports
   with ≥ 2 suggestions), b (buying rate), monthly report volume, and the pack mix.
   Always put "scenario" or "assumption" next to them.
3. **Say what the evaluation is.** When you cite corpus results, say
   "demonstration corpus" (56 reports entered by the team). The cross-language
   results come from a controlled experiment (12 objects × 3 languages).
4. **Never claim, show or imply any of the following:**
   - that real payments have been processed. Payments run in simulated mode; the
     Chargily integration is built and tested against the documented API but
     needs a merchant account;
  - that a field pilot, users, customers, partnerships or institutional
    agreements exist. Hotels and a courier are prospective commercial partners;
    institutional integrations are a later option;
   - that the corpus contains Arabic reports. It does not; Arabic matching is
     shown by the controlled experiment;
   - a native mobile app, cross-modal (text ↔ photo) matching, or learned
     scoring. These are future work;
   - support for 69 wilayas. The product has the 58 that existed until November
     2025; adding the 11 new ones is a known, additive update;
   - partner or third-party logos (Facebook, Ouedkniss, Apple, Samsung, Chargily,
     Oracle, Hetzner, ANADE…). Write the names as plain text;
   - advisors, team members or awards that are not in §1.
5. **The root `README.md` is out of date.** It says "Phase 1 — no application
   code". Ignore it; the thesis describes the real system.
6. **If this brief and the thesis disagree, the thesis wins.** Tell the user
   about the discrepancy.
7. **Write only inside `presentation/`.** Do not edit code, the thesis, Docker
   files or `frontend/.next`. Do not start or stop dev servers or containers.
8. **Read the machine constraints in §13** before installing anything.

---

## 4. Deck at a glance

| # | Section label | Slide | Time | Thesis | Core |
|---|---|---|---|---|---|
| S1 | — | Cover | 0:15 | title page | ● |
| S2 | — | Hook: "Lost at 9:00. Found at 9:40. Never returned." | 0:30 | Ch.1 | ● |
| S3 | — | Outline | 0:10 | — | ○ |
| S4 | PROBLEM | Nothing compares lost and found reports | 1:00 | Ch.1, Ch.3 | ● |
| S5 | SOLUTION | Sabtou does the comparing | 0:45 | Ch.1 | ● |
| S6 | PRODUCT | How it works: report → match → verified handover | 0:45 | Ch.4, Ch.5 | ● |
| S7 | PRODUCT | Demo | 2:00 | Ch.5 | ● |
| S8 | INNOVATION | The system searches, not the citizen | 0:45 | Ch.2 | ● |
| S9 | TECHNOLOGY | Under the hood | 0:50 | Ch.5 | ● |
| S10 | EVIDENCE | One pool, three languages: 72/72 | 0:45 | Ch.5 | ● |
| S11 | EVIDENCE | Accurate where judged, fast, lean | 0:50 | Ch.5 | ● |
| S12 | MARKET | Market and why now | 0:50 | Ch.3 | ● |
| S13 | COMPETITION | The empty quadrant | 0:45 | Ch.3 | ● |
| S14 | BUSINESS MODEL | Pay only to unlock a result | 0:50 | Ch.5, Ch.6, Ch.7 | ● |
| S15 | GO-TO-MARKET | Direct public reports and private hotel registers | 0:40 | Ch.3, Ch.4 | ● |
| S16 | ORGANIZATION | Team and a lean operation | 0:40 | Ch.1, Ch.4 | ● |
| S17 | FINANCIAL PLAN | Costs by phase | 0:45 | Ch.6 | ● |
| S18 | FINANCIAL PLAN | Revenue and break-even | 0:50 | Ch.6 | ● |
| S19 | BUSINESS MODEL | Business Model Canvas | 0:30 | Ch.7 | ● |
| S20 | NEXT STEPS | Roadmap, and what we need | 0:50 | Ch.1, Ch.6, Conclusion | ● |
| S21 | — | Closing | 0:15 | Conclusion | ● |
| — | BACKUP | Backup slides B1–B17 (§6) | Q&A | | |

Total: about 15:30. The order is a pitch order (problem → product → evidence →
market → business → finance → next). The section label on each slide tells the
jury which thesis part it belongs to.

- **10-minute cut:** remove S3 and S16 (put the team line on S21); move S9 to
  backup; fold S15 into S14's notes; merge S10 and S11 into one evidence slide
  (the 72/72 chart plus three tiles: 7 of 8, ≈0.6 s, 1.2 GB); replace the live
  demo with a 45-second screenshot tour.
- **20-minute slot:** keep everything, add the live "new report matched in about
  a second" step to the demo (§5, S7), and show B2 (the calibration histogram)
  right after S11.

---

## 5. Slide-by-slide spec

Each slide has a headline: a full-sentence takeaway of at most 2 lines. Above it,
on content slides, sits a small section label. Body text stays short (about 35
words or fewer outside tables). Facts come from §7; chart data from §10.

### S1 — Cover
- **Background:** forest, full-bleed.
- **Top strip** (small caps, paper colour at 70 % opacity):
  "Akli Mohand Oulhadj University of Bouira · Faculty of Exact Sciences ·
  Department of Computer Science". Add the logos if the user provided them.
- **Centre-left:** the logo mark (inverted variant, §8), about 1.1 in, then the
  wordmark **sabtou** (paper colour, bold, about 66 pt).
- **Tagline:** "Get back what you lost." in paper, then "Return what you found."
  in mint #7FD3A8. This mirrors the product's own hero, where the second line is
  coloured.
- **Subline:** "AI-powered lost & found for Algeria: reports matched by meaning
  and by photo, across Arabic, French and English."
- **Optional** (fill-in 11): small French and Arabic tagline lines, from §7.1.
- **Bottom-left:** "Master's thesis · GSI/ISIL · 2025/2026", then, smaller,
  "Theme: An AI-Powered Lost and Found Platform: Multimodal Matching of Item
  Reports Using Text and Image Embeddings".
- **Bottom-right:** "Presented by [name] · Supervised by [supervisor] · [date]".
- **Notes:** a formal greeting to the jury, then one sentence: what Sabtou is and
  what the next 15 minutes cover. Mention the name's meaning only if fill-in 9
  is confirmed.

### S2 — Hook
- **Background:** forest. Big type, three timeline lines; the dots use the
  lost/found colours.
  - ● (rose) **09:00** A student loses a wallet between the bus stop and the
    faculty. Inside: an ID card, a bank card, a student card.
  - ● (teal) **09:40** Someone finds it and posts a photo in a Facebook group.
  - ● (paper) **18:00** The post has scrolled out of sight, and the owner is
    still asking at the desk.
- **Punchline**, large, in mint: "Both did everything right. They never meet."
- **Footnote** (small): "Illustrative scenario."
- **Notes:** tell it as a story in about 25 seconds. Close with: "This is not bad
  luck. It is structural, and it is the problem Sabtou solves." Optionally add a
  "click to reveal" animation for each line; no other animations in the deck.

### S3 — Outline (optional, included by default)
- Seven short items, each with its thesis chapter in grey: Problem & solution
  (Ch.1–2) · Product & prototype (Ch.5) · Evidence (Ch.5) · Market & competition
  (Ch.3) · Business model & go-to-market (Ch.3, 7) · Organization & finances
  (Ch.4, 6) · Next steps (Conclusion).
- **Notes:** 10 seconds. Algerian academic juries usually expect a plan slide.

### S4 — PROBLEM
- **Headline:** "The information to recover a lost object usually exists.
  Nothing compares it."
- **Three cards:**
  - **Lost-property desks.** One private register per desk; in person, during
    opening hours; no desk can see any other.
  - **Social-media groups.** Unstructured posts that scroll out of sight within
    hours; no index and no filter by place, date or category; the finder's
    contact details are visible to everyone.
  - **Word of mouth.** Does not reach beyond a neighbourhood.
- **Bottom band** (forest fill, paper text): "No one is responsible for comparing
  a loss report with a found report."
- **Visual:** three equal cards, each with a small monoline icon (building, chat
  bubble, people). No photos.
- **Notes must cover:**
  - the failure is structural, not a lack of goodwill;
  - finders hesitate to post publicly because it exposes them to opportunists,
    so the found side is the scarce one;
  - the real incumbent is doing nothing: most losses are never reported because
    recovery seems hopeless. This is a qualitative point from the thesis; give
    no number.
  - Transition: "So we gave that responsibility to software."

### S5 — SOLUTION
- **Headline:** "Sabtou does the comparing: automatically, continuously, in both
  directions."
- **Left, four points:**
  1. One guided 5-step report: description, category, colour, brand, wilaya,
     date, up to 5 photos.
  2. AI compares the *meaning* (in Arabic, French or English) and the *photos*
     against every report on the other side.
  3. Every suggestion comes with a confidence % and the reasons behind it.
  4. Contact details stay private until the reporter approves a verified claim.
- **Right:** `home.png` in a browser frame (crop in §9).
- **Footer line:** "Recovery instead of search."
- **Notes:**
  - one report enters a national pool and is searched in both directions for as
    long as it stays open;
  - it works in any phone browser with no installation;
  - reporting and searching are free.

### S6 — PRODUCT · How it works
- **Headline:** "From report to handover in five steps, with no contact details
  until the reporter approves."
- **Diagram** (data in §10.7). Three inputs converge on the engine:
  - a lost report (rose);
  - a found report with verification questions (teal);
  - a partner institution's register (teal, dashed border, labelled "target").
- **Then five steps:**
  1. AI matching, about 0.6 s.
  2. Ranked suggestions with confidence and reasons; both sides are notified at
     ≥ 70 %.
  3. Unlock: first one free (small gold chip).
  4. Claim: answer the reporter's questions.
  5. Reporter approves → contact exchanged → handover → "recovered".
- A return arrow reads "every outcome is stored as training data".
- **Notes:**
  - the mechanism is symmetric: on a found report the owner proves ownership; on
    a lost report the finder proves possession;
  - one pending claim per person per item, so nobody can flood a reporter;
  - a high score never discloses anything by itself.

### S7 — PRODUCT · Demo
- **Headline:** "See it work: a report, a match, a verified handover."
- **Content:** a strip of four framed screenshots, each with a short caption.
  These are the fallback if the live demo fails, and the demo itself in the
  10-minute cut.
  1. `report-form.png`: "Report (step 2 of 5)".
  2. `item-matches.png`: "A suggestion at 86 %, with its reasons".
  3. `claim.png`, cropped to the dialog: "Prove it's yours".
  4. `admin-overview.png`, cropped to the KPI row: "Moderation and audit".
- **Top-right:** the live URL and a QR code (fill-in 7).
- **Notes must contain the demo script** (2 minutes; switch to the browser):
  1. Open the site and switch the language to Arabic to show the mirrored
     layout (5 s).
  2. Open a lost report that has suggestions. The locked cards show a confidence
     figure but hide the other report. Press "Unlock free"; the reasons appear
     (same category, same wilaya, dates apart, stands out from the others).
     (30 s)
  3. Open the found report → "This is mine" → answer the verification
     question → submit (20 s).
  4. Switch to the reporter's account → approve → contact details are released
     (20 s).
  5. Admin overview: accounts, open reports, recoveries, confirm rate, AI queue;
     every action is audited (15 s).
  - Optional, only if rehearsed: file a new found report with a photo and show it
    matched in about a second.
  - If you show checkout, say that payments are simulated in this demo.
  - Note for the presenter: the claim screenshot shows a USB stick labelled
    'FINAL_final_v3_REAL' found in a lecture hall. A jury of thesis supervisors
    will appreciate it, so use it for a light moment.

### S8 — INNOVATION
- **Headline:** "The innovation: the system does the searching, not the citizen."
- **Left:** a compact comparison table, *Today* vs *Sabtou*. Pick 4–5 rows from
  §7.2.
- **Right:** three pillar tiles:
  - **Meaning, not keywords.** "black leather wallet with bank cards" ≈ "dark
    billfold containing papers".
  - **Across languages.** Arabic ↔ French ↔ English in a single pool.
  - **Photos as evidence.** A finder who writes three words but attaches a clear
    photo still gets matched.
- **Bottom strip**, small: "+ explained confidence · privacy by design · a
  learning loop: every confirmation and rejection is kept as labelled data".
- **Optional inset:** `arabic-rtl.png` (the dashboard in Arabic) to back up
  "trilingual".
- **Notes:** "The innovation isn't the register, which is old, or the neural
  network, which is common. It's moving the work of comparing from the citizen
  to the system."

### S9 — TECHNOLOGY · Under the hood
- **Headline:** "Two open AI models, one CPU server, no per-request AI fees."
- **Left:** a simplified architecture diagram (§10.8).
- **Right:** the matching pipeline as five chevrons, in plain words (§10.9).
- **Three design decisions**, one line each:
  - No AI inside a web request: the API answers at once and the worker does the
    AI.
  - Vectors live in the main database, so filters and similarity run in one
    query.
  - Two retrieval routes: a good photo with a two-word description still
    surfaces.
- **Notes:**
  - why the multilingual text model (it is the S10 evidence);
  - why pgvector rather than a separate vector store (one query, transactional
    consistency);
  - CPU only, so it fits a cheap server;
  - 60 API routes, 9 migrations, 136 tests.

### S10 — EVIDENCE · One pool, three languages
- **Headline:** "Arabic, French and English descriptions of the same object
  match: 72 times out of 72."
- **Chart:** clustered bars, top-1 hits out of 12 per language direction, two
  models (§10.1).
- **Side callout:**
  - big "72 / 72" (production model, multilingual) against "23 / 72"
    (English-only model);
  - "On queries involving Arabic, the English-only model found 4 of 48, which is
    chance level."
- **Example strip:**
  - "Lost my black Samsung Galaxy A54 at the bus station, the screen protector
    is cracked"
  - ↔ "Trouvé un téléphone Samsung noir à la gare routière, protection d'écran
    fissurée"
  - "French vs English description of this phone: similarity 0.817
    (multilingual) vs 0.276 (English-only)."
- **Footnote:** "Controlled experiment: 12 everyday objects, each described in
  English (loss) and in French and Arabic (found), reworded. 6 language
  directions × 12 queries = 72 per model. A small hand-written set: it shows the
  difference between the models, not field accuracy."
- **Notes:** with an English-only model, an Arabic report would be invisible to
  the engine. This measurement is why the multilingual model was chosen.

### S11 — EVIDENCE · Accurate where judged, fast, lean
- **Headline:** "Measured on the running prototype: accurate where judged, fast,
  and lean."
- **Four KPI tiles:**
  - **7 of 8** suggestions judged by their owners were correct.
  - **≈ 0.6 s** to embed a report and compute its matches (CPU only).
  - **< 40 ms** for every API call measured (95th percentile).
  - **1.2 GB** of memory for the whole platform, with no GPU.
- **Callout "A finding that mattered":** "To the image model, two *unrelated*
  photos look alike: the median raw similarity was 0.578 over 712 pairs. Fed
  straight into the score, that would show people other people's objects, while
  every unit test passed. We measured the distribution and recalibrated: below
  0.65 counts as no evidence. Confirmed pairs (0.861–0.949) stay strong."
  Optionally add a mini version of the histogram (§10.2).
- **Small second callout:** "The one suggestion owners rejected scored 100 %: the
  same photo file had been reused in two reports. This is why a human approves
  every handover."
- **Footnote:** "Demonstration corpus: 56 reports (24 lost, 32 found), 39 photos,
  12 wilayas, entered 28 Jul – 28 Sep 2026 by the team. Field precision will come
  from the pilot. Timings on an Intel Core i7-8850H laptop CPU."
- **Notes:** three confirmed matches were carried by their photos despite weak
  text, which is exactly the case the separate image route was built for.

### S12 — MARKET
- **Headline:** "36.2 million Algerians are online: mobile-first, urban and
  multilingual."
- **Left:** a funnel (§10.5):
  - TAM 36.2 M internet users;
  - SAM ≈ 24 M urban connected users, marked "indicative";
  - SOM: Bouira residents and visitors on the public platform; B2B hotels are
    assessed separately, followed by other dense urban markets.
- **Right, three traits, each with its number and its consequence:**
  - Mobile-first: 88.71 % of 59.10 M internet subscriptions are mobile → a web
    app that needs no install.
  - Urban: about 66.8 % of people live in cities → density drives the match rate.
  - Multilingual: Arabic, French and English, often in one sentence → one
    multilingual pool.
  - Launch segment: connected residents and visitors, alongside first partner
    hotels. Public reports come directly from users; hotel registers stay
    private and separate.
- **"Why now" box:**
  - 76.9 % of Algerians are online;
  - AI that understands meaning across three languages now runs on a cheap CPU
    server (measured);
  - card payment in dinars is available online (EDAHABIA, CIB through Chargily);
  - national startup support exists (Startup Label, Decree 20-254; ANADE
    financing).
- **Sources line:** DataReportal 2025; ARPCE Q2 2025; Macrotrends 2025.
- **Notes:** density matters more than national totals: "1,000 reports in one
  wilaya are worth more than 10,000 spread across the country."

### S13 — COMPETITION
- **Headline:** "The quadrant 'the system searches, for any object, with no
  preparation' is empty."
- **Left:** a 2×2 positioning matrix (§10.6). Sabtou alone, highlighted, in the
  top-right.
- **Right:** a compact table: competitor | strength | weakness.
  - **Social-media groups** | free, already populated | posts scroll away; no
    index; contact details exposed.
  - **Institutional desks** | hold the objects; trusted | one private register
    each; in person only. Potential integration partners after the commercial
    launch, not launch dependencies.
  - **Classified ads (e.g. Ouedkniss)** | structure, national audience | built
    for someone who already knows what they are searching for.
  - **Trackers and "Find My"** | precise for a prepared object | must be bought
    and attached before the loss, one per object.
  - **Doing nothing** | no effort | recovers nothing.
- **Notes:** in lost property, neither party knows the other exists, so neither
  can write the query that would find the other. That is the gap.

### S14 — BUSINESS MODEL
- **Headline:** "Free to report, search and claim. People pay only to unlock a
  result."
- **Left, "Always free":** reporting · searching and browsing · claiming ·
  finders never pay · the first unlock on every account.
- **Centre:** three pack cards. This is where the gold styling belongs.
  - Single unlock: **200 DZD**.
  - Pack of 3: **500 DZD**, 167 per unlock, save 16 %, highlighted as "best
    value".
  - Pack of 10: **1,200 DZD**, 120 per unlock, save 40 %.
  - Under the cards: "EDAHABIA or CIB card via Chargily Pay · credits never
    expire".
- **Right:** `locked-matches.png`, cropped to the first locked card (the
  confidence is visible, the other report is hidden, "Unlock free").
- **Bottom, "Why it works":**
  - the buyer sees the confidence before paying;
  - the price of a coffee, asked at the moment motivation is highest;
  - an unlock costs us nothing extra, because the match is already computed;
  - a match confirmed by both sides is never locked.
- **Small line:** "Average purchase 420 DZD → 404.7 DZD net of the payment fee
  (3.6 %). Pack mix assumed."
- **Notes:**
  - the paywall sells convenience, not access: every report stays publicly
    searchable;
  - the single unlock loses 7.5 % to the fee floor and the pack of 3 only 3 %,
    which is why the interface highlights the pack of 3;
  - paid accounts for institutions are an option, not in the plan.

### S15 — GO-TO-MARKET
- **Headline:** "Launch with direct public reports and private hotel registers."
- **Left, five numbered moves:**
  1. Grow the public pool through direct B2C reports from Bouira residents and
     visitors; hotel registers remain private to each hotel.
  2. Concentrate in Bouira, then expand into other dense urban markets.
  3. Own the moment of search: be visible after a loss in all three languages.
  4. Reach users through search, social media, referrals and QR codes in partner
     hotels.
  5. Lead with recovered objects: each return is the most convincing marketing
     there is.
- **Right, "Two separate launch channels":**
  - the public platform grows through direct resident and visitor reports;
  - the B2B hotel product uses private registers and guest requests;
  - hotel records do not seed the shared public pool;
  - university and government integrations may be considered after validation.
- **Bottom row**, text chips labelled "First-stage focus": Bouira residents and
  visitors · Partner hotels · Local search and social outreach · Hotel QR codes.
- **Notes:** the cold-start problem. Start locally and invite people to report
  both lost and found items directly. Hotel registers are a separate product
  workflow. Do not imply that an institutional agreement or data feed is
  required for launch.

### S16 — ORGANIZATION
- **Headline:** "A lean operation: what grows with use is computing, not people."
- **Left, team card(s)** from fill-ins 1–3. For a solo founder:
  - [Name], founder; Master 2 Computer Science (GSI/ISIL), UAMOB;
  - built the architecture, the backend and API, the AI matching engine, the
    trilingual frontend (including Arabic right-to-left), the paid tier, the
    admin console, and the Docker deployment kit;
  - supervisor: [name].
- **Right, workforce by phase (§7.8):**
  - Phase 0, demo: founders, unpaid.
  - Phase 1, pilot: founders, unpaid, moderating through the admin console.
  - Phase 2, company: 2 salaried developers, then a moderator, and an external
    accountant.
- **Bottom line:** "People decide what software can't: disputed claims are
  handled by humans, and every admin action is written to an audit log."
- **Optional thumbnail:** `admin-overview.png`, cropped.
- **Notes:** no salary is paid before the pilot has shown recovery volume and a
  measured conversion rate.

### S17 — FINANCIAL PLAN · Costs
- **Headline:** "The pilot costs about 4,900 DZD a month. The legal levies cost
  more than the servers."
- **Three phase tiles:**
  - Phase 0, demonstration: **0 DZD/month** (Oracle Cloud Always Free).
  - Phase 1, public pilot: **≈ 4,915 DZD/month** (≈ 58,975 DZD/year).
  - Phase 2, company with 2 salaries: **≈ 131,475 DZD/month**, 86 % of it
    salaries and contributions.
- **Chart:** the Phase 1 breakdown (§10.3). Infrastructure 1,956 vs legal levies
  2,833 vs domain 125.
- **Note line:**
  - "No AI provider fees and no licences: both models run on the server's CPU."
  - "Server billed in euros, costed at the parallel rate (276 DZD/€, 24 Sep 2026)
    as the cautious base case. At the official rate (152.39 DZD/€) the pilot
    costs 4,038 DZD/month."
- **Sources:** Hetzner (June 2026 prices); domain registrar (.dz); IFU and CASNOS
  levies; Algérie 360 exchange rates.
- **Notes:** running the software is the cheap part of being in business. The
  exchange rate moves the total by only 22 %, because most costs are in dinars.

### S18 — FINANCIAL PLAN · Revenue and break-even
- **Headline:** "In the base case, the pilot pays for itself from about 500
  reports a month. Salaries need national volume."
- **Formula line:** "Revenue per report = o (reports with more suggestions than
  the free unlock) × b (owners who buy) × 404.7 DZD (average net purchase)".
- **Scenario mini-table** (o, b → DZD per report):
  - Cautious: 15 %, 5 % → 3.0.
  - Base: 25 %, 10 % → 10.1.
  - Favourable: 32 %, 20 % → 25.9.
- **Chart:** break-even lines (§10.4).
- **One line:** "Year one at 200 / 500 / 1,000 reports a month: −51,415 / +4,025
  / +256,424 DZD."
- **Takeaway banner:** "The risk is commercial, not technical: volume and
  conversion, which is exactly what the pilot measures. The platform already
  records every unlock and purchase."
- **Footnote:** "Assumptions: o, b, monthly volume, and the pack mix (50/40/10 %).
  o = 32 % was measured on the demonstration corpus (18 of 56 reports have ≥ 2
  live suggestions) and is used only as the favourable value."
- **Notes:**
  - paying one founder the minimum wage needs ≈ 2,858 reports a month (base);
  - two salaries need ≈ 15,576, which is national scale;
  - so growth must be geographic, and a second revenue line, such as
    institutional accounts, may be needed.
  - The full break-even table is backup B11.

### S19 — BUSINESS MODEL · Canvas
- **Headline:** "Business Model Canvas."
- **Visual:** a standard 9-block canvas built from shapes, content from §7.8.
  - Text ≥ 11 pt; shorten bullets rather than shrink the text.
  - Value Propositions block: forest-tinted (#E9F1ED).
  - Revenue Streams block: a thin gold top rule.
- **Notes:** "The asset is the pool, not the software: the engine could be
  rebuilt; the accumulated reports and the owners' verdicts could not. And they
  compound."

### S20 — NEXT STEPS · Roadmap, and what we need
- **Headline:** "Next 12 months: from a working prototype to a measured pilot."
- **Three columns:**
  - **Done (June – October 2026).** The full product: reporting, AI matching,
    notifications, claims, paid tier, admin console, trilingual interface.
    136 automated tests pass. The deployment kit was rehearsed end to end: over
    HTTPS, a test report matched its counterpart at 94 %. If fill-in 8 = yes,
    add "Online at [URL]".
  - **Next 12 months.** Deploy publicly in Bouira → onboard the first hotel
    partners and their private registers → open B2C reporting to residents and
    visitors → activate hotel courier returns → register as an
    auto-entrepreneur and open live payments → measure match quality, recoveries
    and conversion → refine scoring from owners' verdicts.
  - **2 – 5 years.** Expand across the wilayas, dense urban ones first · consider
    institutional registers after validation and agreement · native mobile app with
    reporting from the camera · new categories (documents, vehicle papers, pets)
    · form a company and obtain the Startup Label once salaries are needed.
- **"What we need" box:**
  1. First partner hotels and direct participation from local public users.
  2. A registered activity, payment onboarding and a courier agreement.
  3. Only at Phase 2: ≈ 1.17 M DZD (company formation 283,610 + capital 100,000
     + six months of running costs 788,850). That is within the range of ANADE
     schemes (up to 10 M DZD).
  - Small line under the box: "The demo and the pilot year are self-financed (at
    most ≈ 59,000 DZD)."
- **Notes:** the pilot's measured conversion rates are what a financing
  application will need to show.

### S21 — Closing
- **Background:** forest.
- **Big line:** "Measured not by users, but by objects returned to their
  owners." This paraphrases the long-term objective in Ch.1.
- **Below:** logo, wordmark and tagline; the live URL and QR code; "Thank you.
  Questions welcome."
- **Notes:** a one-sentence close, then hand over to the jury.

---

## 6. Backup slides (after a forest "Backup" divider)

Build these **after** the main deck has been rendered and checked. They can be
simple, but they must stay clean. Priority order: B1, B2, B5, B7, B9, B11, B13,
B15, then the rest.

| # | Title | Content (from §7 / §10) |
|---|---|---|
| B1 | Risks and how we handle them | Cold start → grow public reports through direct local participation; keep hotel registers private and the launch focused geographically. Fraudulent claims → reporter-set questions, the reporter decides, one pending claim per person per item, audited moderation. Users who won't pay → first unlock free, confidence visible, coffee-level prices, and the pilot measures b. Network effects → be first where density is. Personal data → no contact details exposed; locked suggestions redacted on the server. Trust between strangers → verified claim and reporter approval. Free server reclaimed → redeploy kit; Hetzner for the pilot. |
| B2 | Calibrating image similarity | The full histogram (§10.2) and the rescaling formula. Median 0.578 → 0; 90th percentile 0.738 → 0.25; confirmed 0.861–0.949 → 0.60–0.85. About a third of unrelated pairs keep a small positive score, which is why the image channel never decides alone. |
| B3 | Matching parameters | The table in §7.5 (TEC-5). |
| B4 | Scoring, step by step | The four formulas (§7.5, TEC-6), in plain notation. |
| B5 | Matching outcomes on the corpus | 43 suggestions (23 awaiting / 7 confirmed / 1 rejected / 12 retracted); confidence bands; coverage 55 % / 32 %; claims 9; notifications 65 (§7.6, EVL-4). |
| B6 | Performance and footprint | The table in EVL-5, with the memory bar (§10.10). |
| B7 | Security and privacy | The list in TEC-7. |
| B8 | Data model | The 13 tables, one line each (TEC-8). |
| B9 | Cost tables | Phase 1 (EUR / official / parallel) and Phase 2 (FIN-4, FIN-7). |
| B10 | Payment fee per pack, and VAT | FIN-6, FIN-8. |
| B11 | Break-even and year one | FIN-11, FIN-12 tables. |
| B12 | Hosting options evaluated | FIN-2 table. |
| B13 | SWOT | ORG-5, four quadrants. |
| B14 | Marketing mix (7P) | ORG-4. |
| B15 | Limits of the evaluation, and known limitations | EVL-7. |
| B16 | Implementation schedule | The Gantt in §10.11 ("as in thesis Ch.1"). |
| B17 | Technology stack and codebase | TEC-1, TEC-2, TEC-9. |

---

## 7. Fact sheet: the only numbers you may use

The IDs are used by `NUMBERS_AUDIT.md`. Sources are listed in §7.10. Unless
marked otherwise, everything comes from the thesis.

### 7.1 Identity
- **ID-1:** Product name **Sabtou**. The wordmark is lowercase: **sabtou**.
- **ID-2:** Product copy, verbatim from the app:
  - EN: "Get back what you lost. Return what you found."
  - FR: "Retrouvez ce que vous avez perdu. Rendez ce que vous avez trouvé."
  - AR: «استعد ما فقدته. أعد ما عثرت عليه.»
  - Sub-tagline: "Algeria's lost and found registry. Report in two minutes, and
    let us do the looking." This is marketing copy, not a measurement.
  - Footer: "AI-assisted reunions."
  - Privacy line: "Your contact details stay private until you approve a claim."
- **ID-3:** Thesis title: "An AI-Powered Lost and Found Platform: Multimodal
  Matching of Item Reports Using Text and Image Embeddings".
- **ID-4:** People's Democratic Republic of Algeria · Ministry of Higher
  Education and Scientific Research · Akli Mohand Oulhadj University of Bouira ·
  Faculty of Exact Sciences · Department of Computer Science · Master's thesis,
  specialty GSI/ISIL · 2025/2026.

### 7.2 Problem, value, innovation (qualitative, Ch.1–2)
- **The three channels and why each fails:**
  - lost-property desks: one register each, none shared; in person, during
    opening hours, one desk at a time;
  - social-media groups: unstructured text that scrolls out of sight within
    hours; not indexed or filterable; nobody rereads old posts;
  - word of mouth: does not scale.
- **Core insight:** no actor is responsible for comparing a loss report with a
  discovery report.
- **Values (Ch.1):**
  - recovery instead of search;
  - comparison across languages;
  - comparison without words (photos);
  - explained suggestions rather than opaque ranking;
  - privacy by default;
  - national coverage, with proximity as part of the signal;
  - accessibility: free to report and to search, any smartphone browser, no
    installation, works on a modest connection;
  - a cost structure that allows a low price.
- **Innovation:** an "inversion of responsibility", built on three properties:
  semantic comparison, cross-lingual comparison, and visual comparison as an
  independent channel. New features:
  - automatic bidirectional matching;
  - explained confidence;
  - verification-gated recovery;
  - genuine trilingual operation, including translated match explanations;
  - a learning loop from day one.
- **Service-model shift (Ch.2, Table 2.1), Today → Sabtou:**

  | Aspect | Today | Sabtou |
  |---|---|---|
  | Who searches | The citizen, desk by desk | The system, continuously |
  | Search space | One register per institution | One national pool |
  | Availability | Opening hours, in person | Any time, from a browser |
  | Comparison basis | Human memory and keywords | Semantic and visual similarity |
  | Languages | Whichever the clerk wrote in | Arabic, French and English, compared with each other |
  | Direction | The owner must think of asking | Both sides are notified |
  | Contact | Face to face at the counter | Verified claim, then disclosure |
  | Record | Paper, private | Searchable, with restitution history |

- **For institutions (possible later extension, not a launch dependency):**
  - the register stops being a dead archive;
  - counter load falls;
  - verification is handled by the platform, with an audit trail;
  - restitution becomes measurable;
  - no change to physical handling, no software to buy.

### 7.3 Market (cited)

| ID | Fact | Source |
|---|---|---|
| MKT-1 | Population 47.40 M (Q2 2025 estimate) | ARPCE |
| MKT-2 | 36.2 M internet users; 76.9 % penetration (January 2025) | DataReportal |
| MKT-3 | 59.10 M internet subscriptions (Q2 2025): 88.71 % mobile, 11.29 % fixed | ARPCE |
| MKT-4 | 54.80 M mobile lines; mobile penetration 115.77 % | ARPCE |
| MKT-5 | Urban population ≈ 66.8 % | Macrotrends |
| MKT-6 | More than 1.8 M university students, in more than 130 institutions (2024–2025); possible later user segment | MESRS |
| MKT-7 | TAM = 36.2 M internet users | DataReportal |
| MKT-8 | SAM ≈ 24 M (36.2 M × 66.8 %). Indicative, not surveyed | derived |
| MKT-9 | SOM = Bouira public users; the hotel market is assessed separately, then expand to other dense urban markets | thesis |
| MKT-10 | Classified-ads example: Ouedkniss. Tracker examples: Apple AirTag, Samsung SmartTag | thesis |
| MKT-11 | Startup Label (Executive Decree 20-254); ANADE interest-free schemes up to 10 M DZD | startup.dz, ANADE |

### 7.4 Product (as built)
- **PRD-1:** One 5-step report form, used for both lost and found reports. It
  collects a title, description, category, colour, brand, wilaya, date, up to 2
  verification questions, and up to 5 photos.
- **PRD-2:** 11 categories: Electronics, Phones, Laptops & Tablets, Wallets &
  Purses, Keys, Bags & Luggage, Jewelry & Watches, Documents & Cards, Clothing,
  Pets, Other.
- **PRD-3:** 58 wilayas, stored as codes and shown in each language. Algeria has
  had 69 since 16 Nov 2025; adding them is a known, additive update.
- **PRD-4:** Suggestions are stored at confidence ≥ 0.55, both owners are
  notified at ≥ 0.70, and a "high confidence" badge appears at ≥ 0.85.
- **PRD-5:** Each suggestion shows a confidence % and its reasons. Example from
  the screenshot: "Same category · Same wilaya — Tizi Ouzou · Reported 13 days
  apart · Stands out from the other candidates". The reasons are sent as codes
  and translated in the reader's language.
- **PRD-6, claims:**
  - the reporter sets up to 2 verification questions;
  - the claimant answers them, with an optional message;
  - the reporter approves or rejects;
  - contact details are exchanged only on approval, and only between those two
    people;
  - questions are snapshotted onto the claim;
  - one *pending* claim per person per item;
  - the same mechanism works in both directions.
- **PRD-7, paid tier:**
  - one free unlock per account;
  - packs of 200 DZD (1 credit), 500 DZD (3, highlighted, 167 per unlock, −16 %)
    and 1,200 DZD (10, 120 per unlock, −40 %);
  - credits never expire;
  - payment through Chargily Pay (EDAHABIA, CIB);
  - prices are whole dinars, the fee is absorbed, and the price shown is the
    price paid;
  - a locked suggestion is redacted on the server: it keeps the confidence and a
    small blurred thumbnail;
  - a match confirmed by both sides is never locked.
- **PRD-8, admin console:**
  - five areas: overview (accounts, open reports, recoveries, confirm rate,
    revenue, AI queue), accounts (suspend, reactivate, verify, promote, grant
    free unlocks), reports (take down with a reason, restore, re-process, remove
    a photo), suggestions (retract) and payments;
  - every action is written to the audit log in the same database transaction;
  - actions affecting someone else require a reason;
  - the first admin can only be created from the server command line.
- **PRD-9, languages:** English, French and Arabic, 905 translation keys each.
  Arabic is right-to-left with a mirrored layout. Every route has a locale
  prefix (`/fr`, `/ar`, `/en`).
- **PRD-10, notifications:** in-app, sent when a match crosses the notification
  threshold and when a claim is submitted or resolved. Each one deep-links to
  its item or match. There is a light and a dark theme.

### 7.5 Technology
- **TEC-1, front-end:** Next.js 15 (App Router), React 19, TypeScript,
  Tailwind CSS 3.4, shadcn/ui on Radix UI, TanStack Query 5, Zustand, React Hook
  Form + Zod, next-intl, next-themes, Framer Motion, Sonner.
- **TEC-2, back-end:**
  - FastAPI, Pydantic v2, SQLAlchemy 2 + asyncpg;
  - Alembic (9 migrations);
  - PostgreSQL 16 + pgvector (HNSW indexes, cosine) + full-text search
    (unaccent, trigram);
  - Redis 7 + arq background worker;
  - PyJWT + Argon2;
  - Pillow (uploads re-encoded to WebP at quality 82, longest edge 1,600 px);
  - Caddy 2 (automatic HTTPS);
  - Docker Compose, 5 services: postgres, redis, api, worker, frontend.
- **TEC-3, models:** both run on CPU through sentence-transformers.
  - Text: `paraphrase-multilingual-MiniLM-L12-v2`, 384 dimensions.
  - Images: CLIP ViT-B/32, 512 dimensions.
- **TEC-4, architecture decisions:**
  - a modular monolith plus a background worker; the API never loads a model,
    and the worker never serves a request;
  - no inference inside an HTTP request: the API returns 201 at once and
    enqueues the job;
  - vectors live in the main database, so relational filters and similarity run
    in one query;
  - each photo is embedded separately, and the best pair wins;
  - there are two retrieval routes, text and image.
- **TEC-5, matching parameters** (all configurable):

  | Parameter | Value | Meaning |
  |---|---|---|
  | MATCH_TOPK | 50 | candidates per modality |
  | MATCH_DATE_SLACK_DAYS | 30 | half-width of the date window |
  | MATCH_W_TEXT / MATCH_W_IMAGE | 0.50 / 0.50 | modality weights |
  | MATCH_W_LEXICAL | 0.25 | share of full-text score in the text similarity |
  | MATCH_IMAGE_SIM_FLOOR | 0.65 | raw CLIP cosine treated as zero evidence |
  | BOOST category / colour / brand / wilaya / time / margin | 0.05 / 0.04 / 0.04 / 0.05 / 0.04 / 0.05 | small bounded boosts |
  | CONF_PERSIST / CONF_NOTIFY / CONF_STRONG | 0.55 / 0.70 / 0.85 | thresholds |

- **TEC-6, scoring:**
  - text: `s_text = clamp((1 − 0.25)·s_vec + 0.25·s_lex)`;
  - image: `s_img = clamp((s_raw − 0.65) / (1 − 0.65))`;
  - fusion: weighted average over the modalities actually present for both
    items, so a missing photo is never scored as a dissimilar one;
  - confidence: `c = clamp(s_comb + b_cat + b_col + b_brand + b_wil + b_time·τ +
    b_margin·μ)`;
  - category agreement counts only when both reports declare a category;
  - time is directional: a found date before the lost date is penalised by half,
    not zeroed;
  - the margin rewards a candidate that clearly beats the runner-up;
  - matching is idempotent (upsert), suggestions a later pass no longer supports
    are retracted, and notifications go out only when a pair crosses the
    threshold.
- **TEC-7, security and privacy:**
  - Argon2 password hashing (RFC 9106);
  - 15-minute access tokens and 30-day rotating refresh tokens, with reuse
    detection and a 30-second grace window;
  - the API refuses to start with a weak signing secret;
  - uploads are checked by MIME type, magic bytes and size;
  - locked suggestions are redacted on the server;
  - the credit ledger is append-only, and a row lock prevents double-spending;
  - payment webhooks are verified with HMAC-SHA256 (constant-time), and credits
    are granted only from a verified webhook;
  - rate limiting; OWASP Top 10 guidance;
  - the admin audit log is written in the same transaction as the action.
- **TEC-8, data model:** 13 tables. users · refresh_tokens · categories · items
  (lost and found in one table, with `type`) · item_images (vector 512) ·
  matches · match_feedback · claims · notifications · payments · credit_ledger ·
  match_unlocks · admin_actions. `items` carries `vector(384)`.
- **TEC-9, size:**
  - backend: 9,549 lines of Python in 104 files, with 60 API routes;
  - tests: 136 automated tests (1,310 lines), all passing;
  - frontend: 16,616 lines of TypeScript in 208 files;
  - 9 migrations.

### 7.6 Evaluation (measured on the prototype, late September 2026)
- **EVL-1, corpus:** reports entered by the team between 28 Jul and 28 Sep 2026.
  - 56 reports: 24 lost, 32 found;
  - status: 37 open, 12 matched, 3 claimed, 4 closed;
  - 36 reports with photos, 39 photos in total; 39 reports with a category;
  - 12 wilayas; 24 accounts, 1 of them an admin;
  - it contains no Arabic report.
- **EVL-2, cross-language experiment:** 12 objects × 3 languages (English loss;
  French and Arabic found, reworded); 72 queries per model.

  | Model | Top-1 | MRR | Mean sim, same object | Mean sim, other objects |
  |---|---|---|---|---|
  | Multilingual MiniLM (production) | 72/72 | 1.000 | 0.740 | 0.234 |
  | English-only all-MiniLM-L6-v2 | 23/72 | 0.452 | 0.111 | 0.044 |

  - Per direction, out of 12 (multilingual / English-only): EN→FR 12/9 · EN→AR
    12/2 · FR→EN 12/10 · FR→AR 12/0 · AR→EN 12/1 · AR→FR 12/1.
  - Queries involving Arabic, English-only model: 4 of 48, which is chance level.
  - A French and an English description of the same black Samsung phone score
    0.817 with the multilingual model and 0.276 with the English-only one.
- **EVL-3, image calibration:**
  - over 712 photo pairs from different reports that were not confirmed matches,
    the raw CLIP similarity has a median of 0.578 and a 90th percentile of 0.738;
    31.9 % of these pairs score ≥ 0.65;
  - the 5 confirmed same-object pairs score 0.861–0.949;
  - after the floor (0.65): the median becomes 0, the 90th percentile 0.25, and
    the confirmed pairs 0.60–0.85.
- **EVL-4, matching outcomes:**
  - 43 suggestions created: 23 awaiting the owners (mean confidence 0.685),
    7 confirmed (mean 0.771, range 0.567–0.965), 1 rejected (1.000), 12 expired
    or retracted (mean 0.626);
  - confidence bands: 6 at ≥ 0.85, 7 at 0.70–0.85, 30 at 0.55–0.70;
  - coverage: 31 of 56 reports (55 %) have ≥ 1 live suggestion, and 18 (32 %)
    have ≥ 2; a report with any suggestion has 2.0 on average;
  - owners judged 8 suggestions: 7 correct;
  - the rejected one scored 1.000 because both reports carried the same photo
    file, yet its owner judged them to be different objects;
  - the three lowest confirmed suggestions (0.567, 0.567, 0.577) were carried by
    their photos (calibrated image 0.68–0.85 against text 0.14–0.24);
  - claims: 9 submitted, 4 approved, 2 rejected, 3 pending;
  - notifications: 65 (43 match, 12 confirmation, 9 claim, 1 system);
  - a matching pass examined 15.8 candidates on average and kept 2.0;
  - re-running the matcher over the whole corpus sent no duplicate notification.
- **EVL-5, performance** (Intel Core i7-8850H, CPU only; median / p95):
  - encode one text: 24 / 28 ms;
  - encode one photo (1,200 × 900): 98 / 147 ms;
  - `embed_item` (text + all photos): mean 0.50 s, max 1.33 s;
  - `run_matching`: 0.09 s;
  - API: browse 17 / 39 ms; item detail 9 / 14 ms; keyword search 16 / 38 ms;
    search with a misspelling 13 / 18 ms;
  - memory: worker 872 MB, API 142, frontend 105, PostgreSQL 56, Redis 7, total
    1,182 MB;
  - container images: worker 1.94 GB, API 416 MB, frontend 313 MB;
  - photos: mean 63 KB, median 30 KB; the 39 photos take 3.2 MB.
- **EVL-6, deployment rehearsal:** the data import reproduced identical row
  counts. A report submitted over HTTPS was embedded and matched to its
  counterpart at **94 %** confidence. The worker was also built for ARM64.
- **EVL-7, limits (be honest about these):**
  - the corpus is small and built by the team;
  - it contains no Arabic report;
  - notification text is still generated in English (the explanations are
    translated);
  - no real payment has been processed;
  - recovery rates need a real pilot.

### 7.7 Finance (Ch.6; public prices consulted late September 2026)
- **FIN-1, exchange rates (24 Sep 2026):** official 152.39 DZD/€; parallel
  276 DZD/€. The base case uses the parallel rate, the more expensive of the two.
- **FIN-2, hosting offers, checked against the measured needs:**

  | Offer | Resources | €/month | Verdict |
  |---|---|---|---|
  | Render free | 512 MB, sleeps after 15 min | 0 | too small: the worker alone needs 872 MB |
  | Oracle Cloud Always Free | 2 ARM cores, 12 GB, 200 GB | 0 | demonstration |
  | Azure for Students | $100 credit for 12 months, no card | 0 | fallback for the demo |
  | Hetzner CX23 | 2 vCPU, 4 GB, 40 GB NVMe, 20 TB traffic | 5.49 | pilot |
  | Hetzner CAX11 | 2 ARM vCPU, 4 GB, 40 GB NVMe | 5.99 | alternative |
  | Hetzner CX33 | 4 vCPU, 8 GB, 80 GB NVMe | 8.49 | growth |

- **FIN-3, Phase 0 (demonstration):** 0 DZD/month on the Oracle Always Free ARM
  server, with an sslip.io hostname, free HTTPS and simulated payments. Risk:
  Oracle reclaims a server whose CPU, network *and* memory use stay below 20 %
  for 7 days.
- **FIN-4, Phase 1 (pilot), per month:**

  | Line | € | DZD official | DZD parallel |
  |---|---|---|---|
  | Server, Hetzner CX23 | 5.49 | 837 | 1,515 |
  | Public IPv4 | 0.50 | 76 | 138 |
  | Backups (+20 %) | 1.10 | 167 | 303 |
  | Domain .dz (1,500 DA/year) | — | 125 | 125 |
  | HTTPS (Let's Encrypt via Caddy) | — | 0 | 0 |
  | E-mail (Brevo free, 300/day) | — | 0 | 0 |
  | IFU, annual minimum 10,000 | — | 833 | 833 |
  | CASNOS, 24,000/year | — | 2,000 | 2,000 |
  | **Total per month** | **7.09** | **4,038** | **4,915** |
  | **Total per year** | **85.06** | **48,462** | **58,975** |

  - Infrastructure 1,956 DZD vs levies 2,833 DZD per month, at the parallel rate.
- **FIN-5, Chargily fees:** no subscription. The Starter plan is free for the
  first 300 transactions or 300,000 DZD. After that, the Comfort plan charges
  1.5 % per transaction (minimum 15 DZD), includes 1 free payout per month, and
  charges 2 % on refunds.
- **FIN-6, fee per pack:**

  | Pack | Price | Fee | Share | Net |
  |---|---|---|---|---|
  | 1 unlock | 200 | 15.0 | 7.5 % | 185.0 |
  | Pack of 3 | 500 | 15.0 | 3.0 % | 485.0 |
  | Pack of 10 | 1,200 | 18.0 | 1.5 % | 1,182.0 |
  | Average purchase | 420 | 15.3 | 3.6 % | 404.7 |

  - The average assumes a mix of 50 / 40 / 10 %, which gives 2.7 unlocks per
    purchase.
- **FIN-7, Phase 2 (company), per month:**

  | Line | DZD |
  |---|---|
  | Hetzner CX33 server, IPv4 and backups (10.69 €) | 2,950 |
  | Domain | 125 |
  | Accountant (range 8,000–30,000) | 15,000 |
  | Two developers at 45,000 gross each | 90,000 |
  | Employer contributions (26 %) | 23,400 |
  | **Total** | **131,475** |

  - That is 1,577,699 DZD per year; 86 % of it is salaries and contributions.
- **FIN-8, as a company:** VAT 19 %. An average purchase of 420 DZD then nets
  337.6 DZD, against 404.7 under auto-entrepreneur status.
- **FIN-9, legal:**
  - auto-entrepreneur status: IFU at 0.5 % of turnover (minimum 10,000 DZD a
    year), CASNOS at 24,000 DZD a year, turnover ceiling 5,000,000 DZD;
  - SARL formation: 283,610 DZD, plus 100,000 DZD of capital;
  - Startup Label: companies only; IBS exemption for 4 years, plus 2 on renewal;
  - national minimum wage: 24,000 DZD a month.
- **FIN-10, revenue model:** revenue per report = o × b × p̄.
  - o: share of reports with more suggestions than the free unlock covers;
  - b: share of those owners who buy;
  - p̄: average net purchase, 404.7 DZD.

  | Scenario | o | b | Net DZD per report |
  |---|---|---|---|
  | Cautious | 15 % | 5 % | 3.0 |
  | Base | 25 % | 10 % | 10.1 |
  | Favourable | 32 % (measured on the corpus) | 20 % | 25.9 |

- **FIN-11, break-even per month:**

  | Level | Cost DZD/month | Purchases | Unlocks | Reports (cautious / base / favourable) |
  |---|---|---|---|---|
  | A: pilot costs | 4,915 | 12.1 | 33 | 1,620 / 486 / 190 |
  | B: A + one minimum wage | 28,915 | 71.4 | 193 | 9,527 / 2,858 / 1,117 |
  | C: company with 2 salaries (net after 19 % VAT) | 131,475 | 389.4 | 1,052 | 51,919 / 15,576 / 6,085 |

- **FIN-12, year one of the pilot** (server at the parallel rate):

  | | Cautious | Base | Favourable |
  |---|---|---|---|
  | Reports per month / per year | 200 / 2,400 | 500 / 6,000 | 1,000 / 12,000 |
  | Purchases / unlocks sold | 18 / 49 | 150 / 405 | 768 / 2,074 |
  | Revenue | 7,560 | 63,000 | 322,560 |
  | Payment fees (first 300 purchases free) | 0 | 0 | 7,160 |
  | Total costs | 58,975 | 58,975 | 66,136 |
  | **Result for the year** | **−51,415** | **+4,025** | **+256,424** |
  | Result per month | −4,285 | +335 | +21,369 |

  - In none of the three scenarios can the pilot pay its founders.
- **FIN-13, financing:**
  - the demo costs nothing and the pilot year at most ≈ 59,000 DZD, both
    self-financed;
  - Phase 2 needs formation (283,610) + capital (100,000) + six months of costs
    (788,850) ≈ **1.17 M DZD**;
  - that is within the range of ANADE schemes (up to 10 M DZD) and of the public
    startup financing the Label gives priority access to.

### 7.8 Organization, partners, go-to-market, canvas
- **ORG-1, workforce:**

  | Role | Phase 0 (demo) | Phase 1 (pilot) | Phase 2 (company) |
  |---|---|---|---|
  | Development and operation | founders, unpaid | founders, unpaid | 2 salaried developers |
  | Moderation and support | founders | founders, through the console | the developers, then a moderator |
  | Partner hotels and courier | founders | founders | founders |
  | Accounting | — | founders (simplified regime) | external accountant |
  | Salaried staff | 0 | 0 | 2 |

- **ORG-2, key partners:**
  - first phase: partner hotels, a courier, Chargily and hosting providers;
  - public users join directly through the B2C platform and local outreach;
  - later option: universities, transport operators, airports, stations,
    municipalities and commercial centres, subject to agreement;
  - incubator, Algeria Venture and ANADE are optional later support or financing
    routes, not launch requirements.
- **ORG-3, go-to-market:**
  1. Grow the public pool with direct B2C lost and found reports.
  2. Onboard hotels separately; their registers stay private.
  3. Concentrate in Bouira, then other dense urban markets.
  4. Reach people through search, social media, referrals and hotel QR codes.
  5. Lead with recovered objects.
  - Demand is event-driven: nobody looks for the service until something is
    lost.
- **ORG-4, marketing mix (7P):**
  - **Product:** a trilingual platform that compares every loss with every
    discovery, on text and images, with a verification handshake.
  - **Price:** reporting, search and claims are free and finders never pay;
    unlocks cost 200 DZD, or 167 and 120 in packs of 3 and 10; the first unlock
    is free; it is an impulse purchase, not a subscription.
  - **Place:** the web from any smartphone browser, plus QR codes and information
    at partner hotels.
  - **Promotion:** search visibility in AR/FR/EN; social media; hotel QR codes;
    local referrals and recovery stories.
  - **People:** a small technical team, with moderation growing alongside claim
    volume.
  - **Process:** report → automatic matching → notification → verified claim →
    approved handover → closure.
  - **Physical evidence:** the interface, notifications, published recovery
    statistics, and the service's presence at partner hotels.
- **ORG-5, SWOT:**
  - **Strengths:**
    - a working multimodal engine;
    - genuinely multilingual;
    - privacy-preserving claims;
    - no per-request AI cost;
    - explained confidence;
    - an open-source stack with no licence fees.
  - **Weaknesses:**
    - **cold start** (the found side is scarce);
    - micro-payments of 200–1,200 DZD with an unmeasured conversion rate;
    - hand-tuned scoring;
    - a small team with no track record;
    - reliance on honesty (questions mitigate it);
    - validated on a demo corpus, not in the field.
  - **Opportunities:**
    - 76.9 % internet penetration and 115.77 % mobile penetration;
    - an empty automatic-matching quadrant;
    - optional future integration with institutions holding registers;
    - Startup Label and ANADE;
    - more than 1.8 M students as a possible later user segment;
    - adjacent categories (documents, vehicle papers, pets).
  - **Threats:**
    - a social network adding structured lost-and-found;
    - abuse (fraudulent claims, spam, locating people rather than objects);
    - personal-data obligations;
    - network effects favour whoever reaches density first;
    - users searching by hand instead of paying;
    - low trust in handovers between strangers.
- **ORG-6, Business Model Canvas (Ch.7):**
  - **Key partners:**
    - partner hotels and a courier;
    - Chargily Pay (EDAHABIA, CIB);
    - hosting provider(s);
    - later option: institutional integrations after validation and agreement.
  - **Key activities:**
    - operating the platform and its engine;
    - moderating reports, accounts and claims;
    - onboarding hotels and growing direct public reports;
    - measuring conversion and recoveries.
  - **Key resources:**
    - the multimodal, multilingual engine;
    - **the pool of reports**, which grows with use;
    - owners' verdicts (labelled data);
    - the credit ledger and payment integration;
    - the founding team.
  - **Value propositions:**
    - *for people who lost something:* the platform compares continuously,
      across AR/FR/EN; a photo matches without words; confidence comes with
      reasons;
    - *for finders:* report free in a few minutes; contact only after an
      approved claim;
    - *for hotel partners:* a private register, guest requests and courier returns.
  - **Customer relationships:**
    - self-service, no install;
    - a notification when a match appears;
    - the first unlock free, to prove the result;
    - human moderation of disputes.
  - **Channels:**
    - the mobile web;
    - QR signage at partner hotels;
    - local referrals;
    - search engines at the moment of loss;
    - social-media lost-and-found groups.
  - **Customer segments:**
    - *paying:* people who lost something and received a suggestion;
    - *free and essential:* finders, hotel partners and public report contributors;
    - *launch:* Bouira residents, visitors and first partner hotels.
  - **Cost structure:**
    - the pilot at ≈ 4,900 DZD/month (servers 1,956, IFU + CASNOS 2,833,
      domain 125);
    - Chargily at 1.5 % with a 15 DZD minimum (3.6 % of an average purchase);
    - no AI provider and no licences;
    - a company with 2 developers at ≈ 131,500 DZD/month, 86 % of it salaries.
  - **Revenue streams:**
    - unlocks sold as packs: 200 / 500 / 1,200 DZD;
    - 1 free unlock; reporting, search and claims free;
    - ≈ 10 DZD per report in the base case;
    - the pilot is covered from ≈ 500 reports/month;
    - *option, not in the plan:* paid institutional accounts.

### 7.9 Objectives and timeline
- **PLN-1, short term (first 12 months):**
  - production and a B2C public launch in Bouira alongside first B2B hotel
    partners;
  - grow public reports directly from residents and visitors; keep hotel
    registers private and separate;
  - no university or government data feed is required for launch;
  - an operational report volume concentrated in the pilot wilayas;
  - measure real quality: confirm and reject rates, precision at the
    notification threshold, recovery rate;
  - learned scoring, with calibration by Platt scaling or isotonic regression;
  - open real payments: auto-entrepreneur status plus a Chargily merchant
    account;
  - presence at the moment of loss, through search.
- **PLN-2, long term (2–5 years):**
  - extend across the wilayas, dense urban ones first;
  - consider institutional registers after the commercial pilot is validated
    and appropriate agreements are in place;
  - a native mobile app with reporting from the camera;
  - new categories: documents, vehicle papers, pets;
  - become the reference platform, "measured not by user count but by the
    number of objects actually returned";
  - stay financially sustainable with no charge to report or search;
  - incorporate and obtain the Startup Label when salaries are needed.
- **PLN-3, future work (Conclusion):**
  - a Bouira field pilot;
  - learned scoring, per category;
  - cross-modal matching (words ↔ photo);
  - complete localisation: notifications as codes, plus the 11 new wilayas;
  - institutional integration;
  - a native app.
- **PLN-4, timeline:**
  - the thesis Gantt (Ch.1) shows milestones M0–M8 over 16 weeks, June to
    September 2026. **It is still flagged "adjust to real dates", so confirm
    with the user before showing dates.** Otherwise show phases only.
  - Git and file history (verifiable): design documents in June 2026 → code from
    22 Jul 2026 → trilingual UI and text/image similarity in early August → paid
    tier, claims, matching revision and evaluation in August–September → admin
    console on 30 Sep and the deployment kit on 1 Oct 2026 → thesis committed on
    3 Oct 2026.

### 7.10 Sources (short form for slide footers)
- **Market:**
  - ARPCE, *Observatoire du marché de l'Internet et de la téléphonie mobile*,
    Q2 2025;
  - DataReportal, *Digital 2025: Algeria*;
  - Macrotrends, *Algeria Urban Population*;
  - MESRS, *Rentrée universitaire 2024–2025*;
  - startup.dz (Decree 20-254); ANADE.
- **Costs:**
  - Hetzner, *Price adjustment, 15 June 2026*, and cloud plan specs;
  - CloudTally (backups +20 %, IPv4);
  - Oracle *Always Free* documentation; TerminalBytes (2026 free-tier change);
  - Hostarts (.dz domain); Brevo; Chargily Pay pricing;
  - Algérie 360 (exchange rate, 24 Sep 2026);
  - UpGrowth (auto-entrepreneur levies, SARL formation, VAT, Startup Label);
  - CTA DZ (junior developer salary).
- **Measurements:** "Measured on the Sabtou prototype, September 2026 (thesis
  Ch.5)".

---

## 8. Visual identity

The deck reuses the product's own design system ("calm utility, with a spark").
Three colour axes stay strictly apart:
- the forest green **brand**;
- **semantic** colours, which only ever mean something (lost = rose,
  found = teal);
- the **gold** used only where money is involved.

### Colours

| Token | Hex | Use |
|---|---|---|
| Forest (brand) | `#1F4C36` | dark slides, primary shapes, key numbers, logo |
| Green (lifted) | `#3AA674` | secondary series and accents on paper |
| Mint (spark) | `#7FD3A8` | highlights **on dark slides only**; logo dot |
| Paper | `#FBFBF9` | content slide background |
| White | `#FFFFFF` | cards on paper |
| Ink | `#141F1A` | headlines and body text on paper |
| Muted ink | `#596961` | captions, footers, secondary text |
| Border | `#E6E6E0` | card borders, table rules |
| Wash | `#E9F1ED` | highlight cards and callouts (with a 4 pt forest left border) |
| On-dark text | `#F7F7F2` | text on forest |
| **Lost** (rose) | `#C81E34` · tint `#FDEDEF` | **only** to mean "lost" |
| **Found** (teal) | `#14727B` text · `#0D929C` fills · tint `#E7F7F9` | **only** to mean "found" |
| Amber | `#EB980A` | "in progress" states only (rarely needed) |
| **Gold foil** | `#BE902D` → `#ECC665` → `#865A27` (3-stop gradient) | **only** money: price packs, unlock chip, revenue block |
| Gold ink | `#7C541D` | gold text on light backgrounds |
| Champagne | `#FBF6E9` | background of money cards |
| Ink on gold | `#352209` | text on gold fills |
| Neutral series | `#B9C1BC` | the comparison/"other" series in charts |

**Rules:**
- Never pair red and green to mean bad and good; rose/teal *is* the product's
  lost/found pair.
- Gold is the only gradient in the deck.
- No other colours.

### Typography
- **Segoe UI** throughout: Segoe UI Semibold or Bold for headlines and numbers,
  Segoe UI for body. It ships with Windows and covers Arabic.
- The brand's web font, Geist, is **not** installed on presentation PCs; do not
  use it.
- If your toolchain measures text in a browser that lacks Segoe UI, use
  **Arial** everywhere instead. Consistency beats brand fidelity.
- **Sizes:**
  - section label 11–12 pt, caps, letter-spaced, forest;
  - headline 30–36 pt, at most 2 lines;
  - body 16–20 pt;
  - table text ≥ 12 pt (≥ 11 pt on backup slides);
  - KPI numbers 54–80 pt;
  - footers and sources 9–10 pt, muted ink.

### Layout
- Margins 0.6 in at the sides and 0.5 in top and bottom, on a 12-column grid.
- The headline sits in the same position on every content slide.
- One idea per slide, plenty of white space, left-aligned text.
- **Footer on content slides:** small logo + "sabtou" at the left, the source
  line if any next to it, the slide number at the right.
- **Dark (forest) slides:** S1, S2, S21, and the backup divider. Use paper text,
  with mint for emphasis.

### Components
- **KPI tile:** a big forest number, a one-line caption in ink, and an optional
  small source.
- **Card:** white fill, 1 pt `#E6E6E0` border, rounded corners, optional soft
  shadow.
- **Callout:** wash fill with a 4 pt forest left border.
- **Browser frame** for screenshots: a rounded rectangle with a thin top bar
  (`#F1F1EC`) and three small dots, and a subtle shadow. Lock the aspect ratio;
  never stretch.
- **Money card:** champagne fill and a gold border. The "Best value" ribbon has
  a gold gradient with ink-on-gold text.
- **Lost/found chips:** small rounded labels, white text on rose ("Lost") or on
  teal ("Found"), as in the app.

### Imagery
- Product screenshots are the only images. Do not use:
  - stock photos or AI-generated images;
  - robots, glowing brains, circuits, neon "AI" gradients;
  - emoji or clip-art.
- Icons, if your toolchain has a monoline set, go in forest. Otherwise use none.

### The logo
Source file: `frontend/src/app/icon.svg`.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#1F4C36"/><path d="M9 23.5H18.5A3.5 3.5 0 0 0 18.5 16.5H13.5A3.5 3.5 0 0 1 13.5 9.5H17" fill="none" stroke="#F7F7F2" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22.8" cy="9.5" r="2.5" fill="#7FD3A8"/></svg>
```

- It is a rounded forest square with an off-white "S" path and a mint dot.
  Render it to a PNG of at least 1024 px (the 180 px `apple-icon.png` is too
  small), or redraw it with shapes.
- **On forest slides** use an inverted mark: a `#F7F7F2` square, a forest "S"
  and a `#3AA674` dot. The original square would disappear into the background.
- **Wordmark:** "sabtou", lowercase, bold, slightly tight letter-spacing, next
  to the mark (as in the app header).

---

## 9. Assets

All screenshots are in `thesis/figures/`. They are 1440 × 900 unless noted, and
were captured from the running prototype on demo data. The names you see in them
(e.g. "Yacine", "Sabtou Admin") are demo accounts. Never present them as real
users. Crop boxes are given in pixels (left, top, right, bottom); they are
approximate, so check every crop visually.

| File | Shows | Use on | Crop |
|---|---|---|---|
| `home.png` | Landing: hero, search, "How it works" | S5 | (0, 0, 1440, 600) |
| `report-form.png` | Report wizard, step 2/5, the 11 categories | S7 | (360, 80, 1080, 640) |
| `item-matches.png` (966×430) | Confirmed suggestion at 86 % with its reasons | S7 (or S8) | none |
| `locked-matches.png` (966×800) | Locked suggestions at 67 %, "Unlock free", "first unlock is free" banner | S14 | (0, 0, 966, 480) |
| `billing.png` | Credit page: balance, 1 free unlock, the three packs | S14 (alt.) / B10 | packs row (220, 380, 1220, 620) |
| `claim.png` | "Prove it's yours" dialog, on a USB stick found in a lecture hall in Constantine | S7 | dialog (464, 206, 976, 694), or full |
| `admin-overview.png` | Admin KPIs: 24 accounts, 37 open reports, 3 recovered, confirm rate 88 % (7 of 8 judged) | S7, S16 | (240, 64, 1440, 300) |
| `arabic-rtl.png` | Dashboard in Arabic, mirrored right-to-left | S8 inset | full, or (200, 0, 1440, 830) |
| `dashboard.png` | Personal dashboard (EN) | demo fallback / backup | full |
| `notifications.png` | Notification centre | demo fallback / backup | full |
| `auth-login.png` (640×540) | Sign-in form | not needed | — |
| `browse.png` | Browse with filters | **avoid**: it shows a junk test report titled "kjkk" | — |

- **Logo:** see §8.
- **QR code:** generate one for the live URL (fill-in 7) and save it to
  `presentation/assets/qr.png`. Use dark forest on white, with a quiet zone of
  at least 4 modules.
- **Thesis diagrams:** for *reference* only, they are in `D:\thesis-build\main.pdf`.
  - p.19 Gantt, p.25 market funnel, p.28 positioning, p.31 service process;
  - p.40 architecture, p.43 ER diagram, p.44 matching pipeline, p.47 CLIP
    histogram;
  - p.50 sequence, p.51 use cases, p.72 break-even, p.74 Business Model Canvas.
  - Rebuild them natively in the deck's colours; do not paste thesis images.

---

## 10. Chart and diagram data

Build charts as **native PowerPoint charts** so they stay editable. Use direct
data labels, no 3-D, and no legend where direct labels fit.

**10.1 Cross-language retrieval** (clustered bars, top-1 hits out of 12):

| Direction | Multilingual (production) | English-only |
|---|---|---|
| EN → FR | 12 | 9 |
| EN → AR | 12 | 2 |
| FR → EN | 12 | 10 |
| FR → AR | 12 | 0 |
| AR → EN | 12 | 1 |
| AR → FR | 12 | 1 |

- Colours: multilingual forest `#1F4C36`; English-only neutral `#B9C1BC`.
- Totals: 72/72 vs 23/72.

**10.2 Raw CLIP similarity, 712 unrelated photo pairs** (columns, bin start →
count):
- 0.25 → 2 · 0.30 → 9 · 0.35 → 43 · 0.40 → 41 · 0.45 → 81
- 0.50 → 109 · 0.55 → 98 · 0.60 → 102 · 0.65 → 100 · 0.70 → 78
- 0.75 → 24 · 0.80 → 6 · 0.85 → 9 · 0.90 → 8 · 0.95 → 2

Add three overlay shapes aligned to the axis:
- a dashed ink vertical line at 0.65, labelled "floor 0.65";
- five forest triangles at 0.861, 0.886, 0.887, 0.949 and 0.949, labelled "same
  object, confirmed by owners";
- an optional label at 0.578: "median 0.578".

Bars use the neutral colour `#B9C1BC`. Note in the footnote: the upper tail
includes photos reused across demo reports and pairs whose owners haven't ruled
yet.

**10.3 Phase 1 monthly cost, parallel rate** (horizontal bars or one stacked
bar):
- Infrastructure 1,956 = server 1,515 + IPv4 138 + backups 303. Forest.
- Legal levies 2,833 = CASNOS 2,000 + IFU 833. Muted ink.
- Domain 125. Neutral.
- Total 4,915.

**10.4 Break-even** (lines; x = new reports per month, 0–3,000; y = net revenue,
DZD per month, 0–36,000):
- **Scenario lines** (y = slope × x):
  - favourable 25.901, forest, 3 pt;
  - base 10.117, `#3AA674`, 3 pt;
  - cautious 3.035, muted ink, 2 pt.
- **Cost levels:** horizontal dashed ink lines at 4,915 ("A: pilot costs") and
  28,915 ("B: + one minimum wage"). Label level C (131,475) in a note: "far
  above the chart".
- **Crossing points** with level A: favourable 190 · base 486 · cautious 1,620.

**10.5 Market funnel** (three stacked rounded bars, narrowing):
- TAM 36.2 M internet users;
- SAM ≈ 24 M urban connected (36.2 M × 66.8 %), indicative;
- SOM: Bouira public users; assess the B2B hotel market separately, then
  expand to other dense urban markets.

**10.6 Positioning matrix** (x = who searches, manual → automatic; y = works on
any object without preparation, no → yes; coordinates 0–1):
- Social-media groups (0.22, 0.75);
- Institutional desks (0.22, 0.49);
- Classified ads (0.40, 0.27);
- Bluetooth trackers (0.77, 0.18);
- "Find My" device (0.77, 0.06);
- **Sabtou (0.76, 0.76)**, in a forest box; the top-right quadrant gets a light
  wash.

**10.7 User journey (S6).**
- Inputs:
  - "Person who lost → Lost report" (rose chip);
  - "Person who found → Found report + verification questions" (teal chip);
  - "Later partner institution → possible agreed register integration" (teal,
    dashed, "future option").
- The inputs converge on a forest box: "Sabtou AI matching · ≈ 0.6 s".
- Then the steps:
  - "Ranked suggestions + reasons · both notified at ≥ 70 %";
  - "Unlock: first free" (gold chip);
  - "Claim: answer the reporter's questions";
  - "Reporter approves → contact exchanged → handover → recovered".
- A loop arrow from the last step back to the engine: "outcome stored as
  training data".

**10.8 Architecture (S9)**, simplified:
- Browser (phone or desktop) → Caddy (automatic HTTPS) → Next.js 15 (/fr /ar
  /en) → FastAPI API (/api/v1, 60 routes).
- From the API:
  - "enqueue" → Redis 7 queue → **AI worker** (multilingual MiniLM, text
    384-d · CLIP ViT-B/32, photos 512-d);
  - read/write ↔ **PostgreSQL 16 + pgvector** (relational · full-text ·
    vectors). The worker writes vectors and matches there too.
- API ↔ Chargily Pay (checkout, signed webhook).
- Caption: "The API never loads a model; the worker never serves a request."

**10.9 Matching pipeline (S9)**, five chevrons:
1. **Embed:** text → 384-d; each photo → 512-d.
2. **Retrieve:** opposite type, still open, ±30 days; top 50 by text ∪ top 50
   by photo.
3. **Score:** meaning plus 25 % exact words; photo similarity calibrated (floor
   0.65); weights rebalanced when a photo is missing.
4. **Confidence:** plus small boosts for category, colour, brand, wilaya,
   plausible dates, and standing out from the runner-up.
5. **Act:** kept at ≥ 55 % · both notified at ≥ 70 % · "high confidence" at
   ≥ 85 %.

**10.10 Memory footprint** (bars, MB):
- Worker 872 · API 142 · Frontend 105 · PostgreSQL 56 · Redis 7 → total 1,182.

**10.11 Gantt** (backup B16, as in thesis Ch.1; 16 weeks: June = wk 1–4,
July = 5–8, August = 9–12, September = 13–16):

| Milestone | Weeks |
|---|---|
| M0 Architecture and data model | 1–3 |
| M1 Infrastructure, Docker, migrations | 3–5 |
| M2 Authentication and accounts | 5–7 |
| M3 Items, images, browse and search | 6–8 |
| M4 Embedding pipeline (worker) | 8–10 |
| M5 Matching engine | 9–11 |
| M6 Notifications, claims, paid matching | 10–12 |
| M7 Administration and moderation | 11–13 |
| M8 Hardening, testing, deployment | 12–15 |
| Thesis writing and defence preparation | 12–16 |

- Milestones: "Working prototype" at week 12, "Defence" at week 16.
- Label the slide "as planned in the thesis"; real dates per §7.9 (PLN-4).

---

## 11. Speaker notes

- Every slide gets notes in the slide's notes pane. Start each with its timing,
  e.g. `[0:45]`.
- Most slides take 60–140 words (≈ 130 words a minute). The demo slide has a
  step-by-step script instead.
- **Voice:** first person, following fill-in 2. A solo founder says "I built…"
  but "Sabtou does…"; a team says "we". Write it conversationally, in short
  sentences that are easy to say aloud.
- Use exactly the numbers on the slide. Notes may add a number only if it is in
  §7.
- End each note with a one-line transition to the next slide.
- Where a slide invites a question, add an "If asked:" line with the short
  answer from §12.

---

## 12. Q&A preparation

Put these answers in the notes of the relevant slides, and keep this list for the
presenter.

1. **"How is this different from a Facebook group?"** Groups leave the comparing
   to human attention: posts scroll away within hours, nothing is indexed or
   filtered, and nobody rereads last month's posts. Sabtou compares each new
   report with the whole opposite pool, and keeps comparing for as long as the
   report is open. It works across languages and photos, and it never exposes
   anyone's contact details.
2. **"What about the cold start?"** The public pool grows from direct lost and
   found reports by residents and visitors, so we start in Bouira and build
   local participation through search, social media, referrals and hotel QR
   codes. Hotel registers are private and serve each hotel's guests separately.
   University and government integrations can be considered after the B2B and
   B2C launch is validated.
3. **"Why would anyone pay if every report is searchable?"** The paywall sells
   convenience, not access; searching by hand stays free. The first unlock is
   free, and the confidence is visible before paying. The buying rate is not
   measured yet: that is why the plan uses 5 / 10 / 20 % scenarios, and why the
   pilot measures it. The platform records every unlock and purchase.
4. **"How accurate is it really?"** On the demo corpus, owners judged 8
   suggestions and 7 were correct. In the controlled experiment, cross-language
   matching scored 72/72. Both are small samples built by the team. They show
   that the engine works and that the model choice is right; field precision and
   recovery rates are what the pilot measures.
5. **"What about fraud?"** The reporter sets the verification questions and
   decides alone. There is one pending claim per person per item, and contact
   details are released only after approval. Admins can suspend accounts, take
   down reports and retract suggestions, and each action is logged in the same
   transaction. The rejected suggestion that scored 100 % shows why a human
   decides.
6. **"Privacy?"** No contact details appear in any report or match. Locked
   suggestions are redacted on the server, not just blurred in the browser.
   Disclosure happens only through an approved claim. Personal-data obligations
   around photos are listed as a threat in the SWOT.
7. **"Why not use ChatGPT or a cloud AI API?"** Per-request fees would make free
   reporting and a 200 DZD unlock impossible. Open models run locally on a CPU
   (1.2 GB in total), and the data never leaves our server. For text compared
   with text, which is the main comparison, a dedicated multilingual sentence
   encoder is both stronger and cheaper.
8. **"Why pgvector rather than FAISS or Pinecone?"** The core query mixes
   filters (opposite type, open, date window) with similarity. One SQL query does
   both, with transactional consistency. A separate vector store would have to
   retrieve loosely and filter in application code. At the scale of the first
   years, that trade isn't worth it.
9. **"Why CLIP for photos, and not one model for both?"** Most comparisons are
   text against text, where a dedicated multilingual encoder is stronger and
   cheaper than CLIP's text tower. CLIP's text side stays available for future
   cross-modal matching.
10. **"Why a web app and not a mobile app?"** 88.71 % of internet subscriptions
    are mobile, and at the moment of loss, downloading an app is the friction
    that loses the report. A responsive web app works in any phone browser. A
    native app, with reporting from the camera, is a long-term goal.
11. **"Is it profitable?"** In the base case, the pilot covers its running costs
    from about 500 reports a month. One minimum wage needs about 2,858 reports a
    month, and two salaries about 15,576, which is national volume. Paid
    institutional accounts are an option for a second revenue line. The risk is
    commercial, and the pilot measures it.
12. **"Why the parallel exchange rate?"** It is the cautious choice: foreign
    subscriptions are paid with currency that is not always obtained at the
    official rate. It moves the pilot total by only 22 % (4,038 vs 4,915 DZD),
    because most costs are in dinars.
13. **"Which legal form?"** Auto-entrepreneur for the pilot: IFU at 0.5 %
    (minimum 10,000 DZD a year), CASNOS 24,000 DZD a year, a turnover ceiling of
    5 M DZD. A SARL with the Startup Label once salaries are needed: 283,610 DZD
    plus 100,000 of capital; IBS exemption for 4 + 2 years.
14. **"What if the free server is reclaimed?"** That is acceptable for a demo:
    the deployment kit redeploys it in minutes. The pilot moves to a Hetzner
    CX23 at 5.49 € a month.
15. **"There are 69 wilayas now."** Yes; the product has the 58 that existed
    before 16 Nov 2025. The new codes extend the sequence, so adding them is an
    additive change to one module and its client mirror. It is on the roadmap.
16. **"Has a real payment gone through?"** Not yet. Checkout runs on a simulated
    provider with the same interface. The Chargily adapter follows the v2 API,
    and its webhook signature check is tested. Going live needs a merchant
    account, which needs a registered activity; that is a pilot step.
17. **"How will matching improve?"** Every confirmation and rejection is stored
    next to the scores that produced it. That data will fit the weights per
    category and calibrate confidence into a probability (Platt scaling or
    isotonic regression). The parameters already live in configuration, behind
    one scoring interface.
18. **"Notifications are in English?"** That is a known limitation. The
    explanations are translated for each reader; the notification text will move
    to codes in the same way.
19. **"Does it scale?"** Measured: 1.2 GB of memory and API p95 under 40 ms. A
    4 GB server is enough for the pilot, and the 8 GB CX33 covers growth. Storage
    is not a cost driver: photos average 63 KB, so 40 GB holds several hundred
    thousand. The modular monolith allows modules to be extracted later.
20. **"Could an institution join later?"** Potentially. It could gain a
    searchable register, fewer counter visits, matching against public loss
    reports and a record of restitutions. That would require a suitable
    agreement and is not part of the initial launch plan.
21. **"Are there similar platforms abroad?"** The thesis doesn't cover foreign
    platforms. Answer from your own knowledge if asked, and do **not** put any on
    the slides.

---

## 13. Build environment and QA

### Machine facts (checked on 6 Oct 2026)
- **System:** Windows 11. Shells: PowerShell 5.1 and Git Bash. Repo:
  `C:\Users\tassili\Desktop\Web Projects\lasauce`.
- **Disk:** C: has ≈ 10.9 GB free and holds Docker's virtual disk. Filling C:
  has already crashed Docker and the user's database once. Install heavy tools
  **only on D:** (≈ 80 GB free). Ask the user before any download of more than a
  few hundred MB.
- **Python:**
  - `python` on PATH is **the backend's virtualenv. Never pip-install into it.**
  - Base interpreter:
    `C:\Users\tassili\AppData\Local\Programs\Python\Python310\python.exe`. Create
    `D:\deckenv` with `-m venv` and install what you need there (python-pptx,
    Pillow, a QR library, …).
  - `D:\pdfenv\Scripts\python.exe` already has **PyMuPDF**, for PDF → PNG
    rendering.
- **Node:** `C:\Program Files\nodejs` (npm 10). If you use pptxgenjs or
  html2pptx, work in a folder on D:. If Playwright or Chromium is needed, set
  `PLAYWRIGHT_BROWSERS_PATH` to a D: folder **before** installing.
- **PowerPoint:** installed (32-bit Office), but **COM automation does not
  work**. "Interface not registered" was tested from both 32- and 64-bit
  PowerShell. You cannot script PowerPoint exports, so do not try to repair
  Office.
- **LibreOffice** is not installed. For render checks:
  - install it on D:, e.g. `msiexec /i <LibreOffice>.msi INSTALLLOCATION="D:\LibreOffice" /qn`,
    or use the portable build;
  - convert with `soffice --headless --convert-to pdf --outdir <dir> <deck>.pptx`;
  - rasterise the pages with PyMuPDF.
- Put renders on D: (e.g. `D:\deck-render\`), not in the repo.
- Do not run Docker, dev servers, or anything inside `frontend/`.

### Procedure
1. Ask for the blank fill-ins (§1).
2. Prepare assets: logo PNG (or shapes), screenshot crops, QR code.
3. Build S1–S21, with notes.
4. Render all slides, inspect **every** slide image at full size, fix, and
   re-render. Repeat until clean.
5. Write `presentation/NUMBERS_AUDIT.md`: a table of slide, number as shown,
   and §7 ID. Every number on a slide or in the notes must appear in it.
6. Build the backup slides (§6), then render and inspect them.
7. Export the PDF. LibreOffice's PDF is acceptable as a working copy; ask the
   user to export the final PDF from PowerPoint (File → Export → PDF), because
   line breaks can differ.
8. Final message to the user:
   - the files produced;
   - the remaining placeholders;
   - what to check in PowerPoint (fonts, line breaks, Arabic);
   - the presenter checklist (§14).

### QA checklist
- [ ] No text overflows its box or the slide. Nothing overlaps. Nothing sits
  within 0.4 in of an edge, except full-bleed backgrounds.
- [ ] Headlines are at most 2 lines, in the same position on every content
  slide.
- [ ] Every number matches §7 exactly (value, unit, rounding, DZD/€), and every
  cited number has a source line.
- [ ] Rose and teal appear only to mean lost and found. Gold appears only on
  money elements.
- [ ] Screenshots are undistorted, crisp and framed, and show no junk data
  (`browse.png` is not used).
- [ ] Charts are native, directly labelled, and readable from the back of a
  room.
- [ ] Speaker notes are on every slide, and the total time is close to the
  target (§4).
- [ ] Arabic text, if any, renders right-to-left with joined letters.
- [ ] Every placeholder is listed in the final message.
- [ ] The user confirms the file opens in PowerPoint with no repair prompt.

---

## 14. For the presenter (not slides)

- **The demo is the riskiest two minutes.**
  - Rehearse it twice.
  - Keep two browser profiles logged in, one for the reporter and one for the
    claimant.
  - Choose the lost/found pair in advance.
- **If the demo runs on Oracle's free server,** it can be reclaimed after 7 idle
  days.
  - Check it the morning of the defense.
  - `deploy/README.md` redeploys it in minutes.
  - The demo runs in staging mode, so payments are simulated. Say so if you show
    checkout.
- **Record a 2-minute screen capture** of the demo as a fallback. The demo slide
  also carries screenshots.
- **Bring the deck as .pptx and as a PDF** exported from PowerPoint, on a USB key
  and in the cloud. Test it on the room's PC if you can.
- **Re-check the cited prices and the exchange rate** near the defense date
  (the thesis README warns that prices move). If they change, update the thesis,
  this brief and the deck together.
- **Rehearse with a timer.** Know these by heart:
  - **72/72** cross-language;
  - **7 of 8** correct;
  - **≈ 0.6 s** per report;
  - **1.2 GB**, no GPU;
  - **≈ 4,900 DZD/month** for the pilot;
  - **≈ 500 reports/month** to break even (base case).
