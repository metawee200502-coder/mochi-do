import type { Metadata } from "next";
import { AddTaskButton } from "@/components/features/tasks/AddTaskButton";
import { parseTaskFilters } from "@/components/features/tasks/filters";
import { TaskList } from "@/components/features/tasks/TaskList";
import { TaskToolbar } from "@/components/features/tasks/TaskToolbar";
import { PageHeader } from "@/components/layout/PageHeader";
import { listCategories } from "@/lib/data/categories";
import { listTeammates } from "@/lib/data/people";
import { requireProfile } from "@/lib/data/session";
import { listTasks } from "@/lib/data/tasks";

export const metadata: Metadata = { title: "งานทั้งหมด" };

/** Full task list with search and filters (design: Mobile Tasks + Filter sheet). */
export default async function TasksScreen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireProfile();
  const filters = parseTaskFilters(await searchParams);
  const [all, tasks, categories, teammates] = await Promise.all([
    listTasks(me.id, {}, me.timezone),
    listTasks(me.id, filters, me.timezone),
    listCategories(me.id),
    listTeammates(me.id),
  ]);

  const counts = {
    all: all.length,
    todo: all.filter((t) => t.status === "todo").length,
    doing: all.filter((t) => t.status === "doing").length,
    done: all.filter((t) => t.status === "done").length,
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="งานทั้งหมด"
        subtitle={`${tasks.length} งาน${tasks.length !== all.length ? ` จาก ${all.length}` : ""}`}
        actions={<AddTaskButton categories={categories} teammates={teammates} tz={me.timezone} />}
      />
      <TaskToolbar filters={filters} categories={categories} counts={counts} />
      <TaskList
        tasks={tasks}
        userId={me.id}
        tz={me.timezone}
        emptyTitle={all.length ? "ไม่เจองานที่ตรงกับตัวกรอง" : undefined}
        emptyBody={all.length ? "ลองล้างตัวกรองหรือเปลี่ยนคำค้นดูนะ" : undefined}
      />
    </div>
  );
}
