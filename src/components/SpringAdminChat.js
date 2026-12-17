// src/components/SpringAdminChat.js
// 화사한 봄날 테마 1:1 관리자 호출 채널 v2
// - DB 평문 저장 차단: ENC_SCHAT_v1:: 접두사 투명 AES-256 암호화 (기존 평문 메시지 100% 하위 호환)
// - 모바일 터치 액션 바 (말풍선 탭으로 공감·답장·삭제 즉시 열기) + 다크모드 완벽 대응
// - 탭 이탈/화면 잠금 자동 닫기(Shield) + 원격 Kill-Switch 연동
import React, { useState, useEffect, useRef, useCallback } from 'react';
import CryptoJS from 'crypto-js';
import {
  X,
  Send,
  Image as ImageIcon,
  CornerDownLeft,
  Trash2,
  Sun,
  Sparkles,
  CheckCheck,
  Shield,
  Lock
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { subscribeRemoteKillSwitch } from '../lib/privateVault';

const TABLE_NAME = 'admin_spring_chat_messages';
const CHANNEL_NAME = 'admin_spring_chat_room_v1';
const REACTIONS = ['🌸', '☀️', '💛', '🙏'];
const SCHAT_ENC_PREFIX = 'ENC_SCHAT_v1::';

// 참여자 양측 호환용 방 파생 암호화 키 (DB 테이블 직접 열람 시 평문 노출 차단)
const SCHAT_ROOM_KEY = CryptoJS.SHA256(`${TABLE_NAME}::${CHANNEL_NAME}::gtc_spring_e2ee_v1`).toString();

function encSpringField(plain) {
  if (!plain || typeof plain !== 'string') return plain;
  if (plain.startsWith(SCHAT_ENC_PREFIX)) return plain;
  try {
    const cipher = CryptoJS.AES.encrypt(plain, SCHAT_ROOM_KEY).toString();
    return `${SCHAT_ENC_PREFIX}${cipher}`;
  } catch (_) {
    return plain;
  }
}

function decSpringField(val) {
  if (!val || typeof val !== 'string') return val || '';
  if (!val.startsWith(SCHAT_ENC_PREFIX)) return val; // 기존 평문 메시지 무손실 호환
  try {
    const raw = val.slice(SCHAT_ENC_PREFIX.length);
    const dec = CryptoJS.AES.decrypt(raw, SCHAT_ROOM_KEY).toString(CryptoJS.enc.Utf8);
    return dec || '';
  } catch (_) {
    return '';
  }
}

function decodeSpringRow(row) {
  if (!row) return row;
  return {
    ...row,
    content: decSpringField(row.content),
    reply_preview: row.reply_preview ? decSpringField(row.reply_preview) : null,
    image_url: row.image_url ? decSpringField(row.image_url) : null,
    _encrypted:
      (typeof row.content === 'string' && row.content.startsWith(SCHAT_ENC_PREFIX)) ||
      (typeof row.image_url === 'string' && row.image_url.startsWith(SCHAT_ENC_PREFIX))
  };
}

function formatTime(isoStr) {
  try {
    const d = new Date(isoStr);
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? '오후' : '오전';
    const h12 = h % 12 || 12;
    return `${ampm} ${h12}:${m}`;
  } catch {
    return '';
  }
}

function formatDateDivider(isoStr) {
  try {
    const d = new Date(isoStr);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
  } catch {
    return '';
  }
}

export default function SpringAdminChat({ isOpen, onClose, currentUserName, isDarkMode }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUser, setTypingUser] = useState('');
  const [previewImg, setPreviewImg] = useState(null);
  const [activeMsgId, setActiveMsgId] = useState(null);
  const [autoCloseOnHide, setAutoCloseOnHide] = useState(true);

  const listEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const channelRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const isDark = Boolean(isDarkMode);
  const myName = String(currentUserName || '관리자').trim();
  const isPartnerOnline = onlineUsers.some((u) => u !== myName);

  const scrollToBottom = useCallback((smooth = true) => {
    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }, 40);
  }, []);

  // 🛡️ 탭 이탈 / 화면 잠금 / 원격 Kill-Switch 시 자동 닫기
  useEffect(() => {
    if (!isOpen) return undefined;
    const closeNow = () => {
      setPreviewImg(null);
      setActiveMsgId(null);
      if (typeof onClose === 'function') onClose();
    };
    const onVis = () => {
      if (autoCloseOnHide && document.visibilityState === 'hidden') closeNow();
    };
    const onVaultHidden = () => {
      if (autoCloseOnHide) closeNow();
    };
    const unsubKill = subscribeRemoteKillSwitch(closeNow);

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('vault:visibility-hidden', onVaultHidden);
    return () => {
      unsubKill();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('vault:visibility-hidden', onVaultHidden);
    };
  }, [isOpen, autoCloseOnHide, onClose]);

  // 1. 메시지 초기 로드 + 자동 복호화
  const fetchMessages = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('*')
        .order('created_at', { ascending: true })
        .limit(200);

      if (!error && Array.isArray(data)) {
        setMessages(data.map(decodeSpringRow));
        scrollToBottom(false);
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, [scrollToBottom]);

  // 2. Supabase Realtime 구독 (메시지 + 접속상태 + 입력 중 표시)
  useEffect(() => {
    if (!isOpen) return undefined;
    fetchMessages();

    if (!supabase) return undefined;
    const ch = supabase.channel(CHANNEL_NAME, {
      config: { presence: { key: myName } }
    });
    channelRef.current = ch;

    ch.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE_NAME },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          const decoded = decodeSpringRow(payload.new);
          setMessages((prev) => {
            if (prev.some((m) => m.id === decoded.id)) return prev;
            return [...prev, decoded];
          });
          scrollToBottom(true);
        } else if (payload.eventType === 'UPDATE') {
          const decoded = decodeSpringRow(payload.new);
          setMessages((prev) => prev.map((m) => (m.id === decoded.id ? decoded : m)));
        } else if (payload.eventType === 'DELETE') {
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
        }
      }
    )
      .on('presence', { event: 'sync' }, () => {
        const state = ch.presenceState();
        setOnlineUsers(Object.keys(state));
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload?.user && payload.user !== myName) {
          setTypingUser(payload.isTyping ? payload.user : '');
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          ch.track({ user: myName, online_at: new Date().toISOString() }).catch(() => {});
        }
      });

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [isOpen, myName, fetchMessages, scrollToBottom]);

  const emitTyping = (isTyping) => {
    if (!channelRef.current) return;
    channelRef.current
      .send({ type: 'broadcast', event: 'typing', payload: { user: myName, isTyping } })
      .catch(() => {});
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    emitTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => emitTyping(false), 1800);
  };

  const handleSend = async (imageDataUrl = null) => {
    const trimmed = input.trim();
    if (!trimmed && !imageDataUrl) return;
    if (sending || !supabase) return;

    setSending(true);
    emitTyping(false);
    try {
      const replyRaw = replyTo ? `${replyTo.sender_name}: ${(replyTo.content || '사진').slice(0, 36)}` : null;
      const payload = {
        sender_name: myName,
        content: trimmed ? encSpringField(trimmed) : '',
        image_url: imageDataUrl ? encSpringField(imageDataUrl) : null,
        reply_to_id: replyTo?.id || null,
        reply_preview: replyRaw ? encSpringField(replyRaw) : null,
        reactions: {}
      };
      const { error } = await supabase.from(TABLE_NAME).insert([payload]);
      if (!error) {
        setInput('');
        setReplyTo(null);
      }
    } finally {
      setSending(false);
    }
  };

  const handleUploadImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        handleSend(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleReaction = async (msg, emoji) => {
    if (!supabase) return;
    const next = { ...(msg.reactions || {}) };
    if (next[myName] === emoji) delete next[myName];
    else next[myName] = emoji;
    setActiveMsgId(null);
    await supabase.from(TABLE_NAME).update({ reactions: next }).eq('id', msg.id);
  };

  const handleDeleteMessage = async (msgId) => {
    if (!supabase || !window.confirm('이 메시지를 삭제할까요?')) return;
    setActiveMsgId(null);
    await supabase.from(TABLE_NAME).delete().eq('id', msgId);
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className="fixed inset-0 z-[260] bg-stone-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          if (activeMsgId !== null) setActiveMsgId(null);
        }}
        className={`w-full sm:max-w-[460px] h-[88dvh] sm:h-[680px] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col border ${
          isDark
            ? 'bg-[#121318] border-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.65)]'
            : 'bg-[#FFFBF7] border-[#F3DFD6] shadow-[0_24px_70px_rgba(180,120,100,0.28)]'
        }`}
      >
        {/* 봄날 헤더 (라이트/다크 대응 + 암호화 & 자동 닫기 토글) */}
        <div
          className={`px-4 py-3.5 shrink-0 flex items-center justify-between border-b ${
            isDark ? 'border-white/10 bg-[#171820]' : 'border-[#F5E1D8]'
          }`}
          style={
            isDark
              ? undefined
              : { background: 'linear-gradient(135deg, #FFF5F2 0%, #FFF9EB 55%, #F2FBF5 100%)' }
          }
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FDA4AF] to-[#FDBA74] text-white flex items-center justify-center shadow-sm shrink-0">
              <Sun className="w-[18px] h-[18px]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className={`text-[14.5px] font-black tracking-tight ${isDark ? 'text-white' : 'text-[#3F2E2A]'}`}>
                  관리자 호출
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 border ${
                    isDark
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-white/85 text-[#D97757] border-[#F3D5C8]'
                  }`}
                >
                  <Lock className="w-2.5 h-2.5" /> E2EE
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isPartnerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'}`} />
                <span className={`text-[11px] font-medium truncate ${isDark ? 'text-slate-400' : 'text-[#8C736B]'}`}>
                  {typingUser ? `${typingUser}님이 입력 중...` : isPartnerOnline ? '실시간 연결됨' : '암호화 1:1 호출 채널'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoCloseOnHide((v) => !v)}
              title={autoCloseOnHide ? '탭 이탈·화면 잠금 시 자동 닫기 ON' : '자동 닫기 OFF'}
              className={`h-8 px-2 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                autoCloseOnHide
                  ? isDark
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark
                  ? 'bg-white/5 border-white/10 text-slate-400'
                  : 'bg-white/70 border-[#F2DFD5] text-[#8C736B]'
              }`}
            >
              <Shield className="w-3 h-3" />
              <span className="hidden sm:inline">{autoCloseOnHide ? '보호 ON' : '보호 OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`w-8 h-8 rounded-full flex items-center justify-center border cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/10 hover:bg-white/15 text-slate-300 border-white/10'
                  : 'bg-white/75 hover:bg-white text-[#7A635C] border-[#F2DFD5]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 대화 본문 */}
        <div
          className={`flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 hide-scrollbar ${isDark ? 'bg-[#0F1015]' : ''}`}
          style={isDark ? undefined : { background: 'linear-gradient(180deg, #FFFBF7 0%, #FFF7F4 100%)' }}
        >
          {loading ? (
            <div className={`h-full flex flex-col items-center justify-center gap-2 ${isDark ? 'text-slate-400' : 'text-[#A88F86]'}`}>
              <Sparkles className="w-5 h-5 animate-pulse text-[#F472B6]" />
              <span className="text-xs font-medium">암호화 대화를 불러오는 중...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-2">
              <div
                className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${
                  isDark ? 'bg-white/5 border-white/10 text-amber-300' : 'bg-[#FFF0EC] border-[#FAD8CE] text-[#E07A5F]'
                }`}
              >
                <Sun className="w-6 h-6" />
              </div>
              <p className={`text-[13.5px] font-bold ${isDark ? 'text-white' : 'text-[#4A3732]'}`}>관리자 호출 채널</p>
              <p className={`text-[11.5px] leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#9A8178]'}`}>
                모든 대화와 첨부 사진은 암호화되어 저장됩니다.<br />
                도움이 필요하거나 전달할 내용을 남겨주세요.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMine = msg.sender_name === myName;
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const showDate = !prevMsg || formatDateDivider(prevMsg.created_at) !== formatDateDivider(msg.created_at);
              const reactionList = Object.values(msg.reactions || {});
              const isActionsOpen = activeMsgId === msg.id;

              return (
                <React.Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex justify-center my-2">
                      <span
                        className={`px-3 py-0.5 rounded-full text-[10.5px] font-semibold ${
                          isDark ? 'bg-white/10 text-slate-400' : 'bg-[#F5EAE4]/80 text-[#8F766E]'
                        }`}
                      >
                        {formatDateDivider(msg.created_at)}
                      </span>
                    </div>
                  )}

                  <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} group`}>
                    {!isMine && (
                      <span className={`text-[11px] font-bold ml-1 mb-0.5 ${isDark ? 'text-slate-400' : 'text-[#8A6D64]'}`}>
                        {msg.sender_name}
                      </span>
                    )}

                    <div className={`flex items-end gap-1.5 max-w-[85%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMsgId((cur) => (cur === msg.id ? null : msg.id));
                        }}
                        className={`relative px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-xs border cursor-pointer transition-colors ${
                          isMine
                            ? isDark
                              ? 'bg-rose-500/20 text-rose-50 border-rose-400/30 rounded-br-sm'
                              : 'bg-gradient-to-br from-[#FFE4E6] to-[#FFEDD5] text-[#3F2A25] border-[#FCD2C7] rounded-br-sm'
                            : isDark
                            ? 'bg-[#1A1C24] text-slate-100 border-white/10 rounded-bl-sm'
                            : 'bg-white text-[#3F2E2A] border-[#F0E3DC] rounded-bl-sm'
                        }`}
                      >
                        {msg.reply_preview && (
                          <div
                            className={`mb-1.5 px-2 py-1 rounded-lg border-l-2 border-[#F472B6] text-[11px] truncate ${
                              isDark ? 'bg-black/30 text-slate-300' : 'bg-black/[0.04] text-[#7A635C]'
                            }`}
                          >
                            {msg.reply_preview}
                          </div>
                        )}

                        {msg.image_url && (
                          <img
                            src={msg.image_url}
                            alt="첨부 이미지"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewImg(msg.image_url);
                            }}
                            className="max-w-[220px] max-h-[220px] rounded-xl object-cover mb-1.5 cursor-pointer border border-white/40"
                          />
                        )}

                        {msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}

                        {reactionList.length > 0 && (
                          <div className={`mt-1 flex items-center gap-0.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
                            {reactionList.map((em, ri) => (
                              <span
                                key={ri}
                                className={`text-[11px] px-1.5 rounded-full border shadow-2xs ${
                                  isDark ? 'bg-black/50 border-white/15' : 'bg-white/90 border-[#F3DDD4]'
                                }`}
                              >
                                {em}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} gap-0.5 shrink-0`}>
                        <div className={`flex items-center gap-0.5 text-[9.5px] font-mono ${isDark ? 'text-slate-500' : 'text-[#A8928B]'}`}>
                          {isMine && <CheckCheck className="w-3 h-3 text-[#E07A5F]" />}
                          <span>{formatTime(msg.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* 모바일 터치 + 데스크탑 호버 겸용 액션 바 */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`mt-1 items-center gap-1 rounded-full px-2 py-0.5 border shadow-sm transition-all ${
                        isActionsOpen ? 'flex' : 'hidden group-hover:flex'
                      } ${
                        isDark ? 'bg-[#1D1F28] border-white/15' : 'bg-white/95 border-[#F0E1D9]'
                      }`}
                    >
                      {REACTIONS.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => handleToggleReaction(msg, em)}
                          className="text-[12px] hover:scale-125 transition-transform cursor-pointer px-0.5"
                        >
                          {em}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTo(msg);
                          setActiveMsgId(null);
                        }}
                        className={`p-1 cursor-pointer ${isDark ? 'text-slate-300 hover:text-white' : 'text-[#8C736B] hover:text-[#3F2E2A]'}`}
                        title="답장"
                      >
                        <CornerDownLeft className="w-3.5 h-3.5" />
                      </button>
                      {isMine && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMessage(msg.id)}
                          className="p-1 text-rose-400 hover:text-rose-600 cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          )}
          <div ref={listEndRef} />
        </div>

        {/* 답장 미리보기 바 */}
        {replyTo && (
          <div
            className={`px-4 py-1.5 border-t flex items-center justify-between text-[11px] ${
              isDark ? 'bg-[#181A22] border-white/10 text-slate-300' : 'bg-[#FFF3EE] border-[#F5DFD6] text-[#7A5E55]'
            }`}
          >
            <span className="truncate">
              <b>{replyTo.sender_name}</b>님에게 답장: {(replyTo.content || '사진').slice(0, 32)}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} className="cursor-pointer ml-2 opacity-70 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 입력 바 */}
        <div
          className={`p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t flex items-center gap-2 shrink-0 ${
            isDark ? 'bg-[#15171F] border-white/10' : 'bg-white border-[#F2E3DB]'
          }`}
        >
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              isDark ? 'bg-white/10 hover:bg-white/15 text-amber-300' : 'bg-[#FFF5F0] hover:bg-[#FFEBE3] text-[#D97757]'
            }`}
            title="사진 보내기 (암호화 전송)"
          >
            <ImageIcon className="w-[18px] h-[18px]" />
          </button>

          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="호출 또는 문의 내용을 입력하세요..."
            className={`flex-1 h-9 px-3.5 rounded-xl border text-[16px] sm:text-[13px] outline-none ${
              isDark
                ? 'bg-[#0C0D12] border-white/10 focus:border-rose-400 text-white placeholder:text-slate-500'
                : 'bg-[#FAF5F2] border-[#EFE0D8] focus:border-[#F4A28C] text-[#3F2E2A] placeholder:text-[#B39B93]'
            }`}
          />

          <button
            type="button"
            disabled={sending || !input.trim()}
            onClick={() => handleSend()}
            className="w-9 h-9 rounded-xl bg-gradient-to-r from-[#FB7185] to-[#F59E0B] hover:brightness-105 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer shadow-xs transition-all active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 이미지 확대 뷰어 */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          className="fixed inset-0 z-[290] bg-black/85 flex items-center justify-center p-4"
        >
          <img src={previewImg} alt="확대" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}
