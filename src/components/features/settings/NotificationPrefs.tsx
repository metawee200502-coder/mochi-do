"use client";

import { useOptimistic, useTransition } from "react";
import { setNotificationPref } from "@/actions/settings";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import type { NotificationType } from "@/lib/domain/types";

const rows: { type: NotificationType; label: string; hint: string }[] = [
  { type: "due_soon", label: "ใกล้ถึงกำหนดส่ง", hint: "เตือนตามเวลาที่ตั้งไว้ในแต่ละงาน" },
  { type: "overdue", label: "งานเลยกำหนด", hint: "สรุปทุกเช้า 9 โมง" },
  { type: "tagged", label: "มีคนแท็กฉัน", hint: "เมื่อเพื่อนแท็กคุณในงาน" },
  { type: "commented", label: "ความเห็นใหม่", hint: "ในงานของคุณหรืองานที่คุณถูกแท็ก" },
  { type: "status_changed", label: "สถานะงานเปลี่ยน", hint: "เมื่อเพื่อนเปลี่ยนสถานะงานที่เกี่ยวกับคุณ" },
  { type: "subtask_added", label: "งานย่อยใหม่", hint: "เมื่อเพื่อนเพิ่มงานย่อยในงานที่คุณอยู่" },
  { type: "subtask_assigned", label: "ได้รับมอบงานย่อย", hint: "เมื่อเพื่อนมอบงานย่อยให้คุณทำ" },
  { type: "subtask_done", label: "งานย่อยเสร็จ", hint: "เมื่อเพื่อนติ๊กงานย่อยว่าเสร็จแล้ว" },
];

export function NotificationPrefs({ prefs }: { prefs: Record<NotificationType, boolean> }) {
  const [, startTransition] = useTransition();
  const [state, setOptimistic] = useOptimistic(prefs, (s, [type, enabled]: [NotificationType, boolean]) => ({ ...s, [type]: enabled }));
  const toast = useToast();

  return (
    <ul className="flex flex-col divide-y-[1.5px] divide-line-soft">
      {rows.map((r) => (
        <li key={r.type} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
          <div className="flex flex-1 flex-col">
            <span className="font-bold">{r.label}</span>
            <span className="text-sm text-ink-muted">{r.hint}</span>
          </div>
          <Switch
            label={r.label}
            checked={state[r.type]}
            onChange={(enabled) =>
              startTransition(async () => {
                setOptimistic([r.type, enabled]);
                const res = await setNotificationPref(r.type, enabled);
                if (!res.ok) toast({ message: res.error });
              })
            }
          />
        </li>
      ))}
    </ul>
  );
}
