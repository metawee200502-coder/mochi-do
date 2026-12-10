import type { Metadata } from "next";
import Link from "next/link";
import { NotificationList } from "@/components/features/notifications/NotificationList";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import { listNotifications, type NotificationFilter } from "@/lib/data/notifications";
import { requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "การแจ้งเตือน" };

const filters: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "unread", label: "ยังไม่อ่าน" },
  { value: "due", label: "กำหนดส่ง" },
  { value: "tag", label: "แท็ก/ความเห็น" },
  { value: "status", label: "สถานะ" },
];

export default async function NotificationsScreen({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const me = await requireProfile();
  const { filter: raw } = await searchParams;
  const filter = filters.find((f) => f.value === raw)?.value ?? "all";
  const items = await listNotifications(me.id, filter);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <PageHeader
        title="การแจ้งเตือน"
        actions={
          <Link href="/settings/notifications" className={buttonClass("ghost", "sm")}>
            <Icon name="settings" size={16} />
            ตั้งค่า
          </Link>
        }
      />
      <nav aria-label="กรองการแจ้งเตือน" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {filters.map((f) => (
          <Link
            key={f.value}
            href={f.value === "all" ? "/notifications" : `/notifications?filter=${f.value}`}
            aria-current={f.value === filter ? "page" : undefined}
            scroll={false}
            className={cn(
              "inline-flex h-10 shrink-0 items-center rounded-chip px-4 text-sm font-bold text-ink no-underline",
              f.value === filter ? "border-2 border-ink bg-primary" : "border-[1.5px] border-line bg-surface hover:bg-primary-soft",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <NotificationList key={filter} items={items} tz={me.timezone} />
    </div>
  );
}
