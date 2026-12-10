import type { Metadata } from "next";
import Link from "next/link";
import { AddTaskButton } from "@/components/features/tasks/AddTaskButton";
import { categoryDot } from "@/components/features/tasks/categoryStyle";
import { activeFilterCount, parseTaskFilters } from "@/components/features/tasks/filters";
import { DueLabel } from "@/components/features/tasks/TaskBits";
import { TaskList } from "@/components/features/tasks/TaskList";
import { TaskToolbar } from "@/components/features/tasks/TaskToolbar";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/components/ui/cn";
import { Card, ProgressBar, StatCard } from "@/components/ui/Feedback";
import { listCategories } from "@/lib/data/categories";
import { listTeammates } from "@/lib/data/people";
import { requireProfile } from "@/lib/data/session";
import { listTasks } from "@/lib/data/tasks";
import { calendarDaysBetween } from "@/lib/domain/dates";
import { isOverdue, progressPercent, sortTasks } from "@/lib/domain/tasks";

export const metadata: Metadata = { title: "แดชบอร์ด" };

function greeting(tz: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: tz }).format(new Date()));
  return hour < 12 ? "อรุณสวัสดิ์" : hour < 17 ? "สวัสดีตอนบ่าย" : "สวัสดีตอนเย็น";
}

/**
 * Desktop (Web 02): stats row, progress, then the full filterable task list with
 *   a right column for categories and upcoming deadlines.
 * Phone (Mobile Home): greeting, progress card, today's tasks; the full list lives on /tasks.
 */
export default async function DashboardScreen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireProfile();
  const filters = parseTaskFilters(await searchParams);
  const hasFilters = activeFilterCount(filters) > 0 || Boolean(filters.q);
  const [all, filteredOrNull, categories, teammates] = await Promise.all([
    listTasks(me.id, {}, me.timezone),
    hasFilters ? listTasks(me.id, filters, me.timezone) : null,
    listCategories(me.id),
    listTeammates(me.id),
  ]);
  const filtered = filteredOrNull ?? all;

  const now = new Date();
  const open = all.filter((t) => t.status !== "done");
  const today = all.filter((t) => t.dueAt && calendarDaysBetween(now, new Date(t.dueAt), me.timezone) === 0);
  const overdue = all.filter((t) => isOverdue(t, now, me.timezone));
  const upcoming = sortTasks(open.filter((t) => t.dueAt && !isOverdue(t, now, me.timezone))).slice(0, 4);
  const progress = progressPercent(all);
  const counts = {
    all: all.length,
    todo: all.filter((t) => t.status === "todo").length,
    doing: all.filter((t) => t.status === "doing").length,
    done: all.filter((t) => t.status === "done").length,
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${greeting(me.timezone)} ${me.nickname}`}
        subtitle={
          open.length === 0
            ? "เคลียร์หมดแล้ว เก่งมาก!"
            : `วันนี้มี ${today.filter((t) => t.status !== "done").length} งานต้องส่ง${overdue.length ? ` · เลยกำหนด ${overdue.length} งาน` : ""}`
        }
        actions={<AddTaskButton categories={categories} teammates={teammates} tz={me.timezone} />}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="งานทั้งหมด" value={all.length} tone="plain" />
        <StatCard label="กำลังทำ" value={counts.doing} tone="butter" />
        <StatCard label="เสร็จแล้ว" value={counts.done} tone="mint" />
        <StatCard label="เลยกำหนด" value={overdue.length} tone="pink" hint={overdue.length ? "รีบเคลียร์นะ" : "ไม่มีเลย"} />
      </div>

      <Card className="flex flex-col gap-3 bg-primary-soft">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">ความคืบหน้ารวม</h2>
          <span className="font-heading text-2xl font-bold">{progress}%</span>
        </div>
        <ProgressBar value={progress} label="ความคืบหน้ารวม" />
        <p className="text-sm text-ink-muted">
          เสร็จ {counts.done} จาก {all.length} งาน
        </p>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Phone shows today's tasks only, with a link to the full list; desktop shows the full list. */}
        <section aria-labelledby="today-title" className="flex flex-col gap-3 md:hidden">
          <div className="flex items-center justify-between">
            <h2 id="today-title" className="text-xl font-bold">
              งานวันนี้
            </h2>
            <Link href="/tasks" className="text-sm font-bold">
              ดูทั้งหมด
            </Link>
          </div>
          <TaskList
            tasks={[...overdue, ...today.filter((t) => !overdue.includes(t))]}
            userId={me.id}
            tz={me.timezone}
            emptyTitle="วันนี้ว่าง!"
            emptyBody="ไม่มีงานครบกำหนดวันนี้ อยากเพิ่มงานใหม่ไหม"
          />
        </section>

        <section aria-labelledby="all-title" className="hidden flex-col gap-4 md:flex">
          <h2 id="all-title" className="sr-only">
            งานทั้งหมด
          </h2>
          <TaskToolbar filters={filters} categories={categories} counts={counts} />
          <TaskList
            tasks={filtered}
            userId={me.id}
            tz={me.timezone}
            emptyTitle={all.length ? "ไม่เจองานที่ตรงกับตัวกรอง" : undefined}
            emptyBody={all.length ? "ลองล้างตัวกรองหรือเปลี่ยนคำค้นดูนะ" : undefined}
          />
        </section>

        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">หมวดหมู่</h2>
            {categories.map((c) => {
              const inCat = all.filter((t) => t.category?.id === c.id);
              const pct = progressPercent(inCat);
              return (
                <Link key={c.id} href={`/tasks?category=${c.id}`} className="flex flex-col gap-1.5 text-ink no-underline">
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className={cn("size-2.5 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
                    {c.name}
                    <span className="ml-auto font-semibold text-ink-muted">
                      {inCat.filter((t) => t.status === "done").length}/{inCat.length}
                    </span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-chip bg-line-soft">
                    <span className={cn("block h-full rounded-chip", categoryDot[c.colorKey])} style={{ width: `${pct}%` }} />
                  </span>
                </Link>
              );
            })}
          </Card>

          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">ใกล้ถึงกำหนด</h2>
              <Link href="/calendar" className="text-sm font-bold">
                ปฏิทิน
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-sm text-ink-muted">ไม่มีงานใกล้ถึงกำหนด</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {upcoming.map((t) => (
                  <li key={t.id}>
                    <Link href={`/tasks/${t.id}`} className="flex flex-col rounded-md p-2 text-ink no-underline hover:bg-surface-soft">
                      <span className="text-[15px] font-semibold">{t.title}</span>
                      <DueLabel task={t} tz={me.timezone} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
