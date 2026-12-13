# Thesis source (`thesis/`)

Overleaf-ready LaTeX project for the Master's thesis on **Sabtou**, the
AI-powered lost & found platform in this repository.

The structure mirrors the department's startup-format thesis: front matter
(title page, acknowledgments, dedication, abstract, résumé, contents, lists of
figures, tables and abbreviations), a general introduction, seven chapters
(project → innovation → market → organization → prototype → finance → business
model), a general conclusion, and a bibliography.

**House style**, kept throughout:

- Every chapter opens with an untitled introductory paragraph and closes with
  a numbered `Conclusion` section. Chapter titles are in Title Case; section
  and subsection titles in sentence case.
- Oxford spelling: British forms (*colour*, *favourable*, *labelled*,
  *analyse*) with *-ize* (*organization*, *summarize*). *e-mail*, not *email*.
- Money in DZD with a thin space as thousands separator (`15\,800~DZD`);
  percentages as `15\,\%`.
- Captions: a short title, then explanatory sentences if needed. A caption
  longer than one line gets a short form for the lists (`\caption[short]{…}`,
  or `\screenshot[width][short]{…}`).
- Tables and figures are single-spaced; a `[H]` table needs `\singlespacing`
  after `\centering`, because the float package bypasses setspace there.
- Lists take their spacing from the global `\setlist` in `preamble/style.tex`;
  do not add local `leftmargin`/`itemsep` options.

---

## Getting it into Overleaf

The template was rebuilt from a PDF, so there is no `.cls` to import — the
styling lives in `preamble/`.

1. Zip the **contents** of this folder (so `main.tex` is at the root of the zip,
   not inside a `thesis/` folder):
   ```powershell
   Compress-Archive -Path .\thesis\* -DestinationPath .\thesis.zip
   ```
2. Overleaf → **New Project → Upload Project** → drop `thesis.zip`.
3. **Menu → Compiler → pdfLaTeX** (see *Engine* below — this matters).
4. Compile. It should build on the first try.

If you have Overleaf premium, use its Git integration instead and keep this
folder as the source of truth.

---

## Building locally

Any TeX Live distribution works. A minimal one is
[TinyTeX](https://github.com/rstudio/tinytex-releases) (about 300 MB once the
packages below are added); install it on a drive with room to spare.

```bash
tlmgr install babel-english babel-french hyphen-french csquotes lm microtype \
  setspace float booktabs multirow enumitem caption titlesec fancyhdr listings \
  pgf pgfgantt pgfplots cite latexmk
latexmk -pdf main.tex     # latexmkrc is already configured
latexmk -c                # clean aux files
```

Without `latexmk`, run `pdflatex main`, `bibtex main`, then `pdflatex main`
twice. The build should finish with no overfull boxes and no undefined
references; check the log for `Overfull` after any edit to a table or
diagram.

---

## Engine: pdfLaTeX, deliberately

The reference thesis is English with a French *Résumé*, and pdfLaTeX handles
both. **Arabic script would require XeLaTeX or LuaLaTeX** plus `polyglossia`
and an Arabic font.

If your jury requires an Arabic abstract (ملخص), that is a real change, not a
tweak: switch the compiler to XeLaTeX, replace `inputenc`/`fontenc`/`babel` in
`preamble/packages.tex` with `fontspec` + `polyglossia`, and set an Arabic font.
Everything else in the project survives the switch. Screenshots of the Arabic
*interface* are unaffected — those are images.

---

## Layout

```
thesis/
├── main.tex                    ← compile this
├── latexmkrc                   ← build config (Overleaf reads it)
├── preamble/
│   ├── packages.tex            ← package loads
│   ├── style.tex               ← chapter headings, headers, table columns, TikZ styles
│   └── macros.tex              ← TITLE, YOUR NAME, SUPERVISOR live here
├── frontmatter/
│   ├── titlepage.tex           ← UAMOB title page (logo in figures/logo-uamob.png)
│   ├── acknowledgments.tex
│   ├── dedication.tex
│   ├── abstract.tex            ← written
│   ├── resume.tex              ← written (French)
│   └── abbreviations.tex       ← list of abbreviations used in the text
├── chapters/
│   ├── introduction.tex               ← general introduction
│   ├── 01-project-presentation.tex    ← written (Student 2's roles still to write)
│   ├── 02-innovative-aspects.tex      ← written
│   ├── 03-market-analysis.tex         ← written, with cited national figures
│   ├── 04-production-organization.tex ← written; infrastructure sized and priced at two Algerian hosts
│   ├── 05-experimental-prototype.tex  ← written from the code, with measured evaluation
│   ├── 06-financial-plan.tex          ← costs of Ch. 4's servers and of the company, cited; revenue from the real packs
│   ├── 07-business-model.tex          ← written, canvas drawn in TikZ
│   └── conclusion.tex                 ← general conclusion
├── bibliography/references.bib        ← 51 entries, all cited
└── figures/                    ← screenshots (8 used in Ch. 5); see figures/README.md
```

---

## First things to edit

1. **`preamble/macros.tex`** — the full names of the supervisor and of both
   students (they feed the title page, Chapter 1, the dedication and the PDF
   properties; the title page prints them in capitals), and the specialty.
   The jury: `\thesispresident` is printed on the title page and thanked in
   the acknowledgments; fill in `\thesisexaminer` when it is known, and the
   title page lists both.
2. **Chapter 1** — Student 2's roles and competencies (still a placeholder),
   and the real dates of the project in Section 1.5.
3. **`figures/`** — all twelve screenshots are in place; `home.png` predates
   the October home-page change. Check that none shows a real person's
   contact details before printing. The logo was taken from the department's
   reference thesis at low resolution; a sharper copy can replace
   `logo-uamob.png` under the same name.

The red `TO WRITE` boxes are all gone; `main.tex` keeps `\showtodosfalse`.

---

## Figures and numbers: what is sourced, what is assumed

**Measured** — every number in Chapter 5's evaluation (corpus, cross-lingual
experiment, CLIP similarity distribution, matching outcomes, latencies, memory)
was measured on the running prototype in late September 2026.

**Cited** — Chapter 3's market figures come from ARPCE, DataReportal, MESRS and
Macrotrends. Chapters 4 and 6 use real public prices: the servers of two
Algerian hosts, Hostarts and ICOSNET (consulted 8 December 2026), Chargily's
fee plans, the .dz domain, Brevo, the auto-entrepreneur levies (IFU, CASNOS),
company formation, VAT, junior salaries, the employer's contributions and the
minimum wage (CLEISS), and the price of a test telephone. All costs are in
dinars. Each source is in `references.bib` with the figure used recorded in its
`note`. The model behind Chapter 6's tables can be re-run from the inputs it
states; every total was computed, not typed.

**Assumed** — Chapter 6 varies public report volume, the share of reports with
a suggestion, the share of those owners who buy, partner hotel counts and
courier returns per hotel across pessimistic and optimistic scenarios. The
pack mix (50 / 40 / 10 %), the 5,000 DZD acquisition allowance per new hotel,
the 30,000 DZD annual base
marketing allowance, and the laptop and telephone prices are estimates to be
replaced by measured pilot data or quotations. The 5 % withholding listed by
the DGI for some digital-platform transactions and the tax treatment of courier
amounts require confirmation for Sabtou's exact arrangement; the chapter states
these limitations and the model's assumptions.

**Check before printing** — prices move. Re-verify the cited figures near your
defence date.

### Diagrams and charts (all drawn in LaTeX)

Market funnel (Ch. 3) · service process and team organization chart (Ch. 4) ·
architecture, matching steps, photo-similarity histogram, use-case diagram
(Ch. 5) · break-even chart (Ch. 6) · Business Model Canvas (Ch. 7).

To change one, edit its `tikzpicture` in the chapter file. They use `pgfgantt`
and `pgfplots`, both standard on Overleaf.

---

## What Chapter 5 already contains

Rewritten on 8 December 2026 for a start-up reader: plain language, no
equations or code listings, about 16 pages. It follows the code, not the
design docs:

- "Prototype at a glance" table, and one technology table with the reason for
  each choice
- Architecture and use-case diagrams; the main records in plain terms
- The matching engine in four steps, with the scoring rules of
  `backend/app/ml/scoring.py` (revised 24 October 2026) in one table
- **The photo calibration finding** — measured distribution of raw CLIP
  similarities (median 0.578 for unrelated pairs) and the 0.65 floor
- Eight screenshots (`auth-login`, `browse`, `dashboard` and `notifications`
  are no longer used); `home.png` predates the 24 October home-page change
- Tests (158), the cross-language experiment (72/72 against 23/72), the
  corpus results of 28 September 2026 (made before the scoring revision, and
  said so), speed and memory, limits, deployment

Anything you change in the code that contradicts this chapter — a threshold, a
weight, a pack price — needs updating here too. The scoring table
(`tab:scoring`) is the place it will bite you first.

---

## Bibliography note

`plain` style only prints entries that are actually `\cite`d; an entry added
and never cited silently does not appear. All 48 current entries are cited.
