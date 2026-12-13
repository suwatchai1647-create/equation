/* เกม "คณิตคิดเลขเร็ว" ธีมท้องทะเล
   ผลลัพธ์อยู่ในฟองอากาศใหญ่ วงแหวนรอบฟองคือเวลา ตัวเลขสำหรับคิดอยู่ด้านล่าง
   โจทย์ทุกข้อสร้างจากตัวแก้โจทย์ (solver.js) จึงมีคำตอบเสมอ และมีเฉลยเป็นขั้นตอน */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const QC = window.QC;

  /* ---------- ตั้งค่า ---------- */
  const DEF = { mode: "random", digits: 2, custom: "24", count: 4, ops: { "^": true, r: true, "!": true }, time: 60, qs: 10 };
  let cfg = JSON.parse(JSON.stringify(DEF));
  try { const s = JSON.parse(localStorage.getItem("kp-qc-cfg") || "{}"); cfg = { ...cfg, ...s, ops: { ...cfg.ops, ...(s.ops || {}) } }; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  const save = () => { try { localStorage.setItem("kp-qc-cfg", JSON.stringify(cfg)); } catch (e) { /* ข้าม */ } };
  const opsOf = () => ({ "+": true, "-": true, "*": true, "/": true, "^": !!cfg.ops["^"], r: !!cfg.ops.r, "!": !!cfg.ops["!"] });

  /* ---------- เสียงใต้น้ำ (สังเคราะห์สด ถ้าเล่นไม่ได้ก็เงียบไป ไม่กระทบเกม) ---------- */
  const SFX = (() => {
    let ctx = null, out = null, on = true;
    try { on = localStorage.getItem("kp-qc-sound") !== "0"; } catch (e) { /* ข้าม */ }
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
    const bloop = (f, t = 0, v = .22) => tone(f, { t, d: .14, v, f2: f * 2.4 });
    const api = {
      get on() { return on; },
      set on(v) { on = v; try { localStorage.setItem("kp-qc-sound", v ? "1" : "0"); } catch (e) { /* ข้าม */ } if (v) ac(); },
      unlock() { if (on) ac(); },
      tap() { bloop(520, 0, .16); },
      pick() { bloop(420); bloop(700, .06, .12); },
      roll() { for (let i = 0; i < 7; i++) bloop(300 + i * 60, i * .07, .1); },
      pop(i = 0) { bloop(380 + i * 90, 0, .2); },
      start() { [392, 523, 659, 784].forEach((f, i) => tone(f, { t: i * .09, d: .25, type: "triangle", v: .14 })); },
      tick(hi) { tone(hi ? 1400 : 1000, { d: .06, type: "square", v: .05 }); tone(hi ? 700 : 500, { t: .01, d: .08, v: .08 }); },
      correct() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, { t: i * .08, d: .35, type: "triangle", v: .17 })); for (let i = 0; i < 6; i++) bloop(rnd(500, 1100), .3 + i * .06, .1); },
      timeup() {
        tone(520, { d: .5, type: "triangle", v: .2, f2: 180 });
        tone(260, { t: .15, d: .9, type: "sine", v: .28, f2: 90 });
        for (let i = 0; i < 8; i++) bloop(rnd(200, 500), .2 + i * .08, .12);
      },
      wave() { tone(900, { d: .9, type: "sine", v: .06, f2: 150 }); },
      guide() { [523, 659, 784].forEach((f, i) => tone(f, { t: i * .07, d: .2, type: "triangle", v: .1 })); },
      fanfare() {
        const m = [523, 659, 784, 1047, 784, 1047, 1319];
        m.forEach((f, i) => tone(f, { t: i * .11, d: .35, type: "triangle", v: .16 }));
        for (let i = 0; i < 10; i++) bloop(rnd(500, 1200), .8 + i * .06, .08);
      }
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

  /* ---------- ฉากท้องทะเล: สาหร่าย ฟองอากาศ สัตว์น้ำว่ายไปมา ---------- */
  (function scene() {
    const W = $("#weeds"), cols = [["#3cc79e", "#249f7c"], ["#5fdcb6", "#2fb38c"], ["#7fd38a", "#4caf62"], ["#ff9fb2", "#e0708a"], ["#ffb86b", "#e98f3a"]];
    let h = "";
    const n = innerWidth < 640 ? 7 : 12;
    for (let i = 0; i < n; i++) {
      const x = (i + rnd(.1, .9)) / n * 100, ht = rnd(60, 150), c = cols[i % cols.length], kind = i % 3;
      const path = kind === 2
        // ปะการังกิ่ง
        ? `<path d="M20 100 V60 M20 70 Q8 60 8 40 M20 62 Q32 52 32 30 M8 48 Q2 42 2 30 M32 40 Q40 34 40 22" stroke="${c[0]}" stroke-width="7" fill="none" stroke-linecap="round"/>`
        // สาหร่ายพลิ้ว
        : `<path d="M20 100 C8 80 32 66 18 46 C6 30 28 18 20 0" stroke="${c[0]}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M20 100 C8 80 32 66 18 46 C6 30 28 18 20 0" stroke="${c[1]}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>`;
      h += `<svg class="weed" viewBox="0 0 40 100" style="left:${x.toFixed(1)}%;height:${ht | 0}px;width:${(ht * .4) | 0}px;animation-delay:${-rnd(0, 4).toFixed(1)}s">${path}</svg>`;
    }
    W.innerHTML = h;
    const B = $("#bubbles"); h = "";
    for (let i = 0; i < 18; i++) {
      const z = rnd(8, 26);
      h += `<i class="bub" style="left:${rnd(2, 98).toFixed(1)}%;width:${z | 0}px;height:${z | 0}px;--d:${rnd(7, 15).toFixed(1)}s;--dl:${-rnd(0, 15).toFixed(1)}s;--wx:${rnd(-30, 30) | 0}px"></i>`;
    }
    B.innerHTML = h;
    // ทิศที่รูปหันหน้าอยู่เดิม: r = หันขวา, l = หันซ้าย (กลับรูปเฉพาะเมื่อว่ายสวนทางกับทิศหน้า)
    const S = $("#swimmers"), pics = ["whale", "dolphin", "turtle", "clownfish"], face = { whale: "r", dolphin: "l", turtle: "r", clownfish: "l" };
    h = pics.map((p, i) => `<div class="swim ${i % 2 ? "l" : ""} ${(i % 2 ? "l" : "r") !== face[p] ? "flip" : ""}" style="--y:${(18 + i * 15 + rnd(-4, 4)).toFixed(1)}%;--w:${p === "whale" ? 150 : 90}px;--d:${rnd(28, 46).toFixed(0)}s;--dl:${-rnd(0, 40).toFixed(0)}s"><img src="../quick-eye/img/${p}.webp" alt=""></div>`).join("");
    h += `<div class="jelly" style="--x:6%;--y:30%;--w:70px;--dl:-2s"><img src="../quick-eye/img/jellyfish.webp" alt=""></div>`;
    h += `<div class="jelly" style="--x:86%;--y:52%;--w:56px;--dl:-5s"><img src="../quick-eye/img/jellyfish.webp" alt=""></div>`;
    // ฝูงปลาเล็กหลากสี
    const fish = (a, b) => `<svg viewBox="0 0 60 36"><path d="M14 18 3 7 5 18 3 29Z" fill="${b}" stroke="#12406a" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 18Q24 3 42 7Q55 11 57 18Q55 25 42 29Q24 33 12 18Z" fill="${a}" stroke="#12406a" stroke-width="2.5"/><path d="M30 9Q35 18 30 27" stroke="${b}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="46" cy="15" r="3.2" fill="#12406a"/><circle cx="47" cy="14" r="1.1" fill="#fff"/><circle cx="44" cy="21" r="2" fill="#ff9fb2" opacity=".7"/></svg>`;
    const pal = [["#ffd66b", "#ff9f43"], ["#ff9fb2", "#e0708a"], ["#a8ecd6", "#3cc79e"], ["#c9b6ff", "#8f74e8"], ["#9fdcff", "#3aa9df"]];
    const nS = innerWidth < 640 ? 2 : 4;
    for (let i = 0; i < nS; i++) {
      const [a, b] = pal[i % pal.length], k = 4 + (i % 3);
      let f = "";
      for (let j = 0; j < k; j++) f += `<div class="fishy" style="--fx:${(rnd(0, 70)).toFixed(0)}%;--fy:${(rnd(0, 70)).toFixed(0)}%;--fd:${-rnd(0, 1.6).toFixed(2)}s">${fish(a, b)}</div>`;
      h += `<div class="school ${i % 2 ? "" : "l"}" style="--y:${(10 + i * 17 + rnd(-3, 3)).toFixed(1)}%;--w:${innerWidth < 640 ? 110 : 150}px;--d:${rnd(22, 34).toFixed(0)}s;--dl:${-rnd(0, 30).toFixed(0)}s">${f}</div>`;
    }
    // แพลงก์ตอนลอยไปมา
    for (let i = 0; i < 26; i++) {
      h += `<i class="plank" style="--s:${rnd(3, 6).toFixed(1)}px;--x:${rnd(0, 100).toFixed(1)}%;--y:${rnd(5, 80).toFixed(1)}%;--d:${rnd(5, 10).toFixed(1)}s;--dl:${-rnd(0, 10).toFixed(1)}s;--dx:${rnd(-40, 40) | 0}px;--dy:${rnd(-30, 30) | 0}px"></i>`;
    }
    S.innerHTML = h;
    // เงาปลาไกลๆ ให้ดูมีความลึก
    $("#farFish").innerHTML = Array.from({ length: 5 }, (_, i) => `<div class="far ${i % 2 ? "l" : ""}" style="--y:${(15 + i * 13).toFixed(0)}%;--w:${(rnd(36, 70)) | 0}px;--d:${rnd(40, 60).toFixed(0)}s;--dl:${-rnd(0, 55).toFixed(0)}s">${fish("#0f4f80", "#0f4f80")}</div>`).join("");
    // สายฟองอากาศพุ่งจากพื้นทราย
    let st = "";
    [12, 48, 83].forEach(x => {
      for (let j = 0; j < 6; j++) {
        const z = rnd(6, 14);
        st += `<i class="bub" style="left:calc(${x}% + ${rnd(-10, 10) | 0}px);bottom:10%;width:${z | 0}px;height:${z | 0}px;--d:${rnd(5, 8).toFixed(1)}s;--dl:${-(j * 1.1 + rnd(0, .5)).toFixed(1)}s;--wx:${rnd(-14, 14) | 0}px"></i>`;
      }
    });
    B.insertAdjacentHTML("beforeend", st);
    // พื้นทราย: ปู ดาวทะเล เปลือกหอย ประกายแสง
    const star = c => `<svg viewBox="0 0 64 64"><path d="M32 6 39.6 22.6 57.7 24.6 44.2 36.8 48 54.6 32 45.6 16 54.6 19.8 36.8 6.3 24.6 24.4 22.6Z" fill="${c}" stroke="#12406a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="27" cy="28" r="2.2" fill="#12406a"/><circle cx="37" cy="28" r="2.2" fill="#12406a"/><path d="M28 35q4 3 8 0" stroke="#12406a" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
    const shell = c => `<svg viewBox="0 0 60 48"><path d="M30 44 4 22Q10 4 30 4T56 22Z" fill="${c}" stroke="#12406a" stroke-width="3" stroke-linejoin="round"/><path d="M30 44 16 10M30 44V6M30 44 44 10M30 44 8 20M30 44 52 20" stroke="#12406a" stroke-width="2" opacity=".5"/></svg>`;
    const crab = `<svg viewBox="0 0 90 60"><g stroke="#12406a" stroke-width="3" stroke-linecap="round" fill="none"><path d="M24 40 12 50M26 44 18 56M64 44 72 56M66 40 78 50"/><path d="M34 22 32 12M56 22 58 12"/></g>
      <path class="claw" d="M20 34Q8 30 6 18Q14 10 22 16Q16 20 20 24Q26 22 26 30Z" fill="#ff7b6b" stroke="#12406a" stroke-width="3" stroke-linejoin="round"/>
      <path class="claw r" d="M70 34Q82 30 84 18Q76 10 68 16Q74 20 70 24Q64 22 64 30Z" fill="#ff7b6b" stroke="#12406a" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="45" cy="36" rx="24" ry="16" fill="#ff8a7a" stroke="#12406a" stroke-width="3"/><circle cx="32" cy="10" r="5" fill="#fff" stroke="#12406a" stroke-width="2.5"/><circle cx="58" cy="10" r="5" fill="#fff" stroke="#12406a" stroke-width="2.5"/><circle cx="33" cy="10" r="2.2" fill="#12406a"/><circle cx="57" cy="10" r="2.2" fill="#12406a"/><circle cx="34" cy="38" r="3" fill="#ffb3c0"/><circle cx="56" cy="38" r="3" fill="#ffb3c0"/><path d="M40 40q5 4 10 0" stroke="#12406a" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`;
    let fl = `<div class="crab">${crab}</div>`;
    fl += `<div class="deco tw" style="--x:22%;--b:3%;--w:46px;--dl:-1s">${star("#ffb86b")}</div>`;
    fl += `<div class="deco tw" style="--x:71%;--b:6%;--w:38px;--dl:-2.4s">${star("#ff9fb2")}</div>`;
    fl += `<div class="deco" style="--x:58%;--b:2%;--w:40px">${shell("#ffe0ec")}</div>`;
    fl += `<div class="deco" style="--x:91%;--b:4%;--w:34px">${shell("#e2dcff")}</div>`;
    fl += `<div class="deco" style="--x:4%;--b:2%;--w:30px">${shell("#fff1c9")}</div>`;
    for (let i = 0; i < 8; i++) fl += `<i class="spark" style="--x:${rnd(2, 97).toFixed(1)}%;--b:${rnd(1, 9).toFixed(1)}%;--dl:${-rnd(0, 2.6).toFixed(1)}s"></i>`;
    W.insertAdjacentHTML("beforeend", fl);
  })();

  /* ---------- หน้าตั้งค่า ---------- */
  function seg(id, key, conv = v => v, after) {
    const box = $(id);
    const sync = () => $$(id + " button[data-v]").forEach(b => b.setAttribute("aria-checked", String(conv(b.dataset.v) === cfg[key])));
    box.addEventListener("click", e => {
      const b = e.target.closest("button[data-v]"); if (!b) return;
      cfg[key] = conv(b.dataset.v); sync(); save(); SFX.pick(); after && after();
    });
    sync();
  }
  const syncMode = () => { $("#digitField").hidden = cfg.mode !== "random"; $("#customField").hidden = cfg.mode !== "custom"; };
  seg("#targetSeg", "mode", v => v, () => { syncMode(); check(); });
  seg("#digitSeg", "digits", Number, check);
  seg("#countSeg", "count", Number, check);
  seg("#timeSeg", "time", Number);
  seg("#qSeg", "qs", Number);
  syncMode();
  const syncOps = () => $$("#opSeg [data-op]").forEach(b => b.setAttribute("aria-pressed", String(!!cfg.ops[b.dataset.op])));
  $("#opSeg").addEventListener("click", e => {
    const b = e.target.closest("[data-op]"); if (!b) return;
    cfg.ops[b.dataset.op] = !cfg.ops[b.dataset.op]; syncOps(); save(); SFX.pick(); check();
  });
  syncOps();
  const inT = $("#customTarget");
  inT.value = cfg.custom;
  inT.addEventListener("input", () => { inT.value = inT.value.replace(/\D/g, "").slice(0, 5); cfg.custom = inT.value; save(); clearTimeout(inT._t); inT._t = setTimeout(check, 350); });

  // ตรวจว่าการตั้งค่าแบบนี้สร้างโจทย์ได้จริงไหม
  const customVal = () => { const v = parseInt(cfg.custom, 10); return v >= 1 && v <= 99999 ? v : null; };
  function check() {
    const note = $("#setNote"), btn = $("#startBtn");
    let msg = "";
    if (cfg.mode === "custom" && customVal() == null) msg = "กรอกผลลัพธ์เป็นจำนวนเต็ม 1–99999";
    else {
      const g = QC.generate({ count: cfg.count, digits: cfg.digits, target: cfg.mode === "custom" ? customVal() : null, ops: opsOf(), ms: 500 });
      if (!g) msg = cfg.mode === "custom"
        ? `หาชุดตัวเลข ${cfg.count} ตัวที่ได้ ${customVal()} ไม่พบ ลองเพิ่มจำนวนตัวเลข เปิดเครื่องหมายเพิ่ม หรือเปลี่ยนผลลัพธ์`
        : `ตัวเลข ${cfg.count} ตัวทำผลลัพธ์ ${cfg.digits} หลักไม่ได้ ลองเพิ่มจำนวนตัวเลข หรือเปิดยกกำลัง/แฟคทอเรียล`;
    }
    note.hidden = !msg; note.textContent = msg; btn.disabled = !!msg;
  }
  check();

  // ตัวอย่างในหน้าแรก: สุ่มโจทย์ง่ายๆ เปลี่ยนไปเรื่อยๆ
  function demo() {
    const g = QC.generate({ count: 4, digits: 2, ops: { "+": 1, "-": 1, "*": 1, "/": 1 }, ms: 200 });
    if (!g) return;
    $(".demo-target b").textContent = g.target;
    $(".demo-nums").innerHTML = g.nums.map(n => `<i>${n}</i>`).join("");
    $("#demoSol").textContent = `${QC.toText(g.best)} = ${g.target}`;
  }
  demo();
  const demoTimer = setInterval(() => { if (!$("#sSetup").hidden) demo(); }, 6000);

  /* ---------- เกม ---------- */
  const sPlay = $("#sPlay"), sSetup = $("#sSetup");
  let G = null, raf = 0;
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const HURRY = 10;

  function start() {
    G = { i: 0, total: cfg.qs, list: [], phase: "idle", left: 0, used: 0, last: 0, paused: false, lastSec: -1, ops: opsOf() };
    sSetup.hidden = true; sPlay.hidden = false; scrollTo(0, 0); document.body.classList.add("playing");
    $("#qAll").textContent = G.total ? `/ ${G.total}` : "";
    $("#opsRow").innerHTML = `<em>ใช้ได้</em><span>+</span><span>−</span><span>×</span><span>÷</span><span>( )</span>`
      + (G.ops["^"] ? `<span>a<sup>n</sup></span>` : "") + (G.ops.r ? `<span>√</span>` : "") + (G.ops["!"] ? `<span>n!</span>` : "");
    tallies();
    SFX.start();
    nextQ();
  }

  function nextQ() {
    if (G.total && G.i >= G.total) return summary();
    const avoid = G.list.map(q => q.target);
    const q = QC.generate({ count: cfg.count, digits: cfg.digits, target: cfg.mode === "custom" ? customVal() : null, ops: G.ops, avoid, ms: 1500 })
      || QC.generate({ count: cfg.count, digits: cfg.digits, target: cfg.mode === "custom" ? customVal() : null, ops: G.ops, ms: 1500 });
    if (!q) { alert("สร้างโจทย์ไม่ได้ ลองเปลี่ยนการตั้งค่า"); return toSetup(); }
    q.status = ""; q.time = 0;
    G.list.push(q); G.i++;
    $("#qNow").textContent = G.i;
    const tw = $("#targetWrap"); tw.className = "target-wrap";
    $("#stateBadge").hidden = true;
    $("#clock").className = "clock";
    $("#vignette").classList.remove("on");
    // ขนาดตัวเลขผลลัพธ์ตามจำนวนหลัก
    const len = String(q.target).length;
    $("#target").style.setProperty("--fs", [0, .4, .38, .32, .26, .21][len]);
    $("#nums").innerHTML = q.nums.map((n, i) => `<div class="num" style="--i:${i}">${n}</div>`).join("");
    q.nums.forEach((_, i) => setTimeout(() => SFX.pop(i), 150 + i * 120));
    // หมุนตัวเลขผลลัพธ์แบบตู้สล็อต แล้วค่อยเริ่มจับเวลา
    G.phase = "reveal"; buttons();
    tw.classList.add("roll"); SFX.roll();
    const tn = $("#targetNum"), lo = Math.pow(10, len - 1), hi = Math.pow(10, len) - 1;
    const rollT = setInterval(() => { tn.textContent = Math.floor(rnd(lo, hi + 1)); }, 60);
    setRing(1);
    $("#clockTxt").textContent = cfg.time ? fmt(cfg.time) : "0:00";
    setTimeout(() => {
      clearInterval(rollT); tn.textContent = q.target; tw.classList.remove("roll");
      pulse(tn);
      G.phase = "run"; G.paused = false; G.left = cfg.time; G.used = 0; G.lastSec = -1; G.last = performance.now();
      buttons(); loop();
    }, 900);
  }
  function pulse(el) { el.animate([{ transform: "scale(1.35)" }, { transform: "scale(.92)" }, { transform: "scale(1)" }], { duration: 450, easing: "ease-out" }); }

  function setRing(frac) { $("#ringFg").style.strokeDashoffset = String(100 - Math.max(0, Math.min(1, frac)) * 100); }
  function loop() {
    cancelAnimationFrame(raf);
    const step = now => {
      if (!G || G.phase !== "run") return;
      const dt = (now - G.last) / 1000; G.last = now;
      if (!G.paused) {
        G.used += dt;
        if (cfg.time) {
          G.left = cfg.time - G.used;
          setRing(G.left / cfg.time);
          $("#clockTxt").textContent = fmt(G.left);
          const sec = Math.ceil(G.left);
          if (G.left <= HURRY && sec !== G.lastSec && G.left > 0) {
            G.lastSec = sec;
            $("#targetWrap").classList.add("hurry"); $("#vignette").classList.add("on");
            const c = $("#clock"); c.classList.remove("hurry"); void c.offsetWidth; c.classList.add("hurry");
            SFX.tick(sec <= 3);
          }
          if (G.left <= 0) return timeUp();
        } else {
          $("#clockTxt").textContent = fmt(G.used);
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  function stopClock(kind) {
    cancelAnimationFrame(raf);
    const q = G.list[G.list.length - 1];
    q.status = kind; q.time = Math.min(G.used, cfg.time || Infinity);
    G.phase = "done"; G.paused = false; $("#paused").hidden = true;
    const tw = $("#targetWrap"); tw.classList.remove("hurry"); tw.classList.add(kind === "ok" ? "done-ok" : "done-to");
    $("#vignette").classList.remove("on");
    $("#clock").className = "clock stop";
    const b = $("#stateBadge"); b.hidden = false; b.className = "state-badge " + (kind === "ok" ? "ok" : "to");
    b.textContent = kind === "ok" ? `ตอบได้ใน ${Math.max(1, Math.round(q.time))} วินาที` : kind === "to" ? "หมดเวลา" : "ดูเฉลย";
    tallies(); buttons();
  }

  function got() {
    if (!G || G.phase !== "run") return;
    stopClock("ok");
    SFX.correct();
    banner("เยี่ยมมาก!", "ok");
    bubbleBurst($("#target"), 26);
    fishJump();
  }
  function timeUp() {
    setRing(0); $("#clockTxt").textContent = "0:00";
    stopClock("to");
    SFX.timeup(); setTimeout(() => SFX.wave(), 150);
    waveSweep();
    setTimeout(() => banner("หมดเวลา!", "to"), 350);
    bubbleBurst($("#target"), 14);
  }
  function togglePause() {
    if (!G || G.phase !== "run") return;
    G.paused = !G.paused; $("#paused").hidden = !G.paused; G.last = performance.now();
    SFX.tap(); buttons();
  }

  function buttons() {
    const run = G && G.phase === "run", done = G && G.phase === "done";
    $("#pauseBtn").disabled = !run;
    $("#pauseIc").className = "ic " + (G && G.paused ? "play" : "pause");
    $("#pauseTxt").textContent = G && G.paused ? "เล่นต่อ" : "หยุดชั่วคราว";
    $("#gotBtn").disabled = !run || (G && G.paused);
    $("#guideBtn").disabled = !(run || done);
    $("#nextBtn").disabled = !done;
    $("#nextBtn").textContent = done && G.total && G.i >= G.total ? "ดูสรุปผล" : "ข้อต่อไป";
    $("#guideBtn").classList.toggle("glow", done && G.list[G.list.length - 1].status !== "ok" && !G.list[G.list.length - 1].seen);
    $("#nextBtn").classList.toggle("glow", done);
  }
  function tallies() {
    const ok = G.list.filter(q => q.status === "ok").length, to = G.list.filter(q => q.status === "to" || q.status === "give").length;
    $("#cntOk").textContent = ok; $("#cntTo").textContent = to;
  }

  /* ---------- เฉลย ---------- */
  function guide() {
    if (!G || (G.phase !== "run" && G.phase !== "done")) return;
    if (G.phase === "run") stopClock("give");
    const q = G.list[G.list.length - 1]; q.seen = true; buttons();
    if (!q.sols) q.sols = QC.solutions(q.nums, G.ops, q.target, 3);
    if (!q.sols.length) q.sols = [q.best];
    const tabs = $("#gTabs");
    tabs.innerHTML = q.sols.length > 1 ? q.sols.map((_, i) => `<button type="button" role="tab" data-i="${i}">วิธีที่ ${i + 1}</button>`).join("") : "";
    showSol(q, 0);
    $("#guide").hidden = false; SFX.guide();
  }
  function showSol(q, i) {
    const nd = q.sols[i];
    $$("#gTabs button").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.i === i)));
    $("#gTitle").textContent = q.sols.length > 1 ? "แนวคิด" : "แนวคิด";
    $("#gExpr").innerHTML = `${QC.toHTML(nd)}<span class="eq">=</span><b class="nu">${q.target}</b>`;
    $("#gSteps").innerHTML = QC.steps(nd).map((s, k) => `<li style="--i:${k}"><span class="k">${k + 1}</span><span class="t">${s.html}${s.note ? `<span class="nt">${s.note}</span>` : ""}</span></li>`).join("");
  }
  $("#gTabs").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (!b) return; SFX.tap(); showSol(G.list[G.list.length - 1], +b.dataset.i); });
  const closeGuide = () => { $("#guide").hidden = true; };
  $("#gClose").addEventListener("click", () => { SFX.tap(); closeGuide(); });
  $("#guide").addEventListener("click", e => { if (e.target.id === "guide") closeGuide(); });

  /* ---------- สรุปผล ---------- */
  function summary() {
    cancelAnimationFrame(raf);
    const ok = G.list.filter(q => q.status === "ok").length;
    $("#sumOk").textContent = ok; $("#sumTo").textContent = G.list.length - ok;
    $("#sumTitle").textContent = ok === G.list.length ? "ยอดเยี่ยม! ตอบได้ทุกข้อ" : "ขึ้นสู่ผิวน้ำแล้ว!";
    $("#sumList").innerHTML = G.list.map((q, i) => `<li class="${q.status === "ok" ? "ok" : "to"}"><i></i>ข้อ ${i + 1} · ${q.target}</li>`).join("");
    $("#summary").hidden = false;
    SFX.fanfare(); bubbleBurst($("#summary .modal"), 30);
    G.phase = "over";
  }

  /* ---------- ปุ่มต่างๆ ---------- */
  $("#startBtn").addEventListener("click", () => { if (!$("#startBtn").disabled) start(); });
  $("#gotBtn").addEventListener("click", got);
  $("#pauseBtn").addEventListener("click", togglePause);
  $("#guideBtn").addEventListener("click", guide);
  $("#nextBtn").addEventListener("click", () => { if (G && G.phase === "done") { SFX.tap(); closeGuide(); nextQ(); } });
  $("#again").addEventListener("click", () => { $("#summary").hidden = true; start(); });
  $("#toSetup").addEventListener("click", () => { $("#summary").hidden = true; toSetup(); });
  $("#backSetup").addEventListener("click", () => {
    if (G && G.phase !== "over" && G.list.some(q => q.status)) { $("#confirm").hidden = false; return; }
    toSetup();
  });
  $("#cfNo").addEventListener("click", () => { $("#confirm").hidden = true; });
  $("#cfYes").addEventListener("click", () => { $("#confirm").hidden = true; toSetup(); });
  function toSetup() {
    cancelAnimationFrame(raf); G = null;
    $("#vignette").classList.remove("on"); closeGuide();
    sPlay.hidden = true; sSetup.hidden = false; scrollTo(0, 0); document.body.classList.remove("playing"); check();
  }
  // คีย์ลัด: เว้นวรรค = ตอบได้แล้ว, Enter = ข้อต่อไป, H = เฉลย, P = หยุด, Esc = ปิดหน้าต่าง
  document.addEventListener("keydown", e => {
    if (sPlay.hidden || e.target.closest("input")) return;
    if (e.key === "Escape") { closeGuide(); $("#confirm").hidden = true; return; }
    if (!$("#guide").hidden && e.key !== "Enter") return;
    if (e.key === " ") { e.preventDefault(); got(); }
    else if (e.key === "Enter") { if (G && G.phase === "done") { closeGuide(); nextQ(); } }
    else if (e.key === "h" || e.key === "H") guide();
    else if (e.key === "p" || e.key === "P") togglePause();
  });

  /* ---------- เอฟเฟกต์ ---------- */
  function bubbleBurst(el, n) {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, fx = $("#fx");
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i"), z = rnd(10, 34), a = rnd(0, Math.PI * 2), d = rnd(60, 220);
      b.className = "pop-bub"; b.style.cssText = `left:${cx}px;top:${cy}px;width:${z}px;height:${z}px`;
      fx.appendChild(b);
      b.animate([{ transform: "translate(0,0) scale(.3)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 120}px) scale(1)`, opacity: .9, offset: .7 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 180}px) scale(1.4)`, opacity: 0 }],
        { duration: rnd(900, 1500), easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => b.remove();
    }
  }
  function banner(text, kind) {
    const t = document.createElement("div"); t.className = "banner " + kind; t.textContent = text; $("#fx").appendChild(t);
    t.animate([{ transform: "scale(0) rotate(-12deg)", opacity: 0 }, { transform: "scale(1.15) rotate(3deg)", opacity: 1, offset: .25 }, { transform: "scale(1) rotate(-2deg)", offset: .4 },
      { transform: "scale(1) rotate(-2deg) translateY(0)", opacity: 1, offset: .8 }, { transform: "scale(.9) translateY(-30px)", opacity: 0 }],
      { duration: 1600, easing: "ease-out" }).onfinish = () => t.remove();
  }
  function fishJump() {
    ["clownfish", "dolphin", "turtle"].forEach((p, i) => {
      const f = document.createElement("div"); f.className = "fish-pop"; f.innerHTML = `<img src="../quick-eye/img/${p}.webp" alt="">`;
      const x = innerWidth * (.25 + i * .25), y = innerHeight + 60; f.style.left = x + "px"; f.style.top = y + "px";
      $("#fx").appendChild(f);
      const dx = rnd(-80, 80), up = innerHeight * rnd(.45, .65);
      f.animate([{ transform: "translate(0,0) rotate(-30deg)" }, { transform: `translate(${dx / 2}px,-${up}px) rotate(0deg)`, offset: .5 }, { transform: `translate(${dx}px,0) rotate(40deg)` }],
        { duration: 1400, delay: i * 140, easing: "cubic-bezier(.3,.6,.4,1)", fill: "backwards" }).onfinish = () => f.remove();
    });
  }
  function waveSweep() {
    const w = document.createElement("div"); w.className = "wave-sweep";
    w.innerHTML = `<svg viewBox="0 0 1600 800" preserveAspectRatio="none"><path d="M0 0 H1300 Q1380 100 1330 200 T1360 400 T1320 600 T1360 800 H0Z" fill="rgba(127,211,242,.92)"/><path d="M0 0 H1240 Q1320 100 1270 200 T1300 400 T1260 600 T1300 800 H0Z" fill="rgba(29,143,207,.9)"/><g fill="#fff" opacity=".85"><circle cx="1350" cy="160" r="14"/><circle cx="1390" cy="330" r="9"/><circle cx="1340" cy="520" r="16"/><circle cx="1400" cy="660" r="8"/></g></svg>`;
    document.body.appendChild(w);
    const svg = w.firstChild;
    svg.animate([{ transform: "translateX(0)" }, { transform: "translateX(260vw)" }], { duration: 1500, easing: "cubic-bezier(.45,.05,.4,1)" }).onfinish = () => w.remove();
  }
})();
