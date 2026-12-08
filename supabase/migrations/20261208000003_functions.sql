-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 003 · Triggers, notifications and RPC functions
-- ─────────────────────────────────────────────────────────────────────────────

-- New user: profile, personal team, starter categories, notification prefs ---
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_nickname text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );
  v_team_id uuid;
begin
  insert into public.profiles (id, nickname) values (new.id, left(v_nickname, 40));

  insert into public.teams (name, owner_id) values (left('ทีมของ ' || v_nickname, 60), new.id)
  returning id into v_team_id;
  insert into public.team_members (team_id, user_id, role) values (v_team_id, new.id, 'owner');

  insert into public.categories (owner_id, name, color_key, sort_order) values
    (new.id, 'เรียน', 'study', 0),
    (new.id, 'งาน', 'work', 1),
    (new.id, 'ส่วนตัว', 'personal', 2),
    (new.id, 'สุขภาพ', 'health', 3);

  insert into public.notification_prefs (user_id, type)
  select new.id, t from unnest(enum_range(null::public.notification_type)) as t;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Notification helper: respects each user's preferences ---------------------
create or replace function public.notify(
  p_user_id uuid,
  p_type public.notification_type,
  p_task_id uuid,
  p_actor_id uuid,
  p_payload jsonb,
  p_dedupe_key text default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if p_user_id is null or p_user_id = p_actor_id then
    return;
  end if;

  if exists (
    select 1 from public.notification_prefs
    where user_id = p_user_id and type = p_type and not enabled
  ) then
    return;
  end if;

  insert into public.notifications (user_id, type, task_id, actor_id, payload, dedupe_key)
  values (p_user_id, p_type, p_task_id, p_actor_id, coalesce(p_payload, '{}'::jsonb), p_dedupe_key)
  on conflict (dedupe_key) do nothing;
end;
$$;

revoke all on function public.notify(uuid, public.notification_type, uuid, uuid, jsonb, text) from public, anon, authenticated;

-- Tagged on a task → notify the tagged person -------------------------------
create or replace function public.on_assignee_added()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_task public.tasks;
begin
  select * into v_task from public.tasks where id = new.task_id;
  perform public.notify(new.user_id, 'tagged', v_task.id, v_task.owner_id,
    jsonb_build_object('title', v_task.title));
  return new;
end;
$$;

create trigger task_assignees_notify
  after insert on public.task_assignees
  for each row execute function public.on_assignee_added();

-- New comment → notify owner and everyone tagged, except the author ---------
create or replace function public.on_comment_added()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_task public.tasks;
  v_user uuid;
begin
  select * into v_task from public.tasks where id = new.task_id;
  for v_user in
    select v_task.owner_id
    union
    select user_id from public.task_assignees where task_id = new.task_id
  loop
    perform public.notify(v_user, 'commented', v_task.id, new.author_id,
      jsonb_build_object('title', v_task.title, 'excerpt', left(new.body, 80)));
  end loop;
  return new;
end;
$$;

create trigger comments_notify
  after insert on public.comments
  for each row execute function public.on_comment_added();

-- Status change: stamp completed_at, then notify the others on the task -----
create or replace function public.on_task_status_stamp()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    new.completed_at := case when new.status = 'done' then now() else null end;
  end if;
  return new;
end;
$$;

create trigger tasks_status_stamp
  before update of status on public.tasks
  for each row execute function public.on_task_status_stamp();

create or replace function public.on_task_status_changed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid;
  v_actor uuid := coalesce((select auth.uid()), new.owner_id);
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  for v_user in
    select new.owner_id
    union
    select user_id from public.task_assignees where task_id = new.id
  loop
    perform public.notify(v_user, 'status_changed', new.id, v_actor,
      jsonb_build_object('title', new.title, 'status', new.status));
  end loop;
  return new;
end;
$$;

create trigger tasks_status_notify
  after update of status on public.tasks
  for each row execute function public.on_task_status_changed();

-- RPC: change status (owner or tagged person) -------------------------------
create or replace function public.set_task_status(p_task_id uuid, p_status public.task_status)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.can_view_task(p_task_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.tasks set status = p_status where id = p_task_id and deleted_at is null;
end;
$$;

revoke all on function public.set_task_status(uuid, public.task_status) from public, anon;
grant execute on function public.set_task_status(uuid, public.task_status) to authenticated;

-- RPC: accept a team invitation ----------------------------------------------
create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_inv public.team_invitations;
begin
  select * into v_inv from public.team_invitations
  where token = p_token and accepted_at is null and expires_at > now();

  if v_inv.id is null then
    raise exception 'invitation not found or expired' using errcode = 'P0002';
  end if;

  if lower(v_inv.email) <> lower(coalesce((select auth.jwt() ->> 'email'), '')) then
    raise exception 'invitation was sent to a different email' using errcode = '42501';
  end if;

  insert into public.team_members (team_id, user_id, role)
  values (v_inv.team_id, (select auth.uid()), 'member')
  on conflict do nothing;

  update public.team_invitations set accepted_at = now() where id = v_inv.id;
  return v_inv.team_id;
end;
$$;

revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

-- RPC: report summary for week | month | year in the user's timezone ----------
create or replace function public.report_summary(p_range text default 'week')
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_tz text := coalesce((select timezone from public.profiles where id = v_uid), 'Asia/Bangkok');
  v_now_local timestamp := now() at time zone v_tz;
  v_step interval;
  v_buckets int;
  v_from_local timestamp;
  v_from timestamptz;
  v_result jsonb;
begin
  case p_range
    when 'year' then
      v_step := interval '1 month'; v_buckets := 12;
      v_from_local := date_trunc('year', v_now_local);
    when 'month' then
      v_step := interval '1 week'; v_buckets := 5;
      v_from_local := date_trunc('month', v_now_local);
    else
      v_step := interval '1 day'; v_buckets := 7;
      v_from_local := date_trunc('week', v_now_local);
  end case;
  v_from := v_from_local at time zone v_tz;

  with mine as (
    select t.* from public.tasks t
    where t.deleted_at is null
      and (t.owner_id = v_uid or exists (
        select 1 from public.task_assignees a where a.task_id = t.id and a.user_id = v_uid))
  ),
  done_in_range as (
    select * from mine where status = 'done' and completed_at >= v_from
  ),
  buckets as (
    select g as idx, v_from_local + v_step * g as start_local
    from generate_series(0, v_buckets - 1) g
  ),
  done_days as (
    select distinct (completed_at at time zone v_tz)::date as d from mine where status = 'done'
  ),
  streak as (
    -- Consecutive days, ending today or yesterday, with at least one finished task.
    -- Gaps-and-islands: in a run of consecutive days, d + row_number() stays constant.
    select count(*)::int as days from (
      select d, d + (row_number() over (order by d desc))::int as grp
      from done_days where d <= v_now_local::date
    ) s
    where grp = (select max(d) + 1 from done_days where d <= v_now_local::date)
      and (select max(d) from done_days where d <= v_now_local::date) >= v_now_local::date - 1
  )
  select jsonb_build_object(
    'range', p_range,
    'done', (select count(*) from done_in_range),
    'created', (select count(*) from mine where created_at >= v_from),
    'open', (select count(*) from mine where status <> 'done'),
    'overdue', (select count(*) from mine where status <> 'done' and due_at < (date_trunc('day', v_now_local) at time zone v_tz)),
    'on_time_rate', (
      select case when count(*) filter (where due_at is not null) = 0 then null
        else round(100.0 * count(*) filter (where due_at is not null and completed_at <= due_at)
          / count(*) filter (where due_at is not null)) end
      from done_in_range
    ),
    'streak', coalesce((select days from streak), 0),
    'series', (
      select jsonb_agg(jsonb_build_object(
        'start', b.start_local,
        'count', (select count(*) from done_in_range d
                  where d.completed_at at time zone v_tz >= b.start_local
                    and d.completed_at at time zone v_tz < b.start_local + v_step)
      ) order by b.idx)
      from buckets b
    ),
    'by_category', coalesce((
      select jsonb_agg(row_to_json(c) order by c.count desc)
      from (
        select coalesce(cat.name, 'ไม่มีหมวด') as name,
               coalesce(cat.color_key::text, 'sky') as color_key,
               count(*)::int as count
        from done_in_range d left join public.categories cat on cat.id = d.category_id
        group by 1, 2
      ) c
    ), '[]'::jsonb),
    'collaborators', coalesce((
      select jsonb_agg(row_to_json(p) order by p.count desc)
      from (
        select pr.id, pr.nickname, pr.avatar_color, count(*)::int as count
        from mine m
        join public.task_assignees a on a.task_id = m.id
        join public.profiles pr on pr.id = case when m.owner_id = v_uid then a.user_id else m.owner_id end
        where pr.id <> v_uid and m.created_at >= v_from
        group by pr.id, pr.nickname, pr.avatar_color
        limit 5
      ) p
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.report_summary(text) from public, anon;
grant execute on function public.report_summary(text) to authenticated;

-- Scheduled jobs (called by pg_cron, see migration 004) ----------------------
create or replace function public.enqueue_due_soon_reminders()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int := 0;
  r record;
begin
  for r in
    select t.id, t.title, t.due_at, u.user_id
    from public.tasks t
    cross join lateral (
      select t.owner_id as user_id
      union
      select a.user_id from public.task_assignees a where a.task_id = t.id
    ) u
    where t.deleted_at is null
      and t.status <> 'done'
      and t.remind_before_min is not null
      and t.due_at > now()
      and t.due_at - make_interval(mins => t.remind_before_min) <= now()
  loop
    perform public.notify(r.user_id, 'due_soon', r.id, null,
      jsonb_build_object('title', r.title, 'due_at', r.due_at),
      'due_soon:' || r.id || ':' || r.user_id || ':' || extract(epoch from r.due_at)::bigint);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function public.enqueue_overdue_reminders()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_count int := 0;
  r record;
begin
  -- Runs hourly; each user is reminded once a day at 09:00 in their own timezone.
  for r in
    select t.id, t.title, u.user_id, (now() at time zone p.timezone)::date as local_day
    from public.tasks t
    cross join lateral (
      select t.owner_id as user_id
      union
      select a.user_id from public.task_assignees a where a.task_id = t.id
    ) u
    join public.profiles p on p.id = u.user_id
    where t.deleted_at is null
      and t.status <> 'done'
      and extract(hour from now() at time zone p.timezone) = 9
      and t.due_at < (date_trunc('day', now() at time zone p.timezone) at time zone p.timezone)
  loop
    perform public.notify(r.user_id, 'overdue', r.id, null,
      jsonb_build_object('title', r.title),
      'overdue:' || r.id || ':' || r.user_id || ':' || r.local_day);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function public.purge_deleted_tasks()
returns integer
language sql security definer set search_path = ''
as $$
  with gone as (
    delete from public.tasks where deleted_at < now() - interval '30 days' returning 1
  )
  select count(*)::int from gone;
$$;

revoke all on function public.enqueue_due_soon_reminders(), public.enqueue_overdue_reminders(),
  public.purge_deleted_tasks() from public, anon, authenticated;
