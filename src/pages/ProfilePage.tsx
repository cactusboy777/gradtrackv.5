import React, { useRef, useState } from 'react';
import { Camera, KeyRound, Lock, Trash2, UserCircle, ZoomIn, ZoomOut } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AVATARS_BUCKET, getPrivateFileSignedUrl } from '../data/supabaseSync';
import { getRoleBadgeLabel } from '../utils/formatArabic';

type CropState = { src: string; x: number; y: number; zoom: number; naturalW: number; naturalH: number };

async function cropToCircleFile(crop: CropState, fileName: string): Promise<File> {
  const size = 512;
  const previewSize = 256;
  const ratio = size / previewSize;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر تجهيز الصورة.');
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('تعذر تحميل الصورة.'));
    image.src = crop.src;
  });
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  const baseScale = Math.max(size / crop.naturalW, size / crop.naturalH);
  const scale = baseScale * crop.zoom;
  const drawW = crop.naturalW * scale;
  const drawH = crop.naturalH * scale;
  const dx = (size - drawW) / 2 + crop.x * ratio;
  const dy = (size - drawH) / 2 + crop.y * ratio;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('تعذر حفظ الصورة.'))), 'image/png', 0.92);
  });
  return new File([blob], fileName.replace(/\.[^.]+$/, '') + '-avatar.png', { type: 'image/png' });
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
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropState | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const myPhone = (state.profilePrivate ?? []).find((p) => p.userId === currentUser?.id)?.phone ?? '';
  const me = state.users.find((u) => u.id === currentUser?.id) ?? currentUser;
  const displayAvatarPath = avatarFile ? undefined : removeAvatar ? undefined : me?.avatarPath;

  React.useEffect(() => {
    if (!displayAvatarPath) {
      setAvatarUrl(null);
      return;
    }
    let cancelled = false;
    void getPrivateFileSignedUrl(AVATARS_BUCKET, displayAvatarPath, 3600)
      .then((next) => {
        if (!cancelled) setAvatarUrl(next);
      })
      .catch(() => {
        if (!cancelled) setAvatarUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [displayAvatarPath]);

  React.useEffect(() => {
    if (!avatarFile) {
      setAvatarPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  if (!currentUser || !me) return null;

  const openCropper = (file: File) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setCrop({ src, x: 0, y: 0, zoom: 1, naturalW: img.naturalWidth, naturalH: img.naturalHeight });
    };
    img.onerror = () => URL.revokeObjectURL(src);
    img.src = src;
  };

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
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <UserCircle className="h-6 w-6 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
        <div>
          <h1 className="text-lg font-extrabold text-[#14233A] dark:text-white">ملفي الشخصي</h1>
          <p className="text-xs text-[#5D6B82] dark:text-slate-400">
            بياناتي الخاصة فقط، ورقم الموبايل لا يظهر لأي شخص غيري أو غير الأدمن
          </p>
        </div>
      </div>

      {/* My profile */}
      <div className="rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]">
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1F5FAE] text-2xl font-extrabold text-white">
            {avatarUrl ? <img src={avatarUrl} alt={`صورة ${me.name}`} className="h-full w-full object-cover" /> : me.name.charAt(0)}
          </div>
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
                  const file = e.target.files?.[0];
                  if (file) {
                    openCropper(file);
                    setRemoveAvatar(false);
                  }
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
                  تم تجهيز الصورة (داخل الإطار الدائري)
                </span>
              )}
            </div>
          </div>
        </div>

        {crop && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-md rounded-2xl border border-[#DDE4EF] bg-white p-4 shadow-xl dark:border-[#313D45] dark:bg-[#202C33]">
              <p className="text-sm font-extrabold text-[#14233A] dark:text-white">اضبط الصورة داخل الدائرة</p>
              <p className="mt-1 text-[11px] text-[#5D6B82] dark:text-slate-400">حرّك الصورة وكبّر/صغّر — اللي جوه الدائرة بس هو اللي هيتحفظ.</p>
              <div className="mt-4 flex justify-center">
                <div
                  className="relative h-64 w-64 overflow-hidden rounded-full bg-[#111B21] touch-none select-none"
                  onPointerDown={(e) => {
                    const startX = e.clientX - crop.x;
                    const startY = e.clientY - crop.y;
                    const move = (ev: PointerEvent) => setCrop((c) => (c ? { ...c, x: ev.clientX - startX, y: ev.clientY - startY } : c));
                    const up = () => {
                      window.removeEventListener('pointermove', move);
                      window.removeEventListener('pointerup', up);
                    };
                    window.addEventListener('pointermove', move);
                    window.addEventListener('pointerup', up);
                  }}
                >
                  <img
                    src={crop.src}
                    alt="معاينة الصورة"
                    draggable={false}
                    className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
                    style={{
                      width: crop.naturalW,
                      height: crop.naturalH,
                      transform: `translate(-50%, -50%) translate(${crop.x}px, ${crop.y}px) scale(${(Math.max(256 / crop.naturalW, 256 / crop.naturalH) * crop.zoom)})`,
                      transformOrigin: 'center',
                    }}
                  />
                  <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/90" />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <ZoomOut className="h-4 w-4 text-[#5D6B82]" aria-hidden="true" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={crop.zoom}
                  onChange={(e) => setCrop((c) => (c ? { ...c, zoom: Number(e.target.value) } : c))}
                  className="w-full"
                  aria-label="تكبير الصورة"
                />
                <ZoomIn className="h-4 w-4 text-[#5D6B82]" aria-hidden="true" />
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(crop.src);
                    setCrop(null);
                  }}
                  className="rounded-xl border border-[#DDE4EF] px-4 py-2 text-xs font-bold text-[#5D6B82] hover:bg-[#F3F6FB] dark:border-[#313D45] dark:text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      setBusy(true);
                      const file = await cropToCircleFile(crop, 'profile-avatar');
                      URL.revokeObjectURL(crop.src);
                      setAvatarFile(file);
                      setCrop(null);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="rounded-xl bg-[#1F5FAE] px-4 py-2 text-xs font-bold text-white hover:bg-[#184c8e]"
                >
                  حفظ الصورة
                </button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label
              htmlFor="profile-bio"
              className="mb-1 block text-xs font-bold text-[#5D6B82] dark:text-slate-300"
            >
              نبذة عني (اختياري)
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={300}
              disabled={isPreviewMode || busy}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="اكتب نبذة مختصرة..."
              className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
        className="space-y-3 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]"
      >
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#14233A] dark:text-white">
          <Lock className="h-4 w-4 text-[#A86A00] dark:text-[#FBBF24]" aria-hidden="true" />
          <span>رقم الموبايل (خاص)</span>
        </div>
        <p className="text-[11px] text-[#5D6B82] dark:text-slate-400">
          لا يظهر لغيري، ولا يظهر في أي صفحة أخرى.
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
            className="min-w-0 flex-1 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
        className="space-y-3 rounded-xl border border-[#DDE4EF] bg-white p-5 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]"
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
          className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
          className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
          className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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

      {effectiveUser?.role === 'admin' && isPreviewMode && (
        <p className="text-center text-xs font-bold text-[#A86A00] dark:text-[#FBBF24]">
          وضع المعاينة للقراءة فقط: تعديل الملف الشخصي معطّل.
        </p>
      )}
    </div>
  );
}
