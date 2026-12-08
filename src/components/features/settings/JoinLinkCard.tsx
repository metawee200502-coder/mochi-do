"use client";

import { useOptimistic, useTransition } from "react";
import { disableJoinLink, respondJoinRequest, rotateJoinLink, setJoinApproval } from "@/actions/settings";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Card } from "@/components/ui/Feedback";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { TeamView } from "@/lib/data/people";
import { formatRelative } from "@/lib/domain/dates";

type Access = "open" | "approval";

const accessOptions: { value: Access; label: string; hint: string; icon: IconName }[] = [
  { value: "open", label: "ทุกคนที่มีลิงก์", hint: "กดลิงก์แล้วเข้าทีมได้ทันที", icon: "users" },
  { value: "approval", label: "ต้องอนุมัติก่อน", hint: "เพื่อนกดขอเข้าร่วม แล้วคุณเลือกอนุมัติ", icon: "check" },
];

/**
 * Owner's share box, Google-Drive style: one link, a "who can join" choice,
 * copy / replace / turn off, and the list of people waiting for approval.
 */
export function JoinLinkCard({ team, siteUrl, tz }: { team: TeamView; siteUrl: string; tz: string }) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const link = team.joinLink;
  const [access, setAccessOptimistic] = useOptimistic<Access>(link?.requiresApproval ? "approval" : "open");
  const url = link ? `${siteUrl}/join/${link.code}` : "";

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) =>
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) toast({ message: res.error ?? "ไม่สำเร็จ" });
      else if (success) toast({ message: success });
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ message: "คัดลอกลิงก์แล้ว ส่งในกลุ่ม LINE ได้เลย" });
    } catch {
      toast({ message: "คัดลอกไม่ได้ กดค้างที่ลิงก์เพื่อคัดลอกเองนะ" });
    }
  };

  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary-ink">
            <Icon name="users" size={20} />
          </span>
          <div>
            <h3 className="text-lg font-bold">ลิงก์เข้าทีม</h3>
            <p className="text-sm text-ink-muted">ส่งลิงก์เดียวในกลุ่มแชต เพื่อนกดแล้วเข้าทีมได้ ไม่ต้องใส่อีเมลทีละคน</p>
          </div>
        </div>

        {!link ? (
          <Button className="self-start" icon="plus" loading={pending} onClick={() => run(() => rotateJoinLink(team.id), "เปิดลิงก์เข้าทีมแล้ว")}>
            เปิดลิงก์เข้าทีม
          </Button>
        ) : (
          <>
            <div className="flex flex-col gap-2 rounded-md border-[1.5px] border-line bg-surface-soft p-3 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <code className="block truncate text-sm font-semibold select-all">{url}</code>
                <span className="text-xs text-ink-muted">
                  หรือพิมพ์โค้ด <strong className="font-mono tracking-widest text-ink">{link.code}</strong>
                </span>
              </div>
              <Button type="button" size="sm" icon="copy" onClick={copy}>
                คัดลอกลิงก์
              </Button>
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-bold">ใครเข้าทีมด้วยลิงก์นี้ได้บ้าง</legend>
              <div className="grid gap-2 md:grid-cols-2">
                {accessOptions.map((o) => (
                  <label
                    key={o.value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-md border-[1.5px] p-3",
                      "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                      access === o.value ? "border-ink bg-primary-soft" : "border-line bg-surface hover:bg-surface-soft",
                    )}
                  >
                    <input
                      type="radio"
                      name={`access-${team.id}`}
                      value={o.value}
                      checked={access === o.value}
                      onChange={() =>
                        startTransition(async () => {
                          setAccessOptimistic(o.value);
                          const res = await setJoinApproval(team.id, o.value === "approval");
                          toast({ message: res.ok ? `ตั้งเป็น “${o.label}” แล้ว` : res.error });
                        })
                      }
                      className="sr-only"
                    />
                    <Icon name={o.icon} size={18} className="mt-0.5 shrink-0" />
                    <span className="flex flex-col">
                      <span className="font-bold">{o.label}</span>
                      <span className="text-sm text-ink-muted">{o.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={pending}
                onClick={() =>
                  window.confirm("สร้างลิงก์ใหม่? ลิงก์เดิมที่ส่งไปแล้วจะใช้ไม่ได้อีก") &&
                  run(() => rotateJoinLink(team.id), "สร้างลิงก์ใหม่แล้ว ลิงก์เดิมใช้ไม่ได้แล้ว")
                }
              >
                สร้างลิงก์ใหม่
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={pending}
                onClick={() =>
                  window.confirm("ปิดลิงก์เข้าทีม? คนที่มีลิงก์จะเข้าทีมไม่ได้ (เปิดใหม่ได้ภายหลัง)") &&
                  run(() => disableJoinLink(team.id), "ปิดลิงก์แล้ว")
                }
              >
                ปิดลิงก์
              </Button>
            </div>
          </>
        )}
      </Card>

      {team.joinRequests.length > 0 && (
        <Card className="flex flex-col gap-3 border-primary bg-primary-soft">
          <h3 className="text-lg font-bold">รออนุมัติ ({team.joinRequests.length})</h3>
          <ul className="flex flex-col gap-3">
            {team.joinRequests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3">
                <Avatar person={r} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-bold">{r.nickname}</span>
                  <span className="text-xs text-ink-muted">ขอเข้าร่วม {formatRelative(r.requestedAt, new Date(), tz)}</span>
                </span>
                <Button size="sm" icon="check" disabled={pending} onClick={() => run(() => respondJoinRequest(team.id, r.id, true), `อนุมัติ ${r.nickname} แล้ว`)}>
                  อนุมัติ
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => run(() => respondJoinRequest(team.id, r.id, false), `ปฏิเสธคำขอของ ${r.nickname} แล้ว`)}
                >
                  ปฏิเสธ
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
