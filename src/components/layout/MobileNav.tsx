"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import type { Person } from "@/lib/domain/types";
import { isActive, tabNav } from "./nav";
import { Logo } from "./Logo";

/** Phone-only top bar: logo, notifications bell with unread count, avatar. */
export function MobileHeader({ me, unread }: { me: Person; unread: number }) {
  return (
    <header className="safe-top sticky top-0 z-30 flex items-center gap-3 border-b-[1.5px] border-line-soft bg-app/90 px-4 py-2 backdrop-blur md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2 no-underline" aria-label="Mochi Do หน้าแรก">
        <Logo size={32} />
        <span className="font-heading text-lg font-bold text-ink">Mochi Do</span>
      </Link>
      <Link
        href="/notifications"
        className="relative ml-auto grid size-11 place-items-center rounded-sm text-ink"
        aria-label={unread ? `การแจ้งเตือน ยังไม่อ่าน ${unread} รายการ` : "การแจ้งเตือน"}
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 grid min-w-4.5 place-items-center rounded-chip bg-danger px-1 text-[10px] font-bold text-surface">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
      <Link href="/settings/profile" aria-label="โปรไฟล์ของฉัน">
        <Avatar person={me} size="sm" />
      </Link>
    </header>
  );
}

/** Phone-only bottom tab bar (5 tabs), kept clear of the iPhone home indicator. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="เมนูหลัก"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-line bg-surface md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabNav.map((item) => {
          const active = isActive(item, pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold no-underline",
                  active ? "text-ink" : "text-ink-muted",
                )}
              >
                <span className={cn("grid h-8 w-12 place-items-center rounded-chip", active && "bg-primary")}>
                  <Icon name={item.icon} size={20} />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Phone-only floating "add task" button, above the tab bar, in thumb reach. */
export function AddTaskFab() {
  const pathname = usePathname();
  // Hidden on a task's own page (and /tasks/new): there the status bar sits at the bottom and the button would cover it.
  if (/^\/tasks\/[^/]+/.test(pathname) || pathname.startsWith("/settings")) return null;
  return (
    <Link
      href="/tasks/new"
      aria-label="เพิ่มงานใหม่"
      className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full border-2 border-ink bg-primary text-ink shadow-sticker press md:hidden"
    >
      <Icon name="plus" size={26} strokeWidth={2.8} />
    </Link>
  );
}
