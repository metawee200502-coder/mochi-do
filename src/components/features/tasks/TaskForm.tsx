"use client";

import { useActionState, useEffect, useState } from "react";
import { createTask, updateTask } from "@/actions/tasks";
import type { ActionResult } from "@/actions/result";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { isoToLocalInput } from "@/lib/domain/dates";
import { priorityLabel, statusLabel } from "@/lib/domain/tasks";
import { TASK_PRIORITIES, TASK_STATUSES, type Category, type Person, type Task } from "@/lib/domain/types";
import { categoryDot } from "./categoryStyle";

interface TaskFormProps {
  categories: Category[];
  teammates: Person[];
  tz: string;
  /** Present when editing. */
  task?: Task;
  /** Called after a successful save, with the task id. */
  onSaved?: (id: string) => void;
  onCancel?: () => void;
}

const reminderOptions = [
  { value: "", label: "ไม่ต้องเตือน" },
  { value: "0", label: "ตอนถึงเวลา" },
  { value: "15", label: "ก่อน 15 นาที" },
  { value: "60", label: "ก่อน 1 ชั่วโมง" },
  { value: "1440", label: "ก่อน 1 วัน" },
];

/** Add / edit task. The same form is a full page on phones and a side panel on desktop. */
export function TaskForm({ categories, teammates, tz, task, onSaved, onCancel }: TaskFormProps) {
  const toast = useToast();
  const action = task ? updateTask.bind(null, task.id) : createTask;
  const [state, formAction, pending] = useActionState<ActionResult<{ id: string }> | null, FormData>(action, null);
  const [tagged, setTagged] = useState<Set<string>>(new Set(task?.assignees.map((a) => a.id)));
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const due = task?.dueAt ? isoToLocalInput(task.dueAt, tz) : null;
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  useEffect(() => {
    if (state?.ok && state.data) {
      toast({ message: state.message ?? "บันทึกแล้ว" });
      onSaved?.(state.data.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to a new result only
  }, [state]);

  const addSubtask = () => {
    const title = subtaskDraft.trim();
    if (!title) return;
    setSubtasks((s) => [...s, title]);
    setSubtaskDraft("");
  };

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}

      <Field label="ชื่องาน" error={errors.title}>
        {(p) => (
          <Input {...p} name="title" defaultValue={task?.title} placeholder="เช่น สรุปบทที่ 5" required maxLength={120} autoFocus={!task} />
        )}
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">หมวดหมู่</legend>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer">
            <input type="radio" name="categoryId" value="" defaultChecked={!task?.category} className="peer sr-only" />
            <span className="inline-flex h-10 items-center rounded-chip border-[1.5px] border-line bg-surface px-4 text-sm font-bold peer-checked:border-2 peer-checked:border-ink peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-focus">
              ไม่ระบุ
            </span>
          </label>
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input
                type="radio"
                name="categoryId"
                value={c.id}
                defaultChecked={task?.category?.id === c.id}
                className="peer sr-only"
              />
              <span className="inline-flex h-10 items-center gap-2 rounded-chip border-[1.5px] border-line bg-surface px-4 text-sm font-bold peer-checked:border-2 peer-checked:border-ink peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-focus">
                <span className={cn("size-2.5 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
                {c.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Date gets the wider column; on very narrow phones the two stack so nothing is cut off. */}
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Field label="วันที่ส่ง" error={errors.dueDate} className="min-w-0">
          {(p) => <Input {...p} type="date" name="dueDate" defaultValue={due?.date} className="px-3!" />}
        </Field>
        <Field label="เวลา" error={errors.dueTime} hint="ไม่ใส่ = สิ้นวัน" className="min-w-0">
          {(p) => <Input {...p} type="time" name="dueTime" defaultValue={due && due.time !== "23:59" ? due.time : ""} className="px-3!" />}
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="เตือนล่วงหน้า">
          {(p) => (
            <Select {...p} name="remindBeforeMin" defaultValue={task ? (task.remindBeforeMin?.toString() ?? "") : "60"}>
              {reminderOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-bold">ความสำคัญ</legend>
          <div className="grid h-12 grid-cols-3 rounded-chip border-[1.5px] border-line bg-surface p-1">
            {TASK_PRIORITIES.map((p) => (
              <label key={p} className="cursor-pointer">
                <input type="radio" name="priority" value={p} defaultChecked={(task?.priority ?? "mid") === p} className="peer sr-only" />
                <span className="grid h-full place-items-center rounded-chip text-sm font-bold text-ink-muted peer-checked:bg-primary peer-checked:text-ink peer-focus-visible:outline-3 peer-focus-visible:outline-focus">
                  {priorityLabel[p]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {task && (
        <Field label="สถานะ">
          {(p) => (
            <Select {...p} name="status" defaultValue={task.status}>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabel[s]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-bold">แท็กเพื่อนที่เกี่ยวข้อง</legend>
        {teammates.length === 0 ? (
          <p className="text-sm text-ink-muted">ยังไม่มีเพื่อนในทีม เชิญเพื่อนได้ที่ ตั้งค่า → ทีม</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {teammates.map((person) => {
              const on = tagged.has(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setTagged((prev) => {
                      const next = new Set(prev);
                      if (on) next.delete(person.id);
                      else next.add(person.id);
                      return next;
                    })
                  }
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-chip py-1 pr-4 pl-1 text-sm font-bold",
                    on ? "border-2 border-ink bg-primary" : "border-[1.5px] border-line bg-surface",
                  )}
                >
                  <Avatar person={person} size="sm" />
                  {person.nickname}
                  {on && <Icon name="check" size={16} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        )}
        {[...tagged].map((id) => (
          <input key={id} type="hidden" name="assigneeIds" value={id} />
        ))}
      </fieldset>

      {!task && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold">งานย่อย</legend>
          <ul className="mb-2 flex flex-col gap-1.5">
            {subtasks.map((s, i) => (
              <li key={`${s}-${i}`} className="flex items-center gap-2 rounded-md bg-surface-soft py-1 pr-1 pl-3 text-sm">
                <span className="flex-1">{s}</span>
                <input type="hidden" name="subtasks" value={s} />
                <button
                  type="button"
                  aria-label={`ลบงานย่อย ${s}`}
                  onClick={() => setSubtasks((list) => list.filter((_, j) => j !== i))}
                  className="grid size-9 place-items-center rounded-sm text-ink-muted hover:text-danger"
                >
                  <Icon name="x" size={16} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Input
              value={subtaskDraft}
              onChange={(e) => setSubtaskDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="พิมพ์แล้วกด Enter"
              aria-label="เพิ่มงานย่อย"
              maxLength={120}
            />
            <Button type="button" variant="secondary" onClick={addSubtask} icon="plus">
              เพิ่ม
            </Button>
          </div>
        </fieldset>
      )}

      <Field label="โน้ต" error={errors.note}>
        {(p) => <Textarea {...p} name="note" defaultValue={task?.note ?? ""} placeholder="รายละเอียดเพิ่มเติม ลิงก์ ฯลฯ" maxLength={2000} />}
      </Field>

      <div className="sticky bottom-0 -mx-5 flex gap-3 border-t-[1.5px] border-line-soft bg-surface px-5 pt-4 pb-1 md:static md:mx-0 md:border-0 md:px-0">
        {onCancel && (
          <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
            ยกเลิก
          </Button>
        )}
        <Button type="submit" className="flex-[2]" loading={pending}>
          {task ? "บันทึกการแก้ไข" : "บันทึกงาน"}
        </Button>
      </div>
    </form>
  );
}
