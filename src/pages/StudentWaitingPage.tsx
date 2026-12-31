import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Eye,
  Hourglass,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { StudentWaitingStatus } from '../data/projectStore';

const STATUS_PRESENTATION: Record<
  Exclude<StudentWaitingStatus, 'approved'>,
  {
    title: string;
    badgeLabel: string;
    containerClass: string;
    iconBgClass: string;
    labelColorClass: string;
    icon: typeof Clock;
  }
> = {
  not_registered: {
    title: 'بانتظار تسجيل الفريق',
    badgeLabel: 'الحساب غير مسجل في فريق',
    containerClass:
      'border-[#DDE4EF] bg-[#F3F6FB] dark:border-[#313D45] dark:bg-[#2A3942]',
    iconBgClass: 'bg-[#1F5FAE]/12 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]',
    labelColorClass: 'text-[#1F5FAE] dark:text-[#60A5FA]',
    icon: Hourglass,
  },
  pending: {
    title: 'قيد مراجعة الدكتور المشرف',
    badgeLabel: 'بانتظار اعتماد الاستمارة',
    containerClass:
      'border-[#F5A623]/40 bg-[#F5A623]/10 dark:border-amber-500/30 dark:bg-amber-950/35',
    iconBgClass: 'bg-[#F5A623]/20 text-[#A86A00] dark:bg-[#F5A623]/25 dark:text-[#FBBF24]',
    labelColorClass: 'text-[#A86A00] dark:text-[#FBBF24]',
    icon: Clock,
  },
  needs_edit: {
    title: 'استمارة الفريق تحتاج تعديلاً',
    badgeLabel: 'مطلوب تعديل من قائد الفريق',
    containerClass:
      'border-[#F5A623]/50 bg-[#F5A623]/12 dark:border-amber-500/40 dark:bg-amber-950/45',
    iconBgClass: 'bg-[#F5A623]/20 text-[#A86A00] dark:bg-[#F5A623]/25 dark:text-[#FBBF24]',
    labelColorClass: 'text-[#A86A00] dark:text-[#FBBF24]',
    icon: AlertTriangle,
  },
  rejected: {
    title: 'تم رفض استمارة الفريق',
    badgeLabel: 'يتطلب التواصل مع القائد أو الدكتور',
    containerClass:
      'border-[#C8372D]/35 bg-[#C8372D]/8 dark:border-red-500/35 dark:bg-red-950/35',
    iconBgClass: 'bg-[#C8372D]/15 text-[#C8372D] dark:bg-red-900/40 dark:text-red-300',
    labelColorClass: 'text-[#C8372D] dark:text-red-300',
    icon: XCircle,
  },
};

export function StudentWaitingPage() {
  const {
    state,
    effectiveUser,
    studentWaitingInfo,
    refreshStudentStatus,
    logout,
    theme,
    toggleTheme,
    toast,
    dismissToast,
    isPreviewMode,
    stopPreview,
  } = useStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!effectiveUser) return null;

  const statusKey: Exclude<StudentWaitingStatus, 'approved'> =
    studentWaitingInfo.status === 'approved' ? 'pending' : studentWaitingInfo.status;
  const meta = STATUS_PRESENTATION[statusKey];
  const StatusIcon = meta.icon;

  const teamReg = effectiveUser.teamId
    ? state.registrations.find((r) => r.teamId === effectiveUser.teamId)
    : undefined;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshStudentStatus();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div
      data-testid="student-waiting-page"
      className="flex min-h-screen flex-col items-center justify-center bg-[#F3F6FB] px-4 py-8 text-[#14233A] dark:bg-[#111B21] dark:text-[#E9EDEF]"
    >
      {isPreviewMode && (
        <div
          role="region"
          aria-label="شريط وضع المعاينة"
          className="mb-4 flex w-full max-w-xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/15 px-4 py-3 text-xs font-bold text-[#14233A] dark:bg-[#F5A623]/20 dark:text-amber-100"
        >
          <span className="flex items-center gap-2">
            <Eye className="h-4 w-4 shrink-0 text-[#A86A00] dark:text-[#FBBF24]" aria-hidden="true" />
            <span>وضع معاينة بوابة الطالب — الحساب غير مفعل حالياً</span>
          </span>
          <button
            type="button"
            onClick={stopPreview}
            className="whitespace-nowrap rounded-lg bg-[#14233A] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1F5FAE] dark:bg-[#1F5FAE]"
          >
            العودة لبوابة السوبر أدمن
          </button>
        </div>
      )}

      <main className="w-full max-w-xl rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#313D45] dark:bg-[#202C33]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#5D6B82] dark:text-slate-300">
            <span className="truncate font-bold text-[#14233A] dark:text-white">
              {effectiveUser.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">كود: {effectiveUser.code}</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DDE4EF] text-[#5D6B82] transition-colors hover:bg-[#F3F6FB] hover:text-[#14233A] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#313D45] dark:text-slate-300 dark:hover:bg-[#374248]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Institute Logo on White Background */}
        <div className="mt-6 flex justify-center">
          <div className="rounded-xl border border-[#DDE4EF]/70 bg-white px-5 py-2.5 shadow-xs">
            <img
              src="/assets/egi-logo.png"
              alt="شعار معهد الجزيرة العالي - ELgazeera Institute"
              className="h-16 w-auto object-contain sm:h-20"
            />
          </div>
        </div>

        <h1 className="mt-5 text-center text-xl font-extrabold text-[#14233A] sm:text-2xl dark:text-white">
          بوابة الطالب — معهد الجزيرة العالي
        </h1>
        <p className="mt-1 text-center text-xs text-[#5D6B82] dark:text-slate-400">
          تفعيل بوابة الطالب مرتبط بإرسال استمارة المشروع واعتمادها من الدكتور المشرف
        </p>

        {/* Status Card */}
        <section
          aria-label="حالة تفعيل حساب الطالب"
          data-testid="student-waiting-status-box"
          className={`mt-6 rounded-xl border p-5 ${meta.containerClass}`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.iconBgClass}`}
            >
              <StatusIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-extrabold ${meta.labelColorClass}`}>
                {meta.badgeLabel}
              </p>
              <h2 className="mt-0.5 text-base font-extrabold text-[#14233A] dark:text-white">
                {meta.title}
              </h2>
              <p
                data-testid="student-waiting-message"
                className="mt-2 text-sm font-semibold leading-relaxed text-[#14233A] dark:text-slate-100"
              >
                {studentWaitingInfo.message}
              </p>

              {teamReg?.reviewNote && (statusKey === 'needs_edit' || statusKey === 'rejected') && (
                <p className="mt-3 border-t border-current/15 pt-2.5 text-xs font-semibold text-[#5D6B82] dark:text-slate-300">
                  ملاحظة المشرف: {teamReg.reviewNote}
                </p>
              )}
            </div>
          </div>
        </section>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-bold ${
              toast.type === 'success'
                ? 'border-[#1D8A5A]/30 bg-[#1D8A5A]/10 text-[#1D8A5A] dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                : toast.type === 'error'
                ? 'border-[#C8372D]/30 bg-[#C8372D]/10 text-[#C8372D] dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300'
                : 'border-[#1F5FAE]/30 bg-[#1F5FAE]/10 text-[#1F5FAE] dark:border-[#60A5FA]/30 dark:bg-[#1F5FAE]/20 dark:text-[#93C5FD]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="إغلاق الرسالة"
              className="shrink-0 underline underline-offset-2"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleRefresh}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#1F5FAE] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>تحديث الحالة</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#DDE4EF] bg-white px-5 py-2.5 text-sm font-bold text-[#C8372D] transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </main>

      <footer className="mt-5 text-center text-xs text-[#5D6B82] dark:text-slate-400">
        معهد الجزيرة العالي — نظام إدارة ومتابعة مشاريع التخرج
      </footer>
    </div>
  );
}
