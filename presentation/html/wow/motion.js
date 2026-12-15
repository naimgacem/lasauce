/* Sabtou defense · WOW version: builds on the calm choreography (calm/motion.js, loaded first)
 * and replaces the slide changes, the titles and the set pieces with bolder effects.
 */
(function () {
  const K = window.KIT, F = window.FIELD, base = window.MOTION, M = Object.assign({}, base);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Position of an element in stage coordinates (the stage is scaled to the window).
  function stageBox(node) {
    const st = document.querySelector(".stage").getBoundingClientRect(), r = node.getBoundingClientRect(), k = st.width / 1920;
    return { x: (r.left - st.left) / k, y: (r.top - st.top) / k, w: r.width / k, h: r.height / k };
  }
  // A digit "scoreboard": random digits that settle on the final number.
  function scramble(T, el, at, dur = 1.4) {
    const final = el.textContent; let cur = 1;
    const o = { get v() { return cur; }, set v(x) { cur = x; el.textContent = x >= 1 ? final : final.replace(/\d/g, (d, i) => (x > (i + 1) / (final.length + 1) ? d : String(Math.floor(Math.random() * 10)))); } };
    T.tl.fromTo(o, { v: 0 }, { v: 1, duration: dur, ease: "none", immediateRender: true }, at);
    T.cleanup(() => { el.textContent = final; });
  }
  // Sparks flying out of a point inside `host`.
  function burst(T, host, at, n = 26, color) {
    const sparks = Array.from({ length: n }, () => { const s = document.createElement("i"); s.className = "spark"; if (color) s.style.background = color; host.appendChild(s); return s; });
    T.cleanup(() => sparks.forEach((s) => s.remove()));
    T.tl.set(sparks, { opacity: 0 }, 0);
    sparks.forEach((s) => { const a = rnd(0, Math.PI * 2), d = rnd(120, 320);
      T.tl.fromTo(s, { x: 0, y: 0, opacity: 1, scale: rnd(0.6, 1.4) }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 0.2, duration: rnd(0.7, 1.2), ease: "power3.out" }, at); });
  }
  function shock(T, host, at, color) {
    const r = document.createElement("i"); r.className = "shock"; if (color) r.style.borderColor = color; host.appendChild(r);
    T.cleanup(() => r.remove());
    T.tl.set(r, { opacity: 0 }, 0);
    T.tl.fromTo(r, { scale: 0.2, opacity: 1 }, { scale: 3.2, opacity: 0, duration: 1.0, ease: "power2.out" }, at);
  }

  // Titles: letters condense out of a blur.
  M.__header = (el, T) => {
    const eb = T.q(".eyebrow"), title = T.q(".title"), tr = T.qa(".tracker b");
    if (eb) T.tl.from(eb, { x: -40, opacity: 0, letterSpacing: "0.6em", duration: 0.8, ease: "power3.out" }, 0);
    if (tr.length) T.tl.from(tr, { scaleX: 0, transformOrigin: "left", duration: 0.5, stagger: 0.05 }, 0.1);
    if (title) T.tl.from(K.words(T, title), { opacity: 0, y: 40, rotationX: -70, filter: "blur(14px)", transformOrigin: "50% 100%", transformPerspective: 800, duration: 0.8, stagger: 0.045, ease: "power3.out" }, 0.1);
    const foot = T.q(".foot");
    if (foot) T.tl.from(foot, { opacity: 0, duration: 0.6 }, 0.3);
    T.tl.addLabel("body", 0.45);
  };

  // Cover: the swarm writes "sabtou", then the real word takes its place.
  M.cover = (el, T) => {
    const tl = T.tl, word = T.q(".cv-word");
    tl.from(T.q(".cv-halo"), { scale: 0.2, opacity: 0, rotation: -90, duration: 2.0, ease: "expo.out" }, 0);
    tl.call(() => { const b = stageBox(word); F.gather("sabtou", b.x + b.w / 2, b.y + b.h / 2 + 4, 104); }, null, 0.05);
    tl.from(K.chars(T, word), { opacity: 0, filter: "blur(10px)", scale: 1.3, duration: 0.6, stagger: 0.05 }, 2.0);
    tl.call(() => F.release(), null, 2.3);
    tl.from(T.q(".lg-box"), { scale: 0, rotation: -180, transformOrigin: "50% 50%", duration: 1.0, ease: "back.out(1.4)" }, 1.2);
    K.draw(T, T.q(".cv-logo .lg-s"), 1.6, { duration: 1.0 });
    tl.from(T.q(".cv-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(4)" }, 2.5);
    tl.from(T.qa(".cv-tag span"), { opacity: 0, y: 24, filter: "blur(8px)", duration: 0.7, stagger: 0.2 }, 2.6);
    tl.from(T.q(".cv-langs"), { opacity: 0, duration: 0.8 }, 3.0);
    tl.from(T.q(".cv-uni"), { opacity: 0, y: -30, duration: 0.8 }, 0.3);
    tl.from(T.q(".cv-meta"), { opacity: 0, x: -40, letterSpacing: "0.5em", duration: 0.9 }, 0.5);
    tl.from(T.qa(".cv-title span"), { opacity: 0, y: 70, rotationX: -80, transformPerspective: 900, transformOrigin: "50% 100%", filter: "blur(12px)", duration: 1.0, stagger: 0.12 }, 0.7);
    tl.from(T.q(".cv-sub"), { opacity: 0, y: 20, duration: 0.7 }, 1.4);
    tl.from(T.qa(".cv-people > div"), { opacity: 0, y: 30, duration: 0.7, stagger: 0.15 }, 1.7);
    T.loop(() => {
      gsap.to(el.querySelector(".cv-halo"), { rotation: 360, duration: 60, repeat: -1, ease: "none" });
      gsap.to(el.querySelector(".cv-logo"), { y: -10, duration: 2.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(el.querySelector(".cv-logo .lg-dot"), { scale: 1.3, transformOrigin: "50% 50%", duration: 1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 3 });
    });
  };

  // Outline: the six cards flip up like tiles.
  M.outline = (el, T) => {
    K.wipe(T, T.q(".ol-thread"), "body", { duration: 2.0 });
    T.tl.from(T.qa(".ol-card"), { opacity: 0, rotationX: -90, y: 60, transformOrigin: "50% 0%", transformPerspective: 1200, duration: 0.9, stagger: 0.12, ease: "back.out(1.3)" }, "body");
  };

  // Solution: the two reports collide; sparks and a shock wave mark the match.
  M.solution = (el, T) => {
    const tl = T.tl, E = "power3.out";
    tl.from(T.q(".so-lead"), { opacity: 0, y: 30, filter: "blur(8px)", duration: 0.8 }, "body");
    tl.from(T.q(".so-lost"), { x: -700, rotationY: 40, opacity: 0, duration: 1.1, ease: E }, "body+=0.3");
    tl.from(T.q(".so-found"), { x: 700, rotationY: -40, opacity: 0, duration: 1.1, ease: E }, "<");
    tl.set(T.q(".so-ring-fg"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".so-match, .so-alert"), { opacity: 0 }, 0);
    tl.set(T.qa(".so-p"), { opacity: 0, y: 40, rotationX: -60 }, 0);
    T.step();
    tl.to(T.q(".so-lost"), { x: 150, duration: 0.45, ease: "power2.in" }).to(T.q(".so-found"), { x: -150, duration: 0.45, ease: "power2.in" }, "<");
    const hit = tl.duration();
    burst(T, T.q(".so-mid"), hit, 30);
    shock(T, T.q(".so-mid"), hit);
    tl.to([T.q(".so-lost"), T.q(".so-found")], { x: 0, duration: 1.1, ease: "elastic.out(1, 0.45)" }, hit);
    tl.to(T.q(".so-ring-fg"), { drawSVG: "100%", duration: 0.9, ease: "power2.inOut" }, hit + 0.1);
    tl.fromTo(T.q(".so-match"), { opacity: 0, scale: 0.4, rotation: -20 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: "back.out(2.4)" }, hit + 0.25);
    tl.fromTo(T.q(".so-alert"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, hit + 0.6);
    T.step();
    tl.to(T.qa(".so-p"), { opacity: 1, y: 0, rotationX: 0, transformPerspective: 800, duration: 0.7, stagger: 0.12, ease: "back.out(1.5)" });
    T.loop(() => gsap.to(el.querySelector(".so-match .ic"), { rotation: 360, duration: 8, repeat: -1, ease: "none" }));
  };

  // Architecture: three glowing packets run through the system.
  M.architecture = (el, T) => {
    base.architecture(el, T);
    const host = T.q(".ar-diagram"), path = T.q(".ar-packet-path"), first = T.q(".ar-packet");
    const extra = [1, 2].map(() => { const c = first.cloneNode(true); host.appendChild(c); return c; });
    T.cleanup(() => extra.forEach((c) => c.remove()));
    // the extra packets follow the first one's visibility (it appears on click 1)
    T.loop(() => { const f = () => extra.forEach((c) => { c.style.opacity = first.style.opacity; }); gsap.ticker.add(f); T.cleanup(() => gsap.ticker.remove(f)); });
    T.loop(() => extra.forEach((c, i) => gsap.to(c, { duration: 5, repeat: -1, ease: "none", delay: -(i + 1) * 1.66, motionPath: { path, align: path, alignOrigin: [0.5, 0.5] } })));
    T.loop(() => gsap.to(el.querySelectorAll(".ar-w"), { strokeDasharray: "8 10", strokeDashoffset: -36, duration: 1.2, repeat: -1, ease: "none" }));
  };

  // Innovation: comets travel from each language into one glowing point.
  M.innovation = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".in-today"), { x: -120, rotationY: 30, opacity: 0, duration: 0.9 }, "body");
    tl.from(T.q(".in-sabtou"), { x: 120, rotationY: -30, opacity: 0, duration: 0.9 }, "body+=0.2");
    tl.set(T.qa(".in-word"), { opacity: 0 }, 0);
    tl.set(T.qa(".in-ray, .in-out"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".in-core, .in-core-glow"), { scale: 0, transformOrigin: "50% 50%" }, 0);
    tl.set(T.q(".in-result"), { opacity: 0, x: -40 }, 0);
    tl.set(T.qa(".in-f"), { opacity: 0, rotationY: 90 }, 0);
    T.step();
    const s0 = tl.duration();
    T.qa(".in-word").forEach((w, i) => tl.fromTo(w, { opacity: 0, x: rnd(-300, -150), y: rnd(-60, 60), rotation: rnd(-25, 25), filter: "blur(10px)" }, { opacity: 1, x: 0, y: 0, rotation: 0, filter: "blur(0px)", duration: 0.8, ease: "back.out(1.4)", immediateRender: false }, s0 + i * 0.15));
    tl.to(T.qa(".in-ray"), { drawSVG: "100%", duration: 0.8, stagger: 0.1 }, s0 + 0.4);
    const conv = T.q(".in-conv"), rays = T.qa(".in-ray");
    const comets = rays.map((r) => { const c = document.createElement("i"); c.className = "comet"; conv.appendChild(c); return c; });
    T.cleanup(() => comets.forEach((c) => c.remove()));
    tl.set(comets, { opacity: 0 }, 0);
    comets.forEach((c, i) => tl.fromTo(c, { opacity: 1 }, { duration: 0.9, ease: "power2.in", motionPath: { path: rays[i], align: rays[i], alignOrigin: [0.5, 0.5] } }, s0 + 0.9 + i * 0.08).to(c, { opacity: 0, duration: 0.15 }, ">"));
    const flash = s0 + 1.95;
    tl.to(T.qa(".in-core, .in-core-glow"), { scale: 1, duration: 0.6, ease: "back.out(3)" }, flash);
    burst(T, T.q(".in-conv"), flash, 18);
    T.qa(".in-conv .spark").forEach((s) => { s.style.left = "856px"; s.style.top = "115px"; });
    tl.to(T.q(".in-out"), { drawSVG: "100%", duration: 0.6 }, flash + 0.2);
    tl.to(T.q(".in-result"), { opacity: 1, x: 0, duration: 0.6 }, flash + 0.4);
    T.step();
    tl.to(T.qa(".in-f"), { opacity: 1, rotationY: 0, transformPerspective: 900, duration: 0.8, stagger: 0.12, ease: "back.out(1.3)" });
    T.loop(() => gsap.to(el.querySelector(".in-core-glow"), { scale: 1.6, opacity: 0.35, transformOrigin: "50% 50%", duration: 1.3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1 }));
  };

  // Results: numbers roll like a scoreboard.
  M.results = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".rs-chart"), { opacity: 0, rotationY: 25, x: -60, duration: 0.8 }, "body");
    tl.set(T.qa(".rs-bar"), { scaleY: 0, transformOrigin: "bottom" }, 0);
    tl.set(T.qa(".rs-bar b"), { opacity: 0 }, 0);
    tl.set(T.qa(".rs-hero, .rs-k"), { opacity: 0, rotationX: -80, transformOrigin: "50% 0%" }, 0);
    T.step();
    tl.to(T.qa(".rs-bar.us"), { scaleY: 1, duration: 1.1, stagger: 0.15, ease: "expo.out" });
    tl.to(T.qa(".rs-bar.them"), { scaleY: 1, duration: 1.1, stagger: 0.15, ease: "expo.out" }, "<0.3");
    tl.to(T.qa(".rs-bar b"), { opacity: 1, duration: 0.2, stagger: 0.06 }, "<");
    T.qa(".rs-bar b").forEach((b) => scramble(T, b, "<", 1.0));
    T.step();
    tl.to(T.q(".rs-hero"), { opacity: 1, rotationX: 0, transformPerspective: 1000, duration: 0.8, ease: "back.out(1.4)" });
    scramble(T, T.q(".rs-big span"), "<0.1", 1.2);
    tl.to(T.qa(".rs-k"), { opacity: 1, rotationX: 0, transformPerspective: 1000, duration: 0.7, stagger: 0.12, ease: "back.out(1.4)" }, "<0.4");
    T.qa(".rs-k b").forEach((b) => scramble(T, b, "<", 0.9));
    tl.fromTo(T.q(".rs-hand"), { rotation: 0 }, { rotation: 216, duration: 0.6, ease: "none" }, "<0.3");
  };

  // Market: the map tilts in from 3D; pins drop as beams of light.
  M.market = (el, T) => {
    base.market(el, T);
    T.tl.from(T.q(".mk-right"), { rotationX: 55, rotationZ: -12, y: 80, opacity: 0, transformPerspective: 1400, duration: 1.6, ease: "power3.out" }, "body");
    T.loop(() => gsap.to(el.querySelector(".dz-map"), { rotationY: 6, rotationX: 4, transformPerspective: 1600, duration: 6, yoyo: true, repeat: -1, ease: "sine.inOut" }));
  };

  // Competition: Sabtou lands with a shock wave.
  M.competition = (el, T) => {
    base.competition(el, T);
    const q2 = T.q(".cp-quad.q2");
    q2.style.position = "relative";
    const land = T.tl.duration() - 0.6;
    shock(T, q2, land, "rgba(143,227,182,0.9)");
    burst(T, q2, land, 20);
  };

  // SWOT: each quadrant flips over like a card.
  M.swot = (el, T) => {
    const tl = T.tl, qs = T.qa(".sw-q");
    tl.from(qs, { opacity: 0, scale: 0.8, duration: 0.6, stagger: 0.08 }, "body");
    tl.to(qs, { opacity: 0.14, duration: 0.4 }, ">");
    tl.set(T.q(".sw-resp"), { opacity: 0, y: 20 }, 0);
    T.step();
    qs.forEach((q, i) => {
      if (i) T.step();
      tl.fromTo(q, { rotationY: -180, opacity: 1, transformPerspective: 1400 }, { rotationY: 0, duration: 1.0, ease: "back.out(1.1)", immediateRender: false });
      tl.from(q.querySelectorAll("li"), { opacity: 0, x: 24, duration: 0.4, stagger: 0.08 }, "<0.4");
    });
    tl.to(T.q(".sw-resp"), { opacity: 1, y: 0, duration: 0.5 }, ">0.1");
  };

  // Canvas: the nine blocks fly in from everywhere and lock into place.
  M.canvas = (el, T) => {
    const tl = T.tl, blocks = T.qa(".bmc-b").sort((a, b) => a.dataset.k - b.dataset.k);
    tl.set(T.qa(".bmc-b ul"), { opacity: 0 }, 0);
    blocks.forEach((b, i) => tl.from(b, { x: rnd(-700, 700), y: rnd(-400, 500), z: rnd(-600, 300), rotation: rnd(-40, 40), rotationY: rnd(-60, 60), opacity: 0, transformPerspective: 1600, duration: 1.2, ease: "power3.out" }, `body+=${i * 0.07}`));
    tl.to(blocks, { opacity: 0.18, duration: 0.4 }, ">");
    T.step();
    blocks.forEach((b, i) => {
      if (i) T.step();
      tl.to(b, { opacity: 1, duration: 0.3 });
      tl.fromTo(b, { scale: 1.08, boxShadow: "0 0 0 0 rgba(143,227,182,0)" }, { scale: 1, boxShadow: "0 0 40px -4px rgba(143,227,182,0.55)", duration: 0.6, ease: "back.out(2)" }, "<");
      tl.to(b.querySelector("ul"), { opacity: 1, duration: 0.4 }, "<0.1");
      tl.from(b.querySelectorAll("li"), { x: 16, duration: 0.4, stagger: 0.06 }, "<");
      if (i) tl.to(blocks[i - 1], { boxShadow: "0 0 0 0 rgba(143,227,182,0)", duration: 0.4 }, "<");
    });
  };

  // Conclusion: cards turn over; the swarm writes the thanks, then the real words appear.
  M.conclusion = (el, T) => {
    const tl = T.tl;
    tl.from(T.qa(".cc-c"), { opacity: 0, rotationY: -100, transformOrigin: "0% 50%", transformPerspective: 1400, duration: 1.0, stagger: 0.2, ease: "back.out(1.2)" }, "body");
    tl.set(T.q(".cc-end"), { opacity: 0 }, 0);
    T.step();
    const s1 = tl.duration();
    tl.call(() => { const b = stageBox(T.q(".cc-thanks")); F.gather("Thank you", b.x + b.w / 2, b.y + b.h / 2, 64); }, null, s1 + 0.01);
    tl.to(T.q(".cc-end"), { opacity: 1, duration: 0.2 }, s1 + 1.6);
    tl.call(() => F.release(), null, s1 + 1.8);
    tl.from(T.q(".cc-logo .lg-box"), { scale: 0, rotation: -180, transformOrigin: "50% 50%", duration: 0.8, ease: "back.out(1.4)" }, s1 + 1.6);
    tl.fromTo(T.q(".cc-logo .lg-s"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9 }, "<0.3");
    tl.from(T.q(".cc-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.4, ease: "back.out(4)" }, ">-0.1");
    tl.from(K.chars(T, T.q(".cc-thanks")), { opacity: 0, filter: "blur(10px)", duration: 0.5, stagger: 0.025 }, "<-0.9");
    tl.from(T.q(".cc-q"), { opacity: 0, y: 20, duration: 0.6 }, ">-0.2");
  };

  window.MOTION = M;

  // Slide change: the camera flies through space; the field streaks past.
  window.STAGE = {
    init(stage) { F.init(stage); },
    leave() { F.release(); },
    transition(from, to, dir, o) {
      const tl = gsap.timeline({ onComplete: () => { from.classList.remove("current"); gsap.set([from, to], { clearProps: "opacity,transform,filter,zIndex" }); F.warp(false); } });
      if (o.reduced) { tl.set(from, { opacity: 0 }); return tl; }
      F.warp(true);
      gsap.set(to, { zIndex: 2 });
      tl.fromTo(to, { opacity: 0, z: -1400, rotationY: 28 * dir, x: 500 * dir, filter: "blur(10px)" }, { opacity: 1, z: 0, rotationY: 0, x: 0, filter: "blur(0px)", duration: 1.0, ease: "power3.inOut" }, 0);
      tl.to(from, { opacity: 0, z: 700, rotationY: -24 * dir, x: -600 * dir, filter: "blur(10px)", duration: 0.9, ease: "power3.inOut" }, 0);
      tl.call(() => F.warp(false), null, 0.6);
      return tl;
    },
  };
})();
