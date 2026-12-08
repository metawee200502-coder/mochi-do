import { TASK_STATUSES, type TaskFilters, type TaskStatus } from "@/lib/domain/types";

type SearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = (v: string | string[] | undefined) => (v ? (Array.isArray(v) ? v : v.split(",")).filter(Boolean) : []);

/** URL query → filters. The URL is the source of truth so filtered lists can be shared and go "back". */
export function parseTaskFilters(sp: SearchParams): TaskFilters {
  const due = first(sp.due);
  const people = first(sp.people);
  return {
    q: first(sp.q)?.slice(0, 100) || undefined,
    status: list(sp.status).filter((s): s is TaskStatus => (TASK_STATUSES as string[]).includes(s)),
    category: list(sp.category).filter((c) => /^[0-9a-f-]{36}$/i.test(c)),
    due: due === "today" || due === "week" || due === "overdue" || due === "none" ? due : undefined,
    people: people === "mine" || people === "tagged" ? people : undefined,
  };
}

/** Filters → URL query string (without "?"). */
export function serializeTaskFilters(f: TaskFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.status?.length) p.set("status", f.status.join(","));
  if (f.category?.length) p.set("category", f.category.join(","));
  if (f.due) p.set("due", f.due);
  if (f.people) p.set("people", f.people);
  return p.toString();
}

export function activeFilterCount(f: TaskFilters): number {
  return (f.status?.length ? 1 : 0) + (f.category?.length ? 1 : 0) + (f.due ? 1 : 0) + (f.people ? 1 : 0);
}
