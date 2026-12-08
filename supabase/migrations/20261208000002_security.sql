-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 002 · Row Level Security
--
-- Rules
--   • Everyone sees and edits only their own tasks, categories and settings.
--   • A task is also visible to the people tagged on it.
--   • Tagged people may change the task's status (via set_task_status) and comment.
--   • You can only tag people you share a team with.
--
-- Policies call SECURITY DEFINER helpers so that tasks ↔ task_assignees checks
-- don't recurse into each other's policies.
-- ─────────────────────────────────────────────────────────────────────────────

-- Helpers --------------------------------------------------------------------
create or replace function public.is_task_owner(p_task_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tasks t where t.id = p_task_id and t.owner_id = (select auth.uid())
  );
$$;

create or replace function public.can_view_task(p_task_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tasks t
    where t.id = p_task_id
      and (
        t.owner_id = (select auth.uid())
        or exists (
          select 1 from public.task_assignees a
          where a.task_id = t.id and a.user_id = (select auth.uid())
        )
      )
  );
$$;

create or replace function public.shares_team_with(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_user_id = (select auth.uid())
    or exists (
      select 1
      from public.team_members mine
      join public.team_members theirs on theirs.team_id = mine.team_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
    );
$$;

create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.team_members m
    where m.team_id = p_team_id and m.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_task_owner(uuid), public.can_view_task(uuid),
  public.shares_team_with(uuid), public.is_team_member(uuid) from public, anon;
grant execute on function public.is_task_owner(uuid), public.can_view_task(uuid),
  public.shares_team_with(uuid), public.is_team_member(uuid) to authenticated;

-- Enable RLS on every table --------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.teams               enable row level security;
alter table public.team_members        enable row level security;
alter table public.team_invitations    enable row level security;
alter table public.categories          enable row level security;
alter table public.tasks               enable row level security;
alter table public.task_assignees      enable row level security;
alter table public.subtasks            enable row level security;
alter table public.comments            enable row level security;
alter table public.notifications       enable row level security;
alter table public.notification_prefs  enable row level security;

-- Profiles: read yourself and teammates; edit only yourself ----------------
create policy "profiles: read self and teammates" on public.profiles
  for select to authenticated using (public.shares_team_with(id));
create policy "profiles: update self" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Teams ----------------------------------------------------------------------
create policy "teams: members read" on public.teams
  for select to authenticated using (public.is_team_member(id));
create policy "teams: owner updates" on public.teams
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "team_members: members read" on public.team_members
  for select to authenticated using (public.is_team_member(team_id));
create policy "team_members: owner removes, members leave" on public.team_members
  for delete to authenticated using (
    user_id = (select auth.uid())
    or exists (select 1 from public.teams t where t.id = team_id and t.owner_id = (select auth.uid()))
  );

create policy "invitations: members read" on public.team_invitations
  for select to authenticated using (public.is_team_member(team_id));
create policy "invitations: members create" on public.team_invitations
  for insert to authenticated with check (public.is_team_member(team_id) and invited_by = (select auth.uid()));
create policy "invitations: inviter deletes" on public.team_invitations
  for delete to authenticated using (invited_by = (select auth.uid()));

-- Categories: owner only -------------------------------------------------------
create policy "categories: owner all" on public.categories
  for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- Tagged people need to see the category of a task they can see.
create policy "categories: read via visible task" on public.categories
  for select to authenticated using (
    exists (select 1 from public.tasks t where t.category_id = categories.id and public.can_view_task(t.id))
  );

-- Tasks ----------------------------------------------------------------------
create policy "tasks: read own or tagged" on public.tasks
  for select to authenticated using (public.can_view_task(id));
create policy "tasks: owner inserts" on public.tasks
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "tasks: owner updates" on public.tasks
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "tasks: owner deletes" on public.tasks
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Task assignees: visible with the task; owner tags teammates only -----------
create policy "assignees: read with task" on public.task_assignees
  for select to authenticated using (public.can_view_task(task_id));
create policy "assignees: owner tags teammates" on public.task_assignees
  for insert to authenticated with check (public.is_task_owner(task_id) and public.shares_team_with(user_id));
create policy "assignees: owner untags" on public.task_assignees
  for delete to authenticated using (public.is_task_owner(task_id));

-- Subtasks: read with the task; owner edits -------------------------------------
create policy "subtasks: read with task" on public.subtasks
  for select to authenticated using (public.can_view_task(task_id));
create policy "subtasks: owner writes" on public.subtasks
  for all to authenticated using (public.is_task_owner(task_id)) with check (public.is_task_owner(task_id));

-- Comments: anyone who sees the task can comment; authors edit their own ----
create policy "comments: read with task" on public.comments
  for select to authenticated using (public.can_view_task(task_id));
create policy "comments: write when visible" on public.comments
  for insert to authenticated with check (author_id = (select auth.uid()) and public.can_view_task(task_id));
create policy "comments: author edits" on public.comments
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "comments: author deletes" on public.comments
  for delete to authenticated using (author_id = (select auth.uid()));

-- Notifications: inserted only by triggers/jobs; owner reads and marks read ---
create policy "notifications: owner reads" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: owner marks read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: owner deletes" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "prefs: owner all" on public.notification_prefs
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Table privileges for signed-in users, stated explicitly (newer Supabase projects may not
-- grant them automatically). RLS above still decides which rows each user can touch.
-- The anon role gets nothing: every screen with data requires sign-in.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Only read_at may change on a notification.
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Realtime: stream new notifications and task changes to the browser.
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.tasks;
