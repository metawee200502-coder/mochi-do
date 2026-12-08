import type { CategoryColorKey } from "@/styles/tokens";
import type {
  AppNotification,
  Category,
  Comment,
  NotificationType,
  Person,
  Subtask,
  Task,
  TaskPriority,
  TaskStatus,
} from "@/lib/domain/types";

/** Row shapes returned by the select strings in this folder, and their mapping to domain types. */

export const PERSON_COLUMNS = "id, nickname, avatar_color, avatar_url";
export const CATEGORY_COLUMNS = "id, name, color_key, sort_order";

export const TASK_SELECT = `
  id, owner_id, title, note, status, priority, due_at, remind_before_min, completed_at, created_at,
  category:categories(${CATEGORY_COLUMNS}),
  task_assignees(profile:profiles(${PERSON_COLUMNS})),
  subtasks(done)
`;

export const TASK_DETAIL_SELECT = `
  ${TASK_SELECT},
  owner:profiles!tasks_owner_id_fkey(${PERSON_COLUMNS}),
  subtask_list:subtasks(id, title, done, sort_order, assignee_id, done_by, created_by),
  comments(id, body, created_at, author:profiles!comments_author_id_fkey(${PERSON_COLUMNS}))
`;

export interface PersonRow {
  id: string;
  nickname: string;
  avatar_color: CategoryColorKey;
  avatar_url: string | null;
}

export interface CategoryRow {
  id: string;
  name: string;
  color_key: CategoryColorKey;
  sort_order: number;
}

export interface TaskRow {
  id: string;
  owner_id: string;
  title: string;
  note: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
  remind_before_min: number | null;
  completed_at: string | null;
  created_at: string;
  category: CategoryRow | null;
  task_assignees: { profile: PersonRow | null }[];
  subtasks: { done: boolean }[];
}

export interface TaskDetailRow extends TaskRow {
  owner: PersonRow;
  subtask_list: {
    id: string;
    title: string;
    done: boolean;
    sort_order: number;
    assignee_id: string | null;
    done_by: string | null;
    created_by: string | null;
  }[];
  comments: { id: string; body: string; created_at: string; author: PersonRow }[];
}

export interface NotificationRow {
  id: string;
  type: NotificationType;
  task_id: string | null;
  payload: AppNotification["payload"];
  read_at: string | null;
  created_at: string;
  actor: PersonRow | null;
}

export const toPerson = (r: PersonRow): Person => ({
  id: r.id,
  nickname: r.nickname,
  avatarColor: r.avatar_color,
  avatarUrl: r.avatar_url,
});

export const toCategory = (r: CategoryRow): Category => ({
  id: r.id,
  name: r.name,
  colorKey: r.color_key,
  sortOrder: r.sort_order,
});

export function toTask(r: TaskRow): Task {
  return {
    id: r.id,
    ownerId: r.owner_id,
    title: r.title,
    note: r.note,
    status: r.status,
    priority: r.priority,
    dueAt: r.due_at,
    remindBeforeMin: r.remind_before_min,
    completedAt: r.completed_at,
    createdAt: r.created_at,
    category: r.category ? toCategory(r.category) : null,
    assignees: r.task_assignees.flatMap((a) => (a.profile ? [toPerson(a.profile)] : [])),
    subtaskTotal: r.subtasks.length,
    subtaskDone: r.subtasks.filter((s) => s.done).length,
  };
}

export const toSubtask = (r: TaskDetailRow["subtask_list"][number]): Subtask => ({
  id: r.id,
  title: r.title,
  done: r.done,
  assigneeId: r.assignee_id,
  doneById: r.done_by,
  createdById: r.created_by,
});

export const toComment = (r: TaskDetailRow["comments"][number]): Comment => ({
  id: r.id,
  body: r.body,
  createdAt: r.created_at,
  author: toPerson(r.author),
});

export const toNotification = (r: NotificationRow): AppNotification => ({
  id: r.id,
  type: r.type,
  taskId: r.task_id,
  actor: r.actor ? toPerson(r.actor) : null,
  payload: r.payload ?? {},
  readAt: r.read_at,
  createdAt: r.created_at,
});
