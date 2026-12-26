# ALIEN WATCH: AWAKENING

เกมแอ็กชันผจญภัย 3D มุมมองบุคคลที่สาม (Third-Person Open World Transformation Action Adventure) บนเว็บที่เล่นได้จริง สร้างด้วย React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Rapier Physics, Zustand และ Web Audio API

---

## ฟีเจอร์หลักของเกม

- **โลกเปิด 3D แห่ง NOVA FRONTIER (5 เขตเชื่อมต่อกัน)**:
  1. **NOVA CITY** — เมืองอนาคต, ยานลอยฟ้า, อนุสาวรีย์ Alien Watch และ NPC
  2. **CRYSTAL FOREST** — ป่าคริสตัลเรืองแสงและพืชต่างดาว
  3. **VOLCANIC WASTELAND** — แอ่งภูเขาไฟ, เสาหินบะซอลต์ และบอส **MAGMA OVERLORD**
  4. **FROZEN PEAK** — ยอดเขาน้ำแข็งและบอส **FROST LEVIATHAN**
  5. **ALIEN RUINS** — ซากอารยธรรมต่างดาว, วงแหวนมิติ และบอสสูงสุด **VOID SOVEREIGN**

- **ระบบ ALIEN WATCH & 10 ร่างต่างดาวต้นฉบับ (โมเดล 3D เฉพาะตัวทุกตัว)**:
  1. **IGNITOR** (FIRE) — Fire Punch, Flame Burst, Inferno Wave, Ultimate: *METEOR EXPLOSION*
  2. **AQUABITE** (WATER) — Water Projectile, Water Dash, Hydro Shield, Ultimate: *TSUNAMI CRASH*
  3. **TITAN ROCK** (EARTH) — Heavy Punch, Ground Slam, Rock Shield, Ultimate: *EARTHQUAKE*
  4. **FLASHER** (SPEED) — Rapid Strike, Speed Dash, Afterimage, Ultimate: *SONIC BREAK*
  5. **PSYCHON** (PSYCHIC) — Psychic Blast, Telekinesis, Gravity Field, Ultimate: *MIND COLLAPSE*
  6. **SKY FANG** (AIR) — Wind Blade, Flight Surge (บินได้), Aerial Dive, Ultimate: *STORM DEVASTATION*
  7. **VOLTEX** (ELECTRIC) — Electric Bolt, Thunder Dash, EMP Shockwave, Ultimate: *LIGHTNING APOCALYPSE*
  8. **NIGHTMARE** (SHADOW) — Shadow Strike, Shadow Cloak (พรางตัว), Dark Teleport, Ultimate: *VOID EXECUTION*
  9. **THORN** (NATURE) — Vine Whip, Root Trap, Nature Regeneration, Ultimate: *FOREST WRATH*
  10. **COSMOR** (COSMIC) — Cosmic Beam, Energy Shield, Gravity Crush, Ultimate: *COSMIC ANNIHILATION*

- **ระบบการแปลงร่าง 3D เต็มรูปแบบ**: แสงนาฬิกา, วงแหวนโฮโลแกรม, ลำแสงพลังงาน, Particle Explosion และ Camera Shake
- **ระบบต่อสู้และ AI ศัตรู 6 ประเภท + บอส 3 ตน** พร้อม Phase Change, Lock-On, Combo, Knockback, Stun และ Floating Damage
- **เนื้อเรื่อง 5 Chapters + ภารกิจเสริม/สำรวจ/เก็บ Energy Core + ระบบ Mastery & อัปเกรดนาฬิกา**
- **ระบบเสียงสังเคราะห์ Web Audio API ต้นฉบับ** (BGM, Footsteps, Jump, Attack, Skills, Watch Dial, Transform, Boss Roar)
- **ระบบ Save / Auto-Save ผ่าน LocalStorage** และปรับคุณภาพกราฟิก **LOW / MEDIUM / HIGH**
- **รองรับทั้ง Desktop และ Mobile** (Virtual Joystick, Touch Camera Drag และปุ่ม Action)

---

## การควบคุม (Controls)

### Desktop (Keyboard + Mouse)
- `W A S D` / ปุ่มลูกศร — เคลื่อนที่ตามทิศทางกล้อง
- `SHIFT` — วิ่งเร็ว (Sprint)
- `SPACE` — กระโดด / Double Jump / กดค้างเพื่อบิน (สำหรับร่างที่บินได้)
- `ลากเมาส์ซ้าย` — หมุนกล้อง 360°
- `Scroll เมาส์` — ซูมเข้า-ออก
- `Q` — เปิด/ปิดหน้าปัด **Alien Watch** (เลือก 1 ใน 10 ร่าง)
- `F` หรือ `คลิกขวา` — โจมตีปกติ / คอมโบ
- `1` / `2` — ใช้สกิลพิเศษ
- `R` — ใช้ท่าไม้ตาย (**Ultimate**)
- `C` หรือ `CTRL` — กลิ้งหลบ (Dodge)
- `TAB` — ล็อคเป้าศัตรู (Lock-on)
- `E` — พูดคุยกับ NPC
- `H` — คืนร่างมนุษย์
- `ESC` — เปิดเมนูหยุดเกม (Missions / Upgrades / Inventory / Settings / Save)

### Mobile / Tablet
- **Virtual Joystick ด้านซ้าย** — เคลื่อนที่
- **ลากหน้าจอด้านขวา** — หมุนกล้อง
- **ปุ่ม Action ด้านขวา** — Alien Watch, กระโดด, โจมตี, สกิล 1, สกิล 2 และ Ultimate

---

## วิธีติดตั้งและรันโปรเจกต์

```bash
# 1. ติดตั้ง Dependencies
npm install

# 2. รันเซิร์ฟเวอร์พัฒนา (Development)
npm run dev

# 3. ตรวจสอบ TypeScript และ Build สำหรับ Production
npm run build

# 4. พรีวิว Production Build
npm run preview
```

---

## วิธี Deploy ขึ้น Vercel

1. Push โปรเจกต์ขึ้น GitHub Repository
2. เข้าสู่ [vercel.com](https://vercel.com) → **Add New Project** → เลือก Repository `alien-watch`
3. ตั้งค่า Framework Preset เป็น **Vite** (Build Command: `npm run build`, Output Directory: `dist`)
4. กด **Deploy** ได้ทันที (รองรับ SPA Routing ผ่าน `vercel.json` เรียบร้อยแล้ว)
