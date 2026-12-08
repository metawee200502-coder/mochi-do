"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/actions/settings";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/Feedback";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatRelative } from "@/lib/domain/dates";
import { statusLabel } from "@/lib/domain/tasks";
import type { AppNotification, NotificationType } from "@/lib/domain/types";

const icon: Record<NotificationType, IconName> = {
  due_soon: "clock",
  overdue: "flame",
  tagged: "tag",
  commented: "send",
  status_changed: "check",
  subtask_added: "plus",
  subtask_assigned: "user",
  subtask_done: "check",
};

function message(n: AppNotification): string {
  const who = n.actor?.nickname ?? "ระบบ";
  const title = n.payload.title ? `“${n.payload.title}”` : "งาน";
  switch (n.type) {
    case "due_soon":
      return `${title} ใกล้ถึงกำหนดส่งแล้ว`;
    case "overdue":
      return `${title} เลยกำหนดส่งแล้ว`;
    case "tagged":
      return `${who} แท็กคุณในงาน ${title}`;
    case "commented":
      return `${who} แสดงความเห็นใน ${title}${n.payload.excerpt ? `: ${n.payload.excerpt}` : ""}`;
    case "status_changed":
      return `${who} เปลี่ยนสถานะ ${title} เป็น “${n.payload.status ? statusLabel[n.payload.status] : "-"}”`;
    case "subtask_added":
      return `${who} เพิ่มงานย่อย “${n.payload.subtask ?? ""}” ใน ${title}`;
    case "subtask_assigned":
      return `${who} มอบงานย่อย “${n.payload.subtask ?? ""}” ให้คุณทำ ใน ${title}`;
    case "subtask_done":
      return `${who} ทำงานย่อย “${n.payload.subtask ?? ""}” เสร็จแล้ว ใน ${title}`;
  }
}

/** Notification feed with optimistic "read" state (design: Mobile Notifications / Web 06). */
export function NotificationList({ items, tz }: { items: AppNotification[]; tz: string }) {
  const [, startTransition] = useTransition();
  const [list, markRead] = useOptimistic(items, (state, id: string | "all") =>
    state.map((n) => (id === "all" || n.id === id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n)),
  );
  const unread = list.filter((n) => !n.readAt).length;

  if (list.length === 0) {
    return <EmptyState title="ยังไม่มีการแจ้งเตือน" body="เมื่อมีงานใกล้ถึงกำหนด หรือเพื่อนแท็กคุณ จะขึ้นตรงนี้" />;
  }

  const read = (id: string) =>
    startTransition(async () => {
      markRead(id);
      await markNotificationRead(id);
    });

  return (
    <div className="flex flex-col gap-3">
      {unread > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          icon="check"
          onClick={() =>
            startTransition(async () => {
              markRead("all");
              await markAllNotificationsRead();
            })
          }
        >
          อ่านทั้งหมด ({unread})
        </Button>
      )}
      <ul className="flex flex-col gap-2">
        {list.map((n) => {
          const body = (
            <>
              <span className="relative">
                {n.actor ? (
                  <Avatar person={n.actor} />
                ) : (
                  <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary-ink">
                    <Icon name={icon[n.type]} size={18} />
                  </span>
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={cn("text-[15px] leading-snug", !n.readAt && "font-bold")}>{message(n)}</span>
                <span className="text-[13px] text-ink-muted">{formatRelative(n.createdAt, new Date(), tz)}</span>
              </span>
              {!n.readAt && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-primary-ink" aria-label="ยังไม่ได้อ่าน" />}
            </>
          );
          const className = cn(
            "flex w-full items-start gap-3 rounded-card border-[1.5px] p-4 text-left text-ink no-underline",
            n.readAt ? "border-line bg-surface" : "border-primary bg-primary-soft",
          );
          return (
            <li key={n.id}>
              {n.taskId ? (
                <Link href={`/tasks/${n.taskId}`} className={className} onClick={() => !n.readAt && read(n.id)}>
                  {body}
                </Link>
              ) : (
                <button type="button" className={className} onClick={() => !n.readAt && read(n.id)}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
