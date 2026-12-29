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
     isNew: true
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
    isNew: true
  },
  {
    id: "transform",
    title: "การแปลงทางเรขาคณิต เลื่อนขนาน หมุน สะท้อน",
    desc: "ลากจุดบนระนาบพิกัดเพื่อเลื่อนขนานด้วยเวกเตอร์ หมุนรอบจุดใดก็ได้ด้วยมุมที่เลือก และสะท้อนข้ามแกน เส้นตรง หรือจุด เห็นพิกัดและกฎการแปลงทันที เล่นภาพเคลื่อนไหวและซ่อนคำตอบได้",
    type: "tool",
    topic: "geometry",
    levels: ["m-low"],
    url: "materials/transform/",
    cover: "materials/transform/cover.webp?v=1",
    format: "เปิดบนเว็บ",
    pages: "ใช้ได้ทุกอุปกรณ์",
    preview: [
      { img: "materials/transform/preview/1.jpg", cap: "เลื่อนขนานด้วยเวกเตอร์ ลากจุดเพื่อเปลี่ยนได้" },
      { img: "materials/transform/preview/2.jpg", cap: "กดดูการแปลง เห็นรูปหมุนรอบจุดทีละน้อย" },
      { img: "materials/transform/preview/3.jpg", cap: "สะท้อนข้ามเส้นตรง y = −x พร้อมเส้นช่วยตั้งฉาก" },
      { img: "materials/transform/preview/4.jpg", cap: "สะท้อนข้ามจุด เลือกตำแหน่งจุดได้เอง" },
      { img: "materials/transform/preview/5.jpg", cap: "ซ่อนภาพที่ได้ ให้นักเรียนหาพิกัดเองก่อนเฉลย" }
    ],
    isNew: true
  }
];
