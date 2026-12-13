/* ซูโดกุผจญป่า
   - เลือกขนาด 4×4, 6×6, 9×9 และระดับ ง่าย ปานกลาง ยาก เชี่ยวชาญ
   - ตอบผิดได้ไม่เกิน 3 ครั้ง (ตรวจกับเฉลยทันที)
   - มีจดโน้ต ย้อนกลับ ลบ ตัวช่วย 3 ครั้ง พักเกม และเอฟเฟกต์ตอนตอบผิด ตอนครบแถว และตอนชนะ */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => s < 60 ? `${s} วิ` : `${(s / 60) | 0} นาที ${String(s % 60).padStart(2, "0")} วิ`;
  const LV = { easy: "ง่าย", medium: "ปานกลาง", hard: "ยาก", expert: "เชี่ยวชาญ" };
  const LV_ANI = { easy: "rabbit", medium: "fox", hard: "bear", expert: "owl" };

  /* ---------- เสียง (สังเคราะห์สด ถ้าเล่นไม่ได้ก็เงียบไป) ---------- */
  const SFX = (() => {
    let ctx = null, out = null, on = true;
    try { on = localStorage.getItem("kp-sdk-sound") !== "0"; } catch (e) { /* ข้าม */ }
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
      set on(v) { on = v; try { localStorage.setItem("kp-sdk-sound", v ? "1" : "0"); } catch (e) { /* ข้าม */ } if (v) ac(); },
      unlock() { if (on) ac(); },
      tap() { tone(820, { d: .06, type: "triangle", v: .12, f2: 1100 }); },
      pick() { tone(520, { d: .1, v: .18, f2: 880 }); },
      note() { tone(1300, { d: .05, type: "triangle", v: .08 }); },
      place() { tone(660, { d: .12, type: "triangle", v: .18, f2: 990 }); tone(1320, { t: .05, d: .12, v: .06 }); },
      wrong() { tone(330, { d: .16, type: "square", v: .07, f2: 200 }); tone(160, { t: .12, d: .35, type: "sine", v: .26, f2: 80 }); },
      heart() { tone(520, { d: .1, type: "triangle", v: .12, f2: 260 }); tone(240, { t: .1, d: .25, type: "triangle", v: .1, f2: 120 }); },
      group() { [784, 988, 1175].forEach((f, i) => tone(f, { t: i * .07, d: .22, type: "triangle", v: .15 })); },
      hint() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, { t: i * .05, d: .2, v: .08 })); },
      start() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .09, d: .22, type: "triangle", v: .14 })); },
      win() {
        const m = [523, 659, 784, 1047, 880, 1047, 1319, 1568];
        m.forEach((f, i) => tone(f, { t: i * .12, d: .35, type: "triangle", v: .16 }));
        m.forEach((f, i) => tone(f / 2, { t: i * .12, d: .3, type: "sine", v: .08 }));
        for (let i = 0; i < 12; i++) tone(rnd(1800, 3400), { t: 1 + i * .07, d: .15, v: .04 });
      },
      lose() { [523, 466, 415, 349].forEach((f, i) => tone(f, { t: i * .22, d: .35, type: "triangle", v: .14 })); }
    };
    Object.keys(api).forEach(k => {
      const d = Object.getOwnPropertyDescriptor(api, k);
      if (typeof d.value === "function") { const fn = d.value; api[k] = (...a) => { try { fn(...a); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ } }; }
    });
    return api;
  })();
  const syncSound = () => $$("[data-sound]").forEach(b => { b.classList.toggle("muted", !SFX.on); b.setAttribute("aria-pressed", String(SFX.on)); });
  $$("[data-sound]").forEach(b => b.addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); SFX.tap(); }));
  syncSound();
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  /* ---------- สัตว์น่ารัก (วาดด้วย SVG) ---------- */
  const INK = "#2b3a2e", ST = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  function face(ey = 58, dx = 12, my = ey + 13) {
    const l = 50 - dx, r = 50 + dx;
    return `<g class="face-ok"><circle cx="${l}" cy="${ey}" r="4.6" fill="${INK}"/><circle cx="${r}" cy="${ey}" r="4.6" fill="${INK}"/>
      <circle cx="${l + 1.6}" cy="${ey - 1.8}" r="1.6" fill="#fff"/><circle cx="${r + 1.6}" cy="${ey - 1.8}" r="1.6" fill="#fff"/>
      <path d="M${50 - 4.5} ${my} Q50 ${my + 4.5} ${50 + 4.5} ${my}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>
      <g class="face-oops" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${l - 4} ${ey - 4} L${l + 3} ${ey} L${l - 4} ${ey + 4}"/><path d="M${r + 4} ${ey - 4} L${r - 3} ${ey} L${r + 4} ${ey + 4}"/>
      <ellipse cx="50" cy="${my + 1.5}" rx="3.2" ry="3.8" fill="${INK}"/></g>
      <ellipse cx="${l - 9}" cy="${ey + 8}" rx="5.5" ry="3.2" fill="#ff9fb0" opacity=".75"/><ellipse cx="${r + 9}" cy="${ey + 8}" rx="5.5" ry="3.2" fill="#ff9fb0" opacity=".75"/>`;
  }
  const ANIMALS = {
    fox: () => `<path d="M17 50 L21 11 L45 32Z" fill="#f08a3c" ${ST}/><path d="M83 50 L79 11 L55 32Z" fill="#f08a3c" ${ST}/>
      <path d="M23 40 L24 22 L36 32Z" fill="#ffe3c4"/><path d="M77 40 L76 22 L64 32Z" fill="#ffe3c4"/>
      <path d="M50 26 C74 26 88 44 86 62 C84 82 66 91 50 91 C34 91 16 82 14 62 C12 44 26 26 50 26Z" fill="#f59a4a" ${ST}/>
      <path d="M16 64 C26 72 38 76 50 70 C62 76 74 72 84 64 C82 82 66 90 50 90 C34 90 18 82 16 64Z" fill="#fff7ea"/>
      <ellipse cx="50" cy="69" rx="4.2" ry="3" fill="${INK}"/>${face(57, 14, 75)}`,
    rabbit: () => `<ellipse cx="37" cy="27" rx="9.5" ry="24" transform="rotate(-10 37 27)" fill="#fffaf5" ${ST}/><ellipse cx="63" cy="27" rx="9.5" ry="24" transform="rotate(10 63 27)" fill="#fffaf5" ${ST}/>
      <ellipse cx="37" cy="29" rx="4.2" ry="15" transform="rotate(-10 37 29)" fill="#ffc3cf"/><ellipse cx="63" cy="29" rx="4.2" ry="15" transform="rotate(10 63 29)" fill="#ffc3cf"/>
      <ellipse cx="50" cy="64" rx="33" ry="27" fill="#fffaf5" ${ST}/>
      <path d="M47 69 L53 69 L50 72.5Z" fill="#ff8fa6" stroke="#ff8fa6" stroke-width="2" stroke-linejoin="round"/>${face(60, 13, 74)}`,
    bear: () => `<circle cx="22" cy="38" r="12" fill="#c28455" ${ST}/><circle cx="78" cy="38" r="12" fill="#c28455" ${ST}/>
      <circle cx="22" cy="38" r="5.5" fill="#f2c9a0"/><circle cx="78" cy="38" r="5.5" fill="#f2c9a0"/>
      <circle cx="50" cy="62" r="33" fill="#c28455" ${ST}/><ellipse cx="50" cy="74" rx="14" ry="10.5" fill="#f2d6b3"/>
      <ellipse cx="50" cy="69.5" rx="5" ry="3.6" fill="${INK}"/>${face(57, 14, 77)}`,
    owl: () => `<path d="M20 30 L20 8 L38 20Z" fill="#8b5e45" ${ST}/><path d="M80 30 L80 8 L62 20Z" fill="#8b5e45" ${ST}/>
      <path d="M50 16 C78 16 88 40 86 62 C84 84 68 94 50 94 C32 94 16 84 14 62 C12 40 22 16 50 16Z" fill="#a8775a" ${ST}/>
      <ellipse cx="50" cy="76" rx="22" ry="16" fill="#f3dcc0"/>
      <path d="M41 74 q3 3 6 0 M53 74 q3 3 6 0 M47 82 q3 3 6 0" fill="none" stroke="#c9a27f" stroke-width="2" stroke-linecap="round"/>
      <circle cx="35" cy="46" r="14" fill="#fff8e8" ${ST}/><circle cx="65" cy="46" r="14" fill="#fff8e8" ${ST}/>
      <g class="face-ok"><circle cx="36" cy="47" r="6.5" fill="${INK}"/><circle cx="64" cy="47" r="6.5" fill="${INK}"/><circle cx="38" cy="44.5" r="2.2" fill="#fff"/><circle cx="66" cy="44.5" r="2.2" fill="#fff"/></g>
      <g class="face-oops" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M30 42 L38 47 L30 52"/><path d="M70 42 L62 47 L70 52"/></g>
      <path d="M45 56 L55 56 L50 64Z" fill="#ffb02e" ${ST}/>
      <ellipse cx="20" cy="60" rx="5" ry="3" fill="#ff9fb0" opacity=".7"/><ellipse cx="80" cy="60" rx="5" ry="3" fill="#ff9fb0" opacity=".7"/>`,
    frog: () => `<circle cx="30" cy="36" r="14" fill="#7fcf6c" ${ST}/><circle cx="70" cy="36" r="14" fill="#7fcf6c" ${ST}/>
      <ellipse cx="50" cy="64" rx="40" ry="27" fill="#7fcf6c" ${ST}/>
      <circle cx="30" cy="36" r="8.5" fill="#fff"/><circle cx="70" cy="36" r="8.5" fill="#fff"/>
      <g class="face-ok"><circle cx="31" cy="37" r="4.6" fill="${INK}"/><circle cx="69" cy="37" r="4.6" fill="${INK}"/>
      <path d="M33 66 Q50 80 67 66" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>
      <g class="face-oops" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M26 33 L33 37 L26 41"/><path d="M74 33 L67 37 L74 41"/><ellipse cx="50" cy="70" rx="4" ry="4.5" fill="${INK}"/></g>
      <ellipse cx="24" cy="60" rx="6" ry="3.4" fill="#ff9fb0" opacity=".75"/><ellipse cx="76" cy="60" rx="6" ry="3.4" fill="#ff9fb0" opacity=".75"/>`,
    hedgehog: () => `<path d="M14 66 L8 50 L20 50 L14 34 L28 40 L28 22 L40 32 L48 16 L56 30 L66 18 L70 34 L84 28 L82 44 L94 46 L86 60 L92 72 Z" fill="#9b7356" ${ST}/>
      <ellipse cx="52" cy="68" rx="32" ry="24" fill="#f3dcc0" ${ST}/>
      <ellipse cx="52" cy="72" rx="4.6" ry="3.4" fill="${INK}"/>${face(63, 13, 78)}`
  };
  const animal = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${ANIMALS[k]()}</svg>`;
  const HEART = `<svg viewBox="0 0 32 30"><path class="hf" d="M16 28 C6 21 2 15 2 9.5 A7 7 0 0 1 16 6 A7 7 0 0 1 30 9.5 C30 15 26 21 16 28Z" fill="#ff6b7d" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 9 q2-3 5-2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/></svg>`;
  const BROKEN = `<svg viewBox="0 0 32 30"><g class="hl"><path d="M16 28 C6 21 2 15 2 9.5 A7 7 0 0 1 16 6 L13 13 L17 17 L14 22Z" fill="#ff6b7d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g><g class="hr"><path d="M16 28 L14 22 L17 17 L13 13 L16 6 A7 7 0 0 1 30 9.5 C30 15 26 21 16 28Z" fill="#ff6b7d" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g></svg>`;
  const STAR = `<svg viewBox="0 0 50 48"><path class="sf" d="M25 3 31.5 17 47 18.6 35.4 29 38.6 44.4 25 36.6 11.4 44.4 14.6 29 3 18.6 18.5 17Z" fill="#ffd34d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;

  /* ---------- ฉากป่า ---------- */
  function pine(c1, c2) {
    return `<svg viewBox="0 0 60 100" preserveAspectRatio="none"><rect x="26" y="78" width="8" height="22" fill="#8a5a3b"/>
      <path d="M30 4 L52 40 L8 40Z" fill="${c1}"/><path d="M30 22 L56 62 L4 62Z" fill="${c2}"/><path d="M30 42 L60 84 L0 84Z" fill="${c1}"/></svg>`;
  }
  function roundTree(c1, c2) {
    return `<svg viewBox="0 0 60 100" preserveAspectRatio="none"><path d="M27 60 L25 100 L35 100 L33 60Z" fill="#8a5a3b"/>
      <circle cx="30" cy="34" r="26" fill="${c1}"/><circle cx="16" cy="52" r="16" fill="${c2}"/><circle cx="44" cy="52" r="16" fill="${c2}"/><circle cx="24" cy="26" r="8" fill="rgba(255,255,255,.18)"/></svg>`;
  }
  function scene() {
    const far = $("#treesFar"), near = $("#treesNear");
    const wide = innerWidth;
    let h = "";
    const nf = Math.round(wide / 70);
    for (let i = 0; i < nf; i++) {
      const w = rnd(40, 70), x = (i + rnd(-.3, .3)) / nf * 100;
      h += `<div class="tree" style="left:${x}%;width:${w}px;height:${rnd(70, 100)}%;--d:${rnd(6, 10).toFixed(1)}s;--dl:${-rnd(0, 6).toFixed(1)}s">${Math.random() < .6 ? pine("#7fbf73", "#93cc84") : roundTree("#8fcb7c", "#a2d68f")}</div>`;
    }
    far.innerHTML = h;
    h = "";
    const nn = Math.round(wide / 150);
    for (let i = 0; i < nn; i++) {
      const w = rnd(70, 120), x = (i + rnd(-.25, .25)) / nn * 100;
      h += `<div class="tree" style="left:${x}%;width:${w}px;height:${rnd(70, 100)}%;--d:${rnd(5, 8).toFixed(1)}s;--dl:${-rnd(0, 6).toFixed(1)}s">${Math.random() < .5 ? pine("#3f9a4b", "#4fae57") : roundTree("#47a650", "#5cb85f")}</div>`;
    }
    near.innerHTML = h;
    // พุ่มไม้ และสัตว์แอบโผล่หลังพุ่ม
    const pk = ["rabbit", "fox", "frog", "hedgehog", "bear"];
    h = "";
    [[4, "rabbit", 0], [30, "frog", 3], [70, "hedgehog", 6], [88, "fox", 1.5]].forEach(([x, k, dl]) => {
      h += `<div class="peek" style="left:${x}%;--dl:${dl}s">${animal(k)}</div>`;
    });
    for (let i = 0; i < 9; i++) {
      const w = rnd(110, 200);
      h += `<div class="bush" style="left:${(i / 8 * 100 - 6 + rnd(-3, 3)).toFixed(1)}%;width:${w}px;height:${(w * rnd(.45, .6)).toFixed(0)}px"></div>`;
    }
    $("#bushes").innerHTML = h;
    void pk;
    // ใบไม้ร่วง หิ่งห้อย ผีเสื้อ
    const LC = ["#7fcf6c", "#a6d98d", "#ffd567", "#f5a04a", "#5dbb63", "#c9e86a"];
    h = "";
    for (let i = 0; i < 16; i++) h += `<span class="leaf-f" style="--x:${rnd(0, 100).toFixed(1)}%;--s:${rnd(12, 22) | 0}px;--d:${rnd(9, 16).toFixed(1)}s;--dl:${-rnd(0, 16).toFixed(1)}s;--dx:${rnd(-120, 120) | 0}px;--c:${pick(LC)}"><i></i></span>`;
    for (let i = 0; i < 14; i++) h += `<span class="fly" style="--x:${rnd(2, 98).toFixed(1)}%;--y:${rnd(30, 88).toFixed(1)}%;--d:${rnd(2.5, 5).toFixed(1)}s;--dl:${-rnd(0, 5).toFixed(1)}s;--mx:${rnd(-40, 40) | 0}px;--my:${rnd(-40, 20) | 0}px"></span>`;
    [["#ff9fc8", "#ffd567"], ["#8fd3ff", "#c9b6ff"], ["#ffd567", "#ff9f6b"]].forEach(([a, b], i) => {
      h += `<span class="bfly" style="--x:${[10, 55, 78][i]}%;--y:${[22, 12, 40][i]}%;--d:${rnd(14, 20).toFixed(1)}s;--dl:${-rnd(0, 10).toFixed(1)}s"><svg viewBox="0 0 34 28"><g class="w">
        <path d="M17 14 C10 0 0 2 2 10 C3 15 10 16 17 14Z" fill="${a}" stroke="${INK}" stroke-width="1.8"/><path d="M17 14 C24 0 34 2 32 10 C31 15 24 16 17 14Z" fill="${a}" stroke="${INK}" stroke-width="1.8"/>
        <path d="M17 14 C11 18 6 26 11 26 C14 26 16 20 17 14Z" fill="${b}" stroke="${INK}" stroke-width="1.8"/><path d="M17 14 C23 18 28 26 23 26 C20 26 18 20 17 14Z" fill="${b}" stroke="${INK}" stroke-width="1.8"/></g>
        <rect x="15.8" y="8" width="2.4" height="14" rx="1.2" fill="${INK}"/></svg></span>`;
    });
    $("#fx").innerHTML = h;
  }
  scene();
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(scene, 300); });

  /* ---------- หน้าตั้งค่า ---------- */
  const DEF = { n: 9, lvl: "easy" };
  let cfg = { ...DEF };
  try { cfg = { ...DEF, ...JSON.parse(localStorage.getItem("kp-sdk-cfg") || "{}") }; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  if (![4, 6, 9].includes(cfg.n)) cfg.n = 9;
  if (!LV[cfg.lvl]) cfg.lvl = "easy";
  const saveCfg = () => { try { localStorage.setItem("kp-sdk-cfg", JSON.stringify(cfg)); } catch (e) { /* ข้าม */ } };
  let best = {};
  try { best = JSON.parse(localStorage.getItem("kp-sdk-best") || "{}"); } catch (e) { /* ข้าม */ }

  $("#heroArt").innerHTML = ["rabbit", "owl", "fox"].map(k => `<div class="ha">${animal(k)}</div>`).join("");
  $$(".ani").forEach(el => { el.innerHTML = animal(el.dataset.ani); });
  function syncPick() {
    $$("#sizePick button").forEach(b => b.setAttribute("aria-checked", String(+b.dataset.v === cfg.n)));
    $$("#lvlPick button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.v === cfg.lvl)));
    const b = best[cfg.n + "-" + cfg.lvl];
    $("#bestNote").textContent = b ? `เวลาดีที่สุดของ ${cfg.n}×${cfg.n} ระดับ${LV[cfg.lvl]} คือ ${fmt(b)}` : `ตาราง ${cfg.n}×${cfg.n} ระดับ${LV[cfg.lvl]}`;
  }
  $("#sizePick").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cfg.n = +b.dataset.v; saveCfg(); syncPick(); SFX.pick(); });
  $("#lvlPick").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cfg.lvl = b.dataset.v; saveCfg(); syncPick(); SFX.pick(); });
  syncPick();

  /* ---------- เกม ---------- */
  const sSetup = $("#sSetup"), sPlay = $("#sPlay"), boardEl = $("#board"), padEl = $("#pad");
  let G = null, cells = [], tickT = 0;

  function newGame(same) {
    const p = same && G ? { puzzle: G.puzzle, solution: G.sol } : Sudoku.generate(cfg.n, cfg.lvl);
    const n = cfg.n, geo = Sudoku.geo(n);
    G = { n, geo, puzzle: p.puzzle.slice(), sol: p.solution.slice(), val: p.puzzle.slice(), notes: Array(n * n).fill(0),
      sel: -1, mistakes: 0, hints: 3, noteMode: false, hist: [], time: 0, paused: false, over: false, lvl: cfg.lvl };
    buildBoard(); buildPad();
    $("#lvlChip").textContent = `${n}×${n} · ${LV[cfg.lvl]}`;
    $("#buddyAni").innerHTML = animal(LV_ANI[cfg.lvl]);
    $("#sleepy").innerHTML = sleepyArt();
    renderLives(); setNoteMode(false); updateHint();
    $("#pauseCover").hidden = true; boardEl.classList.remove("win-glow"); boardEl.style.visibility = "";
    $(".side").classList.remove("revealed"); $("#afterBox").hidden = true;
    ["#winBox", "#loseBox", "#confirmBox"].forEach(s => { $(s).hidden = true; });
    say(pick(["แตะช่องว่าง\nแล้วเลือกตัวเลข", "เริ่มจากแถว\nที่มีเลขเยอะก่อนนะ", "ลองหาเลขที่ขาด\nในแต่ละกล่องดู"]));
    // เลือกช่องว่างช่องแรกไว้ให้เลย
    select(G.val.findIndex(v => !v));
    sSetup.hidden = true; sPlay.hidden = false; document.body.classList.add("playing");
    clearInterval(tickT);
    $("#clock").textContent = fmt(0);
    tickT = setInterval(() => { if (!G.paused && !G.over && !document.hidden) { G.time++; $("#clock").textContent = fmt(G.time); } }, 1000);
    // ช่องโผล่ทีละช่องตอนเริ่ม
    cells.forEach((c, i) => { if (G.val[i]) c.animate([{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: .7 }, { transform: "scale(1)" }], { duration: 420, delay: (geo.row[i] + geo.col[i]) * 28, easing: "ease-out", fill: "backwards" }); });
    SFX.start();
  }

  function buildBoard() {
    const { n, geo } = G, bc = geo.bc, br = geo.br, across = n / bc, down = n / br;
    boardEl.style.setProperty("--n", n);
    boardEl.style.gridTemplateColumns = `repeat(${across},1fr)`;
    boardEl.style.gridTemplateRows = `repeat(${down},1fr)`;
    let h = "";
    for (let b = 0; b < n; b++) {
      const r0 = ((b / across) | 0) * br, c0 = (b % across) * bc;
      const corner = [b === 0 ? "border-top-left-radius:16px" : "", b === across - 1 ? "border-top-right-radius:16px" : "", b === n - across ? "border-bottom-left-radius:16px" : "", b === n - 1 ? "border-bottom-right-radius:16px" : ""].filter(Boolean).join(";");
      h += `<div class="box" style="grid-template-columns:repeat(${bc},1fr);grid-template-rows:repeat(${br},1fr);${corner}">`;
      for (let r = r0; r < r0 + br; r++) for (let c = c0; c < c0 + bc; c++) h += `<div class="cell" role="gridcell" data-i="${r * n + c}"></div>`;
      h += `</div>`;
    }
    boardEl.innerHTML = h;
    cells = [];
    $$("#board .cell").forEach(el => { cells[+el.dataset.i] = el; });
    cells.forEach((_, i) => drawCell(i));
  }
  function drawCell(i) {
    const el = cells[i], v = G.val[i], given = !!G.puzzle[i];
    el.classList.toggle("given", given);
    el.classList.toggle("user", !given && !!v);
    if (v) { el.innerHTML = `<span class="v">${v}</span>`; return; }
    const m = G.notes[i];
    if (!m) { el.innerHTML = ""; return; }
    const { n, geo } = G, cols = n === 4 ? 2 : 3, rows = Math.ceil(n / cols);
    let h = `<div class="notes" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">`;
    for (let d = 1; d <= n; d++) h += `<span data-d="${d}">${m & (1 << d) ? d : ""}</span>`;
    el.innerHTML = h + "</div>";
    void geo;
  }
  function paint() {
    const { geo, sel } = G, sv = sel >= 0 ? G.val[sel] : 0;
    cells.forEach((el, i) => {
      const rel = sel >= 0 && i !== sel && (geo.row[i] === geo.row[sel] || geo.col[i] === geo.col[sel] || geo.box[i] === geo.box[sel]);
      el.classList.toggle("sel", i === sel);
      el.classList.toggle("rel", rel);
      el.classList.toggle("same", !!sv && i !== sel && G.val[i] === sv);
      el.querySelectorAll(".notes span").forEach(s => s.classList.toggle("hl", !!sv && +s.dataset.d === sv && s.textContent !== ""));
    });
  }
  function select(i) {
    if (!G || i < 0) return;
    G.sel = i; paint();
  }
  boardEl.addEventListener("pointerdown", e => {
    const c = e.target.closest(".cell"); if (!c || !G || G.paused) return;
    e.preventDefault();
    select(+c.dataset.i); SFX.tap();
  });

  function buildPad() {
    const n = G.n;
    padEl.dataset.n = n; padEl.style.setProperty("--n", n);
    $(".side").style.setProperty("--n", n);
    padEl.innerHTML = Array.from({ length: n }, (_, k) => `<button type="button" class="key" data-d="${k + 1}" aria-label="เลข ${k + 1}">${k + 1}<small></small></button>`).join("");
    updatePad();
  }
  function updatePad() {
    const n = G.n;
    for (let d = 1; d <= n; d++) {
      const left = n - G.val.filter(v => v === d).length, k = padEl.querySelector(`[data-d="${d}"]`);
      k.querySelector("small").textContent = left;
      k.classList.toggle("done", !left);
    }
  }
  padEl.addEventListener("click", e => { const k = e.target.closest(".key"); if (k) input(+k.dataset.d); });

  /* ----- ใส่ตัวเลข ----- */
  function input(d) {
    if (!G || G.over || G.paused) return;
    const i = G.sel;
    if (i < 0) { say("แตะเลือกช่องก่อนนะ"); return; }
    if (G.val[i]) { say(G.puzzle[i] ? "ช่องนี้เป็นโจทย์\nเปลี่ยนไม่ได้" : "ช่องนี้ใส่ถูกแล้ว"); SFX.tap(); return; }
    if (G.noteMode) {
      G.hist.push({ i, val: 0, notes: G.notes[i], peers: [] });
      G.notes[i] ^= 1 << d; drawCell(i); paint(); SFX.note();
      return;
    }
    if (d === G.sol[i]) place(i, d, false);
    else mistake(i, d);
  }
  function place(i, d, hint) {
    const { geo } = G, peers = [];
    for (const p of geo.peers[i]) if (G.notes[p] & (1 << d)) { peers.push([p, G.notes[p]]); G.notes[p] &= ~(1 << d); drawCell(p); }
    if (!hint) G.hist.push({ i, val: 0, notes: G.notes[i], peers });
    G.val[i] = d; G.notes[i] = 0; drawCell(i);
    const el = cells[i];
    el.classList.remove("pop", "hinted"); void el.offsetWidth; el.classList.add(hint ? "hinted" : "pop");
    sparkle(el, hint ? 16 : 8, hint);
    paint(); updatePad();
    hint ? SFX.hint() : SFX.place();
    // ครบแถว คอลัมน์ หรือกล่อง
    const done = [];
    const groupOf = (k, kind) => [...Array(G.n * G.n).keys()].filter(j => geo[kind][j] === geo[kind][i]);
    ["row", "col", "box"].forEach(kind => { const g = groupOf(0, kind); if (g.every(j => G.val[j])) done.push([kind, g]); });
    if (G.val.every(Boolean)) { G.over = true; const g = G; setTimeout(() => { if (G === g) win(); }, 350); return; }
    if (done.length) {
      const all = new Set(done.flatMap(x => x[1]));
      all.forEach(j => {
        const c = cells[j], dist = Math.abs(geo.row[j] - geo.row[i]) + Math.abs(geo.col[j] - geo.col[i]);
        c.style.setProperty("--wd", dist * 45 + "ms");
        c.classList.remove("wave"); void c.offsetWidth; c.classList.add("wave");
        setTimeout(() => c.classList.remove("wave"), 1300);
      });
      setTimeout(SFX.group, 120);
      const name = { row: "แถว", col: "คอลัมน์", box: "กล่อง" };
      say(done.length === 3 ? "ครบทั้งแถว คอลัมน์\nและกล่องเลย! เก่งมาก" : `ครบ${done.map(x => name[x[0]]).join("และ")}แล้ว\nเยี่ยมมาก!`);
      buddy("happy");
    } else if (!hint && Math.random() < .22) {
      say(pick(["ถูกต้อง!", "เก่งจัง!", "แม่นมาก!", "ใช่เลย!", "ไปต่อเลย!"])); buddy("happy");
    }
  }
  function mistake(i, d) {
    G.mistakes++;
    const el = cells[i];
    el.innerHTML = `<span class="v">${d}</span>`;
    el.classList.remove("wrong", "bad"); void el.offsetWidth; el.classList.add("wrong", "bad");
    setTimeout(() => { el.classList.remove("wrong", "bad"); if (!G.val[i]) drawCell(i); }, 950);
    SFX.wrong();
    document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake");
    const fl = document.createElement("div"); fl.className = "flash-red"; document.body.appendChild(fl); setTimeout(() => fl.remove(), 650);
    // ตัว ✕ ลอยขึ้น และหัวใจแตกบินไปที่แถบโอกาส
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const x = document.createElement("div"); x.className = "float-x"; x.textContent = "✕"; x.style.left = cx - 12 + "px"; x.style.top = cy - 20 + "px";
    document.body.appendChild(x);
    x.animate([{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.5)", opacity: 1, offset: .25 }, { transform: "translateY(-60px) scale(1)", opacity: 0 }], { duration: 900, easing: "ease-out" }).onfinish = () => x.remove();
    const hearts = $$("#lives .heart"), h = hearts[3 - G.mistakes];
    if (h) {
      const hr = h.getBoundingClientRect(), b = document.createElement("div");
      b.className = "broken"; b.innerHTML = BROKEN; b.style.left = hr.left + hr.width / 2 - 20 + "px"; b.style.top = hr.top + hr.height / 2 - 20 + "px";
      document.body.appendChild(b);
      h.classList.add("lost", "break");
      b.querySelector(".hl").animate([{ transform: "none" }, { transform: "translate(-14px,26px) rotate(-40deg)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.4,0,.8,.6)" });
      b.querySelector(".hr").animate([{ transform: "none" }, { transform: "translate(14px,26px) rotate(40deg)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.4,0,.8,.6)" }).onfinish = () => b.remove();
      setTimeout(SFX.heart, 150);
    }
    buddy("oops");
    const left = 3 - G.mistakes;
    say(left > 0 ? `อุ๊ย! เลข ${d} ไม่ใช่\nเหลืออีก ${left} โอกาส` : "โอ๊ะ!\nหมดโอกาสแล้ว");
    if (G.mistakes >= 3) { G.over = true; const g = G; setTimeout(() => { if (G === g && !sPlay.hidden) lose(); }, 1100); }
  }
  function renderLives() {
    $("#lives").innerHTML = [0, 1, 2].map(k => `<span class="heart ${k >= 3 - G.mistakes ? "lost" : ""}">${HEART}</span>`).join("");
  }

  /* ----- เครื่องมือ ----- */
  function setNoteMode(v) {
    G.noteMode = v;
    $("#noteBtn").setAttribute("aria-pressed", String(v));
    $("#noteSw").textContent = v ? "เปิด" : "ปิด";
    padEl.classList.toggle("notes-on", v);
  }
  $("#noteBtn").addEventListener("click", () => { if (!G || G.over) return; setNoteMode(!G.noteMode); SFX.tap(); say(G.noteMode ? "เปิดจดโน้ตแล้ว\nจดเลขที่น่าจะใช่" : "ปิดจดโน้ตแล้ว\nใส่คำตอบได้เลย"); });
  $("#undoBtn").addEventListener("click", () => {
    if (!G || G.over || G.paused) return;
    const h = G.hist.pop();
    if (!h) { say("ยังไม่มีอะไร\nให้ย้อนกลับ"); return; }
    G.val[h.i] = h.val; G.notes[h.i] = h.notes;
    h.peers.forEach(([p, m]) => { G.notes[p] = m; drawCell(p); });
    drawCell(h.i); select(h.i); updatePad(); SFX.tap();
  });
  $("#eraseBtn").addEventListener("click", () => {
    if (!G || G.over || G.paused || G.sel < 0) return;
    const i = G.sel;
    if (G.val[i]) { say(G.puzzle[i] ? "ช่องนี้เป็นโจทย์\nลบไม่ได้" : "ช่องนี้ใส่ถูกแล้ว\nไม่ต้องลบ"); return; }
    if (!G.notes[i]) return;
    G.hist.push({ i, val: 0, notes: G.notes[i], peers: [] });
    G.notes[i] = 0; drawCell(i); paint(); SFX.tap();
  });
  function updateHint() { $("#hintLeft").textContent = G.hints; $("#hintBtn").disabled = !G.hints; }
  $("#hintBtn").addEventListener("click", () => {
    if (!G || G.over || G.paused || !G.hints) return;
    let i = G.sel;
    if (i < 0 || G.val[i]) { const empty = G.val.map((v, k) => v ? -1 : k).filter(k => k >= 0); i = pick(empty); }
    G.hints--; updateHint(); select(i);
    say(`ตัวช่วยบอกว่า\nช่องนี้คือเลข ${G.sol[i]}`); buddy("happy");
    place(i, G.sol[i], true);
  });

  /* ----- พักเกม ----- */
  function sleepyArt() {
    return `<svg viewBox="0 0 120 112"><g transform="translate(10 8)">${ANIMALS[LV_ANI[G.lvl]]().replace(/<g class="face-ok">[\s\S]*?<\/g>/, `<g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"><path d="M31 58 q5 4 10 0"/><path d="M59 58 q5 4 10 0"/></g>`)}</g>
      <text class="zz" x="92" y="30" font-size="18">z</text><text class="zz b" x="102" y="16" font-size="13">z</text></svg>`;
  }
  function setPause(v) {
    if (!G || G.over) return;
    G.paused = v; $("#pauseCover").hidden = !v; boardEl.style.visibility = v ? "hidden" : "";
  }
  $("#pauseBtn").addEventListener("click", () => { setPause(!G.paused); SFX.tap(); });
  $("#resumeBtn").addEventListener("click", () => { setPause(false); SFX.tap(); });

  /* ----- แป้นพิมพ์ ----- */
  document.addEventListener("keydown", e => {
    if (!G || sPlay.hidden || !$("#winBox").hidden || !$("#loseBox").hidden || !$("#confirmBox").hidden) return;
    const { n } = G, k = e.key;
    if (/^[1-9]$/.test(k) && +k <= n) { e.preventDefault(); input(+k); return; }
    const mv = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[k];
    if (mv) {
      e.preventDefault();
      let i = G.sel < 0 ? 0 : G.sel;
      if (k === "ArrowLeft" && i % n === 0) i += n - 1; else if (k === "ArrowRight" && i % n === n - 1) i -= n - 1;
      else i = (i + mv + n * n) % (n * n);
      select(i); return;
    }
    if (k === "Backspace" || k === "Delete") { e.preventDefault(); $("#eraseBtn").click(); return; }
    if (k === "n" || k === "N") { $("#noteBtn").click(); return; }
    if ((k === "z" || k === "Z") && (e.ctrlKey || e.metaKey || !e.altKey)) { e.preventDefault(); $("#undoBtn").click(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && !G.over && !sPlay.hidden) setPause(true); });

  /* ----- เพื่อนสัตว์ ----- */
  let sayT = 0;
  function say(t) {
    // ข้อความแบ่งบรรทัดเองตามวลี (\n) ไม่ปล่อยให้คำหล่นไปบรรทัดใหม่แบบขาด ๆ
    const b = $("#bubble"); b.innerHTML = String(t).split("\n").map(l => `<span>${l}</span>`).join("");
    b.classList.remove("say"); void b.offsetWidth; b.classList.add("say");
    clearTimeout(sayT);
  }
  function buddy(kind) {
    const a = $("#buddyAni");
    a.classList.remove("happy", "oops", "party"); void a.offsetWidth; a.classList.add(kind);
    if (kind !== "party") setTimeout(() => a.classList.remove(kind), 800);
  }

  /* ----- เอฟเฟกต์ ----- */
  function sparkle(el, k, gold) {
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const C = gold ? ["#ffd34d", "#ffe58a", "#fff3b0", "#ffb02e"] : ["#7fcf6c", "#a6d98d", "#ffd567", "#5dbb63"];
    for (let j = 0; j < k; j++) {
      const s = document.createElement("i"); s.className = "spark"; s.style.left = cx - 5 + "px"; s.style.top = cy - 5 + "px"; s.style.background = C[j % C.length];
      document.body.appendChild(s);
      const a = j / k * 6.283 + rnd(-.3, .3), d = rnd(r.width * .6, r.width * 1.2);
      s.animate([{ transform: "translate(0,0) scale(1) rotate(0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(.2) rotate(${rnd(90, 360) | 0}deg)`, opacity: 0 }],
        { duration: rnd(500, 800), easing: "cubic-bezier(.2,.8,.4,1)" }).onfinish = () => s.remove();
    }
  }
  // ใบไม้และดอกไม้โปรยลงมา
  function confetti(k = 90) {
    const C = ["#7fcf6c", "#ffd567", "#ff9fc8", "#8fd3ff", "#f5a04a", "#c9b6ff", "#5dbb63"];
    for (let j = 0; j < k; j++) {
      const el = document.createElement("div"); el.className = "conf";
      const z = rnd(12, 24), flower = j % 3 === 0;
      el.style.left = rnd(0, 100) + "vw"; el.style.width = el.style.height = z + "px";
      el.innerHTML = flower
        ? `<svg viewBox="0 0 20 20" width="100%" height="100%">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="10" cy="5" rx="3.6" ry="5" fill="${pick(C)}" transform="rotate(${a} 10 10)"/>`).join("")}<circle cx="10" cy="10" r="3" fill="#ffd34d"/></svg>`
        : `<div style="width:100%;height:100%;border-radius:0 80% 0 80%;background:${pick(C)}"></div>`;
      document.body.appendChild(el);
      el.animate([{ transform: `translate(0,0) rotate(0)` }, { transform: `translate(${rnd(-160, 160)}px,${innerHeight + 80}px) rotate(${rnd(-720, 720)}deg)` }],
        { duration: rnd(2200, 4200), delay: rnd(0, 900), easing: "cubic-bezier(.3,.1,.6,1)", fill: "backwards" }).onfinish = () => el.remove();
    }
  }
  // สัตว์กระโดดข้ามจอ
  function jumpers() {
    const kinds = ["rabbit", "fox", "frog", "bear", "hedgehog", "owl"];
    kinds.forEach((k, j) => {
      const el = document.createElement("div"); el.className = "jumper"; el.innerHTML = animal(k);
      const x0 = rnd(-5, 95);
      el.style.left = x0 + "vw";
      document.body.appendChild(el);
      const up = -(innerHeight * rnd(.45, .7)), dx = rnd(-20, 20);
      el.animate([{ transform: "translate(0,0) rotate(0)" }, { transform: `translate(${dx}vw,${up}px) rotate(${rnd(-25, 25)}deg)`, offset: .45 }, { transform: `translate(${dx * 2}vw,0) rotate(${rnd(-40, 40)}deg)` }],
        { duration: 1500, delay: 200 + j * 180, easing: "cubic-bezier(.3,.6,.5,1)", fill: "backwards" }).onfinish = () => el.remove();
    });
  }

  /* ----- ชนะ / แพ้ ----- */
  function win() {
    const g = G;
    G.over = true; G.sel = -1; paint();
    const { geo } = G;
    cells.forEach((c, i) => { c.style.setProperty("--wd", (geo.row[i] + geo.col[i]) * 55 + "ms"); c.style.setProperty("--hue", 80 + ((geo.row[i] * 23 + geo.col[i] * 37) % 120)); c.style.setProperty("--rt", rnd(-8, 8).toFixed(0) + "deg"); });
    boardEl.classList.add("win-glow");
    buddy("party"); say("ครบทุกช่องแล้ว!\nสุดยอดไปเลย");
    SFX.win(); confetti(110); jumpers();
    setTimeout(() => confetti(60), 900);
    const key = G.n + "-" + G.lvl, isBest = !best[key] || G.time < best[key];
    if (isBest) { best[key] = G.time; try { localStorage.setItem("kp-sdk-best", JSON.stringify(best)); } catch (e) { /* ข้าม */ } }
    setTimeout(() => {
      if (G !== g || sPlay.hidden) return; // เริ่มกระดานใหม่หรือออกไปแล้ว
      const stars = 3 - G.mistakes;
      $("#winTitle").textContent = stars === 3 ? "สมบูรณ์แบบ!" : stars === 2 ? "เก่งมาก!" : "ทำได้แล้ว!";
      $("#stars").innerHTML = [0, 1, 2].map(k => `<span class="star ${k < stars ? "on" : "off"}" style="--i:${k}">${STAR}</span>`).join("");
      $("#winTime").textContent = fmt(G.time); $("#winMiss").textContent = G.mistakes + " ครั้ง"; $("#winLvl").textContent = LV[G.lvl];
      $("#newBest").hidden = !isBest;
      $("#parade").innerHTML = ["rabbit", "fox", "owl", "bear", "frog"].map((k, j) => `<div class="pa" style="--i:${j}">${animal(k)}</div>`).join("");
      $("#winBox").hidden = false;
    }, 2300);
  }
  function lose() {
    SFX.lose();
    $("#sadAni").innerHTML = `<div class="sadface">${animal(LV_ANI[G.lvl])}</div>`;
    $("#loseBox").hidden = false;
  }
  $("#winNext").addEventListener("click", () => { $("#winBox").hidden = true; newGame(false); });
  $("#winSetup").addEventListener("click", () => { $("#winBox").hidden = true; toSetup(); });
  $("#loseRetry").addEventListener("click", () => { $("#loseBox").hidden = true; newGame(true); });
  $("#loseNew").addEventListener("click", () => { $("#loseBox").hidden = true; newGame(false); });
  $("#loseShow").addEventListener("click", () => {
    $("#loseBox").hidden = true;
    G.val.forEach((v, i) => { if (!v) { G.val[i] = G.sol[i]; G.notes[i] = 0; drawCell(i); cells[i].classList.add("reveal"); } });
    G.sel = -1; paint(); updatePad();
    say("นี่คือเฉลย\nเลขสีน้ำตาลคือคำตอบ");
    $("#buddyAni").classList.remove("oops");
    $(".side").classList.add("revealed"); $("#afterBox").hidden = false;
  });
  $("#afterNew").addEventListener("click", () => newGame(false));
  $("#afterSetup").addEventListener("click", toSetup);

  function toSetup() {
    clearInterval(tickT);
    sPlay.hidden = true; sSetup.hidden = false; document.body.classList.remove("playing");
    syncPick(); scrollTo({ top: 0 });
  }
  $("#backSetup").addEventListener("click", () => {
    if (G && !G.over && G.val.some((v, i) => v && !G.puzzle[i])) { $("#confirmBox").hidden = false; return; }
    toSetup();
  });
  $("#cfYes").addEventListener("click", () => { $("#confirmBox").hidden = true; toSetup(); });
  $("#cfNo").addEventListener("click", () => { $("#confirmBox").hidden = true; });
  $("#startBtn").addEventListener("click", () => { SFX.tap(); newGame(false); });
})();
