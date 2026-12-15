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
    // Draw an SVG stroke from nothing.
    draw(T, targets, at, vars = {}) { T.tl.fromTo(targets, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.2, ease: "power2.inOut", ...vars }, at); },
    // Reveal from the left with a clip (works on dashed strokes too).
    wipe(T, targets, at, vars = {}) { T.tl.fromTo(targets, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "power2.inOut", ...vars }, at); },
  };
})();
