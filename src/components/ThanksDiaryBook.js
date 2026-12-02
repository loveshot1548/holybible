// src/components/ThanksDiaryBook.js (PART 1 — Stationery Core · Monthly Visual Calendar · Paper Sketch Engine · Custom Stickers)
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon,
  Plus,
  Trash2,
  Check,
  Undo2,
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
  Eraser,
  Camera
} from 'lucide-react';
import CryptoJS from 'crypto-js';
import { BIBLE_66_CANON } from '../pages/BibleKnowledgeGalaxy';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from '../pages/Bible';
import bibleData from '../ko_ko.json';

// =====================================================================
// 1. 암호화 · 성경 자동완성 · 원어 발음 · 이미지 압축 유틸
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

const compressImageFile = (file, maxDim = 480, mime = 'image/png', quality = 0.85) =>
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
// 2. 스테이셔너리 상수 (목적 태그 · 종이 질감 · Apple Paper 화구 트레이)
// =====================================================================
const PURPOSE_CATEGORIES = [
  { id: 'family', label: '가정', color: '#B45309' },
  { id: 'church', label: '교회', color: '#1D4ED8' },
  { id: 'health', label: '건강', color: '#047857' },
  { id: 'work', label: '일상', color: '#6D28D9' },
  { id: 'relation', label: '관계', color: '#BE123C' },
  { id: 'spirit', label: '영성', color: '#0F766E' }
];

const PAPER_STYLES = [
  { id: 'grid', label: '모눈' },
  { id: 'lined', label: '라인' },
  { id: 'white', label: '무지' },
  { id: 'hanji', label: '코튼' }
];

// Apple Paper 스타일 화구 7종
const PAPER_BRUSHES = [
  { id: 'fountain', label: '만년필' },
  { id: 'pencil', label: '연필' },
  { id: 'marker', label: '사인펜' },
  { id: 'watercolor', label: '수채화' },
  { id: 'highlight', label: '형광펜' },
  { id: 'arrow', label: '화살표' },
  { id: 'eraser', label: '지우개' }
];

const STATIONERY_INKS = [
  '#1F1D1A', '#57534E', '#9A3412', '#B45309',
  '#15803D', '#0F766E', '#1D4ED8', '#6D28D9',
  '#BE123C', '#E11D48'
];

const HANJI_NOISE_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E";

export default function ThanksDiaryBook({
  isOpen,
  onClose,
  isDarkMode,
  initialDate,
  updateDay,
  currDay = {}
}) {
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
  // 3대 핵심 뷰: 'monthly' (먼슬리 포토/그림 달력) | 'daily' (2면 데일리) | 'sketch' (Paper 그림일기)
  const [viewMode, setViewMode] = useState('daily');
  const [paperStyle, setPaperStyle] = useState(() => {
    try { return localStorage.getItem('thanks_book_paper_style') || 'grid'; } catch { return 'grid'; }
  });
  const [flipState, setFlipState] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [toastMsg, setToastMsg] = useState('');

  // 모달 & 드로어 상태
  const [showStickerDrawer, setShowStickerDrawer] = useState(false);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWordCard, setSelectedWordCard] = useState(null);

  // Paper 그림일기 & 오버레이 필기 도구 상태
  const [sketchTool, setSketchTool] = useState('fountain');
  const [sketchColor, setSketchColor] = useState('#1F1D1A');
  const [sketchSize, setSketchSize] = useState(3);
  const [sketchUndoStack, setSketchUndoStack] = useState([]);
  const [sketchTitle, setSketchTitle] = useState('');
  const [sketchCaption, setSketchCaption] = useState('');
  const [dayPhotoUrl, setDayPhotoUrl] = useState('');
  const [monthlyRefreshKey, setMonthlyRefreshKey] = useState(0);

  // 데일리 데이터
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
    mcheyneDone: [false, false, false, false]
  });

  // 꾸준한(고정) 기도·감사
  const [recurringData, setRecurringData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('thanks_book_recurring_v1') || 'null');
      if (saved) return saved;
    } catch (_) {}
    return {
      prayers: [{ id: 'rp1', text: '가족 모두의 영육 강건함과 믿음의 본이 되는 가정', purpose: 'family' }],
      thanks: [{ id: 'rt1', text: '오늘도 호흡하며 예배할 수 있는 은혜에 감사', purpose: 'spirit' }]
    };
  });
  const [newRecInput, setNewRecInput] = useState('');
  const [newRecType, setNewRecType] = useState('prayers');

  // 일일 기도 & 원어 단어카드 & 영적 연동
  const [personalPrayers, setPersonalPrayers] = useState([]);
  const [newPrayerInput, setNewPrayerInput] = useState('');
  const [newPrayerPurpose, setNewPrayerPurpose] = useState('spirit');
  const [wordCards, setWordCards] = useState([]);
  const [linkedSpiritData, setLinkedSpiritData] = useState({
    qtTitle: '', qtRef: '', qtSummary: '',
    sermonTitle: '', sermonRef: '', sermonConviction: '',
    routines: []
  });

  // 커스텀 스티커 상태
  const [stickerLibrary, setStickerLibrary] = useState(() => {
    try { return JSON.parse(localStorage.getItem('diary_custom_sticker_lib_v1') || '[]'); } catch { return []; }
  });
  const [placedStickers, setPlacedStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const [draggingSticker, setDraggingSticker] = useState(null);

  // Refs
  const spreadContainerRef = useRef(null);
  const sketchCanvasRef = useRef(null);
  const stickerInputRef = useRef(null);
  const dayPhotoInputRef = useRef(null);
  const isDrawingRef = useRef(false);
  const startPtRef = useRef(null);
  const lastPtRef = useRef(null);
  const snapshotBeforeShapeRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2000);
  }, []);

  const saveRecurring = useCallback((updater) => {
    setRecurringData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try { localStorage.setItem('thanks_book_recurring_v1', JSON.stringify(next)); } catch (_) {}
      return next;
    });
  }, []);

  const loadPersonalPrayers = useCallback(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
      );
      const list = Array.isArray(raw)
        ? raw.filter(Boolean).map((p, idx) => ({
            id: p.id || `pr_${idx}`,
            text: decryptField(p.text || p.content || ''),
            status: p.status || 'praying',
            purpose: p.purpose || 'spirit',
            date: p.date || ''
          })).filter((p) => p.text.trim())
        : [];
      setPersonalPrayers(list);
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

  useEffect(() => {
    if (!isOpen) return;
    const onStorageSync = () => {
      loadWordCardsForDate(currentDate);
      loadPersonalPrayers();
    };
    window.addEventListener('storage', onStorageSync);
    return () => window.removeEventListener('storage', onStorageSync);
  }, [isOpen, currentDate, loadWordCardsForDate, loadPersonalPrayers]);

  // 날짜 변경 시 전체 데이터 로드
  useEffect(() => {
    if (!isOpen) return;
    loadPersonalPrayers();
    loadWordCardsForDate(currentDate);

    let dayRec = {};
    let routines = [];
    try {
      const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      dayRec = currentDate === initialDate ? { ...(allDaily[currentDate] || {}), ...currDay } : allDaily[currentDate] || {};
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
          top3: Array.isArray(savedPage.top3) && savedPage.top3.length === 3 ? savedPage.top3 : defaultTop3,
          graceQuote: savedPage.graceQuote || '',
          freeMemo: savedPage.freeMemo || '',
          mood: savedPage.mood || '감사',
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
          mcheyneDone: dayRec.checks?.['맥체인'] ? [true, true, true, true] : [false, false, false, false]
        });
        setSketchTitle('');
        setSketchCaption('');
      }
    } catch (_) {}

    try {
      setDayPhotoUrl(localStorage.getItem(`thanks_book_photo_${currentDate}`) || '');
      const savedStk = JSON.parse(localStorage.getItem(`thanks_book_stickers_${currentDate}`) || '[]');
      setPlacedStickers(Array.isArray(savedStk) ? savedStk : []);
      setSelectedStickerId(null);
    } catch {
      setDayPhotoUrl('');
      setPlacedStickers([]);
    }
  }, [isOpen, currentDate, initialDate, currDay, loadPersonalPrayers, loadWordCardsForDate]);

  // 그림일기 캔버스 로드 (sketch 뷰 진입 또는 날짜 변경 시)
  useEffect(() => {
    if (!isOpen || viewMode !== 'sketch') return;
    setSketchUndoStack([]);
    const c = sketchCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const savedSketch = localStorage.getItem(`thanks_book_sketch_${currentDate}`);
    if (savedSketch) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = savedSketch;
    }
  }, [isOpen, viewMode, currentDate]);

  const saveDiaryData = useCallback(
    (updater, extraFields = null) => {
      setDiaryData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          const prevStored = JSON.parse(localStorage.getItem(`thanks_book_page_${currentDate}`) || '{}');
          localStorage.setItem(
            `thanks_book_page_${currentDate}`,
            JSON.stringify({ ...prevStored, ...next, ...(extraFields || {}) })
          );
          const formattedThanks = next.thanksItems
            .map((it) => (typeof it === 'object' ? it.text : String(it)).trim())
            .filter(Boolean)
            .map((t, i) => `${i + 1}. ${t}`)
            .join('\n');

          const allMcheyne = Array.isArray(next.mcheyneDone) && next.mcheyneDone.every(Boolean);
          const allDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
          const nextChecks = {
            ...(allDaily[currentDate]?.checks || {}),
            감사: formattedThanks.length > 0,
            ...(allMcheyne ? { 맥체인: true } : {})
          };
          allDaily[currentDate] = { ...(allDaily[currentDate] || {}), thanksText: formattedThanks, checks: nextChecks };
          localStorage.setItem('qt_daily', JSON.stringify(allDaily));
          if (currentDate === initialDate && updateDay) {
            updateDay({ thanksText: formattedThanks, checks: { ...(currDay?.checks || {}), ...nextChecks } });
          }
          setMonthlyRefreshKey((k) => k + 1);
        } catch (_) {}
        return next;
      });
    },
    [currentDate, initialDate, updateDay, currDay?.checks]
  );

  const saveSketchMeta = useCallback((nextTitle, nextCaption) => {
    try {
      const prev = JSON.parse(localStorage.getItem(`thanks_book_page_${currentDate}`) || '{}');
      localStorage.setItem(
        `thanks_book_page_${currentDate}`,
        JSON.stringify({ ...prev, sketchTitle: nextTitle, sketchCaption: nextCaption })
      );
      setMonthlyRefreshKey((k) => k + 1);
    } catch (_) {}
  }, [currentDate]);

  // 오늘의 사진 첨부 (먼슬리 비주얼 캘린더 & 데일리 표시)
  const handleUploadDayPhoto = async (file) => {
    try {
      const dataUrl = await compressImageFile(file, 640, 'image/jpeg', 0.82);
      localStorage.setItem(`thanks_book_photo_${currentDate}`, dataUrl);
      setDayPhotoUrl(dataUrl);
      setMonthlyRefreshKey((k) => k + 1);
      showToast('오늘의 사진이 다이어리에 담겼습니다.');
    } catch {
      showToast('사진을 불러올 수 없습니다.');
    }
  };

  // =====================================================================
  // 3. Apple Paper 스타일 드로잉 엔진 (만년필 · 연필 · 사인펜 · 수채화 · 형광펜 · 화살표)
  // =====================================================================
  const getSketchPoint = (e) => {
    const c = sketchCanvasRef.current;
    if (!c) return { x: 0, y: 0, pressure: 0.5 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.55
    };
  };

  const saveSketchToStorage = useCallback(() => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    try {
      localStorage.setItem(`thanks_book_sketch_${currentDate}`, c.toDataURL('image/png'));
      setMonthlyRefreshKey((k) => k + 1);
    } catch (_) {}
  }, [currentDate]);

  const handleSketchPointerDown = (e) => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);

    setSketchUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    const pt = getSketchPoint(e);
    startPtRef.current = pt;
    lastPtRef.current = pt;
    isDrawingRef.current = true;

    if (sketchTool === 'arrow') {
      snapshotBeforeShapeRef.current = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    } else if (sketchTool === 'eraser') {
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, sketchSize * 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleSketchPointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const c = sketchCanvasRef.current;
    if (!c || !lastPtRef.current) return;
    const pt = getSketchPoint(e);
    const prev = lastPtRef.current;
    const ctx = c.getContext('2d');

    if (sketchTool === 'arrow' && snapshotBeforeShapeRef.current && startPtRef.current) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      const p1 = startPtRef.current;
      const angle = Math.atan2(pt.y - p1.y, pt.x - p1.x);
      const headLen = Math.max(12, sketchSize * 4);
      ctx.save();
      ctx.strokeStyle = sketchColor;
      ctx.lineWidth = Math.max(2, sketchSize);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - headLen * Math.cos(angle - Math.PI / 6), pt.y - headLen * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - headLen * Math.cos(angle + Math.PI / 6), pt.y - headLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
      ctx.restore();
      lastPtRef.current = pt;
      return;
    }

    ctx.save();
    if (sketchTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineWidth = sketchSize * 7;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (sketchTool === 'fountain') {
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const speedFactor = Math.max(0.45, Math.min(1.4, 1.35 - dist * 0.03));
      ctx.strokeStyle = sketchColor;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.2, sketchSize * 1.15 * speedFactor * (0.7 + pt.pressure * 0.6));
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (sketchTool === 'marker') {
      ctx.strokeStyle = sketchColor;
      ctx.lineCap = 'round';
      ctx.lineWidth = sketchSize * 2.6;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (sketchTool === 'highlight') {
      ctx.strokeStyle = sketchColor;
      ctx.lineCap = 'butt';
      ctx.lineWidth = sketchSize * 6.5;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (sketchTool === 'watercolor') {
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / 3.5));
      for (let i = 0; i <= steps; i++) {
        const tx = prev.x + ((pt.x - prev.x) * i) / steps;
        const ty = prev.y + ((pt.y - prev.y) * i) / steps;
        const r = sketchSize * (4.2 + Math.random() * 1.5);
        const grad = ctx.createRadialGradient(tx, ty, r * 0.1, tx, ty, r);
        grad.addColorStop(0, `${sketchColor}14`);
        grad.addColorStop(0.7, `${sketchColor}1A`);
        grad.addColorStop(1, `${sketchColor}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tx, ty, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sketchTool === 'pencil') {
      ctx.fillStyle = sketchColor;
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / 1.5));
      for (let i = 0; i <= steps; i++) {
        const tx = prev.x + ((pt.x - prev.x) * i) / steps;
        const ty = prev.y + ((pt.y - prev.y) * i) / steps;
        for (let g = 0; g < 7; g++) {
          ctx.globalAlpha = 0.16 + Math.random() * 0.34;
          ctx.fillRect(
            tx + (Math.random() - 0.5) * sketchSize * 2.5,
            ty + (Math.random() - 0.5) * sketchSize * 2.5,
            1.4,
            1.4
          );
        }
      }
    }
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handleSketchPointerUp = (e) => {
    if (!isDrawingRef.current) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    isDrawingRef.current = false;
    startPtRef.current = null;
    lastPtRef.current = null;
    snapshotBeforeShapeRef.current = null;
    saveSketchToStorage();
  };

  const handleUndoSketch = () => {
    const c = sketchCanvasRef.current;
    if (!c || sketchUndoStack.length === 0) return;
    const prevUrl = sketchUndoStack[sketchUndoStack.length - 1];
    setSketchUndoStack((s) => s.slice(0, -1));
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      saveSketchToStorage();
    };
    img.src = prevUrl;
  };

  const handleClearSketch = () => {
    const c = sketchCanvasRef.current;
    if (!c) return;
    setSketchUndoStack((prev) => [...prev.slice(-18), c.toDataURL('image/png')]);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    try { localStorage.removeItem(`thanks_book_sketch_${currentDate}`); } catch (_) {}
    setMonthlyRefreshKey((k) => k + 1);
    showToast('스케치 캔버스를 비웠습니다.');
  };

  // =====================================================================
  // 4. 커스텀 스티커 관리 (업로드 · Ctrl+V 붙여넣기 · 드래그 · 리사이즈 · 회전)
  // =====================================================================
  const addImageFileToStickerLib = useCallback(
    async (file) => {
      try {
        const dataUrl = await compressImageFile(file, 360, 'image/png', 0.9);
        setStickerLibrary((prev) => {
          const next = [{ id: `stk_${Date.now()}`, src: dataUrl }, ...prev].slice(0, 36);
          try { localStorage.setItem('diary_custom_sticker_lib_v1', JSON.stringify(next)); } catch {}
          return next;
        });
        setPlacedStickers((prev) => {
          const next = [...prev, { id: `pl_${Date.now()}`, src: dataUrl, x: 50, y: 45, size: 96, rot: 0 }];
          try { localStorage.setItem(`thanks_book_stickers_${currentDate}`, JSON.stringify(next)); } catch {}
          return next;
        });
        showToast('커스텀 스티커가 다이어리에 붙었습니다.');
      } catch {
        showToast('이미지를 불러올 수 없습니다.');
      }
    },
    [currentDate, showToast]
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

  const placeStickerOnPage = (src) => {
    const newItem = { id: `pl_${Date.now()}`, src, x: 52, y: 42, size: 96, rot: 0 };
    setPlacedStickers((prev) => {
      const next = [...prev, newItem];
      try { localStorage.setItem(`thanks_book_stickers_${currentDate}`, JSON.stringify(next)); } catch {}
      return next;
    });
    setSelectedStickerId(newItem.id);
    setShowStickerDrawer(false);
  };

  const updatePlacedSticker = (id, patch) => {
    setPlacedStickers((prev) => {
      const next = prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
      try { localStorage.setItem(`thanks_book_stickers_${currentDate}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const removePlacedSticker = (id) => {
    setPlacedStickers((prev) => {
      const next = prev.filter((s) => s.id !== id);
      try { localStorage.setItem(`thanks_book_stickers_${currentDate}`, JSON.stringify(next)); } catch {}
      return next;
    });
    setSelectedStickerId(null);
  };
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  // =====================================================================
  // 5. 페이지 넘김 · 일정 자동 채우기 · 성경 호출 · 기도/단어카드 · 먼슬리/검색 데이터
  // =====================================================================
  const handleFlipPage = useCallback(
    (deltaOrYmd) => {
      if (flipState) return;
      const isDirect = typeof deltaOrYmd === 'string';
      const nextYmd = isDirect ? deltaOrYmd : addDaysToYmd(currentDate, deltaOrYmd);
      if (nextYmd === currentDate) return;
      const dir = nextYmd > currentDate ? 'next' : 'prev';
      setFlipState(dir);
      setTimeout(() => setCurrentDate(nextYmd), 260);
      setTimeout(() => setFlipState(''), 560);
    },
    [flipState, currentDate]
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
          purpose: 'spirit'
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
      const existing = JSON.parse(
        localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
      );
      const next = [
        { id: Date.now(), text: encryptField(txt), status: 'praying', purpose: newPrayerPurpose, date: currentDate },
        ...(Array.isArray(existing) ? existing : [])
      ];
      localStorage.setItem('goodtree_global_prayers', JSON.stringify(next));
      localStorage.setItem('globalPrayers', JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
      setNewPrayerInput('');
      loadPersonalPrayers();
      showToast('개인기도함에 연동 저장되었습니다.');
    } catch {
      showToast('기도 저장 중 오류가 발생했습니다.');
    }
  };

  const handleTogglePrayerAnswered = (prayerId) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
      );
      const next = (Array.isArray(existing) ? existing : []).map((p) =>
        p.id === prayerId ? { ...p, status: p.status === 'answered' ? 'praying' : 'answered' } : p
      );
      localStorage.setItem('goodtree_global_prayers', JSON.stringify(next));
      localStorage.setItem('globalPrayers', JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
      loadPersonalPrayers();
    } catch (_) {}
  };

  const handleAddRecurringItem = () => {
    const txt = newRecInput.trim();
    if (!txt) return;
    saveRecurring((prev) => ({
      ...prev,
      [newRecType]: [{ id: `rec_${Date.now()}`, text: txt, purpose: 'family' }, ...(prev[newRecType] || [])]
    }));
    setNewRecInput('');
    showToast(newRecType === 'prayers' ? '고정 기도에 등록되었습니다.' : '고정 감사에 등록되었습니다.');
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
        try { localStorage.setItem(`thanks_book_word_cards_${currentDate}`, JSON.stringify(next)); } catch (_) {}
        return next;
      });
      setSelectedWordCard((curr) => (curr && curr.id === cardId ? null : curr));
      showToast('원어 단어카드가 삭제되었습니다.');
    },
    [currentDate, showToast]
  );

  // 먼슬리 비주얼 캘린더 셀 데이터 (각 날짜의 그림일기 · 사진 · 감사 1줄 자동 집계)
  const monthlyCells = useMemo(() => {
    const [y, m] = currentDate.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);

    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      let snippet = '';
      let mood = '';
      let sketchThumb = '';
      let photoThumb = '';
      try {
        const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${ymd}`) || 'null');
        if (pg) {
          mood = pg.mood || '';
          const firstThanks = (pg.thanksItems || []).find((x) => (x.text || x || '').trim());
          snippet = pg.sketchTitle || (firstThanks ? firstThanks.text || firstThanks : '') || pg.graceQuote || '';
        }
        sketchThumb = localStorage.getItem(`thanks_book_sketch_${ymd}`) || '';
        photoThumb = localStorage.getItem(`thanks_book_photo_${ymd}`) || '';
      } catch (_) {}
      cells.push({ d, ymd, snippet, mood, thumb: photoThumb || sketchThumb, isSketch: !photoThumb && Boolean(sketchThumb) });
    }
    return cells;
  }, [currentDate, monthlyRefreshKey]);

  // 전체 일기 통합 검색
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !showSearchModal) return [];
    const results = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('thanks_book_page_')) continue;
        const dStr = k.replace('thanks_book_page_', '');
        const val = JSON.parse(localStorage.getItem(k) || 'null');
        if (!val) continue;
        const thanksTxt = (val.thanksItems || []).map((x) => x.text || x || '').join(' ');
        const combined = `${val.sketchTitle || ''} ${val.sketchCaption || ''} ${thanksTxt} ${val.graceQuote || ''} ${val.freeMemo || ''}`;
        if (combined.toLowerCase().includes(q)) {
          results.push({ date: dStr, snippet: combined.trim().slice(0, 95) });
        }
      }
    } catch (_) {}
    return results.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [searchQuery, showSearchModal]);

  // 종이 질감 CSS (리얼 스테이셔너리 페이퍼)
  const paperInlineStyle = useMemo(() => {
    if (paperStyle === 'white') return { backgroundColor: isDark ? '#16171B' : '#FFFFFF' };
    if (paperStyle === 'grid') {
      const c = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(130,118,100,0.16)';
      return {
        backgroundColor: isDark ? '#17181C' : '#FAF8F3',
        backgroundImage: `linear-gradient(to right, ${c} 1px, transparent 1px), linear-gradient(to bottom, ${c} 1px, transparent 1px)`,
        backgroundSize: '20px 20px'
      };
    }
    if (paperStyle === 'lined') {
      const c = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(130,118,100,0.2)';
      return {
        backgroundColor: isDark ? '#17181C' : '#FBF9F5',
        backgroundImage: `linear-gradient(to bottom, transparent 27px, ${c} 28px)`,
        backgroundSize: '100% 28px'
      };
    }
    return {
      backgroundColor: isDark ? '#1A1816' : '#F5F0E6',
      backgroundImage: `url("${HANJI_NOISE_URI}")`,
      backgroundSize: '180px 180px'
    };
  }, [paperStyle, isDark]);

  if (!isOpen) return null;

  const dateInfo = formatKoreanDateHeader(currentDate);
  const deskBg = isDark ? 'bg-[#0C0D10]' : 'bg-[#E3DDD2]';
  const barBg = isDark ? 'bg-[#141519]' : 'bg-[#F6F3EC]';
  const hairline = isDark ? 'border-[#272932]' : 'border-[#DDD5C7]';
  const subtleBg = isDark ? 'bg-[#1D1F26]' : 'bg-[#EFEAE0]';
  const txtMain = isDark ? 'text-[#F4F3EF]' : 'text-[#24211E]';
  const txtSub = isDark ? 'text-[#908E8A]' : 'text-[#7A746C]';

  const getPurposeMeta = (pid) => PURPOSE_CATEGORIES.find((c) => c.id === pid) || PURPOSE_CATEGORIES[0];

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`thanks-book-root absolute inset-0 z-[120] ${deskBg} ${txtMain} flex flex-col overflow-hidden select-none`}
    >
      <style>{`
        .thanks-book-root input,
        .thanks-book-root textarea,
        .thanks-book-root select {
          color: ${isDark ? '#F4F3EF' : '#24211E'} !important;
          -webkit-text-fill-color: ${isDark ? '#F4F3EF' : '#24211E'} !important;
          caret-color: #B45309;
        }
        .thanks-book-root input::placeholder,
        .thanks-book-root textarea::placeholder {
          color: ${isDark ? '#64666E' : '#ACA59B'} !important;
          -webkit-text-fill-color: ${isDark ? '#64666E' : '#ACA59B'} !important;
        }
        .book-perspective { perspective: 2400px; transform-style: preserve-3d; }
        @keyframes leafNext {
          0% { transform: rotateY(0deg); }
          40% { transform: rotateY(-72deg); }
          100% { transform: rotateY(-180deg); }
        }
        @keyframes leafPrev {
          0% { transform: rotateY(0deg); }
          40% { transform: rotateY(72deg); }
          100% { transform: rotateY(180deg); }
        }
        .leaf-next { transform-origin: left center; transform-style: preserve-3d; animation: leafNext 540ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards; }
        .leaf-prev { transform-origin: right center; transform-style: preserve-3d; animation: leafPrev 540ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards; }
        .leaf-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .leaf-face-back { transform: rotateY(180deg); backface-visibility: hidden; -webkit-backface-visibility: hidden; }
      `}</style>

      {toastMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[160] bg-[#1F1D1A] text-white text-[12px] font-semibold px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 숨겨진 파일 업로더 (커스텀 스티커 / 오늘의 사진) */}
      <input
        ref={stickerInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) addImageFileToStickerLib(f);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={dayPhotoInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadDayPhoto(f);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* ================================================================= */}
      {/* 1. 미니멀 스테이셔너리 상단 바 (AI 티 제거 · 모바일 겹침 0%) */}
      {/* ================================================================= */}
      <header className={`shrink-0 px-3 sm:px-5 h-12 border-b ${hairline} ${barBg} flex items-center justify-between gap-2 z-30`}>
        {/* 좌측: 날짜 이동 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => (viewMode === 'monthly' ? handleShiftMonth(-1) : handleFlipPage(-1))}
            className={`p-1.5 rounded-lg border ${hairline} ${subtleBg} cursor-pointer`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'monthly' ? 'daily' : 'monthly')}
            className="px-2 py-1 text-left cursor-pointer whitespace-nowrap"
          >
            <span className="text-[13px] font-mono font-bold tracking-tight block leading-none">
              {viewMode === 'monthly' ? `${dateInfo.year}.${dateInfo.month}` : currentDate}
            </span>
            <span className={`text-[10px] font-semibold block mt-0.5 ${dateInfo.isWeekend ? 'text-[#BE123C]' : txtSub}`}>
              {viewMode === 'monthly' ? dateInfo.monthEn : `${dateInfo.dowEn.slice(0, 3)} · ${dateInfo.dowKo}요일`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => (viewMode === 'monthly' ? handleShiftMonth(1) : handleFlipPage(1))}
            className={`p-1.5 rounded-lg border ${hairline} ${subtleBg} cursor-pointer`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 중앙: 3대 뷰 스위처 (먼슬리 · 데일리 · 그림일기) */}
        <div className={`hidden sm:flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[11.5px] font-bold`}>
          {[
            { id: 'monthly', label: '먼슬리', icon: CalendarIcon },
            { id: 'daily', label: '데일리', icon: BookOpen },
            { id: 'sketch', label: '그림일기', icon: PenTool }
          ].map((tab) => {
            const IconC = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1 rounded-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'bg-[#24211E] text-white dark:bg-[#F4F3EF] dark:text-[#141519]' : txtSub
                }`}
              >
                <IconC className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* 우측: 종이 질감(PC) · 스티커 · 검색 · 닫기 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className={`hidden xl:flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg}`}>
            {PAPER_STYLES.map((ps) => (
              <button
                key={ps.id}
                type="button"
                onClick={() => {
                  setPaperStyle(ps.id);
                  try { localStorage.setItem('thanks_book_paper_style', ps.id); } catch (_) {}
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                  paperStyle === ps.id ? 'bg-[#B45309] text-white' : txtSub
                }`}
              >
                {ps.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowStickerDrawer((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              showStickerDrawer ? 'bg-[#0F766E] border-[#0F766E] text-white' : `${hairline} ${subtleBg}`
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">스티커</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className={`p-1.5 rounded-lg border ${hairline} ${subtleBg} cursor-pointer`}
            title="일기 검색"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`px-2.5 py-1.5 rounded-lg border ${hairline} ${subtleBg} text-[12px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap`}
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">닫기</span>
          </button>
        </div>
      </header>

      {/* 모바일 전용 2행 스위처 (먼슬리 · 데일리 · 그림일기 · 고정기도) */}
      <div className={`sm:hidden shrink-0 px-3 py-1.5 border-b ${hairline} ${barBg} flex items-center justify-between gap-1.5 overflow-x-auto hide-scrollbar z-30`}>
        <div className={`flex items-center p-0.5 rounded-lg border ${hairline} ${subtleBg} text-[11px] font-bold shrink-0`}>
          {[
            { id: 'monthly', label: '먼슬리' },
            { id: 'daily', label: '데일리' },
            { id: 'sketch', label: '그림일기' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer ${
                viewMode === tab.id ? 'bg-[#24211E] text-white dark:bg-[#F4F3EF] dark:text-[#141519]' : txtSub
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowRecurringModal(true)}
          className="px-2.5 py-1 rounded-lg bg-[#6D28D9] text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Pin className="w-3 h-3" /> 고정 기도·감사
        </button>
      </div>

      {/* ================================================================= */}
      {/* 2. 메인 바인더 다이어리 영역 (풀사이즈 노트 + 우측 측면 인덱스 탭) */}
      {/* ================================================================= */}
      <div className="flex-1 overflow-y-auto lg:overflow-hidden p-1.5 sm:p-3 flex items-stretch justify-center book-perspective">
        <div className="relative w-full max-w-[1520px] lg:h-full flex items-stretch">
          {/* 실제 종이 노트 본체 */}
          <div
            ref={spreadContainerRef}
            onPointerMove={(e) => {
              if (!draggingSticker || !spreadContainerRef.current) return;
              const rect = spreadContainerRef.current.getBoundingClientRect();
              const nx = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
              const ny = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));
              updatePlacedSticker(draggingSticker.id, { x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) });
            }}
            onPointerUp={() => draggingSticker && setDraggingSticker(null)}
            onClick={() => setSelectedStickerId(null)}
            style={{
              ...paperInlineStyle,
              boxShadow: isDark
                ? '0 22px 50px rgba(0,0,0,0.65), -4px 0 0 #1C1E26, 4px 0 0 #1C1E26'
                : '0 18px 42px rgba(36,33,30,0.18), -4px 0 0 #F3EEE4, -5px 0 0 #D2C7B5, 4px 0 0 #F3EEE4, 5px 0 0 #D2C7B5'
            }}
            className={`relative flex-1 rounded-xl border ${hairline} overflow-hidden flex flex-col`}
          >
            {/* 3D 종이 책장 넘김 오버레이 */}
            {flipState && (
              <div
                className={`hidden lg:block absolute inset-y-0 w-1/2 z-40 pointer-events-none ${
                  flipState === 'next' ? 'left-1/2 leaf-next' : 'left-0 leaf-prev'
                }`}
              >
                <div style={paperInlineStyle} className="leaf-face absolute inset-0 border border-black/10" />
                <div style={paperInlineStyle} className="leaf-face-back absolute inset-0 border border-black/10" />
              </div>
            )}

            {/* =========================================================== */}
            {/* VIEW A: 먼슬리 비주얼 포토/그림 캘린더 (캡처 1, 5, 6 감성) */}
            {/* =========================================================== */}
            {viewMode === 'monthly' && (
              <div className="flex-1 flex flex-col p-3.5 sm:p-6 overflow-y-auto hide-scrollbar">
                <div className={`flex items-end justify-between pb-3 mb-3 border-b ${hairline}`}>
                  <div>
                    <span className={`text-[11px] font-mono tracking-widest uppercase ${txtSub} block`}>
                      {dateInfo.year} MONTHLY JOURNAL
                    </span>
                    <h2
                      style={{ fontFamily: "'Georgia', serif" }}
                      className="text-[26px] sm:text-[32px] font-bold tracking-tight leading-none mt-0.5"
                    >
                      {dateInfo.monthEn}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentDate(todayYmd);
                      setViewMode('daily');
                    }}
                    className={`px-3 py-1 rounded-full border ${hairline} ${subtleBg} text-[11.5px] font-semibold cursor-pointer`}
                  >
                    오늘 페이지로
                  </button>
                </div>

                {/* 요일 헤더 */}
                <div className={`grid grid-cols-7 border-b ${hairline} pb-1.5 mb-1.5 text-center text-[10.5px] font-mono font-bold ${txtSub}`}>
                  {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((dow, i) => (
                    <span key={dow} className={i === 0 ? 'text-[#BE123C]' : ''}>{dow}</span>
                  ))}
                </div>

                {/* 7열 비주얼 캘린더 그리드 */}
                <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-1.5 auto-rows-fr">
                  {monthlyCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty_${idx}`} className="min-h-[78px] sm:min-h-[104px]" />;
                    const isToday = cell.ymd === todayYmd;
                    const isSelected = cell.ymd === currentDate;
                    return (
                      <button
                        key={cell.ymd}
                        type="button"
                        onClick={() => {
                          setCurrentDate(cell.ymd);
                          setViewMode('daily');
                        }}
                        className={`min-h-[78px] sm:min-h-[108px] rounded-lg border text-left p-1.5 flex flex-col justify-between overflow-hidden relative cursor-pointer transition-all hover:border-[#B45309] ${
                          isSelected
                            ? 'border-[#B45309] ring-1 ring-[#B45309]/40'
                            : hairline
                        }`}
                      >
                        {/* 사진 또는 그림일기 썸네일 배경 */}
                        {cell.thumb && (
                          <img
                            src={cell.thumb}
                            alt=""
                            className={`absolute inset-0 w-full h-full ${
                              cell.isSketch ? 'object-contain p-1 opacity-85' : 'object-cover opacity-80'
                            } pointer-events-none`}
                          />
                        )}
                        {cell.thumb && !cell.isSketch && (
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/25 pointer-events-none" />
                        )}

                        <div className="relative z-10 flex items-center justify-between w-full">
                          <span
                            className={`text-[11px] font-mono font-bold px-1 rounded ${
                              isToday
                                ? 'bg-[#B45309] text-white'
                                : cell.thumb && !cell.isSketch
                                ? 'text-white'
                                : idx % 7 === 0
                                ? 'text-[#BE123C]'
                                : txtMain
                            }`}
                          >
                            {cell.d}
                          </span>
                          {cell.mood && (
                            <span
                              className={`text-[9px] font-semibold px-1 rounded hidden sm:inline ${
                                cell.thumb && !cell.isSketch ? 'bg-black/45 text-white' : `${subtleBg} ${txtSub}`
                              }`}
                            >
                              {cell.mood}
                            </span>
                          )}
                        </div>

                        {cell.snippet && (
                          <p
                            className={`relative z-10 text-[10px] leading-tight line-clamp-2 font-medium break-keep ${
                              cell.thumb && !cell.isSketch ? 'text-white drop-shadow-xs' : txtMain
                            }`}
                          >
                            {cell.snippet}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =========================================================== */}
            {/* VIEW B: 에디토리얼 2면 데일리 다이어리 (종이 인쇄 헤어라인 스타일) */}
            {/* =========================================================== */}
            {viewMode === 'daily' && (
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 lg:overflow-hidden relative">
                {/* 중앙 종이 접힘 음영 (인위적 스프링 대신 진짜 펼친 노트 음영) */}
                <div
                  className="hidden lg:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[48px] z-10 pointer-events-none"
                  style={{
                    background: isDark
                      ? 'linear-gradient(to right, transparent, rgba(0,0,0,0.45) 50%, transparent)'
                      : 'linear-gradient(to right, transparent, rgba(68,58,44,0.12) 48%, rgba(48,40,30,0.18) 50%, rgba(68,58,44,0.12) 52%, transparent)'
                  }}
                />

                {/* 좌측 페이지: 날짜 · 오늘의 사진 · 감사 노트 · Top 3 · 은혜 한 줄 */}
                <section className={`p-4 sm:p-7 lg:pr-10 flex flex-col gap-5 lg:overflow-y-auto hide-scrollbar lg:border-r ${hairline}`}>
                  {/* 에디토리얼 날짜 헤더 */}
                  <div className={`flex flex-wrap items-end justify-between gap-2 pb-3 border-b ${hairline}`}>
                    <div className="flex items-baseline gap-2.5">
                      <span
                        style={{ fontFamily: "'Georgia', serif" }}
                        className="text-[38px] font-bold leading-none text-[#B45309]"
                      >
                        {dateInfo.day}
                      </span>
                      <div>
                        <span className="text-[11px] font-mono tracking-widest block">
                          {dateInfo.year}.{dateInfo.month} · {dateInfo.monthEn.slice(0, 3)}
                        </span>
                        <span className={`text-[11.5px] font-semibold ${dateInfo.isWeekend ? 'text-[#BE123C]' : txtSub}`}>
                          {dateInfo.dowEn.slice(0, 3)} · {dateInfo.dowKo}요일
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {['감사', '평안', '기쁨', '회개'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => saveDiaryData((p) => ({ ...p, mood: m }))}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                            diaryData.mood === m
                              ? 'bg-[#B45309] text-white'
                              : `${subtleBg} ${txtSub}`
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 오늘의 사진 + 말씀·맥체인 1줄 스트립 */}
                  <div className="flex items-center justify-between gap-2 flex-wrap text-[11.5px]">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${txtSub}`}>맥체인</span>
                      <div className="flex items-center gap-1">
                        {diaryData.mcheyneDone.map((done, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() =>
                              saveDiaryData((p) => ({
                                ...p,
                                mcheyneDone: p.mcheyneDone.map((v, idx) => (idx === i ? !v : v))
                              }))
                            }
                            className={`w-5 h-5 rounded-full text-[10px] font-mono font-bold border cursor-pointer ${
                              done ? 'bg-[#0F766E] border-[#0F766E] text-white' : `${hairline} ${txtSub}`
                            }`}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => dayPhotoInputRef.current?.click()}
                        className={`px-2 py-0.5 rounded-md border ${hairline} text-[11px] font-semibold flex items-center gap-1 cursor-pointer`}
                      >
                        <Camera className="w-3 h-3" /> 오늘의 사진
                      </button>
                      <button
                        type="button"
                        onClick={handleAutoFillFromSchedule}
                        className="px-2 py-0.5 rounded-md bg-[#0F766E]/12 text-[#0F766E] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarCheck className="w-3 h-3" /> 일정 연동
                      </button>
                    </div>
                  </div>

                  {dayPhotoUrl && (
                    <div className="relative rounded-lg overflow-hidden border border-black/10 max-h-44 group">
                      <img src={dayPhotoUrl} alt="오늘의 사진" className="w-full h-44 object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem(`thanks_book_photo_${currentDate}`);
                          setDayPhotoUrl('');
                          setMonthlyRefreshKey((k) => k + 1);
                        }}
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* 일일 감사 노트 (종이 위 직접 타이핑 스타일) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#B45309]">
                        GRATITUDE · 오늘의 감사
                      </span>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={purposeFilter}
                          onChange={(e) => setPurposeFilter(e.target.value)}
                          className={`text-[10.5px] font-semibold bg-transparent outline-none cursor-pointer ${txtSub}`}
                        >
                          <option value="all">전체 분류</option>
                          {PURPOSE_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            saveDiaryData((p) => ({
                              ...p,
                              thanksItems: [...p.thanksItems, { id: `t_${Date.now()}`, text: '', purpose: purposeFilter === 'all' ? 'family' : purposeFilter }]
                            }))
                          }
                          className="text-[11px] font-bold text-[#B45309] flex items-center gap-0.5 cursor-pointer"
                        >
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
                            <div key={item.id} className={`flex items-center gap-2 border-b ${hairline} pb-1.5`}>
                              <select
                                value={item.purpose || 'family'}
                                onChange={(e) => {
                                  const nextP = e.target.value;
                                  saveDiaryData((p) => ({
                                    ...p,
                                    thanksItems: p.thanksItems.map((x) => (x.id === item.id ? { ...x, purpose: nextP } : x))
                                  }));
                                }}
                                style={{ color: pMeta.color }}
                                className="bg-transparent text-[10.5px] font-bold outline-none cursor-pointer shrink-0"
                              >
                                {PURPOSE_CATEGORIES.map((c) => (
                                  <option key={c.id} value={c.id}>{c.label}</option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={item.text}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  saveDiaryData((p) => ({
                                    ...p,
                                    thanksItems: p.thanksItems.map((x) => (x.id === item.id ? { ...x, text: val } : x))
                                  }));
                                }}
                                placeholder="오늘 감사한 일을 적어보세요..."
                                className="flex-1 min-w-0 bg-transparent text-[13.5px] outline-none select-text"
                              />
                              {diaryData.thanksItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    saveDiaryData((p) => ({
                                      ...p,
                                      thanksItems: p.thanksItems.filter((x) => x.id !== item.id)
                                    }))
                                  }
                                  className={`${txtSub} hover:text-rose-500 cursor-pointer shrink-0`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* 오늘의 핵심 3가지 (Top 3) */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#BE123C] block">
                      TODAY&apos;S TOP 3
                    </span>
                    <div className="space-y-1.5">
                      {(diaryData.top3 || []).map((t, idx) => (
                        <div key={t.id} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              saveDiaryData((p) => ({
                                ...p,
                                top3: (p.top3 || []).map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                              }))
                            }
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                              t.done ? 'bg-[#BE123C] border-[#BE123C] text-white' : hairline
                            }`}
                          >
                            {t.done && <Check className="w-2.5 h-2.5" />}
                          </button>
                          <input
                            type="text"
                            value={t.text}
                            onChange={(e) => {
                              const val = e.target.value;
                              saveDiaryData((p) => ({
                                ...p,
                                top3: (p.top3 || []).map((x) => (x.id === t.id ? { ...x, text: val } : x))
                              }));
                            }}
                            placeholder={`오늘 꼭 이룰 일 ${idx + 1}`}
                            className={`flex-1 min-w-0 bg-transparent text-[13px] outline-none select-text ${
                              t.done ? 'line-through opacity-50' : ''
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 오늘의 은혜 한 줄 */}
                  <div className={`pt-2 border-t ${hairline} space-y-1`}>
                    <span className="text-[10.5px] font-mono font-bold tracking-wider uppercase text-[#0F766E] block">
                      VERSE &amp; GRACE (요3:16 + 스페이스바)
                    </span>
                    <input
                      type="text"
                      value={diaryData.graceQuote}
                      onChange={(e) => saveDiaryData((p) => ({ ...p, graceQuote: e.target.value }))}
                      onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'graceQuote')}
                      placeholder="마음에 새긴 말씀이나 고백 한 줄..."
                      className="w-full min-w-0 bg-transparent text-[13.5px] font-semibold outline-none select-text"
                    />
                  </div>
                </section>

                {/* 우측 페이지: 고정 기도·감사 · 일일 기도 · 원어 단어카드 · 자유 메모 */}
                <section className={`p-4 sm:p-7 lg:pl-10 flex flex-col gap-5 lg:overflow-y-auto hide-scrollbar border-t lg:border-t-0 ${hairline}`}>
                  {/* 꾸준한 고정 기도·감사 (PC 인라인) */}
                  <div className="hidden sm:block space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#6D28D9]">
                        PINNED · 꾸준한 기도 &amp; 감사
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      <select
                        value={newRecType}
                        onChange={(e) => setNewRecType(e.target.value)}
                        className={`px-1.5 h-7 rounded border ${hairline} bg-transparent text-[11px] font-semibold outline-none shrink-0`}
                      >
                        <option value="prayers">기도</option>
                        <option value="thanks">감사</option>
                      </select>
                      <input
                        type="text"
                        value={newRecInput}
                        onChange={(e) => setNewRecInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()}
                        placeholder="매일 고정할 기도·감사 추가..."
                        className={`flex-1 min-w-0 h-7 px-2 border-b ${hairline} bg-transparent text-[12.5px] outline-none select-text`}
                      />
                      <button
                        type="button"
                        onClick={handleAddRecurringItem}
                        className="px-2.5 h-7 rounded bg-[#6D28D9] text-white text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        고정
                      </button>
                    </div>
                    <div className="space-y-1 max-h-24 overflow-y-auto hide-scrollbar">
                      {[
                        ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers' })),
                        ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks' }))
                      ].map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`text-[10px] font-bold shrink-0 ${item._t === 'prayers' ? 'text-[#6D28D9]' : 'text-[#B45309]'}`}>
                              [{item._t === 'prayers' ? '기도' : '감사'}]
                            </span>
                            <span className="truncate">{item.text}</span>
                          </div>
                          <button type="button" onClick={() => handleRemoveRecurringItem(item._t, item.id)} className={`${txtSub} hover:text-rose-500 cursor-pointer shrink-0`}>
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 일일 기도 (개인기도함 연동) */}
                  <div className={`space-y-2 pt-1 border-t sm:border-t ${hairline}`}>
                    <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#0F766E] block pt-2">
                      PRAYER LOG · 개인기도함 연동
                    </span>
                    <div className="flex gap-1.5">
                      <select
                        value={newPrayerPurpose}
                        onChange={(e) => setNewPrayerPurpose(e.target.value)}
                        className={`px-1.5 h-7 rounded border ${hairline} bg-transparent text-[11px] font-semibold outline-none shrink-0`}
                      >
                        {PURPOSE_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newPrayerInput}
                        onChange={(e) => setNewPrayerInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddPersonalPrayer()}
                        placeholder="오늘의 기도제목 입력..."
                        className={`flex-1 min-w-0 h-7 px-2 border-b ${hairline} bg-transparent text-[12.5px] outline-none select-text`}
                      />
                      <button
                        type="button"
                        onClick={handleAddPersonalPrayer}
                        className="px-2.5 h-7 rounded bg-[#0F766E] text-white text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        등록
                      </button>
                    </div>
                    <div className="space-y-1 max-h-28 overflow-y-auto hide-scrollbar">
                      {personalPrayers
                        .filter((pr) => purposeFilter === 'all' || pr.purpose === purposeFilter)
                        .slice(0, 5)
                        .map((pr) => {
                          const isAns = pr.status === 'answered';
                          return (
                            <button
                              key={pr.id}
                              type="button"
                              onClick={() => handleTogglePrayerAnswered(pr.id)}
                              className="w-full py-1 flex items-center gap-1.5 text-left cursor-pointer"
                            >
                              <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isAns ? 'text-[#0F766E]' : `${txtSub} opacity-45`}`} />
                              <span className={`text-[12.5px] truncate ${isAns ? `${txtSub} line-through` : txtMain}`}>{pr.text}</span>
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {/* 원어 단어카드 (원어성경 연동) */}
                  {wordCards.length > 0 && (
                    <div className={`space-y-2 pt-2 border-t ${hairline}`}>
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#1D4ED8] block">
                        WORD CARDS · 원어 단어카드 ({wordCards.length})
                      </span>
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1">
                        {wordCards.map((card) => (
                          <div
                            key={card.id}
                            onClick={() => setSelectedWordCard(card)}
                            className={`px-3 py-2 rounded-lg border ${hairline} ${subtleBg} shrink-0 min-w-[148px] cursor-pointer hover:border-[#1D4ED8]`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                              <span className="text-[#1D4ED8] font-bold">{card.strongs}</span>
                              <span className={txtSub}>{card.ref}</span>
                            </div>
                            <div className="flex items-baseline justify-between gap-2 mt-0.5">
                              <span className="text-[16px] font-bold">{card.inflected}</span>
                              <span className="text-[12px] font-bold text-[#0F766E]">{card.kor}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 자유 메모 */}
                  <div className={`flex-1 flex flex-col pt-2 border-t ${hairline} space-y-1.5`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-mono font-bold tracking-wider uppercase ${txtSub}`}>
                        FREE NOTE
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewMode('sketch')}
                        className="text-[11px] font-bold text-[#B45309] flex items-center gap-1 cursor-pointer"
                      >
                        <PenTool className="w-3 h-3" /> 그림일기 그리기 →
                      </button>
                    </div>
                    <textarea
                      rows={5}
                      value={diaryData.freeMemo}
                      onChange={(e) => saveDiaryData((p) => ({ ...p, freeMemo: e.target.value }))}
                      onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'freeMemo')}
                      placeholder="오늘의 생각과 묵상을 자유롭게 기록하세요 ('창1:1' + 스페이스바 말씀 호출 / Ctrl+V 스티커)"
                      className="flex-1 w-full min-w-0 bg-transparent text-[13.5px] leading-[1.85] outline-none resize-none select-text"
                    />
                  </div>
                </section>
              </div>
            )}

            {/* =========================================================== */}
            {/* VIEW C: Apple Paper 스타일 그림일기 스튜디오 */}
            {/* =========================================================== */}
            {viewMode === 'sketch' && (
              <div className="flex-1 flex flex-col relative overflow-hidden">
                {/* 그림일기 상단 미니멀 제목 라인 */}
                <div className={`px-4 sm:px-7 py-2.5 border-b ${hairline} flex items-center justify-between gap-3 z-20`}>
                  <input
                    type="text"
                    value={sketchTitle}
                    onChange={(e) => {
                      setSketchTitle(e.target.value);
                      saveSketchMeta(e.target.value, sketchCaption);
                    }}
                    placeholder={`${dateInfo.month}월 ${dateInfo.day}일 그림일기 제목...`}
                    style={{ fontFamily: "'Georgia', serif" }}
                    className="flex-1 min-w-0 bg-transparent text-[16px] sm:text-[18px] font-bold outline-none select-text"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleUndoSketch}
                      disabled={sketchUndoStack.length === 0}
                      className={`p-1.5 rounded-lg border ${hairline} ${subtleBg} disabled:opacity-35 cursor-pointer`}
                      title="실행 취소"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleClearSketch}
                      className={`px-2.5 py-1 rounded-lg border ${hairline} ${subtleBg} text-[11px] font-semibold cursor-pointer`}
                    >
                      초기화
                    </button>
                  </div>
                </div>

                {/* 그림일기 메인 드로잉 캔버스 */}
                <div className="flex-1 relative overflow-hidden touch-none">
                  <canvas
                    ref={sketchCanvasRef}
                    width={1480}
                    height={820}
                    onPointerDown={handleSketchPointerDown}
                    onPointerMove={handleSketchPointerMove}
                    onPointerUp={handleSketchPointerUp}
                    onPointerCancel={handleSketchPointerUp}
                    className="w-full h-full cursor-crosshair"
                  />
                </div>

                {/* 그림일기 한 줄 캡션 */}
                <div className={`px-4 sm:px-7 py-2 border-t ${hairline} z-20`}>
                  <input
                    type="text"
                    value={sketchCaption}
                    onChange={(e) => {
                      setSketchCaption(e.target.value);
                      saveSketchMeta(sketchTitle, e.target.value);
                    }}
                    placeholder="오늘 그린 장면에 대한 한 줄 기록..."
                    className="w-full bg-transparent text-[13px] outline-none select-text"
                  />
                </div>

                {/* ★ Apple Paper 스타일 하단 플로팅 화구 트레이 */}
                <div className={`px-3 py-2 border-t ${hairline} ${barBg} flex items-center justify-between gap-3 overflow-x-auto hide-scrollbar z-30`}>
                  <div className="flex items-center gap-1 shrink-0">
                    {PAPER_BRUSHES.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSketchTool(b.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                          sketchTool === b.id
                            ? 'bg-[#24211E] text-white dark:bg-[#F4F3EF] dark:text-[#141519] -translate-y-0.5 shadow-sm'
                            : `${subtleBg} ${txtSub}`
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {/* 잉크 팔레트 */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {STATIONERY_INKS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setSketchColor(c);
                          if (sketchTool === 'eraser') setSketchTool('fountain');
                        }}
                        style={{ backgroundColor: c }}
                        className={`w-5 h-5 rounded-full cursor-pointer border-2 transition-transform ${
                          sketchColor === c && sketchTool !== 'eraser' ? 'border-amber-400 scale-120' : 'border-transparent'
                        }`}
                      />
                    ))}
                  </div>

                  {/* 굵기 조절 */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {[2, 4, 7].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSketchSize(sz)}
                        className={`w-6 h-6 rounded-full flex items-center justify-center border cursor-pointer ${
                          sketchSize === sz ? 'border-[#B45309] bg-[#B45309]/15' : hairline
                        }`}
                      >
                        <span
                          className="rounded-full bg-current"
                          style={{ width: sz + 2, height: sz + 2 }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* =========================================================== */}
            {/* 커스텀 스티커 레이어 (캡처 3번 스타일 파란색 바운딩 박스 핸들) */}
            {/* =========================================================== */}
            {viewMode !== 'monthly' &&
              placedStickers.map((stk) => {
                const isSel = selectedStickerId === stk.id;
                return (
                  <div
                    key={stk.id}
                    style={{
                      left: `${stk.x}%`,
                      top: `${stk.y}%`,
                      width: stk.size,
                      transform: `translate(-50%, -50%) rotate(${stk.rot || 0}deg)`
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedStickerId(stk.id);
                      setDraggingSticker({ id: stk.id });
                    }}
                    className={`absolute z-30 touch-none cursor-grab active:cursor-grabbing ${
                      isSel ? 'ring-2 ring-[#3B82F6] rounded-md' : ''
                    }`}
                  >
                    <img src={stk.src} alt="sticker" draggable={false} className="w-full h-auto pointer-events-none drop-shadow-sm" />
                    {isSel && (
                      <>
                        {/* 파란색 모서리 바운딩 도트 */}
                        <span className="w-2 h-2 rounded-full bg-white border-2 border-[#3B82F6] absolute -top-1 -left-1" />
                        <span className="w-2 h-2 rounded-full bg-white border-2 border-[#3B82F6] absolute -top-1 -right-1" />
                        <span className="w-2 h-2 rounded-full bg-white border-2 border-[#3B82F6] absolute -bottom-1 -left-1" />
                        <span className="w-2 h-2 rounded-full bg-white border-2 border-[#3B82F6] absolute -bottom-1 -right-1" />

                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-full bg-[#1F1D1A] text-white shadow-lg"
                        >
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.max(44, stk.size - 16) })} className="p-0.5 cursor-pointer"><ZoomOut className="w-3 h-3" /></button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.min(260, stk.size + 16) })} className="p-0.5 cursor-pointer"><ZoomIn className="w-3 h-3" /></button>
                          <button type="button" onClick={() => updatePlacedSticker(stk.id, { rot: ((stk.rot || 0) + 15) % 360 })} className="p-0.5 cursor-pointer"><RotateCw className="w-3 h-3" /></button>
                          <button type="button" onClick={() => removePlacedSticker(stk.id)} className="p-0.5 text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
          </div>

          {/* =============================================================== */}
          {/* 노트 우측 측면 인덱스 탭 (1~12월 퀵 점프, 캡처 5번 스테이셔너리 감성) */}
          {/* =============================================================== */}
          <aside className="hidden lg:flex flex-col justify-between py-3 pl-1 shrink-0 w-8 z-20">
            {Array.from({ length: 12 }, (_, i) => {
              const mNum = i + 1;
              const isCurrM = dateInfo.monthNum === mNum;
              return (
                <button
                  key={mNum}
                  type="button"
                  onClick={() => handleJumpMonth(mNum)}
                  className={`flex-1 my-[1.5px] rounded-r-md border-y border-r text-[10px] font-mono font-bold flex items-center justify-center cursor-pointer transition-all ${
                    isCurrM
                      ? 'bg-[#B45309] border-[#B45309] text-white w-8 shadow-sm'
                      : `${barBg} ${hairline} ${txtSub} w-6 hover:w-7`
                  }`}
                  title={`${mNum}월로 이동`}
                >
                  {mNum}
                </button>
              );
            })}
          </aside>
        </div>
      </div>

      {/* 커스텀 스티커 보관함 바텀 드로어 */}
      {showStickerDrawer && (
        <div className={`shrink-0 border-t ${hairline} ${barBg} p-3 z-40 space-y-2`}>
          <div className="max-w-[1520px] mx-auto flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold truncate">나만의 커스텀 스티커 (PNG/사진 등록 · Ctrl+V)</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => stickerInputRef.current?.click()}
                className="px-3 py-1 rounded-lg bg-[#0F766E] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> 스티커 추가
              </button>
              <button type="button" onClick={() => setShowStickerDrawer(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="max-w-[1520px] mx-auto flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
            {stickerLibrary.length === 0 ? (
              <p className={`text-[12px] ${txtSub} py-1.5`}>배경이 투명한 PNG나 원하는 이미지를 등록해 나만의 스티커팩을 만들어보세요.</p>
            ) : (
              stickerLibrary.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={() => placeStickerOnPage(stk.src)}
                  className={`w-14 h-14 rounded-xl border ${hairline} ${subtleBg} p-1 shrink-0 overflow-hidden cursor-pointer hover:border-[#B45309]`}
                >
                  <img src={stk.src} alt="" className="w-full h-full object-contain" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* 원어 단어카드 상세 팝업 */}
      {selectedWordCard && (
        <div onClick={() => setSelectedWordCard(null)} className="absolute inset-0 z-[155] bg-black/55 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border ${hairline} ${barBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-mono font-bold text-[#1D4ED8]">{selectedWordCard.strongs} · {selectedWordCard.ref}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => speakWordCardAudio(selectedWordCard.inflected, selectedWordCard.isOT)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}>
                  <Volume2 className="w-4 h-4 text-[#1D4ED8]" />
                </button>
                <button type="button" onClick={() => setSelectedWordCard(null)} className={`p-1.5 rounded-lg ${subtleBg} cursor-pointer`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className={`p-3 rounded-xl ${subtleBg} text-center space-y-1`}>
              <span className="text-[26px] font-bold block">{selectedWordCard.inflected}</span>
              <span className="text-[15px] font-bold text-[#0F766E] block">{selectedWordCard.kor} ({selectedWordCard.eng})</span>
            </div>
            <div className={`p-3 rounded-xl border ${hairline} text-[12.5px] space-y-1`}>
              <p><span className={txtSub}>원형: </span><b>{selectedWordCard.lemma}</b></p>
              {selectedWordCard.grammar && <p><span className={txtSub}>문법: </span>{selectedWordCard.grammar}</p>}
            </div>
            <button type="button" onClick={() => handleRemoveWordCard(selectedWordCard.id)} className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-500 text-[12px] font-bold cursor-pointer">
              이 단어카드 삭제
            </button>
          </div>
        </div>
      )}

      {/* 과거 일기 통합 검색 모달 */}
      {showSearchModal && (
        <div onClick={() => setShowSearchModal(false)} className="absolute inset-0 z-[150] bg-black/55 flex items-start justify-center p-4 pt-16">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border ${hairline} ${barBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center gap-2">
              <Search className={`w-4 h-4 ${txtSub} shrink-0`} />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="과거 감사, 그림일기, 말씀 검색..."
                className="flex-1 min-w-0 bg-transparent text-[13.5px] outline-none select-text"
              />
              <button type="button" onClick={() => setShowSearchModal(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1.5 hide-scrollbar">
              {!searchQuery.trim() ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>검색어를 입력하면 기록된 날짜를 찾아줍니다.</p>
              ) : searchResults.length === 0 ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>일치하는 기록이 없습니다.</p>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={res.date}
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      setViewMode('daily');
                      handleFlipPage(res.date);
                    }}
                    className={`w-full p-2.5 rounded-xl border ${hairline} ${subtleBg} text-left space-y-0.5 cursor-pointer hover:border-[#B45309]`}
                  >
                    <span className="text-[11.5px] font-mono font-bold text-[#B45309] block">{res.date}</span>
                    <span className="text-[12.5px] line-clamp-2 block">{res.snippet}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모바일 전용: 고정 기도·감사 팝업 */}
      {showRecurringModal && (
        <div onClick={() => setShowRecurringModal(false)} className="absolute inset-0 z-[150] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${hairline} ${barBg} p-4 space-y-3 max-h-[80%] flex flex-col`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#6D28D9] flex items-center gap-1.5">
                <Pin className="w-4 h-4" /> 꾸준한 고정 기도 · 감사
              </span>
              <button type="button" onClick={() => setShowRecurringModal(false)} className={`p-1 rounded-lg ${subtleBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-1.5">
              <select value={newRecType} onChange={(e) => setNewRecType(e.target.value)} className={`px-2 h-9 rounded-xl text-[12px] font-bold border ${hairline} ${subtleBg} outline-none shrink-0`}>
                <option value="prayers">기도</option>
                <option value="thanks">감사</option>
              </select>
              <input
                type="text"
                value={newRecInput}
                onChange={(e) => setNewRecInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()}
                placeholder="매일 드릴 기도/감사 입력..."
                className={`flex-1 min-w-0 h-9 px-3 rounded-xl text-[13px] border ${hairline} ${subtleBg} outline-none select-text`}
              />
              <button type="button" onClick={handleAddRecurringItem} className="px-3 h-9 rounded-xl bg-[#6D28D9] text-white text-[12px] font-bold cursor-pointer shrink-0">
                추가
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 hide-scrollbar">
              {[
                ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers' })),
                ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks' }))
              ].map((item) => (
                <div key={item.id} className={`p-2.5 rounded-xl border ${hairline} ${subtleBg} flex items-center justify-between gap-2 text-[13px]`}>
                  <span className="break-keep">
                    <b className={item._t === 'prayers' ? 'text-[#6D28D9] mr-1.5' : 'text-[#B45309] mr-1.5'}>
                      [{item._t === 'prayers' ? '기도' : '감사'}]
                    </b>
                    {item.text}
                  </span>
                  <button type="button" onClick={() => handleRemoveRecurringItem(item._t, item.id)} className="text-rose-500 p-1 cursor-pointer shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}