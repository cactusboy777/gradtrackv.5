-- 007_chat_message_edit_window.sql
-- Adds 1-hour edit window for chat message sender (text only). Safe/idempotent.

alter table public.chat_messages add column if not exists created_at timestamptz;
alter table public.chat_messages add column if not exists edited_at timestamptz;

update public.chat_messages
set created_at = now() - interval '2 hours'
where created_at is null;

alter table public.chat_messages alter column created_at set default now();
alter table public.chat_messages alter column created_at set not null;

create or replace function public.chat_messages_protect_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- no-op/metadata sync updates: allow without touching edited_at
  if new.text is not distinct from old.text then
    return new;
  end if;

  if new.sender_id is distinct from old.sender_id
     or new.team_id is distinct from old.team_id
     or new.sender_name is distinct from old.sender_name
     or new.sender_role is distinct from old.sender_role
     or new.timestamp is distinct from old.timestamp
     or new.created_at is distinct from old.created_at
     or new.message_type is distinct from old.message_type
     or new.attachment_path is distinct from old.attachment_path
     or new.attachment_name is distinct from old.attachment_name
     or new.attachment_mime is distinct from old.attachment_mime
     or new.attachment_size is distinct from old.attachment_size
     or new.audio_duration_sec is distinct from old.audio_duration_sec
  then
    raise exception 'مسموح بتعديل نص الرسالة فقط';
  end if;
  if old.sender_id is distinct from auth.uid() then
    raise exception 'يمكن تعديل رسالتك أنت فقط';
  end if;
  if old.created_at is null or old.created_at <= now() - interval '1 hour' then
    raise exception 'انتهت مهلة تعديل الرسالة (ساعة واحدة)';
  end if;
  new.edited_at = now();
  return new;
end;
$$;

drop trigger if exists chat_messages_protect_edit on public.chat_messages;
create trigger chat_messages_protect_edit
  before update on public.chat_messages
  for each row execute function public.chat_messages_protect_edit();

drop policy if exists chat_messages_update on public.chat_messages;
create policy chat_messages_update on public.chat_messages
  for update to authenticated
  using (sender_id = auth.uid())
  with check (sender_id = auth.uid());
