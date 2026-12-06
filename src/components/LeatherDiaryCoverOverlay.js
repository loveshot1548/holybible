// src/components/LeatherDiaryCoverOverlay.js (Final Vintage Leather Edition · Responsive Mobile/Tablet/PC)
import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  BookOpen,
  Heart,
  Flame,
  HandHeart,
  Smile,
  CheckCircle2,
  History,
  Plus
} from 'lucide-react';
import CryptoJS from 'crypto-js';

const CHAT_SECRET_KEY = process.env.REACT_APP_CHAT_SECRET || 'tree-secret-key-2026';
const decryptPrayerText = (txt) => {
  if (!txt || typeof txt !== 'string') return '';
  if (txt.startsWith('ENC_GTC_v2::')) {
    try {
      const bytes = CryptoJS.AES.decrypt(txt.replace('ENC_GTC_v2::', ''), CHAT_SECRET_KEY);
      return bytes.toString(CryptoJS.enc.Utf8) || txt;
    } catch {
      return txt;
    }
  }
  return txt;
};
export const LEATHER_THEMES = {
  cognac: {
    id: 'cognac',
    name: '빈티지 코냑',
    swatch: '#84421F',
    base: 'radial-gradient(ellipse at 30% 22%, #A6572C 0%, #753817 50%, #3E1A08 100%)',
    border: '#52260F',
    stitch: 'rgba(244, 219, 184, 0.42)',
    debossText: 'rgba(36, 13, 4, 0.78)',
    debossHighlight: 'rgba(255, 224, 186, 0.25)',
    foil: '#EBD0A7',
    ribbon: '#7A231D'
  },
  espresso: {
    id: 'espresso',
    name: '에스프레소',
    swatch: '#362219',
    base: 'radial-gradient(ellipse at 30% 22%, #4C3225 0%, #291912 52%, #140B07 100%)',
    border: '#3A241A',
    stitch: 'rgba(218, 184, 146, 0.34)',
    debossText: 'rgba(10, 5, 2, 0.86)',
    debossHighlight: 'rgba(226, 194, 158, 0.18)',
    foil: '#D8B98A',
    ribbon: '#8C3B2B'
  },
  navy: {
    id: 'navy',
    name: '미드나잇 네이비',
    swatch: '#1B283B',
    base: 'radial-gradient(ellipse at 30% 22%, #283C59 0%, #152133 52%, #090F18 100%)',
    border: '#2A3D58',
    stitch: 'rgba(186, 204, 228, 0.32)',
    debossText: 'rgba(5, 9, 16, 0.85)',
    debossHighlight: 'rgba(196, 214, 236, 0.18)',
    foil: '#CBD5E1',
    ribbon: '#9A7B4F'
  },
  charcoal: {
    id: 'charcoal',
    name: '차콜 블랙',
    swatch: '#1E1F22',
    base: 'radial-gradient(ellipse at 30% 22%, #32343A 0%, #1B1C20 52%, #0C0D10 100%)',
    border: '#32343A',
    stitch: 'rgba(212, 212, 216, 0.28)',
    debossText: 'rgba(0, 0, 0, 0.88)',
    debossHighlight: 'rgba(255, 255, 255, 0.14)',
    foil: '#D4C5A9',
    ribbon: '#7F1D1D'
  },
  forest: {
    id: 'forest',
    name: '포레스트 그린',
    swatch: '#1F3A2E',
    base: 'radial-gradient(ellipse at 30% 22%, #2E5644 0%, #193126 52%, #0B1913 100%)',
    border: '#2A4C3D',
    stitch: 'rgba(210, 224, 206, 0.34)',
    debossText: 'rgba(5, 16, 10, 0.85)',
    debossHighlight: 'rgba(210, 232, 216, 0.18)',
    foil: '#DEC99A',
    ribbon: '#8F6A32'
  }
};

// 천연 가죽 모공 + 빈티지 오일 패티나 텍스처
const LEATHER_GRAIN_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='5' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.26'/%3E%3C/svg%3E";

// 실사 크롬 6공 메탈 링 바인더 (ThanksDiaryBook.js 공용)
export function RealisticSixRingSpine() {
  const ringPositions = [13, 24, 35, 65, 76, 87];
  return (
    <div className="hidden md:flex absolute inset-y-2 left-1/2 -translate-x-1/2 w-[52px] z-30 pointer-events-none flex-col items-center justify-center">
      <div
        className="absolute inset-y-1 w-[15px] rounded-full"
        style={{
          background:
            'linear-gradient(90deg, #52565E 0%, #B8BEC8 22%, #F4F6F9 45%, #8E95A0 72%, #3D4047 100%)',
          boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.6), 0 4px 12px rgba(0,0,0,0.42)'
        }}
      >
        <div
          className="w-2.5 h-2.5 rounded-full mx-auto mt-3"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FFFFFF, #8E95A0 65%, #3B3F46 100%)',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.8), 0 1px 2px rgba(0,0,0,0.5)'
          }}
        />
        <div
          className="w-2.5 h-2.5 rounded-full mx-auto absolute bottom-3 left-1/2 -translate-x-1/2"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FFFFFF, #8E95A0 65%, #3B3F46 100%)',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.8), 0 1px 2px rgba(0,0,0,0.5)'
          }}
        />
      </div>

      {ringPositions.map((topPct, idx) => (
        <div
          key={idx}
          style={{ top: `${topPct}%` }}
          className="absolute left-0 right-0 -translate-y-1/2 h-[18px] flex items-center justify-between px-[1px]"
        >
          <span
            className="w-[9px] h-[9px] rounded-full shrink-0"
            style={{
              background: 'radial-gradient(circle at 60% 50%, #3E3932 0%, #1A1714 100%)',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.85), 0 0.5px 0 rgba(255,255,255,0.7)'
            }}
          />
          <span
            className="w-[9px] h-[9px] rounded-full shrink-0"
            style={{
              background: 'radial-gradient(circle at 40% 50%, #3E3932 0%, #1A1714 100%)',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.85), 0 0.5px 0 rgba(255,255,255,0.7)'
            }}
          />
          <svg
            viewBox="0 0 54 18"
            className="absolute inset-0 w-full h-full overflow-visible"
            style={{ filter: 'drop-shadow(0 3px 2.5px rgba(0,0,0,0.34))' }}
          >
            <defs>
              <linearGradient id={`chromeRing_${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6C727D" />
                <stop offset="26%" stopColor="#F8FAFC" />
                <stop offset="48%" stopColor="#CBD2DC" />
                <stop offset="76%" stopColor="#5E646E" />
                <stop offset="100%" stopColor="#2B2E34" />
              </linearGradient>
            </defs>
            <path
              d="M 5 9 C 10 3.5, 44 3.5, 49 9 C 44 12.2, 10 12.2, 5 9 Z"
              fill={`url(#chromeRing_${idx})`}
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="0.4"
            />
            <path
              d="M 10 6.8 C 18 4.8, 36 4.8, 44 6.8"
              fill="none"
              stroke="rgba(255,255,255,0.82)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

const addDays = (ymd, delta) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

const INDEX_TABS = [
  { id: 'diary', label: '다이어리', color: '#B8523A' },
  { id: 'qt', label: '매일QT', color: '#C48A3A' },
  { id: 'mcheyne', label: '맥체인', color: '#4A6B53' },
  { id: 'sermon', label: '예배노트', color: '#3B526B' },
  { id: 'cell', label: '목장나눔', color: '#6B5B7B' }
];

const PLAIN_WHITE_PAPER_STYLE = { backgroundColor: '#FFFFFF' };

export default function LeatherDiaryCoverOverlay({
  isOpen,
  onClose,
  date,
  setDate,
  currDay,
  updateDay,
  globalPrayers = [],
  authUser,
  setActiveScreen
}) {
  const [leatherId, setLeatherId] = useState(() => {
    try {
      return localStorage.getItem('gtc_diary_leather_theme') || 'cognac';
    } catch {
      return 'cognac';
    }
  });
  const [hideToday, setHideToday] = useState(false);

  // 'closed' (닫힌 빈티지 가죽 표지) -> 'opening' -> 'open' (양면 순백 속지)
  const [bookStage, setBookStage] = useState('closed');
  const coverSwipeStartRef = useRef(null);

  useEffect(() => {
    if (isOpen) setBookStage('closed');
  }, [isOpen]);

  const handleOpenBook = () => {
    if (bookStage !== 'closed') return;
    setBookStage('opening');
    setTimeout(() => setBookStage('open'), 420);
  };

  // 5년 다이어리 데이터 동기화
  const [thanksList, setThanksList] = useState(['', '']);
  const [top3, setTop3] = useState([
    { id: 'p1', text: '', done: false },
    { id: 'p2', text: '', done: false },
    { id: 'p3', text: '', done: false }
  ]);
  const [graceQuote, setGraceQuote] = useState('');
  const [mood, setMood] = useState('감사');
  const [newPrayerText, setNewPrayerText] = useState('');
  const [localPrayers, setLocalPrayers] = useState([]);
  const [recurring, setRecurring] = useState({ prayers: [], thanks: [], routines: [] });

  // 아이폰 폴드 3D 힌지 페이지 넘김 상태
  const [foldProgress, setFoldProgress] = useState(0);
  const [isFolding, setIsFolding] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, width: 280 });

  useEffect(() => {
    if (!isOpen) return;
    try {
      const savedPage = JSON.parse(localStorage.getItem(`thanks_book_page_${date}`) || 'null');
      if (savedPage) {
        const tItems = (savedPage.thanksItems || []).map((x) => (typeof x === 'object' ? x.text || '' : String(x)));
        setThanksList(tItems.length >= 2 ? tItems.slice(0, 4) : [...tItems, ...Array(2 - tItems.length).fill('')]);
        if (Array.isArray(savedPage.top3) && savedPage.top3.length > 0) setTop3(savedPage.top3.slice(0, 3));
        setGraceQuote(savedPage.graceQuote || '');
        setMood(savedPage.mood || '감사');
      } else {
        const raw = (currDay?.thanksText || '').split('\n').map((l) => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
        setThanksList(raw.length >= 2 ? raw.slice(0, 4) : [...raw, ...Array(2 - raw.length).fill('')]);
        setTop3([
          { id: 'p1', text: '', done: false },
          { id: 'p2', text: '', done: false },
          { id: 'p3', text: '', done: false }
        ]);
        setGraceQuote(currDay?.qtGraceLine || '');
        setMood('감사');
      }

      const savedRec = JSON.parse(localStorage.getItem('thanks_book_recurring_v1') || 'null');
      if (savedRec) {
        setRecurring({
          prayers: savedRec.prayers || [],
          thanks: savedRec.thanks || [],
          routines: savedRec.routines || []
        });
      }

      const rawPrayers = JSON.parse(
        localStorage.getItem('goodtree_global_prayers') || localStorage.getItem('globalPrayers') || '[]'
      );
      setLocalPrayers(Array.isArray(rawPrayers) ? rawPrayers : []);
    } catch (_) {}
  }, [isOpen, date, currDay?.thanksText, currDay?.qtGraceLine]);

  const pastRecordSummary = useMemo(() => {
    const [curY] = date.split('-').map(Number);
    const mmdd = date.slice(5);
    for (let off = 1; off <= 4; off++) {
      try {
        const pg = JSON.parse(localStorage.getItem(`thanks_book_page_${curY - off}-${mmdd}`) || 'null');
        const firstT = (pg?.thanksItems || []).map((x) => x?.text || x || '').find((s) => s.trim());
        if (firstT) return { year: curY - off, text: firstT };
      } catch (_) {}
    }
    return null;
  }, [date]);

  const persistLitePage = useCallback(
    (nextThanks, nextTop3, nextQuote, nextMood) => {
      try {
        const prev = JSON.parse(localStorage.getItem(`thanks_book_page_${date}`) || '{}');
        const normalizedThanks = nextThanks.map((txt, idx) => ({
          id: prev.thanksItems?.[idx]?.id || `t_${idx}`,
          text: txt,
          purpose: prev.thanksItems?.[idx]?.purpose || 'family'
        }));
        localStorage.setItem(
          `thanks_book_page_${date}`,
          JSON.stringify({
            ...prev,
            thanksItems: normalizedThanks,
            top3: nextTop3,
            graceQuote: nextQuote,
            mood: nextMood
          })
        );
        const formatted = nextThanks
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t, i) => `${i + 1}. ${t}`)
          .join('\n');
        if (updateDay) {
          updateDay({
            thanksText: formatted,
            checks: { ...(currDay?.checks || {}), 감사: formatted.length > 0 }
          });
        }
      } catch (_) {}
    },
    [date, updateDay, currDay?.checks]
  );

  const handleAddPrayer = () => {
    const clean = newPrayerText.trim();
    if (!clean) return;
    const item = { id: Date.now(), text: clean, status: 'praying', purpose: 'spirit', date };
    const next = [item, ...localPrayers];
    setLocalPrayers(next);
    setNewPrayerText('');
    try {
      localStorage.setItem('goodtree_global_prayers', JSON.stringify(next));
      localStorage.setItem('globalPrayers', JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
      if (updateDay) updateDay({ checks: { ...(currDay?.checks || {}), 기도하기: true } });
    } catch (_) {}
  };

  const handleTogglePrayer = (id) => {
    const next = localPrayers.map((p) => (p.id === id ? { ...p, status: p.status === 'answered' ? 'praying' : 'answered' } : p));
    setLocalPrayers(next);
    try {
      localStorage.setItem('goodtree_global_prayers', JSON.stringify(next));
      localStorage.setItem('globalPrayers', JSON.stringify(next));
      window.dispatchEvent(new Event('storage'));
    } catch (_) {}
  };

  if (!isOpen) return null;

  const leather = LEATHER_THEMES[leatherId] || LEATHER_THEMES.cognac;
  const checks = currDay?.checks || {};
  const routineItems = [
    { id: '감사', label: '감사', icon: Heart },
    { id: '성경읽기', label: '성경', icon: BookOpen },
    { id: 'QTin', label: '큐티', icon: Flame },
    { id: '기도하기', label: '기도', icon: HandHeart },
    { id: '가정예배', label: '가정', icon: Smile }
  ];
  const doneCount = routineItems.filter((r) => checks[r.id]).length;
  const hasThanks = thanksList.some((t) => t.trim().length > 0);

  const pinnedItems = [
    ...(recurring.prayers || []).slice(0, 2).map((x) => ({ ...x, tag: '기도', col: 'text-[#4A6B53]' })),
    ...(recurring.thanks || []).slice(0, 1).map((x) => ({ ...x, tag: '감사', col: 'text-[#B8523A]' })),
    ...(recurring.routines || []).slice(0, 2).map((x) => ({ ...x, tag: '루틴', col: 'text-[#3B526B]' }))
  ];

  const todayPrayers = (localPrayers.length > 0 ? localPrayers : globalPrayers)
    .filter((p) => p && (p.text || '').trim() && (!p.date || p.date === date))
    .slice(0, 4);

  const triggerFoldTurn = (dir) => {
    if (isFolding) return;
    setIsFolding(true);
    setFoldProgress(dir);
    setTimeout(() => {
      if (setDate) setDate(addDays(date, dir < 0 ? 1 : -1));
      setIsFolding(false);
      setFoldProgress(0);
    }, 420);
  };

  const onSwipeStart = (clientX, el) => {
    if (isFolding || bookStage !== 'open') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    dragRef.current = { active: true, startX: clientX, width: Math.max(180, el.getBoundingClientRect().width * 0.45) };
    setIsDragging(true);
  };

  const onSwipeMove = (clientX) => {
    if (!dragRef.current.active) return;
    setFoldProgress(Math.max(-1, Math.min(1, (clientX - dragRef.current.startX) / dragRef.current.width)));
  };

  const onSwipeEnd = (clientX) => {
    if (!dragRef.current.active) return;
    const prog = (clientX - dragRef.current.startX) / dragRef.current.width;
    dragRef.current.active = false;
    setIsDragging(false);
    if (Math.abs(prog) > 0.16) triggerFoldTurn(prog < 0 ? -1 : 1);
    else setFoldProgress(0);
  };

  const handleCloseCover = () => {
    if (hideToday) {
      try {
        localStorage.setItem('gtc_diary_cover_hide_date', date);
      } catch (_) {}
    }
    onClose();
  };

  const dtObj = new Date(`${date}T00:00:00`);
  const dowKo = ['일', '월', '화', '수', '목', '금', '토'][dtObj.getDay()];

  const foldAbs = Math.abs(foldProgress);
  const foldAngle = foldProgress * 180;
  const foldShadeOpacity = Math.sin(foldAbs * Math.PI) * 0.34;

  return (
    <div
      onClick={handleCloseCover}
      className="fixed inset-0 z-[260] bg-black/60 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 select-none"
    >
      <style>{`
        .fold-stage { perspective: 2400px; }
        .fold-leaf { transform-style: preserve-3d; }
        .fold-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .fold-face-back { transform: rotateY(180deg); backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        @keyframes spreadAppear {
          0% { opacity: 0.4; transform: scaleX(0.55) rotateY(-10deg); }
          100% { opacity: 1; transform: scaleX(1) rotateY(0deg); }
        }
        .spread-open-anim {
          animation: spreadAppear 440ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* ================================================================= */}
      {/* STATE 1: 닫혀 있는 빈티지 가죽 다이어리 한 권 (모바일 꽉 참 · PC 균형) */}
      {/* ================================================================= */}
      {bookStage !== 'open' && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleOpenBook();
          }}
          onTouchStart={(e) => {
            coverSwipeStartRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (coverSwipeStartRef.current === null) return;
            const dx = e.changedTouches[0].clientX - coverSwipeStartRef.current;
            coverSwipeStartRef.current = null;
            if (Math.abs(dx) > 30) handleOpenBook();
          }}
          style={{
            transform: bookStage === 'opening' ? 'perspective(1800px) rotateY(-48deg) scale(1.04)' : 'perspective(1800px) rotateY(0deg)',
            opacity: bookStage === 'opening' ? 0 : 1,
            transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease'
          }}
          className="relative w-[90vw] max-w-[440px] h-[78dvh] max-h-[650px] flex items-stretch cursor-pointer group"
        >
          {/* 하단 직조 북마크 리본 꼬리 */}
          <div
            style={{
              backgroundColor: leather.ribbon,
              boxShadow: '2px 6px 12px rgba(0,0,0,0.45)'
            }}
            className="absolute -bottom-[22px] left-[28%] w-[18px] h-[30px] z-0"
          >
            <div
              className="absolute bottom-0 left-0 right-0 h-[10px]"
              style={{
                background: 'linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.45) 50%)'
              }}
            />
          </div>

          {/* 우측 흰 종이 뭉치(Page Block) 입체 두께 */}
          <div
            className="absolute top-[14px] bottom-[14px] -right-[10px] w-[14px] rounded-r-[6px] z-0"
            style={{
              background:
                'repeating-linear-gradient(to right, #FAF9F6 0px, #FAF9F6 1.5px, #E3DFD7 2px, #FAF9F6 3px)',
              boxShadow: '6px 12px 26px rgba(0,0,0,0.5), inset -2px 0 4px rgba(0,0,0,0.14)'
            }}
          />

          {/* 빈티지 가죽 겉표지 본체 */}
          <div
            style={{
              background: leather.base,
              borderColor: leather.border,
              boxShadow:
                '0 34px 76px rgba(0,0,0,0.75), inset 0 2px 3px rgba(255,255,255,0.15), inset -14px 0 32px rgba(0,0,0,0.48)'
            }}
            className="relative z-10 flex-1 rounded-l-[10px] rounded-r-[22px] border overflow-hidden flex flex-col justify-between p-7 sm:p-9"
          >
            {/* 천연 가죽 모공 그레인 */}
            <div
              style={{ backgroundImage: `url("${LEATHER_GRAIN_URI}")`, backgroundSize: '190px 190px' }}
              className="absolute inset-0 pointer-events-none opacity-100 mix-blend-overlay"
            />
            {/* 빈티지 가장자리 번트/에이징 패티나 */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                boxShadow: 'inset 0 0 85px rgba(0,0,0,0.62), inset 0 0 22px rgba(0,0,0,0.35)'
              }}
            />

            {/* 좌측 제본 등(Spine) 입체 굴곡 + 4단 양장 리브(Raised Bands) */}
            <div
              className="absolute inset-y-0 left-0 w-[36px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,0,0,0.58) 0%, rgba(255,255,255,0.10) 28%, rgba(0,0,0,0.38) 64%, rgba(255,255,255,0.06) 80%, transparent 100%)'
              }}
            >
              {[18, 36, 64, 82].map((pct) => (
                <div
                  key={pct}
                  style={{
                    top: `${pct}%`,
                    background:
                      'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(255,255,255,0.16) 45%, rgba(0,0,0,0.55) 100%)'
                  }}
                  className="absolute left-0 right-[6px] h-[7px] rounded-r-sm"
                />
              ))}
            </div>

            {/* 외곽 새들 스티치 (박음질) */}
            <div
              style={{ borderColor: leather.stitch }}
              className="absolute top-[11px] bottom-[11px] left-[34px] right-[11px] rounded-r-[15px] rounded-l-[3px] border border-dashed pointer-events-none"
            />

            {/* 우측 가죽 잠금 스트랩 & 앤틱 황동 스냅 */}
            <div
              style={{
                background: leather.base,
                borderColor: leather.border,
                boxShadow: '-8px 8px 20px rgba(0,0,0,0.58), inset 0 1px 1px rgba(255,255,255,0.22)'
              }}
              className="absolute -right-[2px] top-1/2 -translate-y-1/2 w-[70px] h-[48px] rounded-l-[12px] border-y border-l z-20 flex items-center pl-4 group-hover:translate-x-[2px] transition-transform"
            >
              <div
                style={{ borderColor: leather.stitch }}
                className="absolute inset-[4px] rounded-l-[8px] border-y border-l border-dashed pointer-events-none"
              />
              <div
                className="w-4 h-4 rounded-full relative z-10"
                style={{
                  background: 'radial-gradient(circle at 35% 30%, #F7DFB0 0%, #A98142 55%, #4A3413 100%)',
                  boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.7), 0 2px 5px rgba(0,0,0,0.65)'
                }}
              />
            </div>

            {/* 상단: 가죽 컬러 튜닝 + 닫기 */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-20 flex items-center justify-between pl-7"
            >
              <div className="flex items-center gap-1.5 bg-black/30 px-2.5 py-1 rounded-full border border-white/10">
                {Object.values(LEATHER_THEMES).map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setLeatherId(th.id);
                      try { localStorage.setItem('gtc_diary_leather_theme', th.id); } catch (_) {}
                    }}
                    title={th.name}
                    style={{ backgroundColor: th.swatch }}
                    className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                      leatherId === th.id ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleCloseCover}
                className="w-7 h-7 rounded-full bg-black/30 hover:bg-black/55 text-white/80 flex items-center justify-center cursor-pointer"
                title="닫고 홈으로"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 중앙: 빈티지 불박(Debossed) 이중 프레임 + DIARY 각인 */}
            <div className="relative z-10 pl-8 pr-8 sm:pl-9 sm:pr-9 my-auto">
              <div
                style={{
                  borderColor: leather.debossText,
                  boxShadow: `inset 0 1px 0 ${leather.debossHighlight}, 0 1px 0 ${leather.debossHighlight}`
                }}
                className="mx-auto w-full max-w-[270px] py-7 px-4 border rounded-[6px] text-center space-y-3"
              >
                <span
                  style={{
                    color: leather.debossText,
                    textShadow: `0 1px 0 ${leather.debossHighlight}`
                  }}
                  className="text-[9.5px] font-mono font-bold tracking-[0.3em] uppercase block whitespace-nowrap"
                >
                  GOODTREE CHURCH
                </span>
                <h1
                  style={{
                    fontFamily: 'Georgia, serif',
                    color: leather.debossText,
                    textShadow: `0 1.5px 0 ${leather.debossHighlight}, 0 -1px 1px rgba(0,0,0,0.48)`
                  }}
                  className="text-[30px] sm:text-[38px] font-bold tracking-[0.18em] leading-none whitespace-nowrap pl-[0.18em]"
                >
                  DIARY
                </h1>
                <div
                  className="w-8 h-[1.5px] mx-auto"
                  style={{ backgroundColor: leather.debossText, boxShadow: `0 1px 0 ${leather.debossHighlight}` }}
                />
                <span
                  style={{
                    color: leather.debossText,
                    textShadow: `0 1px 0 ${leather.debossHighlight}`
                  }}
                  className="text-[11px] font-mono font-bold tracking-[0.2em] block whitespace-nowrap"
                >
                  {dtObj.getFullYear()} · {authUser?.name || 'FAITH LOG'}
                </span>
              </div>
            </div>

            {/* 하단 열기 안내 */}
            <div className="relative z-10 pl-7 text-center">
              <span
                style={{ color: leather.foil }}
                className="text-[11px] font-medium tracking-wider opacity-75 group-hover:opacity-100 transition-opacity"
              >
                표지를 터치하거나 밀어서 펼치기
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STATE 2: 펼쳐진 양면 6공 바인더 (모바일 96vw×90dvh / PC 90vw×84dvh) */}
      {/* ================================================================= */}
      {bookStage === 'open' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fold-stage spread-open-anim relative w-[96vw] h-[90dvh] md:w-[90vw] md:max-w-[1240px] md:h-[84dvh] md:min-h-[620px] flex items-stretch"
        >
          <div
            style={{
              background: leather.base,
              borderColor: leather.border,
              boxShadow: '0 34px 85px rgba(0,0,0,0.72), inset 0 1px 1px rgba(255,255,255,0.16)'
            }}
            className="relative flex-1 rounded-[22px] sm:rounded-[24px] p-2 sm:p-4 border overflow-hidden flex flex-col"
          >
            <div
              style={{ backgroundImage: `url("${LEATHER_GRAIN_URI}")`, backgroundSize: '190px 190px' }}
              className="absolute inset-0 pointer-events-none opacity-90 mix-blend-overlay"
            />
            <div
              style={{ borderColor: leather.stitch }}
              className="absolute inset-[6px] sm:inset-[7px] rounded-[16px] sm:rounded-[18px] border border-dashed pointer-events-none"
            />

            {/* 상단 가죽 헤더 */}
            <div className="relative z-20 flex items-center justify-between gap-2 px-1.5 pb-2 shrink-0">
              <button
                type="button"
                onClick={() => setBookStage('closed')}
                style={{ color: leather.foil }}
                className="text-[11px] font-mono font-bold tracking-[0.2em] uppercase hover:underline cursor-pointer truncate"
                title="표지 다시 덮기"
              >
                {authUser?.name ? `${authUser.name} · DIARY` : 'DIARY'}
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-1 bg-black/25 px-2 py-1 rounded-full border border-white/10">
                  {Object.values(LEATHER_THEMES).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => {
                        setLeatherId(th.id);
                        try { localStorage.setItem('gtc_diary_leather_theme', th.id); } catch (_) {}
                      }}
                      title={th.name}
                      style={{ backgroundColor: th.swatch }}
                      className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                        leatherId === th.id ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCloseCover}
                  className="w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white/85 flex items-center justify-center cursor-pointer"
                  title="닫고 홈으로"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 순백색 무지 속지 + 속지 우측 모서리 인덱스 탭 */}
            <div className="relative z-10 flex-1 min-h-0 flex items-stretch">
              <div
                onTouchStart={(e) => e.touches.length === 1 && onSwipeStart(e.touches[0].clientX, e.currentTarget)}
                onTouchMove={(e) => e.touches.length === 1 && onSwipeMove(e.touches[0].clientX)}
                onTouchEnd={(e) => e.changedTouches?.[0] && onSwipeEnd(e.changedTouches[0].clientX)}
                onMouseDown={(e) => e.button === 0 && onSwipeStart(e.clientX, e.currentTarget)}
                onMouseMove={(e) => dragRef.current.active && onSwipeMove(e.clientX)}
                onMouseUp={(e) => dragRef.current.active && onSwipeEnd(e.clientX)}
                onMouseLeave={(e) => dragRef.current.active && onSwipeEnd(e.clientX)}
                style={PLAIN_WHITE_PAPER_STYLE}
                className="fold-stage relative flex-1 grid grid-cols-1 md:grid-cols-2 rounded-l-[12px] rounded-r-[4px] sm:rounded-r-[10px] overflow-y-auto md:overflow-hidden text-[#1F1F22] shadow-[0_6px_24px_rgba(0,0,0,0.38)] touch-pan-y"
              >
                <RealisticSixRingSpine />

                {/* 좌측 페이지 (순백색 무지) */}
                <div className="p-4 sm:p-6 md:pr-10 flex flex-col gap-4 border-b md:border-b-0 md:border-r border-[#EBEBEB] md:overflow-y-auto hide-scrollbar bg-white">
                  <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span style={{ fontFamily: 'Georgia, serif' }} className="text-[34px] sm:text-[38px] font-bold leading-none text-[#B8523A]">
                        {String(dtObj.getDate()).padStart(2, '0')}
                      </span>
                      <div className="leading-tight">
                        <span className="text-[11px] font-mono text-[#71717A] block">
                          {dtObj.getFullYear()}.{String(dtObj.getMonth() + 1).padStart(2, '0')} ·{' '}
                          <b className={dtObj.getDay() === 0 ? 'text-[#B8523A]' : ''}>{dowKo}요일</b>
                        </span>
                        <div className="flex items-center gap-1 mt-1">
                          {['감사', '평안', '기쁨', '회개'].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => {
                                setMood(m);
                                persistLitePage(thanksList, top3, graceQuote, m);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                mood === m ? 'bg-[#B8523A] text-white' : 'bg-[#F4F4F5] text-[#71717A]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                      {hasThanks && (
                        <div
                          style={{ fontFamily: "'Noto Serif KR', Georgia, serif" }}
                          className="w-7 h-7 rounded-[3px] border-[1.5px] border-[#B8523A] text-[#B8523A] flex flex-col items-center justify-center text-[9px] font-black leading-none -rotate-6 shrink-0"
                        >
                          <span>感</span>
                          <span>謝</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => triggerFoldTurn(1)} className="w-7 h-7 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer">
                        <ChevronLeft className="w-4 h-4 text-[#52525B]" />
                      </button>
                      <button type="button" onClick={() => triggerFoldTurn(-1)} className="w-7 h-7 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer">
                        <ChevronRight className="w-4 h-4 text-[#52525B]" />
                      </button>
                    </div>
                  </div>

                  {/* 5년 타임캡슐 스트립 */}
                  <div className="px-3 py-2 rounded-lg bg-[#FAFAFA] border border-[#E4E4E7] flex items-center gap-2 text-[11.5px]">
                    <History className="w-3.5 h-3.5 text-[#B8523A] shrink-0" />
                    <span className="truncate text-[#52525B]">
                      {pastRecordSummary
                        ? `${pastRecordSummary.year}년 오늘: ${pastRecordSummary.text}`
                        : `5년 타임캡슐 (${dtObj.getMonth() + 1}월 ${dtObj.getDate()}일 · 오늘의 기록이 내년에 열립니다)`}
                    </span>
                  </div>

                  {/* 영적 5종세트 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                      <span className="text-[#52525B] tracking-wider">DAILY ROUTINE · 영적 5종세트</span>
                      <span className="text-[#B8523A]">{doneCount}/5 ({Math.round((doneCount / 5) * 100)}%)</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {routineItems.map((item) => {
                        const active = Boolean(checks[item.id]);
                        const IconC = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => updateDay && updateDay({ checks: { ...checks, [item.id]: !active } })}
                            className={`py-2 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#18181B] border-[#18181B] text-white'
                                : 'bg-white border-[#E4E4E7] text-[#71717A] hover:border-[#B8523A]'
                            }`}
                          >
                            <IconC className="w-3.5 h-3.5" />
                            <span className="text-[11px] font-bold">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 오늘의 감사 */}
                  <div className="space-y-1.5 pt-1.5 border-t border-[#F4F4F5]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-[#B8523A]">GRATITUDE · 오늘의 감사</span>
                      <button
                        type="button"
                        onClick={() => setThanksList((prev) => [...prev, ''])}
                        className="text-[11px] font-bold text-[#B8523A] flex items-center gap-0.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> 줄 추가
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {thanksList.map((txt, idx) => (
                        <div key={idx} className="flex items-center gap-2 border-b border-[#EBEBEB] pb-1">
                          <span className="text-[11px] font-mono font-bold text-[#B8523A] w-3.5">{idx + 1}.</span>
                          <input
                            type="text"
                            value={txt}
                            onChange={(e) => {
                              const next = thanksList.map((v, i) => (i === idx ? e.target.value : v));
                              setThanksList(next);
                              persistLitePage(next, top3, graceQuote, mood);
                            }}
                            placeholder="오늘 감사한 일을 적어보세요..."
                            className="flex-1 min-w-0 bg-transparent text-[13px] outline-none placeholder:text-[#A1A1AA] select-text"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TODAY'S PLAN */}
                  <div className="space-y-1.5 pt-1.5 border-t border-[#F4F4F5]">
                    <span className="text-[11px] font-mono font-bold tracking-wider text-[#18181B] block">TODAY&apos;S PLAN</span>
                    {top3.map((item, idx) => (
                      <div key={item.id || idx} className="flex items-center gap-2 border-b border-[#F4F4F5] pb-1">
                        <button
                          type="button"
                          onClick={() => {
                            const next = top3.map((x, i) => (i === idx ? { ...x, done: !x.done } : x));
                            setTop3(next);
                            persistLitePage(thanksList, next, graceQuote, mood);
                          }}
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                            item.done ? 'bg-[#4A6B53] border-[#4A6B53] text-white' : 'border-[#D4D4D8] bg-white'
                          }`}
                        >
                          {item.done && <Check className="w-2.5 h-2.5" />}
                        </button>
                        <input
                          type="text"
                          value={item.text}
                          onChange={(e) => {
                            const next = top3.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x));
                            setTop3(next);
                            persistLitePage(thanksList, next, graceQuote, mood);
                          }}
                          placeholder={`오늘 꼭 실천할 계획 ${idx + 1}`}
                          className={`flex-1 min-w-0 bg-transparent text-[12.5px] outline-none placeholder:text-[#A1A1AA] select-text ${
                            item.done ? 'line-through opacity-50' : ''
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 우측 페이지 (순백색 무지) */}
                <div className="p-4 sm:p-6 md:pl-10 flex flex-col justify-between gap-4 md:overflow-y-auto hide-scrollbar bg-white">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-[#71717A] block">
                        PINNED · 고정 기도 · 감사 · 루틴
                      </span>
                      <div className="space-y-1.5">
                        {pinnedItems.length === 0 ? (
                          <p className="text-[12px] text-[#A1A1AA]">고정된 루틴이 없습니다. 다이어리에서 고정해 보세요.</p>
                        ) : (
                          pinnedItems.map((it) => (
                            <div key={it.id} className="text-[12.5px] flex items-baseline gap-1.5 leading-snug">
                              <span className={`text-[10.5px] font-bold shrink-0 ${it.col}`}>[{it.tag}]</span>
                              <span className="text-[#27272A] truncate">{it.text}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-[#F4F4F5]">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-[#4A6B53] block">
                        PRAYER LOG · 오늘의 기도 ({todayPrayers.length})
                      </span>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={newPrayerText}
                          onChange={(e) => setNewPrayerText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddPrayer()}
                          placeholder="오늘 드릴 기도제목 입력..."
                          className="flex-1 min-w-0 h-8 px-2 border-b border-[#EBEBEB] bg-transparent text-[12.5px] outline-none placeholder:text-[#A1A1AA] select-text"
                        />
                        <button
                          type="button"
                          onClick={handleAddPrayer}
                          className="px-3 h-8 rounded-md bg-[#4A6B53] text-white text-[11.5px] font-bold cursor-pointer shrink-0"
                        >
                          등록
                        </button>
                      </div>
                      <div className="space-y-1.5 pt-0.5 max-h-36 overflow-y-auto hide-scrollbar">
                        {todayPrayers.map((pr) => {
                          const isAns = pr.status === 'answered';
                          return (
                            <button
                              key={pr.id}
                              type="button"
                              onClick={() => handleTogglePrayer(pr.id)}
                              className="w-full py-0.5 flex items-center gap-2 text-left cursor-pointer"
                            >
                              <CheckCircle2 className={`w-4 h-4 shrink-0 ${isAns ? 'text-[#4A6B53]' : 'text-[#A1A1AA]'}`} />
                              <span className={`text-[12.5px] truncate ${isAns ? 'line-through text-[#A1A1AA]' : 'text-[#18181B]'}`}>
                                {decryptPrayerText(pr.text)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-3 border-t border-[#F4F4F5]">
                      <span className="text-[11px] font-mono font-bold tracking-wider text-[#3B526B] block">
                        VERSE &amp; GRACE · 오늘의 말씀 한 줄
                      </span>
                      <input
                        type="text"
                        value={graceQuote}
                        onChange={(e) => {
                          setGraceQuote(e.target.value);
                          persistLitePage(thanksList, top3, e.target.value, mood);
                        }}
                        placeholder="마음에 새긴 말씀이나 고백 한 줄..."
                        className="w-full bg-transparent border-b border-[#EBEBEB] pb-1.5 text-[13px] font-semibold outline-none placeholder:text-[#A1A1AA] select-text"
                      />
                    </div>
                  </div>

                  {/* 하단 액션 바 */}
                  <div className="pt-3 border-t border-[#F4F4F5] flex items-center justify-between gap-2 flex-wrap">
                    <label className="flex items-center gap-1.5 text-[11.5px] text-[#71717A] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hideToday}
                        onChange={(e) => setHideToday(e.target.checked)}
                        className="accent-[#B8523A]"
                      />
                      <span>오늘 그만 보기</span>
                    </label>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={handleCloseCover}
                        className="px-3.5 py-2 rounded-lg bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#3F3F46] text-[12px] font-bold cursor-pointer"
                      >
                        홈 화면
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleCloseCover();
                          setActiveScreen && setActiveScreen('diary');
                        }}
                        className="px-4 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-[12px] font-bold cursor-pointer"
                      >
                        다이어리 전체 펼치기 →
                      </button>
                    </div>
                  </div>
                </div>

                {/* PC/태블릿: 중앙 6공 링 기준 양면 폴드 넘김 */}
                {foldProgress !== 0 && (
                  <div
                    style={{
                      transformOrigin: foldProgress < 0 ? 'left center' : 'right center',
                      transform: `rotateY(${foldAngle}deg)`,
                      transition: isDragging ? 'none' : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                    className={`hidden md:block fold-leaf absolute inset-y-0 w-1/2 z-40 pointer-events-none ${
                      foldProgress < 0 ? 'left-1/2' : 'left-0'
                    }`}
                  >
                    <div
                      style={{
                        ...PLAIN_WHITE_PAPER_STYLE,
                        boxShadow: `inset ${foldProgress < 0 ? '28px' : '-28px'} 0 42px rgba(0,0,0,${foldShadeOpacity})`
                      }}
                      className="fold-face absolute inset-0 border border-[#E4E4E7]"
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `linear-gradient(${foldProgress < 0 ? '90deg' : '270deg'}, rgba(255,255,255,${foldShadeOpacity * 1.1}) 0%, transparent 45%)`
                        }}
                      />
                    </div>
                    <div
                      style={{
                        ...PLAIN_WHITE_PAPER_STYLE,
                        boxShadow: `inset ${foldProgress < 0 ? '-28px' : '28px'} 0 42px rgba(0,0,0,${foldShadeOpacity})`
                      }}
                      className="fold-face-back absolute inset-0 border border-[#E4E4E7]"
                    />
                  </div>
                )}

                {/* 모바일 전용: 전체 1장 통째로 부드럽게 넘김 */}
                {foldProgress !== 0 && (
                  <div
                    style={{
                      transform: `translateX(${foldProgress * 100}%)`,
                      transition: isDragging ? 'none' : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
                      boxShadow: '0 0 32px rgba(0,0,0,0.22)'
                    }}
                    className="md:hidden absolute inset-0 z-40 bg-white pointer-events-none border-x border-[#E4E4E7]"
                  />
                )}
              </div>

              {/* 속지 우측 모서리에 정확히 부착된 5색 견출지 (모바일 슬림 · PC 표준) */}
              <div className="flex flex-col justify-center gap-1 -ml-[1px] z-20 py-6">
                {INDEX_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      handleCloseCover();
                      setActiveScreen && setActiveScreen(tab.id);
                    }}
                    style={{ backgroundColor: tab.color }}
                    className="w-5 sm:w-6 py-2.5 sm:py-3 rounded-r-md text-white font-bold text-[9px] sm:text-[10px] shadow-sm hover:w-7 transition-all cursor-pointer flex items-center justify-center"
                    title={`${tab.label} 바로가기`}
                  >
                    <span style={{ writingMode: 'vertical-rl' }}>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}