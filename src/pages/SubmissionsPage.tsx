import React, { useRef, useState } from 'react';
import { Download, FileUp, Lock, Send } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getSubmissionSignedUrl } from '../data/supabaseSync';
import {
  SubmissionStatus,
  getTeamById,
  getVisibleSubmissions,
  isFormerTeamMember,
  isProjectDoctor,
} from '../data/projectStore';

const STATUS_BADGE: Record<SubmissionStatus, { label: string; className: string }> = {
  under_review: {
    label: 'قيد المراجعة',
    className: 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]',
  },
  accepted: {
    label: 'مقبول',
    className: 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  needs_edit: {
    label: 'يحتاج تعديل',
    className: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300',
  },
  rejected: {
    label: 'مرفوض',
    className: 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300',
  },
};

export function SubmissionsPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    createSubmission,
    reviewSubmission,
    showToast,
  } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [selectedFileSize, setSelectedFileSize] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});

  if (!effectiveUser) return null;

  const canUpload = can('submissions.upload');
  const canViewAll = can('submissions.view_all');
  const canDecide = can('submissions.decide');
  const canWriteFeedback = can('feedback.write');

  const activeTeam = getTeamById(state, activeTeamId);
  const visibleSubmissions = getVisibleSubmissions(state, effectiveUser, activeTeamId);
  const getSubmitterName = (id: string) => {
    const name = state.users.find((u) => u.id === id)?.name ?? 'عضو الفريق';
    return isFormerTeamMember(state, id, activeTeamId) ? `${name} (عضو سابق)` : name;
  };

  const supervisedTeams =
    effectiveUser.role === 'doctor' && !isPreviewMode
      ? state.teams.filter((t) => isProjectDoctor(state, effectiveUser, t))
      : can('requests.manage') || isPreviewMode
      ? state.teams
      : state.teams.filter((t) => t.id === activeTeamId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setSelectedFileName('');
      setSelectedFileSize('');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setFormError('حجم الملف كبير جداً. الحد الأقصى المسموح به 50 ميجابايت.');
      setSelectedFile(null);
      setSelectedFileName('');
      setSelectedFileSize('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setSelectedFile(file);
    setSelectedFileName(file.name);
    const kb = Math.max(1, Math.round(file.size / 1024));
    setSelectedFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading) return;
    if (!selectedFile) {
      setFormError('يرجى اختيار ملف التسليم أولاً.');
      return;
    }
    setIsUploading(true);
    try {
      const res = await createSubmission({
        fileName: selectedFileName,
        fileSizeLabel: selectedFileSize,
        notes,
        file: selectedFile,
      });
      if (!res.ok) {
        setFormError(res.error || 'تعذر إرسال التسليم.');
        return;
      }
      setFormError('');
      setSelectedFile(null);
      setSelectedFileName('');
      setSelectedFileSize('');
      setNotes('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (filePath: string, submissionId: string) => {
    if (downloadingId) return;
    setDownloadingId(submissionId);
    try {
      const url = await getSubmissionSignedUrl(filePath);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'تعذر فتح الملف.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDecision = (
    submissionId: string,
    decision: Exclude<SubmissionStatus, 'under_review'>
  ) => {
    const comment = comments[submissionId];
    const res = reviewSubmission(submissionId, decision, comment);
    if (res.ok && comment) {
      setComments((prev) => ({ ...prev, [submissionId]: '' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            {canViewAll ? `تسليمات فريق ${activeTeam?.code ?? ''}` : 'تسليماتي'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            {canUpload && canViewAll
              ? 'مراجعة تسليمات أعضاء الفريق واتخاذ القرار المناسب، بالإضافة إلى رفع تسليماتك الخاصة.'
              : canViewAll
              ? 'مراجعة ملفات الطلاب وملاحظات التسليم، واتخاذ القرار بالقبول أو طلب التعديل أو الرفض.'
              : 'ارفع ملفات تسليماتك مع كتابة ملاحظات التسليم الإلزامية. بعد الإرسال يتم قفل التسليم ولا يمكن تعديله أو حذفه.'}
          </p>
        </div>

        {supervisedTeams.length > 1 && canViewAll && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="subs-team-select"
              className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
            >
              الفريق:
            </label>
            <select
              id="subs-team-select"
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

      {/* Team / All Submissions Table when user has view_all or decide */}
      {(canViewAll || canDecide) && (
        <section
          aria-label="جدول تسليمات أعضاء الفريق"
          className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              تسليمات أعضاء الفريق
            </h2>
          </div>

          {visibleSubmissions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5D6B82] dark:text-slate-400">
              لا توجد تسليمات مرفوعة لهذا الفريق حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-right text-sm">
                <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3">العضو</th>
                    <th className="px-4 py-3">الملف</th>
                    <th className="px-4 py-3">ملاحظات التسليم</th>
                    <th className="px-4 py-3">التاريخ</th>
                    <th className="px-4 py-3">الحالة</th>
                    {canDecide && <th className="px-4 py-3">القرار</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                  {visibleSubmissions.map((sub) => {
                    const badge = STATUS_BADGE[sub.status];
                    return (
                      <tr
                        key={sub.id}
                        className="transition-colors hover:bg-[#F3F6FB]/60 dark:hover:bg-[#1B2A44]/50"
                      >
                        <td className="px-4 py-3.5 font-bold text-[#14233A] dark:text-white">
                          {getSubmitterName(sub.submitterId)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className="font-code text-xs font-medium text-[#1F5FAE] dark:text-[#60A5FA]"
                            dir="ltr"
                          >
                            {sub.fileName}
                          </span>
                          <span className="block text-[11px] text-[#5D6B82] dark:text-slate-400">
                            {sub.fileSizeLabel}
                          </span>
                          {sub.filePath && (
                            <button
                              type="button"
                              disabled={downloadingId === sub.id}
                              onClick={() => void handleDownload(sub.filePath!, sub.id)}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2 py-1 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE] hover:text-white disabled:opacity-50 dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>{downloadingId === sub.id ? 'جاري الفتح...' : 'تحميل الملف'}</span>
                            </button>
                          )}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-xs leading-relaxed text-[#5D6B82] dark:text-slate-300">
                          <p>{sub.notes}</p>
                          {canWriteFeedback && canDecide && (
                            <input
                              type="text"
                              disabled={isPreviewMode}
                              value={comments[sub.id] ?? ''}
                              onChange={(e) =>
                                setComments((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              placeholder="إضافة ملاحظة اختيارية للطالب..."
                              aria-label={`ملاحظة على تسليم ${getSubmitterName(sub.submitterId)}`}
                              className="mt-2 w-full rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1.5 text-[11px] text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-50 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                            />
                          )}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                          {sub.submittedAt}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        {canDecide && (
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isPreviewMode}
                                onClick={() => handleDecision(sub.id, 'accepted')}
                                className="rounded-lg bg-[#1D8A5A]/12 px-2.5 py-1.5 text-xs font-bold text-[#1D8A5A] transition-colors hover:bg-[#1D8A5A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-700"
                              >
                                قبول
                              </button>
                              <button
                                type="button"
                                disabled={isPreviewMode}
                                onClick={() => handleDecision(sub.id, 'needs_edit')}
                                className="rounded-lg bg-[#F5A623]/15 px-2.5 py-1.5 text-xs font-bold text-[#A86A00] transition-colors hover:bg-[#F5A623] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-700"
                              >
                                طلب تعديل
                              </button>
                              <button
                                type="button"
                                disabled={isPreviewMode}
                                onClick={() => handleDecision(sub.id, 'rejected')}
                                className="rounded-lg bg-[#C8372D]/12 px-2.5 py-1.5 text-xs font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-700"
                              >
                                رفض
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Upload Form when user has submissions.upload */}
      {canUpload && (
        <section
          aria-label="نموذج رفع تسليم جديد"
          className="rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            رفع تسليم جديد
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            <div>
              <label
                htmlFor="submission-file"
                className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
              >
                اختر الملف *
              </label>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 p-3 dark:border-[#24344D] dark:bg-[#0F1829]">
                <input
                  ref={fileInputRef}
                  id="submission-file"
                  type="file"
                  disabled={isPreviewMode}
                  onChange={handleFileChange}
                  className="text-xs text-[#5D6B82] file:ml-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#1F5FAE]/10 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-[#1F5FAE] hover:file:bg-[#1F5FAE]/20 disabled:opacity-50 dark:text-slate-300 dark:file:bg-[#1F5FAE]/25 dark:file:text-[#60A5FA]"
                />
                {selectedFileName && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D8A5A] dark:text-emerald-400">
                    <FileUp className="h-4 w-4" aria-hidden="true" />
                    <span dir="ltr">{selectedFileName}</span>
                    <span>({selectedFileSize})</span>
                  </span>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="submission-notes"
                className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
              >
                ملاحظات التسليم *
              </label>
              <textarea
                id="submission-notes"
                rows={3}
                disabled={isPreviewMode}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="اكتب وصفاً مختصراً لما يتضمنه هذا التسليم..."
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 disabled:opacity-50 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white dark:placeholder:text-slate-500"
              />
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
              disabled={isPreviewMode || isUploading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{isUploading ? 'جاري رفع الملف وإرساله...' : 'إرسال التسليم'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Own Locked Submissions History when user doesn't have view_all */}
      {!canViewAll && !canDecide && (
        <section
          aria-label="سجل تسليماتي"
          className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="flex items-center justify-between border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              سجل تسليماتي
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5D6B82] dark:text-slate-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>مقفل بعد الإرسال</span>
            </span>
          </div>

          {visibleSubmissions.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5D6B82] dark:text-slate-400">
              لم تقم برفع أي تسليمات بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-right text-sm">
                <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3">الملف</th>
                    <th className="px-4 py-3">الملاحظات</th>
                    <th className="px-4 py-3">التاريخ</th>
                    <th className="px-4 py-3">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                  {visibleSubmissions.map((sub) => {
                    const badge = STATUS_BADGE[sub.status];
                    return (
                      <tr
                        key={sub.id}
                        className="hover:bg-[#F3F6FB]/50 dark:hover:bg-[#1B2A44]/40"
                      >
                        <td className="px-4 py-3.5">
                          <span
                            className="font-code text-xs font-medium text-[#1F5FAE] dark:text-[#60A5FA]"
                            dir="ltr"
                          >
                            {sub.fileName}
                          </span>
                          <span className="block text-[11px] text-[#5D6B82] dark:text-slate-400">
                            {sub.fileSizeLabel}
                          </span>
                          {sub.filePath && (
                            <button
                              type="button"
                              disabled={downloadingId === sub.id}
                              onClick={() => void handleDownload(sub.filePath!, sub.id)}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2 py-1 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE] hover:text-white disabled:opacity-50 dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]"
                            >
                              <Download className="h-3 w-3" aria-hidden="true" />
                              <span>{downloadingId === sub.id ? 'جاري الفتح...' : 'تحميل الملف'}</span>
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                          {sub.notes}
                        </td>
                        <td className="tabular-nums px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                          {sub.submittedAt}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
