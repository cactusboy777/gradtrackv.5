-- GradTrack v3 — Scope profiles_update_scoped to project doctors (equal for Doctor 1 & Doctor 2)
-- Non-project doctors can no longer modify student/leader profile rows via the API.

drop policy if exists profiles_update_scoped on public.profiles;
create policy profiles_update_scoped on public.profiles
  for update to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or (
      public.my_role() = 'doctor'
      and role::text in ('student', 'leader')
      and team_id is not null
      and public.is_project_doctor(team_id)
    )
    or (
      public.my_role() = 'leader'
      and role::text = 'student'
      and (team_id is null or team_id = public.my_team_id())
    )
  )
  with check (
    user_id = auth.uid()
    or public.is_admin()
    or (
      public.my_role() = 'doctor'
      and role::text in ('student', 'leader')
      and team_id is not null
      and public.is_project_doctor(team_id)
    )
    or (
      public.my_role() = 'leader'
      and role::text = 'student'
      and (team_id is null or team_id = public.my_team_id())
    )
  );
