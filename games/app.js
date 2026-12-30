/* ป้าย ใหม่ แสดง 7 วันนับจากวันที่เพิ่ม (ช่อง added รูปแบบ ปปปป-ดด-วว ตามเวลาประเทศไทย) */
function isFresh(x) {
  if (!x || !x.added) return false;
  const t = Date.parse(x.added + "T00:00:00+07:00");
  return !isNaN(t) && Date.now() < t + 7 * 864e5;
}
/* คลังสื่อเกมคณิต — การทำงานของหน้าเว็บ */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = false;  // ให้เว็บขยับเสมอ แม้เครื่องจะเปิด “ลดการเคลื่อนไหว” ไว้
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const GAMES = window.GAMES || [], MODES = window.MODES || {}, TOPICS = window.TOPICS || {}, LEVELS = window.LEVELS || {};

  /* ---------- มาสคอต: คัดลอกลงแต่ละจุด เพื่อให้ขยับแยกกันได้ ---------- */
  ["#mascot", "#mascot2"].forEach(id => {
    const sym = $(id);
    $$(`svg > use[href='${id}']`).forEach(u => {
      const svg = u.parentNode;
      svg.setAttribute("viewBox", sym.getAttribute("viewBox"));
      svg.innerHTML = sym.innerHTML;
    });
  });
  $(".mascot").classList.add("m-anim");  // หน้าแรก: ขยับตลอด
  // หน้าเลือกเกม: อยู่นิ่ง ขยับเฉพาะตอนเอาเมาส์ไปใกล้ (เล่นจนจบรอบแล้วค่อยหยุด ไม่สะดุด)
  [["#games .logo", ".logo-icon"], ["#games .hero", ".hero-mascot"], ["#empty", ".empty-mascot"],
   ["#media .logo", ".logo-icon"], ["#media .hero", ".hero-mascot"], ["#mEmpty", ".empty-mascot"]].forEach(([zone, sel]) => {
    const area = $(zone), svg = $(sel, area);
    let leaving = false;
    area.addEventListener("pointerenter", () => { leaving = false; svg.classList.add("m-anim"); });
    area.addEventListener("pointerleave", () => { leaving = true; });
    svg.addEventListener("animationiteration", e => {
      if (leaving && e.animationName === "mHop") { svg.classList.remove("m-anim"); leaving = false; }
    });
  });

  /* ---------- พื้นหลังมีชีวิต ---------- */
  const small = innerWidth < 640;
  const PAL = {
    violet: ["#cfc3ff", "#8f74ff"], pink: ["#ffc6e0", "#ff72b2"], sky: ["#bfe6ff", "#4fa8ff"],
    mint: ["#bdf5dc", "#33c98f"], peach: ["#ffe1b8", "#ff9a45"], lemon: ["#fff3a6", "#ffc928"]
  };
  const SHAPES = {
    circle: '<circle cx="50" cy="52" r="40"/>',
    square: '<rect x="12" y="14" width="76" height="76" rx="26"/>',
    triangle: '<path d="M50 16 86 82H14Z" stroke-width="16" stroke-linejoin="round"/>',
    star: '<path d="m50 10 11.5 24.5 26.5 3.2-19.6 18.3 5.2 26.3L50 69.2 26.4 82.3l5.2-26.3L12 37.7l26.5-3.2Z" stroke-width="9" stroke-linejoin="round"/>',
    heart: '<path d="M50 88S12 66 12 38a20 20 0 0 1 38-9 20 20 0 0 1 38 9c0 28-38 50-38 50Z" stroke-width="4" stroke-linejoin="round"/>'
  };
  // ใบหน้าเล็กๆ ปรับตำแหน่งตามรูปทรง
  const FACE_Y = { circle: 56, square: 56, triangle: 64, star: 52, heart: 50 };
  let uid = 0;
  function friendSVG(shape, pal, sym) {
    const [a, b] = PAL[pal], id = "fg" + (uid++), y = FACE_Y[shape];
    const body = SHAPES[shape].replace(/^<(\w+)/, `<$1 fill="url(#${id})" stroke="url(#${id})"`);
    return `<svg viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
      ${body}
      <ellipse cx="34" cy="${y - 22}" rx="12" ry="6" fill="#fff" opacity=".55" transform="rotate(-24 34 ${y - 22})"/>
      <ellipse cx="${36}" cy="${y + 9}" rx="6" ry="3.4" fill="#ff6fa8" opacity=".45"/><ellipse cx="64" cy="${y + 9}" rx="6" ry="3.4" fill="#ff6fa8" opacity=".45"/>
      <g class="f-eyes"><ellipse cx="41" cy="${y}" rx="4" ry="5" fill="#3a2f6b"/><ellipse cx="59" cy="${y}" rx="4" ry="5" fill="#3a2f6b"/>
      <circle cx="42.4" cy="${y - 2}" r="1.6" fill="#fff"/><circle cx="60.4" cy="${y - 2}" r="1.6" fill="#fff"/></g>
      <path d="M46 ${y + 9}q4 4 8 0" stroke="#3a2f6b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </svg>`;
  }
  // ซ้าย–ขวาวางตำแหน่งสะท้อนกันเพื่อความสมดุล  [x%, y%, ขนาด, รูปทรง, สี, สัญลักษณ์, ความลึก]
  const LEFT = [[9, 17, 84, "circle", "violet", "+", 26], [23, 42, 56, "triangle", "peach", "÷", 14], [8, 64, 74, "square", "sky", "=", 22], [27, 86, 52, "heart", "pink", "%", 12], [31, 9, 46, "star", "lemon", "½", 10]];
  const RIGHT = [["square", "pink", "×"], ["star", "lemon", "√"], ["circle", "mint", "−"], ["triangle", "sky", "π"], ["heart", "violet", "∞"]];
  const friendBox = $("#friends");
  LEFT.forEach(([x, y, z, shape, pal, sym, dp], i) => {  // eslint-disable-line prefer-const
    if (small && (i === 1 || i === 3 || i === 4)) return;  // จอเล็กใช้น้อยลง
    const zz = small ? Math.round(z * .7) : z;
    if (small) y = [8, 0, 87, 0][i];  // จอเล็ก: วางไว้แถบบนและล่าง ไม่ซ้อนหลังปุ่ม
    [[x, y, shape, pal, sym], [100 - x, y + (i % 2 ? 5 : -4), ...RIGHT[i]]].forEach(([fx, fy, sh, pl, sy], side) => {
      const f = document.createElement("div");
      f.className = "friend";
      f.dataset.pal = pl;
      f.style.cssText = `--x:${fx}%;--y:${fy}%;--z:${zz}px;--dp:${side ? -dp : dp};--c:${PAL[pl][1]};--d:${3.2 + (i % 3) * .8}s;--delay:-${i * .9 + side * 1.7}s;--r0:${side ? 8 : -8}deg;--r1:${side ? -6 : 6}deg;--bl:${4 + i % 3}s`;
      f.innerHTML = `<div class="f-in">${friendSVG(sh, pl, sy)}</div>`;
      friendBox.appendChild(f);
    });
  });
  [[17, 28, 20, "#ffb14d"], [83, 32, 16, "#8f74ff"], [36, 70, 14, "#ff72b2"], [64, 68, 18, "#4fa8ff"], [50, 6, 16, "#ff72b2"], [14, 90, 14, "#8f74ff"], [86, 88, 16, "#33c98f"], [40, 22, 12, "#ffc928"], [60, 24, 12, "#33c98f"]]
    .forEach(([x, y, z, c], i) => friendBox.insertAdjacentHTML("beforeend",
      `<svg class="spark" style="left:${x}%;top:${y}%;--z:${z}px;--c:${c};--d:${2.4 + i % 3}s;--delay:-${i * .6}s"><use href="#i-sparkle"/></svg>`));

  // เมฆนุ่มๆ หลายระดับความลึก: ไกล = เล็ก จาง เบลอ ช้า / ใกล้ = ใหญ่ ชัด เร็วขึ้น
  const cloudBox = $("#clouds");
  const CLOUDS = [
    // [y%, กว้าง, วินาทีต่อรอบ, เริ่มที่, เบลอ px, ความทึบ, หน้ายิ้ม]
    [12, 110, 150, -20, 5, .4], [31, 95, 170, -95, 6, .35], [47, 120, 160, -60, 5, .38],
    [20, 170, 110, -55, 2.4, .65], [58, 150, 120, -15, 2.4, .6],
    [8, 140, 125, -80, 2.4, .62], [74, 130, 140, -40, 3, .5],
    [4, 230, 80, -32, .6, .92, true], [40, 200, 90, -70, .8, .85], [68, 180, 95, -10, 1, .8]
  ];
  CLOUDS.forEach(([y, w, d, delay, bl, o, face], k) => {
    if (small && y > 12) return;  // จอเล็ก: เมฆเฉพาะขอบบน
    const id = "cg" + k;
    cloudBox.insertAdjacentHTML("beforeend", `<div class="cloud" style="--y:${y}%;--w:${small ? w * .6 : w}px;--d:${d}s;--delay:${delay}s;--bl:${bl}px;--o:${o}">
      <div class="c-in"><svg viewBox="0 0 200 110">
        <defs>
          <radialGradient id="${id}" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fdfbff"/><stop offset="1" stop-color="#ece6ff"/></radialGradient>
          <radialGradient id="${id}s" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#d9cfff" stop-opacity=".55"/><stop offset="1" stop-color="#d9cfff" stop-opacity="0"/></radialGradient>
        </defs>
        <g fill="url(#${id})">
          <circle cx="62" cy="70" r="30"/><circle cx="96" cy="50" r="38"/><circle cx="136" cy="64" r="30"/>
          <circle cx="160" cy="80" r="20"/><circle cx="36" cy="82" r="20"/><rect x="36" y="70" width="124" height="30" rx="15"/>
        </g>
        <ellipse cx="100" cy="96" rx="64" ry="12" fill="url(#${id}s)"/>
        ${face ? `<g class="c-eyes"><ellipse cx="86" cy="70" rx="3.6" ry="4.6" fill="#3a2f6b"/><ellipse cx="112" cy="70" rx="3.6" ry="4.6" fill="#3a2f6b"/></g>
        <ellipse cx="76" cy="80" rx="7" ry="3.6" fill="#ff8cc2" opacity=".4"/><ellipse cx="122" cy="80" rx="7" ry="3.6" fill="#ff8cc2" opacity=".4"/>
        <path d="M95 79q4 4 8 0" stroke="#3a2f6b" stroke-width="2.6" fill="none" stroke-linecap="round"/>` : ""}
      </svg></div></div>`);
  });

  // คอนเฟตตีลอยขึ้นช้าๆ
  const confBox = $("#confetti"), CC = ["#8f74ff", "#ff72b2", "#4fa8ff", "#33c98f", "#ffa24d", "#ffc928"];
  for (let i = 0; i < (small ? 10 : 20); i++) {
    const c = document.createElement("i");
    const kind = i % 3;
    if (kind === 2) c.className = "ring";
    c.style.cssText = `--x:${(i * 41 + 13) % 100}%;--z:${6 + (i * 5) % 9}px;--c:${CC[i % CC.length]};--br:${kind === 1 ? "3px" : "50%"};--d:${18 + (i * 7) % 16}s;--delay:-${(i * 13) % 30}s`;
    confBox.appendChild(c);
  }

  // ธีมคลังสื่อ: ทะเลกระจก มีฟองอากาศใสลอยขึ้น และแผ่นกระดาษกระจกลอยช้าๆ
  const sea = $("#sea");
  for (let i = 0; i < (small ? 12 : 22); i++) {
    const z = 10 + (i * 7) % 34;
    sea.insertAdjacentHTML("beforeend", `<i class="bub" style="--x:${(i * 37 + 7) % 100}%;--z:${z}px;--d:${14 + (i * 5) % 14}s;--delay:-${(i * 11) % 28}s;--sw:${8 + i % 4 * 6}px"></i>`);
  }
  [[8, 22, 70, -12], [88, 18, 58, 10], [14, 74, 54, 8], [84, 70, 76, -8], [50, 92, 46, 4]].forEach(([x, y, w, r], i) => {
    if (small && i > 2) return;
    sea.insertAdjacentHTML("beforeend", `<div class="msheet" style="--x:${x}%;--y:${y}%;--w:${small ? w * .7 : w}px;--r:${r}deg;--d:${7 + i * 1.3}s;--delay:-${i * 1.7}s"><i></i><i></i><i></i></div>`);
  });

  // เพื่อนๆ ขยับตามเมาส์ (พารัลแลกซ์)
  const backdrop = $("#backdrop");
  if (!reduceMotion && matchMedia("(pointer:fine)").matches) {
    let raf = 0;
    addEventListener("pointermove", e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        backdrop.style.setProperty("--px", ((e.clientX / innerWidth) - .5).toFixed(3));
        backdrop.style.setProperty("--py", ((e.clientY / innerHeight) - .5).toFixed(3));
        raf = 0;
      });
    });
  }

  // แตะพื้นที่ว่าง: สัญลักษณ์คณิตเด้งกระจาย / แตะเพื่อนรูปทรงแล้วมันจะเด้ง
  const fx = $("#fx");
  const POP_SYMS = ["+", "−", "×", "÷", "=", "π", "%", "√"];
  function burst(x, y, colors = CC, n = 10, heart = false) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const el = document.createElement("span");
      el.className = "pop";
      const c = colors[i % colors.length], size = 16 + Math.random() * 16;
      el.style.setProperty("--c", c);
      el.style.setProperty("--s", size + "px");
      if (i % 3 === 0) el.innerHTML = `<svg style="color:${c}"><use href="#${heart && i % 2 === 0 ? "i-heart" : "i-sparkle"}"/></svg>`;
      else el.textContent = POP_SYMS[(Math.random() * POP_SYMS.length) | 0];
      if (heart) el.querySelector("svg")?.setAttribute("fill", c);
      fx.appendChild(el);
      const ang = (Math.PI * 2 * i) / n + Math.random() * .5, dist = 50 + Math.random() * 60;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 30;
      el.animate([
        { transform: `translate(${x - size / 2}px,${y - size / 2}px) scale(.3) rotate(0)`, opacity: 1 },
        { transform: `translate(${x + dx * .8 - size / 2}px,${y + dy * .8 - size / 2}px) scale(1.15) rotate(${dx > 0 ? 25 : -25}deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${x + dx - size / 2}px,${y + dy + 30 - size / 2}px) scale(.8) rotate(${dx > 0 ? 40 : -40}deg)`, opacity: 0 }
      ], { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => el.remove();
    }
  }
  document.addEventListener("click", e => {
    if (e.target.closest("a,button,input,select,label,.glass,.card,.contact,.modal-wrap,.splash,.mascot-wrap,.cta")) return;
    const f = document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest && el.closest(".friend")).find(Boolean);
    if (f) {
      f.classList.remove("boing"); void f.offsetWidth; f.classList.add("boing");
      setTimeout(() => f.classList.remove("boing"), 750);
      burst(e.clientX, e.clientY, [PAL[f.dataset.pal][1], "#ffffff", PAL[f.dataset.pal][0]], 8);
    } else burst(e.clientX, e.clientY);
  });

  // แตะมาสคอต: เด้งดึ๋ง + หัวใจ
  const mascotBtn = $("#mascotBtn");
  mascotBtn.addEventListener("click", () => {
    mascotBtn.classList.remove("poke"); void mascotBtn.offsetWidth; mascotBtn.classList.add("poke");
    const r = mascotBtn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * .35, ["#ff72b2", "#8f74ff", "#ffa24d", "#4fa8ff"], 12, true);
  });

  /* ---------- หน้าโหลด สวัสดี ---------- */
  const splash = $("#splash"), bar = $("#bar");
  let splashDone = false;
  const pageLoaded = new Promise(r => document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }));

  function finishSplash() {
    if (splashDone) return;
    splashDone = true;
    try { sessionStorage.setItem("kp-hello", "1"); } catch (e) {}
    // หลังหน้าสวัสดี ให้ขึ้นหน้าเลือกคลังก่อนเสมอ
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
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
    // รอฟอนต์ให้พร้อมก่อนเริ่มแสดง (ไม่เกิน 1.5 วินาที)
    try { await Promise.race([document.fonts.load('200 150px "kp-thin"', "สวัสดี"), wait(1500)]); } catch (e) {}
    if (splashDone) return;
    splash.classList.add("write");
    await wait(reduceMotion ? 600 : 3300);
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

  /* ---------- ความเร็วพื้นหลัง: หน้าเลือกเกมให้ลอยช้าลง (ค่อยๆ ปรับ ไม่กระโดด) ---------- */
  let bgRate = 1, bgTween = 0;
  function setBackdropSpeed(target) {
    cancelAnimationFrame(bgTween);
    const from = bgRate, t0 = performance.now();
    const step = now => {
      const k = Math.min((now - t0) / 900, 1);
      bgRate = from + (target - from) * (1 - Math.pow(1 - k, 3));
      $("#backdrop").getAnimations({ subtree: true }).forEach(a => { if (!(window.CSSTransition && a instanceof CSSTransition)) a.playbackRate = bgRate; });
      if (k < 1) bgTween = requestAnimationFrame(step);
    };
    bgTween = requestAnimationFrame(step);
  }

  /* ---------- สลับหน้า (หน้าแรก / หน้าเกม) ---------- */
  const home = $("#home"), games = $("#games"), media = $("#media"), gear = $("#gear");
  let current = null;
  function route() {
    if (!splashDone) return;
    const next = location.hash === "#games" ? games : location.hash === "#media" ? media : home;
    gear.hidden = false;
    if (next === current) return;
    const show = () => {
      if (current) { current.hidden = true; current.classList.remove("leaving"); }
      next.hidden = false;
      current = next;
      document.body.classList.toggle("on-games", next !== home);
      document.body.classList.toggle("on-media", next === media);
      setBackdropSpeed(next !== home ? .3 : 1);
      document.title = next === games ? "เลือกเกม · คลังสื่อเกมคณิต" : next === media ? "สื่อการสอน · คลังสื่อเกมคณิต" : "คลังสื่อเกมคณิต";
      scrollTo(0, 0);
      if (next === games) requestAnimationFrame(moveThumb);
      if (next === media) requestAnimationFrame(moveTypeThumb);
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
    const art = /\.(png|jpe?g|webp|svg|gif)(\?.*)?$/i.test(g.icon || "")
      ? `<img class="art" src="${esc(g.icon)}" alt="" loading="lazy">`
      : `<span class="art">${esc(g.icon || "")}</span>`;
    return `<a class="card glass" href="${esc(g.url || g.id + "/")}" data-id="${esc(g.id)}" style="--i:${i}">
      <div class="thumb" style="--c1:${esc(c1)};--c2:${esc(c2)}">
        ${isFresh(g) ? '<span class="new-tag">ใหม่</span>' : ""}
        <button class="fav" type="button" data-fav="${esc(g.id)}" aria-pressed="${isFav}" aria-label="เกมโปรด"><svg><use href="#i-heart"/></svg></button>
        ${art}
        ${g.preview && g.preview.length ? `<button class="pv-btn" type="button" data-preview="${esc(g.id)}" aria-label="ดูตัวอย่างในเกม"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>ตัวอย่าง</button>` : ""}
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
  /* ---------- ป็อปอัพตัวอย่างในเกม (ชี้เมาส์ค้างบนการ์ด / แตะปุ่ม "ตัวอย่าง" บนจอสัมผัส) ---------- */
  const pv = document.createElement("div");
  pv.className = "gpv glass"; pv.hidden = true; pv.setAttribute("role", "dialog"); pv.setAttribute("aria-label", "ตัวอย่างในเกม");
  document.body.appendChild(pv);
  let pvTimer = 0, pvDelay = 0, pvSlide = 0, pvCard = null;
  const canHover = matchMedia("(hover:hover) and (pointer:fine)");
  function pvFill(g, media) {
    pv.innerHTML = `<div class="gpv-head"><b>${media ? "ตัวอย่างสื่อ" : "ตัวอย่างในเกม"}</b><span>${esc(g.title)}</span></div>
      <div class="gpv-stage">${g.preview.map((s, i) => `<img src="${esc(s.img)}" alt="${esc(s.cap)}" class="${i ? "" : "on"}" decoding="async">`).join("")}</div>
      <p class="gpv-cap">${esc(g.preview[0].cap)}</p>
      <div class="gpv-dots">${g.preview.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>`;
    pvSlide = 0;
    clearInterval(pvTimer);
    pvTimer = setInterval(() => pvGo(g, pvSlide + 1), 2200);
  }
  function pvGo(g, n) {
    pvSlide = n % g.preview.length;
    pv.querySelectorAll(".gpv-stage img").forEach((im, i) => im.classList.toggle("on", i === pvSlide));
    pv.querySelectorAll(".gpv-dots i").forEach((d, i) => d.classList.toggle("on", i === pvSlide));
    pv.querySelector(".gpv-cap").textContent = g.preview[pvSlide].cap;
  }
  function pvPlace(card) {
    const r = card.getBoundingClientRect(), w = pv.offsetWidth, h = pv.offsetHeight, gap = 16;
    let x = r.right + gap;
    if (x + w > innerWidth - 12) x = r.left - gap - w;
    if (x < 12) x = Math.max(12, (innerWidth - w) / 2);
    const y = Math.min(Math.max(12, r.top + 10), innerHeight - h - 12);
    pv.style.left = x + "px"; pv.style.top = y + "px";
  }
  function pvShow(card, sheet) {
    const media = !!(card && card.closest("#mGrid"));
    const g = card && (media ? (window.MATERIALS || []) : GAMES).find(x => x.id === card.dataset.id);
    if (!g || !g.preview || !g.preview.length) return;
    pvCard = card;
    pvFill(g, media);
    pv.classList.toggle("media", media);
    pv.setAttribute("aria-label", media ? "ตัวอย่างสื่อ" : "ตัวอย่างในเกม");
    pv.classList.toggle("sheet", !!sheet);
    pv.hidden = false;
    if (sheet) { pv.style.left = ""; pv.style.top = ""; } else pvPlace(card);
    requestAnimationFrame(() => pv.classList.add("show"));
  }
  function pvHide() {
    clearTimeout(pvDelay); clearInterval(pvTimer);
    pvCard = pvPending = null; pv.classList.remove("show"); pv.hidden = true;
  }
  let pvPending = null;
  [grid, $("#mGrid")].forEach(gr => {
    gr.addEventListener("pointermove", e => {
      if (!canHover.matches) return;
      const card = e.target.closest("a.card");
      if (!card || card === pvCard || card === pvPending) return;
      clearTimeout(pvDelay);
      pvPending = card;
      pvDelay = setTimeout(() => { pvPending = null; pvShow(card); }, 380);
    });
    gr.addEventListener("pointerout", e => {
      const card = e.target.closest("a.card");
      if (!card || card.contains(e.relatedTarget)) return;
      pvHide();
    });
  });
  addEventListener("hashchange", pvHide);
  addEventListener("scroll", () => { if (!pv.classList.contains("sheet")) pvHide(); }, { passive: true });
  pv.addEventListener("click", pvHide);
  document.addEventListener("click", e => { if (pvCard && pv.classList.contains("sheet") && !e.target.closest("[data-preview]")) pvHide(); });

  grid.addEventListener("click", e => {
    const pb = e.target.closest("[data-preview]");
    if (pb) { e.preventDefault(); pvShow(pb.closest("a.card"), true); return; }
    const b = e.target.closest("[data-fav]");
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.fav;
    favs.has(id) ? favs.delete(id) : favs.add(id);
    saveFavs();
    toast(favs.has(id) ? "เพิ่มในเกมโปรดแล้ว" : "นำออกจากเกมโปรดแล้ว");
    render();
  });

  /* ---------- หน้าสื่อการสอน ---------- */
  const MATS = window.MATERIALS || [], MTYPES = window.MATERIAL_TYPES || {};
  const ms = { type: "all", topic: "all", level: "all", q: "", favOnly: false };
  let mFavs = new Set();
  try { mFavs = new Set(JSON.parse(localStorage.getItem("kp-mfavs") || "[]")); } catch (e) {}
  const saveMFavs = () => { try { localStorage.setItem("kp-mfavs", JSON.stringify([...mFavs])); } catch (e) {} };

  const tSeg = $("#typeSeg"), tThumb = $("#typeThumb");
  [["all", { label: "ทั้งหมด" }], ...Object.entries(MTYPES)].forEach(([k, t]) => {
    const b = document.createElement("button");
    b.setAttribute("role", "tab"); b.dataset.type = k; b.setAttribute("aria-selected", k === "all");
    b.innerHTML = (k === "all" ? "" : `<i class="dot" style="background:${t.color[1]}"></i>`) + esc(t.label);
    tSeg.appendChild(b);
  });
  function moveTypeThumb() {
    const b = $("[aria-selected=true]", tSeg);
    if (!b || !b.offsetWidth) return;
    tThumb.style.width = b.offsetWidth + "px";
    tThumb.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  $$("button", tSeg).forEach(b => b.addEventListener("click", () => {
    $$("button", tSeg).forEach(x => x.setAttribute("aria-selected", x === b));
    ms.type = b.dataset.type;
    moveTypeThumb();
    b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    renderMedia();
  }));
  addEventListener("resize", moveTypeThumb);

  const mChipBox = $("#mTopicChips");
  Object.entries(TOPICS).forEach(([key, t]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.dataset.topic = key;
    b.setAttribute("aria-pressed", key === "all");
    b.textContent = t.label;
    b.addEventListener("click", () => {
      $$(".chip", mChipBox).forEach(x => x.setAttribute("aria-pressed", x === b));
      ms.topic = key; renderMedia();
    });
    mChipBox.appendChild(b);
  });
  $("#mLevel").addEventListener("change", e => { ms.level = e.target.value; renderMedia(); });
  $("#mq").addEventListener("input", e => { ms.q = e.target.value.trim().toLowerCase(); renderMedia(); });
  const mFavBtn = $("#mFavOnly");
  mFavBtn.addEventListener("click", () => { ms.favOnly = !ms.favOnly; mFavBtn.setAttribute("aria-pressed", ms.favOnly); renderMedia(); });
  $("#mResetFilters").addEventListener("click", () => {
    Object.assign(ms, { type: "all", topic: "all", level: "all", q: "", favOnly: false });
    $("#mq").value = ""; $("#mLevel").value = "all";
    $$("button", tSeg).forEach(x => x.setAttribute("aria-selected", x.dataset.type === "all"));
    $$(".chip", mChipBox).forEach(x => x.setAttribute("aria-pressed", x.dataset.topic === "all"));
    mFavBtn.setAttribute("aria-pressed", false);
    moveTypeThumb(); renderMedia();
  });

  const mGrid = $("#mGrid"), mEmpty = $("#mEmpty");
  function mMatches(m) {
    if (ms.type !== "all" && m.type !== ms.type) return false;
    if (ms.topic !== "all" && m.topic !== ms.topic) return false;
    if (ms.level !== "all" && !(m.levels || []).includes(ms.level)) return false;
    if (ms.favOnly && !mFavs.has(m.id)) return false;
    if (ms.q && !`${m.title} ${m.desc || ""} ${(TOPICS[m.topic] || {}).label || ""} ${(MTYPES[m.type] || {}).label || ""}`.toLowerCase().includes(ms.q)) return false;
    return true;
  }
  function mCard(m, i) {
    const t = MTYPES[m.type] || MTYPES.other || { label: "", icon: "t-other", color: ["#e3dcff", "#b3a6ff"] };
    const [c1, c2] = m.color || t.color;
    const lv = (m.levels || []).map(l => LEVELS[l]).filter(Boolean).join(", ");
    const topic = TOPICS[m.topic];
    const ext = /^https?:/i.test(m.url || "");
    const art = m.cover ? `<img class="art cover" src="${esc(m.cover)}" alt="" loading="lazy">`
      : `<svg class="art t-art" style="color:${esc(c2)}"><use href="#${t.icon}"/></svg>`;
    const newTab = ext || /\.(pdf|pptx?|docx?|xlsx?|jpe?g|png|webp|mp4)(\?.*)?$/i.test(m.url || "");
    return `<a class="card glass m-card" href="${esc(m.url || "#media")}"${newTab ? ' target="_blank" rel="noopener"' : ""} data-id="${esc(m.id)}" style="--i:${i}">
      <div class="thumb" style="--c1:${esc(c1)};--c2:${esc(c2)}">
        ${isFresh(m) ? '<span class="new-tag">ใหม่</span>' : ""}
        <button class="fav" type="button" data-mfav="${esc(m.id)}" aria-pressed="${mFavs.has(m.id)}" aria-label="สื่อโปรด"><svg><use href="#i-heart"/></svg></button>
        ${art}
        <span class="type-tag">${esc(t.label)}</span>
        ${m.preview && m.preview.length ? `<button class="pv-btn" type="button" data-preview="${esc(m.id)}" aria-label="ดูตัวอย่างสื่อ"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>ตัวอย่าง</button>` : ""}
      </div>
      <div class="card-body">
        <h3>${esc(m.title)}</h3>
        <p>${esc(m.desc || "")}</p>
        <div class="tags">${topic ? `<span class="tag">${topic.label}</span>` : ""}${lv ? `<span class="tag">${esc(lv)}</span>` : ""}</div>
        <div class="meta"><span>${icon("i-file")}${esc([m.format, m.pages].filter(Boolean).join(" · ") || "-")}</span><span class="open">${m.type === "tool" ? "เปิดใช้" : ext ? "เปิดลิงก์" : "เปิดดู"}${icon("i-open")}</span></div>
      </div>
    </a>`;
  }
  function renderMedia() {
    const list = MATS.filter(mMatches);
    mGrid.innerHTML = list.map(mCard).join("");
    $("#mStatAll").textContent = MATS.length;
    $("#mStatFav").textContent = MATS.filter(m => mFavs.has(m.id)).length;
    const filtered = ms.type !== "all" || ms.topic !== "all" || ms.level !== "all" || ms.q || ms.favOnly;
    $("#mResultCount").textContent = MATS.length && list.length ? `พบ ${list.length} รายการ` : "";
    mEmpty.hidden = list.length > 0;
    if (!list.length) {
      const none = MATS.length === 0;
      $("#mEmptyTitle").textContent = none ? "สื่อชุดแรกกำลังจะมา!" : ms.favOnly && !mFavs.size ? "ยังไม่มีสื่อโปรด" : "ไม่พบสื่อที่ตรงกับตัวกรอง";
      $("#mEmptyText").textContent = none ? "ตอนนี้ยังไม่มีสื่อในคลัง เร็วๆ นี้ครูจะทยอยเพิ่มใบงาน ใบความรู้ และสไลด์ให้ใช้กันแน่นอน"
        : ms.favOnly && !mFavs.size ? "กดรูปหัวใจบนการ์ดสื่อเพื่อเก็บสื่อที่ชอบไว้ที่นี่" : "ลองเปลี่ยนประเภทสื่อ หัวข้อ หรือระดับชั้นดูนะ";
      $("#mResetFilters").hidden = none || !filtered;
    }
  }
  mGrid.addEventListener("click", e => {
    const pb = e.target.closest("[data-preview]");
    if (pb) { e.preventDefault(); pvShow(pb.closest("a.card"), true); return; }
    const b = e.target.closest("[data-mfav]");
    if (!b) return;
    e.preventDefault();
    const id = b.dataset.mfav;
    mFavs.has(id) ? mFavs.delete(id) : mFavs.add(id);
    saveMFavs();
    toast(mFavs.has(id) ? "เพิ่มในสื่อโปรดแล้ว" : "นำออกจากสื่อโปรดแล้ว");
    renderMedia();
  });

  render();
  renderMedia();
  runSplash();
})();
