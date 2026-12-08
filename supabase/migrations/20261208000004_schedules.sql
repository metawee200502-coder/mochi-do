-- ─────────────────────────────────────────────────────────────────────────────
-- Mochi Do · 004 · Scheduled jobs (pg_cron)
-- pg_cron is available on every Supabase plan, including Free.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

-- Every 5 minutes: "due soon" reminders based on each task's remind_before_min.
select cron.schedule('mochi-due-soon', '*/5 * * * *', $$ select public.enqueue_due_soon_reminders(); $$);

-- Every hour on the hour: overdue reminders for users whose local time is 09:00.
select cron.schedule('mochi-overdue', '0 * * * *', $$ select public.enqueue_overdue_reminders(); $$);

-- Daily at 03:00 UTC: permanently remove tasks that sat in the bin for 30 days.
select cron.schedule('mochi-purge-deleted', '0 3 * * *', $$ select public.purge_deleted_tasks(); $$);
