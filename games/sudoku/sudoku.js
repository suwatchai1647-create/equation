/* ตัวสร้างและตัวแก้ซูโดกุ (ใช้ได้ทั้ง 4×4, 6×6, 9×9)
   - สร้างกระดานเต็มแบบสุ่มด้วยการย้อนรอย (backtracking) และเลือกช่องที่มีตัวเลือกน้อยสุดก่อน
   - เจาะช่องออกทีละช่องโดยให้มีคำตอบเดียวเสมอ
   - ง่าย/ปานกลาง: ต้องแก้ได้ด้วยวิธีพื้นฐาน (ช่องที่เหลือเลขเดียว หรือเลขที่ลงได้ที่เดียว) */
window.Sudoku = (() => {
  "use strict";
  const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // [จำนวนแถวในกล่อง, จำนวนคอลัมน์ในกล่อง]
  const cache = {};
  function geo(n) {
    if (cache[n]) return cache[n];
    const [br, bc] = BOX[n], N2 = n * n;
    const row = [], col = [], box = [], groups = [];
    for (let i = 0; i < N2; i++) {
      const r = (i / n) | 0, c = i % n;
      row.push(r); col.push(c); box.push(((r / br) | 0) * (n / bc) + ((c / bc) | 0));
    }
    for (let g = 0; g < n; g++) {
      groups.push([...Array(N2).keys()].filter(i => row[i] === g));
      groups.push([...Array(N2).keys()].filter(i => col[i] === g));
      groups.push([...Array(N2).keys()].filter(i => box[i] === g));
    }
    const peers = [...Array(N2).keys()].map(i => [...Array(N2).keys()].filter(j => j !== i && (row[j] === row[i] || col[j] === col[i] || box[j] === box[i])));
    return (cache[n] = { n, br, bc, N2, row, col, box, groups, peers, full: (1 << (n + 1)) - 2 });
  }
  const bits = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // นับจำนวนคำตอบ (หยุดเมื่อถึง limit) และคืนคำตอบแรกที่เจอ
  function solve(grid, n, limit = 2, random = false) {
    const G = geo(n), g = grid.slice(), R = Array(n).fill(0), C = Array(n).fill(0), B = Array(n).fill(0);
    for (let i = 0; i < G.N2; i++) if (g[i]) {
      const m = 1 << g[i];
      if ((R[G.row[i]] | C[G.col[i]] | B[G.box[i]]) & m) return { count: 0, sol: null };
      R[G.row[i]] |= m; C[G.col[i]] |= m; B[G.box[i]] |= m;
    }
    let count = 0, sol = null;
    (function rec() {
      let best = -1, bestM = 0, bestN = 99;
      for (let i = 0; i < G.N2; i++) if (!g[i]) {
        const m = G.full & ~(R[G.row[i]] | C[G.col[i]] | B[G.box[i]]), k = bits(m);
        if (k < bestN) { best = i; bestM = m; bestN = k; if (k <= 1) break; }
      }
      if (best < 0) { count++; if (!sol) sol = g.slice(); return; }
      if (!bestN) return;
      let ds = []; for (let d = 1; d <= n; d++) if (bestM & (1 << d)) ds.push(d);
      if (random) shuffle(ds);
      for (const d of ds) {
        const m = 1 << d, r = G.row[best], c = G.col[best], b = G.box[best];
        g[best] = d; R[r] |= m; C[c] |= m; B[b] |= m;
        rec();
        g[best] = 0; R[r] &= ~m; C[c] &= ~m; B[b] &= ~m;
        if (count >= limit) return;
      }
    })();
    return { count, sol };
  }

  // แก้ด้วยวิธีพื้นฐานเท่านั้น: ได้ครบทุกช่องหรือไม่
  function easySolvable(grid, n) {
    const G = geo(n), g = grid.slice();
    const cand = i => { let m = G.full; for (const p of G.peers[i]) if (g[p]) m &= ~(1 << g[p]); return m; };
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < G.N2; i++) if (!g[i]) {
        const m = cand(i);
        if (!m) return false;
        if (bits(m) === 1) { g[i] = Math.log2(m); changed = true; }
      }
      for (const grp of G.groups) for (let d = 1; d <= n; d++) {
        if (grp.some(i => g[i] === d)) continue;
        const spots = grp.filter(i => !g[i] && cand(i) & (1 << d));
        if (spots.length === 1) { g[spots[0]] = d; changed = true; }
        else if (!spots.length) return false;
      }
    }
    return g.every(Boolean);
  }

  // จำนวนช่องโจทย์ที่ตั้งเป้าไว้ (ยิ่งน้อยยิ่งยาก)
  const TARGET = {
    4: { easy: 9, medium: 7, hard: 6, expert: 4 },
    6: { easy: 20, medium: 16, hard: 13, expert: 10 },
    9: { easy: 40, medium: 32, hard: 27, expert: 21 }
  };
  function generate(n, level) {
    if (level !== "hard" && level !== "expert") return make(n, level);
    // ยาก/เชี่ยวชาญ: ลองหลายกระดาน เลือกอันที่วิธีพื้นฐานแก้ไม่ได้ และช่องโจทย์น้อยที่สุด
    let best = null;
    for (let k = 0; k < 6; k++) {
      const p = make(n, level), hardEnough = !easySolvable(p.puzzle, n);
      const score = (hardEnough ? 0 : 100) + p.givens;
      if (!best || score < best.score) best = { ...p, score };
      if (hardEnough && (level === "hard" || p.givens <= TARGET[n][level] + 1)) break;
    }
    delete best.score;
    return best;
  }
  function make(n, level) {
    const G = geo(n), sol = solve(Array(G.N2).fill(0), n, 1, true).sol;
    const puz = sol.slice(), target = TARGET[n][level], easyOnly = level === "easy" || level === "medium";
    let givens = G.N2;
    for (const i of shuffle([...Array(G.N2).keys()])) {
      if (givens <= target) break;
      const v = puz[i]; puz[i] = 0;
      const ok = easyOnly ? easySolvable(puz, n) : solve(puz, n, 2).count === 1;
      if (ok) givens--; else puz[i] = v;
    }
    return { n, level, puzzle: puz, solution: sol, givens };
  }
  return { generate, solve, geo, easySolvable };
})();
