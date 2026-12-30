/* บ้านลูกบาศก์: วางและลบลูกบาศก์บนแท่นที่หมุนได้ ดูภาพด้านบน ด้านหน้า ด้านข้าง */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ฟองอากาศพื้นหลัง */
  const bb = $("#bubbles");
  for (let i = 0; i < 14; i++) bb.insertAdjacentHTML("beforeend",
    `<i class="bub" style="--x:${(i * 37 + 9) % 100}%;--z:${10 + (i * 7) % 26}px;--d:${16 + (i * 5) % 14}s;--delay:-${(i * 11) % 28}s"></i>`);

  /* ---------- สถานะ ---------- */
  const COLORS = ["#5fd6b4", "#6cb8ff", "#ff8fb8", "#ffd25c", "#a891ff", "#ffa463"];
  let N = 5;                 // ขนาดแท่น N × N และสูงได้ไม่เกิน N ชั้น
  let cols = [];             // cols[x][z] = รายการสีของลูกบาศก์ในเสานั้น จากล่างขึ้นบน
  let mode = "build", color = COLORS[0];
  const undo = [], redoS = [];
  const H = (x, z) => (x >= 0 && z >= 0 && x < N && z < N) ? cols[x][z].length : 0;
  const filled = (x, y, z) => y >= 0 && y < H(x, z);
  const total = () => cols.reduce((s, c) => s + c.reduce((t, k) => t + k.length, 0), 0);
  function blank(n) { return Array.from({ length: n }, () => Array.from({ length: n }, () => [])); }
  function snapshot() { undo.push(JSON.stringify({ N, cols })); if (undo.length > 60) undo.shift(); redoS.length = 0; $("#undoBtn").disabled = false; }
  function save() { store.set("kp-cube-v1", { N, cols }); }

  const saved = store.get("kp-cube-v1", null);
  if (saved && saved.cols && saved.N >= 3 && saved.N <= 10) { N = saved.N; cols = saved.cols; }
  else {
    cols = blank(N);
    [[1, 2, 2], [2, 2, 1], [2, 1, 1], [3, 1, 1], [2, 3, 1]].forEach(([x, z, h]) => { for (let i = 0; i < h; i++) cols[x][z].push(COLORS[(x + z + i) % 3]); });
  }
  $("#sizeSel").value = N;

  /* ---------- มุมกล้อง ---------- */
  const HOME = { yaw: -32, pitch: 34 };
  let yaw = HOME.yaw, pitch = HOME.pitch, zoom = 1, tween = null;
  const rad = d => d * Math.PI / 180;
  function animTo(y, p) {
    const y0 = yaw, p0 = pitch, t0 = performance.now(), dur = 520;
    tween = now => {
      const k = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      yaw = y0 + (y - y0) * e; pitch = p0 + (p - p0) * e;
      if (k >= 1) tween = null;
    };
    dirty();
  }

  /* ---------- วาดสามมิติ ---------- */
  const cv = $("#cv"), ctx = cv.getContext("2d"), box = $("#box");
  let W = 0, Hh = 0, dpr = 1, scale = 40, cx = 0, cy = 0, polys = [], hover = null, popAt = null, popT = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = box.clientWidth; Hh = box.clientHeight;
    cv.width = W * dpr; cv.height = Hh * dpr;
    dirty();
  }
  addEventListener("resize", resize);

  let cosY, sinY, cosP, sinP;
  function proj(X, Y, Z) {
    const rx = X * cosY - Z * sinY, rz = X * sinY + Z * cosY;
    return [cx + rx * scale, cy - (Y * cosP + rz * sinP) * scale, rz * cosP - Y * sinP];
  }
  // ทิศของหน้าในมุมมอง: ค่าน้อยกว่า 0 แปลว่าหันเข้าหากล้อง
  function facing(nx, ny, nz) { const rz = nx * sinY + nz * cosY; return rz * cosP - ny * sinP; }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    const m = f >= 1 ? (v => v + (255 - v) * (f - 1)) : (v => v * f);
    return `rgb(${m(r) | 0},${m(g) | 0},${m(b) | 0})`;
  }
  const FACES = [
    { n: [0, 1, 0], v: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },
    { n: [0, 0, -1], v: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
    { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
    { n: [1, 0, 0], v: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]] }
  ];
  function lightOf(n) {
    if (n[1] === 1) return 1.12;
    const rx = n[0] * cosY - n[2] * sinY;   // ซ้ายมืดกว่าขวาเล็กน้อย
    return .8 + rx * .1;
  }
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function label(X, Z, txt, col) {
    const [x, y] = proj(X, 0, Z);
    ctx.font = `${Math.max(12, scale * .32)}px cb, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(txt).width + 18, h = Math.max(22, scale * .5);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = col; ctx.fillText(txt, x, y + 1);
  }
  function arrow(Z0, Z1) {
    const a = proj(0, 0, Z0), b = proj(0, 0, Z1);
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, s = Math.max(9, scale * .22);
    ctx.strokeStyle = "#3d8dff"; ctx.lineWidth = Math.max(3, scale * .08); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] - ux * s * .8, b[1] - uy * s * .8); ctx.stroke();
    ctx.fillStyle = "#3d8dff";
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - ux * s * 1.6 - uy * s, b[1] - uy * s * 1.6 + ux * s); ctx.lineTo(b[0] - ux * s * 1.6 + uy * s, b[1] - uy * s * 1.6 - ux * s); ctx.closePath(); ctx.fill();
  }

  function draw() {
    cosY = Math.cos(rad(yaw)); sinY = Math.sin(rad(yaw)); cosP = Math.cos(rad(pitch)); sinP = Math.sin(rad(pitch));
    // ให้แท่นพอดีกรอบเสมอ ไม่ว่าจะหมุนไปมุมไหน
    const R = (N / 2 + .9) * 1.414, Rv = (N / 2 + .6) * 1.414, hm = N * .6, top = 16, bot = 30, Hu = Hh - top - bot;
    scale = Math.min((W - 16) / (2 * R), Hu / (2 * Rv * sinP + hm * cosP)) * zoom;
    cx = W / 2; cy = top + Hu / 2 + (hm * cosP) * scale / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, Hh);
    polys = [];
    const h2 = N / 2;

    // ป้ายทิศ: ถ้าอยู่ด้านหลังวาดก่อนให้แท่นบัง ถ้าอยู่ด้านหน้าวาดทับขอบแท่น
    const signs = [
      { d: proj(0, 0, -h2 - 1)[2], f: () => { arrow(-h2 - 1.25, -h2 - .3); label(0, -h2 - 1.6, "ด้านหน้า", "#2c6fd6"); } },
      { d: proj(h2 + 1, 0, 0)[2], f: () => label(h2 + .95, 0, "ด้านขวา", "#d6467e") }
    ];
    signs.forEach(g => { if (g.d > 0) g.f(); });

    // แท่น: ขอบหนา
    const T = -.32, pad = .14, a = -h2 - pad, b = h2 + pad;
    const slab = [
      { n: [0, 0, -1], q: [[a, T, a], [b, T, a], [b, 0, a], [a, 0, a]] },
      { n: [0, 0, 1], q: [[a, T, b], [b, T, b], [b, 0, b], [a, 0, b]] },
      { n: [-1, 0, 0], q: [[a, T, a], [a, T, b], [a, 0, b], [a, 0, a]] },
      { n: [1, 0, 0], q: [[b, T, a], [b, T, b], [b, 0, b], [b, 0, a]] }
    ];
    slab.forEach(f => { if (facing(...f.n) < 0) poly(f.q.map(p => proj(...p)), shade("#b9dfea", lightOf(f.n) * .95), "rgba(255,255,255,.7)", 1); });
    if (facing(0, 1, 0) < 0) poly([[a, 0, a], [b, 0, a], [b, 0, b], [a, 0, b]].map(p => proj(...p)), "#e9f8fc", "rgba(255,255,255,.9)", 1.5);
    // ช่องบนแท่น
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const X = x - h2, Z = z - h2, g = .05;
      const pts = [[X + g, 0, Z + g], [X + 1 - g, 0, Z + g], [X + 1 - g, 0, Z + 1 - g], [X + g, 0, Z + 1 - g]].map(p => proj(...p));
      const hot = hover && hover.kind === "floor" && hover.x === x && hover.z === z;
      poly(pts, hot ? (mode === "build" ? "#c9f3e6" : "#ffe1ea") : ((x + z) % 2 ? "#d5eef5" : "#ddf3f8"), "rgba(255,255,255,.95)", 1.2);
      polys.push({ pts, kind: "floor", x, z });
    }

    signs.forEach(g => { if (g.d <= 0) g.f(); });

    // ลูกบาศก์: เรียงจากไกลไปใกล้
    const list = [];
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) cols[x][z].forEach((c, y) => {
      list.push({ x, y, z, c, d: proj(x - h2 + .5, y + .5, z - h2 + .5)[2] });
    });
    list.sort((p, q) => q.d - p.d);
    const now = performance.now();
    list.forEach(cb => {
      const X = cb.x - h2, Z = cb.z - h2;
      let s = 1;
      if (popAt && popAt.x === cb.x && popAt.y === cb.y && popAt.z === cb.z) {
        const k = Math.min((now - popT) / 380, 1); s = k >= 1 ? 1 : .55 + .45 * (1 + 1.6 * Math.sin(k * Math.PI) * (1 - k)) ;
        if (k < 1) dirty(); else popAt = null;
      }
      const P = (vx, vy, vz) => proj(X + .5 + (vx - .5) * s, cb.y + .5 + (vy - .5) * s, Z + .5 + (vz - .5) * s);
      FACES.forEach(f => {
        if (facing(...f.n) >= 0) return;
        if (filled(cb.x + f.n[0], cb.y + f.n[1], cb.z + f.n[2]) && s === 1) return;
        const pts = f.v.map(v => P(...v));
        const hot = hover && hover.kind === "face" && hover.x === cb.x && hover.y === cb.y && hover.z === cb.z;
        let fill = shade(cb.c, lightOf(f.n));
        if (hot && mode === "remove") fill = shade("#ff8fa8", lightOf(f.n));
        poly(pts, fill, "rgba(40,80,100,.35)", 1.2);
        if (f.n[1] === 1) { // แสงสะท้อนบนหน้าบน
          const c = P(.5, 1, .5), q = pts.map(p => [c[0] + (p[0] - c[0]) * .55, c[1] + (p[1] - c[1]) * .55]);
          poly(q, "rgba(255,255,255,.18)");
        }
        polys.push({ pts, kind: "face", x: cb.x, y: cb.y, z: cb.z, n: f.n });
      });
    });

    // เงาลูกบาศก์ที่จะวาง
    if (hover && mode === "build") {
      const t = targetOf(hover);
      if (t) {
        const X = t.x - h2, Z = t.z - h2;
        FACES.forEach(f => {
          if (facing(...f.n) >= 0) return;
          poly(f.v.map(v => proj(X + v[0], t.y + v[1], Z + v[2])), "rgba(255,255,255,.35)", shade(color, .8), 2);
        });
      }
    }
  }

  let raf = 0;
  function dirty() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(now) { raf = 0; if (tween) { tween(now); if (tween) dirty(); } draw(); }

  /* ---------- แตะเพื่อวาง/ลบ ลากเพื่อหมุน ---------- */
  function inside(pt, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function hit(x, y) { for (let i = polys.length - 1; i >= 0; i--) if (inside([x, y], polys[i].pts)) return polys[i]; return null; }
  function targetOf(h) {
    let x, z;
    if (h.kind === "floor") { x = h.x; z = h.z; }
    else if (h.n[1] === 1) { x = h.x; z = h.z; }
    else { x = h.x + h.n[0]; z = h.z + h.n[2]; }
    if (x < 0 || z < 0 || x >= N || z >= N || H(x, z) >= N) return null;
    return { x, z, y: H(x, z) };
  }
  function act(h) {
    if (!h) return;
    if (mode === "build") {
      const t = targetOf(h);
      if (!t) { toast(H(h.x, h.z) >= N ? `วางได้สูงสุด ${N} ชั้น` : "วางนอกแท่นไม่ได้"); return; }
      snapshot();
      cols[t.x][t.z].push(color);
      popAt = { x: t.x, y: t.y, z: t.z }; popT = performance.now();
      showLevel(null);
      SFX.put();
    } else {
      if (h.kind !== "face") return;
      snapshot();
      cols[h.x][h.z].pop();
      showLevel(null);
      SFX.off();
    }
    changed();
  }
  let down = null;
  cv.addEventListener("pointerdown", e => {
    cv.setPointerCapture(e.pointerId);
    down = { x: e.clientX, y: e.clientY, yaw, pitch, drag: false };
  });
  cv.addEventListener("pointermove", e => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.drag && Math.hypot(dx, dy) > 6) { down.drag = true; cv.classList.add("dragging"); hover = null; tween = null; }
      if (down.drag) {
        yaw = down.yaw + dx * .45;
        pitch = Math.max(8, Math.min(88, down.pitch + dy * .35));
        dirty();
      }
      return;
    }
    if (e.pointerType === "mouse") {
      const h = hit(px, py);
      const same = (h && hover && h.kind === hover.kind && h.x === hover.x && h.z === hover.z && h.y === hover.y && (h.n || []).join() === (hover.n || []).join());
      if (!same) { hover = h; cv.classList.toggle("pointing", !!h); dirty(); }
    }
  });
  cv.addEventListener("pointerup", e => {
    if (!down) return;
    const wasDrag = down.drag; down = null; cv.classList.remove("dragging");
    if (wasDrag) { hint(false); return; }
    const r = cv.getBoundingClientRect();
    act(hit(e.clientX - r.left, e.clientY - r.top));
  });
  cv.addEventListener("pointerleave", () => { if (!down && hover) { hover = null; dirty(); } });
  cv.addEventListener("pointercancel", () => { down = null; cv.classList.remove("dragging"); });
  function hint(show) { $("#hint").style.opacity = show ? 1 : .55; }

  $("#rotL").onclick = () => animTo(yaw - 90, pitch);
  $("#rotR").onclick = () => animTo(yaw + 90, pitch);
  $("#rotHome").onclick = () => { const k = Math.round((yaw - HOME.yaw) / 360) * 360; zoom = 1; animTo(HOME.yaw + k, HOME.pitch); };
  // แทร็กแพด: ปัดสองนิ้วเพื่อหมุน (ไม่ต้องคลิก) · บีบนิ้วเพื่อซูม · ล้อเมาส์หมุนรอบแท่น
  cv.addEventListener("wheel", e => {
    e.preventDefault();
    tween = null;
    const k = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * k, dy = e.deltaY * k;
    if (e.ctrlKey) zoom = Math.max(.55, Math.min(2.4, zoom * Math.exp(-dy * .01)));
    else if (Math.abs(dx) < 1 && !e.shiftKey && Math.abs(dy) >= 50 && Number.isInteger(dy)) yaw += dy > 0 ? 15 : -15;   // ล้อเมาส์ธรรมดา
    else { yaw -= (e.shiftKey ? dy : dx) * .35; if (!e.shiftKey) pitch = Math.max(8, Math.min(88, pitch + dy * .25)); }
    hover = null;
    dirty();
  }, { passive: false });
  /* ปุ่มลัด ใช้ e.code จึงกดได้ทั้งแป้นไทยและอังกฤษ */
  const K = window.KPKeys;
  if (K) K.init([
    ["ทั่วไป", [["Mod Z", "ย้อนกลับ"], ["Mod Shift Z / Mod Y", "ทำซ้ำ"], ["B", "โหมดวางลูกบาศก์"], ["E", "โหมดลบลูกบาศก์"], ["1 / 6", "เลือกสีที่ 1 ถึง 6"], ["?", "เปิดหน้าปุ่มลัดนี้"]]],
    ["แท่น", [["R", "สุ่มรูป"], ["H", "ซ่อนหรือแสดงรูปสามมิติ"], ["[ / ]", "แท่นเล็กลง ใหญ่ขึ้น"], ["Shift Delete", "ล้างแท่น"]]],
    ["มุมมอง", [["← / →", "หมุนแท่นทีละ 90°"], ["↑ / ↓", "มองจากด้านบนหรือด้านข้าง"], ["+ / −", "ซูมเข้า ซูมออก"], ["0", "มุมเริ่มต้น"]]]
  ]);
  addEventListener("keydown", e => {
    if (K && K.isOpen()) return;
    if ((K && K.typing()) || e.target.closest("select,input")) return;
    if (e.metaKey || e.ctrlKey) {
      if (e.altKey) return;
      if (e.code === "KeyZ") { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
      else if (e.code === "KeyY") { e.preventDefault(); doRedo(); }
      return;
    }
    if (e.altKey) return;
    const c = e.code, click = id => { const b = $(id); if (b && !b.disabled) b.click(); };
    if (e.key === "ArrowLeft") { e.preventDefault(); animTo(yaw - 90, pitch); }
    else if (e.key === "ArrowRight") { e.preventDefault(); animTo(yaw + 90, pitch); }
    else if (e.key === "ArrowUp") { e.preventDefault(); animTo(yaw, Math.min(88, pitch + 25)); }
    else if (e.key === "ArrowDown") { e.preventDefault(); animTo(yaw, Math.max(8, pitch - 25)); }
    else if (c === "KeyB") $("#modeSeg [data-mode=build]").click();
    else if (c === "KeyE") $("#modeSeg [data-mode=remove]").click();
    else if (/^Digit[1-6]$/.test(c) && !e.shiftKey) { const b = $$(".sw")[+c[5] - 1]; if (b) b.click(); }
    else if (c === "KeyR" && !e.shiftKey) click("#randBtn");
    else if (c === "KeyH") click("#hide3d");
    else if (c === "BracketLeft") click("#szDn");
    else if (c === "BracketRight") click("#szUp");
    else if ((e.key === "Delete" || e.key === "Backspace") && e.shiftKey) { e.preventDefault(); click("#clearBtn"); }
    else if (e.key === "+" || e.key === "=" || c === "NumpadAdd") { zoom = Math.min(2.4, zoom * 1.15); dirty(); }
    else if (e.key === "-" || e.key === "−" || c === "NumpadSubtract") { zoom = Math.max(.55, zoom / 1.15); dirty(); }
    else if (c === "Digit0" || c === "Numpad0") click("#rotHome");
  });

  /* ---------- แถบเครื่องมือ ---------- */
  const fine = matchMedia("(pointer:fine)").matches;
  const HINT_BUILD = fine ? "คลิกเพื่อวาง · ลากหรือปัดสองนิ้วบนแทร็กแพดเพื่อหมุน · บีบนิ้วเพื่อซูม" : "แตะช่องหรือลูกบาศก์เพื่อวาง · ลากเพื่อหมุนแท่น";
  const HINT_DEL = fine ? "คลิกลูกบาศก์เพื่อลบ · ลากหรือปัดสองนิ้วเพื่อหมุน" : "แตะลูกบาศก์เพื่อลบ · ลากเพื่อหมุนแท่น";
  $("#hint").textContent = HINT_BUILD;
  $$("#modeSeg button").forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    $$("#modeSeg button").forEach(x => x.setAttribute("aria-selected", x === b));
    $("#hint").textContent = mode === "build" ? HINT_BUILD : HINT_DEL;
    dirty();
  });
  const swBox = $("#swatches");
  COLORS.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "sw"; b.style.setProperty("--c", c); b.setAttribute("aria-label", "สีที่ " + (i + 1)); b.setAttribute("aria-pressed", i === 0);
    b.onclick = () => { color = c; $$(".sw").forEach(x => x.setAttribute("aria-pressed", x === b)); if (mode !== "build") $("#modeSeg [data-mode=build]").click(); };
    swBox.appendChild(b);
  });
  function doRedo() {
    const s = redoS.pop();
    if (!s) return;
    undo.push(JSON.stringify({ N, cols }));
    const o = JSON.parse(s); N = o.N; cols = o.cols; $("#sizeSel").value = N;
    $("#undoBtn").disabled = false;
    changed();
  }
  function doUndo() {
    const s = undo.pop();
    if (!s) return;
    redoS.push(JSON.stringify({ N, cols }));
    const o = JSON.parse(s); N = o.N; cols = o.cols; $("#sizeSel").value = N;
    $("#undoBtn").disabled = !undo.length;
    changed();
  }
  $("#undoBtn").onclick = doUndo;
  $("#undoBtn").disabled = true;
  $("#clearBtn").onclick = () => { if (!total()) return; snapshot(); cols = blank(N); showLevel(null); changed(); toast("ล้างแท่นแล้ว กดย้อนกลับได้"); };
  $("#sizeSel").onchange = e => {
    snapshot();
    const n = +e.target.value, nc = blank(n);
    for (let x = 0; x < Math.min(n, N); x++) for (let z = 0; z < Math.min(n, N); z++) nc[x][z] = cols[x][z].slice(0, n);
    N = n; cols = nc; changed();
  };
  /* ---------- สุ่มรูป: ผสมง่าย ปานกลาง ยาก แบบโจทย์ข้อสอบระดับชาติ ---------- */
  // แผนผังความสูง: แต่ละแถวคือแถวจากด้านหน้าไปด้านหลัง ตัวเลขคือจำนวนลูกบาศก์ที่ซ้อนในช่องนั้น ช่องว่างคือไม่มีลูกบาศก์
  const TEMPLATES = {
    easy: [["21", "1"], ["111", "1"], ["11", "11"], ["121"], ["1", "21"], ["2", "11"], ["111", " 1"], ["12", " 1"], ["11", " 2"], ["211"]],
    mid: [["321"], ["321", "1"], ["12", "23"], ["111", "121"], ["31", "2", "1"], ["2", "212"], ["1", "121", "1"], ["22", "1", "1"], ["123", "1"], ["13", "2", "11"], ["211", "  3"], ["21", "32"]],
    hard: [["4321", "321", "21", "1"], ["31", "242", "13"], ["123", "2 2", "321"], [" 3", "323", " 3"], ["11", "1321", "2"], ["1234", "   3", "   2"], ["232", "1 1", "232"], ["4 2", "313", "2 1"],
      ["221", "342", "1 1"], ["1", "13", "143", "1"], ["3333", "2  2"], ["12", "234", " 41"], ["321", "2 1", "1 2", "  3"]]
  };
  const LV_NAME = { easy: "ง่าย", mid: "ปานกลาง", hard: "ยาก" };
  const LV_RANGE = { easy: [4, 6], mid: [7, 11], hard: [12, 22] };
  let lastLv = [];
  function heightsOf(c) { return c.map(col => col.map(k => k.length)); }
  function countAll(h) { return h.flat().reduce((a, b) => a + b, 0); }
  function hiddenFromFront(h) {   // ลูกบาศก์ที่ถูกเสาด้านหน้าบังมิดเมื่อมองจากด้านหน้า
    let n = 0;
    for (let x = 0; x < h.length; x++) for (let z = 1; z < h.length; z++) {
      let front = 0; for (let k = 0; k < z; k++) front = Math.max(front, h[x][k]);
      n += Math.min(front, h[x][z]);
    }
    return n;
  }
  function connected(h) {
    const n = h.length, seen = new Set(), cells = [];
    for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) if (h[x][z]) cells.push([x, z]);
    if (!cells.length) return false;
    const st = [cells[0]];
    while (st.length) {
      const [x, z] = st.pop(), k = x + "," + z;
      if (seen.has(k)) continue; seen.add(k);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { const a = x + dx, b = z + dz; if (a >= 0 && b >= 0 && a < n && b < n && h[a][b]) st.push([a, b]); });
    }
    return seen.size === cells.length;
  }
  function fromTemplate(rows) {
    // แปลงเป็นตาราง แล้วหมุน 0 ถึง 3 รอบ และสะท้อนแบบสุ่ม
    let g = rows.map(r => [...r].map(ch => ch === " " ? 0 : +ch));
    const w = Math.max(...g.map(r => r.length)); g = g.map(r => r.concat(Array(w - r.length).fill(0)));
    const rot = a => a[0].map((_, i) => a.map(r => r[i]).reverse());
    for (let i = Math.floor(Math.random() * 4); i > 0; i--) g = rot(g);
    if (Math.random() < .5) g = g.map(r => r.slice().reverse());
    const D = g.length, Wd = g[0].length;
    if (D > N || Wd > N || Math.max(...g.flat()) > N) return null;
    const ox = Math.floor((N - Wd) / 2 + (Math.random() - .5) * (N - Wd)), oz = Math.floor((N - D) / 2 + (Math.random() - .5) * (N - D));
    const h = Array.from({ length: N }, () => Array(N).fill(0));
    g.forEach((r, z) => r.forEach((v, x) => { h[Math.max(0, Math.min(N - Wd, ox)) + x][Math.max(0, Math.min(N - D, oz)) + z] = v; }));
    return h;
  }
  function grow(lv) {
    const [lo, hi] = LV_RANGE[lv], want = lo + Math.floor(Math.random() * (hi - lo + 1));
    const area = lv === "easy" ? 3 : lv === "mid" ? 3 : 4, maxH = Math.min(N, lv === "easy" ? 2 : lv === "mid" ? 3 : 4);
    const A = Math.min(N, area), o = Math.floor((N - A) / 2);
    const h = Array.from({ length: N }, () => Array(N).fill(0));
    const m = o + Math.floor(A / 2), cells = [[m, m]]; h[m][m] = 1;
    let put = 1, guard = 0;
    while (put < want && guard++ < 800) {
      const [bx, bz] = cells[Math.floor(Math.random() * cells.length)];
      const up = lv === "easy" ? .15 : lv === "mid" ? .35 : .45;
      const d = Math.random() < up ? [0, 0] : [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
      const x = bx + d[0], z = bz + d[1];
      if (x < o || z < o || x >= o + A || z >= o + A || h[x][z] >= maxH) continue;
      if (!h[x][z]) cells.push([x, z]);
      h[x][z]++; put++;
    }
    return h;
  }
  function okFor(lv, h) {
    if (!h || !connected(h)) return false;
    const t = countAll(h), [lo, hi] = LV_RANGE[lv], tall = Math.max(...h.flat());
    const cap = Math.min(hi, N * N * N);
    if (t < Math.min(lo, cap) || t > cap) return false;
    if (lv === "easy") return tall <= 2;
    if (lv === "mid") return tall >= 2;
    return tall >= 3 && hiddenFromFront(h) >= 1;   // ข้อยาก ต้องมีลูกบาศก์ที่ถูกบังมองไม่เห็น
  }
  function pickLevel() {
    let lv;
    do { const r = Math.random(); lv = r < .3 ? "easy" : r < .65 ? "mid" : "hard"; }
    while (lastLv.length >= 2 && lastLv.every(x => x === lv));   // ไม่ให้ซ้ำระดับเดิม 3 ครั้งติด
    lastLv = [...lastLv.slice(-1), lv];
    return N <= 3 && lv === "hard" ? "mid" : lv;
  }
  $("#randBtn").onclick = () => {
    const lv = pickLevel(), prev = JSON.stringify(heightsOf(cols));
    let h = null;
    for (let i = 0; i < 200 && !h; i++) {
      const cand = Math.random() < .55 ? fromTemplate(TEMPLATES[lv][Math.floor(Math.random() * TEMPLATES[lv].length)]) : grow(lv);
      if (okFor(lv, cand) && JSON.stringify(cand) !== prev) h = cand;
    }
    if (!h) { toast("แท่นเล็กไป ลองขยายขนาดแท่นนะ"); return; }
    snapshot();
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];   // สีเดียวทั้งรูปเหมือนรูปในข้อสอบ
    cols = h.map(col => col.map(v => Array(v).fill(c)));
    showLevel(lv);
    changed(); SFX.put();
    toast(`สุ่มได้รูประดับ${LV_NAME[lv]} ${countAll(h)} ลูก`);
  };
  const lvlEl = $("#lvl");
  function showLevel(lv) {
    if (!lv) { lvlEl.hidden = true; return; }
    lvlEl.hidden = false; lvlEl.dataset.lv = lv; lvlEl.textContent = "ระดับ" + LV_NAME[lv];
  }
  const hide3d = $("#hide3d"), stageCover = $("#stageCover");
  function setHide3d(v) { stageCover.hidden = !v; hide3d.setAttribute("aria-pressed", v); $("span", hide3d).textContent = v ? "แสดงรูปสามมิติ" : "ซ่อนรูปสามมิติ"; }
  hide3d.onclick = () => setHide3d(stageCover.hidden);
  stageCover.onclick = () => setHide3d(false);

  /* ---------- ภาพสองมิติ ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const views = $$(".view");
  views.forEach(v => {
    const num = $(".num", v), hide = $(".hide", v), cover = $(".vcover", v);
    const key = "kp-cube-num-" + v.dataset.view;
    if (num) { num.setAttribute("aria-pressed", store.get(key, false)); num.onclick = () => { const on = num.getAttribute("aria-pressed") !== "true"; num.setAttribute("aria-pressed", on); store.set(key, on); renderViews(); }; }
    const setHide = on => { hide.setAttribute("aria-pressed", on); hide.textContent = on ? "แสดง" : "ซ่อน"; cover.hidden = !on; };
    hide.onclick = () => setHide(cover.hidden);
    cover.onclick = () => setHide(false);
  });
  // ข้อมูลแต่ละภาพ: ตาราง cols × rows, ช่องที่มีลูกบาศก์ และจำนวนในแนวที่มอง
  function viewData(kind) {
    if (kind === "top") {
      const cells = [];
      for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) if (H(x, z)) cells.push({ c: x, r: N - 1 - z, n: H(x, z) });
      return { cols: N, rows: N, cells, bottom: "ด้านหน้า" };
    }
    const cells = [];
    for (let i = 0; i < N; i++) for (let y = 0; y < N; y++) {
      let n = 0;
      for (let j = 0; j < N; j++) n += kind === "side" ? (y < H(j, i) ? 1 : 0) : (y < H(i, j) ? 1 : 0);
      if (n) cells.push({ c: i, r: N - 1 - y, n });
    }
    return { cols: N, rows: N, cells, ground: true, left: kind === "side" ? "หน้า" : "ซ้าย", right: kind === "side" ? "หลัง" : "ขวา" };
  }
  let lastSig = {};
  function renderViews() {
    views.forEach(v => {
      const kind = v.dataset.view, svg = $(".vsvg", v);
      const d = viewData(kind === "frontN" ? "front" : kind);
      const showN = kind === "frontN" || ($(".num", v) && $(".num", v).getAttribute("aria-pressed") === "true");
      const S = 100, pad = 14, w = S * d.cols, h = S * d.rows;
      const lf = Math.max(S * .3, w * .06);
      svg.setAttribute("viewBox", `${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2 + lf * 1.5}`);
      const on = new Map(d.cells.map(c => [c.c + "," + c.r, c.n]));
      const prev = lastSig[kind] || new Set();
      let html = "";
      for (let c = 0; c < d.cols; c++) for (let r = 0; r < d.rows; r++) {
        const k = c + "," + r, n = on.get(k);
        const anim = n && !prev.has(k) ? "" : ' style="animation:none"';
        html += `<rect class="${n ? "on" : "cell"}"${n ? anim : ""} x="${c * S + 3}" y="${r * S + 3}" width="${S - 6}" height="${S - 6}" rx="16"/>`;
        if (n && showN) html += `<text class="n" x="${c * S + S / 2}" y="${r * S + S / 2 + 2}" text-anchor="middle" dominant-baseline="middle" style="font-size:${S * .46}px;stroke-width:${S * .08}px">${n}</text>`;
      }
      if (d.ground) html += `<line class="ground" x1="-6" y1="${h + 1}" x2="${w + 6}" y2="${h + 1}" style="stroke-width:${S * .06}"/>`;
      const fs = Math.max(S * .3, w * .06);
      if (d.bottom) html += `<text class="lbl" x="${w / 2}" y="${h + pad + fs * .95}" text-anchor="middle" style="font-size:${fs}px">${d.bottom}</text>`;
      if (d.left) html += `<text class="lbl" x="0" y="${h + pad + fs * .95}" text-anchor="start" style="font-size:${fs}px">${d.left}</text><text class="lbl" x="${w}" y="${h + pad + fs * .95}" text-anchor="end" style="font-size:${fs}px">${d.right}</text>`;
      svg.innerHTML = html;
      lastSig[kind] = new Set(on.keys());
    });
  }

  function syncSize() {
    $("#szTxt").textContent = `${N} × ${N}`;
    $("#szDn").disabled = N <= 3; $("#szUp").disabled = N >= 10;
  }
  function stepSize(d) {
    const n = Math.max(3, Math.min(10, N + d));
    if (n === N) return;
    const sel = $("#sizeSel"); sel.value = n; sel.dispatchEvent(new Event("change"));
    const v = $(".sz-val"); v.classList.remove("bump"); void v.offsetWidth; v.classList.add("bump");
  }
  $("#szDn").onclick = () => stepSize(-1);
  $("#szUp").onclick = () => stepSize(1);
  function changed() {
    syncSize();
    save(); dirty(); renderViews();
    const t = $("#total"); $("#totalN").textContent = total();
    t.classList.remove("bump"); void t.offsetWidth; t.classList.add("bump");
  }

  /* ---------- เสียง ---------- */
  const SFX = (() => {
    let ac = null;
    const tone = (f, d, type = "sine", v = .12, f2) => {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
        o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
      } catch (e) {}
    };
    return { put: () => tone(520, .14, "triangle", .1, 880), off: () => tone(420, .16, "sine", .09, 200) };
  })();

  /* ---------- toast ---------- */
  let tt;
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 1700); }

  $("#totalN").textContent = total();
  syncSize();
  resize();
  renderViews();
  if (document.fonts) document.fonts.ready.then(dirty);
  window.__cube = { get: () => ({ N, cols, yaw, pitch }), polys: () => polys };
})();
