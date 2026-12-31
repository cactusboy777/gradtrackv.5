import React, { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  KeyRound,
  Plus,
  RotateCcw,
  Search,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useStore } from '../../context/StoreContext';
import {
  PERMISSION_METADATA,
  PermissionKey,
  User,
  UserRole,
  can as canHelper,
  normalizeDigits,
} from '../../data/projectStore';
import { getRoleDisplayName } from '../../utils/formatArabic';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'طالب' },
  { value: 'leader', label: 'قائد فريق' },
  { value: 'doctor', label: 'دكتور مشرف' },
  { value: 'admin', label: 'سوبر أدمن' },
];

function generateTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;
  const pick = (chars: string, count: number) => {
    const arr = new Uint32Array(count);
    crypto.getRandomValues(arr);
    return Array.from(arr, (n) => chars[n % chars.length]).join('');
  };
  const core = pick(upper, 3) + pick(lower, 4) + pick(digits, 3) + pick(symbols, 2) + pick(all, 4);
  const shuffled = core.split('');
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.join('');
}

export function AdminAccountsPage() {
  const {
    state,
    currentUser,
    adminCreateAccount,
    adminEditAccount,
    adminChangeUserRole,
    adminToggleAccountStatus,
    adminResetPassword,
    adminSetUserPermissionOverride,
    adminClearUserOverrides,
  } = useStore();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');

  // Modals & Drawer state
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('student');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    email: string;
    password: string;
  } | null>(null);

  const [editUser, setEditUser] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editError, setEditError] = useState('');

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [roleTarget, setRoleTarget] = useState<{ user: User; nextRole: UserRole } | null>(null);
  const [confirmRoleChange, setConfirmRoleChange] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<User | null>(null);
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    const normQuery = normalizeDigits(query).toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!normQuery) return true;
      return (
        u.name.toLowerCase().includes(normQuery) ||
        u.email.toLowerCase().includes(normQuery) ||
        normalizeDigits(u.code).toLowerCase().includes(normQuery)
      );
    });
  }, [state.users, query, roleFilter, statusFilter]);

  const drawerUser = useMemo(
    () => (drawerUserId ? state.users.find((u) => u.id === drawerUserId) ?? null : null),
    [drawerUserId, state.users]
  );

  if (!currentUser || currentUser.role !== 'admin') return null;

  const getTeamLabel = (teamId: string | null) => {
    if (!teamId) return '—';
    const team = state.teams.find((t) => t.id === teamId);
    return team ? team.code : '—';
  };

  const openAddModal = () => {
    setFormError('');
    setNewPassword(generateTempPassword());
    setAddOpen(true);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    try {
      const passwordToUse = newPassword.trim() || generateTempPassword();
      const res = await adminCreateAccount({
        name: newName,
        email: newEmail,
        code: newCode,
        password: passwordToUse,
        role: newRole,
      });
      if (!res.ok) {
        setFormError(res.error || 'تعذر إنشاء الحساب.');
        return;
      }
      setAddOpen(false);
      setCreatedInfo({ name: newName.trim(), email: newEmail.trim(), password: passwordToUse });
      setNewName('');
      setNewEmail('');
      setNewCode('');
      setNewPassword('');
      setNewRole('student');
      setFormError('');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditModal = (u: User) => {
    setEditUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditCode(u.code);
    setEditError('');
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser || isSaving) return;
    setIsSaving(true);
    try {
      const res = await adminEditAccount(editUser.id, {
        name: editName,
        email: editEmail,
        code: editCode,
      });
      if (!res.ok) {
        setEditError(res.error || 'تعذر تحديث الحساب.');
        return;
      }
      setEditUser(null);
    } finally {
      setIsSaving(false);
    }
  };

  const openResetModal = (u: User) => {
    setResetTarget(u);
    setResetPassword(generateTempPassword());
    setResetError('');
    setResetDone(false);
    setIsResetting(false);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || isResetting) return;
    setResetError('');
    setIsResetting(true);
    try {
      const res = await adminResetPassword(resetTarget.id, resetPassword.trim());
      if (!res.ok) {
        setResetError(res.error || 'تعذر إعادة تعيين كلمة المرور.');
        return;
      }
      setResetDone(true);
    } finally {
      setIsResetting(false);
    }
  };

  const copyToClipboard = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            إدارة الحسابات والصلاحيات الفردية
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            إنشاء وتعديل الحسابات، تغيير الأدوار، تعطيل أو تفعيل الدخول، وتخصيص صلاحيات كل مستخدم بشكل مستقل.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>إضافة حساب جديد</span>
        </button>
      </div>

      {/* Search & Filters Bar */}
      <section className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DDE4EF] bg-white p-4 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]">
        <div className="relative min-w-[240px] flex-1">
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B82]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث بكود الطالب أو الاسم أو البريد..."
            aria-label="البحث بكود الطالب أو الاسم"
            className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/70 py-2 pr-9 pl-3 text-xs text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:bg-white focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="accounts-role-filter" className="text-xs font-bold text-[#5D6B82] dark:text-slate-300">
            الدور:
          </label>
          <select
            id="accounts-role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
            className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
          >
            <option value="all">كل الأدوار</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="accounts-status-filter" className="text-xs font-bold text-[#5D6B82] dark:text-slate-300">
            الحالة:
          </label>
          <select
            id="accounts-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'disabled')}
            className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
          >
            <option value="all">الكل</option>
            <option value="active">نشط</option>
            <option value="disabled">معطّل</option>
          </select>
        </div>
      </section>

      {/* Accounts Table */}
      <section className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#313D45] dark:bg-[#202C33]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-right text-sm">
            <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">الكود</th>
                <th className="px-4 py-3">الاسم</th>
                <th className="px-4 py-3">البريد الجامعي</th>
                <th className="px-4 py-3">الدور</th>
                <th className="px-4 py-3">الفريق</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#313D45]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#5D6B82] dark:text-slate-400">
                    لا توجد حسابات مطابقة للبحث أو التصفية الحالية.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const overrideCount = Object.keys(user.permissionOverrides ?? {}).length;
                  const isSelfAdmin = user.id === currentUser.id;
                  return (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[#F3F6FB]/50 dark:hover:bg-[#374248]/40"
                    >
                      <td className="font-code tabular-nums px-4 py-3.5 text-xs font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                        {user.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#14233A] dark:text-white">
                          {user.name}
                        </div>
                        {overrideCount > 0 && (
                          <span className="mt-0.5 inline-block rounded-md bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                            {overrideCount} صلاحية مخصصة فردياً
                          </span>
                        )}
                      </td>
                      <td className="font-code px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300" dir="ltr">
                        {user.email}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#14233A] dark:text-slate-200">
                        {getRoleDisplayName(user.role)}
                      </td>
                      <td className="font-code px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                        {getTeamLabel(user.teamId)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            user.status === 'active'
                              ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300'
                          }`}
                        >
                          {user.status === 'active' ? 'نشط' : 'معطّل'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#14233A] hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-200"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>تعديل</span>
                          </button>

                          <button
                            type="button"
                            disabled={isSelfAdmin}
                            onClick={() => {
                              setRoleTarget({ user, nextRole: user.role });
                              setConfirmRoleChange(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#14233A] hover:border-[#1F5FAE] hover:text-[#1F5FAE] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-200"
                          >
                            <UserCheck className="h-3 w-3" aria-hidden="true" />
                            <span>تغيير الدور</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDrawerUserId(user.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2.5 py-1 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE] hover:text-white dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]"
                          >
                            <Shield className="h-3 w-3" aria-hidden="true" />
                            <span>تعديل الصلاحيات</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openResetModal(user)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5D6B82] hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-300"
                          >
                            <KeyRound className="h-3 w-3" aria-hidden="true" />
                            <span>تعيين كلمة المرور</span>
                          </button>

                          <button
                            type="button"
                            disabled={isSelfAdmin}
                            onClick={() => setToggleTarget(user)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                              user.status === 'active'
                                ? 'bg-[#C8372D]/10 text-[#C8372D] hover:bg-[#C8372D] hover:text-white dark:bg-red-950/50 dark:text-red-300'
                                : 'bg-[#1D8A5A]/12 text-[#1D8A5A] hover:bg-[#1D8A5A] hover:text-white dark:bg-emerald-950/50 dark:text-emerald-300'
                            }`}
                          >
                            {user.status === 'active' ? (
                              <>
                                <Ban className="h-3 w-3" aria-hidden="true" />
                                <span>تعطيل</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                <span>تفعيل</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Account Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-account-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <div className="flex items-center justify-between">
              <h2 id="add-account-title" className="text-lg font-extrabold text-[#14233A] dark:text-white">
                إضافة حساب جديد
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="mt-4 space-y-3" noValidate>
              <div>
                <label htmlFor="new-acc-name" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  الاسم الكامل *
                </label>
                <input
                  id="new-acc-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="مثال: أحمد محمد حسن"
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-acc-code" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                    الكود الأكاديمي *
                  </label>
                  <input
                    id="new-acc-code"
                    type="text"
                    dir="ltr"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="20220199"
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="new-acc-role" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                    الدور *
                  </label>
                  <select
                    id="new-acc-role"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-acc-email" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  البريد الجامعي *
                </label>
                <input
                  id="new-acc-email"
                  type="email"
                  dir="ltr"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="20220199@gazeera.edu.eg"
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="new-acc-pass" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  كلمة المرور المؤقتة (8 أحرف على الأقل) *
                </label>
                <div className="flex gap-2">
                  <input
                    id="new-acc-pass"
                    type="text"
                    dir="ltr"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateTempPassword())}
                    className="shrink-0 rounded-xl border border-[#DDE4EF] px-3 py-2 text-xs font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/10 dark:border-[#313D45]"
                  >
                    توليد
                  </button>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] disabled:opacity-50 dark:border-[#313D45] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-60"
                >
                  {isSaving ? 'جاري إنشاء الحساب...' : 'حفظ الحساب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Account Modal */}
      {editUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-account-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <div className="flex items-center justify-between">
              <h2 id="edit-account-title" className="text-lg font-extrabold text-[#14233A] dark:text-white">
                تعديل بيانات الحساب
              </h2>
              <button
                type="button"
                onClick={() => setEditUser(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleEditSave} className="mt-4 space-y-3" noValidate>
              <div>
                <label htmlFor="edit-acc-name" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  الاسم *
                </label>
                <input
                  id="edit-acc-name"
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="edit-acc-code" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  الكود الأكاديمي *
                </label>
                <input
                  id="edit-acc-code"
                  type="text"
                  dir="ltr"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="edit-acc-email" className="mb-1 block text-xs font-bold text-[#14233A] dark:text-slate-200">
                  البريد الجامعي *
                </label>
                <input
                  id="edit-acc-email"
                  type="email"
                  dir="ltr"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                />
              </div>

              {editError && (
                <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditUser(null)}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] disabled:opacity-50 dark:border-[#313D45] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-60"
                >
                  {isSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Show created account temp password once */}
      {createdInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="created-account-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <h2 id="created-account-title" className="text-lg font-extrabold text-[#1D8A5A] dark:text-emerald-300">
              تم إنشاء الحساب بنجاح
            </h2>
            <p className="mt-2 text-xs text-[#5D6B82] dark:text-slate-300">
              الحساب: <strong>{createdInfo.name}</strong> — <span dir="ltr">{createdInfo.email}</span>
            </p>
            <div className="mt-4 rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/10 p-4">
              <p className="text-xs font-bold text-[#A86A00] dark:text-amber-300">
                كلمة المرور المؤقتة (احتفظ بها الآن، لن تظهر مرة أخرى بعد الإغلاق):
              </p>
              <div className="mt-2 flex items-center justify-between gap-2" dir="ltr">
                <code className="font-code text-base font-extrabold text-[#14233A] dark:text-white">
                  {createdInfo.password}
                </code>
                <button
                  type="button"
                  onClick={() => void copyToClipboard(createdInfo.password, 'created')}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE] px-3 py-1.5 text-xs font-bold text-white"
                >
                  {copiedKey === 'created' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'created' ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setCreatedInfo(null)}
                className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-password-title"
        >
          <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <div className="flex items-center justify-between">
              <h2 id="reset-password-title" className="text-lg font-extrabold text-[#14233A] dark:text-white">
                إعادة تعيين كلمة مرور: {resetTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setResetTarget(null);
                  setResetPassword('');
                }}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-[#5D6B82] hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {resetDone ? (
              <div className="mt-4 space-y-4">
                <p className="text-xs font-bold text-[#1D8A5A] dark:text-emerald-300">
                  تم تغيير كلمة المرور في نظام الدخول بنجاح.
                </p>
                <div className="rounded-xl border border-[#F5A623]/40 bg-[#F5A623]/10 p-4">
                  <p className="text-xs font-bold text-[#A86A00] dark:text-amber-300">
                    كلمة المرور المؤقتة الجديدة (تظهر مرة واحدة فقط):
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2" dir="ltr">
                    <code className="font-code text-base font-extrabold text-[#14233A] dark:text-white">
                      {resetPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyToClipboard(resetPassword, 'reset')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {copiedKey === 'reset' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedKey === 'reset' ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget(null);
                      setResetPassword('');
                      setResetDone(false);
                    }}
                    className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="mt-4 space-y-3">
                <p className="text-xs text-[#5D6B82] dark:text-slate-300">
                  سيتم تغيير كلمة المرور فوراً لحساب <span dir="ltr">{resetTarget.email}</span>، ويجب ألا تقل عن 8 أحرف.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    aria-label="كلمة المرور المؤقتة الجديدة"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-left text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setResetPassword(generateTempPassword())}
                    className="shrink-0 rounded-xl border border-[#DDE4EF] px-3 py-2 text-xs font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/10 dark:border-[#313D45]"
                  >
                    توليد
                  </button>
                </div>
                {resetError && (
                  <p role="alert" className="text-xs font-bold text-[#C8372D] dark:text-red-300">
                    {resetError}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isResetting}
                    onClick={() => {
                      setResetTarget(null);
                      setResetPassword('');
                    }}
                    className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] disabled:opacity-50 dark:border-[#313D45] dark:text-slate-300"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-60"
                  >
                    {isResetting ? 'جاري التغيير...' : 'تأكيد إعادة التعيين'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Role Picker Modal */}
      {roleTarget && !confirmRoleChange && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
            <h2 id="role-modal-title" className="text-base font-extrabold text-[#14233A] dark:text-white">
              تغيير دور: {roleTarget.user.name}
            </h2>
            <p className="mt-1 text-xs text-[#5D6B82] dark:text-slate-400">
              الدور الحالي: {getRoleDisplayName(roleTarget.user.role)}
            </p>
            <select
              aria-label="اختيار الدور الجديد"
              value={roleTarget.nextRole}
              onChange={(e) =>
                setRoleTarget((prev) =>
                  prev ? { ...prev, nextRole: e.target.value as UserRole } : null
                )
              }
              className="mt-4 w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRoleTarget(null)}
                className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] dark:border-[#313D45] dark:text-slate-300"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  if (roleTarget.nextRole === roleTarget.user.role) {
                    setRoleTarget(null);
                    return;
                  }
                  setConfirmRoleChange(true);
                }}
                className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
              >
                متابعة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Role Change */}
      <ConfirmDialog
        open={Boolean(roleTarget && confirmRoleChange)}
        title="تأكيد تغيير الدور"
        message={`هل تريد تغيير دور "${roleTarget?.user.name ?? ''}" إلى "${
          roleTarget ? getRoleDisplayName(roleTarget.nextRole) : ''
        }"؟ سيتم تطبيق صلاحيات الدور الجديد فوراً.`}
        confirmLabel="تأكيد تغيير الدور"
        variant="primary"
        onConfirm={() => {
          if (roleTarget) {
            adminChangeUserRole(roleTarget.user.id, roleTarget.nextRole);
          }
          setRoleTarget(null);
          setConfirmRoleChange(false);
        }}
        onCancel={() => {
          setConfirmRoleChange(false);
          setRoleTarget(null);
        }}
      />

      {/* Confirm Disable / Enable Account */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.status === 'active' ? 'تأكيد تعطيل الحساب' : 'تأكيد تفعيل الحساب'}
        message={
          toggleTarget?.status === 'active'
            ? `هل أنت متأكد من تعطيل حساب "${toggleTarget?.name ?? ''}"؟ سيتم منعه من تسجيل الدخول إلى المنصة.`
            : `هل تريد إعادة تفعيل حساب "${toggleTarget?.name ?? ''}" والسماح له بتسجيل الدخول؟`
        }
        confirmLabel={toggleTarget?.status === 'active' ? 'تعطيل الحساب' : 'تفعيل الحساب'}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
        onConfirm={() => {
          if (toggleTarget) void adminToggleAccountStatus(toggleTarget.id);
          setToggleTarget(null);
        }}
        onCancel={() => setToggleTarget(null)}
      />

      {/* Per-User Permissions Drawer */}
      {drawerUser && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-perms-drawer-title"
        >
          <div className="flex h-full w-full max-w-lg flex-col border-r border-[#DDE4EF] bg-white shadow-2xl dark:border-[#313D45] dark:bg-[#202C33]">
            <div className="flex items-start justify-between gap-3 border-b border-[#DDE4EF] p-5 dark:border-[#313D45]">
              <div>
                <h2
                  id="user-perms-drawer-title"
                  className="text-lg font-extrabold text-[#14233A] dark:text-white"
                >
                  صلاحيات المستخدم: {drawerUser.name}
                </h2>
                <p className="mt-1 text-xs text-[#5D6B82] dark:text-slate-400">
                  الدور: {getRoleDisplayName(drawerUser.role)} · الكود: {drawerUser.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerUserId(null)}
                aria-label="إغلاق درج الصلاحيات"
                className="rounded-lg p-1.5 text-[#5D6B82] hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-[#DDE4EF] bg-[#F3F6FB]/70 px-5 py-3 dark:border-[#313D45] dark:bg-[#2A3942]">
              <span className="text-xs font-semibold text-[#5D6B82] dark:text-slate-300">
                تجاوزات هذا الحساب:{' '}
                <strong className="tabular-nums text-[#14233A] dark:text-white">
                  {Object.keys(drawerUser.permissionOverrides ?? {}).length}
                </strong>
              </span>
              {drawerUser.role !== 'admin' && (
                <button
                  type="button"
                  disabled={Object.keys(drawerUser.permissionOverrides ?? {}).length === 0}
                  onClick={() => adminClearUserOverrides(drawerUser.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE4EF] bg-white px-3 py-1.5 text-xs font-bold text-[#14233A] transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#313D45] dark:bg-[#202C33] dark:text-slate-200"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مسح التخصيصات</span>
                </button>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {drawerUser.role === 'admin' ? (
                <div className="rounded-xl border border-[#1F5FAE]/30 bg-[#1F5FAE]/8 p-4 text-xs font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                  حساب السوبر أدمن يمتلك جميع الصلاحيات بشكل دائم ومقفل ولا يمكن تعديلها.
                </div>
              ) : (
                PERMISSION_METADATA.map((perm) => {
                  const roleDefault =
                    state.rolePermissions[drawerUser.role]?.includes(perm.key) ?? false;
                  const overrideVal = drawerUser.permissionOverrides?.[perm.key];
                  const hasOverride = typeof overrideVal === 'boolean';
                  const effective = canHelper(drawerUser, perm.key, state.rolePermissions);
                  const mode: 'inherit' | 'grant' | 'revoke' = !hasOverride
                    ? 'inherit'
                    : overrideVal
                    ? 'grant'
                    : 'revoke';

                  return (
                    <div
                      key={perm.key}
                      className={`rounded-xl border p-3.5 ${
                        hasOverride
                          ? 'border-[#F5A623]/60 bg-[#F5A623]/5 dark:border-[#F5A623]/40 dark:bg-[#F5A623]/10'
                          : 'border-[#DDE4EF] bg-white dark:border-[#313D45] dark:bg-[#2A3942]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold text-[#14233A] dark:text-white">
                              {perm.label}
                            </span>
                            <span className="rounded-md bg-[#F3F6FB] px-2 py-0.5 text-[10px] font-bold text-[#5D6B82] dark:bg-[#202C33] dark:text-slate-400">
                              {perm.moduleLabel}
                            </span>
                            {hasOverride && (
                              <span className="rounded-md bg-[#F5A623]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#A86A00] dark:text-[#FBBF24]">
                                معدّلة فردياً
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
                            افتراضي الدور: {roleDefault ? 'مفعّلة' : 'غير مفعّلة'} · الفعّالة الآن:{' '}
                            <strong
                              className={
                                effective
                                  ? 'text-[#1D8A5A] dark:text-emerald-400'
                                  : 'text-[#C8372D] dark:text-red-400'
                              }
                            >
                              {effective ? 'مسموح' : 'ممنوع'}
                            </strong>
                          </p>
                        </div>

                        <select
                          aria-label={`تخصيص صلاحية ${perm.label}`}
                          value={mode}
                          onChange={(e) => {
                            const val = e.target.value as 'inherit' | 'grant' | 'revoke';
                            const nextOverride: boolean | null =
                              val === 'inherit' ? null : val === 'grant';
                            adminSetUserPermissionOverride(
                              drawerUser.id,
                              perm.key as PermissionKey,
                              nextOverride
                            );
                          }}
                          className="rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#202C33] dark:text-white"
                        >
                          <option value="inherit">افتراضي الدور</option>
                          <option value="grant">منح (استثناء)</option>
                          <option value="revoke">سحب (استثناء)</option>
                        </select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
