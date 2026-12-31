import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Printer, Send } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  RegistrationFormSheet,
  RegistrationFormValue,
  RegistrationRowErrors,
} from '../components/RegistrationFormSheet';
import { useStore } from '../context/StoreContext';
import {
  MAX_TEAM_STUDENTS,
  SPECIALIZATION_OPTIONS,
  checkDuplicateProjectName,
  createEmptyRegistrationRows,
  getTeamById,
  getTodayIsoDate,
  lookupStudentForRegistration,
  normalizeDigits,
  validateEgyptianMobile,
} from '../data/projectStore';

export function RegistrationPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    can,
    isPreviewMode,
    needsRegistration,
    submitRegistration,
  } = useStore();

  const team = getTeamById(state, effectiveUser?.teamId ?? activeTeamId);
  const existingRegistration = useMemo(() => {
    if (!effectiveUser) return undefined;
    return state.registrations.find(
      (r) => r.teamId === (effectiveUser.teamId ?? activeTeamId)
    );
  }, [state.registrations, effectiveUser, activeTeamId]);

  const doctorUsers = useMemo(
    () => state.users.filter((u) => u.role === 'doctor'),
    [state.users]
  );

  const buildInitialFormValue = (): RegistrationFormValue => {
    const fallbackDoc1 =
      (team?.doctorId ? doctorUsers.find((u) => u.id === team.doctorId) : undefined) ??
      doctorUsers[0];
    const doc1 = existingRegistration?.doctor1Id
      ? doctorUsers.find((u) => u.id === existingRegistration.doctor1Id) ?? fallbackDoc1
      : fallbackDoc1;
    const doc2IdSource =
      existingRegistration?.doctor2Id ??
      existingRegistration?.assistantDoctorId ??
      team?.secondDoctorId;
    const fallbackDoc2 =
      (doc2IdSource ? doctorUsers.find((u) => u.id === doc2IdSource) : undefined) ??
      doctorUsers.find((u) => u.id !== doc1?.id);
    const doc2 = fallbackDoc2 && fallbackDoc2.id !== doc1?.id ? fallbackDoc2 : undefined;

    if (existingRegistration) {
      return {
        coordinatorName: doc1?.name ?? existingRegistration.coordinatorName,
        projectName: existingRegistration.projectName,
        specialization: existingRegistration.specialization,
        projectNumber: existingRegistration.projectNumber,
        students: existingRegistration.students,
        doctor1Id: doc1?.id,
        assistantDoctorId: doc2?.id,
        assistantDoctorName: doc2?.name,
      };
    }
    return {
      coordinatorName: doc1?.name ?? '',
      projectName: team?.title ?? '',
      specialization: SPECIALIZATION_OPTIONS[0],
      projectNumber: '',
      students: createEmptyRegistrationRows(effectiveUser),
      doctor1Id: doc1?.id,
      assistantDoctorId: doc2?.id,
      assistantDoctorName: doc2?.name,
    };
  };

  const [formValue, setFormValue] = useState<RegistrationFormValue>(() =>
    buildInitialFormValue()
  );

  // Sync if existingRegistration updates (e.g., doctor approved or requested edit)
  useEffect(() => {
    setFormValue(buildInitialFormValue());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingRegistration, effectiveUser?.id, team?.id, doctorUsers]);

  const [coordinatorErr, setCoordinatorErr] = useState<string | undefined>();
  const [assistantDoctorErr, setAssistantDoctorErr] = useState<string | undefined>();
  const [projectNameErr, setProjectNameErr] = useState<string | undefined>();
  const [rowErrors, setRowErrors] = useState<Record<number, RegistrationRowErrors>>({});
  const [summaryError, setSummaryError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const errorBannerRef = useRef<HTMLDivElement>(null);

  const projectNameWarning = useMemo(
    () => checkDuplicateProjectName(state, formValue.projectName, effectiveUser?.teamId),
    [state, formValue.projectName, effectiveUser?.teamId]
  );

  if (!effectiveUser || !can('registration.submit')) return null;

  const isLockedReadOnly =
    isPreviewMode ||
    Boolean(
      existingRegistration &&
        (existingRegistration.status === 'pending' ||
          existingRegistration.status === 'approved')
    );

  const hasBlockingRowError = Object.values(rowErrors).some(
    (err) => Boolean(err?.code || err?.phone)
  );

  const validateBeforeConfirm = (): boolean => {
    let nextCoordErr: string | undefined;
    let nextAssistErr: string | undefined;
    let nextProjErr: string | undefined;
    const nextRowErrors: Record<number, RegistrationRowErrors> = {};
    let firstErrorMessage = '';
    let firstErrorId = '';

    if (!formValue.doctor1Id) {
      nextCoordErr = 'يرجى اختيار الدكتور الأول (المنسق).';
      firstErrorMessage ||= nextCoordErr;
      firstErrorId ||= 'reg-coordinator-name';
    }
    if (!formValue.assistantDoctorId || formValue.assistantDoctorId === formValue.doctor1Id) {
      nextAssistErr = 'يرجى اختيار دكتور ثانٍ (المراجع) مختلف عن الدكتور الأول.';
      firstErrorMessage ||= nextAssistErr;
      firstErrorId ||= 'reg-assistant-doctor';
    }
    if (!formValue.projectName.trim()) {
      nextProjErr = 'يرجى إدخال اسم المشروع.';
      firstErrorMessage ||= nextProjErr;
      firstErrorId ||= 'reg-project-name';
    }

    const allCodes = formValue.students.map((r, idx) =>
      idx === 0 ? effectiveUser.code : r.studentCode
    );
    const seenPhones = new Set<string>();
    let validCount = 0;

    for (let idx = 0; idx < MAX_TEAM_STUDENTS; idx++) {
      const row = formValue.students[idx];
      if (!row) continue;
      const isRowOne = idx === 0;
      const codeVal = normalizeDigits(isRowOne ? effectiveUser.code : row.studentCode).trim();
      const phoneVal = row.phone.trim();

      if (!isRowOne && !codeVal && !phoneVal) {
        continue;
      }

      const rErr: RegistrationRowErrors = {};
      if (!codeVal) {
        rErr.code = 'يرجى إدخال كود الطالب.';
        firstErrorMessage ||= `الصف رقم ${idx + 1}: يرجى إدخال كود الطالب.`;
      } else {
        const lookup = lookupStudentForRegistration(
          state,
          codeVal,
          effectiveUser.teamId,
          allCodes,
          idx
        );
        if (!lookup.ok || !lookup.user) {
          rErr.code = lookup.error || 'الكود غير مسجل';
          firstErrorMessage ||= `الصف رقم ${idx + 1}: ${rErr.code}`;
        }
      }

      const phoneCheck = validateEgyptianMobile(phoneVal);
      if (!phoneCheck.valid) {
        rErr.phone = phoneCheck.error;
        firstErrorMessage ||= `الصف رقم ${idx + 1}: ${phoneCheck.error}`;
      } else if (seenPhones.has(phoneCheck.normalized)) {
        rErr.phone = 'رقم التليفون مكرر في هذه الاستمارة';
        firstErrorMessage ||= `الصف رقم ${idx + 1}: رقم التليفون مكرر في هذه الاستمارة`;
      } else {
        seenPhones.add(phoneCheck.normalized);
      }

      if (rErr.code || rErr.phone) {
        nextRowErrors[idx] = rErr;
      } else {
        validCount++;
      }
    }

    if (!firstErrorMessage && validCount < 2) {
      firstErrorMessage =
        'يجب تسجيل طالبين على الأقل (قائد الفريق وطالب واحد على الأقل) قبل إرسال الاستمارة.';
    }

    setCoordinatorErr(nextCoordErr);
    setAssistantDoctorErr(nextAssistErr);
    setProjectNameErr(nextProjErr);
    setRowErrors(nextRowErrors);
    setSummaryError(firstErrorMessage);

    if (firstErrorMessage) {
      window.setTimeout(() => {
        if (firstErrorId) {
          const el = document.getElementById(firstErrorId);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el?.focus();
        } else {
          errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 20);
      return false;
    }

    return true;
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedReadOnly) return;
    if (validateBeforeConfirm()) {
      setConfirmOpen(true);
    }
  };

  const handleConfirmSubmit = () => {
    setConfirmOpen(false);
    const today = getTodayIsoDate();
    const res = submitRegistration({
      coordinatorName: formValue.coordinatorName,
      projectName: formValue.projectName,
      specialization: formValue.specialization,
      doctor1Id: formValue.doctor1Id,
      assistantDoctorId: formValue.assistantDoctorId,
      assistantDoctorName: formValue.assistantDoctorName,
      students: formValue.students.map((r, idx) =>
        idx === 0
          ? {
              ...r,
              userId: effectiveUser.id,
              studentCode: effectiveUser.code,
              studentName: effectiveUser.name,
              registrationDate: r.registrationDate || today,
            }
          : r
      ),
    });
    if (!res.ok) {
      if (res.failingRows) {
        setRowErrors(res.failingRows);
      }
      if (res.error) {
        setSummaryError(res.error);
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      setSummaryError('');
      setRowErrors({});
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title & Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            <FileText className="h-6 w-6 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>استمارة تسجيل بحث التخرج</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            النموذج الرسمي لتسجيل مشروع التخرج وأسماء طلاب الفريق في معهد الجزيرة العالي.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DDE4EF] bg-white px-4 py-2.5 text-xs font-bold text-[#14233A] shadow-xs transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#313D45] dark:bg-[#202C33] dark:text-slate-200"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>طباعة / تصدير PDF</span>
        </button>
      </div>

      {/* Onboarding / Status Notices */}
      {needsRegistration && (
        <div
          role="region"
          aria-label="تنبيه إكمال الاستمارة"
          className="no-print flex items-center gap-3 rounded-xl border border-[#F5A623]/50 bg-[#F5A623]/12 px-4 py-3 text-sm font-bold text-[#A86A00] dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>أكمل استمارة تسجيل بحث التخرج للبدء وتفعيل باقي صفحات بوابة قائد الفريق.</span>
        </div>
      )}

      {existingRegistration?.status === 'needs_edit' && (
        <div
          role="alert"
          className="no-print rounded-xl border border-[#F5A623]/60 bg-[#F5A623]/15 p-4 text-sm text-[#14233A] dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="font-extrabold text-[#A86A00] dark:text-amber-300">
            طلب المشرف تعديل الاستمارة:
          </p>
          <p className="mt-1 text-xs font-semibold">
            {existingRegistration.reviewNote || 'يرجى مراجعة البيانات وإعادة إرسال الاستمارة.'}
          </p>
        </div>
      )}

      {existingRegistration?.status === 'approved' && (
        <div
          role="status"
          className="no-print flex items-center gap-2.5 rounded-xl border border-[#1D8A5A]/30 bg-[#1D8A5A]/10 px-4 py-3 text-xs font-bold text-[#1D8A5A] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            تم اعتماد الاستمارة رسمياً بتوقيع المنسق ({existingRegistration.doctorSignatureName})
            والمراجع ({existingRegistration.reviewerName}) بتاريخ {existingRegistration.approvedAt}.
            يمكنك طباعتها أو تصديرها PDF.
          </span>
        </div>
      )}

      {existingRegistration?.status === 'pending' &&
        (existingRegistration.doctorSignatureName || existingRegistration.reviewerName) && (
          <div
            role="status"
            className="no-print rounded-xl border border-[#1F5FAE]/30 bg-[#1F5FAE]/10 px-4 py-3 text-xs font-bold text-[#1F5FAE] dark:border-blue-500/30 dark:bg-blue-950/40 dark:text-blue-300"
          >
            {existingRegistration.doctorSignatureName
              ? `وقّع المنسق (${existingRegistration.doctorSignatureName}). `
              : ''}
            {existingRegistration.reviewerName
              ? `وقّع المراجع (${existingRegistration.reviewerName}). `
              : ''}
            الاستمارة بانتظار استكمال موافقة الدكتورين للاعتماد النهائي.
          </div>
        )}

      {summaryError && (
        <div
          ref={errorBannerRef}
          role="alert"
          className="no-print flex items-center gap-2.5 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 px-4 py-3 text-xs font-bold text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{summaryError}</span>
        </div>
      )}

      <form onSubmit={handleRequestSubmit} noValidate className="space-y-5">
        <RegistrationFormSheet
          state={state}
          leaderTeamId={effectiveUser.teamId}
          value={formValue}
          onChange={(next) => {
            setFormValue(next);
            if (coordinatorErr && next.doctor1Id) setCoordinatorErr(undefined);
            if (
              assistantDoctorErr &&
              next.assistantDoctorId &&
              next.assistantDoctorId !== next.doctor1Id
            ) {
              setAssistantDoctorErr(undefined);
            }
            if (projectNameErr && next.projectName.trim()) setProjectNameErr(undefined);
          }}
          readOnly={isLockedReadOnly}
          lockRowOneCode
          status={existingRegistration?.status}
          approvedAt={existingRegistration?.approvedAt}
          doctorSignatureName={existingRegistration?.doctorSignatureName}
          reviewerName={existingRegistration?.reviewerName}
          projectNameWarning={projectNameWarning}
          fieldErrors={{
            coordinatorName: coordinatorErr,
            assistantDoctorName: assistantDoctorErr,
            projectName: projectNameErr,
            rows: rowErrors,
          }}
          onRowErrorsChange={setRowErrors}
        />

        {!isLockedReadOnly && (
          <div className="no-print flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={hasBlockingRowError}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-6 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {existingRegistration?.status === 'needs_edit' ||
                existingRegistration?.status === 'rejected'
                  ? 'إعادة إرسال الاستمارة'
                  : 'إرسال الاستمارة'}
              </span>
            </button>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={confirmOpen}
        title="تأكيد إرسال استمارة تسجيل بحث التخرج"
        message={`سيتم إرسال استمارة مشروع "${formValue.projectName}" إلى الدكتورين المختارين للموافقة الثنائية والاعتماد، وإضافة جميع الطلاب المسجلين إلى فريق المشروع ومجموعة المحادثة. هل تريد المتابعة؟`}
        confirmLabel="تأكيد الإرسال"
        variant="primary"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
