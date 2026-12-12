/* คลังสื่อเกมคณิต — การทำงานของหน้าเว็บ */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const GAMES = window.GAMES || [], MODES = window.MODES || {}, TOPICS = window.TOPICS || {}, LEVELS = window.LEVELS || {};

  /* ---------- ฟองกระจกลอยบนพื้นหลัง (ซ้าย–ขวาสมมาตรกัน) ---------- */
  const bubbleBox = $("#bubbles");
  // [x%, y%, ขนาด px, สัญลักษณ์, สี, รูปทรง]  ฝั่งขวาสะท้อนจากฝั่งซ้าย
  const LEFT = [
    [9, 16, 70, "+", "#9a88ff", "50%"],
    [22, 40, 46, "π", "#ff8cc2", "16px"],
    [7, 58, 58, "÷", "#5cbcff", "50%"],
    [19, 80, 52, "=", "#4fd2a0", "18px"],
    [30, 10, 40, "½", "#ffab66", "50%"]
  ];
  const RIGHT_SYM = ["×", "√", "−", "%", "x²"];
  const RIGHT_COL = ["#ff8cc2", "#9a88ff", "#ffab66", "#5cbcff", "#4fd2a0"];
  const small = innerWidth < 640;
  const addBubble = ([x, y, z, sym, c, r], i, side) => {
    const b = document.createElement("span");
    b.className = "bubble";
    b.textContent = sym;
    const zz = small ? Math.round(z * .72) : z;
    b.style.cssText = `left:${x}%;top:${y}%;--z:${zz}px;--c:${c};--g:${c}88;--r:${r};--d:${6 + (i % 3) * 1.5}s;--delay:-${i * 1.3 + side}s;--rot0:${side ? 6 : -6}deg;--rot1:${side ? -6 : 6}deg`;
    bubbleBox.appendChild(b);
  };
  LEFT.forEach((b, i) => {
    if (small && (i === 1 || i === 4)) return;  // จอเล็กใช้ฟองน้อยลง ไม่บังเนื้อหา
    addBubble(b, i, 0);
    addBubble([100 - b[0], b[1] + (i % 2 ? 4 : -3), b[2], RIGHT_SYM[i], RIGHT_COL[i], b[5]], i, 1);
  });
  // ประกายดาวเล็กๆ
  [[16, 26, 18, "#ffab66"], [84, 30, 14, "#9a88ff"], [34, 70, 12, "#ff8cc2"], [66, 66, 16, "#5cbcff"], [50, 8, 14, "#ff8cc2"], [12, 92, 12, "#9a88ff"], [88, 90, 14, "#4fd2a0"]]
    .forEach(([x, y, z, c], i) => {
      bubbleBox.insertAdjacentHTML("beforeend", `<svg class="spark" style="left:${x}%;top:${y}%;--z:${z}px;--c:${c};--d:${3 + i % 3}s;--delay:-${i * .7}s"><use href="#i-sparkle"/></svg>`);
    });

  /* ---------- หน้าโหลด สวัสดี ---------- */
  const splash = $("#splash"), bar = $("#bar");
  let splashDone = false;
  const pageLoaded = new Promise(r => document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }));

  function finishSplash() {
    if (splashDone) return;
    splashDone = true;
    try { sessionStorage.setItem("kp-hello", "1"); } catch (e) {}
    bar.style.width = "100%";
    splash.classList.add("out");
    document.body.classList.remove("is-loading");
    route();
    setTimeout(() => splash.remove(), 900);
  }

  async function runSplash() {
    let seen = false;
    try { seen = sessionStorage.getItem("kp-hello") === "1"; } catch (e) {}
    if (seen) { splash.remove(); splashDone = true; document.body.classList.remove("is-loading"); route(); return; }

    $("#skip").addEventListener("click", finishSplash);
    // รอฟอนต์ลายมือให้พร้อมก่อนเริ่มเขียน (ไม่เกิน 1.5 วินาที)
    try { await Promise.race([document.fonts.load('150px "kp-charm"', "สวัสดี"), wait(1500)]); } catch (e) {}
    if (splashDone) return;
    splash.classList.add("write");
    await wait(reduceMotion ? 600 : 3900);
    if (splashDone) return;
    splash.classList.add("fade-hello");
    await wait(450);
    splash.classList.add("show-loading");
    // แถบโหลดค่อยๆ เติม แล้วเต็มเมื่อหน้าโหลดเสร็จ
    let p = 0;
    const tick = setInterval(() => { p = Math.min(p + 6 + Math.random() * 14, 88); bar.style.width = p + "%"; }, 160);
    await Promise.all([pageLoaded, wait(1500)]);
    clearInterval(tick);
    if (splashDone) return;
    bar.style.width = "100%";
    await wait(450);
    finishSplash();
  }

  /* ---------- สลับหน้า (หน้าแรก / หน้าเกม) ---------- */
  const home = $("#home"), games = $("#games"), gear = $("#gear");
  let current = null;
  function route() {
    if (!splashDone) return;
    const next = location.hash === "#games" ? games : home;
    gear.hidden = false;
    if (next === current) return;
    const show = () => {
      if (current) { current.hidden = true; current.classList.remove("leaving"); }
      next.hidden = false;
      current = next;
      document.body.classList.toggle("on-games", next === games);
      document.title = next === games ? "เลือกเกม · คลังสื่อเกมคณิต" : "คลังสื่อเกมคณิต";
      scrollTo(0, 0);
      if (next === games) requestAnimationFrame(moveThumb);
    };
    if (current && !reduceMotion) { current.classList.add("leaving"); setTimeout(show, 300); }
    else show();
  }
  addEventListener("hashchange", route);

  /* ---------- ปุ่มฟันเฟือง ---------- */
  const contact = $("#contact");
  function toggleContact(open = contact.hidden) {
    contact.hidden = !open;
    gear.setAttribute("aria-expanded", open);
  }
  gear.addEventListener("click", e => { e.stopPropagation(); toggleContact(); });
  document.addEventListener("click", e => { if (!contact.hidden && !contact.contains(e.target)) toggleContact(false); });
  $("#copyMail").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("suwatchai1647@gmail.com"); toast("คัดลอกอีเมลแล้ว"); }
    catch (e) { toast("suwatchai1647@gmail.com"); }
  });

  /* ---------- หน้าต่างแนะนำ ---------- */
  const modal = $("#modal"), modalBody = $("#modalBody");
  let lastFocus = null;
  function openModal(name) {
    const tpl = $("#tpl-" + name);
    if (!tpl) return;
    lastFocus = document.activeElement;
    modalBody.replaceChildren(tpl.content.cloneNode(true));
    modal.hidden = false;
    $(".close", modal).focus();
  }
  function closeModal() { modal.hidden = true; lastFocus && lastFocus.focus(); }
  $$("[data-open]").forEach(b => b.addEventListener("click", () => openModal(b.dataset.open)));
  modal.addEventListener("click", e => { if (e.target === modal || e.target.closest("[data-close]")) closeModal(); });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!modal.hidden) closeModal();
    else if (!contact.hidden) toggleContact(false);
  });

  /* ---------- toast ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }

  /* ---------- หน้าเกม: ตัวกรอง ---------- */
  const state = { mode: "all", topic: "all", level: "all", q: "", favOnly: false };
  let favs = new Set();
  try { favs = new Set(JSON.parse(localStorage.getItem("kp-favs") || "[]")); } catch (e) {}
  const saveFavs = () => { try { localStorage.setItem("kp-favs", JSON.stringify([...favs])); } catch (e) {} };

  // แถบเลือกรูปแบบการเล่น (มีกระจกเลื่อนตาม)
  const seg = $("#modeSeg"), thumb = $("#segThumb");
  function moveThumb() {
    const b = $("[aria-selected=true]", seg);
    if (!b || !b.offsetWidth) return;
    thumb.style.width = b.offsetWidth + "px";
    thumb.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  $$("button", seg).forEach(b => b.addEventListener("click", () => {
    $$("button", seg).forEach(x => x.setAttribute("aria-selected", x === b));
    state.mode = b.dataset.mode;
    moveThumb();
    b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    render();
  }));
  addEventListener("resize", moveThumb);

  // ชิปหัวข้อ
  const chipBox = $("#topicChips");
  Object.entries(TOPICS).forEach(([key, t]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.topic = key;
    b.setAttribute("aria-pressed", key === "all");
    b.textContent = t.label;
    b.addEventListener("click", () => {
      $$(".chip", chipBox).forEach(x => x.setAttribute("aria-pressed", x === b));
      state.topic = key;
      render();
    });
    chipBox.appendChild(b);
  });

  $("#level").addEventListener("change", e => { state.level = e.target.value; render(); });
  $("#q").addEventListener("input", e => { state.q = e.target.value.trim().toLowerCase(); render(); });
  const favBtn = $("#favOnly");
  favBtn.addEventListener("click", () => {
    state.favOnly = !state.favOnly;
    favBtn.setAttribute("aria-pressed", state.favOnly);
    render();
  });
  $("#resetFilters").addEventListener("click", () => {
    Object.assign(state, { mode: "all", topic: "all", level: "all", q: "", favOnly: false });
    $("#q").value = "";
    $("#level").value = "all";
    $$("button", seg).forEach(x => x.setAttribute("aria-selected", x.dataset.mode === "all"));
    $$(".chip", chipBox).forEach(x => x.setAttribute("aria-pressed", x.dataset.topic === "all"));
    favBtn.setAttribute("aria-pressed", false);
    moveThumb();
    render();
  });

  /* ---------- หน้าเกม: แสดงการ์ด ---------- */
  const grid = $("#grid"), empty = $("#empty");
  function matches(g) {
    if (state.mode !== "all" && !(g.modes || []).includes(state.mode)) return false;
    if (state.topic !== "all" && g.topic !== state.topic) return false;
    if (state.level !== "all" && !(g.levels || []).includes(state.level)) return false;
    if (state.favOnly && !favs.has(g.id)) return false;
    if (state.q && !`${g.title} ${g.desc || ""} ${(TOPICS[g.topic] || {}).label || ""}`.toLowerCase().includes(state.q)) return false;
    return true;
  }
  const icon = id => `<svg class="ico"><use href="#${id}"/></svg>`;
  function card(g, i) {
    const [c1, c2] = g.color || ["#d6ccff", "#c6e8ff"];
    const modeTags = (g.modes || []).map(m => MODES[m] ? `<span class="tag"><i class="dot m-${m}"></i>${MODES[m].label}</span>` : "").join("");
    const lv = (g.levels || []).map(l => LEVELS[l]).filter(Boolean).join(", ");
    const topic = TOPICS[g.topic];
    const isFav = favs.has(g.id);
    const art = /\.(png|jpe?g|webp|svg|gif)$/i.test(g.icon || "")
      ? `<img class="art" src="${esc(g.icon)}" alt="" loading="lazy">`
      : `<span class="art">${esc(g.icon || "")}</span>`;
    return `<a class="card glass" href="${esc(g.url || g.id + "/")}" style="--i:${i}">
      <div class="thumb" style="--c1:${esc(c1)};--c2:${esc(c2)}">
        ${g.isNew ? '<span class="new-tag">ใหม่</span>' : ""}
        <button class="fav" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav}" aria-label="เกมโปรด"><svg><use href="#i-heart"/></svg></button>
        ${art}
      </div>
      <div class="card-body">
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.desc || "")}</p>
        <div class="tags">${modeTags}${topic ? `<span class="tag">${topic.label}</span>` : ""}${lv ? `<span class="tag">${esc(lv)}</span>` : ""}</div>
        <div class="meta"><span>${icon("i-users")}${esc(g.players || "-")}</span><span>${icon("i-clock")}${esc(g.time || "-")}</span></div>
      </div>
    </a>`;
  }
  function render() {
    const list = GAMES.filter(matches);
    grid.innerHTML = list.map(card).join("");
    $("#statAll").textContent = GAMES.length;
    $("#statFav").textContent = GAMES.filter(g => favs.has(g.id)).length;
    const filtered = state.mode !== "all" || state.topic !== "all" || state.level !== "all" || state.q || state.favOnly;
    $("#resultCount").textContent = GAMES.length && list.length ? `พบ ${list.length} เกม` : "";
    empty.hidden = list.length > 0;
    if (!list.length) {
      const none = GAMES.length === 0;
      $("#emptyTitle").textContent = none ? "เกมแรกกำลังจะมา!" : state.favOnly && !favs.size ? "ยังไม่มีเกมโปรด" : "ไม่พบเกมที่ตรงกับตัวกรอง";
      $("#emptyText").textContent = none ? "ตอนนี้ยังไม่มีเกมในคลัง เร็วๆ นี้จะมีเกมสนุกๆ ให้เลือกเล่นแน่นอน"
        : state.favOnly && !favs.size ? "กดรูปหัวใจบนการ์ดเกมเพื่อเก็บเกมที่ชอบไว้ที่นี่" : "ลองเปลี่ยนรูปแบบการเล่น หัวข้อ หรือระดับชั้นดูนะ";
      $("#resetFilters").hidden = none || !filtered;
    }
  }
  grid.addEventListener("click", e => {
    const b = e.target.closest("[data-fav]");
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.fav;
    favs.has(id) ? favs.delete(id) : favs.add(id);
    saveFavs();
    toast(favs.has(id) ? "เพิ่มในเกมโปรดแล้ว" : "นำออกจากเกมโปรดแล้ว");
    render();
  });

  render();
  runSplash();
})();
