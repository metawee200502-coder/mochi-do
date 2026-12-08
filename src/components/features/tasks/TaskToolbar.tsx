"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { statusLabel } from "@/lib/domain/tasks";
import { TASK_STATUSES, type Category, type TaskFilters } from "@/lib/domain/types";
import { categoryDot } from "./categoryStyle";
import { activeFilterCount, serializeTaskFilters } from "./filters";

interface Props {
  filters: TaskFilters;
  categories: Category[];
  counts: Record<string, number>;
}

const dueOptions = [
  { value: "today", label: "วันนี้" },
  { value: "week", label: "7 วันข้างหน้า" },
  { value: "overdue", label: "เลยกำหนด" },
  { value: "none", label: "ไม่มีกำหนด" },
] as const;

const peopleOptions = [
  { value: "mine", label: "งานของฉัน" },
  { value: "tagged", label: "งานที่ถูกแท็ก" },
] as const;

/**
 * Search + quick status chips (always visible) + a "Filter" button that opens
 * a bottom sheet on phones / a dialog on desktop with category, due date and people filters.
 * Every change is written to the URL.
 */
export function TaskToolbar({ filters, categories, counts }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q ?? "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<TaskFilters>(filters);

  const apply = (next: TaskFilters) => {
    const qs = serializeTaskFilters(next);
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Debounced search: update the URL 300 ms after typing stops.
  useEffect(() => {
    if ((filters.q ?? "") === query) return;
    const t = setTimeout(() => apply({ ...filters, q: query || undefined }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the text changes
  }, [query]);

  const toggleStatus = (s: (typeof TASK_STATUSES)[number]) => {
    const current = new Set(filters.status ?? []);
    if (current.has(s)) current.delete(s);
    else current.add(s);
    apply({ ...filters, status: [...current] });
  };

  const extra = activeFilterCount({ ...filters, status: [] });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label className="relative flex-1">
          <span className="sr-only">ค้นหางาน</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหางาน โน้ต…"
            className="h-12 w-full rounded-chip border-[1.5px] border-line bg-surface pr-4 pl-12 text-ink placeholder:text-ink-faint"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setDraft(filters);
            setSheetOpen(true);
          }}
          className="relative flex h-12 shrink-0 items-center gap-2 rounded-chip border-[1.5px] border-line bg-surface px-4 font-bold"
          aria-label={extra ? `ตัวกรอง (ใช้อยู่ ${extra})` : "ตัวกรอง"}
        >
          <Icon name="filter" />
          <span className="hidden md:inline">ตัวกรอง</span>
          {extra > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-ink text-[11px] text-surface">{extra}</span>
          )}
        </button>
      </div>

      <div role="group" aria-label="กรองตามสถานะ" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip selected={!filters.status?.length} onClick={() => apply({ ...filters, status: [] })} count={counts.all}>
          ทั้งหมด
        </Chip>
        {TASK_STATUSES.map((s) => (
          <Chip key={s} selected={filters.status?.includes(s)} onClick={() => toggleStatus(s)} count={counts[s]}>
            {statusLabel[s]}
          </Chip>
        ))}
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="ตัวกรอง"
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setDraft({ q: filters.q })}>
              ล้างทั้งหมด
            </Button>
            <Button
              className="flex-[2]"
              onClick={() => {
                apply(draft);
                setSheetOpen(false);
              }}
            >
              ดูผลลัพธ์
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-bold">สถานะ</legend>
            <div className="flex flex-wrap gap-2">
              {TASK_STATUSES.map((s) => (
                <Chip
                  key={s}
                  selected={draft.status?.includes(s)}
                  onClick={() => {
                    const set = new Set(draft.status ?? []);
                    if (set.has(s)) set.delete(s);
                    else set.add(s);
                    setDraft({ ...draft, status: [...set] });
                  }}
                >
                  {statusLabel[s]}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">หมวดหมู่</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  dotClass={categoryDot[c.colorKey]}
                  selected={draft.category?.includes(c.id)}
                  onClick={() => {
                    const set = new Set(draft.category ?? []);
                    if (set.has(c.id)) set.delete(c.id);
                    else set.add(c.id);
                    setDraft({ ...draft, category: [...set] });
                  }}
                >
                  {c.name}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">กำหนดส่ง</legend>
            <div className="flex flex-wrap gap-2">
              {dueOptions.map((o) => (
                <Chip
                  key={o.value}
                  selected={draft.due === o.value}
                  onClick={() => setDraft({ ...draft, due: draft.due === o.value ? undefined : o.value })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">คนที่เกี่ยวข้อง</legend>
            <div className="flex flex-wrap gap-2">
              {peopleOptions.map((o) => (
                <Chip
                  key={o.value}
                  selected={draft.people === o.value}
                  onClick={() => setDraft({ ...draft, people: draft.people === o.value ? undefined : o.value })}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </fieldset>
        </div>
      </Sheet>
    </div>
  );
}
