import type { CategoryColorKey, ThemeKey } from "@/styles/tokens";

export type TaskStatus = "todo" | "doing" | "done";
export type TaskPriority = "low" | "mid" | "high";
export type NotificationType =
  | "due_soon" | "overdue" | "tagged" | "commented" | "status_changed"
  | "subtask_added" | "subtask_assigned" | "subtask_done";
export type ReportRange = "week" | "month" | "year";

export const TASK_STATUSES: readonly TaskStatus[] = ["todo", "doing", "done"];
export const TASK_PRIORITIES: readonly TaskPriority[] = ["low", "mid", "high"];
export const CATEGORY_COLORS: readonly CategoryColorKey[] = ["study", "work", "personal", "health", "sky"];

export interface Person {
  id: string;
  nickname: string;
  avatarColor: CategoryColorKey;
  avatarUrl: string | null;
}

export interface Category {
  id: string;
  name: string;
  colorKey: CategoryColorKey;
  sortOrder: number;
  taskCount?: number;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
  /** Person on the task who should do it (null = anyone). */
  assigneeId: string | null;
  /** Who ticked it, when done. */
  doneById: string | null;
  createdById: string | null;
}

export interface Comment {
  id: string;
  body: string;
  createdAt: string;
  author: Person;
}

export interface Task {
  id: string;
  ownerId: string;
  title: string;
  note: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt: string | null;
  remindBeforeMin: number | null;
  completedAt: string | null;
  createdAt: string;
  category: Category | null;
  assignees: Person[];
  subtaskTotal: number;
  subtaskDone: number;
}

export interface TaskDetail extends Task {
  owner: Person;
  subtasks: Subtask[];
  comments: Comment[];
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  taskId: string | null;
  actor: Person | null;
  payload: { title?: string; excerpt?: string; status?: TaskStatus; due_at?: string; subtask?: string };
  readAt: string | null;
  createdAt: string;
}

export interface Profile extends Person {
  email: string;
  timezone: string;
  locale: "th" | "en";
  theme: ThemeKey;
  onboarded: boolean;
}

export interface ReportSummary {
  range: ReportRange;
  done: number;
  created: number;
  open: number;
  overdue: number;
  onTimeRate: number | null;
  streak: number;
  series: { start: string; count: number }[];
  byCategory: { name: string; colorKey: CategoryColorKey; count: number }[];
  collaborators: { id: string; nickname: string; avatarColor: CategoryColorKey; count: number }[];
}

/** Filters shared by the task list, its URL query string and the data layer. */
export interface TaskFilters {
  q?: string;
  status?: TaskStatus[];
  category?: string[];
  due?: "today" | "week" | "overdue" | "none";
  people?: "mine" | "tagged";
}
