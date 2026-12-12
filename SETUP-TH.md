# คู่มือเปิดระบบ RFQ อัตโนมัติ — PanlaTEC (ภาษาไทย)

> **สถานะ:** โค้ดใน GitHub ยังไม่ใช่ Google Apps Script ที่ Deploy แล้ว ผู้ดูแลบัญชี Google ต้องทำขั้นตอนนี้ 1 ครั้ง และอนุญาตสิทธิ์ด้วยบัญชีที่เป็นเจ้าของฐานข้อมูล
>
> **สำคัญ:** อย่าส่งรหัสผ่าน, OAuth token หรือรหัสอนุญาตให้ใคร URL เว็บแอปที่ลงท้ายด้วย `/exec` ใช้สำหรับเชื่อมหน้าเว็บไซต์เท่านั้น

## 1. เปิดฐานข้อมูลที่เตรียมไว้
- เปิด [PanlaTEC RFQ Database](https://docs.google.com/spreadsheets/d/1NWzrwTRZPBaNMqZ7UG-fHoFw27MdWK6i1plxo0SATpY/edit) ด้วยบัญชี Google ของผู้ดูแล
- ตรวจสอบว่ามีแท็บ `RFQ` และ `Dashboard` แล้ว
- คลิก **ส่วนขยาย (Extensions) → Apps Script** จากในชีตนี้โดยตรง เพื่อสร้าง Apps Script แบบผูกกับชีต

## 2. วางโค้ดและอนุญาตสิทธิ์
- เปิด [Code.gs เวอร์ชันล่าสุด](https://github.com/panlatecth-group/panlatec/blob/main/Code.gs) แล้วคัดลอกเนื้อหาทั้งไฟล์
- ใน Apps Script เปิด `Code.gs`, แทนที่โค้ดเดิมด้วยโค้ดใหม่, คลิก Save
- จากตัวเลือกฟังก์ชันด้านบน เลือก `setup` → Run และอนุญาตสิทธิ์เฉพาะที่ Google แจ้งตามโค้ด
- เลือก `checkConfiguration` → Run แล้วดู Execution log ต้องเห็นว่าเจอแท็บ `RFQ` และปลายทาง `panlatecth@gmail.com`
- เมื่อพร้อมจะทดสอบจริง เลือก `testRfQ` → Run **เพียงครั้งเดียว**: คำสั่งนี้จะเพิ่มแถวทดสอบ 1 รายการและส่งอีเมลทดสอบ 1 ฉบับ (ไม่ใช่คำสั่งอ่านอย่างเดียว)
- กลับไปดูแท็บ RFQ ว่ามีรายการ `PANLATEC SYSTEM TEST` และตรวจสอบอีเมลปลายทางว่าได้รับจริง หากไม่ผ่าน ให้แก้ก่อนเปิดรับลูกค้า

## 3. Deploy เป็น Web App
- ใน Apps Script คลิก **Deploy → New deployment**
- กดไอคอนเลือกประเภท → **Web app**
- ตั้ง Description: `PanlaTEC RFQ Production`
- **Execute as: Me** (ผู้ดูแลบัญชีที่มีสิทธิ์แก้ไข Sheet และส่งอีเมล)
- **Who has access: Anyone** เฉพาะเมื่อพร้อมรับคำขอจากลูกค้าทั่วไป เนื่องจาก Endpoint จะเข้าถึงได้จากอินเทอร์เน็ต ควรติดตามปริมาณ Spam และโควตาอีเมล
- คลิก Deploy และคัดลอก URL ที่ขึ้นต้นด้วย `https://script.google.com/macros/s/` และลงท้าย `/exec`
- **ห้ามใช้ `/dev` URL เป็น Production** เนื่องจากสำหรับการทดสอบโดยผู้แก้ไขสคริปต์

## 3.1 ตรวจสอบ Web App โดยไม่ส่งข้อมูล

- หลังจาก Deploy แล้ว ให้นำ URL ที่ลงท้าย `/exec` ไปเปิดในเบราว์เซอร์โดยตรง
- ถ้าแสดงว่า **PanlaTEC RFQ Web App พร้อมรับคำขอราคาในขั้นตอนถัดไป** แปลว่าพบชีต `RFQ` และหัวตารางพื้นฐาน
- การเปิด URL นี้ใช้ `doGet()` เพื่อตรวจสอบการเข้าถึงชีตเท่านั้น **ไม่ได้สร้างรายการ RFQ และไม่ได้ส่งอีเมล**
- การเห็นหน้ายืนยันนี้ **ยังไม่ถือว่าทดสอบ POST หรือการส่ง Gmail สำเร็จ** ให้ทดสอบด้วยข้อมูลสมมติในขั้นตอนถัดไป

## 4. เชื่อมกับเว็บไซต์
- ส่งเฉพาะ `/exec` Web App URL มาในบทสนทนา เพื่อให้เชื่อมเข้ากับตัวแปร `ENDPOINT` ใน [index.html](https://github.com/panlatecth-group/panlatec/blob/main/index.html)
- ทดสอบด้วย **ข้อมูลสมมติเท่านั้น** ผ่านฟอร์มจริงจาก [เว็บไซต์ PanlaTEC](https://panlatecth-group.github.io/panlatec/)
- ต้องเห็น RFQ ID บนหน้าผลลัพธ์, มีแถวใหม่ที่แท็บ `RFQ`, ค่า Email status เป็น `Sent` และมีแจ้งเตือนเข้า `panlatecth@gmail.com`
- ตัวเลขบนแท็บ `Dashboard` จะคำนวณจากแถว RFQ อัตโนมัติ

## 5. ถ้าเกิดปัญหา
- **ไม่มี `/exec`** → ยังไม่ได้ Deploy เป็น Web App; ใช้ Deploy → New deployment และเลือก Web app
- **แจ้ง authorization required** → เปิด Apps Script ภายใต้บัญชีเจ้าของชีต แล้วเรียก `setup`/`checkConfiguration` เพื่ออนุญาตสิทธิ์
- **ไม่มีแถวใน RFQ** → ตรวจสอบว่าติดตั้งจาก Extensions ของชีตที่ถูกต้องและทดสอบ `checkConfiguration`
- **มีแถวแต่ Email status เป็น Failed** → ตรวจสอบ Gmail/MailApp authorization, โควตาการส่ง และ Execution log
- **แก้ Code.gs แล้วระบบยังเหมือนเดิม** → Google Apps Script Web App ที่ Deploy เป็นเวอร์ชันคงที่ ต้องไป Deploy → Manage deployments → Edit → New version → Deploy
- **ยังเปิด Gmail เป็นหน้าร่างอยู่** → ยังไม่ได้แทนที่ `ENDPOINT` ด้วย URL `/exec` ในเว็บไซต์

> เอกสารนี้เป็นคู่มือการติดตั้ง ไม่ได้แปลว่าระบบอัตโนมัติเปิดใช้งานแล้ว
