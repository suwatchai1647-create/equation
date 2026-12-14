/* คาถาศัพท์คณิต ส่วนที่ใช้ร่วมกันระหว่างโหมดเล่นเดี่ยวและโหมดปาร์ตี้
   - ตัวอักษรไทย แป้นพิมพ์ การจัดช่องแบบซ้อน (สระบน วรรณยุกต์ สระล่าง อยู่บนหรือล่างพยัญชนะ)
   - ตรวจคำตอบ วาดแถว นกฮูก เสียง ฉากท้องฟ้า ประกายเวทมนตร์ คลังคำ */
window.MW = (() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => s < 60 ? `${s} วิ` : `${(s / 60) | 0} นาที${s % 60 ? ` ${s % 60} วิ` : ""}`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ข้าม */ } }
  };
  const LEVEL_NAME = { "p-low": "ป.1–3", "p-high": "ป.4–6", "m-low": "ม.1–3", "m-high": "ม.4–6", custom: "คำของครู" };

  /* ---------- ตัวอักษร ---------- */
  const KB_ROWS = [
    "กขคฆงจฉชซฌญ",
    "ฎฏฐฑฒณดตถทธ",
    "นบปผฝพฟภมยร",
    "ฤลวศษสหฬอฮ",
    "ะัาำิีึืุู็",
    "เแโใไ่้๊๋์ๆ"
  ];
  const KB_SET = new Set([...KB_ROWS.join("")]);
  const UPPER = new Set([..."ัิีึื็่้๊๋์ํ"]);
  const LOWER = new Set([..."ฺุู"]);
  const kind = ch => UPPER.has(ch) ? "up" : LOWER.has(ch) ? "low" : "base";
  const isConsonant = ch => ch >= "ก" && ch <= "ฮ";
  const normalize = s => String(s).normalize("NFC").replace(/[\s​-‍﻿]/g, "").replace(/ํา/g, "ำ");
  const split = w => [...normalize(w)];
  /* สระบน สระล่าง วรรณยุกต์ แสดงเฉพาะตัวสระ (ไม่มีวงกลมจุด)
     วาดคู่กับตัว อ ใน SVG แล้วตัดกรอบให้เห็นเฉพาะส่วนสระ ค่ากึ่งกลางวัดจากฟอนต์ Kanit ขนาด 100 */
  const MARK_CX = { "ั": 44, "ิ": 30, "ี": 30, "ึ": 31, "ื": 30, "็": 28, "่": 45, "้": 38, "๊": 32, "๋": 39, "์": 42, "ํ": 45, "ฺ": 42, "ุ": 42, "ู": 36 };
  const glyph = ch => {
    const k = kind(ch);
    if (k === "base") return esc(ch);
    const x = (MARK_CX[ch] || 35) - 24, vb = k === "up" ? `${x} -89 48 30` : `${x} 3 48 26`;
    return `<svg class="cm ${k}" viewBox="${vb}" aria-hidden="true"><text x="0" y="0">\u0e2d${ch}</text></svg>`;
  };

  /* โครงของคำ: ตัวอักษรแต่ละตัวอยู่หลักไหน ชั้นไหน
     ชั้น u2 (บนสุด) u1 (เหนือพยัญชนะ) b (พยัญชนะและสระที่อยู่บรรทัดเดียวกัน) l (ใต้พยัญชนะ) */
  function shape(chars) {
    const slots = [];
    let col = -1, up = 0, low = 0, err = "";
    chars.forEach((ch, i) => {
      const k = kind(ch);
      if (k === "base") { col++; up = 0; low = 0; slots.push({ col, tier: "b" }); return; }
      if (col < 0) { err = "ขึ้นต้นด้วยสระบนหรือสระล่างไม่ได้"; col = 0; }
      if (k === "up") { up++; if (up > 2) err = "มีสระบนและวรรณยุกต์ซ้อนเกิน 2 ชั้น"; slots.push({ col, tier: up >= 2 ? "u2" : "u1" }); }
      else { low++; if (low > 1) err = "มีสระล่างซ้อนกัน"; slots.push({ col, tier: "l" }); }
    });
    const tiers = ["u2", "u1", "b", "l"].filter(t => t === "b" || slots.some(s => s.tier === t));
    return { slots, ncols: col + 1, tiers, err, kinds: chars.map(kind) };
  }
  // ส่งให้มือถือนักเรียนได้ (ไม่มีตัวอักษรจริง)
  const shapeOf = chars => { const s = shape(chars); return { slots: s.slots, ncols: s.ncols, tiers: s.tiers, kinds: s.kinds }; };

  function judge(g, a) {
    const n = a.length, mark = Array(n).fill(0), left = {};
    for (let i = 0; i < n; i++) {
      if (g[i] === a[i]) mark[i] = 2;
      else left[a[i]] = (left[a[i]] || 0) + 1;
    }
    for (let i = 0; i < n; i++) if (mark[i] === 0 && left[g[i]] > 0) { mark[i] = 1; left[g[i]]--; }
    return { mark, exact: mark.filter(m => m === 2).length, near: mark.filter(m => m === 1).length };
  }

  // เลือกพยัญชนะที่จะใบ้ไว้ในช่อง (ไม่ใบ้จนหมดทุกตัว)
  function pickGiven(chars, n) {
    const idx = chars.map((c, i) => isConsonant(c) ? i : -1).filter(i => i >= 0);
    return shuffle(idx).slice(0, Math.max(0, Math.min(n, idx.length - 1))).sort((a, b) => a - b);
  }

  /* ---------- วาดคำแบบช่องซ้อน ----------
     cells[i] = { ch, st, cls } st = exact | near | none | done | ""  */
  function gridHTML(sh, cells, opt = {}) {
    const rowOf = t => sh.tiers.indexOf(t) + 1;
    const rows = sh.tiers.map(t => t === "b" ? "var(--cs)" : "var(--ms)").join(" ");
    const tiles = sh.slots.map((s, i) => {
      const c = cells[i] || {};
      const dot = opt.dots && (c.st === "exact" || c.st === "near") ? `<b class="bd ${c.st}"></b>` : "";
      return `<i class="tile ${s.tier === "b" ? "" : "mk-t " + s.tier} ${c.st || ""} ${c.cls || ""}" data-i="${i}" style="grid-column:${s.col + 1};grid-row:${rowOf(s.tier)}${opt.delay ? `;animation-delay:${s.col * 80 + (s.tier === "b" ? 0 : 40)}ms` : ""}">${c.ch ? glyph(c.ch) : c.ph ? `<span class="ph">${glyph(c.ph)}</span>` : ""}${dot}</i>`;
    }).join("");
    return `<div class="wgrid" style="grid-template-columns:repeat(${sh.ncols},var(--cs));grid-template-rows:${rows}">${tiles}</div>`;
  }

  /* ---------- แป้นพิมพ์ ---------- */
  function kbHTML(goLabel = "ร่ายคาถา") {
    let h = KB_ROWS.map((row, r) => `<div class="k-row${r >= 4 ? " vw" : ""}">${[...row].map(ch => `<button type="button" class="key" data-ch="${ch}" data-k="${kind(ch)}" aria-label="${ch}">${glyph(ch)}</button>`).join("")}</div>`).join("");
    h += `<div class="k-row act">
      <button type="button" class="key wide del" data-act="del" aria-label="ลบ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H20v14H8.5L3 12z"/><path d="m11 9.5 5 5m0-5-5 5"/></svg>ลบ</button>
      <button type="button" class="key wide go" data-act="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 11-11"/><path d="M18 3v3M16.5 4.5h3M20 9.5v2M19 10.5h2M11 3.5v2M10 4.5h2"/></svg>${goLabel}</button>
    </div>`;
    return h;
  }
  function paintKeys(kb, state) {
    kb.querySelectorAll(".key[data-ch]").forEach(k => {
      const s = state[k.dataset.ch];
      k.classList.toggle("k-exact", s === 2); k.classList.toggle("k-near", s === 1); k.classList.toggle("k-none", s === 0);
    });
  }
  const NEED = { base: "ช่องนี้ใส่พยัญชนะหรือสระที่อยู่บรรทัดเดียวกัน", up: "ช่องนี้ใส่สระบนหรือวรรณยุกต์", low: "ช่องนี้ใส่สระล่าง สระอุ หรือ สระอู" };

  /* ---------- ตัวพิมพ์คำทายหนึ่งแถว ----------
     ใช้ทั้งเล่นเดี่ยวและบนมือถือนักเรียน: ช่องที่ใบ้แล้วล็อกไว้ เคอร์เซอร์ข้ามให้อัตโนมัติ */
  function Entry(sh, locked) {
    const L = sh.slots.length;
    const e = { cur: Array(L).fill(null), lock: locked || {}, pos: 0 };
    const free = i => !(i in e.lock);
    e.reset = () => { e.cur = Array(L).fill(null); Object.entries(e.lock).forEach(([i, c]) => { e.cur[i] = c; }); e.pos = e.next(0); };
    e.next = from => { for (let i = from; i < L; i++) if (free(i) && !e.cur[i]) return i; for (let i = 0; i < L; i++) if (free(i) && !e.cur[i]) return i; return L; };
    e.full = () => e.cur.every(Boolean);
    e.needKind = () => e.pos < L ? sh.kinds[e.pos] : null;
    e.type = ch => {
      if (e.pos >= L) return { err: "full" };
      if (kind(ch) !== sh.kinds[e.pos]) return { err: NEED[sh.kinds[e.pos]] };
      const at = e.pos; e.cur[at] = ch; e.pos = e.next(at + 1); return { at };
    };
    e.back = () => {
      if (e.pos < L && e.cur[e.pos] && free(e.pos)) { e.cur[e.pos] = null; return true; }
      for (let i = Math.min(e.pos, L) - 1; i >= 0; i--) if (free(i) && e.cur[i]) { e.cur[i] = null; e.pos = i; return true; }
      return false;
    };
    e.focus = i => { if (i >= 0 && i < L && free(i)) e.pos = i; };
    e.setLock = (i, ch) => { e.lock[i] = ch; e.cur[i] = ch; if (e.pos === +i) e.pos = e.next(+i); };
    e.reset();
    return e;
  }

  /* ---------- เสียง ---------- */
  const SFX = (() => {
    let ctx = null, out = null, on = store.get("kp-mw-sound", true);
    function ac() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ctx = new AC(); out = ctx.createGain(); out.gain.value = .5;
        const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(f, o = {}) {
      if (!on) return; const c = ac(); if (!c) return;
      const { t = 0, d = .15, type = "sine", v = .22, f2 = null, a = .005 } = o;
      const s = c.currentTime + t, osc = c.createOscillator(), g = c.createGain();
      osc.type = type; osc.frequency.setValueAtTime(f, s);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, s + d * .9);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + d);
      osc.connect(g); g.connect(out); osc.start(s); osc.stop(s + d + .05);
    }
    const api = {
      get on() { return on; },
      set on(v) { on = v; store.set("kp-mw-sound", v); if (v) ac(); },
      unlock() { if (on) ac(); },
      tap() { tone(rnd(760, 900), { d: .06, type: "triangle", v: .11, f2: 1150 }); },
      del() { tone(520, { d: .07, type: "triangle", v: .09, f2: 340 }); },
      flip(state, i) {
        const base = state === 2 ? 880 : state === 1 ? 660 : 330;
        tone(base * Math.pow(1.06, i), { d: .14, type: state ? "triangle" : "sine", v: state ? .14 : .09 });
      },
      bad() { tone(240, { d: .12, type: "square", v: .05, f2: 180 }); tone(200, { t: .1, d: .14, type: "square", v: .05, f2: 150 }); },
      magic() { [1047, 1319, 1568, 2093, 2637].forEach((f, i) => tone(f, { t: i * .05, d: .25, v: .07 })); },
      tick() { tone(1500, { d: .04, type: "square", v: .04 }); },
      join() { tone(660, { d: .12, type: "triangle", v: .14 }); tone(990, { t: .08, d: .2, type: "triangle", v: .12 }); },
      start() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .08, d: .3, type: "triangle", v: .12 })); },
      solved() {
        const m = [659, 784, 988, 1319, 1175, 1568];
        m.forEach((f, i) => tone(f, { t: i * .1, d: .35, type: "triangle", v: .14 }));
        for (let i = 0; i < 10; i++) tone(rnd(1800, 3600), { t: .5 + i * .06, d: .18, v: .035 });
      },
      fail() { [494, 440, 392, 330].forEach((f, i) => tone(f, { t: i * .2, d: .4, type: "triangle", v: .12 })); tone(110, { t: .7, d: .6, v: .12, f2: 70 }); },
      drum(i) { tone(90 + i * 8, { d: .14, v: .2 }); tone(180 + i * 30, { d: .06, type: "square", v: .03 }); },
      place(n) { const b = [0, 784, 659, 523][n] || 523; [1, 1.25, 1.5].forEach((m, i) => tone(b * m, { t: i * .08, d: .6, type: "triangle", v: .14 })); },
      final() {
        const m = [523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093];
        m.forEach((f, i) => tone(f, { t: i * .11, d: .4, type: "triangle", v: .14 }));
        m.forEach((f, i) => tone(f / 2, { t: i * .11, d: .35, v: .07 }));
      }
    };
    Object.keys(api).forEach(k => {
      const d = Object.getOwnPropertyDescriptor(api, k);
      if (typeof d.value === "function") { const fn = d.value; api[k] = (...a) => { try { fn(...a); } catch (e) { /* เงียบไป */ } }; }
    });
    return api;
  })();
  function bindSound() {
    const sync = () => $$("[data-sound]").forEach(b => { b.classList.toggle("muted", !SFX.on); b.setAttribute("aria-pressed", String(SFX.on)); });
    $$("[data-sound]").forEach(b => b.addEventListener("click", () => { SFX.on = !SFX.on; sync(); SFX.tap(); }));
    sync();
    addEventListener("pointerdown", () => SFX.unlock(), { once: true });
  }

  /* ---------- นกฮูกพ่อมด ---------- */
  function owlSVG() {
    return `<svg class="owl" viewBox="0 0 120 130" aria-hidden="true">
      <ellipse cx="60" cy="124" rx="30" ry="5" fill="#000" opacity=".25"/>
      <path d="M22 78c0-24 16-38 38-38s38 14 38 38c0 26-17 44-38 44S22 104 22 78z" fill="#8b6bd6"/>
      <path d="M36 88c0-12 11-20 24-20s24 8 24 20c0 16-11 26-24 26S36 104 36 88z" fill="#e9dcff"/>
      <path d="M44 84q4 3 8 0M56 92q4 3 8 0M68 84q4 3 8 0M50 100q4 3 8 0M62 100q4 3 8 0" fill="none" stroke="#b9a2ec" stroke-width="2" stroke-linecap="round"/>
      <path d="M24 76c-8 10-8 26 2 34 4-12 6-22 4-34z" fill="#6f51bd"/>
      <path d="M96 76c8 10 8 26-2 34-4-12-6-22-4-34z" fill="#6f51bd"/>
      <circle cx="44" cy="66" r="14" fill="#fff"/><circle cx="76" cy="66" r="14" fill="#fff"/>
      <g class="e-ok"><circle cx="46" cy="67" r="7" fill="#22173f"/><circle cx="74" cy="67" r="7" fill="#22173f"/><circle cx="48.5" cy="64.5" r="2.4" fill="#fff"/><circle cx="76.5" cy="64.5" r="2.4" fill="#fff"/></g>
      <g class="e-happy" fill="none" stroke="#22173f" stroke-width="3.6" stroke-linecap="round"><path d="M37 69q7-9 14 0M69 69q7-9 14 0"/></g>
      <g class="e-oops" fill="none" stroke="#22173f" stroke-width="3.4" stroke-linecap="round"><path d="M39 62l10 9M49 62l-10 9M71 62l10 9M81 62l-10 9"/></g>
      <path d="M55 74h10l-5 9z" fill="#ffb636"/>
      <ellipse cx="33" cy="80" rx="5" ry="3" fill="#ff9fc6" opacity=".6"/><ellipse cx="87" cy="80" rx="5" ry="3" fill="#ff9fc6" opacity=".6"/>
      <path d="M30 52q30-12 60 0l-4 4q-26-8-52 0z" fill="#2c2370"/>
      <path d="M34 50 62 4c2-3 6-2 6 2l-2 10 22 34q-28-9-54 0z" fill="#3c2f95"/>
      <path d="M38 47q24-8 48 0l-2 5q-22-6-44 0z" fill="#ffcf4a"/>
      <path class="h-star" d="m58 26 2 4.4 4.8.6-3.5 3.3.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.5-3.3 4.8-.6z" fill="#ffe27a"/>
      <circle cx="73" cy="34" r="2" fill="#bfe7ff"/><circle cx="66" cy="16" r="1.6" fill="#bfe7ff"/>
    </svg>`;
  }
  function owlMood(el, mood) { if (!el) return; el.classList.remove("happy", "oops"); if (mood) { void el.offsetWidth; el.classList.add(mood); } }

  /* ---------- ฉากท้องฟ้าและประกาย ---------- */
  function sky() {
    const st = $("#stars"); let h = "";
    for (let i = 0; i < 70; i++) {
      const s = rnd(1, 2.8);
      h += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 72)}%;width:${s}px;height:${s}px;animation-delay:${rnd(0, 4).toFixed(2)}s;animation-duration:${rnd(2.4, 5).toFixed(2)}s"></i>`;
    }
    if (st) st.innerHTML = h;
    const cd = $("#candles"); h = "";
    [[6, 22], [16, 38], [84, 26], [93, 44], [28, 12], [72, 14]].forEach(([x, y], i) => {
      h += `<div class="candle" style="left:${x}%;top:${y}%;animation-delay:${(-i * 1.3).toFixed(1)}s;--s:${rnd(.75, 1.05).toFixed(2)}"><i class="flame"></i></div>`;
    });
    if (cd) cd.innerHTML = h;
  }
  function burst(x, y, n = 14, spread = 90, colors = ["#ffe27a", "#c9a6ff", "#8fe8ff", "#fff"]) {
    const fx = $("#fx"); if (!fx) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "spark" + (Math.random() < .4 ? " star" : "");
      const a = rnd(0, Math.PI * 2), r = rnd(spread * .4, spread);
      p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--c:${colors[i % colors.length]};animation-duration:${rnd(.6, 1.1).toFixed(2)}s`;
      fx.appendChild(p); setTimeout(() => p.remove(), 1300);
    }
  }
  const burstAt = (el, n, spread) => { if (!el) return; const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, spread); };
  function starRain(n = 60) {
    const fx = $("#fx"); if (!fx) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "fall";
      p.style.cssText = `left:${rnd(0, 100)}vw;--c:${["#ffe27a", "#c9a6ff", "#8fe8ff", "#ff9fd2"][i % 4]};animation-delay:${rnd(0, 1.4).toFixed(2)}s;animation-duration:${rnd(2, 3.4).toFixed(2)}s;--r:${rnd(-360, 360) | 0}deg`;
      fx.appendChild(p); setTimeout(() => p.remove(), 5200);
    }
  }
  function starRow(n, max = 3) {
    let h = "";
    for (let i = 0; i < max; i++) h += `<svg class="st ${i < n ? "on" : ""}" style="animation-delay:${.25 + i * .18}s" viewBox="0 0 24 24"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`;
    return h;
  }
  let toastT = 0;
  function toast(msg, anchor) {
    const t = $("#toast"); if (!t) return;
    t.textContent = msg; t.hidden = false;
    t.style.top = anchor && anchor.clientHeight ? Math.max(60, anchor.getBoundingClientRect().bottom - 52) + "px" : "";
    t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800);
  }

  /* ---------- คลังคำ ---------- */
  function parseCustom(text) {
    const words = [], errs = [], seen = new Set();
    String(text || "").split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      const m = line.match(/^([^=:\t]*)[=:\t]?(.*)$/);
      const w = normalize(m[1]), mean = (m[2] || "").trim();
      const chars = [...w];
      if (!w) { errs.push(`บรรทัด ${i + 1} ยังไม่มีคำ`); return; }
      const bad = chars.filter(c => !KB_SET.has(c));
      if (bad.length) { errs.push(`บรรทัด ${i + 1} มีตัว ${[...new Set(bad)].join(" ")} ที่แป้นไม่มี`); return; }
      if (chars.length < 2 || chars.length > 12) { errs.push(`บรรทัด ${i + 1} ยาว ${chars.length} ตัว (ได้ 2–12 ตัว)`); return; }
      const sh = shape(chars);
      if (sh.err) { errs.push(`บรรทัด ${i + 1} ${sh.err}`); return; }
      if (seen.has(w)) return;
      seen.add(w); words.push([w, mean]);
    });
    return { words, errs };
  }
  const customWords = () => parseCustom(store.get("kp-mw-custom", "")).words;
  function pool(set) {
    if (set === "custom") return customWords().map(([w, m]) => ({ w, m, lv: "custom" }));
    const lvls = set === "mix" ? Object.keys(window.MW_WORDS) : [set];
    return lvls.flatMap(lv => (window.MW_WORDS[lv] || []).map(([w, m]) => ({ w, m, lv })));
  }
  const DEF = { set: "p-high", q: 5, time: 60, tries: 6, hint: "position", mean: "show", give: 1 };
  const loadCfg = () => Object.assign({}, DEF, store.get("kp-mw-cfg", {}));

  return { $, $$, rnd, shuffle, fmt, esc, store, LEVEL_NAME, KB_ROWS, KB_SET, kind, isConsonant, normalize, split, glyph,
    shape, shapeOf, judge, pickGiven, gridHTML, kbHTML, paintKeys, Entry, NEED, SFX, bindSound, owlSVG, owlMood, sky,
    burst, burstAt, starRain, starRow, toast, parseCustom, customWords, pool, DEF, loadCfg };
})();
