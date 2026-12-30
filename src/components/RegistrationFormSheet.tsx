import React, { useRef } from 'react';
import {
  AppState,
  MAX_TEAM_STUDENTS,
  RegistrationStatus,
  RegistrationStudentRow,
  SPECIALIZATION_OPTIONS,
  SpecializationType,
  lookupStudentForRegistration,
  normalizeDigits,
  validateEgyptianMobile,
} from '../data/projectStore';

export const REGISTRATION_STATUS_META: Record<
  RegistrationStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'بانتظار الاعتماد',
    className: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300',
  },
  approved: {
    label: 'معتمدة',
    className: 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  needs_edit: {
    label: 'تحتاج تعديل',
    className: 'bg-[#F5A623]/20 text-[#A86A00] dark:bg-amber-950/70 dark:text-amber-200',
  },
  rejected: {
    label: 'مرفوضة',
    className: 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300',
  },
};

export interface RegistrationRowErrors {
  code?: string;
  phone?: string;
  date?: string;
}

export interface RegistrationFormValue {
  coordinatorName: string;
  projectName: string;
  specialization: SpecializationType;
  projectNumber: string;
  students: RegistrationStudentRow[];
  doctor1Id?: string | null;
  assistantDoctorId?: string;
  assistantDoctorName?: string;
}

interface RegistrationFormSheetProps {
  state: AppState;
  leaderTeamId: string | null;
  value: RegistrationFormValue;
  onChange?: (next: RegistrationFormValue) => void;
  readOnly?: boolean;
  lockRowOneCode?: boolean;
  status?: RegistrationStatus;
  approvedAt?: string;
  doctorSignatureName?: string;
  reviewerName?: string;
  projectNameWarning?: string | null;
  fieldErrors?: {
    coordinatorName?: string;
    assistantDoctorName?: string;
    projectName?: string;
    specialization?: string;
    rows?: Record<number, RegistrationRowErrors>;
  };
  onRowErrorsChange?: (
    updater: (
      prev: Record<number, RegistrationRowErrors>
    ) => Record<number, RegistrationRowErrors>
  ) => void;
}

export function RegistrationFormSheet({
  state,
  leaderTeamId,
  value,
  onChange,
  readOnly = false,
  lockRowOneCode = true,
  status,
  approvedAt,
  doctorSignatureName,
  reviewerName,
  projectNameWarning,
  fieldErrors,
  onRowErrorsChange,
}: RegistrationFormSheetProps) {
  const codeInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const phoneInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const doctorUsers = state.users.filter((u) => u.role === 'doctor');
  const selectedDoctor1Id =
    value.doctor1Id ??
    doctorUsers.find((u) => u.name.trim() === value.coordinatorName.trim())?.id ??
    '';
  const selectedDoctor2Id =
    value.assistantDoctorId ??
    doctorUsers.find(
      (u) =>
        u.id !== selectedDoctor1Id &&
        u.name.trim() === (value.assistantDoctorName ?? '').trim()
    )?.id ??
    '';

  const filledStudentsCount = value.students.filter((r, idx) => {
    if (idx === 0 && (r.studentCode.trim() || r.userId)) return true;
    return Boolean(r.studentCode.trim() || r.userId);
  }).length;

  const updateField = <K extends keyof RegistrationFormValue>(
    key: K,
    val: RegistrationFormValue[K]
  ) => {
    if (readOnly || !onChange) return;
    onChange({ ...value, [key]: val });
  };

  const updateRow = (index: number, patch: Partial<RegistrationStudentRow>) => {
    if (readOnly || !onChange) return;
    const nextRows = value.students.map((row, i) =>
      i === index ? { ...row, ...patch } : row
    );
    onChange({ ...value, students: nextRows });
  };

  const handleCodeBlur = (index: number) => {
    if (readOnly || !onChange) return;
    const row = value.students[index];
    if (!row) return;

    const trimmed = normalizeDigits(row.studentCode).trim();
    if (!trimmed) {
      updateRow(index, {
        studentCode: '',
        userId: null,
        studentName: '',
        registrationDate: row.phone.trim() ? row.registrationDate : '',
      });
      onRowErrorsChange?.((prev) => {
        const next = { ...prev };
        if (next[index]) {
          next[index] = { ...next[index], code: undefined };
        }
        return next;
      });
      return;
    }

    const allCodes = value.students.map((r) => r.studentCode);
    const lookup = lookupStudentForRegistration(
      state,
      trimmed,
      leaderTeamId,
      allCodes,
      index
    );

    if (!lookup.ok || !lookup.user) {
      updateRow(index, {
        studentCode: lookup.normalizedCode,
        userId: null,
        studentName: lookup.user?.name ?? '',
      });
      onRowErrorsChange?.((prev) => ({
        ...prev,
        [index]: { ...prev[index], code: lookup.error || 'الكود غير مسجل' },
      }));
      return;
    }

    updateRow(index, {
      studentCode: lookup.user.code,
      userId: lookup.user.id,
      studentName: lookup.user.name,
      registrationDate: row.registrationDate.trim() || todayIso,
    });
    onRowErrorsChange?.((prev) => ({
      ...prev,
      [index]: { ...prev[index], code: undefined },
    }));
  };

  const handlePhoneBlur = (index: number) => {
    if (readOnly || !onChange) return;
    const row = value.students[index];
    if (!row) return;
    const hasCode = Boolean(row.studentCode.trim());
    const hasPhone = Boolean(row.phone.trim());
    if (!hasCode && !hasPhone) {
      onRowErrorsChange?.((prev) => ({
        ...prev,
        [index]: { ...prev[index], phone: undefined },
      }));
      return;
    }
    const phoneCheck = validateEgyptianMobile(row.phone);
    if (!phoneCheck.valid) {
      onRowErrorsChange?.((prev) => ({
        ...prev,
        [index]: { ...prev[index], phone: phoneCheck.error },
      }));
      return;
    }
    const isDupPhone = value.students.some((other, otherIdx) => {
      if (otherIdx === index || !other.phone.trim()) return false;
      const otherCheck = validateEgyptianMobile(other.phone);
      return otherCheck.valid && otherCheck.normalized === phoneCheck.normalized;
    });
    updateRow(index, { phone: phoneCheck.normalized });
    onRowErrorsChange?.((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        phone: isDupPhone ? 'رقم التليفون مكرر في هذه الاستمارة' : undefined,
      },
    }));
  };

  const handleClearRow = (index: number) => {
    if (readOnly || !onChange || index === 0) return;
    updateRow(index, {
      userId: null,
      studentCode: '',
      studentName: '',
      phone: '',
      registrationDate: '',
    });
    onRowErrorsChange?.((prev) => {
      const next = { ...prev };
      delete next[index];
      return next;
    });
  };

  const handleTableEnter = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const nextRow = rowIndex + 1;
    if (nextRow < MAX_TEAM_STUDENTS) {
      const targetCode = codeInputsRef.current[nextRow];
      if (targetCode && !targetCode.readOnly && !targetCode.disabled) {
        targetCode.focus();
      } else {
        phoneInputsRef.current[nextRow]?.focus();
      }
    }
  };

  const statusBadge = status ? REGISTRATION_STATUS_META[status] : null;
  const isApproved = status === 'approved';

  return (
    <div
      dir="rtl"
      className="print-sheet rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs sm:p-8 dark:border-[#24344D] dark:bg-[#131E32]"
    >
      {/* Official Centered Paper Header */}
      <div className="relative border-b-2 border-[#1F5FAE]/30 pb-5 text-center dark:border-[#60A5FA]/30">
        {statusBadge && (
          <div className="mb-3 flex justify-center sm:absolute sm:top-0 sm:left-0 sm:mb-0">
            <span
              data-testid="registration-status-badge"
              className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-extrabold ${statusBadge.className}`}
            >
              {statusBadge.label}
            </span>
          </div>
        )}

        <div className="mx-auto inline-flex items-center justify-center rounded-xl bg-white px-3 py-1.5 shadow-2xs">
          <img
            src="/assets/egi-logo.png"
            alt="شعار معهد الجزيرة العالي - ELgazeera Institute"
            className="h-14 w-auto object-contain"
          />
        </div>

        <p className="mt-2 text-xs font-bold text-[#5D6B82] dark:text-slate-300">
          وزارة التعليم العالي
        </p>
        <p className="mt-0.5 text-sm font-extrabold text-[#14233A] dark:text-white">
          معهد الجزيرة العالي للحاسب الآلي ونظم المعلومات الادارية
        </p>
        <h2 className="mt-2 inline-block border-b-2 border-[#F5A623] pb-1 text-xl font-extrabold text-[#1F5FAE] dark:text-[#60A5FA]">
          استمارة تسجيل بحث التخرج
        </h2>
      </div>

      {/* Section 1: Project Details (بيانات المشروع) */}
      <section aria-label="بيانات المشروع" className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#14233A] dark:text-white">
            بيانات المشروع
          </h3>
          <span className="text-[11px] font-semibold text-[#5D6B82] dark:text-slate-400">
            الحقول المطلوبة مميزة بعلامة (*)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 sm:grid-cols-2 dark:border-[#24344D] dark:bg-[#0F1829]">
          {/* الدكتور الأول (المنسق) */}
          <div>
            <label
              htmlFor="reg-coordinator-name"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              الدكتور الأول (المنسق) *
            </label>
            <select
              id="reg-coordinator-name"
              disabled={readOnly}
              value={selectedDoctor1Id}
              onChange={(e) => {
                if (readOnly || !onChange) return;
                const doc = doctorUsers.find((u) => u.id === e.target.value);
                if (!doc) {
                  onChange({ ...value, doctor1Id: undefined, coordinatorName: '' });
                  return;
                }
                onChange({
                  ...value,
                  doctor1Id: doc.id,
                  coordinatorName: doc.name,
                  ...(value.assistantDoctorId === doc.id
                    ? { assistantDoctorId: undefined, assistantDoctorName: undefined }
                    : {}),
                });
              }}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:bg-[#F3F6FB] dark:bg-[#131E32] dark:text-white dark:disabled:bg-[#0B1220] ${
                fieldErrors?.coordinatorName
                  ? 'border-[#C8372D] dark:border-red-400'
                  : 'border-[#DDE4EF] dark:border-[#24344D]'
              }`}
            >
              <option value="">اختر الدكتور الأول...</option>
              {doctorUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {fieldErrors?.coordinatorName && (
              <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                {fieldErrors.coordinatorName}
              </p>
            )}
          </div>

          {/* رقم المشروع (read-only) */}
          <div>
            <label
              htmlFor="reg-project-number"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              رقم المشروع
            </label>
            <input
              id="reg-project-number"
              type="text"
              readOnly
              tabIndex={-1}
              dir={value.projectNumber ? 'ltr' : 'rtl'}
              value={value.projectNumber || 'يتولد تلقائياً عند الإرسال (PRJ-2026-...)'}
              className="font-code w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3.5 py-2.5 text-right text-sm font-bold text-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0B1220] dark:text-[#60A5FA]"
            />
          </div>

          {/* اسم المشروع */}
          <div className="sm:col-span-2">
            <label
              htmlFor="reg-project-name"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              اسم المشروع *
            </label>
            <input
              id="reg-project-name"
              type="text"
              readOnly={readOnly}
              value={value.projectName}
              onChange={(e) => updateField('projectName', e.target.value)}
              placeholder="أدخل اسم مشروع التخرج كاملاً..."
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none read-only:bg-[#F3F6FB] dark:bg-[#131E32] dark:text-white dark:read-only:bg-[#0B1220] ${
                fieldErrors?.projectName
                  ? 'border-[#C8372D] dark:border-red-400'
                  : 'border-[#DDE4EF] dark:border-[#24344D]'
              }`}
            />
            {fieldErrors?.projectName && (
              <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                {fieldErrors.projectName}
              </p>
            )}
            {!fieldErrors?.projectName && projectNameWarning && (
              <p
                role="status"
                data-testid="duplicate-project-name-warning"
                className="mt-1 text-xs font-bold text-[#A86A00] dark:text-amber-300"
              >
                {projectNameWarning}
              </p>
            )}
          </div>

          {/* التخصص */}
          <div>
            <label
              htmlFor="reg-specialization"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              التخصص *
            </label>
            <select
              id="reg-specialization"
              disabled={readOnly}
              value={value.specialization}
              onChange={(e) =>
                updateField('specialization', e.target.value as SpecializationType)
              }
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:bg-[#F3F6FB] dark:bg-[#131E32] dark:text-white dark:disabled:bg-[#0B1220] ${
                fieldErrors?.specialization
                  ? 'border-[#C8372D] dark:border-red-400'
                  : 'border-[#DDE4EF] dark:border-[#24344D]'
              }`}
            >
              {SPECIALIZATION_OPTIONS.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
            {fieldErrors?.specialization && (
              <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                {fieldErrors.specialization}
              </p>
            )}
          </div>

          {/* الدكتور الثاني (المراجع) */}
          <div>
            <label
              htmlFor="reg-assistant-doctor"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              الدكتور الثاني (المراجع) *
            </label>
            <select
              id="reg-assistant-doctor"
              disabled={readOnly}
              value={selectedDoctor2Id}
              onChange={(e) => {
                if (readOnly || !onChange) return;
                const doc = doctorUsers.find((u) => u.id === e.target.value);
                onChange({
                  ...value,
                  assistantDoctorId: doc?.id,
                  assistantDoctorName: doc?.name,
                });
              }}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:bg-[#F3F6FB] dark:bg-[#131E32] dark:text-white dark:disabled:bg-[#0B1220] ${
                fieldErrors?.assistantDoctorName
                  ? 'border-[#C8372D] dark:border-red-400'
                  : 'border-[#DDE4EF] dark:border-[#24344D]'
              }`}
            >
              <option value="">اختر الدكتور الثاني...</option>
              {doctorUsers
                .filter((u) => u.id !== selectedDoctor1Id)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
            {fieldErrors?.assistantDoctorName && (
              <p role="alert" className="mt-1 text-xs font-bold text-[#C8372D] dark:text-red-300">
                {fieldErrors.assistantDoctorName}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: Students Table (بيانات الطلاب - 12 rows) */}
      <section aria-label="بيانات الطلاب" className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              بيانات الطلاب
            </h3>
            <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
              أدخل كود الطالب (بالأرقام العربية أو الإنجليزية) ثم انتقل لملء الاسم تلقائياً. الحد الأدنى طالبين والحد الأقصى {MAX_TEAM_STUDENTS} طالباً.
            </p>
          </div>

          <span
            data-testid="registration-student-counter"
            className="tabular-nums rounded-xl bg-[#1F5FAE]/10 px-3 py-1.5 text-xs font-extrabold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]"
          >
            عدد الطلاب: {filledStudentsCount} من {MAX_TEAM_STUDENTS}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#DDE4EF] dark:border-[#24344D]">
          <table className="w-full min-w-[760px] border-collapse text-right text-xs">
            <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] font-extrabold text-[#14233A] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200">
              <tr>
                <th className="w-12 border-l border-[#DDE4EF] px-2.5 py-3 text-center dark:border-[#24344D]">
                  م
                </th>
                <th className="w-40 border-l border-[#DDE4EF] px-3 py-3 dark:border-[#24344D]">
                  كود الطالب
                </th>
                <th className="min-w-[200px] border-l border-[#DDE4EF] px-3 py-3 dark:border-[#24344D]">
                  اسم الطالب
                </th>
                <th className="w-44 border-l border-[#DDE4EF] px-3 py-3 dark:border-[#24344D]">
                  رقم التليفون
                </th>
                <th className="w-40 px-3 py-3">تاريخ التسجيل</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
              {value.students.slice(0, MAX_TEAM_STUDENTS).map((row, idx) => {
                const rowErr = fieldErrors?.rows?.[idx];
                const isRowOneLocked = idx === 0 && lockRowOneCode;
                return (
                  <tr
                    key={row.rowNumber}
                    className={
                      idx === 0
                        ? 'bg-[#1F5FAE]/[0.03] dark:bg-[#1F5FAE]/10'
                        : 'hover:bg-[#F3F6FB]/40 dark:hover:bg-[#1B2A44]/30'
                    }
                  >
                    <td className="tabular-nums border-l border-[#DDE4EF] px-2.5 py-2 text-center font-extrabold text-[#14233A] dark:border-[#24344D] dark:text-white">
                      {row.rowNumber}
                    </td>

                    {/* كود الطالب */}
                    <td className="border-l border-[#DDE4EF] px-2 py-2 align-top dark:border-[#24344D]">
                      <input
                        ref={(el) => {
                          codeInputsRef.current[idx] = el;
                        }}
                        type="text"
                        dir="ltr"
                        readOnly={readOnly || isRowOneLocked}
                        tabIndex={readOnly || isRowOneLocked ? -1 : undefined}
                        aria-label={`كود الطالب صف ${row.rowNumber}`}
                        value={row.studentCode}
                        onChange={(e) => {
                          updateRow(idx, { studentCode: e.target.value });
                          if (rowErr?.code) {
                            onRowErrorsChange?.((prev) => ({
                              ...prev,
                              [idx]: { ...prev[idx], code: undefined },
                            }));
                          }
                        }}
                        onBlur={() => handleCodeBlur(idx)}
                        onKeyDown={(e) => handleTableEnter(e, idx)}
                        placeholder={idx === 0 ? '' : '202201xx'}
                        className={`font-code tabular-nums w-full rounded-lg border px-2.5 py-1.5 text-left text-xs focus:border-[#1F5FAE] focus:outline-none read-only:bg-[#F3F6FB] dark:bg-[#0F1829] dark:text-white dark:read-only:bg-[#0B1220] ${
                          rowErr?.code
                            ? 'border-[#C8372D] bg-red-50/40 dark:border-red-400'
                            : 'border-[#DDE4EF] bg-white dark:border-[#24344D]'
                        }`}
                      />
                      {rowErr?.code && (
                        <p
                          role="alert"
                          data-testid={`row-${row.rowNumber}-code-error`}
                          className="mt-1 text-[11px] font-bold text-[#C8372D] dark:text-red-300"
                        >
                          {rowErr.code}
                        </p>
                      )}
                    </td>

                    {/* اسم الطالب (read-only) */}
                    <td className="border-l border-[#DDE4EF] px-2 py-2 align-top dark:border-[#24344D]">
                      <input
                        type="text"
                        readOnly
                        tabIndex={-1}
                        aria-label={`اسم الطالب صف ${row.rowNumber}`}
                        value={row.studentName}
                        placeholder="يمتلئ تلقائياً بالكود"
                        className="w-full rounded-lg border border-transparent bg-[#F3F6FB]/70 px-2.5 py-1.5 text-xs font-bold text-[#14233A] focus:outline-none dark:bg-[#0B1220]/70 dark:text-slate-100"
                      />
                      {idx === 0 && (
                        <span className="mt-0.5 inline-block text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                          قائد الفريق (صف إلزامي)
                        </span>
                      )}
                    </td>

                    {/* رقم التليفون */}
                    <td className="border-l border-[#DDE4EF] px-2 py-2 align-top dark:border-[#24344D]">
                      <input
                        ref={(el) => {
                          phoneInputsRef.current[idx] = el;
                        }}
                        type="tel"
                        dir="ltr"
                        readOnly={readOnly}
                        tabIndex={readOnly ? -1 : undefined}
                        aria-label={`رقم التليفون صف ${row.rowNumber}`}
                        value={row.phone}
                        onChange={(e) => {
                          updateRow(idx, { phone: e.target.value });
                          if (rowErr?.phone) {
                            onRowErrorsChange?.((prev) => ({
                              ...prev,
                              [idx]: { ...prev[idx], phone: undefined },
                            }));
                          }
                        }}
                        onBlur={() => handlePhoneBlur(idx)}
                        onKeyDown={(e) => handleTableEnter(e, idx)}
                        placeholder="010xxxxxxxx"
                        className={`font-code tabular-nums w-full rounded-lg border px-2.5 py-1.5 text-left text-xs focus:border-[#1F5FAE] focus:outline-none read-only:bg-[#F3F6FB] dark:bg-[#0F1829] dark:text-white dark:read-only:bg-[#0B1220] ${
                          rowErr?.phone
                            ? 'border-[#C8372D] bg-red-50/40 dark:border-red-400'
                            : 'border-[#DDE4EF] bg-white dark:border-[#24344D]'
                        }`}
                      />
                      {rowErr?.phone && (
                        <p
                          role="alert"
                          data-testid={`row-${row.rowNumber}-phone-error`}
                          className="mt-1 text-[11px] font-bold text-[#C8372D] dark:text-red-300"
                        >
                          {rowErr.phone}
                        </p>
                      )}
                    </td>

                    {/* تاريخ التسجيل */}
                    <td className="px-2 py-2 align-top">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="date"
                          dir="ltr"
                          readOnly={readOnly}
                          tabIndex={readOnly ? -1 : undefined}
                          aria-label={`تاريخ التسجيل صف ${row.rowNumber}`}
                          value={row.registrationDate}
                          onChange={(e) =>
                            updateRow(idx, { registrationDate: e.target.value })
                          }
                          onKeyDown={(e) => handleTableEnter(e, idx)}
                          className={`tabular-nums w-full rounded-lg border px-2 py-1.5 text-left text-xs focus:border-[#1F5FAE] focus:outline-none read-only:bg-[#F3F6FB] dark:bg-[#0F1829] dark:text-white dark:read-only:bg-[#0B1220] ${
                            rowErr?.date
                              ? 'border-[#C8372D] dark:border-red-400'
                              : 'border-[#DDE4EF] bg-white dark:border-[#24344D]'
                          }`}
                        />
                        {!readOnly && idx > 0 && (row.studentCode.trim() || row.phone.trim() || row.userId) && (
                          <button
                            type="button"
                            onClick={() => handleClearRow(idx)}
                            aria-label={`مسح صف ${row.rowNumber}`}
                            className="shrink-0 rounded-md px-1.5 py-1 text-[11px] font-bold text-[#C8372D] hover:bg-[#C8372D]/10 dark:text-red-300"
                          >
                            مسح
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Footer Signature Boxes */}
      <section
        aria-label="التوقيعات الرسمية"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <div className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 text-center dark:border-[#24344D] dark:bg-[#0F1829]">
          <p className="text-xs font-extrabold text-[#14233A] dark:text-white">
            توقيع المنسق
          </p>
          <div className="mt-3 min-h-[44px] border-t border-dashed border-[#DDE4EF] pt-2.5 dark:border-[#24344D]">
            {doctorSignatureName ? (
              <div>
                <p className="text-sm font-extrabold text-[#1D8A5A] dark:text-emerald-300">
                  {doctorSignatureName}
                </p>
                {isApproved && approvedAt ? (
                  <p className="tabular-nums mt-0.5 text-[11px] text-[#5D6B82] dark:text-slate-400">
                    تاريخ الاعتماد: {approvedAt}
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-[#5D6B82] dark:text-slate-400">
                    تم توقيع المنسق — بانتظار المراجع
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs font-semibold text-[#5D6B82] dark:text-slate-400">
                بانتظار التوقيع
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 text-center dark:border-[#24344D] dark:bg-[#0F1829]">
          <p className="text-xs font-extrabold text-[#14233A] dark:text-white">
            المراجع
          </p>
          <div className="mt-3 min-h-[44px] border-t border-dashed border-[#DDE4EF] pt-2.5 dark:border-[#24344D]">
            {reviewerName ? (
              <div>
                <p className="text-sm font-extrabold text-[#1D8A5A] dark:text-emerald-300">
                  {reviewerName}
                </p>
                {isApproved && approvedAt && (
                  <p className="tabular-nums mt-0.5 text-[11px] text-[#5D6B82] dark:text-slate-400">
                    تاريخ الاعتماد: {approvedAt}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs font-semibold text-[#5D6B82] dark:text-slate-400">
                بانتظار التوقيع
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
