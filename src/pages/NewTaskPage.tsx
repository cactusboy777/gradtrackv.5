import React, { useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  TaskPriority,
  getTeamById,
  getTeamMembers,
  getTodayIsoDate,
  isProjectDoctor,
} from '../data/projectStore';
import { getPortalHomePath } from '../utils/formatArabic';

export function NewTaskPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    createBulkTasks,
    navigate,
  } = useStore();
  const team = getTeamById(state, activeTeamId);
  const members = getTeamMembers(state, activeTeamId);
  const teamOptions =
    effectiveUser?.role === 'doctor' && !isPreviewMode
      ? state.teams.filter((t) => isProjectDoctor(state, effectiveUser, t))
      : state.teams;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>(() =>
    members[0] ? [members[0].id] : []
  );
  const [dueDate, setDueDate] = useState(() => getTodayIsoDate());
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [errorMsg, setErrorMsg] = useState('');

  const memberKey = members.map((m) => m.id).join(',');
  useEffect(() => {
    setAssigneeIds((prev) => {
      const valid = prev.filter((id) => members.some((m) => m.id === id));
      if (valid.length > 0) return valid;
      return members[0] ? [members[0].id] : [];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberKey]);

  if (!effectiveUser || !can('tasks.create')) {
    return null;
  }

  const returnPath = `${getPortalHomePath(effectiveUser.role)}/tasks`;
  const allSelected = members.length > 0 && members.every((m) => assigneeIds.includes(m.id));

  const toggleMember = (id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    if (errorMsg) setErrorMsg('');
  };

  const toggleAll = () => {
    if (allSelected) {
      setAssigneeIds([]);
    } else {
      setAssigneeIds(members.map((m) => m.id));
    }
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createBulkTasks({
      teamId: activeTeamId,
      title,
      description,
      assigneeIds,
      dueDate,
      priority,
    });
    if (!res.ok) {
      setErrorMsg(res.error || 'تعذر حفظ المهمة.');
      return;
    }
    setErrorMsg('');
    navigate(returnPath);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
          إنشاء مهمة جديدة
        </h1>
        <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
          أضف مهمة جديدة وأسندها لطالب واحد أو لمجموعة طلاب أو لكل طلاب الفريق، مع تحديد اليوم النهائي للتسليم.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]"
      >
        {teamOptions.length > 1 && (
          <div>
            <label
              htmlFor="task-team-select"
              className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
            >
              الفريق المشرف عليه *
            </label>
            <select
              id="task-team-select"
              value={activeTeamId}
              onChange={(e) => setActiveTeamId(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
            >
              {teamOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} — {t.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
          >
            عنوان المهمة *
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: تصميم شاشة عرض التقارير الطبية"
            className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
          >
            وصف المهمة *
          </label>
          <textarea
            id="task-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="اشرح تفاصيل المهمة المطلوبة ومعايير القبول..."
            className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <fieldset className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-4 dark:border-[#313D45] dark:bg-[#2A3942]">
          <legend className="px-1 text-sm font-bold text-[#14233A] dark:text-slate-200">
            إسناد إلى (طالب واحد أو أكثر) *
          </legend>

          <label className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-lg bg-[#1F5FAE]/10 px-3 py-2.5 text-xs font-extrabold text-[#1F5FAE] dark:bg-blue-950/40 dark:text-blue-300">
            <input
              type="checkbox"
              id="task-assign-all"
              checked={allSelected}
              onChange={toggleAll}
              className="h-4 w-4 rounded border-[#DDE4EF] accent-[#1F5FAE]"
            />
            <span>كل طلاب الفريق (تُنشأ مهمة مستقلة لكل طالب — {members.length} عضو)</span>
          </label>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {members.map((m) => {
              const checked = assigneeIds.includes(m.id);
              return (
                <label
                  key={m.id}
                  htmlFor={`task-assignee-${m.id}`}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    checked
                      ? 'border-[#1F5FAE]/40 bg-white text-[#14233A] dark:bg-[#202C33] dark:text-white'
                      : 'border-[#DDE4EF] bg-white/60 text-[#5D6B82] dark:border-[#313D45] dark:bg-[#202C33]/60 dark:text-slate-400'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      id={`task-assignee-${m.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(m.id)}
                      className="h-3.5 w-3.5 shrink-0 accent-[#1F5FAE]"
                    />
                    <span className="truncate">{m.name}</span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[11px] text-[#5D6B82] dark:text-slate-400">
                    {m.role === 'leader' ? 'القائد' : m.code}
                  </span>
                </label>
              );
            })}
          </div>

          <p className="mt-2.5 text-[11px] font-semibold text-[#5D6B82] dark:text-slate-400">
            تم اختيار {assigneeIds.length} من {members.length} — كل طالب يستلم مهمة مستقلة باسمه وإشعار
            بموعد اليوم النهائي للتسليم.
          </p>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
            >
              اليوم النهائي للتسليم *
            </label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
            />
            <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
              يظهر هذا التاريخ تلقائياً في التقويم الشهري ويصل كإشعار لكل طالب مسند إليه.
            </p>
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
            >
              الأولوية *
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
            >
              <option value="high">عالية</option>
              <option value="medium">متوسطة</option>
              <option value="low">منخفضة</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-[#C8372D]/30 bg-[#C8372D]/10 px-3.5 py-2.5 text-xs font-bold text-[#C8372D] dark:text-red-300"
          >
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isPreviewMode}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>حفظ وإسناد {assigneeIds.length > 1 ? `(${assigneeIds.length} مهام)` : 'المهمة'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(returnPath)}
            className="rounded-xl border border-[#DDE4EF] bg-white px-5 py-2.5 text-sm font-semibold text-[#14233A] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}
