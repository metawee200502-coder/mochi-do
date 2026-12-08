"use client";

import { useMemo, useState } from "react";
import { categoryDot } from "@/components/features/tasks/categoryStyle";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Card } from "@/components/ui/Feedback";
import { Input, Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import type { AdminUser } from "@/lib/data/admin";

type SortKey = "signup" | "online" | "name";

const MIN = 60_000;
/** "Online now" = seen in the last 10 minutes (the app marks activity every 5). */
const ONLINE_WINDOW = 10 * MIN;

function formatDate(iso: string, tz: string, withTime = false) {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: tz,
  }).format(new Date(iso));
}

function timeAgo(iso: string | null, now: number, tz: string) {
  if (!iso) return "ยังไม่เคยเข้า";
  const diff = now - Date.parse(iso);
  if (diff < ONLINE_WINDOW) return "ออนไลน์อยู่";
  if (diff < 60 * MIN) return `${Math.floor(diff / MIN)} นาทีที่แล้ว`;
  if (diff < 24 * 60 * MIN) return `${Math.floor(diff / (60 * MIN))} ชม.ที่แล้ว`;
  if (diff < 30 * 24 * 60 * MIN) return `${Math.floor(diff / (24 * 60 * MIN))} วันที่แล้ว`;
  return formatDate(iso, tz);
}

const isOnline = (iso: string | null, now: number) => !!iso && now - Date.parse(iso) < ONLINE_WINDOW;

/** Searchable, sortable list of every user; tap a row to see that user's details. */
/** `now` comes from the server render so "x minutes ago" reads the same on server and browser. */
export function AdminUsers({ users, tz, now }: { users: AdminUser[]; tz: string; now: number }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("signup");
  const [selected, setSelected] = useState<AdminUser | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? users.filter((u) => u.nickname.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : [...users];
    const time = (iso: string | null) => (iso ? Date.parse(iso) : 0);
    list.sort((a, b) =>
      sort === "name"
        ? a.nickname.localeCompare(b.nickname, "th")
        : sort === "online"
          ? time(b.lastOnlineAt) - time(a.lastOnlineAt)
          : time(b.signedUpAt) - time(a.signedUpAt),
    );
    return list;
  }, [users, query, sort]);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-bold">ผู้ใช้ทั้งหมด ({users.length})</h2>
        <div className="flex w-full flex-col gap-2 min-[480px]:flex-row md:w-auto">
          <div className="relative min-w-0 flex-1 md:w-64">
            <Icon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อหรืออีเมล"
              aria-label="ค้นหาผู้ใช้"
              className="pl-10"
            />
          </div>
          <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="เรียงตาม" className="md:w-48">
            <option value="signup">สมัครล่าสุดก่อน</option>
            <option value="online">ออนไลน์ล่าสุดก่อน</option>
            <option value="name">ชื่อ ก–ฮ</option>
          </Select>
        </div>
      </div>

      {/* Column titles (tablet and up) */}
      <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_80px] gap-3 px-3 text-sm font-bold text-ink-muted md:grid">
        <span>ผู้ใช้</span>
        <span>สมัครเมื่อ</span>
        <span>ออนไลน์ล่าสุด</span>
        <span className="text-right">งาน</span>
      </div>

      {shown.length === 0 ? (
        <p className="py-6 text-center text-ink-muted">ไม่พบผู้ใช้ที่ตรงกับ “{query}”</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {shown.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => setSelected(u)}
                aria-label={`ดูข้อมูลของ ${u.nickname}`}
                className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 rounded-md px-2 py-2.5 text-left hover:bg-primary-soft focus-visible:outline-3 focus-visible:outline-focus md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_80px] md:px-3"
              >
                <span className="row-span-2 flex min-w-0 items-center gap-3 md:row-span-1">
                  <span className="relative shrink-0">
                    <Avatar person={u} />
                    {isOnline(u.lastOnlineAt, now) && (
                      <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface bg-[#2fb37a]" aria-hidden="true" />
                    )}
                  </span>
                  <span className="hidden min-w-0 flex-col md:flex">
                    <span className="flex items-center gap-1.5 truncate font-bold">
                      {u.nickname}
                      {u.isAdmin && <AdminBadge />}
                    </span>
                    <span className="truncate text-sm text-ink-muted">{u.email}</span>
                  </span>
                </span>

                {/* Phone: name + one summary line */}
                <span className="flex min-w-0 items-center gap-1.5 truncate font-bold md:hidden">
                  {u.nickname}
                  {u.isAdmin && <AdminBadge />}
                </span>
                <span className="truncate text-[13px] text-ink-muted md:hidden">
                  สมัคร {formatDate(u.signedUpAt, tz)} · {timeAgo(u.lastOnlineAt, now, tz)}
                </span>

                <span className="hidden text-sm md:block">{formatDate(u.signedUpAt, tz)}</span>
                <span className={cn("hidden text-sm md:block", isOnline(u.lastOnlineAt, now) && "font-bold text-[#1f8a5b]")}>
                  {timeAgo(u.lastOnlineAt, now, tz)}
                </span>
                <span className="hidden text-right text-sm font-semibold md:block">{u.taskCount}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && <UserDetail user={selected} tz={tz} now={now} onClose={() => setSelected(null)} />}
    </Card>
  );
}

function AdminBadge() {
  return <span className="shrink-0 rounded-chip bg-study px-2 py-0.5 text-[11px] font-bold text-study-ink">แอดมิน</span>;
}

function UserDetail({ user, tz, now, onClose }: { user: AdminUser; tz: string; now: number; onClose: () => void }) {
  const rows: [string, string][] = [
    ["ชื่อผู้ใช้", user.nickname],
    ["อีเมล", user.email || "–"],
    ["สมัครเมื่อ", formatDate(user.signedUpAt, tz, true)],
    ["ออนไลน์ล่าสุด", user.lastOnlineAt ? `${timeAgo(user.lastOnlineAt, now, tz)} (${formatDate(user.lastOnlineAt, tz, true)})` : "ยังไม่เคยเข้า"],
    ["เข้าสู่ระบบล่าสุด", user.lastSignInAt ? formatDate(user.lastSignInAt, tz, true) : "–"],
    ["งาน", `${user.taskCount} งาน (เสร็จ ${user.doneCount})`],
  ];

  return (
    <Modal open onClose={onClose} title={user.nickname} art={<Avatar person={user} size="lg" />}>
      {user.isAdmin && <AdminBadge />}
      <dl className="w-full divide-y divide-line-soft rounded-md border-[1.5px] border-line-soft text-left text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2">
            <dt className="font-bold text-ink-muted">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-3 py-2">
          <dt className="font-bold text-ink-muted">หมวดหมู่</dt>
          <dd className="flex flex-wrap gap-1.5">
            {user.categories.length === 0
              ? "–"
              : user.categories.map((c) => (
                  <span key={c.name} className="inline-flex items-center gap-1.5 rounded-chip bg-surface-soft px-2 py-0.5 font-semibold">
                    <span className={cn("size-2 rounded-full", categoryDot[c.colorKey])} aria-hidden="true" />
                    {c.name}
                  </span>
                ))}
          </dd>
        </div>
      </dl>
      <Button type="button" className="mt-1 w-full" onClick={onClose} autoFocus>
        ปิด
      </Button>
    </Modal>
  );
}
