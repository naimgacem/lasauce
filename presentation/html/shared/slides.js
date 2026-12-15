/* Sabtou defense: slide content, shared by both versions.
 * Each slide's markup is its final state; motion.js animates towards it.
 * Numbers: the submitted thesis (December 2026) and the PowerPoint defense deck.
 * steps = number of clicks after the slide's entry. speaker: A = Abdelmounaim, H = Houcine.
 */
(function () {
  const I = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${window.ICONS[n] || ""}</svg>`;
  const A = (f) => `../shared/assets/${f}`;
  const shot = (f, cls = "", style = "") => `<div class="shot ${cls}" style="${style}"><img src="${A("shot-" + f + ".png")}" alt=""></div>`;
  const M = window.DZ_MAP;

  // The Sabtou mark as SVG, so it can be drawn: rounded square, an "S" stroke, the dot.
  const logo = (cls = "") => `<svg class="logo-svg ${cls}" viewBox="0 0 120 120">
    <rect class="lg-box" x="4" y="4" width="112" height="112" rx="30" />
    <path class="lg-s" d="M80 36 C 72 28, 46 26, 41 40 C 36 54, 56 57, 64 60 C 74 63, 84 70, 78 82 C 72 94, 46 94, 38 84" />
    <circle class="lg-dot" cx="88" cy="30" r="8" /></svg>`;

  // Algeria, with pins for the given cities.
  const map = (pins, cls = "") => {
    const [x0, y0, x1, y1] = M.box;
    return `<svg class="dz-map ${cls}" viewBox="${x0 - 20} ${y0 - 20} ${x1 - x0 + 40} ${y1 - y0 + 40}">
      <path class="dz-land" d="${M.d}" />
      ${Object.entries(M.cities).map(([n, [x, y]]) => `<circle class="dz-town" data-city="${n}" cx="${x}" cy="${y}" r="5" />`).join("")}
      ${pins.map(([n, label, side]) => { const [x, y] = M.cities[n]; return `<g class="dz-pin" data-city="${n}" transform="translate(${x} ${y})">
        <circle class="dz-ripple" r="22" /><circle class="dz-dot" r="16" />
        <text class="dz-label" x="${side === "l" ? -28 : 28}" y="13" text-anchor="${side === "l" ? "end" : "start"}">${label}</text></g>`; }).join("")}
    </svg>`;
  };

  const S = [];

  // ── 1 · Cover ──────────────────────────────────────────────────────────────
  S.push({
    id: "cover", dark: true, nofoot: true, cls: "notitle", steps: 0,
    html: `
    <div class="cv-uni"><img src="${A("logo-uamob.png")}" alt=""><div><b>Akli Mohand Oulhadj University of Bouira</b><span>Faculty of Exact Sciences · Department of Computer Science</span></div></div>
    <div class="cv-left">
      <div class="cv-meta"><i></i><i></i>Master's thesis defense · Specialty IA · 2025/2026</div>
      <h1 class="cv-title"><span>Sabtou:</span> <span>An AI-Powered</span><br><span>Lost-and-Found</span> <span>Platform</span></h1>
      <div class="cv-sub">Entrepreneurial final-year project · Ministerial Order No. 1275</div>
      <div class="cv-people">
        <div><span class="label">Presented by</span><b>GACEM Abdelmounaim</b><b>AITRAHMANE Houcine</b></div>
        <div><span class="label">Supervised by</span><b>DJOUABRI Abderazzak</b><span class="label" style="margin-top:22px">President of the jury</span><b>GHARBI AHCENE Houcine</b></div>
      </div>
    </div>
    <div class="cv-right">
      <div class="cv-halo"></div>
      ${logo("cv-logo")}
      <div class="cv-word">sabtou</div>
      <div class="cv-tag"><span>Get back what you lost.</span><span class="accent">Return what you found.</span></div>
      <div class="cv-langs">AI-powered lost &amp; found for Algeria · العربية · Français · English</div>
    </div>`,
  });

  // ── 2 · Outline ────────────────────────────────────────────────────────────
  const parts = [
    ["lightbulb", "Problem and solution", "Why lost objects stay lost, and what Sabtou does"],
    ["workflow", "System design", "How it works, the architecture, what is new, the reward"],
    ["monitor-smartphone", "Prototype and results", "What we built, and what we measured"],
    ["trending-up", "Market and SWOT", "Market, competition, strategy, SWOT"],
    ["coins", "Business model", "Team, revenue, costs, financing, break-even, canvas"],
    ["rocket", "Roadmap", "From the first hotels to a national service"],
  ];
  S.push({
    id: "outline", eyebrow: "Outline", title: "Our defense in six parts", steps: 0,
    html: `<svg class="ol-thread" viewBox="0 0 1712 640" preserveAspectRatio="none"><path d="M 140 150 H 1570 C 1660 150, 1660 470, 1570 470 H 140" /></svg>
    <div class="ol-grid">${parts.map(([ic, t, d], i) => `
      <div class="card ol-card"><div class="ol-top"><span class="badge">${i + 1}</span><span class="label">Part ${i + 1}</span>${I(ic, "ol-ic")}</div>
      <h3>${t}</h3><p>${d}</p></div>`).join("")}</div>`,
  });

  // ── 3 · The problem ────────────────────────────────────────────────────────
  S.push({
    id: "problem", part: 1, dark: true, eyebrow: "01 — The problem", title: "Lost reports and found reports never meet", steps: 4,
    html: `
    <div class="pb-wrap">
      <div class="pb-left">
        <p class="lead pb-lead">Every day, people in Algeria lose wallets, phones, keys and papers, and other people find them.</p>
        <p class="lead pb-lead2">The owner searches in one place. The finder posts in another. <b class="accent">Nobody compares the two reports</b>, so the object stays lost, even in the same city.</p>
      </div>
      <div class="pb-story card">
        <div class="label accent">One day in Bouira · an example</div>
        <div class="pb-line"><i></i></div>
        <div class="pb-m" data-k="1"><div class="pb-time num">09:00</div><div class="pb-dot lost">${I("wallet")}</div><div class="pb-txt"><b>Amina loses her wallet</b> in the city centre: her ID card and bank card are inside.</div></div>
        <div class="pb-m" data-k="2"><div class="pb-time num">09:40</div><div class="pb-dot found">${I("camera")}</div><div class="pb-txt"><b>Karim finds it</b> and posts a photo in a Facebook group.</div>
          <div class="pb-feed"><div class="pb-post p3"></div><div class="pb-post p2"></div><div class="pb-post p1">${I("image")}<span>Found: a black wallet, near the market</span></div></div></div>
        <div class="pb-m" data-k="3"><div class="pb-time num">18:00</div><div class="pb-dot muted">${I("hourglass")}</div><div class="pb-txt"><b>The post has scrolled away.</b> Amina is still asking at the lost-property desk.</div></div>
      </div>
    </div>
    <div class="pb-channels">
      <div class="label">Why today's channels fail</div>
      <div class="grid3">
        ${[["landmark", "Lost-property desks", "One private register each, visited in person"], ["messages-square", "Social-media groups", "Posts scroll away in hours, with no search"], ["users", "Word of mouth", "Rarely reaches beyond a neighbourhood"]].map(([ic, t, d]) => `
        <div class="pb-ch"><span class="chip-ic">${I(ic)}</span><div><b>${t}</b><span>${d}</span></div><span class="pb-x">${I("x")}</span></div>`).join("")}
      </div>
    </div>`,
  });

  // ── 4 · The solution ───────────────────────────────────────────────────────
  S.push({
    id: "solution", part: 1, eyebrow: "02 — The solution", title: "Sabtou compares the reports for you, automatically", steps: 2,
    html: `
    <p class="lead so-lead">Sabtou is a website where anyone reports a lost or a found object in two minutes, from a phone. Its AI reads every report, the words and the photos, in Arabic, French or English, and compares it with every report on the other side.</p>
    <div class="so-stage">
      <div class="card so-rep so-lost"><span class="pill lost-pill">${I("search")} Lost</span><h3>Black leather wallet</h3><p>Amina · Bouira, city centre · 09:00</p><div class="so-photo">${I("wallet")}</div></div>
      <div class="so-mid">
        <svg class="so-ring" viewBox="0 0 200 200"><circle class="so-ring-bg" cx="100" cy="100" r="86"/><circle class="so-ring-fg" cx="100" cy="100" r="86"/></svg>
        <div class="so-match">${I("sparkles")}<b>A likely match</b><span>same object, same city, same day, a similar photo</span></div>
      </div>
      <div class="card so-rep so-found"><span class="pill found-pill">${I("hand-coins")} Found</span><h3>Dark wallet with cards</h3><p>Karim · Bouira, near the market · 09:40</p><div class="so-photo">${I("camera")}</div></div>
    </div>
    <div class="so-alert band">${I("bell-ring")}<span><b>Both people are alerted</b>, with the reasons. Contact details stay private until the finder approves the claim.</span></div>
    <div class="so-promises grid3">
      <div class="so-p">${I("lock-open")}<b>Free</b><span>to report, search and claim</span></div>
      <div class="so-p">${I("smartphone")}<b>Any phone</b><span>nothing to install</span></div>
      <div class="so-p">${I("shield-check")}<b>Private</b><span>until a claim is approved</span></div>
    </div>`,
  });

  // ── 5 · How it works ───────────────────────────────────────────────────────
  const how = [
    ["file-text", "Report", "The owner describes the object, the place and the date, and adds photos.", "report-form"],
    ["scan-search", "Match", "The AI compares it with every found report and suggests the best ones, with a confidence and the reasons.", "item-matches"],
    ["key-round", "Claim", "The owner claims the object by answering the finder's question.", "claim"],
    ["handshake", "Handover", "The finder checks the answer and approves. Only then are contacts shared, for a handover in public.", "reward-claims"],
  ];
  S.push({
    id: "how", part: 2, eyebrow: "03 — How it works", title: "From a report to a returned object, in four steps", steps: 4,
    html: `
    <div class="hw-wrap">
      <div class="hw-steps">
        <div class="hw-rail"><i></i></div>
        ${how.map(([ic, t, d], i) => `<div class="hw-step" data-k="${i + 1}"><span class="badge">${i + 1}</span><div><h3>${I(ic)} ${t}</h3><p>${d}</p></div></div>`).join("")}
        <div class="tiny hw-note">It works the same way when the finder reports first.</div>
      </div>
      <div class="hw-screen shot browser">
        ${how.map(([, , , f], i) => `<img class="hw-img" data-k="${i + 1}" src="${A("shot-" + f + ".png")}" alt="">`).join("")}
      </div>
    </div>`,
  });

  // ── 6 · Architecture ───────────────────────────────────────────────────────
  // One coordinate system (1712 × 400 px) for the boxes, the wires and the moving report.
  const node = (cls, x, y, w, h, t, d, ic) => `<div class="ar-node ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${I(ic)}<b>${t}</b><span>${d}</span></div>`;
  const wires = [
    "M 210 200 H 280", "M 490 200 H 560", "M 770 200 H 840",
    "M 1130 170 H 1160 Q 1175 170 1175 155 V 95 Q 1175 80 1190 80 H 1210",
    "M 1440 80 H 1460 Q 1475 80 1475 95 V 165 Q 1475 180 1490 180 H 1510",
    "M 1510 220 H 1490 Q 1475 220 1475 235 V 305 Q 1475 320 1460 320 H 1440",
    "M 1210 320 H 1190 Q 1175 320 1175 305 V 245 Q 1175 230 1160 230 H 1130",
  ];
  // The report's routes run from box centre to box centre (the visible wires stop at the edges).
  const routes = [
    "M 105 200 H 385", "M 385 200 H 665", "M 665 200 H 985",
    "M 985 200 Q 1060 200 1130 170 H 1160 Q 1175 170 1175 155 V 95 Q 1175 80 1190 80 H 1325",
    "M 1325 80 H 1460 Q 1475 80 1475 95 V 165 Q 1475 180 1490 180 H 1590 Q 1611 180 1611 200",
    "M 1611 200 Q 1611 220 1590 220 H 1490 Q 1475 220 1475 235 V 305 Q 1475 320 1460 320 H 1325",
    "M 1325 320 H 1190 Q 1175 320 1175 305 V 245 Q 1175 230 1160 230 H 1130 Q 1060 200 985 200",
  ];
  const flowSteps = ["A report leaves the phone", "Saved; a job is queued", "The AI reads the text and photos", "Meaning stored, then compared", "A match: both people alerted"];
  S.push({
    id: "architecture", part: 2, eyebrow: "04 — Architecture", title: "A web platform, with the AI working in the background", steps: 2,
    html: `
    <div class="ar-diagram">
      <svg class="ar-wires" viewBox="0 0 1712 400">
        ${wires.map((d, i) => `<path class="ar-w" data-w="${i}" d="${d}" />`).join("")}
        ${wires.map((d, i) => `<path class="ar-glow" data-w="${i}" d="${d}" />`).join("")}
        ${routes.map((d, i) => `<path class="ar-route" data-w="${i}" d="${d}" />`).join("")}
        <path class="ar-packet-path" d="${wires.join(" ").replace(/ M /g, " L ")}" />
      </svg>
      ${node("", 0, 140, 210, 120, "Browser", "phone or computer", "smartphone")}
      ${node("", 280, 140, 210, 120, "HTTPS front", "Caddy", "shield-check")}
      ${node("", 560, 140, 210, 120, "Web interface", "Next.js · three languages", "languages")}
      ${node("ar-core", 840, 115, 290, 170, "Application server", "FastAPI · accounts, reports, claims, credits, admin", "server")}
      ${node("", 1210, 20, 230, 120, "Job queue", "Redis", "layers")}
      ${node("", 1210, 260, 230, 120, "Database", "PostgreSQL + pgvector", "database")}
      ${node("ar-ai", 1510, 125, 202, 150, "AI worker", "text model + CLIP image model, on the processor", "brain")}
      <div class="ar-flow"><div class="ar-packet"><span class="pk pk-doc">${I("file-text")}</span><span class="pk pk-ai">${I("sparkles")}</span><span class="pk pk-bell">${I("bell-ring")}</span></div></div>
      <div class="ar-status">${flowSteps.map((t, i) => `<span data-f="${i}"><i>${i + 1}</i>${t}</span>`).join("")}</div>
    </div>
    <div class="ar-engine">
      <div class="label">The matching engine, for every new report</div>
      <div class="grid4">
        ${[["Read", "Turns the text and each photo into numbers that capture their meaning"], ["Find candidates", "Open reports of the other kind, from the last six months"], ["Score each pair", "Text, photos and details give a score from 0 to 100 %"], ["Decide", "Shown from 55 %; both people alerted from 70 %"]].map(([t, d], i) => `<div class="card ar-e"><span class="badge">${i + 1}</span><h3>${t}</h3><p>${d}</p></div>`).join("")}
      </div>
      <div class="band ar-free">${I("sparkles")}<span>Two free, pre-trained models, no graphics card: <b>no fee per request to any AI provider</b></span></div>
    </div>`,
  });

  // ── 7 · Innovation ─────────────────────────────────────────────────────────
  S.push({
    id: "innovation", part: 2, eyebrow: "05 — Innovation and added value", title: "The innovation: the system searches, not the citizen", steps: 2,
    html: `
    <div class="in-top grid2">
      <div class="card in-today"><span class="label">Today</span><p>The person who lost something does the searching: <b>desk by desk, post by post</b>, with keywords, in whatever language each report was written.</p></div>
      <div class="card in-sabtou"><span class="label accent">With Sabtou</span><p>The system does the searching: <b>all the reports, all the time</b>, by meaning and by photo, across Arabic, French and English, and it alerts both sides.</p></div>
    </div>
    <div class="in-conv">
      <svg class="in-svg" viewBox="0 0 1712 230">
        <path class="in-ray" d="M 470 40 C 700 40, 760 115, 856 115" /><path class="in-ray" d="M 470 115 H 856" /><path class="in-ray" d="M 470 190 C 700 190, 760 115, 856 115" />
        <circle class="in-core-glow" cx="856" cy="115" r="46" /><circle class="in-core" cx="856" cy="115" r="18" />
        <path class="in-out" d="M 880 115 H 1180" />
      </svg>
      <div class="in-word w1" dir="rtl" lang="ar">محفظة جلدية سوداء</div>
      <div class="in-word w2" lang="fr">portefeuille en cuir noir</div>
      <div class="in-word w3">black leather wallet</div>
      <div class="in-result"><b>One meaning, one place</b><span>the three reports land together, so they can be matched</span></div>
    </div>
    <div class="in-feats grid4">
      ${[["brain", "Meaning, not keywords", "“black wallet with cards” finds “dark billfold with papers”"], ["languages", "Three languages", "An Arabic report meets a French one"], ["camera", "Photos as evidence", "A clear photo with two words still finds its match"], ["eye-off", "Explained and private", "Every suggestion shows its reasons; contact only after a verified claim"]].map(([ic, t, d]) => `<div class="card in-f"><span class="chip-ic">${I(ic)}</span><h3>${t}</h3><p>${d}</p></div>`).join("")}
    </div>`,
  });

  // ── 8 · The finder's reward ────────────────────────────────────────────────
  S.push({
    id: "reward", part: 2, eyebrow: "06 — The finder's reward", title: "A reward thanks the finder, and no one can outbid the owner", steps: 2,
    html: `
    <div class="rw-wrap">
      <div class="rw-left"><div class="shot rw-shot"><img src="${A("shot-reward-claims.png")}" alt=""></div><div class="caption">One phone, two claims: the evidence decides, not the money</div></div>
      <div class="rw-right">
        <div class="card rw-risk"><span class="label lost">The risk</span>
          <p>If each owner chose the amount, two claims would become an auction:</p>
          <div class="rw-bids">
            <div class="rw-bid"><span>The real owner</span><i style="--w:0.80"></i><b class="num">1,000 DZD</b></div>
            <div class="rw-bid imp"><span>An impostor</span><i style="--w:0.82"></i><b class="num">1,020 DZD</b></div>
          </div>
          <div class="rw-stamp">No auction</div>
        </div>
        <div class="rw-rules grid2">
          <div class="rw-rule">${I("scale")}<div><b>One amount per category</b><span>Phones 1,000 DZD · laptops and pets 2,000 · wallets, keys, papers 500</span></div></div>
          <div class="rw-rule rw-lock">${I("lock", "rw-l1")}${I("lock-open", "rw-l2")}<div><b>Hidden until the finder approves</b><span>The finder sees evidence instead: who reported first, the match score</span></div></div>
          <div class="rw-rule">${I("x")}<div><b>No money talk</b><span>“Je vous donne 5000 DA” is refused, in three languages</span></div></div>
          <div class="rw-rule">${I("hand-coins")}<div><b>Proof first, then the reward</b><span>Paid in hand after the handover · no commission for us</span></div></div>
        </div>
      </div>
    </div>`,
  });

  // ── 9 · Sabtou Hotels ──────────────────────────────────────────────────────
  const stops = [
    ["qr-code", "The guest scans the QR poster", "One form: the stay, the booking ID number, the item · no account"],
    ["scan-search", "The AI searches that hotel only", "Description and photo, plus the stay dates and the room"],
    ["badge-check", "Staff check the booking and ID", "Then the item is reserved; the guest follows it on a private link"],
    ["route", "Back at reception, or by courier", "Free with a 6-digit code, or delivered: courier price + 500 DZD"],
  ];
  S.push({
    id: "hotels", part: 2, eyebrow: "07 — Sabtou Hotels", title: "Sabtou Hotels: a private register for each hotel", steps: 4,
    html: `
    <div class="ht-top">
      <div class="ht-shotwrap"><div class="shot ht-shot"><img src="${A("shot-hotel-candidates.png")}" alt=""></div><div class="caption">The staff inbox: the AI ranks the hotel's own items: 99 %, found during the stay, same room</div></div>
      <div class="card ht-price">
        <span class="label gold">The hotel's business line</span>
        <div class="ht-big num">500 <small>DZD</small></div>
        <p>per courier return, <b>paid in advance</b> by EDAHABIA or CIB card</p>
        <div class="ht-split"><div><b class="num">150</b><span>to the hotel</span></div><div><b class="num">0</b><span>paid by the hotel</span></div></div>
      </div>
    </div>
    <div class="ht-route">
      <svg class="ht-road" viewBox="0 0 1712 60" preserveAspectRatio="none"><path class="ht-road-bg" d="M 110 30 H 1600" /><path class="ht-road-fg" d="M 110 30 H 1600" /></svg>
      <div class="ht-parcel">${I("building-2")}</div>
      <div class="grid4 ht-stops">${stops.map(([ic, t, d], i) => `<div class="ht-stop" data-k="${i + 1}"><span class="chip-ic">${I(ic)}</span><b>${t}</b><span>${d}</span></div>`).join("")}</div>
    </div>`,
  });

  // ── 10 · Prototype ─────────────────────────────────────────────────────────
  S.push({
    id: "prototype", part: 3, eyebrow: "08 — Prototype", title: "The prototype runs the whole cycle, in three languages", steps: 1,
    html: `
    <div class="pt-wrap">
      <div class="pt-main"><div class="shot browser pt-ar"><img src="${A("shot-arabic.png")}" alt=""></div><div class="caption">The interface in Arabic, written right to left</div></div>
      <div class="pt-side">
        <div class="label">What works today</div>
        <div class="pt-list">
          ${[["file-text", "Reports with photos"], ["scan-search", "AI matching and alerts"], ["handshake", "Claims, handover, reward"], ["wallet", "Credit packs and payment"], ["shield-check", "Moderation and audit log"], ["building-2", "Sabtou Hotels"]].map(([ic, t]) => `<div class="pt-item">${I(ic)}<span>${t}</span></div>`).join("")}
        </div>
        <div class="pt-minis"><div><div class="shot pt-mini"><img src="${A("shot-locked.png")}" alt=""></div><div class="caption">A locked suggestion: the confidence is shown first</div></div>
        <div><div class="shot pt-mini"><img src="${A("shot-admin-full.png")}" alt=""></div><div class="caption">Administration console</div></div></div>
      </div>
    </div>
    <div class="pt-kpis">
      <div><b class="num" data-count="285">285</b><span>automated tests</span></div>
      <div><b class="num" data-count="113">113</b><span>API routes</span></div>
      <div><b class="num">≈ <span data-count="43000">43,000</span></b><span>lines of code</span></div>
      <div><b class="num" data-count="0">0</b><span>licence fees: open source</span></div>
    </div>`,
  });

  // ── 11 · Results ───────────────────────────────────────────────────────────
  S.push({
    id: "results", part: 3, eyebrow: "09 — Results", title: "Measured on the prototype: accurate, multilingual, fast", steps: 2,
    html: `
    <div class="rs-wrap">
      <div class="card rs-chart">
        <h3>Cross-language searches: the right object found first</h3>
        <div class="rs-plot">
          <div class="rs-group"><div class="rs-bars"><div class="rs-bar us" style="--h:${72 / 80}"><b class="num" data-count="72">72</b></div><div class="rs-bar them" style="--h:${23 / 80}"><b class="num" data-count="23">23</b></div></div><span>All 72 searches</span></div>
          <div class="rs-group"><div class="rs-bars"><div class="rs-bar us" style="--h:${48 / 80}"><b class="num" data-count="48">48</b></div><div class="rs-bar them" style="--h:${4 / 80}"><b class="num" data-count="4">4</b></div></div><span>48 searches involving Arabic</span></div>
        </div>
        <div class="rs-legend"><span><i class="us"></i>Our multilingual model</span><span><i class="them"></i>An English-only model</span></div>
        <div class="tiny">12 objects, each described in three languages (thesis Table 5.5)</div>
      </div>
      <div class="rs-kpis">
        <div class="card rs-hero"><div class="rs-big num"><span data-count="22">22</span> <small>of 24</small></div><p>hotel requests: the right item ranked first, on a test register of 30 items, with no false alert</p></div>
        <div class="grid3 rs-small">
          <div class="card rs-k"><svg class="rs-watch" viewBox="0 0 64 64"><circle cx="32" cy="34" r="24"/><path class="rs-hand" d="M32 34 V 16"/><path d="M26 6 H 38"/></svg><b class="num">≈ 0.6 s</b><span>to process a report</span></div>
          <div class="card rs-k">${I("zap", "rs-ic")}<b class="num">&lt; 40 ms</b><span>for the server to answer</span></div>
          <div class="card rs-k">${I("cpu", "rs-ic")}<b class="num">1.2 GB</b><span>of memory, no graphics card</span></div>
        </div>
      </div>
    </div>`,
  });

  // ── 12 · Market ────────────────────────────────────────────────────────────
  S.push({
    id: "market", part: 4, eyebrow: "10 — Market analysis", title: "A large, connected, multilingual market", steps: 3,
    html: `
    <div class="mk-wrap">
      <div class="mk-left">
        <div class="mk-hero"><b class="num"><span data-count="36.2" data-dec="1">36.2</span> million</b><span>internet users in Algeria · January 2025</span></div>
        <div class="mk-stats">
          <div class="mk-s" data-k="1"><svg class="mk-ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="32"/><circle class="mk-ring-fg" cx="40" cy="40" r="32" style="--p:0.8871"/></svg><div><b class="num">88.71 %</b><span>of internet subscriptions are mobile</span><em>→ a website, nothing to install</em></div></div>
          <div class="mk-s" data-k="1"><svg class="mk-ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="32"/><circle class="mk-ring-fg" cx="40" cy="40" r="32" style="--p:0.75"/></svg><div><b class="num">≈ 3 in 4</b><span>Algerians live in cities</span><em>→ people close together: more matches</em></div></div>
          <div class="mk-s" data-k="2"><div class="mk-langs"><span lang="ar">ع</span><span>FR</span><span>EN</span></div><div><b class="num">AR · FR · EN</b><span>often mixed in one sentence</span><em>→ one pool for all three languages</em></div></div>
        </div>
        <div class="tiny">Sources: DataReportal (January 2025); ARPCE (Q2 2025); World Bank (2025): thesis Chapter 3</div>
      </div>
      <div class="mk-right">
        ${map([["algiers", "Algiers", "l"], ["bouira", "Bouira", "r"], ["adrar", "Adrar", "r"]], "mk-map")}
        <div class="mk-legend card"><b>Open everywhere</b><span>The platform works across Algeria, from any phone.</span><b class="accent">Promotion starts in three areas</b><span>Bouira, Algiers and Adrar, with hotels as the first business customers.</span></div>
      </div>
    </div>`,
  });

  // ── 13 · Competition ───────────────────────────────────────────────────────
  S.push({
    id: "competition", part: 4, eyebrow: "11 — Competition", title: "Today's options leave the search to people", steps: 1,
    html: `
    <div class="cp-wrap">
      <div class="cp-map">
        <div class="cp-axis-x"><span>Needs a device or setup</span><span>Any object, no preparation</span></div>
        <div class="cp-axis-y"><span>People search and compare</span><span>The system matches automatically</span></div>
        <div class="cp-quad q1"></div><div class="cp-quad q2"></div><div class="cp-quad q3"></div><div class="cp-quad q4"></div>
        <div class="cp-dot rival" style="left:66%;top:66%">Social-media groups</div>
        <div class="cp-dot rival" style="left:80%;top:80%">Classified ads</div>
        <div class="cp-dot rival" style="left:58%;top:86%">Lost-property desks</div>
        <div class="cp-dot rival" style="left:22%;top:24%">Bluetooth trackers</div>
        <div class="cp-dot rival" style="left:30%;top:40%">“Find My device”</div>
        <div class="cp-dot sabtou" style="left:76%;top:22%"><img src="${A("logo.png")}" alt="">Sabtou</div>
      </div>
      <div class="cp-list">
        ${[["Social-media groups", "Posts scroll away; no index; the finder's contact is exposed"], ["Lost-property desks", "One private register each, in person; possible partners, not rivals"], ["Classified ads (Ouedkniss)", "Built for someone who already knows what to search for"], ["Trackers, “Find My”", "Must be bought and attached before the loss"], ["Doing nothing", "The most common choice, and it recovers nothing"]].map(([t, d]) => `<div class="cp-item"><b>${t}</b><span>${d}</span></div>`).join("")}
        <div class="band cp-band">${I("target")}<span><b>Sabtou alone:</b> the system searches, for any object, with no preparation</span></div>
      </div>
    </div>`,
  });

  // ── 14 · Strategy ──────────────────────────────────────────────────────────
  const moves = [
    ["building-2", "Approach hotels directly", "One by one; each brings posters, QR codes and guests"],
    ["megaphone", "Grow public reports", "Invite residents and visitors to report what they lose and find"],
    ["map-pin", "Start in three areas", "Bouira, Algiers and Adrar first, then other cities"],
    ["search", "Be there at the moment of search", "Visible when people search after a loss, in three languages"],
    ["award", "Lead with recoveries", "Every returned object is the best advertisement"],
  ];
  S.push({
    id: "strategy", part: 4, eyebrow: "12 — Marketing strategy", title: "Hotels first, public reports everywhere", steps: 1,
    html: `
    <div class="st-road">
      <svg class="st-svg" viewBox="0 0 1712 180"><path class="st-path" d="M 0 38 L 160 38 C 300 38, 380 108, 504 108 S 720 38, 846 38 S 1062 108, 1188 108 S 1404 38, 1530 38 L 1712 38" /></svg>
      <div class="st-stops">${moves.map(([ic, t, d], i) => `<div class="st-stop" data-k="${i}"><span class="st-pin">${I(ic)}</span><div><b>${i + 1} · ${t}</b><span>${d}</span></div></div>`).join("")}</div>
    </div>
    <div class="st-channels">
      <div class="label">Two launch channels</div>
      <div class="grid4">
        ${[["globe", "Public platform", "Open nationwide, free to report and search"], ["building-2", "Sabtou Hotels", "A private register for each partner hotel"], ["qr-code", "How people find us", "QR posters in hotels, search, social media, referrals"], ["school", "Later, after the pilot", "Universities and transport operators"]].map(([ic, t, d]) => `<div class="card st-c"><span class="chip-ic">${I(ic)}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}
      </div>
    </div>`,
  });

  // ── 15 · SWOT ──────────────────────────────────────────────────────────────
  const swot = [
    ["S", "Strengths", "Internal", "sw-s", ["Matches across Arabic, French and English, and by photo", "Measured: 72 of 72 language tests; 22 of 24 hotel requests", "Private contact; a reward no one can outbid", "Two paid lines: hotel courier returns, then unlocks"]],
    ["W", "Weaknesses", "Internal", "sw-w", ["A new service: the number of reports has to grow", "A small founding team of two", "Payment and courier contracts still to sign", "Card payment, where many people prefer cash"]],
    ["O", "Opportunities", "External", "sw-o", ["A large, mobile, multilingual internet audience", "Hotels whose guests live far away", "Other businesses next: airports, stations, malls", "An empty position: automatic matching for any object"]],
    ["T", "Threats", "External", "sw-t", ["Social-media groups could add matching", "Fraud or spam could hurt trust", "Users may search the listings instead of paying", "A delayed parcel could hurt trust"]],
  ];
  S.push({
    id: "swot", part: 4, eyebrow: "13 — SWOT analysis", title: "SWOT: the technology works; next, we grow the reports", steps: 4,
    html: `
    <div class="sw-grid">${swot.map(([l, t, k, c, items], i) => `
      <div class="card sw-q ${c}" data-k="${i + 1}"><div class="sw-head"><span class="sw-letter">${l}</span><h3>${t}</h3><span class="label">${k}</span></div>
      <ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>
    <div class="band sw-resp">${I("target")}<span><b>Our response:</b> sign hotels first, promote in three areas, keep reporting free, and measure every result.</span></div>`,
  });

  // ── 16 · Organization ──────────────────────────────────────────────────────
  S.push({
    id: "organization", part: 5, eyebrow: "14 — Production and organization", title: "Software produces the service; a small team runs it", steps: 2,
    html: `
    <div class="og-top">
      <div class="card og-prod"><span class="chip-ic">${I("cpu")}</span><h3>How the service is produced</h3>
        <p><b>The platform does the repetitive work:</b> it reads each report, compares, ranks and notifies, in about 0.6 s.</p>
        <p><b>People take the decisions:</b> owners judge, reporters approve claims, the team moderates.</p>
        <p><b>No stock, no premises:</b> objects never pass through us.</p></div>
      <div class="card og-team"><span class="chip-ic">${I("users-round")}</span><h3>The team</h3>
        <div class="og-person"><span class="og-av">GA</span><div><b>GACEM Abdelmounaim</b><span>Technology and operations: the platform, its AI, hosting, security, payments</span></div></div>
        <div class="og-person"><span class="og-av">AH</span><div><b>AITRAHMANE Houcine</b><span>Product and community: interface, languages, moderation, hotel partners</span></div></div>
        <div class="tiny">Supervisor: DJOUABRI Abderazzak</div></div>
      <div class="card og-partners"><span class="chip-ic">${I("handshake")}</span><h3>Key partners</h3>
        <p><b>Hotels and a courier:</b> registers and guest returns</p><p><b>Hostarts, ICOSNET, Chargily:</b> servers in Algeria, payments in dinars</p><p><b>Institutions:</b> later, after validation</p></div>
    </div>
    <div class="og-phases">
      <div class="og-line"></div>
      ${[["Phase 0 · demonstration", "The two founders, unpaid"], ["Phase 1 · public pilot", "The founders, unpaid; a first salary once sales allow"], ["Phase 2 · company", "Two developers, a support employee per 100 hotels, an accountant"]].map(([t, d], i) => `<div class="og-ph" data-k="${i}"><span class="badge">${i}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}
    </div>`,
  });

  // ── 17 · Revenue ───────────────────────────────────────────────────────────
  S.push({
    id: "revenue", part: 5, eyebrow: "15 — Revenue model", title: "Hotels bring the main revenue; unlocks come second", steps: 2,
    html: `
    <div class="rv-free"><span class="label">Always free</span>
      ${[["file-text", "Reporting, searching, claiming"], ["hand-coins", "Finders never pay"], ["building-2", "Hotels never pay"], ["store", "Collection at the hotel desk"], ["gauge", "Seeing a match's confidence"], ["circle-check", "A confirmed match is never locked"]].map(([ic, t]) => `<span class="rv-chip">${I(ic)}${t}</span>`).join("")}
    </div>
    <div class="rv-lines">
      <div class="card rv-main"><span class="label gold">1 · Main line</span><h3>Sabtou Hotels: a courier return</h3><p class="tiny">Example: home delivery from Oran to Algiers, paid online in advance</p>
        <div class="rv-receipt">
          <div class="rv-r"><span>Courier, passed on at cost</span><b class="num">600</b></div>
          <div class="rv-r strong"><span>Sabtou service fee</span><b class="num">500</b></div>
          <div class="rv-r sub"><span>of which to the hotel</span><b class="num">− 150</b></div>
          <div class="rv-r sub"><span>payment fee (1.5 %)</span><b class="num">− 16.5</b></div>
          <div class="rv-r total"><span>Left to Sabtou per return</span><b class="num">≈ 333 DZD</b></div>
        </div>
        <div class="band gold rv-be">${I("building-2")}<span><b>36 hotels</b> at 2 returns a month, or <b>6</b> at 10, cover the whole pilot</span></div>
      </div>
      <div class="card rv-second"><span class="label accent">2 · Second line</span><h3>Unlocking a match</h3>
        <div class="rv-packs">
          <div class="rv-pack"><span>Single unlock</span><b class="num">200 <small>DZD</small></b></div>
          <div class="rv-pack mid"><span>Pack of 3</span><b class="num">500 <small>DZD</small></b></div>
          <div class="rv-pack"><span>Pack of 10</span><b class="num">1,200 <small>DZD</small></b></div>
        </div>
        <div class="rv-pay">${I("wallet")}<span>Paid by EDAHABIA or CIB card, through Chargily</span></div>
      </div>
    </div>`,
  });

  // ── 18 · Costs and financing ───────────────────────────────────────────────
  const fin = [["Company formation (SARL)", 283610], ["Share capital", 100000], ["Equipment: 2 laptops, 2 phones", 306000], ["Six months of running costs", 1554444]];
  const finTotal = fin.reduce((a, [, v]) => a + v, 0);
  S.push({
    id: "costs", part: 5, eyebrow: "16 — Costs and financing", title: "The pilot costs about 18,300 DZD a month", steps: 2,
    html: `
    <div class="cs-wrap">
      <div class="cs-left">
        <div class="label">Running costs</div>
        <div class="cs-phases">
          <div class="card cs-ph"><span class="label">Phase 0 · demonstration</span><b class="num"><span data-count="0">0</span> <small>DZD a month</small></b><p>The development laptop and free tools</p></div>
          <div class="card cs-ph on"><span class="label accent">Phase 1 · public pilot</span><b class="num"><span data-count="18271">18,271</span> <small>DZD a month</small></b><p>219,254 a year · servers in Algeria, basic marketing · founders unpaid</p></div>
          <div class="card cs-ph"><span class="label">Phase 2 · company</span><b class="num"><span data-count="259074">259,074</span> <small>DZD a month</small></b><p>Two developers, a support employee, an accountant, regional servers</p></div>
        </div>
        <div class="card cs-five"><span class="label">Five-year forecast (thesis Table 6.6)</span>
          <div class="cs-five-row"><div><b class="num found">+ <span data-count="13.96" data-dec="2">13.96</span> M DZD</b><span>Optimistic: cash built by year 5</span></div>
          <div><b class="num">≈ <span data-count="574000">574,000</span> DZD</b><span>Pessimistic: the most the founders carry; positive in year 5</span></div></div></div>
      </div>
      <div class="card cs-fin">
        <h3>Financing the company phase: <span class="accent">≈ 2.24 M DZD</span></h3>
        <div class="cs-stack">${fin.map(([t, v], i) => `<div class="cs-seg s${i}" style="--f:${(v / 1554444) * 0.72}"><span>${t}</span><div class="cs-track"><i></i><b class="num">${v.toLocaleString("en-US")}</b></div></div>`).join("")}</div>
        <div class="cs-src"><div>${I("wallet")}<span><b>Pilot:</b> the founders' own savings, about 18,300 DZD a month</span></div>
        <div>${I("landmark")}<span><b>Company:</b> ANADE's schemes (up to 10 million DZD) and public startup financing, opened in priority by the Startup Label</span></div></div>
      </div>
    </div>`,
  });

  // ── 19 · Break-even ────────────────────────────────────────────────────────
  S.push({
    id: "breakeven", part: 5, eyebrow: "17 — Break-even", title: "Break-even: 6 to 36 partner hotels cover the pilot", steps: 2,
    html: `
    <div class="be-wrap">
      <div class="card be-hotels"><span class="label gold">1 · Hotels: each courier return leaves ≈ 333 DZD</span>
        <div class="be-pict">
          <div class="be-row"><div class="be-icons n36">${Array.from({ length: 36 }, () => I("building-2", "be-h")).join("")}</div><div class="be-cap"><b class="num">36 hotels</b><span>at 2 returns a month</span></div></div>
          <div class="be-or">or</div>
          <div class="be-row"><div class="be-icons n6">${Array.from({ length: 6 }, () => I("building-2", "be-h")).join("")}</div><div class="be-cap"><b class="num">6 hotels</b><span>at 10 returns a month</span></div></div>
        </div>
        <table class="tbl compact be-tbl"><tr><th>Partner hotels needed · returns per hotel each month</th><th class="n">2</th><th class="n">5</th><th class="n">10</th></tr>
          <tr><td>Pilot · 18,271 DZD a month</td><td class="n strong">36</td><td class="n">13</td><td class="n strong">6</td></tr>
          <tr><td>Company · 259,074 DZD a month</td><td class="n">from 3</td><td class="n">383</td><td class="n">133</td></tr></table>
      </div>
      <div class="be-right">
        <div class="card be-unlocks"><span class="label accent">2 · Unlocks alone: reports a month to break even</span>
          <table class="tbl compact"><tr><th>Cost level</th><th class="n">Pessimistic</th><th class="n">Optimistic</th></tr>
            <tr><td>Pilot</td><td class="n">6,020</td><td class="n strong">706</td></tr>
            <tr><td>Company, regional</td><td class="n">102,308</td><td class="n strong">11,990</td></tr>
            <tr><td>Company, national</td><td class="n">127,621</td><td class="n strong">14,956</td></tr></table></div>
        <div class="be-notes">
          <div>${I("building-2")}<span>Hotels carry the model; unlocks add revenue as reports grow</span></div>
          <div>${I("trending-up")}<span>The lever is the number of returns per hotel, measured from the first hotels</span></div>
        </div>
      </div>
    </div>`,
  });

  // ── 20 · Business Model Canvas ─────────────────────────────────────────────
  const bmc = {
    kp: ["handshake", "Key partners", ["Partner hotels and a courier", "Chargily Pay", "Hostarts, ICOSNET: servers in Algeria", "Later: institutions"]],
    ka: ["workflow", "Key activities", ["Run the platform and its AI", "Moderate reports and claims", "Sign hotels, bring users"]],
    kr: ["database", "Key resources", ["The matching engine", "The pool of reports", "Credit ledger and payments"]],
    vp: ["sparkles", "Value propositions", ["Owners: the platform compares for them, in three languages", "Finders: free, private, a fixed reward", "Hotels: a free register searched by AI, + 150 DZD a parcel"]],
    cr: ["bell-ring", "Relationships", ["Self-service", "Match alerts", "Claims judged on evidence"]],
    ch: ["qr-code", "Channels", ["Mobile web", "QR codes in partner hotels", "Search, social media, referrals"]],
    cs: ["users", "Customer segments", ["Paying: hotel guests choosing delivery; owners who unlock", "Free: finders and hotels", "First: Bouira, Algiers, Adrar"]],
    co: ["receipt", "Cost structure", ["Pilot ≈ 18,300 DZD a month: servers 12,938 · IFU and CASNOS 2,833 · marketing 2,500", "No AI provider fees · company ≈ 259,100 DZD a month"]],
    rv: ["coins", "Revenue streams", ["Main: courier at cost + 500 DZD per return, 150 to the hotel · ≈ 333 DZD left", "Second: unlocks, 200 · 500 · 1,200 DZD"]],
  };
  const order = ["cs", "vp", "ch", "cr", "rv", "kr", "ka", "kp", "co"];
  S.push({
    id: "canvas", part: 5, eyebrow: "18 — Business Model Canvas", title: "The whole model on one page", steps: 9,
    html: `<div class="bmc">${Object.entries(bmc).map(([k, [ic, t, items]]) => `
      <div class="bmc-b b-${k}" data-k="${order.indexOf(k) + 1}"><div class="bmc-h">${I(ic)}<b>${t}</b></div><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>`,
  });

  // ── 21 · Roadmap ───────────────────────────────────────────────────────────
  const road = [
    ["2025/2026 · Now", "Prototype built and measured", ["The whole cycle works, in three languages", "Thesis defense", "Demonstration: 0 DZD"]],
    ["Year 1 · Launch", "Public launch and first hotels", ["Months 1–2: setup; first hotels in Bouira, Algiers, Adrar", "Month 3: hotels start their registers", "Months 4–6: public launch across Algeria", "Months 7–12: courier returns; decide on the company"]],
    ["After the launch · Company", "The company phase", ["A two-partner SARL: developers, hotel support", "The Startup Label", "More cities, more hotels", "Then airports, stations, shopping centres"]],
    ["2 to 5 years · Scale", "A trusted national service", ["Hotels in every large wilaya", "Universities and transport, by agreement", "Financially sustainable", "Measured by objects returned"]],
  ];
  S.push({
    id: "roadmap", part: 6, eyebrow: "19 — Roadmap", title: "From launch to a trusted national service", steps: 4,
    html: `
    <div class="rm-track"><div class="rm-line"><i></i></div><div class="rm-runner">${I("rocket")}</div></div>
    <div class="rm-stages grid4">${road.map(([w, t, items], i) => `
      <div class="card rm-st" data-k="${i}"><span class="rm-dot"></span><span class="label ${i === 0 ? "accent" : ""}">${w}</span><h3>${t}</h3><ul>${items.map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>
    <div class="rm-need"><span class="label">What we need</span>
      ${["First partner hotels, and public users who report", "A registered activity and live payments", "About 2.24 million DZD for the company phase"].map((t, i) => `<div class="rm-n"><span class="badge">${i + 1}</span><span>${t}</span></div>`).join("")}
    </div>`,
  });

  // ── 22 · Conclusion ────────────────────────────────────────────────────────
  S.push({
    id: "conclusion", eyebrow: "Conclusion", title: "A real gap, a working service, ready for its pilot", steps: 1, dark: true,
    html: `
    <div class="cc-cards grid3">
      ${[["lightbulb", "A clear idea", "One shared pool where lost and found reports are compared automatically, by meaning and by photo, in three languages"], ["badge-check", "Built and measured", "72 of 72 cross-language searches · 22 of 24 hotel requests matched first · about 0.6 s per report"], ["coins", "A clear business model", "Free for users and hotels; revenue from hotel deliveries, then unlocks; a pilot at about 18,300 DZD a month"]].map(([ic, t, d]) => `<div class="card cc-c"><span class="chip-ic">${I(ic)}</span><h3>${t}</h3><p>${d}</p></div>`).join("")}
    </div>
    <div class="cc-end">
      ${logo("cc-logo")}
      <div><div class="cc-thanks">Thank you for your attention.</div><div class="cc-q">We welcome your questions.</div></div>
    </div>`,
  });

  // ── Appendix ───────────────────────────────────────────────────────────────
  const ap = [
    ["scoring", "How a suggestion's confidence is computed"], ["calibration", "Calibrating the photographs"], ["hoteltest", "Hotel matching on a test register"],
    ["performance", "Speed and memory"], ["security", "Security and privacy"], ["infrastructure", "Servers at three levels of activity"],
    ["costdetail", "Operating costs in detail"], ["forecast", "Five-year forecast"], ["risks", "Operational risks and responses"],
    ["phases", "Project implementation phases"], ["flow", "The service step by step"], ["hotelscreens", "Sabtou Hotels, as built"],
  ];
  S.push({
    id: "appendix", appendix: true, eyebrow: "Appendix", title: "Supporting details", steps: 0,
    html: `<div class="ap-index">${ap.map(([id, t], i) => `<a class="ap-link" data-goto="${id}"><span class="num">${String(i + 1).padStart(2, "0")}</span>${t}</a>`).join("")}</div>
    <div class="tiny" style="margin-top:24px">Click a title to open it; each slide has a link back here.</div>`,
  });
  const apx = (id, chapter, title, html) => S.push({ id, appendix: true, eyebrow: `Appendix · Chapter ${chapter}`, title, steps: 0, html });

  apx("scoring", 5, "How a suggestion's confidence is computed", `
    <table class="tbl compact"><tr><th style="width:26%">Evidence</th><th>How it counts</th></tr>
    <tr><td class="strong">Wording of the descriptions</td><td>Similarity of meaning, 0–100 %. Shared exact words (a model number, a brand) raise it by up to a quarter of the remaining distance; their absence never lowers it</td></tr>
    <tr><td class="strong">Photographs</td><td>The most similar pair of photographs, rescaled so that two unrelated photographs count as zero</td></tr>
    <tr><td class="strong">Wording and photographs together</td><td>Their average. Photographs that disagree lower the description's score by 10 points at most; without photographs, the description counts alone</td></tr>
    <tr><td class="strong">Matching details</td><td>Same category 5 %, colour 4 %, brand 4 %, wilaya 5 %, place up to 5 %, close dates up to 4 %: each closes that share of the remaining distance to 100 %</td></tr>
    <tr><td class="strong">Different categories</td><td>Minus 5 points</td></tr>
    <tr><td class="strong">A clear leader</td><td>When the best candidate stands clearly above the second, it closes up to a further 5 % of the remaining distance</td></tr>
    <tr><td class="strong">Decision</td><td>Below 55 %: discarded · from 55 %: shown on the report's page · from 70 %: both owners notified</td></tr></table>
    <div class="band" style="margin-top:22px">${I("sparkles")}<span>Example: a pair at 60 % that shares category, colour and wilaya (14 % in all) reaches 60 + 0.14 × 40 = 65.6 %, still below the alert threshold.</span></div>`);

  const bins = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1.0];
  const counts = [2, 9, 43, 41, 81, 109, 98, 102, 100, 78, 24, 6, 9, 8, 2, 0];
  apx("calibration", 5, "Calibrating the photographs: unrelated photos count as no evidence", `
    <div class="ca-wrap"><div class="ca-chart">${bins.map((b, i) => `<div class="ca-col"><div class="ca-bar ${b >= 0.65 ? "hi" : ""}" style="--h:${counts[i] / 120}"></div><span>${b.toFixed(2)}</span></div>`).join("")}
      <div class="ca-leg"><span><i></i>Below 0.65: counted as no evidence</span><span><i class="hi"></i>0.65 and above</span></div></div>
    <div class="ca-facts">${[["712", "pairs of photos from different reports, not confirmed matches"], ["0.578", "their median raw similarity"], ["31.9 %", "of them score 0.65 or more"], ["0.861–0.949", "the five pairs owners confirmed as the same object"]].map(([n, t]) => `<div><b class="num">${n}</b><span>${t}</span></div>`).join("")}
      <p class="small">Used raw, every unrelated photo would add false evidence. Below 0.65 now counts as zero; the confirmed pairs keep 60–85 %.</p></div></div>`);

  apx("hoteltest", 5, "Hotel matching: the right item first for 22 of 24 requests", `
    <div class="grid2" style="grid-template-columns:1.1fr 1fr;align-items:start">
      <div><table class="tbl"><tr><th>Language of the request</th><th class="n">Requests</th><th class="n">Ranked first</th><th class="n">In the top three</th></tr>
        <tr><td>French</td><td class="n">9</td><td class="n">9</td><td class="n">9</td></tr><tr><td>Arabic</td><td class="n">8</td><td class="n">7</td><td class="n">7</td></tr>
        <tr><td>English</td><td class="n">7</td><td class="n">6</td><td class="n">7</td></tr><tr class="total"><td>All</td><td class="n">24</td><td class="n accent">22</td><td class="n">23</td></tr></table>
        <p class="small muted" style="margin-top:20px">The stay dates and the room help: an item found during the stay, in the same room, ranks first.</p></div>
      <div class="card"><h3>How the test was run</h3><ul class="small">
        <li>A register of 30 items, as a busy hotel holds them: three black wallets, two pairs of glasses, two gold rings, two chargers.</li>
        <li>30 guest requests in French, Arabic and English; 6 ask for objects the hotel does not have.</li>
        <li>No alert pointed the staff to a wrong item, and none was raised for an absent object.</li>
        <li>Run with the production code: scripts/eval_hotel_matching.py.</li></ul></div></div>`);

  apx("performance", 5, "Speed and memory, measured on the development laptop", `
    <div class="grid2" style="grid-template-columns:1.25fr 1fr">
      <table class="tbl compact"><tr><th>Measurement</th><th class="n">Median</th><th class="n">95th percentile</th></tr>
        <tr class="sub"><td colspan="3">AI models, per call</td></tr><tr><td>Read one description</td><td class="n">24 ms</td><td class="n">28 ms</td></tr><tr><td>Read one photograph (1,200 × 900)</td><td class="n">98 ms</td><td class="n">147 ms</td></tr>
        <tr class="sub"><td colspan="3">Background work, per report</td></tr><tr><td>Read the report and all its photos</td><td class="n">0.50 s (mean)</td><td class="n">max 1.33 s</td></tr><tr><td>Find and score the candidates</td><td class="n">0.09 s</td><td class="n">—</td></tr>
        <tr class="sub"><td colspan="3">Server response time</td></tr><tr><td>Browse a page of reports</td><td class="n">17 ms</td><td class="n">39 ms</td></tr><tr><td>Open a report</td><td class="n">9 ms</td><td class="n">14 ms</td></tr><tr><td>Keyword search</td><td class="n">16 ms</td><td class="n">38 ms</td></tr></table>
      <div><table class="tbl compact"><tr><th>Memory in use</th><th class="n"></th></tr><tr><td>AI worker (both models)</td><td class="n">872 MB</td></tr><tr><td>Application server</td><td class="n">142 MB</td></tr><tr><td>Web interface</td><td class="n">105 MB</td></tr><tr><td>Database / job queue</td><td class="n">56 / 7 MB</td></tr><tr class="total"><td>Total</td><td class="n">1,182 MB</td></tr></table>
        <p class="tiny" style="margin-top:18px">Three-quarters of the memory is taken by the two AI models. Intel Core i7-8850H laptop, no graphics card, September 2026 (thesis Table 5.7).</p></div></div>`);

  apx("security", 5, "Security and privacy, as built", `<div class="grid2 sec-grid">${[
    ["shield-check", "OWASP guidance; passwords hashed with Argon2"], ["lock", "Contact details are shared only after the reporter approves a claim, and only between those two people"],
    ["key-round", "Access tokens valid 15 minutes, refresh tokens 30 days, renewed at each use; a reused stolen token is detected"], ["receipt", "Credits are a ledger; only Chargily's signed confirmation adds credits"],
    ["clock", "Password-reset links expire after 30 minutes and work only once"], ["history", "Every administrator action is written to an audit log in the same transaction"],
    ["eye-off", "A locked suggestion is stripped on the server: title, photos, place, date and identifying reasons never reach the browser"]].map(([ic, t]) => `<div class="sec-i"><span class="chip-ic">${I(ic)}</span><span>${t}</span></div>`).join("")}</div>`);

  apx("infrastructure", 4, "Servers at three levels of activity", `
    <p class="small muted" style="margin:-10px 0 14px">Hostarts and ICOSNET prices, December 2026, excluding VAT</p><table class="tbl compact"><tr><th></th><th>Pilot</th><th>Regional</th><th>National</th></tr>
    ${[["New reports per month", "Up to 1,000", "Up to 15,000", "About 50,000"], ["Front: HTTPS and load balancing", "One 8 GB server runs all five services", "1 × 2 GB", "1 × 4 GB"], ["Web application and API", "", "2 × 8 GB", "3 × 8 GB"], ["AI worker", "", "1 × 16 GB", "2 × 8 GB"], ["Photographs", "On the worker", "", "2 × 32 GB"], ["Database", "", "2 × 16 GB", "2 × 32 GB"], ["Staging and monitoring", "1 × 4 GB", "1 × 4 GB", "1 × 8 GB"], ["Off-site copies", "100 GB", "500 GB", "1 TB"], ["Servers / total memory", "2 / 12 GB", "7 / 70 GB", "11 / 180 GB"]].map((r) => `<tr>${r.map((c, i) => `<td class="${i ? "" : "strong"}">${c}</td>`).join("")}</tr>`).join("")}
    <tr class="total"><td>Cost per month, DZD</td><td>12,824</td><td>62,824</td><td>126,924</td></tr></table>`);

  const ctab = (rows, total) => `<table class="tbl compact"><tr><th>Line</th><th class="n">DZD / month</th></tr>${rows.map(([a, b]) => `<tr><td>${a}</td><td class="n">${b}</td></tr>`).join("")}<tr class="total"><td>${total[0]}</td><td class="n">${total[1]}</td></tr></table>`;
  apx("costdetail", 6, "Operating costs in detail", `<div class="grid2">
    <div><div class="label accent" style="margin-bottom:10px">Phase 1 · public pilot (auto-entrepreneur)</div>${ctab([["Production server, 4 vCPU, 8 GB (Hostarts)", "7,200"], ["Staging and monitoring server, 4 GB", "4,900"], ["Off-site copies, 100 GB (ICOSNET iBOX)", "713"], ["Domain name .dz (1,500 a year)", "125"], ["HTTPS (Caddy) · e-mail (Brevo free plan)", "0"], ["IFU, annual minimum 10,000", "833"], ["CASNOS, 24,000 a year", "2,000"], ["Basic marketing, 30,000 a year", "2,500"]], ["Total · per year 219,254", "18,271"])}</div>
    <div><div class="label accent" style="margin-bottom:10px">Phase 2 · company (VAT recovered)</div>${ctab([["Regional servers, off-site copies, domain", "62,824"], ["Two developers, 45,000 gross each", "90,000"], ["One support and sales employee", "45,000"], ["Employer's social contributions, 25 %", "33,750"], ["Accountant", "15,000"], ["Administration and domiciliation", "10,000"], ["Basic marketing", "2,500"]], ["Total · per year 3,108,888", "259,074"])}
    <p class="tiny" style="margin-top:12px">Sources: Hostarts, ICOSNET (December 2026); DGI and UpGrowth; CLEISS: thesis Tables 6.3 and 6.4.</p></div></div>`);

  const fy = (label, cells, cls = "") => `<tr class="${cls}"><td>${label}</td>${cells.map((c) => `<td class="n">${c}</td>`).join("")}</tr>`;
  apx("forecast", 6, "Five-year forecast, in DZD (thesis Tables 6.5 and 6.6)", `
    <table class="tbl compact"><tr><th></th><th class="n">N+1</th><th class="n">N+2</th><th class="n">N+3</th><th class="n">N+4</th><th class="n">N+5</th></tr>
    <tr class="sub"><td colspan="6">Optimistic</td></tr>
    ${fy("Partner hotels at year end", ["10", "50", "120", "200", "300"])}${fy("Public reports per month", ["1,000", "3,000", "6,000", "10,000", "15,000"])}
    ${fy("Revenue", ["541,920", "3,967,680", "7,676,773", "12,794,622", "19,191,933"])}${fy("Cash result", ["159,727", "1,809,777", "329,173", "4,137,230", "7,522,789"], "strong")}
    ${fy("Cumulative cash", ["159,727", "1,969,504", "2,298,677", "6,435,906", "13,958,695"])}
    <tr class="sub"><td colspan="6">Pessimistic</td></tr>
    ${fy("Partner hotels at year end", ["3", "10", "20", "30", "40"])}${fy("Public reports per month", ["200", "400", "600", "800", "1,000"])}
    ${fy("Revenue", ["23,670", "135,120", "262,680", "390,240", "517,800"])}${fy("Cash result", ["−218,684", "−177,645", "−123,320", "−53,995", "15,329"], "strong")}</table>`);

  apx("risks", 4, "Operational risks and our responses", `
    <table class="tbl compact"><tr><th style="width:32%">Risk</th><th>Response</th></tr>
    ${[["Too few reports in one area", "Hotels first; promotion concentrated in Bouira, Algiers and Adrar"], ["A false claim, or an impostor at the handover", "A question set by the reporter; claims ranked on evidence; reporter approval; one pending claim per person; proof checked at the handover"], ["A claimant who offers more money", "One reward amount per category, hidden until approval; money offers refused; paid only after the handover"], ["Spam or abusive listings", "Removal by a moderator with a recorded reason; a report button before the pilot"], ["A failed server or supplier; lost data", "A staging server that can take over; nightly encrypted copies at a second supplier, restored as a test monthly"], ["Merchant account delayed", "Every free function keeps working; the founders carry the running costs"], ["Personal-data law", "Declaration to the ANPDP before launch; hosting in Algeria"], ["A small team of two", "One-command start and an automated test suite, so a new developer can take over quickly"]].map(([a, b]) => `<tr><td class="strong">${a}</td><td>${b}</td></tr>`).join("")}</table>`);

  apx("phases", 1, "Project implementation phases", `<div class="ph-list">${[["Planning and architecture", "Project scope, data model and system architecture"], ["Core platform", "Authentication, the multilingual interface, reports, image uploads, browsing and search"], ["Matching engine", "Multilingual text and image embeddings, background processing, candidate retrieval, scoring, explanations, notifications"], ["Claims and payments", "Verified claims, the finder's reward, paid suggestions, the administration console"], ["Sabtou Hotels", "Private registers, guest requests, matching inside one hotel, returns at reception or by courier"], ["Evaluation and delivery", "Measured the prototype, prepared the deployment kit, wrote the thesis"]].map(([t, d], i) => `<div class="ph-i"><span class="badge">${i + 1}</span><div><b>${t}</b><span>${d}</span></div></div>`).join("")}</div>`);

  apx("flow", 4, "The service step by step: the platform works, people decide", `
    <div class="fl-row">${[["Report", "Users report publicly; hotel finds stay in private registers", 0], ["AI matching", "Encoded, compared and scored in about 0.6 s", 1], ["Suggestions", "Ranked with reasons; both owners notified from 70 %", 1], ["Claim", "The claimant answers the reporter's question; the reporter decides", 0], ["Handover", "At the desk or in a public place; the report closes as recovered", 0]].map(([t, d, auto]) => `<div class="fl-b ${auto ? "auto" : ""}"><b>${t}</b><span>${d}</span></div>`).join(`<span class="fl-arrow">${I("arrow-right")}</span>`)}</div>
    <div class="grid2" style="margin-top:34px"><div class="card"><h3>The platform does the repetitive work</h3><ul class="small"><li>Encodes each report and its photographs</li><li>Searches the other side and scores the candidates</li><li>Notifies, retries failed jobs, writes the audit log</li></ul></div>
    <div class="card"><h3>People take the decisions</h3><ul class="small"><li>Owners judge the suggestions they receive</li><li>Reporters approve or reject each claim</li><li>The team moderates reports, accounts and disputes</li></ul></div></div>`);

  apx("hotelscreens", 5, "Sabtou Hotels, as built", `<div class="hs-row">${[["hotel-item", "A register item with the AI's category (88 %, from the photo)"], ["hotel-form", "The guest's request: the stay with the booking ID, and the place"], ["hotel-poster", "The QR poster, printed in three languages"], ["hotel-track-ar", "The guest follows the parcel, here in Arabic"]].map(([f, c]) => `<div class="hs-c">${shot(f)}<div class="caption">${c}</div></div>`).join("")}</div>`);

  // Speakers: A on 1–11 and 22, H on 12–21.
  S.forEach((s, i) => { s.speaker = s.appendix ? "" : (i >= 11 && i <= 20 ? "H" : "A"); });
  window.SLIDES = S;
})();
