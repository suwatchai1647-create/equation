/* ตาชั่งสมการ ร้านค้าปริศนา · คลังสื่อการสอน
   ของปริศนาแทน x ของหนัก 1 หน่วย ลูกโป่งแทน −1 ทำเหมือนกันทั้งสองข้าง ตาชั่งก็ยังสมดุล */
(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const SIDE = { L: "ซ้าย", R: "ขวา" };
const MAX = 24, XMAX = 20;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const SHOPS = window.SHOPS;

let tab = "solve", src = "rand", level = +(store.get("kp-bal-lv") || 1), neg = store.get("kp-bal-neg") === "1";
let shopK = SHOPS[store.get("kp-bal-shop")] ? store.get("kp-bal-shop") : "grocery", shop = SHOPS[shopK];
let X = 3, showX = false, both = true, k = 2, guess = 1, snd = store.get("kp-bal-snd") !== "0";
let L = { x: 0, one: 0, neg: 0 }, R = { x: 0, one: 0, neg: 0 }, start = null, opt = 0;
let steps = [], undo = [], busy = false, solved = false, prev = { L: {}, R: {} };
let stars = +(store.get("kp-bal-stars") || 0), streak = 0;
const S = s => (s === "L" ? L : R);
const W = s => s.x * X + s.one - s.neg;
const count = s => s.x + s.one + s.neg;
const NAME = t => t === "x" ? `${shop.xn} x ` : t === "one" ? `${shop.on} 1 ` : "ลูกโป่ง −1 ";

/* ---------- เสียง ---------- */
let AC = null;
function beep(seq, type = "sine", vol = .12) {
  if (!snd) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    let t = AC.currentTime;
    seq.forEach(([f, d, f2]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); t += d * .8;
    });
  } catch (e) {}
}
const SFX = {
  add: () => beep([[520, .09, 880]]),
  rm: () => beep([[700, .1, 300]], "triangle"),
  bad: () => beep([[220, .12], [180, .16]], "square", .05),
  ok: () => beep([[880, .08], [1175, .12]]),
  zap: () => beep([[1400, .06, 600]], "triangle", .08),
  div: () => beep([[660, .07], [520, .07], [440, .1]], "triangle"),
  win: () => beep([[523, .12], [659, .12], [784, .12], [1047, .28]], "triangle", .14)
};

/* ---------- พ่อค้าแมวพูด ---------- */
const MOUTH = { happy: "M34 53q3 3.6 6 0q3 3.6 6 0", oops: "M35 55q5-4 10 0", wow: "M37 52a3 3.4 0 1 0 6 0a3 3.4 0 1 0-6 0" };
function say(t, mood = "happy") {
  const b = $("#bubble"); b.textContent = t; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  $("#kMouth").setAttribute("d", MOUTH[mood] || MOUTH.happy);
  $("#keeper").classList.toggle("oops", mood === "oops");
}
const toast = t => say(t, "oops");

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
const wide = matchMedia("(min-width:1001px)");
function layout() {
  const st = $("#stage"), sc = $("#scale"), w = st.clientWidth;
  let it, Lh, pw, ph, py, sh;
  if (wide.matches) {
    const h = Math.max(320, st.clientHeight);
    it = Math.round(Math.max(28, Math.min(66, w / 19, h / 9.5)));
    Lh = Math.min(w * .3, 400); pw = Math.min(w * .38, it * 7.6);
    ph = Math.round(Math.min(it * 6.6, h * .62));
    py = Math.round(Math.max(64, Math.min(h * .26, h - ph - Lh * .25 - 50)));
    sh = h;
  } else {
    it = w < 430 ? 27 : w < 620 ? 31 : 38;
    Lh = Math.max(100, Math.min(250, w * (w < 620 ? .3 : .29))); pw = Math.max(128, Math.min(240, w * (w < 620 ? .4 : .35)));
    ph = Math.round(it * 6.4); py = 80; sh = Math.round(py + ph + Lh * .26 + 46);
  }
  geo = { L: Lh, pw, ph, it };
  const v = { "--L": Lh + "px", "--pw": pw + "px", "--ph": ph + "px", "--it": it + "px", "--py": py + "px", "--sh": sh + "px" };
  for (const n in v) sc.style.setProperty(n, v[n]);
  render(true);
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

/* ---------- วาดของ ---------- */
function itemHTML(t, cls) {
  if (t === "x") {
    const tag = solved ? X : (showX && tab === "build" && !start ? `x=${X}` : "x");
    return `<b class="it xi${cls}" data-t="x">${shop.x}<em class="tag${solved ? " open" : ""}">${tag}</em></b>`;
  }
  if (t === "one") return `<b class="it ui${cls}" data-t="one">${shop.one}${shop.oneTag ? '<em class="tag one">1</em>' : ""}</b>`;
  return `<b class="it neg${cls}" data-t="neg"><i>−1</i></b>`;
}
function applyShop() {
  $("#shop").style.setProperty("--aw", shop.aw);
  $("#signTxt").textContent = shop.sign;
  $$("[data-art=x]").forEach(e => e.innerHTML = shop.x);
  $$("[data-art=one]").forEach(e => e.innerHTML = shop.one);
  $$('[data-n="x"]').forEach(e => e.textContent = shop.xn + " x");
  $$('[data-n="one"]').forEach(e => e.textContent = shop.on + " 1");
  $$("#shopSeg button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === shopK));
  prev = { L: {}, R: {} };
}
function render(quiet) {
  for (const s of ["L", "R"]) {
    const o = S(s), p = prev[s], pan = s === "L" ? $("#panL") : $("#panR");
    let h = "";
    for (let i = 0; i < o.x; i++) h += itemHTML("x", i >= (p.x || 0) && !quiet ? " pop" : "");
    for (let i = 0; i < o.one; i++) h += itemHTML("one", i >= (p.one || 0) && !quiet ? " pop" : "");
    pan.querySelector(".items").innerHTML = h;
    let b = "";
    for (let i = 0; i < o.neg; i++) b += itemHTML("neg", i >= (p.neg || 0) && !quiet ? " pop" : "");
    pan.querySelector(".balloons").innerHTML = b;
    prev[s] = { ...o };
    // จานแน่นเกินไป ย่อของให้พอดี
    const n = o.x + o.one, room = geo.pw - 20, rows = Math.max(3, Math.floor(geo.ph * .6 / (geo.it * 1.3)));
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
  $("#starN").textContent = stars; $("#streakN").textContent = streak;
}
function renderSteps() {
  const nw = steps.length > (renderSteps.n || 0); renderSteps.n = steps.length;
  $("#steps").innerHTML = steps.map((s, i) => `<li class="${nw && i === steps.length - 1 ? "new " : ""}${i === 0 ? "start" : ""}${s.bad ? " bad" : ""}${s.auto ? " auto" : ""}"><span>${s.t}</span><b>${s.e}</b></li>`).join("");
  const el = $("#steps"); el.scrollTop = el.scrollHeight;
}
function renderTry() {
  const g = guess, v = s => s.x * g + s.one - s.neg;
  const ex = s => { const c = s.one - s.neg; let t = s.x ? (s.x === 1 ? `${g}` : `${s.x}×${g}`) : ""; if (c > 0) t += t ? ` + ${c}` : c; else if (c < 0) t += t ? ` − ${-c}` : `−${-c}`; return t || "0"; };
  const a = v(L), b = v(R), sl = ex(L), sr = ex(R);
  $("#tryOut").innerHTML = `<div><span>ซ้าย ${sl === String(a) ? a : `${sl} = ${a}`}</span></div><div><span>ขวา ${sr === String(b) ? b : `${sr} = ${b}`}</span><em class="${a === b ? "ok" : "no"}">${a === b ? "เท่ากัน" : "ไม่เท่ากัน"}</em></div>`;
}

/* ---------- บันทึกและย้อนกลับ ---------- */
const snap = () => ({ L: { ...L }, R: { ...R }, steps: steps.slice(), solved });
function save() { undo.push(snap()); if (undo.length > 80) undo.shift(); }
function log(t) { steps.push({ t, e: eqTxt(), bad: !balanced() }); }
function shake(s) { const p = s === "L" ? $("#panL") : $("#panR"); p.classList.remove("shake"); void p.offsetWidth; p.classList.add("shake"); }
function react(wasOk) {
  const ok = balanced();
  if (wasOk && !ok) { SFX.bad(); say(`ตาชั่งเอียงแล้ว ข้าง${W(L) > W(R) ? "ซ้าย" : "ขวา"}หนักกว่า ทำแบบเดียวกันอีกข้างนะ`, "oops"); }
  else if (!wasOk && ok) { SFX.ok(); say("กลับมาสมดุลแล้ว เก่งมาก", "wow"); }
}

/* ---------- การกระทำ ---------- */
function lastEl(s, t) { const p = s === "L" ? $("#panL") : $("#panR"); const all = p.querySelectorAll(`.it[data-t="${t}"]:not(.bye)`); return all[all.length - 1]; }
function remove(s, t) {
  if (busy || solved) return;
  const sides = both ? ["L", "R"] : [s];
  const miss = sides.find(q => !S(q)[t]);
  if (miss) { shake(miss); SFX.bad(); toast(`ข้าง${SIDE[miss]}ไม่มี${NAME(t)}ให้เอาออกพร้อมกัน ลองวิธีอื่นดูนะ`); return; }
  save(); busy = true; SFX.rm();
  const was = balanced();
  sides.forEach(q => { const el = lastEl(q, t); if (el) el.classList.add("bye"); });
  setTimeout(() => {
    sides.forEach(q => S(q)[t]--);
    log(both ? `เอา${NAME(t)}ออกทั้งสองข้าง` : `เอา${NAME(t)}ออกเฉพาะข้าง${SIDE[s]}`);
    busy = false; render(); react(was); after();
  }, 330);
}
function add(s, t) {
  if (busy || solved) return;
  const sides = s ? [s] : ["L", "R"];
  const full = sides.find(q => count(S(q)) >= MAX);
  if (full) { shake(full); SFX.bad(); toast(`จาน${SIDE[full]}เต็มแล้ว`); return; }
  save(); SFX.add();
  const was = balanced();
  sides.forEach(q => S(q)[t]++);
  log(sides.length === 2 ? `ใส่${NAME(t)}ทั้งสองข้าง` : `ใส่${NAME(t)}เฉพาะข้าง${SIDE[s]}`);
  render(); if (start) react(was); after();
}
function divide() {
  if (busy || solved) return;
  const vals = [L.x, L.one, L.neg, R.x, R.one, R.neg];
  if (vals.every(v => v === 0)) return;
  if (vals.some(v => v % k)) {
    const bad = ["L", "R"].find(q => ["x", "one", "neg"].some(t => S(q)[t] % k)) || "L";
    shake(bad); SFX.bad(); toast(`ของบนจาน${SIDE[bad]}แบ่งเป็น ${k} กองเท่าๆ กันไม่ได้`); return;
  }
  save(); busy = true; SFX.div();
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
// ของหนัก 1 กับลูกโป่ง −1 บนจานเดียวกันหักล้างกันเป็นศูนย์
function after() {
  const pairs = ["L", "R"].filter(q => S(q).one && S(q).neg);
  if (!pairs.length) { checkWin(); return; }
  busy = true;
  setTimeout(() => {
    SFX.zap();
    pairs.forEach(q => {
      const o = S(q), m = Math.min(o.one, o.neg), p = q === "L" ? $("#panL") : $("#panR");
      const ones = [...p.querySelectorAll('.it[data-t="one"]')].slice(-m), negs = [...p.querySelectorAll('.it[data-t="neg"]')].slice(-m);
      [...ones, ...negs].forEach(el => el.classList.add("zap"));
    });
    setTimeout(() => {
      pairs.forEach(q => { const o = S(q), m = Math.min(o.one, o.neg); o.one -= m; o.neg -= m; });
      steps.push({ t: `${shop.on} 1 กับลูกโป่ง −1 หักล้างกันเป็น 0`, e: eqTxt(), bad: !balanced(), auto: true });
      busy = false; render(); checkWin();
    }, 520);
  }, 380);
}
function checkWin() {
  if (!balanced() || solved || !start) return;
  const lone = (a, b) => a.x === 1 && a.one === 0 && a.neg === 0 && b.x === 0;
  if (!(lone(L, R) || lone(R, L))) return;
  solved = true; render(); win();
}
function win() {
  const s0 = start, sub = s => { const c = s.one - s.neg; let t = s.x ? (s.x === 1 ? `${X}` : `${s.x}(${X})`) : ""; if (c > 0) t += t ? ` + ${c}` : c; else if (c < 0) t += t ? ` − ${-c}` : `−${-c}`; return t || "0"; };
  const moves = steps.filter((s, i) => i && !s.auto).length;
  const got = moves <= opt ? 3 : moves <= opt + 2 ? 2 : 1;
  stars += got; streak++; store.set("kp-bal-stars", stars);
  SFX.win(); say(got === 3 ? `สุดยอด ใช้ ${moves} ขั้นตอนเท่านั้น` : "เปิดดูแล้ว ถูกต้อง", "wow");
  const st = [1, 2, 3].map(i => `<svg class="${i <= got ? "on" : ""}" style="--d:${i * .15}s" viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9Z"/></svg>`).join("");
  const el = $("#win");
  el.innerHTML = `<div class="wstars">${st}</div><h2>เก่งมาก ${shop.xn}หนัก ${X}</h2><div class="ans">x = ${X}</div>
    <p>ตรวจคำตอบ แทนค่า x = ${X} ในโจทย์</p>
    <div class="chk">${sub(s0.L)} = ${W(s0.L)} &nbsp;และ&nbsp; ${sub(s0.R)} = ${W(s0.R)} <b>✓</b></div>
    <p>ใช้ไป ${moves} ขั้นตอน ${got === 3 ? "สั้นที่สุดแล้ว" : `ทำได้สั้นสุด ${opt} ขั้นตอน`}</p>
    <div class="acts">${src === "rand" ? '<button class="btn main" data-w="new">ข้อต่อไป</button>' : '<button class="btn main" data-w="type">พิมพ์โจทย์ใหม่</button>'}<button class="btn" data-w="close">ดูตาชั่ง</button></div>`;
  el.hidden = false;
  el.querySelectorAll("button").forEach(b => b.onclick = () => { el.hidden = true; if (b.dataset.w === "new") newProblem(); if (b.dataset.w === "type") { $("#eqIn").focus(); $("#eqIn").select(); } });
  const cf = document.createElement("div"); cf.className = "confetti";
  const C = ["#ff7aa8", "#ffc94d", "#38c7a5", "#7fb6ff", "#b28cff", "#ff9a52"];
  for (let i = 0; i < 70; i++) cf.innerHTML += `<i style="left:${Math.random() * 100}%;background:${C[i % C.length]};animation-delay:${Math.random() * .6}s;animation-duration:${1.4 + Math.random()}s"></i>`;
  $("#stage").appendChild(cf); setTimeout(() => cf.remove(), 3200);
  render(true);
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
function optimal(l, r) {
  const [a, b] = l.x >= r.x ? [l, r] : [r, l];
  return b.x + Math.abs(a.one - a.neg) + (a.x - b.x > 1 ? 1 : 0) + (a.one && a.neg ? 0 : 0);
}
function begin(l, r, x, how) {
  L = { ...l }; R = { ...r }; X = x; solved = false; undo = []; prev = { L: {}, R: {} };
  start = { L: { ...L }, R: { ...R } }; opt = optimal(L, R);
  steps = [{ t: "โจทย์", e: eqTxt() }];
  if (how) src = how;
  $("#win").hidden = true; setBoth(true); render();
}
function newProblem() {
  if (start && !solved && src === "rand" && steps.length > 1) streak = 0;
  const p = gen(); src = "rand"; begin(p.l, p.r, p.x);
  guess = 1; $("#gVal").textContent = guess; renderTry();
  say(`ช่วยหน่อย ${shop.xn}หนักเท่าไรนะ ทำให้เหลือ x อยู่ข้างเดียว`);
}
function resetProblem() { if (start) { begin(start.L, start.R, X); say("เริ่มข้อนี้ใหม่แล้ว"); } }

/* ---------- พิมพ์สมการ ---------- */
function parseSide(t) {
  if (!t) return null;
  const re = /[+-]?(\d+x|\d+|x)/g; let m, pos = 0, a = 0, c = 0;
  while ((m = re.exec(t))) {
    if (m.index !== pos) return null;
    pos = re.lastIndex;
    const sg = m[0][0] === "-" ? -1 : 1, body = m[1];
    if (body.endsWith("x")) a += sg * (body === "x" ? 1 : parseInt(body, 10)); else c += sg * parseInt(body, 10);
  }
  return pos === t.length ? { a, c } : null;
}
function fromText(raw) {
  const s = raw.replace(/\s+/g, "").replace(/[−–—]/g, "-").replace(/[Xx×]/g, "x").replace(/\*/g, "");
  if (!s) return "พิมพ์สมการก่อน เช่น 3x + 2 = 11";
  if (/[()]/.test(s)) return "ยังไม่รองรับวงเล็บ ลองกระจายก่อน";
  if (!/^[0-9x+\-=]+$/.test(s)) return "ใช้ได้เฉพาะตัวเลข x + − และ =";
  const parts = s.split("=");
  if (parts.length !== 2) return "ต้องมีเครื่องหมาย = หนึ่งตัว";
  const l = parseSide(parts[0]), r = parseSide(parts[1]);
  if (!l || !r) return "อ่านสมการไม่ได้ ลองพิมพ์แบบ 2x + 3 = 11";
  if (l.a < 0 || r.a < 0) return "ตาชั่งแสดงจำนวน x ที่ติดลบไม่ได้ ลองย้ายไปอีกข้างก่อน";
  if (!l.a && !r.a) return "ต้องมี x อย่างน้อยหนึ่งข้าง";
  if (l.a === r.a) return l.c === r.c ? "สมการนี้เป็นจริงทุกค่า x" : "สมการนี้ไม่มีค่า x ที่ทำให้เท่ากัน";
  const x = (r.c - l.c) / (l.a - r.a);
  if (!Number.isInteger(x) || x < 1 || x > XMAX) return `คำตอบคือ x = ${+x.toFixed(2)} ตาชั่งใช้ได้เมื่อ x เป็นจำนวนนับ 1 ถึง ${XMAX}`;
  const mk = o => ({ x: o.a, one: Math.max(o.c, 0), neg: Math.max(-o.c, 0) });
  const ml = mk(l), mr = mk(r);
  if (count(ml) > MAX || count(mr) > MAX) return `ของบนจานต้องไม่เกิน ${MAX} ชิ้นต่อข้าง ลองใช้ตัวเลขน้อยลง`;
  return { l: ml, r: mr, x };
}
function typeEq(raw) {
  const p = fromText(raw), m = $("#tmsg");
  if (typeof p === "string") { m.textContent = p; m.classList.add("err"); SFX.bad(); say(p, "oops"); return; }
  m.textContent = "วางบนตาชั่งแล้ว ลองแก้ดูเลย"; m.classList.remove("err");
  setTab("solve", true); begin(p.l, p.r, p.x, "type");
  say(`โจทย์ใหม่มาแล้ว ${shop.xn}หนักเท่าไรนะ`);
}
const EX = ["2x + 3 = 11", "x − 4 = 5", "3x + 1 = x + 9", "4x − 3 = 2x + 5", "5x = 3x + 8"];
$("#exChips").innerHTML = EX.map(e => `<button class="chip" type="button">${e}</button>`).join("");
$$("#exChips button").forEach(b => b.onclick = () => { $("#eqIn").value = b.textContent; typeEq(b.textContent); });
$("#typeForm").onsubmit = e => { e.preventDefault(); typeEq($("#eqIn").value); $("#eqIn").blur(); };

/* ---------- แท็บ ---------- */
function setTab(m, keep) {
  tab = m;
  $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === m));
  $$(".tabp").forEach(p => p.classList.toggle("on", p.dataset.tab === m));
  if (keep) return;
  if (m === "build") {
    setBoth(false); $("#xVal").textContent = X; src = "hand";
    L = { x: 0, one: 0, neg: 0 }; R = { x: 0, one: 0, neg: 0 }; solved = false; undo = []; start = null; prev = { L: {}, R: {} };
    steps = []; $("#win").hidden = true; render();
    say("ใส่ของลงจานทีละข้างให้สมดุล แล้วกดเริ่มแก้");
  } else newProblem();
}
function setBoth(v) {
  both = v; $("#bothTg").checked = v;
  $("#shelfT").textContent = v ? "ใส่ทั้งสองข้าง" : "ลากไปวางบนจาน";
  $("#sides").hidden = v;
}
function lock() {
  if (!count(L) && !count(R)) { toast("ใส่ของบนตาชั่งก่อนนะ"); return; }
  if (!L.x && !R.x) { toast(`ต้องมี${shop.xn} x อย่างน้อย 1 ชิ้น`); return; }
  if (!balanced()) { toast("ตาชั่งยังเอียงอยู่ ปรับให้สมดุลก่อนเริ่ม"); return; }
  showX = false; $("#xEye").setAttribute("aria-pressed", "false");
  begin(L, R, X, "hand"); say(`เริ่มแล้ว ช่วยกันหาว่า${shop.xn}หนักเท่าไร`);
}

/* ---------- คำใบ้ ---------- */
function hint() {
  if (solved) { say("แก้เสร็จแล้ว ลองข้อใหม่ได้เลย"); return; }
  if (!balanced()) { toast("ตาชั่งเอียงอยู่ ลองกดย้อนกลับ แล้วทำเหมือนกันทั้งสองข้าง"); return; }
  const [a, b] = L.x >= R.x ? [L, R] : [R, L], side = a === L ? "ซ้าย" : "ขวา";
  if (!a.x) { say(`ยังไม่มี${shop.xn} x บนตาชั่ง`); return; }
  if (b.x) { say(`ทั้งสองข้างมี${shop.xn} x เอาออกทั้งสองข้าง ${b.x} ชิ้น`); return; }
  if (a.one) { say(b.one >= a.one || !b.neg ? `ข้าง${side}มี${shop.on} 1 อยู่ ${a.one} ชิ้น เอาออกทั้งสองข้าง` : `ใส่ลูกโป่ง −1 ทั้งสองข้าง ${a.one} ลูก ให้หักล้างกับ${shop.on}ข้าง${side}`); return; }
  if (a.neg) { say(`ข้าง${side}มีลูกโป่ง −1 อยู่ ${a.neg} ลูก ใส่${shop.on} 1 ทั้งสองข้าง ${a.neg} ชิ้น ให้หักล้างกัน`); return; }
  if (a.x > 1) { say(`มี${shop.xn} x ${a.x} ชิ้น แบ่งทั้งสองข้างเป็น ${a.x} ส่วนเท่ากัน`); k = a.x; $("#kVal").textContent = k; return; }
  say(`เหลือ${shop.xn} x ชิ้นเดียวแล้ว`);
}

/* ---------- ลากของจากชั้นวางไปวางบนจาน ---------- */
let drag = null;
function panAt(x, y) {
  for (const s of ["L", "R"]) {
    const r = (s === "L" ? $("#panL") : $("#panR")).getBoundingClientRect();
    if (x > r.left - 30 && x < r.right + 30 && y > r.top - 60 && y < r.bottom + 30) return s;
  }
  return null;
}
$$("#shelf .add").forEach(b => {
  b.addEventListener("pointerdown", e => {
    if (e.button) return;
    drag = { t: b.dataset.add, x0: e.clientX, y0: e.clientY, on: false, b };
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener("pointermove", e => {
    if (!drag || drag.b !== b) return;
    if (!drag.on && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) {
      drag.on = true; const g = $("#ghost"); g.innerHTML = b.querySelector(".it").outerHTML; g.hidden = false; g.style.setProperty("--it", geo.it + "px");
    }
    if (drag.on) {
      const g = $("#ghost"); g.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      const s = panAt(e.clientX, e.clientY);
      ["L", "R"].forEach(q => (q === "L" ? $("#panL") : $("#panR")).classList.toggle("hot", !!s && (both || q === s)));
    }
  });
  b.addEventListener("pointerup", e => {
    if (!drag || drag.b !== b) return;
    const d = drag; drag = null; $("#ghost").hidden = true;
    $$(".pan").forEach(p => p.classList.remove("hot"));
    if (!d.on) { add(both ? null : (lastSide || "L"), d.t); return; }
    const s = panAt(e.clientX, e.clientY);
    if (s) add(both ? null : s, d.t);
  });
  b.addEventListener("click", e => { if (e.detail === 0) add(both ? null : lastSide, b.dataset.add); });
  b.addEventListener("pointercancel", () => { drag = null; $("#ghost").hidden = true; $$(".pan").forEach(p => p.classList.remove("hot")); });
});
let lastSide = "L";

/* ---------- ปุ่มต่างๆ ---------- */
["L", "R"].forEach(s => {
  const pan = s === "L" ? $("#panL") : $("#panR");
  pan.addEventListener("click", e => { lastSide = s; const it = e.target.closest(".it"); if (it) remove(s, it.dataset.t); });
});
$$(".addbar").forEach(bar => bar.querySelectorAll("button").forEach(b => b.onclick = () => { lastSide = bar.dataset.s; add(bar.dataset.s, b.dataset.add); }));
$("#divBtn").onclick = divide;
$("#undoBtn").onclick = () => { if (busy || !undo.length) return; const u = undo.pop(); L = u.L; R = u.R; steps = u.steps; solved = u.solved; $("#win").hidden = true; SFX.rm(); render(); };
$("#resetBtn").onclick = resetProblem;
$("#newBtn").onclick = newProblem;
$("#hintBtn").onclick = hint;
$("#lockBtn").onclick = lock;
$("#bothTg").onchange = e => setBoth(e.target.checked);
$$("#tabs button").forEach(b => b.onclick = () => { if (b.dataset.tab !== tab || b.dataset.tab === "solve") setTab(b.dataset.tab); });
function setLevel(v) { level = v; store.set("kp-bal-lv", v); $$("#lvSeg button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.lv === v)); }
$$("#lvSeg button").forEach(b => b.onclick = () => { setLevel(+b.dataset.lv); setTab("solve", true); newProblem(); });
$("#negTg").checked = neg;
$("#negTg").onchange = e => { neg = e.target.checked; store.set("kp-bal-neg", neg ? "1" : "0"); setTab("solve", true); newProblem(); };
function stepper(id, get, set, lo, hi) {
  $(id).querySelectorAll("button").forEach(b => b.onclick = () => set(Math.max(lo, Math.min(hi, get() + +b.dataset.d))));
}
stepper("#kStep", () => k, v => { k = v; $("#kVal").textContent = v; }, 2, 9);
stepper("#gStep", () => guess, v => { guess = v; $("#gVal").textContent = v; renderTry(); }, 0, 30);
stepper("#xStep", () => X, v => { if (start) { toast("โจทย์เริ่มแล้ว กดล้างตาชั่งเพื่อเปลี่ยนน้ำหนัก"); return; } X = v; $("#xVal").textContent = v; render(true); }, 1, 12);
$("#xEye").onclick = () => { showX = !showX; $("#xEye").setAttribute("aria-pressed", showX); render(true); };
$("#clearBtn").onclick = () => { setTab("build"); };
$("#shopSeg").innerHTML = Object.entries(SHOPS).map(([k2, s]) => `<button data-k="${k2}" style="--aw:${s.aw}" title="${s.label}"><b class="it">${s.x}</b><span>${s.label}</span></button>`).join("");
$$("#shopSeg button").forEach(b => b.onclick = () => {
  shopK = b.dataset.k; shop = SHOPS[shopK]; store.set("kp-bal-shop", shopK); applyShop(); render(); SFX.add();
  say(`ยินดีต้อนรับสู่${shop.sign} ${shop.xn}แทน x ${shop.on}หนัก 1`);
});
function setSnd(v) { snd = v; store.set("kp-bal-snd", v ? "1" : "0"); $("#sndBtn").classList.toggle("mute", !v); $("#sndBtn").setAttribute("aria-pressed", v); }
$("#sndBtn").onclick = () => { setSnd(!snd); if (snd) SFX.ok(); };
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
if (!fsOK) $("#fsBtn").hidden = true;
function fs() {
  const d = document, on = d.fullscreenElement || d.webkitFullscreenElement;
  if (on) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const el = d.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
}
$("#fsBtn").onclick = fs;
document.addEventListener("fullscreenchange", () => setTimeout(layout, 120));
$("#keysTop").onclick = () => window.KPKeys && KPKeys.open();

/* ---------- ปุ่มลัด ---------- */
const K = window.KPKeys;
if (K) K.init([
  ["ใส่และเอาออก", [["X", "ใส่ของปริศนา x"], ["1", "ใส่ของหนัก 1"], ["B", "ใส่ลูกโป่ง −1"], ["Shift X", "เอาของปริศนา x ออก"], ["Shift 1", "เอาของหนัก 1 ออก"], ["Shift B", "เอาลูกโป่งออก"], ["D", "แบ่งทั้งสองข้าง"], ["← / →", "เลือกจานซ้ายหรือขวา เมื่อทำทีละข้าง"]]],
  ["ทั่วไป", [["E", "ไปที่ช่องพิมพ์สมการ"], ["T", "สลับทำสองข้างพร้อมกันหรือทีละข้าง"], ["H", "คำใบ้"], ["Mod Z / U", "ย้อนกลับ"], ["N", "สุ่มข้อใหม่"], ["R", "เริ่มข้อนี้ใหม่"], ["M", "เปิดปิดเสียง"], ["F", "เต็มจอ"], ["?", "เปิดหน้าปุ่มลัดนี้"]]]
]);
addEventListener("keydown", e => {
  if (K && (K.isOpen() || K.typing())) return;
  if ((e.metaKey || e.ctrlKey) && e.code === "KeyZ") { e.preventDefault(); $("#undoBtn").click(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const c = e.code, T = { KeyX: "x", Digit1: "one", Numpad1: "one", KeyB: "neg" }[c];
  if (T) { e.preventDefault(); if (e.shiftKey) remove(lastSide, T); else add(both ? null : lastSide, T); }
  else if (c === "ArrowLeft") lastSide = "L";
  else if (c === "ArrowRight") lastSide = "R";
  else if (c === "KeyD") divide();
  else if (c === "KeyT") setBoth(!both);
  else if (c === "KeyH") hint();
  else if (c === "KeyU") $("#undoBtn").click();
  else if (c === "KeyN") { setTab("solve", true); newProblem(); }
  else if (c === "KeyR") resetProblem();
  else if (c === "KeyM") $("#sndBtn").click();
  else if (c === "KeyF" && fsOK) fs();
  else if (c === "KeyE") { e.preventDefault(); $("#eqIn").focus(); }
});

addEventListener("resize", layout);
if (wide.addEventListener) wide.addEventListener("change", layout);
setLevel(level); setSnd(snd); applyShop(); layout(); newProblem();
window.__bal = { st: () => ({ L, R, X, solved, steps, both, tab, src, opt, stars, streak }), begin, add, remove, divide, setBoth, typeEq, fromText, layout };
(document.fonts && document.fonts.ready || Promise.resolve()).then(layout);
})();
