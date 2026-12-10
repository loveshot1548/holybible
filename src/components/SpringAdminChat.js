// src/components/SpringAdminChat.js
// 화사한 봄날 테마 1:1 관리자 호출 채널 (Supabase Realtime + Presence + 답장/공감/사진)
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Send, Image as ImageIcon, CornerDownLeft, Trash2, Sun, Sparkles, CheckCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';

const TABLE_NAME = 'admin_spring_chat_messages';
const CHANNEL_NAME = 'admin_spring_chat_room_v1';
const REACTIONS = ['🌸', '☀️', '💛', '🙏'];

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

  const listEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const channelRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const myName = String(currentUserName || '관리자').trim();
  const partnerLabel = '상대방';
  const isPartnerOnline = onlineUsers.some((u) => u !== myName);

  const scrollToBottom = useCallback((smooth = true) => {
    setTimeout(() => {
      listEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }, 40);
  }, []);

  // 1. 메시지 초기 로드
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
        setMessages(data);
        scrollToBottom(false);
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, [scrollToBottom]);

  // 2. Supabase Realtime 구독 (메시지 + 접속상태 + 입력 중 표시)
  useEffect(() => {
    if (!isOpen) return;
    fetchMessages();

    if (!supabase) return;
    const ch = supabase.channel(CHANNEL_NAME, {
      config: { presence: { key: myName } }
    });
    channelRef.current = ch;

    ch.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE_NAME },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
          scrollToBottom(true);
        } else if (payload.eventType === 'UPDATE') {
          setMessages((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new : m)));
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
      const payload = {
        sender_name: myName,
        content: trimmed,
        image_url: imageDataUrl || null,
        reply_to_id: replyTo?.id || null,
        reply_preview: replyTo ? `${replyTo.sender_name}: ${(replyTo.content || '사진').slice(0, 36)}` : null,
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
    await supabase.from(TABLE_NAME).update({ reactions: next }).eq('id', msg.id);
  };

  const handleDeleteMessage = async (msgId) => {
    if (!supabase || !window.confirm('이 메시지를 삭제할까요?')) return;
    await supabase.from(TABLE_NAME).delete().eq('id', msgId);
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[260] bg-stone-900/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[460px] h-[88dvh] sm:h-[680px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(180,120,100,0.28)] border border-[#F3DFD6] flex flex-col bg-[#FFFBF7]"
      >
        {/* 봄날 헤더 */}
        <div
          className="px-4 py-3.5 shrink-0 flex items-center justify-between border-b border-[#F5E1D8]"
          style={{ background: 'linear-gradient(135deg, #FFF5F2 0%, #FFF9EB 55%, #F2FBF5 100%)' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FDA4AF] to-[#FDBA74] text-white flex items-center justify-center shadow-sm">
              <Sun className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-[14.5px] font-black text-[#3F2E2A] tracking-tight">관리자 호출</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-[#D97757] border border-[#F3D5C8]">
                  1:1 문의
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${isPartnerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-stone-300'}`} />
                <span className="text-[11px] font-medium text-[#8C736B]">
                  {typingUser ? `${typingUser}님이 입력 중...` : isPartnerOnline ? '실시간 연결됨' : '관리자 1:1 호출 및 문의 채널'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/75 hover:bg-white text-[#7A635C] flex items-center justify-center border border-[#F2DFD5] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 대화 본문 */}
        <div
          className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 hide-scrollbar"
          style={{ background: 'linear-gradient(180deg, #FFFBF7 0%, #FFF7F4 100%)' }}
        >
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[#A88F86]">
              <Sparkles className="w-5 h-5 animate-pulse text-[#F472B6]" />
              <span className="text-xs font-medium">따스한 대화를 불러오는 중...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-2">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF0EC] border border-[#FAD8CE] flex items-center justify-center text-[#E07A5F]">
                <Sun className="w-6 h-6" />
              </div>
              <p className="text-[13.5px] font-bold text-[#4A3732]">관리자 호출 채널</p>
              <p className="text-[11.5px] text-[#9A8178] leading-relaxed">
                도움이 필요하거나 전달할 내용을 남겨주세요.<br />
                확인하는 대로 바로 답변드리겠습니다.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMine = msg.sender_name === myName;
              const prevMsg = idx > 0 ? messages[idx - 1] : null;
              const showDate = !prevMsg || formatDateDivider(prevMsg.created_at) !== formatDateDivider(msg.created_at);
              const reactionList = Object.values(msg.reactions || {});

              return (
                <React.Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex justify-center my-2">
                      <span className="px-3 py-0.5 rounded-full bg-[#F5EAE4]/80 text-[#8F766E] text-[10.5px] font-semibold">
                        {formatDateDivider(msg.created_at)}
                      </span>
                    </div>
                  )}

                  <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} group`}>
                    {!isMine && (
                      <span className="text-[11px] font-bold text-[#8A6D64] ml-1 mb-0.5">{msg.sender_name}</span>
                    )}

                    <div className={`flex items-end gap-1.5 max-w-[84%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div
                        className={`relative px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-xs border ${
                          isMine
                            ? 'bg-gradient-to-br from-[#FFE4E6] to-[#FFEDD5] text-[#3F2A25] border-[#FCD2C7] rounded-br-sm'
                            : 'bg-white text-[#3F2E2A] border-[#F0E3DC] rounded-bl-sm'
                        }`}
                      >
                        {msg.reply_preview && (
                          <div className="mb-1.5 px-2 py-1 rounded-lg bg-black/[0.04] border-l-2 border-[#F472B6] text-[11px] text-[#7A635C] truncate">
                            {msg.reply_preview}
                          </div>
                        )}

                        {msg.image_url && (
                          <img
                            src={msg.image_url}
                            alt="첨부 이미지"
                            onClick={() => setPreviewImg(msg.image_url)}
                            className="max-w-[220px] max-h-[220px] rounded-xl object-cover mb-1.5 cursor-pointer border border-white/60"
                          />
                        )}

                        {msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}

                        {reactionList.length > 0 && (
                          <div className={`mt-1 flex items-center gap-0.5 ${isMine ? 'justify-end' : 'justify-start'}`}>
                            {reactionList.map((em, ri) => (
                              <span key={ri} className="text-[11px] px-1.5 py-0.2 rounded-full bg-white/90 border border-[#F3DDD4] shadow-2xs">
                                {em}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} gap-0.5 shrink-0`}>
                        <div className="hidden group-hover:flex items-center gap-0.5 bg-white/95 border border-[#F0E1D9] rounded-full px-1.5 py-0.5 shadow-sm">
                          {REACTIONS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => handleToggleReaction(msg, em)}
                              className="text-[11px] hover:scale-125 transition-transform cursor-pointer px-0.5"
                            >
                              {em}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setReplyTo(msg)}
                            className="p-0.5 text-[#8C736B] hover:text-[#3F2E2A] cursor-pointer"
                            title="답장"
                          >
                            <CornerDownLeft className="w-3 h-3" />
                          </button>
                          {isMine && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="p-0.5 text-rose-400 hover:text-rose-600 cursor-pointer"
                              title="삭제"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 text-[9.5px] text-[#A8928B] font-mono">
                          {isMine && <CheckCheck className="w-3 h-3 text-[#E07A5F]" />}
                          <span>{formatTime(msg.created_at)}</span>
                        </div>
                      </div>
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
          <div className="px-4 py-1.5 bg-[#FFF3EE] border-t border-[#F5DFD6] flex items-center justify-between text-[11px] text-[#7A5E55]">
            <span className="truncate">
              <b>{replyTo.sender_name}</b>님에게 답장: {(replyTo.content || '사진').slice(0, 32)}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} className="text-[#A88F86] hover:text-[#3F2E2A] cursor-pointer ml-2">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 입력 바 */}
        <div className="p-3 bg-white border-t border-[#F2E3DB] flex items-center gap-2 shrink-0">
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-xl bg-[#FFF5F0] hover:bg-[#FFEBE3] text-[#D97757] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            title="사진 보내기"
          >
            <ImageIcon className="w-4.5 h-4.5" />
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
            className="flex-1 h-9 px-3.5 rounded-xl bg-[#FAF5F2] border border-[#EFE0D8] focus:border-[#F4A28C] text-[13px] text-[#3F2E2A] placeholder:text-[#B39B93] outline-none"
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
          className="fixed inset-0 z-[290] bg-black/80 flex items-center justify-center p-4"
        >
          <img src={previewImg} alt="확대" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}