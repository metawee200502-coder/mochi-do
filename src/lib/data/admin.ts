import "server-only";
import type { CategoryColorKey } from "@/styles/tokens";
import { createClient } from "@/lib/supabase/server";

export interface AdminOverview {
  totalUsers: number;
  newUsers7d: number;
  active24h: number;
  active7d: number;
  totalTasks: number;
  doneTasks: number;
  totalCategories: number;
  /** Sign-ups per day for the last 14 days (Bangkok dates, oldest first). */
  signups: { day: string; count: number }[];
}

export interface PopularCategory {
  name: string;
  users: number;
  tasks: number;
}

export interface AdminUser {
  id: string;
  nickname: string;
  email: string;
  avatarColor: CategoryColorKey;
  avatarUrl: string | null;
  signedUpAt: string;
  /** Latest of "opened the app" and "signed in". Null if never seen. */
  lastOnlineAt: string | null;
  lastSignInAt: string | null;
  taskCount: number;
  doneCount: number;
  categories: { name: string; colorKey: CategoryColorKey }[];
  isAdmin: boolean;
}

export type AdminData =
  | { ok: true; overview: AdminOverview; popular: PopularCategory[]; users: AdminUser[] }
  | { ok: false; reason: "not_set_up" | "failed"; message: string };

const latest = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);

/** Everything the /admin page shows. Only works for admins (checked again inside Postgres). */
export async function getAdminData(): Promise<AdminData> {
  const supabase = await createClient();
  const [overview, popular, users] = await Promise.all([
    supabase.rpc("admin_overview"),
    supabase.rpc("admin_popular_categories", { p_limit: 10 }),
    supabase.rpc("admin_list_users"),
  ]);

  const error = overview.error ?? popular.error ?? users.error;
  if (error) {
    console.error("admin data failed", error);
    // PGRST202 = function not found → the migration has not been run.
    const notSetUp = error.code === "PGRST202" || error.code === "42883";
    return {
      ok: false,
      reason: notSetUp ? "not_set_up" : "failed",
      message: notSetUp ? "ยังไม่ได้รัน migration ของระบบแอดมินใน Supabase" : `โหลดข้อมูลไม่สำเร็จ (${error.code ?? error.message})`,
    };
  }

  const o = (overview.data ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => Number(v ?? 0);

  return {
    ok: true,
    overview: {
      totalUsers: num(o.total_users),
      newUsers7d: num(o.new_users_7d),
      active24h: num(o.active_24h),
      active7d: num(o.active_7d),
      totalTasks: num(o.total_tasks),
      doneTasks: num(o.done_tasks),
      totalCategories: num(o.total_categories),
      signups: ((o.signups as { day: string; count: number }[] | undefined) ?? []).map((s) => ({
        day: String(s.day).slice(0, 10),
        count: num(s.count),
      })),
    },
    popular: (popular.data ?? []).map((p) => ({ name: p.name, users: num(p.users), tasks: num(p.tasks) })),
    users: (users.data ?? []).map((u) => ({
      id: u.id,
      nickname: u.nickname,
      email: u.email,
      avatarColor: u.avatar_color,
      avatarUrl: u.avatar_url,
      signedUpAt: u.created_at,
      lastOnlineAt: latest(u.last_seen_at, u.last_sign_in_at),
      lastSignInAt: u.last_sign_in_at,
      taskCount: num(u.task_count),
      doneCount: num(u.done_count),
      categories: ((u.categories as { name: string; color_key: CategoryColorKey }[] | null) ?? []).map((c) => ({
        name: c.name,
        colorKey: c.color_key,
      })),
      isAdmin: u.is_admin,
    })),
  };
}
