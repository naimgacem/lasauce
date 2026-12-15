/* Sabtou defense: small animation helpers shared by both versions. */
window.KIT = (function () {
  const fmt = (v, dec) => v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return {
    // Count every [data-count] inside `root` (or root itself) from 0. Uses modifiers so seeking updates the text too.
    count(T, root, at, dur = 1.4) {
      const els = root.matches && root.matches("[data-count]") ? [root] : Array.from(root.querySelectorAll("[data-count]"));
      els.forEach((el) => {
        const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
        // A setter: GSAP writes o.v on every render, seeks included, so the text always follows.
        let cur = end;
        const o = { get v() { return cur; }, set v(x) { cur = x; el.textContent = fmt(+x, dec); } };
        T.tl.fromTo(o, { v: 0 }, { v: end, duration: dur, ease: "power2.out", immediateRender: true }, at);
        T.cleanup(() => { el.textContent = fmt(end, dec); });
      });
    },
    // Split an element's text into word spans (reverted on leave).
    words(T, el) {
      if (!el || !window.SplitText) return [];
      const sp = new SplitText(el, { type: "words", wordsClass: "w" });
      T.cleanup(() => sp.revert());
      return sp.words;
    },
    chars(T, el) {
      if (!el || !window.SplitText) return [];
      const sp = new SplitText(el, { type: "chars", charsClass: "c" });
      T.cleanup(() => sp.revert());
      return sp.chars;
    },
    // Architecture slide: one report travels the system, hop by hop, in a loop.
    // Returns a paused, repeating timeline (create it inside T.loop so it is reverted on leave).
    flow(el, o = {}) {
      const q = (s) => el.querySelector(s), qa = (s) => Array.from(el.querySelectorAll(s));
      const pk = q(".ar-packet"), wires = qa(".ar-route").length ? qa(".ar-route") : qa(".ar-w"), glows = qa(".ar-glow"), nodes = qa(".ar-node"), status = qa(".ar-status span");
      const [browser, https, web, api, queue, db, worker] = nodes; // markup order
      const gold = o.gold || "#be902d", green = o.green || "#2f9a68";
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.9, paused: true, defaults: { ease: "power1.inOut" } });
      const setStatus = (k) => status.forEach((s, i) => s.classList.toggle("on", i === k));
      const hop = (i, to, rev = false, dur = 0.7) => {
        const path = wires[i], g = glows[i];
        tl.to(pk, { duration: dur, motionPath: { path, align: path, alignOrigin: [0.5, 0.5], start: rev ? 1 : 0, end: rev ? 0 : 1 } });
        tl.fromTo(g, { opacity: 1, drawSVG: rev ? "100% 100%" : "0% 0%" }, { drawSVG: "0% 100%", duration: dur }, "<");
        tl.to(g, { opacity: 0, duration: 0.5 }, ">");
        tl.fromTo(to, { scale: 1 }, { scale: 1.06, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, "<-0.05");
      };
      tl.set(pk, { opacity: 1, backgroundColor: gold, scale: 1 }, 0);
      tl.set(q(".pk-doc"), { opacity: 1 }, 0).set([q(".pk-ai"), q(".pk-bell")], { opacity: 0 }, 0);
      tl.call(setStatus, [0], 0);
      tl.fromTo(pk, { scale: 0 }, { scale: 1, duration: 0.3, ease: "back.out(3)" }, 0);
      hop(0, https); hop(1, web); hop(2, api);
      tl.call(setStatus, [1]);
      hop(3, queue);
      tl.call(setStatus, [2]);
      hop(4, worker);
      tl.to(worker, { scale: 1.05, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut" });
      tl.to(worker.querySelector(".ic"), { rotation: 360, duration: 1.0, ease: "power2.inOut" }, "<");
      tl.to(q(".pk-doc"), { opacity: 0, duration: 0.3 }, "<0.3").to(q(".pk-ai"), { opacity: 1, duration: 0.3 }, "<");
      tl.call(setStatus, [3]);
      hop(5, db);
      tl.call(setStatus, [4]);
      hop(6, api);
      tl.to(pk, { backgroundColor: green, duration: 0.3 }, "<").to(q(".pk-ai"), { opacity: 0, duration: 0.3 }, "<").to(q(".pk-bell"), { opacity: 1, duration: 0.3 }, "<");
      hop(2, web, true, 0.55); hop(1, https, true, 0.55); hop(0, browser, true, 0.55);
      tl.to(q(".pk-bell"), { rotation: 18, duration: 0.08, yoyo: true, repeat: 5 });
      tl.to(pk, { scale: 0, opacity: 0, duration: 0.35, ease: "back.in(2)" }, ">0.2");
      tl.call(setStatus, [-1]);
      return { tl, reset() { setStatus(-1); } };
    },
    // Draw an SVG stroke from nothing.
    draw(T, targets, at, vars = {}) { T.tl.fromTo(targets, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.2, ease: "power2.inOut", ...vars }, at); },
    // Reveal from the left with a clip (works on dashed strokes too).
    wipe(T, targets, at, vars = {}) { T.tl.fromTo(targets, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "power2.inOut", ...vars }, at); },
  };
})();
