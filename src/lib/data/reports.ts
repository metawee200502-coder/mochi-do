import "server-only";
import type { ReportRange, ReportSummary } from "@/lib/domain/types";
import { createClient } from "@/lib/supabase/server";

interface RawSummary {
  range: ReportRange;
  done: number;
  created: number;
  open: number;
  overdue: number;
  on_time_rate: number | null;
  streak: number;
  series: { start: string; count: number }[] | null;
  by_category: { name: string; color_key: ReportSummary["byCategory"][number]["colorKey"]; count: number }[];
  collaborators: { id: string; nickname: string; avatar_color: ReportSummary["byCategory"][number]["colorKey"]; count: number }[];
}

/** Calls the report_summary() database function (see migration 003). */
export async function getReport(range: ReportRange): Promise<ReportSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_summary", { p_range: range });
  if (error) throw new Error(`โหลดรายงานไม่สำเร็จ: ${error.message}`);

  const r = data as unknown as RawSummary;
  return {
    range: r.range,
    done: r.done,
    created: r.created,
    open: r.open,
    overdue: r.overdue,
    onTimeRate: r.on_time_rate,
    streak: r.streak,
    series: r.series ?? [],
    byCategory: r.by_category.map((c) => ({ name: c.name, colorKey: c.color_key, count: c.count })),
    collaborators: r.collaborators.map((c) => ({
      id: c.id,
      nickname: c.nickname,
      avatarColor: c.avatar_color,
      count: c.count,
    })),
  };
}
