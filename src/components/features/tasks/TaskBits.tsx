import { Pill } from "@/components/ui/Chip";
import { cn } from "@/components/ui/cn";
import { Icon } from "@/components/ui/Icon";
import { dueLabel, priorityLabel } from "@/lib/domain/tasks";
import type { Category, Task, TaskPriority } from "@/lib/domain/types";
import { categoryTag, dueToneClass } from "./categoryStyle";

export function CategoryTag({ category }: { category: Category | null }) {
  if (!category) return null;
  return <Pill className={categoryTag[category.colorKey]}>{category.name}</Pill>;
}

export function DueLabel({ task, tz, className }: { task: Pick<Task, "status" | "dueAt">; tz: string; className?: string }) {
  const { text, tone } = dueLabel(task, new Date(), tz);
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px]", dueToneClass[tone], className)}>
      <Icon name="clock" size={14} />
      {text}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  if (priority !== "high") return null;
  return <Pill className="bg-danger-soft text-danger">{priorityLabel.high}</Pill>;
}
