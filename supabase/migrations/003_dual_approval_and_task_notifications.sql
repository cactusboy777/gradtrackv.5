-- GradTrack v3 — Step 3 DB: partial signatures, resubmit vote reset, task due notifications
-- Idempotent. Never touches real accounts, students, or already-approved registrations.

-- ============================================================================
-- 1. Dual approval sync: write each doctor's signature as soon as they approve
-- ============================================================================

create or replace function public.registration_approvals_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg public.registrations%rowtype;
  v_team public.teams%rowtype;
  v_first public.registration_approvals%rowtype;
  v_second public.registration_approvals%rowtype;
  v_blocked public.registration_approvals%rowtype;
  v_doc1_name text;
  v_doc2_name text;
  v_today text;
  v_doc1 uuid;
  v_doc2 uuid;
begin
  select * into v_reg from public.registrations where id = new.registration_id;
  if not found then return new; end if;
  select * into v_team from public.teams where id = v_reg.team_id;
  if not found then return new; end if;

  select * into v_first from public.registration_approvals
   where registration_id = v_reg.id and doctor_slot = 'first'
   order by created_at desc limit 1;
  select * into v_second from public.registration_approvals
   where registration_id = v_reg.id and doctor_slot = 'second'
   order by created_at desc limit 1;

  if v_first.doctor_slot = 'first' and v_first.decision in ('rejected', 'needs_edit') then
    v_blocked := v_first;
  end if;
  if v_second.doctor_slot = 'second' and v_second.decision in ('rejected', 'needs_edit')
     and (v_blocked.id is null or v_second.created_at > v_blocked.created_at) then
    v_blocked := v_second;
  end if;

  if v_blocked.id is not null then
    perform set_config('gradtrack.approval_sync', 'on', true);
    update public.registrations set
      status = case when v_blocked.decision = 'rejected' then 'rejected' else 'needs_edit' end,
      approved_at = null,
      doctor_signature_name = null,
      reviewer_name = null,
      review_note = nullif(btrim(coalesce(v_blocked.note, '')), '')
    where id = v_reg.id;
    perform set_config('gradtrack.approval_sync', 'off', true);
    perform set_config('gradtrack.request_sync', 'on', true);
    update public.requests set
      status = case when v_blocked.decision = 'rejected' then 'rejected' else 'needs_edit' end,
      review_note = nullif(btrim(coalesce(v_blocked.note, '')), '')
    where registration_id = v_reg.id and request_type = 'registration';
    perform set_config('gradtrack.request_sync', 'off', true);
    return new;
  end if;

  v_doc1 := coalesce(v_reg.doctor1_id, v_team.doctor_id);
  v_doc2 := coalesce(v_reg.doctor2_id, v_team.second_doctor_id);

  select display_name into v_doc1_name from public.profiles where user_id = v_doc1;
  select display_name into v_doc2_name from public.profiles where user_id = v_doc2;

  if v_first.doctor_slot = 'first' and v_first.decision = 'approved'
     and v_second.doctor_slot = 'second' and v_second.decision = 'approved'
     and v_doc1 is not null and v_doc2 is not null and v_doc1 <> v_doc2 then
    v_today := (now() at time zone 'Africa/Cairo')::date::text;

    perform set_config('gradtrack.approval_sync', 'on', true);
    update public.registrations set
      status = 'approved',
      approved_at = v_today,
      doctor_signature_name = coalesce(v_doc1_name, coordinator_name),
      reviewer_name = coalesce(v_doc2_name, assistant_doctor_name),
      coordinator_name = coalesce(v_doc1_name, coordinator_name),
      assistant_doctor_name = coalesce(v_doc2_name, assistant_doctor_name),
      review_note = null
    where id = v_reg.id;
    perform set_config('gradtrack.approval_sync', 'off', true);

    perform set_config('gradtrack.request_sync', 'on', true);
    update public.requests set status = 'accepted', review_note = null
      where registration_id = v_reg.id and request_type = 'registration';
    perform set_config('gradtrack.request_sync', 'off', true);

    insert into public.team_chat_members (team_id, user_id)
    values (v_reg.team_id, v_doc1), (v_reg.team_id, v_doc2)
    on conflict do nothing;

    insert into public.login_notices (id, user_id, project_name, message, created_at, dismissed)
    select 'lnotice-' || gen_random_uuid()::text || '-' || p.user_id,
           p.user_id, v_reg.project_name,
           'تم تفعيل حسابك في مشروع ' || v_reg.project_name,
           v_today, false
    from public.profiles p
    where p.team_id = v_reg.team_id and p.role::text in ('student', 'leader')
    on conflict do nothing;
    return new;
  end if;

  -- Only one doctor has approved so far: keep status pending, store partial signature
  if (v_first.doctor_slot = 'first' and v_first.decision = 'approved')
     or (v_second.doctor_slot = 'second' and v_second.decision = 'approved') then
    perform set_config('gradtrack.approval_sync', 'on', true);
    update public.registrations set
      doctor_signature_name = case
        when v_first.doctor_slot = 'first' and v_first.decision = 'approved'
        then coalesce(v_doc1_name, coordinator_name)
        else null end,
      reviewer_name = case
        when v_second.doctor_slot = 'second' and v_second.decision = 'approved'
        then coalesce(v_doc2_name, assistant_doctor_name)
        else null end
    where id = v_reg.id and status = 'pending';
    perform set_config('gradtrack.approval_sync', 'off', true);
  end if;
  return new;
end;
$$;

-- ============================================================================
-- 2. Allow leader resubmit (status -> pending with cleared signatures)
--    and clear old votes automatically when a registration returns to pending
-- ============================================================================

create or replace function public.registrations_protect_dual_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin()
     or current_setting('gradtrack.approval_sync', true) = 'on' then
    return new;
  end if;
  -- Non-admin resubmission: status becomes 'pending' and signatures must stay empty
  if new.status = 'pending'
     and new.doctor_signature_name is null
     and new.reviewer_name is null then
    new.approved_at := null;
    return new;
  end if;
  if (new.status is distinct from old.status and new.status in ('approved', 'rejected', 'needs_edit'))
     or new.doctor_signature_name is distinct from old.doctor_signature_name
     or new.reviewer_name is distinct from old.reviewer_name then
    raise exception 'يجب اعتماد الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
  end if;
  return new;
end;
$$;

create or replace function public.registrations_clear_approvals_on_resubmit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.registration_approvals where registration_id = new.id;
  return new;
end;
$$;

drop trigger if exists registrations_clear_approvals_on_resubmit_trg on public.registrations;
create trigger registrations_clear_approvals_on_resubmit_trg
  after update on public.registrations
  for each row
  when (new.status = 'pending' and old.status is distinct from new.status)
  execute function public.registrations_clear_approvals_on_resubmit();

-- ============================================================================
-- 3. Per-user task notifications ("اليوم النهائي للتسليم")
-- ============================================================================

create table if not exists public.task_notifications (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  team_id text not null references public.teams(id) on delete cascade,
  task_id text references public.tasks(id) on delete cascade,
  title text not null,
  message text not null,
  due_date text,
  kind text not null default 'task_created' check (kind in ('task_created', 'task_due_updated')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists task_notifications_user_idx on public.task_notifications (user_id, read_at);

alter table public.task_notifications enable row level security;
drop policy if exists task_notifications_select on public.task_notifications;
drop policy if exists task_notifications_update on public.task_notifications;
create policy task_notifications_select on public.task_notifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy task_notifications_update on public.task_notifications
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
-- No INSERT/DELETE policies for clients: rows are created only by SECURITY DEFINER triggers.

create or replace function public.task_notifications_guard_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  -- Students may only mark a notification read/unread; never rewrite its content
  new.id := old.id;
  new.user_id := old.user_id;
  new.team_id := old.team_id;
  new.task_id := old.task_id;
  new.title := old.title;
  new.message := old.message;
  new.due_date := old.due_date;
  new.kind := old.kind;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists task_notifications_guard_update_trg on public.task_notifications;
create trigger task_notifications_guard_update_trg
  before update on public.task_notifications
  for each row execute function public.task_notifications_guard_update();

create or replace function public.tasks_notify_assignee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_due_label text;
begin
  if tg_op = 'UPDATE' and old.assignee_id is not null and old.assignee_id is distinct from new.assignee_id then
    delete from public.task_notifications
      where task_id = old.id and user_id = old.assignee_id;
  end if;

  if new.assignee_id is null then
    return new;
  end if;

  if tg_op = 'UPDATE'
     and old.assignee_id is not distinct from new.assignee_id
     and old.due_date is not distinct from new.due_date
     and old.title is not distinct from new.title then
    return new;
  end if;

  -- Replace unread task alerts for the same task so the student never sees an outdated due date
  delete from public.task_notifications
    where task_id = new.id and user_id = new.assignee_id and read_at is null;

  v_due_label := case
    when coalesce(new.due_date, '') = '' then 'غير محدد'
    else replace(left(new.due_date, 10), '-', '/')
  end;

  insert into public.task_notifications (
    id, user_id, team_id, task_id, title, message, due_date, kind, created_at
  ) values (
    'tnotif-' || gen_random_uuid()::text,
    new.assignee_id,
    new.team_id,
    new.id,
    case
      when tg_op = 'INSERT' then 'مهمة جديدة: ' || new.title
      else 'تحديث موعد تسليم: ' || new.title
    end,
    case
      when tg_op = 'INSERT' then 'تم إسناد مهمة «' || new.title || '» إليك. اليوم النهائي للتسليم: ' || v_due_label
      else 'تم تحديث بيانات مهمة «' || new.title || '». اليوم النهائي للتسليم: ' || v_due_label
    end,
    nullif(left(coalesce(new.due_date, ''), 10), ''),
    case when tg_op = 'INSERT' then 'task_created' else 'task_due_updated' end,
    now()
  );

  return new;
end;
$$;

drop trigger if exists tasks_notify_assignee_trg on public.tasks;
create trigger tasks_notify_assignee_trg
  after insert or update of due_date, title, assignee_id on public.tasks
  for each row execute function public.tasks_notify_assignee();

-- Realtime publication for the new tables
do $$
declare
  t text;
  live_tables text[] := array['registration_approvals', 'task_notifications'];
begin
  foreach t in array live_tables loop
    execute format('alter table public.%I replica identity full', t);
    if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end if;
  end loop;
end $$;
