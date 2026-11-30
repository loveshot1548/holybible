// src/pages/FamilyScreens.js (PART 1 — Auto-Archive New Day · Warm Palette · Scripture Finder & Parser)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  Users,
  BookOpen,
  Search,
  X,
  Heart,
  Music,
  RotateCcw,
  Copy
} from 'lucide-react';
import ChurchSketchIcon from '../components/ChurchSketchIcon';
import { supabase } from '../lib/supabase';
import {
  ensureKrv4TxtLoaded,
  getKrv4ChapterVerses,
  splitPericopeAndVerse
} from '../pages/Bible';

// =====================================================================
// 성경 66권 약어 · 영문 · 한글 전체 매핑 사전
// =====================================================================
const BIBLE_ABBR_MAP = {
  창: 'Genesis', 창세기: 'Genesis', 출: 'Exodus', 출애굽기: 'Exodus',
  레: 'Leviticus', 레위기: 'Leviticus', 민: 'Numbers', 민수기: 'Numbers',
  신: 'Deuteronomy', 신명기: 'Deuteronomy', 수: 'Joshua', 여호수아: 'Joshua',
  삿: 'Judges', 사사기: 'Judges', 룻: 'Ruth', 룻기: 'Ruth',
  삼상: '1 Samuel', 사무엘상: '1 Samuel', 삼하: '2 Samuel', 사무엘하: '2 Samuel',
  왕상: '1 Kings', 열왕기상: '1 Kings', 왕하: '2 Kings', 열왕기하: '2 Kings',
  대상: '1 Chronicles', 역대상: '1 Chronicles', 대하: '2 Chronicles', 역대하: '2 Chronicles',
  스: 'Ezra', 에스라: 'Ezra', 느: 'Nehemiah', 느헤미야: 'Nehemiah',
  에: 'Esther', 에스더: 'Esther', 욥: 'Job', 욥기: 'Job',
  시: 'Psalms', 시편: 'Psalms', 잠: 'Proverbs', 잠언: 'Proverbs',
  전: 'Ecclesiastes', 전도서: 'Ecclesiastes', 아: 'Song of Solomon', 아가: 'Song of Solomon',
  사: 'Isaiah', 이사야: 'Isaiah', 렘: 'Jeremiah', 예레미야: 'Jeremiah',
  애: 'Lamentations', 예레미야애가: 'Lamentations', 겔: 'Ezekiel', 에스겔: 'Ezekiel',
  단: 'Daniel', 다니엘: 'Daniel', 호: 'Hosea', 호세아: 'Hosea',
  욜: 'Joel', 요엘: 'Joel', 암: 'Amos', 아모스: 'Amos',
  옵: 'Obadiah', 오바댜: 'Obadiah', 욘: 'Jonah', 요나: 'Jonah',
  미: 'Micah', 미가: 'Micah', 나: 'Nahum', 나훔: 'Nahum',
  합: 'Habakkuk', 하박국: 'Habakkuk', 습: 'Zephaniah', 스바냐: 'Zephaniah',
  학: 'Haggai', 학개: 'Haggai', 슥: 'Zechariah', 스가랴: 'Zechariah',
  말: 'Malachi', 말라기: 'Malachi',
  마: 'Matthew', 마태복음: 'Matthew', 막: 'Mark', 마가복음: 'Mark',
  눅: 'Luke', 누가복음: 'Luke', 요: 'John', 요한복음: 'John',
  행: 'Acts', 사도행전: 'Acts', 롬: 'Romans', 로마서: 'Romans',
  고전: '1 Corinthians', 고린도전서: '1 Corinthians', 고후: '2 Corinthians', 고린도후서: '2 Corinthians',
  갈: 'Galatians', 갈라디아서: 'Galatians', 엡: 'Ephesians', 에베소서: 'Ephesians',
  빌: 'Philippians', 빌립보서: 'Philippians', 골: 'Colossians', 골로새서: 'Colossians',
  살전: '1 Thessalonians', 데살로니가전서: '1 Thessalonians', 살후: '2 Thessalonians', 데살로니가후서: '2 Thessalonians',
  딤전: '1 Timothy', 디모데전서: '1 Timothy', 딤후: '2 Timothy', 디모데후서: '2 Timothy',
  딛: 'Titus', 디도서: 'Titus', 몬: 'Philemon', 빌레몬서: 'Philemon',
  히: 'Hebrews', 히브리서: 'Hebrews', 약: 'James', 야고보서: 'James',
  벧전: '1 Peter', 베드로전서: '1 Peter', 벧후: '2 Peter', 베드로후서: '2 Peter',
  요일: '1 John', 요한일서: '1 John', 요이: '2 John', 요한이서: '2 John',
  요삼: '3 John', 요한삼서: '3 John', 유: 'Jude', 유다서: 'Jude',
  계: 'Revelation', 요한계시록: 'Revelation'
};

const BIBLE_KO_NAMES = {
  Genesis: '창세기', Exodus: '출애굽기', Leviticus: '레위기', Numbers: '민수기',
  Deuteronomy: '신명기', Joshua: '여호수아', Judges: '사사기', Ruth: '룻기',
  '1 Samuel': '사무엘상', '2 Samuel': '사무엘하', '1 Kings': '열왕기상', '2 Kings': '열왕기하',
  '1 Chronicles': '역대상', '2 Chronicles': '역대하', Ezra: '에스라', Nehemiah: '느헤미야',
  Esther: '에스더', Job: '욥기', Psalms: '시편', Proverbs: '잠언',
  Ecclesiastes: '전도서', 'Song of Solomon': '아가', Isaiah: '이사야', Jeremiah: '예레미야',
  Lamentations: '예레미야애가', Ezekiel: '에스겔', Daniel: '다니엘', Hosea: '호세아',
  Joel: '요엘', Amos: '아모스', Obadiah: '오바댜', Jonah: '요나', Micah: '미가',
  Nahum: '나훔', Habakkuk: '하박국', Zephaniah: '스바냐', Haggai: '학개',
  Zechariah: '스가랴', Malachi: '말라기', Matthew: '마태복음', Mark: '마가복음',
  Luke: '누가복음', John: '요한복음', Acts: '사도행전', Romans: '로마서',
  '1 Corinthians': '고린도전서', '2 Corinthians': '고린도후서', Galatians: '갈라디아서',
  Ephesians: '에베소서', Philippians: '빌립보서', Colossians: '골로새서',
  '1 Thessalonians': '데살로니가전서', '2 Thessalonians': '데살로니가후서',
  '1 Timothy': '디모데전서', '2 Timothy': '디모데후서', Titus: '디도서',
  Philemon: '빌레몬서', Hebrews: '히브리서', James: '야고보서',
  '1 Peter': '베드로전서', '2 Peter': '베드로후서', '1 John': '요한일서',
  '2 John': '요한이서', '3 John': '요한삼서', Jude: '유다서', Revelation: '요한계시록'
};

const FAMILY_RECOMMENDED_PASSAGES = [
  { ref: '신 6:4-9', tag: '신앙전수' },
  { ref: '시 128:1-6', tag: '가정의 복' },
  { ref: '수 24:15', tag: '예배결단' },
  { ref: '엡 6:1-4', tag: '부모와 자녀' },
  { ref: '골 3:12-17', tag: '화목과 감사' },
  { ref: '빌 4:6-7', tag: '평안의 기도' }
];

const APOSTLES_CREED = `전능하사 천지를 만드신 하나님 아버지를 내가 믿사오며,
그 외아들 우리 주 예수 그리스도를 믿사오니,
이는 성령으로 잉태하사 동정녀 마리아에게 나시고,
본디오 빌라도에게 고난을 받으사, 십자가에 못 박혀 죽으시고,
장사한 지 사흘 만에 죽은 자 가운데서 다시 살아나시며,
하늘에 오르사, 전능하신 하나님 우편에 앉아 계시다가,
저리로서 산 자와 죽은 자를 심판하러 오시리라.
성령을 믿사오며, 거룩한 공회와,
성도가 서로 교통하는 것과,
죄를 사하여 주시는 것과,
몸이 다시 사는 것과,
영원히 사는 것을 믿사옵나이다. 아멘.`;

const LORDS_PRAYER = `하늘에 계신 우리 아버지여,
이름이 거룩히 여김을 받으시오며, 나라이 임하옵시며,
뜻이 하늘에서 이룬 것 같이 땅에서도 이루어지이다.
오늘날 우리에게 일용할 양식을 주옵시고,
우리가 우리에게 죄 지은 자를 사하여 준 것 같이
우리 죄를 사하여 주옵시고,
우리를 시험에 들게 하지 마옵시고, 다만 악에서 구하옵소서.
대개 나라와 권세와 영광이 아버지께 영원히 있사옵나이다. 아멘.`;

const EMPTY_WORSHIP_RECORD = {
  worshipTitle: '',
  hymn: '',
  scriptureRef: '',
  attendees: '',
  wordMeditation: '',
  thanks: [],
  prayers: [],
  goodDeeds: []
};

const hasAnyWorshipContent = (rec) => {
  if (!rec || typeof rec !== 'object') return false;
  if ((rec.worshipTitle || '').trim()) return true;
  if ((rec.hymn || '').trim()) return true;
  if ((rec.scriptureRef || '').trim()) return true;
  if ((rec.attendees || '').trim()) return true;
  if ((rec.wordMeditation || '').trim()) return true;
  if (Array.isArray(rec.thanks) && rec.thanks.some((x) => (typeof x === 'object' ? x.text : x)?.trim())) return true;
  if (Array.isArray(rec.prayers) && rec.prayers.some((x) => (typeof x === 'object' ? x.text : x)?.trim())) return true;
  if (Array.isArray(rec.goodDeeds) && rec.goodDeeds.some((x) => (typeof x === 'object' ? x.text : x)?.trim())) return true;
  return false;
};

// 성경 구절 파서 & 개역개정 4판 조회 헬퍼
const parseFamilyBibleRef = (refString) => {
  if (!refString || typeof refString !== 'string') return null;
  const trimmed = refString.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^([가-힣a-zA-Z0-9\s]+?)\s*(\d+)\s*(?:장|:)\s*(?:(\d+)\s*(?:[-~]\s*(\d+))?\s*절?)?$/);
  if (!match) return null;

  const rawBook = match[1].trim().replace(/\s+/g, '');
  const chapter = parseInt(match[2], 10) || 1;
  const startV = match[3] ? parseInt(match[3], 10) : null;
  const endV = match[4] ? parseInt(match[4], 10) : startV;

  const engBook =
    BIBLE_ABBR_MAP[rawBook] ||
    Object.keys(BIBLE_KO_NAMES).find((k) => k.toLowerCase() === rawBook.toLowerCase());
  if (!engBook) return null;

  const bookKo = BIBLE_KO_NAMES[engBook] || rawBook;
  return {
    engBook,
    bookKo,
    chapter,
    startV,
    endV,
    hasSpecificVerse: startV !== null
  };
};

const lookupFamilyVerses = (refString, krv4Db = null, bibles = []) => {
  const parsed = parseFamilyBibleRef(refString);
  if (!parsed) return { parsed: null, verses: [] };

  const chIdx = Math.max(0, parsed.chapter - 1);
  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);
  let chapArr =
    activeKrv4?.[parsed.engBook]?.[chIdx] ||
    activeKrv4?.[parsed.bookKo]?.[chIdx] ||
    getKrv4ChapterVerses(parsed.engBook, parsed.chapter);

  if (!Array.isArray(chapArr) || chapArr.length === 0) {
    const bookObj = (Array.isArray(bibles) ? bibles : []).find(
      (b) => b.name === parsed.engBook || b.name === parsed.bookKo
    );
    chapArr = bookObj?.chapters?.[chIdx] || [];
  }

  const sV = parsed.hasSpecificVerse ? parsed.startV : 1;
  const eV = parsed.hasSpecificVerse ? parsed.endV : chapArr.length;

  const verses = [];
  for (let v = sV; v <= eV; v++) {
    if (!chapArr[v - 1]) continue;
    const rawStr = String(chapArr[v - 1])
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/'|\x1B|\(가정\d*\)|\(개인\d*\)|\(개인\)/gi, '')
      .trim();
    const { pericope, pureText } = splitPericopeAndVerse(rawStr);
    verses.push({ vNum: v, pericope, text: pureText });
  }

  return {
    parsed: {
      ...parsed,
      displayLabel: parsed.hasSpecificVerse
        ? `${parsed.bookKo} ${parsed.chapter}:${sV}${eV > sV ? `-${eV}` : ''}`
        : `${parsed.bookKo} ${parsed.chapter}장`
    },
    verses
  };
};

const searchFamilyBibleByKeyword = (keyword, krv4Db = null, bibles = [], maxResults = 40) => {
  const kw = (keyword || '').trim();
  if (!kw || kw.length < 2) return [];
  const results = [];
  const activeKrv4 = krv4Db || (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null);
  const engKeys = Object.keys(BIBLE_KO_NAMES);

  for (let i = 0; i < engKeys.length; i++) {
    const eng = engKeys[i];
    const ko = BIBLE_KO_NAMES[eng];
    const chaps =
      activeKrv4?.[eng] ||
      activeKrv4?.[ko] ||
      (Array.isArray(bibles) ? bibles.find((b) => b.name === eng || b.name === ko)?.chapters : []) ||
      [];

    for (let c = 0; c < chaps.length; c++) {
      const vs = chaps[c] || [];
      for (let v = 0; v < vs.length; v++) {
        if (!vs[v]) continue;
        const rawStr = String(vs[v])
          .replace(/&#x27;/g, "'")
          .replace(/&quot;/g, '"')
          .replace(/'|\x1B|\(가정\d*\)|\(개인\d*\)|\(개인\)/gi, '')
          .trim();
        const { pericope, pureText } = splitPericopeAndVerse(rawStr);
        if (pureText.includes(kw) || (pericope && pericope.includes(kw))) {
          results.push({
            ref: `${ko} ${c + 1}:${v + 1}`,
            bookKo: ko,
            chapter: c + 1,
            verse: v + 1,
            pericope,
            text: pureText
          });
          if (results.length >= maxResults) return results;
        }
      }
    }
  }
  return results;
};

export default function FamilyScreens({
  activeScreen,
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  SubPageHeader,
  familyRoomPw,
  setFamilyRoomPw,
  currDay,
  updateDay,
  formatFamVerse,
  setFamilyPublicData,
  familyRoomData,
  handleUpdateFamily,
  openModal,
  logUserAction,
  authUser,
  date,
  setDate,
  bibles
}) {
  const getArr = useCallback((val, def = []) => (Array.isArray(val) ? val : def), []);

  // iOS 야간 다크모드 자동 감지 + 앱 테마 100% 호환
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

  const [actionToast, setActionToast] = useState(null);
  const safeDate = date || currDay?.date || new Date().toISOString().split('T')[0];

  const [familyMode, setFamilyMode] = useState('form'); // 'form' | 'liturgy'
  const [liturgyStep, setLiturgyStep] = useState(1);
  const [krv4TxtDb, setKrv4TxtDb] = useState(() => (typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null));

  // 성경 찾기 모달 상태
  const [isBibleFinderOpen, setIsBibleFinderOpen] = useState(false);
  const [finderTab, setFinderTab] = useState('ref'); // 'ref' | 'keyword'
  const [finderRefInput, setFinderRefInput] = useState('');
  const [finderKeywordInput, setFinderKeywordInput] = useState('');
  const [finderKeywordResults, setFinderKeywordResults] = useState([]);

  useEffect(() => {
    ensureKrv4TxtLoaded().then((db) => {
      if (db) setKrv4TxtDb(db);
    });
  }, []);

  // 온 가족 역할 분담
  const [familyRoles, setFamilyRoles] = useState(() => {
    try {
      const saved = localStorage.getItem('family_liturgy_roles_v1');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return { leader: '아빠', prayer: '엄마', reader: '자녀', blessing: '온 가족' };
  });

  const handleUpdateRole = (roleKey, value) => {
    setFamilyRoles((prev) => {
      const next = { ...prev, [roleKey]: value };
      try {
        localStorage.setItem('family_liturgy_roles_v1', JSON.stringify(next));
      } catch (_) {}
      return next;
    });
  };

  const showToast = useCallback((msg) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 2600);
  }, []);

  // =====================================================================
  // 날짜별 공개 & 프라이빗 가정예배 데이터 (날이 바뀌면 무조건 깨끗한 새 화면!)
  // =====================================================================
  const [publicDayData, setPublicDayData] = useState(() => {
    try {
      const saved = localStorage.getItem(`family_public_${safeDate}`);
      if (saved) return { ...EMPTY_WORSHIP_RECORD, ...JSON.parse(saved) };
    } catch (_) {}
    return { ...EMPTY_WORSHIP_RECORD };
  });

  const [privateDayData, setPrivateDayData] = useState(() => {
    if (!familyRoomPw) return { ...EMPTY_WORSHIP_RECORD };
    try {
      const saved = localStorage.getItem(`family_private_${familyRoomPw}_${safeDate}`);
      if (saved) return { ...EMPTY_WORSHIP_RECORD, ...JSON.parse(saved) };
      if (familyRoomData?.byDate?.[safeDate]) {
        return { ...EMPTY_WORSHIP_RECORD, ...familyRoomData.byDate[safeDate] };
      }
    } catch (_) {}
    return { ...EMPTY_WORSHIP_RECORD };
  });

  // 날짜(safeDate) 또는 방 비밀번호 변경 시 해당 날짜의 깨끗한 데이터 로드
  useEffect(() => {
    try {
      const savedPub = localStorage.getItem(`family_public_${safeDate}`);
      setPublicDayData(savedPub ? { ...EMPTY_WORSHIP_RECORD, ...JSON.parse(savedPub) } : { ...EMPTY_WORSHIP_RECORD });
    } catch (_) {
      setPublicDayData({ ...EMPTY_WORSHIP_RECORD });
    }

    if (familyRoomPw) {
      try {
        const savedPriv = localStorage.getItem(`family_private_${familyRoomPw}_${safeDate}`);
        if (savedPriv) {
          setPrivateDayData({ ...EMPTY_WORSHIP_RECORD, ...JSON.parse(savedPriv) });
        } else if (familyRoomData?.byDate?.[safeDate]) {
          setPrivateDayData({ ...EMPTY_WORSHIP_RECORD, ...familyRoomData.byDate[safeDate] });
        } else {
          setPrivateDayData({ ...EMPTY_WORSHIP_RECORD });
        }
      } catch (_) {
        setPrivateDayData({ ...EMPTY_WORSHIP_RECORD });
      }
    }
  }, [safeDate, familyRoomPw, familyRoomData]);

  // ★ 날짜 변경 감지 시 이전 날짜 미보관 기록을 자동으로 'familyHistory'에 아카이빙!
  useEffect(() => {
    if (activeScreen !== 'familyPublic' && activeScreen !== 'familyPrivate') return;
    const isPrivMode = activeScreen === 'familyPrivate';
    const trackerKey = isPrivMode
      ? `family_last_date_priv_${familyRoomPw || 'default'}`
      : 'family_last_date_public';

    const prevDate = localStorage.getItem(trackerKey);
    if (prevDate && prevDate !== safeDate) {
      try {
        const prevRaw = isPrivMode
          ? localStorage.getItem(`family_private_${familyRoomPw}_${prevDate}`)
          : localStorage.getItem(`family_public_${prevDate}`);

        if (prevRaw) {
          const prevObj = JSON.parse(prevRaw);
          if (hasAnyWorshipContent(prevObj)) {
            const existingHistory = JSON.parse(localStorage.getItem('familyHistory') || '[]');
            const roomTag = isPrivMode ? '우리 가족 예배실' : '공개 가정예배';
            const alreadySaved = existingHistory.some(
              (h) => h.date === prevDate && (h.roomType || '공개 가정예배') === roomTag
            );

            if (!alreadySaved) {
              const formatArr = (arr) =>
                getArr(arr)
                  .map((x) => (typeof x === 'object' ? x.text : String(x)))
                  .filter(Boolean);

              const archivedRecord = {
                id: `auto_fam_${Date.now()}`,
                date: prevDate,
                roomType: roomTag,
                autoArchived: true,
                data: {
                  worshipTitle: prevObj.worshipTitle || '',
                  hymn: prevObj.hymn || '',
                  scriptureRef: prevObj.scriptureRef || '',
                  attendees: prevObj.attendees || '가족 일동',
                  wordMeditation: prevObj.wordMeditation || '',
                  thanks: formatArr(prevObj.thanks),
                  prayers: formatArr(prevObj.prayers),
                  goodDeeds: formatArr(prevObj.goodDeeds)
                }
              };

              localStorage.setItem('familyHistory', JSON.stringify([archivedRecord, ...existingHistory]));
              showToast(`이전 예배(${prevDate}) 기록이 이력으로 자동 보관되고 새 화면이 열렸습니다.`);
            }
          }
        }
      } catch (_) {}
    }

    localStorage.setItem(trackerKey, safeDate);
  }, [activeScreen, safeDate, familyRoomPw, getArr, showToast]);

  const savePublicDayData = useCallback(
    (updater) => {
      setPublicDayData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        try {
          localStorage.setItem(`family_public_${safeDate}`, JSON.stringify(next));
        } catch (_) {}
        if (setFamilyPublicData) setFamilyPublicData(next);
        return next;
      });
    },
    [safeDate, setFamilyPublicData]
  );

  const savePrivateDayData = useCallback(
    (updater) => {
      setPrivateDayData((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (familyRoomPw) {
          try {
            localStorage.setItem(`family_private_${familyRoomPw}_${safeDate}`, JSON.stringify(next));
          } catch (_) {}
        }
        if (handleUpdateFamily) {
          handleUpdateFamily((oldRoom) => ({
            ...(oldRoom || {}),
            byDate: {
              ...((oldRoom && oldRoom.byDate) || {}),
              [safeDate]: next
            }
          }));
        }
        return next;
      });
    },
    [familyRoomPw, safeDate, handleUpdateFamily]
  );
// ==================== PART 1 끝 (아래에 PART 2 이어붙이기) ====================
// ==================== PART 2 시작 ====================

  // 글로벌 4색 조화 토큰 (웜 앰버/테라코타 · 세이지 에메랄드 · 코랄 로즈 · 플럼 바이올렛)
  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#FAF8F5]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F5F2EC]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E6DFD3]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#1C1917]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#57534E]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#2C3342] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#D97706]'
    : 'bg-[#FAF8F5] border-[#DFD7C8] text-[#1C1917] placeholder:text-[#78716C] focus:border-[#D97706]';

  const amberBadge = isDark ? 'bg-[#D97706]/20 text-[#FCD34D]' : 'bg-[#D97706]/12 text-[#B45309]';
  const emeraldBadge = isDark ? 'bg-[#0D9488]/20 text-[#5EEAD4]' : 'bg-[#0D9488]/12 text-[#0F766E]';
  const roseBadge = isDark ? 'bg-[#E11D48]/20 text-[#FDA4AF]' : 'bg-[#E11D48]/10 text-[#BE123C]';
  const violetBadge = isDark ? 'bg-[#7C3AED]/20 text-[#C4B5FD]' : 'bg-[#7C3AED]/10 text-[#6D28D9]';

  const iOSDarkFixStyle = (
    <style>{`
      .family-root input,
      .family-root textarea,
      .family-root select {
        color: ${isDark ? '#F8FAFC' : '#1C1917'} !important;
        -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#1C1917'} !important;
        caret-color: #D97706;
      }
      .family-root input::placeholder,
      .family-root textarea::placeholder {
        color: ${isDark ? '#94A3B8' : '#78716C'} !important;
        -webkit-text-fill-color: ${isDark ? '#94A3B8' : '#78716C'} !important;
      }
    `}</style>
  );

  // 성경 구절 스페이스바 자동완성 핸들러
  const handleWordKeyDown = (e, currentText, onUpdateText) => {
    if (e.key === ' ' || e.key === 'Enter') {
      const cursorIdx = e.target.selectionStart ?? currentText.length;
      const textBefore = currentText.substring(0, cursorIdx);
      const match = textBefore.match(/([가-힣0-9]+)\s?(\d+)(?:장|:)\s?(\d+)(?:절)?(?:\s?(?:~|-)\s?(\d+)(?:절)?)?$/);

      if (match) {
        const lookedUp = lookupFamilyVerses(match[0], krv4TxtDb, bibles);
        if (lookedUp.parsed && lookedUp.verses.length > 0) {
          e.preventDefault();
          const versesBlock = lookedUp.verses.map((v) => `${v.vNum}절. ${v.text}`).join('\n');
          const inserted = `\n[${lookedUp.parsed.displayLabel}]\n${versesBlock}\n`;
          const textAfter = currentText.substring(cursorIdx);
          const replacedBefore = textBefore.substring(0, textBefore.length - match[0].length);
          onUpdateText(replacedBefore + inserted + '\n' + textAfter);
          showToast(`[${lookedUp.parsed.displayLabel}] 개역개정 4판 본문이 자동 입력되었습니다.`);
        }
      }
    }
  };

  // 감사 연동: 나의 감사일기
  const handleSendThanksToDiary = (text) => {
    if (!text || !text.trim()) return showToast('전송할 감사 내용이 없습니다.');
    try {
      const qtDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
      const todayRec = qtDaily[safeDate] || {};
      const prevThanks = todayRec.thanksText || '';
      const updatedThanks = prevThanks ? `${prevThanks}\n- [가정예배 감사] ${text.trim()}` : `1. [가정예배 감사] ${text.trim()}`;

      const nextDaily = {
        ...qtDaily,
        [safeDate]: {
          ...todayRec,
          thanksText: updatedThanks,
          checks: { ...(todayRec.checks || {}), 감사: true }
        }
      };
      localStorage.setItem('qt_daily', JSON.stringify(nextDaily));
      if (updateDay) updateDay({ thanksText: updatedThanks, checks: { ...(currDay?.checks || {}), 감사: true } });
      window.dispatchEvent(new Event('storage'));
      showToast('나의 감사일기로 등록되었습니다.');
    } catch (_) {
      showToast('감사일기 연동 중 오류가 발생했습니다.');
    }
  };

  // 감사 연동: 목장 나눔 (Cell.js 실시간 수신 파이프라인 포함)
  const handleSendThanksToCell = (text) => {
    if (!text || !text.trim()) return showToast('전송할 감사 내용이 없습니다.');
    try {
      const sharedThanks = JSON.parse(localStorage.getItem('cell_shared_thanks') || '[]');
      sharedThanks.push({
        id: Date.now(),
        date: safeDate,
        writer: authUser?.name || '가족 식구',
        source: '가정예배 감사',
        text: `[가정예배 감사] ${text.trim()}`
      });
      localStorage.setItem('cell_shared_thanks', JSON.stringify(sharedThanks));

      const cellData = JSON.parse(localStorage.getItem('global_cell_data') || '{}');
      const curSubs = Array.isArray(cellData.submissions) ? [...cellData.submissions] : [];
      curSubs.unshift({
        id: Date.now() + 1,
        name: authUser?.name || '가족 식구',
        thanksShare: `[가정예배 감사] ${text.trim()}`,
        date: safeDate
      });
      const nextCellData = { ...cellData, submissions: curSubs };
      localStorage.setItem('global_cell_data', JSON.stringify(nextCellData));

      if (supabase && authUser?.group) {
        supabase.from('cell_groups').upsert([{ group_name: authUser.group, data: nextCellData }]).then();
      }
      window.dispatchEvent(new Event('storage'));
      showToast('목장 나눔 감사 피드로 전송되었습니다.');
    } catch (_) {
      showToast('목장 전송 중 오류가 발생했습니다.');
    }
  };

  // 기도 연동: 나의 기도함
  const handleSendPrayerToBox = (text) => {
    if (!text || !text.trim()) return showToast('전송할 기도제목이 없습니다.');
    try {
      const prayers = JSON.parse(localStorage.getItem('prayer_items') || '[]');
      const newPrayer = {
        id: `prayer_family_${Date.now()}`,
        title: '[가정예배 기도]',
        content: text.trim(),
        date: safeDate,
        status: 'praying'
      };
      localStorage.setItem('prayer_items', JSON.stringify([newPrayer, ...prayers]));

      const gPrayers = JSON.parse(localStorage.getItem('globalPrayers') || '[]');
      gPrayers.unshift({ id: Date.now(), text: `[가정예배] ${text.trim()}`, status: 'praying', date: safeDate });
      localStorage.setItem('globalPrayers', JSON.stringify(gPrayers));

      if (updateDay) updateDay({ checks: { ...(currDay?.checks || {}), 기도하기: true } });
      window.dispatchEvent(new Event('storage'));
      showToast('나의 기도함에 저장되었습니다.');
    } catch (_) {
      showToast('기도함 저장 중 오류가 발생했습니다.');
    }
  };

  // 기도 연동: 목장 중보기도
  const handleSendPrayerToCell = (text) => {
    if (!text || !text.trim()) return showToast('전송할 기도제목이 없습니다.');
    try {
      const cellData = JSON.parse(localStorage.getItem('global_cell_data') || '{}');
      const curPrayers = Array.isArray(cellData.groupPrayers) ? [...cellData.groupPrayers] : [];
      curPrayers.unshift({
        id: `gp_fam_${Date.now()}`,
        name: authUser?.name || '가족 식구',
        text: `[가정예배] ${text.trim()}`,
        date: safeDate,
        status: 'praying'
      });
      const nextCellData = { ...cellData, groupPrayers: curPrayers };
      localStorage.setItem('global_cell_data', JSON.stringify(nextCellData));
      if (supabase && authUser?.group) {
        supabase.from('cell_groups').upsert([{ group_name: authUser.group, data: nextCellData }]).then();
      }
      window.dispatchEvent(new Event('storage'));
      showToast('목장 모임 기도 나눔 보드로 전송되었습니다.');
    } catch (_) {
      showToast('목장 전송 중 오류가 발생했습니다.');
    }
  };

  // 실천 트래커 연동
  const handleExportToApplyTracker = (text) => {
    if (!text || !text.trim()) return;
    try {
      const items = JSON.parse(localStorage.getItem('apply_tracker_items') || '[]');
      const newItem = {
        id: Date.now(),
        date: safeDate,
        text: `[가정예배 순종 결단] ${text.trim()}`,
        category: '언약가정',
        source: 'family_worship',
        completed: false
      };
      localStorage.setItem('apply_tracker_items', JSON.stringify([newItem, ...items]));
      window.dispatchEvent(new Event('storage'));
      showToast('삶의 실천 트래커에 등록되었습니다.');
    } catch (_) {
      showToast('실천 과제 등록 중 오류가 발생했습니다.');
    }
  };

  // 현재 활성 화면 데이터
  const isPriv = activeScreen === 'familyPrivate';
  const safeData = isPriv ? privateDayData : publicDayData;
  const updateData = isPriv ? savePrivateDayData : savePublicDayData;

  // 입력된 본문 구절 실시간 파싱
  const activeScriptureLookup = useMemo(() => {
    if (!safeData.scriptureRef || !safeData.scriptureRef.trim()) return { parsed: null, verses: [] };
    return lookupFamilyVerses(safeData.scriptureRef, krv4TxtDb, bibles);
  }, [safeData.scriptureRef, krv4TxtDb, bibles]);

  const finderLookupResult = useMemo(() => {
    if (!finderRefInput.trim()) return { parsed: null, verses: [] };
    return lookupFamilyVerses(finderRefInput, krv4TxtDb, bibles);
  }, [finderRefInput, krv4TxtDb, bibles]);

  if (!SubPageHeader) {
    return <div className="p-4 font-bold text-rose-500 text-sm">Header Loading Error</div>;
  }

  switch (activeScreen) {
    case 'familySelect':
      return (
        <div
          style={{ colorScheme: isDark ? 'dark' : 'light' }}
          className={`family-root flex-1 flex flex-col h-full ${pageBg} ${textMain} relative font-sans select-none overflow-hidden text-left`}
        >
          {iOSDarkFixStyle}
          <div className={`relative z-10 border-b ${borderClass}`}>
            <SubPageHeader
              title="가정 예배 선택"
              onBack={() => setActiveScreen('fiveSetMenu')}
              t={t}
              toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            />
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-lg">
              <button
                type="button"
                onClick={() => setActiveScreen('familyPublic')}
                className={`${surfaceBg} border ${borderClass} p-5 rounded-2xl cursor-pointer hover:border-[#D97706] transition-colors flex flex-col items-center text-center space-y-2.5`}
              >
                <div className={`w-12 h-12 rounded-2xl ${amberBadge} flex items-center justify-center`}>
                  <ChurchSketchIcon name="family" className="w-6 h-6" isDarkMode={isDark} />
                </div>
                <h3 className="text-[15.5px] font-bold">공개 가정예배</h3>
                <p className={`text-[12.5px] ${textSub} leading-relaxed break-keep`}>
                  날짜별 캘린더 연동 및 온 가족이 함께 열고 기록하는 공간
                </p>
                <span className={`px-3 py-1 rounded-lg text-[12px] font-bold ${amberBadge}`}>
                  바로 입장
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveScreen('familyPrivateLogin')}
                className={`${surfaceBg} border ${borderClass} p-5 rounded-2xl cursor-pointer hover:border-[#0D9488] transition-colors flex flex-col items-center text-center space-y-2.5`}
              >
                <div className={`w-12 h-12 rounded-2xl ${emeraldBadge} flex items-center justify-center`}>
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-[15.5px] font-bold">우리 가족 예배실</h3>
                <p className={`text-[12.5px] ${textSub} leading-relaxed break-keep`}>
                  가족 전용 비밀번호로 보호되고 날짜별로 기록되는 공간
                </p>
                <span className={`px-3 py-1 rounded-lg text-[12px] font-bold ${emeraldBadge}`}>
                  비밀번호 입력
                </span>
              </button>
            </div>
          </div>
        </div>
      );

    case 'familyPrivateLogin':
      return (
        <div
          style={{ colorScheme: isDark ? 'dark' : 'light' }}
          className={`family-root flex-1 flex flex-col h-full ${pageBg} ${textMain} relative font-sans select-none overflow-hidden text-left`}
        >
          {iOSDarkFixStyle}
          <div className={`relative z-10 border-b ${borderClass}`}>
            <SubPageHeader
              title="우리 가족 예배실 입장"
              onBack={() => setActiveScreen('familySelect')}
              t={t}
              toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            />
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <div className={`${surfaceBg} border ${borderClass} p-6 rounded-2xl w-full max-w-xs flex flex-col gap-4`}>
              <div className={`w-12 h-12 mx-auto rounded-2xl ${emeraldBadge} flex items-center justify-center`}>
                <Lock className="w-5 h-5" />
              </div>
              <div className="text-center space-y-1">
                <h2 className="text-[15.5px] font-bold">가족 비밀번호 입력</h2>
                <p className={`text-[12px] ${textSub}`}>우리 가족만의 예배방 비밀번호를 입력하세요.</p>
              </div>
              <input
                type="password"
                placeholder="비밀번호"
                value={familyRoomPw || ''}
                onChange={(e) => setFamilyRoomPw && setFamilyRoomPw(e.target.value)}
                className={`w-full h-11 px-3 rounded-xl text-[14px] font-bold text-center tracking-widest outline-none border select-text ${inputClass}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (familyRoomPw) setActiveScreen('familyPrivate');
                    else showToast('비밀번호를 입력해주세요.');
                  }
                }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  if (familyRoomPw) setActiveScreen('familyPrivate');
                  else showToast('비밀번호를 입력해주세요.');
                }}
                className="w-full py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-[13.5px] cursor-pointer transition-colors"
              >
                예배실 입장
              </button>
            </div>
          </div>
        </div>
      );

    case 'familyPublic':
    case 'familyPrivate': {
      const safeFamVerse = formatFamVerse || { text: '말씀을 불러오는 중입니다...', ref: '' };
      const displayedScriptureRef = safeData.scriptureRef?.trim() || safeFamVerse.ref;
      const displayedScriptureBody =
        activeScriptureLookup.verses.length > 0
          ? activeScriptureLookup.verses.map((v) => `${v.vNum}. ${v.text}`).join(' ')
          : safeFamVerse.text;

      const thanksList = getArr(safeData.thanks);
      const prayerList = getArr(safeData.prayers);
      const deedList = getArr(safeData.goodDeeds);

      const addItem = (key, text = '') => {
        updateData((p) => ({
          ...p,
          [key]: [{ id: Date.now(), text, date: safeDate }, ...getArr(p[key])]
        }));
      };

      const updateItemText = (key, id, val) => {
        updateData((p) => ({
          ...p,
          [key]: getArr(p[key]).map((item) => (typeof item === 'object' && item.id === id ? { ...item, text: val } : item))
        }));
      };

      const removeItem = (key, id) => {
        updateData((p) => ({
          ...p,
          [key]: getArr(p[key]).filter((item) => (typeof item === 'object' ? item.id !== id : true))
        }));
      };

      const archiveRecordToHistory = (clearCurrentAfter = false) => {
        if (!hasAnyWorshipContent(safeData)) {
          if (clearCurrentAfter) {
            updateData({ ...EMPTY_WORSHIP_RECORD });
            showToast('화면이 초기화되었습니다.');
          } else {
            showToast('기록된 예배 내용이 없습니다.');
          }
          return;
        }

        const roomTag = isPriv ? '우리 가족 예배실' : '공개 가정예배';
        const newRecord = {
          id: Date.now(),
          date: safeDate,
          roomType: roomTag,
          data: {
            worshipTitle: safeData.worshipTitle || '',
            hymn: safeData.hymn || '',
            scriptureRef: displayedScriptureRef || '',
            attendees: safeData.attendees || '가족 일동',
            wordMeditation: safeData.wordMeditation || '',
            thanks: thanksList.map((th) => (typeof th === 'object' ? th.text : String(th))).filter(Boolean),
            prayers: prayerList.map((pr) => (typeof pr === 'object' ? pr.text : String(pr))).filter(Boolean),
            goodDeeds: deedList.map((gd) => (typeof gd === 'object' ? gd.text : String(gd))).filter(Boolean)
          }
        };

        const existingHistory = JSON.parse(localStorage.getItem('familyHistory') || '[]');
        const filteredHistory = getArr(existingHistory).filter(
          (h) => !(h.date === safeDate && (h.roomType || '공개 가정예배') === roomTag)
        );
        localStorage.setItem('familyHistory', JSON.stringify([newRecord, ...filteredHistory]));

        if (clearCurrentAfter) {
          updateData({ ...EMPTY_WORSHIP_RECORD });
          showToast('작성 내역을 이력에 보관하고 깨끗한 새 화면을 열었습니다.');
        } else {
          if (updateDay) {
            updateDay({ checks: { ...(currDay?.checks || {}), 가정예배: true } });
          }
          if (logUserAction && authUser?.name) {
            logUserAction(authUser.name, '가정예배', 'write', `[가정예배 완료] ${safeData.worshipTitle || safeDate}`);
          }
          showToast('오늘의 가정예배가 이력에 저장되었습니다.');
        }
      };

      const handleOpenHistorySafely = () => {
        try {
          const rawHistory = JSON.parse(localStorage.getItem('familyHistory') || '[]');
          const sanitized = getArr(rawHistory).map((rec) => {
            const dataObj = rec?.data || {};
            const formatArray = (arr) => {
              if (Array.isArray(arr)) return arr.map((item) => (typeof item === 'object' ? item.text || '' : String(item))).filter(Boolean);
              if (typeof arr === 'string' && arr.trim()) return [arr.trim()];
              return [];
            };
            return {
              id: rec.id || Date.now(),
              date: rec.date || '날짜 미상',
              roomType: rec.roomType || '가정예배',
              data: {
                worshipTitle: dataObj.worshipTitle || '',
                hymn: dataObj.hymn || '',
                scriptureRef: dataObj.scriptureRef || '',
                attendees: dataObj.attendees || '미입력',
                wordMeditation: dataObj.wordMeditation || '기록 없음',
                thanks: formatArray(dataObj.thanks),
                prayers: formatArray(dataObj.prayers),
                goodDeeds: formatArray(dataObj.goodDeeds)
              }
            };
          });
          if (openModal) openModal('familyHistory', sanitized);
        } catch (_) {
          showToast('이력을 불러오는 중 오류가 발생했습니다.');
        }
      };

      const handleCopyFamilyWorshipSummary = () => {
        let txt = `[가정예배 기록 · ${safeDate}]\n`;
        if (safeData.worshipTitle) txt += `제목: ${safeData.worshipTitle}\n`;
        if (displayedScriptureRef) txt += `본문: ${displayedScriptureRef}\n`;
        if (safeData.hymn) txt += `찬송: ${safeData.hymn}\n`;
        if (safeData.attendees) txt += `참석: ${safeData.attendees}\n`;
        if (safeData.wordMeditation) txt += `\n[말씀 묵상]\n${safeData.wordMeditation}\n`;
        if (thanksList.length > 0) {
          txt += `\n[가족 감사]\n${thanksList.map((th, i) => `${i + 1}. ${typeof th === 'object' ? th.text : th}`).join('\n')}\n`;
        }
        if (prayerList.length > 0) {
          txt += `\n[가족 기도]\n${prayerList.map((pr, i) => `${i + 1}. ${typeof pr === 'object' ? pr.text : pr}`).join('\n')}\n`;
        }
        navigator.clipboard?.writeText?.(txt);
        showToast('가정예배 요약이 클립보드에 복사되었습니다.');
      };

      const LITURGY_STEPS = [
        {
          step: 1,
          title: '시작 기도 & 예배로의 부름',
          role: familyRoles.leader,
          script: `“하나님 아버지, 오늘 우리 가족이 한자리에 모여 예배하게 하심을 감사합니다. 이 시간 우리 가정의 주인이 되어 주시고, 말씀으로 우리를 인도해 주옵소서. 예수님의 이름으로 기도합니다. 아멘.”`
        },
        {
          step: 2,
          title: '찬송 (찬송가 또는 복음성가)',
          role: '온 가족 합창',
          script: safeData.hymn
            ? `오늘의 찬송: [${safeData.hymn}]\n\n온 가족이 함께 기쁨으로 찬양합니다.`
            : `“온 가족이 함께 기쁨으로 찬양합니다. (추천: 찬송가 559장 ‘사철에 봄바람 불어잇고’, 또는 가족 애창 찬양)”`
        },
        {
          step: 3,
          title: '신앙고백 (사도신경)',
          role: '온 가족 합독',
          script: APOSTLES_CREED
        },
        {
          step: 4,
          title: '성경 봉독 (말씀 읽기)',
          role: familyRoles.reader,
          script: `${displayedScriptureRef}\n\n“${displayedScriptureBody}”`
        },
        {
          step: 5,
          title: '말씀 묵상 나눔',
          role: '가족 모두',
          script: safeData.wordMeditation || '오늘 말씀을 통해 하나님께서 우리 가정과 내게 주신 교훈을 각자 한마디씩 나눕니다.'
        },
        {
          step: 6,
          title: '가족 감사 & 중보기도',
          role: familyRoles.prayer,
          script:
            thanksList.length > 0 || prayerList.length > 0
              ? `[오늘 나눈 감사]\n${thanksList.map((th, i) => `${i + 1}. ${typeof th === 'object' ? th.text : th}`).join('\n')}\n\n[함께 기도할 제목]\n${prayerList.map((pr, i) => `${i + 1}. ${typeof pr === 'object' ? pr.text : pr}`).join('\n')}`
              : '서로 손을 잡고 오늘 하루 감사했던 일과 기도제목을 나누며 함께 기도합니다.'
        },
        {
          step: 7,
          title: '자녀 축복기도 & 주기도문',
          role: familyRoles.blessing,
          script: `“여호와는 우리 가정에 복을 주시고 우리를 지키시기를 원하며, 여호와는 그의 얼굴을 우리에게 비추사 은혜 베푸시기를 원하며, 평강 주시기를 원하노라 (민 6:24-26).”\n\n[주기도문 합독]\n${LORDS_PRAYER}`
        }
      ];

      return (
        <div
          style={{ colorScheme: isDark ? 'dark' : 'light' }}
          className={`family-root flex-1 flex flex-col h-full ${pageBg} ${textMain} relative font-sans select-none overflow-hidden text-left`}
        >
          {iOSDarkFixStyle}

          {actionToast && (
            <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[999999] bg-[#1C1917] text-white text-[12.5px] font-bold px-4 py-2 rounded-xl shadow-lg flex items-center gap-1.5 whitespace-nowrap">
              <Check className="w-4 h-4 text-[#34D399]" />
              <span>{actionToast}</span>
            </div>
          )}

          {/* 1. 상단 고정 헤더 */}
          <header className={`shrink-0 px-3 sm:px-5 py-2 border-b ${borderClass} ${surfaceBg} z-20 space-y-2`}>
            <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setActiveScreen('familySelect')}
                  className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 ${textMain}`}
                  aria-label="뒤로"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <ChurchSketchIcon name="family" className="w-5 h-5 shrink-0 hidden sm:block" isDarkMode={isDark} />
                <h1 className="text-[15px] font-bold tracking-tight truncate">
                  {isPriv ? '우리 가족 예배실' : '가정예배 나눔'}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className={`relative h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} flex items-center gap-1.5 cursor-pointer`}>
                  <Calendar className="w-3.5 h-3.5 text-[#D97706]" />
                  <input
                    type="date"
                    value={safeDate}
                    onChange={(e) => setDate && setDate(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                  />
                  <span className="text-[12px] font-mono font-bold">{safeDate}</span>
                </div>

                <button
                  type="button"
                  onClick={handleOpenHistorySafely}
                  className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} text-[12px] font-bold cursor-pointer`}
                >
                  이력
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('현재 화면 내용을 이력에 보관하고 깨끗한 새 화면으로 비우시겠습니까?')) {
                      archiveRecordToHistory(true);
                    }
                  }}
                  className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} ${textSub} hover:text-[#D97706] text-[12px] font-bold flex items-center gap-1 cursor-pointer`}
                  title="이력 보관 후 새 화면 열기"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">새 화면</span>
                </button>
              </div>
            </div>

            {/* 딥링크 바 + 모드 토글 */}
            <div className="max-w-[1120px] mx-auto flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                {[
                  { id: 'qt', label: 'QT' },
                  { id: 'sermon', label: '설교' },
                  { id: 'applyTracker', label: '실천' },
                  { id: 'prayer', label: '기도' },
                  { id: 'diary', label: '일기' },
                  { id: 'cell', label: '목장' }
                ].map((nav) => (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveScreen && setActiveScreen(nav.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#D97706] cursor-pointer shrink-0`}
                  >
                    {nav.label}
                  </button>
                ))}
              </div>

              <div className={`flex p-0.5 rounded-lg ${subBg} border ${borderClass} shrink-0 text-[11.5px] font-bold`}>
                <button
                  type="button"
                  onClick={() => setFamilyMode('form')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    familyMode === 'form' ? 'bg-[#D97706] text-white shadow-2xs' : textSub
                  }`}
                >
                  예배 기록
                </button>
                <button
                  type="button"
                  onClick={() => setFamilyMode('liturgy')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    familyMode === 'liturgy' ? 'bg-[#7C3AED] text-white shadow-2xs' : textSub
                  }`}
                >
                  7단계 인도
                </button>
              </div>
            </div>
          </header>

          {/* 2. 메인 스크롤 뷰포트 */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] hide-scrollbar">
            {familyMode === 'liturgy' ? (
              /* MODE A: 7단계 실전 예배 인도 모드 (플럼 바이올렛 & 웜 앰버 강조) */
              <div className="max-w-[720px] mx-auto space-y-3">
                <div className={`${surfaceBg} border ${borderClass} p-4 rounded-xl flex items-center justify-between gap-2`}>
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[#7C3AED] block">
                      STEP {liturgyStep} / 7
                    </span>
                    <h2 className="text-[16px] font-bold mt-0.5">{LITURGY_STEPS[liturgyStep - 1].title}</h2>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg font-bold text-[12px] shrink-0 ${violetBadge}`}>
                    담당: {LITURGY_STEPS[liturgyStep - 1].role}
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {LITURGY_STEPS.map((s) => (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setLiturgyStep(s.step)}
                      className={`py-1.5 rounded-lg text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                        liturgyStep === s.step
                          ? 'bg-[#7C3AED] text-white'
                          : s.step < liturgyStep
                          ? emeraldBadge
                          : `${subBg} ${textSub}`
                      }`}
                    >
                      {s.step}
                    </button>
                  ))}
                </div>

                <section className={`${surfaceBg} border ${borderClass} p-4 sm:p-5 rounded-xl space-y-4`}>
                  <div className={`flex items-center justify-between pb-2.5 border-b ${borderClass} text-[12px] ${textSub}`}>
                    <span className="flex items-center gap-1.5 font-bold">
                      <Volume2 className="w-4 h-4 text-[#D97706]" /> 인도자 안내 및 가족 합독
                    </span>
                    <span className="font-mono font-bold text-[#7C3AED]">{liturgyStep} / 7</span>
                  </div>

                  <div className={`p-4 rounded-xl ${subBg} border ${borderClass}`}>
                    <p className="text-[14.5px] leading-[1.95] whitespace-pre-wrap font-medium break-keep">
                      {LITURGY_STEPS[liturgyStep - 1].script}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      disabled={liturgyStep === 1}
                      onClick={() => setLiturgyStep((p) => Math.max(1, p - 1))}
                      className={`px-3.5 py-2 rounded-xl text-[12.5px] font-bold border ${borderClass} ${subBg} disabled:opacity-35 flex items-center gap-1 cursor-pointer`}
                    >
                      <ChevronLeft className="w-4 h-4" /> 이전
                    </button>

                    {liturgyStep < 7 ? (
                      <button
                        type="button"
                        onClick={() => setLiturgyStep((p) => Math.min(7, p + 1))}
                        className="px-5 py-2 rounded-xl text-[12.5px] font-bold bg-[#7C3AED] text-white flex items-center gap-1 cursor-pointer"
                      >
                        다음 순서 <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => archiveRecordToHistory(false)}
                        className="px-5 py-2 rounded-xl text-[12.5px] font-bold bg-[#0D9488] text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" /> 예배 완료 및 이력 저장
                      </button>
                    )}
                  </div>
                </section>
              </div>
            ) : (
              /* MODE B: 가정예배 구조화 기록 모드 (4색 컬러 분리) */
              <div className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                {/* 좌측 6컬럼: 예배 순서 정보(제목/찬송/성경찾기) -> 말씀 본문 카드 -> 말씀 묵상 */}
                <div className="lg:col-span-6 space-y-3 min-w-0">
                  {/* 1. 가정예배 기본 순서 & 성경 찾기 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-[#D97706] flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4" />
                        <span>가정예배 순서 · 본문 설정</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setFinderRefInput(safeData.scriptureRef || '');
                          setFinderTab('ref');
                          setIsBibleFinderOpen(true);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${amberBadge}`}
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>성경 찾기</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={safeData.worshipTitle || ''}
                        onChange={(e) => updateData((p) => ({ ...p, worshipTitle: e.target.value }))}
                        placeholder="예배 제목 (예: 말씀으로 세우는 가정)"
                        className={`h-9 px-3 rounded-lg text-[13px] font-bold outline-none border select-text ${inputClass}`}
                      />
                      <div className="relative flex items-center">
                        <Music className={`w-3.5 h-3.5 ${textSub} absolute left-3 pointer-events-none`} />
                        <input
                          type="text"
                          value={safeData.hymn || ''}
                          onChange={(e) => updateData((p) => ({ ...p, hymn: e.target.value }))}
                          placeholder="오늘의 찬송 (예: 찬송가 559장)"
                          className={`w-full h-9 pl-8 pr-3 rounded-lg text-[13px] font-medium outline-none border select-text ${inputClass}`}
                        />
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={safeData.scriptureRef || ''}
                        onChange={(e) => updateData((p) => ({ ...p, scriptureRef: e.target.value }))}
                        placeholder="성경 본문 구절 입력 (예: 신 6:4-9, 시 128:1-6)"
                        className={`flex-1 h-9 px-3 rounded-lg text-[13px] font-bold outline-none border select-text ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFinderRefInput(safeData.scriptureRef || '신 6:4-9');
                          setFinderTab('ref');
                          setIsBibleFinderOpen(true);
                        }}
                        className={`px-3 h-9 rounded-lg text-[12px] font-bold cursor-pointer shrink-0 ${emeraldBadge}`}
                      >
                        본문 펼치기
                      </button>
                    </div>

                    {/* 추천 본문 빠른 칩 */}
                    <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar pt-0.5">
                      <span className={`text-[10.5px] font-bold ${textSub} shrink-0 mr-1`}>추천 본문:</span>
                      {FAMILY_RECOMMENDED_PASSAGES.map((rec) => (
                        <button
                          key={rec.ref}
                          type="button"
                          onClick={() => updateData((p) => ({ ...p, scriptureRef: rec.ref }))}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer shrink-0 border ${borderClass} ${subBg} ${textSub} hover:text-[#D97706]`}
                        >
                          {rec.ref} ({rec.tag})
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 2. 오늘의 가정예배 본문 카드 (파싱된 구절 즉시 표시) */}
                  <section className={`${surfaceBg} border ${borderClass} p-4 rounded-xl space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-bold text-[#D97706]">
                        {safeData.scriptureRef?.trim() ? `선택한 예배 본문 (${displayedScriptureRef})` : '오늘의 가정예배 말씀'}
                      </span>
                      <span className={`text-[11px] font-mono ${textSub}`}>{displayedScriptureRef}</span>
                    </div>

                    {activeScriptureLookup.verses.length > 0 ? (
                      <div className={`p-3 rounded-xl ${subBg} space-y-1.5 max-h-48 overflow-y-auto hide-scrollbar`}>
                        {activeScriptureLookup.verses.map((v) => (
                          <div key={v.vNum} className="text-[13.5px] leading-relaxed">
                            {v.pericope && (
                              <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded mr-1.5 ${amberBadge}`}>
                                {v.pericope}
                              </span>
                            )}
                            <b className="text-[#D97706] mr-1.5">{v.vNum}</b>
                            <span>{v.text}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[14.5px] font-bold leading-relaxed break-keep">“{safeFamVerse.text}”</p>
                    )}
                  </section>

                  {/* 3. 참석자 및 역할 분담 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#7C3AED] shrink-0" />
                      <span className="text-[12.5px] font-bold shrink-0">예배 참석자</span>
                      <input
                        type="text"
                        value={safeData.attendees || ''}
                        onChange={(e) => updateData((p) => ({ ...p, attendees: e.target.value }))}
                        placeholder="예: 온 가족, 아빠, 엄마, 자녀"
                        className={`flex-1 h-9 px-3 rounded-lg text-[13px] font-medium outline-none border select-text ${inputClass}`}
                      />
                    </div>

                    <div className={`grid grid-cols-3 gap-1.5 pt-2 border-t ${borderClass}`}>
                      {[
                        { key: 'leader', label: '인도' },
                        { key: 'prayer', label: '기도' },
                        { key: 'reader', label: '봉독' }
                      ].map((r) => (
                        <div key={r.key} className="space-y-0.5">
                          <span className={`text-[10.5px] font-bold ${textSub} block`}>{r.label}</span>
                          <input
                            type="text"
                            value={familyRoles[r.key] || ''}
                            onChange={(e) => handleUpdateRole(r.key, e.target.value)}
                            className={`w-full h-8 px-2 rounded-lg text-[12px] font-bold border outline-none select-text ${inputClass}`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 4. 말씀 묵상 나눔 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-bold flex items-center gap-1.5 text-[#0D9488]">
                        <ChurchSketchIcon name="bible" className="w-4 h-4" isDarkMode={isDark} />
                        <span>말씀 묵상 나눔</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          let pulledQt = '';
                          try {
                            const qtDaily = JSON.parse(localStorage.getItem('qt_daily') || '{}');
                            const todayRec = qtDaily[safeDate] || {};
                            pulledQt = todayRec.qtMeditation || todayRec.qtGraceLine || todayRec.qtApplication || '';
                          } catch (_) {}
                          updateData((p) => ({
                            ...p,
                            wordMeditation: pulledQt || '오늘 하루도 주님의 말씀을 기준 삼아 가정 안에서 서로 사랑으로 품겠습니다.'
                          }));
                          showToast('오늘의 QT 묵상이 채워졌습니다.');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer shrink-0 ${emeraldBadge}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" /> QT 불러오기
                      </button>
                    </div>

                    <textarea
                      value={safeData.wordMeditation || ''}
                      onChange={(e) => updateData((p) => ({ ...p, wordMeditation: e.target.value }))}
                      onKeyDown={(e) =>
                        handleWordKeyDown(e, safeData.wordMeditation || '', (txt) => updateData((p) => ({ ...p, wordMeditation: txt })))
                      }
                      placeholder="말씀을 읽고 가족과 나눈 은혜를 기록하세요. ('요3:16' 입력 후 스페이스바를 누르면 본문 자동 입력)"
                      rows={4}
                      className={`w-full p-3 rounded-xl text-[13.5px] leading-relaxed resize-none outline-none border select-text ${inputClass}`}
                    />

                    {safeData.wordMeditation && safeData.wordMeditation.trim() && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleExportToApplyTracker(safeData.wordMeditation)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${emeraldBadge}`}
                        >
                          삶의 실천 트래커로 이관
                        </button>
                      </div>
                    )}
                  </section>
                </div>

                {/* 우측 6컬럼: 가족 감사(에메랄드) -> 가족 기도(코랄 로즈) -> 칭찬(웜 앰버) -> 완료 */}
                <div className="lg:col-span-6 space-y-3 min-w-0">
                  {/* 가족 감사 나눔 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-bold text-[#0D9488] flex items-center gap-1.5">
                        <Heart className="w-4 h-4" />
                        <span>가족 감사 나눔 ({thanksList.length})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => addItem('thanks')}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${emeraldBadge}`}
                      >
                        <Plus className="w-3.5 h-3.5" /> 감사 추가
                      </button>
                    </div>

                    {thanksList.length === 0 ? (
                      <p className={`py-4 text-center text-[12.5px] ${textSub}`}>
                        오늘 가족과 하나님께 감사했던 일을 한 줄씩 나눠보세요.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {thanksList.map((th, idx) => {
                          const id = typeof th === 'object' ? th.id : idx;
                          const text = typeof th === 'object' ? th.text : String(th);
                          return (
                            <div key={id} className={`p-2.5 rounded-xl border ${borderClass} ${subBg} space-y-1.5`}>
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono font-bold text-[#0D9488] w-4 text-center">{idx + 1}</span>
                                <input
                                  type="text"
                                  value={text}
                                  onChange={(e) => updateItemText('thanks', id, e.target.value)}
                                  placeholder="오늘 감사했던 점..."
                                  className={`flex-1 h-9 px-3 rounded-lg text-[13px] outline-none border select-text ${inputClass}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeItem('thanks', id)}
                                  className={`p-1.5 ${textSub} hover:text-rose-500 cursor-pointer`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {text && text.trim() && (
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSendThanksToDiary(text)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${emeraldBadge}`}
                                  >
                                    감사일기로
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSendThanksToCell(text)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${amberBadge}`}
                                  >
                                    목장으로
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 가족 기도 제목 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-bold text-[#E11D48] flex items-center gap-1.5">
                        <ChurchSketchIcon name="prayer-hands" className="w-4 h-4" isDarkMode={isDark} />
                        <span>가족 기도 제목 ({prayerList.length})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => addItem('prayers')}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${roseBadge}`}
                      >
                        <Plus className="w-3.5 h-3.5" /> 기도 추가
                      </button>
                    </div>

                    {prayerList.length === 0 ? (
                      <p className={`py-4 text-center text-[12.5px] ${textSub}`}>
                        가족을 위한 중보기도 제목을 기록하세요.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {prayerList.map((pr, idx) => {
                          const id = typeof pr === 'object' ? pr.id : idx;
                          const text = typeof pr === 'object' ? pr.text : String(pr);
                          return (
                            <div key={id} className={`p-2.5 rounded-xl border ${borderClass} ${subBg} space-y-1.5`}>
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-mono font-bold text-[#E11D48] w-4 text-center">{idx + 1}</span>
                                <input
                                  type="text"
                                  value={text}
                                  onChange={(e) => updateItemText('prayers', id, e.target.value)}
                                  placeholder="함께 기도할 제목..."
                                  className={`flex-1 h-9 px-3 rounded-lg text-[13px] outline-none border select-text ${inputClass}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeItem('prayers', id)}
                                  className={`p-1.5 ${textSub} hover:text-rose-500 cursor-pointer`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {text && text.trim() && (
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSendPrayerToBox(text)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${roseBadge}`}
                                  >
                                    기도함으로
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSendPrayerToCell(text)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${amberBadge}`}
                                  >
                                    목장으로
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleExportToApplyTracker(text)}
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${emeraldBadge}`}
                                  >
                                    실천으로
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 서로 칭찬하고 축복하기 */}
                  <section className={`${surfaceBg} border ${borderClass} p-3.5 rounded-xl space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-bold text-[#D97706]">서로 칭찬하고 축복하기</span>
                      <button
                        type="button"
                        onClick={() => addItem('goodDeeds')}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${amberBadge}`}
                      >
                        <Plus className="w-3.5 h-3.5" /> 칭찬 추가
                      </button>
                    </div>

                    {deedList.length === 0 ? (
                      <p className={`py-3 text-center text-[12.5px] ${textSub}`}>
                        가족에게 전할 따뜻한 칭찬 한마디를 적어보세요.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {deedList.map((gd, idx) => {
                          const id = typeof gd === 'object' ? gd.id : idx;
                          const text = typeof gd === 'object' ? gd.text : String(gd);
                          return (
                            <div key={id} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={text}
                                onChange={(e) => updateItemText('goodDeeds', id, e.target.value)}
                                placeholder="누구에게 전하는 칭찬인가요?"
                                className={`flex-1 h-9 px-3 rounded-lg text-[13px] outline-none border select-text ${inputClass}`}
                              />
                              <button
                                type="button"
                                onClick={() => removeItem('goodDeeds', id)}
                                className={`p-1.5 ${textSub} hover:text-rose-500 cursor-pointer`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* 하단 액션 바: 카톡 요약 복사 + 예배 완료 저장 */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCopyFamilyWorshipSummary}
                      className={`px-4 py-3 rounded-xl border ${borderClass} ${surfaceBg} ${textMain} font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer shrink-0`}
                    >
                      <Copy className="w-4 h-4 text-[#D97706]" />
                      <span>요약 복사</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveRecordToHistory(false)}
                      className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] hover:opacity-95 text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Check className="w-4 h-4" />
                      <span>오늘의 가정예배 완료 및 이력 저장</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>

          {/* 3. 전용 성경 찾기 모달 (구절 주소 · 단어 검색 · 가정예배 추천 본문) */}
          {isBibleFinderOpen && (
            <div
              onClick={() => setIsBibleFinderOpen(false)}
              className="fixed inset-0 z-[999999] bg-black/65 flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} ${textMain} p-4 flex flex-col max-h-[85vh] overflow-hidden`}
              >
                <div className={`flex items-center justify-between pb-3 border-b ${borderClass}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-[16px] font-bold">가정예배 성경 찾기</span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${amberBadge}`}>개역개정 4판</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBibleFinderOpen(false)}
                    className={`p-1.5 rounded-lg ${subBg} cursor-pointer`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className={`grid grid-cols-2 p-0.5 rounded-xl ${subBg} border ${borderClass} my-3 text-[12px] font-bold`}>
                  <button
                    type="button"
                    onClick={() => setFinderTab('ref')}
                    className={`py-1.5 rounded-lg cursor-pointer ${finderTab === 'ref' ? 'bg-[#D97706] text-white' : textSub}`}
                  >
                    구절 주소로 찾기
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinderTab('keyword')}
                    className={`py-1.5 rounded-lg cursor-pointer ${finderTab === 'keyword' ? 'bg-[#0D9488] text-white' : textSub}`}
                  >
                    단어·주제로 검색
                  </button>
                </div>

                {finderTab === 'ref' ? (
                  <div className="space-y-3 overflow-y-auto hide-scrollbar flex-1">
                    <input
                      type="text"
                      value={finderRefInput}
                      onChange={(e) => setFinderRefInput(e.target.value)}
                      placeholder="예: 신 6:4-9, 시 128:1-6, 엡 6:1-4"
                      className={`w-full h-10 px-3.5 rounded-xl text-[14px] font-bold outline-none border select-text ${inputClass}`}
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {FAMILY_RECOMMENDED_PASSAGES.map((rec) => (
                        <button
                          key={rec.ref}
                          type="button"
                          onClick={() => setFinderRefInput(rec.ref)}
                          className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${amberBadge}`}
                        >
                          {rec.ref} · {rec.tag}
                        </button>
                      ))}
                    </div>

                    {finderLookupResult.parsed && finderLookupResult.verses.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className={`p-3 rounded-xl border ${borderClass} ${subBg} flex items-center justify-between gap-2`}>
                          <span className="text-[13px] font-bold text-[#D97706]">
                            {finderLookupResult.parsed.displayLabel} ({finderLookupResult.verses.length}절)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const formatted = finderLookupResult.verses.map((v) => `${v.vNum}절. ${v.text}`).join('\n');
                              updateData((p) => ({
                                ...p,
                                scriptureRef: finderLookupResult.parsed.displayLabel,
                                wordMeditation: p.wordMeditation
                                  ? `${p.wordMeditation}\n\n[${finderLookupResult.parsed.displayLabel}]\n${formatted}`
                                  : `[${finderLookupResult.parsed.displayLabel}]\n${formatted}`
                              }));
                              setIsBibleFinderOpen(false);
                              showToast(`[${finderLookupResult.parsed.displayLabel}] 본문이 예배 기록에 적용되었습니다.`);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-[12px] font-bold cursor-pointer"
                          >
                            오늘 본문으로 선택
                          </button>
                        </div>

                        <div className={`divide-y ${isDark ? 'divide-[#262B36]' : 'divide-[#E6DFD3]'} border ${borderClass} rounded-xl max-h-60 overflow-y-auto hide-scrollbar`}>
                          {finderLookupResult.verses.map((v) => (
                            <div key={v.vNum} className="p-3 text-[13.5px] leading-relaxed">
                              <b className="text-[#D97706] mr-1.5">{v.vNum}</b>
                              <span>{v.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className={`py-8 text-center text-[13px] ${textSub}`}>
                        성경 구절 주소를 입력하거나 위 추천 본문을 눌러보세요.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 overflow-y-auto hide-scrollbar flex-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={finderKeywordInput}
                        onChange={(e) => setFinderKeywordInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            setFinderKeywordResults(searchFamilyBibleByKeyword(finderKeywordInput, krv4TxtDb, bibles, 40));
                          }
                        }}
                        placeholder="단어 입력 (예: 가정, 자녀, 평안, 사랑, 축복)"
                        className={`flex-1 h-10 px-3.5 rounded-xl text-[13.5px] outline-none border select-text ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={() => setFinderKeywordResults(searchFamilyBibleByKeyword(finderKeywordInput, krv4TxtDb, bibles, 40))}
                        className="px-4 h-10 rounded-xl bg-[#0D9488] text-white text-[12.5px] font-bold cursor-pointer"
                      >
                        검색
                      </button>
                    </div>

                    <div className={`divide-y ${isDark ? 'divide-[#262B36]' : 'divide-[#E6DFD3]'} border ${borderClass} rounded-xl max-h-64 overflow-y-auto hide-scrollbar`}>
                      {finderKeywordResults.length === 0 ? (
                        <div className={`py-8 text-center text-[13px] ${textSub}`}>
                          찾고 싶은 성경 단어를 입력하고 검색을 눌러보세요.
                        </div>
                      ) : (
                        finderKeywordResults.map((res, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              updateData((p) => ({
                                ...p,
                                scriptureRef: res.ref,
                                wordMeditation: p.wordMeditation
                                  ? `${p.wordMeditation}\n\n[${res.ref}] ${res.text}`
                                  : `[${res.ref}] ${res.text}`
                              }));
                              setIsBibleFinderOpen(false);
                              showToast(`[${res.ref}] 말씀이 적용되었습니다.`);
                            }}
                            className="p-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] space-y-1"
                          >
                            <span className="text-[12px] font-bold text-[#0D9488] block">{res.ref}</span>
                            <p className="text-[13.5px] leading-relaxed">{res.text}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    default:
      return null;
  }
}