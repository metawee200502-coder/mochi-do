"use client";

import { useActionState, useState } from "react";
import { updateProfile } from "@/actions/settings";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Field, FormMessage, Input, Select } from "@/components/ui/Field";
import { CATEGORY_COLORS, type Profile } from "@/lib/domain/types";
import type { CategoryColorKey } from "@/styles/tokens";
import { categoryColorName, categoryTag } from "../tasks/categoryStyle";

const themes = [
  { value: "pink", label: "ชมพูนม" },
  { value: "lavender", label: "ลาเวนเดอร์" },
  { value: "mint", label: "มินต์" },
  { value: "peach", label: "พีช" },
] as const;

const timezones = ["Asia/Bangkok", "Asia/Tokyo", "Asia/Singapore", "Europe/London", "America/New_York"];

export function ProfileForm({ me }: { me: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const [nickname, setNickname] = useState(me.nickname);
  const [color, setColor] = useState<CategoryColorKey>(me.avatarColor);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar person={{ nickname: nickname || "?", avatarColor: color, avatarUrl: me.avatarUrl }} size="lg" />
        <div>
          <p className="font-bold">{me.email}</p>
          <p className="text-sm text-ink-muted">อีเมลใช้เข้าสู่ระบบ เปลี่ยนไม่ได้</p>
        </div>
      </div>

      <Field label="ชื่อเล่น" error={errors?.nickname}>
        {(p) => <Input {...p} name="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} required />}
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold">สีอวตาร</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((c) => (
            <label
              key={c}
              className={cn(
                "flex h-10 cursor-pointer items-center rounded-chip px-4 text-sm font-bold has-[:checked]:ring-2 has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                categoryTag[c],
              )}
            >
              <input type="radio" name="avatarColor" value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" />
              {categoryColorName[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="ธีมสี" hint="ธีมอื่นจะมาในเวอร์ชันถัดไป ตอนนี้แอปใช้ธีมชมพูนม">
          {(p) => (
            <Select {...p} name="theme" defaultValue={me.theme}>
              {themes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="เขตเวลา" hint="ใช้คำนวณ “วันนี้” และเวลาแจ้งเตือน">
          {(p) => (
            <Select {...p} name="timezone" defaultValue={me.timezone}>
              {[...new Set([me.timezone, ...timezones])].map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      {state && <FormMessage tone={state.ok ? "success" : "error"}>{state.ok ? state.message : state.error}</FormMessage>}
      <Button type="submit" loading={pending} className="self-start">
        บันทึก
      </Button>
    </form>
  );
}
