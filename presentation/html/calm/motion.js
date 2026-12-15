/* Sabtou defense · CALM version: one clear idea per slide, soft and precise. */
(function () {
  const K = window.KIT;
  const E = { out: "power3.out", soft: "power2.out", back: "back.out(1.6)", io: "power2.inOut" };
  const rise = (T, t, at, v = {}) => t && (!(t.length === 0)) && T.tl.from(t, { y: 36, opacity: 0, duration: 0.7, stagger: 0.08, ease: E.out, ...v }, at);
  const pop = (T, t, at, v = {}) => t && T.tl.from(t, { scale: 0, opacity: 0, duration: 0.55, stagger: 0.06, ease: E.back, ...v }, at);
  const fade = (T, t, at, v = {}) => t && T.tl.from(t, { opacity: 0, duration: 0.6, stagger: 0.06, ease: E.soft, ...v }, at);

  const M = {};

  // Every slide: eyebrow, tracker and title come in first (the body starts at ~0.35 s).
  M.__header = (el, T) => {
    const eb = T.q(".eyebrow"), title = T.q(".title"), tr = T.qa(".tracker b");
    if (eb) T.tl.from(eb, { x: -24, opacity: 0, duration: 0.6, ease: E.out }, 0);
    if (tr.length) T.tl.from(tr, { scaleX: 0, transformOrigin: "left", duration: 0.5, stagger: 0.04, ease: E.out }, 0.05);
    if (title) T.tl.from(K.words(T, title), { y: 28, opacity: 0, duration: 0.7, stagger: 0.03, ease: E.out }, 0.08);
    const foot = T.q(".foot");
    if (foot) T.tl.from(foot, { opacity: 0, duration: 0.6 }, 0.2);
    T.tl.addLabel("body", 0.35);
  };

  M.__default = (el, T) => {
    rise(T, T.qa(".body > *"), "body", { stagger: 0.1 });
    const rows = T.qa(".body tr, .ap-link, .sec-i, .ph-i, .fl-b, .hs-c");
    if (rows.length) T.tl.from(rows, { opacity: 0, x: 14, duration: 0.4, stagger: 0.025 }, "body+=0.2");
  };

  // 1 · Cover: the mark is drawn, then the words arrive.
  M.cover = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".cv-halo"), { scale: 0.4, opacity: 0, duration: 1.4, ease: "expo.out" }, 0);
    tl.from(T.q(".lg-box"), { scale: 0, transformOrigin: "50% 50%", duration: 0.8, ease: "back.out(1.4)" }, 0.15);
    K.draw(T, T.q(".cv-logo .lg-s"), 0.5, { duration: 1.1 });
    tl.from(T.q(".cv-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(3)" }, 1.45);
    tl.from(K.chars(T, T.q(".cv-word")), { y: 50, opacity: 0, duration: 0.6, stagger: 0.05, ease: E.out }, 1.2);
    rise(T, T.qa(".cv-tag span"), 1.6, { stagger: 0.18 });
    fade(T, T.q(".cv-langs"), 2.0);
    rise(T, T.q(".cv-uni"), 0.3, { y: -20 });
    rise(T, T.q(".cv-meta"), 0.6);
    tl.from(T.qa(".cv-title span"), { y: 60, opacity: 0, duration: 0.8, stagger: 0.1, ease: E.out }, 0.75);
    rise(T, T.q(".cv-sub"), 1.2);
    rise(T, T.qa(".cv-people > div"), 1.45, { stagger: 0.15 });
    T.loop(() => {
      gsap.to(el.querySelector(".cv-halo"), { scale: 1.05, opacity: 0.75, duration: 3.2, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(el.querySelector(".cv-logo .lg-dot"), { scale: 1.25, transformOrigin: "50% 50%", duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2.2 });
    });
  };

  // 2 · Outline: a thread runs through the six parts.
  M.outline = (el, T) => {
    K.wipe(T, T.q(".ol-thread"), "body", { duration: 1.8 });
    T.tl.from(T.qa(".ol-card"), { y: 40, opacity: 0, scale: 0.96, duration: 0.7, stagger: 0.12, ease: E.out }, "body");
    pop(T, T.qa(".ol-card .badge"), "body+=0.3", { stagger: 0.12 });
  };

  // 3 · Problem: the day of the lost wallet, hour by hour.
  M.problem = (el, T) => {
    const tl = T.tl;
    rise(T, T.qa(".pb-lead, .pb-lead2"), "body", { stagger: 0.25 });
    tl.from(T.q(".pb-story"), { opacity: 0, x: 40, duration: 0.8, ease: E.out }, "body+=0.2");
    tl.set(T.q(".pb-line i"), { scaleY: 0 }, 0);
    const m = (k) => T.q(`.pb-m[data-k="${k}"]`);
    tl.set([m(1), m(2), m(3)], { opacity: 0, x: 30 }, 0);
    tl.set(T.qa(".pb-ch"), { opacity: 0, y: 30 }, 0);
    tl.set(T.qa(".pb-x"), { scale: 0 }, 0);
    tl.set(T.q(".pb-channels .label"), { opacity: 0 }, 0);
    tl.set(T.q(".pb-post.p1"), { x: 270 }, 0);
    T.step();
    // 09:00
    tl.to(m(1), { opacity: 1, x: 0, duration: 0.6 }).to(T.q(".pb-line i"), { scaleY: 0.3, duration: 0.6 }, "<");
    tl.fromTo(m(1).querySelector(".pb-dot"), { rotation: -18 }, { rotation: 0, duration: 0.8, ease: "elastic.out(1.2, 0.4)" }, "<0.2");
    T.step();
    // 09:40
    tl.to(m(2), { opacity: 1, x: 0, duration: 0.6 }).to(T.q(".pb-line i"), { scaleY: 0.64, duration: 0.6 }, "<");
    tl.to(T.q(".pb-post.p1"), { x: 0, duration: 0.7, ease: E.out }, "<0.3");
    T.step();
    // 18:00: the post scrolls away
    tl.to(m(3), { opacity: 1, x: 0, duration: 0.6 }).to(T.q(".pb-line i"), { scaleY: 1, duration: 0.6 }, "<");
    tl.to(T.qa(".pb-post"), { y: -184, duration: 1.4, ease: "power1.inOut" }, "<0.1");
    tl.to(m(2), { opacity: 0.45, duration: 0.6 }, "<0.6");
    T.step();
    // the channels fail
    tl.to(T.q(".pb-channels .label"), { opacity: 1, duration: 0.4 });
    tl.to(T.qa(".pb-ch"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 }, "<");
    tl.to(T.qa(".pb-x"), { scale: 1, duration: 0.45, stagger: 0.15, ease: "back.out(3)" }, "-=0.2");
    tl.to(T.qa(".pb-ch"), { opacity: 0.75, duration: 0.4 }, ">-0.1");
  };

  // 4 · Solution: the two reports meet.
  M.solution = (el, T) => {
    const tl = T.tl;
    rise(T, T.q(".so-lead"), "body");
    tl.from(T.q(".so-lost"), { x: -260, opacity: 0, duration: 0.9, ease: E.out }, "body+=0.3");
    tl.from(T.q(".so-found"), { x: 260, opacity: 0, duration: 0.9, ease: E.out }, "<");
    tl.set(T.q(".so-ring-fg"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".so-match, .so-alert"), { opacity: 0 }, 0);
    tl.set(T.qa(".so-p"), { opacity: 0, y: 30 }, 0);
    tl.set(T.q(".so-ring-bg"), { opacity: 0.3 }, 0);
    T.step();
    tl.to(T.q(".so-lost"), { x: 46, duration: 0.5, ease: E.io }).to(T.q(".so-found"), { x: -46, duration: 0.5, ease: E.io }, "<");
    tl.to([T.q(".so-lost"), T.q(".so-found")], { x: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" });
    tl.to(T.q(".so-ring-bg"), { opacity: 1, duration: 0.3 }, "<");
    tl.to(T.q(".so-ring-fg"), { drawSVG: "100%", duration: 1.0, ease: E.io }, "<");
    tl.fromTo(T.q(".so-match"), { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.6, ease: E.back }, "<0.4");
    tl.fromTo(T.q(".so-alert"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6 }, "<0.3");
    T.step();
    tl.to(T.qa(".so-p"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 });
    tl.from(T.qa(".so-p .ic"), { scale: 0, duration: 0.5, stagger: 0.12, ease: "back.out(3)" }, "<0.15");
    T.loop(() => gsap.to(el.querySelector(".so-match .ic"), { rotation: 360, duration: 12, repeat: -1, ease: "none" }));
  };

  // 5 · How it works: a rail lights each step; the screen follows.
  M.how = (el, T) => {
    const tl = T.tl, steps = T.qa(".hw-step"), imgs = T.qa(".hw-img");
    tl.from(T.q(".hw-screen"), { opacity: 0, y: 40, duration: 0.8 }, "body");
    tl.set(steps, { opacity: 0.22 }, 0);
    tl.set(imgs, { opacity: 0 }, 0);
    tl.set(T.q(".hw-rail i"), { scaleY: 0 }, 0);
    tl.from(steps, { x: -20, duration: 0.6, stagger: 0.08 }, "body");
    fade(T, T.q(".hw-note"), "body+=0.4");
    T.step();
    steps.forEach((s, i) => {
      if (i) T.step();
      tl.to(s, { opacity: 1, duration: 0.5 });
      if (i) tl.to(steps[i - 1], { opacity: 0.55, duration: 0.5 }, "<");
      tl.fromTo(s.querySelector(".badge"), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: "back.out(3)" }, "<");
      tl.to(T.q(".hw-rail i"), { scaleY: (i + 1) / 4, duration: 0.6 }, "<");
      tl.fromTo(imgs[i], { opacity: 0, scale: 0.94, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.7, ease: E.out }, "<0.1");
      if (i) tl.to(imgs[i - 1], { opacity: 0, duration: 0.4 }, "<");
    });
    tl.to(steps, { opacity: 1, duration: 0.5 }, ">0.3");
  };

  // 6 · Architecture: the boxes are drawn, then a report travels through.
  M.architecture = (el, T) => {
    const tl = T.tl, nodes = T.qa(".ar-node");
    tl.from(nodes, { scale: 0.8, opacity: 0, duration: 0.55, stagger: 0.1, ease: E.back }, "body");
    K.draw(T, T.qa(".ar-w"), "body+=0.4", { stagger: 0.1, duration: 0.6 });
    tl.set(T.qa(".ar-e"), { opacity: 0, y: 30 }, 0);
    tl.set(T.qa(".ar-engine .label, .ar-free"), { opacity: 0 }, 0);
    T.step();
    tl.to(T.q(".ar-packet"), { opacity: 1, duration: 0.3 });
    tl.fromTo(nodes, { boxShadow: "0 0 0 0px rgba(190,144,45,0)" }, { boxShadow: "0 0 0 6px rgba(190,144,45,0.55)", duration: 0.3, stagger: 0.35, yoyo: true, repeat: 1 }, "<");
    T.step();
    tl.to(T.q(".ar-engine .label"), { opacity: 1, duration: 0.4 });
    tl.to(T.qa(".ar-e"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.14 }, "<");
    tl.from(T.qa(".ar-e .badge"), { scale: 0, duration: 0.5, stagger: 0.14, ease: "back.out(3)" }, "<0.1");
    tl.to(T.q(".ar-free"), { opacity: 1, duration: 0.5 }, ">-0.2");
    T.loop(() => gsap.to(el.querySelector(".ar-packet"), { duration: 5, repeat: -1, ease: "none", motionPath: { path: el.querySelector(".ar-packet-path"), align: el.querySelector(".ar-packet-path"), alignOrigin: [0.5, 0.5] } }));
  };

  // 7 · Innovation: three languages, one meaning.
  M.innovation = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".in-today"), { x: -60, opacity: 0, duration: 0.8 }, "body");
    tl.from(T.q(".in-sabtou"), { x: 60, opacity: 0, duration: 0.8 }, "body+=0.25");
    tl.set(T.qa(".in-word"), { opacity: 0, x: -60 }, 0);
    tl.set(T.qa(".in-ray, .in-out"), { drawSVG: "0%" }, 0);
    tl.set(T.qa(".in-core, .in-core-glow"), { scale: 0, transformOrigin: "50% 50%" }, 0);
    tl.set(T.q(".in-result"), { opacity: 0, x: -30 }, 0);
    tl.set(T.qa(".in-f"), { opacity: 0, y: 30 }, 0);
    T.step();
    tl.to(T.qa(".in-word"), { opacity: 1, x: 0, duration: 0.6, stagger: 0.18 });
    tl.to(T.qa(".in-ray"), { drawSVG: "100%", duration: 0.9, stagger: 0.12, ease: E.io }, "<0.3");
    tl.to(T.qa(".in-core, .in-core-glow"), { scale: 1, duration: 0.6, ease: "back.out(2.5)" }, ">-0.2");
    tl.to(T.q(".in-out"), { drawSVG: "100%", duration: 0.7 }, "<0.2");
    tl.to(T.q(".in-result"), { opacity: 1, x: 0, duration: 0.6 }, "<0.3");
    T.step();
    tl.to(T.qa(".in-f"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 });
    tl.from(T.qa(".in-f .chip-ic"), { scale: 0, rotation: -30, duration: 0.5, stagger: 0.12, ease: "back.out(2.5)" }, "<0.1");
    T.loop(() => gsap.to(el.querySelector(".in-core-glow"), { scale: 1.35, opacity: 0.4, transformOrigin: "50% 50%", duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 1 }));
  };

  // 8 · Reward: the auction is stopped; the reward stays locked until approval.
  M.reward = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".rw-left"), { opacity: 0, y: 40, duration: 0.8 }, "body");
    tl.from(T.q(".rw-risk"), { opacity: 0, x: 40, duration: 0.7 }, "body+=0.2");
    tl.from(T.qa(".rw-bid i"), { scaleX: 0, transformOrigin: "left", duration: 1.3, stagger: 0.35, ease: "power1.inOut" }, "body+=0.6");
    tl.set(T.q(".rw-stamp"), { opacity: 0, scale: 2.4 }, 0);
    tl.set(T.qa(".rw-rule"), { opacity: 0, y: 30 }, 0);
    tl.set(T.q(".rw-l1"), { opacity: 1 }, 0);
    tl.set(T.q(".rw-l2"), { opacity: 0 }, 0);
    T.step();
    tl.to(T.q(".rw-stamp"), { opacity: 1, scale: 1, duration: 0.35, ease: "power4.in" });
    tl.to(T.q(".rw-risk"), { x: 6, duration: 0.06, yoyo: true, repeat: 3 }, ">");
    tl.to(T.qa(".rw-bid"), { opacity: 0.35, duration: 0.4 }, "<");
    tl.to(T.qa(".rw-rule"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 }, "<0.2");
    T.step();
    const lock = T.q(".rw-lock");
    tl.to(T.q(".rw-l1"), { rotation: -14, duration: 0.08, yoyo: true, repeat: 3 });
    tl.to(T.q(".rw-l1"), { opacity: 0, y: -12, duration: 0.3 });
    tl.to(T.q(".rw-l2"), { opacity: 1, duration: 0.3 }, "<");
    tl.fromTo(T.q(".rw-l2"), { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(3)" }, "<");
    tl.to(lock, { boxShadow: "0 0 0 4px rgba(190,144,45,0.7)", duration: 0.4 }, "<");
  };

  // 9 · Hotels: a parcel travels the route, stop by stop.
  M.hotels = (el, T) => {
    const tl = T.tl, stops = T.qa(".ht-stop");
    tl.from(T.q(".ht-shotwrap"), { opacity: 0, y: 40, duration: 0.8 }, "body");
    tl.set(T.q(".ht-price"), { opacity: 0, x: 60 }, 0);
    tl.set(T.q(".ht-road-fg"), { drawSVG: "0%" }, 0);
    tl.set(stops, { opacity: 0.25 }, 0);
    fade(T, T.q(".ht-road"), "body+=0.3");
    T.step();
    const W = T.q(".ht-route").offsetWidth || 1712, centers = [0.125, 0.375, 0.625, 0.875].map((f) => f * W);
    const road0 = 110, road1 = 1600, frac = (x) => Math.max(0, Math.min(1, (x - road0) / (road1 - road0)));
    stops.forEach((s, i) => {
      if (i) T.step();
      if (!i) tl.to(T.q(".ht-parcel"), { opacity: 1, duration: 0.3 });
      tl.to(T.q(".ht-road-fg"), { drawSVG: `0% ${frac(centers[i]) * 100}%`, duration: 0.8, ease: E.io }, i ? ">" : "<");
      tl.to(T.q(".ht-parcel"), { x: centers[i] - road0, duration: 0.8, ease: E.io }, "<");
      tl.to(s, { opacity: 1, duration: 0.4 }, "<0.5");
      tl.fromTo(s.querySelector(".chip-ic"), { scale: 0.7 }, { scale: 1, duration: 0.5, ease: "back.out(3)" }, "<");
    });
    tl.to(T.q(".ht-price"), { opacity: 1, x: 0, duration: 0.7 }, "<0.2");
    const big = T.q(".ht-big"); let cur = 500;
    const o = { get v() { return cur; }, set v(x) { cur = x; big.firstChild.nodeValue = Math.round(x) + " "; } };
    tl.fromTo(o, { v: 0 }, { v: 500, duration: 1.0, ease: "power2.out", immediateRender: false }, "<");
    T.cleanup(() => { big.firstChild.nodeValue = "500 "; });
  };

  // 10 · Prototype: the screens, then the numbers.
  M.prototype = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".pt-main"), { opacity: 0, y: 40, rotationY: 10, transformPerspective: 1600, duration: 0.9 }, "body");
    rise(T, T.qa(".pt-item"), "body+=0.3", { stagger: 0.07, y: 20 });
    rise(T, T.qa(".pt-minis > div"), "body+=0.7", { stagger: 0.15 });
    tl.set(T.qa(".pt-kpis > div"), { opacity: 0, y: 40 }, 0);
    T.step();
    tl.to(T.qa(".pt-kpis > div"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 });
    K.count(T, T.q(".pt-kpis"), "<", 1.6);
  };

  // 11 · Results: bars grow; the hotel result follows.
  M.results = (el, T) => {
    const tl = T.tl;
    tl.from(T.q(".rs-chart"), { opacity: 0, y: 30, duration: 0.7 }, "body");
    tl.set(T.qa(".rs-bar"), { scaleY: 0, transformOrigin: "bottom" }, 0);
    tl.set(T.qa(".rs-bar b"), { opacity: 0 }, 0);
    tl.set(T.qa(".rs-hero, .rs-k"), { opacity: 0, y: 30 }, 0);
    T.step();
    tl.to(T.qa(".rs-bar.us"), { scaleY: 1, duration: 1.0, stagger: 0.15, ease: "power3.out" });
    tl.to(T.qa(".rs-bar.them"), { scaleY: 1, duration: 1.0, stagger: 0.15, ease: "power3.out" }, "<0.3");
    tl.to(T.qa(".rs-bar b"), { opacity: 1, duration: 0.3, stagger: 0.08 }, "<0.2");
    K.count(T, T.q(".rs-plot"), "<", 1.0);
    T.step();
    tl.to(T.q(".rs-hero"), { opacity: 1, y: 0, duration: 0.7 });
    K.count(T, T.q(".rs-hero"), "<", 1.2);
    tl.to(T.qa(".rs-k"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 }, "<0.3");
    tl.fromTo(T.q(".rs-hand"), { rotation: 0 }, { rotation: 216, duration: 0.6, ease: "none" }, "<0.3");
  };

  // 12 · Market: the number, the facts, then three areas light up on the map.
  M.market = (el, T) => {
    const tl = T.tl;
    rise(T, T.q(".mk-hero"), "body");
    K.count(T, T.q(".mk-hero"), "body", 1.6);
    tl.from(T.q(".dz-land"), { drawSVG: "0%", duration: 2.0, ease: E.io }, "body+=0.2");
    tl.from(T.q(".dz-land"), { fillOpacity: 0, duration: 1.0 }, "body+=1.4");
    tl.from(T.qa(".dz-town"), { scale: 0, transformOrigin: "50% 50%", duration: 0.4, stagger: 0.04 }, "body+=1.6");
    fade(T, T.q(".mk-left > .tiny"), "body+=0.6");
    const s1 = T.qa('.mk-s[data-k="1"]'), s2 = T.qa('.mk-s[data-k="2"]');
    tl.set([...s1, ...s2], { opacity: 0, x: -30 }, 0);
    tl.set(T.qa(".dz-pin"), { opacity: 0 }, 0);
    tl.set(T.q(".mk-legend"), { opacity: 0, y: 30 }, 0);
    T.step();
    tl.to(s1, { opacity: 1, x: 0, duration: 0.6, stagger: 0.25 });
    tl.from(T.qa(".mk-ring-fg"), { strokeDasharray: "0 201", duration: 1.2, stagger: 0.25, ease: E.io }, "<");
    T.step();
    tl.to(s2, { opacity: 1, x: 0, duration: 0.6 });
    tl.from(T.qa(".mk-langs span"), { scale: 0, duration: 0.5, stagger: 0.12, ease: "back.out(3)" }, "<0.2");
    T.step();
    T.qa(".dz-pin").forEach((p, i) => {
      tl.to(p, { opacity: 1, duration: 0.2 }, i ? ">-0.1" : ">");
      tl.from(p.querySelector(".dz-dot"), { y: -80, duration: 0.6, ease: "bounce.out" }, "<");
      tl.from(p.querySelector(".dz-label"), { opacity: 0, x: -10, duration: 0.4 }, "<0.4");
    });
    tl.to(T.q(".mk-legend"), { opacity: 1, y: 0, duration: 0.6 }, "<0.2");
    T.loop(() => el.querySelectorAll(".dz-ripple").forEach((r, i) => gsap.fromTo(r, { scale: 0.6, opacity: 0.9, transformOrigin: "50% 50%" }, { scale: 2.6, opacity: 0, duration: 2, repeat: -1, delay: i * 0.5, ease: "power1.out" })));
  };

  // 13 · Competition: rivals fill the map, Sabtou lands in the empty corner.
  M.competition = (el, T) => {
    const tl = T.tl;
    fade(T, T.qa(".cp-quad, .cp-axis-x, .cp-axis-y"), "body", { stagger: 0.05 });
    pop(T, T.qa(".cp-dot.rival"), "body+=0.4", { stagger: 0.12 });
    tl.from(T.qa(".cp-item"), { opacity: 0, x: 30, duration: 0.5, stagger: 0.1 }, "body+=0.3");
    tl.set(T.q(".cp-dot.sabtou"), { opacity: 0, scale: 0 }, 0);
    tl.set(T.q(".cp-band"), { opacity: 0, y: 20 }, 0);
    T.step();
    tl.to(T.qa(".cp-dot.rival"), { opacity: 0.45, duration: 0.5 });
    tl.fromTo(T.q(".cp-quad.q2"), { scale: 0.96 }, { scale: 1, duration: 0.6, ease: "back.out(2)" }, "<");
    tl.to(T.q(".cp-dot.sabtou"), { opacity: 1, scale: 1, duration: 0.7, ease: "back.out(2.2)" }, "<0.2");
    tl.to(T.q(".cp-band"), { opacity: 1, y: 0, duration: 0.5 }, "<0.3");
  };

  // 14 · Strategy: a road with five stops.
  M.strategy = (el, T) => {
    const tl = T.tl;
    K.wipe(T, T.q(".st-svg"), "body", { duration: 2.0, ease: "none" });
    T.qa(".st-stop").forEach((s, i) => {
      tl.from(s.querySelector(".st-pin"), { scale: 0, duration: 0.5, ease: "back.out(2.5)" }, `body+=${0.2 + i * 0.36}`);
      tl.from(s.querySelector("div"), { opacity: 0, y: 16, duration: 0.5 }, "<0.1");
    });
    tl.set(T.qa(".st-channels .label, .st-c"), { opacity: 0, y: 30 }, 0);
    T.step();
    tl.to(T.qa(".st-channels .label, .st-c"), { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 });
  };

  // 15 · SWOT: one quadrant per click.
  M.swot = (el, T) => {
    const tl = T.tl, qs = T.qa(".sw-q");
    tl.from(qs, { opacity: 0, scale: 0.96, duration: 0.6, stagger: 0.08 }, "body");
    tl.to(qs, { opacity: 0.14, duration: 0.4 }, ">");
    tl.set(T.q(".sw-resp"), { opacity: 0, y: 20 }, 0);
    T.step();
    qs.forEach((q, i) => {
      if (i) T.step();
      tl.to(q, { opacity: 1, duration: 0.45 });
      tl.from(q.querySelector(".sw-letter"), { rotation: -90, scale: 0.4, duration: 0.6, ease: "back.out(2)" }, "<");
      tl.from(q.querySelectorAll("li"), { opacity: 0, x: 18, duration: 0.4, stagger: 0.08 }, "<0.15");
    });
    tl.to(T.q(".sw-resp"), { opacity: 1, y: 0, duration: 0.5 }, ">0.1");
  };

  // 16 · Organization: what the software does, the team, the phases.
  M.organization = (el, T) => {
    const tl = T.tl;
    rise(T, T.q(".og-prod"), "body");
    tl.from(T.qa(".og-prod p"), { opacity: 0, x: 16, duration: 0.5, stagger: 0.15 }, "body+=0.3");
    tl.set(T.qa(".og-team, .og-partners"), { opacity: 0, y: 40 }, 0);
    tl.set(T.q(".og-line"), { scaleX: 0, transformOrigin: "left" }, 0);
    tl.set(T.qa(".og-ph"), { opacity: 0, y: 20 }, 0);
    T.step();
    tl.to(T.qa(".og-team, .og-partners"), { opacity: 1, y: 0, duration: 0.7, stagger: 0.2 });
    tl.from(T.qa(".og-av"), { scale: 0, duration: 0.5, stagger: 0.15, ease: "back.out(3)" }, "<0.3");
    T.step();
    tl.to(T.q(".og-line"), { scaleX: 1, duration: 1.2, ease: E.io });
    tl.to(T.qa(".og-ph"), { opacity: 1, y: 0, duration: 0.5, stagger: 0.35 }, "<");
  };

  // 17 · Revenue: free first, then the receipt prints, then the packs.
  M.revenue = (el, T) => {
    const tl = T.tl;
    fade(T, T.q(".rv-free .label"), "body");
    pop(T, T.qa(".rv-chip"), "body+=0.1", { stagger: 0.07 });
    tl.set(T.qa(".rv-main, .rv-second"), { opacity: 0, y: 40 }, 0);
    T.step();
    tl.to(T.q(".rv-main"), { opacity: 1, y: 0, duration: 0.6 });
    tl.from(T.qa(".rv-r"), { opacity: 0, y: -10, duration: 0.3, stagger: 0.18 }, "<0.25");
    tl.fromTo(T.q(".rv-r.total"), { scale: 0.92 }, { scale: 1, duration: 0.5, ease: "back.out(3)" }, ">-0.1");
    tl.from(T.q(".rv-be"), { opacity: 0, y: 16, duration: 0.5 }, ">");
    T.step();
    tl.to(T.q(".rv-second"), { opacity: 1, y: 0, duration: 0.6 });
    tl.from(T.qa(".rv-pack"), { opacity: 0, y: 30, rotationX: -40, transformPerspective: 800, duration: 0.6, stagger: 0.12 }, "<0.2");
    tl.from(T.q(".rv-pay"), { opacity: 0, duration: 0.5 }, ">-0.1");
  };

  // 18 · Costs: the three phases, the forecast, the financing.
  M.costs = (el, T) => {
    const tl = T.tl;
    fade(T, T.q(".cs-left > .label"), "body");
    rise(T, T.qa(".cs-ph"), "body+=0.1", { stagger: 0.15 });
    K.count(T, T.q(".cs-phases"), "body+=0.3", 1.4);
    tl.set(T.q(".cs-five"), { opacity: 0, y: 30 }, 0);
    tl.set(T.q(".cs-fin"), { opacity: 0, x: 50 }, 0);
    tl.set(T.qa(".cs-track i"), { scaleX: 0 }, 0);
    tl.set(T.qa(".cs-track b"), { opacity: 0 }, 0);
    T.step();
    tl.to(T.q(".cs-five"), { opacity: 1, y: 0, duration: 0.6 });
    K.count(T, T.q(".cs-five"), "<", 1.4);
    T.step();
    tl.to(T.q(".cs-fin"), { opacity: 1, x: 0, duration: 0.6 });
    tl.to(T.qa(".cs-track i"), { scaleX: 1, duration: 0.8, stagger: 0.2, ease: E.io }, "<0.3");
    tl.to(T.qa(".cs-track b"), { opacity: 1, duration: 0.4, stagger: 0.2 }, "<0.5");
    tl.from(T.qa(".cs-src > div"), { opacity: 0, y: 14, duration: 0.5, stagger: 0.15 }, ">-0.2");
  };

  // 19 · Break-even: the hotels needed appear one by one.
  M.breakeven = (el, T) => {
    const tl = T.tl;
    rise(T, T.q(".be-hotels"), "body");
    tl.set(T.qa(".be-h"), { opacity: 0.12 }, 0);
    tl.set(T.qa(".be-cap, .be-or, .be-tbl"), { opacity: 0 }, 0);
    tl.set(T.qa(".be-unlocks, .be-notes > div"), { opacity: 0, y: 30 }, 0);
    T.step();
    tl.to(T.qa(".n36 .be-h"), { opacity: 1, duration: 0.2, stagger: 0.025 });
    tl.from(T.qa(".n36 .be-h"), { scale: 0.5, duration: 0.3, stagger: 0.025, ease: "back.out(3)", immediateRender: false }, "<");
    tl.to(T.q(".be-row .be-cap"), { opacity: 1, duration: 0.4 }, ">-0.2");
    tl.to(T.q(".be-or"), { opacity: 1, duration: 0.3 });
    tl.to(T.qa(".n6 .be-h"), { opacity: 1, duration: 0.3, stagger: 0.08 });
    tl.from(T.qa(".n6 .be-h"), { scale: 0.5, duration: 0.4, stagger: 0.08, ease: "back.out(3)", immediateRender: false }, "<");
    tl.to(T.qa(".be-row .be-cap")[1], { opacity: 1, duration: 0.4 }, ">-0.2");
    tl.to(T.q(".be-tbl"), { opacity: 1, duration: 0.5 });
    T.step();
    tl.to(T.q(".be-unlocks"), { opacity: 1, y: 0, duration: 0.6 });
    tl.to(T.qa(".be-notes > div"), { opacity: 1, y: 0, duration: 0.5, stagger: 0.2 }, "<0.4");
  };

  // 20 · Canvas: nine blocks, one per click.
  M.canvas = (el, T) => {
    const tl = T.tl, blocks = T.qa(".bmc-b").sort((a, b) => a.dataset.k - b.dataset.k);
    tl.set(T.qa(".bmc-b ul"), { opacity: 0 }, 0);
    tl.from(blocks, { opacity: 0, scale: 0.95, duration: 0.5, stagger: 0.04 }, "body");
    tl.to(blocks, { opacity: 0.16, duration: 0.4 }, ">");
    T.step();
    blocks.forEach((b, i) => {
      if (i) T.step();
      tl.to(b, { opacity: 1, duration: 0.4 });
      tl.fromTo(b, { scale: 0.97 }, { scale: 1, duration: 0.5, ease: "back.out(2)" }, "<");
      tl.to(b.querySelector("ul"), { opacity: 1, duration: 0.4 }, "<0.1");
      tl.from(b.querySelectorAll("li"), { x: 12, duration: 0.4, stagger: 0.06 }, "<");
    });
  };

  // 21 · Roadmap: a runner moves along the timeline.
  M.roadmap = (el, T) => {
    const tl = T.tl, st = T.qa(".rm-st");
    fade(T, T.q(".rm-track"), "body");
    tl.set(T.q(".rm-line i"), { scaleX: 0 }, 0);
    tl.from(st, { opacity: 0, y: 30, duration: 0.6, stagger: 0.08 }, "body");
    tl.to(st.slice(1), { opacity: 0.2, duration: 0.4 }, ">");
    tl.set(T.qa(".rm-need .label, .rm-n"), { opacity: 0, y: 20 }, 0);
    T.step();
    const L = (T.q(".rm-line").offsetWidth || 1652), colW = ((T.q(".rm-stages").offsetWidth || 1712) + 24) / 4;
    [1, 2, 3].forEach((k, i) => {
      if (i) T.step();
      tl.to(T.q(".rm-runner"), { x: k * colW, duration: 0.9, ease: E.io });
      tl.to(T.q(".rm-line i"), { scaleX: Math.min(1, (k * colW) / L), duration: 0.9, ease: E.io }, "<");
      tl.to(st[k], { opacity: 1, duration: 0.5 }, "<0.5");
      tl.from(st[k].querySelectorAll("li"), { x: 14, opacity: 0, duration: 0.4, stagger: 0.08 }, "<");
    });
    T.step();
    tl.to(T.q(".rm-line i"), { scaleX: 1, duration: 0.6 });
    tl.to(T.qa(".rm-need .label, .rm-n"), { opacity: 1, y: 0, duration: 0.5, stagger: 0.15 }, "<");
  };

  // 22 · Conclusion: the three points, then the mark is drawn again.
  M.conclusion = (el, T) => {
    const tl = T.tl;
    rise(T, T.qa(".cc-c"), "body", { stagger: 0.2 });
    pop(T, T.qa(".cc-c .chip-ic"), "body+=0.3", { stagger: 0.2 });
    tl.set(T.q(".cc-end"), { opacity: 0 }, 0);
    T.step();
    tl.to(T.q(".cc-end"), { opacity: 1, duration: 0.2 });
    tl.from(T.q(".cc-logo .lg-box"), { scale: 0, transformOrigin: "50% 50%", duration: 0.6, ease: "back.out(1.6)" }, "<");
    tl.fromTo(T.q(".cc-logo .lg-s"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.9, ease: E.io }, "<0.3");
    tl.from(T.q(".cc-logo .lg-dot"), { scale: 0, transformOrigin: "50% 50%", duration: 0.4, ease: "back.out(3)" }, ">-0.1");
    tl.from(K.words(T, T.q(".cc-thanks")), { y: 30, opacity: 0, duration: 0.6, stagger: 0.06 }, "<-0.6");
    tl.from(T.q(".cc-q"), { opacity: 0, y: 16, duration: 0.6 }, ">-0.2");
  };

  window.MOTION = M;

  // Slide change: a soft cross-fade with a little depth.
  window.STAGE = {
    transition(from, to, dir, o) {
      const tl = gsap.timeline({ onComplete: () => { from.classList.remove("current"); gsap.set([from, to], { clearProps: "opacity,transform,zIndex" }); } });
      if (o.reduced) { tl.set(from, { opacity: 0 }); return tl; }
      gsap.set(to, { zIndex: 2 });
      tl.fromTo(to, { opacity: 0, y: 24 * dir, scale: 1.01 }, { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "power2.out" }, 0);
      tl.to(from, { opacity: 0, scale: 0.99, duration: 0.45, ease: "power2.in" }, 0);
      return tl;
    },
  };
})();
