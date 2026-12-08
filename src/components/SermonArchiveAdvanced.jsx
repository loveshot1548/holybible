// src/components/SermonArchiveAdvanced.jsx
// 삶의 실천과 언약 선언 — 상용 SaaS UI/UX 고도화 · AES-256 · 양방향 상태 동기화 · 영역 관리 · 필터/검색
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ChevronLeft,
  Check,
  X,
  Plus,
  BookOpen,
  Share2,
  Target,
  Calendar,
  Flame,
  GraduationCap,
  SlidersHorizontal,
  Trash2,
  Edit3,
  Search,
  Link2,
  Menu,
  CheckCircle2,
  Clock,
  Layers,
  Tag
} from 'lucide-react';
import CryptoJS from 'crypto-js';

// =====================================================================
// 1. 보안 표준화: AES-256 종단간 암호화 (Cell / PrayerBox / ApplyTracker 통일)
// =====================================================================
const CHAT_SECRET_KEY = process.env.REACT_APP_CHAT_SECRET || 'tree-secret-key-2026';
const ENC_PREFIX_V2 = 'ENC_GTC_v2::';
const ENC_PREFIX_V1 = 'ENC_GTC_v1::';

const encryptField = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (plainText.startsWith(ENC_PREFIX_V2) || plainText.startsWith(ENC_PREFIX_V1)) return plainText;
  try {
    const cipher = CryptoJS.AES.encrypt(plainText, CHAT_SECRET_KEY).toString();
    return `${ENC_PREFIX_V2}${cipher}`;
  } catch (_) {
    return plainText;
  }
};

// 한국 로컬 날짜(YYYY-MM-DD) — 새벽 UTC 밀림 방지
const getLocalYmd = (offsetDays = 0) => {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getLocalJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === 'null' || raw === 'undefined') return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const setLocalJson = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
};

// =====================================================================
// 2. 기본 삶의 영역 & 12대 신학 테마
// =====================================================================
const DEFAULT_CATEGORIES = [
  '개인 영성',
  '가정과 관계',
  '일터와 소명',
  '교회와 목장',
  '재정과 일상'
];

const THEOLOGY_THEMES = [
  { id: '구원론', label: '구원론 · 칭의와 은혜' },
  { id: '신론', label: '신론 · 주권과 섭리' },
  { id: '말씀론', label: '말씀론 · 계시 의존' },
  { id: '기독론', label: '기독론 · 자기 부인' },
  { id: '인간론/회개', label: '인간론 · 정직한 회개' },
  { id: '기도론', label: '기도론 · 언약적 기도' },
  { id: '고난의신비', label: '고난론 · 연단과 성화' },
  { id: '성령론', label: '성령론 · 영적 분별' },
  { id: '청지기론', label: '청지기론 · 일터 소명' },
  { id: '언약가정', label: '언약가정 · 신앙 전수' },
  { id: '교회론', label: '교회론 · 공동체 섬김' },
  { id: '선교/제자도', label: '제자도 · 삶의 재생산' }
];

export default function SermonArchiveAdvanced({
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  dailyData = {},
  getArr = (arr) => (Array.isArray(arr) ? arr : []),
  updateDay,
  authUser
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

  // 글로벌 SaaS 3색 조화 토큰 (PrayerBox / Cell / ApplyTracker 통일)
  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#F5F6F8]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#262B36] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2563EB]'
    : 'bg-[#F8F9FA] border-[#E5E8EC] text-[#191F28] placeholder:text-[#94A3B8] focus:border-[#2563EB]';

  // 5대 메인 뷰
  const [activeView, setActiveView] = useState('write'); // 'write' | 'pending' | 'matrix' | 'feed' | 'stats'
  const [matrixDimension, setMatrixDimension] = useState('resolution'); // 'resolution' | 'date' | 'learning'
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [feedSearch, setFeedSearch] = useState('');
  const [syncTick, setSyncTick] = useState(0);

  // 커스텀 영역 상태
  const [lifeCategories, setLifeCategories] = useState(() => {
    const saved = getLocalJson('custom_life_cats_v4', null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CATEGORIES;
  });
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  // 실천 로그
  const [lifeWorshipLogs, setLifeWorshipLogs] = useState(() => getLocalJson('life_worship_logs_v3', []));
  const [editingLogId, setEditingLogId] = useState(null);
  const [editingActionText, setEditingActionText] = useState('');

  // 오늘의 믿음 선언문
  const [todayDeclaration, setTodayDeclaration] = useState(() => {
    try {
      return localStorage.getItem('today_spiritual_declaration_v1') || '';
    } catch {
      return '';
    }
  });
  const [isDeclaring, setIsDeclaring] = useState(false);

  // 영적 시즌 키워드
  const [seasonKeywords, setSeasonKeywords] = useState(() =>
    getLocalJson('spiritual_season_kws_v2', ['광야의 훈련', '믿음의 순종'])
  );
  const [newKeyword, setNewKeyword] = useState('');

  // 작성 폼 상태
  const [formCategory, setFormCategory] = useState(lifeCategories[0] || DEFAULT_CATEGORIES[0]);
  const [formTheme, setFormTheme] = useState(THEOLOGY_THEMES[0].id);
  const [formEvent, setFormEvent] = useState('');
  const [formInterpretation, setFormInterpretation] = useState('');
  const [formAction, setFormAction] = useState('');
  const [formVerse, setFormVerse] = useState('');
  const [linkedQuestions, setLinkedQuestions] = useState([]);

  const [toastMsg, setToastMsg] = useState('');
  const [exportModal, setExportModal] = useState({ isOpen: false, type: '', previewText: '' });

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2300);
  }, []);

  useEffect(() => {
    setLocalJson('life_worship_logs_v3', lifeWorshipLogs);
    window.dispatchEvent(new Event('storage'));
  }, [lifeWorshipLogs]);

  useEffect(() => {
    setLocalJson('custom_life_cats_v4', lifeCategories);
  }, [lifeCategories]);

  useEffect(() => {
    setLocalJson('spiritual_season_kws_v2', seasonKeywords);
  }, [seasonKeywords]);

  useEffect(() => {
    try {
      localStorage.setItem('today_spiritual_declaration_v1', todayDeclaration);
    } catch (_) {}
  }, [todayDeclaration]);

  // 1. 미해결 QT / 예배 적용 과제 큐
  const pendingQuestions = useMemo(() => {
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };
    const list = [];

    Object.entries(mergedDaily).forEach(([dKey, dayVal]) => {
      if (!dayVal || typeof dayVal !== 'object') return;
      const qs = getArr(dayVal.applyQuestions).filter((q) => q && String(q).trim().length > 0);
      const completed = getArr(dayVal.completedActions);
      qs.forEach((q, idx) => {
        if (!completed.includes(idx)) {
          list.push({
            date: dKey,
            qIdx: idx,
            text: String(q).trim(),
            source: '예배 적용질문',
            verse: dayVal.sermonReference || dayVal.qtReference || ''
          });
        }
      });
      const res = getArr(dayVal.resolutions);
      res.forEach((r) => {
        if (r && !completed.includes(r)) {
          list.push({
            date: dKey,
            qIdx: r,
            text: String(r).trim(),
            source: '말씀 결단',
            verse: dayVal.sermonReference || dayVal.qtReference || ''
          });
        }
      });
    });

    return list.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [dailyData, getArr, syncTick]);

  // 2. 통합 영적 아카이브 & 3대 차원 누적 통계
  const stats = useMemo(() => {
    const unifiedList = [];
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };
    const dailyStatusMap = getLocalJson('covenant_daily_status_v2', {});

    Object.entries(mergedDaily).forEach(([dKey, dVal]) => {
      if (!dVal || typeof dVal !== 'object') return;
      const qList = getArr(dVal.applyQuestions).filter((q) => q && String(q).replace(/[음성녹음]/g, '').trim().length > 0);
      const resList = getArr(dVal.resolutions);
      if (qList.length > 0 || dVal.qtActionItem || dVal.sermonActionItem || resList.length > 0) {
        const id = `DAILY_${dKey}`;
        const savedStatus = dailyStatusMap[id];
        const defaultStatus = dVal.qtActionCompleted || dVal.sermonActionCompleted ? 'VICTORY' : 'DECLARED';
        unifiedList.push({
          id,
          type: 'QT_SERMON',
          date: dKey,
          category: '개인 영성',
          theme: '말씀론',
          questions: qList,
          verse: dVal.sermonReference || dVal.qtReference || '',
          action: dVal.sermonActionItem || dVal.qtActionItem || resList[0] || qList[0] || '',
          event: dVal.sermonTitle || dVal.qtTitle || '',
          interpretation: dVal.sermonConviction || dVal.qtGraceLine || '',
          status: savedStatus || defaultStatus
        });
      }
    });

    (Array.isArray(lifeWorshipLogs) ? lifeWorshipLogs : []).forEach((log) => {
      if (!log) return;
      unifiedList.push({
        ...log,
        type: 'LIFE_LOG',
        status: log.status || 'DECLARED'
      });
    });

    unifiedList.sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));

    let totalActions = 0;
    let completedActions = 0;
    const byCategory = {};
    const byTheme = {};
    const byDate = {};

    unifiedList.forEach((item) => {
      totalActions += 1;
      if (item.status === 'VICTORY') completedActions += 1;
      const cat = item.category || '개인 영성';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
      const thm = item.theme || '말씀론';
      byTheme[thm] = (byTheme[thm] || 0) + 1;
      if (item.date) byDate[item.date] = (byDate[item.date] || 0) + 1;
    });

    const completionRate = totalActions === 0 ? 0 : Math.round((completedActions / totalActions) * 100);
    return { unifiedList, totalActions, completedActions, completionRate, byCategory, byTheme, byDate };
  }, [dailyData, getArr, lifeWorshipLogs, syncTick]);

  const filteredFeedList = useMemo(() => {
    const q = feedSearch.trim().toLowerCase();
    return stats.unifiedList.filter((item) => {
      const matchCat = activeCategoryFilter === 'ALL' || item.category === activeCategoryFilter;
      const matchQ =
        !q ||
        (item.action || '').toLowerCase().includes(q) ||
        (item.event || '').toLowerCase().includes(q) ||
        (item.interpretation || '').toLowerCase().includes(q) ||
        (item.verse || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [stats.unifiedList, activeCategoryFilter, feedSearch]);

  // 질문 바인딩
  const handleInjectQuestion = (q, targetField = 'interpretation') => {
    const isAlready = linkedQuestions.some((l) => l.qIdx === q.qIdx && l.date === q.date);
    if (!isAlready) setLinkedQuestions((prev) => [...prev, q]);
    if (q.verse) setFormVerse(q.verse);

    if (targetField === 'interpretation') {
      setFormInterpretation((prev) => (prev ? `${prev}\n[말씀 질문] ${q.text}` : `[말씀 질문] ${q.text}`));
    } else {
      setFormEvent((prev) => (prev ? `${prev}\n[직면 상황] ${q.text}` : `[직면 상황] ${q.text}`));
    }
    showToast('과제가 작성 폼에 연결되었습니다.');
    setActiveView('write');
  };

  // 선언 / 완수 저장
  const handleSaveActionDeclaration = (asVictory = false) => {
    if (!formEvent.trim() && !formInterpretation.trim() && !formAction.trim()) {
      return showToast('상황, 말씀 해석, 구체적 결단 중 한 가지 이상 입력해주세요.');
    }

    const newLog = {
      id: Date.now(),
      date: getLocalYmd(),
      category: formCategory,
      theme: formTheme,
      verse: formVerse.trim() || '',
      event: formEvent.trim(),
      interpretation: formInterpretation.trim(),
      action: formAction.trim(),
      status: asVictory ? 'VICTORY' : 'DECLARED',
      linked: linkedQuestions
    };

    if (linkedQuestions.length > 0) {
      const qtDaily = getLocalJson('qt_daily', {});
      linkedQuestions.forEach((lq) => {
        const dayData = qtDaily[lq.date] || dailyData[lq.date] || {};
        const comp = getArr(dayData.completedActions);
        if (!comp.includes(lq.qIdx)) {
          const nextComp = [...comp, lq.qIdx];
          qtDaily[lq.date] = { ...dayData, completedActions: nextComp };
          if (typeof updateDay === 'function' && lq.date === getLocalYmd()) {
            updateDay({ completedActions: nextComp });
          }
        }
      });
      setLocalJson('qt_daily', qtDaily);
    }

    setLifeWorshipLogs((prev) => [newLog, ...prev]);
    setFormEvent('');
    setFormInterpretation('');
    setFormAction('');
    setFormVerse('');
    setLinkedQuestions([]);
    setSyncTick((n) => n + 1);
    showToast(asVictory ? '순종 완료로 기록되었습니다.' : '믿음의 결단이 선언되었습니다.');
  };

  // 상태 토글 (LIFE_LOG + QT_SERMON 모두 완벽 저장)
  const handleToggleStatus = (item) => {
    const nextStatus = item.status === 'VICTORY' ? 'DECLARED' : 'VICTORY';
    if (item.type === 'LIFE_LOG') {
      setLifeWorshipLogs((prev) => prev.map((log) => (log.id === item.id ? { ...log, status: nextStatus } : log)));
    } else {
      const statusMap = getLocalJson('covenant_daily_status_v2', {});
      statusMap[item.id] = nextStatus;
      setLocalJson('covenant_daily_status_v2', statusMap);
      setSyncTick((n) => n + 1);
    }
    showToast(nextStatus === 'VICTORY' ? '실천 완료로 변경되었습니다.' : '실천 중 상태로 변경되었습니다.');
  };

  const handleSaveEditLog = (id) => {
    const clean = editingActionText.trim();
    if (!clean) return;
    setLifeWorshipLogs((prev) => prev.map((log) => (log.id === id ? { ...log, action: clean } : log)));
    setEditingLogId(null);
    setEditingActionText('');
    showToast('실천 내용이 수정되었습니다.');
  };

  const handleDeleteLog = (id) => {
    if (!window.confirm('이 실천 기록을 삭제하시겠습니까?')) return;
    setLifeWorshipLogs((prev) => prev.filter((log) => log.id !== id));
    showToast('삭제되었습니다.');
  };

  const openExportModal = (item, type) => {
    const bibleWord = item.verse || '해당일 묵상 본문';
    const eventFact = item.event || '일상의 자리';
    const insightText = item.interpretation || '말씀을 통해 깨달은 은혜';
    const actionPlan = item.action || '구체적 순종 결단';

    const template =
      type === 'testimony'
        ? `[구속사 간증 나눔] ${item.category || '일상'}\n\n1. 붙잡은 말씀\n${bibleWord}\n\n2. 직면한 상황\n${eventFact}\n\n3. 말씀의 재해석\n${insightText}\n\n4. 믿음의 선언과 순종\n${actionPlan}\n\n5. 감사와 고백\n오직 주님이 하셨습니다.`
        : `[목장 나눔 실천 보고]\n일자: ${item.date} (${item.category || '개인 영성'})\n말씀: ${bibleWord}\n상황: ${eventFact}\n해석: ${insightText}\n실천: ${actionPlan}`;

    setExportModal({ isOpen: true, type, previewText: template });
  };

  const executeExport = () => {
    const clean = exportModal.previewText.trim();
    if (!clean) return;

    if (exportModal.type === 'testimony') {
      const diaries = getLocalJson('goodtree_diary_entries', []);
      diaries.push({ id: Date.now(), date: getLocalYmd(), content: encryptField(clean) });
      setLocalJson('goodtree_diary_entries', diaries);
      window.dispatchEvent(new Event('storage'));
      showToast('감사 일기장에 저장되었습니다.');
      if (setActiveScreen) setActiveScreen('diary');
    } else {
      const cellShared = getLocalJson('cell_shared_thanks', []);
      cellShared.push({
        id: Date.now(),
        date: getLocalYmd(),
        writer: authUser?.name || '성도',
        source: 'covenant_tracker',
        text: encryptField(clean)
      });
      setLocalJson('cell_shared_thanks', cellShared);
      navigator.clipboard?.writeText?.(clean).catch(() => {});
      window.dispatchEvent(new Event('storage'));
      showToast('목장 모임으로 전송되었습니다.');
      if (setActiveScreen) setActiveScreen('cell');
    }
    setExportModal({ isOpen: false, type: '', previewText: '' });
  };

  const tabs = [
    { id: 'write', label: '선언과 실천', count: null },
    { id: 'pending', label: '미해결 과제', count: pendingQuestions.length },
    { id: 'matrix', label: '누적 매트릭스', count: stats.totalActions },
    { id: 'feed', label: '실천 피드', count: null },
    { id: 'stats', label: '시즌 · 마일스톤', count: null }
  ];

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`covenant-root flex-1 flex flex-col h-[100dvh] w-full font-sans relative overflow-hidden select-none text-left ${pageBg} ${textMain}`}
    >
      <style>{`
        .covenant-root input,
        .covenant-root textarea,
        .covenant-root select {
          color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          caret-color: #2563EB;
        }
        .covenant-root input::placeholder,
        .covenant-root textarea::placeholder {
          color: ${isDark ? '#94A3B8' : '#64748B'} !important;
          -webkit-text-fill-color: ${isDark ? '#94A3B8' : '#64748B'} !important;
        }
      `}</style>

      {/* 하단 토스트 */}
      {toastMsg && (
        <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[9999] bg-[#191F28]/95 text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 max-w-[92vw] pointer-events-none">
          <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* 1. 슬림 상단 고정 헤더 */}
      <header className={`shrink-0 px-3 sm:px-5 pt-2 pb-0 border-b ${borderClass} ${surfaceBg} z-20`}>
        <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveScreen && setActiveScreen('home')}
              className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 ${textMain}`}
              aria-label="뒤로"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[15.5px] font-bold tracking-tight truncate">삶의 실천과 언약 선언</h1>
            <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0D9488] text-[11px] font-mono font-bold shrink-0">
              {stats.completionRate}% 달성
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {[
              { id: 'sermon', label: '예배노트' },
              { id: 'diary', label: '감사일기' },
              { id: 'cell', label: '목장' }
            ].map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveScreen && setActiveScreen(nav.id)}
                className={`hidden sm:inline-flex px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
              >
                {nav.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsSidebarOpen && setIsSidebarOpen(!isSidebarOpen)}
              className={`p-1.5 rounded-lg md:hidden cursor-pointer ${textMain}`}
              aria-label="메뉴"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 가로 언더라인 탭 바 */}
        <div className="max-w-[1120px] mx-auto flex overflow-x-auto hide-scrollbar gap-4 sm:gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`py-2.5 text-[12.5px] sm:text-[13px] font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                activeView === tab.id ? 'border-[#2563EB] text-[#2563EB]' : `border-transparent ${textSub}`
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && tab.count > 0 && (
                <span className={`text-[10.5px] font-mono px-1.5 py-0.2 rounded-full ${activeView === tab.id ? 'bg-[#2563EB]/12 text-[#2563EB]' : subBg}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* 2. 메인 스크롤 뷰포트 */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] hide-scrollbar">
        <div className="max-w-[1120px] mx-auto space-y-4">
          {/* ========================================================= */}
          {/* VIEW 1: 선언과 실천                                       */}
          {/* ========================================================= */}
          {activeView === 'write' && (
            <div className="space-y-3.5">
              {/* 오늘의 믿음 선언 배너 */}
              <section className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[#D97706] flex items-center gap-1.5">
                    <Flame className="w-4 h-4" /> 오늘의 믿음 선언
                  </span>
                  <span className={`text-[11px] font-mono ${textSub}`}>{getLocalYmd()}</span>
                </div>

                {isDeclaring ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={todayDeclaration}
                      onChange={(e) => setTodayDeclaration(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setIsDeclaring(false);
                          showToast('믿음의 선언이 저장되었습니다.');
                        }
                      }}
                      placeholder="오늘 삶의 자리에서 붙잡고 선포할 한 줄 고백을 입력하세요..."
                      className={`flex-1 h-10 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeclaring(false);
                        showToast('믿음의 선언이 저장되었습니다.');
                      }}
                      className="px-4 h-10 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-[12.5px] font-bold cursor-pointer shrink-0"
                    >
                      저장
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#D97706]/8 border border-[#D97706]/25 flex items-center justify-between gap-3">
                    <p className="text-[13.5px] font-semibold leading-snug break-keep">
                      {todayDeclaration ? `“${todayDeclaration}”` : '오늘 하루 말씀으로 선포할 한 줄 고백을 남겨보세요.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsDeclaring(true)}
                      className="text-[12px] font-bold text-[#D97706] hover:underline shrink-0 cursor-pointer"
                    >
                      {todayDeclaration ? '수정' : '작성'}
                    </button>
                  </div>
                )}
              </section>

              {/* 미해결 과제 알림 바 */}
              {pendingQuestions.length > 0 && (
                <div className="px-4 py-2.5 rounded-xl border border-[#2563EB]/25 bg-[#2563EB]/8 flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[#2563EB] truncate">
                    순종을 기다리는 미해결 말씀 과제 {pendingQuestions.length}건이 있습니다.
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveView('pending')}
                    className="px-3 py-1 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold cursor-pointer shrink-0"
                  >
                    과제 보기
                  </button>
                </div>
              )}

              {/* 실천 선언 작성 폼 */}
              <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-4`}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className={`text-[12px] font-bold ${textSub}`}>1. 삶의 현장 영역</label>
                      <button
                        type="button"
                        onClick={() => setShowCatModal(true)}
                        className={`text-[11px] font-bold ${textSub} hover:text-[#2563EB] flex items-center gap-1 cursor-pointer`}
                      >
                        <SlidersHorizontal className="w-3 h-3" /> 영역 관리
                      </button>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
                      {lifeCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFormCategory(cat)}
                          className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-colors shrink-0 cursor-pointer ${
                            formCategory === cat
                              ? 'bg-[#2563EB] text-white border-[#2563EB]'
                              : `${borderClass} ${subBg} ${textSub}`
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className={`text-[12px] font-bold ${textSub} block`}>2. 신학 주제 연결</label>
                    <select
                      value={formTheme}
                      onChange={(e) => setFormTheme(e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border text-[12.5px] font-bold outline-none cursor-pointer ${inputClass}`}
                    >
                      {THEOLOGY_THEMES.map((th) => (
                        <option key={th.id} value={th.id}>{th.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {linkedQuestions.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#2563EB]/8 border border-[#2563EB]/20 space-y-1.5">
                    <div className="flex items-center justify-between text-[11.5px] font-bold text-[#2563EB]">
                      <span className="flex items-center gap-1"><Link2 className="w-3.5 h-3.5" /> 연결된 말씀 과제 ({linkedQuestions.length})</span>
                      <button type="button" onClick={() => setLinkedQuestions([])} className="hover:underline cursor-pointer">전체 해제</button>
                    </div>
                    {linkedQuestions.map((lq, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="truncate">• [{lq.source}] {lq.text}</span>
                        <button type="button" onClick={() => setLinkedQuestions((p) => p.filter((_, i) => i !== idx))} className="text-rose-500 p-0.5 cursor-pointer">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-1">
                  <label className={`text-[12px] font-bold ${textSub} block`}>근거 성경 구절</label>
                  <input
                    type="text"
                    value={formVerse}
                    onChange={(e) => setFormVerse(e.target.value)}
                    placeholder="예: 갈라디아서 2:20, 로마서 8:28"
                    className={`w-full h-10 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[12px] font-bold ${textSub} block`}>3. 직면한 사건과 내면의 감정</label>
                  <textarea
                    rows={2}
                    value={formEvent}
                    onChange={(e) => setFormEvent(e.target.value)}
                    placeholder="오늘 마주한 상황과 솔직한 마음을 적어보세요..."
                    className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[12px] font-bold ${textSub} block`}>4. 말씀의 시선으로 본 재해석</label>
                  <textarea
                    rows={2}
                    value={formInterpretation}
                    onChange={(e) => setFormInterpretation(e.target.value)}
                    placeholder="하나님의 주권과 은혜의 관점으로 이 상황을 다시 해석해보세요..."
                    className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className={`text-[12px] font-bold ${textSub} block`}>5. 믿음의 선언과 구체적 순종 1가지</label>
                  <textarea
                    rows={2}
                    value={formAction}
                    onChange={(e) => setFormAction(e.target.value)}
                    placeholder="오늘 삶에서 바로 실천할 구체적인 순종을 적어보세요..."
                    className={`w-full p-3 rounded-xl border text-[13.5px] font-semibold leading-relaxed outline-none resize-none select-text ${inputClass}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSaveActionDeclaration(false)}
                    className={`py-3 rounded-xl text-[13px] font-bold border ${borderClass} ${subBg} ${textMain} hover:border-[#2563EB] flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <Clock className="w-4 h-4 text-[#D97706]" />
                    <span>결단 선언 (실천 중으로 등록)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveActionDeclaration(true)}
                    className="py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>순종 완료로 바로 기록</span>
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: 미해결 과제 큐                                    */}
          {/* ========================================================= */}
          {activeView === 'pending' && (
            <div className="space-y-3">
              <div className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} flex items-center justify-between gap-2`}>
                <div>
                  <h2 className="text-[15px] font-bold">순종을 기다리는 미해결 말씀 과제</h2>
                  <p className={`text-[12.5px] ${textSub} mt-0.5`}>과제를 선택하면 선언·실천 작성 폼에 바로 연결됩니다.</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#2563EB]/10 text-[#2563EB] text-[12px] font-mono font-bold shrink-0">
                  {pendingQuestions.length}건
                </span>
              </div>

              {pendingQuestions.length === 0 ? (
                <div className={`p-12 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center text-[13.5px] ${textSub}`}>
                  미해결된 말씀 과제가 없습니다.
                </div>
              ) : (
                pendingQuestions.map((q, idx) => (
                  <article key={idx} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className={`font-mono ${textSub}`}>{q.date}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] font-bold">
                        {q.source}{q.verse ? ` · ${q.verse}` : ''}
                      </span>
                    </div>
                    <p className="text-[14px] font-bold leading-relaxed break-keep">“{q.text}”</p>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleInjectQuestion(q, 'event')}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border ${borderClass} ${subBg} cursor-pointer`}
                      >
                        상황에 대입
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInjectQuestion(q, 'interpretation')}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[#2563EB] text-white cursor-pointer"
                      >
                        해석·실천에 대입
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 3: 다차원 누적 매트릭스                              */}
          {/* ========================================================= */}
          {activeView === 'matrix' && (
            <div className="space-y-4">
              <div className={`p-1.5 rounded-xl border ${borderClass} ${surfaceBg} grid grid-cols-3 gap-1`}>
                {[
                  { id: 'resolution', label: '영역별 누적', desc: '삶의 현장 기준' },
                  { id: 'date', label: '일자별 추이', desc: '최근 14일 기록' },
                  { id: 'learning', label: '신학 테마별', desc: '12대 주제 누적' }
                ].map((dim) => (
                  <button
                    key={dim.id}
                    type="button"
                    onClick={() => setMatrixDimension(dim.id)}
                    className={`py-2 px-2 rounded-lg text-center cursor-pointer transition-colors ${
                      matrixDimension === dim.id ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub}`
                    }`}
                  >
                    <span className="text-[12.5px] font-bold block">{dim.label}</span>
                    <span className="text-[10.5px] opacity-80 block mt-0.5">{dim.desc}</span>
                  </button>
                ))}
              </div>

              {matrixDimension === 'resolution' && (
                <div className="space-y-3">
                  <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-[#2563EB]" /> 삶의 영역별 결단 누적
                      </h3>
                      <span className="text-[12px] font-mono font-bold text-[#2563EB]">총 {stats.totalActions}건</span>
                    </div>
                    <div className="space-y-2.5">
                      {lifeCategories.map((cat) => {
                        const count = stats.byCategory[cat] || 0;
                        const pct = stats.totalActions > 0 ? Math.round((count / stats.totalActions) * 100) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-[12.5px] font-bold">
                              <span>{cat}</span>
                              <span className={`font-mono ${textSub}`}>{count}회 ({pct}%)</span>
                            </div>
                            <div className={`w-full h-2 rounded-full ${subBg} overflow-hidden`}>
                              <div className="h-full bg-[#2563EB] transition-all duration-500" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <div className="space-y-2">
                    <h4 className={`text-[12.5px] font-bold px-1 ${textSub}`}>최근 누적된 결단</h4>
                    {stats.unifiedList.slice(0, 8).map((item) => (
                      <div key={item.id} className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} flex items-center justify-between gap-2`}>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className={`font-mono ${textSub}`}>{item.date}</span>
                            <span className="px-1.5 py-0.2 rounded bg-[#2563EB]/10 text-[#2563EB] font-bold">{item.category}</span>
                          </div>
                          <p className="text-[13.5px] font-semibold truncate">{item.action || item.event || '실천 내용'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold shrink-0 cursor-pointer ${
                            item.status === 'VICTORY'
                              ? 'bg-[#0D9488]/15 text-[#0D9488]'
                              : 'bg-[#D97706]/15 text-[#D97706]'
                          }`}
                        >
                          {item.status === 'VICTORY' ? '실천 완료' : '실천 중'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {matrixDimension === 'date' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#0D9488]" /> 최근 14일 실천 추이
                  </h3>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: 14 }, (_, i) => {
                      const dStr = getLocalYmd(-(13 - i));
                      const count = stats.byDate[dStr] || 0;
                      return (
                        <div
                          key={dStr}
                          className={`p-2 rounded-xl border text-center ${
                            count > 0 ? 'bg-[#0D9488]/12 border-[#0D9488]/40 text-[#0D9488]' : `${borderClass} ${subBg} ${textSub}`
                          }`}
                        >
                          <span className="text-[10px] font-mono block">{dStr.slice(5)}</span>
                          <span className="text-[12.5px] font-mono font-bold block mt-0.5">{count > 0 ? `${count}건` : '-'}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {matrixDimension === 'learning' && (
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-[#2563EB]" /> 12대 신학 주제별 누적
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {THEOLOGY_THEMES.map((th) => (
                      <div key={th.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between gap-2`}>
                        <span className="text-[12.5px] font-bold truncate">{th.label}</span>
                        <span className="text-[12.5px] font-mono font-bold text-[#2563EB] shrink-0">{stats.byTheme[th.id] || 0}회</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 4: 실천 피드 (영역 필터 · 검색 · 수정 · 삭제)        */}
          {/* ========================================================= */}
          {activeView === 'feed' && (
            <div className="space-y-3">
              <div className={`p-2.5 rounded-xl border ${borderClass} ${surfaceBg} flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActiveCategoryFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${
                      activeCategoryFilter === 'ALL' ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub}`
                    }`}
                  >
                    전체
                  </button>
                  {lifeCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${
                        activeCategoryFilter === cat ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub}`
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div className={`flex items-center gap-1.5 px-2.5 h-8 rounded-lg border ${inputClass}`}>
                  <Search className={`w-3.5 h-3.5 ${textSub} shrink-0`} />
                  <input
                    type="text"
                    value={feedSearch}
                    onChange={(e) => setFeedSearch(e.target.value)}
                    placeholder="피드 검색..."
                    className="bg-transparent outline-none text-[12px] w-28 sm:w-36 select-text"
                  />
                </div>
              </div>

              {filteredFeedList.length === 0 ? (
                <div className={`p-12 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center text-[13.5px] ${textSub}`}>
                  표시할 실천 기록이 없습니다.
                </div>
              ) : (
                filteredFeedList.map((item) => {
                  const isEditing = editingLogId === item.id;
                  return (
                    <article key={item.id} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                      <div className={`flex items-center justify-between gap-2 pb-2 border-b ${borderClass}`}>
                        <div className="flex items-center gap-1.5 flex-wrap text-[11.5px]">
                          <span className={`font-mono ${textSub}`}>{item.date}</span>
                          <span className="px-2 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] font-bold">{item.category}</span>
                          {item.theme && <span className={`px-2 py-0.5 rounded-md ${subBg} ${textSub} font-medium`}>{item.theme}</span>}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              item.status === 'VICTORY'
                                ? 'bg-[#0D9488]/15 text-[#0D9488]'
                                : 'bg-[#D97706]/15 text-[#D97706]'
                            }`}
                          >
                            {item.status === 'VICTORY' ? '실천 완료' : '실천 중'}
                          </button>
                          {item.type === 'LIFE_LOG' && !isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLogId(item.id);
                                setEditingActionText(item.action || '');
                              }}
                              className={`p-1 ${textSub} hover:text-[#2563EB] cursor-pointer`}
                              title="수정"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {item.type === 'LIFE_LOG' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteLog(item.id)}
                              className={`p-1 ${textSub} hover:text-rose-500 cursor-pointer`}
                              title="삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-[13px] leading-relaxed">
                        {item.verse && <p className="font-bold text-[#2563EB]">근거 말씀: {item.verse}</p>}
                        {item.event && <p className={textSub}><b className={textMain}>상황:</b> {item.event}</p>}
                        {item.interpretation && <p className={textSub}><b className="text-[#0D9488]">해석:</b> {item.interpretation}</p>}
                        {isEditing ? (
                          <div className="flex gap-1.5 pt-1">
                            <input
                              type="text"
                              value={editingActionText}
                              onChange={(e) => setEditingActionText(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSaveEditLog(item.id)}
                              autoFocus
                              className={`flex-1 h-9 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
                            />
                            <button type="button" onClick={() => handleSaveEditLog(item.id)} className="px-3 h-9 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold cursor-pointer">저장</button>
                            <button type="button" onClick={() => setEditingLogId(null)} className={`px-2.5 h-9 rounded-xl ${subBg} text-[12px] font-bold cursor-pointer`}>취소</button>
                          </div>
                        ) : (
                          item.action && (
                            <div className={`p-3 rounded-xl border ${borderClass} ${subBg}`}>
                              <span className="text-[11px] font-bold text-[#2563EB] block mb-0.5">선언된 실천</span>
                              <p className="font-semibold break-keep">{item.action}</p>
                            </div>
                          )
                        )}
                      </div>

                      <div className={`flex gap-2 pt-2 border-t ${borderClass}`}>
                        <button
                          type="button"
                          onClick={() => openExportModal(item, 'testimony')}
                          className={`flex-1 py-2 rounded-xl border ${borderClass} ${subBg} text-[12px] font-bold flex items-center justify-center gap-1.5 hover:text-[#2563EB] cursor-pointer`}
                        >
                          <BookOpen className="w-3.5 h-3.5" /> 감사일기로 내보내기
                        </button>
                        <button
                          type="button"
                          onClick={() => openExportModal(item, 'cell')}
                          className={`flex-1 py-2 rounded-xl border ${borderClass} ${subBg} text-[12px] font-bold flex items-center justify-center gap-1.5 hover:text-[#0D9488] cursor-pointer`}
                        >
                          <Share2 className="w-3.5 h-3.5" /> 목장 나눔 전송
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 5: 영적 시즌 태그 & 마일스톤                         */}
          {/* ========================================================= */}
          {activeView === 'stats' && (
            <div className="space-y-3.5">
              <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-[#2563EB]" /> 현재 지나고 있는 영적 시즌 태그
                  </h3>
                  <span className={`text-[12px] font-mono font-bold ${textSub}`}>{seasonKeywords.length}개</span>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newKeyword.trim()) {
                        if (!seasonKeywords.includes(newKeyword.trim())) setSeasonKeywords((p) => [...p, newKeyword.trim()]);
                        setNewKeyword('');
                      }
                    }}
                    placeholder="예: 광야의 훈련, 침묵 속의 순종, 감사의 회복"
                    className={`flex-1 h-10 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newKeyword.trim() && !seasonKeywords.includes(newKeyword.trim())) {
                        setSeasonKeywords((p) => [...p, newKeyword.trim()]);
                        setNewKeyword('');
                      }
                    }}
                    className="px-4 h-10 rounded-xl bg-[#2563EB] text-white text-[12.5px] font-bold cursor-pointer shrink-0"
                  >
                    추가
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {seasonKeywords.map((kw) => (
                    <span
                      key={kw}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${borderClass} ${subBg} text-[12.5px] font-semibold`}
                    >
                      <span>#{kw}</span>
                      <button
                        type="button"
                        onClick={() => setSeasonKeywords((p) => p.filter((k) => k !== kw))}
                        className={`${textSub} hover:text-rose-500 cursor-pointer`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </section>

              <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2`}>
                <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#0D9488]">
                  <Target className="w-4 h-4" /> 누적 실천 현황 요약
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className={`p-3 rounded-xl border ${borderClass} ${subBg} text-center`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>전체 선언</span>
                    <span className="text-[20px] font-mono font-bold text-[#2563EB] block mt-0.5">{stats.totalActions}</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${borderClass} ${subBg} text-center`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>순종 완료</span>
                    <span className="text-[20px] font-mono font-bold text-[#0D9488] block mt-0.5">{stats.completedActions}</span>
                  </div>
                  <div className={`p-3 rounded-xl border ${borderClass} ${subBg} text-center`}>
                    <span className={`text-[11px] font-bold ${textSub} block`}>달성률</span>
                    <span className="text-[20px] font-mono font-bold text-[#D97706] block mt-0.5">{stats.completionRate}%</span>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* 영역 관리 모달 */}
      {showCatModal && (
        <div onClick={() => setShowCatModal(false)} className="fixed inset-0 z-[200] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2 border-b ${borderClass}`}>
              <span className="text-[14.5px] font-bold">삶의 영역 관리</span>
              <button type="button" onClick={() => setShowCatModal(false)} className={`p-1 rounded-lg ${subBg} cursor-pointer`}><X className="w-4 h-4" /></button>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newCatInput}
                onChange={(e) => setNewCatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCatInput.trim()) {
                    if (!lifeCategories.includes(newCatInput.trim())) setLifeCategories((p) => [...p, newCatInput.trim()]);
                    setNewCatInput('');
                  }
                }}
                placeholder="새 영역 이름 (예: 사역, 건강, 학업)..."
                className={`flex-1 h-9 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!newCatInput.trim()) return;
                  if (!lifeCategories.includes(newCatInput.trim())) setLifeCategories((p) => [...p, newCatInput.trim()]);
                  setNewCatInput('');
                }}
                className="px-3.5 h-9 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold cursor-pointer"
              >
                추가
              </button>
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto hide-scrollbar">
              {lifeCategories.map((cat) => (
                <div key={cat} className={`px-3 py-2 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between text-[13px] font-semibold`}>
                  <span>{cat}</span>
                  {lifeCategories.length > 1 && (
                    <button type="button" onClick={() => setLifeCategories((p) => p.filter((c) => c !== cat))} className="text-rose-500 p-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 간증문 / 목장 나눔 내보내기 모달 */}
      {exportModal.isOpen && (
        <div onClick={() => setExportModal({ isOpen: false, type: '', previewText: '' })} className="fixed inset-0 z-[200] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex flex-col max-h-[85dvh] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${borderClass}`}>
              <h3 className="text-[15px] font-bold">
                {exportModal.type === 'testimony' ? '감사·간증 일기장 내보내기' : '목장 나눔으로 내보내기'}
              </h3>
              <button type="button" onClick={() => setExportModal({ isOpen: false, type: '', previewText: '' })} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={10}
              value={exportModal.previewText}
              onChange={(e) => setExportModal((prev) => ({ ...prev, previewText: e.target.value }))}
              className={`w-full p-3 rounded-xl border text-[13px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
            />
            <button
              type="button"
              onClick={executeExport}
              className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold cursor-pointer"
            >
              {exportModal.type === 'testimony' ? '감사 일기장에 저장하고 이동' : '목장 모임으로 전송하고 이동'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}