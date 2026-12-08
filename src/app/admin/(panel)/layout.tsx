import type { ReactNode } from "react";
import { adminLogout } from "@/actions/auth";
import { Logo } from "@/components/layout/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Feedback";
import { Icon } from "@/components/ui/Icon";
import { isAdmin, requireProfile } from "@/lib/data/session";

/** Admin app shell: its own top bar (no to-do menus). Non-admins see a "no access" screen. */
export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const [me, admin] = await Promise.all([requireProfile(), isAdmin()]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="safe-top sticky top-0 z-30 border-b-[1.5px] border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-3 px-4 md:px-8">
          <Logo size={36} />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-heading text-lg font-bold">Mochi Do</span>
            <span className="text-xs font-bold tracking-wide text-ink-muted uppercase">Admin</span>
          </span>
          <span className="ml-auto flex min-w-0 items-center gap-2">
            <Avatar person={me} size="sm" />
            <span className="hidden max-w-[180px] truncate text-sm font-bold sm:inline">{me.nickname}</span>
            <form action={adminLogout}>
              <button
                type="submit"
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
                className="grid size-10 place-items-center rounded-sm text-ink-muted hover:bg-primary-soft hover:text-ink"
              >
                <Icon name="logout" size={18} />
              </button>
            </form>
          </span>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 pb-16 md:px-8 md:pt-8">
        {admin ? children : <NoAccess email={me.email} />}
      </main>
    </div>
  );
}

function NoAccess({ email }: { email: string }) {
  return (
    <Card className="mx-auto mt-10 flex max-w-md flex-col items-center gap-4 text-center">
      <span className="grid size-16 place-items-center rounded-full border-2 border-danger bg-danger-soft text-danger" aria-hidden="true">
        <Icon name="x" size={30} strokeWidth={3} />
      </span>
      <h1 className="text-2xl font-bold">บัญชีนี้ไม่มีสิทธิ์เข้าหน้าแอดมิน</h1>
      <p className="text-ink-muted">
        คุณเข้าสู่ระบบด้วย <b className="text-ink">{email}</b> ซึ่งไม่ได้เป็นผู้ดูแล ลองออกจากระบบแล้วเข้าด้วยบัญชีแอดมินนะ
      </p>
      <form action={adminLogout} className="w-full">
        <Button type="submit" className="w-full" icon="logout">
          ออกจากระบบ แล้วใช้บัญชีอื่น
        </Button>
      </form>
    </Card>
  );
}
