-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 005 · Team join links ("ลิงก์เข้าทีม"), Google-Drive style
--
-- One shareable link/code per team (for example posted in a LINE group). The team
-- owner chooses what happens when someone signed in opens it:
--   requires_approval = false → they join straight away ("ทุกคนที่มีลิงก์")
--   requires_approval = true  → they send a request; the owner approves or declines
-- The owner can also replace the link (the old one stops working) or turn it off.
--
-- Codes live in their own table that only the owner can read, so members can't
-- see or leak them through the API. Everything else goes through SECURITY DEFINER
-- functions that check who is calling.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.team_join_links (
  team_id            uuid primary key references public.teams (id) on delete cascade,
  code               text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  requires_approval  boolean not null default false,
  created_by         uuid not null references public.profiles (id) on delete cascade,
  created_at         timestamptz not null default now()
);

create table public.team_join_requests (
  team_id     uuid not null references public.teams (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (team_id, user_id)
);

create index team_join_requests_user_idx on public.team_join_requests (user_id);

alter table public.team_join_links enable row level security;
alter table public.team_join_requests enable row level security;

create policy "join links: owner reads" on public.team_join_links
  for select to authenticated using (
    exists (select 1 from public.teams t where t.id = team_id and t.owner_id = (select auth.uid()))
  );

create policy "join requests: owner or requester reads" on public.team_join_requests
  for select to authenticated using (
    user_id = (select auth.uid())
    or exists (select 1 from public.teams t where t.id = team_id and t.owner_id = (select auth.uid()))
  );

create policy "join requests: requester cancels" on public.team_join_requests
  for delete to authenticated using (user_id = (select auth.uid()));

grant select on public.team_join_links to authenticated;
grant select, delete on public.team_join_requests to authenticated;

-- Requesters' names must be visible to the owner (profiles RLS only shows teammates).
create policy "profiles: owner sees join requesters" on public.profiles
  for select to authenticated using (
    exists (
      select 1 from public.team_join_requests r
      join public.teams t on t.id = r.team_id
      where r.user_id = profiles.id and t.owner_id = (select auth.uid())
    )
  );

-- 8 characters without look-alikes (no 0/O, 1/I/L), easy to read out or type.
create or replace function public.new_join_code()
returns text
language sql volatile set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 31), 1), '')
  from extensions.gen_random_bytes(8) as b, generate_series(0, 7) as i;
$$;

create or replace function public.assert_team_owner(p_team_id uuid)
returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.teams where id = p_team_id and owner_id = (select auth.uid())) then
    raise exception 'only the team owner can do this' using errcode = '42501';
  end if;
end;
$$;

-- Owner: create or replace the team's code (keeps the approval setting). Returns the code.
create or replace function public.rotate_team_join_code(p_team_id uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_code text;
begin
  perform public.assert_team_owner(p_team_id);
  loop
    v_code := public.new_join_code();
    begin
      insert into public.team_join_links (team_id, code, created_by)
      values (p_team_id, v_code, (select auth.uid()))
      on conflict (team_id) do update set code = excluded.code, created_by = excluded.created_by, created_at = now();
      return v_code;
    exception when unique_violation then
      null; -- Same code already used by another team: try again.
    end;
  end loop;
end;
$$;

-- Owner: "anyone with the link" (false) or "ask to join" (true).
create or replace function public.set_team_join_approval(p_team_id uuid, p_requires_approval boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.assert_team_owner(p_team_id);
  update public.team_join_links set requires_approval = p_requires_approval where team_id = p_team_id;
end;
$$;

-- Owner: turn the link off. Requests already sent stay, so the owner can still answer them.
create or replace function public.disable_team_join_code(p_team_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.assert_team_owner(p_team_id);
  delete from public.team_join_links where team_id = p_team_id;
end;
$$;

-- Anyone signed in: what team does this code open? (Shown before they confirm.)
create or replace function public.team_by_join_code(p_code text)
returns table (
  team_id uuid, team_name text, owner_nickname text, member_count int,
  requires_approval boolean, already_member boolean, already_requested boolean
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.name, p.nickname,
         (select count(*)::int from public.team_members m where m.team_id = t.id),
         l.requires_approval,
         exists (select 1 from public.team_members m where m.team_id = t.id and m.user_id = (select auth.uid())),
         exists (select 1 from public.team_join_requests r where r.team_id = t.id and r.user_id = (select auth.uid()))
  from public.team_join_links l
  join public.teams t on t.id = l.team_id
  join public.profiles p on p.id = t.owner_id
  where l.code = upper(trim(p_code));
$$;

-- Anyone signed in: use a code. Returns 'joined' or 'requested'.
create or replace function public.join_team_by_code(p_code text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_link public.team_join_links;
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select * into v_link from public.team_join_links where code = upper(trim(p_code));
  if v_link.team_id is null then
    raise exception 'join link not found or turned off' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.team_members where team_id = v_link.team_id and user_id = v_uid) then
    return 'joined';
  end if;
  if (select count(*) from public.team_members where team_id = v_link.team_id) >= 50 then
    raise exception 'team is full' using errcode = '53400';
  end if;
  if v_link.requires_approval then
    insert into public.team_join_requests (team_id, user_id) values (v_link.team_id, v_uid)
    on conflict do nothing;
    return 'requested';
  end if;
  insert into public.team_members (team_id, user_id, role) values (v_link.team_id, v_uid, 'member')
  on conflict do nothing;
  return 'joined';
end;
$$;

-- Owner: approve (adds them to the team) or decline a request.
create or replace function public.respond_join_request(p_team_id uuid, p_user_id uuid, p_approve boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.assert_team_owner(p_team_id);
  if not exists (select 1 from public.team_join_requests where team_id = p_team_id and user_id = p_user_id) then
    raise exception 'request not found' using errcode = 'P0002';
  end if;
  if p_approve then
    insert into public.team_members (team_id, user_id, role) values (p_team_id, p_user_id, 'member')
    on conflict do nothing;
  end if;
  delete from public.team_join_requests where team_id = p_team_id and user_id = p_user_id;
end;
$$;

revoke all on function public.new_join_code(), public.assert_team_owner(uuid) from public, anon, authenticated;
revoke all on function public.rotate_team_join_code(uuid), public.set_team_join_approval(uuid, boolean),
  public.disable_team_join_code(uuid), public.team_by_join_code(text), public.join_team_by_code(text),
  public.respond_join_request(uuid, uuid, boolean) from public, anon;
grant execute on function public.rotate_team_join_code(uuid), public.set_team_join_approval(uuid, boolean),
  public.disable_team_join_code(uuid), public.team_by_join_code(text), public.join_team_by_code(text),
  public.respond_join_request(uuid, uuid, boolean) to authenticated;
