/* เกม “ตัวเลขในใจคืออะไร” */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ---------- ค่าตั้งต้น (จำค่าที่ครูตั้งล่าสุดไว้) ---------- */
  const DEFAULTS = { digits: 4, maxGuess: 20, fullScore: 20, fullWithin: 5, hint: "summary", repeat: 0 };
  let cfg = { ...DEFAULTS };
  try { cfg = { ...DEFAULTS, ...JSON.parse(localStorage.getItem("kp-mind-cfg") || "{}") }; } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem("kp-mind-cfg", JSON.stringify(cfg)); } catch (e) {} };

  /* ---------- คะแนน ----------
     ทายถูกภายใน fullWithin ครั้งแรก = คะแนนเต็ม
     หลังจากนั้นลดลงทีละน้อยเท่าๆ กัน จนถึงครั้งสุดท้าย (ยังได้อย่างน้อย 1 คะแนน)
     ครบทุกครั้งแล้วยังไม่ถูก = 0 คะแนน */
  function pointsFor(n, c = cfg) {
    if (n > c.maxGuess) return 0;
    if (n <= c.fullWithin) return c.fullScore;
    const steps = c.maxGuess - c.fullWithin + 1;
    return Math.max(1, Math.round(c.fullScore * (c.maxGuess - n + 1) / steps));
  }
  function renderScoreTable(el, c = cfg) {
    const cells = [];
    for (let n = 1; n <= c.maxGuess; n++) cells.push(`<span class="${n <= c.fullWithin ? "top" : ""}">ครั้งที่ ${n}<b>${pointsFor(n, c)}</b></span>`);
    cells.push(`<span>ไม่ถูก<b>0</b></span>`);
    el.innerHTML = cells.join("");
  }
  function renderScoreText() {
    $("#scoreText").innerHTML = `ทายถูกภายใน <b>${cfg.fullWithin} ครั้งแรก</b> ได้คะแนนเต็ม <b>${cfg.fullScore} คะแนน</b> หลังจากนั้นคะแนนจะลดลงเรื่อยๆ ถ้าทายครบ <b>${cfg.maxGuess} ครั้ง</b> แล้วยังไม่ถูก จะได้ <b>0 คะแนน</b>`;
    renderScoreTable($("#ruleScoreTable"));
  }


  /* ---------- เสียงเอฟเฟกต์ (สังเคราะห์สด ไม่ต้องโหลดไฟล์) ---------- */
  const SFX = (() => {
    let ctx = null, master = null, on = true;
    try { on = localStorage.getItem("kp-mind-sound") !== "0"; } catch (e) { /* ข้าม */ }
    function ac() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = .55;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(f, o = {}) {
      if (!on) return; const c = ac(); if (!c) return;
      const { t = 0, d = .15, type = "sine", v = .25, f2 = null, a = .006 } = o;
      const s0 = c.currentTime + t, osc = c.createOscillator(), g = c.createGain();
      osc.type = type; osc.frequency.setValueAtTime(f, s0);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, s0 + d);
      g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(v, s0 + a);
      g.gain.exponentialRampToValueAtTime(.0001, s0 + d);
      osc.connect(g); g.connect(master); osc.start(s0); osc.stop(s0 + d + .05);
    }
    let nbuf = null;
    function noise(o = {}) {
      if (!on) return; const c = ac(); if (!c) return;
      const { t = 0, d = .25, v = .15, f = 900, f2 = null, q = .9 } = o;
      if (!nbuf) { nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const ch = nbuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; }
      const s0 = c.currentTime + t, src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
      src.buffer = nbuf; bp.type = "bandpass"; bp.Q.value = q; bp.frequency.setValueAtTime(f, s0);
      if (f2) bp.frequency.exponentialRampToValueAtTime(f2, s0 + d);
      g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(v, s0 + d * .3); g.gain.exponentialRampToValueAtTime(.0001, s0 + d);
      src.connect(bp); bp.connect(g); g.connect(master); src.start(s0); src.stop(s0 + d + .05);
    }
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const api = {
      get on() { return on; },
      set on(v) { on = v; try { localStorage.setItem("kp-mind-sound", v ? "1" : "0"); if (v) ac(); } catch (e) { /* ข้าม */ } },
      unlock() { if (on) ac(); },
      key() { tone(640, { d: .07, type: "triangle", v: .16 }); tone(1280, { d: .03, v: .04 }); },
      del() { tone(360, { d: .09, type: "triangle", v: .14, f2: 240 }); },
      tap() { tone(520, { d: .06, type: "sine", v: .12 }); },
      nav() { noise({ d: .35, v: .07, f: 500, f2: 2400 }); tone(392, { d: .25, v: .07, f2: 523 }); },
      lock() { tone(1200, { d: .04, type: "square", v: .05 }); tone(220, { t: .05, d: .18, type: "triangle", v: .2, f2: 140 }); noise({ t: .04, d: .12, v: .08, f: 2500 }); },
      start() { [220, 277.18, 329.63, 415.3].forEach((f, i) => tone(f, { t: i * .09, d: 1.2, type: "sine", v: .09, a: .25 })); noise({ d: 1.1, v: .05, f: 300, f2: 1800 }); },
      submit() { noise({ d: .28, v: .1, f: 700, f2: 3200 }); },
      flip(i) { tone(820 + i * 55, { d: .05, type: "triangle", v: .07 }); },
      exact(i) { const f = NOTES[Math.min(i + 2, NOTES.length - 1)]; tone(f, { d: .5, v: .16 }); tone(f * 2, { d: .35, v: .05 }); },
      near(i) { tone(NOTES[Math.min(i, NOTES.length - 1)] * .75, { d: .35, type: "triangle", v: .12 }); },
      none() { tone(150, { d: .3, type: "sine", v: .22, f2: 90 }); noise({ d: .15, v: .05, f: 200 }); },
      error() { tone(200, { d: .12, type: "square", v: .06 }); tone(180, { t: .12, d: .14, type: "square", v: .06 }); },
      peek() { tone(980, { d: .12, v: .08, f2: 1400 }); },
      win() {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, { t: i * .1, d: .7, type: "triangle", v: .15 }));
        [1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, { t: .55 + i * .02, d: 1.4, v: .08, a: .02 }));
        for (let i = 0; i < 8; i++) tone(1800 + Math.random() * 1600, { t: .6 + i * .07, d: .2, v: .035 });
        noise({ t: .5, d: .9, v: .05, f: 4000 });
      },
      lose() { [392, 349.23, 311.13, 261.63].forEach((f, i) => tone(f, { t: i * .18, d: .55, type: "triangle", v: .13 })); tone(98, { t: .7, d: 1, v: .15 }); },
      reveal(i) { tone(NOTES[i % NOTES.length], { d: .3, type: "triangle", v: .1 }); },
      tick() { tone(1500, { d: .025, type: "square", v: .025 }); }
    };
    // เสียงต้องไม่ทำให้เกมสะดุด: ถ้าเบราว์เซอร์เล่นเสียงไม่ได้ ให้เงียบไปเฉยๆ
    Object.keys(api).forEach(k => {
      const d = Object.getOwnPropertyDescriptor(api, k);
      if (typeof d.value === "function") { const fn = d.value; api[k] = (...a) => { try { fn(...a); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ } }; }
    });
    return api;
  })();
  const soundBtn = $("#soundBtn");
  const syncSound = () => { soundBtn.setAttribute("aria-pressed", SFX.on); soundBtn.classList.toggle("muted", !SFX.on); };
  syncSound();
  soundBtn.addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); if (SFX.on) SFX.tap(); });
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });
  addEventListener("keydown", () => SFX.unlock(), { once: true });
  // เสียงคลิกเบาๆ ให้ปุ่มทั่วไป (ปุ่มที่มีเสียงเฉพาะจะเล่นเสียงของตัวเอง)
  document.addEventListener("click", e => {
    const b = e.target.closest(".btn-soft,.ghost,.seg button,.stepper button");
    if (b && !b.disabled && b.id !== "peek") SFX.tap();
  });

  /* ---------- สลับหน้าจอ ---------- */
  const screens = { rules: $("#sRules"), setup: $("#sSetup"), secret: $("#sSecret"), play: $("#sPlay") };
  let screen = "rules";
  function show(name) {
    Object.entries(screens).forEach(([k, el]) => { el.hidden = k !== name; });
    screen = name;
    $("#toRules").hidden = name === "rules";
    scrollTo({ top: 0 });
    if (name === "rules") renderScoreText();
    if (name === "setup") renderSetup();
  }
  $("#toRules").addEventListener("click", () => {
    if (screen === "play" && game && !game.over && game.guesses.length && !confirm("ออกจากเกมนี้เพื่อไปดูกติกาไหม? เกมที่กำลังเล่นจะหายไป")) return;
    show("rules");
  });
  $("#goSetup").addEventListener("click", () => { show("setup"); SFX.nav(); });
  $("#backRules").addEventListener("click", () => show("rules"));
  $("#backSetup").addEventListener("click", () => show("setup"));

  /* ---------- หน้าตั้งค่า ---------- */
  const digitSeg = $("#digitSeg");
  for (let d = 3; d <= 7; d++) digitSeg.insertAdjacentHTML("beforeend", `<button type="button" role="radio" data-d="${d}">${d}<small>หลัก</small></button>`);
  const LIMITS = { maxGuess: [1, 50], fullScore: [1, 1000], fullWithin: [1, 50] };
  function clampCfg() {
    for (const [k, [lo, hi]] of Object.entries(LIMITS)) cfg[k] = Math.min(hi, Math.max(lo, Math.round(+cfg[k] || DEFAULTS[k])));
    if (cfg.fullWithin > cfg.maxGuess) cfg.fullWithin = cfg.maxGuess;
  }
  function renderSetup() {
    clampCfg();
    $$("#digitSeg button").forEach(b => b.setAttribute("aria-checked", +b.dataset.d === cfg.digits));
    $$("#hintSeg button").forEach(b => b.setAttribute("aria-checked", b.dataset.hint === cfg.hint));
    $$("#repeatSeg button").forEach(b => b.setAttribute("aria-checked", +b.dataset.repeat === cfg.repeat));
    for (const k of Object.keys(LIMITS)) { const el = $("#" + k); if (document.activeElement !== el) el.value = cfg[k]; }
    renderScoreTable($("#setupScoreTable"));
    saveCfg();
  }
  digitSeg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cfg.digits = +b.dataset.d; renderSetup(); } });
  $("#hintSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cfg.hint = b.dataset.hint; renderSetup(); } });
  $("#repeatSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { cfg.repeat = +b.dataset.repeat; renderSetup(); } });
  $$("[data-step]").forEach(b => b.addEventListener("click", () => {
    const [k, d] = b.dataset.step.split(":");
    cfg[k] = (+cfg[k] || 0) + +d;
    renderSetup();
  }));
  Object.keys(LIMITS).forEach(k => {
    const el = $("#" + k);
    el.addEventListener("input", () => { if (el.value !== "") { cfg[k] = +el.value; clampCfg(); renderScoreTable($("#setupScoreTable")); saveCfg(); } });
    el.addEventListener("change", renderSetup);
  });
  $("#goSecret").addEventListener("click", () => { renderSetup(); openSecret(); SFX.nav(); });

  /* ---------- แป้นตัวเลข ---------- */
  function buildPad(el, onKey, okLabel) {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"];
    el.innerHTML = keys.map(k => k === "del" ? `<button type="button" class="key del" data-k="del" aria-label="ลบ">ลบ</button>`
      : k === "ok" ? `<button type="button" class="key ok" data-k="ok">${okLabel}</button>`
      : `<button type="button" class="key" data-k="${k}">${k}</button>`).join("");
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b || b.disabled) return;
      const k = b.dataset.k;
      if (k === "del") SFX.del(); else if (k !== "ok") SFX.key();
      ripple(b, e);
      onKey(k); b.blur();
    });
  }
  function ripple(b, e) {
    if (b.closest(".quiet")) return; // แป้นรหัสลับ: ไม่แสดงว่ากดปุ่มไหน
    const r = b.getBoundingClientRect(), x = (e.clientX || r.left + r.width / 2) - r.left, y = (e.clientY || r.top + r.height / 2) - r.top;
    const w = document.createElement("i"); w.className = "rip"; w.style.left = x + "px"; w.style.top = y + "px";
    b.appendChild(w); setTimeout(() => w.remove(), 600);
  }
  const boxHTML = (val, cls = "") => `<div class="box ${cls}"><span>${val}</span></div>`;

  /* ---------- หน้ากรอกตัวเลขในใจ ---------- */
  let secret = "";
  function openSecret() {
    secret = "";
    $("#secretDigits").textContent = cfg.digits;
    document.documentElement.style.setProperty("--n", cfg.digits);
    renderSecret();
    show("secret");
  }
  function renderSecret() {
    const cells = [];
    for (let i = 0; i < cfg.digits; i++) cells.push(boxHTML(secret[i] ?? "", i === secret.length ? "cursor" : secret[i] != null ? "filled" : ""));
    $("#secretBoxes").innerHTML = cells.join("");
    $("#startPlay").disabled = secret.length !== cfg.digits;
    $("#secretPad .ok").disabled = secret.length !== cfg.digits;
    $("#secretErr").textContent = "";
  }
  function secretKey(k) {
    if (k === "del") secret = secret.slice(0, -1);
    else if (k === "ok") return startPlay();
    else if (secret.length < cfg.digits) {
      if (!cfg.repeat && secret.includes(k)) { $("#secretErr").textContent = `ตั้งค่าไว้ว่าไม่ให้มีเลขซ้ำ (ใช้ ${k} ไปแล้ว)`; SFX.error(); return; }
      secret += k;
    }
    renderSecret();
    if (k !== "del" && k !== "ok") { const bx = $$("#secretBoxes .box")[secret.length - 1]; bx && bx.classList.add("pop"); if (secret.length === cfg.digits) SFX.lock(); }
  }
  buildPad($("#secretPad"), secretKey, "ตกลง");
  $("#clearSecret").addEventListener("click", () => { secret = ""; renderSecret(); });
  // สุ่มรหัสตามการตั้งค่า (จำนวนหลัก, ซ้ำได้หรือไม่)
  function randomCode() {
    let c = "";
    while (c.length < cfg.digits) {
      const d = String((Math.random() * 10) | 0);
      if (cfg.repeat || !c.includes(d)) c += d;
    }
    return c;
  }
  // เล่นเดี่ยว: สุ่มรหัสแล้วเริ่มทันที ผู้เล่นไม่เห็นรหัส
  function soloStart() {
    renderSetup();
    secret = randomCode();
    document.documentElement.style.setProperty("--n", cfg.digits);
    startPlay(true);
  }
  $("#soloRandom").addEventListener("click", soloStart);
  $("#randomSecret").addEventListener("click", () => {
    secret = randomCode();
    renderSecret();
    $$("#secretBoxes .box").forEach((bx, i) => { bx.style.animationDelay = i * 60 + "ms"; bx.classList.add("pop"); });
    SFX.lock();
  });
  // กดค้างเพื่อดูตัวเลข ปล่อยแล้วเบลอกลับ
  const peek = $("#peek"), sBoxes = $("#secretBoxes");
  const peekOn = e => { e.preventDefault(); sBoxes.classList.add("peeking"); SFX.peek(); };
  const peekOff = () => sBoxes.classList.remove("peeking");
  peek.addEventListener("pointerdown", peekOn);
  ["pointerup", "pointerleave", "pointercancel", "blur"].forEach(ev => peek.addEventListener(ev, peekOff));
  $("#startPlay").addEventListener("click", () => startPlay());

  /* ---------- เกม ---------- */
  let game = null;
  function startPlay(solo) {
    if (secret.length !== cfg.digits) return;
    game = { secret, cfg: { ...cfg }, guesses: [], cur: "", over: false, won: false, solo: solo === true };
    $("#rows").innerHTML = "";
    $("#puzzleBoxes").innerHTML = Array.from({ length: cfg.digits }, () => boxHTML("?", "q")).join("");
    $("#hintModeChip").textContent = `${cfg.digits} หลัก · คำใบ้${cfg.hint === "summary" ? "รวมท้ายแถว" : "ใต้แต่ละหลัก"}`;
    $("#currentRow").hidden = false;
    renderPlay();
    show("play");
    SFX.start();
  }

  // ตรวจคำตอบ: exact = ถูกเลขถูกหลัก, near = ถูกเลขผิดหลัก (นับเลขซ้ำอย่างถูกต้อง)
  function judge(guess, ans) {
    const n = ans.length, mark = Array(n).fill(0), left = {};
    for (let i = 0; i < n; i++) {
      if (guess[i] === ans[i]) mark[i] = 2;
      else left[ans[i]] = (left[ans[i]] || 0) + 1;
    }
    for (let i = 0; i < n; i++) {
      if (mark[i] === 0 && left[guess[i]] > 0) { mark[i] = 1; left[guess[i]]--; }
    }
    return { mark, exact: mark.filter(m => m === 2).length, near: mark.filter(m => m === 1).length };
  }

  function rowHTML(g, idx) {
    const r = judge(g, game.secret), c = game.cfg;
    let boxes, hints = "";
    if (c.hint === "position") {
      boxes = `<div class="boxes">${[...g].map((d, i) => `<div class="cell">${boxHTML(d)}<span class="mark">${r.mark[i] === 2 ? '<i class="dot full"></i>' : r.mark[i] === 1 ? '<i class="dot hollow"></i>' : ""}</span></div>`).join("")}</div>`;
    } else {
      boxes = `<div class="boxes">${[...g].map(d => boxHTML(d)).join("")}</div>`;
      // เรียง ● ก่อน ○ เสมอ ไม่บอกว่าเป็นหลักไหน
      hints = "<i class='dot full sm'></i>".repeat(r.exact) + "<i class='dot hollow sm'></i>".repeat(r.near);
    }
    if (!r.exact && !r.near) hints = '<span class="none-text">ไม่มีเลขที่ถูก</span>';
    return `<div class="row fresh"><span class="idx">${idx}</span>${boxes}<span class="hints">${hints}</span></div>`;
  }

  function renderPlay() {
    const c = game.cfg, turn = game.guesses.length + 1;
    const cells = [];
    for (let i = 0; i < c.digits; i++) cells.push(boxHTML(game.cur[i] ?? "", i === game.cur.length && !game.over ? "cursor" : ""));
    $("#guessBoxes").innerHTML = cells.join("");
    $("#curIdx").textContent = Math.min(turn, c.maxGuess);
    $("#lTurn").textContent = game.over ? "ทายไปทั้งหมด" : "ทายครั้งที่";
    $("#lPts").textContent = game.over ? "ได้คะแนน" : "ถ้าถูกครั้งนี้ได้";
    $("#sTurn").textContent = game.over ? game.guesses.length : Math.min(turn, c.maxGuess);
    $("#sMax").textContent = "/" + c.maxGuess;
    $("#sPts").textContent = game.over ? (game.won ? pointsFor(game.guesses.length, c) : 0) : pointsFor(turn, c);
    $("#meter").style.width = (game.over ? 0 : pointsFor(turn, c) / c.fullScore * 100) + "%";
    const leftFull = c.fullWithin - game.guesses.length;
    $("#sFull").textContent = game.over ? "จบเกมแล้ว"
      : leftFull > 0 ? `เหลืออีก ${leftFull} ครั้งที่ยังได้คะแนนเต็ม ${c.fullScore}` : "คะแนนจะลดลงทุกครั้งที่ทายผิด";
    const left = c.maxGuess - game.guesses.length;
    $("#leftNote").textContent = game.over ? "" : `ทายได้อีก ${left} ครั้ง`;
    $("#guessPad .ok").disabled = game.cur.length !== c.digits || game.over;
    $("#currentRow").hidden = game.over;
  }

  function guessKey(k) {
    if (!game || game.over) return;
    $("#guessErr").textContent = "";
    if (k === "del") game.cur = game.cur.slice(0, -1);
    else if (k === "ok") return submitGuess();
    else if (game.cur.length < game.cfg.digits) {
      game.cur += k;
      renderPlay();
      const b = $$("#guessBoxes .box")[game.cur.length - 1];
      b && b.classList.add("pop");
      return;
    }
    renderPlay();
  }
  buildPad($("#guessPad"), guessKey, "ทาย");

  function submitGuess() {
    const c = game.cfg;
    if (game.cur.length !== c.digits) {
      $("#guessErr").textContent = `กรอกให้ครบ ${c.digits} หลักก่อนนะ`;
      $("#currentRow").classList.remove("shake"); void $("#currentRow").offsetWidth; $("#currentRow").classList.add("shake"); SFX.error();
      return;
    }
    const g = game.cur;
    game.guesses.push(g);
    game.cur = "";
    const rows = $("#rows");
    rows.insertAdjacentHTML("beforeend", rowHTML(g, game.guesses.length));
    rows.scrollTop = rows.scrollHeight;
    const row = rows.lastElementChild;
    const flipMs = 90, nBox = c.digits;
    SFX.submit();
    row.querySelectorAll(".box").forEach((bx, i) => {
      bx.style.animationDelay = i * flipMs + "ms";
      setTimeout(() => SFX.flip(i), i * flipMs);
    });
    const dots = row.querySelectorAll(".dot"), hintStart = nBox * flipMs + 120;
    dots.forEach((d, j) => {
      d.style.animationDelay = hintStart + j * 140 + "ms";
      setTimeout(() => d.classList.contains("full") ? SFX.exact(j) : SFX.near(j), hintStart + j * 140);
    });
    if (!dots.length) setTimeout(SFX.none, hintStart);
    const settle = hintStart + Math.max(dots.length, 1) * 140 + 200;
    setTimeout(() => row.classList.remove("fresh"), settle + 400);
    if (g === game.secret) { game.over = true; game.won = true; }
    else if (game.guesses.length >= c.maxGuess) { game.over = true; }
    renderPlay();
    bump("#sTurn"); bump("#sPts");
    if (game.won) setTimeout(() => celebrate(row), settle);
    if (game.over) {
      setTimeout(() => { revealPuzzle(); }, settle);
      setTimeout(() => showResult(), settle + nBox * 110 + 700);
    } else {
      $("#currentRow").scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
  function bump(sel) { const el = $(sel); if (!el) return; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }

  function revealPuzzle() {
    $("#puzzleBoxes").innerHTML = [...game.secret].map((d, i) => `<div class="box hit flipin" style="animation-delay:${i * 110}ms"><span>${d}</span></div>`).join("");
    [...game.secret].forEach((_, i) => setTimeout(() => SFX.reveal(i + 2), i * 110));
    const board = $(".board");
    board.classList.remove("solved", "failed"); void board.offsetWidth;
    board.classList.add(game.won ? "solved" : "failed");
  }

  /* ---------- ผลลัพธ์ ---------- */
  const result = $("#result");
  function showResult() {
    const c = game.cfg, n = game.guesses.length, pts = game.won ? pointsFor(n, c) : 0;
    const badge = $("#resBadge");
    badge.className = "res-badge" + (game.won ? "" : " lose");
    badge.innerHTML = game.won ? '<svg viewBox="0 0 24 24"><circle cx="9" cy="12" r="4"/><path d="M13 12h8M18 12v3M21 12v2"/></svg>' : "?";
    $("#resTitle").textContent = game.won ? "ไขปริศนาสำเร็จ!" : game.gaveUp ? "เฉลยรหัสลับ" : "ปริศนายังไม่ถูกไข";
    $("#resText").textContent = game.won ? `ทายถูกในครั้งที่ ${n} จากทั้งหมด ${c.maxGuess} ครั้ง` : `ทายไป ${n} ครั้ง · รหัสลับคือ`;
    $("#resBoxes").innerHTML = [...game.secret].map((d, i) => `<div class="box hit" style="animation-delay:${i * 90}ms"><span>${d}</span></div>`).join("");
    countUp($("#resScore"), pts);
    $("#resOf").textContent = `/ ${c.fullScore} คะแนน`;
    result.hidden = false;
    if (game.won) confetti(); else SFX.lose();
  }
  function countUp(el, to) {
    const dur = Math.min(1200, 300 + to * 30), t0 = performance.now() + 350;
    el.textContent = 0;
    let last = 0;
    (function step(now) {
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (v !== last) { last = v; el.textContent = v; SFX.tick(); }
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  $("#again").addEventListener("click", () => { result.hidden = true; if (game && game.solo) soloStart(); else openSecret(); });
  $("#newSetup").addEventListener("click", () => { result.hidden = true; show("setup"); });
  $("#viewBoard").addEventListener("click", () => { result.hidden = true; });
  $("#restart").addEventListener("click", () => {
    if (game && !game.over && game.guesses.length && !confirm("เริ่มเกมใหม่ไหม? เกมที่กำลังเล่นจะหายไป")) return;
    openSecret();
  });

  // ยอมแพ้ / เฉลย
  const confirmBox = $("#confirm");
  $("#giveUp").addEventListener("click", () => {
    if (!game || game.over) { if (game) showResult(); return; }
    confirmBox.hidden = false;
  });
  $("#cfNo").addEventListener("click", () => { confirmBox.hidden = true; });
  $("#cfYes").addEventListener("click", () => {
    confirmBox.hidden = true;
    game.over = true; game.gaveUp = true;
    renderPlay(); revealPuzzle(); showResult();
  });

  /* ---------- พิมพ์จากคีย์บอร์ดได้ ---------- */
  document.addEventListener("keydown", e => {
    if (e.target.matches("input")) return;
    if (!result.hidden || !confirmBox.hidden) {
      if (e.key === "Escape") { result.hidden = true; confirmBox.hidden = true; }
      return;
    }
    const k = /^[0-9]$/.test(e.key) ? e.key : e.key === "Backspace" ? "del" : e.key === "Enter" ? "ok" : null;
    if (!k) return;
    if (screen === "secret") { e.preventDefault(); secretKey(k); }
    else if (screen === "play") { e.preventDefault(); guessKey(k); }
  });

  /* ---------- ฉลองทันทีที่ทายถูก: แถวเป็นสีทอง ป้าย "ถูกต้อง!" วงแสง และพลุกระดาษจากสองมุม ---------- */
  function celebrate(row) {
    SFX.win();
    row.classList.add("win");
    row.querySelectorAll(".box").forEach((bx, i) => {
      bx.classList.add("hit");
      bx.animate([{ transform: "translateY(0) scale(1)" }, { transform: "translateY(-14px) scale(1.12)" }, { transform: "translateY(0) scale(1)" }],
        { duration: 520, delay: i * 90, easing: "cubic-bezier(.3,1.6,.5,1)" });
    });
    const fx = $("#fx"), r = row.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // วงแสงขยายออกจากแถวที่ทายถูก
    for (let k = 0; k < 3; k++) {
      const ring = document.createElement("i");
      ring.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:3px solid rgba(255,217,138,.9);box-shadow:0 0 30px rgba(255,207,110,.7)`;
      fx.appendChild(ring);
      ring.animate([{ transform: "scale(.2)", opacity: 1 }, { transform: "scale(5)", opacity: 0 }], { duration: 1100, delay: k * 180, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" }).onfinish = () => ring.remove();
    }
    // ประกายดาวรอบแถว
    for (let k = 0; k < 16; k++) {
      const st = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 160, z = 8 + Math.random() * 12;
      st.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${z}px;height:${z}px;margin:${-z / 2}px 0 0 ${-z / 2}px;background:#ffe8b0;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);filter:drop-shadow(0 0 6px #ffcf6e)`;
      fx.appendChild(st);
      st.animate([{ transform: "translate(0,0) scale(.3) rotate(0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1) rotate(180deg)`, opacity: 1, offset: .6 },
        { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d * 1.2 + 30}px) scale(.4) rotate(260deg)`, opacity: 0 }], { duration: 1200, easing: "ease-out" }).onfinish = () => st.remove();
    }
    // ป้าย "ถูกต้อง!"
    const b = document.createElement("div");
    b.textContent = "ถูกต้อง!";
    b.style.cssText = `position:fixed;left:50%;top:${Math.max(70, Math.min(innerHeight - 80, cy - 90))}px;translate:-50% 0;font-size:clamp(40px,8vw,76px);line-height:1.2;color:#ffe8b0;white-space:nowrap;`
      + `text-shadow:0 0 24px rgba(255,207,110,.9),0 4px 0 #8a5a12;-webkit-text-stroke:1.5px #8a5a12;padding:0 .2em`;
    fx.appendChild(b);
    b.animate([{ transform: "scale(0) rotate(-10deg)", opacity: 0 }, { transform: "scale(1.2) rotate(3deg)", opacity: 1, offset: .25 }, { transform: "scale(1) rotate(-2deg)", offset: .4 },
      { transform: "scale(1) rotate(-2deg)", opacity: 1, offset: .82 }, { transform: "scale(.9) translateY(-30px)", opacity: 0 }], { duration: 1700, easing: "ease-out" }).onfinish = () => b.remove();
    // พลุกระดาษยิงจากมุมล่างซ้ายและขวา
    const C = ["#ffd98a", "#f5b04a", "#5ee7ff", "#a68bff", "#ffffff", "#ff8fb8"];
    for (let i = 0; i < 80; i++) {
      const el = document.createElement("i"), left = i % 2 === 0, x0 = left ? -10 : innerWidth + 10, y0 = innerHeight * .9;
      el.style.cssText = `position:fixed;left:${x0}px;top:${y0}px;width:${7 + Math.random() * 5}px;height:${10 + Math.random() * 6}px;border-radius:2px;background:${C[i % C.length]}`;
      fx.appendChild(el);
      const vx = (left ? 1 : -1) * (innerWidth * (.15 + Math.random() * .4)), up = innerHeight * (.45 + Math.random() * .4), rot = Math.random() * 900;
      el.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${vx * .7}px,${-up}px) rotate(${rot / 2}deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${vx}px,${-up * .3 + innerHeight * .3}px) rotate(${rot}deg)`, opacity: 0 }],
        { duration: 1800 + Math.random() * 900, delay: Math.random() * 250, easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" }).onfinish = () => el.remove();
    }
  }

  /* ---------- คอนเฟตตีเมื่อทายถูก ---------- */
  function confetti() {
    const fx = $("#fx"), C = ["#ffd98a", "#f5b04a", "#5ee7ff", "#a68bff", "#ffffff", "#ffe8b0"];
    for (let i = 0; i < 90; i++) {
      const el = document.createElement("i");
      el.className = "conf";
      el.style.left = Math.random() * 100 + "vw";
      el.style.background = C[i % C.length];
      fx.appendChild(el);
      const dx = (Math.random() - .5) * 200, rot = Math.random() * 720;
      el.animate([{ transform: "translate(0,0) rotate(0)" }, { transform: `translate(${dx}px,${innerHeight + 40}px) rotate(${rot}deg)` }],
        { duration: 2200 + Math.random() * 1800, delay: Math.random() * 500, easing: "cubic-bezier(.3,.6,.5,1)" }).onfinish = () => el.remove();
    }
  }

  /* ---------- พื้นหลังปริศนา ---------- */
  const stars = $("#stars");
  for (let i = 0; i < 70; i++) {
    const st = document.createElement("i");
    st.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--s:${1 + Math.random() * 2}px;--d:${2 + Math.random() * 4}s;--delay:-${Math.random() * 6}s`;
    stars.appendChild(st);
  }
  function buildClues() {
    const cols = Math.ceil(innerWidth / 46), rows = Math.ceil(innerHeight / 46);
    let txt = "";
    for (let r = 0; r < rows; r++) {
      let line = "";
      for (let c = 0; c < cols; c++) line += Math.random() < .55 ? ((Math.random() * 10) | 0) : "\u00a0";
      txt += line + "\n";
    }
    $("#clues").textContent = txt;
  }
  buildClues();
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(buildClues, 200); });
  const root = document.documentElement;
  const setSpot = (x, y) => { root.style.setProperty("--mx", x + "px"); root.style.setProperty("--my", y + "px"); };
  setSpot(innerWidth * .5, innerHeight * .35);
  if (matchMedia("(pointer:fine)").matches) {
    let raf = 0;
    addEventListener("pointermove", e => {
      if (raf) return;
      raf = requestAnimationFrame(() => { setSpot(e.clientX, e.clientY); raf = 0; });
    });
  } else {
    // จอสัมผัส: ไฟฉายลอยเองช้าๆ
    const t0 = performance.now();
    const drift = now => {
      const t = (now - t0) / 1000;
      setSpot(innerWidth * (.5 + .32 * Math.sin(t * .23)), innerHeight * (.45 + .3 * Math.sin(t * .17 + 1)));
      requestAnimationFrame(drift);
    };
    requestAnimationFrame(drift);
  }

  /* ---------- จัดตัวอักษรบนปุ่มให้อยู่กึ่งกลางบน–ล่าง ----------
     ทุกปุ่มใช้ "เส้นฐานเดียวกัน": วางตัวพยัญชนะไทย (หรือตัวเลข) ให้อยู่กลางปุ่มพอดี
     ปุ่มที่อยู่ติดกันตัวหนังสือจึงตรงแนวกันเสมอ ไม่ว่าจะมีสระบน/วรรณยุกต์หรือไม่ */
  const inkCtx = document.createElement("canvas").getContext("2d");
  function balanceButtons() {
    document.querySelectorAll(".btn-main,.btn-soft,.ghost,.key").forEach(btn => {
      const text = btn.textContent.trim();
      if (!text) return;
      const cs = getComputedStyle(btn);
      const size = parseFloat(cs.fontSize);
      const L = parseFloat(cs.lineHeight) || size;
      inkCtx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      const ref = /^[0-9]+$/.test(text) ? "0123456789" : "กนบดอมาท";
      const m = inkCtx.measureText(ref);
      const baseline = (L - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const inkMid = baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      const off = Math.round((L / 2 - inkMid) * 10) / 10; // + = เลื่อนลง
      btn.style.paddingTop = off > 0 ? off * 2 + "px" : "";
      btn.style.paddingBottom = off < 0 ? -off * 2 + "px" : "";
      btn.style.setProperty("--ink-off", off + "px");
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(balanceButtons);

  show("rules");
})();
