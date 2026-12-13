/* เกม "ตาไวหาภาพเหมือน"
   การ์ดทุกคู่มีภาพเหมือนกัน "พอดี 1 ภาพ" (สร้างจากระนาบเชิงภาพจำกัด อันดับ 4 และ 5)
   2 ฝ่ายแข่งกัน: ฝ่ายแดงแตะการ์ดฝั่งตัวเอง ฝ่ายฟ้าแตะการ์ดฝั่งตัวเอง ใครแตะถูกก่อนได้การ์ด */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- ตั้งค่า ---------- */
  const DEF = { mode: "duo", nameA: "", nameB: "", sym: 6, cards: 0, pen: 2, set: "mix" };
  let cfg = { ...DEF };
  try { cfg = { ...DEF, ...JSON.parse(localStorage.getItem("kp-qe-cfg") || "{}") }; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  const save = () => { try { localStorage.setItem("kp-qe-cfg", JSON.stringify(cfg)); } catch (e) { /* ข้าม */ } };
  const defName = (t) => cfg.mode === "duo" ? (t === "a" ? "ผู้เล่นแดง" : "ผู้เล่นฟ้า") : (t === "a" ? "ทีมแดง" : "ทีมฟ้า");
  const nameOf = t => (t === "a" ? cfg.nameA : cfg.nameB).trim() || defName(t);

  /* ---------- เสียงน่ารัก (สังเคราะห์สด ถ้าเล่นไม่ได้ก็เงียบไป ไม่กระทบเกม) ---------- */
  const SFX = (() => {
    let ctx = null, out = null, on = true;
    try { on = localStorage.getItem("kp-qe-sound") !== "0"; } catch (e) { /* ข้าม */ }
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
      const { t = 0, d = .15, type = "sine", v = .25, f2 = null, a = .005 } = o;
      const s = c.currentTime + t, osc = c.createOscillator(), g = c.createGain();
      osc.type = type; osc.frequency.setValueAtTime(f, s);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, s + d * .9);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + a); g.gain.exponentialRampToValueAtTime(.0001, s + d);
      osc.connect(g); g.connect(out); osc.start(s); osc.stop(s + d + .05);
    }
    const api = {
      get on() { return on; },
      set on(v) { on = v; try { localStorage.setItem("kp-qe-sound", v ? "1" : "0"); } catch (e) { /* ข้าม */ } if (v) ac(); },
      unlock() { if (on) ac(); },
      tap() { tone(700, { d: .08, type: "triangle", v: .18, f2: 1000 }); },
      pick() { tone(520, { d: .1, v: .2, f2: 880 }); },
      boing() { tone(300, { d: .35, type: "sine", v: .25, f2: 900 }); tone(600, { t: .05, d: .25, type: "triangle", v: .08, f2: 1400 }); },
      correct() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, { t: i * .07, d: .3, type: "triangle", v: .18 })); tone(2093, { t: .3, d: .5, v: .08 }); },
      wrong() { tone(260, { d: .18, type: "square", v: .07, f2: 160 }); tone(140, { t: .12, d: .3, type: "sine", v: .25, f2: 80 }); },
      freezeEnd() { tone(1200, { d: .08, v: .08 }); tone(1600, { t: .07, d: .1, v: .08 }); },
      whoosh() { tone(900, { d: .3, type: "sine", v: .08, f2: 200 }); },
      deal() { tone(440, { d: .12, type: "triangle", v: .12, f2: 660 }); tone(880, { t: .08, d: .1, v: .06 }); },
      start() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .1, d: .25, type: "square", v: .05 })); tone(1047, { t: .4, d: .5, type: "triangle", v: .15 }); },
      win() {
        const m = [523, 659, 784, 1047, 784, 1047, 1319];
        m.forEach((f, i) => tone(f, { t: i * .11, d: .35, type: "triangle", v: .17 }));
        m.forEach((f, i) => tone(f / 2, { t: i * .11, d: .3, type: "square", v: .035 }));
        for (let i = 0; i < 10; i++) tone(rnd(1800, 3200), { t: .8 + i * .06, d: .15, v: .04 });
      },
      tie() { [659, 587, 659, 784].forEach((f, i) => tone(f, { t: i * .15, d: .3, type: "triangle", v: .15 })); }
    };
    Object.keys(api).forEach(k => {
      const d = Object.getOwnPropertyDescriptor(api, k);
      if (typeof d.value === "function") { const fn = d.value; api[k] = (...a) => { try { fn(...a); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ } }; }
    });
    return api;
  })();
  const syncSound = () => $$("[data-sound]").forEach(b => { b.classList.toggle("muted", !SFX.on); b.setAttribute("aria-pressed", SFX.on); });
  $$("[data-sound]").forEach(b => b.addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); SFX.tap(); }));
  syncSound();
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  /* ---------- สร้างสำรับ: ระนาบเชิงภาพจำกัดอันดับ n ----------
     n = 4 → 21 ใบ ใบละ 5 ภาพ / n = 5 → 31 ใบ ใบละ 6 ภาพ (ทุกคู่มีภาพร่วมกันพอดี 1 ภาพ) */
  function field(n) {
    if (n === 4) { // GF(4): บวก = XOR
      const M = [[0, 0, 0, 0], [0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2]];
      return { add: (a, b) => a ^ b, mul: (a, b) => M[a][b] };
    }
    return { add: (a, b) => (a + b) % n, mul: (a, b) => (a * b) % n };
  }
  function buildDeck(n) {
    const F = field(n), P = (x, y) => x * n + y, INF = m => n * n + m, VINF = n * n + n;
    const cards = [];
    for (let m = 0; m < n; m++) for (let b = 0; b < n; b++) {
      const c = []; for (let x = 0; x < n; x++) c.push(P(x, F.add(F.mul(m, x), b))); c.push(INF(m)); cards.push(c);
    }
    for (let x = 0; x < n; x++) { const c = []; for (let y = 0; y < n; y++) c.push(P(x, y)); c.push(VINF); cards.push(c); }
    const c = []; for (let m = 0; m < n; m++) c.push(INF(m)); c.push(VINF); cards.push(c);
    return cards;
  }

  /* ---------- วาดการ์ด: ภาพวางกระจาย หมุน และขนาดไม่เท่ากัน ---------- */
  /* ---------- ภาพบนการ์ด: เลือกจากชุดภาพที่ครูตั้งไว้ (หลายแบบของภาพเดียวกันใช้แค่แบบเดียวต่อเกม) ---------- */
  const groupsOf = set => window.SYMBOL_GROUPS.filter(g => (window.SYMBOL_SETS[set] || window.SYMBOL_SETS.mix).cats.includes(g.cat));
  function pickSymbols(count, set) {
    return shuffle([...groupsOf(set)]).slice(0, count).map(g => ({ name: g.name, rot: g.rot, img: `img/${g.v[(Math.random() * g.v.length) | 0]}.webp` }));
  }
  let SYMS = [];
  function preload(list) { list.forEach(s => { const im = new Image(); im.decoding = "async"; im.src = s.img; }); }
  function symHTML(id, i, pos) {
    const s = SYMS[id];
    const inner = `<img src="${s.img}" alt="" draggable="false">`;
    return `<button class="sym" type="button" data-id="${id}" aria-label="${s.name}" style="--x:${pos.x}%;--y:${pos.y}%;--s:${pos.s};--r:${pos.r}deg;--i:${i}">${inner}</button>`;
  }
  function layout(k) {
    const pos = [], ring = k - 1, off = rnd(0, 360), R = rnd(29.5, 30.5);
    pos.push({ x: 50 + rnd(-1.5, 1.5), y: 50 + rnd(-1.5, 1.5), s: rnd(.27, .33), r: rnd(-180, 180) });
    for (let i = 0; i < ring; i++) {
      const a = (off + i * 360 / ring + rnd(-8, 8)) * Math.PI / 180, rr = R + rnd(-1.5, 1.5);
      pos.push({ x: 50 + rr * Math.cos(a), y: 50 + rr * Math.sin(a), s: ring >= 5 ? rnd(.2, .28) : rnd(.23, .3), r: rnd(-180, 180) });
    }
    return pos;
  }
  function drawCard(el, ids) {
    const order = shuffle([...ids]), pos = layout(order.length);
    order.forEach((id, i) => { const lim = SYMS[id].rot; if (lim) pos[i].r = rnd(-lim, lim); });
    el.innerHTML = order.map((id, i) => symHTML(id, i, pos[i])).join("");
  }

  /* ---------- หน้าตั้งค่า ---------- */
  function seg(id, key, conv = v => v) {
    const box = $(id);
    const sync = () => $$(id + " button").forEach(b => b.setAttribute("aria-checked", String(conv(b.dataset.v) === cfg[key])));
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      cfg[key] = conv(b.dataset.v); sync(); save(); SFX.pick();
      if (key === "mode") syncNames();
    });
    sync();
  }
  seg("#modeSeg", "mode");
  seg("#symSeg", "sym", Number);
  seg("#roundSeg", "cards", Number);
  seg("#penSeg", "pen", Number);
  seg("#setSeg", "set");
  // ชุดภาพที่มีภาพไม่ถึง 31 ชนิด ใช้ได้เฉพาะการ์ดใบละ 5 ภาพ
  function syncSet() {
    const few = groupsOf(cfg.set).length < 31, six = $('#symSeg button[data-v="6"]');
    six.disabled = few;
    if (few && cfg.sym === 6) { cfg.sym = 5; save(); }
    $$("#symSeg button").forEach(b => b.setAttribute("aria-checked", String(+b.dataset.v === cfg.sym)));
    $("#setNote").hidden = !few;
  }
  $("#setSeg").addEventListener("click", syncSet);
  syncSet();
  const inA = $("#nameA"), inB = $("#nameB");
  function syncNames() { inA.placeholder = defName("a"); inB.placeholder = defName("b"); }
  inA.value = cfg.nameA; inB.value = cfg.nameB; syncNames();
  inA.addEventListener("input", () => { cfg.nameA = inA.value; save(); });
  inB.addEventListener("input", () => { cfg.nameB = inB.value; save(); });

  // การ์ดตัวอย่างบนหน้าแรก (ภาพที่เหมือนกันเด้งเป็นจังหวะ)
  function demo() {
    SYMS = pickSymbols(31, "mix");
    const d = buildDeck(5), a = d[(Math.random() * d.length) | 0];
    let b; do { b = d[(Math.random() * d.length) | 0]; } while (b === a);
    drawCard($("#demoA"), a); drawCard($("#demoB"), b);
    const common = a.find(x => b.includes(x));
    $$(`.mini-card .sym[data-id="${common}"]`).forEach(s => s.classList.add("match"));
  }
  demo();

  /* ---------- เกม ---------- */
  const sPlay = $("#sPlay"), sSetup = $("#sSetup");
  let G = null;
  function start() {
    const n = cfg.sym === 5 ? 4 : 5;
    const deck = shuffle(buildDeck(n)).map(c => c.map(x => x));
    SYMS = pickSymbols(n * n + n + 1, cfg.set);
    preload(SYMS);
    const use = cfg.cards ? Math.min(cfg.cards, deck.length) : deck.length;
    G = { deck: deck.slice(0, use), a: null, b: null, ageA: 0, ageB: 0, cnt: { a: 0, b: 0 }, frozen: { a: 0, b: 0 }, busy: false, over: false, turn: 0 };
    G.a = G.deck.shift(); G.b = G.deck.shift(); G.ageA = 0; G.ageB = 1;
    sPlay.classList.toggle("duo", cfg.mode === "duo");
    $("#tA").textContent = $("#barNameA").textContent = nameOf("a");
    $("#tB").textContent = $("#barNameB").textContent = nameOf("b");
    sSetup.hidden = true; sPlay.hidden = false;
    deal("a"); deal("b");
    updateBar(); SFX.start();
    msg("a", "แตะภาพที่ซ้ำกัน\nบนการ์ดฝั่งนี้"); msg("b", "แตะภาพที่ซ้ำกัน\nบนการ์ดฝั่งนี้");
  }
  function deal(slot) {
    const el = slot === "a" ? $("#cardA") : $("#cardB");
    drawCard(el, slot === "a" ? G.a : G.b);
    el.classList.remove("enter", "dim"); void el.offsetWidth; el.classList.add("enter");
  }
  function updateBar() {
    $("#cntA").textContent = $("#barA").textContent = G.cnt.a;
    $("#cntB").textContent = $("#barB").textContent = G.cnt.b;
    $("#left").textContent = G.deck.length + 2;
  }
  const msg = (t, s) => { $(t === "a" ? "#msgA" : "#msgB").textContent = s; };
  const common = () => G.a.find(x => G.b.includes(x));

  // แตะภาพ: การ์ดซ้าย/ล่าง = ฝ่ายแดง, การ์ดขวา/บน = ฝ่ายฟ้า
  function onTap(e) {
    const sym = e.target.closest(".sym"); if (!sym || !G || G.busy || G.over) return;
    e.preventDefault();
    const team = sym.closest("#cardA") ? "a" : "b";
    if (G.frozen[team] > performance.now()) return;
    const id = +sym.dataset.id;
    if (id === common()) win(team, sym);
    else miss(team, sym);
  }
  $("#cardA").addEventListener("pointerdown", onTap);
  $("#cardB").addEventListener("pointerdown", onTap);

  function miss(team, sym) {
    SFX.wrong();
    sym.classList.remove("wrong"); void sym.offsetWidth; sym.classList.add("wrong");
    const ms = cfg.pen * 1000;
    G.frozen[team] = performance.now() + ms;
    const fz = $(team === "a" ? "#frzA" : "#frzB");
    fz.style.setProperty("--t", ms + "ms");
    fz.classList.remove("on"); void fz.offsetWidth; fz.classList.add("on");
    msg(team, `แตะผิด หยุด ${cfg.pen} วินาที`);
    clearTimeout(fz._t);
    fz._t = setTimeout(() => { fz.classList.remove("on"); if (!G.over) { msg(team, "ลุยต่อได้เลย!"); SFX.freezeEnd(); } }, ms);
  }

  function win(team, sym) {
    G.busy = true;
    const id = common();
    $$(".table .sym").forEach(s => { if (+s.dataset.id === id) s.classList.add("match"); });
    $("#cardA").classList.add("dim"); $("#cardB").classList.add("dim");
    SFX.correct();
    burst(sym, team);
    floatText(sym, "เจอแล้ว!");
    msg(team, "เก่งมาก! ได้การ์ด 1 ใบ");
    msg(team === "a" ? "b" : "a", "อีกนิดเดียว สู้ต่อ!");
    // คืนสถานะหยุดของทั้งสองฝ่ายเมื่อขึ้นรอบใหม่
    setTimeout(() => {
      // การ์ดที่อยู่บนโต๊ะนานกว่าจะถูกเก็บไป
      const take = G.ageA <= G.ageB ? "a" : "b";
      flyTo(take, team);
      G.cnt[team]++;
      SFX.whoosh();
      setTimeout(() => {
        updateBar();
        const pile = $(team === "a" ? "#pileA" : "#pileB"), tb = $(team === "a" ? "#barA" : "#barB");
        [pile, tb].forEach(el => { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); });
        if (!G.deck.length) return finish();
        G.turn++;
        if (take === "a") { G.a = G.deck.shift(); G.ageA = G.turn + 1; } else { G.b = G.deck.shift(); G.ageB = G.turn + 1; }
        $("#cardA").classList.remove("dim"); $("#cardB").classList.remove("dim");
        const other = take === "a" ? "b" : "a";
        deal(take); redrawSame(other);
        SFX.deal();
        ["a", "b"].forEach(t => { G.frozen[t] = 0; const fz = $(t === "a" ? "#frzA" : "#frzB"); clearTimeout(fz._t); fz.classList.remove("on"); });
        G.busy = false;
        updateBar();
      }, 520);
    }, 850);
  }
  // การ์ดที่ยังอยู่: ล้างเอฟเฟกต์ภาพถูก (วางภาพเดิม ตำแหน่งเดิม)
  function redrawSame(slot) {
    $$(`#card${slot.toUpperCase()} .sym`).forEach(s => s.classList.remove("match"));
  }
  function flyTo(slot, team) {
    const src = $(slot === "a" ? "#cardA" : "#cardB"), dst = $(team === "a" ? "#pileA" : "#pileB");
    const r = src.getBoundingClientRect(), d = dst.getBoundingClientRect();
    const clone = src.cloneNode(true); clone.removeAttribute("id");
    clone.className = "card fly"; clone.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;position:fixed;container-type:size`;
    document.body.appendChild(clone);
    src.innerHTML = "";
    const dx = d.left + d.width / 2 - (r.left + r.width / 2), dy = d.top + d.height / 2 - (r.top + r.height / 2), sc = d.width / r.width;
    clone.animate([{ transform: "none" }, { transform: `translate(${dx * .5}px,${dy * .5 - 40}px) rotate(${team === "a" ? -90 : 90}deg) scale(${(1 + sc) / 2})`, offset: .55 },
      { transform: `translate(${dx}px,${dy}px) rotate(${team === "a" ? -200 : 200}deg) scale(${sc})`, opacity: .2 }],
      { duration: 520, easing: "cubic-bezier(.5,0,.4,1)" }).onfinish = () => clone.remove();
  }

  /* ---------- จบเกม ---------- */
  function finish() {
    G.over = true;
    const a = G.cnt.a, b = G.cnt.b;
    $("#resNameA").textContent = nameOf("a"); $("#resNameB").textContent = nameOf("b");
    $("#resA").textContent = a; $("#resB").textContent = b;
    $(".sc.a").classList.toggle("win", a > b); $(".sc.b").classList.toggle("win", b > a);
    $("#resTitle").textContent = a === b ? "เสมอกัน!" : `${nameOf(a > b ? "a" : "b")} ชนะ!`;
    $("#crown").innerHTML = a === b
      ? '<svg viewBox="0 0 48 48"><circle cx="17" cy="24" r="9" fill="#ff6b6b" stroke="#2d3047" stroke-width="3"/><circle cx="31" cy="24" r="9" fill="#3fa7f5" stroke="#2d3047" stroke-width="3"/></svg>'
      : '<svg viewBox="0 0 48 48"><path d="M8 34 6 14l11 9 7-13 7 13 11-9-2 20Z" fill="#fff" stroke="#2d3047" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="27" r="3" fill="#ff6b6b"/></svg>';
    $("#result").hidden = false;
    if (a === b) SFX.tie(); else { SFX.win(); confetti(); }
  }
  $("#endBtn").addEventListener("click", () => { if (!G || G.over) return; SFX.tap(); $("#confirm").hidden = false; });
  $("#cfNo").addEventListener("click", () => { SFX.tap(); $("#confirm").hidden = true; });
  $("#cfYes").addEventListener("click", () => { $("#confirm").hidden = true; finish(); });
  $("#again").addEventListener("click", () => { $("#result").hidden = true; start(); });
  $("#toSetup").addEventListener("click", () => { $("#result").hidden = true; toSetup(); });
  $("#backSetup").addEventListener("click", () => {
    if (G && !G.over && (G.cnt.a || G.cnt.b) && !confirm("ออกจากเกมนี้ไหม? คะแนนที่เก็บไว้จะหายไป")) return;
    toSetup();
  });
  function toSetup() { if (G) G.over = true; sPlay.hidden = true; sSetup.hidden = false; scrollTo({ top: 0 }); demo(); }
  $("#startBtn").addEventListener("click", () => { cfg.nameA = inA.value; cfg.nameB = inB.value; save(); start(); });

  /* ---------- เอฟเฟกต์ ---------- */
  function burst(el, team) {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const C = team === "a" ? ["#ff6b6b", "#ffd84d", "#ff9fb2"] : ["#3fa7f5", "#ffd84d", "#5fd3a5"];
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("i"); s.className = "star"; s.textContent = "★"; s.style.color = C[i % C.length];
      s.style.left = cx + "px"; s.style.top = cy + "px"; s.style.webkitTextStroke = "1.5px #2d3047";
      document.body.appendChild(s);
      const a = Math.random() * Math.PI * 2, dist = rnd(60, 140);
      s.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px),calc(-50% + ${Math.sin(a) * dist}px)) scale(1.2) rotate(${rnd(-180, 180)}deg)`, opacity: 0 }],
        { duration: rnd(600, 900), easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => s.remove();
    }
  }
  function floatText(el, text) {
    const r = el.getBoundingClientRect(), t = document.createElement("div");
    t.className = "float-txt"; t.textContent = text; t.style.left = r.left + r.width / 2 + "px"; t.style.top = r.top + "px";
    document.body.appendChild(t);
    t.animate([{ transform: "translate(-50%,-50%) scale(.5)", opacity: 0 }, { transform: "translate(-50%,-110%) scale(1.15)", opacity: 1, offset: .3 }, { transform: "translate(-50%,-180%) scale(1)", opacity: 0 }],
      { duration: 1100, easing: "ease-out" }).onfinish = () => t.remove();
  }
  function confetti() {
    const fx = $("#fx"), C = ["#ff6b6b", "#3fa7f5", "#ffd84d", "#5fd3a5", "#9b7bff", "#ff9fb2"];
    for (let i = 0; i < 80; i++) {
      const el = document.createElement("i"); el.className = "conf";
      el.style.left = Math.random() * 100 + "vw"; el.style.background = C[i % C.length];
      el.style.borderRadius = i % 3 ? "50%" : "3px";
      fx.appendChild(el);
      el.animate([{ transform: "translate(0,0) rotate(0)" }, { transform: `translate(${rnd(-120, 120)}px,${innerHeight + 40}px) rotate(${rnd(0, 720)}deg)` }],
        { duration: rnd(2000, 3600), delay: rnd(0, 500), easing: "cubic-bezier(.3,.6,.5,1)" }).onfinish = () => el.remove();
    }
  }

  // คีย์ลัด: Esc ปิดหน้าต่าง
  document.addEventListener("keydown", e => { if (e.key === "Escape") { $("#confirm").hidden = true; } });
})();
