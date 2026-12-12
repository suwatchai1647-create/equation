/* คลังเกมของคณิตเพลิน
 *
 * เพิ่มเกมใหม่ 2 ขั้นตอน
 *   1) สร้างโฟลเดอร์ games/<id>/index.html (ตัวเกม)
 *   2) เพิ่มข้อมูลเกมใน GAMES ด้านล่าง เช่น
 *
 *   {
 *     id: "fraction-race",            // ชื่อโฟลเดอร์ของเกม
 *     title: "แข่งเศษส่วน",
 *     desc: "เปรียบเทียบเศษส่วนให้ไวที่สุด",
 *     icon: "🍕",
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
  solo:  { label: "เล่นเดี่ยว", icon: "🧒" },
  duo:   { label: "เล่นคู่",    icon: "🤝" },
  group: { label: "เล่นกลุ่ม",  icon: "👨‍👩‍👧‍👦" },
  class: { label: "ทั้งห้อง",   icon: "🏫" }
};

window.TOPICS = {
  all:      { label: "ทุกหัวข้อ",            icon: "✨" },
  number:   { label: "จำนวนและการดำเนินการ", icon: "🔢" },
  algebra:  { label: "พีชคณิต",               icon: "🧮" },
  geometry: { label: "เรขาคณิต",              icon: "📐" },
  measure:  { label: "การวัด",                icon: "📏" },
  stats:    { label: "สถิติและความน่าจะเป็น", icon: "📊" },
  logic:    { label: "ฝึกคิด",                icon: "🧠" }
};

window.LEVELS = {
  "p-low":  "ป.1–3",
  "p-high": "ป.4–6",
  "m-low":  "ม.1–3",
  "m-high": "ม.4–6"
};

window.GAMES = [
  // เกมแรกจะเพิ่มที่นี่
];
