"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, requestPasswordReset, signInWithGoogle, signup, updatePassword } from "@/actions/auth";
import type { ActionResult } from "@/actions/result";
import { Button } from "@/components/ui/Button";
import { Field, FormMessage, Input } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/layout/Logo";

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6 flex flex-col gap-2">
      <Logo size={44} />
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="text-ink-muted">{subtitle}</p>
    </div>
  );
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-14" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        aria-pressed={show}
        className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-sm text-ink-muted"
      >
        <Icon name={show ? "eyeOff" : "eye"} size={18} />
      </button>
    </div>
  );
}

function GoogleButton({ next }: { next?: string }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next ?? ""} />
      <Button type="submit" variant="secondary" className="w-full">
        <Icon name="google" />
        ดำเนินการต่อด้วย Google
      </Button>
    </form>
  );
}

function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-sm text-ink-muted" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      หรือ
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

interface LoginFormProps {
  next?: string;
  error?: string;
  title?: string;
  subtitle?: string;
  /** The admin sign-in page hides "sign up" (admins are added in the database). */
  showSignup?: boolean;
}

export function LoginForm({
  next,
  error,
  title = "ยินดีต้อนรับกลับ",
  subtitle = "เข้าสู่ระบบเพื่อดูงานของคุณ",
  showSignup = true,
}: LoginFormProps) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(login, null);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  return (
    <>
      <Heading title={title} subtitle={subtitle} />
      <GoogleButton next={next} />
      <Divider />
      <form action={action} className="flex flex-col gap-4" noValidate>
        {error === "google" && <FormMessage tone="error">เข้าสู่ระบบด้วย Google ไม่สำเร็จ ลองอีกครั้งนะ</FormMessage>}
        {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="อีเมล" error={fe.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Field label="รหัสผ่าน" error={fe.password}>
          {(p) => <PasswordInput {...p} name="password" autoComplete="current-password" required />}
        </Field>
        <Link href="/reset-password" className="-mt-1 self-end text-sm font-bold">
          ลืมรหัสผ่าน?
        </Link>
        <Button type="submit" size="lg" loading={pending}>
          เข้าสู่ระบบ
        </Button>
      </form>
      {showSignup && (
        <p className="mt-6 text-center text-sm">
          ยังไม่มีบัญชี? <Link href="/signup" className="font-bold">สมัครฟรี</Link>
        </p>
      )}
    </>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(signup, null);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  if (state?.ok) {
    return (
      <>
        <Heading title="เช็กอีเมลนะ" subtitle={state.message ?? ""} />
        <Link href="/login" className="font-bold">
          กลับไปหน้าเข้าสู่ระบบ
        </Link>
      </>
    );
  }
  return (
    <>
      <Heading title="สร้างบัญชีใหม่" subtitle="ใช้เวลาไม่ถึงนาที แล้วเริ่มจดงานได้เลย" />
      <GoogleButton next={next} />
      <Divider />
      <form action={action} className="flex flex-col gap-4" noValidate>
        {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="ชื่อเล่น" error={fe.nickname}>
          {(p) => <Input {...p} name="nickname" autoComplete="nickname" maxLength={40} required />}
        </Field>
        <Field label="อีเมล" error={fe.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Field label="รหัสผ่าน" error={fe.password} hint="อย่างน้อย 8 ตัวอักษร">
          {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" minLength={8} required />}
        </Field>
        <Button type="submit" size="lg" loading={pending}>
          สมัครสมาชิก
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        มีบัญชีอยู่แล้ว? <Link href="/login" className="font-bold">เข้าสู่ระบบ</Link>
      </p>
    </>
  );
}

export function ResetRequestForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(requestPasswordReset, null);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  return (
    <>
      <Heading title="ลืมรหัสผ่าน" subtitle="ใส่อีเมลที่ใช้สมัคร เราจะส่งลิงก์ตั้งรหัสใหม่ให้" />
      <form action={action} className="flex flex-col gap-4" noValidate>
        {state?.ok && <FormMessage tone="success">{state.message}</FormMessage>}
        {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
        <Field label="อีเมล" error={fe.email}>
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" required />}
        </Field>
        <Button type="submit" size="lg" loading={pending}>
          ส่งลิงก์
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-bold">กลับไปหน้าเข้าสู่ระบบ</Link>
      </p>
    </>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(updatePassword, null);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  return (
    <>
      <Heading title="ตั้งรหัสผ่านใหม่" subtitle="เลือกรหัสที่จำง่ายสำหรับคุณ แต่เดายากสำหรับคนอื่น" />
      <form action={action} className="flex flex-col gap-4" noValidate>
        {state && !state.ok && <FormMessage tone="error">{state.error}</FormMessage>}
        <Field label="รหัสผ่านใหม่" error={fe.password} hint="อย่างน้อย 8 ตัวอักษร">
          {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" minLength={8} required />}
        </Field>
        <Button type="submit" size="lg" loading={pending}>
          บันทึกรหัสผ่าน
        </Button>
      </form>
    </>
  );
}
