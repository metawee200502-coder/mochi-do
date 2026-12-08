import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { Mascot } from "@/components/ui/Feedback";

/**
 * Sign-in pages. Desktop (design Web 01): a pink brand panel on the left, the form on the right.
 * Phone: just the form, full screen.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh">
      <section
        aria-hidden="true"
        className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-primary p-12 xl:flex"
      >
        <div className="flex items-center gap-3">
          <Logo size={44} />
          <span className="font-heading text-2xl font-bold">Mochi Do</span>
        </div>
        <div className="flex max-w-md flex-col gap-4">
          <p className="font-heading text-5xl leading-tight font-bold">งานเยอะแค่ไหน ก็ค่อย ๆ ติ๊กไปด้วยกัน</p>
          <p className="text-lg">จดงาน ตั้งกำหนดส่ง แท็กเพื่อน แล้วดูความคืบหน้าในที่เดียว</p>
        </div>
        <Mascot className="h-40 self-end" />
      </section>
      <section className="safe-top flex flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">{children}</div>
        <Link href="/privacy" className="mt-8 text-sm text-ink-muted underline">
          นโยบายความเป็นส่วนตัว
        </Link>
      </section>
    </main>
  );
}
