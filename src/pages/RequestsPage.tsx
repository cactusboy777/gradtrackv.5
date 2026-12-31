import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit3, Eye, LogOut, Printer, X, XCircle } from 'lucide-react';
import { RegistrationFormSheet } from '../components/RegistrationFormSheet';
import { useStore } from '../context/StoreContext';
import {
  ProjectRegistration,
  ProjectRequest,
  RequestStatus,
  getRegistrationConflicts,
  getRegistrationDoctorIds,
  isProjectDoctor,
} from '../data/projectStore';

const REQUEST_STATUS_BADGE: Record<RequestStatus, { label: string; className: string }> = {
  pending: {
    label: 'بانتظار القرار',
    className: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300',
  },
  accepted: {
    label: 'مقبول ومعتمد',
    className: 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  needs_edit: {
    label: 'تحتاج تعديل',
    className: 'bg-[#F5A623]/20 text-[#A86A00] dark:bg-amber-950/70 dark:text-amber-200',
  },
  rejected: {
    label: 'مرفوض',
    className: 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300',
  },
};

export function RequestsPage() {
  const { state, effectiveUser, can, isPreviewMode, decideProjectRequest } = useStore();
  const [viewingReg, setViewingReg] = useState<ProjectRegistration | null>(null);
  const [editNoteTargetId, setEditNoteTargetId] = useState<string | null>(null);
  const [editNoteInput, setEditNoteInput] = useState('');
  const [editNoteError, setEditNoteError] = useState('');
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  if (!effectiveUser || !can('requests.manage')) return null;

  const getVoteControls = (
    req: ProjectRequest,
    linkedReg: ProjectRegistration | undefined,
    hasConflicts: boolean
  ) => {
    const busy = busyRequestId === req.id;
    if (isPreviewMode || busy) {
      return {
        approveDisabled: true,
        editDisabled: true,
        rejectDisabled: true,
        hint: busy ? 'جاري تسجيل القرار...' : '',
      };
    }

    if (req.requestType === 'leave_request' || !linkedReg) {
      const leaveDecided = req.requestType === 'leave_request' && req.status !== 'pending';
      const doctorOutOfScope =
        effectiveUser.role === 'doctor' &&
        Boolean(req.teamId) &&
        !isProjectDoctor(state, effectiveUser, req.teamId);
      return {
        approveDisabled: leaveDecided || hasConflicts || doctorOutOfScope,
        editDisabled: true,
        rejectDisabled: leaveDecided || doctorOutOfScope,
        hint: doctorOutOfScope ? 'أنت لست من دكتوري هذا الفريق.' : '',
      };
    }

    const ids = getRegistrationDoctorIds(state, linkedReg);
    const isSlotDoctor =
      ids.firstId === effectiveUser.id || ids.secondId === effectiveUser.id;
    const regPending = linkedReg.status === 'pending' && req.status === 'pending';

    if (effectiveUser.role === 'doctor') {
      if (!isSlotDoctor || !isProjectDoctor(state, effectiveUser, linkedReg.teamId)) {
        return {
          approveDisabled: true,
          editDisabled: true,
          rejectDisabled: true,
          hint: 'هذه الاستمارة مخصصة لدكتوري هذا المشروع فقط.',
        };
      }
      if (!regPending) {
        return {
          approveDisabled: true,
          editDisabled: true,
          rejectDisabled: true,
          hint: 'تم حسم هذه الاستمارة. بانتظار إعادة إرسالها من قائد الفريق.',
        };
      }
      const myVote = state.registrationApprovals.find(
        (a) => a.registrationId === linkedReg.id && a.doctorId === effectiveUser.id
      );
      if (myVote) {
        return {
          approveDisabled: true,
          editDisabled: true,
          rejectDisabled: true,
          hint: 'تم تسجيل قرارك لهذه الاستمارة.',
        };
      }
      return {
        approveDisabled: hasConflicts,
        editDisabled: false,
        rejectDisabled: false,
        hint: 'صوتك لا يعتمد الاستمارة نهائياً إلا بعد موافقة الدكتور الثاني أيضاً.',
      };
    }

    return {
      approveDisabled: !regPending || hasConflicts,
      editDisabled: !regPending,
      rejectDisabled: !regPending,
      hint: regPending ? '' : 'تم حسم هذه الاستمارة بالفعل.',
    };
  };

  const renderVoteProgress = (linkedReg: ProjectRegistration) => {
    const ids = getRegistrationDoctorIds(state, linkedReg);
    const doc1 = state.users.find((u) => u.id === ids.firstId);
    const doc2 = state.users.find((u) => u.id === ids.secondId);
    const votes = state.registrationApprovals.filter(
      (a) => a.registrationId === linkedReg.id
    );
    const renderPill = (
      slot: 'first' | 'second',
      label: string,
      docName: string,
      signature?: string
    ) => {
      const vote =
        votes.find((v) => v.doctorSlot === slot) ??
        votes.find((v) => {
          const u = state.users.find((usr) => usr.id === v.doctorId);
          return slot === 'first' ? u?.id === ids.firstId : u?.id === ids.secondId;
        });
      const signed = Boolean(signature) || vote?.decision === 'approved';
      const voteLabel =
        signed
          ? 'تم التوقيع ✓'
          : vote?.decision === 'rejected'
          ? 'رفض الاستمارة'
          : vote?.decision === 'needs_edit'
          ? 'طلب تعديل'
          : 'بانتظار التصويت';
      const cls = signed
        ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
        : vote?.decision
        ? 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300'
        : 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300';
      return (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DDE4EF] bg-white px-3 py-2 text-xs dark:border-[#313D45] dark:bg-[#2A3942]">
          <div>
            <span className="font-bold text-[#5D6B82] dark:text-slate-400">{label}: </span>
            <span className="font-extrabold text-[#14233A] dark:text-white">
              {signature || docName || 'غير محدد'}
            </span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
            {voteLabel}
          </span>
        </div>
      );
    };

    return (
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {renderPill(
          'first',
          'توقيع المنسق',
          doc1?.name ?? linkedReg.coordinatorName,
          linkedReg.doctorSignatureName
        )}
        {renderPill(
          'second',
          'المراجع',
          doc2?.name ?? linkedReg.assistantDoctorName ?? '',
          linkedReg.reviewerName
        )}
      </div>
    );
  };

  const handleDecide = async (
    requestId: string,
    decision: Exclude<RequestStatus, 'pending'>
  ) => {
    setBusyRequestId(requestId);
    try {
      await decideProjectRequest(requestId, decision);
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRequestEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNoteTargetId || busyRequestId) return;
    setBusyRequestId(editNoteTargetId);
    try {
      const res = await decideProjectRequest(editNoteTargetId, 'needs_edit', editNoteInput);
      if (!res.ok) {
        setEditNoteError(res.error || 'يرجى كتابة ملاحظة التعديل.');
        return;
      }
      setEditNoteTargetId(null);
      setEditNoteInput('');
      setEditNoteError('');
      setViewingReg(null);
    } finally {
      setBusyRequestId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
          طلبات الإشراف الجديدة
        </h1>
        <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
          مراجعة طلبات الفرق واستمارات تسجيل أبحاث التخرج، مع الاعتماد الثنائي لدكتوري المشروع أو طلب التعديل أو الرفض.
        </p>
      </div>

      {state.requests.length === 0 ? (
        <div className="no-print rounded-xl border border-[#DDE4EF] bg-white p-8 text-center text-sm text-[#5D6B82] dark:border-[#313D45] dark:bg-[#202C33] dark:text-slate-400">
          لا توجد طلبات إشراف جديدة حالياً.
        </div>
      ) : (
        <div className="no-print space-y-4">
          {state.requests.map((req) => {
            const badge = REQUEST_STATUS_BADGE[req.status];
            const isLeaveReq = req.requestType === 'leave_request';
            const linkedReg = req.registrationId
              ? state.registrations.find((r) => r.id === req.registrationId)
              : undefined;
            const regConflicts = linkedReg ? getRegistrationConflicts(state, linkedReg) : [];
            const hasConflicts = regConflicts.length > 0;
            const controls = getVoteControls(req, linkedReg, hasConflicts);
            return (
              <article
                key={req.id}
                className="rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isLeaveReq && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#C8372D]/10 px-2 py-0.5 text-[11px] font-extrabold text-[#C8372D] dark:bg-red-950/60 dark:text-red-300">
                          <LogOut className="h-3 w-3" aria-hidden="true" />
                          <span>طلب ترك الفريق</span>
                        </span>
                      )}
                      <h2 className="text-lg font-extrabold text-[#14233A] dark:text-white">
                        {req.title}
                      </h2>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#5D6B82] dark:text-slate-400">
                      {isLeaveReq ? `الطالب: ${req.members}` : `الأعضاء: ${req.members}`}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <p className="mt-4 border-t border-[#DDE4EF] pt-3.5 text-sm leading-relaxed text-[#14233A] dark:border-[#313D45] dark:text-slate-200">
                  {req.description}
                </p>

                {linkedReg && renderVoteProgress(linkedReg)}

                {hasConflicts && (
                  <div
                    role="alert"
                    className="mt-3 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 p-3 text-xs text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-300"
                  >
                    <p className="flex items-center gap-1.5 font-extrabold">
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>تعارض في عضوية الطلاب — لا يمكن اعتماد الاستمارة قبل المعالجة:</span>
                    </p>
                    <ul className="mt-1.5 list-disc space-y-0.5 pr-5 font-semibold">
                      {regConflicts.map((c, idx) => (
                        <li key={`${c.studentCode}-${idx}`}>
                          {c.studentName} ({c.studentCode}): {c.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {req.reviewNote && (
                  <p className="mt-2 rounded-lg bg-[#F5A623]/10 px-3 py-2 text-xs font-semibold text-[#A86A00] dark:bg-amber-950/40 dark:text-amber-300">
                    ملاحظة المشرف: {req.reviewNote}
                  </p>
                )}

                {controls.hint && (
                  <p className="mt-3 text-xs font-semibold text-[#5D6B82] dark:text-slate-400">
                    {controls.hint}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="tabular-nums text-xs text-[#5D6B82] dark:text-slate-400">
                    تاريخ التقديم: {req.submittedDate}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {linkedReg && (
                      <button
                        type="button"
                        onClick={() => setViewingReg(linkedReg)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3.5 py-2 text-xs font-bold text-[#14233A] transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-200"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>عرض الاستمارة كاملة</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={controls.approveDisabled}
                      onClick={() => void handleDecide(req.id, 'accepted')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{linkedReg ? 'اعتماد وتوقيع' : 'قبول'}</span>
                    </button>

                    {linkedReg && (
                      <button
                        type="button"
                        disabled={controls.editDisabled}
                        onClick={() => {
                          setEditNoteTargetId(req.id);
                          setEditNoteInput(req.reviewNote ?? '');
                          setEditNoteError('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5A623] px-4 py-2 text-xs font-bold text-[#14233A] transition-colors hover:bg-[#e09516] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#F5A623]"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>طلب تعديل</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={controls.rejectDisabled}
                      onClick={() => void handleDecide(req.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8372D] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#a92d25] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#C8372D]"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>رفض</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Registration Form Modal */}
      {viewingReg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-full-reg-title"
        >
          <div className="my-6 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-2xl dark:border-[#313D45] dark:bg-[#202C33]">
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4EF] pb-3 dark:border-[#313D45]">
              <h2
                id="view-full-reg-title"
                className="text-base font-extrabold text-[#14233A] dark:text-white"
              >
                معاينة استمارة تسجيل بحث التخرج ({viewingReg.projectNumber})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE4EF] px-3 py-1.5 text-xs font-bold text-[#14233A] hover:border-[#1F5FAE] dark:border-[#313D45] dark:text-slate-200"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingReg(null)}
                  aria-label="إغلاق معاينة الاستمارة"
                  className="rounded-lg p-1.5 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {(() => {
              const latestReg =
                state.registrations.find((r) => r.id === viewingReg.id) ?? viewingReg;
              const linkedReq = state.requests.find((r) => r.registrationId === latestReg.id);
              const modalConflicts = getRegistrationConflicts(state, latestReg);
              const modalHasConflicts = modalConflicts.length > 0;
              const modalControls = linkedReq
                ? getVoteControls(linkedReq, latestReg, modalHasConflicts)
                : null;
              return (
                <>
                  {modalHasConflicts && (
                    <div
                      role="alert"
                      className="no-print mb-4 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 p-3 text-xs text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <p className="flex items-center gap-1.5 font-extrabold">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>تعارض في عضوية الطلاب — يرجى طلب تعديل من القائد قبل الاعتماد:</span>
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pr-5 font-semibold">
                        {modalConflicts.map((c, idx) => (
                          <li key={`${c.studentCode}-${idx}`}>
                            {c.studentName} ({c.studentCode}): {c.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="no-print">{renderVoteProgress(latestReg)}</div>

                  <RegistrationFormSheet
                    state={state}
                    leaderTeamId={latestReg.teamId}
                    value={{
                      coordinatorName: latestReg.coordinatorName,
                      projectName: latestReg.projectName,
                      specialization: latestReg.specialization,
                      projectNumber: latestReg.projectNumber,
                      students: latestReg.students,
                      doctor1Id: latestReg.doctor1Id,
                      assistantDoctorId: latestReg.doctor2Id ?? latestReg.assistantDoctorId,
                      assistantDoctorName: latestReg.assistantDoctorName,
                    }}
                    readOnly
                    status={latestReg.status}
                    approvedAt={latestReg.approvedAt}
                    doctorSignatureName={latestReg.doctorSignatureName}
                    reviewerName={latestReg.reviewerName}
                  />

                  {linkedReq && modalControls && (
                    <div className="no-print mt-4 border-t border-[#DDE4EF] pt-4 dark:border-[#313D45]">
                      {modalControls.hint && (
                        <p className="mb-2.5 text-xs font-semibold text-[#5D6B82] dark:text-slate-400">
                          {modalControls.hint}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-end gap-2.5">
                        <button
                          type="button"
                          disabled={modalControls.approveDisabled}
                          onClick={() => {
                            void handleDecide(linkedReq.id, 'accepted');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>اعتماد وتوقيع الاستمارة</span>
                        </button>
                        <button
                          type="button"
                          disabled={modalControls.editDisabled}
                          onClick={() => {
                            setEditNoteTargetId(linkedReq.id);
                            setEditNoteInput(linkedReq.reviewNote ?? '');
                            setEditNoteError('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5A623] px-4 py-2 text-xs font-bold text-[#14233A] hover:bg-[#e09516] disabled:opacity-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>طلب تعديل</span>
                        </button>
                        <button
                          type="button"
                          disabled={modalControls.rejectDisabled}
                          onClick={() => void handleDecide(linkedReq.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C8372D] px-4 py-2 text-xs font-bold text-white hover:bg-[#a92d25] disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Request Edit Note Modal */}
      {editNoteTargetId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-edit-note-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <h2
              id="request-edit-note-title"
              className="text-base font-extrabold text-[#14233A] dark:text-white"
            >
              طلب تعديل استمارة التسجيل
            </h2>
            <p className="mt-1 text-xs text-[#5D6B82] dark:text-slate-300">
              أدخل ملاحظات التعديل المطلوبة ليتم فتح الاستمارة لقائد الفريق وإعادة إرسالها.
            </p>
            <form onSubmit={handleRequestEditSubmit} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="edit-request-note-input"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  ملاحظة التعديل *
                </label>
                <textarea
                  id="edit-request-note-input"
                  rows={3}
                  value={editNoteInput}
                  onChange={(e) => {
                    setEditNoteInput(e.target.value);
                    if (editNoteError) setEditNoteError('');
                  }}
                  placeholder="مثال: يرجى تحديث تخصص المشروع ومراجعة أرقام هواتف الطلاب..."
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
                {editNoteError && (
                  <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                    {editNoteError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditNoteTargetId(null)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#313D45] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={Boolean(busyRequestId)}
                  className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-50"
                >
                  إرسال طلب التعديل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
