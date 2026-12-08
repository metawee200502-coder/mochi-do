"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import type { Category, Person } from "@/lib/domain/types";
import { categoryDot } from "@/components/features/tasks/categoryStyle";
import { adminNav, isActive, sidebarNav } from "./nav";
import { Logo } from "./Logo";

interface Props {
  me: Person;
  categories: Category[];
  teammates: Person[];
  unread: number;
  isAdmin?: boolean;
}

/**
 * Tablet (768–1199px): icon-only rail.  Desktop (≥1200px): full sidebar with categories and team.
 * Hidden on phones, where MobileTabBar takes over.
 */
export function WebSidebar({ me, categories, teammates, unread, isAdmin = false }: Props) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 border-r-[1.5px] border-line bg-surface px-3 py-5 md:flex md:w-[84px] xl:w-[260px] xl:px-5">
      <Link href="/dashboard" className="flex items-center gap-2 px-2 no-underline" aria-label="Mochi Do หน้าแรก">
        <Logo />
        <span className="hidden font-heading text-xl font-bold text-ink xl:inline">Mochi Do</span>
      </Link>

      <nav aria-label="เมนูหลัก" className="flex flex-col gap-1">
        {(isAdmin ? [...sidebarNav, adminNav] : sidebarNav).map((item) => {
          const active = isActive(item, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={cn(
                "relative flex h-12 items-center justify-center gap-3 rounded-md px-3 font-bold no-underline xl:justify-start",
                active ? "border-2 border-ink bg-primary text-ink" : "text-ink-muted hover:bg-primary-soft hover:text-ink",
              )}
            >
              <Icon name={item.icon} />
              <span className="hidden xl:inline">{item.label}</span>
              {item.href === "/notifications" && unread > 0 && (
                <span className="absolute top-1.5 right-1.5 grid min-w-5 place-items-center rounded-chip bg-danger px-1 text-[11px] font-bold text-surface xl:static xl:ml-auto">
                  {unread > 99 ? "99+" : unread}
                  <span className="sr-only"> รายการที่ยังไม่อ่าน</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <section className="hidden flex-col gap-1 xl:flex" aria-labelledby="sidebar-categories">
        <div className="flex items-center justify-between px-3">
          <h2 id="sidebar-categories" className="font-sans text-xs font-bold tracking-wide text-ink-muted uppercase">
            หมวดหมู่
          </h2>
          <Link href="/settings/categories" className="text-xs font-bold">
            จัดการ
          </Link>
        </div>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/tasks?category=${c.id}`}
            className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold text-ink no-underline hover:bg-primary-soft"
          >
            <span className={cn("size-3 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
            <span className="flex-1 truncate">{c.name}</span>
            <span className="text-ink-muted">{c.taskCount ?? 0}</span>
          </Link>
        ))}
      </section>

      {teammates.length > 0 && (
        <section className="hidden flex-col gap-2 px-3 xl:flex" aria-labelledby="sidebar-team">
          <h2 id="sidebar-team" className="font-sans text-xs font-bold tracking-wide text-ink-muted uppercase">
            เพื่อนในทีม
          </h2>
          <div className="flex flex-wrap gap-1">
            {teammates.slice(0, 8).map((p) => (
              <Avatar key={p.id} person={p} size="sm" />
            ))}
          </div>
        </section>
      )}

      <div className="mt-auto flex items-center gap-3 rounded-md px-2 py-2 xl:border-[1.5px] xl:border-line">
        <Avatar person={me} />
        <span className="hidden min-w-0 flex-1 truncate text-sm font-bold xl:block">{me.nickname}</span>
        <form action={logout} className="hidden xl:block">
          <button type="submit" aria-label="ออกจากระบบ" title="ออกจากระบบ" className="grid size-9 place-items-center rounded-sm text-ink-muted hover:bg-primary-soft hover:text-ink">
            <Icon name="logout" size={18} />
          </button>
        </form>
      </div>
    </aside>
  );
}
