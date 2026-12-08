"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { addComment, deleteTask, restoreTask, setTaskStatus } from "@/actions/tasks";
import type { ActionResult } from "@/actions/result";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { formatRelative } from "@/lib/domain/dates";
import { statusLabel } from "@/lib/domain/tasks";
import { TASK_STATUSES, type Category, type Comment, type Person, type TaskDetail, type TaskStatus } from "@/lib/domain/types";
import { statusPill } from "./categoryStyle";
import { TaskForm } from "./TaskForm";

/** Three status buttons; on phones this bar sticks to the bottom, in thumb reach. */
export function StatusSwitcher({ taskId, status }: { taskId: string; status: TaskStatus }) {
  const [optimistic, setOptimistic] = useOptimistic(status);
  const [, startTransition] = useTransition();
  const toast = useToast();
  return (
    <div role="radiogroup" aria-label="สถานะงาน" className="grid grid-cols-3 gap-2">
      {TASK_STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={optimistic === s}
          onClick={() =>
            startTransition(async () => {
              setOptimistic(s);
              const res = await setTaskStatus(taskId, s);
              if (!res.ok) toast({ message: res.error });
            })
          }
          className={cn(
            "h-12 rounded-chip text-sm font-bold",
            optimistic === s ? cn("border-2 border-ink", statusPill[s]) : "border-[1.5px] border-line bg-surface text-ink-muted",
          )}
        >
          {statusLabel[s]}
        </button>
      ))}
    </div>
  );
}

export function CommentThread({ taskId, comments, me, tz }: { taskId: string; comments: Comment[]; me: Person; tz: string }) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(addComment.bind(null, taskId), null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section aria-labelledby="comments-title" className="flex flex-col gap-3">
      <h2 id="comments-title" className="text-lg font-bold">
        ความเห็น <span className="font-sans text-sm text-ink-muted">{comments.length}</span>
      </h2>
      {comments.length === 0 && <p className="text-sm text-ink-muted">ยังไม่มีความเห็น เริ่มคุยกับทีมได้เลย</p>}
      <ul className="flex flex-col gap-3">
        {comments.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar person={c.author} size="sm" />
            <div className="min-w-0 flex-1 rounded-md rounded-tl-none bg-surface-soft px-4 py-2.5">
              <p className="text-sm">
                <strong>{c.author.id === me.id ? "คุณ" : c.author.nickname}</strong>{" "}
                <span className="text-ink-muted">· {formatRelative(c.createdAt, new Date(), tz)}</span>
              </p>
              <p className="mt-0.5 text-[15px] leading-relaxed whitespace-pre-wrap">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <form ref={formRef} action={formAction} className="flex items-end gap-2">
        <Avatar person={me} size="sm" className="mb-2" />
        <label className="flex-1">
          <span className="sr-only">เขียนความเห็น</span>
          <textarea
            name="body"
            required
            maxLength={1000}
            rows={1}
            placeholder="เขียนความเห็น…"
            className="min-h-11 w-full resize-y rounded-md border-[1.5px] border-line bg-surface px-4 py-2.5"
          />
        </label>
        <Button type="submit" loading={pending} aria-label="ส่งความเห็น" icon="send" className="px-4">
          <span className="sr-only md:not-sr-only">ส่ง</span>
        </Button>
      </form>
      {state && !state.ok && <p className="text-sm font-semibold text-danger">{state.error}</p>}
    </section>
  );
}

/** Edit (opens the form) and delete (with undo) — shown to the owner only. */
export function OwnerActions({
  task,
  categories,
  teammates,
  tz,
}: {
  task: TaskDetail;
  categories: Category[];
  teammates: Person[];
  tz: string;
}) {
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  return (
    <div className="flex gap-2">
      <Button variant="secondary" icon="edit" onClick={() => setEditing(true)}>
        แก้ไข
      </Button>
      <Button
        variant="danger"
        icon="trash"
        onClick={() =>
          startTransition(async () => {
            const res = await deleteTask(task.id);
            if (!res.ok) return toast({ message: res.error });
            router.push("/tasks");
            toast({
              message: `ลบ “${task.title}” แล้ว`,
              actionLabel: "เลิกทำ",
              duration: 6000,
              onAction: () =>
                startTransition(async () => {
                  await restoreTask(task.id);
                  router.push(`/tasks/${task.id}`);
                }),
            });
          })
        }
      >
        ลบ
      </Button>
      <Sheet open={editing} onClose={() => setEditing(false)} title="แก้ไขงาน" desktop="side">
        {editing && (
          <TaskForm
            task={task}
            categories={categories}
            teammates={teammates}
            tz={tz}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              router.refresh();
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
