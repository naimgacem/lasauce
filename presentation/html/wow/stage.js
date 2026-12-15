/* Sabtou defense · WOW version: the living background.
 * A particle network drifts behind every slide, streaks during a slide change,
 * and can gather into a word (the cover and the conclusion).
 * Drawing is batched (a handful of paths per frame) to stay at 60 fps on a laptop.
 */
window.FIELD = (function () {
  const W = 1920, H = 1080, LINK = 150, LINK2 = LINK * LINK;
  let cv, ctx, dots = [], swarm = [], warp = 0, warpTarget = 0, running = true, form = null, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const BINS = 4; // alpha buckets for the links and the swarm

  function init(stage) {
    cv = document.createElement("canvas");
    cv.className = "field";
    cv.width = W; cv.height = H;
    stage.prepend(cv);
    ctx = cv.getContext("2d", { alpha: true });
    for (let i = 0; i < 95; i++) dots.push({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-0.22, 0.22), vy: rnd(-0.18, 0.18), r: rnd(1.1, 2.4), gold: Math.random() < 0.16 });
    for (let i = 0; i < 1100; i++) swarm.push({ x: 0, y: 0, tx: 0, ty: 0, a: 0, s: rnd(2, 3.4), d: rnd(0, 1), on: false });
    document.addEventListener("visibilitychange", () => { running = !document.hidden; });
    requestAnimationFrame(frame);
  }

  // Sample the pixels of a word drawn off-screen.
  function sampleText(text, cx, cy, size) {
    const off = document.createElement("canvas"), w = Math.ceil(size * text.length * 0.72), h = Math.ceil(size * 1.4);
    off.width = w; off.height = h;
    const c = off.getContext("2d");
    c.fillStyle = "#fff";
    c.font = `700 ${size}px "Segoe UI Variable Display", "Segoe UI", sans-serif`;
    c.textBaseline = "middle"; c.textAlign = "center";
    c.fillText(text, w / 2, h / 2);
    const data = c.getImageData(0, 0, w, h).data, pts = [];
    const step = Math.max(3, Math.round(size / 24));
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 128) pts.push([cx - w / 2 + x, cy - h / 2 + y]);
    return pts;
  }

  // Gather the swarm into a word centred at (cx, cy); release() scatters it.
  function gather(text, cx, cy, size) {
    const pts = sampleText(text, cx, cy, size);
    swarm.forEach((p, i) => {
      const q = pts[i % pts.length];
      p.on = i < Math.min(swarm.length, pts.length * 1.15);
      p.tx = q[0] + rnd(-0.8, 0.8); p.ty = q[1] + rnd(-0.8, 0.8);
      const a = rnd(0, Math.PI * 2), d = rnd(500, 1100); // start from far around the word
      p.x = cx + Math.cos(a) * d; p.y = cy + Math.sin(a) * d * 0.6; p.a = 0;
      p.vx = 0; p.vy = 0;
    });
    form = { since: performance.now(), leaving: 0 };
  }
  function release() { if (form && !form.leaving) { form.leaving = performance.now(); swarm.forEach((p) => { const a = rnd(0, Math.PI * 2), v = rnd(2, 9); p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 1; }); } }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    const dt = Math.min(3, (now - (last || now)) / 16.67); last = now;
    warp += (warpTarget - warp) * Math.min(1, 0.12 * dt);
    ctx.clearRect(0, 0, W, H);

    // move
    const sp = (1 + warp * 30) * dt;
    for (const d of dots) {
      d.x += d.vx * sp; d.y += d.vy * sp;
      if (d.x < -30) d.x += W + 60; else if (d.x > W + 30) d.x -= W + 60;
      if (d.y < -30) d.y += H + 60; else if (d.y > H + 30) d.y -= H + 60;
    }

    // links, batched in alpha buckets
    if (warp < 0.5) {
      const paths = Array.from({ length: BINS }, () => new Path2D());
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j], dx = a.x - b.x, dy = a.y - b.y, dd = dx * dx + dy * dy;
          if (dd < LINK2) { const k = Math.min(BINS - 1, Math.floor((dd / LINK2) * BINS)); paths[k].moveTo(a.x, a.y); paths[k].lineTo(b.x, b.y); }
        }
      }
      ctx.lineWidth = 1;
      const fade = 1 - warp * 2;
      for (let k = 0; k < BINS; k++) { ctx.strokeStyle = `rgba(127, 211, 168, ${(0.16 * (1 - k / BINS)) * fade})`; ctx.stroke(paths[k]); }
    }

    // dots (and streaks while the camera moves)
    for (const gold of [false, true]) {
      const color = gold ? "rgba(232, 188, 92, 0.85)" : "rgba(168, 240, 200, 0.7)";
      if (warp > 0.04) {
        const st = new Path2D();
        for (const d of dots) if (d.gold === gold) { st.moveTo(d.x, d.y); st.lineTo(d.x - d.vx * warp * 90, d.y - d.vy * warp * 90); }
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.stroke(st);
      }
      const p = new Path2D();
      for (const d of dots) if (d.gold === gold) { p.moveTo(d.x + d.r, d.y); p.arc(d.x, d.y, d.r, 0, Math.PI * 2); }
      ctx.fillStyle = color; ctx.fill(p);
    }

    // the swarm (squares, batched by alpha)
    if (form) {
      const age = (now - form.since) / 1000, leaving = form.leaving ? (now - form.leaving) / 1000 : 0;
      if (leaving > 1.8) { form = null; return; }
      const paths = Array.from({ length: BINS }, () => new Path2D());
      for (const p of swarm) {
        if (!p.on) continue;
        if (form.leaving) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.04 * dt; p.a = Math.max(0, 1 - leaving / 1.5); }
        else {
          const t = Math.max(0, age - p.d * 0.5), k = Math.min(1, 0.025 + t * 0.05) * dt;
          p.x += (p.tx - p.x) * Math.min(1, k); p.y += (p.ty - p.y) * Math.min(1, k);
          p.a = Math.min(1, t * 1.6);
        }
        if (p.a <= 0.02) continue;
        const b = Math.min(BINS - 1, Math.floor(p.a * BINS));
        paths[b].rect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      for (let k = 0; k < BINS; k++) { ctx.fillStyle = `rgba(200, 250, 222, ${(k + 1) / BINS})`; ctx.fill(paths[k]); }
    }
  }

  return {
    init, gather, release,
    warp(on) { warpTarget = on ? 1 : 0; },
    pause(p) { running = !p; if (p && ctx) ctx.clearRect(0, 0, W, H); },
  };
})();
