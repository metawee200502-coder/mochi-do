-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 001 · Schema: types, tables, indexes
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- Enums ----------------------------------------------------------------------
create type public.task_status as enum ('todo', 'doing', 'done');
create type public.task_priority as enum ('low', 'mid', 'high');
create type public.team_role as enum ('owner', 'member');
create type public.notification_type as enum ('due_soon', 'overdue', 'tagged', 'commented', 'status_changed');
create type public.category_color as enum ('study', 'work', 'personal', 'health', 'sky');

-- Shared trigger: keep updated_at current -----------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Profiles (one row per auth user) ------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  nickname      text not null check (char_length(nickname) between 1 and 40),
  avatar_url    text,
  avatar_color  public.category_color not null default 'work',
  locale        text not null default 'th' check (locale in ('th', 'en')),
  timezone      text not null default 'Asia/Bangkok',
  theme         text not null default 'pink' check (theme in ('pink', 'lavender', 'mint', 'peach')),
  onboarded     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Teams: people in the same team can see each other and tag each other ------
create table public.teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.team_members (
  team_id     uuid not null references public.teams (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        public.team_role not null default 'member',
  created_at  timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table public.team_invitations (
  id           uuid primary key default gen_random_uuid(),
  team_id      uuid not null references public.teams (id) on delete cascade,
  email        text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  token        text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  invited_by   uuid not null references public.profiles (id) on delete cascade,
  expires_at   timestamptz not null default now() + interval '7 days',
  accepted_at  timestamptz,
  created_at   timestamptz not null default now()
);

-- Categories ---------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 30),
  color_key   public.category_color not null default 'work',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Tasks --------------------------------------------------------------------
create table public.tasks (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references public.profiles (id) on delete cascade,
  category_id        uuid references public.categories (id) on delete set null,
  title              text not null check (char_length(title) between 1 and 120),
  note               text check (char_length(note) <= 2000),
  status             public.task_status not null default 'todo',
  priority           public.task_priority not null default 'mid',
  due_at             timestamptz,
  remind_before_min  integer check (remind_before_min in (0, 15, 60, 1440)),
  completed_at       timestamptz,
  deleted_at         timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- People tagged on a task
create table public.task_assignees (
  task_id     uuid not null references public.tasks (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (task_id, user_id)
);

create table public.subtasks (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 120),
  done        boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references public.tasks (id) on delete cascade,
  author_id   uuid not null references public.profiles (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Notifications --------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  type        public.notification_type not null,
  task_id     uuid references public.tasks (id) on delete cascade,
  actor_id    uuid references public.profiles (id) on delete set null,
  payload     jsonb not null default '{}'::jsonb,
  -- Scheduled reminders set this so the same reminder is never sent twice.
  dedupe_key  text unique,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table public.notification_prefs (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  type     public.notification_type not null,
  enabled  boolean not null default true,
  primary key (user_id, type)
);

-- Indexes --------------------------------------------------------------------
create index tasks_owner_status_due_idx on public.tasks (owner_id, status, due_at) where deleted_at is null;
create index tasks_due_open_idx on public.tasks (due_at) where deleted_at is null and status <> 'done';
create index tasks_category_idx on public.tasks (category_id);
create index tasks_title_trgm_idx on public.tasks using gin (title extensions.gin_trgm_ops);
create index tasks_note_trgm_idx on public.tasks using gin (note extensions.gin_trgm_ops);
create index task_assignees_user_idx on public.task_assignees (user_id);
create index subtasks_task_idx on public.subtasks (task_id, sort_order);
create index comments_task_idx on public.comments (task_id, created_at);
create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);
create index categories_owner_idx on public.categories (owner_id, sort_order);
create index team_members_user_idx on public.team_members (user_id);

-- updated_at triggers --------------------------------------------------------
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger teams_touch before update on public.teams for each row execute function public.touch_updated_at();
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
create trigger tasks_touch before update on public.tasks for each row execute function public.touch_updated_at();
create trigger subtasks_touch before update on public.subtasks for each row execute function public.touch_updated_at();
create trigger comments_touch before update on public.comments for each row execute function public.touch_updated_at();
