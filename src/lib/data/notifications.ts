import "server-only";
import type { AppNotification, NotificationType } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import { PERSON_COLUMNS, toNotification, type NotificationRow } from "./mappers";

export type NotificationFilter = "all" | "unread" | "due" | "tag" | "status";

const typesFor: Record<Exclude<NotificationFilter, "all" | "unread">, NotificationType[]> = {
  due: ["due_soon", "overdue"],
  tag: ["tagged", "commented", "subtask_added", "subtask_assigned"],
  status: ["status_changed", "subtask_done"],
};

export async function listNotifications(userId: string, filter: NotificationFilter = "all"): Promise<AppNotification[]> {
  const supabase = await createClient();
  let query = supabase
    .from("notifications")
    .select(`id, type, task_id, payload, read_at, created_at, actor:profiles!notifications_actor_id_fkey(${PERSON_COLUMNS})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (filter === "unread") query = query.is("read_at", null);
  else if (filter !== "all") query = query.in("type", typesFor[filter]);

  const { data, error } = await query;
  if (error) throw new Error(`โหลดการแจ้งเตือนไม่สำเร็จ: ${error.message}`);
  return (data as unknown as NotificationRow[]).map(toNotification);
}

export async function countUnread(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function getNotificationPrefs(userId: string): Promise<Record<NotificationType, boolean>> {
  const supabase = await createClient();
  const { data } = await supabase.from("notification_prefs").select("type, enabled").eq("user_id", userId);
  const prefs: Record<NotificationType, boolean> = {
    due_soon: true,
    overdue: true,
    tagged: true,
    commented: true,
    status_changed: true,
    subtask_added: true,
    subtask_assigned: true,
    subtask_done: true,
  };
  for (const p of data ?? []) prefs[p.type] = p.enabled;
  return prefs;
}
