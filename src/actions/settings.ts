"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  categoryInputSchema,
  fieldErrors,
  inviteSchema,
  profileInputSchema,
  teamNameSchema,
} from "@/lib/domain/schemas";
import type { Category, NotificationType } from "@/lib/domain/types";
import { requireProfile } from "@/lib/data/session";
import { siteUrl, supabaseUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isPreset } from "@/components/ui/Mochi";
import { THEME_COOKIE, type CategoryColorKey } from "@/styles/tokens";
import { describeDbError } from "./dbError";
import { fail, ok, type ActionResult } from "./result";

const refresh = () => revalidatePath("/", "layout");

/* Categories ------------------------------------------------------------- */

/** Shared by the settings page and the quick "new category" button in the task form. */
async function insertCategory(input: { name: unknown; colorKey: unknown }): Promise<ActionResult<Category>> {
  const profile = await requireProfile();
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูล", fieldErrors(parsed.error));

  const supabase = await createClient();
  const { data: existing } = await supabase.from("categories").select("name").eq("owner_id", profile.id);
  const name = parsed.data.name;
  if ((existing ?? []).some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) {
    return fail(`มีหมวด “${name}” อยู่แล้ว`, { name: `มีหมวด “${name}” อยู่แล้ว` });
  }

  const category: Category = {
    id: crypto.randomUUID(),
    name,
    colorKey: parsed.data.colorKey as CategoryColorKey,
    sortOrder: existing?.length ?? 0,
    taskCount: 0,
  };
  const { error } = await supabase.from("categories").insert({
    id: category.id,
    owner_id: profile.id,
    name: category.name,
    color_key: category.colorKey,
    sort_order: category.sortOrder,
  });
  if (error) {
    console.error("createCategory failed", error);
    return fail(`เพิ่มหมวดไม่สำเร็จ: ${describeDbError(error)}`);
  }
  refresh();
  return ok(category, "เพิ่มหมวดแล้ว");
}

export async function createCategory(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const res = await insertCategory({ name: form.get("name") ?? "", colorKey: form.get("colorKey") ?? "" });
  return res.ok ? ok(undefined, res.message) : res;
}

/** Quick add from the task form: returns the new category so the form can select it straight away. */
export async function quickCreateCategory(name: string, colorKey: string): Promise<ActionResult<Category>> {
  return insertCategory({ name, colorKey });
}

export async function updateCategory(id: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = categoryInputSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูล", fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ name: parsed.data.name, color_key: parsed.data.colorKey as CategoryColorKey })
    .eq("id", id);
  if (error) return fail("แก้ไขหมวดไม่สำเร็จ");
  refresh();
  return ok(undefined, "บันทึกแล้ว");
}

/** Tasks in the category are kept; they just lose their category (ON DELETE SET NULL). */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) return fail("ลบหมวดไม่สำเร็จ");
  refresh();
  return ok();
}

/* Profile ------------------------------------------------------------------ */

export async function updateProfile(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const profile = await requireProfile();
  const parsed = profileInputSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูล", fieldErrors(parsed.error));

  const avatarUrl = parsed.data.avatarUrl || null;
  if (avatarUrl && !isPreset(avatarUrl) && !avatarUrl.startsWith(ownAvatarPrefix(profile.id))) {
    return fail("รูปโปรไฟล์ไม่ถูกต้อง ลองเลือกใหม่อีกครั้งนะ");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      nickname: parsed.data.nickname,
      avatar_color: parsed.data.avatarColor as CategoryColorKey,
      avatar_url: avatarUrl,
      theme: parsed.data.theme,
      timezone: parsed.data.timezone,
    })
    .eq("id", profile.id);
  if (error) return fail("บันทึกโปรไฟล์ไม่สำเร็จ");

  (await cookies()).set(THEME_COOKIE, parsed.data.theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
  return ok(undefined, "บันทึกโปรไฟล์แล้ว");
}

/** Photos may only come from the user's own folder in the public "avatars" bucket. */
const ownAvatarPrefix = (userId: string) => `${supabaseUrl}/storage/v1/object/public/avatars/${userId}/`;

/* Notification preferences ------------------------------------------------ */

export async function setNotificationPref(type: NotificationType, enabled: boolean): Promise<ActionResult> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notification_prefs")
    .upsert({ user_id: profile.id, type, enabled }, { onConflict: "user_id,type" });
  if (error) return fail("บันทึกการตั้งค่าไม่สำเร็จ");
  refresh();
  return ok();
}

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail("อัปเดตไม่สำเร็จ");
  refresh();
  return ok();
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .is("read_at", null);
  if (error) return fail("อัปเดตไม่สำเร็จ");
  refresh();
  return ok();
}

/* Team ---------------------------------------------------------------------- */

export async function renameTeam(teamId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = teamNameSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบชื่อทีม", fieldErrors(parsed.error));
  const supabase = await createClient();
  const { error } = await supabase.from("teams").update({ name: parsed.data.name }).eq("id", teamId);
  if (error) return fail("เปลี่ยนชื่อทีมไม่สำเร็จ (ทำได้เฉพาะเจ้าของทีม)");
  refresh();
  return ok(undefined, "เปลี่ยนชื่อทีมแล้ว");
}

/**
 * Creates an invitation and returns its link. The app doesn't send email itself:
 * the inviter copies the link and sends it (LINE, chat, email…).
 */
export async function inviteToTeam(
  teamId: string,
  _prev: ActionResult<{ link: string }> | null,
  form: FormData,
): Promise<ActionResult<{ link: string }>> {
  const profile = await requireProfile();
  const parsed = inviteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบอีเมล", fieldErrors(parsed.error));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_invitations")
    .insert({ team_id: teamId, email: parsed.data.email, invited_by: profile.id })
    .select("token")
    .single();
  if (error || !data) return fail("สร้างคำเชิญไม่สำเร็จ");
  refresh();
  return ok({ link: `${siteUrl}/invite/${data.token}` }, "สร้างลิงก์เชิญแล้ว คัดลอกไปส่งให้เพื่อนได้เลย");
}

export async function cancelInvitation(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("team_invitations").delete().eq("id", id);
  if (error) return fail("ยกเลิกคำเชิญไม่สำเร็จ");
  refresh();
  return ok();
}

export async function removeMember(teamId: string, userId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("team_members").delete().eq("team_id", teamId).eq("user_id", userId);
  if (error) return fail("นำสมาชิกออกไม่สำเร็จ");
  refresh();
  return ok();
}

export async function acceptInvitation(token: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", { p_token: token });
  if (error) redirect(`/invite/${token}?error=1`);
  refresh();
  redirect("/settings/team?joined=1");
}

/* Open join link --------------------------------------------------------------- */

/** Owner: turn the team's join link on, or replace it (the old link stops working). */
export async function rotateJoinLink(teamId: string): Promise<ActionResult<{ code: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("rotate_team_join_code", { p_team_id: teamId });
  if (error || !data) return fail("สร้างลิงก์ไม่สำเร็จ (ทำได้เฉพาะเจ้าของทีม)");
  refresh();
  return ok({ code: data });
}

/** Owner: "anyone with the link can join" (false) or "must be approved" (true). */
export async function setJoinApproval(teamId: string, requiresApproval: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_team_join_approval", {
    p_team_id: teamId,
    p_requires_approval: requiresApproval,
  });
  if (error) return fail("บันทึกการตั้งค่าไม่สำเร็จ (ทำได้เฉพาะเจ้าของทีม)");
  refresh();
  return ok();
}

/** Owner: approve or decline someone who asked to join. */
export async function respondJoinRequest(teamId: string, userId: string, approve: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_join_request", {
    p_team_id: teamId,
    p_user_id: userId,
    p_approve: approve,
  });
  if (error) return fail("ทำรายการไม่สำเร็จ คำขออาจถูกยกเลิกไปแล้ว");
  refresh();
  return ok();
}

/** Requester: withdraw a pending request. */
export async function cancelJoinRequest(code: string, teamId: string): Promise<void> {
  const profile = await requireProfile();
  const supabase = await createClient();
  await supabase.from("team_join_requests").delete().eq("team_id", teamId).eq("user_id", profile.id);
  redirect(`/join/${code}`);
}

/** Owner: turn the join link off. */
export async function disableJoinLink(teamId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("disable_team_join_code", { p_team_id: teamId });
  if (error) return fail("ปิดลิงก์ไม่สำเร็จ (ทำได้เฉพาะเจ้าของทีม)");
  refresh();
  return ok();
}

const JOIN_CODE = /^[A-Z2-9]{8}$/;
const normaliseCode = (raw: string) => raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Join the team behind a code (from the /join page or the "have a code?" box). */
export async function joinTeamByCode(code: string): Promise<void> {
  const clean = normaliseCode(code);
  if (!JOIN_CODE.test(clean)) redirect(`/join/${encodeURIComponent(code)}?error=1`);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_team_by_code", { p_code: clean });
  if (error) redirect(`/join/${clean}?error=${error.code === "53400" ? "full" : "1"}`);
  refresh();
  // "requested": the owner must approve first, so stay on the join page, which shows "waiting".
  redirect(data === "requested" ? `/join/${clean}` : "/settings/team?joined=1");
}

/** "มีโค้ดเข้าทีม?" form: accepts a bare code or a whole pasted link. */
export async function joinWithCodeForm(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const raw = String(form.get("code") ?? "");
  const code = normaliseCode(raw.split("/join/").pop() ?? "");
  if (!JOIN_CODE.test(code)) return fail("โค้ดไม่ถูกต้อง", { code: "โค้ดมี 8 ตัวอักษร เช่น K7MQ2XRA หรือวางทั้งลิงก์ก็ได้" });
  redirect(`/join/${code}`);
}

/* Onboarding ------------------------------------------------------------------ */

/** Remembers that the welcome slides were seen, then goes to sign-up or log-in. */
export async function finishWelcome(form: FormData): Promise<void> {
  const { cookies } = await import("next/headers");
  (await cookies()).set("mochi_seen_welcome", "1", { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  redirect(form.get("to") === "login" ? "/login" : "/signup");
}
