import { AlertTriangle, Eye, History, Inbox, MessageSquare, ShieldCheck, UserCog, Users } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AuditActionType, MAX_GROUP_MEMBERS } from '../../data/projectStore';

const ACTION_TYPE_LABELS: Record<AuditActionType, string> = {
  account_create: 'إنشاء حساب',
  account_edit: 'تعديل حساب',
  account_disable: 'تعطيل حساب',
  account_enable: 'تفعيل حساب',
  password_reset: 'إعادة تعيين كلمة المرور',
  role_change: 'تغيير الدور',
  role_permissions_update: 'تحديث صلاحيات الأدوار',
  role_permissions_reset: 'استعادة الصلاحيات الافتراضية',
  user_permissions_override: 'تخصيص صلاحية فردية',
  user_permissions_clear: 'مسح التخصيصات الفردية',
  team_create: 'إنشاء فريق',
  team_assign_member: 'إسناد/نقل طالب',
  team_leader_change: 'تغيير قائد الفريق',
  team_doctor_change: 'تغيير المشرف الأكاديمي',
  team_chat_member: 'تعديل أعضاء المحادثة',
  registration_update: 'تعديل استمارة تسجيل',
  membership_join: 'انضمام طالب لفريق',
  membership_leave: 'مغادرة طالب للفريق',
  membership_move: 'نقل طالب بين الفرق',
  membership_remove: 'إزالة طالب من الفريق',
  reservation_release: 'تحرير حجوزات تسجيل',
  data_conflict_repaired: 'إصلاح تعارض عضوية',
};

export function AdminHomePage() {
  const { state, currentUser, navigate, startPreview, acknowledgeDataConflict } = useStore();

  if (!currentUser || currentUser.role !== 'admin') return null;

  const unacknowledgedConflicts = (state.dataConflicts ?? []).filter(
    (c) => !c.acknowledgedByIds.includes(currentUser.id)
  );

  const studentCount = state.users.filter((u) => u.role === 'student').length;
  const leaderCount = state.users.filter((u) => u.role === 'leader').length;
  const doctorCount = state.users.filter((u) => u.role === 'doctor').length;
  const adminCount = state.users.filter((u) => u.role === 'admin').length;
  const pendingRequests = state.requests.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#14233A] sm:text-3xl dark:text-white">
            لوحة تحكم السوبر أدمن
          </h1>
          <p className="mt-1 text-sm text-[#5D6B82] dark:text-slate-300">
            إدارة حسابات المنصة، مصفوفة الصلاحيات الديناميكية، توزيع الفرق، وسجل التدقيق.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/admin/permissions')}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>إدارة الأدوار والصلاحيات</span>
        </button>
      </div>

      {unacknowledgedConflicts.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-[#C8372D]/40 bg-[#C8372D]/10 p-4 text-xs text-[#C8372D] dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-200"
        >
          <div className="flex items-center gap-2 font-extrabold">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>تنبيه سلامة البيانات: تم اكتشاف وإصلاح تعارض في عضوية الطلاب تلقائياً</span>
          </div>
          {unacknowledgedConflicts.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-3 py-2 text-[#14233A] dark:bg-[#0F1829] dark:text-slate-100"
            >
              <span>{c.details}</span>
              <button
                type="button"
                onClick={() => acknowledgeDataConflict(c.id)}
                className="shrink-0 rounded-lg bg-[#1F5FAE] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#184c8e]"
              >
                تم الاطلاع
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 4 Primary Admin KPIs */}
      <section
        aria-label="ملخص إحصائيات المنصة"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => navigate('/admin/accounts')}
          className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div>
            <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
              إجمالي الحسابات
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
              {state.users.length}
            </p>
            <p className="tabular-nums mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
              {studentCount} طالب · {leaderCount} قائد · {doctorCount} دكتور · {adminCount} أدمن
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
            <UserCog className="h-5 w-5" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/admin/teams')}
          className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div>
            <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
              الفرق المسجلة
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
              {state.teams.length}
            </p>
            <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
              توزيع الطلاب والقادة والمشرفين
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1D8A5A]/12 text-[#1D8A5A] dark:bg-emerald-950/60 dark:text-emerald-300">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/admin/teams')}
          className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 text-right shadow-xs transition-colors hover:border-[#1F5FAE]/50 dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div>
            <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
              مجموعات المحادثة
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
              {state.teams.length}
            </p>
            <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
              الحد الأقصى {MAX_GROUP_MEMBERS} عضواً لكل مجموعة
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
            <MessageSquare className="h-5 w-5" aria-hidden="true" />
          </div>
        </button>

        <div className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
          <div>
            <p className="text-xs font-bold text-[#5D6B82] dark:text-slate-400">
              طلبات الإشراف المعلقة
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold text-[#14233A] dark:text-white">
              {pendingRequests}
            </p>
            <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">
              بانتظار مراجعة الدكتور المشرف
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      </section>

      {/* Admin Read-Only Portal Preview Switcher */}
      <section
        aria-label="معاينة البوابات للقراءة فقط"
        className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
              <Eye className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
                معاينة البوابات (للقراءة فقط)
              </h2>
              <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                اختبر ظهور الصفحات والأزرار بعد تعديل الصلاحيات بدون تنفيذ إجراءات فعلية.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startPreview('student')}
              className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3.5 py-2 text-xs font-bold text-[#14233A] transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200"
            >
              معاينة بوابة الطالب
            </button>
            <button
              type="button"
              onClick={() => startPreview('leader')}
              className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3.5 py-2 text-xs font-bold text-[#14233A] transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200"
            >
              معاينة بوابة قائد الفريق
            </button>
            <button
              type="button"
              onClick={() => startPreview('doctor')}
              className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3.5 py-2 text-xs font-bold text-[#14233A] transition-colors hover:border-[#1F5FAE] hover:text-[#1F5FAE] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-200"
            >
              معاينة بوابة الدكتور
            </button>
          </div>
        </div>
      </section>

      {/* Recent Audit Log Entries */}
      <section
        aria-label="أحدث سجلات التدقيق"
        className="overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
      >
        <div className="flex items-center justify-between border-b border-[#DDE4EF] px-5 py-4 dark:border-[#24344D]">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-[#14233A] dark:text-white">
              أحدث حركات سجل التدقيق
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/audit')}
            className="text-xs font-bold text-[#1F5FAE] hover:underline dark:text-[#60A5FA]"
          >
            عرض السجل الكامل
          </button>
        </div>

        {state.auditLogs.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#5D6B82] dark:text-slate-400">
            لا توجد حركات مسجلة في سجل التدقيق بعد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-sm">
              <thead className="border-b border-[#DDE4EF] bg-[#F3F6FB] text-xs font-bold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">الوقت</th>
                  <th className="px-4 py-3">المسؤول</th>
                  <th className="px-4 py-3">الإجراء</th>
                  <th className="px-4 py-3">المستهدف</th>
                  <th className="px-4 py-3">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE4EF] dark:divide-[#24344D]">
                {state.auditLogs.slice(0, 6).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#F3F6FB]/50 dark:hover:bg-[#1B2A44]/40"
                  >
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-xs text-[#5D6B82] dark:text-slate-400">
                      {log.timestamp}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[#14233A] dark:text-white">
                      {log.adminName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-[#1F5FAE]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
                        {ACTION_TYPE_LABELS[log.actionType] ?? log.actionType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#14233A] dark:text-slate-200">
                      {log.targetLabel}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5D6B82] dark:text-slate-300">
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
