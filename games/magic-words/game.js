/* คาถาศัพท์คณิต โหมดเล่นเดี่ยว
   - ทายศัพท์คณิตศาสตร์ภาษาไทย ช่องละ 1 ตัวอักษร สระบน วรรณยุกต์ สระล่าง อยู่ในช่องบนหรือล่างพยัญชนะ
   - คำใบ้แบบตัวเลขในใจ ● ตัวถูกช่องถูก ○ มีตัวนี้แต่ผิดช่อง
   - ใบ้พยัญชนะบางตัวไว้ในช่องได้ ครูเพิ่มคำของตัวเองได้ (เก็บในเครื่อง) */
(() => {
  "use strict";
  const { $, $$, fmt, esc, store, LEVEL_NAME, split, glyph, shape, judge, pickGiven, gridHTML, kbHTML, paintKeys, Entry,
    SFX, owlSVG, owlMood, burstAt, starRain, starRow, parseCustom, pool, loadCfg, KB_SET, normalize } = window.MW;
  const pickMsg = a => a[(Math.random() * a.length) | 0];

  MW.bindSound();
  MW.sky();
  ["#heroOwl", "#buddyOwl", "#pauseOwl", "#rOwl", "#fOwl"].forEach(s => { $(s).innerHTML = owlSVG(); });

  /* ---------- ตั้งค่า ---------- */
  const cfg = loadCfg();
  const SEGS = { segSet: "set", segQ: "q", segTime: "time", segTries: "tries", segHint: "hint", segMean: "mean", segGive: "give" };
  let customText = store.get("kp-mw-custom", "");
  let custom = parseCustom(customText).words;

  function renderSetup() {
    Object.entries(SEGS).forEach(([id, key]) => {
      $$(`#${id} button`).forEach(b => {
        const on = String(cfg[key]) === b.dataset.v;
        b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on); b.classList.toggle("on", on);
      });
    });
    $("#customCount").textContent = custom.length;
    const n = pool(cfg.set).length, note = $("#optNote");
    if (cfg.set === "custom" && !n) { note.textContent = "ยังไม่มีคำของครู กดเพิ่มคำก่อนเริ่มเล่น"; note.className = "opt-note warn"; }
    else if (n < cfg.q) { note.textContent = `ชุดนี้มี ${n} คำ จะเล่น ${n} ข้อ`; note.className = "opt-note"; }
    else { note.textContent = ""; note.className = "opt-note"; }
    $("#btnStart").disabled = !n;
    $("#toParty").classList.toggle("off", !n);
  }
  Object.entries(SEGS).forEach(([id, key]) => {
    $("#" + id).addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const v = b.dataset.v;
      cfg[key] = /^\d+$/.test(v) ? +v : v;
      store.set("kp-mw-cfg", cfg); SFX.tap(); renderSetup();
    });
  });
  // ตัวอย่างการแยกช่อง
  (() => {
    const ch = split("สี่เหลี่ยม"), sh = shape(ch);
    $("#splitDemo").innerHTML = gridHTML(sh, ch.map(c => ({ ch: c, st: "done" })));
  })();
  renderSetup();

  /* ---------- คำของครู ---------- */
  function wStatus() {
    const { words, errs } = parseCustom($("#wText").value);
    $("#wStatus").innerHTML = `<b>ใช้ได้ ${words.length} คำ</b>` + (errs.length ? `<span class="w-err">${errs.slice(0, 4).map(esc).join("<br>")}${errs.length > 4 ? `<br>และอีก ${errs.length - 4} บรรทัด` : ""}</span>` : "");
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
  $("#toParty").addEventListener("click", e => { if (!pool(cfg.set).length) { e.preventDefault(); return; } store.set("kp-mw-cfg", cfg); });

  function openModal(s) { const m = $(s); m.hidden = false; requestAnimationFrame(() => m.classList.add("show")); }
  function closeModal(s) { const m = $(s); m.classList.remove("show"); m.hidden = true; }

  /* ---------- เกม ---------- */
  let G = null, token = 0;

  function startGame() {
    const p = MW.shuffle(pool(cfg.set));
    if (!p.length) return;
    G = { cfg: Object.assign({}, cfg), words: p.slice(0, Math.min(cfg.q, p.length)), idx: -1, results: [], stars: 0 };
    $("#sSetup").hidden = true; $("#sPlay").hidden = false;
    document.body.classList.add("in-play");
    $("#qTotal").textContent = G.words.length;
    $("#starTotal").textContent = 0;
    $("#kb").innerHTML = kbHTML();
    SFX.start();
    nextWord();
  }

  function nextWord() {
    token++;
    G.idx++;
    if (G.idx >= G.words.length) return finish();
    const W = G.words[G.idx], chars = split(W.w), sh = shape(chars);
    const lock = {};
    pickGiven(chars, G.cfg.give).forEach(i => { lock[i] = chars[i]; });
    Object.assign(G, {
      chars, sh, entry: Entry(sh, lock), guesses: [], found: {}, revealed: 0, meanShown: G.cfg.mean === "show",
      meanUsed: false, keyState: {}, over: false, busy: false, paused: false, remain: G.cfg.time, elapsed: 0
    });
    $("#qNo").textContent = G.idx + 1;
    $("#clueLevel").textContent = LEVEL_NAME[W.lv];
    $("#clueLen").textContent = `${chars.length} ตัวอักษร`;
    renderClue(); renderBoard(); paintKeys($("#kb"), G.keyState); sizeBoard(); renderNow();
    say(G.idx === 0 ? "อ่านความหมายให้ดี\nแล้วร่ายคาถาแรกเลย" : pickMsg(["คาถาใหม่มาแล้ว\nลองดูนะ", "ข้อต่อไป\nสู้ ๆ นะนักเวทน้อย", "อีกคาถาหนึ่ง\nตั้งใจอ่านความหมายนะ"]));
    owlMood($("#buddyOwl"), "");
    startClock();
  }

  const maxReveal = () => G.chars.length <= 4 ? 1 : 2;
  function renderClue() {
    const W = G.words[G.idx], txt = $("#clueTxt");
    if (G.meanShown) { txt.textContent = W.m || "ครูไม่ได้ใส่ความหมายไว้ ลองเดาจากช่องและตัวที่ใบ้นะ"; txt.classList.remove("hidden-mean"); }
    else { txt.textContent = "ความหมายถูกผนึกไว้ กดดูความหมายได้ (เสียดาว 1 ดวง)"; txt.classList.add("hidden-mean"); }
    $("#btnMean").hidden = G.meanShown;
    const left = maxReveal() - G.revealed, freeLeft = G.entry.cur.some((c, i) => !(i in G.entry.lock));
    $("#letterLeft").textContent = left;
    $("#btnLetter").disabled = left <= 0 || G.over || !freeLeft;
  }

  /* ----- กระดาน ----- */
  const pos = () => G.cfg.hint === "position";
  function doneRow(g, k, fresh) {
    const r = judge(g, G.chars), p = pos();
    const cells = g.map((ch, i) => ({ ch, st: p ? ["none", "near", "exact"][r.mark[i]] : "done" }));
    let side = `<span class="word">${esc(g.join(""))}</span>`;
    if (!p) {
      const dots = '<i class="dot full sm"></i>'.repeat(r.exact) + '<i class="dot hollow sm"></i>'.repeat(r.near);
      side += `<span class="dots">${dots || '<span class="none-txt">ไม่มีตัวที่ถูก</span>'}</span>`;
    }
    return `<div class="row done${fresh ? " fresh" : ""}"><span class="idx">${k}</span>${gridHTML(G.sh, cells, { dots: p, delay: fresh })}<div class="side">${side}</div></div>`;
  }
  function renderBoard(freshIdx = -1) {
    const T = G.cfg.tries;
    let h = "";
    G.guesses.forEach((g, k) => { h += doneRow(g, k + 1, k === freshIdx); });
    if (!G.over && G.guesses.length < T) {
      h += `<div class="row now" id="nowRow"><span class="idx">${G.guesses.length + 1}</span>${gridHTML(G.sh, [])}<div class="side"><span class="word"></span></div></div>`;
      for (let k = G.guesses.length + 2; k <= T; k++) h += `<div class="row later"><span class="idx">${k}</span>${gridHTML(G.sh, [])}<div class="side"></div></div>`;
    }
    const b = $("#board");
    b.classList.toggle("pos", pos());
    b.innerHTML = h;
    if ($("#nowRow")) renderNow();
    scrollNow();
  }
  function scrollNow() {
    const now = $("#nowRow"); if (!now) return;
    const wrap = $("#boardWrap");
    wrap.scrollTo({ top: Math.max(0, now.offsetTop - wrap.clientHeight / 2 + now.offsetHeight / 2), behavior: "smooth" });
  }
  // วาดเฉพาะแถวที่กำลังพิมพ์
  function renderNow(popIdx = -1) {
    const now = $("#nowRow"); if (!now) return;
    const e = G.entry;
    now.querySelectorAll(".tile").forEach(t => {
      const i = +t.dataset.i, c = e.cur[i], locked = i in e.lock;
      const ghost = !c && G.found[i];
      t.className = t.className.replace(/\b(cur|filled|caret|pop|lock|ghost|exact|rev)\b/g, "").trim() + " cur"
        + (locked ? " lock" + (G.revealedAt && G.revealedAt[i] ? " rev" : "") : c ? " filled" : "")
        + (i === e.pos && !G.over ? " caret" : "") + (i === popIdx ? " pop" : "") + (ghost ? " ghost" : "");
      t.innerHTML = c ? glyph(c) : ghost ? `<span class="ph">${glyph(G.found[i])}</span>` : "";
    });
    now.querySelector(".word").textContent = e.cur.filter(Boolean).join("");
    const k = e.needKind();
    $("#kb").dataset.need = k || "";
  }

  function sizeBoard() {
    if (!G || !G.sh) return;
    const wrap = $("#boardWrap"), b = $("#board");
    const T = G.cfg.tries, p = pos(), n = G.sh.ncols, marks = G.sh.tiers.length - 1;
    const W = wrap.clientWidth - 8, H = wrap.clientHeight - 8;
    const gap = 5, sideK = p ? 2.2 : 2.9, rowGap = 9;
    const byW = (W - 22 - 12 - gap * (n - 1)) / (n + sideK);
    const unit = 1 + marks * .6;
    const byH = (H / T - rowGap - marks * 3) / unit;
    let cs = Math.min(byW, byH, 62);
    if (cs < 30) cs = Math.min(byW, 44);
    cs = Math.max(24, Math.floor(cs));
    b.style.setProperty("--cs", cs + "px");
    b.style.setProperty("--ms", Math.round(cs * .6) + "px");
    b.style.setProperty("--side", Math.round(cs * sideK) + "px");
  }
  addEventListener("resize", () => { sizeBoard(); });

  /* ----- พิมพ์ ----- */
  $("#kb").addEventListener("click", e => {
    const k = e.target.closest(".key"); if (!k) return;
    if (k.dataset.ch) typeCh(k.dataset.ch);
    else if (k.dataset.act === "del") backspace();
    else if (k.dataset.act === "go") submit();
  });
  $("#board").addEventListener("pointerdown", e => {
    const t = e.target.closest("#nowRow .tile"); if (!t || !canType()) return;
    G.entry.focus(+t.dataset.i); renderNow(); SFX.tap();
  });
  const canType = () => G && G.sh && !G.over && !G.busy && !G.paused && !$("#sPlay").hidden && $$(".modal:not([hidden])").length === 0;
  function typeCh(ch) {
    if (!canType()) return;
    const r = G.entry.type(ch);
    if (r.err) { shakeNow(); SFX.bad(); if (r.err !== "full") MW.toast(r.err, $("#boardWrap")); return; }
    SFX.tap(); renderNow(r.at);
  }
  function backspace() { if (!canType()) return; if (G.entry.back()) { SFX.del(); renderNow(); } }
  function shakeNow() { const n = $("#nowRow"); if (!n) return; n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake"); }

  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$("#mWords").hidden) return;
    if (e.key === "Escape" && !$("#sPlay").hidden && !$("#pauseCover").hidden) { resume(); return; }
    if (!canType()) return;
    if (e.key === "Backspace") { e.preventDefault(); backspace(); }
    else if (e.key === "Enter") { e.preventDefault(); submit(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault(); const d = e.key === "ArrowLeft" ? -1 : 1; let i = G.entry.pos + d;
      while (i >= 0 && i < G.chars.length && i in G.entry.lock) i += d;
      G.entry.focus(i); renderNow();
    } else if (e.key.length === 1) {
      const ch = normalize(e.key);
      if (KB_SET.has(ch)) { e.preventDefault(); typeCh(ch); flashKey(ch); }
    }
  });
  function flashKey(ch) { const k = $(`#kb .key[data-ch="${ch}"]`); if (!k) return; k.classList.remove("hit"); void k.offsetWidth; k.classList.add("hit"); }

  function submit() {
    if (!canType()) return;
    if (!G.entry.full()) { shakeNow(); SFX.bad(); MW.toast("ใส่ให้ครบทุกช่องก่อนนะ", $("#boardWrap")); return; }
    const L = G.chars.length, g = G.entry.cur.slice(), r = judge(g, G.chars);
    G.guesses.push(g);
    const solved = r.exact === L, lost = !solved && G.guesses.length >= G.cfg.tries;
    if (solved || lost) G.over = true;
    G.busy = true;
    if (pos()) g.forEach((c, i) => {
      const m = r.mark[i], old = G.keyState[c];
      if (old === undefined || m > old) G.keyState[c] = m;
      if (m === 2 && !(i in G.entry.lock)) G.found[i] = c;
    });
    G.entry.reset();
    renderBoard(G.guesses.length - 1);
    const my = token;
    g.forEach((c, i) => setTimeout(() => { if (my === token) SFX.flip(pos() ? r.mark[i] : 1, i); }, i * 70 + 120));
    setTimeout(() => {
      if (my !== token) return;
      G.busy = false;
      paintKeys($("#kb"), G.keyState); renderClue(); renderNow();
      if (solved) return winWord();
      if (lost) return loseWord("tries");
      const left = G.cfg.tries - G.guesses.length;
      owlMood($("#buddyOwl"), r.exact + r.near ? "" : "oops");
      if (left === 1) say("เหลือโอกาสสุดท้ายแล้ว\nคิดให้ดีนะ");
      else if (!r.exact && !r.near) say("ยังไม่มีตัวไหนอยู่ในคำเลย\nลองตัวอักษรอื่นนะ");
      else if (r.exact >= L - 1) say("เกือบแล้ว\nขาดอีกนิดเดียว");
      else say(`ถูกช่อง ${r.exact} ตัว\nผิดช่อง ${r.near} ตัว`);
    }, G.sh.ncols * 80 + 460);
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
    if (row) { row.classList.add("win"); row.querySelectorAll(".tile:not(.mk-t)").forEach((t, i) => setTimeout(() => burstAt(t, 8, 50), i * 70)); }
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

  function showResult(ok, s, why) {
    const W = G.words[G.idx];
    owlMood($("#rOwl"), ok ? "happy" : "oops");
    $("#mResult .m-card").classList.toggle("fail", !ok);
    $("#rTitle").textContent = ok ? "ร่ายคาถาสำเร็จ" : why === "time" ? "หมดเวลา" : "คาถายังไม่สำเร็จ";
    $("#rStars").innerHTML = ok ? starRow(s) : "";
    $("#rStars").hidden = !ok;
    $("#rWord").textContent = W.w;
    $("#rSplit").innerHTML = gridHTML(G.sh, G.chars.map(c => ({ ch: c, st: "exact" })));
    $("#rMean").textContent = W.m || "";
    $("#rMean").hidden = !W.m;
    const extra = [];
    if (G.revealed) extra.push(`เสกตัวอักษร ${G.revealed} ครั้ง`);
    if (G.meanUsed) extra.push("เปิดความหมาย");
    $("#rInfo").textContent = ok ? `ทาย ${G.guesses.length} ครั้ง ใช้เวลา ${fmt(G.elapsed)}${extra.length ? " · " + extra.join(" · ") : ""}` : "คำตอบคือคำนี้ จำไว้ใช้ครั้งหน้านะ";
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
    if (ok) { SFX.final(); starRain(ok === n ? 90 : 50); } else SFX.fail();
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

  /* ----- ตัวช่วย ----- */
  $("#btnMean").addEventListener("click", () => {
    if (!G || G.meanShown || G.over || G.paused) return;
    G.meanShown = true; G.meanUsed = true;
    renderClue(); SFX.magic(); burstAt($("#clueTxt"), 16, 90);
    say("ผนึกคลายแล้ว\nอ่านความหมายได้เลย");
  });
  $("#btnLetter").addEventListener("click", () => {
    if (!G || G.over || G.busy || G.paused || G.revealed >= maxReveal()) return;
    const free = G.chars.map((c, i) => i in G.entry.lock ? -1 : i).filter(i => i >= 0);
    if (!free.length) return;
    // เลือกช่องที่ยังไม่รู้ก่อน
    const unknown = free.filter(i => !G.found[i]), pickFrom = unknown.length ? unknown : free;
    const i = pickFrom[(Math.random() * pickFrom.length) | 0];
    G.revealed++;
    G.revealedAt = G.revealedAt || {}; G.revealedAt[i] = 1;
    G.entry.setLock(i, G.chars[i]);
    renderNow(i); renderClue(); SFX.magic();
    const t = $(`#nowRow .tile[data-i="${i}"]`); if (t) burstAt(t, 14, 60);
    say(`เสกตัว ${G.chars[i]}\nให้แล้ว`);
  });

  /* ----- เวลา ----- */
  let clockT = 0;
  function startClock() {
    stopClock(); paintClock();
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

  /* ----- พักเกม ----- */
  function pause() {
    if (!G || G.over || G.paused || !$("#mConfirm").hidden) return;
    G.paused = true; $("#pauseCover").hidden = false; owlMood($("#pauseOwl"), "");
  }
  function resume() { if (!G) return; G.paused = false; $("#pauseCover").hidden = true; SFX.tap(); }
  $("#btnPause").addEventListener("click", () => { SFX.tap(); pause(); });
  $("#btnResume").addEventListener("click", resume);
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && G.cfg.time && !$("#sPlay").hidden) pause(); });
  $("#btnHome").addEventListener("click", () => { if (!G) return toSetup(); G.paused = true; openModal("#mConfirm"); });
  $("#btnStay").addEventListener("click", () => { closeModal("#mConfirm"); if (G) G.paused = !$("#pauseCover").hidden; });
  $("#btnLeave").addEventListener("click", () => { closeModal("#mConfirm"); toSetup(); });
  $("#btnStart").addEventListener("click", startGame);

  /* ----- ข้อความของนกฮูก ----- */
  function say(msg) {
    const b = $("#bubble");
    b.innerHTML = String(msg).split("\n").map(s => `<span>${esc(s)}</span>`).join("");
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    // จอเล็กซ่อนนกฮูกไว้ จึงแสดงเป็นข้อความลอยแทน
    if (!b.offsetParent && !$("#sPlay").hidden) MW.toast(String(msg).replace(/\n/g, " "), $("#boardWrap"));
  }
})();
