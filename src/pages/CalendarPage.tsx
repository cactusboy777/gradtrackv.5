import React, { useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TaskItem, getTeamById } from '../data/projectStore';
import { formatShortArabicDate } from '../utils/formatArabic';
import {
  ARABIC_MONTH_NAMES,
  ARABIC_WEEKDAYS_SAT_FIRST,
  buildMonthCalendarCells,
  getCalendarDayItems,
  getLocalTodayIso,
  shiftCalendarMonth,
} from '../utils/calendarUtils';

const TASK_STATUS_LABEL: Record<TaskItem['status'], string> = {
  todo: 'قيد الانتظار',
  in_progress: 'قيد التنفيذ',
  in_review: 'قيد المراجعة',
  done: 'مكتملة',
};

export function CalendarPage() {
  const { state, effectiveUser, isPreviewMode, markTaskNotificationRead } = useStore();
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [view, setView] = useState(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return { year: y, monthIndex: m - 1 };
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const userNotifications = useMemo(() => {
    if (!effectiveUser) return [];
    return (state.userNotifications ?? [])
      .filter((n) => n.userId === effectiveUser.id)
      .slice()
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  }, [state.userNotifications, effectiveUser]);

  if (!effectiveUser) return null;

  const cells = buildMonthCalendarCells(view.year, view.monthIndex);
  const selectedItems = getCalendarDayItems(state, effectiveUser, selectedDate);
  const unreadCount = userNotifications.filter((n) => !n.readAt).length;

  const goToMonth = (delta: number) => {
    setView((prev) => shiftCalendarMonth(prev.year, prev.monthIndex, delta));
  };

  const jumpToDate = (isoDate: string) => {
    const clean = isoDate.slice(0, 10);
    const [y, m] = clean.split('-').map(Number);
    if (!y || !m) return;
    setView({ year: y, monthIndex: m - 1 });
    setSelectedDate(clean);
  };

  const markAllRead = () => {
    for (const n of userNotifications) {
      if (!n.readAt) markTaskNotificationRead(n.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            <CalendarDays className="h-7 w-7 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>التقويم الشهري</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            متابعة مواعيد «اليوم النهائي للتسليم» للمهام والاجتماعات المعتمدة على مدار الشهر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#DDE4EF] bg-white px-4 py-2.5 text-xs font-bold dark:border-[#24344D] dark:bg-[#131E32]">
          <span className="flex items-center gap-1.5 text-[#1F5FAE] dark:text-[#60A5FA]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1F5FAE]" aria-hidden="true" />
            اليوم النهائي للتسليم
          </span>
          <span className="flex items-center gap-1.5 text-[#1D8A5A] dark:text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1D8A5A]" aria-hidden="true" />
            اجتماع معتمد
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-[#DDE4EF] bg-white p-4 shadow-xs sm:p-6 dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2
            data-testid="calendar-month-label"
            className="text-lg font-extrabold text-[#14233A] sm:text-xl dark:text-white"
          >
            {ARABIC_MONTH_NAMES[view.monthIndex]} {view.year}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              aria-label="الشهر السابق"
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDE4EF] px-3 py-2 text-xs font-bold text-[#14233A] hover:bg-[#F3F6FB] dark:border-[#24344D] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">السابق</span>
            </button>
            <button
              type="button"
              onClick={() => jumpToDate(todayIso)}
              className="rounded-xl bg-[#1F5FAE]/10 px-3.5 py-2 text-xs font-extrabold text-[#1F5FAE] hover:bg-[#1F5FAE]/20 dark:bg-blue-950/50 dark:text-blue-300"
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => goToMonth(1)}
              aria-label="الشهر التالي"
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDE4EF] px-3 py-2 text-xs font-bold text-[#14233A] hover:bg-[#F3F6FB] dark:border-[#24344D] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span className="hidden sm:inline">التالي</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div dir="rtl" className="overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="grid grid-cols-7 gap-1.5">
              {ARABIC_WEEKDAYS_SAT_FIRST.map((dayName) => (
                <div
                  key={dayName}
                  className="rounded-lg bg-[#F3F6FB] py-2 text-center text-xs font-extrabold text-[#5D6B82] dark:bg-[#0F1829] dark:text-slate-300"
                >
                  {dayName}
                </div>
              ))}
            </div>

            <div className="mt-1.5 grid grid-cols-7 gap-1.5">
              {cells.map((isoDate, idx) => {
                if (!isoDate) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[96px] rounded-xl border border-dashed border-[#DDE4EF]/50 bg-[#F3F6FB]/30 dark:border-[#24344D]/50 dark:bg-[#0F1829]/30"
                    />
                  );
                }
                const dayItems = getCalendarDayItems(state, effectiveUser, isoDate);
                const isToday = isoDate === todayIso;
                const isSelected = isoDate === selectedDate;
                const dayNumber = Number(isoDate.slice(8, 10));
                const totalCount = dayItems.tasks.length + dayItems.meetings.length;

                const chips: { key: string; label: string; cls: string }[] = [
                  ...dayItems.tasks.map((t) => ({
                    key: `task-${t.id}`,
                    label: `اليوم النهائي: ${t.title}`,
                    cls: 'bg-[#1F5FAE]/12 text-[#1F5FAE] dark:bg-blue-950/60 dark:text-blue-300',
                  })),
                  ...dayItems.meetings.map((m) => ({
                    key: `meet-${m.id}`,
                    label: `اجتماع ${m.date.slice(11, 16)}: ${m.title}`,
                    cls: 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300',
                  })),
                ];

                return (
                  <button
                    key={isoDate}
                    type="button"
                    onClick={() => setSelectedDate(isoDate)}
                    aria-pressed={isSelected}
                    aria-label={`${dayNumber} ${ARABIC_MONTH_NAMES[view.monthIndex]} (${totalCount} عناصر)`}
                    className={`flex min-h-[96px] flex-col items-stretch rounded-xl border p-1.5 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#1F5FAE] ${
                      isSelected
                        ? 'border-[#1F5FAE] bg-[#1F5FAE]/5 ring-1 ring-[#1F5FAE] dark:bg-blue-950/20'
                        : isToday
                        ? 'border-[#1F5FAE]/60 bg-[#1F5FAE]/5 dark:bg-blue-950/15'
                        : 'border-[#DDE4EF] hover:border-[#1F5FAE]/40 hover:bg-[#F3F6FB]/60 dark:border-[#24344D] dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <span className="flex items-center justify-between px-0.5">
                      <span
                        className={`tabular-nums inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-extrabold ${
                          isToday
                            ? 'bg-[#1F5FAE] text-white'
                            : 'text-[#14233A] dark:text-slate-200'
                        }`}
                      >
                        {dayNumber}
                      </span>
                      {totalCount > 0 && (
                        <span className="tabular-nums text-[10px] font-bold text-[#5D6B82] dark:text-slate-400">
                          {totalCount}
                        </span>
                      )}
                    </span>

                    <span className="mt-1 space-y-1">
                      {chips.slice(0, 2).map((chip) => (
                        <span
                          key={chip.key}
                          className={`block truncate rounded px-1 py-0.5 text-[10px] font-bold leading-tight ${chip.cls}`}
                          title={chip.label}
                        >
                          {chip.label}
                        </span>
                      ))}
                      {chips.length > 2 && (
                        <span className="block px-1 text-[10px] font-bold text-[#5D6B82] dark:text-slate-400">
                          +{chips.length - 2} أخرى
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Selected day details */}
        <section
          aria-label="تفاصيل اليوم المحدد"
          className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
            تفاصيل يوم {formatShortArabicDate(selectedDate)}
          </h2>

          <div className="mt-4 space-y-4">
            <div>
              <h3 className="mb-2 text-xs font-extrabold text-[#1F5FAE] dark:text-blue-300">
                اليوم النهائي للتسليم ({selectedItems.tasks.length})
              </h3>
              {selectedItems.tasks.length === 0 ? (
                <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                  لا توجد مهام لها يوم نهائي للتسليم في هذا اليوم.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedItems.tasks.map((task) => {
                    const assignee = state.users.find((u) => u.id === task.assigneeId);
                    const team = getTeamById(state, task.teamId);
                    return (
                      <li
                        key={task.id}
                        className="rounded-xl border border-[#1F5FAE]/20 bg-[#1F5FAE]/5 px-3.5 py-2.5 dark:border-blue-900/50 dark:bg-blue-950/20"
                      >
                        <p className="text-xs font-extrabold text-[#14233A] dark:text-white">
                          {task.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#5D6B82] dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {assignee?.name ?? 'غير محدد'}
                          </span>
                          {team && <span>{team.code}</span>}
                          <span>الحالة: {TASK_STATUS_LABEL[task.status]}</span>
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-extrabold text-[#1D8A5A] dark:text-emerald-300">
                الاجتماعات المعتمدة ({selectedItems.meetings.length})
              </h3>
              {selectedItems.meetings.length === 0 ? (
                <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                  لا توجد اجتماعات معتمدة في هذا اليوم.
                </p>
              ) : (
                <ul className="space-y-2">
                  {selectedItems.meetings.map((m) => {
                    const team = getTeamById(state, m.teamId);
                    return (
                      <li
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1D8A5A]/20 bg-[#1D8A5A]/5 px-3.5 py-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-[#14233A] dark:text-white">
                            {m.title}
                          </p>
                          <p className="tabular-nums mt-0.5 text-[11px] font-semibold text-[#5D6B82] dark:text-slate-300">
                            الساعة {m.date.slice(11, 16)} {team ? `· ${team.code}` : ''}
                          </p>
                        </div>
                        {m.link && (
                          <a
                            href={m.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1D8A5A]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#1D8A5A] hover:bg-[#1D8A5A]/25 dark:text-emerald-300"
                          >
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            <span>رابط الاجتماع</span>
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Task due-date notifications */}
        <section
          aria-label="إشعارات اليوم النهائي للتسليم"
          className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#14233A] dark:text-white">
              <Bell className="h-4 w-4 text-[#F5A623]" aria-hidden="true" />
              <span>إشعارات المهام ({unreadCount} غير مقروء)</span>
            </h2>
            {unreadCount > 0 && !isPreviewMode && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/20 dark:text-blue-300"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تحديد الكل كمقروء</span>
              </button>
            )}
          </div>

          {userNotifications.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#F3F6FB] p-4 text-center text-xs text-[#5D6B82] dark:bg-[#0F1829] dark:text-slate-400">
              لا توجد إشعارات مهام خاصة بك حالياً. عند إسناد مهمة جديدة لك سيصلك إشعار بموعد اليوم النهائي للتسليم هنا.
            </p>
          ) : (
            <ul className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pl-1">
              {userNotifications.map((n) => (
                <li
                  key={n.id}
                  data-testid={`task-notification-${n.id}`}
                  className={`rounded-xl border px-3.5 py-3 ${
                    n.readAt
                      ? 'border-[#DDE4EF] bg-white dark:border-[#24344D] dark:bg-[#0F1829]'
                      : 'border-[#F5A623]/50 bg-[#F5A623]/10 dark:bg-amber-950/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#14233A] dark:text-white">
                      {n.title || 'مهمة جديدة'}
                    </p>
                    {!n.readAt && (
                      <span className="shrink-0 rounded-full bg-[#F5A623]/25 px-2 py-0.5 text-[10px] font-extrabold text-[#A86A00] dark:text-amber-300">
                        جديد
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5D6B82] dark:text-slate-300">
                    {n.message}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {n.dueDate && (
                        <button
                          type="button"
                          onClick={() => jumpToDate(n.dueDate!)}
                          className="text-[11px] font-bold text-[#1F5FAE] underline underline-offset-2 dark:text-blue-300"
                        >
                          عرض في التقويم ({formatShortArabicDate(n.dueDate)})
                        </button>
                      )}
                    </div>
                    {!n.readAt && !isPreviewMode && (
                      <button
                        type="button"
                        onClick={() => markTaskNotificationRead(n.id)}
                        className="rounded-lg bg-[#1F5FAE] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#184c8e]"
                      >
                        تحديد كمقروء
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
