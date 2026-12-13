/* เกม “ตัวเลขในใจคืออะไร” โหมดปาร์ตี้
   - จอครู (ไม่มี ?room=): เปิดห้องผ่าน Supabase Realtime แสดง QR ตั้งค่า/รหัสลับ เริ่มเกม ตรวจคำตอบ จัดอันดับ แท่นรางวัล
   - จอนักเรียน (?room=รหัส): ใส่ชื่อ เชื่อมกับจอครู แล้วทายตัวเลข
   รหัสลับอยู่ที่จอครูเท่านั้น นักเรียนส่งคำทายไป จอครูตรวจแล้วส่งคำใบ้กลับ */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return s < 60 ? `${s} วิ` : `${Math.floor(s / 60)} นาที ${s % 60} วิ`; };
  const fmtT = ms => (ms / 1000).toFixed(1) + " วิ";

  const params = new URLSearchParams(location.search);
  const ROOM = (params.get("room") || "").replace(/\D/g, "").slice(0, 6);
  const IS_HOST = !ROOM;
  const PREFIX = "kpmn-";

  /* ---------- ช่องส่งข้อความสด (Supabase Realtime Broadcast) ----------
     ทุกเครื่องต่อกับเซิร์ฟเวอร์ที่สิงคโปร์ผ่าน HTTPS/WebSocket จึงใช้ได้ทุกเครือข่าย
     รับ: WebSocket เข้าช่อง (topic)  ส่ง: POST แบบรวมหลายข้อความในครั้งเดียว
     ห้อง R มีช่อง R-up (นักเรียน→ครู), R-all (ครู→ทุกคน), R-u-<cid> (ครู→นักเรียนคนเดียว) */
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
    function join(t) {
      joinRefs.set(push("realtime:" + t, "phx_join", { config: { broadcast: { self: false, ack: false }, presence: { key: "" }, private: false } }), t);
    }
    function connect() {
      clearTimeout(retryT);
      if (ws && ws.readyState <= 1) return;
      try { ws = new WebSocket(WS_URL); } catch (e) { retry(); return; }
      ws.onopen = () => {
        backoff = 800; joined.clear(); subs.forEach((h, t) => join(t));
        clearInterval(hbT); hbT = setInterval(() => push("phoenix", "heartbeat", {}), 20000);
      };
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
    // มือถือที่พักหน้าจอจะตัด WebSocket: กลับมาเมื่อไหร่ให้ต่อใหม่ทันที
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
      get ready() { return ready; },
    };
  })();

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
      join() { tone(660, { d: .12, type: "triangle", v: .14 }); tone(990, { t: .08, d: .2, type: "triangle", v: .12 }); },
      drum(i) { noise({ d: .12, v: .12 + i * .02, f: 180 + i * 40 }); tone(90 + i * 6, { d: .14, v: .18 }); },
      place(n) { const base = [0, 784, 659.25, 523.25][n] || 523.25; [1, 1.25, 1.5].forEach((m, i) => tone(base * m, { t: i * .08, d: .6, type: "triangle", v: .14 })); },
      tick() { tone(1500, { d: .025, type: "square", v: .025 }); }
    };
    // เสียงต้องไม่ทำให้เกมสะดุด: ถ้าเบราว์เซอร์เล่นเสียงไม่ได้ ให้เงียบไปเฉยๆ
    Object.keys(api).forEach(k => {
      const d = Object.getOwnPropertyDescriptor(api, k);
      if (typeof d.value === "function") { const fn = d.value; api[k] = (...a) => { try { fn(...a); } catch (e) { /* ไม่มีเสียงก็เล่นต่อได้ */ } }; }
    });
    return api;
  })();
  $("#soundBtn").addEventListener("click", () => { SFX.on = !SFX.on; syncSound(); SFX.tap(); });
  function syncSound() { $("#soundBtn").classList.toggle("muted", !SFX.on); $("#soundBtn").setAttribute("aria-pressed", SFX.on); }
  syncSound();
  addEventListener("pointerdown", () => SFX.unlock(), { once: true });

  // ดาวพื้นหลัง
  const stars = $("#stars");
  for (let i = 0; i < 60; i++) {
    const st = document.createElement("i");
    st.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--s:${1 + Math.random() * 2}px;--d:${2 + Math.random() * 4}s;--delay:-${Math.random() * 6}s`;
    stars.appendChild(st);
  }

  const boxHTML = (val, cls = "") => `<div class="box ${cls}"><span>${val}</span></div>`;
  function judge(guess, ans) {
    const n = ans.length, mark = Array(n).fill(0), left = {};
    for (let i = 0; i < n; i++) { if (guess[i] === ans[i]) mark[i] = 2; else left[ans[i]] = (left[ans[i]] || 0) + 1; }
    for (let i = 0; i < n; i++) if (mark[i] === 0 && left[guess[i]] > 0) { mark[i] = 1; left[guess[i]]--; }
    return { mark, exact: mark.filter(m => m === 2).length, near: mark.filter(m => m === 1).length };
  }
  function buildPad(el, onKey, okLabel) {
    const keys = okLabel ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"]
      : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "del"];
    el.innerHTML = keys.map(k => k === "del" ? `<button type="button" class="key del" data-k="del" aria-label="ลบ">ลบ</button>`
      : k === "ok" ? `<button type="button" class="key ok" data-k="ok">${okLabel}</button>`
      : `<button type="button" class="key" data-k="${k}">${k}</button>`).join("");
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-k]"); if (!b || b.disabled) return;
      const k = b.dataset.k;
      if (k === "del") SFX.del(); else if (k !== "ok") SFX.key();
      onKey(k); b.blur();
    });
  }
  const show = id => { $$(".screen").forEach(s => { s.hidden = s.id !== id; }); scrollTo(0, 0); };
  const AV = ["#ffd98a", "#5ee7ff", "#a68bff", "#ff8fb8", "#8ff0c4", "#ffb38a", "#c9b6ff", "#9fdcff"];
  const avColor = name => { let h = 0; for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0; return AV[h % AV.length]; };
  const avHTML = name => `<span class="av" style="background:${avColor(name)}">${esc([...name][0] || "?")}</span>`;

  function setNet(ok, txt) { const n = $("#net"); n.hidden = false; n.classList.toggle("bad", !ok); $("#netTxt").textContent = txt; }

  /* ---------- พลุกระดาษ ---------- */
  function confetti(n = 120, fromSides = false) {
    const fx = $("#fx"), C = ["#ffd98a", "#f5b04a", "#5ee7ff", "#a68bff", "#ffffff", "#ff8fb8"];
    for (let i = 0; i < n; i++) {
      const el = document.createElement("i");
      el.style.cssText = `position:fixed;width:${7 + Math.random() * 5}px;height:${10 + Math.random() * 6}px;border-radius:2px;background:${C[i % C.length]};`;
      fx.appendChild(el);
      let a;
      if (fromSides) {
        const left = i % 2 === 0; el.style.left = (left ? -10 : innerWidth + 10) + "px"; el.style.top = innerHeight * .85 + "px";
        const vx = (left ? 1 : -1) * innerWidth * (.15 + Math.random() * .45), up = innerHeight * (.5 + Math.random() * .4), rot = Math.random() * 900;
        a = el.animate([{ transform: "translate(0,0)" }, { transform: `translate(${vx * .7}px,${-up}px) rotate(${rot / 2}deg)`, offset: .45 },
          { transform: `translate(${vx}px,${innerHeight * .2}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 2000 + Math.random() * 1000, delay: Math.random() * 300, easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" });
      } else {
        el.style.left = Math.random() * 100 + "vw"; el.style.top = "-20px";
        a = el.animate([{ transform: "translate(0,0)" }, { transform: `translate(${(Math.random() - .5) * 200}px,${innerHeight + 40}px) rotate(${Math.random() * 720}deg)` }],
          { duration: 2400 + Math.random() * 1800, delay: Math.random() * 600, easing: "cubic-bezier(.3,.6,.5,1)", fill: "backwards" });
      }
      a.onfinish = () => el.remove();
    }
  }

  if (IS_HOST) host(); else student();

  /* ============================================================
     จอครู
     ============================================================ */
  function host() {
    $("#backLink").href = "./";
    const DEFAULTS = { digits: 4, maxGuess: 20, fullScore: 20, fullWithin: 5, hint: "summary", repeat: 0 };
    let cfg = { ...DEFAULTS };
    try { cfg = { ...DEFAULTS, ...JSON.parse(localStorage.getItem("kp-mind-cfg") || "{}") }; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
    const saveCfg = () => { try { localStorage.setItem("kp-mind-cfg", JSON.stringify(cfg)); } catch (e) { /* ข้าม */ } };

    const players = new Map(); // cid -> {cid,name,seen,online,guesses:[],solvedAt,out,last}
    let phase = "lobby", secret = "", startAt = 0, ranking = [], clockT = 0, code = "", roundId = 0;

    show("hLobby");

    /* ----- เปิดห้อง ----- */
    let opened = false;
    function openRoom() {
      code = String(100000 + Math.floor(Math.random() * 900000));
      $("#roomCode").textContent = code;
      if (!("WebSocket" in window) || !window.fetch) { $("#hostErr").textContent = "เบราว์เซอร์นี้ใช้โหมดปาร์ตี้ไม่ได้ ลองใช้ Chrome หรือ Safari รุ่นใหม่"; return; }
      setNet(false, "กำลังเปิดห้อง…");
      const slow = setTimeout(() => { if (!opened) $("#hostErr").textContent = "เชื่อมต่อช้ากว่าปกติ ตรวจสอบอินเทอร์เน็ตของเครื่องนี้"; }, 10000);
      RT.onState(ok => {
        if (ok) { clearTimeout(slow); $("#hostErr").textContent = ""; setNet(true, "ห้องเปิดแล้ว"); if (!opened) { opened = true; renderJoin(); } }
        else setNet(false, "กำลังเชื่อมใหม่…");
      });
      RT.listen(PREFIX + code + "-up", m => handle(m));
    }
    function joinURL() {
      const u = new URL(location.href); u.search = ""; u.hash = "";
      u.searchParams.set("room", code);
      return u.toString();
    }
    function renderJoin() {
      const url = joinURL();
      $("#joinLink").textContent = url.replace(/^https?:\/\//, "");
      try {
        const q = qrcode(0, "M"); q.addData(url); q.make();
        $("#qr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      } catch (e) { $("#qr").innerHTML = `<span class="qr-wait">สร้าง QR ไม่ได้ ใช้ลิงก์ด้านล่างแทน</span>`; }
    }
    $("#copyLink").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(joinURL()); $("#copyLink").textContent = "คัดลอกแล้ว ✓"; } catch (e) { $("#copyLink").textContent = "คัดลอกไม่ได้"; }
      setTimeout(() => { $("#copyLink").textContent = "คัดลอกลิงก์"; }, 1600);
    });

    /* ----- การเชื่อมต่อของนักเรียน ----- */
    const toCid = (cid, m) => RT.send(PREFIX + code + "-u-" + cid, m);
    const send = (p, m) => toCid(p.cid, m);
    const broadcast = m => RT.send(PREFIX + code + "-all", m);
    let countT = 0;
    const sendCount = () => { if (!countT) countT = setTimeout(() => { countT = 0; broadcast({ t: "count", count: players.size }); }, 700); };
    // ใครเงียบเกิน 25 วินาทีถือว่าหลุด (นักเรียนส่งสัญญาณทุก 8 วินาที)
    setInterval(() => {
      let ch = false;
      players.forEach(p => { const on = Date.now() - p.seen < 25000; if (on !== p.online) { p.online = on; ch = true; } });
      if (ch) { renderPlayers(); if (phase === "play") renderProg(); }
    }, 4000);
    const pubCfg = () => ({ digits: cfg.digits, maxGuess: cfg.maxGuess, hint: cfg.hint, repeat: cfg.repeat });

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
          p = { cid, name, seen: Date.now(), online: true, guesses: [], solvedAt: 0, out: false, last: null };
          players.set(cid, p);
          SFX.join();
        }
        p.seen = Date.now(); p.online = true;
        send(p, { t: "welcome", name: p.name, phase, round: roundId, cfg: pubCfg(), count: players.size, state: stuState(p), end: phase === "podium" ? endMsg(p) : null });
        renderPlayers(); renderProg();
        sendCount();
        return;
      }
      const p = players.get(cid);
      if (!p) { if (m.t === "ping") toCid(cid, { t: "kick", gone: 1 }); return; }
      const wasOff = !p.online;
      p.seen = Date.now(); p.online = true;
      if (wasOff) { renderPlayers(); if (phase === "play") renderProg(); }
      if (m.t === "guess") onGuess(p, String(m.g || ""), +m.n || 0);
      else if (m.t === "ping") sync(p, m);
    }
    // ข้อความอาจหายระหว่างทาง: นักเรียนบอกสถานะตัวเองมากับสัญญาณทุกครั้ง ถ้าไม่ตรงกับจอครูก็ส่งให้ใหม่
    function sync(p, m) {
      const ph = m.ph, round = +m.round || 0;
      if (phase === "lobby" && (ph !== "wait" || round !== roundId)) send(p, { t: "reset", round: roundId, count: players.size, cfg: pubCfg() });
      else if (phase === "play" && (ph === "wait" || round !== roundId)) send(p, { t: "start", round: roundId, cfg: pubCfg(), state: stuState(p) });
      else if (phase === "play" && ph === "play" && (+m.n || 0) < p.guesses.length) send(p, { t: "state", state: stuState(p) });
      else if (phase === "podium" && ph !== "end") send(p, endMsg(p));
    }
    function stuState(p) {
      return { guesses: p.guesses.map(g => ({ g, ...judge(g, secret || "0".repeat(cfg.digits)) })), solved: !!p.solvedAt, out: p.out,
        rank: p.solvedAt ? ranking.indexOf(p.cid) + 1 : 0, time: p.solvedAt ? p.solvedAt - startAt : 0, elapsed: phase === "play" ? Date.now() - startAt : 0 };
    }

    /* ----- รายชื่อในห้องรอ ----- */
    function renderPlayers() {
      const list = [...players.values()];
      $("#pCount").textContent = list.length;
      $("#pHint").textContent = list.length ? "ชื่อจะขึ้นเมื่อมีคนเข้าห้อง" : "รอนักเรียนสแกนเข้าห้อง…";
      const ul = $("#pList"), have = new Set($$("#pList li").map(li => li.dataset.cid));
      ul.innerHTML = list.map(p => `<li data-cid="${esc(p.cid)}" class="${p.online ? "" : "off"}" style="${have.has(p.cid) ? "animation:none" : ""}">${avHTML(p.name)}<span>${esc(p.name)}</span><button class="kick" type="button" data-kick="${esc(p.cid)}" aria-label="เอา ${esc(p.name)} ออก">×</button></li>`).join("");
      checkStart();
    }
    $("#pList").addEventListener("click", e => {
      const b = e.target.closest("[data-kick]"); if (!b) return;
      const p = players.get(b.dataset.kick); if (!p) return;
      send(p, { t: "kick" });
      players.delete(p.cid); renderPlayers(); sendCount();
    });

    /* ----- ตั้งค่า ----- */
    const digitSeg = $("#digitSeg");
    digitSeg.innerHTML = [3, 4, 5, 6, 7].map(n => `<button type="button" role="radio" data-d="${n}">${n} หลัก</button>`).join("");
    function syncCfg() {
      $$("#digitSeg button").forEach(b => b.setAttribute("aria-checked", String(+b.dataset.d === cfg.digits)));
      $$("#hintSeg button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.hint === cfg.hint)));
      $$("#repeatSeg button").forEach(b => b.setAttribute("aria-checked", String(+b.dataset.repeat === +cfg.repeat)));
      $("#maxGuess").value = cfg.maxGuess;
      saveCfg();
    }
    digitSeg.addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b) return; cfg.digits = +b.dataset.d; secret = ""; syncCfg(); renderSecret(); SFX.tap(); });
    $("#hintSeg").addEventListener("click", e => { const b = e.target.closest("[data-hint]"); if (!b) return; cfg.hint = b.dataset.hint; syncCfg(); SFX.tap(); });
    $("#repeatSeg").addEventListener("click", e => { const b = e.target.closest("[data-repeat]"); if (!b) return; cfg.repeat = +b.dataset.repeat; secret = ""; syncCfg(); renderSecret(); SFX.tap(); });
    $(".hset .stepper").addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (!b) return; cfg.maxGuess = Math.max(1, Math.min(50, cfg.maxGuess + +b.dataset.step)); syncCfg(); SFX.tap(); });
    $("#maxGuess").addEventListener("change", e => { cfg.maxGuess = Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 20)); syncCfg(); });
    syncCfg();

    /* ----- รหัสลับ ----- */
    function renderSecret() {
      const cells = [];
      for (let i = 0; i < cfg.digits; i++) cells.push(boxHTML(secret[i] ?? "", i === secret.length ? "cursor" : secret[i] != null ? "filled" : ""));
      $("#secretBoxes").innerHTML = cells.join("");
      checkStart();
    }
    function secretKey(k) {
      if (phase !== "lobby") return;
      if (k === "del") secret = secret.slice(0, -1);
      else if (/^\d$/.test(k) && secret.length < cfg.digits) {
        if (!cfg.repeat && secret.includes(k)) { $("#startNote").textContent = `ตั้งค่าไว้ว่าไม่ให้มีเลขซ้ำ (ใช้ ${k} ไปแล้ว)`; SFX.error(); return; }
        secret += k; if (secret.length === cfg.digits) SFX.lock();
      }
      renderSecret();
    }
    buildPad($("#secretPad"), secretKey, "");
    function randomCode() { let c = ""; while (c.length < cfg.digits) { const d = String((Math.random() * 10) | 0); if (cfg.repeat || !c.includes(d)) c += d; } return c; }
    $("#randomSecret").addEventListener("click", () => { secret = randomCode(); renderSecret(); $$("#secretBoxes .box").forEach((bx, i) => { bx.style.animationDelay = i * 60 + "ms"; bx.classList.add("pop"); }); SFX.lock(); });
    $("#clearSecret").addEventListener("click", () => { secret = ""; renderSecret(); });
    const peek = $("#peek"), sBoxes = $("#secretBoxes");
    peek.addEventListener("pointerdown", e => { e.preventDefault(); sBoxes.classList.add("peeking"); SFX.peek(); });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach(ev => peek.addEventListener(ev, () => sBoxes.classList.remove("peeking")));
    document.addEventListener("keydown", e => {
      if (phase !== "lobby" || e.target.closest("input")) return;
      if (/^\d$/.test(e.key)) { e.preventDefault(); secretKey(e.key); }
      else if (e.key === "Backspace") { e.preventDefault(); secretKey("del"); }
    });
    renderSecret();

    function checkStart() {
      const okP = players.size > 0, okS = secret.length === cfg.digits;
      $("#startBtn").disabled = !(okP && okS);
      $("#startNote").textContent = !okP && !okS ? "ต้องมีผู้เล่นอย่างน้อย 1 คน และตั้งรหัสลับให้ครบ" : !okP ? "รอผู้เล่นเข้าห้องอย่างน้อย 1 คน" : !okS ? `ตั้งรหัสลับให้ครบ ${cfg.digits} หลัก` : `พร้อมแล้ว! ผู้เล่น ${players.size} คน`;
    }

    /* ----- เริ่มเกม ----- */
    $("#startBtn").addEventListener("click", () => {
      if ($("#startBtn").disabled) return;
      phase = "play"; startAt = Date.now(); ranking = []; roundId++;
      players.forEach(p => { p.guesses = []; p.solvedAt = 0; p.out = false; p.last = null; });
      broadcast({ t: "start", round: roundId, cfg: pubCfg() });
      $("#liveSecret").innerHTML = Array.from({ length: cfg.digits }, () => boxHTML("?", "q")).join("");
      renderRace(); renderProg();
      show("hLive"); SFX.start();
      clearInterval(clockT);
      clockT = setInterval(() => { $("#liveClock").textContent = fmt(Date.now() - startAt); }, 250);
    });
    addEventListener("beforeunload", e => { if (phase === "play" || players.size) { e.preventDefault(); e.returnValue = ""; } });

    const resMsg = (p, i) => {
      const g = p.guesses[i], r = judge(g, secret), last = i === p.guesses.length - 1;
      const solved = last && !!p.solvedAt, out = last && p.out;
      return { t: "res", g, mark: r.mark, exact: r.exact, near: r.near, n: i + 1, solved, out, rank: solved ? ranking.indexOf(p.cid) + 1 : 0, time: solved ? p.solvedAt - startAt : 0 };
    };
    function onGuess(p, g, n) {
      if (phase !== "play") return;
      // ส่งซ้ำ (คำตอบก่อนหน้าหายระหว่างทาง): ตอบผลเดิมกลับไป ไม่นับเพิ่ม
      if (n && n <= p.guesses.length) { if (p.guesses[n - 1] === g) send(p, resMsg(p, n - 1)); return; }
      if (p.solvedAt || p.out) return;
      if (!new RegExp(`^\\d{${cfg.digits}}$`).test(g)) { send(p, { t: "bad", why: `ใส่ตัวเลขให้ครบ ${cfg.digits} หลัก` }); return; }
      p.guesses.push(g);
      const r = judge(g, secret);
      p.last = r;
      if (g === secret) { p.solvedAt = Date.now(); ranking.push(p.cid); }
      else if (p.guesses.length >= cfg.maxGuess) p.out = true;
      const rank = p.solvedAt ? ranking.length : 0;
      send(p, resMsg(p, p.guesses.length - 1));
      if (p.solvedAt) { renderRace(true); SFX.place(Math.min(rank, 3) || 3); }
      renderProg(p.cid);
      const active = [...players.values()].filter(x => !x.solvedAt && !x.out);
      if (ranking.length >= 3 || !active.length) setTimeout(endGame, 1500);
    }
    function renderRace(fresh) {
      const li = [];
      for (let i = 0; i < 3; i++) {
        const p = players.get(ranking[i]);
        li.push(p ? `<li class="${fresh && i === ranking.length - 1 ? "got" : ""}"><span class="pl">${i + 1}</span><span class="nm">${esc(p.name)}</span><span class="tm">${fmtT(p.solvedAt - startAt)}<br>${p.guesses.length} ครั้ง</span></li>`
          : `<li class="empty"><span class="pl">${i + 1}</span><span class="nm">ยังไม่มีใครทายถูก…</span></li>`);
      }
      $("#raceList").innerHTML = li.join("");
      $("#liveSolved").textContent = ranking.length;
      $("#livePlayers").textContent = players.size;
    }
    function renderProg(bumpCid) {
      if (phase === "lobby") return;
      const list = [...players.values()].sort((a, b) => (b.solvedAt ? 1 : 0) - (a.solvedAt ? 1 : 0) || (a.solvedAt - b.solvedAt) || b.guesses.length - a.guesses.length);
      $("#progList").innerHTML = list.map(p => {
        const st = p.solvedAt ? `<span class="tag ok">ถูก · อันดับ ${ranking.indexOf(p.cid) + 1}</span>` : p.out ? `<span class="tag out">หมดสิทธิ์</span>`
          : p.last ? `<span class="hint">${"<i class='dot full sm'></i>".repeat(p.last.exact)}${"<i class='dot hollow sm'></i>".repeat(p.last.near)}</span>` : "";
        return `<li class="${p.solvedAt ? "solved" : ""} ${p.out ? "out" : ""} ${p.online ? "" : "off"} ${p.cid === bumpCid ? "bump" : ""}">${avHTML(p.name)}<span class="nm">${esc(p.name)}</span>${st}<span class="n">${p.guesses.length}/${cfg.maxGuess}</span></li>`;
      }).join("");
      $("#livePlayers").textContent = players.size;
    }

    /* ----- จบเกมและแท่นรางวัล ----- */
    $("#endBtn").addEventListener("click", () => endGame());
    let lastTop = [];
    const endMsg = p => ({ t: "end", round: roundId, podium: lastTop, secret, rank: p.solvedAt ? ranking.indexOf(p.cid) + 1 : 0 });
    function endGame() {
      if (phase !== "play") return;
      phase = "podium"; clearInterval(clockT);
      const top = ranking.slice(0, 3).map(cid => { const p = players.get(cid); return { name: p.name, time: p.solvedAt - startAt, n: p.guesses.length }; });
      lastTop = top;
      players.forEach(p => send(p, endMsg(p)));
      podium(top);
    }
    function podium(top) {
      show("hPodium");
      $("#podFoot").hidden = true;
      $("#podTitle").textContent = top.length ? "และผู้ชนะคือ…" : "ยังไม่มีใครไขรหัสได้";
      $$(".pod").forEach(el => {
        const i = +el.dataset.place - 1, w = top[i];
        el.classList.remove("rise", "show", "empty");
        el.querySelector(".nm").textContent = w ? w.name : "—";
        el.querySelector(".tm").textContent = w ? `${fmtT(w.time)} · ${w.n} ครั้ง` : "";
        if (!w) el.classList.add("empty");
      });
      $("#podSecret").innerHTML = [...secret].map(d => boxHTML(d, "hit")).join("");
      // กลองรัว แล้วเปิดเผยทีละอันดับ 3 → 2 → 1
      let t = 300;
      for (let i = 0; i < 10; i++) setTimeout(() => SFX.drum(i % 5), t + i * 110);
      t += 1300;
      [3, 2, 1].forEach((place, k) => {
        const el = $(`.pod.p${place}`);
        setTimeout(() => { el.classList.add("rise"); }, t + k * 1500);
        setTimeout(() => {
          el.classList.add("show");
          if (top[place - 1]) { SFX.place(place); if (place === 1) { SFX.win(); confetti(140, true); setTimeout(() => confetti(120), 500); } else confetti(40); }
        }, t + k * 1500 + 600);
      });
      setTimeout(() => { $("#podFoot").hidden = false; $("#podTitle").textContent = top.length ? "ยินดีด้วย!" : "ยังไม่มีใครไขรหัสได้"; }, t + 3 * 1500 + 600);
    }
    $("#toResults").addEventListener("click", () => {
      const list = [...players.values()].sort((a, b) => (b.solvedAt ? 1 : 0) - (a.solvedAt ? 1 : 0) || (a.solvedAt - b.solvedAt) || a.guesses.length - b.guesses.length);
      $("#allList").innerHTML = list.map((p, i) => `<li><span class="r">${p.solvedAt ? ranking.indexOf(p.cid) + 1 : "–"}</span><span class="nm">${esc(p.name)}</span><small>${p.solvedAt ? fmtT(p.solvedAt - startAt) : p.out ? "หมดสิทธิ์" : "ยังไม่ถูก"}</small><small>${p.guesses.length} ครั้ง</small></li>`).join("");
      $("#allRes").hidden = false;
    });
    $("#closeAll").addEventListener("click", () => { $("#allRes").hidden = true; });
    $("#againBtn").addEventListener("click", () => {
      phase = "lobby"; secret = ""; ranking = []; roundId++;
      players.forEach(p => { p.guesses = []; p.solvedAt = 0; p.out = false; p.last = null; });
      // ลบคนที่หลุดไปแล้วออกจากรายชื่อ
      for (const [cid, p] of players) if (!p.online) players.delete(cid);
      broadcast({ t: "reset", round: roundId, count: players.size, cfg: pubCfg() });
      renderSecret(); renderPlayers(); show("hLobby");
    });

    openRoom();
  }

  /* ============================================================
     จอนักเรียน
     ============================================================ */
  function student() {
    $("#backLink").href = "../#games";
    $("#sRoom").textContent = ROOM;
    let cid = "";
    try { cid = sessionStorage.getItem("kp-party-cid") || ""; } catch (e) { /* ข้าม */ }
    if (!cid) { cid = Math.random().toString(36).slice(2) + Date.now().toString(36); try { sessionStorage.setItem("kp-party-cid", cid); } catch (e) { /* ข้าม */ } }
    let savedName = "";
    try { savedName = localStorage.getItem("kp-party-name") || ""; } catch (e) { /* ข้าม */ }
    $("#nameIn").value = savedName;

    let myName = "", cfg = null, cur = "", used = 0, startLocal = 0, clockT = 0, joined = false, done = false;
    let ph = "join", round = 0, helloT = 0, hello = false, helloTries = 0, pending = null, pendT = 0, listening = false;
    const UP = PREFIX + ROOM + "-up";
    const up = m => RT.send(UP, { ...m, cid });
    show("sJoin");

    function listen() {
      if (listening) return;
      listening = true;
      RT.onState(ok => {
        if (ok) { if (joined) { setNet(true, "เชื่อมต่อแล้ว"); ping(); } if (hello) sayHello(); }
        else setNet(false, joined ? "กำลังเชื่อมใหม่…" : "กำลังเชื่อมต่อ…");
      });
      const h = m => onMsg(m);
      RT.listen(PREFIX + ROOM + "-u-" + cid, h);
      RT.listen(PREFIX + ROOM + "-all", h);
      // สัญญาณ "ยังอยู่" ทุก 8 วินาที พร้อมสถานะ ให้จอครูส่งสิ่งที่ตกหล่นมาให้
      setInterval(() => { if (joined && !document.hidden) ping(); }, 8000);
      addEventListener("visibilitychange", () => { if (joined && !document.hidden) setTimeout(ping, 600); });
    }
    const ping = () => RT.ready && up({ t: "ping", ph, round, n: used });
    // ทักครู: ส่งซ้ำทุก 3 วินาทีจนกว่าจะได้คำตอบ
    function sayHello() {
      clearTimeout(helloT);
      if (joined) { hello = false; return; }
      if (helloTries >= 6) {
        hello = false;
        fail(RT.ready ? "ไม่พบห้องนี้ ห้องอาจปิดไปแล้ว ตรวจสอบรหัสห้องกับครู" : "เชื่อมต่อไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่");
        return;
      }
      helloTries++;
      if (RT.ready) up({ t: "hello", name: myName });
      helloT = setTimeout(sayHello, 3000);
    }
    function fail(msg) {
      $("#joinErr").textContent = msg; $("#joinBtn").disabled = false; $("#joinBtn").textContent = "เข้าร่วม";
      setNet(false, "ไม่ได้เชื่อมต่อ");
    }
    function join() {
      const n = $("#nameIn").value.trim().replace(/\s+/g, " ").slice(0, 16);
      if (!n) { $("#joinErr").textContent = "ใส่ชื่อก่อนนะ"; SFX.error(); return; }
      myName = n; try { localStorage.setItem("kp-party-name", n); } catch (e) { /* ข้าม */ }
      $("#joinErr").textContent = ""; $("#joinBtn").disabled = true; $("#joinBtn").textContent = "กำลังเชื่อมต่อ…";
      SFX.tap(); listen(); helloTries = 0; hello = true; sayHello();
    }
    $("#joinBtn").addEventListener("click", join);
    // รีเฟรชหน้าโดยไม่ตั้งใจ: เข้าห้องเดิมให้อัตโนมัติ
    let autoRoom = "";
    try { autoRoom = sessionStorage.getItem("kp-party-room") || ""; } catch (e) { /* ข้าม */ }
    if (autoRoom === ROOM && savedName) setTimeout(join, 100);
    $("#nameIn").addEventListener("keydown", e => { if (e.key === "Enter") join(); });

    const toWait = count => { ph = "wait"; done = false; clearInterval(clockT); stopPending(); $("#waitCount").textContent = `ในห้องมี ${count} คน`; show("sWait"); };
    function onMsg(m) {
      if (!m || typeof m !== "object") return;
      if (m.t === "deny") { if (!joined) { clearTimeout(helloT); hello = false; fail(m.why); } return; }
      if (m.t === "welcome") {
        if (joined) return;
        joined = true; clearTimeout(helloT); hello = false; myName = m.name; cfg = m.cfg; round = m.round || 0;
        setNet(true, "เชื่อมต่อแล้ว");
        $("#joinBtn").disabled = false; $("#joinBtn").textContent = "เข้าร่วม";
        try { sessionStorage.setItem("kp-party-room", ROOM); } catch (e) { /* ข้าม */ }
        $("#meBadge").textContent = [...myName][0] || "?";
        $("#waitHi").textContent = `สวัสดี ${myName}`;
        $("#waitCount").textContent = `ในห้องมี ${m.count} คน`;
        if (m.phase === "play") { ph = "play"; resume(m.state); }
        else if (m.phase === "podium" && m.end) { onEnd(m.end); }
        else { toWait(m.count); SFX.join(); }
        return;
      }
      if (!joined) return;
      if (m.t === "count") { $("#waitCount").textContent = `ในห้องมี ${m.count} คน`; return; }
      if (m.t === "start") {
        if (ph === "play" && m.round === round) return;
        cfg = m.cfg; round = m.round; ph = "play";
        if (m.state) resume(m.state); else startPlay(0, []);
        SFX.start(); return;
      }
      if (m.t === "state") { if (ph === "play" && m.state.guesses.length > used) resume(m.state); return; }
      if (m.t === "res") { onRes(m); return; }
      if (m.t === "bad") { stopPending(); $("#spErr").textContent = m.why; SFX.error(); setPadBusy(false); return; }
      if (m.t === "end") { if (ph !== "end" && m.round === round) onEnd(m); return; }
      if (m.t === "reset") { if (m.cfg) cfg = m.cfg; round = m.round; toWait(m.count); return; }
      if (m.t === "kick") {
        try { sessionStorage.removeItem("kp-party-room"); } catch (e) { /* ข้าม */ }
        joined = false; ph = "join"; clearInterval(clockT); stopPending(); show("sJoin");
        fail(m.gone ? "หลุดออกจากห้อง กด “เข้าร่วม” อีกครั้งได้เลย" : "ครูนำคุณออกจากห้อง");
        return;
      }
    }
    // ส่งคำตอบ: ถ้ายังไม่ได้ผลใน 4 วินาทีให้ส่งซ้ำ (จอครูไม่นับซ้ำ)
    function sendGuess(g) {
      pending = { g, n: used + 1 };
      const go = () => { if (!pending) return; up({ t: "guess", g: pending.g, n: pending.n }); pendT = setTimeout(go, 4000); };
      go();
    }
    function stopPending() { pending = null; clearTimeout(pendT); }

    /* ----- ทาย ----- */
    buildPad($("#spPad"), key, "ทาย");
    document.addEventListener("keydown", e => {
      if ($("#sPlay").hidden || e.target.closest("input")) return;
      if (/^\d$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("del"); else if (e.key === "Enter") key("ok");
    });
    function startPlay(elapsed, hist) {
      done = false; cur = ""; used = hist.length; startLocal = Date.now() - elapsed;
      $("#spMax").textContent = cfg.maxGuess; $("#spUsed").textContent = used;
      $("#spHist").innerHTML = `<p class="small soft center" id="spEmpty">ยังไม่ได้ทาย ลองใส่ตัวเลขแล้วกด “ทาย”</p>`;
      hist.forEach((h, i) => addRow(h.g, h, i + 1, false));
      $("#spErr").textContent = "";
      renderCur(); setPadBusy(false); show("sPlay");
      clearInterval(clockT);
      clockT = setInterval(() => { $("#spClock").textContent = fmt(Date.now() - startLocal); }, 250);
    }
    function resume(st) {
      stopPending();
      if (st.solved || st.out) { clearInterval(clockT); showDone(st.solved, st.rank, st.time); return; }
      startPlay(st.elapsed || 0, st.guesses || []);
    }
    function renderCur() {
      const cells = [];
      for (let i = 0; i < cfg.digits; i++) cells.push(boxHTML(cur[i] ?? "", i === cur.length ? "cursor" : cur[i] != null ? "filled" : ""));
      $("#spBoxes").innerHTML = cells.join("");
      $("#spPad .ok").disabled = cur.length !== cfg.digits;
    }
    let busy = false;
    function setPadBusy(b) { busy = b; $("#spPad").style.opacity = b ? ".6" : ""; }
    function key(k) {
      if (busy || done) return;
      if (k === "del") cur = cur.slice(0, -1);
      else if (k === "ok") {
        if (cur.length !== cfg.digits) { $("#spErr").textContent = `ใส่ให้ครบ ${cfg.digits} หลักก่อนนะ`; SFX.error(); return; }
        if (!RT.ready) { $("#spErr").textContent = "กำลังเชื่อมต่อใหม่ รอสักครู่แล้วกดอีกครั้ง"; SFX.error(); return; }
        sendGuess(cur); setPadBusy(true); SFX.submit(); $("#spErr").textContent = "";
        return;
      } else if (cur.length < cfg.digits) {
        cur += k; renderCur();
        const b = $$("#spBoxes .box")[cur.length - 1]; b && b.classList.add("pop");
        return;
      }
      renderCur();
    }
    function addRow(g, r, n, fresh) {
      const empty = $("#spEmpty"); empty && empty.remove();
      let boxes, hints = "";
      if (cfg.hint === "position") {
        boxes = `<div class="boxes">${[...g].map((d, i) => `<div class="cell">${boxHTML(d)}<span class="mark">${r.mark[i] === 2 ? '<i class="dot full"></i>' : r.mark[i] === 1 ? '<i class="dot hollow"></i>' : ""}</span></div>`).join("")}</div>`;
      } else {
        boxes = `<div class="boxes">${[...g].map(d => boxHTML(d)).join("")}</div>`;
        hints = r.exact + r.near ? `<span class="hint">${"<i class='dot full sm'></i>".repeat(r.exact)}${"<i class='dot hollow sm'></i>".repeat(r.near)}</span>` : `<span class="none-t">ไม่มีเลขที่ถูก</span>`;
      }
      const h = $("#spHist");
      h.insertAdjacentHTML("beforeend", `<div class="hrow ${fresh ? "fresh" : ""}"><span class="k">${n}</span>${boxes}${hints}</div>`);
      h.scrollTop = h.scrollHeight;
    }
    function onRes(m) {
      if (m.n <= used) return; // ผลซ้ำจากการส่งซ้ำ
      if (m.n > used + 1) { ping(); return; } // ตกหล่น: ให้จอครูส่งสถานะทั้งหมดมา
      stopPending();
      used = m.n; $("#spUsed").textContent = used;
      addRow(m.g, m, m.n, true);
      cur = ""; renderCur(); setPadBusy(false);
      if (m.exact) SFX.exact(m.exact); else if (m.near) SFX.near(m.near); else SFX.none();
      if (m.solved) { clearInterval(clockT); setTimeout(() => { SFX.win(); confetti(110, true); showDone(true, m.rank, m.time); }, 500); }
      else if (m.out) { clearInterval(clockT); setTimeout(() => { SFX.lose(); showDone(false); }, 600); }
    }
    function showDone(solved, rank, time) {
      done = true;
      const b = $("#doneBadge");
      b.classList.toggle("lose", !solved);
      b.textContent = solved ? (rank <= 3 ? rank : "✓") : "?";
      $("#doneTitle").textContent = solved ? (rank <= 3 ? `ถูกต้อง! อันดับที่ ${rank}` : "ถูกต้อง!") : "หมดสิทธิ์ทายแล้ว";
      $("#doneText").textContent = solved ? `ไขรหัสได้ใน ${fmtT(time)} (ทาย ${used} ครั้ง)${rank > 3 ? ` · ลำดับที่ ${rank}` : ""}` : `ทายครบ ${cfg.maxGuess} ครั้งแล้ว รอดูเฉลยนะ`;
      $("#doneSecret").hidden = true; $("#doneWait").hidden = false;
      show("sDone");
    }
    function onEnd(m) {
      clearInterval(clockT); done = true; ph = "end"; stopPending();
      const b = $("#doneBadge"), r = m.rank;
      b.classList.toggle("lose", !r);
      b.textContent = r ? (r <= 3 ? r : "✓") : "?";
      $("#doneTitle").textContent = r && r <= 3 ? `คุณได้อันดับที่ ${r}!` : r ? "ไขรหัสได้!" : "จบเกมแล้ว";
      $("#doneText").innerHTML = m.podium.length ? m.podium.map((w, i) => `อันดับ ${i + 1} <b>${esc(w.name)}</b> (${fmtT(w.time)})`).join("<br>") : "รอบนี้ยังไม่มีใครไขรหัสได้";
      $("#doneSecret").innerHTML = [...m.secret].map(d => boxHTML(d, "hit")).join("");
      $("#doneSecret").hidden = false;
      $("#doneWait").hidden = true;
      show("sDone");
      if (r && r <= 3) { SFX.place(r); confetti(120, true); }
    }
  }
})();
