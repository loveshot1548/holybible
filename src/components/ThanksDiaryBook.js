// src/components/ThanksDiaryBook.js (PART 1 — Inline 5-Year Drawer · Weather Fix · Multi-Photo Collage · 360° Rotate/Flip Stickers in IDB · Date-Isolated Prayers)
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  X,
  Image as ImageIcon,
  Plus,
  Trash2,
  Check,
  Undo2,
  Redo2,
  RotateCw,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  Pin,
  CalendarCheck,
  Search,
  Volume2,
  PenTool,
  Calendar as CalendarIcon,
  BookOpen,
  Camera,
  Download,
  Star,
  LayoutGrid,
  Grid3X3,
  Palette,
  Save,
  MousePointer2,
  Scissors,
  Layers,
  SlidersHorizontal,
  History,
  Settings2,
  Copy,
  Sun,
  Cloud,
  CloudRain,
  Snowflake,
  Edit3,
  BarChart3,
  Share2,
  FlipHorizontal2,
  Send,
  StickyNote
} from 'lucide-react';
import CryptoJS from 'crypto-js';
import { supabase } from '../lib/supabase';
import { BIBLE_66_CANON } from '../pages/BibleKnowledgeGalaxy';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from '../pages/Bible';
import { RealisticSixRingSpine } from './LeatherDiaryCoverOverlay';
import DiaryStickerBook from './DiaryStickerBook';
import { DailyDdayAndHabitStrip, DailyTimeTableWidget } from './DiarySpiralPlannerViews';
import GratitudeWeeklyView from './GratitudeWeeklyView';
import bibleData from '../ko_ko.json';

// =====================================================================
// 1. IndexedDB 대용량 영구 저장소 (그림·사진·스티커·콜라주 저장 누락 0%)
// =====================================================================
const IDB_NAME = 'gtc_thanks_diary_idb_v1';
const IDB_STORE = 'media_blobs';
let idbPromise = null;

function openDiaryIdb() {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

const HEAVY_MEDIA_LS_PREFIXES = [
  'thanks_book_sketch_',
  'thanks_book_photo_',
  'thanks_book_monthly_draw_',
  'thanks_book_stickers_v2_',
  'thanks_book_stickers_',
  'thanks_book_monthly_stickers_'
];

const HEAVY_MEDIA_LS_EXACT = [
  'diary_custom_sticker_lib_v1',
  'gtc_gram_draft'
];

function isHeavyMediaLsKey(k) {
  if (!k) return false;
  if (HEAVY_MEDIA_LS_EXACT.includes(k)) return true;
  return HEAVY_MEDIA_LS_PREFIXES.some((p) => k.startsWith(p));
}

async function diaryMediaSet(key, value) {
  const db = await openDiaryIdb();
  let savedToIdb = false;
  if (db) {
    savedToIdb = await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
  // ★ IndexedDB 저장 성공 시 localStorage에 무거운 미디어 중복 적재 중단 (5MB 용량 초과 원천 방지!)
  if (savedToIdb) {
    if (isHeavyMediaLsKey(key)) {
      try { localStorage.removeItem(key); } catch (_) {}
    }
    return true;
  }
  // IndexedDB 미지원 브라우저에 한해 소형 폴백
  try {
    const s = typeof value === 'string' ? value : JSON.stringify(value);
    if (s.length < 60000) localStorage.setItem(key, s);
  } catch (_) {}
  return false;
}

// ★ 기존 localStorage에 쌓여 5MB를 채우던 그림/사진/스티커를 IndexedDB로 안전 이관 후 용량 즉시 확보
let diaryMigrationDone = false;
async function migrateHeavyLocalStorageToIdb() {
  if (diaryMigrationDone || typeof window === 'undefined') return;
  diaryMigrationDone = true;
  const db = await openDiaryIdb();
  if (!db) return;
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (isHeavyMediaLsKey(k)) keys.push(k);
    }
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      let val = raw;
      if (k.startsWith('thanks_book_stickers') || k.startsWith('thanks_book_monthly_stickers') || k === 'diary_custom_sticker_lib_v1') {
        try { val = JSON.parse(raw); } catch (_) {}
      }
      const ok = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(val, k);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
      if (ok) {
        try { localStorage.removeItem(k); } catch (_) {}
      }
    }
  } catch (_) {}
}

// ★ 용량 초과(QuotaExceededError) 자동 복구 + IndexedDB 이중 백업 저장 헬퍼
function safeDiaryLocalSet(key, val, mirrorIdb = false) {
  const strVal = typeof val === 'string' ? val : JSON.stringify(val);
  if (mirrorIdb) {
    diaryMediaSet(`idb_text_${key}`, strVal).catch(() => {});
  }
  try {
    localStorage.setItem(key, strVal);
    return true;
  } catch (_) {
    try {
      // 1단계: IndexedDB에 보관되는 미디어/임시 드래프트 키 정리
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k !== key && isHeavyMediaLsKey(k)) toRemove.push(k);
      }
      toRemove.forEach((k) => { try { localStorage.removeItem(k); } catch (__) {} });
      localStorage.setItem(key, strVal);
      return true;
    } catch (__) {
      try {
        // 2단계: 같은 도메인의 초대용량(>200KB) 이미지 포함 임시 캐시 정리 후 재시도
        const heavy = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || k === key) continue;
          if (
            k.startsWith('blossom_naver_blog_archive_') ||
            k.startsWith('blossom_promo_archive_') ||
            k.startsWith('blossom_atelier_custom_textures_') ||
            k.startsWith('blossom_atelier_accessories_')
          ) {
            const v = localStorage.getItem(k) || '';
            if (v.length > 180000) heavy.push({ k, len: v.length });
          }
        }
        heavy.sort((a, b) => b.len - a.len);
        for (const item of heavy) {
          try { localStorage.removeItem(item.k); } catch (___) {}
          try {
            localStorage.setItem(key, strVal);
            return true;
          } catch (___) {}
        }
      } catch (___) {}
      // 최후 방어: IndexedDB에는 반드시 백업 보관
      diaryMediaSet(`idb_text_${key}`, strVal).catch(() => {});
      return false;
    }
  }
}

async function diaryMediaGet(key) {
  const db = await openDiaryIdb();
  if (db) {
    const val = await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val !== null && val !== undefined) return val;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function diaryMediaDel(key) {
  const db = await openDiaryIdb();
  if (db) {
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
  try {
    localStorage.removeItem(key);
  } catch (_) {}
}

// =====================================================================
// 2. 초경량 사이드바 폭 감지 Hook
// =====================================================================
function useActiveSidebarOffset(isOpen, overrideWidth) {
  const [leftOffset, setLeftOffset] = useState(0);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      setLeftOffset(0);
      return;
    }

    const findSidebar = () => {
      if (window.innerWidth < 768) return null;
      const byId = document.getElementById('app-sidebar');
      if (byId) return byId;
      const asides = document.querySelectorAll('aside');
      let bestEl = null;
      let bestRight = 0;
      for (let i = 0; i < asides.length; i++) {
        const el = asides[i];
        if (el.closest('.thanks-book-root')) continue;
        const r = el.getBoundingClientRect();
        if (r.left >= -10 && r.left <= 120 && r.width >= 44 && r.width <= 360 && r.height >= window.innerHeight * 0.5) {
          if (r.right > bestRight) {
            bestRight = r.right;
            bestEl = el;
          }
        }
      }
      return bestEl;
    };

    let ro = null;
    const measure = () => {
      if (typeof overrideWidth === 'number') {
        setLeftOffset(window.innerWidth >= 768 ? overrideWidth : 0);
        return;
      }
      if (window.innerWidth < 768) {
        setLeftOffset(0);
        return;
      }
      const el = findSidebar();
      if (!el) {
        setLeftOffset(0);
        return;
      }
      const r = el.getBoundingClientRect();
      setLeftOffset(r.width >= 44 && r.width <= 360 ? Math.ceil(r.right) : 0);
      if (!ro && typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          if (window.innerWidth < 768) return setLeftOffset(0);
          const nr = el.getBoundingClientRect();
          setLeftOffset(nr.width >= 44 && nr.width <= 360 ? Math.ceil(nr.right) : 0);
        });
        ro.observe(el);
      }
    };

    measure();
    const t1 = setTimeout(measure, 150);
    const t2 = setTimeout(measure, 400);
    window.addEventListener('resize', measure);
    document.addEventListener('transitionend', measure, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measure);
      document.removeEventListener('transitionend', measure, true);
      if (ro) ro.disconnect();
    };
  }, [isOpen, overrideWidth]);

  return leftOffset;
}

// =====================================================================
// 3. 암호화 · 성경 자동완성 · 원어 발음 · 이미지 압축 유틸
// =====================================================================
const CHAT_SECRET_KEY = process.env.REACT_APP_CHAT_SECRET || 'tree-secret-key-2026';
const ENC_PREFIX_V2 = 'ENC_GTC_v2::';
const ENC_PREFIX_V1 = 'ENC_GTC_v1::';

const encryptField = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (plainText.startsWith(ENC_PREFIX_V2) || plainText.startsWith(ENC_PREFIX_V1)) return plainText;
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

const speakWordCardAudio = (text, isOT = true) => {
  try {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const clean = String(text).replace(/[\u0591-\u05AF]/g, '');
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = isOT ? 'he-IL' : 'el-GR';
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch (_) {}
};

const DIARY_BIBLE_ABBR = {
  창: '창세기', 출: '출애굽기', 레: '레위기', 민: '민수기', 신: '신명기',
  수: '여호수아', 삿: '사사기', 룻: '룻기', 삼상: '사무엘상', 삼하: '사무엘하',
  왕상: '열왕기상', 왕하: '열왕기하', 대상: '역대상', 대하: '역대하',
  스: '에스라', 느: '느헤미야', 에: '에스더', 욥: '욥기', 시: '시편',
  잠: '잠언', 전: '전도서', 아: '아가', 사: '이사야', 렘: '예레미야',
  애: '예레미야애가', 겔: '에스겔', 단: '다니엘', 호: '호세아', 욜: '요엘',
  암: '아모스', 옵: '오바댜', 욘: '요나', 미: '미가', 나: '나훔',
  합: '하박국', 습: '스바냐', 학: '학개', 슥: '스가랴', 말: '말라기',
  마: '마태복음', 막: '마가복음', 눅: '누가복음', 요: '요한복음', 행: '사도행전',
  롬: '로마서', 고전: '고린도전서', 고후: '고린도후서', 갈: '갈라디아서',
  엡: '에베소서', 빌: '빌립보서', 골: '골로새서', 살전: '데살로니가전서',
  살후: '데살로니가후서', 딤전: '디모데전서', 딤후: '디모데후서', 딛: '디도서',
  몬: '빌레몬서', 히: '히브리서', 약: '야고보서', 벧전: '베드로전서',
  벧후: '베드로후서', 요일: '요한일서', 요이: '요한이서', 요삼: '요한삼서',
  유: '유다서', 계: '요한계시록'
};

function resolveDiaryVerseAutoComplete(textBeforeCursor, krv4Db = null) {
  if (!textBeforeCursor) return null;
  const match = textBeforeCursor.match(/(?:^|[\s\n(>])([가-힣]{1,6})\s*(\d+):(\d+)(?:[-~](\d+))?$/);
  if (!match) return null;
  const matchedToken = match[0].replace(/^[\s\n(>]/, '');
  const [, rawBook, chStr, vStartStr, vEndStr] = match;
  const chapter = parseInt(chStr, 10) || 1;
  const startV = parseInt(vStartStr, 10) || 1;
  const endV = vEndStr ? parseInt(vEndStr, 10) : startV;

  const bookKo = DIARY_BIBLE_ABBR[rawBook] || rawBook;
  const canon = BIBLE_66_CANON.find(
    (b) => b.ko === bookKo || b.en.toLowerCase() === rawBook.toLowerCase() || b.ko.startsWith(rawBook)
  );
  if (!canon) return null;

  const chIdx = Math.max(0, chapter - 1);
  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);
  let chapArr =
    activeKrv4?.[canon.en]?.[chIdx] ||
    activeKrv4?.[canon.ko]?.[chIdx] ||
    getKrv4ChapterVerses(canon.en, chapter);

  if (!Array.isArray(chapArr) || chapArr.length === 0) {
    const rawBookObj = (Array.isArray(bibleData) ? bibleData : []).find(
      (b) => b.name === canon.en || b.name === canon.ko
    );
    chapArr = rawBookObj?.chapters?.[chIdx] || [];
  }

  const verses = [];
  for (let v = startV; v <= endV; v++) {
    if (!chapArr[v - 1]) continue;
    const rawStr = String(chapArr[v - 1]).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    const { pureText } = splitPericopeAndVerse(rawStr);
    verses.push(endV > startV ? `(${v}) ${pureText}` : pureText);
  }
  if (verses.length === 0) return null;

  const label = `${canon.ko} ${chapter}:${startV}${endV > startV ? `-${endV}` : ''}`;
  return { matchedToken, label, formatted: `[${label}] ${verses.join(' ')} ` };
}

const getTodayYmd = () => {
  const o = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - o).toISOString().split('T')[0];
};

const addDaysToYmd = (ymd, delta) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const formatKoreanDateHeader = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const daysEn = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const daysKo = ['일', '월', '화', '수', '목', '금', '토'];
  const monthsEn = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
  ];
  return {
    year: y,
    monthNum: m,
    month: String(m).padStart(2, '0'),
    monthEn: monthsEn[m - 1] || '',
    day: String(d).padStart(2, '0'),
    dowEn: daysEn[dt.getDay()],
    dowKo: daysKo[dt.getDay()],
    isWeekend: dt.getDay() === 0 || dt.getDay() === 6
  };
};

const compressImageFile = (file, maxDim = 640, mime = 'image/jpeg', quality = 0.84) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        const ratio = Math.min(maxDim / w, maxDim / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
      }
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL(mime, quality));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

// =====================================================================
// 4. 정통 일본 문구 팔레트 · 8종 종이 · 8종 브러시
// =====================================================================
const MONTH_ABBRS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const INDEX_TAB_THEMES = {
  muted: {
    label: '뮤티드',
    preview: '#C48B7B',
    text: '#231F1D',
    colors: ['#E29587', '#E6A77E', '#DFC07D', '#B6C987', '#8FBE94', '#7EB5AC', '#7EA8C2', '#8C9DC2', '#A195BF', '#B895B8', '#C996A8', '#C98A8E']
  },
  latte: {
    label: '라떼',
    preview: '#B38B67',
    text: '#2B2016',
    colors: ['#EDE0D4', '#E6D5C3', '#DEC8B1', '#D4BA9E', '#C9AC8C', '#BE9E7B', '#B2906B', '#A6825D', '#987551', '#8A6947', '#7B5C3E', '#6C5035']
  },
  matcha: {
    label: '말차',
    preview: '#7BA072',
    text: '#1C2B19',
    colors: ['#E6EFE2', '#DAE7D4', '#CDDDC6', '#BFD3B7', '#B0C8A7', '#A0BC96', '#90AF86', '#80A276', '#709366', '#628459', '#55754D', '#496642']
  },
  candy: {
    label: '캔디',
    preview: '#F48FB1',
    text: '#2B2420',
    colors: ['#F7A1C4', '#F8A9A8', '#FBC292', '#FBE08B', '#D5E98B', '#9CE0A0', '#96DDF4', '#A7C7F7', '#B8B5F5', '#D6B0F5', '#E8A5E3', '#F497B8']
  },
  rose: {
    label: '로즈',
    preview: '#E57A9E',
    text: '#3A1C26',
    colors: ['#FCE4EC', '#F9D3DF', '#F6C1D2', '#F2AEC4', '#EE9BB6', '#E988A8', '#E3759B', '#DC648E', '#D15782', '#C44D78', '#B6446E', '#A83B64']
  },
  ocean: {
    label: '오션',
    preview: '#5C8EB5',
    text: '#102233',
    colors: ['#DCEAF5', '#CBE0F0', '#B8D4EA', '#A3C6E2', '#8DB7DA', '#77A7D0', '#6397C5', '#5186B8', '#4276A8', '#366797', '#2C5884', '#234A71']
  },
  mono: {
    label: '모노',
    preview: '#1F1F22',
    text: '#FFFFFF',
    colors: Array(12).fill('#1B1C1E')
  },
  dark: {
    label: '다크',
    preview: '#3A3B40',
    text: '#E4E4E7',
    colors: Array(12).fill('#27282D')
  }
};

const PAPER_STYLES = [
  { id: 'grid', label: '모눈', swatch: '#FAF8F2' },
  { id: 'dot', label: '도트', swatch: '#F8F6F0' },
  { id: 'lined', label: '유선', swatch: '#FBF9F5' },
  { id: 'white', label: '순백 무지', swatch: '#FFFFFF' },
  { id: 'ivory', label: '토모에리버', swatch: '#F7F1E3' },
  { id: 'hanji', label: '전통 한지', swatch: '#F3EBDC' },
  { id: 'kraft', label: '크라프트', swatch: '#E5D3B3' },
  { id: 'mintgrid', label: '민트 모눈', swatch: '#F1F8F5' }
];

const PRO_BRUSH_TOOLS = [
  { id: 'fountain', label: '만년필' },
  { id: 'pencil', label: '연필' },
  { id: 'pastel', label: '파스텔' },
  { id: 'watercolor', label: '수채화' },
  { id: 'highlighter', label: '형광펜' },
  { id: 'marker', label: '사인펜' },
  { id: 'ruler', label: '화살표' },
  { id: 'eraser', label: '지우개' }
];

const DIARY_COLOR_SWATCHES = [
  '#2C2A27', '#B8523A', '#3B526B', '#4A6B53', '#A67C52', '#6B5B7B',
  '#E29587', '#E6A77E', '#DFC07D', '#8FBE94', '#7EA8C2', '#B895B8'
];

const CATEGORY_COLOR_PRESETS = ['#B8523A', '#4A6B53', '#3B526B', '#8C6D46', '#7A5468', '#5B6E7D', '#9A6B4C', '#3F4E4F'];

const DEFAULT_PURPOSE_CATEGORIES = [
  { id: 'family', label: '가정', color: '#B8523A' },
  { id: 'church', label: '교회', color: '#3B526B' },
  { id: 'health', label: '건강', color: '#4A6B53' },
  { id: 'work', label: '일상', color: '#8C6D46' },
  { id: 'relation', label: '관계', color: '#7A5468' },
  { id: 'spirit', label: '영성', color: '#3F4E4F' }
];

const WEATHER_OPTIONS = [
  { id: 'sunny', label: '맑음', icon: Sun, color: '#C07A3E' },
  { id: 'cloudy', label: '구름', icon: Cloud, color: '#78756E' },
  { id: 'rain', label: '비', icon: CloudRain, color: '#4A6B82' },
  { id: 'snow', label: '눈', icon: Snowflake, color: '#6488A3' }
];

const PHOTO_FRAMES = [
  { id: 'none', label: '투명' },
  { id: 'polaroid', label: '폴라로이드' },
  { id: 'rounded', label: '라운드' },
  { id: 'circle', label: '원형' },
  { id: 'rect', label: '사각' }
];

const SCHEDULE_TYPES = [
  { id: 'special', label: '특수', color: '#B8523A', bg: 'bg-[#B8523A]/12 text-[#B8523A] dark:text-[#E8937E]' },
  { id: 'general', label: '일반', color: '#3B526B', bg: 'bg-[#3B526B]/12 text-[#3B526B] dark:text-[#93B4D4]' }
];

const DOT_LEGEND = [
  { id: 'thanks', label: '감사', color: '#B8523A' },
  { id: 'prayer', label: '기도', color: '#4A6B53' },
  { id: 'special', label: '특수일정', color: '#C2410C' },
  { id: 'general', label: '일정', color: '#3B526B' },
  { id: 'sketch', label: '다꾸·사진', color: '#7A5468' }
];

const HANJI_NOISE_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.07'/%3E%3C/svg%3E";

function ProBrushIconSvg({ type, color, active, small = false }) {
  const uid = `b_${type}_${small ? 's' : 'l'}`;
  const sizeCls = small ? 'w-4 h-6' : 'w-6 h-9 sm:w-7 sm:h-10';
  return (
    <svg
      viewBox="0 0 36 52"
      className={`${sizeCls} transition-transform duration-150 ${active ? '-translate-y-1 scale-110' : 'opacity-80 hover:opacity-100'}`}
      style={{ filter: 'drop-shadow(0 1px 2px rgba(15,23,42,0.14))' }}
    >
      <defs>
        <linearGradient id={`w_${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#E5E1D8" />
          <stop offset="35%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D6D1C6" />
        </linearGradient>
      </defs>

      {type === 'fountain' && (
        <g>
          <path d="M18 3 L24 15 L21.5 20 L14.5 20 L12 15 Z" fill="#94A3B8" stroke="#475569" strokeWidth="0.9" />
          <line x1="18" y1="3" x2="18" y2="13" stroke="#1E293B" strokeWidth="1.2" />
          <rect x="11" y="20" width="14" height="32" rx="2" fill={`url(#w_${uid})`} />
          <rect x="11" y="24" width="14" height="5" fill={color} />
        </g>
      )}
      {type === 'pencil' && (
        <g>
          <polygon points="18,4 25,20 11,20" fill="#E6C7A2" />
          <polygon points="18,4 20.8,11 15.2,11" fill={color} />
          <rect x="11" y="20" width="14" height="32" fill={`url(#w_${uid})`} />
          <rect x="11" y="24" width="14" height="4" fill={color} />
        </g>
      )}
      {type === 'pastel' && (
        <g>
          <path d="M12 13 L15 5 L21 5 L24 13 Z" fill={color} />
          <rect x="10.5" y="13" width="15" height="39" rx="2" fill={color} opacity="0.88" />
          <rect x="10.5" y="20" width="15" height="16" fill="#FFFFFF" opacity="0.82" />
          <line x1="10.5" y1="24" x2="25.5" y2="24" stroke={color} strokeWidth="2" />
          <line x1="10.5" y1="32" x2="25.5" y2="32" stroke={color} strokeWidth="2" />
        </g>
      )}
      {type === 'watercolor' && (
        <g>
          <path d="M18 4 C22.5 10 23.5 16 21.5 20 L14.5 20 C12.5 16 13.5 10 18 4 Z" fill={color} />
          <rect x="12" y="20" width="12" height="4" fill="#CBD5E1" />
          <rect x="11" y="24" width="14" height="28" rx="2" fill={`url(#w_${uid})`} />
          <rect x="11" y="28" width="14" height="3" fill={color} />
        </g>
      )}
      {type === 'highlighter' && (
        <g>
          <polygon points="13,15 15,6 23,8 23,15" fill={color} opacity="0.72" />
          <rect x="10" y="15" width="16" height="37" rx="2.5" fill={`url(#w_${uid})`} />
          <rect x="10" y="21" width="16" height="10" fill={color} opacity="0.65" />
        </g>
      )}
      {type === 'marker' && (
        <g>
          <path d="M14.5 16 L16.5 6 L19.5 6 L21.5 16 Z" fill={color} />
          <rect x="11" y="16" width="14" height="36" rx="2" fill={`url(#w_${uid})`} />
          <rect x="11" y="22" width="14" height="6" fill={color} />
        </g>
      )}
      {type === 'ruler' && (
        <g>
          <rect x="9.5" y="7" width="17" height="45" rx="2" fill={`url(#w_${uid})`} stroke="#CBD5E1" strokeWidth="1" />
          {[13, 19, 25, 31, 37, 43].map((y, idx) => (
            <line key={y} x1="10" y1={y} x2={idx % 2 === 0 ? '19' : '15'} y2={y} stroke="#475569" strokeWidth="1.3" />
          ))}
        </g>
      )}
      {type === 'eraser' && (
        <g>
          <rect x="9" y="10" width="18" height="14" rx="3.5" fill="#D48484" />
          <rect x="8.5" y="22" width="19" height="30" rx="2" fill={`url(#w_${uid})`} />
          <rect x="8.5" y="22" width="19" height="3.5" fill="#CBD5E1" />
        </g>
      )}
    </svg>
  );
}

function renderStrokeSegment(ctx, tool, prev, pt, startPt, snapshot, color, size, opacity = 1) {
  if (tool === 'ruler' && snapshot && startPt) {
    ctx.putImageData(snapshot, 0, 0);
    const dx = pt.x - startPt.x;
    const dy = pt.y - startPt.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(10, size * 2.8);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.8, size * 0.95);
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(startPt.x, startPt.y);
    ctx.lineTo(pt.x, pt.y);
    if (dist > 16) {
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - headLen * Math.cos(angle - Math.PI / 6), pt.y - headLen * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - headLen * Math.cos(angle + Math.PI / 6), pt.y - headLen * Math.sin(angle + Math.PI / 6));
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(8, size * 3.6);
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  } else if (tool === 'fountain') {
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const speedFactor = Math.max(0.5, Math.min(1.35, 1.3 - dist * 0.025));
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.1, size * 0.95 * speedFactor * (0.75 + pt.pressure * 0.5));
    ctx.globalAlpha = 0.96 * opacity;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  } else if (tool === 'marker') {
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, size * 1.65);
    ctx.globalAlpha = 0.88 * opacity;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  } else if (tool === 'highlighter') {
    ctx.strokeStyle = color;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(8, size * 2.8);
    ctx.globalAlpha = 0.24 * opacity;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  } else if (tool === 'pastel') {
    ctx.fillStyle = color;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / 2.2));
    const radius = Math.max(2.5, size * 1.35);
    for (let i = 0; i <= steps; i++) {
      const tx = prev.x + ((pt.x - prev.x) * i) / steps;
      const ty = prev.y + ((pt.y - prev.y) * i) / steps;
      const grains = Math.min(22, Math.max(8, Math.round(radius * 2.1)));
      for (let g = 0; g < grains; g++) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius;
        const gx = tx + Math.cos(ang) * r;
        const gy = ty + Math.sin(ang) * r;
        ctx.globalAlpha = (0.28 + Math.random() * 0.45) * opacity;
        const dotSize = 1.2 + Math.random() * 1.8;
        ctx.fillRect(gx, gy, dotSize, dotSize);
      }
    }
  } else if (tool === 'watercolor') {
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / 3.5));
    for (let i = 0; i <= steps; i++) {
      const tx = prev.x + ((pt.x - prev.x) * i) / steps;
      const ty = prev.y + ((pt.y - prev.y) * i) / steps;
      const r = Math.max(4, size * (2.3 + Math.random() * 0.8));
      const grad = ctx.createRadialGradient(tx, ty, r * 0.1, tx, ty, r);
      grad.addColorStop(0, `${color}18`);
      grad.addColorStop(0.72, `${color}22`);
      grad.addColorStop(1, `${color}00`);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'pencil') {
    ctx.fillStyle = color;
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / 1.5));
    for (let i = 0; i <= steps; i++) {
      const tx = prev.x + ((pt.x - prev.x) * i) / steps;
      const ty = prev.y + ((pt.y - prev.y) * i) / steps;
      for (let g = 0; g < 6; g++) {
        ctx.globalAlpha = (0.22 + Math.random() * 0.36) * opacity;
        ctx.fillRect(
          tx + (Math.random() - 0.5) * size * 1.65,
          ty + (Math.random() - 0.5) * size * 1.65,
          1.2,
          1.2
        );
      }
    }
  }
  ctx.restore();
}

// =====================================================================
// 5. 메인 컴포넌트 시작
// =====================================================================

// =====================================================================
// 4-B. Pinvale 스타일 코르크 핀보드 · 찢어진 포스트잇 엔진 (긴급기도 · 이슈 · 특이사항)
// =====================================================================
const PINBOARD_STORAGE_KEY = 'thanks_book_pinboard_v1';

const PIN_CATEGORIES = [
  { id: 'urgent_prayer', label: '긴급 기도', badgeBg: '#FEE2E2', badgeInk: '#B91C1C', pinColor: '#DC2626' },
  { id: 'issue', label: '이슈 · 알림', badgeBg: '#FEF3C7', badgeInk: '#B45309', pinColor: '#D97706' },
  { id: 'must_know', label: '알아야 할 것', badgeBg: '#DBEAFE', badgeInk: '#1D4ED8', pinColor: '#2563EB' },
  { id: 'special', label: '특이사항', badgeBg: '#DCFCE7', badgeInk: '#15803D', pinColor: '#16A34A' }
];

const PIN_NOTE_COLORS = [
  { id: 'yellow', label: '레몬', bg: '#FEF3A3', border: '#E5D36A', ink: '#2B2415' },
  { id: 'sky', label: '스카이', bg: '#D0EAFF', border: '#9CC8EB', ink: '#17293D' },
  { id: 'pink', label: '로즈', bg: '#FFD6E6', border: '#E9AEC6', ink: '#3B1927' },
  { id: 'mint', label: '민트', bg: '#CFF6DA', border: '#9CD9AE', ink: '#153320' },
  { id: 'peach', label: '피치', bg: '#FFE0C2', border: '#E6BA90', ink: '#3B2312' }
];

// Pinvale TearSheet.tsx 절차적 찢어진 종이 하단 윤곽 (CSS clip-path polygon 생성)
function buildTearPolygon(seedNum = 101) {
  let r = Math.abs(Number(seedNum) * 9301 + 49297) % 233280;
  const rand = () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
  const pts = ['0% 0%', '100% 0%', '100% 95.5%'];
  const steps = 16;
  for (let i = steps; i >= 0; i--) {
    const xPct = ((i / steps) * 100).toFixed(1);
    const yPct = (94.5 + rand() * 5.2).toFixed(1);
    pts.push(`${xPct}% ${yPct}%`);
  }
  return `polygon(${pts.join(', ')})`;
}

function PinvalePushPin({ color = '#DC2626' }) {
  return (
    <svg width="24" height="26" viewBox="0 0 24 26" className="drop-shadow-[0_3px_3px_rgba(0,0,0,0.38)] pointer-events-none select-none">
      <ellipse cx="13" cy="21" rx="4.5" ry="2.2" fill="rgba(0,0,0,0.22)" />
      <circle cx="12" cy="10" r="7.2" fill={color} />
      <circle cx="10" cy="7.8" r="2.4" fill="rgba(255,255,255,0.48)" />
      <circle cx="12" cy="10" r="7.2" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1" />
      <circle cx="12" cy="11.2" r="2.6" fill="rgba(0,0,0,0.16)" />
    </svg>
  );
}

function resolveCurrentDiaryWriterName(authUserProp = null) {
  if (typeof authUserProp === 'string' && authUserProp.trim()) return authUserProp.trim();
  if (authUserProp && typeof authUserProp === 'object') {
    const direct = authUserProp.name || authUserProp.user_name || authUserProp.username;
    if (direct && String(direct).trim()) return String(direct).trim();
  }
  try {
    const keys = ['church_auth_user', 'login_user_name', 'goodtree_auth_user', 'qt_auth_user', 'authUser', 'currentUser', 'gt_user', 'user'];
    for (let i = 0; i < keys.length; i++) {
      const raw = localStorage.getItem(keys[i]);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'string' && parsed.trim()) return parsed.trim();
        const nm = parsed?.name || parsed?.user_name || parsed?.username;
        if (nm && String(nm).trim()) return String(nm).trim();
      } catch (_) {
        if (raw.trim() && raw.length < 30) return raw.trim();
      }
    }
  } catch (_) {}
  return '성도';
}


// ★ Cell.js와 공유하는 IndexedDB 백업 큐 (localStorage 5MB 초과 시에도 목장 전송 100% 보장)
const SHARED_CELL_IDB_NAME = 'gtc_cell_backup_idb_v1';
const SHARED_CELL_IDB_STORE = 'cell_kv';

function openSharedCellIdb() {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(SHARED_CELL_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SHARED_CELL_IDB_STORE)) db.createObjectStore(SHARED_CELL_IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function sharedCellIdbGet(key) {
  const db = await openSharedCellIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SHARED_CELL_IDB_STORE, 'readonly');
      const req = tx.objectStore(SHARED_CELL_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function sharedCellIdbSet(key, val) {
  const db = await openSharedCellIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(SHARED_CELL_IDB_STORE, 'readwrite');
      tx.objectStore(SHARED_CELL_IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

function getDiaryWeekRangeStr(ymdStr) {
  const clean = String(ymdStr || '').slice(0, 10);
  const dt = /^\d{4}-\d{2}-\d{2}$/.test(clean) ? new Date(`${clean}T00:00:00`) : new Date();
  const day = dt.getDay();
  const diffToMon = (day === 0 ? -6 : 1) - day;
  const mon = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + diffToMon);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${fmt(mon)} ~ ${fmt(sun)}`;
}

async function resolveDiaryUserCellName(authUserProp = null, writerName = '') {
  try {
    const activeCell = localStorage.getItem('active_cell_name');
    if (activeCell && activeCell !== '목장 미배정' && activeCell !== '리더십 연합') return activeCell;
  } catch (_) {}

  const direct = authUserProp?.shepherdName || authUserProp?.group;
  if (direct && direct !== '목장 미배정') return direct;

  try {
    const stored = JSON.parse(localStorage.getItem('church_auth_user') || 'null');
    const sGroup = stored?.shepherdName || stored?.group;
    if (sGroup && sGroup !== '목장 미배정') return sGroup;
  } catch (_) {}

  if (supabase && writerName && writerName !== '성도') {
    try {
      const { data: mRows } = await supabase.from('cell_members').select('cell_id').eq('user_name', writerName);
      const cellIds = (mRows || []).map((r) => r.cell_id).filter(Boolean);
      if (cellIds.length > 0) {
        const { data: cRows } = await supabase.from('cells').select('name').in('id', cellIds);
        const found = cRows?.[0]?.name;
        if (found) {
          try { localStorage.setItem('active_cell_name', found); } catch (_) {}
          return found;
        }
      }
    } catch (_) {}
  }
  return '';
}

async function syncDiaryPayloadToCellCloud({ kind, writer, date, thanksText = '', prayerTexts = [], authUserProp = null }) {
  const cellName = await resolveDiaryUserCellName(authUserProp, writer);
  const weekRange = getDiaryWeekRangeStr(date);
  const scopeKey = cellName ? `cell::${cellName}` : '';
  const nowId = Date.now();

  const newPrayerEntries = (prayerTexts || []).filter(Boolean).map((txt, idx) => ({
    id: `diary_pr_${date}_${nowId}_${idx}`,
    name: writer,
    author: writer,
    text: txt,
    date,
    weekRange,
    scopeKey,
    answered: false,
    source: '감사 다이어리'
  }));

  const newGratitudeEntry = thanksText
    ? {
        id: `imp_diary_th_${date}_${nowId}`,
        name: writer,
        text: thanksText,
        date,
        weekRange,
        likes: 0,
        importedFrom: '감사 다이어리'
      }
    : null;

  const mergeSubmission = (subsArr) => {
    const list = Array.isArray(subsArr) ? [...subsArr] : [];
    const existingIdx = list.findIndex(
      (s) =>
        s &&
        s.name === writer &&
        (s.weekRange ? s.weekRange === weekRange : s.date === date) &&
        (!scopeKey || !s.scopeKey || s.scopeKey === scopeKey)
    );
    const dedupeJoin = (a, b) => {
      const seen = new Set();
      return [a, b]
        .filter(Boolean)
        .join('\n')
        .split('\n')
        .map((x) => x.trim())
        .filter((x) => {
          if (!x || seen.has(x)) return false;
          seen.add(x);
          return true;
        })
        .join('\n');
    };
    const addedPrayerText = (prayerTexts || []).filter(Boolean).join('\n');
    if (existingIdx >= 0) {
      const prev = list[existingIdx];
      const prevThanks = decryptField(prev.thanksShare || '');
      const prevPrayer = decryptField(prev.prayerReq || '');
      const nextThanks = thanksText ? dedupeJoin(prevThanks, thanksText) : prevThanks;
      const nextPrayer = addedPrayerText ? dedupeJoin(prevPrayer, addedPrayerText) : prevPrayer;
      list[existingIdx] = {
        ...prev,
        shepherdName: prev.shepherdName || cellName,
        scopeKey: prev.scopeKey || scopeKey,
        weekRange: prev.weekRange || weekRange,
        thanksShare: encryptField(nextThanks),
        prayerReq: encryptField(nextPrayer)
      };
      return list;
    }
    return [
      {
        id: nowId,
        name: writer,
        shepherdName: cellName,
        scopeKey,
        weekRange,
        wordShare: encryptField(''),
        thanksShare: encryptField(thanksText || ''),
        prayerReq: encryptField(addedPrayerText || ''),
        date,
        source: '감사 다이어리'
      },
      ...list
    ];
  };

  // 1) 로컬 global_cell_data + 공유 Cell IndexedDB 즉시 동기화
  try {
    let localGlobal = {};
    try {
      localGlobal = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
    } catch (_) {}
    if (!localGlobal.submissions && !localGlobal.groupPrayers) {
      const idbRaw = await sharedCellIdbGet('global_cell_data');
      if (idbRaw) {
        try { localGlobal = typeof idbRaw === 'string' ? JSON.parse(idbRaw) : idbRaw; } catch (_) {}
      }
    }
    const prevPrayers = Array.isArray(localGlobal.groupPrayers) ? localGlobal.groupPrayers : [];
    const existingPKeys = new Set(prevPrayers.map((p) => `${p?.name}::${p?.date}::${decryptField(p?.text || '').trim()}`));
    const addPrayers = newPrayerEntries.filter((p) => !existingPKeys.has(`${p.name}::${p.date}::${p.text.trim()}`));
    const nextSubs = (thanksText || prayerTexts.length > 0) && cellName ? mergeSubmission(localGlobal.submissions) : (localGlobal.submissions || []);
    const nextGlobal = {
      ...localGlobal,
      submissions: nextSubs,
      groupPrayers: [...addPrayers, ...prevPrayers].slice(0, 150)
    };
    safeDiaryLocalSet('global_cell_data', nextGlobal, false);
    await sharedCellIdbSet('global_cell_data', JSON.stringify(nextGlobal));

    if (newGratitudeEntry && scopeKey) {
      const feedKey = `gratitude_feed_v2_${scopeKey}`;
      let curFeed = [];
      try { curFeed = JSON.parse(localStorage.getItem(feedKey) || '[]'); } catch (_) {}
      if (!Array.isArray(curFeed) || curFeed.length === 0) {
        const idbFeed = await sharedCellIdbGet(feedKey);
        if (idbFeed) {
          try { curFeed = typeof idbFeed === 'string' ? JSON.parse(idbFeed) : idbFeed; } catch (_) {}
        }
      }
      const exists = (Array.isArray(curFeed) ? curFeed : []).some(
        (f) => f && f.name === newGratitudeEntry.name && f.date === newGratitudeEntry.date && decryptField(f.text || '').trim() === newGratitudeEntry.text.trim()
      );
      if (!exists) {
        const nextFeed = [newGratitudeEntry, ...(Array.isArray(curFeed) ? curFeed : [])].slice(0, 80);
        safeDiaryLocalSet(feedKey, nextFeed, false);
        await sharedCellIdbSet(feedKey, JSON.stringify(nextFeed));
      }
    }
  } catch (_) {}

  // 2) Supabase cell_groups 직접 read-merge-upsert (목장 화면 열지 않아도 클라우드에 영구 저장!)
  let cloudOk = false;
  if (supabase && cellName) {
    try {
      const { data: existingRow } = await supabase
        .from('cell_groups')
        .select('data')
        .eq('group_name', cellName)
        .maybeSingle();
      const base = existingRow?.data && typeof existingRow.data === 'object' ? existingRow.data : {};
      const basePrayers = Array.isArray(base.groupPrayers) ? base.groupPrayers : [];
      const basePKeys = new Set(basePrayers.map((p) => `${p?.name}::${p?.date}::${decryptField(p?.text || '').trim()}`));
      const addCloudPrayers = newPrayerEntries.filter((p) => !basePKeys.has(`${p.name}::${p.date}::${p.text.trim()}`));

      const baseFeed = Array.isArray(base.gratitudeFeed) ? base.gratitudeFeed : [];
      const feedExists = newGratitudeEntry
        ? baseFeed.some((f) => f && f.name === newGratitudeEntry.name && f.date === newGratitudeEntry.date && decryptField(f.text || '').trim() === newGratitudeEntry.text.trim())
        : true;

      const nextPayload = {
        ...base,
        submissions: mergeSubmission(base.submissions).slice(0, 120),
        groupPrayers: [...addCloudPrayers, ...basePrayers].slice(0, 150),
        gratitudeFeed: !feedExists && newGratitudeEntry ? [newGratitudeEntry, ...baseFeed].slice(0, 80) : baseFeed
      };

      const { error } = await supabase
        .from('cell_groups')
        .upsert([{ group_name: cellName, data: nextPayload }], { onConflict: 'group_name' });
      if (error) {
        const { data: updRows } = await supabase
          .from('cell_groups')
          .update({ data: nextPayload })
          .eq('group_name', cellName)
          .select('group_name');
        if (!updRows || updRows.length === 0) {
          await supabase.from('cell_groups').insert([{ group_name: cellName, data: nextPayload }]);
        }
      }
      cloudOk = true;
    } catch (_) {}
  }

  // 3) 전용 미러링 대상('정신동')인 경우 __shared_owner_feed__에도 동시 미러링
  if (supabase && writer === '정신동') {
    try {
      const { data } = await supabase.from('cell_groups').select('data').eq('group_name', '__shared_owner_feed__').maybeSingle();
      const prev = data?.data || { prayers: [], gratitudes: [] };
      const nextOwner = {
        prayers: newPrayerEntries.length > 0 ? [...newPrayerEntries, ...(prev.prayers || [])].slice(0, 40) : (prev.prayers || []),
        gratitudes: newGratitudeEntry ? [newGratitudeEntry, ...(prev.gratitudes || [])].slice(0, 40) : (prev.gratitudes || [])
      };
      await supabase.from('cell_groups').upsert([{ group_name: '__shared_owner_feed__', data: nextOwner }], { onConflict: 'group_name' });
    } catch (_) {}
  }

  window.dispatchEvent(new Event('storage'));
  window.dispatchEvent(new CustomEvent('cell-incoming-updated'));
  return { cellName, cloudOk };
}

export default function ThanksDiaryBook({
  isOpen,
  onClose,
  isDarkMode,
  initialDate,
  updateDay,
  currDay,
  globalPrayers,
  setGlobalPrayers,
  sidebarWidth,
  setActiveScreen,
  authUser
}) {
  const sidebarLeftOffset = useActiveSidebarOffset(isOpen, sidebarWidth);

  // ★ currDay 참조 분리 (날씨/기분 선택 후 원복 버그 원천 차단)
  const currDayRef = useRef(currDay || {});
  useEffect(() => {
    currDayRef.current = currDay || {};
  }, [currDay]);

  // ★ 앱 진입 시 기존 localStorage에 중복 적재된 그림/사진/스티커를 IndexedDB로 즉시 이관해 5MB 공간 확보
  useEffect(() => {
    if (isOpen) {
      migrateHeavyLocalStorageToIdb().catch(() => {});
    }
  }, [isOpen]);

  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = typeof isDarkMode === 'boolean' ? isDarkMode : systemDark;

  const [krv4Db, setKrv4Db] = useState(() => (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null));
  useEffect(() => {
    ensureKrv4TxtLoaded().then((db) => db && setKrv4Db(db));
  }, []);

  const todayYmd = getTodayYmd();
  const [currentDate, setCurrentDate] = useState(initialDate || todayYmd);

  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen && !prevOpenRef.current && initialDate) {
      setCurrentDate(initialDate);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, initialDate]);
  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'weekly' | 'daily' | 'sketch' | 'pinboard'
  const [dailyTotalMinutes, setDailyTotalMinutes] = useState(0);
  const [pinNotes, setPinNotes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PINBOARD_STORAGE_KEY) || 'null');
      if (Array.isArray(saved)) return saved;
    } catch (_) {}
    return [
      {
        id: 'pin_welcome_1',
        title: '긴급 기도 · 이슈 포스트잇',
        content: '중요한 기도제목, 목장 이슈, 꼭 기억해야 할 특이사항을 색깔별 포스트잇으로 꽂아두세요.',
        category: 'urgent_prayer',
        colorId: 'yellow',
        pinned: true,
        done: false,
        date: todayYmd,
        seed: 107,
        tilt: -1.1
      }
    ];
  });
  const [pinFilter, setPinFilter] = useState('all'); // 'all' | 'pinned' | 'done' | category id
  const [pinDraft, setPinDraft] = useState({
    title: '',
    content: '',
    category: 'urgent_prayer',
    colorId: 'yellow',
    pinned: true
  });

  const persistPinNotes = useCallback((updater) => {
    setPinNotes((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        safeDiaryLocalSet(PINBOARD_STORAGE_KEY, next, true);
      } catch (_) {}
      return next;
    });
  }, []);

  const handleAddPinNote = (e) => {
    if (e) e.preventDefault();
    const title = pinDraft.title.trim();
    const content = pinDraft.content.trim();
    if (!title && !content) return showToast('포스트잇 제목이나 내용을 입력해 주세요.');
    const seed = Date.now() % 9973;
    const tilt = Number((((seed % 25) - 12) * 0.12).toFixed(2));
    const item = {
      id: `pin_${Date.now()}`,
      title: title || PIN_CATEGORIES.find((c) => c.id === pinDraft.category)?.label || '메모',
      content,
      category: pinDraft.category,
      colorId: pinDraft.colorId,
      pinned: Boolean(pinDraft.pinned),
      done: false,
      date: currentDate,
      seed,
      tilt
    };
    persistPinNotes((prev) => [item, ...prev]);
    setPinDraft((p) => ({ ...p, title: '', content: '' }));
    showToast('포스트잇이 코르크 보드에 꽂혔습니다.');
  };

  const [categories, setCategories] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('thanks_book_custom_categories_v1') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return DEFAULT_PURPOSE_CATEGORIES;
  });
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatColor, setNewCatColor] = useState('#B8523A');
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatLabel, setEditingCatLabel] = useState('');

  const persistCategories = useCallback((nextCats) => {
    setCategories(nextCats);
    safeDiaryLocalSet('thanks_book_custom_categories_v1', nextCats, false);
  }, []);

  const [monthlyInteractMode, setMonthlyInteractMode] = useState('select');
  const [monthlyCols, setMonthlyCols] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? '3col' : '7col'
  );
  const [monthlyUndoStack, setMonthlyUndoStack] = useState([]);
  const [monthlyRedoStack, setMonthlyRedoStack] = useState([]);
  const [monthlyStickers, setMonthlyStickers] = useState([]);
  const [selectedMonthlyStickerId, setSelectedMonthlyStickerId] = useState(null);
  const [draggingMonthlySticker, setDraggingMonthlySticker] = useState(null);

  const [brushDockExpanded, setBrushDockExpanded] = useState(false);

  // 3D 책장 넘김 상태
  const [sketchSubView, setSketchSubView] = useState('shelf');
  const [shelfFocusDate, setShelfFocusDate] = useState(initialDate || todayYmd);
  const [bookFlipProgress, setBookFlipProgress] = useState(0);
  const [isBookFlipping, setIsBookFlipping] = useState(false);
  const [bookFlipSnapAnim, setBookFlipSnapAnim] = useState(false);
  const bookDragRef = useRef({ active: false, startX: 0, startY: 0, width: 260, moved: false });
  const pageSwipeRef = useRef({ active: false, startX: 0, startY: 0 });

  const [tabThemeId, setTabThemeId] = useState(() => {
    try { return localStorage.getItem('thanks_book_tab_theme_v1') || 'muted'; } catch { return 'muted'; }
  });
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showPaperPicker, setShowPaperPicker] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);

  const [mediaCache, setMediaCache] = useState({});
  const [saveState, setSaveState] = useState('saved');

  const [largeFont, setLargeFont] = useState(() => {
    try { return localStorage.getItem('thanks_book_large_font') === '1'; } catch { return false; }
  });
  const [paperStyle, setPaperStyle] = useState(() => {
    try { return localStorage.getItem('thanks_book_paper_style') || 'white'; } catch { return 'white'; }
  });
  const [leafState, setLeafState] = useState({ active: false, side: 'right', angle: 0, animating: false });
  const flipLockRef = useRef(false);
  const foldDragRef = useRef({ active: false, startX: 0, startY: 0, width: 320, axis: null });
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [toastMsg, setToastMsg] = useState('');

  const [showStickerDrawer, setShowStickerDrawer] = useState(false);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWordCard, setSelectedWordCard] = useState(null);

  // ★ 인라인 5년 기록 타임캡슐 슬라이드 상태 (팝업 대신 데일리 상단에서 펴고 접기)
  const [fiveYearExpanded, setFiveYearExpanded] = useState(false);
  const [selectedFiveYearIdx, setSelectedFiveYearIdx] = useState(0);
  const [fiveYearMedia, setFiveYearMedia] = useState({});

  const [dayPopupYmd, setDayPopupYmd] = useState(null);
  const [popupEventInput, setPopupEventInput] = useState('');
  const [popupEventType, setPopupEventType] = useState('special');
  const [popupThanksInput, setPopupThanksInput] = useState('');
  const [popupCaptionDraft, setPopupCaptionDraft] = useState('');

  const [dayEvents, setDayEvents] = useState([]);
  const [dailyEventInput, setDailyEventInput] = useState('');
  const [dailyEventType, setDailyEventType] = useState('special');

  const [sketchTool, setSketchTool] = useState('fountain');
  const [sketchColor, setSketchColor] = useState('#2C2A27');
  const [sketchSize, setSketchSize] = useState(3);
  const [sketchOpacity, setSketchOpacity] = useState(1);
  const [sketchUndoStack, setSketchUndoStack] = useState([]);
  const [sketchRedoStack, setSketchRedoStack] = useState([]);
  const [miniUndoStack, setMiniUndoStack] = useState([]);
  const [miniRedoStack, setMiniRedoStack] = useState([]);
  const [sketchTitle, setSketchTitle] = useState('');
  const [sketchCaption, setSketchCaption] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [diaryData, setDiaryData] = useState({
    thanksItems: [
      { id: 't1', text: '', purpose: 'family' },
      { id: 't2', text: '', purpose: 'spirit' }
    ],
    top3: [
      { id: 'p1', text: '', done: false },
      { id: 'p2', text: '', done: false },
      { id: 'p3', text: '', done: false }
    ],
    graceQuote: '',
    freeMemo: '',
    mood: '감사',
    weather: 'sunny',
    mcheyneDone: [false, false, false, false]
  });
  const diaryDataRef = useRef(diaryData);
  useEffect(() => {
    diaryDataRef.current = diaryData;
  }, [diaryData]);

  const [recurringData, setRecurringData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('thanks_book_recurring_v1') || 'null');
      if (saved) return { routines: [], ...saved };
    } catch (_) {}
    return {
      prayers: [{ id: 'rp1', text: '가족 모두의 영육 강건함과 믿음의 본이 되는 가정', purpose: 'family' }],
      thanks: [{ id: 'rt1', text: '오늘도 호흡하며 예배할 수 있는 은혜에 감사', purpose: 'spirit' }],
      routines: [
        { id: 'rr1', text: '기도와 말씀 (영적 5종 세트)' },
        { id: 'rr2', text: '하루 3가지 감사 기록하기' }
      ]
    };
  });
  const [newRecInput, setNewRecInput] = useState('');
  const [newRecType, setNewRecType] = useState('prayers');

  const [personalPrayers, setPersonalPrayers] = useState([]);
  const [newPrayerInput, setNewPrayerInput] = useState('');
  const [newPrayerPurpose, setNewPrayerPurpose] = useState('spirit');
  const [wordCards, setWordCards] = useState([]);
  const [linkedSpiritData, setLinkedSpiritData] = useState({
    qtTitle: '', qtRef: '', qtSummary: '',
    sermonTitle: '', sermonRef: '', sermonConviction: '',
    routines: []
  });

  const [stickerLibrary, setStickerLibrary] = useState(() => {
    try { return JSON.parse(localStorage.getItem('diary_custom_sticker_lib_v1') || '[]'); } catch { return []; }
  });
  useEffect(() => {
    if (!isOpen) return;
    diaryMediaGet('diary_custom_sticker_lib_v1').then((val) => {
      if (!val) return;
      try {
        const parsed = typeof val === 'string' ? JSON.parse(val) : val;
        if (Array.isArray(parsed) && parsed.length > 0) setStickerLibrary(parsed);
      } catch (_) {}
    });
  }, [isOpen]);
  // ★ 데일리·화방 다중 콜라주 사진 & 커스텀 스티커 통합 레이어 (IndexedDB 영구 저장)
  const [placedStickers, setPlacedStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const [draggingSticker, setDraggingSticker] = useState(null);

  const spreadContainerRef = useRef(null);
  const monthlyBoardRef = useRef(null);
  const monthlyCanvasRef = useRef(null);
  const sketchCanvasRef = useRef(null);
  const miniCanvasRef = useRef(null);
  const stickerInputRef = useRef(null);
  const dayPhotoInputRef = useRef(null);
  const popupPhotoInputRef = useRef(null);
  const monthlyPhotoInputRef = useRef(null);
  const drawStateRef = useRef({ active: false, startPt: null, lastPt: null, snapshot: null });
  const miniDrawRef = useRef({ active: false, startPt: null, lastPt: null, snapshot: null });
  const monthlyDrawRef = useRef({ active: false, startPt: null, lastPt: null, snapshot: null });

  const currentYm = currentDate.slice(0, 7);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2000);
  }, []);

  const toggleLargeFont = () => {
    setLargeFont((prev) => {
      const next = !prev;
      try { localStorage.setItem('thanks_book_large_font', next ? '1' : '0'); } catch (_) {}
      return next;
    });
  };

  const handleSelectTabTheme = (themeKey) => {
    setTabThemeId(themeKey);
    try { localStorage.setItem('thanks_book_tab_theme_v1', themeKey); } catch (_) {}
    setShowThemePicker(false);
  };

  const handleSelectPaperStyle = (psId) => {
    setPaperStyle(psId);
    try { localStorage.setItem('thanks_book_paper_style', psId); } catch (_) {}
    setShowPaperPicker(false);
  };

  const handleAddCategory = () => {
    const clean = newCatLabel.trim();
    if (!clean) return;
    if (categories.some((c) => c.label === clean)) return showToast('이미 같은 이름의 분류가 있습니다.');
    const next = [...categories, { id: `cat_${Date.now()}`, label: clean, color: newCatColor }];
    persistCategories(next);
    setNewCatLabel('');
    showToast(`[${clean}] 분류가 추가되었습니다.`);
  };

  const handleSaveEditCategory = (catId) => {
    const clean = editingCatLabel.trim();
    if (!clean) return;
    persistCategories(categories.map((c) => (c.id === catId ? { ...c, label: clean } : c)));
    setEditingCatId(null);
    setEditingCatLabel('');
    showToast('분류 이름이 수정되었습니다.');
  };

  const handleDeleteCategory = (catId) => {
    if (categories.length <= 1) return showToast('최소 1개의 분류는 유지해야 합니다.');
    const next = categories.filter((c) => c.id !== catId);
    persistCategories(next);
    if (purposeFilter === catId) setPurposeFilter('all');
    if (newPrayerPurpose === catId) setNewPrayerPurpose(next[0].id);
    showToast('분류가 삭제되었습니다.');
  };

  const saveRecurring = useCallback((updater) => {
    setRecurringData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      safeDiaryLocalSet('thanks_book_recurring_v1', next, true);
      return next;
    });
  }, []);

  const normalizePrayerArr = (raw) =>
    Array.isArray(raw)
      ? raw
          .filter(Boolean)
          .map((p, idx) => ({
            id: p.id || `pr_${idx}`,
            text: decryptField(p.text || p.content || ''),
            status: p.status || 'praying',
            purpose: p.purpose || 'spirit',
            date: p.date || ''
          }))
          .filter((p) => p.text.trim())
      : [];

  const loadPersonalPrayers = useCallback(() => {
    try {
      const rawStr = localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers');
      const raw = rawStr ? JSON.parse(rawStr) : [];
      const lsList = normalizePrayerArr(raw);
      setPersonalPrayers(lsList);

      // IndexedDB 백업에 더 최신/많은 기도제목이 있다면 자동 병합 복원
      diaryMediaGet('idb_text_goodtree_global_prayers').then((idbRaw) => {
        if (!idbRaw) return;
        try {
          const parsed = typeof idbRaw === 'string' ? JSON.parse(idbRaw) : idbRaw;
          const idbList = normalizePrayerArr(parsed);
          if (idbList.length === 0) return;
          setPersonalPrayers((prev) => {
            const byId = new Map();
            [...idbList, ...prev].forEach((it) => byId.set(String(it.id), it));
            return Array.from(byId.values());
          });
        } catch (_) {}
      });
    } catch {
      setPersonalPrayers([]);
    }
  }, []);

  const loadWordCardsForDate = useCallback((targetDate) => {
    try {
      const saved = JSON.parse(localStorage.getItem(`thanks_book_word_cards_${targetDate}`) || '[]');
      setWordCards(Array.isArray(saved) ? saved : []);
    } catch {
      setWordCards([]);
    }
  }, []);

  const loadEventsForDate = useCallback((targetDate) => {
    try {
      const saved = JSON.parse(localStorage.getItem(`thanks_book_events_${targetDate}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }, []);

  const addEventToDate = useCallback((targetDate, text, type = 'special') => {
    const clean = text.trim();
    if (!clean) return;
    const prev = loadEventsForDate(targetDate);
    const next = [{ id: `ev_${Date.now()}`, text: clean, type, done: false }, ...prev];
    safeDiaryLocalSet(`thanks_book_events_${targetDate}`, next, true);
    if (targetDate === currentDate) setDayEvents(next);
    setRefreshTick((t) => t + 1);
    showToast(type === 'special' ? '특수일정이 등록되었습니다.' : '일반일정이 등록되었습니다.');
  }, [currentDate, loadEventsForDate, showToast]);

  const toggleEventDoneOnDate = useCallback((targetDate, eventId) => {
    const prev = loadEventsForDate(targetDate);
    const next = prev.map((ev) => (ev.id === eventId ? { ...ev, done: !ev.done } : ev));
    safeDiaryLocalSet(`thanks_book_events_${targetDate}`, next, true);
    if (targetDate === currentDate) setDayEvents(next);
    setRefreshTick((t) => t + 1);
  }, [currentDate, loadEventsForDate]);

  const removeEventOnDate = useCallback((targetDate, eventId) => {
    const prev = loadEventsForDate(targetDate);
    const next = prev.filter((ev) => ev.id !== eventId);
    safeDiaryLocalSet(`thanks_book_events_${targetDate}`, next, true);
    if (targetDate === currentDate) setDayEvents(next);
    setRefreshTick((t) => t + 1);
  }, [currentDate, loadEventsForDate]);

  // ★ 데일리 콜라주 사진 & 스티커 IndexedDB 영구 저장 함수
  const persistPlacedStickers = useCallback(async (nextList, targetDate = currentDate) => {
    setPlacedStickers(nextList);
    setSaveState('saving');
    await diaryMediaSet(`thanks_book_stickers_v2_${targetDate}`, nextList);
    const firstPhoto = nextList.find((item) => item.kind === 'photo');
    if (firstPhoto) {
      await diaryMediaSet(`thanks_book_photo_${targetDate}`, firstPhoto.src);
      setMediaCache((prev) => ({ ...prev, [`photo_${targetDate}`]: firstPhoto.src }));
    }
    setSaveState('saved');
    setRefreshTick((t) => t + 1);
  }, [currentDate]);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;

    const loadMonthAndShelfMedia = async () => {
      const [y, m] = currentDate.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const dateSet = new Set();
      for (let d = 1; d <= daysInMonth; d++) {
        dateSet.add(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
      }
      for (let off = -6; off <= 6; off++) {
        dateSet.add(addDaysToYmd(shelfFocusDate, off));
        dateSet.add(addDaysToYmd(currentDate, off));
      }

      const entries = {};
      await Promise.all(
        Array.from(dateSet).map(async (ymd) => {
          const [sk, ph] = await Promise.all([
            diaryMediaGet(`thanks_book_sketch_${ymd}`),
            diaryMediaGet(`thanks_book_photo_${ymd}`)
          ]);
          if (sk) entries[`sketch_${ymd}`] = sk;
          if (ph) entries[`photo_${ymd}`] = ph;
        })
      );

      const mStickersRaw = await diaryMediaGet(`thanks_book_monthly_stickers_${currentYm}`);
      if (alive) {
        setMediaCache((prev) => ({ ...prev, ...entries }));
        if (mStickersRaw) {
          try {
            const parsed = typeof mStickersRaw === 'string' ? JSON.parse(mStickersRaw) : mStickersRaw;
            setMonthlyStickers(Array.isArray(parsed) ? parsed : []);
          } catch {
            setMonthlyStickers([]);
          }
        } else {
          setMonthlyStickers([]);
        }
      }
    };

    loadMonthAndShelfMedia();
    return () => { alive = false; };
  }, [isOpen, currentYm, shelfFocusDate, currentDate, refreshTick]);

  useEffect(() => {
    if (!isOpen || viewMode !== 'monthly') return;
    let alive = true;
    setMonthlyUndoStack([]);
    setMonthlyRedoStack([]);
    const c = monthlyCanvasRef.current;
    if (!c) return;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);

    diaryMediaGet(`thanks_book_monthly_draw_${currentYm}_${monthlyCols}`).then((savedUrl) => {
      if (!alive || !savedUrl || !monthlyCanvasRef.current) return;
      const img = new Image();
      img.onload = () => {
        if (!alive || !monthlyCanvasRef.current) return;
        const ctx2 = monthlyCanvasRef.current.getContext('2d');
        ctx2.clearRect(0, 0, monthlyCanvasRef.current.width, monthlyCanvasRef.current.height);
        ctx2.drawImage(img, 0, 0, monthlyCanvasRef.current.width, monthlyCanvasRef.current.height);
      };
      img.src = savedUrl;
    });
    return () => { alive = false; };
  }, [isOpen, viewMode, currentYm, monthlyCols]);

  // ★ 날짜 변경 시 데이터 로드 (currDay 의존성 제거 → 날씨/기분 원복 버그 완전 해결)
  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    loadPersonalPrayers();
    loadWordCardsForDate(currentDate);
    setDayEvents(loadEventsForDate(currentDate));
    setShelfFocusDate(currentDate);

    let dayRec = {};
    let routines = [];
    try {
      const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      dayRec = currentDate === initialDate ? { ...(allDaily[currentDate] || {}), ...(currDayRef.current || {}) } : allDaily[currentDate] || {};
      const tracker = JSON.parse(localStorage.getItem('apply_tracker_items') || '[]');
      routines = tracker.filter((it) => it.date === currentDate).map((it) => it.text).filter(Boolean);
    } catch (_) {}

    setLinkedSpiritData({
      qtTitle: dayRec.qtTitle || '',
      qtRef: dayRec.qtReference || '',
      qtSummary: dayRec.qtGraceLine || dayRec.qtMeditation || '',
      sermonTitle: dayRec.sermonTitle || '',
      sermonRef: dayRec.sermonReference || '',
      sermonConviction: dayRec.sermonConviction || dayRec.sermonGraceLine || '',
      routines
    });

    const defaultTop3 = [
      { id: 'p1', text: '', done: false },
      { id: 'p2', text: '', done: false },
      { id: 'p3', text: '', done: false }
    ];

    try {
      const savedPage = JSON.parse(localStorage.getItem(`thanks_book_page_${currentDate}`) || 'null');
      if (savedPage) {
        const normalizedThanks = Array.isArray(savedPage.thanksItems) && savedPage.thanksItems.length > 0
          ? savedPage.thanksItems.map((it, idx) =>
              typeof it === 'string' ? { id: `t_${idx}`, text: it, purpose: 'family' } : it
            )
          : [{ id: 't1', text: '', purpose: 'family' }];
        setDiaryData({
          thanksItems: normalizedThanks,
          top3: Array.isArray(savedPage.top3) && savedPage.top3.length > 0 ? savedPage.top3 : defaultTop3,
          graceQuote: savedPage.graceQuote || '',
          freeMemo: savedPage.freeMemo || '',
          mood: savedPage.mood || '감사',
          weather: savedPage.weather || 'sunny',
          mcheyneDone: Array.isArray(savedPage.mcheyneDone) && savedPage.mcheyneDone.length === 4
            ? savedPage.mcheyneDone
            : [false, false, false, false]
        });
        setSketchTitle(savedPage.sketchTitle || '');
        setSketchCaption(savedPage.sketchCaption || '');
      } else {
        const rawThanks = dayRec.thanksText || '';
        const parsedLines = rawThanks.split('\n').map((l) => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
        setDiaryData({
          thanksItems: parsedLines.length > 0
            ? parsedLines.map((txt, i) => ({ id: `t_${i}`, text: txt, purpose: 'family' }))
            : [{ id: 't1', text: '', purpose: 'family' }, { id: 't2', text: '', purpose: 'spirit' }],
          top3: defaultTop3,
          graceQuote: dayRec.qtGraceLine || '',
          freeMemo: '',
          mood: '감사',
          weather: 'sunny',
          mcheyneDone: dayRec.checks?.['맥체인'] ? [true, true, true, true] : [false, false, false, false]
        });
        setSketchTitle('');
        setSketchCaption('');
      }
    } catch (_) {}

    // ★ IndexedDB 이중 백업 확인: localStorage 저장 실패 이력이 있거나 IDB가 더 최신이면 자동 복원
    diaryMediaGet(`idb_text_thanks_book_page_${currentDate}`).then((idbRaw) => {
      if (!alive || !idbRaw) return;
      try {
        const idbPage = typeof idbRaw === 'string' ? JSON.parse(idbRaw) : idbRaw;
        if (!idbPage || typeof idbPage !== 'object') return;
        const lsPage = JSON.parse(localStorage.getItem(`thanks_book_page_${currentDate}`) || 'null');
        const idbTs = Number(idbPage._savedAt) || 0;
        const lsTs = Number(lsPage?._savedAt) || 0;
        const lsHasContent = Boolean(
          lsPage &&
          ((lsPage.thanksItems || []).some((x) => (x?.text || x || '').trim()) ||
            (lsPage.top3 || []).some((x) => (x?.text || '').trim()) ||
            (lsPage.graceQuote || '').trim() ||
            (lsPage.freeMemo || '').trim())
        );
        if (!lsPage || !lsHasContent || idbTs > lsTs) {
          const normalizedThanks = Array.isArray(idbPage.thanksItems) && idbPage.thanksItems.length > 0
            ? idbPage.thanksItems.map((it, idx) =>
                typeof it === 'string' ? { id: `t_${idx}`, text: it, purpose: 'family' } : it
              )
            : [{ id: 't1', text: '', purpose: 'family' }];
          const restored = {
            thanksItems: normalizedThanks,
            top3: Array.isArray(idbPage.top3) && idbPage.top3.length > 0 ? idbPage.top3 : defaultTop3,
            graceQuote: idbPage.graceQuote || '',
            freeMemo: idbPage.freeMemo || '',
            mood: idbPage.mood || '감사',
            weather: idbPage.weather || 'sunny',
            mcheyneDone: Array.isArray(idbPage.mcheyneDone) && idbPage.mcheyneDone.length === 4
              ? idbPage.mcheyneDone
              : [false, false, false, false]
          };
          setDiaryData(restored);
          diaryDataRef.current = restored;
          setSketchTitle(idbPage.sketchTitle || '');
          setSketchCaption(idbPage.sketchCaption || '');
          safeDiaryLocalSet(`thanks_book_page_${currentDate}`, idbPage, false);
        }
      } catch (_) {}
    });

    // ★ IndexedDB에서 해당 날짜의 콜라주 사진 + 스티커 불러오기 (구버전 호환 마이그레이션 포함)
    Promise.all([
      diaryMediaGet(`thanks_book_stickers_v2_${currentDate}`),
      diaryMediaGet(`thanks_book_photo_${currentDate}`)
    ]).then(([savedV2, legacyPhoto]) => {
      if (!alive) return;
      let list = [];
      if (savedV2) {
        try {
          const parsed = typeof savedV2 === 'string' ? JSON.parse(savedV2) : savedV2;
          if (Array.isArray(parsed)) list = parsed;
        } catch (_) {}
      } else {
        try {
          const legacyStk = JSON.parse(localStorage.getItem(`thanks_book_stickers_${currentDate}`) || '[]');
          if (Array.isArray(legacyStk)) list = legacyStk;
        } catch (_) {}
      }
      if (legacyPhoto && !list.some((x) => x.src === legacyPhoto)) {
        list = [
          { id: `ph_legacy_${currentDate}`, kind: 'photo', src: legacyPhoto, x: 74, y: 26, size: 150, rot: -2, flipX: false, frame: 'polaroid' },
          ...list
        ];
      }
      setPlacedStickers(list);
      setSelectedStickerId(null);
    });

    return () => { alive = false; };
  }, [isOpen, currentDate, initialDate, loadPersonalPrayers, loadWordCardsForDate, loadEventsForDate]);

  const drawImageContain = useCallback((canvas, img) => {
    if (!canvas || !img || !img.width || !img.height) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }, []);

  useEffect(() => {
    if (!isOpen || viewMode !== 'sketch' || sketchSubView !== 'canvas') return;
    let alive = true;
    setSketchUndoStack([]);
    setSketchRedoStack([]);
    const c = sketchCanvasRef.current;
    if (!c) return;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);

    diaryMediaGet(`thanks_book_sketch_${currentDate}`).then((savedSketch) => {
      if (!alive || !savedSketch || !sketchCanvasRef.current) return;
      const img = new Image();
      img.onload = () => {
        if (!alive || !sketchCanvasRef.current) return;
        drawImageContain(sketchCanvasRef.current, img);
      };
      img.src = savedSketch;
    });
    return () => { alive = false; };
  }, [isOpen, viewMode, sketchSubView, currentDate, drawImageContain]);

  useEffect(() => {
    if (!dayPopupYmd) return;
    let alive = true;
    setMiniUndoStack([]);
    setMiniRedoStack([]);
    try {
      const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${dayPopupYmd}`) || 'null');
      setPopupCaptionDraft(pg?.sketchTitle || pg?.sketchCaption || '');
    } catch {
      setPopupCaptionDraft('');
    }
    const c = miniCanvasRef.current;
    if (!c) return;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);

    diaryMediaGet(`thanks_book_sketch_${dayPopupYmd}`).then((savedSketch) => {
      if (!alive || !savedSketch || !miniCanvasRef.current) return;
      const img = new Image();
      img.onload = () => {
        if (!alive || !miniCanvasRef.current) return;
        drawImageContain(miniCanvasRef.current, img);
      };
      img.src = savedSketch;
    });
    return () => { alive = false; };
  }, [dayPopupYmd, drawImageContain]);

  const saveDiaryData = useCallback(
    (updater, extraFields = null) => {
      const prev = diaryDataRef.current;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      diaryDataRef.current = next;
      setDiaryData(next);
      setSaveState('saving');

      try {
        let prevStored = {};
        try {
          prevStored = JSON.parse(localStorage.getItem(`thanks_book_page_${currentDate}`) || '{}') || {};
        } catch (_) {}
        const pagePayload = { ...prevStored, ...next, ...(extraFields || {}), _savedAt: Date.now() };
        // ★ localStorage 자동 용량 확보 + IndexedDB 이중 백업 (나갔다 들어와도 절대 증발 0%)
        safeDiaryLocalSet(`thanks_book_page_${currentDate}`, pagePayload, true);

        const formattedThanks = (next.thanksItems || [])
          .map((it) => (typeof it === 'object' ? it.text : String(it)).trim())
          .filter(Boolean)
          .map((t, i) => `${i + 1}. ${t}`)
          .join('\n');

        const allMcheyne = Array.isArray(next.mcheyneDone) && next.mcheyneDone.every(Boolean);
        let allDaily = {};
        try { allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}') || {}; } catch (_) {}
        const nextChecks = {
          ...(allDaily[currentDate]?.checks || {}),
          감사: formattedThanks.length > 0,
          ...(allMcheyne ? { 맥체인: true } : {})
        };
        allDaily[currentDate] = { ...(allDaily[currentDate] || {}), thanksText: formattedThanks, checks: nextChecks };
        safeDiaryLocalSet('qt_daily', allDaily, false);

        // days_data 공용 저장소도 동시 동기화
        try {
          const daysData = JSON.parse(localStorage.getItem('days_data') || '{}') || {};
          daysData[currentDate] = {
            ...(daysData[currentDate] || {}),
            thanksText: formattedThanks,
            checks: { ...(daysData[currentDate]?.checks || {}), ...nextChecks }
          };
          safeDiaryLocalSet('days_data', daysData, false);
        } catch (_) {}

        if (updateDay) {
          const baseChecks = currentDate === initialDate ? (currDayRef.current?.checks || {}) : (allDaily[currentDate]?.checks || {});
          updateDay({ thanksText: formattedThanks, checks: { ...baseChecks, ...nextChecks } }, currentDate);
        }
        setRefreshTick((t) => t + 1);
      } catch (_) {}
      setSaveState('saved');
    },
    [currentDate, initialDate, updateDay]
  );

  const handleLoadRoutinesToTop = () => {
    const rList = recurringData.routines || [];
    if (rList.length === 0) return showToast('고정 기도/루틴에서 반복 실천을 먼저 등록해주세요.');
    let addedCount = 0;
    saveDiaryData((prev) => {
      const existing = (prev.top3 || []).filter((x) => x.text.trim());
      const next = [...existing];
      rList.forEach((rt) => {
        if (!next.some((x) => x.text.trim() === rt.text.trim())) {
          next.push({ id: `rt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text: rt.text, done: false });
          addedCount++;
        }
      });
      return { ...prev, top3: next.length > 0 ? next : prev.top3 };
    });
    showToast(addedCount > 0 ? `매일 실천 루틴 ${addedCount}개를 불러왔습니다.` : '이미 모든 루틴이 들어 있습니다.');
  };

  const handleCopyDailySummary = () => {
    const thanksList = (diaryData.thanksItems || []).map((x) => x.text.trim()).filter(Boolean);
    const doneTop = (diaryData.top3 || []).filter((x) => x.text.trim());
    let text = `[${currentDate} 감사 다이어리 · ${diaryData.mood}]\n`;
    if (thanksList.length > 0) {
      text += `\n오늘의 감사\n${thanksList.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n`;
    }
    if (doneTop.length > 0) {
      text += `\n오늘의 실천\n${doneTop.map((t) => `${t.done ? '☑' : '☐'} ${t.text}`).join('\n')}\n`;
    }
    if (diaryData.graceQuote.trim()) text += `\n말씀 한 줄: ${diaryData.graceQuote.trim()}\n`;
    navigator.clipboard?.writeText?.(text.trim());
    showToast('오늘의 감사 기록이 클립보드에 복사되었습니다.');
  };

  const handleShareDiaryToGtcGram = (customImage = null) => {
    try {
      const firstPhoto = placedStickers.find((s) => s.kind === 'photo')?.src || null;
      const thanksList = (diaryData.thanksItems || []).map((x) => x.text.trim()).filter(Boolean);
      const caption = `[${currentDate} 감사 다이어리 · ${diaryData.mood}]\n${
        thanksList.length > 0 ? thanksList.map((t, i) => `${i + 1}. ${t}`).join('\n') : (sketchCaption || diaryData.graceQuote || '오늘 하루도 은혜에 감사합니다.')
      }${diaryData.graceQuote ? `\n\n"${diaryData.graceQuote}"` : ''}\n\n#감사다이어리 #좋은나무교회`;
      safeDiaryLocalSet(
        'gtc_gram_draft',
        {
          source: 'diary',
          date: currentDate,
          title: sketchTitle || `${currentDate} 감사 기록`,
          reference: diaryData.graceQuote || currentDate,
          caption,
          imageDataUrl: customImage || firstPhoto || mediaCache[`sketch_${currentDate}`] || null,
          createdAt: Date.now()
        },
        false
      );
      showToast('GTC GRAM 공유 초안이 준비되었습니다!');
      if (setActiveScreen) {
        onClose && onClose();
        setTimeout(() => setActiveScreen('gtcGram'), 250);
      }
    } catch (_) {
      showToast('공유 준비 중 오류가 발생했습니다.');
    }
  };

  // ★ 감사 다이어리 -> 목장 나눔(Cell.js) 3중 직결 전송 (localStorage + 공유 IndexedDB + Supabase cell_groups 즉시 저장)
  const sendThanksToCell = useCallback((customLines = null, silent = false) => {
    const lines = Array.isArray(customLines)
      ? customLines.map((x) => String(x || '').trim()).filter(Boolean)
      : (diaryData.thanksItems || []).map((x) => (x?.text || '').trim()).filter(Boolean);
    if (lines.length === 0) {
      if (!silent) showToast('전송할 감사 내용을 먼저 적어 주세요.');
      return 0;
    }
    const writer = resolveCurrentDiaryWriterName(authUser);
    const combinedText = lines.map((l, idx) => (lines.length > 1 ? `${idx + 1}. ${l}` : l)).join('\n');
    try {
      const existing = JSON.parse(localStorage.getItem('cell_shared_thanks') || '[]');
      const entry = {
        id: `diary_th_${currentDate}_${Date.now()}`,
        writer,
        text: encryptField(combinedText),
        date: currentDate,
        source: '감사 다이어리'
      };
      const next = [...(Array.isArray(existing) ? existing : []), entry];
      safeDiaryLocalSet('cell_shared_thanks', next, true);
      sharedCellIdbSet('queue_cell_shared_thanks', JSON.stringify(next)).catch(() => {});

      syncDiaryPayloadToCellCloud({
        kind: 'thanks',
        writer,
        date: currentDate,
        thanksText: combinedText,
        prayerTexts: [],
        authUserProp: authUser
      }).then((res) => {
        if (!silent) {
          showToast(
            res.cloudOk && res.cellName
              ? `[${res.cellName}]에 감사 ${lines.length}건 저장 완료!`
              : `감사 ${lines.length}건이 목장 나눔으로 전송되었습니다.`
          );
        }
      });
      return lines.length;
    } catch (_) {
      if (!silent) showToast('목장 전송 중 오류가 발생했습니다.');
      return 0;
    }
  }, [diaryData.thanksItems, currentDate, authUser, showToast]);

  const sendPrayersToCell = useCallback((customTexts = null, silent = false) => {
    const texts = Array.isArray(customTexts)
      ? customTexts.map((x) => String(x || '').trim()).filter(Boolean)
      : personalPrayers.filter((pr) => pr.date === currentDate).map((pr) => pr.text.trim()).filter(Boolean);
    if (texts.length === 0) {
      if (!silent) showToast('전송할 오늘의 기도제목을 먼저 등록해 주세요.');
      return 0;
    }
    const writer = resolveCurrentDiaryWriterName(authUser);
    try {
      const existing = JSON.parse(localStorage.getItem('cell_incoming_prayers') || '[]');
      const added = texts.map((txt, idx) => ({
        id: `diary_pr_${currentDate}_${Date.now()}_${idx}`,
        name: writer,
        text: encryptField(txt),
        date: currentDate
      }));
      const next = [...(Array.isArray(existing) ? existing : []), ...added];
      safeDiaryLocalSet('cell_incoming_prayers', next, true);
      sharedCellIdbSet('queue_cell_incoming_prayers', JSON.stringify(next)).catch(() => {});

      syncDiaryPayloadToCellCloud({
        kind: 'prayer',
        writer,
        date: currentDate,
        thanksText: '',
        prayerTexts: texts,
        authUserProp: authUser
      }).then((res) => {
        if (!silent) {
          showToast(
            res.cloudOk && res.cellName
              ? `[${res.cellName}] 기도 보드에 ${added.length}건 저장 완료!`
              : `기도제목 ${added.length}건이 목장 기도 보드로 전송되었습니다.`
          );
        }
      });
      return added.length;
    } catch (_) {
      if (!silent) showToast('기도제목 목장 전송 중 오류가 발생했습니다.');
      return 0;
    }
  }, [personalPrayers, currentDate, authUser, showToast]);

  const sendAllTodayToCell = useCallback(() => {
    const thanksLines = (diaryData.thanksItems || []).map((x) => (x?.text || '').trim()).filter(Boolean);
    const prayerLines = personalPrayers.filter((pr) => pr.date === currentDate).map((pr) => pr.text.trim()).filter(Boolean);
    if (thanksLines.length === 0 && prayerLines.length === 0) {
      showToast('전송할 오늘의 감사나 기도제목을 먼저 작성해 주세요.');
      return;
    }
    const writer = resolveCurrentDiaryWriterName(authUser);
    const combinedThanks = thanksLines.map((l, idx) => (thanksLines.length > 1 ? `${idx + 1}. ${l}` : l)).join('\n');

    // 로컬/IDB 큐 동시 적재
    if (thanksLines.length > 0) {
      try {
        const exT = JSON.parse(localStorage.getItem('cell_shared_thanks') || '[]');
        const nextT = [
          ...(Array.isArray(exT) ? exT : []),
          { id: `diary_th_${currentDate}_${Date.now()}`, writer, text: encryptField(combinedThanks), date: currentDate, source: '감사 다이어리' }
        ];
        safeDiaryLocalSet('cell_shared_thanks', nextT, true);
        sharedCellIdbSet('queue_cell_shared_thanks', JSON.stringify(nextT)).catch(() => {});
      } catch (_) {}
    }
    if (prayerLines.length > 0) {
      try {
        const exP = JSON.parse(localStorage.getItem('cell_incoming_prayers') || '[]');
        const addedP = prayerLines.map((txt, idx) => ({
          id: `diary_pr_${currentDate}_${Date.now()}_${idx}`,
          name: writer,
          text: encryptField(txt),
          date: currentDate
        }));
        const nextP = [...(Array.isArray(exP) ? exP : []), ...addedP];
        safeDiaryLocalSet('cell_incoming_prayers', nextP, true);
        sharedCellIdbSet('queue_cell_incoming_prayers', JSON.stringify(nextP)).catch(() => {});
      } catch (_) {}
    }

    syncDiaryPayloadToCellCloud({
      kind: 'all',
      writer,
      date: currentDate,
      thanksText: combinedThanks,
      prayerTexts: prayerLines,
      authUserProp: authUser
    }).then((res) => {
      showToast(
        res.cloudOk && res.cellName
          ? `[${res.cellName}] 저장 완료 (감사 ${thanksLines.length}건 · 기도 ${prayerLines.length}건)`
          : `목장 전송 완료 (감사 ${thanksLines.length}건 · 기도 ${prayerLines.length}건)`
      );
    });
  }, [diaryData.thanksItems, personalPrayers, currentDate, authUser, showToast]);

  const handleQuickAddThanksOnDate = useCallback((targetDate, text) => {
    const clean = text.trim();
    if (!clean) return;
    try {
      const prev = JSON.parse(localStorage.getItem(`thanks_book_page_${targetDate}`) || 'null') || {
        thanksItems: [],
        top3: [{ id: 'p1', text: '', done: false }, { id: 'p2', text: '', done: false }, { id: 'p3', text: '', done: false }],
        graceQuote: '',
        freeMemo: '',
        mood: '감사',
        weather: 'sunny',
        mcheyneDone: [false, false, false, false]
      };
      const existingList = (prev.thanksItems || []).filter((it) => (it.text || it || '').trim());
      const nextThanks = [{ id: `t_${Date.now()}`, text: clean, purpose: categories[0]?.id || 'family' }, ...existingList];
      safeDiaryLocalSet(`thanks_book_page_${targetDate}`, { ...prev, thanksItems: nextThanks, _savedAt: Date.now() }, true);
      try {
        const formatted = nextThanks.map((it, i) => `${i + 1}. ${(it.text || it || '').trim()}`).join('\n');
        const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}') || {};
        allDaily[targetDate] = { ...(allDaily[targetDate] || {}), thanksText: formatted, checks: { ...(allDaily[targetDate]?.checks || {}), 감사: true } };
        safeDiaryLocalSet('qt_daily', allDaily, false);
      } catch (_) {}
      if (targetDate === currentDate) setDiaryData((d) => ({ ...d, thanksItems: nextThanks }));
      setRefreshTick((t) => t + 1);
      showToast(`${targetDate} 감사가 기록되었습니다.`);
    } catch (_) {}
  }, [currentDate, categories, showToast]);

  const handleDeleteThanksOnDate = useCallback((targetDate, itemId) => {
    try {
      const prev = JSON.parse(localStorage.getItem(`thanks_book_page_${targetDate}`) || 'null');
      if (!prev || !Array.isArray(prev.thanksItems)) return;
      const nextThanks = prev.thanksItems.filter((it, idx) => (it?.id || `t_${idx}`) !== itemId);
      const safeNext = nextThanks.length > 0 ? nextThanks : [{ id: `t_${Date.now()}`, text: '', purpose: categories[0]?.id || 'family' }];
      safeDiaryLocalSet(`thanks_book_page_${targetDate}`, { ...prev, thanksItems: safeNext, _savedAt: Date.now() }, true);
      if (targetDate === currentDate) setDiaryData((d) => ({ ...d, thanksItems: safeNext }));
      setRefreshTick((t) => t + 1);
      showToast('감사 항목이 삭제되었습니다.');
    } catch (_) {}
  }, [currentDate, categories, showToast]);

  const saveSketchMeta = useCallback((nextTitle, nextCaption, targetDate = currentDate) => {
    try {
      const prev = JSON.parse(localStorage.getItem(`thanks_book_page_${targetDate}`) || '{}');
      safeDiaryLocalSet(
        `thanks_book_page_${targetDate}`,
        { ...prev, sketchTitle: nextTitle, sketchCaption: nextCaption, _savedAt: Date.now() },
        true
      );
      setRefreshTick((t) => t + 1);
    } catch (_) {}
  }, [currentDate]);

  // ★ 다중 콜라주 사진 추가 (2~4장 이상 자유 배치 & 폴라로이드/라운드/원형 프레임)
  const handleUploadPhotoForDate = async (file, targetDate) => {
    try {
      const dataUrl = await compressImageFile(file, 680, 'image/jpeg', 0.84);
      if (targetDate === currentDate) {
        const photoCount = placedStickers.filter((s) => s.kind === 'photo').length;
        const offset = (photoCount % 4) * 7;
        const newPhoto = {
          id: `ph_${Date.now()}`,
          kind: 'photo',
          src: dataUrl,
          x: Math.min(82, 56 + offset),
          y: Math.min(78, 28 + offset),
          size: 148,
          rot: photoCount % 2 === 0 ? -3 : 3,
          flipX: false,
          frame: 'polaroid'
        };
        await persistPlacedStickers([...placedStickers, newPhoto], targetDate);
        setSelectedStickerId(newPhoto.id);
        showToast('콜라주 사진이 추가되었습니다. 드래그·회전·프레임 변경해보세요.');
      } else {
        await diaryMediaSet(`thanks_book_photo_${targetDate}`, dataUrl);
        setMediaCache((prev) => ({ ...prev, [`photo_${targetDate}`]: dataUrl }));
        setRefreshTick((t) => t + 1);
        showToast('사진이 다이어리에 영구 저장되었습니다.');
      }
    } catch {
      showToast('사진을 불러올 수 없습니다.');
    }
  };

  const persistMonthlyStickers = useCallback(async (nextList) => {
    setMonthlyStickers(nextList);
    setSaveState('saving');
    await diaryMediaSet(`thanks_book_monthly_stickers_${currentYm}`, nextList);
    setSaveState('saved');
  }, [currentYm]);

  const handleAddMonthlyPhoto = async (file) => {
    try {
      const dataUrl = await compressImageFile(file, 520, 'image/jpeg', 0.84);
      const item = {
        id: `mp_${Date.now()}`,
        src: dataUrl,
        x: 50,
        y: 42,
        size: 118,
        rot: 0,
        flipX: false,
        frame: 'polaroid',
        label: ''
      };
      await persistMonthlyStickers([...monthlyStickers, item]);
      setSelectedMonthlyStickerId(item.id);
      setMonthlyInteractMode('select');
      showToast('먼슬리에 사진이 붙었습니다.');
    } catch {
      showToast('사진을 불러올 수 없습니다.');
    }
  };

  const updateMonthlySticker = (id, patch) => {
    persistMonthlyStickers(monthlyStickers.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeMonthlySticker = (id) => {
    persistMonthlyStickers(monthlyStickers.filter((s) => s.id !== id));
    setSelectedMonthlyStickerId(null);
  };

  const getPointOnCanvas = (canvas, e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.55
    };
  };

  const commitCanvasToStorage = useCallback(async (canvas, storageKey, cacheKey = null, notify = false) => {
    if (!canvas || !storageKey) return;
    setSaveState('saving');
    try {
      const dataUrl = canvas.toDataURL('image/png');
      await diaryMediaSet(storageKey, dataUrl);
      if (cacheKey) setMediaCache((prev) => ({ ...prev, [cacheKey]: dataUrl }));
      setSaveState('saved');
      if (notify) showToast('다꾸 내용이 안전하게 저장되었습니다.');
    } catch {
      setSaveState('saved');
    }
  }, [showToast]);

  const handleMonthlyPointerDown = (e) => {
    const c = monthlyCanvasRef.current;
    if (!c || monthlyInteractMode !== 'draw') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setMonthlyUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    setMonthlyRedoStack([]);
    const pt = getPointOnCanvas(c, e);
    monthlyDrawRef.current = {
      active: true,
      startPt: pt,
      lastPt: pt,
      snapshot: sketchTool === 'ruler' ? c.getContext('2d').getImageData(0, 0, c.width, c.height) : null
    };
    if (sketchTool === 'eraser') {
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(8, sketchSize * 3.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleMonthlyPointerMove = (e) => {
    const st = monthlyDrawRef.current;
    const c = monthlyCanvasRef.current;
    if (!st.active || !c || !st.lastPt) return;
    const pt = getPointOnCanvas(c, e);
    renderStrokeSegment(c.getContext('2d'), sketchTool, st.lastPt, pt, st.startPt, st.snapshot, sketchColor, sketchSize, sketchOpacity);
    st.lastPt = pt;
  };

  const handleMonthlyPointerUp = (e) => {
    if (!monthlyDrawRef.current.active) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    monthlyDrawRef.current = { active: false, startPt: null, lastPt: null, snapshot: null };
    commitCanvasToStorage(monthlyCanvasRef.current, `thanks_book_monthly_draw_${currentYm}_${monthlyCols}`);
  };

  const handleUndoMonthly = () => {
    const c = monthlyCanvasRef.current;
    if (!c || monthlyUndoStack.length === 0) return;
    const currUrl = c.toDataURL('image/png');
    const prevUrl = monthlyUndoStack[monthlyUndoStack.length - 1];
    setMonthlyUndoStack((s) => s.slice(0, -1));
    setMonthlyRedoStack((r) => [...r.slice(-18), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_monthly_draw_${currentYm}_${monthlyCols}`);
    };
    img.src = prevUrl;
  };

  const handleRedoMonthly = () => {
    const c = monthlyCanvasRef.current;
    if (!c || monthlyRedoStack.length === 0) return;
    const currUrl = c.toDataURL('image/png');
    const nextUrl = monthlyRedoStack[monthlyRedoStack.length - 1];
    setMonthlyRedoStack((r) => r.slice(0, -1));
    setMonthlyUndoStack((s) => [...s.slice(-18), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_monthly_draw_${currentYm}_${monthlyCols}`);
    };
    img.src = nextUrl;
  };

  const handleClearMonthlyDraw = async () => {
    const c = monthlyCanvasRef.current;
    if (!c) return;
    setMonthlyUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    setMonthlyRedoStack([]);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    await diaryMediaDel(`thanks_book_monthly_draw_${currentYm}_${monthlyCols}`);
    showToast('먼슬리 손그림 레이어를 깨끗이 지웠습니다.');
  };

  const handleSketchPointerDown = (e) => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setSketchUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    setSketchRedoStack([]);
    const pt = getPointOnCanvas(c, e);
    drawStateRef.current = {
      active: true,
      startPt: pt,
      lastPt: pt,
      snapshot: sketchTool === 'ruler' ? c.getContext('2d').getImageData(0, 0, c.width, c.height) : null
    };
    if (sketchTool === 'eraser') {
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(8, sketchSize * 3.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleSketchPointerMove = (e) => {
    const st = drawStateRef.current;
    const c = sketchCanvasRef.current;
    if (!st.active || !c || !st.lastPt) return;
    const pt = getPointOnCanvas(c, e);
    renderStrokeSegment(c.getContext('2d'), sketchTool, st.lastPt, pt, st.startPt, st.snapshot, sketchColor, sketchSize, sketchOpacity);
    st.lastPt = pt;
  };

  const handleSketchPointerUp = (e) => {
    if (!drawStateRef.current.active) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    drawStateRef.current = { active: false, startPt: null, lastPt: null, snapshot: null };
    commitCanvasToStorage(sketchCanvasRef.current, `thanks_book_sketch_${currentDate}`, `sketch_${currentDate}`);
  };

  const handleUndoSketch = () => {
    const c = sketchCanvasRef.current;
    if (!c || sketchUndoStack.length === 0) return;
    const currUrl = c.toDataURL('image/png');
    const prevUrl = sketchUndoStack[sketchUndoStack.length - 1];
    setSketchUndoStack((s) => s.slice(0, -1));
    setSketchRedoStack((r) => [...r.slice(-18), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_sketch_${currentDate}`, `sketch_${currentDate}`);
    };
    img.src = prevUrl;
  };

  const handleRedoSketch = () => {
    const c = sketchCanvasRef.current;
    if (!c || sketchRedoStack.length === 0) return;
    const currUrl = c.toDataURL('image/png');
    const nextUrl = sketchRedoStack[sketchRedoStack.length - 1];
    setSketchRedoStack((r) => r.slice(0, -1));
    setSketchUndoStack((s) => [...s.slice(-18), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_sketch_${currentDate}`, `sketch_${currentDate}`);
    };
    img.src = nextUrl;
  };

  const handleClearSketch = async () => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    setSketchUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    setSketchRedoStack([]);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    await diaryMediaDel(`thanks_book_sketch_${currentDate}`);
    setMediaCache((prev) => {
      const next = { ...prev };
      delete next[`sketch_${currentDate}`];
      return next;
    });
    showToast('그림일기를 깨끗이 비웠습니다.');
  };

  const handleMiniPointerDown = (e) => {
    const c = miniCanvasRef.current;
    if (!c || !dayPopupYmd) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setMiniUndoStack((prev) => [...prev.slice(-14), c.toDataURL('image/png')]);
    setMiniRedoStack([]);
    const pt = getPointOnCanvas(c, e);
    miniDrawRef.current = {
      active: true,
      startPt: pt,
      lastPt: pt,
      snapshot: sketchTool === 'ruler' ? c.getContext('2d').getImageData(0, 0, c.width, c.height) : null
    };
    if (sketchTool === 'eraser') {
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(8, sketchSize * 3.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleMiniPointerMove = (e) => {
    const st = miniDrawRef.current;
    const c = miniCanvasRef.current;
    if (!st.active || !c || !st.lastPt) return;
    const pt = getPointOnCanvas(c, e);
    renderStrokeSegment(c.getContext('2d'), sketchTool, st.lastPt, pt, st.startPt, st.snapshot, sketchColor, sketchSize, sketchOpacity);
    st.lastPt = pt;
  };

  const handleMiniPointerUp = (e) => {
    if (!miniDrawRef.current.active) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    miniDrawRef.current = { active: false, startPt: null, lastPt: null, snapshot: null };
    commitCanvasToStorage(miniCanvasRef.current, `thanks_book_sketch_${dayPopupYmd}`, `sketch_${dayPopupYmd}`);
  };

  const handleUndoMini = () => {
    const c = miniCanvasRef.current;
    if (!c || miniUndoStack.length === 0 || !dayPopupYmd) return;
    const currUrl = c.toDataURL('image/png');
    const prevUrl = miniUndoStack[miniUndoStack.length - 1];
    setMiniUndoStack((s) => s.slice(0, -1));
    setMiniRedoStack((r) => [...r.slice(-14), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_sketch_${dayPopupYmd}`, `sketch_${dayPopupYmd}`);
    };
    img.src = prevUrl;
  };

  const handleRedoMini = () => {
    const c = miniCanvasRef.current;
    if (!c || miniRedoStack.length === 0 || !dayPopupYmd) return;
    const currUrl = c.toDataURL('image/png');
    const nextUrl = miniRedoStack[miniRedoStack.length - 1];
    setMiniRedoStack((r) => r.slice(0, -1));
    setMiniUndoStack((s) => [...s.slice(-14), currUrl]);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      commitCanvasToStorage(c, `thanks_book_sketch_${dayPopupYmd}`, `sketch_${dayPopupYmd}`);
    };
    img.src = nextUrl;
  };

  const handleClearMini = async () => {
    const c = miniCanvasRef.current;
    if (!c || !dayPopupYmd) return;
    setMiniUndoStack((prev) => [...prev.slice(-14), c.toDataURL('image/png')]);
    setMiniRedoStack([]);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    await diaryMediaDel(`thanks_book_sketch_${dayPopupYmd}`);
    setMediaCache((prev) => {
      const next = { ...prev };
      delete next[`sketch_${dayPopupYmd}`];
      return next;
    });
    showToast('이 날의 한 칸 그림을 지웠습니다.');
  };

  const handleExportSketchPng = () => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    const out = document.createElement('canvas');
    out.width = c.width;
    out.height = c.height + 140;
    const ctx = out.getContext('2d');
    ctx.fillStyle = isDark ? '#17181C' : '#FAF8F2';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(c, 0, 70);
    ctx.fillStyle = isDark ? '#F4F3EF' : '#2C2A27';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(`${currentDate}  ${sketchTitle || '감사 그림일기'}`, 36, 46);
    if (sketchCaption) {
      ctx.font = '22px sans-serif';
      ctx.fillStyle = isDark ? '#A1A1AA' : '#6B655E';
      ctx.fillText(sketchCaption, 36, out.height - 26);
    }
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = `그림일기_${currentDate}.png`;
    a.click();
    showToast('그림일기 엽서 이미지(.png)가 저장되었습니다.');
  };

  const triggerBookPageTurn = useCallback((dir) => {
    if (bookFlipSnapAnim) return;
    setBookFlipSnapAnim(true);
    setBookFlipProgress(dir);
    setTimeout(() => {
      setShelfFocusDate((prev) => addDaysToYmd(prev, dir < 0 ? 1 : -1));
      setBookFlipSnapAnim(false);
      setBookFlipProgress(0);
    }, 320);
  }, [bookFlipSnapAnim]);

  const startBookGesture = (clientX, clientY, targetEl) => {
    if (bookFlipSnapAnim) return;
    const rect = targetEl.getBoundingClientRect();
    bookDragRef.current = {
      active: true,
      startX: clientX,
      startY: clientY,
      width: Math.max(180, rect.width * 0.48),
      moved: false
    };
    setIsBookFlipping(true);
  };

  const moveBookGesture = (clientX) => {
    if (!bookDragRef.current.active) return;
    const dx = clientX - bookDragRef.current.startX;
    if (Math.abs(dx) > 6) bookDragRef.current.moved = true;
    setBookFlipProgress(Math.max(-1, Math.min(1, dx / bookDragRef.current.width)));
  };

  const endBookGesture = (clientX) => {
    if (!bookDragRef.current.active) return;
    const dx = clientX - bookDragRef.current.startX;
    const prog = dx / bookDragRef.current.width;
    bookDragRef.current.active = false;
    setIsBookFlipping(false);

    if (Math.abs(prog) > 0.16) {
      triggerBookPageTurn(prog < 0 ? -1 : 1);
    } else {
      setBookFlipSnapAnim(true);
      setBookFlipProgress(0);
      setTimeout(() => setBookFlipSnapAnim(false), 220);
    }
  };

  const addImageFileToStickerLib = useCallback(
    async (file) => {
      try {
        const dataUrl = await compressImageFile(file, 360, 'image/png', 0.9);
        setStickerLibrary((prev) => {
          const next = [{ id: `stk_${Date.now()}`, src: dataUrl }, ...prev].slice(0, 36);
          diaryMediaSet('diary_custom_sticker_lib_v1', next).catch(() => {});
          return next;
        });
        if (viewMode === 'monthly') {
          await persistMonthlyStickers([
            ...monthlyStickers,
            { id: `mp_${Date.now()}`, src: dataUrl, x: 50, y: 42, size: 105, rot: 0, flipX: false, frame: 'none', label: '' }
          ]);
        } else {
          const newItem = { id: `pl_${Date.now()}`, kind: 'sticker', src: dataUrl, x: 50, y: 40, size: 96, rot: 0, flipX: false, frame: 'none' };
          await persistPlacedStickers([...placedStickers, newItem], currentDate);
          setSelectedStickerId(newItem.id);
        }
        showToast('커스텀 스티커가 다이어리에 영구 고정되었습니다.');
      } catch {
        showToast('이미지를 불러올 수 없습니다.');
      }
    },
    [currentDate, viewMode, monthlyStickers, placedStickers, persistMonthlyStickers, persistPlacedStickers, showToast]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            addImageFileToStickerLib(blob);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isOpen, addImageFileToStickerLib]);

  const placeStickerOnPage = async (src) => {
    if (viewMode === 'monthly') {
      const item = { id: `mp_${Date.now()}`, src, x: 50, y: 42, size: 105, rot: 0, flipX: false, frame: 'none', label: '' };
      await persistMonthlyStickers([...monthlyStickers, item]);
      setSelectedMonthlyStickerId(item.id);
      setMonthlyInteractMode('select');
    } else {
      const newItem = { id: `pl_${Date.now()}`, kind: 'sticker', src, x: 52, y: 40, size: 96, rot: 0, flipX: false, frame: 'none' };
      await persistPlacedStickers([...placedStickers, newItem], currentDate);
      setSelectedStickerId(newItem.id);
    }
    setShowStickerDrawer(false);
  };

  const updatePlacedSticker = (id, patch) => {
    const next = placedStickers.map((s) => (s.id === id ? { ...s, ...patch } : s));
    persistPlacedStickers(next, currentDate);
  };

  const removePlacedSticker = async (id) => {
    const next = placedStickers.filter((s) => s.id !== id);
    await persistPlacedStickers(next, currentDate);
    if (!next.some((s) => s.kind === 'photo')) {
      await diaryMediaDel(`thanks_book_photo_${currentDate}`);
      setMediaCache((prev) => {
        const cp = { ...prev };
        delete cp[`photo_${currentDate}`];
        return cp;
      });
    }
    setSelectedStickerId(null);
  };

  // =====================================================================
  // 10. 네비게이션 · 키보드 단축키 · 성경/기도/일정 · 5년 기록 · 월간 리포트
  // =====================================================================
  const handleFlipPage = useCallback(
    (deltaOrYmd) => {
      if (flipLockRef.current) return;
      const isDirect = typeof deltaOrYmd === 'string';
      const nextYmd = isDirect ? deltaOrYmd : addDaysToYmd(currentDate, deltaOrYmd);
      if (nextYmd === currentDate) return;

      flipLockRef.current = true;
      const isNext = nextYmd > currentDate;
      const side = isNext ? 'right' : 'left';

      setLeafState({ active: true, side, angle: 0, animating: false });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setLeafState({ active: true, side, angle: isNext ? -180 : 180, animating: true });
        });
      });

      setTimeout(() => setCurrentDate(nextYmd), 210);
      setTimeout(() => {
        setLeafState({ active: false, side: 'right', angle: 0, animating: false });
        flipLockRef.current = false;
      }, 450);
    },
    [currentDate]
  );

  const handleJumpMonth = useCallback(
    (targetMonthNum) => {
      const [y] = currentDate.split('-').map(Number);
      const nextYmd = `${y}-${String(targetMonthNum).padStart(2, '0')}-01`;
      handleFlipPage(nextYmd);
    },
    [currentDate, handleFlipPage]
  );

  const handleShiftMonth = useCallback(
    (deltaMonth) => {
      const [y, m] = currentDate.split('-').map(Number);
      const dt = new Date(y, m - 1 + deltaMonth, 1);
      const nextYmd = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`;
      handleFlipPage(nextYmd);
    },
    [currentDate, handleFlipPage]
  );

  const isInteractiveTarget = (el) => {
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(el.closest('input, textarea, select, button, label, a, canvas, [data-sticker-item]'));
  };

  const handlePageTouchStart = (e) => {
    if (viewMode === 'sketch' || viewMode === 'pinboard' || (viewMode === 'monthly' && monthlyInteractMode === 'draw')) return;
    if (draggingSticker || draggingMonthlySticker || flipLockRef.current) return;
    if (!e.touches || e.touches.length !== 1 || isInteractiveTarget(e.target)) {
      foldDragRef.current.active = false;
      return;
    }
    const t0 = e.touches[0];
    const w = spreadContainerRef.current?.getBoundingClientRect().width || window.innerWidth;
    foldDragRef.current = { active: true, startX: t0.clientX, startY: t0.clientY, width: Math.max(200, w * 0.55), axis: null };
  };

  const handlePageTouchMove = (e) => {
    const st = foldDragRef.current;
    if (!st.active || !e.touches || e.touches.length !== 1) return;
    const t0 = e.touches[0];
    const dx = t0.clientX - st.startX;
    const dy = t0.clientY - st.startY;

    if (!st.axis) {
      if (Math.abs(dx) < 14 && Math.abs(dy) < 14) return;
      if (Math.abs(dy) >= Math.abs(dx) * 0.7) {
        st.axis = 'y';
        st.active = false;
        setLeafState({ active: false, side: 'right', angle: 0, animating: false });
        return;
      }
      st.axis = 'x';
    }

    if (st.axis === 'x') {
      const prog = Math.max(-0.92, Math.min(0.92, dx / st.width));
      setLeafState({
        active: true,
        side: prog < 0 ? 'right' : 'left',
        angle: prog * 180,
        animating: false
      });
    }
  };

  const handlePageTouchEnd = (e) => {
    const st = foldDragRef.current;
    if (!st.active) return;
    st.active = false;

    if (st.axis !== 'x') {
      setLeafState({ active: false, side: 'right', angle: 0, animating: false });
      return;
    }

    const endTouch = e.changedTouches?.[0];
    const prog = endTouch ? (endTouch.clientX - st.startX) / st.width : 0;

    if (Math.abs(prog) > 0.18) {
      flipLockRef.current = true;
      const isNext = prog < 0;
      const delta = isNext ? 1 : -1;
      setLeafState({
        active: true,
        side: isNext ? 'right' : 'left',
        angle: isNext ? -180 : 180,
        animating: true
      });

      setTimeout(() => {
        if (viewMode === 'monthly') {
          const [y, m] = currentDate.split('-').map(Number);
          const dt = new Date(y, m - 1 + delta, 1);
          setCurrentDate(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`);
        } else if (viewMode === 'weekly') {
          setCurrentDate(addDaysToYmd(currentDate, delta * 7));
        } else {
          setCurrentDate(addDaysToYmd(currentDate, delta));
        }
      }, 160);

      setTimeout(() => {
        setLeafState({ active: false, side: 'right', angle: 0, animating: false });
        flipLockRef.current = false;
      }, 380);
    } else {
      setLeafState((prev) => ({ ...prev, angle: 0, animating: true }));
      setTimeout(() => {
        setLeafState({ active: false, side: 'right', angle: 0, animating: false });
      }, 260);
    }
  };

  const handleAutoFillFromSchedule = () => {
    let added = 0;
    saveDiaryData((prev) => {
      let nextQuote = prev.graceQuote;
      let nextMemo = prev.freeMemo;
      const nextThanks = [...prev.thanksItems];

      if (!nextQuote && (linkedSpiritData.qtSummary || linkedSpiritData.sermonConviction)) {
        nextQuote = linkedSpiritData.qtSummary || linkedSpiritData.sermonConviction;
        added++;
      }
      if (linkedSpiritData.routines.length > 0) {
        const block = `[오늘의 일정·실천]\n${linkedSpiritData.routines.map((r) => `• ${r}`).join('\n')}`;
        if (!nextMemo.includes('[오늘의 일정·실천]')) {
          nextMemo = nextMemo ? `${nextMemo}\n\n${block}` : block;
          added++;
        }
      }
      if (linkedSpiritData.qtTitle && !nextThanks.some((t) => t.text.includes(linkedSpiritData.qtTitle))) {
        nextThanks.unshift({
          id: `auto_${Date.now()}`,
          text: `오늘 말씀(${linkedSpiritData.qtRef || linkedSpiritData.qtTitle}) 주심에 감사`,
          purpose: categories.find((c) => c.id === 'spirit')?.id || categories[0]?.id || 'spirit'
        });
        added++;
      }
      return { ...prev, graceQuote: nextQuote, freeMemo: nextMemo, thanksItems: nextThanks };
    });
    showToast(added > 0 ? `일정·말씀 ${added}개 항목을 채웠습니다.` : '이미 오늘의 일정과 말씀이 채워져 있습니다.');
  };

  const handleBibleSpaceAutoComplete = (e, fieldKey) => {
    if (e.key !== ' ' && e.code !== 'Space') return;
    const currentVal = diaryData[fieldKey] || '';
    const cursor = e.target.selectionStart ?? currentVal.length;
    const before = currentVal.slice(0, cursor);
    const after = currentVal.slice(cursor);
    const resolved = resolveDiaryVerseAutoComplete(before, krv4Db);
    if (!resolved) return;

    e.preventDefault();
    const replaced = before.slice(0, before.length - resolved.matchedToken.length) + resolved.formatted;
    saveDiaryData((p) => ({ ...p, [fieldKey]: replaced + after }));
    showToast(`[${resolved.label}] 개역개정 4판 말씀이 삽입되었습니다.`);
  };

  const handleAddPersonalPrayer = () => {
    const txt = newPrayerInput.trim();
    if (!txt) return;
    try {
      let existing = [];
      try {
        const rawStr = localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]';
        const parsed = JSON.parse(rawStr);
        existing = Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        existing = [];
      }
      // localStorage가 비었더라도 메모리에 로드된 personalPrayers를 보존
      if (existing.length === 0 && personalPrayers.length > 0) {
        existing = personalPrayers.map((p) => ({ ...p, text: p.text }));
      }
      const newEntry = {
        id: Date.now(),
        text: txt,
        status: 'praying',
        purpose: newPrayerPurpose,
        date: currentDate,
        source: 'diary'
      };
      const next = [newEntry, ...existing];

      // ★ 자동 용량 확보 + IndexedDB 이중 백업 (QuotaExceededError 원천 차단!)
      safeDiaryLocalSet('goodtree_global_prayers', next, true);
      safeDiaryLocalSet('globalPrayers', next, false);
      safeDiaryLocalSet('qt_prayers', next, false);

      if (typeof setGlobalPrayers === 'function') {
        try { setGlobalPrayers(next); } catch (_) {}
      }

      const prayerCheckPatch = { 기도하기: true, 기도: true, _manualOff_기도하기: false };
      let nextDiaryPrayers = [{ id: newEntry.id, text: txt, date: currentDate, status: 'praying' }];

      // 감사다이어리 일별 기록(qt_daily & days_data)에도 기도 체크 & 기도목록 동시 반영
      try {
        const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}') || {};
        const curRec = allDaily[currentDate] || {};
        const prevDp = Array.isArray(curRec.diaryPrayers) ? curRec.diaryPrayers : [];
        nextDiaryPrayers = [{ id: newEntry.id, text: txt, date: currentDate, status: 'praying' }, ...prevDp];
        allDaily[currentDate] = {
          ...curRec,
          diaryPrayers: nextDiaryPrayers,
          checks: { ...(curRec.checks || {}), ...prayerCheckPatch }
        };
        safeDiaryLocalSet('qt_daily', allDaily, false);
      } catch (_) {}

      try {
        const daysData = JSON.parse(localStorage.getItem('days_data') || '{}') || {};
        const curDayRec = daysData[currentDate] || {};
        daysData[currentDate] = {
          ...curDayRec,
          diaryPrayers: nextDiaryPrayers,
          checks: { ...(curDayRec.checks || {}), ...prayerCheckPatch }
        };
        safeDiaryLocalSet('days_data', daysData, false);
      } catch (_) {}

      // ★ App.js currDay / dailyData 상태 즉시 갱신 -> 홈 영적 5종세트 '기도' 즉시 활성화
      if (typeof updateDay === 'function') {
        const baseChecks = currentDate === initialDate ? (currDayRef.current?.checks || {}) : {};
        updateDay(
          {
            diaryPrayers: nextDiaryPrayers,
            checks: { ...baseChecks, ...prayerCheckPatch }
          },
          currentDate
        );
      }

      setPersonalPrayers((prev) => [{ ...newEntry, text: txt }, ...prev.filter((p) => p.id !== newEntry.id)]);
      setNewPrayerInput('');
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('prayer-updated', { detail: { date: currentDate } }));
      window.dispatchEvent(new CustomEvent('routine-updated', { detail: { date: currentDate, key: '기도하기' } }));
      window.dispatchEvent(new CustomEvent('days-data-updated', { detail: { date: currentDate } }));
      setRefreshTick((t) => t + 1);
      showToast(`${currentDate} 개인기도함에 저장되었습니다.`);
    } catch (err) {
      console.error('[ThanksDiaryBook] handleAddPersonalPrayer error:', err);
      showToast('저장소 정리 후 다시 시도해주세요.');
    }
  };

  const handleTogglePrayerAnswered = (prayerId) => {
    try {
      let existing = [];
      try {
        const parsed = JSON.parse(
          localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
        );
        existing = Array.isArray(parsed) ? parsed : [];
      } catch (_) {}
      const base = existing.length > 0 ? existing : personalPrayers;
      const next = base.map((p) =>
        p.id === prayerId ? { ...p, status: p.status === 'answered' ? 'praying' : 'answered' } : p
      );
      safeDiaryLocalSet('goodtree_global_prayers', next, true);
      safeDiaryLocalSet('globalPrayers', next, false);
      safeDiaryLocalSet('qt_prayers', next, false);
      if (typeof setGlobalPrayers === 'function') {
        try { setGlobalPrayers(next); } catch (_) {}
      }
      setPersonalPrayers((prev) =>
        prev.map((p) => (p.id === prayerId ? { ...p, status: p.status === 'answered' ? 'praying' : 'answered' } : p))
      );
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('prayer-updated', { detail: { date: currentDate } }));
    } catch (_) {}
  };

  const handleAddRecurringItem = () => {
    const txt = newRecInput.trim();
    if (!txt) return;
    saveRecurring((prev) => ({
      ...prev,
      [newRecType]: [{ id: `rec_${Date.now()}`, text: txt, purpose: categories[0]?.id || 'family' }, ...(prev[newRecType] || [])]
    }));
    setNewRecInput('');
    const labelMap = { prayers: '고정 기도', thanks: '고정 감사', routines: '매일 실천 루틴' };
    showToast(`${labelMap[newRecType] || '고정 항목'}에 등록되었습니다.`);
  };

  const handleRemoveRecurringItem = (type, id) => {
    saveRecurring((prev) => ({
      ...prev,
      [type]: (prev[type] || []).filter((item) => item.id !== id)
    }));
  };

  const handleRemoveWordCard = useCallback(
    (cardId) => {
      setWordCards((prev) => {
        const next = prev.filter((c) => c.id !== cardId);
        safeDiaryLocalSet(`thanks_book_word_cards_${currentDate}`, next, false);
        return next;
      });
      setSelectedWordCard((curr) => (curr && curr.id === cardId ? null : curr));
      showToast('원어 단어카드가 삭제되었습니다.');
    },
    [currentDate, showToast]
  );

  // 먼슬리 셀 데이터 + 월간 리포트 통계
  const monthlyCells = useMemo(() => {
    const [y, m] = currentDate.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const prayerDateSet = new Set(personalPrayers.map((p) => p.date).filter(Boolean));
    const cells = [];

    for (let i = 0; i < firstDay; i++) cells.push(null);

    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const info = formatKoreanDateHeader(ymd);
      let snippet = '';
      let mood = '';
      let hasThanks = false;
      let events = [];

      try {
        const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${ymd}`) || 'null');
        if (pg) {
          mood = pg.mood || '';
          const firstThanks = (pg.thanksItems || []).find((x) => (x.text || x || '').trim());
          hasThanks = Boolean(firstThanks);
          snippet = pg.sketchTitle || pg.sketchCaption || (firstThanks ? firstThanks.text || firstThanks : '') || pg.graceQuote || '';
        }
        events = loadEventsForDate(ymd);
        if (!snippet && events.length > 0) snippet = events[0].text;
      } catch (_) {}

      const sketchThumb = mediaCache[`sketch_${ymd}`] || '';
      const photoThumb = mediaCache[`photo_${ymd}`] || '';
      const hasSpecial = events.some((e) => e.type === 'special');
      const hasGeneral = events.some((e) => e.type !== 'special');
      const hasPrayer = prayerDateSet.has(ymd);
      const hasVisual = Boolean(photoThumb || sketchThumb);

      const dots = [];
      if (hasThanks) dots.push('#B8523A');
      if (hasPrayer) dots.push('#4A6B53');
      if (hasSpecial) dots.push('#C2410C');
      if (hasGeneral) dots.push('#3B526B');
      if (hasVisual) dots.push('#7A5468');

      cells.push({
        d, ymd, dowKo: info.dowKo, isWeekend: info.isWeekend, snippet, mood, hasThanks, dots,
        specialTitle: events.find((e) => e.type === 'special')?.text || '',
        thumb: sketchThumb || photoThumb,
        isSketch: Boolean(sketchThumb)
      });
    }
    return cells;
  }, [currentDate, personalPrayers, loadEventsForDate, mediaCache, refreshTick]);

  const monthlyStats = useMemo(() => {
    const valid = monthlyCells.filter(Boolean);
    const totalDays = valid.length || 30;
    const thanksDays = valid.filter((c) => c.hasThanks).length;
    const visualDays = valid.filter((c) => c.thumb).length;
    const moodCount = {};
    let maxStreak = 0;
    let curStreak = 0;
    valid.forEach((c) => {
      if (c.hasThanks) {
        curStreak++;
        if (curStreak > maxStreak) maxStreak = curStreak;
        if (c.mood) moodCount[c.mood] = (moodCount[c.mood] || 0) + 1;
      } else {
        curStreak = 0;
      }
    });
    const topMood = Object.entries(moodCount).sort((a, b) => b[1] - a[1])[0]?.[0] || '감사';
    return { totalDays, thanksDays, visualDays, maxStreak, rate: Math.round((thanksDays / totalDays) * 100), topMood };
  }, [monthlyCells]);

  const popupDayData = useMemo(() => {
    if (!dayPopupYmd) return null;
    let thanks = [];
    let graceQuote = '';
    let sketchTitleVal = '';
    let sketchCaptionVal = '';
    let mood = '감사';
    let events = [];
    try {
      const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${dayPopupYmd}`) || 'null');
      if (pg) {
        thanks = (pg.thanksItems || []).map((x) => (typeof x === 'object' ? x.text : String(x))).filter((t) => t.trim());
        graceQuote = pg.graceQuote || '';
        sketchTitleVal = pg.sketchTitle || '';
        sketchCaptionVal = pg.sketchCaption || '';
        mood = pg.mood || '감사';
      }
      events = loadEventsForDate(dayPopupYmd);
    } catch (_) {}
    const prayers = personalPrayers.filter((p) => p.date === dayPopupYmd);
    return {
      ymd: dayPopupYmd, header: formatKoreanDateHeader(dayPopupYmd), thanks, graceQuote,
      sketchTitle: sketchTitleVal, sketchCaption: sketchCaptionVal, mood,
      photo: mediaCache[`photo_${dayPopupYmd}`] || '', sketch: mediaCache[`sketch_${dayPopupYmd}`] || '', events, prayers
    };
  }, [dayPopupYmd, personalPrayers, loadEventsForDate, mediaCache, refreshTick]);

  const getBookPageMeta = useCallback(
    (ymd) => {
      const info = formatKoreanDateHeader(ymd);
      let title = '';
      let caption = '';
      let thanksFirst = '';
      try {
        const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${ymd}`) || 'null');
        if (pg) {
          title = pg.sketchTitle || '';
          caption = pg.sketchCaption || pg.graceQuote || '';
          const ft = (pg.thanksItems || []).find((x) => (x.text || x || '').trim());
          thanksFirst = ft ? ft.text || ft : '';
        }
      } catch (_) {}
      return {
        ymd, info,
        title: title || `${info.monthNum}월 ${info.day}일의 기록`,
        caption: caption || thanksFirst || '페이지를 눌러 자유롭게 그려보세요',
        sketch: mediaCache[`sketch_${ymd}`] || '',
        photo: mediaCache[`photo_${ymd}`] || ''
      };
    },
    [mediaCache]
  );

  const bookSpread = useMemo(() => ({
    prev2: getBookPageMeta(addDaysToYmd(shelfFocusDate, -2)),
    prev: getBookPageMeta(addDaysToYmd(shelfFocusDate, -1)),
    curr: getBookPageMeta(shelfFocusDate),
    next: getBookPageMeta(addDaysToYmd(shelfFocusDate, 1))
  }), [shelfFocusDate, getBookPageMeta]);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    const [curY] = currentDate.split('-').map(Number);
    const mmdd = currentDate.slice(5);
    const pastDates = [1, 2, 3, 4].map((offset) => `${curY - offset}-${mmdd}`);

    Promise.all(
      pastDates.map(async (ymd) => {
        const [sk, ph] = await Promise.all([
          diaryMediaGet(`thanks_book_sketch_${ymd}`),
          diaryMediaGet(`thanks_book_photo_${ymd}`)
        ]);
        return { ymd, sk, ph };
      })
    ).then((rows) => {
      if (!alive) return;
      const nextMap = {};
      rows.forEach(({ ymd, sk, ph }) => {
        if (sk || ph) nextMap[ymd] = { sketch: sk || '', photo: ph || '' };
      });
      setFiveYearMedia(nextMap);
    });

    return () => { alive = false; };
  }, [isOpen, currentDate, refreshTick]);

  const fiveYearRecords = useMemo(() => {
    const [curY] = currentDate.split('-').map(Number);
    const mmdd = currentDate.slice(5);
    const list = [];

    for (let offset = 1; offset <= 4; offset++) {
      const targetYear = curY - offset;
      const targetYmd = `${targetYear}-${mmdd}`;
      let pg = null;
      try { pg = JSON.parse(localStorage.getItem(`thanks_book_page_${targetYmd}`) || 'null'); } catch (_) {}

      const thanks = (pg?.thanksItems || []).map((x) => (typeof x === 'object' ? x.text : String(x))).filter((t) => t && t.trim());
      const graceQuote = (pg?.graceQuote || '').trim();
      const freeMemo = (pg?.freeMemo || '').trim();
      const mood = pg?.mood || '';
      const sketchTitle = pg?.sketchTitle || '';
      const prayers = personalPrayers.filter((p) => p.date === targetYmd);
      const events = loadEventsForDate(targetYmd);
      const media = fiveYearMedia[targetYmd] || {};

      if (thanks.length > 0 || graceQuote || freeMemo || prayers.length > 0 || events.length > 0 || media.sketch || media.photo) {
        list.push({
          year: targetYear, yearsAgo: offset, ymd: targetYmd, mood, thanks, graceQuote, freeMemo, sketchTitle, prayers, events,
          sketch: media.sketch || '', photo: media.photo || ''
        });
      }
    }
    return list;
  }, [currentDate, personalPrayers, loadEventsForDate, fiveYearMedia, refreshTick]);

  // ★ 데일리 진입 시 과거 같은 날짜 기록이 있으면 자동으로 타임캡슐 드로어 펼침
  useEffect(() => {
    if (viewMode === 'daily') {
      setSelectedFiveYearIdx(0);
      setFiveYearExpanded(fiveYearRecords.length > 0);
    }
  }, [currentDate, viewMode, fiveYearRecords.length]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !showSearchModal) return [];
    const results = [];
    const seenDates = new Set();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || (!k.startsWith('thanks_book_page_') && !k.startsWith('thanks_book_events_'))) continue;
        const dStr = k.replace('thanks_book_page_', '').replace('thanks_book_events_', '');
        if (seenDates.has(dStr)) continue;
        const val = JSON.parse(localStorage.getItem(`thanks_book_page_${dStr}`) || 'null') || {};
        const evs = loadEventsForDate(dStr);
        const thanksTxt = (val.thanksItems || []).map((x) => x.text || x || '').join(' ');
        const evTxt = evs.map((e) => e.text).join(' ');
        const combined = `${evTxt} ${val.sketchTitle || ''} ${val.sketchCaption || ''} ${thanksTxt} ${val.graceQuote || ''} ${val.freeMemo || ''}`;
        if (combined.toLowerCase().includes(q)) {
          seenDates.add(dStr);
          results.push({ date: dStr, snippet: combined.trim().slice(0, 95) });
        }
      }
    } catch (_) {}
    return results.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [searchQuery, showSearchModal, loadEventsForDate]);

  const paperInlineStyle = useMemo(() => {
    if (paperStyle === 'white') return { backgroundColor: isDark ? '#16171B' : '#FFFFFF' };
    if (paperStyle === 'ivory') {
      return { backgroundColor: isDark ? '#1B1916' : '#F8F2E4', backgroundImage: `url("${HANJI_NOISE_URI}")`, backgroundSize: '200px 200px' };
    }
    if (paperStyle === 'kraft') {
      return { backgroundColor: isDark ? '#241E18' : '#E7D5B8', backgroundImage: `url("${HANJI_NOISE_URI}")`, backgroundSize: '160px 160px' };
    }
    if (paperStyle === 'hanji') {
      return { backgroundColor: isDark ? '#1A1816' : '#F3EBDC', backgroundImage: `url("${HANJI_NOISE_URI}")`, backgroundSize: '150px 150px' };
    }
    if (paperStyle === 'dot') {
      const dotCol = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(130,118,100,0.32)';
      return { backgroundColor: isDark ? '#17181C' : '#FAF8F2', backgroundImage: `radial-gradient(${dotCol} 1.2px, transparent 1.2px)`, backgroundSize: '20px 20px' };
    }
    if (paperStyle === 'lined') {
      const c = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(130,118,100,0.20)';
      return { backgroundColor: isDark ? '#17181C' : '#FAF8F2', backgroundImage: `linear-gradient(to bottom, transparent 29px, ${c} 30px)`, backgroundSize: '100% 30px' };
    }
    if (paperStyle === 'mintgrid') {
      const c = isDark ? 'rgba(167,243,208,0.08)' : 'rgba(74,107,83,0.14)';
      return { backgroundColor: isDark ? '#131C19' : '#F2F7F3', backgroundImage: `linear-gradient(to right, ${c} 1px, transparent 1px), linear-gradient(to bottom, ${c} 1px, transparent 1px)`, backgroundSize: '20px 20px' };
    }
    const c = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(130,118,100,0.14)';
    return { backgroundColor: isDark ? '#17181C' : '#FAF8F2', backgroundImage: `linear-gradient(to right, ${c} 1px, transparent 1px), linear-gradient(to bottom, ${c} 1px, transparent 1px)`, backgroundSize: '20px 20px' };
  }, [paperStyle, isDark]);

  if (!isOpen) return null;

  const dateInfo = formatKoreanDateHeader(currentDate);
  const activeTabTheme = INDEX_TAB_THEMES[tabThemeId] || INDEX_TAB_THEMES.muted;
  const activePaperMeta = PAPER_STYLES.find((p) => p.id === paperStyle) || PAPER_STYLES[0];
  const deskBg = isDark ? 'bg-[#0E0F12]' : 'bg-[#E5E0D5]';
  const barBg = isDark ? 'bg-[#15161A]' : 'bg-[#F7F4EC]';
  const hairline = isDark ? 'border-[#272932]' : 'border-[#DFD8CA]';
  const subtleBg = isDark ? 'bg-[#1D1F26]' : 'bg-[#EFECE3]';
  const txtMain = isDark ? 'text-[#F4F3EF]' : 'text-[#2C2A27]';
  const txtSub = isDark ? 'text-[#908E8A]' : 'text-[#7A746C]';

  const bodyTxt = largeFont ? 'text-[16px] leading-[1.7]' : 'text-[13.5px] leading-[1.6]';
  const subTxt = largeFont ? 'text-[13.5px]' : 'text-[11.5px]';

  const getPurposeMeta = (pid) => categories.find((c) => c.id === pid) || categories[0] || DEFAULT_PURPOSE_CATEGORIES[0];

  const handleSelectViewMode = (nextMode) => {
    setViewMode(nextMode);
    if (nextMode === 'sketch') {
      setShelfFocusDate(currentDate);
      setSketchSubView('shelf');
    }
  };

  const hasTodayThanks = (diaryData.thanksItems || []).some((x) => (x.text || '').trim().length > 0);
  const topItems = diaryData.top3 || [];
  const filledTopCount = topItems.filter((x) => x.text.trim()).length;
  const doneTopCount = topItems.filter((x) => x.done && x.text.trim()).length;
  const topProgressPct = filledTopCount > 0 ? Math.round((doneTopCount / filledTopCount) * 100) : 0;

  // ★ 오늘 날짜에 작성된 개인기도만 필터링 (어제 기도가 오늘 화면에 섞이지 않음)
  const todayPersonalPrayers = personalPrayers.filter(
    (pr) => pr.date === currentDate && (purposeFilter === 'all' || pr.purpose === purposeFilter)
  );

  const isCustomColorActive = sketchTool !== 'eraser' && !DIARY_COLOR_SWATCHES.includes(sketchColor);

  const renderBookFaceContent = (pg, side) => (
    <div className="w-full h-full flex flex-col justify-between p-3 sm:p-5 overflow-hidden select-none">
      <div className={`flex items-center justify-between pb-1.5 border-b ${hairline} text-[10px] sm:text-[11px] font-mono`}>
        <span className="font-bold text-[#B8523A]">{pg.ymd}</span>
        <span className={txtSub}>{pg.info.dowKo}요일</span>
      </div>
      <div className="flex-1 flex items-center justify-center my-2 overflow-hidden relative">
        {pg.sketch ? (
          <img src={pg.sketch} alt="" draggable={false} className="w-full h-full object-contain pointer-events-none" />
        ) : pg.photo ? (
          <img src={pg.photo} alt="" draggable={false} className="w-full h-full object-cover rounded-lg pointer-events-none" />
        ) : (
          <div className="text-center space-y-1 opacity-40 px-2">
            <PenTool className="w-5 h-5 sm:w-6 sm:h-6 mx-auto text-[#B8523A]" />
            <span className="text-[10.5px] sm:text-[12px] font-semibold block break-keep">
              {side === 'right' ? '터치해서 화방 펼치기' : '이전 기록'}
            </span>
          </div>
        )}
      </div>
      <div className={`pt-1.5 border-t ${hairline}`}>
        <p className="text-[11px] sm:text-[13px] font-bold truncate">{pg.title}</p>
        <p className={`text-[9.5px] sm:text-[11px] ${txtSub} truncate mt-0.5`}>{pg.caption}</p>
      </div>
    </div>
  );

  const renderStickerFrameClass = (frame) => {
    if (frame === 'circle') return 'rounded-full aspect-square overflow-hidden shadow-md';
    if (frame === 'polaroid') return 'bg-white p-1.5 pb-5 shadow-lg rounded-sm border border-black/10';
    if (frame === 'rounded') return 'rounded-2xl overflow-hidden shadow-md';
    if (frame === 'rect') return 'rounded-sm overflow-hidden shadow-md';
    return '';
  };

  const renderProBrushStudio = ({ compact = false, undoCount, redoCount, onUndo, onRedo, onClear, onManualSave }) => (
    <div
      onTouchMove={(e) => e.stopPropagation()}
      className={`w-full rounded-2xl border ${
        isDark ? 'bg-[#1A1C22]/96 border-white/12' : 'bg-[#FAF8F2]/96 border-[#DFD8CA]'
      } backdrop-blur-xl shadow-lg ${compact ? 'p-2 space-y-1.5' : 'p-2 sm:p-3 space-y-2'} select-none`}
    >
      <div className="flex sm:hidden items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar flex-1">
          {PRO_BRUSH_TOOLS.map((tool) => {
            const active = sketchTool === tool.id;
            return (
              <button key={tool.id} type="button" onClick={() => setSketchTool(tool.id)} className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer flex items-center gap-1 ${active ? 'bg-[#B8523A] text-white' : `${subtleBg} ${txtMain}`}`}>
                <ProBrushIconSvg type={tool.id} color={active ? '#FFFFFF' : sketchColor} active={false} small />
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-black/10 dark:border-white/10">
          <button type="button" onClick={onUndo} disabled={undoCount === 0} className={`w-7 h-7 rounded-lg ${subtleBg} flex items-center justify-center disabled:opacity-30 cursor-pointer`}><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={onClear} className={`w-7 h-7 rounded-lg ${subtleBg} text-[#B8523A] flex items-center justify-center cursor-pointer`}><Trash2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setBrushDockExpanded((v) => !v)} className="h-7 px-2 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[10px] font-bold flex items-center gap-0.5 cursor-pointer">
            <span className="w-2.5 h-2.5 rounded-full border border-white/50" style={{ backgroundColor: sketchColor }} />
            {brushDockExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>
        </div>
      </div>

      <div className="hidden sm:flex items-center justify-between gap-2">
        <div className="flex items-end gap-1 overflow-x-auto hide-scrollbar flex-1 pb-0.5">
          {PRO_BRUSH_TOOLS.map((tool) => {
            const active = sketchTool === tool.id;
            return (
              <button key={tool.id} type="button" onClick={() => setSketchTool(tool.id)} className={`flex flex-col items-center justify-end px-1.5 py-1 rounded-xl shrink-0 cursor-pointer transition-colors ${active ? 'bg-[#B8523A]/12 ring-1 ring-[#B8523A]/50' : 'hover:bg-black/5 dark:hover:bg-white/5'}`} title={tool.label}>
                <ProBrushIconSvg type={tool.id} color={sketchColor} active={active} />
                <span className={`text-[9.5px] font-bold leading-none mt-0.5 ${active ? 'text-[#B8523A]' : txtSub}`}>{tool.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1 shrink-0 pl-1.5 border-l border-black/10 dark:border-white/10">
          <button type="button" onClick={onUndo} disabled={undoCount === 0} className={`w-7 h-7 rounded-lg ${subtleBg} flex items-center justify-center disabled:opacity-30 cursor-pointer`}><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={onRedo} disabled={redoCount === 0} className={`w-7 h-7 rounded-lg ${subtleBg} flex items-center justify-center disabled:opacity-30 cursor-pointer`}><Redo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={onClear} className={`w-7 h-7 rounded-lg ${subtleBg} text-[#B8523A] flex items-center justify-center cursor-pointer`}><Trash2 className="w-3.5 h-3.5" /></button>
          {onManualSave && (
            <button type="button" onClick={onManualSave} className="h-7 px-2.5 rounded-lg bg-[#4A6B53] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-xs">
              <Save className="w-3 h-3" /><span>저장</span>
            </button>
          )}
        </div>
      </div>

      <div className={`${brushDockExpanded ? 'flex' : 'hidden sm:flex'} flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-black/8 dark:border-white/8`}>
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
          {DIARY_COLOR_SWATCHES.map((hex) => {
            const selected = sketchColor === hex && sketchTool !== 'eraser';
            return (
              <button key={hex} type="button" onClick={() => { setSketchColor(hex); if (sketchTool === 'eraser') setSketchTool('fountain'); }} style={{ backgroundColor: hex }} className={`w-5 h-5 rounded-full shrink-0 cursor-pointer transition-transform ${selected ? 'ring-2 ring-offset-1 ring-[#B8523A] scale-110' : 'border border-black/15'}`} />
            );
          })}
          <label title="커스텀 색상" style={{ background: 'conic-gradient(#EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EC4899, #EF4444)' }} className={`w-5 h-5 rounded-full shrink-0 cursor-pointer block ${isCustomColorActive ? 'ring-2 ring-offset-1 ring-[#B8523A] scale-110' : 'border border-black/15'}`}>
            <input type="color" value={sketchColor} onChange={(e) => { setSketchColor(e.target.value); if (sketchTool === 'eraser') setSketchTool('fountain'); }} className="sr-only" />
          </label>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 text-[10.5px] font-bold">
          <label className="flex items-center gap-1">
            <SlidersHorizontal className={`w-3 h-3 ${txtSub}`} />
            <span className={txtSub}>굵기</span>
            <input type="range" min={1} max={16} value={sketchSize} onChange={(e) => setSketchSize(Number(e.target.value))} className="w-16 sm:w-20 accent-[#B8523A] cursor-pointer" />
            <span className="w-4 text-right font-mono">{sketchSize}</span>
          </label>
          <label className="flex items-center gap-1">
            <span className={txtSub}>농도</span>
            <input type="range" min={20} max={100} value={Math.round(sketchOpacity * 100)} onChange={(e) => setSketchOpacity(Number(e.target.value) / 100)} className="w-14 sm:w-16 accent-[#4A6B53] cursor-pointer" />
            <span className="w-7 text-right font-mono">{Math.round(sketchOpacity * 100)}%</span>
          </label>
          {onManualSave && (
            <button type="button" onClick={onManualSave} className="sm:hidden h-6 px-2 rounded-md bg-[#4A6B53] text-white text-[10px] font-bold cursor-pointer">저장</button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light', left: `${sidebarLeftOffset}px`, right: 0 }}
      className={`thanks-book-root fixed top-0 bottom-0 z-[120] h-[100dvh] ${deskBg} ${txtMain} flex flex-col overflow-hidden select-none transition-[left] duration-150`}
    >
      <style>{`
        .thanks-book-root input:not([type="range"]):not([type="color"]),
        .thanks-book-root textarea,
        .thanks-book-root select {
          color: ${isDark ? '#F4F3EF' : '#2C2A27'} !important;
          -webkit-text-fill-color: ${isDark ? '#F4F3EF' : '#2C2A27'} !important;
          caret-color: #B8523A;
        }
        .thanks-book-root input::placeholder,
        .thanks-book-root textarea::placeholder {
          color: ${isDark ? '#64666E' : '#A8A298'} !important;
          -webkit-text-fill-color: ${isDark ? '#64666E' : '#A8A298'} !important;
        }
        @media (min-width: 1024px) {
          .desktop-book-perspective { perspective: 2400px; transform-style: preserve-3d; }
        }
        .paper-book-stage { perspective: 1900px; }
        .paper-leaf-3d { transform-style: preserve-3d; }
        .leaf-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .leaf-face-back { transform: rotateY(180deg); backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        @keyframes leafNext { 0% { transform: rotateY(0deg); } 40% { transform: rotateY(-72deg); } 100% { transform: rotateY(-180deg); } }
        @keyframes leafPrev { 0% { transform: rotateY(0deg); } 40% { transform: rotateY(72deg); } 100% { transform: rotateY(180deg); } }
        .leaf-next { transform-origin: left center; transform-style: preserve-3d; animation: leafNext 480ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards; }
        .leaf-prev { transform-origin: right center; transform-style: preserve-3d; animation: leafPrev 480ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards; }
      `}</style>

      {(showPaperPicker || showThemePicker) && (
        <div onClick={() => { setShowPaperPicker(false); setShowThemePicker(false); }} className="fixed inset-0 z-40" />
      )}

      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[180] bg-[#2C2A27] text-white text-[12px] font-semibold px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
          <Check className="w-3.5 h-3.5 text-[#8FBE94]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <input ref={stickerInputRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) addImageFileToStickerLib(f); e.target.value = ''; }} className="hidden" />
      <input ref={dayPhotoInputRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUploadPhotoForDate(f, currentDate); e.target.value = ''; }} className="hidden" />
      <input ref={popupPhotoInputRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f && dayPopupYmd) handleUploadPhotoForDate(f, dayPopupYmd); e.target.value = ''; }} className="hidden" />
      <input ref={monthlyPhotoInputRef} type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAddMonthlyPhoto(f); e.target.value = ''; }} className="hidden" />

      {/* 1. 상단 정통 스테이셔너리 헤더 */}
      <header className={`shrink-0 pt-[env(safe-area-inset-top)] border-b ${hairline} ${barBg} z-50 relative`}>
        <div className="px-2.5 sm:px-5 h-11 sm:h-12 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => (viewMode === 'monthly' ? handleShiftMonth(-1) : viewMode === 'weekly' ? handleFlipPage(-7) : handleFlipPage(-1))} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-center cursor-pointer`}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => handleSelectViewMode(viewMode === 'monthly' ? 'daily' : 'monthly')} className="px-1 py-0.5 text-left cursor-pointer whitespace-nowrap">
              <span className="text-[12.5px] sm:text-[13px] font-mono font-bold tracking-tight block leading-none">
                {viewMode === 'monthly' ? `${dateInfo.year}.${dateInfo.month}` : currentDate}
              </span>
              <span className={`text-[9.5px] sm:text-[10px] font-semibold block mt-0.5 ${dateInfo.isWeekend ? 'text-[#B8523A]' : txtSub}`}>
                {viewMode === 'monthly' ? dateInfo.monthEn : `${dateInfo.dowEn.slice(0, 3)} · ${dateInfo.dowKo}요일`}
              </span>
            </button>
            <button type="button" onClick={() => (viewMode === 'monthly' ? handleShiftMonth(1) : viewMode === 'weekly' ? handleFlipPage(7) : handleFlipPage(1))} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-center cursor-pointer`}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className={`hidden sm:flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[12px] font-bold`}>
            {[
              { id: 'monthly', label: '먼슬리', icon: CalendarIcon },
              { id: 'weekly', label: '주간', icon: LayoutGrid },
              { id: 'daily', label: '데일리', icon: BookOpen },
              { id: 'sketch', label: '그림일기', icon: PenTool },
              { id: 'pinboard', label: `핀보드${pinNotes.filter((n) => !n.done).length ? ` ${pinNotes.filter((n) => !n.done).length}` : ''}`, icon: StickyNote }
            ].map((tab) => {
              const IconC = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button key={tab.id} type="button" onClick={() => handleSelectViewMode(tab.id)} className={`px-3 py-1 rounded-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${active ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}>
                  <IconC className="w-3.5 h-3.5" /><span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button type="button" onClick={() => setShowStatsModal(true)} className={`h-7 sm:h-8 px-2 rounded-lg border ${hairline} ${subtleBg} flex items-center gap-1 text-[11px] font-bold cursor-pointer whitespace-nowrap`} title="월간 감사 리포트">
              <BarChart3 className="w-3.5 h-3.5 text-[#4A6B53]" /><span className="hidden lg:inline">{monthlyStats.rate}%</span>
            </button>
            <button type="button" onClick={() => { setShowPaperPicker((v) => !v); setShowThemePicker(false); }} className={`h-7 sm:h-8 px-2 rounded-lg border ${hairline} ${subtleBg} flex items-center gap-1 text-[11px] font-bold cursor-pointer whitespace-nowrap`} title="8종 종이 재질">
              <Layers className="w-3.5 h-3.5 text-[#B8523A]" /><span className="hidden md:inline">{activePaperMeta.label}</span>
            </button>
            <button type="button" onClick={() => { setShowThemePicker((v) => !v); setShowPaperPicker(false); }} className={`h-7 sm:h-8 px-2 rounded-lg border ${hairline} ${subtleBg} flex items-center gap-1 text-[11px] font-bold cursor-pointer whitespace-nowrap`} title="인덱스 탭 8색">
              <span className="w-3 h-3 rounded-full shrink-0 border border-black/15" style={{ backgroundColor: activeTabTheme.preview }} /><span className="hidden lg:inline">{activeTabTheme.label}</span>
            </button>
            <button type="button" onClick={toggleLargeFont} className={`h-7 sm:h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap ${largeFont ? 'bg-[#B8523A] border-[#B8523A] text-white' : `${hairline} ${subtleBg}`}`} title="글자 크게">
              {largeFont ? '가+' : '가'}
            </button>
            <button type="button" onClick={() => setShowStickerDrawer((v) => !v)} className={`h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${showStickerDrawer ? 'bg-[#4A6B53] border-[#4A6B53] text-white' : `${hairline} ${subtleBg}`}`} title="커스텀 스티커">
              <ImageIcon className="w-3.5 h-3.5" /><span className="hidden lg:inline">스티커</span>
            </button>
            <button type="button" onClick={() => setShowSearchModal(true)} className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-center cursor-pointer`} title="검색">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button type="button" onClick={onClose} className={`h-7 sm:h-8 px-2 sm:px-2.5 rounded-lg border ${hairline} ${subtleBg} text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap`}>
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" /><span className="hidden sm:inline">닫기</span>
            </button>
          </div>
        </div>

        {showPaperPicker && (
          <div className={`absolute right-3 top-12 z-50 p-2.5 rounded-2xl border ${hairline} ${barBg} shadow-2xl w-[268px]`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11.5px] font-bold flex items-center gap-1"><Layers className="w-3.5 h-3.5 text-[#B8523A]" /> 종이 재질 (8종)</span>
              <button type="button" onClick={() => setShowPaperPicker(false)} className={`p-0.5 ${txtSub} cursor-pointer`}><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PAPER_STYLES.map((ps) => (
                <button key={ps.id} type="button" onClick={() => handleSelectPaperStyle(ps.id)} className={`p-1.5 rounded-xl border text-center cursor-pointer transition-all ${paperStyle === ps.id ? 'border-[#B8523A] ring-1 ring-[#B8523A]/40' : hairline}`}>
                  <div className="h-5 w-full rounded-md border border-black/10 mb-1" style={{ backgroundColor: ps.swatch }} />
                  <span className="text-[10px] font-bold block truncate">{ps.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {showThemePicker && (
          <div className={`absolute right-3 top-12 z-50 p-2.5 rounded-2xl border ${hairline} ${barBg} shadow-2xl w-[260px]`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11.5px] font-bold flex items-center gap-1"><Palette className="w-3.5 h-3.5 text-[#B8523A]" /> 달 인덱스 컬러</span>
              <button type="button" onClick={() => setShowThemePicker(false)} className={`p-0.5 ${txtSub} cursor-pointer`}><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {Object.entries(INDEX_TAB_THEMES).map(([tid, tMeta]) => (
                <button key={tid} type="button" onClick={() => handleSelectTabTheme(tid)} className={`p-1.5 rounded-xl border text-center cursor-pointer transition-all ${tabThemeId === tid ? 'border-[#B8523A] ring-1 ring-[#B8523A]/40' : hairline}`}>
                  <div className="h-3.5 w-full rounded-md flex overflow-hidden mb-1">
                    {tMeta.colors.slice(0, 6).map((c, ci) => (<span key={ci} className="flex-1 h-full" style={{ backgroundColor: c }} />))}
                  </div>
                  <span className="text-[10.5px] font-bold block">{tMeta.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`sm:hidden px-2.5 py-1 border-t ${hairline} flex items-center justify-between gap-2`}>
          <div className={`flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[11px] font-bold`}>
            {[{ id: 'monthly', label: '먼슬리' }, { id: 'weekly', label: '주간' }, { id: 'daily', label: '데일리' }, { id: 'sketch', label: '그림일기' }, { id: 'pinboard', label: '핀보드' }].map((tab) => (
              <button key={tab.id} type="button" onClick={() => handleSelectViewMode(tab.id)} className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer ${viewMode === tab.id ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}>
                {tab.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setShowRecurringModal(true)} className="px-2.5 py-1 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[10.5px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer">
            <Pin className="w-3 h-3" /> 고정·루틴
          </button>
        </div>
      </header>

      {/* 2. 메인 뷰포트 */}
      <div
        onTouchStart={handlePageTouchStart}
        onTouchMove={handlePageTouchMove}
        onTouchEnd={handlePageTouchEnd}
        className={`flex-1 min-h-0 flex justify-center ${
          viewMode === 'sketch'
            ? 'overflow-hidden p-0 sm:p-3'
            : monthlyInteractMode === 'draw' && viewMode === 'monthly'
            ? 'overflow-hidden p-1.5 sm:p-3'
            : 'overflow-y-auto overscroll-contain lg:overflow-hidden p-1.5 sm:p-3'
        } desktop-book-perspective`}
      >
        <div className="relative w-full max-w-[1520px] flex items-start lg:items-stretch lg:h-full">
          <div
            ref={spreadContainerRef}
            onPointerMove={(e) => {
              if (!draggingSticker || !spreadContainerRef.current) return;
              const rect = spreadContainerRef.current.getBoundingClientRect();
              const d = draggingSticker;
              if (d.mode === 'resize') {
                const dist = Math.hypot(e.clientX - d.centerX, e.clientY - d.centerY);
                const ratio = dist / Math.max(20, d.startDist);
                const nextSize = Math.round(Math.max(48, Math.min(340, d.origSize * ratio)));
                updatePlacedSticker(d.id, { size: nextSize });
              } else if (d.mode === 'rotate') {
                const ang = (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI;
                let nextRot = Math.round(d.origRot + (ang - d.startAngle));
                nextRot = ((nextRot % 360) + 360) % 360;
                updatePlacedSticker(d.id, { rot: nextRot });
              } else {
                const dxPct = ((e.clientX - d.startX) / rect.width) * 100;
                const dyPct = ((e.clientY - d.startY) / rect.height) * 100;
                const nx = Math.max(4, Math.min(96, d.origX + dxPct));
                const ny = Math.max(4, Math.min(96, d.origY + dyPct));
                updatePlacedSticker(d.id, { x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) });
              }
            }}
            onPointerUp={() => draggingSticker && setDraggingSticker(null)}
            onPointerCancel={() => draggingSticker && setDraggingSticker(null)}
            onClick={() => setSelectedStickerId(null)}
            style={
              viewMode === 'sketch' && sketchSubView === 'shelf'
                ? undefined
                : { ...paperInlineStyle, boxShadow: isDark ? '0 18px 44px rgba(0,0,0,0.55)' : '0 14px 36px rgba(44,42,39,0.12)' }
            }
            className={`relative flex-1 flex flex-col min-w-0 ${
              viewMode === 'sketch' && sketchSubView === 'shelf'
                ? 'h-full overflow-hidden sm:rounded-2xl bg-gradient-to-b from-[#2B2D32] via-[#1C1D21] to-[#121316]'
                : viewMode === 'sketch'
                ? `h-full overflow-hidden sm:rounded-2xl sm:border ${hairline}`
                : monthlyInteractMode === 'draw' && viewMode === 'monthly'
                ? `h-full overflow-hidden rounded-l-xl border-y border-l ${hairline}`
                : `min-h-full lg:h-full rounded-l-xl border-y border-l ${hairline} lg:overflow-hidden`
            }`}
          >
            {/* PC/태블릿: 중앙 6공 링 기준 실제 3D 책장 넘김 */}
            {leafState.active && viewMode !== 'sketch' && (
              <div
                style={{
                  transformOrigin: leafState.side === 'right' ? 'left center' : 'right center',
                  transform: `rotateY(${leafState.angle}deg)`,
                  transition: leafState.animating ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
                }}
                className={`hidden md:block paper-leaf-3d absolute inset-y-0 w-1/2 z-40 pointer-events-none ${
                  leafState.side === 'right' ? 'left-1/2' : 'left-0'
                }`}
              >
                <div
                  style={{
                    ...paperInlineStyle,
                    boxShadow: 'inset 18px 0 32px rgba(0,0,0,0.12), -6px 0 24px rgba(0,0,0,0.22)'
                  }}
                  className="leaf-face absolute inset-0 border border-black/10"
                >
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.45) 0%, transparent 45%, rgba(0,0,0,0.06) 100%)'
                    }}
                  />
                </div>
                <div
                  style={{
                    ...paperInlineStyle,
                    boxShadow: 'inset -18px 0 32px rgba(0,0,0,0.14), 6px 0 24px rgba(0,0,0,0.22)'
                  }}
                  className="leaf-face-back absolute inset-0 border border-black/10"
                />
              </div>
            )}

            {/* 모바일 전용: 한 장 전체가 왼쪽 축 기준으로 부드럽게 넘김 */}
            {leafState.active && viewMode !== 'sketch' && (
              <div
                style={{
                  ...paperInlineStyle,
                  transformOrigin: leafState.side === 'right' ? 'left center' : 'right center',
                  transform: `rotateY(${Math.max(-115, Math.min(115, leafState.angle * 0.65))}deg)`,
                  transition: leafState.animating ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
                }}
                className="md:hidden paper-leaf-3d absolute inset-0 z-40 pointer-events-none border-x border-black/10"
              />
            )}

            {/* VIEW A: 먼슬리 다꾸 보드 */}
            {viewMode === 'monthly' && (
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                <div className={`px-3 sm:px-5 py-2 border-b ${hairline} flex flex-col gap-1.5 shrink-0`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <h2 style={{ fontFamily: "'Georgia', serif" }} className="text-[19px] sm:text-[26px] font-bold tracking-tight leading-none truncate">{dateInfo.monthEn}</h2>
                      <span className={`text-[11px] font-mono ${txtSub}`}>{dateInfo.year}</span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${saveState === 'saving' ? 'bg-[#B8523A]/15 text-[#B8523A]' : 'bg-[#4A6B53]/15 text-[#4A6B53] dark:text-[#8FBE94]'}`}>
                        {saveState === 'saving' ? '저장 중...' : '저장됨'}
                      </span>
                    </div>
                    <div className={`flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[10.5px] font-bold shrink-0`}>
                      <button type="button" onClick={() => setMonthlyCols('3col')} className={`px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer ${monthlyCols === '3col' ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}><Grid3X3 className="w-3 h-3" /> 3열</button>
                      <button type="button" onClick={() => setMonthlyCols('7col')} className={`px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer ${monthlyCols === '7col' ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}><LayoutGrid className="w-3 h-3" /> 7열</button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <div className={`flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[10.5px] font-bold`}>
                        <button type="button" onClick={() => setMonthlyInteractMode('select')} className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${monthlyInteractMode === 'select' ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]' : txtSub}`}><MousePointer2 className="w-3 h-3" /> 선택</button>
                        <button type="button" onClick={() => { setMonthlyInteractMode('draw'); setSelectedMonthlyStickerId(null); }} className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${monthlyInteractMode === 'draw' ? 'bg-[#B8523A] text-white' : txtSub}`}><PenTool className="w-3 h-3" /> 직접 그리기</button>
                      </div>
                      <button type="button" onClick={() => monthlyPhotoInputRef.current?.click()} className={`px-2.5 py-1 rounded-lg border ${hairline} ${subtleBg} text-[10.5px] font-bold flex items-center gap-1 cursor-pointer`}><Scissors className="w-3 h-3 text-[#4A6B53]" /> 사진 붙이기</button>
                    </div>
                    <div className="hidden sm:flex items-center gap-x-2.5 text-[10.5px] font-semibold">
                      {DOT_LEGEND.map((dl) => (<span key={dl.id} className={`flex items-center gap-1 ${txtSub}`}><span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dl.color }} />{dl.label}</span>))}
                    </div>
                  </div>
                </div>

                <div className={`flex-1 min-h-0 ${monthlyInteractMode === 'draw' ? 'overflow-hidden' : 'overflow-y-auto'} p-2 sm:p-4 hide-scrollbar`}>
                  <div
                    ref={monthlyBoardRef}
                    onPointerMove={(e) => {
                      if (!draggingMonthlySticker || !monthlyBoardRef.current) return;
                      const rect = monthlyBoardRef.current.getBoundingClientRect();
                      const d = draggingMonthlySticker;
                      if (d.mode === 'resize') {
                        const dist = Math.hypot(e.clientX - d.centerX, e.clientY - d.centerY);
                        const ratio = dist / Math.max(20, d.startDist);
                        const nextSize = Math.round(Math.max(48, Math.min(300, d.origSize * ratio)));
                        updateMonthlySticker(d.id, { size: nextSize });
                      } else if (d.mode === 'rotate') {
                        const ang = (Math.atan2(e.clientY - d.centerY, e.clientX - d.centerX) * 180) / Math.PI;
                        let nextRot = Math.round(d.origRot + (ang - d.startAngle));
                        nextRot = ((nextRot % 360) + 360) % 360;
                        updateMonthlySticker(d.id, { rot: nextRot });
                      } else {
                        const dxPct = ((e.clientX - d.startX) / rect.width) * 100;
                        const dyPct = ((e.clientY - d.startY) / rect.height) * 100;
                        const nx = Math.max(5, Math.min(95, d.origX + dxPct));
                        const ny = Math.max(5, Math.min(95, d.origY + dyPct));
                        updateMonthlySticker(d.id, { x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) });
                      }
                    }}
                    onPointerUp={() => draggingMonthlySticker && setDraggingMonthlySticker(null)}
                    onPointerCancel={() => draggingMonthlySticker && setDraggingMonthlySticker(null)}
                    onClick={() => setSelectedMonthlyStickerId(null)}
                    className="relative w-full min-h-[430px] sm:min-h-[540px] flex flex-col"
                  >
                    {monthlyCols === '3col' ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-1.5 sm:gap-2">
                        {monthlyCells.filter(Boolean).map((cell) => {
                          const isToday = cell.ymd === todayYmd;
                          return (
                            <button key={cell.ymd} type="button" onClick={() => { if (monthlyInteractMode === 'draw') return; setDayPopupYmd(cell.ymd); setPopupEventInput(''); setPopupThanksInput(''); }} className={`rounded-xl border ${isToday ? 'border-[#B8523A] ring-1 ring-[#B8523A]/40' : hairline} ${isDark ? 'bg-[#1A1C22]/85' : 'bg-white/80'} overflow-hidden text-left flex flex-col cursor-pointer transition-all hover:border-[#B8523A]`}>
                              <div className={`px-2 py-1 border-b ${hairline} flex items-center justify-between text-[10.5px]`}>
                                <span className={`font-mono font-bold ${isToday || cell.isWeekend ? 'text-[#B8523A]' : txtMain}`}>{cell.d} ({cell.dowKo})</span>
                                <div className="flex items-center gap-0.5">{cell.dots.slice(0, 4).map((dc, di) => (<span key={di} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dc }} />))}</div>
                              </div>
                              <div className="aspect-square w-full relative flex items-center justify-center overflow-hidden p-1">
                                {cell.thumb ? (<img src={cell.thumb} alt="" className={`w-full h-full ${cell.isSketch ? 'object-contain' : 'object-cover rounded-lg'}`} />) : (<span className={`text-[9.5px] ${txtSub} opacity-35`}>+ 다꾸</span>)}
                              </div>
                              <div className={`px-1.5 py-1 border-t ${hairline} min-h-[24px] flex items-center`}>
                                <p className={`text-[10px] leading-tight line-clamp-1 font-medium ${cell.snippet ? txtMain : `${txtSub} opacity-45`}`}>{cell.specialTitle ? `★ ${cell.specialTitle}` : cell.snippet || '기록...'}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <>
                        <div className={`grid grid-cols-7 border-b ${hairline} pb-1 mb-1 text-center text-[10px] font-mono font-bold ${txtSub}`}>
                          {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((dow, i) => (<span key={dow} className={i === 0 ? 'text-[#B8523A]' : i === 6 ? 'text-[#3B526B]' : ''}>{dow}</span>))}
                        </div>
                        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 flex-1 auto-rows-fr">
                          {monthlyCells.map((cell, idx) => {
                            if (!cell) return <div key={`empty_${idx}`} className="min-h-[68px] sm:min-h-[96px]" />;
                            const isToday = cell.ymd === todayYmd;
                            const isSelected = cell.ymd === currentDate;
                            return (
                              <button key={cell.ymd} type="button" onClick={() => { if (monthlyInteractMode === 'draw') return; setDayPopupYmd(cell.ymd); setPopupEventInput(''); setPopupThanksInput(''); }} className={`min-h-[68px] sm:min-h-[98px] lg:min-h-[108px] rounded-lg border text-left p-1 sm:p-1.5 flex flex-col justify-between overflow-hidden relative cursor-pointer transition-all hover:border-[#B8523A] ${isSelected ? 'border-[#B8523A] ring-1 ring-[#B8523A]/40' : hairline} ${isDark ? 'bg-[#17181C]/65' : 'bg-white/60'}`}>
                                {cell.thumb && (<img src={cell.thumb} alt="" className={`absolute inset-0 w-full h-full ${cell.isSketch ? 'object-contain p-1 opacity-85' : 'object-cover opacity-75'} pointer-events-none`} />)}
                                {cell.thumb && !cell.isSketch && (<div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20 pointer-events-none" />)}
                                <div className="relative z-10 flex items-center justify-between w-full">
                                  <span className={`text-[11px] sm:text-[12px] font-mono font-bold px-1 rounded leading-tight ${isToday ? 'bg-[#B8523A] text-white' : cell.thumb && !cell.isSketch ? 'text-white' : idx % 7 === 0 ? 'text-[#B8523A]' : idx % 7 === 6 ? 'text-[#3B526B]' : txtMain}`}>{cell.d}</span>
                                </div>
                                {cell.snippet && (<p className={`hidden sm:line-clamp-2 relative z-10 text-[10.5px] leading-tight font-medium break-keep ${cell.thumb && !cell.isSketch ? 'text-white' : txtMain}`}>{cell.specialTitle ? `★ ${cell.specialTitle}` : cell.snippet}</p>)}
                                <div className="relative z-10 flex items-center justify-center sm:justify-start gap-1 pt-0.5 min-h-[8px]">
                                  {cell.dots.map((dotColor, di) => (<span key={di} className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ring-1 ring-white/50" style={{ backgroundColor: dotColor }} />))}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {/* 먼슬리 사진·스티커 (직접 드래그 크기 조절 · 360° 회전 핸들 · 좌우 반전 지원) */}
                    {monthlyStickers.map((stk) => {
                      const isSel = selectedMonthlyStickerId === stk.id && monthlyInteractMode === 'select';
                      const frameId = stk.frame || 'polaroid';
                      return (
                        <div
                          key={stk.id}
                          data-sticker-item="1"
                          style={{ left: `${stk.x}%`, top: `${stk.y}%`, width: stk.size, transform: `translate(-50%, -50%) rotate(${stk.rot || 0}deg)` }}
                          onTouchStart={(e) => e.stopPropagation()}
                          onTouchMove={(e) => e.stopPropagation()}
                          onPointerDown={(e) => {
                            if (monthlyInteractMode === 'draw') return;
                            e.stopPropagation();
                            setSelectedMonthlyStickerId(stk.id);
                            setDraggingMonthlySticker({
                              id: stk.id,
                              mode: 'move',
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: stk.x,
                              origY: stk.y
                            });
                          }}
                          className={`absolute z-20 ${monthlyInteractMode === 'draw' ? 'pointer-events-none' : 'touch-none cursor-grab active:cursor-grabbing'} ${isSel ? 'ring-2 ring-[#3B526B] rounded-md' : ''}`}
                        >
                          <div className={renderStickerFrameClass(frameId)}>
                            <img src={stk.src} alt="" draggable={false} style={{ transform: stk.flipX ? 'scaleX(-1)' : undefined }} className={`w-full pointer-events-none ${frameId === 'circle' ? 'aspect-square object-cover rounded-full' : 'h-auto rounded-xs'}`} />
                            {frameId === 'polaroid' && (<div className="mt-1 text-center text-[10px] font-bold text-[#3F3A34] truncate">{stk.label || currentYm}</div>)}
                          </div>
                          {isSel && (
                            <>
                              {/* 상단 회전 핸들 (직접 잡고 360° 회전) */}
                              <div
                                onTouchStart={(e) => e.stopPropagation()}
                                onTouchMove={(e) => e.stopPropagation()}
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
                                  const cx = parentRect.left + parentRect.width / 2;
                                  const cy = parentRect.top + parentRect.height / 2;
                                  const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
                                  setDraggingMonthlySticker({ id: stk.id, mode: 'rotate', centerX: cx, centerY: cy, startAngle, origRot: stk.rot || 0 });
                                }}
                                className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-grab active:cursor-grabbing z-30 touch-none"
                                title="잡고 돌려서 360° 회전"
                              >
                                <span className="w-7 h-7 rounded-full bg-[#B8523A] text-white shadow-lg flex items-center justify-center ring-2 ring-white">
                                  <RotateCw className="w-3.5 h-3.5" />
                                </span>
                                <span className="w-0.5 h-2 bg-[#B8523A]" />
                              </div>

                              {/* 우측 하단 크기 조절 핸들 (직접 잡고 확대/축소) */}
                              <div
                                onTouchStart={(e) => e.stopPropagation()}
                                onTouchMove={(e) => e.stopPropagation()}
                                onPointerDown={(e) => {
                                  e.stopPropagation();
                                  const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
                                  const cx = parentRect.left + parentRect.width / 2;
                                  const cy = parentRect.top + parentRect.height / 2;
                                  const startDist = Math.hypot(e.clientX - cx, e.clientY - cy);
                                  setDraggingMonthlySticker({ id: stk.id, mode: 'resize', centerX: cx, centerY: cy, startDist, origSize: stk.size || 105 });
                                }}
                                className="absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-[#3B526B] text-white shadow-lg flex items-center justify-center ring-2 ring-white cursor-nwse-resize z-30 touch-none"
                                title="잡고 드래그해서 크기 조절"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                              </div>

                              {/* 하단 컴팩트 액션 바 */}
                              <div
                                onTouchStart={(e) => e.stopPropagation()}
                                onTouchMove={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                                className="absolute -bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full bg-[#2C2A27] text-white shadow-xl whitespace-nowrap z-30"
                              >
                                <button type="button" onClick={() => { const idx = PHOTO_FRAMES.findIndex((f) => f.id === frameId); updateMonthlySticker(stk.id, { frame: PHOTO_FRAMES[(idx + 1) % PHOTO_FRAMES.length].id }); }} className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold cursor-pointer">
                                  {PHOTO_FRAMES.find((f) => f.id === frameId)?.label || '모양'}
                                </button>
                                <button type="button" onClick={() => updateMonthlySticker(stk.id, { size: Math.max(48, (stk.size || 105) - 14) })} className="p-0.5 cursor-pointer" title="축소"><ZoomOut className="w-3 h-3" /></button>
                                <button type="button" onClick={() => updateMonthlySticker(stk.id, { size: Math.min(300, (stk.size || 105) + 14) })} className="p-0.5 cursor-pointer" title="확대"><ZoomIn className="w-3 h-3" /></button>
                                <button type="button" onClick={() => updateMonthlySticker(stk.id, { rot: ((stk.rot || 0) + 15) % 360 })} className="px-1 text-[9.5px] font-mono cursor-pointer" title="15° 회전">{stk.rot || 0}°</button>
                                <button type="button" onClick={() => updateMonthlySticker(stk.id, { flipX: !stk.flipX })} className="p-0.5 cursor-pointer" title="좌우 반전"><FlipHorizontal2 className="w-3 h-3" /></button>
                                <button type="button" onClick={() => removeMonthlySticker(stk.id)} className="p-0.5 text-rose-400 cursor-pointer" title="삭제"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}

                    <canvas ref={monthlyCanvasRef} width={1400} height={1000} onPointerDown={handleMonthlyPointerDown} onPointerMove={handleMonthlyPointerMove} onPointerUp={handleMonthlyPointerUp} onPointerCancel={handleMonthlyPointerUp} className={`absolute inset-0 w-full h-full z-30 ${monthlyInteractMode === 'draw' ? 'pointer-events-auto touch-none cursor-crosshair' : 'pointer-events-none'}`} />
                  </div>
                </div>

                {monthlyInteractMode === 'draw' && (
                  <div className="shrink-0 px-2 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1">
                    {renderProBrushStudio({
                      undoCount: monthlyUndoStack.length, redoCount: monthlyRedoStack.length,
                      onUndo: handleUndoMonthly, onRedo: handleRedoMonthly, onClear: handleClearMonthlyDraw,
                      onManualSave: () => commitCanvasToStorage(monthlyCanvasRef.current, `thanks_book_monthly_draw_${currentYm}_${monthlyCols}`, null, true)
                    })}
                  </div>
                )}
              </div>
            )}

            {/* =========================================================== */}
            {/* VIEW A-2: 고도화 반응형 주간(WEEKLY) 7일 스프레드 (모바일/태블릿/PC 완벽 최적화) */}
            {viewMode === 'weekly' && (
              <GratitudeWeeklyView
                currentDate={currentDate}
                todayYmd={todayYmd}
                onSelectDay={(ymd) => { setCurrentDate(ymd); setViewMode('daily'); }}
                onOpenDayPopup={(ymd) => { setDayPopupYmd(ymd); setPopupEventInput(''); setPopupThanksInput(''); }}
                onShiftWeek={(deltaWeeks, explicitYmd) => {
                  if (explicitYmd) handleFlipPage(explicitYmd);
                  else handleFlipPage(deltaWeeks * 7);
                }}
                onQuickAddThanks={handleQuickAddThanksOnDate}
                onDeleteThanksOnDate={handleDeleteThanksOnDate}
                onSendWeekThanksToCell={(lines) => sendThanksToCell(lines)}
                personalPrayers={personalPrayers}
                loadEventsForDate={loadEventsForDate}
                mediaCache={mediaCache}
                refreshTick={refreshTick}
                largeFont={largeFont}
                isDark={isDark}
                hairline={hairline}
                subtleBg={subtleBg}
                txtMain={txtMain}
                txtSub={txtSub}
              />
            )}

            {/* VIEW B: 정통 일본 문구 데일리 (인라인 5년 드로어 · 다중 콜라주 · 날짜별 기도 분리) */}
            {/* =========================================================== */}
            {viewMode === 'daily' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 lg:flex-1 lg:overflow-hidden relative pb-[calc(2.5rem+env(safe-area-inset-bottom))] lg:pb-0">
                <div
                  className="hidden lg:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[46px] z-10 pointer-events-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(to right, transparent, rgba(0,0,0,0.45) 50%, transparent)'
                      : 'linear-gradient(to right, transparent, rgba(68,58,44,0.10) 48%, rgba(48,40,30,0.16) 50%, rgba(68,58,44,0.10) 52%, transparent)'
                  }}
                />
                <RealisticSixRingSpine />
                <section className={`p-3 sm:p-5 lg:pr-9 flex flex-col gap-3 sm:gap-4 lg:overflow-y-auto hide-scrollbar lg:border-r ${hairline}`}>
                  {/* 1. 데일리 헤더 + 날씨 고정 + 주홍 낙관(感謝) */}
                  <div className={`pb-2.5 border-b ${hairline} space-y-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span style={{ fontFamily: "'Georgia', serif" }} className="text-[28px] sm:text-[36px] font-bold leading-none text-[#B8523A]">
                          {dateInfo.day}
                        </span>
                        <div className="leading-tight">
                          <span className="text-[10.5px] font-mono tracking-wider block">
                            {dateInfo.year}.{dateInfo.month} · <span className={dateInfo.isWeekend ? 'text-[#B8523A] font-bold' : txtSub}>{dateInfo.dowKo}</span>
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            {WEATHER_OPTIONS.map((w) => {
                              const WIcon = w.icon;
                              const active = diaryData.weather === w.id;
                              return (
                                <button key={w.id} type="button" onClick={() => saveDiaryData((p) => ({ ...p, weather: w.id }))} className={`p-0.5 rounded cursor-pointer ${active ? 'opacity-100 scale-110' : 'opacity-30 hover:opacity-70'}`} title={w.label}>
                                  <WIcon className="w-3.5 h-3.5" style={{ color: active ? w.color : undefined }} />
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {hasTodayThanks && (
                          <div title="오늘의 감사 기록 완료" style={{ fontFamily: "'Noto Serif KR', Georgia, serif" }} className="ml-1 w-7 h-7 rounded-[4px] border-2 border-[#B8523A] text-[#B8523A] flex flex-col items-center justify-center text-[9px] font-black leading-[1.05] -rotate-6 opacity-90 select-none shrink-0">
                            <span>感</span><span>謝</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {['감사', '평안', '기쁨', '회개'].map((m) => (
                          <button key={m} type="button" onClick={() => saveDiaryData((p) => ({ ...p, mood: m }))} className={`px-2 py-0.5 rounded-full text-[10.5px] sm:text-[11px] font-semibold cursor-pointer ${diaryData.mood === m ? 'bg-[#B8523A] text-white' : `${subtleBg} ${txtSub}`}`}>
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2행: 맥체인 + 퀵 액션(콜라주 사진 · 연동 · GRAM · 복사) */}
                    <div className="flex items-center justify-between gap-1.5 overflow-x-auto hide-scrollbar">
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`text-[10.5px] font-bold ${txtSub} mr-0.5`}>맥체인</span>
                        {diaryData.mcheyneDone.map((done, i) => (
                          <button key={i} type="button" onClick={() => saveDiaryData((p) => ({ ...p, mcheyneDone: p.mcheyneDone.map((v, idx) => (idx === i ? !v : v)) }))} className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold border cursor-pointer ${done ? 'bg-[#4A6B53] border-[#4A6B53] text-white' : `${hairline} ${txtSub}`}`}>
                            {i + 1}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => dayPhotoInputRef.current?.click()} className={`px-2 py-0.5 rounded-md border ${hairline} text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer`} title="콜라주 사진 여러 장 추가">
                          <Camera className="w-3 h-3" /> 콜라주 사진
                        </button>
                        <button type="button" onClick={handleAutoFillFromSchedule} className="px-2 py-0.5 rounded-md bg-[#4A6B53]/15 text-[#4A6B53] dark:text-[#8FBE94] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer">
                          <CalendarCheck className="w-3 h-3" /> 연동
                        </button>
                        <button type="button" onClick={sendAllTodayToCell} className="px-2 py-0.5 rounded-md bg-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer" title="오늘 감사·기도를 목장으로 전송">
                          <Send className="w-3 h-3" /> 목장전송
                        </button>
                        <button type="button" onClick={() => handleShareDiaryToGtcGram()} className="px-2 py-0.5 rounded-md bg-[#B8523A]/15 text-[#B8523A] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer" title="GTC GRAM 공유">
                          <Share2 className="w-3 h-3" /> GRAM
                        </button>
                        <button type="button" onClick={handleCopyDailySummary} className={`p-1 rounded-md border ${hairline} ${subtleBg} cursor-pointer`} title="오늘 기록 복사">
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <DailyDdayAndHabitStrip
                    currentDate={currentDate}
                    totalMinutes={dailyTotalMinutes}
                    isDark={isDark}
                    hairline={hairline}
                    subtleBg={subtleBg}
                    txtSub={txtSub}
                  />

                  {/* ★ 1-B. 인라인 5년 기록 타임캡슐 슬라이드 드로어 (팝업 없이 펴고 접기) */}
                  <div className={`rounded-xl border ${hairline} ${subtleBg} overflow-hidden transition-all`}>
                    <button
                      type="button"
                      onClick={() => setFiveYearExpanded((v) => !v)}
                      className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <History className="w-3.5 h-3.5 text-[#B8523A] shrink-0" />
                        <span className="text-[11px] font-bold truncate">
                          {fiveYearRecords.length > 0
                            ? `과거의 오늘 (${dateInfo.monthNum}월 ${dateInfo.day}일 · ${fiveYearRecords.map((r) => `${r.year}`).join(', ')})`
                            : `5년 타임캡슐 (${dateInfo.monthNum}월 ${dateInfo.day}일 · 과거 기록 없음)`}
                        </span>
                      </div>
                      <span className={`text-[10.5px] font-bold flex items-center gap-0.5 shrink-0 ${txtSub}`}>
                        {fiveYearExpanded ? <>접기 <ChevronUp className="w-3.5 h-3.5" /></> : <>펼치기 <ChevronDown className="w-3.5 h-3.5" /></>}
                      </span>
                    </button>

                    {fiveYearExpanded && (
                      <div className={`px-3 pb-3 pt-2 border-t ${hairline} space-y-2`}>
                        {fiveYearRecords.length === 0 ? (
                          <div className="flex items-center justify-between gap-2 text-[11.5px]">
                            <span className={txtSub}>오늘 기록은 내년 {dateInfo.year + 1}년 오늘 자동으로 여기에 펼쳐집니다.</span>
                            <button
                              type="button"
                              onClick={() => handleFlipPage(`${dateInfo.year + 1}-${currentDate.slice(5)}`)}
                              className="text-[#B8523A] font-bold shrink-0 cursor-pointer hover:underline"
                            >
                              내년 미리보기 →
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                              {fiveYearRecords.map((rec, idx) => (
                                <button
                                  key={rec.ymd}
                                  type="button"
                                  onClick={() => setSelectedFiveYearIdx(idx)}
                                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold cursor-pointer shrink-0 ${
                                    selectedFiveYearIdx === idx ? 'bg-[#B8523A] text-white' : `border ${hairline} ${txtSub}`
                                  }`}
                                >
                                  {rec.year}년 ({rec.yearsAgo}년 전)
                                </button>
                              ))}
                            </div>

                            {(() => {
                              const rec = fiveYearRecords[selectedFiveYearIdx] || fiveYearRecords[0];
                              if (!rec) return null;
                              return (
                                <div className="space-y-1.5 text-[12px]">
                                  {rec.thanks.length > 0 && (
                                    <div>
                                      <span className="text-[10px] font-bold text-[#B8523A] block">당시 감사</span>
                                      {rec.thanks.slice(0, 3).map((t, i) => (<p key={i} className="leading-snug">• {t}</p>))}
                                    </div>
                                  )}
                                  {rec.prayers.length > 0 && (
                                    <div>
                                      <span className="text-[10px] font-bold text-[#4A6B53] block">당시 기도 (터치해 응답 체크)</span>
                                      {rec.prayers.slice(0, 3).map((pr) => (
                                        <button key={pr.id} type="button" onClick={() => handleTogglePrayerAnswered(pr.id)} className="w-full py-0.5 flex items-center gap-1.5 text-left cursor-pointer">
                                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${pr.status === 'answered' ? 'text-[#4A6B53]' : `${txtSub} opacity-50`}`} />
                                          <span className={`truncate ${pr.status === 'answered' ? `${txtSub} line-through` : ''}`}>{pr.text}</span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                  {rec.graceQuote && (<p className={`italic text-[11.5px] pl-2 border-l-2 border-[#4A6B53] ${txtSub}`}>"{rec.graceQuote}"</p>)}
                                  <div className="flex justify-end pt-0.5">
                                    <button type="button" onClick={() => handleFlipPage(rec.ymd)} className="text-[10.5px] font-bold text-[#3B526B] hover:underline cursor-pointer">
                                      {rec.year}년 그날 페이지로 이동 →
                                    </button>
                                  </div>
                                </div>
                              );
                            })()}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ★ 긴급 포스트잇 미니 바 (고정된 긴급기도·이슈가 있을 때 자동 노출) */}
                  {pinNotes.some((n) => n.pinned && !n.done) && (
                    <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
                      {pinNotes
                        .filter((n) => n.pinned && !n.done)
                        .slice(0, 4)
                        .map((pn) => {
                          const col = PIN_NOTE_COLORS.find((c) => c.id === pn.colorId) || PIN_NOTE_COLORS[0];
                          const cat = PIN_CATEGORIES.find((c) => c.id === pn.category) || PIN_CATEGORIES[0];
                          return (
                            <button
                              key={pn.id}
                              type="button"
                              onClick={() => setViewMode('pinboard')}
                              style={{ backgroundColor: col.bg, borderColor: col.border, color: col.ink }}
                              className="px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 shrink-0 max-w-[230px] shadow-2xs cursor-pointer hover:brightness-95"
                            >
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.pinColor }} />
                              <span className="truncate">{pn.title || pn.content}</span>
                            </button>
                          );
                        })}
                      <button
                        type="button"
                        onClick={() => setViewMode('pinboard')}
                        className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${hairline} ${subtleBg}`}
                      >
                        + 핀보드
                      </button>
                    </div>
                  )}

                  {/* 2. 오늘의 감사 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#B8523A]">GRATITUDE · 오늘의 감사</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => sendThanksToCell()}
                          className="px-2 py-0.5 rounded-md bg-[#2563EB]/12 text-[#2563EB] dark:text-[#60A5FA] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[#2563EB]/20"
                          title="오늘의 감사를 목장 나눔으로 전송"
                        >
                          <Send className="w-3 h-3" /> 목장 전송
                        </button>
                        <select value={purposeFilter} onChange={(e) => setPurposeFilter(e.target.value)} className={`text-[11px] font-semibold bg-transparent outline-none cursor-pointer ${txtSub}`}>
                          <option value="all">전체 분류</option>
                          {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                        </select>
                        <button type="button" onClick={() => setShowCategoryModal(true)} className={`p-1 rounded-md ${subtleBg} ${txtSub} hover:text-[#B8523A] cursor-pointer`} title="분류 관리">
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => saveDiaryData((p) => ({ ...p, thanksItems: [...p.thanksItems, { id: `t_${Date.now()}`, text: '', purpose: purposeFilter === 'all' ? (categories[0]?.id || 'family') : purposeFilter }] }))} className="text-[11px] font-bold text-[#B8523A] flex items-center gap-0.5 cursor-pointer">
                          <Plus className="w-3.5 h-3.5" /> 추가
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {diaryData.thanksItems
                        .filter((it) => purposeFilter === 'all' || it.purpose === purposeFilter)
                        .map((item) => {
                          const pMeta = getPurposeMeta(item.purpose);
                          return (
                            <div key={item.id} className={`flex items-center gap-2 border-b ${hairline} pb-1`}>
                              <select value={item.purpose || categories[0]?.id || 'family'} onChange={(e) => { const nextP = e.target.value; saveDiaryData((p) => ({ ...p, thanksItems: p.thanksItems.map((x) => (x.id === item.id ? { ...x, purpose: nextP } : x)) })); }} style={{ color: pMeta.color }} className="bg-transparent text-[11px] font-bold outline-none cursor-pointer shrink-0">
                                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                              </select>
                              <input type="text" value={item.text} onChange={(e) => { const val = e.target.value; saveDiaryData((p) => ({ ...p, thanksItems: p.thanksItems.map((x) => (x.id === item.id ? { ...x, text: val } : x)) })); }} placeholder="오늘 감사한 일을 적어보세요..." className={`flex-1 min-w-0 bg-transparent ${bodyTxt} outline-none select-text`} />
                              {diaryData.thanksItems.length > 1 && (
                                <button type="button" onClick={() => saveDiaryData((p) => ({ ...p, thanksItems: p.thanksItems.filter((x) => x.id !== item.id) }))} className={`${txtSub} hover:text-[#B8523A] cursor-pointer shrink-0`}><X className="w-3.5 h-3.5" /></button>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* 3. TODAY'S PLAN */}
                  <div className={`space-y-2 pt-2 border-t ${hairline}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#2C2A27] dark:text-[#E5E1D8]">TODAY&apos;S PLAN</span>
                        {filledTopCount > 0 && (<span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-[#4A6B53]/15 text-[#4A6B53] dark:text-[#8FBE94]">{doneTopCount}/{filledTopCount} ({topProgressPct}%)</span>)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={handleLoadRoutinesToTop} className={`text-[10.5px] font-bold ${txtSub} hover:underline cursor-pointer`}>루틴 불러오기</button>
                        <button type="button" onClick={() => saveDiaryData((p) => ({ ...p, top3: [...(p.top3 || []), { id: `p_${Date.now()}`, text: '', done: false }] }))} className="text-[11px] font-bold text-[#B8523A] flex items-center gap-0.5 cursor-pointer"><Plus className="w-3.5 h-3.5" /> 추가</button>
                      </div>
                    </div>

                    {filledTopCount > 0 && (
                      <div className={`w-full h-1.5 rounded-full ${subtleBg} overflow-hidden`}>
                        <div className="h-full bg-[#4A6B53] transition-all duration-300" style={{ width: `${topProgressPct}%` }} />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      {topItems.map((t, idx) => (
                        <div key={t.id} className="flex items-center gap-2">
                          <button
                            type="button"
                            title="클릭해 상태 순환: ☐ → ○(완료) → △(진행) → →(이월) → ✕(취소)"
                            onClick={() => {
                              const order = ['todo', 'done', 'progress', 'moved', 'cancel'];
                              const cur = t.status || (t.done ? 'done' : 'todo');
                              const nxt = order[(order.indexOf(cur) + 1) % order.length];
                              saveDiaryData((p) => ({
                                ...p,
                                top3: (p.top3 || []).map((x) => (x.id === t.id ? { ...x, status: nxt, done: nxt === 'done' } : x))
                              }));
                            }}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-mono font-black shrink-0 cursor-pointer transition-colors ${
                              (t.status || (t.done ? 'done' : 'todo')) === 'done'
                                ? 'bg-[#4A6B53] border-[#4A6B53] text-white'
                                : t.status === 'progress'
                                ? 'bg-[#D97706]/15 border-[#D97706] text-[#D97706]'
                                : t.status === 'moved'
                                ? 'bg-[#3B526B]/15 border-[#3B526B] text-[#3B526B]'
                                : t.status === 'cancel'
                                ? 'bg-[#B8523A]/15 border-[#B8523A] text-[#B8523A]'
                                : hairline
                            }`}
                          >
                            {(t.status || (t.done ? 'done' : 'todo')) === 'done'
                              ? '○'
                              : t.status === 'progress'
                              ? '△'
                              : t.status === 'moved'
                              ? '→'
                              : t.status === 'cancel'
                              ? '✕'
                              : ''}
                          </button>
                          <input type="text" value={t.text} onChange={(e) => { const val = e.target.value; saveDiaryData((p) => ({ ...p, top3: (p.top3 || []).map((x) => (x.id === t.id ? { ...x, text: val } : x)) })); }} placeholder={`오늘 꼭 실천할 계획 ${idx + 1}`} className={`flex-1 min-w-0 bg-transparent ${bodyTxt} outline-none select-text ${t.done ? 'line-through opacity-50' : ''}`} />
                          {topItems.length > 1 && (<button type="button" onClick={() => saveDiaryData((p) => ({ ...p, top3: (p.top3 || []).filter((x) => x.id !== t.id) }))} className={`${txtSub} hover:text-[#B8523A] cursor-pointer shrink-0`}><X className="w-3.5 h-3.5" /></button>)}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. SCHEDULE */}
                  <div className={`space-y-1.5 pt-2 border-t ${hairline}`}>
                    <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#3B526B] dark:text-[#93B4D4] block">SCHEDULE · 오늘 일정</span>
                    <div className="flex gap-1.5">
                      <select value={dailyEventType} onChange={(e) => setDailyEventType(e.target.value)} className={`px-2 h-7 rounded-lg border ${hairline} bg-transparent text-[11px] font-bold outline-none shrink-0`}>
                        <option value="special">특수</option>
                        <option value="general">일반</option>
                      </select>
                      <input type="text" value={dailyEventInput} onChange={(e) => setDailyEventInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && dailyEventInput.trim()) { addEventToDate(currentDate, dailyEventInput, dailyEventType); setDailyEventInput(''); } }} placeholder="기념일, 예배, 약속 추가..." className={`flex-1 min-w-0 h-7 px-2 border-b ${hairline} bg-transparent ${bodyTxt} outline-none select-text`} />
                      <button type="button" onClick={() => { if (!dailyEventInput.trim()) return; addEventToDate(currentDate, dailyEventInput, dailyEventType); setDailyEventInput(''); }} className="px-2.5 h-7 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[11px] font-bold cursor-pointer shrink-0">추가</button>
                    </div>
                    {dayEvents.length > 0 && (
                      <div className="space-y-1">
                        {dayEvents.map((ev) => {
                          const meta = SCHEDULE_TYPES.find((s) => s.id === ev.type) || SCHEDULE_TYPES[1];
                          return (
                            <div key={ev.id} className="flex items-center justify-between gap-2 py-0.5">
                              <button type="button" onClick={() => toggleEventDoneOnDate(currentDate, ev.id)} className="flex items-center gap-2 min-w-0 text-left cursor-pointer">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${meta.bg}`}>{meta.label}</span>
                                <span className={`${bodyTxt} truncate ${ev.done ? `${txtSub} line-through` : ''}`}>{ev.text}</span>
                              </button>
                              <button type="button" onClick={() => removeEventOnDate(currentDate, ev.id)} className={`${txtSub} hover:text-[#B8523A] cursor-pointer shrink-0`}><X className="w-3.5 h-3.5" /></button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 5. 말씀 한 줄 */}
                  <div className={`pt-2 border-t ${hairline} space-y-1`}>
                    <span className="text-[10.5px] font-mono font-bold tracking-wider uppercase text-[#4A6B53] dark:text-[#8FBE94] block">VERSE &amp; GRACE (요3:16 + 스페이스바)</span>
                    <input type="text" value={diaryData.graceQuote} onChange={(e) => saveDiaryData((p) => ({ ...p, graceQuote: e.target.value }))} onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'graceQuote')} placeholder="마음에 새긴 말씀이나 고백 한 줄..." className={`w-full min-w-0 bg-transparent ${bodyTxt} font-semibold outline-none select-text`} />
                  </div>
                </section>

                {/* 우측 페이지 */}
                <section className={`p-3 sm:p-5 lg:pl-9 flex flex-col gap-3.5 sm:gap-4 lg:overflow-y-auto hide-scrollbar border-t lg:border-t-0 ${hairline}`}>
                  <div className="hidden sm:block space-y-2">
                    <span className={`text-[11px] font-mono font-bold tracking-wider uppercase ${txtSub} block`}>PINNED · 고정 기도 · 감사 · 매일 루틴</span>
                    <div className="flex gap-1.5">
                      <select value={newRecType} onChange={(e) => setNewRecType(e.target.value)} className={`px-2 h-8 rounded-lg border ${hairline} bg-transparent text-[11.5px] font-semibold outline-none shrink-0`}>
                        <option value="prayers">기도</option>
                        <option value="thanks">감사</option>
                        <option value="routines">루틴</option>
                      </select>
                      <input type="text" value={newRecInput} onChange={(e) => setNewRecInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()} placeholder="매일 고정할 기도·감사·루틴 추가..." className={`flex-1 min-w-0 h-8 px-2 border-b ${hairline} bg-transparent ${bodyTxt} outline-none select-text`} />
                      <button type="button" onClick={handleAddRecurringItem} className="px-2.5 h-8 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[11.5px] font-bold cursor-pointer shrink-0">고정</button>
                    </div>
                    <div className="space-y-1 max-h-24 overflow-y-auto hide-scrollbar">
                      {[
                        ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers', _lbl: '기도', _col: 'text-[#4A6B53]' })),
                        ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks', _lbl: '감사', _col: 'text-[#B8523A]' })),
                        ...(recurringData.routines || []).map((x) => ({ ...x, _t: 'routines', _lbl: '루틴', _col: 'text-[#3B526B]' }))
                      ].map((item) => (
                        <div key={item.id} className={`flex items-center justify-between gap-2 ${subTxt}`}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`text-[10.5px] font-bold shrink-0 ${item._col}`}>[{item._lbl}]</span>
                            <span className="truncate">{item.text}</span>
                          </div>
                          <button type="button" onClick={() => handleRemoveRecurringItem(item._t, item.id)} className={`${txtSub} hover:text-[#B8523A] cursor-pointer shrink-0`}><X className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ★ 오늘 날짜 전용 개인기도함 (날짜별 완전 분리) */}
                  <div className={`space-y-2 sm:pt-2 sm:border-t ${hairline}`}>
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#4A6B53] dark:text-[#8FBE94]">
                        PRAYER LOG · 오늘의 기도 ({todayPersonalPrayers.length})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => sendPrayersToCell()}
                          className="px-2 py-0.5 rounded-md bg-[#0D9488]/12 text-[#0D9488] dark:text-[#2DD4BF] text-[10.5px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[#0D9488]/20"
                          title="오늘의 기도제목을 목장 기도 보드로 전송"
                        >
                          <Send className="w-3 h-3" /> 목장 전송
                        </button>
                        <button type="button" onClick={() => setShowCategoryModal(true)} className={`text-[10.5px] font-semibold ${txtSub} hover:text-[#4A6B53] flex items-center gap-0.5 cursor-pointer`}>
                          <Settings2 className="w-3 h-3" /> 분류
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <select value={newPrayerPurpose} onChange={(e) => setNewPrayerPurpose(e.target.value)} className={`px-2 h-8 rounded-lg border ${hairline} bg-transparent text-[11.5px] font-semibold outline-none shrink-0`}>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                      <input type="text" value={newPrayerInput} onChange={(e) => setNewPrayerInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddPersonalPrayer()} placeholder="오늘의 기도제목 입력..." className={`flex-1 min-w-0 h-8 px-2 border-b ${hairline} bg-transparent ${bodyTxt} outline-none select-text`} />
                      <button type="button" onClick={handleAddPersonalPrayer} className="px-2.5 h-8 rounded-lg bg-[#4A6B53] text-white text-[11.5px] font-bold cursor-pointer shrink-0">등록</button>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto hide-scrollbar">
                      {todayPersonalPrayers.length === 0 ? (
                        <p className={`text-[11.5px] py-1 ${txtSub} opacity-65`}>오늘 등록된 기도제목이 없습니다. (고정 기도는 상단 PINNED에 표시)</p>
                      ) : (
                        todayPersonalPrayers.map((pr) => {
                          const isAns = pr.status === 'answered';
                          return (
                            <button key={pr.id} type="button" onClick={() => handleTogglePrayerAnswered(pr.id)} className="w-full py-1 flex items-center gap-2 text-left cursor-pointer">
                              <CheckCircle2 className={`w-4 h-4 shrink-0 ${isAns ? 'text-[#4A6B53]' : `${txtSub} opacity-45`}`} />
                              <span className={`${bodyTxt} truncate ${isAns ? `${txtSub} line-through` : txtMain}`}>{pr.text}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {wordCards.length > 0 && (
                    <div className={`space-y-2 pt-2 border-t ${hairline}`}>
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#3B526B] block">WORD CARDS · 원어 단어카드 ({wordCards.length})</span>
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                        {wordCards.map((card) => (
                          <div key={card.id} onClick={() => setSelectedWordCard(card)} className={`px-3 py-2 rounded-lg border ${hairline} ${subtleBg} shrink-0 min-w-[152px] cursor-pointer hover:border-[#3B526B]`}>
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[#3B526B] font-bold">{card.strongs}</span>
                              <span className={txtSub}>{card.ref}</span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2 mt-0.5">
                              <span className="text-[16px] font-bold">{card.inflected}</span>
                              <span className="text-[12.5px] font-bold text-[#4A6B53]">{card.kor}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <DailyTimeTableWidget
                    currentDate={currentDate}
                    onTotalMinutesChange={setDailyTotalMinutes}
                    isDark={isDark}
                    hairline={hairline}
                    subtleBg={subtleBg}
                    txtSub={txtSub}
                  />

                  <div className={`flex-1 flex flex-col pt-2 border-t ${hairline} space-y-1.5`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-mono font-bold tracking-wider uppercase ${txtSub}`}>FREE NOTE</span>
                      <button type="button" onClick={() => { setViewMode('sketch'); setSketchSubView('canvas'); }} className="text-[11.5px] font-bold text-[#B8523A] flex items-center gap-1 cursor-pointer">
                        <PenTool className="w-3.5 h-3.5" /> 그림일기 화방 →
                      </button>
                    </div>
                    <textarea rows={5} value={diaryData.freeMemo} onChange={(e) => saveDiaryData((p) => ({ ...p, freeMemo: e.target.value }))} onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'freeMemo')} placeholder="오늘의 생각과 묵상을 자유롭게 기록하세요 ('창1:1' + 스페이스바 말씀 호출)" className={`flex-1 w-full min-w-0 bg-transparent ${bodyTxt} outline-none resize-none select-text`} />
                  </div>
                </section>
              </div>
            )}

            {/* =========================================================== */}
            {/* VIEW D: Pinvale 스타일 코르크 핀보드 (긴급 기도 · 이슈 · 특이사항 포스트잇) */}
            {/* =========================================================== */}
            {viewMode === 'pinboard' && (
              <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                {/* 상단 Pinvale 일력 헤더 + 필터 바 */}
                <div className={`px-3 sm:px-5 py-2.5 border-b ${hairline} ${barBg} flex flex-wrap items-center justify-between gap-2 shrink-0`}>
                  <div className="flex items-center gap-2.5">
                    {/* Pinvale 미니 일력 뱃지 */}
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#23262F] border border-black/10 dark:border-white/15 shadow-xs flex flex-col items-center justify-center leading-none shrink-0">
                      <span className="text-[8.5px] font-mono font-bold text-[#B8523A] uppercase">{dateInfo.monthEn.slice(0, 3)}</span>
                      <span className="text-[16px] font-black text-[#1F242D] dark:text-white mt-0.5">{dateInfo.day}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 style={{ fontFamily: "'Georgia', serif" }} className="text-[16px] sm:text-[18px] font-black tracking-tight">Pinboard</h2>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#B8523A]/12 text-[#B8523A] text-[10px] font-mono font-black">
                          {pinNotes.filter((n) => !n.done).length}
                        </span>
                      </div>
                      <p className={`text-[10.5px] ${txtSub}`}>긴급 기도 · 이슈 · 알아야 할 것 · 특이사항 포스트잇</p>
                    </div>
                  </div>

                  {/* 카테고리 필터 칩 */}
                  <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                    {[
                      { id: 'all', label: '전체' },
                      { id: 'pinned', label: '상단고정' },
                      ...PIN_CATEGORIES.map((c) => ({ id: c.id, label: c.label })),
                      { id: 'done', label: '완료됨' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPinFilter(f.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          pinFilter === f.id
                            ? 'bg-[#2C2A27] text-white dark:bg-[#F4F3EF] dark:text-[#15161A]'
                            : `${subtleBg} ${txtSub}`
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 본문: 코르크보드 + 포스트잇 입력창 + 찢어진 메모 그리드 */}
                <div
                  className="flex-1 overflow-y-auto p-3 sm:p-5 pb-[calc(3.5rem+env(safe-area-inset-bottom))] space-y-4 hide-scrollbar"
                  style={{
                    backgroundColor: isDark ? '#2B2118' : '#C89E72',
                    backgroundImage: isDark
                      ? 'radial-gradient(rgba(255,215,170,0.09) 1px, transparent 1px), radial-gradient(rgba(0,0,0,0.28) 1.2px, transparent 1.2px)'
                      : 'radial-gradient(rgba(96,58,24,0.16) 1px, transparent 1px), radial-gradient(rgba(255,244,224,0.22) 1.2px, transparent 1.2px)',
                    backgroundSize: '14px 14px, 21px 21px',
                    backgroundPosition: '0 0, 7px 7px',
                    boxShadow: 'inset 0 0 40px rgba(45,25,8,0.28)'
                  }}
                >
                  {/* 새 포스트잇 빠른 부착 카드 */}
                  <form
                    onSubmit={handleAddPinNote}
                    className={`p-3 sm:p-3.5 rounded-2xl border shadow-md space-y-2.5 backdrop-blur-md ${
                      isDark ? 'bg-[#181A20]/95 border-white/12' : 'bg-[#FFFDF8]/95 border-[#D8C5A8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1 flex-wrap">
                        {PIN_CATEGORIES.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setPinDraft((p) => ({ ...p, category: cat.id }))}
                            style={
                              pinDraft.category === cat.id
                                ? { backgroundColor: cat.pinColor, color: '#FFFFFF' }
                                : { backgroundColor: cat.badgeBg, color: cat.badgeInk }
                            }
                            className="px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-transform active:scale-95"
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      {/* 포스트잇 종이 색상 선택 */}
                      <div className="flex items-center gap-1.5">
                        {PIN_NOTE_COLORS.map((col) => (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => setPinDraft((p) => ({ ...p, colorId: col.id }))}
                            style={{ backgroundColor: col.bg, borderColor: col.border }}
                            className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                              pinDraft.colorId === col.id ? 'scale-125 ring-2 ring-[#B8523A] ring-offset-1' : 'opacity-80'
                            }`}
                            title={col.label}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={pinDraft.title}
                        onChange={(e) => setPinDraft((p) => ({ ...p, title: e.target.value }))}
                        placeholder="포스트잇 제목 (예: 이번 주 긴급 중보기도 / 꼭 확인할 일정)"
                        className={`sm:col-span-5 h-9 px-3 rounded-xl border ${hairline} ${subtleBg} text-[12.5px] font-bold outline-none select-text`}
                      />
                      <input
                        type="text"
                        value={pinDraft.content}
                        onChange={(e) => setPinDraft((p) => ({ ...p, content: e.target.value }))}
                        placeholder="세부 내용이나 특이사항을 적어 압정으로 꽂아두세요..."
                        className={`sm:col-span-5 h-9 px-3 rounded-xl border ${hairline} ${subtleBg} text-[12.5px] outline-none select-text`}
                      />
                      <button
                        type="submit"
                        className="sm:col-span-2 h-9 px-3 rounded-xl bg-[#B8523A] hover:bg-[#9E422C] text-white text-[12px] font-black flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                      >
                        <Pin className="w-3.5 h-3.5" /> 꽂기
                      </button>
                    </div>
                  </form>

                  {/* 코르크보드 위 찢어진 포스트잇 그리드 */}
                  {(() => {
                    const filteredPins = [...pinNotes]
                      .filter((n) => {
                        if (pinFilter === 'done') return n.done;
                        if (n.done) return false;
                        if (pinFilter === 'pinned') return n.pinned;
                        if (pinFilter === 'all') return true;
                        return n.category === pinFilter;
                      })
                      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

                    if (filteredPins.length === 0) {
                      return (
                        <div className="py-12 px-4 rounded-2xl border-2 border-dashed border-white/40 bg-black/15 text-center text-white space-y-1">
                          <StickyNote className="w-7 h-7 mx-auto opacity-80" />
                          <p className="text-[13.5px] font-bold">해당 조건의 포스트잇이 없습니다</p>
                          <p className="text-[11.5px] opacity-80">위 입력창에서 긴급 기도나 특이사항을 꽂아두세요.</p>
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-2">
                        {filteredPins.map((note) => {
                          const col = PIN_NOTE_COLORS.find((c) => c.id === note.colorId) || PIN_NOTE_COLORS[0];
                          const cat = PIN_CATEGORIES.find((c) => c.id === note.category) || PIN_CATEGORIES[0];
                          const tearClip = buildTearPolygon(note.seed || 101);
                          return (
                            <div
                              key={note.id}
                              style={{ transform: `rotate(${note.tilt || 0}deg)` }}
                              className="relative pt-2.5 transition-transform duration-200 hover:rotate-0 hover:-translate-y-0.5"
                            >
                              {/* 3D 상단 압정 */}
                              <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 z-20">
                                <PinvalePushPin color={cat.pinColor} />
                              </div>

                              {/* 찢어진 하단 종이 포스트잇 본체 */}
                              <div
                                style={{
                                  backgroundColor: col.bg,
                                  color: col.ink,
                                  clipPath: tearClip,
                                  boxShadow: '0 8px 18px rgba(32,18,6,0.28)'
                                }}
                                className={`px-4 pt-5 pb-6 min-h-[168px] flex flex-col justify-between gap-2.5 border-t border-white/60 ${
                                  note.done ? 'opacity-65' : ''
                                }`}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span
                                      style={{ backgroundColor: cat.badgeBg, color: cat.badgeInk }}
                                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold"
                                    >
                                      {cat.label}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold opacity-60">{note.date}</span>
                                  </div>

                                  <h3
                                    style={{ fontFamily: "'KyoboHandwriting', 'MaruBuri', sans-serif" }}
                                    className={`text-[18px] font-bold leading-snug break-keep ${note.done ? 'line-through' : ''}`}
                                  >
                                    {note.title}
                                  </h3>

                                  {note.content && (
                                    <p
                                      style={{ fontFamily: "'MaruBuri', sans-serif" }}
                                      className={`text-[12.5px] leading-relaxed whitespace-pre-wrap break-keep opacity-90 ${note.done ? 'line-through' : ''}`}
                                    >
                                      {note.content}
                                    </p>
                                  )}
                                </div>

                                <div className="pt-2 border-t border-black/10 flex items-center justify-between gap-1">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => persistPinNotes((prev) => prev.map((x) => (x.id === note.id ? { ...x, done: !x.done } : x)))}
                                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer ${
                                        note.done ? 'bg-[#15803D] text-white' : 'bg-black/8 hover:bg-black/15'
                                      }`}
                                    >
                                      {note.done ? '완료됨' : '체크'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => persistPinNotes((prev) => prev.map((x) => (x.id === note.id ? { ...x, pinned: !x.pinned } : x)))}
                                      className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold cursor-pointer ${
                                        note.pinned ? 'bg-[#B8523A] text-white' : 'bg-black/8 hover:bg-black/15'
                                      }`}
                                      title="데일리 상단 고정"
                                    >
                                      고정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const payload = `[${cat.label}] ${note.title}${note.content ? ` - ${note.content}` : ''}`;
                                        sendPrayersToCell([payload]);
                                      }}
                                      className="px-1.5 py-0.5 rounded-md bg-[#2563EB]/15 text-[#1D4ED8] text-[10.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer hover:bg-[#2563EB]/25"
                                      title="이 포스트잇을 목장 기도 보드로 전송"
                                    >
                                      <Send className="w-2.5 h-2.5" /> 목장
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const cIdx = PIN_NOTE_COLORS.findIndex((c) => c.id === note.colorId);
                                        const nextCol = PIN_NOTE_COLORS[(cIdx + 1) % PIN_NOTE_COLORS.length].id;
                                        persistPinNotes((prev) => prev.map((x) => (x.id === note.id ? { ...x, colorId: nextCol } : x)));
                                      }}
                                      className="p-1 rounded hover:bg-black/10 cursor-pointer"
                                      title="종이 색상 변경"
                                    >
                                      <Palette className="w-3.5 h-3.5 opacity-70" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => persistPinNotes((prev) => prev.filter((x) => x.id !== note.id))}
                                      className="p-1 rounded text-rose-700 hover:bg-rose-500/15 cursor-pointer"
                                      title="삭제"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

            {/* VIEW C-1: 3D 양면 책장 넘김 */}
            {viewMode === 'sketch' && sketchSubView === 'shelf' && (
              <div className="flex-1 flex flex-col justify-between p-3 sm:p-6 text-white overflow-hidden select-none">
                <div className="text-center space-y-0.5 pt-1">
                  <span className="text-[10px] font-mono tracking-[0.22em] text-amber-300/80 uppercase block">PAPER SKETCHBOOK · REAL PAGE TURN</span>
                  <h2 style={{ fontFamily: "'Georgia', serif" }} className="text-[19px] sm:text-[24px] font-bold tracking-tight">
                    {formatKoreanDateHeader(shelfFocusDate).year}년 {formatKoreanDateHeader(shelfFocusDate).monthNum}월 그림일기
                  </h2>
                </div>

                <div
                  onPointerDown={(e) => { if (e.pointerType === 'touch') return; startBookGesture(e.clientX, e.clientY, e.currentTarget); e.currentTarget.setPointerCapture?.(e.pointerId); }}
                  onPointerMove={(e) => { if (e.pointerType === 'touch') return; moveBookGesture(e.clientX); }}
                  onPointerUp={(e) => { if (e.pointerType === 'touch') return; e.currentTarget.releasePointerCapture?.(e.pointerId); endBookGesture(e.clientX); }}
                  onPointerCancel={(e) => { if (e.pointerType === 'touch') return; endBookGesture(e.clientX); }}
                  onTouchStart={(e) => { if (e.touches.length !== 1) return; startBookGesture(e.touches[0].clientX, e.touches[0].clientY, e.currentTarget); }}
                  onTouchMove={(e) => { if (e.touches.length !== 1) return; moveBookGesture(e.touches[0].clientX); }}
                  onTouchEnd={(e) => { const t = e.changedTouches?.[0]; if (t) endBookGesture(t.clientX); }}
                  className="flex-1 flex items-center justify-center paper-book-stage touch-none cursor-grab active:cursor-grabbing px-2"
                >
                  <div className="relative w-full max-w-[740px] aspect-[1.46/1] max-h-[450px]">
                    {[3, 2, 1].map((layer) => (
                      <React.Fragment key={layer}>
                        <div style={{ transform: `translateX(${-layer * 6}px) scaleY(${1 - layer * 0.018})`, opacity: 0.72 - layer * 0.14 }} className="absolute inset-y-0 left-0 w-1/2 rounded-l-xl bg-[#EAE5DA] border border-black/15 pointer-events-none" />
                        <div style={{ transform: `translateX(${layer * 6}px) scaleY(${1 - layer * 0.018})`, opacity: 0.72 - layer * 0.14 }} className="absolute inset-y-0 right-0 w-1/2 rounded-r-xl bg-[#EAE5DA] border border-black/15 pointer-events-none" />
                      </React.Fragment>
                    ))}
                    <div style={paperInlineStyle} onClick={() => { if (bookDragRef.current.moved) return; triggerBookPageTurn(1); }} className={`absolute inset-y-0 left-0 w-1/2 rounded-l-xl border-y border-l ${hairline} ${txtMain} shadow-xl overflow-hidden`}>
                      {renderBookFaceContent(bookFlipProgress > 0 ? bookSpread.prev2 : bookSpread.prev, 'left')}
                      <div className="absolute inset-y-0 right-0 w-8 pointer-events-none" style={{ background: 'linear-gradient(to left, rgba(0,0,0,0.18), transparent)' }} />
                    </div>
                    <div style={paperInlineStyle} onClick={() => { if (bookDragRef.current.moved) return; setCurrentDate(shelfFocusDate); setSketchSubView('canvas'); }} className={`absolute inset-y-0 right-0 w-1/2 rounded-r-xl border-y border-r ${hairline} ${txtMain} shadow-xl overflow-hidden`}>
                      {renderBookFaceContent(bookFlipProgress < 0 ? bookSpread.next : bookSpread.curr, 'right')}
                      <div className="absolute inset-y-0 left-0 w-8 pointer-events-none" style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.18), transparent)' }} />
                    </div>
                    {bookFlipProgress < 0 && (
                      <div style={{ transformOrigin: 'left center', transform: `rotateY(${bookFlipProgress * 180}deg)`, transition: isBookFlipping ? 'none' : 'transform 320ms cubic-bezier(0.25, 0.8, 0.25, 1)' }} className="paper-leaf-3d absolute inset-y-0 left-1/2 w-1/2 z-30 pointer-events-none">
                        <div style={paperInlineStyle} className={`leaf-face absolute inset-0 rounded-r-xl border ${hairline} ${txtMain} overflow-hidden shadow-2xl`}>{renderBookFaceContent(bookSpread.curr, 'right')}</div>
                        <div style={paperInlineStyle} className={`leaf-face-back absolute inset-0 rounded-l-xl border ${hairline} ${txtMain} overflow-hidden shadow-2xl`}>{renderBookFaceContent(bookSpread.curr, 'left')}</div>
                      </div>
                    )}
                    {bookFlipProgress > 0 && (
                      <div style={{ transformOrigin: 'right center', transform: `rotateY(${bookFlipProgress * 180}deg)`, transition: isBookFlipping ? 'none' : 'transform 320ms cubic-bezier(0.25, 0.8, 0.25, 1)' }} className="paper-leaf-3d absolute inset-y-0 left-0 w-1/2 z-30 pointer-events-none">
                        <div style={paperInlineStyle} className={`leaf-face absolute inset-0 rounded-l-xl border ${hairline} ${txtMain} overflow-hidden shadow-2xl`}>{renderBookFaceContent(bookSpread.prev, 'left')}</div>
                        <div style={paperInlineStyle} className={`leaf-face-back absolute inset-0 rounded-r-xl border ${hairline} ${txtMain} overflow-hidden shadow-2xl`}>{renderBookFaceContent(bookSpread.prev, 'right')}</div>
                      </div>
                    )}
                    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-black/25 z-40 pointer-events-none" />
                  </div>
                </div>

                <div className="pb-[env(safe-area-inset-bottom)] flex flex-col items-center gap-2">
                  <span className="text-[11px] text-white/60">손가락으로 책장을 넘기듯 좌우로 스르릇 밀어보세요</span>
                  <div className="flex items-center gap-2.5">
                    <button type="button" onClick={() => triggerBookPageTurn(1)} className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronLeft className="w-5 h-5" /></button>
                    <button type="button" onClick={() => { setCurrentDate(shelfFocusDate); setSketchSubView('canvas'); }} className="px-5 h-10 rounded-full bg-white text-[#1C1917] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer shadow-lg hover:bg-amber-50">
                      <PenTool className="w-4 h-4" /><span>{formatKoreanDateHeader(shelfFocusDate).monthNum}월 {formatKoreanDateHeader(shelfFocusDate).day}일 펼치기</span>
                    </button>
                    <button type="button" onClick={() => triggerBookPageTurn(-1)} className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 flex items-center justify-center cursor-pointer"><ChevronRight className="w-5 h-5" /></button>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW C-2: 그림일기 화방 */}
            {viewMode === 'sketch' && sketchSubView === 'canvas' && (
              <div className="flex-1 flex flex-col relative overflow-hidden">
                <div className={`px-3 sm:px-5 py-2 border-b ${hairline} ${barBg} flex items-center justify-between gap-2 z-20`}>
                  <button type="button" onClick={() => { setShelfFocusDate(currentDate); setSketchSubView('shelf'); }} className={`px-2.5 py-1 rounded-lg border ${hairline} ${subtleBg} text-[11.5px] font-bold flex items-center gap-0.5 cursor-pointer shrink-0`}>
                    <ChevronLeft className="w-3.5 h-3.5" /> 책장
                  </button>
                  <div className={`flex items-center p-0.5 rounded-full border ${hairline} ${subtleBg} overflow-x-auto hide-scrollbar`}>
                    {PAPER_STYLES.map((ps) => (
                      <button key={ps.id} type="button" onClick={() => handleSelectPaperStyle(ps.id)} className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${paperStyle === ps.id ? 'bg-white dark:bg-[#2A2D36] text-[#2C2A27] dark:text-white shadow-2xs' : txtSub}`}>{ps.label}</button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => handleShareDiaryToGtcGram(sketchCanvasRef.current?.toDataURL('image/png') || null)} className="h-8 px-2.5 rounded-full bg-[#B8523A] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shadow-xs"><Share2 className="w-3 h-3" /><span className="hidden sm:inline">GRAM</span></button>
                    <button type="button" onClick={handleExportSketchPng} className="w-8 h-8 rounded-full bg-[#2C2A27] dark:bg-white text-white dark:text-[#15161A] flex items-center justify-center cursor-pointer shadow-xs" title="엽서 PNG 저장"><Download className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <div className="px-4 sm:px-6 pt-1.5 pb-0.5 z-10">
                  <input type="text" value={sketchTitle} onChange={(e) => { setSketchTitle(e.target.value); saveSketchMeta(e.target.value, sketchCaption); }} placeholder={`${dateInfo.monthNum}월 ${dateInfo.day}일 그림일기 제목...`} style={{ fontFamily: "'Georgia', serif" }} className="w-full bg-transparent text-[15px] sm:text-[17px] font-bold outline-none select-text" />
                </div>
                <div className="flex-1 min-h-0 relative overflow-hidden touch-none flex items-center justify-center p-1 sm:p-2">
                  <div className="relative h-full max-w-full aspect-[4/3] flex items-center justify-center">
                    <canvas ref={sketchCanvasRef} width={1440} height={1080} onPointerDown={handleSketchPointerDown} onPointerMove={handleSketchPointerMove} onPointerUp={handleSketchPointerUp} onPointerCancel={handleSketchPointerUp} className="w-full h-full cursor-crosshair touch-none" />
                  </div>
                </div>
                <div className={`px-4 sm:px-6 py-1 border-t ${hairline} z-20`}>
                  <input type="text" value={sketchCaption} onChange={(e) => { setSketchCaption(e.target.value); saveSketchMeta(sketchTitle, e.target.value); }} placeholder="오늘 그린 장면에 대한 한 줄 기록..." className="w-full bg-transparent text-[12px] outline-none select-text" />
                </div>
                <div className="shrink-0 px-2 pb-[calc(0.4rem+env(safe-area-inset-bottom))] pt-1">
                  {renderProBrushStudio({
                    undoCount: sketchUndoStack.length, redoCount: sketchRedoStack.length,
                    onUndo: handleUndoSketch, onRedo: handleRedoSketch, onClear: handleClearSketch,
                    onManualSave: () => commitCanvasToStorage(sketchCanvasRef.current, `thanks_book_sketch_${currentDate}`, `sketch_${currentDate}`, true)
                  })}
                </div>
              </div>
            )}

            {/* ★ 데일리·화방 다중 콜라주 사진 & 커스텀 스티커 레이어 (직접 드래그 크기 조절 · 360° 회전 핸들 · 좌우 반전 · IndexedDB 영구 고정) */}
            {(viewMode === 'daily' || (viewMode === 'sketch' && sketchSubView === 'canvas')) &&
              placedStickers.map((stk) => {
                const isSel = selectedStickerId === stk.id;
                const frameId = stk.frame || (stk.kind === 'photo' ? 'polaroid' : 'none');
                return (
                  <div
                    key={stk.id}
                    data-sticker-item="1"
                    style={{ left: `${stk.x}%`, top: `${stk.y}%`, width: stk.size, transform: `translate(-50%, -50%) rotate(${stk.rot || 0}deg)` }}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedStickerId(stk.id);
                      setDraggingSticker({
                        id: stk.id,
                        mode: 'move',
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: stk.x,
                        origY: stk.y
                      });
                    }}
                    className={`absolute z-30 touch-none cursor-grab active:cursor-grabbing ${isSel ? 'ring-2 ring-[#3B526B] rounded-md' : ''}`}
                  >
                    <div className={renderStickerFrameClass(frameId)}>
                      <img
                        src={stk.src}
                        alt=""
                        draggable={false}
                        style={{ transform: stk.flipX ? 'scaleX(-1)' : undefined }}
                        className={`w-full pointer-events-none ${frameId === 'circle' ? 'aspect-square object-cover rounded-full' : 'h-auto drop-shadow-sm'}`}
                      />
                      {frameId === 'polaroid' && (
                        <div className="mt-1 text-center text-[10px] font-bold text-[#3F3A34] truncate">{currentDate}</div>
                      )}
                    </div>
                    {isSel && (
                      <>
                        {/* 상단 회전 핸들 (직접 잡고 360° 회전) */}
                        <div
                          onTouchStart={(e) => e.stopPropagation()}
                          onTouchMove={(e) => e.stopPropagation()}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
                            const cx = parentRect.left + parentRect.width / 2;
                            const cy = parentRect.top + parentRect.height / 2;
                            const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
                            setDraggingSticker({ id: stk.id, mode: 'rotate', centerX: cx, centerY: cy, startAngle, origRot: stk.rot || 0 });
                          }}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center cursor-grab active:cursor-grabbing z-40 touch-none"
                          title="잡고 돌려서 360° 회전"
                        >
                          <span className="w-7 h-7 rounded-full bg-[#B8523A] text-white shadow-lg flex items-center justify-center ring-2 ring-white">
                            <RotateCw className="w-3.5 h-3.5" />
                          </span>
                          <span className="w-0.5 h-2 bg-[#B8523A]" />
                        </div>

                        {/* 우측 하단 크기 조절 핸들 (직접 잡고 확대/축소) */}
                        <div
                          onTouchStart={(e) => e.stopPropagation()}
                          onTouchMove={(e) => e.stopPropagation()}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
                            const cx = parentRect.left + parentRect.width / 2;
                            const cy = parentRect.top + parentRect.height / 2;
                            const startDist = Math.hypot(e.clientX - cx, e.clientY - cy);
                            setDraggingSticker({ id: stk.id, mode: 'resize', centerX: cx, centerY: cy, startDist, origSize: stk.size || 96 });
                          }}
                          className="absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-[#3B526B] text-white shadow-lg flex items-center justify-center ring-2 ring-white cursor-nwse-resize z-40 touch-none"
                          title="잡고 드래그해서 크기 조절"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </div>

                        {/* 하단 컴팩트 액션 바 */}
                        <div
                          onTouchStart={(e) => e.stopPropagation()}
                          onTouchMove={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute -bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full bg-[#2C2A27] text-white shadow-xl whitespace-nowrap z-40"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const idx = PHOTO_FRAMES.findIndex((f) => f.id === frameId);
                              updatePlacedSticker(stk.id, { frame: PHOTO_FRAMES[(idx + 1) % PHOTO_FRAMES.length].id });
                            }}
                            className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold cursor-pointer"
                          >
                            {PHOTO_FRAMES.find((f) => f.id === frameId)?.label || '프레임'}
                          </button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.max(48, (stk.size || 96) - 16) })} className="p-0.5 cursor-pointer" title="축소"><ZoomOut className="w-3 h-3" /></button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.min(340, (stk.size || 96) + 16) })} className="p-0.5 cursor-pointer" title="확대"><ZoomIn className="w-3 h-3" /></button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { rot: ((stk.rot || 0) + 15) % 360 })} className="px-1 text-[9.5px] font-mono cursor-pointer" title="15° 회전">{stk.rot || 0}°</button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { flipX: !stk.flipX })} className="p-0.5 cursor-pointer" title="좌우 반전"><FlipHorizontal2 className="w-3 h-3" /></button>
                          <button type="button" onClick={() => removePlacedSticker(stk.id)} className="p-0.5 text-rose-400 cursor-pointer" title="삭제"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>

          {/* 우측 끝 모서리 JAN~DEC 세로 인덱스 탭 */}
          {viewMode !== 'sketch' && viewMode !== 'pinboard' && (
            <aside className="sticky top-0 flex flex-col shrink-0 w-[21px] sm:w-[27px] h-[calc(100dvh-104px)] lg:h-full z-20 py-0.5" aria-label="월별 인덱스 탭">
              {MONTH_ABBRS.map((abbr, i) => {
                const mNum = i + 1;
                const isCurrM = dateInfo.monthNum === mNum;
                const tabColor = activeTabTheme.colors[i];
                const isDarkThemeTab = tabThemeId === 'mono' || tabThemeId === 'dark';
                return (
                  <button
                    key={abbr}
                    type="button"
                    onClick={() => handleJumpMonth(mNum)}
                    style={{
                      backgroundColor: isCurrM ? paperInlineStyle.backgroundColor || (isDark ? '#17181C' : '#FAF8F2') : tabColor,
                      color: isCurrM ? (isDark ? '#F4F3EF' : '#2C2A27') : activeTabTheme.text
                    }}
                    className={`flex-1 min-h-[24px] rounded-r-[5px] flex items-center justify-center cursor-pointer transition-all border-y border-r ${
                      isCurrM ? `${hairline} -ml-[1px] z-10 font-black shadow-[2px_1px_4px_rgba(0,0,0,0.08)]` : isDarkThemeTab ? 'border-white/10 opacity-95 hover:opacity-100' : 'border-black/10 opacity-95 hover:opacity-100'
                    }`}
                  >
                    <span style={{ writingMode: 'vertical-rl' }} className="text-[8.5px] sm:text-[9.5px] font-mono font-bold tracking-[0.06em] leading-none">{abbr}</span>
                  </button>
                );
              })}
            </aside>
          )}
        </div>
      </div>

      {/* 월간 감사 리포트 모달 */}
      {showStatsModal && (
        <div onClick={() => setShowStatsModal(false)} className="fixed inset-0 z-[170] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${barBg} ${txtMain} p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${hairline}`}>
              <div>
                <span className="text-[10.5px] font-mono font-bold text-[#4A6B53] block">{dateInfo.year}.{dateInfo.month} MONTHLY REPORT</span>
                <h3 className="text-[16px] font-bold">이달의 감사 &amp; 기록 리포트</h3>
              </div>
              <button type="button" onClick={() => setShowStatsModal(false)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className={`p-3 rounded-xl border ${hairline} ${subtleBg}`}><span className="text-[20px] font-mono font-black text-[#B8523A] block">{monthlyStats.thanksDays}일</span><span className={`text-[11px] font-semibold ${txtSub}`}>감사 기록</span></div>
              <div className={`p-3 rounded-xl border ${hairline} ${subtleBg}`}><span className="text-[20px] font-mono font-black text-[#4A6B53] block">{monthlyStats.maxStreak}일</span><span className={`text-[11px] font-semibold ${txtSub}`}>최장 연속</span></div>
              <div className={`p-3 rounded-xl border ${hairline} ${subtleBg}`}><span className="text-[20px] font-mono font-black text-[#3B526B] block">{monthlyStats.visualDays}편</span><span className={`text-[11px] font-semibold ${txtSub}`}>사진·그림</span></div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px] font-bold"><span>이달의 감사 달성률</span><span className="text-[#4A6B53] font-mono">{monthlyStats.rate}%</span></div>
              <div className={`w-full h-2.5 rounded-full ${subtleBg} overflow-hidden`}><div className="h-full bg-[#4A6B53] transition-all duration-500" style={{ width: `${monthlyStats.rate}%` }} /></div>
            </div>
            <div className={`p-3 rounded-xl border ${hairline} ${subtleBg} flex items-center justify-between text-[12.5px]`}>
              <span className={txtSub}>이달의 대표 마음 상태</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#B8523A] text-white font-bold text-[11.5px]">{monthlyStats.topMood}</span>
            </div>
          </div>
        </div>
      )}

      {/* 한 칸 다꾸 확장 팝업 */}
      {popupDayData && (
        <div onClick={() => setDayPopupYmd(null)} className="fixed inset-0 z-[155] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${hairline} ${barBg} ${txtMain} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 max-h-[92dvh] flex flex-col shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2 border-b ${hairline}`}>
              <div>
                <span className="text-[11px] font-mono font-bold text-[#B8523A] block">{popupDayData.ymd} ({popupDayData.header.dowKo}요일)</span>
                <h3 className="text-[15.5px] font-bold">한 칸 다꾸 &amp; 일정</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => popupPhotoInputRef.current?.click()} className={`px-2.5 py-1 rounded-lg border ${hairline} ${subtleBg} text-[11px] font-semibold flex items-center gap-1 cursor-pointer`}><Camera className="w-3.5 h-3.5" /> 사진</button>
                <button type="button" onClick={() => setDayPopupYmd(null)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 hide-scrollbar">
              <div className="space-y-2">
                <div style={paperInlineStyle} className={`w-full aspect-[4/3] rounded-2xl border ${hairline} overflow-hidden relative touch-none shadow-inner`}>
                  <canvas ref={miniCanvasRef} width={720} height={540} onPointerDown={handleMiniPointerDown} onPointerMove={handleMiniPointerMove} onPointerUp={handleMiniPointerUp} onPointerCancel={handleMiniPointerUp} className="w-full h-full cursor-crosshair touch-none" />
                </div>
                {renderProBrushStudio({
                  compact: true, undoCount: miniUndoStack.length, redoCount: miniRedoStack.length,
                  onUndo: handleUndoMini, onRedo: handleRedoMini, onClear: handleClearMini,
                  onManualSave: () => commitCanvasToStorage(miniCanvasRef.current, `thanks_book_sketch_${dayPopupYmd}`, `sketch_${dayPopupYmd}`, true)
                })}
                <input type="text" value={popupCaptionDraft} onChange={(e) => { setPopupCaptionDraft(e.target.value); saveSketchMeta(e.target.value, popupDayData.sketchCaption, popupDayData.ymd); if (popupDayData.ymd === currentDate) setSketchTitle(e.target.value); }} placeholder="이 한 칸의 제목이나 한 줄 일기..." className={`w-full h-8 px-2.5 rounded-lg border ${hairline} ${subtleBg} text-[12.5px] font-semibold outline-none select-text`} />
              </div>

              {popupDayData.photo && (<img src={popupDayData.photo} alt="" className="w-full h-32 object-cover rounded-xl border border-black/10" />)}

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#3B526B] flex items-center gap-1"><Star className="w-3.5 h-3.5" /> 특수·일반 일정 ({popupDayData.events.length})</span>
                <div className="flex gap-1.5">
                  <select value={popupEventType} onChange={(e) => setPopupEventType(e.target.value)} className={`px-2 h-8 rounded-lg border ${hairline} ${subtleBg} text-[11px] font-bold outline-none shrink-0`}><option value="special">특수</option><option value="general">일반</option></select>
                  <input type="text" value={popupEventInput} onChange={(e) => setPopupEventInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && popupEventInput.trim()) { addEventToDate(popupDayData.ymd, popupEventInput, popupEventType); setPopupEventInput(''); } }} placeholder="일정 추가..." className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg border ${hairline} ${subtleBg} text-[12.5px] outline-none select-text`} />
                  <button type="button" onClick={() => { if (!popupEventInput.trim()) return; addEventToDate(popupDayData.ymd, popupEventInput, popupEventType); setPopupEventInput(''); }} className="px-2.5 h-8 rounded-lg bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[11px] font-bold cursor-pointer shrink-0">추가</button>
                </div>
                {popupDayData.events.map((ev) => {
                  const meta = SCHEDULE_TYPES.find((s) => s.id === ev.type) || SCHEDULE_TYPES[1];
                  return (
                    <div key={ev.id} className={`p-2 rounded-lg border ${hairline} ${subtleBg} flex items-center justify-between gap-2 text-[12.5px]`}>
                      <button type="button" onClick={() => toggleEventDoneOnDate(popupDayData.ymd, ev.id)} className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${meta.bg}`}>{meta.label}</span>
                        <span className={`truncate ${ev.done ? 'line-through opacity-55' : ''}`}>{ev.text}</span>
                      </button>
                      <button type="button" onClick={() => removeEventOnDate(popupDayData.ymd, ev.id)} className="text-[#B8523A] p-0.5 cursor-pointer shrink-0"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#B8523A] block">감사 기록 ({popupDayData.thanks.length})</span>
                <div className="flex gap-1.5">
                  <input type="text" value={popupThanksInput} onChange={(e) => setPopupThanksInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && popupThanksInput.trim()) { handleQuickAddThanksOnDate(popupDayData.ymd, popupThanksInput); setPopupThanksInput(''); } }} placeholder="감사 한 줄 바로 추가..." className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg border ${hairline} ${subtleBg} text-[12.5px] outline-none select-text`} />
                  <button type="button" onClick={() => { if (!popupThanksInput.trim()) return; handleQuickAddThanksOnDate(popupDayData.ymd, popupThanksInput); setPopupThanksInput(''); }} className="px-2.5 h-8 rounded-lg bg-[#B8523A] text-white text-[11px] font-bold cursor-pointer shrink-0">기록</button>
                </div>
                {popupDayData.thanks.map((t, i) => (<p key={i} className={`text-[12.5px] px-2.5 py-1.5 rounded-lg ${subtleBg}`}>• {t}</p>))}
              </div>
            </div>

            <div className={`pt-2.5 border-t ${hairline} grid grid-cols-2 gap-2 shrink-0`}>
              <button type="button" onClick={() => { const target = popupDayData.ymd; setDayPopupYmd(null); setCurrentDate(target); setViewMode('daily'); }} className="py-2.5 rounded-xl bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"><BookOpen className="w-4 h-4" /> 데일리 열기</button>
              <button type="button" onClick={() => { const target = popupDayData.ymd; setDayPopupYmd(null); setCurrentDate(target); setViewMode('sketch'); setSketchSubView('canvas'); }} className="py-2.5 rounded-xl bg-[#B8523A] text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"><PenTool className="w-4 h-4" /> 큰 화방 열기</button>
            </div>
          </div>
        </div>
      )}

      {/* 커스텀 분류 관리 모달 */}
      {showCategoryModal && (
        <div onClick={() => setShowCategoryModal(false)} className="fixed inset-0 z-[170] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${barBg} ${txtMain} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 max-h-[82dvh] flex flex-col shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2 border-b ${hairline}`}>
              <span className="text-[14px] font-bold flex items-center gap-1.5"><Settings2 className="w-4 h-4 text-[#B8523A]" /> 감사·기도 분류 관리</span>
              <button type="button" onClick={() => setShowCategoryModal(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input type="text" value={newCatLabel} onChange={(e) => setNewCatLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()} placeholder="새 분류 이름 (예: 사역, 재정, 자녀)..." className={`flex-1 min-w-0 h-9 px-3 rounded-xl text-[13px] border ${hairline} ${subtleBg} outline-none select-text`} />
                <button type="button" onClick={handleAddCategory} className="px-3.5 h-9 rounded-xl bg-[#B8523A] text-white text-[12px] font-bold cursor-pointer shrink-0">추가</button>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-[10.5px] font-semibold ${txtSub}`}>색상:</span>
                {CATEGORY_COLOR_PRESETS.map((hex) => (<button key={hex} type="button" onClick={() => setNewCatColor(hex)} style={{ backgroundColor: hex }} className={`w-5 h-5 rounded-full cursor-pointer ${newCatColor === hex ? 'ring-2 ring-offset-1 ring-[#B8523A] scale-110' : 'opacity-75'}`} />))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 hide-scrollbar pt-1">
              {categories.map((cat) => {
                const isEditing = editingCatId === cat.id;
                return (
                  <div key={cat.id} className={`p-2 rounded-xl border ${hairline} ${subtleBg} flex items-center justify-between gap-2`}>
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      {isEditing ? (<input type="text" value={editingCatLabel} onChange={(e) => setEditingCatLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSaveEditCategory(cat.id)} autoFocus className={`flex-1 min-w-0 h-7 px-2 rounded-lg border ${hairline} bg-transparent text-[13px] outline-none select-text`} />) : (<span className="text-[13px] font-bold truncate" style={{ color: cat.color }}>{cat.label}</span>)}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isEditing ? (<button type="button" onClick={() => handleSaveEditCategory(cat.id)} className="px-2 py-1 rounded-lg bg-[#4A6B53] text-white text-[11px] font-bold cursor-pointer">저장</button>) : (<button type="button" onClick={() => { setEditingCatId(cat.id); setEditingCatLabel(cat.label); }} className={`p-1 ${txtSub} hover:text-[#3B526B] cursor-pointer`}><Edit3 className="w-3.5 h-3.5" /></button>)}
                      <button type="button" onClick={() => handleDeleteCategory(cat.id)} className="p-1 text-[#B8523A] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <DiaryStickerBook
        isOpen={showStickerDrawer}
        onClose={() => setShowStickerDrawer(false)}
        onSelectSticker={placeStickerOnPage}
      />

      {/* 원어 단어카드 상세 팝업 */}
      {selectedWordCard && (
        <div onClick={() => setSelectedWordCard(null)} className="fixed inset-0 z-[165] bg-black/55 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border ${hairline} ${barBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-mono font-bold text-[#3B526B]">{selectedWordCard.strongs} · {selectedWordCard.ref}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => speakWordCardAudio(selectedWordCard.inflected, selectedWordCard.isOT)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}><Volume2 className="w-4 h-4 text-[#3B526B]" /></button>
                <button type="button" onClick={() => setSelectedWordCard(null)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className={`p-3 rounded-xl ${subtleBg} text-center space-y-1`}>
              <span className="text-[26px] font-bold block">{selectedWordCard.inflected}</span>
              <span className="text-[15px] font-bold text-[#4A6B53] block">{selectedWordCard.kor} ({selectedWordCard.eng})</span>
            </div>
            <div className={`p-3 rounded-xl border ${hairline} text-[12.5px] space-y-1`}>
              <p><span className={txtSub}>원형: </span><b>{selectedWordCard.lemma}</b></p>
              {selectedWordCard.grammar && <p><span className={txtSub}>문법: </span>{selectedWordCard.grammar}</p>}
            </div>
            <button type="button" onClick={() => handleRemoveWordCard(selectedWordCard.id)} className="w-full py-2 rounded-xl border border-[#B8523A]/30 text-[#B8523A] text-[12px] font-bold cursor-pointer">이 단어카드 삭제</button>
          </div>
        </div>
      )}

      {/* 과거 일기·일정 통합 검색 모달 */}
      {showSearchModal && (
        <div onClick={() => setShowSearchModal(false)} className="fixed inset-0 z-[165] bg-black/55 flex items-start justify-center p-4 pt-16">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border ${hairline} ${barBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center gap-2">
              <Search className={`w-4 h-4 ${txtSub} shrink-0`} />
              <input type="text" autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="일정, 감사, 그림일기, 말씀 검색..." className="flex-1 min-w-0 bg-transparent text-[14px] outline-none select-text" />
              <button type="button" onClick={() => setShowSearchModal(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1.5 hide-scrollbar">
              {!searchQuery.trim() ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>검색어를 입력하면 기록된 날짜를 찾아줍니다.</p>
              ) : searchResults.length === 0 ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>일치하는 기록이 없습니다.</p>
              ) : (
                searchResults.map((res) => (
                  <button key={res.date} type="button" onClick={() => { setShowSearchModal(false); setViewMode('daily'); handleFlipPage(res.date); }} className={`w-full p-2.5 rounded-xl border ${hairline} ${subtleBg} text-left space-y-0.5 cursor-pointer hover:border-[#B8523A]`}>
                    <span className="text-[11.5px] font-mono font-bold text-[#B8523A] block">{res.date}</span>
                    <span className="text-[12.5px] line-clamp-2 block">{res.snippet}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모바일 전용: 고정 기도 · 감사 · 매일 실천 루틴 팝업 */}
      {showRecurringModal && (
        <div onClick={() => setShowRecurringModal(false)} className="fixed inset-0 z-[165] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${barBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 max-h-[80dvh] flex flex-col`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold flex items-center gap-1.5"><Pin className="w-4 h-4 text-[#B8523A]" /> 고정 기도 · 감사 · 매일 루틴</span>
              <button type="button" onClick={() => setShowRecurringModal(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex gap-1.5">
              <select value={newRecType} onChange={(e) => setNewRecType(e.target.value)} className={`px-2 h-9 rounded-xl text-[12px] font-bold border ${hairline} ${subtleBg} outline-none shrink-0`}>
                <option value="prayers">기도</option>
                <option value="thanks">감사</option>
                <option value="routines">루틴</option>
              </select>
              <input type="text" value={newRecInput} onChange={(e) => setNewRecInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()} placeholder="매일 고정할 기도·감사·실천 루틴..." className={`flex-1 min-w-0 h-9 px-3 rounded-xl text-[13px] border ${hairline} ${subtleBg} outline-none select-text`} />
              <button type="button" onClick={handleAddRecurringItem} className="px-3 h-9 rounded-xl bg-[#2C2A27] dark:bg-[#F4F3EF] text-white dark:text-[#15161A] text-[12px] font-bold cursor-pointer shrink-0">추가</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 hide-scrollbar">
              {[
                ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers', _lbl: '기도', _col: 'text-[#4A6B53]' })),
                ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks', _lbl: '감사', _col: 'text-[#B8523A]' })),
                ...(recurringData.routines || []).map((x) => ({ ...x, _t: 'routines', _lbl: '루틴', _col: 'text-[#3B526B]' }))
              ].map((item) => (
                <div key={item.id} className={`p-2.5 rounded-xl border ${hairline} ${subtleBg} flex items-center justify-between gap-2 text-[13px]`}>
                  <span className="break-keep"><b className={`${item._col} mr-1.5`}>[{item._lbl}]</b>{item.text}</span>
                  <button type="button" onClick={() => handleRemoveRecurringItem(item._t, item.id)} className="text-[#B8523A] p-1 cursor-pointer shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}