-- بيانات تجريبية (Seed Data) لمنصة متابعة مشاريع التخرج
-- معهد الجزيرة العالي (ELgazeera Institute)
-- متوافق مع MySQL/MariaDB (Laragon) - يمكن تعديله لـ PostgreSQL بسهولة

-- =============================================================================
-- ملاحظة: كلمات المرور مشفرة بـ bcrypt (الجولات: 12)
-- كلمة المرور الافتراضية لجميع الحسابات: "password123"
-- Hash: $2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =============================================================================
-- مسح البيانات الموجودة (اختياري - للبدء من الصفر)
-- =============================================================================

-- TRUNCATE TABLE `audit_logs`;
-- TRUNCATE TABLE `conflict_acks`;
-- TRUNCATE TABLE `data_conflicts`;
-- TRUNCATE TABLE `leader_notice_reads`;
-- TRUNCATE TABLE `leader_notices`;
-- TRUNCATE TABLE `login_notices`;
-- TRUNCATE TABLE `membership_history`;
-- TRUNCATE TABLE `chat_messages`;
-- TRUNCATE TABLE `meetings`;
-- TRUNCATE TABLE `feedbacks`;
-- TRUNCATE TABLE `notification_reads`;
-- TRUNCATE TABLE `submission_notifications`;
-- TRUNCATE TABLE `submissions`;
-- TRUNCATE TABLE `tasks`;
-- TRUNCATE TABLE `project_requests`;
-- TRUNCATE TABLE `student_reservations`;
-- TRUNCATE TABLE `registration_students`;
-- TRUNCATE TABLE `project_registrations`;
-- TRUNCATE TABLE `team_chat_members`;
-- TRUNCATE TABLE `teams`;
-- TRUNCATE TABLE `user_permission_overrides`;
-- TRUNCATE TABLE `role_permissions`;
-- TRUNCATE TABLE `users`;

-- =============================================================================
-- 1. المستخدمون (Users)
-- =============================================================================

-- السوبر أدمن
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-ADMIN-001', 'السوبر أدمن', 'ADMIN-01', 'admin@egi.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'admin', NULL, 'active', 'إدارة المنصة', '2026-01-01 09:00:00');

-- الدكتور المشرف
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-DR-001', 'د. خالد السيد', 'DR-01', 'dr.khaled@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'doctor', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00');

-- قائد الفريق الأول
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-LEADER-001', 'منى أحمد', '20220101', '20220101@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'leader', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00');

-- طلاب الفريق الأول
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-002', 'يوسف علي', '20220102', '20220102@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-003', 'سارة حسن', '20220103', '20220103@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-004', 'عمر طارق عبد الله', '20220104', '20220104@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-005', 'مريم خالد إبراهيم', '20220105', '20220105@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-006', 'نورهان عادل سعيد', '20220106', '20220106@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-007', 'كريم مصطفى فؤاد', '20220107', '20220107@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-008', 'هبة سامي نبيل', '20220108', '20220108@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-009', 'زياد أشرف كمال', '20220109', '20220109@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-001', 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00');

-- طلاب غير مسجلين في فريق (للاختبار)
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-010', 'نادية محمود حسين', '20220110', '20220110@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-011', 'رامي أشرف السيد', '20220111', '20220111@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00'),
('USR-STU-012', 'دينا طارق فؤاد', '20220112', '20220112@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', '2026-01-01 09:00:00');

-- قائد الفريق الثاني
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-LEADER-013', 'آية محمد رشاد', '20220115', '20220115@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'leader', 'TEAM-002', 'active', 'علوم الحاسب', '2026-01-01 09:00:00');

-- طلاب الفريق الثاني
INSERT INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-014', 'مصطفى حسام الدين', '20220116', '20220116@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-002', 'active', 'علوم الحاسب', '2026-01-01 09:00:00'),
('USR-STU-015', 'سلمى وائل محمود', '20220118', '20220118@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-002', 'active', 'علوم الحاسب', '2026-01-01 09:00:00'),
('USR-STU-016', 'طارق عماد فوزي', '20220124', '20220124@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', 'TEAM-002', 'active', 'علوم الحاسب', '2026-01-01 09:00:00');

-- =============================================================================
-- 2. الفرق (Teams)
-- =============================================================================

INSERT INTO `teams` (`id`, `code`, `title`, `doctor_id`, `leader_id`, `created_at`) VALUES
('TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'USR-DR-001', 'USR-LEADER-001', '2026-12-01 09:30:00'),
('TEAM-002', 'GP-2026-02', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', NULL, 'USR-LEADER-013', '2026-12-01 10:00:00');

-- =============================================================================
-- 3. أعضاء المحادثة (Team Chat Members) - حد أقصى 13
-- =============================================================================

-- فريق GP-2026-01: د. خالد + منى (قائدة) + 8 طلاب = 10 أعضاء
INSERT INTO `team_chat_members` (`team_id`, `user_id`, `added_at`) VALUES
('TEAM-001', 'USR-DR-001', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-LEADER-001', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-002', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-003', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-004', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-005', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-006', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-007', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-008', '2026-12-01 09:30:00'),
('TEAM-001', 'USR-STU-009', '2026-12-01 09:30:00');

-- فريق GP-2026-02: آية (قائدة) + 3 طلاب = 4 أعضاء (بدون مشرف بعد)
INSERT INTO `team_chat_members` (`team_id`, `user_id`, `added_at`) VALUES
('TEAM-002', 'USR-LEADER-013', '2026-12-01 10:00:00'),
('TEAM-002', 'USR-STU-014', '2026-12-01 10:00:00'),
('TEAM-002', 'USR-STU-015', '2026-12-01 10:00:00'),
('TEAM-002', 'USR-STU-016', '2026-12-01 10:00:00');

-- =============================================================================
-- 4. استمارات التسجيل (Project Registrations)
-- =============================================================================

INSERT INTO `project_registrations` (`id`, `team_id`, `leader_id`, `project_number`, `coordinator_name`, `project_name`, `specialization`, `status`, `submitted_at`, `approved_at`, `doctor_signature_name`, `reviewer_name`, `review_note`) VALUES
('REG-001', 'TEAM-001', 'USR-LEADER-001', 'PRJ-2026-001', 'د. خالد السيد', 'نظام إدارة مواعيد العيادات الذكي', 'نظم المعلومات', 'approved', '2026-12-01', '2026-12-02', 'د. خالد السيد', 'د. أحمد المراجع', NULL),
('REG-002', 'TEAM-002', 'USR-LEADER-013', 'PRJ-2026-002', 'د. سارة محمد', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'علوم الحاسب', 'pending', '2026-12-05', NULL, NULL, NULL, NULL);

-- =============================================================================
-- 5. صفوف الطلاب في الاستمارات (Registration Students)
-- =============================================================================

-- استمارة الفريق الأول (مقبولة)
INSERT INTO `registration_students` (`registration_id`, `row_number`, `user_id`, `student_code`, `student_name`, `phone`, `registration_date`) VALUES
('REG-001', 1, 'USR-LEADER-001', '20220101', 'منى أحمد', '01012345678', '2026-12-01'),
('REG-001', 2, 'USR-STU-002', '20220102', 'يوسف علي', '01012345679', '2026-12-01'),
('REG-001', 3, 'USR-STU-003', '20220103', 'سارة حسن', '01012345680', '2026-12-01'),
('REG-001', 4, 'USR-STU-004', '20220104', 'عمر طارق عبد الله', '01012345681', '2026-12-01'),
('REG-001', 5, 'USR-STU-005', '20220105', 'مريم خالد إبراهيم', '01012345682', '2026-12-01'),
('REG-001', 6, 'USR-STU-006', '20220106', 'نورهان عادل سعيد', '01012345683', '2026-12-01'),
('REG-001', 7, 'USR-STU-007', '20220107', 'كريم مصطفى فؤاد', '01012345684', '2026-12-01'),
('REG-001', 8, 'USR-STU-008', '20220108', 'هبة سامي نبيل', '01012345685', '2026-12-01'),
('REG-001', 9, 'USR-STU-009', '20220109', 'زياد أشرف كمال', '01012345686', '2026-12-01');

-- استمارة الفريق الثاني (قيد المراجعة)
INSERT INTO `registration_students` (`registration_id`, `row_number`, `user_id`, `student_code`, `student_name`, `phone`, `registration_date`) VALUES
('REG-002', 1, 'USR-LEADER-013', '20220115', 'آية محمد رشاد', '01112345678', '2026-12-05'),
('REG-002', 2, 'USR-STU-014', '20220116', 'مصطفى حسام الدين', '01112345679', '2026-12-05'),
('REG-002', 3, 'USR-STU-015', '20220118', 'سلمى وائل محمود', '01112345680', '2026-12-05'),
('REG-002', 4, 'USR-STU-016', '20220124', 'طارق عماد فوزي', '01112345681', '2026-12-05');

-- =============================================================================
-- 6. حجوزات الطلاب (Student Reservations)
-- =============================================================================

-- حجوزات الفريق الأول (مقبولة - تبقى محجوزة)
INSERT INTO `student_reservations` (`user_id`, `student_code`, `team_id`, `registration_id`, `project_name`, `reserved_at`) VALUES
('USR-LEADER-001', '20220101', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-002', '20220102', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-003', '20220103', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-004', '20220104', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-005', '20220105', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-006', '20220106', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-007', '20220107', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-008', '20220108', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01'),
('USR-STU-009', '20220109', 'TEAM-001', 'REG-001', 'نظام إدارة مواعيد العيادات الذكي', '2026-12-01');

-- حجوزات الفريق الثاني (قيد المراجعة)
INSERT INTO `student_reservations` (`user_id`, `student_code`, `team_id`, `registration_id`, `project_name`, `reserved_at`) VALUES
('USR-LEADER-013', '20220115', 'TEAM-002', 'REG-002', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', '2026-12-05'),
('USR-STU-014', '20220116', 'TEAM-002', 'REG-002', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', '2026-12-05'),
('USR-STU-015', '20220118', 'TEAM-002', 'REG-002', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', '2026-12-05'),
('USR-STU-016', '20220124', 'TEAM-002', 'REG-002', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', '2026-12-05');

-- =============================================================================
-- 7. الطلبات الواردة للدكتور (Project Requests)
-- =============================================================================

INSERT INTO `project_requests` (`id`, `request_type`, `team_id`, `registration_id`, `student_id`, `student_code`, `leave_reason`, `title`, `members_summary`, `description`, `submitted_date`, `status`, `review_note`) VALUES
('REQ-001', 'registration', 'TEAM-001', 'REG-001', NULL, NULL, NULL, 'اعتماد استمارة تسجيل: نظام إدارة مواعيد العيادات الذكي', 'قائد: منى أحمد (20220101) + 8 أعضاء', 'استمارة تسجيل مشروع تخرج لفريق GP-2026-01 تحت إشراف د. خالد السيد', '2026-12-01', 'accepted', 'تم الاعتماد رسمياً'),
('REQ-002', 'registration', 'TEAM-002', 'REG-002', NULL, NULL, NULL, 'اعتماد استمارة تسجيل: نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'قائدة: آية محمد رشاد (20220115) + 3 أعضاء', 'استمارة تسجيل مشروع تخرج لفريق GP-2026-02', '2026-12-05', 'pending', NULL);

-- =============================================================================
-- 8. المهام (Tasks)
-- =============================================================================

INSERT INTO `tasks` (`id`, `team_id`, `title`, `description`, `assignee_id`, `due_date`, `priority`, `status`, `created_at`) VALUES
-- فريق 1 مهام
('TSK-001', 'TEAM-001', 'تصميم قاعدة البيانات', 'تصميم مخطط قاعدة البيانات الكامل للمشروع بما في ذلك الجداول والعلاقات والفهارس', 'USR-STU-002', '2026-12-20', 'high', 'done', '2026-12-05'),
('TSK-002', 'TEAM-001', 'تطوير واجهة تسجيل الدخول', 'إنشاء صفحة تسجيل الدخول مع التحقق من صحة البيانات ودعم البوابات الأربعة', 'USR-STU-003', '2026-12-25', 'high', 'in_review', '2026-12-05'),
('TSK-003', 'TEAM-001', 'بناء لوحة تحكم الطالب', 'تطوير واجهة الطالب لعرض المهام والتسليمات والملاحظات', 'USR-STU-004', '2027-01-10', 'medium', 'in_progress', '2026-12-10'),
('TSK-004', 'TEAM-001', 'نظام إدارة المهام للقائد', 'إنشاء واجهة القائد لإنشاء وتوزيع ومتابعة المهام', 'USR-LEADER-001', '2027-01-15', 'high', 'todo', '2026-12-10'),
('TSK-005', 'TEAM-001', 'التوثيق التقني', 'كتابة وثائق المشروع التقنية ودليل المستخدم', NULL, '2027-01-30', 'low', 'todo', '2026-12-15'),

-- فريق 2 مهام
('TSK-006', 'TEAM-002', 'دراسة الجدوى', 'إعداد دراسة جدوى شاملة للمشروع مع تحليل المتطلبات', 'USR-STU-014', '2026-12-30', 'high', 'in_progress', '2026-12-08'),
('TSK-007', 'TEAM-002', 'تصميم مخططات UML', 'رسم مخططات Use Case, Class, Sequence للمشروع', 'USR-STU-015', '2027-01-05', 'medium', 'todo', '2026-12-08'),
('TSK-008', 'TEAM-002', 'إعداد بيئة التطوير', 'تكوين مستودع Git، CI/CD، وقواعد الكود', 'USR-LEADER-013', '2026-12-20', 'high', 'done', '2026-12-08');

-- =============================================================================
-- 9. التسليمات (Submissions)
-- =============================================================================

INSERT INTO `submissions` (`id`, `team_id`, `submitter_id`, `file_name`, `file_url`, `file_size_label`, `notes`, `submitted_at`, `status`) VALUES
('SUB-001', 'TEAM-001', 'USR-STU-002', 'database_design.pdf', '/uploads/TEAM-001/database_design.pdf', '2.4 MB', 'مخطط ERD كامل مع جميع الجداول والعلاقات', '2026-12-18', 'accepted'),
('SUB-002', 'TEAM-001', 'USR-STU-003', 'login_page_mockup.fig', '/uploads/TEAM-001/login_page_mockup.fig', '1.8 MB', 'تصميم واجهة تسجيل الدخول في Figma', '2026-12-19', 'under_review'),
('SUB-003', 'TEAM-001', 'USR-STU-004', 'student_dashboard_v1.zip', '/uploads/TEAM-001/student_dashboard_v1.zip', '5.2 MB', 'الإصدار الأول من لوحة تحكم الطالب - يحتاج تحسينات في الاستجابة', '2026-12-20', 'needs_edit'),
('SUB-004', 'TEAM-002', 'USR-STU-014', 'feasibility_study.docx', '/uploads/TEAM-002/feasibility_study.docx', '3.1 MB', 'دراسة الجدوى المبدئية مع تحليل SWOT', '2026-12-15', 'accepted'),
('SUB-005', 'TEAM-002', 'USR-LEADER-013', 'dev_environment_setup.md', '/uploads/TEAM-002/dev_environment_setup.md', '15 KB', 'توثيق إعداد بيئة التطوير ومسار CI/CD', '2026-12-12', 'accepted');

-- =============================================================================
-- 10. إشعارات التسليمات (Submission Notifications)
-- =============================================================================

INSERT INTO `submission_notifications` (`id`, `team_id`, `submission_id`, `submitter_id`, `submitter_name`, `file_name`, `created_at`) VALUES
('NOTIF-001', 'TEAM-001', 'SUB-001', 'USR-STU-002', 'يوسف علي', 'database_design.pdf', '2026-12-18 14:30:00'),
('NOTIF-002', 'TEAM-001', 'SUB-002', 'USR-STU-003', 'سارة حسن', 'login_page_mockup.fig', '2026-12-19 10:15:00'),
('NOTIF-003', 'TEAM-001', 'SUB-003', 'USR-STU-004', 'عمر طارق عبد الله', 'student_dashboard_v1.zip', '2026-12-20 16:45:00'),
('NOTIF-004', 'TEAM-002', 'SUB-004', 'USR-STU-014', 'مصطفى حسام الدين', 'feasibility_study.docx', '2026-12-15 11:20:00'),
('NOTIF-005', 'TEAM-002', 'SUB-005', 'USR-LEADER-013', 'آية محمد رشاد', 'dev_environment_setup.md', '2026-12-12 09:00:00');

-- مقروئي الإشعارات
INSERT INTO `notification_reads` (`notification_id`, `user_id`) VALUES
('NOTIF-001', 'USR-LEADER-001'),
('NOTIF-001', 'USR-DR-001'),
('NOTIF-002', 'USR-LEADER-001'),
('NOTIF-003', 'USR-LEADER-001'),
('NOTIF-004', 'USR-LEADER-013'),
('NOTIF-005', 'USR-LEADER-013');

-- =============================================================================
-- 11. ملاحظات المشرف (Feedbacks)
-- =============================================================================

INSERT INTO `feedbacks` (`id`, `team_id`, `author_id`, `author_name`, `target_type`, `target_title`, `comment`, `created_at`, `resolved`) VALUES
('FB-001', 'TEAM-001', 'USR-DR-001', 'د. خالد السيد', 'submission', 'ملف: database_design.pdf', 'مخطط ممتاز وشامل. يرجى إضافة فهارس للأعمدة المستخدمة في الاستعلامات المتكررة.', '2026-12-18 15:00:00', TRUE),
('FB-002', 'TEAM-001', 'USR-DR-001', 'د. خالد السيد', 'submission', 'ملف: student_dashboard_v1.zip', 'التصميم جيد لكن يحتاج تحسين في تجربة المستخدم على الموبايل. أضف responsive breakpoints.', '2026-12-20 17:00:00', FALSE),
('FB-003', 'TEAM-001', 'USR-DR-001', 'د. خالد السيد', 'task', 'بناء لوحة تحكم الطالب', 'تأكد من تطبيق فلتر المهام حسب حالة التفعيل (isStudentActive).', '2026-12-21 10:00:00', FALSE),
('FB-004', 'TEAM-002', 'USR-DR-001', 'د. خالد السيد', 'submission', 'ملف: feasibility_study.docx', 'دراسة جدوى قوية. أضف تحليل المخاطر وخطة التخفيف.', '2026-12-16 14:00:00', TRUE);

-- =============================================================================
-- 12. الاجتماعات (Meetings)
-- =============================================================================

INSERT INTO `meetings` (`id`, `team_id`, `title`, `scheduled_at`, `link`, `created_by_id`, `created_by_name`, `status`) VALUES
('MTG-001', 'TEAM-001', 'اجتماع انطلاق المشروع', '2026-12-10 14:00:00', 'https://meet.google.com/abc-defg-hij', 'USR-LEADER-001', 'منى أحمد', 'approved'),
('MTG-002', 'TEAM-001', 'مراجعة تصميم قاعدة البيانات', '2026-12-18 15:00:00', 'https://teams.microsoft.com/l/meetup-join/xyz', 'USR-DR-001', 'د. خالد السيد', 'approved'),
('MTG-003', 'TEAM-001', 'اجتماع متابعة أسبوعي', '2027-01-05 10:00:00', 'https://zoom.us/j/123456789', 'USR-LEADER-001', 'منى أحمد', 'pending'),
('MTG-004', 'TEAM-002', 'جلسة عصف ذهني للمتطلبات', '2026-12-12 13:00:00', 'https://meet.google.com/mno-pqrs-tuv', 'USR-LEADER-013', 'آية محمد رشاد', 'approved');

-- =============================================================================
-- 13. رسائل المحادثة (Chat Messages)
-- =============================================================================

INSERT INTO `chat_messages` (`id`, `team_id`, `sender_id`, `sender_name`, `sender_role`, `text`, `created_at`) VALUES
('MSG-001', 'TEAM-001', 'USR-DR-001', 'د. خالد السيد', 'doctor', 'أهلاً بالفريق! تم اعتماد استمارة التسجيل رسمياً. مبروك لكم جميعاً.', '2026-12-02 09:00:00'),
('MSG-002', 'TEAM-001', 'USR-LEADER-001', 'منى أحمد', 'leader', 'شكراً دكتور! سنبدأ العمل على المهام فوراً.', '2026-12-02 09:05:00'),
('MSG-003', 'TEAM-001', 'USR-STU-002', 'يوسف علي', 'student', 'سأبدأ بتصميم قاعدة البيانات اليوم.', '2026-12-02 09:10:00'),
('MSG-004', 'TEAM-001', 'USR-STU-003', 'سارة حسن', 'student', 'سأعمل على واجهة تسجيل الدخول.', '2026-12-02 09:12:00'),
('MSG-005', 'TEAM-001', 'USR-DR-001', 'د. خالد السيد', 'doctor', 'ممتاز! تذكروا أن موعد التسليم الأول بعد أسبوعين.', '2026-12-02 09:15:00'),
('MSG-006', 'TEAM-002', 'USR-LEADER-013', 'آية محمد رشاد', 'leader', 'مرحباً بالفريق! استمارتنا قيد المراجعة.', '2026-12-05 10:00:00'),
('MSG-007', 'TEAM-002', 'USR-STU-014', 'مصطفى حسام الدين', 'student', 'سأبدأ بدراسة الجدوى.', '2026-12-05 10:05:00');

-- =============================================================================
-- 14. سجل العضوية (Membership History)
-- =============================================================================

INSERT INTO `membership_history` (`id`, `user_id`, `student_code`, `student_name`, `team_id`, `team_code`, `team_title`, `action`, `reason`, `actor_name`, `joined_at`, `left_at`) VALUES
('MH-001', 'USR-LEADER-001', '20220101', 'منى أحمد', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-002', 'USR-STU-002', '20220102', 'يوسف علي', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-003', 'USR-STU-003', '20220103', 'سارة حسن', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-004', 'USR-STU-004', '20220104', 'عمر طارق عبد الله', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-005', 'USR-STU-005', '20220105', 'مريم خالد إبراهيم', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-006', 'USR-STU-006', '20220106', 'نورهان عادل سعيد', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-007', 'USR-STU-007', '20220107', 'كريم مصطفى فؤاد', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-008', 'USR-STU-008', '20220108', 'هبة سامي نبيل', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-009', 'USR-STU-009', '20220109', 'زياد أشرف كمال', 'TEAM-001', 'GP-2026-01', 'نظام إدارة مواعيد العيادات الذكي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-01', NULL),
('MH-010', 'USR-LEADER-013', '20220115', 'آية محمد رشاد', 'TEAM-002', 'GP-2026-02', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-05', NULL),
('MH-011', 'USR-STU-014', '20220116', 'مصطفى حسام الدين', 'TEAM-002', 'GP-2026-02', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-05', NULL),
('MH-012', 'USR-STU-015', '20220118', 'سلمى وائل محمود', 'TEAM-002', 'GP-2026-02', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-05', NULL),
('MH-013', 'USR-STU-016', '20220124', 'طارق عماد فوزي', 'TEAM-002', 'GP-2026-02', 'نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'joined', 'تسجيل مبدئي في الفريق', 'النظام الأكاديمي', '2026-12-05', NULL);

-- =============================================================================
-- 15. إشعارات تفعيل الحساب (Login Notices)
-- =============================================================================

INSERT INTO `login_notices` (`id`, `user_id`, `project_name`, `message`, `created_at`, `dismissed`) VALUES
('LN-001', 'USR-LEADER-001', 'نظام إدارة مواعيد العيادات الذكي', 'تم تفعيل حسابك في مشروع نظام إدارة مواعيد العيادات الذكي', '2026-12-02', FALSE),
('LN-002', 'USR-STU-002', 'نظام إدارة مواعيد العيادات الذكي', 'تم تفعيل حسابك في مشروع نظام إدارة مواعيد العيادات الذكي', '2026-12-02', FALSE),
('LN-003', 'USR-STU-003', 'نظام إدارة مواعيد العيادات الذكي', 'تم تفعيل حسابك في مشروع نظام إدارة مواعيد العيادات الذكي', '2026-12-02', FALSE);

-- =============================================================================
-- 16. تنبيهات قائد الفريق (Leader Notices)
-- =============================================================================

-- لا توجد تنبيهات حالياً لأن لا توجد مهام غير مسندة

-- =============================================================================
-- 17. تعارضات البيانات (Data Conflicts)
-- =============================================================================

-- لا توجد تعارضات في البيانات التجريبية النظيفة

-- =============================================================================
-- 18. سجل التدقيق (Audit Logs)
-- =============================================================================

INSERT INTO `audit_logs` (`id`, `timestamp`, `actor_id`, `actor_name`, `action_type`, `target_user_id`, `target_label`, `details`) VALUES
('AL-001', '2026-12-01 09:30:00', 'USR-ADMIN-001', 'السوبر أدمن', 'team_create', NULL, 'GP-2026-01 — نظام إدارة مواعيد العيادات الذكي', 'إنشاء الفريق وتعيين د. خالد السيد مشرفاً ومنى أحمد قائدة للفريق.'),
('AL-002', '2026-12-01 10:00:00', 'USR-ADMIN-001', 'السوبر أدمن', 'team_create', NULL, 'GP-2026-02 — نظام تتبع سلسلة الإمداد بالذكاء الاصطناعي', 'إنشاء الفريق وتعيين آية محمد رشاد قائدة للفريق.'),
('AL-003', '2026-12-01 10:15:00', 'USR-ADMIN-001', 'السوبر أدمن', 'team_assign_member', 'USR-STU-002', 'سارة حسن (20220103)', 'إسناد الطالبة إلى فريق GP-2026-01 وإضافتها إلى مجموعة المحادثة.'),
('AL-004', '2026-12-01 10:15:00', 'USR-ADMIN-001', 'السوبر أدمن', 'team_assign_member', 'USR-STU-003', 'عمر طارق عبد الله (20220104)', 'إسناد الطالب إلى فريق GP-2026-01 وإضافته إلى مجموعة المحادثة.'),
('AL-005', '2026-12-02 09:00:00', 'USR-DR-001', 'د. خالد السيد', 'registration_update', NULL, 'PRJ-2026-001', 'اعتماد استمارة التسجيل رقم PRJ-2026-001 لفريق GP-2026-01.'),
('AL-006', '2026-12-02 09:00:00', 'USR-DR-001', 'د. خالد السيد', 'membership_join', 'USR-LEADER-001', 'منى أحمد (20220101)', 'تفعيل عضوية القائدة في الفريق بعد اعتماد الاستمارة.'),
('AL-007', '2026-12-02 09:00:00', 'USR-DR-001', 'د. خالد السيد', 'membership_join', 'USR-STU-002', 'يوسف علي (20220102)', 'تفعيل عضوية الطالب في الفريق بعد اعتماد الاستمارة.'),
('AL-008', '2026-12-02 09:00:00', 'USR-DR-001', 'د. خالد السيد', 'membership_join', 'USR-STU-003', 'سارة حسن (20220103)', 'تفعيل عضوية الطالبة في الفريق بعد اعتماد الاستمارة.');

-- =============================================================================
-- تفعيل فحص المفاتيح الخارجية
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- استعلامات للتحقق من البيانات
-- =============================================================================

-- SELECT 'Users' as table_name, COUNT(*) as count FROM users
-- UNION ALL SELECT 'Teams', COUNT(*) FROM teams
-- UNION ALL SELECT 'Project Registrations', COUNT(*) FROM project_registrations
-- UNION ALL SELECT 'Registration Students', COUNT(*) FROM registration_students
-- UNION ALL SELECT 'Student Reservations', COUNT(*) FROM student_reservations
-- UNION ALL SELECT 'Tasks', COUNT(*) FROM tasks
-- UNION ALL SELECT 'Submissions', COUNT(*) FROM submissions
-- UNION ALL SELECT 'Feedbacks', COUNT(*) FROM feedbacks
-- UNION ALL SELECT 'Meetings', COUNT(*) FROM meetings
-- UNION ALL SELECT 'Chat Messages', COUNT(*) FROM chat_messages
-- UNION ALL SELECT 'Membership History', COUNT(*) FROM membership_history
-- UNION ALL SELECT 'Audit Logs', COUNT(*) FROM audit_logs;