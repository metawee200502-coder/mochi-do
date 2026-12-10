import type { Metadata } from "next";
import { Mascot } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "ออฟไลน์" };

/** Cached by the service worker and shown when there is no connection. */
export default function OfflineScreen() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <Mascot className="h-24" />
        <h1 className="text-3xl font-bold">ตอนนี้ออฟไลน์อยู่</h1>
        <p className="text-ink-muted">ต่ออินเทอร์เน็ตอีกครั้ง แล้วงานของคุณจะกลับมาเหมือนเดิม</p>
      </div>
    </main>
  );
}
