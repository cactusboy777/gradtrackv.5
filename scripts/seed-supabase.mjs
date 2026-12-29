/**
 * Seeds ONLY the 12 real initial accounts (2 doctors + 10 students) into Supabase Auth + public.profiles.
 * - Reuses any existing auth.users row with the same email WITHOUT changing its password.
 * - Never deletes or modifies other accounts (including existing admin-01@egi.edu).
 * - Never prints passwords or secret keys.
 *
 * Required in .env.local (fill them yourself locally, never send in chat):
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   USERS_INITIAL_PASSWORD
 */
import { config as loadDotenv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadDotenv({ path: '.env.local', override: false });
loadDotenv({ path: '.env', override: false });

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const usersPassword = process.env.USERS_INITIAL_PASSWORD;
const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;

function fail(message) {
  console.error(`[seed] خطأ: ${message}`);
  process.exit(1);
}

if (!url) fail('متغير VITE_SUPABASE_URL غير موجود في .env.local');
if (!serviceKey) fail('متغير SUPABASE_SERVICE_ROLE_KEY غير موجود في .env.local — املأه بنفسك في .env.local');
if (!usersPassword || usersPassword.length < 8) {
  fail('متغير USERS_INITIAL_PASSWORD غير موجود أو أقل من 8 أحرف — املأه بنفسك في .env.local');
}

const DEPARTMENT = 'نظم المعلومات الإدارية';
const DOMAIN = 'gazeera.edu.eg';

const SEED_USERS = [
  { code: 'DR-101-D', name: 'د. دعاء', role: 'doctor' },
  { code: 'DR-101-A', name: 'د. عزة', role: 'doctor' },
  { code: '232441727', name: 'ناهد محمد خضر السيد', role: 'student' },
  { code: '232441356', name: 'محمد نجيب فارس محمد', role: 'student' },
  { code: '232440228', name: 'امل سيد علي عبدالقادر', role: 'student' },
  { code: '232441269', name: 'محمد طاهر فتحى احمد', role: 'student' },
  { code: '232441477', name: 'مروان محمد صابر علي', role: 'student' },
  { code: '232441147', name: 'محمد احمد سعد', role: 'student' },
  { code: '232441956', name: 'يوسف علي محمد', role: 'student' },
  { code: '232441887', name: 'يوسف أحمد السيد البدوي', role: 'student' },
  { code: '2425131115', name: 'محمد إبراهيم الدسوقي', role: 'student' },
  { code: '232441114', name: 'مارينا فايز مكين', role: 'student' },
].map((u) => ({
  ...u,
  email: `${u.code.toLowerCase()}@${DOMAIN}`,
  password: u.role === 'admin' ? adminPassword || usersPassword : usersPassword,
}));

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function listAllAuthUsers() {
  const byEmail = new Map();
  let page = 1;
  const perPage = 1000;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`تعذر قراءة مستخدمي الدخول: ${error.message}`);
    const users = data?.users ?? [];
    for (const u of users) {
      if (u.email) byEmail.set(u.email.toLowerCase(), u);
    }
    if (users.length < perPage) break;
    page += 1;
  }
  return byEmail;
}

async function main() {
  console.log(`[seed] الاتصال بمشروع Supabase: ${url}`);
  const existingByEmail = await listAllAuthUsers();
  console.log(`[seed] عدد حسابات الدخول الموجودة حالياً: ${existingByEmail.size} (لن يتم تغيير كلمات مرورها)`);

  let createdCount = 0;
  let reusedCount = 0;
  const errors = [];

  for (const u of SEED_USERS) {
    try {
      let authUser = existingByEmail.get(u.email);
      if (authUser) {
        reusedCount += 1;
      } else {
        const { data, error } = await supabase.auth.admin.createUser({
          email: u.email,
          password: u.password,
          email_confirm: true,
          user_metadata: {
            full_name: u.name,
            name: u.name,
            display_name: u.name,
            code: u.code,
            role: u.role,
            department: DEPARTMENT,
          },
          app_metadata: { role: u.role },
        });
        if (error || !data?.user) {
          throw new Error(error?.message || 'فشل إنشاء المستخدم');
        }
        authUser = data.user;
        createdCount += 1;
        existingByEmail.set(u.email, authUser);
      }

      // Upsert only these columns so existing team_id / permission_overrides are preserved.
      const { error: profileErr } = await supabase
        .from('profiles')
        .upsert(
          {
            user_id: authUser.id,
            code: u.code,
            email: u.email,
            display_name: u.name,
            role: u.role,
            status: 'active',
            department: DEPARTMENT,
          },
          { onConflict: 'user_id' }
        );
      if (profileErr) {
        throw new Error(`فشل حفظ الملف الشخصي: ${profileErr.message}`);
      }

      console.log(`  ✓ ${u.code} — ${u.name} (${u.role}) — ${authUser ? 'جاهز' : ''}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${u.code} (${u.email}): ${msg}`);
      console.error(`  ✗ ${u.code} (${u.email}): ${msg}`);
    }
  }

  console.log(`\n[seed] النتيجة: حسابات جديدة = ${createdCount}، حسابات موجودة تم تفعيل ملفها = ${reusedCount}، أخطاء = ${errors.length}`);
  if (errors.length > 0) process.exit(1);
}

main().catch((err) => {
  fail(err instanceof Error ? err.message : String(err));
});
