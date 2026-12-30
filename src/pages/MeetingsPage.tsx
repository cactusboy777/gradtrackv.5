import React, { useState } from 'react';
import { Calendar, CheckCircle2, ExternalLink, Hourglass, Lock, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useStore } from '../context/StoreContext';
import { getTeamById, getTeamMeetings, isProjectDoctor } from '../data/projectStore';
import { formatFullArabicDateTime } from '../utils/formatArabic';

export function MeetingsPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    createMeeting,
    approveMeeting,
    deleteMeeting,
  } = useStore();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    now.setDate(now.getDate() + 1);
    now.setHours(18, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  });
  const [link, setLink] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  if (!effectiveUser) return null;

  const canAdd = can('meetings.add');
  const canApprove = can('meetings.approve');
  const canDelete = can('meetings.delete');
  const activeTeam = getTeamById(state, activeTeamId);

  const supervisedTeams =
    effectiveUser.role === 'doctor' && !isPreviewMode
      ? state.teams.filter((t) => isProjectDoctor(state, effectiveUser, t))
      : can('requests.manage') || isPreviewMode
      ? state.teams
      : state.teams.filter((t) => t.id === activeTeamId);

  const teamMeetings = getTeamMeetings(state, activeTeamId, effectiveUser);
  const canSeePending = canAdd || canApprove || canDelete;

  const visibleMeetings = teamMeetings
    .filter((m) => (canSeePending ? true : m.status === 'approved'))
    .slice()
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      return a.date.localeCompare(b.date);
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createMeeting({ teamId: activeTeamId, title, date, link });
    if (!res.ok) {
      setFormError(res.error || 'يرجى التحقق من بيانات الاجتماع.');
      return;
    }
    setFormError('');
    setTitle('');
    setLink('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            {canApprove
              ? 'إدارة الاجتماعات'
              : canAdd
              ? 'الاجتماعات'
              : 'الاجتماعات القادمة'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            {canApprove
              ? `أضف اجتماعاً جديداً لفريق ${activeTeam?.code ?? ''} بلصق الرابط الخارجي يدوياً، أو اعتمد المواعيد المقترحة.`
              : canAdd
              ? 'اقترح موعد اجتماع جديد مع رابط خارجي. يظهر الرابط للجميع فقط بعد اعتماد الدكتور للموعد.'
              : 'مواعيد اجتماعات المتابعة المعتمدة مع الدكتور المشرف. يُفتح الاجتماع عبر الرابط الخارجي المرفق.'}
          </p>
        </div>

        {supervisedTeams.length > 1 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="meetings-team-select"
              className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
            >
              الفريق:
            </label>
            <select
              id="meetings-team-select"
              value={activeTeamId}
              onChange={(e) => setActiveTeamId(e.target.value)}
              className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#131E32] dark:text-white"
            >
              {supervisedTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Add Meeting Form */}
      {canAdd && (
        <section
          aria-label="نموذج إضافة اجتماع"
          className="rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            {canApprove ? 'إضافة اجتماع جديد' : 'إضافة مقترح اجتماع'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="meeting-title"
                  className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  عنوان الاجتماع *
                </label>
                <input
                  id="meeting-title"
                  type="text"
                  disabled={isPreviewMode}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: مراجعة اختبار الأداء"
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 disabled:opacity-50 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-date"
                  className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  التاريخ والوقت *
                </label>
                <input
                  id="meeting-date"
                  type="datetime-local"
                  disabled={isPreviewMode}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 disabled:opacity-50 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="meeting-link"
                  className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  رابط الاجتماع الخارجي (يُلصق يدوياً) *
                </label>
                <input
                  id="meeting-link"
                  type="url"
                  dir="ltr"
                  disabled={isPreviewMode}
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="https://meet.google.com/abc-defg-hij"
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-left text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 disabled:opacity-50 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-[#C8372D]/30 bg-[#C8372D]/10 px-3.5 py-2.5 text-xs font-bold text-[#C8372D] dark:text-red-300"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={isPreviewMode}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{canApprove ? 'إضافة الاجتماع' : 'إرسال المقترح للمشرف'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Meetings List */}
      <section aria-label="قائمة الاجتماعات" className="space-y-4">
        {visibleMeetings.length === 0 ? (
          <div className="rounded-xl border border-[#DDE4EF] bg-white p-8 text-center text-sm text-[#5D6B82] dark:border-[#24344D] dark:bg-[#131E32] dark:text-slate-400">
            لا توجد اجتماعات مجدولة لهذا الفريق حالياً.
          </div>
        ) : (
          visibleMeetings.map((meeting) => {
            const isApproved = meeting.status === 'approved';
            const creator = state.users.find((u) => u.id === meeting.createdById);
            const isProposedByStudentOrLeader = creator && creator.role !== 'doctor';
            return (
              <article
                key={meeting.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                      isApproved
                        ? 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]'
                        : 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]'
                    }`}
                  >
                    {isApproved ? (
                      <Calendar className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Hourglass className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                        {meeting.title}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isApproved
                            ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {isApproved ? 'معتمد' : 'بانتظار اعتماد الدكتور'}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-[#5D6B82] dark:text-slate-300">
                      <span className="tabular-nums">{formatFullArabicDateTime(meeting.date)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {isProposedByStudentOrLeader
                          ? `اقترحه: ${meeting.createdByName}`
                          : meeting.createdByName}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {isApproved ? (
                    <a
                      href={meeting.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>فتح رابط الاجتماع</span>
                    </a>
                  ) : (
                    <>
                      {!canApprove && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D6B82] dark:text-slate-400">
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>يظهر الرابط بعد الاعتماد</span>
                        </span>
                      )}
                      {canApprove && (
                        <button
                          type="button"
                          disabled={isPreviewMode}
                          onClick={() => approveMeeting(meeting.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>اعتماد الاجتماع</span>
                        </button>
                      )}
                    </>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      disabled={isPreviewMode}
                      onClick={() => setDeleteTarget({ id: meeting.id, title: meeting.title })}
                      aria-label={`حذف اجتماع ${meeting.title}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8372D]/30 bg-[#C8372D]/8 px-3 py-2.5 text-xs font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-700 dark:hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="تأكيد حذف الاجتماع"
        message={`هل أنت متأكد من حذف اجتماع "${deleteTarget?.title ?? ''}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="حذف الاجتماع"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) deleteMeeting(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
