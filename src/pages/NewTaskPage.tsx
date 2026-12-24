import React, { useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TaskPriority, getTeamById, getTeamMembers } from '../data/projectStore';
import { getPortalHomePath } from '../utils/formatArabic';

export function NewTaskPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    can,
    isPreviewMode,
    createTask,
    navigate,
  } = useStore();
  const team = getTeamById(state, activeTeamId);
  const members = getTeamMembers(state, activeTeamId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id ?? '');
  const [dueDate, setDueDate] = useState('2026-12-26');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!members.some((m) => m.id === assigneeId)) {
      setAssigneeId(members[0]?.id ?? '');
    }
  }, [members, assigneeId]);

  if (!effectiveUser || !can('tasks.create')) {
    return null;
  }

  const returnPath = `${getPortalHomePath(effectiveUser.role)}/tasks`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createTask({
      teamId: activeTeamId,
      title,
      description,
      assigneeId,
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
          أضف مهمة جديدة وأسندها لأحد أعضاء فريق {team?.code ?? ''} ({team?.title ?? ''}) مع تحديد
          تاريخ الاستحقاق والأولوية.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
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
            className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white dark:placeholder:text-slate-500"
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
            className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3.5 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/60 focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white dark:placeholder:text-slate-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="task-assignee"
              className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
            >
              إسناد إلى العضو *
            </label>
            <select
              id="task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            >
              <option value="">اختر عضو الفريق</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="mb-1.5 block text-sm font-bold text-[#14233A] dark:text-slate-200"
            >
              تاريخ الاستحقاق *
            </label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            />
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
              className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2.5 text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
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
            <span>حفظ وإسناد المهمة</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(returnPath)}
            className="rounded-xl border border-[#DDE4EF] bg-white px-5 py-2.5 text-sm font-semibold text-[#14233A] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
}
