import React, { useEffect, useState } from 'react';
import { Lock, RotateCcw, Save } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useStore } from '../../context/StoreContext';
import {
  PERMISSION_METADATA,
  PermissionKey,
  PermissionModule,
  RolePermissionMap,
  UserRole,
} from '../../data/projectStore';

const MODULES_ORDER: { id: PermissionModule; label: string }[] = [
  { id: 'registration', label: 'استمارة التسجيل' },
  { id: 'tasks', label: 'المهام' },
  { id: 'submissions', label: 'التسليمات' },
  { id: 'meetings', label: 'الاجتماعات' },
  { id: 'chat', label: 'المحادثة الجماعية' },
  { id: 'requests', label: 'الطلبات الجديدة' },
  { id: 'feedback', label: 'ملاحظات المشرف' },
];

const EDITABLE_ROLES: { role: Exclude<UserRole, 'admin'>; label: string }[] = [
  { role: 'student', label: 'الطالب' },
  { role: 'leader', label: 'قائد الفريق' },
  { role: 'doctor', label: 'الدكتور المشرف' },
];

export function AdminPermissionsPage() {
  const {
    state,
    currentUser,
    adminSaveRolePermissions,
    adminResetRolePermissions,
  } = useStore();

  const [draft, setDraft] = useState<RolePermissionMap>(() => ({
    student: [...state.rolePermissions.student],
    leader: [...state.rolePermissions.leader],
    doctor: [...state.rolePermissions.doctor],
    admin: [...state.rolePermissions.admin],
  }));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setDraft({
      student: [...state.rolePermissions.student],
      leader: [...state.rolePermissions.leader],
      doctor: [...state.rolePermissions.doctor],
      admin: [...state.rolePermissions.admin],
    });
  }, [state.rolePermissions]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  const togglePermission = (role: Exclude<UserRole, 'admin'>, key: PermissionKey) => {
    setDraft((prev) => {
      const current = prev[role] ?? [];
      const exists = current.includes(key);
      return {
        ...prev,
        [role]: exists ? current.filter((k) => k !== key) : [...current, key],
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            الأدوار ومصفوفة الصلاحيات
          </h1>
          <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
            تحكّم بصلاحيات كل دور على مستوى الوحدات. تنعكس التغييرات المحفوظة فوراً على القوائم والأزرار وحماية الصفحات.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDE4EF] bg-white px-4 py-2.5 text-xs font-bold text-[#14233A] transition-colors hover:border-[#C8372D] hover:text-[#C8372D] dark:border-[#24344D] dark:bg-[#131E32] dark:text-slate-200"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>استعادة الافتراضي</span>
          </button>

          <button
            type="button"
            onClick={() => adminSaveRolePermissions(draft)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>حفظ التعديلات</span>
          </button>
        </div>
      </div>

      {/* Permissions Matrix Table */}
      <section
        aria-label="مصفوفة الصلاحيات حسب الدور"
        className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
              <tr>
                <th className="px-5 py-3.5">الصلاحية والوصف</th>
                {EDITABLE_ROLES.map((r) => (
                  <th key={r.role} className="px-4 py-3.5 text-center">
                    {r.label}
                  </th>
                ))}
                <th className="px-4 py-3.5 text-center">
                  <span className="inline-flex items-center justify-center gap-1">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>السوبر أدمن</span>
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
              {MODULES_ORDER.map((mod) => {
                const modPerms = PERMISSION_METADATA.filter((p) => p.module === mod.id);
                return (
                  <React.Fragment key={mod.id}>
                    <tr
                      className="bg-[#F3F6FB]/80 dark:bg-[#0F1829]/80"
                    >
                      <td
                        colSpan={5}
                        className="px-5 py-2 text-xs font-extrabold text-[#1F5FAE] dark:text-[#60A5FA]"
                      >
                        وحدة: {mod.label}
                      </td>
                    </tr>
                    {modPerms.map((perm) => (
                      <tr
                        key={perm.key}
                        className="hover:bg-[#F3F6FB]/40 dark:hover:bg-[#1B2A44]/40"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#14233A] dark:text-white">
                              {perm.label}
                            </span>
                            <span className="font-code text-[10px] text-[#5D6B82] dark:text-slate-400">
                              {perm.key}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5D6B82] dark:text-slate-400">
                            {perm.description}
                          </p>
                        </td>

                        {EDITABLE_ROLES.map((col) => {
                          const checked = draft[col.role]?.includes(perm.key) ?? false;
                          return (
                            <td key={`${col.role}-${perm.key}`} className="px-4 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => togglePermission(col.role, perm.key)}
                                aria-label={`${perm.label} لدور ${col.label}`}
                                className="h-4 w-4 cursor-pointer rounded border-[#DDE4EF] accent-[#1F5FAE]"
                              />
                            </td>
                          );
                        })}

                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked
                            disabled
                            aria-label={`${perm.label} لدور السوبر أدمن (مقفل)`}
                            className="h-4 w-4 cursor-not-allowed rounded accent-[#14233A] opacity-60"
                          />
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="استعادة الصلاحيات الافتراضية"
        message="هل تريد استعادة مصفوفة الصلاحيات الافتراضية لجميع الأدوار؟ سيتم تطبيق الإعدادات الأصلية للمنصة فوراً."
        confirmLabel="استعادة الافتراضي"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          adminResetRolePermissions();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
