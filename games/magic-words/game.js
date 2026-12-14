/* คาถาศัพท์คณิต (โรงเรียนเวทมนตร์)
   - ทายศัพท์คณิตศาสตร์ภาษาไทย ช่องละ 1 ตัวอักษร (พยัญชนะ สระ วรรณยุกต์ แยกกัน)
   - คำใบ้แบบตัวเลขในใจ ● ตัวถูกช่องถูก ○ มีตัวนี้แต่ผิดช่อง
   - เลือกชุดคำ จำนวนข้อ เวลาต่อข้อ จำนวนครั้ง รูปแบบคำใบ้ และการแสดงความหมาย
   - ครูเพิ่มคำของตัวเองได้ (เก็บในเครื่อง) */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => s < 60 ? `${s} วิ` : `${(s / 60) | 0} นาที${s % 60 ? ` ${s % 60} วิ` : ""}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ข้าม */ } }
  };

  const LEVEL_NAME = { "p-low": "ป.1–3", "p-high": "ป.4–6", "m-low": "ม.1–3", "m-high": "ม.4–6", custom: "คำของครู" };

  /* ---------- แป้นพิมพ์ไทย (เรียงตามลำดับตัวอักษร) ---------- */
  const KB_ROWS = [
    "กขคฆงจฉชซฌญ",
    "ฎฏฐฑฒณดตถทธ",
    "นบปผฝพฟภมยร",
    "ฤลวศษสหฬอฮ",
    "ะัาำิีึืุู็",
    "เแโใไ่้๊๋์ๆ"
  ];
  const KB_SET = new Set([...KB_ROWS.join("")]);
  const COMBINING = new Set([..."ัิีึืุู็่้๊๋์ํ"]);
  // แสดงสระบน ล่าง และวรรณยุกต์บนวงกลมจุด ให้เห็นชัดเมื่ออยู่ช่องเดียว
  const glyph = ch => COMBINING.has(ch) ? `<span class="cm">◌${ch}</span>` : esc(ch);
  const normalize = s => String(s).normalize("NFC").replace(/[\s​-‍﻿]/g, "").replace(/ํา/g, "ำ");
  const split = w => [...normalize(w)];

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
      start() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .08, d: .3, type: "triangle", v: .12 })); },
      solved() {
        const m = [659, 784, 988, 1319, 1175, 1568];
        m.forEach((f, i) => tone(f, { t: i * .1, d: .35, type: "triangle", v: .14 }));
        for (let i = 0; i < 10; i++) tone(rnd(1800, 3600), { t: .5 + i * .06, d: .18, v: .035 });
      },
      fail() { [494, 440, 392, 330].forEach((f, i) => tone(f, { t: i * .2, d: .4, type: "triangle", v: .12 })); tone(110, { t: .7, d: .6, v: .12, f2: 70 }); },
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
  const syncSound = () => $$("[data-sound]").forEach(b => { b.classList.toggle("muted", !SFX.on); b.setAttribute("aria-pressed", String(SFX.on)); });
  $$("[data-sound]").forEach(b => b.addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); SFX.tap(); }));
  syncSound();
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  /* ---------- นกฮูกพ่อมด ---------- */
  function owlSVG() {
    return `<svg class="owl" viewBox="0 0 120 130" aria-hidden="true">
      <ellipse cx="60" cy="124" rx="30" ry="5" fill="#000" opacity=".25"/>
      <path d="M22 78c0-24 16-38 38-38s38 14 38 38c0 26-17 44-38 44S22 104 22 78z" fill="#8b6bd6"/>
      <path d="M36 88c0-12 11-20 24-20s24 8 24 20c0 16-11 26-24 26S36 104 36 88z" fill="#e9dcff"/>
      <path d="M44 84q4 3 8 0M56 92q4 3 8 0M68 84q4 3 8 0M50 100q4 3 8 0M62 100q4 3 8 0" fill="none" stroke="#b9a2ec" stroke-width="2" stroke-linecap="round"/>
      <path class="wing-l" d="M24 76c-8 10-8 26 2 34 4-12 6-22 4-34z" fill="#6f51bd"/>
      <path class="wing-r" d="M96 76c8 10 8 26-2 34-4-12-6-22-4-34z" fill="#6f51bd"/>
      <circle cx="44" cy="66" r="14" fill="#fff"/><circle cx="76" cy="66" r="14" fill="#fff"/>
      <g class="e-ok"><circle cx="46" cy="67" r="7" fill="#22173f"/><circle cx="74" cy="67" r="7" fill="#22173f"/><circle cx="48.5" cy="64.5" r="2.4" fill="#fff"/><circle cx="76.5" cy="64.5" r="2.4" fill="#fff"/></g>
      <g class="e-happy" fill="none" stroke="#22173f" stroke-width="3.6" stroke-linecap="round"><path d="M37 69q7-9 14 0M69 69q7-9 14 0"/></g>
      <g class="e-oops" fill="none" stroke="#22173f" stroke-width="3.4" stroke-linecap="round"><path d="M39 62l10 9M49 62l-10 9M71 62l10 9M81 62l-10 9"/></g>
      <path d="M55 74h10l-5 9z" fill="#ffb636"/>
      <ellipse cx="33" cy="80" rx="5" ry="3" fill="#ff9fc6" opacity=".6"/><ellipse cx="87" cy="80" rx="5" ry="3" fill="#ff9fc6" opacity=".6"/>
      <path d="M30 52q30-12 60 0l-4 4q-26-8-52 0z" fill="#2c2370"/>
      <path class="hat" d="M34 50 62 4c2-3 6-2 6 2l-2 10 22 34q-28-9-54 0z" fill="#3c2f95"/>
      <path d="M38 47q24-8 48 0l-2 5q-22-6-44 0z" fill="#ffcf4a"/>
      <path class="h-star" d="m58 26 2 4.4 4.8.6-3.5 3.3.9 4.7-4.2-2.3-4.2 2.3.9-4.7-3.5-3.3 4.8-.6z" fill="#ffe27a"/>
      <circle cx="73" cy="34" r="2" fill="#bfe7ff"/><circle cx="66" cy="16" r="1.6" fill="#bfe7ff"/>
    </svg>`;
  }
  function owlMood(el, mood) { el.classList.remove("happy", "oops"); if (mood) el.classList.add(mood); }
  ["#heroOwl", "#buddyOwl", "#pauseOwl", "#rOwl", "#fOwl"].forEach(s => { $(s).innerHTML = owlSVG(); });

  /* ---------- ฉากท้องฟ้า ---------- */
  (function sky() {
    const st = $("#stars"); let h = "";
    for (let i = 0; i < 70; i++) {
      const s = rnd(1, 2.8);
      h += `<i style="left:${rnd(0, 100)}%;top:${rnd(0, 72)}%;width:${s}px;height:${s}px;animation-delay:${rnd(0, 4).toFixed(2)}s;animation-duration:${rnd(2.4, 5).toFixed(2)}s"></i>`;
    }
    st.innerHTML = h;
    const cd = $("#candles"); h = "";
    [[6, 22], [16, 38], [84, 26], [93, 44], [28, 12], [72, 14]].forEach(([x, y], i) => {
      h += `<div class="candle" style="left:${x}%;top:${y}%;animation-delay:${(-i * 1.3).toFixed(1)}s;--s:${rnd(.75, 1.05).toFixed(2)}"><i class="flame"></i></div>`;
    });
    cd.innerHTML = h;
  })();

  /* ---------- ประกายเวทมนตร์ ---------- */
  const fx = $("#fx");
  function burst(x, y, n = 14, spread = 90, colors = ["#ffe27a", "#c9a6ff", "#8fe8ff", "#fff"]) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "spark" + (Math.random() < .4 ? " star" : "");
      const a = rnd(0, Math.PI * 2), r = rnd(spread * .4, spread);
      p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--c:${colors[i % colors.length]};animation-duration:${rnd(.6, 1.1).toFixed(2)}s`;
      fx.appendChild(p); setTimeout(() => p.remove(), 1300);
    }
  }
  function burstAt(el, n, spread) { const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, spread); }
  function starRain(n = 60) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "fall";
      p.style.cssText = `left:${rnd(0, 100)}vw;--c:${["#ffe27a", "#c9a6ff", "#8fe8ff", "#ff9fd2"][i % 4]};animation-delay:${rnd(0, 1.4).toFixed(2)}s;animation-duration:${rnd(2, 3.4).toFixed(2)}s;--r:${rnd(-360, 360) | 0}deg`;
      fx.appendChild(p); setTimeout(() => p.remove(), 5200);
    }
  }

  /* ---------- คลังคำของครู ---------- */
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
      if (seen.has(w)) return;
      seen.add(w); words.push([w, mean]);
    });
    return { words, errs };
  }
  let customText = store.get("kp-mw-custom", "");
  let custom = parseCustom(customText).words;

  /* ---------- ตั้งค่า ---------- */
  const DEF = { set: "p-high", q: 5, time: 60, tries: 6, hint: "position", mean: "show" };
  const cfg = Object.assign({}, DEF, store.get("kp-mw-cfg", {}));
  const SEGS = { segSet: "set", segQ: "q", segTime: "time", segTries: "tries", segHint: "hint", segMean: "mean" };

  function pool(set) {
    if (set === "custom") return custom.map(([w, m]) => ({ w, m, lv: "custom" }));
    const lvls = set === "mix" ? Object.keys(window.MW_WORDS) : [set];
    return lvls.flatMap(lv => (window.MW_WORDS[lv] || []).map(([w, m]) => ({ w, m, lv })));
  }

  function renderSetup() {
    Object.entries(SEGS).forEach(([id, key]) => {
      $$(`#${id} button`).forEach(b => {
        const on = String(cfg[key]) === b.dataset.v;
        b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on); b.classList.toggle("on", on);
      });
    });
    $("#customCount").textContent = custom.length;
    const n = pool(cfg.set).length, note = $("#optNote");
    if (cfg.set === "custom" && !n) {
      note.textContent = "ยังไม่มีคำของครู กดเพิ่มคำก่อนเริ่มเล่น"; note.className = "opt-note warn";
    } else if (n < cfg.q) {
      note.textContent = `ชุดนี้มี ${n} คำ จะเล่น ${n} ข้อ`; note.className = "opt-note";
    } else {
      note.textContent = ""; note.className = "opt-note";
    }
    $("#btnStart").disabled = !n;
  }
  Object.entries(SEGS).forEach(([id, key]) => {
    $("#" + id).addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const v = b.dataset.v;
      cfg[key] = /^\d+$/.test(v) ? +v : v;
      store.set("kp-mw-cfg", cfg); SFX.tap(); renderSetup();
    });
  });
  $("#splitDemo").innerHTML = split("สมการ").map(c => `<i class="tile sm">${glyph(c)}</i>`).join("");
  renderSetup();

  /* ---------- ตัวแก้ไขคำของครู ---------- */
  function wStatus() {
    const { words, errs } = parseCustom($("#wText").value);
    const s = $("#wStatus");
    s.innerHTML = `<b>ใช้ได้ ${words.length} คำ</b>` + (errs.length ? `<span class="w-err">${errs.slice(0, 4).map(esc).join("<br>")}${errs.length > 4 ? `<br>และอีก ${errs.length - 4} บรรทัด` : ""}</span>` : "");
  }
  $("#btnEditWords").addEventListener("click", () => { $("#wText").value = customText; wStatus(); openModal("#mWords"); setTimeout(() => $("#wText").focus(), 50); });
  $("#wText").addEventListener("input", wStatus);
  $("#btnWCancel").addEventListener("click", () => closeModal("#mWords"));
  $("#btnWSave").addEventListener("click", () => {
    customText = $("#wText").value; store.set("kp-mw-custom", customText);
    custom = parseCustom(customText).words;
    if (custom.length) cfg.set = "custom";
    store.set("kp-mw-cfg", cfg);
    closeModal("#mWords"); renderSetup(); SFX.magic();
  });

  function openModal(s) { const m = $(s); m.hidden = false; requestAnimationFrame(() => m.classList.add("show")); }
  function closeModal(s) { const m = $(s); m.classList.remove("show"); m.hidden = true; }

  /* ---------- เกม ---------- */
  let G = null, token = 0;

  function startGame() {
    const p = shuffle(pool(cfg.set));
    if (!p.length) return;
    G = {
      cfg: Object.assign({}, cfg),
      words: p.slice(0, Math.min(cfg.q, p.length)),
      idx: -1, results: [], stars: 0
    };
    $("#sSetup").hidden = true; $("#sPlay").hidden = false;
    document.body.classList.add("in-play");
    $("#qTotal").textContent = G.words.length;
    $("#starTotal").textContent = 0;
    buildKeyboard();
    SFX.start();
    nextWord();
  }

  function nextWord() {
    token++;
    G.idx++;
    if (G.idx >= G.words.length) return finish();
    const W = G.words[G.idx];
    Object.assign(G, {
      chars: split(W.w), guesses: [], cur: [], known: [], revealed: 0, meanShown: G.cfg.mean === "show",
      meanUsed: false, keyState: {}, over: false, busy: false, paused: false,
      remain: G.cfg.time, elapsed: 0
    });
    G.known = G.chars.map(() => 0);
    $("#qNo").textContent = G.idx + 1;
    $("#clueLevel").textContent = LEVEL_NAME[W.lv];
    $("#clueLen").textContent = `${G.chars.length} ตัวอักษร`;
    renderClue();
    renderKnown();
    renderBoard();
    renderKeys();
    sizeBoard();
    say(G.idx === 0 ? "อ่านความหมายให้ดี\nแล้วร่ายคาถาแรกเลย" : pickMsg(["คาถาใหม่มาแล้ว\nลองดูนะ", "ข้อต่อไป\nสู้ ๆ นะนักเวทน้อย", "อีกคาถาหนึ่ง\nตั้งใจอ่านความหมายนะ"]));
    owlMood($("#buddyOwl"), "");
    startClock();
  }
  const pickMsg = a => a[(Math.random() * a.length) | 0];

  function renderClue() {
    const W = G.words[G.idx];
    const txt = $("#clueTxt"), bm = $("#btnMean");
    if (G.meanShown) {
      txt.textContent = W.m || "ครูไม่ได้ใส่ความหมายไว้ ลองเดาจากจำนวนตัวอักษรนะ";
      txt.classList.remove("hidden-mean");
    } else {
      txt.textContent = "ความหมายถูกผนึกไว้ กดดูความหมายได้ (เสียดาว 1 ดวง)";
      txt.classList.add("hidden-mean");
    }
    bm.hidden = G.meanShown;
    const maxRev = maxReveal();
    $("#letterLeft").textContent = maxRev - G.revealed;
    $("#btnLetter").disabled = G.revealed >= maxRev || G.over || G.known.every(Boolean);
  }
  const maxReveal = () => G.chars.length <= 4 ? 1 : 2;

  function renderKnown() {
    $("#known").innerHTML = G.chars.map((c, i) => G.known[i]
      ? `<i class="tile kn ${G.known[i] === 2 ? "rev" : ""}">${glyph(c)}</i>`
      : `<i class="tile kn empty">?</i>`).join("");
  }

  function judge(g, a) {
    const n = a.length, mark = Array(n).fill(0), left = {};
    for (let i = 0; i < n; i++) {
      if (g[i] === a[i]) mark[i] = 2;
      else left[a[i]] = (left[a[i]] || 0) + 1;
    }
    for (let i = 0; i < n; i++) if (mark[i] === 0 && left[g[i]] > 0) { mark[i] = 1; left[g[i]]--; }
    return { mark, exact: mark.filter(m => m === 2).length, near: mark.filter(m => m === 1).length };
  }

  function rowHTML(g, r, k, fresh) {
    const pos = G.cfg.hint === "position";
    const cells = g.map((c, i) => {
      const st = pos ? ["none", "near", "exact"][r.mark[i]] : "done";
      const dot = pos ? `<span class="mk">${r.mark[i] === 2 ? '<i class="dot full"></i>' : r.mark[i] === 1 ? '<i class="dot hollow"></i>' : ""}</span>` : "";
      return `<div class="cell"><i class="tile ${st}" style="animation-delay:${fresh ? i * 90 : 0}ms">${glyph(c)}</i>${dot}</div>`;
    }).join("");
    let side = `<span class="word">${esc(g.join(""))}</span>`;
    if (!pos) {
      const dots = '<i class="dot full sm"></i>'.repeat(r.exact) + '<i class="dot hollow sm"></i>'.repeat(r.near);
      side += `<span class="dots">${dots || '<span class="none-txt">ไม่มีตัวที่ถูก</span>'}</span>`;
    }
    return `<div class="row done${fresh ? " fresh" : ""}"><span class="idx">${k}</span><div class="cells">${cells}</div><div class="side">${side}</div></div>`;
  }

  function renderBoard(freshIdx = -1) {
    const L = G.chars.length, T = G.cfg.tries, pos = G.cfg.hint === "position";
    let h = "";
    G.guesses.forEach((g, k) => { h += rowHTML(g, judge(g, G.chars), k + 1, k === freshIdx); });
    if (!G.over && G.guesses.length < T) {
      const cells = [];
      for (let i = 0; i < L; i++) {
        const c = G.cur[i];
        cells.push(`<div class="cell"><i class="tile cur${c ? " filled" : ""}${i === G.cur.length ? " caret" : ""}">${c ? glyph(c) : ""}</i>${pos ? '<span class="mk"></span>' : ""}</div>`);
      }
      h += `<div class="row now" id="nowRow"><span class="idx">${G.guesses.length + 1}</span><div class="cells">${cells.join("")}</div><div class="side"><span class="word">${esc(G.cur.join(""))}</span></div></div>`;
      for (let k = G.guesses.length + 2; k <= T; k++) {
        h += `<div class="row later"><span class="idx">${k}</span><div class="cells">${Array(L).fill(`<div class="cell"><i class="tile"></i>${pos ? '<span class="mk"></span>' : ""}</div>`).join("")}</div><div class="side"></div></div>`;
      }
    }
    const b = $("#board");
    b.classList.toggle("pos", pos);
    b.innerHTML = h;
    const now = $("#nowRow");
    if (now) {
      const wrap = $("#boardWrap");
      const top = now.offsetTop - wrap.clientHeight / 2 + now.offsetHeight / 2;
      wrap.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  // อัปเดตเฉพาะแถวที่กำลังพิมพ์ ไม่ต้องสร้างกระดานใหม่
  function renderNow(popIdx = -1) {
    const now = $("#nowRow"); if (!now) return;
    const tiles = now.querySelectorAll(".tile");
    tiles.forEach((t, i) => {
      const c = G.cur[i];
      t.className = `tile cur${c ? " filled" : ""}${i === G.cur.length ? " caret" : ""}${i === popIdx ? " pop" : ""}`;
      t.innerHTML = c ? glyph(c) : "";
    });
    now.querySelector(".word").textContent = G.cur.join("");
  }

  function sizeBoard() {
    if (!G || !G.chars) return;
    const wrap = $("#boardWrap"), b = $("#board");
    const L = G.chars.length, T = G.cfg.tries, pos = G.cfg.hint === "position";
    const W = wrap.clientWidth - 8, H = wrap.clientHeight - 8;
    const gap = 5, idxW = 22;
    const sideK = pos ? 2.2 : 2.9;
    const byW = (W - idxW - 12 - gap * (L - 1)) / (L + sideK);
    const rowExtra = pos ? 13 : 0, rowGap = 7;
    const byH = H / T - rowExtra - rowGap;
    let cs = Math.min(byW, byH, 60);
    if (cs < 30) cs = Math.min(byW, 40);
    cs = Math.max(22, Math.floor(cs));
    b.style.setProperty("--cs", cs + "px");
    b.style.setProperty("--side", Math.round(cs * sideK) + "px");
    $("#known").style.setProperty("--ks", Math.min(cs * .8, 40) + "px");
  }
  addEventListener("resize", () => { sizeBoard(); });

  /* ---------- แป้นพิมพ์ ---------- */
  function buildKeyboard() {
    const kb = $("#kb");
    let h = KB_ROWS.map((row, r) => `<div class="k-row${r >= 4 ? " vw" : ""}">${[...row].map(ch => `<button type="button" class="key" data-ch="${ch}" aria-label="${ch}">${glyph(ch)}</button>`).join("")}</div>`).join("");
    h += `<div class="k-row act">
      <button type="button" class="key wide del" data-act="del" aria-label="ลบ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5H20v14H8.5L3 12z"/><path d="m11 9.5 5 5m0-5-5 5"/></svg>ลบ</button>
      <button type="button" class="key wide go" data-act="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 11-11"/><path d="M18 3v3M16.5 4.5h3M20 9.5v2M19 10.5h2M11 3.5v2M10 4.5h2"/></svg>ร่ายคาถา</button>
    </div>`;
    kb.innerHTML = h;
  }
  $("#kb").addEventListener("click", e => {
    const k = e.target.closest(".key"); if (!k) return;
    if (k.dataset.ch) typeCh(k.dataset.ch);
    else if (k.dataset.act === "del") backspace();
    else if (k.dataset.act === "go") submit();
  });
  function renderKeys() {
    $$("#kb .key[data-ch]").forEach(k => {
      const s = G.keyState[k.dataset.ch];
      k.classList.toggle("k-exact", s === 2); k.classList.toggle("k-near", s === 1); k.classList.toggle("k-none", s === 0);
    });
  }

  const canType = () => G && G.chars && !G.over && !G.busy && !G.paused && !$("#sPlay").hidden && $$(".modal:not([hidden])").length === 0;
  function typeCh(ch) {
    if (!canType()) return;
    if (G.cur.length >= G.chars.length) { shakeNow(); SFX.bad(); return; }
    G.cur.push(ch); SFX.tap(); renderNow(G.cur.length - 1);
  }
  function backspace() {
    if (!canType() || !G.cur.length) return;
    G.cur.pop(); SFX.del(); renderNow();
  }
  function shakeNow() { const n = $("#nowRow"); if (!n) return; n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake"); }

  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("#mWords").hidden) return;
    if (e.key === "Escape" && !$("#sPlay").hidden && !$("#pauseCover").hidden) { resume(); return; }
    if (!canType()) return;
    if (e.key === "Backspace") { e.preventDefault(); backspace(); }
    else if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key.length === 1) {
      const ch = normalize(e.key);
      if (KB_SET.has(ch)) { e.preventDefault(); typeCh(ch); flashKey(ch); }
    }
  });
  function flashKey(ch) { const k = $(`#kb .key[data-ch="${ch}"]`); if (!k) return; k.classList.remove("hit"); void k.offsetWidth; k.classList.add("hit"); }

  function submit() {
    if (!canType()) return;
    const L = G.chars.length;
    if (G.cur.length < L) {
      shakeNow(); SFX.bad();
      toast(`ใส่ให้ครบ ${L} ช่องก่อนนะ`);
      return;
    }
    const g = G.cur.slice(), r = judge(g, G.chars);
    G.guesses.push(g); G.cur = [];
    const solved = r.exact === L;
    if (solved) G.over = true;
    G.busy = true;
    // จำสถานะตัวอักษร (เฉพาะคำใบ้ใต้แต่ละช่อง)
    if (G.cfg.hint === "position") {
      g.forEach((c, i) => {
        const m = r.mark[i], old = G.keyState[c];
        if (old === undefined || m > old) G.keyState[c] = m;
        if (m === 2 && !G.known[i]) G.known[i] = 1;
      });
    }
    const lost = !solved && G.guesses.length >= G.cfg.tries;
    if (lost) G.over = true;
    renderBoard(G.guesses.length - 1);
    const my = token;
    g.forEach((c, i) => setTimeout(() => { if (my === token) SFX.flip(G.cfg.hint === "position" ? r.mark[i] : 1, i); }, i * 90 + 120));
    const settle = L * 90 + 420;
    setTimeout(() => {
      if (my !== token) return;
      G.busy = false;
      renderKeys(); renderKnown(); renderClue();
      if (solved) return winWord();
      if (lost) return loseWord("tries");
      const left = G.cfg.tries - G.guesses.length;
      owlMood($("#buddyOwl"), r.exact + r.near ? "" : "oops");
      if (left === 1) say("เหลือโอกาสสุดท้ายแล้ว\nคิดให้ดีนะ");
      else if (!r.exact && !r.near) say("ยังไม่มีตัวไหนอยู่ในคำเลย\nลองตัวอักษรอื่นนะ");
      else if (r.exact >= L - 1) say("เกือบแล้ว\nขาดอีกนิดเดียว");
      else say(`ถูกช่อง ${r.exact} ตัว\nผิดช่อง ${r.near} ตัว`);
    }, settle);
  }

  function starsFor() {
    const used = G.guesses.length, T = G.cfg.tries;
    let s = used <= Math.ceil(T * .4) ? 3 : used <= Math.ceil(T * .7) ? 2 : 1;
    s -= G.revealed + (G.meanUsed ? 1 : 0);
    return Math.max(1, s);
  }

  function winWord() {
    stopClock();
    const s = starsFor();
    record(true, s);
    owlMood($("#buddyOwl"), "happy");
    say(pickMsg(["ร่ายคาถาสำเร็จ\nเก่งมาก", "ถูกต้อง\nพลังเวทเพิ่มขึ้นแล้ว", "ยอดเยี่ยม\nนักเวทตัวจริง"]));
    SFX.solved();
    const row = $$("#board .row.done").pop();
    if (row) {
      row.classList.add("win");
      row.querySelectorAll(".tile").forEach((t, i) => setTimeout(() => burstAt(t, 8, 50), i * 70));
    }
    const my = token;
    setTimeout(() => { if (my === token) showResult(true, s); }, 1300);
  }

  function loseWord(why) {
    stopClock();
    G.over = true; G.busy = false;
    record(false, 0, why);
    owlMood($("#buddyOwl"), "oops");
    say(why === "time" ? "หมดเวลาแล้ว\nคาถาเสื่อมพลัง" : "ใช้โอกาสครบแล้ว\nมาดูเฉลยกัน");
    SFX.fail();
    renderBoard(); renderClue();
    $("#board").classList.add("dim");
    const my = token;
    setTimeout(() => { if (my === token) { $("#board").classList.remove("dim"); showResult(false, 0, why); } }, 1100);
  }

  function record(solved, stars, why) {
    G.stars += stars;
    $("#starTotal").textContent = G.stars;
    G.results.push({ ...G.words[G.idx], solved, stars, used: G.guesses.length, sec: G.elapsed, why });
  }

  function starRow(n, max = 3) {
    let h = "";
    for (let i = 0; i < max; i++) h += `<svg class="st ${i < n ? "on" : ""}" style="animation-delay:${.25 + i * .18}s" viewBox="0 0 24 24"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`;
    return h;
  }

  function showResult(ok, s, why) {
    const W = G.words[G.idx];
    owlMood($("#rOwl"), ok ? "happy" : "oops");
    $("#mResult .m-card").classList.toggle("fail", !ok);
    $("#rTitle").textContent = ok ? "ร่ายคาถาสำเร็จ" : why === "time" ? "หมดเวลา" : "คาถายังไม่สำเร็จ";
    $("#rStars").innerHTML = ok ? starRow(s) : "";
    $("#rStars").hidden = !ok;
    $("#rWord").textContent = W.w;
    $("#rSplit").innerHTML = split(W.w).map(c => `<i class="tile sm exact">${glyph(c)}</i>`).join("");
    $("#rMean").textContent = W.m || "";
    $("#rMean").hidden = !W.m;
    const extra = [];
    if (G.revealed) extra.push(`เสกตัวอักษร ${G.revealed} ครั้ง`);
    if (G.meanUsed) extra.push("เปิดความหมาย");
    $("#rInfo").textContent = ok
      ? `ทาย ${G.guesses.length} ครั้ง ใช้เวลา ${fmt(G.elapsed)}${extra.length ? " · " + extra.join(" · ") : ""}`
      : "คำตอบคือคำนี้ จำไว้ใช้ครั้งหน้านะ";
    $("#btnNext").textContent = G.idx + 1 >= G.words.length ? "ดูผลการสอบ" : "ข้อต่อไป";
    openModal("#mResult");
    if (ok) setTimeout(() => burstAt($("#rStars"), 22, 120), 350);
  }
  $("#btnNext").addEventListener("click", () => { closeModal("#mResult"); SFX.tap(); nextWord(); });

  function finish() {
    stopClock();
    const n = G.words.length, ok = G.results.filter(r => r.solved).length, max = n * 3;
    const tot = G.results.reduce((a, r) => a + r.sec, 0);
    $("#fTitle").textContent = ok === n ? "สอบผ่านเกียรตินิยม" : ok >= n / 2 ? "สอบผ่านแล้ว" : "ฝึกอีกนิดนะนักเวทน้อย";
    $("#fSum").innerHTML = `<span>ร่ายสำเร็จ ${ok} จาก ${n} คาถา</span><span>ดาว ${G.stars} จาก ${max} ดวง · ใช้เวลา ${fmt(tot)}</span>`;
    const pct = G.stars / max;
    $("#fStars").innerHTML = starRow(pct >= .8 ? 3 : pct >= .45 ? 2 : pct > 0 ? 1 : 0);
    $("#fList").innerHTML = G.results.map(r => `<li class="${r.solved ? "ok" : "no"}">
      <span class="fl-ic">${r.solved ? '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>'}</span>
      <span class="fl-w">${esc(r.w)}</span>
      <span class="fl-s">${r.solved ? "★".repeat(r.stars) + "<i>" + "★".repeat(3 - r.stars) + "</i>" : r.why === "time" ? "หมดเวลา" : "ไม่สำเร็จ"}</span></li>`).join("");
    owlMood($("#fOwl"), ok >= n / 2 ? "happy" : "");
    openModal("#mFinal");
    if (ok) { SFX.final(); starRain(ok === n ? 90 : 50); }
    else SFX.fail();
  }
  $("#btnAgain").addEventListener("click", () => { closeModal("#mFinal"); startGame(); });
  $("#btnToSetup").addEventListener("click", () => { closeModal("#mFinal"); toSetup(); });

  function toSetup() {
    token++; stopClock(); G = null;
    $("#pauseCover").hidden = true;
    $$(".modal").forEach(m => { m.classList.remove("show"); m.hidden = true; });
    $("#sPlay").hidden = true; $("#sSetup").hidden = false;
    document.body.classList.remove("in-play");
    renderSetup();
  }

  /* ---------- คำใบ้ ---------- */
  $("#btnMean").addEventListener("click", () => {
    if (!G || G.meanShown || G.over || G.paused) return;
    G.meanShown = true; G.meanUsed = true;
    renderClue(); SFX.magic(); burstAt($("#clueTxt"), 16, 90);
    say("ผนึกคลายแล้ว\nอ่านความหมายได้เลย");
  });
  $("#btnLetter").addEventListener("click", () => {
    if (!G || G.over || G.busy || G.paused || G.revealed >= maxReveal()) return;
    const free = G.known.map((k, i) => k ? -1 : i).filter(i => i >= 0);
    if (!free.length) return;
    const i = free[(Math.random() * free.length) | 0];
    G.known[i] = 2; G.revealed++;
    renderKnown(); renderClue(); SFX.magic();
    const t = $$("#known .tile")[i]; if (t) { t.classList.add("pop"); burstAt(t, 14, 60); }
    say(`ช่องที่ ${i + 1}\nคือตัว ${G.chars[i]}`);
  });

  /* ---------- เวลา ---------- */
  let clockT = 0;
  function startClock() {
    stopClock();
    paintClock();
    const my = token;
    clockT = setInterval(() => {
      if (my !== token || !G || G.paused || G.over || $$(".modal:not([hidden])").length) return;
      G.elapsed++;
      if (G.cfg.time) {
        G.remain--;
        if (G.remain <= 5 && G.remain > 0) SFX.tick();
        if (G.remain === 10) say("เหลือ 10 วิ\nรีบหน่อยนะ");
        if (G.remain <= 0) { G.remain = 0; paintClock(); return loseWord("time"); }
      }
      paintClock();
    }, 1000);
  }
  function stopClock() { clearInterval(clockT); clockT = 0; }
  function paintClock() {
    const c = $("#clock"), t = $("#clockTxt");
    if (!G.cfg.time) { t.textContent = fmt(G.elapsed); c.className = "clock unl"; return; }
    t.textContent = fmt(G.remain);
    c.className = "clock" + (G.remain <= 10 ? " low" : "");
    c.style.setProperty("--p", (G.remain / G.cfg.time).toFixed(3));
  }

  /* ---------- พักเกม ---------- */
  function pause() {
    if (!G || G.over || G.paused || !$("#mConfirm").hidden) return;
    G.paused = true; $("#pauseCover").hidden = false; owlMood($("#pauseOwl"), "");
  }
  function resume() { if (!G) return; G.paused = false; $("#pauseCover").hidden = true; SFX.tap(); }
  $("#btnPause").addEventListener("click", () => { SFX.tap(); pause(); });
  $("#btnResume").addEventListener("click", resume);
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && G.cfg.time && !$("#sPlay").hidden) pause(); });

  $("#btnHome").addEventListener("click", () => {
    if (!G) return toSetup();
    G.paused = true; openModal("#mConfirm");
  });
  $("#btnStay").addEventListener("click", () => { closeModal("#mConfirm"); if (G) G.paused = !$("#pauseCover").hidden; });
  $("#btnLeave").addEventListener("click", () => { closeModal("#mConfirm"); toSetup(); });

  $("#btnStart").addEventListener("click", startGame);

  /* ---------- ข้อความ ---------- */
  function say(msg) {
    const b = $("#bubble");
    b.innerHTML = String(msg).split("\n").map(s => `<span>${esc(s)}</span>`).join("");
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    // จอเล็กซ่อนนกฮูกไว้ จึงแสดงเป็นข้อความลอยแทน
    if (!b.offsetParent && !$("#sPlay").hidden) toast(String(msg).replace(/\n/g, " "));
  }
  let toastT = 0;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    // วางไว้ล่างกระดานทาย ไม่บังความหมายของคำ
    const w = $("#boardWrap");
    t.style.top = !$("#sPlay").hidden && w.clientHeight ? Math.max(60, w.getBoundingClientRect().bottom - 52) + "px" : "";
    t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800);
  }
})();
