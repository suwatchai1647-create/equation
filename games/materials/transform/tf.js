/* การแปลงทางเรขาคณิต: เลื่อนขนาน หมุน สะท้อน ย่อขยาย บนระนาบพิกัดที่ซูมและเลื่อนได้ไม่สิ้นสุด
   ครูสร้างจุด เส้น รูปหลายเหลี่ยม วงกลม และมุมได้เอง วัตถุทุกชิ้นนิยามจากจุด การแปลงจึงทำกับทุกชิ้นได้ */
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

  /* ---------- รูปสำเร็จ ---------- */
  const SHAPES = {
    tri: { name: "สามเหลี่ยม", poly: [[1, 1], [5, 2], [2, 5]] },
    rtri: { name: "สามเหลี่ยมมุมฉาก", poly: [[2, 1], [6, 1], [2, 4]] },
    sq: { name: "สี่เหลี่ยมจัตุรัส", poly: [[1, 1], [4, 1], [4, 4], [1, 4]] },
    rect: { name: "สี่เหลี่ยมผืนผ้า", poly: [[1, 1], [6, 1], [6, 3], [1, 3]] },
    para: { name: "สี่เหลี่ยมด้านขนาน", poly: [[1, 1], [5, 1], [6, 3], [2, 3]] },
    trap: { name: "สี่เหลี่ยมคางหมู", poly: [[1, 2], [6, 2], [5, 5], [2, 5]] },
    kite: { name: "รูปว่าว", poly: [[3, 1], [5, 4], [3, 6], [1, 4]] },
    house: { name: "ห้าเหลี่ยมรูปบ้าน", poly: [[1, 1], [5, 1], [5, 4], [3, 6], [1, 4]] },
    hex: { name: "หกเหลี่ยม", poly: [[2, 1], [4, 1], [5, 3], [4, 5], [2, 5], [1, 3]] },
    ell: { name: "ตัวแอล", poly: [[2, 1], [5, 1], [5, 3], [4, 3], [4, 6], [2, 6]] },
    eff: { name: "ตัวเอฟ", poly: [[1, 1], [2, 1], [2, 3], [3, 3], [3, 4], [2, 4], [2, 5], [4, 5], [4, 6], [1, 6]] },
    arrow: { name: "ลูกศร", poly: [[1, 3], [4, 3], [4, 1], [7, 4], [4, 7], [4, 5], [1, 5]] },
    circ: { name: "วงกลม", circ: [[3, 3], [5, 3]] },
    seg: { name: "ส่วนของเส้นตรง", seg: [[2, 1], [6, 4]] },
    pt: { name: "จุด", pt: [[3, 4]] }
  };
  function figFrom(key) {
    const s = SHAPES[key], src = s.poly || s.circ || s.seg || s.pt;
    const pts = src.map((q, i) => ({ x: q[0], y: q[1], n: String.fromCharCode(65 + i) })), idx = pts.map((_, i) => i), objs = [];
    if (s.poly) objs.push({ t: "poly", p: idx });
    if (s.circ) { pts[0].n = "O"; pts[1].n = "A"; objs.push({ t: "circ", p: idx }); }
    if (s.seg) objs.push({ t: "seg", p: idx });
    return { pts, objs };
  }
  const DEF = { mode: "tr", tool: "move", tr: { a: 5, b: 2 }, rot: { cx: 0, cy: 0, ang: 90, dir: 1 },
    ref: { kind: "y", k: -1, px: 0, py: 0 }, dil: { cx: 0, cy: 0, p: 2, q: 1 }, coord: true, guide: true, img: true, grid: true, axes: true,
    names: { ctr: "O", rpt: "O", dctr: "O", ang: "", line: "" } };
  const saved = store.get("kp-tf-v3", {});
  let S = Object.assign(JSON.parse(JSON.stringify(DEF)), saved);
  ["tr", "rot", "ref", "dil", "names"].forEach(k => S[k] = Object.assign({}, DEF[k], saved[k] || {}));
  S.fig = { pts: [], objs: [] };   // เปิดมาเป็นกระดานเปล่าทุกครั้ง ให้ครูสร้างเอง
  S.tool = "move"; S.shape = "";
  const save = () => { const { fig, ...rest } = S; store.set("kp-tf-v3", rest); };

  /* ---------- ย้อนกลับ ---------- */
  let undoS = [], redoS = [];
  function snap() { undoS.push(JSON.stringify(S.fig)); if (undoS.length > 80) undoS.shift(); redoS = []; syncUndo(); }
  function undo() { if (!undoS.length) return; redoS.push(JSON.stringify(S.fig)); S.fig = JSON.parse(undoS.pop()); sel = []; syncUndo(); upd(); }
  function redo() { if (!redoS.length) return; undoS.push(JSON.stringify(S.fig)); S.fig = JSON.parse(redoS.pop()); sel = []; syncUndo(); upd(); }
  function syncUndo() { const u = $("#tUndo"), r = $("#tRedo"); if (u) { u.disabled = !undoS.length; r.disabled = !redoS.length; } }

  /* ---------- ชื่อ ---------- */
  const SUBD = "₀₁₂₃₄₅₆₇₈₉", GREEKS = "αβγδφψω";
  const splitName = n => { const m = /^(.*?)([0-9]*)$/.exec(n || ""); return [m[1], m[2]]; };
  const svgName = (n, prime) => { const [b, d] = splitName(n); return esc(b) + (d ? `<tspan dy="5" style="font-size:.66em">${d}</tspan>` : "") + (prime ? (d ? `<tspan dy="-5">′</tspan>` : "′") : ""); };
  const htmlName = (n, prime) => { const [b, d] = splitName(n); return esc(b) + (d ? `<sub>${d}</sub>` : "") + (prime ? "′" : ""); };
  const nameW = (n, prime) => { const [b, d] = splitName(n); return b.length + d.length * .66 + (prime ? .35 : 0); };
  const centerKeys = () => S.mode === "rot" ? ["ctr"] : S.mode === "dil" ? ["dctr"] : S.mode === "ref" && S.ref.kind === "pt" ? ["rpt"] : [];
  function nextName(extra = []) {
    const used = new Set(S.fig.pts.map(p => p.n).concat(extra, centerKeys().map(k => S.names[k]), ["O"]));
    for (let r = 0; r < 9; r++) for (let i = 0; i < 26; i++) { const n = String.fromCharCode(65 + i) + (r ? r : ""); if (!used.has(n)) return n; }
    return "P" + Date.now() % 100;
  }
  function nextGreek() {
    const used = new Set(S.fig.objs.filter(o => o.t === "ang").map(o => o.n).concat(S.names.ang));
    for (let r = 0; r < 9; r++) for (const g of GREEKS) { const n = g + (r ? r : ""); if (!used.has(n)) return n; }
    return "θ";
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
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function kText(html) { // อัตราส่วนแบบเศษส่วนอย่างต่ำ
    let { p, q } = S.dil; const g = gcd(p, q) || 1; p /= g; q /= g;
    if (q === 1) return num(p);
    const s = p < 0 ? "−" : "";
    return html ? `${s}<span class="frac">${Math.abs(p)}<i>${q}</i></span>` : `${s}${Math.abs(p)}/${q}`;
  }
  function circum(a, b, c) {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(d) < 1e-9) return null;
    const a2 = a[0] ** 2 + a[1] ** 2, b2 = b[0] ** 2 + b[1] ** 2, c2 = c[0] ** 2 + c[1] ** 2;
    return [(a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d, (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d];
  }

  /* ---------- วัตถุ ---------- */
  // จุด {x, y, n, dep?: ["mid", a, b]}   วัตถุ {t, p: [ดัชนีจุด], r?, o?, n?}
  const LINEISH = new Set(["seg", "line", "ray", "vec", "perp", "par"]);
  function resolvePts() {
    S.fig.pts.forEach(p => { if (p.dep && p.dep[0] === "mid") { const a = S.fig.pts[p.dep[1]], b = S.fig.pts[p.dep[2]]; if (a && b) { p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2; } } });
  }
  function prims() { // รูปเรขาคณิตของวัตถุ เป็นจุดในระนาบ
    const P = S.fig.pts.map(p => [p.x, p.y]), out = [];
    S.fig.objs.forEach((o, i) => {
      const q = o.p.map(j => P[j]);
      if (q.some(v => !v)) { out.push(null); return; }
      let r = null;
      if (o.t === "seg" || o.t === "line" || o.t === "ray" || o.t === "vec") r = { k: o.t, P: q };
      else if (o.t === "poly") r = { k: "poly", P: q };
      else if (o.t === "circ") r = { k: "circ", P: q };
      else if (o.t === "circr") r = { k: "circ", P: [q[0], [q[0][0] + o.r, q[0][1]]] };
      else if (o.t === "circ3") { const c = circum(q[0], q[1], q[2]); r = c ? { k: "circ", P: [c, q[0]] } : null; }
      else if (o.t === "perp" || o.t === "par") {
        const b = out[o.o]; if (b && b.P.length >= 2 && LINEISH.has(S.fig.objs[o.o].t)) {
          const d = [b.P[1][0] - b.P[0][0], b.P[1][1] - b.P[0][1]], v = o.t === "perp" ? [-d[1], d[0]] : d;
          r = { k: "line", P: [q[0], [q[0][0] + v[0], q[0][1] + v[1]]] };
        }
      } else if (o.t === "ang") r = { k: "ang", P: q };
      else if (o.t === "semi") { // ครึ่งวงกลมบนส่วนของเส้นตรง AB ด้านซ้ายของทิศ A ไป B
        const c = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], v = [q[0][0] - c[0], q[0][1] - c[1]];
        r = { k: "arc", P: [c, q[0], q[1], [c[0] + v[1], c[1] - v[0]]] };
      } else if (o.t === "arc" || o.t === "sector") { // จุดศูนย์กลาง จุดเริ่ม และทิศปลาย ทวนเข็มนาฬิกา
        const [c, a, b] = q, rr = dist(a, c), ab = Math.atan2(b[1] - c[1], b[0] - c[0]), as = Math.atan2(a[1] - c[1], a[0] - c[0]);
        let d = ab - as; while (d <= 0) d += Math.PI * 2;
        if (rr > 1e-9) r = { k: o.t === "arc" ? "arc" : "sector", P: [c, a, [c[0] + rr * Math.cos(ab), c[1] + rr * Math.sin(ab)], [c[0] + rr * Math.cos(as + d / 2), c[1] + rr * Math.sin(as + d / 2)]] };
      } else if (o.t === "arc3") { const c = circum(q[0], q[1], q[2]); r = c ? { k: "arc", P: [c, q[0], q[2], q[1]] } : null; }
      if (r) r.i = i;
      out.push(r);
    });
    return out;
  }
  function angleDeg(a, b, c) { // มุม ABC ขนาดไม่เกิน 180 องศา
    const u = Math.atan2(a[1] - b[1], a[0] - b[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let d = Math.abs(u - v) * 180 / Math.PI; if (d > 180) d = 360 - d; return d;
  }
  const degTxt = d => { const r = Math.round(d * 10) / 10; return (Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r) : r) + "°"; };

  /* ---------- มุมมอง: ซูมและเลื่อนได้ไม่สิ้นสุด ---------- */
  const sv = $("#sv"), box = $("#box");
  let W = 0, H = 0, sc = 34, vx = 0, vy = 0;
  const baseSc = () => Math.min(W, H) / 19;
  const X = x => W / 2 + (x - vx) * sc, Y = y => H / 2 - (y - vy) * sc;
  const toM = (px, py) => [vx + (px - W / 2) / sc, vy - (py - H / 2) / sc];
  const PS = p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`;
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
    sc = baseSc() * z;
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
      vx = a.vx + (tx - a.vx) * e; vy = a.vy + (ty - a.vy) * e; sc = a.sc * Math.pow(tsc / a.sc, e); render(); if (k < 1) requestAnimationFrame(st); };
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
        out.push(`<text class="${l.cls}"${l.st ? ` style="${l.st}"` : ""} x="${cx}" y="${y - l.fs * .28}" text-anchor="middle">${l.html}</text>`);
      });
    });
    return out;
  }

  /* ---------- วาดกระดาน ---------- */
  let tAnim = 1, playing = false, hot = null, sel = [], mouse = null, edKey = null, selObj = null;
  function lineDef() { // จุดหนึ่งบนเส้น ทิศทาง และชื่อสมการ
    const { kind, k } = S.ref;
    return { x: [[0, 0], [1, 0], "แกน X"], y: [[0, 0], [0, 1], "แกน Y"], yx: [[0, 0], [1, 1], "y = x"], ynx: [[0, 0], [1, -1], "y = −x"],
      xk: [[k, 0], [0, 1], `x = ${num(k)}`], yk: [[0, k], [1, 0], `y = ${num(k)}`] }[kind];
  }
  function lineEnds(a, b, kind) { // จุดปลายบนจอของเส้นตรงหรือรังสี
    const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1, L = (W + H) / sc * 2, u = [d[0] / l, d[1] / l];
    return [kind === "ray" ? a : [a[0] - u[0] * L, a[1] - u[1] * L], [a[0] + u[0] * L, a[1] + u[1] * L]];
  }
  function arcPath(P) { // ส่วนโค้งจากจุดเริ่มไปจุดปลาย ทางที่ผ่านจุดกลางโค้ง ทิศจึงถูกต้องแม้รูปถูกสะท้อน
    const [c, s, e, m] = P, rr = dist(s, c), TAU = Math.PI * 2, as = Math.atan2(s[1] - c[1], s[0] - c[0]);
    const md = a => ((a % TAU) + TAU) % TAU;
    let d = md(Math.atan2(e[1] - c[1], e[0] - c[0]) - as); if (d < 1e-9) d = TAU;
    const dm = md(Math.atan2(m[1] - c[1], m[0] - c[0]) - as), sw = dm <= d ? d : d - TAU, n = Math.max(12, Math.ceil(Math.abs(sw) * 16));
    const out = []; for (let k = 0; k <= n; k++) { const t = as + sw * k / n; out.push([c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)]); }
    return out;
  }
  function arcPts(b, a, c, r) { // ส่วนโค้งของมุม ABC ด้านที่ไม่เกิน 180 องศา
    let u = Math.atan2(a[1] - b[1], a[0] - b[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]), d = v - u;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const out = []; for (let k = 0; k <= 24; k++) { const t = u + d * k / 24; out.push([b[0] + r * Math.cos(t), b[1] + r * Math.sin(t)]); }
    return { pts: out, mid: u + d / 2 };
  }
  function render() {
    if (!W) return;
    resolvePts(); ensureNames();
    const out = [], segs = [], fixed = [], labels = [];
    const G = steps(), [x0, y1] = toM(0, 0), [x1, y0] = toM(W, H);
    const seg = (a, b, w) => segs.push([X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), w]);
    { const sr = sv.getBoundingClientRect(); // แถบเครื่องมือบนกระดาน ห้ามป้ายไปอยู่ใต้
      ["#tools", ".zoom", ".toggles.view"].forEach(q => { const r = $(q).getBoundingClientRect(); fixed.push([r.left - sr.left - 4, r.top - sr.top - 4, r.right - sr.left + 4, r.bottom - sr.top + 4, 80]); }); }
    // ตาราง
    const lines = (st, cls) => {
      for (let i = Math.ceil(x0 / st); i * st <= x1; i++) out.push(`<line class="${cls}" x1="${X(i * st)}" y1="0" x2="${X(i * st)}" y2="${H}"/>`);
      for (let i = Math.ceil(y0 / st); i * st <= y1; i++) out.push(`<line class="${cls}" x1="0" y1="${Y(i * st)}" x2="${W}" y2="${Y(i * st)}"/>`);
    };
    if (S.grid) { if (G.showMinor) lines(G.minor, "grid"); lines(G.major, "grid5"); }
    if (S.axes) {
    const ax = X(0), ay = Y(0);
    if (ay >= 0 && ay <= H) { out.push(`<line class="axis" x1="0" y1="${ay}" x2="${W}" y2="${ay}"/><path d="M${W},${ay} l-13,-7 v14Z" fill="#8a7097"/>`); segs.push([0, ay, W, ay, 40]); }
    if (ax >= 0 && ax <= W) { out.push(`<line class="axis" x1="${ax}" y1="0" x2="${ax}" y2="${H}"/><path d="M${ax},0 l-7,13 h14Z" fill="#8a7097"/>`); segs.push([ax, 0, ax, H, 40]); }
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
    }

    const F = S.fig, pts = F.pts.map(p => [p.x, p.y]), done = pts.map(p => mapP(p, 1)), cur = pts.map(p => mapP(p, tAnim));
    const PR = prims(), showImg = (S.img || playing) && (pts.length > 0);
    const PRimg = PR.map(r => r && { k: r.k, i: r.i, P: r.P.map(p => mapP(p, tAnim)) });

    // เส้นสะท้อน
    let mirror = null;
    if (S.mode === "ref" && S.ref.kind !== "pt") {
      const [p0, d, eq] = lineDef(), [a, b] = lineEnds(p0, [p0[0] + d[0], p0[1] + d[1]], "line"), dl = Math.hypot(d[0], d[1]);
      out.push(`<line class="mirror" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`);
      seg(a, b, 300); mirror = { a, b, eq, u: [d[0] / dl, d[1] / dl] };
    }
    // เส้นช่วย
    if (S.guide && showImg) {
      if (S.mode === "tr") pts.forEach((p, i) => {
        const q = cur[i];
        if (dist(p, q) * sc < 10) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>` + arrowHead(p, q)); seg(p, q, 25);
      });
      if (S.mode === "dil") {
        const c = [S.dil.cx, S.dil.cy];
        pts.forEach((p, i) => {
          const q = cur[i], rp = dist(p, c), far = Math.max(rp, dist(q, c));
          if (far * sc < 4) return;
          const dir = rp > 1e-9 ? [p[0] - c[0], p[1] - c[1]] : [q[0] - c[0], q[1] - c[1]], dl = Math.hypot(dir[0], dir[1]), ex = far + 14 / sc;
          const e = [c[0] + dir[0] / dl * ex, c[1] + dir[1] / dl * ex], s = kVal() < 0 ? [c[0] - dir[0] / dl * ex, c[1] - dir[1] / dl * ex] : c;
          out.push(`<line class="guide" x1="${X(s[0])}" y1="${Y(s[1])}" x2="${X(e[0])}" y2="${Y(e[1])}"/>`); seg(s, e, 25);
        });
      }
      if (S.mode === "rot") {
        const c = [S.rot.cx, S.rot.cy], n = 40, sweep = rad(S.rot.ang * S.rot.dir * tAnim);
        pts.forEach((p, i) => {
          out.push(`<line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(p[0])}" y2="${Y(p[1])}" style="opacity:.5"/><line class="guide" x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(cur[i][0])}" y2="${Y(cur[i][1])}" style="opacity:.5"/>`);
          seg(c, p, 12); seg(c, cur[i], 12);
          const rq = dist(p, c), aq = Math.atan2(p[1] - c[1], p[0] - c[0]);
          if (rq * sc < 6 || Math.abs(sweep) < .01) return;
          const path = []; for (let k = 0; k <= n; k++) { const a = aq + sweep * k / n; path.push([c[0] + rq * Math.cos(a), c[1] + rq * Math.sin(a)]); }
          out.push(`<path class="guide" style="opacity:.8" d="M${path.map(PS).join(" L")}"/>`);
          for (let k = 0; k < n; k += 4) seg(path[k], path[k + 4], 20);
        });
      }
      if (S.mode === "ref") pts.forEach((p, i) => {
        const q = done[i], d = dist(p, q);
        if (d * sc < 4) return;
        out.push(`<line class="guide" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`); seg(p, q, 25);
        const ux = (q[0] - p[0]) / d, uy = (q[1] - p[1]) / d, t = 7 / sc;
        [.25, .75].forEach(f => { const c = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; out.push(`<line class="gsolid" x1="${X(c[0] + uy * t)}" y1="${Y(c[1] - ux * t)}" x2="${X(c[0] - uy * t)}" y2="${Y(c[1] + ux * t)}"/>`); });
        if (mirror) {
          const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = 10 / sc, v = mirror.u;
          out.push(`<path class="gsolid" d="M${PS([m[0] - ux * s, m[1] - uy * s])} L${PS([m[0] - ux * s + v[0] * s, m[1] - uy * s + v[1] * s])} L${PS([m[0] + v[0] * s, m[1] + v[1] * s])}"/>`);
        }
      });
    }
    // ส่วนโค้งบอกมุมหมุน
    let angLabel = null;
    if (S.mode === "rot" && showImg) {
      const c = [S.rot.cx, S.rot.cy], p = pts.find(q => dist(q, c) * sc > 20) || pts[0];
      const r = dist(p, c), a0 = Math.atan2(p[1] - c[1], p[0] - c[0]), sweep = rad(S.rot.ang * S.rot.dir * tAnim);
      if (r * sc > 6 && Math.abs(sweep) > .01) {
        const rr = Math.min(r, Math.max(34 / sc, r * .5)), n = 40, arc = [];
        for (let k = 0; k <= n; k++) { const a = a0 + sweep * k / n; arc.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
        out.push(`<path class="gsolid" style="stroke-width:3" d="M${arc.map(PS).join(" L")}"/>` + arrowHead(arc[n - 3], arc[n], 12));
        for (let k = 0; k < n; k += 4) seg(arc[k], arc[k + 4], 160);
        const am = a0 + sweep / 2, deg = Math.round(Math.abs(S.rot.ang * tAnim)), nm = S.names.ang;
        angLabel = { at: [X(c[0] + rr * Math.cos(am)), Y(c[1] + rr * Math.sin(am))], pref: [Math.cos(am), -Math.sin(am)], r0: 4,
          lines: [{ html: (nm ? svgName(nm) + " = " : "") + deg + "°", w: (nm ? nameW(nm) + 3 : 0) + String(deg).length + .7, fs: 16, cls: "alab", edit: "ang" }] };
      }
    }
    // วัตถุของรูปต้นแบบและภาพ
    const drawPrims = (list, o, img) => {
      const c = o ? "o" : "m", w = 300;
      list.forEach(r => {
        if (!r) return;
        const P = r.P, hl = !img && selObj === r.i ? ' style="filter:drop-shadow(0 0 5px #ff5e8a)"' : "", ob = S.fig.objs[r.i];
        const col = ob.c && (!img || ob.mc) ? ob.c : "", gs = [col ? `--${c}c:${col}` : "", ob.d ? "--dash:9 7" : ""].filter(Boolean).join(";");
        out.push(`<g${gs ? ` style="${gs}"` : ""}>`);
        if (ob.f && (r.k === "circ" || r.k === "arc")) { // ทาสีพื้นของวงกลม ครึ่งวงกลม และส่วนโค้ง
          if (r.k === "circ") out.push(`<circle class="${c}fill" cx="${X(P[0][0])}" cy="${Y(P[0][1])}" r="${dist(P[0], P[1]) * sc}"/>`);
          else out.push(`<path class="${c}fill" d="M${arcPath(P).map(PS).join(" L")} Z"/>`);
        }
        if (r.k === "poly") {
          out.push(`<path class="${c}fill"${hl} d="M${P.map(PS).join(" L")} Z"/>`);
          P.forEach((p, k) => { const q = P[(k + 1) % P.length]; out.push(`<line class="${c}seg" x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`); seg(p, q, w); });
        } else if (r.k === "seg" || r.k === "vec") {
          out.push(`<line class="${c}seg"${hl} x1="${X(P[0][0])}" y1="${Y(P[0][1])}" x2="${X(P[1][0])}" y2="${Y(P[1][1])}"/>`); seg(P[0], P[1], w);
          if (r.k === "vec") out.push(arrowHead(P[0], P[1], 14, col || (o ? "#ff7a59" : "#7c5cff")));
        } else if (r.k === "line" || r.k === "ray") {
          const [a, b] = lineEnds(P[0], P[1], r.k);
          out.push(`<line class="${c}seg"${hl} x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}"/>`); seg(a, b, w);
        } else if (r.k === "circ") {
          const rr = dist(P[0], P[1]) * sc;
          out.push(`<circle class="${c}circ"${hl} cx="${X(P[0][0])}" cy="${Y(P[0][1])}" r="${rr}"/>`);
          for (let k = 0; k < 32; k++) { const a1 = k / 32 * Math.PI * 2, a2 = (k + 1) / 32 * Math.PI * 2; segs.push([X(P[0][0]) + rr * Math.cos(a1), Y(P[0][1]) + rr * Math.sin(a1), X(P[0][0]) + rr * Math.cos(a2), Y(P[0][1]) + rr * Math.sin(a2), w]); }
        } else if (r.k === "arc" || r.k === "sector") {
          const A = arcPath(P), path = A.map(PS).join(" L");
          if (r.k === "sector") out.push(`<path class="${c}fill"${hl} d="M${PS(P[0])} L${path} Z"/><path class="${c}circ" d="M${PS(P[0])} L${path} Z"/>`);
          else out.push(`<path class="${c}circ"${hl} d="M${path}"/>`);
          for (let k = 0; k + 4 < A.length; k += 4) seg(A[k], A[k + 4], w);
          if (r.k === "sector") { seg(P[0], P[1], w); seg(P[0], A[A.length - 1], w); }
        } else if (r.k === "ang") {
          const [a, b, cc] = P, rr = Math.min(dist(a, b), dist(cc, b), 30 / sc + .0001), A = arcPts(b, a, cc, rr);
          out.push(`<path class="${c}ang"${hl} d="M${PS(b)} L${A.pts.map(PS).join(" L")} Z"/>`);
          [a, cc].forEach(q => { out.push(`<line class="${c}seg" style="stroke-width:2" x1="${X(b[0])}" y1="${Y(b[1])}" x2="${X(q[0])}" y2="${Y(q[1])}"/>`); seg(b, q, 120); });
          const ob = S.fig.objs[r.i], d = angleDeg(a, b, cc), nm = ob.n || "";
          labels.push({ at: [X(b[0] + rr * Math.cos(A.mid)), Y(b[1] + rr * Math.sin(A.mid))], pref: [Math.cos(A.mid), -Math.sin(A.mid)], r0: 4,
            lines: [{ html: (nm ? svgName(nm, img) + " = " : "") + degTxt(d), w: (nm ? nameW(nm, img) + 3 : 0) + degTxt(d).length * .9, fs: 15, cls: "alab", edit: "o" + r.i, st: col ? `fill:${col}` : "" }] });
        }
        out.push("</g>");
      });
    };
    drawPrims(PR, true, false);
    if (showImg) {
      if (playing && tAnim < 1) PR.forEach(r => { if (r && r.k === "poly") out.push(`<path class="ghost" d="M${r.P.map(p => PS(mapP(p))).join(" L")} Z"/>`); });
      drawPrims(PRimg, false, true);
    }
    // ตัวอย่างระหว่างสร้าง
    if (mouse && sel.length && TOOLS[S.tool] && !TOOLS[S.tool].noRubber) {
      const last = F.pts[sel[sel.length - 1]], first = F.pts[sel[0]];
      if (last) {
        if (S.tool === "circ" && sel.length === 1) out.push(`<circle class="prev" cx="${X(last.x)}" cy="${Y(last.y)}" r="${Math.hypot(mouse[0] - X(last.x), mouse[1] - Y(last.y))}"/>`);
        else out.push(`<line class="rubber" x1="${X(last.x)}" y1="${Y(last.y)}" x2="${mouse[0]}" y2="${mouse[1]}"/>`);
        if (S.tool === "poly" && sel.length > 1) out.push(`<path class="prev" d="M${sel.map(i => PS([F.pts[i].x, F.pts[i].y])).join(" L")}"/>`);
      }
      void first;
    }
    // จุดศูนย์กลาง
    const ck = centerKeys()[0];
    if (ck) {
      const c = centerPos(ck), n = S.names[ck];
      out.push(`<circle class="ctr${hot === ck ? " hot" : ""}" cx="${X(c[0])}" cy="${Y(c[1])}" r="8"/><circle cx="${X(c[0])}" cy="${Y(c[1])}" r="2.6" fill="#ff5e8a"/>`);
      fixed.push([X(c[0]) - 11, Y(c[1]) - 11, X(c[0]) + 11, Y(c[1]) + 11, 40]);
      const ln = [{ html: svgName(n), w: nameW(n), fs: 17, cls: "mlab", edit: ck }];
      if (S.coord) ln.push({ html: pair(c), w: pair(c).length * .92, fs: 13.5, cls: "cd lc" });
      labels.push({ at: [X(c[0]), Y(c[1])], pref: [-.7, .7], r0: 9, lines: ln });
    }
    // จุด
    const pref = (P2, i) => {
      if (P2.length < 2) return [-.7, -.7];
      const cx = P2.reduce((s, q) => s + q[0], 0) / P2.length, cy = P2.reduce((s, q) => s + q[1], 0) / P2.length;
      const dx = P2[i][0] - cx, dy = -(P2[i][1] - cy), L = Math.hypot(dx, dy);
      return L < 1e-6 ? [-.7, -.7] : [dx / L, dy / L];
    };
    pts.forEach((p, i) => {
      const pc = F.pts[i].c;
      out.push(`<circle${pc ? ` style="fill:${pc}"` : ""} class="vx vo${F.pts[i].dep ? " dep" : ""}${hot === "p" + i ? " hot" : ""}${sel.includes(i) ? " pend" : ""}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${F.pts[i].dep ? 5.5 : 7}"/>`);
      fixed.push([X(p[0]) - 9, Y(p[1]) - 9, X(p[0]) + 9, Y(p[1]) + 9, 40]);
    });
    if (showImg) cur.forEach((p, i) => { const pc = F.pts[i].mc && F.pts[i].c; out.push(`<circle${pc ? ` style="fill:${pc}"` : ""} class="vx vm" cx="${X(p[0])}" cy="${Y(p[1])}" r="6.5"/>`); fixed.push([X(p[0]) - 9, Y(p[1]) - 9, X(p[0]) + 9, Y(p[1]) + 9, 40]); });
    const vLabels = (P2, prime, cls) => P2.forEach((p, i) => {
      const n = F.pts[i].n, pc = F.pts[i].c && (!prime || F.pts[i].mc) ? `fill:${F.pts[i].c}` : "";
      const ln = [{ html: svgName(n, prime), w: nameW(n, prime), fs: 19, cls: "lbl " + cls, edit: "p" + i, st: pc }];
      if (S.coord && !(prime && playing)) ln.push({ html: pair(p), w: pair(p).length * .92, fs: 13.5, cls: "cd " + cls, st: pc });
      labels.push({ at: [X(p[0]), Y(p[1])], pref: pref(P2, i), r0: 8, lines: ln });
    });
    const lab0 = labels.splice(0);   // ป้ายมุมของวัตถุวางหลังป้ายจุด
    vLabels(pts, false, "lo");
    if (showImg) vLabels(cur, true, "lm");
    labels.push(...lab0);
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
  function clipT(A, B) {
    let t0 = 0, t1 = 1; const dx = B[0] - A[0], dy = B[1] - A[1];
    [[-dx, A[0] - 20], [dx, W - 20 - A[0]], [-dy, A[1] - 20], [dy, H - 20 - A[1]]].forEach(([p, q]) => {
      if (p === 0) return; const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
    });
    return t0 <= t1 ? [t0, t1] : [.45, .55];
  }
  function arrowHead(a, b, size = 12, color = "var(--gold)") {
    const dx = X(b[0]) - X(a[0]), dy = Y(b[1]) - Y(a[1]), L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, bx = X(b[0]), by = Y(b[1]);
    return `<path style="fill:${color}" d="M${bx},${by} L${bx - ux * size - uy * size * .55},${by - uy * size + ux * size * .55} L${bx - ux * size + uy * size * .55},${by - uy * size - ux * size * .55}Z"/>`;
  }

  /* ---------- แผงด้านข้าง ---------- */
  function ruleText() {
    if (S.mode === "tr") {
      const { a, b } = S.tr;
      const hz = a ? `ไป${a > 0 ? "ทางขวา" : "ทางซ้าย"} ${num(Math.abs(a))} หน่วย` : "", vt = b ? `${b > 0 ? "ขึ้น" : "ลง"} ${num(Math.abs(b))} หน่วย` : "";
      const say = hz && vt ? `${hz} และ${vt}` : hz || (vt ? "เลื่อน" + vt : "ไม่เลื่อน รูปอยู่ที่เดิม");
      return `เลื่อนขนานด้วยเวกเตอร์ <b>[${num(a)}, ${num(b)}]</b><br>${say}<br><b>(x, y) → (${signed("x", a)}, ${signed("y", b)})</b>`;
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
      : `<div class="cp"><span class="q">กระดานยังว่าง เลือกเครื่องมือด้านบนกระดานเพื่อสร้างจุด เส้น หรือรูป</span></div>`;
    $$(".stepper").forEach(st => { const [g, k] = st.dataset.k.split("."), inp = $(".sv", st); if (document.activeElement !== inp) inp.value = num(S[g][k]); });
    $$("#dirPad button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.dx === Math.sign(S.tr.a) && +b.dataset.dy === Math.sign(S.tr.b)));
    $("#dirV").innerHTML = `[${num(S.tr.a)},<br>${num(S.tr.b)}]`;
    $("#angRange").value = S.rot.ang; if (document.activeElement !== $("#angIn")) $("#angIn").value = num(S.rot.ang);
    $$("#angChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.a === S.rot.ang));
    $$("#kChips .chip").forEach(c => c.setAttribute("aria-pressed", +c.dataset.p * S.dil.q === +c.dataset.q * S.dil.p));
    $$("#dirSeg button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.dir === S.rot.dir));
    $$("#refChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.k === S.ref.kind));
    $$("#shapeChips .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.s === S.shape));
    $("#refK").hidden = !["xk", "yk"].includes(S.ref.kind); $("#refKLab").textContent = S.ref.kind === "xk" ? "x =" : "y =";
    $("#refP").hidden = S.ref.kind !== "pt";
    $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.mode === S.mode));
    $$(".opts").forEach(o => o.classList.toggle("on", o.dataset.for === S.mode));
    $("#tgCoord").setAttribute("aria-pressed", S.coord); $("#tgGuide").setAttribute("aria-pressed", S.guide); $("#tgImg").setAttribute("aria-pressed", S.img);
    $("#tgGrid").setAttribute("aria-pressed", S.grid); $("#tgAxes").setAttribute("aria-pressed", S.axes);
  }
  const upd = () => { save(); render(); };

  /* ---------- ปุ่มในแผง ---------- */
  $$("#tabs button").forEach(b => b.onclick = () => { S.mode = b.dataset.mode; tAnim = 1; closeEd(); upd(); });
  const LIM = { "tr.a": [-50, 50], "tr.b": [-50, 50], "rot.cx": [-50, 50], "rot.cy": [-50, 50], "ref.k": [-50, 50], "ref.px": [-50, 50], "ref.py": [-50, 50],
    "dil.cx": [-50, 50], "dil.cy": [-50, 50], "dil.p": [-20, 20], "dil.q": [1, 20] };
  // ช่องตัวเลขพิมพ์เองได้ทุกช่อง
  function parseNum(raw) {
    const t = String(raw).trim().replace(/[−–]/g, "-").replace(/,/g, ".").replace(/\s+/g, "").replace(/°$/, "");
    const m = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(t);
    if (m) return +m[2] ? +m[1] / +m[2] : NaN;
    return /^-?\d*\.?\d+$/.test(t) ? +t : NaN;
  }
  function wireInput(inp, apply, revert) {
    inp.setAttribute("inputmode", "decimal"); inp.autocomplete = "off"; inp.spellcheck = false;
    inp.addEventListener("focus", () => { inp.select(); setTimeout(() => inp.select(), 0); });
    inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); if (e.key === "Escape") { revert(); inp.blur(); } });
    inp.addEventListener("blur", () => {
      const v = parseNum(inp.value), msg = isNaN(v) ? "พิมพ์ได้เฉพาะตัวเลข เช่น 3, −2, 1.5 หรือ 1/2" : apply(v);
      if (msg) { inp.classList.add("bad"); setTimeout(() => inp.classList.remove("bad"), 700); toast(msg); }
      tAnim = 1; upd();
    });
  }
  $$(".stepper").forEach(st => {
    const b = $("b", st), inp = document.createElement("input"), key = st.dataset.k, [g, k] = key.split(".");
    inp.className = "sv"; inp.setAttribute("aria-label", "พิมพ์ค่า"); b.replaceWith(inp);
    wireInput(inp, v => {
      const [lo, hi] = LIM[key], intOnly = g === "dil";
      if (key === "dil.p" || key === "dil.q") {
        if (!Number.isInteger(v)) return key === "dil.p" ? "เศษต้องเป็นจำนวนเต็ม ถ้าอยากได้ k เป็นเศษส่วน ให้ใส่ส่วนด้วย" : "ส่วนต้องเป็นจำนวนเต็มบวก";
        if (key === "dil.p" && v === 0) return "อัตราส่วน k ต้องไม่เป็น 0";
      }
      if (v < lo || v > hi) { S[g][k] = Math.max(lo, Math.min(hi, intOnly && key !== "dil.cx" && key !== "dil.cy" ? Math.round(v) : clean(v))); return `ใส่ได้ตั้งแต่ ${num(lo)} ถึง ${num(hi)}`; }
      S[g][k] = clean(v);
    }, () => { inp.value = num(S[g][k]); });
  });
  { const at = $("#angTxt"), w = document.createElement("span"); w.className = "angin";
    w.innerHTML = `<input class="sv" id="angIn" aria-label="พิมพ์ขนาดมุม"><i>°</i>`; at.replaceWith(w);
    wireInput($("#angIn"), v => { if (v <= 0 || v > 360) return "ขนาดมุมใส่ได้ตั้งแต่ 1 ถึง 360 องศา"; S.rot.ang = clean(v); }, () => { $("#angIn").value = num(S.rot.ang); }); }
  $$(".stepper").forEach(st => $$("button", st).forEach(b => b.onclick = () => {
    const [g, k] = st.dataset.k.split("."), [lo, hi] = LIM[st.dataset.k];
    let v = (+b.dataset.d > 0 ? Math.floor(S[g][k] + 1e-9) : Math.ceil(S[g][k] - 1e-9)) + +b.dataset.d;
    if (st.dataset.k === "dil.p" && v === 0) v += +b.dataset.d;
    S[g][k] = Math.max(lo, Math.min(hi, v)); tAnim = 1; upd();
  }));
  // ทิศทาง 8 ทิศ ใช้ระยะเท่าเดิม
  const DIRS = [[-1, 1, "ซ้ายขึ้น"], [0, 1, "ขึ้น"], [1, 1, "ขวาขึ้น"], [-1, 0, "ซ้าย"], null, [1, 0, "ขวา"], [-1, -1, "ซ้ายลง"], [0, -1, "ลง"], [1, -1, "ขวาลง"]];
  $("#dirPad").innerHTML = DIRS.map(d => d ? `<button data-dx="${d[0]}" data-dy="${d[1]}" aria-label="ไป${d[2]}"><svg viewBox="0 0 24 24" style="transform:rotate(${-Math.atan2(d[1], d[0]) * 180 / Math.PI}deg)"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>` : `<span class="dv" id="dirV"></span>`).join("");
  $$("#dirPad button").forEach(b => b.onclick = () => {
    const dx = +b.dataset.dx, dy = +b.dataset.dy, n = Math.max(1, Math.round(Math.max(Math.abs(S.tr.a), Math.abs(S.tr.b))));
    S.tr.a = dx * n; S.tr.b = dy * n; tAnim = 1; upd();
  });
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
  $$("#shapeChips .chip").forEach(c => c.onclick = () => {
    if (S.fig.pts.length) snap();
    S.shape = c.dataset.s; S.fig = figFrom(S.shape); sel = []; tAnim = 1; setTool("move", true); upd();
  });
  function clearAll() {
    if (!S.fig.pts.length && !S.fig.objs.length) { toast("กระดานว่างอยู่แล้ว"); return; }
    snap(); S.fig = { pts: [], objs: [] }; S.shape = ""; sel = []; upd(); toast("ล้างกระดานแล้ว กดย้อนกลับเพื่อเอาคืนได้");
  }
  $("#clearAll").onclick = clearAll;
  $("#tgCoord").onclick = () => { S.coord = !S.coord; upd(); };
  $("#tgGuide").onclick = () => { S.guide = !S.guide; upd(); };
  $("#tgGrid").onclick = () => { S.grid = !S.grid; upd(); };
  $("#tgAxes").onclick = () => { S.axes = !S.axes; upd(); };
  $("#tgImg").onclick = () => { S.img = !S.img; upd(); if (!S.img) toast("ซ่อนภาพที่ได้แล้ว ให้นักเรียนลองหาเองก่อน"); };
  $("#zIn").onclick = () => { zoomAt(W / 2, H / 2, 1.4); render(); };
  $("#zOut").onclick = () => { zoomAt(W / 2, H / 2, 1 / 1.4); render(); };
  $("#zHome").onclick = () => animView(0, 0, baseSc());

  /* ---------- แถบเครื่องมือสร้าง ---------- */
  const PT = (x, y, c = "#7c5cff") => `<circle cx="${x}" cy="${y}" r="3.2" fill="${c}" stroke="#fff" stroke-width="1.2"/>`;
  const LN = (x1, y1, x2, y2, c = "#3d2a4f", w = 1.8) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const ICON = {
    move: `<path d="M9 5l15 9.5-6.5 1.6L14 22.5Z" fill="#3d2a4f"/>`,
    point: PT(11, 20) + `<text x="17" y="15" font-size="11" font-weight="700" fill="#7c5cff" font-family="sans-serif">A</text>`,
    mid: LN(5, 25, 27, 7) + PT(5, 25) + PT(27, 7) + PT(16, 16, "#ff5e8a"),
    line: LN(2, 26, 30, 6) + PT(10, 20) + PT(21, 12),
    seg: LN(6, 24, 26, 8) + PT(6, 24) + PT(26, 8),
    ray: LN(6, 24, 30, 5) + PT(6, 24) + PT(17, 15.5),
    vec: LN(6, 24, 23, 10) + `<path d="M27 7l-8 2.5 4 4.5Z" fill="#3d2a4f"/>` + PT(6, 24),
    perp: LN(3, 22, 29, 13) + LN(12, 4, 19, 28, "#ff5e8a") + PT(13.5, 8),
    par: LN(3, 25, 29, 15) + LN(3, 16, 29, 6, "#ff5e8a") + PT(10, 13.3),
    poly: `<path d="M8 23 13 7 26 18Z" fill="rgba(255,122,89,.35)" stroke="#e2553a" stroke-width="1.6"/>` + PT(8, 23) + PT(13, 7) + PT(26, 18),
    rpoly: `<path d="M16 5 26.5 12.6 22.5 25 9.5 25 5.5 12.6Z" fill="rgba(255,122,89,.35)" stroke="#e2553a" stroke-width="1.6"/>` + PT(9.5, 25) + PT(22.5, 25) + PT(16, 5, "#ff5e8a") + PT(26.5, 12.6, "#ff5e8a") + PT(5.5, 12.6, "#ff5e8a"),
    circ: `<circle cx="15" cy="17" r="10" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + PT(15, 17) + PT(22, 10),
    circr: `<circle cx="15" cy="17" r="10" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + LN(15, 17, 25, 17, "#ff5e8a") + PT(15, 17),
    circ3: `<circle cx="16" cy="16" r="10.5" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + PT(6.5, 12) + PT(22, 7.5) + PT(20, 25.5),
    semi: `<path d="M5 21A11 11 0 0 1 27 21" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + LN(5, 21, 27, 21, "#a893b5", 1.2) + PT(5, 21) + PT(27, 21),
    arc: `<path d="M26 18A10 10 0 0 1 9 23" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + LN(16, 18, 26, 18, "#a893b5", 1.1) + LN(16, 18, 9, 23, "#a893b5", 1.1) + PT(16, 18) + PT(26, 18) + PT(9, 23),
    arc3: `<path d="M5 22A12 12 0 0 1 27 20" fill="none" stroke="#3d2a4f" stroke-width="1.8"/>` + PT(5, 22) + PT(15, 9.2) + PT(27, 20),
    sector: `<path d="M8 24L27 24A19 19 0 0 0 21.4 10.6Z" fill="rgba(255,122,89,.35)" stroke="#e2553a" stroke-width="1.6" stroke-linejoin="round"/>` + PT(8, 24) + PT(27, 24) + PT(21.4, 10.6),
    ang: LN(6, 25, 28, 25) + LN(6, 25, 22, 8) + `<path d="M15 25 A9 9 0 0 0 12.2 18.4 L6 25Z" fill="rgba(255,94,138,.3)" stroke="#ff5e8a" stroke-width="1.4"/><text x="18" y="22" font-size="9" fill="#ff3d77" font-family="serif" font-style="italic">α</text>` + PT(6, 25) + PT(28, 25) + PT(22, 8),
    del: `<path d="M8 10h16M13 10V7h6v3M10 10l1.2 15h9.6L22 10" fill="none" stroke="#d6336c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    clear: `<path d="M6 25h20" stroke="#d6336c" stroke-width="2" stroke-linecap="round"/><path d="M19 5 25 11 14 22H9v-5Z" fill="rgba(214,51,108,.15)" stroke="#d6336c" stroke-width="1.8" stroke-linejoin="round"/>`,
    undo: `<path d="M10 12h10a6 6 0 0 1 0 12h-6" fill="none" stroke="#3d2a4f" stroke-width="2" stroke-linecap="round"/><path d="M13 7 8 12l5 5" fill="none" stroke="#3d2a4f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    keys: `<rect x="4" y="9" width="24" height="15" rx="3" fill="none" stroke="#3d2a4f" stroke-width="1.8"/><path d="M8 13.5h1.5M12 13.5h1.5M16 13.5h1.5M20 13.5h1.5M8 17.5h1.5M22.5 13.5h1M11 20h10M20 17.5h4" stroke="#3d2a4f" stroke-width="1.8" stroke-linecap="round"/>`,
    redo: `<path d="M22 12H12a6 6 0 0 0 0 12h6" fill="none" stroke="#3d2a4f" stroke-width="2" stroke-linecap="round"/><path d="M19 7l5 5-5 5" fill="none" stroke="#3d2a4f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  const TOOLS = {
    move: { name: "ย้าย", steps: ["แตะจุด เส้น หรือรูปเพื่อทาสี ลากเพื่อย้าย ลากที่ว่างเพื่อเลื่อนกระดาน"], noRubber: true },
    point: { name: "จุดใหม่", steps: ["แตะบนกระดานเพื่อสร้างจุด"], noRubber: true },
    mid: { name: "จุดกึ่งกลาง", steps: ["แตะจุดแรก หรือแตะส่วนของเส้นตรง", "แตะจุดที่สอง"], need: 2 },
    line: { name: "เส้นตรงผ่านสองจุด", steps: ["แตะจุดแรก", "แตะจุดที่สอง"], need: 2 },
    seg: { name: "ส่วนของเส้นตรงระหว่างสองจุด", steps: ["แตะจุดแรก", "แตะจุดที่สอง"], need: 2 },
    ray: { name: "รังสีผ่านสองจุด", steps: ["แตะจุดเริ่มต้นของรังสี", "แตะจุดที่รังสีผ่าน"], need: 2 },
    vec: { name: "เวกเตอร์ระหว่างสองจุด", steps: ["แตะจุดเริ่มต้น", "แตะจุดปลาย"], need: 2 },
    perp: { name: "เส้นตั้งฉาก", steps: ["แตะเส้นที่ต้องการตั้งฉาก แล้วแตะจุดที่เส้นใหม่ผ่าน"], noRubber: true },
    par: { name: "เส้นขนาน", steps: ["แตะเส้นที่ต้องการขนาน แล้วแตะจุดที่เส้นใหม่ผ่าน"], noRubber: true },
    poly: { name: "รูปหลายเหลี่ยม", steps: ["แตะจุดยอดทีละจุด แล้วแตะจุดแรกอีกครั้งเพื่อปิดรูป"] },
    rpoly: { name: "รูปหลายเหลี่ยมด้านเท่า", steps: ["แตะจุดแรก", "แตะจุดที่สอง แล้วเลือกจำนวนด้าน"], need: 2 },
    circ: { name: "วงกลมจากจุดศูนย์กลางผ่านจุด", steps: ["แตะจุดศูนย์กลาง", "แตะจุดที่วงกลมผ่าน"], need: 2 },
    circr: { name: "วงกลมจากจุดศูนย์กลางและรัศมี", steps: ["แตะจุดศูนย์กลาง แล้วใส่ความยาวรัศมี"], need: 1, noRubber: true },
    circ3: { name: "วงกลมผ่าน 3 จุด", steps: ["แตะจุดแรก", "แตะจุดที่สอง", "แตะจุดที่สาม"], need: 3 },
    semi: { name: "ครึ่งวงกลมผ่านสองจุด", steps: ["แตะจุดปลายเส้นผ่านศูนย์กลางจุดแรก", "แตะจุดปลายอีกข้าง ครึ่งวงกลมจะอยู่ทางซ้ายของทิศที่แตะ"], need: 2 },
    arc: { name: "ส่วนโค้งของวงกลมจากจุดศูนย์กลาง", steps: ["แตะจุดศูนย์กลาง", "แตะจุดเริ่มต้นของส่วนโค้ง", "แตะจุดที่บอกปลายส่วนโค้ง ส่วนโค้งวนทวนเข็มนาฬิกา"], need: 3 },
    arc3: { name: "ส่วนโค้งของวงกลมผ่าน 3 จุด", steps: ["แตะจุดเริ่มต้น", "แตะจุดที่ส่วนโค้งผ่าน", "แตะจุดปลาย"], need: 3 },
    sector: { name: "เซกเตอร์ของวงกลมจากจุดศูนย์กลาง", steps: ["แตะจุดศูนย์กลาง", "แตะจุดเริ่มต้นของส่วนโค้ง", "แตะจุดที่บอกปลายส่วนโค้ง เซกเตอร์วนทวนเข็มนาฬิกา"], need: 3 },
    ang: { name: "มุม", steps: ["แตะจุดบนแขนมุมข้างแรก", "แตะจุดยอดมุม", "แตะจุดบนแขนมุมอีกข้าง"], need: 3 },
    del: { name: "ลบวัตถุ", steps: ["แตะจุด เส้น หรือรูปที่ต้องการลบ"], noRubber: true },
    clear: { name: "ล้างทั้งหมด", action: true }
  };
  const GROUPS = [["move"], ["point", "mid"], ["line", "seg", "ray", "vec"], ["perp", "par"], ["poly", "rpoly"], ["circ", "circr", "circ3", "semi", "arc", "arc3", "sector"], ["ang"], ["del", "clear"]];
  const gCur = GROUPS.map(g => g[0]);
  const tbar = $("#tools"), menu = document.createElement("div");
  menu.className = "tmenu"; menu.hidden = true; document.body.appendChild(menu);
  const svgI = k => `<svg viewBox="0 0 32 32" aria-hidden="true">${ICON[k]}</svg>`;
  function buildBar() {
    tbar.innerHTML = GROUPS.map((g, i) => `<button class="tg-btn${g.length > 1 ? " multi" : ""}" data-g="${i}" aria-label="${TOOLS[gCur[i]].name}" aria-pressed="${g.includes(S.tool) && gCur[i] === S.tool}">${svgI(gCur[i])}</button>`).join("")
      + `<span class="tsep"></span><button class="tg-btn act" id="tUndo" aria-label="ย้อนกลับ">${svgI("undo")}</button><button class="tg-btn act" id="tRedo" aria-label="ทำซ้ำ">${svgI("redo")}</button><button class="tg-btn act kb" id="tKeys" aria-label="ปุ่มลัด">${svgI("keys")}</button>`;
    $$(".tg-btn[data-g]", tbar).forEach(b => b.onclick = e => {
      e.stopPropagation();
      const gi = +b.dataset.g, g = GROUPS[gi];
      if (g.length === 1) { menu.hidden = true; setTool(g[0]); return; }
      if (!menu.hidden && menu.dataset.g === String(gi)) { menu.hidden = true; return; }
      if (!TOOLS[gCur[gi]].action) setTool(gCur[gi]);
      openMenu(gi, b);
    });
    $("#tUndo").onclick = undo; $("#tRedo").onclick = redo; $("#tKeys").onclick = () => window.KPKeys && KPKeys.open(); syncUndo();
  }
  function openMenu(gi, b) {
    menu.dataset.g = gi;
    menu.innerHTML = GROUPS[gi].map(k => `<button data-t="${k}" class="${TOOLS[k].action ? "danger" : ""}" aria-pressed="${k === S.tool}">${svgI(k)}<span>${TOOLS[k].name}</span></button>`).join("");
    menu.hidden = false;
    const r = (tbar.querySelector(`[data-g="${gi}"]`) || b).getBoundingClientRect();
    menu.style.left = Math.min(innerWidth - menu.offsetWidth - 8, r.left) + "px";
    menu.style.top = r.bottom + 8 + "px";
    $$("button", menu).forEach(m => m.onclick = e => {
      e.stopPropagation(); menu.hidden = true;
      const k = m.dataset.t;
      if (TOOLS[k].action) { clearAll(); return; }
      gCur[gi] = k; setTool(k);
    });
  }
  document.addEventListener("pointerdown", e => { if (!menu.hidden && !e.target.closest(".tmenu") && !e.target.closest(".tg-btn")) menu.hidden = true; });
  function setTool(t, quiet) { S.tool = t; sel = []; selObj = null; closeEd(); closeAsk(); buildBar(); if (!quiet) hint(TOOLS[t].steps[0]); render(); save(); }
  let ht;
  function hint(m) { const el = $("#hint"); el.textContent = m; el.classList.add("on"); clearTimeout(ht); ht = setTimeout(() => el.classList.remove("on"), 3200); }

  /* ---------- เล่นการแปลง ---------- */
  const playBtn = $("#playBtn");
  playBtn.onclick = () => {
    if (playing) return;
    if (!S.fig.pts.length) { toast("สร้างจุดหรือรูปบนกระดานก่อนนะ"); return; }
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

  /* ---------- เลือกจุดและวัตถุ ---------- */
  const local = e => { const r = sv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function centerPos(ck) { return ck === "ctr" ? [S.rot.cx, S.rot.cy] : ck === "dctr" ? [S.dil.cx, S.dil.cy] : [S.ref.px, S.ref.py]; }
  function pickPx(px, py, touch, ptsOnly) {
    const R = touch ? 22 : 13, c = [];
    S.fig.pts.forEach((p, i) => c.push(["p" + i, X(p.x), Y(p.y)]));
    const ck = centerKeys()[0];
    if (!ptsOnly && ck && S.tool === "move") { const q = centerPos(ck); c.unshift([ck, X(q[0]), Y(q[1])]); }
    if (!ptsOnly && S.mode === "tr" && S.img && S.tool === "move") S.fig.pts.forEach((p, i) => { const q = mapP([p.x, p.y]); c.push(["m" + i, X(q[0]), Y(q[1])]); });
    let best = null, bd = R;
    c.forEach(([h, x, y]) => { const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = h; } });
    if (!best && !ptsOnly && S.tool === "move" && S.mode === "ref" && (S.ref.kind === "xk" || S.ref.kind === "yk")) {
      const d = S.ref.kind === "xk" ? Math.abs(px - X(S.ref.k)) : Math.abs(py - Y(S.ref.k));
      if (d < R * .8) best = "line";
    }
    return best;
  }
  function segDistPx(A, B, px, py, kind) {
    const dx = B[0] - A[0], dy = B[1] - A[1];
    let t = ((px - A[0]) * dx + (py - A[1]) * dy) / (dx * dx + dy * dy || 1);
    if (kind === "seg" || kind === "vec") t = Math.max(0, Math.min(1, t)); else if (kind === "ray") t = Math.max(0, t);
    return Math.hypot(px - A[0] - dx * t, py - A[1] - dy * t);
  }
  function pickObj(px, py, touch, filter) {
    const R = touch ? 16 : 9, PR = prims(); let best = -1, bd = R;
    PR.forEach(r => {
      if (!r || (filter && !filter(S.fig.objs[r.i]))) return;
      const P = r.P.map(p => [X(p[0]), Y(p[1])]); let d = Infinity;
      if (r.k === "poly") { P.forEach((p, k) => { d = Math.min(d, segDistPx(p, P[(k + 1) % P.length], px, py, "seg")); }); if (inPoly([px, py], P)) d = Math.min(d, R * .9); }
      else if (r.k === "circ") d = Math.abs(Math.hypot(px - P[0][0], py - P[0][1]) - Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]));
      else if (r.k === "ang") d = Math.hypot(px - P[1][0], py - P[1][1]) < 34 ? R * .8 : Infinity;
      else if (r.k === "arc" || r.k === "sector") {
        const A = arcPath(r.P).map(p => [X(p[0]), Y(p[1])]);
        for (let k = 0; k + 1 < A.length; k++) d = Math.min(d, segDistPx(A[k], A[k + 1], px, py, "seg"));
        if (r.k === "sector") { d = Math.min(d, segDistPx(P[0], P[1], px, py, "seg"), segDistPx(P[0], A[A.length - 1], px, py, "seg")); if (inPoly([px, py], [P[0], ...A])) d = Math.min(d, R * .9); }
      }
      else d = segDistPx(P[0], P[1], px, py, r.k);
      if (d < bd) { bd = d; best = r.i; }
    });
    return best;
  }
  function inPoly(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; }
  function addPoint(px, py) {
    const g = steps(), [mx, my] = toM(px, py), x = snapV(mx, g.snap), y = snapV(my, g.snap);
    const ex = S.fig.pts.findIndex(p => Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9);
    if (ex >= 0) return ex;
    S.fig.pts.push({ x, y, n: nextName() });
    return S.fig.pts.length - 1;
  }
  const ptOrNew = (px, py, touch) => { const h = pickPx(px, py, touch, true); return h ? +h.slice(1) : addPoint(px, py); };
  function removeStuff(ptSet, objSet) { // ลบแบบต่อเนื่อง วัตถุที่พึ่งพาสิ่งที่ถูกลบจะหายไปด้วย
    let ch = true;
    while (ch) {
      ch = false;
      S.fig.pts.forEach((p, i) => { if (!ptSet.has(i) && p.dep && p.dep.slice(1).some(j => ptSet.has(j))) { ptSet.add(i); ch = true; } });
      S.fig.objs.forEach((o, i) => { if (!objSet.has(i) && (o.p.some(j => ptSet.has(j)) || ((o.t === "perp" || o.t === "par") && objSet.has(o.o)))) { objSet.add(i); ch = true; } });
    }
    const pm = [], om = []; let k = 0;
    S.fig.pts.forEach((_, i) => pm[i] = ptSet.has(i) ? -1 : k++); k = 0;
    S.fig.objs.forEach((_, i) => om[i] = objSet.has(i) ? -1 : k++);
    S.fig.pts = S.fig.pts.filter((_, i) => !ptSet.has(i)).map(p => p.dep ? { ...p, dep: [p.dep[0], ...p.dep.slice(1).map(j => pm[j])] } : p);
    S.fig.objs = S.fig.objs.filter((_, i) => !objSet.has(i)).map(o => ({ ...o, p: o.p.map(j => pm[j]), ...(o.o != null ? { o: om[o.o] } : {}) }));
  }
  const usedBy = i => S.fig.objs.some(o => o.p.includes(i)) || S.fig.pts.some(p => p.dep && p.dep.slice(1).includes(i));

  /* ---------- แตะเพื่อสร้าง ---------- */
  function finish(msg) { sel = []; selObj = null; S.shape = ""; upd(); if (msg) hint(msg); }
  function tapCreate(px, py, touch) {
    const t = S.tool, T = TOOLS[t];
    if (t === "point") { snap(); addPoint(px, py); S.shape = ""; upd(); return; }
    if (t === "del") {
      const h = pickPx(px, py, touch, true);
      if (h) { snap(); removeStuff(new Set([+h.slice(1)]), new Set()); finish(); return; }
      const o = pickObj(px, py, touch);
      if (o >= 0) {
        snap(); const ob = S.fig.objs[o], cand = new Set(ob.p);
        removeStuff(new Set(), new Set([o]));
        // จุดที่ไม่มีวัตถุใดใช้แล้วและสร้างมากับวัตถุ ให้คงไว้ ครูลบเองได้
        void cand; finish();
      }
      return;
    }
    if (t === "perp" || t === "par") {
      const h = pickPx(px, py, touch, true);
      if (h) { sel = [+h.slice(1)]; }
      else {
        const o = pickObj(px, py, touch, ob => LINEISH.has(ob.t));
        if (o >= 0) selObj = o;
        else { snap(); sel = [addPoint(px, py)]; }
      }
      if (sel.length && selObj != null) {
        if (!undoS.length || undoS[undoS.length - 1] !== JSON.stringify(S.fig)) snap();
        S.fig.objs.push({ t, p: [sel[0]], o: selObj }); finish(); return;
      }
      render(); hint(selObj != null ? "แตะจุดที่เส้นใหม่ผ่าน" : "แตะเส้นที่ต้องการ" + (t === "perp" ? "ตั้งฉาก" : "ขนาน"));
      return;
    }
    if (t === "mid" && !sel.length && !pickPx(px, py, touch, true)) {
      const o = pickObj(px, py, touch, ob => ob.t === "seg" || ob.t === "vec");
      if (o >= 0) { snap(); const ob = S.fig.objs[o]; S.fig.pts.push({ x: 0, y: 0, n: nextName(), dep: ["mid", ob.p[0], ob.p[1]] }); finish(); return; }
    }
    if (!sel.length) snap();   // จุดใหม่ที่สร้างระหว่างทางย้อนกลับได้ในครั้งเดียว
    const i = ptOrNew(px, py, touch);
    if (t === "poly") {
      if (sel.length >= 3 && i === sel[0]) { S.fig.objs.push({ t: "poly", p: sel.slice() }); finish(); return; }
      if (sel[sel.length - 1] !== i && !sel.includes(i)) sel.push(i);
      render(); hint(sel.length >= 3 ? "แตะจุดถัดไป หรือแตะจุดแรกเพื่อปิดรูป" : "แตะจุดยอดถัดไป"); return;
    }
    if (sel[sel.length - 1] === i && T.need > 1) { render(); return; }
    sel.push(i);
    if (sel.length < T.need) { render(); hint(T.steps[Math.min(sel.length, T.steps.length - 1)]); return; }
    const s = sel.slice();
    if (t === "mid") { S.fig.pts.push({ x: 0, y: 0, n: nextName(), dep: ["mid", s[0], s[1]] }); finish(); }
    else if (t === "line" || t === "seg" || t === "ray" || t === "vec" || t === "circ" || t === "semi") { S.fig.objs.push({ t, p: s }); finish(); }
    else if (t === "arc" || t === "sector") {
      if (s[1] === s[0] || s[2] === s[0]) { sel = []; render(); toast("จุดศูนย์กลางต้องไม่ใช่จุดเดียวกับปลายส่วนโค้ง"); return; }
      S.fig.objs.push({ t, p: s }); finish();
    } else if (t === "arc3") {
      if (!circum(...s.map(j => [S.fig.pts[j].x, S.fig.pts[j].y]))) { sel = []; render(); toast("สามจุดอยู่บนเส้นตรงเดียวกัน สร้างส่วนโค้งไม่ได้"); return; }
      S.fig.objs.push({ t, p: s }); finish();
    }
    else if (t === "circ3") {
      const P = s.map(j => [S.fig.pts[j].x, S.fig.pts[j].y]);
      if (!circum(...P)) { sel = []; render(); toast("สามจุดอยู่บนเส้นตรงเดียวกัน สร้างวงกลมไม่ได้"); return; }
      S.fig.objs.push({ t, p: s }); finish();
    } else if (t === "ang") { S.fig.objs.push({ t, p: s, n: nextGreek() }); finish(); }
    else if (t === "circr") { render(); askRadius(s[0], px, py); }
    else if (t === "rpoly") { render(); askSides(s, px, py); }
  }

  /* ---------- กล่องถามค่า ---------- */
  const ask = $("#ask");
  function closeAsk() { if (!ask.hidden) { ask.hidden = true; if (S.tool === "circr" || S.tool === "rpoly") sel = []; selObj = null; paintKey = null; render(); } }
  function showAsk(html, px, py) {
    ask.classList.remove("paint"); ask.innerHTML = html; ask.hidden = false;
    ask.style.left = Math.max(8, Math.min(W - ask.offsetWidth - 8, px + 14)) + "px";
    ask.style.top = Math.max(8, Math.min(H - ask.offsetHeight - 8, py + 14)) + "px";
    $(".ed-x", ask).onclick = () => { ask.hidden = true; sel = []; selObj = null; paintKey = null; render(); };
  }
  /* ---------- ทาสี ---------- */
  const PALETTE = [["#ff7a59", "ส้มปะการัง"], ["#ff5e8a", "ชมพู"], ["#e03131", "แดง"], ["#f59f00", "ส้ม"], ["#f2c200", "เหลือง"], ["#2f9e44", "เขียว"],
    ["#12b886", "เขียวมิ้นต์"], ["#1c7ed6", "น้ำเงิน"], ["#3bb3f5", "ฟ้า"], ["#7c5cff", "ม่วง"], ["#c13fd6", "ม่วงชมพู"], ["#343a40", "ดำ"]];
  const OBJ_NAME = { seg: "ส่วนของเส้นตรง", line: "เส้นตรง", ray: "รังสี", vec: "เวกเตอร์", perp: "เส้นตั้งฉาก", par: "เส้นขนาน", poly: "รูปหลายเหลี่ยม", circ: "วงกลม", circr: "วงกลม",
    circ3: "วงกลม", semi: "ครึ่งวงกลม", arc: "ส่วนโค้ง", arc3: "ส่วนโค้ง", sector: "เซกเตอร์", ang: "มุม" };
  const FILLABLE = new Set(["circ", "circr", "circ3", "semi", "arc", "arc3"]), DASHABLE = new Set(["seg", "line", "ray", "vec", "perp", "par", "poly", "circ", "circr", "circ3", "semi", "arc", "arc3", "sector"]);
  let paintKey = null;
  function openPaint(kind, i, px, py) {
    const it = kind === "p" ? S.fig.pts[i] : S.fig.objs[i];
    if (!it) return;
    paintKey = kind + i; if (kind === "o") selObj = i; else sel = [i];
    const title = kind === "p" ? `สีของจุด ${htmlName(it.n)}` : `สีของ${OBJ_NAME[it.t] || "วัตถุ"}`;
    const seg2 = (id, opts, cur) => `<div class="pseg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join("")}</div>`;
    showAsk(`<div class="ed-h"><b>${title}</b><button class="ed-x" aria-label="ปิด">×</button></div>
      <div class="swatches">${PALETTE.map(([c, n]) => `<button class="sw" data-c="${c}" title="${n}" aria-label="${n}" aria-pressed="${(it.c || "") === c}" style="--sw:${c}"></button>`).join("")}
        <label class="sw any" title="เลือกสีเอง" aria-label="เลือกสีเอง"><input type="color" id="pAny" value="${it.c || "#ff7a59"}"></label></div>
      ${kind === "o" && FILLABLE.has(it.t) ? `<div class="plab">พื้นด้านใน</div>` + seg2("pFill", [["0", "ไม่ทาสี"], ["1", "ทาสีพื้น"]], it.f ? "1" : "0") : ""}
      ${kind === "o" && DASHABLE.has(it.t) ? `<div class="plab">ลักษณะเส้น</div>` + seg2("pDash", [["0", "เส้นทึบ"], ["1", "เส้นประ"]], it.d ? "1" : "0") : ""}
      <div class="plab">ภาพที่ได้จากการแปลง</div>${seg2("pImg", [["0", "สีม่วงเดิม"], ["1", "สีเดียวกัน"]], it.mc ? "1" : "0")}
      <div class="ed-act"><button class="chip" id="pReset">ใช้สีเดิม</button><button class="ed-ok" id="pOk">เสร็จ</button></div>`, px, py);
    ask.classList.add("paint");
    const ch = fn => { snap(); fn(); S.shape = ""; save(); render(); openPaintRefresh(); };
    const openPaintRefresh = () => {
      $$(".sw[data-c]", ask).forEach(b => b.setAttribute("aria-pressed", (it.c || "") === b.dataset.c));
      [["pFill", it.f], ["pDash", it.d], ["pImg", it.mc]].forEach(([id, v]) => { const el = $("#" + id, ask); if (el) $$("button", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (v ? "1" : "0"))); });
    };
    $$(".sw[data-c]", ask).forEach(b => b.onclick = () => ch(() => { it.c = b.dataset.c; }));
    $("#pAny").oninput = e => { it.c = e.target.value; render(); openPaintRefresh(); };
    $("#pAny").onchange = () => save();
    $("#pAny").onclick = () => snap();
    [["pFill", "f"], ["pDash", "d"], ["pImg", "mc"]].forEach(([id, k]) => { const el = $("#" + id, ask); if (el) $$("button", el).forEach(b => b.onclick = () => ch(() => { if (b.dataset.v === "1") it[k] = 1; else delete it[k]; if (k === "mc" && !it.c && b.dataset.v === "1") it.c = "#ff7a59"; })); });
    $("#pReset").onclick = () => ch(() => { ["c", "f", "d", "mc"].forEach(k => delete it[k]); });
    $("#pOk").onclick = () => closeAsk();
    render();
  }
  function askRadius(c, px, py) {
    showAsk(`<div class="ed-h"><b>ความยาวรัศมี</b><button class="ed-x" aria-label="ปิด">×</button></div>
      <div class="row2"><input id="askR" type="number" min="0.1" step="0.5" value="2" inputmode="decimal"><span>หน่วย</span></div>
      <div class="chips">${[1, 2, 3, 4, 5].map(v => `<button class="chip" data-v="${v}">${v}</button>`).join("")}</div>
      <div class="ed-act"><button class="ed-ok" id="askOk">สร้างวงกลม</button></div>`, px, py);
    const go = v => { v = +v; if (!(v > 0)) { $("#askR").focus(); return; } ask.hidden = true; S.fig.objs.push({ t: "circr", p: [c], r: clean(v) }); finish(); };
    $("#askOk").onclick = () => go($("#askR").value);
    $$(".chip", ask).forEach(b => b.onclick = () => go(b.dataset.v));
    $("#askR").onkeydown = e => { if (e.key === "Enter") go(e.target.value); if (e.key === "Escape") closeAsk(); };
    setTimeout(() => { $("#askR").focus(); $("#askR").select(); }, 30);
  }
  function askSides(s, px, py) {
    showAsk(`<div class="ed-h"><b>จำนวนด้าน</b><button class="ed-x" aria-label="ปิด">×</button></div>
      <div class="chips">${[3, 4, 5, 6, 7, 8, 9, 10].map(v => `<button class="chip" data-v="${v}">${v}</button>`).join("")}</div>`, px, py);
    $$(".chip", ask).forEach(b => b.onclick = () => {
      const n = +b.dataset.v, A = S.fig.pts[s[0]], B = S.fig.pts[s[1]], idx = [s[0], s[1]];
      let p0 = [A.x, A.y], p1 = [B.x, B.y];
      for (let k = 2; k < n; k++) { // หมุนด้านเดิมด้วยมุมภายนอก ได้จุดยอดถัดไป
        const q = rotP(p0, p1[0], p1[1], -(180 - 360 / n));
        S.fig.pts.push({ x: clean(q[0]), y: clean(q[1]), n: nextName() }); idx.push(S.fig.pts.length - 1);
        p0 = p1; p1 = q;
      }
      ask.hidden = true; S.fig.objs.push({ t: "poly", p: idx }); finish();
    });
  }

  /* ---------- ลาก แตะ ซูม ---------- */
  const ptrs = new Map(); let act = null;
  sv.addEventListener("pointerdown", e => {
    const [px, py] = local(e), touch = e.pointerType === "touch";
    ptrs.set(e.pointerId, [px, py]); sv.setPointerCapture(e.pointerId);
    menu.hidden = true;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      act = { type: "pinch", d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sc, vx, vy };
      hot = null; return;
    }
    if (!ed.hidden) closeEd();
    if (!ask.hidden) closeAsk();
    const edT = e.target.closest && e.target.closest("[data-edit]");
    if (edT && !playing && (S.tool === "move" || S.tool === "point")) { act = { type: "none" }; openEd(edT.dataset.edit, px, py); e.preventDefault(); return; }
    const h = playing ? null : pickPx(px, py, touch); let o;
    const draggable = h && (h[0] !== "p" || !S.fig.pts[+h.slice(1)].dep);
    if ((S.tool === "move" || (S.tool === "point" && h && h[0] === "p")) && draggable) { act = { type: "drag", h, snapped: false, x: px, y: py }; hot = h; render(); }
    else if (S.tool === "move" && !h && !playing && (o = pickObj(px, py, touch)) >= 0) { // ลากทั้งวัตถุ
      const ids = [...new Set(S.fig.objs[o].p)].filter(j => !S.fig.pts[j].dep);
      act = { type: "odrag", o, m0: toM(px, py), ids, orig: ids.map(j => [S.fig.pts[j].x, S.fig.pts[j].y]), pre: JSON.stringify(S.fig), snapped: false, x: px, y: py };
      selObj = o; render();
    }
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
      mouse = [px, py];
      if (sel.length) render();
      if (!touch) sv.style.cursor = e.target.closest && e.target.closest("[data-edit]") && (S.tool === "move" || S.tool === "point") ? "text" : pickPx(px, py) ? (S.tool === "move" ? "grab" : "pointer") : S.tool === "move" ? (pickObj(px, py) >= 0 ? "move" : "default") : "crosshair";
      return;
    }
    if (act.type === "tap") {
      if (Math.hypot(px - act.x, py - act.y) > 6) act.moved = true;
      if (act.moved) { vx = act.vx - (px - act.x) / sc; vy = act.vy + (py - act.y) / sc; sv.style.cursor = "grabbing"; render(); }
      return;
    }
    if (act.type === "odrag") {
      sv.style.cursor = "grabbing";
      const g = steps(), m = toM(px, py), dx = snapV(m[0] - act.m0[0], g.snap), dy = snapV(m[1] - act.m0[1], g.snap);
      if (!act.snapped && (dx || dy)) { undoS.push(act.pre); redoS = []; act.snapped = true; syncUndo(); }
      act.ids.forEach((j, k) => { S.fig.pts[j].x = clean(act.orig[k][0] + dx); S.fig.pts[j].y = clean(act.orig[k][1] + dy); });
      S.shape = ""; render(); return;
    }
    if (act.type !== "drag") return;
    sv.style.cursor = "grabbing";
    const g = steps(), [mx, my] = toM(px, py), sx = snapV(mx, g.snap), sy = snapV(my, g.snap), h = act.h;
    const pre = JSON.stringify(S.fig);
    let ch = false;
    if (h[0] === "p") { const p = S.fig.pts[+h.slice(1)]; if (p.x !== sx || p.y !== sy) { if (!act.snapped) { undoS.push(pre); redoS = []; act.snapped = true; syncUndo(); } p.x = sx; p.y = sy; S.shape = ""; ch = true; } }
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
    if (a.type === "pinch") { act = ptrs.size === 0 ? null : { type: "none" }; return; }
    act = null; hot = null; sv.style.cursor = ""; if (a.type === "odrag") selObj = null;
    if (S.tool === "move" && !a.snapped && !playing) { // แตะเฉย ๆ ไม่ได้ลาก เปิดกล่องทาสี
      if (a.type === "odrag") { openPaint("o", a.o, a.x, a.y); return; }
      if (a.type === "drag" && a.h[0] === "p") { openPaint("p", +a.h.slice(1), a.x, a.y); return; }
    }
    if (a.type === "tap" && !a.moved && !playing && S.tool !== "move") { tapCreate(a.x, a.y, a.touch); return; }
    upd();
  }
  sv.addEventListener("pointerup", endPtr); sv.addEventListener("pointercancel", endPtr);
  sv.addEventListener("pointerleave", () => { mouse = null; if (sel.length) render(); });
  box.addEventListener("wheel", e => {
    if (e.target.closest(".ed")) return;
    e.preventDefault();
    const [px, py] = local(e);
    const mouseWheel = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY));
    if (e.ctrlKey || mouseWheel) zoomAt(px, py, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022) * (e.deltaMode ? 30 : 1)));
    else { vx += e.deltaX / sc; vy -= e.deltaY / sc; }
    render();
  }, { passive: false });
  let gs0 = 1;
  box.addEventListener("gesturestart", e => { e.preventDefault(); gs0 = 1; });
  box.addEventListener("gesturechange", e => { e.preventDefault(); const [px, py] = local(e); zoomAt(px, py, e.scale / gs0); gs0 = e.scale; render(); });
  box.addEventListener("gestureend", e => e.preventDefault());

  /* ---------- กล่องตั้งชื่อ ---------- */
  const ed = $("#ed"), edIn = $("#edIn"), edMsg = $("#edMsg"), edDeg = $("#edDeg");
  const GREEK = { theta: "θ", alpha: "α", beta: "β", phi: "φ", gamma: "γ", delta: "δ" };
  const subToDigit = s => s.replace(/[₀-₉]/g, c => SUBD.indexOf(c));
  const normPt = s => { s = subToDigit(s.trim().replace(/\s+/g, "").replace(/[′'’`ʹ″]/g, "")); return /^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s; };
  const normLow = s => { s = subToDigit(s.trim().replace(/\s+/g, "")); const g = GREEK[s.toLowerCase()]; if (g) return g; return /^[A-Z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s; };
  const isPtKey = k => k[0] === "p" || k === "ctr" || k === "dctr" || k === "rpt";
  function chips(list) {
    $("#edChips").innerHTML = list.map(([v, l]) => `<button class="chip" data-v="${esc(v)}">${l}</button>`).join("");
    $$("#edChips .chip").forEach(c => c.onclick = () => {
      const v = c.dataset.v;
      if (v.startsWith("set:")) {
        snap();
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
    } else if (key === "ang" || key[0] === "o") {
      $("#edTitle").textContent = key === "ang" ? "ชื่อมุมที่หมุน" : "ชื่อมุม";
      edIn.value = key === "ang" ? S.names.ang : S.fig.objs[+key.slice(1)].n || ""; edIn.placeholder = "เช่น θ หรือ α"; edDeg.value = S.rot.ang;
      chips([["θ", "θ"], ["α", "α"], ["β", "β"], ["φ", "φ"], ["", "ไม่ตั้งชื่อ"]]);
    } else {
      $("#edTitle").textContent = "ชื่อเส้นสะท้อน";
      edIn.value = S.names.line; edIn.placeholder = "เช่น ℓ หรือ m";
      chips([["ℓ", "ℓ"], ["m", "m"], ["n", "n"], ["", "ไม่ตั้งชื่อ"]]);
    }
    ed.hidden = false;
    ed.style.left = Math.max(8, Math.min(W - ed.offsetWidth - 8, px + 14)) + "px";
    ed.style.top = Math.max(8, Math.min(H - ed.offsetHeight - 8, py + 14)) + "px";
    render();
    setTimeout(() => { edIn.focus(); edIn.select(); }, 30);
  }
  function closeEd() { if (ed.hidden) return; ed.hidden = true; edKey = null; render(); }
  const bad = m => { edMsg.textContent = m; edMsg.className = "ed-msg"; edIn.focus(); return false; };
  function commit() {
    const key = edKey, raw = edIn.value;
    if (!key) return;
    if (isPtKey(key)) {
      const n = normPt(raw);
      if (!/^[A-Z][0-9]{0,2}$/.test(n)) return bad("ชื่อจุดใช้อักษรภาษาอังกฤษตัวพิมพ์ใหญ่ 1 ตัว ตามด้วยตัวเลขห้อยได้ เช่น P หรือ P1");
      const self = key[0] === "p" ? +key.slice(1) : -1;
      const others = S.fig.pts.filter((_, j) => j !== self).map(p => p.n).concat(centerKeys().filter(k => k !== key).map(k => S.names[k]));
      if (others.includes(n)) return bad(`ชื่อ ${n} ใช้กับจุดอื่นแล้ว จุดแต่ละจุดต้องมีชื่อไม่ซ้ำกัน`);
      if (self >= 0) { snap(); S.fig.pts[self].n = n; } else S.names[key] = n;
      toast(self >= 0 ? `ตั้งชื่อเป็น ${n} แล้ว ภาพที่ได้คือ ${n}′` : `ตั้งชื่อเป็น ${n} แล้ว`);
    } else if (key === "ang" || key[0] === "o") {
      const n = normLow(raw);
      if (n && !/^([α-ω]|[a-z])[0-9]?$/.test(n)) return bad("ชื่อมุมใช้อักษรกรีกหรืออักษรอังกฤษตัวพิมพ์เล็ก เช่น θ หรือ α");
      if (key === "ang") {
        const d = Math.round(+edDeg.value);
        if (!(d >= 1 && d <= 360)) return bad("ขนาดมุมต้องอยู่ระหว่าง 1 ถึง 360 องศา");
        S.names.ang = n; S.rot.ang = d; tAnim = 1;
      } else { snap(); S.fig.objs[+key.slice(1)].n = n; }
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
  edIn.addEventListener("input", () => {
    if (!edKey) return;
    const raw = edIn.value;
    if (edKey[0] === "p" && /[′'’`]/.test(raw)) { edMsg.textContent = "ไม่ต้องใส่ ′ เอง ภาพที่ได้จะเติมให้อัตโนมัติ"; edMsg.className = "ed-msg ok"; }
    else if (isPtKey(edKey) && /^[a-z]/.test(raw)) { edMsg.textContent = "ชื่อจุดใช้ตัวพิมพ์ใหญ่ ระบบจะเปลี่ยนให้"; edMsg.className = "ed-msg ok"; }
    else edMsg.textContent = "";
  });
  [ed, ask].forEach(el => el.addEventListener("pointerdown", e => e.stopPropagation()));
  /* ---------- ปุ่มลัด ---------- */
  const K = window.KPKeys;
  const TOOL_KEYS = { KeyV: "move", KeyP: "point", KeyM: "mid", KeyL: "line", KeyS: "seg", KeyR: "ray", KeyE: "vec", KeyT: "perp", KeyH: "par",
    KeyG: "poly", KeyO: "circ", KeyN: "ang", KeyD: "del" };
  const KEY_OF = Object.fromEntries(Object.entries(TOOL_KEYS).map(([c, t]) => [t, c.slice(3)]));
  if (K) K.init([
    ["ทั่วไป", [["Mod Z", "ย้อนกลับ"], ["Mod Shift Z / Mod Y", "ทำซ้ำ"], ["Delete / Backspace", "ลบจุดหรือวัตถุที่เลือกอยู่"], ["Esc", "ยกเลิก ปิดกล่อง หรือเลิกเลือก"], ["Space", "ดูการแปลง"], ["?", "เปิดหน้าปุ่มลัดนี้"]]],
    ["การแปลง", [["1", "เลื่อนขนาน"], ["2", "การหมุน"], ["3", "การสะท้อน"], ["4", "การย่อขยาย"]]],
    ["เครื่องมือสร้าง", Object.entries(TOOL_KEYS).map(([c, t]) => [c.slice(3), TOOLS[t].name])],
    ["มุมมอง", [["+ / −", "ซูมเข้า ซูมออก"], ["0", "กลับมุมมองเริ่มต้น"], ["← ↑ → ↓", "เลื่อนกระดาน กด Shift ค้างเพื่อเลื่อนไกลขึ้น"]]]
  ]);
  const findTool = t => { const gi = GROUPS.findIndex(g => g.includes(t)); if (gi >= 0) gCur[gi] = t; setTool(t); };
  document.addEventListener("keydown", e => {
    if (K && K.isOpen()) return;
    const inField = K ? K.typing() : /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName);
    if (e.key === "Escape") { menu.hidden = true; if (!ed.hidden) closeEd(); else if (!ask.hidden) closeAsk(); else if (sel.length || selObj != null) { sel = []; selObj = null; render(); } else if (S.tool !== "move") setTool("move"); return; }
    if (inField) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.altKey) {
      if (e.code === "KeyZ") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (e.code === "KeyY") { e.preventDefault(); redo(); }
      return;
    }
    if (e.altKey) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      if (paintKey) { e.preventDefault(); const kind = paintKey[0], i = +paintKey.slice(1); snap(); removeStuff(kind === "p" ? new Set([i]) : new Set(), kind === "o" ? new Set([i]) : new Set()); ask.hidden = true; paintKey = null; finish(); toast("ลบแล้ว กดย้อนกลับเพื่อเอาคืนได้"); }
      else if (sel.length) { e.preventDefault(); sel.pop(); render(); }
      return;
    }
    if (e.code === "Space") { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); playBtn.click(); return; }
    if (/^Digit[1-4]$/.test(e.code) && !e.shiftKey) { const m = ["tr", "rot", "ref", "dil"][+e.code[5] - 1]; $(`#tabs [data-mode=${m}]`).click(); return; }
    if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd") { zoomAt(W / 2, H / 2, 1.25); render(); return; }
    if (e.key === "-" || e.key === "−" || e.code === "NumpadSubtract") { zoomAt(W / 2, H / 2, 1 / 1.25); render(); return; }
    if (e.code === "Digit0" || e.code === "Numpad0") { $("#zHome").click(); return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (arrows) { e.preventDefault(); const d = (e.shiftKey ? 160 : 40) / sc; vx += arrows[0] * d; vy += arrows[1] * d; render(); return; }
    if (!e.shiftKey && TOOL_KEYS[e.code]) { e.preventDefault(); menu.hidden = true; findTool(TOOL_KEYS[e.code]); hint(TOOLS[TOOL_KEYS[e.code]].name); }
  });

  /* ---------- คำอธิบายเมื่อชี้เมาส์ ---------- */
  const TIP_DESC = {
    move: "ลากจุดเพื่อย้ายจุด ลากเส้นหรือรูปเพื่อย้ายทั้งชิ้น แตะเส้น รูป หรือจุดเพื่อเลือกสี ลากที่ว่างเพื่อเลื่อนกระดาน และคลิกชื่อจุดเพื่อพิมพ์ชื่อใหม่",
    point: "คลิกที่ใดก็ได้บนกระดานเพื่อวางจุด จุดจะวางลงตรงเส้นตารางให้เอง และได้ชื่อ A B C ไปตามลำดับ",
    mid: "คลิกจุดสองจุด หรือคลิกที่ส่วนของเส้นตรงหนึ่งครั้ง จะได้จุดกึ่งกลางที่ขยับตามเมื่อย้ายปลายเส้น",
    line: "คลิกจุดสองจุด ได้เส้นตรงที่ยาวไม่สิ้นสุดทั้งสองทาง ถ้าคลิกที่ว่างจะสร้างจุดใหม่ให้",
    seg: "คลิกจุดสองจุด ได้ส่วนของเส้นตรงที่มีจุดปลายสองข้าง",
    ray: "คลิกจุดเริ่มต้นก่อน แล้วคลิกจุดที่รังสีผ่าน รังสีจะยาวไม่สิ้นสุดไปทางนั้นทางเดียว",
    vec: "คลิกจุดเริ่มต้นแล้วคลิกจุดปลาย ได้เวกเตอร์ที่มีหัวลูกศรบอกทิศทาง",
    perp: "คลิกเส้นที่มีอยู่แล้ว จากนั้นคลิกจุดที่ต้องการ จะได้เส้นตรงผ่านจุดนั้นและตั้งฉากกับเส้นเดิม",
    par: "คลิกเส้นที่มีอยู่แล้ว จากนั้นคลิกจุดที่ต้องการ จะได้เส้นตรงผ่านจุดนั้นและขนานกับเส้นเดิม",
    poly: "คลิกจุดยอดทีละจุดไปรอบรูป แล้วคลิกจุดแรกอีกครั้งเพื่อปิดรูป",
    rpoly: "คลิกสองจุดเป็นด้านแรก แล้วเลือกจำนวนด้าน ได้รูปหลายเหลี่ยมที่ด้านยาวเท่ากันทุกด้าน",
    circ: "คลิกจุดศูนย์กลาง แล้วคลิกจุดที่วงกลมผ่าน ระยะระหว่างสองจุดคือรัศมี",
    circr: "คลิกจุดศูนย์กลาง แล้วพิมพ์ความยาวรัศมีเป็นหน่วย",
    circ3: "คลิกสามจุดที่ไม่อยู่บนเส้นตรงเดียวกัน ได้วงกลมที่ผ่านทั้งสามจุด",
    semi: "คลิกปลายเส้นผ่านศูนย์กลางสองจุด ครึ่งวงกลมจะอยู่ทางซ้ายของทิศที่คลิก ถ้าอยากได้อีกฝั่งให้คลิกสลับลำดับ",
    arc: "คลิกจุดศูนย์กลาง จุดเริ่มต้นของโค้ง แล้วคลิกจุดที่บอกปลายโค้ง ส่วนโค้งวนทวนเข็มนาฬิกา",
    arc3: "คลิกจุดเริ่มต้น จุดที่โค้งผ่าน และจุดปลาย ได้ส่วนโค้งที่ผ่านทั้งสามจุด",
    sector: "คลิกเหมือนส่วนโค้งจากจุดศูนย์กลาง แต่ได้รูปพัดที่ระบายสีด้านใน",
    ang: "คลิกจุดบนแขนมุมข้างหนึ่ง จุดยอดมุม และจุดบนแขนอีกข้าง ตามลำดับ จะแสดงขนาดมุม",
    del: "คลิกจุด เส้น หรือรูปที่ต้องการลบ ถ้าลบจุด สิ่งที่สร้างจากจุดนั้นจะหายไปด้วย",
    clear: "ลบทุกอย่างบนกระดาน ถ้าเผลอกด กดย้อนกลับเพื่อเอาคืนได้"
  };
  const kDesc = (p, q) => { const k = p / q; return k < 0 ? "k ติดลบ ภาพจะอยู่อีกฝั่งของจุดศูนย์กลางและกลับหัว" : k > 1 ? "k มากกว่า 1 ภาพจะขยายใหญ่ขึ้น" : "k อยู่ระหว่าง 0 กับ 1 ภาพจะย่อเล็กลง"; };
  const REF_TIP = { x: "พลิกรูปข้ามแกน X พิกัด y จะเปลี่ยนเครื่องหมาย", y: "พลิกรูปข้ามแกน Y พิกัด x จะเปลี่ยนเครื่องหมาย", yx: "พลิกรูปข้ามเส้นตรง y = x พิกัด x กับ y จะสลับที่กัน",
    ynx: "พลิกรูปข้ามเส้นตรง y = −x พิกัดจะสลับที่และเปลี่ยนเครื่องหมาย", xk: "พลิกรูปข้ามเส้นแนวตั้ง x = k ปรับค่า k ด้านล่าง หรือลากเส้นบนกระดาน",
    yk: "พลิกรูปข้ามเส้นแนวนอน y = k ปรับค่า k ด้านล่าง หรือลากเส้นบนกระดาน", pt: "สะท้อนผ่านจุด ได้ผลเท่ากับการหมุน 180° รอบจุดนั้น ลากจุดบนกระดานได้" };
  const STEP_TIP = { "tr.a": ["ระยะแนวนอน", "บวกคือไปทางขวา ลบคือไปทางซ้าย"], "tr.b": ["ระยะแนวตั้ง", "บวกคือขึ้น ลบคือลง"],
    "rot.cx": ["พิกัด x ของจุดหมุน", ""], "rot.cy": ["พิกัด y ของจุดหมุน", ""], "ref.k": ["ค่า k ของเส้นสะท้อน", ""], "ref.px": ["พิกัด x ของจุดสะท้อน", ""], "ref.py": ["พิกัด y ของจุดสะท้อน", ""],
    "dil.cx": ["พิกัด x ของจุดศูนย์กลาง", ""], "dil.cy": ["พิกัด y ของจุดศูนย์กลาง", ""], "dil.p": ["เศษของอัตราส่วน k", "k = เศษ ÷ ส่วน ใส่ค่าติดลบได้"], "dil.q": ["ส่วนของอัตราส่วน k", "k = เศษ ÷ ส่วน"] };
  function tipFor(el) {
    const kk = t => KEY_OF[t] ? ` ปุ่มลัด ${KEY_OF[t]}` : "";
    if (el.dataset.g != null) { const g = GROUPS[+el.dataset.g], k = gCur[+el.dataset.g]; return [TOOLS[k].name, TIP_DESC[k] + (g.length > 1 ? " กดอีกครั้งเพื่อเปิดเมนูเลือกเครื่องมืออื่นในกลุ่มนี้" : "") + kk(k)]; }
    if (el.dataset.t) return [TOOLS[el.dataset.t].name, TIP_DESC[el.dataset.t] + kk(el.dataset.t)];
    if (el.id === "tKeys") return ["ปุ่มลัด", "ดูปุ่มลัดคีย์บอร์ดทั้งหมด หรือกด ? บนคีย์บอร์ด"];
    const M = window.KPKeys ? KPKeys.MOD : "Ctrl";
    if (el.id === "tUndo") return ["ย้อนกลับ", `ยกเลิกสิ่งที่ทำล่าสุด ปุ่มลัด ${M} Z`];
    if (el.id === "tRedo") return ["ทำซ้ำ", `เอาสิ่งที่ย้อนกลับไปคืนมา ปุ่มลัด ${M} Shift Z`];
    if (el.dataset.mode) return ((t, n) => [t[0], t[1] + ` ปุ่มลัด ${n}`])({ tr: ["เลื่อนขนาน", "ย้ายทุกจุดไปทิศทางเดียวกันและระยะเท่ากันตามเวกเตอร์ รูปไม่เปลี่ยนขนาดและไม่หมุน"],
      rot: ["การหมุน", "หมุนรูปรอบจุดหมุนด้วยมุมที่กำหนด ทวนหรือตามเข็มนาฬิกา ลากจุดหมุนบนกระดานได้"],
      ref: ["การสะท้อน", "พลิกรูปข้ามเส้นหรือจุด ภาพอยู่ห่างจากเส้นสะท้อนเท่ากับรูปต้นแบบ"],
      dil: ["การย่อขยาย", "ขยายหรือย่อรูปจากจุดศูนย์กลางด้วยอัตราส่วน k รูปร่างเหมือนเดิมแต่ขนาดเปลี่ยน"] }[el.dataset.mode], { tr: 1, rot: 2, ref: 3, dil: 4 }[el.dataset.mode]);
    if (el.dataset.dx != null) return [el.getAttribute("aria-label"), "เปลี่ยนทิศทางโดยใช้ระยะเท่าเดิม แล้วปรับระยะต่อด้วยปุ่ม + − หรือพิมพ์ตัวเลข"];
    const st = el.closest(".stepper");
    if (st) { const t = STEP_TIP[st.dataset.k]; return [t[0], (el.classList.contains("sv") ? (st.dataset.k === "dil.p" || st.dataset.k === "dil.q" ? "คลิกเพื่อพิมพ์จำนวนเต็มเอง แล้วกด Enter" : "คลิกเพื่อพิมพ์ตัวเลขเอง เช่น 3, −2 หรือ 1.5 แล้วกด Enter") : `กดเพื่อ${el.dataset.d > 0 ? "เพิ่ม" : "ลด"}ทีละ 1`) + (t[1] ? " " + t[1] : "")]; }
    if (el.id === "angIn") return ["ขนาดมุม", "คลิกเพื่อพิมพ์ขนาดมุมเอง 1 ถึง 360 องศา แล้วกด Enter"];
    if (el.id === "angRange") return ["ขนาดมุม", "เลื่อนเพื่อเลือกมุมทีละ 5 องศา"];
    if (el.dataset.a) return [`หมุน ${el.dataset.a}°`, "เลือกมุมหมุนที่ใช้บ่อย"];
    if (el.dataset.dir) return [el.textContent, el.dataset.dir > 0 ? "หมุนทวนเข็มนาฬิกา เป็นทิศบวกในคณิตศาสตร์" : "หมุนตามเข็มนาฬิกา เป็นทิศลบในคณิตศาสตร์"];
    if (el.id === "rotOrigin" || el.id === "dilOrigin") return ["จุดกำเนิด", "ย้ายจุดศูนย์กลางไปที่ (0, 0)"];
    if (el.dataset.k && el.closest("#refChips")) return ["สะท้อนข้าม" + el.textContent, REF_TIP[el.dataset.k]];
    if (el.dataset.p) { const p = +el.dataset.p, q = +el.dataset.q; return [`k = ${p < 0 ? "−" : ""}${Math.abs(p)}${q > 1 ? "/" + q : ""}`, kDesc(p, q)]; }
    if (el.dataset.s) return [SHAPES[el.dataset.s].name, "วางรูปนี้บนกระดานแทนของเดิม ถ้ามีของเดิมอยู่ กดย้อนกลับเพื่อเอาคืนได้"];
    return { clearAll: ["ล้างกระดานทั้งหมด", TIP_DESC.clear], tgCoord: ["พิกัด", "แสดงหรือซ่อนพิกัดใต้ชื่อจุด"], tgGuide: ["เส้นช่วย", "แสดงหรือซ่อนเส้นประที่บอกว่าจุดแต่ละจุดเคลื่อนที่ไปอย่างไร"],
      tgImg: ["ภาพที่ได้", "ซ่อนภาพไว้ก่อนให้นักเรียนลองหาเอง แล้วกดดูการแปลงเพื่อเฉลย"], tgGrid: ["ตาราง", "แสดงหรือซ่อนเส้นตาราง"], tgAxes: ["แกน", "แสดงหรือซ่อนแกน X แกน Y และตัวเลขบนแกน"],
      zIn: ["ซูมเข้า", "ใช้ล้อเมาส์หรือบีบนิ้วบนทัชแพดก็ได้ ปุ่มลัด +"], zOut: ["ซูมออก", "ใช้ล้อเมาส์หรือบีบนิ้วบนทัชแพดก็ได้ ปุ่มลัด −"], zHome: ["มุมมองเริ่มต้น", "กลับไปที่จุดกำเนิดและขนาดปกติ ปุ่มลัด 0"],
      playBtn: ["ดูการแปลง", "เล่นภาพเคลื่อนไหวให้เห็นว่ารูปต้นแบบเปลี่ยนเป็นภาพที่ได้อย่างไร ปุ่มลัด Space"] }[el.id] || null;
  }
  const tipEl = document.createElement("div"); tipEl.className = "tip-pop"; tipEl.setAttribute("role", "tooltip"); document.body.appendChild(tipEl);
  const TIP_Q = ".tg-btn, .tmenu button, #tabs button, #dirPad button, .stepper button, .stepper .sv, #angIn, #angRange, #angChips .chip, #dirSeg button, #rotOrigin, #dilOrigin, #refChips .chip, #kChips .chip, #shapeChips .chip, #clearAll, .toggles .tg, .zoom button, #playBtn";
  let tipT, tipOn = null;
  const hideTip = () => { clearTimeout(tipT); tipOn = null; tipEl.classList.remove("on"); };
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest && e.target.closest(TIP_Q);
    if (el === tipOn) return;
    hideTip(); if (!el) return;
    const t = tipFor(el); if (!t) return;
    tipOn = el;
    tipT = setTimeout(() => {
      if (tipOn !== el || !el.isConnected) return;
      tipEl.innerHTML = `<b>${t[0]}</b>${t[1] ? `<span>${t[1]}</span>` : ""}`;
      tipEl.classList.add("on");
      const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, side = el.closest(".tmenu");
      let x = side ? r.right + 10 : r.left + r.width / 2 - w / 2, y = side ? r.top + r.height / 2 - h / 2 : r.bottom + 10;
      if (side && x + w > innerWidth - 8) x = r.left - w - 10;
      if (!side && y + h > innerHeight - 8) y = r.top - h - 10;
      tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px"; tipEl.style.top = Math.max(8, y) + "px";
    }, 450);
  });
  document.addEventListener("pointerdown", hideTip, true);
  addEventListener("scroll", hideTip, true);
  document.addEventListener("pointerout", e => { if (e.pointerType === "mouse" && !e.relatedTarget) hideTip(); });

  let tt;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2200); }

  buildBar();
  new ResizeObserver(resize).observe(box);
  resize();
  window.__tf = { S: () => S, render, view: () => ({ vx, vy, sc, W, H }), X, Y, setTool };
})();
