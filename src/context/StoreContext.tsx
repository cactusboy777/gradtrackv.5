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
  closeChatPollAction,
  createChatPollAction,
  createEmptyAppState,
  createFeedbackAction,
  createMeetingAction,
  createBulkTasksAction,
  createSubmissionAction,
  createTaskAction,
  decideProjectRequestAction,
  deleteChatMessageAction,
  editChatMessageAction,
  deleteMeetingAction,
  dismissLoginNoticeAction,
  getCurrentUser,
  getRegistrationDoctorIds,
  getStudentWaitingInfo,
  isStudentActive as isStudentActiveHelper,
  markLeaderNoticeReadAction,
  markNotificationReadAction,
  moveStudentToTeamAction,
  needsLeaderRegistration,
  normalizeDigits,
  removeChatMemberAction,
  removeStudentFromTeamAction,
  requestLeaveTeamAction,
  resolveTeamId,
  reviewSubmissionAction,
  sendChatMessageAction,
  submitProjectRegistrationAction,
  toggleChatReactionAction,
  toggleFeedbackResolvedAction,
  updateProfilePhoneAction,
  updateProfileSelfAction,
  updateTeamChatImageAction,
  voteChatPollAction,
  transferTeamLeadershipAction,
  transitionTaskStatusAction,
} from '../data/projectStore';
import { getPortalHomePath } from '../utils/formatArabic';
import {
  clearStoredAuthSession,
  setRememberMePreference,
  supabase,
} from '../utils/supabaseClient';
import { computeAppStateDiff, isAppStateDiffEmpty } from '../data/supabaseMappers';
import {
  LIVE_SYNC_TABLES,
  applyAppStateDiffToSupabase,
  fetchUserProfileRow,
  invokeAdminUsersFunction,
  loadAppStateFromSupabase,
  resolveLoginEmail,
  submitRegistrationVoteToSupabase,
  uploadChatAttachment,
  uploadProfileAvatar,
  uploadSubmissionFile,
  uploadTeamChatImage,
} from '../data/supabaseSync';

export type ThemeMode = 'light' | 'dark';
export type PreviewRole = Exclude<UserRole, 'admin'>;

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  state: AppState;
  isLoading: boolean;
  currentUser: User | null;
  effectiveUser: User | null;
  previewRole: PreviewRole | null;
  isPreviewMode: boolean;
  needsRegistration: boolean;
  isStudentActive: boolean;
  studentWaitingInfo: StudentWaitingInfo;
  refreshStudentStatus: () => Promise<StudentWaitingInfo>;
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
  login: (
    role: UserRole,
    identifier: string | undefined,
    password: string,
    rememberMe?: boolean
  ) => Promise<ActionResult>;
  logout: () => void;
  createTask: (payload: {
    teamId?: string;
    title: string;
    description: string;
    assigneeId: string;
    dueDate: string;
    priority: TaskPriority;
  }) => ActionResult;
  createBulkTasks: (payload: {
    teamId?: string;
    title: string;
    description: string;
    assigneeIds: string[];
    dueDate: string;
    priority: TaskPriority;
  }) => ActionResult;
  transitionTask: (taskId: string, toStatus: TaskStatus) => ActionResult;
  createSubmission: (payload: {
    fileName: string;
    fileSizeLabel: string;
    notes: string;
    file?: File | null;
  }) => Promise<ActionResult>;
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
  markTaskNotificationRead: (notificationId: string) => void;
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
  sendChatAttachment: (payload: {
    file: File;
    isAudio?: boolean;
    audioDurationSec?: number;
    caption?: string;
    teamId?: string;
  }) => Promise<ActionResult>;
  deleteChatMessage: (messageId: string) => ActionResult;
  editChatMessage: (messageId: string, text: string) => ActionResult;
  toggleChatReaction: (messageId: string, emoji: string) => ActionResult;
  createChatPoll: (payload: {
    question: string;
    options: string[];
    isMultiple: boolean;
    teamId?: string;
  }) => ActionResult;
  voteChatPoll: (pollId: string, optionId: string) => ActionResult;
  closeChatPoll: (pollId: string) => ActionResult;
  updateTeamChatImage: (teamId: string, file: File | null) => Promise<ActionResult>;
  updateProfileSelf: (payload: {
    avatarFile?: File | null;
    bio?: string;
    removeAvatar?: boolean;
  }) => Promise<ActionResult>;
  updateProfilePhone: (phone: string) => ActionResult;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;
  addChatMember: (personId: string, teamId?: string) => ActionResult;
  removeChatMember: (personId: string, teamId?: string) => ActionResult;
  decideProjectRequest: (
    requestId: string,
    decision: Exclude<RequestStatus, 'pending'>,
    note?: string
  ) => Promise<ActionResult>;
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
  }) => Promise<ActionResult>;
  adminEditAccount: (
    userId: string,
    payload: { name: string; email: string; code: string }
  ) => Promise<ActionResult>;
  adminChangeUserRole: (userId: string, newRole: UserRole) => ActionResult;
  adminToggleAccountStatus: (userId: string) => Promise<ActionResult>;
  adminResetPassword: (userId: string, newPassword: string) => Promise<ActionResult>;
  adminSaveRolePermissions: (nextMap: RolePermissionMap) => ActionResult;
  adminResetRolePermissions: () => ActionResult;
  adminSetUserPermissionOverride: (
    userId: string,
    permissionKey: PermissionKey,
    value: boolean | null
  ) => ActionResult;
  adminClearUserOverrides: (userId: string) => ActionResult;
  adminCreateTeam: (payload: {
    code: string;
    title: string;
    doctorId: string | null;
    secondDoctorId?: string | null;
  }) => ActionResult;
  adminAssignStudentToTeam: (userId: string, targetTeamId: string) => ActionResult;
  adminSetTeamLeader: (teamId: string, newLeaderId: string | null) => ActionResult;
  adminSetTeamDoctor: (
    teamId: string,
    doctorId: string | null,
    slot?: 'first' | 'second'
  ) => ActionResult;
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
  const [state, setState] = useState<AppState>(() => createEmptyAppState());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [previewRole, setPreviewRole] = useState<PreviewRole | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');

  const lastSyncedRef = useRef<AppState>(state);
  const currentUserIdRef = useRef<string | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingWritesRef = useRef(0);
  const localVersionRef = useRef(0);
  const toastedConflictsRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Initial session restore
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        if (session?.user) {
          const profileRow = await fetchUserProfileRow(session.user.id);
          if (!profileRow || profileRow.status === 'disabled') {
            await supabase.auth.signOut();
          } else {
            // Best-effort reminder dispatch (hourly pg_cron is primary; this covers downtime)
            try {
              await supabase.rpc('gradtrack_dispatch_reminders');
            } catch {
              // ignore; cron will retry
            }
            const loaded = await loadAppStateFromSupabase(session.user.id);
            if (!cancelled) {
              loaded.currentUserId = session.user.id;
              currentUserIdRef.current = session.user.id;
              lastSyncedRef.current = loaded;
              setState(loaded);
            }
          }
        }
      } catch (err) {
        console.error('[Supabase] initial session restore failed:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        const empty = createEmptyAppState();
        currentUserIdRef.current = null;
        lastSyncedRef.current = empty;
        setPreviewRole(null);
        setSelectedTeamId('');
        setState(empty);
      }
    });

    return () => {
      cancelled = true;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // Diff-sync local state changes to Supabase through a serialized write queue
  const isPreviewMode = Boolean(
    state.currentUserId &&
      state.users.find((u) => u.id === state.currentUserId)?.role === 'admin' &&
      previewRole
  );

  useEffect(() => {
    if (isLoading || !state.currentUserId || isPreviewMode) return;
    const prev = lastSyncedRef.current;
    if (prev === state) return;

    if (prev.currentUserId !== state.currentUserId) {
      lastSyncedRef.current = state;
      currentUserIdRef.current = state.currentUserId;
      return;
    }

    const diff = computeAppStateDiff(prev, state);
    lastSyncedRef.current = state;
    if (isAppStateDiffEmpty(diff)) return;

    const userId = state.currentUserId;
    const actorIsAdmin =
      state.users.find((u) => u.id === userId)?.role === 'admin';
    pendingWritesRef.current += 1;
    localVersionRef.current += 1;

    writeQueueRef.current = writeQueueRef.current
      .catch(() => undefined)
      .then(() =>
        applyAppStateDiffToSupabase(diff, { isAdmin: actorIsAdmin, currentUserId: userId ?? undefined })
      )
      .catch(async (err: unknown) => {
        const message = err instanceof Error ? err.message : String(err);
        console.error('[Supabase] sync failed:', message);
        // Roll back only if no newer local writes were queued meanwhile
        if (pendingWritesRef.current <= 1) {
          try {
            const fresh = await loadAppStateFromSupabase(userId);
            if (pendingWritesRef.current <= 1) {
              fresh.currentUserId = userId;
              lastSyncedRef.current = fresh;
              setState(fresh);
            }
          } catch {
            // keep current local state if rollback refetch also fails
          }
        }
        showToast('error', `تعذر حفظ التعديل على الخادم: ${message}`);
      })
      .finally(() => {
        pendingWritesRef.current -= 1;
      });
  }, [state, isLoading, isPreviewMode, showToast]);

  // Realtime subscriptions -> debounced refetch when other clients change data
  const liveUserId = isLoading ? null : state.currentUserId;
  useEffect(() => {
    if (!liveUserId) return;

    let timer: number | null = null;
    let disposed = false;

    const refetchIfIdle = async () => {
      if (disposed) return;
      if (pendingWritesRef.current > 0) {
        timer = window.setTimeout(() => void refetchIfIdle(), 500);
        return;
      }
      const versionAtStart = localVersionRef.current;
      try {
        const fresh = await loadAppStateFromSupabase(liveUserId);
        if (disposed) return;
        if (pendingWritesRef.current > 0 || localVersionRef.current !== versionAtStart) return;
        fresh.currentUserId = liveUserId;
        lastSyncedRef.current = fresh;
        setState(fresh);
      } catch {
        // Ignore transient network errors on background realtime refresh
      }
    };

    const scheduleRefetch = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => void refetchIfIdle(), 350);
    };

    const channel = supabase.channel('gradtrack-live-changes');
    for (const table of LIVE_SYNC_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleRefetch);
    }
    channel.subscribe();

    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [liveUserId]);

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
        setState(res.state);
        if (successMessage) showToast('success', successMessage);
      } else if (res.error) {
        showToast('error', res.error);
      }
      return res;
    },
    [showToast]
  );

  const getLatestMergedState = useCallback((): AppState => state, [state]);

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
      setSelectedTeamId(state.teams[0]?.id ?? '');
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

  const refreshStudentStatus = useCallback(async (): Promise<StudentWaitingInfo> => {
    const userId = currentUserIdRef.current;
    if (!userId) return studentWaitingInfo;
    try {
      const fresh = await loadAppStateFromSupabase(userId);
      fresh.currentUserId = userId;
      lastSyncedRef.current = fresh;
      setState(fresh);
      const subjectUser = fresh.users.find((u) => u.id === userId) ?? null;
      const active = isStudentActiveHelper(subjectUser, fresh);
      const info = getStudentWaitingInfo(subjectUser, fresh);
      if (subjectUser?.role === 'student') {
        if (active) {
          showToast('success', info.message);
          navigate('/student', true);
        } else {
          showToast('info', info.message);
        }
      }
      return info;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر تحديث الحالة من الخادم.';
      showToast('error', message);
      return studentWaitingInfo;
    }
  }, [navigate, showToast, studentWaitingInfo]);

  const login = useCallback(
    async (
      role: UserRole,
      identifier: string | undefined,
      password: string,
      rememberMe = true
    ): Promise<ActionResult> => {
      setRememberMePreference(rememberMe);
      const trimmedId = normalizeDigits(identifier ?? '').trim();
      if (!trimmedId) {
        const error = 'يرجى إدخال البريد الجامعي أو الكود الأكاديمي.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      if (!password) {
        const error = 'يرجى إدخال كلمة المرور.';
        showToast('error', error);
        return { ok: false, error, state };
      }

      try {
        const candidates: string[] = [];
        const resolved = await resolveLoginEmail(trimmedId);
        if (resolved) candidates.push(resolved.toLowerCase());
        if (!trimmedId.includes('@')) {
          const patternEmail = `${trimmedId.toLowerCase()}@gazeera.edu.eg`;
          if (!candidates.includes(patternEmail)) candidates.push(patternEmail);
        }

        let authUserId: string | null = null;
        let lastAuthError: string | null = null;
        for (const email of candidates) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (!error && data.user) {
            authUserId = data.user.id;
            break;
          }
          lastAuthError = error?.message ?? null;
        }

        if (!authUserId) {
          console.warn('[Supabase] signIn failed:', lastAuthError);
          const error = 'البريد الإلكتروني/الكود أو كلمة المرور غير صحيحة.';
          showToast('error', error);
          return { ok: false, error, state };
        }

        const profileRow = await fetchUserProfileRow(authUserId);
        if (!profileRow) {
          await supabase.auth.signOut();
          const error = 'الملف الشخصي لهذا الحساب غير موجود. يرجى مراجعة إدارة المنصة.';
          showToast('error', error);
          return { ok: false, error, state };
        }
        if (profileRow.status === 'disabled') {
          await supabase.auth.signOut();
          const error = 'الحساب معطّل. يرجى مراجعة إدارة المنصة.';
          showToast('error', error);
          return { ok: false, error, state };
        }
        if (String(profileRow.role) !== role) {
          await supabase.auth.signOut();
          const error = 'هذا الحساب مسجل بدور مختلف، يرجى الدخول من بوابة الدور الصحيح.';
          showToast('error', error);
          return { ok: false, error, state };
        }

        const loaded = await loadAppStateFromSupabase(authUserId);
        loaded.currentUserId = authUserId;
        currentUserIdRef.current = authUserId;
        lastSyncedRef.current = loaded;
        setPreviewRole(null);
        setSelectedTeamId('');
        setToast(null);
        setState(loaded);

        const loggedUser = loaded.users.find((u) => u.id === authUserId) ?? null;
        if (loggedUser && needsLeaderRegistration(loaded, loggedUser)) {
          navigate('/leader/registration', true);
        } else if (
          loggedUser &&
          loggedUser.role === 'student' &&
          !isStudentActiveHelper(loggedUser, loaded)
        ) {
          navigate('/student/waiting', true);
        } else {
          navigate(getPortalHomePath(role), true);
        }
        return { ok: true, state: loaded };
      } catch (err) {
        const error = err instanceof Error ? err.message : 'تعذر تسجيل الدخول. حاول مرة أخرى.';
        showToast('error', error);
        return { ok: false, error, state };
      }
    },
    [navigate, showToast, state]
  );

  const logout = useCallback(() => {
    const empty = createEmptyAppState();
    currentUserIdRef.current = null;
    lastSyncedRef.current = empty;
    setPreviewRole(null);
    setSelectedTeamId('');
    setToast(null);
    setState(empty);
    navigate('/', true);
    void supabase.auth.signOut().catch(() => undefined);
    clearStoredAuthSession();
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

  const createBulkTasks = useCallback(
    (payload: {
      teamId?: string;
      title: string;
      description: string;
      assigneeIds: string[];
      dueDate: string;
      priority: TaskPriority;
    }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const count = new Set(payload.assigneeIds.filter(Boolean)).size;
      return runAction(
        createBulkTasksAction(state, currentUser, {
          ...payload,
          teamId: payload.teamId ?? activeTeamId,
        }),
        count > 1
          ? `تم إنشاء ${count} مهام مستقلة وإسنادها للطلاب بنجاح.`
          : 'تم إنشاء المهمة وإسنادها بنجاح.'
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
    async (payload: {
      fileName: string;
      fileSizeLabel: string;
      notes: string;
      file?: File | null;
    }): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };

      let res = createSubmissionAction(state, currentUser, payload);
      if (!res.ok) return runAction(res);

      if (payload.file) {
        const prevIds = new Set(state.submissions.map((s) => s.id));
        const created = res.state.submissions.find((s) => !prevIds.has(s.id));
        if (!created) {
          const error = 'تعذر تحديد سجل التسليم لرفع الملف.';
          showToast('error', error);
          return { ok: false, error, state };
        }
        try {
          const filePath = await uploadSubmissionFile(created.teamId, created.id, payload.file);
          res = {
            ...res,
            state: {
              ...res.state,
              submissions: res.state.submissions.map((s) =>
                s.id === created.id ? { ...s, filePath } : s
              ),
            },
          };
        } catch (err) {
          const error = err instanceof Error ? err.message : 'فشل رفع الملف إلى مساحة التخزين.';
          showToast('error', error);
          return { ok: false, error, state };
        }
      }

      return runAction(res, 'تم إرسال التسليم بنجاح وإشعار المشرف وقائد الفريق.');
    },
    [blockIfPreview, state, currentUser, runAction, showToast]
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

  const markTaskNotificationRead = useCallback(
    (notificationId: string) => {
      if (isPreviewMode || !currentUser) return;
      setState((prev) => ({
        ...prev,
        userNotifications: (prev.userNotifications ?? []).map((n) =>
          n.id === notificationId ? { ...n, readAt: n.readAt || new Date().toISOString() } : n
        ),
      }));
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

  const sendChatAttachment = useCallback(
    async (payload: {
      file: File;
      isAudio?: boolean;
      audioDurationSec?: number;
      caption?: string;
      teamId?: string;
    }): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const teamId = resolveTeamId(state, currentUser, payload.teamId ?? activeTeamId);
      const precheck = sendChatMessageAction(state, currentUser, '', teamId, {
        messageType: payload.isAudio ? 'audio' : 'file',
        attachmentPath: 'pending',
      });
      if (!precheck.ok) return runAction(precheck);
      try {
        const path = await uploadChatAttachment(teamId, payload.file);
        const res = sendChatMessageAction(state, currentUser, payload.caption ?? '', teamId, {
          messageType: payload.isAudio ? 'audio' : 'file',
          attachmentPath: path,
          attachmentName: payload.file.name,
          attachmentMime: payload.file.type,
          attachmentSize: payload.file.size,
          ...(payload.isAudio && payload.audioDurationSec != null
            ? { audioDurationSec: Math.round(payload.audioDurationSec) }
            : {}),
        });
        return runAction(res, payload.isAudio ? 'تم إرسال التسجيل.' : 'تم إرسال المرفق.');
      } catch (err) {
        const error = err instanceof Error ? err.message : 'فشل رفع المرفق.';
        showToast('error', error);
        return { ok: false, error, state };
      }
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction, showToast]
  );

  const deleteChatMessage = useCallback(
    (messageId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(deleteChatMessageAction(state, currentUser, messageId), 'تم حذف الرسالة.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const editChatMessage = useCallback(
    (messageId: string, text: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(editChatMessageAction(state, currentUser, messageId, text), 'تم تعديل الرسالة.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );  const toggleChatReaction = useCallback(
    (messageId: string, emoji: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(toggleChatReactionAction(state, currentUser, messageId, emoji));
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const createChatPoll = useCallback(
    (payload: { question: string; options: string[]; isMultiple: boolean; teamId?: string }) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        createChatPollAction(
          state,
          currentUser,
          payload.question,
          payload.options,
          payload.isMultiple,
          payload.teamId ?? activeTeamId
        ),
        'تم نشر الاستطلاع.'
      );
    },
    [blockIfPreview, state, currentUser, activeTeamId, runAction]
  );

  const voteChatPoll = useCallback(
    (pollId: string, optionId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(voteChatPollAction(state, currentUser, pollId, optionId));
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const closeChatPoll = useCallback(
    (pollId: string) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(closeChatPollAction(state, currentUser, pollId), 'تم إغلاق الاستطلاع.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const updateTeamChatImage = useCallback(
    async (teamId: string, file: File | null): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const check = updateTeamChatImageAction(state, currentUser, teamId, file ? 'pending' : null);
      if (!check.ok) return runAction(check);
      try {
        const path = file ? await uploadTeamChatImage(teamId, file) : null;
        const oldPath = state.teams.find((t) => t.id === teamId)?.chatImagePath;
        const res = updateTeamChatImageAction(state, currentUser, teamId, path);
        if (res.ok && oldPath && oldPath !== path) {
          void supabase.storage.from('avatars').remove([oldPath]).catch(() => undefined);
        }
        return runAction(res, file ? 'تم تحديث صورة الجروب.' : 'تمت إزالة صورة الجروب.');
      } catch (err) {
        const error = err instanceof Error ? err.message : 'فشل رفع صورة الجروب.';
        showToast('error', error);
        return { ok: false, error, state };
      }
    },
    [blockIfPreview, state, currentUser, runAction, showToast]
  );

  const updateProfileSelf = useCallback(
    async (payload: {
      avatarFile?: File | null;
      bio?: string;
      removeAvatar?: boolean;
    }): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      try {
        let avatarPath: string | null | undefined = payload.removeAvatar ? null : undefined;
        if (payload.avatarFile) {
          avatarPath = await uploadProfileAvatar(currentUser.id, payload.avatarFile);
        }
        const res = updateProfileSelfAction(state, currentUser, {
          ...(avatarPath !== undefined ? { avatarPath } : {}),
          ...(payload.bio !== undefined ? { bio: payload.bio } : {}),
        });
        const oldPath = currentUser.avatarPath;
        if (res.ok && avatarPath && oldPath && oldPath !== avatarPath) {
          void supabase.storage.from('avatars').remove([oldPath]).catch(() => undefined);
        }
        return runAction(res, 'تم حفظ بيانات ملفك الشخصي.');
      } catch (err) {
        const error = err instanceof Error ? err.message : 'فشل حفظ البيانات.';
        showToast('error', error);
        return { ok: false, error, state };
      }
    },
    [blockIfPreview, state, currentUser, runAction, showToast]
  );

  const updateProfilePhone = useCallback(
    (phone: string): ActionResult => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(updateProfilePhoneAction(state, currentUser, phone), 'تم حفظ رقم الموبايل.');
    },
    [blockIfPreview, state, currentUser, runAction]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      if (newPassword.length < 8) {
        const error = 'كلمة السر الجديدة يجب ألا تقل عن 8 حروف.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      const email = currentUser.email || (await supabase.auth.getUser()).data.user?.email || '';
      if (!email) {
        const error = 'تعذر التحقق من البريد الإلكتروني.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      const verify = await supabase.auth.signInWithPassword({ email, password: currentPassword });
      if (verify.error) {
        const error = 'كلمة السر الحالية غير صحيحة.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      const updated = await supabase.auth.updateUser({ password: newPassword });
      if (updated.error) {
        const error = `تعذر تغيير كلمة السر: ${updated.error.message}`;
        showToast('error', error);
        return { ok: false, error, state };
      }
      showToast('success', 'تم تغيير كلمة السر بنجاح.');
      return { ok: true, state };
    },
    [blockIfPreview, currentUser, state, showToast]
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
    async (
      requestId: string,
      decision: Exclude<RequestStatus, 'pending'>,
      note?: string
    ): Promise<ActionResult> => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      const targetReq = latest.requests.find((r) => r.id === requestId);
      const isLeave = targetReq?.requestType === 'leave_request';
      const linkedReg =
        !isLeave && targetReq?.registrationId
          ? latest.registrations.find((r) => r.id === targetReq.registrationId)
          : undefined;

      // Dual approval path for project doctors: cast vote directly in DB, then refetch fresh state
      if (linkedReg && actor.role === 'doctor') {
        const check = decideProjectRequestAction(latest, actor, requestId, decision, note);
        if (!check.ok) {
          runAction(check);
          return check;
        }
        const ids = getRegistrationDoctorIds(latest, linkedReg);
        const slot = actor.id === ids.firstId ? 'first' : actor.id === ids.secondId ? 'second' : null;
        if (!slot) {
          const error = 'أنت لست أحد دكتوري هذا المشروع.';
          showToast('error', error);
          return { ok: false, error, state };
        }
        try {
          await submitRegistrationVoteToSupabase({
            registrationId: linkedReg.id,
            teamId: linkedReg.teamId,
            doctorId: actor.id,
            doctorSlot: slot,
            decision:
              decision === 'accepted'
                ? 'approved'
                : decision === 'needs_edit'
                ? 'needs_edit'
                : 'rejected',
            note,
          });
          const fresh = await loadAppStateFromSupabase(currentUser.id);
          fresh.currentUserId = currentUser.id;
          lastSyncedRef.current = fresh;
          setState(fresh);

          const freshReg = fresh.registrations.find((r) => r.id === linkedReg.id);
          const label =
            freshReg?.status === 'approved'
              ? 'اكتملت موافقة الدكتورين وتم اعتماد الاستمارة.'
              : decision === 'accepted'
              ? 'تم تسجيل موافقتك، بانتظار موافقة الدكتور الثاني.'
              : decision === 'needs_edit'
              ? 'تم إرسال طلب التعديل لقائد الفريق.'
              : 'تم تسجيل قرار الرفض.';
          showToast('success', label);
          return { ok: true, state: fresh };
        } catch (err) {
          const error = err instanceof Error ? err.message : 'تعذر تسجيل القرار على الخادم.';
          showToast('error', error);
          return { ok: false, error, state };
        }
      }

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
    [blockIfPreview, state, currentUser, runAction, getLatestMergedState, showToast]
  );

  const submitRegistration = useCallback(
    (payload: RegistrationSubmitPayload) => {
      const blocked = blockIfPreview();
      if (blocked) return blocked;
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const latest = getLatestMergedState();
      const actor = latest.users.find((u) => u.id === currentUser.id) ?? currentUser;
      return runAction(
        submitProjectRegistrationAction(latest, actor, payload),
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

  // Admin Bound Actions (account creation/password/email/ban go through admin-users Edge Function)
  const adminCreateAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      code: string;
      password: string;
      role: UserRole;
    }): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const local = adminCreateAccountAction(state, currentUser, payload);
      if (!local.ok) return runAction(local);

      try {
        const created = await invokeAdminUsersFunction<{ userId: string }>({
          action: 'create',
          payload: {
            email: payload.email.trim().toLowerCase(),
            password: payload.password,
            name: payload.name.trim(),
            code: normalizeDigits(payload.code).trim(),
            role: payload.role,
          },
        });
        const tempUser = local.state.users.find((u) => !state.users.some((su) => su.id === u.id));
        const realId = created.userId;
        const nextState: AppState = {
          ...local.state,
          users: local.state.users.map((u) =>
            tempUser && u.id === tempUser.id ? { ...u, id: realId, password: '' } : { ...u, password: '' }
          ),
          auditLogs: local.state.auditLogs.map((a) =>
            tempUser && a.targetUserId === tempUser.id ? { ...a, targetUserId: realId } : a
          ),
        };
        return runAction(
          { ...local, state: nextState },
          'تم إنشاء الحساب في نظام الدخول وتسجيله في سجل التدقيق.'
        );
      } catch (err) {
        const error = err instanceof Error ? err.message : 'تعذر إنشاء الحساب في خادم الدخول.';
        showToast('error', error);
        return { ok: false, error, state };
      }
    },
    [state, currentUser, runAction, showToast]
  );

  const adminEditAccount = useCallback(
    async (
      userId: string,
      payload: { name: string; email: string; code: string }
    ): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const local = adminEditAccountAction(state, currentUser, userId, payload);
      if (!local.ok) return runAction(local);

      try {
        await invokeAdminUsersFunction({
          action: 'update_email',
          payload: {
            userId,
            email: payload.email.trim().toLowerCase(),
            name: payload.name.trim(),
            code: normalizeDigits(payload.code).trim(),
          },
        });
      } catch (err) {
        const error = err instanceof Error ? err.message : 'تعذر تحديث بيانات الدخول.';
        showToast('error', error);
        return { ok: false, error, state };
      }

      const cleanState: AppState = {
        ...local.state,
        users: local.state.users.map((u) => ({ ...u, password: '' })),
      };
      return runAction({ ...local, state: cleanState }, 'تم تحديث بيانات الحساب.');
    },
    [state, currentUser, runAction, showToast]
  );

  const adminChangeUserRole = useCallback(
    (userId: string, newRole: UserRole) => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(adminChangeUserRoleAction(state, currentUser, userId, newRole), 'تم تغيير دور المستخدم.');
    },
    [state, currentUser, runAction]
  );

  const adminToggleAccountStatus = useCallback(
    async (userId: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const local = adminToggleAccountStatusAction(state, currentUser, userId);
      if (!local.ok) return runAction(local);
      const target = local.state.users.find((u) => u.id === userId);
      const nextStatus = target?.status ?? 'active';
      try {
        await invokeAdminUsersFunction({
          action: 'set_ban',
          payload: { userId, ban: nextStatus === 'disabled' },
        });
      } catch (err) {
        const error = err instanceof Error ? err.message : 'تعذر تحديث حالة الحساب في خادم الدخول.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      return runAction(
        local,
        nextStatus === 'disabled'
          ? 'تم تعطيل الحساب ومنعه من تسجيل الدخول.'
          : 'تمت إعادة تفعيل الحساب.'
      );
    },
    [state, currentUser, runAction, showToast]
  );

  const adminResetPassword = useCallback(
    async (userId: string, newPassword: string): Promise<ActionResult> => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      const password = newPassword.trim();
      if (password.length < 8) {
        const error = 'كلمة المرور المؤقتة يجب ألا تقل عن 8 أحرف.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      try {
        await invokeAdminUsersFunction({
          action: 'reset_password',
          payload: { userId, password },
        });
      } catch (err) {
        const error = err instanceof Error ? err.message : 'تعذر إعادة تعيين كلمة المرور.';
        showToast('error', error);
        return { ok: false, error, state };
      }
      const local = adminResetPasswordAction(state, currentUser, userId, password);
      const cleanState: AppState = {
        ...local.state,
        users: local.state.users.map((u) => ({ ...u, password: '' })),
      };
      return runAction(
        { ...local, state: cleanState },
        'تمت إعادة تعيين كلمة المرور المؤقتة بنجاح.'
      );
    },
    [state, currentUser, runAction, showToast]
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
    (payload: {
      code: string;
      title: string;
      doctorId: string | null;
      secondDoctorId?: string | null;
    }) => {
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
    (teamId: string, doctorId: string | null, slot: 'first' | 'second' = 'first') => {
      if (!currentUser) return { ok: false, error: 'يجب تسجيل الدخول أولاً.', state };
      return runAction(
        adminSetTeamDoctorAction(state, currentUser, teamId, doctorId, slot),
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

  // Safe refresh from server (no localStorage demo reset)
  const resetDemoData = useCallback(() => {
    const userId = currentUserIdRef.current;
    if (!userId) return;
    (async () => {
      try {
        const fresh = await loadAppStateFromSupabase(userId);
        if (pendingWritesRef.current > 0) return;
        fresh.currentUserId = userId;
        lastSyncedRef.current = fresh;
        setState(fresh);
        showToast('success', 'تم تحديث البيانات من الخادم.');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'تعذر تحديث البيانات من الخادم.';
        showToast('error', message);
      }
    })();
  }, [showToast]);

  const value: StoreContextValue = {
    state,
    isLoading,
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
    createBulkTasks,
    transitionTask,
    createSubmission,
    reviewSubmission,
    createFeedback,
    markNotificationRead,
    markTaskNotificationRead,
    createMeeting,
    approveMeeting,
    deleteMeeting,
    toggleFeedbackResolved,
    sendChatMessage,
    sendChatAttachment,
    deleteChatMessage,
    editChatMessage,
    toggleChatReaction,
    createChatPoll,
    voteChatPoll,
    closeChatPoll,
    updateTeamChatImage,
    updateProfileSelf,
    updateProfilePhone,
    changeOwnPassword,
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
