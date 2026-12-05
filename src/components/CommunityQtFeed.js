// src/components/CommunityQtFeed.js (PART 1 — GTC GRAM Pro Max: TikTok 세로 스냅 숏폼 · 프로필 풀 커스텀 · 예배노트/마인드맵 자동 연동)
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
  ChevronUp,
  ChevronDown,
  Trash2,
  Edit3,
  Hash,
  Compass,
  HandHeart,
  Play,
  Camera,
  Sparkles,
  Flame,
  Palette
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';

// =====================================================================
// 0. IndexedDB 프로필 미디어 영구 저장소 (사진·배경 용량 제한 0%)
// =====================================================================
const GRAM_IDB_NAME = 'gtc_gram_profile_idb_v1';
const GRAM_IDB_STORE = 'profiles';
let gramIdbPromise = null;

function openGramIdb() {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  if (gramIdbPromise) return gramIdbPromise;
  gramIdbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(GRAM_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(GRAM_IDB_STORE)) {
          req.result.createObjectStore(GRAM_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return gramIdbPromise;
}

async function gramProfileIdbSet(key, val) {
  const db = await openGramIdb();
  if (!db) return;
  await new Promise((resolve) => {
    try {
      const tx = db.transaction(GRAM_IDB_STORE, 'readwrite');
      tx.objectStore(GRAM_IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function gramProfileIdbGet(key) {
  const db = await openGramIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(GRAM_IDB_STORE, 'readonly');
      const req = tx.objectStore(GRAM_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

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
        cardTheme: p.cardTheme || 'ivory',
        authorAvatar: p.authorAvatar || ''
      };
    } catch {
      return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'ivory', authorAvatar: '' };
    }
  }
  return { text: dec, images: [], category: 'meditation', tags: [], blessing: '', cardTheme: 'ivory', authorAvatar: '' };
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

// 에디토리얼 매거진 톤 8종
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
    style: { background: 'linear-gradient(150deg, #22252E 0%, #0D0F14 100%)' },
    text: 'text-[#F8FAFC]',
    sub: 'text-[#94A3B8]',
    badge: 'bg-white/10 text-[#E2E8F0]',
    border: 'border-white/10'
  },
  {
    id: 'forest',
    label: '포레스트',
    swatch: '#1B382F',
    style: { background: 'linear-gradient(150deg, #1E3D33 0%, #0D1F19 100%)' },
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
    style: { background: 'linear-gradient(150deg, #1D2B47 0%, #0B1222 100%)' },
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
  },
  {
    id: 'aurora',
    label: '오로라',
    swatch: '#6366F1',
    style: { background: 'linear-gradient(135deg, #312E81 0%, #4C1D95 50%, #831843 100%)' },
    text: 'text-white',
    sub: 'text-indigo-200',
    badge: 'bg-white/15 text-amber-200',
    border: 'border-white/15'
  },
  {
    id: 'sunset',
    label: '노을빛',
    swatch: '#F97316',
    style: { background: 'linear-gradient(135deg, #7C2D12 0%, #C2410C 55%, #EA580C 100%)' },
    text: 'text-white',
    sub: 'text-amber-100',
    badge: 'bg-black/25 text-amber-200',
    border: 'border-white/15'
  }
];

// 프로필 커버 배너 프리셋 6종
const PROFILE_COVER_PRESETS = [
  { id: 'indigo_glow', label: '미드나잇', css: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 50%, #0F172A 100%)' },
  { id: 'emerald_hill', label: '초원', css: 'linear-gradient(135deg, #064E3B 0%, #0D9488 60%, #115E59 100%)' },
  { id: 'sunset_gold', label: '노을', css: 'linear-gradient(135deg, #7C2D12 0%, #D97706 60%, #F59E0B 100%)' },
  { id: 'rose_blossom', label: '블라썸', css: 'linear-gradient(135deg, #881337 0%, #E11D48 55%, #FB7185 100%)' },
  { id: 'ocean_sky', label: '오션', css: 'linear-gradient(135deg, #0C4A6E 0%, #0284C7 55%, #38BDF8 100%)' },
  { id: 'minimal_dark', label: '모노', css: 'linear-gradient(135deg, #18181B 0%, #27272A 55%, #3F3F46 100%)' }
];

const STATUS_BADGE_PRESETS = [
  '말씀 묵상 중',
  '감사 가득한 하루',
  '기도로 승리',
  '주일 예배 은혜',
  '목장 교제 중',
  '성경 통독 도전'
];

const CATEGORY_LABELS = {
  pastor: '목사님 권면',
  meditation: '말씀 묵상',
  question: '질문·고민',
  apply: '삶의 적용',
  thanks: '감사·일상'
};

export default function CommunityQtFeed({ authUser, isDarkMode, date, onOpenGalaxyPopup }) {
  const [navTab, setNavTab] = useState('feed'); // 'feed' | 'shorts' | 'explore' | 'pastor' | 'profile'
  const [feedCategoryFilter, setFeedCategoryFilter] = useState('all');
  const [profileTargetUser, setProfileTargetUser] = useState(null);
  const [profileSubTab, setProfileSubTab] = useState('posts'); // 'posts' | 'saved' | 'prayed'

  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [expandedCaptions, setExpandedCaptions] = useState({});
  const [carouselIdxMap, setCarouselIdxMap] = useState({});
  const [inlineCommentDrafts, setInlineCommentDrafts] = useState({});
  const [heartBurstId, setHeartBurstId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // 모달 & 숏폼 상태
  const [activeCommentPost, setActiveCommentPost] = useState(null);
  const [commentInput, setCommentInput] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [showProfileEditModal, setShowProfileEditModal] = useState(false);

  const photoInputRef = useRef(null);
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const shortsContainerRef = useRef(null);
  const [activeShortIdx, setActiveShortIdx] = useState(0);

  const userName = authUser?.name || '성도';
  const userRole = authUser?.role || '목원';
  const isPastor = userRole === '목사' || userRole === '운영자' || userName === '정신동';
  const isDark = Boolean(isDarkMode);

  // ★ 자유로운 프로필 커스텀 상태 (아바타 사진 · 커버 배너/사진 · 상태뱃지 · 인생말씀 · 소속목장 · 소개)
  const profileStorageKey = `gtc_gram_profile_v2_${userName}`;
  const [myProfile, setMyProfile] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(profileStorageKey) || 'null');
      if (saved) return saved;
      const legacyBio = localStorage.getItem(`qt_ig_bio_${userName}`) || '매일 말씀과 함께 걷는 은혜의 기록';
      return {
        bio: legacyBio,
        avatarUrl: '',
        coverPreset: 'indigo_glow',
        coverImageUrl: '',
        statusBadge: '말씀 묵상 중',
        lifeVerse: '여호와는 나의 목자시니 내게 부족함이 없으리로다 (시 23:1)',
        cellName: authUser?.cell_name || '좋은나무교회'
      };
    } catch {
      return {
        bio: '매일 말씀과 함께 걷는 은혜의 기록',
        avatarUrl: '',
        coverPreset: 'indigo_glow',
        coverImageUrl: '',
        statusBadge: '말씀 묵상 중',
        lifeVerse: '',
        cellName: authUser?.cell_name || '좋은나무교회'
      };
    }
  });
  const [profileDraft, setProfileDraft] = useState(myProfile);

  // ★ IndexedDB + localStorage에서 내 프로필(사진·배경 포함) 영구 복원
  useEffect(() => {
    let alive = true;
    const loadSavedProfile = async () => {
      const fromIdb = await gramProfileIdbGet(profileStorageKey);
      if (!alive) return;
      if (fromIdb && typeof fromIdb === 'object') {
        setMyProfile((prev) => ({ ...prev, ...fromIdb }));
        setProfileDraft((prev) => ({ ...prev, ...fromIdb }));
        return;
      }
      try {
        const fromLs = JSON.parse(localStorage.getItem(profileStorageKey) || 'null');
        if (fromLs && typeof fromLs === 'object') {
          setMyProfile((prev) => ({ ...prev, ...fromLs }));
          setProfileDraft((prev) => ({ ...prev, ...fromLs }));
        }
      } catch (_) {}
    };
    loadSavedProfile();
    return () => { alive = false; };
  }, [profileStorageKey]);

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

  // ★ 예배노트/마인드맵/QT에서 넘어온 GTC GRAM 공유 초안 자동 감지!
  useEffect(() => {
    try {
      const raw = localStorage.getItem('gtc_gram_draft');
      if (!raw) return;
      localStorage.removeItem('gtc_gram_draft');
      const draft = JSON.parse(raw);
      if (draft) {
        setEditingPostId(null);
        setForm({
          category: draft.source === 'sermon' ? 'meditation' : 'thanks',
          hardPart: draft.reference ? `본문: ${draft.reference}` : '',
          meditationText: draft.caption || '',
          blessing: '',
          tagsInput: draft.source === 'sermon' ? '예배노트 마인드맵 주일예배' : '매일QT 은혜나눔',
          images: draft.imageDataUrl ? [draft.imageDataUrl] : [],
          cardTheme: 'aurora',
          isPastorNotice: false
        });
        setShowWriteModal(true);
        showToast('공유할 은혜 초안을 불러왔습니다! 바로 게시해 보세요.');
      }
    } catch (_) {}
  }, [showToast]);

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
          cardTheme: parsed.cardTheme || 'ivory',
          authorAvatar: parsed.authorAvatar || ''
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

  // 작성자 아바타 조회 (내 프로필 사진 우선 반영)
  const getAuthorAvatar = useCallback(
    (authorName, postAvatar = '') => {
      if (authorName === userName && myProfile.avatarUrl) return myProfile.avatarUrl;
      if (postAvatar) return postAvatar;
      const found = posts.find((p) => p.author_name === authorName && p.authorAvatar);
      return found?.authorAvatar || '';
    },
    [userName, myProfile.avatarUrl, posts]
  );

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

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 320, 0.8);
      setProfileDraft((p) => ({ ...p, avatarUrl: dataUrl }));
    } catch {
      showToast('프로필 사진을 불러올 수 없습니다.');
    }
    e.target.value = '';
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 960, 0.78);
      setProfileDraft((p) => ({ ...p, coverImageUrl: dataUrl }));
    } catch {
      showToast('커버 사진을 불러올 수 없습니다.');
    }
    e.target.value = '';
  };

  const handleSaveProfile = async () => {
    setMyProfile(profileDraft);
    await gramProfileIdbSet(profileStorageKey, profileDraft);
    try {
      const lightMeta = { ...profileDraft, avatarUrl: '', coverImageUrl: '' };
      localStorage.setItem(profileStorageKey, JSON.stringify(lightMeta));
      localStorage.setItem(`qt_ig_bio_${userName}`, profileDraft.bio || '');
    } catch (_) {}
    setShowProfileEditModal(false);
    showToast('프로필 사진과 배경이 영구 저장되었습니다.');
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
        cardTheme: form.cardTheme || 'ivory',
        authorAvatar: myProfile.avatarUrl || ''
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
      setInlineCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
      showToast('댓글이 등록되었습니다.');
    }
  };

  // TikTok 세로 숏폼 스크롤 이동
  const scrollShortBy = (delta) => {
    const el = shortsContainerRef.current;
    if (!el) return;
    el.scrollBy({ top: delta * el.clientHeight, behavior: 'smooth' });
  };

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
  const profilePrayedPosts = useMemo(() => posts.filter((p) => prayedIds.includes(p.id)), [posts, prayedIds]);
  const profileTotalLikes = useMemo(() => profilePosts.reduce((sum, p) => sum + (p.likes_count || 0), 0), [profilePosts]);
  const profileUniqueDays = useMemo(() => new Set(profilePosts.map((p) => p.date)).size, [profilePosts]);
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  const bgPage = isDark ? 'bg-[#090A0D]' : 'bg-[#FAFAFA]';
  const bgCard = isDark ? 'bg-[#111318]' : 'bg-white';
  const bgSub = isDark ? 'bg-[#1B1E26]' : 'bg-[#F3F4F6]';
  const hairline = isDark ? 'border-[#232630]' : 'border-[#EAECEF]';
  const txtMain = isDark ? 'text-[#FAFAFA]' : 'text-[#111827]';
  const txtMuted = isDark ? 'text-[#8E93A0]' : 'text-[#6B7280]';

  // 작성자 아바타 렌더 헬퍼 (커스텀 사진 우선)
  const renderAvatarCircle = (name, avatarUrl = '', sizeCls = 'w-9 h-9', textCls = 'text-[13px]') => {
    const src = getAuthorAvatar(name, avatarUrl);
    if (src) {
      return <img src={src} alt={name} className={`${sizeCls} rounded-full object-cover`} />;
    }
    return (
      <div className={`${sizeCls} rounded-full ${bgSub} flex items-center justify-center ${textCls} font-bold ${txtMain}`}>
        {(name || '성').charAt(0)}
      </div>
    );
  };

  // 에디토리얼 말씀 카드 렌더러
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
              <div className={`w-full h-full rounded-full ${bgCard} p-[1px] overflow-hidden`}>
                {renderAvatarCircle(post.author_name, post.authorAvatar, 'w-full h-full', 'text-[13px]')}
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

        {/* 2) 미디어 */}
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

        {/* 3) 액션 바 */}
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

  const activeCoverObj =
    PROFILE_COVER_PRESETS.find((c) => c.id === (isMyProfile ? myProfile.coverPreset : 'indigo_glow')) || PROFILE_COVER_PRESETS[0];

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
      {/* [PC/태블릿 좌측] 네비게이션 레일 */}
      {/* ================================================================= */}
      <aside className={`hidden lg:flex flex-col w-[224px] xl:w-[244px] shrink-0 border-r ${hairline} ${bgCard} px-3 py-5 justify-between`}>
        <div className="space-y-6">
          <button type="button" onClick={() => setNavTab('feed')} className="px-3 flex items-center gap-2 cursor-pointer text-left">
            <span className="gtc-gram-logo text-[31px] leading-none text-[#111827] dark:text-white">GTC Gram</span>
          </button>

          <nav className="space-y-1">
            {[
              { id: 'feed', label: '홈 피드', icon: Home },
              { id: 'shorts', label: '숏폼 릴스', icon: Play },
              { id: 'explore', label: '탐색 · 검색', icon: Compass },
              { id: 'pastor', label: '목사님 권면', icon: BookOpen },
              { id: 'compose', label: '새 게시물', icon: PlusSquare },
              { id: 'profile', label: '내 프로필', icon: User }
            ].map((item) => {
              const IconC = item.icon;
              const isAct = item.id === 'profile' ? navTab === 'profile' && isMyProfile : navTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'compose') openComposeModal(false);
                    else if (item.id === 'profile') {
                      setProfileTargetUser(null);
                      setNavTab('profile');
                    } else setNavTab(item.id);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[14px] transition-colors cursor-pointer ${
                    isAct ? `${bgSub} font-bold ${txtMain}` : `font-medium ${txtMuted} hover:${bgSub} hover:${txtMain}`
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

      {/* [모바일 상단 헤더] (숏폼·프로필 탭에서는 몰입을 위해 숨김) */}
      {navTab !== 'profile' && navTab !== 'shorts' && (
        <header className={`lg:hidden shrink-0 h-12 px-4 border-b ${hairline} ${bgCard} flex items-center justify-between z-20`}>
          <button type="button" onClick={() => setNavTab('feed')} className="gtc-gram-logo text-[28px] leading-none cursor-pointer">
            GTC Gram
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNavTab(navTab === 'pastor' ? 'feed' : 'pastor')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                navTab === 'pastor' ? 'bg-[#D97706] text-white' : `${bgSub} ${txtMain}`
              }`}
            >
              목사님 권면
            </button>
            <button type="button" onClick={() => openComposeModal(false)} className="cursor-pointer" title="새 게시물">
              <PlusSquare className="w-[22px] h-[22px] stroke-[1.9]" />
            </button>
          </div>
        </header>
      )}

      {/* ================================================================= */}
      {/* [중앙] 메인 뷰포트 */}
      {/* ================================================================= */}
      <div className={`flex-1 relative ${navTab === 'shorts' ? 'overflow-hidden bg-black' : 'overflow-y-auto hide-scrollbar pb-20 lg:pb-8'}`}>
        {/* ★ TAB: TikTok 스타일 풀스크린 세로 스냅 숏폼 피드 */}
        {navTab === 'shorts' && (
          <div className="relative w-full h-full bg-black flex justify-center">
            {/* 상단 플로팅 숏폼 헤더 */}
            <div className="absolute top-3 left-3 right-3 z-30 flex items-center justify-between pointer-events-none max-w-[460px] mx-auto">
              <div className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white text-[12px] font-bold flex items-center gap-1.5 pointer-events-auto">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>GTC 숏폼 ({posts.length})</span>
              </div>
              <button
                type="button"
                onClick={() => openComposeModal(false)}
                className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer pointer-events-auto"
              >
                <PlusSquare className="w-3.5 h-3.5" />
                <span>만들기</span>
              </button>
            </div>

            {/* PC용 위/아래 스냅 이동 버튼 */}
            <div className="hidden md:flex flex-col gap-2 absolute right-6 top-1/2 -translate-y-1/2 z-30">
              <button
                type="button"
                onClick={() => scrollShortBy(-1)}
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollShortBy(1)}
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>

            {posts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-white/70 space-y-2">
                <Play className="w-10 h-10 opacity-40" />
                <p className="text-sm font-bold">아직 숏폼 은혜 카드가 없습니다.</p>
              </div>
            ) : (
              <div
                ref={shortsContainerRef}
                onScroll={(e) => {
                  const idx = Math.round(e.currentTarget.scrollTop / Math.max(1, e.currentTarget.clientHeight));
                  if (idx !== activeShortIdx) setActiveShortIdx(idx);
                }}
                className="w-full max-w-[460px] h-full overflow-y-scroll snap-y snap-mandatory hide-scrollbar"
              >
                {posts.map((post) => {
                  const themeObj = EDITORIAL_THEMES.find((t) => t.id === post.cardTheme) || EDITORIAL_THEMES[6];
                  const isLiked = likedIds.includes(post.id);
                  const isSaved = savedIds.includes(post.id);
                  const isPrayed = prayedIds.includes(post.id);
                  const cCount = (comments[post.id] || []).length;
                  const hasPhoto = post.images && post.images.length > 0;

                  return (
                    <section
                      key={post.id}
                      onDoubleClick={() => handleToggleLike(post, true)}
                      style={hasPhoto ? undefined : themeObj.style}
                      className="relative w-full h-full snap-start snap-always flex items-center justify-center overflow-hidden bg-black cursor-pointer"
                    >
                      {/* 배경: 사진일 경우 블러 앰비언트 + 중앙 선명 이미지 */}
                      {hasPhoto ? (
                        <>
                          <img src={post.images[0]} alt="" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-45" />
                          <img src={post.images[0]} alt="" className="relative z-10 max-h-[82%] max-w-full object-contain rounded-xl shadow-2xl" />
                        </>
                      ) : (
                        <div className={`relative z-10 px-7 pr-16 max-w-full space-y-3 ${themeObj.text}`}>
                          <span className={`px-3 py-1 rounded-full text-[11px] font-bold inline-block ${themeObj.badge}`}>
                            {CATEGORY_LABELS[post.category] || '말씀 묵상'} · {post.qt_reference}
                          </span>
                          <p
                            style={{ fontFamily: "'Noto Serif KR', Georgia, serif" }}
                            className="text-[21px] sm:text-[23px] font-bold leading-[1.68] whitespace-pre-wrap break-keep line-clamp-[9]"
                          >
                            {post.meditation_text || post.hard_part}
                          </p>
                        </div>
                      )}

                      {/* 하단 어두운 그라데이션 스크림 */}
                      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none z-10" />

                      {/* 더블탭 하트 버스트 */}
                      {heartBurstId === post.id && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                          <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-2xl animate-ping" />
                        </div>
                      )}

                      {/* 우측 TikTok 글래스 세로 액션 레일 */}
                      <div className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-4 text-white">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openUserProfile(post.author_name);
                          }}
                          className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-rose-500 to-indigo-500 cursor-pointer"
                        >
                          <div className="w-full h-full rounded-full overflow-hidden bg-black">
                            {renderAvatarCircle(post.author_name, post.authorAvatar, 'w-full h-full', 'text-[14px]')}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleLike(post);
                          }}
                          className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-125 transition-transform"
                        >
                          <div className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                            <Heart className={`w-6 h-6 ${isLiked ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                          </div>
                          <span className="text-[11px] font-bold drop-shadow">{post.likes_count || 0}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveCommentPost(post);
                          }}
                          className="flex flex-col items-center gap-0.5 cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                            <MessageCircle className="w-6 h-6 text-white" />
                          </div>
                          <span className="text-[11px] font-bold drop-shadow">{cCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrayTogether(post);
                          }}
                          className="flex flex-col items-center gap-0.5 cursor-pointer"
                        >
                          <div className={`w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center ${isPrayed ? 'bg-emerald-500/80' : 'bg-black/45'}`}>
                            <HandHeart className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[10.5px] font-bold drop-shadow">{isPrayed ? '기도중' : '기도'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSave(post.id);
                          }}
                          className="flex flex-col items-center gap-0.5 cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                            <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
                          </div>
                          <span className="text-[10.5px] font-bold drop-shadow">저장</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSharePost(post);
                          }}
                          className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer"
                        >
                          <Send className="w-5 h-5 text-white" />
                        </button>
                      </div>

                      {/* 좌하단 작성자 · 말씀 구절 · 태그 정보 */}
                      <div className="absolute left-4 right-16 bottom-6 z-20 text-white space-y-1.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openUserProfile(post.author_name);
                            }}
                            className="text-[15px] font-black hover:underline cursor-pointer"
                          >
                            @{post.author_name}
                          </button>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-sm">
                            {formatRelativeDate(post.created_at, post.date)}
                          </span>
                        </div>
                        {hasPhoto && (post.meditation_text || post.hard_part) && (
                          <p className="text-[13px] text-white/90 line-clamp-2 leading-snug">
                            {post.meditation_text || post.hard_part}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-amber-300 font-bold">
                          <span>📖 {post.qt_reference}</span>
                          {(post.tags || []).slice(0, 3).map((tg, i) => (
                            <span key={i} className="text-sky-300">#{tg}</span>
                          ))}
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: 홈 피드 & 목사님 권면 */}
        {(navTab === 'feed' || navTab === 'pastor') && (
          <div className="max-w-[920px] mx-auto px-0 sm:px-5 pt-0 sm:pt-5 flex items-start justify-center gap-7">
            <div className="w-full max-w-[540px] space-y-0 sm:space-y-4">
              {navTab === 'feed' && (
                <div className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} overflow-hidden`}>
                  <div className="px-3.5 py-3 flex items-center gap-3.5 overflow-x-auto hide-scrollbar">
                    <button
                      type="button"
                      onClick={() => openComposeModal(false)}
                      className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <div className={`w-[58px] h-[58px] rounded-full border ${hairline} ${bgSub} flex items-center justify-center relative overflow-visible`}>
                        <div className="w-full h-full rounded-full overflow-hidden">
                          {renderAvatarCircle(userName, myProfile.avatarUrl, 'w-full h-full', 'text-[18px]')}
                        </div>
                        <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-[13px] font-bold border-2 border-white dark:border-[#111318]">
                          +
                        </span>
                      </div>
                      <span className={`text-[11px] ${txtMuted} truncate w-16 text-center`}>내 스토리</span>
                    </button>

                    {stories.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setNavTab('shorts')}
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                      >
                        <div
                          className={`p-[2px] rounded-full transition-transform group-hover:scale-105 ${
                            st.is_pastor_notice
                              ? 'bg-gradient-to-tr from-[#D97706] via-[#F59E0B] to-[#F43F5E]'
                              : 'bg-gradient-to-tr from-[#F59E0B] via-[#EC4899] to-[#8B5CF6]'
                          }`}
                        >
                          <div className={`w-[54px] h-[54px] rounded-full ${bgCard} p-[2px] overflow-hidden`}>
                            {renderAvatarCircle(st.author_name, st.authorAvatar || st.images?.[0], 'w-full h-full', 'text-[15px]')}
                          </div>
                        </div>
                        <span className={`text-[11px] truncate w-16 text-center ${st.is_pastor_notice ? 'font-bold text-[#D97706]' : txtMuted}`}>
                          {st.is_pastor_notice ? '목사님' : st.author_name}
                        </span>
                      </button>
                    ))}
                  </div>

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
                  <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-black/10">
                    {renderAvatarCircle(userName, myProfile.avatarUrl, 'w-full h-full', 'text-[16px]')}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-bold block truncate">{userName}</span>
                    <span className={`text-[11.5px] ${txtMuted} block truncate`}>{myProfile.bio}</span>
                  </div>
                </button>
                <button type="button" onClick={() => openComposeModal(false)} className="text-[12px] font-bold text-[#3B82F6] hover:underline shrink-0 cursor-pointer">
                  글쓰기
                </button>
              </div>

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

        {/* TAB: 탐색 & 3열 갤러리 */}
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

        {/* ★ TAB: 풀 커스텀 프로필 (커버 배너 · 프로필 사진 · 상태 뱃지 · 인생 말씀 · 3탭) */}
        {navTab === 'profile' && (
          <div className="max-w-[820px] mx-auto px-0 sm:px-5 pt-0 sm:pt-5">
            <div className={`${bgCard} sm:rounded-2xl border-b sm:border ${hairline} overflow-hidden`}>
              {/* 커버 배너 영역 */}
              <div
                style={
                  isMyProfile && myProfile.coverImageUrl
                    ? { backgroundImage: `url(${myProfile.coverImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                    : { background: activeCoverObj.css }
                }
                className="relative h-32 sm:h-40 w-full flex items-start justify-between p-3.5"
              >
                <div className="flex items-center gap-2">
                  {!isMyProfile && (
                    <button type="button" onClick={() => setNavTab('feed')} className="p-1.5 rounded-full bg-black/45 text-white cursor-pointer">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white text-[11.5px] font-bold">
                    {isMyProfile ? (myProfile.cellName || '좋은나무교회') : `${activeProfileName} 성도`}
                  </span>
                </div>

                {isMyProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDraft(myProfile);
                      setShowProfileEditModal(true);
                    }}
                    className="px-3 py-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>프로필 꾸미기</span>
                  </button>
                )}
              </div>

              <div className="px-5 pb-5 space-y-4">
                {/* 아바타 + 통계 */}
                <div className="flex items-end justify-between gap-4 -mt-10 sm:-mt-12 relative z-10">
                  <div className="relative">
                    <div className={`w-[84px] h-[84px] sm:w-[96px] sm:h-[96px] rounded-full p-1 ${bgCard} shadow-xl`}>
                      <div className="w-full h-full rounded-full overflow-hidden">
                        {renderAvatarCircle(activeProfileName, isMyProfile ? myProfile.avatarUrl : '', 'w-full h-full', 'text-[28px]')}
                      </div>
                    </div>
                    {isMyProfile && myProfile.statusBadge && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-full bg-[#0D9488] text-white text-[10px] font-bold shadow">
                        {myProfile.statusBadge}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 grid grid-cols-3 text-center max-w-xs pt-10">
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profilePosts.length}</span>
                      <span className={`text-[11.5px] ${txtMuted}`}>게시물</span>
                    </div>
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profileTotalLikes}</span>
                      <span className={`text-[11.5px] ${txtMuted}`}>받은 아멘</span>
                    </div>
                    <div>
                      <span className="text-[17px] font-bold block tabular-nums">{profileUniqueDays}일</span>
                      <span className={`text-[11.5px] ${txtMuted}`}>누적 묵상</span>
                    </div>
                  </div>
                </div>

                {/* 이름 · 소개 · 인생 말씀 카드 */}
                <div className="space-y-2 pt-1">
                  <div>
                    <span className="text-[16px] font-black block">{activeProfileName}</span>
                    <p className={`text-[13px] leading-snug ${txtMuted} whitespace-pre-wrap mt-0.5`}>
                      {isMyProfile ? myProfile.bio : `${activeProfileName} 성도의 누적 큐티 묵상 아카이브`}
                    </p>
                  </div>

                  {isMyProfile && myProfile.lifeVerse && (
                    <div className={`p-3 rounded-xl border ${hairline} ${bgSub} text-[12.5px] flex items-start gap-2`}>
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="font-semibold leading-snug">{myProfile.lifeVerse}</span>
                    </div>
                  )}
                </div>

                {/* 프로필 3탭 (게시물 / 저장함 / 함께 기도) */}
                <div className={`grid ${isMyProfile ? 'grid-cols-3' : 'grid-cols-1'} border-t border-b ${hairline} -mx-5`}>
                  <button
                    type="button"
                    onClick={() => setProfileSubTab('posts')}
                    className={`py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-bold border-b-2 cursor-pointer ${
                      profileSubTab === 'posts' ? `border-current ${txtMain}` : `border-transparent ${txtMuted}`
                    }`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                    <span>게시물</span>
                  </button>
                  {isMyProfile && (
                    <>
                      <button
                        type="button"
                        onClick={() => setProfileSubTab('saved')}
                        className={`py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-bold border-b-2 cursor-pointer ${
                          profileSubTab === 'saved' ? `border-current ${txtMain}` : `border-transparent ${txtMuted}`
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                        <span>저장함</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setProfileSubTab('prayed')}
                        className={`py-2.5 flex items-center justify-center gap-1.5 text-[12px] font-bold border-b-2 cursor-pointer ${
                          profileSubTab === 'prayed' ? `border-current ${txtMain}` : `border-transparent ${txtMuted}`
                        }`}
                      >
                        <HandHeart className="w-4 h-4" />
                        <span>기도함</span>
                      </button>
                    </>
                  )}
                </div>

                {(() => {
                  const gridItems =
                    profileSubTab === 'saved' && isMyProfile
                      ? profileSavedPosts
                      : profileSubTab === 'prayed' && isMyProfile
                      ? profilePrayedPosts
                      : profilePosts;
                  if (gridItems.length === 0) {
                    return (
                      <div className="py-16 text-center text-[13px] opacity-60">
                        {profileSubTab === 'saved'
                          ? '저장한 게시물이 없습니다.'
                          : profileSubTab === 'prayed'
                          ? '함께 기도하기로 담은 나눔이 없습니다.'
                          : '아직 올린 묵상 피드가 없습니다.'}
                      </div>
                    );
                  }
                  return (
                    <div className="grid grid-cols-3 gap-[2px] -mx-5">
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
          </div>
        )}
      </div>

      {/* [모바일 하단] 안전영역 글래스 탭바 */}
      <nav
        style={{
          backgroundColor: isDark || navTab === 'shorts' ? 'rgba(15, 17, 23, 0.96)' : 'rgba(255, 255, 255, 0.96)',
          color: isDark || navTab === 'shorts' ? '#FFFFFF' : '#111827',
          borderColor: isDark || navTab === 'shorts' ? 'rgba(255, 255, 255, 0.14)' : '#EAECEF'
        }}
        className="lg:hidden shrink-0 border-t backdrop-blur-xl pb-[env(safe-area-inset-bottom)] z-30"
      >
        <div className="h-[54px] grid grid-cols-5 items-center">
          <button type="button" onClick={() => setNavTab('feed')} className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'feed' ? 'opacity-100' : 'opacity-55'}`}>
            <Home className={`w-[22px] h-[22px] ${navTab === 'feed' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">홈</span>
          </button>

          <button type="button" onClick={() => setNavTab('shorts')} className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'shorts' ? 'opacity-100 text-amber-400' : 'opacity-55'}`}>
            <Play className={`w-[22px] h-[22px] ${navTab === 'shorts' ? 'fill-current' : ''}`} />
            <span className="text-[9.5px] font-semibold">숏폼</span>
          </button>

          <button type="button" onClick={() => openComposeModal(false)} className="flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer">
            <PlusSquare className="w-[24px] h-[24px] stroke-[2]" />
            <span className="text-[9.5px] font-semibold">올리기</span>
          </button>

          <button type="button" onClick={() => setNavTab('explore')} className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'explore' ? 'opacity-100' : 'opacity-55'}`}>
            <Search className={`w-[22px] h-[22px] ${navTab === 'explore' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
            <span className="text-[9.5px] font-semibold">탐색</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setProfileTargetUser(null);
              setNavTab('profile');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 h-full cursor-pointer ${navTab === 'profile' && isMyProfile ? 'opacity-100' : 'opacity-55'}`}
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
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${bgCard} ${txtMain} flex flex-col max-h-[84dvh] overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]`}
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
                          <div className="w-7 h-7 rounded-full overflow-hidden shrink-0">
                            {renderAvatarCircle(c.author_name, '', 'w-full h-full', 'text-[11px]')}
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

      {/* 크리에이터 스튜디오 글쓰기 모달 */}
      {showWriteModal && (
        <div onClick={() => setShowWriteModal(false)} className="fixed inset-0 z-[99999] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-[780px] rounded-t-3xl sm:rounded-2xl border ${hairline} ${bgCard} ${txtMain} flex flex-col max-h-[92dvh] overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]`}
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

                <div className="flex items-center justify-between gap-2">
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
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {EDITORIAL_THEMES.map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, cardTheme: th.id }))}
                          style={{ backgroundColor: th.swatch }}
                          title={th.label}
                          className={`w-5 h-5 rounded-full cursor-pointer border transition-transform ${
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

      {/* ★ 풀 커스텀 프로필 편집 모달 */}
      {showProfileEditModal && (
        <div onClick={() => setShowProfileEditModal(false)} className="fixed inset-0 z-[99999] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${bgCard} ${txtMain} p-5 space-y-4 max-h-[90dvh] overflow-y-auto hide-scrollbar pb-[env(safe-area-inset-bottom)]`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[15.5px]">내 프로필 자유 커스텀</span>
              <button type="button" onClick={() => setShowProfileEditModal(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <input ref={avatarInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />

            {/* 아바타 사진 업로드 */}
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full overflow-hidden border border-black/15 shrink-0">
                {profileDraft.avatarUrl ? (
                  <img src={profileDraft.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full ${bgSub} flex items-center justify-center text-xl font-bold`}>{userName.charAt(0)}</div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" /> 프로필 사진 변경
                </button>
                {profileDraft.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setProfileDraft((p) => ({ ...p, avatarUrl: '' }))}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-500 text-[12px] font-bold cursor-pointer"
                  >
                    사진 제거
                  </button>
                )}
              </div>
            </div>

            {/* 커버 배너 (사진 업로드 + 6종 그라데이션 프리셋) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[12px] font-bold ${txtMuted}`}>커버 배너 꾸미기</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="text-[11.5px] font-bold text-[#3B82F6] cursor-pointer"
                  >
                    배경 사진 올리기
                  </button>
                  {profileDraft.coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setProfileDraft((p) => ({ ...p, coverImageUrl: '' }))}
                      className="text-[11.5px] font-bold text-rose-500 cursor-pointer"
                    >
                      초기화
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {PROFILE_COVER_PRESETS.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => setProfileDraft((p) => ({ ...p, coverPreset: cp.id, coverImageUrl: '' }))}
                    style={{ background: cp.css }}
                    title={cp.label}
                    className={`h-8 rounded-lg cursor-pointer border-2 ${
                      !profileDraft.coverImageUrl && profileDraft.coverPreset === cp.id ? 'border-[#3B82F6] scale-105' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* 상태 뱃지 */}
            <div className="space-y-1.5">
              <span className={`text-[12px] font-bold ${txtMuted} block`}>상태 뱃지</span>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_BADGE_PRESETS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProfileDraft((p) => ({ ...p, statusBadge: st }))}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      profileDraft.statusBadge === st ? 'bg-[#0D9488] text-white' : `${bgSub} ${txtMuted}`
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <span className={`text-[12px] font-bold ${txtMuted} block mb-1`}>소속 목장 / 부서</span>
                <input
                  type="text"
                  value={profileDraft.cellName || ''}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, cellName: e.target.value }))}
                  placeholder="예: 좋은나무 청년부 / 사랑목장"
                  className={`w-full px-3 py-2 rounded-xl text-[13px] outline-none ${bgSub} ${txtMain} select-text`}
                />
              </div>

              <div>
                <span className={`text-[12px] font-bold ${txtMuted} block mb-1`}>나의 인생 말씀</span>
                <input
                  type="text"
                  value={profileDraft.lifeVerse || ''}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, lifeVerse: e.target.value }))}
                  placeholder="예: 여호와는 나의 목자시니... (시 23:1)"
                  className={`w-full px-3 py-2 rounded-xl text-[13px] outline-none ${bgSub} ${txtMain} select-text`}
                />
              </div>

              <div>
                <span className={`text-[12px] font-bold ${txtMuted} block mb-1`}>한 줄 소개</span>
                <textarea
                  rows={2}
                  value={profileDraft.bio || ''}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="나를 소개하는 신앙 고백이나 소개를 적어주세요..."
                  className={`w-full p-3 rounded-xl text-[13px] outline-none resize-none ${bgSub} ${txtMain} select-text`}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveProfile}
              className="w-full py-2.5 rounded-xl bg-[#111827] dark:bg-white text-white dark:text-[#111827] text-[13.5px] font-bold cursor-pointer"
            >
              프로필 저장하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}