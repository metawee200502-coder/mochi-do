import { describe, expect, it } from "vitest";
import { calendarDaysBetween, localInputToIso } from "./dates";
import { dueLabel, groupTasks, isOverdue, nextStatus, progressPercent, sortTasks } from "./tasks";
import type { Task } from "./types";

// 8 Dec 2026, 09:00 in Bangkok (UTC+7)
const NOW = new Date("2026-12-08T02:00:00Z");

const task = (over: Partial<Task>): Task => ({
  id: Math.random().toString(36),
  ownerId: "u",
  title: "t",
  note: null,
  status: "todo",
  priority: "mid",
  dueAt: null,
  remindBeforeMin: null,
  completedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  category: null,
  assignees: [],
  subtaskTotal: 0,
  subtaskDone: 0,
  ...over,
});

describe("dates", () => {
  it("counts calendar days in Bangkok, not UTC", () => {
    // 23:30 Bangkok on 8 Dec is still "today" even though it is 16:30 UTC.
    expect(calendarDaysBetween(NOW, new Date("2026-12-08T16:30:00Z"))).toBe(0);
    // 00:30 Bangkok on 9 Dec is tomorrow although it is still 8 Dec in UTC.
    expect(calendarDaysBetween(NOW, new Date("2026-12-08T17:30:00Z"))).toBe(1);
  });

  it("converts a Bangkok form value to an ISO instant", () => {
    expect(localInputToIso("2026-12-09", "10:00")).toBe("2026-12-09T03:00:00.000Z");
    expect(localInputToIso("2026-12-09", undefined)).toBe("2026-12-09T16:59:00.000Z");
  });
});

describe("dueLabel", () => {
  it("labels today, tomorrow, later and overdue", () => {
    expect(dueLabel(task({ dueAt: "2026-12-08T03:00:00Z" }), NOW)).toEqual({ text: "วันนี้ 10:00", tone: "today" });
    expect(dueLabel(task({ dueAt: "2026-12-09T16:59:00Z" }), NOW)).toEqual({ text: "พรุ่งนี้", tone: "soon" });
    expect(dueLabel(task({ dueAt: "2026-12-15T03:00:00Z" }), NOW)).toEqual({ text: "อีก 7 วัน", tone: "later" });
    expect(dueLabel(task({ dueAt: "2026-12-07T10:00:00Z" }), NOW)).toEqual({ text: "เลยมา 1 วัน", tone: "overdue" });
  });

  it("never marks a finished task as overdue", () => {
    const done = task({ status: "done", dueAt: "2026-12-01T03:00:00Z" });
    expect(isOverdue(done, NOW)).toBe(false);
    expect(dueLabel(done, NOW).tone).toBe("done");
  });
});

describe("sortTasks and groupTasks", () => {
  const overdue = task({ title: "overdue", dueAt: "2026-12-06T03:00:00Z" });
  const today = task({ title: "today", dueAt: "2026-12-08T10:00:00Z" });
  const week = task({ title: "week", dueAt: "2026-12-12T03:00:00Z" });
  const none = task({ title: "none" });
  const done = task({ title: "done", status: "done", dueAt: "2026-12-05T03:00:00Z" });

  it("puts unfinished first, nearest due date first, finished last", () => {
    expect(sortTasks([done, none, week, today, overdue]).map((t) => t.title)).toEqual([
      "overdue",
      "today",
      "week",
      "none",
      "done",
    ]);
  });

  it("groups into sections and drops empty ones", () => {
    expect(groupTasks([done, none, week, today, overdue], NOW).map((g) => g.key)).toEqual([
      "overdue",
      "today",
      "week",
      "later",
      "done",
    ]);
    expect(groupTasks([today], NOW).map((g) => g.key)).toEqual(["today"]);
  });
});

describe("small helpers", () => {
  it("cycles status todo → doing → done → todo", () => {
    expect(nextStatus("todo")).toBe("doing");
    expect(nextStatus("doing")).toBe("done");
    expect(nextStatus("done")).toBe("todo");
  });

  it("computes progress", () => {
    expect(progressPercent([])).toBe(0);
    expect(progressPercent([task({ status: "done" }), task({}), task({}), task({ status: "done" })])).toBe(50);
  });
});
