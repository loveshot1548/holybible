// src/components/ThanksDiaryBook.js
// 글로벌 상용급 스프링 감사 다이어리 (원어 단어카드 연동 · 사이드바 능동형 정렬 · 풀사이즈 노트 · 실사 SVG 메탈 스프링 · 진짜 3D 책장 넘김 · 월간 캘린더 · 통합 검색 · Top 3 · 손글씨 변환 · 10종 필기)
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
  GripVertical,
  Pin,
  Wand2,
  CalendarCheck,
  Calendar as CalendarIcon,
  Search,
  Target,
  Volume2,
  BookOpen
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
// 1. 암호화 · 성경 자동완성 · 손글씨 획 인식 · 원어 발음 엔진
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

async function recognizeKoreanStrokes(strokes, width, height) {
  if (!strokes || strokes.length === 0) return [];
  const ink = strokes.map((s) => [s.xs, s.ys, s.ts]);
  const res = await fetch(
    'https://www.google.com/inputtools/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        options: 'enable_pre_space',
        requests: [
          {
            writing_guide: {
              writing_area_width: Math.round(width),
              writing_area_height: Math.round(height)
            },
            ink,
            language: 'ko'
          }
        ]
      })
    }
  );
  if (!res.ok) throw new Error('Handwriting API error');
  const data = await res.json();
  return data?.[0] === 'SUCCESS' && Array.isArray(data?.[1]?.[0]?.[1]) ? data[1][0][1] : [];
}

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
  const daysEn = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const daysKo = ['일', '월', '화', '수', '목', '금', '토'];
  return {
    year: y,
    month: String(m).padStart(2, '0'),
    day: String(d).padStart(2, '0'),
    dowEn: daysEn[dt.getDay()],
    dowKo: daysKo[dt.getDay()],
    isWeekend: dt.getDay() === 0 || dt.getDay() === 6
  };
};

const compressStickerImage = (file, maxDim = 340) =>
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
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });

// =====================================================================
// 2. 상수 정의 (목적별 분류 · 종이 질감 · 브러시/어노테이션 · 기본 블록 순서)
// =====================================================================
const PURPOSE_CATEGORIES = [
  { id: 'family', label: '가정', color: '#EA580C' },
  { id: 'church', label: '교회·사역', color: '#2563EB' },
  { id: 'health', label: '건강', color: '#059669' },
  { id: 'work', label: '일·학업', color: '#7C3AED' },
  { id: 'relation', label: '관계', color: '#E11D48' },
  { id: 'spirit', label: '영성', color: '#0D9488' }
];

const PAPER_STYLES = [
  { id: 'white', label: '흰종이' },
  { id: 'grid', label: '모눈' },
  { id: 'lined', label: '라인' },
  { id: 'hanji', label: '한지' }
];

const PRO_DRAW_TOOLS = [
  { id: 'type', label: '타이핑' },
  { id: 'pen', label: '볼펜' },
  { id: 'signpen', label: '사인펜' },
  { id: 'highlight', label: '하이라이트' },
  { id: 'underline', label: '밑줄' },
  { id: 'arrow', label: '화살표' },
  { id: 'pigtail', label: '돼지꼬리' },
  { id: 'watercolor', label: '수채화' },
  { id: 'pencil', label: '색연필' },
  { id: 'eraser', label: '지우개' }
];

const INK_COLORS = [
  '#1C1917', '#57534E', '#E11D48', '#EA580C',
  '#D97706', '#059669', '#0D9488', '#2563EB',
  '#7C3AED', '#DB2777'
];

const DEFAULT_LEFT_BLOCKS = ['spirit', 'dailyThanks', 'top3', 'graceQuote'];
const DEFAULT_RIGHT_BLOCKS = ['recurring', 'dailyPrayer', 'wordCards', 'memoHandwriting'];

const HANJI_NOISE_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.09'/%3E%3C/svg%3E";

// =====================================================================
// 3. 실사급 3D 메탈 더블링 스프링 SVG 컴포넌트
// =====================================================================
const RealisticSpiralSpine = ({ isDark }) => (
  <div className="hidden lg:flex flex-col justify-evenly items-center absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[54px] z-30 pointer-events-none">
    {Array.from({ length: 16 }, (_, i) => (
      <svg
        key={i}
        width="54"
        height="26"
        viewBox="0 0 54 26"
        className="overflow-visible"
        style={{ filter: 'drop-shadow(0px 3px 2.5px rgba(0, 0, 0, 0.34))' }}
      >
        <defs>
          <linearGradient id={`metalWire_${i}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#27272A' : '#3F3F46'} />
            <stop offset="22%" stopColor={isDark ? '#71717A' : '#A1A1AA'} />
            <stop offset="46%" stopColor="#FFFFFF" />
            <stop offset="62%" stopColor={isDark ? '#A1A1AA' : '#D4D4D8'} />
            <stop offset="84%" stopColor={isDark ? '#3F3F46' : '#52525B'} />
            <stop offset="100%" stopColor="#18181B" />
          </linearGradient>
          <radialGradient id={`punchHole_${i}`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor={isDark ? '#050608' : '#2C261F'} />
            <stop offset="70%" stopColor={isDark ? '#0F1116' : '#665C4E'} />
            <stop offset="100%" stopColor={isDark ? '#262A34' : '#B5A996'} />
          </radialGradient>
        </defs>

        <rect x="2.5" y="6.5" width="9" height="12" rx="3.2" fill={`url(#punchHole_${i})`} />
        <rect x="42.5" y="6.5" width="9" height="12" rx="3.2" fill={`url(#punchHole_${i})`} />

        <path
          d="M 6.5 10.5 C 14 4.2, 40 4.2, 47.5 10.5"
          fill="none"
          stroke={`url(#metalWire_${i})`}
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path
          d="M 15 6.8 C 22 5.2, 32 5.2, 39 6.8"
          fill="none"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        <path
          d="M 6.5 16.5 C 14 10.2, 40 10.2, 47.5 16.5"
          fill="none"
          stroke={`url(#metalWire_${i})`}
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M 15 12.8 C 22 11.3, 32 11.3, 39 12.8"
          fill="none"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
      </svg>
    ))}
  </div>
);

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
  const [paperStyle, setPaperStyle] = useState(() => {
    try { return localStorage.getItem('thanks_book_paper_style') || 'grid'; } catch { return 'grid'; }
  });
  const [flipState, setFlipState] = useState('');
  const [activeTool, setActiveTool] = useState('type');
  const [brushColor, setBrushColor] = useState('#1C1917');
  const [brushSize, setBrushSize] = useState(3);
  const [showStickerDrawer, setShowStickerDrawer] = useState(false);
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [calMonthDate, setCalMonthDate] = useState(() => {
    const [y, m] = (initialDate || todayYmd).split('-').map(Number);
    return { y, m };
  });
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('all');
  const [toastMsg, setToastMsg] = useState('');

  // 원어 단어카드 연동 상태
  const [wordCards, setWordCards] = useState([]);
  const [selectedWordCard, setSelectedWordCard] = useState(null);

  const [leftOrder, setLeftOrder] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('thanks_book_left_order_v3') || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        return DEFAULT_LEFT_BLOCKS.every((b) => saved.includes(b)) ? saved : DEFAULT_LEFT_BLOCKS;
      }
    } catch (_) {}
    return DEFAULT_LEFT_BLOCKS;
  });
  const [rightOrder, setRightOrder] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('thanks_book_right_order_v3') || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        return DEFAULT_RIGHT_BLOCKS.every((b) => saved.includes(b)) ? saved : DEFAULT_RIGHT_BLOCKS;
      }
    } catch (_) {}
    return DEFAULT_RIGHT_BLOCKS;
  });
  const dragBlockRef = useRef(null);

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

  const [personalPrayers, setPersonalPrayers] = useState([]);
  const [newPrayerInput, setNewPrayerInput] = useState('');
  const [newPrayerPurpose, setNewPrayerPurpose] = useState('spirit');

  const [linkedSpiritData, setLinkedSpiritData] = useState({
    qtTitle: '', qtRef: '', qtSummary: '',
    sermonTitle: '', sermonRef: '', sermonConviction: '',
    routines: []
  });

  const [showHandwritingPad, setShowHandwritingPad] = useState(false);
  const hwCanvasRef = useRef(null);
  const [hwStrokes, setHwStrokes] = useState([]);
  const hwCurrStrokeRef = useRef(null);
  const hwStartTimeRef = useRef(0);
  const [hwRecognizing, setHwRecognizing] = useState(false);
  const [hwResult, setHwResult] = useState('');
  const [hwCandidates, setHwCandidates] = useState([]);

  const [stickerLibrary, setStickerLibrary] = useState(() => {
    try { return JSON.parse(localStorage.getItem('diary_custom_sticker_lib_v1') || '[]'); } catch { return []; }
  });
  const [placedStickers, setPlacedStickers] = useState([]);
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const [draggingSticker, setDraggingSticker] = useState(null);

  const drawCanvasRef = useRef(null);
  const spreadContainerRef = useRef(null);
  const stickerInputRef = useRef(null);
  const isDrawingRef = useRef(false);
  const startPtRef = useRef(null);
  const lastPtRef = useRef(null);
  const snapshotBeforeShapeRef = useRef(null);
  const [drawUndoStack, setDrawUndoStack] = useState([]);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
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

  const handleRemoveWordCard = useCallback((cardId) => {
    setWordCards((prev) => {
      const next = prev.filter((c) => c.id !== cardId);
      try {
        localStorage.setItem(`thanks_book_word_cards_${currentDate}`, JSON.stringify(next));
      } catch (_) {}
      return next;
    });
    setSelectedWordCard((curr) => (curr && curr.id === cardId ? null : curr));
    showToast('원어 단어카드가 삭제되었습니다.');
  }, [currentDate, showToast]);

  // 원어성경에서 단어카드 삽입 시 실시간 동기화
  useEffect(() => {
    if (!isOpen) return;
    const onStorageSync = () => {
      loadWordCardsForDate(currentDate);
      loadPersonalPrayers();
    };
    window.addEventListener('storage', onStorageSync);
    return () => window.removeEventListener('storage', onStorageSync);
  }, [isOpen, currentDate, loadWordCardsForDate, loadPersonalPrayers]);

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
      }
    } catch (_) {}

    try {
      const savedStk = JSON.parse(localStorage.getItem(`thanks_book_stickers_${currentDate}`) || '[]');
      setPlacedStickers(Array.isArray(savedStk) ? savedStk : []);
      setSelectedStickerId(null);
    } catch { setPlacedStickers([]); }

    setDrawUndoStack([]);
    const canvas = drawCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const savedInk = localStorage.getItem(`thanks_book_ink_${currentDate}`);
      if (savedInk) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        img.src = savedInk;
      }
    }
  }, [isOpen, currentDate, initialDate, currDay, loadPersonalPrayers, loadWordCardsForDate]);

  const saveDiaryData = useCallback(
    (updater) => {
      setDiaryData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          localStorage.setItem(`thanks_book_page_${currentDate}`, JSON.stringify(next));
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
        } catch (_) {}
        return next;
      });
    },
    [currentDate, initialDate, updateDay, currDay?.checks]
  );

  const completionPct = useMemo(() => {
    let score = 0;
    if (diaryData.thanksItems.some((i) => i.text.trim())) score += 35;
    if (diaryData.graceQuote.trim()) score += 15;
    const mcCount = diaryData.mcheyneDone.filter(Boolean).length;
    score += Math.round((mcCount / 4) * 25);
    const t3Done = (diaryData.top3 || []).filter((t) => t.text.trim() && t.done).length;
    const t3Total = Math.max(1, (diaryData.top3 || []).filter((t) => t.text.trim()).length);
    score += Math.round((t3Done / t3Total) * 25);
    return Math.min(100, score);
  }, [diaryData]);

  const recordedDatesSet = useMemo(() => {
    const set = new Set();
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('thanks_book_page_')) {
          const val = JSON.parse(localStorage.getItem(k) || 'null');
          if (val && (val.thanksItems?.some((x) => (x.text || x || '').trim()) || val.freeMemo?.trim() || val.graceQuote?.trim())) {
            set.add(k.replace('thanks_book_page_', ''));
          }
        }
      }
    } catch (_) {}
    return set;
  }, [showCalendarModal, diaryData]);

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
        const combined = `${thanksTxt} ${val.graceQuote || ''} ${val.freeMemo || ''}`;
        if (combined.toLowerCase().includes(q)) {
          results.push({ date: dStr, snippet: combined.trim().slice(0, 95) });
        }
      }
    } catch (_) {}
    return results.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [searchQuery, showSearchModal]);

  const handleAutoFillFromSchedule = () => {
    let addedCount = 0;
    saveDiaryData((prev) => {
      let nextQuote = prev.graceQuote;
      let nextMemo = prev.freeMemo;
      const nextThanks = [...prev.thanksItems];

      if (!nextQuote && (linkedSpiritData.qtSummary || linkedSpiritData.sermonConviction)) {
        nextQuote = linkedSpiritData.qtSummary || linkedSpiritData.sermonConviction;
        addedCount++;
      }
      if (linkedSpiritData.routines.length > 0) {
        const routineBlock = `[오늘의 일정·실천]\n${linkedSpiritData.routines.map((r) => `• ${r}`).join('\n')}`;
        if (!nextMemo.includes('[오늘의 일정·실천]')) {
          nextMemo = nextMemo ? `${nextMemo}\n\n${routineBlock}` : routineBlock;
          addedCount++;
        }
      }
      if (linkedSpiritData.qtTitle && !nextThanks.some((t) => t.text.includes(linkedSpiritData.qtTitle))) {
        nextThanks.unshift({
          id: `auto_${Date.now()}`,
          text: `오늘 말씀(${linkedSpiritData.qtRef || linkedSpiritData.qtTitle}) 주심에 감사`,
          purpose: 'spirit'
        });
        addedCount++;
      }
      return { ...prev, graceQuote: nextQuote, freeMemo: nextMemo, thanksItems: nextThanks };
    });
    showToast(addedCount > 0 ? `일정·말씀 ${addedCount}개 항목이 빈 칸에 자동 채워졌습니다.` : '이미 오늘의 일정과 말씀이 채워져 있습니다.');
  };

  const handleBlockDrop = (side, targetBlockId) => {
    const dragged = dragBlockRef.current;
    if (!dragged || dragged.side !== side || dragged.id === targetBlockId) return;
    const setter = side === 'left' ? setLeftOrder : setRightOrder;
    const storageKey = side === 'left' ? 'thanks_book_left_order_v3' : 'thanks_book_right_order_v3';
    setter((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(dragged.id);
      const toIdx = next.indexOf(targetBlockId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, dragged.id);
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch (_) {}
      return next;
    });
    dragBlockRef.current = null;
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
    showToast(`[${resolved.label}] 개역개정 4판 말씀이 자동 삽입되었습니다.`);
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
      showToast('일일 기도가 개인기도함에 연동 저장되었습니다.');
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
    showToast(newRecType === 'prayers' ? '꾸준한 기도에 고정되었습니다.' : '꾸준한 감사에 고정되었습니다.');
  };

  const handleRemoveRecurringItem = (type, id) => {
    saveRecurring((prev) => ({
      ...prev,
      [type]: (prev[type] || []).filter((item) => item.id !== id)
    }));
  };

  const handleFlipPage = useCallback((deltaOrYmd) => {
    if (flipState) return;
    const isDirect = typeof deltaOrYmd === 'string';
    const nextYmd = isDirect ? deltaOrYmd : addDaysToYmd(currentDate, deltaOrYmd);
    if (nextYmd === currentDate) return;
    const dir = nextYmd > currentDate ? 'next' : 'prev';

    setFlipState(dir);
    setTimeout(() => setCurrentDate(nextYmd), 300);
    setTimeout(() => setFlipState(''), 640);
  }, [flipState, currentDate]);

  // =====================================================================
  // 4. 손글씨 -> 텍스트 변환 미니 패드
  // =====================================================================
  const redrawHwCanvas = (list) => {
    const c = hwCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, c.width, c.height);
    list.forEach((st) => {
      if (!st.xs.length) return;
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3.5;
      ctx.moveTo(st.xs[0], st.ys[0]);
      for (let i = 1; i < st.xs.length; i++) ctx.lineTo(st.xs[i], st.ys[i]);
      ctx.stroke();
    });
  };

  useEffect(() => {
    if (showHandwritingPad) redrawHwCanvas(hwStrokes);
  }, [showHandwritingPad, hwStrokes]);

  const handleHwPointerDown = (e) => {
    const c = hwCanvasRef.current;
    if (!c) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    hwStartTimeRef.current = Date.now();
    hwCurrStrokeRef.current = { xs: [Math.round(x)], ys: [Math.round(y)], ts: [0] };
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 3.5;
  };

  const handleHwPointerMove = (e) => {
    if (!hwCurrStrokeRef.current || !hwCanvasRef.current) return;
    const c = hwCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    hwCurrStrokeRef.current.xs.push(Math.round(x));
    hwCurrStrokeRef.current.ys.push(Math.round(y));
    hwCurrStrokeRef.current.ts.push(Date.now() - hwStartTimeRef.current);
    const ctx = c.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleHwPointerUp = (e) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    if (hwCurrStrokeRef.current) {
      const done = hwCurrStrokeRef.current;
      hwCurrStrokeRef.current = null;
      setHwStrokes((prev) => [...prev, done]);
    }
  };

  const handleRunHwConvert = async () => {
    const c = hwCanvasRef.current;
    if (!c || hwStrokes.length === 0) return showToast('먼저 펜으로 글씨를 써 주세요.');
    setHwRecognizing(true);
    try {
      const cands = await recognizeKoreanStrokes(hwStrokes, c.width, c.height);
      if (cands.length > 0) {
        setHwResult(cands[0]);
        setHwCandidates(cands.slice(0, 4));
      } else {
        showToast('인식된 글자가 없습니다.');
      }
    } catch {
      showToast('손글씨 변환 중 오류가 발생했습니다.');
    } finally {
      setHwRecognizing(false);
    }
  };

  const handleInsertHwResult = (dest) => {
    const txt = hwResult.trim();
    if (!txt) return;
    if (dest === 'thanks') {
      saveDiaryData((p) => ({
        ...p,
        thanksItems: [{ id: `hw_${Date.now()}`, text: txt, purpose: 'spirit' }, ...p.thanksItems]
      }));
      showToast('손글씨가 오늘의 감사에 삽입되었습니다.');
    } else if (dest === 'prayer') {
      setNewPrayerInput(txt);
      showToast('기도 입력창에 채워졌습니다. [등록]을 눌러주세요.');
    } else {
      saveDiaryData((p) => ({ ...p, freeMemo: p.freeMemo ? `${p.freeMemo}\n${txt}` : txt }));
      showToast('손글씨가 자유 메모에 삽입되었습니다.');
    }
    setHwStrokes([]);
    setHwResult('');
    setHwCandidates([]);
  };

  // =====================================================================
  // 5. 스티커 & 10종 정밀 드로잉 엔진
  // =====================================================================
  const addImageFileToStickerLib = useCallback(
    async (file) => {
      try {
        const dataUrl = await compressStickerImage(file);
        setStickerLibrary((prev) => {
          const next = [{ id: `stk_${Date.now()}`, src: dataUrl }, ...prev].slice(0, 30);
          try { localStorage.setItem('diary_custom_sticker_lib_v1', JSON.stringify(next)); } catch {}
          return next;
        });
        setPlacedStickers((prev) => {
          const next = [...prev, { id: `pl_${Date.now()}`, src: dataUrl, x: 52, y: 45, size: 96, rot: 0 }];
          try { localStorage.setItem(`thanks_book_stickers_${currentDate}`, JSON.stringify(next)); } catch {}
          return next;
        });
        showToast('스티커가 등록되고 다이어리에 붙었습니다.');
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
    const newItem = { id: `pl_${Date.now()}`, src, x: 55, y: 40, size: 96, rot: 0 };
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

  const getCanvasPoint = (e) => {
    const c = drawCanvasRef.current;
    if (!c) return { x: 0, y: 0, pressure: 0.5 };
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.55
    };
  };

  const saveInkToStorage = useCallback(() => {
    const c = drawCanvasRef.current;
    if (!c) return;
    try { localStorage.setItem(`thanks_book_ink_${currentDate}`, c.toDataURL('image/png')); } catch (_) {}
  }, [currentDate]);

  const drawSmartAnnotation = (ctx, tool, p1, p2, color, size) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'underline') {
      const y = p1.y;
      ctx.lineWidth = Math.max(2, size * 0.9);
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(p1.x, y);
      ctx.lineTo(p2.x, y);
      ctx.stroke();
    } else if (tool === 'highlight') {
      ctx.lineWidth = size * 6;
      ctx.globalAlpha = 0.24;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p1.y);
      ctx.stroke();
    } else if (tool === 'arrow') {
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const headLen = Math.max(12, size * 4.2);
      ctx.lineWidth = Math.max(2, size * 1.1);
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p2.x - headLen * Math.cos(angle - Math.PI / 6), p2.y - headLen * Math.sin(angle - Math.PI / 6));
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p2.x - headLen * Math.cos(angle + Math.PI / 6), p2.y - headLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
    } else if (tool === 'pigtail') {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const loopR = Math.min(26, Math.max(10, dist * 0.16));
      ctx.lineWidth = Math.max(2, size * 1.0);
      ctx.globalAlpha = 0.94;
      ctx.translate(p1.x, p1.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const mid = dist * 0.5;
      ctx.bezierCurveTo(mid * 0.6, -loopR * 1.3, mid + loopR, -loopR * 1.4, mid, 0);
      ctx.bezierCurveTo(mid - loopR, loopR * 1.2, mid + loopR * 0.8, loopR * 1.1, dist, 0);
      ctx.stroke();
      const head = Math.max(10, size * 3.2);
      ctx.beginPath();
      ctx.moveTo(dist, 0);
      ctx.lineTo(dist - head * 0.85, -head * 0.5);
      ctx.moveTo(dist, 0);
      ctx.lineTo(dist - head * 0.85, head * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  };

  const isShapeTool = ['arrow', 'pigtail', 'underline', 'highlight'].includes(activeTool);

  const handleDrawPointerDown = (e) => {
    if (activeTool === 'type') return;
    const c = drawCanvasRef.current;
    if (!c) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);

    setDrawUndoStack((prev) => [...prev.slice(-14), c.toDataURL('image/png')]);
    const pt = getCanvasPoint(e);
    startPtRef.current = pt;
    lastPtRef.current = pt;
    isDrawingRef.current = true;

    if (isShapeTool) {
      snapshotBeforeShapeRef.current = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    } else if (activeTool === 'eraser') {
      const ctx = c.getContext('2d');
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, brushSize * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const handleDrawPointerMove = (e) => {
    if (!isDrawingRef.current || activeTool === 'type') return;
    const c = drawCanvasRef.current;
    if (!c || !lastPtRef.current) return;
    const pt = getCanvasPoint(e);
    const prev = lastPtRef.current;
    const ctx = c.getContext('2d');

    if (isShapeTool && snapshotBeforeShapeRef.current && startPtRef.current) {
      ctx.putImageData(snapshotBeforeShapeRef.current, 0, 0);
      drawSmartAnnotation(ctx, activeTool, startPtRef.current, pt, brushColor, brushSize);
      lastPtRef.current = pt;
      return;
    }

    ctx.save();
    if (activeTool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineWidth = brushSize * 6.5;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (activeTool === 'pen') {
      ctx.strokeStyle = brushColor;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.3, brushSize * 0.9 * (0.7 + pt.pressure * 0.6));
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (activeTool === 'signpen') {
      ctx.strokeStyle = brushColor;
      ctx.lineCap = 'round';
      ctx.lineWidth = brushSize * 2.2;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (activeTool === 'watercolor') {
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / 4));
      for (let i = 0; i <= steps; i++) {
        const tx = prev.x + ((pt.x - prev.x) * i) / steps;
        const ty = prev.y + ((pt.y - prev.y) * i) / steps;
        const r = brushSize * (3.5 + Math.random() * 1.4);
        const grad = ctx.createRadialGradient(tx, ty, r * 0.15, tx, ty, r);
        grad.addColorStop(0, `${brushColor}12`);
        grad.addColorStop(0.75, `${brushColor}1C`);
        grad.addColorStop(1, `${brushColor}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tx, ty, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activeTool === 'pencil') {
      ctx.fillStyle = brushColor;
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
      const steps = Math.max(1, Math.ceil(dist / 1.6));
      for (let i = 0; i <= steps; i++) {
        const tx = prev.x + ((pt.x - prev.x) * i) / steps;
        const ty = prev.y + ((pt.y - prev.y) * i) / steps;
        for (let g = 0; g < 6; g++) {
          ctx.globalAlpha = 0.18 + Math.random() * 0.3;
          ctx.fillRect(
            tx + (Math.random() - 0.5) * brushSize * 2.8,
            ty + (Math.random() - 0.5) * brushSize * 2.8,
            1.35,
            1.35
          );
        }
      }
    }
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handleDrawPointerUp = (e) => {
    if (!isDrawingRef.current) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    isDrawingRef.current = false;
    startPtRef.current = null;
    lastPtRef.current = null;
    snapshotBeforeShapeRef.current = null;
    saveInkToStorage();
  };

  const handleUndoDraw = () => {
    const c = drawCanvasRef.current;
    if (!c || drawUndoStack.length === 0) return;
    const prevUrl = drawUndoStack[drawUndoStack.length - 1];
    setDrawUndoStack((s) => s.slice(0, -1));
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      saveInkToStorage();
    };
    img.src = prevUrl;
  };

  const paperInlineStyle = useMemo(() => {
    if (paperStyle === 'white') return { backgroundColor: isDark ? '#15171C' : '#FFFFFF' };
    if (paperStyle === 'grid') {
      const c = isDark ? 'rgba(255,255,255,0.055)' : 'rgba(168,155,134,0.22)';
      return {
        backgroundColor: isDark ? '#16181D' : '#FDFBF7',
        backgroundImage: `linear-gradient(to right, ${c} 1px, transparent 1px), linear-gradient(to bottom, ${c} 1px, transparent 1px)`,
        backgroundSize: '20px 20px'
      };
    }
    if (paperStyle === 'lined') {
      const c = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(148,163,184,0.28)';
      return {
        backgroundColor: isDark ? '#16181D' : '#FCFCFA',
        backgroundImage: `linear-gradient(to bottom, transparent 27px, ${c} 28px)`,
        backgroundSize: '100% 28px'
      };
    }
    return {
      backgroundColor: isDark ? '#1B1917' : '#F6F0E4',
      backgroundImage: `url("${HANJI_NOISE_URI}")`,
      backgroundSize: '180px 180px'
    };
  }, [paperStyle, isDark]);

  // ★ 모든 Hook은 반드시 if (!isOpen) return null; 위에 위치
  const calendarCells = useMemo(() => {
    const firstDay = new Date(calMonthDate.y, calMonthDate.m - 1, 1).getDay();
    const daysInMonth = new Date(calMonthDate.y, calMonthDate.m, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${calMonthDate.y}-${String(calMonthDate.m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ d, ymd });
    }
    return cells;
  }, [calMonthDate]);

  if (!isOpen) return null;

  const dateInfo = formatKoreanDateHeader(currentDate);
  const coverBg = isDark ? 'bg-[#0B0D11]' : 'bg-[#DED6C6]';
  const headerBg = isDark ? 'bg-[#14171D]' : 'bg-[#FAF7F2]';
  const borderCol = isDark ? 'border-[#272B35]' : 'border-[#DDD2BE]';
  const subBg = isDark ? 'bg-[#1E222B]/90' : 'bg-[#F3ECE0]/85';
  const txtMain = isDark ? 'text-[#F8FAFC]' : 'text-[#292524]';
  const txtSub = isDark ? 'text-[#94A3B8]' : 'text-[#78716C]';
  const isDrawMode = activeTool !== 'type';

  const getPurposeMeta = (pid) => PURPOSE_CATEGORIES.find((c) => c.id === pid) || PURPOSE_CATEGORIES[0];

  // =====================================================================
  // 6. 드래그 앤 드롭 가능한 모듈형 블록 렌더러
  // =====================================================================
  const renderBlockWrapper = (side, blockId, title, accentColor, rightHeader, children) => (
    <div
      key={blockId}
      draggable={!isDrawMode}
      onDragStart={() => { dragBlockRef.current = { side, id: blockId }; }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => handleBlockDrop(side, blockId)}
      className={`p-3 rounded-xl border ${borderCol} ${subBg} space-y-2 transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical className={`w-3.5 h-3.5 ${txtSub} cursor-grab shrink-0`} title="드래그하여 블록 순서 변경" />
          <span style={{ color: accentColor }} className="text-[12.5px] font-bold truncate">
            {title}
          </span>
        </div>
        {rightHeader}
      </div>
      {children}
    </div>
  );

  const renderBlockContent = (side, blockId) => {
    if (blockId === 'spirit') {
      return renderBlockWrapper(
        side,
        blockId,
        '오늘의 말씀 · 일정 자동 연동',
        '#0D9488',
        <button
          type="button"
          onClick={handleAutoFillFromSchedule}
          className="px-2 py-0.5 rounded-md bg-[#0D9488] text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <CalendarCheck className="w-3 h-3 shrink-0" /> 일정 자동 채우기
        </button>,
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className={`font-bold ${txtSub} whitespace-nowrap`}>맥체인 4장 체크</span>
            <div className="flex items-center gap-1 shrink-0">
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
                  className={`w-5 h-5 rounded text-[10px] font-mono font-bold flex items-center justify-center cursor-pointer border ${
                    done ? 'bg-[#0D9488] border-[#0D9488] text-white' : `${borderCol} ${txtSub}`
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className={`p-2 rounded-lg border ${borderCol} min-w-0`}>
              <span className="font-bold text-[#2563EB] block text-[10px]">QT 본문</span>
              <span className="font-semibold truncate block">{linkedSpiritData.qtRef || linkedSpiritData.qtTitle || '미기록'}</span>
            </div>
            <div className={`p-2 rounded-lg border ${borderCol} min-w-0`}>
              <span className="font-bold text-[#D97706] block text-[10px]">예배 설교</span>
              <span className="font-semibold truncate block">{linkedSpiritData.sermonTitle || linkedSpiritData.sermonRef || '미기록'}</span>
            </div>
          </div>
        </div>
      );
    }

    if (blockId === 'dailyThanks') {
      const filteredThanks = diaryData.thanksItems.filter(
        (it) => purposeFilter === 'all' || it.purpose === purposeFilter
      );
      return renderBlockWrapper(
        side,
        blockId,
        `일일 감사 노트 (${diaryData.thanksItems.filter((i) => i.text.trim()).length})`,
        '#D97706',
        <button
          type="button"
          onClick={() =>
            saveDiaryData((p) => ({
              ...p,
              thanksItems: [...p.thanksItems, { id: `t_${Date.now()}`, text: '', purpose: purposeFilter === 'all' ? 'family' : purposeFilter }]
            }))
          }
          className="text-[11px] font-bold text-[#D97706] flex items-center gap-0.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" /> 추가
        </button>,
        <div className="space-y-1.5">
          {filteredThanks.map((item) => {
            const pMeta = getPurposeMeta(item.purpose);
            return (
              <div key={item.id} className={`flex items-center gap-1.5 border-b border-dashed ${borderCol} pb-1.5`}>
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
                  placeholder="오늘 감사한 일..."
                  className="flex-1 min-w-0 bg-transparent text-[13px] font-medium outline-none select-text"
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
                    className={`p-0.5 ${txtSub} hover:text-rose-500 cursor-pointer shrink-0`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (blockId === 'top3') {
      return renderBlockWrapper(
        side,
        blockId,
        '오늘의 핵심 3가지 (Franklin Top 3)',
        '#E11D48',
        <span className="text-[10.5px] font-mono font-bold text-[#E11D48] shrink-0">
          {(diaryData.top3 || []).filter((x) => x.done && x.text.trim()).length}/3
        </span>,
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
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                  t.done ? 'bg-[#E11D48] border-[#E11D48] text-white' : borderCol
                }`}
              >
                {t.done && <Check className="w-3 h-3" />}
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
                placeholder={`핵심 우선순위 ${idx + 1}...`}
                className={`flex-1 min-w-0 bg-transparent text-[12.5px] font-medium outline-none select-text ${
                  t.done ? 'line-through opacity-60' : ''
                }`}
              />
            </div>
          ))}
        </div>
      );
    }

    if (blockId === 'graceQuote') {
      return renderBlockWrapper(
        side,
        blockId,
        '오늘의 은혜 한 줄 · 말씀 (요3:16 + 스페이스바)',
        '#0D9488',
        null,
        <input
          type="text"
          value={diaryData.graceQuote}
          onChange={(e) => saveDiaryData((p) => ({ ...p, graceQuote: e.target.value }))}
          onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'graceQuote')}
          placeholder="마음에 새긴 말씀이나 고백을 적어보세요..."
          className="w-full min-w-0 bg-transparent text-[13px] font-bold outline-none select-text"
        />
      );
    }

    if (blockId === 'recurring') {
      return (
        <div key={blockId} className="hidden lg:block">
          {renderBlockWrapper(
            side,
            blockId,
            '꾸준한 고정 기도 · 감사 (매일 유지)',
            '#7C3AED',
            <span className="text-[10px] font-bold text-[#7C3AED] shrink-0 whitespace-nowrap">고정 칸</span>,
            <div className="space-y-2">
              <div className="flex gap-1">
                <select
                  value={newRecType}
                  onChange={(e) => setNewRecType(e.target.value)}
                  className={`px-1.5 h-8 rounded-lg text-[11px] font-bold border ${borderCol} bg-transparent outline-none shrink-0`}
                >
                  <option value="prayers">고정 기도</option>
                  <option value="thanks">고정 감사</option>
                </select>
                <input
                  type="text"
                  value={newRecInput}
                  onChange={(e) => setNewRecInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()}
                  placeholder="매일 드릴 기도/감사 추가..."
                  className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg text-[12px] border ${borderCol} bg-transparent outline-none select-text`}
                />
                <button
                  type="button"
                  onClick={handleAddRecurringItem}
                  className="px-2.5 h-8 rounded-lg bg-[#7C3AED] text-white text-[11px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                >
                  고정
                </button>
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto hide-scrollbar">
                {[
                  ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers' })),
                  ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks' }))
                ].map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-1.5 text-[12px]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold shrink-0 ${item._t === 'prayers' ? 'bg-[#7C3AED]/15 text-[#7C3AED]' : 'bg-[#D97706]/15 text-[#D97706]'}`}>
                        {item._t === 'prayers' ? '기도' : '감사'}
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
          )}
        </div>
      );
    }

    if (blockId === 'dailyPrayer') {
      const filteredPrayers = personalPrayers.filter(
        (pr) => purposeFilter === 'all' || pr.purpose === purposeFilter
      );
      return renderBlockWrapper(
        side,
        blockId,
        `일일 기도 · 개인기도함 연동 (${personalPrayers.filter((p) => p.status !== 'answered').length})`,
        '#0D9488',
        null,
        <div className="space-y-2">
          <div className="flex gap-1">
            <select
              value={newPrayerPurpose}
              onChange={(e) => setNewPrayerPurpose(e.target.value)}
              className={`px-1.5 h-8 rounded-lg text-[11px] font-bold border ${borderCol} bg-transparent outline-none shrink-0`}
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
              placeholder="일일 기도제목 입력..."
              className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg text-[12.5px] border ${borderCol} bg-transparent outline-none select-text`}
            />
            <button
              type="button"
              onClick={handleAddPersonalPrayer}
              className="px-2.5 h-8 rounded-lg bg-[#0D9488] text-white text-[11.5px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
            >
              등록
            </button>
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto hide-scrollbar">
            {filteredPrayers.slice(0, 6).map((pr) => {
              const isAns = pr.status === 'answered';
              const pMeta = getPurposeMeta(pr.purpose);
              return (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => handleTogglePrayerAnswered(pr.id)}
                  className={`w-full p-1.5 rounded-lg border ${borderCol} flex items-center gap-1.5 text-left cursor-pointer`}
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isAns ? 'text-[#0D9488]' : `${txtSub} opacity-40`}`} />
                  <span style={{ color: pMeta.color }} className="text-[10px] font-bold shrink-0">[{pMeta.label}]</span>
                  <span className={`text-[12px] truncate ${isAns ? `${txtSub} line-through` : txtMain}`}>{pr.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (blockId === 'wordCards') {
      return renderBlockWrapper(
        side,
        blockId,
        `오늘의 원어 단어카드 (${wordCards.length})`,
        '#2563EB',
        <span className="text-[10px] font-bold text-[#2563EB] flex items-center gap-1 shrink-0 whitespace-nowrap">
          <BookOpen className="w-3 h-3" /> 원어성경 연동
        </span>,
        wordCards.length === 0 ? (
          <p className={`text-[11.5px] ${txtSub} leading-relaxed`}>
            원어성경에서 단어 터치 후 <b className="text-[#D97706]">[감사다이어리]</b> 버튼을 누르면 이곳에 원어 단어카드가 담깁니다.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {wordCards.map((card) => (
              <div
                key={card.id}
                onClick={() => setSelectedWordCard(card)}
                className={`p-2.5 rounded-xl border ${borderCol} ${headerBg} cursor-pointer hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-1`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#2563EB]/15 text-[#2563EB]">
                    {card.strongs}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakWordCardAudio(card.inflected, card.isOT);
                      }}
                      className={`p-0.5 ${txtSub} hover:text-[#2563EB] cursor-pointer`}
                      title="원어 발음 듣기"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveWordCard(card.id);
                      }}
                      className={`p-0.5 ${txtSub} hover:text-rose-500 cursor-pointer`}
                      title="카드 삭제"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <span
                    style={{
                      fontFamily: card.isOT ? "'SBL Hebrew', serif" : "'SBL Greek', serif",
                      direction: card.isOT ? 'rtl' : 'ltr'
                    }}
                    className="text-[19px] font-bold truncate"
                  >
                    {card.inflected}
                  </span>
                  <span className="text-[12.5px] font-bold text-[#0D9488] truncate">{card.kor}</span>
                </div>

                <div className={`flex items-center justify-between text-[10.5px] ${txtSub}`}>
                  <span className="font-mono truncate">{card.eng}</span>
                  <span className="shrink-0 ml-1">{card.ref}</span>
                </div>
              </div>
            ))}
          </div>
        )
      );
    }

    if (blockId === 'memoHandwriting') {
      return renderBlockWrapper(
        side,
        blockId,
        '자유 메모 · 손글씨 → 텍스트 변환',
        '#2563EB',
        <button
          type="button"
          onClick={() => setShowHandwritingPad((v) => !v)}
          className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${
            showHandwritingPad ? 'bg-[#2563EB] text-white' : `border ${borderCol} ${txtMain}`
          }`}
        >
          <Wand2 className="w-3 h-3 shrink-0" /> {showHandwritingPad ? '키보드 메모' : '손글씨 변환'}
        </button>,
        showHandwritingPad ? (
          <div className="space-y-2">
            <div className="w-full h-[130px] rounded-lg border border-slate-300 bg-white overflow-hidden touch-none">
              <canvas
                ref={hwCanvasRef}
                width={520}
                height={180}
                onPointerDown={handleHwPointerDown}
                onPointerMove={handleHwPointerMove}
                onPointerUp={handleHwPointerUp}
                className="w-full h-full cursor-crosshair"
              />
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <button type="button" onClick={() => setHwStrokes([])} className={`px-2 py-1 rounded text-[11px] font-bold border ${borderCol} cursor-pointer whitespace-nowrap`}>
                지우기
              </button>
              <button type="button" onClick={handleRunHwConvert} className="px-3 py-1 rounded bg-[#2563EB] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap">
                {hwRecognizing ? '변환 중...' : '텍스트로 변환'}
              </button>
            </div>
            {hwResult && (
              <div className="space-y-1.5 pt-1 border-t border-inherit">
                <div className="flex flex-wrap gap-1">
                  {hwCandidates.map((c, i) => (
                    <button key={i} type="button" onClick={() => setHwResult(c)} className={`px-2 py-0.5 rounded text-[11px] font-bold border ${hwResult === c ? 'bg-[#0D9488] text-white' : borderCol} cursor-pointer`}>
                      {c}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => handleInsertHwResult('memo')} className="px-2 py-1 rounded bg-[#2563EB] text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap">+ 메모</button>
                  <button type="button" onClick={() => handleInsertHwResult('thanks')} className="px-2 py-1 rounded bg-[#D97706] text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap">+ 감사</button>
                  <button type="button" onClick={() => handleInsertHwResult('prayer')} className="px-2 py-1 rounded bg-[#0D9488] text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap">+ 기도</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <textarea
            rows={4}
            value={diaryData.freeMemo}
            onChange={(e) => saveDiaryData((p) => ({ ...p, freeMemo: e.target.value }))}
            onKeyDown={(e) => handleBibleSpaceAutoComplete(e, 'freeMemo')}
            placeholder="자유롭게 메모하세요 ('창1:1' + 스페이스바 말씀 호출 / Ctrl+V 스티커)"
            className="w-full min-w-0 bg-transparent text-[13px] leading-[1.75] outline-none resize-none select-text"
          />
        )
      );
    }

    return null;
  };

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`thanks-book-root absolute inset-0 z-[120] ${coverBg} ${txtMain} flex flex-col overflow-hidden select-none`}
    >
      <style>{`
        .thanks-book-root input,
        .thanks-book-root textarea,
        .thanks-book-root select {
          color: ${isDark ? '#F8FAFC' : '#292524'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#292524'} !important;
          caret-color: #D97706;
        }
        .thanks-book-root input::placeholder,
        .thanks-book-root textarea::placeholder {
          color: ${isDark ? '#64748B' : '#A8A29E'} !important;
          -webkit-text-fill-color: ${isDark ? '#64748B' : '#A8A29E'} !important;
        }
        .book-perspective {
          perspective: 2400px;
          transform-style: preserve-3d;
        }
        @keyframes realLeafFlipNext {
          0%   { transform: rotateY(0deg);   box-shadow: -4px 0 14px rgba(0,0,0,0.08); }
          35%  { transform: rotateY(-68deg); box-shadow: -28px 0 42px rgba(0,0,0,0.28); }
          70%  { transform: rotateY(-135deg); box-shadow: 24px 0 36px rgba(0,0,0,0.22); }
          100% { transform: rotateY(-180deg); box-shadow: 4px 0 10px rgba(0,0,0,0.05); }
        }
        @keyframes realLeafFlipPrev {
          0%   { transform: rotateY(0deg);   box-shadow: 4px 0 14px rgba(0,0,0,0.08); }
          35%  { transform: rotateY(68deg);  box-shadow: 28px 0 42px rgba(0,0,0,0.28); }
          70%  { transform: rotateY(135deg); box-shadow: -24px 0 36px rgba(0,0,0,0.22); }
          100% { transform: rotateY(180deg); box-shadow: -4px 0 10px rgba(0,0,0,0.05); }
        }
        @keyframes mobileCurlNext {
          0%   { transform: rotateY(0deg); opacity: 1; }
          50%  { transform: rotateY(-78deg); opacity: 0.85; }
          100% { transform: rotateY(-110deg); opacity: 0; }
        }
        @keyframes mobileCurlPrev {
          0%   { transform: rotateY(0deg); opacity: 1; }
          50%  { transform: rotateY(78deg); opacity: 0.85; }
          100% { transform: rotateY(110deg); opacity: 0; }
        }
        .leaf-next {
          transform-origin: left center;
          transform-style: preserve-3d;
          animation: realLeafFlipNext 620ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards;
        }
        .leaf-prev {
          transform-origin: right center;
          transform-style: preserve-3d;
          animation: realLeafFlipPrev 620ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards;
        }
        .mobile-leaf-next {
          transform-origin: left center;
          animation: mobileCurlNext 520ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards;
        }
        .mobile-leaf-prev {
          transform-origin: right center;
          animation: mobileCurlPrev 520ms cubic-bezier(0.32, 0.72, 0.2, 1) forwards;
        }
        .leaf-face {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .leaf-face-back {
          transform: rotateY(180deg);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
      `}</style>

      {toastMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-[160] bg-[#1C1917] text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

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

      {/* 1. 상단 헤더 */}
      <header className={`shrink-0 px-3 sm:px-4 h-12 border-b ${borderCol} ${headerBg} flex items-center justify-between gap-2 z-30`}>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleFlipPage(-1)}
            className={`p-1.5 rounded-lg border ${borderCol} ${subBg} cursor-pointer shrink-0`}
            title="이전 날짜 페이지"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const [y, m] = currentDate.split('-').map(Number);
              setCalMonthDate({ y, m });
              setShowCalendarModal(true);
            }}
            className={`px-2 py-1 rounded-lg border ${borderCol} ${subBg} flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
            title="월간 달력에서 날짜 선택"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
            <span className="text-[12.5px] font-mono font-bold">{currentDate}</span>
            <span className={`text-[10.5px] font-bold hidden sm:inline ${dateInfo.isWeekend ? 'text-[#E11D48]' : txtSub}`}>
              ({dateInfo.dowKo})
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleFlipPage(1)}
            className={`p-1.5 rounded-lg border ${borderCol} ${subBg} cursor-pointer shrink-0`}
            title="다음 날짜 페이지"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {currentDate !== todayYmd && (
            <button
              type="button"
              onClick={() => handleFlipPage(todayYmd)}
              className="px-2 py-1 rounded-lg bg-[#D97706]/15 text-[#D97706] text-[11px] font-bold cursor-pointer whitespace-nowrap"
            >
              오늘
            </button>
          )}
        </div>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <div className={`flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg}`}>
            {PAPER_STYLES.map((ps) => (
              <button
                key={ps.id}
                type="button"
                onClick={() => {
                  setPaperStyle(ps.id);
                  try { localStorage.setItem('thanks_book_paper_style', ps.id); } catch (_) {}
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                  paperStyle === ps.id ? 'bg-[#D97706] text-white' : txtSub
                }`}
              >
                {ps.label}
              </button>
            ))}
          </div>

          <div className={`px-2.5 py-1 rounded-lg border ${borderCol} ${subBg} flex items-center gap-1.5 text-[11px] font-bold`}>
            <Target className="w-3.5 h-3.5 text-[#0D9488]" />
            <span className={txtSub}>오늘 달성</span>
            <span className="font-mono text-[#0D9488]">{completionPct}%</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            className={`p-1.5 rounded-lg border ${borderCol} ${subBg} cursor-pointer shrink-0`}
            title="과거 일기 검색"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`px-2.5 py-1.5 rounded-lg border ${borderCol} ${subBg} text-[12px] font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap`}
          >
            <X className="w-4 h-4 shrink-0" />
            <span>닫기</span>
          </button>
        </div>
      </header>

      {/* 2. 모바일 전용 2행 컨트롤 바 */}
      <div className={`lg:hidden shrink-0 px-3 py-1.5 border-b ${borderCol} ${headerBg} flex items-center gap-1.5 overflow-x-auto hide-scrollbar z-30`}>
        <button
          type="button"
          onClick={() => setShowRecurringModal(true)}
          className="px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Pin className="w-3 h-3 shrink-0" />
          <span>고정 기도·감사</span>
        </button>

        <div className={`flex items-center p-0.5 rounded-lg border ${borderCol} ${subBg} shrink-0`}>
          {PAPER_STYLES.map((ps) => (
            <button
              key={ps.id}
              type="button"
              onClick={() => {
                setPaperStyle(ps.id);
                try { localStorage.setItem('thanks_book_paper_style', ps.id); } catch (_) {}
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                paperStyle === ps.id ? 'bg-[#D97706] text-white' : txtSub
              }`}
            >
              {ps.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowStickerDrawer((v) => !v)}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
            showStickerDrawer ? 'bg-[#0D9488] text-white' : `border ${borderCol} ${subBg} ${txtMain}`
          }`}
        >
          <ImageIcon className="w-3 h-3 shrink-0" />
          <span>스티커</span>
        </button>
      </div>

      {/* 3. 목적별 필터 + 태블릿·PC 전용 프로 브러시 바 */}
      <div className={`shrink-0 px-3 sm:px-4 py-1.5 border-b ${borderCol} ${headerBg} flex items-center justify-between gap-2 overflow-x-auto hide-scrollbar z-30`}>
        <div className="hidden lg:flex items-center gap-1 shrink-0">
          {PRO_DRAW_TOOLS.map((bt) => (
            <button
              key={bt.id}
              type="button"
              onClick={() => setActiveTool(bt.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                activeTool === bt.id
                  ? bt.id === 'type'
                    ? 'bg-[#1C1917] text-white dark:bg-white dark:text-[#1C1917]'
                    : 'bg-[#D97706] text-white'
                  : `${subBg} ${txtSub}`
              }`}
            >
              {bt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setPurposeFilter('all')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              purposeFilter === 'all' ? 'bg-[#1C1917] text-white dark:bg-white dark:text-[#1C1917]' : `${subBg} ${txtSub}`
            }`}
          >
            전체
          </button>
          {PURPOSE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setPurposeFilter(cat.id)}
              style={purposeFilter === cat.id ? { backgroundColor: cat.color, color: '#FFFFFF' } : undefined}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                purposeFilter === cat.id ? '' : `${subBg} ${txtSub}`
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="hidden lg:flex items-center gap-1.5 shrink-0">
          {isDrawMode && activeTool !== 'eraser' && (
            <div className="flex items-center gap-1">
              {INK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setBrushColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-4 h-4 rounded-full cursor-pointer border-2 ${brushColor === c ? 'border-amber-400 scale-120' : 'border-transparent'}`}
                />
              ))}
            </div>
          )}
          {isDrawMode && (
            <button type="button" onClick={handleUndoDraw} disabled={drawUndoStack.length === 0} className={`p-1 rounded-lg border ${borderCol} ${subBg} disabled:opacity-35 cursor-pointer`}>
              <Undo2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowStickerDrawer((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              showStickerDrawer ? 'bg-[#0D9488] text-white' : `border ${borderCol} ${subBg} ${txtMain}`
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>스티커</span>
          </button>
        </div>
      </div>

      {/* 4. 메인 풀사이즈 스프링 다이어리 */}
      <div className="flex-1 overflow-y-auto lg:overflow-hidden p-1.5 sm:p-2.5 lg:p-3 flex items-start lg:items-stretch justify-center book-perspective">
        <div
          ref={spreadContainerRef}
          onPointerMove={(e) => {
            if (!draggingSticker || !spreadContainerRef.current) return;
            const rect = spreadContainerRef.current.getBoundingClientRect();
            const nx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
            const ny = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
            updatePlacedSticker(draggingSticker.id, { x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) });
          }}
          onPointerUp={() => draggingSticker && setDraggingSticker(null)}
          onClick={() => setSelectedStickerId(null)}
          style={{
            ...paperInlineStyle,
            boxShadow: isDark
              ? '0 20px 50px rgba(0,0,0,0.65), -5px 0 0 #1C2029, -6px 0 0 #0B0D11, 5px 0 0 #1C2029, 6px 0 0 #0B0D11'
              : '0 18px 44px rgba(41,37,36,0.22), -4px 0 0 #F4EFE6, -5px 0 0 #CFC4B0, -8px 0 0 #EDE6D9, -9px 0 0 #C4B7A1, 4px 0 0 #F4EFE6, 5px 0 0 #CFC4B0, 8px 0 0 #EDE6D9, 9px 0 0 #C4B7A1'
          }}
          className={`relative w-full max-w-[1560px] lg:h-full rounded-xl border ${borderCol} grid grid-cols-1 lg:grid-cols-2 overflow-hidden`}
        >
          {flipState && (
            <>
              <div
                className={`hidden lg:block absolute inset-y-0 w-1/2 z-40 pointer-events-none ${
                  flipState === 'next' ? 'left-1/2 leaf-next' : 'left-0 leaf-prev'
                }`}
              >
                <div style={paperInlineStyle} className="leaf-face absolute inset-0 border border-black/10">
                  <div
                    className={`absolute inset-0 ${
                      flipState === 'next'
                        ? 'bg-gradient-to-r from-black/20 via-transparent to-black/10'
                        : 'bg-gradient-to-l from-black/20 via-transparent to-black/10'
                    }`}
                  />
                </div>
                <div style={paperInlineStyle} className="leaf-face-back absolute inset-0 border border-black/10">
                  <div
                    className={`absolute inset-0 ${
                      flipState === 'next'
                        ? 'bg-gradient-to-l from-black/22 via-white/10 to-transparent'
                        : 'bg-gradient-to-r from-black/22 via-white/10 to-transparent'
                    }`}
                  />
                </div>
              </div>

              <div
                style={paperInlineStyle}
                className={`lg:hidden absolute inset-0 z-40 pointer-events-none shadow-2xl ${
                  flipState === 'next' ? 'mobile-leaf-next' : 'mobile-leaf-prev'
                }`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-black/15 via-transparent to-black/20" />
              </div>
            </>
          )}

          <div
            className="hidden lg:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[76px] z-20 pointer-events-none"
            style={{
              background: isDark
                ? 'linear-gradient(to right, transparent, rgba(0,0,0,0.42) 45%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.42) 55%, transparent)'
                : 'linear-gradient(to right, transparent, rgba(78,65,48,0.14) 44%, rgba(55,44,31,0.28) 50%, rgba(78,65,48,0.14) 56%, transparent)'
            }}
          />

          <RealisticSpiralSpine isDark={isDark} />

          {/* 좌측 페이지 */}
          <section className={`p-3.5 sm:p-5 lg:pr-11 flex flex-col gap-3 lg:overflow-y-auto hide-scrollbar lg:border-r ${borderCol}`}>
            <div className={`flex flex-wrap items-end justify-between gap-2 pb-2 border-b-2 ${borderCol}`}>
              <div className="flex items-baseline gap-2 shrink-0">
                <span className="text-[32px] font-mono font-black leading-none text-[#D97706]">{dateInfo.day}</span>
                <div className="whitespace-nowrap">
                  <span className="text-[12px] font-mono font-bold block">{dateInfo.year}.{dateInfo.month}</span>
                  <span className={`text-[11px] font-bold ${dateInfo.isWeekend ? 'text-[#E11D48]' : txtSub}`}>
                    {dateInfo.dowEn} · {dateInfo.dowKo}요일
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {['감사', '평안', '기쁨', '회개'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => saveDiaryData((p) => ({ ...p, mood: m }))}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                      diaryData.mood === m ? 'bg-[#D97706] text-white' : `${subBg} ${txtSub}`
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {leftOrder.map((blockId) => renderBlockContent('left', blockId))}
          </section>

          {/* 우측 페이지 */}
          <section className={`p-3.5 sm:p-5 lg:pl-11 flex flex-col gap-3 lg:overflow-y-auto hide-scrollbar border-t lg:border-t-0 ${borderCol}`}>
            {rightOrder.map((blockId) => renderBlockContent('right', blockId))}
          </section>

          <canvas
            ref={drawCanvasRef}
            width={1560}
            height={920}
            onPointerDown={handleDrawPointerDown}
            onPointerMove={handleDrawPointerMove}
            onPointerUp={handleDrawPointerUp}
            onPointerCancel={handleDrawPointerUp}
            className={`absolute inset-0 w-full h-full z-25 touch-none ${
              isDrawMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
            }`}
          />

          {placedStickers.map((stk) => {
            const isSel = selectedStickerId === stk.id;
            return (
              <div
                key={stk.id}
                style={{ left: `${stk.x}%`, top: `${stk.y}%`, width: stk.size, transform: `translate(-50%, -50%) rotate(${stk.rot || 0}deg)` }}
                onPointerDown={(e) => {
                  if (isDrawMode) return;
                  e.stopPropagation();
                  setSelectedStickerId(stk.id);
                  setDraggingSticker({ id: stk.id });
                }}
                className={`absolute z-30 touch-none ${isDrawMode ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'} ${isSel ? 'ring-2 ring-[#D97706] rounded-lg' : ''}`}
              >
                <img src={stk.src} alt="sticker" draggable={false} className="w-full h-auto rounded-lg shadow-md pointer-events-none" />
                {isSel && !isDrawMode && (
                  <div onPointerDown={(e) => e.stopPropagation()} className="absolute -top-8 left-1/2 -translate-x-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#1C1917] text-white shadow-lg">
                    <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.max(44, stk.size - 16) })} className="p-0.5 cursor-pointer"><ZoomOut className="w-3 h-3" /></button>
                    <button type="button" onClick={() => updatePlacedSticker(stk.id, { size: Math.min(240, stk.size + 16) })} className="p-0.5 cursor-pointer"><ZoomIn className="w-3 h-3" /></button>
                    <button type="button" onClick={() => updatePlacedSticker(stk.id, { rot: ((stk.rot || 0) + 15) % 360 })} className="p-0.5 cursor-pointer"><RotateCw className="w-3 h-3" /></button>
                    <button type="button" onClick={() => removePlacedSticker(stk.id)} className="p-0.5 text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 원어 단어카드 상세 팝업 */}
      {selectedWordCard && (
        <div onClick={() => setSelectedWordCard(null)} className="absolute inset-0 z-[155] bg-black/55 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-2xl border ${borderCol} ${headerBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-mono font-bold text-[#2563EB]">
                {selectedWordCard.strongs} · {selectedWordCard.ref}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakWordCardAudio(selectedWordCard.inflected, selectedWordCard.isOT)}
                  className={`p-1.5 rounded-lg ${subBg} cursor-pointer`}
                  title="원어 발음 듣기"
                >
                  <Volume2 className="w-4 h-4 text-[#2563EB]" />
                </button>
                <button type="button" onClick={() => setSelectedWordCard(null)} className={`p-1.5 rounded-lg ${subBg} cursor-pointer`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className={`p-3 rounded-xl ${subBg} space-y-1 text-center`}>
              <span
                style={{
                  fontFamily: selectedWordCard.isOT ? "'SBL Hebrew', serif" : "'SBL Greek', serif",
                  direction: selectedWordCard.isOT ? 'rtl' : 'ltr'
                }}
                className="text-[28px] font-bold block"
              >
                {selectedWordCard.inflected}
              </span>
              {selectedWordCard.pron && (
                <span className={`text-[12px] font-mono ${txtSub} block`}>{selectedWordCard.pron}</span>
              )}
              <span className="text-[15px] font-bold text-[#0D9488] block pt-1">
                {selectedWordCard.kor} <span className={`font-mono text-[12px] ${txtSub}`}>({selectedWordCard.eng})</span>
              </span>
            </div>

            <div className={`p-3 rounded-xl border ${borderCol} space-y-1 text-[12.5px]`}>
              <p><span className={`font-bold ${txtSub}`}>원형: </span><b>{selectedWordCard.lemma}</b></p>
              {selectedWordCard.grammar && <p><span className={`font-bold ${txtSub}`}>문법: </span>{selectedWordCard.grammar}</p>}
              {selectedWordCard.role && <p><span className={`font-bold ${txtSub}`}>구문 역할: </span>{selectedWordCard.role}</p>}
            </div>

            <button
              type="button"
              onClick={() => handleRemoveWordCard(selectedWordCard.id)}
              className="w-full py-2 rounded-xl border border-rose-500/30 text-rose-500 text-[12px] font-bold cursor-pointer"
            >
              이 단어카드 삭제
            </button>
          </div>
        </div>
      )}

      {/* 월간 미니 캘린더 */}
      {showCalendarModal && (
        <div onClick={() => setShowCalendarModal(false)} className="absolute inset-0 z-[150] bg-black/55 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-xs rounded-2xl border ${borderCol} ${headerBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setCalMonthDate((p) => (p.m === 1 ? { y: p.y - 1, m: 12 } : { y: p.y, m: p.m - 1 }))
                }
                className={`p-1 rounded-lg ${subBg} cursor-pointer`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[14px] font-mono font-bold">
                {calMonthDate.y}년 {String(calMonthDate.m).padStart(2, '0')}월
              </span>
              <button
                type="button"
                onClick={() =>
                  setCalMonthDate((p) => (p.m === 12 ? { y: p.y + 1, m: 1 } : { y: p.y, m: p.m + 1 }))
                }
                className={`p-1 rounded-lg ${subBg} cursor-pointer`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 text-center text-[10.5px] font-bold opacity-65">
              {['일', '월', '화', '수', '목', '금', '토'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {calendarCells.map((cell, idx) => {
                if (!cell) return <span key={idx} />;
                const isCurr = cell.ymd === currentDate;
                const hasRec = recordedDatesSet.has(cell.ymd);
                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    onClick={() => {
                      setShowCalendarModal(false);
                      handleFlipPage(cell.ymd);
                    }}
                    className={`h-8 rounded-lg text-[12px] font-mono font-bold flex flex-col items-center justify-center cursor-pointer relative ${
                      isCurr ? 'bg-[#D97706] text-white' : `hover:${subBg}`
                    }`}
                  >
                    <span>{cell.d}</span>
                    {hasRec && (
                      <span className={`w-1 h-1 rounded-full ${isCurr ? 'bg-white' : 'bg-[#D97706]'}`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 과거 일기 통합 검색 */}
      {showSearchModal && (
        <div onClick={() => setShowSearchModal(false)} className="absolute inset-0 z-[150] bg-black/55 flex items-start justify-center p-4 pt-16">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border ${borderCol} ${headerBg} p-4 space-y-3 shadow-2xl`}>
            <div className="flex items-center gap-2">
              <Search className={`w-4 h-4 ${txtSub} shrink-0`} />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="과거 감사, 말씀, 메모 키워드 검색..."
                className="flex-1 min-w-0 bg-transparent text-[13.5px] font-medium outline-none select-text"
              />
              <button type="button" onClick={() => setShowSearchModal(false)} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1.5 hide-scrollbar">
              {!searchQuery.trim() ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>검색어를 입력하면 기록된 모든 날짜를 찾아줍니다.</p>
              ) : searchResults.length === 0 ? (
                <p className={`text-[12px] ${txtSub} py-4 text-center`}>일치하는 기록이 없습니다.</p>
              ) : (
                searchResults.map((res) => (
                  <button
                    key={res.date}
                    type="button"
                    onClick={() => {
                      setShowSearchModal(false);
                      handleFlipPage(res.date);
                    }}
                    className={`w-full p-2.5 rounded-xl border ${borderCol} ${subBg} text-left space-y-0.5 cursor-pointer hover:border-[#D97706]`}
                  >
                    <span className="text-[11.5px] font-mono font-bold text-[#D97706] block">{res.date}</span>
                    <span className="text-[12.5px] line-clamp-2 block">{res.snippet}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모바일 전용: 꾸준한(고정) 기도·감사 팝업 */}
      {showRecurringModal && (
        <div onClick={() => setShowRecurringModal(false)} className="absolute inset-0 z-[150] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${borderCol} ${headerBg} p-4 space-y-3 max-h-[80%] flex flex-col`}>
            <div className="flex items-center justify-between">
              <span className="text-[14.5px] font-bold text-[#7C3AED] flex items-center gap-1.5">
                <Pin className="w-4 h-4" /> 꾸준한 고정 기도 · 감사
              </span>
              <button type="button" onClick={() => setShowRecurringModal(false)} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-1.5">
              <select
                value={newRecType}
                onChange={(e) => setNewRecType(e.target.value)}
                className={`px-2 h-9 rounded-xl text-[12px] font-bold border ${borderCol} ${subBg} outline-none shrink-0`}
              >
                <option value="prayers">고정 기도</option>
                <option value="thanks">고정 감사</option>
              </select>
              <input
                type="text"
                value={newRecInput}
                onChange={(e) => setNewRecInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddRecurringItem()}
                placeholder="매일 드릴 기도/감사 입력..."
                className={`flex-1 min-w-0 h-9 px-3 rounded-xl text-[13px] border ${borderCol} ${subBg} outline-none select-text`}
              />
              <button type="button" onClick={handleAddRecurringItem} className="px-3 h-9 rounded-xl bg-[#7C3AED] text-white text-[12px] font-bold cursor-pointer shrink-0 whitespace-nowrap">
                추가
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 hide-scrollbar">
              {[
                ...(recurringData.prayers || []).map((x) => ({ ...x, _t: 'prayers' })),
                ...(recurringData.thanks || []).map((x) => ({ ...x, _t: 'thanks' }))
              ].map((item) => (
                <div key={item.id} className={`p-2.5 rounded-xl border ${borderCol} ${subBg} flex items-center justify-between gap-2 text-[13px]`}>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${item._t === 'prayers' ? 'bg-[#7C3AED]/15 text-[#7C3AED]' : 'bg-[#D97706]/15 text-[#D97706]'}`}>
                      {item._t === 'prayers' ? '기도' : '감사'}
                    </span>
                    <span className="break-keep">{item.text}</span>
                  </div>
                  <button type="button" onClick={() => handleRemoveRecurringItem(item._t, item.id)} className="text-rose-500 p-1 cursor-pointer shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 커스텀 스티커 보관함 바텀 드로어 */}
      {showStickerDrawer && (
        <div className={`shrink-0 border-t ${borderCol} ${headerBg} p-3 z-40 space-y-2`}>
          <div className="max-w-[1560px] mx-auto flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold truncate">나만의 스티커 보관함 (사진 업로드 · Ctrl+V)</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => stickerInputRef.current?.click()} className="px-3 py-1 rounded-lg bg-[#0D9488] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap">
                <Plus className="w-3.5 h-3.5" /> 사진 스티커 등록
              </button>
              <button type="button" onClick={() => setShowStickerDrawer(false)} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="max-w-[1560px] mx-auto flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
            {stickerLibrary.length === 0 ? (
              <p className={`text-[12px] ${txtSub} py-1.5`}>사진을 등록하거나 캡처 이미지(Ctrl+V)를 붙여넣어 스티커로 써보세요.</p>
            ) : (
              stickerLibrary.map((stk) => (
                <button key={stk.id} type="button" onClick={() => placeStickerOnPage(stk.src)} className={`w-15 h-15 rounded-xl border ${borderCol} ${subBg} p-1 shrink-0 overflow-hidden cursor-pointer hover:border-[#D97706]`}>
                  <img src={stk.src} alt="" className="w-full h-full object-contain" />
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}