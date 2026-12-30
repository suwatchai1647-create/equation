/* รายชื่อเกมของคลังสื่อเกมคณิต
 *
 * เพิ่มเกมใหม่ 2 ขั้นตอน
 *   1) สร้างโฟลเดอร์ games/<id>/index.html (ตัวเกม)
 *   2) เพิ่มข้อมูลเกมใน GAMES ด้านล่าง เช่น
 *
 *   {
 *     id: "fraction-race",            // ชื่อโฟลเดอร์ของเกม
 *     title: "แข่งเศษส่วน",
 *     desc: "เปรียบเทียบเศษส่วนให้ไวที่สุด",
 *     icon: "🍕",                     // รูปบนการ์ด (อิโมจิหรือ path รูปภาพ เช่น "fraction-race/cover.png")
 *     color: ["#ffb3d1", "#c9b6ff"],  // สีไล่ระดับของการ์ด
 *     modes: ["solo", "duo"],         // solo | duo | group | class
 *     topic: "number",                // ดู TOPICS
 *     levels: ["p-high", "m-low"],    // ดู LEVELS
 *     players: "1–2 คน",
 *     time: "10 นาที",
 *     added: "2026-12-30"           // วันที่เพิ่มเกม ป้าย ใหม่ จะขึ้น 7 วันนับจากวันนี้
 *   }
 */
window.MODES = {
  solo:  { label: "เล่นเดี่ยว" },
  duo:   { label: "เล่นคู่" },
  group: { label: "เล่นกลุ่ม" },
  class: { label: "ทั้งห้อง" }
};

window.TOPICS = {
  all:      { label: "ทุกหัวข้อ" },
  number:   { label: "จำนวนและการดำเนินการ" },
  algebra:  { label: "พีชคณิต" },
  geometry: { label: "เรขาคณิต" },
  measure:  { label: "การวัด" },
  stats:    { label: "สถิติและความน่าจะเป็น" },
  logic:    { label: "ฝึกคิด" }
};

window.LEVELS = {
  "p-low":  "ป.1–3",
  "p-high": "ป.4–6",
  "m-low":  "ม.1–3",
  "m-high": "ม.4–6"
};

window.GAMES = [
  {
    id: "impostor",
    title: "ใครคือตัวปลอม",
    desc: "ปาร์ตี้คณิตทั้งห้อง ทุกคนได้โจทย์บนมือถือ แต่ตัวปลอมได้โจทย์ที่ต่างไปนิดเดียวและไม่รู้ตัว ส่งคำตอบขึ้นจอแล้วถกกันว่าคำตอบไหนแปลก โหวตจับตัวปลอม เลือกระดับ ป.1 ถึง ม.6",
    icon: "impostor/cover.webp?v=1",
    preview: [
      { img: "impostor/preview/1-lobby.jpg",   cap: "ครูเปิดห้อง นักเรียนสแกน QR เข้าร่วม เลือกระดับชั้น เวลา และจำนวนตัวปลอม" },
      { img: "impostor/preview/2-phone.jpg",   cap: "แต่ละคนคิดโจทย์บนมือถือ แล้วโหวตคนที่คำตอบดูแปลก" },
      { img: "impostor/preview/3-answers.jpg", cap: "คำตอบของทุกคนขึ้นจอหน้าห้อง ให้ทั้งห้องถกกันว่าใครคือตัวปลอม" },
      { img: "impostor/preview/4-reveal.jpg",  cap: "เฉลยตัวปลอม เทียบโจทย์จริงกับโจทย์ปลอม และผลโหวต" },
      { img: "impostor/preview/5-podium.jpg",  cap: "จบเกมประกาศนักสืบอันดับ 1 ถึง 3 บนแท่นรางวัล" }
    ],
    color: ["#24305e", "#0c1224"],
    modes: ["group", "class"],
    topic: "number",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "3 คน – ทั้งห้อง",
    time: "10–20 นาที",
    added: "2026-12-28"
  },
  {
    id: "magic-words",
    title: "คาถาศัพท์คณิต",
    desc: "ทายศัพท์คณิตศาสตร์ภาษาไทยจากความหมาย ช่องละ 1 ตัวอักษร สระบนและวรรณยุกต์อยู่ช่องเหนือพยัญชนะ สระล่างอยู่ช่องใต้ ใบ้พยัญชนะไว้ในช่องได้ เล่นเดี่ยวหรือจัดปาร์ตี้ทั้งห้องให้นักเรียนสแกน QR ทายบนมือถือ ครูเพิ่มคำเองได้",
    icon: "magic-words/cover.webp?v=1",
    preview: [
      { img: "magic-words/preview/1-setup.jpg?v=2",   cap: "เลือกชุดคำ เวลา และพยัญชนะที่ใบ้ แล้วเลือกเล่นเดี่ยวหรือจัดปาร์ตี้" },
      { img: "magic-words/preview/2-play.jpg?v=2",    cap: "สระบนและวรรณยุกต์อยู่ช่องเหนือพยัญชนะ สระล่างอยู่ช่องใต้ ● ถูกช่อง ○ ผิดช่อง" },
      { img: "magic-words/preview/3-party.jpg",       cap: "จัดปาร์ตี้ทั้งห้อง นักเรียนสแกน QR แล้วทายบนมือถือของตัวเอง" },
      { img: "magic-words/preview/4-teacher.jpg",     cap: "จอครูแสดงความหมาย ใครทายถูกแล้ว และคะแนนรวมแบบสด" },
      { img: "magic-words/preview/5-podium.jpg",      cap: "จบทุกข้อแล้วประกาศผลบนแท่นรางวัล" }
    ],
    color: ["#3b2a86", "#1c1442"],
    modes: ["solo", "group", "class"],
    topic: "logic",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "1 คน – ทั้งห้อง",
    time: "5–20 นาที",
    added: "2026-12-14"
  },
  {
    id: "sudoku",
    title: "ซูโดกุผจญป่า",
    desc: "เติมตัวเลขให้ครบทุกแถว คอลัมน์ และกล่อง โดยไม่ซ้ำกัน เลือกตาราง 4×4, 6×6, 9×9 และระดับ ง่าย ปานกลาง ยาก เชี่ยวชาญ ตอบผิดได้ไม่เกิน 3 ครั้ง มีจดโน้ตและตัวช่วย",
    icon: "sudoku/cover.webp?v=1",
    preview: [
      { img: "sudoku/preview/1-setup.jpg", cap: "เลือกขนาดตารางและระดับความยาก" },
      { img: "sudoku/preview/2-play.jpg",  cap: "แตะช่องแล้วเลือกตัวเลข เลขเดียวกันจะเรืองแสงทั้งกระดาน" },
      { img: "sudoku/preview/3-wrong.jpg", cap: "ตอบผิดเสียหัวใจ 1 ดวง ผิดได้ไม่เกิน 3 ครั้ง" },
      { img: "sudoku/preview/4-wave.jpg",  cap: "เติมครบแถว คอลัมน์ หรือกล่อง มีคลื่นสีเขียววิ่งผ่าน" },
      { img: "sudoku/preview/5-win.jpg",   cap: "ครบทุกช่อง สัตว์ในป่ามาฉลองพร้อมดาวรางวัล" }
    ],
    color: ["#d9f5c4", "#a8e08e"],
    modes: ["solo", "class"],
    topic: "logic",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "1 คน – ทั้งห้อง",
    time: "5–30 นาที",
    added: "2026-12-13"
  },
  {
    id: "quick-calc",
    title: "คณิตคิดเลขเร็ว",
    desc: "ใช้ตัวเลขทุกตัว ตัวละครั้ง บวก ลบ คูณ หาร ยกกำลัง ถอดราก หรือแฟคทอเรียล ให้ได้ผลลัพธ์ก่อนหมดเวลา เลือกจำนวนหลัก จำนวนตัวเลข และเวลาได้ มีเฉลยเป็นขั้นตอน",
    icon: "quick-calc/cover.webp?v=1",
    preview: [
      { img: "quick-calc/preview/1-intro.jpg", cap: "ใช้ตัวเลขทุกตัว ตัวละ 1 ครั้ง ให้ได้ผลลัพธ์" },
      { img: "quick-calc/preview/2-setup.jpg", cap: "เลือกผลลัพธ์ จำนวนหลัก จำนวนตัวเลข เครื่องหมาย และเวลา" },
      { img: "quick-calc/preview/3-play.jpg",  cap: "ผลลัพธ์อยู่ในฟองใหญ่ วงแหวนรอบฟองคือเวลา" },
      { img: "quick-calc/preview/4-hurry.jpg", cap: "ใกล้หมดเวลา วงแหวนเปลี่ยนสีและนับถอยหลัง" },
      { img: "quick-calc/preview/5-guide.jpg", cap: "ดูเฉลยเป็นขั้นตอน มีให้เลือกหลายวิธี" }
    ],
    color: ["#bdeefc", "#cdf5e6"],
    modes: ["solo", "group", "class"],
    topic: "number",
    levels: ["p-high", "m-low", "m-high"],
    players: "1 คน – ทั้งห้อง",
    time: "5–20 นาที",
    added: "2026-12-13"
  },
  {
    id: "mind-number",
    title: "ตัวเลขในใจคืออะไร",
    desc: "ครูหรือตัวแทนคิดตัวเลข 3–7 หลัก ผู้เล่นทายโดยใช้คำใบ้วงกลมทึบและวงกลมกลวง ทายถูกเร็วได้คะแนนมาก มีโหมดปาร์ตี้ให้นักเรียนสแกน QR แข่งกันทายจากมือถือ",
    icon: "mind-number/cover.svg?v=2",
    // ภาพตัวอย่างที่เด้งขึ้นเมื่อชี้เมาส์บนการ์ด
    preview: [
      { img: "mind-number/preview/1-rules.jpg",  cap: "อ่านกติกาและความหมายของสัญลักษณ์" },
      { img: "mind-number/preview/2-setup.jpg",  cap: "ตั้งค่าจำนวนหลัก จำนวนครั้ง และคะแนน" },
      { img: "mind-number/preview/3-secret.jpg", cap: "ครูหรือตัวแทนตั้งรหัสลับแบบปิดไว้" },
      { img: "mind-number/preview/4-play.jpg",   cap: "ทายทีละครั้ง ดูคำใบ้ ● ○ แล้วไขรหัส" },
      { img: "mind-number/preview/5-win.jpg",    cap: "ไขสำเร็จ เฉลยรหัสพร้อมคะแนน" }
    ],
    color: ["#2a2160", "#14112f"],
    modes: ["solo", "duo", "group", "class"],
    topic: "number",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "1 คน – ทั้งห้อง",
    time: "10–20 นาที",
    added: "2026-12-12"
  },
  {
    id: "quick-eye",
    title: "Spot Match!",
    desc: "ตาไวหาภาพเหมือน การ์ด 2 ใบมีภาพเหมือนกันอยู่ภาพเดียว แข่งกัน 2 ฝ่าย ใครแตะถูกก่อนเก็บการ์ดไป เก็บได้มากที่สุดชนะ",
    icon: "quick-eye/cover.webp?v=2",
    preview: [
      { img: "quick-eye/preview/1-rules.jpg", cap: "การ์ด 2 ใบ มีภาพเหมือนกันอยู่ภาพเดียวเสมอ" },
      { img: "quick-eye/preview/2-setup.jpg", cap: "เลือกโหมด จำนวนภาพต่อการ์ด และชุดภาพ" },
      { img: "quick-eye/preview/3-play.jpg",  cap: "สองทีมแข่งกันหาภาพที่ซ้ำ แตะบนการ์ดฝั่งตัวเอง" },
      { img: "quick-eye/preview/4-match.jpg", cap: "แตะถูกก่อนเก็บการ์ดไป ได้ติดกันมีคอมโบ" },
      { img: "quick-eye/preview/5-win.jpg",   cap: "เก็บการ์ดได้มากที่สุดชนะ" }
    ],
    color: ["#ffd6cf", "#cfe8ff"],
    modes: ["duo", "class"],
    topic: "logic",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "2 คน – ทั้งห้อง",
    time: "5–15 นาที",
    added: "2026-12-13"
  }
];
