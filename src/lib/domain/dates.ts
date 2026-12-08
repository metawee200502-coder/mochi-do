/**
 * Date helpers that work in the user's timezone (default Asia/Bangkok).
 * Every function takes `now` so it can be tested without mocking the clock.
 */
export const DEFAULT_TZ = "Asia/Bangkok";

const MS_PER_DAY = 86_400_000;

/** The calendar date (YYYY-MM-DD) of an instant in a timezone. */
export function localDateKey(date: Date, tz: string = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    date,
  );
}

/** Whole calendar days from `now` to `target` in the timezone (negative = in the past). */
export function calendarDaysBetween(now: Date, target: Date, tz: string = DEFAULT_TZ): number {
  const a = Date.parse(localDateKey(now, tz));
  const b = Date.parse(localDateKey(target, tz));
  return Math.round((b - a) / MS_PER_DAY);
}

/** Converts a local date and time typed into a form (in `tz`) to an ISO instant. */
export function localInputToIso(date: string, time: string | undefined, tz: string = DEFAULT_TZ): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [hh, mm] = (time || "23:59").split(":").map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Find the timezone's offset at that moment and correct for it.
  const asLocal = new Date(guess).toLocaleString("en-US", { timeZone: tz, hour12: false });
  const offset = Date.parse(asLocal + " UTC") - guess;
  return new Date(guess - offset).toISOString();
}

/** Splits an ISO instant into the date and time strings an <input> expects, in `tz`. */
export function isoToLocalInput(iso: string, tz: string = DEFAULT_TZ): { date: string; time: string } {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(
    date,
  );
  return { date: localDateKey(date, tz), time };
}

const thaiShortMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
export const thaiMonths = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];
export const thaiWeekdaysShort = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

/** "8 ธ.ค." */
export function formatShortDate(iso: string, tz: string = DEFAULT_TZ): string {
  const [, m, d] = localDateKey(new Date(iso), tz).split("-").map(Number) as [number, number, number];
  return `${d} ${thaiShortMonths[m - 1]}`;
}

/** "14:30" */
export function formatTime(iso: string, tz: string = DEFAULT_TZ): string {
  return isoToLocalInput(iso, tz).time;
}

/** "เมื่อกี้", "5 นาทีที่แล้ว", "เมื่อวาน 14:30", "3 ธ.ค." */
export function formatRelative(iso: string, now: Date = new Date(), tz: string = DEFAULT_TZ): string {
  const then = new Date(iso);
  const minutes = Math.round((now.getTime() - then.getTime()) / 60_000);
  if (minutes < 1) return "เมื่อกี้";
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  const days = calendarDaysBetween(then, now, tz);
  if (days === 0) return `วันนี้ ${formatTime(iso, tz)}`;
  if (days === 1) return `เมื่อวาน ${formatTime(iso, tz)}`;
  return formatShortDate(iso, tz);
}
