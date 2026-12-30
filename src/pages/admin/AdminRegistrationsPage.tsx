import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Edit3, Eye, Printer, Save, X } from 'lucide-react';
import {
  REGISTRATION_STATUS_META,
  RegistrationFormSheet,
  RegistrationFormValue,
} from '../../components/RegistrationFormSheet';
import { useStore } from '../../context/StoreContext';
import {
  MAX_TEAM_STUDENTS,
  ProjectRegistration,
  RegistrationStatus,
  SpecializationType,
} from '../../data/projectStore';

export function AdminRegistrationsPage() {
  const { state, currentUser, adminUpdateRegistration } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<RegistrationFormValue | null>(null);
  const [draftStatus, setDraftStatus] = useState<RegistrationStatus>('pending');
  const [draftNote, setDraftNote] = useState('');
  const [formError, setFormError] = useState('');

  const selectedReg = useMemo(
    () => state.registrations.find((r) => r.id === selectedId) ?? null,
    [state.registrations, selectedId]
  );

  if (!currentUser || currentUser.role !== 'admin') return null;

  const openRegistration = (reg: ProjectRegistration, editable: boolean) => {
    setSelectedId(reg.id);
    setEditMode(editable);
    setDraft({
      coordinatorName: reg.coordinatorName,
      projectName: reg.projectName,
      specialization: reg.specialization,
      projectNumber: reg.projectNumber,
      students: reg.students.map((s) => ({ ...s })),
      doctor1Id: reg.doctor1Id,
      assistantDoctorId: reg.doctor2Id ?? reg.assistantDoctorId,
      assistantDoctorName: reg.assistantDoctorName,
    });
    setDraftStatus(reg.status);
    setDraftNote(reg.reviewNote ?? '');
    setFormError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg || !draft) return;
    const res = adminUpdateRegistration(selectedReg.id, {
      coordinatorName: draft.coordinatorName,
      projectName: draft.projectName,
      specialization: draft.specialization as SpecializationType,
      students: draft.students,
      status: draftStatus,
      reviewNote: draftNote,
    });
    if (!res.ok) {
      setFormError(res.error || 'تعذر حفظ تعديلات الاستمارة.');
      return;
    }
    setFormError('');
    setEditMode(false);
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
          استمارات تسجيل مشاريع التخرج
        </h1>
        <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
          استعراض وتعديل استمارات تسجيل أبحاث التخرج المقدمة من قادة الفرق، مع توثيق أي تعديل في سجل التدقيق.
        </p>
      </div>

      {/* Registrations Table */}
      <section className="no-print overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
        {state.registrations.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-[#5D6B82] dark:text-slate-400">
            <ClipboardCheck className="h-7 w-7 opacity-60" aria-hidden="true" />
            <p>لم يتم إرسال أي استمارة تسجيل بحث تخرج بعد.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-sm">
              <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">رقم المشروع</th>
                  <th className="px-4 py-3">اسم المشروع</th>
                  <th className="px-4 py-3">التخصص</th>
                  <th className="px-4 py-3">المنسق</th>
                  <th className="px-4 py-3">الطلاب</th>
                  <th className="px-4 py-3">الحالة</th>
                  <th className="px-4 py-3">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                {state.registrations.map((reg) => {
                  const badge = REGISTRATION_STATUS_META[reg.status];
                  const studentCount = reg.students.filter((s) => s.userId || s.studentCode.trim()).length;
                  return (
                    <tr
                      key={reg.id}
                      className="hover:bg-[#F3F6FB]/50 dark:hover:bg-[#1B2A44]/40"
                    >
                      <td className="font-code tabular-nums px-4 py-3.5 text-xs font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                        {reg.projectNumber}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#14233A] dark:text-white">
                        {reg.projectName}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                        {reg.specialization}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                        {reg.coordinatorName}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-xs font-bold text-[#14233A] dark:text-slate-200">
                        {studentCount}/{MAX_TEAM_STUDENTS}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openRegistration(reg, false)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#14233A] hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            <span>عرض</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openRegistration(reg, true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#184c8e]"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>تعديل</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* View / Edit Sheet Section */}
      {selectedReg && draft && (
        <section
          aria-label="تفاصيل استمارة التسجيل"
          className="space-y-4 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4EF] pb-3 dark:border-[#24344D]">
            <div>
              <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                {editMode ? 'تعديل استمارة التسجيل:' : 'عرض استمارة التسجيل:'}{' '}
                {selectedReg.projectNumber}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE4EF] px-3 py-1.5 text-xs font-bold text-[#14233A] hover:border-[#1F5FAE] dark:border-[#24344D] dark:text-slate-200"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>طباعة</span>
              </button>
              {!editMode && (
                <button
                  type="button"
                  onClick={() => setEditMode(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#184c8e]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>تفعيل التعديل</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setDraft(null);
                }}
                aria-label="إغلاق المعاينة"
                className="rounded-lg p-1.5 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSave} noValidate className="space-y-4">
            {editMode && (
              <div className="no-print grid grid-cols-1 gap-4 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/70 p-4 sm:grid-cols-2 dark:border-[#24344D] dark:bg-[#0F1829]">
                <div>
                  <label
                    htmlFor="admin-reg-status"
                    className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                  >
                    حالة الاستمارة
                  </label>
                  <select
                    id="admin-reg-status"
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as RegistrationStatus)}
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#131E32] dark:text-white"
                  >
                    <option value="pending">بانتظار الاعتماد</option>
                    <option value="approved">معتمدة</option>
                    <option value="needs_edit">تحتاج تعديل</option>
                    <option value="rejected">مرفوضة</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="admin-reg-note"
                    className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                  >
                    ملاحظة المراجعة (اختياري)
                  </label>
                  <input
                    id="admin-reg-note"
                    type="text"
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="ملاحظة إدارية أو توجيه..."
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#131E32] dark:text-white"
                  />
                </div>
              </div>
            )}

            <RegistrationFormSheet
              state={state}
              leaderTeamId={selectedReg.teamId}
              value={draft}
              onChange={setDraft}
              readOnly={!editMode}
              lockRowOneCode={false}
              status={editMode ? draftStatus : selectedReg.status}
              approvedAt={selectedReg.approvedAt}
              doctorSignatureName={selectedReg.doctorSignatureName}
              reviewerName={selectedReg.reviewerName}
            />

            {formError && (
              <p role="alert" className="no-print text-xs font-bold text-[#C8372D] dark:text-red-300">
                {formError}
              </p>
            )}

            {editMode && (
              <div className="no-print flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openRegistration(selectedReg, false)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-5 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حفظ التعديلات في السجل</span>
                </button>
              </div>
            )}
          </form>
        </section>
      )}
    </div>
  );
}
