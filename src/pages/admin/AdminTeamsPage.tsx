import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Crown,
  History,
  Plus,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useStore } from '../../context/StoreContext';
import {
  MAX_GROUP_MEMBERS,
  MembershipActionType,
  User,
  isStudentReservationActive,
} from '../../data/projectStore';

const HISTORY_BADGE_META: Record<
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

export function AdminTeamsPage() {
  const {
    state,
    currentUser,
    adminCreateTeam,
    adminAssignStudentToTeam,
    adminSetTeamLeader,
    adminSetTeamDoctor,
    addChatMember,
    removeChatMember,
    moveStudentToTeam,
    removeStudentFromTeam,
    acknowledgeDataConflict,
  } = useStore();

  const [teamCode, setTeamCode] = useState('');
  const [teamTitle, setTeamTitle] = useState('');
  const [teamDoctorId, setTeamDoctorId] = useState<string>(
    () => state.users.find((u) => u.role === 'doctor')?.id ?? ''
  );
  const [teamSecondDoctorId, setTeamSecondDoctorId] = useState<string>('');
  const [formError, setFormError] = useState('');

  const [leaderConfirm, setLeaderConfirm] = useState<{
    teamId: string;
    teamCode: string;
    newLeaderId: string | null;
    newLeaderName: string;
  } | null>(null);

  const [moveModal, setMoveModal] = useState<{
    user: User;
    fromTeamId: string;
    targetTeamId: string;
    reason: string;
  } | null>(null);
  const [moveError, setMoveError] = useState('');

  const [removeTarget, setRemoveTarget] = useState<{
    teamId: string;
    user: User;
  } | null>(null);

  const [historyTeamFilter, setHistoryTeamFilter] = useState<string>('all');
  const [chatAddSelection, setChatAddSelection] = useState<Record<string, string>>({});

  const filteredHistory = useMemo(() => {
    return (state.membershipHistory ?? []).filter((entry) =>
      historyTeamFilter === 'all' ? true : entry.teamId === historyTeamFilter
    );
  }, [state.membershipHistory, historyTeamFilter]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  const doctors = state.users.filter((u) => u.role === 'doctor');
  const studentPool = state.users.filter((u) => u.role === 'student' || u.role === 'leader');
  const unacknowledgedConflicts = (state.dataConflicts ?? []).filter(
    (c) => !c.acknowledgedByIds.includes(currentUser.id)
  );

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminCreateTeam({
      code: teamCode,
      title: teamTitle,
      doctorId: teamDoctorId || null,
      secondDoctorId: teamSecondDoctorId || null,
    });
    if (!res.ok) {
      setFormError(res.error || 'تعذر إنشاء الفريق.');
      return;
    }
    setFormError('');
    setTeamCode('');
    setTeamTitle('');
    setTeamSecondDoctorId('');
  };

  const openMoveModal = (stu: User, fromTeamId: string) => {
    const otherTeams = state.teams.filter((t) => t.id !== fromTeamId);
    setMoveError('');
    setMoveModal({
      user: stu,
      fromTeamId,
      targetTeamId: otherTeams[0]?.id ?? '',
      reason: '',
    });
  };

  const handleConfirmMove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveModal) return;
    if (!moveModal.targetTeamId) {
      setMoveError('يرجى اختيار الفريق الهدف.');
      return;
    }
    const res = moveStudentToTeam(
      moveModal.user.id,
      moveModal.targetTeamId,
      moveModal.reason || 'نقل إداري بين الفرق'
    );
    if (!res.ok) {
      setMoveError(res.error || 'تعذر نقل الطالب.');
      return;
    }
    setMoveModal(null);
    setMoveError('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
          إدارة الفرق والمجموعات
        </h1>
        <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
          إنشاء فرق التخرج، إسناد الطلاب غير المنتمين ونقلهم بين الفرق بأمان، اختيار قائد واحد لكل فريق، وتعيين الدكتور المشرف بحد أقصى {MAX_GROUP_MEMBERS} عضواً لكل مجموعة محادثة.
        </p>
      </div>

      {/* Data Integrity Conflict Banner */}
      {unacknowledgedConflicts.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 p-4 text-xs text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-center gap-2 font-extrabold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>تنبيه سلامة البيانات: تم اكتشاف وإصلاح تعارض عضوية تلقائياً</span>
          </div>
          {unacknowledgedConflicts.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/85 px-3 py-2 text-[#14233A] dark:bg-[#0F1829] dark:text-slate-100"
            >
              <span>{c.details}</span>
              <button
                type="button"
                onClick={() => acknowledgeDataConflict(c.id)}
                className="shrink-0 rounded-lg bg-[#1F5FAE] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#184c8e]"
              >
                تم الاطلاع
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create New Team Form */}
      <section
        aria-label="إنشاء فريق جديد"
        className="rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
          إنشاء فريق مشروع جديد
        </h2>
        <form onSubmit={handleCreateTeam} className="mt-4 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="team-code-input"
                className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                كود الفريق *
              </label>
              <input
                id="team-code-input"
                type="text"
                dir="ltr"
                value={teamCode}
                onChange={(e) => setTeamCode(e.target.value)}
                placeholder="GP-2026-03"
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="team-title-input"
                className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                عنوان مشروع التخرج *
              </label>
              <input
                id="team-title-input"
                type="text"
                value={teamTitle}
                onChange={(e) => setTeamTitle(e.target.value)}
                placeholder="مثال: منصة التعليم الذكي"
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="team-doctor-input"
                className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                الدكتور الأول (المنسق)
              </label>
              <select
                id="team-doctor-input"
                value={teamDoctorId}
                onChange={(e) => {
                  setTeamDoctorId(e.target.value);
                  if (teamSecondDoctorId && teamSecondDoctorId === e.target.value) {
                    setTeamSecondDoctorId('');
                  }
                }}
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              >
                <option value="">بدون مشرف حالياً</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="team-second-doctor-input"
                className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                الدكتور الثاني (المراجع)
              </label>
              <select
                id="team-second-doctor-input"
                value={teamSecondDoctorId}
                onChange={(e) => setTeamSecondDoctorId(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              >
                <option value="">اختر الدكتور الثاني</option>
                {doctors
                  .filter((d) => d.id !== teamDoctorId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#184c8e]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إنشاء الفريق</span>
          </button>
        </form>
      </section>

      {/* Teams Grid */}
      <div className="space-y-5">
        {state.teams.map((team) => {
          const teamStudents = studentPool.filter((u) => u.teamId === team.id);
          const unassignedStudents = studentPool.filter(
            (u) =>
              u.teamId === null &&
              isStudentReservationActive(state, u, team.id).kind === 'none'
          );
          const chatCount = team.chatMemberIds.length;
          const isChatFull = chatCount >= MAX_GROUP_MEMBERS;
          const nonChatCandidates = state.users.filter(
            (u) =>
              u.role !== 'admin' &&
              !team.chatMemberIds.includes(u.id) &&
              (u.role === 'doctor' || isStudentReservationActive(state, u, team.id).kind === 'none')
          );
          const selectedCandidate =
            chatAddSelection[team.id] ?? nonChatCandidates[0]?.id ?? '';

          return (
            <section
              key={team.id}
              aria-label={`فريق ${team.code}`}
              className="rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDE4EF] pb-4 dark:border-[#24344D]">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-code rounded-lg bg-[#1F5FAE]/10 px-2.5 py-1 text-xs font-extrabold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
                      {team.code}
                    </span>
                    <h2 className="text-lg font-extrabold text-[#14233A] dark:text-white">
                      {team.title}
                    </h2>
                  </div>
                </div>

                <span
                  className={`tabular-nums inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    isChatFull
                      ? 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    أعضاء المحادثة: {chatCount}/{MAX_GROUP_MEMBERS}
                  </span>
                </span>
              </div>

              {/* Leader & Doctor Controls */}
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor={`leader-select-${team.id}`}
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#14233A] dark:text-slate-200"
                  >
                    <Crown className="h-3.5 w-3.5 text-[#F5A623]" aria-hidden="true" />
                    <span>قائد الفريق (واحد فقط لكل فريق)</span>
                  </label>
                  <select
                    id={`leader-select-${team.id}`}
                    value={team.leaderId ?? ''}
                    onChange={(e) => {
                      const nextId = e.target.value || null;
                      const nextName =
                        teamStudents.find((s) => s.id === nextId)?.name ?? 'بدون قائد';
                      setLeaderConfirm({
                        teamId: team.id,
                        teamCode: team.code,
                        newLeaderId: nextId,
                        newLeaderName: nextName,
                      });
                    }}
                    className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                  >
                    <option value="">بدون قائد محدد</option>
                    {teamStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`doctor-select-${team.id}`}
                    className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                  >
                    الدكتور الأول (المنسق)
                  </label>
                  <select
                    id={`doctor-select-${team.id}`}
                    value={team.doctorId ?? ''}
                    onChange={(e) =>
                      adminSetTeamDoctor(team.id, e.target.value || null, 'first')
                    }
                    className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                  >
                    <option value="">بدون مشرف</option>
                    {doctors
                      .filter((d) => d.id !== team.secondDoctorId)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`second-doctor-select-${team.id}`}
                    className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                  >
                    الدكتور الثاني (المراجع)
                  </label>
                  <select
                    id={`second-doctor-select-${team.id}`}
                    value={team.secondDoctorId ?? ''}
                    onChange={(e) =>
                      adminSetTeamDoctor(team.id, e.target.value || null, 'second')
                    }
                    className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                  >
                    <option value="">بدون دكتور ثانٍ</option>
                    {doctors
                      .filter((d) => d.id !== team.doctorId)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Team Students & Chat Group Management */}
              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Assigned Students */}
                <div className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 dark:border-[#24344D] dark:bg-[#0F1829]">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#14233A] dark:text-white">
                      أعضاء الفريق المسجلون ({teamStudents.length})
                    </h3>
                  </div>

                  {teamStudents.length === 0 ? (
                    <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                      لا يوجد طلاب مسندون لهذا الفريق حالياً.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {teamStudents.map((stu) => {
                        const isLeaderStu = stu.id === team.leaderId || stu.role === 'leader';
                        return (
                          <li
                            key={stu.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DDE4EF] bg-white px-3 py-2 text-xs dark:border-[#24344D] dark:bg-[#131E32]"
                          >
                            <div>
                              <span className="font-bold text-[#14233A] dark:text-white">
                                {stu.name}
                              </span>
                              <span className="tabular-nums mr-2 text-[#5D6B82] dark:text-slate-400">
                                ({stu.code})
                              </span>
                              {isLeaderStu && (
                                <span className="mr-2 rounded-md bg-[#F5A623]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                                  قائد
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={state.teams.length < 2}
                                onClick={() => openMoveModal(stu, team.id)}
                                aria-label={`نقل ${stu.name}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2.5 py-1 text-[11px] font-bold text-[#1F5FAE] transition-colors hover:bg-[#1F5FAE] hover:text-white disabled:opacity-45 dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]"
                              >
                                <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                                <span>نقل</span>
                              </button>

                              {!isLeaderStu && (
                                <button
                                  type="button"
                                  onClick={() => setRemoveTarget({ teamId: team.id, user: stu })}
                                  aria-label={`إزالة ${stu.name} من الفريق`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D]/10 px-2.5 py-1 text-[11px] font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white dark:bg-red-950/50 dark:text-red-300"
                                >
                                  <UserMinus className="h-3 w-3" aria-hidden="true" />
                                  <span>إزالة</span>
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="mt-3 flex items-center gap-2 border-t border-[#DDE4EF] pt-3 dark:border-[#24344D]">
                    {unassignedStudents.length > 0 ? (
                      <select
                        aria-label={`إسناد طالب إلى فريق ${team.code}`}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            adminAssignStudentToTeam(e.target.value, team.id);
                            e.target.value = '';
                          }
                        }}
                        className="w-full rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#14233A] dark:border-[#24344D] dark:bg-[#131E32] dark:text-white"
                      >
                        <option value="">+ إسناد طالب غير منتمٍ لفريق إلى {team.code}...</option>
                        {unassignedStudents.map((stu) => (
                          <option key={stu.id} value={stu.id}>
                            {stu.name} ({stu.code})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
                        لا يوجد طلاب متاحون (غير مسجلين في فرق أخرى) للإسناد حالياً.
                      </p>
                    )}
                  </div>
                </div>

                {/* Chat Group Cap & Members (Max 13) */}
                <div className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 dark:border-[#24344D] dark:bg-[#0F1829]">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-[#14233A] dark:text-white">
                      أعضاء مجموعة المحادثة ({chatCount}/{MAX_GROUP_MEMBERS})
                    </h3>
                    {isChatFull && (
                      <span className="rounded-md bg-[#C8372D]/10 px-2 py-0.5 text-[10px] font-bold text-[#C8372D] dark:text-red-300">
                        المجموعة مكتملة ({MAX_GROUP_MEMBERS}/{MAX_GROUP_MEMBERS})
                      </span>
                    )}
                  </div>

                  <div className="mb-3 flex items-center gap-2">
                    <select
                      aria-label={`إضافة عضو إلى محادثة ${team.code}`}
                      value={selectedCandidate}
                      onChange={(e) =>
                        setChatAddSelection((prev) => ({
                          ...prev,
                          [team.id]: e.target.value,
                        }))
                      }
                      className="min-w-0 flex-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1.5 text-xs text-[#14233A] dark:border-[#24344D] dark:bg-[#131E32] dark:text-white"
                    >
                      {nonChatCandidates.length === 0 ? (
                        <option value="">لا يوجد مرشحون متاحون للإضافة</option>
                      ) : (
                        nonChatCandidates.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.code})
                          </option>
                        ))
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedCandidate}
                      onClick={() => {
                        if (selectedCandidate) {
                          addChatMember(selectedCandidate, team.id);
                        }
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1F5FAE] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-45"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>إضافة للمحادثة</span>
                    </button>
                  </div>

                  <ul className="max-h-48 space-y-1.5 overflow-y-auto">
                    {team.chatMemberIds.map((id) => {
                      const member = state.users.find((u) => u.id === id);
                      if (!member) return null;
                      const isDoc = member.id === team.doctorId || member.id === team.secondDoctorId;
                      return (
                        <li
                          key={id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#DDE4EF] bg-white px-3 py-1.5 text-xs dark:border-[#24344D] dark:bg-[#131E32]"
                        >
                          <span className="truncate font-semibold text-[#14233A] dark:text-slate-200">
                            {member.name}{' '}
                            <span className="tabular-nums text-[11px] text-[#5D6B82] dark:text-slate-400">
                              ({member.code})
                            </span>
                          </span>
                          {!isDoc && (
                            <button
                              type="button"
                              onClick={() => removeChatMember(id, team.id)}
                              aria-label={`إزالة ${member.name} من محادثة ${team.code}`}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#C8372D] hover:underline dark:text-red-300"
                            >
                              <UserMinus className="h-3 w-3" aria-hidden="true" />
                              <span>إزالة</span>
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Student Membership History (Admin & Doctor ONLY) */}
      <section
        aria-label="سجل عضوية الطلاب"
        data-testid="admin-membership-history-section"
        className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              سجل عضوية الطلاب
            </h2>
          </div>

          <select
            aria-label="تصفية سجل العضوية بالفريق"
            value={historyTeamFilter}
            onChange={(e) => setHistoryTeamFilter(e.target.value)}
            className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-1.5 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
          >
            <option value="all">جميع الفرق</option>
            {state.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.title}
              </option>
            ))}
          </select>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#5D6B82] dark:text-slate-400">
            لا توجد حركات عضوية مسجلة بعد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-xs">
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
                {filteredHistory.map((entry) => {
                  const meta = HISTORY_BADGE_META[entry.action];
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

      {/* Move Student Modal */}
      {moveModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="move-student-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#24344D] dark:bg-[#131E32]">
            <div className="flex items-center justify-between">
              <h2
                id="move-student-modal-title"
                className="text-base font-extrabold text-[#14233A] dark:text-white"
              >
                نقل الطالب: {moveModal.user.name} ({moveModal.user.code})
              </h2>
              <button
                type="button"
                onClick={() => setMoveModal(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmMove} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="move-target-team"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  نقل إلى الفريق *
                </label>
                <select
                  id="move-target-team"
                  value={moveModal.targetTeamId}
                  onChange={(e) =>
                    setMoveModal((prev) =>
                      prev ? { ...prev, targetTeamId: e.target.value } : null
                    )
                  }
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                >
                  {state.teams
                    .filter((t) => t.id !== moveModal.fromTeamId)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.title}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="move-reason-input"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  سبب النقل (اختياري)
                </label>
                <input
                  id="move-reason-input"
                  type="text"
                  value={moveModal.reason}
                  onChange={(e) =>
                    setMoveModal((prev) =>
                      prev ? { ...prev, reason: e.target.value } : null
                    )
                  }
                  placeholder="مثال: إعادة توزيع الطلاب بين الفرق..."
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>

              {moveError && (
                <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
                  {moveError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMoveModal(null)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
                >
                  تأكيد النقل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Remove Student */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="تأكيد إزالة الطالب من الفريق"
        message={`هل تريد إزالة "${removeTarget?.user.name ?? ''}" من الفريق؟ سيتم إخراجه من المحادثة والاستمارة وتحويل مهامه المفتوحة إلى (غير مسند).`}
        confirmLabel="إزالة من الفريق"
        variant="danger"
        onConfirm={() => {
          if (removeTarget) {
            removeStudentFromTeam(
              removeTarget.teamId,
              removeTarget.user.id,
              'إزالة إدارية من الفريق'
            );
          }
          setRemoveTarget(null);
        }}
        onCancel={() => setRemoveTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(leaderConfirm)}
        title="تأكيد تغيير قائد الفريق"
        message={
          leaderConfirm?.newLeaderId
            ? `سيتم تعيين "${leaderConfirm.newLeaderName}" قائداً وحيداً لفريق ${leaderConfirm.teamCode}، وتحويل القائد السابق تلقائياً إلى دور طالب.`
            : `هل تريد إلغاء تعيين قائد فريق ${leaderConfirm?.teamCode ?? ''}؟`
        }
        confirmLabel="تأكيد التغيير"
        variant="primary"
        onConfirm={() => {
          if (leaderConfirm) {
            adminSetTeamLeader(leaderConfirm.teamId, leaderConfirm.newLeaderId);
          }
          setLeaderConfirm(null);
        }}
        onCancel={() => setLeaderConfirm(null)}
      />
    </div>
  );
}
