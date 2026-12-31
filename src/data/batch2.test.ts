import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AppState,
  User,
  canDeleteChatMessage,
  canManageTeamChatImage,
  closeChatPollAction,
  createChatPollAction,
  createEmptyAppState,
  deleteChatMessageAction,
  isProjectDoctor,
  sendChatMessageAction,
  toggleChatReactionAction,
  updateProfilePhoneAction,
  updateProfileSelfAction,
  updateTeamChatImageAction,
  voteChatPollAction,
} from './projectStore';
import {
  assembleAppState,
  computeAppStateDiff,
  isAppStateDiffEmpty,
  mapChatMessageToRow,
  mapChatPollToRow,
  mapChatPollVoteToRow,
  mapChatReactionToRow,
  mapProfilePrivateToRow,
  mapRowToChatMessage,
  mapRowToChatPoll,
  mapRowToChatPollVote,
  mapRowToChatReaction,
  mapRowToProfilePrivate,
  mapRowToTeam,
  mapTeamToRow,
  mapUserToProfileRow,
  splitEntityUpserts,
} from './supabaseMappers';

const LEADER = '11111111-1111-4111-8111-111111111111';
const STUDENT = '22222222-2222-4222-8222-222222222222';
const STUDENT2 = '77777777-7777-4777-8777-777777777777';
const DOC1 = '33333333-3333-4333-8333-333333333333';
const DOC2 = '44444444-4444-4444-8444-444444444444';
const OUTSIDER = '55555555-5555-4555-8555-555555555555';
const ADMIN = '66666666-6666-4666-8666-666666666666';
const TEAM = 'team-1';

function makeState(): { state: AppState; leader: User; student: User; student2: User; doc1: User; doc2: User; outsider: User; admin: User } {
  const base = createEmptyAppState();
  const mk = (id: string, name: string, role: User['role'], teamId: string | null): User => ({
    id,
    name,
    code: id.slice(0, 8),
    email: `${id.slice(0, 4)}@gazeera.edu.eg`,
    password: '',
    role,
    teamId,
    status: 'active',
    department: 'نظم المعلومات الإدارية',
  });
  const leader = mk(LEADER, 'قائد', 'leader', TEAM);
  const student = mk(STUDENT, 'طالب', 'student', TEAM);
  const student2 = mk(STUDENT2, 'طالب 2', 'student', TEAM);
  const doc1 = mk(DOC1, 'دكتور 1', 'doctor', null);
  const doc2 = mk(DOC2, 'دكتور 2', 'doctor', null);
  const outsider = mk(OUTSIDER, 'دكتور خارجي', 'doctor', null);
  const admin = mk(ADMIN, 'أدمن', 'admin', null);
  return {
    state: {
      ...base,
      currentUserId: STUDENT,
      users: [leader, student, student2, doc1, doc2, outsider, admin],
      teams: [
        {
          id: TEAM,
          code: 'GP-2026-01',
          title: 'مشروع',
          doctorId: DOC1,
          secondDoctorId: DOC2,
          leaderId: LEADER,
          chatMemberIds: [LEADER, STUDENT, STUDENT2, DOC1, DOC2],
        },
      ],
      registrations: [
        {
          id: 'reg-1',
          teamId: TEAM,
          leaderId: LEADER,
          coordinatorName: 'د',
          projectName: 'مشروع',
          specialization: 'نظم المعلومات',
          projectNumber: '1',
          students: [],
          status: 'approved',
          submittedAt: '2026-01-01',
          doctor1Id: DOC1,
          doctor2Id: DOC2,
        },
      ],
    },
    leader,
    student,
    student2,
    doc1,
    doc2,
    outsider,
    admin,
  };
}

test('chat message delete: sender, project doctors 1/2 and admin; not other students or outside doctor', () => {
  const { state, leader, student, doc1, doc2, outsider, admin } = makeState();
  const sent = sendChatMessageAction(state, student, 'مرحباً', TEAM);
  assert.equal(sent.ok, true);
  const msg = sent.state.chatMessages[0];
  assert.equal(canDeleteChatMessage(sent.state, student, msg), true);
  assert.equal(canDeleteChatMessage(sent.state, doc1, msg), true);
  assert.equal(canDeleteChatMessage(sent.state, doc2, msg), true);
  assert.equal(canDeleteChatMessage(sent.state, admin, msg), true);
  assert.equal(canDeleteChatMessage(sent.state, leader, msg), false);

  assert.equal(deleteChatMessageAction(sent.state, leader, msg.id).ok, false);
  assert.equal(deleteChatMessageAction(sent.state, outsider, msg.id).ok, false);
  const deleted = deleteChatMessageAction(sent.state, doc2, msg.id);
  assert.equal(deleted.ok, true);
  assert.equal(deleted.state.chatMessages.length, 0);
});

test('reactions toggle once per user/emoji and require chat membership', () => {
  const { state, student, outsider } = makeState();
  const sent = sendChatMessageAction(state, student, 'أهلاً', TEAM);
  const msg = sent.state.chatMessages[0];
  const added = toggleChatReactionAction(sent.state, student, msg.id, '👍');
  assert.equal(added.ok, true);
  assert.equal(added.state.chatReactions.length, 1);
  const removed = toggleChatReactionAction(added.state, student, msg.id, '👍');
  assert.equal(removed.state.chatReactions.length, 0);
  assert.equal(toggleChatReactionAction(sent.state, outsider, msg.id, '👍').ok, false);
});

test('polls: any team member creates/votes, single vs multiple, close permissions and cascade delete', () => {
  const { state, leader, student, student2, doc1, doc2, admin } = makeState();
  const created = createChatPollAction(state, student, 'متى التسليم؟', ['الجمعة', 'السبت'], false, TEAM);
  assert.equal(created.ok, true);
  const poll = created.state.chatPolls[0];
  assert.equal(created.state.chatMessages[0].messageType, 'poll');

  const v1 = voteChatPollAction(created.state, leader, poll.id, 'opt-1');
  assert.equal(v1.state.chatPollVotes.length, 1);
  // single-choice switches vote, never duplicates
  const v2 = voteChatPollAction(v1.state, leader, poll.id, 'opt-2');
  assert.equal(v2.state.chatPollVotes.length, 1);
  assert.equal(v2.state.chatPollVotes[0].optionId, 'opt-2');
  // clicking the same option again removes the vote
  assert.equal(voteChatPollAction(v2.state, leader, poll.id, 'opt-2').state.chatPollVotes.length, 0);

  assert.equal(closeChatPollAction(v2.state, student2, poll.id).ok, false);
  const multi = createChatPollAction(v2.state, leader, 'أيام الاجتماع؟', ['أحد', 'ثلاثاء'], true, TEAM);
  const mpoll = multi.state.chatPolls[1];
  const mv1 = voteChatPollAction(multi.state, student, mpoll.id, 'opt-1');
  const mv2 = voteChatPollAction(mv1.state, student, mpoll.id, 'opt-2');
  assert.equal(mv2.state.chatPollVotes.filter((v) => v.pollId === mpoll.id).length, 2);
  const closed = closeChatPollAction(mv2.state, doc1, mpoll.id);
  assert.equal(closed.state.chatPolls[1].isClosed, true);
  assert.equal(voteChatPollAction(closed.state, admin, mpoll.id, 'opt-1').ok, false);

  const deleted = deleteChatMessageAction(closed.state, doc2, multi.state.chatMessages[1].id);
  assert.equal(deleted.ok, true);
  assert.equal(deleted.state.chatPolls.length, 1);
  assert.equal(deleted.state.chatPollVotes.length, 1);
});

test('team chat image only leader/project doctors/admin; profile avatar/bio and private phone', () => {
  const { state, leader, student, doc1, doc2, outsider, admin } = makeState();
  assert.equal(canManageTeamChatImage(state, leader, TEAM), true);
  assert.equal(canManageTeamChatImage(state, doc1, TEAM), true);
  assert.equal(canManageTeamChatImage(state, doc2, TEAM), true);
  assert.equal(canManageTeamChatImage(state, admin, TEAM), true);
  assert.equal(canManageTeamChatImage(state, student, TEAM), false);
  assert.equal(canManageTeamChatImage(state, outsider, TEAM), false);
  assert.equal(updateTeamChatImageAction(state, student, TEAM, 'avatars/teams/team-1/a.png').ok, false);
  const img = updateTeamChatImageAction(state, doc2, TEAM, 'avatars/teams/team-1/a.png');
  assert.equal(img.ok, true);
  assert.equal(img.state.teams[0].chatImagePath, 'avatars/teams/team-1/a.png');

  const prof = updateProfileSelfAction(state, student, { bio: 'طالب مشروع', avatarPath: 'avatars/profiles/x/a.png' });
  assert.equal(prof.state.users.find((u) => u.id === STUDENT)?.bio, 'طالب مشروع');
  assert.equal(prof.state.users.find((u) => u.id === STUDENT)?.avatarPath, 'avatars/profiles/x/a.png');
  assert.equal(prof.state.users.find((u) => u.id === LEADER)?.bio, undefined);

  const phone = updateProfilePhoneAction(prof.state, student, '٠١٢٣٤٥٦٧٨٩');
  assert.equal(phone.state.profilePrivate.length, 1);
  assert.equal(phone.state.profilePrivate[0].phone, '0123456789');
  const cleared = updateProfilePhoneAction(phone.state, student, '');
  assert.equal(cleared.state.profilePrivate.length, 0);
  assert.equal(updateProfilePhoneAction(state, student, '123').ok, false);
  assert.equal(isProjectDoctor(state, doc1, TEAM), true);
  assert.equal(isProjectDoctor(state, doc2, TEAM), true);
  assert.equal(isProjectDoctor(state, outsider, TEAM), false);
});

test('Batch 2 mappers and diff round-trip all new entities', () => {
  const { state, student } = makeState();
  const msg = sendChatMessageAction(state, student, 'مرفق', TEAM, {
    messageType: 'file',
    attachmentPath: 'teams/team-1/f.pdf',
    attachmentName: 'f.pdf',
    attachmentMime: 'application/pdf',
    attachmentSize: 1234,
  }).state.chatMessages[0];
  const react = { id: 'r1', messageId: msg.id, userId: student.id, emoji: '👍', createdAt: '2026-12-31T00:00:00Z' };
  const poll = {
    id: 'p1', messageId: msg.id, teamId: TEAM, question: 'سؤال',
    options: [{ id: 'opt-1', text: 'إجابة' }], isMultiple: false, isClosed: false,
    createdBy: student.id, createdAt: '2026-12-31T00:00:00Z',
  };
  const vote = { id: 'v1', pollId: 'p1', optionId: 'opt-1', userId: student.id, createdAt: '2026-12-31T00:00:00Z' };
  const priv = { userId: student.id, phone: '0123456789' };

  assert.equal(mapRowToChatMessage(mapChatMessageToRow(msg)).attachmentPath, 'teams/team-1/f.pdf');
  assert.deepEqual(mapRowToChatReaction(mapChatReactionToRow(react)), react);
  assert.deepEqual(mapRowToChatPoll(mapChatPollToRow(poll)), poll);
  assert.deepEqual(mapRowToChatPollVote(mapChatPollVoteToRow(vote)), vote);
  assert.deepEqual(mapRowToProfilePrivate(mapProfilePrivateToRow(priv)), priv);

  const next: AppState = {
    ...state,
    chatMessages: [msg],
    chatReactions: [react],
    chatPolls: [poll],
    chatPollVotes: [vote],
    profilePrivate: [priv],
    users: state.users.map((u) => (u.id === student.id ? { ...u, bio: 'نبذة' } : u)),
    teams: state.teams.map((t) => ({ ...t, chatImagePath: 'avatars/teams/team-1/x.png' })),
  };
  const diff = computeAppStateDiff(state, next);
  assert.equal(isAppStateDiffEmpty(diff), false);
  assert.equal(diff.chatMessages.inserts.length, 1);
  assert.equal(diff.chatReactions.inserts.length, 1);
  assert.equal(diff.chatPolls.inserts.length, 1);
  assert.equal(diff.chatPollVotes.inserts.length, 1);
  assert.equal(diff.profilePrivate.inserts.length, 1);
  const { insertRows, updateRows } = splitEntityUpserts(diff.chatMessages, mapChatMessageToRow);
  assert.equal(insertRows.length, 1);
  assert.equal(updateRows.length, 0);
  assert.equal(mapUserToProfileRow(next.users[1]).bio, 'نبذة');
  assert.equal(mapTeamToRow(next.teams[0]).chat_image_path, 'avatars/teams/team-1/x.png');

  const raw = {
    rolePermissions: [],
    profiles: next.users.map(mapUserToProfileRow),
    teams: next.teams.map(mapTeamToRow),
    teamChatMembers: [],
    tasks: [],
    submissions: [],
    notifications: [],
    meetings: [],
    feedbacks: [],
    chatMessages: [mapChatMessageToRow(msg)],
    chatReactions: [mapChatReactionToRow(react)],
    chatPolls: [mapChatPollToRow(poll)],
    chatPollVotes: [mapChatPollVoteToRow(vote)],
    profilePrivate: [mapProfilePrivateToRow(priv)],
    requests: [],
    registrations: [],
    loginNotices: [],
    membershipHistory: [],
    dataConflicts: [],
    leaderNotices: [],
    auditLogs: [],
  };
  const assembled = assembleAppState(raw, student.id);
  assert.equal(assembled.chatReactions.length, 1);
  assert.equal(assembled.chatPolls.length, 1);
  assert.equal(assembled.chatPollVotes.length, 1);
  assert.equal(assembled.profilePrivate[0].phone, '0123456789');
  assert.equal(mapRowToTeam(raw.teams[0], []).chatImagePath, 'avatars/teams/team-1/x.png');
});
