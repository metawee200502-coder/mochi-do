-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 008 · Admin dashboard
--  * app_admins: who may open /admin. RLS on and no policies, so nobody can add
--    themselves from the app; add admins in the SQL Editor (see the end of this file).
--  * profiles.last_seen_at: when the user last opened the app (written at most every 5 min).
--  * admin_* functions return data across all users, but only to admins.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;

alter table public.profiles add column if not exists last_seen_at timestamptz;

-- Is the signed-in user an admin? ---------------------------------------------
create or replace function public.is_app_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.app_admins where user_id = (select auth.uid()));
$$;

-- Called by the app on each page load; only writes when the last mark is 5+ minutes old.
create or replace function public.touch_last_seen()
returns void
language sql security definer set search_path = ''
as $$
  update public.profiles
     set last_seen_at = now()
   where id = (select auth.uid())
     and (last_seen_at is null or last_seen_at < now() - interval '5 minutes');
$$;

-- Headline numbers + sign-ups per day (last 14 days, Bangkok time) --------------
create or replace function public.admin_overview()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total_users',      (select count(*) from auth.users),
    'new_users_7d',     (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'active_24h',       (select count(*) from public.profiles p join auth.users u on u.id = p.id
                          where greatest(p.last_seen_at, u.last_sign_in_at) > now() - interval '24 hours'),
    'active_7d',        (select count(*) from public.profiles p join auth.users u on u.id = p.id
                          where greatest(p.last_seen_at, u.last_sign_in_at) > now() - interval '7 days'),
    'total_tasks',      (select count(*) from public.tasks where deleted_at is null),
    'done_tasks',       (select count(*) from public.tasks where deleted_at is null and status = 'done'),
    'total_categories', (select count(*) from public.categories),
    'signups', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'count', coalesce(s.n, 0)) order by d.day), '[]'::jsonb)
      from generate_series(
             (now() at time zone 'Asia/Bangkok')::date - 13,
             (now() at time zone 'Asia/Bangkok')::date,
             interval '1 day'
           ) as d(day)
      left join (
        select (created_at at time zone 'Asia/Bangkok')::date as day, count(*) as n
        from auth.users
        group by 1
      ) s on s.day = d.day::date
    )
  ) into v_result;

  return v_result;
end;
$$;

-- Most used category names across everyone (same name, any case = one row) ------
create or replace function public.admin_popular_categories(p_limit integer default 10)
returns table (name text, users bigint, tasks bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
    select min(c.name)                    as name,
           count(distinct c.owner_id)     as users,
           count(t.id)                    as tasks
      from public.categories c
      left join public.tasks t on t.category_id = c.id and t.deleted_at is null
     group by lower(btrim(c.name))
     order by count(t.id) desc, count(distinct c.owner_id) desc, min(c.name)
     limit greatest(1, least(p_limit, 50));
end;
$$;

-- Every user, newest first ------------------------------------------------------
create or replace function public.admin_list_users()
returns table (
  id              uuid,
  nickname        text,
  email           text,
  avatar_color    public.category_color,
  avatar_url      text,
  created_at      timestamptz,
  last_seen_at    timestamptz,
  last_sign_in_at timestamptz,
  task_count      bigint,
  done_count      bigint,
  categories      jsonb,
  is_admin        boolean
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_app_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;

  return query
    select p.id,
           p.nickname,
           u.email::text,
           p.avatar_color,
           p.avatar_url,
           u.created_at,
           p.last_seen_at,
           u.last_sign_in_at,
           (select count(*) from public.tasks t where t.owner_id = p.id and t.deleted_at is null),
           (select count(*) from public.tasks t where t.owner_id = p.id and t.deleted_at is null and t.status = 'done'),
           (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'color_key', c.color_key) order by c.sort_order, c.created_at), '[]'::jsonb)
              from public.categories c where c.owner_id = p.id),
           exists (select 1 from public.app_admins a where a.user_id = p.id)
      from public.profiles p
      join auth.users u on u.id = p.id
     order by u.created_at desc;
end;
$$;

revoke all on function public.is_app_admin(), public.touch_last_seen(), public.admin_overview(),
  public.admin_popular_categories(integer), public.admin_list_users() from public, anon;
grant execute on function public.is_app_admin(), public.touch_last_seen(), public.admin_overview(),
  public.admin_popular_categories(integer), public.admin_list_users() to authenticated;

-- Make yourself an admin (run once in the SQL Editor, with your own sign-in email):
--   insert into public.app_admins (user_id)
--   select id from auth.users where email = 'you@example.com'
--   on conflict do nothing;
