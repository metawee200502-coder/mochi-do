import { LinkButton } from "@/components/ui/Button";
import { Mascot } from "@/components/ui/Feedback";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <Mascot className="h-24" />
        <h1 className="text-3xl font-bold">หาไม่เจอเลย</h1>
        <p className="text-ink-muted">หน้านี้อาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง</p>
        <LinkButton href="/dashboard" icon="home">
          กลับหน้าแรก
        </LinkButton>
      </div>
    </main>
  );
}
