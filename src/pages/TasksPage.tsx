import { useMemo, useState } from 'react';
import { ArrowLeftCircle, CheckCircle2, Lock, Play, Plus, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  TaskItem,
  TaskPriority,
  TaskStatus,
  canTransitionTaskStatus,
  getTeamById,
  getTeamMembers,
  getVisibleTasks,
  isFormerTeamMember,
  isProjectDoctor,
} from '../data/projectStore';
import { formatShortArabicDate, getPortalHomePath } from '../utils/formatArabic';

const COLUMNS: { status: TaskStatus; title: string; accentClass: string }[] = [
  { status: 'todo', title: 'قيد الانتظار', accentClass: 'text-[#14233A] dark:text-slate-100' },
  { status: 'in_progress', title: 'قيد التنفيذ', accentClass: 'text-[#1F5FAE] dark:text-[#60A5FA]' },
  { status: 'in_review', title: 'قيد المراجعة', accentClass: 'text-[#A86A00] dark:text-[#FBBF24]' },
  { status: 'done', title: 'مكتملة', accentClass: 'text-[#1D8A5A] dark:text-emerald-400' },
];

const PRIORITY_STYLES: Record<TaskPriority, { label: string; className: string }> = {
  high: {
    label: 'أولوية عالية',
    className: 'bg-[#C8372D]/10 text-[#C8372D] dark:bg-[#C8372D]/20 dark:text-red-300',
  },
  medium: {
    label: 'أولوية متوسطة',
    className: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]',
  },
  low: {
    label: 'أولوية منخفضة',
    className: 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/20 dark:text-[#60A5FA]',
  },
};

export function TasksPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    transitionTask,
    navigate,
  } = useStore();
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  const canViewAll = can('tasks.view_all');
  const canCreate = can('tasks.create');
  const canSetReviewDone = can('tasks.set_review_done');

  const activeTeam = getTeamById(state, activeTeamId);
  const teamMembers = useMemo(
    () => getTeamMembers(state, activeTeamId),
    [state, activeTeamId]
  );

  const visibleTasks = useMemo(() => {
    if (!effectiveUser) return [];
    const base = getVisibleTasks(state, effectiveUser, activeTeamId);
    if (canViewAll && assigneeFilter !== 'all') {
      if (assigneeFilter === '__unassigned') {
        return base.filter((t) => !t.assigneeId);
      }
      return base.filter((t) => t.assigneeId === assigneeFilter);
    }
    return base;
  }, [state, effectiveUser, activeTeamId, canViewAll, assigneeFilter]);

  if (!effectiveUser) return null;

  const getUserName = (id: string) => {
    if (!id) return 'غير مسند';
    const name = state.users.find((u) => u.id === id)?.name;
    if (!name) return 'غير مسند';
    return isFormerTeamMember(state, id, activeTeamId) ? `${name} (عضو سابق)` : name;
  };
  const portalPrefix = getPortalHomePath(effectiveUser.role);
  const supervisedTeams =
    effectiveUser.role === 'doctor' && !isPreviewMode
      ? state.teams.filter((t) => isProjectDoctor(state, effectiveUser, t))
      : can('requests.manage') || isPreviewMode
      ? state.teams
      : state.teams.filter((t) => t.id === activeTeamId);

  const headingTitle = canSetReviewDone
    ? 'مهام الفريق — تحكم المشرف'
    : canViewAll
    ? 'لوحة مهام الفريق'
    : 'مهامي المسندة';

  const headingDesc = canSetReviewDone
    ? `مهام فريق ${activeTeam?.code ?? ''}: نقل المهام إلى قيد المراجعة، اعتمادها كمكتملة، إعادتها إلى قيد التنفيذ، أو إضافة مهمة جديدة.`
    : canViewAll
    ? `جميع مهام فريق ${activeTeam?.code ?? ''} (${activeTeam?.title ?? ''}).`
    : 'تظهر هنا المهام المسندة إليك فقط وفق صلاحيات حسابك الحالية.';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            {headingTitle}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-[#5D6B82] dark:text-slate-300">
            {headingDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {supervisedTeams.length > 1 && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="tasks-team-select"
                className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
              >
                الفريق:
              </label>
              <select
                id="tasks-team-select"
                value={activeTeamId}
                onChange={(e) => {
                  setActiveTeamId(e.target.value);
                  setAssigneeFilter('all');
                }}
                className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#202C33] dark:text-white"
              >
                {supervisedTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {canViewAll && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="assignee-filter"
                className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
              >
                تصفية بالعضو:
              </label>
              <select
                id="assignee-filter"
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#202C33] dark:text-white"
              >
                <option value="all">كل أعضاء الفريق</option>
                <option value="__unassigned">غير مسند</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {canCreate && (
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => navigate(`${portalPrefix}/new-task`)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>مهمة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-column Kanban Board */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const columnTasks = visibleTasks.filter((t) => t.status === col.status);
          return (
            <section
              key={col.status}
              aria-label={col.title}
              className="flex flex-col rounded-xl border border-[#DDE4EF] bg-white p-4 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#DDE4EF] pb-3 dark:border-[#313D45]">
                <h2 className={`text-sm font-extrabold ${col.accentClass}`}>{col.title}</h2>
                <span className="tabular-nums flex h-6 min-w-6 items-center justify-center rounded-full bg-[#F3F6FB] px-2 text-xs font-bold text-[#5D6B82] dark:bg-[#2A3942] dark:text-slate-300">
                  {columnTasks.length}
                </span>
              </div>

              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[#DDE4EF] p-6 text-center text-xs text-[#5D6B82] dark:border-[#313D45] dark:text-slate-400">
                  لا توجد مهام في هذا العمود
                </div>
              ) : (
                <div className="space-y-3">
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      assigneeName={getUserName(task.assigneeId)}
                      canStart={canTransitionTaskStatus(
                        effectiveUser,
                        task.status,
                        'in_progress',
                        state.rolePermissions
                      ) && task.status === 'todo'}
                      canMoveToReview={canTransitionTaskStatus(
                        effectiveUser,
                        task.status,
                        'in_review',
                        state.rolePermissions
                      )}
                      canMarkDone={canTransitionTaskStatus(
                        effectiveUser,
                        task.status,
                        'done',
                        state.rolePermissions
                      )}
                      canSendBack={
                        task.status === 'in_review' &&
                        canTransitionTaskStatus(
                          effectiveUser,
                          task.status,
                          'in_progress',
                          state.rolePermissions
                        )
                      }
                      hasReviewPermission={canSetReviewDone}
                      isPreviewMode={isPreviewMode}
                      onTransition={transitionTask}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({
  task,
  assigneeName,
  canStart,
  canMoveToReview,
  canMarkDone,
  canSendBack,
  hasReviewPermission,
  isPreviewMode,
  onTransition,
}: {
  task: TaskItem;
  assigneeName: string;
  canStart: boolean;
  canMoveToReview: boolean;
  canMarkDone: boolean;
  canSendBack: boolean;
  hasReviewPermission: boolean;
  isPreviewMode: boolean;
  onTransition: (taskId: string, toStatus: TaskStatus) => void;
}) {
  const priority = PRIORITY_STYLES[task.priority];

  return (
    <article className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 p-3.5 transition-colors hover:border-[#1F5FAE]/40 dark:border-[#313D45] dark:bg-[#2A3942]">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${priority.className}`}>
          {priority.label}
        </span>
        <span
          className="tabular-nums text-[11px] font-medium text-[#5D6B82] dark:text-slate-400"
          title={`اليوم النهائي للتسليم: ${formatShortArabicDate(task.dueDate)}`}
        >
          اليوم النهائي: {formatShortArabicDate(task.dueDate)}
        </span>
      </div>

      <h3 className="mt-2.5 text-sm font-bold leading-snug text-[#14233A] dark:text-white">
        {task.title}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5D6B82] dark:text-slate-300">
        {task.description}
      </p>

      <div className="mt-3 border-t border-[#DDE4EF] pt-2.5 text-xs font-medium text-[#5D6B82] dark:border-[#313D45] dark:text-slate-300">
        <span>المسند إليه: </span>
        <span className="font-bold text-[#14233A] dark:text-white">{assigneeName}</span>
      </div>

      {canStart && (
        <button
          type="button"
          disabled={isPreviewMode}
          onClick={() => onTransition(task.id, 'in_progress')}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F5FAE] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>بدء المهمة</span>
        </button>
      )}

      {canMoveToReview && (
        <button
          type="button"
          disabled={isPreviewMode}
          onClick={() => onTransition(task.id, 'in_review')}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F5FAE]/10 px-3 py-2 text-xs font-bold text-[#1F5FAE] transition-colors hover:bg-[#1F5FAE] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA] dark:hover:bg-[#1F5FAE] dark:hover:text-white"
        >
          <ArrowLeftCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>نقل إلى قيد المراجعة</span>
        </button>
      )}

      {(canMarkDone || canSendBack) && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {canMarkDone && (
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => onTransition(task.id, 'done')}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#1D8A5A]/12 px-2.5 py-2 text-[11px] font-bold text-[#1D8A5A] transition-colors hover:bg-[#1D8A5A] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1D8A5A] dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-700 dark:hover:text-white"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>تحديد كمكتملة</span>
            </button>
          )}
          {canSendBack && (
            <button
              type="button"
              disabled={isPreviewMode}
              onClick={() => onTransition(task.id, 'in_progress')}
              className="flex items-center justify-center gap-1 rounded-xl bg-[#F5A623]/15 px-2.5 py-2 text-[11px] font-bold text-[#A86A00] transition-colors hover:bg-[#F5A623] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#A86A00] dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-700 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>إرجاع للتنفيذ</span>
            </button>
          )}
        </div>
      )}

      {!hasReviewPermission && (task.status === 'in_review' || task.status === 'done') && (
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#5D6B82] dark:text-slate-400">
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>تُحدد من قبل الدكتور فقط</span>
        </div>
      )}
    </article>
  );
}
