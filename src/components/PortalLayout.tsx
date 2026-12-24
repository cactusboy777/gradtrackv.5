import React, { useState } from 'react';
import {
  AlertCircle,
  Bell,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Eye,
  FileCheck2,
  FileText,
  FolderKanban,
  History,
  Home,
  Inbox,
  Lock,
  LogOut,
  MessageSquare,
  MessageSquareText,
  Moon,
  PlusCircle,
  ShieldCheck,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { PreviewRole, useStore } from '../context/StoreContext';
import {
  PermissionKey,
  RolePermissionMap,
  User,
  can as canHelper,
  isStudentActive,
} from '../data/projectStore';
import { getPortalHomePath, getRoleBadgeLabel } from '../utils/formatArabic';
import { ConfirmDialog } from './ConfirmDialog';

interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function getPortalNavItems(
  effectiveUser: User,
  rolePermissions: RolePermissionMap,
  isPreviewMode: boolean,
  studentIsActive = true
): NavItem[] {
  if (effectiveUser.role === 'student' && !studentIsActive) {
    return [];
  }
  if (effectiveUser.role === 'admin' && !isPreviewMode) {
    return [
      { path: '/admin', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home },
      { path: '/admin/accounts', label: 'الحسابات', shortLabel: 'الحسابات', icon: UserCog },
      {
        path: '/admin/permissions',
        label: 'الأدوار والصلاحيات',
        shortLabel: 'الصلاحيات',
        icon: ShieldCheck,
      },
      { path: '/admin/teams', label: 'الفرق', shortLabel: 'الفرق', icon: Users },
      {
        path: '/admin/registrations',
        label: 'استمارات التسجيل',
        shortLabel: 'الاستمارات',
        icon: ClipboardCheck,
      },
      { path: '/admin/audit', label: 'سجل التدقيق', shortLabel: 'التدقيق', icon: History },
    ];
  }

  const check = (key: PermissionKey) => canHelper(effectiveUser, key, rolePermissions);
  const prefix = getPortalHomePath(effectiveUser.role);
  const items: NavItem[] = [
    { path: prefix, label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home },
  ];

  if (check('registration.submit')) {
    items.push({
      path: `${prefix}/registration`,
      label: 'استمارة التسجيل',
      shortLabel: 'الاستمارة',
      icon: FileText,
    });
  }

  items.push({
    path: `${prefix}/tasks`,
    label: check('tasks.view_all') ? 'مهام الفريق' : 'مهامي',
    shortLabel: 'المهام',
    icon: check('tasks.view_all') ? FolderKanban : CheckSquare,
  });

  if (check('tasks.create')) {
    items.push({
      path: `${prefix}/new-task`,
      label: 'مهمة جديدة',
      shortLabel: 'جديدة',
      icon: PlusCircle,
    });
  }

  if (check('submissions.upload') || check('submissions.view_all') || check('submissions.decide')) {
    items.push({
      path: `${prefix}/submissions`,
      label: check('submissions.view_all') ? 'تسليمات الفريق' : 'تسليماتي',
      shortLabel: 'التسليمات',
      icon: FileCheck2,
    });
  }

  if (check('requests.manage')) {
    items.push({
      path: `${prefix}/requests`,
      label: 'الطلبات الجديدة',
      shortLabel: 'الطلبات',
      icon: Inbox,
    });
  }

  if (check('feedback.view')) {
    items.push({
      path: `${prefix}/feedback`,
      label: 'ملاحظات المشرف',
      shortLabel: 'الملاحظات',
      icon: MessageSquareText,
    });
  }

  items.push({
    path: `${prefix}/meetings`,
    label: 'الاجتماعات',
    shortLabel: 'الاجتماعات',
    icon: Calendar,
  });

  if (check('chat.use')) {
    items.push({
      path: `${prefix}/chat`,
      label: 'المحادثة الجماعية',
      shortLabel: 'المحادثة',
      icon: MessageSquare,
    });
  }

  return items;
}

export function PortalLayout({ children }: { children: React.ReactNode }) {
  const {
    state,
    currentUser,
    effectiveUser,
    previewRole,
    isPreviewMode,
    needsRegistration,
    startPreview,
    stopPreview,
    currentPath,
    navigate,
    logout,
    theme,
    toggleTheme,
    resetDemoData,
    dismissLoginNotice,
    toast,
    dismissToast,
  } = useStore();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  if (!currentUser || !effectiveUser) return null;

  const studentIsActive =
    effectiveUser.role === 'student' ? isStudentActive(effectiveUser, state) : true;
  const navItems = getPortalNavItems(
    effectiveUser,
    state.rolePermissions,
    isPreviewMode,
    studentIsActive
  );
  const roleBadge = getRoleBadgeLabel(effectiveUser.role);
  const initialChar = currentUser.name.replace(/^د\.\s*/, '').charAt(0);
  const isAdminAccount = currentUser.role === 'admin';
  const registrationPath = `${getPortalHomePath(effectiveUser.role)}/registration`;

  const activeLoginNotices =
    isPreviewMode || (effectiveUser.role === 'student' && !studentIsActive)
      ? []
      : state.loginNotices.filter((n) => n.userId === currentUser.id && !n.dismissed);

  return (
    <div className="min-h-screen bg-[#F3F6FB] text-[#14233A] dark:bg-[#0B1220] dark:text-[#E8EEF7]">
      {/* Mobile Top Header */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[#DDE4EF] bg-white px-4 py-2.5 md:hidden dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-white p-1">
            <img
              src="/assets/egi-logo.png"
              alt="شعار معهد الجزيرة العالي"
              className="h-8 w-auto object-contain"
            />
          </div>
          <span className="text-xs font-semibold text-[#1F5FAE] dark:text-[#60A5FA]">
            {roleBadge}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DDE4EF] text-[#5D6B82] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={logout}
            aria-label="تسجيل الخروج"
            className="flex h-10 items-center gap-1.5 rounded-xl border border-[#DDE4EF] px-3 text-xs font-semibold text-[#C8372D] hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:border-[#24344D] dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-screen">
        {/* Desktop Right-Side Sidebar */}
        <aside
          aria-label="القائمة الرئيسية للبوابة"
          className="no-print hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-l md:border-[#DDE4EF] md:bg-white md:dark:border-[#24344D] md:dark:bg-[#131E32]"
        >
          {/* Logo on white background */}
          <div className="border-b border-[#DDE4EF] p-5 text-center dark:border-[#24344D]">
            <div className="mx-auto inline-flex items-center justify-center rounded-xl bg-white px-3 py-2 shadow-xs">
              <img
                src="/assets/egi-logo.png"
                alt="شعار معهد الجزيرة العالي - ELgazeera Institute"
                className="h-12 w-auto object-contain"
              />
            </div>
            <div className="mt-3">
              <span
                className={`inline-block rounded-lg px-3 py-1 text-xs font-bold ${
                  effectiveUser.role === 'leader'
                    ? 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]'
                    : effectiveUser.role === 'admin'
                    ? 'bg-[#14233A] text-white dark:bg-[#1F5FAE] dark:text-white'
                    : 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]'
                }`}
              >
                {roleBadge}
              </span>
            </div>
          </div>

          {/* Navigation Links (Driven dynamically by can() & onboarding lock) */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="صفحات البوابة">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              const isLocked = needsRegistration && item.path !== registrationPath;
              return (
                <button
                  key={item.path}
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    if (!isLocked) navigate(item.path);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  title={isLocked ? 'أكمل استمارة تسجيل بحث التخرج أولاً' : undefined}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1F5FAE] ${
                    isLocked
                      ? 'cursor-not-allowed text-[#5D6B82]/50 opacity-55 dark:text-slate-500'
                      : isActive
                      ? 'bg-[#1F5FAE] text-white shadow-xs'
                      : 'text-[#5D6B82] hover:bg-[#F3F6FB] hover:text-[#14233A] dark:text-slate-300 dark:hover:bg-[#1B2A44] dark:hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#F5A623]' : 'text-current'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  </span>
                  {isLocked && <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}

            {/* Admin "View As" Switcher in Sidebar */}
            {isAdminAccount && (
              <div className="mt-4 border-t border-[#DDE4EF] pt-4 dark:border-[#24344D]">
                <label
                  htmlFor="admin-view-as-select"
                  className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] font-bold text-[#5D6B82] dark:text-slate-400"
                >
                  <Eye className="h-3.5 w-3.5 text-[#F5A623]" aria-hidden="true" />
                  <span>معاينة البوابات (للقراءة فقط)</span>
                </label>
                <select
                  id="admin-view-as-select"
                  value={previewRole ?? ''}
                  onChange={(e) => {
                    const val = e.target.value as PreviewRole | '';
                    if (!val) {
                      stopPreview();
                    } else {
                      startPreview(val);
                    }
                  }}
                  className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                >
                  <option value="">لوحة السوبر أدمن</option>
                  <option value="student">معاينة: بوابة الطالب</option>
                  <option value="leader">معاينة: بوابة قائد الفريق</option>
                  <option value="doctor">معاينة: بوابة الدكتور المشرف</option>
                </select>
              </div>
            )}
          </nav>

          {/* Sidebar User Footer */}
          <div className="border-t border-[#DDE4EF] p-4 dark:border-[#24344D]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    currentUser.role === 'leader'
                      ? 'bg-[#F5A623]/20 text-[#A86A00] dark:text-[#FBBF24]'
                      : 'bg-[#1F5FAE]/12 text-[#1F5FAE] dark:bg-[#1F5FAE]/30 dark:text-[#60A5FA]'
                  }`}
                >
                  {initialChar}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#14233A] dark:text-[#E8EEF7]">
                    {currentUser.name}
                  </p>
                  <p className="tabular-nums truncate text-xs text-[#5D6B82] dark:text-slate-400">
                    {currentUser.role === 'doctor'
                      ? 'المشرف الأكاديمي'
                      : currentUser.role === 'admin'
                      ? currentUser.email
                      : `كود: ${currentUser.code}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
                title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DDE4EF] text-[#5D6B82] transition-colors hover:bg-[#F3F6FB] hover:text-[#14233A] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#24344D] dark:text-slate-300 dark:hover:bg-[#1B2A44]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={logout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDE4EF] px-3 py-2 text-xs font-bold text-[#C8372D] transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:border-[#24344D] dark:text-red-400 dark:hover:bg-red-950/30"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
          {/* Read-Only Preview Banner for Admin View-As Mode */}
          {isPreviewMode && previewRole && (
            <div
              role="region"
              aria-label="شريط وضع المعاينة للقراءة فقط"
              className="no-print border-b border-[#F5A623]/40 bg-[#F5A623]/15 px-4 py-3 text-xs text-[#14233A] sm:px-6 lg:px-8 dark:bg-[#F5A623]/20 dark:text-amber-100"
            >
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-bold">
                  <Eye className="h-4 w-4 shrink-0 text-[#A86A00] dark:text-[#FBBF24]" aria-hidden="true" />
                  <span>
                    وضع المعاينة للقراءة فقط — أنت تستعرض {getRoleBadgeLabel(previewRole)} بصفتك
                    السوبر أدمن، ولا يمكنك تنفيذ إجراءات نيابة عن المستخدمين.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={stopPreview}
                    className="rounded-lg bg-[#14233A] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1F5FAE] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:bg-[#1F5FAE]"
                  >
                    العودة لبوابة السوبر أدمن
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mandatory First-Login Leader Onboarding Banner */}
          {needsRegistration && currentPath !== registrationPath && (
            <div
              role="region"
              aria-label="إلزام إكمال استمارة التسجيل"
              className="no-print border-b border-[#F5A623]/50 bg-[#F5A623]/15 px-4 py-3 text-xs font-bold text-[#A86A00] sm:px-6 lg:px-8 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <div className="mx-auto flex max-w-6xl items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>أكمل استمارة تسجيل بحث التخرج للبدء</span>
              </div>
            </div>
          )}

          {/* Student Project Registration Login Notifications */}
          {activeLoginNotices.length > 0 && (
            <div className="no-print mx-auto mt-4 w-full max-w-6xl space-y-2 px-4 sm:px-6 lg:px-8">
              {activeLoginNotices.map((notice) => (
                <div
                  key={notice.id}
                  role="status"
                  data-testid="student-login-notice"
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#1F5FAE]/30 bg-[#1F5FAE]/10 px-4 py-3 text-sm font-bold text-[#1F5FAE] dark:border-[#60A5FA]/30 dark:bg-[#1F5FAE]/20 dark:text-[#93C5FD]"
                >
                  <div className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 shrink-0 text-[#F5A623]" aria-hidden="true" />
                    <span>{notice.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissLoginNotice(notice.id)}
                    aria-label="إغلاق إشعار التسجيل"
                    className="rounded-lg p-1 text-xs hover:bg-[#1F5FAE]/15"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {toast && (
            <div className="no-print mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold shadow-xs ${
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
                  aria-label="إغلاق الإشعار"
                  className="text-xs underline underline-offset-2"
                >
                  إغلاق
                </button>
              </div>
            </div>
          )}

          <main className="print-main mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>

          <footer className="no-print mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[#DDE4EF]/80 px-4 py-4 text-xs text-[#5D6B82] sm:px-6 lg:px-8 dark:border-[#24344D] dark:text-slate-400">
            <span>معهد الجزيرة العالي — نظام إدارة ومتابعة مشاريع التخرج</span>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="text-[11px] text-[#5D6B82]/70 underline-offset-2 hover:text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-slate-500 dark:hover:text-[#60A5FA]"
            >
              إعادة ضبط البيانات التجريبية
            </button>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="التنقل السفلي"
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#DDE4EF] bg-white px-1 py-1 md:hidden dark:border-[#24344D] dark:bg-[#131E32]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPath === item.path;
          const isLocked = needsRegistration && item.path !== registrationPath;
          return (
            <button
              key={item.path}
              type="button"
              disabled={isLocked}
              onClick={() => {
                if (!isLocked) navigate(item.path);
              }}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1 text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1F5FAE] ${
                isLocked
                  ? 'cursor-not-allowed text-[#5D6B82]/40 opacity-50 dark:text-slate-500'
                  : isActive
                  ? 'text-[#1F5FAE] dark:text-[#60A5FA]'
                  : 'text-[#5D6B82] dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="max-w-[56px] truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <ConfirmDialog
        open={confirmResetOpen}
        title="إعادة ضبط البيانات التجريبية"
        message="سيتم مسح جميع التعديلات المحفوظة واستعادة المهام والتسليمات والاجتماعات الافتراضية. هل ترغب في المتابعة؟"
        confirmLabel="إعادة الضبط"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          resetDemoData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}

