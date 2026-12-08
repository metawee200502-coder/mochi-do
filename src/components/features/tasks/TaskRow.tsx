"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { deleteTask, restoreTask, setTaskStatus } from "@/actions/tasks";
import { AvatarStack } from "@/components/ui/Avatar";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { nextStatus, statusLabel } from "@/lib/domain/tasks";
import type { Task, TaskStatus } from "@/lib/domain/types";
import { statusPill } from "./categoryStyle";
import { CategoryTag, DueLabel, PriorityBadge } from "./TaskBits";

interface TaskRowProps {
  task: Task;
  tz: string;
  /** Only the owner sees the delete button; tagged people can still change the status. */
  canDelete: boolean;
}

/**
 * One task in a list. Three controls, each updating instantly (optimistic) then syncing:
 *   ✓ circle  → done / not done
 *   status pill → cycles todo → doing → done
 *   bin       → soft delete with a 6-second "undo" toast
 */
export function TaskRow({ task, tz, canDelete }: TaskRowProps) {
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(task.status);
  const [hidden, setHidden] = useOptimistic(false);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const done = optimisticStatus === "done";

  const changeStatus = (status: TaskStatus) =>
    startTransition(async () => {
      setOptimisticStatus(status);
      const res = await setTaskStatus(task.id, status);
      if (!res.ok) toast({ message: res.error });
    });

  const remove = () =>
    startTransition(async () => {
      setHidden(true);
      const res = await deleteTask(task.id);
      if (!res.ok) return toast({ message: res.error });
      toast({
        message: `ลบ “${task.title}” แล้ว`,
        actionLabel: "เลิกทำ",
        duration: 6000,
        onAction: () => startTransition(async () => void (await restoreTask(task.id))),
      });
    });

  if (hidden) return null;

  return (
    <li
      className={cn(
        "group flex items-start gap-3 rounded-card border-[1.5px] bg-surface p-3 transition-opacity md:items-center md:p-4",
        done ? "border-line-soft bg-surface-soft" : "border-line",
        pending && "opacity-70",
      )}
    >
      <button
        type="button"
        onClick={() => changeStatus(done ? "todo" : "done")}
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `ทำเครื่องหมายว่ายังไม่เสร็จ: ${task.title}` : `ทำเครื่องหมายว่าเสร็จ: ${task.title}`}
        className="grid size-11 shrink-0 place-items-center"
      >
        <span
          className={cn(
            "grid size-7 place-items-center rounded-full border-2 border-ink transition-colors",
            done ? "bg-done-ink text-surface" : "bg-surface group-hover:bg-primary-soft",
          )}
        >
          {done && <Icon name="check" size={16} strokeWidth={3} />}
        </span>
      </button>

      <div className="min-w-0 flex-1 py-1">
        <Link
          href={`/tasks/${task.id}`}
          className={cn("block text-[15px] leading-snug font-bold text-ink no-underline hover:underline", done && "text-ink-muted line-through")}
        >
          {task.title}
        </Link>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <CategoryTag category={task.category} />
          <PriorityBadge priority={task.priority} />
          <DueLabel task={{ status: optimisticStatus, dueAt: task.dueAt }} tz={tz} />
          {task.subtaskTotal > 0 && (
            <span className="text-[13px] font-semibold text-ink-muted">
              งานย่อย {task.subtaskDone}/{task.subtaskTotal}
            </span>
          )}
          <AvatarStack people={task.assignees} />
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1 md:flex-row md:items-center md:gap-2">
        <button
          type="button"
          onClick={() => changeStatus(nextStatus(optimisticStatus))}
          aria-label={`สถานะ: ${statusLabel[optimisticStatus]} กดเพื่อเปลี่ยนเป็น ${statusLabel[nextStatus(optimisticStatus)]}`}
          className={cn("h-9 rounded-chip px-3 text-[13px] font-bold md:h-10 md:px-4", statusPill[optimisticStatus])}
        >
          {statusLabel[optimisticStatus]}
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={remove}
            aria-label={`ลบงาน: ${task.title}`}
            className="grid size-10 place-items-center rounded-sm text-ink-muted hover:bg-danger-soft hover:text-danger md:size-11"
          >
            <Icon name="trash" size={18} />
          </button>
        )}
      </div>
    </li>
  );
}
