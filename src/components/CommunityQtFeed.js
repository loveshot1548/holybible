// src/components/CommunityQtFeed.js (PART 1 — GTC Gram Pro: Instagram Wordmark · X Quick Filters & Pray Sync · TikTok Fullscreen Card View)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Home,
  Search,
  PlusSquare,
  BookOpen,
  User,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Grid3X3,
  Image as ImageIcon,
  X,
  CornerDownRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit3,
  Hash,
  Compass,
  HandHeart,
  Play
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';

// =====================================================================
// 1. 암호화 & 피드 직렬화 유틸리티 (기존 Supabase 스키마 100% 호환)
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
        cardTheme: p.cardTheme || 'ivory'
      };
    } catch {
      return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'ivory' };
    }
  }
  return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'ivory' };
};

const compressImageToDataUrl = (file, maxWidth = 1080, quality = 0.82) =>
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

const formatRelativeDate = (isoStr, fallbackDate) => {
  if (!isoStr) return fallbackDate || '';
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return fallbackDate || new Date(isoStr).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
};

// 에디토리얼 매거진 톤 6종 (원형 스와치 지원)
const EDITORIAL_THEMES = [
  {
    id: 'ivory',
    label: '아이보리',
    swatch: '#F3EDE0',
    style: { background: 'linear-gradient(150deg, #FCFBF7 0%, #EFE9DC 100%)' },
    text: 'text-[#24211D]',
    sub: 'text-[#7A7165]',
    badge: 'bg-[#24211D]/8 text-[#24211D]',
    border: 'border-[#E5DDD0]'
  },
  {
    id: 'slate',
    label: '옵시디언',
    swatch: '#181A20',
    style: { background: 'linear-gradient(150deg, #22252E 0%, #101216 100%)' },
    text: 'text-[#F8FAFC]',
    sub: 'text-[#94A3B8]',
    badge: 'bg-white/10 text-[#E2E8F0]',
    border: 'border-white/10'
  },
  {
    id: 'forest',
    label: '포레스트',
    swatch: '#1B382F',
    style: { background: 'linear-gradient(150deg, #1E3D33 0%, #10231D 100%)' },
    text: 'text-[#ECFDF5]',
    sub: 'text-[#A7F3D0]',
    badge: 'bg-emerald-300/15 text-[#A7F3D0]',
    border: 'border-emerald-300/15'
  },
  {
    id: 'sand',
    label: '웜 샌드',
    swatch: '#E2D2BF',
    style: { background: 'linear-gradient(150deg, #F1E7DA 0%, #DECDB8 100%)' },
    text: 'text-[#3A2A1E]',
    sub: 'text-[#7A614D]',
    badge: 'bg-[#3A2A1E]/10 text-[#3A2A1E]',
    border: 'border-[#D7C4AD]'
  },
  {
    id: 'midnight',
    label: '미드나잇',
    swatch: '#1A2742',
    style: { background: 'linear-gradient(150deg, #1D2B47 0%, #0F172A 100%)' },
    text: 'text-[#F1F5F9]',
    sub: 'text-[#93C5FD]',
    badge: 'bg-sky-300/15 text-[#BAE6FD]',
    border: 'border-sky-300/15'
  },
  {
    id: 'rose',
    label: '로즈 실크',
    swatch: '#EEDADA',
    style: { background: 'linear-gradient(150deg, #FAF0F0 0%, #ECD7D7 100%)' },
    text: 'text-[#4A1D24]',
    sub: 'text-[#9A5B65]',
    badge: 'bg-[#4A1D24]/10 text-[#4A1D24]',
    border: 'border-[#E2C7C7]'
  }
];

const CATEGORY_LABELS = {
  pastor: '목사님 권면',
  meditation: '말씀 묵상',
  question: '질문·고민',
  apply: '삶의 적용',
  thanks: '감사·일상'
};

export default function CommunityQtFeed({ authUser, isDarkMode, date, onOpenGalaxyPopup }) {
  const [navTab, setNavTab] = useState('feed'); // 'feed' | 'explore' | 'pastor' | 'profile'
  const [feedCategoryFilter, setFeedCategoryFilter] = useState('all'); // X 스타일 퀵 필터
  const [profileTargetUser, setProfileTargetUser] = useState(null);
  const [profileSubTab, setProfileSubTab] = useState('posts'); // 'posts' | 'saved'

  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [expandedCaptions, setExpandedCaptions] = useState({});
  const [carouselIdxMap, setCarouselIdxMap] = useState({});
  const [inlineCommentDrafts, setInlineCommentDrafts] = useState({});
  const [heartBurstId, setHeartBurstId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // 모달 & TikTok 스타일 풀스크린 숏폼 뷰어 상태
  const [activeCommentPost, setActiveCommentPost] = useState(null);
  const [commentInput, setCommentInput] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [storyIndex, setStoryIndex] = useState(null);
  const [storyReply, setStoryReply] = useState('');
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [showProfileEditModal, setShowProfileEditModal] = useState(false);
  const photoInputRef = useRef(null);

  const userName = authUser?.name || '성도';
  const userRole = authUser?.role || '목원';
  const isPastor = userRole === '목사' || userRole === '운영자' || userName === '정신동';
  const isDark = Boolean(isDarkMode);

  const [myBio, setMyBio] = useState(() => {
    try {
      return localStorage.getItem(`qt_ig_bio_${userName}`) || '매일 말씀과 함께 걷는 은혜의 기록';
    } catch {
      return '매일 말씀과 함께 걷는 은혜의 기록';
    }
  });
  const [bioDraft, setBioDraft] = useState(myBio);

  const [likedIds, setLikedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qt_ig_likes_v1') || '[]'); } catch { return []; }
  });
  const [savedIds, setSavedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qt_ig_saved_v1') || '[]'); } catch { return []; }
  });
  const [prayedIds, setPrayedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('qt_ig_prayed_v1') || '[]'); } catch { return []; }
  });

  const [form, setForm] = useState({
    category: 'meditation',
    hardPart: '',
    meditationText: '',
    blessing: '',
    tagsInput: '',
    images: [],
    cardTheme: 'ivory',
    isPastorNotice: false
  });

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2100);
  }, []);

  const todayQtData = useMemo(() => {
    try {
      const daily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      return daily[date] || {};
    } catch {
      return {};
    }
  }, [date]);

  const fetchAllCumulativePosts = useCallback(async () => {
    if (!supabase) return;
    const { data: pData } = await supabase
      .from('community_qt_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(80);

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
          cardTheme: parsed.cardTheme || 'ivory'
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
  }, []);

  useEffect(() => {
    fetchAllCumulativePosts();
    if (!supabase) return;
    let mounted = true;
    const ch = supabase
      .channel('gtc_gram_pro_feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_qt_posts' }, () => mounted && fetchAllCumulativePosts())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_qt_comments' }, () => mounted && fetchAllCumulativePosts())
      .subscribe();
    return () => {
      mounted = false;
      supabase.removeChannel(ch);
    };
  }, [fetchAllCumulativePosts]);

  const openComposeModal = (asPastor = false) => {
    setEditingPostId(null);
    setForm({
      category: asPastor ? 'pastor' : 'meditation',
      hardPart: '',
      meditationText: asPastor ? '' : (todayQtData.qtMeditation || todayQtData.qtGraceLine || ''),
      blessing: '',
      tagsInput: '',
      images: [],
      cardTheme: 'ivory',
      isPastorNotice: asPastor
    });
    setShowWriteModal(true);
  };

  const openUserProfile = (targetName) => {
    setProfileTargetUser(targetName);
    setProfileSubTab('posts');
    setNavTab('profile');
  };

  const handlePhotoSelect = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - form.images.length);
    if (files.length === 0) return;
    try {
      const compressed = await Promise.all(files.map((f) => compressImageToDataUrl(f)));
      setForm((p) => ({ ...p, images: [...p.images, ...compressed].slice(0, 4) }));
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
        cardTheme: form.cardTheme || 'ivory'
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
        showToast('게시물이 수정되었습니다.');
      } else {
        const { error } = await supabase.from('community_qt_posts').insert([payload]);
        if (error) return showToast('등록 실패: ' + error.message);
        showToast('GTC Gram에 게시되었습니다.');
      }
    }

    setEditingPostId(null);
    setShowWriteModal(false);
    setNavTab('feed');
    fetchAllCumulativePosts();
  };

  const handleToggleLike = async (post, fromDoubleTap = false) => {
    const alreadyLiked = likedIds.includes(post.id);
    if (fromDoubleTap) {
      setHeartBurstId(post.id);
      setTimeout(() => setHeartBurstId(null), 650);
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

  // ★ X/커뮤니티 연계: "함께 기도" → 내 개인기도함(globalPrayers)에 원터치 저장
  const handlePrayTogether = (post) => {
    const already = prayedIds.includes(post.id);
    if (!already) {
      try {
        const existing = JSON.parse(
          localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
        );
        const prayerText = `[중보 · ${post.author_name}] ${(post.meditation_text || post.hard_part || '').slice(0, 90)}`;
        const nextList = [
          { id: Date.now(), text: encryptField(prayerText), status: 'praying', purpose: 'church', date },
          ...(Array.isArray(existing) ? existing : [])
        ];
        localStorage.setItem('goodtree_global_prayers', JSON.stringify(nextList));
        localStorage.setItem('globalPrayers', JSON.stringify(nextList));
        window.dispatchEvent(new Event('storage'));
      } catch (_) {}

      const nextPrayed = [...prayedIds, post.id];
      setPrayedIds(nextPrayed);
      try { localStorage.setItem('qt_ig_prayed_v1', JSON.stringify(nextPrayed)); } catch {}
      showToast(`${post.author_name}님의 나눔을 내 기도함에 담았습니다.`);
    } else {
      showToast('이미 함께 기도하기로 담은 나눔입니다.');
    }
  };

  const handleToggleSave = (postId) => {
    const already = savedIds.includes(postId);
    const next = already ? savedIds.filter((id) => id !== postId) : [...savedIds, postId];
    setSavedIds(next);
    try { localStorage.setItem('qt_ig_saved_v1', JSON.stringify(next)); } catch {}
    showToast(already ? '저장이 해제되었습니다.' : '내 프로필 저장함에 보관되었습니다.');
  };

  const handleSharePost = (post) => {
    const txt = `[GTC Gram · ${post.author_name} · ${post.qt_reference}]\n${post.meditation_text || post.hard_part}`;
    navigator.clipboard?.writeText?.(txt);
    showToast('게시물 내용이 복사되었습니다.');
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('이 게시물을 삭제하시겠습니까?')) return;
    if (supabase) {
      await supabase.from('community_qt_posts').delete().eq('id', postId);
      fetchAllCumulativePosts();
      showToast('삭제되었습니다.');
    }
  };

  const handleAddComment = async (postId, parentId = null, textOverride = null) => {
    const text = textOverride !== null ? textOverride : commentInput;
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
      fetchAllCumulativePosts();
    }
    if (textOverride === null) {
      setCommentInput('');
      setReplyTarget(null);
    } else {
      setStoryReply('');
      setInlineCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      showToast('댓글이 등록되었습니다.');
    }
  };

  // 스토리 & 트렌딩 태그 & 필터링
  const stories = useMemo(() => {
    const seen = new Set();
    return posts
      .filter((p) => {
        if (seen.has(p.author_name)) return false;
        seen.add(p.author_name);
        return true;
      })
      .slice(0, 15);
  }, [posts]);

  const trendingTags = useMemo(() => {
    const freq = {};
    posts.forEach((p) => {
      (p.tags || []).forEach((tg) => {
        freq[tg] = (freq[tg] || 0) + 1;
      });
    });
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [posts]);

  const activeStoryPost = storyIndex !== null ? stories[storyIndex] || null : null;

  const visibleFeedPosts = useMemo(() => {
    if (navTab === 'pastor') return posts.filter((p) => p.is_pastor_notice);
    if (feedCategoryFilter === 'all') return posts;
    return posts.filter((p) => p.category === feedCategoryFilter);
  }, [posts, navTab, feedCategoryFilter]);

  const explorePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((p) =>
      `${p.author_name} ${p.qt_reference} ${p.meditation_text} ${p.hard_part} ${(p.tags || []).join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [posts, searchQuery]);

  const activeProfileName = profileTargetUser || userName;
  const isMyProfile = activeProfileName === userName;
  const profilePosts = useMemo(() => posts.filter((p) => p.author_name === activeProfileName), [posts, activeProfileName]);
  const profileSavedPosts = useMemo(() => posts.filter((p) => savedIds.includes(p.id)), [posts, savedIds]);
  const profileTotalLikes = useMemo(() => profilePosts.reduce((sum, p) => sum + (p.likes_count || 0), 0), [profilePosts]);
  const profileUniqueDays = useMemo(() => new Set(profilePosts.map((p) => p.date)).size, [profilePosts]);
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  // 인스타그램 프로 테마 토큰
  const bgPage = isDark ? 'bg-[#090A0D]' : 'bg-[#FAFAFA]';
  const bgCard = isDark ? 'bg-[#111318]' : 'bg-white';
  const bgSub = isDark ? 'bg-[#1B1E26]' : 'bg-[#F3F4F6]';
  const hairline = isDark ? 'border-[#232630]' : 'border-[#EAECEF]';
  const txtMain = isDark ? 'text-[#FAFAFA]' : 'text-[#111827]';
  const txtMuted = isDark ? 'text-[#8E93A0]' : 'text-[#6B7280]';

  // 에디토리얼 말씀 카드 렌더러 (피드 + 글쓰기 실시간 프리뷰 공용)
  const renderEditorialCard = (cardData, isPreview = false) => {
    const themeObj = EDITORIAL_THEMES.find((t) => t.id === cardData.cardTheme) || EDITORIAL_THEMES[0];
    const bodyText = cardData.text || '오늘 말씀을 통해 받은 은혜를 기록해보세요.';
    return (
      <div
        style={themeObj.style}
        className={`relative w-full aspect-[4/3] sm:aspect-[5/4] p-6 sm:p-8 flex flex-col justify-between border-y sm:border ${themeObj.border} ${themeObj.text} overflow-hidden`}
      >
        <div className="flex items-center justify-between gap-2 z-10">
          <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold tracking-wide ${themeObj.badge}`}>
            {CATEGORY_LABELS[cardData.category] || '말씀 묵상'}
          </span>
          <span className={`text-[11.5px] font-semibold tracking-tight ${themeObj.sub}`}>
            {cardData.qt_reference || date}
          </span>
        </div>

        <div className="my-auto py-3 z-10 space-y-1.5">
          <span className="text-[28px] font-serif leading-none block opacity-25 -mb-2">“</span>
          <p
            style={{ fontFamily: "'Noto Serif KR', Georgia, serif" }}
            className={`${isPreview ? 'text-[15.5px]' : 'text-[17.5px] sm:text-[19.5px]'} font-bold leading-[1.68] whitespace-pre-wrap break-keep line-clamp-6 tracking-tight`}
          >
            {bodyText}
          </p>
        </div>

        <div className={`flex items-center justify-between pt-2.5 border-t ${themeObj.border} text-[11px] ${themeObj.sub} z-10`}>
          <span className="truncate font-medium">{cardData.qt_title || 'GTC Gram'}</span>
          <span className="font-bold shrink-0 ml-2">— {cardData.author_name || userName}</span>
        </div>
      </div>
    );
  };

  // 개별 피드 포스트 렌더러
  const renderFeedPost = (post) => {
    const allComments = comments[post.id] || [];
    const isLiked = likedIds.includes(post.id);
    const isSaved = savedIds.includes(post.id);
    const isPrayed = prayedIds.includes(post.id);
    const isMyPost = post.author_name === userName;
    const imgIdx = carouselIdxMap[post.id] || 0;
    const isExpanded = Boolean(expandedCaptions[post.id]);
    const captionText = post.meditation_text || post.hard_part || '';
    const inlineDraft = inlineCommentDrafts[post.id] || '';

    return (
      <article key={post.id} className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} overflow-hidden`}>
        {/* 1) 포스트 헤더 */}
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => openUserProfile(post.author_name)}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <div
              className={`w-9 h-9 rounded-full p-[2px] shrink-0 ${
                post.is_pastor_notice
                  ? 'bg-gradient-to-tr from-[#D97706] via-[#F59E0B] to-[#F43F5E]'
                  : 'bg-gradient-to-tr from-[#F59E0B] via-[#EC4899] to-[#8B5CF6]'
              }`}
            >
              <div className={`w-full h-full rounded-full ${bgCard} flex items-center justify-center text-[13px] font-bold ${txtMain}`}>
                {post.author_name.charAt(0)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`text-[13.5px] font-bold truncate group-hover:underline ${txtMain}`}>{post.author_name}</span>
                {post.is_pastor_notice && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#D97706]/15 text-[#D97706]">목사님</span>
                )}
              </div>
              <span className={`text-[11px] ${txtMuted} block truncate`}>
                {post.qt_reference} · {formatRelativeDate(post.created_at, post.date)}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            {onOpenGalaxyPopup && (
              <button
                type="button"
                onClick={() => onOpenGalaxyPopup('arc', post.qt_reference)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${bgSub} ${txtMuted} hover:${txtMain} cursor-pointer`}
              >
                말씀아크
              </button>
            )}
            {isMyPost && (
              <>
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
                      cardTheme: post.cardTheme || 'ivory',
                      isPastorNotice: Boolean(post.is_pastor_notice)
                    });
                    setShowWriteModal(true);
                  }}
                  className={`p-1.5 rounded-full ${txtMuted} hover:${txtMain} cursor-pointer`}
                  title="수정"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePost(post.id)}
                  className="p-1.5 rounded-full text-rose-500 cursor-pointer"
                  title="삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* 2) 미디어 (사진 캐러셀 or 에디토리얼 말씀 카드) */}
        {post.images && post.images.length > 0 ? (
          <div
            onDoubleClick={() => handleToggleLike(post, true)}
            className="relative w-full aspect-square sm:aspect-[4/3] bg-black flex items-center justify-center overflow-hidden cursor-pointer"
          >
            <img src={post.images[imgIdx]} alt="" className="w-full h-full object-cover" />
            {heartBurstId === post.id && (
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
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {post.images.map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 rounded-full transition-all ${i === imgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/45'}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div onDoubleClick={() => handleToggleLike(post, true)} className="relative cursor-pointer">
            {renderEditorialCard({
              text: captionText,
              category: post.category,
              qt_reference: post.qt_reference,
              qt_title: post.qt_title,
              author_name: post.author_name,
              cardTheme: post.cardTheme
            })}
            {heartBurstId === post.id && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
              </div>
            )}
          </div>
        )}

        {/* 3) 액션 바 (아멘 · 댓글 · 함께 기도 · 공유 · 저장) */}
        <div className="px-4 pt-3 pb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => handleToggleLike(post)}
              className={`flex items-center gap-1.5 cursor-pointer transition-transform active:scale-125 ${
                isLiked ? 'text-[#EF4444]' : txtMain
              }`}
            >
              <Heart className={`w-[22px] h-[22px] stroke-[1.9] ${isLiked ? 'fill-current' : ''}`} />
              <span className="text-[13.5px] font-bold tabular-nums">{post.likes_count || 0}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveCommentPost(post);
                setReplyTarget(null);
              }}
              className={`flex items-center gap-1.5 cursor-pointer ${txtMain}`}
            >
              <MessageCircle className="w-[22px] h-[22px] stroke-[1.9]" />
              <span className="text-[13.5px] font-bold tabular-nums">{allComments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handlePrayTogether(post)}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                isPrayed
                  ? 'bg-[#0D9488]/15 text-[#0D9488]'
                  : `${bgSub} ${txtMuted} hover:text-[#0D9488]`
              }`}
              title="내 개인기도함에 중보기도 담기"
            >
              <HandHeart className="w-3.5 h-3.5" />
              <span>{isPrayed ? '기도 중' : '함께 기도'}</span>
            </button>

            <button type="button" onClick={() => handleSharePost(post)} className={`cursor-pointer ${txtMain}`} title="공유">
              <Send className="w-[19px] h-[19px] stroke-[1.9]" />
            </button>
          </div>

          <button type="button" onClick={() => handleToggleSave(post.id)} className={`cursor-pointer ${isSaved ? txtMain : txtMuted}`} title="저장">
            <Bookmark className={`w-[22px] h-[22px] stroke-[1.9] ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* 4) 캡션 · 해시태그 · 인라인 댓글 */}
        <div className="px-4 pb-3.5 space-y-1.5 text-[13.5px] leading-relaxed">
          {post.hard_part && (
            <div className={`p-2.5 rounded-xl ${bgSub} text-[12.5px] ${txtMuted}`}>
              <span className={`font-bold mr-1.5 ${txtMain}`}>{post.is_pastor_notice ? '본문 해석' : '질문'}</span>
              {post.hard_part}
            </div>
          )}

          {captionText && (
            <div className={txtMain}>
              <button
                type="button"
                onClick={() => openUserProfile(post.author_name)}
                className="font-bold mr-1.5 cursor-pointer hover:underline"
              >
                {post.author_name}
              </button>
              <span className="whitespace-pre-wrap break-keep">
                {!isExpanded && captionText.length > 100 ? `${captionText.slice(0, 100)}...` : captionText}
              </span>
              {captionText.length > 100 && (
                <button
                  type="button"
                  onClick={() => setExpandedCaptions((m) => ({ ...m, [post.id]: !isExpanded }))}
                  className={`ml-1 text-[12.5px] font-medium ${txtMuted} cursor-pointer`}
                >
                  {isExpanded ? '접기' : '더 보기'}
                </button>
              )}
            </div>
          )}

          {post.blessing && <p className={`text-[13px] italic ${txtMuted}`}>“{post.blessing}”</p>}

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {post.tags.map((tg, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setSearchQuery(tg);
                    setNavTab('explore');
                  }}
                  className="text-[12.5px] text-[#3B82F6] font-medium hover:underline cursor-pointer"
                >
                  #{tg}
                </button>
              ))}
            </div>
          )}

          {allComments.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveCommentPost(post)}
              className={`text-[12.5px] ${txtMuted} block pt-0.5 cursor-pointer hover:${txtMain}`}
            >
              댓글 {allComments.length}개 모두 보기
            </button>
          )}

          <div className={`pt-2 mt-2 border-t ${hairline} flex items-center gap-2`}>
            <input
              type="text"
              value={inlineDraft}
              onChange={(e) => setInlineCommentDrafts((p) => ({ ...p, [post.id]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && inlineDraft.trim()) handleAddComment(post.id, null, inlineDraft);
              }}
              placeholder="은혜의 댓글 달기..."
              className={`flex-1 min-w-0 bg-transparent text-[13px] outline-none ${txtMain} placeholder:text-[#9CA3AF] select-text`}
            />
            {inlineDraft.trim() && (
              <button
                type="button"
                onClick={() => handleAddComment(post.id, null, inlineDraft)}
                className="text-[12.5px] font-bold text-[#3B82F6] cursor-pointer shrink-0"
              >
                게시
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div style={{ colorScheme: isDark ? 'dark' : 'light' }} className={`flex-1 flex flex-col lg:flex-row h-full w-full relative overflow-hidden select-none ${bgPage} ${txtMain}`}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Grand+Hotel&display=swap');
        .gtc-gram-logo {
          font-family: 'Grand Hotel', cursive;
          letter-spacing: 0.02em;
        }
      `}</style>

      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[99999] bg-[#18181B] text-white text-[12.5px] font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* [PC/태블릿 좌측] 인스타그램 정석 네비게이션 레일 */}
      {/* ================================================================= */}
      <aside className={`hidden lg:flex flex-col w-[224px] xl:w-[244px] shrink-0 border-r ${hairline} ${bgCard} px-3 py-5 justify-between`}>
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setNavTab('feed')}
            className="px-3 flex items-center gap-2 cursor-pointer text-left"
          >
            <span className="gtc-gram-logo text-[31px] leading-none text-[#111827] dark:text-white">
              GTC Gram
            </span>
          </button>

          <nav className="space-y-1">
            {[
              { id: 'feed', label: '홈 피드', icon: Home },
              { id: 'explore', label: '탐색 · 검색', icon: Compass },
              { id: 'shorts', label: '숏폼 카드', icon: Play },
              { id: 'pastor', label: '목사님 권면', icon: BookOpen },
              { id: 'compose', label: '새 게시물', icon: PlusSquare },
              { id: 'profile', label: '내 프로필', icon: User }
            ].map((item) => {
              const IconC = item.icon;
              const isAct =
                item.id === 'profile' ? navTab === 'profile' && isMyProfile : navTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'compose') openComposeModal(false);
                    else if (item.id === 'shorts') {
                      if (stories.length > 0) setStoryIndex(0);
                      else showToast('표시할 숏폼 카드가 없습니다.');
                    } else if (item.id === 'profile') {
                      setProfileTargetUser(null);
                      setNavTab('profile');
                    } else setNavTab(item.id);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[14px] transition-colors cursor-pointer ${
                    isAct
                      ? `${bgSub} font-bold ${txtMain}`
                      : `font-medium ${txtMuted} hover:${bgSub} hover:${txtMain}`
                  }`}
                >
                  <IconC className={`w-5 h-5 ${isAct ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className={`p-3 rounded-xl border ${hairline} ${bgSub} space-y-1`}>
          <span className="text-[11px] font-bold text-[#0D9488] block">오늘의 본문</span>
          <span className="text-[12.5px] font-bold block truncate">{todayQtData.qtReference || date}</span>
          <span className={`text-[11px] ${txtMuted} block truncate`}>{todayQtData.qtTitle || '매일 말씀과 동행'}</span>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* [모바일 상단] 인스타그램 감성 헤더 (프로필 탭에서는 중복 제거) */}
      {/* ================================================================= */}
      {navTab !== 'profile' && (
        <header className={`lg:hidden shrink-0 h-12 px-4 border-b ${hairline} ${bgCard} flex items-center justify-between z-20`}>
          <button type="button" onClick={() => setNavTab('feed')} className="gtc-gram-logo text-[28px] leading-none cursor-pointer">
            GTC Gram
          </button>
          <div className="flex items-center gap-3.5">
            {stories.length > 0 && (
              <button
                type="button"
                onClick={() => setStoryIndex(0)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${bgSub} ${txtMain} flex items-center gap-1 cursor-pointer`}
              >
                <Play className="w-3 h-3 fill-current" /> 숏폼
              </button>
            )}
            <button type="button" onClick={() => openComposeModal(false)} className="cursor-pointer" title="새 게시물">
              <PlusSquare className="w-[22px] h-[22px] stroke-[1.9]" />
            </button>
          </div>
        </header>
      )}

      {/* ================================================================= */}
      {/* [중앙] 메인 스크롤 뷰포트 */}
      {/* ================================================================= */}
      <div className="flex-1 overflow-y-auto hide-scrollbar pb-20 lg:pb-8">
        {/* TAB 1 & 3: 홈 피드 & 목사님 권면 */}
        {(navTab === 'feed' || navTab === 'pastor') && (
          <div className="max-w-[920px] mx-auto px-0 sm:px-5 pt-0 sm:pt-5 flex items-start justify-center gap-7">
            <div className="w-full max-w-[540px] space-y-0 sm:space-y-4">
              {/* 스토리 바 + X 스타일 카테고리 퀵 필터 */}
              {navTab === 'feed' && (
                <div className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} overflow-hidden`}>
                  <div className="px-3.5 py-3 flex items-center gap-3.5 overflow-x-auto hide-scrollbar">
                    <button
                      type="button"
                      onClick={() => openComposeModal(false)}
                      className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <div className={`w-[58px] h-[58px] rounded-full border ${hairline} ${bgSub} flex items-center justify-center relative`}>
                        <span className={`text-[18px] font-bold ${txtMain}`}>{userName.charAt(0)}</span>
                        <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-[13px] font-bold border-2 border-white dark:border-[#111318]">
                          +
                        </span>
                      </div>
                      <span className={`text-[11px] ${txtMuted} truncate w-16 text-center`}>내 스토리</span>
                    </button>

                    {stories.map((st, idx) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStoryIndex(idx)}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                      >
                        <div
                          className={`p-[2px] rounded-full transition-transform group-hover:scale-105 ${
                            st.is_pastor_notice
                              ? 'bg-gradient-to-tr from-[#D97706] via-[#F59E0B] to-[#F43F5E]'
                              : 'bg-gradient-to-tr from-[#F59E0B] via-[#EC4899] to-[#8B5CF6]'
                          }`}
                        >
                          <div className={`w-[54px] h-[54px] rounded-full ${bgCard} p-[2px] overflow-hidden flex items-center justify-center`}>
                            {st.images?.[0] ? (
                              <img src={st.images[0]} alt="" className="w-full h-full object-cover rounded-full" />
                            ) : (
                              <div className={`w-full h-full rounded-full ${bgSub} flex items-center justify-center text-[15px] font-bold ${txtMain}`}>
                                {st.author_name.charAt(0)}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className={`text-[11px] truncate w-16 text-center ${st.is_pastor_notice ? 'font-bold text-[#D97706]' : txtMuted}`}>
                          {st.is_pastor_notice ? '목사님' : st.author_name}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* X 스타일 퀵 카테고리 필터 */}
                  <div className={`px-3.5 py-2 border-t ${hairline} flex items-center gap-1.5 overflow-x-auto hide-scrollbar`}>
                    {[
                      { id: 'all', label: '전체' },
                      { id: 'meditation', label: '말씀 묵상' },
                      { id: 'question', label: '질문·고민' },
                      { id: 'apply', label: '삶의 적용' },
                      { id: 'thanks', label: '감사·일상' }
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFeedCategoryFilter(cat.id)}
                        className={`px-3 py-1 rounded-full text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          feedCategoryFilter === cat.id
                            ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                            : `${bgSub} ${txtMuted}`
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {navTab === 'pastor' && (
                <div className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} px-4 py-3.5 flex items-center justify-between`}>
                  <div>
                    <h2 className="text-[15.5px] font-bold">목사님 말씀 · 목양 권면</h2>
                    <span className={`text-[12px] ${txtMuted}`}>누적된 목양 권면과 구속사적 해석</span>
                  </div>
                  {isPastor && (
                    <button
                      type="button"
                      onClick={() => openComposeModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-[12px] font-bold cursor-pointer"
                    >
                      권면 작성
                    </button>
                  )}
                </div>
              )}

              {visibleFeedPosts.length === 0 ? (
                <div className={`${bgCard} sm:rounded-2xl border ${hairline} py-20 text-center space-y-2`}>
                  <p className={`text-[14.5px] font-bold ${txtMain}`}>아직 게시물이 없습니다.</p>
                  <p className={`text-[12.5px] ${txtMuted}`}>첫 번째 은혜의 기록을 GTC Gram에 올려보세요.</p>
                </div>
              ) : (
                <div className="space-y-0 sm:space-y-4">{visibleFeedPosts.map(renderFeedPost)}</div>
              )}
            </div>

            {/* PC 우측 사이드바 */}
            <aside className="hidden xl:flex flex-col w-[300px] shrink-0 sticky top-5 space-y-4">
              <div className={`${bgCard} rounded-2xl border ${hairline} p-4 flex items-center justify-between gap-3`}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileTargetUser(null);
                    setNavTab('profile');
                  }}
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <div className={`w-11 h-11 rounded-full ${bgSub} border ${hairline} flex items-center justify-center text-[16px] font-bold shrink-0`}>
                    {userName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-bold block truncate">{userName}</span>
                    <span className={`text-[11.5px] ${txtMuted} block truncate`}>{myBio}</span>
                  </div>
                </button>
                <button type="button" onClick={() => openComposeModal(false)} className="text-[12px] font-bold text-[#3B82F6] hover:underline shrink-0 cursor-pointer">
                  글쓰기
                </button>
              </div>

              {stories.length > 0 && (
                <div className={`${bgCard} rounded-2xl border ${hairline} p-4 space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[12.5px] font-bold ${txtMuted}`}>함께 묵상하는 성도</span>
                    <button type="button" onClick={() => setNavTab('explore')} className="text-[11.5px] font-bold cursor-pointer">
                      모두 보기
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {stories.slice(0, 5).map((st) => (
                      <div key={st.id} className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openUserProfile(st.author_name)}
                          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                        >
                          <div className={`w-8 h-8 rounded-full ${bgSub} flex items-center justify-center text-[12px] font-bold shrink-0`}>
                            {st.author_name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[12.5px] font-bold block truncate group-hover:underline">{st.author_name}</span>
                            <span className={`text-[11px] ${txtMuted} block truncate`}>{st.qt_reference}</span>
                          </div>
                        </button>
                        <button type="button" onClick={() => openUserProfile(st.author_name)} className="text-[11.5px] font-bold text-[#3B82F6] shrink-0 cursor-pointer">
                          프로필
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trendingTags.length > 0 && (
                <div className={`${bgCard} rounded-2xl border ${hairline} p-4 space-y-2.5`}>
                  <span className={`text-[12.5px] font-bold ${txtMuted} flex items-center gap-1`}>
                    <Hash className="w-3.5 h-3.5" /> 인기 묵상 태그
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {trendingTags.map(([tag, cnt]) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setSearchQuery(tag);
                          setNavTab('explore');
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${bgSub} ${txtMain} hover:text-[#3B82F6] cursor-pointer`}
                      >
                        #{tag} <span className={`text-[10px] ${txtMuted}`}>{cnt}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* TAB 2: 탐색 & 3열 갤러리 */}
        {navTab === 'explore' && (
          <div className="max-w-[900px] mx-auto px-0 sm:px-5 pt-3 space-y-3">
            <div className="px-3 sm:px-0">
              <div className={`flex items-center gap-2 px-3.5 h-10 rounded-xl border ${hairline} ${bgCard}`}>
                <Search className={`w-4 h-4 ${txtMuted} shrink-0`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="성도 이름, 말씀 구절, 해시태그 검색..."
                  className={`flex-1 bg-transparent text-[13.5px] outline-none ${txtMain} select-text`}
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                    <X className={`w-4 h-4 ${txtMuted}`} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-[2px] sm:gap-2">
              {explorePosts.map((post) => {
                const themeObj = EDITORIAL_THEMES.find((t) => t.id === post.cardTheme) || EDITORIAL_THEMES[0];
                const cCount = (comments[post.id] || []).length;
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setActiveCommentPost(post)}
                    style={post.images?.[0] ? undefined : themeObj.style}
                    className={`group aspect-square sm:rounded-xl relative overflow-hidden text-left cursor-pointer ${
                      post.images?.[0] ? 'bg-black' : `${themeObj.text} border ${themeObj.border}`
                    }`}
                  >
                    {post.images?.[0] ? (
                      <img src={post.images[0]} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                      <div className="p-2.5 sm:p-4 h-full flex flex-col justify-between">
                        <span className={`text-[9.5px] font-semibold truncate ${themeObj.sub}`}>{post.qt_reference}</span>
                        <p className="text-[11px] sm:text-[13px] font-bold leading-snug line-clamp-4 break-keep">
                          {post.meditation_text || post.hard_part}
                        </p>
                        <span className={`text-[9.5px] truncate ${themeObj.sub}`}>— {post.author_name}</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white text-[13px] font-bold">
                      <span className="flex items-center gap-1"><Heart className="w-4 h-4 fill-white" /> {post.likes_count || 0}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="w-4 h-4 fill-white" /> {cCount}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: 개인 전용 프로필 (중복 헤더 제거) */}
        {navTab === 'profile' && (
          <div className="max-w-[820px] mx-auto px-0 sm:px-5 pt-0 sm:pt-5">
            <div className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} overflow-hidden`}>
              <div className={`px-4 h-12 border-b ${hairline} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  {!isMyProfile && (
                    <button type="button" onClick={() => setNavTab('feed')} className="p-1 cursor-pointer">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}
                  <span className="text-[16px] font-bold tracking-tight">{activeProfileName}</span>
                </div>
                {isMyProfile && (
                  <button type="button" onClick={() => openComposeModal(false)} className="p-1 cursor-pointer" title="새 게시물">
                    <PlusSquare className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div className="px-5 py-5 space-y-4">
                <div className="flex items-center gap-6 sm:gap-10">
                  <div className={`w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] rounded-full ${bgSub} border ${hairline} flex items-center justify-center text-[26px] font-bold shrink-0`}>
                    {activeProfileName.charAt(0)}
                  </div>
                  <div className="flex-1 grid grid-cols-3 text-center max-w-xs">
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profilePosts.length}</span>
                      <span className={`text-[12px] ${txtMuted}`}>게시물</span>
                    </div>
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profileTotalLikes}</span>
                      <span className={`text-[12px] ${txtMuted}`}>받은 아멘</span>
                    </div>
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profileUniqueDays}일</span>
                      <span className={`text-[12px] ${txtMuted}`}>누적 묵상</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[14px] font-bold block">{activeProfileName}</span>
                  <p className={`text-[13px] leading-snug ${txtMuted} whitespace-pre-wrap`}>
                    {isMyProfile ? myBio : `${activeProfileName} 성도의 누적 큐티 묵상 아카이브`}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 max-w-sm">
                  {isMyProfile ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBioDraft(myBio);
                        setShowProfileEditModal(true);
                      }}
                      className={`py-1.5 rounded-lg text-[13px] font-semibold ${bgSub} ${txtMain} cursor-pointer`}
                    >
                      프로필 편집
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setNavTab('feed')}
                      className={`py-1.5 rounded-lg text-[13px] font-semibold ${bgSub} ${txtMain} cursor-pointer`}
                    >
                      전체 피드로
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText?.(`[GTC Gram] ${activeProfileName}님의 누적 묵상 (${profilePosts.length}편)`);
                      showToast('프로필 정보가 복사되었습니다.');
                    }}
                    className={`py-1.5 rounded-lg text-[13px] font-semibold ${bgSub} ${txtMain} cursor-pointer`}
                  >
                    프로필 공유
                  </button>
                </div>
              </div>

              <div className={`grid ${isMyProfile ? 'grid-cols-2' : 'grid-cols-1'} border-t border-b ${hairline}`}>
                <button
                  type="button"
                  onClick={() => setProfileSubTab('posts')}
                  className={`py-2.5 flex items-center justify-center border-b-2 cursor-pointer ${
                    profileSubTab === 'posts' ? `border-current ${txtMain}` : `border-transparent ${txtMuted}`
                  }`}
                >
                  <Grid3X3 className="w-5 h-5" />
                </button>
                {isMyProfile && (
                  <button
                    type="button"
                    onClick={() => setProfileSubTab('saved')}
                    className={`py-2.5 flex items-center justify-center border-b-2 cursor-pointer ${
                      profileSubTab === 'saved' ? `border-current ${txtMain}` : `border-transparent ${txtMuted}`
                    }`}
                  >
                    <Bookmark className="w-5 h-5" />
                  </button>
                )}
              </div>

              {(() => {
                const gridItems = profileSubTab === 'saved' && isMyProfile ? profileSavedPosts : profilePosts;
                if (gridItems.length === 0) {
                  return (
                    <div className="py-16 text-center text-[13px] opacity-60">
                      {profileSubTab === 'saved' ? '저장한 게시물이 없습니다.' : '아직 올린 묵상 피드가 없습니다.'}
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-3 gap-[2px] p-[2px]">
                    {gridItems.map((post) => {
                      const themeObj = EDITORIAL_THEMES.find((t) => t.id === post.cardTheme) || EDITORIAL_THEMES[0];
                      const cCount = (comments[post.id] || []).length;
                      return (
                        <button
                          key={post.id}
                          type="button"
                          onClick={() => setActiveCommentPost(post)}
                          style={post.images?.[0] ? undefined : themeObj.style}
                          className={`group aspect-square relative overflow-hidden text-left cursor-pointer ${
                            post.images?.[0] ? 'bg-black' : themeObj.text
                          }`}
                        >
                          {post.images?.[0] ? (
                            <img src={post.images[0]} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="p-2.5 sm:p-3.5 h-full flex flex-col justify-between">
                              <span className={`text-[9.5px] font-semibold truncate ${themeObj.sub}`}>{post.date}</span>
                              <p className="text-[11px] sm:text-[12.5px] font-bold leading-snug line-clamp-4 break-keep">
                                {post.meditation_text || post.hard_part}
                              </p>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-white text-[12px] font-bold">
                            <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 fill-white" /> {post.likes_count || 0}</span>
                            <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5 fill-white" /> {cCount}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* [모바일 하단] 인스타그램 네이티브 안전영역 글래스 탭바 (아이폰 홈바 겹침 0%) */}
      {/* ================================================================= */}
      <nav
        className={`lg:hidden shrink-0 border-t ${hairline} ${
          isDark ? 'bg-[#111318]/92' : 'bg-white/92'
        } backdrop-blur-xl pb-[env(safe-area-inset-bottom)] z-30`}
      >
        <div className="h-[54px] grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => setNavTab('feed')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'feed' ? txtMain : txtMuted}`}
          >
            <Home className={`w-[22px] h-[22px] ${navTab === 'feed' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">홈</span>
          </button>

          <button
            type="button"
            onClick={() => setNavTab('explore')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'explore' ? txtMain : txtMuted}`}
          >
            <Search className={`w-[22px] h-[22px] ${navTab === 'explore' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">탐색</span>
          </button>

          <button
            type="button"
            onClick={() => openComposeModal(false)}
            className="flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer"
          >
            <PlusSquare className={`w-[24px] h-[24px] stroke-[2] ${txtMain}`} />
            <span className={`text-[9.5px] font-semibold ${txtMain}`}>올리기</span>
          </button>

          <button
            type="button"
            onClick={() => setNavTab('pastor')}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'pastor' ? 'text-[#D97706]' : txtMuted}`}
          >
            <BookOpen className={`w-[22px] h-[22px] ${navTab === 'pastor' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">목양</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setProfileTargetUser(null);
              setNavTab('profile');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'profile' && isMyProfile ? txtMain : txtMuted}`}
          >
            <User className={`w-[22px] h-[22px] ${navTab === 'profile' && isMyProfile ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">프로필</span>
          </button>
        </div>
      </nav>

      {/* 댓글 & 대댓글 바텀시트 */}
      {activeCommentPost && (
        <div onClick={() => setActiveCommentPost(null)} className="fixed inset-0 z-[99999] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${bgCard} ${txtMain} flex flex-col max-h-[84vh] overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]`}
          >
            <div className={`px-4 py-3 border-b ${hairline} flex items-center justify-between`}>
              <span className="text-[14.5px] font-bold">댓글 · {activeCommentPost.author_name}님의 묵상</span>
              <button type="button" onClick={() => setActiveCommentPost(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 hide-scrollbar">
              {(comments[activeCommentPost.id] || []).filter((c) => !c.parent_id).length === 0 ? (
                <div className={`py-10 text-center text-[13px] ${txtMuted}`}>첫 번째 은혜의 댓글을 남겨보세요.</div>
              ) : (
                (comments[activeCommentPost.id] || [])
                  .filter((c) => !c.parent_id)
                  .map((c) => {
                    const replies = (comments[activeCommentPost.id] || []).filter((r) => r.parent_id === c.id);
                    const isPastorC = c.author_role === '목사' || c.author_role === '운영자' || c.author_name === '정신동';
                    return (
                      <div key={c.id} className="space-y-2">
                        <div className="flex items-start gap-2.5">
                          <div className={`w-7 h-7 rounded-full ${bgSub} flex items-center justify-center text-[11px] font-bold shrink-0`}>
                            {c.author_name.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12.5px] font-bold">{c.author_name}</span>
                              {isPastorC && <span className="text-[10px] font-bold text-[#D97706]">목양 권면</span>}
                              <span className={`text-[11px] ${txtMuted}`}>{formatRelativeDate(c.created_at)}</span>
                            </div>
                            <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{c.content}</p>
                            <button
                              type="button"
                              onClick={() => setReplyTarget({ commentId: c.id, authorName: c.author_name })}
                              className={`text-[11.5px] font-semibold ${txtMuted} cursor-pointer`}
                            >
                              답글 달기
                            </button>
                          </div>
                        </div>
                        {replies.map((r) => (
                          <div key={r.id} className="ml-9 flex items-start gap-2">
                            <CornerDownRight className={`w-3.5 h-3.5 mt-1 shrink-0 ${txtMuted}`} />
                            <div className="flex-1 min-w-0">
                              <span className="text-[12px] font-bold mr-1.5">{r.author_name}</span>
                              <span className="text-[13px]">{r.content}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })
              )}
            </div>

            <div className={`p-3 border-t ${hairline} space-y-1.5`}>
              {replyTarget && (
                <div className={`flex items-center justify-between text-[11.5px] px-2 ${txtMuted}`}>
                  <span>@{replyTarget.authorName}님에게 답글 남기는 중</span>
                  <button type="button" onClick={() => setReplyTarget(null)} className="font-bold cursor-pointer">취소</button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddComment(activeCommentPost.id, replyTarget?.commentId || null);
                  }}
                  placeholder={replyTarget ? '답글 입력...' : '댓글 달기...'}
                  className={`flex-1 h-9 px-3.5 rounded-full text-[13px] outline-none ${bgSub} ${txtMain} select-text`}
                />
                <button
                  type="button"
                  onClick={() => handleAddComment(activeCommentPost.id, replyTarget?.commentId || null)}
                  className="text-[13px] font-bold text-[#3B82F6] px-2 cursor-pointer"
                >
                  게시
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TikTok 스타일 몰입형 풀스크린 숏폼 카드 뷰어 */}
      {activeStoryPost && (
        <div onClick={() => setStoryIndex(null)} className="fixed inset-0 z-[99999] bg-black/95 flex items-center justify-center p-2 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm h-[88vh] rounded-3xl overflow-hidden bg-[#121318] text-white shadow-2xl flex flex-col relative"
          >
            {/* 상단 프로그레스 바 */}
            <div className="px-3 pt-3 pb-1 flex gap-1 z-20">
              {stories.map((_, i) => (
                <div key={i} className={`h-[2.5px] flex-1 rounded-full ${i <= storyIndex ? 'bg-white' : 'bg-white/25'}`} />
              ))}
            </div>

            {/* 상단 작성자 바 */}
            <div className="px-4 py-2 flex items-center justify-between z-20">
              <button
                type="button"
                onClick={() => {
                  setStoryIndex(null);
                  openUserProfile(activeStoryPost.author_name);
                }}
                className="flex items-center gap-2 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-[13px] font-bold">
                  {activeStoryPost.author_name.charAt(0)}
                </div>
                <div className="text-left">
                  <span className="font-bold text-[13px] block leading-tight">{activeStoryPost.author_name}</span>
                  <span className="text-[10.5px] text-white/60 block">{activeStoryPost.qt_reference}</span>
                </div>
              </button>
              <button type="button" onClick={() => setStoryIndex(null)} className="p-1.5 rounded-full bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 중앙 콘텐츠 + 좌우 넘김 + TikTok 스타일 우측 플로팅 액션 */}
            <div className="flex-1 relative flex items-center justify-center overflow-hidden px-5">
              {activeStoryPost.images?.[0] ? (
                <img src={activeStoryPost.images[0]} alt="" className="max-h-full w-full object-contain rounded-xl" />
              ) : (
                <div className="my-auto space-y-3 pr-10">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-amber-300 inline-block">
                    {CATEGORY_LABELS[activeStoryPost.category] || '말씀 묵상'}
                  </span>
                  <p style={{ fontFamily: "'Noto Serif KR', Georgia, serif" }} className="text-[19px] font-bold leading-[1.7] whitespace-pre-wrap break-keep">
                    {activeStoryPost.meditation_text || activeStoryPost.hard_part}
                  </p>
                </div>
              )}

              {/* 우측 TikTok 스타일 세로 액션 바 */}
              <div className="absolute right-3 bottom-6 flex flex-col items-center gap-4 z-20">
                <button
                  type="button"
                  onClick={() => handleToggleLike(activeStoryPost)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <Heart className={`w-6 h-6 ${likedIds.includes(activeStoryPost.id) ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                  <span className="text-[10.5px] font-bold">{activeStoryPost.likes_count || 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrayTogether(activeStoryPost)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <HandHeart className={`w-6 h-6 ${prayedIds.includes(activeStoryPost.id) ? 'text-emerald-400' : 'text-white'}`} />
                  <span className="text-[10px] font-bold">기도</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSave(activeStoryPost.id)}
                  className="flex flex-col items-center gap-0.5 cursor-pointer"
                >
                  <Bookmark className={`w-6 h-6 ${savedIds.includes(activeStoryPost.id) ? 'fill-white text-white' : 'text-white'}`} />
                  <span className="text-[10px] font-bold">저장</span>
                </button>
              </div>

              {storyIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setStoryIndex(storyIndex - 1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/10 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {storyIndex < stories.length - 1 && (
                <button
                  type="button"
                  onClick={() => setStoryIndex(storyIndex + 1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/10 text-white cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* 하단 즉시 답글 */}
            <div className="p-3 border-t border-white/10 flex gap-2 z-20">
              <input
                type="text"
                value={storyReply}
                onChange={(e) => setStoryReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && storyReply.trim()) handleAddComment(activeStoryPost.id, null, storyReply);
                }}
                placeholder="은혜의 답글 보내기..."
                className="flex-1 h-9 px-3.5 rounded-full bg-white/10 text-white placeholder:text-white/50 text-[13px] outline-none select-text"
              />
              <button
                type="button"
                onClick={() => storyReply.trim() && handleAddComment(activeStoryPost.id, null, storyReply)}
                className="px-3 text-[13px] font-bold text-sky-400 cursor-pointer"
              >
                전송
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 크리에이터 스튜디오 글쓰기 (원형 컬러 스와치 · 안전영역 패딩 완료) */}
      {showWriteModal && (
        <div onClick={() => setShowWriteModal(false)} className="fixed inset-0 z-[99999] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-[780px] rounded-t-3xl sm:rounded-2xl border ${hairline} ${bgCard} ${txtMain} flex flex-col max-h-[92vh] overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]`}
          >
            <div className={`px-4 py-3 border-b ${hairline} flex items-center justify-between`}>
              <button type="button" onClick={() => setShowWriteModal(false)} className={`text-[13.5px] font-medium ${txtMuted} cursor-pointer`}>
                취소
              </button>
              <span className="font-bold text-[15px]">{editingPostId ? '게시물 수정' : '새 게시물'}</span>
              <button type="button" onClick={handlePublishPost} className="text-[14px] font-bold text-[#3B82F6] cursor-pointer">
                공유하기
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 hide-scrollbar">
              {/* 좌측 실시간 카드/사진 프리뷰 */}
              <div className={`md:col-span-6 p-4 flex items-center justify-center border-b md:border-b-0 md:border-r ${hairline} ${bgSub}`}>
                {form.images.length > 0 ? (
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-black relative">
                    <img src={form.images[0]} alt="" className="w-full h-full object-cover" />
                    {form.images.length > 1 && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-bold">
                        +{form.images.length - 1}장
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="w-full rounded-xl overflow-hidden shadow-md">
                    {renderEditorialCard(
                      {
                        text: form.meditationText,
                        category: form.isPastorNotice ? 'pastor' : form.category,
                        qt_reference: todayQtData.qtReference || date,
                        qt_title: todayQtData.qtTitle || '오늘의 묵상',
                        author_name: userName,
                        cardTheme: form.cardTheme
                      },
                      true
                    )}
                  </div>
                )}
              </div>

              {/* 우측 작성 컨트롤 */}
              <div className="md:col-span-6 p-4 space-y-3.5">
                {isPastor && (
                  <div className={`grid grid-cols-2 p-1 rounded-xl ${bgSub} text-[12px] font-bold`}>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, isPastorNotice: false, category: 'meditation' }))}
                      className={`py-1.5 rounded-lg cursor-pointer ${!form.isPastorNotice ? `${bgCard} ${txtMain} shadow-2xs` : txtMuted}`}
                    >
                      일반 묵상 나눔
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, isPastorNotice: true, category: 'pastor' }))}
                      className={`py-1.5 rounded-lg cursor-pointer ${form.isPastorNotice ? `${bgCard} text-[#D97706] shadow-2xs` : txtMuted}`}
                    >
                      목사님 공식 권면
                    </button>
                  </div>
                )}

                {/* 사진 업로드 + 원형 컬러 스와치 (잘림 0%) */}
                <div className="flex items-center justify-between gap-3">
                  <input ref={photoInputRef} type="file" accept="image/*" multiple onChange={handlePhotoSelect} className="hidden" />
                  <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                    {form.images.length < 4 && (
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className={`w-12 h-12 rounded-xl border border-dashed ${hairline} ${bgSub} flex flex-col items-center justify-center shrink-0 cursor-pointer ${txtMuted}`}
                      >
                        <ImageIcon className="w-4 h-4" />
                        <span className="text-[9.5px] font-bold">{form.images.length}/4</span>
                      </button>
                    )}
                    {form.images.map((src, i) => (
                      <div key={i} className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-black">
                        <img src={src} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, images: p.images.filter((_, idx) => idx !== i) }))}
                          className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/70 text-white cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {form.images.length === 0 && (
                    <div className="flex items-center gap-2 shrink-0">
                      {EDITORIAL_THEMES.map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, cardTheme: th.id }))}
                          style={{ backgroundColor: th.swatch }}
                          title={th.label}
                          className={`w-6 h-6 rounded-full cursor-pointer border transition-transform ${
                            form.cardTheme === th.id ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/40 scale-115' : 'border-black/15'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {!form.isPastorNotice && (
                  <div className="flex flex-wrap gap-1.5">
                    {['meditation', 'question', 'apply', 'thanks'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, category: cat }))}
                        className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                          form.category === cat
                            ? 'bg-[#111827] text-white dark:bg-white dark:text-[#111827]'
                            : `${bgSub} ${txtMuted}`
                        }`}
                      >
                        {CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  rows={4}
                  value={form.meditationText}
                  onChange={(e) => setForm((p) => ({ ...p, meditationText: e.target.value }))}
                  placeholder={form.isPastorNotice ? '성도들에게 전하는 목양 권면을 적어주세요...' : '오늘 말씀을 통해 받은 은혜와 묵상을 적어주세요...'}
                  className={`w-full p-3 rounded-xl text-[13.5px] leading-relaxed outline-none resize-none ${bgSub} ${txtMain} select-text`}
                />

                <input
                  type="text"
                  value={form.hardPart}
                  onChange={(e) => setForm((p) => ({ ...p, hardPart: e.target.value }))}
                  placeholder={form.isPastorNotice ? '구속사적 본문 해석 (선택)' : '궁금한 구절이나 질문 (선택)'}
                  className={`w-full h-9 px-3 rounded-xl text-[12.5px] outline-none ${bgSub} ${txtMain} select-text`}
                />

                {form.isPastorNotice && (
                  <input
                    type="text"
                    value={form.blessing}
                    onChange={(e) => setForm((p) => ({ ...p, blessing: e.target.value }))}
                    placeholder="오늘의 축복 기도 한 줄 (선택)"
                    className={`w-full h-9 px-3 rounded-xl text-[12.5px] outline-none ${bgSub} ${txtMain} select-text`}
                  />
                )}

                <input
                  type="text"
                  value={form.tagsInput}
                  onChange={(e) => setForm((p) => ({ ...p, tagsInput: e.target.value }))}
                  placeholder="해시태그 (예: 순종 감사 가정)"
                  className={`w-full h-9 px-3 rounded-xl text-[12.5px] outline-none ${bgSub} ${txtMain} select-text`}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 프로필 편집 모달 */}
      {showProfileEditModal && (
        <div onClick={() => setShowProfileEditModal(false)} className="fixed inset-0 z-[99999] bg-black/65 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border ${hairline} ${bgCard} ${txtMain} p-4 space-y-3`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[15px]">프로필 편집</span>
              <button type="button" onClick={() => setShowProfileEditModal(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="나를 소개하는 한 줄 신앙 고백이나 소개를 적어주세요..."
              className={`w-full p-3 rounded-xl text-[13.5px] outline-none resize-none ${bgSub} ${txtMain} select-text`}
            />
            <button
              type="button"
              onClick={() => {
                setMyBio(bioDraft.trim());
                try { localStorage.setItem(`qt_ig_bio_${userName}`, bioDraft.trim()); } catch {}
                setShowProfileEditModal(false);
                showToast('프로필이 업데이트되었습니다.');
              }}
              className="w-full py-2.5 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-[13.5px] font-bold cursor-pointer"
            >
              저장하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}