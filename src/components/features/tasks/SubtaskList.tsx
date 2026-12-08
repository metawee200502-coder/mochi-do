"use client";

import { useOptimistic, useState, useTransition } from "react";
import { addSubtask, deleteSubtask, setSubtaskAssignee, toggleSubtask } from "@/actions/tasks";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { Person, Subtask } from "@/lib/domain/types";

interface SubtaskListProps {
  taskId: string;
  subtasks: Subtask[];
  /** Everyone on the task: owner first, then tagged people. Subtasks can be given to any of them. */
  members: Person[];
  meId: string;
  isOwner: boolean;
}

/**
 * Subtasks for the whole team: anyone on the task can add one, give it to someone on the task,
 * and tick it. Others on the task get notified (handled in Postgres).
 */
export function SubtaskList({ taskId, subtasks, members, meId, isOwner }: SubtaskListProps) {
  const [items, setOptimistic] = useOptimistic(subtasks);
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState("");
  const [draftAssignee, setDraftAssignee] = useState("");
  const [picking, setPicking] = useState<Subtask | null>(null);
  const toast = useToast();

  const done = items.filter((s) => s.done).length;
  const team = members.length > 1; // assigning only makes sense with someone to assign to
  const byId = new Map(members.map((m) => [m.id, m]));
  const nameOf = (id: string | null) => (!id ? null : id === meId ? "คุณ" : (byId.get(id)?.nickname ?? "เพื่อน"));

  const run = (optimistic: (list: Subtask[]) => Subtask[], action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setOptimistic(optimistic);
      const res = await action();
      if (!res.ok && res.error) toast({ message: res.error });
    });

  const assign = (s: Subtask, assigneeId: string | null) => {
    setPicking(null);
    if (assigneeId === s.assigneeId) return;
    run(
      (list) => list.map((x) => (x.id === s.id ? { ...x, assigneeId } : x)),
      () => setSubtaskAssignee(s.id, assigneeId),
    );
  };

  return (
    <section aria-labelledby="subtasks-title" className="flex flex-col gap-3">
      <h2 id="subtasks-title" className="flex items-center gap-2 text-lg font-bold">
        งานย่อย <span className="font-sans text-sm text-ink-muted">{done}/{items.length}</span>
      </h2>

      {items.length > 0 && (
        <ul className="flex flex-col gap-1">
          {items.map((s) => {
            const assignee = s.assigneeId ? byId.get(s.assigneeId) : undefined;
            const mine = s.assigneeId === meId;
            const canDelete = isOwner || s.createdById === meId;
            const pending = s.id.startsWith("tmp-");
            return (
              <li key={s.id} className={cn("flex items-center gap-1 rounded-md hover:bg-surface-soft", mine && !s.done && "bg-primary-soft/60")}>
                <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-2 py-1.5">
                  <input
                    type="checkbox"
                    checked={s.done}
                    disabled={pending}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      run(
                        (list) => list.map((x) => (x.id === s.id ? { ...x, done: checked, doneById: checked ? meId : null } : x)),
                        () => toggleSubtask(s.id, checked),
                      );
                    }}
                    className="size-5 shrink-0 accent-[var(--color-done-ink)]"
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className={cn("text-[15px] break-words", s.done && "text-ink-muted line-through")}>{s.title}</span>
                    {(s.done && s.doneById) || s.assigneeId ? (
                      <span className="text-[13px] text-ink-muted">
                        {s.done && s.doneById
                          ? `เสร็จโดย ${nameOf(s.doneById)}`
                          : mine
                            ? "งานของคุณ"
                            : `ให้ ${nameOf(s.assigneeId)} ทำ`}
                      </span>
                    ) : null}
                  </span>
                </label>

                {team && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setPicking(s)}
                    aria-label={assignee ? `งานย่อย ${s.title}: ให้ ${nameOf(s.assigneeId)} ทำ กดเพื่อเปลี่ยน` : `เลือกคนทำงานย่อย ${s.title}`}
                    title={assignee ? `ให้ ${nameOf(s.assigneeId)} ทำ` : "เลือกคนทำ"}
                    className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-focus"
                  >
                    {assignee ? (
                      <Avatar person={assignee} size="sm" />
                    ) : (
                      <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-dashed border-line-strong text-ink-muted">
                        <Icon name="user" size={16} />
                      </span>
                    )}
                  </button>
                )}

                {canDelete && (
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`ลบงานย่อย ${s.title}`}
                    onClick={() => run((list) => list.filter((x) => x.id !== s.id), () => deleteSubtask(s.id))}
                    className="grid size-10 shrink-0 place-items-center rounded-sm text-ink-muted hover:text-danger"
                  >
                    <Icon name="x" size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const title = draft.trim();
          if (!title) return;
          const assigneeId = draftAssignee || null;
          setDraft("");
          run(
            (list) => [
              ...list,
              { id: `tmp-${Date.now()}`, title, done: false, assigneeId, doneById: null, createdById: meId },
            ],
            () => addSubtask(taskId, title, assigneeId),
          );
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="เพิ่มงานย่อย…"
          aria-label="เพิ่มงานย่อย"
          maxLength={120}
          className="h-11 min-w-0 flex-[1_1_100%] rounded-md border-[1.5px] border-line bg-surface px-4 sm:flex-[1_1_0%]"
        />
        {team && (
          <Select
            value={draftAssignee}
            onChange={(e) => setDraftAssignee(e.target.value)}
            aria-label="ให้ใครทำงานย่อยนี้"
            className="h-11 min-w-0 flex-1 sm:w-40 sm:flex-none"
          >
            <option value="">ใครก็ได้</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id === meId ? "ให้ฉันทำ" : `ให้ ${m.nickname} ทำ`}
              </option>
            ))}
          </Select>
        )}
        <Button type="submit" variant="secondary" icon="plus" className="shrink-0">
          เพิ่ม
        </Button>
      </form>
      {!team && isOwner && (
        <p className="text-[13px] text-ink-muted">แท็กเพื่อนในงานนี้ก่อน แล้วจะมอบงานย่อยให้เพื่อนแต่ละคนทำได้</p>
      )}

      {picking && (
        <Modal
          open
          onClose={() => setPicking(null)}
          title="ให้ใครทำงานย่อยนี้?"
          art={
            <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-primary-soft" aria-hidden="true">
              <Icon name="user" size={26} />
            </span>
          }
        >
          <p className="-mt-1 text-[15px] break-words text-ink-muted">“{picking.title}”</p>
          <ul className="flex w-full flex-col gap-1.5 text-left" role="radiogroup" aria-label="คนทำงานย่อย">
            {[null, ...members].map((m) => {
              const id = m?.id ?? null;
              const selected = picking.assigneeId === id;
              return (
                <li key={id ?? "anyone"}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => assign(picking, id)}
                    className={cn(
                      "flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 font-semibold hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-focus",
                      selected ? "border-2 border-ink bg-primary-soft" : "border-[1.5px] border-line",
                    )}
                  >
                    {m ? (
                      <Avatar person={m} size="sm" />
                    ) : (
                      <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-dashed border-line-strong text-ink-muted" aria-hidden="true">
                        <Icon name="users" size={16} />
                      </span>
                    )}
                    <span className="flex-1">{m ? (m.id === meId ? "ฉันทำเอง" : m.nickname) : "ใครก็ได้"}</span>
                    {selected && <Icon name="check" size={18} strokeWidth={3} />}
                  </button>
                </li>
              );
            })}
          </ul>
          <Button type="button" variant="secondary" className="mt-1 w-full" onClick={() => setPicking(null)}>
            ยกเลิก
          </Button>
        </Modal>
      )}
    </section>
  );
}
