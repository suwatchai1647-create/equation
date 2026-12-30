/* ตาชั่งสมการ ร้านค้าปริศนา · คลังสื่อการสอน
   ถุงปริศนาแทน x ตุ้มแทน 1 ลูกโป่งแทน −1 ทำเหมือนกันทั้งสองข้าง ตาชั่งก็ยังสมดุล */
(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const NAME = { x: "ถุงปริศนา x ", one: "ตุ้ม 1 ", neg: "ลูกโป่ง −1 " };
const SIDE = { L: "ซ้าย", R: "ขวา" };
const MAX = 24;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

let mode = "solve", level = +(store.get("kp-bal-lv") || 1), neg = store.get("kp-bal-neg") === "1";
let X = 3, showX = false, both = true, k = 2, guess = 1;
let L = { x: 0, one: 0, neg: 0 }, R = { x: 0, one: 0, neg: 0 }, start = null;
let steps = [], undo = [], busy = false, solved = false, prev = { L: {}, R: {} };
const S = s => (s === "L" ? L : R);
const W = s => s.x * X + s.one - s.neg;

/* ---------- สมการ ---------- */
function sideHTML(s) {
  const p = [], c = s.one - s.neg;
  if (s.x) p.push(`<span class="tx">${s.x === 1 ? "" : s.x}<i class="v">x</i></span>`);
  if (c > 0) p.push(p.length ? `<span class="op">+</span><span>${c}</span>` : `<span>${c}</span>`);
  if (c < 0) p.push(p.length ? `<span class="op">−</span><span class="tn">${-c}</span>` : `<span class="tn">−${-c}</span>`);
  return p.length ? p.join("") : "<span>0</span>";
}
function sideTxt(s) {
  const c = s.one - s.neg; let t = s.x ? (s.x === 1 ? "x" : s.x + "x") : "";
  if (c > 0) t += t ? " + " + c : c; else if (c < 0) t += t ? " − " + -c : "−" + -c;
  return t || "0";
}
const balanced = () => W(L) === W(R);
const eqTxt = () => `${sideTxt(L)} ${balanced() ? "=" : "≠"} ${sideTxt(R)}`;

/* ---------- ขนาดตาชั่งตามจอ ---------- */
let geo = { L: 220, pw: 220, ph: 220, it: 34 };
function layout() {
  const w = $("#stage").clientWidth, sc = $("#scale");
  const it = w < 430 ? 22 : w < 620 ? 27 : w < 900 ? 34 : 40;
  const Lh = Math.max(100, Math.min(250, w * (w < 620 ? .3 : .29))), pw = Math.max(128, Math.min(240, w * (w < 620 ? .4 : .35)));
  const ph = Math.round(it * 6.4);
  geo = { L: Lh, pw, ph, it };
  sc.style.setProperty("--L", Lh + "px"); sc.style.setProperty("--pw", pw + "px"); sc.style.setProperty("--ph", ph + "px"); sc.style.setProperty("--it", it + "px");
  sc.style.setProperty("--sh", Math.round(92 + ph + Lh * .26 + 46) + "px");
  tilt();
}
function tilt() {
  const d = W(R) - W(L), th = 14 * Math.tanh(d / 4), r = th * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  $("#beam").style.setProperty("--th", th + "deg");
  $("#panL").style.setProperty("--bx", -geo.L * c + "px"); $("#panL").style.setProperty("--by", -geo.L * s + "px");
  $("#panR").style.setProperty("--bx", geo.L * c + "px"); $("#panR").style.setProperty("--by", geo.L * s + "px");
  const ok = d === 0;
  $("#face").classList.toggle("sad", !ok);
  $("#mouth").setAttribute("d", ok ? "M-7 6 Q0 13 7 6" : "M-6 10 Q0 5 6 10");
}

/* ---------- วาดของบนจาน ---------- */
function itemHTML(t, cls) {
  if (t === "x") return `<b class="it bag${cls}" data-t="x"><i>${solved ? X : '<span class="v">x</span>'}${showX && mode === "build" && !solved ? `<small>${X}</small>` : ""}</i></b>`;
  if (t === "one") return `<b class="it one${cls}" data-t="one"><i>1</i></b>`;
  return `<b class="it neg${cls}" data-t="neg"><i>−1</i></b>`;
}
function render() {
  for (const s of ["L", "R"]) {
    const o = S(s), p = prev[s], pan = s === "L" ? $("#panL") : $("#panR");
    let h = "";
    for (let i = 0; i < o.x; i++) h += itemHTML("x", (i >= (p.x || 0) ? " pop" : "") + (solved ? " open" : ""));
    for (let i = 0; i < o.one; i++) h += itemHTML("one", i >= (p.one || 0) ? " pop" : "");
    pan.querySelector(".items").innerHTML = h;
    let b = "";
    for (let i = 0; i < o.neg; i++) b += itemHTML("neg", i >= (p.neg || 0) ? " pop" : "");
    pan.querySelector(".balloons").innerHTML = b;
    prev[s] = { ...o };
    // จานแน่นเกินไป ย่อของให้พอดี ไม่ล้นขึ้นไปถึงตะขอ
    const n = o.x + o.one, room = geo.pw - 20, rows = Math.max(3, Math.floor(geo.ph * .62 / (geo.it * 1.25)));
    let it = geo.it;
    while (it > 14 && Math.ceil(n / Math.max(1, Math.floor(room / (it + 3)))) > rows) it -= 1;
    pan.style.setProperty("--it", it + "px");
  }
  const ok = balanced();
  $("#eq").innerHTML = `${sideHTML(L)}<span class="rel${ok ? "" : " bad"}">${ok ? "=" : "≠"}</span>${sideHTML(R)}`;
  const st = $("#status");
  st.textContent = ok ? (solved ? "แก้สมการสำเร็จ" : "ตาชั่งสมดุล") : `ตาชั่งเอียง ข้าง${W(L) > W(R) ? "ซ้าย" : "ขวา"}หนักกว่า`;
  st.classList.toggle("bad", !ok);
  tilt(); renderSteps(); renderTry();
  $("#undoBtn").disabled = !undo.length;
}
function renderSteps() {
  $("#steps").innerHTML = steps.map((s, i) => `<li class="${i === 0 ? "start" : ""}${s.bad ? " bad" : ""}"><span>${s.t}</span><b>${s.e}</b></li>`).join("");
  const el = $("#steps"); el.scrollTop = el.scrollHeight;
}
function renderTry() {
  const g = guess, v = s => s.x * g + s.one - s.neg;
  const ex = s => { const c = s.one - s.neg; let t = s.x ? (s.x === 1 ? `${g}` : `${s.x}×${g}`) : ""; if (c > 0) t += t ? ` + ${c}` : c; else if (c < 0) t += t ? ` − ${-c}` : `−${-c}`; return t || "0"; };
  const a = v(L), b = v(R), sl = ex(L), sr = ex(R);
  $("#tryOut").innerHTML = `<div><span>ซ้าย ${sl === String(a) ? a : `${sl} = ${a}`}</span></div><div><span>ขวา ${sr === String(b) ? b : `${sr} = ${b}`}</span><em class="${a === b ? "ok" : "no"}">${a === b ? "เท่ากัน" : "ไม่เท่ากัน"}</em></div>`;
}

/* ---------- บันทึกขั้นตอนและย้อนกลับ ---------- */
const snap = () => ({ L: { ...L }, R: { ...R }, steps: steps.slice(), solved });
function save() { undo.push(snap()); if (undo.length > 80) undo.shift(); }
function log(t) { steps.push({ t, e: eqTxt(), bad: !balanced() }); }
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("show"), 2400); }
function shake(s) { const p = s === "L" ? $("#panL") : $("#panR"); p.classList.remove("shake"); void p.offsetWidth; p.classList.add("shake"); }
const count = s => s.x + s.one + s.neg;

/* ---------- การกระทำ ---------- */
function lastEl(s, t) { const p = s === "L" ? $("#panL") : $("#panR"); const all = p.querySelectorAll(`.it[data-t="${t}"]:not(.bye)`); return all[all.length - 1]; }
function remove(s, t) {
  if (busy || solved) return;
  const sides = both ? ["L", "R"] : [s];
  const miss = sides.find(q => !S(q)[t]);
  if (miss) { shake(miss); toast(`ข้าง${SIDE[miss]}ไม่มี${NAME[t]} ให้เอาออกพร้อมกัน`); return; }
  save(); busy = true;
  sides.forEach(q => { const el = lastEl(q, t); if (el) el.classList.add("bye"); });
  setTimeout(() => {
    sides.forEach(q => S(q)[t]--);
    log(both ? `เอา${NAME[t]}ออกทั้งสองข้าง` : `เอา${NAME[t]}ออกเฉพาะข้าง${SIDE[s]}`);
    busy = false; render(); after();
  }, 330);
}
function add(s, t) {
  if (busy || solved) return;
  const sides = s ? [s] : ["L", "R"];
  const full = sides.find(q => count(S(q)) >= MAX);
  if (full) { shake(full); toast(`จาน${SIDE[full]}เต็มแล้ว`); return; }
  save();
  sides.forEach(q => S(q)[t]++);
  log(sides.length === 2 ? `ใส่${NAME[t]}ทั้งสองข้าง` : `ใส่${NAME[t]}เฉพาะข้าง${SIDE[s]}`);
  render(); after();
}
function divide() {
  if (busy || solved) return;
  const vals = [L.x, L.one, L.neg, R.x, R.one, R.neg];
  if (vals.every(v => v === 0)) return;
  if (vals.some(v => v % k)) {
    const bad = ["L", "R"].find(q => ["x", "one", "neg"].some(t => S(q)[t] % k)) || "L";
    shake(bad); toast(`ของบนจาน${SIDE[bad]}แบ่งเป็น ${k} กองเท่าๆ กันไม่ได้`); return;
  }
  save(); busy = true;
  ["L", "R"].forEach(q => {
    const p = q === "L" ? $("#panL") : $("#panR");
    ["x", "one", "neg"].forEach(t => { const els = [...p.querySelectorAll(`.it[data-t="${t}"]`)]; const keep = els.length / k; els.forEach((el, i) => { if (i >= keep) el.classList.add("dim"); }); });
  });
  setTimeout(() => {
    ["L", "R"].forEach(q => ["x", "one", "neg"].forEach(t => { S(q)[t] /= k; prev[q][t] = S(q)[t]; }));
    log(`แบ่งทั้งสองข้างเป็น ${k} ส่วนเท่ากัน เก็บไว้ 1 ส่วน (หารด้วย ${k})`);
    busy = false; render(); after();
  }, 520);
}
// ตุ้ม 1 กับลูกโป่ง −1 บนจานเดียวกันหักล้างกันเป็นศูนย์
function after() {
  const pairs = ["L", "R"].filter(q => S(q).one && S(q).neg);
  if (!pairs.length) { checkWin(); return; }
  busy = true;
  setTimeout(() => {
    pairs.forEach(q => {
      const o = S(q), m = Math.min(o.one, o.neg), p = q === "L" ? $("#panL") : $("#panR");
      const ones = [...p.querySelectorAll('.it[data-t="one"]')].slice(-m), negs = [...p.querySelectorAll('.it[data-t="neg"]')].slice(-m);
      [...ones, ...negs].forEach(el => el.classList.add("zap"));
    });
    setTimeout(() => {
      pairs.forEach(q => { const o = S(q), m = Math.min(o.one, o.neg); o.one -= m; o.neg -= m; });
      steps.push({ t: "ตุ้ม 1 กับลูกโป่ง −1 หักล้างกันเป็น 0", e: eqTxt(), bad: !balanced() });
      busy = false; render(); checkWin();
    }, 520);
  }, 380);
}
function checkWin() {
  if (!balanced() || solved) return;
  const lone = (a, b) => a.x === 1 && a.one === 0 && a.neg === 0 && b.x === 0;
  if (!(lone(L, R) || lone(R, L))) return;
  if (mode === "build" && !start) return;
  solved = true; render(); win();
}
function win() {
  const s0 = start, sub = s => { const c = s.one - s.neg; let t = s.x ? (s.x === 1 ? `${X}` : `${s.x}(${X})`) : ""; if (c > 0) t += t ? ` + ${c}` : c; else if (c < 0) t += t ? ` − ${-c}` : `−${-c}`; return t || "0"; };
  const moves = steps.filter(s => !/หักล้าง/.test(s.t)).length - 1;
  const el = $("#win");
  el.innerHTML = `<h2>เก่งมาก เปิดถุงแล้ว</h2><div class="ans">x = ${X}</div>
    <p>ตรวจคำตอบ แทนค่า x = ${X} ในโจทย์</p>
    <div class="chk">${sub(s0.L)} = ${W(s0.L)} &nbsp;และ&nbsp; ${sub(s0.R)} = ${W(s0.R)} <b>✓</b></div>
    <p>ใช้ไป ${moves} ขั้นตอน</p>
    <div class="acts">${mode === "solve" ? '<button class="btn main" data-w="new">ข้อต่อไป</button>' : ""}<button class="btn" data-w="close">ดูตาชั่ง</button></div>`;
  el.hidden = false;
  el.querySelectorAll("button").forEach(b => b.onclick = () => { el.hidden = true; if (b.dataset.w === "new") newProblem(); });
  const cf = document.createElement("div"); cf.className = "confetti";
  const C = ["#ff7aa8", "#ffc94d", "#38c7a5", "#7fb6ff", "#b28cff", "#ff9a52"];
  for (let i = 0; i < 60; i++) cf.innerHTML += `<i style="left:${Math.random() * 100}%;background:${C[i % C.length]};animation-delay:${Math.random() * .6}s;animation-duration:${1.4 + Math.random()}s"></i>`;
  $("#stage").appendChild(cf); setTimeout(() => cf.remove(), 3000);
}

/* ---------- โจทย์ ---------- */
function gen() {
  let l, r, x;
  for (let tries = 0; tries < 200; tries++) {
    x = rnd(1, level === 1 ? 9 : 6);
    if (level === 1) {
      const b = rnd(1, 9);
      l = { x: 1, one: 0, neg: 0 }; r = { x: 0, one: 0, neg: 0 };
      if (neg && Math.random() < .7) l.neg = b; else l.one = b;
    } else if (level === 2) {
      const a = rnd(2, 4), b = rnd(0, 8);
      l = { x: a, one: 0, neg: 0 }; r = { x: 0, one: 0, neg: 0 };
      if (neg && b && Math.random() < .7) l.neg = b; else l.one = b;
    } else {
      const a = rnd(2, 4), c = rnd(1, a - 1), b = rnd(0, 6);
      l = { x: a, one: 0, neg: 0 }; r = { x: c, one: 0, neg: 0 };
      if (neg && b && Math.random() < .6) l.neg = b; else l.one = b;
    }
    const need = l.x * x + l.one - l.neg - r.x * x;
    if (need >= 0) r.one = need; else r.neg = -need;
    if (r.x === 0 && need === 0 && level < 3) continue;
    if (!neg && r.neg) continue;
    if (count(l) > 18 || count(r) > 20) continue;
    break;
  }
  if (Math.random() < .35) [l, r] = [r, l];
  return { l, r, x };
}
function begin(l, r, x) {
  L = { ...l }; R = { ...r }; X = x; solved = false; undo = []; prev = { L: {}, R: {} };
  start = { L: { ...L }, R: { ...R } };
  steps = [{ t: "โจทย์", e: eqTxt() }];
  $("#win").hidden = true; render();
}
function newProblem() { const p = gen(); begin(p.l, p.r, p.x); guess = 1; $("#gVal").textContent = guess; renderTry(); }
function resetProblem() {
  if (start) begin(start.L, start.R, X);
}

/* ---------- โหมดสร้างโจทย์ ---------- */
function setMode(m) {
  mode = m;
  $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === m));
  $$(".tabp").forEach(p => p.classList.toggle("on", p.dataset.tab === m));
  if (m === "build") {
    setBoth(false); $("#xVal").textContent = X;
    L = { x: 0, one: 0, neg: 0 }; R = { x: 0, one: 0, neg: 0 }; solved = false; undo = []; start = null; prev = { L: {}, R: {} };
    steps = []; $("#win").hidden = true; render();
    toast("ใส่ของลงจานซ้ายและขวาเพื่อสร้างสมการ แล้วกด เริ่มแก้โจทย์นี้");
  } else { setBoth(true); newProblem(); }
  syncBuildBtn();
}
function syncBuildBtn() {
  let b = $("#lockBtn");
  if (mode !== "build") { if (b) b.remove(); return; }
  if (!b) {
    b = document.createElement("button"); b.className = "btn main"; b.id = "lockBtn";
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7"/></svg>เริ่มแก้โจทย์นี้';
    $('.tabp[data-tab="build"]').appendChild(b);
    b.onclick = () => {
      if (!count(L) && !count(R)) { toast("ใส่ของบนตาชั่งก่อน"); return; }
      if (!L.x && !R.x) { toast("ต้องมีถุงปริศนา x อย่างน้อย 1 ถุง"); return; }
      if (!balanced()) { toast("ตาชั่งยังเอียงอยู่ ปรับให้สมดุลก่อนเริ่ม"); return; }
      showX = false; $("#xEye").setAttribute("aria-pressed", "false");
      begin(L, R, X); setBoth(true); toast("เริ่มแล้ว ช่วยกันหาว่าในถุงหนักเท่าไร");
    };
  }
}
function setBoth(v) {
  both = v; $("#bothTg").checked = v;
  $("#shelf").hidden = !v; $("#sides").hidden = v;
  $("#hint").textContent = v ? "แตะของบนจานเพื่อเอาออก ระบบจะเอาออกทั้งสองข้างพร้อมกัน" : "ทำทีละข้าง แตะของบนจานเพื่อเอาออกเฉพาะข้างนั้น สังเกตว่าตาชั่งเอียงไหม";
}

/* ---------- คำใบ้ ---------- */
function hint() {
  if (solved) { toast("แก้เสร็จแล้ว กดข้อใหม่ได้เลย"); return; }
  if (!balanced()) { toast("ตาชั่งเอียงอยู่ ลองกดย้อนกลับ แล้วทำเหมือนกันทั้งสองข้าง"); return; }
  const [a, b] = L.x >= R.x ? [L, R] : [R, L], side = a === L ? "ซ้าย" : "ขวา";
  if (!a.x) { toast("ยังไม่มีถุงปริศนา x บนตาชั่ง"); return; }
  if (b.x) { toast(`ทั้งสองข้างมีถุง x เอาถุง x ออกทั้งสองข้าง ${b.x} ถุง`); return; }
  if (a.one) { toast(b.one >= a.one || !b.neg ? `ข้าง${side}มีตุ้ม 1 อยู่ ${a.one} อัน เอาตุ้ม 1 ออกทั้งสองข้าง` : `ใส่ลูกโป่ง −1 ทั้งสองข้าง ${a.one} ลูก ให้หักล้างกับตุ้มข้าง${side}`); return; }
  if (a.neg) { toast(`ข้าง${side}มีลูกโป่ง −1 อยู่ ${a.neg} ลูก ใส่ตุ้ม 1 ทั้งสองข้าง ${a.neg} อัน ให้หักล้างกัน`); return; }
  if (a.x > 1) { toast(`มีถุง x ${a.x} ถุง แบ่งทั้งสองข้างเป็น ${a.x} ส่วนเท่ากัน`); k = a.x; $("#kVal").textContent = k; return; }
  toast("เหลือถุง x ถุงเดียวแล้ว");
}

/* ---------- ปุ่มต่างๆ ---------- */
["L", "R"].forEach(s => {
  const pan = s === "L" ? $("#panL") : $("#panR");
  pan.addEventListener("click", e => { const it = e.target.closest(".it"); if (it) remove(s, it.dataset.t); });
});
$$("#shelf .add").forEach(b => b.onclick = () => add(null, b.dataset.add));
$$(".addbar").forEach(bar => bar.querySelectorAll("button").forEach(b => b.onclick = () => add(bar.dataset.s, b.dataset.add)));
$("#divBtn").onclick = divide;
$("#undoBtn").onclick = () => { if (busy || !undo.length) return; const u = undo.pop(); L = u.L; R = u.R; steps = u.steps; solved = u.solved; $("#win").hidden = true; render(); };
$("#resetBtn").onclick = resetProblem;
$("#newBtn").onclick = newProblem;
$("#hintBtn").onclick = hint;
$("#bothTg").onchange = e => setBoth(e.target.checked);
$$("#tabs button").forEach(b => b.onclick = () => { if (b.dataset.tab !== mode) setMode(b.dataset.tab); });
function setLevel(v) { level = v; store.set("kp-bal-lv", v); $$("#lvSeg button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.lv === v)); }
$$("#lvSeg button").forEach(b => b.onclick = () => { setLevel(+b.dataset.lv); newProblem(); });
$("#negTg").checked = neg;
$("#negTg").onchange = e => { neg = e.target.checked; store.set("kp-bal-neg", neg ? "1" : "0"); newProblem(); };
function stepper(id, get, set, lo, hi) {
  $(id).querySelectorAll("button").forEach(b => b.onclick = () => set(Math.max(lo, Math.min(hi, get() + +b.dataset.d))));
}
stepper("#kStep", () => k, v => { k = v; $("#kVal").textContent = v; }, 2, 9);
stepper("#gStep", () => guess, v => { guess = v; $("#gVal").textContent = v; renderTry(); }, 0, 30);
stepper("#xStep", () => X, v => { if (mode === "build" && start) { toast("โจทย์เริ่มแล้ว ล้างตาชั่งเพื่อเปลี่ยนน้ำหนัก"); return; } X = v; $("#xVal").textContent = v; render(); }, 1, 12);
$("#xEye").onclick = () => { showX = !showX; $("#xEye").setAttribute("aria-pressed", showX); prev = { L: {}, R: {} }; render(); };
$("#clearBtn").onclick = () => { L = { x: 0, one: 0, neg: 0 }; R = { x: 0, one: 0, neg: 0 }; start = null; solved = false; undo = []; steps = []; prev = { L: {}, R: {} }; $("#win").hidden = true; setBoth(false); render(); };
$("#keysTop").onclick = () => window.KPKeys && KPKeys.open();

/* ---------- ปุ่มลัด ---------- */
const K = window.KPKeys;
if (K) K.init([
  ["ใส่และเอาออก", [["X", "ใส่ถุงปริศนา x"], ["1", "ใส่ตุ้ม 1"], ["B", "ใส่ลูกโป่ง −1"], ["Shift X", "เอาถุง x ออก"], ["Shift 1", "เอาตุ้ม 1 ออก"], ["Shift B", "เอาลูกโป่งออก"], ["D", "แบ่งทั้งสองข้าง"], ["← / →", "เลือกจานซ้ายหรือขวา เมื่อทำทีละข้าง"]]],
  ["ทั่วไป", [["T", "สลับทำสองข้างพร้อมกันหรือทีละข้าง"], ["H", "คำใบ้"], ["Mod Z / U", "ย้อนกลับ"], ["N", "ข้อใหม่"], ["R", "เริ่มข้อนี้ใหม่"], ["?", "เปิดหน้าปุ่มลัดนี้"]]]
]);
let side = "L";
addEventListener("keydown", e => {
  if (K && (K.isOpen() || K.typing())) return;
  if ((e.metaKey || e.ctrlKey) && e.code === "KeyZ") { e.preventDefault(); $("#undoBtn").click(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code, T = { KeyX: "x", Digit1: "one", Numpad1: "one", KeyB: "neg" }[c];
  if (T) { e.preventDefault(); if (e.shiftKey) remove(side, T); else add(both ? null : side, T); }
  else if (c === "ArrowLeft") side = "L";
  else if (c === "ArrowRight") side = "R";
  else if (c === "KeyD") divide();
  else if (c === "KeyT") setBoth(!both);
  else if (c === "KeyH") hint();
  else if (c === "KeyU") $("#undoBtn").click();
  else if (c === "KeyN" && mode === "solve") newProblem();
  else if (c === "KeyR") resetProblem();
});

addEventListener("resize", layout);
setLevel(level); layout(); newProblem();
window.__bal = { st: () => ({ L, R, X, solved, steps, both, mode }), begin, add, remove, divide, setBoth, setMode };
(document.fonts && document.fonts.ready || Promise.resolve()).then(layout);
})();
