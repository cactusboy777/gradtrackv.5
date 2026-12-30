-- ============================================================================
-- Keep dual-approval votes and signatures consistent on leader resubmission:
-- 1) Non-admin (non-leader) users can NEVER change registration status or
--    signatures directly (only the dual-vote trigger or admin can).
-- 2) Leader resubmission / form edit into 'pending' atomically clears signatures
--    and approved_at (even when the client omits signature columns in upsert).
-- 3) Votes are cleared on the same resubmission conditions, never during vote
--    trigger partial-signature updates (gradtrack.approval_sync = 'on').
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

  -- Project doctors and other non-admins cannot write status/signatures directly
  if not (public.is_team_leader(new.team_id) or new.leader_id = auth.uid()) then
    if new.status is distinct from old.status
       or new.doctor_signature_name is distinct from old.doctor_signature_name
       or new.reviewer_name is distinct from old.reviewer_name then
      raise exception 'يجب اعتماد الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
    end if;
    return new;
  end if;

  -- Leader: can never move status to approved/rejected/needs_edit directly
  if new.status is distinct from old.status and new.status <> 'pending' then
    raise exception 'يجب اعتماد الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
  end if;

  if new.status = 'pending' then
    new.approved_at := null;
    if old.status is distinct from new.status
       or old.students is distinct from new.students
       or old.project_name is distinct from new.project_name
       or old.doctor1_id is distinct from new.doctor1_id
       or old.doctor2_id is distinct from new.doctor2_id then
      new.doctor_signature_name := null;
      new.reviewer_name := null;
    elsif new.doctor_signature_name is distinct from old.doctor_signature_name
       or new.reviewer_name is distinct from old.reviewer_name then
      raise exception 'يجب اعتماد الاستمارة عبر موافقة الدكتورين (موافقة ثنائية)';
    end if;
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
  if current_setting('gradtrack.approval_sync', true) = 'on' then
    return new;
  end if;

  if new.status = 'pending' and (
    old.status is distinct from new.status
    or old.students is distinct from new.students
    or old.project_name is distinct from new.project_name
    or old.doctor1_id is distinct from new.doctor1_id
    or old.doctor2_id is distinct from new.doctor2_id
  ) then
    delete from public.registration_approvals where registration_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists registrations_clear_approvals_on_resubmit_trg on public.registrations;

create trigger registrations_clear_approvals_on_resubmit_trg
  after update on public.registrations
  for each row
  when (new.status = 'pending')
  execute function public.registrations_clear_approvals_on_resubmit();
