"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { createCategory, deleteCategory, updateCategory } from "@/actions/settings";
import type { ActionResult } from "@/actions/result";
import { Button, IconButton } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { EmptyState } from "@/components/ui/Feedback";
import { Field, FormMessage, Input } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { CATEGORY_COLORS, type Category } from "@/lib/domain/types";
import { categoryColorName, categoryDot, categoryTag } from "../tasks/categoryStyle";

type FormAction = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

/** Name + colour form shared by "add" and "edit". Calls onDone after a successful save. */
function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const save: FormAction = category ? updateCategory.bind(null, category.id) : createCategory;
  const [state, action, pending] = useActionState(save, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="ชื่อหมวด" error={errors?.name}>
        {(p) => <Input {...p} name="name" defaultValue={category?.name} maxLength={30} placeholder="เช่น ชมรม, ฟรีแลนซ์" required autoFocus />}
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">สี</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((c) => (
            <label
              key={c}
              className={cn(
                "flex h-10 cursor-pointer items-center rounded-chip px-4 text-sm font-bold has-[:checked]:ring-2 has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                categoryTag[c],
              )}
            >
              <input type="radio" name="colorKey" value={c} defaultChecked={(category?.colorKey ?? "work") === c} className="sr-only" />
              {categoryColorName[c]}
            </label>
          ))}
        </div>
      </fieldset>
      {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
      <Button type="submit" loading={pending}>
        {category ? "บันทึก" : "เพิ่มหมวด"}
      </Button>
    </form>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const close = () => setEditing(null);

  const remove = (c: Category) => {
    const warning = c.taskCount ? `\nงาน ${c.taskCount} งานในหมวดนี้จะกลายเป็น “ไม่มีหมวด”` : "";
    if (!window.confirm(`ลบหมวด “${c.name}”?${warning}`)) return;
    startTransition(async () => {
      const res = await deleteCategory(c.id);
      toast({ message: res.ok ? `ลบหมวด “${c.name}” แล้ว` : res.error });
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {categories.length === 0 ? (
        <EmptyState title="ยังไม่มีหมวด" body="สร้างหมวดเพื่อแยกงานเรียน งานพาร์ทไทม์ เรื่องส่วนตัว" />
      ) : (
        <ul className="flex flex-col gap-2" aria-busy={pending}>
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-card border-[1.5px] border-line bg-surface p-3 pl-4">
              <span className={cn("size-3 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
              <span className="flex flex-1 flex-col">
                <span className="font-bold">{c.name}</span>
                <span className="text-sm text-ink-muted">{c.taskCount ?? 0} งานที่ยังไม่เสร็จ</span>
              </span>
              <IconButton icon="edit" label={`แก้ไขหมวด ${c.name}`} onClick={() => setEditing(c)} />
              <IconButton icon="trash" label={`ลบหมวด ${c.name}`} tone="danger" onClick={() => remove(c)} />
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" className="self-start" icon="plus" onClick={() => setEditing("new")}>
        เพิ่มหมวดใหม่
      </Button>

      <Sheet open={editing !== null} onClose={close} title={editing === "new" ? "เพิ่มหมวดใหม่" : "แก้ไขหมวด"}>
        {editing !== null && <CategoryForm key={editing === "new" ? "new" : editing.id} category={editing === "new" ? undefined : editing} onDone={close} />}
      </Sheet>
    </div>
  );
}
