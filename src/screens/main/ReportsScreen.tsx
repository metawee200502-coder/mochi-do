import type { Metadata } from "next";
import { categoryDot } from "@/components/features/tasks/categoryStyle";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/components/ui/cn";
import { Card, EmptyState, StatCard } from "@/components/ui/Feedback";
import { Icon } from "@/components/ui/Icon";
import { SegmentedLinks } from "@/components/ui/SegmentedControl";
import { getReport } from "@/lib/data/reports";
import { requireProfile } from "@/lib/data/session";
import { thaiMonths, thaiWeekdaysShort } from "@/lib/domain/dates";
import type { ReportRange } from "@/lib/domain/types";

export const metadata: Metadata = { title: "สรุปผล" };

const ranges: { value: ReportRange; label: string }[] = [
  { value: "week", label: "สัปดาห์" },
  { value: "month", label: "เดือน" },
  { value: "year", label: "ปี" },
];

/** Label for one bar: weekday (week), day of month (month), month name (year). */
function barLabel(start: string, range: ReportRange) {
  const d = new Date(`${start.slice(0, 10)}T00:00:00Z`);
  if (range === "week") return thaiWeekdaysShort[d.getUTCDay()]!;
  if (range === "month") return String(d.getUTCDate());
  return thaiMonths[d.getUTCMonth()]!.slice(0, 3);
}

/** Reports (design: Mobile Reports / Web 05). All numbers come from report_summary() in Postgres. */
export default async function ReportsScreen({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireProfile();
  const { range: raw } = await searchParams;
  const range: ReportRange = raw === "month" || raw === "year" ? raw : "week";
  const report = await getReport(range);

  const max = Math.max(1, ...report.series.map((s) => s.count));
  const catTotal = report.byCategory.reduce((sum, c) => sum + c.count, 0);
  const rangeLabel = ranges.find((r) => r.value === range)!.label;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="สรุปผล"
        subtitle={`ภาพรวมงานของคุณใน${rangeLabel}นี้`}
        actions={<SegmentedLinks label="ช่วงเวลา" value={range} options={ranges.map((r) => ({ ...r, href: `/reports?range=${r.value}` }))} />}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="ทำเสร็จ" value={report.done} tone="mint" />
        <StatCard label="งานใหม่" value={report.created} tone="lavender" />
        <StatCard
          label="ส่งตรงเวลา"
          value={report.onTimeRate === null ? "–" : `${Math.round(report.onTimeRate)}%`}
          tone="butter"
          hint={report.onTimeRate === null ? "ยังไม่มีงานที่มีกำหนดส่ง" : undefined}
        />
        <StatCard label="เลยกำหนด" value={report.overdue} tone="pink" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">งานที่ทำเสร็จ</h2>
          {report.series.length === 0 ? (
            <EmptyState title="ยังไม่มีข้อมูล" body="ทำงานให้เสร็จสักงาน แล้วกราฟจะขึ้นตรงนี้" />
          ) : (
            <figure className="flex flex-col gap-2">
              <div className="flex h-48 items-end gap-1.5 md:gap-2" role="img" aria-label={`กราฟงานที่ทำเสร็จราย${range === "year" ? "เดือน" : "วัน"}`}>
                {report.series.map((s) => (
                  <div key={s.start} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-xs font-bold text-ink-muted opacity-0 group-hover:opacity-100">{s.count}</span>
                    <div
                      className={cn("w-full rounded-t-sm", s.count ? "border-[1.5px] border-ink bg-primary" : "bg-line-soft")}
                      style={{ height: `${Math.max(4, (s.count / max) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-1.5 md:gap-2" aria-hidden="true">
                {report.series.map((s, i) => (
                  <span key={s.start} className="flex-1 text-center text-[11px] font-semibold text-ink-muted">
                    {range === "month" && i % 5 !== 0 ? "" : barLabel(s.start, range)}
                  </span>
                ))}
              </div>
              <figcaption className="sr-only">
                {report.series.map((s) => `${barLabel(s.start, range)}: ${s.count} งาน`).join(", ")}
              </figcaption>
            </figure>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <Card className="flex items-center gap-4 bg-doing">
            <span className="grid size-14 place-items-center rounded-full bg-surface text-danger">
              <Icon name="flame" size={28} />
            </span>
            <div>
              <p className="font-heading text-3xl font-bold">{report.streak} วัน</p>
              <p className="text-sm font-semibold">ทำงานเสร็จติดต่อกัน</p>
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">แยกตามหมวด</h2>
            {catTotal === 0 ? (
              <p className="text-sm text-ink-muted">ยังไม่มีงานที่เสร็จในช่วงนี้</p>
            ) : (
              <>
                <div className="flex h-3 overflow-hidden rounded-chip" aria-hidden="true">
                  {report.byCategory.map((c) => (
                    <span key={c.name} className={categoryDot[c.colorKey]} style={{ width: `${(c.count / catTotal) * 100}%` }} />
                  ))}
                </div>
                <ul className="flex flex-col gap-2">
                  {report.byCategory.map((c) => (
                    <li key={c.name} className="flex items-center gap-2 text-[15px] font-semibold">
                      <span className={cn("size-2.5 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
                      {c.name}
                      <span className="ml-auto text-ink-muted">
                        {c.count} งาน · {Math.round((c.count / catTotal) * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">ทำงานร่วมกับ</h2>
            {report.collaborators.length === 0 ? (
              <p className="text-sm text-ink-muted">ยังไม่ได้ทำงานกับใครในช่วงนี้ ลองแท็กเพื่อนในงานดูสิ</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {report.collaborators.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 font-semibold">
                    <Avatar person={{ nickname: p.nickname, avatarColor: p.avatarColor, avatarUrl: null }} />
                    {p.nickname}
                    <span className="ml-auto text-sm text-ink-muted">{p.count} งาน</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
