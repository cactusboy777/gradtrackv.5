import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Camera,
  ExternalLink,
  Mic,
  MoreVertical,
  Paperclip,
  Plus,
  Search,
  Send,
  SmilePlus,
  Square,
  Trash2,
  Pencil,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useStore } from '../context/StoreContext';
import {
  CHAT_REACTION_EMOJIS,
  MAX_GROUP_MEMBERS,
  canDeleteChatMessage,
  canEditChatMessage,
  canManageTeamChatImage,
  getNextApprovedMeeting,
  getVisibleChatMessages,
  isFormerTeamMember,
  isStudentActive,
  isStudentReservationActive,
  isProjectDoctor,
  searchDirectoryByCode,
} from '../data/projectStore';
import { AVATARS_BUCKET, CHAT_ATTACHMENTS_BUCKET, getPrivateFileSignedUrl } from '../data/supabaseSync';
import type { ChatMessage, ChatPoll } from '../data/projectStore';
import { formatFullArabicDateTime } from '../utils/formatArabic';

function usePrivateUrl(bucket: string, path: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    void getPrivateFileSignedUrl(bucket, path, 3600)
      .then((next) => {
        if (!cancelled) setUrl(next);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [bucket, path]);
  return url;
}

function formatFileSize(size: number | undefined): string {
  if (size == null) return '';
  if (size < 1024) return `${size} بايت`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} كيلوبايت`;
  return `${(size / (1024 * 1024)).toFixed(1)} ميجابايت`;
}

interface MessageBodyProps {
  message: ChatMessage;
  poll?: ChatPoll;
  isMine: boolean;
  pollVotes: string[];
  totalVoters: number;
  onVote: (optionId: string) => void;
  onClosePoll: () => void;
  canClosePoll: boolean;
}

function MessageBody({
  message,
  poll,
  isMine,
  pollVotes,
  totalVoters,
  onVote,
  onClosePoll,
  canClosePoll,
}: MessageBodyProps) {
  const attachmentUrl = usePrivateUrl(CHAT_ATTACHMENTS_BUCKET, message.attachmentPath);

  if (message.messageType === 'file') {
    const mime = (message.attachmentMime || '').toLowerCase();
    const name = (message.attachmentName || '').toLowerCase();
    const isImage = mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
    const isPdf = mime === 'application/pdf' || name.endsWith('.pdf');
    const isVideo = mime.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(name);
    const isText = mime.startsWith('text/') || /\.(txt|csv|json)$/i.test(name);
    const meta = (
      <div className="flex items-center justify-between gap-2 text-[11px] opacity-85">
        <span className="truncate">{message.attachmentName || 'مرفق'}</span>
        {message.attachmentSize != null && (
          <span className="tabular-nums shrink-0 opacity-75">{formatFileSize(message.attachmentSize)}</span>
        )}
      </div>
    );
    const openLink = attachmentUrl ? (
      <a
        href={attachmentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-[11px] font-bold underline underline-offset-2"
      >
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>فتح في نافذة جديدة</span>
      </a>
    ) : null;
    return (
      <div className="space-y-1.5">
        {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
        {!attachmentUrl ? (
          <p className="text-xs opacity-75">جارٍ تحميل المرفق...</p>
        ) : isImage ? (
          <a href={attachmentUrl} target="_blank" rel="noopener noreferrer" className="block">
            <img
              src={attachmentUrl}
              alt={message.attachmentName || 'صورة مرفقة'}
              className="max-h-64 max-w-full rounded-lg object-contain"
            />
          </a>
        ) : isPdf ? (
          <div className="space-y-1">
            <iframe
              src={attachmentUrl}
              title={message.attachmentName || 'معاينة ملف PDF'}
              className="h-64 w-[min(420px,70vw)] rounded-lg bg-white"
            />
            {openLink}
          </div>
        ) : isVideo ? (
          <video controls src={attachmentUrl} className="max-h-64 max-w-full rounded-lg" />
        ) : isText ? (
          <div className="space-y-1">
            <iframe
              src={attachmentUrl}
              title={message.attachmentName || 'معاينة ملف نصي'}
              className="h-36 w-[min(420px,70vw)] rounded-lg bg-white text-black"
            />
            {openLink}
          </div>
        ) : (
          <div className="space-y-1">
            {openLink}
            {!openLink && <p className="text-xs opacity-75">لا تتوفر معاينة لهذا الملف.</p>}
          </div>
        )}
        {attachmentUrl && meta}
      </div>
    );
  }

  if (message.messageType === 'audio') {
    return (
      <div className="space-y-1.5">
        {message.text && <p className="text-sm leading-relaxed">{message.text}</p>}
        {attachmentUrl ? (
          <audio controls src={attachmentUrl} className="h-9 w-56 max-w-full" />
        ) : (
          <p className="text-xs opacity-75">جارٍ تحميل التسجيل...</p>
        )}
        {message.audioDurationSec != null && (
          <p className="text-[10px] opacity-75">المدة: {message.audioDurationSec} ثانية</p>
        )}
      </div>
    );
  }

  if (message.messageType === 'poll' && poll) {
    return (
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-extrabold leading-relaxed">
          <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{poll.question}</span>
        </p>
        <div className="space-y-1.5">
          {poll.options.map((opt) => {
            const votes = pollVotes.filter((v) => v === opt.id);
            const count = votes.length;
            const percent = totalVoters > 0 ? Math.round((count / totalVoters) * 100) : 0;
            const selected = votes.length > 0;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={poll.isClosed}
                onClick={() => onVote(opt.id)}
                className={`relative w-full overflow-hidden rounded-lg border px-3 py-1.5 text-right text-xs font-bold transition-colors disabled:cursor-not-allowed ${
                  selected
                    ? isMine
                      ? 'border-white/70 bg-white/25 text-white'
                      : 'border-[#1F5FAE] bg-[#1F5FAE]/10 text-[#1F5FAE] dark:text-[#60A5FA]'
                    : isMine
                    ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                    : 'border-[#DDE4EF] bg-[#F3F6FB] text-[#14233A] hover:border-[#1F5FAE] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-100'
                }`}
              >
                <span
                  className="absolute inset-y-0 right-0 bg-[#1F5FAE]/15 dark:bg-[#60A5FA]/20"
                  style={{ width: `${percent}%` }}
                  aria-hidden="true"
                />
                <span className="relative flex items-center justify-between gap-2">
                  <span className="truncate">{opt.text}</span>
                  <span className="tabular-nums shrink-0">{count} ({percent}%)</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] opacity-75">
          {poll.isMultiple ? 'يمكن اختيار أكثر من إجابة' : 'إجابة واحدة'} · إجمالي المصوّتين: {totalVoters}
          {poll.isClosed ? ' · مغلق' : ''}
        </p>
        {canClosePoll && !poll.isClosed && (
          <button
            type="button"
            onClick={onClosePoll}
            className="rounded-md border border-current/30 px-2 py-0.5 text-[10px] font-bold opacity-80 hover:opacity-100"
          >
            إغلاق الاستطلاع
          </button>
        )}
      </div>
    );
  }

  return <p className="text-sm leading-relaxed">{message.text}</p>;
}

interface ChatMessageRowProps {
  message: ChatMessage;
  poll?: ChatPoll;
  isMine: boolean;
  former: boolean;
  senderName: string;
  senderAvatarPath?: string;
  pollVotes: string[];
  totalVoters: number;
  reactions: { emoji: string; count: number; mine: boolean }[];
  canDelete: boolean;
  canEdit: boolean;
  isEditing: boolean;
  editingText: string;
  onChangeEditingText: (v: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  canClosePoll: boolean;
  isPreviewMode: boolean;
  onVote: (optionId: string) => void;
  onClosePoll: () => void;
  onToggleReaction: (emoji: string) => void;
  onRequestDelete: () => void;
}

function ChatMessageRow({
  message,
  poll,
  isMine,
  former,
  senderName,
  senderAvatarPath,
  pollVotes,
  totalVoters,
  reactions,
  canDelete,
  canEdit,
  isEditing,
  editingText,
  onChangeEditingText,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  canClosePoll,
  isPreviewMode,
  onVote,
  onClosePoll,
  onToggleReaction,
  onRequestDelete,
}: ChatMessageRowProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const senderAvatarUrl = usePrivateUrl(AVATARS_BUCKET, senderAvatarPath);
  const bubbleTone = isMine
    ? 'bg-[#1F5FAE] text-white dark:bg-[#005C4B]'
    : 'border border-[#DDE4EF] bg-white text-[#14233A] dark:border-[#313D45] dark:bg-[#202C33] dark:text-slate-100';
  const popoverTone =
    'border border-[#DDE4EF] bg-white shadow-lg dark:border-[#3B4A52] dark:bg-[#2A3942]';

  return (
    <div className={`group relative flex ${isMine ? 'justify-start' : 'justify-end'}`}>
      <div className={`relative max-w-[82%] rounded-xl px-4 py-2.5 shadow-xs ${bubbleTone}`}>
        <p
          className={`mb-1 flex items-center gap-1.5 text-xs font-bold ${
            isMine
              ? 'text-white dark:text-emerald-50'
              : message.senderRole === 'doctor'
              ? 'text-[#1F5FAE] dark:text-[#60A5FA]'
              : 'text-[#A86A00] dark:text-[#FBBF24]'
          }`}
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-extrabold ${
              isMine
                ? 'bg-white/25 text-white'
                : 'bg-[#1F5FAE]/15 text-[#1F5FAE] dark:bg-[#005C4B]/50 dark:text-emerald-100'
            }`}
          >
            {senderAvatarUrl ? (
              <img
                src={senderAvatarUrl}
                alt={`صورة ${senderName}`}
                className="h-full w-full object-cover"
              />
            ) : (
              senderName.charAt(0)
            )}
          </span>
          <span>{senderName}</span>
          {former && (
            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-[#5D6B82] dark:bg-slate-700 dark:text-slate-300">
              عضو سابق
            </span>
          )}
        </p>
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editingText}
              onChange={(e) => onChangeEditingText(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-white/30 bg-white/10 px-2.5 py-2 text-sm text-inherit placeholder:opacity-60 focus:outline-none dark:border-[#3B4A52] dark:bg-[#111B21]"
              aria-label="تعديل الرسالة"
            />
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={onCancelEdit} className="rounded-lg px-2.5 py-1 text-[11px] font-bold opacity-80 hover:opacity-100">إلغاء</button>
              <button type="button" onClick={onSaveEdit} className="rounded-lg bg-black/10 px-2.5 py-1 text-[11px] font-bold hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20">حفظ</button>
            </div>
          </div>
        ) : (
          <MessageBody
            message={message}
            poll={poll}
            isMine={isMine}
            pollVotes={pollVotes}
            totalVoters={totalVoters}
            onVote={onVote}
            onClosePoll={onClosePoll}
            canClosePoll={canClosePoll}
          />
        )}
        <div className={`mt-1 flex items-center justify-between gap-3 ${reactions.length > 0 ? 'mb-1.5' : ''}`}>
          <p
            className={`tabular-nums text-[10px] ${
              isMine ? 'text-blue-100 dark:text-emerald-100/80' : 'text-[#5D6B82] dark:text-slate-400'
            }`}
          >
            {message.timestamp}
            {message.editedAt && <span className="mr-1 opacity-80">(معدّلة)</span>}
          </p>
        </div>

        {/* WhatsApp-style reaction pills attached to the bubble edge */}
        {reactions.length > 0 && (
          <div
            className={`absolute -bottom-3 z-10 flex items-center gap-0.5 rounded-full border border-[#DDE4EF] bg-white px-1.5 py-0.5 shadow-xs dark:border-[#313D45] dark:bg-[#2A3942] ${
              isMine ? 'left-2' : 'right-2'
            }`}
          >
            {reactions.map((entry) => (
              <button
                key={entry.emoji}
                type="button"
                disabled={isPreviewMode}
                onClick={() => onToggleReaction(entry.emoji)}
                title={`تفاعل ${entry.emoji}`}
                className={`inline-flex items-center gap-0.5 rounded-full px-1 text-[11px] transition-colors disabled:cursor-default ${
                  entry.mine ? 'bg-[#1F5FAE]/15 dark:bg-[#005C4B]/40' : 'hover:bg-[#1F5FAE]/10'
                }`}
              >
                <span>{entry.emoji}</span>
                {entry.count > 1 && (
                  <span className="tabular-nums font-bold text-[#14233A] dark:text-slate-100">
                    {entry.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* WhatsApp-style hover actions */}
        {!isPreviewMode && (
          <div
            className={`absolute -top-2.5 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 ${
              isMine ? 'left-1' : 'right-1'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setPickerOpen((v) => !v);
                setMenuOpen(false);
              }}
              aria-label="إضافة تفاعل"
              title="إضافة تفاعل"
              className={`rounded-full border border-[#DDE4EF] bg-white p-1 text-[#5D6B82] shadow-xs transition-colors hover:text-[#1F5FAE] dark:border-[#3B4A52] dark:bg-[#2A3942] dark:text-slate-200 dark:hover:text-[#60A5FA] ${popoverTone}`}
            >
              <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {(canDelete || canEdit) && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((v) => !v);
                  setPickerOpen(false);
                }}
                aria-label="خيارات الرسالة"
                title="خيارات الرسالة"
                className={`rounded-full border border-[#DDE4EF] bg-white p-1 text-[#5D6B82] shadow-xs transition-colors hover:text-[#C8372D] dark:border-[#3B4A52] dark:bg-[#2A3942] dark:text-slate-200 dark:hover:text-red-300 ${popoverTone}`}
              >
                <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {(pickerOpen || menuOpen) && (
          <div className="fixed inset-0 z-10" onClick={() => { setPickerOpen(false); setMenuOpen(false); }} />
        )}

        {pickerOpen && (
          <div
            className={`absolute top-1 z-20 flex items-center gap-0.5 rounded-full px-2 py-1 ${popoverTone} ${
              isMine ? 'left-0' : 'right-0'
            }`}
          >
            {CHAT_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onToggleReaction(emoji);
                  setPickerOpen(false);
                }}
                aria-label={`تفاعل ${emoji}`}
                className="rounded-full px-1 py-0.5 text-base transition-transform hover:scale-125"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {menuOpen && (canDelete || canEdit) && (
          <div
            className={`absolute top-1 z-20 w-44 overflow-hidden rounded-xl py-1 ${popoverTone} ${
              isMine ? 'left-0' : 'right-0'
            }`}
          >
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onStartEdit();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-bold text-[#14233A] transition-colors hover:bg-[#F3F6FB] dark:text-slate-100 dark:hover:bg-[#374248]"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>تعديل الرسالة</span>
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestDelete();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-bold text-[#C8372D] transition-colors hover:bg-[#C8372D]/10 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>حذف الرسالة</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatPage() {
  const {
    state,
    effectiveUser,
    activeTeamId,
    setActiveTeamId,
    can,
    isPreviewMode,
    showToast,
    sendChatMessage,
    sendChatAttachment,
    deleteChatMessage,
    editChatMessage,
    toggleChatReaction,
    createChatPoll,
    voteChatPoll,
    closeChatPoll,
    updateTeamChatImage,
    addChatMember,
    removeChatMember,
  } = useStore();

  const [messageInput, setMessageInput] = useState('');
  const [codeQuery, setCodeQuery] = useState('');
  const [addCodeInput, setAddCodeInput] = useState('');
  const [removeTarget, setRemoveTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [showPollForm, setShowPollForm] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollMultiple, setPollMultiple] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [busyUpload, setBusyUpload] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const groupImageInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  const canUseChat = can('chat.use');
  const canManageMembers = can('chat.manage_members');
  const activeConversationId = activeTeamId;
  const setActiveConversationId = setActiveTeamId;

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

  const groupImageUrl = usePrivateUrl(AVATARS_BUCKET, activeTeam?.chatImagePath);
  const canChangeGroupImage = Boolean(
    activeTeam && effectiveUser && canManageTeamChatImage(state, effectiveUser, activeTeam.id)
  );
  const isGroupFull = chatMemberIds.length >= MAX_GROUP_MEMBERS;

  const pollByMessageId = useMemo(() => {
    const map = new Map<string, ChatPoll>();
    for (const p of state.chatPolls ?? []) map.set(p.messageId, p);
    return map;
  }, [state.chatPolls]);

  const votesByPollId = useMemo(() => {
    const map = new Map<string, { optionId: string; userId: string }[]>();
    for (const v of state.chatPollVotes ?? []) {
      const list = map.get(v.pollId) ?? [];
      list.push({ optionId: v.optionId, userId: v.userId });
      map.set(v.pollId, list);
    }
    return map;
  }, [state.chatPollVotes]);

  const reactionsByMessageId = useMemo(() => {
    const map = new Map<string, { emoji: string; count: number; mine: boolean }[]>();
    for (const r of state.chatReactions ?? []) {
      const list = map.get(r.messageId) ?? [];
      const entry = list.find((x) => x.emoji === r.emoji);
      if (entry) {
        entry.count += 1;
        if (r.userId === effectiveUser?.id) entry.mine = true;
      } else {
        list.push({ emoji: r.emoji, count: 1, mine: r.userId === effectiveUser?.id });
      }
      map.set(r.messageId, list);
    }
    return map;
  }, [state.chatReactions, effectiveUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [teamMessages.length, activeConversationId]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (!effectiveUser || !canUseChat) return null;

  const doc1Name = state.users.find((u) => u.id === activeTeam?.doctorId)?.name;
  const doc2Name = activeTeam?.secondDoctorId
    ? state.users.find((u) => u.id === activeTeam.secondDoctorId)?.name
    : undefined;
  const doctorName = [doc1Name, doc2Name].filter(Boolean).join(' و ') || 'غير معيّن';
  const leaderName = state.users.find((u) => u.id === activeTeam?.leaderId)?.name ?? 'غير معيّن';

  const stopRecording = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    const rec = recorderRef.current;
    recorderRef.current = null;
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    if (rec && rec.state !== 'inactive') rec.stop();
  };

  const handleToggleRecording = async () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    if (!activeTeam || isPreviewMode) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast('error', 'التسجيل الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : undefined;
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: BlobPart[] = [];
      const startedAt = Date.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;
        const file = new File([blob], `voice-${Date.now()}.webm`, {
          type: blob.type || 'audio/webm',
        });
        void sendChatAttachment({
          file,
          isAudio: true,
          audioDurationSec: durationSec,
          teamId: activeTeam.id,
        });
      };
      recorderRef.current = recorder;
      mediaStreamRef.current = stream;
      setRecordingSeconds(0);
      setIsRecording(true);
      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds(Math.round((Date.now() - startedAt) / 1000));
      }, 500);
    } catch {
      showToast('error', 'تعذر الوصول للميكروفون. تأكد من السماح باستخدامه.');
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeTeam) return;
    setBusyUpload(true);
    try {
      await sendChatAttachment({ file, teamId: activeTeam.id });
    } finally {
      setBusyUpload(false);
    }
  };

  const handleGroupImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeTeam) return;
    setBusyUpload(true);
    try {
      await updateTeamChatImage(activeTeam.id, file);
    } finally {
      setBusyUpload(false);
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isPreviewMode || !messageInput.trim() || !activeTeam) return;
    const res = sendChatMessage(messageInput, activeTeam.id);
    if (res.ok) setMessageInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam) return;
    const res = createChatPoll({
      question: pollQuestion,
      options: pollOptions,
      isMultiple: pollMultiple,
      teamId: activeTeam.id,
    });
    if (res.ok) {
      setShowPollForm(false);
      setPollQuestion('');
      setPollOptions(['', '']);
      setPollMultiple(false);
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
      {supervisedTeams.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE4EF] bg-white px-4 py-3 shadow-xs dark:border-[#313D45] dark:bg-[#202C33]">
          <span className="text-xs font-bold text-[#5D6B82] dark:text-slate-300">
            اختر المحادثة:
          </span>
          <select
            aria-label="اختيار محادثة"
            value={activeConversationId}
            onChange={(e) => setActiveConversationId(e.target.value)}
            className="rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-3 py-1.5 text-xs font-bold text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
        <section
          aria-label="المحادثة الجماعية"
          className="flex h-[calc(100vh-13.5rem)] min-h-[480px] max-h-[680px] flex-col overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs lg:col-span-8 dark:border-[#313D45] dark:bg-[#202C33]"
        >
          {/* Chat Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE4EF] px-5 py-3.5 dark:border-[#313D45]">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1F5FAE] text-xs font-extrabold text-white">
                {groupImageUrl ? (
                  <img src={groupImageUrl} alt="صورة الجروب" className="h-full w-full object-cover" />
                ) : (
                  'GP'
                )}
              </div>
              {canChangeGroupImage && (
                <div className="flex items-center gap-1">
                  <input
                    ref={groupImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleGroupImagePick}
                  />
                  <button
                    type="button"
                    disabled={isPreviewMode || busyUpload}
                    onClick={() => groupImageInputRef.current?.click()}
                    aria-label="تغيير صورة الجروب"
                    title="تغيير صورة الجروب"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1F5FAE]/10 px-2 py-1.5 text-[11px] font-bold text-[#1F5FAE] hover:bg-[#1F5FAE]/20 disabled:opacity-50 dark:text-[#60A5FA]"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>صورة الجروب</span>
                  </button>
                  {activeTeam?.chatImagePath && (
                    <button
                      type="button"
                      disabled={isPreviewMode || busyUpload}
                      onClick={() => void updateTeamChatImage(activeTeam.id, null)}
                      aria-label="إزالة صورة الجروب"
                      title="إزالة صورة الجروب"
                      className="rounded-lg p-1.5 text-[#C8372D] hover:bg-[#C8372D]/10 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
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

          {nextMeeting && (
            <div className="flex items-center justify-between gap-3 border-b border-[#DDE4EF] bg-[#F3F6FB] px-5 py-2.5 text-xs dark:border-[#313D45] dark:bg-[#2A3942]">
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
            className="flex-1 space-y-4 overflow-y-auto bg-[#F3F6FB]/50 p-5 dark:bg-[#111B21]/60"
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
                const poll = pollByMessageId.get(msg.id);
                const pollVotes = votesByPollId.get(poll?.id ?? '') ?? [];
                const totalVoters = new Set(pollVotes.map((v) => v.userId)).size;
                const myVotes = pollVotes
                  .filter((v) => v.userId === effectiveUser.id)
                  .map((v) => v.optionId);
                const reactions = reactionsByMessageId.get(msg.id) ?? [];
                const canDelete = canDeleteChatMessage(state, effectiveUser, msg);
                const canClose =
                  Boolean(poll) &&
                  !poll!.isClosed &&
                  (poll!.createdBy === effectiveUser.id ||
                    effectiveUser.role === 'admin' ||
                    isProjectDoctor(state, effectiveUser, msg.teamId) ||
                    activeTeam?.leaderId === effectiveUser.id);
                return (
                  <ChatMessageRow
                    key={msg.id}
                    message={msg}
                    poll={poll}
                    isMine={isMine}
                    former={former}
                    senderName={msg.senderName}
                    senderAvatarPath={state.users.find((u) => u.id === msg.senderId)?.avatarPath}
                    pollVotes={myVotes}
                    totalVoters={totalVoters}
                    reactions={reactions}
                    canDelete={canDelete && !isPreviewMode}
                    canEdit={!isPreviewMode && canEditChatMessage(effectiveUser, msg)}
                    isEditing={editingMessageId === msg.id}
                    editingText={editingMessageId === msg.id ? editingText : msg.text}
                    onChangeEditingText={setEditingText}
                    onStartEdit={() => {
                      setEditingMessageId(msg.id);
                      setEditingText(msg.text);
                    }}
                    onCancelEdit={() => {
                      setEditingMessageId(null);
                      setEditingText('');
                    }}
                    onSaveEdit={() => {
                      const r = editChatMessage(msg.id, editingText);
                      if (r.ok) {
                        setEditingMessageId(null);
                        setEditingText('');
                      }
                    }}
                    canClosePoll={canClose}
                    isPreviewMode={isPreviewMode}
                    onVote={(optionId) => {
                      if (poll) voteChatPoll(poll.id, optionId);
                    }}
                    onClosePoll={() => {
                      if (poll) closeChatPoll(poll.id);
                    }}
                    onToggleReaction={(emoji) => toggleChatReaction(msg.id, emoji)}
                    onRequestDelete={() => setDeleteTarget(msg.id)}
                  />
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {showPollForm && (
            <form
              onSubmit={handleCreatePoll}
              className="space-y-2 border-t border-[#DDE4EF] bg-[#F3F6FB] p-3.5 dark:border-[#313D45] dark:bg-[#2A3942]"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#14233A] dark:text-white">استطلاع جديد</p>
                <button
                  type="button"
                  onClick={() => setShowPollForm(false)}
                  aria-label="إلغاء الاستطلاع"
                  className="rounded p-1 text-[#5D6B82] hover:bg-slate-200/60 dark:text-slate-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="اكتب سؤال الاستطلاع..."
                aria-label="سؤال الاستطلاع"
                className="w-full rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#202C33] dark:text-white"
              />
              <div className="space-y-1.5">
                {pollOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))
                      }
                      placeholder={`الخيار ${i + 1}`}
                      aria-label={`الخيار ${i + 1}`}
                      className="min-w-0 flex-1 rounded-xl border border-[#DDE4EF] bg-white px-3 py-1.5 text-xs text-[#14233A] focus:border-[#1F5FAE] focus:outline-none dark:border-[#313D45] dark:bg-[#202C33] dark:text-white"
                    />
                    {pollOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`حذف الخيار ${i + 1}`}
                        className="rounded p-1 text-[#C8372D]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {pollOptions.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DDE4EF] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1F5FAE] dark:border-[#313D45] dark:bg-[#202C33] dark:text-[#60A5FA]"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      <span>خيار</span>
                    </button>
                  )}
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#5D6B82] dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={pollMultiple}
                      onChange={(e) => setPollMultiple(e.target.checked)}
                    />
                    <span>أكثر من إجابة</span>
                  </label>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1F5FAE] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#184c8e]"
                >
                  نشر الاستطلاع
                </button>
              </div>
            </form>
          )}

          {/* Message Input Bar */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#DDE4EF] bg-white p-3.5 dark:border-[#313D45] dark:bg-[#202C33]"
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFilePick}
              aria-label="إرفاق ملف"
            />
            <button
              type="button"
              disabled={isPreviewMode || busyUpload || isRecording}
              onClick={() => fileInputRef.current?.click()}
              aria-label="إرفاق ملف"
              title="إرفاق ملف"
              className="rounded-xl p-2 text-[#5D6B82] hover:bg-[#1F5FAE]/10 hover:text-[#1F5FAE] disabled:opacity-50 dark:text-slate-300 dark:hover:text-[#60A5FA]"
            >
              <Paperclip className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={isPreviewMode || busyUpload || !activeTeam}
              onClick={() => void handleToggleRecording()}
              aria-label={isRecording ? 'إيقاف التسجيل وإرساله' : 'تسجيل صوتي'}
              title={isRecording ? 'إيقاف التسجيل وإرساله' : 'تسجيل صوتي'}
              className={`rounded-xl p-2 transition-colors disabled:opacity-50 ${
                isRecording
                  ? 'bg-[#C8372D] text-white'
                  : 'text-[#5D6B82] hover:bg-[#1F5FAE]/10 hover:text-[#1F5FAE] dark:text-slate-300'
              }`}
            >
              {isRecording ? (
                <Square className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              disabled={isPreviewMode || busyUpload || isRecording}
              onClick={() => setShowPollForm((v) => !v)}
              aria-label="إنشاء استطلاع"
              title="إنشاء استطلاع"
              className="rounded-xl p-2 text-[#5D6B82] hover:bg-[#1F5FAE]/10 hover:text-[#1F5FAE] disabled:opacity-50 dark:text-slate-300 dark:hover:text-[#60A5FA]"
            >
              <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
            {isRecording ? (
              <div className="flex flex-1 items-center gap-2 rounded-xl bg-[#C8372D]/10 px-4 py-2.5 text-xs font-bold text-[#C8372D] dark:bg-red-950/50 dark:text-red-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#C8372D]" />
                <span className="tabular-nums">جارٍ التسجيل... {recordingSeconds} ث</span>
                <span className="text-[11px] font-normal">اضغط إيقاف للإرسال</span>
              </div>
            ) : (
              <input
                type="text"
                disabled={isPreviewMode || busyUpload}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isPreviewMode
                    ? 'وضع المعاينة للقراءة فقط — الإرسال معطّل'
                    : 'اكتب رسالتك هنا... (اضغط Enter للإرسال)'
                }
                aria-label="كتابة رسالة في المحادثة الجماعية"
                className="flex-1 rounded-xl border border-[#DDE4EF] bg-[#F3F6FB] px-4 py-2.5 text-sm text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:bg-white focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white dark:focus:bg-[#2A3942]"
              />
            )}
            <button
              type="submit"
              disabled={isPreviewMode || busyUpload || isRecording || !messageInput.trim()}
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
          className="flex h-[calc(100vh-13.5rem)] min-h-[480px] max-h-[680px] flex-col overflow-hidden rounded-xl border border-[#DDE4EF] bg-white shadow-xs lg:col-span-4 dark:border-[#313D45] dark:bg-[#202C33]"
        >
          <div className="flex items-center justify-between border-b border-[#DDE4EF] px-4 py-3.5 dark:border-[#313D45]">
            <h2 className="text-sm font-extrabold text-[#14233A] dark:text-white">
              {canManageMembers ? 'إدارة أعضاء المجموعة' : 'أعضاء المجموعة'}
            </h2>
            <span className="tabular-nums rounded-full bg-[#F5A623]/15 px-2.5 py-0.5 text-xs font-bold text-[#A86A00] dark:bg-[#F5A623]/20 dark:text-[#FBBF24]">
              {chatMemberIds.length}/{MAX_GROUP_MEMBERS}
            </span>
          </div>

          <div className="space-y-2.5 border-b border-[#DDE4EF] p-4 dark:border-[#313D45]">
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
                className="w-full rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/70 py-2 pr-9 pl-3 text-xs text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:bg-white focus:outline-none dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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
                  className="min-w-0 flex-1 rounded-xl border border-[#DDE4EF] bg-white px-3 py-2 text-xs text-[#14233A] placeholder:text-[#5D6B82]/70 focus:border-[#1F5FAE] focus:outline-none disabled:opacity-60 dark:border-[#313D45] dark:bg-[#2A3942] dark:text-white"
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

          {supervisedTeams.length > 1 && (
            <div className="space-y-3 p-4">
              <p className="mb-2 text-xs font-bold text-[#5D6B82] dark:text-slate-400">
                المحادثات المتاحة
              </p>
              <ul className="space-y-1">
                {conversations.map((conv) => (
                  <li
                    key={conv.id}
                    className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 px-3 py-2.5 dark:border-[#313D45] dark:bg-[#2A3942]"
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

          {codeQuery.trim() ? (
            <div className="flex-1 overflow-y-auto p-3">
              <p className="mb-2 px-1 text-[11px] font-bold text-[#5D6B82] dark:text-slate-400">
                نتائج البحث بالكود ({codeSearchResults.length})
              </p>
              {codeSearchResults.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DDE4EF] p-5 text-center text-xs text-[#5D6B82] dark:border-[#313D45] dark:text-slate-400">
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
                        className="flex items-center justify-between rounded-xl border border-[#DDE4EF] bg-[#F3F6FB]/50 px-3 py-2.5 dark:border-[#313D45] dark:bg-[#2A3942]"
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
                                ? 'bg-[#C8372D]/12 text-[#C8372D] dark:bg-red-950/60 dark:text-red-300'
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
            <ul className="flex-1 divide-y divide-[#DDE4EF] overflow-y-auto px-4 dark:divide-[#313D45]">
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
                  <li key={member.id} className="flex items-center justify-between gap-2 py-3">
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

          <div className="border-t border-[#DDE4EF] bg-[#F3F6FB]/70 px-4 py-2.5 text-center text-[11px] font-semibold text-[#5D6B82] dark:border-[#313D45] dark:bg-[#2A3942] dark:text-slate-400">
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

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="تأكيد حذف الرسالة"
          message="هل تريد حذف هذه الرسالة من المحادثة؟ لا يمكن التراجع عن الحذف."
          confirmLabel="حذف الرسالة"
          variant="danger"
          onConfirm={() => {
            if (deleteTarget) deleteChatMessage(deleteTarget);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </div>
  );
}
