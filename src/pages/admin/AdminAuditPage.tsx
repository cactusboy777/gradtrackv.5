import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AuditActionType } from '../../data/projectStore';

const ACTION_OPTIONS: { value: AuditActionType | 'all'; label: string }[] = [
  { value: 'all', label: 'كل الإجراءات' },
  { value: 'account_create', label: 'إنشاء حساب' },
  { value: 'account_edit', label: 'تعديل حساب' },
  { value: 'account_disable', label: 'تعطيل حساب' },
  { value: 'account_enable', label: 'تفعيل حساب' },
  { value: 'password_reset', label: 'إعادة تعيين كلمة المرور' },
  { value: 'role_change', label: 'تغيير الدور' },
  { value: 'role_permissions_update', label: 'تحديث صلاحيات الأدوار' },
  { value: 'role_permissions_reset', label: 'استعادة الصلاحيات الافتراضية' },
  { value: 'user_permissions_override', label: 'تخصيص صلاحية فردية' },
  { value: 'user_permissions_clear', label: 'مسح التخصيصات الفردية' },
  { value: 'team_create', label: 'إنشاء فريق' },
  { value: 'team_assign_member', label: 'إسناد/نقل طالب' },
  { value: 'team_leader_change', label: 'تغيير قائد الفريق' },
  { value: 'team_doctor_change', label: 'تغيير المشرف الأكاديمي' },
  { value: 'team_chat_member', label: 'تعديل أعضاء المحادثة' },
  { value: 'registration_update', label: 'تعديل استمارة تسجيل' },
  { value: 'membership_join', label: 'انضمام طالب لفريق' },
  { value: 'membership_leave', label: 'مغادرة طالب للفريق' },
  { value: 'membership_move', label: 'نقل طالب بين الفرق' },
  { value: 'membership_remove', label: 'إزالة طالب من الفريق' },
  { value: 'reservation_release', label: 'تحرير حجوزات تسجيل' },
  { value: 'data_conflict_repaired', label: 'إصلاح تعارض عضوية' },
];

export function AdminAuditPage() {
  const { state, currentUser } = useStore();
  const [actionFilter, setActionFilter] = useState<AuditActionType | 'all'>('all');
  const [userFilter, setUserFilter] = useState<string>('all');

  const filteredLogs = useMemo(() => {
    return state.auditLogs.filter((entry) => {
      if (actionFilter !== 'all' && entry.actionType !== actionFilter) return false;
      if (
        userFilter !== 'all' &&
        entry.targetUserId !== userFilter &&
        entry.adminId !== userFilter
      ) {
        return false;
      }
      return true;
    });
  }, [state.auditLogs, actionFilter, userFilter]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  const getActionLabel = (type: AuditActionType) =>
    ACTION_OPTIONS.find((a) => a.value === type)?.label ?? type;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
          سجل التدقيق والعمليات الإدارية
        </h1>
        <p className="mt-1.5 text-sm text-[#5D6B82] dark:text-slate-300">
          توثيق كامل لكل تغييرات الصلاحيات، الأدوار، الحسابات، وتوزيع الفرق والقادة.
        </p>
      </div>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-4 rounded-xl border border-[#DDE4EF] bg-white p-4 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
        <div className="flex items-center gap-2">
          <label
            htmlFor="audit-action-filter"
            className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
          >
            نوع الإجراء:
          </label>
          <select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AuditActionType | 'all')}
            className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="audit-user-filter"
            className="text-xs font-bold text-[#5D6B82] dark:text-slate-300"
          >
            المستخدم:
          </label>
          <select
            id="audit-user-filter"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs font-semibold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
          >
            <option value="all">جميع المستخدمين</option>
            {state.users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.code})
              </option>
            ))}
          </select>
        </div>

        <span className="tabular-nums mr-auto text-xs font-bold text-[#5D6B82] dark:text-slate-400">
          إجمالي السجلات: {filteredLogs.length}
        </span>
      </section>

      {/* Audit Table */}
      <section className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center text-sm text-[#5D6B82] dark:text-slate-400">
            <History className="h-6 w-6 opacity-60" aria-hidden="true" />
            <p>لا توجد سجلات تدقيق مطابقة للتصفية الحالية.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-sm">
              <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">الوقت</th>
                  <th className="px-4 py-3">المسؤول</th>
                  <th className="px-4 py-3">نوع الإجراء</th>
                  <th className="px-4 py-3">المستهدف</th>
                  <th className="px-4 py-3">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F3F6FB]/50 dark:hover:bg-[#1B2A44]/40"
                  >
                    <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-400">
                      {log.timestamp}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#14233A] dark:text-white">
                      {log.adminName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-[#1F5FAE]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
                        {getActionLabel(log.actionType)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-[#14233A] dark:text-slate-200">
                      {log.targetLabel}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5D6B82] dark:text-slate-300">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
