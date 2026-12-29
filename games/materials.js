/* คลังสื่อการสอน: รายการสื่อทั้งหมด
   เพิ่มสื่อใหม่ ใส่รายการใน MATERIALS แล้วเปลี่ยนเลข materials.js?v= ใน index.html
   ไฟล์สื่อเก็บไว้ในโฟลเดอร์ games/materials/ หรือใส่ลิงก์ Google Drive, Canva, YouTube ก็ได้

   ตัวอย่าง
   {
     id: "fraction-sheet-1",            // ไม่ซ้ำกัน
     title: "ใบงาน เศษส่วนเบื้องต้น",
     desc: "ฝึกอ่านและเขียนเศษส่วนจากรูปภาพ 10 ข้อ พร้อมเฉลย",
     type: "sheet",                     // sheet ใบงาน, note ใบความรู้, slide สไลด์, video วิดีโอ, quiz แบบทดสอบ, other อื่นๆ
     topic: "number",                   // ใช้หัวข้อเดียวกับคลังเกม (ดู TOPICS ใน data.js)
     levels: ["p-low"],
     url: "materials/fraction-sheet-1.pdf",   // หรือลิงก์ภายนอก
     cover: "materials/fraction-sheet-1.jpg", // ไม่ใส่ก็ได้ จะใช้ไอคอนตามประเภท
     format: "PDF",                     // ข้อความสั้นบอกชนิดไฟล์
     pages: "4 หน้า",
     isNew: true
   }
*/
window.MATERIAL_TYPES = {
  sheet: { label: "ใบงาน", icon: "t-sheet", color: ["#ffd38a", "#ff9f5a"] },
  note: { label: "ใบความรู้", icon: "t-note", color: ["#a9e8ff", "#5cb6ff"] },
  slide: { label: "สไลด์", icon: "t-slide", color: ["#d4c6ff", "#9a7dff"] },
  video: { label: "วิดีโอ", icon: "t-video", color: ["#ffb8d4", "#ff6fa8"] },
  quiz: { label: "แบบทดสอบ", icon: "t-quiz", color: ["#b6f2d6", "#3fcb92"] },
  other: { label: "อื่นๆ", icon: "t-other", color: ["#e3dcff", "#b3a6ff"] }
};

window.MATERIALS = [];
