import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  FileCheck2,
  History,
  Inbox,
  LogOut,
  Plus,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProgressRing } from '../components/ProgressRing';
import { useStore } from '../context/StoreContext';
import {
  MAX_GROUP_MEMBERS,
  MembershipActionType,
  getNextApprovedMeeting,
  getTeamById,
  getVisibleTasks,
  isFormerTeamMember,
  isStudentActive as isStudentActiveHelper,
} from '../data/projectStore';
import {
  formatFullArabicDateTime,
  formatShortArabicDate,
  getPortalHomePath,
} from '../utils/formatArabic';

const MEMBERSHIP_ACTION_META: Record<
  MembershipActionType,
  { label: string; className: string }
> = {
  joined: {
    label: 'انضمام',
    className: 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  left: {
    label: 'مغادرة',
    className: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300',
  },
  moved: {
    label: 'نقل',
    className: 'bg-[#1F5FAE]/12 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]',
  },
  removed: {
    label: 'إزالة',
    className: 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300',
  },
};

export function HomePage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    can,
    isPreviewMode,
    navigate,
    markNotificationRead,
    requestLeaveTeam,
    removeStudentFromTeam,
    transferTeamLeadership,
    acknowledgeDataConflict,
    markLeaderNoticeRead,
  } = useStore();

  const [mgmtTeamId, setMgmtTeamId] = useState<string>(() => activeTeamId);
  const [removeTarget, setRemoveTarget] = useState<{
    teamId: string;
    userId: string;
    name: string;
  } | null>(null);
  const [transferModalTeamId, setTransferModalTeamId] = useState<string | null>(null);
  const [newLeaderId, setNewLeaderId] = useState<string>('');
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveError, setLeaveError] = useState('');
  const [leaderBlockedOpen, setLeaderBlockedOpen] = useState(false);

  const effectiveMgmtTeamId = useMemo(
    () =>
      state.teams.some((t) => t.id === mgmtTeamId)
        ? mgmtTeamId
        : activeTeamId || state.teams[0]?.id || '',
    [state.teams, mgmtTeamId, activeTeamId]
  );

  if (!effectiveUser) return null;

  const portalPrefix = getPortalHomePath(effectiveUser.role);
  const activeTeam = getTeamById(state, activeTeamId);
  const nextMeeting = getNextApprovedMeeting(state, activeTeamId, effectiveUser);
  const isSupervisorView = can('requests.manage') || can('tasks.set_review_done');

  const transferTeam = transferModalTeamId ? getTeamById(state, transferModalTeamId) : undefined;
  const transferCandidates = transferTeam
    ? state.users.filter(
        (u) =>
          u.teamId === transferTeam.id &&
          u.id !== transferTeam.leaderId &&
          (u.role === 'student' || u.role === 'leader') &&
          (!state.registrations.some((r) => r.teamId === transferTeam.id) ||
            isStudentActiveHelper(u, state))
      )
    : [];

  const openTransferModal = (teamId: string) => {
    const t = getTeamById(state, teamId);
    const candidates = state.users.filter(
      (u) =>
        u.teamId === teamId &&
        u.id !== t?.leaderId &&
        (u.role === 'student' || u.role === 'leader') &&
        (!state.registrations.some((r) => r.teamId === teamId) || isStudentActiveHelper(u, state))
    );
    setNewLeaderId(candidates[0]?.id ?? '');
    setTransferModalTeamId(teamId);
  };

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferModalTeamId || !newLeaderId) return;
    const res = transferTeamLeadership(transferModalTeamId, newLeaderId);
    if (res.ok) {
      setTransferModalTeamId(null);
      setNewLeaderId('');
    }
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = requestLeaveTeam(leaveReason);
    if (!res.ok) {
      setLeaveError(res.error || 'تعذر إرسال طلب ترك الفريق.');
      return;
    }
    setLeaveModalOpen(false);
    setLeaveReason('');
    setLeaveError('');
  };

  if (isSupervisorView) {
    const pendingRequestsCount = state.requests.filter((r) => r.status === 'pending').length;
    const pendingSubsCount = state.submissions.filter((s) => s.status === 'under_review').length;
    const currentTeamMemberCount = activeTeam?.chatMemberIds.length ?? 0;

    const unacknowledgedConflicts = (state.dataConflicts ?? []).filter(
      (c) => !c.acknowledgedByIds.includes(effectiveUser.id)
    );

    const teamsSummary = state.teams.map((team) => {
      const teamTasks = state.tasks.filter((t) => t.teamId === team.id);
      const doneCount = teamTasks.filter((t) => t.status === 'done').length;
      const inReviewCount = teamTasks.filter((t) => t.status === 'in_review').length;
      const progressPercent =
        teamTasks.length > 0 ? Math.round((doneCount / teamTasks.length) * 100) : 0;
      const leaderName =
        state.users.find((u) => u.id === team.leaderId)?.name ?? 'غير معيّن';
      const statusLabel =
        progressPercent >= 60
          ? ('منتظم' as const)
          : inReviewCount > 0
          ? ('قيد المراجعة' as const)
          : ('متابعة مستمرة' as const);

      return {
        id: team.id,
        code: team.code,
        title: team.title,
        leaderName,
        progressPercent,
        statusLabel,
      };
    });

    const mgmtTeam = getTeamById(state, effectiveMgmtTeamId);
    const mgmtTeamStudents = state.users.filter(
      (u) =>
        (u.role === 'student' || u.role === 'leader') && u.teamId === effectiveMgmtTeamId
    );

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            مرحباً {effectiveUser.name}
          </h1>
          <p className="mt-1 text-sm text-[#5D6B82] dark:text-slate-300">
            ملخص الإشراف الأكاديمي على فرق مشاريع التخرج — معهد الجزيرة العالي
          </p>
        </div>

        {/* Data Integrity Conflict Banner (Doctor) */}
        {unacknowledgedConflicts.length > 0 && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 p-4 text-xs text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200"
          >
            <div className="flex items-center gap-2 font-extrabold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>تنبيه سلامة البيانات: تم اكتشاف وإصلاح تعارض في عضوية الطلاب</span>
            </div>
            {unacknowledgedConflicts.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/85 px-3 py-2 text-[#14233A] dark:bg-[#0F1829] dark:text-slate-100"
              >
                <span>{c.details}</span>
                {!isPreviewMode && (
                  <button
                    type="button"
                    onClick={() => acknowledgeDataConflict(c.id)}
                    className="shrink-0 rounded-lg bg-[#1F5FAE] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#184c8e]"
                  >
                    تم الاطلاع
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 4 KPI Cards */}
        <section
          aria-label="إحصائيات الإشراف"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/tasks`)}
            className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div>
              <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                الفرق المُشرف عليها
              </p>
              <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
                {teamsSummary.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </button>

          <button
            type="button"
            disabled={!can('requests.manage')}
            onClick={() => navigate(`${portalPrefix}/requests`)}
            className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 disabled:cursor-default disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div>
              <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                الطلبات الجديدة
              </p>
              <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
                {pendingRequestsCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </div>
          </button>

          <button
            type="button"
            disabled={
              !can('submissions.upload') &&
              !can('submissions.view_all') &&
              !can('submissions.decide')
            }
            onClick={() => navigate(`${portalPrefix}/submissions`)}
            className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 disabled:cursor-default disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div>
              <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                تسليمات بانتظار القرار
              </p>
              <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
                {pendingSubsCount}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </button>

          <button
            type="button"
            disabled={!can('chat.use')}
            onClick={() => navigate(`${portalPrefix}/chat`)}
            className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 disabled:cursor-default disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div>
              <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                أعضاء المجموعة الحالية
              </p>
              <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
                {currentTeamMemberCount}/{MAX_GROUP_MEMBERS}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </button>
        </section>

        {/* Submission Notifications Panel */}
        <NotificationsPanel
          notifications={state.notifications}
          currentUserId={effectiveUser.id}
          isPreviewMode={isPreviewMode}
          onOpenSubmissions={() => navigate(`${portalPrefix}/submissions`)}
          onMarkRead={markNotificationRead}
        />

        {/* Supervised Teams Progress Table */}
        <section
          aria-label="تقدم الفرق المُشرف عليها"
          className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="flex items-center justify-between border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              تقدم الفرق المُشرف عليها
            </h2>
            <button
              type="button"
              onClick={() => navigate(`${portalPrefix}/tasks`)}
              className="text-xs font-bold text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-[#60A5FA]"
            >
              عرض لوحة المهام
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-sm">
              <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">كود الفريق</th>
                  <th className="px-4 py-3">عنوان المشروع</th>
                  <th className="px-4 py-3">قائد الفريق</th>
                  <th className="px-4 py-3">نسبة الإنجاز</th>
                  <th className="px-4 py-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                {teamsSummary.map((team) => (
                  <tr
                    key={team.id}
                    className="transition-colors hover:bg-[#F3F6FB]/60 dark:hover:bg-[#1B2A44]/50"
                  >
                    <td className="font-code px-4 py-3.5 text-xs font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                      {team.code}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#14233A] dark:text-white">
                      {team.title}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                      {team.leaderName}
                    </td>
                    <td className="tabular-nums px-4 py-3.5 text-xs font-bold text-[#14233A] dark:text-slate-200">
                      {team.progressPercent}%
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${
                          team.statusLabel === 'منتظم'
                            ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
                            : team.statusLabel === 'قيد المراجعة'
                            ? 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]'
                            : 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {team.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Doctor Team Members Management */}
        <section
          aria-label="إدارة أعضاء الفريق والقيادة"
          className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                إدارة أعضاء الفريق والقيادة
              </h2>
              <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                إزالة عضو من الفريق أو نقل قيادة الفريق لعضو آخر
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="اختيار الفريق لإدارة أعضائه"
                value={effectiveMgmtTeamId}
                onChange={(e) => setMgmtTeamId(e.target.value)}
                className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              >
                {state.teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.title}
                  </option>
                ))}
              </select>

              {mgmtTeam && (
                <button
                  type="button"
                  disabled={isPreviewMode}
                  onClick={() => openTransferModal(mgmtTeam.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5A623]/15 px-3 py-2 text-xs font-bold text-[#A86A00] transition-colors hover:bg-[#F5A623] hover:text-[#14233A] disabled:opacity-50 dark:bg-amber-950/50 dark:text-amber-300"
                >
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>نقل القيادة</span>
                </button>
              )}
            </div>
          </div>

          {mgmtTeamStudents.length === 0 ? (
            <p className="text-xs text-[#5D6B82] dark:text-slate-400">
              لا يوجد طلاب مسجلون في هذا الفريق حالياً.
            </p>
          ) : (
            <ul className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
              {mgmtTeamStudents.map((stu) => {
                const isTeamLeader = stu.id === mgmtTeam?.leaderId || stu.role === 'leader';
                return (
                  <li
                    key={stu.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#14233A] dark:text-white">{stu.name}</span>
                      <span className="tabular-nums text-[#5D6B82] dark:text-slate-400">
                        ({stu.code})
                      </span>
                      {isTeamLeader && (
                        <span className="rounded-md bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                          قائد الفريق
                        </span>
                      )}
                    </div>

                    {!isTeamLeader && mgmtTeam && (
                      <button
                        type="button"
                        disabled={isPreviewMode}
                        onClick={() =>
                          setRemoveTarget({ teamId: mgmtTeam.id, userId: stu.id, name: stu.name })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D]/10 px-2.5 py-1 text-[11px] font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white disabled:opacity-50 dark:bg-red-950/50 dark:text-red-300"
                      >
                        <UserMinus className="h-3 w-3" aria-hidden="true" />
                        <span>إزالة من الفريق</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Membership History (Doctor & Admin ONLY) */}
        <section
          aria-label="سجل عضوية الطلاب"
          data-testid="membership-history-section"
          className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="flex items-center gap-2 border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
            <History className="h-4 w-4 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              سجل عضوية الطلاب
            </h2>
          </div>

          {(state.membershipHistory ?? []).length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5D6B82] dark:text-slate-400">
              لا توجد حركات عضوية مسجلة بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-right text-xs">
                <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3">الطالب</th>
                    <th className="px-4 py-3">الفريق</th>
                    <th className="px-4 py-3">الحركة</th>
                    <th className="px-4 py-3">السبب</th>
                    <th className="px-4 py-3">المنفّذ</th>
                    <th className="px-4 py-3">تاريخ الانضمام</th>
                    <th className="px-4 py-3">تاريخ المغادرة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                  {(state.membershipHistory ?? []).slice(0, 15).map((entry) => {
                    const meta = MEMBERSHIP_ACTION_META[entry.action];
                    return (
                      <tr key={entry.id} className="hover:bg-[#F3F6FB]/50 dark:hover:bg-[#1B2A44]/40">
                        <td className="px-4 py-3 font-bold text-[#14233A] dark:text-white">
                          {entry.studentName}{' '}
                          <span className="tabular-nums font-normal text-[#5D6B82] dark:text-slate-400">
                            ({entry.studentCode})
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#5D6B82] dark:text-slate-300">
                          {entry.teamCode} — {entry.teamTitle}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 font-bold ${meta.className}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#5D6B82] dark:text-slate-300">
                          {entry.reason}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#14233A] dark:text-slate-200">
                          {entry.actorName}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-[#5D6B82] dark:text-slate-400">
                          {entry.joinedAt}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-[#5D6B82] dark:text-slate-400">
                          {entry.leftAt ?? '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <ConfirmDialog
          open={Boolean(removeTarget)}
          title="تأكيد إزالة الطالب من الفريق"
          message={`هل تريد إزالة "${removeTarget?.name ?? ''}" من الفريق؟ سيتم حذف الطالب من مجموعة المحادثة واستمارة التسجيل وتحويل مهامه المفتوحة إلى (غير مسند) وإعادة قفل بوابة الطالب.`}
          confirmLabel="إزالة من الفريق"
          variant="danger"
          onConfirm={() => {
            if (removeTarget) {
              removeStudentFromTeam(
                removeTarget.teamId,
                removeTarget.userId,
                'إزالة من قبل المشرف الأكاديمي'
              );
            }
            setRemoveTarget(null);
          }}
          onCancel={() => setRemoveTarget(null)}
        />

        {transferModalTeamId && (
          <TransferLeadershipModal
            teamCode={transferTeam?.code ?? ''}
            candidates={transferCandidates}
            selectedLeaderId={newLeaderId}
            onChangeLeader={setNewLeaderId}
            onSubmit={handleConfirmTransfer}
            onClose={() => setTransferModalTeamId(null)}
          />
        )}
      </div>
    );
  }

  // Student or Team Leader Home (Permission-driven)
  const canViewAllTasks = can('tasks.view_all');
  const canCreateTasks = can('tasks.create');
  const canViewTeamNotifs = can('submissions.view_all') || can('submissions.decide');
  const canOpenSubmissions =
    can('submissions.upload') || can('submissions.view_all') || can('submissions.decide');

  const doc1Name = state.users.find((u) => u.id === activeTeam?.doctorId)?.name;
  const doc2Name = activeTeam?.secondDoctorId
    ? state.users.find((u) => u.id === activeTeam.secondDoctorId)?.name
    : undefined;
  const doctorName = [doc1Name, doc2Name].filter(Boolean).join(' و ') || 'غير معيّن';
  const relevantTasks = getVisibleTasks(state, effectiveUser, activeTeamId);
  const completedCount = relevantTasks.filter((t) => t.status === 'done').length;
  const inReviewCount = relevantTasks.filter((t) => t.status === 'in_review').length;
  const inProgressCount = relevantTasks.filter((t) => t.status === 'in_progress').length;
  const progressPercent =
    relevantTasks.length > 0 ? Math.round((completedCount / relevantTasks.length) * 100) : 0;

  const upcomingTask = relevantTasks
    .filter((t) => t.status !== 'done')
    .slice()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const recentTasks = relevantTasks.slice(0, 3);
  const teamNotifications = state.notifications.filter((n) => n.teamId === activeTeamId);

  const unreadLeaderNotices =
    effectiveUser.role === 'leader'
      ? (state.leaderNotices ?? []).filter(
          (n) => n.teamId === activeTeamId && !n.readByIds.includes(effectiveUser.id)
        )
      : [];

  const hasPendingLeaveRequest = state.requests.some(
    (r) =>
      r.requestType === 'leave_request' &&
      r.studentId === effectiveUser.id &&
      r.teamId === activeTeamId &&
      r.status === 'pending'
  );

  const leaderTeamStudents =
    effectiveUser.role === 'leader' && activeTeam
      ? state.users.filter(
          (u) => (u.role === 'student' || u.role === 'leader') && u.teamId === activeTeam.id
        )
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            {effectiveUser.role === 'leader'
              ? `لوحة قائد الفريق — ${effectiveUser.name}`
              : `أهلاً بك، ${effectiveUser.name}`}
          </h1>
          <p className="mt-1 text-sm text-[#5D6B82] dark:text-slate-300">
            مشروع التخرج: {activeTeam?.title ?? ''} ({activeTeam?.code ?? ''}) · إشراف {doctorName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {effectiveUser.role === 'student' && (
            hasPendingLeaveRequest ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5A623]/15 px-3.5 py-2 text-xs font-bold text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>طلب ترك الفريق قيد المراجعة</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={isPreviewMode}
                onClick={() => {
                  setLeaveError('');
                  setLeaveReason('');
                  setLeaveModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8372D]/40 bg-white px-4 py-2.5 text-xs font-bold text-[#C8372D] shadow-xs transition-colors hover:bg-[#C8372D] hover:text-white disabled:opacity-50 dark:border-red-500/40 dark:bg-[#131E32] dark:text-red-300"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>طلب ترك الفريق</span>
              </button>
            )
          )}

          {effectiveUser.role === 'leader' && (
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => setLeaderBlockedOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8372D]/40 bg-white px-4 py-2.5 text-xs font-bold text-[#C8372D] shadow-xs transition-colors hover:bg-[#C8372D] hover:text-white disabled:opacity-50 dark:border-red-500/40 dark:bg-[#131E32] dark:text-red-300"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>طلب ترك الفريق</span>
            </button>
          )}

          {canCreateTasks && (
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => navigate(`${portalPrefix}/new-task`)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>إسناد مهمة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {/* Leader Unassigned-Tasks Alerts */}
      {unreadLeaderNotices.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-[#F5A623]/50 bg-[#F5A623]/12 p-4 text-xs text-[#14233A] dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
        >
          {unreadLeaderNotices.map((n) => (
            <div key={n.id} className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#A86A00] dark:text-amber-300" aria-hidden="true" />
                <span>{n.message}</span>
              </div>
              {!isPreviewMode && (
                <button
                  type="button"
                  onClick={() => markLeaderNoticeRead(n.id)}
                  className="rounded-lg bg-white px-3 py-1 text-[11px] font-bold text-[#1F5FAE] shadow-2xs hover:underline dark:bg-[#0F1829] dark:text-[#60A5FA]"
                >
                  تحديد كمقروء
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 3 Primary Metric Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Progress Ring Card */}
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
          <div>
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              {canViewAllTasks ? 'تقدم الفريق الكلي' : 'تقدم مهامي'}
            </h2>
            <p className="tabular-nums mt-1 text-xs text-[#5D6B82] dark:text-slate-400">
              {completedCount} من أصل {relevantTasks.length}{' '}
              {canViewAllTasks ? 'مهمة' : 'مهمة مسندة إليك'}
            </p>
            <button
              type="button"
              onClick={() => navigate(`${portalPrefix}/tasks`)}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-[#60A5FA]"
            >
              <span>{canViewAllTasks ? 'إدارة مهام الفريق' : 'عرض لوحة مهامي'}</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <ProgressRing percent={progressPercent} />
        </div>

        {/* Completed Count Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              المهام المكتملة
            </h2>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-extrabold text-[#14233A] dark:text-white">
              {completedCount}
            </span>
            <span className="text-xs text-[#5D6B82] dark:text-slate-400">
              مهام معتمدة من الدكتور
            </span>
          </div>
          <p className="tabular-nums mt-2 text-xs text-[#5D6B82] dark:text-slate-400">
            {inReviewCount} قيد المراجعة · {inProgressCount} قيد التنفيذ حالياً
          </p>
        </div>

        {/* Next Deadline Card */}
        <div className="flex flex-col justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              الموعد النهائي القادم
            </h2>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          {upcomingTask ? (
            <>
              <div className="mt-2">
                <p className="line-clamp-1 text-sm font-bold text-[#14233A] dark:text-white">
                  {upcomingTask.title}
                </p>
                <p className="tabular-nums mt-1 text-xs text-[#5D6B82] dark:text-slate-400">
                  اليوم النهائي للتسليم: {formatShortArabicDate(upcomingTask.dueDate)}
                </p>
              </div>
              {canOpenSubmissions && (
                <button
                  type="button"
                  onClick={() => navigate(`${portalPrefix}/submissions`)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-[#60A5FA]"
                >
                  <span>{can('submissions.view_all') ? 'مراجعة تسليمات الفريق' : 'رفع التسليم'}</span>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          ) : (
            <p className="mt-2 text-xs text-[#1D8A5A] dark:text-emerald-400">
              لا توجد مواعيد نهائية متبقية حالياً.
            </p>
          )}
        </div>
      </section>

      {/* Next Approved Meeting Card */}
      <section
        aria-label="الاجتماع القادم"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        {nextMeeting ? (
          <>
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                    الاجتماع القادم: {nextMeeting.title}
                  </h2>
                  <span className="rounded-full bg-[#1D8A5A]/12 px-2.5 py-0.5 text-xs font-bold text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300">
                    معتمد
                  </span>
                </div>
                <p className="tabular-nums mt-1 text-xs text-[#5D6B82] dark:text-slate-300">
                  {formatFullArabicDateTime(nextMeeting.date)} · مع {doctorName}
                </p>
              </div>
            </div>

            <a
              href={nextMeeting.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>فتح رابط الاجتماع</span>
            </a>
          </>
        ) : (
          <p className="text-sm text-[#5D6B82] dark:text-slate-400">
            لا توجد اجتماعات معتمدة قادمة حالياً.
          </p>
        )}
      </section>

      {/* Submission Notifications when user can review/view all submissions */}
      {canViewTeamNotifs && (
        <NotificationsPanel
          notifications={teamNotifications}
          currentUserId={effectiveUser.id}
          isPreviewMode={isPreviewMode}
          onOpenSubmissions={() => navigate(`${portalPrefix}/submissions`)}
          onMarkRead={markNotificationRead}
        />
      )}

      {/* Leader Team Members Management */}
      {effectiveUser.role === 'leader' && activeTeam && (
        <section
          aria-label="أعضاء الفريق وإدارة القيادة"
          className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                أعضاء الفريق وإدارة القيادة
              </h2>
              <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                يمكنك نقل القيادة لعضو آخر أو إزالة أحد الأعضاء غير القادة من الفريق.
              </p>
            </div>
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => openTransferModal(activeTeam.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5A623]/15 px-3 py-2 text-xs font-bold text-[#A86A00] transition-colors hover:bg-[#F5A623] hover:text-[#14233A] disabled:opacity-50 dark:bg-amber-950/50 dark:text-amber-300"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>نقل القيادة</span>
            </button>
          </div>

          <ul className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
            {leaderTeamStudents.map((stu) => {
              const isSelfLeader = stu.id === activeTeam.leaderId || stu.id === effectiveUser.id;
              return (
                <li
                  key={stu.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#14233A] dark:text-white">{stu.name}</span>
                    <span className="tabular-nums text-[#5D6B82] dark:text-slate-400">
                      ({stu.code})
                    </span>
                    {isSelfLeader && (
                      <span className="rounded-md bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                        قائد الفريق
                      </span>
                    )}
                  </div>

                  {!isSelfLeader && (
                    <button
                      type="button"
                      disabled={isPreviewMode}
                      onClick={() =>
                        setRemoveTarget({ teamId: activeTeam.id, userId: stu.id, name: stu.name })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D]/10 px-2.5 py-1 text-[11px] font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white disabled:opacity-50 dark:bg-red-950/50 dark:text-red-300"
                    >
                      <UserMinus className="h-3 w-3" aria-hidden="true" />
                      <span>إزالة من الفريق</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Recent Tasks Preview */}
      <section className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            {canViewAllTasks ? 'أحدث مهام الفريق' : 'أحدث المهام المسندة إليك'}
          </h2>
          <button
            type="button"
            onClick={() => navigate(`${portalPrefix}/tasks`)}
            className="text-xs font-bold text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-[#60A5FA]"
          >
            عرض كل المهام
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {recentTasks.map((task) => {
            const rawUser = task.assigneeId
              ? state.users.find((u) => u.id === task.assigneeId)
              : undefined;
            const assigneeName = !task.assigneeId || !rawUser
              ? 'غير مسند'
              : isFormerTeamMember(state, task.assigneeId, activeTeamId)
              ? `${rawUser.name} (عضو سابق)`
              : rawUser.name;
            return (
              <div
                key={task.id}
                className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 p-4 dark:border-[#24344D] dark:bg-[#0F1829]"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                    {task.status === 'todo'
                      ? 'قيد الانتظار'
                      : task.status === 'in_progress'
                      ? 'قيد التنفيذ'
                      : task.status === 'in_review'
                      ? 'قيد المراجعة'
                      : 'مكتملة'}
                  </span>
                  <span className="tabular-nums text-[#5D6B82] dark:text-slate-400">
                    {formatShortArabicDate(task.dueDate)}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold text-[#14233A] dark:text-white">
                  {task.title}
                </p>
                <p className="mt-1.5 text-xs text-[#5D6B82] dark:text-slate-400">
                  المسند إليه: {assigneeName}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Student Leave Request Modal */}
      {leaveModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-team-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#24344D] dark:bg-[#131E32]">
            <div className="flex items-center justify-between">
              <h2
                id="leave-team-modal-title"
                className="text-base font-extrabold text-[#14233A] dark:text-white"
              >
                طلب ترك الفريق
              </h2>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#5D6B82] dark:text-slate-300">
              سيتم إرسال طلبك إلى الدكتور المشرف للمراجعة. في حال الموافقة سيتم إخراجك من الفريق وإتاحة انضمامك لفريق آخر.
            </p>
            <form onSubmit={handleLeaveSubmit} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="leave-reason-input"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  سبب ترك الفريق *
                </label>
                <textarea
                  id="leave-reason-input"
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => {
                    setLeaveReason(e.target.value);
                    if (leaveError) setLeaveError('');
                  }}
                  placeholder="اكتب سبب رغبتك في ترك الفريق..."
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
                {leaveError && (
                  <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                    {leaveError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#C8372D] px-4 py-2 text-xs font-bold text-white hover:bg-[#a92d25]"
                >
                  إرسال طلب ترك الفريق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leader Blocked Leave Guard Modal */}
      {leaderBlockedOpen && activeTeam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leader-leave-blocked-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#24344D] dark:bg-[#131E32]">
            <h2
              id="leader-leave-blocked-title"
              className="text-base font-extrabold text-[#C8372D] dark:text-red-300"
            >
              لا يمكن لقائد الفريق مغادرة الفريق مباشرة
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#14233A] dark:text-slate-200">
              لا يمكن لقائد الفريق مغادرة الفريق قبل نقل القيادة إلى عضو آخر. يجب نقل قيادة الفريق أولاً لأحد الأعضاء المفعلين ثم إرسال طلب المغادرة.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaderBlockedOpen(false)}
                className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:text-slate-300"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeaderBlockedOpen(false);
                  openTransferModal(activeTeam.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
              >
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>نقل القيادة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Remove Member (Leader) */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="تأكيد إزالة الطالب من الفريق"
        message={`هل تريد إزالة "${removeTarget?.name ?? ''}" من الفريق؟ سيتم إخراجه من مجموعة المحادثة واستمارة التسجيل وتحويل مهامه المفتوحة إلى (غير مسند).`}
        confirmLabel="إزالة من الفريق"
        variant="danger"
        onConfirm={() => {
          if (removeTarget) {
            removeStudentFromTeam(
              removeTarget.teamId,
              removeTarget.userId,
              'إزالة من قبل قائد الفريق'
            );
          }
          setRemoveTarget(null);
        }}
        onCancel={() => setRemoveTarget(null)}
      />

      {/* Transfer Leadership Modal */}
      {transferModalTeamId && (
        <TransferLeadershipModal
          teamCode={transferTeam?.code ?? ''}
          candidates={transferCandidates}
          selectedLeaderId={newLeaderId}
          onChangeLeader={setNewLeaderId}
          onSubmit={handleConfirmTransfer}
          onClose={() => setTransferModalTeamId(null)}
        />
      )}
    </div>
  );
}

function TransferLeadershipModal({
  teamCode,
  candidates,
  selectedLeaderId,
  onChangeLeader,
  onSubmit,
  onClose,
}: {
  teamCode: string;
  candidates: { id: string; name: string; code: string }[];
  selectedLeaderId: string;
  onChangeLeader: (id: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-leadership-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="flex items-center justify-between">
          <h2
            id="transfer-leadership-title"
            className="text-base font-extrabold text-[#14233A] dark:text-white"
          >
            نقل قيادة فريق {teamCode}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-1.5 text-xs text-[#5D6B82] dark:text-slate-300">
          اختر عضواً مفعلاً من نفس الفريق ليصبح القائد الجديد. سيتم تحويل القائد الحالي إلى عضو طالب تلقائياً.
        </p>

        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          {candidates.length === 0 ? (
            <p className="rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/10 p-3 text-xs font-bold text-[#A86A00] dark:text-amber-300">
              لا يوجد أعضاء مفعلون آخرون في هذا الفريق لنقل القيادة إليهم.
            </p>
          ) : (
            <div>
              <label
                htmlFor="transfer-leader-select"
                className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                القائد الجديد *
              </label>
              <select
                id="transfer-leader-select"
                value={selectedLeaderId}
                onChange={(e) => onChangeLeader(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              >
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:text-slate-300"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={candidates.length === 0 || !selectedLeaderId}
              className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-50"
            >
              تأكيد نقل القيادة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NotificationsPanel({
  notifications,
  currentUserId,
  isPreviewMode,
  onOpenSubmissions,
  onMarkRead,
}: {
  notifications: {
    id: string;
    submitterName: string;
    fileName: string;
    createdAt: string;
    readByIds: string[];
  }[];
  currentUserId: string;
  isPreviewMode: boolean;
  onOpenSubmissions: () => void;
  onMarkRead: (id: string) => void;
}) {
  const unreadCount = notifications.filter((n) => !n.readByIds.includes(currentUserId)).length;

  return (
    <section
      aria-label="إشعارات التسليمات الجديدة"
      className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#F5A623]" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            إشعارات التسليمات الجديدة
          </h2>
          {unreadCount > 0 && (
            <span className="tabular-nums rounded-full bg-[#1F5FAE] px-2 py-0.5 text-[11px] font-bold text-white">
              {unreadCount} جديد
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenSubmissions}
          className="text-xs font-bold text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-[#60A5FA]"
        >
          مراجعة التسليمات
        </button>
      </div>

      {notifications.length === 0 ? (
        <p className="text-xs text-[#5D6B82] dark:text-slate-400">
          لا توجد إشعارات تسليم جديدة حالياً.
        </p>
      ) : (
        <ul className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
          {notifications.slice(0, 4).map((n) => {
            const isRead = n.readByIds.includes(currentUserId);
            return (
              <li
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold ${
                      isRead
                        ? 'text-[#5D6B82] dark:text-slate-400'
                        : 'text-[#14233A] dark:text-white'
                    }`}
                  >
                    قام {n.submitterName} برفع تسليم جديد:
                  </span>
                  <span className="font-code text-[#1F5FAE] dark:text-[#60A5FA]" dir="ltr">
                    {n.fileName}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-[#5D6B82] dark:text-slate-400">
                    {n.createdAt}
                  </span>
                  {!isRead && !isPreviewMode && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="font-bold text-[#1F5FAE] hover:underline dark:text-[#60A5FA]"
                    >
                      تحديد كمقروء
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
