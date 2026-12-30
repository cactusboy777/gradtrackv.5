-- GradTrack v3 — Step 1: Dual-doctor project linking + dual approval + project-scoped RLS
-- Idempotent. Never deletes or overwrites real accounts, teams, students, or approved registrations.

-- ============================================================================
-- 1. Link BOTH doctors to the team and the registration
-- ============================================================================

alter table public.teams
  add column if not exists second_doctor_id uuid references auth.users(id) on delete set null;
create index if not exists teams_second_doctor_idx on public.teams (second_doctor_id);

alter table public.registrations
  add column if not exists doctor1_id uuid references auth.users(id) on delete set null,
  add column if not exists doctor2_id uuid references auth.users(id) on delete set null;

-- Backfill existing real team's second doctor from the existing assistant_doctor_name
update public.teams t
set second_doctor_id = d.user_id
from public.registrations r, public.profiles d
where r.team_id = t.id
  and t.second_doctor_id is null
  and nullif(btrim(coalesce(r.assistant_doctor_name, '')), '') is not null
  and d.role::text = 'doctor'
  and lower(btrim(d.display_name)) = lower(btrim(r.assistant_doctor_name))
  and d.user_id <> coalesce(t.doctor_id, '00000000-0000-0000-0000-000000000000'::uuid);

update public.registrations r
set doctor1_id = coalesce(r.doctor1_id, t.doctor_id),
    doctor2_id = coalesce(r.doctor2_id, t.second_doctor_id),
    assistant_doctor_id = coalesce(nullif(btrim(coalesce(r.assistant_doctor_id, '')), ''), t.second_doctor_id::text)
from public.teams t
where t.id = r.team_id;

-- Correct signatures on already-approved registrations only (keeps status/date/students intact)
update public.registrations r
set doctor_signature_name = coalesce(d1.display_name, r.coordinator_name),
    reviewer_name = coalesce(d2.display_name, r.assistant_doctor_name),
    coordinator_name = coalesce(d1.display_name, r.coordinator_name),
    assistant_doctor_name = coalesce(d2.display_name, r.assistant_doctor_name)
from public.profiles d1, public.profiles d2
where r.status = 'approved'
  and r.doctor1_id = d1.user_id
  and r.doctor2_id = d2.user_id
  and (r.doctor_signature_name is distinct from d1.display_name
       or r.reviewer_name is distinct from d2.display_name
       or r.coordinator_name is distinct from d1.display_name
       or r.assistant_doctor_name is distinct from d2.display_name);

-- Allow 12 students + 2 doctors in a team chat (was 13 max)
create or replace function public.enforce_team_chat_member_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from public.team_chat_members cm
    where cm.team_id = new.team_id and cm.user_id <> new.user_id
  ) >= 14 then
    raise exception 'الحد الأقصى لأعضاء مجموعة الفريق هو 14 عضواً';
  end if;
  return new;
end;
$$;

-- Add both project doctors to team chat
insert into public.team_chat_members (team_id, user_id)
select t.id, t.doctor_id from public.teams t where t.doctor_id is not null
on conflict do nothing;
insert into public.team_chat_members (team_id, user_id)
select t.id, t.second_doctor_id from public.teams t where t.second_doctor_id is not null
on conflict do nothing;

-- ============================================================================
-- 2. Project-scoped doctor helper
-- ============================================================================

create or replace function public.is_project_doctor(p_team_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.teams t
    where t.id = p_team_id
      and (t.doctor_id = auth.uid() or t.second_doctor_id = auth.uid())
  );
$$;

revoke all on function public.is_project_doctor(text) from public;
grant execute on function public.is_project_doctor(text) to authenticated;

-- ============================================================================
-- 3. Dual approval table + validation/sync triggers
-- ============================================================================

create table if not exists public.registration_approvals (
  id text primary key,
  registration_id text not null references public.registrations(id) on delete cascade,
  team_id text not null references public.teams(id) on delete cascade,
  doctor_id uuid not null references auth.users(id) on delete cascade,
  doctor_slot text not null check (doctor_slot in ('first', 'second')),
  decision text not null check (decision in ('approved', 'rejected', 'needs_edit')),
  note text,
  created_at timestamptz not null default now(),
  unique (registration_id, doctor_id),
  unique (registration_id, doctor_slot)
);
create index if not exists registration_approvals_reg_idx on public.registration_approvals (registration_id);
create index if not exists registration_approvals_team_idx on public.registration_approvals (team_id);

alter table public.registration_approvals enable row level security;
drop policy if exists registration_approvals_select on public.registration_approvals;
drop policy if exists registration_approvals_insert on public.registration_approvals;
drop policy if exists registration_approvals_update on public.registration_approvals;
drop policy if exists registration_approvals_delete on public.registration_approvals;

create policy registration_approvals_select on public.registration_approvals
  for select to authenticated
  using (
    public.is_admin()
    or public.is_project_doctor(team_id)
    or public.my_team_id() = team_id
    or doctor_id = auth.uid()
  );
create policy registration_approvals_insert on public.registration_approvals
  for insert to authenticated
  with check (doctor_id = auth.uid() and public.my_role() = 'doctor');
create policy registration_approvals_update on public.registration_approvals
  for update to authenticated
  using (doctor_id = auth.uid())
  with check (doctor_id = auth.uid());
-- Votes are immutable once cast (no direct DELETE policy); cascades still work.

create or replace function public.registration_approvals_validate()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_expected uuid;
begin
  if new.doctor_id is distinct from auth.uid() then
    raise exception 'لا يمكن تسجيل قرار باسم دكتور آخر';
  end if;
  if coalesce(public.my_role(), '') <> 'doctor' then
    raise exception 'الموافقة الثنائية مخصصة لدكاترة المشروع فقط';
  end if;
  if new.decision = 'needs_edit' and nullif(btrim(coalesce(new.note, '')), '') is null then
    raise exception 'يرجى كتابة ملاحظة عند طلب التعديل';
  end if;

  select r.status,
         case when new.doctor_slot = 'first'
           then coalesce(r.doctor1_id, t.doctor_id)
           else coalesce(r.doctor2_id, t.second_doctor_id)
         end
  into v_status, v_expected
  from public.registrations r
  join public.teams t on t.id = r.team_id
  where r.id = new.registration_id and r.team_id = new.team_id;

  if v_status is null then
    raise exception 'الاستمارة أو الفريق غير موجودين';
  end if;
  if v_status <> 'pending' then
    raise exception 'تم حسم هذه الاستمارة بالفعل';
  end if;
  if v_expected is null or v_expected <> new.doctor_id then
    raise exception 'هذا الدكتور ليس أحد دكاترة هذا المشروع';
  end if;
  return new;
end;
$$;

drop trigger if exists registration_approvals_validate_trg on public.registration_approvals;
create trigger registration_approvals_validate_trg
  before insert or update on public.registration_approvals
  for each row execute function public.registration_approvals_validate();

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
    update public.registrations set
      status = case when v_blocked.decision = 'rejected' then 'rejected' else 'needs_edit' end,
      approved_at = null,
      doctor_signature_name = null,
      reviewer_name = null,
      review_note = nullif(btrim(coalesce(v_blocked.note, '')), '')
    where id = v_reg.id;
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

  if v_first.doctor_slot = 'first' and v_first.decision = 'approved'
     and v_second.doctor_slot = 'second' and v_second.decision = 'approved'
     and v_doc1 is not null and v_doc2 is not null and v_doc1 <> v_doc2 then
    v_today := (now() at time zone 'Africa/Cairo')::date::text;
    select display_name into v_doc1_name from public.profiles where user_id = v_doc1;
    select display_name into v_doc2_name from public.profiles where user_id = v_doc2;

    perform set_config('gradtrack.approval_sync', 'on', true);
    update public.registrations set
      status = 'approved',
      approved_at = v_today,
      doctor_signature_name = v_doc1_name,
      reviewer_name = v_doc2_name,
      coordinator_name = v_doc1_name,
      assistant_doctor_name = v_doc2_name,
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
  end if;
  return new;
end;
$$;

drop trigger if exists registration_approvals_sync_trg on public.registration_approvals;
create trigger registration_approvals_sync_trg
  after insert or update on public.registration_approvals
  for each row execute function public.registration_approvals_sync();

-- Guard: non-admin clients cannot finalize a registration or set signatures directly;
-- only the dual-approval sync trigger (via approval_sync flag) or an admin may do so.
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
  if (new.status is distinct from old.status and new.status in ('approved', 'rejected', 'needs_edit'))
     or new.doctor_signature_name is distinct from old.doctor_signature_name
     or new.reviewer_name is distinct from old.reviewer_name then
    raise exception 'يجب اعتماد الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_protect_dual_approval_trg on public.registrations;
create trigger registrations_protect_dual_approval_trg
  before update on public.registrations
  for each row execute function public.registrations_protect_dual_approval();

create or replace function public.requests_protect_dual_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin()
     or current_setting('gradtrack.request_sync', true) = 'on' then
    return new;
  end if;
  if old.request_type = 'registration' and old.status = 'pending'
     and new.status is distinct from old.status then
    raise exception 'يجب اعتماد طلبات الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
  end if;
  return new;
end;
$$;

drop trigger if exists requests_protect_dual_approval_trg on public.requests;
create trigger requests_protect_dual_approval_trg
  before update on public.requests
  for each row execute function public.requests_protect_dual_approval();

-- ============================================================================
-- 4. Project-scoped RLS: only project doctors (+ admin) get team-doctor powers
-- ============================================================================

drop policy if exists teams_select on public.teams;
create policy teams_select on public.teams
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(id) or public.my_team_id() = id or public.is_team_leader(id));

drop policy if exists teams_insert on public.teams;
create policy teams_insert on public.teams
  for insert to authenticated
  with check (public.is_admin() or public.my_role() = 'leader' or leader_id = auth.uid());

drop policy if exists teams_update on public.teams;
create policy teams_update on public.teams
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(id) or public.is_team_leader(id))
  with check (public.is_admin() or public.is_project_doctor(id) or public.is_team_leader(id));

drop policy if exists team_chat_members_select on public.team_chat_members;
create policy team_chat_members_select on public.team_chat_members
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_chat_member(team_id) or public.my_team_id() = team_id);

drop policy if exists team_chat_members_insert on public.team_chat_members;
create policy team_chat_members_insert on public.team_chat_members
  for insert to authenticated
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id)
              or (user_id = auth.uid() and public.is_team_member(team_id)));

drop policy if exists team_chat_members_delete on public.team_chat_members;
create policy team_chat_members_delete on public.team_chat_members
  for delete to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id) or user_id = auth.uid());

drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id or assignee_id = auth.uid());

drop policy if exists tasks_insert on public.tasks;
create policy tasks_insert on public.tasks
  for insert to authenticated
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id));

drop policy if exists tasks_update on public.tasks;
create policy tasks_update on public.tasks
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id) or assignee_id = auth.uid())
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id) or assignee_id = auth.uid());

drop policy if exists tasks_delete on public.tasks;
create policy tasks_delete on public.tasks
  for delete to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id));

drop policy if exists submissions_select on public.submissions;
create policy submissions_select on public.submissions
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id or submitter_id = auth.uid());

drop policy if exists submissions_insert on public.submissions;
create policy submissions_insert on public.submissions
  for insert to authenticated
  with check (submitter_id = auth.uid()
              and (public.is_admin() or public.my_team_id() = team_id or public.is_project_doctor(team_id)));

drop policy if exists submissions_update on public.submissions;
create policy submissions_update on public.submissions
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id))
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_leader(team_id));

drop policy if exists notifications_select on public.notifications;
create policy notifications_select on public.notifications
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id or submitter_id = auth.uid());

drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications
  for insert to authenticated
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id);

drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id)
  with check (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id);

drop policy if exists notifications_delete on public.notifications;
create policy notifications_delete on public.notifications
  for delete to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id);

drop policy if exists meetings_select on public.meetings;
create policy meetings_select on public.meetings
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id or public.is_team_chat_member(team_id));

drop policy if exists meetings_insert on public.meetings;
create policy meetings_insert on public.meetings
  for insert to authenticated
  with check (public.is_admin() or public.is_project_doctor(team_id)
              or (public.my_team_id() = team_id and created_by_id = auth.uid()));

drop policy if exists meetings_update on public.meetings;
create policy meetings_update on public.meetings
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id)
         or (public.my_team_id() = team_id and created_by_id = auth.uid()))
  with check (public.is_admin() or public.is_project_doctor(team_id)
              or (public.my_team_id() = team_id and created_by_id = auth.uid()));

drop policy if exists meetings_delete on public.meetings;
create policy meetings_delete on public.meetings
  for delete to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id));

drop policy if exists feedbacks_select on public.feedbacks;
create policy feedbacks_select on public.feedbacks
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id or author_id = auth.uid());

drop policy if exists feedbacks_insert on public.feedbacks;
create policy feedbacks_insert on public.feedbacks
  for insert to authenticated
  with check (author_id = auth.uid()
              and (public.is_admin() or public.is_project_doctor(team_id) or public.my_team_id() = team_id));

drop policy if exists feedbacks_update on public.feedbacks;
create policy feedbacks_update on public.feedbacks
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or author_id = auth.uid())
  with check (public.is_admin() or public.is_project_doctor(team_id) or author_id = auth.uid());

drop policy if exists feedbacks_delete on public.feedbacks;
create policy feedbacks_delete on public.feedbacks
  for delete to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id));

drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_chat_member(team_id) or public.my_team_id() = team_id);

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert on public.chat_messages
  for insert to authenticated
  with check (sender_id = auth.uid()
              and (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_chat_member(team_id) or public.my_team_id() = team_id));

drop policy if exists requests_select on public.requests;
create policy requests_select on public.requests
  for select to authenticated
  using (public.is_admin() or (team_id is not null and public.is_project_doctor(team_id))
         or student_id = auth.uid() or (team_id is not null and public.my_team_id() = team_id));

drop policy if exists requests_insert on public.requests;
create policy requests_insert on public.requests
  for insert to authenticated
  with check (public.is_admin() or (team_id is not null and public.is_project_doctor(team_id))
              or student_id = auth.uid() or (team_id is not null and public.my_team_id() = team_id));

drop policy if exists requests_update on public.requests;
create policy requests_update on public.requests
  for update to authenticated
  using (public.is_admin() or (team_id is not null and public.is_project_doctor(team_id))
         or student_id = auth.uid() or (team_id is not null and public.is_team_leader(team_id)))
  with check (public.is_admin() or (team_id is not null and public.is_project_doctor(team_id))
              or student_id = auth.uid() or (team_id is not null and public.is_team_leader(team_id)));

drop policy if exists registrations_select on public.registrations;
create policy registrations_select on public.registrations
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id)
         or public.my_team_id() = team_id or leader_id = auth.uid()
         or assistant_doctor_id = auth.uid()::text);

drop policy if exists registrations_insert on public.registrations;
create policy registrations_insert on public.registrations
  for insert to authenticated
  with check (public.is_admin() or leader_id = auth.uid() or public.is_team_leader(team_id));

drop policy if exists registrations_update on public.registrations;
create policy registrations_update on public.registrations
  for update to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or leader_id = auth.uid() or public.is_team_leader(team_id))
  with check (public.is_admin() or public.is_project_doctor(team_id) or leader_id = auth.uid() or public.is_team_leader(team_id));

drop policy if exists login_notices_select on public.login_notices;
create policy login_notices_select on public.login_notices
  for select to authenticated using (public.is_admin() or user_id = auth.uid());

drop policy if exists login_notices_insert on public.login_notices;
create policy login_notices_insert on public.login_notices
  for insert to authenticated with check (public.is_admin() or public.my_role() in ('doctor', 'leader'));

drop policy if exists membership_history_select on public.membership_history;
create policy membership_history_select on public.membership_history
  for select to authenticated
  using (public.is_admin() or (team_id is not null and public.is_project_doctor(team_id))
         or user_id = auth.uid() or (team_id is not null and public.my_team_id() = team_id));

drop policy if exists data_conflicts_select on public.data_conflicts;
create policy data_conflicts_select on public.data_conflicts
  for select to authenticated using (public.is_admin());

drop policy if exists leader_notices_select on public.leader_notices;
create policy leader_notices_select on public.leader_notices
  for select to authenticated
  using (public.is_admin() or public.is_team_leader(team_id) or auth.uid()::text = any(read_by_ids));
