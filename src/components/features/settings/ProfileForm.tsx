"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updateProfile } from "@/actions/settings";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { Field, FormMessage, Input, Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { CATEGORY_COLORS, type Profile } from "@/lib/domain/types";
import { THEMES, themePalettes, type CategoryColorKey, type ThemeKey } from "@/styles/tokens";
import { categoryColorName, categoryTag } from "../tasks/categoryStyle";
import { AvatarPicker } from "./AvatarPicker";

const timezones = ["Asia/Bangkok", "Asia/Tokyo", "Asia/Singapore", "Europe/London", "America/New_York"];

export function ProfileForm({ me }: { me: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  const [nickname, setNickname] = useState(me.nickname);
  const [color, setColor] = useState<CategoryColorKey>(me.avatarColor);
  const [theme, setTheme] = useState<ThemeKey>(me.theme);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  // Preview the theme as soon as it's tapped; if the user leaves without saving, put the saved one back.
  const saved = useRef(me.theme);
  saved.current = me.theme;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => () => void (document.documentElement.dataset.theme = saved.current), []);

  return (
    <form action={action} className="flex flex-col gap-6">
      <AvatarPicker userId={me.id} nickname={nickname} avatarColor={color} initialUrl={me.avatarUrl} />

      <p className="-mt-3 text-sm text-ink-muted">
        {me.email} · อีเมลใช้เข้าสู่ระบบ เปลี่ยนไม่ได้
      </p>

      <Field label="ชื่อเล่น" error={errors?.nickname}>
        {(p) => <Input {...p} name="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30} required />}
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold">สีพื้นหลังตัวอักษร</legend>
        <p className="-mt-1 mb-1 text-xs text-ink-muted">ใช้ตอนที่ไม่ได้เลือกรูปหรือโมจิ</p>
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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold">ธีมสีของแอป</legend>
        <p className="-mt-1 mb-1 text-xs text-ink-muted">กดเพื่อดูตัวอย่างได้เลย แล้วกดบันทึกเพื่อใช้ทุกเครื่อง</p>
        <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3">
          {THEMES.map((t) => {
            const p = themePalettes[t];
            const active = theme === t;
            return (
              <label
                key={t}
                className={cn(
                  "flex cursor-pointer flex-col gap-2 rounded-md border-[1.5px] p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus",
                  active ? "border-ink" : "border-line hover:border-line-strong",
                )}
                style={{ backgroundColor: p.app }}
              >
                <input type="radio" name="theme" value={t} checked={active} onChange={() => setTheme(t)} className="sr-only" />
                <span className="flex items-center justify-between">
                  <span className="flex -space-x-1.5" aria-hidden="true">
                    <span className="size-6 rounded-full border-2 border-surface" style={{ backgroundColor: p.primary }} />
                    <span className="size-6 rounded-full border-2 border-surface" style={{ backgroundColor: p.primarySoft }} />
                    <span className="size-6 rounded-full border-2 border-surface" style={{ backgroundColor: p.primaryInk }} />
                  </span>
                  {active && <Icon name="check" size={16} />}
                </span>
                <span className="text-sm font-bold">{p.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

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

      {state && <FormMessage tone={state.ok ? "success" : "error"}>{state.ok ? state.message : state.error}</FormMessage>}
      <Button type="submit" loading={pending} className="self-start">
        บันทึก
      </Button>
    </form>
  );
}
