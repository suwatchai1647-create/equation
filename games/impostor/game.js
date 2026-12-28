/* ใครคือตัวปลอม  ปาร์ตี้คณิตทั้งห้อง
   - จอครู (ไม่มี ?room=) เปิดห้อง เลือกตัวปลอม ส่งโจทย์ รวมคำตอบ นับโหวต เฉลย ให้คะแนน
   - จอนักเรียน (?room=รหัส) ได้โจทย์ ส่งคำตอบ แล้วโหวต
   ใครเป็นตัวปลอมรู้แค่จอครู มือถือได้แค่โจทย์ของตัวเอง จนถึงตอนเฉลย */
(() => {
  "use strict";
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ข้าม */ } }
  };
  const fmt = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), x = s % 60; return m ? (x ? `${m} นาที ${x} วิ` : `${m} นาที`) : `${x} วิ`; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const numTxt = n => n == null ? "–" : (n < 0 ? "−" + (-n).toLocaleString("en-US") : n.toLocaleString("en-US"));

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get("room") || "").replace(/\D/g, "").slice(0, 6);
  const IS_HOST = !ROOM;
  const PREFIX = "kpim-";
  const P = window.IM_PROBLEMS;

  /* ---------- เสียง ---------- */
  const SFX = (() => {
    let ctx = null, out = null, on = store.get("kp-im-sound", true);
    function ac() {
      if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination); }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    function tone(f, o = {}) {
      if (!on) return; const c = ac(); if (!c) return;
      const { t = 0, d = .15, type = "sine", v = .2, f2 = null } = o;
      const s = c.currentTime + t, osc = c.createOscillator(), g = c.createGain();
      osc.type = type; osc.frequency.setValueAtTime(f, s); if (f2) osc.frequency.exponentialRampToValueAtTime(f2, s + d * .9);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .005); g.gain.exponentialRampToValueAtTime(.0001, s + d);
      osc.connect(g); g.connect(out); osc.start(s); osc.stop(s + d + .05);
    }
    return {
      get on() { return on; }, set on(v) { on = v; store.set("kp-im-sound", v); if (v) ac(); }, unlock() { if (on) ac(); },
      tap() { tone(820, { d: .06, type: "triangle", v: .1, f2: 1100 }); },
      del() { tone(480, { d: .07, type: "triangle", v: .08, f2: 330 }); },
      join() { [660, 880].forEach((f, i) => tone(f, { t: i * .09, d: .16, type: "triangle", v: .12 })); },
      send() { [523, 784].forEach((f, i) => tone(f, { t: i * .07, d: .18, type: "triangle", v: .14 })); },
      bad() { tone(220, { d: .14, type: "square", v: .05, f2: 160 }); },
      start() { [392, 523, 659, 784].forEach((f, i) => tone(f, { t: i * .1, d: .25, type: "triangle", v: .13 })); },
      tick() { tone(1200, { d: .04, type: "square", v: .04 }); },
      sus() { [196, 185, 175].forEach((f, i) => tone(f, { t: i * .35, d: .45, type: "sawtooth", v: .05 })); },
      drum(i) { tone(90 + i * 6, { d: .14, v: .2 }); },
      caught() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { t: i * .09, d: .3, type: "triangle", v: .14 })); },
      escape() { [440, 415, 392, 330].forEach((f, i) => tone(f, { t: i * .13, d: .3, type: "sawtooth", v: .06 })); },
      place(n) { const b = [0, 784, 659, 523][n] || 523; [1, 1.25, 1.5].forEach((m, i) => tone(b * m, { t: i * .08, d: .6, type: "triangle", v: .13 })); },
      final() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { t: i * .12, d: .5, type: "triangle", v: .13 })); }
    };
  })();
  const syncSound = () => $("#soundBtn").classList.toggle("muted", !SFX.on);
  $("#soundBtn").addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); SFX.tap(); });
  syncSound();
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  /* ---------- ฉาก ---------- */
  (() => { const d = $("#dust"); let h = ""; for (let i = 0; i < 40; i++) h += `<i style="left:${Math.random() * 100}%;top:${Math.random() * 70}%;animation-delay:${-Math.random() * 6}s;opacity:${.2 + Math.random() * .5}"></i>`; d.innerHTML = h; })();
  const SPY = `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="112" rx="30" ry="5" fill="#000" opacity=".3"/>
    <path d="M26 74c0-22 15-34 34-34s34 12 34 34c0 22-15 36-34 36S26 96 26 74z" fill="#4fd1c5"/>
    <path d="M38 86c0-10 10-16 22-16s22 6 22 16c0 12-10 20-22 20S38 98 38 86z" fill="#c9f5ef"/>
    <path d="M28 62q32-14 64 0l-2 14q-30-10-60 0z" fill="#1b2546"/>
    <ellipse cx="46" cy="66" rx="7" ry="6" fill="#fff"/><ellipse cx="74" cy="66" rx="7" ry="6" fill="#fff"/>
    <circle class="eye" cx="47" cy="66" r="3.2" fill="#1b2546"/><circle class="eye" cx="75" cy="66" r="3.2" fill="#1b2546"/>
    <path d="M54 80q6 4 12 0" stroke="#1b2546" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M18 46q42-14 84 0l-6 6q-36-10-72 0z" fill="#e8a92c"/><path d="M34 44q2-24 26-24t26 24q-26-8-52 0z" fill="#ffc94a"/><path d="M35 40q25-7 50 0l-1 5q-24-6-48 0z" fill="#1b2546"/>
    <g class="glass"><circle cx="98" cy="88" r="12" fill="rgba(201,245,239,.35)" stroke="#ffc94a" stroke-width="4"/><path d="M90 97 78 110" stroke="#ffc94a" stroke-width="6" stroke-linecap="round"/></g></svg>`;
  $$(".spy").forEach(e => { e.innerHTML = SPY; });
  const MASK = `<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M6 18C24 4 96 4 114 18c-2 30-20 46-54 46S8 48 6 18z" fill="#ff5d6c"/><path d="M6 18C24 4 96 4 114 18l-2 6C92 12 28 12 8 24z" fill="#ffffff" opacity=".25"/><ellipse cx="38" cy="32" rx="13" ry="9" fill="#0c1224"/><ellipse cx="82" cy="32" rx="13" ry="9" fill="#0c1224"/><path d="M50 52q10 6 20 0" stroke="#0c1224" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  $$(".mask-big").forEach(e => { e.innerHTML = MASK; });

  const fx = $("#fx");
  function burst(x, y, n = 26, spread = 140) {
    const cols = ["#ffc94a", "#4fd1c5", "#ff5d6c", "#ffffff", "#9fb4ff"];
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"), a = Math.random() * Math.PI * 2, d = spread * (.4 + Math.random() * .8);
      s.className = "spark"; s.style.cssText = `left:${x}px;top:${y}px;--c:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
      fx.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
  }
  const burstAt = (el, n, sp) => { if (!el) return; const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, sp); };
  function confetti(n = 90) {
    const cols = ["#ffc94a", "#4fd1c5", "#ff5d6c", "#ffffff", "#9fb4ff"];
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i"); s.className = "fall";
      s.style.cssText = `left:${Math.random() * 100}%;--c:${cols[i % cols.length]};--r:${Math.random() * 720 - 360}deg;animation-duration:${2.2 + Math.random() * 2}s;animation-delay:${Math.random() * .9}s`;
      fx.appendChild(s); setTimeout(() => s.remove(), 5200);
    }
  }
  let toastT = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; t.classList.remove("show"); void t.offsetWidth; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2000); }

  /* ---------- ช่องส่งข้อความสด (Supabase Realtime Broadcast) ใช้แบบเดียวกับเกมตัวเลขในใจ ---------- */
  const RT = (() => {
    const REF = "ndjiosuhuwptwllqanvk", KEY = "sb_publishable_qwa0LljE-VbBEd_-xGL4gA_AOZ7UNvP";
    const WS_URL = `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`;
    const API = `https://${REF}.supabase.co/realtime/v1/api/broadcast`;
    const subs = new Map(), joinRefs = new Map(), joined = new Set();
    let ws = null, ref = 0, hbT = 0, backoff = 800, ready = false, onState = () => {}, queue = [], flushT = 0, retryT = 0;
    const push = (topic, event, payload) => { const r = String(++ref); try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ topic, event, payload, ref: r })); } catch (e) { /* ข้าม */ } return r; };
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
        } else if ((m.event === "phx_error" || m.event === "phx_close") && subs.has(t)) { joined.delete(t); checkReady(); setTimeout(() => subs.has(t) && join(t), 1000); }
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
      } catch (e) { if (tries < 4) { await new Promise(ok => setTimeout(ok, 600 * (tries + 1))); queue.unshift(...batch); return flush(tries + 1); } }
      if (queue.length) flush();
    }
    return {
      listen(topic, h) { subs.set(topic, h); if (ws && ws.readyState === 1) join(topic); else connect(); },
      send(topic, payload) { queue.push([topic, payload]); if (!flushT) flushT = setTimeout(flush, 30); },
      onState(f) { onState = f; },
      get ready() { return ready; }
    };
  })();

  const show = id => { $$(".screen").forEach(s => { s.hidden = s.id !== id; }); scrollTo(0, 0); };
  const AV = ["#ffc94a", "#4fd1c5", "#9fb4ff", "#ff9fb8", "#8ff0c4", "#ffb38a", "#d0b6ff", "#9fdcff"];
  const avColor = name => { let h = 0; for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0; return AV[h % AV.length]; };
  const avHTML = name => `<span class="av" style="background:${avColor(name)}">${esc([...name][0] || "?")}</span>`;
  function setNet(ok, txt) { const n = $("#net"); n.hidden = false; n.classList.toggle("bad", !ok); $("#netTxt").textContent = txt; }
  function paintClock(el, txtEl, left, total) {
    const s = Math.ceil(left / 1000);
    txtEl.textContent = fmt(s);
    el.classList.toggle("low", s <= 10);
    el.style.setProperty("--p", Math.max(0, left / (total * 1000)).toFixed(3));
    return s;
  }
  const PTS = { right: 100, spot: 150, escape: 250 };

  if (IS_HOST) host(); else student();

  /* ============================================================
     จอครู
     ============================================================ */
  function host() {
    const DEF = { lv: "p-high", rounds: 5, think: 60, vote: 60, imp: 1 };
    const cfg = Object.assign({}, DEF, store.get("kp-im-cfg", {}));
    const players = new Map(); // cid -> {cid,name,seen,online,score,impCount,inR,ans,ansAt,vote}
    let phase = "lobby", code = "", gid = 0, ri = -1, R = null, used = new Set(), clockT = 0, endT = 0, lastTick = -1, lastTop = [];
    show("hLobby");

    /* ----- ตั้งค่า ----- */
    const segs = { segLv: "lv", segRounds: "rounds", segThink: "think", segVote: "vote", segImp: "imp" };
    Object.entries(segs).forEach(([id, k]) => {
      const box = $("#" + id);
      const paint = () => box.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === String(cfg[k])));
      box.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b || phase !== "lobby") return;
        cfg[k] = k === "lv" ? b.dataset.v : +b.dataset.v; store.set("kp-im-cfg", cfg); paint(); SFX.tap(); renderPlayers();
      });
      paint();
    });
    const impFor = n => cfg.imp ? Math.min(cfg.imp, Math.max(1, Math.floor((n - 1) / 3))) : Math.max(1, Math.min(4, Math.floor(n / 8) + 1));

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
      if (ch) refresh();
    }, 4000);
    const inRound = () => [...players.values()].filter(p => p.inR);
    const ranked = () => [...players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "th"));
    const rankOf = p => ranked().indexOf(p) + 1;

    function stateMsg(p) {
      if (phase === "lobby") return { t: "reset", gid, count: players.size };
      if (phase === "podium") return { t: "end", gid, podium: lastTop, rank: rankOf(p), score: p.score, n: players.size };
      if (!p.inR) return { t: "spect", gid, ri };
      const pr = R.imps.has(p.cid) ? R.fake : R.real;
      if (phase === "think") return { t: "think", gid, ri, total: cfg.rounds, q: pr.t, time: cfg.think, left: R.end - Date.now(), mine: p.ans };
      if (phase === "vote") return { t: "vote", gid, ri, total: cfg.rounds, q: pr.t, mine: p.ans, time: cfg.vote, left: R.end - Date.now(), my: p.vote,
        list: R.order.filter(c => c !== p.cid && players.has(c)).map(c => { const x = players.get(c); return { cid: c, name: x.name, ans: x.ans }; }) };
      if (phase === "reveal") return { t: "rev", gid, ri, total: cfg.rounds, ...R.res[p.cid], score: p.score, rank: rankOf(p), n: players.size };
      return null;
    }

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
          p = { cid, name, seen: Date.now(), online: true, score: 0, impCount: 0, inR: false, ans: null, vote: null };
          players.set(cid, p);
          SFX.join();
        }
        p.seen = Date.now(); p.online = true;
        send(p, { t: "welcome", name: p.name, count: players.size, st: stateMsg(p) });
        refresh(); sendCount();
        return;
      }
      const p = players.get(cid);
      if (!p) { if (m.t === "ping") toCid(cid, { t: "kick", gone: 1 }); return; }
      const wasOff = !p.online;
      p.seen = Date.now(); p.online = true;
      if (wasOff) refresh();
      if (m.t === "ans") onAns(p, m);
      else if (m.t === "vote") onVote(p, m);
      else if (m.t === "ping") {
        // ข้อความอาจหายระหว่างทาง ถ้าสถานะไม่ตรงกับจอครูก็ส่งให้ใหม่
        const want = { lobby: "wait", think: p.inR ? "think" : "spect", vote: p.inR ? "vote" : "spect", reveal: p.inR ? "rev" : "spect", podium: "end" }[phase];
        if (m.ph !== want || +m.gid !== gid || (phase !== "lobby" && phase !== "podium" && +m.ri !== ri)) { const s = stateMsg(p); s && send(p, s); }
      }
    }

    function refresh() {
      if (phase === "lobby") renderPlayers();
      else if (phase === "think") renderThink();
      else if (phase === "vote") renderVoteBoard();
    }

    /* ----- ห้องรอ ----- */
    function renderPlayers() {
      const list = [...players.values()];
      $("#pCount").textContent = list.length;
      $("#pHint").textContent = list.length < 3 ? `ต้องมีอย่างน้อย 3 คน ขาดอีก ${3 - list.length} คน` : "แตะ × เพื่อเอาชื่อออก";
      const have = new Set($$("#pList li").map(li => li.dataset.cid));
      $("#pList").innerHTML = list.map(p => `<li data-cid="${esc(p.cid)}" class="${p.online ? "" : "off"}" style="${have.has(p.cid) ? "animation:none" : ""}">${avHTML(p.name)}<span>${esc(p.name)}</span><button class="kick" type="button" data-kick="${esc(p.cid)}" aria-label="เอา ${esc(p.name)} ออก">×</button></li>`).join("");
      const ok = list.length >= 3;
      $("#startBtn").disabled = !ok;
      $("#startNote").textContent = ok ? `พร้อมแล้ว ผู้เล่น ${list.length} คน มีตัวปลอมรอบละ ${impFor(list.length)} คน` : "รอผู้เล่นเข้าห้องอย่างน้อย 3 คน";
      $("#impNote").textContent = cfg.imp === 2 && list.length < 7 ? "ตัวปลอม 2 คนต้องมีผู้เล่นตั้งแต่ 7 คน ถ้าน้อยกว่านี้จะมีตัวปลอม 1 คน" : cfg.imp === 0 ? "ทุก 8 คนเพิ่มตัวปลอม 1 คน สูงสุด 4 คน" : "";
    }
    $("#pList").addEventListener("click", e => {
      const b = e.target.closest("[data-kick]"); if (!b) return;
      const p = players.get(b.dataset.kick); if (!p) return;
      send(p, { t: "kick" }); players.delete(p.cid); renderPlayers(); sendCount();
    });

    /* ----- เริ่มเกม ----- */
    $("#startBtn").addEventListener("click", () => {
      if ($("#startBtn").disabled) return;
      gid++; used = new Set();
      players.forEach(p => { p.score = 0; p.impCount = 0; });
      SFX.start();
      startRound(0);
    });
    addEventListener("beforeunload", e => { if (phase !== "lobby" || players.size) { e.preventDefault(); e.returnValue = ""; } });

    function startRound(i) {
      ri = i;
      const all = [...players.values()];
      const pr = P.make(cfg.lv, used);
      const k = impFor(all.length);
      // เลือกตัวปลอมจากคนที่เคยเป็นน้อยที่สุดก่อน
      const imps = shuffle(all).sort((a, b) => a.impCount - b.impCount).slice(0, k);
      imps.forEach(p => p.impCount++);
      R = { real: pr.real, fake: pr.fake, imps: new Set(imps.map(p => p.cid)), order: shuffle(all.map(p => p.cid)), end: Date.now() + cfg.think * 1000, res: {} };
      all.forEach(p => { p.inR = true; p.ans = null; p.ansAt = 0; p.vote = null; });
      phase = "think";
      $("#tRound").textContent = i + 1; $("#tTotal").textContent = cfg.rounds; $("#tImpN").textContent = k;
      all.forEach(p => send(p, stateMsg(p)));
      show("hThink"); renderThink(); runClock(cfg.think, $("#tClock"), $("#tClockTxt"), goVote);
    }
    function runClock(total, el, txt, done) {
      clearInterval(clockT); lastTick = -1;
      const step = () => {
        const s = paintClock(el, txt, R.end - Date.now(), total);
        if (s <= 5 && s > 0 && s !== lastTick) { lastTick = s; SFX.tick(); }
        if (Date.now() >= R.end) { clearInterval(clockT); done(); }
      };
      clockT = setInterval(step, 250); step();
    }
    function renderThink() {
      const list = inRound();
      $("#tChips").innerHTML = list.map(p => `<li class="${p.ans != null ? "done" : ""} ${p.online ? "" : "off"}">${avHTML(p.name)}<span>${esc(p.name)}</span>${p.ans != null ? '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>' : ""}</li>`).join("");
      $("#tSent").textContent = list.filter(p => p.ans != null).length; $("#tIn").textContent = list.length;
    }
    function onAns(p, m) {
      if (phase !== "think" || !p.inR || +m.ri !== ri || +m.gid !== gid) { if (phase === "vote" && p.ans != null) send(p, { t: "ack", k: "ans", ri, v: p.ans }); return; }
      const v = Math.trunc(Number(m.v));
      if (!Number.isFinite(v) || Math.abs(v) > 1e9) return;
      if (p.ans == null) { p.ans = v; p.ansAt = Date.now(); SFX.tap(); }
      send(p, { t: "ack", k: "ans", ri, v: p.ans });
      renderThink();
      const left = inRound().filter(x => x.online && x.ans == null);
      clearTimeout(endT);
      if (!left.length) endT = setTimeout(() => phase === "think" && goVote(), 1200);
    }
    $("#toVoteBtn").addEventListener("click", () => { if (phase === "think") { SFX.tap(); goVote(); } });

    /* ----- ช่วงถกและโหวต ----- */
    function goVote() {
      if (phase !== "think") return;
      clearTimeout(endT); phase = "vote";
      R.end = Date.now() + cfg.vote * 1000;
      inRound().forEach(p => send(p, stateMsg(p)));
      $("#vRound").textContent = ri + 1; $("#vTotal").textContent = cfg.rounds;
      show("hVote"); renderVoteBoard(true); SFX.sus();
      runClock(cfg.vote, $("#vClock"), $("#vClockTxt"), reveal);
    }
    function renderVoteBoard(fresh) {
      const list = R.order.map(c => players.get(c)).filter(p => p && p.inR);
      // เรียงตามคำตอบ คำตอบเดียวกันจะอยู่ติดกัน
      const sorted = list.slice().sort((a, b) => (a.ans == null) - (b.ans == null) || (a.ans ?? 0) - (b.ans ?? 0));
      const cnt = {}; list.forEach(p => { if (p.ans != null) cnt[p.ans] = (cnt[p.ans] || 0) + 1; });
      $("#ansBoard").innerHTML = sorted.map((p, k) => `<li class="${p.ans == null ? "none" : ""} ${p.online ? "" : "off"} ${p.vote ? "voted" : ""}" style="${fresh ? `animation-delay:${k * 60}ms` : "animation:none"}">
        ${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><b class="an">${p.ans == null ? "ไม่ได้ส่ง" : numTxt(p.ans)}</b>${p.ans != null && cnt[p.ans] > 1 ? `<small class="same">ซ้ำ ${cnt[p.ans]} คน</small>` : ""}</li>`).join("");
      $("#vDone").textContent = list.filter(p => p.vote).length; $("#vIn").textContent = list.length;
    }
    function onVote(p, m) {
      if (phase !== "vote" || !p.inR || +m.ri !== ri || +m.gid !== gid) return;
      const tgt = String(m.to || "");
      const tp = players.get(tgt);
      if (!tp || !tp.inR || tgt === p.cid) return;
      p.vote = tgt;
      send(p, { t: "ack", k: "vote", ri, to: tgt });
      renderVoteBoard();
      const left = inRound().filter(x => x.online && !x.vote);
      clearTimeout(endT);
      if (!left.length) endT = setTimeout(() => phase === "vote" && reveal(), 1500);
    }
    $("#closeVoteBtn").addEventListener("click", () => { if (phase === "vote") { SFX.tap(); reveal(); } });

    /* ----- เฉลย ----- */
    function reveal() {
      if (phase !== "vote") return;
      clearInterval(clockT); clearTimeout(endT); phase = "reveal";
      const list = inRound(), votes = {};
      list.forEach(p => { if (p.vote) votes[p.vote] = (votes[p.vote] || 0) + 1; });
      const k = R.imps.size;
      const counts = list.map(p => votes[p.cid] || 0).sort((a, b) => b - a);
      const cut = counts[k - 1] || 0;
      const caught = new Set([...R.imps].filter(c => (votes[c] || 0) > 0 && (votes[c] || 0) >= cut));
      list.forEach(p => {
        const imp = R.imps.has(p.cid), right = p.ans != null && p.ans === (imp ? R.fake.a : R.real.a);
        const g = [];
        if (right) g.push(["คิดถูก", PTS.right]);
        if (!imp && p.vote && R.imps.has(p.vote)) g.push(["จับตัวปลอมได้", PTS.spot]);
        if (imp && !caught.has(p.cid) && p.ans != null) g.push(["รอดไม่ถูกจับ", PTS.escape]);
        const gained = g.reduce((s, x) => s + x[1], 0);
        p.score += gained;
        R.res[p.cid] = { imp, right, caught: caught.has(p.cid), gain: g, gained, mine: p.ans, q: (imp ? R.fake : R.real).t, a: (imp ? R.fake : R.real).a,
          real: R.real, fake: R.fake, imps: [...R.imps].map(c => players.get(c) && players.get(c).name).filter(Boolean), allCaught: caught.size === R.imps.size };
      });
      list.forEach(p => send(p, stateMsg(p)));

      const impPs = [...R.imps].map(c => players.get(c)).filter(Boolean);
      $("#rvRound").textContent = `เฉลยรอบ ${ri + 1} จาก ${cfg.rounds}`;
      $("#suspense").hidden = false; $("#rvBody").hidden = true; $("#nextBtn").hidden = true;
      show("hReveal"); SFX.sus();
      for (let i = 0; i < 12; i++) setTimeout(() => SFX.drum(i % 4), 900 + i * 110);
      setTimeout(() => {
        $("#suspense").hidden = true; $("#rvBody").hidden = false; $("#nextBtn").hidden = false;
        $("#impNames").innerHTML = impPs.map(p => `<div class="imp-card ${caught.has(p.cid) ? "caught" : "free"}"><div class="mask-sm">${MASK}</div><div class="ic-txt"><div class="ic-nm">${avHTML(p.name)}<b>${esc(p.name)}</b></div><div class="ic-st"><span>${caught.has(p.cid) ? "ถูกจับได้" : "รอดไปได้"}</span><small>ตอบ ${numTxt(p.ans)}</small></div></div></div>`).join("");
        const all = caught.size === R.imps.size, none = !caught.size;
        $("#verdict").textContent = all ? "นักสืบชนะ จับตัวปลอมได้ครบ" : none ? "ตัวปลอมชนะ ไม่มีใครจับได้" : "จับได้บางคน ยังมีตัวปลอมรอดไปได้";
        $("#verdict").className = "verdict " + (all ? "win" : none ? "lose" : "mid");
        $("#pReal").textContent = R.real.t; $("#aReal").textContent = "คำตอบ " + numTxt(R.real.a);
        $("#pFake").textContent = R.fake.t; $("#aFake").textContent = "คำตอบ " + numTxt(R.fake.a);
        const maxV = Math.max(1, ...Object.values(votes));
        $("#voteRes").innerHTML = list.slice().sort((a, b) => (votes[b.cid] || 0) - (votes[a.cid] || 0)).filter(p => votes[p.cid]).slice(0, 5).map(p =>
          `<li class="${R.imps.has(p.cid) ? "imp" : ""}">${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><span class="bar"><i style="width:${(votes[p.cid] / maxV) * 100}%"></i></span><b>${votes[p.cid]}</b></li>`).join("") || `<li class="empty">ไม่มีใครโหวต</li>`;
        $("#rvLb").innerHTML = ranked().slice(0, 5).map((p, i) => `<li><span class="pl">${i + 1}</span>${avHTML(p.name)}<span class="nm">${esc(p.name)}</span>${R.res[p.cid] && R.res[p.cid].gained ? `<small>+${R.res[p.cid].gained}</small>` : ""}<b>${p.score}</b></li>`).join("");
        $("#nextBtn").textContent = ri + 1 < cfg.rounds ? "รอบต่อไป" : "ประกาศผล";
        if (all) { SFX.caught(); burstAt($("#impNames"), 40, 200); } else SFX.escape();
      }, 2400);
    }
    $("#nextBtn").addEventListener("click", () => {
      if (phase !== "reveal") return; SFX.tap();
      if (ri + 1 < cfg.rounds) { if (players.size < 3) { toast("ผู้เล่นเหลือไม่ถึง 3 คน ประกาศผลเลย"); endGame(); } else startRound(ri + 1); }
      else endGame();
    });

    /* ----- ประกาศผล ----- */
    function endGame() {
      phase = "podium"; clearInterval(clockT);
      lastTop = ranked().slice(0, 3).filter(p => p.score > 0).map(p => ({ name: p.name, score: p.score }));
      players.forEach(p => { p.inR = false; send(p, stateMsg(p)); });
      podium(lastTop);
    }
    function podium(top) {
      show("hPodium");
      $("#podFoot").hidden = true;
      $("#podTitle").textContent = top.length ? "และนักสืบอันดับ 1 คือ" : "เกมนี้ยังไม่มีใครได้คะแนน";
      $$(".pod").forEach(el => {
        const w = top[+el.dataset.place - 1];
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
        setTimeout(() => { el.classList.add("show"); if (top[place - 1]) { SFX.place(place); if (place === 1) { SFX.final(); confetti(120); } else burstAt(el, 24, 120); } }, t + k * 1500 + 600);
      });
      setTimeout(() => { $("#podFoot").hidden = false; if (top.length) $("#podTitle").textContent = "ยินดีด้วย"; }, t + 3 * 1500 + 600);
    }
    $("#toResults").addEventListener("click", () => {
      $("#allList").innerHTML = ranked().map((p, i) => `<li><span class="r">${i + 1}</span>${avHTML(p.name)}<span class="nm">${esc(p.name)}</span><b>${p.score}</b></li>`).join("");
      const m = $("#allRes"); m.hidden = false; requestAnimationFrame(() => m.classList.add("show"));
    });
    $("#closeAll").addEventListener("click", () => { const m = $("#allRes"); m.classList.remove("show"); m.hidden = true; });
    $("#againBtn").addEventListener("click", () => {
      phase = "lobby"; gid++; ri = -1;
      for (const [cid, p] of players) { if (!p.online) players.delete(cid); else { p.score = 0; p.inR = false; } }
      broadcast({ t: "reset", gid, count: players.size });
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
    $("#sRoom").textContent = ROOM;
    let cid = "";
    try { cid = sessionStorage.getItem("kp-im-cid") || ""; } catch (e) { /* ข้าม */ }
    if (!cid) { cid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem("kp-im-cid", cid); } catch (e) { /* ข้าม */ } }
    const savedName = store.get("kp-party-name2", "");
    $("#nameIn").value = savedName;

    let myName = "", joined = false, ph = "join", gid = 0, ri = -1, helloT = 0, hello = false, helloTries = 0, listening = false;
    let entry = "", sent = null, pend = null, pendT = 0, myVote = null, deadline = 0, total = 0, clockT = 0, lastTick = -1;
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
    const ping = () => RT.ready && up({ t: "ping", ph, gid, ri });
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
    try { autoRoom = sessionStorage.getItem("kp-im-room") || ""; } catch (e) { /* ข้าม */ }
    if (autoRoom === ROOM && savedName) setTimeout(join, 100);

    function stopAll() { clearInterval(clockT); clearTimeout(pendT); pend = null; }
    function toWait(txt, count) {
      ph = txt === "spect" ? "spect" : "wait"; stopAll();
      $("#waitTxt").innerHTML = (txt === "spect" ? "เกมกำลังเล่นอยู่ คุณจะได้เล่นตั้งแต่รอบถัดไป" : "เข้าห้องแล้ว รอครูกดเริ่ม") + '<span class="wdots"><i>.</i><i>.</i><i>.</i></span>';
      if (count != null) $("#waitCount").textContent = `ในห้องมี ${count} คน`;
      show("sWait");
    }
    function apply(s) {
      if (!s) return;
      if (s.gid != null) gid = s.gid;
      if (s.t === "reset") toWait("wait", s.count);
      else if (s.t === "spect") { ri = s.ri; toWait("spect"); }
      else if (s.t === "think") onThink(s);
      else if (s.t === "vote") onVote(s);
      else if (s.t === "rev") onRev(s);
      else if (s.t === "end") onEnd(s);
    }
    function onMsg(m) {
      if (!m || typeof m !== "object") return;
      if (m.t === "deny") { if (!joined) { clearTimeout(helloT); hello = false; fail(m.why); } return; }
      if (m.t === "welcome") {
        if (joined) return;
        joined = true; clearTimeout(helloT); hello = false; myName = m.name;
        setNet(true, "เชื่อมต่อแล้ว");
        $("#joinBtn").disabled = false; $("#joinBtn").textContent = "เข้าร่วม";
        try { sessionStorage.setItem("kp-im-room", ROOM); } catch (e) { /* ข้าม */ }
        $("#waitHi").textContent = `สวัสดี ${myName}`;
        $("#waitCount").textContent = `ในห้องมี ${m.count} คน`;
        apply(m.st); SFX.join();
        return;
      }
      if (!joined) return;
      if (m.t === "count") { $("#waitCount").textContent = `ในห้องมี ${m.count} คน`; return; }
      if (m.t === "ack") {
        if (m.k === "ans" && m.ri === ri && ph === "think") { clearTimeout(pendT); pend = null; sent = m.v; paintThink(); }
        if (m.k === "vote" && m.ri === ri && ph === "vote") { clearTimeout(pendT); pend = null; myVote = m.to; paintVote(); }
        return;
      }
      if (m.t === "kick") {
        try { sessionStorage.removeItem("kp-im-room"); } catch (e) { /* ข้าม */ }
        joined = false; ph = "join"; stopAll(); show("sJoin");
        fail(m.gone ? "หลุดออกจากห้อง กดเข้าร่วมอีกครั้งได้เลย" : "ครูนำคุณออกจากห้อง");
        return;
      }
      apply(m);
    }
    function resend(make) { clearTimeout(pendT); pend = make; const go = () => { if (pend !== make) return; up(make()); pendT = setTimeout(go, 3500); }; go(); }
    function runClock(el, txt) {
      clearInterval(clockT); lastTick = -1;
      const step = () => { const s = paintClock(el, txt, deadline - Date.now(), total); if (s <= 5 && s > 0 && s !== lastTick) { lastTick = s; SFX.tick(); } if (s <= 0) clearInterval(clockT); };
      clockT = setInterval(step, 250); step();
    }

    /* ----- คิดคำตอบ ----- */
    function onThink(s) {
      const same = ph === "think" && ri === s.ri;
      ph = "think"; ri = s.ri; total = s.time; deadline = Date.now() + Math.max(0, s.left);
      if (!same) { stopAll(); entry = ""; sent = s.mine; SFX.start(); }
      else if (s.mine != null) sent = s.mine;
      $("#stRound").textContent = `รอบ ${s.ri + 1}/${s.total}`;
      $("#stQ").textContent = s.q;
      show("sThink"); paintThink(); runClock($("#stClock"), $("#stClockTxt"));
    }
    function paintThink() {
      const done = sent != null;
      $("#ansShow").innerHTML = done ? `<b>${numTxt(sent)}</b>` : entry ? `<b>${entry.replace("-", "−")}</b>` : `<span class="ph">พิมพ์คำตอบ</span>`;
      $("#ansShow").classList.toggle("done", done);
      $("#pad").hidden = done; $("#sendBtn").hidden = done; $("#sentBox").hidden = !done;
      $("#sendBtn").disabled = !!pend;
      $("#sendBtn").textContent = pend ? "กำลังส่ง" : "ส่งคำตอบ";
    }
    $("#pad").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || ph !== "think" || sent != null || pend) return;
      const k = b.dataset.k;
      if (k === "del") { entry = entry.slice(0, -1); SFX.del(); }
      else if (k === "-") { entry = entry.startsWith("-") ? entry.slice(1) : "-" + entry; SFX.tap(); }
      else if (entry.replace("-", "").length < 9) { entry = (entry === "0" ? "" : entry === "-0" ? "-" : entry) + k; SFX.tap(); }
      paintThink();
    });
    addEventListener("keydown", e => {
      if (ph !== "think" || sent != null || e.target.closest("input")) return;
      if (/^[0-9]$/.test(e.key)) $(`#pad [data-k="${e.key}"]`).click();
      else if (e.key === "-") $('#pad [data-k="-"]').click();
      else if (e.key === "Backspace") $('#pad [data-k="del"]').click();
      else if (e.key === "Enter") $("#sendBtn").click();
    });
    $("#sendBtn").addEventListener("click", () => {
      if (ph !== "think" || sent != null || pend) return;
      if (!/^-?\d+$/.test(entry)) { toast("พิมพ์คำตอบเป็นตัวเลขก่อนนะ"); SFX.bad(); return; }
      if (deadline - Date.now() <= 0) { toast("หมดเวลาแล้ว"); return; }
      const v = parseInt(entry, 10), myRi = ri, myGid = gid;
      SFX.send(); resend(() => ({ t: "ans", gid: myGid, ri: myRi, v })); paintThink();
    });

    /* ----- โหวต ----- */
    let V = null;
    function onVote(s) {
      const same = ph === "vote" && ri === s.ri;
      ph = "vote"; ri = s.ri; total = s.time; deadline = Date.now() + Math.max(0, s.left);
      if (!same) { stopAll(); myVote = s.my; SFX.sus(); } else if (s.my) myVote = s.my;
      V = s;
      $("#svQ").textContent = s.q;
      $("#svMine").textContent = s.mine == null ? "ไม่ได้ส่ง" : numTxt(s.mine);
      show("sVote"); paintVote(); runClock($("#svClock"), $("#svClockTxt"));
    }
    function paintVote() {
      if (!V) return;
      $("#voteList").innerHTML = V.list.map(x => `<li><button type="button" data-to="${esc(x.cid)}" class="${myVote === x.cid ? "on" : ""} ${pend && pend.to === x.cid ? "wait" : ""}">${avHTML(x.name)}<span class="nm">${esc(x.name)}</span><b class="${x.ans == null ? "none" : ""}">${x.ans == null ? "ไม่ได้ส่ง" : numTxt(x.ans)}</b><i class="tick"></i></button></li>`).join("");
      const who = V.list.find(x => x.cid === myVote);
      $("#voteNote").textContent = who ? `คุณโหวต ${who.name}` : "ยังไม่ได้โหวต";
    }
    $("#voteList").addEventListener("click", e => {
      const b = e.target.closest("[data-to]"); if (!b || ph !== "vote") return;
      if (deadline - Date.now() <= 0) { toast("หมดเวลาโหวตแล้ว"); return; }
      const to = b.dataset.to, myRi = ri, myGid = gid;
      if (to === myVote && !pend) return;
      SFX.tap();
      const make = () => ({ t: "vote", gid: myGid, ri: myRi, to });
      make.to = to; resend(make); pend.to = to; paintVote();
    });

    /* ----- เฉลย ----- */
    function onRev(s) {
      if (ph === "rev" && ri === s.ri) return;
      ph = "rev"; ri = s.ri; stopAll();
      const role = $("#role");
      role.className = "role " + (s.imp ? "imp" : "det");
      role.innerHTML = s.imp ? MASK : SPY;
      $("#srTitle").textContent = s.imp ? (s.caught ? "คุณคือตัวปลอม และถูกจับได้" : "คุณคือตัวปลอม และรอดไปได้") : (s.allCaught ? "คุณคือนักสืบ ทีมจับตัวปลอมได้" : "คุณคือนักสืบ");
      $("#srText").innerHTML = `ตัวปลอมรอบนี้ <b>${s.imps.map(esc).join(" และ ")}</b><br>โจทย์ของทุกคน ${esc(s.real.t)} คำตอบ ${numTxt(s.real.a)}<br>โจทย์ของตัวปลอม ${esc(s.fake.t)} คำตอบ ${numTxt(s.fake.a)}`;
      $("#srGain").innerHTML = (s.gain.length ? s.gain.map(([k, v]) => `<li><span>${k}</span><b>+${v}</b></li>`).join("") : `<li class="none"><span>รอบนี้ยังไม่ได้คะแนน</span></li>`)
        + (s.mine == null ? `<li class="sum"><span>ไม่ได้ส่งคำตอบ</span><b>${s.imp && !s.caught ? "รอดแต่ไม่ได้คะแนน" : ""}</b></li>` : `<li class="sum"><span>คำตอบของคุณ ${numTxt(s.mine)}</span><b>${s.right ? "ถูก" : "ไม่ถูก"}</b></li>`);
      $("#srRank").textContent = `คะแนนรวม ${s.score} · อันดับ ${s.rank} จาก ${s.n} คน`;
      show("sReveal");
      if (s.gained) { SFX.caught(); setTimeout(() => burstAt(role, 26, 130), 150); } else SFX.escape();
    }
    function onEnd(s) {
      if (ph === "end") return;
      ph = "end"; stopAll();
      const b = $("#endBadge"), top = s.rank <= 3 && s.score > 0;
      b.textContent = s.rank; b.classList.toggle("top", top);
      $("#endTitle").textContent = top ? `คุณได้อันดับที่ ${s.rank}` : "จบเกมแล้ว";
      $("#endText").innerHTML = `คะแนนรวม ${s.score} · อันดับ ${s.rank} จาก ${s.n} คน<br>` + s.podium.map((w, i) => `อันดับ ${i + 1} <b>${esc(w.name)}</b> ${w.score} คะแนน`).join("<br>");
      show("sEnd");
      if (top) { SFX.place(s.rank); confetti(70); }
    }
  }
})();
