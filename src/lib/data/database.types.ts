/**
 * Database types in the shape `supabase gen types typescript` produces.
 * Regenerate after changing a migration:  npm run db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type CategoryColor = "study" | "work" | "personal" | "health" | "sky";
type TaskStatus = "todo" | "doing" | "done";
type TaskPriority = "low" | "mid" | "high";
type NotificationType =
  | "due_soon" | "overdue" | "tagged" | "commented" | "status_changed"
  | "subtask_added" | "subtask_assigned" | "subtask_done";

type FK<Name extends string, Column extends string, Ref extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: ["id"];
};

type Table<Row, Required extends keyof Row, Rel extends unknown[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Rel;
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          nickname: string;
          avatar_url: string | null;
          avatar_color: CategoryColor;
          locale: string;
          timezone: string;
          theme: string;
          onboarded: boolean;
          created_at: string;
          updated_at: string;
        },
        "id" | "nickname"
      >;
      teams: Table<
        { id: string; name: string; owner_id: string; created_at: string; updated_at: string },
        "name" | "owner_id",
        [FK<"teams_owner_id_fkey", "owner_id", "profiles">]
      >;
      team_members: Table<
        { team_id: string; user_id: string; role: "owner" | "member"; created_at: string },
        "team_id" | "user_id",
        [FK<"team_members_team_id_fkey", "team_id", "teams">, FK<"team_members_user_id_fkey", "user_id", "profiles">]
      >;
      team_invitations: Table<
        {
          id: string;
          team_id: string;
          email: string;
          token: string;
          invited_by: string;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        },
        "team_id" | "email" | "invited_by",
        [FK<"team_invitations_team_id_fkey", "team_id", "teams">]
      >;
      team_join_links: Table<
        { team_id: string; code: string; requires_approval: boolean; created_by: string; created_at: string },
        "team_id" | "code" | "created_by",
        [FK<"team_join_links_team_id_fkey", "team_id", "teams">]
      >;
      team_join_requests: Table<
        { team_id: string; user_id: string; created_at: string },
        "team_id" | "user_id",
        [FK<"team_join_requests_team_id_fkey", "team_id", "teams">, FK<"team_join_requests_user_id_fkey", "user_id", "profiles">]
      >;
      categories: Table<
        {
          id: string;
          owner_id: string;
          name: string;
          color_key: CategoryColor;
          sort_order: number;
          created_at: string;
          updated_at: string;
        },
        "owner_id" | "name",
        [FK<"categories_owner_id_fkey", "owner_id", "profiles">]
      >;
      tasks: Table<
        {
          id: string;
          owner_id: string;
          category_id: string | null;
          title: string;
          note: string | null;
          status: TaskStatus;
          priority: TaskPriority;
          due_at: string | null;
          remind_before_min: number | null;
          completed_at: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        },
        "owner_id" | "title",
        [FK<"tasks_owner_id_fkey", "owner_id", "profiles">, FK<"tasks_category_id_fkey", "category_id", "categories">]
      >;
      task_assignees: Table<{ task_id: string; user_id: string; created_at: string }, "task_id" | "user_id", [FK<"task_assignees_task_id_fkey", "task_id", "tasks">, FK<"task_assignees_user_id_fkey", "user_id", "profiles">]>;
      subtasks: Table<
        {
          id: string;
          task_id: string;
          title: string;
          done: boolean;
          sort_order: number;
          created_by: string | null;
          assignee_id: string | null;
          done_by: string | null;
          done_at: string | null;
          created_at: string;
          updated_at: string;
        },
        "task_id" | "title",
        [FK<"subtasks_task_id_fkey", "task_id", "tasks">]
      >;
      comments: Table<
        { id: string; task_id: string; author_id: string; body: string; created_at: string; updated_at: string },
        "task_id" | "author_id" | "body",
        [FK<"comments_task_id_fkey", "task_id", "tasks">, FK<"comments_author_id_fkey", "author_id", "profiles">]
      >;
      notifications: Table<
        {
          id: string;
          user_id: string;
          type: NotificationType;
          task_id: string | null;
          actor_id: string | null;
          payload: Json;
          dedupe_key: string | null;
          read_at: string | null;
          created_at: string;
        },
        "user_id" | "type",
        [FK<"notifications_task_id_fkey", "task_id", "tasks">, FK<"notifications_actor_id_fkey", "actor_id", "profiles">, FK<"notifications_user_id_fkey", "user_id", "profiles">]
      >;
      notification_prefs: Table<{ user_id: string; type: NotificationType; enabled: boolean }, "user_id" | "type">;
    };
    Views: Record<never, never>;
    Functions: {
      set_task_status: { Args: { p_task_id: string; p_status: TaskStatus }; Returns: undefined };
      accept_invitation: { Args: { p_token: string }; Returns: string };
      report_summary: { Args: { p_range?: string }; Returns: Json };
      rotate_team_join_code: { Args: { p_team_id: string }; Returns: string };
      disable_team_join_code: { Args: { p_team_id: string }; Returns: undefined };
      team_by_join_code: {
        Args: { p_code: string };
        Returns: {
          team_id: string;
          team_name: string;
          owner_nickname: string;
          member_count: number;
          requires_approval: boolean;
          already_member: boolean;
          already_requested: boolean;
        }[];
      };
      join_team_by_code: { Args: { p_code: string }; Returns: "joined" | "requested" };
      set_team_join_approval: { Args: { p_team_id: string; p_requires_approval: boolean }; Returns: undefined };
      respond_join_request: { Args: { p_team_id: string; p_user_id: string; p_approve: boolean }; Returns: undefined };
      is_app_admin: { Args: Record<never, never>; Returns: boolean };
      touch_last_seen: { Args: Record<never, never>; Returns: undefined };
      admin_overview: { Args: Record<never, never>; Returns: Json };
      admin_popular_categories: { Args: { p_limit?: number }; Returns: { name: string; users: number; tasks: number }[] };
      admin_list_users: {
        Args: Record<never, never>;
        Returns: {
          id: string;
          nickname: string;
          email: string;
          avatar_color: CategoryColor;
          avatar_url: string | null;
          created_at: string;
          last_seen_at: string | null;
          last_sign_in_at: string | null;
          task_count: number;
          done_count: number;
          categories: Json;
          is_admin: boolean;
        }[];
      };
    };
    Enums: {
      task_status: TaskStatus;
      task_priority: TaskPriority;
      team_role: "owner" | "member";
      notification_type: NotificationType;
      category_color: CategoryColor;
    };
    CompositeTypes: Record<never, never>;
  };
}
