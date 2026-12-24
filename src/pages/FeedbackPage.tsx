import React, { useState } from 'react';
import { CheckCircle2, Plus, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getTeamById } from '../data/projectStore';
import { formatShortArabicDate } from '../utils/formatArabic';

export function FeedbackPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    can,
    isPreviewMode,
    toggleFeedbackResolved,
    createFeedback,
  } = useStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [targetType, setTargetType] = useState<'submission' | 'task'>('submission');
  const [targetTitle, setTargetTitle] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');

  if (!effectiveUser || !can('feedback.view')) return null;

  const team = getTeamById(state, activeTeamId);
  const canWrite = can('feedback.write');

  const teamFeedbacks = state.feedbacks.filter((fb) => fb.teamId === activeTeamId);
  const filtered = teamFeedbacks.filter((fb) => {
    if (filter === 'pending') return !fb.resolved;
    if (filter === 'resolved') return fb.resolved;
    return true;
  });

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createFeedback({
      teamId: activeTeamId,
      targetType,
      targetTitle,
      comment,
    });
    if (!res.ok) {
      setFormError(res.error || 'تعذر إضافة الملاحظة.');
      return;
    }
    setFormError('');
    setTargetTitle('');
    setComment('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            ملاحظات المشرف
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            تعليقات وتوجيهات المشرف على التسليمات والمهام في مشروع {team?.title ?? ''}.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#DDE4EF] bg-white p-1 dark:border-[#24344D] dark:bg-[#131E32]">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'pending', label: 'بانتظار المعالجة' },
              { id: 'resolved', label: 'تمت المعالجة' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1F5FAE] ${
                filter === tab.id
                  ? 'bg-[#1F5FAE] text-white'
                  : 'text-[#5D6B82] hover:text-[#14233A] dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Write Feedback Form when user has feedback.write */}
      {canWrite && (
        <section
          aria-label="إضافة ملاحظة جديدة"
          className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            إضافة توجيه أو ملاحظة للفريق
          </h2>
          <form onSubmit={handleAddFeedback} className="mt-4 space-y-3" noValidate>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="fb-type"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  نوع العنصر
                </label>
                <select
                  id="fb-type"
                  disabled={isPreviewMode}
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as 'submission' | 'task')}
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                >
                  <option value="submission">ملف تسليم</option>
                  <option value="task">مهمة</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="fb-title"
                  className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
                >
                  عنوان الملف أو المهمة *
                </label>
                <input
                  id="fb-title"
                  type="text"
                  disabled={isPreviewMode}
                  value={targetTitle}
                  onChange={(e) => setTargetTitle(e.target.value)}
                  placeholder="مثال: ملف: تصميم قاعدة البيانات"
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="fb-comment"
                className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200"
              >
                نص الملاحظة *
              </label>
              <textarea
                id="fb-comment"
                rows={2}
                disabled={isPreviewMode}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="اكتب التوجيه الأكاديمي للفريق..."
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              />
            </div>
            {formError && (
              <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={isPreviewMode}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>نشر الملاحظة</span>
            </button>
          </form>
        </section>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDE4EF] bg-white p-8 text-center text-sm text-[#5D6B82] dark:border-[#24344D] dark:bg-[#131E32] dark:text-slate-400">
          لا توجد ملاحظات مطابقة للتصفية الحالية.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((fb) => (
            <article
              key={fb.id}
              className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F5FAE]/10 text-sm font-extrabold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
                    د
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                      {fb.targetTitle}
                    </h2>
                    <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                      <span>{fb.authorName}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{formatShortArabicDate(fb.createdAt)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {fb.targetType === 'submission' ? 'ملاحظة على ملف' : 'ملاحظة على مهمة'}
                      </span>
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    fb.resolved
                      ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {fb.resolved ? 'تمت المعالجة' : 'بانتظار المعالجة'}
                </span>
              </div>

              <p className="mt-4 border-t border-[#DDE4EF] pt-3.5 text-sm leading-relaxed text-[#14233A] dark:border-[#24344D] dark:text-slate-200">
                {fb.comment}
              </p>

              <div className="mt-4 flex justify-start">
                <button
                  type="button"
                  disabled={isPreviewMode}
                  onClick={() => toggleFeedbackResolved(fb.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] ${
                    fb.resolved
                      ? 'border border-[#DDE4EF] bg-[#F3F6FB] text-[#5D6B82] hover:text-[#14233A] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300 dark:hover:text-white'
                      : 'bg-[#1F5FAE] text-white hover:bg-[#184c8e]'
                  }`}
                >
                  {fb.resolved ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>إعادة فتح الملاحظة</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>تحديد كمعالج</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
