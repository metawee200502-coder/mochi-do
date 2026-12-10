import type { Metadata } from "next";
import Link from "next/link";
import { categoryTag } from "@/components/features/tasks/categoryStyle";
import { SubtaskList } from "@/components/features/tasks/SubtaskList";
import { CommentThread, OwnerActions, StatusSwitcher } from "@/components/features/tasks/TaskDetailParts";
import { DueLabel } from "@/components/features/tasks/TaskBits";
import { Avatar } from "@/components/ui/Avatar";
import { Pill } from "@/components/ui/Chip";
import { cn } from "@/components/ui/cn";
import { Card, ProgressBar } from "@/components/ui/Feedback";
import { Icon } from "@/components/ui/Icon";
import { listCategories } from "@/lib/data/categories";
import { listTeammates } from "@/lib/data/people";
import { requireProfile } from "@/lib/data/session";
import { getTask } from "@/lib/data/tasks";
import { formatShortDate, formatTime } from "@/lib/domain/dates";
import { priorityLabel } from "@/lib/domain/tasks";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const task = await getTask(id);
    return { title: task.title };
  } catch {
    return { title: "งาน" };
  }
}

const reminderText: Record<number, string> = {
  0: "ตอนถึงเวลา",
  15: "ก่อน 15 นาที",
  60: "ก่อน 1 ชั่วโมง",
  1440: "ก่อน 1 วัน",
};

/**
 * Desktop (Web 03): two columns — content left (note, subtasks, comments), details right.
 * Phone (Mobile Task Detail): one column, status buttons stuck to the bottom of the screen.
 */
export default async function TaskDetailScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireProfile();
  const [task, categories, teammates] = await Promise.all([getTask(id), listCategories(me.id), listTeammates(me.id)]);
  const isOwner = task.ownerId === me.id;
  const subtaskPct = task.subtasks.length ? (task.subtasks.filter((s) => s.done).length / task.subtasks.length) * 100 : 0;
  const members = [task.owner, ...task.assignees.filter((a) => a.id !== task.owner.id)];

  return (
    // Phone: extra bottom space so the last card scrolls clear of the sticky status bar.
    <div className="flex flex-col gap-5 pb-24 md:pb-0">
      <nav aria-label="เส้นทาง" className="flex items-center gap-1 text-sm font-semibold">
        <Link href="/tasks" className="inline-flex items-center gap-1">
          <Icon name="chevronLeft" size={16} />
          งานทั้งหมด
        </Link>
      </nav>

      <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {task.category && <Pill className={categoryTag[task.category.colorKey]}>{task.category.name}</Pill>}
            <Pill className={cn(task.priority === "high" ? "bg-danger-soft text-danger" : "bg-todo text-todo-ink")}>
              ความสำคัญ: {priorityLabel[task.priority]}
            </Pill>
          </div>
          <h1 className={cn("text-[26px] leading-tight font-bold md:text-[34px]", task.status === "done" && "text-ink-muted line-through")}>
            {task.title}
          </h1>
          <DueLabel task={task} tz={me.timezone} className="text-[15px]" />
        </div>
        {isOwner && <OwnerActions task={task} categories={categories} teammates={teammates} tz={me.timezone} />}
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Card className="hidden md:block">
            <h2 className="mb-3 text-lg font-bold">สถานะ</h2>
            <StatusSwitcher taskId={task.id} status={task.status} />
          </Card>

          {task.note && (
            <Card>
              <h2 className="mb-2 text-lg font-bold">โน้ต</h2>
              <p className="leading-relaxed whitespace-pre-wrap">{task.note}</p>
            </Card>
          )}

          <Card className="flex flex-col gap-3">
            {task.subtasks.length > 0 && <ProgressBar value={subtaskPct} label="ความคืบหน้างานย่อย" />}
            <SubtaskList taskId={task.id} subtasks={task.subtasks} members={members} meId={me.id} isOwner={isOwner} />
          </Card>

          <Card>
            <CommentThread taskId={task.id} comments={task.comments} me={me} tz={me.timezone} />
          </Card>
        </div>

        <aside className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4">
            <h2 className="text-lg font-bold">รายละเอียด</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-[15px]">
              <dt className="text-ink-muted">เจ้าของงาน</dt>
              <dd className="flex items-center gap-2 font-semibold">
                <Avatar person={task.owner} size="sm" />
                {task.owner.id === me.id ? "คุณ" : task.owner.nickname}
              </dd>
              <dt className="text-ink-muted">กำหนดส่ง</dt>
              <dd className="font-semibold">
                {task.dueAt ? `${formatShortDate(task.dueAt, me.timezone)} ${formatTime(task.dueAt, me.timezone)}` : "ไม่มีกำหนด"}
              </dd>
              <dt className="text-ink-muted">เตือน</dt>
              <dd className="font-semibold">{task.remindBeforeMin !== null ? reminderText[task.remindBeforeMin] : "ไม่เตือน"}</dd>
            </dl>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">คนที่ถูกแท็ก</h2>
            {task.assignees.length === 0 ? (
              <p className="text-sm text-ink-muted">{isOwner ? "ยังไม่ได้แท็กใคร กด “แก้ไข” เพื่อแท็กเพื่อน" : "ไม่มี"}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {task.assignees.map((p) => (
                  <li key={p.id} className="flex min-w-0 items-center gap-3 font-semibold">
                    <Avatar person={p} className="shrink-0" />
                    <span className="min-w-0 truncate">{p.id === me.id ? "คุณ" : p.nickname}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>

      {/* Phone: status buttons stuck above the tab bar, in thumb reach. */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t-[1.5px] border-line bg-surface/95 px-4 py-3 backdrop-blur md:hidden">
        <StatusSwitcher taskId={task.id} status={task.status} />
      </div>
    </div>
  );
}
