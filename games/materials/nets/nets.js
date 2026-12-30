/* การคลี่รูปเรขาคณิตสามมิติ
   ทุกหน้าของรูปเป็นแผ่นกระดาษที่ต่อกันด้วยบานพับ (ต้นไม้ของหน้า) แต่ละหน้าหมุนรอบด้านที่ติดกับหน้าแม่
   M_หน้า = M_แม่ · หมุนรอบเส้นบานพับ ด้วยมุม = มุมพับ × ความคืบหน้า จึงคลี่ พับ หยุด และคลี่ต่อได้ทุกจังหวะ */
import * as THREE from "./vendor/three.module.min.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
let tt;
function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2600); }

/* ---------- เวกเตอร์ ---------- */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const avg = ps => mul(ps.reduce(add, [0, 0, 0]), 1 / ps.length);
function newell(ps) { // เวกเตอร์แนวฉากของรูปหลายเหลี่ยม ตามลำดับจุด
  let n = [0, 0, 0];
  for (let i = 0; i < ps.length; i++) { const a = ps[i], b = ps[(i + 1) % ps.length]; n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); }
  return norm(n);
}

/* ---------- สร้างรูปทรง ---------- */
const PHI = (1 + Math.sqrt(5)) / 2;
function ring(n, R, phase = Math.PI / 2 - Math.PI / n) { const o = []; for (let k = 0; k < n; k++) { const a = phase + 2 * Math.PI * k / n; o.push([R * Math.cos(a), R * Math.sin(a)]); } return o; }
const sideToR = (n, s) => s / (2 * Math.sin(Math.PI / n));
function prismLike(bot, top, h, smooth) { // bot top เป็นจุดบนระนาบ xz เรียงทวนเข็ม จำนวนเท่ากัน
  const n = bot.length, V = [];
  bot.forEach(p => V.push([p[0], -h / 2, p[1]])); top.forEach(p => V.push([p[0], h / 2, p[1]]));
  const F = [{ v: bot.map((_, i) => i), role: "bot" }, { v: top.map((_, i) => n + i), role: "top" }];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push({ v: [i, j, n + j, n + i], role: "lat", li: i, sm: smooth ? 1 : 0 }); }
  return { V, F };
}
function pyramid(bot, h, smooth) {
  const n = bot.length, V = bot.map(p => [p[0], -h / 2, p[1]]); V.push([0, h / 2, 0]);
  const F = [{ v: bot.map((_, i) => i), role: "bot" }];
  for (let i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n], role: "lat", li: i, sm: smooth ? 1 : 0 });
  return { V, F };
}
function hull(P) { // ทรงนูนจากจุด ใช้กับทรงหน้าเท่าปกติ
  const F = [], seen = new Set(), eps = 1e-6;
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) for (let k = j + 1; k < P.length; k++) {
    let n = cross(sub(P[j], P[i]), sub(P[k], P[i])); const L = len(n); if (L < 1e-9) continue; n = mul(n, 1 / L);
    let d = dot(n, P[i]), pos = false, neg = false;
    for (const p of P) { const s = dot(n, p) - d; if (s > eps) pos = true; else if (s < -eps) neg = true; if (pos && neg) break; }
    if (pos && neg) continue;
    if (pos) { n = mul(n, -1); d = -d; }
    const idx = P.map((p, q) => q).filter(q => Math.abs(dot(n, P[q]) - d) < 1e-5), key = idx.join(",");
    if (seen.has(key)) continue; seen.add(key);   // หน้าเดียวกันอาจเจอซ้ำจากจุดสามจุดชุดอื่น
    const c = avg(idx.map(q => P[q])), u = norm(sub(P[idx[0]], c)), w = cross(n, u);
    idx.sort((a, b) => { const pa = sub(P[a], c), pb = sub(P[b], c); return Math.atan2(dot(w, pa), dot(u, pa)) - Math.atan2(dot(w, pb), dot(u, pb)); });
    F.push({ v: idx, role: "f" });
  }
  return { V: P.map(p => p.slice()), F };
}
function rotateTo(V, from, to) { // หมุนทั้งรูปให้ทิศ from ไปเป็น to
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...from), new THREE.Vector3(...to)), v = new THREE.Vector3();
  return V.map(p => v.set(...p).applyQuaternion(q).toArray());
}
function bottomUp(S) { // วางหน้าที่ต่ำที่สุดราบกับพื้น
  const nf = S.F.map(f => newell(f.v.map(i => S.V[i])));
  let best = 0; nf.forEach((n, i) => { if (n[1] < nf[best][1] - 1e-6) best = i; });
  S.V = rotateTo(S.V, nf[best], [0, -1, 0]); S.F[best].role = "bot";
  return S;
}

const SOLIDS = {
  tetra: () => bottomUp(hull([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]])),
  octa: () => bottomUp(hull([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])),
  icosa: () => { const P = []; [-1, 1].forEach(a => [-1, 1].forEach(b => { P.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]); })); return bottomUp(hull(P)); },
  dodeca: () => {
    const P = [], g = 1 / PHI;
    [-1, 1].forEach(a => [-1, 1].forEach(b => { [-1, 1].forEach(c => P.push([a, b, c])); P.push([0, a * g, b * PHI], [a * g, b * PHI, 0], [a * PHI, 0, b * g]); }));
    return bottomUp(hull(P));
  }
};

/* ครอบครัวรูปทรง: สร้างรูป ต้นไม้ของรูปคลี่ และคำอธิบาย */
const CIRC = 40;
function make(fam, p) {
  let S;
  switch (fam) {
    case "cuboid": { const w = p.w / 2, l = p.l / 2, b = [[w, l], [-w, l], [-w, -l], [w, -l]]; S = prismLike(b, b, p.h); S.tree = "strip"; break; }
    case "prism": { const b = ring(p.n, sideToR(p.n, p.a)); S = prismLike(b, b, p.h); S.tree = "strip"; break; }
    case "pyramid": S = pyramid(ring(p.n, sideToR(p.n, p.a)), p.h); S.tree = "star"; break;
    case "frustum": S = prismLike(ring(p.n, sideToR(p.n, p.a)), ring(p.n, sideToR(p.n, p.b)), p.h); S.tree = "star"; break;
    case "cyl": { const b = ring(CIRC, p.r); S = prismLike(b, b, p.h, true); S.tree = "strip"; S.curved = true; break; }
    case "cone": S = pyramid(ring(CIRC, p.r), p.h, true); S.tree = "fan"; S.curved = true; break;
    case "cfrus": S = prismLike(ring(CIRC, p.r), ring(CIRC, p.r2), p.h, true); S.tree = "strip"; S.curved = true; break;
    default: S = SOLIDS[fam](); S.tree = "auto";
  }
  S.fam = fam;
  // ให้ทุกหน้าหันออกนอกรูป
  const c = avg(S.V);
  S.F.forEach(f => { const ps = f.v.map(i => S.V[i]); if (dot(newell(ps), sub(avg(ps), c)) < 0) f.v.reverse(); });
  // ย่อขยายให้รัศมีพอดีกับจอ
  const R = Math.max(...S.V.map(v => len(sub(v, c))));
  S.V = S.V.map(v => mul(sub(v, c), 1 / R));
  return S;
}

const PRESETS = [
  ["กล่องและปริซึม", "#e7b64a", [
    ["cube", "ลูกบาศก์", "cuboid", { w: 1, l: 1, h: 1 }], ["cuboid", "ทรงสี่เหลี่ยมมุมฉาก", "cuboid", { w: 1.7, l: 1, h: .8 }],
    ["tprism", "ปริซึมสามเหลี่ยม", "prism", { n: 3, a: 1.2, h: 1.5 }], ["pprism", "ปริซึมห้าเหลี่ยม", "prism", { n: 5, a: .8, h: 1.2 }],
    ["hprism", "ปริซึมหกเหลี่ยม", "prism", { n: 6, a: .7, h: 1.3 }], ["rtprism", "ปริซึมสามเหลี่ยมมุมฉาก", "rprism", {}]]],
  ["พีระมิด", "#e48c99", [
    ["sqpyr", "พีระมิดฐานสี่เหลี่ยม", "pyramid", { n: 4, a: 1.3, h: 1.1 }], ["tpyr", "พีระมิดฐานสามเหลี่ยม", "pyramid", { n: 3, a: 1.4, h: 1.3 }],
    ["ppyr", "พีระมิดฐานห้าเหลี่ยม", "pyramid", { n: 5, a: .9, h: 1.2 }], ["hpyr", "พีระมิดฐานหกเหลี่ยม", "pyramid", { n: 6, a: .75, h: 1.3 }],
    ["frus", "พีระมิดยอดตัด", "frustum", { n: 4, a: 1.4, b: .7, h: .9 }]]],
  ["ทรงหน้าเท่าปกติ", "#8b7ff5", [
    ["tetra", "ทรงสี่หน้า", "tetra", {}], ["octa", "ทรงแปดหน้า", "octa", {}], ["dodeca", "ทรงสิบสองหน้า", "dodeca", {}], ["icosa", "ทรงยี่สิบหน้า", "icosa", {}]]],
  ["ทรงที่มีผิวโค้ง", "#5fbdb4", [
    ["cyl", "ทรงกระบอก", "cyl", { r: .55, h: 1.5 }], ["cone", "กรวย", "cone", { r: .6, h: 1.5 }], ["cfrus", "กรวยยอดตัด", "cfrus", { r: .75, r2: .4, h: 1 }]]]
];
// ปริซึมสามเหลี่ยมมุมฉาก ฐานเป็นสามเหลี่ยมมุมฉาก 3 4 5
function makeRPrism() { const b = [[-.6, -.4], [.6, -.4], [-.6, .5]]; const S = prismLike(b, b, 1.4); S.tree = "strip"; return S; }
const _make = make;
function build(fam, p) { if (fam === "rprism") { const S = makeRPrism(); S.fam = "prism"; const c = avg(S.V); S.F.forEach(f => { const ps = f.v.map(i => S.V[i]); if (dot(newell(ps), sub(avg(ps), c)) < 0) f.v.reverse(); }); const R = Math.max(...S.V.map(v => len(sub(v, c)))); S.V = S.V.map(v => mul(sub(v, c), 1 / R)); return S; } return _make(fam, p); }

/* ---------- กราฟของหน้า ---------- */
function analyse(S) {
  const em = new Map();
  S.F.forEach((f, fi) => f.v.forEach((a, k) => { const b = f.v[(k + 1) % f.v.length], key = a < b ? a + "-" + b : b + "-" + a; if (!em.has(key)) em.set(key, { a: Math.min(a, b), b: Math.max(a, b), f: [] }); em.get(key).f.push(fi); }));
  S.E = [...em.values()];
  S.adj = S.F.map(() => new Map());
  S.E.forEach(e => { if (e.f.length === 2) { S.adj[e.f[0]].set(e.f[1], e); S.adj[e.f[1]].set(e.f[0], e); } });
  S.N = S.F.map(f => newell(f.v.map(i => S.V[i])));
  S.root = S.F.findIndex(f => f.role === "bot"); if (S.root < 0) S.root = 0;
}
function specTree(S) { // ต้นไม้ของรูปคลี่แบบที่พบในหนังสือเรียน
  const lat = S.F.map((f, i) => f.role === "lat" ? i : -1).filter(i => i >= 0).sort((a, b) => S.F[a].li - S.F[b].li);
  const m = Math.floor((lat.length - 1) / 2), pairs = [];
  const top = S.F.findIndex(f => f.role === "top");
  if (S.tree === "strip" || S.tree === "fan") {
    for (let i = 0; i + 1 < lat.length; i++) pairs.push([lat[i], lat[i + 1]]);
    pairs.push([S.root, lat[m]]);
    if (top >= 0) pairs.push([top, lat[m]]);
  } else if (S.tree === "star") {
    lat.forEach(l => pairs.push([S.root, l]));
    if (top >= 0) pairs.push([top, lat[m]]);
  } else return bfsTree(S);
  return pairs;
}
function bfsTree(S) {
  const seen = new Set([S.root]), q = [S.root], pairs = [];
  while (q.length) { const f = q.shift(); [...S.adj[f].keys()].forEach(g => { if (!seen.has(g)) { seen.add(g); q.push(g); pairs.push([f, g]); } }); }
  return pairs;
}
function randomTree(S) { // ต้นไม้แบบสุ่ม ด้วยวิธีของครุสคาล
  const par = S.F.map((_, i) => i), find = x => par[x] === x ? x : (par[x] = find(par[x])), pairs = [];
  const es = S.E.filter(e => e.f.length === 2).map(e => [Math.random(), e.f[0], e.f[1]]).sort((a, b) => a[0] - b[0]);
  for (const [, a, b] of es) { const x = find(a), y = find(b); if (x !== y) { par[x] = y; pairs.push([a, b]); } }
  return pairs;
}
function setTree(S, pairs) { // จากคู่หน้าที่ติดกัน หาแม่ บานพับ มุมพับ และลำดับ
  const g = S.F.map(() => []);
  pairs.forEach(([a, b]) => { g[a].push(b); g[b].push(a); });
  S.parent = S.F.map(() => -1); S.depth = S.F.map(() => 0); S.order = [S.root];
  const seen = new Set([S.root]);
  for (let k = 0; k < S.order.length; k++) { const f = S.order[k]; g[f].forEach(c => { if (!seen.has(c)) { seen.add(c); S.parent[c] = f; S.depth[c] = S.depth[f] + 1; S.order.push(c); } }); }
  S.pairs = pairs;
  S.hinge = S.F.map((_, f) => {
    const p = S.parent[f]; if (p < 0) return null;
    const e = S.adj[f].get(p), A = S.V[e.a], B = S.V[e.b], u = norm(sub(B, A));
    if (S.flatRef) { // อ้างอิงจากรูปคลี่ราบ พับขึ้น 90 องศา
      const c = avg(S.F[f].v.map(i => S.V[i])), r = rotAbout(c, A, u, Math.PI / 2);
      const th = r[1] > 1e-6 ? Math.PI / 2 : -Math.PI / 2;
      return { A, u, a0: th, a1: 0 };
    }
    const nf = S.N[f], np = S.N[p], th = Math.atan2(dot(u, cross(nf, np)), dot(nf, np));
    return { A, u, a0: 0, a1: th };
  });
  // ขั้นของการคลี่ทีละหน้า หน้าที่อยู่ลึกสุดคลี่ก่อน ผิวโค้งทั้งแผ่นคลี่พร้อมกัน
  const units = new Map();
  S.F.forEach((f, i) => { if (i === S.root) return; const key = f.sm ? "s" : "f" + i; const d = S.depth[i]; if (!units.has(key) || units.get(key).d > d) units.set(key, { key, d, i: units.has(key) ? Math.min(units.get(key).i, i) : i }); });
  const list = [...units.values()].sort((a, b) => b.d - a.d || a.i - b.i);
  S.steps = Math.max(1, list.length);
  S.step = S.F.map((f, i) => i === S.root ? 0 : list.findIndex(u => u.key === (f.sm ? "s" : "f" + i)));
}
function rotAbout(p, A, u, th) { const v = sub(p, A), c = Math.cos(th), s = Math.sin(th); return add(A, add(add(mul(v, c), mul(cross(u, v), s)), mul(u, dot(u, v) * (1 - c)))); }

/* ---------- เมทริกซ์ของทุกหน้าที่ความคืบหน้า t ---------- */
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t1 = new THREE.Matrix4(), _t2 = new THREE.Matrix4(), _ax = new THREE.Vector3();
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
function localU(S, f, t, seq) { if (!seq) return smooth(t); return smooth(t * S.steps - S.step[f]); }
function matrices(S, t, seq, out) {
  out = out || S.F.map(() => new THREE.Matrix4());
  S.order.forEach(f => {
    const h = S.hinge[f];
    if (!h) { out[f].identity(); return; }
    const u = localU(S, f, t, seq), th = h.a0 + (h.a1 - h.a0) * u;
    _t1.makeTranslation(h.A[0], h.A[1], h.A[2]); _t2.makeTranslation(-h.A[0], -h.A[1], -h.A[2]);
    _r.makeRotationAxis(_ax.set(h.u[0], h.u[1], h.u[2]), th);
    _m.multiplyMatrices(_t1, _r).multiply(_t2);
    out[f].multiplyMatrices(out[S.parent[f]], _m);
  });
  return out;
}
function placed(S, t, seq) { const M = matrices(S, t, seq), v = new THREE.Vector3(); return S.F.map((f, i) => f.v.map(k => v.set(...S.V[k]).applyMatrix4(M[i]).toArray())); }

/* ---------- ตรวจรูปคลี่ซ้อนกัน ---------- */
function flat2D(S) {
  const P = placed(S, 1, false), R = P[S.root], c = avg(R), n = newell(R), e1 = norm(sub(R[1], R[0])), e2 = cross(n, e1);
  return P.map(ps => ps.map(p => { const d = sub(p, c); return [dot(d, e1), dot(d, e2)]; }));
}
function overlaps(P2) {
  const sep = (A, B) => {
    for (const poly of [A, B]) for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], ax = [q[1] - p[1], p[0] - q[0]];
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      A.forEach(v => { const s = v[0] * ax[0] + v[1] * ax[1]; a0 = Math.min(a0, s); a1 = Math.max(a1, s); });
      B.forEach(v => { const s = v[0] * ax[0] + v[1] * ax[1]; b0 = Math.min(b0, s); b1 = Math.max(b1, s); });
      const eps = 1e-6 * Math.hypot(ax[0], ax[1]);
      if (a1 <= b0 + eps || b1 <= a0 + eps) return true;
    }
    return false;
  };
  for (let i = 0; i < P2.length; i++) for (let j = i + 1; j < P2.length; j++) if (!sep(P2[i], P2[j])) return true;
  return false;
}
function netSig(P2) { // ลายเซ็นของรูปคลี่ ไม่ขึ้นกับการหมุนหรือพลิก
  const c = P2.map(ps => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]), d = [];
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) d.push(Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1]).toFixed(3));
  return d.sort().join(",");
}

/* ---------- ชนิดของหน้า ---------- */
const NUM_TH = ["", "", "", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า", "สิบ", "สิบเอ็ด", "สิบสอง"];
function faceType(S, f) {
  const ps = f.v.map(i => S.V[i]), n = ps.length;
  if (f.sm) return "ผิวโค้ง";
  if (n >= 24) return "วงกลม";
  const L = ps.map((p, i) => len(sub(ps[(i + 1) % n], p))), eq = (a, b) => Math.abs(a - b) < 1e-4 * Math.max(a, b);
  const ang = ps.map((p, i) => { const a = sub(ps[(i + n - 1) % n], p), b = sub(ps[(i + 1) % n], p); return Math.acos(Math.max(-1, Math.min(1, dot(a, b) / len(a) / len(b)))); });
  const allL = L.every(l => eq(l, L[0])), allA = ang.every(a => Math.abs(a - ang[0]) < 1e-4), right = ang.some(a => Math.abs(a - Math.PI / 2) < 1e-4);
  if (n === 3) return allL ? "สามเหลี่ยมด้านเท่า" : right ? "สามเหลี่ยมมุมฉาก" : (eq(L[0], L[1]) || eq(L[1], L[2]) || eq(L[0], L[2])) ? "สามเหลี่ยมหน้าจั่ว" : "สามเหลี่ยม";
  if (n === 4) {
    if (allA && Math.abs(ang[0] - Math.PI / 2) < 1e-4) return allL ? "สี่เหลี่ยมจัตุรัส" : "สี่เหลี่ยมผืนผ้า";
    const par = (i) => { const a = norm(sub(ps[(i + 1) % 4], ps[i])), b = norm(sub(ps[(i + 3) % 4], ps[(i + 2) % 4])); return Math.abs(dot(a, b) - 1) < 1e-4; };
    return par(0) || par(1) ? "สี่เหลี่ยมคางหมู" : "สี่เหลี่ยม";
  }
  return (allL && allA ? NUM_TH[n] + "เหลี่ยมด้านเท่ามุมเท่า" : "รูป" + NUM_TH[n] + "เหลี่ยม");
}

/* ---------- สี ---------- */
const TONES = {
  vivid: ["#ffb547", "#7b6cf6", "#2ec4a9", "#4aa3ff", "#ff7b8c", "#b27cff", "#7ccf5e", "#ff9a52", "#2fb8dc", "#ff84c4", "#8d9aff", "#f3cf3e"],
  pastel: ["#f8d68e", "#a99df0", "#a2dbd6", "#a9b6f3", "#efb7bf", "#c8aef0", "#bfe3a9", "#f7c39c", "#a3cdf3", "#f2c6e0", "#d9cbf7", "#f1e3a0"],
  cool: ["#5b8def", "#38bdb0", "#8a7cf0", "#4cc3e6", "#6fd0a0", "#a493f5", "#3fa7d6", "#7fdbc9", "#6a7ff0", "#9fd3f5", "#b4a6f7", "#58c79a"]
};
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
let oneColor = /^#[0-9a-f]{6}$/i.test(store.get("kp-nets-one") || "") ? store.get("kp-nets-one") : "#7b6cf6";
let tone = TONES[store.get("kp-nets-tone")] ? store.get("kp-nets-tone") : "vivid", PAL = TONES[tone];
const LETTERS = { en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", th: "กขคงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ" };
const tint = (hex, k) => { const c = new THREE.Color(hex); return c.lerp(new THREE.Color("#fffaf0"), k); };
function faceColors(S, mode) {
  if (mode === "one") return S.F.map(() => oneColor);
  const col = [];
  if (mode === "pair") {
    let k = 0; const used = new Array(S.F.length).fill(-1);
    S.F.forEach((f, i) => {
      if (used[i] >= 0) return;
      used[i] = k;
      if (!f.sm) { const j = S.F.findIndex((g, q) => q !== i && used[q] < 0 && !g.sm && dot(S.N[i], S.N[q]) < -1 + 1e-6); if (j >= 0) used[j] = k; }
      k++;
    });
    const smK = used[S.F.findIndex(f => f.sm)];
    S.F.forEach((f, i) => col.push(PAL[(f.sm ? smK : used[i]) % PAL.length]));
    return col;
  }
  let k = 0, smC = null;
  S.F.forEach(f => { if (f.sm) { if (!smC) smC = PAL[k++ % PAL.length]; col.push(smC); } else col.push(PAL[k++ % PAL.length]); });
  return col;
}

/* ---------- ฉากสามมิติ ---------- */
const cv = $("#cv"), view = $("#view");
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); }
catch (e) { $("#nogl").hidden = false; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const MAXANI = Math.min(16, renderer.capabilities.getMaxAnisotropy());
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .05, 100);
camera.position.set(0, 0, 5);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d3f2, 2.6));
const sun = new THREE.DirectionalLight(0xffffff, .85); sun.position.set(2.5, 4, 5); scene.add(sun);
const rim = new THREE.DirectionalLight(0xe8e2ff, .45); rim.position.set(-4, -2, -3); scene.add(rim);
const spin = new THREE.Group(), body = new THREE.Group(); spin.add(body); scene.add(spin);
// มุมมองแบบแป้นหมุน ฐานอยู่ด้านล่างเสมอ หมุนรอบแนวตั้งได้ 360 องศา และก้มเงยได้ในช่วงที่กำหนด
const HOME = { yaw: -.62, pitch: .42 }, PMIN = -1.53, PMAX = 1.53, _e = new THREE.Euler();
let yaw = HOME.yaw, pitch = HOME.pitch, want = null;
function applyView() { _e.set(pitch, yaw, 0, "XYZ"); spin.quaternion.setFromEuler(_e); }
function aim(p, y = yaw, slow = false) { const d = Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)); want = { yaw: yaw + d, pitch: p, slow }; }
const END_PITCH = 1.0;
let camOn = store.get("kp-nets-cam") !== "0", camFollow = true;
// มุมสวยของรูปคลี่ หมุนให้แนวยาวของรูปคลี่ขนานกับจอ แล้วเอียงเล็กน้อยให้เห็นมิติ
function niceYaw() {
  if (!S) return yaw;
  const P = placed(S, 1, false).flat();
  const mx = P.reduce((a, p) => a + p[0], 0) / P.length, mz = P.reduce((a, p) => a + p[2], 0) / P.length;
  let cxx = 0, czz = 0, cxz = 0; P.forEach(p => { const x = p[0] - mx, z = p[2] - mz; cxx += x * x; czz += z * z; cxz += x * z; });
  const phi = .5 * Math.atan2(2 * cxz, cxx - czz);
  const cands = [phi, phi + Math.PI].map(v => v - .22);
  return cands.reduce((b, v) => Math.abs(Math.atan2(Math.sin(v - yaw), Math.cos(v - yaw))) < Math.abs(Math.atan2(Math.sin(b - yaw), Math.cos(b - yaw))) ? v : b);
}
applyView();

// ลายกระดาษ ใช้ซ้ำทุกหน้า
const noise = document.createElement("canvas"); noise.width = noise.height = 128;
{ const g = noise.getContext("2d"), d = g.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = 200 + Math.random() * 55; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }

let S = null, meshes = [], Ms = [], colorMode = "multi", lbl = ["en", "th", "off"].includes(store.get("kp-nets-lbl")) ? store.get("kp-nets-lbl") : "en", seq = true, speed = 1;
const st = { t: 0, dir: 1, run: false, paused: false };
function faceUV(S, f) { // พิกัดบนผืนผ้าของหน้า
  const ps = f.v.map(i => S.V[i]), c = avg(ps), n = newell(ps);
  // ให้ตัวอักษรตั้งตรง ด้านบนของป้ายชี้ขึ้นข้างบน หน้าแนวนอนชี้ไปด้านหลัง
  const up = Math.abs(n[1]) < .9 ? [0, 1, 0] : n[1] < 0 ? [0, 0, 1] : [0, 0, -1], e2 = norm(sub(up, mul(n, dot(up, n)))), e1 = cross(e2, n);
  const q = ps.map(p => { const d = sub(p, c); return [dot(d, e1), dot(d, e2)]; });
  const x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1]));
  const s = Math.max(x1 - x0, y1 - y0) * 1.08, ox = (x0 + x1) / 2, oy = (y0 + y1) / 2;
  const uv = q.map(p => [(p[0] - ox) / s + .5, (p[1] - oy) / s + .5]); uv.s = s; uv.flipV = n[1] < -.9; return uv;
}
function faceTexture(S, fi, color, label) {
  // ความละเอียดสูง ให้ตัวอักษรคมชัด รูปที่มีหน้าน้อยใช้ภาพใหญ่ขึ้น
  const f = S.F[fi], uv = faceUV(S, f), flatN = S.F.filter(q => !q.sm).length, Z = flatN <= 8 ? 1024 : 512, k = Z / 256;
  const P = uv.map(([x, y]) => [x * Z, (1 - y) * Z]);
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;
  const inR = Math.min(...P.map((p, q) => { const n = P[(q + 1) % P.length], ex = n[0] - p[0], ey = n[1] - p[1]; return Math.abs(ex * (cy - p[1]) - ey * (cx - p[0])) / (Math.hypot(ex, ey) || 1); }));
  const r = Math.max(14 * k, Math.min(.19 / uv.s * Z, inR * .62));   // ป้ายขนาดเท่ากันทุกหน้า แต่ไม่ล้นหน้าเล็ก
  const draw = (col, mirror) => {
    const c = document.createElement("canvas"); c.width = c.height = Z;
    const g = c.getContext("2d"), base = new THREE.Color(col);
    const gr = g.createLinearGradient(0, 0, Z, Z);
    gr.addColorStop(0, "#" + base.clone().lerp(new THREE.Color("#ffffff"), .16).getHexString());
    gr.addColorStop(1, "#" + base.clone().multiplyScalar(.96).getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, Z, Z);
    g.beginPath(); P.forEach(([x, y], q) => (q ? g.lineTo : g.moveTo).call(g, x, y)); g.closePath();
    g.lineWidth = 3.2 * k * Math.min(2.2, Math.max(.8, .55 / uv.s)); g.strokeStyle = "rgba(61,55,99,.55)"; g.lineJoin = "round"; g.stroke();
    if (label) {
      g.save(); g.shadowColor = "rgba(61,55,99,.2)"; g.shadowBlur = r * .3; g.shadowOffsetY = r * .07;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.restore();
      g.save(); g.translate(cx, cy); if (mirror) { if (uv.flipV) g.scale(1, -1); else g.scale(-1, 1); }   // ด้านในมองจากอีกฝั่ง กลับตัวอักษรให้อ่านได้
      g.font = `600 ${Math.round(r * 1.05)}px px, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#2f2a55"; g.fillText(label, 0, r * .06); g.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANI;
    return t;
  };
  return { t: draw(color, false), tb: draw("#" + new THREE.Color(color).lerp(new THREE.Color("#ffffff"), .3).getHexString(), true), uv };
}
function clearScene() {
  meshes.forEach(m => { m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = [].concat(o.material); ms.forEach(x => { if (x.map) x.map.dispose(); x.dispose(); }); } }); body.remove(m); });
  meshes = [];
}
/* ป้ายตัวอักษร แผ่นป้ายวางแนบบนหน้า และหมุนในระนาบของหน้าให้ตัวอักษรตั้งตรงตามจอเสมอ ไม่ว่าหน้าจะพับหรือหมุนไปทางใด */
let labels = [], labCache = new Map();
const _inv = new THREE.Matrix4(), _up = new THREE.Vector3(), _rz = new THREE.Matrix4();
function labelTex(ch) {
  if (labCache.has(ch)) return labCache.get(ch);
  // ภาพใหญ่ 512 ให้คม และจัดกึ่งกลางตามขอบเขตจริงของตัวอักษร ทั้งไทยและอังกฤษ
  const Z = 512, c = document.createElement("canvas"); c.width = c.height = Z;
  const g = c.getContext("2d"), r = Z * .42, cx = Z / 2, cy = Z / 2;
  g.shadowColor = "rgba(41,38,77,.26)"; g.shadowBlur = Z * .045; g.shadowOffsetY = Z * .012;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
  g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
  let fs = Math.round(r * 1.12);
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  const box = () => { g.font = `600 ${fs}px px, sans-serif`; return g.measureText(ch); };
  let m = box();
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, lim = r * 1.18;
  if (Math.max(w, h) > lim) { fs = Math.floor(fs * lim / Math.max(w, h)); m = box(); }
  const x = cx + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillStyle = "#29264d"; g.fillText(ch, x, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXANI;
  labCache.set(ch, t); return t;
}
function makeLabel(grp, i, ch) {
  const f = S.F[i], ps = f.v.map(k => S.V[k]), c = avg(ps), n = S.N[i];
  const up = Math.abs(n[1]) < .9 ? [0, 1, 0] : n[1] < 0 ? [0, 0, 1] : [0, 0, -1], e2 = norm(sub(up, mul(n, dot(up, n)))), e1 = cross(e2, n);
  const q = ps.map(p => { const d = sub(p, c); return [dot(d, e1), dot(d, e2)]; });
  const inR = Math.min(...q.map((p, k) => { const o = q[(k + 1) % q.length], ex = o[0] - p[0], ey = o[1] - p[1]; return Math.abs(ex * -p[1] - ey * -p[0]) / (Math.hypot(ex, ey) || 1); }));
  const R = Math.max(.05, Math.min(.17, inR * .66)), eps = .004;
  const geo = new THREE.PlaneGeometry(2 * R, 2 * R), tex = labelTex(ch);
  const mat = () => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const V3 = a => new THREE.Vector3(...a);
  const fb = new THREE.Matrix4().makeBasis(V3(e1), V3(e2), V3(n)).setPosition(V3(add(c, mul(n, eps))));
  const bb = new THREE.Matrix4().makeBasis(V3(mul(e1, -1)), V3(e2), V3(mul(n, -1))).setPosition(V3(add(c, mul(n, -eps))));
  const mf = new THREE.Mesh(geo, mat()), mb = new THREE.Mesh(geo, mat());
  mf.matrixAutoUpdate = mb.matrixAutoUpdate = false; mf.renderOrder = mb.renderOrder = 2;
  mf.matrix.copy(fb); mb.matrix.copy(bb);
  grp.add(mf, mb);
  labels.push({ grp, mf, mb, fb, bb, n: V3(n), e2: V3(e2), th: 0 });
}
function updLabels() {
  if (!labels.length) return;
  scene.updateMatrixWorld();
  const cr = new THREE.Vector3();
  labels.forEach(L => {
    _inv.copy(L.grp.matrixWorld).invert();
    _up.set(0, 1, 0).transformDirection(_inv);            // ทิศขึ้นของจอ ในพิกัดของหน้า
    _up.addScaledVector(L.n, -_up.dot(L.n));
    if (_up.lengthSq() < .02) return;                      // หน้าตั้งฉากกับจอพอดี คงมุมเดิมไว้
    _up.normalize();
    const th = Math.atan2(cr.crossVectors(L.e2, _up).dot(L.n), L.e2.dot(_up));
    if (Math.abs(th - L.th) < 1e-4) return;
    L.th = th;
    L.mf.matrix.multiplyMatrices(L.fb, _rz.makeRotationZ(th)); L.mf.matrixWorldNeedsUpdate = true;
    L.mb.matrix.multiplyMatrices(L.bb, _rz.makeRotationZ(-th)); L.mb.matrixWorldNeedsUpdate = true;
  });
}
function buildScene() {
  clearScene();
  labels = []; labCache = new Map();
  if (!S) return;
  const cols = faceColors(S, colorMode);
  // ค่าแนวฉากแบบนุ่มของผิวโค้ง
  const vn = new Map();
  S.F.forEach((f, i) => { if (f.sm) f.v.forEach(k => { vn.set(k, add(vn.get(k) || [0, 0, 0], S.N[i])); }); });
  let numK = 0;
  S.F.forEach((f, i) => {
    const grp = new THREE.Group(); grp.matrixAutoUpdate = false;
    const ps = f.v.map(k => S.V[k]), pos = [], nor = [], uvs = [];
    const tex = !f.sm ? faceTexture(S, i, cols[i], "") : null;
    if (!f.sm && lbl !== "off") makeLabel(grp, i, LETTERS[lbl][numK++ % LETTERS[lbl].length]);
    for (let k = 1; k + 1 < ps.length; k++) [0, k, k + 1].forEach(q => {
      pos.push(...ps[q]);
      nor.push(...(f.sm ? norm(vn.get(f.v[q])) : S.N[i]));
      if (tex) uvs.push(...tex.uv[q]);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    if (tex) geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    const front = new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : cols[i], map: tex ? tex.t : null, roughness: 1, metalness: 0, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const back = new THREE.MeshStandardMaterial({ color: tex ? 0xffffff : tint(cols[i], .3), map: tex ? tex.tb : null, roughness: 1, metalness: 0, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    grp.add(new THREE.Mesh(geo, front), new THREE.Mesh(geo, back));
    // เส้นตัด (ทึบ) และเส้นพับ (ประ)
    const solid = [], dash = [];
    f.v.forEach((a, k) => {
      const b = f.v[(k + 1) % f.v.length], key = (x, y) => x < y ? x + "-" + y : y + "-" + x;
      const other = [...S.adj[i].entries()].find(([, e]) => key(e.a, e.b) === key(a, b));
      const nb = other ? other[0] : -1, isHinge = nb >= 0 && (S.parent[i] === nb || S.parent[nb] === i);
      if (nb >= 0 && f.sm && S.F[nb].sm && isHinge) return;      // เส้นบนผิวโค้งไม่ต้องวาด
      if (isHinge) { if (S.parent[i] === nb) dash.push(...S.V[a], ...S.V[b]); return; }
      solid.push(...S.V[a], ...S.V[b]);
    });
    if (solid.length) { const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(solid, 3)); grp.add(new THREE.LineSegments(g2, new THREE.LineBasicMaterial({ color: 0x3d3763, transparent: true, opacity: .85 }))); }
    if (dash.length) { const g3 = new THREE.BufferGeometry(); g3.setAttribute("position", new THREE.Float32BufferAttribute(dash, 3)); const l = new THREE.LineSegments(g3, new THREE.LineDashedMaterial({ color: 0x5b5490, dashSize: .04, gapSize: .04, transparent: true, opacity: .55 })); l.computeLineDistances(); grp.add(l); }
    body.add(grp); meshes.push(grp);
  });
  Ms = S.F.map(() => new THREE.Matrix4());
  pose();
}
const _v = new THREE.Vector3(), box = new THREE.Box3(), sph = new THREE.Sphere();
let ctr = new THREE.Vector3(), rad = 1, camD = 5, zoom = 1, firstFrame = true;
function pose() {
  if (!S) return;
  matrices(S, st.t, seq, Ms);
  meshes.forEach((g, i) => { g.matrix.copy(Ms[i]); g.matrixWorldNeedsUpdate = true; });
  box.makeEmpty();
  S.F.forEach((f, i) => f.v.forEach(k => box.expandByPoint(_v.set(...S.V[k]).applyMatrix4(Ms[i]))));
  box.getBoundingSphere(sph);
  if (firstFrame) { ctr.copy(sph.center); rad = sph.radius; firstFrame = false; }
}

/* ---------- วนเฟรม ---------- */
let last = performance.now(), vel = new THREE.Vector2(), auto = false, dragging = false;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (st.run && S) {
    const dur = (seq ? Math.max(2.2, S.steps * (S.curved ? 1.6 : .85)) : 2.6) / speed;
    st.t = Math.max(0, Math.min(1, st.t + st.dir * dt / dur));
    if (camOn && camFollow && !dragging && !auto) {   // กล้องเคลื่อนตามการคลี่ ช้าและนุ่ม ไม่ให้เวียนหัว
      const e = smooth(st.t), tp = HOME.pitch + (END_PITCH - HOME.pitch) * e, a = 1 - Math.pow(.12, dt);
      pitch += (tp - pitch) * a; yaw += st.dir * dt * .45 / dur; want = null; applyView();
    }
    if (st.t <= 0 || st.t >= 1) { st.run = false; st.paused = false; onEnd(); }
    pose(); syncCtrl();
  }
  if (!dragging && (Math.abs(vel.x) > 1e-4 || Math.abs(vel.y) > 1e-4)) { turn(vel.x, vel.y); vel.multiplyScalar(Math.pow(.003, dt)); }
  if (auto && !dragging) turnWorldY(dt * .55);
  if (want) { const a = 1 - Math.pow(want.slow ? .09 : .004, dt); yaw += (want.yaw - yaw) * a; pitch += (want.pitch - pitch) * a; if (Math.abs(want.yaw - yaw) + Math.abs(want.pitch - pitch) < .002) { yaw = want.yaw; pitch = want.pitch; want = null; } applyView(); }
  // ให้รูปอยู่กลางจอเสมอ และถอยกล้องตามขนาดของรูปคลี่
  const k = 1 - Math.pow(.002, dt);
  ctr.lerp(sph.center, k); rad += (sph.radius - rad) * k;
  body.position.copy(ctr).multiplyScalar(-1);
  const aspect = Math.max(.4, view.clientWidth / Math.max(1, view.clientHeight)), fov = THREE.MathUtils.degToRad(camera.fov / 2);
  const fit = rad / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * aspect))) * 1.08;
  camD += (fit / zoom - camD) * k;
  camera.position.set(0, 0, camD); camera.near = Math.max(.02, camD - rad * 3); camera.far = camD + rad * 4; camera.updateProjectionMatrix();
  sun.position.set(2.5, 4, 5).normalize().multiplyScalar(camD * 2);
  drawAxes(); updLabels();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
const _q = new THREE.Quaternion(), _a = new THREE.Vector3();
// ตัวบอกแกน X Y Z หมุนตามรูป
const AX = [["X", [1, 0, 0], "#ef5f5f"], ["Y", [0, 1, 0], "#33b27a"], ["Z", [0, 0, 1], "#4b7cf0"]], axesEl = $("#axes"), _av = new THREE.Vector3();
let axKey = "";
function drawAxes() {
  const q = spin.quaternion, key = [q.x, q.y, q.z, q.w].map(v => v.toFixed(4)).join();
  if (key === axKey) return; axKey = key;
  const pts = AX.map(([n, v, col]) => { _av.set(...v).applyQuaternion(q); return { n, col, x: _av.x * 27, y: -_av.y * 27, z: _av.z }; }).sort((a, b) => a.z - b.z);
  axesEl.innerHTML = '<circle r="3.5" fill="#29264d"/>' + pts.map(p => { const o = p.z < -.05 ? .45 : 1;
    return `<g opacity="${o}"><line x1="0" y1="0" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${p.col}"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="9.5" fill="${p.col}"/><text x="${p.x.toFixed(1)}" y="${(p.y + .5).toFixed(1)}">${p.n}</text></g>`; }).join("");
}
function turn(dx, dy) { yaw += dx; pitch = Math.max(PMIN, Math.min(PMAX, pitch + dy)); want = null; applyView(); }
function turnWorldY(a) { yaw += a; if (want) want.yaw += a; applyView(); }
function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view); resize();
requestAnimationFrame(frame);
if (matchMedia("(pointer:coarse)").matches) $("#hint").textContent = "ลากเพื่อหมุนดูรอบทิศ  บีบสองนิ้วเพื่อซูม";

/* ---------- ลากหมุน ซูม ---------- */
const ptrs = new Map(); let pinch = null, lastP = null, lastT = 0;
cv.addEventListener("pointerdown", e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  $("#hint").classList.add("off");
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom }; dragging = false; return; }
  dragging = true; camFollow = false; vel.set(0, 0); lastP = [e.clientX, e.clientY]; lastT = performance.now(); want = null;
});
cv.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; zoom = Math.max(.4, Math.min(4, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); return; }
  if (!dragging || !lastP) return;
  const dx = e.clientX - lastP[0], dy = e.clientY - lastP[1], s = 2.6 / Math.max(260, Math.min(view.clientWidth, view.clientHeight));
  turn(dx * s, dy * s);
  const now = performance.now(), k = Math.max(1, now - lastT) / 16;
  vel.set(dx * s / k, dy * s / k); lastP = [e.clientX, e.clientY]; lastT = now;
});
function endPtr(e) { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { dragging = false; if (performance.now() - lastT > 80) vel.set(0, 0); } }
cv.addEventListener("pointerup", endPtr); cv.addEventListener("pointercancel", endPtr);
cv.addEventListener("wheel", e => {
  e.preventDefault(); $("#hint").classList.add("off");
  const mouseWheel = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY));
  if (e.ctrlKey || mouseWheel) zoom = Math.max(.4, Math.min(4, zoom * Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0018) * (e.deltaMode ? 30 : 1))));
  else turn(-e.deltaX * .006, -e.deltaY * .006);
}, { passive: false });
let gz = 1;
cv.addEventListener("gesturestart", e => { e.preventDefault(); gz = zoom; });
cv.addEventListener("gesturechange", e => { e.preventDefault(); zoom = Math.max(.4, Math.min(4, gz * e.scale)); });

/* ---------- ปุ่มควบคุม ---------- */
const ICO = { play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/>', pause: '<rect x="6" y="5" width="4.2" height="14" rx="1.4"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.4"/>',
  again: '<path d="M12 4a8 8 0 1 0 7.4 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M20.5 3.5v6h-6Z"/>' };
const designMode = () => S && S.flatRef;
function word(unfold) { return unfold ? "คลี่" : "พับ"; }
function syncCtrl() {
  const p = $("#play"), t = st.t;
  let txt, ico;
  if (st.run) { txt = "หยุด"; ico = "pause"; }
  else if (st.paused && t > 0 && t < 1) { txt = word(st.dir > 0) + "ต่อ"; ico = "play"; }
  else if (designMode()) { txt = t >= 1 ? "ลองพับ" : t <= 0 ? "คลี่ออก" : "คลี่ต่อ"; ico = t >= 1 || t <= 0 ? "play" : "play"; }
  else if (t >= 1) { txt = "คลี่ใหม่"; ico = "again"; }
  else { txt = "คลี่"; ico = "play"; }
  p.classList.toggle("run", st.run);
  $("#playTxt").textContent = txt; $("#playIco").innerHTML = ICO[ico];
  const fb = $("#foldBtn"); fb.disabled = t <= 0 && !st.run; $("span", fb).textContent = designMode() ? "คลี่ออก" : "พับกลับ";
  fb.hidden = !!designMode();
  const pr = $("#prog"); if (document.activeElement !== pr || st.run) pr.value = Math.round(t * 1000); pr.style.setProperty("--p", (pr.value / 10) + "%");
  $("#progTxt").textContent = `คลี่แล้ว ${Math.round(t * 100)}%`;
}
function go(dir) { st.dir = dir; st.run = true; st.paused = false; camFollow = true; syncCtrl(); }
$("#play").onclick = () => {
  if (st.run) { st.run = false; st.paused = true; syncCtrl(); return; }
  if (st.paused && st.t > 0 && st.t < 1) { go(st.dir); return; }
  if (designMode()) { go(st.t >= 1 ? -1 : 1); return; }
  if (st.t >= 1) { st.t = 0; pose(); }
  go(1);
};
$("#foldBtn").onclick = () => { if (designMode()) go(1); else go(-1); };
$("#prog").addEventListener("input", e => { st.t = +e.target.value / 1000; st.run = false; st.paused = st.t > 0 && st.t < 1; pose(); syncCtrl(); });
$$("#speed button").forEach(b => b.onclick = () => { speed = +b.dataset.s; $$("#speed button").forEach(x => x.setAttribute("aria-pressed", x === b)); });
$("#seqTg").onclick = () => { seq = !seq; $("#seqTg").setAttribute("aria-pressed", seq); pose(); };
$$("#colSeg button").forEach(b => b.onclick = () => { colorMode = b.dataset.c; $$("#colSeg button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#oneRow").hidden = colorMode !== "one"; buildScene(); renderInfo(); });
// สีเดียว เลือกจากเทมเพลตสี หรือเลือกสีเองได้
const ONE = ["#7b6cf6", "#4aa3ff", "#2fb8dc", "#2ec4a9", "#7ccf5e", "#f3cf3e", "#ffb547", "#ff9a52", "#ff7b8c", "#ff84c4", "#b27cff", "#8b93a8"];
$("#oneSw").innerHTML = ONE.map(c => `<button style="--c:${c}" data-c="${c}" aria-label="สี ${c}" title="${c}"></button>`).join("");
function setOne(c) {
  oneColor = c; store.set("kp-nets-one", c);
  $$("#oneSw button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c));
  const pk = $("#onePick"); pk.value = c; pk.classList.toggle("on", !ONE.includes(c));
  if (colorMode === "one") { buildScene(); renderInfo(); }
}
$$("#oneSw button").forEach(b => b.onclick = () => setOne(b.dataset.c));
$("#onePick").addEventListener("input", e => setOne(e.target.value));
setOne(oneColor);
function setLbl(v) { lbl = v; store.set("kp-nets-lbl", v); $$("#lblSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.l === v)); buildScene(); }
$$("#lblSeg button").forEach(b => b.onclick = () => setLbl(b.dataset.l));
$$("#lblSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.l === lbl));
function setTone(v) { tone = v; PAL = TONES[v]; store.set("kp-nets-tone", v); $$("#toneSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.t === v)); buildScene(); renderInfo(); if (S && S.flatRef) designSync(false); }
$$("#toneSeg button").forEach(b => b.onclick = () => setTone(b.dataset.t));
let bg = ["grid", "dot", "none"].includes(store.get("kp-nets-bg")) ? store.get("kp-nets-bg") : "grid";
function setBg(v) { bg = v; store.set("kp-nets-bg", v); ["grid", "dot", "none"].forEach(k => view.classList.toggle("bg-" + k, k === v)); $$("#bgSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.b === v)); }
$$("#bgSeg button").forEach(b => b.onclick = () => setBg(b.dataset.b));
setBg(bg);
$$("#toneSeg button").forEach(x => x.setAttribute("aria-pressed", x.dataset.t === tone));
$("#vAuto").onclick = () => { auto = !auto; $("#vAuto").setAttribute("aria-pressed", auto); };
$("#vHome").onclick = () => { aim(HOME.pitch, HOME.yaw); zoom = 1; vel.set(0, 0); };
$("#vFlat").onclick = () => { // มองจากด้านบน
  vel.set(0, 0); auto = false; $("#vAuto").setAttribute("aria-pressed", false);
  aim(PMAX);   // มองลงจากด้านบน เห็นรูปคลี่เต็มแผ่น
  if (st.t < .99 && !st.run && !designMode()) toast("คลี่ให้สุดก่อน จะเห็นรูปคลี่เต็มแผ่น");
};
function setCam(v) { camOn = v; store.set("kp-nets-cam", v ? "1" : "0"); $("#vCam").setAttribute("aria-pressed", v); toast(v ? "กล้องเคลื่อนตามการคลี่" : "ปิดกล้องเคลื่อนตาม"); }
$("#vCam").setAttribute("aria-pressed", camOn);
$("#vCam").onclick = () => setCam(!camOn);
$("#vIn").onclick = () => { zoom = Math.min(4, zoom * 1.25); };
$("#vOut").onclick = () => { zoom = Math.max(.4, zoom / 1.25); };
$("#keysTop").onclick = () => window.KPKeys && KPKeys.open();

/* ---------- เลือกรูป ---------- */
let curKey = "", seenNets = new Set();
function setShape(shape, name, key) {
  S = shape; analyse(S);
  if (!S.flatRef) {
    let pairs = specTree(S); setTree(S, pairs);
    if (!S.curved && overlaps(flat2D(S))) { // รูปคลี่แบบมาตรฐานซ้อนกัน ลองแบบอื่น
      for (let k = 0; k < 800; k++) { pairs = k < 40 ? bfsTreeShuffled(S) : randomTree(S); setTree(S, pairs); if (!overlaps(flat2D(S))) break; }
    }
    seenNets = new Set(S.curved ? [] : [netSig(flat2D(S))]);
  }
  S.name = name; curKey = key;
  st.t = S.flatRef ? 1 : 0; st.run = false; st.paused = false; firstFrame = true;
  buildScene(); renderInfo(); syncCtrl();
  $("#nameChip").textContent = name;
  $$(".pcard").forEach(c => c.setAttribute("aria-pressed", c.dataset.k === key));
}
function bfsTreeShuffled(S) {
  const seen = new Set([S.root]), q = [S.root], pairs = [];
  while (q.length) { const f = q.shift(); [...S.adj[f].keys()].sort(() => Math.random() - .5).forEach(g => { if (!seen.has(g)) { seen.add(g); q.push(g); pairs.push([f, g]); } }); }
  return pairs;
}
$("#otherNet").onclick = () => {
  if (!S || S.curved || S.flatRef) return;
  const before = netSig(flat2D(S));
  for (let k = 0; k < 1500; k++) {
    const pairs = randomTree(S); setTree(S, pairs);
    const P = flat2D(S); if (overlaps(P)) continue;
    const sg = netSig(P); if (sg === before) continue;
    if (seenNets.has(sg) && k < 900) continue;
    seenNets.add(sg); break;
  }
  st.run = false; st.paused = false;
  buildScene(); renderInfo();
  st.t = 0; pose(); go(1);
};

/* ---------- ข้อมูล ---------- */
const FACT = {
  cuboid: "รูปคลี่ของทรงสี่เหลี่ยมมุมฉากมีหน้า 6 หน้า หน้าที่อยู่ตรงข้ามกันเท่ากันทุกประการ",
  cube: "ลูกบาศก์มีรูปคลี่ที่แตกต่างกันทั้งหมด 11 แบบ กดรูปคลี่แบบอื่นเพื่อดูทีละแบบ",
  prism: "รูปคลี่ของปริซึมมีฐาน 2 หน้าที่เท่ากันทุกประการ ส่วนหน้าข้างเป็นรูปสี่เหลี่ยมมุมฉากเรียงต่อกัน",
  pyramid: "รูปคลี่ของพีระมิดมีฐาน 1 หน้า ส่วนหน้าข้างเป็นรูปสามเหลี่ยมที่มียอดมาพบกันที่จุดเดียว",
  frustum: "พีระมิดยอดตัดมีฐานบนกับฐานล่างขนานกัน หน้าข้างเป็นรูปสี่เหลี่ยมคางหมู",
  tetra: "ทรงสี่หน้าปกติมีหน้าเป็นรูปสามเหลี่ยมด้านเท่าที่เท่ากันทุกประการ 4 หน้า",
  octa: "ทรงแปดหน้าปกติมีหน้าเป็นรูปสามเหลี่ยมด้านเท่า 8 หน้า แต่ละจุดยอดมีหน้ามาพบกัน 4 หน้า",
  dodeca: "ทรงสิบสองหน้าปกติมีหน้าเป็นรูปห้าเหลี่ยมด้านเท่ามุมเท่า 12 หน้า",
  icosa: "ทรงยี่สิบหน้าปกติมีหน้าเป็นรูปสามเหลี่ยมด้านเท่า 20 หน้า แต่ละจุดยอดมีหน้ามาพบกัน 5 หน้า",
  cyl: "ผิวข้างของทรงกระบอกคลี่ได้รูปสี่เหลี่ยมมุมฉาก ยาวเท่ากับเส้นรอบวงของฐาน 2πr และกว้างเท่ากับความสูง",
  cone: "ผิวข้างของกรวยคลี่ได้รูปเซกเตอร์ของวงกลม รัศมีเท่ากับสูงเอียง และความยาวส่วนโค้งเท่ากับเส้นรอบวงของฐาน",
  cfrus: "ผิวข้างของกรวยยอดตัดคลี่ได้ส่วนหนึ่งของวงแหวน ฐานบนกับฐานล่างเป็นวงกลมขนาดไม่เท่ากัน",
  design: "รูปคลี่ของลูกบาศก์ต้องมีสี่เหลี่ยมจัตุรัส 6 รูป ต่อกันด้วยด้าน และพับแล้วไม่มีหน้าซ้อนกัน มีทั้งหมด 11 แบบ"
};
function renderInfo() {
  if (!S) return;
  $("#iName").textContent = S.name;
  const cols = faceColors(S, colorMode), types = new Map();
  S.F.forEach((f, i) => { const t = faceType(S, f); if (!types.has(t)) types.set(t, { n: 0, c: cols[i] }); types.get(t).n += f.sm ? 0 : 1; if (f.sm) types.get(t).n = 1; });
  const used = new Set(); S.F.forEach(f => f.v.forEach(v => used.add(v)));
  const flatF = S.F.filter(f => !f.sm).length;
  if (S.curved) {
    $("#iStats").innerHTML = `<div class="stat" style="--c:#fdf3d8"><b>${flatF}</b><span>หน้าตัดเรียบ</span></div><div class="stat" style="--c:#e2f4f1"><b>1</b><span>ผิวโค้ง</span></div><div class="stat" style="--c:#eceafd"><b>${S.fam === "cone" ? 1 : 0}</b><span>จุดยอด</span></div>`;
    $("#iEuler").innerHTML = "";
  } else if (S.flatRef) {
    $("#iStats").innerHTML = `<div class="stat" style="--c:#fdf3d8;grid-column:span 3"><b>${S.F.length} / 6</b><span>สี่เหลี่ยมจัตุรัสที่วาง</span></div>`;
    $("#iEuler").innerHTML = "";
  } else {
    const F = S.F.length, E = S.E.length, V = used.size;
    $("#iStats").innerHTML = `<div class="stat" style="--c:#fdf3d8"><b>${F}</b><span>หน้า</span></div><div class="stat" style="--c:#e2f4f1"><b>${E}</b><span>ขอบ</span></div><div class="stat" style="--c:#eceafd"><b>${V}</b><span>จุดยอด</span></div>`;
    $("#iEuler").innerHTML = S.flatRef ? "" : `สูตรของออยเลอร์<i>จุดยอด − ขอบ + หน้า = 2</i><b>${V} − ${E} + ${F} = ${V - E + F}</b>`;
  }
  $("#iFaces").innerHTML = [...types.entries()].map(([t, o]) => `<div class="fr"><i style="--c:${o.c}"></i>${t}<b>${o.n}</b></div>`).join("");
  const famKey = S.flatRef ? "design" : curKey === "cube" ? "cube" : S.fam;
  $("#iFact").textContent = FACT[famKey] || FACT[S.fam] || "";
  const can = !S.curved && !S.flatRef;
  $("#otherNet").disabled = !can;
  $("#netCount").textContent = S.flatRef ? "" : S.curved ? "รูปที่มีผิวโค้งใช้รูปคลี่แบบมาตรฐาน" : `รูปคลี่ที่ดูแล้ว ${seenNets.size} แบบ` + (curKey === "cube" ? " จากทั้งหมด 11 แบบ" : "");
}
function onEnd() {
  if (S && S.flatRef && st.t <= 0) checkDesign();
  // จบแล้ว กล้องค่อย ๆ เข้าสู่มุมสวย คลี่สุดก้มมองรูปคลี่ทั้งแผ่น พับสุดกลับมุมสามในสี่ของรูปทรง
  if (S && camOn && !dragging && !auto) {
    if (st.t >= 1) aim(END_PITCH, niceYaw(), true);
    else if (st.t <= 0) aim(HOME.pitch, HOME.yaw, true);
  }
  syncCtrl();
}

/* ---------- รายการรูปสำเร็จ ---------- */
const ICON = {
  cuboid: '<path d="M6 13 18 8l12 5v12l-12 5-12-5Z" fill="#f8d68e"/><path d="M6 13l12 5 12-5M18 18v12" fill="none"/>',
  prism: '<path d="M7 26 18 30l11-4V12L18 8 7 12Z" fill="#f8d68e"/><path d="M7 12l11 4 11-4M18 16v14" fill="none"/>',
  tprism: '<path d="M6 25 15 30l15-4V11L21 6 6 10Z" fill="#f7c39c"/><path d="M6 10l9 5 15-4M15 15v15" fill="none"/>',
  pyr: '<path d="M18 5 5 24l11 6 15-6Z" fill="#efb7bf"/><path d="M18 5l-2 25" fill="none"/>',
  frus: '<path d="M11 8h14l6 18-13 5-13-5Z" fill="#efb7bf"/><path d="M11 8l7 4 7-4M18 12v19" fill="none"/>',
  poly: '<path d="M18 4 30 11v14l-12 7-12-7V11Z" fill="#c8aef0"/><path d="M6 11l12 7 12-7M18 18v14M18 4v14" fill="none"/>',
  cyl: '<ellipse cx="18" cy="9" rx="11" ry="4" fill="#a2dbd6"/><path d="M7 9v18c0 2.2 4.9 4 11 4s11-1.8 11-4V9" fill="#a2dbd6"/><ellipse cx="18" cy="9" rx="11" ry="4" fill="#cdeeea"/>',
  cone: '<path d="M18 4 7 27c0 2.2 4.9 4 11 4s11-1.8 11-4Z" fill="#a2dbd6"/><path d="M7 27c0-2.2 4.9-4 11-4s11 1.8 11 4" fill="none"/>',
  cfrus: '<ellipse cx="18" cy="9" rx="6" ry="2.4" fill="#cdeeea"/><path d="M12 9 7 27c0 2.2 4.9 4 11 4s11-1.8 11-4L24 9" fill="#a2dbd6"/><ellipse cx="18" cy="9" rx="6" ry="2.4" fill="#cdeeea"/>'
};
const LBL = { cube: ["ลูกบาศก์"], cuboid: ["ทรงสี่เหลี่ยม", "มุมฉาก"], tprism: ["ปริซึม", "สามเหลี่ยม"], pprism: ["ปริซึม", "ห้าเหลี่ยม"], hprism: ["ปริซึม", "หกเหลี่ยม"],
  rtprism: ["ปริซึม", "สามเหลี่ยมมุมฉาก"], sqpyr: ["พีระมิด", "ฐานสี่เหลี่ยม"], tpyr: ["พีระมิด", "ฐานสามเหลี่ยม"], ppyr: ["พีระมิด", "ฐานห้าเหลี่ยม"], hpyr: ["พีระมิด", "ฐานหกเหลี่ยม"],
  frus: ["พีระมิด", "ยอดตัด"], tetra: ["ทรงสี่หน้า"], octa: ["ทรงแปดหน้า"], dodeca: ["ทรงสิบสองหน้า"], icosa: ["ทรงยี่สิบหน้า"], cyl: ["ทรงกระบอก"], cone: ["กรวย"], cfrus: ["กรวย", "ยอดตัด"] };
const iconOf = (k, fam) => ({ cube: "cuboid", cuboid: "cuboid", tprism: "tprism", rtprism: "tprism", pprism: "prism", hprism: "prism", frus: "frus", cyl: "cyl", cone: "cone", cfrus: "cfrus" }[k] || (fam === "pyramid" ? "pyr" : "poly"));
$("#presets").innerHTML = PRESETS.map(([g, c, list]) => `<div class="pg"><h3 style="--c:${c}">${g}</h3><div class="pgrid">${list.map(([k, n, fam]) =>
  `<button class="pcard" data-k="${k}" aria-pressed="false" title="${n}"><svg viewBox="0 0 36 36" stroke="#3d3763" stroke-width="1.5" stroke-linejoin="round">${ICON[iconOf(k, fam)]}</svg><span class="nm">${(LBL[k] || [n]).map(x => `<span>${x}</span>`).join("")}</span></button>`).join("")}</div></div>`).join("");
const PMAP = {}; PRESETS.forEach(([, , list]) => list.forEach(([k, n, fam, p]) => PMAP[k] = { n, fam, p }));
$$(".pcard").forEach(b => b.onclick = () => { const o = PMAP[b.dataset.k]; setShape(build(o.fam, o.p), o.n, b.dataset.k); if (matchMedia("(max-width:760px)").matches) $("#view").scrollIntoView({ behavior: "smooth", block: "start" }); });

/* ---------- แท็บ ---------- */
$$("#tabs button").forEach(b => b.onclick = () => {
  $$("#tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  $$(".tabp").forEach(p => p.classList.toggle("on", p.dataset.tab === b.dataset.tab));
  if (b.dataset.tab === "design") designShow();
});

/* ---------- สร้างเอง ---------- */
const FAMS = [["prism", "ปริซึม"], ["pyramid", "พีระมิด"], ["frustum", "พีระมิดยอดตัด"], ["cuboid", "ทรงสี่เหลี่ยมมุมฉาก"], ["cyl", "ทรงกระบอก"], ["cone", "กรวย"], ["cfrus", "กรวยยอดตัด"]];
const PDEF = {
  prism: [["n", "จำนวนด้านของฐาน", 5, 3, 12, 1], ["a", "ความยาวด้านฐาน", 2, .5, 10, .5], ["h", "ความสูง", 4, .5, 20, .5]],
  pyramid: [["n", "จำนวนด้านของฐาน", 4, 3, 12, 1], ["a", "ความยาวด้านฐาน", 3, .5, 10, .5], ["h", "ความสูง", 3, .5, 20, .5]],
  frustum: [["n", "จำนวนด้านของฐาน", 4, 3, 12, 1], ["a", "ด้านฐานล่าง", 4, .5, 10, .5], ["b", "ด้านฐานบน", 2, .5, 10, .5], ["h", "ความสูง", 2, .5, 20, .5]],
  cuboid: [["w", "ความกว้าง", 4, .5, 20, .5], ["l", "ความยาว", 3, .5, 20, .5], ["h", "ความสูง", 2, .5, 20, .5]],
  cyl: [["r", "รัศมีของฐาน", 2, .5, 10, .5], ["h", "ความสูง", 5, .5, 20, .5]],
  cone: [["r", "รัศมีของฐาน", 2, .5, 10, .5], ["h", "ความสูง", 5, .5, 20, .5]],
  cfrus: [["r", "รัศมีฐานล่าง", 3, .5, 10, .5], ["r2", "รัศมีฐานบน", 1.5, .5, 10, .5], ["h", "ความสูง", 3, .5, 20, .5]]
};
let fam = "prism"; const PV = {};
Object.entries(PDEF).forEach(([f, list]) => { PV[f] = {}; list.forEach(([k, , d]) => PV[f][k] = d); });
$("#famChips").innerHTML = FAMS.map(([k, n]) => `<button class="chip" data-f="${k}" aria-pressed="${k === fam}">${n}</button>`).join("");
$$("#famChips .chip").forEach(c => c.onclick = () => { fam = c.dataset.f; $$("#famChips .chip").forEach(x => x.setAttribute("aria-pressed", x === c)); renderParams(); });
const fmt = v => (Math.round(v * 100) / 100).toString();
function renderParams() {
  $("#params").innerHTML = "<h3>ขนาด</h3>" + PDEF[fam].map(([k, lab]) => `<div class="prm"><span>${lab}</span><div class="stp" data-k="${k}"><button data-d="-1" aria-label="ลด">−</button><input inputmode="decimal" value="${fmt(PV[fam][k])}" aria-label="${lab}"><button data-d="1" aria-label="เพิ่ม">+</button></div></div>`).join("");
  $$("#params .stp").forEach(s => {
    const k = s.dataset.k, def = PDEF[fam].find(d => d[0] === k), [, , , lo, hi, step] = def, inp = $("input", s);
    const set = v => { PV[fam][k] = Math.max(lo, Math.min(hi, k === "n" ? Math.round(v) : Math.round(v / .1) * .1)); inp.value = fmt(PV[fam][k]); };
    $$("button", s).forEach(b => b.onclick = () => set(PV[fam][k] + +b.dataset.d * step));
    inp.addEventListener("focus", () => inp.select());
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { inp.blur(); $("#buildBtn").click(); } });
    inp.addEventListener("change", () => {
      const v = parseFloat(inp.value.replace(",", ".").replace("−", "-"));
      if (isNaN(v)) { inp.classList.add("bad"); setTimeout(() => inp.classList.remove("bad"), 700); inp.value = fmt(PV[fam][k]); toast("พิมพ์ได้เฉพาะตัวเลข"); return; }
      if (v < lo || v > hi) toast(`ใส่ได้ตั้งแต่ ${lo} ถึง ${hi}`);
      set(v);
    });
  });
  $("#buildTip").textContent = fam === "frustum" || fam === "cfrus" ? "ฐานบนควรเล็กกว่าฐานล่าง" : fam === "cone" ? "กรวยที่เตี้ยมาก ผิวข้างที่คลี่จะกว้างจนเกือบเป็นวงกลม" : "";
}
renderParams();
$("#buildBtn").onclick = () => {
  const p = { ...PV[fam] };
  if ((fam === "frustum" && p.b >= p.a) || (fam === "cfrus" && p.r2 >= p.r)) { toast("ฐานบนต้องเล็กกว่าฐานล่าง"); return; }
  const nm = { prism: `ปริซึม${NUM_TH[p.n]}เหลี่ยม`, pyramid: `พีระมิดฐาน${NUM_TH[p.n]}เหลี่ยม`, frustum: `พีระมิดยอดตัดฐาน${NUM_TH[p.n]}เหลี่ยม`, cuboid: `ทรงสี่เหลี่ยมมุมฉาก ${fmt(p.w)} × ${fmt(p.l)} × ${fmt(p.h)}`, cyl: "ทรงกระบอก", cone: "กรวย", cfrus: "กรวยยอดตัด" }[fam];
  const shape = build(fam === "cuboid" ? "cuboid" : fam, p);
  if (fam === "cuboid" && Math.abs(p.w - p.l) < 1e-9 && Math.abs(p.l - p.h) < 1e-9) { setShape(shape, "ลูกบาศก์", "cube"); return; }
  setShape(shape, nm, "custom");
  if (matchMedia("(max-width:760px)").matches) $("#view").scrollIntoView({ behavior: "smooth", block: "start" });
};

/* ---------- ออกแบบรูปคลี่ของลูกบาศก์ ---------- */
const GC = 6, GR = 5, cells = new Set();
const GOOD = [["1,0", "0,1", "1,1", "2,1", "3,1", "1,2"], ["0,0", "0,1", "1,1", "2,1", "3,1", "3,2"], ["0,0", "1,0", "1,1", "2,1", "3,1", "3,2"], ["0,0", "1,0", "1,1", "2,1", "2,2", "3,2"], ["0,0", "1,0", "2,0", "2,1", "3,1", "4,1"], ["1,0", "0,1", "1,1", "2,1", "2,2", "3,2"]];
const BAD = [["0,0", "1,0", "2,0", "3,0", "4,0", "2,1"], ["0,0", "1,0", "0,1", "1,1", "2,1", "3,1"], ["0,0", "1,0", "2,0", "0,1", "1,1", "2,1"], ["0,0", "0,1", "0,2", "0,3", "1,3", "2,3"]];
$("#dgrid").innerHTML = Array.from({ length: GC * GR }, (_, i) => `<button data-c="${i % GC},${Math.floor(i / GC)}" aria-pressed="false" aria-label="ช่อง ${i + 1}"></button>`).join("");
$$("#dgrid button").forEach(b => b.onclick = () => { const k = b.dataset.c; cells.has(k) ? cells.delete(k) : cells.add(k); designSync(true); });
function designSync(rebuild) {
  const keys = [...cells];
  const cols = PAL;
  $$("#dgrid button").forEach(b => { const on = cells.has(b.dataset.c); b.setAttribute("aria-pressed", on); b.style.setProperty("--c", on ? cols[keys.indexOf(b.dataset.c) % cols.length] : ""); });
  const n = cells.size;
  $("#dcount").innerHTML = `เลือกแล้ว <b>${n}</b> ช่อง` + (n === 6 ? " ครบ 6 หน้าแล้ว" : n < 6 ? ` ยังขาดอีก ${6 - n} ช่อง` : ` เกินมา ${n - 6} ช่อง`);
  $("#dmsg").className = "dmsg"; $("#dmsg").textContent = "";
  if (rebuild) designBuild();
}
function connected(keys) {
  if (!keys.length) return false;
  const set = new Set(keys), seen = new Set([keys[0]]), q = [keys[0]];
  while (q.length) { const [c, r] = q.shift().split(",").map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => { const k = (c + dc) + "," + (r + dr); if (set.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } }); }
  return seen.size === keys.length;
}
function designBuild() {
  const keys = [...cells];
  if (!keys.length) { S = null; clearScene(); $("#nameChip").textContent = "แตะช่องในตารางเพื่อวางสี่เหลี่ยม"; $("#iName").textContent = "ออกแบบรูปคลี่"; $("#iStats").innerHTML = ""; $("#iFaces").innerHTML = ""; $("#iEuler").innerHTML = ""; $("#iFact").textContent = FACT.design; syncCtrl(); return; }
  if (!connected(keys)) { $("#dmsg").className = "dmsg no"; $("#dmsg").textContent = "สี่เหลี่ยมทุกรูปต้องต่อกันด้วยด้าน เป็นแผ่นเดียวกัน"; }
  const V = [], vid = new Map(), F = [];
  const P = (x, z) => { const k = x + "," + z; if (!vid.has(k)) { vid.set(k, V.length); V.push([x, 0, z]); } return vid.get(k); };
  const cs = keys.map(k => k.split(",").map(Number)), mc = cs.reduce((s, c) => s + c[0], 0) / cs.length + .5, mr = cs.reduce((s, c) => s + c[1], 0) / cs.length + .5;
  cs.forEach(([c, r]) => F.push({ v: [P(c - mc, r - mr), P(c + 1 - mc, r - mr), P(c + 1 - mc, r + 1 - mr), P(c - mc, r + 1 - mr)], role: "f", cell: c + "," + r }));
  const shape = { V, F, flatRef: true, fam: "design" };
  analyse(shape);
  // หน้าแรกคือช่องที่มีเพื่อนบ้านมากที่สุด
  let best = 0; shape.F.forEach((f, i) => { if (shape.adj[i].size > shape.adj[best].size) best = i; }); shape.root = best;
  // เฉพาะส่วนที่ต่อกับหน้าแรก
  setTree(shape, bfsTree(shape));
  const comp = new Set(shape.order);
  if (comp.size < shape.F.length) { // ช่องที่ไม่ต่อกัน วางไว้ราบเฉย ๆ
    shape.F.forEach((f, i) => { if (!comp.has(i)) { shape.order.push(i); } });
  }
  S = shape; S.name = "รูปคลี่ที่ออกแบบ"; curKey = "design";
  st.t = 1; st.run = false; st.paused = false; firstFrame = !meshes.length;
  buildScene(); renderInfo(); syncCtrl();
  $("#nameChip").textContent = "รูปคลี่ที่ออกแบบ";
  $$(".pcard").forEach(c => c.setAttribute("aria-pressed", false));
}
function checkDesign() {
  const keys = [...cells], m = $("#dmsg");
  if (!connected(keys)) { m.className = "dmsg no"; m.textContent = "สี่เหลี่ยมทุกรูปต้องต่อกันด้วยด้าน เป็นแผ่นเดียวกัน"; return; }
  const P = placed(S, 0, false), c = P.map(ps => avg(ps)); let dup = false;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (len(sub(c[i], c[j])) < .3) dup = true;
  if (keys.length === 6 && !dup) { m.className = "dmsg ok"; m.innerHTML = "✔ พับได้เป็นลูกบาศก์ ทุกหน้าไม่ซ้อนกัน นี่คือรูปคลี่ของลูกบาศก์"; toast("เก่งมาก พับได้ลูกบาศก์"); }
  else if (dup) { m.className = "dmsg no"; m.innerHTML = "✖ พับแล้วมีหน้าซ้อนกัน จึงไม่เป็นลูกบาศก์ ลองย้ายสี่เหลี่ยมบางรูปดู"; }
  else if (keys.length < 6) { m.className = "dmsg no"; m.innerHTML = `✖ ยังขาดอีก ${6 - keys.length} หน้า กล่องจึงปิดไม่สนิท`; }
  else { m.className = "dmsg no"; m.innerHTML = `✖ มีสี่เหลี่ยมเกินมา ${keys.length - 6} รูป ลูกบาศก์มีแค่ 6 หน้า`; }
}
function designShow() { if (!cells.size) GOOD[0].forEach(k => cells.add(k)); designSync(true); aim(1.0); }
$("#dFold").onclick = () => { if (!S || !S.flatRef) designBuild(); if (st.t <= 0) { st.t = 1; pose(); } go(-1); };
$("#dClear").onclick = () => { cells.clear(); designSync(true); };
let gi = 0, bi = 0;
$("#dGood").onclick = () => { cells.clear(); GOOD[gi++ % GOOD.length].forEach(k => cells.add(k)); designSync(true); };
$("#dBad").onclick = () => { cells.clear(); BAD[bi++ % BAD.length].forEach(k => cells.add(k)); designSync(true); };

/* ---------- ปุ่มลัด ---------- */
const K = window.KPKeys;
if (K) K.init([
  ["การคลี่", [["Space", "คลี่ หยุด หรือคลี่ต่อ"], ["B", "พับกลับ"], ["S", "สลับคลี่ทีละหน้ากับพร้อมกัน"], ["N", "รูปคลี่แบบอื่น"], ["L", "สลับป้าย A B C ก ข ค หรือซ่อน"], ["?", "เปิดหน้าปุ่มลัดนี้"]]],
  ["มุมมอง", [["← ↑ → ↓", "หมุนรูป"], ["A", "หมุนอัตโนมัติ"], ["G", "สลับพื้นหลัง ตาราง จุด หรือเรียบ"], ["C", "เปิดปิดกล้องเคลื่อนตาม"], ["T", "มองจากด้านบน"], ["0", "มุมเริ่มต้น"], ["+ / −", "ซูมเข้า ซูมออก"]]]
]);
addEventListener("keydown", e => {
  if (K && (K.isOpen() || K.typing())) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code;
  if (c === "Space") { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); $("#play").click(); }
  else if (c === "KeyB") $("#foldBtn").click();
  else if (c === "KeyS") $("#seqTg").click();
  else if (c === "KeyN") $("#otherNet").click();
  else if (c === "KeyG") setBg({ grid: "dot", dot: "none", none: "grid" }[bg]);
  else if (c === "KeyC") setCam(!camOn);
  else if (c === "KeyL") setLbl({ en: "th", th: "off", off: "en" }[lbl]);
  else if (c === "KeyA") $("#vAuto").click();
  else if (c === "KeyT") $("#vFlat").click();
  else if (c === "Digit0" || c === "Numpad0") $("#vHome").click();
  else if (e.key === "+" || e.key === "=" || c === "NumpadAdd") $("#vIn").click();
  else if (e.key === "-" || e.key === "−" || c === "NumpadSubtract") $("#vOut").click();
  else { const a = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] }[e.key]; if (a) { e.preventDefault(); turn(a[0], a[1]); } }
});

/* ---------- เริ่ม ---------- */
(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('600 40px px', 'กขค'), document.fonts.load('600 40px px', 'ABC'), document.fonts.ready]) : Promise.resolve()).catch(() => {}).then(() => {
  const o = PMAP.cube; setShape(build(o.fam, o.p), o.n, "cube");
});
window.__nets = { st, get S() { return S; }, spin, setShape, build, PMAP, overlaps, flat2D, go, pose };
