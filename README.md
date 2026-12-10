# Mochi Do 🍡

แอปจัดการงาน (To-Do) โทนชมพูนมพาสเทล สำหรับนักเรียน/นักศึกษา ทำงานเดี่ยวหรือทำงานกลุ่มกับเพื่อนได้
เป็น **เว็บแอปเดียวที่ responsive** — เปิดบนคอมจะเห็นหน้าตาแบบเว็บ (sidebar) เปิดบนมือถือจะเห็นหน้าตาแบบแอป (tab bar ด้านล่าง) และ **ติดตั้งลงหน้าจอโทรศัพท์ได้ (PWA)** โดยไม่ต้องผ่าน App Store

**ลองใช้งานจริง: https://mochi-do.vercel.app** — เข้าด้วย Google หรือบัญชีเดโม `mint@mochi.demo` / `mochi1234`
(มีเพื่อนเดโมอีก 4 คน: `pond`, `toey`, `jean`, `phum` @mochi.demo รหัสเดียวกัน)

| | |
|---|---|
| Frontend | Next.js 15 (App Router, Server Components, Server Actions), React 19, TypeScript strict |
| Styling | Tailwind CSS v4 — design tokens ทั้งหมดอยู่ใน `src/styles/globals.css` |
| Backend | Supabase — Postgres + Row Level Security, Auth, Realtime, pg_cron |
| Deploy | Vercel (ฟรี) + Supabase Free plan |
| Test | Vitest (domain logic + ทดสอบ contrast สีตาม WCAG AA) |

---

## ฟีเจอร์

- สมัคร / เข้าสู่ระบบ (อีเมล หรือ Google), ลืมรหัสผ่าน, หน้าแนะนำแอปครั้งแรก
- เพิ่ม/แก้ไข/ลบงาน (ลบแล้วกด “เลิกทำ” ได้ภายใน 6 วินาที), งานย่อย, ความสำคัญ, กำหนดส่ง, เตือนล่วงหน้า
- สถานะ 3 ขั้น: ยังไม่เริ่ม → กำลังทำ → เสร็จแล้ว (กดวงกลมหน้างานเพื่อเลื่อนสถานะ)
- หมวดหมู่สีพาสเทล, ค้นหา, กรองตามสถานะ/หมวด/กำหนดส่ง/คน (ตัวกรองอยู่ใน URL แชร์ลิงก์ได้)
- ทีม: ลิงก์/โค้ดเข้าทีมแบบ Google Drive (เลือกได้ว่า “ทุกคนที่มีลิงก์” หรือ “ต้องอนุมัติก่อน”, สร้างลิงก์ใหม่/ปิดลิงก์ได้), เชิญเฉพาะคนด้วยอีเมล, แท็กเพื่อนในงาน, คอมเมนต์
- การแจ้งเตือนในแอป (ใกล้ถึงกำหนด, เลยกำหนด, ถูกแท็ก, คอมเมนต์ใหม่, สถานะเปลี่ยน) อัปเดตแบบ realtime
- ปฏิทินรายเดือน, หน้าสรุปผล (กราฟ, % ส่งตรงเวลา, streak, แยกตามหมวด, คนที่ทำงานด้วย)
- PWA: ติดตั้งลงมือถือ, หน้า offline, ไอคอนแอป

---

## เริ่มใช้งาน (ประมาณ 15 นาที)

### 1. ติดตั้ง

ต้องมี Node.js 20 ขึ้นไป

```bash
npm install
```

### 2. สร้างโปรเจกต์ Supabase

1. สมัคร/เข้า <https://supabase.com> → **New project** (เลือก region Singapore จะเร็วสุดสำหรับไทย)
2. ไปที่ **SQL Editor** แล้วรันไฟล์ทีละไฟล์ **ตามลำดับ** (เปิดไฟล์ → คัดลอกทั้งหมด → วาง → Run)
   1. `supabase/migrations/20261208000001_schema.sql` — ตาราง
   2. `supabase/migrations/20261208000002_security.sql` — RLS (สิทธิ์การเข้าถึงข้อมูล)
   3. `supabase/migrations/20261208000003_functions.sql` — trigger, RPC, งานแจ้งเตือน
   4. `supabase/migrations/20261208000004_schedules.sql` — ตั้งเวลา pg_cron
      (ถ้าขึ้น error เรื่อง `cron` ให้ไปที่ **Database → Extensions** เปิด `pg_cron` ก่อน แล้วรันใหม่)
   5. *(ไม่บังคับ)* `supabase/seed.sql` — ข้อมูลตัวอย่าง 5 บัญชี 12 งาน สำหรับเดโม
3. ไปที่ **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000` (ตอน deploy ค่อยเปลี่ยนเป็นโดเมน Vercel)
   - Redirect URLs: เพิ่ม `http://localhost:3000/auth/callback` และ `https://<โดเมน-vercel>/auth/callback`
4. *(ไม่บังคับ)* ล็อกอินด้วย Google: **Authentication → Providers → Google** ใส่ Client ID/Secret จาก Google Cloud

### 3. ตั้งค่าตัวแปรสภาพแวดล้อม

```bash
cp .env.example .env.local
```

เปิด `.env.local` แล้วใส่ค่าจาก Supabase → **Project Settings → API**

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...          # ใช้ "anon public" key เท่านั้น
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> ⚠️ ห้ามใส่ `service_role` key ในโปรเจกต์นี้ — แอปไม่ต้องใช้ ทุกอย่างผ่าน RLS
> ถ้ายังไม่ได้ตั้งค่า แอปจะพาไปหน้า `/setup` ที่บอกวิธีตั้งค่าแทน

### 4. รัน

```bash
npm run dev
```

เปิด <http://localhost:3000>

**บัญชีเดโม** (ถ้ารัน `seed.sql`) — รหัสผ่าน `mochi1234` ทุกบัญชี

| อีเมล | ชื่อ |
|---|---|
| `mint@mochi.demo` | มิ้นท์ (บัญชีหลัก มีงานเยอะสุด) |
| `pond@mochi.demo` | ปอนด์ |
| `toey@mochi.demo` | เตย |
| `jean@mochi.demo` | จีน |
| `phum@mochi.demo` | ภูมิ |

---

## Deploy ขึ้น Vercel

1. push โค้ดขึ้น GitHub
2. <https://vercel.com/new> → Import repo นี้ (Vercel จะรู้เองว่าเป็น Next.js)
3. ใส่ Environment Variables 3 ตัวเหมือนใน `.env.local` โดย `NEXT_PUBLIC_SITE_URL` = `https://<ชื่อโปรเจกต์>.vercel.app`
4. Deploy
5. กลับไป Supabase → Authentication → URL Configuration เปลี่ยน Site URL เป็นโดเมน Vercel และเพิ่ม Redirect URL `/auth/callback`

### ติดตั้งลงมือถือ

- **Android (Chrome):** เปิดเว็บ → จะมีแถบ “ติดตั้งแอป” ขึ้นมา หรือเมนู ⋮ → *Install app*
- **iPhone (Safari):** ปุ่มแชร์ → *Add to Home Screen*

เปิดจากไอคอนบนหน้าจอจะเป็นแบบเต็มจอเหมือนแอปจริง
ทำ QR code ของลิงก์ Vercel แนบไปกับงานส่ง กรรมการสแกนแล้วลองได้ทันที

---

## คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | รันโหมดพัฒนา |
| `npm run build` / `npm start` | build และรันแบบ production |
| `npm run typecheck` | ตรวจ TypeScript |
| `npm run lint` | ตรวจ ESLint |
| `npm test` | รัน unit test (Vitest) |
| `npm run icons` | สร้างไอคอน PNG ใหม่จากโค้ด (ไม่ต้องลงโปรแกรมเพิ่ม) |
| `npm run db:types` | สร้าง type จากฐานข้อมูลจริง (ต้องมี Supabase CLI และ `supabase link` ก่อน) |

---

## โครงสร้างโปรเจกต์

```
├─ public/
│  ├─ icons/                 ไอคอนแอป (svg + png ที่สร้างจาก scripts/generate-icons.mjs)
│  └─ sw.js                  service worker: cache ไฟล์ static + หน้า offline
├─ scripts/generate-icons.mjs
├─ supabase/
│  ├─ migrations/            001 ตาราง · 002 RLS · 003 ฟังก์ชัน/trigger · 004 ตารางเวลา cron
│  ├─ seed.sql               ข้อมูลเดโม
│  └─ config.toml            สำหรับ Supabase CLI (ไม่บังคับ)
└─ src/
   ├─ middleware.ts          refresh session + กันหน้าที่ต้องล็อกอิน
   ├─ screens/               ── หน้าต่างๆ ของแอป (เปิดที่นี่ที่เดียวเห็นทุกหน้า) ──
   │  ├─ main/               DashboardScreen · CalendarScreen · ReportsScreen · NotificationsScreen
   │  ├─ tasks/              TasksScreen (รายการงาน) · NewTaskScreen · TaskDetailScreen
   │  ├─ settings/           SettingsScreen · Profile · Category · NotificationSettings · TeamSettings
   │  ├─ auth/               LoginScreen · SignupScreen · ResetPasswordScreen · WelcomeScreen
   │  ├─ team/               InviteScreen (คำเชิญทางอีเมล) · JoinScreen (ลิงก์/โค้ดเข้าทีม)
   │  ├─ admin/              AdminDashboardScreen · AdminLoginScreen
   │  └─ general/            OfflineScreen · PrivacyScreen · SetupScreen
   ├─ app/                   ── routing ของ Next.js: ชื่อโฟลเดอร์ = URL ──
   │                         page.tsx แต่ละไฟล์มีแค่บรรทัดเดียวที่ชี้ไปหน้าใน screens/
   │                         เช่น app/(app)/dashboard/page.tsx → /dashboard → screens/main/DashboardScreen.tsx
   │  ├─ (auth)/             กลุ่มหน้าล็อกอิน (วงเล็บ = จัดกลุ่ม ไม่อยู่ใน URL) layout มีแผงแบรนด์บนจอใหญ่
   │  ├─ (app)/              กลุ่มหน้าหลังล็อกอิน ใช้ layout ร่วม (sidebar / tab bar)
   │  ├─ admin/              แอปแอดมินที่ /admin
   │  ├─ welcome/ invite/ join/ setup/ offline/ privacy/ auth/callback/
   │  └─ layout.tsx          ฟอนต์ Mali + Anuphan, metadata, ToastProvider
   ├─ actions/               ── หลังบ้าน: Server Actions (เขียนข้อมูล) ──
   │                         auth · tasks · settings — ตรวจ input ด้วย zod ทุกครั้ง
   ├─ lib/
   │  ├─ data/               ── หลังบ้าน: อ่านข้อมูล (server-only) + แปลง row → type ──
   │  ├─ domain/             ── logic ล้วน ไม่ผูกกับ UI/DB (มี unit test) ──
   │  │                      types · dates (timezone) · tasks · calendar · schemas (zod)
   │  └─ supabase/           client ฝั่ง server / browser / middleware
   ├─ components/
   │  ├─ ui/                 ชิ้นส่วนพื้นฐาน: Button, Field, Chip, Sheet, Switch, Toast, Icon …
   │  ├─ layout/             WebSidebar, MobileNav, PageHeader, Pwa, RealtimeRefresher
   │  └─ features/           ชิ้นส่วนตามฟีเจอร์: tasks · auth · notifications · settings
   └─ styles/
      ├─ globals.css         design tokens (สี ฟอนต์ มุมโค้ง เงา breakpoint)
      └─ tokens.ts           สำเนา token ฝั่ง JS + test contrast
```

### หลักการออกแบบโค้ด

- **แยกชั้นชัดเจน:** `domain` (logic ล้วน) → `data` (อ่าน) / `actions` (เขียน) → `components` → `app` (หน้า)
- **ความปลอดภัยอยู่ที่ฐานข้อมูล:** ทุกตารางเปิด RLS ผู้ใช้เห็นเฉพาะงานตัวเอง งานที่ถูกแท็ก และคนในทีมเดียวกัน — ต่อให้เรียก API ตรงก็ข้ามไม่ได้
- **Responsive ด้วยโค้ดชุดเดียว:** มือถือ < 768px (tab bar + ปุ่มเพิ่มลอย), แท็บเล็ต 768–1199px (แถบไอคอน), คอม ≥ 1200px (sidebar เต็ม) — ฟอร์มเพิ่มงานเป็น bottom sheet บนมือถือ และ side panel บนคอม
- **Accessibility:** ปุ่มสูงอย่างน้อย 44px, focus ring ชัด, ทุกปุ่มไอคอนมี label, สีผ่าน WCAG AA (มี test), รองรับ reduced motion, ช่องกรอก 16px (iOS ไม่ซูม)
- **เวลา:** คำนวณ “วันนี้/เลยกำหนด” ตาม timezone ของผู้ใช้ (ค่าเริ่มต้น Asia/Bangkok) ทั้งในแอปและใน SQL

### ข้อจำกัดที่รู้อยู่

- ลิงก์เชิญเพื่อนต้อง **คัดลอกไปส่งเอง** (LINE/แชต) แอปยังไม่ส่งอีเมลเชิญให้อัตโนมัติ
- การแจ้งเตือนแสดง **ในแอป** (realtime) ยังไม่มี push notification บนมือถือ
- ตัวเลือกธีมสีบันทึกได้แล้ว แต่ตอนนี้แอปแสดงธีมชมพูนมธีมเดียว
