/* ปุ่มลัดของสื่อการสอน ใช้ร่วมกันทุกสื่อ
   แสดง ⌘ บน Mac iPad iPhone และ Ctrl บน Windows กดได้ทั้งสองแบบบนทุกเครื่อง */
(() => {
  "use strict";
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  const mac = /Mac|iPhone|iPad|iPod/i.test(plat) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const MOD = mac ? "⌘" : "Ctrl", SHIFT = mac ? "⇧" : "Shift";
  // ใส่ + เฉพาะหลังปุ่ม Mod และ Shift ส่วน / แปลว่า หรือ
  const fmt = k => { const t = k.split(" "); return t.map((p, i) => p === "/" ? "<b>หรือ</b>" :
    `<kbd>${p.replace("Mod", MOD).replace("Shift", SHIFT)}</kbd>` + ((p === "Mod" || p === "Shift") && t[i + 1] && t[i + 1] !== "/" ? "<i>+</i>" : "")).join(""); };

  const css = `.kp-keys{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:rgba(40,28,56,.32);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .2s;padding:16px}
.kp-keys.on{opacity:1}.kp-keys[hidden]{display:none}
.kp-card{width:min(640px,100%);max-height:calc(100dvh - 32px);overflow:auto;border-radius:24px;background:rgba(255,255,255,.96);box-shadow:0 24px 60px rgba(40,28,56,.28);padding:18px 20px 20px;color:#3d2a4f;font-family:inherit}
.kp-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.kp-head b{font-size:20px}.kp-head small{display:block;font-size:12.5px;color:#8a7097;font-weight:400}
.kp-x{width:36px;height:36px;border-radius:50%;border:0;background:rgba(61,42,79,.08);font-size:22px;line-height:1;color:#3d2a4f;cursor:pointer}
.kp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:4px 22px}
.kp-g h4{margin:12px 0 4px;font-size:13px;color:#ff5e8a;letter-spacing:.02em}
.kp-r{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;min-width:0;padding:5px 0;border-bottom:1px dashed rgba(61,42,79,.1);font-size:14px}
.kp-r span:first-child{flex:1 1 7em}.kp-r span:last-child{display:flex;align-items:center;gap:3px;flex:0 1 auto;flex-wrap:wrap;justify-content:flex-end;margin-left:auto}
.kp-r i{font-style:normal;color:#a893b5;font-size:12px}.kp-r b{font-weight:400;color:#a893b5;font-size:12px;margin:0 3px}
.kp-r kbd{min-width:26px;height:26px;padding:0 7px;border-radius:7px;background:#fff;border:1px solid #e3d6ec;box-shadow:0 2px 0 #e3d6ec;display:inline-grid;place-items:center;font:600 12.5px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#3d2a4f}
.kp-foot{margin-top:12px;font-size:12.5px;color:#8a7097}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  let groups = [], el = null;
  function build() {
    el = document.createElement("div"); el.className = "kp-keys"; el.hidden = true; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "ปุ่มลัด");
    el.innerHTML = `<div class="kp-card"><div class="kp-head"><div><b>ปุ่มลัดคีย์บอร์ด</b><small>${mac ? "บน Mac และ iPad ใช้ ⌘ Command" : "บน Windows ใช้ Ctrl"} ปุ่มตัวอักษรใช้ได้ทั้งแป้นไทยและอังกฤษ</small></div><button class="kp-x" aria-label="ปิด">×</button></div>
      <div class="kp-grid">${groups.map(([t, rows]) => `<div class="kp-g"><h4>${t}</h4>${rows.map(([k, d]) => `<div class="kp-r"><span>${d}</span><span>${fmt(k)}</span></div>`).join("")}</div>`).join("")}</div>
      <p class="kp-foot">กด <b>?</b> เพื่อเปิดหรือปิดหน้านี้ ปุ่มลัดไม่ทำงานระหว่างพิมพ์ในช่องตัวเลขหรือช่องชื่อ</p></div>`;
    document.body.appendChild(el);
    el.addEventListener("pointerdown", e => { if (e.target === el || e.target.closest(".kp-x")) close(); });
  }
  function open() { if (!el) build(); el.hidden = false; requestAnimationFrame(() => el.classList.add("on")); }
  function close() { if (!el || el.hidden) return; el.classList.remove("on"); setTimeout(() => { el.hidden = true; }, 200); }
  const isOpen = () => !!el && !el.hidden;
  const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "range" || a.isContentEditable); };

  addEventListener("keydown", e => {
    if (isOpen() && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (!typing() && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "?" || (e.code === "Slash" && e.shiftKey))) { e.preventDefault(); e.stopImmediatePropagation(); isOpen() ? close() : open(); }
  }, true);

  window.KPKeys = { mac, MOD, open, close, isOpen, typing, fmt, init(g) { groups = g; if (el) { el.remove(); el = null; } },
    mod: e => e.metaKey || e.ctrlKey,   // รับทั้ง ⌘ และ Ctrl เผื่อใช้คีย์บอร์ด Windows กับ Mac
    plain: e => !e.metaKey && !e.ctrlKey && !e.altKey };
})();
