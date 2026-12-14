/* คาถาศัพท์คณิต โหมดปาร์ตี้
   - จอครู (ไม่มี ?room=) เปิดห้องผ่าน Supabase Realtime แสดง QR เลือกคำ ส่งโจทย์ทีละข้อ ตรวจคำตอบ ให้คะแนน เฉลย แท่นรางวัล
   - จอนักเรียน (?room=รหัส) ใส่ชื่อ แล้วทายคำบนมือถือ
   คำตอบอยู่ที่จอครูเท่านั้น มือถือได้รับแค่โครงช่อง ตัวที่ใบ้ และความหมาย */
(() => {
  "use strict";
  const { $, $$, esc, fmt, store, LEVEL_NAME, split, glyph, shape, shapeOf, judge, pickGiven, gridHTML, kbHTML, paintKeys,
    Entry, SFX, owlSVG, owlMood, burstAt, starRain, pool, loadCfg, KB_SET, normalize, kind } = window.MW;
  const fmtMs = ms => fmt(Math.max(0, Math.floor(ms / 1000)));

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get("room") || "").replace(/\D/g, "").slice(0, 6);
  const IS_HOST = !ROOM;
  const PREFIX = "kpmw-";

  MW.bindSound();
  MW.sky();
  ["#joinOwl", "#waitOwl", "#overOwl"].forEach(s => { const e = $(s); if (e) e.innerHTML = owlSVG(); });

  /* ---------- ช่องส่งข้อความสด (Supabase Realtime Broadcast) เหมือนเกมตัวเลขในใจ ----------
     ห้อง R มีช่อง R-up (นักเรียนถึงครู) R-all (ครูถึงทุกคน) R-u-<cid> (ครูถึงนักเรียนคนเดียว) */
  const RT = (() => {
    const REF = "ndjiosuhuwptwllqanvk", KEY = "sb_publishable_qwa0LljE-VbBEd_-xGL4gA_AOZ7UNvP";
    const WS_URL = `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`;
    const API = `https://${REF}.supabase.co/realtime/v1/api/broadcast`;
    const subs = new Map(), joinRefs = new Map(), joined = new Set();
    let ws = null, ref = 0, hbT = 0, backoff = 800, ready = false, onState = () => {}, queue = [], flushT = 0, retryT = 0;
    const push = (topic, event, payload) => {
      const r = String(++ref);
      try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: r })); } catch (e) { /* ข้าม */ }
      return r;
    };
    const setReady = v => { if (v !== ready) { ready = v; onState(v); } };
    const checkReady = () => setReady(!!subs.size && [...subs.keys()].every(t => joined.has(t)));
    function join(t) { joinRefs.set(push("realtime:" + t, "phx_join", { config: { broadcast: { self: false, ack: false }, presence: { key: "" }, private: false } }), t); }
    function connect() {
      clearTimeout(retryT);
      if (ws && ws.readyState <= 1) return;
      try { ws = new WebSocket(WS_URL); } catch (e) { retry(); return; }
      ws.onopen = () => { backoff = 800; joined.clear(); subs.forEach((h, t) => join(t)); clearInterval(hbT); hbT = setInterval(() => push("phoenix", "heartbeat", {}), 20000); };
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        const t = String(m.topic || "").replace(/^realtime:/, "");
        if (m.event === "phx_reply" && joinRefs.has(m.ref)) {
          joinRefs.delete(m.ref);
          if (m.payload && m.payload.status === "ok") { joined.add(t); checkReady(); } else setTimeout(() => subs.has(t) && join(t), 1500);
        } else if (m.event === "broadcast") {
          const h = subs.get(t), pl = m.payload && m.payload.payload;
          if (h && pl) try { h(pl); } catch (x) { /* ข้ามข้อความที่ผิดรูปแบบ */ }
        } else if ((m.event === "phx_error" || m.event === "phx_close") && subs.has(t)) {
          joined.delete(t); checkReady(); setTimeout(() => subs.has(t) && join(t), 1000);
        }
      };
      ws.onclose = () => { clearInterval(hbT); joined.clear(); setReady(false); retry(); };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* ข้าม */ } };
    }
    function retry() { clearTimeout(retryT); retryT = setTimeout(connect, backoff); backoff = Math.min(backoff * 1.6, 8000); }
    addEventListener("visibilitychange", () => { if (!document.hidden && subs.size && (!ws || ws.readyState > 1)) { backoff = 800; connect(); } });
    addEventListener("online", () => { if (subs.size) { backoff = 800; connect(); } });
    async function flush(tries = 0) {
      flushT = 0;
      const batch = queue.splice(0, 100);
      if (!batch.length) return;
      try {
        const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY },
          body: JSON.stringify({ messages: batch.map(([topic, payload]) => ({ topic, event: "m", payload, private: false })) }) });
        if (!r.ok && r.status !== 400) throw new Error(r.status);
      } catch (e) {
        if (tries < 4) { await new Promise(ok => setTimeout(ok, 600 * (tries + 1))); queue.unshift(...batch); return flush(tries + 1); }
      }
      if (queue.length) flush();
    }
    return {
      listen(topic, h) { subs.set(topic, h); if (ws && ws.readyState === 1) join(topic); else connect(); },
      send(topic, payload) { queue.push([topic, payload]); if (!flushT) flushT = setTimeout(flush, 30); },
      onState(f) { onState = f; },
      get ready() { return ready; }
    };
  })();

  const show = id => { $$(".screen, .play.stu").forEach(s => { s.hidden = s.id !== id; }); scrollTo(0, 0); };
  const AV = ["#ffd45c", "#5fe0d4", "#b49bff", "#ff9fc6", "#8ff0c4", "#ffb38a", "#c9b6ff", "#9fdcff"];
  const avColor = name => { let h = 0; for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0; return AV[h % AV.length]; };
  const avHTML = name => `<span class="av" style="background:${avColor(name)}">${esc([...name][0] || "?")}</span>`;
  function setNet(ok, txt) { const n = $("#net"); n.hidden = false; n.classList.toggle("bad", !ok); $("#netTxt").textContent = txt; }
  const BONUS = [30, 20, 10];
  const scoreFor = (used, tries, order) => 50 + 10 * (tries - used) + (BONUS[order] || 0);

  if (IS_HOST) host(); else student();

  /* ============================================================
     จอครู
     ============================================================ */
  function host() {
    document.body.classList.add("is-host");
    const cfg = loadCfg();
    const players = new Map(); // cid -> {cid,name,seen,online,score,q:[{guesses,solvedAt,out,pts}]}
    let phase = "lobby", code = "", roundId = 0, words = [], qi = -1, qStart = 0, qGiven = {}, qShape = null, qChars = [], solvers = [], clockT = 0, endT = 0;
    show("hLobby");

    /* ----- การตั้งค่า (ใช้ค่าจากหน้าเกม) ----- */
    const SET_NAME = { ...LEVEL_NAME, mix: "คละทุกชั้น" };
    const poolNow = pool(cfg.set);
    const nQ = Math.min(cfg.q, poolNow.length);
    $("#cfgList").innerHTML = [
      ["ชุดคำ", SET_NAME[cfg.set] || cfg.set],
      ["จำนวนข้อ", `${nQ} ข้อ`],
      ["เวลาต่อข้อ", cfg.time ? fmt(cfg.time) : "ไม่จำกัด (ครูกดเฉลยเอง)"],
      ["ทายได้ข้อละ", `${cfg.tries} ครั้ง`],
      ["ใบ้พยัญชนะ", cfg.give ? `${cfg.give} ตัว` : "ไม่ใบ้"],
      ["คำใบ้ ● ○", cfg.hint === "position" ? "บอกทุกช่อง" : "รวมท้ายแถว"]
    ].map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join("");

    /* ----- เปิดห้อง ----- */
    let opened = false;
    function openRoom() {
      code = String(100000 + Math.floor(Math.random() * 900000));
      $("#roomCode").textContent = code;
      if (!("WebSocket" in window) || !window.fetch) { $("#hostErr").textContent = "เบราว์เซอร์นี้ใช้โหมดปาร์ตี้ไม่ได้ ลองใช้ Chrome หรือ Safari รุ่นใหม่"; return; }
      setNet(false, "กำลังเปิดห้อง");
      const slow = setTimeout(() => { if (!opened) $("#hostErr").textContent = "เชื่อมต่อช้ากว่าปกติ ตรวจสอบอินเทอร์เน็ตของเครื่องนี้"; }, 10000);
      RT.onState(ok => {
        if (ok) { clearTimeout(slow); $("#hostErr").textContent = ""; setNet(true, "ห้องเปิดแล้ว"); if (!opened) { opened = true; renderJoin(); } }
        else setNet(false, "กำลังเชื่อมใหม่");
      });
      RT.listen(PREFIX + code + "-up", m => handle(m));
    }
    function joinURL() { const u = new URL(location.href); u.search = ""; u.hash = ""; u.searchParams.set("room", code); return u.toString(); }
    function renderJoin() {
      const url = joinURL();
      $("#joinLink").textContent = url.replace(/^https?:\/\//, "");
      try { const q = qrcode(0, "M"); q.addData(url); q.make(); $("#qr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
      catch (e) { $("#qr").innerHTML = `<span class="qr-wait">สร้าง QR ไม่ได้ ใช้ลิงก์ด้านล่างแทน</span>`; }
    }
    $("#copyLink").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(joinURL()); $("#copyLink").textContent = "คัดลอกแล้ว"; } catch (e) { $("#copyLink").textContent = "คัดลอกไม่ได้"; }
      setTimeout(() => { $("#copyLink").textContent = "คัดลอกลิงก์"; }, 1600);
    });

    /* ----- รับส่งข้อความ ----- */
    const toCid = (cid, m) => RT.send(PREFIX + code + "-u-" + cid, m);
    const send = (p, m) => toCid(p.cid, m);
    const broadcast = m => RT.send(PREFIX + code + "-all", m);
    let countT = 0;
    const sendCount = () => { if (!countT) countT = setTimeout(() => { countT = 0; broadcast({ t: "count", count: players.size }); }, 700); };
    setInterval(() => {
      let ch = false;
      players.forEach(p => { const on = Date.now() - p.seen < 25000; if (on !== p.online) { p.online = on; ch = true; } });
      if (ch) { renderPlayers(); if (phase === "q") renderProg(); }
    }, 4000);

    const pq = p => p.q[qi] || (p.q[qi] = { guesses: [], solvedAt: 0, out: false, pts: 0 });
    const rankOf = p => ranked().indexOf(p) + 1;
    const ranked = () => [...players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "th"));
    function qMsg(p) {
      const W = words[qi], s = pq(p);
      return { t: "q", round: roundId, qi, total: words.length, lv: W.lv, mean: W.m, shape: qShape, given: qGiven, tries: cfg.tries, hint: cfg.hint,
        time: cfg.time, left: cfg.time ? Math.max(0, cfg.time * 1000 - (Date.now() - qStart)) : 0, elapsed: Date.now() - qStart,
        st: { guesses: s.guesses.map(g => ({ g, ...judge(g, qChars) })), solved: !!s.solvedAt, out: s.out, pts: s.pts, score: p.score } };
    }
    const revMsg = p => { const s = pq(p); return { t: "rev", round: roundId, qi, total: words.length, word: words[qi].w, mean: words[qi].m, pts: s.pts, solved: !!s.solvedAt, score: p.score, rank: rankOf(p), n: players.size }; };
    let lastTop = [];
    const endMsg = p => ({ t: "end", round: roundId, podium: lastTop, rank: rankOf(p), score: p.score, n: players.size });

    function handle(m) {
      if (!m || typeof m !== "object") return;
      const cid = String(m.cid || "").replace(/[^\w-]/g, "").slice(0, 40);
      if (!cid) return;
      if (m.t === "hello") {
        const name = String(m.name || "").trim().replace(/\s+/g, " ").slice(0, 16);
        if (!name) return;
        let p = players.get(cid);
        if (!p) {
          if ([...players.values()].some(x => x.name.toLowerCase() === name.toLowerCase())) { toCid(cid, { t: "deny", why: "ชื่อนี้มีคนใช้แล้ว ลองเปลี่ยนชื่อนะ" }); return; }
          if (phase !== "lobby") { toCid(cid, { t: "deny", why: "เกมเริ่มไปแล้ว รอรอบถัดไปนะ" }); return; }
          p = { cid, name, seen: Date.now(), online: true, score: 0, q: [] };
          players.set(cid, p);
          SFX.join();
        }
        p.seen = Date.now(); p.online = true;
        send(p, { t: "welcome", name: p.name, phase, round: roundId, count: players.size,
          q: phase === "q" ? qMsg(p) : null, rev: phase === "rev" ? revMsg(p) : null, end: phase === "podium" ? endMsg(p) : null });
        renderPlayers(); if (phase === "q") renderProg();
        sendCount();
        return;
      }
      const p = players.get(cid);
      if (!p) { if (m.t === "ping") toCid(cid, { t: "kick", gone: 1 }); return; }
      const wasOff = !p.online;
      p.seen = Date.now(); p.online = true;
      if (wasOff) { renderPlayers(); if (phase === "q") renderProg(); }
      if (m.t === "guess") onGuess(p, m);
      else if (m.t === "ping") sync(p, m);
    }
    // ข้อความอาจหายระหว่างทาง: นักเรียนบอกสถานะมากับสัญญาณทุกครั้ง ถ้าไม่ตรงกับจอครูก็ส่งให้ใหม่
    function sync(p, m) {
      const ph = m.ph, round = +m.round || 0, mq = +m.qi;
      if (phase === "lobby" && (ph !== "wait" || round !== roundId)) send(p, { t: "reset", round: roundId, count: players.size });
      else if (phase === "q" && (ph !== "play" || round !== roundId || mq !== qi)) send(p, qMsg(p));
      else if (phase === "q" && (+m.n || 0) < pq(p).guesses.length) send(p, { t: "state", qi, st: qMsg(p).st });
      else if (phase === "rev" && (ph !== "rev" || round !== roundId || mq !== qi)) send(p, revMsg(p));
      else if (phase === "podium" && ph !== "end") send(p, endMsg(p));
    }

    /* ----- ห้องรอ ----- */
    function renderPlayers() {
      const list = [...players.values()];
      $("#pCount").textContent = list.length;
      $("#pHint").textContent = list.length ? "ชื่อจะขึ้นเมื่อมีคนเข้าห้อง" : "รอนักเรียนสแกนเข้าห้อง";
      const have = new Set($$("#pList li").map(li => li.dataset.cid));
      $("#pList").innerHTML = list.map(p => `<li data-cid="${esc(p.cid)}" class="${p.online ? "" : "off"}" style="${have.has(p.cid) ? "animation:none" : ""}">${avHTML(p.name)}<span>${esc(p.name)}</span><button class="kick" type="button" data-kick="${esc(p.cid)}" aria-label="เอา ${esc(p.name)} ออก">×</button></li>`).join("");
      const okP = list.length > 0, okW = nQ > 0;
      $("#startBtn").disabled = !(okP && okW);
      $("#startNote").textContent = !okW ? "ชุดคำนี้ยังไม่มีคำ กลับไปเลือกชุดคำก่อน" : !okP ? "รอผู้เล่นเข้าห้องอย่างน้อย 1 คน" : `พร้อมแล้ว ผู้เล่น ${list.length} คน`;
    }
    $("#pList").addEventListener("click", e => {
      const b = e.target.closest("[data-kick]"); if (!b) return;
      const p = players.get(b.dataset.kick); if (!p) return;
      send(p, { t: "kick" }); players.delete(p.cid); renderPlayers(); sendCount();
    });

    /* ----- เริ่มเกมและส่งโจทย์ ----- */
    $("#startBtn").addEventListener("click", () => {
      if ($("#startBtn").disabled) return;
      roundId++;
      words = MW.shuffle(pool(cfg.set)).slice(0, nQ);
      players.forEach(p => { p.score = 0; p.q = []; });
      SFX.start();
      startQ(0);
    });
    addEventListener("beforeunload", e => { if (phase !== "lobby" || players.size) { e.preventDefault(); e.returnValue = ""; } });

    function startQ(i) {
      phase = "q"; qi = i; qStart = Date.now(); solvers = [];
      qChars = split(words[qi].w);
      qShape = shapeOf(qChars);
      qGiven = {};
      pickGiven(qChars, cfg.give).forEach(k => { qGiven[k] = qChars[k]; });
      players.forEach(p => { p.q[qi] = { guesses: [], solvedAt: 0, out: false, pts: 0 }; });
      players.forEach(p => send(p, qMsg(p)));
      const W = words[qi];
      $("#hqNo").textContent = qi + 1; $("#hqTotal").textContent = words.length;
      $("#hqLevel").textContent = LEVEL_NAME[W.lv];
      $("#hqLen").textContent = `${qChars.length} ตัวอักษร`;
      $("#hqMean").textContent = W.m || "ครูไม่ได้ใส่ความหมายไว้";
      $("#hqShape").innerHTML = gridHTML(qShape, qChars.map((c, k) => k in qGiven ? { ch: c, cls: "lock" } : {}));
      $("#hqHelp").hidden = !Object.keys(qGiven).length;
      renderProg(); renderLb("#hqLb", 8);
      show("hQ");
      clearInterval(clockT); clearTimeout(endT);
      clockT = setInterval(tick, 250); tick();
    }
    function tick() {
      if (phase !== "q") return;
      const el = Date.now() - qStart, c = $("#hqClock");
      if (cfg.time) {
        const left = Math.max(0, cfg.time * 1000 - el), s = Math.ceil(left / 1000);
        $("#hqClockTxt").textContent = fmt(s);
        c.className = "clock big" + (s <= 10 ? " low" : "");
        c.style.setProperty("--p", (left / (cfg.time * 1000)).toFixed(3));
        if (left <= 0) endQ();
      } else { $("#hqClockTxt").textContent = fmtMs(el); c.className = "clock big unl"; }
    }

    function onGuess(p, m) {
      if (phase !== "q" || +m.qi !== qi) return;
      const s = pq(p), n = +m.n || 0, g = Array.isArray(m.g) ? m.g.map(c => String(c).slice(0, 2)) : [];
      // ส่งซ้ำ (คำตอบก่อนหน้าหายระหว่างทาง): ตอบผลเดิมกลับไป ไม่นับเพิ่ม
      if (n && n <= s.guesses.length) { if (s.guesses[n - 1].join("") === g.join("")) send(p, resMsg(p, n - 1)); return; }
      if (s.solvedAt || s.out) return;
      if (g.length !== qChars.length || g.some(c => !KB_SET.has(c))) { send(p, { t: "bad", why: "ใส่ให้ครบทุกช่องก่อนนะ" }); return; }
      if (Object.entries(qGiven).some(([k, c]) => g[k] !== c)) { send(p, { t: "bad", why: "ช่องที่ใบ้ไว้ห้ามเปลี่ยน" }); return; }
      s.guesses.push(g);
      const r = judge(g, qChars);
      if (r.exact === qChars.length) {
        s.solvedAt = Date.now(); s.pts = scoreFor(s.guesses.length, cfg.tries, solvers.length); p.score += s.pts; solvers.push(p.cid);
        SFX.place(Math.min(solvers.length, 3));
      } else if (s.guesses.length >= cfg.tries) s.out = true;
      send(p, resMsg(p, s.guesses.length - 1));
      renderProg(p.cid); renderLb("#hqLb", 8);
      const active = [...players.values()].filter(x => { const q = pq(x); return !q.solvedAt && !q.out; });
      if (!active.length) { clearTimeout(endT); endT = setTimeout(endQ, 1500); }
    }
    function resMsg(p, i) {
      const s = pq(p), g = s.guesses[i], r = judge(g, qChars), last = i === s.guesses.length - 1;
      return { t: "res", qi, g, mark: r.mark, exact: r.exact, near: r.near, n: i + 1, solved: last && !!s.solvedAt, out: last && s.out, pts: s.pts, score: p.score, order: s.solvedAt ? solvers.indexOf(p.cid) + 1 : 0 };
    }
    function renderProg(bump) {
      const list = [...players.values()].sort((a, b) => {
        const qa = pq(a), qb = pq(b);
        return (qb.solvedAt ? 1 : 0) - (qa.solvedAt ? 1 : 0) || (qa.solvedAt - qb.solvedAt) || qb.guesses.length - qa.guesses.length;
      });
      $("#hqProg").innerHTML = list.map(p => {
        const s = pq(p), last = s.guesses.length ? judge(s.guesses[s.guesses.length - 1], qChars) : null;
        const st = s.solvedAt ? `<span class="tag ok">ถูก +${s.pts}</span>` : s.out ? `<span class="tag out">หมดสิทธิ์</span>`
          : last ? `<span class="hint">${"<i class='dot full sm'></i>".repeat(last.exact)}${"<i class='dot hollow sm'></i>".repeat(last.near)}</span>` : "";
        return `<li class="${s.solvedAt ? "solved" : ""} ${s.out ? "out" : ""} ${p.online ? "" : "off"} ${p.cid === bump ? "bump" : ""}">${avHTML(p.name)}<span class="nm">${esc(p.name)}</span>${st}<span class="n">${s.guesses.length}/${cfg.tries}</span></li>`;
      }).join("");
      $("#hqSolved").textContent = solvers.length;
      $("#hqPlayers").textContent = players.size;
    }
    function renderLb(sel, n) {
      const list = ranked().slice(0, n);
      $(sel).innerHTML = list.length ? list.map((p, i) => `<li><span class="pl">${i + 1}</span>${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><b>${p.score}</b></li>`).join("")
        : `<li class="empty">ยังไม่มีผู้เล่น</li>`;
    }

    /* ----- เฉลยข้อ ----- */
    $("#endQBtn").addEventListener("click", () => endQ());
    function endQ() {
      if (phase !== "q") return;
      phase = "rev"; clearInterval(clockT); clearTimeout(endT);
      players.forEach(p => send(p, revMsg(p)));
      const W = words[qi];
      $("#revNo").textContent = `เฉลยข้อ ${qi + 1}`;
      $("#revWord").textContent = W.w;
      $("#revShape").innerHTML = gridHTML(qShape, qChars.map(c => ({ ch: c, st: "exact" })), { delay: true });
      $("#revMean").textContent = W.m || "";
      $("#revFast").innerHTML = solvers.length ? solvers.slice(0, 5).map((cid, i) => { const p = players.get(cid); if (!p) return ""; const s = pq(p);
        return `<li><span class="pl">${i + 1}</span>${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><small>${fmtMs(s.solvedAt - qStart)} · ${s.guesses.length} ครั้ง</small><b>+${s.pts}</b></li>`; }).join("")
        : `<li class="empty">ข้อนี้ยังไม่มีใครทายถูก</li>`;
      renderLb("#revLb", 5);
      $("#nextQBtn").textContent = qi + 1 < words.length ? "ข้อต่อไป" : "ประกาศผล";
      show("hRev");
      if (solvers.length) { SFX.solved(); setTimeout(() => burstAt($("#revShape"), 30, 160), 300); } else SFX.fail();
    }
    $("#nextQBtn").addEventListener("click", () => { if (phase !== "rev") return; SFX.tap(); if (qi + 1 < words.length) startQ(qi + 1); else endGame(); });

    /* ----- ประกาศผล ----- */
    function endGame() {
      phase = "podium";
      lastTop = ranked().slice(0, 3).filter(p => p.score > 0).map(p => ({ name: p.name, score: p.score }));
      players.forEach(p => send(p, endMsg(p)));
      podium(lastTop);
    }
    function podium(top) {
      show("hPodium");
      $("#podFoot").hidden = true;
      $("#podTitle").textContent = top.length ? "และผู้ชนะคือ" : "รอบนี้ยังไม่มีใครได้คะแนน";
      $$(".pod").forEach(el => {
        const i = +el.dataset.place - 1, w = top[i];
        el.classList.remove("rise", "show", "empty");
        el.querySelector(".nm").textContent = w ? w.name : "–";
        el.querySelector(".tm").textContent = w ? `${w.score} คะแนน` : "";
        if (!w) el.classList.add("empty");
      });
      let t = 300;
      for (let i = 0; i < 10; i++) setTimeout(() => SFX.drum(i % 5), t + i * 110);
      t += 1300;
      [3, 2, 1].forEach((place, k) => {
        const el = $(`.pod.p${place}`);
        setTimeout(() => el.classList.add("rise"), t + k * 1500);
        setTimeout(() => {
          el.classList.add("show");
          if (top[place - 1]) { SFX.place(place); if (place === 1) { SFX.final(); starRain(120); } else burstAt(el, 24, 120); }
        }, t + k * 1500 + 600);
      });
      setTimeout(() => { $("#podFoot").hidden = false; if (top.length) $("#podTitle").textContent = "ยินดีด้วย"; }, t + 3 * 1500 + 600);
    }
    $("#toResults").addEventListener("click", () => {
      $("#allList").innerHTML = ranked().map((p, i) => `<li><span class="r">${i + 1}</span>${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><small>ถูก ${p.q.filter(s => s && s.solvedAt).length} ข้อ</small><b>${p.score}</b></li>`).join("");
      const m = $("#allRes"); m.hidden = false; requestAnimationFrame(() => m.classList.add("show"));
    });
    $("#closeAll").addEventListener("click", () => { const m = $("#allRes"); m.classList.remove("show"); m.hidden = true; });
    $("#againBtn").addEventListener("click", () => {
      phase = "lobby"; roundId++; qi = -1;
      players.forEach(p => { p.score = 0; p.q = []; });
      for (const [cid, p] of players) if (!p.online) players.delete(cid);
      broadcast({ t: "reset", round: roundId, count: players.size });
      renderPlayers(); show("hLobby");
    });

    renderPlayers();
    openRoom();
  }

  /* ============================================================
     จอนักเรียน
     ============================================================ */
  function student() {
    document.body.classList.add("is-stu");
    $("#backLink").href = "../#games";
    $("#pTitle").textContent = "คาถาศัพท์คณิต";
    $("#sRoom").textContent = ROOM;
    let cid = "";
    try { cid = sessionStorage.getItem("kp-mw-cid") || ""; } catch (e) { /* ข้าม */ }
    if (!cid) { cid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem("kp-mw-cid", cid); } catch (e) { /* ข้าม */ } }
    const savedName = store.get("kp-party-name2", "") || (() => { try { return localStorage.getItem("kp-party-name") || ""; } catch (e) { return ""; } })();
    $("#nameIn").value = savedName;

    let myName = "", joined = false, ph = "join", round = 0, helloT = 0, hello = false, helloTries = 0, listening = false;
    let Q = null, pending = null, pendT = 0, clockT = 0;
    const up = m => RT.send(PREFIX + ROOM + "-up", { ...m, cid });
    show("sJoin");

    function listen() {
      if (listening) return;
      listening = true;
      RT.onState(ok => {
        if (ok) { if (joined) { setNet(true, "เชื่อมต่อแล้ว"); ping(); } if (hello) sayHello(); }
        else setNet(false, joined ? "กำลังเชื่อมใหม่" : "กำลังเชื่อมต่อ");
      });
      const h = m => onMsg(m);
      RT.listen(PREFIX + ROOM + "-u-" + cid, h);
      RT.listen(PREFIX + ROOM + "-all", h);
      setInterval(() => { if (joined && !document.hidden) ping(); }, 8000);
      addEventListener("visibilitychange", () => { if (joined && !document.hidden) setTimeout(ping, 600); });
    }
    const ping = () => RT.ready && up({ t: "ping", ph, round, qi: Q ? Q.qi : -1, n: Q ? Q.guesses.length : 0 });
    function sayHello() {
      clearTimeout(helloT);
      if (joined) { hello = false; return; }
      if (helloTries >= 6) { hello = false; fail(RT.ready ? "ไม่พบห้องนี้ ห้องอาจปิดไปแล้ว ตรวจสอบรหัสห้องกับครู" : "เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"); return; }
      helloTries++;
      if (RT.ready) up({ t: "hello", name: myName });
      helloT = setTimeout(sayHello, 3000);
    }
    function fail(msg) { $("#joinErr").textContent = msg; $("#joinBtn").disabled = false; $("#joinBtn").textContent = "เข้าร่วม"; setNet(false, "ไม่ได้เชื่อมต่อ"); }
    function join() {
      const n = $("#nameIn").value.trim().replace(/\s+/g, " ").slice(0, 16);
      if (!n) { $("#joinErr").textContent = "ใส่ชื่อก่อนนะ"; SFX.bad(); return; }
      myName = n; store.set("kp-party-name2", n);
      $("#joinErr").textContent = ""; $("#joinBtn").disabled = true; $("#joinBtn").textContent = "กำลังเชื่อมต่อ";
      SFX.tap(); listen(); helloTries = 0; hello = true; sayHello();
    }
    $("#joinBtn").addEventListener("click", join);
    $("#nameIn").addEventListener("keydown", e => { if (e.key === "Enter") join(); });
    let autoRoom = "";
    try { autoRoom = sessionStorage.getItem("kp-mw-room") || ""; } catch (e) { /* ข้าม */ }
    if (autoRoom === ROOM && savedName) setTimeout(join, 100);

    const toWait = count => { ph = "wait"; Q = null; stopAll(); $("#waitCount").textContent = `ในห้องมี ${count} คน`; show("sWait"); };
    function stopAll() { clearInterval(clockT); stopPending(); }
    function onMsg(m) {
      if (!m || typeof m !== "object") return;
      if (m.t === "deny") { if (!joined) { clearTimeout(helloT); hello = false; fail(m.why); } return; }
      if (m.t === "welcome") {
        if (joined) return;
        joined = true; clearTimeout(helloT); hello = false; myName = m.name; round = m.round || 0;
        setNet(true, "เชื่อมต่อแล้ว");
        $("#joinBtn").disabled = false; $("#joinBtn").textContent = "เข้าร่วม";
        try { sessionStorage.setItem("kp-mw-room", ROOM); } catch (e) { /* ข้าม */ }
        $("#waitHi").textContent = `สวัสดี ${myName}`;
        if (m.q) onQ(m.q); else if (m.rev) onRev(m.rev); else if (m.end) onEnd(m.end); else { toWait(m.count); SFX.join(); }
        return;
      }
      if (!joined) return;
      if (m.t === "count") { $("#waitCount").textContent = `ในห้องมี ${m.count} คน`; return; }
      if (m.t === "q") { onQ(m); return; }
      if (m.t === "state") { if (ph === "play" && Q && m.qi === Q.qi && m.st.guesses.length > Q.guesses.length) restore(m.st); return; }
      if (m.t === "res") { onRes(m); return; }
      if (m.t === "bad") { stopPending(); Q && (Q.busy = false); MW.toast(m.why, $("#boardWrap")); SFX.bad(); return; }
      if (m.t === "rev") { if (m.round === round || ph !== "rev") onRev(m); return; }
      if (m.t === "end") { if (ph !== "end") onEnd(m); return; }
      if (m.t === "reset") { round = m.round; toWait(m.count); return; }
      if (m.t === "kick") {
        try { sessionStorage.removeItem("kp-mw-room"); } catch (e) { /* ข้าม */ }
        joined = false; ph = "join"; stopAll(); show("sJoin");
        fail(m.gone ? "หลุดออกจากห้อง กดเข้าร่วมอีกครั้งได้เลย" : "ครูนำคุณออกจากห้อง");
      }
    }

    /* ----- ทายคำ ----- */
    $("#kb").innerHTML = kbHTML("ส่งคำตอบ");
    function onQ(m) {
      if (ph === "play" && Q && Q.qi === m.qi && round === m.round) { if (m.st.guesses.length > Q.guesses.length) restore(m.st); return; }
      round = m.round; ph = "play"; stopPending();
      const sh = m.shape;
      Q = { qi: m.qi, total: m.total, sh, given: m.given || {}, tries: m.tries, hint: m.hint, time: m.time, guesses: [], keyState: {}, found: {},
        entry: Entry(sh, { ...(m.given || {}) }), done: false, busy: false, deadline: m.time ? Date.now() + m.left : 0, start: Date.now() - (m.elapsed || 0) };
      $("#spNo").textContent = m.qi + 1; $("#spTotal").textContent = m.total;
      $("#spLevel").textContent = LEVEL_NAME[m.lv] || "";
      $("#spLen").textContent = `${sh.slots.length} ตัวอักษร`;
      $("#spMean").textContent = m.mean || "ครูไม่ได้ใส่ความหมายไว้";
      $("#spMax").textContent = m.tries;
      $("#spOver").hidden = true;
      show("sPlay");
      restore(m.st, true);
      clearInterval(clockT); clockT = setInterval(paintClock, 250); paintClock();
      if (!m.st.guesses.length) SFX.start();
    }
    function restore(st, fresh) {
      Q.guesses = st.guesses.map(x => ({ g: x.g, mark: x.mark, exact: x.exact, near: x.near }));
      Q.keyState = {}; Q.found = {};
      Q.guesses.forEach(learn);
      $("#spScore").textContent = st.score || 0;
      Q.done = st.solved || st.out;
      renderBoard(); sizeBoard(); paintKeys($("#kb"), Q.keyState);
      if (st.solved) over(true, st.pts);
      else if (st.out) over(false);
      else if (!fresh) $("#spOver").hidden = true;
    }
    function learn(x) {
      if (Q.hint !== "position") return;
      x.g.forEach((c, i) => {
        const m = x.mark[i], old = Q.keyState[c];
        if (old === undefined || m > old) Q.keyState[c] = m;
        if (m === 2 && !(i in Q.given)) Q.found[i] = c;
      });
    }
    function paintClock() {
      if (!Q) return;
      const c = $("#spClock");
      if (Q.time) {
        const left = Math.max(0, Q.deadline - Date.now()), s = Math.ceil(left / 1000);
        $("#spClockTxt").textContent = fmt(s);
        c.className = "clock" + (s <= 10 ? " low" : "");
        c.style.setProperty("--p", (left / (Q.time * 1000)).toFixed(3));
        if (left <= 0 && !Q.done) { Q.done = true; renderNow(); over(false, 0, true); }
      } else { $("#spClockTxt").textContent = fmtMs(Date.now() - Q.start); c.className = "clock unl"; }
    }

    const pos = () => Q.hint === "position";
    function doneRow(x, k, fresh) {
      const p = pos();
      const cells = x.g.map((ch, i) => ({ ch, st: p ? ["none", "near", "exact"][x.mark[i]] : "done" }));
      let side = `<span class="word">${esc(x.g.join(""))}</span>`;
      if (!p) side += `<span class="dots">${'<i class="dot full sm"></i>'.repeat(x.exact) + '<i class="dot hollow sm"></i>'.repeat(x.near) || '<span class="none-txt">ไม่มีตัวที่ถูก</span>'}</span>`;
      return `<div class="row done${fresh ? " fresh" : ""}"><span class="idx">${k}</span>${gridHTML(Q.sh, cells, { dots: p, delay: fresh })}<div class="side">${side}</div></div>`;
    }
    function renderBoard(freshIdx = -1) {
      let h = "";
      Q.guesses.forEach((x, k) => { h += doneRow(x, k + 1, k === freshIdx); });
      if (!Q.done && Q.guesses.length < Q.tries) {
        h += `<div class="row now" id="nowRow"><span class="idx">${Q.guesses.length + 1}</span>${gridHTML(Q.sh, [])}<div class="side"><span class="word"></span></div></div>`;
        for (let k = Q.guesses.length + 2; k <= Q.tries; k++) h += `<div class="row later"><span class="idx">${k}</span>${gridHTML(Q.sh, [])}<div class="side"></div></div>`;
      }
      const b = $("#board");
      b.classList.toggle("pos", pos());
      b.innerHTML = h;
      renderNow();
      const now = $("#nowRow"), wrap = $("#boardWrap");
      if (now) wrap.scrollTo({ top: Math.max(0, now.offsetTop - wrap.clientHeight / 2 + now.offsetHeight / 2), behavior: "smooth" });
      else wrap.scrollTo({ top: wrap.scrollHeight });
      $("#spUsed").textContent = Q.guesses.length;
    }
    function renderNow(popIdx = -1) {
      const now = $("#nowRow"); if (!now) { $("#kb").dataset.need = ""; return; }
      const e = Q.entry;
      now.querySelectorAll(".tile").forEach(t => {
        const i = +t.dataset.i, c = e.cur[i], locked = i in e.lock, ghost = !c && Q.found[i];
        t.className = t.className.replace(/\b(cur|filled|caret|pop|lock|ghost)\b/g, "").trim() + " cur"
          + (locked ? " lock" : c ? " filled" : "") + (i === e.pos && !Q.done ? " caret" : "") + (i === popIdx ? " pop" : "") + (ghost ? " ghost" : "");
        t.innerHTML = c ? glyph(c) : ghost ? `<span class="ph">${glyph(Q.found[i])}</span>` : "";
      });
      now.querySelector(".word").textContent = e.cur.filter(Boolean).join("");
      $("#kb").dataset.need = Q.done ? "" : e.needKind() || "";
    }
    function sizeBoard() {
      if (!Q) return;
      const wrap = $("#boardWrap"), b = $("#board");
      const n = Q.sh.ncols, marks = Q.sh.tiers.length - 1, p = pos();
      const W = wrap.clientWidth - 8, H = wrap.clientHeight - 8, sideK = p ? 2.2 : 2.9;
      const byW = (W - 34 - 5 * (n - 1)) / (n + sideK);
      const byH = (H / Q.tries - 9 - marks * 3) / (1 + marks * .6);
      let cs = Math.min(byW, byH, 60);
      if (cs < 30) cs = Math.min(byW, 44);
      cs = Math.max(24, Math.floor(cs));
      b.style.setProperty("--cs", cs + "px");
      b.style.setProperty("--ms", Math.round(cs * .6) + "px");
      b.style.setProperty("--side", Math.round(cs * sideK) + "px");
    }
    addEventListener("resize", sizeBoard);

    const canType = () => Q && ph === "play" && !Q.done && !Q.busy && !pending;
    $("#kb").addEventListener("click", e => {
      const k = e.target.closest(".key"); if (!k) return;
      if (k.dataset.ch) typeCh(k.dataset.ch); else if (k.dataset.act === "del") backspace(); else if (k.dataset.act === "go") submit();
    });
    $("#board").addEventListener("pointerdown", e => { const t = e.target.closest("#nowRow .tile"); if (!t || !canType()) return; Q.entry.focus(+t.dataset.i); renderNow(); });
    addEventListener("keydown", e => {
      if ($("#sPlay").hidden || e.target.closest("input") || !canType()) return;
      if (e.key === "Backspace") { e.preventDefault(); backspace(); }
      else if (e.key === "Enter") { e.preventDefault(); submit(); }
      else if (e.key.length === 1) { const ch = normalize(e.key); if (KB_SET.has(ch)) { e.preventDefault(); typeCh(ch); } }
    });
    function shakeNow() { const n = $("#nowRow"); if (!n) return; n.classList.remove("shake"); void n.offsetWidth; n.classList.add("shake"); }
    function typeCh(ch) {
      if (!canType()) return;
      const r = Q.entry.type(ch);
      if (r.err) { shakeNow(); SFX.bad(); if (r.err !== "full") MW.toast(r.err, $("#boardWrap")); return; }
      SFX.tap(); renderNow(r.at);
    }
    function backspace() { if (canType() && Q.entry.back()) { SFX.del(); renderNow(); } }
    function submit() {
      if (!canType()) return;
      if (!Q.entry.full()) { shakeNow(); SFX.bad(); MW.toast("ใส่ให้ครบทุกช่องก่อนนะ", $("#boardWrap")); return; }
      if (!RT.ready) { MW.toast("กำลังเชื่อมต่อใหม่ รอสักครู่แล้วกดอีกครั้ง", $("#boardWrap")); SFX.bad(); return; }
      const g = Q.entry.cur.slice();
      pending = { g, n: Q.guesses.length + 1, qi: Q.qi };
      const go = () => { if (!pending) return; up({ t: "guess", qi: pending.qi, g: pending.g, n: pending.n }); pendT = setTimeout(go, 4000); };
      go();
      $("#nowRow") && $("#nowRow").classList.add("sending");
      SFX.magic();
    }
    function stopPending() { pending = null; clearTimeout(pendT); const n = $("#nowRow"); n && n.classList.remove("sending"); }
    function onRes(m) {
      if (!Q || m.qi !== Q.qi) return;
      if (m.n <= Q.guesses.length) return;
      if (m.n > Q.guesses.length + 1) { ping(); return; }
      stopPending();
      const x = { g: m.g, mark: m.mark, exact: m.exact, near: m.near };
      Q.guesses.push(x); learn(x);
      Q.entry.reset();
      $("#spScore").textContent = m.score;
      if (m.solved || m.out) Q.done = true;
      renderBoard(Q.guesses.length - 1);
      x.g.forEach((c, i) => setTimeout(() => SFX.flip(pos() ? x.mark[i] : 1, i), i * 70 + 120));
      setTimeout(() => paintKeys($("#kb"), Q.keyState), Q.sh.ncols * 80 + 400);
      if (m.solved) setTimeout(() => { SFX.solved(); over(true, m.pts, false, m.order); }, Q.sh.ncols * 80 + 500);
      else if (m.out) setTimeout(() => { SFX.fail(); over(false); }, Q.sh.ncols * 80 + 500);
    }
    function over(ok, pts, timeUp, order) {
      Q.done = true; clearInterval(clockT);
      owlMood($("#overOwl"), ok ? "happy" : "oops");
      $("#overTitle").textContent = ok ? (order && order <= 3 ? `ถูกต้อง เป็นคนที่ ${order}` : "ถูกต้อง") : timeUp ? "หมดเวลา" : "ใช้โอกาสครบแล้ว";
      $("#overText").textContent = ok ? `ได้ ${pts} คะแนน` : "รอดูเฉลยพร้อมเพื่อน ๆ นะ";
      $("#spOver").hidden = false;
      if (ok) { setTimeout(() => burstAt($("#overTitle"), 24, 120), 200); }
    }

    function onRev(m) {
      ph = "rev"; round = m.round; stopAll();
      Q = { qi: m.qi, guesses: [] };
      $("#srNo").textContent = `เฉลยข้อ ${m.qi + 1} จาก ${m.total}`;
      $("#srWord").textContent = m.word;
      const ch = split(m.word);
      $("#srShape").innerHTML = gridHTML(shape(ch), ch.map(c => ({ ch: c, st: "exact" })));
      $("#srMean").textContent = m.mean || "";
      $("#srPts").innerHTML = m.solved ? `<b>+${m.pts}</b><span>คะแนน</span>` : `<b class="no">0</b><span>ข้อนี้ยังไม่ได้คะแนน</span>`;
      $("#srRank").textContent = `คะแนนรวม ${m.score} · อันดับ ${m.rank} จาก ${m.n} คน`;
      show("sRev");
    }
    function onEnd(m) {
      ph = "end"; stopAll();
      const b = $("#endBadge"), r = m.rank;
      b.textContent = r; b.classList.toggle("top", r <= 3 && m.score > 0);
      $("#endTitle").textContent = r <= 3 && m.score > 0 ? `คุณได้อันดับที่ ${r}` : "จบเกมแล้ว";
      $("#endText").innerHTML = `คะแนนรวม ${m.score} · อันดับ ${r} จาก ${m.n} คน<br>` + (m.podium.length ? m.podium.map((w, i) => `อันดับ ${i + 1} <b>${esc(w.name)}</b> ${w.score} คะแนน`).join("<br>") : "");
      show("sEnd");
      if (r <= 3 && m.score > 0) { SFX.place(r); starRain(70); }
    }
  }
})();
