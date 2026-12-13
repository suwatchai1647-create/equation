/* คณิตคิดเลขเร็ว: ตัวแก้โจทย์และตัวสร้างโจทย์
   ใช้ตัวเลขทุกตัว ตัวละ 1 ครั้ง กับเครื่องหมายที่เปิดไว้ ให้ได้ผลลัพธ์ตามโจทย์
   ผลระหว่างทางเป็นจำนวนเต็มไม่ติดลบเสมอ (หารลงตัวเท่านั้น) เด็กคิดตามได้ง่าย */
(() => {
  "use strict";
  const LIMIT = 200000;                       // ค่าระหว่างทางสูงสุด
  const COST = { "+": 1, "-": 1.1, "*": 1.3, "/": 1.6, "^": 2.6, "r": 2.6, "!": 3 };
  const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
  const FACT = { 3: 6, 4: 24, 5: 120, 6: 720, 7: 5040 };
  const SQ = new Map(); for (let i = 2; i * i <= LIMIT; i++) SQ.set(i * i, i);

  const leaf = v => ({ v, k: "n", c: 0 });
  const bin = (op, a, b, v) => ({ v, k: "b", op, a, b, c: a.c + b.c + COST[op] });
  const una = (op, a, v) => ({ v, k: "u", op, a, c: a.c + COST[op] });

  function put(map, node) { const o = map.get(node.v); if (!o || node.c < o.c) map.set(node.v, node); }
  function unary(map, node, ops) {
    put(map, node);
    if (node.k === "u") return;              // ไม่ซ้อนเครื่องหมายเดี่ยวหลายชั้น
    if (ops.r && SQ.has(node.v)) put(map, una("r", node, SQ.get(node.v)));
    if (ops["!"] && FACT[node.v]) put(map, una("!", node, FACT[node.v]));
  }
  function pow(a, b) { if (a < 2 || b < 2 || b > 6) return -1; const p = Math.pow(a, b); return p <= LIMIT ? p : -1; }

  function combine(map, A, B, ops) {
    for (const x of A.values()) for (const y of B.values()) {
      const a = x.v, b = y.v;
      if (ops["+"] && a + b <= LIMIT) unary(map, bin("+", x, y, a + b), ops);
      if (ops["*"] && a * b <= LIMIT) unary(map, bin("*", x, y, a * b), ops);
      if (ops["-"]) { if (a >= b) unary(map, bin("-", x, y, a - b), ops); else unary(map, bin("-", y, x, b - a), ops); }
      if (ops["/"]) {
        if (b && a % b === 0) unary(map, bin("/", x, y, a / b), ops);
        if (a && a !== b && b % a === 0) unary(map, bin("/", y, x, b / a), ops);
      }
      if (ops["^"]) {
        let p = pow(a, b); if (p >= 0) unary(map, bin("^", x, y, p), ops);
        p = pow(b, a); if (p >= 0) unary(map, bin("^", y, x, p), ops);
      }
    }
  }

  // ผลลัพธ์ทั้งหมดที่ได้จากการใช้ตัวเลข "ทุกตัว" (คืน Map ค่า → วิธีคิดที่ง่ายที่สุด)
  function solveAll(nums, ops) {
    const n = nums.length, full = (1 << n) - 1, maps = new Array(full + 1);
    for (let m = 1; m <= full; m++) {
      const map = new Map();
      if ((m & (m - 1)) === 0) unary(map, leaf(nums[31 - Math.clz32(m)]), ops);
      else for (let a = (m - 1) & m; a > 0; a = (a - 1) & m) { const b = m ^ a; if (a < b) combine(map, maps[a], maps[b], ops); }
      maps[m] = map;
    }
    return { all: maps[full], maps, full };
  }

  // หลายวิธีที่ได้คำตอบ (ต่างกันที่ขั้นสุดท้าย) เรียงจากง่ายไปยาก
  function solutions(nums, ops, target, max = 3) {
    const { all, maps, full } = solveAll(nums, ops), out = new Map();
    const add = nd => { if (nd && nd.v === target) { const s = toText(nd); if (!out.has(s)) out.set(s, nd); } };
    add(all.get(target));
    for (let a = (full - 1) & full; a > 0; a = (a - 1) & full) {
      const b = full ^ a; if (a > b) continue;
      const tmp = new Map(); combine(tmp, maps[a], maps[b], ops);
      // combine เก็บเฉพาะวิธีที่ง่ายสุดต่อค่า จึงลองทุกคู่แบบละเอียดเฉพาะค่าที่ตรงโจทย์
      for (const x of maps[a].values()) for (const y of maps[b].values()) {
        const t = new Map(); combine(t, new Map([[x.v, x]]), new Map([[y.v, y]]), ops); add(t.get(target));
        if (out.size >= 12) break;
      }
      if (out.size >= 12) break;
    }
    return [...out.values()].sort((p, q) => p.c - q.c).slice(0, max);
  }

  /* ---------- แสดงวิธีคิด ---------- */
  const SYM = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const prec = nd => nd.k === "b" ? PREC[nd.op] : 9;
  function wrapL(nd, op) { return prec(nd) < PREC[op] || (op === "^" && nd.k === "b") ? `(${toText(nd)})` : toText(nd); }
  function wrapR(nd, op) { const p = prec(nd); return p < PREC[op] || (p === PREC[op] && (op === "-" || op === "/" || op === "^")) ? `(${toText(nd)})` : toText(nd); }
  function toText(nd) {
    if (nd.k === "n") return String(nd.v);
    if (nd.k === "u") { const s = nd.a.k === "b" ? `(${toText(nd.a)})` : toText(nd.a); return nd.op === "r" ? `√${s}` : `${s}!`; }
    if (nd.op === "^") { const w = x => x.k === "n" ? toText(x) : `(${toText(x)})`; return `${w(nd.a)}^${w(nd.b)}`; }
    return `${wrapL(nd.a, nd.op)} ${SYM[nd.op]} ${wrapR(nd.b, nd.op)}`;
  }
  const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function toHTML(nd) {
    const W = (inner, need) => need ? `<span class="pa">(</span>${inner}<span class="pa">)</span>` : inner;
    if (nd.k === "n") return `<b class="nu">${nd.v}</b>`;
    if (nd.k === "u") {
      const inner = W(toHTML(nd.a), nd.a.k === "b");
      return nd.op === "r" ? `<span class="rt"><span class="rs">√</span><span class="rv">${inner}</span></span>` : `${inner}<i class="op">!</i>`;
    }
    if (nd.op === "^") return `${W(toHTML(nd.a), nd.a.k !== "n")}<sup>${W(toHTML(nd.b), nd.b.k === "b")}</sup>`;
    const l = W(toHTML(nd.a), prec(nd.a) < PREC[nd.op]);
    const pr = prec(nd.b), r = W(toHTML(nd.b), pr < PREC[nd.op] || (pr === PREC[nd.op] && (nd.op === "-" || nd.op === "/")));
    return `${l}<i class="op">${SYM[nd.op]}</i>${r}`;
  }
  // ขั้นตอนทีละบรรทัด (คิดจากในวงเล็บออกมา)
  function steps(nd, out = []) {
    if (nd.k === "n") return out;
    if (nd.k === "u") {
      steps(nd.a, out);
      out.push(nd.op === "r" ? { html: `√${nd.a.v} = <b>${nd.v}</b>`, text: `√${nd.a.v} = ${nd.v}`, note: `ถอดรากที่สองของ ${nd.a.v}` }
        : { html: `${nd.a.v}! = <b>${nd.v}</b>`, text: `${nd.a.v}! = ${nd.v}`, note: `${nd.a.v}! = ${Array.from({ length: nd.a.v }, (_, i) => nd.a.v - i).join(" × ")}` });
      return out;
    }
    steps(nd.a, out); steps(nd.b, out);
    if (nd.op === "^") out.push({ html: `${nd.a.v}<sup>${nd.b.v}</sup> = <b>${nd.v}</b>`, text: `${nd.a.v}^${nd.b.v} = ${nd.v}`, note: `${nd.a.v} คูณกัน ${nd.b.v} ครั้ง` });
    else out.push({ html: `${nd.a.v} ${SYM[nd.op]} ${nd.b.v} = <b>${nd.v}</b>`, text: `${nd.a.v} ${SYM[nd.op]} ${nd.b.v} = ${nd.v}` });
    return out;
  }
  const uses = (nd, s = new Set()) => { if (nd.k !== "n") { s.add(nd.op); nd.a && uses(nd.a, s); nd.b && uses(nd.b, s); } return s; };

  /* ---------- สร้างโจทย์ ---------- */
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function randNums(n) {
    // ตัวเลข 1–9 ไม่ซ้ำกันเกิน 2 ตัว
    const out = [];
    while (out.length < n) { const d = rint(1, 9); if (out.filter(x => x === d).length < 2) out.push(d); }
    return out;
  }
  // digits: จำนวนหลักของผลลัพธ์ (สุ่ม) หรือ target: ผลลัพธ์ที่ครูกำหนด
  const BASIC = new Set(["+", "-", "*", "/"]);
  const basicOnly = nd => [...uses(nd)].every(o => BASIC.has(o));
  function generate({ count, digits, target, ops, avoid = [], ms = 1500 }) {
    const lo = Math.pow(10, digits - 1), hi = Math.pow(10, digits) - 1, until = Date.now() + ms;
    const fancy = ops["^"] || ops.r || ops["!"];
    for (let tries = 0; tries < 400 && Date.now() < until; tries++) {
      const nums = randNums(count), { all } = solveAll(nums, ops);
      if (target != null) {
        const nd = all.get(target);
        if (nd) return { nums, target, best: nd };
        continue;
      }
      let cand = [...all.values()].filter(nd => nd.v >= lo && nd.v <= hi && !avoid.includes(nd.v));
      if (!cand.length) continue;
      // ไม่ยากเกินไป: ส่วนใหญ่ใช้แค่ + − × ÷ บางข้อจึงต้องใช้ยกกำลัง ถอดราก หรือแฟคทอเรียล
      if (fancy) {
        const easyOnes = cand.filter(basicOnly), hard = cand.filter(nd => !basicOnly(nd));
        if (easyOnes.length && (Math.random() < .65 || !hard.length)) cand = easyOnes; else if (hard.length) cand = hard;
      }
      cand.sort((p, q) => p.c - q.c);
      const easy = cand.slice(0, Math.max(1, Math.ceil(cand.length * .5)));
      const pick = easy[rint(0, easy.length - 1)];
      return { nums, target: pick.v, best: pick };
    }
    return null;
  }

  window.QC = { solveAll, solutions, generate, toText, toHTML, steps, uses };
})();
