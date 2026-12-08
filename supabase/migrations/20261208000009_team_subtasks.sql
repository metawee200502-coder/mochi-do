-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 009 · Team subtasks
--  * Everyone on a task (owner + tagged people) can add subtasks and tick them.
--    Deleting stays with the task owner or whoever added the subtask.
--  * A subtask can be given to one person on the task (assignee_id).
--  * New notifications: subtask_added, subtask_assigned, subtask_done.
-- ─────────────────────────────────────────────────────────────────────────────

alter type public.notification_type add value if not exists 'subtask_added';
alter type public.notification_type add value if not exists 'subtask_assigned';
alter type public.notification_type add value if not exists 'subtask_done';

alter table public.subtasks
  add column if not exists created_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  add column if not exists assignee_id uuid references public.profiles (id) on delete set null,
  add column if not exists done_by     uuid references public.profiles (id) on delete set null,
  add column if not exists done_at     timestamptz;

create index if not exists subtasks_assignee_idx on public.subtasks (assignee_id) where assignee_id is not null;

-- Is this user on the task (owner or tagged)? -----------------------------------
create or replace function public.is_task_member(p_task_id uuid, p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.tasks t where t.id = p_task_id and t.owner_id = p_user_id)
      or exists (select 1 from public.task_assignees a where a.task_id = p_task_id and a.user_id = p_user_id);
$$;
revoke all on function public.is_task_member(uuid, uuid) from public, anon;
grant execute on function public.is_task_member(uuid, uuid) to authenticated;

-- Who may write subtasks ----------------------------------------------------------
drop policy if exists "subtasks: owner writes" on public.subtasks;
drop policy if exists "subtasks: members add" on public.subtasks;
drop policy if exists "subtasks: members update" on public.subtasks;
drop policy if exists "subtasks: owner or author deletes" on public.subtasks;

create policy "subtasks: members add" on public.subtasks
  for insert to authenticated with check (public.can_view_task(task_id));
create policy "subtasks: members update" on public.subtasks
  for update to authenticated using (public.can_view_task(task_id)) with check (public.can_view_task(task_id));
create policy "subtasks: owner or author deletes" on public.subtasks
  for delete to authenticated using (public.is_task_owner(task_id) or created_by = (select auth.uid()));

-- Keep the bookkeeping columns honest -------------------------------------------
create or replace function public.on_subtask_write()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce((select auth.uid()), new.created_by);
  else
    new.created_by := old.created_by;
    new.task_id := old.task_id;
  end if;

  if new.assignee_id is not null
     and (tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id)
     and not public.is_task_member(new.task_id, new.assignee_id) then
    raise exception 'assignee must be on the task' using errcode = '23514';
  end if;

  if new.done and (tg_op = 'INSERT' or not old.done) then
    new.done_by := coalesce((select auth.uid()), new.done_by);
    new.done_at := now();
  elsif not new.done then
    new.done_by := null;
    new.done_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists subtasks_write on public.subtasks;
create trigger subtasks_write
  before insert or update on public.subtasks
  for each row execute function public.on_subtask_write();

-- Untagged from a task → their subtasks on it go back to "anyone" ------------------
create or replace function public.on_assignee_removed()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.subtasks set assignee_id = null
   where task_id = old.task_id and assignee_id = old.user_id;
  return old;
end;
$$;

drop trigger if exists task_assignees_unassign_subtasks on public.task_assignees;
create trigger task_assignees_unassign_subtasks
  after delete on public.task_assignees
  for each row execute function public.on_assignee_removed();

-- Notifications -----------------------------------------------------------------
create or replace function public.on_subtask_notify()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_task  public.tasks;
  v_actor uuid := coalesce((select auth.uid()), new.created_by);
  v_user  uuid;
  v_payload jsonb;
begin
  select * into v_task from public.tasks where id = new.task_id;
  if v_task.id is null or v_task.deleted_at is not null then
    return new;
  end if;
  v_payload := jsonb_build_object('title', v_task.title, 'subtask', new.title);

  if tg_op = 'INSERT' then
    -- Everyone on the task hears about the new subtask; the person it's given to gets "assigned" instead.
    for v_user in
      select v_task.owner_id
      union
      select user_id from public.task_assignees where task_id = new.task_id
    loop
      if v_user = new.assignee_id then
        perform public.notify(v_user, 'subtask_assigned', v_task.id, v_actor, v_payload,
          'subtask_assigned:' || new.id || ':' || v_user);
      else
        perform public.notify(v_user, 'subtask_added', v_task.id, v_actor, v_payload);
      end if;
    end loop;
    return new;
  end if;

  -- UPDATE: given to someone new
  if new.assignee_id is not null and new.assignee_id is distinct from old.assignee_id then
    perform public.notify(new.assignee_id, 'subtask_assigned', v_task.id, v_actor, v_payload,
      'subtask_assigned:' || new.id || ':' || new.assignee_id);
  end if;

  -- UPDATE: ticked as done → tell everyone else on the task (once per subtask per person)
  if new.done and not old.done then
    for v_user in
      select v_task.owner_id
      union
      select user_id from public.task_assignees where task_id = new.task_id
    loop
      perform public.notify(v_user, 'subtask_done', v_task.id, v_actor, v_payload,
        'subtask_done:' || new.id || ':' || v_user);
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists subtasks_notify on public.subtasks;
create trigger subtasks_notify
  after insert or update of done, assignee_id on public.subtasks
  for each row execute function public.on_subtask_notify();
