// src/components/LeatherDiaryCoverOverlay.js (Full Cowhide · Wrap-Around Clasp · Single Smooth 3D Page Flip)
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
    base: 'radial-gradient(ellipse at 28% 20%, #B05F32 0%, #7C3B18 48%, #471F0A 85%, #2E1205 100%)',
    edgeBevel: '#3A1807',
    border: '#5A2910',
    stitch: 'rgba(246, 224, 190, 0.46)',
    debossText: 'rgba(32, 11, 3, 0.82)',
    debossHighlight: 'rgba(255, 226, 188, 0.28)',
    foil: '#EBD0A7',
    ribbon: '#7A231D'
  },
  espresso: {
    id: 'espresso',
    name: '에스프레소',
    swatch: '#362219',
    base: 'radial-gradient(ellipse at 28% 20%, #523628 0%, #2D1B13 50%, #170D08 88%, #0E0704 100%)',
    edgeBevel: '#120905',
    border: '#42291E',
    stitch: 'rgba(222, 190, 152, 0.36)',
    debossText: 'rgba(8, 4, 2, 0.88)',
    debossHighlight: 'rgba(226, 194, 158, 0.2)',
    foil: '#D8B98A',
    ribbon: '#8C3B2B'
  },
  navy: {
    id: 'navy',
    name: '미드나잇 네이비',
    swatch: '#1B283B',
    base: 'radial-gradient(ellipse at 28% 20%, #2D4363 0%, #18263B 50%, #0C1421 88%, #070C14 100%)',
    edgeBevel: '#080E18',
    border: '#2D4260',
    stitch: 'rgba(190, 208, 232, 0.34)',
    debossText: 'rgba(4, 8, 15, 0.88)',
    debossHighlight: 'rgba(196, 214, 236, 0.2)',
    foil: '#CBD5E1',
    ribbon: '#9A7B4F'
  },
  charcoal: {
    id: 'charcoal',
    name: '차콜 블랙',
    swatch: '#1E1F22',
    base: 'radial-gradient(ellipse at 28% 20%, #373A40 0%, #1E2024 50%, #101114 88%, #08090B 100%)',
    edgeBevel: '#0A0B0D',
    border: '#383A42',
    stitch: 'rgba(216, 216, 222, 0.3)',
    debossText: 'rgba(0, 0, 0, 0.9)',
    debossHighlight: 'rgba(255, 255, 255, 0.16)',
    foil: '#D4C5A9',
    ribbon: '#7F1D1D'
  },
  forest: {
    id: 'forest',
    name: '포레스트 그린',
    swatch: '#1F3A2E',
    base: 'radial-gradient(ellipse at 28% 20%, #335E4A 0%, #1C372B 50%, #0E1F17 88%, #08130E 100%)',
    edgeBevel: '#091510',
    border: '#2E5443',
    stitch: 'rgba(214, 228, 210, 0.36)',
    debossText: 'rgba(4, 14, 9, 0.88)',
    debossHighlight: 'rgba(210, 232, 216, 0.2)',
    foil: '#DEC99A',
    ribbon: '#8F6A32'
  }
};

// 진짜 소가죽(Full-grain Cowhide) 입체 엠보싱 + 모공 텍스처 SVG
const COWHIDE_EMBOSS_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cfilter id='cowhide'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.065 0.085' numOctaves='4' seed='7' result='noise'/%3E%3CfeDiffuseLighting in='noise' lighting-color='%23ffffff' surfaceScale='2.2' result='light'%3E%3CfeDistantLight azimuth='45' elevation='58'/%3E%3C/feDiffuseLighting%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23cowhide)' opacity='0.28'/%3E%3C/svg%3E";

const COWHIDE_PORE_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='pore'%3E%3CfeTurbulence type='turbulence' baseFrequency='0.42' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23pore)' opacity='0.14'/%3E%3C/svg%3E";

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

export default function LeatherDiaryCoverOverlay({
  isOpen,
  onClose,
  onOpenFullDiary,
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

  // 'closed' -> 'opening' -> 'open'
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

  // 단일 통합 3D 책장 넘김 상태 (드래그 각도에서 되감기 없이 그대로 이어서 넘어감)
  const [leafState, setLeafState] = useState({ active: false, side: 'right', angle: 0, animating: false });
  const flipLockRef = useRef(false);
  const swipeRef = useRef({ active: false, startX: 0, startY: 0, width: 300, axis: null });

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

  // 버튼 클릭 시 3D 책장 넘김 (-1: 다음날, +1: 이전날)
  const triggerBookFlip = useCallback(
    (dir) => {
      if (flipLockRef.current) return;
      flipLockRef.current = true;
      const side = dir < 0 ? 'right' : 'left';
      setLeafState({ active: true, side, angle: 0, animating: false });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setLeafState({ active: true, side, angle: dir < 0 ? -180 : 180, animating: true });
        });
      });

      setTimeout(() => {
        if (setDate) setDate(addDays(date, dir < 0 ? 1 : -1));
      }, 210);

      setTimeout(() => {
        setLeafState({ active: false, side: 'right', angle: 0, animating: false });
        flipLockRef.current = false;
      }, 450);
    },
    [setDate, date]
  );

  const isInteractiveTarget = (el) => {
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(el.closest('input, textarea, select, button, label, a'));
  };

  const handleTouchStart = (e) => {
    if (bookStage !== 'open' || flipLockRef.current) return;
    if (e.touches.length !== 1 || isInteractiveTarget(e.target)) {
      swipeRef.current.active = false;
      return;
    }
    const t0 = e.touches[0];
    const w = e.currentTarget.getBoundingClientRect().width || window.innerWidth;
    swipeRef.current = { active: true, startX: t0.clientX, startY: t0.clientY, width: Math.max(200, w * 0.55), axis: null };
  };

  const handleTouchMove = (e) => {
    const st = swipeRef.current;
    if (!st.active || e.touches.length !== 1) return;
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

  const handleTouchEnd = (e) => {
    const st = swipeRef.current;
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
      const dir = prog < 0 ? -1 : 1;
      setLeafState({
        active: true,
        side: dir < 0 ? 'right' : 'left',
        angle: dir < 0 ? -180 : 180,
        animating: true
      });

      setTimeout(() => {
        if (setDate) setDate(addDays(date, dir < 0 ? 1 : -1));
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

  return (
    <div
      onClick={handleCloseCover}
      className="fixed inset-0 z-[260] bg-black/68 backdrop-blur-md flex items-center justify-center p-0 sm:p-5 select-none overflow-hidden"
    >
      <style>{`
        .book-3d-stage { perspective: 2400px; }
        .book-leaf-3d { transform-style: preserve-3d; }
        .leaf-front, .leaf-back { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
        .leaf-back { transform: rotateY(180deg); }
        @keyframes spreadAppear {
          0%   { opacity: 0.35; transform: scale(0.95); }
          100% { opacity: 1; transform: scale(1); }
        }
        .spread-open-anim {
          animation: spreadAppear 380ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      {/* ================================================================= */}
      {/* STATE 1: 닫혀 있는 진짜 소가죽 다이어리 (똑딱이가 종이 뭉치를 감싸는 구조) */}
      {/* ================================================================= */}
      {bookStage !== 'open' && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleOpenBook();
          }}
          onTouchStart={(e) => {
            if (e.touches.length === 1 && !isInteractiveTarget(e.target)) {
              coverSwipeStartRef.current = e.touches[0].clientX;
            }
          }}
          onTouchEnd={(e) => {
            if (coverSwipeStartRef.current === null) return;
            const dx = e.changedTouches[0].clientX - coverSwipeStartRef.current;
            coverSwipeStartRef.current = null;
            if (Math.abs(dx) > 28) handleOpenBook();
          }}
          style={{
            transform:
              bookStage === 'opening'
                ? 'perspective(1800px) rotateY(-58deg) scale(1.03)'
                : 'perspective(1800px) rotateY(0deg)',
            opacity: bookStage === 'opening' ? 0 : 1,
            transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease'
          }}
          className="relative w-full h-[100dvh] sm:w-[90vw] sm:max-w-[440px] sm:h-[78dvh] sm:max-h-[650px] flex items-stretch cursor-pointer group"
        >
          {/* 하단 직조 북마크 리본 */}
          <div
            style={{ backgroundColor: leather.ribbon, boxShadow: '2px 6px 12px rgba(0,0,0,0.45)' }}
            className="hidden sm:block absolute -bottom-[22px] left-[28%] w-[18px] h-[30px] z-0"
          />

          {/* 뒤표지(가죽 두께) + 그 사이에 끼워진 흰 종이 뭉치(속지) */}
          <div
            style={{ background: leather.edgeBevel, borderColor: leather.border }}
            className="hidden sm:block absolute top-[4px] bottom-[4px] -right-[14px] w-[18px] rounded-r-[16px] border-y border-r z-0 shadow-2xl"
          />
          <div
            className="hidden sm:block absolute top-[14px] bottom-[14px] -right-[10px] w-[13px] rounded-r-[4px] z-10"
            style={{
              background:
                'repeating-linear-gradient(to right, #FAF9F6 0px, #FAF9F6 1.5px, #DCD7CE 2px, #FAF9F6 3px)',
              boxShadow: 'inset 2px 0 4px rgba(0,0,0,0.18), inset -1px 0 3px rgba(0,0,0,0.12)'
            }}
          />

          {/* 뒤표지에서 나와 종이 뭉치를 감싸고 앞표지 위로 덮이는 진짜 똑딱이 스트랩 */}
          <div
            style={{
              background: leather.base,
              borderColor: leather.border,
              boxShadow: '-10px 8px 22px rgba(0,0,0,0.62), inset 0 1px 1px rgba(255,255,255,0.24)'
            }}
            className="absolute -right-[14px] top-1/2 -translate-y-1/2 w-[82px] sm:w-[92px] h-[50px] rounded-l-[14px] rounded-r-[8px] border z-30 flex items-center pl-4 group-hover:translate-x-[2px] transition-transform overflow-hidden"
          >
            <div
              style={{ backgroundImage: `url("${COWHIDE_EMBOSS_URI}")`, backgroundSize: '180px 180px' }}
              className="absolute inset-0 opacity-90 mix-blend-overlay pointer-events-none"
            />
            <div
              style={{ borderColor: leather.stitch }}
              className="absolute inset-[4px] rounded-l-[10px] rounded-r-[5px] border border-dashed pointer-events-none"
            />
            {/* 앤틱 황동 스냅 버튼 */}
            <div
              className="w-[18px] h-[18px] rounded-full relative z-10"
              style={{
                background: 'radial-gradient(circle at 35% 30%, #F9E5BA 0%, #B38844 52%, #4A3311 100%)',
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.75), 0 2px 5px rgba(0,0,0,0.7)'
              }}
            />
          </div>

          {/* 앞표지 소가죽 본체 */}
          <div
            style={{
              background: leather.base,
              borderColor: leather.border,
              boxShadow:
                '0 34px 76px rgba(0,0,0,0.75), inset 0 2px 4px rgba(255,255,255,0.18), inset -12px 0 28px rgba(0,0,0,0.45)'
            }}
            className="relative z-20 flex-1 rounded-none sm:rounded-l-[10px] sm:rounded-r-[20px] border overflow-hidden flex flex-col justify-between p-6 sm:p-9 pt-[max(24px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]"
          >
            {/* 소가죽 엠보싱 + 모공 2중 텍스처 */}
            <div
              style={{ backgroundImage: `url("${COWHIDE_EMBOSS_URI}")`, backgroundSize: '210px 210px' }}
              className="absolute inset-0 pointer-events-none opacity-100 mix-blend-overlay"
            />
            <div
              style={{ backgroundImage: `url("${COWHIDE_PORE_URI}")`, backgroundSize: '150px 150px' }}
              className="absolute inset-0 pointer-events-none opacity-90 mix-blend-multiply"
            />
            {/* 가장자리 빈티지 에이징 음영 */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ boxShadow: 'inset 0 0 85px rgba(0,0,0,0.62), inset 0 0 24px rgba(0,0,0,0.38)' }}
            />

            {/* 좌측 제본 등(Spine) & 4단 양장 리브 */}
            <div
              className="absolute inset-y-0 left-0 w-[32px] sm:w-[36px] pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(255,255,255,0.12) 28%, rgba(0,0,0,0.4) 64%, rgba(255,255,255,0.06) 82%, transparent 100%)'
              }}
            >
              {[18, 36, 64, 82].map((pct) => (
                <div
                  key={pct}
                  style={{
                    top: `${pct}%`,
                    background:
                      'linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(255,255,255,0.18) 45%, rgba(0,0,0,0.58) 100%)'
                  }}
                  className="absolute left-0 right-[6px] h-[7px] rounded-r-sm"
                />
              ))}
            </div>

            {/* 새들 스티치 */}
            <div
              style={{ borderColor: leather.stitch }}
              className="hidden sm:block absolute top-[11px] bottom-[11px] left-[34px] right-[11px] rounded-r-[14px] rounded-l-[3px] border border-dashed pointer-events-none"
            />

            {/* 상단: 가죽 컬러 스와치 + 닫기 */}
            <div onClick={(e) => e.stopPropagation()} className="relative z-20 flex items-center justify-between pl-6 sm:pl-7">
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
                className="w-8 h-8 rounded-full bg-black/30 hover:bg-black/55 text-white/85 flex items-center justify-center cursor-pointer"
                title="닫고 홈으로"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 중앙 불박 각인 */}
            <div className="relative z-10 pl-6 pr-8 sm:pl-9 sm:pr-9 my-auto">
              <div
                style={{
                  borderColor: leather.debossText,
                  boxShadow: `inset 0 1px 0 ${leather.debossHighlight}, 0 1px 0 ${leather.debossHighlight}`
                }}
                className="mx-auto w-full max-w-[270px] py-7 px-4 border rounded-[6px] text-center space-y-3"
              >
                <span
                  style={{ color: leather.debossText, textShadow: `0 1px 0 ${leather.debossHighlight}` }}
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
                  className="text-[32px] sm:text-[38px] font-bold tracking-[0.18em] leading-none whitespace-nowrap pl-[0.18em]"
                >
                  DIARY
                </h1>
                <div
                  className="w-8 h-[1.5px] mx-auto"
                  style={{ backgroundColor: leather.debossText, boxShadow: `0 1px 0 ${leather.debossHighlight}` }}
                />
                <span
                  style={{ color: leather.debossText, textShadow: `0 1px 0 ${leather.debossHighlight}` }}
                  className="text-[11px] font-mono font-bold tracking-[0.2em] block whitespace-nowrap"
                >
                  {dtObj.getFullYear()} · {authUser?.name || 'FAITH LOG'}
                </span>
              </div>
            </div>

            <div className="relative z-10 pl-6 sm:pl-7 text-center">
              <span
                style={{ color: leather.foil }}
                className="text-[11.5px] font-medium tracking-wider opacity-80 group-hover:opacity-100 transition-opacity"
              >
                표지를 터치하거나 밀어서 펼치기
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STATE 2: 펼쳐진 가죽 바인더 (두툼한 가죽 베벨 · 겹쳐진 속지 · 3D 책장 넘김) */}
      {/* ================================================================= */}
      {bookStage === 'open' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="book-3d-stage spread-open-anim relative w-full h-[100dvh] sm:w-[96vw] sm:h-[90dvh] md:w-[90vw] md:max-w-[1260px] md:h-[85dvh] md:min-h-[620px] flex items-stretch"
        >
          {/* 두툼한 소가죽 외곽 커버 (입체 베벨 & 두께감) */}
          <div
            style={{
              background: leather.base,
              borderColor: leather.border,
              boxShadow: `0 36px 90px rgba(0,0,0,0.78), 0 8px 0 ${leather.edgeBevel}, inset 0 2px 3px rgba(255,255,255,0.22), inset 0 -4px 10px rgba(0,0,0,0.5)`
            }}
            className="relative flex-1 rounded-none sm:rounded-[26px] p-2 sm:p-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(10px,env(safe-area-inset-bottom))] border-2 overflow-hidden flex flex-col"
          >
            {/* 소가죽 2중 텍스처 */}
            <div
              style={{ backgroundImage: `url("${COWHIDE_EMBOSS_URI}")`, backgroundSize: '210px 210px' }}
              className="absolute inset-0 pointer-events-none opacity-95 mix-blend-overlay"
            />
            <div
              style={{ backgroundImage: `url("${COWHIDE_PORE_URI}")`, backgroundSize: '150px 150px' }}
              className="absolute inset-0 pointer-events-none opacity-80 mix-blend-multiply"
            />
            <div
              style={{ borderColor: leather.stitch }}
              className="hidden sm:block absolute inset-[8px] rounded-[19px] border border-dashed pointer-events-none"
            />

            {/* 상단 가죽 헤더 */}
            <div className="relative z-20 flex items-center justify-between gap-2 px-1.5 pb-2.5 shrink-0">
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
                <div className="flex items-center gap-1 bg-black/30 px-2 py-1 rounded-full border border-white/10">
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

            {/* 속지 뭉치(겹쳐진 종이 레이어) + 인덱스 탭 */}
            <div className="relative z-10 flex-1 min-h-0 flex items-stretch px-0 sm:px-1.5 pb-1">
              {/* 좌측 겹쳐진 종이 뭉치 단면 (PC/태블릿) */}
              <div
                className="hidden md:block w-[10px] my-[4px] rounded-l-[6px] shrink-0"
                style={{
                  background: 'repeating-linear-gradient(to right, #D7D2C8 0px, #F4F2EC 2px, #E2DDD3 3px)',
                  boxShadow: '-3px 4px 10px rgba(0,0,0,0.35)'
                }}
              />

              {/* 메인 양면 속지 컨테이너 */}
              <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{
                  backgroundColor: '#FFFFFF',
                  boxShadow:
                    '0 5px 0 #ECE9E2, 0 9px 0 #DFDBD2, 0 12px 24px rgba(0,0,0,0.45)'
                }}
                className="book-3d-stage relative flex-1 grid grid-cols-1 md:grid-cols-2 rounded-[8px] sm:rounded-[6px] overflow-hidden text-[#1F1F22]"
              >
                <RealisticSixRingSpine />

                {/* ================= 진짜 3D 책장 넘김 리프 (PC/태블릿) ================= */}
                {leafState.active && (
                  <div
                    style={{
                      transformOrigin: leafState.side === 'right' ? 'left center' : 'right center',
                      transform: `rotateY(${leafState.angle}deg)`,
                      transition: leafState.animating ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
                    }}
                    className={`hidden md:block book-leaf-3d absolute inset-y-0 w-1/2 z-40 pointer-events-none ${
                      leafState.side === 'right' ? 'left-1/2' : 'left-0'
                    }`}
                  >
                    <div
                      className="leaf-front absolute inset-0 bg-[#FCFBFA] border border-[#E4E0D8] flex flex-col justify-between p-6"
                      style={{
                        boxShadow: 'inset 18px 0 32px rgba(0,0,0,0.12), -6px 0 24px rgba(0,0,0,0.22)'
                      }}
                    >
                      <div className="space-y-3 opacity-35">
                        <div className="h-3 w-28 bg-[#D4D0C8] rounded" />
                        <div className="h-px w-full bg-[#E5E2DA]" />
                        <div className="h-2.5 w-3/4 bg-[#E5E2DA] rounded" />
                        <div className="h-2.5 w-5/6 bg-[#E5E2DA] rounded" />
                        <div className="h-2.5 w-2/3 bg-[#E5E2DA] rounded" />
                      </div>
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'linear-gradient(90deg, rgba(255,255,255,0.5) 0%, transparent 45%, rgba(0,0,0,0.06) 100%)'
                        }}
                      />
                    </div>
                    <div
                      className="leaf-back absolute inset-0 bg-[#F7F5F0] border border-[#E4E0D8]"
                      style={{
                        boxShadow: 'inset -18px 0 32px rgba(0,0,0,0.14), 6px 0 24px rgba(0,0,0,0.22)'
                      }}
                    />
                  </div>
                )}

                {/* ================= 모바일 전용 3D 한 장 넘김 리프 ================= */}
                {leafState.active && (
                  <div
                    style={{
                      transformOrigin: leafState.side === 'right' ? 'left center' : 'right center',
                      transform: `rotateY(${Math.max(-115, Math.min(115, leafState.angle * 0.65))}deg)`,
                      transition: leafState.animating ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
                    }}
                    className="md:hidden book-leaf-3d absolute inset-0 z-40 pointer-events-none bg-white border-x border-[#DCD7CE]"
                  >
                    <div
                      className="absolute inset-0"
                      style={{
                        background: 'linear-gradient(90deg, rgba(0,0,0,0.12) 0%, transparent 22%, rgba(0,0,0,0.08) 100%)'
                      }}
                    />
                  </div>
                )}

                {/* 좌측 페이지 (순백색 무지 + 중앙 제본 안쪽 음영) */}
                <div
                  style={{ boxShadow: 'inset -14px 0 22px -12px rgba(0,0,0,0.12)' }}
                  className="p-4 sm:p-6 md:pr-10 flex flex-col gap-3.5 sm:gap-4 border-b md:border-b-0 md:border-r border-[#EBEBEB] overflow-y-auto hide-scrollbar bg-white"
                >
                  <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-2.5 sm:pb-3">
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
                      <button
                        type="button"
                        onClick={() => triggerBookFlip(1)}
                        className="w-8 h-8 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer"
                        title="이전 날짜"
                      >
                        <ChevronLeft className="w-4 h-4 text-[#52525B]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerBookFlip(-1)}
                        className="w-8 h-8 rounded-lg border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] flex items-center justify-center cursor-pointer"
                        title="다음 날짜"
                      >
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

                {/* 우측 페이지 (순백색 무지 + 중앙 제본 안쪽 음영) */}
                <div
                  style={{ boxShadow: 'inset 14px 0 22px -12px rgba(0,0,0,0.12)' }}
                  className="p-4 sm:p-6 md:pl-10 flex flex-col justify-between gap-4 overflow-y-auto hide-scrollbar bg-white"
                >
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
                          if (hideToday) {
                            try {
                              localStorage.setItem('gtc_diary_cover_hide_date', date);
                            } catch (_) {}
                          }
                          if (typeof onOpenFullDiary === 'function') {
                            onOpenFullDiary();
                          } else {
                            onClose();
                            setActiveScreen && setActiveScreen('diary');
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#18181B] hover:bg-[#27272A] text-white text-[12px] font-bold cursor-pointer"
                      >
                        다이어리 전체 펼치기 →
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 우측 겹쳐진 종이 뭉치 단면 (PC/태블릿) */}
              <div
                className="hidden md:block w-[10px] my-[4px] rounded-r-[6px] shrink-0"
                style={{
                  background: 'repeating-linear-gradient(to right, #F4F2EC 0px, #E2DDD3 2px, #D7D2C8 3px)',
                  boxShadow: '3px 4px 10px rgba(0,0,0,0.35)'
                }}
              />

              {/* 속지 우측 모서리 인덱스 탭 */}
              <div className="flex flex-col justify-center gap-1 -ml-[1px] z-20 py-6">
                {INDEX_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'diary' && typeof onOpenFullDiary === 'function') {
                        if (hideToday) {
                          try {
                            localStorage.setItem('gtc_diary_cover_hide_date', date);
                          } catch (_) {}
                        }
                        onOpenFullDiary();
                      } else {
                        handleCloseCover();
                        setActiveScreen && setActiveScreen(tab.id);
                      }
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