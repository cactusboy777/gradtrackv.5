export type UserRole = 'student' | 'leader' | 'doctor' | 'admin';
export type AccountStatus = 'active' | 'disabled';

export const PERMISSION_KEYS = [
  'tasks.view_all',
  'tasks.create',
  'tasks.start',
  'tasks.set_review_done',
  'submissions.upload',
  'submissions.view_all',
  'submissions.decide',
  'meetings.add',
  'meetings.approve',
  'meetings.delete',
  'chat.use',
  'chat.manage_members',
  'requests.manage',
  'feedback.view',
  'feedback.write',
  'registration.submit',
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export type PermissionModule =
  | 'tasks'
  | 'submissions'
  | 'meetings'
  | 'chat'
  | 'requests'
  | 'feedback'
  | 'registration';

export interface PermissionMeta {
  key: PermissionKey;
  module: PermissionModule;
  moduleLabel: string;
  label: string;
  description: string;
}

export const PERMISSION_METADATA: PermissionMeta[] = [
  {
    key: 'tasks.view_all',
    module: 'tasks',
    moduleLabel: 'المهام',
    label: 'عرض جميع مهام الفريق',
    description: 'الاطلاع على كل مهام أعضاء الفريق بدلاً من المهام المسندة للشخص فقط.',
  },
  {
    key: 'tasks.create',
    module: 'tasks',
    moduleLabel: 'المهام',
    label: 'إنشاء وإسناد المهام',
    description: 'إنشاء مهام جديدة وإسنادها لأعضاء الفريق.',
  },
  {
    key: 'tasks.start',
    module: 'tasks',
    moduleLabel: 'المهام',
    label: 'بدء تنفيذ المهام',
    description: 'نقل المهمة من قيد الانتظار إلى قيد التنفيذ.',
  },
  {
    key: 'tasks.set_review_done',
    module: 'tasks',
    moduleLabel: 'المهام',
    label: 'المراجعة والاعتماد والإرجاع',
    description: 'نقل المهام إلى قيد المراجعة، اعتمادها كمكتملة، أو إرجاعها للتنفيذ.',
  },
  {
    key: 'submissions.upload',
    module: 'submissions',
    moduleLabel: 'التسليمات',
    label: 'رفع التسليمات',
    description: 'إرفاق ملفات التسليم مع كتابة الملاحظات الإلزامية.',
  },
  {
    key: 'submissions.view_all',
    module: 'submissions',
    moduleLabel: 'التسليمات',
    label: 'عرض تسليمات الفريق',
    description: 'الاطلاع على تسليمات جميع أعضاء الفريق.',
  },
  {
    key: 'submissions.decide',
    module: 'submissions',
    moduleLabel: 'التسليمات',
    label: 'تقييم التسليمات',
    description: 'قبول التسليم، طلب تعديل، أو رفض التسليم.',
  },
  {
    key: 'meetings.add',
    module: 'meetings',
    moduleLabel: 'الاجتماعات',
    label: 'إضافة اجتماعات',
    description: 'إضافة أو اقتراح اجتماع خارجي برابط https.',
  },
  {
    key: 'meetings.approve',
    module: 'meetings',
    moduleLabel: 'الاجتماعات',
    label: 'اعتماد الاجتماعات',
    description: 'اعتماد الاجتماعات المقترحة وإظهار روابطها أو إنشاء اجتماعات معتمدة فوراً.',
  },
  {
    key: 'meetings.delete',
    module: 'meetings',
    moduleLabel: 'الاجتماعات',
    label: 'حذف الاجتماعات',
    description: 'حذف مواعيد الاجتماعات المسجلة.',
  },
  {
    key: 'chat.use',
    module: 'chat',
    moduleLabel: 'المحادثة الجماعية',
    label: 'استخدام المحادثة الجماعية',
    description: 'الدخول إلى مجموعة المحادثة وإرسال الرسائل والبحث بكود الطالب.',
  },
  {
    key: 'chat.manage_members',
    module: 'chat',
    moduleLabel: 'المحادثة الجماعية',
    label: 'إدارة أعضاء المجموعة',
    description: 'إضافة وإزالة الأعضاء في محادثة الفريق بحد أقصى 13 عضواً (المشرف + 12 طالباً).',
  },
  {
    key: 'requests.manage',
    module: 'requests',
    moduleLabel: 'الطلبات الجديدة',
    label: 'إدارة طلبات الإشراف',
    description: 'استعراض طلبات الفرق الجديدة وقبولها أو طلب تعديلها أو رفضها.',
  },
  {
    key: 'feedback.view',
    module: 'feedback',
    moduleLabel: 'ملاحظات المشرف',
    label: 'عرض ملاحظات المشرف',
    description: 'الاطلاع على ملاحظات الدكتور وتحديث حالة معالجتها.',
  },
  {
    key: 'feedback.write',
    module: 'feedback',
    moduleLabel: 'ملاحظات المشرف',
    label: 'كتابة ملاحظات وتوجيهات',
    description: 'إضافة تعليقات وتوجيهات على الملفات والمهام.',
  },
  {
    key: 'registration.submit',
    module: 'registration',
    moduleLabel: 'استمارة التسجيل',
    label: 'تقديم استمارة تسجيل بحث التخرج',
    description: 'تعبئة وإرسال استمارة تسجيل بحث التخرج الرسمية لأعضاء الفريق.',
  },
];

export type RolePermissionMap = Record<UserRole, PermissionKey[]>;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionMap = {
  student: ['tasks.start', 'submissions.upload', 'chat.use', 'feedback.view'],
  leader: [
    'tasks.view_all',
    'tasks.create',
    'tasks.start',
    'submissions.upload',
    'submissions.view_all',
    'submissions.decide',
    'meetings.add',
    'chat.use',
    'feedback.view',
    'registration.submit',
  ],
  doctor: [
    'tasks.view_all',
    'tasks.create',
    'tasks.set_review_done',
    'submissions.view_all',
    'submissions.decide',
    'meetings.add',
    'meetings.approve',
    'meetings.delete',
    'chat.use',
    'chat.manage_members',
    'requests.manage',
    'feedback.view',
    'feedback.write',
  ],
  admin: [...PERMISSION_KEYS],
};

export function cloneDefaultRolePermissions(): RolePermissionMap {
  return {
    student: [...DEFAULT_ROLE_PERMISSIONS.student],
    leader: [...DEFAULT_ROLE_PERMISSIONS.leader],
    doctor: [...DEFAULT_ROLE_PERMISSIONS.doctor],
    admin: [...PERMISSION_KEYS],
  };
}

export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';

export type SubmissionStatus = 'under_review' | 'accepted' | 'needs_edit' | 'rejected';
export type MeetingStatus = 'approved' | 'pending';
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'needs_edit';

export const SPECIALIZATION_OPTIONS = [
  'نظم المعلومات',
  'علوم الحاسب',
  'إدارة الأعمال',
] as const;

export type SpecializationType = (typeof SPECIALIZATION_OPTIONS)[number];
export type RegistrationStatus = 'pending' | 'approved' | 'needs_edit' | 'rejected';

export interface RegistrationStudentRow {
  rowNumber: number;
  userId: string | null;
  studentCode: string;
  studentName: string;
  phone: string;
  registrationDate: string;
}

export interface ProjectRegistration {
  id: string;
  teamId: string;
  leaderId: string;
  coordinatorName: string;
  projectName: string;
  specialization: SpecializationType;
  projectNumber: string;
  students: RegistrationStudentRow[];
  status: RegistrationStatus;
  submittedAt: string;
  approvedAt?: string;
  doctorSignatureName?: string;
  reviewerName?: string;
  reviewNote?: string;
  doctor1Id?: string | null;
  doctor2Id?: string | null;
  assistantDoctorId?: string;
  assistantDoctorName?: string;
}

export type ApprovalSlot = 'first' | 'second';

export interface RegistrationApproval {
  id: string;
  registrationId: string;
  teamId: string;
  doctorId: string;
  doctorSlot: ApprovalSlot;
  decision: 'approved' | 'rejected' | 'needs_edit';
  note?: string;
  createdAt: string;
}

export interface LoginNotice {
  id: string;
  userId: string;
  projectName: string;
  message: string;
  createdAt: string;
  dismissed: boolean;
}

export interface User {
  id: string;
  name: string;
  code: string;
  email: string;
  password: string;
  role: UserRole;
  teamId: string | null;
  status: AccountStatus;
  department: string;
  permissionOverrides?: Partial<Record<PermissionKey, boolean>>;
  avatarPath?: string;
  bio?: string;
}

export interface Team {
  id: string;
  code: string;
  title: string;
  doctorId: string | null;
  secondDoctorId?: string | null;
  leaderId: string | null;
  chatMemberIds: string[];
  chatImagePath?: string;
}

export interface TaskItem {
  id: string;
  teamId: string;
  title: string;
  description: string;
  assigneeId: string;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
}

export interface SubmissionItem {
  id: string;
  teamId: string;
  submitterId: string;
  fileName: string;
  fileSizeLabel: string;
  notes: string;
  submittedAt: string; // YYYY-MM-DD
  status: SubmissionStatus;
  filePath?: string;
}

export interface SubmissionNotification {
  id: string;
  teamId: string;
  submissionId: string;
  submitterId: string;
  submitterName: string;
  fileName: string;
  createdAt: string;
  readByIds: string[];
}

export type UserNotificationKind =
  | 'task_created'
  | 'task_due_updated'
  | 'task_due_reminder'
  | 'meeting_reminder';

export interface UserNotification {
  id: string;
  userId: string;
  teamId: string;
  taskId?: string | null;
  meetingId?: string | null;
  title: string;
  message: string;
  dueDate?: string | null;
  kind: UserNotificationKind;
  createdAt: string;
  readAt?: string | null;
}

export interface MeetingItem {
  id: string;
  teamId: string;
  title: string;
  date: string; // YYYY-MM-DDTHH:mm
  link: string;
  createdById: string;
  createdByName: string;
  status: MeetingStatus;
}

export interface FeedbackItem {
  id: string;
  teamId: string;
  authorId: string;
  authorName: string;
  targetType: 'submission' | 'task';
  targetTitle: string;
  comment: string;
  createdAt: string;
  resolved: boolean;
}

export type ChatMessageType = 'text' | 'file' | 'audio' | 'poll';

export interface ChatMessage {
  id: string;
  teamId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: string;
  createdAt?: string;
  editedAt?: string;
  messageType?: ChatMessageType;
  attachmentPath?: string;
  attachmentName?: string;
  attachmentMime?: string;
  attachmentSize?: number;
  audioDurationSec?: number;
}

export interface ChatReaction {
  id: string;
  messageId: string;
  userId: string;
  emoji: string;
  createdAt: string;
}

export interface ChatPollOption {
  id: string;
  text: string;
}

export interface ChatPoll {
  id: string;
  messageId: string;
  teamId: string;
  question: string;
  options: ChatPollOption[];
  isMultiple: boolean;
  isClosed: boolean;
  createdBy: string;
  createdAt: string;
}

export interface ChatPollVote {
  id: string;
  pollId: string;
  optionId: string;
  userId: string;
  createdAt: string;
}

export interface ProfilePrivate {
  userId: string;
  phone: string;
}

export type RequestType = 'registration' | 'leave_request';

export interface ProjectRequest {
  id: string;
  requestType?: RequestType;
  teamId?: string;
  registrationId?: string;
  studentId?: string;
  studentCode?: string;
  leaveReason?: string;
  title: string;
  members: string;
  description: string;
  submittedDate: string;
  status: RequestStatus;
  reviewNote?: string;
}

export interface StudentReservation {
  studentCode: string;
  userId: string;
  teamId: string;
  registrationId: string;
  projectName: string;
  reservedAt: string;
}

export type MembershipActionType = 'joined' | 'left' | 'removed' | 'moved';

export interface MembershipHistoryEntry {
  id: string;
  userId: string;
  studentCode: string;
  studentName: string;
  teamId: string;
  teamCode: string;
  teamTitle: string;
  action: MembershipActionType;
  reason: string;
  actorName: string;
  joinedAt: string;
  leftAt?: string;
}

export interface DataConflictRecord {
  id: string;
  detectedAt: string;
  studentCode: string;
  studentName: string;
  keptTeamLabel: string;
  removedFromLabel: string;
  details: string;
  acknowledgedByIds: string[];
}

export interface LeaderNotice {
  id: string;
  teamId: string;
  message: string;
  createdAt: string;
  readByIds: string[];
}

export type AuditActionType =
  | 'account_create'
  | 'account_edit'
  | 'account_disable'
  | 'account_enable'
  | 'password_reset'
  | 'role_change'
  | 'role_permissions_update'
  | 'role_permissions_reset'
  | 'user_permissions_override'
  | 'user_permissions_clear'
  | 'team_create'
  | 'team_assign_member'
  | 'team_leader_change'
  | 'team_doctor_change'
  | 'team_chat_member'
  | 'registration_update'
  | 'membership_join'
  | 'membership_leave'
  | 'membership_move'
  | 'membership_remove'
  | 'reservation_release'
  | 'data_conflict_repaired';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminId: string;
  adminName: string;
  actionType: AuditActionType;
  targetUserId?: string;
  targetLabel: string;
  details: string;
}

export interface AppState {
  currentUserId: string | null;
  rolePermissions: RolePermissionMap;
  users: User[];
  teams: Team[];
  tasks: TaskItem[];
  submissions: SubmissionItem[];
  notifications: SubmissionNotification[];
  userNotifications: UserNotification[];
  meetings: MeetingItem[];
  feedbacks: FeedbackItem[];
  chatMessages: ChatMessage[];
  chatReactions: ChatReaction[];
  chatPolls: ChatPoll[];
  chatPollVotes: ChatPollVote[];
  profilePrivate: ProfilePrivate[];
  requests: ProjectRequest[];
  registrations: ProjectRegistration[];
  registrationApprovals: RegistrationApproval[];
  loginNotices: LoginNotice[];
  reservations: StudentReservation[];
  membershipHistory: MembershipHistoryEntry[];
  dataConflicts: DataConflictRecord[];
  leaderNotices: LeaderNotice[];
  auditLogs: AuditLogEntry[];
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  state: AppState;
  failingRows?: Record<number, { code?: string; phone?: string }>;
}

export const MAX_GROUP_MEMBERS = 14;
export const MAX_TEAM_STUDENTS = 12;
export const STORAGE_KEY = 'egi_graduation_platform_state_v5';

export const PORTAL_CREDENTIALS: Record<
  UserRole,
  { userId: string; email: string; code: string; password: string }
> = {
  student: {
    userId: 'u-student-youssef',
    email: '20220102@gazeera.edu.eg',
    code: '20220102',
    password: 'egi-student-2026',
  },
  leader: {
    userId: 'u-leader-mona',
    email: '20220101@gazeera.edu.eg',
    code: '20220101',
    password: 'egi-leader-2026',
  },
  doctor: {
    userId: 'u-doctor-khaled',
    email: 'dr.khaled@gazeera.edu.eg',
    code: 'DR-01',
    password: 'egi-doctor-2026',
  },
  admin: {
    userId: 'u-admin-super',
    email: 'admin@egi.edu.eg',
    code: 'ADMIN-01',
    password: 'egi-admin-2026',
  },
};

export function can(
  user: User | null | undefined,
  permissionKey: PermissionKey,
  rolePermissions: RolePermissionMap = DEFAULT_ROLE_PERMISSIONS
): boolean {
  if (!user || user.status === 'disabled') return false;
  if (user.role === 'admin') return true;
  const override = user.permissionOverrides?.[permissionKey];
  if (typeof override === 'boolean') return override;
  return rolePermissions[user.role]?.includes(permissionKey) ?? false;
}

export function isStudentActive(
  user: User | null | undefined,
  stateOrRegistrations?: AppState | ProjectRegistration[]
): boolean {
  if (!user || user.status === 'disabled') return false;
  if (user.role !== 'student') return false;
  if (!user.teamId) return false;
  const registrations = Array.isArray(stateOrRegistrations)
    ? stateOrRegistrations
    : stateOrRegistrations
    ? stateOrRegistrations.registrations
    : loadPersistedState().registrations;
  return registrations.some((r) => r.teamId === user.teamId && r.status === 'approved');
}

export function isInactiveStudent(
  user: User | null | undefined,
  state: AppState
): boolean {
  return Boolean(user && user.role === 'student' && !isStudentActive(user, state));
}

export type StudentWaitingStatus =
  | 'not_registered'
  | 'pending'
  | 'needs_edit'
  | 'rejected'
  | 'approved';

export interface StudentWaitingInfo {
  status: StudentWaitingStatus;
  projectName?: string;
  message: string;
}

export function getStudentWaitingInfo(
  user: User | null | undefined,
  state: AppState
): StudentWaitingInfo {
  if (!user || !user.teamId) {
    return {
      status: 'not_registered',
      message: 'لم يتم تسجيلك في أي فريق بعد. بانتظار قائد فريقك لتسجيل استمارة المشروع.',
    };
  }
  const reg = state.registrations.find((r) => r.teamId === user.teamId);
  if (!reg) {
    return {
      status: 'not_registered',
      message: 'لم يتم تسجيلك في أي فريق بعد. بانتظار قائد فريقك لتسجيل استمارة المشروع.',
    };
  }
  if (reg.status === 'approved') {
    return {
      status: 'approved',
      projectName: reg.projectName,
      message: `تم تفعيل حسابك في مشروع ${reg.projectName}`,
    };
  }
  if (reg.status === 'needs_edit') {
    return {
      status: 'needs_edit',
      projectName: reg.projectName,
      message: 'استمارة الفريق تحتاج تعديلًا من قائد الفريق. سيتم تفعيل حسابك بعد الاعتماد.',
    };
  }
  if (reg.status === 'rejected') {
    return {
      status: 'rejected',
      projectName: reg.projectName,
      message: 'تم رفض استمارة الفريق. تواصل مع قائد فريقك أو الدكتور.',
    };
  }
  return {
    status: 'pending',
    projectName: reg.projectName,
    message: `تم تسجيلك في مشروع ${reg.projectName}. بانتظار موافقة الدكتور على الاستمارة.`,
  };
}

export function canStudentAccessRoute(
  cleanPath: string,
  user: User | null | undefined,
  state: AppState
): boolean {
  if (!user || user.role !== 'student') return false;
  const active = isStudentActive(user, state);
  if (cleanPath === '/student/waiting') {
    return !active;
  }
  if (!active) return false;

  const check = (key: PermissionKey) => can(user, key, state.rolePermissions);
  if (cleanPath === '/student') return true;
  if (cleanPath === '/student/tasks') return true;
  if (cleanPath === '/student/calendar') return true;
  if (cleanPath === '/student/new-task') return check('tasks.create');
  if (cleanPath === '/student/submissions') {
    return (
      check('submissions.upload') ||
      check('submissions.view_all') ||
      check('submissions.decide')
    );
  }
  if (cleanPath === '/student/requests') return check('requests.manage');
  if (cleanPath === '/student/feedback') return check('feedback.view');
  if (cleanPath === '/student/meetings') return true;
  if (cleanPath === '/student/chat') return check('chat.use');
  if (cleanPath === '/student/profile') return true;
  return false;
}

export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06F0))
    .trim();
}

export function validateHttpsUrl(rawUrl: string): { valid: boolean; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'يرجى إدخال رابط الاجتماع الخارجي.' };
  }
  if (!trimmed.startsWith('https://')) {
    return { valid: false, error: 'يجب أن يبدأ رابط الاجتماع بـ https:// لضمان الأمان.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'صيغة رابط الاجتماع غير صالحة.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'صيغة رابط الاجتماع غير صالحة.' };
  }
}

export function canTransitionTaskStatus(
  user: User | null | undefined,
  fromStatus: TaskStatus,
  toStatus: TaskStatus,
  rolePermissions: RolePermissionMap = DEFAULT_ROLE_PERMISSIONS
): boolean {
  if (!user || fromStatus === toStatus) return false;
  if (fromStatus === 'todo' && toStatus === 'in_progress') {
    return can(user, 'tasks.start', rolePermissions);
  }
  if (fromStatus === 'in_progress' && toStatus === 'in_review') {
    return (
      can(user, 'tasks.start', rolePermissions) ||
      can(user, 'tasks.set_review_done', rolePermissions)
    );
  }
  if (fromStatus === 'in_review' && (toStatus === 'done' || toStatus === 'in_progress')) {
    return can(user, 'tasks.set_review_done', rolePermissions);
  }
  return false;
}

function nowAuditTimestamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} · ${hh}:${mm}`;
}

function appendAudit(
  state: AppState,
  admin: User,
  actionType: AuditActionType,
  targetLabel: string,
  details: string,
  targetUserId?: string
): AuditLogEntry[] {
  const entry: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowAuditTimestamp(),
    adminId: admin.id,
    adminName: admin.name,
    actionType,
    targetUserId,
    targetLabel,
    details,
  };
  return [entry, ...state.auditLogs];
}

export function createSeedState(): AppState {
  // 16 student-tier (15 student + 1 leader), 1 doctor, 1 admin = 18 accounts
  const users: User[] = [
    {
      id: 'u-admin-super',
      name: 'السوبر أدمن',
      code: 'ADMIN-01',
      email: 'admin@egi.edu.eg',
      password: 'egi-admin-2026',
      role: 'admin',
      teamId: null,
      status: 'active',
      department: 'إدارة المنصة الأكاديمية',
    },
    {
      id: 'u-doctor-khaled',
      name: 'د. خالد السيد',
      code: 'DR-01',
      email: 'dr.khaled@gazeera.edu.eg',
      password: 'egi-doctor-2026',
      role: 'doctor',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-leader-mona',
      name: 'منى أحمد',
      code: '20220101',
      email: '20220101@gazeera.edu.eg',
      password: 'egi-leader-2026',
      role: 'leader',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-youssef',
      name: 'يوسف علي',
      code: '20220102',
      email: '20220102@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-sara',
      name: 'سارة حسن',
      code: '20220103',
      email: '20220103@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-omar',
      name: 'عمر طارق عبد الله',
      code: '20220104',
      email: '20220104@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-mariam',
      name: 'مريم خالد إبراهيم',
      code: '20220105',
      email: '20220105@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-nourhan',
      name: 'نورهان عادل سعيد',
      code: '20220106',
      email: '20220106@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-karim',
      name: 'كريم مصطفى فؤاد',
      code: '20220107',
      email: '20220107@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-heba',
      name: 'هبة سامي نبيل',
      code: '20220108',
      email: '20220108@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-ziad',
      name: 'زياد أشرف كمال',
      code: '20220109',
      email: '20220109@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-aya',
      name: 'آية محمد رشاد',
      code: '20220115',
      email: '20220115@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-2',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-mostafa',
      name: 'مصطفى حسام الدين',
      code: '20220116',
      email: '20220116@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-2',
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-salma',
      name: 'سلمى وائل محمود',
      code: '20220118',
      email: '20220118@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-2',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-tarek',
      name: 'طارق عماد فوزي',
      code: '20220124',
      email: '20220124@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: 'team-2',
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-nadia',
      name: 'نادية محمود حسين',
      code: '20220110',
      email: '20220110@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'u-student-ramy',
      name: 'رامي أشرف السيد',
      code: '20220111',
      email: '20220111@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'علوم الحاسب',
    },
    {
      id: 'u-student-dina',
      name: 'دينا طارق فؤاد',
      code: '20220112',
      email: '20220112@gazeera.edu.eg',
      password: 'egi-student-2026',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'إدارة الأعمال',
    },
    // New Students Added on 2026-12-19
    {
      id: 'USR-STU-232441727',
      name: 'ناهد محمد خضر السيد',
      code: '232441727',
      email: '232441727@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441356',
      name: 'محمد نجيب فارس محمد',
      code: '232441356',
      email: '232441356@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232440228',
      name: 'امل سيد علي عبدالقادر',
      code: '232440228',
      email: '232440228@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441269',
      name: 'محمد طاهر فتحى احمد',
      code: '232441269',
      email: '232441269@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441477',
      name: 'مروان محمد صابر علي',
      code: '232441477',
      email: '232441477@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441147',
      name: 'محمد احمد سعد',
      code: '232441147',
      email: '232441147@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441956',
      name: 'يوسف علي محمد',
      code: '232441956',
      email: '232441956@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441887',
      name: 'يوسف أحمد السيد البدوي',
      code: '232441887',
      email: '232441887@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-2425131115',
      name: 'محمد إبراهيم الدسوقي',
      code: '2425131115',
      email: '2425131115@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-STU-232441114',
      name: 'مارينا فايز مكين',
      code: '232441114',
      email: '232441114@gazeera.edu.eg',
      password: 'password123',
      role: 'student',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    // New Doctors Added on 2026-12-19
    {
      id: 'USR-DR-101-D',
      name: 'د. دعاء',
      code: 'DR-101-D',
      email: 'DR-101-D@gazeera.edu.eg',
      password: 'password123',
      role: 'doctor',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
    {
      id: 'USR-DR-101-A',
      name: 'د. عزة',
      code: 'DR-101-A',
      email: 'DR-101-A@gazeera.edu.eg',
      password: 'password123',
      role: 'doctor',
      teamId: null,
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    },
  ];

  const teams: Team[] = [
    {
      id: 'team-1',
      code: 'GP-2026-01',
      title: 'نظام إدارة مواعيد العيادات الذكي',
      doctorId: 'u-doctor-khaled',
      secondDoctorId: 'USR-DR-101-A',
      leaderId: 'u-leader-mona',
      chatMemberIds: [
        'u-doctor-khaled',
        'u-leader-mona',
        'u-student-sara',
        'u-student-omar',
        'u-student-mariam',
        'u-student-nourhan',
        'u-student-karim',
        'u-student-heba',
        'u-student-ziad',
      ],
    },
    {
      id: 'team-2',
      code: 'GP-2026-02',
      title: 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي',
      doctorId: 'u-doctor-khaled',
      secondDoctorId: 'USR-DR-101-A',
      leaderId: null,
      chatMemberIds: [
        'u-doctor-khaled',
        'u-student-aya',
        'u-student-mostafa',
        'u-student-salma',
        'u-student-tarek',
      ],
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: 't-1',
      teamId: 'team-1',
      title: 'ربط واجهة حجز الموعد بجدول العيادات',
      description: 'تنفيذ التحقق من المواعيد المتاحة ومنع التعارض الزمني بين الأطباء في نفس التخصص.',
      assigneeId: 'u-student-youssef',
      dueDate: '2026-12-21',
      priority: 'medium',
      status: 'todo',
      createdAt: '2026-12-08',
    },
    {
      id: 't-2',
      teamId: 'team-1',
      title: 'إعداد حالات التحقق من النماذج الطبية',
      description: 'مراجعة حقول تسجيل المريض والتأكد من صحة رسائل الخطأ باللغة العربية.',
      assigneeId: 'u-student-youssef',
      dueDate: '2026-12-24',
      priority: 'low',
      status: 'todo',
      createdAt: '2026-12-09',
    },
    {
      id: 't-3',
      teamId: 'team-1',
      title: 'تصميم شاشة جدول مواعيد الأطباء',
      description: 'بناء عرض أسبوعي ويومي لمواعيد العيادات مع إمكانية التصفية حسب التخصص الطبي.',
      assigneeId: 'u-student-youssef',
      dueDate: '2026-12-18',
      priority: 'high',
      status: 'in_progress',
      createdAt: '2026-12-05',
    },
    {
      id: 't-4',
      teamId: 'team-1',
      title: 'برمجة إشعارات تذكير المواعيد للمرضى',
      description: 'إرسال تنبيه قبل الموعد بـ 24 ساعة مع عرض حالة تأكيد الحضور في لوحة الاستقبال.',
      assigneeId: 'u-student-sara',
      dueDate: '2026-12-19',
      priority: 'medium',
      status: 'in_progress',
      createdAt: '2026-12-06',
    },
    {
      id: 't-5',
      teamId: 'team-1',
      title: 'توثيق متطلبات الأمان وخصوصية السجلات',
      description: 'تحديد صلاحيات الوصول بين الطبيب وموظف الاستقبال والمريض وحماية البيانات الطبية.',
      assigneeId: 'u-student-youssef',
      dueDate: '2026-12-14',
      priority: 'high',
      status: 'in_review',
      createdAt: '2026-12-02',
    },
    {
      id: 't-6',
      teamId: 'team-1',
      title: 'اختبار واجهات برمجة إدارة الحجوزات',
      description: 'كتابة اختبارات شاملة لمسارات إنشاء وإلغاء وتعديل الحجز والتحقق من رموز الاستجابة.',
      assigneeId: 'u-student-sara',
      dueDate: '2026-12-13',
      priority: 'medium',
      status: 'in_review',
      createdAt: '2026-12-03',
    },
    {
      id: 't-7',
      teamId: 'team-1',
      title: 'تحليل متطلبات بوابة المريض والعيادات',
      description: 'جمع وتوثيق حالات الاستخدام الأساسية لمشروع نظام إدارة مواعيد العيادات الذكي.',
      assigneeId: 'u-student-youssef',
      dueDate: '2026-12-05',
      priority: 'high',
      status: 'done',
      createdAt: '2026-11-25',
    },
    {
      id: 't-8',
      teamId: 'team-1',
      title: 'كتابة مقترح المشروع وخطة العمل الزمنية',
      description: 'توزيع مراحل التنفيذ على أعضاء الفريق وتحديد المعالم الرئيسية للتسليمات.',
      assigneeId: 'u-leader-mona',
      dueDate: '2026-12-03',
      priority: 'high',
      status: 'done',
      createdAt: '2026-11-20',
    },
    {
      id: 't-9',
      teamId: 'team-2',
      title: 'نمذجة بيانات الشحنات والمستودعات',
      description: 'تصميم جداول تتبع الشحنات ونقاط التوزيع لفريق سلسلة الإمداد.',
      assigneeId: 'u-student-aya',
      dueDate: '2026-12-22',
      priority: 'high',
      status: 'in_progress',
      createdAt: '2026-12-07',
    },
    {
      id: 't-10',
      teamId: 'team-2',
      title: 'مراجعة خوارزمية التنبؤ بالمخزون',
      description: 'اختبار دقة التنبؤ الأسبوعي على بيانات المبيعات التاريخية.',
      assigneeId: 'u-student-mostafa',
      dueDate: '2026-12-25',
      priority: 'medium',
      status: 'todo',
      createdAt: '2026-12-09',
    },
  ];

  const submissions: SubmissionItem[] = [
    {
      id: 'sub-1',
      teamId: 'team-1',
      submitterId: 'u-student-youssef',
      fileName: 'Clinic_Security_Requirements_v2.pdf',
      fileSizeLabel: '1.8 MB',
      notes: 'تحديث مصفوفة صلاحيات الطبيب وموظف الاستقبال والمريض حسب مراجعة الدكتور.',
      submittedAt: '2026-12-10',
      status: 'under_review',
    },
    {
      id: 'sub-2',
      teamId: 'team-1',
      submitterId: 'u-student-sara',
      fileName: 'Appointments_ERD_Final.pdf',
      fileSizeLabel: '2.4 MB',
      notes: 'المخطط النهائي لقاعدة بيانات العيادات وجداول الأطباء والمواعيد.',
      submittedAt: '2026-12-09',
      status: 'accepted',
    },
    {
      id: 'sub-3',
      teamId: 'team-1',
      submitterId: 'u-student-youssef',
      fileName: 'Patient_Booking_Wireframes.fig',
      fileSizeLabel: '4.1 MB',
      notes: 'المسودة الأولى لواجهات حجز الموعد واختيار العيادة والتوقيت.',
      submittedAt: '2026-12-04',
      status: 'needs_edit',
    },
    {
      id: 'sub-4',
      teamId: 'team-1',
      submitterId: 'u-leader-mona',
      fileName: 'Chapter1_Project_Scope_v1.docx',
      fileSizeLabel: '920 KB',
      notes: 'تسليم الفصل الأول الخاص بنطاق المشروع وأهداف نظام العيادات الذكي.',
      submittedAt: '2026-12-07',
      status: 'accepted',
    },
    {
      id: 'sub-5',
      teamId: 'team-2',
      submitterId: 'u-student-aya',
      fileName: 'SupplyChain_Schema_Draft.pdf',
      fileSizeLabel: '1.4 MB',
      notes: 'مسودة مخطط قاعدة بيانات المستودعات ومسارات التوريد.',
      submittedAt: '2026-12-08',
      status: 'under_review',
    },
  ];

  const notifications: SubmissionNotification[] = [
    {
      id: 'notif-1',
      teamId: 'team-1',
      submissionId: 'sub-1',
      submitterId: 'u-student-youssef',
      submitterName: 'يوسف علي',
      fileName: 'Clinic_Security_Requirements_v2.pdf',
      createdAt: '2026-12-10 · 04:15 م',
      readByIds: [],
    },
    {
      id: 'notif-2',
      teamId: 'team-1',
      submissionId: 'sub-2',
      submitterId: 'u-student-sara',
      submitterName: 'سارة حسن',
      fileName: 'Appointments_ERD_Final.pdf',
      createdAt: '2026-12-09 · 01:30 م',
      readByIds: ['u-doctor-khaled'],
    },
  ];

  const meetings: MeetingItem[] = [
    {
      id: 'm-1',
      teamId: 'team-1',
      title: 'مراجعة تقدم الوحدة الأولى لنظام العيادات',
      date: '2026-12-14T19:00',
      link: 'https://meet.google.com/egi-clinic-rev1',
      createdById: 'u-doctor-khaled',
      createdByName: 'د. خالد السيد',
      status: 'approved',
    },
    {
      id: 'm-2',
      teamId: 'team-1',
      title: 'مناقشة واجهات حجز المواعيد وتجربة المريض',
      date: '2026-12-17T20:30',
      link: 'https://meet.google.com/egi-clinic-ui2',
      createdById: 'u-doctor-khaled',
      createdByName: 'د. خالد السيد',
      status: 'approved',
    },
    {
      id: 'm-3',
      teamId: 'team-1',
      title: 'مراجعة تكامل إشعارات الحجز مع قاعدة البيانات',
      date: '2026-12-22T19:00',
      link: 'https://meet.google.com/egi-clinic-sync',
      createdById: 'u-leader-mona',
      createdByName: 'منى أحمد',
      status: 'pending',
    },
    {
      id: 'm-4',
      teamId: 'team-2',
      title: 'مراجعة نموذج التنبؤ بسلسلة الإمداد',
      date: '2026-12-19T18:00',
      link: 'https://meet.google.com/egi-supply-rev1',
      createdById: 'u-doctor-khaled',
      createdByName: 'د. خالد السيد',
      status: 'approved',
    },
  ];

  const feedbacks: FeedbackItem[] = [
    {
      id: 'fb-1',
      teamId: 'team-1',
      authorId: 'u-doctor-khaled',
      authorName: 'د. خالد السيد',
      targetType: 'submission',
      targetTitle: 'ملف: Clinic_Security_Requirements_v2.pdf',
      comment:
        'يرجى فصل صلاحيات الطبيب الاستشاري عن موظف الاستقبال في جدول البيانات، وتوضيح آلية تشفير السجلات قبل الاعتماد النهائي.',
      createdAt: '2026-12-10',
      resolved: false,
    },
    {
      id: 'fb-2',
      teamId: 'team-1',
      authorId: 'u-doctor-khaled',
      authorName: 'د. خالد السيد',
      targetType: 'task',
      targetTitle: 'مهمة: تصميم شاشة جدول مواعيد الأطباء',
      comment:
        'في شاشة حجز الموعد، يُفضل تقليل الحقول الإلزامية إلى التخصص والعيادة والتاريخ فقط في الخطوة الأولى لتسريع تجربة المريض.',
      createdAt: '2026-12-08',
      resolved: false,
    },
    {
      id: 'fb-3',
      teamId: 'team-1',
      authorId: 'u-doctor-khaled',
      authorName: 'د. خالد السيد',
      targetType: 'submission',
      targetTitle: 'ملف: Appointments_ERD_Final.pdf',
      comment: 'ممتاز، العلاقات بين جدول المواعيد وجدول الأطباء واضحة ومطابقة لمتطلبات النظام.',
      createdAt: '2026-12-06',
      resolved: true,
    },
    {
      id: 'fb-4',
      teamId: 'team-2',
      authorId: 'u-doctor-khaled',
      authorName: 'د. خالد السيد',
      targetType: 'submission',
      targetTitle: 'ملف: SupplyChain_Schema_Draft.pdf',
      comment: 'يرجى إضافة فهرس على حقل رقم الشحنة وتاريخ التوصيل المتوقع.',
      createdAt: '2026-12-08',
      resolved: false,
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'msg-1',
      teamId: 'team-1',
      senderId: 'u-doctor-khaled',
      senderName: 'د. خالد السيد (المشرف)',
      senderRole: 'doctor',
      text: 'السلام عليكم يا شباب، موعد اجتماعنا القادم يوم الأحد الساعة 7 مساءً لمراجعة تقدم الوحدة الأولى لنظام العيادات.',
      timestamp: '10:15 ص',
    },
    {
      id: 'msg-2',
      teamId: 'team-1',
      senderId: 'u-leader-mona',
      senderName: 'منى أحمد (قائد الفريق)',
      senderRole: 'leader',
      text: 'وعليكم السلام دكتور، تم تحديث لوحة المهام ومراجعة مسودة مخطط قاعدة البيانات.',
      timestamp: '10:22 ص',
    },
    {
      id: 'msg-3',
      teamId: 'team-1',
      senderId: 'u-student-sara',
      senderName: 'سارة حسن',
      senderRole: 'student',
      text: 'تم رفع مخطط قاعدة بيانات العيادات النهائي وهو جاهز للمراجعة في الاجتماع.',
      timestamp: '10:30 ص',
    },
    {
      id: 'msg-4',
      teamId: 'team-2',
      senderId: 'u-doctor-khaled',
      senderName: 'د. خالد السيد (المشرف)',
      senderRole: 'doctor',
      text: 'أهلاً بفريق سلسلة الإمداد، يرجى مراجعة مسودة قاعدة البيانات قبل اجتماع السبت.',
      timestamp: '11:05 ص',
    },
  ];

  const requests: ProjectRequest[] = [
    {
      id: 'req-1',
      title: 'نظام ذكي لإدارة المكتبات الجامعية والبحث الدلالي',
      members: 'محمد سامي (20220501)، نوران أشرف (20220514)، طارق نبيل (20220528)، ياسمين حسن (20220540)',
      description:
        'منصة ويب تساعد طلاب المعهد على البحث الدلالي في الكتب والأبحاث المتاحة داخل المكتبة مع إمكانية الحجز الإلكتروني وتتبع الإعارة.',
      submittedDate: '2026-12-09',
      status: 'pending',
    },
    {
      id: 'req-2',
      title: 'منصة توجيه مهني لخريجي نظم المعلومات',
      members: 'حسام الدين عادل (20220603)، سلمى كمال (20220619)، عبد الرحمن فؤاد (20220632)',
      description:
        'تطبيق لتحليل المهارات التقنية للطلاب واقتراح مسارات تدريبية ومشاريع عملية تتوافق مع احتياجات سوق العمل المحلي.',
      submittedDate: '2026-12-08',
      status: 'pending',
    },
    {
      id: 'req-3',
      title: 'نظام إدارة الصيانة الوقائية للمعامل الأكاديمية',
      members: 'مازن وليد (20220710)، رنا محمود (20220722)، علياء شريف (20220735)',
      description:
        'نظام لتسجيل الأعطال الدورية في معامل الحاسب ومتابعة حالة الصيانة وجدولة الفحوصات الوقائية.',
      submittedDate: '2026-12-07',
      status: 'pending',
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-1',
      timestamp: '2026-12-01 · 09:30',
      adminId: 'u-admin-super',
      adminName: 'السوبر أدمن',
      actionType: 'team_create',
      targetLabel: 'GP-2026-01 — نظام إدارة مواعيد العيادات الذكي',
      details: 'إنشاء الفريق وتعيين د. خالد السيد مشرفاً ومنى أحمد قائدة للفريق.',
    },
    {
      id: 'aud-2',
      timestamp: '2026-12-02 · 11:15',
      adminId: 'u-admin-super',
      adminName: 'السوبر أدمن',
      actionType: 'team_assign_member',
      targetUserId: 'u-student-sara',
      targetLabel: 'سارة حسن (20220103)',
      details: 'إسناد الطالبة إلى فريق GP-2026-01 وإضافتها إلى مجموعة المحادثة.',
    },
  ];

  const membershipHistory: MembershipHistoryEntry[] = users
    .filter((u) => (u.role === 'student' || u.role === 'leader') && u.teamId)
    .map((u, idx) => {
      const t = teams.find((team) => team.id === u.teamId);
      return {
        id: `mh-seed-${idx + 1}`,
        userId: u.id,
        studentCode: u.code,
        studentName: u.name,
        teamId: u.teamId!,
        teamCode: t?.code ?? '',
        teamTitle: t?.title ?? '',
        action: 'joined' as MembershipActionType,
        reason: 'تسجيل مبدئي في الفريق',
        actorName: 'النظام الأكاديمي',
        joinedAt: '2026-12-01',
      };
    });

  return {
    currentUserId: null,
    rolePermissions: cloneDefaultRolePermissions(),
    users,
    teams,
    tasks,
    submissions,
    notifications,
    userNotifications: [],
    meetings,
    feedbacks,
    chatMessages,
    chatReactions: [],
    chatPolls: [],
    chatPollVotes: [],
    profilePrivate: [],
    requests,
    registrations: [],
    registrationApprovals: [],
    loginNotices: [],
    reservations: [],
    membershipHistory,
    dataConflicts: [],
    leaderNotices: [],
    auditLogs,
  };
}

export function normalizeAppStateArrays(raw: AppState): AppState {
  return {
    ...raw,
    registrations: Array.isArray(raw.registrations) ? raw.registrations : [],
    registrationApprovals: Array.isArray(raw.registrationApprovals) ? raw.registrationApprovals : [],
    userNotifications: Array.isArray(raw.userNotifications) ? raw.userNotifications : [],
    chatReactions: Array.isArray(raw.chatReactions) ? raw.chatReactions : [],
    chatPolls: Array.isArray(raw.chatPolls) ? raw.chatPolls : [],
    chatPollVotes: Array.isArray(raw.chatPollVotes) ? raw.chatPollVotes : [],
    profilePrivate: Array.isArray(raw.profilePrivate) ? raw.profilePrivate : [],
    loginNotices: Array.isArray(raw.loginNotices) ? raw.loginNotices : [],
    reservations: Array.isArray(raw.reservations) ? raw.reservations : [],
    membershipHistory: Array.isArray(raw.membershipHistory) ? raw.membershipHistory : [],
    dataConflicts: Array.isArray(raw.dataConflicts) ? raw.dataConflicts : [],
    leaderNotices: Array.isArray(raw.leaderNotices) ? raw.leaderNotices : [],
    auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
  };
}

export function validateAndRepairMembershipIntegrity(rawState: AppState): {
  state: AppState;
  newConflicts: DataConflictRecord[];
} {
  let state = normalizeAppStateArrays(rawState);
  const newConflicts: DataConflictRecord[] = [];
  let nextUsers = state.users.map((u) => ({ ...u }));
  let nextTeams = state.teams.map((t) => ({ ...t, chatMemberIds: [...t.chatMemberIds] }));
  let nextRegistrations = state.registrations.map((r) => ({
    ...r,
    students: r.students.map((row) => ({ ...row })),
  }));
  let nextAuditLogs = [...state.auditLogs];
  const nowTs = nowAuditTimestamp();

  // 1) Check duplicate student codes across non-rejected registrations (keep oldest)
  // Registrations are prepended on submit, so end-of-array is older; sort oldest -> newest
  const activeRegs = nextRegistrations
    .map((reg, index) => ({ reg, index }))
    .filter(({ reg }) => reg.status !== 'rejected')
    .sort((a, b) => {
      const cmp = a.reg.submittedAt.localeCompare(b.reg.submittedAt);
      if (cmp !== 0) return cmp;
      return b.index - a.index;
    });

  const seenRegByCode = new Map<string, ProjectRegistration>();
  const removalsByRegId = new Map<string, Set<string>>();

  for (const { reg } of activeRegs) {
    for (const row of reg.students) {
      const normCode = normalizeDigits(row.studentCode).trim().toLowerCase();
      if (!normCode) continue;
      const keptReg = seenRegByCode.get(normCode);
      if (!keptReg) {
        seenRegByCode.set(normCode, reg);
      } else if (keptReg.id !== reg.id) {
        const set = removalsByRegId.get(reg.id) ?? new Set<string>();
        set.add(normCode);
        removalsByRegId.set(reg.id, set);

        const usr = nextUsers.find(
          (u) => normalizeDigits(u.code).trim().toLowerCase() === normCode
        );
        const keptTeam = nextTeams.find((t) => t.id === keptReg.teamId);
        const removedTeam = nextTeams.find((t) => t.id === reg.teamId);
        const conflict: DataConflictRecord = {
          id: `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          detectedAt: nowTs,
          studentCode: usr?.code ?? row.studentCode,
          studentName: usr?.name ?? (row.studentName || row.studentCode),
          keptTeamLabel: `${keptTeam?.code ?? keptReg.teamId} — ${keptReg.projectName}`,
          removedFromLabel: `${removedTeam?.code ?? reg.teamId} — ${reg.projectName}`,
          details: `تم اكتشاف تكرار تسجيل الطالب في أكثر من استمارة، وتم الإبقاء على أقدم تسجيل (${keptReg.projectNumber}) وإزالة التكرار من (${reg.projectNumber}).`,
          acknowledgedByIds: [],
        };
        newConflicts.push(conflict);
        nextAuditLogs = [
          {
            id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: nowTs,
            adminId: 'system',
            adminName: 'فحص سلامة البيانات',
            actionType: 'data_conflict_repaired',
            targetUserId: usr?.id,
            targetLabel: `${conflict.studentName} (${conflict.studentCode})`,
            details: conflict.details,
          },
          ...nextAuditLogs,
        ];
      }
    }
  }

  if (removalsByRegId.size > 0) {
    nextRegistrations = nextRegistrations.map((reg) => {
      const toRemove = removalsByRegId.get(reg.id);
      if (!toRemove) return reg;
      const keptRows = reg.students.filter((r) => {
        const nc = normalizeDigits(r.studentCode).trim().toLowerCase();
        return nc && !toRemove.has(nc);
      });
      const compacted = compactRegistrationRows(keptRows, []);
      // Also remove those users from this newer team's chatMemberIds
      const removedUserIds = nextUsers
        .filter((u) => toRemove.has(normalizeDigits(u.code).trim().toLowerCase()))
        .map((u) => u.id);
      nextTeams = nextTeams.map((t) =>
        t.id === reg.teamId
          ? { ...t, chatMemberIds: t.chatMemberIds.filter((id) => !removedUserIds.includes(id)) }
          : t
      );
      return { ...reg, students: compacted };
    });
  }

  // 2) Ensure every student/leader appears in at most ONE team's chatMemberIds
  for (const user of nextUsers) {
    if (user.role !== 'student' && user.role !== 'leader') continue;
    const memberTeams = nextTeams.filter((t) => t.chatMemberIds.includes(user.id));
    if (memberTeams.length > 1) {
      const regForCode = seenRegByCode.get(normalizeDigits(user.code).trim().toLowerCase());
      const keptTeamId =
        regForCode?.teamId ??
        (user.teamId && memberTeams.some((t) => t.id === user.teamId)
          ? user.teamId
          : memberTeams[0].id);
      const removedTeams = memberTeams.filter((t) => t.id !== keptTeamId);
      nextTeams = nextTeams.map((t) =>
        t.id !== keptTeamId && t.chatMemberIds.includes(user.id)
          ? { ...t, chatMemberIds: t.chatMemberIds.filter((id) => id !== user.id) }
          : t
      );
      user.teamId = keptTeamId;

      const keptTeam = nextTeams.find((t) => t.id === keptTeamId);
      const conflict: DataConflictRecord = {
        id: `conf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        detectedAt: nowTs,
        studentCode: user.code,
        studentName: user.name,
        keptTeamLabel: `${keptTeam?.code ?? keptTeamId}`,
        removedFromLabel: removedTeams.map((t) => t.code).join('، '),
        details: `تمت إزالة تكرار عضوية الطالب من مجموعات (${removedTeams.map((t) => t.code).join('، ')}) والإبقاء على فريق (${keptTeam?.code ?? keptTeamId}).`,
        acknowledgedByIds: [],
      };
      newConflicts.push(conflict);
      nextAuditLogs = [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTs,
          adminId: 'system',
          adminName: 'فحص سلامة البيانات',
          actionType: 'data_conflict_repaired',
          targetUserId: user.id,
          targetLabel: `${user.name} (${user.code})`,
          details: conflict.details,
        },
        ...nextAuditLogs,
      ];
    }
  }

  // 3) Reconcile reservations strictly against non-rejected registrations
  const reconciledReservations: StudentReservation[] = [];
  const reservedCodeSet = new Set<string>();
  for (const { reg } of activeRegs) {
    const cleanReg = nextRegistrations.find((r) => r.id === reg.id) ?? reg;
    for (const row of cleanReg.students) {
      const normCode = normalizeDigits(row.studentCode).trim().toLowerCase();
      if (!normCode || reservedCodeSet.has(normCode)) continue;
      const matchedUser = nextUsers.find(
        (u) => normalizeDigits(u.code).trim().toLowerCase() === normCode
      );
      if (!matchedUser) continue;
      reservedCodeSet.add(normCode);
      reconciledReservations.push({
        studentCode: matchedUser.code,
        userId: matchedUser.id,
        teamId: cleanReg.teamId,
        registrationId: cleanReg.id,
        projectName: cleanReg.projectName,
        reservedAt: cleanReg.submittedAt,
      });
    }
  }

  // Only rebuild/mutate state if repairs occurred or reservations were out of sync
  const reservationsChanged =
    reconciledReservations.length !== state.reservations.length ||
    reconciledReservations.some((r, idx) => {
      const prev = state.reservations[idx];
      return (
        !prev ||
        prev.studentCode !== r.studentCode ||
        prev.teamId !== r.teamId ||
        prev.registrationId !== r.registrationId
      );
    });

  if (newConflicts.length === 0 && !reservationsChanged) {
    return { state, newConflicts: [] };
  }

  state = {
    ...state,
    users: nextUsers,
    teams: nextTeams,
    registrations: nextRegistrations,
    reservations: reconciledReservations,
    dataConflicts: [...newConflicts, ...state.dataConflicts],
    auditLogs: nextAuditLogs,
  };
  return { state, newConflicts };
}

export function createEmptyAppState(): AppState {
  return {
    currentUserId: null,
    rolePermissions: cloneDefaultRolePermissions(),
    users: [],
    teams: [],
    tasks: [],
    submissions: [],
    notifications: [],
    userNotifications: [],
    meetings: [],
    feedbacks: [],
    chatMessages: [],
    chatReactions: [],
    chatPolls: [],
    chatPollVotes: [],
    profilePrivate: [],
    requests: [],
    registrations: [],
    registrationApprovals: [],
    loginNotices: [],
    reservations: [],
    membershipHistory: [],
    dataConflicts: [],
    leaderNotices: [],
    auditLogs: [],
  };
}

export function buildReservationsFromRegistrations(
  users: User[],
  registrations: ProjectRegistration[]
): StudentReservation[] {
  const activeRegs = registrations
    .filter((r) => r.status !== 'rejected')
    .slice()
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  const reservations: StudentReservation[] = [];
  const seenCodes = new Set<string>();
  for (const reg of activeRegs) {
    for (const row of reg.students) {
      const normCode = normalizeDigits(row.studentCode).trim().toLowerCase();
      if (!normCode || seenCodes.has(normCode)) continue;
      const matchedUser = users.find(
        (u) => normalizeDigits(u.code).trim().toLowerCase() === normCode
      );
      if (!matchedUser) continue;
      seenCodes.add(normCode);
      reservations.push({
        studentCode: matchedUser.code,
        userId: matchedUser.id,
        teamId: reg.teamId,
        registrationId: reg.id,
        projectName: reg.projectName,
        reservedAt: reg.submittedAt,
      });
    }
  }
  return reservations;
}

export function loadPersistedState(): AppState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.teams) ||
      !parsed.rolePermissions
    ) {
      return createSeedState();
    }
    const { state: repaired } = validateAndRepairMembershipIntegrity(parsed);
    return repaired;
  } catch {
    return createSeedState();
  }
}

export function savePersistedState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const { state: repaired } = validateAndRepairMembershipIntegrity(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(repaired));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCurrentUser(state: AppState): User | null {
  if (!state.currentUserId) return null;
  return state.users.find((u) => u.id === state.currentUserId) ?? null;
}

export function resolveTeamId(state: AppState, user: User | null, preferredTeamId?: string): string {
  if (preferredTeamId && state.teams.some((t) => t.id === preferredTeamId)) {
    return preferredTeamId;
  }
  if (user?.role === 'doctor') {
    const supervised = state.teams.find((t) => isProjectDoctor(state, user, t));
    if (supervised) return supervised.id;
  }
  if (user?.teamId && state.teams.some((t) => t.id === user.teamId)) {
    return user.teamId;
  }
  return state.teams[0]?.id ?? 'team-1';
}

function isOutsideDoctorScope(state: AppState, actor: User, teamId: string | null | undefined): boolean {
  return actor.role === 'doctor' && !isProjectDoctor(state, actor, teamId);
}

export function getTeamById(state: AppState, teamId: string | null | undefined): Team | undefined {
  if (!teamId) return undefined;
  return state.teams.find((t) => t.id === teamId);
}

export function getRegistrationDoctorIds(
  state: AppState,
  reg: ProjectRegistration | null | undefined
): { firstId: string | null; secondId: string | null } {
  if (!reg) return { firstId: null, secondId: null };
  const team = getTeamById(state, reg.teamId);
  const firstId = reg.doctor1Id || team?.doctorId || null;
  const secondId =
    reg.doctor2Id ||
    reg.assistantDoctorId ||
    team?.secondDoctorId ||
    null;
  return {
    firstId,
    secondId: secondId && secondId !== firstId ? secondId : team?.secondDoctorId && team.secondDoctorId !== firstId ? team.secondDoctorId : secondId,
  };
}

export function isProjectDoctor(
  state: AppState,
  user: User | null | undefined,
  teamOrId: Team | string | null | undefined
): boolean {
  if (!user || user.role !== 'doctor') return false;
  const team = typeof teamOrId === 'string' ? getTeamById(state, teamOrId) : teamOrId;
  if (!team) return false;
  if (team.doctorId === user.id || team.secondDoctorId === user.id) return true;
  const reg = state.registrations.find((r) => r.teamId === team.id);
  const ids = getRegistrationDoctorIds(state, reg);
  return ids.firstId === user.id || ids.secondId === user.id;
}

export function getTeamMembers(state: AppState, teamId: string): User[] {
  return state.users.filter(
    (u) =>
      u.teamId === teamId &&
      (u.role === 'leader' || (u.role === 'student' && isStudentActive(u, state)))
  );
}

export function getVisibleTasks(
  state: AppState,
  user: User,
  teamIdOverride?: string
): TaskItem[] {
  if (isInactiveStudent(user, state)) return [];
  const teamId = resolveTeamId(state, user, teamIdOverride);
  if (isOutsideDoctorScope(state, user, teamId)) return [];
  const teamTasks = state.tasks.filter((t) => t.teamId === teamId);
  if (can(user, 'tasks.view_all', state.rolePermissions)) {
    return teamTasks;
  }
  return teamTasks.filter((t) => t.assigneeId === user.id);
}

export function getVisibleSubmissions(
  state: AppState,
  user: User,
  teamIdOverride?: string
): SubmissionItem[] {
  if (isInactiveStudent(user, state)) return [];
  const teamId = resolveTeamId(state, user, teamIdOverride);
  if (isOutsideDoctorScope(state, user, teamId)) return [];
  const teamSubs = state.submissions.filter((s) => s.teamId === teamId);
  if (can(user, 'submissions.view_all', state.rolePermissions)) {
    return teamSubs;
  }
  return teamSubs.filter((s) => s.submitterId === user.id);
}

export function getTeamMeetings(
  state: AppState,
  teamId: string,
  viewer?: User | null
): MeetingItem[] {
  if (viewer && (isInactiveStudent(viewer, state) || isOutsideDoctorScope(state, viewer, teamId))) {
    return [];
  }
  return state.meetings.filter((m) => m.teamId === teamId);
}

export function getVisibleChatMessages(
  state: AppState,
  viewer: User | null | undefined,
  teamId: string
): ChatMessage[] {
  if (!viewer || isInactiveStudent(viewer, state) || isOutsideDoctorScope(state, viewer, teamId)) {
    return [];
  }
  return state.chatMessages.filter((m) => m.teamId === teamId);
}

export function getNextApprovedMeeting(
  state: AppState,
  teamId: string,
  viewer?: User | null
): MeetingItem | null {
  if (viewer && (isInactiveStudent(viewer, state) || isOutsideDoctorScope(state, viewer, teamId))) {
    return null;
  }
  const approved = state.meetings
    .filter((m) => m.teamId === teamId && m.status === 'approved')
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  return approved[0] ?? null;
}

export function searchDirectoryByCode(state: AppState, rawQuery: string): User[] {
  const normalized = normalizeDigits(rawQuery).toLowerCase();
  if (!normalized) return [];
  return state.users.filter((person) =>
    normalizeDigits(person.code).toLowerCase().includes(normalized)
  );
}

// ---------- Auth Actions ----------

export function loginWithRole(state: AppState, role: UserRole, identifier?: string): ActionResult {
  let user: User | undefined;
  const trimmed = identifier?.trim();
  if (trimmed) {
    const normCode = normalizeDigits(trimmed).toLowerCase();
    user = state.users.find(
      (u) =>
        u.role === role &&
        (u.email.toLowerCase() === trimmed.toLowerCase() ||
          normalizeDigits(u.code).toLowerCase() === normCode)
    );
    if (!user) {
      // Also check if user exists in another role or doesn't exist
      const anyMatch = state.users.find(
        (u) =>
          u.email.toLowerCase() === trimmed.toLowerCase() ||
          normalizeDigits(u.code).toLowerCase() === normCode
      );
      if (anyMatch && anyMatch.role !== role) {
        return {
          ok: false,
          error: 'هذا الحساب مسجل ببوابة دور مختلف. يرجى اختيار البوابة المطابقة لدورك.',
          state,
        };
      }
      return { ok: false, error: 'بيانات الدخول غير مطابقة لأي حساب مسجل في هذه البوابة.', state };
    }
  } else {
    const creds = PORTAL_CREDENTIALS[role];
    user =
      state.users.find((u) => u.id === creds.userId) ??
      state.users.find((u) => u.role === role && u.status === 'active') ??
      state.users.find((u) => u.role === role);
  }

  if (!user) {
    return { ok: false, error: 'تعذر العثور على بيانات الحساب.', state };
  }
  if (user.status === 'disabled') {
    return {
      ok: false,
      error: 'تم تعطيل هذا الحساب من قبل إدارة المنصة ولا يمكنه تسجيل الدخول.',
      state,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      currentUserId: user.id,
    },
  };
}

export function logoutUser(state: AppState): AppState {
  return {
    ...state,
    currentUserId: null,
  };
}

// ---------- Core Portal Actions (Permission-Driven via can()) ----------

export function createTaskAction(
  state: AppState,
  actor: User,
  payload: {
    teamId?: string;
    title: string;
    description: string;
    assigneeId: string;
    dueDate: string;
    priority: TaskPriority;
  }
): ActionResult {
  return createBulkTasksAction(state, actor, { ...payload, assigneeIds: [payload.assigneeId] });
}

export function createBulkTasksAction(
  state: AppState,
  actor: User,
  payload: {
    teamId?: string;
    title: string;
    description: string;
    assigneeIds: string[];
    dueDate: string;
    priority: TaskPriority;
  }
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد بانتظار اعتماد الدكتور لاستمارة المشروع.', state };
  }
  if (!can(actor, 'tasks.create', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إنشاء مهام جديدة.', state };
  }
  const teamId = resolveTeamId(state, actor, payload.teamId);
  if (!isProjectDoctor(state, actor, teamId) && actor.role !== 'admin') {
    const team = getTeamById(state, teamId);
    const isOwnTeam = Boolean(actor.teamId && actor.teamId === teamId && team);
    if (!isOwnTeam) {
      return { ok: false, error: 'لا يمكنك إنشاء مهام خارج فريقك أو مشروعك.', state };
    }
  }
  const title = payload.title.trim();
  const description = payload.description.trim();
  if (!title) {
    return { ok: false, error: 'يرجى إدخال عنوان المهمة.', state };
  }
  if (!description) {
    return { ok: false, error: 'يرجى إدخال وصف المهمة.', state };
  }
  const uniqueAssignees = Array.from(new Set(payload.assigneeIds.filter(Boolean)));
  if (uniqueAssignees.length === 0) {
    return { ok: false, error: 'يرجى اختيار الطالب المسند إليه المهمة أو كل طلاب الفريق.', state };
  }
  if (!payload.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(payload.dueDate)) {
    return { ok: false, error: 'يرجى تحديد اليوم النهائي للتسليم بتاريخ صحيح.', state };
  }
  for (const assigneeId of uniqueAssignees) {
    const assigneeExists = state.users.some(
      (u) =>
        u.id === assigneeId &&
        u.teamId === teamId &&
        (u.role === 'leader' || (u.role === 'student' && isStudentActive(u, state)))
    );
    if (!assigneeExists) {
      return { ok: false, error: 'أحد الأعضاء المحددين غير نشط أو غير مسجل ضمن أعضاء هذا الفريق المعتمد.', state };
    }
  }

  const baseTs = Date.now();
  const newTasks: TaskItem[] = uniqueAssignees.map((assigneeId, idx) => ({
    id: `t-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    teamId,
    title,
    description,
    assigneeId,
    dueDate: payload.dueDate,
    priority: payload.priority,
    status: 'todo',
    createdAt: new Date().toISOString().slice(0, 10),
  }));

  return {
    ok: true,
    state: {
      ...state,
      tasks: [...newTasks, ...state.tasks],
    },
  };
}

export function transitionTaskStatusAction(
  state: AppState,
  actor: User,
  taskId: string,
  toStatus: TaskStatus
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد بانتظار اعتماد الدكتور لاستمارة المشروع.', state };
  }
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) {
    return { ok: false, error: 'المهمة غير موجودة.', state };
  }
  if (isOutsideDoctorScope(state, actor, task.teamId)) {
    return { ok: false, error: 'لا يمكنك تعديل مهام خارج مشروعك.', state };
  }
  if (!can(actor, 'tasks.view_all', state.rolePermissions) && task.assigneeId !== actor.id) {
    return { ok: false, error: 'لا يمكنك تعديل مهمة غير مسندة إليك.', state };
  }
  if (!canTransitionTaskStatus(actor, task.status, toStatus, state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية تنفيذ هذا الانتقال لحالة المهمة.', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status: toStatus } : t)),
    },
  };
}

export function createSubmissionAction(
  state: AppState,
  actor: User,
  payload: { fileName: string; fileSizeLabel: string; notes: string; filePath?: string }
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد بانتظار اعتماد الدكتور لاستمارة المشروع.', state };
  }
  if (!can(actor, 'submissions.upload', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية رفع التسليمات.', state };
  }
  const fileName = payload.fileName.trim();
  const notes = payload.notes.trim();
  if (!fileName) {
    return { ok: false, error: 'يرجى اختيار ملف التسليم أولاً.', state };
  }
  if (!notes) {
    return { ok: false, error: 'حقل ملاحظات التسليم إلزامي ولا يمكن تركه فارغاً.', state };
  }

  const teamId = resolveTeamId(state, actor);
  const nowDate = new Date().toISOString().slice(0, 10);
  const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const newSubmission: SubmissionItem = {
    id,
    teamId,
    submitterId: actor.id,
    fileName,
    fileSizeLabel: payload.fileSizeLabel || '1.2 MB',
    notes,
    submittedAt: nowDate,
    status: 'under_review',
    ...(payload.filePath ? { filePath: payload.filePath } : {}),
  };

  const newNotification: SubmissionNotification = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    teamId,
    submissionId: id,
    submitterId: actor.id,
    submitterName: actor.name,
    fileName,
    createdAt: `${nowDate} · الآن`,
    readByIds: [],
  };

  return {
    ok: true,
    state: {
      ...state,
      submissions: [newSubmission, ...state.submissions],
      notifications: [newNotification, ...state.notifications],
    },
  };
}

export function reviewSubmissionAction(
  state: AppState,
  actor: User,
  submissionId: string,
  decision: Exclude<SubmissionStatus, 'under_review'>,
  comment?: string
): ActionResult {
  if (!can(actor, 'submissions.decide', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية تقييم التسليمات.', state };
  }
  const target = state.submissions.find((s) => s.id === submissionId);
  if (!target) {
    return { ok: false, error: 'التسليم غير موجود.', state };
  }
  if (isOutsideDoctorScope(state, actor, target.teamId)) {
    return { ok: false, error: 'لا يمكنك تقييم تسليمات خارج مشروعك.', state };
  }

  let nextFeedbacks = state.feedbacks;
  const trimmedComment = comment?.trim();
  if (can(actor, 'feedback.write', state.rolePermissions) && trimmedComment) {
    nextFeedbacks = [
      {
        id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        teamId: target.teamId,
        authorId: actor.id,
        authorName: actor.name,
        targetType: 'submission',
        targetTitle: `ملف: ${target.fileName}`,
        comment: trimmedComment,
        createdAt: new Date().toISOString().slice(0, 10),
        resolved: false,
      },
      ...state.feedbacks,
    ];
  }

  return {
    ok: true,
    state: {
      ...state,
      submissions: state.submissions.map((s) =>
        s.id === submissionId ? { ...s, status: decision } : s
      ),
      feedbacks: nextFeedbacks,
    },
  };
}

export function createFeedbackAction(
  state: AppState,
  actor: User,
  payload: { teamId?: string; targetType: 'submission' | 'task'; targetTitle: string; comment: string }
): ActionResult {
  if (!can(actor, 'feedback.write', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إضافة ملاحظات.', state };
  }
  const targetTitle = payload.targetTitle.trim();
  const comment = payload.comment.trim();
  if (!targetTitle) return { ok: false, error: 'يرجى تحديد عنوان الملف أو المهمة.', state };
  if (!comment) return { ok: false, error: 'يرجى كتابة نص الملاحظة.', state };

  const teamId = resolveTeamId(state, actor, payload.teamId);
  if (isOutsideDoctorScope(state, actor, teamId)) {
    return { ok: false, error: 'لا يمكنك إضافة ملاحظات خارج مشروعك.', state };
  }
  const entry: FeedbackItem = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    teamId,
    authorId: actor.id,
    authorName: actor.name,
    targetType: payload.targetType,
    targetTitle,
    comment,
    createdAt: new Date().toISOString().slice(0, 10),
    resolved: false,
  };
  return {
    ok: true,
    state: {
      ...state,
      feedbacks: [entry, ...state.feedbacks],
    },
  };
}

export function markNotificationReadAction(
  state: AppState,
  actor: User,
  notificationId: string
): AppState {
  return {
    ...state,
    notifications: state.notifications.map((n) =>
      n.id === notificationId && !n.readByIds.includes(actor.id)
        ? { ...n, readByIds: [...n.readByIds, actor.id] }
        : n
    ),
  };
}

export function createMeetingAction(
  state: AppState,
  actor: User,
  payload: { teamId?: string; title: string; date: string; link: string }
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد بانتظار اعتماد الدكتور لاستمارة المشروع.', state };
  }
  if (!can(actor, 'meetings.add', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إضافة اجتماعات.', state };
  }
  const title = payload.title.trim();
  if (!title) {
    return { ok: false, error: 'يرجى إدخال عنوان الاجتماع.', state };
  }
  if (!payload.date) {
    return { ok: false, error: 'يرجى تحديد تاريخ ووقت الاجتماع.', state };
  }
  const linkCheck = validateHttpsUrl(payload.link);
  if (!linkCheck.valid) {
    return { ok: false, error: linkCheck.error, state };
  }

  const teamId = resolveTeamId(state, actor, payload.teamId);
  if (isOutsideDoctorScope(state, actor, teamId)) {
    return { ok: false, error: 'لا يمكنك إضافة اجتماعات خارج مشروعك.', state };
  }
  const autoApproved = can(actor, 'meetings.approve', state.rolePermissions);
  const newMeeting: MeetingItem = {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    teamId,
    title,
    date: payload.date,
    link: payload.link.trim(),
    createdById: actor.id,
    createdByName: actor.name,
    status: autoApproved ? 'approved' : 'pending',
  };

  return {
    ok: true,
    state: {
      ...state,
      meetings: [newMeeting, ...state.meetings],
    },
  };
}

export function approveMeetingAction(
  state: AppState,
  actor: User,
  meetingId: string
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد.', state };
  }
  if (!can(actor, 'meetings.approve', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية اعتماد الاجتماعات.', state };
  }
  const targetMeeting = state.meetings.find((m) => m.id === meetingId);
  if (!targetMeeting) {
    return { ok: false, error: 'الاجتماع غير موجود.', state };
  }
  if (isOutsideDoctorScope(state, actor, targetMeeting.teamId)) {
    return { ok: false, error: 'لا يمكنك اعتماد اجتماعات خارج مشروعك.', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      meetings: state.meetings.map((m) =>
        m.id === meetingId ? { ...m, status: 'approved' } : m
      ),
    },
  };
}

export function deleteMeetingAction(
  state: AppState,
  actor: User,
  meetingId: string
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد.', state };
  }
  if (!can(actor, 'meetings.delete', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية حذف الاجتماعات.', state };
  }
  const targetMeeting = state.meetings.find((m) => m.id === meetingId);
  if (!targetMeeting) {
    return { ok: false, error: 'الاجتماع غير موجود.', state };
  }
  if (isOutsideDoctorScope(state, actor, targetMeeting.teamId)) {
    return { ok: false, error: 'لا يمكنك حذف اجتماعات خارج مشروعك.', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      meetings: state.meetings.filter((m) => m.id !== meetingId),
    },
  };
}

export function toggleFeedbackResolvedAction(
  state: AppState,
  actor: User,
  feedbackId: string
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد بانتظار اعتماد الدكتور لاستمارة المشروع.', state };
  }
  if (!can(actor, 'feedback.view', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية تحديث حالة الملاحظة.', state };
  }
  const targetFeedback = state.feedbacks.find((f) => f.id === feedbackId);
  if (!targetFeedback) {
    return { ok: false, error: 'الملاحظة غير موجودة.', state };
  }
  if (isOutsideDoctorScope(state, actor, targetFeedback.teamId)) {
    return { ok: false, error: 'لا يمكنك تحديث ملاحظات خارج مشروعك.', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      feedbacks: state.feedbacks.map((f) =>
        f.id === feedbackId ? { ...f, resolved: !f.resolved } : f
      ),
    },
  };
}

function chatAccessError(
  state: AppState,
  actor: User,
  teamId: string | null | undefined
): string | null {
  if (isInactiveStudent(actor, state)) {
    return 'لا يمكن إرسال رسائل قبل اعتماد استمارة تسجيل المشروع من الدكتور.';
  }
  if (!can(actor, 'chat.use', state.rolePermissions)) {
    return 'ليست لديك صلاحية استخدام المحادثة الجماعية.';
  }
  if (!teamId || isOutsideDoctorScope(state, actor, teamId)) {
    return 'لا يمكنك المشاركة في محادثة مشروع لا تشرف عليه.';
  }
  const team = getTeamById(state, teamId);
  if (
    !team ||
    (!team.chatMemberIds.includes(actor.id) &&
      !isProjectDoctor(state, actor, teamId) &&
      actor.role !== 'admin')
  ) {
    return 'لست عضواً في هذه المجموعة.';
  }
  return null;
}

function chatTimestamp(): string {
  const now = new Date();
  const hours24 = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

function chatUid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '🎉'] as const;

export function sendChatMessageAction(
  state: AppState,
  actor: User,
  rawText: string,
  teamIdOverride?: string,
  extra?: Partial<Pick<ChatMessage, 'messageType' | 'attachmentPath' | 'attachmentName' | 'attachmentMime' | 'attachmentSize' | 'audioDurationSec'>>
): ActionResult {
  const teamId = resolveTeamId(state, actor, teamIdOverride);
  const accessError = chatAccessError(state, actor, teamId);
  if (accessError) return { ok: false, error: accessError, state };
  const text = rawText.trim();
  const type = extra?.messageType ?? 'text';
  if (!text && (type === 'text' || type === 'poll')) {
    return { ok: false, error: 'لا يمكن إرسال رسالة فارغة.', state };
  }
  if (type === 'file' && !extra?.attachmentPath) {
    return { ok: false, error: 'تعذر إرفاق الملف.', state };
  }
  if (type === 'audio' && !extra?.attachmentPath) {
    return { ok: false, error: 'تعذر إرسال التسجيل الصوتي.', state };
  }

  const roleSuffix =
    actor.role === 'doctor' ? ' (المشرف)' : actor.role === 'leader' ? ' (قائد الفريق)' : '';

  const newMessage: ChatMessage = {
    id: chatUid('msg'),
    teamId,
    senderId: actor.id,
    senderName: `${actor.name}${roleSuffix}`,
    senderRole: actor.role,
    text,
    timestamp: chatTimestamp(),
    createdAt: new Date().toISOString(),
    ...(type !== 'text' ? { messageType: type } : {}),
    ...(extra?.attachmentPath ? { attachmentPath: extra.attachmentPath } : {}),
    ...(extra?.attachmentName ? { attachmentName: extra.attachmentName } : {}),
    ...(extra?.attachmentMime ? { attachmentMime: extra.attachmentMime } : {}),
    ...(extra?.attachmentSize != null ? { attachmentSize: extra.attachmentSize } : {}),
    ...(extra?.audioDurationSec != null ? { audioDurationSec: extra.audioDurationSec } : {}),
  };

  return {
    ok: true,
    state: {
      ...state,
      chatMessages: [...state.chatMessages, newMessage],
    },
  };
}

export function canDeleteChatMessage(state: AppState, actor: User | null, msg: ChatMessage): boolean {
  if (!actor) return false;
  if (actor.role === 'admin' || msg.senderId === actor.id) return true;
  return isProjectDoctor(state, actor, msg.teamId);
}

function chatMessageCreatedMs(msg: ChatMessage): number | null {
  if (msg.createdAt) {
    const t = new Date(msg.createdAt).getTime();
    if (Number.isFinite(t)) return t;
  }
  const m = /^msg-(\d{10,})-/.exec(msg.id);
  if (m) {
    const t = Number(m[1]);
    if (Number.isFinite(t)) return t;
  }
  return null;
}

export function canEditChatMessage(actor: User | null, msg: ChatMessage, nowMs = Date.now()): boolean {
  if (!actor || msg.senderId !== actor.id) return false;
  if (msg.messageType && msg.messageType !== 'text') return false;
  const created = chatMessageCreatedMs(msg);
  if (created == null) return false;
  return nowMs - created <= 60 * 60 * 1000;
}

export function deleteChatMessageAction(
  state: AppState,
  actor: User,
  messageId: string
): ActionResult {
  const msg = state.chatMessages.find((m) => m.id === messageId);
  if (!msg) return { ok: false, error: 'الرسالة غير موجودة.', state };
  const accessError = chatAccessError(state, actor, msg.teamId);
  if (accessError) return { ok: false, error: accessError, state };
  if (!canDeleteChatMessage(state, actor, msg)) {
    return { ok: false, error: 'يمكنك حذف رسالتك فقط، أو حذف رسائل فريقك إذا كنت دكتور المشروع أو أدمن.', state };
  }
  const pollIds = new Set(
    (state.chatPolls ?? []).filter((p) => p.messageId === messageId).map((p) => p.id)
  );
  return {
    ok: true,
    state: {
      ...state,
      chatMessages: state.chatMessages.filter((m) => m.id !== messageId),
      chatReactions: (state.chatReactions ?? []).filter((r) => r.messageId !== messageId),
      chatPolls: (state.chatPolls ?? []).filter((p) => p.messageId !== messageId),
      chatPollVotes: (state.chatPollVotes ?? []).filter((v) => !pollIds.has(v.pollId)),
    },
  };
}

export function editChatMessageAction(
  state: AppState,
  actor: User,
  messageId: string,
  rawText: string,
  nowMs = Date.now()
): ActionResult {
  const msg = state.chatMessages.find((m) => m.id === messageId);
  if (!msg) return { ok: false, error: 'الرسالة غير موجودة.', state };
  const accessError = chatAccessError(state, actor, msg.teamId);
  if (accessError) return { ok: false, error: accessError, state };
  if (msg.senderId !== actor.id) return { ok: false, error: 'يمكن تعديل رسالتك أنت فقط.', state };
  if (msg.messageType && msg.messageType !== 'text') return { ok: false, error: 'تعديل النص متاح للرسائل النصية فقط.', state };
  const created = chatMessageCreatedMs(msg);
  if (created == null || nowMs - created > 60 * 60 * 1000) {
    return { ok: false, error: 'انتهت مهلة تعديل الرسالة (ساعة واحدة).', state };
  }
  const text = rawText.trim();
  if (!text) return { ok: false, error: 'اكتب نص الرسالة قبل الإرسال.', state };
  if (text === msg.text) return { ok: true, state };
  return {
    ok: true,
    state: {
      ...state,
      chatMessages: state.chatMessages.map((m) =>
        m.id === messageId ? { ...m, text, editedAt: new Date(nowMs).toISOString() } : m
      ),
    },
  };
}
export function toggleChatReactionAction(
  state: AppState,
  actor: User,
  messageId: string,
  emoji: string
): ActionResult {
  const msg = state.chatMessages.find((m) => m.id === messageId);
  if (!msg) return { ok: false, error: 'الرسالة غير موجودة.', state };
  const accessError = chatAccessError(state, actor, msg.teamId);
  if (accessError) return { ok: false, error: accessError, state };
  if (!(CHAT_REACTION_EMOJIS as readonly string[]).includes(emoji)) {
    return { ok: false, error: 'رمز التفاعل غير مدعوم.', state };
  }
  const existing = (state.chatReactions ?? []).find(
    (r) => r.messageId === messageId && r.userId === actor.id && r.emoji === emoji
  );
  const reactions = existing
    ? (state.chatReactions ?? []).filter((r) => r.id !== existing.id)
    : [
        ...(state.chatReactions ?? []),
        {
          id: chatUid('react'),
          messageId,
          userId: actor.id,
          emoji,
          createdAt: new Date().toISOString(),
        },
      ];
  return { ok: true, state: { ...state, chatReactions: reactions } };
}

export function createChatPollAction(
  state: AppState,
  actor: User,
  rawQuestion: string,
  rawOptions: string[],
  isMultiple: boolean,
  teamIdOverride?: string
): ActionResult {
  const teamId = resolveTeamId(state, actor, teamIdOverride);
  const accessError = chatAccessError(state, actor, teamId);
  if (accessError) return { ok: false, error: accessError, state };
  const question = rawQuestion.trim();
  const options = rawOptions.map((o) => o.trim()).filter(Boolean);
  if (!question) return { ok: false, error: 'اكتب سؤال الاستطلاع أولاً.', state };
  if (options.length < 2 || options.length > 6) {
    return { ok: false, error: 'الاستطلاع يحتاج من 2 إلى 6 خيارات.', state };
  }
  const pollId = chatUid('poll');
  const messageId = chatUid('msg');
  const createdAt = new Date().toISOString();
  const roleSuffix =
    actor.role === 'doctor' ? ' (المشرف)' : actor.role === 'leader' ? ' (قائد الفريق)' : '';
  const poll: ChatPoll = {
    id: pollId,
    messageId,
    teamId,
    question,
    options: options.map((text, i) => ({ id: `opt-${i + 1}`, text })),
    isMultiple,
    isClosed: false,
    createdBy: actor.id,
    createdAt,
  };
  const msg: ChatMessage = {
    id: messageId,
    teamId,
    senderId: actor.id,
    senderName: `${actor.name}${roleSuffix}`,
    senderRole: actor.role,
    text: question,
    timestamp: chatTimestamp(),
    messageType: 'poll',
  };
  return {
    ok: true,
    state: {
      ...state,
      chatMessages: [...state.chatMessages, msg],
      chatPolls: [...(state.chatPolls ?? []), poll],
    },
  };
}

export function voteChatPollAction(
  state: AppState,
  actor: User,
  pollId: string,
  optionId: string
): ActionResult {
  const poll = (state.chatPolls ?? []).find((p) => p.id === pollId);
  if (!poll) return { ok: false, error: 'الاستطلاع غير موجود.', state };
  const accessError = chatAccessError(state, actor, poll.teamId);
  if (accessError) return { ok: false, error: accessError, state };
  if (poll.isClosed) return { ok: false, error: 'هذا الاستطلاع مغلق.', state };
  if (!poll.options.some((o) => o.id === optionId)) {
    return { ok: false, error: 'الخيار غير موجود.', state };
  }
  const myVotes = (state.chatPollVotes ?? []).filter(
    (v) => v.pollId === pollId && v.userId === actor.id
  );
  const already = myVotes.some((v) => v.optionId === optionId);
  let votes = state.chatPollVotes ?? [];
  if (!poll.isMultiple) {
    votes = votes.filter((v) => !(v.pollId === pollId && v.userId === actor.id));
    if (!already) {
      votes = [
        ...votes,
        {
          id: chatUid('vote'),
          pollId,
          optionId,
          userId: actor.id,
          createdAt: new Date().toISOString(),
        },
      ];
    }
  } else if (already) {
    votes = votes.filter((v) => !(v.pollId === pollId && v.userId === actor.id && v.optionId === optionId));
  } else {
    votes = [
      ...votes,
      {
        id: chatUid('vote'),
        pollId,
        optionId,
        userId: actor.id,
        createdAt: new Date().toISOString(),
      },
    ];
  }
  return { ok: true, state: { ...state, chatPollVotes: votes } };
}

export function closeChatPollAction(
  state: AppState,
  actor: User,
  pollId: string
): ActionResult {
  const poll = (state.chatPolls ?? []).find((p) => p.id === pollId);
  if (!poll) return { ok: false, error: 'الاستطلاع غير موجود.', state };
  const accessError = chatAccessError(state, actor, poll.teamId);
  if (accessError) return { ok: false, error: accessError, state };
  const team = getTeamById(state, poll.teamId);
  const canClose =
    actor.role === 'admin' ||
    poll.createdBy === actor.id ||
    isProjectDoctor(state, actor, poll.teamId) ||
    team?.leaderId === actor.id;
  if (!canClose) {
    return { ok: false, error: 'فقط من أنشأ الاستطلاع أو قائد الفريق أو الدكتور المشرف يمكنه إغلاقه.', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      chatPolls: (state.chatPolls ?? []).map((p) => (p.id === pollId ? { ...p, isClosed: true } : p)),
    },
  };
}

export function canManageTeamChatImage(
  state: AppState,
  actor: User | null,
  teamId: string
): boolean {
  if (!actor) return false;
  if (actor.role === 'admin') return true;
  const team = getTeamById(state, teamId);
  if (!team) return false;
  return team.leaderId === actor.id || isProjectDoctor(state, actor, teamId);
}

export function updateTeamChatImageAction(
  state: AppState,
  actor: User,
  teamId: string,
  imagePath: string | null
): ActionResult {
  const team = getTeamById(state, teamId);
  if (!team) return { ok: false, error: 'الفريق غير موجود.', state };
  if (!canManageTeamChatImage(state, actor, teamId)) {
    return { ok: false, error: 'فقط قائد الفريق أو الدكتور المشرف أو الأدمن يمكنه تغيير صورة الجروب.', state };
  }
  return {
    ok: true,
    state: {
      ...state,
      teams: state.teams.map((t) =>
        t.id === teamId ? { ...t, chatImagePath: imagePath ?? undefined } : t
      ),
    },
  };
}

export function updateProfileSelfAction(
  state: AppState,
  actor: User,
  fields: { avatarPath?: string | null; bio?: string | null }
): ActionResult {
  const avatarPath = fields.avatarPath === undefined ? actor.avatarPath : fields.avatarPath || undefined;
  const bio = fields.bio === undefined ? actor.bio : fields.bio?.trim().slice(0, 300) || undefined;
  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) =>
        u.id === actor.id
          ? { ...u, avatarPath, bio }
          : u
      ),
    },
  };
}

export function updateProfilePhoneAction(
  state: AppState,
  actor: User,
  rawPhone: string
): ActionResult {
  const phone = normalizeDigits(rawPhone).replace(/[^\d+\s-]/g, '').trim().slice(0, 25);
  if (phone && phone.length < 8) {
    return { ok: false, error: 'اكتب رقم موبايل صحيح أو اتركه فارغاً.', state };
  }
  const existing = (state.profilePrivate ?? []).find((p) => p.userId === actor.id);
  const list = state.profilePrivate ?? [];
  const next = phone
    ? existing
      ? list.map((p) => (p.userId === actor.id ? { ...p, phone } : p))
      : [...list, { userId: actor.id, phone }]
    : list.filter((p) => p.userId !== actor.id);
  return { ok: true, state: { ...state, profilePrivate: next } };
}

export function isStudentReservationActive(
  state: AppState,
  user: User,
  excludeTeamId?: string | null
): { kind: 'none' | 'active_other_team' | 'reserved_other_form' | 'other_leader'; error?: string } {
  if (user.role === 'leader') {
    if (user.teamId && user.teamId !== excludeTeamId) {
      return { kind: 'other_leader', error: 'لا يمكن إدخال كود قائد فريق آخر في هذه الاستمارة' };
    }
    const targetTeam = excludeTeamId ? getTeamById(state, excludeTeamId) : undefined;
    if (targetTeam?.leaderId && targetTeam.leaderId !== user.id) {
      return { kind: 'other_leader', error: 'لا يمكن إدخال كود قائد فريق آخر في هذه الاستمارة' };
    }
  }

  const normCode = normalizeDigits(user.code).trim().toLowerCase();
  const reservation = (state.reservations ?? []).find(
    (r) =>
      (normalizeDigits(r.studentCode).trim().toLowerCase() === normCode || r.userId === user.id) &&
      r.teamId !== excludeTeamId
  );
  if (reservation) {
    const linkedReg = state.registrations.find((reg) => reg.id === reservation.registrationId);
    if (linkedReg?.status === 'approved') {
      return { kind: 'active_other_team', error: 'الطالب مسجل في فريق آخر' };
    }
    return { kind: 'reserved_other_form', error: 'الطالب محجوز في استمارة أخرى قيد المراجعة' };
  }

  if (user.teamId !== null && user.teamId !== excludeTeamId) {
    const teamReg = state.registrations.find((reg) => reg.teamId === user.teamId);
    if (teamReg && (teamReg.status === 'pending' || teamReg.status === 'needs_edit')) {
      return { kind: 'reserved_other_form', error: 'الطالب محجوز في استمارة أخرى قيد المراجعة' };
    }
    if (teamReg && teamReg.status === 'rejected') {
      // Reservations were released when the registration was rejected
      return { kind: 'none' };
    }
    return { kind: 'active_other_team', error: 'الطالب مسجل في فريق آخر' };
  }

  return { kind: 'none' };
}

export function compactRegistrationRows(
  rows: RegistrationStudentRow[],
  removeUserIds: string[],
  removeCodes: string[] = []
): RegistrationStudentRow[] {
  const normRemoveCodes = new Set(removeCodes.map((c) => normalizeDigits(c).trim().toLowerCase()));
  const kept = rows.filter((row) => {
    const normCode = normalizeDigits(row.studentCode).trim().toLowerCase();
    const isEmpty = !row.userId && !normCode;
    if (isEmpty) return false;
    if (row.userId && removeUserIds.includes(row.userId)) return false;
    if (normCode && normRemoveCodes.has(normCode)) return false;
    return true;
  });

  return Array.from({ length: MAX_TEAM_STUDENTS }, (_, idx) => {
    const existing = kept[idx];
    if (existing) {
      return {
        ...existing,
        rowNumber: idx + 1,
      };
    }
    return {
      rowNumber: idx + 1,
      userId: null,
      studentCode: '',
      studentName: '',
      phone: '',
      registrationDate: '',
    };
  });
}

export function assignStudentToTeam(
  state: AppState,
  code: string,
  teamId: string | null,
  options?: {
    actor?: User;
    reason?: string;
    skipLeaderGuard?: boolean;
    skipAudit?: boolean;
    skipHistory?: boolean;
  }
): ActionResult {
  const normCode = normalizeDigits(code).trim().toLowerCase();
  if (!normCode) {
    return { ok: false, error: 'يرجى إدخال كود الطالب.', state };
  }
  const user = state.users.find(
    (u) =>
      (u.role === 'student' || u.role === 'leader') &&
      normalizeDigits(u.code).trim().toLowerCase() === normCode
  );
  if (!user) {
    return { ok: false, error: 'الكود غير مسجل', state };
  }

  if (teamId === null) {
    if (
      !options?.skipLeaderGuard &&
      (user.role === 'leader' || state.teams.some((t) => t.leaderId === user.id))
    ) {
      return {
        ok: false,
        error: 'لا يمكن لقائد الفريق مغادرة الفريق قبل نقل القيادة إلى عضو آخر.',
        state,
      };
    }

    const nextTeams = state.teams.map((t) => ({
      ...t,
      chatMemberIds: t.chatMemberIds.filter((id) => id !== user.id),
    }));

    return {
      ok: true,
      state: {
        ...state,
        users: state.users.map((u) => (u.id === user.id ? { ...u, teamId: null } : u)),
        teams: nextTeams,
      },
    };
  }

  const targetTeam = getTeamById(state, teamId);
  if (!targetTeam) {
    return { ok: false, error: 'الفريق المحدد غير موجود.', state };
  }

  const conflict = isStudentReservationActive(state, user, teamId);
  if (conflict.kind !== 'none') {
    return { ok: false, error: conflict.error || 'الطالب مسجل في فريق آخر', state };
  }

  if (
    !targetTeam.chatMemberIds.includes(user.id) &&
    targetTeam.chatMemberIds.length >= MAX_GROUP_MEMBERS
  ) {
    return {
      ok: false,
      error: `المجموعة مكتملة (الحد الأقصى ${MAX_GROUP_MEMBERS} عضواً بما فيهم الدكتور).`,
      state,
    };
  }

  const oldTeamId = user.teamId && user.teamId !== teamId ? user.teamId : null;
  const nextTeams = state.teams.map((t) => {
    if (oldTeamId && t.id === oldTeamId) {
      return {
        ...t,
        chatMemberIds: t.chatMemberIds.filter((id) => id !== user.id),
      };
    }
    if (t.id === teamId) {
      return {
        ...t,
        chatMemberIds: t.chatMemberIds.includes(user.id)
          ? t.chatMemberIds
          : [...t.chatMemberIds, user.id],
      };
    }
    return t;
  });

  // If moving out of a rejected team, remove from old rejected registration rows cleanly
  const nextRegistrations = oldTeamId
    ? state.registrations.map((reg) =>
        reg.teamId === oldTeamId && reg.status === 'rejected'
          ? { ...reg, students: compactRegistrationRows(reg.students, [user.id], [user.code]) }
          : reg
      )
    : state.registrations;

  const isNewTeamJoin = user.teamId !== teamId;
  const today = getTodayIsoDate();
  let nextHistory = state.membershipHistory ?? [];
  if (isNewTeamJoin && !options?.skipHistory) {
    const joinEntry: MembershipHistoryEntry = {
      id: `mh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      studentCode: user.code,
      studentName: user.name,
      teamId: targetTeam.id,
      teamCode: targetTeam.code,
      teamTitle: targetTeam.title,
      action: 'joined',
      reason: options?.reason || 'انضمام إلى الفريق',
      actorName: options?.actor?.name || 'النظام الأكاديمي',
      joinedAt: today,
    };
    nextHistory = [joinEntry, ...nextHistory];
  }

  let nextAudit = state.auditLogs;
  if (isNewTeamJoin && options?.actor && !options?.skipAudit) {
    nextAudit = appendAudit(
      state,
      options.actor,
      'membership_join',
      `${user.name} (${user.code})`,
      `تسجيل الطالب في فريق ${targetTeam.code} (${targetTeam.title}).`,
      user.id
    );
  }

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) => (u.id === user.id ? { ...u, teamId } : u)),
      teams: nextTeams,
      registrations: nextRegistrations,
      membershipHistory: nextHistory,
      auditLogs: nextAudit,
    },
  };
}

export function isFormerTeamMember(
  state: AppState,
  userId: string,
  teamId: string
): boolean {
  if (!userId || !teamId) return false;
  const team = getTeamById(state, teamId);
  if (team?.doctorId === userId || team?.secondDoctorId === userId) return false;
  const user = state.users.find((u) => u.id === userId);
  if (user && (user.role === 'doctor' || user.role === 'admin')) return false;
  if (user && user.teamId === teamId) return false;
  return (state.membershipHistory ?? []).some(
    (h) =>
      h.userId === userId &&
      h.teamId === teamId &&
      (h.action === 'left' || h.action === 'removed' || h.action === 'moved')
  );
}

export function checkDuplicateProjectName(
  state: AppState,
  rawName: string,
  excludeTeamId?: string | null
): string | null {
  const norm = rawName.trim().toLowerCase();
  if (!norm) return null;
  const dupReg = state.registrations.find(
    (r) =>
      r.teamId !== excludeTeamId &&
      r.status !== 'rejected' &&
      r.projectName.trim().toLowerCase() === norm
  );
  if (dupReg) {
    return `تنبيه: اسم المشروع "${dupReg.projectName}" مستخدم بالفعل في استمارة أخرى (${dupReg.projectNumber}).`;
  }
  const dupTeam = state.teams.find(
    (t) => t.id !== excludeTeamId && t.title.trim().toLowerCase() === norm
  );
  if (dupTeam) {
    return `تنبيه: اسم المشروع "${dupTeam.title}" مستخدم بالفعل في فريق ${dupTeam.code}.`;
  }
  return null;
}

export function getRegistrationConflicts(
  state: AppState,
  reg: ProjectRegistration
): { studentCode: string; studentName: string; reason: string }[] {
  const conflicts: { studentCode: string; studentName: string; reason: string }[] = [];
  for (const row of reg.students) {
    const normCode = normalizeDigits(row.studentCode).trim();
    if (!normCode) continue;
    const usr = state.users.find(
      (u) =>
        (u.role === 'student' || u.role === 'leader') &&
        normalizeDigits(u.code).toLowerCase() === normCode.toLowerCase()
    );
    if (!usr) {
      conflicts.push({
        studentCode: row.studentCode,
        studentName: row.studentName || row.studentCode,
        reason: 'الحساب غير موجود في السجل',
      });
      continue;
    }
    const c = isStudentReservationActive(state, usr, reg.teamId);
    if (c.kind !== 'none') {
      conflicts.push({
        studentCode: usr.code,
        studentName: usr.name,
        reason: c.error || 'الطالب مسجل في فريق آخر',
      });
    }
  }
  return conflicts;
}

export function addChatMemberAction(
  state: AppState,
  actor: User,
  personId: string,
  teamIdOverride?: string
): ActionResult {
  if (!can(actor, 'chat.manage_members', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إدارة أعضاء المجموعة.', state };
  }
  const teamId = resolveTeamId(state, actor, teamIdOverride);
  if (isOutsideDoctorScope(state, actor, teamId)) {
    return { ok: false, error: 'لا يمكنك إدارة مجموعة مشروع لا تشرف عليه.', state };
  }
  const team = getTeamById(state, teamId);
  if (!team) {
    return { ok: false, error: 'الفريق غير موجود.', state };
  }
  if (team.chatMemberIds.length >= MAX_GROUP_MEMBERS) {
    return {
      ok: false,
      error: `المجموعة مكتملة (الحد الأقصى ${MAX_GROUP_MEMBERS} عضواً بما فيهم الدكتور).`,
      state,
    };
  }
  const person = state.users.find((u) => u.id === personId);
  if (!person) {
    return { ok: false, error: 'الطالب غير موجود في سجل المعهد.', state };
  }
  if (team.chatMemberIds.includes(personId)) {
    return { ok: false, error: 'هذا العضو مضاف بالفعل في المجموعة.', state };
  }
  if (isOutsideDoctorScope(state, actor, teamId)) {
    return { ok: false, error: 'لا يمكنك إدارة مجموعة مشروع لا تشرف عليه.', state };
  }

  if (person.role === 'student' || person.role === 'leader') {
    const conflict = isStudentReservationActive(state, person, teamId);
    if (conflict.kind !== 'none') {
      return {
        ok: false,
        error: 'هذا الطالب عضو في فريق آخر ولا يمكن إضافته لهذه المجموعة.',
        state,
      };
    }
  }

  const nextAudit =
    actor.role === 'admin'
      ? appendAudit(
          state,
          actor,
          'team_chat_member',
          `${person.name} (${person.code})`,
          `إضافة العضو إلى محادثة فريق ${team.code}.`,
          person.id
        )
      : state.auditLogs;

  return {
    ok: true,
    state: {
      ...state,
      teams: state.teams.map((t) =>
        t.id === teamId ? { ...t, chatMemberIds: [...t.chatMemberIds, personId] } : t
      ),
      auditLogs: nextAudit,
    },
  };
}

export function removeChatMemberAction(
  state: AppState,
  actor: User,
  personId: string,
  teamIdOverride?: string
): ActionResult {
  if (!can(actor, 'chat.manage_members', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إدارة أعضاء المجموعة.', state };
  }
  const teamId = resolveTeamId(state, actor, teamIdOverride);
  const team = getTeamById(state, teamId);
  if (!team) {
    return { ok: false, error: 'الفريق غير موجود.', state };
  }
  if (isOutsideDoctorScope(state, actor, teamId)) {
    return { ok: false, error: 'لا يمكنك إدارة مجموعة مشروع لا تشرف عليه.', state };
  }
  if (personId === team.doctorId || personId === team.secondDoctorId || personId === actor.id) {
    return { ok: false, error: 'لا يمكن إزالة أحد دكتوري المشروع من المجموعة.', state };
  }
  if (!team.chatMemberIds.includes(personId)) {
    return { ok: false, error: 'العضو غير موجود في المجموعة.', state };
  }
  const person = state.users.find((u) => u.id === personId);
  const nextAudit =
    actor.role === 'admin' && person
      ? appendAudit(
          state,
          actor,
          'team_chat_member',
          `${person.name} (${person.code})`,
          `إزالة العضو من محادثة فريق ${team.code}.`,
          person.id
        )
      : state.auditLogs;

  return {
    ok: true,
    state: {
      ...state,
      teams: state.teams.map((t) =>
        t.id === teamId
          ? { ...t, chatMemberIds: t.chatMemberIds.filter((id) => id !== personId) }
          : t
      ),
      auditLogs: nextAudit,
    },
  };
}

function executeAtomicLeaveTeam(
  state: AppState,
  actor: User,
  teamId: string,
  targetUserId: string,
  reason: string,
  actionKind: 'left' | 'removed' | 'moved',
  options?: { skipAuditAndHistory?: boolean }
): ActionResult {
  const team = getTeamById(state, teamId);
  if (!team) {
    return { ok: false, error: 'الفريق غير موجود.', state };
  }
  const targetUser = state.users.find((u) => u.id === targetUserId);
  if (!targetUser || (targetUser.role !== 'student' && targetUser.role !== 'leader')) {
    return { ok: false, error: 'الطالب غير موجود.', state };
  }
  if (team.leaderId === targetUserId || targetUser.role === 'leader') {
    return {
      ok: false,
      error: 'لا يمكن لقائد الفريق مغادرة الفريق أو نقله قبل نقل القيادة إلى عضو آخر.',
      state,
    };
  }
  if (targetUser.teamId !== teamId && !team.chatMemberIds.includes(targetUserId)) {
    return { ok: false, error: 'الطالب ليس عضواً في هذا الفريق حالياً.', state };
  }

  // 1) Clear membership via assignStudentToTeam
  const unassigned = assignStudentToTeam(state, targetUser.code, null, { actor, reason });
  if (!unassigned.ok) return unassigned;
  let nextState = unassigned.state;

  // 2) Clear reservations for this student in this team
  const normCode = normalizeDigits(targetUser.code).trim().toLowerCase();
  nextState = {
    ...nextState,
    reservations: (nextState.reservations ?? []).filter(
      (r) =>
        !(
          r.teamId === teamId &&
          (r.userId === targetUserId ||
            normalizeDigits(r.studentCode).trim().toLowerCase() === normCode)
        )
    ),
  };

  // 3) Compact & renumber registration table rows 1..12 and update linked registration request summary
  const updatedRegistrations = nextState.registrations.map((reg) => {
    if (reg.teamId !== teamId) return reg;
    const compacted = compactRegistrationRows(reg.students, [targetUserId], [targetUser.code]);
    return { ...reg, students: compacted };
  });

  const updatedRequests = nextState.requests.map((req) => {
    if (!req.registrationId) return req;
    const matchingReg = updatedRegistrations.find((r) => r.id === req.registrationId);
    if (!matchingReg || matchingReg.teamId !== teamId) return req;
    const activeRows = matchingReg.students.filter((r) => r.userId || r.studentCode.trim());
    const membersSummary = activeRows
      .map((r) => `${r.studentName} (${r.studentCode})`)
      .join('، ');
    return {
      ...req,
      members: membersSummary,
      description: `استمارة تسجيل بحث التخرج الرسمية (${matchingReg.projectNumber}) — التخصص: ${matchingReg.specialization} · المنسق: ${matchingReg.coordinatorName} · عدد الطلاب: ${activeRows.length} من ${MAX_TEAM_STUDENTS}.`,
    };
  });

  // 4) Unassign OPEN tasks (status !== 'done') and notify leader
  let unassignedTaskCount = 0;
  const updatedTasks = nextState.tasks.map((t) => {
    if (t.teamId === teamId && t.assigneeId === targetUserId && t.status !== 'done') {
      unassignedTaskCount++;
      return { ...t, assigneeId: '' };
    }
    return t;
  });

  const today = getTodayIsoDate();
  const nextLeaderNotices =
    unassignedTaskCount > 0
      ? [
          {
            id: `ln-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            teamId,
            message: `أصبحت ${unassignedTaskCount} مهمة مفتوحة بدون مسؤول (غير مسند) بعد خروج ${targetUser.name} من الفريق.`,
            createdAt: nowAuditTimestamp(),
            readByIds: [],
          },
          ...(nextState.leaderNotices ?? []),
        ]
      : nextState.leaderNotices ?? [];

  // 5) Re-lock portal by clearing activation login notices for this team's project
  const updatedLoginNotices = nextState.loginNotices.filter(
    (n) => !(n.userId === targetUserId && n.projectName === team.title)
  );

  // 6) Record membership history + audit log
  let nextHistory = nextState.membershipHistory ?? [];
  let nextAudit = nextState.auditLogs;
  if (!options?.skipAuditAndHistory) {
    const existingJoin = nextHistory.find(
      (h) => h.userId === targetUserId && h.teamId === teamId && h.action === 'joined' && !h.leftAt
    );
    const historyEntry: MembershipHistoryEntry = {
      id: `mh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: targetUserId,
      studentCode: targetUser.code,
      studentName: targetUser.name,
      teamId,
      teamCode: team.code,
      teamTitle: team.title,
      action: actionKind,
      reason: reason.trim() || (actionKind === 'left' ? 'طلب ترك الفريق' : 'إزالة من الفريق'),
      actorName: actor.name,
      joinedAt: existingJoin?.joinedAt ?? today,
      leftAt: today,
    };
    nextHistory = [
      historyEntry,
      ...nextHistory.map((h) => (h.id === existingJoin?.id ? { ...h, leftAt: today } : h)),
    ];

    const auditType: AuditActionType =
      actionKind === 'left' ? 'membership_leave' : 'membership_remove';
    nextAudit = appendAudit(
      nextState,
      actor,
      auditType,
      `${targetUser.name} (${targetUser.code})`,
      `${actionKind === 'left' ? 'مغادرة' : 'إزالة من'} فريق ${team.code} — السبب: ${historyEntry.reason}.`,
      targetUserId
    );
  }

  return {
    ok: true,
    state: {
      ...nextState,
      tasks: updatedTasks,
      registrations: updatedRegistrations,
      requests: updatedRequests,
      loginNotices: updatedLoginNotices,
      leaderNotices: nextLeaderNotices,
      membershipHistory: nextHistory,
      auditLogs: nextAudit,
    },
  };
}

export function requestLeaveTeamAction(
  state: AppState,
  student: User,
  rawReason: string
): ActionResult {
  if (student.role === 'leader' || state.teams.some((t) => t.leaderId === student.id)) {
    return {
      ok: false,
      error: 'لا يمكن لقائد الفريق مغادرة الفريق قبل نقل القيادة إلى عضو آخر.',
      state,
    };
  }
  if (!isStudentActive(student, state) || !student.teamId) {
    return {
      ok: false,
      error: 'يمكن إرسال طلب ترك الفريق للطلاب المفعلين ضمن فريق معتمد فقط.',
      state,
    };
  }
  const reason = rawReason.trim();
  if (!reason) {
    return { ok: false, error: 'يرجى كتابة سبب طلب ترك الفريق.', state };
  }
  const duplicatePending = state.requests.some(
    (r) =>
      r.requestType === 'leave_request' &&
      r.studentId === student.id &&
      r.teamId === student.teamId &&
      r.status === 'pending'
  );
  if (duplicatePending) {
    return {
      ok: false,
      error: 'يوجد طلب ترك فريق معلق قيد المراجعة من الدكتور بالفعل.',
      state,
    };
  }

  const team = getTeamById(state, student.teamId);
  const today = getTodayIsoDate();
  const leaveReq: ProjectRequest = {
    id: `req-leave-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    requestType: 'leave_request',
    teamId: student.teamId,
    studentId: student.id,
    studentCode: student.code,
    leaveReason: reason,
    title: `طلب ترك الفريق — ${student.name} (${student.code})`,
    members: `${student.name} (${student.code})`,
    description: `تقدم الطالب ${student.name} بطلب ترك فريق ${team?.code ?? ''} (${team?.title ?? ''}). السبب: ${reason}`,
    submittedDate: today,
    status: 'pending',
  };

  return {
    ok: true,
    state: {
      ...state,
      requests: [leaveReq, ...state.requests],
    },
  };
}

export function removeStudentFromTeamAction(
  state: AppState,
  actor: User,
  teamId: string,
  targetUserId: string,
  reason = 'إزالة الطالب من الفريق'
): ActionResult {
  if (actor.status === 'disabled') {
    return { ok: false, error: 'الحساب معطل.', state };
  }
  const team = getTeamById(state, teamId);
  if (!team) return { ok: false, error: 'الفريق غير موجود.', state };
  const isAuthorized =
    actor.role === 'admin' ||
    isProjectDoctor(state, actor, teamId) ||
    (actor.role === 'leader' && team.leaderId === actor.id);
  if (!isAuthorized) {
    return { ok: false, error: 'ليست لديك صلاحية إزالة عضو من الفريق.', state };
  }
  if (targetUserId === actor.id && actor.role === 'leader') {
    return {
      ok: false,
      error: 'لا يمكن لقائد الفريق مغادرة الفريق قبل نقل القيادة إلى عضو آخر.',
      state,
    };
  }
  return executeAtomicLeaveTeam(state, actor, teamId, targetUserId, reason, 'removed');
}

export function moveStudentToTeamAction(
  state: AppState,
  actor: User,
  targetUserId: string,
  targetTeamId: string,
  reason = 'نقل إداري بين الفرق'
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const user = state.users.find((u) => u.id === targetUserId);
  if (!user || (user.role !== 'student' && user.role !== 'leader')) {
    return { ok: false, error: 'يمكن نقل حسابات الطلاب فقط.', state };
  }
  const targetTeam = getTeamById(state, targetTeamId);
  if (!targetTeam) {
    return { ok: false, error: 'الفريق الهدف غير موجود.', state };
  }
  if (!user.teamId) {
    return {
      ok: false,
      error: 'الطالب غير مسجل في أي فريق حالياً. استخدم خيار الإسناد بدلاً من النقل.',
      state,
    };
  }
  if (user.teamId === targetTeamId) {
    return { ok: false, error: 'الطالب موجود بالفعل في هذا الفريق.', state };
  }

  const oldTeam = getTeamById(state, user.teamId);
  if (oldTeam?.leaderId === user.id || user.role === 'leader') {
    return {
      ok: false,
      error: 'لا يمكن نقل قائد الفريق قبل نقل القيادة إلى عضو آخر في فريقه.',
      state,
    };
  }
  if (
    !targetTeam.chatMemberIds.includes(user.id) &&
    targetTeam.chatMemberIds.length >= MAX_GROUP_MEMBERS
  ) {
    return {
      ok: false,
      error: `تعذر نقل الطالب: مجموعة محادثة فريق ${targetTeam.code} مكتملة (${MAX_GROUP_MEMBERS}/${MAX_GROUP_MEMBERS}).`,
      state,
    };
  }

  // 1) Atomic leave from old team
  const leftRes = executeAtomicLeaveTeam(
    state,
    actor,
    user.teamId,
    user.id,
    reason,
    'moved',
    { skipAuditAndHistory: true }
  );
  if (!leftRes.ok) return leftRes;

  // 2) Atomic assign to new team
  const joinedRes = assignStudentToTeam(leftRes.state, user.code, targetTeamId, {
    actor,
    reason,
    skipAudit: true,
    skipHistory: true,
  });
  if (!joinedRes.ok) return joinedRes;

  let nextState = joinedRes.state;
  const today = getTodayIsoDate();
  const cleanReason = reason.trim() || 'نقل إداري إلى فريق آخر';
  const existingJoin = (nextState.membershipHistory ?? []).find(
    (h) => h.userId === user.id && h.teamId === oldTeam?.id && h.action === 'joined' && !h.leftAt
  );

  const moveOutEntry: MembershipHistoryEntry = {
    id: `mh-${Date.now()}-out-${Math.random().toString(36).slice(2, 5)}`,
    userId: user.id,
    studentCode: user.code,
    studentName: user.name,
    teamId: oldTeam?.id ?? '',
    teamCode: oldTeam?.code ?? '',
    teamTitle: oldTeam?.title ?? '',
    action: 'moved',
    reason: `${cleanReason} ← إلى ${targetTeam.code}`,
    actorName: actor.name,
    joinedAt: existingJoin?.joinedAt ?? today,
    leftAt: today,
  };

  const moveInEntry: MembershipHistoryEntry = {
    id: `mh-${Date.now()}-in-${Math.random().toString(36).slice(2, 5)}`,
    userId: user.id,
    studentCode: user.code,
    studentName: user.name,
    teamId: targetTeam.id,
    teamCode: targetTeam.code,
    teamTitle: targetTeam.title,
    action: 'joined',
    reason: `نقل من ${oldTeam?.code ?? 'فريق سابق'}: ${cleanReason}`,
    actorName: actor.name,
    joinedAt: today,
  };

  // If target team has an approved/pending registration, also add student row + reservation if room
  const targetReg = nextState.registrations.find(
    (r) => r.teamId === targetTeamId && r.status !== 'rejected'
  );
  if (targetReg) {
    const filled = targetReg.students.filter((r) => r.userId || r.studentCode.trim());
    if (filled.length < MAX_TEAM_STUDENTS) {
      const nextFilled = [
        ...filled,
        {
          rowNumber: filled.length + 1,
          userId: user.id,
          studentCode: user.code,
          studentName: user.name,
          phone: '01000000000',
          registrationDate: today,
        },
      ];
      const compacted = compactRegistrationRows(nextFilled, []);
      nextState = {
        ...nextState,
        registrations: nextState.registrations.map((r) =>
          r.id === targetReg.id ? { ...r, students: compacted } : r
        ),
        reservations: [
          ...(nextState.reservations ?? []),
          {
            studentCode: user.code,
            userId: user.id,
            teamId: targetTeam.id,
            registrationId: targetReg.id,
            projectName: targetReg.projectName,
            reservedAt: today,
          },
        ],
      };
    }
  }

  return {
    ok: true,
    state: {
      ...nextState,
      membershipHistory: [
        moveInEntry,
        moveOutEntry,
        ...(nextState.membershipHistory ?? []).map((h) =>
          h.id === existingJoin?.id ? { ...h, leftAt: today } : h
        ),
      ],
      auditLogs: appendAudit(
        nextState,
        actor,
        'membership_move',
        `${user.name} (${user.code})`,
        `نقل الطالب من فريق ${oldTeam?.code ?? ''} إلى فريق ${targetTeam.code} — السبب: ${cleanReason}.`,
        user.id
      ),
    },
  };
}

export function transferTeamLeadershipAction(
  state: AppState,
  actor: User,
  teamId: string,
  newLeaderId: string
): ActionResult {
  const team = getTeamById(state, teamId);
  if (!team) return { ok: false, error: 'الفريق غير موجود.', state };

  const isAuthorized =
    actor.role === 'admin' ||
    actor.role === 'doctor' ||
    (actor.role === 'leader' && team.leaderId === actor.id);
  if (!isAuthorized) {
    return { ok: false, error: 'ليست لديك صلاحية نقل قيادة هذا الفريق.', state };
  }

  const candidate = state.users.find((u) => u.id === newLeaderId);
  if (!candidate || candidate.teamId !== teamId) {
    return { ok: false, error: 'يجب أن يكون القائد الجديد عضواً حالياً في نفس الفريق.', state };
  }
  if (candidate.role === 'doctor' || candidate.role === 'admin') {
    return { ok: false, error: 'لا يمكن تعيين مشرف أو أدمن كقائد فريق.', state };
  }
  if (candidate.role === 'student' && state.registrations.some((r) => r.teamId === teamId) && !isStudentActive(candidate, state)) {
    return { ok: false, error: 'يجب أن يكون العضو المختار مفعلاً في الفريق.', state };
  }
  if (team.leaderId === newLeaderId) {
    return { ok: true, state };
  }

  const previousLeaderId = team.leaderId;
  const previousLeader = state.users.find((u) => u.id === previousLeaderId);

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) => {
        if (u.id === previousLeaderId && u.role === 'leader') {
          return { ...u, role: 'student' as UserRole };
        }
        if (u.id === newLeaderId) {
          return { ...u, role: 'leader' as UserRole };
        }
        return u;
      }),
      teams: state.teams.map((t) =>
        t.id === teamId ? { ...t, leaderId: newLeaderId } : t
      ),
      registrations: state.registrations.map((r) =>
        r.teamId === teamId ? { ...r, leaderId: newLeaderId } : r
      ),
      auditLogs: appendAudit(
        state,
        actor,
        'team_leader_change',
        `${candidate.name} (${candidate.code})`,
        `نقل قيادة فريق ${team.code} من ${previousLeader?.name ?? 'القائد السابق'} إلى ${candidate.name} (${candidate.code}).`,
        newLeaderId
      ),
    },
  };
}

export function acknowledgeDataConflictAction(
  state: AppState,
  userId: string,
  conflictId: string
): AppState {
  return {
    ...state,
    dataConflicts: (state.dataConflicts ?? []).map((c) =>
      c.id === conflictId && !c.acknowledgedByIds.includes(userId)
        ? { ...c, acknowledgedByIds: [...c.acknowledgedByIds, userId] }
        : c
    ),
  };
}

export function markLeaderNoticeReadAction(
  state: AppState,
  userId: string,
  noticeId: string
): AppState {
  return {
    ...state,
    leaderNotices: (state.leaderNotices ?? []).map((n) =>
      n.id === noticeId && !n.readByIds.includes(userId)
        ? { ...n, readByIds: [...n.readByIds, userId] }
        : n
    ),
  };
}

export function decideProjectRequestAction(
  state: AppState,
  actor: User,
  requestId: string,
  decision: Exclude<RequestStatus, 'pending'>,
  note?: string
): ActionResult {
  if (isInactiveStudent(actor, state)) {
    return { ok: false, error: 'حسابك غير مفعل بعد.', state };
  }
  if (!can(actor, 'requests.manage', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إدارة طلبات الإشراف.', state };
  }
  const req = state.requests.find((r) => r.id === requestId);
  if (!req) {
    return { ok: false, error: 'الطلب غير موجود.', state };
  }
  const trimmedNote = note?.trim() ?? '';

  // Handle Leave Request separately
  if (req.requestType === 'leave_request') {
    if (isOutsideDoctorScope(state, actor, req.teamId)) {
      return { ok: false, error: 'لا يمكنك البت في طلبات فريق لا تشرف عليه.', state };
    }
    if (decision === 'needs_edit') {
      return { ok: false, error: 'طلب ترك الفريق يقبل القبول أو الرفض فقط.', state };
    }
    if (decision === 'accepted' && req.teamId && req.studentId) {
      const leaveRes = executeAtomicLeaveTeam(
        state,
        actor,
        req.teamId,
        req.studentId,
        req.leaveReason || 'موافقة الدكتور على طلب ترك الفريق',
        'left'
      );
      if (!leaveRes.ok) return leaveRes;
      return {
        ok: true,
        state: {
          ...leaveRes.state,
          requests: leaveRes.state.requests.map((r) =>
            r.id === requestId ? { ...r, status: 'accepted', reviewNote: trimmedNote || undefined } : r
          ),
        },
      };
    }
    return {
      ok: true,
      state: {
        ...state,
        requests: state.requests.map((r) =>
          r.id === requestId ? { ...r, status: decision, reviewNote: trimmedNote || undefined } : r
        ),
      },
    };
  }

  if (decision === 'needs_edit' && !trimmedNote) {
    return {
      ok: false,
      error: 'يرجى كتابة ملاحظة توضح التعديلات المطلوبة من قائد الفريق.',
      state,
    };
  }

  const linkedDoctorReg = req.registrationId
    ? state.registrations.find((r) => r.id === req.registrationId)
    : undefined;

  if (linkedDoctorReg && actor.role === 'doctor') {
    const team = getTeamById(state, linkedDoctorReg.teamId);
    const ids = getRegistrationDoctorIds(state, linkedDoctorReg);
    const firstId = ids.firstId || team?.doctorId || null;
    const secondId = ids.secondId || team?.secondDoctorId || null;

    const slot: ApprovalSlot | null =
      firstId && actor.id === firstId
        ? 'first'
        : secondId && actor.id === secondId
        ? 'second'
        : null;

    if (!slot) {
      return {
        ok: false,
        error: 'أنت لست أحد دكتوري هذا المشروع، لا يمكنك البت في استمارة هذا الفريق.',
        state,
      };
    }
    if (linkedDoctorReg.status !== 'pending') {
      return {
        ok: false,
        error: 'تم حسم هذه الاستمارة بالفعل. بانتظار إعادة إرسالها من قائد الفريق.',
        state,
      };
    }

    if (decision === 'accepted') {
      const conflicts = getRegistrationConflicts(state, linkedDoctorReg);
      if (conflicts.length > 0) {
        return {
          ok: false,
          error: `تعذر الاعتماد: ${conflicts[0].studentName} (${conflicts[0].studentCode}) — ${conflicts[0].reason}`,
          state,
        };
      }
    }

    const todayVote = new Date().toISOString().slice(0, 10);
    const vote: RegistrationApproval = {
      id: `appr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      registrationId: linkedDoctorReg.id,
      teamId: linkedDoctorReg.teamId,
      doctorId: actor.id,
      doctorSlot: slot,
      decision:
        decision === 'accepted' ? 'approved' : decision === 'needs_edit' ? 'needs_edit' : 'rejected',
      note: trimmedNote || undefined,
      createdAt: new Date().toISOString(),
    };
    const nextApprovals = [
      ...state.registrationApprovals.filter(
        (a) =>
          !(a.registrationId === linkedDoctorReg.id && a.doctorSlot === slot)
      ),
      vote,
    ];

    const doc1 = firstId ? state.users.find((u) => u.id === firstId) : undefined;
    const doc2 = secondId ? state.users.find((u) => u.id === secondId) : undefined;

    if (decision === 'rejected' || decision === 'needs_edit') {
      const studentIds = state.users
        .filter((u) => u.role === 'student' && u.teamId === linkedDoctorReg.teamId)
        .map((u) => u.id);
      return {
        ok: true,
        state: {
          ...state,
          registrationApprovals: nextApprovals,
          registrations: state.registrations.map((r) =>
            r.id === linkedDoctorReg.id
              ? {
                  ...r,
                  status: decision === 'rejected' ? 'rejected' : 'needs_edit',
                  approvedAt: undefined,
                  doctorSignatureName: undefined,
                  reviewerName: undefined,
                  reviewNote: trimmedNote || undefined,
                }
              : r
          ),
          requests: state.requests.map((r) =>
            r.registrationId === linkedDoctorReg.id
              ? { ...r, status: decision, reviewNote: trimmedNote || undefined }
              : r
          ),
          loginNotices: state.loginNotices.filter(
            (n) =>
              !(
                studentIds.includes(n.userId) &&
                n.projectName === linkedDoctorReg.projectName
              )
          ),
          reservations:
            decision === 'rejected'
              ? (state.reservations ?? []).filter(
                  (res) => res.registrationId !== linkedDoctorReg.id
                )
              : state.reservations ?? [],
        },
      };
    }

    const firstApproved = nextApprovals.some(
      (a) =>
        a.registrationId === linkedDoctorReg.id &&
        a.doctorSlot === 'first' &&
        a.decision === 'approved'
    );
    const secondApproved = nextApprovals.some(
      (a) =>
        a.registrationId === linkedDoctorReg.id &&
        a.doctorSlot === 'second' &&
        a.decision === 'approved'
    );

    if (firstApproved && secondApproved && doc1 && doc2 && doc1.id !== doc2.id) {
      const studentIds = state.users
        .filter((u) => u.role === 'student' && u.teamId === linkedDoctorReg.teamId)
        .map((u) => u.id);
      const createdNotices: LoginNotice[] = studentIds.map((uid) => ({
        id: `lnotice-${Date.now()}-${uid}`,
        userId: uid,
        projectName: linkedDoctorReg.projectName,
        message: `تم تفعيل حسابك في مشروع ${linkedDoctorReg.projectName}`,
        createdAt: todayVote,
        dismissed: false,
      }));
      const keptNotices = state.loginNotices.filter(
        (n) =>
          !(studentIds.includes(n.userId) && n.projectName === linkedDoctorReg.projectName)
      );
      return {
        ok: true,
        state: {
          ...state,
          registrationApprovals: nextApprovals,
          teams: state.teams.map((t) =>
            t.id === linkedDoctorReg.teamId
              ? {
                  ...t,
                  doctorId: doc1.id,
                  secondDoctorId: doc2.id,
                  chatMemberIds: Array.from(
                    new Set([doc1.id, doc2.id, ...t.chatMemberIds])
                  ).slice(0, MAX_GROUP_MEMBERS),
                }
              : t
          ),
          registrations: state.registrations.map((r) =>
            r.id === linkedDoctorReg.id
              ? {
                  ...r,
                  status: 'approved',
                  approvedAt: todayVote,
                  doctorSignatureName: doc1.name,
                  reviewerName: doc2.name,
                  coordinatorName: doc1.name,
                  assistantDoctorName: doc2.name,
                  assistantDoctorId: doc2.id,
                  doctor1Id: doc1.id,
                  doctor2Id: doc2.id,
                  reviewNote: undefined,
                }
              : r
          ),
          requests: state.requests.map((r) =>
            r.registrationId === linkedDoctorReg.id
              ? { ...r, status: 'accepted', reviewNote: undefined }
              : r
          ),
          loginNotices: [...createdNotices, ...keptNotices],
        },
      };
    }

    // Only one of the two doctors has approved so far
    return {
      ok: true,
      state: {
        ...state,
        registrationApprovals: nextApprovals,
        registrations: state.registrations.map((r) =>
          r.id === linkedDoctorReg.id
            ? {
                ...r,
                status: 'pending',
                approvedAt: undefined,
                doctorSignatureName: firstApproved && doc1 ? doc1.name : undefined,
                reviewerName: secondApproved && doc2 ? doc2.name : undefined,
              }
            : r
        ),
      },
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const existingTargetReg = req.registrationId
    ? state.registrations.find((reg) => reg.id === req.registrationId)
    : undefined;

  if (decision === 'accepted' && existingTargetReg) {
    const conflicts = getRegistrationConflicts(state, existingTargetReg);
    if (conflicts.length > 0) {
      return {
        ok: false,
        error: `تعذر الاعتماد: ${conflicts[0].studentName} (${conflicts[0].studentCode}) — ${conflicts[0].reason}`,
        state,
      };
    }
  }

  let targetReg: ProjectRegistration | undefined;
  const nextRegistrations = req.registrationId
    ? state.registrations.map((reg) => {
        if (reg.id !== req.registrationId) return reg;
        targetReg = reg;
        if (decision === 'accepted') {
          const ids = getRegistrationDoctorIds(state, reg);
          const doc1Name =
            state.users.find((u) => u.id === ids.firstId)?.name ??
            reg.coordinatorName;
          const doc2Name =
            state.users.find((u) => u.id === ids.secondId)?.name ??
            reg.assistantDoctorName ??
            reg.reviewerName;
          return {
            ...reg,
            status: 'approved' as RegistrationStatus,
            approvedAt: today,
            doctorSignatureName: doc1Name,
            reviewerName: doc2Name ?? doc1Name,
            reviewNote: undefined,
          };
        }
        if (decision === 'needs_edit') {
          return {
            ...reg,
            status: 'needs_edit' as RegistrationStatus,
            approvedAt: undefined,
            doctorSignatureName: undefined,
            reviewerName: undefined,
            reviewNote: trimmedNote,
          };
        }
        return {
          ...reg,
          status: 'rejected' as RegistrationStatus,
          approvedAt: undefined,
          doctorSignatureName: undefined,
          reviewerName: undefined,
          reviewNote: trimmedNote || undefined,
        };
      })
    : state.registrations;

  let nextReservations = state.reservations ?? [];
  let nextAudit = state.auditLogs;
  let nextLoginNotices = state.loginNotices;

  if (decision === 'accepted' && targetReg) {
    const studentIds = state.users
      .filter((u) => u.role === 'student' && u.teamId === targetReg!.teamId)
      .map((u) => u.id);
    const createdNotices: LoginNotice[] = studentIds.map((uid) => ({
      id: `lnotice-${Date.now()}-${uid}`,
      userId: uid,
      projectName: targetReg!.projectName,
      message: `تم تفعيل حسابك في مشروع ${targetReg!.projectName}`,
      createdAt: today,
      dismissed: false,
    }));
    const keptNotices = state.loginNotices.filter(
      (n) => !(studentIds.includes(n.userId) && n.projectName === targetReg!.projectName)
    );
    nextLoginNotices = [...createdNotices, ...keptNotices];
  } else if (targetReg && (decision === 'needs_edit' || decision === 'rejected')) {
    const studentIds = state.users
      .filter((u) => u.role === 'student' && u.teamId === targetReg!.teamId)
      .map((u) => u.id);
    nextLoginNotices = state.loginNotices.filter(
      (n) => !(studentIds.includes(n.userId) && n.projectName === targetReg!.projectName)
    );
    if (decision === 'rejected') {
      const released = nextReservations.filter((r) => r.registrationId === targetReg!.id);
      nextReservations = nextReservations.filter((r) => r.registrationId !== targetReg!.id);
      if (released.length > 0) {
        nextAudit = appendAudit(
          { ...state, auditLogs: nextAudit },
          actor,
          'reservation_release',
          `${targetReg.projectNumber} — ${targetReg.projectName}`,
          `تحرير حجوزات ${released.length} طالب بعد رفض استمارة التسجيل.`
        );
      }
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      requests: state.requests.map((r) =>
        r.id === requestId
          ? { ...r, status: decision, reviewNote: trimmedNote || undefined }
          : r
      ),
      registrations: nextRegistrations,
      loginNotices: nextLoginNotices,
      reservations: nextReservations,
      auditLogs: nextAudit,
    },
  };
}

// ---------- Graduation Project Registration Helpers & Actions ----------

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createEmptyRegistrationRows(leader?: User | null): RegistrationStudentRow[] {
  const today = getTodayIsoDate();
  return Array.from({ length: MAX_TEAM_STUDENTS }, (_, idx) => {
    const rowNumber = idx + 1;
    if (rowNumber === 1 && leader) {
      return {
        rowNumber,
        userId: leader.id,
        studentCode: leader.code,
        studentName: leader.name,
        phone: '',
        registrationDate: today,
      };
    }
    return {
      rowNumber,
      userId: null,
      studentCode: '',
      studentName: '',
      phone: '',
      registrationDate: '',
    };
  });
}

export function needsLeaderRegistration(
  state: AppState,
  user: User | null | undefined
): boolean {
  if (!user || user.role !== 'leader') return false;
  if (!can(user, 'registration.submit', state.rolePermissions)) return false;
  if (!user.teamId) return true;
  return !state.registrations.some((r) => r.teamId === user.teamId);
}

export function validateEgyptianMobile(rawPhone: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeDigits(rawPhone).replace(/[\s-]/g, '');
  if (!normalized) {
    return { valid: false, normalized: '', error: 'يرجى إدخال رقم التليفون.' };
  }
  if (!/^01\d{9}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'رقم التليفون يجب أن يتكون من 11 رقماً ويبدأ بـ 01.',
    };
  }
  return { valid: true, normalized };
}

export function lookupStudentForRegistration(
  state: AppState,
  rawCode: string,
  leaderTeamId: string | null,
  allCodes: string[],
  rowIndex: number
): { ok: boolean; error?: string; user?: User; normalizedCode: string } {
  const normalizedCode = normalizeDigits(rawCode).trim();
  if (!normalizedCode) {
    return { ok: false, error: '', normalizedCode: '' };
  }

  const isDuplicate = allCodes.some(
    (c, idx) => idx !== rowIndex && normalizeDigits(c).trim().toLowerCase() === normalizedCode.toLowerCase()
  );
  if (isDuplicate) {
    return { ok: false, error: 'الكود مكرر', normalizedCode };
  }

  const found = state.users.find(
    (u) =>
      (u.role === 'student' || u.role === 'leader') &&
      normalizeDigits(u.code).toLowerCase() === normalizedCode.toLowerCase()
  );
  if (!found) {
    return { ok: false, error: 'الكود غير مسجل', normalizedCode };
  }

  if (found.role === 'leader' && rowIndex !== 0) {
    return {
      ok: false,
      error: 'لا يمكن إدخال كود قائد فريق آخر في هذه الاستمارة',
      user: found,
      normalizedCode,
    };
  }

  const conflict = isStudentReservationActive(state, found, leaderTeamId);
  if (conflict.kind !== 'none') {
    return {
      ok: false,
      error: conflict.error || 'الطالب مسجل في فريق آخر',
      user: found,
      normalizedCode,
    };
  }

  return { ok: true, user: found, normalizedCode: found.code };
}

export function generateProjectNumber(registrations: ProjectRegistration[]): string {
  const nextIndex = registrations.length + 1;
  return `PRJ-2026-${String(nextIndex).padStart(3, '0')}`;
}

export interface RegistrationSubmitPayload {
  coordinatorName: string;
  projectName: string;
  specialization: SpecializationType;
  students: RegistrationStudentRow[];
  doctor1Id?: string | null;
  assistantDoctorId?: string;
  assistantDoctorName?: string;
}

export function submitProjectRegistrationAction(
  state: AppState,
  actor: User,
  payload: RegistrationSubmitPayload
): ActionResult {
  if (!can(actor, 'registration.submit', state.rolePermissions)) {
    return { ok: false, error: 'ليست لديك صلاحية إرسال استمارة تسجيل بحث التخرج.', state };
  }

  const projectName = payload.projectName.trim();
  if (!projectName) {
    return { ok: false, error: 'يرجى إدخال اسم المشروع.', state };
  }
  if (!SPECIALIZATION_OPTIONS.includes(payload.specialization)) {
    return { ok: false, error: 'يرجى اختيار التخصص الدراسي.', state };
  }

  const today = getTodayIsoDate();
  const inputRows = payload.students.slice(0, MAX_TEAM_STUDENTS);
  const allCodes = inputRows.map((r, idx) => (idx === 0 ? actor.code : r.studentCode));

  const validatedRows: RegistrationStudentRow[] = [];
  const enteredStudentIds: string[] = [];
  const failingRows: Record<number, { code?: string; phone?: string }> = {};
  const seenPhones = new Map<string, number>();
  let firstRowError = '';

  for (let idx = 0; idx < MAX_TEAM_STUDENTS; idx++) {
    const raw = inputRows[idx] ?? {
      rowNumber: idx + 1,
      userId: null,
      studentCode: '',
      studentName: '',
      phone: '',
      registrationDate: '',
    };
    const isRowOne = idx === 0;
    const rawCode = isRowOne ? actor.code : raw.studentCode;
    const trimmedCode = normalizeDigits(rawCode).trim();
    const trimmedPhone = raw.phone.trim();

    if (!isRowOne && !trimmedCode && !trimmedPhone) {
      validatedRows.push({
        rowNumber: idx + 1,
        userId: null,
        studentCode: '',
        studentName: '',
        phone: '',
        registrationDate: '',
      });
      continue;
    }

    const rowErr: { code?: string; phone?: string } = {};
    let lookupUser: User | undefined;

    if (!trimmedCode) {
      rowErr.code = 'يرجى إدخال كود الطالب.';
      firstRowError ||= `الصف رقم ${idx + 1}: يرجى إدخال كود الطالب.`;
    } else {
      const lookup = lookupStudentForRegistration(
        state,
        trimmedCode,
        actor.teamId,
        allCodes,
        idx
      );
      if (!lookup.ok || !lookup.user) {
        rowErr.code = lookup.error || 'كود الطالب غير صالح.';
        firstRowError ||= `الصف رقم ${idx + 1}: ${rowErr.code}`;
      } else {
        lookupUser = lookup.user;
      }
    }

    const phoneCheck = validateEgyptianMobile(trimmedPhone);
    if (!phoneCheck.valid) {
      rowErr.phone = phoneCheck.error;
      firstRowError ||= `الصف رقم ${idx + 1}: ${phoneCheck.error}`;
    } else if (seenPhones.has(phoneCheck.normalized)) {
      rowErr.phone = 'رقم التليفون مكرر في هذه الاستمارة';
      firstRowError ||= `الصف رقم ${idx + 1}: رقم التليفون مكرر في هذه الاستمارة`;
    } else {
      seenPhones.set(phoneCheck.normalized, idx);
    }

    if (rowErr.code || rowErr.phone || !lookupUser) {
      failingRows[idx] = rowErr;
    } else {
      const regDate = raw.registrationDate.trim() || today;
      enteredStudentIds.push(lookupUser.id);
      validatedRows.push({
        rowNumber: idx + 1,
        userId: lookupUser.id,
        studentCode: lookupUser.code,
        studentName: lookupUser.name,
        phone: phoneCheck.normalized,
        registrationDate: regDate,
      });
    }
  }

  if (firstRowError) {
    return {
      ok: false,
      error: firstRowError,
      state,
      failingRows,
    };
  }

  if (enteredStudentIds.length < 2) {
    return {
      ok: false,
      error: 'يجب تسجيل طالبين على الأقل (قائد الفريق وطالب واحد على الأقل) قبل إرسال الاستمارة.',
      state,
    };
  }
  if (enteredStudentIds.length > MAX_TEAM_STUDENTS) {
    return {
      ok: false,
      error: `الحد الأقصى للطلاب في الفريق هو ${MAX_TEAM_STUDENTS} طالباً.`,
      state,
    };
  }

  const existingTeam = actor.teamId ? getTeamById(state, actor.teamId) : undefined;
  const doctorUsers = state.users.filter((u) => u.role === 'doctor');
  const fallbackDoctor = doctorUsers[0] ?? null;
  const requestedDoctor1 =
    (payload.doctor1Id
      ? doctorUsers.find((u) => u.id === payload.doctor1Id)
      : undefined) ??
    doctorUsers.find((u) => u.name.trim() === payload.coordinatorName.trim()) ??
    (existingTeam?.doctorId
      ? state.users.find((u) => u.id === existingTeam.doctorId && u.role === 'doctor')
      : undefined) ??
    fallbackDoctor;
  const requestedDoctor2 =
    (payload.assistantDoctorId
      ? doctorUsers.find((u) => u.id === payload.assistantDoctorId)
      : undefined) ??
    (payload.assistantDoctorName
      ? doctorUsers.find((u) => u.name.trim() === payload.assistantDoctorName!.trim())
      : undefined) ??
    (existingTeam?.secondDoctorId
      ? doctorUsers.find((u) => u.id === existingTeam.secondDoctorId)
      : undefined) ??
    doctorUsers.find((u) => u.id !== requestedDoctor1?.id) ??
    null;

  if (!requestedDoctor1) {
    return { ok: false, error: 'يرجى اختيار الدكتور الأول (المنسق) من قائمة الدكاترة.', state };
  }
  if (!requestedDoctor2 || requestedDoctor2.id === requestedDoctor1.id) {
    return {
      ok: false,
      error: 'يرجى اختيار الدكتور الثاني (المراجع) بحيث يكون مختلفاً عن الدكتور الأول.',
      state,
    };
  }

  const coordinatorName = requestedDoctor1.name;
  const assistantDoctorName = requestedDoctor2.name;
  const assistantDoctorId = requestedDoctor2.id;

  const teamId = existingTeam ? existingTeam.id : `team-${Date.now()}`;
  const doctorId = requestedDoctor1.id;
  const secondDoctorId = requestedDoctor2.id;

  const nextChatMemberIds = Array.from(
    new Set([
      doctorId,
      secondDoctorId,
      ...enteredStudentIds.filter((id) => id !== doctorId && id !== secondDoctorId),
    ])
  ).slice(0, MAX_GROUP_MEMBERS);

  const nextTeams: Team[] = existingTeam
    ? state.teams.map((t) =>
        t.id === teamId
          ? {
              ...t,
              title: projectName,
              doctorId,
              secondDoctorId,
              leaderId: actor.id,
              chatMemberIds: nextChatMemberIds,
            }
          : t
      )
    : [
        ...state.teams,
        {
          id: teamId,
          code: `GP-2026-${String(state.teams.length + 1).padStart(2, '0')}`,
          title: projectName,
          doctorId,
          secondDoctorId,
          leaderId: actor.id,
          chatMemberIds: nextChatMemberIds,
        },
      ];

  let nextState: AppState = {
    ...state,
    teams: nextTeams,
  };

  // Unassign any students who were previously in this team (e.g. from needs_edit) but removed now
  const removedStudents = nextState.users.filter(
    (u) => u.role === 'student' && u.teamId === teamId && !enteredStudentIds.includes(u.id)
  );
  for (const rem of removedStudents) {
    const resUnassign = assignStudentToTeam(nextState, rem.code, null, {
      actor,
      reason: 'تعديل أعضاء استمارة التسجيل',
      skipLeaderGuard: true,
    });
    if (resUnassign.ok) {
      nextState = resUnassign.state;
    }
  }

  // Assign every entered student strictly through assignStudentToTeam (single source of truth)
  for (const row of validatedRows) {
    if (!row.userId) continue;
    const resAssign = assignStudentToTeam(nextState, row.studentCode, teamId, {
      actor,
      reason: `تسجيل في استمارة مشروع ${projectName}`,
    });
    if (!resAssign.ok) {
      return { ok: false, error: resAssign.error, state };
    }
    nextState = resAssign.state;
  }

  // Ensure chatMemberIds match both project doctors + exact entered students
  nextState = {
    ...nextState,
    teams: nextState.teams.map((t) =>
      t.id === teamId
        ? {
            ...t,
            doctorId,
            secondDoctorId,
            chatMemberIds: Array.from(
              new Set([
                doctorId,
                secondDoctorId,
                ...t.chatMemberIds.filter((id) => id !== doctorId && id !== secondDoctorId && enteredStudentIds.includes(id)),
              ])
            ).slice(0, MAX_GROUP_MEMBERS),
          }
        : t
    ),
  };

  const existingReg = nextState.registrations.find((r) => r.teamId === teamId);
  const projectNumber = existingReg?.projectNumber ?? generateProjectNumber(nextState.registrations);
  const regId = existingReg?.id ?? `reg-${Date.now()}`;

  const nextReg: ProjectRegistration = {
    id: regId,
    teamId,
    leaderId: actor.id,
    coordinatorName,
    projectName,
    specialization: payload.specialization,
    projectNumber,
    students: validatedRows,
    status: 'pending',
    submittedAt: today,
    doctor1Id: requestedDoctor1.id,
    doctor2Id: requestedDoctor2.id,
    assistantDoctorId,
    assistantDoctorName,
  };

  const nextRegistrations = existingReg
    ? nextState.registrations.map((r) => (r.id === existingReg.id ? nextReg : r))
    : [nextReg, ...nextState.registrations];

  const membersSummary = validatedRows
    .filter((r) => r.userId)
    .map((r) => `${r.studentName} (${r.studentCode})`)
    .join('، ');

  const existingReq = nextState.requests.find((r) => r.registrationId === regId);
  const requestEntry: ProjectRequest = {
    id: existingReq?.id ?? `req-${Date.now()}`,
    requestType: 'registration',
    teamId,
    registrationId: regId,
    title: projectName,
    members: membersSummary,
    description: `استمارة تسجيل بحث التخرج الرسمية (${projectNumber}) — التخصص: ${payload.specialization} · المنسق: ${coordinatorName} · عدد الطلاب: ${enteredStudentIds.length} من ${MAX_TEAM_STUDENTS}.`,
    submittedDate: today,
    status: 'pending',
  };

  const nextRequests = existingReq
    ? nextState.requests.map((r) => (r.id === existingReq.id ? requestEntry : r))
    : [requestEntry, ...nextState.requests];

  // Immediately reserve all submitted student codes & release removed ones
  const newReservations: StudentReservation[] = validatedRows
    .filter((r) => r.userId)
    .map((r) => ({
      studentCode: r.studentCode,
      userId: r.userId!,
      teamId,
      registrationId: regId,
      projectName,
      reservedAt: today,
    }));

  const keptReservations = (nextState.reservations ?? []).filter(
    (res) => res.registrationId !== regId && res.teamId !== teamId
  );

  let nextAudit = nextState.auditLogs;
  if (removedStudents.length > 0) {
    nextAudit = appendAudit(
      nextState,
      actor,
      'reservation_release',
      `${projectNumber} — ${projectName}`,
      `تحرير حجز ${removedStudents.map((s) => `${s.name} (${s.code})`).join('، ')} بعد إزالتهم من الاستمارة.`
    );
  }

  const filteredExistingNotices = nextState.loginNotices.filter(
    (n) => !(enteredStudentIds.includes(n.userId) && n.projectName === projectName)
  );

  return {
    ok: true,
    state: {
      ...nextState,
      registrations: nextRegistrations,
      registrationApprovals: nextState.registrationApprovals.filter(
        (a) => a.registrationId !== regId
      ),
      requests: nextRequests,
      reservations: [...newReservations, ...keptReservations],
      loginNotices: filteredExistingNotices,
      auditLogs: nextAudit,
    },
  };
}

export function adminUpdateRegistrationAction(
  state: AppState,
  actor: User,
  registrationId: string,
  payload: {
    coordinatorName: string;
    projectName: string;
    specialization: SpecializationType;
    students: RegistrationStudentRow[];
    status: RegistrationStatus;
    reviewNote?: string;
  }
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const existing = state.registrations.find((r) => r.id === registrationId);
  if (!existing) {
    return { ok: false, error: 'استمارة التسجيل غير موجودة.', state };
  }

  const coordinatorName = payload.coordinatorName.trim();
  const projectName = payload.projectName.trim();
  if (!coordinatorName) return { ok: false, error: 'يرجى إدخال اسم المنسق.', state };
  if (!projectName) return { ok: false, error: 'يرجى إدخال اسم المشروع.', state };
  if (!SPECIALIZATION_OPTIONS.includes(payload.specialization)) {
    return { ok: false, error: 'يرجى اختيار التخصص الدراسي.', state };
  }

  const inputRows = payload.students.slice(0, MAX_TEAM_STUDENTS);
  const allCodes = inputRows.map((r) => r.studentCode);
  const validatedRows: RegistrationStudentRow[] = [];
  const enteredStudentIds: string[] = [];
  const seenPhones = new Set<string>();

  for (let idx = 0; idx < MAX_TEAM_STUDENTS; idx++) {
    const raw = inputRows[idx] ?? {
      rowNumber: idx + 1,
      userId: null,
      studentCode: '',
      studentName: '',
      phone: '',
      registrationDate: '',
    };
    const trimmedCode = normalizeDigits(raw.studentCode).trim();
    const trimmedPhone = raw.phone.trim();

    if (!trimmedCode && !trimmedPhone) {
      validatedRows.push({
        rowNumber: idx + 1,
        userId: null,
        studentCode: '',
        studentName: '',
        phone: '',
        registrationDate: '',
      });
      continue;
    }

    const lookup = lookupStudentForRegistration(
      state,
      trimmedCode,
      existing.teamId,
      allCodes,
      idx
    );
    if (!lookup.ok || !lookup.user) {
      return {
        ok: false,
        error: `الصف رقم ${idx + 1}: ${lookup.error || 'كود الطالب غير صالح.'}`,
        state,
      };
    }

    const phoneCheck = validateEgyptianMobile(trimmedPhone);
    if (!phoneCheck.valid) {
      return {
        ok: false,
        error: `الصف رقم ${idx + 1}: ${phoneCheck.error}`,
        state,
      };
    }
    if (seenPhones.has(phoneCheck.normalized)) {
      return {
        ok: false,
        error: `الصف رقم ${idx + 1}: رقم التليفون مكرر في هذه الاستمارة`,
        state,
      };
    }
    seenPhones.add(phoneCheck.normalized);

    enteredStudentIds.push(lookup.user.id);
    validatedRows.push({
      rowNumber: idx + 1,
      userId: lookup.user.id,
      studentCode: lookup.user.code,
      studentName: lookup.user.name,
      phone: phoneCheck.normalized,
      registrationDate: raw.registrationDate.trim() || getTodayIsoDate(),
    });
  }

  if (enteredStudentIds.length < 2) {
    return {
      ok: false,
      error: 'يجب أن تحتوي الاستمارة على طالبين على الأقل.',
      state,
    };
  }

  const today = getTodayIsoDate();
  const team = getTeamById(state, existing.teamId);
  const doctorId = team?.doctorId ?? state.users.find((u) => u.role === 'doctor')?.id ?? null;
  const secondDocId =
    team?.secondDoctorId && team.secondDoctorId !== doctorId
      ? team.secondDoctorId
      : state.users.find((u) => u.role === 'doctor' && u.id !== doctorId)?.id;
  const secondDocUser = secondDocId
    ? state.users.find((u) => u.id === secondDocId && u.role === 'doctor')
    : undefined;
  const nextChatMemberIds = Array.from(
    new Set([
      ...(doctorId ? [doctorId] : []),
      ...(secondDocId ? [secondDocId] : []),
      ...enteredStudentIds.filter((id) => id !== doctorId && id !== secondDocId),
    ])
  ).slice(0, MAX_GROUP_MEMBERS);

  const firstDocName = state.users.find((u) => u.id === doctorId)?.name ?? coordinatorName;
  const secondDocName = secondDocUser?.name ?? existing.assistantDoctorName;
  const nextReg: ProjectRegistration = {
    ...existing,
    coordinatorName: firstDocName,
    doctor1Id: doctorId,
    doctor2Id: secondDocId ?? null,
    assistantDoctorId: secondDocId,
    assistantDoctorName: secondDocName,
    projectName,
    specialization: payload.specialization,
    students: validatedRows,
    status: payload.status,
    reviewNote: payload.reviewNote?.trim() || undefined,
    approvedAt: payload.status === 'approved' ? existing.approvedAt || today : undefined,
    doctorSignatureName: payload.status === 'approved' ? firstDocName : undefined,
    reviewerName: payload.status === 'approved' ? (secondDocName ?? firstDocName) : undefined,
  };

  const membersSummary = validatedRows
    .filter((r) => r.userId)
    .map((r) => `${r.studentName} (${r.studentCode})`)
    .join('، ');

  const mappedReqStatus: RequestStatus =
    payload.status === 'approved'
      ? 'accepted'
      : payload.status === 'needs_edit'
      ? 'needs_edit'
      : payload.status === 'rejected'
      ? 'rejected'
      : 'pending';

  let nextState = state;
  const removedStudents = nextState.users.filter(
    (u) => u.role === 'student' && u.teamId === existing.teamId && !enteredStudentIds.includes(u.id)
  );
  for (const rem of removedStudents) {
    const resUnassign = assignStudentToTeam(nextState, rem.code, null, {
      actor,
      reason: 'تعديل إداري على استمارة التسجيل',
      skipLeaderGuard: true,
    });
    if (resUnassign.ok) nextState = resUnassign.state;
  }
  for (const row of validatedRows) {
    if (!row.userId) continue;
    const resAssign = assignStudentToTeam(nextState, row.studentCode, existing.teamId, {
      actor,
      reason: `تحديث استمارة ${existing.projectNumber}`,
      skipAudit: true,
    });
    if (!resAssign.ok) return { ok: false, error: resAssign.error, state };
    nextState = resAssign.state;
  }

  const studentIds = nextState.users
    .filter((u) => u.role === 'student' && u.teamId === existing.teamId)
    .map((u) => u.id);

  let nextLoginNotices = nextState.loginNotices;
  if (payload.status === 'approved' && existing.status !== 'approved') {
    const createdNotices: LoginNotice[] = studentIds.map((uid) => ({
      id: `lnotice-${Date.now()}-${uid}`,
      userId: uid,
      projectName,
      message: `تم تفعيل حسابك في مشروع ${projectName}`,
      createdAt: today,
      dismissed: false,
    }));
    const keptNotices = nextState.loginNotices.filter(
      (n) => !(studentIds.includes(n.userId) && n.projectName === projectName)
    );
    nextLoginNotices = [...createdNotices, ...keptNotices];
  } else if (payload.status !== 'approved') {
    nextLoginNotices = nextState.loginNotices.filter(
      (n) => !(studentIds.includes(n.userId) && n.projectName === projectName)
    );
  }

  const nextReservations =
    payload.status === 'rejected'
      ? (nextState.reservations ?? []).filter((r) => r.registrationId !== registrationId)
      : [
          ...validatedRows
            .filter((r) => r.userId)
            .map((r) => ({
              studentCode: r.studentCode,
              userId: r.userId!,
              teamId: existing.teamId,
              registrationId,
              projectName,
              reservedAt: today,
            })),
          ...(nextState.reservations ?? []).filter((r) => r.registrationId !== registrationId),
        ];

  return {
    ok: true,
    state: {
      ...nextState,
      teams: nextState.teams.map((t) =>
        t.id === existing.teamId
          ? { ...t, title: projectName, chatMemberIds: nextChatMemberIds }
          : t
      ),
      registrations: nextState.registrations.map((r) =>
        r.id === registrationId ? nextReg : r
      ),
      requests: nextState.requests.map((r) =>
        r.registrationId === registrationId
          ? {
              ...r,
              title: projectName,
              members: membersSummary,
              description: `استمارة تسجيل بحث التخرج الرسمية (${existing.projectNumber}) — التخصص: ${payload.specialization} · المنسق: ${coordinatorName} · عدد الطلاب: ${enteredStudentIds.length} من ${MAX_TEAM_STUDENTS}.`,
              status: mappedReqStatus,
              reviewNote: payload.reviewNote?.trim() || undefined,
            }
          : r
      ),
      reservations: nextReservations,
      loginNotices: nextLoginNotices,
      auditLogs: appendAudit(
        nextState,
        actor,
        'registration_update',
        `${existing.projectNumber} — ${projectName}`,
        `تعديل بيانات استمارة تسجيل بحث التخرج (الحالة: ${payload.status}، عدد الطلاب: ${enteredStudentIds.length}).`
      ),
    },
  };
}

export function dismissLoginNoticeAction(
  state: AppState,
  userId: string,
  noticeId: string
): AppState {
  return {
    ...state,
    loginNotices: state.loginNotices.map((n) =>
      n.id === noticeId && n.userId === userId ? { ...n, dismissed: true } : n
    ),
  };
}

// ---------- Admin Actions (Accounts, Role Permissions, Per-User Overrides, Teams) ----------

function ensureAdminActor(actor: User | null | undefined, state: AppState): ActionResult | null {
  if (!actor || actor.role !== 'admin' || actor.status === 'disabled') {
    return { ok: false, error: 'هذا الإجراء متاح لحساب السوبر أدمن النشط فقط.', state };
  }
  return null;
}

export function adminCreateAccountAction(
  state: AppState,
  actor: User,
  payload: { name: string; email: string; code: string; password: string; role: UserRole }
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();
  const code = normalizeDigits(payload.code).trim();
  const password = payload.password.trim();

  if (!name) return { ok: false, error: 'يرجى إدخال اسم المستخدم.', state };
  if (!email || !email.includes('@')) return { ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.', state };
  if (!code) return { ok: false, error: 'يرجى إدخال الكود الأكاديمي.', state };
  if (password.length < 6) {
    return { ok: false, error: 'كلمة المرور المؤقتة يجب ألا تقل عن 6 أحرف.', state };
  }
  if (state.users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: 'البريد الإلكتروني مستخدم بالفعل لحساب آخر.', state };
  }
  if (state.users.some((u) => normalizeDigits(u.code).toLowerCase() === code.toLowerCase())) {
    return { ok: false, error: 'الكود الأكاديمي مستخدم بالفعل لحساب آخر.', state };
  }

  const newUser: User = {
    id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    email,
    code,
    password,
    role: payload.role,
    teamId: null,
    status: 'active',
    department: payload.role === 'admin' ? 'إدارة المنصة' : 'نظم المعلومات الإدارية',
  };

  return {
    ok: true,
    state: {
      ...state,
      users: [newUser, ...state.users],
      auditLogs: appendAudit(
        state,
        actor,
        'account_create',
        `${newUser.name} (${newUser.code})`,
        `إنشاء حساب جديد بدور (${newUser.role}).`,
        newUser.id
      ),
    },
  };
}

export function adminEditAccountAction(
  state: AppState,
  actor: User,
  userId: string,
  payload: { name: string; email: string; code: string }
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'الحساب غير موجود.', state };

  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();
  const code = normalizeDigits(payload.code).trim();
  if (!name) return { ok: false, error: 'يرجى إدخال الاسم.', state };
  if (!email || !email.includes('@')) return { ok: false, error: 'يرجى إدخال بريد إلكتروني صحيح.', state };
  if (!code) return { ok: false, error: 'يرجى إدخال الكود.', state };

  if (state.users.some((u) => u.id !== userId && u.email.toLowerCase() === email)) {
    return { ok: false, error: 'البريد الإلكتروني مستخدم لحساب آخر.', state };
  }
  if (
    state.users.some(
      (u) => u.id !== userId && normalizeDigits(u.code).toLowerCase() === code.toLowerCase()
    )
  ) {
    return { ok: false, error: 'الكود مستخدم لحساب آخر.', state };
  }

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) => (u.id === userId ? { ...u, name, email, code } : u)),
      auditLogs: appendAudit(
        state,
        actor,
        'account_edit',
        `${name} (${code})`,
        `تحديث بيانات الحساب الأساسية.`,
        userId
      ),
    },
  };
}

export function adminChangeUserRoleAction(
  state: AppState,
  actor: User,
  userId: string,
  newRole: UserRole
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'الحساب غير موجود.', state };
  if (target.id === actor.id && newRole !== 'admin') {
    return { ok: false, error: 'لا يمكن سحب دور السوبر أدمن من الحساب الحالي.', state };
  }
  if (target.role === newRole) return { ok: true, state };

  const oldRole = target.role;
  // Keep team leader consistency if demoting a leader
  const nextTeams = state.teams.map((t) =>
    t.leaderId === userId && newRole !== 'leader' ? { ...t, leaderId: null } : t
  );

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: newRole,
              teamId: newRole === 'admin' ? null : u.teamId,
            }
          : u
      ),
      teams: nextTeams,
      auditLogs: appendAudit(
        state,
        actor,
        'role_change',
        `${target.name} (${target.code})`,
        `تغيير الدور من ${oldRole} إلى ${newRole}.`,
        userId
      ),
    },
  };
}

export function adminToggleAccountStatusAction(
  state: AppState,
  actor: User,
  userId: string
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'الحساب غير موجود.', state };
  if (target.id === actor.id) {
    return { ok: false, error: 'لا يمكن تعطيل حساب السوبر أدمن النشط حالياً.', state };
  }

  const nextStatus: AccountStatus = target.status === 'active' ? 'disabled' : 'active';
  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)),
      auditLogs: appendAudit(
        state,
        actor,
        nextStatus === 'disabled' ? 'account_disable' : 'account_enable',
        `${target.name} (${target.code})`,
        nextStatus === 'disabled' ? 'تعطيل الحساب ومنعه من تسجيل الدخول.' : 'إعادة تفعيل الحساب.',
        userId
      ),
    },
  };
}

export function adminResetPasswordAction(
  state: AppState,
  actor: User,
  userId: string,
  tempPassword: string
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'الحساب غير موجود.', state };

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) => (u.id === userId ? { ...u, password: tempPassword } : u)),
      auditLogs: appendAudit(
        state,
        actor,
        'password_reset',
        `${target.name} (${target.code})`,
        'إعادة تعيين كلمة المرور إلى كلمة مرور مؤقتة.',
        userId
      ),
    },
  };
}

export function adminSaveRolePermissionsAction(
  state: AppState,
  actor: User,
  nextMap: RolePermissionMap
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const sanitized: RolePermissionMap = {
    student: [...new Set(nextMap.student)],
    leader: [...new Set(nextMap.leader)],
    doctor: [...new Set(nextMap.doctor)],
    admin: [...PERMISSION_KEYS], // Admin is locked
  };

  return {
    ok: true,
    state: {
      ...state,
      rolePermissions: sanitized,
      auditLogs: appendAudit(
        state,
        actor,
        'role_permissions_update',
        'مصفوفة صلاحيات الأدوار',
        'تحديث الصلاحيات الافتراضية للأدوار وتطبيقها فوراً.'
      ),
    },
  };
}

export function adminResetRolePermissionsAction(state: AppState, actor: User): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  return {
    ok: true,
    state: {
      ...state,
      rolePermissions: cloneDefaultRolePermissions(),
      auditLogs: appendAudit(
        state,
        actor,
        'role_permissions_reset',
        'مصفوفة صلاحيات الأدوار',
        'استعادة جميع صلاحيات الأدوار إلى الإعدادات الافتراضية.'
      ),
    },
  };
}

export function adminSetUserPermissionOverrideAction(
  state: AppState,
  actor: User,
  userId: string,
  permissionKey: PermissionKey,
  value: boolean | null // null removes override (inherits from role)
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'المستخدم غير موجود.', state };
  if (target.role === 'admin') {
    return { ok: false, error: 'صلاحيات دور السوبر أدمن مقفلة ولا يمكن تعديلها.', state };
  }

  const currentOverrides = { ...(target.permissionOverrides ?? {}) };
  if (value === null) {
    delete currentOverrides[permissionKey];
  } else {
    currentOverrides[permissionKey] = value;
  }

  const label =
    value === null
      ? `إعادة صلاحية (${permissionKey}) للوراثة من الدور`
      : value
      ? `منح استثناء صلاحية (${permissionKey})`
      : `سحب صلاحية (${permissionKey}) باستثناء فردي`;

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) =>
        u.id === userId ? { ...u, permissionOverrides: currentOverrides } : u
      ),
      auditLogs: appendAudit(
        state,
        actor,
        'user_permissions_override',
        `${target.name} (${target.code})`,
        label,
        userId
      ),
    },
  };
}

export function adminClearUserOverridesAction(
  state: AppState,
  actor: User,
  userId: string
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const target = state.users.find((u) => u.id === userId);
  if (!target) return { ok: false, error: 'المستخدم غير موجود.', state };

  return {
    ok: true,
    state: {
      ...state,
      users: state.users.map((u) =>
        u.id === userId ? { ...u, permissionOverrides: undefined } : u
      ),
      auditLogs: appendAudit(
        state,
        actor,
        'user_permissions_clear',
        `${target.name} (${target.code})`,
        'مسح جميع الصلاحيات المخصصة والرجوع إلى افتراضي الدور.',
        userId
      ),
    },
  };
}

export function adminCreateTeamAction(
  state: AppState,
  actor: User,
  payload: { code: string; title: string; doctorId: string | null; secondDoctorId?: string | null }
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const code = payload.code.trim().toUpperCase();
  const title = payload.title.trim();
  if (!code) return { ok: false, error: 'يرجى إدخال كود الفريق.', state };
  if (!title) return { ok: false, error: 'يرجى إدخال عنوان مشروع التخرج.', state };
  if (state.teams.some((t) => t.code.toUpperCase() === code)) {
    return { ok: false, error: 'كود الفريق مسجل مسبقاً.', state };
  }
  if (
    payload.doctorId &&
    payload.secondDoctorId &&
    payload.doctorId === payload.secondDoctorId
  ) {
    return { ok: false, error: 'الدكتور الأول والدكتور الثاني يجب أن يكونا مختلفين.', state };
  }

  const chatMemberIds = [payload.doctorId, payload.secondDoctorId].filter(
    (id): id is string => Boolean(id)
  );
  const newTeam: Team = {
    id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code,
    title,
    doctorId: payload.doctorId,
    secondDoctorId: payload.secondDoctorId ?? null,
    leaderId: null,
    chatMemberIds: Array.from(new Set(chatMemberIds)),
  };

  return {
    ok: true,
    state: {
      ...state,
      teams: [...state.teams, newTeam],
      auditLogs: appendAudit(
        state,
        actor,
        'team_create',
        `${code} — ${title}`,
        'إنشاء فريق مشروع تخرج جديد.'
      ),
    },
  };
}

export function adminAssignStudentToTeamAction(
  state: AppState,
  actor: User,
  userId: string,
  targetTeamId: string
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const user = state.users.find((u) => u.id === userId);
  if (!user || (user.role !== 'student' && user.role !== 'leader')) {
    return { ok: false, error: 'يمكن إسناد حسابات الطلاب وقادة الفرق فقط.', state };
  }
  const targetTeam = state.teams.find((t) => t.id === targetTeamId);
  if (!targetTeam) return { ok: false, error: 'الفريق المحدد غير موجود.', state };
  if (user.teamId === targetTeamId) return { ok: true, state };

  const conflict = isStudentReservationActive(state, user, targetTeamId);
  if (conflict.kind !== 'none') {
    const errorMsg =
      conflict.kind === 'reserved_other_form'
        ? 'الطالب محجوز في استمارة قيد المراجعة ولا يمكن إسناده حالياً.'
        : 'الطالب مسجل بالفعل في فريق آخر. استخدم زر «نقل» لنقل الطالب.';
    return { ok: false, error: errorMsg, state };
  }

  const assigned = assignStudentToTeam(state, user.code, targetTeamId, {
    actor,
    reason: `إسناد إداري إلى فريق ${targetTeam.code}`,
    skipAudit: true,
  });
  if (!assigned.ok) return assigned;

  return {
    ok: true,
    state: {
      ...assigned.state,
      auditLogs: appendAudit(
        assigned.state,
        actor,
        'team_assign_member',
        `${user.name} (${user.code})`,
        `إسناد الطالب إلى فريق ${targetTeam.code} وإضافته لمجموعة المحادثة.`,
        userId
      ),
    },
  };
}

export function adminSetTeamLeaderAction(
  state: AppState,
  actor: User,
  teamId: string,
  newLeaderId: string | null
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return { ok: false, error: 'الفريق غير موجود.', state };

  if (newLeaderId) {
    const candidate = state.users.find((u) => u.id === newLeaderId);
    if (!candidate || candidate.teamId !== teamId) {
      return { ok: false, error: 'يجب أن يكون قائد الفريق من أعضاء نفس الفريق.', state };
    }
    if (candidate.role === 'doctor' || candidate.role === 'admin') {
      return { ok: false, error: 'لا يمكن تعيين مشرف أو أدمن كقائد فريق طلابي.', state };
    }
  }

  const previousLeaderId = team.leaderId;
  if (previousLeaderId === newLeaderId) return { ok: true, state };

  const nextUsers = state.users.map((u) => {
    if (u.id === previousLeaderId && u.role === 'leader') {
      return { ...u, role: 'student' as UserRole };
    }
    if (u.id === newLeaderId) {
      return { ...u, role: 'leader' as UserRole };
    }
    return u;
  });

  const newLeaderUser = state.users.find((u) => u.id === newLeaderId);
  const details = newLeaderUser
    ? `تعيين ${newLeaderUser.name} (${newLeaderUser.code}) قائداً وحيداً لفريق ${team.code}.`
    : `إلغاء تعيين قائد فريق ${team.code}.`;

  return {
    ok: true,
    state: {
      ...state,
      users: nextUsers,
      teams: state.teams.map((t) =>
        t.id === teamId ? { ...t, leaderId: newLeaderId } : t
      ),
      auditLogs: appendAudit(
        state,
        actor,
        'team_leader_change',
        newLeaderUser ? `${newLeaderUser.name} (${newLeaderUser.code})` : team.code,
        details,
        newLeaderId ?? undefined
      ),
    },
  };
}

export function adminSetTeamDoctorAction(
  state: AppState,
  actor: User,
  teamId: string,
  doctorId: string | null,
  slot: 'first' | 'second' = 'first'
): ActionResult {
  const denied = ensureAdminActor(actor, state);
  if (denied) return denied;

  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return { ok: false, error: 'الفريق غير موجود.', state };

  const otherDoctorId = slot === 'first' ? team.secondDoctorId : team.doctorId;
  if (doctorId && otherDoctorId && doctorId === otherDoctorId) {
    return {
      ok: false,
      error: 'هذا الدكتور معيّن بالفعل في الخانة الأخرى لهذا المشروع.',
      state,
    };
  }

  const previousDoctorId = slot === 'first' ? team.doctorId : (team.secondDoctorId ?? null);
  if (previousDoctorId === doctorId) return { ok: true, state };

  if (doctorId) {
    const doc = state.users.find((u) => u.id === doctorId && u.role === 'doctor');
    if (!doc) return { ok: false, error: 'المشرف المحدد غير صالح.', state };
  }

  let nextChatIds = team.chatMemberIds.filter((id) => id !== previousDoctorId);
  if (doctorId && !nextChatIds.includes(doctorId)) {
    if (nextChatIds.length >= MAX_GROUP_MEMBERS) {
      return {
        ok: false,
        error: `تعذر إضافة الدكتور إلى محادثة الفريق لأن المجموعة مكتملة (${MAX_GROUP_MEMBERS}/${MAX_GROUP_MEMBERS}).`,
        state,
      };
    }
    nextChatIds = [doctorId, ...nextChatIds];
  }

  const docUser = state.users.find((u) => u.id === doctorId);
  const teamPatch =
    slot === 'first' ? { doctorId } : { secondDoctorId: doctorId };

  const linkedReg = state.registrations.find((r) => r.teamId === teamId);
  const nextRegs = linkedReg
    ? state.registrations.map((r) =>
        r.id === linkedReg.id
          ? slot === 'first'
            ? {
                ...r,
                doctor1Id: doctorId,
                coordinatorName: docUser ? docUser.name : r.coordinatorName,
                doctorSignatureName: r.status === 'approved' ? (docUser?.name ?? undefined) : r.doctorSignatureName,
              }
            : {
                ...r,
                doctor2Id: doctorId,
                assistantDoctorId: doctorId ?? undefined,
                assistantDoctorName: docUser ? docUser.name : undefined,
                reviewerName: r.status === 'approved' ? (docUser?.name ?? undefined) : r.reviewerName,
              }
          : r
      )
    : state.registrations;

  return {
    ok: true,
    state: {
      ...state,
      teams: state.teams.map((t) =>
        t.id === teamId ? { ...t, ...teamPatch, chatMemberIds: nextChatIds } : t
      ),
      registrations: nextRegs,
      auditLogs: appendAudit(
        state,
        actor,
        'team_doctor_change',
        `${team.code}`,
        docUser
          ? `تعيين ${docUser.name} ${slot === 'first' ? 'دكتوراً أول (منسقاً)' : 'دكتوراً ثانياً (مراجعاً)'} للفريق.`
          : `إزالة الدكتور ${slot === 'first' ? 'الأول' : 'الثاني'} عن الفريق.`,
        doctorId ?? undefined
      ),
    },
  };
}

export function resetDemoDataAction(): AppState {
  const fresh = createSeedState();
  savePersistedState(fresh);
  return fresh;
}




