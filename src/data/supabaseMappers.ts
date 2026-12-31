import {
  AppState,
  ApprovalSlot,
  AuditLogEntry,
  ChatMessage,
  ChatPoll,
  ChatPollOption,
  ChatPollVote,
  ChatReaction,
  DataConflictRecord,
  FeedbackItem,
  LeaderNotice,
  LoginNotice,
  MeetingItem,
  MembershipHistoryEntry,
  PermissionKey,
  ProfilePrivate,
  ProjectRegistration,
  ProjectRequest,
  RegistrationApproval,
  RolePermissionMap,
  StudentReservation,
  SubmissionItem,
  SubmissionNotification,
  TaskItem,
  Team,
  User,
  UserNotification,
  UserNotificationKind,
  UserRole,
  buildReservationsFromRegistrations,
  cloneDefaultRolePermissions,
} from './projectStore';

export type DbRow = Record<string, unknown>;

function str(v: unknown, fallback = ''): string {
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function strArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === 'string');
}

function dbOpt(v: string | null | undefined): string | null {
  return v === undefined || v === null ? null : v;
}

function withOpt<K extends string, V>(key: K, v: V | undefined): { [P in K]?: V } {
  return v === undefined ? {} : ({ [key]: v } as { [P in K]?: V });
}

function uuidOrNull(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = v.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t) ? t : null;
}

// ---------------------------------------------------------------------------
// Canonical comparison helpers (key-order independent, ignores undefined keys)
// ---------------------------------------------------------------------------

export function stableStringify(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[k];
      if (v !== undefined) out[k] = canonicalize(v);
    }
    return out;
  }
  return value === undefined ? null : value;
}

export function normalizeUserForCompare(u: User): Omit<User, 'password'> {
  const rest: Partial<User> = { ...u };
  delete rest.password;
  if (rest.permissionOverrides && Object.keys(rest.permissionOverrides).length === 0) {
    delete rest.permissionOverrides;
  }
  return rest as Omit<User, 'password'>;
}

// ---------------------------------------------------------------------------
// Profiles / Users
// ---------------------------------------------------------------------------

export function mapProfileToUser(row: DbRow): User {
  const email = str(row.email).toLowerCase();
  const code = str(row.code);
  const rawDisplayName = str(row.display_name);
  const displayName = rawDisplayName.trim() ? rawDisplayName : code || email;
  const rawOverrides =
    row.permission_overrides && typeof row.permission_overrides === 'object' && !Array.isArray(row.permission_overrides)
      ? (row.permission_overrides as User['permissionOverrides'])
      : undefined;
  const hasOverrides = rawOverrides && Object.keys(rawOverrides).length > 0;

  const roleRaw = str(row.role, 'student');
  const role: UserRole =
    roleRaw === 'leader' || roleRaw === 'doctor' || roleRaw === 'admin' ? roleRaw : 'student';

  return {
    id: str(row.user_id),
    name: displayName,
    code,
    email,
    password: '',
    role,
    teamId: row.team_id ? str(row.team_id) : null,
    status: str(row.status, 'active') === 'disabled' ? 'disabled' : 'active',
    department: str(row.department, 'نظم المعلومات الإدارية'),
    ...(hasOverrides ? { permissionOverrides: { ...rawOverrides } } : {}),
    ...(row.avatar_path ? { avatarPath: str(row.avatar_path) } : {}),
    ...(row.bio ? { bio: str(row.bio) } : {}),
  };
}

export function mapUserToProfileRow(user: User): DbRow {
  return {
    user_id: user.id,
    display_name: user.name || user.code || user.email,
    role: user.role,
    code: user.code || null,
    email: user.email.toLowerCase(),
    team_id: user.teamId || null,
    status: user.status,
    department: user.department || 'نظم المعلومات الإدارية',
    permission_overrides: user.permissionOverrides ?? {},
    avatar_path: dbOpt(user.avatarPath),
    bio: dbOpt(user.bio),
  };
}

// ---------------------------------------------------------------------------
// Teams & Chat Members
// ---------------------------------------------------------------------------

export function mapTeamToRow(team: Team): DbRow {
  return {
    id: team.id,
    code: team.code,
    title: team.title,
    doctor_id: uuidOrNull(team.doctorId),
    second_doctor_id: uuidOrNull(team.secondDoctorId),
    leader_id: uuidOrNull(team.leaderId),
    chat_image_path: dbOpt(team.chatImagePath),
  };
}

export function mapRowToTeam(row: DbRow, chatMemberIds: string[]): Team {
  return {
    id: str(row.id),
    code: str(row.code),
    title: str(row.title),
    doctorId: row.doctor_id ? str(row.doctor_id) : null,
    ...withOpt('secondDoctorId', row.second_doctor_id == null ? undefined : str(row.second_doctor_id)),
    leaderId: row.leader_id ? str(row.leader_id) : null,
    chatMemberIds,
    ...(row.chat_image_path ? { chatImagePath: str(row.chat_image_path) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Domain entities row mappers
// ---------------------------------------------------------------------------

export const mapTaskToRow = (t: TaskItem): DbRow => ({
  id: t.id,
  team_id: t.teamId,
  title: t.title,
  description: t.description,
  assignee_id: uuidOrNull(t.assigneeId),
  due_date: t.dueDate,
  priority: t.priority,
  status: t.status,
  created_at: t.createdAt,
});

export const mapRowToTask = (r: DbRow): TaskItem => ({
  id: str(r.id),
  teamId: str(r.team_id),
  title: str(r.title),
  description: str(r.description),
  assigneeId: r.assignee_id ? str(r.assignee_id) : '',
  dueDate: str(r.due_date),
  priority: str(r.priority, 'medium') as TaskItem['priority'],
  status: str(r.status, 'todo') as TaskItem['status'],
  createdAt: str(r.created_at),
});

export const mapSubmissionToRow = (s: SubmissionItem): DbRow => ({
  id: s.id,
  team_id: s.teamId,
  submitter_id: s.submitterId,
  file_name: s.fileName,
  file_size_label: s.fileSizeLabel,
  notes: s.notes,
  submitted_at: s.submittedAt,
  status: s.status,
  file_path: dbOpt(s.filePath),
});

export const mapRowToSubmission = (r: DbRow): SubmissionItem => ({
  id: str(r.id),
  teamId: str(r.team_id),
  submitterId: str(r.submitter_id),
  fileName: str(r.file_name),
  fileSizeLabel: str(r.file_size_label),
  notes: str(r.notes),
  submittedAt: str(r.submitted_at),
  status: str(r.status, 'under_review') as SubmissionItem['status'],
  ...(r.file_path ? { filePath: str(r.file_path) } : {}),
});

export const mapNotificationToRow = (n: SubmissionNotification): DbRow => ({
  id: n.id,
  team_id: n.teamId,
  submission_id: n.submissionId,
  submitter_id: n.submitterId,
  submitter_name: n.submitterName,
  file_name: n.fileName,
  created_at: n.createdAt,
  read_by_ids: n.readByIds ?? [],
});

export const mapRowToNotification = (r: DbRow): SubmissionNotification => ({
  id: str(r.id),
  teamId: str(r.team_id),
  submissionId: str(r.submission_id),
  submitterId: str(r.submitter_id),
  submitterName: str(r.submitter_name),
  fileName: str(r.file_name),
  createdAt: str(r.created_at),
  readByIds: strArray(r.read_by_ids),
});

export const mapMeetingToRow = (m: MeetingItem): DbRow => ({
  id: m.id,
  team_id: m.teamId,
  title: m.title,
  date: m.date,
  link: m.link,
  created_by_id: m.createdById,
  created_by_name: m.createdByName,
  status: m.status,
});

export const mapRowToMeeting = (r: DbRow): MeetingItem => ({
  id: str(r.id),
  teamId: str(r.team_id),
  title: str(r.title),
  date: str(r.date),
  link: str(r.link),
  createdById: str(r.created_by_id),
  createdByName: str(r.created_by_name),
  status: str(r.status, 'pending') as MeetingItem['status'],
});

export const mapFeedbackToRow = (f: FeedbackItem): DbRow => ({
  id: f.id,
  team_id: f.teamId,
  author_id: f.authorId,
  author_name: f.authorName,
  target_type: f.targetType,
  target_title: f.targetTitle,
  comment: f.comment,
  created_at: f.createdAt,
  resolved: Boolean(f.resolved),
});

export const mapRowToFeedback = (r: DbRow): FeedbackItem => ({
  id: str(r.id),
  teamId: str(r.team_id),
  authorId: str(r.author_id),
  authorName: str(r.author_name),
  targetType: str(r.target_type, 'submission') as FeedbackItem['targetType'],
  targetTitle: str(r.target_title),
  comment: str(r.comment),
  createdAt: str(r.created_at),
  resolved: Boolean(r.resolved),
});

export const mapChatMessageToRow = (m: ChatMessage): DbRow => ({
  id: m.id,
  team_id: m.teamId,
  sender_id: m.senderId,
  sender_name: m.senderName,
  sender_role: m.senderRole,
  text: m.text,
  timestamp: m.timestamp,
  // created_at/edited_at DB-managed (migration 007). Not sent to avoid schema-cache errors before migration.
  message_type: m.messageType ?? 'text',
  attachment_path: dbOpt(m.attachmentPath),
  attachment_name: dbOpt(m.attachmentName),
  attachment_mime: dbOpt(m.attachmentMime),
  attachment_size: m.attachmentSize ?? null,
  audio_duration_sec: m.audioDurationSec ?? null,
});

export const mapRowToChatMessage = (r: DbRow): ChatMessage => {
  const sr = str(r.sender_role, 'student');
  const mt = str(r.message_type, 'text');
  const messageType = (mt === 'file' || mt === 'audio' || mt === 'poll' ? mt : 'text') as ChatMessage['messageType'];
  return {
    id: str(r.id),
    teamId: str(r.team_id),
    senderId: str(r.sender_id),
    senderName: str(r.sender_name),
    senderRole: (sr === 'leader' || sr === 'doctor' || sr === 'admin' ? sr : 'student') as UserRole,
    text: str(r.text),
    timestamp: str(r.timestamp),
    ...(r.created_at ? { createdAt: str(r.created_at) } : {}),
    ...(r.edited_at ? { editedAt: str(r.edited_at) } : {}),
    ...(messageType && messageType !== 'text' ? { messageType } : {}),
    ...(r.attachment_path ? { attachmentPath: str(r.attachment_path) } : {}),
    ...(r.attachment_name ? { attachmentName: str(r.attachment_name) } : {}),
    ...(r.attachment_mime ? { attachmentMime: str(r.attachment_mime) } : {}),
    ...(r.attachment_size != null ? { attachmentSize: Number(r.attachment_size) } : {}),
    ...(r.audio_duration_sec != null ? { audioDurationSec: Number(r.audio_duration_sec) } : {}),
  };
};

export const mapChatReactionToRow = (x: ChatReaction): DbRow => ({
  id: x.id,
  message_id: x.messageId,
  user_id: x.userId,
  emoji: x.emoji,
  created_at: x.createdAt,
});
export const mapRowToChatReaction = (r: DbRow): ChatReaction => ({
  id: str(r.id),
  messageId: str(r.message_id),
  userId: str(r.user_id),
  emoji: str(r.emoji),
  createdAt: str(r.created_at),
});

export const mapChatPollToRow = (p: ChatPoll): DbRow => ({
  id: p.id,
  message_id: p.messageId,
  team_id: p.teamId,
  question: p.question,
  options: p.options,
  is_multiple: Boolean(p.isMultiple),
  is_closed: Boolean(p.isClosed),
  created_by: uuidOrNull(p.createdBy),
  created_at: p.createdAt,
});
export const mapRowToChatPoll = (r: DbRow): ChatPoll => ({
  id: str(r.id),
  messageId: str(r.message_id),
  teamId: str(r.team_id),
  question: str(r.question),
  options: Array.isArray(r.options) ? (r.options as ChatPollOption[]) : [],
  isMultiple: Boolean(r.is_multiple),
  isClosed: Boolean(r.is_closed),
  createdBy: str(r.created_by),
  createdAt: str(r.created_at),
});

export const mapChatPollVoteToRow = (v: ChatPollVote): DbRow => ({
  id: v.id,
  poll_id: v.pollId,
  option_id: v.optionId,
  user_id: v.userId,
  created_at: v.createdAt,
});
export const mapRowToChatPollVote = (r: DbRow): ChatPollVote => ({
  id: str(r.id),
  pollId: str(r.poll_id),
  optionId: str(r.option_id),
  userId: str(r.user_id),
  createdAt: str(r.created_at),
});

export const mapProfilePrivateToRow = (p: ProfilePrivate): DbRow => ({
  user_id: p.userId,
  phone: dbOpt(p.phone),
});
export const mapRowToProfilePrivate = (r: DbRow): ProfilePrivate => ({
  userId: str(r.user_id),
  phone: str(r.phone),
});

export const mapRequestToRow = (q: ProjectRequest): DbRow => ({
  id: q.id,
  request_type: dbOpt(q.requestType),
  team_id: dbOpt(q.teamId),
  registration_id: dbOpt(q.registrationId),
  student_id: uuidOrNull(q.studentId),
  student_code: dbOpt(q.studentCode),
  leave_reason: dbOpt(q.leaveReason),
  title: q.title,
  members: q.members,
  description: q.description,
  submitted_date: q.submittedDate,
  status: q.status,
  review_note: dbOpt(q.reviewNote),
});

export const mapRowToRequest = (r: DbRow): ProjectRequest => ({
  id: str(r.id),
  ...withOpt('requestType', r.request_type == null ? undefined : (str(r.request_type) as ProjectRequest['requestType'])),
  ...withOpt('teamId', r.team_id == null ? undefined : str(r.team_id)),
  ...withOpt('registrationId', r.registration_id == null ? undefined : str(r.registration_id)),
  ...withOpt('studentId', r.student_id == null ? undefined : str(r.student_id)),
  ...withOpt('studentCode', r.student_code == null ? undefined : str(r.student_code)),
  ...withOpt('leaveReason', r.leave_reason == null ? undefined : str(r.leave_reason)),
  title: str(r.title),
  members: str(r.members),
  description: str(r.description),
  submittedDate: str(r.submitted_date),
  status: str(r.status, 'pending') as ProjectRequest['status'],
  ...withOpt('reviewNote', r.review_note == null ? undefined : str(r.review_note)),
});

export const mapRegistrationToRow = (reg: ProjectRegistration): DbRow => ({
  id: reg.id,
  team_id: reg.teamId,
  leader_id: reg.leaderId,
  coordinator_name: reg.coordinatorName,
  project_name: reg.projectName,
  specialization: reg.specialization,
  project_number: reg.projectNumber,
  students: reg.students.map((row) => ({ ...row })),
  status: reg.status,
  submitted_at: reg.submittedAt,
  approved_at: dbOpt(reg.approvedAt),
  doctor_signature_name: dbOpt(reg.doctorSignatureName),
  reviewer_name: dbOpt(reg.reviewerName),
  review_note: dbOpt(reg.reviewNote),
  doctor1_id: uuidOrNull(reg.doctor1Id),
  doctor2_id: uuidOrNull(reg.doctor2Id),
  assistant_doctor_id: dbOpt(reg.assistantDoctorId ?? reg.doctor2Id),
  assistant_doctor_name: dbOpt(reg.assistantDoctorName),
});

export const mapRowToRegistration = (r: DbRow): ProjectRegistration => ({
  id: str(r.id),
  teamId: str(r.team_id),
  leaderId: str(r.leader_id),
  coordinatorName: str(r.coordinator_name),
  projectName: str(r.project_name),
  specialization: str(r.specialization, 'نظم المعلومات') as ProjectRegistration['specialization'],
  projectNumber: str(r.project_number),
  students: Array.isArray(r.students)
    ? (r.students as ProjectRegistration['students']).map((row) => ({
        rowNumber: Number(row.rowNumber ?? 0),
        userId: row.userId ? String(row.userId) : null,
        studentCode: str(row.studentCode),
        studentName: str(row.studentName),
        phone: str(row.phone),
        registrationDate: str(row.registrationDate),
      }))
    : [],
  status: str(r.status, 'pending') as ProjectRegistration['status'],
  submittedAt: str(r.submitted_at),
  ...withOpt('approvedAt', r.approved_at == null ? undefined : str(r.approved_at)),
  ...withOpt('doctorSignatureName', r.doctor_signature_name == null ? undefined : str(r.doctor_signature_name)),
  ...withOpt('reviewerName', r.reviewer_name == null ? undefined : str(r.reviewer_name)),
  ...withOpt('reviewNote', r.review_note == null ? undefined : str(r.review_note)),
  ...withOpt('doctor1Id', r.doctor1_id == null ? undefined : str(r.doctor1_id)),
  ...withOpt('doctor2Id', r.doctor2_id == null ? undefined : str(r.doctor2_id)),
  ...withOpt('assistantDoctorId', r.assistant_doctor_id == null ? undefined : str(r.assistant_doctor_id)),
  ...withOpt('assistantDoctorName', r.assistant_doctor_name == null ? undefined : str(r.assistant_doctor_name)),
});

export const mapApprovalToRow = (a: RegistrationApproval): DbRow => ({
  id: a.id,
  registration_id: a.registrationId,
  team_id: a.teamId,
  doctor_id: a.doctorId,
  doctor_slot: a.doctorSlot,
  decision: a.decision,
  note: dbOpt(a.note),
  created_at: a.createdAt,
});

export const mapRowToApproval = (r: DbRow): RegistrationApproval => ({
  id: str(r.id),
  registrationId: str(r.registration_id),
  teamId: str(r.team_id),
  doctorId: str(r.doctor_id),
  doctorSlot: (str(r.doctor_slot, 'first') === 'second' ? 'second' : 'first') as ApprovalSlot,
  decision: str(r.decision, 'approved') as RegistrationApproval['decision'],
  ...withOpt('note', r.note == null ? undefined : str(r.note)),
  createdAt: str(r.created_at),
});

export const mapUserNotificationToRow = (n: UserNotification): DbRow => ({
  id: n.id,
  user_id: n.userId,
  team_id: n.teamId,
  task_id: dbOpt(n.taskId),
  meeting_id: dbOpt(n.meetingId),
  title: n.title,
  message: n.message,
  due_date: dbOpt(n.dueDate),
  kind: n.kind,
  created_at: n.createdAt,
  read_at: dbOpt(n.readAt),
});

export const mapRowToUserNotification = (r: DbRow): UserNotification => {
  const k = str(r.kind, 'task_created');
  const kind: UserNotificationKind =
    k === 'task_due_updated' ||
    k === 'task_due_reminder' ||
    k === 'meeting_reminder'
      ? k
      : 'task_created';
  return {
    id: str(r.id),
    userId: str(r.user_id),
    teamId: str(r.team_id),
    taskId: r.task_id == null ? null : str(r.task_id),
    ...(r.meeting_id ? { meetingId: str(r.meeting_id) } : {}),
    title: str(r.title),
    message: str(r.message),
    dueDate: r.due_date == null ? null : str(r.due_date),
    kind,
    createdAt: str(r.created_at),
    readAt: r.read_at == null ? null : str(r.read_at),
  };
};

export const mapLoginNoticeToRow = (n: LoginNotice): DbRow => ({
  id: n.id,
  user_id: n.userId,
  project_name: n.projectName,
  message: n.message,
  created_at: n.createdAt,
  dismissed: Boolean(n.dismissed),
});

export const mapRowToLoginNotice = (r: DbRow): LoginNotice => ({
  id: str(r.id),
  userId: str(r.user_id),
  projectName: str(r.project_name),
  message: str(r.message),
  createdAt: str(r.created_at),
  dismissed: Boolean(r.dismissed),
});

export const mapMembershipHistoryToRow = (m: MembershipHistoryEntry): DbRow => ({
  id: m.id,
  user_id: m.userId,
  student_code: m.studentCode,
  student_name: m.studentName,
  team_id: m.teamId,
  team_code: m.teamCode,
  team_title: m.teamTitle,
  action: m.action,
  reason: m.reason,
  actor_name: m.actorName,
  joined_at: m.joinedAt,
  left_at: dbOpt(m.leftAt),
});

export const mapRowToMembershipHistory = (r: DbRow): MembershipHistoryEntry => ({
  id: str(r.id),
  userId: str(r.user_id),
  studentCode: str(r.student_code),
  studentName: str(r.student_name),
  teamId: str(r.team_id),
  teamCode: str(r.team_code),
  teamTitle: str(r.team_title),
  action: str(r.action, 'joined') as MembershipHistoryEntry['action'],
  reason: str(r.reason),
  actorName: str(r.actor_name),
  joinedAt: str(r.joined_at),
  ...withOpt('leftAt', r.left_at == null ? undefined : str(r.left_at)),
});

export const mapDataConflictToRow = (c: DataConflictRecord): DbRow => ({
  id: c.id,
  detected_at: c.detectedAt,
  student_code: c.studentCode,
  student_name: c.studentName,
  kept_team_label: c.keptTeamLabel,
  removed_from_label: c.removedFromLabel,
  details: c.details,
  acknowledged_by_ids: c.acknowledgedByIds ?? [],
});

export const mapRowToDataConflict = (r: DbRow): DataConflictRecord => ({
  id: str(r.id),
  detectedAt: str(r.detected_at),
  studentCode: str(r.student_code),
  studentName: str(r.student_name),
  keptTeamLabel: str(r.kept_team_label),
  removedFromLabel: str(r.removed_from_label),
  details: str(r.details),
  acknowledgedByIds: strArray(r.acknowledged_by_ids),
});

export const mapLeaderNoticeToRow = (n: LeaderNotice): DbRow => ({
  id: n.id,
  team_id: n.teamId,
  message: n.message,
  created_at: n.createdAt,
  read_by_ids: n.readByIds ?? [],
});

export const mapRowToLeaderNotice = (r: DbRow): LeaderNotice => ({
  id: str(r.id),
  teamId: str(r.team_id),
  message: str(r.message),
  createdAt: str(r.created_at),
  readByIds: strArray(r.read_by_ids),
});

export const mapAuditLogToRow = (a: AuditLogEntry): DbRow => ({
  id: a.id,
  timestamp: a.timestamp,
  admin_id: a.adminId || 'system',
  admin_name: a.adminName,
  action_type: a.actionType,
  target_user_id: dbOpt(a.targetUserId),
  target_label: a.targetLabel,
  details: a.details,
});

export const mapRowToAuditLog = (r: DbRow): AuditLogEntry => ({
  id: str(r.id),
  timestamp: str(r.timestamp),
  adminId: str(r.admin_id, 'system'),
  adminName: str(r.admin_name),
  actionType: str(r.action_type) as AuditLogEntry['actionType'],
  ...withOpt('targetUserId', r.target_user_id == null ? undefined : str(r.target_user_id)),
  targetLabel: str(r.target_label),
  details: str(r.details),
});

// ---------------------------------------------------------------------------
// Assemble full AppState from fetched DB rows
// ---------------------------------------------------------------------------

export interface RawTableData {
  rolePermissions: DbRow[];
  profiles: DbRow[];
  teams: DbRow[];
  teamChatMembers: DbRow[];
  tasks: DbRow[];
  submissions: DbRow[];
  notifications: DbRow[];
  userNotifications?: DbRow[];
  meetings: DbRow[];
  feedbacks: DbRow[];
  chatMessages: DbRow[];
  chatReactions?: DbRow[];
  chatPolls?: DbRow[];
  chatPollVotes?: DbRow[];
  profilePrivate?: DbRow[];
  requests: DbRow[];
  registrations: DbRow[];
  registrationApprovals?: DbRow[];
  loginNotices: DbRow[];
  membershipHistory: DbRow[];
  dataConflicts: DbRow[];
  leaderNotices: DbRow[];
  auditLogs: DbRow[];
}

export function buildRolePermissions(rows: DbRow[]): RolePermissionMap {
  const defaults = cloneDefaultRolePermissions();
  const validRoles: UserRole[] = ['student', 'leader', 'doctor', 'admin'];
  for (const row of rows) {
    const role = str(row.role) as UserRole;
    if (!validRoles.includes(role)) continue;
    if (role === 'admin') {
      defaults.admin = [...cloneDefaultRolePermissions().admin];
      continue;
    }
    if (Array.isArray(row.permissions)) {
      defaults[role] = strArray(row.permissions) as PermissionKey[];
    }
  }
  return defaults;
}

export function assembleAppState(data: RawTableData, currentUserId: string | null): AppState {
  const users = data.profiles.map(mapProfileToUser);
  const membersByTeam = new Map<string, string[]>();
  for (const cm of data.teamChatMembers) {
    const tid = str(cm.team_id);
    const uid = str(cm.user_id);
    const list = membersByTeam.get(tid) ?? [];
    if (!list.includes(uid)) list.push(uid);
    membersByTeam.set(tid, list);
  }
  const registrations = data.registrations.map(mapRowToRegistration);
  const reservations: StudentReservation[] = buildReservationsFromRegistrations(users, registrations);

  return {
    currentUserId,
    rolePermissions: buildRolePermissions(data.rolePermissions),
    users,
    teams: data.teams.map((t) => mapRowToTeam(t, membersByTeam.get(str(t.id)) ?? [])),
    tasks: data.tasks.map(mapRowToTask),
    submissions: data.submissions.map(mapRowToSubmission),
    notifications: data.notifications.map(mapRowToNotification),
    userNotifications: (data.userNotifications ?? []).map(mapRowToUserNotification),
    meetings: data.meetings.map(mapRowToMeeting),
    feedbacks: data.feedbacks.map(mapRowToFeedback),
    chatMessages: data.chatMessages.map(mapRowToChatMessage),
    chatReactions: (data.chatReactions ?? []).map(mapRowToChatReaction),
    chatPolls: (data.chatPolls ?? []).map(mapRowToChatPoll),
    chatPollVotes: (data.chatPollVotes ?? []).map(mapRowToChatPollVote),
    profilePrivate: (data.profilePrivate ?? []).map(mapRowToProfilePrivate),
    requests: data.requests.map(mapRowToRequest),
    registrations,
    registrationApprovals: (data.registrationApprovals ?? []).map(mapRowToApproval),
    loginNotices: data.loginNotices.map(mapRowToLoginNotice),
    reservations,
    membershipHistory: data.membershipHistory.map(mapRowToMembershipHistory),
    dataConflicts: data.dataConflicts.map(mapRowToDataConflict),
    leaderNotices: data.leaderNotices.map(mapRowToLeaderNotice),
    auditLogs: data.auditLogs.map(mapRowToAuditLog),
  };
}

// ---------------------------------------------------------------------------
// Pure state diff engine
// ---------------------------------------------------------------------------

export interface EntityDiff<T> {
  /** All new or changed items (kept for change detection / emptiness checks). */
  upserts: T[];
  /** Subset of upserts that did not exist in the previous state (brand-new rows to insert). */
  inserts: T[];
  deletes: string[];
}

export interface TeamMembersDiff {
  teamId: string;
  toAdd: string[];
  toRemove: string[];
}

export interface RolePermissionDiffItem {
  role: UserRole;
  permissions: PermissionKey[];
}

export interface AppStateDiff {
  rolePermissionUpserts: RolePermissionDiffItem[];
  users: EntityDiff<User>;
  teams: EntityDiff<Team>;
  teamMembers: TeamMembersDiff[];
  tasks: EntityDiff<TaskItem>;
  submissions: EntityDiff<SubmissionItem>;
  notifications: EntityDiff<SubmissionNotification>;
  userNotifications: EntityDiff<UserNotification>;
  meetings: EntityDiff<MeetingItem>;
  feedbacks: EntityDiff<FeedbackItem>;
  chatMessages: EntityDiff<ChatMessage>;
  chatReactions: EntityDiff<ChatReaction>;
  chatPolls: EntityDiff<ChatPoll>;
  chatPollVotes: EntityDiff<ChatPollVote>;
  profilePrivate: EntityDiff<ProfilePrivate>;
  requests: EntityDiff<ProjectRequest>;
  registrations: EntityDiff<ProjectRegistration>;
  registrationApprovals: EntityDiff<RegistrationApproval>;
  loginNotices: EntityDiff<LoginNotice>;
  membershipHistory: EntityDiff<MembershipHistoryEntry>;
  dataConflicts: EntityDiff<DataConflictRecord>;
  leaderNotices: EntityDiff<LeaderNotice>;
  auditLogs: EntityDiff<AuditLogEntry>;
}

function diffByKey<T>(
  prev: T[],
  next: T[],
  keyOf: (item: T) => string,
  toComparable: (item: T) => unknown = (x) => x
): EntityDiff<T> {
  const prevMap = new Map(prev.map((item) => [keyOf(item), item]));
  const nextKeys = new Set(next.map(keyOf));
  const upserts: T[] = [];
  const inserts: T[] = [];
  for (const item of next) {
    const before = prevMap.get(keyOf(item));
    if (!before) {
      inserts.push(item);
      upserts.push(item);
    } else if (stableStringify(toComparable(before)) !== stableStringify(toComparable(item))) {
      upserts.push(item);
    }
  }
  const deletes: string[] = [];
  for (const item of prev) {
    if (!nextKeys.has(keyOf(item))) deletes.push(keyOf(item));
  }
  return { upserts, inserts, deletes };
}

function diffById<T extends { id: string }>(
  prev: T[],
  next: T[],
  toComparable: (item: T) => unknown = (x) => x
): EntityDiff<T> {
  const prevMap = new Map(prev.map((item) => [item.id, item]));
  const nextIds = new Set(next.map((item) => item.id));
  const upserts: T[] = [];
  const inserts: T[] = [];
  for (const item of next) {
    const before = prevMap.get(item.id);
    if (!before) {
      inserts.push(item);
      upserts.push(item);
    } else if (stableStringify(toComparable(before)) !== stableStringify(toComparable(item))) {
      upserts.push(item);
    }
  }
  const deletes: string[] = [];
  for (const item of prev) {
    if (!nextIds.has(item.id)) deletes.push(item.id);
  }
  return { upserts, inserts, deletes };
}

/**
 * Splits changed entities into brand-new rows (safe to INSERT/upsert) and rows that already
 * existed (must be updated via UPDATE, never upsert — Postgres RLS checks INSERT WITH CHECK on
 * upserts, which blocks e.g. students updating own task status or dismissing own login notice).
 */
export function splitEntityUpserts<T extends { id: string }>(
  diff: EntityDiff<T>,
  toRow: (item: T) => DbRow
): { insertRows: DbRow[]; updateRows: DbRow[] } {
  const insertIds = new Set((diff.inserts ?? []).map((item) => item.id));
  const insertRows: DbRow[] = [];
  const updateRows: DbRow[] = [];
  for (const item of diff.upserts) {
    const row = toRow(item);
    if (insertIds.has(item.id)) insertRows.push(row);
    else updateRows.push(row);
  }
  return { insertRows, updateRows };
}

function sortedIds(ids: string[]): string[] {
  return [...new Set(ids)].sort();
}

export function computeAppStateDiff(prev: AppState, next: AppState): AppStateDiff {
  const roles: UserRole[] = ['student', 'leader', 'doctor', 'admin'];
  const rolePermissionUpserts: RolePermissionDiffItem[] = [];
  for (const role of roles) {
    const a = prev.rolePermissions?.[role] ?? [];
    const b = next.rolePermissions?.[role] ?? [];
    if (role === 'admin') continue; // admin permissions are locked by app and SQL
    if (stableStringify(a) !== stableStringify(b)) {
      rolePermissionUpserts.push({ role, permissions: [...b] });
    }
  }

  const teamIds = new Set<string>([...prev.teams.map((t) => t.id), ...next.teams.map((t) => t.id)]);
  const prevTeamMap = new Map(prev.teams.map((t) => [t.id, t]));
  const nextTeamMap = new Map(next.teams.map((t) => [t.id, t]));
  const teamMembers: TeamMembersDiff[] = [];
  for (const teamId of teamIds) {
    const prevTeam = prevTeamMap.get(teamId);
    const nextTeam = nextTeamMap.get(teamId);
    if (!nextTeam) continue; // cascade deletes chat members
    const before = prevTeam ? sortedIds(prevTeam.chatMemberIds) : [];
    const after = sortedIds(nextTeam.chatMemberIds);
    const beforeSet = new Set(before);
    const afterSet = new Set(after);
    const toAdd = after.filter((id) => !beforeSet.has(id));
    const toRemove = before.filter((id) => !afterSet.has(id));
    if (toAdd.length > 0 || toRemove.length > 0) {
      teamMembers.push({ teamId, toAdd, toRemove });
    }
  }

  return {
    rolePermissionUpserts,
    users: diffById(prev.users, next.users, normalizeUserForCompare),
    teams: diffById(prev.teams, next.teams, mapTeamToRow),
    teamMembers,
    tasks: diffById(prev.tasks, next.tasks),
    submissions: diffById(prev.submissions, next.submissions),
    notifications: diffById(prev.notifications, next.notifications),
    userNotifications: diffById(prev.userNotifications ?? [], next.userNotifications ?? []),
    meetings: diffById(prev.meetings, next.meetings),
    feedbacks: diffById(prev.feedbacks, next.feedbacks),
    chatMessages: diffById(prev.chatMessages, next.chatMessages),
    chatReactions: diffById(prev.chatReactions ?? [], next.chatReactions ?? []),
    chatPolls: diffById(prev.chatPolls ?? [], next.chatPolls ?? []),
    chatPollVotes: diffById(prev.chatPollVotes ?? [], next.chatPollVotes ?? []),
    profilePrivate: diffByKey(prev.profilePrivate ?? [], next.profilePrivate ?? [], (x) => x.userId),
    requests: diffById(prev.requests, next.requests),
    registrations: diffById(prev.registrations, next.registrations),
    registrationApprovals: diffById(prev.registrationApprovals ?? [], next.registrationApprovals ?? []),
    loginNotices: diffById(prev.loginNotices, next.loginNotices),
    membershipHistory: diffById(prev.membershipHistory, next.membershipHistory),
    dataConflicts: diffById(prev.dataConflicts, next.dataConflicts),
    leaderNotices: diffById(prev.leaderNotices, next.leaderNotices),
    auditLogs: diffById(prev.auditLogs, next.auditLogs),
  };
}

export function isAppStateDiffEmpty(d: AppStateDiff): boolean {
  return (
    d.rolePermissionUpserts.length === 0 &&
    d.users.upserts.length === 0 &&
    d.users.deletes.length === 0 &&
    d.teams.upserts.length === 0 &&
    d.teams.deletes.length === 0 &&
    d.teamMembers.length === 0 &&
    d.tasks.upserts.length === 0 &&
    d.tasks.deletes.length === 0 &&
    d.submissions.upserts.length === 0 &&
    d.submissions.deletes.length === 0 &&
    d.notifications.upserts.length === 0 &&
    d.notifications.deletes.length === 0 &&
    d.userNotifications.upserts.length === 0 &&
    d.userNotifications.deletes.length === 0 &&
    d.meetings.upserts.length === 0 &&
    d.meetings.deletes.length === 0 &&
    d.feedbacks.upserts.length === 0 &&
    d.feedbacks.deletes.length === 0 &&
    d.chatMessages.upserts.length === 0 &&
    d.chatMessages.deletes.length === 0 &&
    d.chatReactions.upserts.length === 0 &&
    d.chatReactions.deletes.length === 0 &&
    d.chatPolls.upserts.length === 0 &&
    d.chatPolls.deletes.length === 0 &&
    d.chatPollVotes.upserts.length === 0 &&
    d.chatPollVotes.deletes.length === 0 &&
    d.profilePrivate.upserts.length === 0 &&
    d.profilePrivate.deletes.length === 0 &&
    d.requests.upserts.length === 0 &&
    d.requests.deletes.length === 0 &&
    d.registrations.upserts.length === 0 &&
    d.registrations.deletes.length === 0 &&
    d.registrationApprovals.upserts.length === 0 &&
    d.registrationApprovals.deletes.length === 0 &&
    d.loginNotices.upserts.length === 0 &&
    d.loginNotices.deletes.length === 0 &&
    d.membershipHistory.upserts.length === 0 &&
    d.membershipHistory.deletes.length === 0 &&
    d.dataConflicts.upserts.length === 0 &&
    d.dataConflicts.deletes.length === 0 &&
    d.leaderNotices.upserts.length === 0 &&
    d.leaderNotices.deletes.length === 0 &&
    d.auditLogs.upserts.length === 0 &&
    d.auditLogs.deletes.length === 0
  );
}




