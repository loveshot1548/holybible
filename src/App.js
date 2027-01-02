// src/App.js
import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import html2canvas from 'html2canvas';
import {
  Menu,
  ChevronRight,
  ChevronDown,
  Heart,
  Flame,
  BookOpen,
  Smile,
  Church,
  Play,
  FileText,
  Headphones,
  Compass,
  Download,
  Users,
  BarChart3,
  PenLine,
  ArrowLeft,
  Calendar,
  Check,
  Sparkles,
  Globe,
  HandHeart,
  Footprints,
  Building2,
  X,
  ExternalLink
} from 'lucide-react';
import RadioPopup from './components/RadioPopup';
import BlossomGlobalFontBar from './components/BlossomGlobalFontBar';
import KindergartenAttendance from './pages/KindergartenAttendance';
import { getMcheynePlan } from './mcheyneData';
import bibleData from './ko_ko.json';
import HaesungPlatform from './pages/HaesungPlatform';
import LeatherDiaryCoverOverlay from './components/LeatherDiaryCoverOverlay';
import ThanksDiaryBook from './components/ThanksDiaryBook';
import { supabase } from './lib/supabase';
import BibleWiki from './pages/BibleWiki';
import SermonArchive from './components/SermonArchive';
import ApplyTracker from './components/ApplyTracker';
import ChurchSketchIcon from './components/ChurchSketchIcon';
import JuboStudio from './pages/JuboStudio';
import SermonArchiveAdvanced from './components/SermonArchiveAdvanced';
import BibleWikiAdvanced from './pages/BibleWikiAdvanced';
import Bible from './pages/Bible';
import BibleMapViewer from './components/BibleMapViewer';
import BibleSecondBrain3D from './pages/BibleSecondBrain3D';
import FiveSetMenu from './pages/FiveSetMenu';
import Diary from './pages/Diary';
import TrainingSubPages from './components/TrainingSubPages';
import FamilyScreens from './pages/FamilyScreens';
import YouthTrainingCurriculum from './pages/YouthTrainingCurriculum';
import Interlinear from './pages/Interlinear';
import QT from './pages/QT';
import { issuePrivateSession, verifyPrivateSession, clearPrivateSession, usePrivateVault, sha256Hex } from './lib/privateVault';
import MetaverseHub from './metaverse/MetaverseHub';
import Mcheyne from './pages/Mcheyne';
import Cell from './pages/Cell';
import SermonDetail from './components/SermonDetail';
import Board from './pages/Board';
import Sermon from './pages/Sermon';
import MeditationPilgrimage from './components/MeditationPilgrimage';
import GeneralNote from './pages/GeneralNote';
import BibleReadNoteSplit from './components/BibleReadNoteSplit';
import YoutubeAudioExtractorCard from './components/YoutubeAudioExtractorCard';
import PrayerBox from './pages/PrayerBox';
import Sidebar from './components/Sidebar';
import AppGuidebook from './components/AppGuidebook';
import DailyRoutine from './components/DailyRoutine';
import QTArchiveDetail from './pages/QTArchiveDetail';
import TrainingCurriculum from './components/TrainingCurriculum';
import JerichoWalk from './pages/JerichoWalk';
import SermonArchiveAnalytics from './components/SermonArchiveAnalytics';
import { CanvasEngine, StickerLayer } from './components/DrawingEngine';
import { newYearVerseCards, familyVerseCards } from './data/verseCards';
import MemoryFestivalBanner from './components/MemoryFestivalBanner';
import { useAppStore } from './store/useAppStore';
import AdminConsole from './components/AdminConsole';
import ReelsStudio from './components/layout/ReelsStudio';
import InterlinearKids from './pages/InterlinearKids';
import JerusalemTycoon from './pages/JerusalemTycoon';
import BibleKnowledgeGalaxy from './pages/BibleKnowledgeGalaxy';
import VirtualChurchLobby from './pages/VirtualChurchLobby';

// Passive 이벤트 리스너 내부의 preventDefault 호출 에러 방지
if (typeof window !== 'undefined' && typeof Event !== 'undefined') {
  const rawPreventDefault = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function () {
    if (this.cancelable !== false) {
      rawPreventDefault.apply(this, arguments);
    }
  };
}

const TESTIMONY_TEMPLATE = `1. 제목 (한 문장으로) : \n\n2. 오늘 받은 말씀 : \n\n3. 사건 (무슨 일이 있었는가?) : \n\n4. 내 죄와 우상 (왜 그렇게 반응했는가?) : \n\n5. 말씀으로 받은 깨달음 : \n\n6. 적용 (구체적으로 무엇을 순종할 일인가?) : \n\n7. 하나님이 주신 열매 : \n\n8. 감사 : `;
const DirectChannel = lazy(() => import('./components/sys/DirectChannel'));
const ChristmasMobileInvite = lazy(() => import('./pages/ChristmasMobileInvite'));
const HaesungAdminHub = lazy(() => import('./pages/HaesungAdminHub'));
const HaesungLounge = lazy(() => import('./pages/HaesungLounge'));
const HaesungCurriculum = lazy(() => import('./pages/HaesungCurriculum'));
const HaesungWorshipLive = lazy(() => import('./pages/HaesungWorshipLive'));
const HaesungMusicStudio = lazy(() => import('./pages/HaesungMusicStudio'));
const HaesungParentReport = lazy(() => import('./pages/HaesungParentReport'));
const HaesungNextGenHub = lazy(() => import('./pages/HaesungNextGenHub'));
const HaesungScheduleHub = lazy(() => import('./pages/HaesungScheduleHub'));
const PastorSermonVault = lazy(() => import('./pages/PastorSermonVault'));
const BlossomWorkshop = lazy(() => import('./pages/BlossomWorkshop'));
const getArr = (val, def = []) => (Array.isArray(val) ? val : def);
const safeParse = (key, def) => {
  try {
    const val = localStorage.getItem(key);
    if (!val) return def;
    const parsed = JSON.parse(val);
    return parsed !== null ? parsed : def;
  } catch (e) {
    return def;
  }
};
// IndexedDB 영구 백업 (모바일 Safari 5MB localStorage 초과 시에도 QT/일일 기록 100% 보존)
const GTC_DAILY_IDB_NAME = 'gtc_daily_vault_v1';
const GTC_DAILY_IDB_STORE = 'kv';
const openDailyIdb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no_idb'));
    const req = indexedDB.open(GTC_DAILY_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(GTC_DAILY_IDB_STORE)) {
        req.result.createObjectStore(GTC_DAILY_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const idbSaveDaily = async (dailyObj) => {
  try {
    const db = await openDailyIdb();
    await new Promise((res, rej) => {
      const tx = db.transaction(GTC_DAILY_IDB_STORE, 'readwrite');
      tx.objectStore(GTC_DAILY_IDB_STORE).put(dailyObj, 'qt_daily');
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
  } catch (_) {}
};

const idbLoadDaily = async () => {
  try {
    const db = await openDailyIdb();
    return await new Promise((res) => {
      const tx = db.transaction(GTC_DAILY_IDB_STORE, 'readonly');
      const req = tx.objectStore(GTC_DAILY_IDB_STORE).get('qt_daily');
      req.onsuccess = () => res(req.result && typeof req.result === 'object' ? req.result : null);
      req.onerror = () => res(null);
    });
  } catch (_) {
    return null;
  }
};

// 두 날짜 기록 객체를 병합할 때 빈 문자열이 기존 텍스트를 지우지 않도록 보호 병합
const mergeDayRecordSafely = (baseObj = {}, incomingObj = {}) => {
  const a = baseObj && typeof baseObj === 'object' ? baseObj : {};
  const b = incomingObj && typeof incomingObj === 'object' ? incomingObj : {};
  const textKeys = [
    'qtTitle', 'qtReference', 'qtMeditation', 'qtApplication', 'qtAppQuestion',
    'qtVideoUrl', 'qtVideoId', 'qtGoldenVerse', 'qtVerse', 'qtNotes',
    'thanksText', 'testimony', 'sermonTitle', 'sermonReference', 'sermonNotes',
    'prayerReq', 'prayer', 'attendees', 'meditate'
  ];
  const merged = { ...a, ...b };
  textKeys.forEach((k) => {
    const bv = typeof b[k] === 'string' ? b[k].trim() : '';
    const av = typeof a[k] === 'string' ? a[k].trim() : '';
    if (!bv && av) merged[k] = a[k];
  });
  const aChecks = a.checks && typeof a.checks === 'object' ? a.checks : {};
  const bChecks = b.checks && typeof b.checks === 'object' ? b.checks : {};
  const mergedChecks = { ...aChecks, ...bChecks };
  ['감사', '성경읽기', 'QTin', '기도하기', '기도', '가정예배'].forEach((ck) => {
    if (aChecks[ck] === true && bChecks[ck] !== false && !bChecks[`_manualOff_${ck}`]) {
      mergedChecks[ck] = true;
    }
  });
  merged.checks = mergedChecks;
  return merged;
};

const hasQtRecordContent = (obj = {}) => {
  if (!obj || typeof obj !== 'object') return false;
  return Boolean(
    String(obj.qtTitle || '').trim() ||
    String(obj.qtReference || '').trim() ||
    String(obj.qtMeditation || '').trim() ||
    String(obj.qtApplication || '').trim() ||
    String(obj.qtAppQuestion || '').trim() ||
    String(obj.qtGoldenVerse || '').trim() ||
    String(obj.qtVerse || '').trim() ||
    String(obj.qtNotes || '').trim() ||
    obj.qtWatched === true ||
    obj.videoWatched === true
  );
};

const cleanHeavyLocalStorage = () => {
  try {
    // 1) 용량 큰 임시 이미지·캐시 키만 선별 삭제 (글 기록은 건드리지 않음)
    const heavyPrefixes = [
      'thanks_book_photo_',
      'thanks_book_sketch_',
      'thanks_book_monthly_draw_',
      'thanks_book_stickers_',
      'diary_custom_sticker_lib_',
      'sermon_captures_',
      'canvas_',
      'draw_',
      'haesung_parent_card_pub_v1_',
      'haesung_weekly_activity_photos_cache_'
    ];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && heavyPrefixes.some((p) => k.startsWith(p))) {
        localStorage.removeItem(k);
      }
    }

    // 2) qt_daily 안에 섞여 들어간 무거운 이미지(base64)만 제거하고 텍스트 100% 보존
    const rawDaily = localStorage.getItem('qt_daily');
    if (rawDaily && rawDaily.length > 800000) {
      const parsed = JSON.parse(rawDaily);
      Object.keys(parsed).forEach((dKey) => {
        if (parsed[dKey]?.stickers) parsed[dKey].stickers = [];
        if (typeof parsed[dKey]?.sermonNotes === 'string' && parsed[dKey].sermonNotes.includes('data:image')) {
          parsed[dKey].sermonNotes = parsed[dKey].sermonNotes.replace(/<img[^>]+src="data:image[^>]*>/gi, '[이미지 정리됨]');
        }
      });
      localStorage.setItem('qt_daily', JSON.stringify(parsed));
    }
  } catch (_) {}
};

const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    cleanHeavyLocalStorage();
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (_) {
      console.warn(`[용량 방어] ${key} localStorage 저장 실패 (IndexedDB/클라우드 백업 유지)`);
      return false;
    }
  }
};

const bibles =
  typeof bibleData !== 'undefined' && bibleData.length > 0
    ? bibleData
    : [{ name: 'Genesis', chapters: [['태초에 하나님이 천지를 창조하시니라']] }];

const bookNamesKo = {
  Genesis: '창세기', Exodus: '출애굽기', Leviticus: '레위기', Numbers: '민수기', Deuteronomy: '신명기',
  Joshua: '여호수아', Judges: '사사기', Ruth: '룻기', '1 Samuel': '사무엘상', '2 Samuel': '사무엘하',
  '1 Kings': '열왕기상', '2 Kings': '열왕기하', '1 Chronicles': '역대상', '2 Chronicles': '역대하',
  Ezra: '에스라', Nehemiah: '느헤미야', Esther: '에스더', Job: '욥기', Psalms: '시편',
  Proverbs: '잠언', Ecclesiastes: '전도서', 'Song of Solomon': '아가', Isaiah: '이사야', Jeremiah: '예레미야',
  Lamentations: '예레미야애가', Ezekiel: '에스겔', Daniel: '다니엘', Hosea: '호세아', Joel: '요엘',
  Amos: '아모스', Obadiah: '오바댜', Jonah: '요나', Micah: '미가', Nahum: '나훔',
  Habakkuk: '하박국', Zephaniah: '스바냐', Haggai: '학개', Zechariah: '스가랴', Malachi: '말라기',
  Matthew: '마태복음', Mark: '마가복음', Luke: '누가복음', John: '요한복음', Acts: '사도행전',
  Romans: '로마서', '1 Corinthians': '고린도전서', '2 Corinthians': '고린도후서', Galatians: '갈라디아서',
  Ephesians: '에베소서', Philippians: '빌립보서', Colossians: '골로새서', '1 Thessalonians': '데살로니가전서',
  '2 Thessalonians': '데살로니가후서', '1 Timothy': '디모데전서', '2 Timothy': '디모데후서', Titus: '디도서',
  Philemon: '빌레몬서', Hebrews: '히브리서', James: '야고보서', '1 Peter': '베드로전서',
  '2 Peter': '베드로후서', '1 John': '요한일서', '2 John': '요한이서', '3 John': '요한삼서',
  Jude: '유다서', Revelation: '요한계시록'
};
const getKoName = (n) => bookNamesKo[n] || n;

const FULL_BIBLE_MAP = {
  창: 'Genesis', 창세기: 'Genesis', 출: 'Exodus', 출애굽기: 'Exodus', 레: 'Leviticus', 레위기: 'Leviticus',
  민: 'Numbers', 민수기: 'Numbers', 신: 'Deuteronomy', 신명기: 'Deuteronomy', 수: 'Joshua', 여호수아: 'Joshua',
  삿: 'Judges', 사사기: 'Judges', 룻: 'Ruth', 룻기: 'Ruth', 삼상: '1 Samuel', 사무엘상: '1 Samuel',
  삼하: '2 Samuel', 사무엘하: '2 Samuel', 왕상: '1 Kings', 열왕기상: '1 Kings', 왕하: '2 Kings', 열왕기하: '2 Kings',
  대상: '1 Chronicles', 역대상: '1 Chronicles', 대하: '2 Chronicles', 역대하: '2 Chronicles', 스: 'Ezra', 에스라: 'Ezra',
  느: 'Nehemiah', 느헤미야: 'Nehemiah', 에: 'Esther', 에스더: 'Esther', 욥: 'Job', 욥기: 'Job',
  시: 'Psalms', 시편: 'Psalms', 잠: 'Proverbs', 잠언: 'Proverbs', 전: 'Ecclesiastes', 전도서: 'Ecclesiastes',
  아: 'Song of Solomon', 아가: 'Song of Solomon', 사: 'Isaiah', 이사야: 'Isaiah', 렘: 'Jeremiah', 예레미야: 'Jeremiah',
  애: 'Lamentations', 예레미야애가: 'Lamentations', 겔: 'Ezekiel', 에스겔: 'Ezekiel', 단: 'Daniel', 다니엘: 'Daniel',
  호: 'Hosea', 호세아: 'Hosea', 욜: 'Joel', 요엘: 'Joel', 암: 'Amos', 아모스: 'Amos',
  옵: 'Obadiah', 오바댜: 'Obadiah', 욘: 'Jonah', 요나: 'Jonah', 미: 'Micah', 미가: 'Micah',
  나: 'Nahum', 나훔: 'Nahum', 합: 'Habakkuk', 하박국: 'Habakkuk', 습: 'Zephaniah', 스바냐: 'Zephaniah',
  학: 'Haggai', 학개: 'Haggai', 슥: 'Zechariah', 스가랴: 'Zechariah', 말: 'Malachi', 말라기: 'Malachi',
  마: 'Matthew', 마태: 'Matthew', 마태복음: 'Matthew', 마탭복음: 'Matthew', 막: 'Mark', 마가: 'Mark', 마가복음: 'Mark',
  눅: 'Luke', 누가: 'Luke', 누가복음: 'Luke', 요: 'John', 요한: 'John', 요한복음: 'John',
  행: 'Acts', 사도행전: 'Acts', 롬: 'Romans', 로마서: 'Romans', 고전: '1 Corinthians', 고린도전서: '1 Corinthians',
  고후: '2 Corinthians', 고린도후서: '2 Corinthians', 갈: 'Galatians', 갈라디아서: 'Galatians', 엡: 'Ephesians', 에베소서: 'Ephesians',
  빌: 'Philippians', 빌립보서: 'Philippians', 골: 'Colossians', 골로새서: 'Colossians', 살전: '1 Thessalonians', 데살로니가전서: '1 Thessalonians',
  살후: '2 Thessalonians', 데살로니가후서: '2 Thessalonians', 딤전: '1 Timothy', 디모데전서: '1 Timothy',
  딤후: '2 Timothy', 디모데후서: '2 Timothy', 딛: 'Titus', 디도서: 'Titus', 몬: 'Philemon', 빌레몬서: 'Philemon',
  히: 'Hebrews', 히브리서: 'Hebrews', 약: 'James', 야고보서: 'James', 벧전: '1 Peter', 베드로전서: '1 Peter',
  벧후: '2 Peter', 베드로후서: '2 Peter', 요일: '1 John', 요한일서: '1 John', 요이: '2 John', 요한이서: '2 John',
  요삼: '3 John', 요한삼서: '3 John', 유: 'Jude', 유다서: 'Jude', 계: 'Revelation', 요한계시록: 'Revelation'
};
const getLocalToday = () => {
  const o = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - o).toISOString().split('T')[0];
};

// 영적5종세트 기도·다이어리 실시간 통합 판정 헬퍼 (감사다이어리 PRAYER LOG · 기도함 · dailyData 일원화)
const extractItemYmd = (item) => {
  if (!item || typeof item !== 'object') return '';
  const raw = item.date || item.day || item.createdAt || item.created_at || '';
  const str = String(raw).trim();
  const m = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  if (item.id && /^\d{13}$/.test(String(item.id))) {
    const num = Number(item.id);
    if (Number.isFinite(num) && num > 1577836800000 && num < 4102444800000) {
      const o = new Date().getTimezoneOffset() * 60000;
      return new Date(num - o).toISOString().split('T')[0];
    }
  }
  return '';
};

const getMergedGlobalPrayersList = (storePrayers) => {
  const fromStore = Array.isArray(storePrayers) ? storePrayers : [];
  let fromLs = [];
  try {
    ['goodtree_global_prayers', 'globalPrayers', 'qt_prayers'].forEach((lsKey) => {
      const raw = localStorage.getItem(lsKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) fromLs = fromLs.concat(parsed);
      }
    });
  } catch (_) {}
  const map = new Map();
  [...fromLs, ...fromStore].forEach((p, idx) => {
    if (!p || typeof p !== 'object') return;
    const textVal = String(p.text || p.title || p.content || '').trim();
    if (!textVal) return;
    const key = p.id !== undefined && p.id !== null ? `id:${p.id}` : `dt:${extractItemYmd(p)}:${textVal}:${idx}`;
    if (!map.has(key)) map.set(key, p);
  });
  return Array.from(map.values());
};

const countPrayersForDate = (storePrayers, dayObj, targetDate) => {
  if (!targetDate) return 0;
  let count = 0;
  const merged = getMergedGlobalPrayersList(storePrayers);
  merged.forEach((p) => {
    const textVal = String(p.text || p.title || p.content || '').trim();
    if (!textVal) return;
    if (extractItemYmd(p) === targetDate) count += 1;
  });
  if (dayObj && typeof dayObj === 'object') {
    if (String(dayObj.prayerReq || '').trim()) count += 1;
    if (String(dayObj.prayer || '').trim()) count += 1;
    if (Array.isArray(dayObj.prayers)) {
      count += dayObj.prayers.filter((x) => (typeof x === 'string' ? x.trim() : String(x?.text || x?.title || '').trim())).length;
    }
    if (Array.isArray(dayObj.diaryPrayers)) {
      count += dayObj.diaryPrayers.filter((x) => (typeof x === 'string' ? x.trim() : String(x?.text || x?.title || '').trim())).length;
    }
  }
  return count;
};


const cleanText = (t) => {
  if (!t) return '';
  let str = typeof t === 'object' ? t.text || t.content || JSON.stringify(t) : String(t);
  return str
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/['\x1B]|\(가정\d*\)|\(개인\d*\)|\(개인\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const parseBibleRefExt = (r) => {
  if (!r) return null;
  const normalized = r.replace(/\s+/g, '');
  const m = normalized.match(/([가-힣0-9]+?)(\d+)(?:장|:)(\d+)(?:절)?(?:~|-)(?:(\d+)(?:장|:))?(\d+)(?:절)?/);
  const mSimple = normalized.match(/([가-힣0-9]+?)(\d+)(?:장|:)(?:(\d+)(?:절)?)?/);

  let eb, c1, v1, c2, v2, kb;

  if (m) {
    eb = FULL_BIBLE_MAP[m[1]] || bookNamesKo[m[1]];
    if (!eb) return null;
    c1 = parseInt(m[2]);
    v1 = parseInt(m[3]);
    c2 = m[4] ? parseInt(m[4]) : c1;
    v2 = parseInt(m[5]);
    kb = bookNamesKo[eb] || m[1];
  } else if (mSimple) {
    eb = FULL_BIBLE_MAP[mSimple[1]] || bookNamesKo[mSimple[1]];
    if (!eb) return null;
    c1 = parseInt(mSimple[2]);
    v1 = mSimple[3] ? parseInt(mSimple[3]) : 1;
    c2 = c1;
    v2 = mSimple[3] ? v1 : 999;
    kb = bookNamesKo[eb] || mSimple[1];
  } else {
    return null;
  }

  return { eb, c1, v1, c2, v2, kb };
};

const getSeededVerse = (d, type) => {
  const h =
    d
      .replace(/-/g, '')
      .split('')
      .reduce((a, c) => a + parseInt(c || 0), 0) + parseInt(d.slice(-2));
  return type === 'family' ? familyVerseCards[h % familyVerseCards.length] : newYearVerseCards[h % newYearVerseCards.length];
};

const formatVerseText = (ft) => {
  if (!ft || typeof ft !== 'string') return { text: '말씀을 불러오는 중입니다...', ref: '' };
  const match = ft.match(/(.*?)\s*(\([^)]+\))$/);
  return match ? { text: match[1], ref: match[2] } : { text: ft, ref: '' };
};

const extractVideoId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const cleanUrl = url.trim();
  const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|live\/|shorts\/|watch\?(?:.*&)?v=))([a-zA-Z0-9_-]{11})/;
  const match = cleanUrl.match(regExp);
  return match ? match[1] : cleanUrl.length === 11 ? cleanUrl : null;
};

const isGisangogi = (d) => {
  const dObj = new Date(d);
  const m = dObj.getMonth() + 1;
  const dt = dObj.getDate();
  return (
    (m === 9 && dt >= 7 && dt <= 11) ||
    (m === 10 && dt >= 12 && dt <= 16) ||
    (m === 11 && dt >= 2 && dt <= 6)
  );
};

const warmBgIds = [
  '1493246507139-91e8fad9978e',
  '1504052434569-70ad5836ab65',
  '1470252649378-9c29740c9fa8',
  '1518837695005-2083093ee35b',
  '1464822759023-fed622ff2c3b',
  '1502481851512-e9e2529bfbf9',
  '1534447677768-be436bb09401',
  '1447752875215-b2761acb3c5d',
  '1451187580459-43490279c0fa',
  '1448375240586-882707db888b',
  '1456513080510-7bf3a84b82f8',
  '1455390582262-044cdead277a',
  '1511497584788-876760111969',
  '1507525428034-b723cf961d3e',
  '1432405972823-1d20071da05d',
  '1446329813274-7c9036bb9a8f',
  '1476820865390-c52aeebb9891',
  '1505144808419-1957a94ca61e',
  '1490730141103-6cac27aaab94',
  '1469474968028-56623f02e42e'
];
const watercolorBgs = Array.from(
  { length: 100 },
  (_, i) => `https://images.unsplash.com/photo-${warmBgIds[i % warmBgIds.length]}?auto=format&fit=crop&w=1080&q=80`
);

const useTheme = (isD) =>
  useMemo(
    () => ({
      appBg: isD ? 'bg-[#101216]' : 'bg-[#F4F6FA]',
      pageBg: isD ? 'bg-[#101216]' : 'bg-[#F4F6FA]',
      cardBg: isD ? 'bg-[#181B20] border-[#262A32]' : 'bg-white border-[#E5E8EB]',
      bgBody: isD ? 'bg-[#101216]' : 'bg-[#F4F6FA]',
      bgElevated: isD ? 'bg-[#22262E]' : 'bg-[#F2F4F6]',
      bgInput: isD ? 'bg-[#22262E] text-white border-[#2E333D]' : 'bg-[#F2F4F6] text-[#191F28] border-transparent',
      btnPrimary: 'bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white',
      btnSecondary: isD ? 'bg-[#22262E] text-[#E5E8EB]' : 'bg-[#F2F4F6] text-[#4E5968]',
      btnGhost: isD ? 'hover:bg-white/10' : 'hover:bg-black/5',
      textMain: isD ? 'text-[#F9FAFB]' : 'text-[#191F28]',
      textSub: isD ? 'text-[#9BA3B0]' : 'text-[#6B7684]',
      inputBg: isD ? 'bg-[#22262E] text-[#F9FAFB] border-[#2E333D]' : 'bg-[#F2F4F6] text-[#191F28] border-transparent',
      tabBar: isD ? 'bg-[#181B20]/95 border-[#262A32]' : 'bg-white/95 border-[#E5E8EB]',
      border: isD ? 'border-[#262A32]' : 'border-[#E5E8EB]',
      iconDarkBg: isD ? 'bg-[#22262E]' : 'bg-[#F2F4F6]',
      primaryBg: 'bg-[#3B82F6]',
      primaryText: 'text-[#3B82F6]',
      pinkText: 'text-[#3B82F6]',
      yellowText: 'text-[#3B82F6]',
      greenText: 'text-[#3B82F6]',
      purpleText: 'text-[#3B82F6]',
      highlight: isD ? 'bg-[#22262E]' : 'bg-[#E5E8EB]'
    }),
    [isD]
  );

// 앱 크래시 방어선
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, errorInfo) {
    console.error('App Crash Prevented:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 text-center bg-[#F4F6FA] text-[#191F28] h-screen flex flex-col justify-center items-center">
          <h2 className="text-[18px] font-bold mb-2">일시적인 화면 렌더링 오류가 발생했습니다.</h2>
          <p className="text-[15px] text-[#6B7684] mb-6">데이터는 안전하게 보존되어 있습니다. 아래 버튼을 눌러 화면을 복구하세요.</p>
          <button
            onClick={() => {
              localStorage.removeItem('home_menu_order');
              localStorage.removeItem('home_menu_order_ids_v2');
              window.location.reload(true);
            }}
            className="px-6 py-3 bg-[#3B82F6] text-white rounded-2xl font-bold text-[15px] cursor-pointer"
          >
            앱 다시 시작하기
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// QR 자동 출석 훅
function useAutoQRAttendance(authUser, onSuccess) {
  useEffect(() => {
    const handleQRCheck = async () => {
      if (!supabase) return;
      try {
        const params = new URLSearchParams(window.location.search);
        const isQR = params.get('qr_check');
        const currentName = typeof authUser === 'object' ? authUser?.name : authUser;
        if (isQR === 'true' && currentName) {
          const today = new Date();
          const attDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          const dayOfWeek = today.getDay();
          let attType = '';
          if (dayOfWeek === 3) attType = '수요';
          else if (dayOfWeek === 5) attType = '금요';
          else if (dayOfWeek === 0) attType = '주일';
          else {
            alert('오늘은 정기 예배(수/금/일) 요일이 아닙니다.');
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
          const targetCell = authUser?.cell_name || authUser?.shepherdName || authUser?.group || '소속 목장';
          const { error } = await supabase.from('attendance_records').upsert(
            {
              date: attDate,
              user_name: currentName,
              cell_name: targetCell,
              type: attType,
              status: '출석'
            },
            { onConflict: 'date,user_name,type' }
          );
          if (error) throw error;
          alert(`[${attType} 예배] ${currentName} 성도님 출석 체크가 완료되었습니다.`);
          window.history.replaceState({}, document.title, window.location.pathname);
          if (onSuccess) onSuccess();
        }
      } catch (err) {
        console.error('QR 출석 오류:', err.message);
      }
    };
    handleQRCheck();
  }, [authUser, onSuccess]);
}

// 화면 ID -> 한글 페이지명 전체 매핑 (실시간 제어 센터 발자취 가독성 100% 보장)
export const SCREEN_LABEL_MAP = {
  home: '홈 화면',
  fiveSetMenu: '영적 5종 세트',
  dailyRoutine: '하루 신앙 루틴',
  meditationPilgrimage: '오늘의 묵상 여정',
  qt: '매일 큐티 (QT)',
  mcheyne: '맥체인 성경읽기',
  sermon: '예배 노트',
  pastorSermonVault: '목회자 설교 서재',
  blossomWorkshop: '블라썸 공방 스튜디오',
  cell: '목장 나눔',
  familySelect: '가정 예배',
  familyPrivateLogin: '가정 예배 (비공개)',
  familyPublic: '가정 예배 (공개)',
  familyPrivate: '가정 예배 (가족방)',
  bible: '365 성경통독',
  bibleReadNote: '성경 읽기 노트',
  bibleMap: '성경 지도',
  interlinear: '원어성경',
  interlinear_kids: '어린이 원어성경',
  interlinearKids: '어린이 원어성경',
  galaxy: '성경 지식 은하계',
  bibleKnowledgeGalaxy: '성경 지식 은하계',
  bibleSecondBrain: '성경 세컨드 브레인',
  bibleWiki: '성경 위키',
  bibleWikiAdvanced: '성경 위키',
  qtArchiveDetail: '큐티 심층 분석',
  sermonAnalysis: '설교 분석',
  sermonAnalytics: '설교 분석',
  sermonArchive: '설교 보관함',
  sermonArchiveAdvanced: '삶의 적용과 실천',
  applyTracker: '적용 질문 트래커',
  trainingCurriculum: '양육 커리큘럼',
  trainingSubPages: '4주 심화 워크북',
  generalNote: '자유 노트',
  board: '공동체 감사/기도',
  diary: '나의 감사/간증',
  thanksDiaryBook: '감사 다이어리 북',
  prayer: '기도 보관함',
  jericho: '여리고 땅밟기',
  jerusalem_tycoon: '예루살렘 타이쿤',
  jerusalemTycoon: '예루살렘 타이쿤',
  virtualChurch: '가상 교회',
  reelsStudio: '릴스 스튜디오',
  directChannel: '관리자 호출 (다이렉트 채널)',
  haesungSchedule: '해성 사역·일정 허브',
  haesungNextGen: '해성 교회학교 통합 허브',
  haesungPlatform: '해성유치부 포탈',
  haesungActivity: '주간 활동내역 앨범',
  juboStudio: '주보 스튜디오',
  haesungCurriculum: '하나바이블 공과',
  haesungParentReport: '학부모 알림장',
  kindergartenAttendance: '유치부 출석부',
  christmasInvite: '모바일 초청장',
  haesungWorshipLive: '예배 자막·송출',
  haesungMusicStudio: '뮤직·VJ 스튜디오',
  haesungAdminHub: '회의록·일정·보고선',
  haesungLounge: '학생·청년 라운지',
  haesungComms: '해성 소통',
  haesungArt: '해성 디자인',
  haesungOps: '해성 운영',
  youthCurriculum: '청소년 공과',
  adminConsole: '관리자 페이지',
  guidebook: '가이드북',
  appGuidebook: '가이드북'
};

export const getReadablePageLabel = (page) => {
  const key = String(page || '').trim();
  if (!key) return '홈 화면';
  return SCREEN_LABEL_MAP[key] || key;
};

// 단시간 동일 페이지 view 중복 스팸 방지 (예: 초기 로드 시 home 2회 중복 차단)
let __lastViewLogMeta = { key: '', ts: 0 };

const upsertUserActivitySafe = async (finalName, finalPage, nowIso) => {
  if (!supabase || !finalName) return;
  try {
    const { error } = await supabase.from('user_activity').upsert(
      {
        user_name: finalName,
        last_page: finalPage || 'home',
        updated_at: nowIso
      },
      { onConflict: 'user_name' }
    );
    if (error) {
      // onConflict 제약 불일치 시 update -> insert 안전 폴백
      const { data: updatedRows } = await supabase
        .from('user_activity')
        .update({ last_page: finalPage || 'home', updated_at: nowIso })
        .eq('user_name', finalName)
        .select('user_name');
      if (!updatedRows || updatedRows.length === 0) {
        await supabase.from('user_activity').insert([
          { user_name: finalName, last_page: finalPage || 'home', updated_at: nowIso }
        ]);
      }
    }
  } catch (_) {}
};

// 활동 로그 수집 엔진 (중복 방지 · 한글 페이지명 병기 · user_activity 안전 폴백)
export const logUserAction = async (userName, page, actionType = 'view', detailText = '') => {
  if (!supabase) return;

  let deviceId = '';
  try {
    deviceId = localStorage.getItem('gt_device_fingerprint') || '';
    if (!deviceId) {
      deviceId = 'dev_' + Math.random().toString(36).substring(2, 9);
      localStorage.setItem('gt_device_fingerprint', deviceId);
    }
  } catch (_) {
    deviceId = 'dev_anon';
  }

  let finalName = typeof userName === 'object' ? userName?.name : userName;
  let finalPage = String(page || 'home').trim() || 'home';
  if (finalPage === 'login') return;

  if (!finalName) {
    try {
      const stored = localStorage.getItem('church_auth_user');
      finalName = stored ? JSON.parse(stored)?.name : `게스트_${deviceId.slice(-4)}`;
    } catch (e) {
      finalName = `게스트_${deviceId.slice(-4)}`;
    }
  }
  finalName = String(finalName || '').trim();
  if (!finalName) return;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // 'heartbeat'는 발자취 로그(user_activity_log)를 어지럽히지 않고 온라인 상태(user_activity)만 갱신
  if (actionType === 'heartbeat') {
    await upsertUserActivitySafe(finalName, finalPage, nowIso);
    return;
  }

  // 15초 이내 동일 사용자 + 동일 페이지 view 중복 삽입 차단 (초기 로드 2중 기록 원천 해결)
  if ((actionType || 'view') === 'view') {
    const dedupeKey = `${finalName}::${finalPage}`;
    if (__lastViewLogMeta.key === dedupeKey && nowMs - __lastViewLogMeta.ts < 15000) {
      await upsertUserActivitySafe(finalName, finalPage, nowIso);
      return;
    }
    __lastViewLogMeta = { key: dedupeKey, ts: nowMs };
  }

  const koLabel = getReadablePageLabel(finalPage);
  const formattedDetail = detailText
    ? String(detailText).substring(0, 300)
    : `${koLabel} (${finalPage}) 화면 열람`;

  try {
    await supabase.from('user_activity_log').insert([
      {
        user_name: finalName,
        page_visited: finalPage,
        action_type: actionType || 'view',
        action_detail: formattedDetail,
        created_at: nowIso
      }
    ]);
  } catch (_) {}

  await upsertUserActivitySafe(finalName, finalPage, nowIso);
};

// =====================================================================
// 1안: 다크 3D 커버플로우 시어터 + 시네마 플레이어 모달
// =====================================================================
const getYoutubeEmbedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const clean = url.trim();

  // 1) 개별 영상 / 라이브 / 쇼츠
  const vidId = extractVideoId(clean);
  if (vidId) {
    return `https://www.youtube.com/embed/${vidId}?autoplay=1&rel=0&playsinline=1`;
  }

  // 2) 재생목록 (?list=...)
  const listMatch = clean.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch) {
    return `https://www.youtube.com/embed/videoseries?list=${listMatch[1]}&autoplay=1&rel=0&playsinline=1`;
  }

  // 3) 채널 ID (UC... -> UU... 전체 업로드 재생목록 자동 변환)
  const channelMatch = clean.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]+)/);
  if (channelMatch) {
    const uploadsPlaylistId = 'UU' + channelMatch[1].slice(2);
    return `https://www.youtube.com/embed/videoseries?list=${uploadsPlaylistId}&autoplay=1&rel=0&playsinline=1`;
  }

  return null;
};

const MediaTheaterModal = ({
  isOpen,
  onClose,
  worshipVideos,
  praiseChannels,
  currDay,
  updateDay,
  setActiveScreen
}) => {
  const [mediaTab, setMediaTab] = useState('worship');
  const [activeIdx, setActiveIdx] = useState(0);
  const [playerItem, setPlayerItem] = useState(null);
  const [playerSubTab, setPlayerSubTab] = useState('note');
  const [noteCategory, setNoteCategory] = useState('grace'); // 'grace' | 'apply' | 'prayer'
  const [isAudioOnly, setIsAudioOnly] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState(0); // 0 | 15 | 30 | 60
  const [sleepRemainSec, setSleepRemainSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [customUrlInput, setCustomUrlInput] = useState('');
  const [quickMemo, setQuickMemo] = useState('');
  const [savedToast, setSavedToast] = useState('');
  const touchStartXRef = useRef(null);

  const [customUrlMap, setCustomUrlMap] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('theater_custom_urls_v1') || '{}');
    } catch {
      return {};
    }
  });

  const items = mediaTab === 'worship' ? worshipVideos : praiseChannels;
  const total = items?.length || 0;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  useEffect(() => {
    setActiveIdx(0);
  }, [mediaTab]);

  // 시청 경과 타이머 (타임스탬프용)
  useEffect(() => {
    if (!playerItem) {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [playerItem]);

  // 수면 타이머
  useEffect(() => {
    if (sleepRemainSec <= 0) return;
    const timer = setInterval(() => {
      setSleepRemainSec((prev) => {
        if (prev <= 1) {
          setPlayerItem(null);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sleepRemainSec]);

  useEffect(() => {
    if (!playerItem) return;
    const initialNote =
      mediaTab === 'worship'
        ? (currDay?.sermonNotes || '').replace(/<[^>]*>?/gm, '').trim()
        : (currDay?.thanksText || '').trim();
    setQuickMemo(initialNote);
  }, [playerItem, mediaTab, currDay]);

  if (!isOpen || total === 0) return null;

  const currentCenterItem = items[safeIdx];

  const formatSec = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 30) return;
    setActiveIdx((prev) => (diff < 0 ? (prev + 1) % total : (prev - 1 + total) % total));
  };

  const openCinemaPlayer = (item) => {
    const itemKey = `${mediaTab}_${item.title}`;
    const resolvedUrl = customUrlMap[itemKey] || item.url;
    const embedUrl = getYoutubeEmbedUrl(resolvedUrl);
    setCustomUrlInput(customUrlMap[itemKey] || '');
    setElapsedSec(0);
    setPlayerItem({
      ...item,
      itemKey,
      resolvedUrl,
      embedUrl,
      categoryLabel: mediaTab === 'worship' ? '예배 · 말씀' : '찬양 채널'
    });
    setPlayerSubTab('note');
  };

  const handleApplyCustomUrl = () => {
    const embedUrl = getYoutubeEmbedUrl(customUrlInput);
    if (!embedUrl) {
      alert('재생 가능한 유튜브 영상, 라이브, 또는 재생목록 링크를 붙여넣어 주세요.');
      return;
    }
    const nextMap = { ...customUrlMap, [playerItem.itemKey]: customUrlInput.trim() };
    setCustomUrlMap(nextMap);
    try {
      localStorage.setItem('theater_custom_urls_v1', JSON.stringify(nextMap));
    } catch (_) {}
    setPlayerItem((prev) => ({
      ...prev,
      resolvedUrl: customUrlInput.trim(),
      embedUrl
    }));
  };

  const handleInsertTimestamp = () => {
    const stamp = `[${formatSec(elapsedSec)}] `;
    setQuickMemo((prev) => (prev ? `${prev}\n${stamp}` : stamp));
  };

  const handleCycleSleepTimer = () => {
    const order = [0, 15, 30, 60];
    const nextMin = order[(order.indexOf(sleepMinutes) + 1) % order.length];
    setSleepMinutes(nextMin);
    setSleepRemainSec(nextMin * 60);
  };

  const handleSaveQuickMemo = () => {
    const trimmed = quickMemo.trim();
    if (!trimmed) return;

    if (noteCategory === 'apply') {
      try {
        const list = JSON.parse(localStorage.getItem('apply_tracker_items') || '[]');
        list.unshift({
          id: `theater_${Date.now()}`,
          date: getLocalToday(),
          text: `[시어터 결단] ${trimmed}`,
          category: '예배 적용',
          completed: false
        });
        localStorage.setItem('apply_tracker_items', JSON.stringify(list));
        window.dispatchEvent(new Event('storage'));
        setSavedToast('실천 트래커에 저장됨!');
      } catch (_) {}
    } else if (noteCategory === 'prayer') {
      try {
        const prayers = JSON.parse(localStorage.getItem('globalPrayers') || '[]');
        prayers.unshift({
          id: Date.now(),
          text: `[예배 중 기도] ${trimmed}`,
          status: 'praying',
          date: getLocalToday()
        });
        localStorage.setItem('globalPrayers', JSON.stringify(prayers));
        if (updateDay) updateDay({ prayerReq: trimmed, checks: { ...(currDay?.checks || {}), 기도하기: true } });
        window.dispatchEvent(new Event('storage'));
        setSavedToast('기도 보관함에 저장됨!');
      } catch (_) {}
    } else if (updateDay) {
      if (mediaTab === 'worship') {
        updateDay({ sermonNotes: trimmed, sermonTitle: currDay?.sermonTitle || playerItem?.title || '' });
        setSavedToast('예배 노트에 저장됨!');
      } else {
        updateDay({ thanksText: trimmed, checks: { ...(currDay?.checks || {}), 감사: true } });
        setSavedToast('감사 일기에 저장됨!');
      }
    }

    setTimeout(() => setSavedToast(''), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-[360] bg-[#0B0E14]/95 backdrop-blur-xl flex flex-col justify-between text-white select-none overflow-hidden"
      onClick={onClose}
    >
      {/* 상단 시어터 헤더 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[760px] mx-auto px-4 sm:px-6 pt-5 pb-3 flex items-center justify-between gap-3 shrink-0"
      >
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/10 border border-white/10">
          <button
            type="button"
            onClick={() => setMediaTab('worship')}
            className={`px-3.5 py-1.5 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${
              mediaTab === 'worship'
                ? 'bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white shadow-sm'
                : 'text-white/65 hover:text-white'
            }`}
          >
            예배 · 말씀
          </button>
          <button
            type="button"
            onClick={() => setMediaTab('praise')}
            className={`px-3.5 py-1.5 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${
              mediaTab === 'praise'
                ? 'bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white shadow-sm'
                : 'text-white/65 hover:text-white'
            }`}
          >
            찬양 채널
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[12.5px] font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>닫기</span>
        </button>
      </div>

      {/* 중앙 3D 커버플로우 스테이지 */}
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="flex-1 flex flex-col items-center justify-center relative w-full max-w-[820px] mx-auto px-3"
      >
        <div className="relative w-full h-[310px] sm:h-[360px] flex items-center justify-center overflow-hidden">
          {items.map((item, idx) => {
            let offset = idx - safeIdx;
            if (offset > Math.floor(total / 2)) offset -= total;
            if (offset < -Math.floor(total / 2)) offset += total;
            const absOffset = Math.abs(offset);
            if (absOffset > 2) return null;

            const isCenter = offset === 0;
            const translateX = offset * 56;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.82 : 0.66;
            const zIndex = isCenter ? 30 : absOffset === 1 ? 20 : 10;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.55 : 0.22;

            return (
              <div
                key={item.id || idx}
                onClick={() => (isCenter ? openCinemaPlayer(item) : setActiveIdx(idx))}
                style={{ transform: `translateX(${translateX}%) scale(${scale})`, zIndex, opacity }}
                className={`absolute w-[74%] max-w-[280px] sm:max-w-[320px] rounded-[26px] overflow-hidden border transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  isCenter
                    ? 'border-white/30 bg-[#151923] shadow-[0_24px_60px_rgba(0,0,0,0.75)]'
                    : 'border-white/10 bg-[#12151E]'
                }`}
              >
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-slate-900">
                  <img src={item.bg} alt={item.title} className="w-full h-full object-cover" crossOrigin="anonymous" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#151923] via-black/20 to-transparent" />
                  {isCenter && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="px-4 py-2 rounded-full bg-black/65 backdrop-blur-md border border-white/25 text-white text-[13px] font-bold flex items-center gap-1.5 shadow-lg">
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>시어터 재생</span>
                      </span>
                    </div>
                  )}
                </div>
                <div className="px-4 py-3.5 text-center space-y-1">
                  <h3 className="text-[16px] font-bold text-white truncate">{item.title}</h3>
                  <p className="text-[12px] text-white/60 font-medium">
                    {mediaTab === 'worship' ? '말씀 · 유튜브 연동' : '추천 찬양 · 유튜브 채널'}
                  </p>
                </div>
              </div>
            );
          })}

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveIdx((p) => (p - 1 + total) % total)}
                aria-label="이전"
                className="absolute left-2 sm:left-4 z-40 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIdx((p) => (p + 1) % total)}
                aria-label="다음"
                className="absolute right-2 sm:right-4 z-40 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <div className="flex items-center justify-center gap-1.5 mt-2">
          {items.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === safeIdx ? 'w-5 bg-[#60A5FA]' : 'w-1.5 bg-white/25'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 하단 빠른 액션 바 */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] mx-auto px-5 pb-7 pt-2 flex items-center gap-2.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => openCinemaPlayer(currentCenterItem)}
          className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>지금 재생하기</span>
        </button>
        <a
          href={currentCenterItem.url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-[13px] font-bold flex items-center gap-1.5"
        >
          <span>YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* 세밀화된 시네마 플레이어 + 3단 노트 분기 모달 */}
      {playerItem && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[380] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        >
          <div className="w-full max-w-[540px] rounded-[28px] bg-[#13161F] border border-white/15 overflow-hidden shadow-2xl flex flex-col max-h-[92dvh]">
            {/* 헤더: 오디오 모드 & 수면 타이머 추가 */}
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10 shrink-0 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span className="text-[11.5px] font-bold tracking-wider text-white/80 uppercase truncate">
                  {playerItem.categoryLabel}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAudioOnly((v) => !v)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 cursor-pointer border ${
                    isAudioOnly
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-white/5 border-white/15 text-white/75'
                  }`}
                >
                  <Headphones className="w-3 h-3" />
                  <span>오디오</span>
                </button>
                <button
                  type="button"
                  onClick={handleCycleSleepTimer}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border ${
                    sleepRemainSec > 0
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-white/5 border-white/15 text-white/75'
                  }`}
                >
                  {sleepRemainSec > 0 ? formatSec(sleepRemainSec) : '타이머'}
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerItem(null)}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11.5px] font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>닫기</span>
                </button>
              </div>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto hide-scrollbar">
              {/* 영상 프레임 (오디오 모드 시 슬림바로 전환) */}
              {isAudioOnly ? (
                <div className="px-4 py-3.5 rounded-2xl bg-gradient-to-r from-[#1A2133] to-[#131826] border border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#3B82F6]/20 text-sky-400 flex items-center justify-center shrink-0">
                      <Headphones className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-[13px] font-bold text-white block truncate">{playerItem.title}</span>
                      <span className="text-[11px] text-sky-300 font-mono">AUDIO FOCUS · {formatSec(elapsedSec)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAudioOnly(false)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] font-bold text-white shrink-0 cursor-pointer"
                  >
                    영상 보기
                  </button>
                </div>
              ) : (
                <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10">
                  {playerItem.embedUrl ? (
                    <iframe
                      width="100%"
                      height="100%"
                      src={playerItem.embedUrl}
                      title={playerItem.title}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 w-full h-full"
                    />
                  ) : (
                    <>
                      <img
                        src={playerItem.bg}
                        alt={playerItem.title}
                        className="w-full h-full object-cover opacity-65"
                        crossOrigin="anonymous"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 gap-2.5 p-4 text-center">
                        <a
                          href={playerItem.resolvedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white text-[13.5px] font-bold flex items-center gap-2 shadow-lg"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>유튜브에서 영상 찾기</span>
                        </a>
                        <span className="text-[11.5px] text-white/75">
                          영상 링크를 복사해 아래에 붙여넣으면 이 화면에서 바로 재생됩니다
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* 채널 퀵 스위처 스트립 */}
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                {items.map((ch, idx) => {
                  const isCurr = ch.title === playerItem.title;
                  return (
                    <button
                      key={ch.id || idx}
                      type="button"
                      onClick={() => openCinemaPlayer(ch)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                        isCurr
                          ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                          : 'bg-white/5 border-white/10 text-white/65 hover:text-white'
                      }`}
                    >
                      {ch.title}
                    </button>
                  );
                })}
              </div>

              {/* 제목 & 새창 */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[16px] font-bold text-white truncate">{playerItem.title}</h3>
                  <p className="text-[11.5px] text-white/55 mt-0.5">좋은나무교회 말씀 · 찬양 시어터</p>
                </div>
                <a
                  href={playerItem.resolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11.5px] font-bold text-sky-300 flex items-center gap-1"
                >
                  <span>새 창</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* 탭 전환: 실시간 노트 | 영상 링크 연결 */}
              <div className="grid grid-cols-2 p-1 rounded-xl bg-white/10 text-[12px] font-bold">
                <button
                  type="button"
                  onClick={() => setPlayerSubTab('note')}
                  className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                    playerSubTab === 'note' ? 'bg-white text-[#13161F]' : 'text-white/70'
                  }`}
                >
                  실시간 묵상 노트
                </button>
                <button
                  type="button"
                  onClick={() => setPlayerSubTab('link')}
                  className={`py-1.5 rounded-lg cursor-pointer transition-colors ${
                    playerSubTab === 'link' ? 'bg-white text-[#13161F]' : 'text-white/70'
                  }`}
                >
                  영상 링크 바로 연결
                </button>
              </div>

              {playerSubTab === 'note' ? (
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  {/* 3단 노트 분류 태그 + 원터치 타임스탬프 */}
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1">
                      {[
                        { id: 'grace', label: '말씀 은혜' },
                        { id: 'apply', label: '적용 결단' },
                        { id: 'prayer', label: '기도제목' }
                      ].map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setNoteCategory(cat.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            noteCategory === cat.id
                              ? 'bg-[#3B82F6] text-white'
                              : 'bg-white/10 text-white/65 hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleInsertTimestamp}
                      className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[11px] font-mono font-bold cursor-pointer"
                    >
                      + {formatSec(elapsedSec)}
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={quickMemo}
                    onChange={(e) => setQuickMemo(e.target.value)}
                    placeholder={
                      noteCategory === 'apply'
                        ? '오늘 삶에서 순종할 구체적인 적용을 기록하세요 (실천 트래커 자동 저장)...'
                        : noteCategory === 'prayer'
                        ? '영상을 보며 떠오른 기도제목을 기록하세요 (기도함 자동 저장)...'
                        : '영상을 보며 받은 은혜와 핵심 문장을 기록하세요...'
                    }
                    className="w-full p-3 rounded-xl bg-black/40 border border-white/10 text-[13px] text-white placeholder:text-white/40 outline-none focus:border-[#60A5FA] resize-none leading-relaxed select-text"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveQuickMemo}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#4F46E5] text-white text-[13px] font-bold cursor-pointer"
                    >
                      {savedToast || '노트에 바로 저장'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveQuickMemo();
                        setPlayerItem(null);
                        onClose();
                        setActiveScreen(
                          noteCategory === 'apply'
                            ? 'applyTracker'
                            : noteCategory === 'prayer'
                            ? 'prayer'
                            : mediaTab === 'worship'
                            ? 'sermon'
                            : 'diary'
                        );
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[12px] font-bold cursor-pointer shrink-0"
                    >
                      전체 열기
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <p className="text-[12px] text-white/70 leading-relaxed">
                    유튜브 영상·라이브·재생목록 주소를 붙여넣으면 이 시어터 프레임 안에서 바로 재생됩니다.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                      placeholder="https://youtu.be/... 또는 재생목록 링크"
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-[12.5px] text-white placeholder:text-white/40 outline-none focus:border-[#60A5FA] select-text"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCustomUrl}
                      className="px-3.5 py-2 rounded-xl bg-[#3B82F6] text-white text-[12.5px] font-bold cursor-pointer shrink-0"
                    >
                      적용
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// =====================================================================
// 메인 대문 홈 화면 (1안 다크 미디어 바 · 부드러운 슬라이드 덮기 · 실시간 카운터)
// =====================================================================
export function Home({
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  openModal,
  bibleProgress,
  readChapsCount,
  currDay,
  dailyData,
  generalNotes,
  globalPrayers,
  globalCellData,
  readChallengeStart,
  date,
  setDate,
  hasNewBoardPost,
  setHasNewBoardPost,
  formatVerse,
  dateHash,
  currentBgUrl,
  updateDay,
  triggerConfetti,
  isWknd,
  ymdStr,
  praiseChannels,
  authUser,
  streak5
}) {
  const [drawerTab, setDrawerTab] = useState('records'); // 'records' | 'study'
  const [sheetStage, setSheetStage] = useState('peek'); // 'peek' | 'half' | 'full'
  const [isMemoryFestivalOpen, setIsMemoryFestivalOpen] = useState(false);
  const [isTheaterOpen, setIsTheaterOpen] = useState(false);
  const [isAudioExtractorOpen, setIsAudioExtractorOpen] = useState(false);

  // 구글맵 3단 스냅 물리 엔진 상태
  const homeViewportRef = useRef(null);
  const [viewportH, setViewportH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  const [dragY, setDragY] = useState(null);
  const dragMetaRef = useRef({ startY: 0, startX: 0, startTop: 0, startTime: 0, mode: null });

  useEffect(() => {
    const updateH = () => {
      const h = homeViewportRef.current?.clientHeight || window.innerHeight;
      setViewportH(h);
    };
    updateH();
    window.addEventListener('resize', updateH);
    return () => window.removeEventListener('resize', updateH);
  }, []);

  // 3단 스냅 포인트 (상단 헤더 56px 기준)
  const snapPoints = useMemo(() => {
    const fullTop = 62;
    const halfTop = Math.max(fullTop + 120, Math.round(viewportH * 0.44));
    const peekTop = Math.max(halfTop + 110, Math.min(viewportH - 175, Math.round(viewportH * 0.69)));
    return { full: fullTop, half: halfTop, peek: peekTop };
  }, [viewportH]);

  const currentSheetTop = dragY !== null ? dragY : snapPoints[sheetStage];

  const handleSheetTouchStart = (e) => {
    const touch = e.touches[0];
    dragMetaRef.current = {
      startY: touch.clientY,
      startX: touch.clientX,
      startTop: snapPoints[sheetStage],
      startTime: Date.now(),
      mode: null
    };
  };

  const handleSheetTouchMove = (e) => {
    const meta = dragMetaRef.current;
    const touch = e.touches[0];
    const dy = touch.clientY - meta.startY;
    const dx = touch.clientX - meta.startX;

    if (!meta.mode) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      meta.mode = Math.abs(dy) >= Math.abs(dx) ? 'vertical' : 'horizontal';
    }

    if (meta.mode === 'vertical') {
      let nextTop = meta.startTop + dy;
      // 상하단 고무줄 저항감(Rubber-banding)
      if (nextTop < snapPoints.full) {
        nextTop = snapPoints.full - (snapPoints.full - nextTop) * 0.22;
      } else if (nextTop > snapPoints.peek) {
        nextTop = snapPoints.peek + (nextTop - snapPoints.peek) * 0.22;
      }
      setDragY(nextTop);
    }
  };

  const handleSheetTouchEnd = (e) => {
    const meta = dragMetaRef.current;
    const touch = e.changedTouches[0];
    const dy = touch.clientY - meta.startY;
    const dx = touch.clientX - meta.startX;
    const elapsed = Math.max(1, Date.now() - meta.startTime);
    const velocity = dy / elapsed; // px/ms

    if (meta.mode === 'horizontal' && Math.abs(dx) > 45) {
      setDrawerTab(dx < 0 ? 'study' : 'records');
      setDragY(null);
      return;
    }

    if (meta.mode === 'vertical') {
      const finalTop = dragY !== null ? dragY : meta.startTop;
      const stages = ['full', 'half', 'peek'];
      const curIdx = stages.indexOf(sheetStage);

      if (velocity < -0.45 && curIdx > 0) {
        setSheetStage(stages[curIdx - 1]);
      } else if (velocity > 0.45 && curIdx < stages.length - 1) {
        setSheetStage(stages[curIdx + 1]);
      } else {
        // 가장 가까운 스냅 포인트로 부드럽게 안착
        let nearest = 'peek';
        let minDiff = Infinity;
        stages.forEach((st) => {
          const diff = Math.abs(finalTop - snapPoints[st]);
          if (diff < minDiff) {
            minDiff = diff;
            nearest = st;
          }
        });
        setSheetStage(nearest);
      }
    }

    setDragY(null);
    dragMetaRef.current.mode = null;
  };

  const handleCycleSheetStage = () => {
    setSheetStage((prev) => (prev === 'peek' ? 'half' : prev === 'half' ? 'full' : 'peek'));
  };

  const savedStart = localStorage.getItem('readChallengeStart') || readChallengeStart || '2027-01-01';
  const startD = new Date(`${savedStart}T00:00:00`);
  const todayD = new Date(`${getLocalToday()}T00:00:00`);
  const dDay = Math.max(1, Math.floor((todayD.getTime() - startD.getTime()) / 86400000) + 1);
  const safeVerse = formatVerse || { text: '오늘의 말씀을 불러오는 중입니다.', ref: '' };
  const currentChecks = currDay && currDay.checks ? currDay.checks : {};
  const activeBgUrl = currentBgUrl || watercolorBgs[dateHash % watercolorBgs.length];

  const worshipVideos = useMemo(
    () => [
      {
        title: isWknd ? '우리들교회 주일예배' : '김양재 목사 큐티노트',
        url: `https://www.youtube.com/results?search_query=${isWknd ? '우리들교회+주일예배' : '김양재+목사+큐티노트'}+${ymdStr}`,
        bg: 'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: '맥체인 듣기 (부산신성교회)',
        url: `https://www.youtube.com/results?search_query=부산신성교회+맥체인+성경읽기+${ymdStr}`,
        bg: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: '맥체인 해설 (부산신성교회)',
        url: `https://www.youtube.com/results?search_query=부산신성교회+맥체인+성경+해설+${ymdStr}`,
        bg: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: '좋은나무교회 새벽기도회',
        url: `https://www.youtube.com/results?search_query=김포좋은나무교회+새벽기도회+${ymdStr}`,
        bg: 'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=800&q=80'
      },
      {
        title: '좋은나무교회 1분 설교',
        url: `https://www.youtube.com/results?search_query=김포좋은나무교회+1분설교+${ymdStr}`,
        bg: 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=800&q=80'
      }
    ],
    [isWknd, ymdStr]
  );

  const statsSummary = useMemo(() => {
    const qtTitle = (currDay?.qtTitle || '').trim();
    const qtReference = (currDay?.qtReference || '').trim();
    const qtDone = Boolean(currentChecks['QTin'] || currentChecks['큐티'] || hasQtRecordContent(currDay));
    const qtSubLabel = [qtTitle, qtReference].filter(Boolean).join(' · ') || '오늘 묵상 작성하기';

    const genNotesArr = Array.isArray(generalNotes) ? generalNotes : [];
    const entries = Object.entries(dailyData || {});
    const sermonCount = entries.filter(
      ([_, d]) => d && ((d.sermonTitle || '').trim() || (d.sermonNotes || '').replace(/<[^>]*>?/gm, '').trim())
    ).length;
    const sermonTodayLabel = [currDay?.sermonTitle, currDay?.sermonReference].filter(Boolean).join(' · ');
    const diaryCount = entries.filter(
      ([_, d]) =>
        d && (((d.testimony || '').replace(TESTIMONY_TEMPLATE.trim(), '').trim().length > 0) || (d.thanksText || '').trim().length > 0)
    ).length;

    const prayerList = Array.isArray(globalPrayers) ? globalPrayers.filter((p) => p && (p.text || '').trim()) : [];
    const answeredPrayersCount = prayerList.filter((p) => p.status === 'answered').length;
    const prayerBadge = answeredPrayersCount > 0 ? `응답 ${answeredPrayersCount}` : prayerList.length > 0 ? `${prayerList.length}건` : null;

    const cellSubmissionsCount = Array.isArray(globalCellData?.submissions) ? globalCellData.submissions.length : 0;
    const cellPrayersCount = Array.isArray(globalCellData?.groupPrayers) ? globalCellData.groupPrayers.length : 0;
    const cellBadge = cellSubmissionsCount > 0 ? `새 글 ${cellSubmissionsCount}` : cellPrayersCount > 0 ? `${cellPrayersCount}건` : null;

    const familyHasRecord = Boolean(
      (currDay?.attendees && currDay.attendees.trim()) ||
        (currDay?.meditate && currDay.meditate.trim()) ||
        (currDay?.prayer && currDay.prayer.trim())
    );

    const galaxyNotesCount = genNotesArr.filter((n) => (n?.title || '').includes('은하계') || (n?.content || '').includes('은하계')).length;
    const wikiNotesCount = genNotesArr.filter((n) => (n?.title || '').includes('위키') || (n?.content || '').includes('위키')).length;
    const interlinearNotesCount = genNotesArr.filter((n) => (n?.title || '').includes('원어') || (n?.content || '').includes('원어')).length;
    const trainingNotesCount = genNotesArr.filter((n) => (n?.title || '').includes('양육') || (n?.title || '').includes('워크북')).length;
    const jerichoCount = entries.filter(([_, d]) => d && (d.jerichoWalk || (d.checks && d.checks['여리고']))).length;

    return {
      qtDone, qtSubLabel, genNotesCount: genNotesArr.length, sermonCount, sermonTodayLabel, diaryCount,
      prayerBadge, cellBadge, familyHasRecord, galaxyNotesCount, wikiNotesCount, interlinearNotesCount, trainingNotesCount, jerichoCount
    };
  }, [currentChecks, currDay, generalNotes, dailyData, globalPrayers, globalCellData]);

  const MASTER_MENUS = useMemo(
    () => [
      { id: 'sermonArchiveAdvanced', sketch: 'practice', icon: Church, title: '삶의 적용과 실천', desc: '말씀 적용 기록', badgeText: statsSummary.sermonCount > 0 ? `${statsSummary.sermonCount}건` : null },
      { id: 'galaxy', sketch: 'galaxy', icon: Globe, title: '지식 은하계', desc: '구속사 흐름 탐색', badgeText: statsSummary.galaxyNotesCount > 0 ? `${statsSummary.galaxyNotesCount}건` : null },
      { id: 'qtArchiveDetail', sketch: 'qtAnalytics', icon: Flame, title: '큐티 심층 분석', desc: '본문 배경과 적용', badgeText: statsSummary.qtDone ? '기록됨' : null },
      { id: 'sermonAnalysis', sketch: 'sermonAnalytics', icon: BarChart3, title: '설교 분석', desc: '전체 설교 아카이브', badgeText: statsSummary.sermonCount > 0 ? `${statsSummary.sermonCount}편` : null },
      { id: 'applyTracker', sketch: 'tracker', icon: Check, title: '적용 트래커', desc: '신앙 결단 점검', badgeText: `${streak5 || 0}일` },
      { id: 'bibleWikiAdvanced', sketch: 'wiki', icon: Compass, title: '성경 위키', desc: '인물·지명 백과', badgeText: statsSummary.wikiNotesCount > 0 ? `${statsSummary.wikiNotesCount}건` : null },
      { id: 'interlinear', sketch: 'interlinear', icon: FileText, title: '원어 성경', desc: '히브리어·헬라어 대조', badgeText: statsSummary.interlinearNotesCount > 0 ? `${statsSummary.interlinearNotesCount}건` : null },
      { id: 'trainingCurriculum', sketch: 'curriculum', icon: BookOpen, title: '양육 커리큘럼', desc: '단계별 제자 훈련', badgeText: statsSummary.trainingNotesCount > 0 ? `${statsSummary.trainingNotesCount}건` : null },
      { id: 'youthCurriculum', sketch: 'youth', icon: Users, title: '청소년 10주 양육', desc: '다음세대 성경 돌봄', badgeText: null },
      { id: 'trainingSubPages', sketch: 'workbook', icon: PenLine, title: '4주 심화 워크북', desc: '소그룹 훈련 교재', badgeText: statsSummary.trainingNotesCount > 0 ? `${statsSummary.trainingNotesCount}권` : null },
      { id: 'prayer', sketch: 'prayer', icon: HandHeart, title: '기도 보관함', desc: '개인 및 중보 기도', badgeText: statsSummary.prayerBadge },
      { id: 'jericho', sketch: 'jericho', icon: Footprints, title: '여리고 땅밟기', desc: '지역과 열방 기도', badgeText: statsSummary.jerichoCount > 0 ? `${statsSummary.jerichoCount}회` : null },
      { id: 'virtualChurch', sketch: 'tour', icon: Building2, title: '가상교회 투어', desc: '층별 예배 공간 안내', badgeText: null }
    ],
    [statsSummary, streak5]
  );

  const [menuOrderIds, setMenuOrderIds] = useState(() => {
    try {
      const savedIds = JSON.parse(localStorage.getItem('home_menu_order_ids') || 'null');
      if (Array.isArray(savedIds) && savedIds.length > 0) {
        const allIds = MASTER_MENUS.map((m) => m.id);
        const validIds = savedIds.filter((id) => allIds.includes(id));
        const missingIds = allIds.filter((id) => !validIds.includes(id));
        return [...validIds, ...missingIds];
      }
    } catch (_) {}
    return MASTER_MENUS.map((m) => m.id);
  });

  const orderedMenus = useMemo(() => menuOrderIds.map((id) => MASTER_MENUS.find((m) => m.id === id)).filter(Boolean), [menuOrderIds, MASTER_MENUS]);
  const [isEditMode, setIsEditMode] = useState(false);

  const saveNewOrder = useCallback((nextIds) => {
    setMenuOrderIds(nextIds);
    try {
      localStorage.setItem('home_menu_order_ids', JSON.stringify(nextIds));
    } catch (_) {}
  }, []);

  const handleSwapMenuOrder = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= menuOrderIds.length || fromIdx === toIdx) return;
    const copy = [...menuOrderIds];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    saveNewOrder(copy);
  };

  const datePrayerCount = useMemo(
    () => countPrayersForDate(globalPrayers, currDay, date),
    [globalPrayers, currDay, date]
  );

  const effectiveChecks = useMemo(
    () => ({
      감사: currentChecks['_manualOff_감사']
        ? false
        : Boolean(currentChecks['감사'] || (currDay?.thanksText || '').trim().length > 0),
      성경읽기: Boolean(currentChecks['성경읽기']),
      QTin: currentChecks['_manualOff_QTin']
        ? false
        : Boolean(currentChecks['QTin'] || currentChecks['큐티'] || hasQtRecordContent(currDay)),
      기도하기: currentChecks['_manualOff_기도하기']
        ? false
        : Boolean(currentChecks['기도하기'] || currentChecks['기도'] || datePrayerCount > 0),
      가정예배: currentChecks['_manualOff_가정예배']
        ? false
        : Boolean(currentChecks['가정예배'] || (currDay?.attendees || '').trim().length > 0 || (currDay?.meditate || '').trim().length > 0)
    }),
    [currentChecks, currDay, datePrayerCount]
  );

  const fiveRoutineItems = [
    { id: '감사', label: '감사', sketch: 'thanks', icon: Heart, activeStyle: 'bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white shadow-xs', textStyle: 'text-[#E11D48] dark:text-[#FB7185]' },
    { id: '성경읽기', label: '성경', sketch: 'bible', icon: BookOpen, activeStyle: 'bg-gradient-to-br from-[#3B82F6] to-[#4F46E5] text-white shadow-xs', textStyle: 'text-[#3B82F6] dark:text-[#60A5FA]' },
    { id: 'QTin', label: '큐티', sketch: 'qt', icon: Flame, activeStyle: 'bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-xs', textStyle: 'text-[#EA580C] dark:text-[#FBBF24]' },
    { id: '기도하기', label: '기도', sketch: 'prayer', icon: HandHeart, activeStyle: 'bg-gradient-to-br from-[#0EA5E9] to-[#2563EB] text-white shadow-xs', textStyle: 'text-[#2563EB] dark:text-[#38BDF8]' },
    { id: '가정예배', label: '가정예배', sketch: 'family', icon: Smile, activeStyle: 'bg-gradient-to-br from-[#6366F1] to-[#7C3AED] text-white shadow-xs', textStyle: 'text-[#4F46E5] dark:text-[#818CF8]' }
  ];

  const completedFiveCount = fiveRoutineItems.filter((item) => effectiveChecks[item.id]).length;
  const surfaceClass = isDarkMode ? 'bg-[#181B20]' : 'bg-white';
  const dividerClass = isDarkMode ? 'divide-[#262A32]' : 'divide-[#F2F4F6]';
  const borderClass = isDarkMode ? 'border-[#262A32]' : 'border-[#E5E8EB]';
  const mutedChipClass = isDarkMode ? 'bg-[#22262E] text-[#9BA3B0]' : 'bg-[#F2F4F6] text-[#4E5968]';

  const recordSections = [
    {
      heading: '묵상',
      rows: [
        { id: 'mcheyne', sketch: 'mcheyne', icon: BookOpen, title: '맥체인 성경읽기', sub: null, statusText: `${readChapsCount || 0}장 · ${dDay}일차` },
        { id: 'generalNote', sketch: 'note', icon: PenLine, title: '자유 말씀 노트', sub: null, statusText: `${statsSummary.genNotesCount}개` }
      ]
    },
    {
      heading: '예배',
      rows: [
        { id: 'sermon', sketch: 'sermon', icon: FileText, title: '예배 노트 작성', sub: statsSummary.sermonTodayLabel || null, statusText: statsSummary.sermonCount > 0 ? `${statsSummary.sermonCount}건` : null },
        { id: 'familySelect', sketch: 'family', icon: Smile, title: '가정 예배 시작', sub: null, statusText: statsSummary.familyHasRecord ? '기록됨' : null }
      ]
    },
    {
      heading: '기록과 나눔',
      rows: [
        { id: 'diary', sketch: 'diary', icon: Heart, title: '감사 및 간증 일기', sub: null, statusText: `${statsSummary.diaryCount}건` },
        { id: 'prayer', sketch: 'prayer', icon: HandHeart, title: '나의 기도함', sub: null, statusText: statsSummary.prayerBadge },
        { id: 'cell', sketch: 'cell', icon: Users, title: '목장 나눔', sub: authUser?.role === 'admin' ? '관리자 모드' : null, statusText: statsSummary.cellBadge },
        { id: 'board', sketch: 'board', icon: Sparkles, title: '공동체 게시판', sub: null, statusText: hasNewBoardPost ? '새 글' : null }
      ]
    }
  ];

  return (
    <div
      ref={homeViewportRef}
      className={`flex-1 flex flex-col h-full w-full max-w-full overflow-hidden relative ${
        isDarkMode ? 'bg-[#101216]' : 'bg-[#F4F5F7]'
      }`}
    >
      {/* 1. 상단 고정 네비게이션 바 (절대 흔들리지 않음) */}
      <header
        className={`w-full shrink-0 flex items-center justify-between gap-2 px-3.5 sm:px-6 h-14 z-[45] border-b ${borderClass} ${
          isDarkMode ? 'bg-[#101216]/95' : 'bg-[#F4F5F7]/95'
        } backdrop-blur-md`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
              isDarkMode ? 'hover:bg-white/10 text-white' : 'hover:bg-black/5 text-[#191F28]'
            }`}
            aria-label="메뉴 열기"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            className={`relative inline-flex items-center gap-1.5 px-3 h-9 rounded-xl cursor-pointer ${
              isDarkMode ? 'bg-[#1C1F26] text-white' : 'bg-white text-[#191F28]'
            } border ${borderClass}`}
          >
            <ChurchSketchIcon name="calendar" fallback={Calendar} className="w-5 h-5 shrink-0" isDarkMode={isDarkMode} />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-40"
            />
            <span className="font-bold text-[13.5px] tracking-tight pointer-events-none whitespace-nowrap">
              {new Date(date).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} (
              {['일', '월', '화', '수', '목', '금', '토'][new Date(date).getDay()]})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              setActiveScreen('board');
              setHasNewBoardPost(false);
            }}
            className={`h-8 px-3 rounded-full text-[12px] font-bold flex items-center justify-center gap-1 active:scale-95 transition-all whitespace-nowrap cursor-pointer relative ${
              isDarkMode ? 'bg-[#FF375F]/20 text-[#FF6B88]' : 'bg-[#FFE5EA] text-[#E11D48]'
            }`}
          >
            <span>공동체감사</span>
            {hasNewBoardPost && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[#E11D48] rounded-full" />}
          </button>

          <button
            onClick={() => {
              setActiveScreen('board');
              setHasNewBoardPost(false);
            }}
            className={`h-8 px-3 rounded-full text-[12px] font-bold flex items-center justify-center gap-1 active:scale-95 transition-all whitespace-nowrap cursor-pointer ${
              isDarkMode ? 'bg-[#10B981]/20 text-[#6EE7B7]' : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            <span>공동체기도</span>
          </button>
        </div>
      </header>

      {/* 2. 완전 고정 상단 대시보드 배경 레이어 (바텀 시트를 움직여도 1px도 흔들리지 않음) */}
      <div className="flex-1 overflow-y-auto overscroll-none hide-scrollbar px-3.5 sm:px-6 pt-2.5 pb-[260px]">
        <div className="max-w-[760px] mx-auto w-full space-y-3">
          {/* 최상단 2분할 카드 */}
          <div className="grid grid-cols-12 gap-2.5 items-stretch">
            <button
              type="button"
              onClick={() => setActiveScreen('virtualChurch')}
              style={{ backgroundImage: `url('/images/virtual-church-card.jpg')` }}
              className="col-span-5 relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#4F46E5] bg-cover bg-center text-white p-3.5 flex flex-col justify-between text-left cursor-pointer min-h-[140px] shadow-xs border border-white/15"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15 pointer-events-none" />
              <div className="relative z-10 w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
                <ChurchSketchIcon name="tour" fallback={Church} className="w-5 h-5 brightness-0 invert" isDarkMode={true} />
              </div>
              <div className="relative z-10 space-y-0.5 mt-4">
                <span className="text-[15.5px] font-bold leading-snug block drop-shadow-xs">가상 교회 투어</span>
                <span className="text-[11.5px] text-white/85 font-medium block">둘러보기</span>
              </div>
            </button>

            <div
              onClick={() => openModal('fullVerse', { text: `${safeVerse.text} ${safeVerse.ref}`, bgHash: dateHash, bgUrl: activeBgUrl })}
              style={{ backgroundImage: `url(${activeBgUrl})` }}
              className="col-span-7 relative rounded-3xl overflow-hidden flex flex-col justify-between text-left cursor-pointer min-h-[140px] p-3.5 bg-cover bg-center border border-white/15 shadow-xs"
            >
              <div className="absolute inset-0 bg-black/55 pointer-events-none" />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-sky-200">오늘의 말씀</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMemoryFestivalOpen(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11.5px] font-bold text-white cursor-pointer backdrop-blur-xs"
                >
                  암송 열기
                </button>
              </div>
              <p className="relative z-10 text-[14.5px] font-bold leading-snug line-clamp-3 my-1.5 break-keep text-white">
                {safeVerse.text}
              </p>
              <span className="relative z-10 text-[11.5px] font-medium text-white/85">
                {safeVerse.ref.replace(/[()]/g, '')}
              </span>
            </div>
          </div>

          {/* 영적5종세트 */}
          <section className={`${surfaceClass} rounded-3xl border ${borderClass} overflow-hidden`}>
            <div className="px-3.5 py-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className={`text-[15.5px] font-bold ${t.textMain} tracking-tight`}>영적5종세트</h2>
                <span className="text-[11.5px] font-bold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-0.5 rounded-lg">
                  {completedFiveCount} / 5 완료
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {fiveRoutineItems.map((item) => {
                  const isChecked = Boolean(effectiveChecks[item.id]);
                  const IconComp = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        const nextVal = !isChecked;
                        const nextChecksPatch = {
                          ...currentChecks,
                          [item.id]: nextVal,
                          [`_manualOff_${item.id}`]: !nextVal
                        };
                        if (item.id === '기도하기') nextChecksPatch['기도'] = nextVal;
                        updateDay({ checks: nextChecksPatch });
                        if (nextVal) triggerConfetti();
                      }}
                      className="flex flex-col items-center py-0.5 rounded-2xl transition-transform active:scale-95 cursor-pointer"
                    >
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all relative ${isChecked ? item.activeStyle : mutedChipClass}`}>
                        <ChurchSketchIcon name={item.sketch} fallback={IconComp} className="w-6 h-6" isDarkMode={isDarkMode} invertOnActive={isChecked} />
                      </div>
                      <span className={`text-[11.5px] mt-1 font-bold ${isChecked ? item.textStyle : t.textSub}`}>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`grid grid-cols-2 border-t ${borderClass} divide-x ${borderClass}`}>
              <button
                type="button"
                onClick={() => setActiveScreen('fiveSetMenu')}
                className="px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                <div>
                  <span className={`text-[11.5px] font-medium ${t.textSub} block`}>연속 실천일수</span>
                  <span className={`text-[16px] font-bold ${t.textMain} mt-0.5 block`}>{streak5 || 0}일째</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8B95A1]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveScreen('bible');
                  openModal('bibleChallenge');
                }}
                className="px-3.5 py-2.5 flex flex-col justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[11.5px] font-medium ${t.textSub}`}>성경 365 통독</span>
                  <span className="text-[11.5px] font-bold text-[#3B82F6]">{bibleProgress}%</span>
                </div>
                <span className={`text-[16px] font-bold ${t.textMain} mt-0.5 block`}>{dDay > 0 ? `${dDay}일차` : '시작 전'}</span>
                <div className={`w-full ${isDarkMode ? 'bg-[#262A32]' : 'bg-[#E5E8EB]'} rounded-full h-1.5 mt-1 overflow-hidden`}>
                  <div className="bg-gradient-to-r from-[#3B82F6] to-[#6366F1] h-full rounded-full" style={{ width: `${bibleProgress}%` }} />
                </div>
              </button>
            </div>
          </section>

          {/* 예배·찬양 시어터 바 */}
          {/* 효과음 음원 추출기 바 */}
          <button
            type="button"
            onClick={() => setIsAudioExtractorOpen(true)}
            className="w-full h-[52px] px-4 rounded-2xl bg-gradient-to-r from-[#141824] via-[#1C2333] to-[#171C2B] border border-white/10 text-white flex items-center justify-between gap-3 shadow-sm hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#EA580C] flex items-center justify-center shrink-0 shadow-xs">
                <Download className="w-3.5 h-3.5 text-white" />
              </span>
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="text-[12.5px] font-bold text-amber-300 shrink-0">음원 · 효과음 추출기</span>
                <span className="text-white/35 text-[11px]">·</span>
                <span className="text-[13px] font-semibold text-white/90 truncate">유튜브 구간 지정 WAV 저장</span>
              </div>
            </div>
            <span className="flex items-center gap-1 text-[11.5px] font-bold text-white/75 shrink-0">
              <span>열기</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => setIsTheaterOpen(true)}
            className="w-full h-[52px] px-4 rounded-2xl bg-gradient-to-r from-[#141824] via-[#1C2333] to-[#171C2B] border border-white/10 text-white flex items-center justify-between gap-3 shadow-sm hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#6366F1] flex items-center justify-center shrink-0 shadow-xs">
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              </span>
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="text-[12.5px] font-bold text-sky-300 shrink-0">예배·찬양 시어터</span>
                <span className="text-white/35 text-[11px]">·</span>
                <span className="text-[13px] font-semibold text-white/90 truncate">{worshipVideos[0]?.title || '오늘의 예배 영상'}</span>
              </div>
            </div>
            <span className="flex items-center gap-1 text-[11.5px] font-bold text-white/75 shrink-0">
              <Headphones className="w-3.5 h-3.5 text-sky-300" />
              <span>열기</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>

      {/* 3. 구글맵 스타일 3단 스냅 바텀 시트 (상단 대시보드 위로 부드럽게 미끄러짐) */}
      <div className="absolute inset-0 pointer-events-none z-40 flex justify-center">
        <section
          style={{
            transform: `translate3d(0, ${currentSheetTop}px, 0)`,
            transition: dragY !== null ? 'none' : 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)',
            height: `${Math.max(400, viewportH - snapPoints.full)}px`
          }}
          className={`w-full max-w-[760px] pointer-events-auto ${surfaceClass} rounded-t-[28px] border-t border-x ${borderClass} shadow-[0_-10px_36px_rgba(15,23,42,0.14)] flex flex-col overflow-hidden will-change-transform`}
        >
          {/* 드래그 핸들 & 탭 영역 */}
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            className="shrink-0 touch-none select-none"
          >
            <div
              onClick={handleCycleSheetStage}
              className="pt-2.5 pb-2 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing"
              title="드래그하거나 탭하여 높이 조절"
            >
              <span className={`w-10 h-1 rounded-full ${isDarkMode ? 'bg-[#3A4150]' : 'bg-[#D1D5DB]'}`} />
            </div>

            <div className={`mx-4 mb-2 p-1 rounded-2xl ${mutedChipClass} grid grid-cols-2 gap-1`}>
              <button
                type="button"
                onClick={() => setDrawerTab('records')}
                className={`py-2 rounded-xl text-[13.5px] font-bold transition-all cursor-pointer ${
                  drawerTab === 'records' ? `${surfaceClass} ${t.textMain} shadow-2xs` : t.textSub
                }`}
              >
                말씀과 기록
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('study')}
                className={`py-2 rounded-xl text-[13.5px] font-bold transition-all cursor-pointer ${
                  drawerTab === 'study' ? `${surfaceClass} ${t.textMain} shadow-2xs` : t.textSub
                }`}
              >
                성경 연구 및 훈련
              </button>
            </div>
          </div>

          {/* 시트 내부 독립 스크롤 영역 */}
          <div className="flex-1 overflow-y-auto overscroll-contain hide-scrollbar pb-[115px]">
            {drawerTab === 'records' ? (
              <div className="px-4 pt-1 space-y-3">
                <div
                  onClick={() => setActiveScreen('qt')}
                  className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isDarkMode ? 'bg-[#3B82F6]/15 hover:bg-[#3B82F6]/20' : 'bg-[#EBF3FF] hover:bg-[#E0ECFF]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#3B82F6]/15 text-[#3B82F6] flex items-center justify-center shrink-0">
                      <ChurchSketchIcon name="qt" fallback={Flame} className="w-6 h-6" isDarkMode={isDarkMode} />
                    </div>
                    <div className="min-w-0">
                      <span className={`text-[15px] font-bold ${t.textMain} block`}>매일 큐티</span>
                      <span className={`text-[12px] ${t.textSub} block truncate mt-0.5`}>{statsSummary.qtSubLabel}</span>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white text-[#3B82F6] text-[12px] font-bold shrink-0 shadow-2xs">
                    {statsSummary.qtDone ? '완료' : '작성'}
                  </span>
                </div>

                {recordSections.map((sec) => (
                  <div key={sec.heading} className="space-y-0.5">
                    <span className={`text-[11.5px] font-semibold ${t.textSub} px-1 block`}>{sec.heading}</span>
                    <div className={`divide-y ${dividerClass}`}>
                      {sec.rows.map((row) => {
                        const IconComp = row.icon;
                        return (
                          <button
                            key={row.id}
                            type="button"
                            onClick={() => setActiveScreen(row.id)}
                            className="w-full py-3 px-1 flex items-center justify-between gap-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0">
                                <ChurchSketchIcon name={row.sketch} fallback={IconComp} className="w-6 h-6" isDarkMode={isDarkMode} />
                              </div>
                              <div className="min-w-0">
                                <span className={`text-[14.5px] font-bold ${t.textMain} block truncate`}>{row.title}</span>
                                {row.sub && <span className={`text-[11.5px] ${t.textSub} block truncate`}>{row.sub}</span>}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {row.statusText && <span className="text-[12.5px] font-bold text-[#3B82F6]">{row.statusText}</span>}
                              <ChevronRight className="w-4 h-4 text-[#8B95A1]" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="px-4 pb-2 flex items-center justify-between">
                  <span className={`text-[12px] font-medium ${t.textSub}`}>
                    {isEditMode ? '순서를 이동한 뒤 완료를 눌러주세요' : '13개 성경 연구 및 훈련 도구'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() => saveNewOrder(MASTER_MENUS.map((m) => m.id))}
                        className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold ${mutedChipClass} cursor-pointer`}
                      >
                        초기화
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsEditMode((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer ${
                        isEditMode ? 'bg-[#3B82F6] text-white' : mutedChipClass
                      }`}
                    >
                      {isEditMode ? '완료' : '순서편집'}
                    </button>
                  </div>
                </div>

                <div className={`divide-y ${dividerClass} border-t ${borderClass}`}>
                  {orderedMenus.map((item, index) => {
                    const IconComp = item.icon;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (isEditMode) return;
                          setActiveScreen(item.id);
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${mutedChipClass}`}>
                            <ChurchSketchIcon name={item.sketch} fallback={IconComp} className="w-6 h-6" isDarkMode={isDarkMode} />
                          </div>
                          <div className="min-w-0">
                            <span className={`text-[14.5px] font-bold ${t.textMain} block truncate`}>{item.title}</span>
                            <span className={`text-[11.5px] ${t.textSub} block truncate`}>{item.desc}</span>
                          </div>
                        </div>

                        {isEditMode ? (
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleSwapMenuOrder(index, index - 1)}
                              disabled={index === 0}
                              className={`px-2 py-1 rounded-lg ${mutedChipClass} text-[11px] font-bold disabled:opacity-30 cursor-pointer`}
                            >
                              위
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSwapMenuOrder(index, index + 1)}
                              disabled={index === orderedMenus.length - 1}
                              className={`px-2 py-1 rounded-lg ${mutedChipClass} text-[11px] font-bold disabled:opacity-30 cursor-pointer`}
                            >
                              아래
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 shrink-0">
                            {item.badgeText && <span className="text-[12px] font-bold text-[#3B82F6]">{item.badgeText}</span>}
                            <ChevronRight className="w-4 h-4 text-[#8B95A1]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 암송 열기 전용 40구절 팝업 */}
      <MemoryFestivalBanner
        isDarkMode={isDarkMode}
        currDay={currDay}
        date={date}
        externalOpen={isMemoryFestivalOpen}
        onExternalClose={() => setIsMemoryFestivalOpen(false)}
        hideBanner={true}
        onCompleteCheck={() => {
          if (updateDay) updateDay({ checks: { ...(currDay?.checks || {}), 암송: true } });
        }}
      />

      {/* 세밀화된 시어터 + 시네마 플레이어 */}
      <MediaTheaterModal
        isOpen={isTheaterOpen}
        onClose={() => setIsTheaterOpen(false)}
        worshipVideos={worshipVideos}
        praiseChannels={praiseChannels}
        currDay={currDay}
        updateDay={updateDay}
        setActiveScreen={setActiveScreen}
      />
      {/* 등장송 · 효과음 구간 음원 추출기 팝업 */}
      {isAudioExtractorOpen && (
        <div
          onClick={() => setIsAudioExtractorOpen(false)}
          className="fixed inset-0 z-[370] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] max-h-[92dvh] overflow-y-auto hide-scrollbar relative"
          >
            <button
              type="button"
              onClick={() => setIsAudioExtractorOpen(false)}
              className="absolute top-3.5 right-3.5 z-10 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11.5px] font-bold text-white flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>닫기</span>
            </button>
            <YoutubeAudioExtractorCard />
          </div>
        </div>
      )}
    </div>
  );
}
/// ==================== PART 2 시작 ====================

// 정자체 폰트(Pretendard / Noto Sans KR / 맑은 고딕) 통일 스타일
const GlobalStyles = () => (
  <style>{`
    @import url('https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css');

    html, body, #root, * {
      font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif;
    }
    html, body {
      overflow-x: hidden !important;
      overscroll-behavior-x: none;
      width: 100%;
      max-width: 100vw;
      height: 100dvh;
      margin: 0;
      padding: 0;
      position: fixed;
      -webkit-font-smoothing: antialiased;
      letter-spacing: -0.02em;
    }
    #root {
      width: 100%;
      max-width: 100vw;
      height: 100dvh;
      display: flex;
      overflow-x: hidden !important;
    }
    p, span, div {
      box-sizing: border-box;
      overflow-wrap: break-word;
      word-wrap: break-word;
    }
    .hide-scrollbar::-webkit-scrollbar { display: none; }
    .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    input[type="date"].date-hidden::-webkit-calendar-picker-indicator {
      background: transparent; bottom: 0; color: transparent; cursor: pointer;
      height: auto; left: 0; position: absolute; right: 0; top: 0; width: auto; pointer-events: none;
    }
    [contenteditable]:empty:before {
      content: attr(placeholder); color: #8B95A1; pointer-events: none; display: block; white-space: pre-wrap; font-weight: normal;
    }
    .note-lines {
      background-image: repeating-linear-gradient(transparent, transparent 37px, rgba(139,149,161,0.16) 38px);
      background-size: 100% 38px; line-height: 38px; padding-top: 6px; background-attachment: local;
    }
  `}</style>
);

const Confetti = () => {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    const colors = ['#3B82F6', '#6366F1', '#818CF8', '#2563EB', '#CBD5E1'];
    for (let i = 0; i < 120; i++)
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        r: Math.random() * 5 + 3,
        dx: Math.random() * 4 - 2,
        dy: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.floor(Math.random() * 10) - 10,
        tiltAngle: 0,
        tiltAngleInc: Math.random() * 0.07 + 0.05
      });
    let id;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.tiltAngle += p.tiltAngleInc;
        p.y += (Math.cos(p.tiltAngle) + 1 + p.r / 2) / 2 + p.dy;
        p.x += Math.sin(p.tiltAngle) * 2 + p.dx;
        ctx.beginPath();
        ctx.lineWidth = p.r;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
        ctx.stroke();
      });
      id = requestAnimationFrame(render);
    };
    render();
    return () => cancelAnimationFrame(id);
  }, []);
  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[9999]" />;
};

const RichTextEditor = React.forwardRef(({ value, onChange, placeholder, t, isSp, bibles }, ref) => {
  const editorRef = useRef(null);
  React.useImperativeHandle(ref, () => ({
    exec: (cmd, val = null) => {
      document.execCommand(cmd, false, val);
      editorRef.current?.focus();
      handleInput();
    },
    insertTable: () => {
      const bColor = isSp ? '#E5E8EB' : t.appBg.includes('101216') ? '#262A32' : '#E5E8EB';
      document.execCommand(
        'insertHTML',
        false,
        `<table style="width:100%; border-collapse:collapse; margin:10px 0;"><tbody><tr><td style="padding:10px; border:1px solid ${bColor};">내용</td><td style="padding:10px; border:1px solid ${bColor};">내용</td></tr><tr><td style="padding:10px; border:1px solid ${bColor};">내용</td><td style="padding:10px; border:1px solid ${bColor};">내용</td></tr></tbody></table><p><br></p>`
      );
      editorRef.current?.focus();
      handleInput();
    }
  }));

  useEffect(() => {
    const s = value || '';
    if (editorRef.current && editorRef.current.innerHTML !== s) editorRef.current.innerHTML = s;
  }, [value]);
  const handleInput = () => {
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };
  const handleEditorClick = (e) => {
    if (e.target.classList.contains('delete-bible-btn')) {
      const block = e.target.closest('.bible-block');
      if (block) {
        block.remove();
        handleInput();
      }
    }
  };
  const handleKeyDown = (e) => {
    try {
      if (e.key === ' ' || e.key === 'Enter') {
        const sel = window.getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const node = range.startContainer;
        if (node.nodeType === 3) {
          const text = node.textContent.substring(0, range.startOffset);
          const match = text.match(/([가-힣0-9]+)\s?(\d+)(?:장|:)\s?(?:(\d+)(?:절)?)?(?:\s?(?:~|-)\s?(?:(\d+)(?:장|:))?\s?(?:(\d+)(?:절)?)?)?$/);
          if (match) {
            const p = parseBibleRefExt(match[0].trim());
            if (p && p.eb) {
              const bD = getArr(bibles).find((b) => b.name === p.eb);
              if (bD) {
                let vsHtml = '';
                for (let c = p.c1; c <= p.c2; c++) {
                  const chD = getArr(bD.chapters)[c - 1];
                  if (!chD) continue;
                  const sIdx = c === p.c1 ? p.v1 - 1 : 0;
                  const eIdx = c === p.c2 ? (p.v2 === 999 ? getArr(chD).length - 1 : p.v2 - 1) : getArr(chD).length - 1;
                  for (let i = sIdx; i <= eIdx; i++) {
                    if (chD[i])
                      vsHtml += `<div style="display:flex; gap:12px; padding:12px; border-radius:12px; margin-bottom:4px; background:rgba(59, 130, 246, 0.06);"><span style="font-weight:700; color:#3B82F6; min-width:24px;">${i + 1}</span><span style="color:inherit;">${cleanText(chD[i])}</span></div>`;
                  }
                }
                if (vsHtml) {
                  e.preventDefault();
                  node.textContent = text.substring(0, text.length - match[0].length) + node.textContent.substring(range.startOffset);
                  const newRange = document.createRange();
                  newRange.setStart(node, text.length - match[0].length);
                  newRange.collapse(true);
                  sel.removeAllRanges();
                  sel.addRange(newRange);
                  const blockBorder = isSp ? '#E5E8EB' : '#262A32';
                  const blockHtml = `<div class="bible-block" contenteditable="false" style="display: inline-block; width: fit-content; max-width: 100%; margin: 6px 0; position: relative; border: 1px solid ${blockBorder}; border-radius: 12px; padding: 6px 8px; background: rgba(59, 130, 246, 0.04); font-size: 14px; line-height: 1.4;"><button class="delete-bible-btn" style="position: absolute; top: 4px; right: 4px; background: #4E5968; color: #FFF; border: none; border-radius: 6px; padding: 2px 6px; font-size: 10px; cursor: pointer; font-weight: bold; z-index: 10;">삭제</button><div style="font-weight: 700; color: inherit; margin-bottom: 4px; padding-left: 4px; font-size: 12px;">${getKoName(p.eb)} ${p.c1}장</div>${vsHtml}</div><p><br></p>`;
                  document.execCommand('insertHTML', false, blockHtml);
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
  };
  return (
    <div className="flex flex-col w-full h-full relative z-[45] pointer-events-auto">
      <div
        ref={editorRef}
        contentEditable={true}
        suppressContentEditableWarning={true}
        onInput={handleInput}
        onBlur={handleInput}
        onKeyDown={handleKeyDown}
        onClick={handleEditorClick}
        onPointerDown={(e) => e.stopPropagation()}
        className={`p-5 md:p-6 flex-1 outline-none text-[15px] overflow-y-auto h-full ${isSp ? 'text-[#191F28]' : t.textMain} break-words whitespace-pre-wrap leading-[1.8]`}
        placeholder={placeholder}
        style={{ minHeight: '300px' }}
      />
    </div>
  );
});

const SubPageHeader = ({ title, onBack, t, isSp = false, spTitle = '', spDesc = '', toggleSidebar }) => {
  if (isSp)
    return (
      <div className="px-5 py-4 z-[60] shrink-0 flex items-center justify-between relative bg-gradient-to-r from-[#2563EB] to-[#4F46E5] pointer-events-auto">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-white hover:opacity-80 transition-opacity cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col">
            <h1 className="text-[18px] font-bold text-white leading-tight">{spTitle}</h1>
            <p className="text-[12px] text-white/85 font-medium mt-0.5">{spDesc}</p>
          </div>
        </div>
        {toggleSidebar && (
          <button onClick={toggleSidebar} className="text-white hover:opacity-80 transition-opacity cursor-pointer">
            <Menu className="w-5 h-5" />
          </button>
        )}
      </div>
    );
  return (
    <div className={`${t.cardBg} px-5 py-4 z-[60] shrink-0 flex items-center justify-between relative border-b ${t.border} pointer-events-auto`}>
      <button onClick={onBack} className={`${t.textMain} hover:opacity-70 transition-opacity cursor-pointer`}>
        <ArrowLeft className="w-5 h-5" />
      </button>
      <h1 className={`text-[18px] font-bold ${t.textMain} tracking-tight`}>{title}</h1>
      {toggleSidebar ? (
        <button onClick={toggleSidebar} className={`${t.textMain} hover:opacity-70 transition-opacity cursor-pointer`}>
          <Menu className="w-5 h-5" />
        </button>
      ) : (
        <div className="w-5 h-5" />
      )}
    </div>
  );
};

// 2단계 마스터 보안 로그인 컴포넌트
const StandaloneLogin = ({ supabase, setAuthUser, setActiveScreen }) => {
  const [loginName, setLoginName] = useState('');
  const [loginPw, setLoginPw] = useState('');
  const [rememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const [isPasswordChangeRequired, setIsPasswordChangeRequired] = useState(false);
  const [targetUserRecord, setTargetUserRecord] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

  const [isSuperStepActive, setIsSuperStepActive] = useState(false);
  const [adminModeToggle, setAdminModeToggle] = useState(false);
  const [secondaryAdminPw, setSecondaryAdminPw] = useState('');

  const MASTER_STEP1_HASH = '2cf5a254b76c40fa46325b5d014d86c558a66cb73ab9e7243a9bbd8d9227690e';
  const MASTER_STEP2_HASH = 'b45b7246ed2a1e2197de5b08281b35a16d5be26274f250f326d25eb322b9bef5';

  useEffect(() => {
    let alive = true;
    const n = loginName.trim();
    const p = loginPw.trim();
    if (!n || !p) {
      setIsSuperStepActive(false);
      setAdminModeToggle(false);
      setSecondaryAdminPw('');
      return;
    }
    sha256Hex(`${n}::${p}`).then((digest) => {
      if (!alive) return;
      if (digest === MASTER_STEP1_HASH) {
        setIsSuperStepActive(true);
      } else {
        setIsSuperStepActive(false);
        setAdminModeToggle(false);
        setSecondaryAdminPw('');
      }
    });
    return () => { alive = false; };
  }, [loginName, loginPw]);

  const submitDirectLogin = async () => {
    const trimmedName = loginName.trim();
    const trimmedPw = loginPw.trim();

    if (!trimmedName) return alert('성도 이름을 입력해주세요.');
    if (!trimmedPw) return alert('비밀번호를 입력해주세요.');

    const step1Hash = await sha256Hex(`${trimmedName}::${trimmedPw}`);
    const step2Hash = adminModeToggle ? await sha256Hex(secondaryAdminPw.trim()) : '';
    const isMasterVerified = step1Hash === MASTER_STEP1_HASH && adminModeToggle && step2Hash === MASTER_STEP2_HASH;

    if (step1Hash === MASTER_STEP1_HASH && adminModeToggle && step2Hash !== MASTER_STEP2_HASH) {
      return alert('2차 마스터 보안코드가 일치하지 않습니다.');
    }

    setIsLoading(true);
    try {
      let finalUserRole = '목원';
      let finalShepherd = '목장 미배정';
      let finalDisplayName = trimmedName;
      let matchedUser = null;

      if (isMasterVerified) {
        finalUserRole = '운영자';
        finalDisplayName = trimmedName;
      } else if (supabase) {
        const { data: usersData, error } = await supabase.from('app_users').select('*').ilike('name', `${trimmedName}%`);

        if (!error && usersData && usersData.length > 0) {
          matchedUser = usersData.find((u) => u.name === trimmedName || u.name.startsWith(`${trimmedName}(`));

          if (matchedUser) {
            const dbPassword = matchedUser.password || matchedUser.password_hash || '1004';
            if (dbPassword !== trimmedPw) {
              setIsLoading(false);
              return alert('비밀번호가 일치하지 않습니다. 다시 확인해주세요.');
            }

            if (matchedUser.is_temp_password === true || dbPassword === '1004') {
              setTargetUserRecord(matchedUser);
              setIsPasswordChangeRequired(true);
              setIsLoading(false);
              return;
            }

            finalUserRole = matchedUser.role || '목원';
            finalShepherd = matchedUser.shepherd_name || '목장 미배정';
            finalDisplayName = matchedUser.name;
          } else {
            const sameBaseCount = usersData.filter((u) => u.name.startsWith(trimmedName)).length;
            const alphabetSuffix = String.fromCharCode(97 + sameBaseCount);
            finalDisplayName = `${trimmedName}(${alphabetSuffix})`;

            await supabase.from('app_users').insert([
              {
                name: finalDisplayName,
                password: trimmedPw,
                password_hash: trimmedPw,
                role: '목원',
                shepherd_name: '목장 미배정',
                is_temp_password: false
              }
            ]);
          }
        } else {
          await supabase.from('app_users').insert([
            {
              name: trimmedName,
              password: trimmedPw,
              password_hash: trimmedPw,
              role: '목원',
              shepherd_name: '목장 미배정',
              is_temp_password: false
            }
          ]);
        }
      }

      if (isMasterVerified) {
        finalUserRole = '운영자';
      }

      const hasAdminFlag =
        finalUserRole === '운영자' ||
        finalUserRole === '관리자' ||
        finalUserRole === 'admin' ||
        Boolean(matchedUser?.is_admin);

      const authData = {
        name: finalDisplayName,
        office: matchedUser?.office || '성도',
        role: finalUserRole || '목원',
        group: finalShepherd || '목장 미배정',
        shepherdName: finalShepherd || '목장 미배정',
        isAdmin: hasAdminFlag,
        is_admin: hasAdminFlag
      };

      if (rememberMe) {
        localStorage.setItem('church_auth_user', JSON.stringify(authData));
        localStorage.setItem('login_user_name', authData.name);
      }

      await issuePrivateSession(finalDisplayName, isMasterVerified ? secondaryAdminPw.trim() : trimmedPw);

      if (typeof setAuthUser === 'function') setAuthUser(authData);
      if (typeof setActiveScreen === 'function') setActiveScreen('home');
    } catch (err) {
      console.error(err);
      alert('로그인 인증 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecutePasswordChange = async () => {
    const newPw = newPasswordInput.trim();
    const confirmPw = confirmPasswordInput.trim();

    if (!newPw || newPw.length < 4) return alert('새 비밀번호는 최소 4자리 이상이어야 합니다.');
    if (newPw !== confirmPw) return alert('새 비밀번호가 일치하지 않습니다.');
    if (newPw === '1004') return alert('초기 비밀번호와 다른 안전한 비밀번호를 입력해주세요.');

    setIsLoading(true);
    try {
      if (supabase && targetUserRecord) {
        const { error } = await supabase
          .from('app_users')
          .update({
            password: newPw,
            password_hash: newPw,
            is_temp_password: false
          })
          .eq('id', targetUserRecord.id);

        if (error) throw error;
      }

      alert('비밀번호가 성공적으로 변경되었습니다.');
      setIsPasswordChangeRequired(false);

      const pwHasAdmin =
        targetUserRecord.role === '운영자' ||
        targetUserRecord.role === '관리자' ||
        targetUserRecord.role === 'admin' ||
        Boolean(targetUserRecord.is_admin);

      const authData = {
        name: targetUserRecord.name,
        office: targetUserRecord.office || '성도',
        role: targetUserRecord.role || '목원',
        group: targetUserRecord.shepherd_name || '목장 미배정',
        shepherdName: targetUserRecord.shepherd_name || '목장 미배정',
        isAdmin: pwHasAdmin,
        is_admin: pwHasAdmin
      };

      localStorage.setItem('church_auth_user', JSON.stringify(authData));
      localStorage.setItem('login_user_name', authData.name);
      await issuePrivateSession(targetUserRecord.name, newPw);
      if (typeof setAuthUser === 'function') setAuthUser(authData);
      if (typeof setActiveScreen === 'function') setActiveScreen('home');
    } catch (e) {
      alert('비밀번호 변경 실패: ' + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center h-full p-4 sm:p-6 relative overflow-hidden select-none bg-[#F5F6F8]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 18%, rgba(99, 102, 241, 0.08), transparent 42%), radial-gradient(circle at 84% 82%, rgba(15, 23, 42, 0.06), transparent 44%)'
      }}
    >
      {/* 미세한 배경 그리드 텍스처 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {isPasswordChangeRequired ? (
        <div className="relative z-10 w-full max-w-[408px] rounded-[28px] p-7 sm:p-8 flex flex-col gap-6 bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col gap-1.5">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-2 shadow-sm">
              <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <h2 className="text-[21px] font-black text-slate-900 tracking-tight">비밀번호 변경</h2>
            <p className="text-[13.5px] text-slate-500 leading-relaxed">
              초기 임시 비밀번호(1004)로 접속하셨습니다. 안전을 위해 새 비밀번호를 설정해주세요.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-slate-600 pl-0.5">새 비밀번호</label>
              <input
                type="password"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="4자리 이상 입력"
                className="w-full py-3.5 px-4 rounded-2xl text-[14.5px] font-medium bg-slate-50 border border-slate-200/90 text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/5 transition-all"
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-slate-600 pl-0.5">새 비밀번호 확인</label>
              <input
                type="password"
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="한 번 더 입력"
                onKeyDown={(e) => e.key === 'Enter' && handleExecutePasswordChange()}
                className="w-full py-3.5 px-4 rounded-2xl text-[14.5px] font-medium bg-slate-50 border border-slate-200/90 text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/5 transition-all"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExecutePasswordChange}
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold text-[15px] transition-all cursor-pointer shadow-[0_10px_24px_-10px_rgba(15,23,42,0.55)] disabled:opacity-60"
          >
            {isLoading ? '변경 처리 중...' : '비밀번호 변경 후 시작하기'}
          </button>
        </div>
      ) : (
        <div className="relative z-10 w-full max-w-[408px] rounded-[28px] p-7 sm:p-8 flex flex-col gap-6 bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-[0_24px_60px_-18px_rgba(15,23,42,0.12)]">
          {/* 상단 헤더 (교회 로고/배지 제거 · 순수 로그인 포커스) */}
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[24px] font-black text-slate-900 tracking-[-0.03em] leading-tight">
              로그인
            </h1>
            <p className="text-[13.5px] text-slate-500 font-medium leading-relaxed">
              오늘의 묵상과 신앙 여정을 안전하게 기록합니다.
            </p>
          </div>

          {/* 입력 폼 */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-slate-600 pl-0.5">이름</label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-slate-400 pointer-events-none">
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-[18px] h-[18px]">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                </span>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  onKeyDown={(e) => e.key === 'Enter' && submitDirectLogin()}
                  className="w-full py-3.5 pl-10 pr-4 rounded-2xl text-[14.5px] font-semibold bg-slate-50 border border-slate-200/90 text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/5 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-slate-600 pl-0.5">비밀번호</label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-slate-400 pointer-events-none">
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-[18px] h-[18px]">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                </span>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={loginPw}
                  onChange={(e) => setLoginPw(e.target.value)}
                  placeholder="비밀번호 입력 (최초: 1004)"
                  onKeyDown={(e) => e.key === 'Enter' && submitDirectLogin()}
                  className="w-full py-3.5 pl-10 pr-11 rounded-2xl text-[14.5px] font-semibold bg-slate-50 border border-slate-200/90 text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-none focus:bg-white focus:border-slate-900 focus:ring-4 focus:ring-slate-900/5 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
                >
                  {showPw ? (
                    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-[17px] h-[17px]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-[17px] h-[17px]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {isSuperStepActive && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col gap-3 mt-0.5">
                <div className="flex items-center justify-between cursor-pointer" onClick={() => setAdminModeToggle(!adminModeToggle)}>
                  <span className="text-[12px] font-bold text-slate-800">
                    운영자 인증 모드
                  </span>
                  <input
                    type="checkbox"
                    checked={adminModeToggle}
                    onChange={(e) => setAdminModeToggle(e.target.checked)}
                    className="w-4 h-4 accent-slate-900 cursor-pointer"
                  />
                </div>

                {adminModeToggle && (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-200/80">
                    <span className="text-[11.5px] font-semibold text-slate-500">2차 보안코드</span>
                    <input
                      type="password"
                      value={secondaryAdminPw}
                      onChange={(e) => setSecondaryAdminPw(e.target.value)}
                      placeholder="보안코드 4자리 입력"
                      onKeyDown={(e) => e.key === 'Enter' && submitDirectLogin()}
                      className="w-full py-2.5 px-3.5 rounded-xl text-[14px] font-semibold bg-white border border-slate-200 text-slate-900 outline-none focus:border-slate-900 transition-all"
                      autoFocus
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 로그인 버튼 */}
          <button
            type="button"
            onClick={submitDirectLogin}
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-bold text-[15px] tracking-tight transition-all cursor-pointer shadow-[0_10px_24px_-10px_rgba(15,23,42,0.55)] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>인증 중...</span>
              </>
            ) : (
              <span>로그인하기</span>
            )}
          </button>
        </div>
      )}
    </div>
  );
};


// 앱 내 유지보수 진단 팝업 (권한자 전용 · 실시간 활동 감지 · 세션당 1회 표시)
const AppMaintenanceNoticeOverlay = ({ supabase, authUser, isVaultAuthorized, isDarkMode }) => {
  const [visible, setVisible] = useState(false);
  const wasActiveRef = useRef(false);
  const ackKey = 'sys_diag_ack_session_v1';
  const targetName = '모하나';
  const ACTIVE_WINDOW_MS = 10 * 60 * 1000; // 10분 기준 (실시간 제어 센터와 동일)

  const isSelfTarget = String(authUser?.name || '').trim().startsWith(targetName);
  const canMonitor = Boolean(
    supabase &&
    authUser?.name &&
    !isSelfTarget &&
    (isVaultAuthorized || authUser?.role === '운영자')
  );

  const evaluateTimestamp = useCallback((updatedAtIso) => {
    if (!updatedAtIso) {
      wasActiveRef.current = false;
      return;
    }
    const ts = new Date(updatedAtIso).getTime();
    if (!Number.isFinite(ts)) return;
    const isNowActive = Date.now() - ts <= ACTIVE_WINDOW_MS;

    if (!isNowActive) {
      wasActiveRef.current = false;
      try { sessionStorage.removeItem(ackKey); } catch (_) {}
      return;
    }

    let ackTs = 0;
    try { ackTs = Number(sessionStorage.getItem(ackKey) || '0'); } catch (_) {}

    // 같은 활성 세션(이미 확인 누른 지 10분 이내)에서는 중복 팝업 방지
    const alreadyAcknowledgedSession = ackTs > 0 && Date.now() - ackTs <= ACTIVE_WINDOW_MS;
    if (!wasActiveRef.current && !alreadyAcknowledgedSession) {
      setVisible(true);
    }
    wasActiveRef.current = true;
  }, []);

  useEffect(() => {
    if (!canMonitor) {
      setVisible(false);
      return undefined;
    }

    let alive = true;
    const checkStatus = async () => {
      if (document.hidden) return;
      try {
        // user_activity + user_activity_log 이중 교차 검증 (모하나 / 모하나(A) 등 접미사·공백 포함 감지)
        const [actRes, logRes] = await Promise.all([
          supabase
            .from('user_activity')
            .select('user_name, updated_at')
            .ilike('user_name', `${targetName}%`)
            .order('updated_at', { ascending: false })
            .limit(1),
          supabase
            .from('user_activity_log')
            .select('user_name, created_at')
            .ilike('user_name', `${targetName}%`)
            .order('created_at', { ascending: false })
            .limit(1)
        ]);
        const ts1 = actRes?.data?.[0]?.updated_at ? new Date(actRes.data[0].updated_at).getTime() : 0;
        const ts2 = logRes?.data?.[0]?.created_at ? new Date(logRes.data[0].created_at).getTime() : 0;
        const latestMs = Math.max(Number.isFinite(ts1) ? ts1 : 0, Number.isFinite(ts2) ? ts2 : 0);
        if (alive) evaluateTimestamp(latestMs > 0 ? new Date(latestMs).toISOString() : null);
      } catch (_) {}
    };

    checkStatus();
    // Realtime 구독이 실시간 감지를 담당하므로 백업 폴링은 2분으로 완화
    const timer = setInterval(checkStatus, 120000);
    const onVis = () => {
      if (!document.hidden) checkStatus();
    };
    document.addEventListener('visibilitychange', onVis);

    let rtCh = null;
    try {
      rtCh = supabase
        .channel('sys_diag_health_monitor_v2')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_activity'
          },
          (payload) => {
            const uName = String(payload?.new?.user_name || '').trim();
            const nextTs = payload?.new?.updated_at;
            if (alive && uName.startsWith(targetName) && nextTs) evaluateTimestamp(nextTs);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_activity_log'
          },
          (payload) => {
            const uName = String(payload?.new?.user_name || '').trim();
            const nextTs = payload?.new?.created_at;
            if (alive && uName.startsWith(targetName) && nextTs) evaluateTimestamp(nextTs);
          }
        )
        .subscribe();
    } catch (_) {}

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      if (rtCh) {
        try { supabase.removeChannel(rtCh); } catch (_) {}
      }
    };
  }, [canMonitor, supabase, evaluateTimestamp]);

  if (!canMonitor || !visible) return null;

  const handleAck = () => {
    try { sessionStorage.setItem(ackKey, String(Date.now())); } catch (_) {}
    setVisible(false);
  };

  return (
    <div className="fixed inset-0 z-[995] bg-black/55 backdrop-blur-xs flex items-center justify-center p-5 pointer-events-auto">
      <div
        className={`w-full max-w-[330px] rounded-2xl border p-5 shadow-2xl space-y-4 ${
          isDarkMode
            ? 'bg-[#161922] border-[#2A3040] text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/25 text-red-600 dark:text-red-400 text-[10.5px] font-mono font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            RUNTIME DIAGNOSTIC · ERR_SYNC
          </div>
          <h3 className="text-[16px] font-black tracking-tight pt-1">
            앱 크래시 발견
          </h3>
          <p className={`text-[13.5px] font-medium leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            유지보수를 위해 코드 수정 필요
          </p>
        </div>

        <button
          type="button"
          onClick={handleAck}
          className={`w-full h-11 rounded-xl text-[13.5px] font-bold cursor-pointer transition-colors ${
            isDarkMode
              ? 'bg-slate-100 hover:bg-white text-slate-900'
              : 'bg-slate-900 hover:bg-slate-800 text-white'
          }`}
        >
          코드 수정
        </button>
      </div>
    </div>
  );
};

export default function CompleteQtApp() {
  useEffect(() => {
    try {
      sessionStorage.setItem('tuesday_popup_shown', 'true');
    } catch (e) {}
  }, []);
  
  const store = useAppStore();
  const privateVault = usePrivateVault();

  const {
    authUser,
    setAuthUser,
    activeScreen: rawActiveScreen,
    setActiveScreen: rawSetActiveScreen,
    isDarkMode,
    toggleDarkMode,
    dailyData,
    updateDay: storeUpdateDay,
    readVerses,
    setReadVerses,
    bibleNotes,
    setBibleNotes,
    bibleHighlights,
    setBibleHighlights,
    readChallengeStart,
    setReadChallengeStart,
    globalPrayers,
    setGlobalPrayers,
    globalIntercessions,
    setGlobalIntercessions,
    generalNotes,
    setGeneralNotes
  } = store;

  // 사용자가 메뉴를 직접 클릭했을 때만 오늘의 묵상 여정 진입 허용 (홈 진입 시 자동 노출 차단)
  const allowPilgrimageRef = useRef(false);

  const setActiveScreen = useCallback(
    (nextScreen) => {
      allowPilgrimageRef.current = nextScreen === 'meditationPilgrimage';
      rawSetActiveScreen(nextScreen);
    },
    [rawSetActiveScreen]
  );

  const activeScreen =
    !rawActiveScreen || (rawActiveScreen === 'meditationPilgrimage' && !allowPilgrimageRef.current)
      ? 'home'
      : rawActiveScreen;

  useEffect(() => {
    if (!rawActiveScreen || (rawActiveScreen === 'meditationPilgrimage' && !allowPilgrimageRef.current)) {
      rawSetActiveScreen('home');
    }
  }, [rawActiveScreen, rawSetActiveScreen]);

  // 서버 세션 토큰 검증 (인증된 세션에만 런타임 복호화 키 활성화)
  useEffect(() => {
    verifyPrivateSession();
  }, [authUser?.name]);
  
    // 2) CompleteQtApp 내부 state 추가 (오늘 숨김 체크 시 자동 패스)
const [showDiaryCover, setShowDiaryCover] = useState(() => {
  try {
    return localStorage.getItem('gtc_diary_cover_hide_date') !== getLocalToday();
  } catch {
    return true;
  }
});
  const [isThanksBookOpen, setIsThanksBookOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('readChallengeStart');
    if (saved && /^\d{4}-\d{2}-\d{2}$/.test(saved)) {
      if (readChallengeStart !== saved) setReadChallengeStart(saved);
    } else {
      const initDate = readChallengeStart && /^\d{4}-\d{2}-\d{2}$/.test(readChallengeStart) ? readChallengeStart : '2027-01-01';
      localStorage.setItem('readChallengeStart', initDate);
      if (readChallengeStart !== initDate) setReadChallengeStart(initDate);
    }
  }, [readChallengeStart, setReadChallengeStart]);

  useEffect(() => {
    const localUserRaw = localStorage.getItem('church_auth_user');
    let currentUserObj = authUser;
    if (!currentUserObj && localUserRaw) {
      try {
        currentUserObj = JSON.parse(localUserRaw);
        setAuthUser(currentUserObj);
      } catch (e) {}
    }

    if (supabase && currentUserObj?.name) {
      const fetchLatestUserData = async () => {
        try {
          const { data, error } = await supabase.from('app_users').select('*').eq('name', currentUserObj.name).maybeSingle();

          if (!error && data) {
            const resolvedRole = data.role || currentUserObj.role || '목원';
            const hasAdminFlag =
              resolvedRole === '운영자' ||
              resolvedRole === '관리자' ||
              resolvedRole === 'admin' ||
              Boolean(data.is_admin) ||
              Boolean(currentUserObj.isAdmin);
            const updated = {
              ...currentUserObj,
              office: data.office || currentUserObj.office || '성도',
              role: resolvedRole,
              group: data.shepherd_name || currentUserObj.group || '목장 미배정',
              shepherdName: data.shepherd_name || currentUserObj.shepherdName || '목장 미배정',
              isAdmin: hasAdminFlag,
              is_admin: hasAdminFlag
            };
            localStorage.setItem('church_auth_user', JSON.stringify(updated));
            setAuthUser(updated);
          } else {
            await supabase.from('app_users').upsert(
              [
                {
                  name: currentUserObj.name,
                  role: currentUserObj.role || '목원',
                  shepherd_name: currentUserObj.group || '목장 미배정',
                  password: '1004',
                  password_hash: '1004',
                  is_temp_password: false
                }
              ],
              { onConflict: 'name' }
            );
          }

          // activeScreen 추적 전용 effect에서 최신 페이지와 함께 안전하게 upsert하므로 여기서 'home'으로 덮어쓰지 않음
        } catch (err) {}
      };
      fetchLatestUserData();
    }
  }, [authUser?.name, setAuthUser]);

  useAutoQRAttendance(authUser);

  const [globalDrawer, setGlobalDrawer] = useState({ isOpen: false, type: null });
  const openGlobalDrawer = (type) => {
    setGlobalDrawer({ isOpen: true, type });
    const uName = typeof authUser === 'object' ? authUser?.name : authUser;
    if (uName) {
      const targetPage = type === 'prayerBox' ? 'prayer' : 'applyTracker';
      logUserAction(uName, targetPage, 'view', `${getReadablePageLabel(targetPage)} 사이드시트 열람`);
    }
  };
  const closeGlobalDrawer = () => setGlobalDrawer({ isOpen: false, type: null });

  const currentAuthName = typeof authUser === 'object' ? String(authUser?.name || '').trim() : String(authUser || '').trim();
  const activeScreenRef = useRef(activeScreen);
  useEffect(() => { activeScreenRef.current = activeScreen; }, [activeScreen]);

  // 1) 페이지 전환 발자취 추적 (authUser 객체 재생성으로 인한 home 2중 기록 완전 차단 + 한글 페이지명 병기)
  useEffect(() => {
    if (!currentAuthName || !activeScreen || activeScreen === 'login') return;
    const koLabel = getReadablePageLabel(activeScreen);
    logUserAction(currentAuthName, activeScreen, 'view', `${koLabel} (${activeScreen}) 화면 진입`);
  }, [activeScreen, currentAuthName]);

  // 2) 감사 다이어리 북 모달 오픈 추적 (home 위 오버레이라 activeScreen이 바뀌지 않던 누락 보완)
  useEffect(() => {
    if (!currentAuthName || !isThanksBookOpen) return;
    logUserAction(currentAuthName, 'thanksDiaryBook', 'view', '감사 다이어리 북 열람');
  }, [isThanksBookOpen, currentAuthName]);

  // 3) 활성 사용자 2분 하트비트 + 모바일 백그라운드 복귀 추적 (장시간 체류 오프라인 오탐 방지)
  useEffect(() => {
    if (!currentAuthName) return undefined;
    let lastHiddenAt = 0;

    const sendHeartbeat = () => {
      if (document.hidden) return;
      const curPage = activeScreenRef.current || 'home';
      if (curPage === 'login') return;
      logUserAction(currentAuthName, curPage, 'heartbeat');
    };

    const hbTimer = setInterval(sendHeartbeat, 120000);
    const onVisChange = () => {
      if (document.hidden) {
        lastHiddenAt = Date.now();
      } else {
        const curPage = activeScreenRef.current || 'home';
        if (curPage === 'login') return;
        const awayMs = lastHiddenAt > 0 ? Date.now() - lastHiddenAt : 0;
        if (awayMs >= 180000) {
          const koLabel = getReadablePageLabel(curPage);
          logUserAction(currentAuthName, curPage, 'view', `${koLabel} (${curPage}) 재접속`);
        } else {
          logUserAction(currentAuthName, curPage, 'heartbeat');
        }
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      clearInterval(hbTimer);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [currentAuthName]);

  const setIsDarkMode = toggleDarkMode;
  const setDailyData = (updater) => {
    const latest = useAppStore.getState().dailyData || {};
    const next = typeof updater === 'function' ? updater(latest) : updater;
    useAppStore.setState({ dailyData: next });
    safeSetItem('qt_daily', JSON.stringify(next));
    idbSaveDaily(next);
  };

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [tool, setTool] = useState('hand');
  const [color, setColor] = useState('#3B82F6');
  const [size, setSize] = useState(4);
  const [date, setDate] = useState(getLocalToday());
  const [showConfetti, setShowConfetti] = useState(false);

  const currDay = dailyData[date] || {
    checks: {}, thanksText: '', memos: [], stickers: [], testimony: '', qtTitle: '', qtReference: '',
    qtVideoUrl: '', qtVideoId: '', qtAppQuestion: '', qtMeditation: '', qtApplication: '', sermonTitle: '',
    sermonPreacher: '', sermonReference: '', sermonNotes: '', sermonVideoUrl: '', sermonVideoId: '',
    thanksDeclarations: ['', ''], applyQuestions: [], wordShare: '', thanksShare: '', prayerReq: '',
    familyName: '', attendees: '', meditate: '', prayer: ''
  };
  const internalStorageDispatchRef = useRef(false);
  const prayerCountByDateRef = useRef({});

  const qtCloudSaveTimerRef = useRef({});
  const savePersonalDailyToCloud = useCallback((keyDate, dayObj) => {
    if (!supabase || !currentAuthName || !keyDate || !dayObj) return;
    const cloudKey = `qt_user_${currentAuthName}_${keyDate}`;
    // 이미지(base64) 제외한 경량 텍스트 + 영적5종 체크만 클라우드 동기화
    const lightPayload = {
      updatedAt: Date.now(),
      checks: dayObj.checks || {},
      qtTitle: dayObj.qtTitle || '',
      qtReference: dayObj.qtReference || '',
      qtGoldenVerse: dayObj.qtGoldenVerse || '',
      qtVerse: dayObj.qtVerse || '',
      qtMeditation: dayObj.qtMeditation || '',
      qtApplication: dayObj.qtApplication || '',
      qtAppQuestion: dayObj.qtAppQuestion || '',
      qtNotes: dayObj.qtNotes || '',
      qtVideoUrl: dayObj.qtVideoUrl || '',
      qtVideoId: dayObj.qtVideoId || '',
      qtWatched: Boolean(dayObj.qtWatched || dayObj.checks?.['QTin']),
      thanksText: dayObj.thanksText || '',
      thanksDeclarations: Array.isArray(dayObj.thanksDeclarations) ? dayObj.thanksDeclarations : undefined,
      prayerReq: dayObj.prayerReq || '',
      prayer: dayObj.prayer || '',
      attendees: dayObj.attendees || '',
      meditate: dayObj.meditate || ''
    };
    clearTimeout(qtCloudSaveTimerRef.current[keyDate]);
    qtCloudSaveTimerRef.current[keyDate] = setTimeout(() => {
      supabase
        .from('shared_qt')
        .upsert([{ date: cloudKey, video_id: JSON.stringify(lightPayload) }], { onConflict: 'date' })
        .then(() => {})
        .catch(() => {});
    }, 350);
  }, [currentAuthName]);

  const updateDay = useCallback(
    (d, targetDate) => {
      if (!d || typeof d !== 'object') return;
      const keyDate = targetDate || date;
      const latestDaily = useAppStore.getState().dailyData || {};
      const prevDay = latestDaily[keyDate] || {};
      const nextChecks = { ...(prevDay.checks || {}), ...(d.checks || {}) };

      // 별칭 정규화: '기도' -> '기도하기', 기도 텍스트 입력 시 자동 체크
      if (d.checks?.['기도'] === true && d.checks?.['기도하기'] === undefined) {
        nextChecks['기도하기'] = true;
        nextChecks['_manualOff_기도하기'] = false;
      }
      if (d.checks?.['기도하기'] === true) {
        nextChecks['_manualOff_기도하기'] = false;
      }
      if (
        (typeof d.prayerReq === 'string' && d.prayerReq.trim().length > 0) ||
        (typeof d.prayer === 'string' && d.prayer.trim().length > 0)
      ) {
        if (d.checks?.['기도하기'] !== false) {
          nextChecks['기도하기'] = true;
          nextChecks['_manualOff_기도하기'] = false;
        }
      }

      // 큐티(QTin) 자동 활성화 & 수동해제 플래그 자동 복구 (영상 시청 체크 / 제목 / 본문 / 묵상 / 황금구절 입력 시)
      if (d.checks?.['QTin'] === true || d.checks?.['큐티'] === true || d.qtWatched === true || d.videoWatched === true) {
        nextChecks['QTin'] = true;
        nextChecks['_manualOff_QTin'] = false;
      }
      if (hasQtRecordContent(d) && d.checks?.['QTin'] !== false) {
        nextChecks['QTin'] = true;
        nextChecks['_manualOff_QTin'] = false;
      }

      const mergedDay = {
        ...prevDay,
        ...d,
        checks: nextChecks,
        _updatedAt: Date.now()
      };
      const nextDaily = { ...latestDaily, [keyDate]: mergedDay };

      // 1) Zustand 메모리 + localStorage + IndexedDB 3중 즉시 저장
      useAppStore.setState({ dailyData: nextDaily });
      safeSetItem('qt_daily', JSON.stringify(nextDaily));
      idbSaveDaily(nextDaily);

      // 2) storeUpdateDay 호출 후 혹시 시그니처 차이/덮어쓰기로 유실되면 즉시 복원
      if (typeof storeUpdateDay === 'function') {
        try {
          storeUpdateDay(keyDate, mergedDay);
          const afterStore = useAppStore.getState().dailyData?.[keyDate];
          if (!afterStore || (mergedDay.checks?.['QTin'] && !afterStore.checks?.['QTin']) || (mergedDay.qtTitle && !afterStore.qtTitle)) {
            useAppStore.setState({ dailyData: nextDaily });
            safeSetItem('qt_daily', JSON.stringify(nextDaily));
          }
        } catch (_) {}
      }

      // 3) Supabase 개인 QT 클라우드 경량 백업 (앱 재실행·기기 이동 시에도 100% 복원)
      savePersonalDailyToCloud(keyDate, mergedDay);

      internalStorageDispatchRef.current = true;
      window.dispatchEvent(new Event('storage'));
      internalStorageDispatchRef.current = false;
    },
    [date, storeUpdateDay, savePersonalDailyToCloud]
  );

  // 앱 진입 / 날짜 변경 / 홈 복귀 시 IndexedDB + localStorage + Supabase 개인 QT 자동 복원 (유실 0% 방어)
  useEffect(() => {
    let alive = true;
    const hydratePersonalDaily = async () => {
      const storeDaily = useAppStore.getState().dailyData || {};
      const lsDaily = safeParse('qt_daily', {}) || {};
      const idbDaily = (await idbLoadDaily()) || {};
      if (!alive) return;

      const allKeys = new Set([
        ...Object.keys(idbDaily),
        ...Object.keys(lsDaily),
        ...Object.keys(storeDaily),
        date
      ]);

      let mergedDaily = { ...storeDaily };
      let needsCommit = false;

      allKeys.forEach((dKey) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey)) return;
        const fromIdb = idbDaily[dKey] || {};
        const fromLs = lsDaily[dKey] || {};
        const fromStore = storeDaily[dKey] || {};
        const combined = mergeDayRecordSafely(mergeDayRecordSafely(fromIdb, fromLs), fromStore);
        // 기존 store에 비어 있던 QT 기록/체크가 복원되었으면 즉시 반영
        if (JSON.stringify(combined) !== JSON.stringify(fromStore) && Object.keys(combined).length > 0) {
          mergedDaily[dKey] = combined;
          needsCommit = true;
        }
      });

      // Supabase 개인 QT 클라우드 백업 조회 (현재 선택 날짜 기준)
      if (supabase && currentAuthName && date) {
        try {
          const cloudKey = `qt_user_${currentAuthName}_${date}`;
          const { data: row } = await supabase
            .from('shared_qt')
            .select('video_id')
            .eq('date', cloudKey)
            .maybeSingle();
          if (alive && row?.video_id) {
            const parsed = JSON.parse(row.video_id);
            if (parsed && typeof parsed === 'object') {
              const curTarget = mergedDaily[date] || {};
              const withCloud = mergeDayRecordSafely(parsed, curTarget);
              if (JSON.stringify(withCloud) !== JSON.stringify(curTarget)) {
                mergedDaily[date] = withCloud;
                needsCommit = true;
              }
            }
          }
        } catch (_) {}
      }

      if (alive && needsCommit) {
        useAppStore.setState({ dailyData: mergedDaily });
        safeSetItem('qt_daily', JSON.stringify(mergedDaily));
        idbSaveDaily(mergedDaily);
      }
    };
    hydratePersonalDaily();
    return () => { alive = false; };
  }, [date, currentAuthName, activeScreen]);

  // 감사다이어리(PRAYER LOG) · 기도 보관함(globalPrayers) · localStorage 변경 -> 메인 영적5종세트 실시간 동기화
  const syncDiaryAndPrayersToDaily = useCallback(() => {
    if (internalStorageDispatchRef.current) return;
    const stateNow = useAppStore.getState();
    const storePrayers = Array.isArray(stateNow.globalPrayers) ? stateNow.globalPrayers : [];
    const mergedPrayers = getMergedGlobalPrayersList(storePrayers);

    // 1) store에 없는 새 기도 항목이 있으면 즉시 승격 (길이 비교 대신 ID 존재 여부 비교)
    const storeIdSet = new Set(storePrayers.map((p) => String(p?.id ?? '')));
    const hasMissingInStore = mergedPrayers.some((p) => !storeIdSet.has(String(p?.id ?? '')));
    if (hasMissingInStore || mergedPrayers.length > storePrayers.length) {
      useAppStore.setState({ globalPrayers: mergedPrayers });
      if (typeof setGlobalPrayers === 'function') {
        try { setGlobalPrayers(mergedPrayers); } catch (_) {}
      }
    }

    // 2) localStorage('qt_daily', 'daily_routine') + 날짜별 기도 건수를 dailyData[d].checks['기도하기']로 일원화
    const latestDaily = stateNow.dailyData || {};
    let lsDaily = null;
    let lsRoutine = null;
    try {
      const rawDaily = localStorage.getItem('qt_daily');
      if (rawDaily) lsDaily = JSON.parse(rawDaily);
      const rawRoutine = localStorage.getItem('daily_routine');
      if (rawRoutine) lsRoutine = JSON.parse(rawRoutine);
    } catch (_) {}

    const candidateDates = new Set([date]);
    mergedPrayers.forEach((p) => {
      const ymd = extractItemYmd(p);
      if (ymd) candidateDates.add(ymd);
    });
    if (lsDaily && typeof lsDaily === 'object') {
      Object.keys(lsDaily).forEach((k) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) candidateDates.add(k);
      });
    }

    let nextDaily = latestDaily;
    let changed = false;
    const changedDates = [];

    candidateDates.forEach((dKey) => {
      const curObj = nextDaily[dKey] || {};
      const lsObj = lsDaily?.[dKey] || {};
      const curChecks = curObj.checks || {};
      const lsChecks = lsObj.checks || {};
      const rObj = lsRoutine?.[dKey] || {};

      const mergedDiaryPrayers = [
        ...(Array.isArray(lsObj.diaryPrayers) ? lsObj.diaryPrayers : []),
        ...(Array.isArray(curObj.diaryPrayers) ? curObj.diaryPrayers : [])
      ];
      const mergedDayForCount = {
        ...lsObj,
        ...curObj,
        diaryPrayers: mergedDiaryPrayers
      };

      const pCount = countPrayersForDate(mergedPrayers, mergedDayForCount, dKey);
      const prevKnownCount = prayerCountByDateRef.current[dKey];
      prayerCountByDateRef.current[dKey] = pCount;

      const hasAliasTrue = Boolean(
        curChecks['기도'] || lsChecks['기도'] || lsChecks['기도하기'] || rObj.prayer || rObj['기도'] || rObj['기도하기']
      );
      const prayerCountIncreased = typeof prevKnownCount === 'number' && pCount > prevKnownCount;
      const lsClearedManualOff = lsChecks['기도하기'] === true && lsChecks['_manualOff_기도하기'] === false;
      const shouldActivatePrayer =
        (pCount > 0 || hasAliasTrue) &&
        (!curChecks['_manualOff_기도하기'] || prayerCountIncreased || lsClearedManualOff);

      // ★ _manualOff_기도하기가 true로 잠겨 있는 경우도 반드시 해제
      if (shouldActivatePrayer && (!curChecks['기도하기'] || curChecks['_manualOff_기도하기'])) {
        const updatedDay = {
          ...lsObj,
          ...curObj,
          diaryPrayers: mergedDiaryPrayers,
          checks: {
            ...lsChecks,
            ...curChecks,
            기도하기: true,
            기도: true,
            _manualOff_기도하기: false
          }
        };
        if (nextDaily === latestDaily) nextDaily = { ...latestDaily };
        nextDaily[dKey] = updatedDay;
        changed = true;
        changedDates.push([dKey, updatedDay]);
      }
    });

    if (changed) {
      useAppStore.setState({ dailyData: nextDaily });
      safeSetItem('qt_daily', JSON.stringify(nextDaily));
      idbSaveDaily(nextDaily);
      if (typeof storeUpdateDay === 'function') {
        changedDates.forEach(([dKey, dObj]) => {
          try { storeUpdateDay(dKey, dObj); } catch (_) {}
        });
        useAppStore.setState({ dailyData: nextDaily });
      }
    }
  }, [date, setGlobalPrayers, storeUpdateDay]);

  useEffect(() => {
    syncDiaryAndPrayersToDaily();
  }, [syncDiaryAndPrayersToDaily, globalPrayers, isThanksBookOpen, activeScreen]);

  useEffect(() => {
    window.addEventListener('storage', syncDiaryAndPrayersToDaily);
    window.addEventListener('focus', syncDiaryAndPrayersToDaily);
    window.addEventListener('prayer-updated', syncDiaryAndPrayersToDaily);
    window.addEventListener('routine-updated', syncDiaryAndPrayersToDaily);
    window.addEventListener('days-data-updated', syncDiaryAndPrayersToDaily);
    return () => {
      window.removeEventListener('storage', syncDiaryAndPrayersToDaily);
      window.removeEventListener('focus', syncDiaryAndPrayersToDaily);
      window.removeEventListener('prayer-updated', syncDiaryAndPrayersToDaily);
      window.removeEventListener('routine-updated', syncDiaryAndPrayersToDaily);
      window.removeEventListener('days-data-updated', syncDiaryAndPrayersToDaily);
    };
  }, [syncDiaryAndPrayersToDaily]);

  const [currentChapId, setCurrentChapId] = useState('Genesis-1');
  const [bibleViewMode, setBibleViewMode] = useState('index');
  const [selVerses, setSelVerses] = useState([]);
  const [mcheynePlanIdx, setMcheynePlanIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsRate, setTtsRate] = useState(1.0);
  const [familyRoomPw, setFamilyRoomPw] = useState('');
  const [familyRoomData, setFamilyRoomData] = useState({ attendees: '', wordMeditation: '', thanks: [], prayers: [], goodDeeds: [] });
  const [familyPublicData, setFamilyPublicData] = useState(() =>
    safeParse('family_public_' + date, { attendees: '', wordMeditation: '', thanks: [], prayers: [] })
  );
  const [globalCellData, setGlobalCellData] = useState(() =>
    safeParse('global_cell_data', { notice: '이번 주 목장 모임 공지사항입니다.', submissions: [], groupPrayers: [], cellIntercession: '' })
  );
  const [globalSharedQt, setGlobalSharedQt] = useState(() => safeParse('global_shared_qt', {}));

  useEffect(() => {
    safeSetItem('global_cell_data', JSON.stringify(globalCellData));
    safeSetItem('global_shared_qt', JSON.stringify(globalSharedQt));
  }, [globalCellData, globalSharedQt]);

  const [boardPosts, setBoardPosts] = useState([]);
  const [hasNewBoardPost, setHasNewBoardPost] = useState(false);
  const [currentGenNoteId, setCurrentGenNoteId] = useState(null);
  const [familyHistory, setFamilyHistory] = useState(() => safeParse('familyHistory', []));
  const [cellHistory, setCellHistory] = useState(() => safeParse('cellHistory', []));

  useEffect(() => {
    safeSetItem('familyHistory', JSON.stringify(familyHistory));
  }, [familyHistory]);
  useEffect(() => {
    safeSetItem('cellHistory', JSON.stringify(cellHistory));
  }, [cellHistory]);

  const handleCompleteFamily = () => {
    if (window.confirm('오늘의 가정예배를 완료하시겠습니까?\n작성된 내용은 이력으로 저장되고 화면은 초기화됩니다.')) {
      const newRecord = { id: Date.now(), date: date, data: { ...familyRoomData } };
      setFamilyHistory((prev) => [newRecord, ...getArr(prev)]);
      handleUpdateFamily({ attendees: '', wordMeditation: '', thanks: [], prayers: [], goodDeeds: [] });
      if (authUser?.name) logUserAction(authUser.name, '가정예배', 'write', `[완료] 참석자: ${familyRoomData.attendees}`);
      alert('가정예배 이력이 성공적으로 저장되었습니다.');
    }
  };

  const handleCompleteCell = () => {
    if (window.confirm('이번 주 목장나눔을 완료하시겠습니까?\n작성된 내용은 이력으로 저장되고 화면은 초기화됩니다.')) {
      const d = new Date(date);
      const weekStr = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${Math.ceil(d.getDate() / 7)}주차`;
      const newRecord = { id: Date.now(), week: weekStr, date: date, data: { ...globalCellData } };
      setCellHistory((prev) => [newRecord, ...getArr(prev)]);
      handleUpdateCell({ notice: '새로운 주간 목장 모임 공지사항입니다.', submissions: [], groupPrayers: [], cellIntercession: '' });
      if (authUser?.name) logUserAction(authUser.name, '목장나눔', 'write', `[완료] 공지: ${globalCellData.notice}`);
      alert('목장나눔 이력이 성공적으로 저장되었습니다.');
    }
  };

  const t = useTheme(isDarkMode);

  const [gisangogiUrl, setGisangogiUrl] = useState('https://youtu.be/9Hqvir-snmk?si=GlIMn7rSjnwQqyo8');
  const [isAiDetecting, setIsAiDetecting] = useState(false);
  const aiDetectingRef = useRef(false);
  const aiWindowRef = useRef(false);
  const aiTimerRef = useRef(null);

  const qtEditorRef = useRef(null);
  const mcheyneEditorRef = useRef(null);
  const bibleEditorRef = useRef(null);
  const sermonEditorRef = useRef(null);
  const genEditorRef = useRef(null);

  const [interBook, setInterBook] = useState('Genesis');
  const [interChapter, setInterChapter] = useState(1);
  const [interVerse, setInterVerse] = useState(1);
  const [interWords] = useState([]);
  const [isLoadingInter] = useState(false);
  const [wikiSearchTerm, setWikiSearchTerm] = useState('');

  useEffect(() => {
    if (familyRoomPw)
      setFamilyRoomData(safeParse(`familyRoom_${familyRoomPw}`, { attendees: '', wordMeditation: '', thanks: [], prayers: [], goodDeeds: [] }));
  }, [familyRoomPw]);
  useEffect(() => {
    if (familyRoomPw) safeSetItem(`familyRoom_${familyRoomPw}`, JSON.stringify(familyRoomData));
  }, [familyRoomData, familyRoomPw]);
  useEffect(() => {
    safeSetItem('family_public_' + date, JSON.stringify(familyPublicData));
  }, [familyPublicData, date]);

  const handleStickerAdd = (src, isEmoji) => {
    updateDay({ stickers: [...getArr(currDay.stickers), { id: Date.now(), src, isEmoji, x: window.innerWidth / 2 - 40, y: 150 }] });
  };
  const handleMemoAdd = (animal) => {
    updateDay({ memos: [...getArr(currDay.memos), { id: Date.now(), animal, text: '', x: window.innerWidth / 2 - 80, y: 150 }] });
  };
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        updateDay({
          stickers: [...getArr(currDay.stickers), { id: Date.now(), src: ev.target.result, isEmoji: false, x: window.innerWidth / 2 - 40, y: 150 }]
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const lastCloudFetchTsRef = useRef(0);
  const lastQtSigRef = useRef('');
  const lastCellSigRef = useRef('');
  const lastFamSigRef = useRef('');
  const authGroupKey = authUser?.group || '';

  const fetchCloudData = useCallback(async (force = false) => {
    if (!supabase || document.hidden) return;
    const now = Date.now();
    if (!force && now - lastCloudFetchTsRef.current < 45000) return;
    lastCloudFetchTsRef.current = now;
    try {
      // 대용량 교회학교 부서 JSON(haesung_nextgen_*)은 제외하고 일일 QT 행만 경량 조회
      const { data: qtData } = await supabase
        .from('shared_qt')
        .select('date, video_id')
        .not('date', 'like', 'haesung_nextgen_%')
        .not('date', 'like', 'haesung_schedule_%')
        .not('date', 'like', 'qt_user_%');
      if (qtData) {
        const qtObj = {};
        getArr(qtData).forEach((d) => {
          try {
            qtObj[d.date] = JSON.parse(d.video_id);
          } catch (e) {
            qtObj[d.date] = { qt: d.video_id };
          }
        });
        const nextQtSig = JSON.stringify(qtObj);
        if (nextQtSig !== lastQtSigRef.current) {
          lastQtSigRef.current = nextQtSig;
          setGlobalSharedQt(qtObj);
        }
      }
      if (familyRoomPw) {
        const { data: fData } = await supabase.from('family_rooms').select('data').eq('room_pw', familyRoomPw).maybeSingle();
        if (fData && fData.data) {
          const nextFamSig = JSON.stringify(fData.data);
          if (nextFamSig !== lastFamSigRef.current) {
            lastFamSigRef.current = nextFamSig;
            setFamilyRoomData(fData.data);
          }
        }
      }
      if (authGroupKey && authGroupKey !== '목장 미배정') {
        const { data: cData } = await supabase.from('cell_groups').select('data').eq('group_name', authGroupKey).maybeSingle();
        if (cData && cData.data) {
          const nextCellSig = JSON.stringify(cData.data);
          if (nextCellSig !== lastCellSigRef.current) {
            lastCellSigRef.current = nextCellSig;
            setGlobalCellData((prev) => {
              const mergeById = (a, b) => {
                const m = new Map();
                [...getArr(a), ...getArr(b)].forEach((x) => {
                  if (x && x.id !== undefined) m.set(String(x.id), x);
                });
                return Array.from(m.values());
              };
              return {
                ...prev,
                ...cData.data,
                submissions: mergeById(cData.data.submissions, prev?.submissions),
                groupPrayers: mergeById(cData.data.groupPrayers, prev?.groupPrayers)
              };
            });
          }
        }
      }
    } catch (e) {}
  }, [familyRoomPw, authGroupKey]);

  useEffect(() => {
    fetchCloudData(true);
    // 15초 과다 폴링 -> 5분 주기 + 탭 복귀 시 갱신으로 Egress 95% 이상 절감
    const interval = setInterval(() => fetchCloudData(false), 300000);
    const onVisible = () => {
      if (!document.hidden) fetchCloudData(false);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [fetchCloudData]);

  const handleUpdateSharedQt = (dateKey, type, videoId) => {
    setGlobalSharedQt((prev) => {
      const dayData = prev[dateKey] || {};
      const nextDayData = { ...dayData, [type]: videoId };
      const next = { ...prev, [dateKey]: nextDayData };
      if (supabase) supabase.from('shared_qt').upsert([{ date: dateKey, video_id: JSON.stringify(nextDayData) }]).then();
      return next;
    });
  };
  const handleUpdateCell = (updater) => {
    setGlobalCellData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (supabase && authUser?.group && authUser.group !== '목장 미배정') {
        supabase.from('cell_groups').upsert([{ group_name: authUser.group, data: next }], { onConflict: 'group_name' }).then();
      }
      return next;
    });
  };
  const handleUpdateFamily = (updater) => {
    setFamilyRoomData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (supabase && familyRoomPw) supabase.from('family_rooms').upsert([{ room_pw: familyRoomPw, data: next }]).then();
      return next;
    });
  };
  const handleAutoResize = (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  };

  const fetchPosts = async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('test_board').select('*').order('created_at', { ascending: false });
    if (!error) {
      setBoardPosts(data || []);
      if (data && data.length > 0 && activeScreen !== 'board') {
        const latest = new Date(data[0].created_at).getTime();
        if (Date.now() - latest < 3600000) setHasNewBoardPost(true);
      }
    }
  };
  useEffect(() => {
    fetchPosts();
  }, [activeScreen]);

  const toggleAiDetect = async () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return alert('마이크 미지원 브라우저입니다.');
    if (isAiDetecting) {
      setIsAiDetecting(false);
      aiDetectingRef.current = false;
      window.aiSermonRec?.stop();
      return;
    }
    try {
      if (navigator.wakeLock) await navigator.wakeLock.request('screen');
    } catch (e) {}
    setIsAiDetecting(true);
    aiDetectingRef.current = true;
    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      let final = '';
      for (let i = ev.results.length - 1; i < ev.results.length; ++i) {
        if (ev.results[i].isFinal) final += ev.results[i][0].transcript + ' ';
      }
      if (!final.trim()) return;
      if (!aiWindowRef.current) {
        if (final.replace(/\s+/g, '').includes('적용질문')) {
          aiWindowRef.current = true;
          setDailyData((prev) => {
            const d = prev[date] || {};
            return { ...prev, [date]: { ...d, applyQuestions: [...getArr(d.applyQuestions), '[음성] '] } };
          });
          clearTimeout(aiTimerRef.current);
          aiTimerRef.current = setTimeout(() => {
            aiWindowRef.current = false;
            alert('적용질문 음성 녹음(3분)이 완료되었습니다.');
          }, 3 * 60 * 1000);
        }
      } else {
        setDailyData((prev) => {
          const d = prev[date] || {};
          const curQ = [...getArr(d.applyQuestions)];
          if (curQ.length > 0) curQ[curQ.length - 1] = curQ[curQ.length - 1] + final;
          return { ...prev, [date]: { ...d, applyQuestions: curQ } };
        });
      }
    };
    rec.onend = () => {
      if (aiDetectingRef.current) {
        setTimeout(() => {
          try {
            rec.start();
          } catch (e) {}
        }, 300);
      }
    };
    window.aiSermonRec = rec;
    rec.start();
  };

  const dateObj = new Date(date);
  const ymdStr = `${dateObj.getFullYear()}년${dateObj.getMonth() + 1}월${dateObj.getDate()}일`;
  const isWknd = dateObj.getDay() % 6 === 0;
  const dateHash = useMemo(() => {
    let hash = 0;
    const dateClean = date.replace(/-/g, '');
    for (let i = 0; i < dateClean.length; i++) hash += dateClean.charCodeAt(i) * (i + 1);
    return hash;
  }, [date]);
  const mainVerseText = getSeededVerse(date, 'general');
  const familyVerseText = getSeededVerse(date, 'family');
  const currentBgUrl = watercolorBgs[dateHash % watercolorBgs.length];
  const formatVerse = formatVerseText(mainVerseText);
  const formatFamVerse = formatVerseText(familyVerseText);

  const totalChaptersCount = 1189;
  let readChapsCount = 0;
  getArr(bibles).forEach((b) => {
    getArr(b.chapters).forEach((v, i) => {
      if (getArr(v).length > 0 && getArr(v).every((_, j) => (readVerses || {})[`${b.name}-${i + 1}-${j}`])) readChapsCount++;
    });
  });
  const bibleProgress = ((readChapsCount / totalChaptersCount) * 100).toFixed(1);
  const mcheyneActivePlan = useMemo(() => getMcheynePlan(date.substring(5, 10)), [date]);

  const streak5 = useMemo(() => {
    let currentStreak = 0;
    const [y, m, d] = getLocalToday().split('-');
    let checkDateObj = new Date(y, m - 1, d);
    for (let i = 0; i < 365; i++) {
      const year = checkDateObj.getFullYear();
      const month = String(checkDateObj.getMonth() + 1).padStart(2, '0');
      const day = String(checkDateObj.getDate()).padStart(2, '0');
      const targetDate = `${year}-${month}-${day}`;
      const ch = dailyData[targetDate]?.checks || {};
      const isCompleted = ch['감사'] && ch['성경읽기'] && ch['QTin'];
      if (isCompleted) {
        currentStreak++;
      } else {
        if (i === 0) {
          checkDateObj.setDate(checkDateObj.getDate() - 1);
          continue;
        }
        break;
      }
      checkDateObj.setDate(checkDateObj.getDate() - 1);
    }
    return currentStreak;
  }, [dailyData]);

  // 추천 찬양 채널 유튜브 링크 100% 유지
  const praiseChannels = [
    { id: 1, title: '예람워십', url: 'https://youtube.com/@yeramworship', bg: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80' },
    { id: 2, title: 'FIA 워십', url: 'https://youtube.com/@fiaworship', bg: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=800&q=80' },
    { id: 3, title: '노부부 찬양', url: 'https://youtube.com/channel/UCCW08kVjOMQg9IsFvub8oOw', bg: 'https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=800&q=80' },
    { id: 4, title: '아가파오', url: 'https://youtube.com/@agapaoworship', bg: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=80' },
    { id: 5, title: '팀룩워십', url: 'https://youtube.com/channel/UCHgN8INA-KsfZDQlylH__2g?si=QtjXeRSiGu6iQQb1', bg: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80' },
    { id: 6, title: '지나워십', url: 'https://youtube.com/@ginaworship?si=FK3VlE3ULLMMucQs', bg: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?auto=format&fit=crop&w=800&q=80' },
    { id: 7, title: '예수전도단', url: 'https://youtube.com/@ywamworshipkorea?si=sIfM2GxfrszcqgzF', bg: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80' },
    { id: 8, title: '조선가스펠', url: 'https://youtube.com/@chosungospel?si=UChhJ4rgs7DQurNy', bg: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=800&q=80' },
    { id: 9, title: '마커스워십', url: 'https://youtube.com/@markersworship?si=RJR7dH4Gy5YP0vxF', bg: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80' },
    { id: 10, title: '위러브', url: 'https://youtube.com/@welovecreativeteam?si=nmMvbu1PiwjMyksU', bg: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80' },
    { id: 11, title: '제이어스', url: 'https://youtube.com/@jusministry?si=Q6p4biaIcH2Uh7JM', bg: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80' }
  ];

  const copyCellReport = () => {
    const pray = getArr(globalCellData.groupPrayers)
      .map((p, i) => `${i + 1}. [${p.name}] ${p.text}`)
      .join('\n');
    const txt = `[목장 모임 보고서]\n목장명: ${authUser?.group || ''}\n작성자: ${authUser?.name || ''}\n\n[주간 공지사항]\n${globalCellData.notice || ''}\n\n[목장 중보기도]\n${globalCellData.cellIntercession || ''}\n\n[식구 기도제목]\n${pray}`;
    navigator.clipboard.writeText(txt);
    alert('목장 보고서가 복사되었습니다.');
  };

  const findBibleText = (refText) => {
    const p = parseBibleRefExt(refText || '');
    if (!p || !p.eb) {
      return alert('말씀 본문을 정확히 찾을 수 없습니다.');
    }

    const krv4Db = typeof window !== 'undefined' ? window.__GTC_KRV4_DB__ : null;
    const noSpaceEn = p.eb.replace(/\s+/g, '');
    const krv4Book =
      krv4Db?.[p.eb] ||
      krv4Db?.[p.kb] ||
      krv4Db?.[noSpaceEn] ||
      null;

    const jsonBook = !krv4Book ? getArr(bibles).find((b) => b.name === p.eb || b.name === p.kb) : null;
    if (!krv4Book && !jsonBook) {
      return alert('말씀 본문을 정확히 찾을 수 없습니다.');
    }

    const vs = [];
    for (let c = p.c1; c <= p.c2; c++) {
      const chD = krv4Book ? getArr(krv4Book[c - 1]) : getArr(jsonBook?.chapters?.[c - 1]);
      if (!chD.length) continue;
      const sIdx = c === p.c1 ? Math.max(0, p.v1 - 1) : 0;
      const eIdx = c === p.c2 ? (p.v2 === 999 ? chD.length - 1 : Math.min(chD.length - 1, p.v2 - 1)) : chD.length - 1;
      for (let i = sIdx; i <= eIdx; i++) {
        if (chD[i]) {
          vs.push({ ref: `${p.kb} ${c}:${i + 1}`, text: cleanText(chD[i]), vIdx: i + 1 });
        }
      }
    }

    if (vs.length > 0) {
      openModal('bibleRef', { title: `${p.kb} 본문 (개역개정 4판)`, verses: vs, parsedRef: p });
    } else {
      alert('말씀 본문을 정확히 찾을 수 없습니다.');
    }
  };

  const toggleTTS = (queue) => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    queue.forEach((text, idx) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = ttsRate;
      if (idx === queue.length - 1) {
        u.onend = () => setIsSpeaking(false);
        u.onerror = () => setIsSpeaking(false);
      }
      window.speechSynthesis.speak(u);
    });
  };

  const downloadSermonWord = async () => {
    const formatArr = (arr) =>
      getArr(arr)
        .map((q) => (q && !(q || '').startsWith('[음성]') ? `<li>${q}</li>` : ''))
        .join('');
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><title>예배노트_${date}</title></head><body style="font-family: 'Malgun Gothic', sans-serif;"><h1 style="color: #3B82F6;">예배 노트 (${date})</h1><table border="1" cellpadding="10" cellspacing="0" style="width:100%; border-collapse: collapse; margin-bottom: 20px;"><tr><th style="background:#F2F4F6; width:20%;">설교자</th><td>${currDay.sermonPreacher || ''}</td><th style="background:#F2F4F6; width:20%;">본문</th><td>${currDay.sermonReference || ''}</td></tr><tr><th style="background:#F2F4F6;">설교 제목</th><td colspan="3">${currDay.sermonTitle || ''}</td></tr></table><h3>나의 감사 선포</h3><ul>${formatArr(getArr(currDay.thanksDeclarations, ['', ''])) || '<li>없음</li>'}</ul><h3>나의 적용 질문</h3><ul>${formatArr(getArr(currDay.applyQuestions)) || '<li>없음</li>'}</ul><h3>말씀 노트</h3><div style="line-height: 1.6; font-size: 11pt;">${currDay.sermonNotes || ''}</div></body></html>`;
    const blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `예배노트_${date}.doc`;
    link.click();
  };

  const triggerConfetti = () => {
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  };

  const downloadWallpaper = async (textToDraw, bgUrl) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    const bgImg = new Image();
    bgImg.crossOrigin = 'anonymous';
    bgImg.src = bgUrl || currentBgUrl;
    bgImg.onload = () => {
      ctx.drawImage(bgImg, 0, 0, 1080, 1920);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = 'white';
      ctx.textAlign = 'center';
      const fTxt = formatVerseText(textToDraw);
      const words = fTxt.text.split(' ');
      let lines = [];
      let currentLine = words[0];
      ctx.font = 'bold 52px "Pretendard", "Malgun Gothic", sans-serif';
      for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = ctx.measureText(currentLine + ' ' + word).width;
        if (width < 920) currentLine += ' ' + word;
        else {
          lines.push(currentLine);
          currentLine = word;
        }
      }
      lines.push(currentLine);
      let startY = 1920 / 2 - (lines.length * 88) / 2;
      lines.forEach((line) => {
        ctx.fillText(line, 540, startY);
        startY += 88;
      });
      ctx.font = '34px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.globalAlpha = 0.85;
      ctx.fillText(fTxt.ref, 540, startY + 40);
      const link = document.createElement('a');
      link.download = `말씀카드배경_${date}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
  };

  const [modal, setModal] = useState({ isOpen: false, type: '', updateFn: null });
  const [mLocal, setMLocal] = useState(null);
  const [targetVerse, setTargetVerse] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  const openModal = (type, data, fn) => {
    let initial;
    if (type === 'globalPrayer') initial = [...getArr(globalPrayers)];
    else if (type === 'globalIntercession') initial = [...getArr(globalIntercessions)];
    else if (type === 'applyQuestion') initial = { applyQuestions: [...getArr(currDay.applyQuestions)] };
    else if (type === 'thanksDeclaration') initial = { thanksDeclarations: [...getArr(currDay.thanksDeclarations, ['', ''])] };
    else if (type === 'testimony') initial = { text: currDay.testimony || TESTIMONY_TEMPLATE };
    else if (type === 'thanks') initial = { thanksText: currDay.thanksText || '' };
    else if (type === 'bibleChapterSelect') initial = { book: data || {} };
    else if (type === 'fullVerse') initial = { text: data?.text || '', bgHash: data?.bgHash || 0, bgUrl: data?.bgUrl || '' };
    else if (type === 'bibleNoteCreate') initial = { verses: [...getArr(data?.verses)], note: data?.note || '' };
    else if (type === 'strongsDic') initial = { word: data || {} };
    else if (type === 'bibleChallenge') initial = {};
    else if (type === 'sermonList') initial = { notes: Object.entries(dailyData).filter(([_, d]) => d.sermonTitle || d.sermonNotes) };
    else if (type === 'wikiDetail') initial = data;
    else initial = data ? JSON.parse(JSON.stringify(data)) : {};
    setMLocal(initial);
    setModal({ isOpen: true, type, updateFn: fn });
  };

  const closeModal = () => {
    if (modal.type === 'globalPrayer') setGlobalPrayers(mLocal);
    else if (modal.type === 'globalIntercession') setGlobalIntercessions(mLocal);
    else if (modal.updateFn) modal.updateFn(mLocal);
    setModal({ isOpen: false });
  };

  const handleCopy = () => {
    let txt = '';
    if (modal.type === 'thanks') txt = `[오늘의 감사 리스트]\n${currDay.thanksText || ''}`;
    else if (modal.type === 'applyQuestion')
      txt = `[나의 적용 질문]\n` + getArr(mLocal?.applyQuestions).map((q, i) => `${i + 1}.${q}`).join('\n');
    else if (modal.type === 'thanksDeclaration')
      txt = `[나의 감사 선포]\n` + getArr(mLocal?.thanksDeclarations, ['', '']).map((q, i) => `${i + 1}.${q}`).join('\n');
    else if (modal.type === 'testimony') txt = `[나의 묵상 간증]\n\n${currDay.testimony || ''}`;
    navigator.clipboard.writeText(txt);
    alert('클립보드에 복사되었습니다.');
  };

  const [dragState, setDragState] = useState({ id: null, type: null, startX: 0, startY: 0, initX: 0, initY: 0 });
  const onPtrDown = (e, item, type) => {
    if (tool !== 'hand') return;
    e.stopPropagation();
    setDragState({ id: item.id, type, startX: e.clientX, startY: e.clientY, initX: item.x, initY: item.y });
  };
  const onPtrMove = (e) => {
    if (!dragState.id) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (activeScreen === 'generalNote' && currentGenNoteId) {
      const note = getArr(generalNotes).find((n) => n.id === currentGenNoteId);
      if (!note) return;
      if (dragState.type === 'memo') {
        const m = getArr(note.memos).map((x) => (x.id === dragState.id ? { ...x, x: dragState.initX + dx, y: dragState.initY + dy } : x));
        setGeneralNotes(getArr(generalNotes).map((x) => (x.id === currentGenNoteId ? { ...x, memos: m } : x)));
      } else if (dragState.type === 'sticker') {
        const s = getArr(note.stickers).map((x) => (x.id === dragState.id ? { ...x, x: dragState.initX + dx, y: dragState.initY + dy } : x));
        setGeneralNotes(getArr(generalNotes).map((x) => (x.id === currentGenNoteId ? { ...x, stickers: s } : x)));
      }
    } else {
      if (dragState.type === 'memo')
        updateDay({ memos: getArr(currDay.memos).map((m) => (m.id === dragState.id ? { ...m, x: dragState.initX + dx, y: dragState.initY + dy } : m)) });
      else if (dragState.type === 'sticker')
        updateDay({
          stickers: getArr(currDay.stickers).map((s) => (s.id === dragState.id ? { ...s, x: dragState.initX + dx, y: dragState.initY + dy } : s))
        });
    }
  };
  const onPtrUp = () => setDragState({ id: null, type: null, startX: 0, startY: 0, initX: 0, initY: 0 });

  const renderToolbar = (editorRef, showFont = true, handleStkAdd, handleMmAdd, handleFileUp) => (
    <div className={`w-full ${t.cardBg} border-b ${t.border} p-1.5 flex flex-wrap gap-1.5 items-center rounded-t-2xl ignore-draw z-[70] shrink-0 pointer-events-auto relative`}>
      {showFont && (
        <div className={`flex items-center gap-1 shrink-0 border-r pr-2 ${t.border} mr-1`}>
          <button
            onClick={() => editorRef?.current?.exec('bold')}
            className={`w-7 h-7 flex items-center justify-center font-bold rounded-lg ${t.textMain} ${t.btnGhost} cursor-pointer`}
            title="굵게"
          >
            B
          </button>
          <button
            onClick={() => editorRef?.current?.exec('underline')}
            className={`w-7 h-7 flex items-center justify-center font-bold underline rounded-lg ${t.textMain} ${t.btnGhost} cursor-pointer`}
            title="밑줄"
          >
            U
          </button>
          <select
            onChange={(e) => editorRef?.current?.exec('fontSize', e.target.value)}
            className={`h-7 px-2 text-[12px] font-bold rounded-lg border outline-none ${t.inputBg} ${t.textMain} cursor-pointer`}
          >
            <option value="3">본문</option>
            <option value="4">중간</option>
            <option value="5">크게</option>
          </select>
          <button
            onClick={() => editorRef?.current?.insertTable()}
            className={`h-7 px-2.5 text-[12px] font-bold ${t.primaryText} rounded-lg hover:bg-[#3B82F6]/10 whitespace-nowrap cursor-pointer`}
          >
            표 삽입
          </button>
        </div>
      )}

      {handleStkAdd && (
        <div className={`flex items-center shrink-0 border-r pr-2 ${t.border} mr-1`}>
          <label className="h-7 px-2.5 flex items-center justify-center rounded-lg bg-[#3B82F6]/10 text-[#3B82F6] text-[12px] font-bold hover:bg-[#3B82F6]/20 cursor-pointer whitespace-nowrap">
            사진 첨부
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                if (handleFileUp) handleFileUp(e);
              }}
              className="hidden"
            />
          </label>
        </div>
      )}

      <div className={`flex items-center gap-2 shrink-0 border-r pr-2 ${t.border} mr-1`}>
        <input
          type="range"
          min="1"
          max="20"
          value={size || 3}
          onChange={(e) => setSize && setSize(Number(e.target.value))}
          className="w-12 sm:w-16 accent-[#3B82F6]"
        />
        <input
          type="color"
          value={color || '#3B82F6'}
          onChange={(e) => setColor && setColor(e.target.value)}
          className={`w-7 h-7 rounded-lg cursor-pointer border ${t.border} p-0`}
        />
      </div>

      <div className="flex flex-wrap gap-1 shrink-0">
        {[
          { id: 'hand', label: '이동' },
          { id: 'pen', label: '볼펜' },
          { id: 'fountain', label: '만년필' },
          { id: 'pencil', label: '연필' },
          { id: 'highlighter', label: '형광펜' },
          { id: 'arrow', label: '화살표' },
          { id: 'eraser', label: '지우개' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTool && setTool(item.id)}
            className={`px-2.5 h-7 flex items-center justify-center rounded-lg text-[12px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
              tool === item.id ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white' : `${t.textSub} ${t.btnGhost}`
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderScreen = () => {
    switch (activeScreen) {
      case 'login':
        return <StandaloneLogin supabase={supabase} setAuthUser={setAuthUser} setActiveScreen={setActiveScreen} />;

      case 'sermonArchive':
        return (
          <SermonArchive
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
          />
        );
      
      case 'kindergartenAttendance':
        return (
          <KindergartenAttendance
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );
      
      case 'haesungPlatform':
        return <HaesungPlatform initialModule="overview" isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} setIsSidebarOpen={setIsSidebarOpen} authUser={authUser} />;
      case 'haesungActivity':
        return <HaesungPlatform initialModule="activity" isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} setIsSidebarOpen={setIsSidebarOpen} authUser={authUser} />;
      case 'haesungCurriculum':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">하나바이블 공과 로딩 중...</div>}>
            <HaesungCurriculum
              isDarkMode={isDarkMode}
              setActiveScreen={setActiveScreen}
              onBack={() => setActiveScreen('haesungPlatform')}
            />
          </Suspense>
        );
      case 'haesungComms':
        return <HaesungPlatform initialModule="comms" isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} setIsSidebarOpen={setIsSidebarOpen} authUser={authUser} />;
      case 'haesungArt':
        return <HaesungPlatform initialModule="art" isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} setIsSidebarOpen={setIsSidebarOpen} authUser={authUser} />;
      case 'haesungOps':
        return <HaesungPlatform initialModule="people" isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} setIsSidebarOpen={setIsSidebarOpen} authUser={authUser} />;

      case 'sermonArchiveAdvanced':
        return (
          <SermonArchiveAdvanced
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            dailyData={dailyData}
            globalPrayers={globalPrayers}
            updateDay={updateDay}
            authUser={authUser}
            getArr={getArr}
          />
        );

      case 'applyTracker':
        return (
          <ApplyTracker
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            dailyData={dailyData}
            updateDay={updateDay}
            authUser={authUser}
            getArr={getArr}
          />
        );

      case 'trainingSubPages':
        return <TrainingSubPages t={t} isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} />;

      case 'virtualChurch':
        return <MetaverseHub setActiveScreen={setActiveScreen} />;

      case 'directChannel':
        if (!privateVault.authorized) {
          return null;
        }
        return (
          <Suspense fallback={null}>
            <DirectChannel currentUser={authUser} setActiveScreen={setActiveScreen} />
          </Suspense>
        );

      case 'meditationPilgrimage':
        return (
          <MeditationPilgrimage
            setActiveScreen={setActiveScreen}
            isDarkMode={isDarkMode}
            authUser={authUser}
            logUserAction={logUserAction}
            bibles={bibles}
            date={date}
          />
        );

      case 'jerusalem_tycoon':
      case 'jerusalemTycoon':
        return <JerusalemTycoon setActiveScreen={setActiveScreen} />;

      case 'galaxy':
      case 'bibleKnowledgeGalaxy':
        return (
          <BibleKnowledgeGalaxy
            setActiveScreen={setActiveScreen}
            setCurrentChapId={setCurrentChapId}
            setBibleViewMode={setBibleViewMode}
            setTargetVerse={setTargetVerse}
          />
        );
      case 'bibleSecondBrain':
        return (
          <BibleSecondBrain3D
            setActiveScreen={setActiveScreen}
            setCurrentChapId={setCurrentChapId}
            setBibleViewMode={setBibleViewMode}
            setTargetVerse={setTargetVerse}
          />
        );

      case 'sermonAnalytics':
      case 'sermonAnalysis':
        return (
          <SermonArchiveAnalytics
            onBack={() => setActiveScreen('home')}
            bibles={bibleData}
            t={t}
            isDarkMode={isDarkMode}
            dailyData={dailyData}
            updateDay={updateDay}
            setActiveScreen={setActiveScreen}
          />
        );

      case 'guidebook':
      case 'appGuidebook':
        return (
          <AppGuidebook
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );

      case 'reelsStudio':
        return <ReelsStudio authUser={authUser} isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} />;

      case 'trainingCurriculum':
        return (
          <TrainingCurriculum
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );


      case 'juboStudio':
        return (
          <JuboStudio
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );

      case 'youthCurriculum':
        return (
          <YouthTrainingCurriculum
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );
      case 'christmasInvite':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">초청장 스튜디오 로딩 중...</div>}>
            <ChristmasMobileInvite
              standalone={false}
              slug={localStorage.getItem('haesung_active_invite_slug') || 'christmas'}
              onBack={() => setActiveScreen('haesungNextGen')}
            />
          </Suspense>
        );

      case 'haesungSchedule':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">해성 사역·일정 허브 로딩 중...</div>}>
            <HaesungScheduleHub
              standalone={false}
              isDarkMode={isDarkMode}
              setActiveScreen={setActiveScreen}
              setIsSidebarOpen={setIsSidebarOpen}
              authUser={authUser}
              onBack={() => setActiveScreen('haesungPlatform')}
            />
          </Suspense>
        );

      case 'haesungNextGen':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">해성 교회학교 통합 허브 로딩 중...</div>}>
            <HaesungNextGenHub
              standalone={false}
              isDarkMode={isDarkMode}
              setActiveScreen={setActiveScreen}
              setIsSidebarOpen={setIsSidebarOpen}
              authUser={authUser}
              onBack={() => setActiveScreen('haesungPlatform')}
            />
          </Suspense>
        );

      case 'haesungAdminHub':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">해성 사역 운영 허브 로딩 중...</div>}>
            <HaesungAdminHub
              isDarkMode={isDarkMode}
              setActiveScreen={setActiveScreen}
              setIsSidebarOpen={setIsSidebarOpen}
              onBack={() => setActiveScreen('juboStudio')}
            />
          </Suspense>
        );

      case 'haesungLounge':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">해성교회 라운지 로딩 중...</div>}>
            <HaesungLounge
              isDarkMode={isDarkMode}
              onBack={() => setActiveScreen('home')}
            />
          </Suspense>
        );

      case 'haesungWorshipLive':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">예배 자막·송출 스튜디오 로딩 중...</div>}>
            <HaesungWorshipLive
              viewMode="console"
              isDarkMode={isDarkMode}
              setIsSidebarOpen={setIsSidebarOpen}
              onBack={() => setActiveScreen('haesungPlatform')}
            />
          </Suspense>
        );
      
      case 'haesungMusicStudio':
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">뮤직·VJ 스튜디오 로딩 중...</div>}>
      <HaesungMusicStudio
        setIsSidebarOpen={setIsSidebarOpen}
        onBack={() => setActiveScreen('haesungPlatform')}
      />
    </Suspense>
  );
  
      case 'pastorSermonVault':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">개인 설교 서재 암호화 금고 로딩 중...</div>}>
            <PastorSermonVault
              authUser={authUser}
              isDarkMode={isDarkMode}
              setIsSidebarOpen={setIsSidebarOpen}
              onBack={() => setActiveScreen('home')}
            />
          </Suspense>
        );

      case 'blossomWorkshop':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-rose-400">블라썸 공방 스튜디오 로딩 중...</div>}>
            <BlossomWorkshop
              authUser={authUser}
              isDarkMode={isDarkMode}
              setIsSidebarOpen={setIsSidebarOpen}
              onBack={() => setActiveScreen('home')}
            />
          </Suspense>
        );

      case 'haesungParentReport':
        return (
          <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">학부모 알림장 카드 스튜디오 로딩 중...</div>}>
            <HaesungParentReport
              standalone={false}
              isDarkMode={isDarkMode}
              authUser={authUser}
              setIsSidebarOpen={setIsSidebarOpen}
              onBack={() => setActiveScreen('haesungPlatform')}
            />
          </Suspense>
        );
      
      
      case 'home':
        return (
          <Home
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            openModal={openModal}
            bibleProgress={bibleProgress}
            readChapsCount={readChapsCount}
            currDay={currDay}
            dailyData={dailyData}
            generalNotes={generalNotes}
            globalPrayers={globalPrayers}
            globalCellData={globalCellData}
            readChallengeStart={readChallengeStart}
            date={date}
            setDate={setDate}
            hasNewBoardPost={hasNewBoardPost}
            setHasNewBoardPost={setHasNewBoardPost}
            formatVerse={formatVerse}
            dateHash={dateHash}
            currentBgUrl={currentBgUrl}
            updateDay={updateDay}
            triggerConfetti={triggerConfetti}
            isWknd={isWknd}
            ymdStr={ymdStr}
            praiseChannels={praiseChannels}
            authUser={authUser}
            streak5={streak5}
          />
        );

      case 'fiveSetMenu':
        return (
          <FiveSetMenu
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            logUserAction={logUserAction}
          />
        );

      case 'diary':
        return (
          <Diary
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            openModal={openModal}
            currDay={currDay}
            bibleNotes={bibleNotes}
            getArr={getArr}
            logUserAction={logUserAction}
            updateDay={updateDay}
          />
        );

      case 'board':
        return (
          <Board
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            mLocal={mLocal}
            setMLocal={setMLocal}
            authUser={authUser}
            boardPosts={boardPosts}
            setBoardPosts={setBoardPosts}
            isLoadingPosts={false}
            supabase={supabase}
            fetchPosts={fetchPosts}
            getArr={getArr}
          />
        );

      case 'prayer':
        return (
          <PrayerBox
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            globalPrayers={globalPrayers}
            setGlobalPrayers={setGlobalPrayers}
            globalIntercessions={globalIntercessions}
            setGlobalIntercessions={setGlobalIntercessions}
            date={date}
            currDay={currDay}
            updateDay={updateDay}
            openModal={openModal}
            getArr={getArr}
            logUserAction={logUserAction}
            authUser={authUser}
          />
        );

      case 'bibleReadNote':
        return (
          <BibleReadNoteSplit
            t={t}
            bibles={bibles}
            currentChapId={currentChapId}
            setCurrentChapId={setCurrentChapId}
            onBack={() => setActiveScreen('bible')}
            logUserAction={logUserAction}
          />
        );

      case 'adminConsole':
        return <AdminConsole authUser={authUser} isDarkMode={isDarkMode} onClose={() => setActiveScreen('home')} />;

      case 'cell':
        return (
          <Cell
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            date={date}
            currDay={currDay}
            authUser={authUser}
            globalCellData={globalCellData}
            renderToolbar={renderToolbar}
            handleStickerAdd={handleStickerAdd}
            handleMemoAdd={handleMemoAdd}
            handleFileUpload={handleFileUpload}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            onPtrDown={onPtrDown}
            updateDay={updateDay}
            handleUpdateCell={handleUpdateCell}
            handleAutoNumbering={() => {}}
            handleAutoResize={handleAutoResize}
            copyCellReport={copyCellReport}
            getArr={getArr}
            handleCompleteCell={handleCompleteCell}
            openModal={openModal}
            logUserAction={logUserAction}
          />
        );

      case 'qt':
        return (
          <QT
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            date={date}
            currDay={currDay}
            dailyData={dailyData}
            globalSharedQt={globalSharedQt}
            isWknd={isWknd}
            ymdStr={ymdStr}
            qtEditorRef={qtEditorRef}
            renderToolbar={renderToolbar}
            handleStickerAdd={handleStickerAdd}
            handleMemoAdd={handleMemoAdd}
            handleFileUpload={handleFileUpload}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            onPtrDown={onPtrDown}
            updateDay={updateDay}
            extractVideoId={extractVideoId}
            handleUpdateSharedQt={handleUpdateSharedQt}
            triggerConfetti={triggerConfetti}
            findBibleText={findBibleText}
            handleAutoResize={handleAutoResize}
            authUser={authUser}
            bibles={bibles}
            logUserAction={logUserAction}
            openGlobalDrawer={openGlobalDrawer}
          />
        );

      case 'mcheyne':
        return (
          <Mcheyne
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            RichTextEditor={RichTextEditor}
            mcheyneEditorRef={mcheyneEditorRef}
            bibles={bibles}
            date={date}
            setDate={setDate}
            authUser={authUser}
            currDay={currDay}
            ymdStr={ymdStr}
            mcheyneActivePlan={mcheyneActivePlan}
            mcheynePlanIdx={mcheynePlanIdx}
            setMcheynePlanIdx={setMcheynePlanIdx}
            readVerses={readVerses}
            setReadVerses={setReadVerses}
            ttsRate={ttsRate}
            setTtsRate={setTtsRate}
            isSpeaking={isSpeaking}
            renderToolbar={renderToolbar}
            handleStickerAdd={handleStickerAdd}
            handleMemoAdd={handleMemoAdd}
            handleFileUpload={handleFileUpload}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            onPtrDown={onPtrDown}
            updateDay={updateDay}
            getArr={getArr}
            cleanText={cleanText}
            toggleTTS={toggleTTS}
            handleAutoResize={handleAutoResize}
            logUserAction={logUserAction}
          />
        );

      case 'bible':
        return (
          <Bible
            bibles={bibles}
            currentChapId={currentChapId}
            setCurrentChapId={setCurrentChapId}
            bibleViewMode={bibleViewMode}
            setBibleViewMode={setBibleViewMode}
            bibleNotes={bibleNotes}
            setBibleNotes={setBibleNotes}
            bibleHighlights={bibleHighlights}
            setBibleHighlights={setBibleHighlights}
            readVerses={readVerses}
            setReadVerses={setReadVerses}
            isDarkMode={isDarkMode}
            t={t}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            getKoName={getKoName}
            getArr={getArr}
            readChallengeStart={readChallengeStart}
            setReadChallengeStart={setReadChallengeStart}
            bibleProgress={bibleProgress}
            readChapsCount={readChapsCount}
            openModal={openModal}
            setSelVerses={setSelVerses}
            selVerses={selVerses}
            cleanText={cleanText}
            getLocalToday={getLocalToday}
            renderToolbar={renderToolbar}
            bibleEditorRef={bibleEditorRef}
            handleStickerAdd={handleStickerAdd}
            handleMemoAdd={handleMemoAdd}
            handleFileUpload={handleFileUpload}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            SubPageHeader={SubPageHeader}
            currDay={currDay}
            updateDay={updateDay}
            onPtrDown={onPtrDown}
            handleAutoResize={handleAutoResize}
            targetVerse={targetVerse}
            setTargetVerse={setTargetVerse}
          />
        );

      case 'bibleMap':
        return (
          <div className="flex flex-col h-full relative overflow-hidden">
            <div className={`px-5 py-4 ${t.cardBg} border-b ${t.border} flex items-center justify-between z-10`}>
              <div className="flex items-center gap-3">
                <button onClick={() => setActiveScreen('bibleWikiAdvanced')} className={`p-2 rounded-xl ${t.btnGhost} ${t.textMain} cursor-pointer`}>
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain} flex items-center gap-2`}>
                  <Compass className="w-5 h-5 text-[#3B82F6]" /> 입체 성경 지도
                </h2>
              </div>
            </div>
            <div className="flex-1 relative">
              <BibleMapViewer
                t={t}
                isDarkMode={isDarkMode}
                onSelectLocation={(loc) => {
                  console.log('선택된 성경 장소:', loc);
                }}
                logUserAction={logUserAction}
              />
            </div>
          </div>
        );

      case 'sermon':
        return (
          <Sermon
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            date={date}
            currDay={currDay}
            updateDay={updateDay}
            sermonEditorRef={sermonEditorRef}
            renderToolbar={renderToolbar}
            handleStickerAdd={handleStickerAdd}
            handleMemoAdd={handleMemoAdd}
            handleFileUpload={handleFileUpload}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            onPtrDown={onPtrDown}
            getArr={getArr}
            downloadSermonWord={downloadSermonWord}
            toggleAiDetect={toggleAiDetect}
            isAiDetecting={isAiDetecting}
            openModal={openModal}
            isGisangogi={isGisangogi}
            gisangogiUrl={gisangogiUrl}
            setGisangogiUrl={setGisangogiUrl}
            authUser={authUser}
            bibles={bibles}
            findBibleText={findBibleText}
            extractVideoId={extractVideoId}
            handleUpdateSharedQt={handleUpdateSharedQt}
            globalSharedQt={globalSharedQt}
            setDailyData={setDailyData}
            logUserAction={logUserAction}
            openGlobalDrawer={openGlobalDrawer}
          />
        );

      case 'dailyRoutine':
        return (
          <DailyRoutine
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            openModal={openModal}
            logUserAction={logUserAction}
          />
        );

      case 'generalNote':
        return (
          <GeneralNote
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            date={date}
            generalNotes={generalNotes}
            setGeneralNotes={setGeneralNotes}
            currentGenNoteId={currentGenNoteId}
            setCurrentGenNoteId={setCurrentGenNoteId}
            bibles={bibles}
            genEditorRef={genEditorRef}
            renderToolbar={renderToolbar}
            CanvasEngine={CanvasEngine}
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            size={size}
            setSize={setSize}
            StickerLayer={StickerLayer}
            onPtrDown={onPtrDown}
            RichTextEditor={RichTextEditor}
            getArr={getArr}
            openModal={openModal}
            logUserAction={logUserAction}
          />
        );

      case 'qtArchiveDetail':
        return <QTArchiveDetail t={t} isDarkMode={isDarkMode} setActiveScreen={setActiveScreen} />;

      case 'familySelect':
      case 'familyPrivateLogin':
      case 'familyPublic':
      case 'familyPrivate':
        return (
          <FamilyScreens
            activeScreen={activeScreen}
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            SubPageHeader={SubPageHeader}
            familyRoomPw={familyRoomPw}
            setFamilyRoomPw={setFamilyRoomPw}
            familyPublicData={familyPublicData}
            setFamilyPublicData={setFamilyPublicData}
            familyRoomData={familyRoomData}
            handleUpdateFamily={handleUpdateFamily}
            formatFamVerse={formatFamVerse}
            currDay={currDay}
            updateDay={updateDay}
            getArr={getArr}
            handleAutoResize={handleAutoResize}
            triggerConfetti={triggerConfetti}
            handleCompleteFamily={handleCompleteFamily}
            openModal={openModal}
            logUserAction={logUserAction}
            authUser={authUser}
            date={date}
            setDate={setDate}
            bibles={bibles}
          />
        );

      case 'interlinear':
        return (
          <Interlinear
            t={t}
            setActiveScreen={setActiveScreen}
            setIsSidebarOpen={setIsSidebarOpen}
            interWords={interWords}
            interBook={interBook}
            setInterBook={setInterBook}
            interChapter={interChapter}
            setInterChapter={setInterChapter}
            interVerse={interVerse}
            setInterVerse={setInterVerse}
            bibles={bibles}
            isLoadingInter={isLoadingInter}
            getArr={getArr}
            getKoName={getKoName}
            openModal={openModal}
          />
        );

      case 'interlinear_kids':
      case 'interlinearKids':
        return (
          <InterlinearKids
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            setIsSidebarOpen={setIsSidebarOpen}
            bibles={bibles}
            getArr={getArr}
          />
        );

      case 'bibleWiki':
      case 'bibleWikiAdvanced':
        return (
          <BibleWiki
            wikiSearchTerm={wikiSearchTerm}
            setWikiSearchTerm={setWikiSearchTerm}
            bibles={bibles}
            getKoName={getKoName}
            setActiveScreen={setActiveScreen}
            isDarkMode={isDarkMode}
            t={t}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        );

      case 'jericho':
        return <JerichoWalk t={t} setActiveScreen={setActiveScreen} logUserAction={logUserAction} />;

      default:
        return (
          <Home
            t={t}
            isDarkMode={isDarkMode}
            setActiveScreen={setActiveScreen}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            openModal={openModal}
            bibleProgress={bibleProgress}
            readChapsCount={readChapsCount}
            currDay={currDay}
            dailyData={dailyData}
            generalNotes={generalNotes}
            globalPrayers={globalPrayers}
            globalCellData={globalCellData}
            readChallengeStart={readChallengeStart}
            date={date}
            setDate={setDate}
            hasNewBoardPost={hasNewBoardPost}
            setHasNewBoardPost={setHasNewBoardPost}
            formatVerse={formatVerse}
            dateHash={dateHash}
            currentBgUrl={currentBgUrl}
            updateDay={updateDay}
            triggerConfetti={triggerConfetti}
            isWknd={isWknd}
            ymdStr={ymdStr}
            praiseChannels={praiseChannels}
            authUser={authUser}
            streak5={streak5}
          />
        );
    }
  };

  // 방송실 듀얼 스크린(회중 프로젝터 · 무대 모니터 · 폰 리모컨) 단독 뷰
  const worshipLiveMode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('worship_live')
      : null;

  if (worshipLiveMode && ['audience', 'stage', 'obs_lower', 'remote', 'center_led'].includes(worshipLiveMode)) {
    const worshipWs = typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('ws') || '') : '';
    return (
      <Suspense fallback={<div className="min-h-screen bg-black text-white flex items-center justify-center text-sm">송출 화면 연결 중...</div>}>
        <HaesungWorshipLive viewMode={worshipLiveMode} workspaceNamespace={worshipWs} isDarkMode={true} />
      </Suspense>
    );
  }

  // 해성교회 사역·일정 노로그인 공유 뷰 (예: https://도메인/?haesung_schedule=hs_...)
  const haesungScheduleSlug =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('haesung_schedule')
      : null;

  if (haesungScheduleSlug) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0E1117] flex items-center justify-center text-teal-700 dark:text-teal-300 text-sm font-bold">해성교회 공유 일정표를 여는 중...</div>}>
        <HaesungScheduleHub standalone shareSlug={haesungScheduleSlug} isDarkMode={isDarkMode} />
      </Suspense>
    );
  }

  // 학부모용 노로그인 주중 가정 미션 공개 뷰 (예: https://도메인/?haesung_mission=kinder&week=2026-12-20)
  const missionDeptParam =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('haesung_mission')
      : null;

  if (missionDeptParam && ['infant', 'kinder', 'elementary'].includes(missionDeptParam)) {
    const missionWeekParam = new URLSearchParams(window.location.search).get('week') || '';
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-teal-800 text-sm font-bold">해성교회 주중 가정 미션을 여는 중...</div>}>
        <HaesungNextGenHub standalone missionDept={missionDeptParam} missionWeek={missionWeekParam} />
      </Suspense>
    );
  }

  // 학부모용 단독 주간 알림장 카드 뷰 (예: https://도메인/?parent_card=pcard_...)
  const parentCardSlug =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('parent_card')
      : null;

  if (parentCardSlug) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FFFDF5] flex items-center justify-center text-amber-800 text-sm font-bold">해성유치부 알림장 카드를 여는 중...</div>}>
        <HaesungParentReport standalone cardSlug={parentCardSlug} />
      </Suspense>
    );
  }

  // 학부모·초청 가정용 단독 초대장 뷰 (예: https://도메인/?invite=christmas)
  const inviteSlug =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('invite')
      : null;

  if (inviteSlug) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#15100D] flex items-center justify-center text-[#FDE68A] text-sm font-bold">
            해성교회 유치부 초대장을 여는 중...
          </div>
        }
      >
        <ChristmasMobileInvite standalone slug={inviteSlug} />
      </Suspense>
    );
  }

  return (
    <AppErrorBoundary>
      <div className={`h-[100dvh] w-full bg-[#101216] flex justify-center relative ${isDarkMode ? 'dark' : ''}`}>
        <GlobalStyles />
        {showConfetti && <Confetti />}

        {/* 메인 레이아웃 프레임 */}
        <div className={`w-full h-full flex relative ${t.appBg} overflow-hidden max-w-[1600px] mx-auto`}>
          <Sidebar
            t={t}
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            activeScreen={activeScreen}
            setActiveScreen={setActiveScreen}
            authUser={authUser}
            setAuthUser={setAuthUser}
            handleLogout={() => {
              if (window.confirm('로그아웃 하시겠습니까?')) {
                clearPrivateSession();
                localStorage.removeItem('church_auth_user');
                localStorage.removeItem('login_user_name');
                localStorage.removeItem('qt_auth_user');
                setAuthUser(null);
                setActiveScreen('login');
              }
            }}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            logUserAction={logUserAction}
            streak5={streak5}
          />

          {isSidebarOpen && window.innerWidth < 768 && (
            <div
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/50 z-[140] md:hidden pointer-events-auto"
            />
          )}

          <div
            className="flex-1 w-full h-full min-w-0 flex flex-col relative overflow-hidden bg-inherit"
            onPointerMove={onPtrMove}
            onPointerUp={onPtrUp}
            onPointerLeave={onPtrUp}
          >
            <div className="flex-1 overflow-hidden relative z-10 w-full h-full pointer-events-auto">{renderScreen()}</div>

            {/* 모바일·태블릿 하단 플로팅 바 (5번째 '루틴' 복원 + 터치 확대 효과) */}
            {![
              'login',
              'adminConsole',
              'cell',
              'virtualChurch',
              'bibleSecondBrain',
              'cellAttendance',
              'galaxy',
              'youthCurriculum',
              'JerichoWalk',
              'jerichowalk',
              'jericho',
              'diary',
              'QT',
              'qt',
              'sermon',
              'Sermon',
              'qtArchiveDetail',
              'jerusalem_tycoon',
              'Jerusalem_Tycoon',
              'trainingCurriculum',
              'trainingSubPages',
              'QTArchiveDetail',
              'haesungPlatform', 'haesungActivity', 'haesungCurriculum', 'haesungComms', 'haesungOps', 'haesungArt',
              'interlinear_kids',
              'kindergartenAttendance',
              'directChannel',
              'generalNote',
              'meditationPilgrimage',
              'bible',
              'juboStudio',
              'JuboStudio',
              'christmasInvite',
              'haesungAdminHub',
              'haesungLounge',
              'haesungSchedule',
              'haesungNextGen',
              'haesungWorshipLive',
              'haesungMusicStudio',
              'pastorSermonVault',
              'blossomWorkshop',
              'haesungParentReport',
              'reelsStudio',
              'interlinear',
              'mcheyne'
            ].includes(activeScreen) && (
              <nav
                className={`lg:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[420px] h-[66px] z-[90] pointer-events-auto rounded-2xl border transition-colors ${
                  isDarkMode ? 'bg-[#181B20]/95 border-[#262A32]' : 'bg-white/95 border-[#E5E8EB]'
                } backdrop-blur-xl shadow-lg`}
              >
                <div className="grid grid-cols-5 h-full items-center px-1.5">
                  {[
                    { id: 'prayer', label: '기도함', sketch: 'prayer', icon: HandHeart },
                    { id: 'thanksDiaryBook', label: '다이어리', sketch: 'diary', icon: BookOpen },
                    { id: 'home', label: '홈', sketch: 'home', icon: Church, isCenter: true },
                    { id: 'cell', label: '목장', sketch: 'cell', icon: Users },
                    { id: 'mcheyne', label: '맥체인', sketch: 'mcheyne', icon: BookOpen }
                  ].map((tabItem) => {
                    const isActive =
                      tabItem.id === 'thanksDiaryBook'
                        ? isThanksBookOpen
                        : !isThanksBookOpen && activeScreen === tabItem.id;
                    const TabIcon = tabItem.icon;

                    return (
                      <button
                        key={tabItem.id}
                        type="button"
                        onClick={() => {
                          if (tabItem.id === 'thanksDiaryBook') {
                            setIsThanksBookOpen(true);
                          } else {
                            setIsThanksBookOpen(false);
                            setActiveScreen(tabItem.id);
                          }
                        }}
                        className="flex flex-col items-center justify-center h-full cursor-pointer select-none group active:scale-105 transition-transform duration-150"
                      >
                        <div
                          className={`flex items-center justify-center transition-all duration-150 group-active:scale-110 ${
                            tabItem.isCenter
                              ? isActive
                                ? 'w-10 h-10 -mt-1.5 rounded-2xl bg-[#3B82F6]/15 ring-1 ring-[#3B82F6]/30 shadow-xs'
                                : `w-10 h-10 -mt-1.5 rounded-2xl ${isDarkMode ? 'bg-[#232730]' : 'bg-[#F2F4F6]'}`
                              : `p-1 rounded-xl ${isActive ? 'bg-[#3B82F6]/15 scale-105' : ''}`
                          }`}
                        >
                          <ChurchSketchIcon
                            name={tabItem.sketch}
                            fallback={TabIcon}
                            className={tabItem.isCenter ? 'w-6 h-6' : 'w-[22px] h-[22px]'}
                            isDarkMode={isDarkMode}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-bold leading-none whitespace-nowrap ${
                            tabItem.isCenter ? 'mt-0.5' : 'mt-1'
                          } ${isActive ? 'text-[#3B82F6]' : 'text-[#8B95A1]'}`}
                        >
                          {tabItem.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </div>

          {/* 모달 렌더링 컨테이너 */}
          {modal.isOpen && mLocal && (
            <div className="fixed inset-0 z-[300] bg-black/50 flex items-end sm:items-center justify-center sm:p-4 pointer-events-auto">
              {modal.type === 'generalNoteHistory' && (
                <div className={`flex flex-col h-[90vh] sm:h-[85vh] w-full max-w-[600px] mx-auto rounded-t-3xl sm:rounded-3xl overflow-hidden ${t.pageBg} absolute bottom-0 sm:static pointer-events-auto border ${t.border}`}>
                  <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                    <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>나의 자유 노트 이력</h2>
                    <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                      닫기
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 pb-32">
                    {getArr(generalNotes).length === 0 ? (
                      <div className={`text-center py-20 ${t.textSub} text-[15px] font-bold`}>작성된 노트가 없습니다.</div>
                    ) : (
                      getArr(generalNotes).map((note) => (
                        <div
                          key={note.id}
                          className={`${t.cardBg} p-5 rounded-2xl border ${t.border} flex flex-col gap-2 cursor-pointer`}
                          onClick={() => {
                            setCurrentGenNoteId(note.id);
                            closeModal();
                          }}
                        >
                          <div className="flex justify-between items-center border-b border-[#E5E8EB] dark:border-[#262A32] pb-3 mb-1">
                            <span className={`text-[15px] font-bold ${t.primaryText}`}>{note.title || '제목 없는 노트'}</span>
                          </div>
                          <p className={`text-[15px] ${t.textSub} line-clamp-2 leading-relaxed`}>
                            {note.content ? note.content.replace(/<[^>]*>?/gm, '') : '내용 없음'}
                          </p>
                          <div className="flex justify-between items-center mt-2">
                            <span className={`text-[12px] font-medium ${t.textSub}`}>{note.updatedAt || '날짜 미상'}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm('이 노트를 삭제하시겠습니까?')) {
                                  setGeneralNotes((prev) => getArr(prev).filter((n) => n.id !== note.id));
                                  if (currentGenNoteId === note.id) setCurrentGenNoteId(null);
                                }
                              }}
                              className={`${t.btnSecondary} text-[12px] font-bold px-3 py-1.5 rounded-lg cursor-pointer`}
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {modal.type === 'familyHistory' && (
                <div className={`flex flex-col h-[90vh] sm:h-[85vh] w-full max-w-[600px] mx-auto rounded-t-3xl sm:rounded-3xl overflow-hidden ${t.pageBg} absolute bottom-0 sm:static pointer-events-auto border ${t.border}`}>
                  <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                    <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>가정예배 이력 조회</h2>
                    <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                      닫기
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 pb-32">
                    {getArr(familyHistory).length === 0 ? (
                      <div className={`text-center py-20 ${t.textSub} text-[15px] font-bold`}>저장된 가정예배 이력이 없습니다.</div>
                    ) : (
                      getArr(familyHistory).map((record) => (
                        <div key={record.id} className={`${t.cardBg} p-5 rounded-2xl border ${t.border} flex flex-col gap-3`}>
                          <div className="flex justify-between items-center border-b border-[#E5E8EB] dark:border-[#262A32] pb-3">
                            <span className={`text-[15px] font-bold ${t.primaryText}`}>{record.date} 예배</span>
                            <span className={`text-[12px] ${t.textSub} font-medium`}>참석자: {record.data.attendees || '미입력'}</span>
                          </div>
                          <div>
                            <h4 className={`text-[15px] font-bold ${t.textMain} mb-1`}>말씀 묵상</h4>
                            <p className={`text-[15px] ${t.textSub} whitespace-pre-wrap leading-relaxed`}>{record.data.wordMeditation || '기록 없음'}</p>
                          </div>
                          <div>
                            <h4 className={`text-[15px] font-bold ${t.textMain} mb-1`}>감사와 기도</h4>
                            <p className={`text-[15px] ${t.textSub} whitespace-pre-wrap leading-relaxed`}>
                              감사: {getArr(record.data.thanks).join(', ') || '없음'}
                              <br />
                              기도: {getArr(record.data.prayers).join(', ') || '없음'}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {modal.type === 'cellHistory' && (
                <div className={`flex flex-col h-[90vh] sm:h-[85vh] w-full max-w-[600px] mx-auto rounded-t-3xl sm:rounded-3xl overflow-hidden ${t.pageBg} absolute bottom-0 sm:static pointer-events-auto border ${t.border}`}>
                  <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                    <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>목장나눔 이력 조회</h2>
                    <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                      닫기
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 pb-32">
                    {getArr(cellHistory).length === 0 ? (
                      <div className={`text-center py-20 ${t.textSub} text-[15px] font-bold`}>저장된 목장나눔 이력이 없습니다.</div>
                    ) : (
                      getArr(cellHistory).map((record) => (
                        <div key={record.id} className={`${t.cardBg} p-5 rounded-2xl border ${t.border} flex flex-col gap-3`}>
                          <div className="flex justify-between items-center border-b border-[#E5E8EB] dark:border-[#262A32] pb-3">
                            <span className={`text-[15px] font-bold ${t.primaryText}`}>{record.week} 모임</span>
                            <span className={`text-[12px] ${t.textSub} font-medium`}>({record.date} 저장)</span>
                          </div>
                          <div>
                            <h4 className={`text-[15px] font-bold ${t.textMain} mb-1`}>공지 및 중보기도</h4>
                            <p className={`text-[15px] ${t.textSub} whitespace-pre-wrap leading-relaxed`}>{record.data.notice || '내용 없음'}</p>
                            <p className={`text-[15px] whitespace-pre-wrap leading-relaxed mt-2 font-bold ${t.primaryText}`}>
                              {record.data.cellIntercession || ''}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {modal.type === 'wikiDetail' ? (
                <div className={`${t.cardBg} sm:rounded-3xl rounded-t-3xl p-0 w-full max-w-[480px] mx-auto overflow-hidden h-[90vh] sm:h-auto max-h-[85vh] flex flex-col border ${t.border} absolute bottom-0 sm:static pointer-events-auto`}>
                  <div className={`${t.bgElevated} flex items-center justify-between px-6 py-5 shrink-0 border-b ${t.border}`}>
                    <span className={`text-[18px] font-bold ${t.textMain}`}>사건 상세정보</span>
                    <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                      닫기
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
                    <div className={`flex flex-col gap-2 border-b ${t.border} pb-4`}>
                      <div className="flex justify-between items-start">
                        <h2 className={`text-[18px] font-bold ${t.textMain} leading-snug`}>{mLocal.event}</h2>
                        <span className="text-[12px] font-bold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-1 rounded-lg whitespace-nowrap ml-2">
                          {mLocal.verse}
                        </span>
                      </div>
                      <span className={`text-[12px] font-bold ${t.textSub}`}>장소: {mLocal.place}</span>
                    </div>
                    <div className={`p-5 rounded-2xl ${t.bgElevated}`}>
                      <h4 className={`text-[12px] font-bold ${t.textSub} mb-2`}>사건 기록 (본문)</h4>
                      <p className={`text-[15px] ${t.textMain} leading-relaxed break-keep`}>{mLocal.desc}</p>
                    </div>
                    <div className="flex gap-2.5 mt-1">
                      <button
                        onClick={() => {
                          closeModal();
                          setActiveScreen('bible');
                          openModal('bibleRef', { title: '성경 본문', verses: [{ ref: mLocal.verse, text: mLocal.desc }] });
                        }}
                        className="flex-1 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer"
                      >
                        전체 장 읽기
                      </button>
                      <button
                        onClick={() => {
                          closeModal();
                          setActiveScreen('interlinear');
                        }}
                        className={`flex-1 ${t.btnSecondary} py-3.5 rounded-2xl font-bold text-[15px] cursor-pointer`}
                      >
                        원어 성경
                      </button>
                    </div>
                  </div>
                </div>
              ) : modal.type === 'fullVerse' ? (
                <div
                  className={`relative rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col justify-center border ${t.border} bg-cover bg-center h-[80vh] sm:h-[70vh] w-full max-w-[480px] mx-auto absolute bottom-0 sm:static`}
                  style={{ backgroundImage: `url(${mLocal.bgUrl || watercolorBgs[(mLocal.bgHash || 0) % watercolorBgs.length]})` }}
                >
                  <div className="absolute inset-0 bg-black/55" />
                  <div className="relative z-10 p-8 text-center flex flex-col items-center justify-center h-full">
                    <span className="text-[12px] font-bold text-white/90 mb-5 bg-white/15 px-3 py-1.5 rounded-lg">오늘의 말씀 카드</span>
                    <span className="text-[18px] sm:text-[20px] text-white font-bold leading-relaxed break-keep">
                      {(mLocal.text || '').replace(/\([^)]+\)$/, '')}
                    </span>
                    <span className="block mt-6 text-[15px] text-white/85 font-medium">
                      {(mLocal.text || '').match(/\(([^)]+)\)$/)?.[0] || ''}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadWallpaper(
                          mLocal.text,
                          mLocal.bgUrl || watercolorBgs[(mLocal.bgHash || 0) % watercolorBgs.length]
                        );
                      }}
                      className="mt-10 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white font-bold text-[15px] px-6 py-3 rounded-2xl flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> 이미지로 저장하기
                    </button>
                  </div>
                  <button
                    onClick={closeModal}
                    className="absolute top-5 right-5 px-3 py-1.5 bg-black/40 text-white rounded-xl font-bold text-[12px] z-20 cursor-pointer"
                  >
                    닫기
                  </button>
                </div>
              ) : (
                <div
                  className={`${t.cardBg} sm:rounded-3xl rounded-t-3xl p-0 w-full max-w-[500px] mx-auto overflow-hidden ${
                    ['testimony', 'bibleNoteList', 'thanks', 'sermonList'].includes(modal.type)
                      ? 'h-[95vh] sm:h-[90vh]'
                      : modal.type === 'strongsDic'
                      ? 'h-auto max-h-[85vh]'
                      : 'h-[90vh] sm:h-[80vh]'
                  } flex flex-col border ${t.border} relative pointer-events-auto absolute bottom-0 sm:static`}
                >
                  {![
                    'testimony',
                    'bibleNoteList',
                    'thanks',
                    'sermonList',
                    'strongsDic',
                    'wikiDetail',
                    'generalNoteHistory',
                    'familyHistory',
                    'cellHistory',
                    'globalPrayer',
                    'globalIntercession'
                  ].includes(modal.type) && (
                    <div className={`flex justify-between items-center px-6 py-5 border-b ${t.border} shrink-0 ${t.cardBg}`}>
                      <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>
                        {modal.type === 'bibleRef' ? '말씀 본문 찾기' : modal.type === 'bibleChallenge' ? '성경 365 통독표' : '기록하기'}
                      </h2>
                      <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                        닫기
                      </button>
                    </div>
                  )}

                  <div className={`flex-1 overflow-y-auto flex flex-col relative w-full h-full ${t.bgBody}`}>
                    {modal.type === 'thanks' && (
                      <div className={`flex flex-col h-full ${t.bgBody} absolute inset-0 z-50`}>
                        <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>
                            오늘의 감사 리스트 <span className={`text-[12px] font-normal ${t.textSub} ml-1`}>({date})</span>
                          </h2>
                          <div className="flex gap-2 shrink-0">
                            <button onClick={handleCopy} className={`${t.btnSecondary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                              복사
                            </button>
                            <button onClick={closeModal} className={`${t.btnPrimary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                              닫기
                            </button>
                          </div>
                        </div>
                        <div className="p-5 flex-1 flex flex-col relative pointer-events-auto">
                          <div className="bg-[#3B82F6]/10 p-4 rounded-2xl mb-4 shrink-0">
                            <span className="text-[12px] font-bold text-[#3B82F6]">
                              일상의 감사를 편하게 적어보세요. (엔터 시 번호 자동생성)
                            </span>
                          </div>
                          <textarea
                            value={mLocal.thanksText || '1. '}
                            onChange={(e) => {
                              let val = e.target.value;
                              if (val.endsWith('\n')) {
                                const lines = val.split('\n');
                                val += `${lines.length}. `;
                              }
                              setMLocal({ ...mLocal, thanksText: val });
                              updateDay({ thanksText: val, checks: { ...(currDay.checks || {}), 감사: true } });
                            }}
                            className={`w-full flex-1 p-5 rounded-2xl ${t.cardBg} ${t.textMain} border ${t.border} outline-none resize-none overflow-hidden text-[15px] leading-relaxed h-full relative pointer-events-auto note-lines`}
                            placeholder="감사한 내용을 적어보세요..."
                            onPointerDown={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                    )}

                    {modal.type === 'testimony' && (
                      <div className={`absolute inset-0 flex flex-col h-full ${t.bgBody} z-50`}>
                        <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0 z-50`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>나의 묵상 간증</h2>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => {
                                const txt = currDay.testimony || '';
                                navigator.clipboard.writeText(txt);
                                alert('복사되었습니다.');
                              }}
                              className={`${t.btnSecondary} px-3 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                            >
                              복사
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm('초기화하시겠습니까?')) updateDay({ testimony: TESTIMONY_TEMPLATE });
                              }}
                              className={`${t.btnSecondary} px-3 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                            >
                              초기화
                            </button>
                            <button
                              onClick={() => {
                                if (authUser?.name && currDay?.testimony) logUserAction(authUser.name, '감사/간증', 'write', currDay.testimony);
                                closeModal();
                              }}
                              className={`${t.btnPrimary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                            >
                              닫기
                            </button>
                          </div>
                        </div>

                        <div className={`${t.cardBg} px-6 py-3 border-b ${t.border} flex justify-between items-center shrink-0`}>
                          <span className={`text-[12px] font-bold ${t.textSub}`}>간증문 작성 가이드 및 질문</span>
                          <button
                            onClick={() => setShowGuide(!showGuide)}
                            className={`px-3 py-1.5 rounded-xl text-[12px] font-bold ${t.bgElevated} text-[#3B82F6] cursor-pointer`}
                          >
                            {showGuide ? '가이드 숨기기' : '가이드 보기'}
                          </button>
                        </div>

                        {showGuide && (
                          <div className={`${t.cardBg} px-6 pb-5 pt-2 shrink-0 z-40 border-b ${t.border}`}>
                            <div className={`${t.bgElevated} p-4 rounded-2xl`}>
                              <ul className={`text-[12px] ${t.textSub} space-y-1.5 font-medium leading-relaxed`}>
                                <li>• 사건을 먼저 쓰지 말고 말씀을 먼저 붙듭니다.</li>
                                <li>• 상대의 죄보다 내 죄를 씁니다.</li>
                                <li>• 고난을 사건으로 끝내지 않고 깨달음과 순종으로 연결합니다.</li>
                                <li>• 오늘 무엇을 순종할지 구체적인 적용을 기록합니다.</li>
                              </ul>
                            </div>
                          </div>
                        )}

                        <div className={`flex-1 relative overflow-hidden flex flex-col ${t.bgBody}`}>
                          <div className="p-5 pb-40 flex flex-col flex-1 overflow-y-auto pointer-events-auto">
                            <textarea
                              value={currDay.testimony || TESTIMONY_TEMPLATE}
                              onChange={(e) => updateDay({ testimony: e.target.value })}
                              onPointerDown={(e) => e.stopPropagation()}
                              className={`w-full flex-1 p-5 rounded-2xl ${t.cardBg} ${t.textMain} border ${t.border} outline-none resize-none text-[15px] h-auto overflow-hidden min-h-[800px] leading-[2.4] relative pointer-events-auto note-lines`}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {modal.type === 'sermonList' && (
                      <div className={`flex flex-col h-full ${t.bgBody} absolute inset-0 z-50`}>
                        <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>예배 노트 목록</h2>
                          <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                            닫기
                          </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-5 space-y-3 pb-32 pointer-events-auto">
                          {getArr(mLocal.notes).length === 0 ? (
                            <div className={`text-center py-20 ${t.textSub} text-[15px] font-bold`}>작성된 예배 노트가 없습니다.</div>
                          ) : (
                            getArr(mLocal.notes).map(([dKey, dVal]) => (
                              <div
                                key={dKey}
                                onClick={() => {
                                  setDate(dKey);
                                  closeModal();
                                }}
                                className={`${t.cardBg} p-5 rounded-2xl border ${t.border} cursor-pointer flex flex-col gap-1.5`}
                              >
                                <div className="flex justify-between items-center">
                                  <span className="text-[12px] font-bold text-[#3B82F6]">{dKey}</span>
                                  <span className={`text-[12px] font-medium ${t.textSub}`}>설교자: {dVal.sermonPreacher || '미입력'}</span>
                                </div>
                                <h3 className={`text-[15px] font-bold ${t.textMain}`}>{dVal.sermonTitle || '제목 없는 예배 노트'}</h3>
                                <p className={`text-[12px] font-medium ${t.textSub} truncate`}>본문: {dVal.sermonReference || '본문 없음'}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {modal.type === 'strongsDic' &&
                      mLocal.word &&
                      (() => {
                        const w = mLocal.word;
                        return (
                          <div className={`flex flex-col h-full ${t.bgBody} overflow-hidden rounded-t-3xl`}>
                            <div className={`${t.bgElevated} flex items-center justify-between px-6 py-5 shrink-0 border-b ${t.border}`}>
                              <span className={`text-[18px] font-bold ${t.textMain}`}>원어 사전</span>
                              <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                                닫기
                              </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 pointer-events-auto">
                              <div className={`p-6 ${t.cardBg} border ${t.border} rounded-3xl text-center flex flex-col items-center relative`}>
                                <button
                                  onClick={() => {
                                    if (!window.speechSynthesis || !w.pron) return;
                                    const u = new SpeechSynthesisUtterance(w.pron);
                                    u.lang = 'en-US';
                                    window.speechSynthesis.speak(u);
                                  }}
                                  className="absolute top-4 right-4 bg-[#3B82F6]/10 text-[#3B82F6] px-3 py-1.5 rounded-xl text-[12px] font-bold cursor-pointer"
                                >
                                  발음 듣기
                                </button>
                                <span className={`text-[48px] font-bold ${t.textMain} mt-6 mb-2`} dir={w.strongs?.startsWith('H') ? 'rtl' : 'ltr'}>
                                  {w.orig || w.original_word || w.hebrew}
                                </span>
                                <span className={`text-[15px] ${t.textSub} font-bold mb-4`}>[{w.pronunciation || w.pron}]</span>
                                <div className="flex flex-wrap gap-2 justify-center items-center">
                                  <span className="bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white px-4 py-1.5 rounded-xl text-[12px] font-bold">
                                    스트롱 코드 {w.strongs_id || w.strongs}
                                  </span>
                                  {w.grammar && (
                                    <span className={`${t.bgElevated} ${t.textMain} px-4 py-1.5 rounded-xl text-[12px] font-bold`}>{w.grammar}</span>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div className={`${t.cardBg} p-5 rounded-2xl border ${t.border} flex flex-col`}>
                                  <span className={`block text-[12px] font-bold ${t.textSub} mb-2`}>한국어 뜻</span>
                                  <span className={`text-[15px] font-bold ${t.textMain} break-keep mt-auto`}>
                                    {w.meaning || w.kor || w.korean_trans}
                                  </span>
                                </div>
                                <div className={`${t.cardBg} p-5 rounded-2xl border ${t.border} flex flex-col`}>
                                  <span className={`block text-[12px] font-bold ${t.textSub} mb-2`}>영문 표기</span>
                                  <span className={`text-[15px] font-bold ${t.textMain} break-keep mt-auto`}>{w.eng || w.gloss || '없음'}</span>
                                </div>
                              </div>

                              <div className={`${t.cardBg} p-5 rounded-2xl border ${t.border}`}>
                                <h4 className={`font-bold ${t.textMain} text-[15px] mb-2`}>상세 해석 및 어원</h4>
                                <p className={`text-[15px] ${t.textSub} leading-relaxed whitespace-pre-wrap break-keep`}>
                                  {w.description || w.desc || '등록된 어원 정보가 없습니다.'}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                    {modal.type === 'bibleRef' && (
                      <div className="flex flex-col h-full gap-4 p-5 pointer-events-auto">
                        <div className="bg-[#3B82F6]/10 p-4 rounded-2xl">
                          <span className="text-[12px] font-bold text-[#3B82F6] block">
                            복사 버튼을 눌러 복사한 뒤 원하는 노트에 붙여넣으세요.
                          </span>
                        </div>
                        <div className={`space-y-4 p-5 ${t.cardBg} rounded-2xl leading-relaxed text-[15px] ${t.textMain} overflow-y-auto flex-1 border ${t.border}`}>
                          {getArr(mLocal.verses).map((v, i) => {
                            const copyText = `> [${v.ref}] ${cleanText(v.text || v)}\n`;
                            return (
                              <div key={i} className={`flex items-start gap-3 pb-4 border-b ${t.border} last:border-0 last:pb-0`}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(copyText);
                                    alert('말씀이 복사되었습니다.');
                                  }}
                                  className={`shrink-0 py-1.5 px-3 ${t.bgElevated} rounded-xl text-[12px] font-bold ${t.textMain} cursor-pointer`}
                                >
                                  복사
                                </button>
                                <p className="flex-1 pt-0.5">
                                  <span className="text-[#3B82F6] font-bold mr-2">{v.ref?.split(' ')[1] || v.vIdx}</span>
                                  {cleanText(v.text || v)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {modal.type === 'thanksDeclaration' && (
                      <div className="space-y-4 p-5 pointer-events-auto">
                        <div className="flex justify-end">
                          <button
                            onClick={() => {
                              const txt = getArr(mLocal?.thanksDeclarations, ['', ''])
                                .map((q, i) => `${i + 1}.${q}`)
                                .join('\n');
                              navigator.clipboard.writeText(txt);
                              alert('복사되었습니다.');
                            }}
                            className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                          >
                            전체 복사
                          </button>
                        </div>
                        {[0, 1].map((i) => (
                          <div key={i} className="flex flex-col gap-2">
                            <span className={`text-[12px] font-bold px-1 ${t.textSub}`}>{i + 1}번째 감사 선포</span>
                            <textarea
                              value={(mLocal.thanksDeclarations || ['', ''])[i] || ''}
                              onChange={(e) => {
                                const next = [...(mLocal.thanksDeclarations || ['', ''])];
                                next[i] = e.target.value;
                                setMLocal({ ...mLocal, thanksDeclarations: next });
                                updateDay({ thanksDeclarations: next, checks: { ...(currDay.checks || {}), 감사: true } });
                              }}
                              onInput={handleAutoResize}
                              className={`w-full p-4 rounded-2xl ${t.bgInput} ${t.textMain} min-h-[80px] resize-none overflow-hidden border outline-none text-[15px] whitespace-pre-wrap focus:border-[#3B82F6]`}
                              placeholder="나는 ~를 감사합니다."
                              onPointerDown={(e) => e.stopPropagation()}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {modal.type === 'applyQuestion' && (
                      <div className="space-y-4 p-5 pointer-events-auto">
                        <div className="flex justify-end mb-2">
                          <button
                            onClick={() => {
                              const txt = getArr(mLocal?.applyQuestions)
                                .map((q, i) => `${i + 1}.${q}`)
                                .join('\n');
                              navigator.clipboard.writeText(txt);
                              alert('복사되었습니다.');
                            }}
                            className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                          >
                            전체 복사
                          </button>
                        </div>
                        {getArr(mLocal.applyQuestions).map((qItem, i) => (
                          <div key={i} className="flex gap-2 items-center">
                            <textarea
                              value={qItem || ''}
                              onChange={(e) => {
                                const n = [...getArr(mLocal.applyQuestions)];
                                n[i] = e.target.value;
                                setMLocal({ ...mLocal, applyQuestions: n });
                                updateDay({ applyQuestions: n });
                              }}
                              onInput={handleAutoResize}
                              className={`flex-1 min-h-[60px] p-4 rounded-2xl ${t.bgInput} ${t.textMain} border outline-none resize-none overflow-hidden text-[15px] whitespace-pre-wrap focus:border-[#3B82F6]`}
                              onPointerDown={(e) => e.stopPropagation()}
                            />
                            <button
                              onClick={() => {
                                const n = [...getArr(mLocal.applyQuestions)];
                                n.splice(i, 1);
                                setMLocal({ ...mLocal, applyQuestions: n });
                                updateDay({ applyQuestions: n });
                              }}
                              className={`${t.btnSecondary} text-[12px] px-3.5 py-4 rounded-2xl font-bold shrink-0 cursor-pointer`}
                            >
                              삭제
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            const n = [...getArr(mLocal.applyQuestions), ''];
                            setMLocal({ ...mLocal, applyQuestions: n });
                            updateDay({ applyQuestions: n });
                          }}
                          className={`w-full py-3.5 border border-dashed ${t.border} ${t.textSub} font-bold rounded-2xl text-[15px] hover:border-[#3B82F6] hover:text-[#3B82F6] cursor-pointer`}
                        >
                          + 질문 추가
                        </button>
                      </div>
                    )}

                    {modal.type === 'globalPrayer' && (
                      <div className={`flex flex-col h-full ${t.bgBody} absolute inset-0 z-50`}>
                        <div className={`flex justify-between items-center px-5 py-4 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>나의 기도제목</h2>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => {
                                const txt = getArr(mLocal)
                                  .filter((p) => p.status === 'praying')
                                  .map((p, i) => `${i + 1}.${p.text}`)
                                  .join('\n');
                                navigator.clipboard.writeText(txt);
                                alert('기도제목이 복사되었습니다.');
                              }}
                              className={`${t.btnSecondary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                            >
                              복사
                            </button>
                            <button onClick={closeModal} className={`${t.btnPrimary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                              닫기
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5 hide-scrollbar">
                          <div className="flex flex-col gap-3">
                            <span className="text-[12px] font-bold text-[#3B82F6] px-1">
                              기도 중인 제목 ({getArr(mLocal).filter((p) => p.status === 'praying').length})
                            </span>

                            <div className="flex flex-col gap-2.5">
                              {getArr(mLocal)
                                .filter((p) => p.status === 'praying')
                                .map((p) => (
                                  <div key={p.id} className={`flex gap-3 items-center p-3.5 rounded-2xl ${t.cardBg} border ${t.border}`}>
                                    <textarea
                                      value={p.text || ''}
                                      onChange={(e) => setMLocal(getArr(mLocal).map((pr) => (pr.id === p.id ? { ...pr, text: e.target.value } : pr)))}
                                      onInput={handleAutoResize}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      placeholder="기도제목을 입력하세요..."
                                      className={`flex-1 min-w-0 bg-transparent text-[15px] ${t.textMain} outline-none resize-none overflow-hidden leading-relaxed min-h-[44px]`}
                                    />
                                    <div className="flex flex-col gap-1.5 shrink-0">
                                      <button
                                        onClick={() => {
                                          if (!p.text || !p.text.trim()) return alert('전송할 기도제목이 없습니다.');
                                          try {
                                            const uName = authUser?.name || '나';
                                            const cellData = JSON.parse(localStorage.getItem('global_cell_data') || '{}');
                                            const curPrayers = Array.isArray(cellData.groupPrayers) ? [...cellData.groupPrayers] : [];
                                            curPrayers.push({ id: Date.now(), name: uName, text: p.text.trim(), status: 'praying' });
                                            const nextCellData = { ...cellData, groupPrayers: curPrayers };
                                            localStorage.setItem('global_cell_data', JSON.stringify(nextCellData));
                                            if (supabase && authUser?.group)
                                              supabase.from('cell_groups').upsert([{ group_name: authUser.group, data: nextCellData }]).then();
                                            alert('목장 모임 식구 기도제목으로 전송되었습니다.');
                                          } catch (e) {
                                            alert('전송 중 오류가 발생했습니다.');
                                          }
                                        }}
                                        className="px-3 py-1.5 bg-[#3B82F6]/10 text-[#3B82F6] rounded-xl text-[12px] font-bold cursor-pointer"
                                      >
                                        목장으로
                                      </button>
                                      <button
                                        onClick={() => setMLocal(getArr(mLocal).map((pr) => (pr.id === p.id ? { ...pr, status: 'answered' } : pr)))}
                                        className={`px-3 py-1.5 ${t.btnSecondary} rounded-xl text-[12px] font-bold cursor-pointer`}
                                      >
                                        응답 완료
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>

                            <button
                              onClick={() => {
                                setMLocal([...getArr(mLocal), { id: Date.now(), text: '', status: 'praying' }]);
                                updateDay({ checks: { ...(currDay.checks || {}), 기도하기: true } });
                              }}
                              className={`w-full py-3.5 rounded-2xl border border-dashed ${t.border} text-[15px] font-bold text-[#3B82F6] cursor-pointer`}
                            >
                              + 새로운 기도제목 추가
                            </button>
                          </div>

                          {getArr(mLocal).filter((p) => p.status === 'answered').length > 0 && (
                            <div className={`flex flex-col gap-2.5 pt-4 border-t ${t.border}`}>
                              <span className={`text-[12px] font-bold ${t.textSub} px-1`}>
                                응답 받은 기도 ({getArr(mLocal).filter((p) => p.status === 'answered').length})
                              </span>
                              {getArr(mLocal)
                                .filter((p) => p.status === 'answered')
                                .map((p) => (
                                  <div key={p.id} className={`flex gap-3 items-center p-3.5 rounded-2xl ${t.bgElevated} opacity-80`}>
                                    <span className={`flex-1 min-w-0 text-[15px] ${t.textSub} line-through break-keep`}>{p.text}</span>
                                    <button
                                      onClick={() => setMLocal(getArr(mLocal).filter((pr) => pr.id !== p.id))}
                                      className={`text-[12px] font-bold ${t.btnSecondary} px-3 py-1.5 rounded-xl shrink-0 cursor-pointer`}
                                    >
                                      삭제
                                    </button>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {modal.type === 'globalIntercession' && (
                      <div className={`flex flex-col h-full ${t.bgBody} absolute inset-0 z-50`}>
                        <div className={`flex justify-between items-center px-5 py-4 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>이웃 중보기도</h2>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => {
                                const txt = getArr(mLocal)
                                  .filter((p) => p.status === 'praying')
                                  .map((p, i) => `${i + 1}.${p.text}`)
                                  .join('\n');
                                navigator.clipboard.writeText(txt);
                                alert('중보기도가 복사되었습니다.');
                              }}
                              className={`${t.btnSecondary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}
                            >
                              복사
                            </button>
                            <button onClick={closeModal} className={`${t.btnPrimary} px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                              닫기
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-5 hide-scrollbar">
                          <div className="flex flex-col gap-3">
                            <span className="text-[12px] font-bold text-[#3B82F6] px-1">
                              중보 중인 제목 ({getArr(mLocal).filter((p) => p.status === 'praying').length})
                            </span>

                            <div className="flex flex-col gap-2.5">
                              {getArr(mLocal)
                                .filter((p) => p.status === 'praying')
                                .map((p) => (
                                  <div key={p.id} className={`flex gap-3 items-center p-3.5 rounded-2xl ${t.cardBg} border ${t.border}`}>
                                    <textarea
                                      value={p.text || ''}
                                      onChange={(e) => setMLocal(getArr(mLocal).map((pr) => (pr.id === p.id ? { ...pr, text: e.target.value } : pr)))}
                                      onInput={handleAutoResize}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      placeholder="중보기도 제목을 입력하세요..."
                                      className={`flex-1 min-w-0 bg-transparent text-[15px] ${t.textMain} outline-none resize-none overflow-hidden leading-relaxed min-h-[44px]`}
                                    />
                                    <button
                                      onClick={() => setMLocal(getArr(mLocal).map((pr) => (pr.id === p.id ? { ...pr, status: 'answered' } : pr)))}
                                      className={`px-3 py-2 ${t.btnSecondary} rounded-xl text-[12px] font-bold shrink-0 cursor-pointer`}
                                    >
                                      응답 완료
                                    </button>
                                  </div>
                                ))}
                            </div>

                            <button
                              onClick={() => {
                                setMLocal([...getArr(mLocal), { id: Date.now(), text: '', status: 'praying' }]);
                                updateDay({ checks: { ...(currDay.checks || {}), 기도하기: true } });
                              }}
                              className={`w-full py-3.5 rounded-2xl border border-dashed ${t.border} text-[15px] font-bold text-[#3B82F6] cursor-pointer`}
                            >
                              + 새로운 중보기도 추가
                            </button>
                          </div>

                          {getArr(mLocal).filter((p) => p.status === 'answered').length > 0 && (
                            <div className={`flex flex-col gap-2.5 pt-4 border-t ${t.border}`}>
                              <span className={`text-[12px] font-bold ${t.textSub} px-1`}>
                                응답 받은 중보기도 ({getArr(mLocal).filter((p) => p.status === 'answered').length})
                              </span>
                              {getArr(mLocal)
                                .filter((p) => p.status === 'answered')
                                .map((p) => (
                                  <div key={p.id} className={`flex gap-3 items-center p-3.5 rounded-2xl ${t.bgElevated} opacity-80`}>
                                    <span className={`flex-1 min-w-0 text-[15px] ${t.textSub} line-through break-keep`}>{p.text}</span>
                                    <button
                                      onClick={() => setMLocal(getArr(mLocal).filter((pr) => pr.id !== p.id))}
                                      className={`text-[12px] font-bold ${t.btnSecondary} px-3 py-1.5 rounded-xl shrink-0 cursor-pointer`}
                                    >
                                      삭제
                                    </button>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {modal.type === 'bibleChallenge' &&
                      (() => {
                        const startDate = localStorage.getItem('readChallengeStart') || readChallengeStart || '2027-01-01';
                        const startD = new Date(`${startDate}T00:00:00`);
                        const todayD = new Date(`${getLocalToday()}T00:00:00`);
                        const dDay = Math.max(1, Math.floor((todayD.getTime() - startD.getTime()) / 86400000) + 1);

                        return (
                          <div className="flex flex-col gap-4 p-5 pointer-events-auto">
                            <div className={`${t.cardBg} p-5 rounded-3xl border ${t.border} text-center flex flex-col gap-3`}>
                              <div className="flex items-center justify-center gap-3">
                                <span className={`text-[12px] font-bold ${t.textSub}`}>전체 통독 진행률</span>
                                <div className={`flex items-center ${t.bgElevated} px-3 py-1.5 rounded-xl`}>
                                  <span className="text-[12px] font-bold text-[#3B82F6] mr-2">시작일</span>
                                  <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => {
                                      setReadChallengeStart(e.target.value);
                                      localStorage.setItem('readChallengeStart', e.target.value);
                                    }}
                                    className="bg-transparent text-[12px] font-bold text-[#3B82F6] outline-none cursor-pointer"
                                  />
                                </div>
                              </div>
                              <span className="text-[18px] font-bold text-[#3B82F6]">{dDay > 0 ? `${dDay}일차` : '시작 전'}</span>
                              <div className={`w-full ${t.bgElevated} rounded-full h-3 overflow-hidden mt-1`}>
                                <div className="bg-gradient-to-r from-[#2563EB] to-[#4F46E5] h-full transition-all duration-700" style={{ width: `${bibleProgress}%` }} />
                              </div>
                              <div className={`flex justify-between text-[12px] font-bold ${t.textMain} px-1`}>
                                <span>완독: {readChapsCount}장</span>
                                <span className="text-[#3B82F6]">진행도 {bibleProgress}%</span>
                              </div>
                            </div>

                            {getArr(bibles).map((b) => {
                              const total = getArr(b.chapters).length;
                              let read = 0;
                              const chaps = getArr(b.chapters).map((verses, chIdx) => {
                                const chNum = chIdx + 1;
                                const isRead =
                                  getArr(verses).length > 0 && getArr(verses).every((_, vIdx) => readVerses[`${b.name}-${chNum}-${vIdx}`]);
                                if (isRead) read++;
                                return { chNum, isRead };
                              });
                              return (
                                <div
                                  key={b.name}
                                  className={`p-5 rounded-2xl border ${read === total ? 'border-2 border-[#3B82F6]' : `${t.border} ${t.cardBg}`} text-left`}
                                >
                                  <div className="flex justify-between items-center mb-3">
                                    <h4 className={`font-bold ${t.textMain} text-[15px]`}>
                                      {getKoName(b.name)}{' '}
                                      <span className={`text-[12px] font-medium ${t.textSub} ml-1`}>
                                        ({read}/{total})
                                      </span>
                                    </h4>
                                    {read === total && (
                                      <span className="text-[12px] font-bold text-[#3B82F6] bg-[#3B82F6]/10 px-2.5 py-1 rounded-lg">완독</span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {chaps.map((c) => (
                                      <div
                                        key={c.chNum}
                                        onClick={() => {
                                          setCurrentChapId(`${b.name}-${c.chNum}`);
                                          setBibleViewMode('read');
                                          setActiveScreen('bible');
                                          closeModal();
                                        }}
                                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-[12px] font-bold border transition-colors cursor-pointer ${
                                          c.isRead ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] border-[#3B82F6] text-white' : `${t.bgElevated} ${t.textMain} border-transparent`
                                        }`}
                                      >
                                        {c.chNum}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}

                    {modal.type === 'bibleChapterSelect' &&
                      (() => {
                        const b = mLocal.book;
                        return (
                          <div className="flex flex-col gap-4 p-6 pointer-events-auto">
                            <h4 className={`font-bold ${t.textMain} text-[18px] mb-3 text-center`}>{getKoName(b.name)}</h4>
                            <div className="grid grid-cols-5 gap-2.5 max-h-[60vh] overflow-y-auto hide-scrollbar p-1">
                              {getArr(b.chapters).map((_, i) => {
                                const isRead = readVerses[`${b.name}-${i + 1}-0`];
                                return (
                                  <button
                                    key={i}
                                    onClick={() => {
                                      setCurrentChapId(`${b.name}-${i + 1}`);
                                      setBibleViewMode('read');
                                      setActiveScreen('bible');
                                      closeModal();
                                    }}
                                    className={`aspect-square rounded-2xl text-[15px] font-bold transition-colors cursor-pointer ${
                                      isRead ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white' : `${t.cardBg} ${t.textMain} border ${t.border}`
                                    }`}
                                  >
                                    {i + 1}장
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                    {modal.type === 'bibleNoteCreate' && (
                      <div className="flex flex-col gap-4 h-full p-5 pointer-events-auto">
                        <div className={`p-5 ${t.cardBg} rounded-2xl border ${t.border} max-h-[200px] overflow-y-auto`}>
                          <h4 className={`font-bold ${t.textMain} mb-2 text-[12px]`}>선택한 말씀</h4>
                          {getArr(mLocal.verses).map((v, i) => (
                            <p key={i} className={`text-[15px] ${t.textMain} mb-2 leading-relaxed`}>
                              <span className="font-bold text-[#3B82F6] mr-2">{v.ref}</span> {v.text}
                            </p>
                          ))}
                        </div>
                        <div className="flex-1 flex flex-col">
                          <h4 className={`font-bold ${t.textMain} mb-2 text-[12px] px-1`}>말씀 묵상과 나눔</h4>
                          <textarea
                            value={mLocal.note || ''}
                            onChange={(e) => setMLocal({ ...mLocal, note: e.target.value })}
                            className={`w-full flex-1 p-5 rounded-2xl ${t.bgInput} ${t.textMain} border ${t.border} outline-none resize-none leading-relaxed text-[15px] focus:border-[#3B82F6]`}
                            placeholder="이 말씀을 통해 깨달은 은혜와 묵상을 자유롭게 기록하세요..."
                            onPointerDown={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                    )}

                    {modal.type === 'bibleNoteList' && (
                      <div className={`flex flex-col h-full ${t.bgBody} absolute inset-0 z-50 pointer-events-auto`}>
                        <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>기록된 말씀 노트</h2>
                          <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                            닫기
                          </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-5 relative pb-32">
                          {getArr([mLocal].flat()).map((n) => (
                            <div key={n.id} className="w-full max-w-2xl mx-auto mb-6">
                              <div className="flex justify-between items-center mb-3 px-2">
                                <span className={`text-[12px] ${t.textSub} font-bold`}>{n.date} 작성</span>
                                <button
                                  onClick={() => {
                                    if (window.confirm('삭제하시겠습니까?')) {
                                      setBibleNotes((prev) => getArr(prev).filter((x) => x.id !== n.id));
                                      closeModal();
                                    }
                                  }}
                                  className={`${t.btnSecondary} text-[12px] font-bold px-3 py-1 rounded-lg cursor-pointer`}
                                >
                                  삭제
                                </button>
                              </div>
                              <div className={`${t.cardBg} rounded-2xl border ${t.border} p-5 mb-3`}>
                                {getArr(n.verses).map((v, i) => (
                                  <p key={i} className={`mb-2 last:mb-0 text-[15px] leading-relaxed ${t.textMain}`}>
                                    <span className="font-bold text-[#3B82F6] mr-2">{v.ref}</span>
                                    {v.text}
                                  </p>
                                ))}
                              </div>
                              <div className={`rounded-2xl ${t.cardBg} border ${t.border} p-5`}>
                                <p className={`text-[15px] leading-relaxed ${t.textMain} whitespace-pre-wrap break-keep`}>{n.note}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {modal.type === 'pipelineGuide' && (
                      <div className={`flex flex-col h-[90vh] sm:h-[85vh] w-full max-w-[600px] mx-auto rounded-t-3xl sm:rounded-3xl overflow-hidden ${t.pageBg} absolute bottom-0 sm:static pointer-events-auto border ${t.border}`}>
                        <div className={`flex justify-between items-center px-6 py-5 ${t.cardBg} border-b ${t.border} shrink-0`}>
                          <h2 className={`text-[18px] font-bold tracking-tight ${t.textMain}`}>앱 활용 가이드북</h2>
                          <button onClick={closeModal} className={`${t.btnSecondary} px-4 py-2 rounded-xl text-[12px] font-bold cursor-pointer`}>
                            닫기
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-6 py-6 hide-scrollbar flex flex-col space-y-5">
                          <p className={`text-[15px] font-medium ${t.textSub} leading-relaxed break-keep`}>
                            각 페이지가 어떻게 연결되어 영적 성장을 돕는지 한눈에 확인해보세요.
                          </p>

                          <div className={`divide-y ${isDarkMode ? 'divide-[#262A32]' : 'divide-[#E5E8EB]'} border-t border-b ${t.border}`}>
                            {[
                              { step: '1단계 · 기록', title: '일상의 기록', desc: '매일 아침 묵상과 주일 설교를 기록하면 영적 데이터베이스에 자동으로 축적됩니다.' },
                              { step: '2단계 · 분석', title: '심층 묵상과 통찰', desc: '기록된 노트를 바탕으로 핵심 구절과 묵상 흐름을 체계적으로 정리합니다.' },
                              { step: '3단계 · 실천', title: '삶의 훈련과 트래킹', desc: '도출된 적용 질문들을 삶의 현장에 맞게 실천 과제로 바꾸고 완료 여부를 점검합니다.' },
                              { step: '4단계 · 나눔', title: '공동체 나눔과 확장', desc: '혼자만의 묵상에 머물지 않고 실천한 은혜를 목장 모임과 게시판에 나눕니다.' }
                            ].map((s, idx) => (
                              <div key={idx} className="py-4 space-y-1">
                                <span className="text-[12px] font-bold text-[#3B82F6] block">{s.step}</span>
                                <h3 className={`text-[15px] font-bold ${t.textMain}`}>{s.title}</h3>
                                <p className={`text-[15px] ${t.textSub} leading-relaxed break-keep`}>{s.desc}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
           
         
{activeScreen === 'home' && authUser && (
  <LeatherDiaryCoverOverlay
    isOpen={showDiaryCover}
    onClose={() => setShowDiaryCover(false)}
    onOpenFullDiary={() => {
      setShowDiaryCover(false);
      setIsThanksBookOpen(true);
    }}
    date={date}
    setDate={setDate}
    currDay={currDay}
    updateDay={updateDay}
    globalPrayers={globalPrayers}
    authUser={authUser}
    setActiveScreen={setActiveScreen}
  />
)}

{authUser && (
  <ThanksDiaryBook
    isOpen={isThanksBookOpen}
    onClose={() => {
      setIsThanksBookOpen(false);
      syncDiaryAndPrayersToDaily();
    }}
    isDarkMode={isDarkMode}
    initialDate={date}
    setDate={setDate}
    onDateChange={setDate}
    updateDay={updateDay}
    currDay={currDay}
    globalPrayers={globalPrayers}
    setGlobalPrayers={setGlobalPrayers}
    authUser={authUser}
    setActiveScreen={(screen) => {
      setIsThanksBookOpen(false);
      syncDiaryAndPrayersToDaily();
      setActiveScreen(screen);
    }}
  />
)}

          <RadioPopup supabase={supabase} isAdmin={authUser?.role === 'admin'} />
          {activeScreen === 'blossomWorkshop' && <BlossomGlobalFontBar isDark={isDarkMode} />}
          <AppMaintenanceNoticeOverlay
            supabase={supabase}
            authUser={authUser}
            isVaultAuthorized={privateVault?.authorized}
            isDarkMode={isDarkMode}
          />

          {/* 원스트림 글로벌 사이드시트 */}
          {globalDrawer && globalDrawer.isOpen && (
            <div className="fixed inset-0 z-[400] flex justify-end bg-black/50 pointer-events-auto">
              <div
                className={`w-full max-w-[480px] h-full flex flex-col border-l ${
                  isDarkMode ? 'bg-[#101216] border-[#262A32] text-white' : 'bg-white border-[#E5E8EB] text-[#191F28]'
                }`}
              >
                <div className={`p-4 border-b ${t.border} flex justify-between items-center shrink-0`}>
                  <span className="font-bold text-[15px]">
                    {globalDrawer.type === 'prayerBox' ? '나의 기도 보관함' : '적용 질문 트래커'}
                  </span>
                  <button
                    onClick={closeGlobalDrawer}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-bold ${t.btnSecondary} cursor-pointer`}
                  >
                    닫기
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 hide-scrollbar">
                  {globalDrawer.type === 'prayerBox' && (
                    <PrayerBox
                      t={t}
                      isDarkMode={isDarkMode}
                      setActiveScreen={setActiveScreen}
                      isSidebarOpen={false}
                      setIsSidebarOpen={() => {}}
                      SubPageHeader={SubPageHeader}
                      globalPrayers={globalPrayers}
                      setGlobalPrayers={setGlobalPrayers}
                      globalIntercessions={globalIntercessions}
                      setGlobalIntercessions={setGlobalIntercessions}
                      date={date}
                      currDay={currDay}
                      updateDay={updateDay}
                      openModal={openModal}
                      getArr={getArr}
                      authUser={authUser}
                    />
                  )}
                  {globalDrawer.type === 'applyTracker' && (
                    <ApplyTracker
                      t={t}
                      isDarkMode={isDarkMode}
                      setActiveScreen={setActiveScreen}
                      isSidebarOpen={false}
                      setIsSidebarOpen={() => {}}
                      SubPageHeader={SubPageHeader}
                      getArr={getArr}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppErrorBoundary>
  );
}