import type { Metadata } from "next";
import Link from "next/link";
import { acceptInvitation } from "@/actions/settings";
import { Logo } from "@/components/layout/Logo";
import { Button, LinkButton } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Field";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "คำเชิญเข้าทีม" };

/** Opened from an invite link. Signed-out visitors sign in (or up) first, then come back here. */
export default async function InviteScreen({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const back = encodeURIComponent(`/invite/${token}`);

  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-6">
      <Logo size={48} />
      <h1 className="text-3xl font-bold">คุณได้รับคำเชิญเข้าทีม</h1>
      <p className="text-ink-muted">เข้าร่วมแล้ว เพื่อนในทีมจะแท็กคุณในงานได้ และคุณเห็นงานที่ถูกแท็ก</p>
      {error && (
        <FormMessage tone="error">
          ลิงก์นี้ใช้ไม่ได้: อาจหมดอายุแล้ว หรือถูกส่งถึงอีเมลอื่น ขอลิงก์ใหม่จากเพื่อนได้เลย
        </FormMessage>
      )}
      {user ? (
        <form action={acceptInvitation.bind(null, token)}>
          <Button type="submit" size="lg" className="w-full">
            เข้าร่วมทีม
          </Button>
          <p className="mt-3 text-center text-sm text-ink-muted">เข้าสู่ระบบอยู่ในชื่อ {user.email}</p>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <LinkButton href={`/signup?next=${back}`} size="lg">
            สมัครแล้วเข้าร่วม
          </LinkButton>
          <Link href={`/login?next=${back}`} className="text-center font-bold">
            มีบัญชีแล้ว เข้าสู่ระบบ
          </Link>
        </div>
      )}
    </main>
  );
}
