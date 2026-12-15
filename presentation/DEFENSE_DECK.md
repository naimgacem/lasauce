# Thesis defense deck

**Sabtou: An AI-Powered Lost-and-Found Platform**

Built 8 December 2026 from the final thesis in `Memoire/`. Rebalanced the same
evening so that the problem and the solution are stated in plain sentences. On
9 December the cover took the thesis's short title.

On 10 December the deck was reordered to follow a 1275 defense deck from the
same department: problem and solution, then the system's design, the prototype
and its results, the market and the SWOT, the business model and its financing,
and the roadmap. The SWOT, the financing and the prototype's screens moved from
the backup slides into the talk. The cover now names the president of the jury.

Later on 10 December the finder's reward was added to the platform, and to the
deck: a new slide 8, "06 — The finder's reward", in the system-design part,
plus a line in the SWOT strengths, the canvas and the appendix risks table. The
prototype slide now shows the thesis's updated figures (197 tests, 65 API
routes, about 28,000 lines).

That evening, the screenshots were retaken on the demonstration data (home page
with the film, report form, a confirmed 84 % suggestion, a locked suggestion,
the Arabic dashboard). The SWOT weaknesses and the appendix "Limits" slide now
name the weakness the demonstration data revealed: the text model finds Arabic
reports of different objects too alike. Be ready for the question; the answer
is on slide 34 and in thesis Section 5.5.6.

On 13 December, the launch story was revised across the deck: the first stage is
direct B2C reporting by residents and visitors, alongside B2B onboarding of
partner hotels. Hotel registers remain private and separate from the public
report pool. University and government integrations are possible later, after
the commercial pilot; they are not launch dependencies. The university remains
identified on the cover as the academic institution.

Later on 13 December, the launch geography was clarified across the thesis and
deck: the public platform is available across Algeria from launch. Outreach may
prioritize dense urban areas to build report density, and hotel partners are
onboarded separately. Algiers is no longer presented as a later second city.

The market section now explains the audience in plain language: 36.2 million
internet users indicate potential reach, while residents, visitors and partner
hotels are described directly. Chapter 3 and the deck explain market reach in
plain language without a funnel.

It replaces the October pitch deck (`sabtou-pitch-deck.*`), whose numbers are
out of date.

| File | What it is |
|---|---|
| `sabtou-defense-trimmed.pptx` | **The current deck**: 22 slides in the talk + an appendix of 13, animated, with the full script in the speaker notes. |
| `sabtou-defense-trimmed.pdf` | The matching current slides without animations, as a fallback |
| `sabtou-defense-trimmed-speaker-script.pdf` | For rehearsal: each slide with its script underneath, (click) cues in red, and a guide to the appendix |

The earlier `sabtou-defense.pptx` was open during this update, so Windows kept
it locked. Use the `-trimmed` files above as the current set.

## Presenting

- Start with **Alt + F5** (Presenter View): the jury sees the slide; you see the
  script, the next slide and a timer.
- Most slides build by themselves. Three wait for clicks, each marked
  **(click)** in the script:
  - **slide 3**: the example, 3 clicks;
  - **slide 14**: the SWOT, 4 clicks, one per quadrant;
  - **slide 19**: the Business Model Canvas, 9 clicks, one per block.
- The scripts add up to about **15 minutes at 130 words a minute**: the reward
  slide added about a minute. That still fits 15 minutes, with less room for
  clicks and handovers, so rehearse with a timer. If it runs long, the reward
  slide's script can be cut to its first paragraph.
- Slide 22 is the appendix index: each title links to its slide, and each
  appendix slide has a link back to the index.

## Running order

| # | Part | Slide | Speaker | Time |
|---|---|---|---|---|
| 1 | | Cover (team, supervisor, president of the jury) | Abdelmounaim | 0:25 |
| 2 | | Outline: six parts | Abdelmounaim | 0:15 |
| 3 | 1 · Problem and solution | 01 The problem, with an example | Abdelmounaim | 1:00 |
| 4 | | 02 The solution | Abdelmounaim | 0:40 |
| 5 | 2 · System design | 03 How it works: report, match, claim, handover | Abdelmounaim | 0:40 |
| 6 | | 04 Architecture and the matching engine | Abdelmounaim | 0:40 |
| 7 | | 05 Innovation and added value | Abdelmounaim | 0:45 |
| 8 | | 06 The finder's reward: fixed per category, hidden while the finder chooses | Abdelmounaim | 0:45 |
| 9 | | 07 Sabtou Hotels: private register, requests without an account, courier paid online | Abdelmounaim | 0:35 |
| 10 | 3 · Prototype and results | 08 Prototype: the screens, what works today | Abdelmounaim | 0:35 |
| 11 | | 09 Results: measured on the prototype | Abdelmounaim | 0:35 |
| 12 | 4 · Market and SWOT | 10 Market | Houcine | 0:40 |
| 13 | | 11 Competition | Houcine | 0:35 |
| 14 | | 12 Marketing strategy | Houcine | 0:35 |
| 15 | | 13 SWOT analysis | Houcine | 0:45 |
| 16 | 5 · Business model and financing | 14 Production and organization | Houcine | 0:35 |
| 17 | | 15 Revenue model | Houcine | 0:35 |
| 18 | | 16 Costs and financing | Houcine | 0:45 |
| 19 | | 17 Break-even | Houcine | 0:45 |
| 20 | | 18 Business Model Canvas | Houcine | 0:55 |
| 21 | 6 · Roadmap | 19 Roadmap and what we need | Houcine | 0:40 |
| 22 | | Conclusion, thank you | Abdelmounaim | 0:40 |

Abdelmounaim presents the project and the technology (slides 1–11) and
concludes; Houcine presents the market and the business (12–21). There is a
single handover each way. The split follows the roles in Chapter 4. Change it
freely: the speaker is named at the top of each slide's notes.

## Why this structure

- **The order** is that of a 1275 defense deck from the same department:
  - the technical story first (problem, solution, design, prototype, results);
  - then the business story (market, SWOT, revenue, costs and financing,
    canvas, roadmap).
- **Coverage.** It still covers the six axes of the ministry's guide for a
  startup thesis (arrêté 1275):
  - project, innovation, market, production and organization, finance and
    prototype;
  - then the Business Model Canvas.
- **Weighting** follows a published marking grid: idea 20 %, innovation 25 %,
  BMC 30 %, prototype 25 %.
- **Main talk vs appendix.** What a jury expects to see is in the talk itself: the
  SWOT, the financing and the roadmap. The appendix keeps only supporting
  detail, such as how a confidence is computed, cost tables and the stack.
- **Sentences first.** Each idea is first said in a sentence, then shown on a
  screen, a chart or a diagram.

Every number comes from the final thesis, measured on the prototype or taken
from a cited public price.

## Changing something

The deck is generated, not drawn by hand. The kit lives outside the repository
in `D:\sabtou-deck`:

- `build_defense.js` holds every slide's content and its speaker notes. Names,
  the supervisor, the president of the jury and the thesis title are constants
  at the top. Slide timings are computed from the length of each script.
- `rebuild_defense.ps1` does five things:
  - rebuilds the deck;
  - adds the animations through PowerPoint;
  - renders every slide;
  - regenerates the speaker script;
  - validates the file.

  Copy the outputs from `D:\sabtou-deck\defense-out` back into this folder.

Small text edits can also be made directly in PowerPoint, but the next rebuild
overwrites them. Say what you changed, and it goes into `build_defense.js`.
The two edits found in `sabtou-defense-v2.pptx` on 10 December are already
there: “Find My device”, and "Social-media groups could add matching".
