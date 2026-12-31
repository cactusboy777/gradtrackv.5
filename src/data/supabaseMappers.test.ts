import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AppState,
  createEmptyAppState,
  createSeedState,
} from './projectStore';
import {
  assembleAppState,
  computeAppStateDiff,
  isAppStateDiffEmpty,
  mapAuditLogToRow,
  mapChatMessageToRow,
  mapDataConflictToRow,
  mapFeedbackToRow,
  mapLeaderNoticeToRow,
  mapLoginNoticeToRow,
  mapMeetingToRow,
  mapMembershipHistoryToRow,
  mapNotificationToRow,
  mapProfileToUser,
  mapRegistrationToRow,
  mapRequestToRow,
  mapRowToAuditLog,
  mapRowToChatMessage,
  mapRowToDataConflict,
  mapRowToFeedback,
  mapRowToLeaderNotice,
  mapRowToLoginNotice,
  mapRowToMeeting,
  mapRowToMembershipHistory,
  mapRowToNotification,
  mapRowToRegistration,
  mapRowToRequest,
  mapRowToSubmission,
  mapRowToTask,
  mapSubmissionToRow,
  mapTaskToRow,
  mapTeamToRow,
  mapRowToTeam,
  mapApprovalToRow,
  mapRowToApproval,
  mapUserNotificationToRow,
  mapRowToUserNotification,
  mapUserToProfileRow,
  normalizeUserForCompare,
  splitEntityUpserts,
} from './supabaseMappers';
const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';
const U3 = '33333333-3333-4333-8333-333333333333';

test('createEmptyAppState has no demo data and safe default permissions', () => {
  const s = createEmptyAppState();
  assert.equal(s.currentUserId, null);
  assert.equal(s.users.length, 0);
  assert.equal(s.teams.length, 0);
  assert.equal(s.chatMessages.length, 0);
  assert.equal(s.registrations.length, 0);
  assert.ok(s.rolePermissions.admin.length > 0);
  assert.ok(s.rolePermissions.student.includes('submissions.upload'));
});

test('profile mapper round-trips fields without storing passwords', () => {
  const u = {
    id: U1,
    name: 'ناهد محمد خضر السيد',
    code: '232441727',
    email: '232441727@Gazeera.edu.eg',
    password: 'super-secret',
    role: 'student' as const,
    teamId: null,
    status: 'active' as const,
    department: 'نظم المعلومات الإدارية',
    permissionOverrides: { 'chat.use': false },
  };
  const row = mapUserToProfileRow(u);
  assert.equal('password' in row, false);
  const back = mapProfileToUser(row);
  assert.equal(back.email, '232441727@gazeera.edu.eg');
  assert.equal(back.password, '');
  assert.equal(back.name, u.name);
  assert.equal(back.code, u.code);
  assert.equal(back.teamId, null);
  assert.deepEqual(back.permissionOverrides, { 'chat.use': false });
});

test('domain row mappers round-trip optional and nullable fields cleanly', () => {
  const task = {
    id: 't1',
    teamId: 'team-1',
    title: 'مهمة',
    description: 'وصف',
    assigneeId: '',
    dueDate: '2026-12-30',
    priority: 'high' as const,
    status: 'todo' as const,
    createdAt: '2026-12-29',
  };
  const taskRow = mapTaskToRow(task);
  assert.equal(taskRow.assignee_id, null);
  assert.deepEqual(mapRowToTask(taskRow), task);

  const sub = {
    id: 's1',
    teamId: 'team-1',
    submitterId: U1,
    fileName: 'doc.pdf',
    fileSizeLabel: '120 KB',
    notes: 'ملاحظة',
    submittedAt: '2026-12-29',
    status: 'under_review' as const,
    filePath: 'team-1/s1/abc.pdf',
  };
  assert.deepEqual(mapRowToSubmission(mapSubmissionToRow(sub)), sub);
  const subNoPath = { ...sub, filePath: undefined };
  const { filePath: _omittedPath, ...expectedSubNoPath } = sub;
  void _omittedPath;
  assert.deepEqual(mapRowToSubmission(mapSubmissionToRow(subNoPath)), expectedSubNoPath);

  const meeting = {
    id: 'm1',
    teamId: 'team-1',
    title: 'اجتماع',
    date: '2026-12-30T14:30',
    link: 'https://meet.example.com/abc',
    createdById: U1,
    createdByName: 'د. دعاء',
    status: 'approved' as const,
  };
  assert.deepEqual(mapRowToMeeting(mapMeetingToRow(meeting)), meeting);

  const req = {
    id: 'r1',
    requestType: 'leave_request' as const,
    teamId: 'team-1',
    studentId: U2,
    studentCode: '232441356',
    leaveReason: 'ظروف',
    title: 'طلب ترك',
    members: 'محمد',
    description: 'وصف',
    submittedDate: '2026-12-29',
    status: 'pending' as const,
  };
  assert.deepEqual(mapRowToRequest(mapRequestToRow(req)), req);

  const reg = {
    id: 'reg1',
    teamId: 'team-1',
    leaderId: U1,
    coordinatorName: 'د. دعاء',
    projectName: 'مشروع',
    specialization: 'نظم المعلومات' as const,
    projectNumber: 'PRJ-2026-001',
    students: [
      {
        rowNumber: 1,
        userId: U1,
        studentCode: '232441727',
        studentName: 'ناهد',
        phone: '01000000001',
        registrationDate: '2026-12-29',
      },
    ],
    status: 'approved' as const,
    submittedAt: '2026-12-29',
    approvedAt: '2026-12-29',
    assistantDoctorId: U3,
    assistantDoctorName: 'د. عزة',
  };
  assert.deepEqual(mapRowToRegistration(mapRegistrationToRow(reg)), reg);

  const chat = {
    id: 'c1',
    teamId: 'team-1',
    senderId: U1,
    senderName: 'ناهد',
    senderRole: 'leader' as const,
    text: 'أهلاً',
    timestamp: '10:15 ص',
  };
  assert.deepEqual(mapRowToChatMessage(mapChatMessageToRow(chat)), chat);

  const notif = {
    id: 'n1',
    teamId: 'team-1',
    submissionId: 's1',
    submitterId: U1,
    submitterName: 'ناهد',
    fileName: 'doc.pdf',
    createdAt: '2026-12-29 · 10:00',
    readByIds: [U2],
  };
  assert.deepEqual(mapRowToNotification(mapNotificationToRow(notif)), notif);

  const fb = {
    id: 'f1',
    teamId: 'team-1',
    authorId: U3,
    authorName: 'د. دعاء',
    targetType: 'task' as const,
    targetTitle: 'مهمة',
    comment: 'ممتاز',
    createdAt: '2026-12-29',
    resolved: false,
  };
  assert.deepEqual(mapRowToFeedback(mapFeedbackToRow(fb)), fb);

  const hist = {
    id: 'h1',
    userId: U2,
    studentCode: '232441356',
    studentName: 'محمد',
    teamId: 'team-1',
    teamCode: 'GP-01',
    teamTitle: 'مشروع',
    action: 'joined' as const,
    reason: 'انضمام',
    actorName: 'قائد',
    joinedAt: '2026-12-29',
  };
  assert.deepEqual(mapRowToMembershipHistory(mapMembershipHistoryToRow(hist)), hist);

  const conflict = {
    id: 'dc1',
    detectedAt: '2026-12-29',
    studentCode: '232441356',
    studentName: 'محمد',
    keptTeamLabel: 'A',
    removedFromLabel: 'B',
    details: 'تفاصيل',
    acknowledgedByIds: [],
  };
  assert.deepEqual(mapRowToDataConflict(mapDataConflictToRow(conflict)), conflict);

  const ln = {
    id: 'ln1',
    teamId: 'team-1',
    message: 'تنبيه',
    createdAt: '2026-12-29',
    readByIds: [U1],
  };
  assert.deepEqual(mapRowToLeaderNotice(mapLeaderNoticeToRow(ln)), ln);

  const loginN = {
    id: 'lg1',
    userId: U1,
    projectName: 'مشروع',
    message: 'رسالة',
    createdAt: '2026-12-29',
    dismissed: true,
  };
  assert.deepEqual(mapRowToLoginNotice(mapLoginNoticeToRow(loginN)), loginN);

  const audit = {
    id: 'a1',
    timestamp: '2026-12-29 · 10:00',
    adminId: 'system',
    adminName: 'النظام',
    actionType: 'data_conflict_repaired' as const,
    targetLabel: 'هدف',
    details: 'تفاصيل',
  };
  assert.deepEqual(mapRowToAuditLog(mapAuditLogToRow(audit)), audit);
});

test('computeAppStateDiff detects only real domain changes and ignores password field', () => {
  const base = createEmptyAppState();
  assert.equal(isAppStateDiffEmpty(computeAppStateDiff(base, base)), true);

  const u1 = {
    id: U1,
    name: 'طالب',
    code: '123',
    email: '123@gazeera.edu.eg',
    password: 'secret-1',
    role: 'student' as const,
    teamId: null,
    status: 'active' as const,
    department: 'نظم المعلومات الإدارية',
  };
  const s1: AppState = { ...base, users: [u1] };
  const d1 = computeAppStateDiff(base, s1);
  assert.equal(d1.users.upserts.length, 1);
  assert.equal(isAppStateDiffEmpty(d1), false);

  const s2: AppState = {
    ...s1,
    users: [{ ...u1, password: 'different-password' }],
  };
  assert.equal(isAppStateDiffEmpty(computeAppStateDiff(s1, s2)), true);
  assert.deepEqual(normalizeUserForCompare(u1).id, U1);

  // Team chatMemberIds change produces teamMembers diff, not teams row upsert
  const team = {
    id: 'team-x',
    code: 'GP-X',
    title: 'فريق',
    doctorId: null,
    leaderId: U1,
    chatMemberIds: [U1],
  };
  const s3: AppState = { ...s1, teams: [team] };
  const s4: AppState = {
    ...s3,
    teams: [{ ...team, chatMemberIds: [U1, U2] }],
  };
  const d4 = computeAppStateDiff(s3, s4);
  assert.equal(d4.teams.upserts.length, 0);
  assert.deepEqual(d4.teamMembers, [{ teamId: 'team-x', toAdd: [U2], toRemove: [] }]);
  assert.deepEqual(mapRowToTeam(mapTeamToRow(team), [U1]), team);

  // Admin role permissions changes are ignored; student role changes captured
  const s5: AppState = {
    ...s4,
    rolePermissions: {
      ...s4.rolePermissions,
      admin: [],
      student: ['chat.use'],
    },
  };
  const d5 = computeAppStateDiff(s4, s5);
  assert.deepEqual(d5.rolePermissionUpserts, [{ role: 'student', permissions: ['chat.use'] }]);
});

test('splitEntityUpserts separates new inserts from existing-row updates for RLS safety', () => {
  const base = createEmptyAppState();
  const task1 = {
    id: 'task-r1',
    teamId: 'team-r',
    title: 'مهمة أولى',
    description: 'وصف',
    assigneeId: U1,
    dueDate: '2026-12-31',
    priority: 'medium' as const,
    status: 'todo' as const,
    createdAt: '2026-12-30',
  };
  const s1: AppState = { ...base, tasks: [task1] };
  const dInsert = computeAppStateDiff(base, s1);
  assert.equal(dInsert.tasks.inserts.length, 1);
  assert.equal(dInsert.tasks.upserts.length, 1);

  // Student updates own task status + dismisses own login notice: existing rows must go to UPDATE only
  const notice = {
    id: 'ln-1',
    userId: U1,
    projectName: 'مشروع',
    message: 'تم تفعيل حسابك',
    createdAt: '2026-12-30',
    dismissed: false,
  };
  const s1WithNotice: AppState = { ...s1, loginNotices: [notice] };
  const dInitialNotice = computeAppStateDiff(s1, s1WithNotice);
  assert.equal(dInitialNotice.loginNotices.inserts.length, 1);

  const s2: AppState = {
    ...s1WithNotice,
    tasks: [{ ...task1, status: 'done' as const }],
    loginNotices: [{ ...notice, dismissed: true }],
  };
  const dUpdate = computeAppStateDiff(s1WithNotice, s2);
  assert.equal(dUpdate.tasks.upserts.length, 1);
  assert.equal(dUpdate.tasks.inserts.length, 0);
  assert.equal(dUpdate.loginNotices.inserts.length, 0);

  const taskSplit = splitEntityUpserts(dUpdate.tasks, mapTaskToRow);
  assert.equal(taskSplit.insertRows.length, 0);
  assert.equal(taskSplit.updateRows.length, 1);
  assert.equal(taskSplit.updateRows[0].status, 'done');

  const noticeSplit = splitEntityUpserts(dUpdate.loginNotices, mapLoginNoticeToRow);
  assert.equal(noticeSplit.insertRows.length, 0);
  assert.equal(noticeSplit.updateRows.length, 1);
  assert.equal(noticeSplit.updateRows[0].dismissed, true);
});

test('assembleAppState builds users, teams chat members and reservations from rows', () => {
  const profileRows = [
    mapUserToProfileRow({
      id: U1,
      name: 'قائد الفريق',
      code: '232441727',
      email: '232441727@gazeera.edu.eg',
      password: '',
      role: 'leader',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    }),
    mapUserToProfileRow({
      id: U2,
      name: 'عضو الفريق',
      code: '232441356',
      email: '232441356@gazeera.edu.eg',
      password: '',
      role: 'student',
      teamId: 'team-1',
      status: 'active',
      department: 'نظم المعلومات الإدارية',
    }),
  ];
  const regRow = mapRegistrationToRow({
    id: 'reg-1',
    teamId: 'team-1',
    leaderId: U1,
    coordinatorName: 'د. دعاء',
    projectName: 'المشروع التجريبي',
    specialization: 'نظم المعلومات',
    projectNumber: 'PRJ-1',
    students: [
      {
        rowNumber: 1,
        userId: U1,
        studentCode: '232441727',
        studentName: 'قائد الفريق',
        phone: '01000000001',
        registrationDate: '2026-12-29',
      },
      {
        rowNumber: 2,
        userId: U2,
        studentCode: '232441356',
        studentName: 'عضو الفريق',
        phone: '01000000002',
        registrationDate: '2026-12-29',
      },
    ],
    status: 'pending',
    submittedAt: '2026-12-29',
  });
  const s = assembleAppState(
    {
      rolePermissions: [],
      profiles: profileRows,
      teams: [{ id: 'team-1', code: 'GP-1', title: 'المشروع التجريبي', doctor_id: null, leader_id: U1 }],
      teamChatMembers: [
        { team_id: 'team-1', user_id: U1 },
        { team_id: 'team-1', user_id: U2 },
      ],
      tasks: [],
      submissions: [],
      notifications: [],
      meetings: [],
      feedbacks: [],
      chatMessages: [],
      requests: [],
      registrations: [regRow],
      loginNotices: [],
      membershipHistory: [],
      dataConflicts: [],
      leaderNotices: [],
      auditLogs: [],
    },
    U1
  );
  assert.equal(s.currentUserId, U1);
  assert.equal(s.users.length, 2);
  assert.deepEqual(s.teams[0].chatMemberIds, [U1, U2]);
  assert.equal(s.reservations.length, 2);
  // Seed state never imported into live state accidentally
  assert.equal(createSeedState().users.length > 0, true);
});

test('registration approvals and per-user task notifications round-trip and diff correctly', () => {
  const approval = {
    id: 'appr-1',
    registrationId: 'reg-1',
    teamId: 'team-1',
    doctorId: U2,
    doctorSlot: 'second' as const,
    decision: 'needs_edit' as const,
    note: 'تعديل الأسماء',
    createdAt: '2026-12-30T10:00:00.000Z',
  };
  const approvalRow = mapApprovalToRow(approval);
  assert.equal(approvalRow.doctor_slot, 'second');
  assert.equal(approvalRow.created_at, approval.createdAt);
  assert.deepEqual(mapRowToApproval(approvalRow), approval);
  assert.deepEqual(
    mapRowToApproval({ ...approvalRow, note: null, doctor_slot: 'first', decision: 'approved' }),
    {
      id: approval.id,
      registrationId: approval.registrationId,
      teamId: approval.teamId,
      doctorId: approval.doctorId,
      doctorSlot: 'first',
      decision: 'approved',
      createdAt: approval.createdAt,
    }
  );

  const notif = {
    id: 'tn-1',
    userId: U1,
    teamId: 'team-1',
    taskId: 'task-1',
    title: 'مهمة جديدة: إعداد التقرير',
    message: 'تم إسناد مهمة جديدة لك، اليوم النهائي للتسليم 2027-01-05',
    dueDate: '2027-01-05',
    kind: 'task_created' as const,
    createdAt: '2026-12-30T10:00:00.000Z',
    readAt: null,
  };
  const notifRow = mapUserNotificationToRow(notif);
  assert.equal(notifRow.user_id, U1);
  assert.equal(notifRow.due_date, '2027-01-05');
  assert.deepEqual(mapRowToUserNotification(notifRow), notif);
  assert.deepEqual(
    mapRowToUserNotification({ ...notifRow, task_id: null, due_date: null, kind: 'task_due_updated', read_at: '2026-12-30T11:00:00.000Z' }),
    { ...notif, taskId: null, dueDate: null, kind: 'task_due_updated', readAt: '2026-12-30T11:00:00.000Z' }
  );
  assert.deepEqual(
    mapRowToUserNotification({
      ...notifRow,
      task_id: null,
      meeting_id: 'meet-1',
      kind: 'meeting_reminder',
    }),
    { ...notif, taskId: null, meetingId: 'meet-1', kind: 'meeting_reminder', readAt: null }
  );
  assert.equal(
    mapRowToUserNotification({ ...notifRow, task_id: null, kind: 'task_due_reminder' }).kind,
    'task_due_reminder'
  );

  const base = createEmptyAppState();
  const s1: AppState = {
    ...base,
    userNotifications: [notif],
    registrationApprovals: [approval],
  };
  const d1 = computeAppStateDiff(base, s1);
  assert.equal(d1.userNotifications.upserts.length, 1);
  assert.equal(d1.registrationApprovals.upserts.length, 1);
  assert.equal(isAppStateDiffEmpty(d1), false);

  const s2: AppState = {
    ...s1,
    userNotifications: [{ ...notif, readAt: '2026-12-30T12:00:00.000Z' }],
    registrationApprovals: [],
  };
  const d2 = computeAppStateDiff(s1, s2);
  assert.equal(d2.userNotifications.upserts[0]?.readAt, '2026-12-30T12:00:00.000Z');
  assert.deepEqual(d2.registrationApprovals.deletes, ['appr-1']);

  const assembled = assembleAppState(
    {
      rolePermissions: [],
      profiles: [],
      teams: [],
      teamChatMembers: [],
      tasks: [],
      submissions: [],
      notifications: [],
      userNotifications: [mapUserNotificationToRow(notif)],
      meetings: [],
      feedbacks: [],
      chatMessages: [],
      requests: [],
      registrations: [],
      registrationApprovals: [mapApprovalToRow(approval)],
      loginNotices: [],
      membershipHistory: [],
      dataConflicts: [],
      leaderNotices: [],
      auditLogs: [],
    },
    U1
  );
  assert.deepEqual(assembled.userNotifications, [notif]);
  assert.deepEqual(assembled.registrationApprovals, [approval]);
});
