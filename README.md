# ระบบจัดการคลังสินค้าหลายสาขา

เว็บไซต์สำหรับตรวจสอบยอดสินค้าคงเหลือในแต่ละคลัง บันทึกการรับเข้า เบิกออก และโอนย้ายระหว่างคลัง พร้อมติดตามการขนส่งและตรวจสอบผู้ส่งและผู้รับย้อนหลัง

## สมาชิกในกลุ่ม

| ชื่อเล่น | ชื่อ-นามสกุล | รหัสนักศึกษา | หน้าที่ |
| --- | --- | --- | --- |
| ไนท์ | ธนวัต จันทรวงศ์ | 6840011046 | หัวหน้าทีม ดูแลระบบหลัก การเข้าสู่ระบบ และสิทธิ์ผู้ใช้ |
| บอส | ณภัทร พันทอง | 6840078213 | พัฒนาหน้าภาพรวมคลัง รายงาน และส่วนติดต่อผู้ใช้ |
| มี่ | อานัติ แห่งกลาง | 6840080358 | พัฒนาระบบจัดการสินค้า หมวดหมู่ และคู่ค้า |
| แม็ก | ธนพัฒน์ ศรีมุกดา | 6840081290 | พัฒนา API สำหรับรับเข้า เบิกออก และโอนย้ายสินค้า |
| ไบร์ท | รักษณัฎฐ์ เรืองขจร | 6840010856 | ออกแบบฐานข้อมูล บันทึกประวัติรายการ และทดสอบระบบ |
| นนท์ | วัชรากร ภิรมย์นก | 6840010899 | พัฒนาหน้าจัดการคลัง สต็อก และติดตามการขนส่ง |

## ติดตั้ง

ใช้ Node.js 22 ขึ้นไป, npm, MongoDB Community Server และ mongosh

```bash
git clone https://github.com/Micro4bit/Ecommerce_System.git
cd Ecommerce_System
npm ci
cp .env.example .env
```

ถ้ามีไฟล์ `.env` อยู่แล้วให้ใช้ไฟล์เดิม ตั้ง `WAREHOUSE_ADMIN_ID` เป็นเลข 10 หลักสำหรับบัญชีทดสอบก่อนสร้างฐานข้อมูลครั้งแรก ห้ามนำ `.env` ขึ้น Git

## รันบนเครื่อง

ระบบใช้ MongoDB Replica Set สำหรับบันทึกธุรกรรม หากยังไม่มี ให้เปิด Terminal แรกแล้วรันจากโฟลเดอร์โปรเจกต์

```bash
mkdir -p "$HOME/warehouse-mongo"
mongod --dbpath "$HOME/warehouse-mongo" --port 27018 --bind_ip 127.0.0.1 --replSet warehouse
```

เปิด Terminal ที่สองในโฟลเดอร์เดียวกัน ตั้งค่า Replica Set ครั้งแรกด้วยคำสั่งนี้

```bash
mongosh --port 27018 --eval 'rs.initiate({_id:"warehouse",members:[{_id:0,host:"localhost:27018"}]})'
```

รอให้ `mongosh --port 27018 --eval 'db.hello().isWritablePrimary'` แสดง `true` แล้วสร้างข้อมูลตัวอย่างและเปิดเว็บ

```bash
npm run seed
npm start
```

เปิด http://127.0.0.1:3000 แล้วเข้าสู่ระบบด้วยเลขที่ตั้งไว้ ครั้งถัดไปเปิด MongoDB ด้วยคำสั่งเดิมและรัน `npm start` ได้เลย

## รายการ API

ทุกเส้นทางขึ้นต้นด้วย `/api` เข้าสู่ระบบก่อนและใช้คุกกี้ `warehouse.sid` เดิม สำหรับ POST, PUT และ DELETE ให้ส่ง `X-Warehouse: 1` และ Body แบบ JSON ใช้ `{}` เมื่อไม่มีข้อมูลส่ง

| Method | Path | การทำงาน |
| --- | --- | --- |
| POST | `/auth/login`, `/auth/logout` | เข้าและออกจากระบบ |
| GET | `/auth/status`, `/auth/me` | ตรวจสถานะและดูบัญชี |
| GET | `/products`, `/products/:id` | ดูสินค้าทั้งหมดหรือรายชิ้น |
| POST | `/products` | เพิ่มสินค้า |
| PUT | `/products/:id` | แก้ไขสินค้า |
| DELETE | `/products/:id` | ลบหรือปิดใช้งานตามประวัติ |
| GET | `/dashboard`, `/reports` | ดูภาพรวมและรายงาน |
| GET | `/inventory`, `/orders`, `/transactions`, `/minimums`, `/activitylogs` | ดูยอดคงเหลือ รายการ ประวัติ และเกณฑ์ขั้นต่ำ รองรับ `/:id` |
| PUT | `/minimums` | ตั้งจำนวนขั้นต่ำ |
| POST | `/inventory/:action`, `/orders/:id/:action` | ทำรายการสต็อกและเปลี่ยนสถานะ ต้องส่ง `Idempotency-Key` |

`warehouses`, `categories`, `units`, `partners` และ `users` ใช้รูปแบบ CRUD เดียวกับ `products` ตามสิทธิ์ผู้ใช้ โดย `:id` คือค่า `_id` ของรายการ

ดู Schema ของสินค้าได้ที่ [models/index.js](models/index.js)
