import type { Metadata } from "next";
import Link from "next/link";
import { cancelJoinRequest, joinTeamByCode } from "@/actions/settings";
import { Logo } from "@/components/layout/Logo";
import { Button, LinkButton } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Field";
import { getTeamByJoinCode } from "@/lib/data/people";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "เข้าร่วมทีม" };

const errorText: Record<string, string> = {
  "1": "ลิงก์นี้ใช้ไม่ได้แล้ว: เจ้าของทีมอาจปิดหรือเปลี่ยนลิงก์ ขอลิงก์ใหม่จากเพื่อนได้เลย",
  full: "ทีมนี้มีสมาชิกครบ 50 คนแล้ว",
};

/**
 * Opened from a team join link (/join/K7MQ2XRA).
 *   signed out          → sign up / log in, then come back here
 *   link is open        → "เข้าร่วมทีม" joins straight away
 *   needs approval      → "ขอเข้าร่วม" sends a request, then this page shows "waiting"
 */
export default async function JoinScreen({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { code } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const back = encodeURIComponent(`/join/${code}`);
  const team = user ? await getTeamByJoinCode(code) : null;

  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-6">
      <Logo size={48} />

      {!user ? (
        <>
          <h1 className="text-3xl font-bold">มีคนชวนคุณเข้าทีม</h1>
          <p className="text-ink-muted">สมัครหรือเข้าสู่ระบบก่อน แล้วระบบจะพากลับมาหน้านี้เพื่อเข้าร่วมทีม</p>
          <div className="flex flex-col gap-3">
            <LinkButton href={`/signup?next=${back}`} size="lg">
              สมัครแล้วเข้าร่วม
            </LinkButton>
            <Link href={`/login?next=${back}`} className="text-center font-bold">
              มีบัญชีแล้ว เข้าสู่ระบบ
            </Link>
          </div>
        </>
      ) : !team ? (
        <>
          <h1 className="text-3xl font-bold">ลิงก์นี้ใช้ไม่ได้</h1>
          <p className="text-ink-muted">เจ้าของทีมอาจปิดลิงก์ หรือสร้างลิงก์ใหม่แทนแล้ว ขอลิงก์ล่าสุดจากเพื่อนได้เลย</p>
          <LinkButton href="/dashboard" variant="secondary">
            กลับหน้าแรก
          </LinkButton>
        </>
      ) : team.alreadyMember ? (
        <>
          <h1 className="text-3xl font-bold">คุณอยู่ในทีม “{team.teamName}” แล้ว</h1>
          <LinkButton href="/settings/team">ดูสมาชิกในทีม</LinkButton>
        </>
      ) : team.alreadyRequested ? (
        <>
          <h1 className="text-3xl font-bold">ส่งคำขอแล้ว รออนุมัตินะ</h1>
          <p className="text-ink-muted">
            เมื่อ {team.ownerNickname} อนุมัติ คุณจะอยู่ในทีม “{team.teamName}” และเห็นงานที่เพื่อนแท็กคุณ
          </p>
          <LinkButton href="/dashboard">ไปหน้าแรกระหว่างรอ</LinkButton>
          <form action={cancelJoinRequest.bind(null, code, team.teamId)}>
            <Button type="submit" variant="ghost" className="w-full">
              ยกเลิกคำขอ
            </Button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">เข้าร่วมทีม “{team.teamName}”</h1>
          <p className="text-ink-muted">
            ทีมของ {team.ownerNickname} · สมาชิก {team.memberCount} คน
            <br />
            {team.requiresApproval
              ? "ทีมนี้ต้องให้เจ้าของทีมอนุมัติก่อน กดขอเข้าร่วมแล้วรอสักครู่"
              : "เข้าร่วมแล้ว เพื่อนในทีมจะแท็กคุณในงานได้ และคุณเห็นงานที่ถูกแท็ก"}
          </p>
          {error && <FormMessage tone="error">{errorText[error] ?? errorText["1"]}</FormMessage>}
          <form action={joinTeamByCode.bind(null, code)}>
            <Button type="submit" size="lg" className="w-full">
              {team.requiresApproval ? "ขอเข้าร่วม" : "เข้าร่วมทีม"}
            </Button>
          </form>
          <p className="text-center text-sm text-ink-muted">เข้าสู่ระบบอยู่ในชื่อ {user.email}</p>
        </>
      )}
    </main>
  );
}
