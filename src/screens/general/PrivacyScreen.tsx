import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "นโยบายความเป็นส่วนตัว" };

const updated = "8 ธันวาคม 2569";

/** Public privacy policy (also the link Google's sign-in consent screen points to). */
export default function PrivacyScreen() {
  return (
    <main id="main" className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-10">
      <Link href="/" className="flex items-center gap-3 self-start">
        <Logo size={36} />
        <span className="font-heading text-xl font-bold">Mochi Do</span>
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">นโยบายความเป็นส่วนตัว</h1>
        <p className="text-sm text-ink-muted">ปรับปรุงล่าสุด {updated}</p>
      </header>

      <Section title="Mochi Do คืออะไร">
        Mochi Do เป็นเว็บแอปจัดการงานสำหรับทำงานร่วมกับเพื่อน จัดทำเป็นโปรเจกต์ทดสอบ ไม่มีโฆษณาและไม่เก็บค่าบริการ
      </Section>

      <Section title="ข้อมูลที่เราเก็บ">
        <ul className="list-disc space-y-1 pl-5">
          <li>อีเมล ชื่อเล่น และรูปโปรไฟล์ (ถ้าเข้าสู่ระบบด้วย Google จะได้จากบัญชี Google เฉพาะอีเมลและโปรไฟล์พื้นฐาน)</li>
          <li>งาน หมวดหมู่ งานย่อย และการตั้งค่าที่คุณสร้างในแอป</li>
          <li>ทีมที่คุณอยู่ และเพื่อนที่แท็กกันในงาน</li>
        </ul>
      </Section>

      <Section title="เราใช้ข้อมูลอย่างไร">
        ใช้เพื่อให้แอปทำงานเท่านั้น: แสดงงานของคุณ ส่งการแจ้งเตือนในแอป และให้เพื่อนในทีมเดียวกันเห็นงานที่แท็กกัน
        เราไม่ขาย ไม่แชร์ และไม่ใช้ข้อมูลของคุณเพื่อโฆษณา
      </Section>

      <Section title="ใครเห็นข้อมูลของคุณ">
        งานส่วนตัวเห็นได้เฉพาะคุณ งานที่แท็กเพื่อนจะเห็นได้เฉพาะคนที่ถูกแท็ก และสมาชิกในทีมเห็นชื่อเล่นและรูปโปรไฟล์ของกันและกัน
        ข้อมูลเก็บไว้บน Supabase โดยมีสิทธิ์การเข้าถึงคุมในระดับฐานข้อมูล
      </Section>

      <Section title="ลบบัญชีและข้อมูล">
        ลบงานได้เองทุกเมื่อในแอป หากต้องการลบบัญชีทั้งหมด ติดต่อผู้ดูแลผ่านอีเมลซัพพอร์ตที่แสดงในหน้าเข้าสู่ระบบด้วย Google
      </Section>

      <Link href="/login" className="font-bold text-primary-ink">
        ← กลับไปหน้าเข้าสู่ระบบ
      </Link>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="leading-relaxed">{children}</div>
    </section>
  );
}
