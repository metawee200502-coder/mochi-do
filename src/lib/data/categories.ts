import "server-only";
import { cache } from "react";
import type { Category } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_COLUMNS, toCategory, type CategoryRow } from "./mappers";

/** The user's own categories, in their chosen order, with the number of unfinished tasks in each. Cached per request. */
export const listCategories = cache(async (userId: string): Promise<Category[]> => {
  const supabase = await createClient();
  const [{ data: cats, error }, { data: tasks }] = await Promise.all([
    supabase.from("categories").select(CATEGORY_COLUMNS).eq("owner_id", userId).order("sort_order").order("created_at"),
    supabase.from("tasks").select("category_id").eq("owner_id", userId).is("deleted_at", null).neq("status", "done"),
  ]);
  if (error) throw new Error(`โหลดหมวดหมู่ไม่สำเร็จ: ${error.message}`);

  const counts = new Map<string, number>();
  for (const t of tasks ?? []) {
    if (t.category_id) counts.set(t.category_id, (counts.get(t.category_id) ?? 0) + 1);
  }
  return (cats as CategoryRow[]).map((c) => ({ ...toCategory(c), taskCount: counts.get(c.id) ?? 0 }));
});
