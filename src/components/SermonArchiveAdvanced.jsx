// src/components/SermonArchiveAdvanced.jsx
// 삶의 적용과 실천 — 전 페이지(QT·설교·감사다이어리·기도함·트래커·시즌태그) 종합 연동 · 테마별 자동 분류 · 실전 행동요령(Action Playbook) 허브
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
  Tag,
  Sparkles,
  Compass,
  ListChecks,
  ArrowRight,
  Ban,
  PlayCircle
} from 'lucide-react';
import CryptoJS from 'crypto-js';

// =====================================================================
// 1. AES-256 표준 암복호화 (Cell / PrayerBox / ThanksDiaryBook 통일)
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

const getLocalYmd = (offsetDays = 0) => {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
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
// 2. 삶의 5대 현장 테마 · 지능형 자동 분류 키워드 · 테마별 실전 행동요령 프리셋
// =====================================================================
const DEFAULT_CATEGORIES = [
  '개인 영성',
  '가정과 관계',
  '일터와 소명',
  '교회와 목장',
  '재정과 일상'
];

const THEME_CLASSIFIER_RULES = [
  {
    category: '가정과 관계',
    keywords: ['가족', '가정', '아내', '남편', '배우자', '자녀', '아이', '부모', '엄마', '아빠', '부부', '화목', '관계', '용서', '화해', '사랑', '대화', '가정예배']
  },
  {
    category: '일터와 소명',
    keywords: ['직장', '회사', '업무', '은행', '은행업무', '일터', '동료', '상사', '고객', '프로젝트', '출근', '공방', '사업', '소명', '성실', '정직', '마감', '장애']
  },
  {
    category: '교회와 목장',
    keywords: ['교회', '목장', '공동체', '목자', '목원', '초청', '기상오기', '전도', '예배', '봉사', '섬김', '찬양', '성도', '중보', '선교', '주일', '수요예배', '새벽']
  },
  {
    category: '재정과 일상',
    keywords: ['재정', '헌금', '십일조', '소비', '돈', '지출', '건강', '운동', '수면', '시간', '절제', '습관', '루틴', '청지기', '계획', '다이어트']
  },
  {
    category: '개인 영성',
    keywords: ['기도', '말씀', '묵상', '큐티', '성경', '회개', '믿음', '순종', '감사', '고난', '기다림', '은혜', '십자가', '겸손', '교만', '원망', '성령']
  }
];

const THEME_PLAYBOOK_PRESETS = {
  '개인 영성': {
    trigger: '아침 기상 직후 또는 마음이 조급하고 원망이 올라올 때',
    stopHabit: '스마트폰 뉴스·SNS를 먼저 열거나 내 생각으로 결론 내리는 태도',
    startHabit: '말씀 1절을 소리 내어 읽고 3분간 하나님께 주권을 맡기는 기도',
    steps: [
      '오늘 받은 말씀 한 구절을 소리 내어 3번 낭독하기',
      '마음속 걱정 1가지를 하나님께 맡기는 한 줄 기도 적기',
      '저녁 잠들기 전 감사 제목 3가지 기록하고 마치기'
    ]
  },
  '가정과 관계': {
    trigger: '퇴근 후 가족과 마주했을 때 또는 서운함·짜증이 올라올 때',
    stopHabit: '상대의 잘못을 지적하거나 방어적으로 먼저 말 끊는 반응',
    startHabit: '5초 멈추고 축복하는 말 한 마디, 경청하는 태도로 반응하기',
    steps: [
      '가족에게 진심 어린 감사·칭찬 표현 1가지 먼저 건네기',
      '대화가 어긋날 때 5초 숨 고르고 "미안해 / 고마워" 먼저 말하기',
      '저녁 식사나 취침 전 가족 이름을 불러가며 1분 축복기도 하기'
    ]
  },
  '일터와 소명': {
    trigger: '출근길, 까다로운 업무·민원·협업 갈등을 마주한 순간',
    stopHabit: '불평하거나 대충 넘기려는 마음, 사람 눈치만 보는 태도',
    startHabit: '주께 하듯 정직하고 온유하게 맡은 자리의 책임을 다하기',
    steps: [
      '업무 시작 전 30초: "오늘 이 일터가 예배의 자리가 되게 하소서" 기도',
      '가장 미루고 싶었던 핵심 업무 1가지를 성실하게 먼저 처리하기',
      '어려운 동료·고객에게 온유한 말투와 배려로 먼저 손 내밀기'
    ]
  },
  '교회와 목장': {
    trigger: '주일 예배 후, 목장 모임 전후 또는 지체가 떠오를 때',
    stopHabit: '나눔을 미루고 구경꾼으로 머물거나 비판적인 시선으로 보는 태도',
    startHabit: '먼저 안부를 묻고 말씀에서 받은 적용 1가지를 진솔하게 나누기',
    steps: [
      '떠오른 목장 식구·지체 1명에게 따뜻한 안부·중보 메시지 보내기',
      '예배·기상오기·목장 모임 초대 대상자 1명을 구체적으로 품고 기도하기',
      '이번 주 목장 나눔에 나의 약함과 순종 결단 1가지를 솔직히 나누기'
    ]
  },
  '재정과 일상': {
    trigger: '충동 소비·시간 낭비 유혹이 올 때 또는 하루 일과를 정리할 때',
    stopHabit: '무계획한 소비와 불필요한 비교, 몸을 혹사시키는 불규칙한 생활',
    startHabit: '청지기 의식으로 시간과 물질을 분별하고 절제하며 흘려보내기',
    steps: [
      '오늘 지출·시간 사용 중 불필요한 1가지를 절제하고 점검하기',
      '이웃이나 공동체를 위해 작은 섬김(커피·선물·구제) 1가지 실천하기',
      '규칙적인 수면·운동으로 하나님이 주신 몸을 성전으로 돌보기'
    ]
  }
};

function classifyTextToCategory(text, categories = DEFAULT_CATEGORIES, seasonKeywords = []) {
  const target = String(text || '').toLowerCase();
  if (!target.trim()) return categories[0] || '개인 영성';

  // 1) 사용자 커스텀 영역 이름 직접 포함 시 우선 매칭
  for (const cat of categories) {
    if (!DEFAULT_CATEGORIES.includes(cat) && target.includes(cat.toLowerCase())) {
      return cat;
    }
  }

  // 2) 5대 현장 키워드 점수 산출
  let bestCat = '개인 영성';
  let bestScore = 0;
  THEME_CLASSIFIER_RULES.forEach((rule) => {
    if (!categories.includes(rule.category)) return;
    let score = 0;
    rule.keywords.forEach((kw) => {
      if (target.includes(kw)) score += rule.category === '개인 영성' ? 1 : 2;
    });
    if (score > bestScore) {
      bestScore = score;
      bestCat = rule.category;
    }
  });

  // 3) 영적 시즌 태그(#공동체, #은행업무, #가족 등) 기반 보조 추론
  if (bestScore === 0 && Array.isArray(seasonKeywords) && seasonKeywords.length > 0) {
    for (const kw of seasonKeywords) {
      if (target.includes(kw.toLowerCase())) {
        const subCat = classifyTextToCategory(kw, categories, []);
        if (subCat) return subCat;
      }
    }
  }

  return bestCat;
}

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
  globalPrayers = [],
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

  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#F5F6F8]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#262B36] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2563EB]'
    : 'bg-[#F8F9FA] border-[#E5E8EC] text-[#191F28] placeholder:text-[#94A3B8] focus:border-[#2563EB]';

  // 5대 실전 뷰: 'playbook'(테마별 실전 허브) | 'write'(언약 선언 작성) | 'pending'(전페이지 수집함) | 'matrix'(누적 분석) | 'feed'(피드·시즌)
  const currentCalYear = String(Math.max(2027, new Date().getFullYear()));
  const [selectedYear, setSelectedYear] = useState(currentCalYear); // '2027' | '2026' | 'ALL'
  const [activeView, setActiveView] = useState('playbook');
  const [selectedThemeTab, setSelectedThemeTab] = useState('ALL');
  const [yearMottoMap, setYearMottoMap] = useState(() => getLocalJson('gtc_year_motto_map_v1', {}));
  const [isEditingMotto, setIsEditingMotto] = useState(false);
  const [matrixDimension, setMatrixDimension] = useState('resolution');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('ALL');
  const [pendingSourceFilter, setPendingSourceFilter] = useState('ALL');
  const [feedSearch, setFeedSearch] = useState('');
  const [syncTick, setSyncTick] = useState(0);

  // 커스텀 삶의 영역
  const [lifeCategories, setLifeCategories] = useState(() => {
    const saved = getLocalJson('custom_life_cats_v4', null);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CATEGORIES;
  });
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');

  // 영적 시즌 태그
  const [seasonKeywords, setSeasonKeywords] = useState(() =>
    getLocalJson('spiritual_season_kws_v2', ['공동체', '일터소명', '가족'])
  );
  const [newKeyword, setNewKeyword] = useState('');

  // 오늘의 믿음 선언문
  const [todayDeclaration, setTodayDeclaration] = useState(() => {
    try {
      return localStorage.getItem('today_spiritual_declaration_v1') || '';
    } catch {
      return '';
    }
  });
  const [isDeclaring, setIsDeclaring] = useState(false);

  // 실전 행동요령(Action Playbook) 저장소
  const [playbooks, setPlaybooks] = useState(() => getLocalJson('gtc_life_playbooks_v1', []));
  const [showPlaybookModal, setShowPlaybookModal] = useState(false);
  const [pbDraft, setPbDraft] = useState({
    category: '개인 영성',
    title: '',
    verse: '',
    sourceLabel: '직접 설계',
    trigger: '',
    stopHabit: '',
    startHabit: '',
    stepsText: ''
  });
  const [addingStepPlaybookId, setAddingStepPlaybookId] = useState(null);
  const [newStepText, setNewStepText] = useState('');
  const [fruitMemoEditingId, setFruitMemoEditingId] = useState(null);
  const [fruitMemoInput, setFruitMemoInput] = useState('');

  // 언약 선언 실천 로그
  const [lifeWorshipLogs, setLifeWorshipLogs] = useState(() => getLocalJson('life_worship_logs_v3', []));
  const [editingLogId, setEditingLogId] = useState(null);
  const [editingActionText, setEditingActionText] = useState('');

  // 선언 작성 폼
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
    setTimeout(() => setToastMsg(''), 2400);
  }, []);

  useEffect(() => {
    const onStorage = () => setSyncTick((n) => n + 1);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    setLocalJson('gtc_life_playbooks_v1', playbooks);
  }, [playbooks]);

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

  useEffect(() => {
    setLocalJson('gtc_year_motto_map_v1', yearMottoMap);
  }, [yearMottoMap]);

  // 설교 분석(SermonArchiveAnalytics)에서 [실천연동]으로 넘어온 초안 자동 열기
  useEffect(() => {
    try {
      const raw = localStorage.getItem('covenant_import_draft');
      if (!raw) return;
      localStorage.removeItem('covenant_import_draft');
      const d = JSON.parse(raw);
      if (d && d.title) {
        const inferredCat = classifyTextToCategory(`${d.title} ${d.verse || ''}`, lifeCategories, seasonKeywords);
        const preset = THEME_PLAYBOOK_PRESETS[inferredCat] || THEME_PLAYBOOK_PRESETS['개인 영성'];
        setPbDraft({
          category: inferredCat,
          title: d.title,
          verse: d.verse || '',
          sourceLabel: d.sourceLabel || '설교 분석 연동',
          trigger: preset.trigger,
          stopHabit: preset.stopHabit,
          startHabit: preset.startHabit,
          stepsText: preset.steps.join('\n')
        });
        setShowPlaybookModal(true);
      }
    } catch (_) {}
  }, [lifeCategories, seasonKeywords]);

  // =====================================================================
  // A. 전 페이지 종합 정보 자동 수집기 (설교 적용질문 · 매일 QT · 기도함 · 감사다이어리 · 트래커)
  // =====================================================================
  const collectedItems = useMemo(() => {
    const items = [];
    const seen = new Set();
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };

    // 1) 예배노트 적용질문 & 매일QT 결단
    Object.entries(mergedDaily).forEach(([dKey, dayVal]) => {
      if (!dayVal || typeof dayVal !== 'object') return;
      const completed = getArr(dayVal.completedActions);
      const ref = dayVal.sermonReference || dayVal.qtReference || '';

      getArr(dayVal.applyQuestions)
        .filter((q) => q && String(q).trim().length > 3)
        .forEach((q, idx) => {
          const clean = String(q).trim();
          const key = `sq_${dKey}_${clean}`;
          if (seen.has(key)) return;
          seen.add(key);
          items.push({
            id: key,
            date: dKey,
            qIdx: idx,
            text: clean,
            verse: ref,
            source: '예배 적용질문',
            sourceType: 'sermon',
            category: classifyTextToCategory(`${clean} ${dayVal.sermonTitle || ''}`, lifeCategories, seasonKeywords),
            done: completed.includes(idx)
          });
        });

      getArr(dayVal.resolutions)
        .filter((r) => r && String(r).trim().length > 2 && String(r).trim() !== '영상 묵상 완수')
        .forEach((r) => {
          const clean = String(r).trim();
          const key = `res_${dKey}_${clean}`;
          if (seen.has(key)) return;
          seen.add(key);
          items.push({
            id: key,
            date: dKey,
            qIdx: clean,
            text: clean,
            verse: ref,
            source: '말씀 결단',
            sourceType: 'qt',
            category: classifyTextToCategory(`${clean} ${dayVal.qtTitle || ''}`, lifeCategories, seasonKeywords),
            done: completed.includes(clean)
          });
        });

      if (dayVal.qtActionItem && dayVal.qtActionItem.trim() && dayVal.qtActionItem.trim() !== '영상 묵상 완수') {
        const clean = dayVal.qtActionItem.trim();
        const key = `qta_${dKey}_${clean}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push({
            id: key,
            date: dKey,
            qIdx: clean,
            text: clean,
            verse: dayVal.qtReference || '',
            source: '매일 QT',
            sourceType: 'qt',
            category: classifyTextToCategory(`${clean} ${dayVal.qtTitle || ''}`, lifeCategories, seasonKeywords),
            done: Boolean(dayVal.qtActionCompleted)
          });
        }
      }
    });

    // 2) 기도보관함 진행 중 기도제목
    const storedPrayers = getLocalJson('goodtree_global_prayers', getLocalJson('globalPrayers', []));
    const mergedPrayers = [...(Array.isArray(globalPrayers) ? globalPrayers : []), ...(Array.isArray(storedPrayers) ? storedPrayers : [])];
    mergedPrayers.forEach((p, idx) => {
      if (!p) return;
      const plain = decryptField(p.text || p.content || '').trim();
      if (!plain || plain.length < 3 || p.status === 'answered') return;
      const key = `pr_${plain.slice(0, 30)}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        id: `prayer_${p.id || idx}`,
        date: p.date || getLocalYmd(),
        qIdx: null,
        text: plain,
        verse: '',
        source: '기도보관함',
        sourceType: 'prayer',
        category: classifyTextToCategory(plain, lifeCategories, seasonKeywords),
        done: false
      });
    });

    // 3) 감사 다이어리(ThanksDiaryBook) 최근 14일 오늘의 계획(top3)
    for (let i = 0; i < 14; i++) {
      const ymd = getLocalYmd(-i);
      const pg = getLocalJson(`thanks_book_page_${ymd}`, null);
      if (!pg || !Array.isArray(pg.top3)) continue;
      pg.top3.forEach((plan, idx) => {
        const clean = (plan?.text || '').trim();
        if (!clean) return;
        const key = `diary_${ymd}_${clean}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({
          id: `${key}_${idx}`,
          date: ymd,
          qIdx: null,
          text: clean,
          verse: pg.graceQuote || '',
          source: '감사 다이어리',
          sourceType: 'diary',
          category: classifyTextToCategory(clean, lifeCategories, seasonKeywords),
          done: Boolean(plan.done)
        });
      });
    }

    // 4) 적용 트래커 연동 항목
    const trackerItems = getLocalJson('apply_tracker_items', []);
    (Array.isArray(trackerItems) ? trackerItems : []).forEach((ti, idx) => {
      const clean = (ti?.text || '').trim();
      if (!clean) return;
      const key = `trk_${ti.date || ''}_${clean}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        id: ti.id || `${key}_${idx}`,
        date: ti.date || getLocalYmd(),
        qIdx: null,
        text: clean,
        verse: '',
        source: '적용 트래커',
        sourceType: 'tracker',
        category: ti.category && lifeCategories.includes(ti.category)
          ? ti.category
          : classifyTextToCategory(clean, lifeCategories, seasonKeywords),
        done: Boolean(ti.completed)
      });
    });

    return items.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [dailyData, globalPrayers, getArr, lifeCategories, seasonKeywords, syncTick]);

  const pendingItems = useMemo(
    () => collectedItems.filter((it) => !it.done && (selectedYear === 'ALL' || String(it.date || '').startsWith(selectedYear))),
    [collectedItems, selectedYear]
  );

  // =====================================================================
  // B. 통합 통계 (플레이북 + 언약 선언 로그 + 연동 항목, 지능형 영역 분류 반영)
  // =====================================================================
  const stats = useMemo(() => {
    const unifiedList = [];
    const localDaily = getLocalJson('qt_daily', {});
    const mergedDaily = { ...localDaily, ...(dailyData || {}) };
    const dailyStatusMap = getLocalJson('covenant_daily_status_v2', {});

    // 1) 실전 플레이북
    playbooks.forEach((pb) => {
      const steps = Array.isArray(pb.steps) ? pb.steps : [];
      const allDone = steps.length > 0 && steps.every((s) => s.done);
      unifiedList.push({
        id: pb.id,
        type: 'PLAYBOOK',
        date: pb.date || getLocalYmd(),
        category: pb.category || '개인 영성',
        theme: '제자도',
        verse: pb.verse || '',
        event: pb.trigger || '',
        interpretation: pb.startHabit ? `[START] ${pb.startHabit}` : '',
        action: pb.title,
        status: allDone || pb.completed ? 'VICTORY' : 'DECLARED'
      });
    });

    // 2) 직접 작성한 언약 선언 로그
    (Array.isArray(lifeWorshipLogs) ? lifeWorshipLogs : []).forEach((log) => {
      if (!log) return;
      unifiedList.push({
        ...log,
        type: 'LIFE_LOG',
        category: log.category || classifyTextToCategory(`${log.action || ''} ${log.event || ''}`, lifeCategories, seasonKeywords),
        status: log.status || 'DECLARED'
      });
    });

    // 3) 데일리 데이터 (지능형 영역 분류 적용)
    Object.entries(mergedDaily).forEach(([dKey, dVal]) => {
      if (!dVal || typeof dVal !== 'object') return;
      const qList = getArr(dVal.applyQuestions).filter((q) => q && String(q).replace(/[음성녹음]/g, '').trim().length > 0);
      const resList = getArr(dVal.resolutions);
      const mainText = dVal.sermonActionItem || dVal.qtActionItem || resList[0] || qList[0] || '';
      if (!mainText) return;

      const id = `DAILY_${dKey}`;
      const savedStatus = dailyStatusMap[id];
      const defaultStatus = dVal.qtActionCompleted || dVal.sermonActionCompleted ? 'VICTORY' : 'DECLARED';
      const inferredCat = classifyTextToCategory(
        `${mainText} ${dVal.sermonTitle || ''} ${dVal.qtTitle || ''} ${qList.join(' ')}`,
        lifeCategories,
        seasonKeywords
      );

      unifiedList.push({
        id,
        type: 'QT_SERMON',
        date: dKey,
        category: inferredCat,
        theme: '말씀론',
        questions: qList,
        verse: dVal.sermonReference || dVal.qtReference || '',
        action: mainText,
        event: dVal.sermonTitle || dVal.qtTitle || '',
        interpretation: dVal.sermonConviction || dVal.qtGraceLine || '',
        status: savedStatus || defaultStatus
      });
    });

    const scopedList = selectedYear === 'ALL'
      ? unifiedList
      : unifiedList.filter((item) => String(item.date || '').startsWith(selectedYear));
    scopedList.sort((a, b) => ((a.date || '') < (b.date || '') ? 1 : -1));

    let totalActions = 0;
    let completedActions = 0;
    const byCategory = {};
    lifeCategories.forEach((c) => {
      byCategory[c] = { total: 0, done: 0 };
    });
    const byTheme = {};
    const byDate = {};

    const byMonth = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, total: 0, done: 0 }));
    scopedList.forEach((item) => {
      totalActions += 1;
      const isDone = item.status === 'VICTORY';
      if (isDone) completedActions += 1;

      const cat = item.category || lifeCategories[0] || '개인 영성';
      if (!byCategory[cat]) byCategory[cat] = { total: 0, done: 0 };
      byCategory[cat].total += 1;
      if (isDone) byCategory[cat].done += 1;

      const thm = item.theme || '말씀론';
      byTheme[thm] = (byTheme[thm] || 0) + 1;
      if (item.date) {
        byDate[item.date] = (byDate[item.date] || 0) + 1;
        const mNum = parseInt(String(item.date).slice(5, 7), 10);
        if (mNum >= 1 && mNum <= 12) {
          byMonth[mNum - 1].total += 1;
          if (isDone) byMonth[mNum - 1].done += 1;
        }
      }
    });

    const completionRate = totalActions === 0 ? 0 : Math.round((completedActions / totalActions) * 100);
    return { unifiedList: scopedList, totalActions, completedActions, completionRate, byCategory, byTheme, byDate, byMonth };
  }, [playbooks, lifeWorshipLogs, dailyData, getArr, lifeCategories, seasonKeywords, selectedYear, syncTick]);

  // =====================================================================
  // C. 실전 행동요령(Action Playbook) 생성 · 체크 · 열매 메모 핸들러
  // =====================================================================
  const openPlaybookBuilderFromSource = (srcItem = null, presetCategory = null) => {
    const targetCat = srcItem?.category || presetCategory || (selectedThemeTab !== 'ALL' ? selectedThemeTab : lifeCategories[0]);
    const preset = THEME_PLAYBOOK_PRESETS[targetCat] || THEME_PLAYBOOK_PRESETS['개인 영성'];

    setPbDraft({
      category: targetCat,
      title: srcItem ? srcItem.text : `${targetCat} 실전 순종 미션`,
      verse: srcItem?.verse || '',
      sourceLabel: srcItem ? `${srcItem.source} (${srcItem.date})` : '테마 실전 설계',
      trigger: preset.trigger,
      stopHabit: preset.stopHabit,
      startHabit: preset.startHabit,
      stepsText: preset.steps.join('\n')
    });
    setShowPlaybookModal(true);
  };

  const handleSavePlaybook = () => {
    const cleanTitle = pbDraft.title.trim();
    if (!cleanTitle) return showToast('실천 과제 제목을 입력해주세요.');

    const parsedSteps = pbDraft.stepsText
      .split('\n')
      .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
      .filter(Boolean)
      .map((text, idx) => ({ id: `st_${Date.now()}_${idx}`, text, done: false }));

    const newPb = {
      id: `pb_${Date.now()}`,
      date: getLocalYmd(),
      category: pbDraft.category || '개인 영성',
      title: cleanTitle,
      verse: pbDraft.verse.trim(),
      sourceLabel: pbDraft.sourceLabel || '직접 설계',
      trigger: pbDraft.trigger.trim(),
      stopHabit: pbDraft.stopHabit.trim(),
      startHabit: pbDraft.startHabit.trim(),
      steps: parsedSteps.length > 0 ? parsedSteps : [{ id: `st_${Date.now()}`, text: cleanTitle, done: false }],
      fruitMemo: '',
      completed: false
    };

    setPlaybooks((prev) => [newPb, ...prev]);

    // 적용 트래커(`apply_tracker_items`)에도 동시 등록해 영적나무와 연동
    try {
      const existing = getLocalJson('apply_tracker_items', []);
      const nextTracker = [
        {
          id: newPb.id,
          date: newPb.date,
          text: `[${newPb.category}] ${newPb.title}`,
          category: newPb.category,
          source: 'covenant',
          completed: false
        },
        ...(Array.isArray(existing) ? existing : [])
      ];
      setLocalJson('apply_tracker_items', nextTracker);
      window.dispatchEvent(new Event('storage'));
    } catch (_) {}

    setShowPlaybookModal(false);
    setActiveView('playbook');
    setSelectedThemeTab(newPb.category);
    showToast(`[${newPb.category}] 실전 행동요령이 등록되었습니다.`);
  };

  const handleTogglePlaybookStep = (pbId, stepId) => {
    setPlaybooks((prev) =>
      prev.map((pb) => {
        if (pb.id !== pbId) return pb;
        const nextSteps = (pb.steps || []).map((st) => (st.id === stepId ? { ...st, done: !st.done } : st));
        const allDone = nextSteps.length > 0 && nextSteps.every((s) => s.done);
        if (allDone) {
          // 영적나무 적용 트래커 완료 상태 동기화
          try {
            const trk = getLocalJson('apply_tracker_items', []);
            setLocalJson(
              'apply_tracker_items',
              (Array.isArray(trk) ? trk : []).map((x) => (x.id === pbId ? { ...x, completed: true } : x))
            );
            window.dispatchEvent(new Event('storage'));
          } catch (_) {}
        }
        return { ...pb, steps: nextSteps, completed: allDone };
      })
    );
  };

  const handleAddStepToPlaybook = (pbId) => {
    const clean = newStepText.trim();
    if (!clean) return;
    setPlaybooks((prev) =>
      prev.map((pb) =>
        pb.id === pbId
          ? { ...pb, steps: [...(pb.steps || []), { id: `st_${Date.now()}`, text: clean, done: false }], completed: false }
          : pb
      )
    );
    setNewStepText('');
    setAddingStepPlaybookId(null);
    showToast('세부 행동요령이 추가되었습니다.');
  };

  const handleSaveFruitMemo = (pbId) => {
    setPlaybooks((prev) => prev.map((pb) => (pb.id === pbId ? { ...pb, fruitMemo: fruitMemoInput.trim() } : pb)));
    setFruitMemoEditingId(null);
    setFruitMemoInput('');
    showToast('순종의 열매 묵상이 저장되었습니다.');
  };

  const handleDeletePlaybook = (pbId) => {
    if (!window.confirm('이 실전 행동요령 카드를 삭제하시겠습니까?')) return;
    setPlaybooks((prev) => prev.filter((pb) => pb.id !== pbId));
    showToast('삭제되었습니다.');
  };

  // =====================================================================
  // D. 기존 선언 폼 / 상태 토글 / 내보내기 핸들러
  // =====================================================================
  const handleInjectQuestion = (q, targetField = 'interpretation') => {
    const isAlready = linkedQuestions.some((l) => l.id === q.id);
    if (!isAlready) setLinkedQuestions((prev) => [...prev, q]);
    if (q.verse) setFormVerse(q.verse);
    if (q.category && lifeCategories.includes(q.category)) setFormCategory(q.category);

    if (targetField === 'interpretation') {
      setFormInterpretation((prev) => (prev ? `${prev}\n[${q.source}] ${q.text}` : `[${q.source}] ${q.text}`));
    } else {
      setFormEvent((prev) => (prev ? `${prev}\n[직면 상황] ${q.text}` : `[직면 상황] ${q.text}`));
    }
    showToast('과제가 선언 작성 폼에 연결되었습니다.');
    setActiveView('write');
  };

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
        if (lq.qIdx === null || lq.qIdx === undefined) return;
        const dayData = qtDaily[lq.date] || dailyData[lq.date] || {};
        const comp = getArr(dayData.completedActions);
        if (!comp.includes(lq.qIdx)) {
          const nextComp = [...comp, lq.qIdx];
          qtDaily[lq.date] = { ...dayData, completedActions: nextComp };
          if (typeof updateDay === 'function') {
            updateDay({ completedActions: nextComp }, lq.date);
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

  const handleToggleStatus = (item) => {
    const nextStatus = item.status === 'VICTORY' ? 'DECLARED' : 'VICTORY';
    if (item.type === 'PLAYBOOK') {
      setPlaybooks((prev) =>
        prev.map((pb) =>
          pb.id === item.id
            ? {
                ...pb,
                completed: nextStatus === 'VICTORY',
                steps: (pb.steps || []).map((st) => ({ ...st, done: nextStatus === 'VICTORY' }))
              }
            : pb
        )
      );
    } else if (item.type === 'LIFE_LOG') {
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
    const isPb = Boolean(item.steps);
    const titleStr = item.title || item.action || item.event || '삶의 적용 실천';
    const stepsStr = isPb
      ? (item.steps || []).map((s, i) => `${s.done ? '☑' : '☐'} ${i + 1}. ${s.text}`).join('\n')
      : '';
    const template =
      type === 'testimony'
        ? `[삶의 적용과 실천 간증] ${item.category || '개인 영성'}\n\n1. 붙잡은 말씀\n${item.verse || '오늘의 말씀'}\n\n2. 상황 및 적용 과제\n${titleStr}${item.trigger ? `\n(상황: ${item.trigger})` : ''}\n\n3. 구체적 행동요령 실천\n${stepsStr || item.action || ''}\n\n4. 순종의 열매와 감사\n${item.fruitMemo || item.interpretation || '오직 주님이 하셨습니다.'}`
        : `[목장 나눔 실천 보고 · ${item.category || '개인 영성'}]\n• 일자: ${item.date || getLocalYmd()}\n• 과제: ${titleStr}${item.verse ? `\n• 말씀: ${item.verse}` : ''}${stepsStr ? `\n• 행동요령:\n${stepsStr}` : ''}${item.fruitMemo ? `\n• 열매: ${item.fruitMemo}` : ''}`;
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
      showToast('감사·간증 일기장에 저장되었습니다.');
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

  const visiblePlaybooks = useMemo(() => {
    return playbooks.filter((pb) => {
      const matchYear = selectedYear === 'ALL' || String(pb.date || '').startsWith(selectedYear);
      const matchTheme = selectedThemeTab === 'ALL' || pb.category === selectedThemeTab;
      return matchYear && matchTheme;
    });
  }, [playbooks, selectedThemeTab, selectedYear]);

  const visibleCollectedForTheme = useMemo(() => {
    const base = selectedThemeTab === 'ALL' ? pendingItems : pendingItems.filter((it) => it.category === selectedThemeTab);
    return base.slice(0, 8);
  }, [pendingItems, selectedThemeTab]);

  const filteredPendingTab = useMemo(() => {
    return pendingItems.filter((it) => pendingSourceFilter === 'ALL' || it.sourceType === pendingSourceFilter);
  }, [pendingItems, pendingSourceFilter]);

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

  const tabs = [
    { id: 'playbook', label: '실전 행동요령', count: playbooks.length },
    { id: 'pending', label: '통합 수집함', count: pendingItems.length },
    { id: 'write', label: '언약 선언', count: null },
    { id: 'matrix', label: '누적 분석', count: stats.totalActions },
    { id: 'feed', label: '피드 · 시즌', count: null }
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

      {toastMsg && (
        <div className="fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[9999] bg-[#191F28]/95 text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 max-w-[92vw] pointer-events-none">
          <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* 1. 슬림 상단 고정 헤더 */}
      <header className={`shrink-0 px-3 sm:px-5 pt-2 pb-0 border-b ${borderClass} ${surfaceBg} z-20`}>
        <div className="max-w-[1160px] mx-auto flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveScreen && setActiveScreen('home')}
              className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 ${textMain}`}
              aria-label="뒤로"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-[15.5px] font-bold tracking-tight truncate">삶의 적용과 실천</h1>
            <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0D9488] text-[11px] font-mono font-bold shrink-0">
              {stats.completionRate}% 실천
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className={`hidden sm:inline-flex p-0.5 rounded-lg border ${borderClass} ${subBg} text-[11px] font-mono font-bold`}>
              {[currentCalYear, '2026', 'ALL'].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-2 py-1 rounded-md cursor-pointer ${
                    selectedYear === yr ? 'bg-[#2563EB] text-white' : textSub
                  }`}
                >
                  {yr === 'ALL' ? '전체' : `${yr.slice(2)}년`}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openPlaybookBuilderFromSource(null)}
              className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>행동요령 추가</span>
            </button>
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
        <div className="max-w-[1160px] mx-auto flex overflow-x-auto hide-scrollbar gap-4 sm:gap-6">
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

      {/* 2. 메인 스크롤 뷰포트 (하단 플로팅 바 여백 넉넉히 확보) */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3.5 pb-[calc(6.8rem+env(safe-area-inset-bottom))] hide-scrollbar">
        <div className="max-w-[1160px] mx-auto space-y-4">
          {/* ========================================================= */}
          {/* VIEW 1: 테마별 실전 행동요령 허브 (Action Playbook Hub)    */}
          {/* ========================================================= */}
          {activeView === 'playbook' && (
            <div className="space-y-4">
              {/* 오늘의 믿음 선언 + 시즌 태그 통합 헤더 */}
              <section className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-bold text-[#D97706] flex items-center gap-1.5">
                    <Flame className="w-4 h-4" /> {selectedYear === 'ALL' ? '전체' : `${selectedYear}년`} 믿음 선언 · 실전 나침반
                  </span>
                  <div className="flex items-center gap-1.5">
                    <div className={`sm:hidden inline-flex p-0.5 rounded-lg border ${borderClass} ${subBg} text-[10.5px] font-mono font-bold`}>
                      {[currentCalYear, '2026', 'ALL'].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setSelectedYear(yr)}
                          className={`px-1.5 py-0.5 rounded cursor-pointer ${selectedYear === yr ? 'bg-[#2563EB] text-white' : textSub}`}
                        >
                          {yr === 'ALL' ? '전체' : `${yr.slice(2)}년`}
                        </button>
                      ))}
                    </div>
                    <span className={`text-[11px] font-mono ${textSub}`}>{getLocalYmd()}</span>
                  </div>
                </div>

                {/* 2027 연간 신앙 표어 / 올해의 말씀 */}
                {selectedYear !== 'ALL' && (
                  <div className={`px-3 py-2 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between gap-2 text-[12px]`}>
                    {isEditingMotto ? (
                      <div className="flex-1 flex gap-1.5">
                        <input
                          type="text"
                          value={yearMottoMap[selectedYear] || ''}
                          onChange={(e) => setYearMottoMap((p) => ({ ...p, [selectedYear]: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') { setIsEditingMotto(false); showToast(`${selectedYear}년 신앙 표어가 저장되었습니다.`); } }}
                          placeholder={`${selectedYear}년 한 해 붙잡을 나의 신앙 표어 / 올해의 말씀`}
                          autoFocus
                          className={`flex-1 h-8 px-2.5 rounded-lg border text-[12px] outline-none select-text ${inputClass}`}
                        />
                        <button type="button" onClick={() => { setIsEditingMotto(false); showToast(`${selectedYear}년 신앙 표어가 저장되었습니다.`); }} className="px-2.5 h-8 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold cursor-pointer">저장</button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 truncate">
                          <span className="font-mono font-bold text-[#2563EB] mr-1.5">{selectedYear} 표어</span>
                          <span className="font-semibold">{yearMottoMap[selectedYear] || `${selectedYear}년 올해의 말씀 · 신앙 표어를 설정해 보세요`}</span>
                        </div>
                        <button type="button" onClick={() => setIsEditingMotto(true)} className="text-[11px] font-bold text-[#2563EB] hover:underline shrink-0 cursor-pointer">
                          {yearMottoMap[selectedYear] ? '수정' : '설정'}
                        </button>
                      </>
                    )}
                  </div>
                )}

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
                      placeholder="오늘 삶에서 선포하고 살아낼 한 줄 고백..."
                      className={`flex-1 h-9 px-3 rounded-xl border text-[13px] outline-none select-text ${inputClass}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeclaring(false);
                        showToast('믿음의 선언이 저장되었습니다.');
                      }}
                      className="px-3.5 h-9 rounded-xl bg-[#D97706] text-white text-[12px] font-bold cursor-pointer shrink-0"
                    >
                      저장
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#D97706]/8 border border-[#D97706]/25 flex items-center justify-between gap-3">
                    <p className="text-[13.5px] font-semibold leading-snug break-keep">
                      {todayDeclaration ? `“${todayDeclaration}”` : '오늘 삶의 현장에서 붙잡고 순종할 한 줄 믿음 선언을 적어보세요.'}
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

                {seasonKeywords.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                    <span className={`text-[10.5px] font-bold ${textSub}`}>현재 시즌:</span>
                    {seasonKeywords.map((kw) => (
                      <span key={kw} className={`px-2 py-0.5 rounded-md ${subBg} text-[11px] font-bold text-[#2563EB]`}>
                        #{kw}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {/* 삶의 현장 테마 선택 필터 바 */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5 flex-1">
                  <button
                    type="button"
                    onClick={() => setSelectedThemeTab('ALL')}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-bold border whitespace-nowrap cursor-pointer ${
                      selectedThemeTab === 'ALL'
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : `${borderClass} ${surfaceBg} ${textSub}`
                    }`}
                  >
                    전체 현장 ({playbooks.length})
                  </button>
                  {lifeCategories.map((cat) => {
                    const pbCount = playbooks.filter((p) => p.category === cat).length;
                    const srcCount = pendingItems.filter((it) => it.category === cat).length;
                    const isSel = selectedThemeTab === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedThemeTab(cat)}
                        className={`px-3 py-1.5 rounded-xl text-[12px] font-bold border whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                          isSel
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : `${borderClass} ${surfaceBg} ${textMain}`
                        }`}
                      >
                        <span>{cat}</span>
                        <span className={`text-[10px] font-mono px-1.5 rounded-full ${isSel ? 'bg-white/20 text-white' : subBg}`}>
                          {pbCount > 0 ? pbCount : srcCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setShowCatModal(true)}
                  className={`p-2 rounded-xl border ${borderClass} ${surfaceBg} ${textSub} hover:text-[#2563EB] cursor-pointer shrink-0`}
                  title="영역 관리"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* 2컬럼 실전 보드: 좌측 실전 행동요령 카드 / 우측 전 페이지 자동 수집 연동 소스 */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* 좌측 7컬럼: 나의 실전 행동요령(Action Playbook) 리스트 */}
                <div className="lg:col-span-7 space-y-3 min-w-0">
                  <div className="flex items-center justify-between px-0.5">
                    <h2 className="text-[14px] font-bold flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-[#0D9488]" />
                      <span>{selectedThemeTab === 'ALL' ? '실천 중인 행동요령 플레이북' : `[${selectedThemeTab}] 행동요령`}</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => openPlaybookBuilderFromSource(null, selectedThemeTab === 'ALL' ? null : selectedThemeTab)}
                      className="text-[12px] font-bold text-[#2563EB] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> 추천 행동요령 세팅
                    </button>
                  </div>

                  {visiblePlaybooks.length === 0 ? (
                    <div className={`p-6 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} space-y-3 text-left`}>
                      <div className="space-y-1">
                        <h3 className="text-[14.5px] font-bold">
                          {selectedThemeTab === 'ALL'
                            ? '아직 설계된 실전 행동요령이 없습니다'
                            : `[${selectedThemeTab}] 테마의 행동요령을 만들어보세요`}
                        </h3>
                        <p className={`text-[12.5px] ${textSub} leading-relaxed break-keep`}>
                          오른쪽(또는 아래) 전 페이지 수집함에서 설교 적용질문·기도제목을 눌러 바로 변환하거나, 테마별 표준 행동요령으로 10초 만에 시작할 수 있습니다.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(selectedThemeTab === 'ALL' ? DEFAULT_CATEGORIES : [selectedThemeTab]).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => openPlaybookBuilderFromSource(null, cat)}
                            className="px-3 py-1.5 rounded-xl bg-[#2563EB]/10 text-[#2563EB] hover:bg-[#2563EB] hover:text-white text-[12px] font-bold cursor-pointer transition-colors"
                          >
                            + {cat} 행동요령 시작
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    visiblePlaybooks.map((pb) => {
                      const steps = Array.isArray(pb.steps) ? pb.steps : [];
                      const doneCount = steps.filter((s) => s.done).length;
                      const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;

                      return (
                        <article key={pb.id} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                          {/* 카드 헤더 */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                                <span className="px-2 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] font-bold">{pb.category}</span>
                                <span className={`px-2 py-0.5 rounded-md ${subBg} ${textSub} font-medium`}>{pb.sourceLabel}</span>
                                {pb.verse && <span className="font-bold text-[#0D9488]">{pb.verse}</span>}
                              </div>
                              <h3 className="text-[14.5px] font-bold leading-snug break-keep">{pb.title}</h3>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${pct === 100 ? 'bg-[#0D9488] text-white' : 'bg-[#0D9488]/12 text-[#0D9488]'}`}>
                                {pct}%
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeletePlaybook(pb.id)}
                                className={`p-1 ${textSub} hover:text-rose-500 cursor-pointer`}
                                title="삭제"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* 상황 트리거 + STOP / START 행동 원칙 */}
                          {(pb.trigger || pb.stopHabit || pb.startHabit) && (
                            <div className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-1.5 text-[12px]`}>
                              {pb.trigger && (
                                <p className="leading-snug">
                                  <b className="text-[#D97706] mr-1.5">상황 트리거</b>
                                  <span>{pb.trigger}</span>
                                </p>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                                {pb.stopHabit && (
                                  <div className={`p-2 rounded-lg border ${borderClass} ${surfaceBg} flex items-start gap-1.5`}>
                                    <Ban className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                      <span className="text-[10px] font-bold text-rose-500 block">STOP · 멈출 태도</span>
                                      <p className="text-[11.5px] leading-snug break-keep">{pb.stopHabit}</p>
                                    </div>
                                  </div>
                                )}
                                {pb.startHabit && (
                                  <div className={`p-2 rounded-lg border ${borderClass} ${surfaceBg} flex items-start gap-1.5`}>
                                    <PlayCircle className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                      <span className="text-[10px] font-bold text-[#0D9488] block">START · 시작할 순종</span>
                                      <p className="text-[11.5px] leading-snug break-keep">{pb.startHabit}</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* 구체적 행동요령 체크리스트 */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold">
                              <span className={textSub}>실전 행동요령 ({doneCount}/{steps.length})</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingStepPlaybookId(addingStepPlaybookId === pb.id ? null : pb.id);
                                  setNewStepText('');
                                }}
                                className="text-[#2563EB] hover:underline cursor-pointer"
                              >
                                + 단계 추가
                              </button>
                            </div>

                            {steps.map((st, sIdx) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => handleTogglePlaybookStep(pb.id, st.id)}
                                className={`w-full p-2.5 rounded-xl border ${borderClass} ${st.done ? `${subBg} opacity-75` : surfaceBg} flex items-start gap-2.5 text-left cursor-pointer transition-colors hover:border-[#0D9488]`}
                              >
                                <span
                                  className={`mt-0.5 w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 ${
                                    st.done ? 'bg-[#0D9488] border-[#0D9488] text-white' : borderClass
                                  }`}
                                >
                                  {st.done && <Check className="w-3 h-3" />}
                                </span>
                                <span className={`text-[13px] leading-snug break-keep ${st.done ? `${textSub} line-through` : 'font-medium'}`}>
                                  <b className="font-mono text-[11px] text-[#2563EB] mr-1.5">{sIdx + 1}.</b>
                                  {st.text}
                                </span>
                              </button>
                            ))}

                            {addingStepPlaybookId === pb.id && (
                              <div className="flex gap-1.5 pt-1">
                                <input
                                  type="text"
                                  value={newStepText}
                                  onChange={(e) => setNewStepText(e.target.value)}
                                  onKeyDown={(e) => e.key === 'Enter' && handleAddStepToPlaybook(pb.id)}
                                  placeholder="구체적인 실천 행동 1단계 추가..."
                                  autoFocus
                                  className={`flex-1 h-9 px-3 rounded-xl border text-[12.5px] outline-none select-text ${inputClass}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddStepToPlaybook(pb.id)}
                                  className="px-3 h-9 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold cursor-pointer shrink-0"
                                >
                                  추가
                                </button>
                              </div>
                            )}
                          </div>

                          {/* 실천 후 은혜·열매 묵상 메모 */}
                          {fruitMemoEditingId === pb.id ? (
                            <div className="space-y-1.5 pt-1">
                              <textarea
                                rows={2}
                                value={fruitMemoInput}
                                onChange={(e) => setFruitMemoInput(e.target.value)}
                                placeholder="실천해 보니 어떤 은혜와 변화가 있었나요?"
                                className={`w-full p-2.5 rounded-xl border text-[12.5px] outline-none resize-none select-text ${inputClass}`}
                              />
                              <div className="flex justify-end gap-1.5">
                                <button type="button" onClick={() => setFruitMemoEditingId(null)} className={`px-3 py-1 rounded-lg text-[11.5px] font-bold ${subBg} cursor-pointer`}>취소</button>
                                <button type="button" onClick={() => handleSaveFruitMemo(pb.id)} className="px-3 py-1 rounded-lg text-[11.5px] font-bold bg-[#0D9488] text-white cursor-pointer">열매 저장</button>
                              </div>
                            </div>
                          ) : pb.fruitMemo ? (
                            <div className={`p-2.5 rounded-xl border-l-4 border-[#0D9488] ${subBg} flex items-start justify-between gap-2 text-[12.5px]`}>
                              <p className="leading-snug break-keep">
                                <b className="text-[#0D9488] mr-1.5">순종의 열매</b>
                                {pb.fruitMemo}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setFruitMemoEditingId(pb.id);
                                  setFruitMemoInput(pb.fruitMemo);
                                }}
                                className={`text-[11px] font-bold ${textSub} hover:underline shrink-0 cursor-pointer`}
                              >
                                수정
                              </button>
                            </div>
                          ) : null}

                          {/* 하단 연동 액션 바 */}
                          <div className={`flex flex-wrap gap-1.5 pt-2 border-t ${borderClass}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setFruitMemoEditingId(pb.id);
                                setFruitMemoInput(pb.fruitMemo || '');
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border ${borderClass} ${subBg} text-[11.5px] font-bold cursor-pointer hover:text-[#0D9488]`}
                            >
                              열매 기록
                            </button>
                            <button
                              type="button"
                              onClick={() => openExportModal(pb, 'testimony')}
                              className={`flex-1 py-1.5 rounded-lg border ${borderClass} ${subBg} text-[11.5px] font-bold flex items-center justify-center gap-1 hover:text-[#2563EB] cursor-pointer`}
                            >
                              <BookOpen className="w-3.5 h-3.5" /> 감사일기
                            </button>
                            <button
                              type="button"
                              onClick={() => openExportModal(pb, 'cell')}
                              className={`flex-1 py-1.5 rounded-lg border ${borderClass} ${subBg} text-[11.5px] font-bold flex items-center justify-center gap-1 hover:text-[#0D9488] cursor-pointer`}
                            >
                              <Share2 className="w-3.5 h-3.5" /> 목장나눔
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* 우측 5컬럼: 전 페이지 자동 수집 연동 소스 (설교·QT·기도·다이어리) */}
                <aside className="lg:col-span-5 space-y-2.5 min-w-0">
                  <div className="flex items-center justify-between px-0.5">
                    <h2 className="text-[14px] font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#2563EB]" />
                      <span>자동 수집된 묵상·질문·기도</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveView('pending')}
                      className="text-[11.5px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      전체 {pendingItems.length}건
                    </button>
                  </div>

                  {visibleCollectedForTheme.length === 0 ? (
                    <div className={`p-6 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center text-[12.5px] ${textSub}`}>
                      이 테마에 대기 중인 수집 항목이 없습니다.
                    </div>
                  ) : (
                    visibleCollectedForTheme.map((src) => (
                      <div key={src.id} className={`p-3.5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2`}>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-[#2563EB]/10 text-[#2563EB] font-bold">{src.source}</span>
                            <span className={`px-1.5 py-0.5 rounded ${subBg} ${textSub} font-semibold`}>{src.category}</span>
                          </div>
                          <span className={`font-mono ${textSub} shrink-0`}>{src.date}</span>
                        </div>
                        <p className="text-[13px] font-semibold leading-snug break-keep">“{src.text}”</p>
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className={`text-[11px] font-medium ${textSub} truncate`}>{src.verse || '연동 데이터'}</span>
                          <button
                            type="button"
                            onClick={() => openPlaybookBuilderFromSource(src)}
                            className="px-2.5 py-1 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <span>행동요령 변환</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </aside>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: 전 페이지 통합 수집함 (미해결 과제)               */}
          {/* ========================================================= */}
          {activeView === 'pending' && (
            <div className="space-y-3">
              <div className={`p-3.5 rounded-2xl border ${borderClass} ${surfaceBg} flex flex-wrap items-center justify-between gap-2`}>
                <div>
                  <h2 className="text-[15px] font-bold">전 페이지 통합 수집함 ({filteredPendingTab.length}건)</h2>
                  <p className={`text-[12px] ${textSub} mt-0.5`}>
                    예배노트·매일QT·기도보관함·감사다이어리 기록을 자동 분류했습니다. 바로 행동요령으로 전환하세요.
                  </p>
                </div>
                <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                  {[
                    { id: 'ALL', label: '전체' },
                    { id: 'sermon', label: '예배질문' },
                    { id: 'qt', label: '매일QT' },
                    { id: 'prayer', label: '기도함' },
                    { id: 'diary', label: '다이어리' },
                    { id: 'tracker', label: '트래커' }
                  ].map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setPendingSourceFilter(sf.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${
                        pendingSourceFilter === sf.id ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub}`
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPendingTab.length === 0 ? (
                <div className={`p-12 rounded-2xl border border-dashed ${borderClass} ${surfaceBg} text-center text-[13.5px] ${textSub}`}>
                  해당 출처에 대기 중인 말씀 과제가 없습니다.
                </div>
              ) : (
                filteredPendingTab.map((q) => (
                  <article key={q.id} className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2 text-[11.5px] flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono ${textSub}`}>{q.date}</span>
                        <span className="px-2 py-0.5 rounded-md bg-[#2563EB]/10 text-[#2563EB] font-bold">
                          {q.source}{q.verse ? ` · ${q.verse}` : ''}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md ${subBg} ${textSub} font-semibold`}>{q.category}</span>
                      </div>
                    </div>
                    <p className="text-[14px] font-bold leading-relaxed break-keep">“{q.text}”</p>
                    <div className="flex flex-wrap justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleInjectQuestion(q, 'interpretation')}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border ${borderClass} ${subBg} cursor-pointer`}
                      >
                        언약 선언에 대입
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlaybookBuilderFromSource(q)}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[#0D9488] text-white cursor-pointer flex items-center gap-1"
                      >
                        <span>실전 행동요령으로 변환</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 3: 언약 선언 작성                                    */}
          {/* ========================================================= */}
          {activeView === 'write' && (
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
                          formCategory === cat ? 'bg-[#2563EB] text-white border-[#2563EB]' : `${borderClass} ${subBg} ${textSub}`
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
                  <span>결단 선언 (실천 중 등록)</span>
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
          )}

          {/* ========================================================= */}
          {/* VIEW 4: 다차원 누적 매트릭스                              */}
          {/* ========================================================= */}
          {activeView === 'matrix' && (
            <div className="space-y-4">
              <div className={`p-1.5 rounded-xl border ${borderClass} ${surfaceBg} grid grid-cols-3 gap-1`}>
                {[
                  { id: 'resolution', label: '영역별 누적', desc: '자동 분류 균형' },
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
                <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#2563EB]" /> 삶의 현장 영역별 결단·완수 현황
                    </h3>
                    <span className="text-[12px] font-mono font-bold text-[#2563EB]">총 {stats.totalActions}건</span>
                  </div>
                  <div className="space-y-2.5">
                    {lifeCategories.map((cat) => {
                      const info = stats.byCategory[cat] || { total: 0, done: 0 };
                      const sharePct = stats.totalActions > 0 ? Math.round((info.total / stats.totalActions) * 100) : 0;
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[12.5px] font-bold">
                            <span>{cat}</span>
                            <span className={`font-mono ${textSub}`}>
                              완료 {info.done} / 총 {info.total}건 ({sharePct}%)
                            </span>
                          </div>
                          <div className={`w-full h-2 rounded-full ${subBg} overflow-hidden`}>
                            <div className="h-full bg-[#2563EB] transition-all duration-500" style={{ width: `${sharePct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {matrixDimension === 'date' && (
                <div className="space-y-3">
                  <section className={`p-4 sm:p-5 rounded-2xl border ${borderClass} ${surfaceBg} space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-[#2563EB]" /> {selectedYear === 'ALL' ? '전체' : `${selectedYear}년`} 월별 실천 누적 추이
                      </h3>
                      <span className={`text-[11.5px] font-mono ${textSub}`}>완료 {stats.completedActions}/{stats.totalActions}건</span>
                    </div>
                    <div className="grid grid-cols-12 gap-1.5 items-end h-28 pt-2">
                      {(stats.byMonth || []).map((mItem) => {
                        const maxM = Math.max(...(stats.byMonth || []).map((x) => x.total), 1);
                        const hPct = mItem.total > 0 ? Math.max(16, Math.round((mItem.total / maxM) * 100)) : 8;
                        return (
                          <div key={mItem.month} className="flex flex-col items-center gap-1 h-full justify-end">
                            <span className={`text-[9.5px] font-mono font-bold ${textSub}`}>{mItem.total > 0 ? mItem.total : ''}</span>
                            <div className={`w-full rounded-t ${mItem.total > 0 ? 'bg-[#0D9488]' : subBg}`} style={{ height: `${hPct}%` }} />
                            <span className={`text-[9.5px] font-mono ${textSub}`}>{mItem.month}월</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>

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
                </div>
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
          {/* VIEW 5: 실천 피드 & 영적 시즌 태그 관리                   */}
          {/* ========================================================= */}
          {activeView === 'feed' && (
            <div className="space-y-4">
              {/* 영적 시즌 태그 관리 */}
              <section className={`p-4 rounded-2xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-[13.5px] font-bold flex items-center gap-1.5">
                    <Tag className="w-4 h-4 text-[#2563EB]" /> 영적 시즌 태그 (자동 분류 연동)
                  </h3>
                  <span className={`text-[11.5px] font-mono font-bold ${textSub}`}>{seasonKeywords.length}개</span>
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
                    placeholder="예: 공동체, 은행업무, 가족, 광야의 훈련"
                    className={`flex-1 h-9 px-3 rounded-xl border text-[12.5px] outline-none select-text ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newKeyword.trim() && !seasonKeywords.includes(newKeyword.trim())) {
                        setSeasonKeywords((p) => [...p, newKeyword.trim()]);
                        setNewKeyword('');
                      }
                    }}
                    className="px-3.5 h-9 rounded-xl bg-[#2563EB] text-white text-[12px] font-bold cursor-pointer shrink-0"
                  >
                    추가
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {seasonKeywords.map((kw) => (
                    <span key={kw} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${borderClass} ${subBg} text-[12px] font-semibold`}>
                      <span>#{kw}</span>
                      <button type="button" onClick={() => setSeasonKeywords((p) => p.filter((k) => k !== kw))} className={`${textSub} hover:text-rose-500 cursor-pointer`}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </section>

              {/* 피드 필터 & 검색 */}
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
                              item.status === 'VICTORY' ? 'bg-[#0D9488]/15 text-[#0D9488]' : 'bg-[#D97706]/15 text-[#D97706]'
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
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {item.type === 'LIFE_LOG' && (
                            <button type="button" onClick={() => handleDeleteLog(item.id)} className={`p-1 ${textSub} hover:text-rose-500 cursor-pointer`}>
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
                          <BookOpen className="w-3.5 h-3.5" /> 감사일기 내보내기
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
        </div>
      </main>

      {/* 실전 행동요령(Action Playbook) 생성 모달 */}
      {showPlaybookModal && (
        <div onClick={() => setShowPlaybookModal(false)} className="fixed inset-0 z-[220] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex flex-col max-h-[90dvh] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2.5 border-b ${borderClass}`}>
              <div>
                <span className="text-[10.5px] font-mono font-bold text-[#0D9488] block">ACTION PLAYBOOK BUILDER</span>
                <h3 className="text-[15px] font-bold">테마별 실전 행동요령 설계</h3>
              </div>
              <button type="button" onClick={() => setShowPlaybookModal(false)} className={`p-1.5 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 hide-scrollbar text-[12.5px]">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={`text-[11px] font-bold ${textSub} block mb-1`}>삶의 현장 테마</label>
                  <select
                    value={pbDraft.category}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      const preset = THEME_PLAYBOOK_PRESETS[nextCat];
                      setPbDraft((p) => ({
                        ...p,
                        category: nextCat,
                        ...(preset && !p.trigger ? { trigger: preset.trigger, stopHabit: preset.stopHabit, startHabit: preset.startHabit, stepsText: preset.steps.join('\n') } : {})
                      }));
                    }}
                    className={`w-full h-9 px-2.5 rounded-xl border font-bold outline-none cursor-pointer ${inputClass}`}
                  >
                    {lifeCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`text-[11px] font-bold ${textSub} block mb-1`}>근거 성경 말씀</label>
                  <input
                    type="text"
                    value={pbDraft.verse}
                    onChange={(e) => setPbDraft((p) => ({ ...p, verse: e.target.value }))}
                    placeholder="예: 로마서 4:18-25"
                    className={`w-full h-9 px-2.5 rounded-xl border outline-none select-text ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label className={`text-[11px] font-bold ${textSub} block mb-1`}>실천 과제 제목 *</label>
                <input
                  type="text"
                  value={pbDraft.title}
                  onChange={(e) => setPbDraft((p) => ({ ...p, title: e.target.value }))}
                  placeholder="예: 10월 기상오기 초청 및 가정 축복 실천"
                  className={`w-full h-9 px-3 rounded-xl border font-bold outline-none select-text ${inputClass}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#D97706] block mb-1">상황 트리거 (언제 이 행동을 시작할 것인가)</label>
                <input
                  type="text"
                  value={pbDraft.trigger}
                  onChange={(e) => setPbDraft((p) => ({ ...p, trigger: e.target.value }))}
                  placeholder="예: 출근 직후 또는 짜증이 올라오는 순간"
                  className={`w-full h-9 px-3 rounded-xl border outline-none select-text ${inputClass}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-rose-500 block mb-1">STOP · 멈출 태도</label>
                  <input
                    type="text"
                    value={pbDraft.stopHabit}
                    onChange={(e) => setPbDraft((p) => ({ ...p, stopHabit: e.target.value }))}
                    placeholder="끊어낼 옛 습관..."
                    className={`w-full h-9 px-3 rounded-xl border outline-none select-text ${inputClass}`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#0D9488] block mb-1">START · 시작할 순종</label>
                  <input
                    type="text"
                    value={pbDraft.startHabit}
                    onChange={(e) => setPbDraft((p) => ({ ...p, startHabit: e.target.value }))}
                    placeholder="대체할 믿음의 반응..."
                    className={`w-full h-9 px-3 rounded-xl border outline-none select-text ${inputClass}`}
                  />
                </div>
              </div>

              <div>
                <label className={`text-[11px] font-bold ${textSub} block mb-1`}>구체적 행동요령 (줄바꿈으로 1~3단계 입력)</label>
                <textarea
                  rows={4}
                  value={pbDraft.stepsText}
                  onChange={(e) => setPbDraft((p) => ({ ...p, stepsText: e.target.value }))}
                  placeholder="1단계 행동을 적고 엔터로 줄을 나눠주세요..."
                  className={`w-full p-3 rounded-xl border leading-relaxed outline-none resize-none select-text ${inputClass}`}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSavePlaybook}
              className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold cursor-pointer shrink-0"
            >
              실전 행동요령 등록하기
            </button>
          </div>
        </div>
      )}

      {/* 영역 관리 모달 */}
      {showCatModal && (
        <div onClick={() => setShowCatModal(false)} className="fixed inset-0 z-[220] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-3 shadow-2xl`}>
            <div className={`flex items-center justify-between pb-2 border-b ${borderClass}`}>
              <span className="text-[14.5px] font-bold">삶의 현장 영역 관리</span>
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
        <div onClick={() => setExportModal({ isOpen: false, type: '', previewText: '' })} className="fixed inset-0 z-[220] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4">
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