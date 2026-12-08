"use client";

import { useState, useTransition } from "react";
import { deleteCategory, quickCreateCategory } from "@/actions/settings";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { FormMessage, Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { CATEGORY_COLORS, type Category } from "@/lib/domain/types";
import type { CategoryColorKey } from "@/styles/tokens";
import { categoryColorName, categoryDot } from "./categoryStyle";

const chip =
  "inline-flex h-10 items-center gap-2 rounded-chip border-[1.5px] border-line bg-surface px-4 text-sm font-bold peer-checked:border-2 peer-checked:border-ink peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-focus";

interface CategoryPickerProps {
  categories: Category[];
  /** Selected category id, "" for none. */
  value: string;
  onChange: (id: string) => void;
}

/**
 * The category row of the task form (posts `categoryId`). People can add their own category
 * ("+ หมวดใหม่" opens a popup) and remove one with the × on its chip, after a confirmation.
 * Categories belong to the account, so they stay until deleted.
 */
export function CategoryPicker({ categories, value, onChange }: CategoryPickerProps) {
  const toast = useToast();
  // Changes made here show at once; the page data catches up on its next refresh.
  const [added, setAdded] = useState<Category[]>([]);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const list = [...categories, ...added.filter((a) => !categories.some((c) => c.id === a.id))].filter((c) => !removed.has(c.id));

  const [adding, setAdding] = useState(false);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">หมวดหมู่</legend>
      <div className="flex flex-wrap gap-x-3 gap-y-3">
        <label className="cursor-pointer">
          <input type="radio" name="categoryId" value="" checked={value === ""} onChange={() => onChange("")} className="peer sr-only" />
          <span className={chip}>ไม่ระบุ</span>
        </label>

        {list.map((c) => (
          <span key={c.id} className="relative inline-flex">
            <label className="cursor-pointer">
              <input
                type="radio"
                name="categoryId"
                value={c.id}
                checked={value === c.id}
                onChange={() => onChange(c.id)}
                className="peer sr-only"
              />
              <span className={cn(chip, "pr-5")}>
                <span className={cn("size-2.5 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
                {c.name}
              </span>
            </label>
            <button
              type="button"
              onClick={() => setToDelete(c)}
              aria-label={`ลบหมวด ${c.name}`}
              title={`ลบหมวด ${c.name}`}
              className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border-[1.5px] border-line-strong bg-surface text-ink-muted shadow-sm hover:border-danger hover:bg-danger-soft hover:text-danger focus-visible:outline-3 focus-visible:outline-focus"
            >
              <Icon name="x" size={12} strokeWidth={3} />
            </button>
          </span>
        ))}

        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-chip border-[1.5px] border-dashed border-line-strong bg-surface px-4 text-sm font-bold text-ink-muted hover:bg-primary-soft hover:text-ink focus-visible:outline-3 focus-visible:outline-focus"
        >
          <Icon name="plus" size={16} strokeWidth={2.6} />
          หมวดใหม่
        </button>
      </div>

      {adding && (
        <AddCategoryModal
          existing={list}
          onClose={() => setAdding(false)}
          onAdded={(c) => {
            setAdded((a) => [...a, c]);
            onChange(c.id);
            setAdding(false);
            toast({ message: `เพิ่มหมวด “${c.name}” แล้ว` });
          }}
        />
      )}

      {toDelete && (
        <DeleteCategoryModal
          category={toDelete}
          onClose={() => setToDelete(null)}
          onDeleted={(c) => {
            setRemoved((r) => new Set(r).add(c.id));
            if (value === c.id) onChange("");
            setToDelete(null);
            toast({ message: `ลบหมวด “${c.name}” แล้ว` });
          }}
        />
      )}
    </fieldset>
  );
}

/** Popup: name + colour. Not a <form> because it sits inside the task form. */
function AddCategoryModal({
  existing,
  onClose,
  onAdded,
}: {
  existing: Category[];
  onClose: () => void;
  onAdded: (c: Category) => void;
}) {
  const [name, setName] = useState("");
  // Start with a colour nobody uses yet, so categories are easy to tell apart.
  const [color, setColor] = useState<CategoryColorKey>(
    () => CATEGORY_COLORS.find((c) => !existing.some((e) => e.colorKey === c)) ?? CATEGORY_COLORS[0]!,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const add = () => {
    if (pending) return;
    const trimmed = name.trim();
    if (!trimmed) return setError("กรุณาพิมพ์ชื่อหมวด");
    if (existing.some((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      return setError(`มีหมวด “${trimmed}” อยู่แล้ว`);
    }
    startTransition(async () => {
      try {
        const res = await quickCreateCategory(trimmed, color);
        if (!res.ok) return setError(res.fieldErrors?.name ?? res.error);
        if (res.data) onAdded(res.data);
      } catch {
        setError("ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้งนะ");
      }
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="เพิ่มหมวดใหม่"
      art={
        <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-primary-soft" aria-hidden="true">
          <Icon name="tag" size={26} />
        </span>
      }
    >
      <div className="flex w-full flex-col gap-4 text-left">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">ชื่อหมวด</span>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // don't submit the task form behind the popup
                add();
              }
            }}
            placeholder="เช่น ชมรม, ฟรีแลนซ์, ออกกำลังกาย"
            aria-invalid={error ? true : undefined}
            maxLength={30}
            autoFocus
          />
        </label>

        <div>
          <p id="new-category-colour" className="mb-2 text-sm font-bold">
            สี <span className="font-normal text-ink-muted">· {categoryColorName[color]}</span>
          </p>
          <div role="radiogroup" aria-labelledby="new-category-colour" className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                aria-label={categoryColorName[c]}
                title={categoryColorName[c]}
                onClick={() => setColor(c)}
                className={cn(
                  "grid size-11 place-items-center rounded-full border-[1.5px] border-line bg-surface focus-visible:outline-3 focus-visible:outline-focus",
                  color === c && "border-[2.5px] border-ink",
                )}
              >
                <span className={cn("grid size-7 place-items-center rounded-full text-surface", categoryDot[c])} aria-hidden="true">
                  {color === c && <Icon name="check" size={16} strokeWidth={3} />}
                </span>
              </button>
            ))}
          </div>
        </div>

        {error && <FormMessage tone="error">{error}</FormMessage>}

        <div className="flex gap-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button type="button" className="flex-[2]" icon="plus" loading={pending} onClick={add}>
            เพิ่มหมวด
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** "Are you sure?" popup. Tasks in the category are kept; they just lose their category. */
function DeleteCategoryModal({
  category,
  onClose,
  onDeleted,
}: {
  category: Category;
  onClose: () => void;
  onDeleted: (c: Category) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm = () => {
    if (pending) return;
    startTransition(async () => {
      try {
        const res = await deleteCategory(category.id);
        if (!res.ok) return setError(res.error);
        onDeleted(category);
      } catch {
        setError("ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้งนะ");
      }
    });
  };

  return (
    <Modal
      open
      role="alertdialog"
      onClose={onClose}
      title={<>ลบหมวด “{category.name}” จริงไหม?</>}
      art={
        <span className="grid size-14 place-items-center rounded-full border-2 border-danger bg-danger-soft text-danger" aria-hidden="true">
          <Icon name="trash" size={26} />
        </span>
      }
    >
      <p className="text-[15px] text-ink-muted">
        {category.taskCount
          ? `งานที่ยังไม่เสร็จ ${category.taskCount} งานในหมวดนี้จะไม่ถูกลบ แต่จะกลายเป็น “ไม่ระบุ” หมวด`
          : "งานในหมวดนี้จะไม่ถูกลบ แต่จะกลายเป็น “ไม่ระบุ” หมวด"}
      </p>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className="mt-2 flex w-full gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={onClose} autoFocus>
          ยกเลิก
        </Button>
        <Button type="button" variant="danger" className="flex-1" icon="trash" loading={pending} onClick={confirm}>
          ลบหมวด
        </Button>
      </div>
    </Modal>
  );
}
