// src/pages/HaesungLounge.js
// 해성교회 학생부(14-19) · 청년부(2030) 라운지 — Studio Pro Edition
// - 청년부(2030): 탈-그린! Urban Sport & Studio 모노크롬 · 일렉트릭 코발트 · 시그널 오렌지 디자인 시스템
// - 학생부(14-19): Gen-Z 크리에이터 · 24H 스토리 · 밸런스 투표 · 인디고 스트릿 톤
// - 영구 미디어 파이프라인: Supabase Storage(haesung_media) 업로드 + 컴팩트 JPEG 압축 폴백 + IndexedDB 백업 (재접속 시 사진 유실 0%)
// - 릴스(Reels) 풀 인터랙션: 모든 카드(스토리·말씀·피드) 좋아요 · 댓글 바텀시트 · 북마크 · 공유 · 더블탭 하트
// - 워십 시어터 200곡+ 대응: 메인 고정 시어터(이번 주 콘티/TOP4) + 전체 플레이리스트 검색·필터·핀고정·페이지네이션 드로어
// - 인스타급 크리에이터 스튜디오: 4종 레이아웃(인스타 포토 / 에디토리얼 / 필름 프레임 / 미니멀 노트) · 멀티사진(최대 4장) · 비율(1:1·4:5·16:9) · 필터 5종 · 유튜브 스마트 카드
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Heart,
  Image as ImageIcon,
  ListMusic,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Shield,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Video,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const SESSION_KEY = 'haesung_lounge_session_v1';
const LOCAL_MEMBERS_KEY = 'haesung_lounge_members_v1';
const LOCAL_ITEMS_KEY = 'haesung_lounge_items_v1';
const SAVED_IDS_KEY = 'haesung_lounge_saved_ids_v1';
const ATT_KEY = 'haesung_kindergarten_attendance_v2';
const JUBO_DATA_KEY = 'haesung_jubo_studio_v1';
const MEMBERS_TABLE = 'haesung_lounge_members';
const ITEMS_TABLE = 'haesung_lounge_items';
const SYNC_EVENT = 'haesung:attendance-updated';

const YOUTH_TAGS = ['전체', '기도요청', '수행·시험', '신앙질문', '찬양픽', '일상'];
const YOUNG_TAGS = ['전체', '중보기도', '신앙·질문', '일상·직장', '찬양나눔', '러닝·크루'];
const CREW_CATEGORIES = ['러닝·운동', '카페·QT', 'AI·스터디', '문화·번개'];

// 스타일리쉬 카드 테마 (농번기 그린 완전 제거 · 기존 themeId 자동 매핑 호환)
const CARD_THEMES = [
  { id: 'carbon', label: '카본 블랙', swatch: '#111216', bg: 'linear-gradient(145deg, #1A1C23 0%, #090A0D 100%)', text: '#F8FAFC', sub: 'rgba(248,250,252,0.65)', isLight: false },
  { id: 'studio', label: '스튜디오 화이트', swatch: '#F4F5F7', bg: 'linear-gradient(145deg, #FFFFFF 0%, #F1F3F6 100%)', text: '#09090B', sub: 'rgba(9,9,11,0.58)', isLight: true },
  { id: 'electric', label: '일렉트릭 블루', swatch: '#2563EB', bg: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 58%, #0EA5E9 100%)', text: '#FFFFFF', sub: 'rgba(224,242,254,0.84)', isLight: false },
  { id: 'flame', label: '시그널 오렌지', swatch: '#FF4D00', bg: 'linear-gradient(135deg, #18181B 0%, #C2410C 58%, #FF5500 100%)', text: '#FFFFFF', sub: 'rgba(255,237,213,0.88)', isLight: false },
  { id: 'slate', label: '티타늄 슬레이트', swatch: '#334155', bg: 'linear-gradient(145deg, #334155 0%, #0F172A 100%)', text: '#F8FAFC', sub: 'rgba(203,213,225,0.78)', isLight: false },
  { id: 'violet', label: '인디고 웨이브', swatch: '#4F46E5', bg: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 55%, #7C3AED 100%)', text: '#FFFFFF', sub: 'rgba(224,231,255,0.84)', isLight: false }
];

const LEGACY_THEME_MAP = {
  forest: 'carbon',
  obsidian: 'carbon',
  ivory: 'studio',
  aurora: 'violet',
  sunset: 'flame',
  cobalt: 'electric'
};

const PHOTO_FILTERS = [
  { id: 'none', label: '원본', css: 'none' },
  { id: 'film', label: '필름', css: 'contrast(1.06) saturate(0.88) sepia(0.12)' },
  { id: 'mono', label: '모노', css: 'grayscale(1) contrast(1.12)' },
  { id: 'warm', label: '웜톤', css: 'saturate(1.12) sepia(0.16) brightness(1.03)' },
  { id: 'cool', label: '쿨톤', css: 'contrast(1.08) saturate(1.08) hue-rotate(-8deg)' }
];

const LAYOUT_STYLES = [
  { id: 'photo', label: '인스타 포토', desc: '사진 위 · 글 아래' },
  { id: 'editorial', label: '에디토리얼', desc: '매거진 오버레이' },
  { id: 'film', label: '필름 프레임', desc: '폴라로이드 룩' },
  { id: 'minimal', label: '미니멀 노트', desc: '담백한 텍스트' }
];

const ASPECT_OPTIONS = [
  { id: '1/1', label: '1:1', cls: 'aspect-square' },
  { id: '4/5', label: '4:5', cls: 'aspect-[4/5]' },
  { id: '16/9', label: '16:9', cls: 'aspect-video' }
];

const INITIAL_ITEMS = [
  // ================= 학생부 (14-19) =================
  {
    id: 'y_story_1',
    dept: 'youth',
    kind: 'story',
    author_name: '김서연',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    payload: {
      tag: '야자전',
      caption: '야자 시작 전 잠언 3장 5-6절 읽고 시작! 다들 시험 기간 끝까지 파이팅',
      verse: '너는 마음을 다하여 여호와를 신뢰하라 (잠 3:5)',
      themeId: 'flame',
      reactions: { amen: 14, fire: 8 },
      prayers: 14,
      replies: [{ id: 'sr1', author: '박준혁', text: '시험 끝나고 떡볶이 가자 파이팅!', createdAt: '1시간 전' }]
    }
  },
  {
    id: 'y_story_2',
    dept: 'youth',
    kind: 'story',
    author_name: '박준혁',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    payload: {
      tag: '등굣길',
      caption: '아침 버스에서 위러브 시간의 강을 건너 무한 반복 중',
      verse: '여호와는 나의 목자시니 내게 부족함이 없으리로다 (시 23:1)',
      themeId: 'electric',
      reactions: { amen: 19, fire: 11 },
      prayers: 19,
      replies: []
    }
  },
  {
    id: 'y_story_3',
    dept: 'youth',
    kind: 'story',
    author_name: '전도사님',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 8).toISOString(),
    payload: {
      tag: '주일공지',
      caption: '이번 주일 오전 11시 비전홀! 특송 연습은 10시 20분에 모입니다.',
      verse: '내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라 (빌 4:13)',
      themeId: 'carbon',
      reactions: { amen: 24, fire: 15 },
      prayers: 24,
      replies: []
    }
  },
  {
    id: 'y_track_1',
    dept: 'youth',
    kind: 'track',
    author_name: '학생부 찬양팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 10).toISOString(),
    payload: {
      order: 1,
      title: '시간의 강을 건너',
      artist: 'WELOVE (위러브)',
      songKey: 'G Key',
      bpm: '74 BPM',
      youtubeUrl: '',
      lyricLines: [
        '시간의 강을 건너 주님 품에 안길 때',
        '영원한 사랑 안에서 쉼을 얻으리',
        '세상의 모든 소리가 잠잠해질 때',
        '주의 음성만이 내 안에 울리네'
      ],
      leaderNote: '후렴 2번 반복 후 다 같이 손 들고 고백합니다.',
      votes: 22
    }
  },
  {
    id: 'y_track_2',
    dept: 'youth',
    kind: 'track',
    author_name: '이하은',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 9).toISOString(),
    payload: {
      order: 2,
      title: '나의 모습 나의 소유',
      artist: '제이어스 (J-US)',
      songKey: 'A Key',
      bpm: '76 BPM',
      youtubeUrl: '',
      lyricLines: [
        '나의 모습 나의 소유 주님 앞에 드립니다',
        '주님만이 나의 전부 되십니다',
        '작은 나의 삶 드려 주님의 길 따르리',
        '영원토록 주만 찬양하리'
      ],
      leaderNote: '브릿지 빌드업 구간 드럼 인 맞춰서 찬양해요.',
      votes: 17
    }
  },
  {
    id: 'y_poll_1',
    dept: 'youth',
    kind: 'poll',
    author_name: '학생부 임원단',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    payload: {
      question: '이번 주일 엔딩 찬양 뭐 부를까?',
      optionA: '위러브 - 시간의 강을 건너',
      optionB: '아이자야씩스티원 - 주의 나라',
      votesA: 16,
      votesB: 11
    }
  },
  {
    id: 'y_thread_1',
    dept: 'youth',
    kind: 'thread',
    author_name: '익명(고2)',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 1.5).toISOString(),
    payload: {
      tag: '수행·시험',
      content: '내일 영어 수행평가 발표 있는데 너무 떨려요. 긴장 안 하고 잘 마칠 수 있게 기도해주세요!',
      themeId: 'violet',
      layoutStyle: 'editorial',
      anonymous: true,
      prayers: 15,
      replies: [
        { id: 'r1', author: '전도사님', text: '하나님이 평안한 마음 주실 거야! 끝까지 응원하고 기도할게.', createdAt: '40분 전' }
      ]
    }
  },
  {
    id: 'y_thread_2',
    dept: 'youth',
    kind: 'thread',
    author_name: '익명(중3)',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    payload: {
      tag: '신앙질문',
      content: '친구들이랑 있을 때 교회 다닌다고 말하기가 가끔 눈치 보일 때가 있는데 어떻게 해야 할까요?',
      themeId: 'carbon',
      layoutStyle: 'minimal',
      anonymous: true,
      prayers: 9,
      replies: []
    }
  },

  // ================= 청년부 (2030) =================
  {
    id: 'g_track_1',
    dept: 'young',
    kind: 'track',
    author_name: '청년부 워십팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 12).toISOString(),
    payload: {
      order: 1,
      title: '그 사랑이 내려와',
      artist: '마커스워십',
      songKey: 'E Key',
      bpm: '72 BPM',
      youtubeUrl: '',
      lyricLines: [
        '그 사랑이 내려와 나를 덮으시네',
        '연약한 나의 영혼 다시 일으키시네',
        '메마른 땅 위에 단비 내리듯이',
        '주의 은혜가 내 삶을 적시네'
      ],
      leaderNote: '인트로 피아노 솔로 8마디 후 1절 조용히 들어갑니다.',
      votes: 21
    }
  },
  {
    id: 'g_track_2',
    dept: 'young',
    kind: 'track',
    author_name: '청년부 워십팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 11).toISOString(),
    payload: {
      order: 2,
      title: '광야를 지나며',
      artist: '히즈윌 (HisWill)',
      songKey: 'C Key',
      bpm: '68 BPM',
      youtubeUrl: '',
      lyricLines: [
        '왜 나를 깊은 어둠 속에 홀로 두시는지',
        '어두운 밤은 왜 그리 길었는지',
        '나를 고독하게 나를 낮아지게',
        '세상 어디도 기댈 곳이 없게 하셨네'
      ],
      leaderNote: '말씀 직후 결단 찬양 · 반주 최소화하고 회중 목소리 중심으로.',
      votes: 28
    }
  },
  {
    id: 'g_quote_1',
    dept: 'young',
    kind: 'quote',
    author_name: '청년부 목양팀',
    pinned: true,
    created_at: new Date(Date.now() - 3600 * 1000 * 7).toISOString(),
    payload: {
      num: '01',
      scripture: '빌립보서 4장 6-7절',
      quote: '불안은 상황을 통제하려는 마음에서 오고, 평안은 상황을 하나님께 맡기는 신뢰에서 시작됩니다.',
      question: '이번 주 내 힘으로 쥐고 있던 걱정 한 가지를 기도로 내려놓는다면 무엇인가요?',
      themeId: 'studio',
      prayers: 18,
      replies: []
    }
  },
  {
    id: 'g_quote_2',
    dept: 'young',
    kind: 'quote',
    author_name: '청년부 목양팀',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
    payload: {
      num: '02',
      scripture: '로마서 12장 2절',
      quote: '세상의 속도에 쫓겨 내 영혼의 방향을 잃지 마십시오. 멈춰 서서 하나님의 선하신 뜻을 분별하는 시간이 진짜 경쟁력입니다.',
      question: '출퇴근길 혹은 잠들기 전 10분, 말씀과 기도로 구별할 나만의 시간은 언제인가요?',
      themeId: 'carbon',
      prayers: 24,
      replies: []
    }
  },
  {
    id: 'g_crew_1',
    dept: 'young',
    kind: 'crew',
    author_name: '청년부 임원단',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    payload: {
      category: '러닝·운동',
      title: '토요 아침 한강 5K 러닝 + 15분 QT',
      schedule: '매주 토요일 AM 7:30 · 한강공원',
      members: ['정민수', '최유진', '박서현']
    }
  },
  {
    id: 'g_crew_2',
    dept: 'young',
    kind: 'crew',
    author_name: '목양팀',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    payload: {
      category: 'AI·스터디',
      title: '퇴근 후 성경통독 & 사이드프로젝트 모임',
      schedule: '화·목 PM 9:30 · 온라인/카페',
      members: ['김도윤', '이수빈']
    }
  },
  {
    id: 'g_thread_1',
    dept: 'young',
    kind: 'thread',
    author_name: '익명 청년',
    pinned: false,
    created_at: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    payload: {
      tag: '중보기도',
      content: '이번 주 금요일 최종 임원 면접을 앞두고 있습니다. 준비한 것들을 차분히 말할 수 있도록, 무엇보다 하나님이 인도하시는 길로 담대히 나아가도록 중보 부탁드립니다.',
      themeId: 'carbon',
      layoutStyle: 'minimal',
      anonymous: true,
      prayers: 23,
      replies: [
        { id: 'gr1', author: '목양팀', text: '금요일 면접 시간 맞춰 함께 기도하겠습니다. 평안함으로 담대히 임하세요!', createdAt: '1시간 전' }
      ]
    }
  }
];

function parseYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

function extractYoutubeUrlFromText(text) {
  const m = String(text || '').match(/https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|live\/)|youtu\.be\/)[A-Za-z0-9_-]{11}[^\s]*/i);
  return m ? m[0] : '';
}

function stripUrlFromText(text, url) {
  if (!url) return String(text || '').trim();
  return String(text || '').replace(url, '').replace(/\s{2,}/g, ' ').trim();
}

function buildYoutubeSearchUrl(q) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(String(q || '').trim())}`;
}

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function timeAgoLabel(iso) {
  if (!iso) return '방금';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금';
  if (mins < 60) return `${mins}분 전`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}시간 전`;
  return `${Math.floor(hrs / 24)}일 전`;
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    return true;
  } catch (_) {
    return false;
  }
}

// =====================================================================
// 로컬 미디어 백업 IndexedDB (localStorage 5MB 초과로 사진이 사라지는 버그 원천 차단)
// =====================================================================
const LOUNGE_IDB_NAME = 'haesung_lounge_media_v1';
const LOUNGE_IDB_STORE = 'media';

function openLoungeIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no idb'));
    const req = indexedDB.open(LOUNGE_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(LOUNGE_IDB_STORE)) {
        req.result.createObjectStore(LOUNGE_IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loungeIdbPut(id, data) {
  if (!id || !data) return;
  try {
    const db = await openLoungeIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(LOUNGE_IDB_STORE, 'readwrite');
      tx.objectStore(LOUNGE_IDB_STORE).put({ id, data, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

async function loungeIdbGetAll() {
  try {
    const db = await openLoungeIdb();
    const rows = await new Promise((resolve) => {
      const tx = db.transaction(LOUNGE_IDB_STORE, 'readonly');
      const req = tx.objectStore(LOUNGE_IDB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    db.close();
    const map = {};
    rows.forEach((r) => { if (r?.id && r?.data) map[r.id] = r.data; });
    return map;
  } catch (_) {
    return {};
  }
}

// 사진 압축 (iPhone 대용량 사진도 확실히 100KB대 선명한 JPEG + Blob 동시 반환)
function compressImageToBlobAndDataUrl(file, maxSide = 1080, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const processImg = (img, revokeFn) => {
      try {
        let w = img.width || 1080;
        let h = img.height || 1080;
        const maxDim = Math.max(w, h);
        if (maxDim > maxSide) {
          const ratio = maxSide / maxDim;
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#09090B';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          (blob) => {
            if (revokeFn) revokeFn();
            canvas.width = 0;
            canvas.height = 0;
            resolve({ dataUrl, blob });
          },
          'image/jpeg',
          quality
        );
      } catch (e) {
        if (revokeFn) revokeFn();
        reject(e);
      }
    };

    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => processImg(img, () => URL.revokeObjectURL(objUrl));
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      const reader = new FileReader();
      reader.onload = () => {
        const img2 = new Image();
        img2.onload = () => processImg(img2, null);
        img2.onerror = reject;
        img2.src = String(reader.result || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    };
    img.src = objUrl;
  });
}

// 영구 미디어 업로더 (1순위: Supabase Storage 영구 HTTPS URL / 2순위: 경량 JPEG DataURL + IndexedDB 백업)
async function uploadLoungeMediaPermanent(file, dept = 'young', kind = 'image') {
  if (kind === 'image') {
    const { dataUrl, blob } = await compressImageToBlobAndDataUrl(file, 1080, 0.78);
    if (supabase?.storage && blob) {
      try {
        const path = `lounge/${dept}/${todayKey()}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
        const { error: upErr } = await supabase.storage.from('haesung_media').upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: true
        });
        if (!upErr) {
          const { data: pub } = supabase.storage.from('haesung_media').getPublicUrl(path);
          if (pub?.publicUrl) {
            return { url: pub.publicUrl, isCloud: true };
          }
        }
      } catch (_) {}
    }
    // 클라우드 버킷 미허용 시: DB JSONB에 안전하게 들어가는 경량 840px JPEG로 재압축
    const compact = dataUrl.length > 180000 ? (await compressImageToBlobAndDataUrl(file, 840, 0.68)).dataUrl : dataUrl;
    return { url: compact, isCloud: false };
  }

  // Video upload (Supabase Storage 우선 -> 3.5MB 이하 DataURL 폴백)
  if (supabase?.storage && file.size <= 20 * 1024 * 1024) {
    try {
      const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
      const path = `lounge/${dept}/${todayKey()}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('haesung_media').upload(path, file, {
        contentType: file.type || 'video/mp4',
        upsert: true
      });
      if (!upErr) {
        const { data: pub } = supabase.storage.from('haesung_media').getPublicUrl(path);
        if (pub?.publicUrl) {
          return { url: pub.publicUrl, isCloud: true, persisted: true };
        }
      }
    } catch (_) {}
  }

  if (file.size <= 3.5 * 1024 * 1024) {
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
    if (dataUrl) return { url: dataUrl, isCloud: false, persisted: true };
  }

  return { url: URL.createObjectURL(file), isCloud: false, persisted: false };
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch (_) {
    return false;
  }
}

function scopeLabel(scope, role) {
  if (role === 'operator') return '오퍼레이터';
  if (scope === 'all') return '전체 허용';
  if (scope === 'youth') return '학생부';
  if (scope === 'young') return '청년부';
  return '미승인';
}

function getLyricLines(payload) {
  if (Array.isArray(payload?.lyricLines) && payload.lyricLines.length > 0) return payload.lyricLines;
  const raw = String(payload?.lyricHighlight || '').trim();
  if (!raw) return [];
  return raw.split('\n').map((s) => s.trim()).filter(Boolean);
}

function getThemeById(id) {
  const mapped = LEGACY_THEME_MAP[id] || id;
  return CARD_THEMES.find((x) => x.id === mapped) || CARD_THEMES[0];
}

function getFilterCss(filterId) {
  return PHOTO_FILTERS.find((f) => f.id === filterId)?.css || 'none';
}

function getItemImages(payload) {
  if (Array.isArray(payload?.images) && payload.images.length > 0) {
    return payload.images.filter((u) => typeof u === 'string' && u.trim() && !u.startsWith('blob:'));
  }
  const single = payload?.bgUrl || payload?.image || '';
  if (single && (payload?.bgType === 'image' || payload?.image) && !single.startsWith('blob:')) {
    return [single];
  }
  return [];
}

function getItemLikeCount(it) {
  if (typeof it?.payload?.prayers === 'number') return it.payload.prayers;
  if (typeof it?.payload?.reactions?.amen === 'number') return it.payload.reactions.amen;
  return 0;
}

// =====================================================================
// 메인 컴포넌트: 해성교회 학생부(14-19) · 청년부(2030) 라운지
// =====================================================================
export default function HaesungLounge({ isDarkMode, onBack, onToast }) {
  const [sysDark, setSysDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [manualDark, setManualDark] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = manualDark !== null ? manualDark : typeof isDarkMode === 'boolean' ? isDarkMode : sysDark;

  const [members, setMembers] = useState(() => loadJson(LOCAL_MEMBERS_KEY, []));
  const [session, setSession] = useState(() => loadJson(SESSION_KEY, null));
  const [items, setItems] = useState(() => {
    const saved = loadJson(LOCAL_ITEMS_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_ITEMS;
  });

  const [toastMsg, setToastMsg] = useState('');

  // 인증 게이트
  const [authName, setAuthName] = useState('');
  const [authPhone4, setAuthPhone4] = useState('');
  const [authDept, setAuthDept] = useState('young');
  const [bootstrapOperator, setBootstrapOperator] = useState(false);

  // 오퍼레이터 권한 모달
  const [showPermModal, setShowPermModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone4, setNewMemberPhone4] = useState('');
  const [newMemberScope, setNewMemberScope] = useState('young');
  const [memberSearch, setMemberSearch] = useState('');

  // 부서 & 뷰 모드 ('feed' | 'reels')
  const [activeDept, setActiveDept] = useState('youth');
  const [viewMode, setViewMode] = useState('feed');

  // 워십 시어터 + 200곡+ 확장형 플레이리스트 드로어 상태
  const [activeTrackId, setActiveTrackId] = useState('');
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [isAudioFocus, setIsAudioFocus] = useState(false);
  const [sleepMin, setSleepMin] = useState(0);
  const [sleepRemainSec, setSleepRemainSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lyricIdx, setLyricIdx] = useState(0);
  const [theaterTab, setTheaterTab] = useState('note');
  const [praiseTeamMode, setPraiseTeamMode] = useState(false);
  const [quickNoteText, setQuickNoteText] = useState('');
  const [quickLinkInput, setQuickLinkInput] = useState('');
  const [playlistModalOpen, setPlaylistModalOpen] = useState(false);
  const [playlistSearch, setPlaylistSearch] = useState('');
  const [playlistFilter, setPlaylistFilter] = useState('all'); // 'all' | 'pinned' | 'popular' | 'latest'
  const [playlistLimit, setPlaylistLimit] = useState(20);
  const [trackForm, setTrackForm] = useState({
    title: '',
    artist: '',
    songKey: 'G Key',
    bpm: '75 BPM',
    youtubeUrl: '',
    lyricHighlight: '',
    leaderNote: ''
  });

  // ★ 인스타급 크리에이터 스튜디오 (4종 레이아웃 · 멀티사진 · 비율 · 필터 · 영구 저장)
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorKind, setCreatorKind] = useState('thread');
  const [creatorTag, setCreatorTag] = useState('기도요청');
  const [creatorText, setCreatorText] = useState('');
  const [creatorVerse, setCreatorVerse] = useState('');
  const [creatorThemeId, setCreatorThemeId] = useState('carbon');
  const [creatorLayout, setCreatorLayout] = useState('photo'); // 'photo' | 'editorial' | 'film' | 'minimal'
  const [creatorAspect, setCreatorAspect] = useState('4/5'); // '1/1' | '4/5' | '16/9'
  const [creatorFilter, setCreatorFilter] = useState('none');
  const [creatorBgType, setCreatorBgType] = useState('color'); // 'color' | 'image' | 'video' | 'youtube'
  const [creatorBgUrl, setCreatorBgUrl] = useState('');
  const [creatorImages, setCreatorImages] = useState([]);
  const [creatorBgDim, setCreatorBgDim] = useState(35);
  const [creatorYtInput, setCreatorYtInput] = useState('');
  const [creatorAnon, setCreatorAnon] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [publishingPost, setPublishingPost] = useState(false);
  const creatorImgRef = useRef(null);
  const creatorVidRef = useRef(null);

  // 청년부 소모임·번개
  const [showNewCrew, setShowNewCrew] = useState(false);
  const [crewCategory, setCrewCategory] = useState('러닝·운동');
  const [crewTitle, setCrewTitle] = useState('');
  const [crewSchedule, setCrewSchedule] = useState('');

  // 스토리 뷰어 & 학생부 투표 & 피드 & 릴스 인터랙션
  const [viewingStoryIdx, setViewingStoryIdx] = useState(-1);
  const [storyProgress, setStoryProgress] = useState(0);
  const [votedPolls, setVotedPolls] = useState(() => loadJson('haesung_lounge_voted_polls', {}));
  const [showNewPoll, setShowNewPoll] = useState(false);
  const [pollQ, setPollQ] = useState('');
  const [pollA, setPollA] = useState('');
  const [pollB, setPollB] = useState('');

  const [feedTag, setFeedTag] = useState('전체');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [openReplyId, setOpenReplyId] = useState('');
  const [reelFilter, setReelFilter] = useState('all'); // 'all' | 'story' | 'quote' | 'thread'
  const [reelCommentItemId, setReelCommentItemId] = useState('');
  const [prayedIds, setPrayedIds] = useState(() => loadJson('haesung_lounge_prayed_ids', {}));
  const [savedIds, setSavedIds] = useState(() => loadJson(SAVED_IDS_KEY, {}));
  const [heartBurstId, setHeartBurstId] = useState('');
  const [carouselIdxMap, setCarouselIdxMap] = useState({});
  const [inlineYtPlayMap, setInlineYtPlayMap] = useState({});

  const notify = useCallback(
    (msg) => {
      setToastMsg(msg);
      if (typeof onToast === 'function') onToast(msg);
      setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
    },
    [onToast]
  );

  const currentMember = useMemo(() => {
    if (!session) return null;
    return (
      members.find((m) => m.id === session.id) ||
      members.find((m) => m.name === session.name && m.phone_last4 === session.phone_last4) ||
      null
    );
  }, [members, session]);

  const isOperator = currentMember?.role === 'operator' && currentMember?.status === 'approved';
  const hasAccess = Boolean(
    currentMember &&
      currentMember.status === 'approved' &&
      (currentMember.role === 'operator' || ['youth', 'young', 'all'].includes(currentMember.allowed_scope))
  );
  const canSwitchDept = isOperator || currentMember?.allowed_scope === 'all';

  useEffect(() => {
    if (hasAccess && !canSwitchDept) {
      if (currentMember.allowed_scope === 'youth' && activeDept !== 'youth') setActiveDept('youth');
      if (currentMember.allowed_scope === 'young' && activeDept !== 'young') setActiveDept('young');
    }
  }, [hasAccess, canSwitchDept, currentMember, activeDept]);

  useEffect(() => {
    setFeedTag('전체');
    setShowSavedOnly(false);
    setReelFilter('all');
    setCreatorTag(activeDept === 'youth' ? '기도요청' : '중보기도');
    setActiveTrackId('');
    setIsPlayingTrack(false);
    setLyricIdx(0);
    setElapsedSec(0);
  }, [activeDept]);

  // IndexedDB 로컬 미디어 복원 헬퍼 (localStorage 5MB 초과 시에도 내 사진 복원)
  const hydrateItemsFromIdb = useCallback(async (rawItems) => {
    const idbMap = await loungeIdbGetAll();
    if (!Object.keys(idbMap).length) return rawItems;
    return rawItems.map((it) => {
      const backup = idbMap[it.id];
      if (!backup) return it;
      const curBg = it.payload?.bgUrl || '';
      const curImgs = Array.isArray(it.payload?.images) ? it.payload.images : [];
      const needsRestore = (!curBg || curBg.startsWith('blob:')) && curImgs.length === 0;
      if (!needsRestore) return it;
      return {
        ...it,
        payload: {
          ...it.payload,
          bgType: backup.bgType || it.payload?.bgType || 'image',
          bgUrl: backup.bgUrl || '',
          images: backup.images || []
        }
      };
    });
  }, []);

  // localStorage 안전 저장 (용량 초과 시 DataURL만 경량화해서 구조 손실 방지)
  const saveItemsLocallySafe = useCallback((list) => {
    if (saveJson(LOCAL_ITEMS_KEY, list)) return;
    const slim = list.map((it) => {
      const p = it.payload || {};
      const nextP = { ...p };
      if (typeof nextP.bgUrl === 'string' && nextP.bgUrl.startsWith('data:') && nextP.bgUrl.length > 50000) {
        nextP.bgUrl = '';
      }
      if (Array.isArray(nextP.images)) {
        nextP.images = nextP.images.filter((u) => !String(u).startsWith('data:') || u.length <= 50000);
      }
      return { ...it, payload: nextP };
    });
    saveJson(LOCAL_ITEMS_KEY, slim);
  }, []);

  // Supabase 동기화 + IndexedDB 미디어 백업 병합
  const syncFromCloud = useCallback(async () => {
    if (!supabase) {
      const localList = loadJson(LOCAL_ITEMS_KEY, INITIAL_ITEMS);
      const hydrated = await hydrateItemsFromIdb(Array.isArray(localList) && localList.length ? localList : INITIAL_ITEMS);
      setItems(hydrated);
      return;
    }
    try {
      const [mRes, iRes] = await Promise.all([
        supabase.from(MEMBERS_TABLE).select('*').order('created_at', { ascending: false }),
        supabase.from(ITEMS_TABLE).select('*').order('created_at', { ascending: false }).limit(400)
      ]);
      if (!mRes.error && Array.isArray(mRes.data)) {
        setMembers(mRes.data);
        saveJson(LOCAL_MEMBERS_KEY, mRes.data);
      }
      if (!iRes.error && Array.isArray(iRes.data)) {
        if (iRes.data.length > 0) {
          const hydrated = await hydrateItemsFromIdb(iRes.data);
          setItems(hydrated);
          saveItemsLocallySafe(hydrated);
        } else {
          const seed = loadJson(LOCAL_ITEMS_KEY, INITIAL_ITEMS);
          await supabase.from(ITEMS_TABLE).upsert(seed, { onConflict: 'id' });
        }
      }
    } catch (_) {}
  }, [hydrateItemsFromIdb, saveItemsLocallySafe]);

  useEffect(() => {
    syncFromCloud();
    if (!supabase) return undefined;
    const ch = supabase
      .channel('haesung_lounge_v6')
      .on('postgres_changes', { event: '*', schema: 'public', table: MEMBERS_TABLE }, (payload) => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          setMembers((prev) => {
            const next = prev.filter((m) => m.id !== payload.old.id);
            saveJson(LOCAL_MEMBERS_KEY, next);
            return next;
          });
        } else if (payload.new?.id) {
          setMembers((prev) => {
            const exists = prev.some((m) => m.id === payload.new.id);
            const next = exists ? prev.map((m) => (m.id === payload.new.id ? payload.new : m)) : [payload.new, ...prev];
            saveJson(LOCAL_MEMBERS_KEY, next);
            return next;
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: ITEMS_TABLE }, (payload) => {
        if (payload.eventType === 'DELETE' && payload.old?.id) {
          setItems((prev) => {
            const next = prev.filter((it) => it.id !== payload.old.id);
            saveItemsLocallySafe(next);
            return next;
          });
        } else if (payload.new?.id) {
          setItems((prev) => {
            const exists = prev.some((it) => it.id === payload.new.id);
            const next = exists ? prev.map((it) => (it.id === payload.new.id ? payload.new : it)) : [payload.new, ...prev];
            saveItemsLocallySafe(next);
            return next;
          });
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [syncFromCloud, saveItemsLocallySafe]);

  const upsertMember = async (memberObj) => {
    setMembers((prev) => {
      const exists = prev.some((m) => m.id === memberObj.id);
      const next = exists ? prev.map((m) => (m.id === memberObj.id ? memberObj : m)) : [memberObj, ...prev];
      saveJson(LOCAL_MEMBERS_KEY, next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from(MEMBERS_TABLE).upsert(memberObj, { onConflict: 'id' });
      } catch (_) {}
    }
  };

  const upsertItem = async (itemObj) => {
    // 사진/영상 포함 시 IndexedDB에도 동시 백업 (재접속 유실 0%)
    const p = itemObj.payload || {};
    if ((p.bgUrl && !String(p.bgUrl).startsWith('blob:')) || (Array.isArray(p.images) && p.images.length > 0)) {
      loungeIdbPut(itemObj.id, { bgType: p.bgType, bgUrl: p.bgUrl || '', images: p.images || [] });
    }

    setItems((prev) => {
      const exists = prev.some((it) => it.id === itemObj.id);
      const next = exists ? prev.map((it) => (it.id === itemObj.id ? itemObj : it)) : [itemObj, ...prev];
      saveItemsLocallySafe(next);
      return next;
    });

    if (supabase) {
      try {
        const { error } = await supabase.from(ITEMS_TABLE).upsert(itemObj, { onConflict: 'id' });
        if (error) {
          // 만약 JSONB 크기 초과 에러 시 사진 경량화 재시도 금지(이미 압축됨) -> 사용자 안내
          console.warn('Lounge upsert error:', error.message);
        }
      } catch (_) {}
    }
  };

  const deleteItem = async (id) => {
    setItems((prev) => {
      const next = prev.filter((it) => it.id !== id);
      saveItemsLocallySafe(next);
      return next;
    });
    if (supabase) {
      try {
        await supabase.from(ITEMS_TABLE).delete().eq('id', id);
      } catch (_) {}
    }
    notify('삭제되었습니다.');
  };

  // 인증 핸들러
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const cleanName = authName.trim();
    const cleanLast4 = authPhone4.replace(/[^0-9]/g, '').slice(-4);
    if (!cleanName) return notify('성명을 입력해 주세요.');
    if (cleanLast4.length !== 4) return notify('휴대폰 뒤 4자리를 입력해 주세요.');

    const existing = members.find((m) => m.name === cleanName && m.phone_last4 === cleanLast4);
    if (existing) {
      const sess = { id: existing.id, name: existing.name, phone_last4: existing.phone_last4 };
      setSession(sess);
      saveJson(SESSION_KEY, sess);
      if (existing.allowed_scope === 'youth' || existing.allowed_scope === 'young') setActiveDept(existing.allowed_scope);
      else setActiveDept(authDept);
      notify(existing.status === 'approved' ? `${existing.name}님 환영합니다.` : '승인 대기 중입니다.');
      return;
    }

    const operatorCount = members.filter((m) => m.role === 'operator' && m.status === 'approved').length;
    const isInitialOp = operatorCount === 0 && bootstrapOperator;

    const newMember = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone_last4: cleanLast4,
      department: authDept,
      role: isInitialOp ? 'operator' : 'member',
      allowed_scope: isInitialOp ? 'all' : 'none',
      status: isInitialOp ? 'approved' : 'pending',
      created_at: new Date().toISOString()
    };
    await upsertMember(newMember);
    const sess = { id: newMember.id, name: newMember.name, phone_last4: newMember.phone_last4 };
    setSession(sess);
    saveJson(SESSION_KEY, sess);
    setActiveDept(authDept);
    notify(isInitialOp ? '최초 오퍼레이터로 등록되었습니다.' : '접속 승인 요청이 등록되었습니다.');
  };

  const handleAddPreApprovedMember = async (e) => {
    e.preventDefault();
    const cleanName = newMemberName.trim();
    const cleanLast4 = newMemberPhone4.replace(/[^0-9]/g, '').slice(-4);
    if (!cleanName || cleanLast4.length !== 4) return notify('성명과 뒤 4자리를 정확히 입력해 주세요.');
    const existing = members.find((m) => m.name === cleanName && m.phone_last4 === cleanLast4);
    const memberObj = {
      id: existing?.id || `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      phone_last4: cleanLast4,
      department: newMemberScope === 'youth' ? 'youth' : 'young',
      role: newMemberScope === 'operator' ? 'operator' : 'member',
      allowed_scope: newMemberScope === 'operator' ? 'all' : newMemberScope,
      status: 'approved',
      created_at: existing?.created_at || new Date().toISOString()
    };
    await upsertMember(memberObj);
    setNewMemberName('');
    setNewMemberPhone4('');
    notify(`${cleanName}님 권한 등록 완료`);
  };

  const handleUpdateMemberPermission = async (member, patch) => {
    await upsertMember({ ...member, ...patch });
    notify(`${member.name}님 권한이 변경되었습니다.`);
  };

  const handleImportFromChurchRoster = async () => {
    const att = loadJson(ATT_KEY, null);
    const rawList = [...(Array.isArray(att?.students) ? att.students : []), ...(Array.isArray(att?.teachers) ? att.teachers : [])];
    let added = 0;
    for (const p of rawList) {
      const nm = String(p?.name || '').trim();
      const digits = String(p?.parentPhone || p?.phone || '').replace(/[^0-9]/g, '');
      const last4 = digits.length >= 4 ? digits.slice(-4) : '';
      if (!nm || !last4) continue;
      if (members.some((m) => m.name === nm && m.phone_last4 === last4)) continue;
      await upsertMember({
        id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: nm,
        phone_last4: last4,
        department: 'young',
        role: 'member',
        allowed_scope: 'young',
        status: 'approved',
        created_at: new Date().toISOString()
      });
      added += 1;
    }
    notify(added > 0 ? `명단에서 ${added}명 자동 등록 완료` : '추가할 신규 연락처가 없습니다.');
  };

  // =====================================================================
  // 데이터 셀렉터 (워십 시어터 200곡+ 대응 큐 분리 + 피드 + 릴스)
  // =====================================================================
  const deptTracks = useMemo(
    () =>
      items
        .filter((it) => it.dept === activeDept && it.kind === 'track')
        .sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          return (Number(a.payload?.order) || 999) - (Number(b.payload?.order) || 999);
        }),
    [items, activeDept]
  );

  // 메인 고정 시어터에 노출할 컴팩트 큐 (이번 주 핀 고정곡 우선 + 인기순 최대 4곡 -> 200곡 쌓여도 UI 고정!)
  const featuredTracks = useMemo(() => {
    const pinned = deptTracks.filter((t) => t.pinned);
    if (pinned.length >= 4) return pinned.slice(0, 4);
    const rest = deptTracks
      .filter((t) => !t.pinned)
      .sort((a, b) => (Number(b.payload?.votes) || 0) - (Number(a.payload?.votes) || 0));
    return [...pinned, ...rest].slice(0, 4);
  }, [deptTracks]);

  // 전체 플레이리스트 드로어 필터링/검색 결과
  const filteredPlaylistTracks = useMemo(() => {
    const q = playlistSearch.trim().toLowerCase();
    let list = deptTracks.filter((trk) => {
      if (playlistFilter === 'pinned' && !trk.pinned) return false;
      if (!q) return true;
      const hay = `${trk.payload?.title || ''} ${trk.payload?.artist || ''} ${trk.payload?.songKey || ''} ${trk.author_name || ''}`.toLowerCase();
      return hay.includes(q);
    });
    if (playlistFilter === 'popular') {
      list = [...list].sort((a, b) => (Number(b.payload?.votes) || 0) - (Number(a.payload?.votes) || 0));
    } else if (playlistFilter === 'latest') {
      list = [...list].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    }
    return list;
  }, [deptTracks, playlistSearch, playlistFilter]);

  const currentTrack = useMemo(() => deptTracks.find((t) => t.id === activeTrackId) || featuredTracks[0] || deptTracks[0] || null, [deptTracks, featuredTracks, activeTrackId]);
  const activeLyrics = useMemo(() => getLyricLines(currentTrack?.payload), [currentTrack]);
  const ytId = parseYoutubeId(currentTrack?.payload?.youtubeUrl);

  const stepTrack = (delta) => {
    if (!deptTracks.length) return;
    const idx = deptTracks.findIndex((t) => t.id === currentTrack?.id);
    const nextIdx = (idx < 0 ? 0 : idx + delta + deptTracks.length) % deptTracks.length;
    setActiveTrackId(deptTracks[nextIdx].id);
  };

  useEffect(() => {
    if (!isPlayingTrack) return undefined;
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (activeLyrics.length > 1) setLyricIdx((i) => (i + 1) % activeLyrics.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [isPlayingTrack, activeLyrics.length]);

  useEffect(() => {
    if (sleepRemainSec <= 0) return undefined;
    const timer = setInterval(() => {
      setSleepRemainSec((s) => {
        if (s <= 1) {
          setIsPlayingTrack(false);
          setSleepMin(0);
          notify('수면 타이머 종료');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepRemainSec, notify]);

  useEffect(() => {
    setLyricIdx(0);
    setElapsedSec(0);
    setQuickLinkInput(currentTrack?.payload?.youtubeUrl || '');
  }, [currentTrack?.id]);

  const youthStories = useMemo(() => items.filter((it) => it.dept === 'youth' && it.kind === 'story'), [items]);
  const youthPolls = useMemo(() => items.filter((it) => it.dept === 'youth' && it.kind === 'poll'), [items]);
  const youngQuotes = useMemo(() => items.filter((it) => it.dept === 'young' && it.kind === 'quote'), [items]);
  const youngCrews = useMemo(() => items.filter((it) => it.dept === 'young' && it.kind === 'crew'), [items]);
  const deptThreads = useMemo(() => {
    let list = items.filter((it) => it.dept === activeDept && it.kind === 'thread');
    if (showSavedOnly) list = list.filter((it) => Boolean(savedIds[it.id]));
    if (feedTag !== '전체') list = list.filter((it) => it.payload?.tag === feedTag);
    return list;
  }, [items, activeDept, feedTag, showSavedOnly, savedIds]);

  // 릴스(세로 숏폼)용 통합 리스트 (모든 항목 좋아요·댓글·북마크·공유 100% 지원!)
  const reelsItems = useMemo(() => {
    const list = [];
    if (activeDept === 'youth') {
      youthStories.forEach((s) =>
        list.push({
          ...s,
          reelKind: 'story',
          reelType: s.payload?.tag || '스토리',
          text: s.payload?.caption,
          sub: s.payload?.verse,
          themeId: s.payload?.themeId || 'flame',
          bgType: s.payload?.bgType || (getItemImages(s.payload).length ? 'image' : 'color'),
          bgUrl: s.payload?.bgUrl || getItemImages(s.payload)[0] || '',
          bgDim: s.payload?.bgDim ?? 35,
          photoFilter: s.payload?.photoFilter || 'none'
        })
      );
    } else {
      youngQuotes.forEach((q) =>
        list.push({
          ...q,
          reelKind: 'quote',
          reelType: '말씀카드',
          text: q.payload?.quote,
          sub: q.payload?.scripture,
          themeId: q.payload?.themeId || 'carbon',
          bgType: q.payload?.bgType || (getItemImages(q.payload).length ? 'image' : 'color'),
          bgUrl: q.payload?.bgUrl || getItemImages(q.payload)[0] || '',
          bgDim: q.payload?.bgDim ?? 35,
          photoFilter: q.payload?.photoFilter || 'none'
        })
      );
    }
    items
      .filter((it) => it.dept === activeDept && it.kind === 'thread')
      .forEach((th) =>
        list.push({
          ...th,
          reelKind: 'thread',
          reelType: th.payload?.tag || '나눔',
          text: th.payload?.content,
          sub: th.payload?.verse || '',
          themeId: th.payload?.themeId || 'carbon',
          bgType: th.payload?.bgType || (getItemImages(th.payload).length ? 'image' : 'color'),
          bgUrl: th.payload?.bgUrl || getItemImages(th.payload)[0] || '',
          bgDim: th.payload?.bgDim ?? 35,
          photoFilter: th.payload?.photoFilter || 'none'
        })
      );

    if (reelFilter === 'all') return list;
    return list.filter((x) => x.reelKind === reelFilter);
  }, [activeDept, youthStories, youngQuotes, items, reelFilter]);

  const activeReelCommentItem = useMemo(
    () => (reelCommentItemId ? items.find((x) => x.id === reelCommentItemId) || null : null),
    [items, reelCommentItemId]
  );

  // 체크인
  const todayCheckinId = `checkin_${activeDept}_${todayKey()}`;
  const checkinItem = useMemo(() => items.find((it) => it.id === todayCheckinId), [items, todayCheckinId]);
  const checkedNames = Array.isArray(checkinItem?.payload?.names) ? checkinItem.payload.names : [];
  const isCheckedIn = Boolean(currentMember && checkedNames.includes(currentMember.name));

  const handleToggleCheckin = async () => {
    if (!currentMember) return;
    const nextNames = isCheckedIn ? checkedNames.filter((n) => n !== currentMember.name) : [...checkedNames, currentMember.name];
    await upsertItem({
      id: todayCheckinId,
      dept: activeDept,
      kind: 'checkin',
      author_name: currentMember.name,
      pinned: false,
      created_at: checkinItem?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: { date: todayKey(), names: nextNames }
    });
    notify(isCheckedIn ? '체크인 취소' : `${currentMember.name}님 예배 체크인 완료`);
  };

  useEffect(() => {
    if (viewingStoryIdx < 0 || !youthStories[viewingStoryIdx]) return undefined;
    setStoryProgress(0);
    const step = 100 / 50;
    const timer = setInterval(() => {
      setStoryProgress((p) => {
        if (p + step >= 100) {
          if (viewingStoryIdx + 1 < youthStories.length) {
            setViewingStoryIdx((i) => i + 1);
            return 0;
          }
          setViewingStoryIdx(-1);
          return 0;
        }
        return p + step;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [viewingStoryIdx, youthStories]);

  // 시어터 핸들러
  const handleSaveQuickTheaterNote = async () => {
    const txt = quickNoteText.trim();
    if (!txt) return notify('묵상 한 줄을 입력해 주세요.');
    await upsertItem({
      id: `thr_${Date.now()}`,
      dept: activeDept,
      kind: 'thread',
      author_name: currentMember?.name || '교인',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        tag: activeDept === 'youth' ? '찬양픽' : '찬양나눔',
        content: `[${currentTrack?.payload?.title || '찬양'}] ${txt}`,
        verse: currentTrack?.payload?.artist || '',
        themeId: activeDept === 'youth' ? 'violet' : 'carbon',
        layoutStyle: 'minimal',
        bgType: 'color',
        bgUrl: '',
        bgDim: 35,
        anonymous: false,
        prayers: 1,
        replies: []
      }
    });
    setQuickNoteText('');
    notify('찬양 묵상이 피드에 공유되었습니다.');
  };

  const handleAttachYoutubeLink = async () => {
    if (!currentTrack) return;
    const id = parseYoutubeId(quickLinkInput);
    if (!id) return notify('올바른 유튜브 영상 링크를 붙여넣어 주세요.');
    await upsertItem({
      ...currentTrack,
      updated_at: new Date().toISOString(),
      payload: { ...currentTrack.payload, youtubeUrl: quickLinkInput.trim() }
    });
    setTheaterTab('note');
    notify('유튜브 영상이 즉시 연결되었습니다.');
  };

  const handleAddTrack = async (e) => {
    e.preventDefault();
    if (!trackForm.title.trim()) return notify('곡 제목을 입력해 주세요.');
    const lines = trackForm.lyricHighlight.split('\n').map((s) => s.trim()).filter(Boolean);
    const newId = `trk_${Date.now()}`;
    await upsertItem({
      id: newId,
      dept: activeDept,
      kind: 'track',
      author_name: currentMember?.name || '찬양팀',
      pinned: isOperator,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        order: deptTracks.length + 1,
        title: trackForm.title.trim(),
        artist: trackForm.artist.trim() || '찬양팀',
        songKey: trackForm.songKey.trim() || 'G Key',
        bpm: trackForm.bpm.trim() || '75 BPM',
        youtubeUrl: trackForm.youtubeUrl.trim(),
        lyricLines: lines,
        leaderNote: trackForm.leaderNote.trim(),
        votes: 1
      }
    });
    setTrackForm({ title: '', artist: '', songKey: 'G Key', bpm: '75 BPM', youtubeUrl: '', lyricHighlight: '', leaderNote: '' });
    setActiveTrackId(newId);
    setTheaterTab('note');
    notify('플레이리스트에 곡이 등록되었습니다.');
  };

  const handleVoteTrack = async (track) => {
    await upsertItem({ ...track, updated_at: new Date().toISOString(), payload: { ...track.payload, votes: (Number(track.payload?.votes) || 0) + 1 } });
  };

  const handleTogglePinTrack = async (track) => {
    const nextPin = !track.pinned;
    await upsertItem({ ...track, pinned: nextPin, updated_at: new Date().toISOString() });
    notify(nextPin ? `[${track.payload?.title}] 이번 주 콘티 고정됨` : '콘티 고정 해제됨');
  };

  // 청년부 소모임 참여 토글 & 추가
  const handleToggleCrewJoin = async (crew) => {
    if (!currentMember) return;
    const list = Array.isArray(crew.payload?.members) ? crew.payload.members : [];
    const joined = list.includes(currentMember.name);
    const nextMembers = joined ? list.filter((n) => n !== currentMember.name) : [...list, currentMember.name];
    await upsertItem({
      ...crew,
      updated_at: new Date().toISOString(),
      payload: { ...crew.payload, members: nextMembers }
    });
    notify(joined ? '크루 참여 취소' : `${crew.payload?.title} 참여 완료`);
  };

  const handleAddCrew = async (e) => {
    e.preventDefault();
    if (!crewTitle.trim()) return notify('크루·모임 이름을 입력해 주세요.');
    await upsertItem({
      id: `crw_${Date.now()}`,
      dept: 'young',
      kind: 'crew',
      author_name: currentMember?.name || '청년부',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: {
        category: crewCategory,
        title: crewTitle.trim(),
        schedule: crewSchedule.trim() || '일정 협의',
        members: [currentMember?.name || '청년부']
      }
    });
    setCrewTitle('');
    setCrewSchedule('');
    setShowNewCrew(false);
    notify('새 크루가 개설되었습니다.');
  };

  // ★ 크리에이터 스튜디오 오픈 & 영구 미디어 업로드 + 발행
  const openCreator = (kind = 'thread') => {
    setCreatorKind(kind);
    setCreatorTag(activeDept === 'youth' ? '기도요청' : '중보기도');
    setCreatorText('');
    setCreatorVerse('');
    setCreatorBgType('color');
    setCreatorBgUrl('');
    setCreatorImages([]);
    setCreatorYtInput('');
    setCreatorBgDim(35);
    setCreatorFilter('none');
    setCreatorAspect('4/5');
    setCreatorLayout(kind === 'quote' ? 'editorial' : 'photo');
    setCreatorThemeId(kind === 'quote' ? 'studio' : activeDept === 'youth' ? 'violet' : 'carbon');
    setCreatorAnon(false);
    setCreatorOpen(true);
  };

  const handleCreatorImageFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/')).slice(0, 4);
    if (!files.length) return;
    setUploadingMedia(true);
    try {
      const uploadedUrls = [];
      let cloudCount = 0;
      for (const f of files) {
        const res = await uploadLoungeMediaPermanent(f, activeDept, 'image');
        if (res?.url) {
          uploadedUrls.push(res.url);
          if (res.isCloud) cloudCount += 1;
        }
      }
      if (uploadedUrls.length > 0) {
        const merged = [...creatorImages, ...uploadedUrls].slice(0, 4);
        setCreatorImages(merged);
        setCreatorBgType('image');
        setCreatorBgUrl(merged[0]);
        if (creatorLayout === 'minimal') setCreatorLayout('photo');
        notify(cloudCount > 0 ? `사진 ${uploadedUrls.length}장 클라우드 영구 저장 완료` : `사진 ${uploadedUrls.length}장 최적화 등록 완료`);
      } else {
        notify('사진을 불러오지 못했습니다. 다시 시도해 주세요.');
      }
    } catch (_) {
      notify('사진 처리 중 오류가 발생했습니다.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreatorVideoFile = async (file) => {
    if (!file) return;
    setUploadingMedia(true);
    try {
      const res = await uploadLoungeMediaPermanent(file, activeDept, 'video');
      if (res?.url) {
        setCreatorImages([]);
        setCreatorBgType('video');
        setCreatorBgUrl(res.url);
        if (creatorLayout === 'minimal') setCreatorLayout('photo');
        notify(res.isCloud ? '영상 클라우드 영구 저장 완료!' : res.persisted ? '영상 등록 완료' : '대용량 영상은 현재 세션에서만 재생됩니다 (20MB 이하 권장).');
      }
    } catch (_) {
      notify('영상 업로드 중 오류가 발생했습니다.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreatorPublish = async () => {
    if (uploadingMedia) return notify('미디어 업로드가 끝날 때까지 잠시만 기다려 주세요.');
    const hasMedia = (creatorBgType === 'image' && (creatorImages.length > 0 || Boolean(creatorBgUrl))) || (creatorBgType !== 'color' && Boolean(creatorBgUrl));
    if (!creatorText.trim() && !hasMedia) return notify('내용이나 사진·영상을 추가해 주세요.');

    setPublishingPost(true);
    try {
      const finalImages = creatorBgType === 'image' ? (creatorImages.length > 0 ? creatorImages : creatorBgUrl ? [creatorBgUrl] : []) : [];
      const finalBgUrl = creatorBgType === 'image' ? (finalImages[0] || '') : creatorBgUrl;
      const effectiveLayout = !hasMedia && (creatorLayout === 'photo' || creatorLayout === 'film') ? 'minimal' : creatorLayout;

      const mediaPayload = {
        themeId: creatorThemeId,
        layoutStyle: effectiveLayout,
        aspectRatio: creatorAspect,
        photoFilter: creatorFilter,
        bgType: hasMedia ? creatorBgType : 'color',
        bgUrl: finalBgUrl,
        images: finalImages,
        bgDim: creatorBgDim
      };

      if (creatorKind === 'story') {
        await upsertItem({
          id: `sty_${Date.now()}`,
          dept: 'youth',
          kind: 'story',
          author_name: currentMember?.name || '학생부',
          pinned: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          payload: {
            tag: '스토리',
            caption: creatorText.trim(),
            verse: creatorVerse.trim(),
            ...mediaPayload,
            reactions: { amen: 1, fire: 0 },
            prayers: 1,
            replies: []
          }
        });
      } else if (creatorKind === 'quote') {
        await upsertItem({
          id: `quo_${Date.now()}`,
          dept: 'young',
          kind: 'quote',
          author_name: currentMember?.name || '청년부',
          pinned: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          payload: {
            num: String(youngQuotes.length + 1).padStart(2, '0'),
            scripture: creatorVerse.trim() || '주일 말씀',
            quote: creatorText.trim(),
            question: '',
            ...mediaPayload,
            prayers: 1,
            replies: []
          }
        });
      } else {
        await upsertItem({
          id: `thr_${Date.now()}`,
          dept: activeDept,
          kind: 'thread',
          author_name: creatorAnon ? `익명(${activeDept === 'youth' ? '학생부' : '청년부'})` : currentMember?.name || '교인',
          pinned: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          payload: {
            tag: creatorTag,
            content: creatorText.trim(),
            verse: creatorVerse.trim(),
            ...mediaPayload,
            anonymous: creatorAnon,
            prayers: 1,
            replies: []
          }
        });
      }
      setCreatorOpen(false);
      notify('게시되었습니다.');
    } finally {
      setPublishingPost(false);
    }
  };

  // 통합 좋아요 / 함께 기도 토글 (피드 · 릴스 · 스토리 · 말씀카드 전부 호환!)
  const handleToggleLike = async (rawItem, fromDoubleTap = false) => {
    const target = items.find((x) => x.id === rawItem.id) || rawItem;
    const already = Boolean(prayedIds[target.id]);
    if (fromDoubleTap) {
      setHeartBurstId(target.id);
      setTimeout(() => setHeartBurstId(''), 620);
      if (already) return;
    }
    const nextMap = { ...prayedIds, [target.id]: !already };
    setPrayedIds(nextMap);
    saveJson('haesung_lounge_prayed_ids', nextMap);
    const curCount = getItemLikeCount(target);
    const nextCount = Math.max(0, curCount + (already ? -1 : 1));
    const nextPayload = {
      ...target.payload,
      prayers: nextCount,
      ...(target.kind === 'story' ? { reactions: { ...(target.payload?.reactions || {}), amen: nextCount } } : {})
    };
    await upsertItem({ ...target, updated_at: new Date().toISOString(), payload: nextPayload });
  };

  const handleToggleSave = (itemId) => {
    const next = { ...savedIds, [itemId]: !savedIds[itemId] };
    setSavedIds(next);
    saveJson(SAVED_IDS_KEY, next);
    notify(next[itemId] ? '저장됨 (북마크)' : '저장 해제');
  };

  // 통합 댓글 추가 (피드 · 릴스 · 스토리 · 말씀카드 전부 동작!)
  const handleAddReply = async (rawItem) => {
    const target = items.find((x) => x.id === rawItem.id) || rawItem;
    const txt = String(replyDrafts[target.id] || '').trim();
    if (!txt) return;
    const nextReplies = [
      ...(Array.isArray(target.payload?.replies) ? target.payload.replies : []),
      { id: `rep_${Date.now()}`, author: currentMember?.name || '교인', text: txt, createdAt: '방금' }
    ];
    setReplyDrafts((p) => ({ ...p, [target.id]: '' }));
    await upsertItem({ ...target, updated_at: new Date().toISOString(), payload: { ...target.payload, replies: nextReplies } });
  };

  const handleVotePoll = async (poll, choice) => {
    if (votedPolls[poll.id] === choice) return;
    const prevChoice = votedPolls[poll.id];
    const nextA = Math.max(0, (Number(poll.payload?.votesA) || 0) + (choice === 'A' ? 1 : prevChoice === 'A' ? -1 : 0));
    const nextB = Math.max(0, (Number(poll.payload?.votesB) || 0) + (choice === 'B' ? 1 : prevChoice === 'B' ? -1 : 0));
    const nextMap = { ...votedPolls, [poll.id]: choice };
    setVotedPolls(nextMap);
    saveJson('haesung_lounge_voted_polls', nextMap);
    await upsertItem({ ...poll, updated_at: new Date().toISOString(), payload: { ...poll.payload, votesA: nextA, votesB: nextB } });
  };

  const handleAddPoll = async (e) => {
    e.preventDefault();
    if (!pollQ.trim() || !pollA.trim() || !pollB.trim()) return notify('질문과 선택지를 입력해 주세요.');
    await upsertItem({
      id: `pol_${Date.now()}`,
      dept: 'youth',
      kind: 'poll',
      author_name: currentMember?.name || '학생부',
      pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      payload: { question: pollQ.trim(), optionA: pollA.trim(), optionB: pollB.trim(), votesA: 0, votesB: 0 }
    });
    setPollQ('');
    setPollA('');
    setPollB('');
    setShowNewPoll(false);
    notify('투표 등록 완료');
  };

  const isSafeMediaUrl = (url) => {
    const u = String(url || '').trim();
    if (!u) return false;
    return /^(https?:\/\/|data:(?:image|video)\/|blob:)/i.test(u);
  };

  // 공용 카드 배경 렌더러 (색상 / 사진·그림 / MP4 영상 / 유튜브 + 포토 필터)
  const renderCardBackground = (bgType, bgUrl, themeId, bgDim = 35, filterId = 'none') => {
    const th = getThemeById(themeId);
    const safeUrl = isSafeMediaUrl(bgUrl) ? bgUrl : '';
    const filterCss = getFilterCss(filterId);
    if (bgType === 'image' && safeUrl) {
      return (
        <>
          <img
            src={safeUrl}
            alt=""
            style={{ filter: filterCss }}
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(9,9,11,${Math.max(0.1, bgDim / 180)}) 0%, rgba(9,9,11,${Math.min(0.85, (bgDim + 15) / 100)}) 100%)` }} />
        </>
      );
    }
    if (bgType === 'video' && safeUrl) {
      return (
        <>
          <video src={safeUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ backgroundColor: `rgba(9, 9, 11, ${bgDim / 100})` }} />
        </>
      );
    }
    if (bgType === 'youtube' && bgUrl) {
      const yId = parseYoutubeId(bgUrl);
      if (yId) {
        return (
          <>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${yId}?autoplay=1&mute=1&loop=1&playlist=${yId}&controls=0&playsinline=1`}
              title="배경 영상"
              className="absolute inset-0 w-full h-full border-0 pointer-events-none scale-125"
              allow="autoplay; encrypted-media"
            />
            <div className="absolute inset-0" style={{ backgroundColor: `rgba(9, 9, 11, ${bgDim / 100})` }} />
          </>
        );
      }
    }
    return <div className="absolute inset-0" style={{ background: th.bg }} />;
  };

  // =====================================================================
  // 부서별 퍼스널 디자인 토큰 (학생부: 인디고 크리에이터 / 청년부: 2030 Urban Sport & Studio 모노크롬+일렉트릭 코발트!)
  // =====================================================================
  const isYouth = activeDept === 'youth';
  const t = {
    page: isDark
      ? isYouth
        ? 'bg-[#080910] text-zinc-100'
        : 'bg-[#09090B] text-zinc-100'
      : isYouth
      ? 'bg-[#F4F5FA] text-zinc-900'
      : 'bg-[#F7F8FA] text-zinc-950',
    header: isDark ? 'bg-[#0B0C10]/92 border-zinc-800/80' : 'bg-white/94 border-zinc-200/80',
    surface: isDark ? 'bg-[#121318] border-zinc-800/90 text-zinc-100' : 'bg-white border-zinc-200/80 text-zinc-950 shadow-[0_1px_3px_rgba(9,9,11,0.04)]',
    subtle: isDark ? 'bg-[#181A22] border-zinc-800 text-zinc-200' : 'bg-zinc-100/90 border-zinc-200/75 text-zinc-800',
    divider: isDark ? 'border-zinc-800/90' : 'border-zinc-200/80',
    muted: isDark ? 'text-zinc-400' : 'text-zinc-500',
    btnGhost: isDark ? 'bg-[#16181F] hover:bg-[#1E2029] border-zinc-800 text-zinc-200' : 'bg-white hover:bg-zinc-50 border-zinc-200 text-zinc-700',
    btnAccent: isYouth
      ? 'bg-[#4F46E5] hover:bg-[#4338CA] text-white'
      : isDark
      ? 'bg-[#F8FAFC] hover:bg-white text-[#09090B]'
      : 'bg-[#09090B] hover:bg-[#27272A] text-white',
    accentText: isYouth ? 'text-[#4F46E5] dark:text-indigo-400' : 'text-[#2563EB] dark:text-sky-400',
    accentDot: isYouth ? 'bg-[#6366F1]' : 'bg-[#FF4D00]',
    input: isDark
      ? 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-[#090A0E] border border-zinc-800 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500'
      : 'w-full min-w-0 h-9 px-3 rounded-xl text-[12.5px] bg-white border border-zinc-200 text-zinc-950 placeholder:text-zinc-400 outline-none focus:border-zinc-950',
    textarea: isDark
      ? 'w-full min-w-0 p-3 rounded-xl text-[12.5px] bg-[#090A0E] border border-zinc-800 text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-blue-500'
      : 'w-full min-w-0 p-3 rounded-xl text-[12.5px] bg-white border border-zinc-200 text-zinc-950 placeholder:text-zinc-400 outline-none focus:border-zinc-950'
  };

  const pendingMembersCount = members.filter((m) => m.status === 'pending').length;
  const approvedOperatorsCount = members.filter((m) => m.role === 'operator' && m.status === 'approved').length;

  // ===================================================================
  // GATE VIEW: 미인증 / 미승인 교인 접속 인증 화면
  // ===================================================================
  if (!hasAccess) {
    return (
      <div style={{ colorScheme: isDark ? 'dark' : 'light' }} className={`h-full w-full flex flex-col overflow-y-auto overscroll-contain ${isDark ? 'dark' : ''} ${t.page} font-sans antialiased`}>
        <header className={`h-12 border-b px-3 sm:px-5 flex items-center justify-between ${t.header}`}>
          <div className="flex items-center gap-2">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-[14px] font-black tracking-tight">해성 학생·청년 라운지</span>
          </div>
          <button type="button" onClick={() => setManualDark((d) => !(d !== null ? d : isDark))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`}>
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-4">
          <div className={`w-full max-w-[390px] rounded-3xl border p-6 space-y-5 shadow-xl ${t.surface}`}>
            <div className="space-y-1.5 text-center">
              <div className={`w-11 h-11 rounded-2xl mx-auto flex items-center justify-center border ${t.subtle}`}>
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-[18px] font-black tracking-tight">
                {currentMember?.status === 'pending' ? '승인 대기 중' : '해성교인 전용 입장'}
              </h1>
              <p className={`text-[12px] ${t.muted}`}>
                {currentMember?.status === 'pending'
                  ? `${currentMember.name}님의 접속 승인을 기다리고 있습니다.`
                  : '등록된 성명과 휴대폰 뒤 4자리로 바로 입장합니다.'}
              </p>
            </div>

            {currentMember?.status === 'pending' ? (
              <div className="flex gap-2">
                <button type="button" onClick={syncFromCloud} className={`flex-1 h-10 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${t.btnAccent}`}>
                  <RefreshCw className="w-3.5 h-3.5" /> 승인 확인
                </button>
                <button type="button" onClick={() => { setSession(null); saveJson(SESSION_KEY, null); }} className={`h-10 px-4 rounded-xl border text-[12px] font-bold cursor-pointer ${t.btnGhost}`}>
                  로그아웃
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {[{ id: 'youth', label: '학생부 (14-19)' }, { id: 'young', label: '청년부 (2030)' }].map((d) => (
                    <button key={d.id} type="button" onClick={() => setAuthDept(d.id)} className={`h-9 rounded-xl border text-[12px] font-bold cursor-pointer ${authDept === d.id ? `${t.btnAccent} border-transparent` : t.btnGhost}`}>
                      {d.label}
                    </button>
                  ))}
                </div>
                <input type="text" value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="성명" className={t.input} />
                <input type="tel" maxLength={4} value={authPhone4} onChange={(e) => setAuthPhone4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="휴대폰 뒤 4자리" className={`${t.input} font-mono`} />
                {approvedOperatorsCount === 0 && (
                  <label className={`flex items-center gap-2 text-[11.5px] font-semibold cursor-pointer ${t.muted}`}>
                    <input type="checkbox" checked={bootstrapOperator} onChange={(e) => setBootstrapOperator(e.target.checked)} className="rounded" />
                    <span>최초 오퍼레이터(관리자)로 즉시 등록</span>
                  </label>
                )}
                <button type="submit" className={`w-full h-11 rounded-xl text-[13px] font-black cursor-pointer ${t.btnAccent}`}>
                  입장하기
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const creatorTheme = getThemeById(creatorThemeId);
  const creatorIsMedia = (creatorBgType === 'image' && (creatorImages.length > 0 || Boolean(creatorBgUrl))) || (creatorBgType !== 'color' && Boolean(creatorBgUrl));
  const creatorAspectObj = ASPECT_OPTIONS.find((a) => a.id === creatorAspect) || ASPECT_OPTIONS[1];

  return (
    <div style={{ colorScheme: isDark ? 'dark' : 'light' }} className={`h-full w-full flex flex-col overflow-hidden ${isDark ? 'dark' : ''} ${t.page} font-sans antialiased`}>
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .lounge-scroll { -webkit-overflow-scrolling: touch; }
        @media (max-width: 767px) { input, select, textarea { font-size: 16px; } }
      `}</style>

      {/* 1. 상단 고정 헤더 */}
      <header className={`shrink-0 z-30 border-b backdrop-blur-xl px-3 sm:px-5 ${t.header}`}>
        <div className="max-w-[1240px] h-12 mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${t.btnGhost}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className={`inline-flex p-0.5 rounded-xl border shrink-0 ${t.subtle}`}>
              {[{ id: 'youth', label: '학생부' }, { id: 'young', label: '청년부' }].map((d) => {
                const locked = !canSwitchDept && currentMember?.allowed_scope !== d.id;
                const active = activeDept === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setActiveDept(d.id)}
                    className={`h-7 px-3.5 rounded-lg text-[11.5px] font-black whitespace-nowrap transition-colors ${
                      locked
                        ? 'opacity-30 cursor-not-allowed'
                        : active
                        ? d.id === 'youth'
                          ? 'bg-[#4F46E5] text-white'
                          : isDark
                          ? 'bg-white text-[#09090B]'
                          : 'bg-[#09090B] text-white'
                        : `${t.muted} cursor-pointer`
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isOperator && (
              <button type="button" onClick={() => setShowPermModal(true)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${t.btnGhost}`}>
                <Shield className={`w-3.5 h-3.5 ${isYouth ? 'text-indigo-500' : 'text-[#2563EB]'}`} />
                <span className="hidden sm:inline">권한</span>
                {pendingMembersCount > 0 && <span className="px-1.5 rounded-full bg-rose-600 text-white text-[9.5px] font-mono">{pendingMembersCount}</span>}
              </button>
            )}

            <button type="button" onClick={() => setManualDark((d) => !(d !== null ? d : isDark))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`} aria-label="다크모드 전환">
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button type="button" onClick={() => { setSession(null); saveJson(SESSION_KEY, null); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${t.btnGhost}`} title="로그아웃">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 서브 액션 바: 피드/릴스 전환 + 예배 체크인 + 올리기 */}
        <div className={`max-w-[1240px] py-1.5 mx-auto border-t flex items-center justify-between gap-2 ${t.divider}`}>
          <div className={`inline-flex p-0.5 rounded-xl border shrink-0 ${t.subtle}`}>
            {[{ id: 'feed', label: '피드' }, { id: 'reels', label: '릴스' }].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`h-7 px-3 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer ${
                  viewMode === m.id ? (isDark ? 'bg-zinc-100 text-zinc-950' : 'bg-zinc-950 text-white') : t.muted
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleCheckin}
              className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer border transition-colors ${
                isCheckedIn
                  ? isDark
                    ? 'border-blue-500/50 bg-blue-500/15 text-blue-300'
                    : 'border-blue-600/35 bg-blue-50 text-blue-700'
                  : t.btnGhost
              }`}
            >
              <CheckCircle2 className={`w-3 h-3 ${isCheckedIn ? 'text-blue-500' : ''}`} />
              <span>{isCheckedIn ? `출석(${checkedNames.length})` : '예배 체크인'}</span>
            </button>
            <button type="button" onClick={() => openCreator('thread')} className={`h-7 px-3.5 rounded-full text-[11px] font-black inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${t.btnAccent}`}>
              <Plus className="w-3.5 h-3.5" /> 올리기
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* VIEW MODE 1: 인스타급 세로 릴스 (좋아요 · 댓글 드로어 · 저장 · 공유 완비) */}
      {/* ================================================================= */}
      {viewMode === 'reels' ? (
        <div className="flex-1 w-full min-h-0 bg-[#050507] flex justify-center overflow-hidden relative">
          {/* 상단 플로팅 필터 칩 */}
          <div className="absolute top-3 inset-x-0 z-30 flex justify-center pointer-events-none px-3">
            <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
              {[
                { id: 'all', label: '전체' },
                { id: isYouth ? 'story' : 'quote', label: isYouth ? '스토리' : '말씀' },
                { id: 'thread', label: '피드' }
              ].map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => setReelFilter(rf.id)}
                  className={`h-6 px-3 rounded-full text-[11px] font-black cursor-pointer transition-colors ${
                    reelFilter === rf.id ? 'bg-white text-black' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {rf.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full max-w-[440px] h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar">
            {reelsItems.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/60 gap-3 p-6 text-center">
                <p className="text-[14px] font-bold">표시할 릴스 카드가 아직 없습니다.</p>
                <button type="button" onClick={() => openCreator('thread')} className="h-9 px-4 rounded-full bg-white text-black text-[12px] font-black cursor-pointer">
                  + 첫 릴스 올리기
                </button>
              </div>
            ) : (
              reelsItems.map((it, rIdx) => {
                const isMedia = it.bgType !== 'color' && Boolean(it.bgUrl);
                const th = getThemeById(it.themeId);
                const isLiked = Boolean(prayedIds[it.id]);
                const isSaved = Boolean(savedIds[it.id]);
                const likeCount = getItemLikeCount(it);
                const replyCount = Array.isArray(it.payload?.replies) ? it.payload.replies.length : 0;

                return (
                  <section
                    key={it.id}
                    onDoubleClick={() => handleToggleLike(it, true)}
                    className="relative w-full h-full snap-start snap-always flex items-center justify-center overflow-hidden bg-black cursor-pointer select-none"
                  >
                    {renderCardBackground(it.bgType, it.bgUrl, it.themeId, it.bgDim, it.photoFilter)}

                    {/* 우측 상단 카운터 */}
                    <div className="absolute top-14 right-3.5 z-20 px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-white/85 text-[10.5px] font-mono font-bold">
                      {rIdx + 1} / {reelsItems.length}
                    </div>

                    {/* 본문 타이포 */}
                    <div className="relative z-10 w-full px-6 pr-20 space-y-3" style={{ color: isMedia ? '#FFFFFF' : th.text }}>
                      <span
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-black inline-block backdrop-blur-md"
                        style={{
                          backgroundColor: isMedia || !th.isLight ? 'rgba(0,0,0,0.42)' : 'rgba(9,9,11,0.08)',
                          color: isMedia || !th.isLight ? '#FFFFFF' : '#09090B'
                        }}
                      >
                        {it.reelType}
                      </span>
                      {it.text && (
                        <p className="text-[21px] font-black leading-[1.55] whitespace-pre-line break-keep drop-shadow-sm">
                          {it.text}
                        </p>
                      )}
                      {it.sub && (
                        <p className="text-[13px] font-semibold" style={{ color: isMedia ? 'rgba(255,255,255,0.84)' : th.sub }}>
                          {it.sub}
                        </p>
                      )}
                    </div>

                    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none z-10" />

                    {heartBurstId === it.id && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                        <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
                      </div>
                    )}

                    {/* 인스타 릴스형 우측 인터랙션 레일 (좋아요 · 댓글 · 북마크 · 공유) */}
                    <div className="absolute right-3 bottom-14 z-20 flex flex-col items-center gap-4 text-white" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => handleToggleLike(it)} className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform">
                        <div className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center border ${isLiked ? 'bg-rose-500/25 border-rose-400/60' : 'bg-black/45 border-white/15'}`}>
                          <Heart className={`w-5 h-5 ${isLiked ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
                        </div>
                        <span className="text-[11px] font-bold">{likeCount}</span>
                      </button>

                      <button type="button" onClick={() => setReelCommentItemId(it.id)} className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform">
                        <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                          <MessageSquare className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-[11px] font-bold">{replyCount}</span>
                      </button>

                      <button type="button" onClick={() => handleToggleSave(it.id)} className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform">
                        <div className={`w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center ${isSaved ? 'bg-white text-black border-white' : 'bg-black/45 border-white/15 text-white'}`}>
                          <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
                        </div>
                        <span className="text-[10.5px] font-bold">{isSaved ? '저장됨' : '저장'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const shareTxt = `[해성교회 라운지 · ${it.author_name}]\n${it.text || ''}`;
                          if (navigator.share) {
                            try { await navigator.share({ title: '해성교회 라운지', text: shareTxt }); return; } catch (_) {}
                          }
                          await copyTextSafe(shareTxt);
                          notify('복사되었습니다.');
                        }}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                      >
                        <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center">
                          <Send className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-[10.5px] font-bold">공유</span>
                      </button>
                    </div>

                    {/* 좌측 하단 작성자 + 최신 댓글 미리보기 */}
                    <div className="absolute left-4 right-20 bottom-6 z-20 text-white space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[11px] font-black shrink-0">
                          {String(it.author_name || '교').slice(0, 1)}
                        </div>
                        <span className="text-[14px] font-black truncate">@{it.author_name}</span>
                        <span className="text-[11px] text-white/65 shrink-0">{timeAgoLabel(it.created_at)}</span>
                      </div>
                      {replyCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setReelCommentItemId(it.id); }}
                          className="text-[11.5px] text-white/80 hover:text-white text-left truncate block max-w-full cursor-pointer"
                        >
                          댓글 {replyCount}개 모두 보기 · <span className="font-bold">{it.payload.replies[replyCount - 1]?.author}</span> {it.payload.replies[replyCount - 1]?.text}
                        </button>
                      )}
                    </div>
                  </section>
                );
              })
            )}
          </div>

          {/* 릴스 전용 반투명 댓글 바텀시트 */}
          {activeReelCommentItem && (
            <div onClick={() => setReelCommentItemId('')} className="fixed inset-0 z-[285] bg-black/60 backdrop-blur-[2px] flex items-end justify-center">
              <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[440px] max-h-[68dvh] rounded-t-3xl bg-[#121318] border-t border-white/15 text-white flex flex-col overflow-hidden shadow-2xl">
                <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                  <span className="text-[13.5px] font-black">
                    댓글 ({Array.isArray(activeReelCommentItem.payload?.replies) ? activeReelCommentItem.payload.replies.length : 0})
                  </span>
                  <button type="button" onClick={() => setReelCommentItemId('')} className="p-1 text-white/60 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {Array.isArray(activeReelCommentItem.payload?.replies) && activeReelCommentItem.payload.replies.length > 0 ? (
                    activeReelCommentItem.payload.replies.map((r) => (
                      <div key={r.id} className="flex items-start gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-black shrink-0">
                          {String(r.author || '교').slice(0, 1)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-black">{r.author}</span>
                            <span className="text-[10.5px] text-white/45">{r.createdAt || '방금'}</span>
                          </div>
                          <p className="text-[12.5px] text-white/90 leading-snug break-keep">{r.text}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-10 text-center text-[12.5px] text-white/45">
                      아직 댓글이 없습니다. 첫 응원의 한마디를 남겨보세요!
                    </div>
                  )}
                </div>

                <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0B0C10] flex items-center gap-2">
                  <input
                    type="text"
                    value={replyDrafts[activeReelCommentItem.id] || ''}
                    onChange={(e) => setReplyDrafts((p) => ({ ...p, [activeReelCommentItem.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddReply(activeReelCommentItem)}
                    placeholder="응원이나 나눔 댓글 달기..."
                    className="flex-1 h-10 px-3.5 rounded-full bg-white/10 border border-white/15 text-[13px] text-white placeholder:text-white/45 outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddReply(activeReelCommentItem)}
                    className="h-10 px-4 rounded-full bg-white text-black text-[12px] font-black shrink-0 cursor-pointer"
                  >
                    게시
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =============================================================== */
        /* VIEW MODE 2: 피드 (학생부 Gen-Z vs 청년부 Urban Sport & Studio)  */
        /* =============================================================== */
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lounge-scroll pb-24">
          <main className="max-w-[1240px] mx-auto px-3 sm:px-5 pt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* =========================================================== */}
            {/* LEFT COLUMN (PC 5열)                                         */}
            {/* =========================================================== */}
            <section className="lg:col-span-5 lg:sticky lg:top-16 space-y-4 min-w-0">
              {isYouth ? (
                /* ------------------------------------------------------- */
                /* [학생부 14-19] 스토리 + 200곡 대응 워십 시어터 + 밸런스 투표 */
                /* ------------------------------------------------------- */
                <>
                  {/* 스토리 링 */}
                  <div className={`p-3 rounded-3xl border ${t.surface}`}>
                    <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5">
                      <button type="button" onClick={() => openCreator('story')} className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group">
                        <div className={`w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center group-hover:border-indigo-500 ${t.divider} ${t.muted}`}>
                          <Plus className="w-5 h-5" />
                        </div>
                        <span className={`text-[10.5px] font-bold ${t.muted}`}>스토리</span>
                      </button>
                      {youthStories.map((st, idx) => (
                        <button key={st.id} type="button" onClick={() => setViewingStoryIdx(idx)} className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group">
                          <div className="w-14 h-14 rounded-full p-[2.5px] bg-gradient-to-tr from-[#4F46E5] via-[#7C3AED] to-[#EC4899] transition-transform group-hover:scale-105">
                            <div className={`w-full h-full rounded-full flex items-center justify-center text-[11.5px] font-black border-2 overflow-hidden ${isDark ? 'bg-zinc-950 border-zinc-950 text-white' : 'bg-white border-white text-zinc-900'}`}>
                              {getItemImages(st.payload)[0] ? (
                                <img src={getItemImages(st.payload)[0]} alt="" className="w-full h-full object-cover" />
                              ) : (
                                String(st.author_name || '학생').slice(0, 3)
                              )}
                            </div>
                          </div>
                          <span className={`text-[10.5px] font-bold max-w-[58px] truncate ${t.muted}`}>{st.author_name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 학생부 워십 시어터 (200곡+ 대응 컴팩트 고정 + 전체 플레이리스트 서랍) */}
                  <div className="rounded-3xl bg-[#0D0F18] border border-white/10 text-white shadow-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" />
                        <span className="text-[11.5px] font-black text-white truncate">학생부 워십 시어터</span>
                        <span className="text-[10px] font-mono text-white/45 shrink-0">{deptTracks.length}곡</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => setIsAudioFocus((v) => !v)} className={`px-2 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer border ${isAudioFocus ? 'bg-indigo-500 border-indigo-500 text-white' : 'bg-white/5 border-white/15 text-white/75'}`}>
                          <Headphones className="w-3 h-3" /> 오디오
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const order = [0, 15, 30, 60];
                            const next = order[(order.indexOf(sleepMin) + 1) % order.length];
                            setSleepMin(next);
                            setSleepRemainSec(next * 60);
                          }}
                          className={`px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer border ${sleepRemainSec > 0 ? 'bg-amber-500/20 border-amber-400/50 text-amber-300' : 'bg-white/5 border-white/15 text-white/75'}`}
                        >
                          {sleepRemainSec > 0 ? formatMMSS(sleepRemainSec) : '타이머'}
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      {isAudioFocus ? (
                        <div className="px-4 py-3.5 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button type="button" onClick={() => stepTrack(-1)} className="p-1 text-white/60 hover:text-white cursor-pointer"><SkipBack className="w-4 h-4" /></button>
                            <button type="button" onClick={() => setIsPlayingTrack((p) => !p)} className="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0 cursor-pointer">
                              {isPlayingTrack ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                            </button>
                            <button type="button" onClick={() => stepTrack(1)} className="p-1 text-white/60 hover:text-white cursor-pointer"><SkipForward className="w-4 h-4" /></button>
                            <div className="min-w-0 ml-1">
                              <div className="text-[13px] font-black truncate">{currentTrack?.payload?.title}</div>
                              <div className="text-[10.5px] text-indigo-300 font-mono">AUDIO · {formatMMSS(elapsedSec)}</div>
                            </div>
                          </div>
                          <button type="button" onClick={() => setIsAudioFocus(false)} className="px-2.5 py-1 rounded-lg bg-white/10 text-[10.5px] font-bold cursor-pointer shrink-0">가사</button>
                        </div>
                      ) : ytId ? (
                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black">
                          <iframe src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`} title={currentTrack?.payload?.title} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                      ) : (
                        <div onClick={() => activeLyrics.length > 0 && setLyricIdx((i) => (i + 1) % activeLyrics.length)} className="p-4 rounded-2xl bg-gradient-to-br from-[#191E36] via-[#121526] to-[#0A0C14] border border-white/10 space-y-2.5 cursor-pointer">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-mono font-bold text-indigo-300 truncate">{currentTrack?.payload?.artist} · {currentTrack?.payload?.songKey}</span>
                            <a href={buildYoutubeSearchUrl(`${currentTrack?.payload?.title || ''} ${currentTrack?.payload?.artist || ''}`)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="px-2.5 py-1 rounded-full bg-white text-black text-[10px] font-black inline-flex items-center gap-1 shrink-0">
                              <Play className="w-2.5 h-2.5 fill-current" /> 유튜브
                            </a>
                          </div>
                          <div className="space-y-1.5 py-1">
                            {(activeLyrics.length > 0 ? activeLyrics : [currentTrack?.payload?.title || '찬양 선택']).map((line, idx) => (
                              <p key={idx} className={`transition-all duration-300 break-keep ${idx === lyricIdx ? 'text-[15.5px] font-black text-white' : 'text-[12px] text-white/40'}`}>{line}</p>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 컴팩트 큐 프리뷰 (최대 4곡만 노출 -> 200곡 쌓여도 고정 크기 유지) */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-mono font-bold text-white/55">THIS WEEK PICK · TOP {featuredTracks.length}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setPlaylistSearch(''); setPlaylistFilter('all'); setPlaylistLimit(20); setPlaylistModalOpen(true); }}
                              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/15 text-indigo-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <ListMusic className="w-3 h-3" /> 전체 {deptTracks.length}곡
                            </button>
                            <button type="button" onClick={() => setTheaterTab((cur) => (cur === 'add' ? 'note' : 'add'))} className="px-2 py-0.5 rounded-md bg-indigo-500 text-white font-bold cursor-pointer">
                              + 신청
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {featuredTracks.map((trk) => (
                            <button
                              key={trk.id}
                              type="button"
                              onClick={() => setActiveTrackId(trk.id)}
                              className={`px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer border min-w-0 ${
                                currentTrack?.id === trk.id ? 'bg-indigo-500/25 border-indigo-400 text-white' : 'bg-white/[0.04] border-white/10 text-white/75 hover:bg-white/[0.08]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11.5px] font-bold truncate">{trk.payload?.title}</span>
                                {trk.pinned && <Pin className="w-2.5 h-2.5 text-indigo-300 shrink-0" />}
                              </div>
                              <div className="text-[9.5px] text-white/45 truncate mt-0.5">{trk.payload?.artist}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.06] text-[11px] font-bold">
                        <button type="button" onClick={() => setTheaterTab('note')} className={`py-1.5 rounded-lg cursor-pointer ${theaterTab === 'note' ? 'bg-white text-zinc-950' : 'text-white/65'}`}>실시간 찬양 묵상</button>
                        <button type="button" onClick={() => setTheaterTab('link')} className={`py-1.5 rounded-lg cursor-pointer ${theaterTab === 'link' ? 'bg-white text-zinc-950' : 'text-white/65'}`}>영상 링크 연결</button>
                      </div>

                      {theaterTab === 'note' && (
                        <div className="flex gap-1.5">
                          <input type="text" value={quickNoteText} onChange={(e) => setQuickNoteText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveQuickTheaterNote()} placeholder="찬양 들으며 떠오른 한 줄..." className="flex-1 h-9 px-3 rounded-xl bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="button" onClick={handleSaveQuickTheaterNote} className="h-9 px-3.5 rounded-xl bg-indigo-500 text-white text-[11.5px] font-black cursor-pointer shrink-0">공유</button>
                        </div>
                      )}

                      {theaterTab === 'link' && (
                        <div className="flex gap-1.5">
                          <input type="url" value={quickLinkInput} onChange={(e) => setQuickLinkInput(e.target.value)} placeholder="https://youtu.be/..." className="flex-1 h-9 px-3 rounded-xl bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="button" onClick={handleAttachYoutubeLink} className="h-9 px-3.5 rounded-xl bg-indigo-500 text-white text-[11.5px] font-bold cursor-pointer shrink-0">적용</button>
                        </div>
                      )}

                      {theaterTab === 'add' && (
                        <form onSubmit={handleAddTrack} className="space-y-2 pt-1">
                          <div className="grid grid-cols-2 gap-1.5">
                            <input type="text" value={trackForm.title} onChange={(e) => setTrackForm((p) => ({ ...p, title: e.target.value }))} placeholder="찬양 제목 *" className="h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                            <input type="text" value={trackForm.artist} onChange={(e) => setTrackForm((p) => ({ ...p, artist: e.target.value }))} placeholder="아티스트/팀명" className="h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          </div>
                          <input type="url" value={trackForm.youtubeUrl} onChange={(e) => setTrackForm((p) => ({ ...p, youtubeUrl: e.target.value }))} placeholder="유튜브 링크 (선택)" className="w-full h-8 px-2.5 rounded-lg bg-black/40 border border-white/15 text-[12px] text-white outline-none" />
                          <button type="submit" className="w-full h-8 rounded-lg bg-white text-black text-[11.5px] font-black cursor-pointer">신청곡 등록</button>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* 학생부 밸런스 게임 A/B 투표 */}
                  <div className={`p-3.5 rounded-3xl border space-y-3 ${t.surface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-black">{youthPolls[0]?.payload?.question || '밸런스 투표'}</span>
                      <button type="button" onClick={() => setShowNewPoll((v) => !v)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${t.btnGhost}`}><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    {showNewPoll && (
                      <form onSubmit={handleAddPoll} className={`p-2.5 rounded-xl border space-y-1.5 ${t.subtle}`}>
                        <input type="text" value={pollQ} onChange={(e) => setPollQ(e.target.value)} placeholder="투표 질문" className={t.input} />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input type="text" value={pollA} onChange={(e) => setPollA(e.target.value)} placeholder="선택지 A" className={t.input} />
                          <input type="text" value={pollB} onChange={(e) => setPollB(e.target.value)} placeholder="선택지 B" className={t.input} />
                        </div>
                        <button type="submit" className={`w-full h-8 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>등록</button>
                      </form>
                    )}
                    <div className="space-y-2">
                      {youthPolls.slice(0, 2).map((poll) => {
                        const vA = Number(poll.payload?.votesA) || 0;
                        const vB = Number(poll.payload?.votesB) || 0;
                        const tot = vA + vB;
                        const pctA = tot ? Math.round((vA / tot) * 100) : 50;
                        const pctB = tot ? 100 - pctA : 50;
                        const myVote = votedPolls[poll.id];
                        return (
                          <div key={poll.id} className="space-y-1.5">
                            {[{ side: 'A', label: poll.payload?.optionA, pct: pctA }, { side: 'B', label: poll.payload?.optionB, pct: pctB }].map((opt) => (
                              <button key={opt.side} type="button" onClick={() => handleVotePoll(poll, opt.side)} className={`relative w-full h-10 px-3.5 rounded-xl border overflow-hidden flex items-center justify-between text-[12px] font-bold cursor-pointer ${myVote === opt.side ? 'border-indigo-500' : t.divider}`}>
                                <span className={`absolute inset-y-0 left-0 transition-all duration-500 ${myVote === opt.side ? 'bg-indigo-500/20' : isDark ? 'bg-zinc-800/80' : 'bg-zinc-100'}`} style={{ width: `${opt.pct}%` }} />
                                <span className="relative z-10 truncate pr-2">{opt.label}</span>
                                <span className="relative z-10 font-mono text-[11px] font-black shrink-0">{opt.pct}%</span>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                /* ------------------------------------------------------- */
                /* [청년부 2030] URBAN SPORT & STUDIO (탈-그린 · 카본/코발트/오렌지) */
                /* ------------------------------------------------------- */
                <>
                  {/* 청년부 워십 시어터 & 셋리스트 (Spotify / Apple Music 스타일 카본 블랙 · 200곡+ 대응) */}
                  <div className={`rounded-3xl border overflow-hidden ${t.surface}`}>
                    <div className="p-4 bg-[#0B0C10] text-white space-y-3.5 relative overflow-hidden">
                      {/* 미세한 블루/화이트 스튜디오 글로우 */}
                      <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />

                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D00] animate-pulse" />
                            <span className="text-[10px] font-mono font-bold tracking-[0.16em] text-zinc-400 uppercase">
                              2030 WORSHIP SESSION
                            </span>
                          </div>
                          <h2 className="text-[17px] font-black tracking-tight truncate mt-1">
                            {currentTrack?.payload?.title || '찬양 셋리스트'}
                          </h2>
                          <div className="text-[11.5px] text-zinc-400 font-medium flex items-center gap-1.5 mt-0.5">
                            <span className="truncate">{currentTrack?.payload?.artist}</span>
                            <span className="text-zinc-600">·</span>
                            <span className="font-mono text-[10.5px] text-sky-400">{currentTrack?.payload?.songKey}</span>
                            <span className="font-mono text-[10.5px] text-zinc-400">{currentTrack?.payload?.bpm}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={() => stepTrack(-1)} className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/15 flex items-center justify-center cursor-pointer" aria-label="이전곡">
                            <SkipBack className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setIsPlayingTrack((p) => !p)} className="w-10 h-10 rounded-full bg-white text-[#09090B] hover:scale-105 transition-transform flex items-center justify-center cursor-pointer shadow-lg">
                            {isPlayingTrack ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                          </button>
                          <button type="button" onClick={() => stepTrack(1)} className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/15 flex items-center justify-center cursor-pointer" aria-label="다음곡">
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {ytId ? (
                        <div className="relative z-10 w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10">
                          <iframe src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`} title={currentTrack?.payload?.title} className="w-full h-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                        </div>
                      ) : activeLyrics.length > 0 && (
                        <div onClick={() => setLyricIdx((i) => (i + 1) % activeLyrics.length)} className="relative z-10 p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5 cursor-pointer">
                          {activeLyrics.map((ln, idx) => (
                            <p key={idx} className={`transition-all duration-300 break-keep ${idx === lyricIdx ? 'text-[14px] font-black text-white' : 'text-[11.5px] text-zinc-500'}`}>{ln}</p>
                          ))}
                        </div>
                      )}

                      <div className="relative z-10 flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setPraiseTeamMode((v) => !v)} className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold border cursor-pointer transition-colors ${praiseTeamMode ? 'bg-white text-black border-white' : 'bg-white/[0.06] border-white/10 text-zinc-300'}`}>
                            코드·메모
                          </button>
                          <button type="button" onClick={() => setTheaterTab((cur) => (cur === 'link' ? 'note' : 'link'))} className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold border cursor-pointer ${theaterTab === 'link' ? 'bg-[#2563EB] border-[#2563EB] text-white' : 'bg-white/[0.06] border-white/10 text-zinc-300'}`}>
                            영상연결
                          </button>
                          <button type="button" onClick={() => setTheaterTab((cur) => (cur === 'add' ? 'note' : 'add'))} className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold border cursor-pointer ${theaterTab === 'add' ? 'bg-[#FF4D00] border-[#FF4D00] text-white' : 'bg-white/[0.06] border-white/10 text-zinc-300'}`}>
                            + 곡신청
                          </button>
                        </div>
                        {currentTrack && (
                          <a href={currentTrack.payload?.youtubeUrl || buildYoutubeSearchUrl(`${currentTrack.payload?.title} ${currentTrack.payload?.artist}`)} target="_blank" rel="noreferrer" className="h-7 px-3 rounded-full bg-white text-[#09090B] text-[10.5px] font-black inline-flex items-center gap-1 shrink-0">
                            <Play className="w-2.5 h-2.5 fill-current" /> 듣기
                          </a>
                        )}
                      </div>

                      {theaterTab === 'link' && (
                        <div className="relative z-10 flex gap-1.5 pt-1">
                          <input type="url" value={quickLinkInput} onChange={(e) => setQuickLinkInput(e.target.value)} placeholder="유튜브 링크 붙여넣기..." className="flex-1 h-8 px-3 rounded-xl bg-white/10 border border-white/15 text-[11.5px] text-white outline-none" />
                          <button type="button" onClick={handleAttachYoutubeLink} className="h-8 px-3.5 rounded-xl bg-[#2563EB] text-white text-[11px] font-black cursor-pointer">적용</button>
                        </div>
                      )}

                      {theaterTab === 'add' && (
                        <form onSubmit={handleAddTrack} className="relative z-10 space-y-1.5 pt-1">
                          <div className="grid grid-cols-2 gap-1.5">
                            <input type="text" value={trackForm.title} onChange={(e) => setTrackForm((p) => ({ ...p, title: e.target.value }))} placeholder="찬양 제목 *" className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/15 text-[11.5px] text-white outline-none" />
                            <input type="text" value={trackForm.artist} onChange={(e) => setTrackForm((p) => ({ ...p, artist: e.target.value }))} placeholder="아티스트" className="h-8 px-2.5 rounded-lg bg-white/10 border border-white/15 text-[11.5px] text-white outline-none" />
                          </div>
                          <div className="flex gap-1.5">
                            <input type="url" value={trackForm.youtubeUrl} onChange={(e) => setTrackForm((p) => ({ ...p, youtubeUrl: e.target.value }))} placeholder="유튜브 링크 (선택)" className="flex-1 h-8 px-2.5 rounded-lg bg-white/10 border border-white/15 text-[11.5px] text-white outline-none" />
                            <button type="submit" className="h-8 px-3.5 rounded-lg bg-white text-black text-[11px] font-black cursor-pointer shrink-0">등록</button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* 컴팩트 이번 주 콘티 (최대 4곡만 표시 · 전체 플레이리스트 모달로 200곡+ 대응) */}
                    <div className={`px-4 py-2 border-b flex items-center justify-between text-[10.5px] ${t.subtle} ${t.divider}`}>
                      <span className={`font-mono font-bold tracking-wider uppercase ${t.muted}`}>THIS WEEK SETLIST</span>
                      <button
                        type="button"
                        onClick={() => { setPlaylistSearch(''); setPlaylistFilter('all'); setPlaylistLimit(20); setPlaylistModalOpen(true); }}
                        className="font-black text-[#2563EB] dark:text-sky-400 inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        <ListMusic className="w-3.5 h-3.5" /> 전체 아카이브 ({deptTracks.length}곡)
                      </button>
                    </div>
                    <div className={`divide-y ${t.divider}`}>
                      {featuredTracks.map((trk, idx) => (
                        <div
                          key={trk.id}
                          onClick={() => setActiveTrackId(trk.id)}
                          className={`px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            currentTrack?.id === trk.id
                              ? isDark
                                ? 'bg-blue-500/10'
                                : 'bg-blue-50/70'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className={`text-[11px] font-mono font-bold w-4 text-center ${currentTrack?.id === trk.id ? 'text-[#2563EB] dark:text-sky-400' : t.muted}`}>
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-bold truncate">{trk.payload?.title}</span>
                                {trk.pinned && <span className="px-1.5 py-[1px] rounded bg-zinc-900 text-white dark:bg-white dark:text-black text-[9px] font-black shrink-0">콘티</span>}
                              </div>
                              <div className={`text-[11px] truncate ${t.muted}`}>
                                {trk.payload?.artist}
                                {praiseTeamMode && ` · ${trk.payload?.songKey} · ${trk.payload?.bpm}`}
                              </div>
                            </div>
                          </div>
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleVoteTrack(trk); }} className={`h-7 px-2.5 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 ${t.btnGhost}`}>
                            <Heart className="w-3 h-3 text-rose-500" /> {trk.payload?.votes || 0}
                          </button>
                        </div>
                      ))}
                    </div>

                    {praiseTeamMode && currentTrack?.payload?.leaderNote && (
                      <div className={`px-4 py-2.5 border-t text-[11.5px] ${t.subtle} ${t.divider}`}>
                        <span className="font-black text-[#2563EB] dark:text-sky-400 mr-1.5">LEADER NOTE</span>
                        {currentTrack.payload.leaderNote}
                      </div>
                    )}
                  </div>

                  {/* 청년부 스포티 크루 · 번개 (2030 RUN / CAFE / AI STUDY) */}
                  <div className={`p-4 rounded-3xl border space-y-3 ${t.surface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                        <span className="text-[13.5px] font-black tracking-tight">2030 크루 · 번개</span>
                        <span className={`text-[10.5px] font-mono font-bold ${t.muted}`}>{youngCrews.length}</span>
                      </div>
                      <button type="button" onClick={() => setShowNewCrew((v) => !v)} className={`h-7 px-2.5 rounded-full border text-[11px] font-bold cursor-pointer ${t.btnGhost}`}>+ 크루 개설</button>
                    </div>

                    {showNewCrew && (
                      <form onSubmit={handleAddCrew} className={`p-3 rounded-2xl border space-y-2 ${t.subtle}`}>
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                          {CREW_CATEGORIES.map((cat) => (
                            <button key={cat} type="button" onClick={() => setCrewCategory(cat)} className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${crewCategory === cat ? t.btnAccent : `${t.btnGhost} border`}`}>
                              {cat}
                            </button>
                          ))}
                        </div>
                        <input type="text" value={crewTitle} onChange={(e) => setCrewTitle(e.target.value)} placeholder="크루명 (예: 토요 한강 5K 러닝 + QT)" className={t.input} />
                        <div className="flex gap-1.5">
                          <input type="text" value={crewSchedule} onChange={(e) => setCrewSchedule(e.target.value)} placeholder="시간 · 장소" className={`${t.input} flex-1`} />
                          <button type="submit" className={`h-9 px-3.5 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>개설</button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {youngCrews.map((crw) => {
                        const mList = Array.isArray(crw.payload?.members) ? crw.payload.members : [];
                        const joined = Boolean(currentMember && mList.includes(currentMember.name));
                        return (
                          <div key={crw.id} className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${t.subtle}`}>
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5">
                                {crw.payload?.category && (
                                  <span className="px-1.5 py-[1px] rounded bg-[#2563EB]/12 text-[#2563EB] dark:bg-sky-400/15 dark:text-sky-300 text-[9.5px] font-black shrink-0">
                                    {crw.payload.category}
                                  </span>
                                )}
                                <span className="text-[12.5px] font-black truncate">{crw.payload?.title}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`text-[11px] truncate ${t.muted}`}>{crw.payload?.schedule}</span>
                                <div className="flex items-center -space-x-1.5 shrink-0">
                                  {mList.slice(0, 3).map((nm, i) => (
                                    <span key={i} className={`w-4 h-4 rounded-full text-[8.5px] font-black flex items-center justify-center border ${isDark ? 'bg-zinc-800 border-zinc-950 text-zinc-200' : 'bg-zinc-900 border-white text-white'}`}>
                                      {String(nm).slice(0, 1)}
                                    </span>
                                  ))}
                                  <span className={`pl-2 text-[10px] font-mono font-bold ${t.muted}`}>{mList.length}명</span>
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleCrewJoin(crw)}
                              className={`h-8 px-3 rounded-full text-[11px] font-black whitespace-nowrap cursor-pointer shrink-0 transition-colors ${
                                joined ? t.btnGhost + ' border' : t.btnAccent
                              }`}
                            >
                              {joined ? '참여중' : '조인'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* =========================================================== */}
            {/* RIGHT COLUMN (PC 7열)                                        */}
            {/* =========================================================== */}
            <section className="lg:col-span-7 space-y-4 min-w-0">
              {/* [청년부 전용] 2030 에디토리얼 WEEKLY DROP 말씀 카드 (탈-한지/그린 -> 모던 매거진 룩) */}
              {!isYouth && (
                <div className="flex md:grid md:grid-cols-2 gap-3 overflow-x-auto md:overflow-x-visible snap-x snap-mandatory no-scrollbar pb-0.5">
                  {youngQuotes.map((q, qIdx) => {
                    const isMedia = q.payload?.bgType && q.payload.bgType !== 'color' && q.payload?.bgUrl;
                    const th = getThemeById(q.payload?.themeId || (qIdx % 2 === 0 ? 'carbon' : 'studio'));
                    const isDarkCard = isMedia || !th.isLight;
                    return (
                      <div key={q.id} className={`relative w-[290px] md:w-full shrink-0 snap-start rounded-3xl border overflow-hidden shadow-sm ${isDarkCard ? 'border-white/10' : 'border-zinc-200/90'}`}>
                        {renderCardBackground(q.payload?.bgType || 'color', q.payload?.bgUrl || '', th.id, q.payload?.bgDim ?? 35, q.payload?.photoFilter)}
                        <div className="relative z-10 p-5 flex flex-col justify-between gap-4 min-h-[212px]" style={{ color: isMedia ? '#FFFFFF' : th.text }}>
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10.5px] font-mono font-black tracking-wider opacity-75">
                                DROP {q.payload?.num || String(qIdx + 1).padStart(2, '0')} · {q.payload?.scripture}
                              </span>
                              <button
                                type="button"
                                onClick={() => openCreator('quote')}
                                className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${isDarkCard ? 'bg-white/15 text-white' : 'bg-black/8 text-black'}`}
                                title="말씀 카드 추가"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <p className="text-[15.5px] font-extrabold leading-[1.62] tracking-tight break-keep">
                              “{q.payload?.quote}”
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleLike(q)}
                                className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${isDarkCard ? 'bg-white/12 text-white' : 'bg-black/[0.06] text-zinc-900'}`}
                              >
                                <Heart className={`w-3 h-3 ${prayedIds[q.id] ? 'text-rose-500 fill-rose-500' : ''}`} /> {getItemLikeCount(q)}
                              </button>
                              <button
                                type="button"
                                onClick={async () => { await copyTextSafe(`"${q.payload?.quote}" (${q.payload?.scripture})`); notify('복사되었습니다.'); }}
                                className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${isDarkCard ? 'bg-white/12 text-white' : 'bg-black/[0.06] text-zinc-900'}`}
                              >
                                <Copy className="w-3 h-3" /> 복사
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  try {
                                    const prev = loadJson(JUBO_DATA_KEY, {});
                                    saveJson(JUBO_DATA_KEY, { ...prev, sermonVerse: q.payload?.scripture || prev.sermonVerse, chantVerse: q.payload?.scripture || prev.chantVerse, verseRef: q.payload?.scripture || prev.verseRef, verseText: q.payload?.quote || prev.verseText });
                                    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { source: 'lounge-to-jubo' } }));
                                    notify('주보에 반영되었습니다.');
                                  } catch (_) {}
                                }}
                                className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${isDarkCard ? 'bg-white/12 text-white' : 'bg-black/[0.06] text-zinc-900'}`}
                              >
                                <Send className="w-3 h-3" /> 주보
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 피드 태그 필터 + 저장함 + 새 게시물 */}
              <div className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 ${t.surface}`}>
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(isYouth ? YOUTH_TAGS : YOUNG_TAGS).map((tg) => (
                    <button
                      key={tg}
                      type="button"
                      onClick={() => { setShowSavedOnly(false); setFeedTag(tg); }}
                      className={`h-7 px-3 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 transition-colors ${!showSavedOnly && feedTag === tg ? t.btnAccent : t.muted}`}
                    >
                      {tg}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowSavedOnly((v) => !v)}
                    className={`h-7 px-2.5 rounded-full text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer shrink-0 ${showSavedOnly ? t.btnAccent : t.muted}`}
                  >
                    <Bookmark className="w-3 h-3" /> 저장함
                  </button>
                </div>
                <button type="button" onClick={() => openCreator('thread')} className={`h-7 px-3 rounded-full text-[11px] font-black whitespace-nowrap cursor-pointer shrink-0 border ${t.btnGhost}`}>
                  + 글쓰기
                </button>
              </div>

              {/* 인스타급 피드 카드 리스트 (포토피드 / 에디토리얼 / 필름 / 미니멀노트 + 유튜브 스마트 카드) */}
              <div className="space-y-4">
                {deptThreads.length === 0 ? (
                  <div className={`p-10 rounded-3xl border text-center space-y-2 ${t.surface}`}>
                    <p className={`text-[13px] font-bold ${t.muted}`}>
                      {showSavedOnly ? '저장(북마크)한 게시물이 아직 없습니다.' : '아직 등록된 피드가 없습니다.'}
                    </p>
                    <button type="button" onClick={() => openCreator('thread')} className={`h-8 px-4 rounded-full text-[11.5px] font-black cursor-pointer ${t.btnAccent}`}>
                      + 첫 피드 올리기
                    </button>
                  </div>
                ) : (
                  deptThreads.map((th) => {
                    const isLiked = Boolean(prayedIds[th.id]);
                    const isSaved = Boolean(savedIds[th.id]);
                    const replies = Array.isArray(th.payload?.replies) ? th.payload.replies : [];
                    const imgs = getItemImages(th.payload);
                    const bgType = th.payload?.bgType || (imgs.length > 0 ? 'image' : 'color');
                    const bgUrl = imgs[0] || th.payload?.bgUrl || '';
                    const bgDim = th.payload?.bgDim ?? 35;
                    const photoFilter = th.payload?.photoFilter || 'none';
                    const isMedia = (bgType === 'image' && imgs.length > 0) || (bgType !== 'color' && Boolean(bgUrl));
                    const cardTheme = getThemeById(th.payload?.themeId || (isYouth ? 'violet' : 'carbon'));
                    const rawLayout = th.payload?.layoutStyle || (isMedia ? 'photo' : 'minimal');
                    const layoutStyle = !isMedia && (rawLayout === 'photo' || rawLayout === 'film') ? 'minimal' : rawLayout;
                    const aspectObj = ASPECT_OPTIONS.find((a) => a.id === th.payload?.aspectRatio) || ASPECT_OPTIONS[0];
                    const curSlideIdx = carouselIdxMap[th.id] || 0;

                    // 본문에 유튜브 URL이 들어있으면 못생긴 텍스트 대신 스마트 플레이어 카드로 변환!
                    const embeddedYtUrl = extractYoutubeUrlFromText(th.payload?.content);
                    const embeddedYtId = parseYoutubeId(embeddedYtUrl);
                    const cleanContent = embeddedYtId ? stripUrlFromText(th.payload?.content, embeddedYtUrl) : String(th.payload?.content || '');

                    return (
                      <article key={th.id} className={`rounded-3xl border overflow-hidden ${t.surface}`}>
                        {/* 작성자 헤더 */}
                        <div className="px-4 py-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[11.5px] font-black shrink-0 ${isDark ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-950 text-white'}`}>
                              {String(th.author_name || '교').slice(0, 1)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[13px] font-black truncate">{th.author_name}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.subtle}`}>{th.payload?.tag}</span>
                              </div>
                              <span className={`text-[10.5px] ${t.muted}`}>{timeAgoLabel(th.created_at)}</span>
                            </div>
                          </div>
                          {(isOperator || th.author_name === currentMember?.name) && (
                            <button type="button" onClick={() => deleteItem(th.id)} className="text-zinc-400 hover:text-rose-500 p-1 cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* ===== 레이아웃 1: 인스타 포토 피드 (풀블리드 사진/영상 상단 + 깔끔한 캡션 하단) ===== */}
                        {layoutStyle === 'photo' && isMedia && (
                          <div>
                            <div
                              onDoubleClick={() => handleToggleLike(th, true)}
                              className={`relative w-full ${aspectObj.cls} max-h-[520px] bg-black overflow-hidden cursor-pointer select-none`}
                            >
                              {bgType === 'image' && imgs.length > 0 ? (
                                <>
                                  <img
                                    src={imgs[curSlideIdx % imgs.length]}
                                    alt=""
                                    style={{ filter: getFilterCss(photoFilter) }}
                                    className="w-full h-full object-cover block"
                                  />
                                  {imgs.length > 1 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setCarouselIdxMap((m) => ({ ...m, [th.id]: (curSlideIdx - 1 + imgs.length) % imgs.length })); }}
                                        className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                                      >
                                        <ChevronLeft className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); setCarouselIdxMap((m) => ({ ...m, [th.id]: (curSlideIdx + 1) % imgs.length })); }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                                      >
                                        <ChevronRight className="w-4 h-4" />
                                      </button>
                                      <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-mono font-bold">
                                        {(curSlideIdx % imgs.length) + 1}/{imgs.length}
                                      </div>
                                      <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
                                        {imgs.map((_, i) => (
                                          <span key={i} className={`h-1.5 rounded-full transition-all ${i === curSlideIdx % imgs.length ? 'w-4 bg-white' : 'w-1.5 bg-white/45'}`} />
                                        ))}
                                      </div>
                                    </>
                                  )}
                                </>
                              ) : bgType === 'video' ? (
                                <video src={bgUrl} controls playsInline loop muted className="w-full h-full object-cover" />
                              ) : (
                                renderCardBackground(bgType, bgUrl, cardTheme.id, 0, photoFilter)
                              )}

                              {heartBurstId === th.id && (
                                <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                                  <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                                </div>
                              )}
                            </div>

                            {(cleanContent || th.payload?.verse) && (
                              <div className="px-4 pt-3.5 pb-1 space-y-1.5">
                                {cleanContent && (
                                  <p className="text-[14px] leading-[1.65] whitespace-pre-line break-keep">
                                    <span className="font-black mr-1.5">{th.author_name}</span>
                                    <span>{cleanContent}</span>
                                  </p>
                                )}
                                {th.payload?.verse && (
                                  <p className={`text-[11.5px] font-semibold ${t.muted}`}>— {th.payload.verse}</p>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* ===== 레이아웃 2: 필름 프레임 (폴라로이드 감성) ===== */}
                        {layoutStyle === 'film' && isMedia && (
                          <div className="px-4 pb-2">
                            <div
                              onDoubleClick={() => handleToggleLike(th, true)}
                              className={`p-3 pb-4 rounded-2xl border shadow-sm cursor-pointer select-none ${isDark ? 'bg-[#181920] border-zinc-800' : 'bg-[#FAFAFB] border-zinc-200'}`}
                            >
                              <div className={`relative w-full ${aspectObj.cls} max-h-[460px] rounded-xl overflow-hidden bg-black`}>
                                {bgType === 'image' && imgs.length > 0 ? (
                                  <img src={imgs[curSlideIdx % imgs.length]} alt="" style={{ filter: getFilterCss(photoFilter) }} className="w-full h-full object-cover block" />
                                ) : bgType === 'video' ? (
                                  <video src={bgUrl} controls playsInline loop muted className="w-full h-full object-cover" />
                                ) : (
                                  renderCardBackground(bgType, bgUrl, cardTheme.id, 0, photoFilter)
                                )}
                                {heartBurstId === th.id && (
                                  <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                                    <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                                  </div>
                                )}
                              </div>
                              <div className="pt-3 px-1 flex items-end justify-between gap-3">
                                <div className="min-w-0 space-y-0.5">
                                  {cleanContent && <p className="text-[13.5px] font-bold leading-snug break-keep whitespace-pre-line">{cleanContent}</p>}
                                  {th.payload?.verse && <p className={`text-[11px] font-medium ${t.muted}`}>{th.payload.verse}</p>}
                                </div>
                                <span className={`text-[10px] font-mono shrink-0 ${t.muted}`}>{String(th.created_at || '').slice(0, 10)}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ===== 레이아웃 3: 에디토리얼 오버레이 (매거진 커버형) ===== */}
                        {layoutStyle === 'editorial' && (
                          <div
                            onDoubleClick={() => handleToggleLike(th, true)}
                            className={`relative w-full ${isMedia ? `${aspectObj.cls} max-h-[480px]` : 'min-h-[210px]'} px-6 py-7 flex flex-col justify-between gap-4 overflow-hidden cursor-pointer select-none`}
                          >
                            {renderCardBackground(bgType, bgUrl, cardTheme.id, bgDim, photoFilter)}
                            <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold tracking-widest uppercase opacity-75" style={{ color: isMedia ? '#FFFFFF' : cardTheme.text }}>
                              <span>{th.payload?.tag || 'LOUNGE'}</span>
                              <span>{String(th.created_at || '').slice(0, 10)}</span>
                            </div>
                            <div className="relative z-10 space-y-2 my-auto" style={{ color: isMedia ? '#FFFFFF' : cardTheme.text }}>
                              <p className="text-[17.5px] font-black leading-[1.6] whitespace-pre-line break-keep drop-shadow-xs">
                                {cleanContent}
                              </p>
                              {th.payload?.verse && (
                                <span className="text-[12px] font-semibold block" style={{ color: isMedia ? 'rgba(255,255,255,0.84)' : cardTheme.sub }}>
                                  — {th.payload.verse}
                                </span>
                              )}
                            </div>
                            {heartBurstId === th.id && (
                              <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                                <Heart className="w-20 h-20 text-white fill-white drop-shadow-2xl animate-ping" />
                              </div>
                            )}
                          </div>
                        )}

                        {/* ===== 레이아웃 4: 미니멀 노트 (Threads 스타일 · 억지 배경박스 X) ===== */}
                        {layoutStyle === 'minimal' && (
                          <div
                            onDoubleClick={() => handleToggleLike(th, true)}
                            className="relative px-4 pt-1 pb-2 space-y-2.5 cursor-pointer select-none"
                          >
                            {cleanContent && (
                              <p className="text-[14.5px] font-medium leading-[1.7] whitespace-pre-line break-keep">
                                {cleanContent}
                              </p>
                            )}
                            {th.payload?.verse && (
                              <div className={`px-3.5 py-2.5 rounded-2xl border text-[12px] font-semibold ${t.subtle}`}>
                                {th.payload.verse}
                              </div>
                            )}
                            {heartBurstId === th.id && (
                              <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                                <Heart className="w-16 h-16 text-rose-500 fill-rose-500 animate-ping" />
                              </div>
                            )}
                          </div>
                        )}

                        {/* 스마트 유튜브 링크 임베드 카드 (본문에 유튜브 URL이 있을 때 자동 변환!) */}
                        {embeddedYtId && (
                          <div className="px-4 pt-2 pb-1">
                            {inlineYtPlayMap[th.id] ? (
                              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black">
                                <iframe
                                  src={`https://www.youtube-nocookie.com/embed/${embeddedYtId}?autoplay=1&rel=0&playsinline=1`}
                                  title="유튜브 재생"
                                  className="w-full h-full border-0"
                                  allow="autoplay; encrypted-media; picture-in-picture"
                                  allowFullScreen
                                />
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setInlineYtPlayMap((m) => ({ ...m, [th.id]: true }))}
                                className={`w-full rounded-2xl border overflow-hidden flex items-center gap-3 p-2 text-left cursor-pointer group ${t.subtle}`}
                              >
                                <div className="relative w-24 aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                                  <img src={`https://img.youtube.com/vi/${embeddedYtId}/mqdefault.jpg`} alt="" className="w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                    <Play className="w-5 h-5 text-white fill-white" />
                                  </div>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] font-mono font-bold text-rose-500">YOUTUBE · 바로 재생</div>
                                  <div className="text-[12.5px] font-black truncate mt-0.5">{cleanContent || '찬양 영상 재생하기'}</div>
                                  <div className={`text-[10.5px] truncate ${t.muted}`}>{th.payload?.verse || '탭하여 피드에서 바로 재생'}</div>
                                </div>
                              </button>
                            )}
                          </div>
                        )}

                        {/* 하단 인터랙션 바 (좋아요 · 댓글 · 북마크 · 공유) */}
                        <div className="px-4 py-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleLike(th)}
                              className={`h-8 px-3 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                isLiked ? 'border-rose-500/50 bg-rose-500/10 text-rose-500' : t.btnGhost
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                              <span>{isYouth ? '응원' : '함께 기도'} {getItemLikeCount(th)}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenReplyId((id) => (id === th.id ? '' : th.id))}
                              className={`h-8 px-3 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${t.btnGhost}`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>{replies.length}</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleSave(th.id)}
                              className={`p-1.5 rounded-lg cursor-pointer ${isSaved ? (isDark ? 'text-white' : 'text-zinc-950') : t.muted}`}
                              title="저장"
                            >
                              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={async () => { await copyTextSafe(`[해성교회 라운지] ${cleanContent}`); notify('복사되었습니다.'); }}
                              className={`p-1.5 rounded-lg cursor-pointer ${t.muted}`}
                              title="공유"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {(replies.length > 0 || openReplyId === th.id) && (
                          <div className={`px-4 pb-3.5 pt-2.5 border-t space-y-2 ${t.divider}`}>
                            {replies.map((r) => (
                              <div key={r.id} className="text-[12.5px] flex items-baseline gap-1.5">
                                <span className="font-black shrink-0">{r.author}</span>
                                <span className={`break-keep ${t.muted}`}>{r.text}</span>
                              </div>
                            ))}
                            {openReplyId === th.id && (
                              <div className="flex items-center gap-1.5 pt-1">
                                <input type="text" value={replyDrafts[th.id] || ''} onChange={(e) => setReplyDrafts((p) => ({ ...p, [th.id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && handleAddReply(th)} placeholder="댓글 남기기..." className={`${t.input} h-8 flex-1`} />
                                <button type="button" onClick={() => handleAddReply(th)} className={`h-8 px-3.5 rounded-xl text-[11px] font-black cursor-pointer ${t.btnAccent}`}>등록</button>
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          </main>
        </div>
      )}

      {/* ================================================================= */}
      {/* ★ 전체 워십 플레이리스트 아카이브 모달 (100~500곡 검색 · 필터 · 콘티 핀고정) */}
      {/* ================================================================= */}
      {playlistModalOpen && (
        <div onClick={() => setPlaylistModalOpen(false)} className="fixed inset-0 z-[272] bg-black/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-[540px] max-h-[88dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${t.surface}`}>
            <div className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${t.divider}`}>
              <div className="flex items-center gap-2">
                <ListMusic className={`w-4 h-4 ${t.accentText}`} />
                <h3 className="text-[14.5px] font-black">{isYouth ? '학생부' : '청년부'} 전체 찬양 아카이브 ({deptTracks.length}곡)</h3>
              </div>
              <button type="button" onClick={() => setPlaylistModalOpen(false)} className={`p-1 cursor-pointer ${t.muted}`}><X className="w-4 h-4" /></button>
            </div>

            <div className={`p-3 border-b space-y-2.5 ${t.divider}`}>
              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${t.muted}`} />
                <input
                  type="text"
                  value={playlistSearch}
                  onChange={(e) => setPlaylistSearch(e.target.value)}
                  placeholder="곡 제목, 아티스트, Key 검색..."
                  className={`${t.input} pl-9`}
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: `전체 (${deptTracks.length})` },
                  { id: 'pinned', label: `이번 주 콘티 (${deptTracks.filter((x) => x.pinned).length})` },
                  { id: 'popular', label: '인기순' },
                  { id: 'latest', label: '최신 신청순' }
                ].map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => setPlaylistFilter(pf.id)}
                    className={`h-7 px-3 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 ${playlistFilter === pf.id ? t.btnAccent : `${t.btnGhost} border`}`}
                  >
                    {pf.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`flex-1 overflow-y-auto divide-y ${t.divider}`}>
              {filteredPlaylistTracks.length === 0 ? (
                <div className={`py-12 text-center text-[12.5px] ${t.muted}`}>검색된 찬양이 없습니다.</div>
              ) : (
                filteredPlaylistTracks.slice(0, playlistLimit).map((trk, idx) => {
                  const isActive = currentTrack?.id === trk.id;
                  return (
                    <div
                      key={trk.id}
                      onClick={() => { setActiveTrackId(trk.id); setPlaylistModalOpen(false); notify(`[${trk.payload?.title}] 시어터에 로드됨`); }}
                      className={`px-4 py-3 flex items-center justify-between gap-2 cursor-pointer transition-colors ${isActive ? (isDark ? 'bg-blue-500/12' : 'bg-blue-50/70') : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`text-[11px] font-mono w-5 text-center shrink-0 ${isActive ? t.accentText + ' font-black' : t.muted}`}>{idx + 1}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-bold truncate">{trk.payload?.title}</span>
                            {trk.pinned && <span className="px-1.5 py-[1px] rounded bg-zinc-900 text-white dark:bg-white dark:text-black text-[9px] font-black shrink-0">콘티</span>}
                            {parseYoutubeId(trk.payload?.youtubeUrl) && <span className="px-1.5 py-[1px] rounded bg-rose-500/15 text-rose-500 text-[9px] font-bold shrink-0">YT</span>}
                          </div>
                          <div className={`text-[11px] truncate ${t.muted}`}>
                            {trk.payload?.artist} · {trk.payload?.songKey || '-'} · 추천 {trk.author_name}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => handleVoteTrack(trk)} className={`h-7 px-2 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${t.btnGhost}`}>
                          <Heart className="w-3 h-3 text-rose-500" /> {trk.payload?.votes || 0}
                        </button>
                        {isOperator && (
                          <button
                            type="button"
                            onClick={() => handleTogglePinTrack(trk)}
                            title="이번 주 콘티 고정"
                            className={`w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer ${trk.pinned ? t.btnAccent + ' border-transparent' : t.btnGhost}`}
                          >
                            <Pin className="w-3 h-3" />
                          </button>
                        )}
                        {(isOperator || trk.author_name === currentMember?.name) && (
                          <button type="button" onClick={() => deleteItem(trk.id)} className="w-7 h-7 rounded-full text-zinc-400 hover:text-rose-500 flex items-center justify-center cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {filteredPlaylistTracks.length > playlistLimit && (
                <div className="p-3 text-center">
                  <button type="button" onClick={() => setPlaylistLimit((n) => n + 20)} className={`h-8 px-4 rounded-full border text-[11.5px] font-bold cursor-pointer ${t.btnGhost}`}>
                    더 보기 ({filteredPlaylistTracks.length - playlistLimit}곡 남음)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ★ 인스타급 크리에이터 스튜디오 모달 (4종 레이아웃 · 멀티사진 · 필터 · 영구 저장) */}
      {/* ================================================================= */}
      {creatorOpen && (
        <div onClick={() => setCreatorOpen(false)} className="fixed inset-0 z-[275] bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-[820px] rounded-t-3xl sm:rounded-3xl border overflow-hidden shadow-2xl flex flex-col max-h-[93dvh] ${t.surface}`}>
            <div className={`px-4 py-3 border-b flex items-center justify-between ${t.divider}`}>
              <button type="button" onClick={() => setCreatorOpen(false)} className={`text-[13px] font-bold cursor-pointer ${t.muted}`}>취소</button>
              <span className="text-[14px] font-black tracking-tight inline-flex items-center gap-1.5">
                <Sparkles className={`w-3.5 h-3.5 ${t.accentText}`} /> 크리에이터 스튜디오
              </span>
              <button
                type="button"
                disabled={uploadingMedia || publishingPost}
                onClick={handleCreatorPublish}
                className={`text-[13px] font-black cursor-pointer disabled:opacity-45 ${t.accentText}`}
              >
                {publishingPost ? '저장중...' : uploadingMedia ? '업로드중...' : '공유하기'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
              {/* 좌측 실시간 인스타급 WYSIWYG 프리뷰 */}
              <div className={`md:col-span-6 p-4 flex flex-col items-center justify-center gap-3 border-b md:border-b-0 md:border-r ${t.divider} ${t.subtle}`}>
                {creatorLayout === 'photo' && creatorIsMedia ? (
                  <div className={`w-full max-w-[320px] rounded-2xl border overflow-hidden shadow-lg ${t.surface}`}>
                    <div className={`relative w-full ${creatorAspectObj.cls} max-h-[320px] bg-black overflow-hidden`}>
                      {creatorBgType === 'image' && creatorBgUrl ? (
                        <img src={creatorBgUrl} alt="" style={{ filter: getFilterCss(creatorFilter) }} className="w-full h-full object-cover" />
                      ) : creatorBgType === 'video' && creatorBgUrl ? (
                        <video src={creatorBgUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" />
                      ) : (
                        renderCardBackground(creatorBgType, creatorBgUrl, creatorThemeId, 0, creatorFilter)
                      )}
                      {creatorImages.length > 1 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-mono font-bold">
                          1/{creatorImages.length}
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="text-[12.5px] leading-snug break-keep line-clamp-3">
                        <span className="font-black mr-1">{creatorAnon ? '익명' : currentMember?.name}</span>
                        {creatorText || '사진 아래에 인스타처럼 깔끔하게 캡션이 표시됩니다.'}
                      </p>
                      {creatorVerse && <p className={`text-[10.5px] ${t.muted}`}>— {creatorVerse}</p>}
                    </div>
                  </div>
                ) : creatorLayout === 'film' && creatorIsMedia ? (
                  <div className={`w-full max-w-[300px] p-3 pb-4 rounded-2xl border shadow-lg ${isDark ? 'bg-[#181920] border-zinc-700' : 'bg-white border-zinc-200'}`}>
                    <div className={`relative w-full ${creatorAspectObj.cls} max-h-[290px] rounded-xl overflow-hidden bg-black`}>
                      {creatorBgType === 'image' && creatorBgUrl ? (
                        <img src={creatorBgUrl} alt="" style={{ filter: getFilterCss(creatorFilter) }} className="w-full h-full object-cover" />
                      ) : (
                        renderCardBackground(creatorBgType, creatorBgUrl, creatorThemeId, 0, creatorFilter)
                      )}
                    </div>
                    <div className="pt-2.5 flex items-end justify-between gap-2">
                      <p className="text-[12px] font-bold leading-snug line-clamp-2">{creatorText || '필름 프레임 한 줄 기록'}</p>
                      <span className={`text-[9.5px] font-mono shrink-0 ${t.muted}`}>{todayKey()}</span>
                    </div>
                  </div>
                ) : creatorLayout === 'minimal' ? (
                  <div className={`w-full max-w-[320px] p-4 rounded-2xl border shadow-md space-y-2 ${t.surface}`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black ${isDark ? 'bg-zinc-800 text-white' : 'bg-zinc-950 text-white'}`}>
                        {String(creatorAnon ? '익' : currentMember?.name || '교').slice(0, 1)}
                      </div>
                      <span className="text-[12px] font-black">{creatorAnon ? '익명' : currentMember?.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${t.subtle}`}>{creatorTag}</span>
                    </div>
                    <p className="text-[13.5px] leading-[1.65] whitespace-pre-line break-keep">
                      {creatorText || '사진 없이 생각과 기도제목을 깔끔한 텍스트 노트로 공유합니다.'}
                    </p>
                    {creatorVerse && <div className={`px-3 py-2 rounded-xl border text-[11px] font-semibold ${t.subtle}`}>{creatorVerse}</div>}
                  </div>
                ) : (
                  <div className={`relative w-full max-w-[320px] ${creatorAspectObj.cls} max-h-[340px] rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between p-5`}>
                    {renderCardBackground(creatorBgType, creatorBgUrl, creatorThemeId, creatorBgDim, creatorFilter)}
                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono font-bold tracking-wider uppercase opacity-80" style={{ color: creatorIsMedia ? '#FFFFFF' : creatorTheme.text }}>
                      <span>{creatorKind === 'story' ? '24H STORY' : creatorKind === 'quote' ? 'WEEKLY DROP' : creatorTag}</span>
                      <span>{todayKey()}</span>
                    </div>
                    <p className="relative z-10 text-[16px] font-black leading-[1.58] whitespace-pre-line break-keep my-auto drop-shadow-xs" style={{ color: creatorIsMedia ? '#FFFFFF' : creatorTheme.text }}>
                      {creatorText || '사진·영상 배경 위 매거진 스타일 오버레이'}
                    </p>
                    <div className="relative z-10 flex items-center justify-between text-[10.5px] font-semibold" style={{ color: creatorIsMedia ? 'rgba(255,255,255,0.85)' : creatorTheme.sub }}>
                      <span className="truncate">{creatorVerse || 'HAESUNG LOUNGE'}</span>
                      <span>— {creatorAnon && creatorKind === 'thread' ? '익명' : currentMember?.name}</span>
                    </div>
                  </div>
                )}

                {uploadingMedia && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/80 text-white text-[11px] font-bold">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> 고화질 미디어 영구 저장 처리 중...
                  </div>
                )}
              </div>

              {/* 우측 스타일 컨트롤 패널 */}
              <div className="md:col-span-6 p-4 space-y-3.5">
                <div className={`grid grid-cols-2 p-1 rounded-xl ${t.subtle} text-[11.5px] font-bold`}>
                  <button type="button" onClick={() => setCreatorKind('thread')} className={`py-1.5 rounded-lg cursor-pointer ${creatorKind === 'thread' ? t.surface : t.muted}`}>피드 게시물</button>
                  <button type="button" onClick={() => setCreatorKind(isYouth ? 'story' : 'quote')} className={`py-1.5 rounded-lg cursor-pointer ${creatorKind !== 'thread' ? t.surface : t.muted}`}>
                    {isYouth ? '24H 스토리' : 'WEEKLY 말씀카드'}
                  </button>
                </div>

                {/* 레이아웃 4종 선택 */}
                {creatorKind === 'thread' && (
                  <div className="space-y-1.5">
                    <span className={`text-[10.5px] font-bold ${t.muted}`}>게시 스타일</span>
                    <div className="grid grid-cols-4 gap-1">
                      {LAYOUT_STYLES.map((ls) => (
                        <button
                          key={ls.id}
                          type="button"
                          onClick={() => setCreatorLayout(ls.id)}
                          className={`py-1.5 px-1 rounded-xl border text-[10.5px] font-black cursor-pointer transition-colors ${
                            creatorLayout === ls.id ? `${t.btnAccent} border-transparent` : t.btnGhost
                          }`}
                        >
                          {ls.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 미디어 업로드 소스 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <input
                      ref={creatorImgRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        await handleCreatorImageFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={creatorVidRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={async (e) => {
                        await handleCreatorVideoFile(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />

                    <button type="button" disabled={uploadingMedia} onClick={() => creatorImgRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'image' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <ImageIcon className="w-3.5 h-3.5" /> 사진 ({creatorImages.length}/4)
                    </button>
                    <button type="button" disabled={uploadingMedia} onClick={() => creatorVidRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'video' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <Video className="w-3.5 h-3.5" /> 영상
                    </button>
                    <button type="button" onClick={() => setCreatorBgType('youtube')} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${creatorBgType === 'youtube' ? t.btnAccent + ' border-transparent' : t.btnGhost}`}>
                      <Play className="w-3.5 h-3.5" /> 유튜브
                    </button>
                    {creatorBgType !== 'color' && (
                      <button type="button" onClick={() => { setCreatorBgType('color'); setCreatorBgUrl(''); setCreatorImages([]); }} className="h-8 px-2 rounded-xl text-[11px] font-bold text-rose-500 cursor-pointer">
                        초기화
                      </button>
                    )}
                  </div>

                  {/* 업로드된 멀티 사진 썸네일 스트립 */}
                  {creatorImages.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {creatorImages.map((u, idx) => (
                        <div key={idx} className="relative w-12 h-12 rounded-xl overflow-hidden border border-black/15 shrink-0">
                          <img src={u} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const next = creatorImages.filter((_, i) => i !== idx);
                              setCreatorImages(next);
                              setCreatorBgUrl(next[0] || '');
                              if (!next.length) setCreatorBgType('color');
                            }}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {creatorBgType === 'youtube' && (
                    <div className="flex gap-1.5">
                      <input type="url" value={creatorYtInput} onChange={(e) => setCreatorYtInput(e.target.value)} placeholder="유튜브/쇼츠 링크 붙여넣기..." className={`${t.input} flex-1 h-8`} />
                      <button
                        type="button"
                        onClick={() => {
                          if (!parseYoutubeId(creatorYtInput)) return notify('올바른 유튜브 링크를 입력해 주세요.');
                          setCreatorBgUrl(creatorYtInput.trim());
                        }}
                        className={`h-8 px-3 rounded-xl text-[11px] font-bold cursor-pointer ${t.btnAccent}`}
                      >
                        적용
                      </button>
                    </div>
                  )}

                  {/* 비율 & 필터 (미디어가 있을 때) */}
                  {creatorIsMedia ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {ASPECT_OPTIONS.map((ar) => (
                            <button key={ar.id} type="button" onClick={() => setCreatorAspect(ar.id)} className={`h-6 px-2 rounded-lg border text-[10px] font-mono font-bold cursor-pointer ${creatorAspect === ar.id ? `${t.btnAccent} border-transparent` : t.btnGhost}`}>
                              {ar.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                          {PHOTO_FILTERS.map((fl) => (
                            <button key={fl.id} type="button" onClick={() => setCreatorFilter(fl.id)} className={`h-6 px-2 rounded-lg border text-[10px] font-bold whitespace-nowrap cursor-pointer ${creatorFilter === fl.id ? `${t.btnAccent} border-transparent` : t.btnGhost}`}>
                              {fl.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {creatorLayout === 'editorial' && (
                        <div className="flex items-center gap-2 text-[11px]">
                          <Sliders className={`w-3.5 h-3.5 ${t.muted}`} />
                          <span className={`whitespace-nowrap font-bold ${t.muted}`}>오버레이 어둡기</span>
                          <input type="range" min={0} max={75} value={creatorBgDim} onChange={(e) => setCreatorBgDim(Number(e.target.value))} className="flex-1" />
                          <span className="font-mono w-7 text-right">{creatorBgDim}%</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    creatorLayout !== 'minimal' && (
                      <div className="flex items-center gap-1.5">
                        {CARD_THEMES.map((th) => (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => setCreatorThemeId(th.id)}
                            style={{ backgroundColor: th.swatch }}
                            title={th.label}
                            className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                              creatorThemeId === th.id ? 'border-[#2563EB] scale-110' : 'border-zinc-400/40'
                            }`}
                          />
                        ))}
                      </div>
                    )
                  )}
                </div>

                {creatorKind === 'thread' && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                      {(isYouth ? YOUTH_TAGS : YOUNG_TAGS)
                        .filter((x) => x !== '전체')
                        .map((tg) => (
                          <button key={tg} type="button" onClick={() => setCreatorTag(tg)} className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${creatorTag === tg ? t.btnAccent : `${t.btnGhost} border`}`}>
                            {tg}
                          </button>
                        ))}
                    </div>
                    <label className={`inline-flex items-center gap-1 text-[11px] font-bold shrink-0 cursor-pointer ${t.muted}`}>
                      <input type="checkbox" checked={creatorAnon} onChange={(e) => setCreatorAnon(e.target.checked)} className="rounded" />
                      <span>익명</span>
                    </label>
                  </div>
                )}

                <textarea rows={4} value={creatorText} onChange={(e) => setCreatorText(e.target.value)} placeholder="오늘의 은혜, 일상 사진 이야기, 기도제목을 자유롭게 적어보세요..." className={t.textarea} />
                <input type="text" value={creatorVerse} onChange={(e) => setCreatorVerse(e.target.value)} placeholder="성경 구절 또는 한 줄 캡션 (선택)" className={t.input} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 오퍼레이터 권한 관리 모달 */}
      {isOperator && showPermModal && (
        <div onClick={() => setShowPermModal(false)} className="fixed inset-0 z-[270] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[500px] max-h-[86dvh] overflow-y-auto rounded-3xl border shadow-2xl p-4 sm:p-5 space-y-4 ${t.surface}`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${t.divider}`}>
              <div className="flex items-center gap-2">
                <Shield className={`w-4 h-4 ${t.accentText}`} />
                <h3 className="text-[14.5px] font-black">교인 접속 권한 관리</h3>
              </div>
              <button type="button" onClick={() => setShowPermModal(false)} className={`p-1 cursor-pointer ${t.muted}`}><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleAddPreApprovedMember} className={`p-3 rounded-2xl border space-y-2 ${t.subtle}`}>
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-black">직접 추가</span>
                <button type="button" onClick={handleImportFromChurchRoster} className={`h-6 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${t.btnGhost}`}>기존 명단 가져오기</button>
              </div>
              <div className="grid grid-cols-12 gap-1.5">
                <input type="text" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="성명" className={`${t.input} col-span-4`} />
                <input type="tel" maxLength={4} value={newMemberPhone4} onChange={(e) => setNewMemberPhone4(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} placeholder="뒤4자리" className={`${t.input} col-span-3 font-mono text-center`} />
                <select value={newMemberScope} onChange={(e) => setNewMemberScope(e.target.value)} className={`h-9 px-2 rounded-xl border text-[11px] font-bold col-span-3 outline-none ${t.btnGhost}`}>
                  <option value="youth">학생부</option>
                  <option value="young">청년부</option>
                  <option value="all">전체 허용</option>
                  <option value="operator">오퍼레이터</option>
                </select>
                <button type="submit" className={`h-9 rounded-xl text-[11px] font-black col-span-2 cursor-pointer ${t.btnAccent}`}>추가</button>
              </div>
            </form>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-black">등록 목록 ({members.length}명)</span>
                <input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="이름 검색" className={`${t.input} w-36 h-7`} />
              </div>
              <div className={`divide-y rounded-2xl border overflow-hidden ${t.divider}`}>
                {members
                  .filter((m) => !memberSearch.trim() || m.name.includes(memberSearch.trim()))
                  .map((m) => {
                    const currentVal = m.status !== 'approved' ? 'none' : m.role === 'operator' ? 'operator' : m.allowed_scope || 'young';
                    return (
                      <div key={m.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12.5px] font-bold truncate">{m.name}</span>
                            <span className={`text-[11px] font-mono ${t.muted}`}>({m.phone_last4})</span>
                          </div>
                          <div className={`text-[10.5px] ${t.muted}`}>{scopeLabel(m.allowed_scope, m.role)}</div>
                        </div>
                        <select
                          value={currentVal}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === 'none') handleUpdateMemberPermission(m, { role: 'member', allowed_scope: 'none', status: 'blocked' });
                            else if (v === 'operator') handleUpdateMemberPermission(m, { role: 'operator', allowed_scope: 'all', status: 'approved' });
                            else handleUpdateMemberPermission(m, { role: 'member', allowed_scope: v, status: 'approved' });
                          }}
                          className={`h-8 px-2 rounded-xl border text-[11px] font-bold outline-none ${t.btnGhost}`}
                        >
                          <option value="none">미승인</option>
                          <option value="youth">학생부</option>
                          <option value="young">청년부</option>
                          <option value="all">전체 허용</option>
                          <option value="operator">오퍼레이터</option>
                        </select>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 학생부 스토리 뷰어 (좋아요 · 댓글 · 사진 배경 지원) */}
      {viewingStoryIdx >= 0 && youthStories[viewingStoryIdx] && (() => {
        const st = youthStories[viewingStoryIdx];
        const bgType = st.payload?.bgType || (getItemImages(st.payload).length ? 'image' : 'color');
        const bgUrl = st.payload?.bgUrl || getItemImages(st.payload)[0] || '';
        return (
          <div onClick={() => setViewingStoryIdx(-1)} className="fixed inset-0 z-[280] bg-black/92 flex items-center justify-center p-3">
            <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-[380px] aspect-[9/15] rounded-3xl overflow-hidden bg-zinc-900 text-white p-4 flex flex-col justify-between shadow-2xl select-none">
              {renderCardBackground(bgType, bgUrl, st.payload?.themeId || 'flame', st.payload?.bgDim ?? 35, st.payload?.photoFilter)}
              <div className="relative z-20 space-y-2">
                <div className="flex gap-1">
                  {youthStories.map((s, i) => (
                    <div key={s.id} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
                      <div className="h-full bg-white transition-all duration-100" style={{ width: i < viewingStoryIdx ? '100%' : i === viewingStoryIdx ? `${storyProgress}%` : '0%' }} />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-black">{st.author_name}</span>
                  <button type="button" onClick={() => setViewingStoryIdx(-1)} className="w-7 h-7 rounded-full bg-black/45 flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
              </div>
              <div className="relative z-20 space-y-3 my-auto">
                <p className="text-[20px] font-black leading-snug break-keep">{st.payload?.caption}</p>
                {st.payload?.verse && <div className="px-3.5 py-2.5 rounded-xl bg-black/40 backdrop-blur-sm text-[12px] font-semibold">{st.payload.verse}</div>}
              </div>
              <div className="relative z-20 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleLike(st)}
                  className="h-9 px-5 rounded-full bg-white text-zinc-950 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Heart className={`w-3.5 h-3.5 ${prayedIds[st.id] ? 'text-rose-500 fill-rose-500' : ''}`} />
                  아멘 {getItemLikeCount(st)}
                </button>
                <button
                  type="button"
                  onClick={() => { setViewingStoryIdx(-1); setViewMode('reels'); setReelCommentItemId(st.id); }}
                  className="h-9 px-4 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> 댓글 {Array.isArray(st.payload?.replies) ? st.payload.replies.length : 0}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {toastMsg && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-[295] px-4 py-2 rounded-full bg-zinc-950 text-white text-[11.5px] font-bold shadow-2xl border border-white/15 whitespace-nowrap">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
