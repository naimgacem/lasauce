# Figures

Every screenshot in the thesis is inserted with
`\screenshot[width]{file.png}{Caption}{label}`, which renders the image **if
`thesis/figures/file.png` exists** and a grey labelled placeholder if it does
not. The document always compiles, and a missing file is visible in the PDF
instead of silently absent.

## Screenshots (Chapter 5)

They are captured from the running prototype at 1440 px wide, in the light
theme, on the demonstration data of December 2026 (`scripts/demo-data`), with
the headless-Chrome script `D:\sabtou-shots\shoot.mjs` (jobs in
`jobs-thesis.json`; `admin-overview.png` from `jobs-admin.json`, with the admin
password in the `ADMIN_PASSWORD` environment variable). To replace one, overwrite the file with the same name; no
LaTeX edit is needed (`home.png` and `reward-claims.png` are written out as
`[tb]` figures in Chapter 5, so a very different height may need a new width
there).

| File | What it shows |
|------|---------------|
| `home.png` | Home page, whole page, signed out: entry points, presentation film, latest reports |
| `auth-login.png` | Sign-in form (not used in the thesis) |
| `report-form.png` | Report wizard, step 2 of 5: the category (Phones selected) |
| `browse.png` | Browse view with filters (not used in the thesis; September corpus) |
| `item-matches.png` | Thiziri's confirmed suggestion at 84 %, lost in French and found in Arabic (cropped to the panel) |
| `locked-matches.png` | Yacine's locked 69 % suggestion: counterpart withheld, one credit to unlock |
| `billing.png` | Credit page: balance, the three packs |
| `claim.png` | Claim form: the answer to the finder's question and the Sabtou reward offer (demo data, 10 Dec 2026) |
| `reward-claims.png` | The finder's claim queue: rewards hidden, claims ranked on evidence (demo data, 10 Dec 2026) |
| `notifications.png` | Notification centre (not used in the thesis; September corpus) |
| `dashboard.png` | Personal dashboard (not used in the thesis; September corpus) |
| `admin-overview.png` | Administration console, overview page |
| `arabic-rtl.png` | Nabil's dashboard in Arabic, mirrored right to left |

Before printing, check that no screenshot shows a real person's e-mail address,
phone number or full name.

## Other figures

| File | What it is | Where it goes |
|------|-----------|---------------|
| `logo-uamob.png` | University logo | Title page (optional — omitted cleanly if absent) |
| `logo-faculty.png` | Faculty/department logo | Title page (optional) |

## Diagrams and charts need no files

These are drawn in LaTeX directly in the `.tex` sources — vector, editable,
and consistent with the document's colours:

Market reach is explained in Chapter 3 with cited prose; it has no separate
diagram.

| Diagram | Where | Drawn with |
|---------|-------|-----------|
| Gantt project schedule | Ch. 1 | `pgfgantt` |
| Competitive positioning matrix | Ch. 3 | TikZ |
| Service delivery process | Ch. 4 | TikZ |
| Deployed architecture | Ch. 5 | TikZ |
| Entity-relationship diagram | Ch. 5 | TikZ |
| Matching pipeline | Ch. 5 | TikZ |
| Distribution of CLIP similarities | Ch. 5 | `pgfplots` |
| Sequence diagram (report → handover) | Ch. 5 | TikZ |
| Use-case diagram | Ch. 5 | TikZ |
| Break-even chart | Ch. 6 | `pgfplots` |
| Business Model Canvas | Ch. 7 | TikZ |

The two charts plot measured data. The CLIP histogram comes from the
`item_images.image_embedding` vectors in the database; the break-even lines
come from the cost and revenue model of Chapter 6. If the data changes, update
the coordinates in the chapter file.

## Notes

- **PNG only.** `\IfFileExists` matches the exact filename, so `home.jpg` will
  not be picked up by `\screenshot{home.png}{...}`.
