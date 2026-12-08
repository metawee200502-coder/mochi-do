"use client";

import { useActionState, useTransition } from "react";
import { cancelInvitation, inviteToTeam, removeMember, renameTeam } from "@/actions/settings";
import { Avatar } from "@/components/ui/Avatar";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Feedback";
import { Field, FormMessage, Input } from "@/components/ui/Field";
import { Pill } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import type { TeamView } from "@/lib/data/people";
import { JoinLinkCard } from "./JoinLinkCard";

function CopyButton({ text }: { text: string }) {
  const toast = useToast();
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      icon="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast({ message: "คัดลอกลิงก์แล้ว" });
        } catch {
          toast({ message: "คัดลอกไม่ได้ กดค้างที่ลิงก์เพื่อคัดลอกเองนะ" });
        }
      }}
    >
      คัดลอก
    </Button>
  );
}

/** One team: name, join link, email invites, members and pending invitations (design: Web 07 / Mobile Team). */
export function TeamPanel({ team, meId, siteUrl, tz }: { team: TeamView; meId: string; siteUrl: string; tz: string }) {
  const [renameState, renameAction, renaming] = useActionState(renameTeam.bind(null, team.id), null);
  const [inviteState, inviteAction, inviting] = useActionState(inviteToTeam.bind(null, team.id), null);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    startTransition(async () => {
      const res = await fn();
      toast({ message: res.ok ? success : (res.error ?? "ไม่สำเร็จ") });
    });

  return (
    <div className="flex flex-col gap-5">
      {team.isOwner ? (
        <Card>
          <form action={renameAction} className="flex flex-col gap-3 md:flex-row md:items-end">
            <Field label="ชื่อทีม" className="flex-1" error={renameState && !renameState.ok ? renameState.fieldErrors?.name : undefined}>
              {(p) => <Input {...p} name="name" defaultValue={team.name} maxLength={60} required />}
            </Field>
            <Button type="submit" variant="secondary" loading={renaming}>
              บันทึกชื่อ
            </Button>
          </form>
          {renameState?.ok && <p className="mt-2 text-sm font-semibold text-done-ink">{renameState.message}</p>}
        </Card>
      ) : (
        <h2 className="text-xl font-bold">{team.name}</h2>
      )}

      {team.isOwner && <JoinLinkCard team={team} siteUrl={siteUrl} tz={tz} />}

      {team.isOwner && (
        <Card className="flex flex-col gap-3">
          <h3 className="text-lg font-bold">เชิญเฉพาะคนด้วยอีเมล</h3>
          <p className="text-sm text-ink-muted">ได้ลิงก์ส่วนตัวที่ใช้ได้กับอีเมลนี้เท่านั้น (หมดอายุใน 7 วัน) เหมาะกับการชวนทีละคน</p>
          <form action={inviteAction} className="flex flex-col gap-3 md:flex-row md:items-end">
            <Field label="อีเมลเพื่อน" className="flex-1" error={inviteState && !inviteState.ok ? inviteState.fieldErrors?.email : undefined}>
              {(p) => <Input {...p} name="email" type="email" inputMode="email" autoComplete="off" placeholder="friend@email.com" required />}
            </Field>
            <Button type="submit" loading={inviting} icon="send">
              สร้างลิงก์เชิญ
            </Button>
          </form>
          {inviteState && !inviteState.ok && !inviteState.fieldErrors && <FormMessage tone="error">{inviteState.error}</FormMessage>}
          {inviteState?.ok && inviteState.data && (
            <div className="flex flex-col gap-2 rounded-md bg-done p-3 md:flex-row md:items-center">
              <code className="min-w-0 flex-1 truncate text-sm font-semibold select-all">{inviteState.data.link}</code>
              <CopyButton text={inviteState.data.link} />
            </div>
          )}
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <h3 className="text-lg font-bold">สมาชิก ({team.members.length})</h3>
        <ul className="flex flex-col gap-2">
          {team.members.map((m) => (
            <li key={m.id} className="flex items-center gap-3">
              <Avatar person={m} />
              <span className="flex-1 font-semibold">
                {m.nickname}
                {m.id === meId && <span className="text-ink-muted"> (คุณ)</span>}
              </span>
              {m.role === "owner" && <Pill className="bg-primary-soft text-primary-ink">เจ้าของทีม</Pill>}
              {team.isOwner && m.role !== "owner" && (
                <IconButton
                  icon="x"
                  label={`เอา ${m.nickname} ออกจากทีม`}
                  tone="danger"
                  onClick={() => window.confirm(`เอา ${m.nickname} ออกจากทีม?`) && run(() => removeMember(team.id, m.id), `เอา ${m.nickname} ออกแล้ว`)}
                />
              )}
            </li>
          ))}
        </ul>
      </Card>

      {team.isOwner && team.invitations.length > 0 && (
        <Card className="flex flex-col gap-3">
          <h3 className="text-lg font-bold">คำเชิญที่รอตอบรับ</h3>
          <ul className="flex flex-col gap-3">
            {team.invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-semibold">{i.email}</span>
                <CopyButton text={`${siteUrl}/invite/${i.token}`} />
                <IconButton icon="trash" label={`ยกเลิกคำเชิญ ${i.email}`} tone="danger" onClick={() => run(() => cancelInvitation(i.id), "ยกเลิกคำเชิญแล้ว")} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
