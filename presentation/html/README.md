# Sabtou defense: HTML presentation

The deck comes in two versions with the same content and the same speech. Choose one:

| Version | Open | Style |
|---|---|---|
| Calm | `calm/index.html` | Light paper and forest colours. Each slide has one clear animation: a line drawn, a number counting, a step lighting up. |
| Wow | `wow/index.html` | Dark night theme with a living particle background and 3D "camera" moves between slides. Particles write the logo, reports collide with sparks, packets glow, the map tilts, the canvas assembles like a puzzle. |

Everything works offline: double-click the file in Chrome or Edge. No internet and no installation are needed. The animation library (GSAP) is in `shared/vendor/`.

## On the day

1. Connect the projector in **Extend** mode (Windows + P → Extend).
2. Open the version you chose. Press **P** to open the presenter window, and keep it on the laptop screen.
3. Drag the deck window to the projector and press **F** for full screen.
4. Click, press →, Space or use a clicker. The timer starts on the first click.

The presenter window shows:
- the speech, with the current line highlighted ("CLICK" marks each click);
- who speaks, the next slide, and a handover reminder at the end of each person's part;
- the time, against 15:00 and against the expected pace.

| Key | Action |
|---|---|
| → · Space · PageDown · click | next step |
| ← · PageUp · right-click | back one step |
| number + Enter | go to that slide |
| Home · End | first slide · last main slide |
| A | appendix (titles there open each slide; each slide links back) |
| O | overview of all slides |
| B or . | black screen |
| F | full screen |
| M | reduced motion, if the laptop struggles |
| T | restart the timer |

If you click while an animation is playing, it jumps to the end of that step. It never skips a step.

## Backups

- `sabtou-defense-calm.pdf` and `sabtou-defense-wow.pdf`: every slide in its final state, for a PC without a browser or as a printout.
- `sabtou-speech.pdf`: the full speech, slide by slide, with the clicks and the timing.

The speech lasts about 12:56 at 130 words a minute: Abdelmounaim 6:54 (slides 1–11 and 22), Houcine 6:02 (slides 12–21). The story of Amina and Karim is an illustrative example. Every figure comes from the submitted thesis.

## Editing

- Text of the slides: `shared/slides.js`
- Speech: `shared/speech.js` (one line per click)
- Animation: `calm/motion.js` (the wow version builds on it in `wow/motion.js`)
- Layout and colours: `shared/base.css`, `shared/slides.css`, `calm/theme.css`, `wow/theme.css`

Checks and exports (Node.js and Chrome):

```
node build/check_speech.mjs     # one speech line per click; total time
node build/make_pdfs.mjs        # the three PDFs
node build/shoot.mjs calm <out> 1-35          # screenshots of final states
node build/steps.mjs wow <out> 1-22           # every step (needs puppeteer-core in D:\sabtou-html-tools)
```
