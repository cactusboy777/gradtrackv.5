-- 008_due_and_meeting_reminders.sql
-- Automatic in-app reminders 24h before task due date and approved meetings.
-- Safe/idempotent. No demo data. No secrets.

alter table public.task_notifications
  add column if not exists meeting_id text references public.meetings(id) on delete cascade;

alter table public.task_notifications
  drop constraint if exists task_notifications_kind_check;
alter table public.task_notifications
  add constraint task_notifications_kind_check
  check (kind in ('task_created', 'task_due_updated', 'task_due_reminder', 'meeting_reminder'));

-- One reminder per user/task-or-meeting/kind/day
create unique index if not exists task_notifications_reminder_once_idx
  on public.task_notifications (
    user_id,
    kind,
    coalesce(task_id, ''),
    coalesce(meeting_id, ''),
    coalesce(due_date, '')
  )
  where kind in ('task_due_reminder', 'meeting_reminder');

create or replace function public.gradtrack_dispatch_reminders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now_cairo timestamp := now() at time zone 'Africa/Cairo';
  v_today date := v_now_cairo::date;
  v_tomorrow text := (v_today + 1)::text;
  v_created integer := 0;
  v_n integer;
  r record;
begin
  -- 1) Tasks due tomorrow (Cairo date) that are not done yet
  for r in
    select t.id, t.team_id, t.title, t.due_date, p.user_id
    from public.tasks t
    join public.profiles p
      on p.team_id = t.team_id
     and p.user_id = t.assignee_id
     and p.role::text in ('student', 'leader')
     and coalesce(p.status, 'active') <> 'disabled'
    where left(coalesce(t.due_date, ''), 10) = v_tomorrow
      and coalesce(t.status, 'todo') <> 'done'
      and left(coalesce(t.title, ''), 1) <> ''
  loop
    insert into public.task_notifications (
      id, user_id, team_id, task_id, title, message, due_date, kind, created_at
    ) values (
      'tnotif-due-' || r.id || '-' || r.user_id::text,
      r.user_id,
      r.team_id,
      r.id,
      'تذكير بموعد التسليم: ' || r.title,
      'الموعد النهائي لتسليم «' || r.title || '» غداً (' || replace(r.due_date, '-', '/') || ').',
      left(r.due_date, 10),
      'task_due_reminder',
      now()
    )
    on conflict do nothing;
    get diagnostics v_n = row_count;
    v_created := v_created + v_n;
  end loop;

  -- 2) Approved meetings within the next 26 hours (Cairo local time)
  for r in
    select m.id, m.team_id, m.title, m.date, m.status,
           left(m.date, 10) as meeting_day,
           substring(m.date from 12 for 5) as meeting_time,
           p.user_id
    from public.meetings m
    join public.profiles p
      on p.team_id = m.team_id
     and p.role::text in ('student', 'leader')
     and coalesce(p.status, 'active') <> 'disabled'
    where coalesce(m.status, 'pending') = 'approved'
      and m.date like '____-__-__T__:__%'
      and left(m.date, 10) = v_tomorrow
  loop
    insert into public.task_notifications (
      id, user_id, team_id, task_id, meeting_id, title, message, due_date, kind, created_at
    ) values (
      'tnotif-meet-' || r.id || '-' || r.user_id::text,
      r.user_id,
      r.team_id,
      null,
      r.id,
      'تذكير بالاجتماع: ' || r.title,
      'الاجتماع «' || r.title || '» غداً الساعة ' || coalesce(nullif(r.meeting_time, ''), '—') || '.',
      r.meeting_day,
      'meeting_reminder',
      now()
    )
    on conflict do nothing;
    get diagnostics v_n = row_count;
    v_created := v_created + v_n;
  end loop;

  return v_created;
end;
$$;

grant execute on function public.gradtrack_dispatch_reminders() to authenticated;

-- Hourly scheduler (best-effort; client also calls the function on session load as fallback)
do $$
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_cron with schema cron;
  end if;
exception when others then
  raise notice 'pg_cron unavailable; client fallback will dispatch reminders';
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_namespace where nspname = 'cron')
     and to_regprocedure('cron.schedule(text, text, text)') is not null then
    if exists (select 1 from cron.job where jobname = 'gradtrack-hourly-reminders') then
      perform cron.unschedule('gradtrack-hourly-reminders');
    end if;
    perform cron.schedule(
      'gradtrack-hourly-reminders',
      '10 * * * *',
      'select public.gradtrack_dispatch_reminders();'
    );
  end if;
exception when others then
  raise notice 'cron job not installed; client fallback will dispatch reminders';
end $$;
