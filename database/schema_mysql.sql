-- مخطط قاعدة البيانات الشامل لمنصة متابعة مشاريع التخرج
-- معهد الجزيرة العالي (ELgazeera Institute)
-- متوافق مع MySQL 8.0+ / MariaDB 10.5+ (Laragon)

-- =============================================================================
-- إعدادات الجلسة
-- =============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =============================================================================
-- 1. جدول المستخدمين والحسابات (users)
-- =============================================================================

CREATE TABLE `users` (
    `id` VARCHAR(64) PRIMARY KEY,
    `name` VARCHAR(150) NOT NULL,
    `code` VARCHAR(40) UNIQUE NOT NULL,
    `email` VARCHAR(150) UNIQUE NOT NULL,
    `password_hash` TEXT NOT NULL,
    `role` ENUM('student','leader','doctor','admin') NOT NULL,
    `team_id` VARCHAR(64), -- FK to teams.id, nullable
    `status` ENUM('active','disabled') NOT NULL DEFAULT 'active',
    `department` VARCHAR(120) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_users_team_id` ON `users`(`team_id`);
CREATE INDEX `idx_users_role` ON `users`(`role`);
CREATE INDEX `idx_users_status` ON `users`(`status`);

-- =============================================================================
-- 2. جدول مصفوفة صلاحيات الأدوار (role_permissions)
-- =============================================================================

CREATE TABLE `role_permissions` (
    `role` ENUM('student','leader','doctor','admin') NOT NULL,
    `permission_key` VARCHAR(64) NOT NULL,
    PRIMARY KEY (`role`, `permission_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 3. جدول الاستثناءات الفردية للصلاحيات (user_permission_overrides)
-- =============================================================================

CREATE TABLE `user_permission_overrides` (
    `user_id` VARCHAR(64) NOT NULL,
    `permission_key` VARCHAR(64) NOT NULL,
    `is_allowed` BOOLEAN NOT NULL,
    PRIMARY KEY (`user_id`, `permission_key`),
    CONSTRAINT `fk_upo_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 4. جدول الفرق والمشاريع (teams)
-- =============================================================================

CREATE TABLE `teams` (
    `id` VARCHAR(64) PRIMARY KEY,
    `code` VARCHAR(30) UNIQUE NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `doctor_id` VARCHAR(64),
    `leader_id` VARCHAR(64) UNIQUE,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_teams_doctor` FOREIGN KEY (`doctor_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_teams_leader` FOREIGN KEY (`leader_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_teams_doctor_id` ON `teams`(`doctor_id`);
CREATE INDEX `idx_teams_leader_id` ON `teams`(`leader_id`);

-- =============================================================================
-- 5. جدول أعضاء مجموعة المحادثة (team_chat_members)
-- =============================================================================

CREATE TABLE `team_chat_members` (
    `team_id` VARCHAR(64) NOT NULL,
    `user_id` VARCHAR(64) NOT NULL,
    `added_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`team_id`, `user_id`),
    CONSTRAINT `fk_tcm_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_tcm_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 6. جدول استمارات تسجيل بحث التخرج (project_registrations)
-- =============================================================================

CREATE TABLE `project_registrations` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) UNIQUE NOT NULL,
    `leader_id` VARCHAR(64) NOT NULL,
    `project_number` VARCHAR(30) UNIQUE NOT NULL,
    `coordinator_name` VARCHAR(150) NOT NULL,
    `project_name` VARCHAR(255) NOT NULL,
    `specialization` ENUM('نظم المعلومات','علوم الحاسب','إدارة الأعمال') NOT NULL,
    `status` ENUM('pending','approved','needs_edit','rejected') NOT NULL,
    `submitted_at` DATE NOT NULL,
    `approved_at` DATE,
    `doctor_signature_name` VARCHAR(150),
    `reviewer_name` VARCHAR(150),
    `review_note` TEXT,
    CONSTRAINT `fk_pr_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_pr_leader` FOREIGN KEY (`leader_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_pr_status` ON `project_registrations`(`status`);
CREATE INDEX `idx_pr_leader` ON `project_registrations`(`leader_id`);

-- =============================================================================
-- 7. جدول صفوف الطلاب داخل الاستمارة (registration_students)
-- =============================================================================

CREATE TABLE `registration_students` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `registration_id` VARCHAR(64) NOT NULL,
    `row_number` SMALLINT NOT NULL CHECK (`row_number` BETWEEN 1 AND 12),
    `user_id` VARCHAR(64) NOT NULL,
    `student_code` VARCHAR(40) NOT NULL,
    `student_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(15) NOT NULL,
    `registration_date` DATE NOT NULL,
    UNIQUE KEY `uk_rs_reg_row` (`registration_id`, `row_number`),
    UNIQUE KEY `uk_rs_reg_user` (`registration_id`, `user_id`),
    UNIQUE KEY `uk_rs_reg_phone` (`registration_id`, `phone`),
    CONSTRAINT `fk_rs_reg` FOREIGN KEY (`registration_id`) REFERENCES `project_registrations`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_rs_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_rs_user` ON `registration_students`(`user_id`);

-- =============================================================================
-- 8. جدول حجوزات الطلاب (student_reservations)
-- =============================================================================

CREATE TABLE `student_reservations` (
    `user_id` VARCHAR(64) PRIMARY KEY,
    `student_code` VARCHAR(40) UNIQUE NOT NULL,
    `team_id` VARCHAR(64) NOT NULL,
    `registration_id` VARCHAR(64) NOT NULL,
    `project_name` VARCHAR(255) NOT NULL,
    `reserved_at` DATE NOT NULL,
    CONSTRAINT `fk_sr_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_sr_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_sr_reg` FOREIGN KEY (`registration_id`) REFERENCES `project_registrations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_sr_team` ON `student_reservations`(`team_id`);
CREATE INDEX `idx_sr_reg` ON `student_reservations`(`registration_id`);

-- =============================================================================
-- 9. جدول الطلبات الواردة للدكتور (project_requests)
-- =============================================================================

CREATE TABLE `project_requests` (
    `id` VARCHAR(64) PRIMARY KEY,
    `request_type` ENUM('registration','leave_request') NOT NULL DEFAULT 'registration',
    `team_id` VARCHAR(64),
    `registration_id` VARCHAR(64),
    `student_id` VARCHAR(64),
    `student_code` VARCHAR(40),
    `leave_reason` TEXT,
    `title` VARCHAR(255) NOT NULL,
    `members_summary` TEXT NOT NULL,
    `description` TEXT NOT NULL,
    `submitted_date` DATE NOT NULL,
    `status` ENUM('pending','accepted','rejected','needs_edit') NOT NULL,
    `review_note` TEXT,
    CONSTRAINT `fk_prq_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_prq_reg` FOREIGN KEY (`registration_id`) REFERENCES `project_registrations`(`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_prq_student` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_prq_team` ON `project_requests`(`team_id`);
CREATE INDEX `idx_prq_status` ON `project_requests`(`status`);
CREATE INDEX `idx_prq_type` ON `project_requests`(`request_type`);

-- =============================================================================
-- 10. جدول مهام المشروع (tasks)
-- =============================================================================

CREATE TABLE `tasks` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `description` TEXT NOT NULL,
    `assignee_id` VARCHAR(64),
    `due_date` DATE NOT NULL,
    `priority` ENUM('high','medium','low') NOT NULL,
    `status` ENUM('todo','in_progress','in_review','done') NOT NULL DEFAULT 'todo',
    `created_at` DATE NOT NULL,
    CONSTRAINT `fk_tasks_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_tasks_assignee` FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_tasks_team` ON `tasks`(`team_id`);
CREATE INDEX `idx_tasks_assignee` ON `tasks`(`assignee_id`);
CREATE INDEX `idx_tasks_status` ON `tasks`(`status`);
CREATE INDEX `idx_tasks_due_date` ON `tasks`(`due_date`);

-- =============================================================================
-- 11. جدول تسليمات الطلاب (submissions)
-- =============================================================================

CREATE TABLE `submissions` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `submitter_id` VARCHAR(64) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `file_url` TEXT NOT NULL,
    `file_size_label` VARCHAR(40) NOT NULL,
    `notes` TEXT NOT NULL,
    `submitted_at` DATE NOT NULL,
    `status` ENUM('under_review','accepted','needs_edit','rejected') NOT NULL DEFAULT 'under_review',
    CONSTRAINT `fk_sub_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_sub_submitter` FOREIGN KEY (`submitter_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_sub_team` ON `submissions`(`team_id`);
CREATE INDEX `idx_sub_submitter` ON `submissions`(`submitter_id`);
CREATE INDEX `idx_sub_status` ON `submissions`(`status`);

-- =============================================================================
-- 12. جدول إشعارات التسليمات الجديدة (submission_notifications)
-- =============================================================================

CREATE TABLE `submission_notifications` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `submission_id` VARCHAR(64) NOT NULL,
    `submitter_id` VARCHAR(64) NOT NULL,
    `submitter_name` VARCHAR(150) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_sn_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_sn_sub` FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_sn_submitter` FOREIGN KEY (`submitter_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `notification_reads` (
    `notification_id` VARCHAR(64) NOT NULL,
    `user_id` VARCHAR(64) NOT NULL,
    PRIMARY KEY (`notification_id`, `user_id`),
    CONSTRAINT `fk_nr_notification` FOREIGN KEY (`notification_id`) REFERENCES `submission_notifications`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_nr_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_sn_team` ON `submission_notifications`(`team_id`);

-- =============================================================================
-- 13. جدول ملاحظات المشرف الأكاديمي (feedbacks)
-- =============================================================================

CREATE TABLE `feedbacks` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `author_id` VARCHAR(64) NOT NULL,
    `author_name` VARCHAR(150) NOT NULL,
    `target_type` ENUM('submission','task') NOT NULL,
    `target_title` VARCHAR(255) NOT NULL,
    `comment` TEXT NOT NULL,
    `created_at` DATE NOT NULL,
    `resolved` BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT `fk_fb_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_fb_author` FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_fb_team` ON `feedbacks`(`team_id`);
CREATE INDEX `idx_fb_author` ON `feedbacks`(`author_id`);
CREATE INDEX `idx_fb_resolved` ON `feedbacks`(`resolved`);

-- =============================================================================
-- 14. جدول الاجتماعات الخارجية (meetings)
-- =============================================================================

CREATE TABLE `meetings` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `scheduled_at` TIMESTAMP NOT NULL,
    `link` TEXT NOT NULL,
    `created_by_id` VARCHAR(64) NOT NULL,
    `created_by_name` VARCHAR(150) NOT NULL,
    `status` ENUM('pending','approved') NOT NULL,
    CONSTRAINT `fk_mt_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_mt_creator` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    CONSTRAINT `chk_mt_link` CHECK (`link` LIKE 'https://%')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_mt_team` ON `meetings`(`team_id`);
CREATE INDEX `idx_mt_status` ON `meetings`(`status`);
CREATE INDEX `idx_mt_scheduled` ON `meetings`(`scheduled_at`);

-- =============================================================================
-- 15. جدول رسائل المحادثة الجماعية (chat_messages)
-- =============================================================================

CREATE TABLE `chat_messages` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `sender_id` VARCHAR(64) NOT NULL,
    `sender_name` VARCHAR(150) NOT NULL,
    `sender_role` ENUM('student','leader','doctor','admin') NOT NULL,
    `text` TEXT NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_cm_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_cm_sender` FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_cm_team` ON `chat_messages`(`team_id`);
CREATE INDEX `idx_cm_created` ON `chat_messages`(`created_at`);

-- =============================================================================
-- 16. جدول سجل العضوية (membership_history)
-- =============================================================================

CREATE TABLE `membership_history` (
    `id` VARCHAR(64) PRIMARY KEY,
    `user_id` VARCHAR(64) NOT NULL,
    `student_code` VARCHAR(40) NOT NULL,
    `student_name` VARCHAR(150) NOT NULL,
    `team_id` VARCHAR(64) NOT NULL,
    `team_code` VARCHAR(30) NOT NULL,
    `team_title` VARCHAR(255) NOT NULL,
    `action` ENUM('joined','left','removed','moved') NOT NULL,
    `reason` TEXT NOT NULL,
    `actor_name` VARCHAR(150) NOT NULL,
    `joined_at` DATE NOT NULL,
    `left_at` DATE,
    CONSTRAINT `fk_mh_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_mh_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_mh_user` ON `membership_history`(`user_id`);
CREATE INDEX `idx_mh_team` ON `membership_history`(`team_id`);
CREATE INDEX `idx_mh_action` ON `membership_history`(`action`);

-- =============================================================================
-- 17. جدول إشعارات تفعيل الحساب (login_notices)
-- =============================================================================

CREATE TABLE `login_notices` (
    `id` VARCHAR(64) PRIMARY KEY,
    `user_id` VARCHAR(64) NOT NULL,
    `project_name` VARCHAR(255) NOT NULL,
    `message` TEXT NOT NULL,
    `created_at` DATE NOT NULL,
    `dismissed` BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT `fk_ln_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_ln_user` ON `login_notices`(`user_id`);

-- =============================================================================
-- 18. جدول تنبيهات قائد الفريق (leader_notices)
-- =============================================================================

CREATE TABLE `leader_notices` (
    `id` VARCHAR(64) PRIMARY KEY,
    `team_id` VARCHAR(64) NOT NULL,
    `message` TEXT NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_ln_team` FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `leader_notice_reads` (
    `notice_id` VARCHAR(64) NOT NULL,
    `user_id` VARCHAR(64) NOT NULL,
    PRIMARY KEY (`notice_id`, `user_id`),
    CONSTRAINT `fk_lnr_notice` FOREIGN KEY (`notice_id`) REFERENCES `leader_notices`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_lnr_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 19. جدول تعارضات البيانات (data_conflicts)
-- =============================================================================

CREATE TABLE `data_conflicts` (
    `id` VARCHAR(64) PRIMARY KEY,
    `detected_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `student_code` VARCHAR(40) NOT NULL,
    `student_name` VARCHAR(150) NOT NULL,
    `kept_team_label` VARCHAR(255) NOT NULL,
    `removed_from_label` VARCHAR(255) NOT NULL,
    `details` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `conflict_acks` (
    `conflict_id` VARCHAR(64) NOT NULL,
    `user_id` VARCHAR(64) NOT NULL,
    PRIMARY KEY (`conflict_id`, `user_id`),
    CONSTRAINT `fk_ca_conflict` FOREIGN KEY (`conflict_id`) REFERENCES `data_conflicts`(`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_ca_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 20. جدول سجل التدقيق الشامل (audit_logs)
-- =============================================================================

CREATE TABLE `audit_logs` (
    `id` VARCHAR(64) PRIMARY KEY,
    `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `actor_id` VARCHAR(64) NOT NULL,
    `actor_name` VARCHAR(150) NOT NULL,
    `action_type` ENUM(
        'account_create', 'account_edit', 'account_disable', 'account_enable',
        'password_reset', 'role_change', 'role_permissions_update', 'role_permissions_reset',
        'user_permissions_override', 'user_permissions_clear', 'team_create', 'team_assign_member',
        'team_leader_change', 'team_doctor_change', 'team_chat_member', 'registration_update',
        'membership_join', 'membership_leave', 'membership_move', 'membership_remove',
        'reservation_release', 'data_conflict_repaired'
    ) NOT NULL,
    `target_user_id` VARCHAR(64),
    `target_label` VARCHAR(255) NOT NULL,
    `details` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_al_timestamp` ON `audit_logs`(`timestamp`);
CREATE INDEX `idx_al_actor` ON `audit_logs`(`actor_id`);
CREATE INDEX `idx_al_action` ON `audit_logs`(`action_type`);
CREATE INDEX `idx_al_target_user` ON `audit_logs`(`target_user_id`);

-- =============================================================================
-- بيانات أولية: صلاحيات الأدوار الافتراضية
-- =============================================================================

INSERT INTO `role_permissions` (`role`, `permission_key`) VALUES
-- طالب
('student', 'tasks.start'),
('student', 'submissions.upload'),
('student', 'chat.use'),
('student', 'feedback.view'),
-- قائد الفريق
('leader', 'tasks.view_all'),
('leader', 'tasks.create'),
('leader', 'tasks.start'),
('leader', 'submissions.view_all'),
('leader', 'submissions.decide'),
('leader', 'meetings.add'),
('leader', 'chat.use'),
('leader', 'feedback.view'),
('leader', 'registration.submit'),
-- الدكتور المشرف
('doctor', 'tasks.view_all'),
('doctor', 'tasks.create'),
('doctor', 'tasks.set_review_done'),
('doctor', 'submissions.view_all'),
('doctor', 'submissions.decide'),
('doctor', 'meetings.add'),
('doctor', 'meetings.approve'),
('doctor', 'meetings.delete'),
('doctor', 'chat.use'),
('doctor', 'chat.manage_members'),
('doctor', 'requests.manage'),
('doctor', 'feedback.view'),
('doctor', 'feedback.write'),
-- السوبر أدمن (جميع الصلاحيات)
('admin', 'tasks.view_all'),
('admin', 'tasks.create'),
('admin', 'tasks.start'),
('admin', 'tasks.set_review_done'),
('admin', 'submissions.upload'),
('admin', 'submissions.view_all'),
('admin', 'submissions.decide'),
('admin', 'meetings.add'),
('admin', 'meetings.approve'),
('admin', 'meetings.delete'),
('admin', 'chat.use'),
('admin', 'chat.manage_members'),
('admin', 'requests.manage'),
('admin', 'feedback.view'),
('admin', 'feedback.write'),
('admin', 'registration.submit');

-- =============================================================================
-- Triggers للسقف الأقصى 13 عضواً في المحادثة
-- =============================================================================

DELIMITER $$

CREATE TRIGGER `trigger_max_chat_members_insert`
BEFORE INSERT ON `team_chat_members`
FOR EACH ROW
BEGIN
    DECLARE member_count INT;
    SELECT COUNT(*) INTO member_count FROM `team_chat_members` WHERE `team_id` = NEW.`team_id`;
    IF member_count >= 13 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'المجموعة مكتملة - الحد الأقصى 13 عضواً';
    END IF;
END$$

CREATE TRIGGER `trigger_max_chat_members_update`
BEFORE UPDATE ON `team_chat_members`
FOR EACH ROW
BEGIN
    DECLARE member_count INT;
    SELECT COUNT(*) INTO member_count FROM `team_chat_members` WHERE `team_id` = NEW.`team_id`;
    IF member_count >= 13 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'المجموعة مكتملة - الحد الأقصى 13 عضواً';
    END IF;
END$$

DELIMITER ;

-- =============================================================================
-- Views مفيدة للاستعلامات الشائعة
-- =============================================================================

-- عرض: الطلاب النشطين مع فرقهم
CREATE OR REPLACE VIEW `active_students_with_teams` AS
SELECT u.`id`, u.`name`, u.`code`, u.`email`, u.`team_id`, t.`code` as `team_code`, t.`title` as `team_title`
FROM `users` u
LEFT JOIN `teams` t ON u.`team_id` = t.`id`
WHERE u.`role` = 'student' AND u.`status` = 'active' AND u.`team_id` IS NOT NULL;

-- عرض: المهام مع أسماء المسندين
CREATE OR REPLACE VIEW `tasks_with_assignees` AS
SELECT tsk.*, u.`name` as `assignee_name`, u.`code` as `assignee_code`
FROM `tasks` tsk
LEFT JOIN `users` u ON tsk.`assignee_id` = u.`id`;

-- عرض: التسليمات مع بيانات مقدمها
CREATE OR REPLACE VIEW `submissions_with_submitter` AS
SELECT s.*, u.`name` as `submitter_name`, u.`code` as `submitter_code`
FROM `submissions` s
JOIN `users` u ON s.`submitter_id` = u.`id`;

-- عرض: الاجتماعات القادمة
CREATE OR REPLACE VIEW `upcoming_meetings` AS
SELECT m.*, t.`code` as `team_code`, t.`title` as `team_title`
FROM `meetings` m
JOIN `teams` t ON m.`team_id` = t.`id`
WHERE m.`scheduled_at` >= NOW() AND m.`status` = 'approved'
ORDER BY m.`scheduled_at` ASC;

-- =============================================================================
-- تفعيل فحص المفاتيح الخارجية
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- تعليقات توثيقية (Comments)
-- =============================================================================

ALTER TABLE `users` COMMENT = 'المستخدمون والحسابات - مصدر الحقيقة الوحيد لانتماء الطالب هو حقل team_id';
ALTER TABLE `teams` COMMENT = 'الفرق ومشاريع التخرج';
ALTER TABLE `team_chat_members` COMMENT = 'أعضاء مجموعة المحادثة - حد أقصى 13 عضواً لكل فريق (دكتور + حتى 12 طالب)';
ALTER TABLE `project_registrations` COMMENT = 'استمارات تسجيل بحث التخرج الرسمية';
ALTER TABLE `registration_students` COMMENT = 'صفوف الطلاب داخل الاستمارة - حتى 12 صفاً';
ALTER TABLE `student_reservations` COMMENT = 'حجوزات الطلاب أثناء مراجعة الاستمارة - يضمن طالب واحد في استمارة واحدة فقط';
ALTER TABLE `project_requests` COMMENT = 'الطلبات الواردة للدكتور (اعتماد استمارات، طلبات ترك فريق)';
ALTER TABLE `tasks` COMMENT = 'مهام المشروع مع آلة حالات: todo -> in_progress -> in_review -> done';
ALTER TABLE `submissions` COMMENT = 'تسليمات الطلاب مع ملاحظات إلزامية';
ALTER TABLE `feedbacks` COMMENT = 'ملاحظات المشرف الأكاديمي على التسليمات والمهام';
ALTER TABLE `meetings` COMMENT = 'الاجتماعات الخارجية برابط https://';
ALTER TABLE `chat_messages` COMMENT = 'رسائل المحادثة الجماعية';
ALTER TABLE `membership_history` COMMENT = 'سجل عضوية الطلاب - للدكتور والسوبر أدمن فقط';
ALTER TABLE `login_notices` COMMENT = 'إشعار تفعيل حساب الطالب عند الدخول';
ALTER TABLE `leader_notices` COMMENT = 'تنبيهات قائد الفريق عن المهام غير المسندة';
ALTER TABLE `data_conflicts` COMMENT = 'سجل تعارضات سلامة البيانات المكتشفة';
ALTER TABLE `audit_logs` COMMENT = 'سجل التدقيق الشامل - 22 نوع إجراء';

-- =============================================================================
-- ملاحظة: للاستخدام مع Laragon
-- =============================================================================
-- 1. افتح Laragon وابدأ MySQL/MariaDB
-- 2. أنشئ قاعدة بيانات جديدة: CREATE DATABASE gradtrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- 3. شغل هذا الملف: mysql -u root -p gradtrack < schema_mysql.sql
-- 4. أو استخدم HeidiSQL (مدمج مع Laragon) لاستيراد الملف