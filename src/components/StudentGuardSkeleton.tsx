import React from 'react';

export function StudentGuardSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="جاري التحقق من صلاحية الوصول"
      className="flex min-h-screen items-center justify-center bg-[#F3F6FB] px-4 py-8 text-[#14233A] dark:bg-[#0B1220] dark:text-[#E8EEF7]"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="flex items-center justify-between gap-3">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="mt-6 flex justify-center">
          <div className="h-20 w-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-6 space-y-3">
          <div className="mx-auto h-5 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mx-auto h-4 w-64 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-4 h-24 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="h-11 flex-1 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-700" />
          <div className="h-11 flex-1 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <span className="sr-only">جاري التحقق من حالة اعتماد الفريق...</span>
      </div>
    </div>
  );
}
