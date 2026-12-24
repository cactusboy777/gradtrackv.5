-- إضافة الطلاب والدكاترة الجدد إلى قاعدة بيانات gradtrack
-- معهد الجزيرة العالي (ELgazeera Institute)
-- تاريخ: 2026-12-18

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =============================================================================
-- كلمة المرور الافتراضية للجميع: "password123"
-- Hash bcrypt (12 جولة): $2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S
-- =============================================================================

-- =============================================================================
-- 1. إضافة الدكاترة (Doctors)
-- =============================================================================

-- د. دعاء - كود: DR-101-D
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-DR-101-D', 'د. دعاء', 'DR-101-D', 'DR-101-D@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'doctor', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- د. عزة - كود: DR-101-A
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-DR-101-A', 'د. عزة', 'DR-101-A', 'DR-101-A@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'doctor', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- =============================================================================
-- 2. إضافة الطلاب (Students)
-- =============================================================================

-- ناهد محمد خضر السيد - كود: 232441727
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441727', 'ناهد محمد خضر السيد', '232441727', '232441727@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- محمد نجيب فارس محمد - كود: 232441356
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441356', 'محمد نجيب فارس محمد', '232441356', '232441356@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- امل سيد علي عبدالقادر - كود: 232440228
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232440228', 'امل سيد علي عبدالقادر', '232440228', '232440228@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- محمد طاهر فتحى احمد - كود: 232441269
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441269', 'محمد طاهر فتحى احمد', '232441269', '232441269@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- مروان محمد صابر علي - كود: 232441477
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441477', 'مروان محمد صابر علي', '232441477', '232441477@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- محمد احمد سعد - كود: 232441147
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441147', 'محمد احمد سعد', '232441147', '232441147@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- يوسف علي محمد - كود: 232441956
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441956', 'يوسف علي محمد', '232441956', '232441956@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- يوسف أحمد السيد البدوي - كود: 232441887
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441887', 'يوسف أحمد السيد البدوي', '232441887', '232441887@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- محمد إبراهيم الدسوقي - كود: 2425131115
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-2425131115', 'محمد إبراهيم الدسوقي', '2425131115', '2425131115@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- مارينا فايز مكين - كود: 232441114
INSERT IGNORE INTO `users` (`id`, `name`, `code`, `email`, `password_hash`, `role`, `team_id`, `status`, `department`, `created_at`) VALUES
('USR-STU-232441114', 'مارينا فايز مكين', '232441114', '232441114@gazeera.edu.eg', '$2y$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', 'student', NULL, 'active', 'نظم المعلومات الإدارية', NOW());

-- =============================================================================
-- 3. تسجيل التدقيق (Audit Logs) للإضافة الجديدة
-- =============================================================================

INSERT INTO `audit_logs` (`id`, `timestamp`, `actor_id`, `actor_name`, `action_type`, `target_user_id`, `target_label`, `details`) VALUES
('AL-NEW-001', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-DR-101-D', 'د. دعاء (DR-101-D)', 'إضافة دكتور جديد: د. دعاء بكود DR-101-D'),
('AL-NEW-002', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-DR-101-A', 'د. عزة (DR-101-A)', 'إضافة دكتور جديد: د. عزة بكود DR-101-A'),
('AL-NEW-003', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441727', 'ناهد محمد خضر السيد (232441727)', 'إضافة طالب جديد: ناهد محمد خضر السيد بكود 232441727'),
('AL-NEW-004', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441356', 'محمد نجيب فارس محمد (232441356)', 'إضافة طالب جديد: محمد نجيب فارس محمد بكود 232441356'),
('AL-NEW-005', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232440228', 'امل سيد علي عبدالقادر (232440228)', 'إضافة طالبة جديدة: امل سيد علي عبدالقادر بكود 232440228'),
('AL-NEW-006', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441269', 'محمد طاهر فتحى احمد (232441269)', 'إضافة طالب جديد: محمد طاهر فتحى احمد بكود 232441269'),
('AL-NEW-007', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441477', 'مروان محمد صابر علي (232441477)', 'إضافة طالب جديد: مروان محمد صابر علي بكود 232441477'),
('AL-NEW-008', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441147', 'محمد احمد سعد (232441147)', 'إضافة طالب جديد: محمد احمد سعد بكود 232441147'),
('AL-NEW-009', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441956', 'يوسف علي محمد (232441956)', 'إضافة طالب جديد: يوسف علي محمد بكود 232441956'),
('AL-NEW-010', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441887', 'يوسف أحمد السيد البدوي (232441887)', 'إضافة طالب جديد: يوسف أحمد السيد البدوي بكود 232441887'),
('AL-NEW-011', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-2425131115', 'محمد إبراهيم الدسوقي (2425131115)', 'إضافة طالب جديد: محمد إبراهيم الدسوقي بكود 2425131115'),
('AL-NEW-012', NOW(), 'USR-ADMIN-001', 'السوبر أدمن', 'account_create', 'USR-STU-232441114', 'مارينا فايز مكين (232441114)', 'إضافة طالبة جديدة: مارينا فايز مكين بكود 232441114');

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- استعلام للتحقق من الإضافة
-- =============================================================================

-- SELECT role, COUNT(*) as count FROM users WHERE code IN ('DR-101-D', 'DR-101-A', '232441727', '232441356', '232440228', '232441269', '232441477', '232441147', '232441956', '232441887', '2425131115', '232441114') GROUP BY role;