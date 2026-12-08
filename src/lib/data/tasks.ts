import "server-only";
import { notFound } from "next/navigation";
import { DEFAULT_TZ, localInputToIso, localDateKey } from "@/lib/domain/dates";
import type { Task, TaskDetail, TaskFilters } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import {
  TASK_DETAIL_SELECT,
  TASK_SELECT,
  toComment,
  toPerson,
  toSubtask,
  toTask,
  type TaskDetailRow,
  type TaskRow,
} from "./mappers";

/** Escapes characters that have meaning inside a PostgREST `or=` filter. */
const escapeLike = (q: string) => q.replace(/[%_,()\\]/g, (c) => `\\${c}`);

function dayStartIso(date: Date, offsetDays: number, tz: string): string {
  const key = localDateKey(new Date(date.getTime() + offsetDays * 86_400_000), tz);
  return localInputToIso(key, "00:00", tz);
}

/** Tasks the user owns or is tagged on, filtered. Sorting and grouping happen in lib/domain. */
export async function listTasks(userId: string, filters: TaskFilters = {}, tz: string = DEFAULT_TZ): Promise<Task[]> {
  const supabase = await createClient();
  let query = supabase.from("tasks").select(TASK_SELECT).is("deleted_at", null).limit(500);

  if (filters.q) {
    const q = escapeLike(filters.q.trim());
    query = query.or(`title.ilike.%${q}%,note.ilike.%${q}%`);
  }
  if (filters.status?.length) query = query.in("status", filters.status);
  if (filters.category?.length) query = query.in("category_id", filters.category);

  const now = new Date();
  if (filters.due === "today") {
    query = query.gte("due_at", dayStartIso(now, 0, tz)).lt("due_at", dayStartIso(now, 1, tz));
  } else if (filters.due === "week") {
    query = query.gte("due_at", dayStartIso(now, 0, tz)).lt("due_at", dayStartIso(now, 8, tz));
  } else if (filters.due === "overdue") {
    query = query.lt("due_at", dayStartIso(now, 0, tz)).neq("status", "done");
  } else if (filters.due === "none") {
    query = query.is("due_at", null);
  }

  if (filters.people === "mine") {
    query = query.eq("owner_id", userId);
  } else if (filters.people === "tagged") {
    const { data: tagged } = await supabase.from("task_assignees").select("task_id").eq("user_id", userId);
    query = query.in(
      "id",
      (tagged ?? []).map((t) => t.task_id),
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(`โหลดงานไม่สำเร็จ: ${error.message}`);
  return (data as unknown as TaskRow[]).map(toTask);
}

/** Tasks due between two instants (for the calendar). */
export async function listTasksDueBetween(fromIso: string, toIso: string): Promise<Task[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_SELECT)
    .is("deleted_at", null)
    .gte("due_at", fromIso)
    .lt("due_at", toIso)
    .order("due_at");
  if (error) throw new Error(`โหลดปฏิทินไม่สำเร็จ: ${error.message}`);
  return (data as unknown as TaskRow[]).map(toTask);
}

/** One task with owner, subtasks and comments. 404s if it doesn't exist or isn't visible. */
export async function getTask(id: string): Promise<TaskDetail> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select(TASK_DETAIL_SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw new Error(`โหลดงานไม่สำเร็จ: ${error.message}`);
  if (!data) notFound();

  const row = data as unknown as TaskDetailRow;
  return {
    ...toTask(row),
    owner: toPerson(row.owner),
    subtasks: [...row.subtask_list].sort((a, b) => a.sort_order - b.sort_order).map(toSubtask),
    comments: [...row.comments].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(toComment),
  };
}
