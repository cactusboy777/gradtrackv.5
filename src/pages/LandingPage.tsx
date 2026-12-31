import { useState } from 'react';
import { ArrowLeft, Award, GraduationCap, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { UserRole } from '../data/projectStore';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface PortalOption {
  role: UserRole;
  title: string;
  description: string;
  cta: string;
  icon: typeof GraduationCap;
  iconStyle: string;
}

const PORTALS: PortalOption[] = [
  {
    role: 'student',
    title: 'بوابة الطالب',
    description: 'متابعة المهام المسندة إليك، رفع التسليمات الدورية، والاطلاع على ملاحظات الدكتور المشرف.',
    cta: 'الدخول كبوابة طالب',
    icon: GraduationCap,
    iconStyle: 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]',
  },
  {
    role: 'leader',
    title: 'بوابة قائد الفريق',
    description: 'توزيع المهام على أعضاء الفريق، مراجعة تسليمات الأعضاء، واقتراح مواعيد الاجتماعات.',
    cta: 'الدخول كقائد فريق',
    icon: Users,
    iconStyle: 'bg-[#F5A623]/15 text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]',
  },
  {
    role: 'doctor',
    title: 'بوابة الدكتور المشرف',
    description: 'الإشراف على الفرق، اعتماد المهام والتسليمات، مراجعة الطلبات الجديدة، وإدارة المجموعات.',
    cta: 'الدخول كدكتور مشرف',
    icon: Award,
    iconStyle: 'bg-[#1F5FAE]/10 text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]',
  },
  {
    role: 'admin',
    title: 'بوابة السوبر أدمن',
    description: 'إدارة الحسابات، تخصيص مصفوفة الصلاحيات والأدوار، توزيع الفرق، ومتابعة سجل التدقيق.',
    cta: 'الدخول كسوبر أدمن',
    icon: ShieldCheck,
    iconStyle: 'bg-[#14233A]/10 text-[#14233A] dark:bg-slate-700/60 dark:text-slate-100',
  },
];

export function LandingPage() {
  const { navigate, theme, toggleTheme, resetDemoData } = useStore();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F3F6FB] px-4 py-8 text-[#14233A] dark:bg-[#111B21] dark:text-[#E9EDEF]">
      <div className="mx-auto flex w-full max-w-6xl justify-end">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
          className="flex h-10 items-center gap-2 rounded-xl border border-[#DDE4EF] bg-white px-3.5 text-xs font-semibold text-[#5D6B82] shadow-xs transition-colors hover:text-[#14233A] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#313D45] dark:bg-[#202C33] dark:text-slate-300 dark:hover:text-white"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-[#F5A623]" aria-hidden="true" />
              <span>الوضع الفاتح</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[#1F5FAE]" aria-hidden="true" />
              <span>الوضع الداكن</span>
            </>
          )}
        </button>
      </div>

      <main className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center py-8">
        <div className="rounded-xl border border-[#DDE4EF]/80 bg-white px-6 py-4 shadow-xs">
          <img
            src="/assets/egi-logo.png"
            alt="شعار معهد الجزيرة العالي - ELgazeera Institute"
            className="h-20 w-auto object-contain sm:h-24"
          />
        </div>

        <h1 className="mt-7 text-center text-3xl font-extrabold tracking-tight text-[#14233A] sm:text-4xl dark:text-white">
          منصة متابعة مشاريع التخرج
        </h1>
        <p className="mt-2.5 max-w-2xl text-center text-sm leading-relaxed text-[#5D6B82] sm:text-base dark:text-slate-300">
          معهد الجزيرة العالي — البوابة الموحدة لإدارة المهام والتسليمات والاجتماعات الأكاديمية
        </p>

        <section
          aria-label="اختيار بوابة الدخول"
          className="mt-10 grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <button
                key={portal.role}
                type="button"
                onClick={() => navigate(`/login/${portal.role}`)}
                className="group flex flex-col justify-between rounded-xl border border-[#DDE4EF] bg-white p-6 text-right shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1F5FAE]/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:border-[#313D45] dark:bg-[#202C33] dark:hover:border-[#4C8FE3]"
              >
                <div>
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${portal.iconStyle}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-5 text-lg font-bold text-[#14233A] dark:text-white">
                    {portal.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#5D6B82] dark:text-slate-300">
                    {portal.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#DDE4EF] pt-4 text-sm font-bold text-[#1F5FAE] dark:border-[#313D45] dark:text-[#60A5FA]">
                  <span>{portal.cta}</span>
                  <ArrowLeft
                    className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 pt-6 text-xs text-[#5D6B82] dark:text-slate-400">
        <span>معهد الجزيرة العالي — نظام إدارة ومتابعة مشاريع التخرج ٢٠٢٦</span>
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="text-[11px] text-[#5D6B82]/70 hover:text-[#1F5FAE] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-slate-500 dark:hover:text-[#60A5FA]"
        >
          تحديث البيانات من الخادم
        </button>
      </footer>

      <ConfirmDialog
        open={confirmResetOpen}
        title="تحديث البيانات من الخادم"
        message="سيتم تحديث البيانات المعروضة من قاعدة البيانات المباشرة دون مسح أي بيانات محفوظة. يرجى تسجيل الدخول أولاً لعرض بياناتك."
        confirmLabel="تحديث"
        onConfirm={() => {
          setConfirmResetOpen(false);
          resetDemoData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
