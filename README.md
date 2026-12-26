# ALIEN WATCH: AWAKENING — BEN 10 CLASSIC EDITION

เกมแอ็กชันผจญภัย 3D มุมมองบุคคลที่สาม (Third-Person Open World Transformation Action Adventure) ที่ยึดระบบแปลงร่าง **Ben 10 Classic (Original Series — Ben Tennyson วัยเด็ก)** พร้อมระบบ **Dynamic GLB/GLTF Model Loader**, **Animation Controller**, **PlayerFormManager** และ **Developer Asset Manager** สำหรับนำเข้าโมเดล 3D ที่คุณจัดหาเอง

---

## รายชื่อเอเลี่ยนทั้ง 10 ตัว (Ben 10 Classic)

| ลำดับ | ชื่อเอเลี่ยน | เผ่าพันธุ์ | โฟลเดอร์โมเดล 3D | ความสามารถหลักตามต้นฉบับ |
| :--- | :--- | :--- | :--- | :--- |
| 01 | **Heatblast** | Pyronite | `public/assets/aliens/heatblast/model.glb` | Fireball, Fire Blast, Fire Propulsion (บินด้วยไฟ), Supernova Flame Manipulation |
| 02 | **Wildmutt** | Vulpimancer | `public/assets/aliens/wildmutt/model.glb` | Feral Claw Strike, Enhanced Agility Pounce, Sensory Tracking (ตรวจจับศัตรู), Apex Primal Roar |
| 03 | **Diamondhead** | Petrosapien | `public/assets/aliens/diamondhead/model.glb` | Crystal Projectile, Crystal Shield, Crystal Spike, Diamond Prism Cataclysm |
| 04 | **XLR8** | Kineceleran | `public/assets/aliens/xlr8/model.glb` | Rapid Attack, Speed Dash, Hyper-Speed Slow-Motion (ชะลอเวลาศัตรู), Mach Cyclone Vortex |
| 05 | **Grey Matter** | Galvan | `public/assets/aliens/greymatter/model.glb` | ขนาดตัวจิ๋ว (ลอดช่องแคบได้), Micro Circuit Disruption, Hack Technology, Galvan Master Override |
| 06 | **Four Arms** | Tetramand | `public/assets/aliens/fourarms/model.glb` | Heavy Punch Combo, Ground Slam, Powerful Jump (กระโดดสูงมาก), Tetramand Sonic Clap |
| 07 | **Stinkfly** | Lepidopterran | `public/assets/aliens/stinkfly/model.glb` | Acid Slime (เมือกกรด), Aerial Flight Surge (บินสำรวจ), Aerial Tail Dive, Acidic Slime Rain |
| 08 | **Ripjaws** | Piscciss Volann | `public/assets/aliens/ripjaws/model.glb` | Powerful Bite, Aquatic Speed Lunge, Aquatic Adaptation (ว่ายน้ำเร็วและฟื้นฟู HP ในบึงน้ำ) |
| 09 | **Upgrade** | Galvanic Mechamorph | `public/assets/aliens/upgrade/model.glb` | Energy Projectile (ลำแสงตา), Technological Assimilation, Liquid Metal Morph, Mechamorph Overdrive |
| 10 | **Ghostfreak** | Ectonurite | `public/assets/aliens/ghostfreak/model.glb` | Shadow Claw Strike, Invisibility & Intangibility (ล่องหน+ทะลุการโจมตี), Spectral Possession, Flight |

---

## คู่มือการนำโมเดล 3D (GLB / GLTF) เข้าไปใส่ในเกม

### ขั้นตอนที่ 1: เตรียมไฟล์โมเดล 3D
- รองรับไฟล์ **`.glb`** (แนะนำมากที่สุด เพราะรวม Mesh, Skeleton, Animation และ Textures ไว้ในไฟล์เดียว) และ **`.gltf`**
- ควรใช้โมเดลที่มี **Skeleton / SkinnedMesh** และ **Animation Clips** ฝังมาในไฟล์ เช่น `Idle`, `Walk`, `Run`, `Jump`, `Attack`, `Skill`, `Fly`, `Swim`, `Transform`

### ขั้นตอนที่ 2: วางไฟล์ลงในโฟลเดอร์ที่กำหนด
นำไฟล์โมเดลของแต่ละตัวไปวางตามโครงสร้างนี้ (ตั้งชื่อไฟล์ว่า `model.glb` หรือ `model.gltf`):

```text
public/
  assets/
    aliens/
      heatblast/model.glb
      wildmutt/model.glb
      diamondhead/model.glb
      xlr8/model.glb
      greymatter/model.glb
      fourarms/model.glb
      stinkfly/model.glb
      ripjaws/model.glb
      upgrade/model.glb
      ghostfreak/model.glb
    animations/
    sounds/
    textures/
    effects/
```

> **หมายเหตุสำคัญ:** หากยังไม่ได้วางไฟล์โมเดลของเอเลี่ยนตัวใด เกมจะแสดงสถานะ **`MISSING`** พร้อมแจ้งชื่อไฟล์ที่ขาดอย่างชัดเจน และแสดง Hologram Marker ขณะเล่น เพื่อให้ระบบฟิสิกส์ การต่อสู้ และสกิลยังทดสอบได้ตามปกติโดยไม่นำโมเดลตัวอื่นมาแทน

### ขั้นตอนที่ 3: ตรวจสอบโมเดลใน Developer Asset Manager (ไม่ต้องเริ่มเกมใหม่!)
1. เปิดเกมแล้วกดปุ่ม **Developer Asset Manager** จากหน้า Main Menu, หน้า Pause Menu หรือกดปุ่ม **`M`** ระหว่างเล่นเกม
2. กดปุ่ม **Validate All Assets** (หรือเลือกเอเลี่ยนทีละตัวแล้วกด **Reload Model**)
3. ตรวจสอบสถานะของแต่ละตัว:
   - **`LOADED`** (สีเขียว) — โหลดไฟล์โมเดลสำเร็จ พร้อมแสดงจำนวน Mesh, SkinnedMesh, Materials, Textures และรายชื่อ **Animation Clips** ที่ตรวจพบ
   - **`MISSING`** (สีส้ม) — ยังไม่พบไฟล์ที่ `public/assets/aliens/<id>/model.glb`
   - **`ERROR`** (สีแดง) — ไฟล์เสียหายหรือไม่ใช่รูปแบบ GLB/GLTF ที่ถูกต้อง
4. ปรับแต่งขนาดและตำแหน่งของแต่ละโมเดลได้ทันที:
   - ใช้สไลเดอร์ **Scale**, **Offset X / Y / Z**, **Rotation Y** ดูพรีวิว 3D แบบเรียลไทม์ (ระบบบันทึกค่าลง LocalStorage อัตโนมัติ)
   - หากชื่อ Animation Clip ในโมเดลไม่ตรงกับชื่อมาตรฐาน สามารถเลือกจับคู่เองได้ในส่วน **Animation Clip Mapping**
5. หากต้องการฝังค่า Scale/Offset ถาวรลงโค้ดสำหรับการ Deploy จริง ให้แก้ไขที่ไฟล์กลางไฟล์เดียวคือ `src/game/aliens/alienData.ts`

---

## การควบคุม (Controls)

### Desktop (Keyboard + Mouse)
- `W A S D` — เคลื่อนที่ตามทิศทางกล้อง
- `SHIFT` — วิ่งเร็ว
- `SPACE` — กระโดด / Double Jump / กดค้างเพื่อบิน (Heatblast, Stinkfly, Ghostfreak)
- `ลากเมาส์ซ้าย` / `Scroll` — หมุนกล้อง 360° และซูม
- `Q` — เปิด/ปิดหน้าปัด **Classic Omnitrix**
- `F` / `คลิกขวา` — Basic Attack / Combo
- `1` — Secondary Ability
- `2` — Special Ability
- `R` — Ultimate Ability
- `C` — Dodge Roll
- `TAB` — Lock-on ศัตรู
- `E` — พูดคุย NPC
- `H` — คืนร่าง Ben Tennyson
- `M` — เปิด/ปิด **Developer Asset Manager**
- `ESC` — Pause Menu

### Mobile / Tablet
- Virtual Joystick ซ้าย + ลากหน้าจอขวาหมุนกล้อง + ปุ่ม Omnitrix, กระโดด, โจมตี และสกิลครบชุด

---

## วิธีติดตั้ง รัน และ Deploy

```bash
# ติดตั้ง Dependencies
npm install

# รัน Development Server
npm run dev

# ตรวจสอบ TypeScript และ Build Production
npm run build

# ทดสอบ Production Build
npm run preview
```

### Deploy ขึ้น Vercel
1. Push โค้ด (รวมไฟล์ `.glb` ใน `public/assets/aliens/...`) ขึ้น GitHub
2. Import Repository ที่ [vercel.com](https://vercel.com) (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`)
3. กด **Deploy** ได้ทันที
