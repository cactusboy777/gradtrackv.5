import React, { useMemo, useRef, useState } from 'react';
import { Camera, KeyRound, Lock, Search, Trash2, UserCircle, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { User } from '../data/projectStore';
import { AVATARS_BUCKET, getPrivateFileSignedUrl } from '../data/supabaseSync';
import { getRoleBadgeLabel } from '../utils/formatArabic';

function Avatar({ path, name, size = 'md' }: { path?: string; name: string; size?: 'md' | 'lg' }) {
  const [url, setUrl] = useState<string | null>(null);
  React.useEffect(() => {
    if (!path) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    void getPrivateFileSignedUrl(AVATARS_BUCKET, path, 3600)
      .then((next) => {
        if (!cancelled) setUrl(next);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);
  const dimension = size === 'lg' ? 'h-20 w-20 text-2xl' : 'h-10 w-10 text-sm';
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1F5FAE] font-extrabold text-white ${dimension}`}
    >
      {url ? <img src={url} alt={`صورة ${name}`} className="h-full w-full object-cover" /> : name.charAt(0)}
    </div>
  );
}

export function ProfilePage() {
  const {
    state,
    currentUser,
    effectiveUser,
    isPreviewMode,
    updateProfileSelf,
    updateProfilePhone,
    changeOwnPassword,
  } = useStore();

  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [phone, setPhone] = useState(
    (state.profilePrivate ?? []).find((p) => p.userId === currentUser?.id)?.phone ?? ''
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [selectedOtherId, setSelectedOtherId] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const myPhone = (state.profilePrivate ?? []).find((p) => p.userId === currentUser?.id)?.phone ?? '';
  const me = state.users.find((u) => u.id === currentUser?.id) ?? currentUser;

  const others = useMemo(() => {
    const q = directoryQuery.trim().toLowerCase();
    return state.users
      .filter((u) => u.id !== currentUser?.id)
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.code.toLowerCase().includes(q))
      .slice(0, 40);
  }, [state.users, currentUser, directoryQuery]);

  const selectedOther: User | undefined = others.find((u) => u.id === selectedOtherId);
  const otherTeam = selectedOther?.teamId
    ? state.teams.find((t) => t.id === selectedOther.teamId)
    : undefined;

  if (!currentUser || !me) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfileSelf({
        ...(avatarFile ? { avatarFile } : {}),
        ...(removeAvatar ? { removeAvatar: true } : {}),
        bio,
      });
      setAvatarFile(null);
      setRemoveAvatar(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfilePhone(phone);
    if (res.ok) setPhone((state.profilePrivate ?? []).find((p) => p.userId === currentUser.id)?.phone ?? '');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return;
    setBusy(true);
    try {
      const res = await changeOwnPassword(currentPassword, newPassword);
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <UserCircle className="h-6 w-6 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
        <div>
          <h1 className="text-lg font-extrabold text-[#14233A] dark:text-white">الملف الشخصي</h1>
          <p className="text-xs text-[#5D6B82] dark:text-slate-400">
            بياناتك الخاصة، ورقم الموبايل لا يظهر لأي شخص غيرك أو غير الأدمن
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="space-y-5 lg:col-span-7">
          {/* My profile */}
          <div className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
            <div className="mb-4 flex flex-wrap items-center gap-4">
              <Avatar path={avatarFile ? undefined : removeAvatar ? undefined : me.avatarPath} name={me.name} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="text-base font-extrabold text-[#14233A] dark:text-white">{me.name}</p>
                <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                  {getRoleBadgeLabel(me.role)} · {me.code ? `كود: ${me.code}` : me.email}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      setAvatarFile(e.target.files?.[0] ?? null);
                      setRemoveAvatar(false);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={isPreviewMode || busy}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F5FAE]/10 px-3 py-1.5 text-xs font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/20 disabled:opacity-50 dark:text-[#60A5FA]"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{me.avatarPath ? 'تغيير الصورة' : 'إضافة صورة (اختياري)'}</span>
                  </button>
                  {me.avatarPath && !isPreviewMode && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRemoveAvatar(true);
                        setAvatarFile(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D]/10 px-2.5 py-1.5 text-xs font-bold text-[#C8372D] hover:bg-[#C8372D]/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>إزالة</span>
                    </button>
                  )}
                  {avatarFile && (
                    <span className="text-[11px] font-bold text-[#1D8A5A] dark:text-emerald-300">
                      تم اختيار صورة جديدة
                    </span>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-1 block text-xs font-bold text-[#5D6B82] dark:text-slate-300"
                >
                  نبذة عنك (اختياري)
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  maxLength={300}
                  disabled={isPreviewMode || busy}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="اكتب نبذة مختصرة..."
                  className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={isPreviewMode || busy}
                className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-50"
              >
                حفظ الصورة والنبذة
              </button>
            </form>
          </div>

          {/* Private phone */}
          <form
            onSubmit={handleSavePhone}
            className="space-y-3 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#14233A] dark:text-white">
              <Lock className="h-4 w-4 text-[#A86A00] dark:text-[#FBBF24]" aria-hidden="true" />
              <span>رقم الموبايل (خاص)</span>
            </div>
            <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
              لا يظهر لغيرك، ولا يظهر في صفحات الآخرين.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                aria-label="رقم الموبايل الخاص"
                disabled={isPreviewMode || busy}
                className="min-w-0 flex-1 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              />
              <button
                type="submit"
                disabled={isPreviewMode || busy}
                className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-50"
              >
                حفظ الرقم
              </button>
            </div>
            {myPhone && (
              <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
                الرقم المحفوظ: <span dir="ltr" className="tabular-nums font-bold">{myPhone}</span>
              </p>
            )}
          </form>

          {/* Change password */}
          <form
            onSubmit={handleChangePassword}
            className="space-y-3 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#14233A] dark:text-white">
              <KeyRound className="h-4 w-4 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>تغيير كلمة السر</span>
            </div>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="كلمة السر الحالية"
              aria-label="كلمة السر الحالية"
              required
              disabled={isPreviewMode || busy}
              className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="كلمة السر الجديدة (8 حروف على الأقل)"
              aria-label="كلمة السر الجديدة"
              required
              minLength={8}
              disabled={isPreviewMode || busy}
              className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="تأكيد كلمة السر الجديدة"
              aria-label="تأكيد كلمة السر الجديدة"
              required
              minLength={8}
              disabled={isPreviewMode || busy}
              className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            />
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-[11px] font-bold text-[#C8372D]">كلمتا السر الجديدتان غير متطابقتين.</p>
            )}
            <button
              type="submit"
              disabled={isPreviewMode || busy || !currentPassword || !newPassword || newPassword !== confirmPassword}
              className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e] disabled:opacity-50"
            >
              تغيير كلمة السر
            </button>
          </form>
        </section>

        {/* Others' profiles (read-only, no phone) */}
        <section className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs lg:col-span-5 dark:border-[#24344D] dark:bg-[#131E32]">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              بروفايلات الآخرين (للعرض فقط)
            </h2>
          </div>
          <div className="relative mb-3">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B82]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={directoryQuery}
              onChange={(e) => setDirectoryQuery(e.target.value)}
              placeholder="ابحث بالاسم أو الكود..."
              aria-label="البحث في البروفايلات"
              className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] py-2 pr-9 pl-3 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
            />
          </div>

          {selectedOther ? (
            <div className="space-y-3 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/60 p-4 dark:border-[#24344D] dark:bg-[#0F1829]">
              <div className="flex items-center gap-3">
                <Avatar path={selectedOther.avatarPath} name={selectedOther.name} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#14233A] dark:text-white">
                    {selectedOther.name}
                  </p>
                  <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                    {getRoleBadgeLabel(selectedOther.role)}
                    {selectedOther.code ? ` · كود: ${selectedOther.code}` : ''}
                  </p>
                </div>
              </div>
              <dl className="space-y-1.5 text-xs text-[#5D6B82] dark:text-slate-300">
                <div>
                  <dt className="font-bold text-[#14233A] dark:text-white">القسم:</dt>{' '}
                  <dd className="inline">{selectedOther.department}</dd>
                </div>
                {otherTeam && (
                  <div>
                    <dt className="font-bold text-[#14233A] dark:text-white">الفريق:</dt>{' '}
                    <dd className="inline">
                      {otherTeam.code} — {otherTeam.title}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="font-bold text-[#14233A] dark:text-white">النبذة:</dt>{' '}
                  <dd className="inline">{selectedOther.bio || 'لا توجد نبذة.'}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => setSelectedOtherId(null)}
                className="rounded-lg border border-[#DDE4EF] px-3 py-1.5 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/10 dark:border-[#24344D] dark:text-[#60A5FA]"
              >
                العودة للقائمة
              </button>
            </div>
          ) : (
            <ul className="max-h-[520px] divide-y divide-[#DDE4EF] overflow-y-auto dark:divide-[#24344D]">
              {others.length === 0 ? (
                <li className="py-6 text-center text-xs text-[#5D6B82] dark:text-slate-400">
                  لا توجد نتائج.
                </li>
              ) : (
                others.map((person) => (
                  <li key={person.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedOtherId(person.id)}
                      className="flex w-full items-center gap-2.5 py-2.5 text-right hover:bg-[#F3F6FB]/70 dark:hover:bg-[#0F1829]"
                    >
                      <Avatar path={person.avatarPath} name={person.name} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#14233A] dark:text-white">
                          {person.name}
                        </p>
                        <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
                          {getRoleBadgeLabel(person.role)}
                          {person.code ? ` · ${person.code}` : ''}
                        </p>
                      </div>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </section>
      </div>

      {effectiveUser?.role === 'admin' && isPreviewMode && (
        <p className="text-center text-xs font-bold text-[#A86A00] dark:text-[#FBBF24]">
          وضع المعاينة للقراءة فقط: تعديل الملف الشخصي معطّل.
        </p>
      )}
    </div>
  );
}
