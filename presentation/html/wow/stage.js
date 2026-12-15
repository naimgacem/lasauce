/* Sabtou defense · WOW version: the living background.
 * A particle network drifts behind every slide; it can warp during a slide change
 * and gather into a word (the cover and the conclusion).
 */
window.FIELD = (function () {
  const W = 1920, H = 1080;
  let cv, ctx, dots = [], swarm = [], warp = 0, warpTarget = 0, running = true, form = null, t0 = performance.now();
  const rnd = (a, b) => a + Math.random() * (b - a);

  function init(stage) {
    cv = document.createElement("canvas");
    cv.className = "field";
    cv.width = W; cv.height = H;
    stage.prepend(cv);
    ctx = cv.getContext("2d");
    for (let i = 0; i < 120; i++) dots.push({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-0.25, 0.25), vy: rnd(-0.2, 0.2), r: rnd(1, 2.4), hue: Math.random() < 0.18 ? "gold" : "mint" });
    for (let i = 0; i < 900; i++) swarm.push({ x: rnd(0, W), y: rnd(0, H), tx: 0, ty: 0, a: 0, r: rnd(1.2, 2.6), d: rnd(0, 1) });
    requestAnimationFrame(frame);
  }

  // Sample the pixels of a word drawn off-screen (no image involved, so the canvas stays readable).
  function sampleText(text, cx, cy, size, weight = 800) {
    const off = document.createElement("canvas"), w = Math.ceil(size * text.length * 0.7), h = Math.ceil(size * 1.3);
    off.width = w; off.height = h;
    const c = off.getContext("2d");
    c.fillStyle = "#fff";
    c.font = `${weight} ${size}px "Segoe UI Variable Display", "Segoe UI", sans-serif`;
    c.textBaseline = "middle"; c.textAlign = "center";
    c.fillText(text, w / 2, h / 2);
    const data = c.getImageData(0, 0, w, h).data, pts = [];
    const step = Math.max(3, Math.round(size / 26));
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) if (data[(y * w + x) * 4 + 3] > 128) pts.push([cx - w / 2 + x, cy - h / 2 + y]);
    return pts;
  }

  // Gather the swarm into a word centred at (cx, cy); release() lets it go.
  function gather(text, cx, cy, size) {
    const pts = sampleText(text, cx, cy, size);
    swarm.forEach((p, i) => {
      const q = pts[i % pts.length];
      p.tx = q[0] + rnd(-1, 1); p.ty = q[1] + rnd(-1, 1);
      p.on = i < pts.length * 1.0;
    });
    form = { since: performance.now(), fade: 1 };
  }
  function release() { if (form) form.leaving = performance.now(); }
  function dissolve() { form = null; }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) return;
    const dt = Math.min(50, now - t0) / 16.7; t0 = now;
    warp += (warpTarget - warp) * 0.08;
    ctx.clearRect(0, 0, W, H);

    // the network
    const sp = 1 + warp * 26;
    for (const d of dots) {
      d.x += d.vx * sp * dt; d.y += d.vy * sp * dt;
      if (d.x < -20) d.x = W + 20; if (d.x > W + 20) d.x = -20;
      if (d.y < -20) d.y = H + 20; if (d.y > H + 20) d.y = -20;
    }
    ctx.lineWidth = 1;
    for (let i = 0; i < dots.length; i++) {
      const a = dots[i];
      for (let j = i + 1; j < dots.length; j++) {
        const b = dots[j], dx = a.x - b.x, dy = a.y - b.y, dd = dx * dx + dy * dy;
        if (dd < 150 * 150) {
          ctx.strokeStyle = `rgba(127, 211, 168, ${0.12 * (1 - Math.sqrt(dd) / 150)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (const d of dots) {
      ctx.fillStyle = d.hue === "gold" ? "rgba(225, 180, 80, 0.75)" : "rgba(160, 235, 195, 0.6)";
      if (warp > 0.05) { // streaks while the camera moves
        ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = d.r;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.vx * warp * 60, d.y - d.vy * warp * 60); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    }

    // the swarm (only while a word is formed or dissolving)
    if (form) {
      const age = (now - form.since) / 1000, leaving = form.leaving ? (now - form.leaving) / 1000 : 0;
      if (leaving > 1.6) { form = null; return; }
      for (const p of swarm) {
        if (!p.on) continue;
        if (form.leaving) { p.x += (p.x - 960) * 0.02 * dt + rnd(-2, 2); p.y += (p.y - 540) * 0.02 * dt + rnd(-2, 2); p.a = Math.max(0, 1 - leaving / 1.4); }
        else { const k = Math.min(1, 0.03 + age * 0.03); p.x += (p.tx - p.x) * k * dt; p.y += (p.ty - p.y) * k * dt; p.a = Math.min(1, age * 1.2 - p.d * 0.4); }
        if (p.a <= 0) continue;
        ctx.fillStyle = `rgba(190, 245, 215, ${p.a * 0.9})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function scatter() { swarm.forEach((p) => { p.x = rnd(0, W); p.y = rnd(0, H); p.a = 0; }); }

  return {
    init, gather, release, dissolve, scatter,
    warp(on) { warpTarget = on ? 1 : 0; },
    pause(p) { running = !p; if (p && ctx) ctx.clearRect(0, 0, W, H); },
  };
})();
