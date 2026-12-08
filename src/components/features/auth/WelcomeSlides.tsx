"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Mascot } from "@/components/ui/Feedback";
import { Logo } from "@/components/layout/Logo";

const slides = [
  { title: "จดทุกงานไว้ที่เดียว", body: "แยกหมวด เรียน งาน ส่วนตัว สุขภาพ ตั้งกำหนดส่ง แล้วไม่ต้องกลัวลืมอีก", tone: "bg-primary-soft" },
  { title: "ชวนเพื่อนมาช่วยกัน", body: "แท็กเพื่อนในงานกลุ่ม คอมเมนต์คุยกัน เห็นสถานะงานของทุกคนพร้อมกัน", tone: "bg-study" },
  { title: "เห็นความคืบหน้าชัด ๆ", body: "สรุปรายสัปดาห์ สถิติส่งตรงเวลา และสตรีคทำงานต่อเนื่อง ให้กำลังใจตัวเอง", tone: "bg-done" },
];

export function WelcomeSlides({ finish }: { finish: (form: FormData) => Promise<void> }) {
  const [index, setIndex] = useState(0);
  const slide = slides[index]!;
  const last = index === slides.length - 1;

  return (
    <main id="main" className="safe-top mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-4 pb-8">
      <div className="flex items-center justify-between">
        <Logo size={36} />
        <form action={finish}>
          <input type="hidden" name="to" value="login" />
          <button type="submit" className="h-11 px-3 font-bold text-ink-muted">
            ข้าม
          </button>
        </form>
      </div>

      <section aria-roledescription="สไลด์" aria-label={`${index + 1} จาก ${slides.length}`} className="flex flex-1 flex-col justify-center gap-6">
        <div className={cn("grid aspect-square place-items-center rounded-[40px] border-2 border-ink", slide.tone)}>
          <Mascot className="h-32" />
        </div>
        <div className="flex flex-col gap-3 text-center">
          <h1 className="text-3xl font-bold">{slide.title}</h1>
          <p className="text-ink-muted">{slide.body}</p>
        </div>
        <div className="flex justify-center gap-2" aria-hidden="true">
          {slides.map((_, i) => (
            <span key={i} className={cn("h-2.5 rounded-chip transition-all", i === index ? "w-8 bg-ink" : "w-2.5 bg-line-strong")} />
          ))}
        </div>
      </section>

      {last ? (
        <div className="flex flex-col gap-3">
          <form action={finish}>
            <input type="hidden" name="to" value="signup" />
            <Button type="submit" size="lg" className="w-full">
              เริ่มใช้งานฟรี
            </Button>
          </form>
          <form action={finish}>
            <input type="hidden" name="to" value="login" />
            <Button type="submit" variant="ghost" className="w-full">
              มีบัญชีแล้ว เข้าสู่ระบบ
            </Button>
          </form>
        </div>
      ) : (
        <Button size="lg" onClick={() => setIndex((i) => i + 1)}>
          ถัดไป
        </Button>
      )}
    </main>
  );
}
