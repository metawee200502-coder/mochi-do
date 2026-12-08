import type { Metadata } from "next";
import { AdminUsers } from "@/components/features/admin/AdminUsers";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/components/ui/cn";
import { Card, EmptyState, StatCard } from "@/components/ui/Feedback";
import { getAdminData } from "@/lib/data/admin";
import { isAdmin, requireProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "แดชบอร์ด" };
export const dynamic = "force-dynamic";

const dayLabel = (day: string) => String(Number(day.slice(8, 10)));

/** Admin dashboard: users, activity and popular categories across the whole app. Admins only. */
export default async function AdminPage() {
  const me = await requireProfile();
  // The layout shows "no access" to non-admins; don't even load the data for them.
  if (!(await isAdmin())) return null;

  const data = await getAdminData();
  if (!data.ok) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="แดชบอร์ดแอดมิน" />
        <Card>
          <EmptyState title="ยังแสดงข้อมูลไม่ได้" body={data.message} />
        </Card>
      </div>
    );
  }

  const { overview: o, popular, users } = data;
  const maxSignup = Math.max(1, ...o.signups.map((s) => s.count));
  const signups14 = o.signups.reduce((sum, s) => sum + s.count, 0);
  const maxPopular = Math.max(1, ...popular.map((p) => p.tasks));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="แดชบอร์ดแอดมิน" subtitle="ภาพรวมผู้ใช้ทั้งหมดของ Mochi Do" />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="ผู้ใช้ทั้งหมด" value={o.totalUsers} tone="lavender" hint={`ใหม่ ${o.newUsers7d} คนใน 7 วัน`} />
        <StatCard label="ออนไลน์ใน 24 ชม." value={o.active24h} tone="mint" hint={`ใช้งานใน 7 วัน ${o.active7d} คน`} />
        <StatCard label="งานทั้งหมด" value={o.totalTasks} tone="butter" hint={`เสร็จแล้ว ${o.doneTasks} งาน`} />
        <StatCard label="หมวดหมู่ทั้งหมด" value={o.totalCategories} tone="pink" hint="รวมทุกบัญชี" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">ผู้สมัครใหม่ 14 วันล่าสุด</h2>
            <span className="text-sm font-semibold text-ink-muted">รวม {signups14} คน</span>
          </div>
          <figure className="flex flex-col gap-2">
            <div className="flex h-40 items-end gap-1.5" role="img" aria-label="กราฟจำนวนผู้สมัครใหม่รายวัน">
              {o.signups.map((s) => (
                <div key={s.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className={cn("text-xs font-bold text-ink-muted", s.count ? "" : "opacity-0")}>{s.count}</span>
                  <div
                    className={cn("w-full rounded-t-sm", s.count ? "border-[1.5px] border-ink bg-primary" : "bg-line-soft")}
                    style={{ height: `${Math.max(4, (s.count / maxSignup) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-1.5" aria-hidden="true">
              {o.signups.map((s) => (
                <span key={s.day} className="flex-1 text-center text-[11px] font-semibold text-ink-muted">
                  {dayLabel(s.day)}
                </span>
              ))}
            </div>
            <figcaption className="sr-only">{o.signups.map((s) => `วันที่ ${dayLabel(s.day)}: ${s.count} คน`).join(", ")}</figcaption>
          </figure>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">หมวดหมู่ยอดนิยม</h2>
          {popular.length === 0 ? (
            <p className="text-sm text-ink-muted">ยังไม่มีหมวดหมู่</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {popular.map((p, i) => (
                <li key={p.name} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-[15px] font-semibold">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold">{i + 1}</span>
                    <span className="min-w-0 truncate">{p.name}</span>
                    <span className="ml-auto shrink-0 text-sm text-ink-muted">
                      {p.tasks} งาน · {p.users} คนใช้
                    </span>
                  </div>
                  <div className="ml-8 h-2 overflow-hidden rounded-chip bg-line-soft" aria-hidden="true">
                    <div className="h-full rounded-chip bg-primary" style={{ width: `${Math.max(2, (p.tasks / maxPopular) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <AdminUsers users={users} tz={me.timezone} now={Date.now()} />
    </div>
  );
}
