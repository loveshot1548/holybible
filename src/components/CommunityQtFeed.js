// src/components/CommunityQtFeed.js
// 상용 인스타그램형 공동체 큐티 소통 피드 (다중 사진 캐러셀 · 감성 카드 테마 · 3열 그리드 · 스토리 뷰어 · 댓글/대댓글)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Image as ImageIcon,
  Plus,
  X,
  CornerDownRight,
  Check,
  Sparkles,
  BookOpen,
  Trash2,
  Edit3,
  Grid3X3,
  Rows3,
  Search,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';

// =====================================================================
// 암호화 & V3 인스타그램 피드 직렬화 (기존 DB 스키마 100% 호환)
// =====================================================================
const CHAT_SECRET_KEY = process.env.REACT_APP_CHAT_SECRET || 'tree-secret-key-2026';
const ENC_PREFIX_V2 = 'ENC_GTC_v2::';
const ENC_PREFIX_V1 = 'ENC_GTC_v1::';
const IG_PAYLOAD_PREFIX = 'QT_IG_V2::';

const encryptField = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  try {
    return `${ENC_PREFIX_V2}${CryptoJS.AES.encrypt(plainText, CHAT_SECRET_KEY).toString()}`;
  } catch {
    return plainText;
  }
};

const decryptField = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (cipherText.startsWith(ENC_PREFIX_V2)) {
    try {
      const bytes = CryptoJS.AES.decrypt(cipherText.replace(ENC_PREFIX_V2, ''), CHAT_SECRET_KEY);
      return bytes.toString(CryptoJS.enc.Utf8) || cipherText;
    } catch {
      return cipherText;
    }
  }
  if (cipherText.startsWith(ENC_PREFIX_V1)) {
    try {
      return decodeURIComponent(atob(cipherText.replace(ENC_PREFIX_V1, '')));
    } catch {
      return cipherText;
    }
  }
  return cipherText;
};

const parseIgPostPayload = (rawMeditation) => {
  const dec = decryptField(rawMeditation || '');
  if (dec.startsWith(IG_PAYLOAD_PREFIX)) {
    try {
      const p = JSON.parse(dec.slice(IG_PAYLOAD_PREFIX.length));
      const images = Array.isArray(p.images) ? p.images.filter(Boolean) : p.image ? [p.image] : [];
      return {
        text: p.text || '',
        images,
        category: p.category || 'meditation',
        tags: Array.isArray(p.tags) ? p.tags : [],
        blessing: p.blessing || '',
        cardTheme: p.cardTheme || 'none'
      };
    } catch {
      return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'none' };
    }
  }
  return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'none' };
};

const compressImageToDataUrl = (file, maxWidth = 820, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxWidth) {
        h = Math.round((h * maxWidth) / w);
        w = maxWidth;
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

const CATEGORY_META = {
  pastor: { label: '목사님 권면', color: '#D97706' },
  meditation: { label: '말씀 묵상', color: '#0D9488' },
  question: { label: '질문·고민', color: '#E11D48' },
  apply: { label: '삶의 적용', color: '#2563EB' },
  thanks: { label: '감사·일상', color: '#7C3AED' }
};

// 사진이 없을 때 선택할 수 있는 인스타그램 감성 말씀 카드 테마 6종
const CARD_THEMES = [
  { id: 'none', label: '기본 텍스트', cls: '' },
  { id: 'warm', label: '따뜻한 노을', cls: 'bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#BE123C] text-white' },
  { id: 'forest', label: '푸른 초장', cls: 'bg-gradient-to-br from-[#0D9488] via-[#059669] to-[#065F46] text-white' },
  { id: 'dawn', label: '새벽 하늘', cls: 'bg-gradient-to-br from-[#1E3A8A] via-[#3730A3] to-[#581C87] text-white' },
  { id: 'rose', label: '사랑의 빛', cls: 'bg-gradient-to-br from-[#EC4899] via-[#E11D48] to-[#9F1239] text-white' },
  { id: 'paper', label: '크림 노트', cls: 'bg-gradient-to-br from-[#FEF3C7] via-[#FDE68A] to-[#FCD34D] text-[#451A03]' }
];

export default function CommunityQtFeed({ authUser, isDarkMode, date, onOpenGalaxyPopup }) {
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [replyTarget, setReplyTarget] = useState(null);
  const [carouselIdxMap, setCarouselIdxMap] = useState({});
  const [heartBurstPostId, setHeartBurstPostId] = useState(null);

  const [viewMode, setViewMode] = useState('feed'); // 'feed' | 'grid'
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedAuthorFilter, setSelectedAuthorFilter] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);

  // 스토리 뷰어 상태
  const [storyIndex, setStoryIndex] = useState(null);
  const [storyReplyText, setStoryReplyText] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // 좋아요 & 북마크 로컬 상태
  const [likedIds, setLikedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qt_ig_likes_v1') || '[]'); } catch { return []; }
  });
  const [savedIds, setSavedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qt_ig_saved_v1') || '[]'); } catch { return []; }
  });

  // 글쓰기 / 수정 모달 상태
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const photoInputRef = useRef(null);
  const [form, setForm] = useState({
    category: 'meditation',
    hardPart: '',
    meditationText: '',
    blessing: '',
    tagsInput: '',
    images: [],
    cardTheme: 'none',
    isPastorNotice: false
  });

  const userName = authUser?.name || '성도';
  const userRole = authUser?.role || '목원';
  const isPastor = userRole === '목사' || userRole === '운영자' || userName === '정신동';
  const isDark = Boolean(isDarkMode);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  }, []);

  const todayQtData = useMemo(() => {
    try {
      const daily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      return daily[date] || {};
    } catch {
      return {};
    }
  }, [date]);

  const fetchPostsAndComments = useCallback(async () => {
    if (!supabase) return;
    const { data: pData } = await supabase
      .from('community_qt_posts')
      .select('*')
      .eq('date', date)
      .order('is_pastor_notice', { ascending: false })
      .order('created_at', { ascending: false });

    if (pData) {
      const enriched = pData.map((p) => {
        const parsed = parseIgPostPayload(p.meditation_share);
        return {
          ...p,
          hard_part: decryptField(p.hard_part),
          meditation_text: parsed.text,
          images: parsed.images,
          category: p.is_pastor_notice ? 'pastor' : parsed.category,
          tags: parsed.tags,
          blessing: parsed.blessing,
          cardTheme: parsed.cardTheme || 'none'
        };
      });
      setPosts(enriched);

      const postIds = pData.map((p) => p.id);
      if (postIds.length > 0) {
        const { data: cData } = await supabase
          .from('community_qt_comments')
          .select('*')
          .in('post_id', postIds)
          .order('created_at', { ascending: true });

        if (cData) {
          const map = {};
          cData.forEach((c) => {
            if (!map[c.post_id]) map[c.post_id] = [];
            map[c.post_id].push({ ...c, content: decryptField(c.content) });
          });
          setComments(map);
        }
      }
    }
  }, [date]);

  useEffect(() => {
    fetchPostsAndComments();
    if (!supabase) return;
    let mounted = true;
    const ch = supabase
      .channel(`qt_ig_feed_${date}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_qt_posts' }, () => mounted && fetchPostsAndComments())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_qt_comments' }, () => mounted && fetchPostsAndComments())
      .subscribe();
    return () => {
      mounted = false;
      supabase.removeChannel(ch);
    };
  }, [date, fetchPostsAndComments]);

  const openComposeModal = (asPastor = false) => {
    setEditingPostId(null);
    setForm({
      category: asPastor ? 'pastor' : 'meditation',
      hardPart: '',
      meditationText: asPastor ? '' : (todayQtData.qtMeditation || todayQtData.qtGraceLine || ''),
      blessing: '',
      tagsInput: '',
      images: [],
      cardTheme: 'none',
      isPastorNotice: asPastor
    });
    setShowWriteModal(true);
  };

  const handlePhotoSelect = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - form.images.length);
    if (files.length === 0) return;
    try {
      const compressedList = await Promise.all(files.map((f) => compressImageToDataUrl(f)));
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...compressedList].slice(0, 4),
        cardTheme: 'none'
      }));
    } catch {
      showToast('사진을 불러올 수 없습니다.');
    }
    e.target.value = '';
  };

  const handlePublishPost = async () => {
    const isWritingAsPastor = isPastor && form.isPastorNotice;
    if (!form.meditationText.trim() && !form.hardPart.trim() && form.images.length === 0) {
      return showToast('묵상 내용이나 사진을 추가해주세요.');
    }

    const tags = form.tagsInput
      .split(/[\s,#]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    const packedMeditation =
      IG_PAYLOAD_PREFIX +
      JSON.stringify({
        text: form.meditationText.trim(),
        images: form.images,
        category: isWritingAsPastor ? 'pastor' : form.category,
        tags,
        blessing: isWritingAsPastor ? form.blessing.trim() : '',
        cardTheme: form.images.length > 0 ? 'none' : form.cardTheme
      });

    const payload = {
      date,
      author_name: userName,
      author_role: userRole,
      qt_title: todayQtData.qtTitle || '오늘의 묵상',
      qt_reference: todayQtData.qtReference || date,
      app_question: todayQtData.qtAppQuestion || '',
      hard_part: encryptField(form.hardPart.trim()),
      meditation_share: encryptField(packedMeditation),
      pastor_guide: isWritingAsPastor ? encryptField(form.meditationText.trim()) : null,
      is_pastor_notice: isWritingAsPastor
    };

    if (supabase) {
      if (editingPostId) {
        const { error } = await supabase.from('community_qt_posts').update(payload).eq('id', editingPostId);
        if (error) return showToast('수정 실패: ' + error.message);
        showToast('피드가 수정되었습니다.');
      } else {
        const { error } = await supabase.from('community_qt_posts').insert([payload]);
        if (error) return showToast('등록 실패: ' + error.message);
        showToast('오늘의 큐티 피드가 등록되었습니다.');
      }
    }

    setEditingPostId(null);
    setShowWriteModal(false);
    fetchPostsAndComments();
  };

  const handleToggleLike = async (post, fromDoubleTap = false) => {
    const alreadyLiked = likedIds.includes(post.id);
    if (fromDoubleTap) {
      setHeartBurstPostId(post.id);
      setTimeout(() => setHeartBurstPostId(null), 650);
      if (alreadyLiked) return;
    }

    const nextLiked = alreadyLiked ? likedIds.filter((id) => id !== post.id) : [...likedIds, post.id];
    setLikedIds(nextLiked);
    try { localStorage.setItem('qt_ig_likes_v1', JSON.stringify(nextLiked)); } catch {}

    const nextCount = Math.max(0, (post.likes_count || 0) + (alreadyLiked ? -1 : 1));
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, likes_count: nextCount } : p)));

    if (supabase) {
      await supabase.from('community_qt_posts').update({ likes_count: nextCount }).eq('id', post.id);
    }
  };

  const handleToggleSave = (postId) => {
    const alreadySaved = savedIds.includes(postId);
    const next = alreadySaved ? savedIds.filter((id) => id !== postId) : [...savedIds, postId];
    setSavedIds(next);
    try { localStorage.setItem('qt_ig_saved_v1', JSON.stringify(next)); } catch {}
    showToast(alreadySaved ? '저장이 해제되었습니다.' : '은혜 피드가 저장함에 담겼습니다.');
  };

  const handleSharePost = (post) => {
    const txt = `[${post.author_name}님의 큐티 나눔 · ${post.qt_reference}]\n${post.hard_part ? `${post.hard_part}\n` : ''}${post.meditation_text}`;
    navigator.clipboard?.writeText?.(txt);
    showToast('나눔 내용이 클립보드에 복사되었습니다.');
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('이 피드를 삭제하시겠습니까?')) return;
    if (supabase) {
      await supabase.from('community_qt_posts').delete().eq('id', postId);
      fetchPostsAndComments();
      showToast('피드가 삭제되었습니다.');
    }
  };

  const handleAddComment = async (postId, parentId = null, customText = null) => {
    const text = customText !== null ? customText : commentInputs[postId];
    if (!text || !text.trim()) return;
    if (supabase) {
      await supabase.from('community_qt_comments').insert([
        {
          post_id: postId,
          parent_id: parentId,
          author_name: userName,
          author_role: userRole,
          content: encryptField(text.trim())
        }
      ]);
      fetchPostsAndComments();
    }
    if (customText === null) {
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setReplyTarget(null);
    } else {
      setStoryReplyText('');
      showToast('스토리에 답글을 보냈습니다.');
    }
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedAuthorFilter && p.author_name !== selectedAuthorFilter) return false;
      if (activeFilter === 'pastor' && !p.is_pastor_notice) return false;
      if (activeFilter === 'photo' && (!p.images || p.images.length === 0)) return false;
      if (activeFilter === 'saved' && !savedIds.includes(p.id)) return false;
      if (!['all', 'pastor', 'photo', 'saved'].includes(activeFilter) && p.category !== activeFilter) return false;
      if (q) {
        const hay = `${p.author_name} ${p.qt_reference} ${p.meditation_text} ${p.hard_part} ${(p.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, activeFilter, selectedAuthorFilter, savedIds, searchQuery]);

  const stories = useMemo(() => {
    const seen = new Set();
    return posts.filter((p) => {
      if (seen.has(p.author_name)) return false;
      seen.add(p.author_name);
      return true;
    });
  }, [posts]);

  const activeStoryPost = storyIndex !== null ? stories[storyIndex] || null : null;

  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';

  return (
    <div style={{ colorScheme: isDark ? 'dark' : 'light' }} className="flex-1 flex flex-col h-full w-full relative overflow-hidden select-none">
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[99999] bg-[#191F28] text-white text-[12.5px] font-bold px-4 py-2 rounded-xl shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-4 h-4 text-[#34D399]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. 인스타그램 상단 액션 & 스토리 헤더 */}
      <div className={`shrink-0 border-b ${borderClass} ${surfaceBg} px-3 sm:px-5 pt-2.5 pb-2.5 space-y-2.5`}>
        <div className="max-w-[640px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[15.5px] font-black tracking-tight bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#D97706] bg-clip-text text-transparent">
              QT GRAM
            </span>
            <span className={`text-[11.5px] font-bold ${textSub}`}>{date}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowSearchBar((v) => !v)}
              className={`p-1.5 rounded-lg border ${borderClass} ${showSearchBar ? 'bg-[#2563EB] text-white' : `${subBg} ${textMain}`} cursor-pointer`}
              title="피드 검색"
            >
              <Search className="w-4 h-4" />
            </button>
            <div className={`flex p-0.5 rounded-lg border ${borderClass} ${subBg}`}>
              <button
                type="button"
                onClick={() => setViewMode('feed')}
                className={`p-1 rounded-md cursor-pointer ${viewMode === 'feed' ? `${surfaceBg} text-[#0D9488]` : textSub}`}
                title="피드 보기"
              >
                <Rows3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1 rounded-md cursor-pointer ${viewMode === 'grid' ? `${surfaceBg} text-[#0D9488]` : textSub}`}
                title="3열 갤러리 보기"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => openComposeModal(false)}
              className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>나눔 쓰기</span>
            </button>
          </div>
        </div>

        {showSearchBar && (
          <div className="max-w-[640px] mx-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="작성자, 말씀 구절, 해시태그, 묵상 내용 검색..."
              className={`w-full h-9 px-3.5 rounded-xl text-[13px] outline-none border ${borderClass} ${subBg} ${textMain} select-text`}
            />
          </div>
        )}

        {/* 스토리 링 바 */}
        <div className="max-w-[640px] mx-auto flex items-center gap-3 overflow-x-auto hide-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => openComposeModal(false)}
            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
          >
            <div className={`w-14 h-14 rounded-full border-2 border-dashed border-[#0D9488] ${subBg} flex items-center justify-center group-hover:scale-105 transition-transform`}>
              <Plus className="w-5 h-5 text-[#0D9488]" />
            </div>
            <span className={`text-[11px] font-bold ${textMain} truncate w-14 text-center`}>내 스토리</span>
          </button>

          {stories.map((st, idx) => {
            const isPastorStory = st.is_pastor_notice;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStoryIndex(idx)}
                className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
              >
                <div
                  className={`p-[2.5px] rounded-full ${
                    isPastorStory
                      ? 'bg-gradient-to-tr from-[#D97706] via-[#F59E0B] to-[#E11D48]'
                      : 'bg-gradient-to-tr from-[#0D9488] via-[#2563EB] to-[#7C3AED]'
                  }`}
                >
                  <div className={`w-[52px] h-[52px] rounded-full ${surfaceBg} p-0.5 flex items-center justify-center overflow-hidden`}>
                    {st.images?.[0] ? (
                      <img src={st.images[0]} alt={st.author_name} className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <span className={`text-[16px] font-bold ${isPastorStory ? 'text-[#D97706]' : 'text-[#0D9488]'}`}>
                        {st.author_name.charAt(0)}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`text-[11px] font-bold truncate w-14 text-center ${isPastorStory ? 'text-[#D97706]' : textSub}`}>
                  {isPastorStory ? '목사님' : st.author_name}
                </span>
              </button>
            );
          })}
        </div>

        {/* 카테고리 필터 칩 */}
        <div className="max-w-[640px] mx-auto flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
          {[
            { id: 'all', label: `전체 (${posts.length})` },
            { id: 'pastor', label: '목사님 권면' },
            { id: 'meditation', label: '말씀 묵상' },
            { id: 'question', label: '질문·고민' },
            { id: 'apply', label: '삶의 적용' },
            { id: 'photo', label: '사진 피드' },
            { id: 'saved', label: `저장함 (${savedIds.length})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setActiveFilter(f.id);
                setSelectedAuthorFilter(null);
              }}
              className={`px-3 py-1 rounded-full text-[11.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                activeFilter === f.id
                  ? f.id === 'pastor'
                    ? 'bg-[#D97706] text-white'
                    : 'bg-[#191F28] text-white dark:bg-white dark:text-[#101216]'
                  : `${subBg} ${textSub}`
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. 메인 피드 / 3열 갤러리 뷰포트 */}
      <div className="flex-1 overflow-y-auto px-2 sm:px-4 pt-3 pb-28 hide-scrollbar">
        <div className="max-w-[640px] mx-auto space-y-4">
          {selectedAuthorFilter && (
            <div className={`px-3.5 py-2 rounded-xl border ${borderClass} ${surfaceBg} flex items-center justify-between text-[12.5px]`}>
              <span className="font-bold">
                <b className="text-[#0D9488]">{selectedAuthorFilter}</b> 님의 큐티 피드 모아보기
              </span>
              <button
                type="button"
                onClick={() => setSelectedAuthorFilter(null)}
                className="text-[11.5px] font-bold text-[#2563EB] cursor-pointer"
              >
                전체 보기
              </button>
            </div>
          )}

          {filteredPosts.length === 0 ? (
            <div className={`${surfaceBg} rounded-2xl border ${borderClass} p-10 text-center space-y-2`}>
              <Sparkles className="w-7 h-7 text-[#0D9488] mx-auto opacity-70" />
              <p className={`text-[14.5px] font-bold ${textMain}`}>아직 등록된 피드가 없습니다.</p>
              <p className={`text-[12.5px] ${textSub}`}>오늘의 묵상이나 큐티 노트 사진을 첫 번째로 나눠보세요.</p>
            </div>
          ) : viewMode === 'grid' ? (
            /* 3열 인스타그램 탐색 그리드 뷰 */
            <div className="grid grid-cols-3 gap-1.5">
              {filteredPosts.map((post) => {
                const themeObj = CARD_THEMES.find((t) => t.id === post.cardTheme);
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      setSelectedAuthorFilter(post.author_name);
                      setViewMode('feed');
                    }}
                    className={`aspect-square rounded-xl overflow-hidden border ${borderClass} relative text-left cursor-pointer group ${
                      !post.images?.[0] && themeObj?.cls ? themeObj.cls : surfaceBg
                    }`}
                  >
                    {post.images?.[0] ? (
                      <img src={post.images[0]} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="p-2.5 h-full flex flex-col justify-between">
                        <span className="text-[10px] font-bold opacity-80 truncate">{post.author_name}</span>
                        <p className="text-[11.5px] font-bold leading-snug line-clamp-4 break-keep">
                          {post.meditation_text || post.hard_part}
                        </p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-white text-[12px] font-bold">
                      <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 fill-current" /> {post.likes_count || 0}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5 fill-current" /> {(comments[post.id] || []).length}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* 세로 인스타그램 피드 뷰 */
            filteredPosts.map((post) => {
              const allComments = comments[post.id] || [];
              const rootComments = allComments.filter((c) => !c.parent_id);
              const isLiked = likedIds.includes(post.id);
              const isSaved = savedIds.includes(post.id);
              const isMyPost = post.author_name === userName;
              const catInfo = CATEGORY_META[post.category] || CATEGORY_META.meditation;
              const imgIdx = carouselIdxMap[post.id] || 0;
              const themeObj = CARD_THEMES.find((t) => t.id === post.cardTheme);

              return (
                <article
                  key={post.id}
                  className={`${surfaceBg} rounded-2xl border overflow-hidden ${
                    post.is_pastor_notice ? 'border-[#D97706]/55 shadow-sm' : borderClass
                  }`}
                >
                  {/* 프로필 헤더 */}
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAuthorFilter(post.author_name)}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[14px] shrink-0 ${
                          post.is_pastor_notice
                            ? 'bg-gradient-to-tr from-[#D97706] to-[#F59E0B] text-white'
                            : 'bg-[#0D9488]/15 text-[#0D9488]'
                        }`}
                      >
                        {post.author_name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold text-[14px] truncate ${textMain}`}>{post.author_name}</span>
                          <span
                            style={{ backgroundColor: `${catInfo.color}18`, color: catInfo.color }}
                            className="px-2 py-0.5 rounded-md text-[10.5px] font-bold shrink-0"
                          >
                            {catInfo.label}
                          </span>
                        </div>
                        <span className={`text-[11.5px] ${textSub} block truncate`}>
                          {post.qt_reference} · {new Date(post.created_at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </button>

                    {isMyPost && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(post.id);
                            setForm({
                              category: post.category,
                              hardPart: post.hard_part || '',
                              meditationText: post.meditation_text || '',
                              blessing: post.blessing || '',
                              tagsInput: (post.tags || []).join(' '),
                              images: post.images || [],
                              cardTheme: post.cardTheme || 'none',
                              isPastorNotice: Boolean(post.is_pastor_notice)
                            });
                            setShowWriteModal(true);
                          }}
                          className={`p-1.5 rounded-lg ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className={`p-1.5 rounded-lg ${subBg} text-rose-500 cursor-pointer`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 다중 사진 캐러셀 또는 감성 말씀 카드 */}
                  {post.images && post.images.length > 0 ? (
                    <div
                      onDoubleClick={() => handleToggleLike(post, true)}
                      className="relative w-full max-h-[440px] bg-black flex items-center justify-center overflow-hidden cursor-pointer"
                    >
                      <img src={post.images[imgIdx]} alt="큐티 피드" className="w-full max-h-[440px] object-contain" />
                      {heartBurstPostId === post.id && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                        </div>
                      )}
                      {post.images.length > 1 && (
                        <>
                          {imgIdx > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCarouselIdxMap((m) => ({ ...m, [post.id]: imgIdx - 1 }));
                              }}
                              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                          )}
                          {imgIdx < post.images.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCarouselIdxMap((m) => ({ ...m, [post.id]: imgIdx + 1 }));
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          )}
                          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
                            {post.images.map((_, i) => (
                              <span
                                key={i}
                                className={`w-1.5 h-1.5 rounded-full ${i === imgIdx ? 'bg-white' : 'bg-white/40'}`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ) : themeObj && themeObj.cls ? (
                    <div
                      onDoubleClick={() => handleToggleLike(post, true)}
                      className={`relative px-6 py-9 min-h-[210px] flex flex-col justify-center items-center text-center space-y-2.5 cursor-pointer ${themeObj.cls}`}
                    >
                      <span className="text-[11px] font-bold opacity-85 px-2.5 py-0.5 rounded-full bg-black/15">
                        {post.qt_reference}
                      </span>
                      <p className="text-[16.5px] font-bold leading-relaxed whitespace-pre-wrap break-keep max-w-[460px]">
                        “{post.meditation_text}”
                      </p>
                      {heartBurstPostId === post.id && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* 본문 콘텐츠 */}
                  <div className="px-4 py-3 space-y-2.5">
                    <div className={`px-3 py-2 rounded-xl ${subBg} flex items-center justify-between gap-2 text-[12px]`}>
                      <span className={`font-bold truncate ${textMain} flex items-center gap-1.5`}>
                        <BookOpen className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                        <span className="truncate">{post.qt_reference} — {post.qt_title}</span>
                      </span>
                      {onOpenGalaxyPopup && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => onOpenGalaxyPopup('arc', post.qt_reference)} className="px-2 py-0.5 rounded bg-[#D97706]/15 text-[#D97706] text-[11px] font-bold cursor-pointer">
                            아크
                          </button>
                          <button type="button" onClick={() => onOpenGalaxyPopup('2d', post.qt_reference)} className="px-2 py-0.5 rounded bg-[#2563EB]/15 text-[#2563EB] text-[11px] font-bold cursor-pointer">
                            은하계
                          </button>
                        </div>
                      )}
                    </div>

                    {post.hard_part && (
                      <div className={`p-3 rounded-xl border-l-3 border-[#D97706] ${subBg} space-y-0.5`}>
                        <span className="text-[11px] font-bold text-[#D97706] block">
                          {post.is_pastor_notice ? '구속사적 본문 해석' : '궁금한 구절 · 질문'}
                        </span>
                        <p className={`text-[13.5px] leading-relaxed whitespace-pre-wrap break-keep ${textMain}`}>{post.hard_part}</p>
                      </div>
                    )}

                    {/* 감성 카드 테마가 아닌 경우 본문 텍스트 출력 */}
                    {post.meditation_text && (!themeObj || !themeObj.cls || post.images?.length > 0) && (
                      <div className="space-y-0.5">
                        {post.is_pastor_notice && <span className="text-[11px] font-bold text-[#0D9488] block">성도를 향한 목양 권면</span>}
                        <p className={`text-[14.5px] leading-[1.75] whitespace-pre-wrap break-keep ${textMain}`}>{post.meditation_text}</p>
                      </div>
                    )}

                    {post.blessing && (
                      <div className="p-3 rounded-xl bg-[#D97706]/10 border border-[#D97706]/25 space-y-0.5">
                        <span className="text-[11px] font-bold text-[#D97706] block">오늘의 축복 기도</span>
                        <p className={`text-[13.5px] leading-relaxed italic ${textMain}`}>{post.blessing}</p>
                      </div>
                    )}

                    {post.tags && post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {post.tags.map((tg, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setSearchQuery(tg);
                              setShowSearchBar(true);
                            }}
                            className="text-[12px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                          >
                            #{tg}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 액션 바 */}
                  <div className={`px-4 py-2.5 border-t ${borderClass} flex items-center justify-between`}>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post)}
                        className={`flex items-center gap-1.5 text-[13px] font-bold cursor-pointer transition-transform active:scale-110 ${
                          isLiked ? 'text-rose-500' : textMain
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
                        <span>{post.likes_count || 0}</span>
                      </button>
                      <span className={`flex items-center gap-1.5 text-[13px] font-bold ${textMain}`}>
                        <MessageCircle className="w-5 h-5" />
                        <span>{allComments.length}</span>
                      </span>
                      <button type="button" onClick={() => handleSharePost(post)} className={`${textMain} hover:text-[#2563EB] cursor-pointer`} title="공유(복사)">
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                    <button type="button" onClick={() => handleToggleSave(post.id)} className={`cursor-pointer ${isSaved ? 'text-[#D97706]' : textSub}`} title="저장">
                      <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* 댓글 & 대댓글 */}
                  <div className={`px-4 pb-3.5 pt-1.5 space-y-2 border-t ${borderClass}`}>
                    {rootComments.map((c) => {
                      const replies = allComments.filter((r) => r.parent_id === c.id);
                      const isPastorComment = c.author_role === '목사' || c.author_role === '운영자' || c.author_name === '정신동';
                      return (
                        <div key={c.id} className="space-y-1.5">
                          <div className={`p-2.5 rounded-xl ${isPastorComment ? 'bg-[#D97706]/10 border border-[#D97706]/25' : subBg} space-y-0.5`}>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[12px] font-bold ${isPastorComment ? 'text-[#D97706]' : textMain}`}>{c.author_name}</span>
                                {isPastorComment && <span className="px-1.5 py-0.5 rounded bg-[#D97706] text-white text-[9.5px] font-bold">목양 권면</span>}
                              </div>
                              <button
                                type="button"
                                onClick={() => setReplyTarget({ postId: post.id, commentId: c.id, authorName: c.author_name })}
                                className="text-[11px] font-bold text-[#0D9488] cursor-pointer"
                              >
                                답글 달기
                              </button>
                            </div>
                            <p className={`text-[13px] leading-relaxed whitespace-pre-wrap ${textMain}`}>{c.content}</p>
                          </div>

                          {replies.map((r) => (
                            <div key={r.id} className={`ml-5 p-2.5 rounded-xl ${subBg} space-y-0.5`}>
                              <div className="flex items-center gap-1 text-[11.5px] font-bold">
                                <CornerDownRight className="w-3 h-3 text-[#0D9488]" />
                                <span className={textMain}>{r.author_name}</span>
                              </div>
                              <p className={`text-[13px] leading-relaxed pl-4 ${textMain}`}>{r.content}</p>
                            </div>
                          ))}
                        </div>
                      );
                    })}

                    {replyTarget && replyTarget.postId === post.id && (
                      <div className={`flex items-center justify-between px-3 py-1 rounded-lg ${subBg} text-[11.5px] ${textSub}`}>
                        <span>@{replyTarget.authorName} 님에게 답글 작성 중</span>
                        <button type="button" onClick={() => setReplyTarget(null)} className="font-bold cursor-pointer">취소</button>
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => setCommentInputs((p) => ({ ...p, [post.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddComment(post.id, replyTarget?.postId === post.id ? replyTarget.commentId : null);
                        }}
                        placeholder={replyTarget?.postId === post.id ? '답글을 입력하세요...' : '따뜻한 은혜와 권면의 댓글 남기기...'}
                        className={`flex-1 h-9 px-3.5 rounded-full text-[13px] outline-none ${subBg} ${textMain} select-text`}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id, replyTarget?.postId === post.id ? replyTarget.commentId : null)}
                        className="px-3.5 h-9 rounded-full bg-[#0D9488] text-white text-[12px] font-bold cursor-pointer shrink-0"
                      >
                        게시
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* 3. 인스타그램 스토리 뷰어 모달 (진행 바 + 좌우 넘기기 + 바로 답글) */}
      {activeStoryPost && (
        <div onClick={() => setStoryIndex(null)} className="fixed inset-0 z-[99999] bg-black/90 flex items-center justify-center p-3">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl overflow-hidden border ${borderClass} ${surfaceBg} ${textMain} shadow-2xl flex flex-col max-h-[88vh]`}
          >
            {/* 상단 스토리 진행 바 */}
            <div className="px-3 pt-2.5 pb-1 flex gap-1 bg-black/80">
              {stories.map((_, i) => (
                <div key={i} className={`h-1 flex-1 rounded-full ${i <= storyIndex ? 'bg-white' : 'bg-white/30'}`} />
              ))}
            </div>

            <div className="px-4 py-2.5 bg-black/80 text-white flex items-center justify-between">
              <div>
                <span className="font-bold text-[14px] block">{activeStoryPost.author_name}</span>
                <span className="text-[11px] opacity-80">{activeStoryPost.qt_reference}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {storyIndex > 0 && (
                  <button type="button" onClick={() => setStoryIndex(storyIndex - 1)} className="p-1 bg-white/15 rounded-full cursor-pointer">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                {storyIndex < stories.length - 1 && (
                  <button type="button" onClick={() => setStoryIndex(storyIndex + 1)} className="p-1 bg-white/15 rounded-full cursor-pointer">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                <button type="button" onClick={() => setStoryIndex(null)} className="p-1 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {activeStoryPost.images?.[0] && (
              <img src={activeStoryPost.images[0]} alt="스토리" className="w-full max-h-64 object-cover bg-black" />
            )}

            <div className="p-4 space-y-2 overflow-y-auto flex-1 hide-scrollbar">
              <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{activeStoryPost.meditation_text || activeStoryPost.hard_part}</p>
              {activeStoryPost.blessing && (
                <p className="text-[13px] text-[#D97706] font-bold pt-2 border-t border-inherit">{activeStoryPost.blessing}</p>
              )}
            </div>

            <div className={`p-3 border-t ${borderClass} flex gap-2`}>
              <input
                type="text"
                value={storyReplyText}
                onChange={(e) => setStoryReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && storyReplyText.trim()) {
                    handleAddComment(activeStoryPost.id, null, storyReplyText);
                  }
                }}
                placeholder={`${activeStoryPost.author_name}님에게 답글 보내기...`}
                className={`flex-1 h-9 px-3 rounded-full text-[13px] outline-none ${subBg} ${textMain} select-text`}
              />
              <button
                type="button"
                onClick={() => storyReplyText.trim() && handleAddComment(activeStoryPost.id, null, storyReplyText)}
                className="px-3.5 h-9 rounded-full bg-[#0D9488] text-white text-[12px] font-bold cursor-pointer"
              >
                전송
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. 피드 작성 / 수정 모달 (일반 나눔 vs 목사님 공식 권면 2단 탭 명확 분리!) */}
      {showWriteModal && (
        <div onClick={() => setShowWriteModal(false)} className="fixed inset-0 z-[99999] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} ${textMain} flex flex-col max-h-[90vh] overflow-hidden`}
          >
            <div className={`px-5 py-3.5 border-b ${borderClass} flex items-center justify-between`}>
              <span className="font-bold text-[16px]">
                {editingPostId ? '피드 수정' : '새 큐티 피드 올리기'}
              </span>
              <button type="button" onClick={() => setShowWriteModal(false)} className={`p-1.5 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5 flex-1 hide-scrollbar">
              {/* ★ 목사님/관리자 전용: 일반 나눔 vs 목사님 공식 권면 명확한 2단 전환 */}
              {isPastor && (
                <div className={`grid grid-cols-2 p-1 rounded-xl ${subBg} border ${borderClass} text-[12.5px] font-bold`}>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, isPastorNotice: false, category: p.category === 'pastor' ? 'meditation' : p.category }))}
                    className={`py-2 rounded-lg cursor-pointer transition-colors ${!form.isPastorNotice ? 'bg-[#0D9488] text-white' : textSub}`}
                  >
                    일반 묵상 나눔
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, isPastorNotice: true, category: 'pastor' }))}
                    className={`py-2 rounded-lg cursor-pointer transition-colors ${form.isPastorNotice ? 'bg-[#D97706] text-white' : textSub}`}
                  >
                    목사님 공식 권면
                  </button>
                </div>
              )}

              {/* 일반 나눔 카테고리 4종 (항상 명확하게 표시) */}
              {!form.isPastorNotice && (
                <div className="flex flex-wrap gap-1.5">
                  {['meditation', 'question', 'apply', 'thanks'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, category: cat }))}
                      className={`px-3 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer ${
                        form.category === cat ? 'bg-[#0D9488] text-white' : `${subBg} ${textSub}`
                      }`}
                    >
                      {CATEGORY_META[cat].label}
                    </button>
                  ))}
                </div>
              )}

              {/* 다중 사진 업로드 (최대 4장) */}
              <input ref={photoInputRef} type="file" accept="image/*" multiple onChange={handlePhotoSelect} className="hidden" />
              <div className="space-y-2">
                {form.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {form.images.map((src, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-black">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, images: p.images.filter((_, idx) => idx !== i) }))}
                          className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {form.images.length < 4 && (
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className={`w-full py-3 rounded-xl border border-dashed ${borderClass} ${subBg} flex items-center justify-center gap-2 text-[12.5px] font-bold ${textSub} hover:text-[#0D9488] cursor-pointer`}
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>사진 첨부하기 ({form.images.length}/4장)</span>
                  </button>
                )}
              </div>

              {/* 사진이 없을 때 선택하는 감성 카드 테마 */}
              {form.images.length === 0 && (
                <div className="space-y-1">
                  <span className={`text-[11.5px] font-bold ${textSub} block`}>감성 말씀 카드 배경 (선택)</span>
                  <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                    {CARD_THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, cardTheme: th.id }))}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer border ${
                          form.cardTheme === th.id ? 'border-[#0D9488] ring-2 ring-[#0D9488]/30' : borderClass
                        } ${th.cls || `${subBg} ${textMain}`}`}
                      >
                        {th.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-[#D97706] block">
                  {form.isPastorNotice ? '구속사적 본문 해석' : '궁금한 구절 · 질문 (선택)'}
                </label>
                <textarea
                  rows={2}
                  value={form.hardPart}
                  onChange={(e) => setForm((p) => ({ ...p, hardPart: e.target.value }))}
                  placeholder={form.isPastorNotice ? '오늘 본문의 핵심 구속사적 해석...' : '함께 나누고 싶은 질문이나 어려운 구절...'}
                  className={`w-full p-3 rounded-xl text-[13.5px] outline-none resize-none ${subBg} ${textMain} select-text`}
                />
              </div>

              <div className="space-y-1">
                <label className="text-[12px] font-bold text-[#0D9488] block">
                  {form.isPastorNotice ? '성도들에게 전하는 목양 권면' : '나의 묵상 나눔 · 삶의 적용'}
                </label>
                <textarea
                  rows={4}
                  value={form.meditationText}
                  onChange={(e) => setForm((p) => ({ ...p, meditationText: e.target.value }))}
                  placeholder="오늘 말씀을 통해 받은 은혜와 결단을 자유롭게 나눠주세요."
                  className={`w-full p-3 rounded-xl text-[14px] leading-relaxed outline-none resize-none ${subBg} ${textMain} select-text`}
                />
              </div>

              {form.isPastorNotice && (
                <div className="space-y-1">
                  <label className="text-[12px] font-bold text-[#D97706] block">오늘의 축복 기도 (선택)</label>
                  <input
                    type="text"
                    value={form.blessing}
                    onChange={(e) => setForm((p) => ({ ...p, blessing: e.target.value }))}
                    placeholder="성도들의 하루를 축복하는 한 줄 기도..."
                    className={`w-full h-10 px-3 rounded-xl text-[13.5px] outline-none ${subBg} ${textMain} select-text`}
                  />
                </div>
              )}

              <input
                type="text"
                value={form.tagsInput}
                onChange={(e) => setForm((p) => ({ ...p, tagsInput: e.target.value }))}
                placeholder="해시태그 입력 (예: 감사 순종 회개 가정)"
                className={`w-full h-10 px-3 rounded-xl text-[13px] outline-none ${subBg} ${textMain} select-text`}
              />

              <button
                type="button"
                onClick={handlePublishPost}
                className={`w-full py-3 rounded-xl font-bold text-[14px] text-white cursor-pointer ${
                  form.isPastorNotice ? 'bg-[#D97706]' : 'bg-[#0D9488]'
                }`}
              >
                {editingPostId ? '피드 수정 완료' : form.isPastorNotice ? '목사님 권면 피드 올리기' : '공동체 피드에 올리기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}