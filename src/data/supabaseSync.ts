import { supabase } from '../utils/supabaseClient';
import {
  AppStateDiff,
  DbRow,
  EntityDiff,
  RawTableData,
  assembleAppState,
  mapAuditLogToRow,
  mapChatMessageToRow,
  mapChatPollToRow,
  mapChatPollVoteToRow,
  mapChatReactionToRow,
  mapDataConflictToRow,
  mapFeedbackToRow,
  mapLeaderNoticeToRow,
  mapLoginNoticeToRow,
  mapMeetingToRow,
  mapMembershipHistoryToRow,
  mapNotificationToRow,
  mapProfilePrivateToRow,
  mapRegistrationToRow,
  mapRequestToRow,
  mapSubmissionToRow,
  mapTaskToRow,
  mapTeamToRow,
  mapUserNotificationToRow,
  mapUserToProfileRow,
  splitEntityUpserts,
} from './supabaseMappers';
import type { AppState } from './projectStore';

export const SUBMISSIONS_BUCKET = 'submissions';
export const AVATARS_BUCKET = 'avatars';
export const CHAT_ATTACHMENTS_BUCKET = 'chat-attachments';
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_CHAT_FILE_BYTES = 20 * 1024 * 1024; // 20 MB
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export const LIVE_SYNC_TABLES = [
  'profiles',
  'role_permissions',
  'teams',
  'team_chat_members',
  'tasks',
  'submissions',
  'notifications',
  'task_notifications',
  'meetings',
  'feedbacks',
  'chat_messages',
  'chat_message_reactions',
  'chat_polls',
  'chat_poll_votes',
  'profile_private',
  'requests',
  'registrations',
  'registration_approvals',
  'login_notices',
  'leader_notices',
  'membership_history',
] as const;

async function fetchAllRows(
  table: string,
  order: { column: string; ascending: boolean }
): Promise<DbRow[]> {
  const PAGE_SIZE = 1000;
  const all: DbRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(order.column, { ascending: order.ascending })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      throw new Error(`تعذر تحميل البيانات من جدول ${table}: ${error.message}`);
    }
    const rows = (data ?? []) as DbRow[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
}

export async function fetchRawTableData(): Promise<RawTableData> {
  const [
    rolePermissions,
    profiles,
    teams,
    teamChatMembers,
    tasks,
    submissions,
    notifications,
    userNotifications,
    meetings,
    feedbacks,
    chatMessages,
    chatReactions,
    chatPolls,
    chatPollVotes,
    profilePrivate,
    requests,
    registrations,
    registrationApprovals,
    loginNotices,
    membershipHistory,
    dataConflicts,
    leaderNotices,
    auditLogs,
  ] = await Promise.all([
    fetchAllRows('role_permissions', { column: 'role', ascending: true }),
    fetchAllRows('profiles', { column: 'created_at', ascending: true }),
    fetchAllRows('teams', { column: 'seq', ascending: true }),
    fetchAllRows('team_chat_members', { column: 'user_id', ascending: true }),
    fetchAllRows('tasks', { column: 'seq', ascending: false }),
    fetchAllRows('submissions', { column: 'seq', ascending: false }),
    fetchAllRows('notifications', { column: 'seq', ascending: false }),
    fetchAllRows('task_notifications', { column: 'created_at', ascending: false }),
    fetchAllRows('meetings', { column: 'seq', ascending: false }),
    fetchAllRows('feedbacks', { column: 'seq', ascending: false }),
    fetchAllRows('chat_messages', { column: 'seq', ascending: true }),
    fetchAllRows('chat_message_reactions', { column: 'created_at', ascending: true }),
    fetchAllRows('chat_polls', { column: 'created_at', ascending: true }),
    fetchAllRows('chat_poll_votes', { column: 'created_at', ascending: true }),
    fetchAllRows('profile_private', { column: 'user_id', ascending: true }),
    fetchAllRows('requests', { column: 'seq', ascending: false }),
    fetchAllRows('registrations', { column: 'seq', ascending: false }),
    fetchAllRows('registration_approvals', { column: 'created_at', ascending: false }),
    fetchAllRows('login_notices', { column: 'seq', ascending: false }),
    fetchAllRows('membership_history', { column: 'seq', ascending: false }),
    fetchAllRows('data_conflicts', { column: 'seq', ascending: false }),
    fetchAllRows('leader_notices', { column: 'seq', ascending: false }),
    fetchAllRows('audit_logs', { column: 'seq', ascending: false }),
  ]);

  return {
    rolePermissions,
    profiles,
    teams,
    teamChatMembers,
    tasks,
    submissions,
    notifications,
    userNotifications,
    meetings,
    feedbacks,
    chatMessages,
    chatReactions,
    chatPolls,
    chatPollVotes,
    profilePrivate,
    requests,
    registrations,
    registrationApprovals,
    loginNotices,
    membershipHistory,
    dataConflicts,
    leaderNotices,
    auditLogs,
  };
}

export async function loadAppStateFromSupabase(currentUserId: string | null): Promise<AppState> {
  const raw = await fetchRawTableData();
  return assembleAppState(raw, currentUserId);
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function upsertRows(
  table: string,
  rows: DbRow[],
  onConflict = 'id',
  ignoreDuplicates = false
): Promise<void> {
  for (const part of chunk(rows, 200)) {
    const { error } = await supabase
      .from(table)
      .upsert(part, { onConflict, ignoreDuplicates });
    if (error) {
      throw new Error(`حفظ البيانات في ${table} فشل: ${error.message}`);
    }
  }
}

async function updateRowsById(
  table: string,
  rows: DbRow[],
  idColumn = 'id'
): Promise<void> {
  // Bounded parallel UPDATEs: UPDATE RLS policies apply (never INSERT WITH CHECK)
  for (const part of chunk(rows, 25)) {
    await Promise.all(
      part.map(async (row) => {
        const key = row[idColumn];
        const payload: DbRow = { ...row };
        delete payload[idColumn];
        const { error } = await supabase.from(table).update(payload).eq(idColumn, key);
        if (error) {
          throw new Error(`تحديث البيانات في ${table} فشل: ${error.message}`);
        }
      })
    );
  }
}

async function deleteByIds(table: string, ids: string[]): Promise<void> {
  for (const part of chunk(ids, 150)) {
    if (part.length === 0) continue;
    const { error } = await supabase.from(table).delete().in('id', part);
    if (error) {
      throw new Error(`حذف البيانات من ${table} فشل: ${error.message}`);
    }
  }
}

async function persistEntityCollection<T extends { id: string }>(
  table: string,
  diff: EntityDiff<T>,
  toRow: (item: T) => DbRow,
  onConflict = 'id'
): Promise<void> {
  const { insertRows, updateRows } = splitEntityUpserts(diff, toRow);
  const idColumn = onConflict.includes(',') ? 'id' : onConflict;
  if (insertRows.length > 0) {
    await upsertRows(table, insertRows, onConflict);
  }
  if (updateRows.length > 0) {
    await updateRowsById(table, updateRows, idColumn);
  }
  if (diff.deletes.length > 0) {
    await deleteByIds(table, diff.deletes);
  }
}

async function bestEffort(label: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (err) {
    console.warn(`[Supabase] non-critical write skipped (${label}):`, err);
  }
}

export async function applyAppStateDiffToSupabase(
  diff: AppStateDiff,
  options?: { isAdmin?: boolean; currentUserId?: string }
): Promise<void> {
  const isAdmin = Boolean(options?.isAdmin);
  // 1) Role permissions (admin only)
  if (diff.rolePermissionUpserts.length > 0) {
    await upsertRows(
      'role_permissions',
      diff.rolePermissionUpserts.map((r) => ({ role: r.role, permissions: r.permissions })),
      'role'
    );
  }

  // 2) Teams before profiles so any team references exist first
  if (diff.teams.upserts.length > 0) {
    await upsertRows('teams', diff.teams.upserts.map(mapTeamToRow), 'id');
  }

  // 3) Profiles (existing rows are updated only; creation happens via Auth trigger / Edge Function)
  // Update the actor's own profile first so my_team_id() reflects their current team for RLS checks.
  const orderedUserUpserts = options?.currentUserId
    ? [...diff.users.upserts].sort((a, b) =>
        a.id === options.currentUserId ? -1 : b.id === options.currentUserId ? 1 : 0
      )
    : diff.users.upserts;
  for (const user of orderedUserUpserts) {
    const { error } = await supabase
      .from('profiles')
      .update(mapUserToProfileRow(user))
      .eq('user_id', user.id);
    if (error) {
      throw new Error(`تحديث بيانات المستخدم فشل: ${error.message}`);
    }
  }

  // 4) Chat membership (remove first, then add so max-13 trigger never trips on swaps)

  for (const tm of diff.teamMembers) {
    if (tm.toRemove.length > 0) {
      for (const part of chunk(tm.toRemove, 150)) {
        const { error } = await supabase
          .from('team_chat_members')
          .delete()
          .eq('team_id', tm.teamId)
          .in('user_id', part);
        if (error) {
          throw new Error(`تحديث أعضاء المحادثة فشل: ${error.message}`);
        }
      }
    }
    if (tm.toAdd.length > 0) {
      for (const part of chunk(tm.toAdd, 150)) {
        const rows = part.map((userId) => ({ team_id: tm.teamId, user_id: userId }));
        await upsertRows('team_chat_members', rows, 'team_id,user_id', true);
      }
    }
  }

  // 4) Core domain upserts
  await persistEntityCollection(
    'registrations',
    diff.registrations,
    (reg) => {
      const row = mapRegistrationToRow(reg);
      if (!isAdmin) {
        // Signatures are written ONLY by the dual-approval DB trigger (never by clients)
        delete row.doctor_signature_name;
        delete row.reviewer_name;
        if (reg.status === 'pending') {
          row.approved_at = null;
        } else {
          delete row.status;
          delete row.approved_at;
        }
      }
      return row;
    }
  );
  await persistEntityCollection('tasks', diff.tasks, mapTaskToRow);
  await persistEntityCollection('submissions', diff.submissions, mapSubmissionToRow);
  await persistEntityCollection('notifications', diff.notifications, mapNotificationToRow);
  await persistEntityCollection('meetings', diff.meetings, mapMeetingToRow);
  await persistEntityCollection('feedbacks', diff.feedbacks, mapFeedbackToRow);
  await persistEntityCollection('chat_messages', diff.chatMessages, mapChatMessageToRow);
  await persistEntityCollection('chat_message_reactions', diff.chatReactions, mapChatReactionToRow);
  await persistEntityCollection('chat_polls', diff.chatPolls, mapChatPollToRow);
  await persistEntityCollection('chat_poll_votes', diff.chatPollVotes, mapChatPollVoteToRow);
  await bestEffort('profile_private', async () => {
    const insertIds = new Set((diff.profilePrivate.inserts ?? []).map((x) => x.userId));
    const insertRows: DbRow[] = [];
    const updateRows: DbRow[] = [];
    for (const item of diff.profilePrivate.upserts) {
      const row = mapProfilePrivateToRow(item);
      if (insertIds.has(item.userId)) insertRows.push(row);
      else updateRows.push(row);
    }
    if (insertRows.length > 0) await upsertRows('profile_private', insertRows, 'user_id');
    if (updateRows.length > 0) await updateRowsById('profile_private', updateRows, 'user_id');
    for (const part of chunk(diff.profilePrivate.deletes, 150)) {
      if (part.length === 0) continue;
      const { error } = await supabase.from('profile_private').delete().in('user_id', part);
      if (error) throw new Error(`حذف بيانات الاتصال فشل: ${error.message}`);
    }
  });
  await persistEntityCollection('requests', diff.requests, (req) => {
    const row = mapRequestToRow(req);
    if (!isAdmin && row.request_type === 'registration' && req.status !== 'pending') {
      delete row.status;
      delete row.review_note;
    }
    return row;
  });

  // Votes are written ONLY via submitRegistrationVoteToSupabase and cleared by DB triggers on resubmit

  // Per-user task notifications: clients can only mark them read/unread (update, not upsert)
  for (const n of diff.userNotifications.upserts) {
    const row = mapUserNotificationToRow(n);
    const { error } = await supabase
      .from('task_notifications')
      .update({ read_at: row.read_at })
      .eq('id', n.id);
    if (error) {
      throw new Error(`تحديث حالة إشعار المهمة فشل: ${error.message}`);
    }
  }
  await persistEntityCollection('login_notices', diff.loginNotices, mapLoginNoticeToRow);
  await persistEntityCollection('leader_notices', diff.leaderNotices, mapLeaderNoticeToRow);
  await persistEntityCollection('membership_history', diff.membershipHistory, mapMembershipHistoryToRow);

  // 5) Audit & conflict records are best-effort so metadata never blocks a saved action
  await bestEffort('data_conflicts', async () => {
    if (diff.dataConflicts.upserts.length > 0) {
      await upsertRows('data_conflicts', diff.dataConflicts.upserts.map(mapDataConflictToRow), 'id');
    }
    if (diff.dataConflicts.deletes.length > 0) {
      await deleteByIds('data_conflicts', diff.dataConflicts.deletes);
    }
  });
  await bestEffort('audit_logs', async () => {
    if (diff.auditLogs.upserts.length > 0) {
      await upsertRows('audit_logs', diff.auditLogs.upserts.map(mapAuditLogToRow), 'id', true);
    }
  });

  // 6) Team deletions last (child rows were already deleted by persistEntityCollection)
  await deleteByIds('teams', diff.teams.deletes);
}

// ---------------------------------------------------------------------------
// Storage helpers (private bucket + signed URLs)
// ---------------------------------------------------------------------------

export function buildSubmissionStoragePath(teamId: string, submissionId: string, fileName: string): string {
  const extRaw = fileName.includes('.') ? fileName.split('.').pop() ?? '' : '';
  const ext = extRaw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toLowerCase() || 'bin';
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return `${teamId}/${submissionId}/${rand}.${ext}`;
}

export async function uploadSubmissionFile(
  teamId: string,
  submissionId: string,
  file: File
): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('حجم الملف كبير جداً. الحد الأقصى المسموح به 50 ميجابايت.');
  }
  const path = buildSubmissionStoragePath(teamId, submissionId, file.name);
  const { error } = await supabase.storage.from(SUBMISSIONS_BUCKET).upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
    cacheControl: '3600',
  });
  if (error) {
    throw new Error(`فشل رفع الملف إلى مساحة التخزين: ${error.message}`);
  }
  return path;
}

export async function getSubmissionSignedUrl(filePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(SUBMISSIONS_BUCKET)
    .createSignedUrl(filePath, 120);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'تعذر إنشاء رابط تحميل الملف.');
  }
  return data.signedUrl;
}

function randomFileToken(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function safeExt(fileName: string): string {
  const raw = fileName.includes('.') ? fileName.split('.').pop() ?? '' : '';
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10).toLowerCase() || 'bin';
}

export function buildChatAttachmentPath(teamId: string, fileName: string): string {
  return `teams/${teamId}/${randomFileToken()}.${safeExt(fileName)}`;
}

export function buildProfileAvatarPath(userId: string, fileName: string): string {
  return `profiles/${userId}/${randomFileToken()}.${safeExt(fileName)}`;
}

export function buildTeamChatImagePath(teamId: string, fileName: string): string {
  return `teams/${teamId}/${randomFileToken()}.${safeExt(fileName)}`;
}

export async function uploadChatAttachment(teamId: string, file: File): Promise<string> {
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('حجم الملف كبير جداً. الحد الأقصى 20 ميجابايت.');
  }
  const path = buildChatAttachmentPath(teamId, file.name);
  const { error } = await supabase.storage.from(CHAT_ATTACHMENTS_BUCKET).upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
    cacheControl: '3600',
  });
  if (error) throw new Error(`فشل رفع المرفق: ${error.message}`);
  return path;
}

export async function uploadProfileAvatar(userId: string, file: File): Promise<string> {
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('حجم الصورة كبير جداً. الحد الأقصى 5 ميجابايت.');
  }
  const path = buildProfileAvatarPath(userId, file.name);
  const { error } = await supabase.storage.from(AVATARS_BUCKET).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    upsert: false,
    cacheControl: '3600',
  });
  if (error) throw new Error(`فشل رفع الصورة: ${error.message}`);
  return path;
}

export async function uploadTeamChatImage(teamId: string, file: File): Promise<string> {
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('حجم الصورة كبير جداً. الحد الأقصى 5 ميجابايت.');
  }
  const path = buildTeamChatImagePath(teamId, file.name);
  const { error } = await supabase.storage.from(AVATARS_BUCKET).upload(path, file, {
    contentType: file.type || 'image/jpeg',
    upsert: false,
    cacheControl: '3600',
  });
  if (error) throw new Error(`فشل رفع صورة الجروب: ${error.message}`);
  return path;
}

export async function getPrivateFileSignedUrl(
  bucket: string,
  filePath: string,
  expiresIn = 3600
): Promise<string> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(filePath, expiresIn);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'تعذر فتح الملف.');
  }
  return data.signedUrl;
}

// ---------------------------------------------------------------------------
// Admin Edge Function bridge
// ---------------------------------------------------------------------------

export async function invokeAdminUsersFunction<T = Record<string, unknown>>(body: {
  action: 'create' | 'reset_password' | 'update_email' | 'set_ban';
  payload: Record<string, unknown>;
}): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (error) {
    let message = error.message || 'تعذر الاتصال بخدمة إدارة الحسابات.';
    try {
      const ctx = (error as unknown as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const parsed = (await ctx.json()) as { error?: string; message?: string };
        if (parsed?.error) message = parsed.error;
        else if (parsed?.message) message = parsed.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(translateFunctionError(message));
  }
  const dataObj = data as { error?: string } | null;
  if (dataObj && typeof dataObj === 'object' && dataObj.error) {
    throw new Error(translateFunctionError(String(dataObj.error)));
  }
  return data as T;
}

function translateFunctionError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('already been registered') || lower.includes('already registered')) {
    return 'البريد الإلكتروني مسجل بالفعل في نظام الدخول.';
  }
  if (lower.includes('user not found') || lower.includes('not found')) {
    return 'المستخدم غير موجود في نظام الدخول.';
  }
  if (lower.includes('unauthorized') || lower.includes('jwt') || lower.includes('401')) {
    return 'انتهت جلسة الدخول أو غير مصرح لك بهذا الإجراء. أعد تسجيل الدخول.';
  }
  return message;
}

export function normalizeDigitsLocal(value: string): string {
  return value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export async function resolveLoginEmail(identifier: string): Promise<string | null> {
  const trimmed = normalizeDigitsLocal(identifier).trim();
  if (!trimmed) return null;
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  try {
    const { data, error } = await supabase.rpc('get_login_email', { p_identifier: trimmed });
    if (!error && data) return String(data);
  } catch {
    // fall back to conventional academic email pattern below
  }
  return `${trimmed.toLowerCase()}@gazeera.edu.eg`;
}

export async function submitRegistrationVoteToSupabase(params: {
  registrationId: string;
  teamId: string;
  doctorId: string;
  doctorSlot: 'first' | 'second';
  decision: 'approved' | 'rejected' | 'needs_edit';
  note?: string;
}): Promise<void> {
  const row: DbRow = {
    id: `appr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    registration_id: params.registrationId,
    team_id: params.teamId,
    doctor_id: params.doctorId,
    doctor_slot: params.doctorSlot,
    decision: params.decision,
    note: params.note?.trim() ? params.note.trim() : null,
  };
  // A doctor may only have one vote per (registration_id, doctor_id); resubmissions clear old votes in DB
  const { data: existing, error: lookupErr } = await supabase
    .from('registration_approvals')
    .select('id')
    .eq('registration_id', params.registrationId)
    .eq('doctor_id', params.doctorId)
    .maybeSingle();
  if (lookupErr) {
    throw new Error(`تعذر التحقق من تصويتك السابق: ${lookupErr.message}`);
  }
  if (existing && (existing as DbRow).id) {
    const { error } = await supabase
      .from('registration_approvals')
      .update({ decision: row.decision, note: row.note, doctor_slot: row.doctor_slot })
      .eq('id', String((existing as DbRow).id));
    if (error) throw new Error(`تعذر تسجيل قرارك: ${error.message}`);
    return;
  }
  const randId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  row.id = `appr-${randId}`;
  const { error } = await supabase.from('registration_approvals').insert(row);
  if (error) throw new Error(`تعذر تسجيل قرارك: ${error.message}`);
}

export async function fetchUserProfileRow(userId: string): Promise<DbRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DbRow | null) ?? null;
}
