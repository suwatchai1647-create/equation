/* โต๊ะช่างสร้างรูป · ไม้บรรทัด โพรแทรกเตอร์ วงเวียน
   หน่วยในโลกเป็นมิลลิเมตร แกน y ชี้ลง มุมวัดตามเข็มนาฬิกาบนจอ */
(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const cv = $("#cv"), ctx = cv.getContext("2d"), paper = $("#paper");
const TAU = Math.PI * 2, D2R = Math.PI / 180, hyp = Math.hypot;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

let W = 0, H = 0, DPR = 1, baseS = 3;
const view = { x: 0, y: 0, s: 3 };
const tol = (mm, px) => Math.max(mm, px / view.s);

const COLORS = [["#2d3142", "ดำ"], ["#2f6fde", "น้ำเงิน"], ["#e5484d", "แดง"], ["#1f9d6b", "เขียว"], ["#8a4fff", "ม่วง"]];
let color = COLORS[0][0], tool = "move";

/* ---------- ข้อมูลภาพวาด ---------- */
let D = { pts: [], segs: [], arcs: [], strokes: [] };
let hist = [], fut = [], snapCache = null;
const snapshot = () => JSON.stringify(D);
function commit(fn) { hist.push(snapshot()); if (hist.length > 300) hist.shift(); fut = []; fn(); changed(); }
function changed() { snapCache = null; updBtns(); draw(); }
function undo() { if (!hist.length) return; fut.push(snapshot()); D = JSON.parse(hist.pop()); changed(); }
function redo() { if (!fut.length) return; hist.push(snapshot()); D = JSON.parse(fut.pop()); changed(); }
function updBtns() { $("#undoBtn").disabled = !hist.length; $("#redoBtn").disabled = !fut.length; }
function nextLabel() {
  const used = new Set(D.pts.map(p => p.l));
  for (let i = 0; ; i++) { const n = String.fromCharCode(65 + i % 26) + (i >= 26 ? Math.floor(i / 26) : ""); if (!used.has(n)) return n; }
}
const addPt = (x, y, l, ld) => D.pts.push({ x, y, l: l || nextLabel(), c: color, ld });
const addSeg = (x1, y1, x2, y2, c) => D.segs.push({ x1, y1, x2, y2, c: c || color });
function addArc(cx, cy, r, from, sweep, c) {
  let a0 = Math.min(from, from + sweep), a1 = Math.max(from, from + sweep);
  if (a1 - a0 >= TAU - 1e-3) { a0 = 0; a1 = TAU; }
  D.arcs.push({ cx, cy, r, a0, a1, c: c || color });
}

/* ---------- เครื่องมือบนโต๊ะ ---------- */
const RL = 150, PR = 60, CL = 75;           // ยาวไม้บรรทัด รัศมีโพรแทรกเตอร์ ยาวขาวงเวียน
const ruler = { on: true, x: -95, y: 35, a: 0 };
const prot = { on: true, x: -45, y: 12, a: 0 };
const comp = { on: true, x: 55, y: 22, r: 45, a: -15 * D2R };
const INST = { ruler, prot, comp };
const RULER_KNOB = [RL - 4, 23], PROT_KNOB = [PR + 11, 3.5];
const toL = (o, x, y) => { const c = Math.cos(o.a), s = Math.sin(o.a), dx = x - o.x, dy = y - o.y; return [dx * c + dy * s, -dx * s + dy * c]; };
const fromL = (o, u, v) => { const c = Math.cos(o.a), s = Math.sin(o.a); return [o.x + u * c - v * s, o.y + u * s + v * c]; };
function compGeo() {
  const { x, y, r, a } = comp, px = x + r * Math.cos(a), py = y + r * Math.sin(a);
  const d = Math.min(r / 2, CL * .995), h = Math.sqrt(CL * CL - d * d), nx = Math.sin(a), ny = -Math.cos(a);
  const hx = (x + px) / 2 + nx * h, hy = (y + py) / 2 + ny * h;
  return { px, py, hx, hy, kx: hx + nx * 13, ky: hy + ny * 13 };
}
function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let t = L ? ((px - x1) * dx + (py - y1) * dy) / L : 0; t = clamp(t, 0, 1);
  return hyp(px - x1 - t * dx, py - y1 - t * dy);
}

/* ---------- จุดตัดและการดูด ---------- */
function inArc(c, t) { if (c.a1 - c.a0 >= TAU - 1e-6) return true; const d = ((t - c.a0) % TAU + TAU) % TAU; return d <= c.a1 - c.a0 + 1e-6; }
function segSeg(s, t) {
  const rx = s.x2 - s.x1, ry = s.y2 - s.y1, qx = t.x2 - t.x1, qy = t.y2 - t.y1, den = rx * qy - ry * qx;
  if (Math.abs(den) < 1e-9) return [];
  const wx = t.x1 - s.x1, wy = t.y1 - s.y1, u = (wx * qy - wy * qx) / den, v = (wx * ry - wy * rx) / den;
  return u < -1e-6 || u > 1 + 1e-6 || v < -1e-6 || v > 1 + 1e-6 ? [] : [[s.x1 + u * rx, s.y1 + u * ry]];
}
function segArc(s, c) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, fx = s.x1 - c.cx, fy = s.y1 - c.cy, A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - c.r * c.r, disc = B * B - 4 * A * C;
  if (disc < 0 || A < 1e-9) return [];
  const sq = Math.sqrt(disc), out = [];
  for (const t of [(-B - sq) / (2 * A), (-B + sq) / (2 * A)]) if (t >= -1e-6 && t <= 1 + 1e-6) {
    const x = s.x1 + t * dx, y = s.y1 + t * dy; if (inArc(c, Math.atan2(y - c.cy, x - c.cx))) out.push([x, y]);
  }
  return out;
}
function arcArc(a, b) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy, d = hyp(dx, dy);
  if (d < 1e-6 || d > a.r + b.r + 1e-6 || d < Math.abs(a.r - b.r) - 1e-6) return [];
  const l = (a.r * a.r - b.r * b.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.r * a.r - l * l)), mx = a.cx + dx * l / d, my = a.cy + dy * l / d;
  return [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]]
    .filter(p => inArc(a, Math.atan2(p[1] - a.cy, p[0] - a.cx)) && inArc(b, Math.atan2(p[1] - b.cy, p[0] - b.cx)));
}
function targets() {
  if (snapCache) return snapCache;
  const t = [];
  D.pts.forEach(p => t.push([p.x, p.y]));
  D.segs.forEach(s => t.push([s.x1, s.y1], [s.x2, s.y2]));
  const S = D.segs, A = D.arcs;
  for (let i = 0; i < S.length; i++) { for (let j = i + 1; j < S.length; j++) t.push(...segSeg(S[i], S[j])); for (const c of A) t.push(...segArc(S[i], c)); }
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) t.push(...arcArc(A[i], A[j]));
  return (snapCache = t);
}
function snap(x, y, px = 14) {
  let best = null, bd = tol(1.2, px);
  for (const p of targets()) { const d = hyp(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = p; } }
  return best ? { x: best[0], y: best[1], hit: true } : { x, y, hit: false };
}

/* ---------- การวาด ---------- */
let live = null, hov = null, protHi = null, pills = [];
let raf = 0;
const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
const sx = x => (x - view.x) * view.s + W / 2, sy = y => (y - view.y) * view.s + H / 2;
const wpt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - W / 2) / view.s + view.x, (e.clientY - r.top - H / 2) / view.s + view.y]; };
const world = () => ctx.setTransform(DPR * view.s, 0, 0, DPR * view.s, DPR * (W / 2 - view.x * view.s), DPR * (H / 2 - view.y * view.s));
const screen = () => ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

function render(noInst) {
  screen(); ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#fffdf8"; ctx.fillRect(0, 0, W, H);
  grid();
  world();
  drawData();
  if (live) drawLive();
  if (!noInst) {
    if (ruler.on) drawRuler();
    if (prot.on) drawProt();
    if (comp.on) drawComp();
    overlays();
  } else labels();
}
function grid() {
  const s = view.s, x0 = view.x - W / 2 / s, y0 = view.y - H / 2 / s, x1 = x0 + W / s, y1 = y0 + H / s;
  ctx.lineWidth = 1;
  const lines = (step, col) => {
    ctx.strokeStyle = col; ctx.beginPath();
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const p = Math.round(sx(x)) + .5; ctx.moveTo(p, 0); ctx.lineTo(p, H); }
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const p = Math.round(sy(y)) + .5; ctx.moveTo(0, p); ctx.lineTo(W, p); }
    ctx.stroke();
  };
  if (s * 2 >= 6) lines(2, "rgba(120,160,230,.10)");
  lines(10, "rgba(100,145,225,.24)");
}
function strokeStyle(c, w = 2.2) { ctx.strokeStyle = c; ctx.lineWidth = w / view.s; ctx.lineCap = "round"; ctx.lineJoin = "round"; }
function drawData() {
  for (const k of D.strokes) { strokeStyle(k.c); ctx.beginPath(); k.p.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  for (const s of D.segs) { strokeStyle(s.c); ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); }
  for (const c of D.arcs) { strokeStyle(c.c, 1.9); ctx.beginPath(); ctx.arc(c.cx, c.cy, c.r, c.a0, c.a1); ctx.stroke(); }
  for (const p of D.pts) { ctx.fillStyle = p.c; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 / view.s; ctx.beginPath(); ctx.arc(p.x, p.y, 4.2 / view.s, 0, TAU); ctx.fill(); ctx.stroke(); }
}
function labels() {
  screen();
  ctx.font = '600 17px "px",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const p of D.pts) {
    const a = (p.ld == null ? -45 : p.ld) * D2R, x = sx(p.x) + Math.cos(a) * 15, y = sy(p.y) + Math.sin(a) * 15;
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,253,248,.95)"; ctx.strokeText(p.l, x, y + 1); ctx.fillStyle = p.c; ctx.fillText(p.l, x, y + 1);
  }
  world();
}
function drawLive() {
  if (live.seg) { const s = live.seg; strokeStyle(live.c || color); ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); ctx.stroke(); }
  if (live.stroke) { strokeStyle(color); ctx.beginPath(); live.stroke.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
  if (live.arc) { const a = live.arc; strokeStyle(color, 1.9); ctx.beginPath(); ctx.arc(a.cx, a.cy, a.r, Math.min(a.from, a.from + a.sw), Math.max(a.from, a.from + a.sw)); ctx.stroke(); }
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function knob(x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = r * .16; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y, r * .5, -2.4, 1.2); ctx.stroke();
  const ex = x + Math.cos(1.2) * r * .5, ey = y + Math.sin(1.2) * r * .5;
  ctx.beginPath(); ctx.moveTo(ex - r * .3, ey - r * .05); ctx.lineTo(ex, ey); ctx.lineTo(ex + r * .12, ey - r * .3); ctx.stroke();
}
function drawRuler() {
  ctx.save(); ctx.translate(ruler.x, ruler.y); ctx.rotate(ruler.a);
  ctx.shadowColor = "rgba(40,70,140,.22)"; ctx.shadowBlur = 10 / view.s * DPR; ctx.shadowOffsetY = 0;
  rr(-6, 0, RL + 12, 32, 3); ctx.fillStyle = "rgba(205,226,255,.62)"; ctx.fill(); ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(79,140,255,.85)"; ctx.lineWidth = 1.2 / view.s; ctx.stroke();
  ctx.fillStyle = "rgba(79,140,255,.12)"; ctx.fillRect(-6, 18, RL + 12, 14);
  ctx.strokeStyle = "#24447f"; ctx.lineCap = "butt";
  for (let m = 0; m <= RL; m++) {
    const L = m % 10 === 0 ? 8 : m % 5 === 0 ? 5.5 : 3.5;
    ctx.lineWidth = (m % 10 === 0 ? 1.3 : .8) / view.s; ctx.beginPath(); ctx.moveTo(m, 0); ctx.lineTo(m, L); ctx.stroke();
  }
  ctx.fillStyle = "#24447f"; ctx.font = '600 4.6px "bn",sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let c = 0; c <= RL / 10; c++) ctx.fillText(c, c * 10, 12.5);
  ctx.font = '400 3.4px "px",sans-serif'; ctx.textAlign = "left"; ctx.fillStyle = "rgba(36,68,127,.7)"; ctx.fillText("ซม.", 2, 25);
  knob(RULER_KNOB[0], RULER_KNOB[1], 5, "rgba(79,140,255,.92)");
  ctx.restore();
}
function drawProt() {
  const R = PR;
  ctx.save(); ctx.translate(prot.x, prot.y); ctx.rotate(prot.a);
  ctx.shadowColor = "rgba(160,100,10,.25)"; ctx.shadowBlur = 10 / view.s * DPR;
  ctx.beginPath(); ctx.moveTo(R + 3, 7); ctx.lineTo(R + 6, 7); ctx.arc(PROT_KNOB[0], PROT_KNOB[1], 6.5, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(R + 3, -3);
  ctx.arc(0, 0, R + 3, 0, Math.PI, true); ctx.lineTo(-R - 3, 7); ctx.closePath();
  ctx.fillStyle = "rgba(255,232,180,.62)"; ctx.fill(); ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(230,150,20,.9)"; ctx.lineWidth = 1.2 / view.s; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(0, 0, 13, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a4a06";
  for (let d = 0; d <= 180; d++) {
    const L = d % 10 === 0 ? 7 : d % 5 === 0 ? 5 : 3, c = Math.cos(d * D2R), s = -Math.sin(d * D2R);
    ctx.lineWidth = (d % 10 === 0 ? 1.1 : .7) / view.s; ctx.beginPath(); ctx.moveTo(c * R, s * R); ctx.lineTo(c * (R - L), s * (R - L)); ctx.stroke();
    if (d % 10 === 0 && d > 0 && d < 180) { ctx.globalAlpha = .28; ctx.beginPath(); ctx.moveTo(c * 14, s * 14); ctx.lineTo(c * (R - 26), s * (R - 26)); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let d = 0; d <= 180; d += 10) {
    const t = d * D2R;
    for (const [rad, val, f, col] of [[R - 11, d, 3.9, "#7a4a06"], [R - 18.5, 180 - d, 3.1, "#c0700c"]]) {
      ctx.save(); ctx.translate(Math.cos(t) * rad, -Math.sin(t) * rad); ctx.rotate(Math.PI / 2 - t);
      ctx.font = `600 ${f}px "bn",sans-serif`; ctx.fillStyle = col; ctx.fillText(val, 0, 0); ctx.restore();
    }
  }
  ctx.strokeStyle = "#7a4a06"; ctx.lineWidth = .9 / view.s;
  ctx.beginPath(); ctx.moveTo(-R - 3, 0); ctx.lineTo(R + 3, 0); ctx.moveTo(0, -4); ctx.lineTo(0, 4); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 1.3, 0, TAU); ctx.stroke();
  knob(PROT_KNOB[0], PROT_KNOB[1], 5, "rgba(240,160,32,.95)");
  ctx.restore();
}
function drawComp() {
  const g = compGeo(), { x, y } = comp;
  const unit = (ax, ay, bx, by) => { const L = hyp(bx - ax, by - ay) || 1; return [(bx - ax) / L, (by - ay) / L]; };
  const [nu, nv] = unit(x, y, g.hx, g.hy), [pu, pv] = unit(g.px, g.py, g.hx, g.hy);
  const leg = (ax, ay) => {
    ctx.lineCap = "round"; ctx.strokeStyle = "#8f99ae"; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(g.hx, g.hy); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(g.hx, g.hy); ctx.stroke();
  };
  ctx.save();
  ctx.shadowColor = "rgba(30,40,70,.28)"; ctx.shadowBlur = 8 / view.s * DPR; ctx.shadowOffsetY = 2 / view.s * DPR;
  leg(x + nu * 9, y + nv * 9); leg(g.px + pu * 17, g.py + pv * 17);
  ctx.shadowColor = "transparent";
  // เข็ม
  ctx.strokeStyle = "#465068"; ctx.lineWidth = 1.3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x + nu * 1, y + nv * 1); ctx.lineTo(x + nu * 10, y + nv * 10); ctx.stroke();
  ctx.fillStyle = "#465068"; ctx.beginPath(); ctx.arc(x, y, Math.max(.6, 1.6 / view.s), 0, TAU); ctx.fill();
  // ดินสอ
  const P = t => [g.px + pu * t, g.py + pv * t];
  const [ax, ay] = P(4.5), [bx, by] = P(17);
  ctx.strokeStyle = "#f2b630"; ctx.lineWidth = 3.4; ctx.lineCap = "butt"; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = "#ffd970"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.fillStyle = "#f6dcae"; ctx.beginPath(); ctx.moveTo(ax - pv * 1.7, ay + pu * 1.7); ctx.lineTo(ax + pv * 1.7, ay - pu * 1.7); ctx.lineTo(g.px, g.py); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(g.px + pu * 1.6 - pv * .6, g.py + pv * 1.6 + pu * .6); ctx.lineTo(g.px + pu * 1.6 + pv * .6, g.py + pv * 1.6 - pu * .6); ctx.lineTo(g.px, g.py); ctx.closePath(); ctx.fill();
  const [cx1, cy1] = P(16), [cx2, cy2] = P(21);
  ctx.strokeStyle = "#6f7890"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx1, cy1); ctx.lineTo(cx2, cy2); ctx.stroke();
  // หัว
  ctx.strokeStyle = "#ff7aa8"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(g.hx, g.hy); ctx.lineTo(g.kx, g.ky); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(g.hx + (g.kx - g.hx) * .25, g.hy + (g.ky - g.hy) * .25); ctx.lineTo(g.kx, g.ky); ctx.stroke();
  ctx.fillStyle = "#dfe4ee"; ctx.strokeStyle = "#7d879e"; ctx.lineWidth = .9; ctx.beginPath(); ctx.arc(g.hx, g.hy, 4.4, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#7d879e"; ctx.beginPath(); ctx.arc(g.hx, g.hy, 1.3, 0, TAU); ctx.fill();
  ctx.restore();
}
function pill(x, y, text, bg = "rgba(38,52,82,.9)") {
  screen(); ctx.font = '600 14px "px",sans-serif';
  const w = ctx.measureText(text).width + 18, h = 26, X = clamp(x - w / 2, 4, W - w - 4), Y = clamp(y - h / 2, 4, H - h - 4);
  rr(X, Y, w, h, 13); ctx.fillStyle = bg; ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, X + w / 2, Y + h / 2 + 1);
  world();
}
const cm = mm => (mm / 10).toFixed(1).replace(/\.0$/, "") + " ซม.";
function overlays() {
  labels();
  // อ่านองศาบนโพรแทรกเตอร์
  const deg = protHi != null ? protHi : hov && hov.deg != null ? hov.deg : null;
  if (prot.on && deg != null) {
    const [ex, ey] = fromL(prot, Math.cos(deg * D2R) * (PR + 2), -Math.sin(deg * D2R) * (PR + 2));
    strokeStyle("#ff4f8b", 2.4); ctx.setLineDash([6 / view.s, 4 / view.s]); ctx.beginPath(); ctx.moveTo(prot.x, prot.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ff4f8b"; ctx.beginPath(); ctx.arc(ex, ey, 4 / view.s, 0, TAU); ctx.fill();
    const [lx, ly] = fromL(prot, Math.cos(deg * D2R) * (PR + 14), -Math.sin(deg * D2R) * (PR + 14));
    pill(sx(lx), sy(ly), `${deg}° · ด้านใน ${180 - deg}°`, "rgba(255,79,139,.95)");
  }
  // วงดูดจุด
  if (hov && hov.snap) {
    screen(); ctx.strokeStyle = "#ff4f8b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx(hov.snap[0]), sy(hov.snap[1]), 9, 0, TAU); ctx.stroke(); world();
  }
  for (const p of pills) pill(sx(p[0]), sy(p[1]), p[2], p[3]);
}

/* ---------- ทดสอบการแตะ ---------- */
function hitComp(x, y) {
  if (!comp.on) return null;
  const g = compGeo(), t = tol(3.5, 14);
  if (distSeg(x, y, g.hx, g.hy, g.kx, g.ky) < tol(4.5, 16)) return "rot";
  const L = hyp(g.hx - g.px, g.hy - g.py) || 1, ex = g.px + (g.hx - g.px) / L * 24, ey = g.py + (g.hy - g.py) / L * 24;
  if (hyp(x - g.px, y - g.py) < tol(5, 18) || distSeg(x, y, g.px, g.py, ex, ey) < t) return "pen";
  if (hyp(x - comp.x, y - comp.y) < tol(5, 18)) return "move";
  if (distSeg(x, y, comp.x, comp.y, g.hx, g.hy) < t || distSeg(x, y, ex, ey, g.hx, g.hy) < t) return "move";
  return null;
}
function hitProt(x, y) {
  if (!prot.on) return null;
  const [u, v] = toL(prot, x, y);
  if (hyp(u - PROT_KNOB[0], v - PROT_KNOB[1]) < tol(6.5, 20)) return "rot";
  if ((v <= 0 && u * u + v * v <= (PR + 3) ** 2) || (v >= 0 && v <= 7 && Math.abs(u) <= PR + 3)) return "move";
  return null;
}
function protDeg(x, y) {
  if (!prot.on) return null;
  const [u, v] = toL(prot, x, y), r = hyp(u, v);
  if (v > 0.5 || r > PR + 3 || r < 8) return null;
  return Math.round(clamp(Math.atan2(-v, u) / D2R, 0, 180));
}
function hitRuler(x, y) {
  if (!ruler.on) return null;
  const [u, v] = toL(ruler, x, y);
  if (hyp(u - RULER_KNOB[0], v - RULER_KNOB[1]) < tol(6, 20)) return "rot";
  if (u >= -6 && u <= RL + 6 && v >= 0 && v <= 32) return "move";
  return null;
}
function onEdge(x, y) {
  if (!ruler.on) return false;
  const [u, v] = toL(ruler, x, y);
  return u >= -6 && u <= RL + 6 && v >= -tol(4, 18) && v <= 3.5;
}
function edgePoint(x, y) {
  let [u] = toL(ruler, x, y);
  u = clamp(u, -6, RL + 6);
  let best = null, bd = tol(1.5, 14);
  for (const p of targets()) {
    const [pu, pv] = toL(ruler, p[0], p[1]);
    if (Math.abs(pv) < .6 && Math.abs(pu - u) < bd) { bd = Math.abs(pu - u); best = p; }
  }
  if (best) return { x: best[0], y: best[1], hit: true };
  const [px, py] = fromL(ruler, Math.round(u), 0);
  return { x: px, y: py, hit: false };
}
function eraseAt(x, y) {
  const t = tol(2.5, 12);
  let i = D.pts.findIndex(p => hyp(p.x - x, p.y - y) < t + 1);
  if (i >= 0) return ["pts", i];
  i = D.segs.findIndex(s => distSeg(x, y, s.x1, s.y1, s.x2, s.y2) < t); if (i >= 0) return ["segs", i];
  i = D.arcs.findIndex(c => Math.abs(hyp(x - c.cx, y - c.cy) - c.r) < t && inArc(c, Math.atan2(y - c.cy, x - c.cx))); if (i >= 0) return ["arcs", i];
  i = D.strokes.findIndex(k => k.p.some((p, j) => j && distSeg(x, y, k.p[j - 1][0], k.p[j - 1][1], p[0], p[1]) < t)); if (i >= 0) return ["strokes", i];
  return null;
}

/* ---------- เมาส์และนิ้ว ---------- */
let drag = null;
const ptrs = new Map();
let pinch = null;
function angleSnap(o, a, pivotX, pivotY, both) {
  // ดูดให้ขอบผ่านจุด หรือมุมทุก 15 องศา
  let best = null, bd = Infinity;
  for (const p of targets()) {
    const d = hyp(p[0] - pivotX, p[1] - pivotY); if (d < 5 || d > 170) continue;
    for (const add of both ? [0, Math.PI] : [0]) {
      const al = Math.atan2(p[1] - pivotY, p[0] - pivotX) + add, e = Math.abs(angDiff(a, al)) * d;
      if (e < tol(1.2, 10) && e < bd) { bd = e; best = al; }
    }
  }
  if (best != null) return best;
  const k = Math.round(a / (15 * D2R)) * 15 * D2R;
  return Math.abs(angDiff(a, k)) < 1.2 * D2R ? k : a;
}
const degOf = a => { let d = Math.round(-a / D2R) % 360; if (d < 0) d += 360; return d; };

cv.addEventListener("pointerdown", e => {
  if (demo.busy) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  cv.setPointerCapture(e.pointerId);
  if (ptrs.size === 2) { cancelDrag(); const [a, b] = [...ptrs.values()]; pinch = { d: hyp(a[0] - b[0], a[1] - b[1]), s: view.s, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...view } }; return; }
  if (ptrs.size > 2) return;
  const [x, y] = wpt(e);
  hov = null;
  if (tool === "eraser") { drag = { k: "erase", pushed: false }; doErase(x, y); return; }
  const hc = hitComp(x, y);
  if (hc === "rot") { const g0 = Math.atan2(y - comp.y, x - comp.x); drag = { k: "crot", last: g0, from: comp.a, sw: 0 }; live = { arc: { cx: comp.x, cy: comp.y, r: comp.r, from: comp.a, sw: 0 } }; tip("หมุนหัวสีชมพูเพื่อเขียนส่วนโค้ง", 0); return draw(); }
  if (hc === "pen") { drag = { k: "cpen" }; return; }
  if (hc === "move") { drag = { k: "cmove", dx: comp.x - x, dy: comp.y - y }; return; }
  if ((tool === "line" || tool === "pencil") && onEdge(x, y)) { const p = edgePoint(x, y); drag = { k: "line", edge: true, x1: p.x, y1: p.y }; live = { seg: [p.x, p.y, p.x, p.y] }; return draw(); }
  const hp = hitProt(x, y);
  if (hp === "rot") { drag = { k: "prot", off: prot.a - Math.atan2(y - prot.y, x - prot.x) }; return; }
  if (tool === "point") { placePoint(x, y); return; }
  if (hp === "move") { drag = { k: "pmove", dx: prot.x - x, dy: prot.y - y }; return; }
  const hr = hitRuler(x, y);
  if (hr === "rot") { drag = { k: "rrot", off: ruler.a - Math.atan2(y - ruler.y, x - ruler.x) }; return; }
  if (hr === "move") { drag = { k: "rmove", dx: ruler.x - x, dy: ruler.y - y }; return; }
  if (tool === "line") { const p = snap(x, y); drag = { k: "line", x1: p.x, y1: p.y }; live = { seg: [p.x, p.y, p.x, p.y] }; return draw(); }
  if (tool === "pencil") { drag = { k: "pencil" }; live = { stroke: [[x, y]] }; return draw(); }
  drag = { k: "pan", cx: e.clientX, cy: e.clientY, vx: view.x, vy: view.y }; cv.style.cursor = "grabbing";
});
cv.addEventListener("pointermove", e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = hyp(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = cv.getBoundingClientRect();
    const ns = clamp(pinch.s * d / pinch.d, baseS * .45, baseS * 5);
    const wx0 = (pinch.m[0] - r.left - W / 2) / pinch.s + pinch.v.x, wy0 = (pinch.m[1] - r.top - H / 2) / pinch.s + pinch.v.y;
    view.s = ns; view.x = wx0 - (m[0] - r.left - W / 2) / ns; view.y = wy0 - (m[1] - r.top - H / 2) / ns; return draw();
  }
  if (demo.busy) return;
  const [x, y] = wpt(e);
  if (!drag) { hover(x, y, e.pointerType); return; }
  pills = [];
  const k = drag.k;
  if (k === "pan") { view.x = drag.vx - (e.clientX - drag.cx) / view.s; view.y = drag.vy - (e.clientY - drag.cy) / view.s; }
  else if (k === "erase") doErase(x, y);
  else if (k === "cmove") { const p = snap(x + drag.dx, y + drag.dy, 18); comp.x = p.x; comp.y = p.y; hov = p.hit ? { snap: [p.x, p.y] } : null; }
  else if (k === "cpen") {
    const p = snap(x, y, 18), r = Math.min(hyp(p.x - comp.x, p.y - comp.y), 2 * CL * .99);
    comp.r = r; comp.a = Math.atan2(p.y - comp.y, p.x - comp.x); hov = p.hit ? { snap: [p.x, p.y] } : null;
    pills = [[comp.x + Math.cos(comp.a) * r / 2, comp.y + Math.sin(comp.a) * r / 2, "รัศมี " + cm(r)]];
  }
  else if (k === "crot") {
    const g = Math.atan2(y - comp.y, x - comp.x), d = angDiff(drag.last, g); drag.last = g;
    drag.sw = clamp(drag.sw + d, -TAU, TAU); comp.a = drag.from + drag.sw; live.arc.sw = drag.sw;
  }
  else if (k === "pmove") { const p = snap(x + drag.dx, y + drag.dy, 18); prot.x = p.x; prot.y = p.y; hov = p.hit ? { snap: [p.x, p.y] } : null; }
  else if (k === "prot") { prot.a = angleSnap(prot, Math.atan2(y - prot.y, x - prot.x) + drag.off, prot.x, prot.y, true); pills = [[prot.x, prot.y + 14, "หมุน " + degOf(prot.a) + "°"]]; }
  else if (k === "rmove") { const p = snap(x + drag.dx, y + drag.dy, 18); ruler.x = p.x; ruler.y = p.y; hov = p.hit ? { snap: [p.x, p.y] } : null; }
  else if (k === "rrot") { ruler.a = angleSnap(ruler, Math.atan2(y - ruler.y, x - ruler.x) + drag.off, ruler.x, ruler.y, false); pills = [[ruler.x, ruler.y - 10, "หมุน " + degOf(ruler.a) + "°"]]; }
  else if (k === "line") {
    const p = drag.edge ? edgePoint(x, y) : snap(x, y);
    live.seg = [drag.x1, drag.y1, p.x, p.y]; hov = p.hit ? { snap: [p.x, p.y] } : null;
    const L = hyp(p.x - drag.x1, p.y - drag.y1); if (L > 2) pills = [[(drag.x1 + p.x) / 2, (drag.y1 + p.y) / 2, cm(L), "rgba(47,111,222,.92)"]];
  }
  else if (k === "pencil") { const s = live.stroke, l = s[s.length - 1]; if (hyp(x - l[0], y - l[1]) > 1.2 / view.s) s.push([x, y]); }
  draw();
});
function hover(x, y, type) {
  if (type === "touch") return;
  const h = {};
  if ((tool === "move" || tool === "point") && !hitComp(x, y)) { const d = protDeg(x, y); if (d != null) h.deg = d; }
  if (tool === "line" || tool === "point") { const p = (tool === "line" && onEdge(x, y)) ? edgePoint(x, y) : snap(x, y); if (p.hit) h.snap = [p.x, p.y]; }
  const old = JSON.stringify(hov); hov = h.deg != null || h.snap ? h : null;
  let cur = "default";
  if (hitComp(x, y) || (tool !== "point" && (hitProt(x, y) || hitRuler(x, y)))) cur = "grab";
  else if (tool === "line" || tool === "point" || tool === "pencil") cur = "crosshair";
  else if (tool === "eraser") cur = "cell";
  else cur = "grab";
  if (tool === "point" && hitProt(x, y) === "rot") cur = "grab";
  cv.style.cursor = cur;
  if (JSON.stringify(hov) !== old) draw();
}
function endDrag(e) {
  ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; return; }
  if (!drag) return;
  const k = drag.k;
  if (k === "line" && live) {
    const [x1, y1, x2, y2] = live.seg;
    if (hyp(x2 - x1, y2 - y1) > 1) commit(() => addSeg(x1, y1, x2, y2));
  } else if (k === "pencil" && live) {
    if (live.stroke.length > 1) commit(() => D.strokes.push({ p: live.stroke.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]), c: color }));
  } else if (k === "crot" && live) {
    const sw = drag.sw; if (Math.abs(sw) > 1.5 * D2R) commit(() => addArc(comp.x, comp.y, comp.r, drag.from, sw));
    tip("", 0);
  }
  drag = null; live = null; pills = []; hov = null; cv.style.cursor = ""; draw();
}
function cancelDrag() { drag = null; live = null; pills = []; draw(); }
cv.addEventListener("pointerup", endDrag);
cv.addEventListener("pointercancel", endDrag);
cv.addEventListener("pointerleave", e => { if (!drag && e.pointerType !== "touch") { hov = null; draw(); } });
function doErase(x, y) {
  const h = eraseAt(x, y); if (!h) return;
  if (!drag.pushed) { hist.push(snapshot()); fut = []; drag.pushed = true; }
  D[h[0]].splice(h[1], 1); changed();
}
function placePoint(x, y) {
  let p = snap(x, y), ld;
  if (!p.hit) { const d = protDeg(x, y); if (d != null) { const q = fromL(prot, Math.cos(d * D2R) * PR, -Math.sin(d * D2R) * PR); p = { x: q[0], y: q[1] }; ld = prot.a / D2R - d; tip(`ทำจุดที่ ${d}° แล้ว`, 1600); } }
  if (D.pts.some(q => hyp(q.x - p.x, q.y - p.y) < .3)) return;
  commit(() => addPt(p.x, p.y, null, ld));
}
cv.addEventListener("wheel", e => {
  e.preventDefault();
  const [x, y] = wpt(e), ns = clamp(view.s * Math.exp(-e.deltaY * .0015), baseS * .45, baseS * 5);
  const r = cv.getBoundingClientRect(); view.s = ns; view.x = x - (e.clientX - r.left - W / 2) / ns; view.y = y - (e.clientY - r.top - H / 2) / ns; draw();
}, { passive: false });
function zoom(f) { view.s = clamp(view.s * f, baseS * .45, baseS * 5); draw(); }
function fit() { view.x = 0; view.y = 0; view.s = baseS; draw(); }

/* ---------- ขนาดจอ ---------- */
let fitted = false;
function resize() {
  const r = paper.getBoundingClientRect(); if (!r.width) return;
  DPR = Math.min(devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const old = baseS; baseS = clamp(Math.min(W / 250, H / 160), 1.25, 7);
  if (!fitted) { view.s = baseS; fitted = true; } else view.s *= baseS / old;
  render();
}
new ResizeObserver(resize).observe(paper);

/* ---------- ข้อความแนะนำ ---------- */
let tipT = 0;
function tip(t, ms = 2800) {
  const el = $("#tip"); clearTimeout(tipT);
  if (!t) { el.classList.remove("on"); return; }
  el.textContent = t; el.classList.add("on");
  if (ms) tipT = setTimeout(() => el.classList.remove("on"), ms);
}
const TOOL_TIP = {
  move: "ลากเครื่องมือเพื่อย้าย ลากปุ่มกลมเพื่อหมุน ลากที่ว่างเพื่อเลื่อนกระดาษ",
  line: "ลากเพื่อวาดเส้นตรง ลากชิดขอบไม้บรรทัด เส้นจะตรงตามขอบ",
  point: "แตะเพื่อทำจุด แตะบนโพรแทรกเตอร์จะได้จุดตรงองศาพอดี",
  pencil: "วาดอิสระ ถ้าลากชิดขอบไม้บรรทัดจะได้เส้นตรง",
  eraser: "แตะหรือลากผ่านเส้นหรือจุดที่ต้องการลบ"
};
function setTool(t, quiet) {
  tool = t; $$("#tools [data-tool]").forEach(b => b.classList.toggle("on", b.dataset.tool === t));
  if (!quiet) tip(TOOL_TIP[t]); hov = null; draw();
}
$$("#tools [data-tool]").forEach(b => b.onclick = () => setTool(b.dataset.tool));
$("#undoBtn").onclick = undo; $("#redoBtn").onclick = redo;
$("#clearBtn").onclick = () => { if (!D.pts.length && !D.segs.length && !D.arcs.length && !D.strokes.length) return; commit(() => { D = { pts: [], segs: [], arcs: [], strokes: [] }; }); tip("ล้างกระดาษแล้ว กดย้อนเพื่อเอากลับมา"); };
$("#zIn").onclick = () => zoom(1.25); $("#zOut").onclick = () => zoom(.8); $("#zFit").onclick = fit;

/* ---------- เปิดปิดเครื่องมือบนโต๊ะ ---------- */
const INST_TIP = {
  ruler: "ลากไม้บรรทัดเพื่อย้าย ลากปุ่มกลมสีฟ้าเพื่อหมุน ขีด 0 จะดูดเข้าหาจุด",
  prot: "วางจุดกึ่งกลางที่มุม ลากปุ่มส้มเพื่อหมุนให้เส้นฐานทับแขนมุม",
  comp: "ลากปลายเหล็กเพื่อย้าย ลากปลายดินสอเพื่อกาง ลากหัวสีชมพูเพื่อหมุนเขียนส่วนโค้ง"
};
function setInst(k, on, quiet) {
  INST[k].on = on; $(`#inst [data-i=${k}]`).classList.toggle("on", on);
  if (on && !quiet) tip(INST_TIP[k], 3600); draw();
}
$$("#inst button").forEach(b => b.onclick = () => setInst(b.dataset.i, !INST[b.dataset.i].on));

/* ---------- สี ---------- */
$("#colors").innerHTML = COLORS.map(([c, n], i) => `<button data-c="${c}" class="${i ? "" : "on"}" style="background:${c}" aria-label="สี${n}" title="สี${n}"></button>`).join("");
$$("#colors button").forEach(b => b.onclick = () => { color = b.dataset.c; $$("#colors button").forEach(x => x.classList.toggle("on", x === b)); draw(); });

/* ---------- ทำให้ดู ---------- */
const demo = { busy: false, q: [], stop: false, gen: 0 };
const DUR = 650;
function tweenInst(o, to, dur = DUR) {
  const from = { x: o.x, y: o.y, a: o.a, r: o.r };
  const da = to.a == null ? 0 : angDiff(o.a, to.a);
  return { dur: hyp((to.x ?? o.x) - o.x, (to.y ?? o.y) - o.y) < .01 && Math.abs(da) < 1e-3 && (to.r == null || Math.abs(to.r - o.r) < .01) ? 1 : dur,
    step: t => { const e = ease(t); if (to.x != null) { o.x = from.x + (to.x - from.x) * e; o.y = from.y + (to.y - from.y) * e; } o.a = from.a + da * e; if (to.r != null) o.r = from.r + (to.r - from.r) * e; } };
}
const OPS = {
  use: list => ({ dur: 1, step: () => {}, end: () => { for (const k of ["ruler", "prot", "comp"]) setInst(k, list.includes(k), true); } }),
  comp: ([x, y, r, a]) => { if (!comp.on) setInst("comp", true, true); return tweenInst(comp, { x, y, r, a: a * D2R }, 800); },
  ruler: ([x1, y1, x2, y2]) => { if (!ruler.on) setInst("ruler", true, true); const a = Math.atan2(y2 - y1, x2 - x1); return tweenInst(ruler, { x: x1 - Math.cos(a) * 4, y: y1 - Math.sin(a) * 4, a }, 800); },
  prot: ([x, y, a]) => { if (!prot.on) setInst("prot", true, true); return tweenInst(prot, { x, y, a: a * D2R }, 800); },
  sweep: to => {
    const from = comp.a, sw = angDiff(from, to * D2R); live = { arc: { cx: comp.x, cy: comp.y, r: comp.r, from, sw: 0 } };
    return { dur: clamp(Math.abs(sw) * 650, 450, 1600), step: t => { const s = sw * ease(t); comp.a = from + s; live.arc.sw = s; },
      end: () => { live = null; commit(() => addArc(comp.x, comp.y, comp.r, from, sw)); } };
  },
  line: ([x1, y1, x2, y2]) => { live = { seg: [x1, y1, x1, y1] };
    return { dur: clamp(hyp(x2 - x1, y2 - y1) * 9, 450, 1300), step: t => { const e = ease(t); live.seg = [x1, y1, x1 + (x2 - x1) * e, y1 + (y2 - y1) * e]; pills = [[(x1 + live.seg[2]) / 2, (y1 + live.seg[3]) / 2, cm(hyp(x2 - x1, y2 - y1) * e), "rgba(47,111,222,.92)"]]; },
      end: () => { live = null; pills = []; commit(() => addSeg(x1, y1, x2, y2)); } }; },
  point: ([x, y, l, ld]) => ({ dur: 380, step: t => { pills = t < 1 ? [[x, y - 9, l, "rgba(255,79,139,.95)"]] : []; }, end: () => { pills = []; commit(() => addPt(x, y, l, ld)); } }),
  hi: d => ({ dur: 900, step: () => { protHi = d; }, end: () => {} }),
  unhi: () => ({ dur: 1, step: () => { protHi = null; } }),
  wait: ms => ({ dur: ms, step: () => {} }),
  say: t => ({ dur: 1, step: () => {}, end: () => tip(t, 3200) })
};
function play(ops, done) {
  demo.busy = true; demo.stop = false; demo.q = ops.slice(); demo.done = done; demo.gen++; syncGuide(); nextOp(demo.gen);
}
function nextOp(g) {
  if (g !== demo.gen) return;
  if (!demo.q.length) { demo.busy = false; const d = demo.done; demo.done = null; syncGuide(); d && d(); draw(); return; }
  const [name, arg] = demo.q.shift(), op = OPS[name](arg);
  if (demo.stop) { op.step(1); op.end && op.end(); return nextOp(g); }
  const t0 = performance.now();
  const f = now => {
    if (g !== demo.gen) return;
    const t = demo.stop ? 1 : clamp((now - t0) / op.dur, 0, 1); op.step(t); draw();
    if (t < 1) requestAnimationFrame(f); else { op.end && op.end(); setTimeout(() => nextOp(g), demo.stop ? 0 : 160); }
  };
  requestAnimationFrame(f);
}

/* ---------- งานสร้างตามขั้นตอน ---------- */
const P = (r, deg, x = 0, y = 0) => [x + r * Math.cos(deg * D2R), y + r * Math.sin(deg * D2R)];
const TASKS = [
  { t: "คัดลอกส่วนของเส้นตรง", s: "CD = AB",
    setup() { addSeg(-80, -35, -30, -35); addPt(-80, -35, "A", -135); addPt(-30, -35, "B", -45); addSeg(-60, 30, 80, 30); addPt(-60, 30, "C", 135); },
    steps: [
      ["วางปลายเหล็กวงเวียนที่จุด A แล้วกางดินสอไปแตะจุด B", ["comp"], [["comp", [-80, -35, 50, 0]], ["say", "รัศมีวงเวียนตอนนี้ยาวเท่ากับ AB"]]],
      ["ยกวงเวียนไปวางปลายเหล็กที่จุด C แล้วหมุนเขียนส่วนโค้งตัดเส้น", ["comp"], [["comp", [-60, 30, 50, -28]], ["sweep", 28]]],
      ["ทำจุด D ตรงที่ส่วนโค้งตัดเส้น จะได้ CD ยาวเท่ากับ AB", [], [["point", [-10, 30, "D", 45]], ["say", "CD ยาว 5 ซม. เท่ากับ AB"]]]
    ] },
  { t: "แบ่งครึ่งส่วนของเส้นตรง", s: "จุดกึ่งกลาง",
    setup() { addSeg(-45, 10, 45, 10); addPt(-45, 10, "A", 180); addPt(45, 10, "B", 0); },
    steps: [
      ["กางวงเวียนให้กว้างเกินครึ่งหนึ่งของ AB วางปลายเหล็กที่ A เขียนส่วนโค้งด้านบนและด้านล่าง", ["comp"], [["comp", [-45, 10, 60, -56]], ["sweep", -26], ["comp", [-45, 10, 60, 26]], ["sweep", 56]]],
      ["ใช้รัศมีเดิม ย้ายปลายเหล็กไปที่ B เขียนส่วนโค้งตัดกับส่วนโค้งเดิมทั้งบนและล่าง", ["comp"], [["comp", [45, 10, 60, -154]], ["sweep", -124], ["comp", [45, 10, 60, 124]], ["sweep", 154]]],
      ["วางไม้บรรทัดผ่านจุดตัดทั้งสอง แล้วลากเส้นตรง", ["ruler"], [["ruler", [0, -44, 0, 64]], ["line", [0, -40, 0, 60]]]],
      ["ทำจุด M ที่เส้นนี้ตัด AB จะได้ AM ยาวเท่ากับ MB", [], [["use", []], ["point", [0, 10, "M", 135]], ["say", "เส้นนี้แบ่งครึ่ง AB และตั้งฉากกับ AB ด้วย"]]]
    ] },
  { t: "สร้างเส้นตั้งฉาก", s: "ที่จุดบนเส้นตรง",
    setup() { addSeg(-90, 35, 90, 35); addPt(0, 35, "P", 135); },
    steps: [
      ["วางปลายเหล็กที่ P เขียนส่วนโค้งตัดเส้นทั้งสองข้าง ได้จุด C และ D", ["comp"], [["comp", [0, 35, 35, -16]], ["sweep", 16], ["comp", [0, 35, 35, 164]], ["sweep", 196], ["point", [-35, 35, "C", 135]], ["point", [35, 35, "D", 45]]]],
      ["กางวงเวียนให้กว้างขึ้น วางที่ C และ D เขียนส่วนโค้งตัดกันด้านบน ได้จุด E", ["comp"], [["comp", [-35, 35, 55, -65]], ["sweep", -37], ["comp", [35, 35, 55, -143]], ["sweep", -115], ["point", [0, 35 - Math.sqrt(55 * 55 - 35 * 35), "E", -90]]]],
      ["ใช้ไม้บรรทัดลากเส้นจาก P ผ่าน E จะได้ PE ตั้งฉากกับเส้นตรง", ["ruler"], [["ruler", [0, 40, 0, -60]], ["line", [0, 35, 0, -55]], ["use", []], ["say", "มุม EPD กาง 90° พอดี"]]]
    ] },
  { t: "สร้างมุม 60°", s: "ด้วยวงเวียน",
    setup() { addSeg(-60, 40, 80, 40); addPt(-60, 40, "A", 180); addPt(60, 40, "B", 90); },
    steps: [
      ["วางปลายเหล็กที่ A เขียนส่วนโค้งยาวตัด AB ได้จุด C", ["comp"], [["comp", [-60, 40, 60, 8]], ["sweep", -78], ["point", [0, 40, "C", 90]]]],
      ["ใช้รัศมีเดิม วางปลายเหล็กที่ C เขียนส่วนโค้งตัดส่วนโค้งแรก ได้จุด D", ["comp"], [["comp", [0, 40, 60, -136]], ["sweep", -104], ["point", [...P(60, -60, -60, 40), "D", -45]]]],
      ["ลากเส้นจาก A ผ่าน D จะได้มุม DAB กาง 60°", ["ruler"], [["ruler", [...P(118, -60, -60, 40), -60, 40]], ["line", [-60, 40, ...P(112, -60, -60, 40)]], ["use", ["prot"]], ["prot", [-60, 40, 0]], ["hi", 60], ["wait", 1200], ["unhi"], ["say", "วัดด้วยโพรแทรกเตอร์ได้ 60° จริง"]]]
    ] },
  { t: "แบ่งครึ่งมุม", s: "มุมสองข้างเท่ากัน",
    setup() { addSeg(-60, 45, 80, 45); addSeg(-60, 45, ...P(115, -70, -60, 45)); addPt(-60, 45, "A", 180); addPt(55, 45, "B", 90); addPt(...P(98, -70, -60, 45), "C", 180); },
    steps: [
      ["วางปลายเหล็กที่ A เขียนส่วนโค้งตัดแขนทั้งสองของมุม ได้จุด D และ E", ["comp"], [["comp", [-60, 45, 50, 10]], ["sweep", -80], ["point", [-10, 45, "D", 90]], ["point", [...P(50, -70, -60, 45), "E", 180]]]],
      ["วางปลายเหล็กที่ D และ E เขียนส่วนโค้งตัดกันภายในมุม ได้จุด F", ["comp"], [["comp", [-10, 45, 50, -84]], ["sweep", -56], ["comp", [...P(50, -70, -60, 45), 50, -14]], ["sweep", 14], ["point", [-10 + 50 * Math.cos(-70 * D2R), 45 + 50 * Math.sin(-70 * D2R), "F", -45]]]],
      ["ลากเส้นจาก A ผ่าน F จะได้มุมสองมุมเท่ากัน มุมละ 35°", ["ruler"], [["ruler", [-60, 45, ...P(125, -35, -60, 45)]], ["line", [-60, 45, ...P(118, -35, -60, 45)]], ["use", []], ["say", "มุม BAF และมุม FAC กางมุมละ 35°"]]]
    ] },
  { t: "สามเหลี่ยมด้านเท่า", s: "ด้านยาวเท่ากันทุกด้าน",
    setup() { addSeg(-40, 40, 40, 40); addPt(-40, 40, "A", 180); addPt(40, 40, "B", 0); },
    steps: [
      ["กางวงเวียนยาวเท่ากับ AB วางปลายเหล็กที่ A เขียนส่วนโค้งด้านบน", ["comp"], [["comp", [-40, 40, 80, 0]], ["comp", [-40, 40, 80, -76]], ["sweep", -44]]],
      ["ใช้รัศมีเดิม วางที่ B เขียนส่วนโค้งตัดกัน ได้จุด C", ["comp"], [["comp", [40, 40, 80, -136]], ["sweep", -104], ["point", [0, 40 - 80 * Math.sin(60 * D2R), "C", -90]]]],
      ["ลากเส้น AC และ BC จะได้สามเหลี่ยมด้านเท่า", ["ruler"], [["ruler", [0, 40 - 69.28, -40, 40]], ["line", [-40, 40, 0, 40 - 69.28]], ["ruler", [40, 40, 0, 40 - 69.28]], ["line", [40, 40, 0, 40 - 69.28]], ["use", []], ["say", "ทุกด้านยาว 8 ซม. ทุกมุมกาง 60°"]]]
    ] },
  { t: "สร้างมุม 50°", s: "ด้วยโพรแทรกเตอร์",
    setup() { addSeg(-50, 45, 90, 45); addPt(-50, 45, "A", 180); addPt(60, 45, "B", 90); },
    steps: [
      ["วางจุดกึ่งกลางโพรแทรกเตอร์ที่ A ให้เส้นฐานทับ AB", ["prot"], [["prot", [-50, 45, 0]]]],
      ["นับจาก 0 ทางด้าน B ไปจนถึง 50 แล้วทำจุด C ที่ขอบ", ["prot"], [["hi", 50], ["point", [...P(PR, -50, -50, 45), "C", -50]], ["unhi"]]],
      ["ยกโพรแทรกเตอร์ออก ใช้ไม้บรรทัดลากเส้นจาก A ผ่าน C จะได้มุม CAB กาง 50°", ["ruler"], [["use", ["ruler"]], ["ruler", [...P(118, -50, -50, 45), -50, 45]], ["line", [-50, 45, ...P(110, -50, -50, 45)]], ["use", []]]]
    ] }
];
const POSE = { ruler: { x: -100, y: 58, a: 0 }, prot: { x: 72, y: -40, a: 0 }, comp: { x: 85, y: 10, r: 30, a: -20 * D2R } };
let task = null, cur = 0, done = -1;

$("#tasks").innerHTML = `<button class="free on" data-t="-1"><i>✎</i><span>กระดาษเปล่า</span><small>วาดเองอิสระ</small></button>` +
  TASKS.map((t, i) => `<button data-t="${i}"><i>${i + 1}</i><span>${t.t}</span><small>${t.s}</small></button>`).join("");
$$("#tasks button").forEach(b => b.onclick = () => openTask(+b.dataset.t));
function openTask(i) {
  demo.gen++; demo.q = []; demo.busy = false; demo.done = null; live = null; pills = []; protHi = null; clearTimeout(allT);
  $$("#tasks button").forEach(b => b.classList.toggle("on", +b.dataset.t === i));
  if (i < 0) {
    task = null; $("#guide").hidden = true;
    Object.assign(ruler, { x: -95, y: 35, a: 0 }); Object.assign(prot, { x: -45, y: 12, a: 0 }); Object.assign(comp, { x: 55, y: 22, r: 45, a: -15 * D2R });
    ["ruler", "prot", "comp"].forEach(k => setInst(k, true, true));
    D = { pts: [], segs: [], arcs: [], strokes: [] }; hist = []; fut = []; fit(); changed(); return;
  }
  task = TASKS[i]; cur = 0; done = -1;
  D = { pts: [], segs: [], arcs: [], strokes: [] }; const c0 = color; color = COLORS[0][0]; task.setup(); color = c0;
  hist = []; fut = []; protHi = null;
  ["ruler", "prot", "comp"].forEach(k => { Object.assign(INST[k], POSE[k]); setInst(k, false, true); });
  $("#gTitle").textContent = task.t;
  $("#gSteps").innerHTML = task.steps.map((s, j) => `<li data-j="${j}">${s[0]}</li>`).join("");
  $$("#gSteps li").forEach(li => li.onclick = () => { if (!demo.busy) goStep(+li.dataset.j); });
  $("#guide").hidden = false; fit(); changed(); goStep(0);
  if (matchMedia("(max-width:1000px)").matches) $("#desk").scrollIntoView({ behavior: "smooth", block: "start" });
}
function goStep(j) {
  cur = clamp(j, 0, task.steps.length - 1);
  const use = task.steps[cur][1];
  for (const k of ["ruler", "prot", "comp"]) if (use.length) setInst(k, use.includes(k), true);
  syncGuide();
}
function syncGuide() {
  if (!task) return;
  $$("#gSteps li").forEach((li, j) => { li.classList.toggle("cur", j === cur); li.classList.toggle("done", j <= done && j !== cur); });
  const b = $("#gShow"), last = cur >= task.steps.length - 1;
  b.classList.toggle("busy", demo.busy);
  b.innerHTML = demo.busy ? '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>ข้ามไปเลย' : '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7Z"/></svg>ทำให้ดู';
  $("#gPrev").disabled = demo.busy || cur === 0; $("#gNext").disabled = demo.busy || last;
  $("#gAll").disabled = demo.busy; $("#gReset").disabled = demo.busy;
}
function showStep(then) {
  const j = cur;
  play(task.steps[j][2], () => { done = Math.max(done, j); if (j < task.steps.length - 1) goStep(j + 1); else { syncGuide(); tip("สร้างเสร็จแล้ว ลองทำเองอีกครั้งได้ที่ปุ่มเริ่มข้อนี้ใหม่", 3600); } then && then(); });
}
$("#gShow").onclick = () => { if (demo.busy) { demo.stop = true; return; } showStep(); };
$("#gNext").onclick = () => { done = Math.max(done, cur); goStep(cur + 1); };
$("#gPrev").onclick = () => goStep(cur - 1);
let allT = 0;
$("#gAll").onclick = () => { const t0 = task, run = () => { if (task !== t0) return; const j = cur; showStep(() => { if (j < task.steps.length - 1 && cur > j && !demo.stop) allT = setTimeout(run, 250); }); }; run(); };
$("#gReset").onclick = () => openTask(TASKS.indexOf(task));
$("#gClose").onclick = () => openTask(-1);

/* ---------- บันทึกภาพ เต็มจอ ปุ่มลัด ---------- */
$("#saveBtn").onclick = () => {
  render(true);
  const a = document.createElement("a"); a.download = "construction.png"; a.href = cv.toDataURL("image/png"); a.click();
  render(); tip("บันทึกภาพแล้ว");
};
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function fs() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
}
if (fsOK) $("#fsBtn").onclick = fs; else $("#fsBtn").hidden = true;
$("#keysTop").onclick = () => window.KPKeys && KPKeys.open();
const K = window.KPKeys;
if (K) K.init([
  ["เครื่องมือวาด", [["V", "จับเครื่องมือและเลื่อนกระดาษ"], ["L", "เส้นตรง"], ["O", "ทำจุด"], ["P", "ดินสอ"], ["E", "ยางลบ"], ["Mod Z", "ย้อนกลับ"], ["Mod Shift Z / Mod Y", "ทำซ้ำ"]]],
  ["เครื่องมือบนโต๊ะ", [["1", "เปิดปิดไม้บรรทัด"], ["2", "เปิดปิดโพรแทรกเตอร์"], ["3", "เปิดปิดวงเวียน"], ["+ / −", "ขยายหรือย่อ"], ["0", "กลับกึ่งกลาง"], ["F", "เต็มจอ"], ["?", "เปิดหน้าปุ่มลัดนี้"]]]
]);
addEventListener("keydown", e => {
  if (K && (K.isOpen() || K.typing())) return;
  if ((e.metaKey || e.ctrlKey) && (e.code === "KeyZ" || e.code === "KeyY")) { e.preventDefault(); (e.shiftKey || e.code === "KeyY") ? redo() : undo(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const T = { KeyV: "move", KeyL: "line", KeyO: "point", KeyP: "pencil", KeyE: "eraser" }[e.code];
  const I = { Digit1: "ruler", Digit2: "prot", Digit3: "comp", Numpad1: "ruler", Numpad2: "prot", Numpad3: "comp" }[e.code];
  if (T) setTool(T);
  else if (I) setInst(I, !INST[I].on);
  else if (e.key === "+" || e.key === "=") zoom(1.25);
  else if (e.key === "-" || e.key === "_") zoom(.8);
  else if (e.code === "Digit0" || e.code === "Numpad0") fit();
  else if (e.code === "KeyF" && fsOK) fs();
  else if (e.key === "Escape" && drag) cancelDrag();
});

updBtns();
if (document.fonts) Promise.all(['600 16px "bn"', '600 16px "px"', '400 16px "px"'].map(f => document.fonts.load(f))).then(draw, draw);
setTimeout(() => tip(INST_TIP.comp, 4200), 600);
window.__con = { D: () => D, ruler, prot, comp, openTask, view, play, demo, TASKS, setTool, get cur() { return cur; }, get fin() { return task && done >= task.steps.length - 1; } };
})();
