"use server";

import { redirect } from "next/navigation";
import {
  fieldErrors,
  loginSchema,
  newPasswordSchema,
  resetRequestSchema,
  signupSchema,
} from "@/lib/domain/schemas";
import { siteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "./result";

/** Only allow redirects back into this app. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function login(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return fail(
      error.message.includes("Email not confirmed")
        ? "ยังไม่ได้ยืนยันอีเมล ลองเช็กกล่องจดหมายดูนะ"
        : "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
    );
  }
  redirect(safeNext(form.get("next")));
}

export async function signup(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { nickname: parsed.data.nickname },
      // Come back to where they started (e.g. a team join link) after confirming the email.
      emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`,
    },
  });
  if (error) {
    return fail(error.message.includes("already registered") ? "อีเมลนี้มีบัญชีอยู่แล้ว ลองเข้าสู่ระบบแทนนะ" : error.message);
  }
  // With email confirmation on, there is no session yet: ask the user to check their inbox.
  if (!data.session) return ok(undefined, "ส่งลิงก์ยืนยันไปที่อีเมลแล้ว กดลิงก์ในอีเมลเพื่อเริ่มใช้งานได้เลย");
  redirect(safeNext(form.get("next")));
}

export async function signInWithGoogle(form: FormData): Promise<void> {
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function requestPasswordReset(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = resetRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบอีเมล", fieldErrors(parsed.error));

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/reset-password?step=new`,
  });
  // Same answer whether or not the address exists, so nobody can probe for accounts.
  return ok(undefined, "ถ้ามีบัญชีนี้อยู่ เราส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้แล้ว");
}

export async function updatePassword(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบรหัสผ่าน", fieldErrors(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail("ลิงก์หมดอายุแล้ว ขอลิงก์ใหม่อีกครั้งนะ");
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Sign out from the admin app and stay in it (back to the admin sign-in page). */
export async function adminLogout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
