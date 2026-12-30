/* คลังสื่อการสอน: รายการสื่อทั้งหมด
   เพิ่มสื่อใหม่ ใส่รายการใน MATERIALS แล้วเปลี่ยนเลข materials.js?v= ใน index.html
   ไฟล์สื่อเก็บไว้ในโฟลเดอร์ games/materials/ หรือใส่ลิงก์ Google Drive, Canva, YouTube ก็ได้

   ตัวอย่าง
   {
     id: "fraction-sheet-1",            // ไม่ซ้ำกัน
     title: "ใบงาน เศษส่วนเบื้องต้น",
     desc: "ฝึกอ่านและเขียนเศษส่วนจากรูปภาพ 10 ข้อ พร้อมเฉลย",
     type: "sheet",                     // tool สื่อโต้ตอบ, sheet ใบงาน, note ใบความรู้, slide สไลด์, video วิดีโอ, quiz แบบทดสอบ, other อื่นๆ
     topic: "number",                   // ใช้หัวข้อเดียวกับคลังเกม (ดู TOPICS ใน data.js)
     levels: ["p-low"],
     url: "materials/fraction-sheet-1.pdf",   // หรือลิงก์ภายนอก
     cover: "materials/fraction-sheet-1.jpg", // ไม่ใส่ก็ได้ จะใช้ไอคอนตามประเภท
     format: "PDF",                     // ข้อความสั้นบอกชนิดไฟล์
     pages: "4 หน้า",
     preview: [{ img: "materials/fraction-sheet-1/1.jpg", cap: "คำอธิบายภาพ" }],   // ภาพตัวอย่าง 4–5 ภาพ ขนาด 768×480
     added: "2026-12-30"                // วันที่เพิ่มสื่อ ป้าย ใหม่ จะขึ้น 7 วันนับจากวันนี้
   }
*/
window.MATERIAL_TYPES = {
  tool: { label: "สื่อโต้ตอบ", icon: "t-tool", color: ["#a8f0e0", "#3fb8e0"] },
  sheet: { label: "ใบงาน", icon: "t-sheet", color: ["#ffd38a", "#ff9f5a"] },
  note: { label: "ใบความรู้", icon: "t-note", color: ["#a9e8ff", "#5cb6ff"] },
  slide: { label: "สไลด์", icon: "t-slide", color: ["#d4c6ff", "#9a7dff"] },
  video: { label: "วิดีโอ", icon: "t-video", color: ["#ffb8d4", "#ff6fa8"] },
  quiz: { label: "แบบทดสอบ", icon: "t-quiz", color: ["#b6f2d6", "#3fcb92"] },
  other: { label: "อื่นๆ", icon: "t-other", color: ["#e3dcff", "#b3a6ff"] }
};

window.MATERIALS = [
  {
    id: "cube-views",
    title: "บ้านลูกบาศก์ ภาพด้านบน ด้านหน้า ด้านข้าง",
    desc: "วางและลบลูกบาศก์บนแท่นที่ลากหมุนได้รอบทิศ ดูภาพด้านบน ด้านหน้า ด้านข้าง และภาพบอกจำนวนลูกบาศก์ที่เปลี่ยนตามทันที ซ่อนภาพให้นักเรียนลองวาดก่อนเฉลยได้",
    type: "tool",
    topic: "geometry",
    levels: ["p-high", "m-low"],
    url: "materials/cube-views/",
    cover: "materials/cube-views/cover.webp?v=1",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/cube-views/preview/1.jpg", cap: "สุ่มรูประดับง่าย ปานกลาง ยาก แบบโจทย์ข้อสอบ" },
      { img: "materials/cube-views/preview/2.jpg", cap: "เลือกสีแล้วแตะเพื่อวาง เห็นเงาก่อนวางจริง" },
      { img: "materials/cube-views/preview/3.jpg", cap: "ลากหรือปัดสองนิ้วบนแทร็กแพดเพื่อหมุนแท่น" },
      { img: "materials/cube-views/preview/4.jpg", cap: "เปิดตัวเลขบอกจำนวนลูกบาศก์ในแต่ละภาพ" },
      { img: "materials/cube-views/preview/5.jpg", cap: "ซ่อนภาพให้นักเรียนลองวาดหรือนับก่อนเฉลย" }
    ],
    added: "2026-12-29"
  },
  {
    id: "transform",
    title: "การแปลงทางเรขาคณิต เลื่อนขนาน หมุน สะท้อน ย่อขยาย",
    desc: "กระดานพิกัดเปล่าให้ครูสร้างเองด้วยเครื่องมือแบบ GeoGebra ทั้งจุด เส้นตรง ส่วนของเส้นตรง รังสี เวกเตอร์ เส้นตั้งฉาก เส้นขนาน รูปหลายเหลี่ยม วงกลม ครึ่งวงกลม ส่วนโค้ง เซกเตอร์ และมุม ลากย้ายทั้งรูปได้ แล้วเลื่อนขนาน หมุน สะท้อน หรือย่อขยาย เห็นพิกัดและกฎการแปลงทันที ตั้งชื่อได้ ซูมได้ไม่สิ้นสุด",
    type: "tool",
    topic: "geometry",
    levels: ["m-low"],
    url: "materials/transform/",
    cover: "materials/transform/cover.webp?v=3",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/transform/preview/1.jpg?v=3", cap: "เมนูเครื่องมือสร้างแบบ GeoGebra เลือกได้หลายแบบในแต่ละกลุ่ม" },
      { img: "materials/transform/preview/2.jpg?v=3", cap: "สะท้อนรูป มุม และวงกลมข้ามเส้นตรง y = x" },
      { img: "materials/transform/preview/3.jpg?v=3", cap: "หมุน 90° ขนาดมุมของรูปยังเท่าเดิม" },
      { img: "materials/transform/preview/4.jpg?v=3", cap: "ห้าเหลี่ยมด้านเท่า ย่อขยายด้วย k = 2" },
      { img: "materials/transform/preview/5.jpg?v=3", cap: "เส้นตั้งฉาก เส้นขนาน และจุดกึ่งกลาง เลื่อนขนานไปพร้อมกัน" }
    ],
    added: "2026-12-29"
  },
  {
    id: "nets",
    title: "การคลี่รูปเรขาคณิตสามมิติ",
    desc: "ดูรูปเรขาคณิตสามมิติคลี่ออกเป็นรูปคลี่แบบสามมิติทีละหน้า กดคลี่ หยุด คลี่ต่อ หรือพับกลับได้ทุกจังหวะ ลากหมุนดูได้รอบทิศ 360 องศา มีรูปสำเร็จ 18 แบบ ทั้งปริซึม พีระมิด ทรงหน้าเท่าปกติ ทรงกระบอก กรวย สร้างรูปเองโดยกำหนดจำนวนด้านและขนาด และออกแบบรูปคลี่ของลูกบาศก์แล้วลองพับดูว่าได้หรือไม่",
    type: "tool",
    topic: "geometry",
    levels: ["p-high", "m-low"],
    url: "materials/nets/",
    cover: "materials/nets/cover.webp?v=6",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/nets/preview/1.jpg?v=6", cap: "ลูกบาศก์กำลังคลี่ทีละหน้า มีหมายเลขหน้ากำกับ" },
      { img: "materials/nets/preview/2.jpg?v=6", cap: "ทรงกระบอกคลี่ได้วงกลม 2 วงกับสี่เหลี่ยมมุมฉาก" },
      { img: "materials/nets/preview/3.jpg?v=6", cap: "ทรงสิบสองหน้าคลี่ทุกหน้าพร้อมกัน ลากหมุนดูได้รอบทิศ" },
      { img: "materials/nets/preview/4.jpg?v=6", cap: "ออกแบบรูปคลี่ของลูกบาศก์เอง แล้วลองพับดูว่าได้หรือไม่" },
      { img: "materials/nets/preview/5.jpg?v=6", cap: "สร้างเองเป็นพีระมิดฐานแปดเหลี่ยม แล้วคลี่ออก" }
    ],
    added: "2026-12-30"
  },
  {
    id: "balance",
    title: "ตาชั่งสมการ ร้านค้าปริศนา",
    desc: "แก้สมการเชิงเส้นตัวแปรเดียวด้วยตาชั่งร้านค้า พิมพ์สมการเองแล้ววางบนตาชั่งได้ทันที เลือกร้านได้ 5 ร้าน ร้านชำ ผลไม้ ขนม เสื้อผ้า ของเล่น ทำเหมือนกันทั้งสองข้างตาชั่งก็ยังสมดุล ลากของไปวางบนจาน แบ่งทั้งสองข้าง ลูกโป่งแทนจำนวนลบ มีพ่อค้าแมวคอยบอกคำใบ้ เสียงประกอบ เก็บดาว เต็มจอได้ และสุ่มโจทย์ 3 ระดับ",
    type: "tool",
    topic: "algebra",
    levels: ["p-high", "m-low"],
    url: "materials/balance/",
    cover: "materials/balance/cover.webp?v=3",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/balance/preview/1.jpg?v=3", cap: "ร้านผลไม้ แตงโมแทน x แอปเปิลหนัก 1 พิมพ์สมการเองทางขวา" },
      { img: "materials/balance/preview/2.jpg?v=3", cap: "ร้านขนม โจทย์มีจำนวนลบ ลูกโป่ง −1 ดึงจานขึ้น" },
      { img: "materials/balance/preview/3.jpg?v=3", cap: "ทำทีละข้างแล้วตาชั่งเอียง พ่อค้าแมวเตือนให้ทำเหมือนกันอีกข้าง" },
      { img: "materials/balance/preview/4.jpg?v=3", cap: "แก้สำเร็จได้ 3 ดาว เปิดดูน้ำหนักพร้อมตรวจคำตอบ" },
      { img: "materials/balance/preview/5.jpg?v=3", cap: "ร้านเสื้อผ้า กดคำใบ้แล้วพ่อค้าแมวบอกขั้นตอนต่อไป" }
    ],
    added: "2026-12-30"
  },
  {
    id: "construct",
    title: "โต๊ะช่างสร้างรูป",
    desc: "สร้างรูปเรขาคณิตด้วยไม้บรรทัด โพรแทรกเตอร์ และวงเวียนบนกระดาษตาราง ลากย้ายและหมุนเครื่องมือได้เหมือนของจริง กางวงเวียนแล้วหมุนเขียนส่วนโค้ง ลากเส้นชิดขอบไม้บรรทัด ทำจุดตรงองศาบนโพรแทรกเตอร์ จุดดูดเข้าหาจุดตัดให้แม่นยำ มีงานสร้างตามขั้นตอน 7 แบบ พร้อมปุ่มทำให้ดูทีละขั้น ทั้งคัดลอกส่วนของเส้นตรง แบ่งครึ่งส่วนของเส้นตรง สร้างเส้นตั้งฉาก สร้างมุม 60° แบ่งครึ่งมุม สามเหลี่ยมด้านเท่า และสร้างมุมด้วยโพรแทรกเตอร์",
    type: "tool",
    topic: "geometry",
    levels: ["m-low"],
    url: "materials/construct/",
    cover: "materials/construct/cover.webp?v=1",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/construct/preview/1.jpg?v=1", cap: "ไม้บรรทัด โพรแทรกเตอร์ และวงเวียน ชี้บนโพรแทรกเตอร์แล้วอ่านองศาได้ทันที" },
      { img: "materials/construct/preview/2.jpg?v=1", cap: "กดทำให้ดู วงเวียนหมุนเขียนส่วนโค้งเพื่อแบ่งครึ่งส่วนของเส้นตรง" },
      { img: "materials/construct/preview/3.jpg?v=1", cap: "สร้างมุม 50° วางโพรแทรกเตอร์ที่จุด A แล้วนับจาก 0" },
      { img: "materials/construct/preview/4.jpg?v=1", cap: "สร้างสามเหลี่ยมด้านเท่าด้วยวงเวียนรัศมีเท่ากัน" },
      { img: "materials/construct/preview/5.jpg?v=1", cap: "แบ่งครึ่งมุม มีขั้นตอนให้ทำตามทีละข้อ" }
    ],
    added: "2026-12-30"
  }
];
