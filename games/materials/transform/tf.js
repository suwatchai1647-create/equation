/* การแปลงทางเรขาคณิต: เลื่อนขนาน หมุน สะท้อน ย่อขยาย บนระนาบพิกัดที่ซูมและเลื่อนได้ไม่สิ้นสุด */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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
  function figFrom(key) {
    const p = SHAPES[key].pts, pts = p.map((q, i) => ({ x: q[0], y: q[1], n: String.fromCharCode(65 + i) })), segs = [];
    if (p.length === 2) segs.push([0, 1]);
    else if (p.length > 2) for (let i = 0; i < p.length; i++) segs.push([i, (i + 1) % p.length]);
    return { pts, segs };
  }
  const DEF = { mode: "tr", tool: "move", shape: "tri", fig: null, tr: { a: -7, b: 2 }, rot: { cx: 0, cy: 0, ang: 90, dir: 1 },
    ref: { kind: "y", k: -1, px: 0, py: 0 }, dil: { cx: 0, cy: 0, p: 2, q: 1 }, coord: true, guide: true, img: true,
    names: { ctr: "O", rpt: "O", dctr: "O", ang: "", line: "" }, view: null };
  const saved = store.get("kp-tf-v2", {});
  let S = Object.assign(JSON.parse(JSON.stringify(DEF)), saved);
  ["tr", "rot", "ref", "dil", "names"].forEach(k => S[k] = Object.assign({}, DEF[k], saved[k] || {}));
  if (!S.fig || !Array.isArray(S.fig.pts)) S.fig = figFrom(S.shape);
  const save = () => { S.view = { vx, vy, z: sc / baseSc() }; store.set("kp-tf-v2", S); };

  /* ---------- ชื่อ ---------- */
  const SUBD = "₀₁₂₃₄₅₆₇₈₉";
  const splitName = n => { const m = /^(.*?)([0-9]*)$/.exec(n || ""); return [m[1], m[2]]; };
  const svgName = (n, prime) => { const [b, d] = splitName(n); return esc(b) + (d ? `<tspan dy="5" style="font-size:.66em">${d}</tspan>` : "") + (prime ? (d ? `<tspan dy="-5">′</tspan>` : "′") : ""); };
  const htmlName = (n, prime) => { const [b, d] = splitName(n); return esc(b) + (d ? `<sub>${d}</sub>` : "") + (prime ? "′" : ""); };
  const nameW = (n, prime) => { const [b, d] = splitName(n); return b.length + d.length * .66 + (prime ? .35 : 0); };
  const centerKeys = () => S.mode === "rot" ? ["ctr"] : S.mode === "dil" ? ["dctr"] : S.mode === "ref" && S.ref.kind === "pt" ? ["rpt"] : [];
  function nextName(extra = []) {
    const used = new Set(S.fig.pts.map(p => p.n).concat(extra, ["O"]));
    for (let r = 0; r < 9; r++) for (let i = 0; i < 26; i++) { const n = String.fromCharCode(65 + i) + (r ? r : ""); if (!used.has(n)) return n; }
    return "P" + Date.now() % 100;
  }
  function ensureNames() {
    const seen = new Set();
    S.fig.pts.forEach(p => { if (!p.n || seen.has(p.n)) p.n = nextName([...seen]); seen.add(p.n); });
    ["ctr", "rpt", "dctr"].forEach(k => { if (seen.has(S.names[k])) S.names[k] = ["O", "C", "P", "Q", "R", "S"].find(n => !seen.has(n)) || "O"; });
  }

  /* ---------- คณิต ---------- */
  const rad = d => d * Math.PI / 180;
  const kVal = () => S.dil.p / S.dil.q;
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
    if (S.mode === "dil") { const f = 1 + (kVal() - 1) * t, { cx, cy } = S.dil; return [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f]; }
    const q = refP(p);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  const clean = v => { const r = Math.round(v * 1000) / 1000; return Object.is(r, -0) ? 0 : r; };
  const num = v => { const r = clean(v); return (r < 0 ? "−" + (-r) : "" + r); };
  const pair = p => `(${num(p[0])}, ${num(p[1])})`;
  const signed = (base, v) => v === 0 ? base : `${base} ${v > 0 ? "+" : "−"} ${num(Math.abs(v))}`;
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  function kText(html) { // อัตราส่วนแบบเศษส่วนอย่างต่ำ
    let { p, q } = S.dil; const g = gcd(p, q) || 1; p /= g; q /= g;
    if (q === 1) return num(p);
    const s = p < 0 ? "−" : "";
    return html ? `${s}<span class="frac">${Math.abs(p)}<i>${q}</i></span>` : `${s}${Math.abs(p)}/${q}`;
  }

  /* ---------- มุมมอง: ซูมและเลื่อนได้ไม่สิ้นสุด ---------- */
  const sv = $("#sv"), box = $("#box");
  let W = 0, H = 0, sc = 34, vx = 0, vy = 0;
  const baseSc = () => Math.min(W, H) / 19;
  const X = x => W / 2 + (x - vx) * sc, Y = y => H / 2 - (y - vy) * sc;
  const toM = (px, py) => [vx + (px - W / 2) / sc, vy - (py - H / 2) / sc];
  const P = p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;
  function steps() {
    let major = 1;
    outer: for (let e = -3; e < 6; e++) for (const m of [1, 2, 5]) { const s = m * 10 ** e; if (s * sc >= 34) { major = s; break outer; } }
    const mant = Math.round(major / 10 ** Math.floor(Math.log10(major) + 1e-9)), minor = major / (mant === 2 ? 4 : 5);
    const showMinor = minor * sc >= 9;
    return { major, minor, showMinor, snap: showMinor ? minor : major };
  }
  const snapV = (v, st) => Math.round(Math.round(v / st) * st * 1e6) / 1e6;
  function resize() {
    const r = box.getBoundingClientRect(), first = !W;
    const z = first ? 1 : sc / baseSc();
    W = Math.max(200, r.width); H = Math.max(200, r.height);
    sv.setAttribute("viewBox", `0 0 ${W} ${H}`);
    if (first && S.view && isFinite(S.view.z)) { vx = S.view.vx; vy = S.view.vy; sc = baseSc() * S.view.z; }
    else sc = baseSc() * z;
    render();
  }
  function zoomAt(px, py, f) {
    const [mx, my] = toM(px, py);
    sc = Math.max(3, Math.min(600, sc * f));
    vx = mx - (px - W / 2) / sc; vy = my + (py - H / 2) / sc;
  }
  function animView(tx, ty, tsc) {
    const a = { vx, vy, sc }, t0 = performance.now();
    const st = now => { const k = Math.min(1, (now - t0) / 380), e = 1 - Math.pow(1 - k, 3);
      vx = a.vx + (tx - a.vx) * e; vy = a.vy + (ty - a.vy) * e; sc = a.sc * Math.pow(tsc / a.sc, e); render(); if (k < 1) requestAnimationFrame(st); else save(); };
    requestAnimationFrame(st);
  }

  /* ---------- วางป้ายชื่อไม่ให้ทับกัน ---------- */
  function placeLabels(labels, segs, fixed) {
    const placed = [], out = [];
    const ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const hitSeg = (bx, sg) => { // Liang–Barsky
      const [x1, y1, x2, y2] = sg, dx = x2 - x1, dy = y2 - y1; let t0 = 0, t1 = 1;
      const p = [-dx, dx, -dy, dy], q = [x1 - bx[0], bx[2] - x1, y1 - bx[1], bx[3] - y1];
      for (let i = 0; i < 4; i++) {
        if (p[i] === 0) { if (q[i] < 0) return false; continue; }
        const t = q[i] / p[i];
        if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return true;
    };
    labels.forEach(L => {
      if (L.at && (L.at[0] < -40 || L.at[1] < -40 || L.at[0] > W + 40 || L.at[1] > H + 40)) return;
      const bw = Math.max(...L.lines.map(l => l.w * l.fs * .62)) + 8, bh = L.lines.reduce((s, l) => s + l.fs * 1.12, 0) + 2;
      const cands = [];
      if (L.cand) L.cand(bw, bh).forEach((c, i) => cands.push([c[0], c[1], i * 5]));
      else for (let g = 0; g < 5; g++) for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), r = L.r0 + [1, 9, 22, 38, 58][g];
        cands.push([L.at[0] + ux * (r + bw / 2), L.at[1] + uy * (r + bh / 2), 28 * (1 - (ux * L.pref[0] + uy * L.pref[1])) + g * 14]);
      }
      let best = null, bs = Infinity;
      cands.forEach(([cx, cy, base]) => {
        const b = [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2];
        let s = base;
        if (b[0] < 4 || b[1] < 4 || b[2] > W - 4 || b[3] > H - 4) s += 3000;
        for (const p of placed) { const o = ov(b, p); if (o > 0) s += 900 + o; }
        for (const f of fixed) { const o = ov(b, f); if (o > 0) s += f[4] * (12 + o * .04); }
        for (const sg of segs) if (hitSeg(b, sg)) s += sg[4];
        if (s < bs) { bs = s; best = b; }
      });
      if (!best) return;
      placed.push(best);
      const cx = (best[0] + best[2]) / 2; let y = best[1] + 1;
      L.lines.forEach(l => {
        const top = y; y += l.fs * 1.12;
        if (l.edit) { const w = l.w * l.fs * .6 + 10; out.push(`<rect class="ed-hit${edKey === l.edit ? " ed-on" : ""}" data-edit="${l.edit}" x="${cx - w / 2}" y="${top}" width="${w}" height="${l.fs * 1.12}" rx="7"/>`); }
        out.push(`<text class="${l.cls}" x="${cx}" y="${y - l.fs * .28}" text-anchor="middle">${l.html}</text>`);
      });
    });
    return out;
  }

  /* ---------- วาดกระดาน ---------- */
  let tAnim = 1, playing = false, hot = null, pend = null, mouse = null, edKey = null;
  function cycleOrder(f) {
    const n = f.pts.length;
    if (n < 3 || f.segs.length !== n) return null;
    const adj = f.pts.map(() => []);
    f.segs.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    if (adj.some(a => a.length !== 2)) return null;
    const ord = [0]; let prev = -1, cur = 0;
    for (;;) { const nx = adj[cur][0] !== prev ? adj[cur][0] : adj[cur][1]; if (nx === 0) break; if (ord.includes(nx)) return null; ord.push(nx); prev = cur; cur = nx; }
    return ord.length === n ? ord : null;
  }
  function lineDef() { // จุดหนึ่งบนเส้น ทิศทาง และชื่อสมการ
    const { kind, k } = S.ref;
    return { x: [[0, 0], [1, 0], "แกน X"], y: [[0, 0], [0, 1], "แกน Y"], yx: [[0, 0], [1, 1], "y = x"], ynx: [[0, 0], [1, -1], "y = −x"],
      xk: [[k, 0], [0, 1], `x = ${num(k)}`], yk: [[0, k], [1, 0], `y = ${num(k)}`] }[kind];
  }
  function render() {
    if (!W) return;
    ensureNames();
    const out = [], segs = [], fixed = [], labels = [];
    const G = steps(), [x0, y1] = toM(0, 0), [x1, y0] = toM(W, H);
    const seg = (a, b, w) => segs.push([X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), w]);
    { const sr = sv.getBoundingClientRect(); // แถบเครื่องมือบนกระดาน ห้ามป้ายไปอยู่ใต้
      ["#tools", ".zoom"].forEach(q => { const r = $(q).getBoundingClientRect(); fixed.push([r.left - sr.left - 4, r.top - sr.top - 4, r.right - sr.left + 4, r.bottom - sr.top + 4, 80]); }); }
    // ตาราง
    const lines = (st, cls) => {
      for (let i = Math.ceil(x0 / st); i * st <= x1; i++) out.push(`<line class="${cls}" x1="${X(i * st)}" y1="0" x2="${X(i * st)}" y2="${H}"/>`);
      for (let i = Math.ceil(y0 / st); i * st <= y1; i++) out.push(`<line class="${cls}" x1="0" y1="${Y(i * st)}" x2="${W}" y2="${Y(i * st)}"/>`);
    };
    if (G.showMinor) lines(G.minor, "grid");
    lines(G.major, "grid5");
    const ax = X(0), ay = Y(0);
    if (ay >= 0 && ay <= H) { out.push(`<line class="axis" x1="0" y1="${ay}" x2="${W}" y2="${ay}"/><path d="M${W},${ay} l-13,-7 v14Z" fill="#8a7097"/>`); segs.push([0, ay, W, ay, 40]); }
    if (ax >= 0 && ax <= W) { out.push(`<line class="axis" x1="${ax}" y1="0" x2="${ax}" y2="${H}"/><path d="M${ax},0 l-7,13 h14Z" fill="#8a7097"/>`); segs.push([ax, 0, ax, H, 40]); }
    // ตัวเลขบนแกน ติดขอบเมื่อแกนเลื่อนออกนอกจอ
    const tyX = Math.min(Math.max(ay + 18, 16), H - 6), txY = Math.min(Math.max(ax - 6, 34), W - 6);
    for (let i = Math.ceil(x0 / G.major); i * G.major <= x1; i++) if (i) {
      const v = i * G.major, s = num(v), w = s.length * 7.6, x = X(v);
      out.push(`<text class="tick" x="${x}" y="${tyX}" text-anchor="middle">${s}</text>`); fixed.push([x - w / 2, tyX - 12, x + w / 2, tyX + 3, 3]);
    }
    for (let i = Math.ceil(y0 / G.major); i * G.major <= y1; i++) if (i) {
      const v = i * G.major, s = num(v), w = s.length * 7.6, y = Y(v);
      out.push(`<text class="tick" x="${txY}" y="${y + 4.5}" text-anchor="end">${s}</text>`); fixed.push([txY - w, y - 8, txY, y + 6, 3]);
    }
    if (ax >= 0 && ax <= W && ay >= 0 && ay <= H) out.push(`<text class="tick" x="${ax - 6}" y="${ay + 18}" text-anchor="end">0</text>`);
    const lx = W - 14, ly = Math.min(Math.max(ay - 12, 18), H - 8);
    out.push(`<text class="axl" x="${lx}" y="${ly}" text-anchor="end">X</text>`); fixed.push([lx - 12, ly - 15, lx, ly + 2, 6]);
    const yx = Math.min(Math.max(ax + 12, 6), W - 20);
    out.push(`<text class="axl" x="${yx}" y="22">Y</text>`); fixed.push([yx, 6, yx + 12, 24, 6]);

    const F = S.fig, pts = F.pts.map(p => [p.x, p.y]), done = pts.map(p => mapP(p, 1)), cur = pts.map(p => mapP(p, tAnim));
    const showImg = (S.img || playing) && pts.length > 0;
    const ord = cycleOrder(F);

    // เส้นสะท้อน
    let mirror = null;
    if (S.mode === "ref" && S.ref.kind !== "pt") {
      const [p0, d, eq] = lineDef(), L = (W + H) / sc * 2, dl = Math.hypot(d[0], d[1]), u = [d[0] / dl, d[1] / dl];
      const a = [p0[0] - u[0] * L, p0[1] - u[1] * L], b = [p0[0] + u[0] * L, p0[1] + u[1] * L];
      out.push(`<line class="mirror" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`);
      seg(a, b, 300); mirror = { a, b, eq, u };
    }
    // เส้นช่วย
    if (S.guide && showImg) {
      if (S.mode === "tr") pts.forEach((p, i) => {
        const q = cur[i];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) * sc < 10) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>` + arrowHead(p, q)); seg(p, q, 25);
      });
      if (S.mode === "dil") { // รังสีจากจุดศูนย์กลางผ่านจุดและภาพ
        const c = [S.dil.cx, S.dil.cy];
        pts.forEach((p, i) => {
          const q = cur[i], rp = Math.hypot(p[0] - c[0], p[1] - c[1]), far = Math.max(rp, Math.hypot(q[0] - c[0], q[1] - c[1]));
          if (far * sc < 4) return;
          const dir = rp > 1e-9 ? [p[0] - c[0], p[1] - c[1]] : [q[0] - c[0], q[1] - c[1]], dl = Math.hypot(dir[0], dir[1]), ex = far + 14 / sc;
          const e = [c[0] + dir[0] / dl * ex, c[1] + dir[1] / dl * ex];
          const s = kVal() < 0 ? [c[0] - dir[0] / dl * ex, c[1] - dir[1] / dl * ex] : c;
          out.push(`<line class="guide" x1="${X(s[0])}" y1="${Y(s[1])}" x2="${X(e[0])}" y2="${Y(e[1])}"/>`); seg(s, e, 25);
        });
      }
      if (S.mode === "rot") {
        const c = [S.rot.cx, S.rot.cy], n = 40, sweep = rad(S.rot.ang * S.rot.dir * tAnim);
        pts.forEach((p, i) => {
          out.push(`<line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(p[0])}" y2="${Y(p[1])}" style="opacity:.5"/><line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(cur[i][0])}" y2="${Y(cur[i][1])}" style="opacity:.5"/>`);
          seg(c, p, 12); seg(c, cur[i], 12);
          const rq = Math.hypot(p[0] - c[0], p[1] - c[1]), aq = Math.atan2(p[1] - c[1], p[0] - c[0]);
          if (rq * sc < 6 || Math.abs(sweep) < .01) return;
          const path = []; for (let k = 0; k <= n; k++) { const a = aq + sweep * k / n; path.push([c[0] + rq * Math.cos(a), c[1] + rq * Math.sin(a)]); }
          out.push(`<path class="guide" style="opacity:.8" d="M${path.map(P).join(" L")}"/>`);
          for (let k = 0; k < n; k += 4) seg(path[k], path[k + 4], 20);
        });
      }
      if (S.mode === "ref") pts.forEach((p, i) => {
        const q = done[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d * sc < 4) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`); seg(p, q, 25);
        const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, t = 7 / sc;
        [.25, .75].forEach(f => { const c = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; out.push(`<line class="gsolid" x1="${X(c[0] + uy * t)}" y1="${Y(c[1] - ux * t)}" x2="${X(c[0] - uy * t)}" y2="${Y(c[1] + ux * t)}"/>`); });
        if (mirror) { // มุมฉากที่เส้นสะท้อน
          const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = 10 / sc, v = mirror.u;
          out.push(`<path class="gsolid" d="M${P([m[0] - ux * s, m[1] - uy * s])} L${P([m[0] - ux * s + v[0] * s, m[1] - uy * s + v[1] * s])} L${P([m[0] + v[0] * s, m[1] + v[1] * s])}"/>`);
        }
      });
    }
    // ส่วนโค้งบอกมุมหมุน
    let angLabel = null;
    if (S.mode === "rot" && showImg) {
      const c = [S.rot.cx, S.rot.cy], p = pts.find(q => Math.hypot(q[0] - c[0], q[1] - c[1]) * sc > 20) || pts[0];
      const r = Math.hypot(p[0] - c[0], p[1] - c[1]), a0 = Math.atan2(p[1] - c[1], p[0] - c[0]), sweep = rad(S.rot.ang * S.rot.dir * tAnim);
      if (r * sc > 6 && Math.abs(sweep) > .01) {
        const rr = Math.min(r, Math.max(34 / sc, r * .5)), n = 40, arc = [];
        for (let k = 0; k <= n; k++) { const a = a0 + sweep * k / n; arc.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
        out.push(`<path class="gsolid" style="stroke-width:3" d="M${arc.map(P).join(" L")}"/>` + arrowHead(arc[n - 3], arc[n], 12));
        for (let k = 0; k < n; k += 4) seg(arc[k], arc[k + 4], 160);
        const am = a0 + sweep / 2, deg = Math.round(Math.abs(S.rot.ang * tAnim)), nm = S.names.ang;
        angLabel = { at: [X(c[0] + rr * Math.cos(am)), Y(c[1] + rr * Math.sin(am))], pref: [Math.cos(am), -Math.sin(am)], r0: 4,
          lines: [{ html: (nm ? svgName(nm) + " = " : "") + deg + "°", w: (nm ? nameW(nm) + 3 : 0) + String(deg).length + .7, fs: 16, cls: "alab", edit: "ang" }] };
      }
    }
    // รูปต้นแบบและภาพที่ได้
    const drawFig = (P2, fcls, scls, w) => {
      if (ord) out.push(`<path class="${fcls}" d="M${ord.map(i => P(P2[i])).join(" L")} Z"/>`);
      F.segs.forEach(([a, b]) => { out.push(`<line class="${scls}" x1="${X(P2[a][0])}" y1="${Y(P2[a][1])}" x2="${X(P2[b][0])}" y2="${Y(P2[b][1])}"/>`); seg(P2[a], P2[b], w); });
    };
    drawFig(pts, "ofill", "oseg", 300);
    if (showImg) {
      if (playing && tAnim < 1 && ord) out.push(`<path class="ghost" d="M${ord.map(i => P(done[i])).join(" L")} Z"/>`);
      drawFig(cur, "mfill", "mseg", 300);
    }
    // เส้นยางขณะสร้างเส้น
    if (S.tool === "seg" && pend != null && mouse && F.pts[pend]) out.push(`<line class="rubber" x1="${X(F.pts[pend].x)}" y1="${Y(F.pts[pend].y)}" x2="${mouse[0]}" y2="${mouse[1]}"/>`);
    // จุดศูนย์กลาง
    const ck = centerKeys()[0];
    if (ck) {
      const c = ck === "ctr" ? [S.rot.cx, S.rot.cy] : ck === "dctr" ? [S.dil.cx, S.dil.cy] : [S.ref.px, S.ref.py], n = S.names[ck];
      out.push(`<circle class="ctr${hot === ck ? " hot" : ""}" cx="${X(c[0])}" cy="${Y(c[1])}" r="8"/><circle cx="${X(c[0])}" cy="${Y(c[1])}" r="2.6" fill="#ff5e8a"/>`);
      fixed.push([X(c[0]) - 11, Y(c[1]) - 11, X(c[0]) + 11, Y(c[1]) + 11, 40]);
      const ln = [{ html: svgName(n), w: nameW(n), fs: 17, cls: "mlab", edit: ck }];
      if (S.coord) ln.push({ html: pair(c), w: pair(c).length * .92, fs: 13.5, cls: "cd lc" });
      labels.push({ at: [X(c[0]), Y(c[1])], pref: [-.7, .7], r0: 9, lines: ln });
    }
    // จุดยอด
    const pref = (P2, i) => {
      if (P2.length < 2) return [-.7, -.7];
      const cx = P2.reduce((s, q) => s + q[0], 0) / P2.length, cy = P2.reduce((s, q) => s + q[1], 0) / P2.length;
      const dx = P2[i][0] - cx, dy = -(P2[i][1] - cy), L = Math.hypot(dx, dy);
      return L < 1e-6 ? [-.7, -.7] : [dx / L, dy / L];
    };
    const vLabels = (P2, prime, cls) => P2.forEach((p, i) => {
      const n = F.pts[i].n, ln = [{ html: svgName(n, prime), w: nameW(n, prime), fs: 19, cls: "lbl " + cls, edit: "p" + i }];
      if (S.coord && !(prime && playing)) ln.push({ html: pair(p), w: pair(p).length * .92, fs: 13.5, cls: "cd " + cls });
      labels.push({ at: [X(p[0]), Y(p[1])], pref: pref(P2, i), r0: 8, lines: ln });
    });
    pts.forEach((p, i) => {
      out.push(`<circle class="vx vo${hot === "p" + i ? " hot" : ""}${pend === i ? " pend" : ""}" cx="${X(p[0])}" cy="${Y(p[1])}" r="7"/>`);
      fixed.push([X(p[0]) - 9, Y(p[1]) - 9, X(p[0]) + 9, Y(p[1]) + 9, 40]);
    });
    if (showImg) cur.forEach(p => { out.push(`<circle class="vx vm" cx="${X(p[0])}" cy="${Y(p[1])}" r="7"/>`); fixed.push([X(p[0]) - 9, Y(p[1]) - 9, X(p[0]) + 9, Y(p[1]) + 9, 40]); });
    vLabels(pts, false, "lo");
    if (showImg) vLabels(cur, true, "lm");
    if (angLabel) labels.push(angLabel);
    if (mirror) {
      const nm = S.names.line, txt = nm ? `${svgName(nm)} (${mirror.eq})` : mirror.eq, w = (nm ? nameW(nm) + 1.6 : 0) + mirror.eq.length * .86;
      const A = [X(mirror.a[0]), Y(mirror.a[1])], B = [X(mirror.b[0]), Y(mirror.b[1])], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy), nx = -dy / dl, ny = dx / dl;
      labels.push({ lines: [{ html: txt, w, fs: 17, cls: "mlab", edit: "line" }], cand: (bw, bh) => {
        const c = [], off = Math.abs(nx) * bw / 2 + Math.abs(ny) * bh / 2 + 8, t = clipT(A, B);
        [.93, .07, .85, .15, .75, .25, .65, .35, .55, .45].forEach(f => {
          const u = t[0] + (t[1] - t[0]) * f, px = A[0] + dx * u, py = A[1] + dy * u;
          c.push([px + nx * off, py + ny * off], [px - nx * off, py - ny * off]);
        });
        return c;
      } });
    }
    out.push(...placeLabels(labels, segs, fixed));
    sv.innerHTML = out.join("");
    renderSide(done);
  }
  function clipT(A, B) { // ช่วงพารามิเตอร์ของเส้นที่อยู่ในกรอบจอ
    let t0 = 0, t1 = 1; const dx = B[0] - A[0], dy = B[1] - A[1];
    [[-dx, A[0] - 20], [dx, W - 20 - A[0]], [-dy, A[1] - 20], [dy, H - 20 - A[1]]].forEach(([p, q]) => {
      if (p === 0) return; const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    });
    return t0 <= t1 ? [t0, t1] : [.45, .55];
  }
  function arrowHead(a, b, size = 12) {
    const dx = X(b[0]) - X(a[0]), dy = Y(b[1]) - Y(a[1]), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, bx = X(b[0]), by = Y(b[1]);
    return `<path style="fill:var(--gold)" d="M${bx},${by} L${bx - ux * size - uy * size * .55},${by - uy * size + ux * size * .55} L${bx - ux * size + uy * size * .55},${by - uy * size - ux * size * .55}Z"/>`;
  }

  /* ---------- แผงด้านข้าง ---------- */
  function ruleText() {
    if (S.mode === "tr") {
      const { a, b } = S.tr;
      return `เลื่อนขนานด้วยเวกเตอร์ <b>[${num(a)}, ${num(b)}]</b><br>ไป${a >= 0 ? "ทางขวา" : "ทางซ้าย"} ${num(Math.abs(a))} หน่วย และ${b >= 0 ? "ขึ้น" : "ลง"} ${num(Math.abs(b))} หน่วย<br><b>(x, y) → (${signed("x", a)}, ${signed("y", b)})</b>`;
    }
    if (S.mode === "rot") {
      const { cx, cy, ang, dir } = S.rot, eff = ((ang * dir) % 360 + 360) % 360, an = S.names.ang;
      let f = "";
      if (cx === 0 && cy === 0) f = { 0: "(x, y)", 90: "(−y, x)", 180: "(−x, −y)", 270: "(y, −x)" }[eff] || "";
      return `หมุนรอบจุด <b>${htmlName(S.names.ctr)} ${pair([cx, cy])}</b> ${dir > 0 ? "ทวนเข็มนาฬิกา" : "ตามเข็มนาฬิกา"} <b>${an ? htmlName(an) + " = " : ""}${ang}°</b>` + (f ? `<br><b>(x, y) → ${f}</b>` : "");
    }
    if (S.mode === "dil") {
      const { cx, cy } = S.dil, k = kVal(), abs = kText(true).replace("−", "");
      const what = k === 1 ? "ได้รูปเท่าเดิม" : k === -1 ? "ได้รูปเท่าเดิมแต่กลับหัว" : Math.abs(k) > 1 ? `ภาพขยายเป็น ${abs} เท่าของรูปเดิม` : `ภาพย่อเป็น ${abs} เท่าของรูปเดิม`;
      const side = k < 0 ? " และอยู่คนละข้างของจุดศูนย์กลาง" : "";
      const ex = v => k === 1 ? v : k === -1 ? "−" + v : `${kText(true)}${v}`;
      const f = cx === 0 && cy === 0 ? `<br><b>(x, y) → (${ex("x")}, ${ex("y")})</b>` : "";
      return `ย่อขยายด้วยจุดศูนย์กลาง <b>${htmlName(S.names.dctr)} ${pair([cx, cy])}</b> อัตราส่วน <b>k = ${kText(true)}</b><br>${what}${side}${f}`;
    }
    const { kind, k, px, py } = S.ref, ln = S.names.line ? htmlName(S.names.line) + " " : "";
    const T = { x: [`${ln}แกน X`, "(x, −y)"], y: [`${ln}แกน Y`, "(−x, y)"], yx: [`เส้นตรง ${ln}y = x`, "(y, x)"], ynx: [`เส้นตรง ${ln}y = −x`, "(−y, −x)"],
      xk: [`เส้นตรง ${ln}x = ${num(k)}`, `(${k === 0 ? "−x" : num(2 * k) + " − x"}, y)`], yk: [`เส้นตรง ${ln}y = ${num(k)}`, `(x, ${k === 0 ? "−y" : num(2 * k) + " − y"})`],
      pt: [`จุด ${htmlName(S.names.rpt)} ${pair([px, py])}`, `(${px === 0 ? "−x" : num(2 * px) + " − x"}, ${py === 0 ? "−y" : num(2 * py) + " − y"})`] }[kind];
    return `สะท้อนข้าม<b>${T[0]}</b><br><b>(x, y) → ${T[1]}</b>`;
  }
  function renderSide(done) {
    $("#rule").innerHTML = ruleText();
    $("#coords").innerHTML = S.fig.pts.length ? S.fig.pts.map((p, i) => `<div class="cp"><span class="a">${htmlName(p.n)} ${pair([p.x, p.y])}</span><span class="b">${S.img ? `${htmlName(p.n, true)} ${pair(done[i])}` : `<span class="q">${htmlName(p.n, true)} (?, ?)</span>`}</span></div>`).join("")
      : `<div class="cp"><span class="q">ยังไม่มีจุด เลือกสร้างจุดแล้วแตะบนกระดาน</span></div>`;
    $$(".stepper").forEach(st => { const [g, k] = st.dataset.k.split("."); $("b", st).textContent = num(S[g][k]); });
    $("#angRange").value = S.rot.ang; $("#angTxt").textContent = S.rot.ang + "°";
    $$("#angChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.a === S.rot.ang));
    $$("#kChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.p * S.dil.q === +c.dataset.q * S.dil.p));
    $$("#dirSeg button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.dir === S.rot.dir));
    $$("#refChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.k === S.ref.kind));
    $$("#shapeChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.s === S.shape));
    $("#refK").hidden = !["xk", "yk"].includes(S.ref.kind); $("#refKLab").textContent = S.ref.kind === "xk" ? "x =" : "y =";
    $("#refP").hidden = S.ref.kind !== "pt";
    $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.mode === S.mode));
    $$(".opts").forEach(o => o.classList.toggle("on", o.dataset.for === S.mode));
    $$("#tools button").forEach(b => b.setAttribute("aria-pressed", b.dataset.tool === S.tool));
    $("#tgCoord").setAttribute("aria-pressed", S.coord); $("#tgGuide").setAttribute("aria-pressed", S.guide); $("#tgImg").setAttribute("aria-pressed", S.img);
  }
  const upd = () => { save(); render(); };

  /* ---------- ปุ่มต่างๆ ---------- */
  $$("#tabs button").forEach(b => b.onclick = () => { S.mode = b.dataset.mode; tAnim = 1; closeEd(); upd(); });
  const LIM = { "tr.a": [-50, 50], "tr.b": [-50, 50], "rot.cx": [-50, 50], "rot.cy": [-50, 50], "ref.k": [-50, 50], "ref.px": [-50, 50], "ref.py": [-50, 50],
    "dil.cx": [-50, 50], "dil.cy": [-50, 50], "dil.p": [-9, 9], "dil.q": [1, 9] };
  $$(".stepper").forEach(st => $$("button", st).forEach(b => b.onclick = () => {
    const [g, k] = st.dataset.k.split("."), [lo, hi] = LIM[st.dataset.k];
    let v = Math.round(S[g][k]) + +b.dataset.d;
    if (st.dataset.k === "dil.p" && v === 0) v += +b.dataset.d;   // k เป็น 0 ไม่ได้
    S[g][k] = Math.max(lo, Math.min(hi, v)); tAnim = 1; upd();
  }));
  $("#rotOrigin").onclick = () => { S.rot.cx = 0; S.rot.cy = 0; upd(); };
  $("#dilOrigin").onclick = () => { S.dil.cx = 0; S.dil.cy = 0; upd(); };
  [30, 45, 60, 90, 180, 270].forEach(a => $("#angChips").insertAdjacentHTML("beforeend", `<button class="chip" data-a="${a}"><span class="math">${a}°</span></button>`));
  $$("#angChips .chip").forEach(c => c.onclick = () => { S.rot.ang = +c.dataset.a; tAnim = 1; upd(); });
  [[2, 1], [3, 1], [1, 2], [1, 3], [3, 2], [-1, 1], [-2, 1], [-1, 2]].forEach(([p, q]) => $("#kChips").insertAdjacentHTML("beforeend",
    `<button class="chip" data-p="${p}" data-q="${q}"><span class="math">${p < 0 ? "−" : ""}${q === 1 ? Math.abs(p) : `<span class="frac">${Math.abs(p)}<i>${q}</i></span>`}</span></button>`));
  $$("#kChips .chip").forEach(c => c.onclick = () => { S.dil.p = +c.dataset.p; S.dil.q = +c.dataset.q; tAnim = 1; upd(); });
  $("#angRange").oninput = e => { S.rot.ang = +e.target.value; tAnim = 1; upd(); };
  $$("#dirSeg button").forEach(b => b.onclick = () => { S.rot.dir = +b.dataset.dir; upd(); });
  [["x", "แกน X"], ["y", "แกน Y"], ["yx", "y = x"], ["ynx", "y = −x"], ["xk", "x = k"], ["yk", "y = k"], ["pt", "จุด"]].forEach(([k, l]) =>
    $("#refChips").insertAdjacentHTML("beforeend", `<button class="chip" data-k="${k}"><span class="math">${l}</span></button>`));
  $$("#refChips .chip").forEach(c => c.onclick = () => { S.ref.kind = c.dataset.k; tAnim = 1; upd(); });
  Object.entries(SHAPES).forEach(([k, s]) => $("#shapeChips").insertAdjacentHTML("beforeend", `<button class="chip" data-s="${k}">${s.name}</button>`));
  $$("#shapeChips .chip").forEach(c => c.onclick = () => { S.shape = c.dataset.s; S.fig = figFrom(S.shape); pend = null; tAnim = 1; upd(); });
  $("#drawOwn").onclick = () => { S.shape = "custom"; S.fig = { pts: [], segs: [] }; setTool("point"); upd(); };
  $("#tgCoord").onclick = () => { S.coord = !S.coord; upd(); };
  $("#tgGuide").onclick = () => { S.guide = !S.guide; upd(); };
  $("#tgImg").onclick = () => { S.img = !S.img; upd(); if (!S.img) toast("ซ่อนภาพที่ได้แล้ว ให้นักเรียนลองหาเองก่อน"); };
  const TOOL_HINT = { move: "ลากจุดเพื่อย้าย ลากพื้นที่ว่างเพื่อเลื่อนกระดาน", point: "แตะบนกระดานเพื่อสร้างจุด", seg: "แตะจุดแรกแล้วแตะจุดถัดไปเพื่อลากเส้น แตะจุดเดิมซ้ำเพื่อจบ", del: "แตะจุดหรือเส้นที่ต้องการลบ" };
  function setTool(t) { S.tool = t; pend = null; closeEd(); hint(TOOL_HINT[t]); render(); save(); }
  $$("#tools button").forEach(b => b.onclick = () => setTool(b.dataset.tool));
  $("#zIn").onclick = () => { zoomAt(W / 2, H / 2, 1.4); upd(); };
  $("#zOut").onclick = () => { zoomAt(W / 2, H / 2, 1 / 1.4); upd(); };
  $("#zHome").onclick = () => animView(0, 0, baseSc());
  let ht;
  function hint(m) { const el = $("#hint"); el.textContent = m; el.classList.add("on"); clearTimeout(ht); ht = setTimeout(() => el.classList.remove("on"), 2600); }

  /* ---------- เล่นการแปลง ---------- */
  const playBtn = $("#playBtn");
  playBtn.onclick = () => {
    if (playing || !S.fig.pts.length) return;
    playing = true; playBtn.classList.add("going"); closeEd();
    const t0 = performance.now(), dur = S.mode === "rot" ? 1800 + Math.abs(S.rot.ang) * 3 : 1700;
    const step = now => {
      const k = Math.min((now - t0) / dur, 1);
      let t = k < .08 ? 0 : (k - .08) / .92; t = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; tAnim = t;
      render();
      if (k < 1) requestAnimationFrame(step);
      else { playing = false; tAnim = 1; playBtn.classList.remove("going"); if (!S.img) S.img = true; upd(); }
    };
    requestAnimationFrame(step);
  };

  /* ---------- ลาก แตะ ซูม ---------- */
  const local = e => { const r = sv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function centerPos(ck) { return ck === "ctr" ? [S.rot.cx, S.rot.cy] : ck === "dctr" ? [S.dil.cx, S.dil.cy] : [S.ref.px, S.ref.py]; }
  function pickPx(px, py, touch) {
    const R = touch ? 22 : 13, c = [];
    S.fig.pts.forEach((p, i) => c.push(["p" + i, X(p.x), Y(p.y)]));
    const ck = centerKeys()[0];
    if (ck && S.tool === "move") { const q = centerPos(ck); c.unshift([ck, X(q[0]), Y(q[1])]); }
    if (S.mode === "tr" && S.img && S.tool === "move") S.fig.pts.forEach((p, i) => { const q = mapP([p.x, p.y]); c.push(["m" + i, X(q[0]), Y(q[1])]); });
    let best = null, bd = R;
    c.forEach(([h, x, y]) => { const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = h; } });
    if (!best && S.tool === "move" && S.mode === "ref" && (S.ref.kind === "xk" || S.ref.kind === "yk")) {
      const d = S.ref.kind === "xk" ? Math.abs(px - X(S.ref.k)) : Math.abs(py - Y(S.ref.k));
      if (d < R * .8) best = "line";
    }
    return best;
  }
  function pickSeg(px, py, touch) {
    let best = -1, bd = touch ? 16 : 9;
    S.fig.segs.forEach(([a, b], i) => {
      const A = [X(S.fig.pts[a].x), Y(S.fig.pts[a].y)], B = [X(S.fig.pts[b].x), Y(S.fig.pts[b].y)], dx = B[0] - A[0], dy = B[1] - A[1];
      const t = Math.max(0, Math.min(1, ((px - A[0]) * dx + (py - A[1]) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - A[0] - dx * t, py - A[1] - dy * t);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function addPoint(px, py) {
    const g = steps(), [mx, my] = toM(px, py), x = snapV(mx, g.snap), y = snapV(my, g.snap);
    const ex = S.fig.pts.findIndex(p => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9);
    if (ex >= 0) return ex;
    S.fig.pts.push({ x, y, n: nextName(centerKeys().map(k => S.names[k])) });
    S.shape = "custom";
    return S.fig.pts.length - 1;
  }
  function delPoint(i) {
    S.fig.pts.splice(i, 1);
    S.fig.segs = S.fig.segs.filter(s => s[0] !== i && s[1] !== i).map(s => s.map(v => v > i ? v - 1 : v));
    S.shape = "custom";
  }
  const ptrs = new Map(); let act = null;
  sv.addEventListener("pointerdown", e => {
    const [px, py] = local(e), touch = e.pointerType === "touch";
    ptrs.set(e.pointerId, [px, py]); sv.setPointerCapture(e.pointerId);
    if (ptrs.size === 2) { // หยิกสองนิ้วเพื่อซูม
      const [a, b] = [...ptrs.values()];
      act = { type: "pinch", d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sc, vx, vy };
      hot = null; return;
    }
    if (!ed.hidden) closeEd();
    const edT = e.target.closest && e.target.closest("[data-edit]");
    if (edT && !playing && (S.tool === "move" || S.tool === "point")) { act = { type: "none" }; openEd(edT.dataset.edit, px, py); e.preventDefault(); return; }
    const h = playing ? null : pickPx(px, py, touch);
    if (S.tool === "move" && h) { act = { type: "drag", h }; hot = h; render(); }
    else if (S.tool === "point" && h && h[0] === "p") { act = { type: "drag", h }; hot = h; render(); }
    else act = { type: "tap", x: px, y: py, vx, vy, touch, moved: false };
    e.preventDefault();
  });
  sv.addEventListener("pointermove", e => {
    const [px, py] = local(e), touch = e.pointerType === "touch";
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [px, py]);
    if (act && act.type === "pinch") {
      if (ptrs.size < 2) return;
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      vx = act.vx; vy = act.vy; sc = act.sc;
      const [mx, my] = toM(act.m[0], act.m[1]);
      sc = Math.max(3, Math.min(600, act.sc * d / act.d));
      vx = mx - (m[0] - W / 2) / sc; vy = my + (m[1] - H / 2) / sc;
      render(); return;
    }
    if (!act || act.type === "none") {
      if (S.tool === "seg") { mouse = [px, py]; if (pend != null) render(); }
      if (!touch) sv.style.cursor = e.target.closest && e.target.closest("[data-edit]") && (S.tool === "move" || S.tool === "point") ? "text" : pickPx(px, py) ? "grab" : S.tool === "move" ? "default" : "crosshair";
      return;
    }
    if (act.type === "tap") {
      if (Math.hypot(px - act.x, py - act.y) > 6) act.moved = true;
      if (act.moved) { vx = act.vx - (px - act.x) / sc; vy = act.vy + (py - act.y) / sc; sv.style.cursor = "grabbing"; render(); }
      return;
    }
    if (act.type !== "drag") return;
    sv.style.cursor = "grabbing";
    const g = steps(), [mx, my] = toM(px, py), sx = snapV(mx, g.snap), sy = snapV(my, g.snap), h = act.h;
    let ch = false;
    if (h[0] === "p") { const p = S.fig.pts[+h.slice(1)]; if (p.x !== sx || p.y !== sy) { p.x = sx; p.y = sy; S.shape = "custom"; ch = true; } }
    else if (h[0] === "m") { const p = S.fig.pts[+h.slice(1)], a = clean(sx - p.x), b = clean(sy - p.y); if (a !== S.tr.a || b !== S.tr.b) { S.tr.a = a; S.tr.b = b; ch = true; } }
    else if (h === "ctr") { if (S.rot.cx !== sx || S.rot.cy !== sy) { S.rot.cx = sx; S.rot.cy = sy; ch = true; } }
    else if (h === "dctr") { if (S.dil.cx !== sx || S.dil.cy !== sy) { S.dil.cx = sx; S.dil.cy = sy; ch = true; } }
    else if (h === "rpt") { if (S.ref.px !== sx || S.ref.py !== sy) { S.ref.px = sx; S.ref.py = sy; ch = true; } }
    else if (h === "line") { const k = S.ref.kind === "xk" ? sx : sy; if (k !== S.ref.k) { S.ref.k = k; ch = true; } }
    if (ch) render();
  });
  function endPtr(e) {
    ptrs.delete(e.pointerId);
    if (!act) return;
    const a = act;
    if (a.type === "pinch") { if (ptrs.size === 0) { act = null; save(); } else act = { type: "none" }; return; }
    act = null; hot = null; sv.style.cursor = "";
    if (a.type === "tap" && !a.moved && !playing) {
      const touch = a.touch;
      if (S.tool === "point") { addPoint(a.x, a.y); upd(); return; }
      if (S.tool === "seg") {
        const h = pickPx(a.x, a.y, touch), i = h && h[0] === "p" ? +h.slice(1) : addPoint(a.x, a.y);
        if (pend == null) pend = i;
        else if (i === pend) pend = null;
        else {
          if (!S.fig.segs.some(([u, v]) => (u === pend && v === i) || (u === i && v === pend))) S.fig.segs.push([pend, i]);
          S.shape = "custom"; pend = i;
        }
        mouse = [a.x, a.y]; upd(); return;
      }
      if (S.tool === "del") {
        const h = pickPx(a.x, a.y, touch);
        if (h && h[0] === "p") { delPoint(+h.slice(1)); upd(); return; }
        const s = pickSeg(a.x, a.y, touch);
        if (s >= 0) { S.fig.segs.splice(s, 1); S.shape = "custom"; upd(); }
        return;
      }
    }
    upd();
  }
  sv.addEventListener("pointerup", endPtr); sv.addEventListener("pointercancel", endPtr);
  sv.addEventListener("pointerleave", () => { if (S.tool === "seg" && pend != null) { mouse = null; render(); } });
  // ล้อเมาส์ซูม ปัดสองนิ้วบนแทร็กแพดเลื่อนกระดาน หยิกบนแทร็กแพดซูม
  let wheelSave;
  box.addEventListener("wheel", e => {
    if (e.target.closest(".ed")) return;
    e.preventDefault();
    const [px, py] = local(e);
    const mouseWheel = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || mouseWheel) zoomAt(px, py, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022) * (e.deltaMode ? 30 : 1)));
    else { vx += e.deltaX / sc; vy -= e.deltaY / sc; }
    render(); clearTimeout(wheelSave); wheelSave = setTimeout(save, 300);
  }, { passive: false });
  // Safari บน Mac ส่งท่าทางหยิกเป็น gesture
  let gs0 = 1;
  box.addEventListener("gesturestart", e => { e.preventDefault(); gs0 = 1; });
  box.addEventListener("gesturechange", e => { e.preventDefault(); const [px, py] = local(e); zoomAt(px, py, e.scale / gs0); gs0 = e.scale; render(); });
  box.addEventListener("gestureend", e => { e.preventDefault(); save(); });

  /* ---------- กล่องตั้งชื่อ ---------- */
  const ed = $("#ed"), edIn = $("#edIn"), edMsg = $("#edMsg"), edDeg = $("#edDeg");
  const GREEK = { theta: "θ", alpha: "α", beta: "β", phi: "φ", gamma: "γ" };
  const subToDigit = s => s.replace(/[₀-₉]/g, c => SUBD.indexOf(c));
  const normPt = s => { s = subToDigit(s.trim().replace(/\s+/g, "").replace(/[′'’`ʹ″]/g, "")); return /^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s; };
  const normLow = s => { s = subToDigit(s.trim().replace(/\s+/g, "")); const g = GREEK[s.toLowerCase()]; if (g) return g; return /^[A-Z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s; };
  function chips(list) {
    $("#edChips").innerHTML = list.map(([v, l]) => `<button class="chip" data-v="${esc(v)}">${l}</button>`).join("");
    $$("#edChips .chip").forEach(c => c.onclick = () => {
      const v = c.dataset.v;
      if (v.startsWith("set:")) { // ตั้งชื่อทั้งรูปตามลำดับ
        const avoid = centerKeys().map(q => S.names[q]); let code = v.charCodeAt(4);
        S.fig.pts.forEach(p => { while (avoid.includes(String.fromCharCode(code)) || String.fromCharCode(code) === "O") code++; p.n = code <= 90 ? String.fromCharCode(code) : "P" + (code - 90); code++; });
        ed.hidden = true; edKey = null; upd(); toast("ตั้งชื่อจุดใหม่ทั้งรูปแล้ว"); return;
      }
      edIn.value = v; commit();
    });
  }
  function openEd(key, px, py) {
    edKey = key; edMsg.textContent = ""; edMsg.className = "ed-msg";
    $("#edDegRow").hidden = key !== "ang";
    if (key[0] === "p") {
      const p = S.fig.pts[+key.slice(1)];
      $("#edTitle").innerHTML = `ชื่อจุด ${htmlName(p.n)} และภาพ ${htmlName(p.n, true)}`;
      edIn.value = p.n; edIn.placeholder = "เช่น P หรือ P1";
      chips([["set:A", "A B C …"], ["set:P", "P Q R …"], ["set:K", "K L M …"], ["set:D", "D E F …"]]);
    } else if (key === "ctr" || key === "dctr" || key === "rpt") {
      $("#edTitle").textContent = key === "ctr" ? "ชื่อจุดหมุน" : key === "dctr" ? "ชื่อจุดศูนย์กลางการย่อขยาย" : "ชื่อจุดที่ใช้สะท้อน";
      edIn.value = S.names[key]; edIn.placeholder = "เช่น O";
      chips([["O", "O"], ["C", "C"], ["M", "M"]]);
    } else if (key === "ang") {
      $("#edTitle").textContent = "ชื่อมุมที่หมุน";
      edIn.value = S.names.ang; edIn.placeholder = "เช่น θ หรือ α"; edDeg.value = S.rot.ang;
      chips([["θ", "θ"], ["α", "α"], ["β", "β"], ["φ", "φ"], ["", "ไม่ตั้งชื่อ"]]);
    } else {
      $("#edTitle").textContent = "ชื่อเส้นสะท้อน";
      edIn.value = S.names.line; edIn.placeholder = "เช่น ℓ หรือ m";
      chips([["ℓ", "ℓ"], ["m", "m"], ["n", "n"], ["", "ไม่ตั้งชื่อ"]]);
    }
    ed.hidden = false;
    const bw = ed.offsetWidth, bh = ed.offsetHeight;
    ed.style.left = Math.max(8, Math.min(W - bw - 8, px + 14)) + "px";
    ed.style.top = Math.max(8, Math.min(H - bh - 8, py + 14)) + "px";
    render();
    setTimeout(() => { edIn.focus(); edIn.select(); }, 30);
  }
  function closeEd() { if (ed.hidden) return; ed.hidden = true; edKey = null; render(); }
  const bad = m => { edMsg.textContent = m; edMsg.className = "ed-msg"; edIn.focus(); return false; };
  function commit() {
    const key = edKey, raw = edIn.value;
    if (!key) return;
    if (key[0] === "p" || key === "ctr" || key === "dctr" || key === "rpt") {
      const n = normPt(raw);
      if (!/^[A-Z][0-9]{0,2}$/.test(n)) return bad("ชื่อจุดใช้อักษรภาษาอังกฤษตัวพิมพ์ใหญ่ 1 ตัว ตามด้วยตัวเลขห้อยได้ เช่น P หรือ P1");
      const self = key[0] === "p" ? +key.slice(1) : -1;
      const others = S.fig.pts.filter((_, j) => j !== self).map(p => p.n).concat(centerKeys().filter(k => k !== key).map(k => S.names[k]));
      if (others.includes(n)) return bad(`ชื่อ ${n} ใช้กับจุดอื่นแล้ว จุดแต่ละจุดต้องมีชื่อไม่ซ้ำกัน`);
      if (self >= 0) S.fig.pts[self].n = n; else S.names[key] = n;
      toast(self >= 0 ? `ตั้งชื่อเป็น ${n} แล้ว ภาพที่ได้คือ ${n}′` : `ตั้งชื่อเป็น ${n} แล้ว`);
    } else if (key === "ang") {
      const n = normLow(raw), d = Math.round(+edDeg.value);
      if (n && !/^([α-ω]|[a-z])[0-9]?$/.test(n)) return bad("ชื่อมุมใช้อักษรกรีกหรืออักษรอังกฤษตัวพิมพ์เล็ก เช่น θ หรือ α");
      if (!(d >= 1 && d <= 360)) return bad("ขนาดมุมต้องอยู่ระหว่าง 1 ถึง 360 องศา");
      S.names.ang = n; S.rot.ang = d; tAnim = 1;
    } else {
      const n = normLow(raw);
      if (n === "x" || n === "y") return bad("ห้ามใช้ x หรือ y เพราะเป็นชื่อแกนและตัวแปรในสมการ");
      if (n && !/^(ℓ|[a-z])[0-9]?$/.test(n)) return bad("ชื่อเส้นตรงใช้อักษรอังกฤษตัวพิมพ์เล็ก หรือ ℓ เช่น ℓ หรือ m");
      S.names.line = n;
    }
    ed.hidden = true; edKey = null; upd();
  }
  $("#edOk").onclick = commit;
  $("#edX").onclick = closeEd;
  [edIn, edDeg].forEach(el => el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); commit(); } if (e.key === "Escape") closeEd(); }));
  edIn.addEventListener("input", () => { // บอกการแปลงชื่อให้เป็นไปตามหลัก
    if (!edKey) return;
    const raw = edIn.value, ptKey = edKey[0] === "p" || edKey === "ctr" || edKey === "dctr" || edKey === "rpt";
    if (edKey[0] === "p" && /[′'’`]/.test(raw)) { edMsg.textContent = "ไม่ต้องใส่ ′ เอง ภาพที่ได้จะเติมให้อัตโนมัติ"; edMsg.className = "ed-msg ok"; }
    else if (ptKey && /^[a-z]/.test(raw)) { edMsg.textContent = "ชื่อจุดใช้ตัวพิมพ์ใหญ่ ระบบจะเปลี่ยนให้"; edMsg.className = "ed-msg ok"; }
    else edMsg.textContent = "";
  });
  ed.addEventListener("pointerdown", e => e.stopPropagation());
  document.addEventListener("keydown", e => { if (e.key === "Escape") { if (!ed.hidden) closeEd(); else if (pend != null) { pend = null; render(); } } });

  let tt;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 1900); }

  new ResizeObserver(resize).observe(box);
  resize();
  window.__tf = { S: () => S, render, view: () => ({ vx, vy, sc, W, H }), X, Y };
})();
