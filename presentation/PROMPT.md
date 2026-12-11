Paste the text below into the agent that will build the deck. Run it from the
repository root so it can read `presentation/DECK_BRIEF.md`.

---

Build the PowerPoint deck for my Master's thesis defense. The project is Sabtou,
an AI-powered lost & found platform for Algeria. The deck must work as a
**startup pitch** and also cover all seven chapters of my startup-format thesis.

**Read `presentation/DECK_BRIEF.md` completely before doing anything.** It is
the single source of truth. It covers:
- the audience and the goal;
- a slide-by-slide plan (21 main slides plus backup slides);
- every number you may use, with its source;
- the brand system and the assets;
- the chart data;
- speaker-notes guidance and Q&A preparation;
- the build and QA constraints of this machine.

The thesis sources are in `thesis/` if you need more context. If the brief and
the thesis disagree, the thesis wins; tell me about it.

The rules that matter most:
- **Use only numbers from §7 of the brief.** Do not invent statistics, users,
  partners or traction. Label assumptions as assumptions.
- **Make a native, editable .pptx (16:9).** Use real text boxes, native charts,
  and shapes for diagrams; images only for screenshots and the logo. Put
  speaker notes on every slide. Use the pptx skill if you have it.
- **Write only inside `presentation/`.** Do not touch the code, the thesis,
  Docker or `frontend/.next`.
- **Install heavy tools (LibreOffice, Chromium) on D:, never on C:,** which is
  nearly full. Do not pip-install into the `python` on PATH: it is the backend's
  venv. PowerPoint automation (COM) is broken on this machine; §13 explains how
  to render slides instead.

**Steps:**
1. Ask me for every fill-in in §1 that is still blank (names, supervisor, date,
   speaking time, demo URL). If I say skip, use [bracketed] placeholders.
2. Build the main deck (S1–S21).
3. Render every slide to an image, inspect it, fix it, and repeat until it is
   clean.
4. Add the backup slides.

**Finish with:**
- `sabtou-pitch.pptx`;
- a PDF;
- `NUMBERS_AUDIT.md`;
- a list of everything I still need to fill in or check in PowerPoint.
