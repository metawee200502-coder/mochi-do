import { EmptyState } from "@/components/ui/Feedback";
import { LinkButton } from "@/components/ui/Button";
import { groupTasks } from "@/lib/domain/tasks";
import type { Task } from "@/lib/domain/types";
import { TaskRow } from "./TaskRow";

interface TaskListProps {
  tasks: Task[];
  userId: string;
  tz: string;
  /** Shown when there are no tasks at all vs. none matching filters. */
  emptyTitle?: string;
  emptyBody?: string;
  grouped?: boolean;
}

/** Tasks in sections: overdue → today → next 7 days → later → done. */
export function TaskList({ tasks, userId, tz, emptyTitle = "ยังไม่มีงานเลย", emptyBody, grouped = true }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        body={emptyBody ?? "เริ่มจากงานเล็ก ๆ สักอย่าง แล้วติ๊กให้เสร็จ จะรู้สึกดีมาก"}
        action={
          <LinkButton href="/tasks/new" icon="plus">
            เพิ่มงานแรก
          </LinkButton>
        }
      />
    );
  }

  const groups = grouped ? groupTasks(tasks, new Date(), tz) : [{ key: "all", label: "", tasks }];

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={group.label ? `group-${group.key}` : undefined}>
          {group.label && (
            <h2 id={`group-${group.key}`} className="mb-2 flex items-center gap-2 font-sans text-sm font-bold text-ink-muted">
              {group.label}
              <span className="rounded-chip bg-surface px-2 py-0.5 text-xs">{group.tasks.length}</span>
            </h2>
          )}
          <ul className="flex flex-col gap-2">
            {group.tasks.map((task) => (
              <TaskRow key={task.id} task={task} tz={tz} canDelete={task.ownerId === userId} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
