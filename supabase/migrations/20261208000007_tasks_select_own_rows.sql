-- The owner can always read their own task rows.
-- can_view_task() looks the task up in a separate query, which cannot see a row that the
-- current INSERT is still creating, so INSERT ... RETURNING on tasks failed the read policy.
-- Checking owner_id on the row itself works for new rows too.
drop policy if exists "tasks: read own or tagged" on public.tasks;
create policy "tasks: read own or tagged" on public.tasks
  for select to authenticated using (
    owner_id = (select auth.uid()) or public.can_view_task(id)
  );
