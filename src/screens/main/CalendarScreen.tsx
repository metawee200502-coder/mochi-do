import type { Metadata } from "next";
import Link from "next/link";
import { categoryDot } from "@/components/features/tasks/categoryStyle";
import { TaskList } from "@/components/features/tasks/TaskList";
import { PageHeader } from "@/components/layout/PageHeader";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Card } from "@/components/ui/Feedback";
import { Icon } from "@/components/ui/Icon";
import { requireProfile } from "@/lib/data/session";
import { listTasksDueBetween } from "@/lib/data/tasks";
import { addMonths, monthGrid, monthToString, parseMonth } from "@/lib/domain/calendar";
import { localDateKey, localInputToIso, thaiMonths, thaiWeekdaysShort } from "@/lib/domain/dates";
import type { Task } from "@/lib/domain/types";

export const metadata: Metadata = { title: "ปฏิทิน" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Month view (design: Mobile Calendar / Web 04). The month and the selected day live in the
 * URL (?month=2026-12&day=2026-12-08) so the back button and shared links work.
 */
export default async function CalendarScreen({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireProfile();
  const params = await searchParams;
  const todayKey = localDateKey(new Date(), me.timezone);
  const [ty, tm] = todayKey.split("-").map(Number) as [number, number];
  const month = parseMonth(one(params.month), { year: ty, month: tm });
  const grid = monthGrid(month);

  const dayParam = one(params.day);
  const selected = dayParam && /^\d{4}-\d{2}-\d{2}$/.test(dayParam) ? dayParam : grid.some((d) => d.key === todayKey && d.inMonth) ? todayKey : grid.find((d) => d.inMonth)!.key;

  const first = grid[0]!.key;
  const last = grid[grid.length - 1]!.key;
  const tasks = await listTasksDueBetween(localInputToIso(first, "00:00", me.timezone), localInputToIso(last, "23:59", me.timezone));

  const byDay = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!t.dueAt) continue;
    const key = localDateKey(new Date(t.dueAt), me.timezone);
    byDay.set(key, [...(byDay.get(key) ?? []), t]);
  }

  const monthStr = monthToString(month);
  const href = (m: string, day?: string) => `/calendar?month=${m}${day ? `&day=${day}` : ""}`;
  const selectedTasks = byDay.get(selected) ?? [];
  const [sy, sm, sd] = selected.split("-").map(Number) as [number, number, number];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="ปฏิทิน" subtitle="ดูว่าวันไหนมีงานต้องส่งบ้าง" />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <Link href={href(monthToString(addMonths(month, -1)))} className={buttonClass("ghost", "sm")} aria-label="เดือนก่อนหน้า" scroll={false}>
              <Icon name="chevronLeft" />
            </Link>
            <h2 className="text-xl font-bold" aria-live="polite">
              {thaiMonths[month.month - 1]} {month.year + 543}
            </h2>
            <Link href={href(monthToString(addMonths(month, 1)))} className={buttonClass("ghost", "sm")} aria-label="เดือนถัดไป" scroll={false}>
              <Icon name="chevronRight" />
            </Link>
          </div>

          <div role="grid" aria-label={`ปฏิทินเดือน${thaiMonths[month.month - 1]}`} className="grid grid-cols-7 gap-1">
            <div role="row" className="contents">
              {thaiWeekdaysShort.map((d) => (
                <div key={d} role="columnheader" className="py-1 text-center text-xs font-bold text-ink-muted">
                  {d}
                </div>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, week) => (
              <div key={week} role="row" className="contents">
                {grid.slice(week * 7, week * 7 + 7).map((d) => {
                  const dayTasks = byDay.get(d.key) ?? [];
                  const isSelected = d.key === selected;
                  const isToday = d.key === todayKey;
                  return (
                    <div key={d.key} role="gridcell" aria-selected={isSelected}>
                      <Link
                        href={href(monthStr, d.key)}
                        scroll={false}
                        aria-label={`วันที่ ${d.day}${dayTasks.length ? ` มี ${dayTasks.length} งาน` : ""}`}
                        aria-current={isToday ? "date" : undefined}
                        className={cn(
                          "flex aspect-square flex-col items-center justify-start gap-1 rounded-md pt-1.5 text-[15px] font-bold no-underline md:aspect-auto md:min-h-20 md:items-start md:px-2",
                          d.inMonth ? "text-ink" : "text-ink-faint",
                          isSelected ? "bg-primary" : "hover:bg-surface-soft",
                          isToday && !isSelected && "ring-2 ring-primary-ink",
                        )}
                      >
                        {d.day}
                        {dayTasks.length > 0 && (
                          <span className="flex flex-wrap gap-0.5" aria-hidden="true">
                            {dayTasks.slice(0, 3).map((t) => (
                              <span
                                key={t.id}
                                className={cn("size-1.5 rounded-full", t.category ? categoryDot[t.category.colorKey] : "bg-ink-muted")}
                              />
                            ))}
                          </span>
                        )}
                        <span className="hidden w-full flex-col gap-0.5 xl:flex" aria-hidden="true">
                          {dayTasks.slice(0, 2).map((t) => (
                            <span key={t.id} className="truncate rounded-sm bg-surface px-1 text-[11px] font-semibold">
                              {t.title}
                            </span>
                          ))}
                        </span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {monthStr !== todayKey.slice(0, 7) && (
            <Link href="/calendar" className="self-center text-sm font-bold">
              กลับไปเดือนนี้
            </Link>
          )}
        </Card>

        <section aria-labelledby="day-title" className="flex flex-col gap-3">
          <h2 id="day-title" className="text-lg font-bold">
            {selected === todayKey ? "วันนี้" : `วันที่ ${sd} ${thaiMonths[sm - 1]} ${sy + 543}`}
            <span className="ml-2 text-sm font-semibold text-ink-muted">{selectedTasks.length} งาน</span>
          </h2>
          <TaskList tasks={selectedTasks} userId={me.id} tz={me.timezone} grouped={false} emptyTitle="วันนี้ไม่มีงาน" emptyBody="พักผ่อนได้ หรือจะเพิ่มงานก็ได้นะ" />
        </section>
      </div>
    </div>
  );
}
