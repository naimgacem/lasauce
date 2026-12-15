/* Sabtou defense: presentation engine (shared by the calm and wow versions).
 *
 * Content:  window.SLIDES  (shared/slides.js)   one object per slide
 * Speech:   window.SPEECH  (shared/speech.js)   text per slide and per step
 * Motion:   window.MOTION  (<version>/motion.js) MOTION[id](el, T) builds the slide's timeline
 *           window.STAGE   (<version>/motion.js) optional: transition(from, to, dir) and hooks
 *
 * A slide's markup, untouched, is its final state (used by the overview and the PDF).
 * MOTION[id] adds tweens to T.tl and calls T.step() where the speaker clicks.
 * Everything inside runs in a gsap.context, reverted when the slide is left.
 *
 * Keys: → Space PageDown next · ← PageUp back · Home first · End last · number+Enter jump
 *       O overview · P presenter window · B black · F fullscreen · M reduced motion
 *       T restart timer · A appendix · Esc close the overview
 */
(function () {
  "use strict";
  const W = 1920, H = 1080;
  const params = new URLSearchParams(location.search);
  const MODE = params.get("mode") || "show"; // show | static | print
  const SLIDES = window.SLIDES, SPEECH = window.SPEECH || {};
  const MOTION = window.MOTION || {}, STAGE = window.STAGE || {};
  const MAIN = SLIDES.filter((s) => !s.appendix).length;
  const PARTS = ["Problem and solution", "System design", "Prototype and results", "Market and SWOT", "Business model", "Roadmap"];

  const root = document.getElementById("deck");
  const viewport = document.createElement("div");
  viewport.className = "viewport";
  const stage = document.createElement("div");
  stage.className = "stage";
  viewport.appendChild(stage);
  root.appendChild(viewport);

  // ── Build every slide once ───────────────────────────────────────────────
  const icon = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(window.ICONS || {})[n] || ""}</svg>`;
  window.icon = icon;
  const els = SLIDES.map((s, i) => {
    const el = document.createElement("section");
    el.className = `slide ${s.dark ? "dark" : "light"} ${s.cls || ""} ${s.appendix ? "appendix" : ""}`;
    el.id = "s-" + s.id;
    el.dataset.index = i;
    let chrome = "";
    if (s.eyebrow) chrome += `<div class="eyebrow"><i></i><i></i><span>${s.eyebrow}</span></div>`;
    if (s.part) {
      chrome += `<div class="tracker">${PARTS.map((p, k) => `<b class="${k + 1 < s.part ? "done" : k + 1 === s.part ? "on" : ""}"></b>`).join("")}</div>`;
    }
    if (s.title) chrome += `<h1 class="title">${s.title}</h1>`;
    const foot = s.nofoot ? "" : `<footer class="foot"><img class="mark" src="../shared/assets/${s.dark ? "logo-inverted" : "logo"}.png" alt=""><b>sabtou</b><span>${s.appendix ? "Appendix · supporting details" : "Master's thesis defense · Specialty IA · 2025/2026"}</span><em>${i + 1}</em></footer>`;
    const back = s.appendix && s.id !== "appendix" ? `<a class="backlink" data-goto="appendix">↩ Back to the appendix</a>` : "";
    el.innerHTML = chrome + `<div class="body">${s.html}</div>` + back + foot;
    stage.appendChild(el);
    return el;
  });
  // In-slide links: data-goto="<slide id>"
  stage.addEventListener("click", (e) => {
    const a = e.target.closest("[data-goto]");
    if (a) { e.stopPropagation(); go(SLIDES.findIndex((s) => s.id === a.dataset.goto), 0, { final: true }); }
  });

  // ── Scale the 1920×1080 stage to the window ──────────────────────────────
  function fit() {
    if (MODE === "print") return;
    const k = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
  }
  addEventListener("resize", fit);
  fit();

  // ── Print / PDF mode: every slide stacked in its final state ─────────────
  if (MODE === "print") {
    document.documentElement.classList.add("print");
    els.forEach((el) => el.classList.add("current"));
    STAGE.print && STAGE.print(els);
    window.__ready = true;
    return;
  }

  // ── State ────────────────────────────────────────────────────────────────
  // A slide's timeline has phases: phase 0 is the entry, phase k plays on click k.
  // marks[k] is the time at which phase k ends; the last phase ends at tl.duration().
  let cur = -1, step = 0, tl = null, ctx = null, loops = [], marks = [], busy = null, playing = null;
  let reduced = params.get("reduced") === "1";
  const gs = window.gsap;
  ["DrawSVGPlugin", "MorphSVGPlugin", "SplitText", "Flip", "MotionPathPlugin", "CustomEase"].forEach((p) => window[p] && gs.registerPlugin(window[p]));

  const stepsOf = (i) => SLIDES[i].steps || 0;
  // Stop a hair before a mark, so the first tween of the next step (and any call there) is not rendered yet.
  const pos = (k) => (k < marks.length ? Math.max(0, marks[k] - 0.0005) : tl.duration());

  function build(i) {
    const el = els[i], s = SLIDES[i];
    marks = [];
    loops = [];
    ctx = gs.context(() => {
      tl = gs.timeline({ paused: true, defaults: { ease: "power3.out", duration: 0.7 } });
      // A perspective must never be tweened (towards "none" it passes through tiny values and distorts):
      // it is set once on the targets, and removed from the tween.
      const fixP = (targets, ...varsList) => {
        for (const v of varsList) if (v && v.transformPerspective != null) { gs.set(targets, { transformPerspective: v.transformPerspective }); }
        for (const v of varsList) if (v) delete v.transformPerspective;
      };
      const _from = tl.from.bind(tl), _to = tl.to.bind(tl), _fromTo = tl.fromTo.bind(tl);
      tl.from = (t, v, p) => { fixP(t, v); return _from(t, v, p); };
      tl.to = (t, v, p) => { fixP(t, v); return _to(t, v, p); };
      tl.fromTo = (t, a, b, p) => { fixP(t, a, b); return _fromTo(t, a, b, p); };
      const cleanups = [];
      const T = {
        tl, el, gsap: gs, slide: s, reduced,
        q: (sel) => el.querySelector(sel),
        qa: (sel) => Array.from(el.querySelectorAll(sel)),
        step() { marks.push(tl.duration()); },
        loop(fn) { loops.push(fn); },
        cleanup(fn) { cleanups.push(fn); },
      };
      if (MOTION.__header) MOTION.__header(el, T, s);
      const fn = MOTION[s.id] || MOTION.__default;
      fn && fn(el, T, s);
      while (marks.length < stepsOf(i)) marks.push(tl.duration());
      marks.length = stepsOf(i); // extra marks are ignored
      return () => cleanups.forEach((f) => f());
    }, el);
  }

  function playTo(k) {
    if (playing) playing.kill();
    const target = pos(k);
    if (reduced || target <= tl.time()) { tl.pause().seek(target, true); playing = null; return; }
    playing = tl.tweenTo(target, { ease: "none", onComplete: () => { playing = null; } });
  }
  function snap() { if (playing) { playing.progress(1); playing = null; return true; } return false; }

  function leave() {
    if (playing) { playing.kill(); playing = null; }
    if (ctx) ctx.revert();
    ctx = null; tl = null;
  }

  // Go to slide i, step k. opts.final: land on the last step (coming back from the next slide).
  function go(i, k = 0, opts = {}) {
    if (i < 0 || i >= SLIDES.length) return;
    if (i === cur) { snap(); step = Math.min(k, stepsOf(i)); tl.seek(pos(step), true); publish(); return; }
    if (busy) busy.progress(1);
    const from = cur >= 0 ? els[cur] : null, dir = i >= cur ? 1 : -1;
    leave();
    if (from) STAGE.leave && STAGE.leave(from);
    cur = i;
    const to = els[i];
    to.classList.add("current");
    build(i);
    step = opts.final ? stepsOf(i) : Math.min(k, stepsOf(i));
    const instant = opts.final || step > 0 || MODE === "static";
    tl.seek(instant ? pos(step) : 0, true);
    // begin() starts the slide's own animation; a transition may call it early (while the camera lands).
    let begun = false;
    const begin = () => { if (begun) return; begun = true; if (!instant) playTo(step); };
    if (from && from !== to && STAGE.transition && MODE !== "static") {
      const t = STAGE.transition(from, to, dir, { reduced, begin });
      if (t) {
        busy = t;
        const own = t.eventCallback("onComplete"); // keep the stage's own clean-up
        t.eventCallback("onComplete", () => { if (own) own(); if (busy === t) busy = null; begin(); });
      }
      else { from.classList.remove("current"); begin(); }
    } else {
      if (from && from !== to) from.classList.remove("current");
      begin();
    }
    ctx.add(() => { if (!reduced) loops.forEach((fn) => fn()); });
    STAGE.enter && STAGE.enter(to, SLIDES[i], { reduced });
    publish();
  }

  function next() {
    if (busy) { busy.progress(1); return; }
    if (snap()) return;
    if (step < stepsOf(cur)) { step++; playTo(step); publish(); }
    else if (cur < SLIDES.length - 1) go(cur + 1, 0);
  }
  function prev() {
    if (busy) busy.progress(1);
    snap();
    if (step > 0) { step--; tl.seek(pos(step), true); publish(); }
    else if (cur > 0) go(cur - 1, 0, { final: true });
  }

  // ── Presenter window (window.open + postMessage; works from file://) ─────
  let presenter = null;
  const timer = { start: null };
  function speechFor(i, k) {
    const sp = SPEECH[SLIDES[i].id];
    if (!sp) return "";
    return sp.lines ? (sp.lines[k] || "") : "";
  }
  function publish() {
    if (MODE !== "static") history.replaceState(null, "", "#/" + (cur + 1) + (step ? "/" + step : ""));
    if (!presenter || presenter.closed) return;
    const s = SLIDES[cur], sp = SPEECH[s.id] || {};
    presenter.postMessage({
      type: "state", cur, step, steps: stepsOf(cur), total: SLIDES.length, main: MAIN,
      title: s.title || s.eyebrow || s.id, speaker: sp.speaker || "", lines: sp.lines || [],
      nextTitle: SLIDES[cur + 1] ? (SLIDES[cur + 1].title || SLIDES[cur + 1].id) : "End",
      nextSpeaker: SLIDES[cur + 1] && SPEECH[SLIDES[cur + 1].id] ? SPEECH[SLIDES[cur + 1].id].speaker : "",
      timerStart: timer.start, deckUrl: location.href.split("#")[0],
    }, "*");
  }
  function openPresenter() {
    const url = new URL("../shared/presenter.html", location.href);
    presenter = window.open(url.href, "sabtou-presenter", "width=1280,height=800");
    setTimeout(publish, 600);
  }
  addEventListener("message", (e) => {
    const m = e.data || {};
    if (m.type === "cmd") {
      if (m.cmd === "next") { if (!timer.start) timer.start = Date.now(); next(); }
      if (m.cmd === "prev") prev();
      if (m.cmd === "hello") publish();
      if (m.cmd === "timer") { timer.start = Date.now(); publish(); }
      if (m.cmd === "goto") go(m.index, 0);
      if (m.cmd === "show") go(m.index, 0, { final: true });
    }
  });

  // ── Overview ─────────────────────────────────────────────────────────────
  let overview = null;
  function toggleOverview() {
    if (overview) { overview.remove(); overview = null; return; }
    overview = document.createElement("div");
    overview.className = "overview";
    SLIDES.forEach((s, i) => {
      const cell = document.createElement("div");
      cell.className = "ov-cell" + (i === cur ? " on" : "") + (s.appendix ? " ap" : "");
      const inner = els[i].cloneNode(true);
      inner.classList.add("current", "ov-clone");
      inner.removeAttribute("id");
      inner.querySelectorAll("canvas, video").forEach((c) => c.remove());
      const wrap = document.createElement("div");
      wrap.className = "ov-scale";
      wrap.appendChild(inner);
      cell.appendChild(wrap);
      cell.insertAdjacentHTML("beforeend", `<span>${i + 1}</span>`);
      cell.onclick = () => { toggleOverview(); go(i, 0); };
      overview.appendChild(cell);
    });
    document.body.appendChild(overview);
    const c = overview.querySelector(".ov-cell");
    if (c) overview.style.setProperty("--ov", c.clientWidth / 1920);
  }

  // ── Keyboard and clicker ─────────────────────────────────────────────────
  let typed = "";
  addEventListener("keydown", (e) => {
    if (MODE === "static") return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) { typed += k; return; }
    if (k === "Enter" && typed) { go(+typed - 1, 0); typed = ""; return; }
    typed = "";
    if (["ArrowRight", " ", "PageDown", "ArrowDown", "Enter"].includes(k)) { e.preventDefault(); if (!timer.start) timer.start = Date.now(); next(); }
    else if (["ArrowLeft", "PageUp", "ArrowUp", "Backspace"].includes(k)) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0, 0);
    else if (k === "End") go(MAIN - 1, 0, { final: true });
    else if (k === "o" || k === "O") toggleOverview();
    else if (k === "Escape" && overview) toggleOverview();
    else if (k === "p" || k === "P") openPresenter();
    else if (k === "b" || k === "B" || k === ".") document.body.classList.toggle("blackout");
    else if (k === "f" || k === "F") { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
    else if (k === "m" || k === "M") { reduced = !reduced; document.body.classList.toggle("reduced", reduced); toast(reduced ? "Reduced motion" : "Full motion"); }
    else if (k === "t" || k === "T") { timer.start = Date.now(); toast("Timer restarted"); publish(); }
    else if (k === "a" || k === "A") go(MAIN, 0);
  });
  viewport.addEventListener("click", (e) => { if (!e.target.closest("[data-goto], .overview")) next(); });
  viewport.addEventListener("contextmenu", (e) => { e.preventDefault(); prev(); });

  function toast(t) {
    const d = document.createElement("div");
    d.className = "toast";
    d.textContent = t;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1400);
  }

  // ── Start ────────────────────────────────────────────────────────────────
  const m = location.hash.match(/#\/(\d+)(?:\/(\d+))?/);
  const startAt = m ? Math.max(0, Math.min(SLIDES.length - 1, +m[1] - 1)) : 0;
  const startStep = m && m[2] ? +m[2] : 0;
  if (MODE === "static") document.documentElement.classList.add("static");
  if (STAGE.init) STAGE.init(stage, els, SLIDES, { reduced, mode: MODE });
  // Decode every picture now, so no slide stalls the first time it shows a screenshot.
  stage.querySelectorAll("img").forEach((im) => { im.decoding = "async"; if (im.decode) im.decode().catch(() => {}); });
  go(startAt, startStep, { final: MODE === "static" });
  // The presenter's preview frame follows the hash.
  if (MODE === "static") addEventListener("hashchange", () => { const h = location.hash.match(/#\/(\d+)/); if (h && +h[1] - 1 !== cur) go(+h[1] - 1, 0, { final: true }); });
  window.__deck = { go, next, prev, get cur() { return cur; }, get step() { return step; }, get tl() { return tl; }, get marks() { return marks.slice(); }, steps: stepsOf, count: SLIDES.length, main: MAIN };
  window.__ready = true;
})();
