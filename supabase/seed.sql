-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · demo data (for local development and for reviewers to try the app)
--
-- Demo accounts (password for all: mochi1234)
--   mint@mochi.demo   มิ้นท์  ← main demo account, owns the team and most tasks
--   pond@mochi.demo   ปอนด์
--   toey@mochi.demo   ใบเตย
--   jean@mochi.demo   จีน
--   phum@mochi.demo   ภูมิ
--
-- Dates are relative to now(), so the demo always looks current.
-- Do not run this against a project that real users sign up to.
-- ─────────────────────────────────────────────────────────────────────────────

do $$
declare
  v_people constant jsonb := '[
    {"id":"11111111-1111-4111-8111-111111111111","email":"mint@mochi.demo","nickname":"มิ้นท์","color":"work"},
    {"id":"22222222-2222-4222-8222-222222222222","email":"pond@mochi.demo","nickname":"ปอนด์","color":"sky"},
    {"id":"33333333-3333-4333-8333-333333333333","email":"toey@mochi.demo","nickname":"ใบเตย","color":"personal"},
    {"id":"44444444-4444-4444-8444-444444444444","email":"jean@mochi.demo","nickname":"จีน","color":"study"},
    {"id":"55555555-5555-4555-8555-555555555555","email":"phum@mochi.demo","nickname":"ภูมิ","color":"health"}
  ]';
  p jsonb;
  v_uid uuid;
  v_mint constant uuid := '11111111-1111-4111-8111-111111111111';
  v_pond constant uuid := '22222222-2222-4222-8222-222222222222';
  v_toey constant uuid := '33333333-3333-4333-8333-333333333333';
  v_jean constant uuid := '44444444-4444-4444-8444-444444444444';
  v_phum constant uuid := '55555555-5555-4555-8555-555555555555';
  v_team uuid;
  c_study uuid; c_work uuid; c_personal uuid; c_health uuid;
  t uuid;
  v_today timestamptz := date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok';
begin
  -- 1. Auth users (the on_auth_user_created trigger builds profile, team and categories)
  for p in select * from jsonb_array_elements(v_people) loop
    v_uid := (p ->> 'id')::uuid;
    if exists (select 1 from auth.users where id = v_uid) then
      continue;
    end if;

    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      p ->> 'email', extensions.crypt('mochi1234', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('nickname', p ->> 'nickname'),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', p ->> 'email', 'email_verified', true),
      'email', now(), now(), now()
    );

    update public.profiles
    set avatar_color = (p ->> 'color')::public.category_color, onboarded = true
    where id = v_uid;
  end loop;

  -- 2. Everyone joins มิ้นท์'s team so she can tag them
  select id into v_team from public.teams where owner_id = v_mint limit 1;
  update public.teams set name = 'แก๊งโปรเจกต์จบ' where id = v_team;
  insert into public.team_members (team_id, user_id, role)
  select v_team, x, 'member' from unnest(array[v_pond, v_toey, v_jean, v_phum]) as x
  on conflict do nothing;

  -- 3. มิ้นท์'s tasks
  if exists (select 1 from public.tasks where owner_id = v_mint) then
    return;
  end if;

  select id into c_study from public.categories where owner_id = v_mint and name = 'เรียน';
  select id into c_work from public.categories where owner_id = v_mint and name = 'งาน';
  select id into c_personal from public.categories where owner_id = v_mint and name = 'ส่วนตัว';
  select id into c_health from public.categories where owner_id = v_mint and name = 'สุขภาพ';

  insert into public.tasks (id, owner_id, category_id, title, note, status, priority, due_at, remind_before_min) values
    ('a0000000-0000-4000-8000-000000000001', v_mint, c_work, 'ส่งพรีเซนต์โปรเจกต์กลุ่ม',
      'รวมสไลด์จากทุกคน เช็กฟอนต์ให้ตรงกัน แล้วซ้อมพูดรอบสุดท้าย', 'doing', 'high', v_today - interval '1 day' + interval '17 hours', 60),
    ('a0000000-0000-4000-8000-000000000002', v_mint, c_health, 'นัดหมอฟัน 10 โมงเช้า', null, 'todo', 'mid', v_today + interval '10 hours', 60),
    ('a0000000-0000-4000-8000-000000000003', v_mint, c_study, 'สรุปบทที่ 4 วิชา UX Research',
      'เน้นเรื่อง usability testing กับ affinity map', 'todo', 'high', v_today + interval '1 day' + interval '23 hours 59 minutes', 1440),
    ('a0000000-0000-4000-8000-000000000004', v_mint, c_work, 'ทำ moodboard แอปร้านคาเฟ่', null, 'todo', 'mid', v_today + interval '3 days' + interval '18 hours', 60),
    ('a0000000-0000-4000-8000-000000000005', v_mint, c_study, 'เขียนรายงานแล็บเคมี', null, 'doing', 'mid', v_today + interval '5 days' + interval '12 hours', 1440),
    ('a0000000-0000-4000-8000-000000000006', v_mint, c_personal, 'อ่านนิยายให้จบเล่ม', null, 'todo', 'low', v_today + interval '6 days', null),
    ('a0000000-0000-4000-8000-000000000007', v_mint, c_study, 'สอบกลางภาค UX', 'ห้อง 402 เอาบัตรนักศึกษาไปด้วย', 'todo', 'high', v_today + interval '10 days' + interval '9 hours', 1440),
    ('a0000000-0000-4000-8000-000000000008', v_mint, c_personal, 'ซื้อของขวัญจับฉลาก', 'งบไม่เกิน 300 บาท', 'todo', 'low', v_today + interval '16 days', null),
    ('a0000000-0000-4000-8000-000000000009', v_mint, c_health, 'ออกกำลังกาย 30 นาที', null, 'done', 'low', v_today + interval '20 hours', null),
    ('a0000000-0000-4000-8000-000000000010', v_mint, c_study, 'สมัครฝึกงานรอบ 2', null, 'done', 'high', v_today - interval '2 days' + interval '23 hours', null),
    ('a0000000-0000-4000-8000-000000000011', v_mint, c_personal, 'จัดโต๊ะทำงานใหม่', null, 'done', 'low', null, null),
    ('a0000000-0000-4000-8000-000000000012', v_mint, c_work, 'ตอบอีเมลลูกค้าเรื่องแก้โลโก้', null, 'done', 'mid', v_today - interval '1 day' + interval '12 hours', null);

  -- Spread completion times over the past week so reports and streaks have data
  update public.tasks set completed_at = v_today + interval '8 hours' where id = 'a0000000-0000-4000-8000-000000000009';
  update public.tasks set completed_at = v_today - interval '3 days' + interval '20 hours' where id = 'a0000000-0000-4000-8000-000000000010';
  update public.tasks set completed_at = v_today - interval '2 days' + interval '15 hours' where id = 'a0000000-0000-4000-8000-000000000011';
  update public.tasks set completed_at = v_today - interval '1 day' + interval '10 hours' where id = 'a0000000-0000-4000-8000-000000000012';

  insert into public.task_assignees (task_id, user_id) values
    ('a0000000-0000-4000-8000-000000000001', v_toey),
    ('a0000000-0000-4000-8000-000000000001', v_jean),
    ('a0000000-0000-4000-8000-000000000003', v_pond),
    ('a0000000-0000-4000-8000-000000000004', v_phum),
    ('a0000000-0000-4000-8000-000000000005', v_pond);

  insert into public.subtasks (task_id, title, done, sort_order) values
    ('a0000000-0000-4000-8000-000000000001', 'รวมสไลด์ทุกส่วน', true, 0),
    ('a0000000-0000-4000-8000-000000000001', 'ใส่กราฟผลสำรวจ', true, 1),
    ('a0000000-0000-4000-8000-000000000001', 'ซ้อมพูดรอบสุดท้าย', false, 2),
    ('a0000000-0000-4000-8000-000000000003', 'อ่านสไลด์อาจารย์', true, 0),
    ('a0000000-0000-4000-8000-000000000003', 'ทำ mind map', false, 1);

  insert into public.comments (task_id, author_id, body, created_at) values
    ('a0000000-0000-4000-8000-000000000001', v_toey, 'ส่วนของเตยเสร็จแล้วนะ อัปไว้ในไดรฟ์', now() - interval '5 hours'),
    ('a0000000-0000-4000-8000-000000000001', v_jean, 'จีนขอแก้สไลด์หน้า 7 อีกนิด เดี๋ยวส่งให้ก่อนบ่ายสาม', now() - interval '2 hours'),
    ('a0000000-0000-4000-8000-000000000003', v_pond, 'แชร์โน้ตบทที่ 3 ให้แล้ว เผื่อใช้ต่อ', now() - interval '1 day');
end;
$$;
