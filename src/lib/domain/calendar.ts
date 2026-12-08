/**
 * Month-grid maths for the calendar page. Pure functions: no timezone lookups here —
 * callers pass "YYYY-MM" / "YYYY-MM-DD" keys already resolved in the user's timezone.
 */

export interface MonthKey {
  year: number;
  month: number; // 1–12
}

export function parseMonth(value: string | undefined, fallback: MonthKey): MonthKey {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return fallback;
  const year = Number(m[1]);
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? { year, month } : fallback;
}

export const monthToString = ({ year, month }: MonthKey) => `${year}-${String(month).padStart(2, "0")}`;

export function addMonths({ year, month }: MonthKey, delta: number): MonthKey {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export const dayKey = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/**
 * Six weeks of day keys starting on Sunday, covering the whole month.
 * Days outside the month are included (flagged) so the grid stays rectangular.
 */
export function monthGrid({ year, month }: MonthKey): { key: string; day: number; inMonth: boolean }[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const start = new Date(first);
  start.setUTCDate(1 - first.getUTCDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    return {
      key: dayKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()),
      day: d.getUTCDate(),
      inMonth: d.getUTCMonth() === month - 1,
    };
  });
}
