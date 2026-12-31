import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { UserRole } from '../data/projectStore';
import { getRoleBadgeLabel } from '../utils/formatArabic';

const ROLE_META: Record<
  UserRole,
  { subtitle: string; placeholder: string; icon: typeof GraduationCap }
> = {
  student: {
    subtitle: 'بيانات الطالب المسجل في فريق مشروع التخرج',
    placeholder: 'كود الطالب أو البريد الجامعي',
    icon: GraduationCap,
  },
  leader: {
    subtitle: 'حساب قائد فريق مشروع التخرج',
    placeholder: 'كود قائد الفريق أو البريد الجامعي',
    icon: Users,
  },
  doctor: {
    subtitle: 'حساب المشرف الأكاديمي على مشاريع التخرج',
    placeholder: 'كود المشرف أو البريد الجامعي',
    icon: Award,
  },
  admin: {
    subtitle: 'حساب إدارة المنصة والأدوار والصلاحيات والفرق',
    placeholder: 'البريد الإلكتروني للمشرف أو الكود الإداري',
    icon: ShieldCheck,
  },
};

export function LoginPage({ role }: { role: UserRole }) {
  const { login, navigate } = useStore();
  const meta = ROLE_META[role];
  const RoleIcon = meta.icon;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIdentifier('');
    setPassword('');
    setErrorMsg('');
    setIsSubmitting(false);
  }, [role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!identifier.trim()) {
      setErrorMsg('يرجى إدخال البريد الجامعي أو الكود الأكاديمي.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('يرجى إدخال كلمة المرور.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await login(role, identifier, password, rememberMe);
      if (!res.ok) {
        setErrorMsg(res.error || 'تعذر تسجيل الدخول.');
        return;
      }
      setErrorMsg('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextRole: UserRole =
    role === 'student'
      ? 'leader'
      : role === 'leader'
      ? 'doctor'
      : role === 'doctor'
      ? 'admin'
      : 'student';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F3F6FB] px-4 py-8 text-[#14233A] dark:bg-[#111B21] dark:text-[#E9EDEF]">
      <div className="w-full max-w-md rounded-xl border border-[#DDE4EF] bg-white p-6 shadow-sm sm:p-8 dark:border-[#313D45] dark:bg-[#202C33]">
        <div className="flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#5D6B82] hover:text-[#1F5FAE] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-slate-300 dark:hover:text-[#60A5FA]"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>العودة إلى اختيار البوابات</span>
          </button>
          <span className="font-semibold text-[#5D6B82] dark:text-slate-400">
            العام الأكاديمي ٢٠٢٦
          </span>
        </div>

        <div className="mt-6 flex justify-center">
          <div className="rounded-xl border border-[#DDE4EF]/60 bg-white px-6 py-3 shadow-xs">
            <img
              src="/assets/egi-logo.png"
              alt="شعار معهد الجزيرة العالي - ELgazeera Institute"
              className="h-14 w-auto object-contain sm:h-16"
              style={{ imageRendering: 'auto' }}
            />
          </div>
        </div>

        <h1 className="mt-4 text-center text-2xl font-extrabold text-[#1F5FAE] dark:text-[#60A5FA]">
          تسجيل الدخول إلى النظام الأكاديمي
        </h1>
        <p className="mt-1 mb-6 text-center text-xs text-[#5D6B82] dark:text-slate-300">
          {meta.subtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-identifier"
              className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              <span>البريد الجامعي أو الكود الأكاديمي *</span>
            </label>
            <div className="relative">
              <UserCheck
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B82]"
                aria-hidden="true"
              />
              <input
                id="login-identifier"
                type="text"
                dir="ltr"
                placeholder={meta.placeholder}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                className="w-full rounded-xl border border-[#DDE4EF] bg-white py-2.5 pr-10 pl-3 text-left text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-bold text-[#14233A] dark:text-slate-200"
            >
              كلمة المرور *
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B82]"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4EF] bg-white py-2.5 pr-10 pl-10 text-left text-sm text-[#14233A] focus:border-[#1F5FAE] focus:outline-none focus:ring-2 focus:ring-[#1F5FAE]/20 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#5D6B82] hover:text-[#14233A] focus-visible:outline-2 focus-visible:outline-[#1F5FAE] dark:text-slate-400 dark:hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <label
            htmlFor="login-remember-me"
            className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#14233A] dark:text-slate-200"
          >
            <input
              id="login-remember-me"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-[#DDE4EF] accent-[#1F5FAE]"
            />
            <span>تذكرني — البقاء مسجلاً عند إغلاق المتصفح</span>
          </label>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-[#C8372D]/30 bg-[#C8372D]/10 px-3 py-2 text-xs font-bold text-[#C8372D] dark:text-red-300"
            >
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5FAE]"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'جاري التحقق من البيانات...' : 'تسجيل الدخول إلى المنصة'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
