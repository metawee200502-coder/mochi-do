import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Feedback";
import { Logo } from "@/components/layout/Logo";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "ตั้งค่าครั้งแรก" };

/** Shown instead of the app until .env.local has the Supabase keys. */
export default function SetupScreen() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 p-6 md:p-10">
      <div className="flex items-center gap-3">
        <Logo />
        <h1 className="text-3xl font-bold">ตั้งค่า Mochi Do</h1>
      </div>
      {isSupabaseConfigured ? (
        <Card>
          <p className="font-bold">เชื่อมต่อ Supabase แล้ว</p>
          <Link href="/login">ไปหน้าเข้าสู่ระบบ</Link>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 leading-relaxed">
          <p>แอปยังไม่ได้เชื่อมกับฐานข้อมูล Supabase ทำตามนี้ครั้งเดียว:</p>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>สร้างโปรเจกต์ฟรีที่ supabase.com (เลือก region Singapore)</li>
            <li>
              รันไฟล์ใน <code>supabase/migrations</code> ตามลำดับ แล้วรัน <code>supabase/seed.sql</code> (ดูขั้นตอนใน README)
            </li>
            <li>
              คัดลอก <code>.env.example</code> เป็น <code>.env.local</code> แล้วใส่ Project URL กับ anon key จากหน้า Project Settings → API
            </li>
            <li>
              หยุดแล้วรัน <code>npm run dev</code> ใหม่
            </li>
          </ol>
        </Card>
      )}
    </main>
  );
}
