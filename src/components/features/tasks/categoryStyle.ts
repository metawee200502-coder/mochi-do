import type { DueTone } from "@/lib/domain/tasks";
import type { TaskStatus } from "@/lib/domain/types";
import type { CategoryColorKey } from "@/styles/tokens";

/** Token classes per category colour. Full class names are spelled out so Tailwind can see them. */
export const categoryTag: Record<CategoryColorKey, string> = {
  study: "bg-study text-study-ink",
  work: "bg-work text-work-ink",
  personal: "bg-personal text-personal-ink",
  health: "bg-health text-health-ink",
  sky: "bg-sky text-sky-ink",
};

export const categoryDot: Record<CategoryColorKey, string> = {
  study: "bg-study-ink",
  work: "bg-work-ink",
  personal: "bg-personal-ink",
  health: "bg-health-ink",
  sky: "bg-sky-ink",
};

export const categoryColorName: Record<CategoryColorKey, string> = {
  study: "ม่วงลาเวนเดอร์",
  work: "ชมพูนม",
  personal: "เขียวมินต์",
  health: "เหลืองบัตเตอร์",
  sky: "ฟ้าพาสเทล",
};

export const statusPill: Record<TaskStatus, string> = {
  todo: "bg-todo text-todo-ink",
  doing: "bg-doing text-doing-ink",
  done: "bg-done text-done-ink",
};

export const dueToneClass: Record<DueTone, string> = {
  overdue: "text-danger font-bold",
  today: "text-primary-ink font-bold",
  soon: "text-ink font-semibold",
  later: "text-ink-muted",
  none: "text-ink-faint",
  done: "text-ink-faint",
};
