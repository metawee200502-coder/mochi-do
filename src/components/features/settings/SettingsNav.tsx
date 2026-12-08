"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/actions/auth";
import { cn } from "@/components/ui/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

export const settingsLinks: { href: string; label: string; hint: string; icon: IconName }[] = [
  { href: "/settings/profile", label: "โปรไฟล์", hint: "ชื่อเล่น สีอวตาร ธีม", icon: "user" },
  { href: "/settings/categories", label: "หมวดหมู่", hint: "เพิ่ม แก้ไข ลบหมวด", icon: "tag" },
  { href: "/settings/notifications", label: "การแจ้งเตือน", hint: "เลือกเรื่องที่อยากให้เตือน", icon: "bell" },
  { href: "/settings/team", label: "ทีมและเพื่อน", hint: "ชวนเพื่อนเข้าทีม", icon: "users" },
];

/** Settings menu. `variant="list"` is the big tappable list used on the phone's /settings page. */
export function SettingsNav({ variant = "side" }: { variant?: "side" | "list" }) {
  const pathname = usePathname();
  return (
    <nav aria-label="เมนูตั้งค่า" className="flex flex-col gap-1">
      {settingsLinks.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md text-ink no-underline",
              variant === "list" ? "border-[1.5px] border-line bg-surface p-4" : "px-3 py-2.5 font-bold",
              active ? "bg-primary-soft" : "hover:bg-surface-soft",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-ink">
              <Icon name={l.icon} size={18} />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="font-bold">{l.label}</span>
              {variant === "list" && <span className="text-sm text-ink-muted">{l.hint}</span>}
            </span>
            {variant === "list" && <Icon name="chevronRight" size={18} className="text-ink-muted" />}
          </Link>
        );
      })}
      <form action={logout} className={variant === "list" ? "mt-4" : "mt-2"}>
        <button
          type="submit"
          className={cn(
            "flex w-full items-center gap-3 rounded-md font-bold text-danger hover:bg-danger-soft",
            variant === "list" ? "border-[1.5px] border-line bg-surface p-4" : "px-3 py-2.5",
          )}
        >
          <span className="grid size-9 place-items-center rounded-full bg-danger-soft">
            <Icon name="logout" size={18} />
          </span>
          ออกจากระบบ
        </button>
      </form>
    </nav>
  );
}
