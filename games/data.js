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
 *     isNew: true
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
    id: "mind-number",
    title: "ตัวเลขในใจคืออะไร",
    desc: "ครูหรือตัวแทนคิดตัวเลข 3–7 หลัก ผู้เล่นทายโดยใช้คำใบ้วงกลมทึบและวงกลมกลวง ทายถูกเร็วได้คะแนนมาก",
    icon: "mind-number/cover.svg",
    color: ["#e6ddff", "#ffe2f0"],
    modes: ["solo", "duo", "group", "class"],
    topic: "number",
    levels: ["p-low", "p-high", "m-low", "m-high"],
    players: "1 คน – ทั้งห้อง",
    time: "10–20 นาที",
    isNew: true
  }
];
