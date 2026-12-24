import { UserRole } from '../data/projectStore';

const ARABIC_MONTHS = [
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
];

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function formatShortArabicDate(isoDate: string): string {
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  const month = ARABIC_MONTHS[monthIdx] ?? parts[1];
  return `${day} ${month}`;
}

export function formatFullArabicDateTime(isoDateTime: string): string {
  const [datePart, timePart] = isoDateTime.split('T');
  const d = new Date(`${datePart}T${timePart || '12:00'}:00`);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  const weekday = ARABIC_WEEKDAYS[d.getDay()];
  const day = d.getDate();
  const month = ARABIC_MONTHS[d.getMonth()];
  const year = d.getFullYear();

  if (!timePart) {
    return `${weekday} ${day} ${month} ${year}`;
  }
  const [hhStr, mmStr] = timePart.split(':');
  const hh = Number(hhStr);
  const period = hh >= 12 ? 'مساءً' : 'صباحاً';
  const h12 = hh % 12 || 12;
  return `${weekday} ${day} ${month} ${year} · الساعة ${h12}:${mmStr} ${period}`;
}

export function getPortalHomePath(role: UserRole): string {
  if (role === 'student') return '/student';
  if (role === 'leader') return '/leader';
  if (role === 'doctor') return '/doctor';
  return '/admin';
}

export function getRoleBadgeLabel(role: UserRole): string {
  if (role === 'student') return 'بوابة الطالب';
  if (role === 'leader') return 'بوابة قائد الفريق';
  if (role === 'doctor') return 'بوابة الدكتور المشرف';
  return 'بوابة السوبر أدمن';
}

export function getRoleDisplayName(role: UserRole): string {
  if (role === 'student') return 'طالب';
  if (role === 'leader') return 'قائد فريق';
  if (role === 'doctor') return 'دكتور مشرف';
  return 'سوبر أدمن';
}
