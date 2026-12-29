/* การแปลงทางเรขาคณิต: เลื่อนขนาน หมุน สะท้อน บนระนาบพิกัด */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* รูปทรงกระจกลอยในพื้นหลัง */
  const FL = ['<path d="M50 10 90 85H10Z" fill="#ff9f7f"/>', '<rect x="15" y="15" width="70" height="70" rx="14" fill="#c7a6ff"/>', '<path d="M20 20h40v20H40v40H20Z" fill="#ff8fb3"/>', '<path d="M10 40h50V20l30 30-30 30V60H10Z" fill="#ffc27a"/>'];
  [[6, 18, 70], [90, 22, 56], [12, 78, 52], [86, 76, 66], [48, 6, 40]].forEach(([x, y, z], i) => $("#floaters").insertAdjacentHTML("beforeend",
    `<div class="fl" style="--x:${x}%;--y:${y}%;--z:${z}px;--d:${9 + i * 2}s;--delay:-${i * 2.3}s"><svg viewBox="0 0 100 100">${FL[i % FL.length]}</svg></div>`));

  /* ---------- รูปต้นแบบ ---------- */
  const SHAPES = {
    tri: { name: "สามเหลี่ยม", pts: [[2, 1], [6, 1], [2, 4]] },
    quad: { name: "สี่เหลี่ยมคางหมู", pts: [[1, 2], [6, 2], [5, 5], [2, 5]] },
    ell: { name: "ตัวแอล", pts: [[2, 1], [5, 1], [5, 3], [4, 3], [4, 6], [2, 6]] },
    arrow: { name: "ลูกศร", pts: [[1, 3], [4, 3], [4, 1], [7, 4], [4, 7], [4, 5], [1, 5]] },
    seg: { name: "ส่วนของเส้นตรง", pts: [[2, 1], [6, 4]] },
    pt: { name: "จุด", pts: [[3, 4]] }
  };
  const LETTERS = "ABCDEFGHIJ";
  const DEF = { mode: "tr", shape: "tri", pts: SHAPES.tri.pts, tr: { a: -7, b: 2 }, rot: { cx: 0, cy: 0, ang: 90, dir: 1 },
    ref: { kind: "y", k: -1, px: 0, py: 0 }, coord: true, guide: true, img: true, R: 8 };
  let S = Object.assign({}, JSON.parse(JSON.stringify(DEF)), store.get("kp-tf-v1", {}));
  ["tr", "rot", "ref"].forEach(k => S[k] = Object.assign({}, DEF[k], S[k]));
  const save = () => store.set("kp-tf-v1", S);

  /* ---------- คณิต ---------- */
  const rad = d => d * Math.PI / 180;
  function rotP([x, y], cx, cy, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), dx = x - cx, dy = y - cy;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }
  function refP([x, y]) {
    const { kind, k, px, py } = S.ref;
    switch (kind) {
      case "x": return [x, -y];
      case "y": return [-x, y];
      case "yx": return [y, x];
      case "ynx": return [-y, -x];
      case "xk": return [2 * k - x, y];
      case "yk": return [x, 2 * k - y];
      default: return [2 * px - x, 2 * py - y];
    }
  }
  function mapP(p, t = 1) {
    if (S.mode === "tr") return [p[0] + S.tr.a * t, p[1] + S.tr.b * t];
    if (S.mode === "rot") return rotP(p, S.rot.cx, S.rot.cy, S.rot.ang * S.rot.dir * t);
    const q = refP(p);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const clean = v => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? 0 : r; };
  const num = v => { const r = clean(v); return (r < 0 ? "−" + (-r) : "" + r); };
  const pair = p => `(${num(p[0])}, ${num(p[1])})`;
  const signed = (base, v) => v === 0 ? base : `${base} ${v > 0 ? "+" : "−"} ${Math.abs(v)}`;

  /* ---------- วาดกระดาน ---------- */
  const sv = $("#sv"), V = 1000;
  let U, tAnim = 1, playing = false, hot = null;
  const X = x => V / 2 + x * U, Y = y => V / 2 - y * U;
  const P = p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;
  function arrowHead(a, b, size = 18, cls = "gsolid") {
    const dx = X(b[0]) - X(a[0]), dy = Y(b[1]) - Y(a[1]), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const bx = X(b[0]), by = Y(b[1]);
    return `<path class="${cls}" style="fill:var(--gold);stroke:none" d="M${bx},${by} L${bx - ux * size - uy * size * .55},${by - uy * size + ux * size * .55} L${bx - ux * size + uy * size * .55},${by - uy * size - ux * size * .55}Z"/>`;
  }
  function shapePath(pts) {
    if (pts.length === 1) return "";
    return pts.length === 2 ? `M${P(pts[0])} L${P(pts[1])}` : `M${pts.map(P).join(" L")} Z`;
  }
  function mirrorLine() {
    const R = S.R + 1, { kind, k } = S.ref;
    const L = { x: [[-R, 0], [R, 0], "แกน X"], y: [[0, -R], [0, R], "แกน Y"], yx: [[-R, -R], [R, R], "y = x"], ynx: [[-R, R], [R, -R], "y = −x"],
      xk: [[k, -R], [k, R], `x = ${num(k)}`], yk: [[-R, k], [R, k], `y = ${num(k)}`] }[kind];
    return L;
  }
  function render() {
    const R = S.R;
    U = V / (2 * R + 1.6);
    const out = [];
    // ตาราง
    for (let i = -R; i <= R; i++) {
      const c = i % 5 === 0 ? "grid5" : "grid";
      out.push(`<line class="${c}" x1="${X(i)}" y1="${Y(-R - .5)}" x2="${X(i)}" y2="${Y(R + .5)}"/><line class="${c}" x1="${X(-R - .5)}" y1="${Y(i)}" x2="${X(R + .5)}" y2="${Y(i)}"/>`);
    }
    out.push(`<line class="axis" x1="${X(-R - .6)}" y1="${Y(0)}" x2="${X(R + .6)}" y2="${Y(0)}"/><line class="axis" x1="${X(0)}" y1="${Y(-R - .6)}" x2="${X(0)}" y2="${Y(R + .6)}"/>`);
    out.push(`<path d="M${X(R + .75)},${Y(0)} l-18,-10 v20Z" fill="#8a7097"/><path d="M${X(0)},${Y(R + .75)} l-10,18 h20Z" fill="#8a7097"/>`);
    out.push(`<text class="axl" x="${X(R + .55)}" y="${Y(0) - 16}" text-anchor="middle">X</text><text class="axl" x="${X(0) + 22}" y="${Y(R + .45)}">Y</text>`);
    const step = R > 8 ? 2 : 1;
    for (let i = -R; i <= R; i += step) if (i) {
      out.push(`<text class="tick" x="${X(i)}" y="${Y(0) + 26}" text-anchor="middle">${num(i)}</text><text class="tick" x="${X(0) - 10}" y="${Y(i) + 7}" text-anchor="end">${num(i)}</text>`);
    }
    out.push(`<text class="tick" x="${X(0) - 10}" y="${Y(0) + 26}" text-anchor="end">0</text>`);

    const pts = S.pts, done = S.pts.map(p => mapP(p, 1)), cur = S.pts.map(p => mapP(p, tAnim));
    const showImg = S.img || playing;

    // เส้นสะท้อน / จุดหมุน
    if (S.mode === "ref" && S.ref.kind !== "pt") {
      const [a, b, lab] = mirrorLine();
      out.push(`<line class="mirror" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`);
      const lp = S.ref.kind === "x" || S.ref.kind === "yk" ? [R - 1.2, (S.ref.kind === "x" ? 0 : S.ref.k) + .45] : S.ref.kind === "yx" ? [R - 1.6, R - 2.4] : S.ref.kind === "ynx" ? [-R + 1.8, R - 2.6] : [(S.ref.kind === "y" ? 0 : S.ref.k) + .3, R - .4];
      out.push(`<text class="mlab" x="${X(lp[0])}" y="${Y(lp[1])}">${lab}</text>`);
    }
    // เส้นช่วย
    if (S.guide && showImg) {
      if (S.mode === "tr") pts.forEach((p, i) => {
        const q = cur[i];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .3) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>` + arrowHead(p, q));
      });
      if (S.mode === "rot") {
        const c = [S.rot.cx, S.rot.cy];
        pts.forEach((p, i) => {
          out.push(`<line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(p[0])}" y2="${Y(p[1])}" style="opacity:.55"/><line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(cur[i][0])}" y2="${Y(cur[i][1])}" style="opacity:.55"/>`);
        });
        // ส่วนโค้งบอกมุมที่จุด A
        const p = pts[0], r = Math.hypot(p[0] - c[0], p[1] - c[1]), a0 = Math.atan2(p[1] - c[1], p[0] - c[0]);
        const sweep = rad(S.rot.ang * S.rot.dir * tAnim);
        if (r > .2 && Math.abs(sweep) > .01) {
          const rr = Math.min(r, Math.max(1.2, r * .55)), n = 40, arc = [];
          for (let k = 0; k <= n; k++) { const a = a0 + sweep * k / n; arc.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
          out.push(`<path class="gsolid" style="stroke-width:5" d="M${arc.map(P).join(" L")}"/>` + arrowHead(arc[n - 2], arc[n], 20));
          const am = a0 + sweep / 2, lr = rr + .75;
          out.push(`<text class="alab" x="${X(c[0] + lr * Math.cos(am))}" y="${Y(c[1] + lr * Math.sin(am)) + 8}" text-anchor="middle">${Math.round(Math.abs(S.rot.ang * tAnim))}°</text>`);
          // ส่วนโค้งเส้นทางของแต่ละจุด
          pts.forEach((q, i) => {
            const rq = Math.hypot(q[0] - c[0], q[1] - c[1]), aq = Math.atan2(q[1] - c[1], q[0] - c[0]);
            if (rq < .2) return;
            const path = []; for (let k = 0; k <= n; k++) { const a = aq + sweep * k / n; path.push([c[0] + rq * Math.cos(a), c[1] + rq * Math.sin(a)]); }
            out.push(`<path class="guide" style="opacity:.8" d="M${path.map(P).join(" L")}"/>`);
          });
        }
      }
      if (S.mode === "ref") pts.forEach((p, i) => {
        const q = done[i], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d < .05) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`);
        // ขีดบอกระยะเท่ากัน สองข้าง
        const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, nx = -uy * .22, ny = ux * .22;
        [.25, .75].forEach(f => { const c = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; out.push(`<line class="gsolid" x1="${X(c[0] - nx)}" y1="${Y(c[1] - ny)}" x2="${X(c[0] + nx)}" y2="${Y(c[1] + ny)}"/>`); });
        if (S.ref.kind !== "pt") { // มุมฉากที่เส้นสะท้อน
          const s = .32, a = [m[0] - ux * s, m[1] - uy * s], b = [a[0] + uy * s * -1 * -1, a[1] - ux * s * -1 * -1];
          const L = mirrorLine(), lx = L[1][0] - L[0][0], ly = L[1][1] - L[0][1], ll = Math.hypot(lx, ly), vx = lx / ll * s, vy = ly / ll * s;
          out.push(`<path class="gsolid" d="M${P([m[0] - ux * s, m[1] - uy * s])} L${P([m[0] - ux * s + vx, m[1] - uy * s + vy])} L${P([m[0] + vx, m[1] + vy])}"/>`);
          void b;
        }
      });
    }
    // รูปต้นแบบ
    if (pts.length > 1) out.push(`<path class="orig" d="${shapePath(pts)}" style="${pts.length === 2 ? "fill:none" : ""}"/>`);
    // ภาพที่ได้
    if (showImg) {
      if (playing && tAnim < 1 && pts.length > 1) out.push(`<path class="ghost" d="${shapePath(done)}"/>`);
      if (pts.length > 1) out.push(`<path class="img" d="${shapePath(cur)}" style="${pts.length === 2 ? "fill:none" : ""}"/>`);
    }
    // จุดหมุน / จุดสะท้อน
    if (S.mode === "rot") out.push(`<circle class="ctr drag" data-h="ctr" cx="${X(S.rot.cx)}" cy="${Y(S.rot.cy)}" r="13"/><circle cx="${X(S.rot.cx)}" cy="${Y(S.rot.cy)}" r="4" fill="#ff5e8a"/>`,
      `<text class="mlab" x="${X(S.rot.cx) - 18}" y="${Y(S.rot.cy) + 36}" text-anchor="end" style="font-size:22px">O ${S.coord ? pair([S.rot.cx, S.rot.cy]) : ""}</text>`);
    if (S.mode === "ref" && S.ref.kind === "pt") out.push(`<circle class="ctr drag" data-h="rpt" cx="${X(S.ref.px)}" cy="${Y(S.ref.py)}" r="13"/><circle cx="${X(S.ref.px)}" cy="${Y(S.ref.py)}" r="4" fill="#ff5e8a"/>`,
      `<text class="mlab" x="${X(S.ref.px) - 18}" y="${Y(S.ref.py) + 36}" text-anchor="end" style="font-size:22px">O ${S.coord ? pair([S.ref.px, S.ref.py]) : ""}</text>`);
    // จุดยอด
    const lblOff = (p, all) => { // วางป้ายออกนอกรูป
      const cx = all.reduce((s, q) => s + q[0], 0) / all.length, cy = all.reduce((s, q) => s + q[1], 0) / all.length;
      let dx = p[0] - cx, dy = p[1] - cy; const L = Math.hypot(dx, dy) || 1; if (all.length === 1) { dx = -.7; dy = .7; return [dx, dy]; }
      return [dx / L * .62, dy / L * .62];
    };
    pts.forEach((p, i) => {
      const o = lblOff(p, pts);
      out.push(`<circle class="vx vo drag${hot === "v" + i ? " hot" : ""}" data-h="v${i}" cx="${X(p[0])}" cy="${Y(p[1])}" r="12"/>`,
        `<text class="lbl lo" x="${X(p[0] + o[0])}" y="${Y(p[1] + o[1]) + 9}" text-anchor="middle">${LETTERS[i]}</text>`);
      if (S.coord) out.push(`<text class="cd lo" x="${X(p[0] + o[0])}" y="${Y(p[1] + o[1]) + 32}" text-anchor="middle">${pair(p)}</text>`);
    });
    if (showImg) cur.forEach((p, i) => {
      const o = lblOff(p, cur);
      out.push(`<circle class="vx vm${S.mode === "tr" ? " drag" : ""}" data-h="m${i}" cx="${X(p[0])}" cy="${Y(p[1])}" r="12"/>`,
        `<text class="lbl lm" x="${X(p[0] + o[0])}" y="${Y(p[1] + o[1]) + 9}" text-anchor="middle">${LETTERS[i]}′</text>`);
      if (S.coord && !playing) out.push(`<text class="cd lm" x="${X(p[0] + o[0])}" y="${Y(p[1] + o[1]) + 32}" text-anchor="middle">${pair(p)}</text>`);
    });
    sv.innerHTML = out.join("");
    renderSide(done);
  }

  /* ---------- แผงด้านข้าง ---------- */
  function ruleText() {
    if (S.mode === "tr") {
      const { a, b } = S.tr;
      return `เลื่อนขนานด้วยเวกเตอร์ <b>[${num(a)}, ${num(b)}]</b><br>ไป${a >= 0 ? "ทางขวา" : "ทางซ้าย"} ${Math.abs(a)} หน่วย และ${b >= 0 ? "ขึ้น" : "ลง"} ${Math.abs(b)} หน่วย<br><b>(x, y) → (${signed("x", a)}, ${signed("y", b)})</b>`;
    }
    if (S.mode === "rot") {
      const { cx, cy, ang, dir } = S.rot, eff = ((ang * dir) % 360 + 360) % 360;
      let f = "";
      if (cx === 0 && cy === 0) f = { 0: "(x, y)", 90: "(−y, x)", 180: "(−x, −y)", 270: "(y, −x)" }[eff] || "";
      return `หมุนรอบจุด <b>${pair([cx, cy])}</b> ${dir > 0 ? "ทวนเข็มนาฬิกา" : "ตามเข็มนาฬิกา"} <b>${ang}°</b>` + (f ? `<br><b>(x, y) → ${f}</b>` : "");
    }
    const { kind, k, px, py } = S.ref;
    const T = { x: ["แกน X", "(x, −y)"], y: ["แกน Y", "(−x, y)"], yx: ["เส้นตรง y = x", "(y, x)"], ynx: ["เส้นตรง y = −x", "(−y, −x)"],
      xk: [`เส้นตรง x = ${num(k)}`, `(${k === 0 ? "−x" : num(2 * k) + " − x"}, y)`], yk: [`เส้นตรง y = ${num(k)}`, `(x, ${k === 0 ? "−y" : num(2 * k) + " − y"})`],
      pt: [`จุด ${pair([px, py])}`, `(${px === 0 ? "−x" : num(2 * px) + " − x"}, ${py === 0 ? "−y" : num(2 * py) + " − y"})`] }[kind];
    return `สะท้อนข้าม<b>${T[0]}</b><br><b>(x, y) → ${T[1]}</b>`;
  }
  function renderSide(done) {
    $("#rule").innerHTML = ruleText();
    $("#coords").innerHTML = S.pts.map((p, i) => `<div class="cp"><span class="a">${LETTERS[i]} ${pair(p)}</span><span class="b">${S.img ? `${LETTERS[i]}′ ${pair(done[i])}` : `<span class="q">${LETTERS[i]}′ (?, ?)</span>`}</span></div>`).join("");
    $$(".stepper").forEach(st => { const [g, k] = st.dataset.k.split("."); $("b", st).textContent = num(S[g][k]); });
    $("#angRange").value = S.rot.ang; $("#angTxt").textContent = S.rot.ang + "°";
    $$("#angChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.a === S.rot.ang));
    $$("#dirSeg button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.dir === S.rot.dir));
    $$("#refChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.k === S.ref.kind));
    $$("#shapeChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.s === S.shape));
    $("#refK").hidden = !["xk", "yk"].includes(S.ref.kind); $("#refKLab").textContent = S.ref.kind === "xk" ? "x =" : "y =";
    $("#refP").hidden = S.ref.kind !== "pt";
    $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.mode === S.mode));
    $$(".opts").forEach(o => o.classList.toggle("on", o.dataset.for === S.mode));
    $("#tgCoord").setAttribute("aria-pressed", S.coord); $("#tgGuide").setAttribute("aria-pressed", S.guide); $("#tgImg").setAttribute("aria-pressed", S.img);
    $("#tgSize").textContent = `กระดาน ±${S.R}`;
  }
  const upd = () => { save(); render(); };

  /* ---------- ปุ่มต่างๆ ---------- */
  $$("#tabs button").forEach(b => b.onclick = () => { S.mode = b.dataset.mode; tAnim = 1; upd(); });
  const LIM = { "tr.a": [-12, 12], "tr.b": [-12, 12], "rot.cx": [-8, 8], "rot.cy": [-8, 8], "ref.k": [-8, 8], "ref.px": [-8, 8], "ref.py": [-8, 8] };
  $$(".stepper").forEach(st => $$("button", st).forEach(b => b.onclick = () => {
    const [g, k] = st.dataset.k.split("."), [lo, hi] = LIM[st.dataset.k];
    S[g][k] = Math.max(lo, Math.min(hi, S[g][k] + +b.dataset.d)); tAnim = 1; upd();
  }));
  $("#rotOrigin").onclick = () => { S.rot.cx = 0; S.rot.cy = 0; upd(); };
  [30, 45, 60, 90, 180, 270].forEach(a => $("#angChips").insertAdjacentHTML("beforeend", `<button class="chip" data-a="${a}"><span class="math">${a}°</span></button>`));
  $$("#angChips .chip").forEach(c => c.onclick = () => { S.rot.ang = +c.dataset.a; tAnim = 1; upd(); });
  $("#angRange").oninput = e => { S.rot.ang = +e.target.value; tAnim = 1; upd(); };
  $$("#dirSeg button").forEach(b => b.onclick = () => { S.rot.dir = +b.dataset.dir; upd(); });
  [["x", "แกน X"], ["y", "แกน Y"], ["yx", "y = x"], ["ynx", "y = −x"], ["xk", "x = k"], ["yk", "y = k"], ["pt", "จุด"]].forEach(([k, l]) =>
    $("#refChips").insertAdjacentHTML("beforeend", `<button class="chip" data-k="${k}"><span class="math">${l}</span></button>`));
  $$("#refChips .chip").forEach(c => c.onclick = () => { S.ref.kind = c.dataset.k; tAnim = 1; upd(); });
  Object.entries(SHAPES).forEach(([k, s]) => $("#shapeChips").insertAdjacentHTML("beforeend", `<button class="chip" data-s="${k}">${s.name}</button>`));
  $$("#shapeChips .chip").forEach(c => c.onclick = () => { S.shape = c.dataset.s; S.pts = SHAPES[S.shape].pts.map(p => p.slice()); tAnim = 1; upd(); });
  $("#tgCoord").onclick = () => { S.coord = !S.coord; upd(); };
  $("#tgGuide").onclick = () => { S.guide = !S.guide; upd(); };
  $("#tgImg").onclick = () => { S.img = !S.img; upd(); if (!S.img) toast("ซ่อนภาพที่ได้แล้ว ให้นักเรียนลองหาเองก่อน"); };
  $("#tgSize").onclick = () => {
    const L = [6, 8, 10], R = L[(L.indexOf(S.R) + 1) % L.length];
    S.R = R; S.pts = S.pts.map(p => p.map(v => Math.max(-R, Math.min(R, v)))); upd();
  };

  /* ---------- เล่นการแปลง ---------- */
  const playBtn = $("#playBtn");
  playBtn.onclick = () => {
    if (playing) return;
    playing = true; playBtn.classList.add("going");
    const t0 = performance.now(), dur = S.mode === "rot" ? 1800 + Math.abs(S.rot.ang) * 3 : 1600;
    const step = now => {
      const k = Math.min((now - t0) / dur, 1);
      tAnim = k < .08 ? 0 : (k - .08) / .92; tAnim = tAnim < .5 ? 2 * tAnim * tAnim : 1 - Math.pow(-2 * tAnim + 2, 2) / 2;
      render();
      if (k < 1) requestAnimationFrame(step);
      else { playing = false; tAnim = 1; playBtn.classList.remove("going"); if (!S.img) { S.img = true; save(); } render(); }
    };
    requestAnimationFrame(step);
  };

  /* ---------- ลากจุด ---------- */
  function toMath(e) {
    const pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(sv.getScreenCTM().inverse());
    return [(q.x - V / 2) / U, (V / 2 - q.y) / U];
  }
  function pick(m) {
    const cand = [];
    S.pts.forEach((p, i) => cand.push(["v" + i, p]));
    if (S.mode === "rot") cand.push(["ctr", [S.rot.cx, S.rot.cy]]);
    if (S.mode === "ref" && S.ref.kind === "pt") cand.push(["rpt", [S.ref.px, S.ref.py]]);
    if (S.mode === "tr" && S.img) S.pts.forEach((p, i) => cand.push(["m" + i, mapP(p)]));
    let best = null, bd = .6;
    cand.forEach(([h, p]) => { const d = Math.hypot(p[0] - m[0], p[1] - m[1]); if (d < bd) { bd = d; best = h; } });
    if (!best && S.mode === "ref" && (S.ref.kind === "xk" || S.ref.kind === "yk")) {
      const d = Math.abs((S.ref.kind === "xk" ? m[0] : m[1]) - S.ref.k);
      if (d < .45) best = "line";
    }
    return best;
  }
  let drag = null;
  sv.addEventListener("pointerdown", e => {
    const m = toMath(e), h = pick(m);
    if (!h) return;
    drag = h; hot = h; sv.setPointerCapture(e.pointerId); e.preventDefault();
    if (playing) return;
    tAnim = 1; render();
  });
  sv.addEventListener("pointermove", e => {
    const m = toMath(e), R = S.R;
    if (!drag) { sv.style.cursor = pick(m) ? "grab" : "default"; return; }
    sv.style.cursor = "grabbing";
    const sx = Math.max(-R, Math.min(R, Math.round(m[0]))), sy = Math.max(-R, Math.min(R, Math.round(m[1])));
    let ch = false;
    if (drag[0] === "v") { const p = S.pts[+drag.slice(1)]; if (p[0] !== sx || p[1] !== sy) { p[0] = sx; p[1] = sy; S.shape = "custom"; ch = true; } }
    else if (drag[0] === "m") { const p = S.pts[+drag.slice(1)], a = sx - p[0], b = sy - p[1]; if (a !== S.tr.a || b !== S.tr.b) { S.tr.a = a; S.tr.b = b; ch = true; } }
    else if (drag === "ctr") { if (S.rot.cx !== sx || S.rot.cy !== sy) { S.rot.cx = sx; S.rot.cy = sy; ch = true; } }
    else if (drag === "rpt") { if (S.ref.px !== sx || S.ref.py !== sy) { S.ref.px = sx; S.ref.py = sy; ch = true; } }
    else if (drag === "line") { const k = S.ref.kind === "xk" ? sx : sy; if (k !== S.ref.k) { S.ref.k = k; ch = true; } }
    if (ch) upd();
  });
  const end = () => { if (drag) { drag = null; hot = null; save(); render(); } };
  sv.addEventListener("pointerup", end); sv.addEventListener("pointercancel", end);

  let tt;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 1900); }

  render();
  window.__tf = { S: () => S, render };
})();
