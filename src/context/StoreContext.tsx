import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActionResult,
  AppState,
  PORTAL_CREDENTIALS,
  PermissionKey,
  RegistrationStatus,
  RegistrationStudentRow,
  RegistrationSubmitPayload,
  RequestStatus,
  RolePermissionMap,
  STORAGE_KEY,
  SpecializationType,
  StudentWaitingInfo,
  SubmissionStatus,
  TaskPriority,
  TaskStatus,
  User,
  UserRole,
  acknowledgeDataConflictAction,
  addChatMemberAction,
  adminAssignStudentToTeamAction,
  adminChangeUserRoleAction,
  adminClearUserOverridesAction,
  adminCreateAccountAction,
  adminCreateTeamAction,
  adminEditAccountAction,
  adminResetPasswordAction,
  adminResetRolePermissionsAction,
  adminSaveRolePermissionsAction,
  adminSetTeamDoctorAction,
  adminSetTeamLeaderAction,
  adminSetUserPermissionOverrideAction,
  adminToggleAccountStatusAction,
  adminUpdateRegistrationAction,
  approveMeetingAction,
  can as canHelper,
  createFeedbackAction,
  createMeetingAction,
  createSubmissionAction,
  createTaskAction,
  decideProjectRequestAction,
  deleteMeetingAction,
  dismissLoginNoticeAction,
  getCurrentUser,
  getStudentWaitingInfo,
  isStudentActive as isStudentActiveHelper,
  loadPersistedState,
  loginWithRole,
  logoutUser,
  markLeaderNoticeReadAction,
  markNotificationReadAction,
  moveStudentToTeamAction,
  needsLeaderRegistration,
  normalizeAppStateArrays,
  removeChatMemberAction,
  removeStudentFromTeamAction,
  requestLeaveTeamAction,
  resetDemoDataAction,
  resolveTeamId,
  reviewSubmissionAction,
  savePersistedState,
  sendChatMessageAction,
  submitProjectRegistrationAction,
  toggleFeedbackResolvedAction,
  transferTeamLeadershipAction,
  transitionTaskStatusAction,
  validateAndRepairMembershipIntegrity,
} from '../data/projectStore';
import { getPortalHomePath } from '../utils/formatArabic';

export type ThemeMode = 'light' | 'dark';
export type PreviewRole = Exclude<UserRole, 'admin'>;

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  state: AppState;
  currentUser: User | null;
  effectiveUser: User | null;
  previewRole: PreviewRole | null;
  isPreviewMode: boolean;
  needsRegistration: boolean;
  isStudentActive: boolean;
  studentWaitingInfo: StudentWaitingInfo;
  refreshStudentStatus: () => StudentWaitingInfo;
  activeTeamId: string;
  setActiveTeamId: (teamId: string) => void;
  currentPath: string;
  theme: ThemeMode;
  toast: ToastMessage | null;
  dismissToast: () => void;
  toggleTheme: () => void;
  navigate: (path: string, replace?: boolean) => void;
  can: (permissionKey: PermissionKey) => boolean;
  startPreview: (role: PreviewRole) => void;
  stopPreview: () => void;
  login: (role: UserRole, identifier?: string) => ActionResult;
  logout: () => void;
  createTask: (payload: {
    teamId?: string;
    title: string;
    description: string;
    assigneeId: string;
    dueDate: string;
    priority: TaskPriority;
  }) => ActionResult;
  transitionTask: (taskId: string, toStatus: TaskStatus) => ActionResult;
  createSubmission: (payload: {
    fileName: string;
    fileSizeLabel: string;
    notes: string;
  }) => ActionResult;
  reviewSubmission: (
    submissionId: string,
    decision: Exclude<SubmissionStatus, 'under_review'>,
    comment?: string
  ) => ActionResult;
  createFeedback: (payload: {
    teamId?: string;
    targetType: 'submission' | 'task';
    targetTitle: string;
    comment: string;
  }) => ActionResult;
  markNotificationRead: (notificationId: string) => void;
  createMeeting: (payload: {
    teamId?: string;
    title: string;
    date: string;
    link: string;
  }) => ActionResult;
  approveMeeting: (meetingId: string) => ActionResult;
  deleteMeeting: (meetingId: string) => ActionResult;
  toggleFeedbackResolved: (feedbackId: string) => ActionResult;
  sendChatMessage: (text: string, teamId?: string) => ActionResult;
  addChatMember: (personId: string, teamId?: string) => ActionResult;
  removeChatMember: (personId: string, teamId?: string) => ActionResult;
  decideProjectRequest: (
    requestId: string,
    decision: Exclude<RequestStatus, 'pending'>,
    note?: string
  ) => ActionResult;
  submitRegistration: (payload: RegistrationSubmitPayload) => ActionResult;
  dismissLoginNotice: (noticeId: string) => void;
  requestLeaveTeam: (reason: string) => ActionResult;
  removeStudentFromTeam: (teamId: string, targetUserId: string, reason?: string) => ActionResult;
  moveStudentToTeam: (targetUserId: string, targetTeamId: string, reason?: string) => ActionResult;
  transferTeamLeadership: (teamId: string, newLeaderId: string) => ActionResult;
  acknowledgeDataConflict: (conflictId: string) => void;
  markLeaderNoticeRead: (noticeId: string) => void;
  // Admin actions
  adminCreateAccount: (payload: {
    name: string;
    email: string;
    code: string;
    password: string;
    role: UserRole;
  }) => ActionResult;
  adminEditAccount: (
    userId: string,
    payload: { name: string; email: string; code: string }
  ) => ActionResult;
  adminChangeUserRole: (userId: string, newRole: UserRole) => ActionResult;
  adminToggleAccountStatus: (userId: string) => ActionResult;
  adminResetPassword: (userId: string) => ActionResult;
  adminSaveRolePermissions: (nextMap: RolePermissionMap) => ActionResult;
  adminResetRolePermissions: () => ActionResult;
  adminSetUserPermissionOverride: (
    userId: string,
    permissionKey: PermissionKey,
    value: boolean | null
  ) => ActionResult;
  adminClearUserOverrides: (userId: string) => ActionResult;
  adminCreateTeam: (payload: { code: string; title: string; doctorId: string | null }) => ActionResult;
  adminAssignStudentToTeam: (userId: string, targetTeamId: string) => ActionResult;
  adminSetTeamLeader: (teamId: string, newLeaderId: string | null) => ActionResult;
  adminSetTeamDoctor: (teamId: string, doctorId: string | null) => ActionResult;
  adminUpdateRegistration: (
    registrationId: string,
    payload: {
      coordinatorName: string;
      projectName: string;
      specialization: SpecializationType;
      students: RegistrationStudentRow[];
      status: RegistrationStatus;
      reviewNote?: string;
    }
  ) => ActionResult;
  resetDemoData: () => void;
  showToast: (type: 'success' | 'error' | 'info', text: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const THEME_STORAGE_KEY = 'egi_platform_theme_v1';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [previewRole, setPreviewRole] = useState<PreviewRole | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const skipNextSaveRef = useRef(false);
  const toastedConflictsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const incoming = JSON.parse(e.newValue) as AppState;
        if (!incoming || !Array.isArray(incoming.users) || !Array.isArray(incoming.teams)) return;
        const normalized = normalizeAppStateArrays(incoming);
        const { state: repaired } = validateAndRepairMembershipIntegrity(normalized);
        skipNextSaveRef.current = true;
        setState((prev) => ({
          ...repaired,
          currentUserId: prev.currentUserId,
        }));
      } catch {
        // ignore malformed storage sync event
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setCurrentPath(path);
  }, []);

  const currentUser = useMemo(() => getCurrentUser(state), [state]);

  const isPreviewMode = Boolean(currentUser && currentUser.role === 'admin' && previewRole);

  const effectiveUser = useMemo(() => {
    if (!currentUser) return null;
    if (isPreviewMode && previewRole) {
      const sampleId = PORTAL_CREDENTIALS[previewRole].userId;
      const sampleUser =
        state.users.find((u) => u.id === sampleId) ??
        state.users.find((u) => u.role === previewRole);
      if (sampleUser) {
        return sampleUser;
      }
      return {
        ...currentUser,
        role: previewRole,
        teamId: state.teams[0]?.id ?? null,
      };
    }
    return currentUser;
  }, [currentUser, isPreviewMode, previewRole, state.users, state.teams]);

  const activeTeamId = useMemo(
    () => resolveTeamId(state, effectiveUser, selectedTeamId || undefined),
    [state, effectiveUser, selectedTeamId]
  );

  const needsRegistration = useMemo(
    () => !isPreviewMode && needsLeaderRegistration(state, effectiveUser),
    [state, effectiveUser, isPreviewMode]
  );

  const studentActive = useMemo(
    () =>
      effectiveUser?.role === 'student'
        ? isStudentActiveHelper(effectiveUser, state)
        : Boolean(effectiveUser),
    [effectiveUser, state]
  );

  const studentWaitingInfo = useMemo(
    () => getStudentWaitingInfo(effectiveUser, state),
    [effectiveUser, state]
  );

  const can = useCallback(
    (permissionKey: PermissionKey) => {
      return canHelper(effectiveUser, permissionKey, state.rolePermissions);
    },
    [effectiveUser, state.rolePermissions]
  );

  const runAction = useCallback(
    (res: ActionResult, successMessage?: string): ActionResult => {
      if (res.ok) {
        savePersistedState(res.state);
        setState(res.state);
        if (successMessage) showToast('success', successMessage);
      } else if (res.error) {
        showToast('error', res.error);
      }
      return res;
    },
    [showToast]
  );

  const getLatestMergedState = useCallback((): AppState => {
    if (typeof window === 'undefined' || !window.localStorage?.getItem(STORAGE_KEY)) {
      return state;
    }
    const fresh = loadPersistedState();
    return state.currentUserId ? { ...fresh, currentUserId: state.currentUserId } : fresh;
  }, [state]);

  useEffect(() => {
    if (!effectiveUser || (effectiveUser.role !== 'doctor' && effectiveUser.role !== 'admin')) {
      return;
    }
    const unacknowledged = (state.dataConflicts ?? []).filter(
      (c) => !c.acknowledgedByIds.includes(effectiveUser.id) && !toastedConflictsRef.current.has(c.id)
    );
    if (unacknowledged.length > 0) {
      unacknowledged.forEach((c) => toastedConflictsRef.current.add(c.id));
      showToast(
        'info',
        `تم اكتشاف وإصلاح تعارض عضوية تلقائياً للطالب ${unacknowledged[0].studentName} (${unacknowledged[0].studentCode}).`
      );
    }
  }, [effectiveUser, state.dataConflicts, showToast]);

  const blockIfPreview = useCallback((): ActionResult | null => {
    if (isPreviewMode) {
      const error = 'وضع المعاينة للقراءة فقط: لا يمكن تنفيذ إجراءات نيابة عن المستخدمين.';
      showToast('error', error);
      return { ok: false, error, state };
    }
    return null;
  }, [isPreviewMode, showToast, state]);

  const startPreview = useCallback(
    (role: PreviewRole) => {
      if (!currentUser || currentUser.role !== 'admin') return;
      setPreviewRole(role);
      setSelectedTeamId(state.teams[0]?.id ?? 'team-1');
      if (role === 'student') {
        const sampleId = PORTAL_CREDENTIALS.student.userId;
        const sampleStudent =
          state.users.find((u) => u.id === sampleId) ??
          state.users.find((u) => u.role === 'student');
        if (sampleStudent && !isStudentActiveHelper(sampleStudent, state)) {
          navigate('/student/waiting', true);
          return;
        }
      }
      navigate(getPortalHomePath(role), true);
    },
    [currentUser, navigate, state]
  );

  const stopPreview = useCallback(() => {
    setPreviewRole(null);
    navigate('/admin', true);
  }, [navigate]);

  const refreshStudentStatus = useCallback((): StudentWaitingInfo => {
    const fresh = loadPersistedState();
    const mergedState: AppState = state.currentUserId
      ? { ...fresh, currentUserId: state.currentUserId }
      : fresh;
    setState(mergedState);
    const subjectId = isPreviewMode && effectiveUser ? effectiveUser.id : mergedState.currentUserId;
    const subjectUser = mergedState.users.find((u) => u.id === subjectId) ?? null;
    const active = isStudentActiveHelper(subjectUser, mergedState);
    const info = getStudentWaitingInfo(subjectUser, mergedState);
    if (subjectUser?.role === 'student') {
      if (active) {
        showToast('success', info.message);
        navigate('/student', true);
      } else {
        showToast('info', info.message);
      }
    }
    return info;
  }, [state.currentUserId, isPreviewMode, effectiveUser, showToast, navigate]);

  const login = useCallback(
    (role: UserRole, identifier?: string) => {
      const res = loginWithRole(state, role, identifier);
      if (res.ok) {
        setPreviewRole(null);
        setSelectedTeamId('');
        setToast(null);
        setState(res.state);
        const loggedUser = getCurrentUser(res.state);
        if (loggedUser && needsLeaderRegistration(res.state, loggedUser)) {
          navigate('/leader/registration', true);
        } else if (
          loggedUser &&
          loggedUser.role === 'student' &&
          !isStudentActiveHelper(loggedUser, res.state)
        ) {
          navigate('/student/waiting', true);
        } else {
          navigate(getPortalHomePath(role), true);
        }
      } else if (res.error) {
        showToast('error', res.error);
      }
      return res;
    },
    [state, navigate, showToast]
  );

  const logout = useCallback(() => {
    setPreviewRole(null);
    setSelectedTeamId('');
    setToast(null);
    setState((prev) => logoutUser(prev));
    navigate('/', true);
  }, [navigate]);

  const createTask = useCallback(
    (payload: {
      teamId?: string;
      title: string;
      description: string;
      assigneeId: string;
      dueDate: string;
      priority: TaskPriority;
    }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        createTaskAction(state, currentUser, { ...payload, teamId: payload.teamId ?? activeTeamId }),
        'تم إنشاء المهمة وإسنادها بنجاح.'
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const transitionTask = useCallback(
    (taskId: string, toStatus: TaskStatus) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        transitionTaskStatusAction(state, currentUser, taskId, toStatus),
        'تم تحديث حالة المهمة.'
      );
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const createSubmission = useCallback(
    (payload: { fileName: string; fileSizeLabel: string; notes: string }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        createSubmissionAction(state, currentUser, payload),
        'تم إرسال التسليم بنجاح وإشعار المشرف وقائد الفريق.'
      );
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const reviewSubmission = useCallback(
    (
      submissionId: string,
      decision: Exclude<SubmissionStatus, 'under_review'>,
      comment?: string
    ) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        reviewSubmissionAction(state, currentUser, submissionId, decision, comment),
        'تم حفظ قرار التقييم.'
      );
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const createFeedback = useCallback(
    (payload: {
      teamId?: string;
      targetType: 'submission' | 'task';
      targetTitle: string;
      comment: string;
    }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        createFeedbackAction(state, currentUser, {
          ...payload,
          teamId: payload.teamId ?? activeTeamId,
        }),
        'تمت إضافة الملاحظة بنجاح.'
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      if (isPreviewMode || !currentUser) return;
      setState((prev) => markNotificationReadAction(prev, currentUser, notificationId));
    },
    [isPreviewMode, currentUser]
  );

  const createMeeting = useCallback(
    (payload: { teamId?: string; title: string; date: string; link: string }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const autoApproved = canHelper(currentUser, 'meetings.approve', state.rolePermissions);
      const msg = autoApproved
        ? 'تمت إضافة الاجتماع واعتماده مباشرة.'
        : 'تم إرسال مقترح الاجتماع وهو بانتظار اعتماد الدكتور.';
      return runAction(
        createMeetingAction(state, currentUser, { ...payload, teamId: payload.teamId ?? activeTeamId }),
        msg
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const approveMeeting = useCallback(
    (meetingId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(approveMeetingAction(state, currentUser, meetingId), 'تم اعتماد الاجتماع وإظهار الرابط.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const deleteMeeting = useCallback(
    (meetingId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(deleteMeetingAction(state, currentUser, meetingId), 'تم حذف الاجتماع.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const toggleFeedbackResolved = useCallback(
    (feedbackId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        toggleFeedbackResolvedAction(state, currentUser, feedbackId),
        'تم تحديث حالة معالجة الملاحظة.'
      );
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const sendChatMessage = useCallback(
    (text: string, teamId?: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(sendChatMessageAction(state, currentUser, text, teamId ?? activeTeamId));
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const addChatMember = useCallback(
    (personId: string, teamId?: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        addChatMemberAction(latest, actor, personId, teamId ?? activeTeamId),
        'تمت إضافة العضو إلى المجموعة.'
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction, getLatestMergedState]
  );

  const removeChatMember = useCallback(
    (personId: string, teamId?: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        removeChatMemberAction(state, currentUser, personId, teamId ?? activeTeamId),
        'تمت إزالة العضو من المجموعة.'
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const decideProjectRequest = useCallback(
    (
      requestId: string,
      decision: Exclude<RequestStatus, 'pending'>,
      note?: string
    ) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      const targetReq = latest.requests.find((r) => r.id === requestId);
      const isLeave = targetReq?.requestType === 'leave_request';
      const label = isLeave
        ? decision === 'accepted'
          ? 'تمت الموافقة على طلب ترك الفريق وإزالة العضو بنجاح.'
          : 'تم رفض طلب ترك الفريق.'
        : decision === 'accepted'
        ? 'تم قبول واعتماد الاستمارة بنجاح.'
        : decision === 'needs_edit'
        ? 'تم إرسال طلب التعديل لقائد الفريق.'
        : 'تم رفض الطلب.';
      return runAction(decideProjectRequestAction(latest, actor, requestId, decision, note), label);
    },
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState]
  );

  const submitRegistration = useCallback(
    (payload: RegistrationSubmitPayload) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      const res = submitProjectRegistrationAction(latest, actor, payload);
      if (!res.ok && res.state !== state) {
        // Sync local state with latest store state if another leader updated it concurrently
        setState(res.state);
      }
      return runAction(
        res,
        'تم إرسال استمارة تسجيل بحث التخرج بنجاح وإحالتها للمشرف الأكاديمي.'
      );
    },
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState]
  );

  const dismissLoginNotice = useCallback(
    (noticeId: string) => {
      if (isPreviewMode || !currentUser) return;
      setState((prev) => dismissLoginNoticeAction(prev, currentUser.id, noticeId));
    },
    [isPreviewMode, currentUser]
  );

  const requestLeaveTeam = useCallback(
    (reason: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        requestLeaveTeamAction(latest, actor, reason),
        'تم إرسال طلب ترك الفريق إلى الدكتور المشرف للمراجعة.'
      );
    },
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState]
  );

  const removeStudentFromTeam = useCallback(
    (teamId: string, targetUserId: string, reason?: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        removeStudentFromTeamAction(latest, actor, teamId, targetUserId, reason),
        'تمت إزالة الطالب من الفريق وتحديث السجلات والمهام المفتوحة.'
      );
    },
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState]
  );

  const moveStudentToTeam = useCallback(
    (targetUserId: string, targetTeamId: string, reason?: string) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        moveStudentToTeamAction(latest, actor, targetUserId, targetTeamId, reason),
        'تم نقل الطالب إلى الفريق الجديد وتحديث سجل العضوية.'
      );
    },
    [state, currentUser, runAction, getLatestMergedState]
  );

  const transferTeamLeadership = useCallback(
    (teamId: string, newLeaderId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        transferTeamLeadershipAction(latest, actor, teamId, newLeaderId),
        'تم نقل قيادة الفريق بنجاح.'
      );
    },
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState]
  );

  const acknowledgeDataConflict = useCallback(
    (conflictId: string) => {
      if (!effectiveUser) return;
      setState((prev) => acknowledgeDataConflictAction(prev, effectiveUser.id, conflictId));
    },
    [effectiveUser]
  );

  const markLeaderNoticeRead = useCallback(
    (noticeId: string) => {
      if (isPreviewMode || !currentUser) return;
      setState((prev) => markLeaderNoticeReadAction(prev, currentUser.id, noticeId));
    },
    [isPreviewMode, currentUser]
  );

  // Admin Bound Actions
  const adminCreateAccount = useCallback(
    (payload: { name: string; email: string; code: string; password: string; role: UserRole }) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminCreateAccountAction(state, currentUser, payload), 'تم إنشاء الحساب وتسجيله في سجل التدقيق.');
    },
    [state, currentUser, runAction]
  );

  const adminEditAccount = useCallback(
    (userId: string, payload: { name: string; email: string; code: string }) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminEditAccountAction(state, currentUser, userId, payload), 'تم تحديث بيانات الحساب.');
    },
    [state, currentUser, runAction]
  );

  const adminChangeUserRole = useCallback(
    (userId: string, newRole: UserRole) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminChangeUserRoleAction(state, currentUser, userId, newRole), 'تم تغيير دور المستخدم.');
    },
    [state, currentUser, runAction]
  );

  const adminToggleAccountStatus = useCallback(
    (userId: string) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminToggleAccountStatusAction(state, currentUser, userId), 'تم تحديث حالة الحساب.');
    },
    [state, currentUser, runAction]
  );

  const adminResetPassword = useCallback(
    (userId: string) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminResetPasswordAction(state, currentUser, userId),
        'تمت إعادة تعيين كلمة المرور المؤقتة (EGI@2026Reset).'
      );
    },
    [state, currentUser, runAction]
  );

  const adminSaveRolePermissions = useCallback(
    (nextMap: RolePermissionMap) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminSaveRolePermissionsAction(state, currentUser, nextMap),
        'تم حفظ مصفوفة الصلاحيات وتطبيقها على جميع المستخدمين فوراً.'
      );
    },
    [state, currentUser, runAction]
  );

  const adminResetRolePermissions = useCallback(() => {
    if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
    return runAction(
      adminResetRolePermissionsAction(state, currentUser),
      'تمت استعادة الصلاحيات الافتراضية لجميع الأدوار.'
    );
  }, [state, currentUser, runAction]);

  const adminSetUserPermissionOverride = useCallback(
    (userId: string, permissionKey: PermissionKey, value: boolean | null) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminSetUserPermissionOverrideAction(state, currentUser, userId, permissionKey, value),
        'تم تحديث الصلاحية الفردية للمستخدم.'
      );
    },
    [state, currentUser, runAction]
  );

  const adminClearUserOverrides = useCallback(
    (userId: string) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminClearUserOverridesAction(state, currentUser, userId),
        'تم مسح التخصيصات الفردية والرجوع لصلاحيات الدور.'
      );
    },
    [state, currentUser, runAction]
  );

  const adminCreateTeam = useCallback(
    (payload: { code: string; title: string; doctorId: string | null }) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminCreateTeamAction(state, currentUser, payload), 'تم إنشاء الفريق الجديد بنجاح.');
    },
    [state, currentUser, runAction]
  );

  const adminAssignStudentToTeam = useCallback(
    (userId: string, targetTeamId: string) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        adminAssignStudentToTeamAction(latest, actor, userId, targetTeamId),
        'تم إسناد الطالب إلى الفريق ومجموعة المحادثة الخاصة به.'
      );
    },
    [state, currentUser, runAction, getLatestMergedState]
  );

  const adminSetTeamLeader = useCallback(
    (teamId: string, newLeaderId: string | null) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminSetTeamLeaderAction(state, currentUser, teamId, newLeaderId),
        'تم تحديث قائد الفريق وتعديل الأدوار تلقائياً.'
      );
    },
    [state, currentUser, runAction]
  );

  const adminSetTeamDoctor = useCallback(
    (teamId: string, doctorId: string | null) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminSetTeamDoctorAction(state, currentUser, teamId, doctorId),
        'تم تحديث المشرف الأكاديمي للفريق.'
      );
    },
    [state, currentUser, runAction]
  );

  const adminUpdateRegistration = useCallback(
    (
      registrationId: string,
      payload: {
        coordinatorName: string;
        projectName: string;
        specialization: SpecializationType;
        students: RegistrationStudentRow[];
        status: RegistrationStatus;
        reviewNote?: string;
      }
    ) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminUpdateRegistrationAction(state, currentUser, registrationId, payload),
        'تم تحديث استمارة التسجيل وتوثيق التعديل في سجل التدقيق.'
      );
    },
    [state, currentUser, runAction]
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetDemoDataAction();
    setPreviewRole(null);
    setSelectedTeamId('');
    setState(fresh);
    navigate('/', true);
    showToast('success', 'تمت إعادة ضبط البيانات التجريبية.');
  }, [navigate, showToast]);

  const value: StoreContextValue = {
    state,
    currentUser,
    effectiveUser,
    previewRole,
    isPreviewMode,
    needsRegistration,
    isStudentActive: studentActive,
    studentWaitingInfo,
    refreshStudentStatus,
    activeTeamId,
    setActiveTeamId: setSelectedTeamId,
    currentPath,
    theme,
    toast,
    dismissToast,
    toggleTheme,
    navigate,
    can,
    startPreview,
    stopPreview,
    login,
    logout,
    createTask,
    transitionTask,
    createSubmission,
    reviewSubmission,
    createFeedback,
    markNotificationRead,
    createMeeting,
    approveMeeting,
    deleteMeeting,
    toggleFeedbackResolved,
    sendChatMessage,
    addChatMember,
    removeChatMember,
    decideProjectRequest,
    submitRegistration,
    dismissLoginNotice,
    requestLeaveTeam,
    removeStudentFromTeam,
    moveStudentToTeam,
    transferTeamLeadership,
    acknowledgeDataConflict,
    markLeaderNoticeRead,
    adminCreateAccount,
    adminEditAccount,
    adminChangeUserRole,
    adminToggleAccountStatus,
    adminResetPassword,
    adminSaveRolePermissions,
    adminResetRolePermissions,
    adminSetUserPermissionOverride,
    adminClearUserOverrides,
    adminCreateTeam,
    adminAssignStudentToTeam,
    adminSetTeamLeader,
    adminSetTeamDoctor,
    adminUpdateRegistration,
    resetDemoData,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
