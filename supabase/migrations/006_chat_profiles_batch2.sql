-- Batch 2: chat reactions/files/audio/polls/delete/avatar + personal profiles
-- Safe/idempotent. No demo data. No secrets.

-- ---------------------------------------------------------------------------
-- 1) Extend chat_messages for attachments/audio/polls
-- ---------------------------------------------------------------------------
alter table public.chat_messages
  add column if not exists message_type text not null default 'text',
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size bigint,
  add column if not exists audio_duration_sec integer;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'chat_messages_message_type_check' and conrelid = 'public.chat_messages'::regclass
  ) then
    alter table public.chat_messages
      add constraint chat_messages_message_type_check
      check (message_type in ('text', 'file', 'audio', 'poll'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2) Team chat avatar
-- ---------------------------------------------------------------------------
alter table public.teams add column if not exists chat_image_path text;

-- ---------------------------------------------------------------------------
-- 3) Profile public fields
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles add column if not exists bio text;

-- ---------------------------------------------------------------------------
-- 4) Private profile data (phone) - owner/admin only via RLS
-- ---------------------------------------------------------------------------
create table if not exists public.profile_private (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  updated_at timestamptz not null default now()
);

alter table public.profile_private enable row level security;

drop policy if exists profile_private_select on public.profile_private;
create policy profile_private_select on public.profile_private
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists profile_private_insert on public.profile_private;
create policy profile_private_insert on public.profile_private
  for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists profile_private_update on public.profile_private;
create policy profile_private_update on public.profile_private
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists profile_private_delete on public.profile_private;
create policy profile_private_delete on public.profile_private
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 5) Chat reactions
-- ---------------------------------------------------------------------------
create table if not exists public.chat_message_reactions (
  id text primary key,
  message_id text not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (message_id, user_id, emoji)
);

create index if not exists chat_message_reactions_message_id_idx on public.chat_message_reactions(message_id);
create index if not exists chat_message_reactions_user_id_idx on public.chat_message_reactions(user_id);

alter table public.chat_message_reactions enable row level security;

drop policy if exists chat_message_reactions_select on public.chat_message_reactions;
create policy chat_message_reactions_select on public.chat_message_reactions
  for select to authenticated
  using (
    exists (
      select 1 from public.chat_messages m
      where m.id = chat_message_reactions.message_id
        and (public.is_admin() or public.is_project_doctor(m.team_id) or public.is_team_chat_member(m.team_id) or public.my_team_id() = m.team_id)
    )
  );

drop policy if exists chat_message_reactions_insert on public.chat_message_reactions;
create policy chat_message_reactions_insert on public.chat_message_reactions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.chat_messages m
      where m.id = chat_message_reactions.message_id
        and (public.is_admin() or public.is_project_doctor(m.team_id) or public.is_team_chat_member(m.team_id) or public.my_team_id() = m.team_id)
    )
  );

drop policy if exists chat_message_reactions_delete on public.chat_message_reactions;
create policy chat_message_reactions_delete on public.chat_message_reactions
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 6) Polls
-- ---------------------------------------------------------------------------
create table if not exists public.chat_polls (
  id text primary key,
  message_id text not null unique references public.chat_messages(id) on delete cascade,
  team_id text not null references public.teams(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  is_multiple boolean not null default false,
  is_closed boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists chat_polls_team_id_idx on public.chat_polls(team_id);

alter table public.chat_polls enable row level security;

drop policy if exists chat_polls_select on public.chat_polls;
create policy chat_polls_select on public.chat_polls
  for select to authenticated
  using (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_chat_member(team_id) or public.my_team_id() = team_id);

drop policy if exists chat_polls_insert on public.chat_polls;
create policy chat_polls_insert on public.chat_polls
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and (public.is_admin() or public.is_project_doctor(team_id) or public.is_team_chat_member(team_id) or public.my_team_id() = team_id)
  );

drop policy if exists chat_polls_update on public.chat_polls;
create policy chat_polls_update on public.chat_polls
  for update to authenticated
  using (public.is_admin() or created_by = auth.uid() or public.is_project_doctor(team_id) or public.is_team_leader(team_id))
  with check (public.is_admin() or created_by = auth.uid() or public.is_project_doctor(team_id) or public.is_team_leader(team_id));

drop policy if exists chat_polls_delete on public.chat_polls;
create policy chat_polls_delete on public.chat_polls
  for delete to authenticated
  using (public.is_admin() or created_by = auth.uid() or public.is_project_doctor(team_id));

-- ---------------------------------------------------------------------------
-- 7) Poll votes
-- ---------------------------------------------------------------------------
create table if not exists public.chat_poll_votes (
  id text primary key,
  poll_id text not null references public.chat_polls(id) on delete cascade,
  option_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (poll_id, option_id, user_id)
);

create index if not exists chat_poll_votes_poll_id_idx on public.chat_poll_votes(poll_id);
create index if not exists chat_poll_votes_user_id_idx on public.chat_poll_votes(user_id);

alter table public.chat_poll_votes enable row level security;

-- single-choice & closed-poll guard
create or replace function public.chat_poll_votes_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_poll public.chat_polls%rowtype;
begin
  select * into v_poll from public.chat_polls where id = new.poll_id;
  if not found then
    raise exception 'الاستطلاع غير موجود';
  end if;
  if v_poll.is_closed then
    raise exception 'هذا الاستطلاع مغلق';
  end if;
  if not v_poll.is_multiple then
    if exists (
      select 1 from public.chat_poll_votes v
      where v.poll_id = new.poll_id and v.user_id = new.user_id and v.id <> coalesce(new.id, '')
    ) then
      raise exception 'يمكنك اختيار إجابة واحدة فقط في هذا الاستطلاع';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists chat_poll_votes_guard_trg on public.chat_poll_votes;
create trigger chat_poll_votes_guard_trg
  before insert or update on public.chat_poll_votes
  for each row execute function public.chat_poll_votes_guard();

drop policy if exists chat_poll_votes_select on public.chat_poll_votes;
create policy chat_poll_votes_select on public.chat_poll_votes
  for select to authenticated
  using (
    exists (
      select 1 from public.chat_polls p
      where p.id = chat_poll_votes.poll_id
        and (public.is_admin() or public.is_project_doctor(p.team_id) or public.is_team_chat_member(p.team_id) or public.my_team_id() = p.team_id)
    )
  );

drop policy if exists chat_poll_votes_insert on public.chat_poll_votes;
create policy chat_poll_votes_insert on public.chat_poll_votes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.chat_polls p
      where p.id = chat_poll_votes.poll_id
        and (public.is_admin() or public.is_project_doctor(p.team_id) or public.is_team_chat_member(p.team_id) or public.my_team_id() = p.team_id)
    )
  );

drop policy if exists chat_poll_votes_delete on public.chat_poll_votes;
create policy chat_poll_votes_delete on public.chat_poll_votes
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 8) Chat message delete policy: own message OR admin OR project doctor
-- ---------------------------------------------------------------------------
drop policy if exists chat_messages_delete on public.chat_messages;
create policy chat_messages_delete on public.chat_messages
  for delete to authenticated
  using (public.is_admin() or sender_id = auth.uid() or public.is_project_doctor(team_id));

-- keep insert policy as-is (already team scoped)
-- ---------------------------------------------------------------------------
-- 9) Storage buckets (private)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('avatars', 'avatars', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;

insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-attachments', 'chat-attachments', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

-- avatars bucket policies
 drop policy if exists avatars_storage_select on storage.objects;
 drop policy if exists avatars_storage_insert on storage.objects;
 drop policy if exists avatars_storage_update on storage.objects;
 drop policy if exists avatars_storage_delete on storage.objects;

create policy avatars_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and auth.uid() is not null);

create policy avatars_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and (
      public.is_admin()
      or (storage.foldername(name))[1] = 'profiles' and (storage.foldername(name))[2] = auth.uid()::text
      or (
        (storage.foldername(name))[1] = 'teams'
        and (
          public.is_project_doctor((storage.foldername(name))[2])
          or public.is_team_leader((storage.foldername(name))[2])
        )
      )
    )
  );

create policy avatars_storage_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (
      public.is_admin()
      or ((storage.foldername(name))[1] = 'profiles' and (storage.foldername(name))[2] = auth.uid()::text)
      or ((storage.foldername(name))[1] = 'teams' and (public.is_project_doctor((storage.foldername(name))[2]) or public.is_team_leader((storage.foldername(name))[2])))
    )
  )
  with check (
    bucket_id = 'avatars'
    and (
      public.is_admin()
      or ((storage.foldername(name))[1] = 'profiles' and (storage.foldername(name))[2] = auth.uid()::text)
      or ((storage.foldername(name))[1] = 'teams' and (public.is_project_doctor((storage.foldername(name))[2]) or public.is_team_leader((storage.foldername(name))[2])))
    )
  );

create policy avatars_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (
      public.is_admin()
      or ((storage.foldername(name))[1] = 'profiles' and (storage.foldername(name))[2] = auth.uid()::text)
      or ((storage.foldername(name))[1] = 'teams' and (public.is_project_doctor((storage.foldername(name))[2]) or public.is_team_leader((storage.foldername(name))[2])))
    )
  );

-- chat-attachments bucket policies (path: teams/{teamId}/...)
 drop policy if exists chat_attachments_storage_select on storage.objects;
 drop policy if exists chat_attachments_storage_insert on storage.objects;
 drop policy if exists chat_attachments_storage_delete on storage.objects;

create policy chat_attachments_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
      or public.is_project_doctor((storage.foldername(name))[2])
      or public.is_team_chat_member((storage.foldername(name))[2])
      or public.my_team_id() = (storage.foldername(name))[2]
    )
  );

create policy chat_attachments_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-attachments'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = 'teams'
    and (
      public.is_admin()
      or public.is_project_doctor((storage.foldername(name))[2])
      or public.is_team_chat_member((storage.foldername(name))[2])
      or public.my_team_id() = (storage.foldername(name))[2]
    )
  );

create policy chat_attachments_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-attachments'
    and (
      public.is_admin()
      or public.is_project_doctor((storage.foldername(name))[2])
      or owner = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 10) Realtime publication
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_message_reactions') then
    alter publication supabase_realtime add table public.chat_message_reactions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_polls') then
    alter publication supabase_realtime add table public.chat_polls;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_poll_votes') then
    alter publication supabase_realtime add table public.chat_poll_votes;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profile_private') then
    alter publication supabase_realtime add table public.profile_private;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 11) Protect avatar/bio: only owner (or admin) can change them
-- ---------------------------------------------------------------------------
create or replace function public.profiles_protect_self_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if (new.avatar_path is distinct from old.avatar_path or new.bio is distinct from old.bio)
     and new.user_id is distinct from auth.uid() then
    raise exception 'لا يمكن تعديل الصورة الشخصية أو النبذة إلا لصاحب الحساب';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_self_fields on public.profiles;
create trigger profiles_protect_self_fields
  before update on public.profiles
  for each row execute function public.profiles_protect_self_fields();
