-- 009_whatsapp_messages.sql
-- WhatsApp Cloud API delivery for: welcome message, 24h task due reminder, 24h meeting reminder.
-- Zero cost to install; Meta charges only after 1,000 service conversations/month.
-- No secrets in this file: after running this migration, enter your Meta credentials
-- yourself in Supabase Dashboard > SQL Editor (never in chat or Git):
--   update public.whatsapp_settings
--      set phone_number_id = '<YOUR_PHONE_NUMBER_ID>',
--          access_token    = '<YOUR_META_ACCESS_TOKEN>',
--          enabled         = true;
-- Recipients come only from public.profile_private.phone (RLS: owner/admin only).
-- Requires approved Meta templates (or plain_text = true for Meta's test number only).

-- pg_net lets the hourly Postgres job call Meta's WhatsApp API directly (no secrets in cron SQL)
do $$
begin
  create extension if not exists pg_net with schema net;
exception when others then
  raise notice 'pg_net unavailable; WhatsApp dispatch stays disabled until installed';
end $$;

-- ---------------------------------------------------------------------------
-- 1) Private settings (RLS on, NO client policies: SQL Editor / service_role only)
-- ---------------------------------------------------------------------------
create table if not exists public.whatsapp_settings (
  id boolean primary key default true check (id),
  phone_number_id text,
  access_token text,
  api_version text not null default 'v21.0',
  template_welcome text not null default 'gradtrack_welcome',
  template_due_reminder text not null default 'gradtrack_due_reminder',
  template_meeting_reminder text not null default 'gradtrack_meeting_reminder',
  plain_text boolean not null default false,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.whatsapp_settings enable row level security;
insert into public.whatsapp_settings (id) values (true) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2) Delivery log (no phone numbers stored; admin read-only via RLS)
-- ---------------------------------------------------------------------------
create table if not exists public.whatsapp_message_log (
  id text primary key,
  user_id uuid not null,
  kind text not null check (kind in ('welcome', 'task_due_reminder', 'meeting_reminder')),
  task_id text,
  meeting_id text,
  dedupe_key text not null unique,
  status text not null default 'queued',
  request_id text,
  error_message text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.whatsapp_message_log enable row level security;
drop policy if exists whatsapp_message_log_admin_select on public.whatsapp_message_log;
create policy whatsapp_message_log_admin_select on public.whatsapp_message_log
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3) Welcome queue: enqueued ONLY for newly activated students (no backfill)
-- ---------------------------------------------------------------------------
create table if not exists public.whatsapp_welcome_queue (
  user_id uuid primary key,
  notice_id text,
  created_at timestamptz not null default now()
);
alter table public.whatsapp_welcome_queue enable row level security;

create or replace function public.whatsapp_enqueue_welcome()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.whatsapp_welcome_queue (user_id, notice_id)
  values (new.user_id, new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists whatsapp_welcome_trg on public.login_notices;
create trigger whatsapp_welcome_trg
  after insert on public.login_notices
  for each row execute function public.whatsapp_enqueue_welcome();

-- ---------------------------------------------------------------------------
-- 4) Phone normalisation (Egyptian locally entered numbers -> international digits)
-- ---------------------------------------------------------------------------
create or replace function public.whatsapp_normalize_phone(raw text)
returns text
language sql
immutable
as $$
  select case
    when cleaned ~ '^201[0-9]{9}$' then cleaned
    when cleaned ~ '^1[0-9]{9}$' then '2' || cleaned
    when cleaned ~ '^010[0-9]{8}$' or cleaned ~ '^011[0-9]{8}$'
      or cleaned ~ '^012[0-9]{8}$' or cleaned ~ '^015[0-9]{8}$' then '2' || cleaned
    else null
  end
  from (select regexp_replace(coalesce(raw, ''), '[^0-9]', '', 'g') as cleaned) s;
$$;

-- ---------------------------------------------------------------------------
-- 5) Dispatcher: welcome + 24h task due + 24h approved meeting reminders
-- ---------------------------------------------------------------------------
create or replace function public.gradtrack_dispatch_whatsapp()
returns integer
language plpgsql
security definer
set search_path = public, net
as $$
declare
  v_cfg public.whatsapp_settings%rowtype;
  v_today date := (now() at time zone 'Africa/Cairo')::date;
  v_tomorrow text := (v_today + 1)::text;
  v_url text;
  v_headers jsonb;
  v_body jsonb;
  v_phone text;
  v_dedupe text;
  v_id text;
  v_req bigint;
  v_sent integer := 0;
  r record;
begin
  select * into v_cfg from public.whatsapp_settings where id = true and enabled;
  if not found
     or coalesce(v_cfg.phone_number_id, '') = ''
     or coalesce(v_cfg.access_token, '') = ''
     or to_regprocedure('net.http_post(text, jsonb, jsonb, jsonb, integer)') is null then
    return 0;
  end if;

  v_url := 'https://graph.facebook.com/' || v_cfg.api_version || '/' || v_cfg.phone_number_id || '/messages';
  v_headers := jsonb_build_object(
    'Authorization', 'Bearer ' || v_cfg.access_token,
    'Content-Type', 'application/json'
  );

  -- 1) Welcome message for newly activated students
  for r in
    select q.user_id, q.notice_id, pp.phone
    from public.whatsapp_welcome_queue q
    left join public.profile_private pp on pp.user_id = q.user_id
  loop
    v_phone := public.whatsapp_normalize_phone(r.phone);
    v_dedupe := 'welcome:' || r.user_id::text;
    if v_phone is not null then
      if v_cfg.plain_text then
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'text',
          'text', jsonb_build_object('body',
            'أهلاً بك في GradTrack 👋' || E'\n' ||
            'منصة معهد الجزيرة العالي لمتابعة مشاريع التخرج.' || E'\n' ||
            'هتلاقي هنا مهامك، مواعيد التسليم، اجتماعات الفريق، والشات مع زملائك ودكاترة المشرف.' || E'\n' ||
            'وهنبعتلك تذكير قبل أي موعد تسليم أو اجتماع بـ 24 ساعة عشان ما تفوتش حاجة.' || E'\n' ||
            'بالتوفيق 🚀'
          )
        );
      else
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'template',
          'template', jsonb_build_object('name', v_cfg.template_welcome, 'language', jsonb_build_object('code', 'ar'))
        );
      end if;

      v_id := 'wmsg-welcome-' || r.user_id::text;
      insert into public.whatsapp_message_log (id, user_id, kind, dedupe_key, status)
      values (v_id, r.user_id, 'welcome', v_dedupe, 'queued')
      on conflict (dedupe_key) do nothing;
      if found then
        begin
          select net.http_post(url => v_url, headers => v_headers, body => v_body) into v_req;
          update public.whatsapp_message_log
             set status = 'sent', request_id = v_req::text, sent_at = now()
           where id = v_id;
          v_sent := v_sent + 1;
        exception when others then
          update public.whatsapp_message_log
             set status = 'failed', error_message = left(sqlerrm, 300)
           where id = v_id;
          delete from public.whatsapp_message_log where id = v_id;
        end;
      end if;
    end if;
    delete from public.whatsapp_welcome_queue where user_id = r.user_id;
  end loop;

  -- 2) Tasks due tomorrow (24h before), assigned to active student/leader
  for r in
    select t.id as task_id, t.team_id, t.title, t.due_date, p.user_id, pp.phone
    from public.tasks t
    join public.profiles p
      on p.team_id = t.team_id
     and p.user_id = t.assignee_id
     and p.role::text in ('student', 'leader')
     and coalesce(p.status, 'active') <> 'disabled'
    join public.profile_private pp on pp.user_id = p.user_id
    where left(coalesce(t.due_date, ''), 10) = v_tomorrow
      and coalesce(t.status, 'todo') <> 'done'
      and left(coalesce(t.title, ''), 1) <> ''
  loop
    v_phone := public.whatsapp_normalize_phone(r.phone);
    v_dedupe := 'due:' || r.task_id || ':' || r.user_id::text;
    if v_phone is not null then
      if v_cfg.plain_text then
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'text',
          'text', jsonb_build_object('body',
            'تذكير بموعد التسليم: الموعد النهائي لتسليم «' || r.title || '» غداً (' || replace(r.due_date, '-', '/') || ').'
          )
        );
      else
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'template',
          'template', jsonb_build_object(
            'name', v_cfg.template_due_reminder,
            'language', jsonb_build_object('code', 'ar'),
            'components', jsonb_build_array(jsonb_build_object(
              'type', 'body',
              'parameters', jsonb_build_array(
                jsonb_build_object('type', 'text', 'text', left(r.title, 100)),
                jsonb_build_object('type', 'text', 'text', replace(r.due_date, '-', '/'))
              )
            ))
          )
        );
      end if;

      v_id := 'wmsg-due-' || r.task_id || '-' || r.user_id::text;
      insert into public.whatsapp_message_log (id, user_id, kind, task_id, dedupe_key, status)
      values (v_id, r.user_id, 'task_due_reminder', r.task_id, v_dedupe, 'queued')
      on conflict (dedupe_key) do nothing;
      if found then
        begin
          select net.http_post(url => v_url, headers => v_headers, body => v_body) into v_req;
          update public.whatsapp_message_log
             set status = 'sent', request_id = v_req::text, sent_at = now()
           where id = v_id;
          v_sent := v_sent + 1;
        exception when others then
          delete from public.whatsapp_message_log where id = v_id;
        end;
      end if;
    end if;
  end loop;

  -- 3) Approved meetings tomorrow (24h before) for all active team students/leaders
  for r in
    select m.id as meeting_id, m.team_id, m.title, m.date,
           substring(m.date from 12 for 5) as meeting_time,
           p.user_id, pp.phone
    from public.meetings m
    join public.profiles p
      on p.team_id = m.team_id
     and p.role::text in ('student', 'leader')
     and coalesce(p.status, 'active') <> 'disabled'
    join public.profile_private pp on pp.user_id = p.user_id
    where coalesce(m.status, 'pending') = 'approved'
      and m.date like '____-__-__T__:__%'
      and left(m.date, 10) = v_tomorrow
  loop
    v_phone := public.whatsapp_normalize_phone(r.phone);
    v_dedupe := 'meeting:' || r.meeting_id || ':' || r.user_id::text;
    if v_phone is not null then
      if v_cfg.plain_text then
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'text',
          'text', jsonb_build_object('body',
            'تذكير بالاجتماع: الاجتماع «' || r.title || '» غداً الساعة ' || coalesce(nullif(r.meeting_time, ''), '—') || '.'
          )
        );
      else
        v_body := jsonb_build_object(
          'messaging_product', 'whatsapp', 'to', v_phone, 'type', 'template',
          'template', jsonb_build_object(
            'name', v_cfg.template_meeting_reminder,
            'language', jsonb_build_object('code', 'ar'),
            'components', jsonb_build_array(jsonb_build_object(
              'type', 'body',
              'parameters', jsonb_build_array(
                jsonb_build_object('type', 'text', 'text', left(r.title, 100)),
                jsonb_build_object('type', 'text', 'text', coalesce(nullif(r.meeting_time, ''), '—'))
              )
            ))
          )
        );
      end if;

      v_id := 'wmsg-meet-' || r.meeting_id || '-' || r.user_id::text;
      insert into public.whatsapp_message_log (id, user_id, kind, meeting_id, dedupe_key, status)
      values (v_id, r.user_id, 'meeting_reminder', r.meeting_id, v_dedupe, 'queued')
      on conflict (dedupe_key) do nothing;
      if found then
        begin
          select net.http_post(url => v_url, headers => v_headers, body => v_body) into v_req;
          update public.whatsapp_message_log
             set status = 'sent', request_id = v_req::text, sent_at = now()
           where id = v_id;
          v_sent := v_sent + 1;
        exception when others then
          delete from public.whatsapp_message_log where id = v_id;
        end;
      end if;
    end if;
  end loop;

  return v_sent;
end;
$$;

revoke all on function public.gradtrack_dispatch_whatsapp() from public, anon, authenticated;
revoke all on function public.whatsapp_enqueue_welcome() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6) Hourly scheduler (no-op until credentials are entered and enabled = true)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    if exists (select 1 from cron.job where jobname = 'gradtrack-whatsapp-hourly') then
      perform cron.unschedule('gradtrack-whatsapp-hourly');
    end if;
    perform cron.schedule(
      'gradtrack-whatsapp-hourly',
      '20 * * * *',
      'select public.gradtrack_dispatch_whatsapp();'
    );
  else
    raise notice 'pg_net or pg_cron unavailable; install pg_net then schedule gradtrack-whatsapp-hourly manually';
  end if;
end $$;
