# قاعدة بيانات منصة متابعة مشاريع التخرج

هذا المجلد يحتوي على ملفات إنشاء قاعدة البيانات لمنصة متابعة مشاريع التخرج - معهد الجزيرة العالي.

## الملفات

| الملف | الوصف |
|--------|-------|
| `schema_postgresql.sql` | مخطط قاعدة البيانات الكامل لـ PostgreSQL 14+ |
| `schema_mysql.sql` | مخطط قاعدة البيانات الكامل لـ MySQL 8.0+ / MariaDB 10.5+ (متوافق مع Laragon) |
| `seed.sql` | بيانات تجريبية شاملة للاختبار والتطوير |
| `../.env.example` | نموذج ملف متغيرات البيئة |

## التشغيل السريع مع Laragon (MySQL/MariaDB)

### 1. تشغيل قاعدة البيانات
- افتح **Laragon**
- ابدأ **MySQL** أو **MariaDB** من قائمة الخدمات

### 2. إنشاء قاعدة البيانات
افتح **HeidiSQL** (مدمج مع Laragon) أو سطر الأوامر:

```sql
CREATE DATABASE gradtrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. تطبيق المخطط
في HeidiSQL:
1. اختر قاعدة البيانات `gradtrack`
2. ملف → فتح ملف SQL → اختر `schema_mysql.sql`
3. اضغط F9 للتنفيذ

أو عبر سطر الأوامر:
```bash
mysql -u root -p gradtrack < database/schema_mysql.sql
```

### 4. إدخال البيانات التجريبية
```bash
mysql -u root -p gradtrack < database/seed.sql
```

### 5. إعداد متغيرات البيئة
```bash
cp .env.example .env
```
عدّل القيم في `.env` حسب بيئتك (كلمة مرور قاعدة البيانات، مفاتيح التشفير، إلخ).

## التشغيل مع PostgreSQL (للإنتاج)

```bash
# إنشاء قاعدة البيانات
createdb gradtrack

# تطبيق المخطط
psql -d gradtrack -f database/schema_postgresql.sql

# البيانات التجريبية (يتطلب تعديل بسيط لـ seed.sql ليكون متوافقاً مع PostgreSQL)
psql -d gradtrack -f database/seed.sql
```

## هيكل الجداول (20 جدول)

### المستخدمون والصلاحيات
1. **users** - المستخدمون والحسابات
2. **role_permissions** - مصفوفة صلاحيات الأدوار (16 صلاحية × 4 أدوار)
3. **user_permission_overrides** - استثناءات فردية للصلاحيات

### الفرق والمحادثة
4. **teams** - الفرق والمشاريع
5. **team_chat_members** - أعضاء المحادثة (حد أقصى 13)

### الاستمارات والحجوزات
6. **project_registrations** - استمارات تسجيل بحث التخرج
7. **registration_students** - صفوف الطلاب في الاستمارة (حتى 12)
8. **student_reservations** - حجوزات الطلاب (طالب واحد في استمارة واحدة)
9. **project_requests** - طلبات الدكتور (اعتماد استمارات، ترك فريق)

### المهام والتسليمات
10. **tasks** - مهام المشروع (آلة حالات: todo → in_progress → in_review → done)
11. **submissions** - تسليمات الطلاب
12. **submission_notifications** - إشعارات التسليمات الجديدة
13. **feedbacks** - ملاحظات المشرف الأكاديمي
14. **meetings** - الاجتماعات الخارجية (رابط https://)
15. **chat_messages** - رسائل المحادثة الجماعية

### السجلات والتدقيق
16. **membership_history** - سجل عضوية الطلاب
17. **login_notices** - إشعارات تفعيل الحساب
18. **leader_notices** - تنبيهات القائد عن المهام غير المسندة
19. **data_conflicts** - تعارضات سلامة البيانات
20. **audit_logs** - سجل التدقيق الشامل (22 نوع إجراء)

## القيود الحرجة المطبقة في قاعدة البيانات

| القيد | الوصف |
|----------|-------|
| `UNIQUE(users.code)` | فرادة الكود الأكاديمي |
| `UNIQUE(users.email)` | فرادة البريد الإلكتروني |
| `UNIQUE(student_reservations.user_id)` | طالب واحد في استمارة واحدة فقط |
| `UNIQUE(registration_students.registration_id, row_number)` | ترقيم صفوف الاستمارة |
| `UNIQUE(registration_students.registration_id, phone)` | أرقام هواتف فريدة في الاستمارة |
| `CHECK(registration_students.row_number BETWEEN 1 AND 12)` | حد أقصى 12 طالباً |
| `CHECK(meetings.link LIKE 'https://%')` | روابط اجتماعات آمنة |
| Trigger `team_chat_members` | حد أقصى 13 عضواً في المحادثة |

## Views جاهزة للاستخدام

- `active_students_with_teams` - الطلاب النشطون مع بيانات فرقهم
- `tasks_with_assignees` - المهام مع أسماء المسندين
- `submissions_with_submitter` - التسليمات مع بيانات مقدمها
- `upcoming_meetings` - الاجتماعات القادمة المعتمدة

## حسابات تجريبية (كلمة المرور: password123)

| الدور | الكود | البريد |
|-------|------|--------|
| سوبر أدمن | ADMIN-01 | admin@egi.edu.eg |
| دكتور | DR-01 | dr.khaled@gazeera.edu.eg |
| قائد فريق 1 | 20220101 | 20220101@gazeera.edu.eg |
| طالب (فريق 1) | 20220102 | 20220102@gazeera.edu.eg |
| قائد فريق 2 | 20220115 | 20220115@gazeera.edu.eg |

## استكشاف الأخطاء

### خطأ: "المجموعة مكتملة - الحد الأقصى 13 عضواً"
- تأكد من عدم تجاوز عدد أعضاء `team_chat_members` للحد المسموح

### خطأ: "Duplicate entry" في student_reservations
- الطالب محجوز بالفعل في استمارة أخرى - حرر الحجز أولاً

### خطأ Foreign Key
- تأكد من تشغيل `schema_mysql.sql` قبل `seed.sql`
- راجع ترتيب الجداول (المستخدمون → الفرق → الاستمارات → المهام...)

## الترخيص
معهد الجزيرة العالي - جميع الحقوق محفوظة 2026