import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARABIC_MONTH_NAMES,
  ARABIC_WEEKDAYS_SAT_FIRST,
  buildMonthCalendarCells,
  getCalendarDayItems,
  getCalendarVisibleTeamIds,
  shiftCalendarMonth,
} from '../utils/calendarUtils';
import {
  AppState,
  DEFAULT_ROLE_PERMISSIONS,
  MAX_GROUP_MEMBERS,
  MAX_TEAM_STUDENTS,
  PERMISSION_KEYS,
  addChatMemberAction,
  adminAssignStudentToTeamAction,
  adminChangeUserRoleAction,
  adminClearUserOverridesAction,
  adminCreateAccountAction,
  adminCreateTeamAction,
  adminResetRolePermissionsAction,
  adminSaveRolePermissionsAction,
  adminSetTeamDoctorAction,
  adminSetTeamLeaderAction,
  adminSetUserPermissionOverrideAction,
  adminToggleAccountStatusAction,
  adminUpdateRegistrationAction,
  approveMeetingAction,
  assignStudentToTeam,
  can,
  canStudentAccessRoute,
  canTransitionTaskStatus,
  checkDuplicateProjectName,
  cloneDefaultRolePermissions,
  createBulkTasksAction,
  createEmptyRegistrationRows,
  createMeetingAction,
  createSeedState,
  createSubmissionAction,
  createTaskAction,
  decideProjectRequestAction,
  deleteMeetingAction,
  dismissLoginNoticeAction,
  getNextApprovedMeeting,
  getRegistrationConflicts,
  getRegistrationDoctorIds,
  getStudentWaitingInfo,
  getTeamMeetings,
  getTeamMembers,
  getVisibleChatMessages,
  getVisibleSubmissions,
  getVisibleTasks,
  isFormerTeamMember,
  isProjectDoctor,
  isStudentActive,
  isStudentReservationActive,
  resolveTeamId,
  loginWithRole,
  lookupStudentForRegistration,
  moveStudentToTeamAction,
  needsLeaderRegistration,
  normalizeDigits,
  removeChatMemberAction,
  removeStudentFromTeamAction,
  createFeedbackAction,
  requestLeaveTeamAction,
  reviewSubmissionAction,
  searchDirectoryByCode,
  sendChatMessageAction,
  submitProjectRegistrationAction,
  toggleFeedbackResolvedAction,
  transferTeamLeadershipAction,
  transitionTaskStatusAction,
  validateAndRepairMembershipIntegrity,
  validateEgyptianMobile,
  validateHttpsUrl,
} from './projectStore';

function registerAndApproveTeam1(baseState: AppState, studentCodes: string[] = ['20220101', '20220102', '20220103']): AppState {
  const leader = baseState.users.find((u) => u.code === '20220101')!;
  const rows = createEmptyRegistrationRows(leader);
  studentCodes.forEach((code, idx) => {
    rows[idx] = {
      rowNumber: idx + 1,
      userId: null,
      studentCode: code,
      studentName: '',
      phone: `010123456${String(10 + idx)}`,
      registrationDate: '2026-12-11',
    };
  });
  const sub = submitProjectRegistrationAction(baseState, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: rows,
  });
  assert.equal(sub.ok, true);
  const reqId = sub.state.requests[0].id;
  const reg = sub.state.registrations[0];
  const ids = getRegistrationDoctorIds(sub.state, reg);
  const doc1 = sub.state.users.find((u) => u.id === ids.firstId)!;
  const doc2 = sub.state.users.find((u) => u.id === ids.secondId)!;
  const firstVote = decideProjectRequestAction(sub.state, doc1, reqId, 'accepted');
  assert.equal(firstVote.ok, true);
  const secondVote = decideProjectRequestAction(firstVote.state, doc2, reqId, 'accepted');
  assert.equal(secondVote.ok, true);
  assert.equal(secondVote.state.registrations[0].status, 'approved');
  return secondVote.state;
}

test('seed accounts match 26 student-tier, 3 doctors, 1 admin and unactivated demo student', () => {
  const state = createSeedState();
  const studentTier = state.users.filter((u) => u.role === 'student' || u.role === 'leader');
  const doctors = state.users.filter((u) => u.role === 'doctor');
  const admins = state.users.filter((u) => u.role === 'admin');
  const youssef = state.users.find((u) => u.code === '20220102')!;

  assert.equal(studentTier.length, 26);
  assert.equal(doctors.length, 3);
  assert.equal(admins.length, 1);
  assert.equal(state.teams[0].title, 'نظام إدارة مواعيد العيادات الذكي');
  assert.equal(state.teams[0].chatMemberIds.length, 9);
  assert.equal(youssef.teamId, null);
  assert.equal(isStudentActive(youssef, state), false);
  assert.equal(MAX_GROUP_MEMBERS, 14);
  assert.equal(MAX_TEAM_STUDENTS, 12);
});

test('can() reproduces default rules and supports role updates and per-user overrides', () => {
  const state = registerAndApproveTeam1(createSeedState());
  const student = state.users.find((u) => u.code === '20220102')!;
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  const admin = state.users.find((u) => u.role === 'admin')!;

  assert.equal(isStudentActive(student, state), true);
  assert.equal(can(student, 'tasks.start', state.rolePermissions), true);
  assert.equal(can(student, 'tasks.create', state.rolePermissions), false);
  assert.equal(can(student, 'registration.submit', state.rolePermissions), false);
  assert.equal(can(leader, 'tasks.create', state.rolePermissions), true);
  assert.equal(can(leader, 'registration.submit', state.rolePermissions), true);
  assert.equal(can(leader, 'tasks.set_review_done', state.rolePermissions), false);
  assert.equal(can(doctor, 'tasks.set_review_done', state.rolePermissions), true);
  assert.equal(can(doctor, 'requests.manage', state.rolePermissions), true);

  for (const key of PERMISSION_KEYS) {
    assert.equal(can(admin, key, state.rolePermissions), true);
  }

  // Grant tasks.create override to active student only
  const granted = adminSetUserPermissionOverrideAction(state, admin, student.id, 'tasks.create', true);
  assert.equal(granted.ok, true);
  const updatedStudent = granted.state.users.find((u) => u.id === student.id)!;
  assert.equal(can(updatedStudent, 'tasks.create', granted.state.rolePermissions), true);
  assert.equal(canStudentAccessRoute('/student/new-task', updatedStudent, granted.state), true);

  // Student can now create a task!
  const studentCreates = createTaskAction(granted.state, updatedStudent, {
    title: 'مهمة بصلاحية فردية',
    description: 'تم تفعيلها عبر صلاحية مخصصة للطالب.',
    assigneeId: student.id,
    dueDate: '2026-12-27',
    priority: 'medium',
  });
  assert.equal(studentCreates.ok, true);

  // Clear overrides reverts to role default and blocks /student/new-task
  const cleared = adminClearUserOverridesAction(granted.state, admin, student.id);
  const revertedStudent = cleared.state.users.find((u) => u.id === student.id)!;
  assert.equal(can(revertedStudent, 'tasks.create', cleared.state.rolePermissions), false);
  assert.equal(canStudentAccessRoute('/student/new-task', revertedStudent, cleared.state), false);

  // Revoking chat.use blocks /student/chat even when student is approved
  const customMap = cloneDefaultRolePermissions();
  customMap.student = customMap.student.filter((p) => p !== 'chat.use');
  customMap.student = [...customMap.student, 'requests.manage'];
  customMap.admin = []; // attempt to strip admin
  const saved = adminSaveRolePermissionsAction(cleared.state, admin, customMap);
  assert.equal(saved.ok, true);
  assert.equal(can(revertedStudent, 'requests.manage', saved.state.rolePermissions), true);
  assert.equal(canStudentAccessRoute('/student/chat', revertedStudent, saved.state), false);
  assert.equal(can(admin, 'requests.manage', saved.state.rolePermissions), true);

  const reset = adminResetRolePermissionsAction(saved.state, admin);
  assert.deepEqual(reset.state.rolePermissions.student, DEFAULT_ROLE_PERMISSIONS.student);
});

test('task transitions and submissions respect permissions and validation for active student', () => {
  const state = registerAndApproveTeam1(createSeedState());
  const student = state.users.find((u) => u.code === '20220102')!;
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;

  assert.equal(canTransitionTaskStatus(student, 'todo', 'in_progress', state.rolePermissions), true);
  assert.equal(canTransitionTaskStatus(student, 'in_progress', 'in_review', state.rolePermissions), false);
  assert.equal(canTransitionTaskStatus(leader, 'in_progress', 'done', state.rolePermissions), false);
  assert.equal(canTransitionTaskStatus(doctor, 'in_progress', 'in_review', state.rolePermissions), true);
  assert.equal(canTransitionTaskStatus(doctor, 'in_review', 'done', state.rolePermissions), true);
  assert.equal(canTransitionTaskStatus(doctor, 'in_review', 'in_progress', state.rolePermissions), true);

  assert.equal(getVisibleTasks(state, student).every((t) => t.assigneeId === student.id), true);

  const emptyNotes = createSubmissionAction(state, student, {
    fileName: 'Test.pdf',
    fileSizeLabel: '1 MB',
    notes: '   ',
  });
  assert.equal(emptyNotes.ok, false);

  const validSub = createSubmissionAction(state, student, {
    fileName: 'Clinic_Test.pdf',
    fileSizeLabel: '1.2 MB',
    notes: 'توثيق شاشات العيادات.',
  });
  assert.equal(validSub.ok, true);
  assert.equal(validSub.state.notifications[0].submitterName, 'يوسف علي');
  assert.equal(getVisibleSubmissions(validSub.state, student).every((s) => s.submitterId === student.id), true);

  const decRes = reviewSubmissionAction(validSub.state, doctor, validSub.state.submissions[0].id, 'accepted', 'ممتاز');
  assert.equal(decRes.ok, true);
  assert.equal(decRes.state.submissions[0].status, 'accepted');
});

test('meetings, group chat 14-member cap, Arabic code search, and requests enforce permissions', () => {
  const state = registerAndApproveTeam1(createSeedState(), [
    '20220101',
    '20220102',
    '20220103',
    '20220104',
    '20220105',
    '20220106',
    '20220107',
    '20220108',
    '20220109',
  ]);
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  const student = state.users.find((u) => u.code === '20220102')!;

  assert.equal(validateHttpsUrl('http://meet.google.com/abc').valid, false);
  assert.equal(validateHttpsUrl('https://meet.google.com/abc-def-ghi').valid, true);

  const leaderMeeting = createMeetingAction(state, leader, {
    title: 'اجتماع الفريق',
    date: '2026-12-25T18:00',
    link: 'https://meet.google.com/egi-new-test',
  });
  assert.equal(leaderMeeting.ok, true);
  assert.equal(leaderMeeting.state.meetings[0].status, 'pending');

  const docApprove = approveMeetingAction(leaderMeeting.state, doctor, leaderMeeting.state.meetings[0].id);
  assert.equal(docApprove.ok, true);
  assert.equal(docApprove.state.meetings[0].status, 'approved');
  assert.ok(getNextApprovedMeeting(docApprove.state, 'team-1'));

  const docDel = deleteMeetingAction(docApprove.state, doctor, docApprove.state.meetings[0].id);
  assert.equal(docDel.ok, true);

  assert.equal(normalizeDigits('٢٠٢٢٠١١٥'), '20220115');
  assert.equal(searchDirectoryByCode(state, '٢٠٢٢٠١١٥')[0].code, '20220115');

  // Team 1 has 11 chat members (2 doctors + 9 students) -> adding 3 more reaches 14/14; next (15th) is blocked
  assert.equal(state.teams[0].chatMemberIds.length, 11);
  const add12 = addChatMemberAction(state, doctor, 'u-student-nadia', 'team-1');
  assert.equal(add12.ok, true);
  const add13 = addChatMemberAction(add12.state, doctor, 'u-student-ramy', 'team-1');
  assert.equal(add13.ok, true);
  const add14 = addChatMemberAction(add13.state, doctor, 'u-student-dina', 'team-1');
  assert.equal(add14.ok, true);
  assert.equal(add14.state.teams[0].chatMemberIds.length, MAX_GROUP_MEMBERS);
  const add15 = addChatMemberAction(add14.state, doctor, 'u-student-aya', 'team-1');
  assert.equal(add15.ok, false);
  assert.ok(add15.error?.includes(String(MAX_GROUP_MEMBERS)));

  const rem = removeChatMemberAction(add14.state, doctor, 'u-student-dina', 'team-1');
  assert.equal(rem.ok, true);

  const msg = sendChatMessageAction(rem.state, leader, 'أهلاً بالجميع', 'team-1');
  assert.equal(msg.ok, true);

  const req = decideProjectRequestAction(msg.state, doctor, 'req-1', 'accepted');
  assert.equal(req.ok, true);
  const fb = toggleFeedbackResolvedAction(req.state, student, req.state.feedbacks[0].id);
  assert.equal(fb.ok, true);
});

test('leader registration onboarding, validation, full 12-student team (14/14 with 2 doctors), dual approval & activation notice', () => {
  let state = createSeedState();
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  const doctor2 = state.users.find((u) => u.code === 'DR-101-A')!;
  const admin = state.users.find((u) => u.role === 'admin')!;

  // Initially leader needs registration
  assert.equal(needsLeaderRegistration(state, leader), true);

  // Code lookup validation
  const arLookup = lookupStudentForRegistration(state, '٢٠٢٢٠١٠٢', leader.teamId, ['20220101', '20220102'], 1);
  assert.equal(arLookup.ok, true);
  assert.equal(arLookup.user?.name, 'يوسف علي');

  const notFound = lookupStudentForRegistration(state, '99999999', leader.teamId, ['20220101', '99999999'], 1);
  assert.equal(notFound.ok, false);
  assert.equal(notFound.error, 'الكود غير مسجل');

  const dupLookup = lookupStudentForRegistration(state, '20220101', leader.teamId, ['20220101', '20220101'], 1);
  assert.equal(dupLookup.ok, false);
  assert.equal(dupLookup.error, 'الكود مكرر');

  const otherTeamLookup = lookupStudentForRegistration(state, '20220115', leader.teamId, ['20220101', '20220115'], 1);
  assert.equal(otherTeamLookup.ok, false);
  assert.equal(otherTeamLookup.error, 'الطالب مسجل في فريق آخر');

  // Egyptian mobile validation
  assert.equal(validateEgyptianMobile('٠١٠١٢٣٤٥٦٧٨').valid, true);
  assert.equal(validateEgyptianMobile('02012345678').valid, false);
  assert.equal(validateEgyptianMobile('01012345').valid, false);

  // Minimum 2 students check
  const onlyOneRow = createEmptyRegistrationRows(leader);
  onlyOneRow[0].phone = '01012345678';
  const minErr = submitProjectRegistrationAction(state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: onlyOneRow,
  });
  assert.equal(minErr.ok, false);

  // Full 12-student team submission (20220101..20220112) -> creates 14/14 chat group (12 students + 2 doctors)
  const fullRows = createEmptyRegistrationRows(leader);
  const codes = [
    '20220101',
    '20220102',
    '20220103',
    '20220104',
    '20220105',
    '20220106',
    '20220107',
    '20220108',
    '20220109',
    '20220110',
    '20220111',
    '20220112',
  ];
  codes.forEach((code, idx) => {
    fullRows[idx] = {
      rowNumber: idx + 1,
      userId: null,
      studentCode: code,
      studentName: '',
      phone: `010123456${String(10 + idx)}`,
      registrationDate: '2026-12-11',
    };
  });

  const submitted = submitProjectRegistrationAction(state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: fullRows,
  });
  assert.equal(submitted.ok, true);
  state = submitted.state;

  assert.equal(needsLeaderRegistration(state, leader), false);
  assert.equal(state.registrations.length, 1);
  assert.equal(state.registrations[0].projectNumber, 'PRJ-2026-001');
  assert.equal(state.registrations[0].status, 'pending');
  assert.equal(state.teams[0].chatMemberIds.length, 14);
  assert.equal(state.requests[0].registrationId, state.registrations[0].id);

  // While pending, students are NOT activated and have no activation notice yet
  const pendingYoussef = state.users.find((u) => u.id === 'u-student-youssef')!;
  assert.equal(isStudentActive(pendingYoussef, state), false);
  assert.equal(state.loginNotices.length, 0);

  // Doctor requests edit -> unlocks form with note
  const reqId = state.requests[0].id;
  const reqEdit = decideProjectRequestAction(state, doctor, reqId, 'needs_edit', 'يرجى تحديث التخصص');
  assert.equal(reqEdit.ok, true);
  assert.equal(reqEdit.state.registrations[0].status, 'needs_edit');
  assert.equal(reqEdit.state.registrations[0].reviewNote, 'يرجى تحديث التخصص');

  // Leader resubmits & Doctor 1 approves -> partial signature only, still pending & students inactive
  const resub = submitProjectRegistrationAction(reqEdit.state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'علوم الحاسب',
    students: fullRows,
  });
  assert.equal(resub.ok, true);
  assert.equal(resub.state.registrationApprovals.length, 0);

  const firstApprove = decideProjectRequestAction(resub.state, doctor, reqId, 'accepted');
  assert.equal(firstApprove.ok, true);
  assert.equal(firstApprove.state.registrations[0].status, 'pending');
  assert.equal(firstApprove.state.registrations[0].doctorSignatureName, 'د. خالد السيد');
  assert.equal(firstApprove.state.registrations[0].reviewerName, undefined);
  assert.equal(isStudentActive(firstApprove.state.users.find((u) => u.id === 'u-student-youssef')!, firstApprove.state), false);

  // Doctor 2 approves -> full approval, both signatures, student activated + notice created
  const approved = decideProjectRequestAction(firstApprove.state, doctor2, reqId, 'accepted');
  assert.equal(approved.ok, true);
  assert.equal(approved.state.registrations[0].status, 'approved');
  assert.equal(approved.state.registrations[0].doctorSignatureName, 'د. خالد السيد');
  assert.equal(approved.state.registrations[0].reviewerName, 'د. عزة');
  assert.ok(approved.state.registrations[0].approvedAt);

  const activeYoussef = approved.state.users.find((u) => u.id === 'u-student-youssef')!;
  assert.equal(isStudentActive(activeYoussef, approved.state), true);
  const activationNotice = approved.state.loginNotices.find((n) => n.userId === 'u-student-youssef');
  assert.ok(activationNotice);
  assert.equal(
    activationNotice.message,
    'تم تفعيل حسابك في مشروع نظام إدارة مواعيد العيادات الذكي'
  );
  const afterDismiss = dismissLoginNoticeAction(approved.state, 'u-student-youssef', activationNotice.id);
  assert.equal(afterDismiss.loginNotices.find((n) => n.id === activationNotice.id)?.dismissed, true);

  // Admin can edit registration and logs audit entry
  const adminEdited = adminUpdateRegistrationAction(
    afterDismiss,
    admin,
    afterDismiss.registrations[0].id,
    {
      coordinatorName: 'د. خالد السيد',
      projectName: 'نظام العيادات الذكي المطور',
      specialization: 'علوم الحاسب',
      students: fullRows,
      status: 'approved',
    }
  );
  assert.equal(adminEdited.ok, true);
  assert.equal(adminEdited.state.registrations[0].projectName, 'نظام العيادات الذكي المطور');
  assert.equal(adminEdited.state.auditLogs[0].actionType, 'registration_update');
});

test('student activation gating: all waiting states, exclusions when inactive, reactive unlock and re-lock preserving data', () => {
  let state = createSeedState();
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  let youssef = state.users.find((u) => u.code === '20220102')!;

  // 1) Initial state: not_registered -> blocked from all /student/* routes except /student/waiting
  assert.equal(isStudentActive(youssef, state), false);
  assert.deepEqual(getStudentWaitingInfo(youssef, state), {
    status: 'not_registered',
    message: 'لم يتم تسجيلك في أي فريق بعد. بانتظار قائد فريقك لتسجيل استمارة المشروع.',
  });
  assert.equal(canStudentAccessRoute('/student', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/tasks', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/submissions', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/feedback', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/meetings', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/calendar', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/chat', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/waiting', youssef, state), true);

  // Excluded from team task assignee list, visibility, and actions
  assert.equal(getTeamMembers(state, 'team-1').some((m) => m.id === youssef.id), false);
  const assignInactive = createTaskAction(state, leader, {
    teamId: 'team-1',
    title: 'مهمة تجريبية',
    description: 'لا يجب أن تسند لطالب غير مفعل',
    assigneeId: youssef.id,
    dueDate: '2026-12-28',
    priority: 'medium',
  });
  assert.equal(assignInactive.ok, false);
  assert.equal(getVisibleTasks(state, youssef).length, 0);
  assert.equal(getVisibleSubmissions(state, youssef).length, 0);
  assert.equal(getVisibleChatMessages(state, youssef, 'team-1').length, 0);
  assert.equal(getTeamMeetings(state, 'team-1', youssef).length, 0);
  assert.equal(getNextApprovedMeeting(state, 'team-1', youssef), null);
  assert.equal(sendChatMessageAction(state, youssef, 'مرحبا', 'team-1').ok, false);
  assert.equal(transitionTaskStatusAction(state, youssef, 't-1', 'in_progress').ok, false);
  assert.equal(
    createSubmissionAction(state, youssef, {
      fileName: 'test.pdf',
      fileSizeLabel: '1 MB',
      notes: 'ملاحظات',
    }).ok,
    false
  );

  // 2) Leader submits registration including Youssef -> status = pending
  const rows = createEmptyRegistrationRows(leader);
  rows[0].phone = '01012345610';
  rows[1] = {
    rowNumber: 2,
    userId: youssef.id,
    studentCode: youssef.code,
    studentName: youssef.name,
    phone: '01012345611',
    registrationDate: '2026-12-11',
  };
  const submitted = submitProjectRegistrationAction(state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: rows,
  });
  assert.equal(submitted.ok, true);
  state = submitted.state;
  youssef = state.users.find((u) => u.id === youssef.id)!;

  // Still inactive while pending, yet counted in team-1 chatMemberIds (2 doctors + leader + youssef = 4/14)
  assert.equal(isStudentActive(youssef, state), false);
  assert.equal(state.teams[0].chatMemberIds.includes(youssef.id), true);
  assert.equal(state.teams[0].chatMemberIds.length, 4);
  assert.equal(
    getStudentWaitingInfo(youssef, state).message,
    'تم تسجيلك في مشروع نظام إدارة مواعيد العيادات الذكي. بانتظار موافقة الدكتور على الاستمارة.'
  );
  assert.equal(canStudentAccessRoute('/student', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/chat', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/waiting', youssef, state), true);
  assert.equal(getTeamMembers(state, 'team-1').some((m) => m.id === youssef.id), false);
  assert.equal(sendChatMessageAction(state, youssef, 'رسالة قبل الموافقة', 'team-1').ok, false);

  // 3) Both doctors approve -> student unlocks immediately, gets notification, and can access portal + actions
  const reqId = state.requests[0].id;
  const firstDocId = getRegistrationDoctorIds(state, state.registrations[0]).firstId;
  const secondDocId = getRegistrationDoctorIds(state, state.registrations[0]).secondId;
  const doc1 = state.users.find((u) => u.id === firstDocId)!;
  const doc2 = state.users.find((u) => u.id === secondDocId)!;
  const vote1 = decideProjectRequestAction(state, doc1, reqId, 'accepted');
  assert.equal(vote1.ok, true);
  assert.equal(isStudentActive(vote1.state.users.find((u) => u.id === youssef.id)!, vote1.state), false);
  const approved = decideProjectRequestAction(vote1.state, doc2, reqId, 'accepted');
  assert.equal(approved.ok, true);
  state = approved.state;
  youssef = state.users.find((u) => u.id === youssef.id)!;

  assert.equal(isStudentActive(youssef, state), true);
  assert.equal(canStudentAccessRoute('/student', youssef, state), true);
  assert.equal(canStudentAccessRoute('/student/tasks', youssef, state), true);
  assert.equal(canStudentAccessRoute('/student/calendar', youssef, state), true);
  assert.equal(canStudentAccessRoute('/student/chat', youssef, state), true);
  assert.equal(canStudentAccessRoute('/student/waiting', youssef, state), false);
  assert.equal(getTeamMembers(state, 'team-1').some((m) => m.id === youssef.id), true);
  assert.ok(
    state.loginNotices.some(
      (n) => n.userId === youssef.id && n.message === 'تم تفعيل حسابك في مشروع نظام إدارة مواعيد العيادات الذكي'
    )
  );
  assert.ok(getVisibleTasks(state, youssef).length > 0);
  assert.ok(getVisibleChatMessages(state, youssef, 'team-1').length > 0);

  // Create a new task assigned to Youssef and send a chat message while active
  const activeTask = createTaskAction(state, leader, {
    teamId: 'team-1',
    title: 'مهمة بعد التفعيل',
    description: 'اختبار حفظ البيانات عند إعادة القفل',
    assigneeId: youssef.id,
    dueDate: '2026-12-29',
    priority: 'high',
  });
  assert.equal(activeTask.ok, true);
  state = activeTask.state;
  const activeMsg = sendChatMessageAction(state, youssef, 'رسالة بعد التفعيل', 'team-1');
  assert.equal(activeMsg.ok, true);
  state = activeMsg.state;
  const taskCountBeforeLock = state.tasks.filter((t) => t.assigneeId === youssef.id).length;

  // 4) Admin sets status to needs_edit -> student is immediately re-locked, data is kept!
  const admin = state.users.find((u) => u.role === 'admin')!;
  const needsEdit = adminUpdateRegistrationAction(state, admin, state.registrations[0].id, {
    coordinatorName: state.registrations[0].coordinatorName,
    projectName: state.registrations[0].projectName,
    specialization: state.registrations[0].specialization,
    students: state.registrations[0].students,
    status: 'needs_edit',
    reviewNote: 'تعديل البيانات',
  });
  assert.equal(needsEdit.ok, true);
  state = needsEdit.state;
  youssef = state.users.find((u) => u.id === youssef.id)!;

  assert.equal(isStudentActive(youssef, state), false);
  assert.equal(
    getStudentWaitingInfo(youssef, state).message,
    'استمارة الفريق تحتاج تعديلًا من قائد الفريق. سيتم تفعيل حسابك بعد الاعتماد.'
  );
  assert.equal(canStudentAccessRoute('/student', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/calendar', youssef, state), false);
  assert.equal(canStudentAccessRoute('/student/waiting', youssef, state), true);
  assert.equal(getVisibleTasks(state, youssef).length, 0);
  // Underlying data is preserved
  assert.equal(state.tasks.filter((t) => t.assigneeId === youssef.id).length, taskCountBeforeLock);

  // 5) Leader resubmits, then doctor rejects -> student sees rejected waiting message and stays locked
  const resubAfterLock = submitProjectRegistrationAction(state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: rows,
  });
  assert.equal(resubAfterLock.ok, true);
  const rejected = decideProjectRequestAction(resubAfterLock.state, doctor, reqId, 'rejected', 'فكرة مكررة');
  assert.equal(rejected.ok, true);
  state = rejected.state;
  youssef = state.users.find((u) => u.id === youssef.id)!;

  assert.equal(isStudentActive(youssef, state), false);
  assert.equal(
    getStudentWaitingInfo(youssef, state).message,
    'تم رفض استمارة الفريق. تواصل مع قائد فريقك أو الدكتور.'
  );
  assert.equal(canStudentAccessRoute('/student/tasks', youssef, state), false);
  assert.equal(state.tasks.filter((t) => t.assigneeId === youssef.id).length, taskCountBeforeLock);
});

test('admin account disable blocks login, leader swap updates roles, and moving team updates visibility & audit log', () => {
  let state = registerAndApproveTeam1(createSeedState());
  const admin = state.users.find((u) => u.role === 'admin')!;
  const youssef = state.users.find((u) => u.code === '20220102')!;
  const mona = state.users.find((u) => u.code === '20220101')!;

  // Create account -> starts unassigned (teamId === null) and duplicate code is blocked
  const created = adminCreateAccountAction(state, admin, {
    name: 'كريم أحمد',
    email: '20220999@gazeera.edu.eg',
    code: '20220999',
    password: 'temp-password-1',
    role: 'student',
  });
  assert.equal(created.ok, true);
  state = created.state;
  const newStudent = state.users.find((u) => u.code === '20220999')!;
  assert.equal(newStudent.teamId, null);
  const dupCode = adminCreateAccountAction(state, admin, {
    name: 'اسم مكرر',
    email: 'unique20220999@gazeera.edu.eg',
    code: '٢٠٢٢٠٩٩٩',
    password: 'temp-password-2',
    role: 'student',
  });
  assert.equal(dupCode.ok, false);
  assert.ok(dupCode.error?.includes('مستخدم'));

  // Disable user -> cannot login
  const disabled = adminToggleAccountStatusAction(state, admin, youssef.id);
  assert.equal(disabled.ok, true);
  const loginDisabled = loginWithRole(disabled.state, 'student', '20220102');
  assert.equal(loginDisabled.ok, false);
  assert.ok(loginDisabled.error?.includes('تعطيل'));

  // Re-enable user -> login works
  const enabled = adminToggleAccountStatusAction(disabled.state, admin, youssef.id);
  assert.equal(loginWithRole(enabled.state, 'student', '20220102').ok, true);

  // Swap team 1 leader from Mona to Youssef -> Mona becomes student, Youssef becomes leader
  const swapped = adminSetTeamLeaderAction(enabled.state, admin, 'team-1', youssef.id);
  assert.equal(swapped.ok, true);
  assert.equal(swapped.state.users.find((u) => u.id === youssef.id)?.role, 'leader');
  assert.equal(swapped.state.users.find((u) => u.id === mona.id)?.role, 'student');

  // Assign-only rejects already-assigned students, and move blocks leaders before transferring leadership
  const blockedAssign = adminAssignStudentToTeamAction(swapped.state, admin, youssef.id, 'team-2');
  assert.equal(blockedAssign.ok, false);
  const blockedLeaderMove = moveStudentToTeamAction(swapped.state, admin, youssef.id, 'team-2');
  assert.equal(blockedLeaderMove.ok, false);
  assert.ok(blockedLeaderMove.error?.includes('نقل القيادة'));

  // Transfer leadership back to Mona, then move Youssef cleanly to team-2
  const leaderRestored = transferTeamLeadershipAction(swapped.state, admin, 'team-1', mona.id);
  assert.equal(leaderRestored.ok, true);
  const moved = moveStudentToTeamAction(leaderRestored.state, admin, youssef.id, 'team-2', 'نقل بناءً على طلب إداري');
  assert.equal(moved.ok, true);
  const movedYoussef = moved.state.users.find((u) => u.id === youssef.id)!;
  assert.equal(movedYoussef.teamId, 'team-2');
  assert.equal(movedYoussef.role, 'student');
  assert.equal(moved.state.teams[0].chatMemberIds.includes(youssef.id), false);
  assert.equal(moved.state.teams[1].chatMemberIds.includes(youssef.id), true);
  assert.equal(isFormerTeamMember(moved.state, youssef.id, 'team-1'), true);
  assert.equal(moved.state.auditLogs[0].actionType, 'membership_move');

  // Role change audit
  const roleChange = adminChangeUserRoleAction(moved.state, admin, mona.id, 'leader');
  assert.equal(roleChange.ok, true);
  assert.ok(roleChange.state.auditLogs.length >= 5);
});

test('one student one team: single source of truth, registration reservations & release, and chat/doctor conflict blocking', () => {
  let state = createSeedState();
  const admin = state.users.find((u) => u.role === 'admin')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  const leader1 = state.users.find((u) => u.code === '20220101')!;
  const aya = state.users.find((u) => u.code === '20220115')!; // student in team-2

  // assignStudentToTeam rejects assigning student already in another team (20220115 belongs to team-2)
  const crossAssign = assignStudentToTeam(state, '20220115', 'team-1', { actor: admin });
  assert.equal(crossAssign.ok, false);
  assert.ok(crossAssign.error?.includes('فريق آخر'));

  // Promote Aya to team-2 leader so we can test cross-leader guard
  const team2WithLeader = adminSetTeamLeaderAction(state, admin, 'team-2', aya.id);
  assert.equal(team2WithLeader.ok, true);
  state = team2WithLeader.state;
  const leader2 = state.users.find((u) => u.id === aya.id)!;

  // Leader 1 lookup blocks another leader's code and duplicate phones
  const otherLeaderCheck = lookupStudentForRegistration(
    state,
    '20220115',
    leader1.teamId,
    ['20220101', '20220115'],
    1
  );
  assert.equal(otherLeaderCheck.ok, false);
  assert.equal(otherLeaderCheck.error, 'لا يمكن إدخال كود قائد فريق آخر في هذه الاستمارة');

  const dupPhoneRows = createEmptyRegistrationRows(leader1);
  dupPhoneRows[0].phone = '01012345678';
  dupPhoneRows[1] = {
    rowNumber: 2,
    userId: null,
    studentCode: '20220102',
    studentName: '',
    phone: '٠١٠١٢٣٤٥٦٧٨',
    registrationDate: '2026-12-11',
  };
  const dupPhoneSubmit = submitProjectRegistrationAction(state, leader1, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'مشروع فحص الهاتف المكرر',
    specialization: 'نظم المعلومات',
    students: dupPhoneRows,
  });
  assert.equal(dupPhoneSubmit.ok, false);
  assert.equal(dupPhoneSubmit.failingRows?.[1]?.phone, 'رقم التليفون مكرر في هذه الاستمارة');

  // Leader 1 submits pending registration reserving 20220102 (Youssef) and 20220103 (Sara)
  const rows1 = createEmptyRegistrationRows(leader1);
  rows1[0].phone = '01011111111';
  rows1[1] = {
    rowNumber: 2,
    userId: null,
    studentCode: '20220102',
    studentName: '',
    phone: '01022222222',
    registrationDate: '2026-12-11',
  };
  rows1[2] = {
    rowNumber: 3,
    userId: null,
    studentCode: '20220103',
    studentName: '',
    phone: '01033333333',
    registrationDate: '2026-12-11',
  };
  const sub1 = submitProjectRegistrationAction(state, leader1, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: rows1,
  });
  assert.equal(sub1.ok, true);
  state = sub1.state;

  // Duplicate project name warning (non-blocking helper)
  const dupTitleWarning = checkDuplicateProjectName(state, 'نظام إدارة مواعيد العيادات الذكي', 'team-2');
  assert.ok(dupTitleWarning?.includes('مستخدم بالفعل'));

  // Leader 2 tries to look up 20220102 -> blocked as reserved in another pending form
  const reservedLookup = lookupStudentForRegistration(
    state,
    '20220102',
    leader2.teamId,
    ['20220115', '20220102'],
    1
  );
  assert.equal(reservedLookup.ok, false);
  assert.equal(reservedLookup.error, 'الطالب محجوز في استمارة أخرى قيد المراجعة');

  // Chat member search status & doctor add block for team-2 trying to add 20220102
  const youssef = state.users.find((u) => u.code === '20220102')!;
  assert.equal(isStudentReservationActive(state, youssef, 'team-2').kind, 'reserved_other_form');
  const blockedChatAdd = addChatMemberAction(state, doctor, youssef.id, 'team-2');
  assert.equal(blockedChatAdd.ok, false);
  assert.ok(blockedChatAdd.error?.includes('عضو في فريق آخر'));

  // Needs edit -> removing 20220103 releases Sara's reservation
  const reqId = state.requests[0].id;
  const editReq = decideProjectRequestAction(state, doctor, reqId, 'needs_edit', 'حذف الطالبة سارة مؤقتاً');
  assert.equal(editReq.ok, true);
  const rowsEdited = rows1.map((r, idx) =>
    idx === 2
      ? { rowNumber: 3, userId: null, studentCode: '', studentName: '', phone: '', registrationDate: '' }
      : r
  );
  const resub = submitProjectRegistrationAction(editReq.state, leader1, {
    coordinatorName: 'د. خالد السيد',
    projectName: 'نظام إدارة مواعيد العيادات الذكي',
    specialization: 'نظم المعلومات',
    students: rowsEdited,
  });
  assert.equal(resub.ok, true);
  const saraAfterEdit = resub.state.users.find((u) => u.code === '20220103')!;
  assert.equal(isStudentReservationActive(resub.state, saraAfterEdit, 'team-2').kind, 'none');

  // Rejecting registration releases remaining reservations (20220102)
  const rejected = decideProjectRequestAction(resub.state, doctor, reqId, 'rejected', 'إلغاء الطلب');
  assert.equal(rejected.ok, true);
  const youssefAfterReject = rejected.state.users.find((u) => u.code === '20220102')!;
  assert.equal(isStudentReservationActive(rejected.state, youssefAfterReject, 'team-2').kind, 'none');
  assert.equal(rejected.state.reservations.length, 0);
});

test('atomic leave request, open task unassignment, former member history, leader leave guard & self-repair', () => {
  let state = registerAndApproveTeam1(createSeedState(), ['20220101', '20220102', '20220103']);
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doctor = state.users.find((u) => u.code === 'DR-01')!;
  const youssef = state.users.find((u) => u.code === '20220102')!;
  const sara = state.users.find((u) => u.code === '20220103')!;

  // Leader cannot leave before transferring leadership
  const leaderLeave = requestLeaveTeamAction(state, leader, 'أريد الانسحاب');
  assert.equal(leaderLeave.ok, false);
  assert.ok(leaderLeave.error?.includes('نقل القيادة'));

  // Leader cannot be removed before transferring leadership
  const leaderRemove = removeStudentFromTeamAction(state, doctor, 'team-1', leader.id, 'إزالة');
  assert.equal(leaderRemove.ok, false);
  assert.ok(leaderRemove.error?.includes('نقل القيادة'));

  // Youssef sends a chat message and submits a leave request
  const chatRes = sendChatMessageAction(state, youssef, 'رسالة قبل المغادرة', 'team-1');
  assert.equal(chatRes.ok, true);
  state = chatRes.state;

  const leaveReqRes = requestLeaveTeamAction(state, youssef, 'الانتقال لمشروع آخر بالتنسيق');
  assert.equal(leaveReqRes.ok, true);
  state = leaveReqRes.state;
  const leaveReq = state.requests.find((r) => r.requestType === 'leave_request')!;
  assert.ok(leaveReq);

  const openCountBefore = state.tasks.filter(
    (t) => t.teamId === 'team-1' && t.assigneeId === youssef.id && t.status !== 'done'
  ).length;
  const doneCountBefore = state.tasks.filter(
    (t) => t.teamId === 'team-1' && t.assigneeId === youssef.id && t.status === 'done'
  ).length;
  assert.ok(openCountBefore > 0);
  assert.ok(doneCountBefore > 0);

  const chatCountBefore = state.teams[0].chatMemberIds.length;
  const acceptedLeave = decideProjectRequestAction(state, doctor, leaveReq.id, 'accepted');
  assert.equal(acceptedLeave.ok, true);
  state = acceptedLeave.state;

  // Verify atomic leave updates
  const youssefAfter = state.users.find((u) => u.id === youssef.id)!;
  assert.equal(youssefAfter.teamId, null);
  assert.equal(isStudentActive(youssefAfter, state), false);
  assert.equal(state.teams[0].chatMemberIds.includes(youssef.id), false);
  assert.equal(state.teams[0].chatMemberIds.length, chatCountBefore - 1);
  assert.equal(isFormerTeamMember(state, youssef.id, 'team-1'), true);

  // Registration rows compacted & renumbered (1: leader, 2: sara)
  const regRows = state.registrations[0].students;
  assert.equal(regRows[0].studentCode, '20220101');
  assert.equal(regRows[1].studentCode, '20220103');
  assert.equal(regRows[1].rowNumber, 2);
  assert.equal(regRows[2].studentCode, '');

  // Open tasks became unassigned ('') while done tasks stayed attributed, and leader got notice
  const openTasksForYoussefAfter = state.tasks.filter(
    (t) => t.teamId === 'team-1' && t.assigneeId === youssef.id && t.status !== 'done'
  ).length;
  const doneTasksForYoussefAfter = state.tasks.filter(
    (t) => t.teamId === 'team-1' && t.assigneeId === youssef.id && t.status === 'done'
  ).length;
  assert.equal(openTasksForYoussefAfter, 0);
  assert.equal(doneTasksForYoussefAfter, doneCountBefore);
  assert.ok(state.leaderNotices.some((n) => n.teamId === 'team-1' && n.message.includes('غير مسند')));

  // Transfer leadership from Mona to Sara -> Mona can now be removed cleanly
  const transferred = transferTeamLeadershipAction(state, leader, 'team-1', sara.id);
  assert.equal(transferred.ok, true);
  const monaDemoted = transferred.state.users.find((u) => u.id === leader.id)!;
  assert.equal(monaDemoted.role, 'student');
  const monaLeave = requestLeaveTeamAction(transferred.state, monaDemoted, 'مغادرة بعد نقل القيادة');
  assert.equal(monaLeave.ok, true);

  // Corrupt duplicate membership / registration in state -> validateAndRepairMembershipIntegrity repairs & logs conflict
  const baseValid = registerAndApproveTeam1(createSeedState(), ['20220101', '20220102', '20220103']);
  const olderReg = baseValid.registrations[0];
  const duplicateReg = {
    ...olderReg,
    id: 'reg-dup-newer',
    teamId: 'team-2',
    projectNumber: 'PRJ-2026-999',
    projectName: 'مشروع مكرر',
    submittedAt: '2099-12-12',
    students: createEmptyRegistrationRows(baseValid.users.find((u) => u.code === '20220115')!).map((row, idx) =>
      idx === 1
        ? {
            rowNumber: 2,
            userId: 'u-student-youssef',
            studentCode: '20220102',
            studentName: 'يوسف علي',
            phone: '01099999999',
            registrationDate: '2026-12-12',
          }
        : row
    ),
  };
  const corrupted: AppState = {
    ...baseValid,
    registrations: [duplicateReg, ...baseValid.registrations],
    teams: baseValid.teams.map((t) =>
      t.id === 'team-2' ? { ...t, chatMemberIds: [...t.chatMemberIds, 'u-student-youssef'] } : t
    ),
  };

  // getRegistrationConflicts detects conflict on corrupted reg before repair
  assert.ok(getRegistrationConflicts(baseValid, duplicateReg).length > 0);

  const repairedResult = validateAndRepairMembershipIntegrity(corrupted);
  assert.ok(repairedResult.newConflicts.length >= 1);
  const repairedDupReg = repairedResult.state.registrations.find((r) => r.id === 'reg-dup-newer')!;
  assert.equal(
    repairedDupReg.students.some((r) => r.studentCode === '20220102'),
    false
  );
  assert.equal(
    repairedResult.state.teams.find((t) => t.id === 'team-2')!.chatMemberIds.includes('u-student-youssef'),
    false
  );
  assert.equal(repairedResult.state.auditLogs[0].actionType, 'data_conflict_repaired');
});

function submitDualReg(
  state: AppState,
  codes: string[] = ['20220101', '20220102', '20220103'],
  projectName = 'مشروع الاعتماد الثنائي'
): { result: ReturnType<typeof submitProjectRegistrationAction>; regId: string; reqId: string } {
  const leader = state.users.find((u) => u.code === codes[0])!;
  const rows = createEmptyRegistrationRows(leader);
  codes.forEach((code, idx) => {
    rows[idx] = {
      rowNumber: idx + 1,
      userId: null,
      studentCode: code,
      studentName: '',
      phone: `0107777${String(1000 + idx).slice(-4)}`,
      registrationDate: '2026-12-30',
    };
  });
  const result = submitProjectRegistrationAction(state, leader, {
    coordinatorName: 'د. خالد السيد',
    projectName,
    specialization: 'نظم المعلومات',
    students: rows,
    doctor1Id: 'u-doctor-khaled',
    assistantDoctorId: 'USR-DR-101-A',
  });
  assert.equal(result.ok, true);
  const reg = result.state.registrations.find((r) => r.projectName === projectName)!;
  const req = result.state.requests.find((r) => r.registrationId === reg.id)!;
  return { result, regId: reg.id, reqId: req.id };
}

test('dual approval: slots, partial signatures, needs_edit note, rejection releases reservations, resubmit resets votes, admin non-dual', () => {
  const base = createSeedState();
  const leader = base.users.find((u) => u.code === '20220101')!;
  const doc1 = base.users.find((u) => u.id === 'u-doctor-khaled')!;
  const doc2 = base.users.find((u) => u.id === 'USR-DR-101-A')!;
  const outsider = base.users.find((u) => u.code === 'DR-101-D')!;
  const admin = base.users.find((u) => u.role === 'admin')!;

  const sub = submitDualReg(base);
  let state = sub.result.state;
  const teamId = state.registrations.find((r) => r.id === sub.regId)!.teamId;

  assert.equal(isProjectDoctor(state, doc1, teamId), true);
  assert.equal(isProjectDoctor(state, doc2, teamId), true);
  assert.equal(isProjectDoctor(state, outsider, teamId), false);

  // Doctor outside the two project slots cannot vote
  const outsiderVote = decideProjectRequestAction(state, outsider, sub.reqId, 'accepted');
  assert.equal(outsiderVote.ok, false);

  // needs_edit requires a note
  const noNote = decideProjectRequestAction(state, doc1, sub.reqId, 'needs_edit', '   ');
  assert.equal(noNote.ok, false);
  assert.equal(noNote.state.registrationApprovals.length, 0);

  // Doctor 1 approves -> partial signature only, still pending, students inactive
  const v1 = decideProjectRequestAction(state, doc1, sub.reqId, 'accepted');
  assert.equal(v1.ok, true);
  state = v1.state;
  let reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'pending');
  assert.equal(reg.doctorSignatureName, doc1.name);
  assert.equal(reg.reviewerName, undefined);
  assert.equal(state.registrationApprovals.length, 1);
  assert.equal(isStudentActive(state.users.find((u) => u.code === '20220102')!, state), false);

  // Doctor 2 requests edits -> flips out of pending, clears partial signature, keeps votes slot record
  const editVote = decideProjectRequestAction(state, doc2, sub.reqId, 'needs_edit', 'راجع أسماء الطلاب');
  assert.equal(editVote.ok, true);
  state = editVote.state;
  reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'needs_edit');
  assert.equal(reg.doctorSignatureName, undefined);
  assert.equal(reg.reviewerName, undefined);
  assert.equal(reg.reviewNote, 'راجع أسماء الطلاب');
  assert.equal(state.requests.find((r) => r.id === sub.reqId)?.status, 'needs_edit');
  assert.equal(decideProjectRequestAction(state, doc1, sub.reqId, 'accepted').ok, false);

  // Leader resubmits -> fresh pending reg with same IDs, cleared signatures and cleared votes
  const resub1 = submitDualReg(state, ['20220101', '20220102', '20220103'], 'مشروع الاعتماد الثنائي المعدل');
  state = resub1.result.state;
  assert.equal(resub1.regId, sub.regId);
  assert.equal(resub1.reqId, sub.reqId);
  reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'pending');
  assert.equal(reg.doctorSignatureName, undefined);
  assert.equal(reg.reviewerName, undefined);
  assert.equal(state.registrationApprovals.filter((a) => a.registrationId === sub.regId).length, 0);

  // Doctor 2 votes first (second slot) -> reviewerName partial signature only
  const secondFirst = decideProjectRequestAction(state, doc2, sub.reqId, 'accepted');
  assert.equal(secondFirst.ok, true);
  state = secondFirst.state;
  reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'pending');
  assert.equal(reg.doctorSignatureName, undefined);
  assert.equal(reg.reviewerName, doc2.name);

  // Doctor 1 approves -> full approval, both signatures, student activation notices
  const bothOk = decideProjectRequestAction(state, doc1, sub.reqId, 'accepted');
  assert.equal(bothOk.ok, true);
  state = bothOk.state;
  reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'approved');
  assert.equal(reg.doctorSignatureName, doc1.name);
  assert.equal(reg.reviewerName, doc2.name);
  assert.equal(reg.coordinatorName, doc1.name);
  assert.equal(reg.assistantDoctorName, doc2.name);
  assert.equal(state.requests.find((r) => r.id === sub.reqId)?.status, 'accepted');
  assert.equal(isStudentActive(state.users.find((u) => u.code === '20220102')!, state), true);
  assert.ok(state.loginNotices.some((n) => n.userId === state.users.find((u) => u.code === '20220102')!.id));

  // Already decided registration cannot be voted on again by doctor
  assert.equal(decideProjectRequestAction(state, doc1, sub.reqId, 'rejected', 'no').ok, false);

  // Resubmit then reject -> releases reservations and locks student
  const resub2 = submitDualReg(state, ['20220101', '20220102', '20220103'], 'مشروع الاعتماد الثنائي المعدل');
  state = resub2.result.state;
  const rej = decideProjectRequestAction(state, doc1, sub.reqId, 'rejected', 'فكرة مكررة');
  assert.equal(rej.ok, true);
  state = rej.state;
  reg = state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(reg.status, 'rejected');
  assert.equal(reg.doctorSignatureName, undefined);
  assert.equal(reg.reviewerName, undefined);
  assert.equal(reg.reviewNote, 'فكرة مكررة');
  assert.equal(state.requests.find((r) => r.id === sub.reqId)?.status, 'rejected');
  assert.equal((state.reservations ?? []).filter((r) => r.registrationId === sub.regId).length, 0);
  assert.equal(isStudentActive(state.users.find((u) => u.code === '20220102')!, state), false);

  // Admin non-dual decision on a pending registration approves with both doctor signatures
  const resub3 = submitDualReg(state, ['20220101', '20220102', '20220103'], 'مشروع الاعتماد الثنائي المعدل');
  const adminDec = decideProjectRequestAction(resub3.result.state, admin, resub3.reqId, 'accepted');
  assert.equal(adminDec.ok, true);
  const adminReg = adminDec.state.registrations.find((r) => r.id === sub.regId)!;
  assert.equal(adminReg.status, 'approved');
  assert.equal(adminReg.doctorSignatureName, doc1.name);
  assert.equal(adminReg.reviewerName, doc2.name);
  void leader;
});

test('non-project doctor isolation and equal permissions for Doctor 1 and Doctor 2', () => {
  const approved = registerAndApproveTeam1(createSeedState(), ['20220101', '20220102', '20220103']);
  const doc1 = approved.users.find((u) => u.id === 'u-doctor-khaled')!;
  const doc2 = approved.users.find((u) => u.id === 'USR-DR-101-A')!;
  const outsider = approved.users.find((u) => u.code === 'DR-101-D')!;
  const leader = approved.users.find((u) => u.code === '20220101')!;
  const s1 = approved.users.find((u) => u.code === '20220102')!;
  const s2 = approved.users.find((u) => u.code === '20220103')!;

  assert.equal(isProjectDoctor(approved, doc1, 'team-1'), true);
  assert.equal(isProjectDoctor(approved, doc2, 'team-1'), true);
  assert.equal(isProjectDoctor(approved, outsider, 'team-1'), false);

  // Build state with a second team supervised only by outsider to test resolveTeamId preference
  const withOutsiderTeam: AppState = {
    ...approved,
    teams: approved.teams.map((t) =>
      t.id === 'team-2' ? { ...t, doctorId: outsider.id, secondDoctorId: null } : t
    ),
  };
  assert.equal(resolveTeamId(withOutsiderTeam, outsider), 'team-2');
  assert.equal(resolveTeamId(approved, doc2), 'team-1');
  assert.equal(isOutsideDoctorScopeForTest(approved, doc1, 'team-1'), false);

  let state: AppState = {
    ...approved,
    submissions: [
      {
        id: 'sub-scope-1',
        teamId: 'team-1',
        submitterId: s1.id,
        fileName: 'report.pdf',
        fileSizeLabel: '120 KB',
        notes: 'نسخة أولى',
        submittedAt: '2026-12-30',
        status: 'under_review',
      },
      ...approved.submissions,
    ],
  };

  // Read isolation
  assert.ok(state.tasks.some((t) => t.teamId === 'team-1'));
  assert.deepEqual(getVisibleTasks(state, outsider, 'team-1'), []);
  assert.deepEqual(getVisibleSubmissions(state, outsider, 'team-1'), []);
  assert.deepEqual(getTeamMeetings(state, 'team-1', outsider), []);
  assert.deepEqual(getVisibleChatMessages(state, outsider, 'team-1'), []);
  assert.equal(getNextApprovedMeeting(state, 'team-1', outsider), null);

  // Write isolation
  const baseTask = { teamId: 'team-1', title: 'مهمة', description: 'وصف', dueDate: '2027-01-15', priority: 'medium' as const };
  assert.equal(createTaskAction(state, outsider, { ...baseTask, assigneeId: s1.id }).ok, false);
  assert.equal(createBulkTasksAction(state, outsider, { ...baseTask, assigneeIds: [s1.id, s2.id] }).ok, false);
  assert.equal(
    createMeetingAction(state, outsider, {
      teamId: 'team-1',
      title: 'اجتماع خارجي',
      date: '2027-01-15T12:00',
      link: 'https://meet.example.com/out',
    }).ok,
    false
  );
  assert.equal(sendChatMessageAction(state, outsider, 'مرحباً', 'team-1').ok, false);
  assert.equal(addChatMemberAction(state, outsider, s2.id, 'team-1').ok, false);
  assert.equal(removeChatMemberAction(state, outsider, s1.id, 'team-1').ok, false);
  assert.equal(removeStudentFromTeamAction(state, outsider, 'team-1', s1.id).ok, false);
  assert.equal(reviewSubmissionAction(state, outsider, 'sub-scope-1', 'accepted').ok, false);
  assert.equal(
    createFeedbackAction(state, outsider, { teamId: 'team-1', targetType: 'task', targetTitle: 'مهمة', comment: 'ملاحظة' }).ok,
    false
  );

  // Both project doctors have equal powers on team-1
  for (const doc of [doc1, doc2]) {
    assert.ok(getVisibleTasks(state, doc, 'team-1').length > 0);
    assert.ok(getVisibleSubmissions(state, doc, 'team-1').some((s) => s.id === 'sub-scope-1'));
    const b = createBulkTasksAction(state, doc, { ...baseTask, assigneeIds: [s1.id] });
    assert.equal(b.ok, true);
    const m = createMeetingAction(b.state, doc, {
      teamId: 'team-1',
      title: `اجتماع ${doc.name}`,
      date: '2027-01-16T10:00',
      link: 'https://meet.example.com/ok',
    });
    assert.equal(m.ok, true);
    const c = sendChatMessageAction(m.state, doc, `رسالة من ${doc.name}`, 'team-1');
    assert.equal(c.ok, true);
    const f = createFeedbackAction(c.state, doc, { teamId: 'team-1', targetType: 'task', targetTitle: 'مهمة', comment: 'جيد' });
    assert.equal(f.ok, true);
    state = f.state;
  }

  // Meetings created by doctors are auto-approved -> outsider cannot approve/delete; project doctors can
  const meetingId = state.meetings.find((m) => m.teamId === 'team-1' && m.title === `اجتماع ${doc1.name}`)!.id;
  assert.equal(approveMeetingAction(state, outsider, meetingId).ok, false);
  assert.equal(deleteMeetingAction(state, outsider, meetingId).ok, false);
  assert.equal(approveMeetingAction(state, doc2, meetingId).ok, true);
  assert.equal(deleteMeetingAction(state, doc2, meetingId).ok, true);

  // Submissions & feedback review by both doctors
  const rev1 = reviewSubmissionAction(state, doc2, 'sub-scope-1', 'accepted', 'ممتاز');
  assert.equal(rev1.ok, true);
  state = rev1.state;
  const fbId = state.feedbacks.find((f) => f.teamId === 'team-1')!.id;
  assert.equal(toggleFeedbackResolvedAction(state, outsider, fbId).ok, false);
  assert.equal(toggleFeedbackResolvedAction(state, doc2, fbId).ok, true);
});

function isOutsideDoctorScopeForTest(state: AppState, doc: AppState['users'][number], teamId: string): boolean {
  return doc.role === 'doctor' && !isProjectDoctor(state, doc, teamId);
}

test('createBulkTasksAction creates independent tasks per selected student and validates scope & assignees', () => {
  const state = registerAndApproveTeam1(createSeedState(), ['20220101', '20220102', '20220103']);
  const doc1 = state.users.find((u) => u.id === 'u-doctor-khaled')!;
  const leader = state.users.find((u) => u.code === '20220101')!;
  const s1 = state.users.find((u) => u.code === '20220102')!;
  const s2 = state.users.find((u) => u.code === '20220103')!;
  const inactive = state.users.find((u) => u.role === 'student' && !isStudentActive(u, state))!;

  const payload = {
    teamId: 'team-1',
    title: 'إعداد قاعدة البيانات',
    description: 'تصميم الجداول الأساسية للمشروع',
    assigneeIds: [s1.id, s2.id, s1.id],
    dueDate: '2027-02-20',
    priority: 'high' as const,
  };
  const beforeCount = state.tasks.length;
  const bulk = createBulkTasksAction(state, doc1, payload);
  assert.equal(bulk.ok, true);
  const created = bulk.state.tasks.slice(0, bulk.state.tasks.length - beforeCount);
  assert.equal(created.length, 2);
  assert.equal(new Set(created.map((t) => t.id)).size, 2);
  assert.deepEqual(created.map((t) => t.assigneeId).sort(), [s1.id, s2.id].sort());
  for (const t of created) {
    assert.equal(t.status, 'todo');
    assert.equal(t.dueDate, '2027-02-20');
    assert.equal(t.teamId, 'team-1');
  }

  assert.equal(createBulkTasksAction(state, doc1, { ...payload, assigneeIds: [] }).ok, false);
  assert.equal(createBulkTasksAction(state, doc1, { ...payload, assigneeIds: [''] }).ok, false);
  assert.equal(createBulkTasksAction(state, doc1, { ...payload, assigneeIds: [s1.id], dueDate: '' }).ok, false);
  assert.equal(createBulkTasksAction(state, doc1, { ...payload, assigneeIds: [inactive.id] }).ok, false);
  assert.equal(createBulkTasksAction(state, doc1, { ...payload, assigneeIds: [doc1.id] }).ok, false);

  // Leader of team-1 can create for own team members, not for team-2
  assert.equal(createBulkTasksAction(state, leader, { ...payload, assigneeIds: [s1.id] }).ok, true);
  assert.equal(createBulkTasksAction(state, leader, { ...payload, teamId: 'team-2', assigneeIds: [s1.id] }).ok, false);
});

test('Arabic calendar helpers: Saturday-first month grid, month shifts, role-scoped day items', () => {
  assert.equal(ARABIC_MONTH_NAMES.length, 12);
  assert.equal(ARABIC_MONTH_NAMES[0], 'يناير');
  assert.equal(ARABIC_MONTH_NAMES[11], 'ديسمبر');
  assert.deepEqual(ARABIC_WEEKDAYS_SAT_FIRST, ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']);

  assert.deepEqual(shiftCalendarMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
  assert.deepEqual(shiftCalendarMonth(2027, 0, -1), { year: 2026, monthIndex: 11 });

  // Dec 2026 starts on Tuesday -> 3 leading empty cells (Sat, Sun, Mon)
  const dec = buildMonthCalendarCells(2026, 11);
  assert.equal(dec.length % 7, 0);
  assert.deepEqual(dec.slice(0, 3), [null, null, null]);
  assert.equal(dec[3], '2026-12-01');
  assert.equal(dec.filter(Boolean).length, 31);
  assert.equal(dec.filter(Boolean).at(-1), '2026-12-31');

  const feb = buildMonthCalendarCells(2027, 1);
  assert.equal(feb.length % 7, 0);
  assert.equal(feb.filter(Boolean).length, 28);

  const satMonth = Array.from({ length: 12 }, (_, m) => m).find(
    (m) => new Date(2026, m, 1).getDay() === 6
  )!;
  const satCells = buildMonthCalendarCells(2026, satMonth);
  assert.notEqual(satCells[0], null);
  assert.equal(satCells[0], `2026-${String(satMonth + 1).padStart(2, '0')}-01`);

  const base = registerAndApproveTeam1(createSeedState(), ['20220101', '20220102', '20220103']);
  const leader = base.users.find((u) => u.code === '20220101')!;
  const s1 = base.users.find((u) => u.code === '20220102')!;
  const s2 = base.users.find((u) => u.code === '20220103')!;
  const doc2 = base.users.find((u) => u.id === 'USR-DR-101-A')!;
  const outsiderDoc = base.users.find((u) => u.code === 'DR-101-D')!;
  const admin = base.users.find((u) => u.role === 'admin')!;

  const state: AppState = {
    ...base,
    teams: [
      ...base.teams,
      { id: 'team-outside', code: 'GP-OUT', title: 'فريق خارجي', doctorId: outsiderDoc.id, secondDoctorId: null, leaderId: null, chatMemberIds: [outsiderDoc.id] },
    ],
    tasks: [
      ...base.tasks,
      { id: 'cal-t1', teamId: 'team-1', title: 'مهمة الطالب الأول', description: '', assigneeId: s1.id, dueDate: '2027-03-10', priority: 'medium', status: 'todo', createdAt: '2027-03-01' },
      { id: 'cal-t2', teamId: 'team-1', title: 'مهمة الطالب الثاني', description: '', assigneeId: s2.id, dueDate: '2027-03-10', priority: 'medium', status: 'todo', createdAt: '2027-03-01' },
      { id: 'cal-t-out', teamId: 'team-outside', title: 'مهمة فريق خارجي', description: '', assigneeId: 'u-x', dueDate: '2027-03-10', priority: 'medium', status: 'todo', createdAt: '2027-03-01' },
      { id: 'cal-t-other-day', teamId: 'team-1', title: 'مهمة يوم آخر', description: '', assigneeId: s1.id, dueDate: '2027-03-11', priority: 'medium', status: 'todo', createdAt: '2027-03-01' },
    ],
    meetings: [
      { id: 'cal-m-ok', teamId: 'team-1', title: 'اجتماع معتمد', date: '2027-03-10T10:00', link: 'https://meet.example.com/a', createdById: doc2.id, createdByName: doc2.name, status: 'approved' },
      { id: 'cal-m-pend', teamId: 'team-1', title: 'اجتماع معلق', date: '2027-03-10T11:00', link: 'https://meet.example.com/b', createdById: s1.id, createdByName: s1.name, status: 'pending' },
      { id: 'cal-m-out', teamId: 'team-outside', title: 'اجتماع فريق خارجي', date: '2027-03-10T12:00', link: 'https://meet.example.com/c', createdById: outsiderDoc.id, createdByName: outsiderDoc.name, status: 'approved' },
    ],
  };

  const s1Items = getCalendarDayItems(state, s1, '2027-03-10');
  assert.deepEqual(s1Items.tasks.map((t) => t.id), ['cal-t1']);
  assert.deepEqual(s1Items.meetings.map((m) => m.id), ['cal-m-ok']);

  const s2Items = getCalendarDayItems(state, s2, '2027-03-10');
  assert.deepEqual(s2Items.tasks.map((t) => t.id), ['cal-t2']);

  const leaderItems = getCalendarDayItems(state, leader, '2027-03-10');
  assert.equal(leaderItems.tasks.length, 2);
  assert.deepEqual(leaderItems.meetings.map((m) => m.id), ['cal-m-ok']);

  const docItems = getCalendarDayItems(state, doc2, '2027-03-10');
  assert.equal(docItems.tasks.some((t) => t.id === 'cal-t-out'), false);
  assert.ok(docItems.tasks.some((t) => t.id === 'cal-t1') && docItems.tasks.some((t) => t.id === 'cal-t2'));
  assert.deepEqual(docItems.meetings.map((m) => m.id), ['cal-m-ok']);
  assert.equal(getCalendarVisibleTeamIds(state, doc2).includes('team-outside'), false);

  const adminItems = getCalendarDayItems(state, admin, '2027-03-10');
  assert.equal(adminItems.tasks.length, 3);
  assert.deepEqual(adminItems.meetings.map((m) => m.id).sort(), ['cal-m-ok', 'cal-m-out'].sort());
  assert.equal(getCalendarVisibleTeamIds(state, admin).length, state.teams.length);

  const inactiveStudent = state.users.find((u) => u.role === 'student' && !isStudentActive(u, state))!;
  assert.deepEqual(getCalendarDayItems(state, inactiveStudent, '2027-03-10'), { tasks: [], meetings: [] });
  assert.deepEqual(getCalendarDayItems(state, null, '2027-03-10'), { tasks: [], meetings: [] });

  assert.equal(canStudentAccessRoute('/student/calendar', s1, state), true);
  assert.equal(canStudentAccessRoute('/student/calendar', inactiveStudent, state), false);
  assert.equal(canStudentAccessRoute('/student/calendar', leader, state), false);
});

test('admin team creation & doctor slot assignment support second doctor with distinct-doctor validation', () => {
  const state = createSeedState();
  const admin = state.users.find((u) => u.role === 'admin')!;
  const leader = state.users.find((u) => u.code === '20220101')!;
  const doc1 = state.users.find((u) => u.id === 'u-doctor-khaled')!;
  const doc2 = state.users.find((u) => u.id === 'USR-DR-101-A')!;
  const doc3 = state.users.find((u) => u.code === 'DR-101-D')!;

  assert.equal(
    adminCreateTeamAction(state, leader, { code: 'GP-X9', title: 'فريق', doctorId: doc1.id, secondDoctorId: doc2.id }).ok,
    false
  );
  assert.equal(
    adminCreateTeamAction(state, admin, { code: 'GP-X9', title: 'فريق', doctorId: doc1.id, secondDoctorId: doc1.id }).ok,
    false
  );
  const created = adminCreateTeamAction(state, admin, {
    code: 'GP-X9',
    title: 'مشروع الدكاترة الجديد',
    doctorId: doc1.id,
    secondDoctorId: doc2.id,
  });
  assert.equal(created.ok, true);
  const newTeam = created.state.teams.find((t) => t.code === 'GP-X9')!;
  assert.equal(newTeam.doctorId, doc1.id);
  assert.equal(newTeam.secondDoctorId, doc2.id);
  assert.ok(newTeam.chatMemberIds.includes(doc1.id) && newTeam.chatMemberIds.includes(doc2.id));
  assert.equal(
    adminCreateTeamAction(created.state, admin, { code: 'gp-x9', title: 'مكرر', doctorId: null }).ok,
    false
  );

  // Second-slot doctor replacement on team-1 (initially only first doctor in chat)
  const t1Before = state.teams.find((t) => t.id === 'team-1')!;
  assert.equal(t1Before.chatMemberIds.includes(doc2.id), false);
  assert.equal(adminSetTeamDoctorAction(state, leader, 'team-1', doc3.id, 'second').ok, false);
  assert.equal(adminSetTeamDoctorAction(state, admin, 'team-1', t1Before.doctorId, 'second').ok, false);
  assert.equal(adminSetTeamDoctorAction(state, admin, 'team-1', leader.id, 'second').ok, false);

  const setSecond = adminSetTeamDoctorAction(state, admin, 'team-1', doc3.id, 'second');
  assert.equal(setSecond.ok, true);
  const t1After = setSecond.state.teams.find((t) => t.id === 'team-1')!;
  assert.equal(t1After.doctorId, doc1.id);
  assert.equal(t1After.secondDoctorId, doc3.id);
  assert.ok(t1After.chatMemberIds.includes(doc3.id));
  assert.equal(t1After.chatMemberIds.includes(doc2.id), false);
  assert.equal(isProjectDoctor(setSecond.state, doc3, 'team-1'), true);

  const clearSecond = adminSetTeamDoctorAction(setSecond.state, admin, 'team-1', null, 'second');
  assert.equal(clearSecond.ok, true);
  assert.equal(clearSecond.state.teams.find((t) => t.id === 'team-1')!.secondDoctorId, null);
});

