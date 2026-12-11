MF VENOM AI MOBILE V2 — คู่มือติดตั้งบน Android ด้วยโทรศัพท์เครื่องเดียว

สิ่งที่ต้องมี
- โทรศัพท์ Android และ Chrome
- อินเทอร์เน็ต
- Twelve Data API Key สำหรับ Forex ปกติ
- GitHub account เพื่อเผยแพร่ Web App เป็น HTTPS (ทำได้จาก Chrome มือถือ)

ข้อจำกัด OTC
โหมด OTC ในรุ่นนี้จะแสดง WAIT และไม่สร้างสัญญาณจนกว่าจะมีผู้ให้บริการข้อมูล OTC ที่ได้รับอนุญาตและตรวจสอบได้ว่าราคา/เวลาแท่งตรงกับ IQ Option
Twelve Data เป็นข้อมูล Forex ปกติ ไม่ใช่ IQ Option OTC
อย่าใช้สัญญาณ Forex กับกราฟ OTC

ติดตั้ง Web App ผ่าน GitHub Pages (ทำจากโทรศัพท์)
1. แตก ZIP ด้วยแอป Files ของ Android
2. เปิด Chrome แล้วเข้า https://github.com/ และเข้าสู่ระบบ/สมัครสมาชิก
3. สร้าง repository ใหม่ชื่อ mf-venom-ai (Public) แล้วกด Create repository
4. ใน repository เลือก Add file > Upload files
5. อัปโหลดไฟล์ทั้งหมดที่อยู่ในโฟลเดอร์ MF_VENOM_AI_MOBILE_V2 โดยรักษาโครงสร้าง assets/icon-192.png และ assets/icon-512.png
6. กด Commit changes
7. เข้า Settings > Pages
8. ใน Build and deployment เลือก Deploy from a branch
9. Branch: main และ folder: /(root) แล้ว Save
10. รอให้ GitHub แสดง URL เว็บไซต์ (รูปแบบ https://ชื่อผู้ใช้.github.io/mf-venom-ai/)
11. เปิด URL นั้นด้วย Chrome Android
12. กดเมนู ⋮ > Add to Home screen หรือ Install app
13. เปิดไอคอน MF VENOM AI จากหน้าจอหลัก

ตั้งค่าใช้งาน
1. สมัคร/ล็อกอิน https://twelvedata.com/ และสร้าง API Key
2. เปิด MF VENOM AI > ส่วน DATA CONNECTION
3. ใส่ Twelve Data API Key แล้วกดบันทึก
4. เลือก FOREX, คู่เงิน, M1 หรือ M5
5. กด "ทดสอบ 1 ครั้ง" ตรวจว่าดึงข้อมูลสำเร็จ
6. กด "เปิดการแจ้งเตือน" และอนุญาตเมื่อ Chrome ถาม
7. กด "เริ่มสแกน"

การทำงาน
- ดึงข้อมูลใหม่ทุก 60 วินาทีขณะหน้าแอปทำงาน
- คะแนนเป็นคะแนน rule-based จาก EMA, RSI, MACD, แท่งเทียน และ Bollinger-style bands
- สัญญาณ BUY/SELL ต้องได้คะแนนอย่างน้อย 90/100 และคะแนนฝั่งตรงข้ามต่างกันอย่างน้อย 25
- ตัวจับเวลานับจากสัญญาณใหม่ ไม่ได้ซิงก์กับเวลาปิดแท่งหรือเวลาหมดอายุจริงของ IQ Option
- บันทึก WIN/LOSS/DRAW ด้วยตนเอง หลังตรวจผลสัญญาแล้ว
- ข้อมูล key และประวัติเก็บใน localStorage ของเบราว์เซอร์นี้

ข้อควรระวัง
- V2 นี้เป็นเครื่องมือ rule-based ไม่ใช่โมเดล AI ที่ฝึกแล้ว และคะแนน 90 ไม่ได้แปลว่าชนะ 90%
- ไม่มีการรับประกันผลกำไร
- Web Notification อาจไม่ทำงานเมื่อ Android ปิดแอป/จำกัดการทำงานเบื้องหลัง
- อย่าเก็บ API key บนเครื่องสาธารณะ และอย่าแชร์ URL repository แบบ public หากใส่ key ลงในโค้ด (แอปนี้ไม่ได้ฝัง key ใน source)
- ทดสอบบัญชีทดลองและเก็บผลหลายร้อยสัญญาณก่อนใช้เงินจริง
