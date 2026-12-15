/* Sabtou defense · WOW version.
 * Builds on the calm choreography (calm/motion.js, loaded first) and replaces the slide changes,
 * the titles and the set pieces with bolder effects.
 * Performance rule: only transform and opacity are animated (no filters, no layout properties).
 */
(function () {
  const K = window.KIT, F = window.FIELD, base = window.MOTION, M = Object.assign({}, base);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const GOLD = "#e2b450", GREEN = "#3fbf86";

  // Position of an element in stage coordinates (the stage is scaled to the window).
  function stageBox(node) {
    const st = document.querySelector(".stage").getBoundingClientRect(), r = node.getBoundingClientRect(), k = st.width / 1920;
    return { x: (r.left - st.left) / k, y: (r.top - st.top) / k, w: r.width / k, h: r.height / k };
  }
  // Digits roll like a scoreboard, then settle on the real number.
  function scramble(T, el, at, dur = 1.2) {
    if (!el) return;
    const final = el.textContent; let cur = 1;
    const o = { get v() { return cur; }, set v(x) { cur = x; el.textContent = x >= 1 ? final : final.replace(/\d/g, (d, i) => (x > (i + 1) / (final.length + 1) ? d : String((Math.random() * 10) | 0))); } };
    T.tl.fromTo(o, { v: 0 }, { v: 1, duration: dur, ease: "none", immediateRender: true }, at);
    T.cleanup(() => { el.textContent = final; });
  }
  // Sparks flying out of a point of `host` (its centre unless x, y are given, in px).
  function burst(T, host, at, n = 22, color, x, y) {
    if (!host) return;
    const sparks = Array.from({ length: n }, () => {
      const s = document.createElement("i"); s.className = "spark";
      if (color) s.style.background = color;
      if (x != null) { s.style.left = x + "px"; s.style.top = y + "px"; }
      host.appendChild(s); return s;
    });
    T.cleanup(() => sparks.forEach((s) => s.remove()));
    T.tl.set(sparks, { opacity: 0 }, 0);
    sparks.forEach((s) => { const a = rnd(0, Math.PI * 2), d = rnd(110, 300);
      T.tl.fromTo(s, { x: 0, y: 0, opacity: 1, scale: rnd(0.6, 1.4) }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 0.2, duration: rnd(0.7, 1.15), ease: "power3.out", immediateRender: false }, at); });
  }
  function shock(T, host, at, color, x, y, dur = 1.0) {
    if (!host) return;
    const r = document.createElement("i"); r.className = "shock";
    if (color) r.style.borderColor = color;
    if (x != null) { r.style.left = x + "px"; r.style.top = y + "px"; }
    host.appendChild(r);
    T.cleanup(() => r.remove());
    T.tl.set(r, { opacity: 0 }, 0);
    T.tl.fromTo(r, { scale: 0.2, opacity: 1 }, { scale: 3, opacity: 0, duration: dur, ease: "power2.out", immediateRender: false }, at);
  }
  // A light sweep across a card.
  function shine(T, host, at, dur = 0.9) {
    if (!host) return;
    const s = document.createElement("i"); s.className = "shine";
    host.classList.add("shine-host"); host.appendChild(s);
    T.cleanup(() => { s.remove(); host.classList.remove("shine-host"); });
    gsap.set(s, { xPercent: -120, skewX: -14, opacity: 1 });
    T.tl.fromTo(s, { xPercent: -120 }, { xPercent: 420, duration: dur, ease: "power2.inOut", immediateRender: false }, at);
  }

  // ── Every slide: eyebrow, tracker, title (rising words, one colour) and an underline ──
  M.__header = (el, T) => {
    const eb = T.q(".eyebrow"), title = T.q(".title"), tr = T.qa(".tracker b");
    if (eb) T.tl.from(eb, { x: -50, opacity: 0, duration: 0.7, ease: "power3.out" }, 0);
    if (tr.length) T.tl.from(tr, { scaleX: 0, transformOrigin: "left", duration: 0.5, stagger: 0.05 }, 0.1);
    if (title) {
      T.tl.from(K.words(T, title), { opacity: 0, y: 46, rotationX: -65, transformOrigin: "50% 100%", transformPerspective: 900, duration: 0.75, stagger: 0.04, ease: "power3.out" }, 0.08);
      const line = document.createElement("i"); line.className = "title-line";
      title.appendChild(line);
      T.cleanup(() => line.remove());
      T.tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "power3.inOut" }, 0.35);
    }
    const foot = T.q(".foot");
    if (foot) T.tl.from(foot, { opacity: 0, duration: 0.6 }, 0.3);
    T.tl.addLabel("body", 0.4);
  };

  // ── 1 · Cover: the swarm writes "sabtou"; two orbits circle the mark ──
  M.cover = (el, T) => {
    const tl = T.tl, word = T.q(".cv-word"), right = T.q(".cv-right");
    const orbits = ["o1", "o2"].map((c) => { const o = document.createElement("div"); o.className = "orbit " + c; o.innerHTML = "<i></i>"; right.prepend(o); return o; });
    T.cleanup(() => orbits.forEach((o) => o.remove()));
    tl.from(T.q(".cv-halo"), { scale: 0.2, opacity: 0, rotation: -90, duration: 2.0, ease: "expo.out" }, 0);
    tl.from(orbits, { scale: 0.3, opacity: 0, duration: 1.6, stagger: 0.2, ease: "expo.out" }, 0.4);
    tl.call(() => { const b = stageBox(word); F.gather("sabtou", b.x + b.w / 2, b.y + b.h / 2 + 4, 104); }, null, 0.05);
    tl.from(K.chars(T, word), { opacity: 0, scale: 1.4, y: 10, duration: 0.5, stagger: 0.05, ease: "power2.out" }, 2.1);
    tl.call(() => F.release(), null, 2.35);
    tl.from(T.q(".lg-box"), { scale: 0, rotation: -180, transformOrigin: "50% 50%", duration: 1.0, ease: "back.out(1.4)" }, 1.1);
    K.draw(T, T.q(".cv-logo .lg-s"), 1.5, { duration: 1.0 });
    tl.from(T.q(".cv-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(4)" }, 2.4);
    tl.from(T.qa(".cv-tag span"), { opacity: 0, y: 24, duration: 0.7, stagger: 0.2 }, 2.6);
    tl.from(T.q(".cv-langs"), { opacity: 0, duration: 0.8 }, 3.0);
    tl.from(T.q(".cv-uni"), { opacity: 0, y: -30, duration: 0.8 }, 0.3);
    tl.from(T.q(".cv-meta"), { opacity: 0, x: -50, duration: 0.8 }, 0.5);
    tl.from(T.qa(".cv-title span"), { opacity: 0, y: 70, rotationX: -80, transformPerspective: 900, transformOrigin: "50% 100%", duration: 1.0, stagger: 0.12 }, 0.7);
    tl.from(T.q(".cv-sub"), { opacity: 0, y: 20, duration: 0.7 }, 1.4);
    tl.from(T.qa(".cv-people > div"), { opacity: 0, y: 30, duration: 0.7, stagger: 0.15 }, 1.7);
    T.loop(() => {
      gsap.to(el.querySelector(".cv-halo"), { rotation: "+=360", duration: 70, repeat: -1, ease: "none", delay: 2.2 });
      gsap.to(orbits[0], { rotation: 360, duration: 14, repeat: -1, ease: "none" });
      gsap.to(orbits[1], { rotation: -360, duration: 22, repeat: -1, ease: "none" });
      gsap.to(el.querySelector(".cv-logo"), { y: -10, duration: 2.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(el.querySelector(".cv-logo .lg-dot"), { scale: 1.3, transformOrigin: "50% 50%", duration: 1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 3 });
    });
  };

  // ── 2 · Outline: six tiles flip up ──
  M.outline = (el, T) => {
    K.wipe(T, T.q(".ol-thread"), "body", { duration: 2.0 });
    T.tl.from(T.qa(".ol-card"), { opacity: 0, rotationX: -90, y: 60, transformOrigin: "50% 0%", transformPerspective: 1200, duration: 0.85, stagger: 0.11, ease: "back.out(1.3)" }, "body");
    T.qa(".ol-card").forEach((c, i) => shine(T, c, 1.2 + i * 0.11, 0.8));
  };

  // ── 3 · Problem: the calm story, plus red shock rings when each channel fails ──
  M.problem = (el, T) => {
    base.problem(el, T);
    const end = T.tl.duration();
    T.qa(".pb-ch").forEach((c, i) => shock(T, c, end - 0.75 + i * 0.15, "rgba(224,112,95,0.9)"));
  };

  // ── 4 · Solution: the two reports collide; sparks and a shock wave mark the match ──
  M.solution = (el, T) => {
    const tl = T.tl, E = "power3.out";
    tl.from(T.q(".so-lead"), { opacity: 0, y: 30, duration: 0.8 }, "body");
    tl.from(T.q(".so-lost"), { x: -700, rotationY: 40, opacity: 0, transformPerspective: 1200, duration: 1.1, ease: E }, "body+=0.25");
    tl.from(T.q(".so-found"), { x: 700, rotationY: -40, opacity: 0, transformPerspective: 1200, duration: 1.1, ease: E }, "<");
    tl.set(T.q(".so-ring-fg"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".so-match, .so-alert"), { opacity: 0 }, 0);
    tl.set(T.qa(".so-p"), { opacity: 0, y: 40, rotationX: -60 }, 0);
    T.step();
    const s1 = tl.duration();
    tl.to(T.q(".so-lost"), { x: 150, duration: 0.45, ease: "power2.in" }, s1).to(T.q(".so-found"), { x: -150, duration: 0.45, ease: "power2.in" }, s1);
    const hit = s1 + 0.45;
    burst(T, T.q(".so-mid"), hit, 30);
    shock(T, T.q(".so-mid"), hit);
    tl.to([T.q(".so-lost"), T.q(".so-found")], { x: 0, duration: 1.1, ease: "elastic.out(1, 0.45)" }, hit);
    tl.to(T.q(".so-ring-fg"), { drawSVG: "100%", duration: 0.9, ease: "power2.inOut" }, hit + 0.1);
    tl.fromTo(T.q(".so-match"), { opacity: 0, scale: 0.4, rotation: -20 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.7, ease: "back.out(2.4)" }, hit + 0.25);
    tl.fromTo(T.q(".so-alert"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, hit + 0.6);
    shine(T, T.q(".so-alert"), hit + 1.0);
    T.step();
    tl.to(T.qa(".so-p"), { opacity: 1, y: 0, rotationX: 0, transformPerspective: 800, duration: 0.7, stagger: 0.12, ease: "back.out(1.5)" });
    T.loop(() => gsap.to(el.querySelector(".so-match .ic"), { rotation: 360, duration: 8, repeat: -1, ease: "none" }));
  };

  // ── 5 · How it works: the screen floats in 3D while the steps light up ──
  M.how = (el, T) => {
    base.how(el, T);
    T.tl.from(T.q(".hw-screen"), { rotationY: -25, z: -300, transformPerspective: 1600, duration: 1.1, ease: "power3.out" }, "body");
    T.loop(() => { const sc = el.querySelector(".hw-screen"); gsap.set(sc, { transformPerspective: 1800 }); gsap.fromTo(sc, { rotationY: 0 }, { rotationY: 3, duration: 5, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2.4, immediateRender: false }); });
  };

  // ── 6 · Architecture: boxes fly in, wires light, one report travels the whole system ──
  M.architecture = (el, T) => {
    const tl = T.tl, nodes = T.qa(".ar-node");
    tl.from(nodes, { opacity: 0, z: -700, rotationX: 50, transformPerspective: 1300, duration: 0.9, stagger: 0.08, ease: "power3.out" }, "body");
    K.wipe(T, T.q(".ar-wires"), "body+=0.5", { duration: 1.2 });
    tl.set(T.qa(".ar-e"), { opacity: 0, rotationX: -80, transformOrigin: "50% 0%" }, 0);
    tl.set(T.qa(".ar-engine .label, .ar-free, .ar-status, .ar-flow"), { opacity: 0 }, 0);
    let flow = null;
    T.loop(() => {
      flow = K.flow(el, { gold: GOLD, green: GREEN });
      T.cleanup(() => flow.reset());
      flow.tl.play(0);
      gsap.to(el.querySelectorAll(".ar-w"), { strokeDashoffset: -30, duration: 1.1, repeat: -1, ease: "none" });
    });
    T.step();
    const s1 = tl.duration();
    tl.to(T.qa(".ar-status, .ar-flow"), { opacity: 1, duration: 0.4 }, s1);
    tl.from(T.qa(".ar-status span"), { y: 20, opacity: 0, duration: 0.4, stagger: 0.07 }, s1);
    tl.call(() => flow && flow.tl.restart(), null, s1 + 0.01);
    T.step();
    const s2 = tl.duration();
    tl.to(T.q(".ar-engine .label"), { opacity: 1, duration: 0.4 }, s2);
    tl.to(T.qa(".ar-e"), { opacity: 1, rotationX: 0, transformPerspective: 1000, duration: 0.8, stagger: 0.13, ease: "back.out(1.4)" }, s2);
    T.qa(".ar-e").forEach((c, i) => shine(T, c, s2 + 0.6 + i * 0.13, 0.8));
    tl.to(T.q(".ar-free"), { opacity: 1, duration: 0.5 }, s2 + 0.9);
  };

  // ── 7 · Innovation: comets travel from each language into one glowing point ──
  M.innovation = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".in-today"), { x: -120, rotationY: 30, opacity: 0, transformPerspective: 1200, duration: 0.9 }, "body");
    tl.from(T.q(".in-sabtou"), { x: 120, rotationY: -30, opacity: 0, transformPerspective: 1200, duration: 0.9 }, "body+=0.2");
    tl.set(T.qa(".in-word"), { opacity: 0 }, 0);
    tl.set(T.qa(".in-ray, .in-out"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".in-core, .in-core-glow"), { scale: 0, transformOrigin: "50% 50%" }, 0);
    tl.set(T.q(".in-result"), { opacity: 0, x: -40 }, 0);
    tl.set(T.qa(".in-f"), { opacity: 0, rotationY: 90 }, 0);
    T.step();
    const s0 = tl.duration();
    T.qa(".in-word").forEach((w, i) => tl.fromTo(w, { opacity: 0, x: rnd(-300, -160), y: rnd(-50, 50), rotation: rnd(-20, 20) }, { opacity: 1, x: 0, y: 0, rotation: 0, duration: 0.8, ease: "back.out(1.4)", immediateRender: false }, s0 + i * 0.15));
    tl.to(T.qa(".in-ray"), { drawSVG: "100%", duration: 0.8, stagger: 0.1 }, s0 + 0.5);
    const conv = T.q(".in-conv"), rays = T.qa(".in-ray");
    const comets = rays.map(() => { const c = document.createElement("i"); c.className = "comet"; conv.appendChild(c); return c; });
    T.cleanup(() => comets.forEach((c) => c.remove()));
    tl.set(comets, { opacity: 0 }, 0);
    comets.forEach((c, i) => {
      tl.fromTo(c, { opacity: 1 }, { duration: 0.9, ease: "power2.in", immediateRender: false, motionPath: { path: rays[i], align: rays[i], alignOrigin: [0.5, 0.5] } }, s0 + 1.0 + i * 0.08);
      tl.to(c, { opacity: 0, duration: 0.15 }, s0 + 1.9 + i * 0.08);
    });
    const flash = s0 + 2.0;
    tl.to(T.qa(".in-core, .in-core-glow"), { scale: 1, duration: 0.6, ease: "back.out(3)" }, flash);
    burst(T, conv, flash, 20, null, 856, 115);
    shock(T, conv, flash, null, 856, 115);
    tl.to(T.q(".in-out"), { drawSVG: "100%", duration: 0.6 }, flash + 0.2);
    tl.to(T.q(".in-result"), { opacity: 1, x: 0, duration: 0.6 }, flash + 0.4);
    T.step();
    const s2 = tl.duration();
    tl.to(T.qa(".in-f"), { opacity: 1, rotationY: 0, transformPerspective: 900, duration: 0.8, stagger: 0.12, ease: "back.out(1.3)" }, s2);
    T.loop(() => gsap.to(el.querySelector(".in-core-glow"), { opacity: 0.3, duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1 }));
  };

  // ── 8 · Reward: the calm version, plus gold sparks when the reward unlocks ──
  M.reward = (el, T) => {
    base.reward(el, T);
    const end = T.tl.duration();
    burst(T, T.q(".rw-lock"), end - 0.5, 24, GOLD, 40, 40);
  };

  // ── 9 · Hotels: the parcel route, then a light sweep on the price ──
  M.hotels = (el, T) => {
    base.hotels(el, T);
    const end = T.tl.duration();
    shine(T, T.q(".ht-price"), end - 0.2, 1.0);
    burst(T, T.qa(".ht-stop")[3], end - 0.9, 16, GOLD, 180, 32);
  };

  // ── 10 · Prototype: screens fly in from depth; numbers roll ──
  M.prototype = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".pt-main"), { opacity: 0, z: -800, rotationY: 30, transformPerspective: 1600, duration: 1.2, ease: "power3.out" }, "body");
    tl.from(T.qa(".pt-item"), { opacity: 0, rotationX: -90, transformOrigin: "50% 0%", transformPerspective: 900, duration: 0.6, stagger: 0.07 }, "body+=0.4");
    tl.from(T.qa(".pt-minis > div"), { opacity: 0, z: -500, transformPerspective: 1200, duration: 0.9, stagger: 0.15 }, "body+=0.8");
    tl.set(T.qa(".pt-kpis > div"), { opacity: 0, y: 60, rotationX: -60 }, 0);
    T.step();
    const s1 = tl.duration();
    tl.to(T.qa(".pt-kpis > div"), { opacity: 1, y: 0, rotationX: 0, transformPerspective: 900, duration: 0.7, stagger: 0.12, ease: "back.out(1.5)" }, s1);
    T.qa(".pt-kpis b").forEach((b, i) => scramble(T, b.querySelector("[data-count]") || b, s1 + 0.1 + i * 0.12, 1.1));
    T.qa(".pt-kpis > div").forEach((c, i) => shine(T, c, s1 + 1.1 + i * 0.12, 0.8));
  };

  // ── 11 · Results: bars shoot up, numbers roll like a scoreboard ──
  M.results = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".rs-chart"), { opacity: 0, rotationY: 25, x: -60, transformPerspective: 1400, duration: 0.8 }, "body");
    tl.set(T.qa(".rs-bar"), { scaleY: 0, transformOrigin: "bottom" }, 0);
    tl.set(T.qa(".rs-bar b"), { opacity: 0 }, 0);
    tl.set(T.qa(".rs-hero, .rs-k"), { opacity: 0, rotationX: -80, transformOrigin: "50% 0%" }, 0);
    T.step();
    const s1 = tl.duration();
    tl.to(T.qa(".rs-bar.us"), { scaleY: 1, duration: 1.1, stagger: 0.15, ease: "expo.out" }, s1);
    tl.to(T.qa(".rs-bar.them"), { scaleY: 1, duration: 1.1, stagger: 0.15, ease: "expo.out" }, s1 + 0.3);
    tl.to(T.qa(".rs-bar b"), { opacity: 1, duration: 0.2, stagger: 0.06 }, s1 + 0.3);
    T.qa(".rs-bar b").forEach((b) => scramble(T, b, s1 + 0.3, 1.0));
    T.qa(".rs-bar.us").forEach((b, i) => burst(T, b, s1 + 0.9 + i * 0.15, 10, GREEN, 60, 0));
    T.step();
    const s2 = tl.duration();
    tl.to(T.q(".rs-hero"), { opacity: 1, rotationX: 0, transformPerspective: 1000, duration: 0.8, ease: "back.out(1.4)" }, s2);
    scramble(T, T.q(".rs-big span"), s2 + 0.1, 1.2);
    shine(T, T.q(".rs-hero"), s2 + 1.2, 1.0);
    tl.to(T.qa(".rs-k"), { opacity: 1, rotationX: 0, transformPerspective: 1000, duration: 0.7, stagger: 0.12, ease: "back.out(1.4)" }, s2 + 0.4);
    T.qa(".rs-k b").forEach((b) => scramble(T, b, s2 + 0.5, 0.9));
    tl.fromTo(T.q(".rs-hand"), { rotation: 0 }, { rotation: 216, duration: 0.6, ease: "none" }, s2 + 0.7);
  };

  // ── 12 · Market: the map tilts in from 3D; pins drop; arcs link the three areas ──
  M.market = (el, T) => {
    base.market(el, T);
    T.tl.from(T.q(".mk-right"), { rotationX: 55, rotationZ: -12, y: 80, opacity: 0, transformPerspective: 1400, duration: 1.6, ease: "power3.out" }, "body");
    const svg = T.q(".dz-map"), C = window.DZ_MAP.cities, NS = "http://www.w3.org/2000/svg";
    // Growth arcs: from the three launch areas out to other cities ("then grows city by city").
    const arc = (a, b) => { const [x1, y1] = C[a], [x2, y2] = C[b], dx = x2 - x1, dy = y2 - y1, k = 0.22;
      return `M ${x1} ${y1} Q ${(x1 + x2) / 2 - dy * k} ${(y1 + y2) / 2 + dx * k} ${x2} ${y2}`; };
    const links = [["algiers", "tlemcen"], ["algiers", "ghardaia"], ["bouira", "annaba"], ["bouira", "ouargla"], ["adrar", "bechar"], ["adrar", "tamanrasset"]];
    const paths = links.map(([a, b]) => {
      const p = document.createElementNS(NS, "path"); p.setAttribute("d", arc(a, b)); p.setAttribute("class", "mk-arc"); svg.insertBefore(p, svg.querySelector(".dz-pin")); return p;
    });
    const dots = paths.map(() => { const c = document.createElementNS(NS, "circle"); c.setAttribute("r", "6"); c.setAttribute("class", "mk-traveller"); svg.insertBefore(c, svg.querySelector(".dz-pin")); return c; });
    T.cleanup(() => { paths.forEach((p) => p.remove()); dots.forEach((d) => d.remove()); });
    T.tl.set(paths, { drawSVG: "0%" }, 0);
    T.tl.set(dots, { opacity: 0 }, 0);
    const end = T.tl.duration();
    T.tl.to(paths, { drawSVG: "100%", duration: 0.8, stagger: 0.1, ease: "power2.out" }, end - 1.0);
    T.loop(() => {
      dots.forEach((d, i) => {
        const tw = gsap.timeline({ repeat: -1, delay: i * 0.35, repeatDelay: 0.6 });
        tw.fromTo(d, { opacity: 0 }, { opacity: 1, duration: 0.2 })
          .to(d, { duration: 1.6, ease: "power1.inOut", motionPath: { path: paths[i], align: paths[i], alignOrigin: [0.5, 0.5] } }, 0)
          .to(d, { opacity: 0, duration: 0.3 }, 1.35);
      });
      const mp = el.querySelector(".dz-map"); gsap.set(mp, { transformPerspective: 1600 });
      gsap.fromTo(mp, { rotationY: 0, rotationX: 0 }, { rotationY: 5, rotationX: -3, duration: 7, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2.2, immediateRender: false });
    });
    // the travellers only show once the arcs are drawn (step 3)
    const gate = document.createElementNS(NS, "g"); gate.setAttribute("class", "mk-gate"); svg.insertBefore(gate, svg.querySelector(".dz-pin"));
    dots.forEach((d) => gate.appendChild(d));
    T.cleanup(() => gate.remove());
    T.tl.set(gate, { opacity: 0 }, 0);
    T.tl.to(gate, { opacity: 1, duration: 0.3 }, end - 0.2);
  };

  // ── 13 · Competition: Sabtou lands with a shock wave ──
  M.competition = (el, T) => {
    base.competition(el, T);
    const q2 = T.q(".cp-quad.q2");
    q2.style.position = "relative";
    T.cleanup(() => { q2.style.position = ""; });
    const land = T.tl.duration() - 0.6;
    shock(T, q2, land, "rgba(143,227,182,0.9)");
    burst(T, q2, land, 22);
  };

  // ── 14 · Strategy: a light travels the road between the five moves ──
  M.strategy = (el, T) => {
    base.strategy(el, T);
    const road = T.q(".st-road"), path = T.q(".st-path");
    const c = document.createElement("i"); c.className = "comet"; road.appendChild(c);
    T.cleanup(() => c.remove());
    T.tl.set(c, { opacity: 0 }, 0);
    T.tl.to(c, { opacity: 1, duration: 0.4 }, 2.2);
    T.loop(() => gsap.to(c, { duration: 6, repeat: -1, ease: "none", motionPath: { path, align: path, alignOrigin: [0.5, 0.5] } }));
    T.qa(".st-pin").forEach((p, i) => shock(T, p, 0.55 + i * 0.36, "rgba(143,227,182,0.8)", null, null, 0.6));
  };

  // ── 15 · SWOT: each quadrant turns over like a card ──
  M.swot = (el, T) => {
    const tl = T.tl, qs = T.qa(".sw-q");
    tl.set(T.q(".sw-resp"), { opacity: 0, y: 20 }, 0);
    tl.from(qs, { opacity: 0, scale: 0.85, duration: 0.6, stagger: 0.08 }, "body");
    tl.to(qs, { opacity: 0.14, duration: 0.4 }, ">");
    T.step();
    qs.forEach((q, i) => {
      if (i) T.step();
      const t = tl.duration();
      tl.fromTo(q, { rotationY: -180, opacity: 1, transformPerspective: 1400 }, { rotationY: 0, duration: 1.0, ease: "back.out(1.1)", immediateRender: false }, t);
      tl.from(q.querySelectorAll("li"), { opacity: 0, x: 24, duration: 0.4, stagger: 0.08, immediateRender: false }, t + 0.45);
      shine(T, q, t + 0.8, 0.9);
    });
    tl.to(T.q(".sw-resp"), { opacity: 1, y: 0, duration: 0.5 }, ">0.1");
  };

  // ── 17 · Revenue: the receipt prints; the amount kept flashes gold ──
  M.revenue = (el, T) => {
    base.revenue(el, T);
    const total = T.q(".rv-r.total");
    total.style.position = "relative";
    T.cleanup(() => { total.style.position = ""; });
    const t = T.tl.duration();
    burst(T, total, t - 1.6, 18, GOLD, 520, 20);
    shine(T, T.q(".rv-main"), t - 1.5, 1.0);
    T.qa(".rv-pack").forEach((p, i) => shine(T, p, t - 0.4 + i * 0.1, 0.7));
  };

  // ── 18 · Costs: the bars fill, then a sweep crosses the financing card ──
  M.costs = (el, T) => {
    base.costs(el, T);
    shine(T, T.q(".cs-fin"), T.tl.duration() - 0.2, 1.0);
    T.qa(".cs-ph").forEach((p, i) => shine(T, p, 0.9 + i * 0.15, 0.8));
  };

  // ── 19 · Break-even: hotels light up; a sweep marks the answer ──
  M.breakeven = (el, T) => {
    base.breakeven(el, T);
    shine(T, T.q(".be-unlocks"), T.tl.duration() - 0.4, 1.0);
  };

  // ── 20 · Canvas: the nine blocks fly in from everywhere and lock into place ──
  M.canvas = (el, T) => {
    const tl = T.tl, blocks = T.qa(".bmc-b").sort((a, b) => a.dataset.k - b.dataset.k);
    tl.set(T.qa(".bmc-b ul"), { opacity: 0 }, 0);
    blocks.forEach((b, i) => tl.from(b, { x: rnd(-700, 700), y: rnd(-400, 500), z: rnd(-600, 200), rotation: rnd(-35, 35), rotationY: rnd(-50, 50), opacity: 0, transformPerspective: 1600, duration: 1.2, ease: "power3.out" }, `body+=${i * 0.07}`));
    tl.to(blocks, { opacity: 0.18, duration: 0.4 }, ">");
    T.step();
    blocks.forEach((b, i) => {
      if (i) T.step();
      const t = tl.duration();
      tl.to(b, { opacity: 1, duration: 0.3 }, t);
      tl.fromTo(b, { scale: 1.08 }, { scale: 1, duration: 0.6, ease: "back.out(2)", immediateRender: false }, t);
      tl.to(b.querySelector("ul"), { opacity: 1, duration: 0.4 }, t + 0.1);
      tl.from(b.querySelectorAll("li"), { x: 16, duration: 0.4, stagger: 0.06, immediateRender: false }, t + 0.1);
      shine(T, b, t + 0.15, 0.7);
    });
  };

  // ── 21 · Roadmap: the rocket runs the timeline with a glowing trail ──
  M.roadmap = (el, T) => {
    const tl = T.tl, st = T.qa(".rm-st"), runner = T.q(".rm-runner");
    tl.from(T.q(".rm-track"), { opacity: 0, duration: 0.6 }, "body");
    tl.set(T.q(".rm-line i"), { scaleX: 0 }, 0);
    tl.set(runner, { "--trail": "0px" }, 0);
    tl.set(T.qa(".rm-need .label, .rm-n"), { opacity: 0, y: 20 }, 0);
    tl.from(st, { opacity: 0, y: 40, rotationX: -40, transformPerspective: 1000, duration: 0.7, stagger: 0.08 }, "body");
    tl.to(st.slice(1), { opacity: 0.2, duration: 0.4 }, ">");
    T.step();
    const L = T.q(".rm-line").offsetWidth || 1652, colW = ((T.q(".rm-stages").offsetWidth || 1712) + 24) / 4;
    [1, 2, 3].forEach((k, i) => {
      if (i) T.step();
      const t = tl.duration();
      tl.to(runner, { "--trail": "220px", duration: 0.3, ease: "power2.out" }, t);
      tl.to(runner, { x: k * colW, duration: 1.0, ease: "power2.inOut" }, t);
      tl.to(runner, { rotation: 8, duration: 0.5, yoyo: true, repeat: 1, ease: "sine.inOut" }, t);
      tl.to(runner, { "--trail": "0px", duration: 0.4 }, t + 0.8);
      tl.to(T.q(".rm-line i"), { scaleX: Math.min(1, (k * colW) / L), duration: 1.0, ease: "power2.inOut" }, t);
      tl.to(st[k], { opacity: 1, duration: 0.5 }, t + 0.6);
      tl.from(st[k].querySelectorAll("li"), { x: 14, opacity: 0, duration: 0.4, stagger: 0.08, immediateRender: false }, t + 0.6);
      shock(T, st[k].querySelector(".rm-dot"), t + 0.9, GOLD);
    });
    T.step();
    const t = tl.duration();
    tl.to(T.q(".rm-line i"), { scaleX: 1, duration: 0.6 }, t);
    tl.to(T.qa(".rm-need .label, .rm-n"), { opacity: 1, y: 0, duration: 0.5, stagger: 0.15 }, t);
    T.qa(".rm-n").forEach((n, i) => shine(T, n, t + 0.5 + i * 0.15, 0.8));
  };

  // ── 22 · Conclusion: cards turn over; the swarm writes the thanks, then the mark appears ──
  M.conclusion = (el, T) => {
    const tl = T.tl;
    tl.from(T.qa(".cc-c"), { opacity: 0, rotationY: -100, transformOrigin: "0% 50%", transformPerspective: 1400, duration: 1.0, stagger: 0.2, ease: "back.out(1.2)" }, "body");
    T.qa(".cc-c").forEach((c, i) => shine(T, c, 1.3 + i * 0.2, 0.9));
    tl.set(T.q(".cc-end"), { opacity: 0 }, 0);
    T.step();
    const s1 = tl.duration();
    tl.call(() => { const b = stageBox(T.q(".cc-thanks")); F.gather("Thank you", b.x + b.w / 2, b.y + b.h / 2, 64); }, null, s1 + 0.01);
    tl.to(T.q(".cc-end"), { opacity: 1, duration: 0.2 }, s1 + 1.6);
    tl.call(() => F.release(), null, s1 + 1.8);
    tl.from(T.q(".cc-logo .lg-box"), { scale: 0, rotation: -180, transformOrigin: "50% 50%", duration: 0.8, ease: "back.out(1.4)" }, s1 + 1.6);
    tl.fromTo(T.q(".cc-logo .lg-s"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9 }, s1 + 1.9);
    tl.from(T.q(".cc-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.4, ease: "back.out(4)" }, s1 + 2.7);
    tl.from(K.chars(T, T.q(".cc-thanks")), { opacity: 0, y: 12, duration: 0.4, stagger: 0.025 }, s1 + 1.7);
    tl.from(T.q(".cc-q"), { opacity: 0, y: 20, duration: 0.6 }, s1 + 2.4);
  };

  window.MOTION = M;

  // ── Slide change: the camera flies through space; the field streaks past ──
  let lens = null;
  window.STAGE = {
    init(stage) {
      F.init(stage);
      lens = document.createElement("div"); lens.className = "lens"; stage.appendChild(lens);
      gsap.set(lens, { xPercent: -110, opacity: 1 });
    },
    leave() { F.release(); },
    transition(from, to, dir, o) {
      const tl = gsap.timeline({ onComplete: () => { from.classList.remove("current"); gsap.set([from, to], { clearProps: "opacity,transform,zIndex,willChange" }); F.warp(false); } });
      if (o.reduced) { tl.set(from, { opacity: 0 }); tl.call(o.begin, null, 0); return tl; }
      F.warp(true);
      gsap.set([from, to], { willChange: "transform, opacity", force3D: true });
      gsap.set(to, { zIndex: 2 });
      tl.fromTo(to, { opacity: 0, z: -900, rotationY: 16 * dir, xPercent: 16 * dir }, { opacity: 1, z: 0, rotationY: 0, xPercent: 0, duration: 0.95, ease: "power3.inOut" }, 0);
      tl.to(from, { opacity: 0, z: 450, rotationY: -14 * dir, xPercent: -20 * dir, duration: 0.75, ease: "power3.in" }, 0);
      tl.fromTo(lens, { xPercent: -110 * dir }, { xPercent: 110 * dir, duration: 0.95, ease: "power2.inOut" }, 0);
      tl.call(() => F.warp(false), null, 0.5);
      tl.call(o.begin, null, 0.5); // the slide starts building while the camera lands
      return tl;
    },
  };
})();
