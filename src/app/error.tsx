"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Feedback";

/** Shown when a page fails to load data. Offers a retry instead of a blank screen. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="grid min-h-[60dvh] place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <Mascot className="h-20" />
        <h1 className="text-2xl font-bold">อุ๊ย มีบางอย่างผิดพลาด</h1>
        <p className="text-ink-muted">ลองอีกครั้งได้เลย ถ้ายังไม่หายลองเช็กอินเทอร์เน็ตดูนะ</p>
        <Button onClick={reset}>ลองอีกครั้ง</Button>
      </div>
    </main>
  );
}
