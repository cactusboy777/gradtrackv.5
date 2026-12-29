// @ts-nocheck
// Supabase Edge Function: admin-users
// Actions: create | reset_password | update_email | set_ban
// Caller MUST present a valid user JWT belonging to an active profile with role = 'admin'.
import { createClient } from 'npm:@supabase/supabase-js@2';

function getServiceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) return legacy;
  const rawSecretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (rawSecretKeys) {
    try {
      const parsed = JSON.parse(rawSecretKeys);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.default === 'string' && parsed.default) return parsed.default;
        const first = Object.values(parsed).find((v) => typeof v === 'string' && v.length > 20);
        if (first) return String(first);
      }
    } catch {
      // ignore malformed JSON
    }
  }
  throw new Error('مفتاح خدمة الخادم غير متوفر في بيئة الدالة.');
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(req: Request, status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function isValidRole(role: unknown): role is string {
  return typeof role === 'string' && ['student', 'leader', 'doctor', 'admin'].includes(role);
}

function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, 405, { error: 'الطريقة غير مسموحة. استخدم POST.' });
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonResponse(req, 401, { error: 'غير مصرح: يجب تسجيل الدخول أولاً.' });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      return jsonResponse(req, 500, { error: 'إعدادات الاتصال بقاعدة البيانات غير مكتملة.' });
    }

    const supabaseAdmin = createClient(supabaseUrl, getServiceKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !userData?.user) {
      return jsonResponse(req, 401, { error: 'جلسة الدخول غير صالحة أو منتهية. يرجى تسجيل الدخول مجدداً.' });
    }
    const caller = userData.user;

    const { data: callerProfile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('role, status')
      .eq('user_id', caller.id)
      .maybeSingle();

    if (profileErr) {
      return jsonResponse(req, 500, { error: 'تعذر التحقق من صلاحيات المدير.' });
    }
    if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.status === 'disabled') {
      return jsonResponse(req, 403, { error: 'هذه العملية متاحة للسوبر أدمن فقط.' });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return jsonResponse(req, 400, { error: 'بيانات الطلب غير صالحة.' });
    }
    const action = body.action;
    const payload = (body.payload && typeof body.payload === 'object' ? body.payload : body) as Record<string, unknown>;

    if (action === 'create') {
      const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
      const password = typeof payload.password === 'string' ? payload.password : '';
      const name = typeof payload.name === 'string' ? payload.name.trim() : '';
      const code = typeof payload.code === 'string' ? payload.code.trim() : '';
      const role = payload.role;

      if (!isValidEmail(email)) {
        return jsonResponse(req, 400, { error: 'البريد الإلكتروني غير صالح.' });
      }
      if (password.length < 8) {
        return jsonResponse(req, 400, { error: 'كلمة المرور المؤقتة يجب ألا تقل عن 8 أحرف.' });
      }
      if (!name) {
        return jsonResponse(req, 400, { error: 'الاسم مطلوب.' });
      }
      if (!code) {
        return jsonResponse(req, 400, { error: 'الكود الأكاديمي/الوظيفي مطلوب.' });
      }
      if (!isValidRole(role)) {
        return jsonResponse(req, 400, { error: 'الدور المحدد غير صالح.' });
      }

      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name, name, display_name: name, code, role, department: 'نظم المعلومات الإدارية' },
        app_metadata: { role },
      });

      if (createErr || !created?.user) {
        return jsonResponse(req, 400, { error: createErr?.message || 'تعذر إنشاء حساب الدخول.' });
      }

      const userId = created.user.id;
      const { error: upsertErr } = await supabaseAdmin
        .from('profiles')
        .upsert(
          {
            user_id: userId,
            display_name: name,
            role,
            code,
            email,
            status: 'active',
            department: 'نظم المعلومات الإدارية',
          },
          { onConflict: 'user_id' }
        );

      if (upsertErr) {
        await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => null);
        return jsonResponse(req, 400, { error: `تعذر حفظ بيانات الملف الشخصي: ${upsertErr.message}` });
      }

      return jsonResponse(req, 200, { userId });
    }

    if (action === 'reset_password') {
      const userId = typeof payload.userId === 'string' ? payload.userId : '';
      const password = typeof payload.password === 'string' ? payload.password : '';
      if (!userId) return jsonResponse(req, 400, { error: 'معرّف المستخدم مطلوب.' });
      if (password.length < 8) {
        return jsonResponse(req, 400, { error: 'كلمة المرور يجب ألا تقل عن 8 أحرف.' });
      }
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });
      if (error) return jsonResponse(req, 400, { error: error.message });
      return jsonResponse(req, 200, { ok: true });
    }

    if (action === 'update_email') {
      const userId = typeof payload.userId === 'string' ? payload.userId : '';
      const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
      const name = typeof payload.name === 'string' ? payload.name.trim() : '';
      const code = typeof payload.code === 'string' ? payload.code.trim() : '';
      if (!userId) return jsonResponse(req, 400, { error: 'معرّف المستخدم مطلوب.' });
      if (!isValidEmail(email)) return jsonResponse(req, 400, { error: 'البريد الإلكتروني غير صالح.' });
      if (!name) return jsonResponse(req, 400, { error: 'الاسم مطلوب.' });
      if (!code) return jsonResponse(req, 400, { error: 'الكود مطلوب.' });

      const { data: existing, error: fetchErr } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (fetchErr || !existing?.user) {
        return jsonResponse(req, 404, { error: 'المستخدم غير موجود في نظام الدخول.' });
      }

      const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        email,
        email_confirm: true,
        user_metadata: {
          ...(existing.user.user_metadata || {}),
          full_name: name,
          name,
          display_name: name,
          code,
        },
      });
      if (authErr) return jsonResponse(req, 400, { error: authErr.message });

      const { error: profErr } = await supabaseAdmin
        .from('profiles')
        .update({ email, display_name: name, code })
        .eq('user_id', userId);
      if (profErr) {
        return jsonResponse(req, 500, { error: `تم تحديث البريد لكن تعذر تحديث الملف الشخصي: ${profErr.message}` });
      }

      return jsonResponse(req, 200, { ok: true });
    }

    if (action === 'set_ban') {
      const userId = typeof payload.userId === 'string' ? payload.userId : '';
      const ban = Boolean(payload.ban);
      if (!userId) return jsonResponse(req, 400, { error: 'معرّف المستخدم مطلوب.' });
      if (ban && userId === caller.id) {
        return jsonResponse(req, 400, { error: 'لا يمكنك تعطيل حسابك الحالي.' });
      }

      const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
        ban_duration: ban ? '876000h' : 'none',
      });
      if (authErr) return jsonResponse(req, 400, { error: authErr.message });

      const { error: profErr } = await supabaseAdmin
        .from('profiles')
        .update({ status: ban ? 'disabled' : 'active' })
        .eq('user_id', userId);
      if (profErr) {
        return jsonResponse(req, 500, { error: `تم تحديث حالة الدخول لكن تعذر تحديث الحالة في الملف الشخصي: ${profErr.message}` });
      }

      return jsonResponse(req, 200, { ok: true });
    }

    return jsonResponse(req, 400, { error: 'الإجراء المطلوب غير معروف.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع في الخادم.';
    return jsonResponse(req, 500, { error: message });
  }
});
