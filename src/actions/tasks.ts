"use server";

import { revalidatePath } from "next/cache";
import { localInputToIso } from "@/lib/domain/dates";
import { commentInputSchema, fieldErrors, subtaskInputSchema, taskInputSchema } from "@/lib/domain/schemas";
import type { TaskStatus } from "@/lib/domain/types";
import { requireProfile } from "@/lib/data/session";
import { createClient } from "@/lib/supabase/server";
import { describeDbError } from "./dbError";
import { fail, ok, type ActionResult } from "./result";

const refresh = () => revalidatePath("/", "layout");

/** Reads the task form (FormData) into the shape taskInputSchema expects. */
function readTaskForm(form: FormData) {
  return {
    title: form.get("title") ?? "",
    note: form.get("note") ?? "",
    categoryId: form.get("categoryId") ?? "",
    status: form.get("status") || "todo",
    priority: form.get("priority") || "mid",
    dueDate: form.get("dueDate") ?? "",
    dueTime: form.get("dueTime") ?? "",
    remindBeforeMin: form.get("remindBeforeMin") ?? "",
    assigneeIds: form.getAll("assigneeIds").map(String),
    subtasks: form
      .getAll("subtasks")
      .map(String)
      .filter((s) => s.trim()),
  };
}

export type SavedTask = { id: string; warnings?: string[] };

export async function createTask(_prev: ActionResult<SavedTask> | null, form: FormData): Promise<ActionResult<SavedTask>> {
  const profile = await requireProfile();
  const parsed = taskInputSchema.safeParse(readTaskForm(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors(parsed.error));
  const input = parsed.data;

  const supabase = await createClient();
  // Make the id here instead of reading it back with .select(): the read-back (INSERT ... RETURNING)
  // is checked against the "read own or tagged" policy, whose can_view_task() lookup cannot yet see
  // the row being inserted, so Postgres rejected every new task.
  const task = { id: crypto.randomUUID() };
  const { error } = await supabase
    .from("tasks")
    .insert({
      id: task.id,
      owner_id: profile.id,
      title: input.title,
      note: input.note,
      category_id: input.categoryId ?? null,
      status: input.status as TaskStatus,
      priority: input.priority as "low" | "mid" | "high",
      due_at: input.dueDate ? localInputToIso(input.dueDate, input.dueTime, profile.timezone) : null,
      remind_before_min: input.dueDate ? (input.remindBeforeMin ?? null) : null,
    });
  if (error) {
    console.error("createTask failed", error);
    return fail(describeDbError(error));
  }

  // The task itself is saved from here on, so later problems are warnings, not failures.
  const warnings: string[] = [];
  // Subtasks before tags: friends get one "tagged" notification, not one per starting subtask.
  if (input.subtasks.length) {
    const { error: subError } = await supabase
      .from("subtasks")
      .insert(input.subtasks.map((title, i) => ({ task_id: task.id, title, sort_order: i })));
    if (subError) {
      console.error("createTask: subtasks failed", subError);
      warnings.push("บันทึกงานย่อยไม่สำเร็จ ลองเพิ่มใหม่ในหน้ารายละเอียดนะ");
    }
  }
  if (input.assigneeIds.length) {
    const { error: tagError } = await supabase
      .from("task_assignees")
      .insert(input.assigneeIds.map((user_id) => ({ task_id: task.id, user_id })));
    if (tagError) {
      console.error("createTask: tagging failed", tagError);
      warnings.push("แท็กเพื่อนไม่สำเร็จ (แท็กได้เฉพาะคนในทีม) ลองแท็กใหม่ในหน้ารายละเอียดนะ");
    }
  }

  refresh();
  return ok({ id: task.id, warnings }, "เพิ่มงานแล้ว");
}

export async function updateTask(
  id: string,
  _prev: ActionResult<{ id: string }> | null,
  form: FormData,
): Promise<ActionResult<{ id: string }>> {
  const profile = await requireProfile();
  const parsed = taskInputSchema.safeParse(readTaskForm(form));
  if (!parsed.success) return fail("กรุณาตรวจสอบข้อมูลอีกครั้ง", fieldErrors(parsed.error));
  const input = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      title: input.title,
      note: input.note,
      category_id: input.categoryId ?? null,
      status: input.status as TaskStatus,
      priority: input.priority as "low" | "mid" | "high",
      due_at: input.dueDate ? localInputToIso(input.dueDate, input.dueTime, profile.timezone) : null,
      remind_before_min: input.dueDate ? (input.remindBeforeMin ?? null) : null,
    })
    .eq("id", id);
  if (error) return fail("แก้ไขงานไม่สำเร็จ (แก้ได้เฉพาะเจ้าของงาน)");

  // Replace the tag list: remove people no longer tagged, add new ones.
  const { data: current } = await supabase.from("task_assignees").select("user_id").eq("task_id", id);
  const before = new Set((current ?? []).map((a) => a.user_id));
  const after = new Set(input.assigneeIds);
  const removed = [...before].filter((u) => !after.has(u));
  const added = [...after].filter((u) => !before.has(u));
  if (removed.length) await supabase.from("task_assignees").delete().eq("task_id", id).in("user_id", removed);
  if (added.length) await supabase.from("task_assignees").insert(added.map((user_id) => ({ task_id: id, user_id })));

  refresh();
  return ok({ id }, "บันทึกการแก้ไขแล้ว");
}

/** Owner or anyone tagged can change status (enforced by the set_task_status function). */
export async function setTaskStatus(id: string, status: TaskStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_task_status", { p_task_id: id, p_status: status });
  if (error) return fail("เปลี่ยนสถานะไม่สำเร็จ");
  refresh();
  return ok();
}

/** Soft delete: the task can be restored for 30 days (the UI offers 6 seconds of "undo"). */
export async function deleteTask(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ deleted_at: new Date().toISOString() }).eq("id", id);
  if (error) return fail("ลบงานไม่สำเร็จ (ลบได้เฉพาะเจ้าของงาน)");
  refresh();
  return ok();
}

export async function restoreTask(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ deleted_at: null }).eq("id", id);
  if (error) return fail("กู้คืนงานไม่สำเร็จ");
  refresh();
  return ok();
}

const subtaskError = (error: { code?: string; message?: string }, what: string) =>
  error.code === "23514" && error.message?.includes("assignee")
    ? "มอบงานย่อยได้เฉพาะคนที่อยู่ในงานนี้ (เจ้าของงานหรือคนที่ถูกแท็ก)"
    : `${what}ไม่สำเร็จ: ${describeDbError(error)}`;

/** Anyone on the task (owner or tagged) can add a subtask, optionally giving it to someone on the task. */
export async function addSubtask(taskId: string, title: string, assigneeId: string | null = null): Promise<ActionResult> {
  const parsed = subtaskInputSchema.safeParse({ title });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
  const supabase = await createClient();
  const { count } = await supabase.from("subtasks").select("id", { count: "exact", head: true }).eq("task_id", taskId);
  const { error } = await supabase
    .from("subtasks")
    .insert({ task_id: taskId, title: parsed.data.title, sort_order: count ?? 0, assignee_id: assigneeId || null });
  if (error) {
    console.error("addSubtask failed", error);
    return fail(subtaskError(error, "เพิ่มงานย่อย"));
  }
  refresh();
  return ok();
}

export async function toggleSubtask(id: string, done: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("subtasks").update({ done }).eq("id", id).select("id");
  if (error) return fail(subtaskError(error, "อัปเดตงานย่อย"));
  if (!data?.length) return fail("อัปเดตงานย่อยไม่สำเร็จ (ติ๊กได้เฉพาะคนที่อยู่ในงานนี้)");
  refresh();
  return ok();
}

/** Give a subtask to someone on the task, or back to "anyone" with null. */
export async function setSubtaskAssignee(id: string, assigneeId: string | null): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("subtasks").update({ assignee_id: assigneeId }).eq("id", id).select("id");
  if (error) {
    console.error("setSubtaskAssignee failed", error);
    return fail(subtaskError(error, "มอบงานย่อย"));
  }
  if (!data?.length) return fail("มอบงานย่อยไม่สำเร็จ (ทำได้เฉพาะคนที่อยู่ในงานนี้)");
  refresh();
  return ok();
}

export async function deleteSubtask(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("subtasks").delete().eq("id", id).select("id");
  if (error) return fail(subtaskError(error, "ลบงานย่อย"));
  if (!data?.length) return fail("ลบได้เฉพาะเจ้าของงานหรือคนที่เพิ่มงานย่อยนี้");
  refresh();
  return ok();
}

export async function addComment(taskId: string, _prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const profile = await requireProfile();
  const parsed = commentInputSchema.safeParse({ body: form.get("body") ?? "" });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง");
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .insert({ task_id: taskId, author_id: profile.id, body: parsed.data.body });
  if (error) return fail("ส่งความเห็นไม่สำเร็จ");
  refresh();
  return ok();
}
