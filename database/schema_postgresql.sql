-- مخطط قاعدة البيانات الشامل لمنصة متابعة مشاريع التخرج
-- معهد الجزيرة العالي (ELgazeera Institute)
-- متوافق مع PostgreSQL 14+

-- =============================================================================
-- أنواع مخصصة (Custom Types / ENUMs)
-- =============================================================================

CREATE TYPE user_role AS ENUM ('student', 'leader', 'doctor', 'admin');
CREATE TYPE account_status AS ENUM ('active', 'disabled');
CREATE TYPE registration_status AS ENUM ('pending', 'approved', 'needs_edit', 'rejected');
CREATE TYPE request_status AS ENUM ('pending', 'accepted', 'rejected', 'needs_edit');
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'in_review', 'done');
CREATE TYPE task_priority AS ENUM ('high', 'medium', 'low');
CREATE TYPE submission_status AS ENUM ('under_review', 'accepted', 'needs_edit', 'rejected');
CREATE TYPE specialization_type AS ENUM ('نظم المعلومات', 'علوم الحاسب', 'إدارة الأعمال');
CREATE TYPE membership_action AS ENUM ('joined', 'left', 'removed', 'moved');
CREATE TYPE meeting_status AS ENUM ('pending', 'approved');
CREATE TYPE feedback_target_type AS ENUM ('submission', 'task');
CREATE TYPE project_request_type AS ENUM ('registration', 'leave_request');
CREATE TYPE audit_action_type AS ENUM (
    'account_create', 'account_edit', 'account_disable', 'account_enable',
    'password_reset', 'role_change', 'role_permissions_update', 'role_permissions_reset',
    'user_permissions_override', 'user_permissions_clear', 'team_create', 'team_assign_member',
    'team_leader_change', 'team_doctor_change', 'team_chat_member', 'registration_update',
    'membership_join', 'membership_leave', 'membership_move', 'membership_remove',
    'reservation_release', 'data_conflict_repaired'
);

-- =============================================================================
-- 1. جدول المستخدمين والحسابات (users)
-- =============================================================================

CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(40) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL,
    team_id VARCHAR(64), -- FK to teams.id, nullable
    status account_status NOT NULL DEFAULT 'active',
    department VARCHAR(120) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_team_id ON users(team_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

-- =============================================================================
-- 2. جدول مصفوفة صلاحيات الأدوار (role_permissions)
-- =============================================================================

CREATE TABLE role_permissions (
    role user_role NOT NULL,
    permission_key VARCHAR(64) NOT NULL,
    PRIMARY KEY (role, permission_key)
);

-- =============================================================================
-- 3. جدول الاستثناءات الفردية للصلاحيات (user_permission_overrides)
-- =============================================================================

CREATE TABLE user_permission_overrides (
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_key VARCHAR(64) NOT NULL,
    is_allowed BOOLEAN NOT NULL,
    PRIMARY KEY (user_id, permission_key)
);

-- =============================================================================
-- 4. جدول الفرق والمشاريع (teams)
-- =============================================================================

CREATE TABLE teams (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(30) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    doctor_id VARCHAR(64) REFERENCES users(id),
    leader_id VARCHAR(64) REFERENCES users(id) UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teams_doctor_id ON teams(doctor_id);
CREATE INDEX idx_teams_leader_id ON teams(leader_id);

-- =============================================================================
-- 5. جدول أعضاء مجموعة المحادثة (team_chat_members)
-- =============================================================================

CREATE TABLE team_chat_members (
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    added_at TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (team_id, user_id)
);

-- قيد تحقق للسقف الأقصى 13 عضواً لكل فريق
-- يتم تطبيقه عبر Trigger أو في طبقة التطبيق

-- =============================================================================
-- 6. جدول استمارات تسجيل بحث التخرج (project_registrations)
-- =============================================================================

CREATE TABLE project_registrations (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) UNIQUE NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    leader_id VARCHAR(64) NOT NULL REFERENCES users(id),
    project_number VARCHAR(30) UNIQUE NOT NULL,
    coordinator_name VARCHAR(150) NOT NULL,
    project_name VARCHAR(255) NOT NULL,
    specialization specialization_type NOT NULL,
    status registration_status NOT NULL,
    submitted_at DATE NOT NULL,
    approved_at DATE,
    doctor_signature_name VARCHAR(150),
    reviewer_name VARCHAR(150),
    review_note TEXT
);

CREATE INDEX idx_project_registrations_status ON project_registrations(status);
CREATE INDEX idx_project_registrations_leader ON project_registrations(leader_id);

-- =============================================================================
-- 7. جدول صفوف الطلاب داخل الاستمارة (registration_students)
-- =============================================================================

CREATE TABLE registration_students (
    id BIGSERIAL PRIMARY KEY,
    registration_id VARCHAR(64) NOT NULL REFERENCES project_registrations(id) ON DELETE CASCADE,
    row_number SMALLINT NOT NULL CHECK (row_number BETWEEN 1 AND 12),
    user_id VARCHAR(64) NOT NULL REFERENCES users(id),
    student_code VARCHAR(40) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    registration_date DATE NOT NULL,
    UNIQUE (registration_id, row_number),
    UNIQUE (registration_id, user_id),
    UNIQUE (registration_id, phone)
);

CREATE INDEX idx_registration_students_user ON registration_students(user_id);

-- =============================================================================
-- 8. جدول حجوزات الطلاب (student_reservations)
-- =============================================================================

CREATE TABLE student_reservations (
    user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    student_code VARCHAR(40) UNIQUE NOT NULL,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    registration_id VARCHAR(64) NOT NULL REFERENCES project_registrations(id) ON DELETE CASCADE,
    project_name VARCHAR(255) NOT NULL,
    reserved_at DATE NOT NULL
);

CREATE INDEX idx_student_reservations_team ON student_reservations(team_id);
CREATE INDEX idx_student_reservations_registration ON student_reservations(registration_id);

-- =============================================================================
-- 9. جدول الطلبات الواردة للدكتور (project_requests)
-- =============================================================================

CREATE TABLE project_requests (
    id VARCHAR(64) PRIMARY KEY,
    request_type project_request_type NOT NULL DEFAULT 'registration',
    team_id VARCHAR(64) REFERENCES teams(id),
    registration_id VARCHAR(64) REFERENCES project_registrations(id),
    student_id VARCHAR(64) REFERENCES users(id),
    student_code VARCHAR(40),
    leave_reason TEXT,
    title VARCHAR(255) NOT NULL,
    members_summary TEXT NOT NULL,
    description TEXT NOT NULL,
    submitted_date DATE NOT NULL,
    status request_status NOT NULL,
    review_note TEXT
);

CREATE INDEX idx_project_requests_team ON project_requests(team_id);
CREATE INDEX idx_project_requests_status ON project_requests(status);
CREATE INDEX idx_project_requests_type ON project_requests(request_type);

-- =============================================================================
-- 10. جدول مهام المشروع (tasks)
-- =============================================================================

CREATE TABLE tasks (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    assignee_id VARCHAR(64) REFERENCES users(id),
    due_date DATE NOT NULL,
    priority task_priority NOT NULL,
    status task_status NOT NULL DEFAULT 'todo',
    created_at DATE NOT NULL
);

CREATE INDEX idx_tasks_team ON tasks(team_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);

-- =============================================================================
-- 11. جدول تسليمات الطلاب (submissions)
-- =============================================================================

CREATE TABLE submissions (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    submitter_id VARCHAR(64) NOT NULL REFERENCES users(id),
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_size_label VARCHAR(40) NOT NULL,
    notes TEXT NOT NULL,
    submitted_at DATE NOT NULL,
    status submission_status NOT NULL DEFAULT 'under_review'
);

CREATE INDEX idx_submissions_team ON submissions(team_id);
CREATE INDEX idx_submissions_submitter ON submissions(submitter_id);
CREATE INDEX idx_submissions_status ON submissions(status);

-- =============================================================================
-- 12. جدول إشعارات التسليمات الجديدة (submission_notifications)
-- =============================================================================

CREATE TABLE submission_notifications (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    submission_id VARCHAR(64) NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
    submitter_id VARCHAR(64) NOT NULL REFERENCES users(id),
    submitter_name VARCHAR(150) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- جدول وسيط لمقروئي الإشعارات
CREATE TABLE notification_reads (
    notification_id VARCHAR(64) NOT NULL REFERENCES submission_notifications(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (notification_id, user_id)
);

CREATE INDEX idx_submission_notifications_team ON submission_notifications(team_id);

-- =============================================================================
-- 13. جدول ملاحظات المشرف الأكاديمي (feedbacks)
-- =============================================================================

CREATE TABLE feedbacks (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    author_id VARCHAR(64) NOT NULL REFERENCES users(id),
    author_name VARCHAR(150) NOT NULL,
    target_type feedback_target_type NOT NULL,
    target_title VARCHAR(255) NOT NULL,
    comment TEXT NOT NULL,
    created_at DATE NOT NULL,
    resolved BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_feedbacks_team ON feedbacks(team_id);
CREATE INDEX idx_feedbacks_author ON feedbacks(author_id);
CREATE INDEX idx_feedbacks_resolved ON feedbacks(resolved);

-- =============================================================================
-- 14. جدول الاجتماعات الخارجية (meetings)
-- =============================================================================

CREATE TABLE meetings (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    scheduled_at TIMESTAMP NOT NULL,
    link TEXT NOT NULL CHECK (link LIKE 'https://%'),
    created_by_id VARCHAR(64) NOT NULL REFERENCES users(id),
    created_by_name VARCHAR(150) NOT NULL,
    status meeting_status NOT NULL
);

CREATE INDEX idx_meetings_team ON meetings(team_id);
CREATE INDEX idx_meetings_status ON meetings(status);
CREATE INDEX idx_meetings_scheduled ON meetings(scheduled_at);

-- =============================================================================
-- 15. جدول رسائل المحادثة الجماعية (chat_messages)
-- =============================================================================

CREATE TABLE chat_messages (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    sender_id VARCHAR(64) NOT NULL REFERENCES users(id),
    sender_name VARCHAR(150) NOT NULL,
    sender_role user_role NOT NULL,
    text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_team ON chat_messages(team_id);
CREATE INDEX idx_chat_messages_created ON chat_messages(created_at);

-- =============================================================================
-- 16. جدول سجل العضوية (membership_history)
-- =============================================================================

CREATE TABLE membership_history (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id),
    student_code VARCHAR(40) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id),
    team_code VARCHAR(30) NOT NULL,
    team_title VARCHAR(255) NOT NULL,
    action membership_action NOT NULL,
    reason TEXT NOT NULL,
    actor_name VARCHAR(150) NOT NULL,
    joined_at DATE NOT NULL,
    left_at DATE
);

CREATE INDEX idx_membership_history_user ON membership_history(user_id);
CREATE INDEX idx_membership_history_team ON membership_history(team_id);
CREATE INDEX idx_membership_history_action ON membership_history(action);

-- =============================================================================
-- 17. جدول إشعارات تفعيل الحساب (login_notices)
-- =============================================================================

CREATE TABLE login_notices (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_name VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at DATE NOT NULL,
    dismissed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_login_notices_user ON login_notices(user_id);

-- =============================================================================
-- 18. جدول تنبيهات قائد الفريق (leader_notices)
-- =============================================================================

CREATE TABLE leader_notices (
    id VARCHAR(64) PRIMARY KEY,
    team_id VARCHAR(64) NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- جدول وسيط لمقروئي تنبيهات القائد
CREATE TABLE leader_notice_reads (
    notice_id VARCHAR(64) NOT NULL REFERENCES leader_notices(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (notice_id, user_id)
);

-- =============================================================================
-- 19. جدول تعارضات البيانات (data_conflicts)
-- =============================================================================

CREATE TABLE data_conflicts (
    id VARCHAR(64) PRIMARY KEY,
    detected_at TIMESTAMP NOT NULL DEFAULT NOW(),
    student_code VARCHAR(40) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    kept_team_label VARCHAR(255) NOT NULL,
    removed_from_label VARCHAR(255) NOT NULL,
    details TEXT NOT NULL
);

-- جدول وسيط لمن أقرؤوا التعارض
CREATE TABLE conflict_acks (
    conflict_id VARCHAR(64) NOT NULL REFERENCES data_conflicts(id) ON DELETE CASCADE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (conflict_id, user_id)
);

-- =============================================================================
-- 20. جدول سجل التدقيق الشامل (audit_logs)
-- =============================================================================

CREATE TABLE audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    actor_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(150) NOT NULL,
    action_type audit_action_type NOT NULL,
    target_user_id VARCHAR(64),
    target_label VARCHAR(255) NOT NULL,
    details TEXT NOT NULL
);

CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action_type);
CREATE INDEX idx_audit_logs_target_user ON audit_logs(target_user_id);

-- =============================================================================
-- بيانات أولية: صلاحيات الأدوار الافتراضية
-- =============================================================================

INSERT INTO role_permissions (role, permission_key) VALUES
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
-- دوال مساعدة (Helper Functions)
-- =============================================================================

-- دالة لتوليد UUID عشوائي
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Trigger لمنع تجاوز سقف 13 عضواً في المحادثة
CREATE OR REPLACE FUNCTION check_max_chat_members()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT COUNT(*) FROM team_chat_members WHERE team_id = NEW.team_id) >= 13 THEN
        RAISE EXCEPTION 'المجموعة مكتملة - الحد الأقصى 13 عضواً';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_max_chat_members
BEFORE INSERT ON team_chat_members
FOR EACH ROW EXECUTE FUNCTION check_max_chat_members();

-- Trigger لتحديث updated_at عند التعديل (إذا أضيف حقل updated_at لاحقاً)
-- يمكن إضافة أعمدة updated_at للجداول التي تحتاج تتبع آخر تعديل

-- =============================================================================
-- Views مفيدة للاستعلامات الشائعة
-- =============================================================================

-- عرض: الطلاب النشطين مع فرقهم
CREATE VIEW active_students_with_teams AS
SELECT u.id, u.name, u.code, u.email, u.team_id, t.code as team_code, t.title as team_title
FROM users u
LEFT JOIN teams t ON u.team_id = t.id
WHERE u.role = 'student' AND u.status = 'active' AND u.team_id IS NOT NULL;

-- عرض: المهام مع أسماء المسندين
CREATE VIEW tasks_with_assignees AS
SELECT tsk.*, u.name as assignee_name, u.code as assignee_code
FROM tasks tsk
LEFT JOIN users u ON tsk.assignee_id = u.id;

-- عرض: التسليمات مع بيانات مقدمها
CREATE VIEW submissions_with_submitter AS
SELECT s.*, u.name as submitter_name, u.code as submitter_code
FROM submissions s
JOIN users u ON s.submitter_id = u.id;

-- عرض: الاجتماعات القادمة
CREATE VIEW upcoming_meetings AS
SELECT m.*, t.code as team_code, t.title as team_title
FROM meetings m
JOIN teams t ON m.team_id = t.id
WHERE m.scheduled_at >= NOW() AND m.status = 'approved'
ORDER BY m.scheduled_at ASC;

-- =============================================================================
-- تعليقات توثيقية
-- =============================================================================

COMMENT ON TABLE users IS 'المستخدمون والحسابات - مصدر الحقيقة الوحيد لانتماء الطالب هو حقل team_id';
COMMENT ON TABLE teams IS 'الفرق ومشاريع التخرج';
COMMENT ON TABLE team_chat_members IS 'أعضاء مجموعة المحادثة - حد أقصى 13 عضواً لكل فريق (دكتور + حتى 12 طالب)';
COMMENT ON TABLE project_registrations IS 'استمارات تسجيل بحث التخرج الرسمية';
COMMENT ON TABLE registration_students IS 'صفوف الطلاب داخل الاستمارة - حتى 12 صفاً';
COMMENT ON TABLE student_reservations IS 'حجوزات الطلاب أثناء مراجعة الاستمارة - يضمن طالب واحد في استمارة واحدة فقط';
COMMENT ON TABLE project_requests IS 'الطلبات الواردة للدكتور (اعتماد استمارات، طلبات ترك فريق)';
COMMENT ON TABLE tasks IS 'مهام المشروع مع آلة حالات: todo -> in_progress -> in_review -> done';
COMMENT ON TABLE submissions IS 'تسليمات الطلاب مع ملاحظات إلزامية';
COMMENT ON TABLE feedbacks IS 'ملاحظات المشرف الأكاديمي على التسليمات والمهام';
COMMENT ON TABLE meetings IS 'الاجتماعات الخارجية برابط https://';
COMMENT ON TABLE chat_messages IS 'رسائل المحادثة الجماعية';
COMMENT ON TABLE membership_history IS 'سجل عضوية الطلاب - للدكتور والسوبر أدمن فقط';
COMMENT ON TABLE login_notices IS 'إشعار تفعيل حساب الطالب عند الدخول';
COMMENT ON TABLE leader_notices IS 'تنبيهات قائد الفريق عن المهام غير المسندة';
COMMENT ON TABLE data_conflicts IS 'سجل تعارضات سلامة البيانات المكتشفة';
COMMENT ON TABLE audit_logs IS 'سجل التدقيق الشامل - 22 نوع إجراء';

COMMENT ON COLUMN users.team_id IS 'مصدر الحقيقة الوحيد لانتماء الطالب - طالب واحد = فريق واحد أو NULL';
COMMENT ON COLUMN tasks.assignee_id IS 'عند مغادرة الطالب تصبح المهام المفتوحة NULL وتظهر كـ "غير مسند"';
COMMENT ON TABLE student_reservations IS 'PK على user_id يضمن على مستوى DB أن الطالب محجوز في استمارة واحدة فقط';