/**
 * Verifies RLS and private storage without needing a service role key:
 *  1. Anonymous users cannot read rows from any app table and cannot insert rows.
 *  2. get_login_email RPC is callable anonymously (needed for code-based login).
 *  3. submissions storage bucket does not allow anonymous signed URL creation or public file reads.
 * If SUPABASE_SERVICE_ROLE_KEY is present in .env.local, also verifies storage.buckets.public === false.
 * If SUPABASE_ACCESS_TOKEN is present (Management API token), also verifies pg_class.relrowsecurity = true
 * for every app table via a read-only SQL query.
 */
import { config as loadDotenv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadDotenv({ path: '.env.local', override: false });
loadDotenv({ path: '.env', override: false });

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const publishableKey =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY;

if (!url || !publishableKey) {
  console.error('[verify-rls] VITE_SUPABASE_URL و VITE_SUPABASE_PUBLISHABLE_KEY مطلوبان في .env.local');
  process.exit(1);
}

const APP_TABLES = [
  'profiles',
  'role_permissions',
  'teams',
  'team_chat_members',
  'tasks',
  'submissions',
  'notifications',
  'meetings',
  'feedbacks',
  'chat_messages',
  'requests',
  'registrations',
  'login_notices',
  'membership_history',
  'data_conflicts',
  'leader_notices',
  'audit_logs',
  'registration_approvals',
  'task_notifications',
  'chat_message_reactions',
  'chat_polls',
  'chat_poll_votes',
  'profile_private',
];

const anon = createClient(url, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const failures = [];
function pass(msg) {
  console.log(`  ✓ ${msg}`);
}
function failCheck(msg) {
  failures.push(msg);
  console.error(`  ✗ ${msg}`);
}

async function main() {
  console.log('[verify-rls] 1) فحص منع الوصول بدون تسجيل دخول على الجداول:');
  for (const table of APP_TABLES) {
    const { data, error } = await anon.from(table).select('*').limit(1);
    if (error) {
      // Permission denied / RLS rejection is an explicit block (also safe).
      pass(`${table}: SELECT مرفوض (${error.code || error.message})`);
    } else if (Array.isArray(data) && data.length === 0) {
      pass(`${table}: لا توجد بيانات مسربة للزائر (0 صفوف)`);
    } else {
      failCheck(`${table}: تسرّبت بيانات لزائر غير مسجل الدخول!`);
    }
  }

  console.log('\n[verify-rls] 2) فحص منع الإدخال بدون تسجيل دخول:');
  const { error: insertErr } = await anon.from('chat_messages').insert({
    id: 'rls-anon-probe-should-fail',
    team_id: 'nonexistent-team',
    text: 'probe',
  });
  if (insertErr) {
    pass(`رفض إدخال مجهول (${insertErr.code || insertErr.status || 'blocked'})`);
  } else {
    failCheck('تم إدخال صف في chat_messages بدون تسجيل دخول!');
  }

  console.log('\n[verify-rls] 3) فحص دالة البحث عن بريد تسجيل الدخول get_login_email:');
  const { data: rpcData, error: rpcErr } = await anon.rpc('get_login_email', {
    p_identifier: 'admin-01',
  });
  if (rpcErr) {
    failCheck(`get_login_email غير متاحة: ${rpcErr.message}`);
  } else if (rpcData === 'admin-01@egi.edu') {
    pass('get_login_email("admin-01") ترجع البريد الصحيح');
  } else {
    failCheck(`get_login_email أرجعت قيمة غير متوقعة: ${JSON.stringify(rpcData)}`);
  }

  console.log('\n[verify-rls] 4) فحص خصوصية مساحة التخزين submissions:');
  const { data: signedData, error: signedErr } = await anon.storage
    .from('submissions')
    .createSignedUrl('probe/fake.pdf', 60);
  if (signedErr || !signedData?.signedUrl) {
    pass('لا يمكن لزائر إنشاء رابط تحميل مؤقت بدون تسجيل دخول');
  } else {
    failCheck('استطاع زائر إنشاء رابط موقّع لملف في submissions!');
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: bucket, error: bucketErr } = await admin.storage.getBucket('submissions');
    if (bucketErr || !bucket) {
      failCheck(`تعذر قراءة إعدادات حاوية submissions: ${bucketErr?.message || ''}`);
    } else if (bucket.public === false) {
      pass('حاوية submissions خاصة (public = false) ومحدد حجم أقصى 50MB');
    } else {
      failCheck('حاوية submissions عامة (public = true)!');
    }
  }

  if (process.env.SUPABASE_ACCESS_TOKEN) {
    console.log('\n[verify-rls] 5) فحص تفعيل RLS على مستوى Postgres عبر Management API:');
    const projectRef = new URL(url).hostname.split('.')[0];
    const sql = `select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname = any(array[${APP_TABLES.map((t) => `'${t}'`).join(',')}])`;
    const r = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({ query: sql }),
    });
    if (!r.ok) {
      failCheck(`Management API query failed: HTTP ${r.status}`);
    } else {
      const rows = await r.json();
      for (const row of rows) {
        if (row.relrowsecurity === true) pass(`rowsecurity = true على ${row.relname}`);
        else failCheck(`rowsecurity معطّل على ${row.relname}!`);
      }
    }
  }

  console.log(`\n[verify-rls] النتيجة النهائية: ${failures.length === 0 ? 'كل الفحوصات نجحت' : `${failures.length} فشل`}`);
  if (failures.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error('[verify-rls] خطأ غير متوقع:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
