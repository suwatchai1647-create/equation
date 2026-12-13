/* ภาพบนการ์ดของเกม "ตาไวหาภาพเหมือน" (ภาพจากครู ตัดเป็นชิ้นไว้ในโฟลเดอร์ img/)
 *
 * แต่ละรายการคือ "ภาพ 1 ชนิด"
 *   name : ชื่อภาพ (ใช้อ่านออกเสียง/ช่วยการเข้าถึง)
 *   cat  : หมวด  cute = ภาพน่ารัก/ของใช้, sym = สัญลักษณ์, num = ตัวเลข, d3 = รูปเรขาคณิต 3 มิติ, d2 = รูปเรขาคณิต 2 มิติ
 *   v    : ไฟล์ภาพ ถ้ามีหลายแบบ (เช่น เลข 6 สีเขียว/สีฟ้า) เกมจะสุ่มใช้แบบเดียวต่อเกม จะได้ไม่มีภาพที่ดูเหมือนกันซ้ำ
 *   rot  : หมุนได้ไม่เกินกี่องศา (ไม่ใส่ = หมุนได้รอบ) ใช้กับภาพที่หมุนแล้วอ่านผิด เช่น 6/9, > / <, + / ×
 *
 * เพิ่มภาพใหม่: วางไฟล์ไว้ใน img/ แล้วเพิ่มบรรทัดด้านล่าง
 */
window.SYMBOL_GROUPS = [
  // ภาพน่ารักและของใช้
  { name: "โลมา", cat: "cute", v: ["dolphin"] },
  { name: "เต่าทะเล", cat: "cute", v: ["turtle"] },
  { name: "ปลาการ์ตูน", cat: "cute", v: ["clownfish"] },
  { name: "วาฬ", cat: "cute", v: ["whale"] },
  { name: "แมงกะพรุน", cat: "cute", v: ["jellyfish"] },
  { name: "ไม้บรรทัดสามเหลี่ยม", cat: "cute", v: ["triangle-ruler"] },
  { name: "สมุดโน้ต", cat: "cute", v: ["notebook"] },
  { name: "ลูกคิด", cat: "cute", v: ["abacus"] },
  { name: "ทานตะวัน", cat: "cute", v: ["sunflower"] },
  { name: "เป็ด", cat: "cute", v: ["duck"] },
  { name: "จิ้งจอก", cat: "cute", v: ["fox"] },
  { name: "ดินสอ", cat: "cute", v: ["pencil"] },
  { name: "กระเป๋าเป้", cat: "cute", v: ["backpack"] },
  { name: "เครื่องคิดเลข", cat: "cute", v: ["calculator"] },
  { name: "ไม้บรรทัด", cat: "cute", v: ["ruler"] },
  { name: "โคอาลา", cat: "cute", v: ["koala"] },
  { name: "เด็กชาย", cat: "cute", v: ["boy"] },
  { name: "กรรไกร", cat: "cute", v: ["scissors"] },

  // สัญลักษณ์ทางคณิตศาสตร์
  { name: "พาย", cat: "sym", v: ["pi-green", "pi-yellow"], rot: 30 },
  { name: "อนันต์", cat: "sym", v: ["inf-purple", "inf-green"] },
  { name: "บวกลบ", cat: "sym", v: ["plus-minus"], rot: 25 },
  { name: "มุม", cat: "sym", v: ["angle"] },
  { name: "วงเล็บเหลี่ยม", cat: "sym", v: ["brackets"], rot: 30 },
  { name: "วงเล็บ", cat: "sym", v: ["paren"], rot: 30 },
  { name: "มากกว่า", cat: "sym", v: ["gt"], rot: 25 },
  { name: "น้อยกว่า", cat: "sym", v: ["lt"], rot: 25 },
  { name: "ไม่เท่ากับ", cat: "sym", v: ["neq"], rot: 30 },
  { name: "หาร", cat: "sym", v: ["div"], rot: 30 },
  { name: "รากที่สอง", cat: "sym", v: ["sqrt"], rot: 30 },
  { name: "บวก", cat: "sym", v: ["plus"], rot: 15 },
  { name: "คูณ", cat: "sym", v: ["times"], rot: 15 },
  { name: "ลบ", cat: "sym", v: ["minus"], rot: 30 },
  { name: "เท่ากับ", cat: "sym", v: ["equal"], rot: 30 },

  // ตัวเลข (สีเขียว/สีฟ้า สุ่มใช้แบบเดียวต่อเกม)
  { name: "เลข 0", cat: "num", v: ["g0"], rot: 30 },
  { name: "เลข 1", cat: "num", v: ["g1", "b1"], rot: 30 },
  { name: "เลข 2", cat: "num", v: ["g2", "b2"], rot: 30 },
  { name: "เลข 3", cat: "num", v: ["g3", "b3"], rot: 30 },
  { name: "เลข 4", cat: "num", v: ["g4", "b4"], rot: 30 },
  { name: "เลข 5", cat: "num", v: ["g5", "b5"], rot: 30 },
  { name: "เลข 6", cat: "num", v: ["g6", "b6"], rot: 30 },
  { name: "เลข 7", cat: "num", v: ["g7", "b7"], rot: 30 },
  { name: "เลข 8", cat: "num", v: ["g8", "b8"], rot: 30 },
  { name: "เลข 9", cat: "num", v: ["g9"], rot: 30 },

  // รูปเรขาคณิต 3 มิติ
  { name: "ปริซึมสามเหลี่ยม", cat: "d3", v: ["tri-prism"] },
  { name: "ทรงสี่เหลี่ยมมุมฉาก", cat: "d3", v: ["cuboid-purple", "cuboid-yellow"] },
  { name: "ปริซึมหกเหลี่ยม", cat: "d3", v: ["hex-prism"] },
  { name: "ทรงกลม", cat: "d3", v: ["sphere"] },
  { name: "พีระมิดฐานห้าเหลี่ยม", cat: "d3", v: ["pent-pyramid"] },
  { name: "ลูกบาศก์", cat: "d3", v: ["cube"] },
  { name: "กรวย", cat: "d3", v: ["cone"] },
  { name: "ทรงกระบอก", cat: "d3", v: ["cylinder"] },
  { name: "ปริซึมห้าเหลี่ยม", cat: "d3", v: ["pent-prism"] },

  // รูปเรขาคณิต 2 มิติ
  { name: "รูปสี่เหลี่ยมขนมเปียกปูน", cat: "d2", v: ["rhombus"] },
  { name: "รูปสี่เหลี่ยมคางหมู", cat: "d2", v: ["trapezoid"] },
  { name: "รูปสามเหลี่ยม", cat: "d2", v: ["triangle"] },
  { name: "รูปวงกลม", cat: "d2", v: ["circle"] },
  { name: "รูปห้าเหลี่ยม", cat: "d2", v: ["pentagon"] },
  { name: "รูปหกเหลี่ยม", cat: "d2", v: ["hexagon"] },
  { name: "รูปว่าว", cat: "d2", v: ["kite"] },
  { name: "รูปสี่เหลี่ยมด้านขนาน", cat: "d2", v: ["parallelogram"] }
];

/* ชุดภาพให้ครูเลือก (ต้องมีอย่างน้อย 21 ชนิดสำหรับการ์ด 5 ภาพ และ 31 ชนิดสำหรับการ์ด 6 ภาพ) */
window.SYMBOL_SETS = {
  mix:  { label: "คละทุกแบบ", cats: ["cute", "sym", "num", "d3", "d2"] },
  math: { label: "คณิตศาสตร์ล้วน", cats: ["sym", "num", "d3", "d2"] },
  geo:  { label: "รูปเรขาคณิต + ตัวเลข", cats: ["num", "d3", "d2"] }
};

/* สัดส่วนกว้าง/สูงของแต่ละภาพ ใช้จัดวางไม่ให้ภาพทับกัน */
window.SYMBOL_AR = {"abacus": 1.064, "angle": 1.064, "b1": 0.590, "b2": 0.737, "b3": 0.710, "b4": 0.750, "b5": 0.720, "b6": 0.737, "b7": 0.720, "b8": 0.697, "backpack": 0.860, "boy": 1.027, "brackets": 0.833, "calculator": 0.783, "circle": 1.003, "clownfish": 1.339, "cone": 0.957, "cube": 0.997, "cuboid-purple": 1.657, "cuboid-yellow": 0.657, "cylinder": 0.533, "div": 1.024, "dolphin": 0.920, "duck": 1.744, "equal": 1.829, "fox": 0.897, "g0": 0.767, "g1": 0.697, "g2": 0.690, "g3": 0.773, "g4": 0.780, "g5": 0.803, "g6": 0.710, "g7": 0.777, "g8": 0.787, "g9": 0.713, "gt": 0.660, "hex-prism": 0.730, "hexagon": 1.149, "inf-green": 1.765, "inf-purple": 1.911, "jellyfish": 1.087, "kite": 0.710, "koala": 0.927, "lt": 0.650, "minus": 4.000, "neq": 0.843, "notebook": 1.020, "parallelogram": 2.113, "paren": 0.747, "pencil": 1.003, "pent-prism": 0.853, "pent-pyramid": 0.840, "pentagon": 1.045, "pi-green": 1.075, "pi-yellow": 0.893, "plus-minus": 0.710, "plus": 1.003, "rhombus": 0.627, "ruler": 1.744, "scissors": 0.787, "sphere": 1.003, "sqrt": 1.119, "sunflower": 1.099, "times": 1.003, "trapezoid": 1.775, "tri-prism": 1.071, "triangle-ruler": 1.250, "triangle": 1.145, "turtle": 1.042, "whale": 1.235};
