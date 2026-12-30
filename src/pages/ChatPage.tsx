import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ExternalLink, Search, Send, UserMinus, UserPlus, Users } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useStore } from '../context/StoreContext';
import {
  MAX_GROUP_MEMBERS,
  getNextApprovedMeeting,
  getVisibleChatMessages,
  isFormerTeamMember,
  isStudentActive,
  isStudentReservationActive,
  isProjectDoctor,
  searchDirectoryByCode,
} from '../data/projectStore';
import { formatFullArabicDateTime } from '../utils/formatArabic';

export function ChatPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    sendChatMessage,
    addChatMember,
    removeChatMember,
  } = useStore();

  const [messageInput, setMessageInput] = useState('');
  const [codeQuery, setCodeQuery] = useState('');
  const [addCodeInput, setAddCodeInput] = useState('');
  const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const canUseChat = can('chat.use');
  const canManageMembers = can('chat.manage_members');
  const activeConversationId = activeTeamId;
  const setActiveConversationId = setActiveTeamId;

  // Get all available conversations (teams the user has access to)
  const supervisedTeams = useMemo(() => {
    if (effectiveUser?.role === 'doctor' && !isPreviewMode) {
      return state.teams.filter((t) => isProjectDoctor(state, effectiveUser, t));
    }
    if (can('requests.manage') || isPreviewMode) return state.teams;
    if (effectiveUser?.teamId) {
      const own = state.teams.filter((t) => t.id === effectiveUser.teamId);
      if (own.length > 0) return own;
    }
    return state.teams.filter((t) => t.id === activeConversationId);
  }, [can, isPreviewMode, effectiveUser, state.teams, activeConversationId]);

  const activeTeam = useMemo(
    () =>
      supervisedTeams.find((t) => t.id === activeConversationId) ??
      supervisedTeams[0] ??
      state.teams.find((t) => t.id === activeConversationId),
    [supervisedTeams, activeConversationId, state.teams]
  );

  const chatMemberIds = useMemo(() => activeTeam?.chatMemberIds ?? [], [activeTeam]);

  // Get messages for the active conversation
  const teamMessages = useMemo(
    () => getVisibleChatMessages(state, effectiveUser, activeConversationId),
    [state, effectiveUser, activeConversationId]
  );

  const nextMeeting = useMemo(
    () => getNextApprovedMeeting(state, activeConversationId, effectiveUser),
    [state, activeConversationId, effectiveUser]
  );

  const codeSearchResults = useMemo(
    () => (codeQuery.trim() ? searchDirectoryByCode(state, codeQuery) : []),
    [state, codeQuery]
  );

  // Build conversation list - show all teams the user can access
  const conversations = useMemo(() => {
    return supervisedTeams.map((t) => ({
      id: t.id,
      code: t.code,
      title: t.title,
      doctorId: t.doctorId,
      leaderId: t.leaderId,
      memberCount: t.chatMemberIds.length,
      maxMembers: MAX_GROUP_MEMBERS,
      unreadCount: 0,
    }));
  }, [supervisedTeams]);

  const isGroupFull = chatMemberIds.length >= MAX_GROUP_MEMBERS;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [teamMessages.length, activeConversationId]);

  if (!effectiveUser || !canUseChat) return null;

  const doc1Name = state.users.find((u) => u.id === activeTeam?.doctorId)?.name;
  const doc2Name = activeTeam?.secondDoctorId
    ? state.users.find((u) => u.id === activeTeam.secondDoctorId)?.name
    : undefined;
  const doctorName =
    [doc1Name, doc2Name].filter(Boolean).join(' و ') || 'غير معيّن';
  const leaderName =
    state.users.find((u) => u.id === activeTeam?.leaderId)?.name ?? 'غير معيّن';

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isPreviewMode || !messageInput.trim() || !activeTeam) return;
    const res = sendChatMessage(messageInput, activeTeam.id);
    if (res.ok) {
      setMessageInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDirectAddByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreviewMode || isGroupFull || !activeTeam) return;
    const matches = searchDirectoryByCode(state, addCodeInput);
    const nonMemberMatch = matches.find((m) => !chatMemberIds.includes(m.id));
    if (!nonMemberMatch) {
      if (matches.length > 0) {
        addChatMember(matches[0].id, activeTeam.id);
      } else {
        addChatMember('not-found', activeTeam.id);
      }
      return;
    }
    const res = addChatMember(nonMemberMatch.id, activeTeam.id);
    if (res.ok) setAddCodeInput('');
  };

  return (
    <div className="space-y-4">
      {/* Conversations Selection Header */}
      {supervisedTeams.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE4EF] bg-white px-4 py-3 shadow-xs dark:border-[#24344D] dark:bg-[#131E32]">
          <span className="text-xs font-bold text-[#5D6B82] dark:text-slate-300">
            اختر المحادثة:
          </span>
          <select
            aria-label="اختيار محادثة"
            value={activeConversationId}
            onChange={(e) => setActiveConversationId(e.target.value)}
            className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-1.5 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
          >
            {supervisedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.title} ({t.chatMemberIds.length}/{MAX_GROUP_MEMBERS})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Main WhatsApp-Style Chat Column */}
        <section
          aria-label="المحادثة الجماعية"
          className="flex h-[calc(100vh-13.5rem)] min-h-[480px] max-h-[680px] flex-col overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs lg:col-span-8 dark:border-[#24344D] dark:bg-[#131E32]"
        >
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4EF] px-5 py-3.5 dark:border-[#24344D]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1F5FAE] text-xs font-extrabold text-white">
                GP
              </div>
              <div>
                <h1 className="text-base font-extrabold text-[#14233A] dark:text-white">
                  {activeTeam?.code ?? ''} — {activeTeam?.title ?? ''}
                </h1>
                <p className="text-xs text-[#5D6B82] dark:text-slate-400">
                  {doctorName}، قائد الفريق: {leaderName}، وأعضاء الفريق
                </p>
              </div>
            </div>

            <span className="tabular-nums inline-flex items-center gap-1.5 rounded-xl bg-[#1F5FAE]/10 px-3 py-1.5 text-xs font-bold text-[#1F5FAE] dark:bg-[#1F5FAE]/25 dark:text-[#60A5FA]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                الأعضاء {chatMemberIds.length}/{MAX_GROUP_MEMBERS}
              </span>
            </span>
          </div>

          {/* Pinned Next Approved Meeting Link */}
          {nextMeeting && (
            <div className="flex items-center justify-between gap-3 border-b border-[#DDE4EF] bg-[#F3F6FB] px-5 py-2.5 text-xs dark-border-[#24344D] dark:bg-[#0F1829]">
              <div className="flex min-w-0 items-center gap-2 text-[#14233A] dark:text-slate-200">
                <Calendar className="h-4 w-4 shrink-0 text-[#1F5FAE] dark:text-[#60A5FA]" aria-hidden="true" />
                <span className="shrink-0 font-bold">الاجتماع القادم:</span>
                <span className="truncate font-semibold">{nextMeeting.title}</span>
                <span className="hidden shrink-0 text-[#5D6B82] xl:inline dark:text-slate-400">
                  ({formatFullArabicDateTime(nextMeeting.date)})
                </span>
              </div>
              <a
                href={nextMeeting.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#1F5FAE] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>فتح رابط الاجتماع</span>
              </a>
            </div>
          )}

          {/* Messages Feed */}
          <div
            className="flex-1 space-y-3 overflow-y-auto bg-[#F3F6FB]/50 p-5 dark:bg-[#0B1220]/60"
            data-testid="chat-messages-list"
          >
            {teamMessages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#5D6B82] dark:text-slate-400">
                لا توجد رسائل في هذه المحادثة بعد.
              </div>
            ) : (
              teamMessages.map((msg) => {
                const isMine = msg.senderId === effectiveUser.id;
                const former = isFormerTeamMember(state, msg.senderId, activeConversationId);
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-xl px-4 py-2.5 shadow-xs ${
                        isMine
                          ? 'bg-[#1F5FAE] text-white'
                          : 'border border-[#DDE4EF] bg-white text-[#14233A] dark:border-[#24344D] dark:bg-[#131E32] dark:text-slate-100'
                      }`}
                    >
                      {!isMine && (
                        <p
                          className={`mb-1 flex items-center gap-1.5 text-xs font-bold ${
                            msg.senderRole === 'doctor'
                              ? 'text-[#1F5FAE] dark:text-[#60A5FA]'
                              : 'text-[#A86A00] dark:text-[#FBBF24]'
                          }`}
                        >
                          <span>{msg.senderName}</span>
                          {former && (
                            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-[#5D6B82] dark:bg-slate-800 dark:text-slate-300">
                              عضو سابق
                            </span>
                          )}
                        </p>
                      )}
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                      <p
                        className={`tabular-nums mt-1 text-[10px] ${
                          isMine ? 'text-blue-100' : 'text-[#5D6B82] dark:text-slate-400'
                        }`}
                      >
                        {msg.timestamp}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Bar */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-3 border-t border-[#DDE4EF] bg-white p-3.5 dark:border-[#24344D] dark:bg-[#131E32]"
          >
            <input
              type="text"
              disabled={isPreviewMode}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isPreviewMode
                  ? 'وضع المعاينة للقراءة فقط — الإرسال معطّل'
                  : 'اكتب رسالتك هنا... (اضغط Enter للإرسال)'
              }
              aria-label="كتابة رسالة في المحادثة الجماعية"
              className="flex-1 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-4 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white dark:focus:bg-[#0F1829]"
            />
            <button
              type="submit"
              disabled={isPreviewMode || !messageInput.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F5FAE] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>إرسال</span>
            </button>
          </form>
        </section>

        {/* Conversation Panel & Members */}
        <aside
          aria-label="المحادثات والأعضاء"
          className="flex h-[calc(100vh-13.5rem)] min-h-[480px] max-h-[680px] flex-col overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs lg:col-span-4 dark:border-[#24344D] dark:bg-[#131E32]"
        >
          <div className="flex items-center justify-between border-b border-[#DDE4EF] px-4 py-3.5 dark:border-[#24344D]">
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              {canManageMembers ? 'إدارة أعضاء المجموعة' : 'أعضاء المجموعة'}
            </h2>
            <span className="tabular-nums rounded-full bg-[#F5A623]/15 px-2.5 py-0.5 text-xs font-bold text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
              {chatMemberIds.length}/{MAX_GROUP_MEMBERS}
            </span>
          </div>

          {/* Search by Student Code (supports Arabic & English digits) */}
          <div className="space-y-2.5 border-b border-[#DDE4EF] p-4 dark:border-[#24344D]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B82]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={codeQuery}
                onChange={(e) => setCodeQuery(e.target.value)}
                placeholder="ابحث بكود الطالب (عربي أو إنجليزي)..."
                aria-label="البحث بكود الطالب"
                className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/70 py-2 pr-9 pl-3 text-xs text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:bg-white focus:outline-none dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
              />
            </div>

            {canManageMembers && (
              <form onSubmit={handleDirectAddByCode} className="flex items-center gap-2">
                <input
                  type="text"
                  value={addCodeInput}
                  onChange={(e) => setAddCodeInput(e.target.value)}
                  placeholder="أدخل كود طالب للإضافة (مثال: 20220115)"
                  aria-label="إدخال كود طالب لإضافته"
                  disabled={isPreviewMode || isGroupFull}
                  className="min-w-0 flex-1 rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#24344D] dark:bg-[#0F1829] dark:text-white"
                />
                {isGroupFull ? (
                  <span className="shrink-0 rounded-xl bg-[#F5A623]/15 px-3 py-2 text-[11px] font-bold text-[#A86A00] dark:bg-amber-950/60 dark:text-amber-300">
                    المجموعة مكتملة
                  </span>
                ) : (
                  <button
                    type="submit"
                    disabled={isPreviewMode}
                    className="shrink-0 rounded-xl bg-[#1F5FAE] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1F5FAE]"
                  >
                    إضافة
                  </button>
                )}
              </form>
            )}
          </div>

          {/* Conversations List */}
          {supervisedTeams.length > 1 && (
            <div className="space-y-3 p-4">
              <p className="mb-2 text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                المحادثات المتاحة
              </p>
              <ul className="space-y-1">
                {conversations.map((conv) => (
                  <li
                    key={conv.id}
                    className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 px-3 py-2.5 dark:border-[#24344D] dark:bg-[#0F1829]"
                    onClick={() => setActiveConversationId(conv.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#14233A] dark:text-white">
                        {conv.title}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#5D6B82] dark:text-slate-400">
                        كود: {conv.code}
                      </p>
                    </div>
                    <span
                      className={`tabular-nums rounded-lg px-2 py-0.5 text-[10px] font-bold text-[#1F5FAE] dark:text-[#60A5FA] ${
                        activeConversationId === conv.id
                          ? 'bg-[#1F5FAE]/15 dark:bg-[#1F5FAE]/25'
                          : 'bg-transparent'
                      }`}
                    >
                      {conv.memberCount}/{conv.maxMembers}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Search Results Section */}
          {codeQuery.trim() ? (
            <div className="flex-1 overflow-y-auto p-3">
              <p className="mb-2 px-1 text-[11px] font-bold text-[#5D6B82] dark:text-slate-400">
                نتائج البحث بالكود ({codeSearchResults.length})
              </p>
              {codeSearchResults.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DDE4EF] p-5 text-center text-xs text-[#5D6B82] dark:border-[#24344D] dark:text-slate-400">
                  لا يوجد طالب بهذا الكود في سجل المعهد.
                </div>
              ) : (
                <ul className="space-y-2">
                  {codeSearchResults.map((person) => {
                    const isMember = chatMemberIds.includes(person.id);
                    const reservationConflict =
                      !isMember && (person.role === 'student' || person.role === 'leader')
                        ? isStudentReservationActive(state, person, activeConversationId)
                        : { kind: 'none' as const };
                    const isInAnotherTeam = reservationConflict.kind !== 'none';
                    return (
                      <li
                        key={person.id}
                        className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 px-3 py-2.5 dark:border-[#24344D] dark:bg-[#0F1829]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#14233A] dark:text-white">
                            {person.name}
                          </p>
                          <p className="tabular-nums text-[11px] text-[#5D6B82] dark:text-slate-400">
                            كود: {person.code}
                          </p>
                        </div>

                        {canManageMembers ? (
                          isMember ? (
                            <span className="rounded-lg bg-[#1D8A5A]/12 px-2.5 py-1 text-[11px] font-bold text-[#1D8A5A] dark:text-emerald-300">
                              عضو
                            </span>
                          ) : isInAnotherTeam ? (
                            <span className="rounded-lg bg-[#C8372D]/12 px-2.5 py-1 text-[11px] font-bold text-[#C8372D] dark:bg-red-950/60 dark:text-red-300">
                              عضو في فريق آخر
                            </span>
                          ) : isGroupFull ? (
                            <span className="rounded-lg bg-[#F5A623]/15 px-2.5 py-1 text-[11px] font-bold text-[#A86A00] dark:text-amber-300">
                              المجموعة مكتملة
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isPreviewMode}
                              onClick={() => addChatMember(person.id, activeConversationId)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#184c8e] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <UserPlus className="h-3 w-3" aria-hidden="true" />
                              <span>إضافة</span>
                            </button>
                          )
                        ) : (
                          <span
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              isMember
                                ? 'bg-[#1D8A5A]/12 text-[#1D8A5A] dark:text-emerald-300'
                                : isInAnotherTeam
                                ? 'bg-[#C8372D]/12 text-[#C8372D] dark:text-red-300'
                                : 'bg-slate-200/70 text-[#5D6B82] dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {isMember
                              ? 'عضو'
                              : isInAnotherTeam
                              ? 'عضو في فريق آخر'
                              : 'غير مضاف'}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            /* Current Group Members List */
            <ul className="flex-1 divide-y divide-[#DDE4EF] overflow-y-auto px-4 dark:divide-[#24344D]">
              {chatMemberIds.map((memberId) => {
                const member = state.users.find((u) => u.id === memberId);
                if (!member) return null;
                const isSelf = member.id === effectiveUser.id;
                const isLeaderMember = member.id === activeTeam?.leaderId;
                const isDoctorMember =
                  member.id === activeTeam?.doctorId ||
                  member.id === activeTeam?.secondDoctorId ||
                  member.role === 'doctor';
                const isPendingActivation =
                  member.role === 'student' && !isStudentActive(member, state);
                return (
                  <li
                    key={member.id}
                    className="flex items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#14233A] dark:text-white">
                        {member.name}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#5D6B82] dark:text-slate-400">
                        {isDoctorMember ? 'المشرف الأكاديمي' : `كود: ${member.code}`}
                        {isPendingActivation ? ' · بانتظار التفعيل' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isLeaderMember && (
                        <span className="rounded-md bg-[#F5A623]/15 px-2 py-0.5 text-[10px] font-bold text-[#A86A00] dark:text-[#FBBF24]">
                          قائد
                        </span>
                      )}
                      {isSelf && !isDoctorMember && (
                        <span className="rounded-md bg-[#1F5FAE]/12 px-2 py-0.5 text-[10px] font-bold text-[#1F5FAE] dark:text-[#60A5FA]">
                          أنت
                        </span>
                      )}
                      {canManageMembers && !isDoctorMember && (
                        <button
                          type="button"
                          disabled={isPreviewMode}
                          onClick={() => setRemoveTarget({ id: member.id, name: member.name })}
                          aria-label={`إزالة ${member.name} من المجموعة`}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#C8372D]/10 px-2.5 py-1 text-[11px] font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#C8372D] dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-700 dark:hover:text-white"
                        >
                          <UserMinus className="h-3 w-3" aria-hidden="true" />
                          <span>إزالة</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-[#DDE4EF] bg-[#F3F6FB]/70 px-4 py-2.5 text-center text-[11px] font-semibold text-[#5D6B82] dark:border-[#24344D] dark:bg-[#0F1829] dark:text-slate-400">
            {canManageMembers
              ? isGroupFull
                ? `وصلت المجموعة إلى الحد الأقصى (${MAX_GROUP_MEMBERS} عضواً)`
                : (() => {
                    const rem = Math.max(0, MAX_GROUP_MEMBERS - chatMemberIds.length);
                    if (rem === 1) return 'يمكنك إضافة عضو واحد إضافي';
                    if (rem === 2) return 'يمكنك إضافة عضوين إضافيين';
                    return `يمكنك إضافة حتى ${rem} أعضاء إضافيين`;
                  })()
              : 'عرض الأعضاء فقط (للقراءة)'}
          </div>
        </aside>

        <ConfirmDialog
          open={Boolean(removeTarget)}
          title="تأكيد إزالة عضو من المجموعة"
          message={`هل تريد إزالة "${removeTarget?.name ?? ''}" من مجموعة المحادثة؟`}
          confirmLabel="إزالة العضو"
          variant="danger"
          onConfirm={() => {
            if (removeTarget) removeChatMember(removeTarget.id, activeConversationId);
            setRemoveTarget(null);
          }}
          onCancel={() => setRemoveTarget(null)}
        />
      </div>
    </div>
  );
}