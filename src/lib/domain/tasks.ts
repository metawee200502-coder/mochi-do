import { calendarDaysBetween, DEFAULT_TZ, formatTime } from "./dates";
import type { Task, TaskPriority, TaskStatus } from "./types";

export const statusLabel: Record<TaskStatus, string> = {
  todo: "ยังไม่เริ่ม",
  doing: "กำลังทำ",
  done: "เสร็จแล้ว",
};

export const priorityLabel: Record<TaskPriority, string> = {
  low: "ไม่รีบ",
  mid: "ปกติ",
  high: "ด่วน",
};

/** The status a tap on the status pill moves to. */
export function nextStatus(status: TaskStatus): TaskStatus {
  return status === "todo" ? "doing" : status === "doing" ? "done" : "todo";
}

/** Not finished and its due date is before today (in the user's timezone). */
export function isOverdue(task: Pick<Task, "status" | "dueAt">, now: Date = new Date(), tz: string = DEFAULT_TZ): boolean {
  if (task.status === "done" || !task.dueAt) return false;
  return calendarDaysBetween(now, new Date(task.dueAt), tz) < 0;
}

export type DueTone = "overdue" | "today" | "soon" | "later" | "none" | "done";

/** Human label for a due date: "วันนี้ 10:00", "พรุ่งนี้", "อีก 3 วัน", "เลยมา 1 วัน". */
export function dueLabel(
  task: Pick<Task, "status" | "dueAt">,
  now: Date = new Date(),
  tz: string = DEFAULT_TZ,
): { text: string; tone: DueTone } {
  if (!task.dueAt) return { text: "ไม่มีกำหนด", tone: "none" };
  const days = calendarDaysBetween(now, new Date(task.dueAt), tz);
  const time = formatTime(task.dueAt, tz);
  const timePart = time === "23:59" ? "" : ` ${time}`;

  if (task.status === "done") {
    return { text: days === 0 ? `วันนี้${timePart}` : days < 0 ? `${-days} วันก่อน` : `อีก ${days} วัน`, tone: "done" };
  }
  if (days < 0) return { text: `เลยมา ${-days} วัน`, tone: "overdue" };
  if (days === 0) return { text: `วันนี้${timePart}`, tone: "today" };
  if (days === 1) return { text: `พรุ่งนี้${timePart}`, tone: "soon" };
  if (days <= 3) return { text: `อีก ${days} วัน`, tone: "soon" };
  return { text: `อีก ${days} วัน`, tone: "later" };
}

const statusRank: Record<TaskStatus, number> = { doing: 0, todo: 1, done: 2 };
const priorityRank: Record<TaskPriority, number> = { high: 0, mid: 1, low: 2 };

/** Unfinished first → nearest due date → higher priority → newest. Finished tasks last. */
export function sortTasks<T extends Pick<Task, "status" | "dueAt" | "priority" | "createdAt">>(tasks: readonly T[]): T[] {
  return [...tasks].sort((a, b) => {
    const doneA = a.status === "done" ? 1 : 0;
    const doneB = b.status === "done" ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;

    const dueA = a.dueAt ? Date.parse(a.dueAt) : Number.POSITIVE_INFINITY;
    const dueB = b.dueAt ? Date.parse(b.dueAt) : Number.POSITIVE_INFINITY;
    if (dueA !== dueB) return dueA - dueB;

    if (a.priority !== b.priority) return priorityRank[a.priority] - priorityRank[b.priority];
    if (a.status !== b.status) return statusRank[a.status] - statusRank[b.status];
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

export type TaskGroupKey = "overdue" | "today" | "week" | "later" | "done";

export const taskGroupLabel: Record<TaskGroupKey, string> = {
  overdue: "เลยกำหนด",
  today: "วันนี้",
  week: "7 วันข้างหน้า",
  later: "หลังจากนั้น / ไม่มีกำหนด",
  done: "เสร็จแล้ว",
};

/** Groups sorted tasks into the sections the task list shows. Empty groups are dropped. */
export function groupTasks<T extends Pick<Task, "status" | "dueAt" | "priority" | "createdAt">>(
  tasks: readonly T[],
  now: Date = new Date(),
  tz: string = DEFAULT_TZ,
): { key: TaskGroupKey; label: string; tasks: T[] }[] {
  const groups: Record<TaskGroupKey, T[]> = { overdue: [], today: [], week: [], later: [], done: [] };
  for (const task of sortTasks(tasks)) {
    if (task.status === "done") groups.done.push(task);
    else if (!task.dueAt) groups.later.push(task);
    else {
      const days = calendarDaysBetween(now, new Date(task.dueAt), tz);
      if (days < 0) groups.overdue.push(task);
      else if (days === 0) groups.today.push(task);
      else if (days <= 7) groups.week.push(task);
      else groups.later.push(task);
    }
  }
  return (Object.keys(groups) as TaskGroupKey[])
    .filter((key) => groups[key].length > 0)
    .map((key) => ({ key, label: taskGroupLabel[key], tasks: groups[key] }));
}

/** Share of tasks finished, 0–100. */
export function progressPercent(tasks: readonly Pick<Task, "status">[]): number {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100);
}
