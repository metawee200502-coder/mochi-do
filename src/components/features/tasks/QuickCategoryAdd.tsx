"use client";

import { useState, useTransition } from "react";
import { quickCreateCategory } from "@/actions/settings";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { FormMessage, Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_COLORS, type Category } from "@/lib/domain/types";
import type { CategoryColorKey } from "@/styles/tokens";
import { categoryColorName, categoryDot } from "./categoryStyle";

/**
 * "+ หมวดใหม่" chip inside the task form. Opens a small inline box (name + colour) so people can
 * add their own category without leaving the task they are writing. Not a <form>: it lives inside one.
 */
export function QuickCategoryAdd({ existing, onAdded }: { existing: Category[]; onAdded: (c: Category) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  // Start with a colour nobody uses yet, so new categories are easy to tell apart.
  const firstFree = CATEGORY_COLORS.find((c) => !existing.some((e) => e.colorKey === c)) ?? CATEGORY_COLORS[0]!;
  const [color, setColor] = useState<CategoryColorKey>(firstFree);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setOpen(false);
    setName("");
    setError(null);
  };

  const add = () => {
    const trimmed = name.trim();
    if (!trimmed) return setError("กรุณาพิมพ์ชื่อหมวด");
    if (existing.some((c) => c.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      return setError(`มีหมวด “${trimmed}” อยู่แล้ว เลือกจากด้านบนได้เลย`);
    }
    startTransition(async () => {
      try {
        const res = await quickCreateCategory(trimmed, color);
        if (!res.ok) return setError(res.fieldErrors?.name ?? res.error);
        if (res.data) onAdded(res.data);
        reset();
      } catch {
        setError("ติดต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้งนะ");
      }
    });
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setColor(firstFree);
          setOpen(true);
        }}
        className="inline-flex h-10 items-center gap-1.5 rounded-chip border-[1.5px] border-dashed border-line-strong bg-surface px-4 text-sm font-bold text-ink-muted hover:bg-primary-soft hover:text-ink focus-visible:outline-3 focus-visible:outline-focus"
      >
        <Icon name="plus" size={16} strokeWidth={2.6} />
        หมวดใหม่
      </button>
    );
  }

  return (
    <div className="mt-1 flex w-full flex-col gap-3 rounded-card border-[1.5px] border-line bg-surface-soft p-3">
      <Input
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault(); // don't submit the task form
            add();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation(); // keep the surrounding sheet open
            reset();
          }
        }}
        placeholder="ชื่อหมวด เช่น ชมรม, ฟรีแลนซ์, ออกกำลังกาย"
        aria-label="ชื่อหมวดใหม่"
        aria-invalid={error ? true : undefined}
        maxLength={30}
        autoFocus
      />
      <div role="radiogroup" aria-label="สีของหมวด" className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-ink-muted">สี</span>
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
              "grid size-9 place-items-center rounded-full border-[1.5px] border-line bg-surface focus-visible:outline-3 focus-visible:outline-focus",
              color === c && "border-2 border-ink",
            )}
          >
            <span className={cn("size-5 rounded-full", categoryDot[c])} aria-hidden="true" />
          </button>
        ))}
      </div>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" className="flex-1" onClick={reset}>
          ยกเลิก
        </Button>
        <Button type="button" size="sm" className="flex-[2]" icon="plus" loading={pending} onClick={add}>
          เพิ่มหมวด
        </Button>
      </div>
    </div>
  );
}
