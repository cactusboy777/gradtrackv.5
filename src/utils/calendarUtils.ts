import {
  AppState,
  MeetingItem,
  TaskItem,
  User,
  isProjectDoctor,
  isStudentActive,
} from '../data/projectStore';

export const ARABIC_MONTH_NAMES = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

// Week starts on Saturday (Egypt convention)
export const ARABIC_WEEKDAYS_SAT_FIRST = [
  'السبت',
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
] as const;

export interface CalendarDayItems {
  tasks: TaskItem[];
  meetings: MeetingItem[];
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function shiftCalendarMonth(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

export function buildMonthCalendarCells(
  year: number,
  monthIndex: number
): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // JS getDay(): 0=Sun..6=Sat -> Saturday-first index: (jsDay + 1) % 7
  const leadingEmpty = (firstDay.getDay() + 1) % 7;
  const cells: (string | null)[] = Array.from({ length: leadingEmpty }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${year}-${pad2(monthIndex + 1)}-${pad2(day)}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function getCalendarVisibleTeamIds(state: AppState, user: User): string[] {
  if (user.role === 'admin') return state.teams.map((t) => t.id);
  if (user.role === 'doctor') {
    return state.teams.filter((t) => isProjectDoctor(state, user, t)).map((t) => t.id);
  }
  if (user.role === 'leader') {
    const ids = new Set<string>();
    if (user.teamId) ids.add(user.teamId);
    for (const t of state.teams) {
      if (t.leaderId === user.id) ids.add(t.id);
    }
    return Array.from(ids);
  }
  return user.teamId ? [user.teamId] : [];
}

export function getCalendarDayItems(
  state: AppState,
  user: User | null | undefined,
  isoDate: string
): CalendarDayItems {
  if (!user || !isoDate) return { tasks: [], meetings: [] };
  if (user.role === 'student' && !isStudentActive(user, state)) {
    return { tasks: [], meetings: [] };
  }
  const day = isoDate.slice(0, 10);
  const teamIds = getCalendarVisibleTeamIds(state, user);

  const tasks = state.tasks
    .filter((t) => {
      if ((t.dueDate ?? '').slice(0, 10) !== day) return false;
      if (user.role === 'student') return t.assigneeId === user.id;
      return teamIds.includes(t.teamId);
    })
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title, 'ar'));

  const meetings = state.meetings
    .filter(
      (m) =>
        m.status === 'approved' &&
        (m.date ?? '').slice(0, 10) === day &&
        teamIds.includes(m.teamId)
    )
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  return { tasks, meetings };
}
