// src/pages/PrayerBox.js
// 기도수첩 & 감사다이어리 양방향 실시간 연동 Pro v4.0 (10개 단위 페이지네이션 · 1/N 바로 이동)
// - 고정 넘버링(No. 01, 02...) · 순서 재정렬(드래그/↑↓) · 상단 고정(★ 핀) · 한눈에 보기(기도수첩 목차)
// - 날짜별 다이어리 뷰 & 미니 달력(오래 지나도 "그날 무슨 기도를 했지?" 발자취·메모·응답까지 한눈에 확인)
// - 감사다이어리(ThanksDiaryBook / qt_daily / days_data / globalPrayers) 100% 양방향 유기적 동기화
// - 영적 5종세트('기도하기') 자동 체크 · 인라인 수정 · 응답 감사 일기 자동 기록 · KST 날짜 보정
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Edit3,
  FileText,
  GripVertical,
  LayoutGrid,
  List,
  Menu,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Target,
  Trash2,
  Users,
  X
} from 'lucide-react';
import ChurchSketchIcon from '../components/ChurchSketchIcon';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';

// =====================================================================
// 레거시 암호화 호환 복호화 (구버전 ENC_GTC_v1/v2 무손실 읽기 + 다이어리/App 호환 평문 저장)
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

const decryptField = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (cipherText.startsWith(ENC_PREFIX_V2)) {
    try {
      const rawCipher = cipherText.replace(ENC_PREFIX_V2, '');
      const bytes = CryptoJS.AES.decrypt(rawCipher, CHAT_SECRET_KEY);
      return bytes.toString(CryptoJS.enc.Utf8) || cipherText;
    } catch (_) {
      return cipherText;
    }
  }
  if (cipherText.startsWith(ENC_PREFIX_V1)) {
    try {
      return decodeURIComponent(atob(cipherText.replace(ENC_PREFIX_V1, '')));
    } catch (_) {
      return cipherText;
    }
  }
  return cipherText;
};

// 한국 로컬 날짜(YYYY-MM-DD) — 새벽 0~9시 UTC 전날 밀림 방지
const getLocalTodayYmd = () => {
  const offsetMs = new Date().getTimezoneOffset() * 60000;
  return new Date(Date.now() - offsetMs).toISOString().split('T')[0];
};

const toKstYmdFromEpoch = (ms) => {
  const num = Number(ms);
  if (!Number.isFinite(num) || num < 1577836800000 || num > 4102444800000) return '';
  const offsetMs = new Date().getTimezoneOffset() * 60000;
  return new Date(num - offsetMs).toISOString().split('T')[0];
};

const extractYmd = (item) => {
  if (!item || typeof item !== 'object') return '';
  const candidates = [item.date, item.day, item.createdAt, item.created_at];
  for (const raw of candidates) {
    if (!raw) continue;
    const m = String(raw).trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  if (item.id && /^\d{13}$/.test(String(item.id))) {
    return toKstYmdFromEpoch(Number(item.id));
  }
  return '';
};

const calcDaysElapsed = (ymd) => {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const today = getLocalTodayYmd();
  const [y1, m1, d1] = ymd.split('-').map(Number);
  const [y2, m2, d2] = today.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  const diff = Math.round((t2 - t1) / 86400000);
  if (diff <= 0) return '오늘';
  return `${diff + 1}일째`;
};

const formatKoreanDateLabel = (ymd) => {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '날짜 미지정';
  const [y, m, d] = ymd.split('-').map(Number);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d).getDay()];
  return `${y}년 ${m}월 ${d}일 (${wd})`;
};

const getLocal = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    if (!v || v === 'null' || v === 'undefined') return fallback;
    const parsed = JSON.parse(v);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const setLocal = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (
          k.startsWith('thanks_book_sketch_') ||
          k.startsWith('thanks_book_monthly_draw_') ||
          k.startsWith('thanks_book_photo_')
        ) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem(key, JSON.stringify(val));
    } catch (__) {}
  }
};

const PRAYER_META_KEY = 'prayer_notebook_meta_v2'; // { [id]: { orderNo, pinned, prayedDates:[], notes:[], customDate } }
const PRAYER_DELETED_KEY = 'prayer_notebook_deleted_v2'; // 삭제된 다이어리 연동 항목 재등장 방지

function loadYouTubeIframeAPI() {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      resolve(window.YT);
    };
    if (!document.getElementById('youtube-iframe-api-script')) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  });
}

const SectionHeader = ({ title, desc, borderClass, textSub }) => (
  <div className={`space-y-1 border-b ${borderClass} pb-3 mb-3.5 text-left`}>
    <h2 className="text-[16px] font-bold tracking-tight">{title}</h2>
    <p className={`text-[12.5px] leading-relaxed ${textSub} break-keep`}>{desc}</p>
  </div>
);

const ContentTitle = ({ children }) => (
  <h3 className="text-[13.5px] font-bold mt-4 mb-1.5 text-[#2563EB] text-left">{children}</h3>
);

const ContentP = ({ children, textSub }) => (
  <p className={`text-[13.5px] leading-[1.8] mb-2.5 break-keep whitespace-pre-wrap text-left ${textSub}`}>
    {children}
  </p>
);

const InputBox = ({ id, label, placeholder, isTextarea = false, stateObj = {}, stateSetter, inputClass }) => (
  <div className="space-y-1 mb-3 text-left">
    <label className="text-[12.5px] font-bold block">{label}</label>
    {isTextarea ? (
      <textarea
        rows={3}
        value={(stateObj && stateObj[id]) || ''}
        onChange={(e) => stateSetter && stateSetter({ ...(stateObj || {}), [id]: e.target.value })}
        placeholder={placeholder}
        className={`w-full p-2.5 text-[13.5px] leading-relaxed rounded-xl outline-none resize-none border select-text ${inputClass}`}
      />
    ) : (
      <input
        type="text"
        value={(stateObj && stateObj[id]) || ''}
        onChange={(e) => stateSetter && stateSetter({ ...(stateObj || {}), [id]: e.target.value })}
        placeholder={placeholder}
        className={`w-full h-10 px-3 text-[13.5px] font-medium rounded-xl outline-none border select-text ${inputClass}`}
      />
    )}
  </div>
);

const CheckItem = ({ isChecked = false, onToggle, label, borderClass, textMain, textSub }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`w-full flex items-start gap-2.5 py-2 border-b ${borderClass} last:border-b-0 text-left cursor-pointer`}
  >
    <span
      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
        isChecked ? 'bg-[#2563EB] border-[#2563EB] text-white' : borderClass
      }`}
    >
      {isChecked && <Check className="w-3 h-3" />}
    </span>
    <span className={`text-[13px] font-medium leading-snug ${isChecked ? `${textSub} line-through` : textMain}`}>
      {label}
    </span>
  </button>
);

const PRAYER_QUICK_CHIPS = ['#가족', '#건강회복', '#교회·목장', '#진로지혜', '#회개와결단', '#감사'];

const normalizeSignature = (dateStr, textStr) =>
  `${String(dateStr || '').trim()}::${String(textStr || '').replace(/\s+/g, ' ').trim().toLowerCase()}`;

export default function PrayerBox({
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  globalPrayers = [],
  setGlobalPrayers,
  globalIntercessions = [],
  setGlobalIntercessions,
  openModal,
  getArr,
  authUser,
  date,
  currDay,
  updateDay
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
  const targetDateYmd = date || getLocalTodayYmd();

  const [secretPrayers, setSecretPrayers] = useState([]);
  const [toastMsg, setToastMsg] = useState(null);
  const [activeTab, setActiveTab] = useState('prayerRoom');
  const [syncTick, setSyncTick] = useState(0);

  // 기도수첩 메타데이터 (고정 넘버링 · 핀 고정 · 날짜별 기도 발자취 · 기도 메모)
  const [prayerMeta, setPrayerMeta] = useState(() => getLocal(PRAYER_META_KEY, {}));
  useEffect(() => {
    setLocal(PRAYER_META_KEY, prayerMeta);
  }, [prayerMeta]);

  // 기도수첩 UI 상태
  const [prayerFilter, setPrayerFilter] = useState('all'); // 'all' | 'my' | 'inter' | 'answered' | 'todayPrayed'
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState('number'); // 'number' | 'newest' | 'oldest' | 'unprayed'
  const [viewLayout, setViewLayout] = useState('notebook'); // 'notebook' | 'journal' | 'list' | 'cards'

  // 새 기도 입력
  const [quickPrayerText, setQuickPrayerText] = useState('');
  const [quickPrayerType, setQuickPrayerType] = useState('my'); // 'my' | 'inter'
  const [quickPrayerDate, setQuickPrayerDate] = useState(() => date || getLocalTodayYmd());
  useEffect(() => {
    if (date) setQuickPrayerDate(date);
  }, [date]);

  // 인라인 수정 · 확장 · 메모 · 드래그 재정렬
  const [expandedId, setExpandedId] = useState(null);
  const [editingPrayerId, setEditingPrayerId] = useState(null);
  const [editingPrayerText, setEditingPrayerText] = useState('');
  const [editingPrayerDate, setEditingPrayerDate] = useState('');
  const [memoInputMap, setMemoInputMap] = useState({});
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  // 날짜별 다이어리 뷰 달력 상태
  const [calMonth, setCalMonth] = useState(() => {
    const [y, m] = (date || getLocalTodayYmd()).split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1);
  });
  const [selectedJournalDate, setSelectedJournalDate] = useState('');

  // 페이지네이션 상태 (기본 10건씩 · 10/20/30/전체 선택 가능)
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [answeredPage, setAnsweredPage] = useState(1);
  const listTopRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // =====================================================================
  // 핵심 1: 영적 5종세트('기도하기') + 감사다이어리(qt_daily / days_data) 양방향 동기화 엔진
  // =====================================================================
  const syncDiaryDayPrayers = useCallback(
    (ymd, prayerText = '', action = 'add') => {
      try {
        const useYmd = ymd && /^\d{4}-\d{2}-\d{2}$/.test(ymd) ? ymd : getLocalTodayYmd();
        const clean = String(prayerText || '').trim();
        const prayerChecksPatch = { 기도하기: true, 기도: true, _manualOff_기도하기: false };

        const updateDayRecord = (rec = {}) => {
          const prevList = Array.isArray(rec.diaryPrayers) ? [...rec.diaryPrayers] : [];
          let nextList = prevList;
          if (clean) {
            if (action === 'add') {
              const exists = prevList.some((x) => {
                const txt = typeof x === 'string' ? x : x?.text || x?.title || '';
                return decryptField(txt).trim() === clean;
              });
              if (!exists) {
                nextList = [{ id: `dp_${Date.now()}`, text: clean, date: useYmd, status: 'praying' }, ...prevList];
              }
            } else if (action === 'remove') {
              nextList = prevList.filter((x) => {
                const txt = typeof x === 'string' ? x : x?.text || x?.title || '';
                return decryptField(txt).trim() !== clean;
              });
            }
          }
          const nextPrayerReq =
            action === 'remove'
              ? decryptField(rec.prayerReq || '').trim() === clean
                ? ''
                : rec.prayerReq || ''
              : clean
              ? rec.prayerReq && !rec.prayerReq.includes(clean)
                ? `${rec.prayerReq}\n${clean}`
                : clean
              : rec.prayerReq || '';

          return {
            ...rec,
            prayerReq: nextPrayerReq,
            diaryPrayers: nextList,
            checks: {
              ...(rec.checks || {}),
              ...(action === 'remove' ? {} : prayerChecksPatch)
            }
          };
        };

        // 1) qt_daily 동기화 (ThanksDiaryBook & Home 주 저장소)
        const qtDaily = getLocal('qt_daily', {});
        qtDaily[useYmd] = updateDayRecord(qtDaily[useYmd] || {});
        setLocal('qt_daily', qtDaily);

        // 2) days_data 동기화 (홈/목장/맥체인 공용 저장소)
        const daysData = getLocal('days_data', {});
        daysData[useYmd] = updateDayRecord(daysData[useYmd] || {});
        setLocal('days_data', daysData);

        // 3) App.js 상태(currDay) 즉시 반영
        if (typeof updateDay === 'function') {
          const updated = qtDaily[useYmd];
          updateDay(
            {
              prayerReq: updated.prayerReq,
              diaryPrayers: updated.diaryPrayers,
              checks: updated.checks
            },
            useYmd
          );
        }

        // 4) daily_routine 동기화
        if (action !== 'remove') {
          const routineData = getLocal('daily_routine', {});
          const dayRoutine = routineData[useYmd] || {};
          routineData[useYmd] = { ...dayRoutine, prayer: true, 기도: true, 기도하기: true };
          setLocal('daily_routine', routineData);
        }

        // 5) Supabase 출석 기록 비동기 동기화
        if (supabase && action !== 'remove') {
          const currentAuth = authUser || getLocal('church_auth_user', {});
          const uName = typeof currentAuth === 'object' ? currentAuth?.name : currentAuth;
          const activeCell = localStorage.getItem('active_cell_name');
          const cName =
            (activeCell && activeCell !== '목장 미배정' ? activeCell : null) ||
            currentAuth?.shepherdName ||
            currentAuth?.group ||
            '내 목장';
          if (uName) {
            supabase
              .from('attendance_records')
              .upsert([{ date: useYmd, user_name: uName, cell_name: cName, type: '기도', status: '출석' }], {
                onConflict: 'date,user_name,type'
              })
              .then(() => {})
              .catch(() => {});
          }
        }

        // 6) 앱 전역 실시간 브로드캐스트
        window.dispatchEvent(new Event('storage'));
        window.dispatchEvent(new CustomEvent('routine-updated', { detail: { date: useYmd, key: '기도하기' } }));
        window.dispatchEvent(new CustomEvent('days-data-updated', { detail: { date: useYmd } }));
        window.dispatchEvent(new CustomEvent('prayer-updated', { detail: { date: useYmd } }));
      } catch (_) {}
    },
    [updateDay, authUser]
  );

  // 전역 기도 저장 헬퍼 (App.js store + localStorage 3곳 완전 일원화 -> 삭제 부활 & 암호문 깨짐 원천 차단)
  const persistMyPrayersEverywhere = useCallback(
    (nextList) => {
      const cleaned = (Array.isArray(nextList) ? nextList : []).map((item) => ({
        ...item,
        text: decryptField(item.text || item.content || '')
      }));
      setLocal('globalPrayers', cleaned);
      setLocal('goodtree_global_prayers', cleaned);
      setLocal('qt_prayers', cleaned);
      if (typeof setGlobalPrayers === 'function') {
        try {
          setGlobalPrayers(cleaned);
        } catch (_) {}
      }
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('prayer-updated', { detail: { count: cleaned.length } }));
    },
    [setGlobalPrayers]
  );

  const persistIntercessionsEverywhere = useCallback(
    (nextList) => {
      const cleaned = (Array.isArray(nextList) ? nextList : []).map((item) => ({
        ...item,
        text: decryptField(item.text || item.content || '')
      }));
      setLocal('globalIntercessions', cleaned);
      if (typeof setGlobalIntercessions === 'function') {
        try {
          setGlobalIntercessions(cleaned);
        } catch (_) {}
      }
      window.dispatchEvent(new Event('storage'));
    },
    [setGlobalIntercessions]
  );

  // 오늘 영적 5종세트('기도하기') 체크 여부
  const isTodayPrayerChecked = useMemo(() => {
    if (currDay?.checks?.['기도하기'] || currDay?.checks?.['기도']) return true;
    const qtDaily = getLocal('qt_daily', {});
    if (qtDaily[targetDateYmd]?.checks?.['기도하기'] || qtDaily[targetDateYmd]?.checks?.['기도']) return true;
    const daysData = getLocal('days_data', {});
    if (daysData[targetDateYmd]?.checks?.['기도하기'] || daysData[targetDateYmd]?.checks?.['기도']) return true;
    const routine = getLocal('daily_routine', {});
    if (routine[targetDateYmd]?.['기도하기'] || routine[targetDateYmd]?.prayer) return true;
    return false;
  }, [currDay, targetDateYmd, syncTick]);

  // 외부(다이어리 / 전체 관리 모달) 변경 실시간 수신
  useEffect(() => {
    const onExternalSync = () => setSyncTick((n) => n + 1);
    window.addEventListener('storage', onExternalSync);
    window.addEventListener('routine-updated', onExternalSync);
    window.addEventListener('days-data-updated', onExternalSync);
    window.addEventListener('prayer-updated', onExternalSync);
    window.addEventListener('focus', onExternalSync);
    return () => {
      window.removeEventListener('storage', onExternalSync);
      window.removeEventListener('routine-updated', onExternalSync);
      window.removeEventListener('days-data-updated', onExternalSync);
      window.removeEventListener('prayer-updated', onExternalSync);
      window.removeEventListener('focus', onExternalSync);
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let isMounted = true;
    const fetchSecretPrayers = async () => {
      try {
        const { data } = await supabase
          .from('secret_injections')
          .select('*')
          .eq('type', 'prayer')
          .order('created_at', { ascending: false });
        if (data && isMounted) {
          setSecretPrayers(data.map((p) => ({ ...p, content: decryptField(p.content) })));
        }
      } catch (_) {}
    };
    fetchSecretPrayers();

    const sub = supabase
      .channel('secret_prayers_fixed_chan')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'secret_injections', filter: 'type=eq.prayer' },
        (payload) => {
          if (isMounted && payload.new) {
            setSecretPrayers((prev) => [{ ...payload.new, content: decryptField(payload.new.content) }, ...prev]);
          }
        }
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(sub);
    };
  }, []);

  // =====================================================================
  // 핵심 2: 다이어리(qt_daily · days_data) + App Store(globalPrayers) + localStorage 완전 통합 병합 + 고정 넘버링
  // =====================================================================
  const { unifiedActive, unifiedAnswered, diarySyncedCount, rawMyList, rawInterList } = useMemo(() => {
    const deletedSet = new Set(getLocal(PRAYER_DELETED_KEY, []));
    const propMy = (getArr ? getArr(globalPrayers) : Array.isArray(globalPrayers) ? globalPrayers : []).filter(Boolean);
    const lsMy1 = getLocal('globalPrayers', []);
    const lsMy2 = getLocal('goodtree_global_prayers', []);
    const lsMy3 = getLocal('qt_prayers', []);

    const myById = new Map();
    const seenSig = new Set();

    const pushMyItem = (raw, sourceTag = 'prayerBox', fallbackDate = '') => {
      if (!raw) return;
      const obj = typeof raw === 'object' ? raw : { id: `auto_${Math.random()}`, text: String(raw), status: 'praying' };
      const plainText = decryptField(obj.text || obj.content || obj.title || '').trim();
      if (!plainText) return;
      const meta = prayerMeta[obj.id] || {};
      const itemDate = meta.customDate || extractYmd(obj) || fallbackDate || '';
      const sig = normalizeSignature(itemDate, plainText);
      if (deletedSet.has(String(obj.id)) || deletedSet.has(sig)) return;

      const idKey = obj.id !== undefined && obj.id !== null ? String(obj.id) : `sig:${sig}`;
      if (myById.has(idKey)) return;
      if (sourceTag === 'diary' && seenSig.has(sig)) return;
      seenSig.add(sig);

      myById.set(idKey, {
        ...obj,
        id: obj.id ?? idKey,
        text: plainText,
        date: itemDate,
        status: obj.status === 'answered' ? 'answered' : 'praying',
        answeredDate: obj.answeredDate || '',
        type: obj.type === 'inter' ? 'inter' : 'my',
        source: obj.source || sourceTag
      });
    };

    // 1) App Store & localStorage의 나의 기도
    [...propMy, ...(Array.isArray(lsMy1) ? lsMy1 : []), ...(Array.isArray(lsMy2) ? lsMy2 : []), ...(Array.isArray(lsMy3) ? lsMy3 : [])].forEach(
      (p) => pushMyItem(p, p?.source || 'prayerBox')
    );

    // 2) 감사다이어리(qt_daily & days_data)에 날짜별로 기록된 prayerReq / prayer / prayers / diaryPrayers 자동 유기적 연동!
    const scanDailyStore = (storeObj) => {
      if (!storeObj || typeof storeObj !== 'object') return;
      Object.entries(storeObj).forEach(([dKey, dayRec]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey) || !dayRec || typeof dayRec !== 'object') return;

        const addDiaryLine = (rawStr, suffix) => {
          const decoded = decryptField(String(rawStr || '')).trim();
          if (!decoded) return;
          decoded
            .split('\n')
            .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
            .filter((l) => l.length >= 2)
            .forEach((line, lIdx) => {
              pushMyItem(
                { id: `diary_${dKey}_${suffix}_${lIdx}`, text: line, date: dKey, status: 'praying', source: 'diary' },
                'diary',
                dKey
              );
            });
        };

        if (dayRec.prayerReq) addDiaryLine(dayRec.prayerReq, 'req');
        if (dayRec.prayer) addDiaryLine(dayRec.prayer, 'pr');
        if (Array.isArray(dayRec.diaryPrayers)) {
          dayRec.diaryPrayers.forEach((dp, idx) => {
            if (typeof dp === 'string') addDiaryLine(dp, `dp${idx}`);
            else if (dp && typeof dp === 'object') {
              pushMyItem(
                { ...dp, id: dp.id || `diary_${dKey}_dp_${idx}`, date: extractYmd(dp) || dKey, source: 'diary' },
                'diary',
                dKey
              );
            }
          });
        }
        if (Array.isArray(dayRec.prayers)) {
          dayRec.prayers.forEach((dp, idx) => {
            if (typeof dp === 'string') addDiaryLine(dp, `ps${idx}`);
            else if (dp && typeof dp === 'object') {
              pushMyItem(
                { ...dp, id: dp.id || `diary_${dKey}_ps_${idx}`, date: extractYmd(dp) || dKey, source: 'diary' },
                'diary',
                dKey
              );
            }
          });
        }
      });
    };

    scanDailyStore(getLocal('qt_daily', {}));
    scanDailyStore(getLocal('days_data', {}));

    // 3) 중보 기도 병합
    const propInter = (getArr ? getArr(globalIntercessions) : Array.isArray(globalIntercessions) ? globalIntercessions : []).filter(Boolean);
    const lsInter = getLocal('globalIntercessions', []);
    const interById = new Map();
    [...propInter, ...(Array.isArray(lsInter) ? lsInter : [])].forEach((p, idx) => {
      if (!p) return;
      const obj = typeof p === 'object' ? p : { id: `inter_${idx}`, text: String(p), status: 'praying' };
      const plainText = decryptField(obj.text || obj.content || '').trim();
      if (!plainText) return;
      const meta = prayerMeta[obj.id] || {};
      const itemDate = meta.customDate || extractYmd(obj) || '';
      const idKey = String(obj.id ?? `inter_${idx}`);
      if (deletedSet.has(idKey) || interById.has(idKey)) return;
      interById.set(idKey, {
        ...obj,
        id: obj.id ?? idKey,
        text: plainText,
        date: itemDate,
        status: obj.status === 'answered' ? 'answered' : 'praying',
        answeredDate: obj.answeredDate || '',
        type: 'inter',
        source: obj.source || 'prayerBox'
      });
    });

    const allMyArr = Array.from(myById.values());
    const allInterArr = Array.from(interById.values());
    const combinedAll = [...allMyArr, ...allInterArr];

    // ★ 고정 수첩 넘버링 (No. 01, 02, 03...) 부여
    const chronoSorted = [...combinedAll].sort((a, b) => {
      const da = a.date || '9999-99-99';
      const db = b.date || '9999-99-99';
      if (da !== db) return da.localeCompare(db);
      return String(a.id).localeCompare(String(b.id));
    });

    let maxAssigned = 0;
    combinedAll.forEach((it) => {
      const n = Number(prayerMeta[it.id]?.orderNo);
      if (Number.isFinite(n) && n > maxAssigned) maxAssigned = n;
    });

    const computedOrderMap = new Map();
    chronoSorted.forEach((it) => {
      const savedNo = Number(prayerMeta[it.id]?.orderNo);
      if (Number.isFinite(savedNo) && savedNo > 0) {
        computedOrderMap.set(it.id, savedNo);
      } else {
        maxAssigned += 1;
        computedOrderMap.set(it.id, maxAssigned);
      }
    });

    const enriched = combinedAll.map((it) => {
      const m = prayerMeta[it.id] || {};
      const prayedDates = Array.isArray(m.prayedDates) ? m.prayedDates : [];
      const notes = Array.isArray(m.notes) ? m.notes : [];
      return {
        ...it,
        orderNo: computedOrderMap.get(it.id) || 1,
        pinned: Boolean(m.pinned),
        prayedDates,
        prayedToday: prayedDates.includes(targetDateYmd),
        notes,
        category: it.type === 'inter' ? '중보 기도' : '나의 기도'
      };
    });

    const active = enriched.filter((p) => p.status !== 'answered');
    const answered = enriched
      .filter((p) => p.status === 'answered')
      .sort((a, b) => String(b.answeredDate || b.date || '').localeCompare(String(a.answeredDate || a.date || '')));

    const diaryCount = enriched.filter((p) => p.source === 'diary').length;

    return {
      unifiedActive: active,
      unifiedAnswered: answered,
      diarySyncedCount: diaryCount,
      rawMyList: allMyArr,
      rawInterList: allInterArr
    };
  }, [globalPrayers, globalIntercessions, getArr, prayerMeta, targetDateYmd, syncTick]);

  // 새로 발견된 항목들의 orderNo를 meta에 1회 고정 영속화 (다음 접속 때도 번호 불변!)
  useEffect(() => {
    const allItems = [...unifiedActive, ...unifiedAnswered];
    setPrayerMeta((prev) => {
      let needUpdate = false;
      const nextMeta = { ...prev };
      allItems.forEach((it) => {
        if (!nextMeta[it.id] || !nextMeta[it.id].orderNo) {
          nextMeta[it.id] = { ...(nextMeta[it.id] || {}), orderNo: it.orderNo };
          needUpdate = true;
        }
      });
      return needUpdate ? nextMeta : prev;
    });
  }, [unifiedActive, unifiedAnswered]);

  const prayingMyCount = useMemo(() => unifiedActive.filter((p) => p.type === 'my').length, [unifiedActive]);
  const prayingInterCount = useMemo(() => unifiedActive.filter((p) => p.type === 'inter').length, [unifiedActive]);
  const prayedTodayCount = useMemo(() => unifiedActive.filter((p) => p.prayedToday).length, [unifiedActive]);
  const todayPrayerPct = unifiedActive.length > 0 ? Math.round((prayedTodayCount / unifiedActive.length) * 100) : 0;

  // 필터 + 정렬 적용된 수첩 리스트
  const filteredPrayers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = unifiedActive.filter((item) => {
      const matchTab =
        prayerFilter === 'all'
          ? true
          : prayerFilter === 'todayPrayed'
          ? item.prayedToday
          : item.type === prayerFilter;
      const matchQuery =
        !q ||
        item.text.toLowerCase().includes(q) ||
        item.category.includes(q) ||
        String(item.orderNo).includes(q) ||
        (item.date || '').includes(q);
      return matchTab && matchQuery;
    });

    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortMode === 'number') return a.orderNo - b.orderNo;
      if (sortMode === 'newest') return String(b.date || '0000-00-00').localeCompare(String(a.date || '0000-00-00')) || b.orderNo - a.orderNo;
      if (sortMode === 'oldest') return String(a.date || '9999-99-99').localeCompare(String(b.date || '9999-99-99')) || a.orderNo - b.orderNo;
      if (sortMode === 'unprayed') {
        if (a.prayedToday !== b.prayedToday) return a.prayedToday ? 1 : -1;
        return a.orderNo - b.orderNo;
      }
      return a.orderNo - b.orderNo;
    });
  }, [unifiedActive, prayerFilter, searchTerm, sortMode]);

  // 필터·검색·정렬·표시 개수 변경 시 1페이지로 초기화
  useEffect(() => {
    setCurrentPage(1);
  }, [prayerFilter, searchTerm, sortMode, pageSize]);

  const effectivePageSize = pageSize > 0 ? pageSize : Math.max(1, filteredPrayers.length);
  const totalPages = Math.max(1, Math.ceil(filteredPrayers.length / effectivePageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const pageStartIdx = (safeCurrentPage - 1) * effectivePageSize;
  const pagedPrayers = useMemo(
    () => (pageSize > 0 ? filteredPrayers.slice(pageStartIdx, pageStartIdx + pageSize) : filteredPrayers),
    [filteredPrayers, pageSize, pageStartIdx]
  );

  const answeredPageSize = pageSize > 0 ? pageSize : Math.max(1, unifiedAnswered.length);
  const answeredTotalPages = Math.max(1, Math.ceil(unifiedAnswered.length / answeredPageSize));
  const safeAnsweredPage = Math.min(Math.max(1, answeredPage), answeredTotalPages);
  const answeredStartIdx = (safeAnsweredPage - 1) * answeredPageSize;
  const pagedAnswered = useMemo(
    () => (pageSize > 0 ? unifiedAnswered.slice(answeredStartIdx, answeredStartIdx + pageSize) : unifiedAnswered),
    [unifiedAnswered, pageSize, answeredStartIdx]
  );

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (answeredPage > answeredTotalPages) setAnsweredPage(answeredTotalPages);
  }, [answeredPage, answeredTotalPages]);

  const handleChangePage = (nextPage, isAnswered = false) => {
    const maxP = isAnswered ? answeredTotalPages : totalPages;
    const clamped = Math.min(Math.max(1, Number(nextPage) || 1), maxP);
    if (isAnswered) setAnsweredPage(clamped);
    else setCurrentPage(clamped);
    setExpandedId(null);
    setTimeout(() => {
      listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const getPageWindow = (cur, total) => {
    const maxBtns = 5;
    if (total <= maxBtns) return Array.from({ length: total }, (_, i) => i + 1);
    let start = Math.max(1, cur - 2);
    let end = Math.min(total, start + maxBtns - 1);
    if (end - start + 1 < maxBtns) start = Math.max(1, end - maxBtns + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  };

  // =====================================================================
  // 핵심 3: 날짜별 다이어리(Journal) 인덱스 — "그날 무슨 기도를 했지?"
  // =====================================================================
  const journalByDate = useMemo(() => {
    const map = new Map();
    const ensure = (d) => {
      const key = d || '날짜 미지정';
      if (!map.has(key)) map.set(key, { date: key, created: [], prayed: [], answered: [] });
      return map.get(key);
    };

    [...unifiedActive, ...unifiedAnswered].forEach((p) => {
      if (p.date) ensure(p.date).created.push(p);
      else ensure('날짜 미지정').created.push(p);

      (p.prayedDates || []).forEach((pd) => {
        if (pd && pd !== p.date) ensure(pd).prayed.push(p);
      });

      if (p.status === 'answered' && p.answeredDate) {
        ensure(p.answeredDate).answered.push(p);
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.date === '날짜 미지정') return 1;
      if (b.date === '날짜 미지정') return -1;
      return b.date.localeCompare(a.date);
    });
  }, [unifiedActive, unifiedAnswered]);

  const calendarCells = useMemo(() => {
    const y = calMonth.getFullYear();
    const m = calMonth.getMonth();
    const firstDow = new Date(y, m, 1).getDay();
    const lastDay = new Date(y, m + 1, 0).getDate();
    const dateIndex = new Map(journalByDate.map((g) => [g.date, g]));
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= lastDay; d++) {
      const ymd = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const rec = dateIndex.get(ymd);
      const cnt = rec ? rec.created.length + rec.prayed.length + rec.answered.length : 0;
      cells.push({ day: d, ymd, count: cnt, hasAnswered: Boolean(rec?.answered?.length) });
    }
    return cells;
  }, [calMonth, journalByDate]);

  // =====================================================================
  // 액션 핸들러 (등록 · 오늘 기도 체크 · 순서 재정렬 · 핀 고정 · 메모 · 수정 · 응답 · 삭제)
  // =====================================================================
  const handleQuickAddPrayer = () => {
    const clean = quickPrayerText.trim();
    if (!clean) return showToast('기도제목을 입력해주세요.');
    const useDate = quickPrayerDate || targetDateYmd;
    const newId = Date.now();
    const nextNo =
      Math.max(0, ...[...unifiedActive, ...unifiedAnswered].map((x) => Number(x.orderNo) || 0)) + 1;

    const newItem = {
      id: newId,
      text: clean,
      status: 'praying',
      date: useDate,
      type: quickPrayerType,
      source: 'prayerBox'
    };

    if (quickPrayerType === 'inter') {
      persistIntercessionsEverywhere([newItem, ...rawInterList]);
    } else {
      const baseList = rawMyList.filter((x) => x.source !== 'diary' || !String(x.id).startsWith('diary_'));
      persistMyPrayersEverywhere([newItem, ...baseList]);
    }

    setPrayerMeta((prev) => ({
      ...prev,
      [newId]: { orderNo: nextNo, pinned: false, prayedDates: [useDate], notes: [], customDate: useDate }
    }));

    syncDiaryDayPrayers(useDate, clean, 'add');

    setQuickPrayerText('');
    setSyncTick((n) => n + 1);
    showToast(`No. ${String(nextNo).padStart(2, '0')} 기도제목이 수첩과 다이어리에 동시 등록되었습니다.`);
  };

  const handleTogglePrayedToday = (prayer) => {
    const todayStr = targetDateYmd;
    setPrayerMeta((prev) => {
      const cur = prev[prayer.id] || { orderNo: prayer.orderNo, pinned: false, prayedDates: [], notes: [] };
      const dates = Array.isArray(cur.prayedDates) ? [...cur.prayedDates] : [];
      const hasToday = dates.includes(todayStr);
      const nextDates = hasToday ? dates.filter((d) => d !== todayStr) : [todayStr, ...dates];
      return { ...prev, [prayer.id]: { ...cur, prayedDates: nextDates } };
    });

    if (!prayer.prayedToday) {
      syncDiaryDayPrayers(todayStr, '', 'check');
      showToast(`No. ${String(prayer.orderNo).padStart(2, '0')} 오늘 기도 완료 체크! (영적 5종세트 반영)`);
    }
  };

  const handleTogglePin = (prayer) => {
    setPrayerMeta((prev) => {
      const cur = prev[prayer.id] || { orderNo: prayer.orderNo, prayedDates: [], notes: [] };
      return { ...prev, [prayer.id]: { ...cur, pinned: !cur.pinned } };
    });
    showToast(prayer.pinned ? '상단 고정을 해제했습니다.' : '기도수첩 최상단에 고정했습니다.');
  };

  const handleSwapOrder = (idA, idB) => {
    if (!idA || !idB || idA === idB) return;
    const itemA = unifiedActive.find((x) => x.id === idA);
    const itemB = unifiedActive.find((x) => x.id === idB);
    if (!itemA || !itemB) return;
    setPrayerMeta((prev) => ({
      ...prev,
      [idA]: { ...(prev[idA] || {}), orderNo: itemB.orderNo },
      [idB]: { ...(prev[idB] || {}), orderNo: itemA.orderNo }
    }));
    setSortMode('number');
  };

  const handleAddPrayerMemo = (prayer) => {
    const memoText = String(memoInputMap[prayer.id] || '').trim();
    if (!memoText) return;
    const todayStr = targetDateYmd;
    setPrayerMeta((prev) => {
      const cur = prev[prayer.id] || { orderNo: prayer.orderNo, prayedDates: [], notes: [] };
      const nextNotes = [{ id: `n_${Date.now()}`, date: todayStr, text: memoText }, ...(cur.notes || [])];
      const nextDates = cur.prayedDates?.includes(todayStr) ? cur.prayedDates : [todayStr, ...(cur.prayedDates || [])];
      return { ...prev, [prayer.id]: { ...cur, notes: nextNotes, prayedDates: nextDates } };
    });
    setMemoInputMap((prev) => ({ ...prev, [prayer.id]: '' }));
    syncDiaryDayPrayers(todayStr, '', 'check');
    showToast('기도 묵상 메모가 기록되었습니다.');
  };

  const handleSaveEditPrayer = (prayer) => {
    const clean = editingPrayerText.trim();
    if (!clean) return showToast('기도제목 내용을 입력해주세요.');
    const useDate = editingPrayerDate || prayer.date || targetDateYmd;

    if (prayer.type === 'inter') {
      const next = rawInterList.map((item) =>
        item.id === prayer.id ? { ...item, text: clean, date: useDate, updatedAt: new Date().toISOString() } : item
      );
      persistIntercessionsEverywhere(next);
      setPrayerMeta((prev) => ({
        ...prev,
        [prayer.id]: { ...(prev[prayer.id] || { orderNo: prayer.orderNo }), customDate: useDate }
      }));
    } else {
      const existsInStore = rawMyList.some((x) => x.id === prayer.id && !String(x.id).startsWith('diary_'));
      const baseStore = rawMyList.filter((x) => !String(x.id).startsWith('diary_'));
      let savedId = prayer.id;
      if (existsInStore) {
        const next = baseStore.map((item) =>
          item.id === prayer.id ? { ...item, text: clean, date: useDate, updatedAt: new Date().toISOString() } : item
        );
        persistMyPrayersEverywhere(next);
      } else {
        savedId = Date.now();
        const prevDel = getLocal(PRAYER_DELETED_KEY, []);
        const oldSig = normalizeSignature(prayer.date, prayer.text);
        setLocal(PRAYER_DELETED_KEY, Array.from(new Set([...(Array.isArray(prevDel) ? prevDel : []), String(prayer.id), oldSig])));
        if (prayer.date) syncDiaryDayPrayers(prayer.date, prayer.text, 'remove');
        persistMyPrayersEverywhere([{ id: savedId, text: clean, date: useDate, status: 'praying', source: 'prayerBox' }, ...baseStore]);
      }
      setPrayerMeta((prev) => {
        const oldMeta = prev[prayer.id] || { orderNo: prayer.orderNo, prayedDates: [], notes: [] };
        return { ...prev, [savedId]: { ...oldMeta, orderNo: prayer.orderNo, customDate: useDate } };
      });
    }

    syncDiaryDayPrayers(useDate, clean, 'add');
    setEditingPrayerId(null);
    setEditingPrayerText('');
    setEditingPrayerDate('');
    setSyncTick((n) => n + 1);
    showToast('기도제목과 날짜가 수정되고 다이어리에 동기화되었습니다.');
  };

  const handleDeletePrayer = (prayer) => {
    if (!window.confirm(`No. ${String(prayer.orderNo).padStart(2, '0')} 기도제목을 삭제하시겠습니까?`)) return;
    const sig = normalizeSignature(prayer.date, prayer.text);
    const prevDel = getLocal(PRAYER_DELETED_KEY, []);
    setLocal(PRAYER_DELETED_KEY, Array.from(new Set([...(Array.isArray(prevDel) ? prevDel : []), String(prayer.id), sig])));

    if (prayer.type === 'inter') {
      persistIntercessionsEverywhere(rawInterList.filter((p) => p.id !== prayer.id));
    } else {
      const nextMy = rawMyList.filter(
        (p) => p.id !== prayer.id && !String(p.id).startsWith('diary_') && decryptField(p.text || '').trim() !== prayer.text.trim()
      );
      persistMyPrayersEverywhere(nextMy);
    }
    if (prayer.date) syncDiaryDayPrayers(prayer.date, prayer.text, 'remove');
    setSyncTick((n) => n + 1);
    showToast('기도제목이 삭제되었습니다.');
  };

  const handleMarkAsAnswered = (prayer) => {
    if (!window.confirm('이 기도가 응답되었습니까? 응답 아카이브와 감사 일기장에 함께 기록됩니다.')) return;
    try {
      const todayStr = targetDateYmd;
      const mark = (arr) =>
        (Array.isArray(arr) ? arr : []).map((item) =>
          item.id === prayer.id || decryptField(item.text || '') === prayer.text
            ? { ...item, status: 'answered', answeredDate: todayStr }
            : item
        );

      if (prayer.type === 'inter') {
        persistIntercessionsEverywhere(mark(rawInterList));
      } else {
        const baseStore = rawMyList.filter((x) => !String(x.id).startsWith('diary_'));
        const exists = baseStore.some((x) => x.id === prayer.id || decryptField(x.text || '') === prayer.text);
        if (exists) {
          persistMyPrayersEverywhere(mark(baseStore));
        } else {
          const promotedId = Date.now();
          const prevDel = getLocal(PRAYER_DELETED_KEY, []);
          const oldSig = normalizeSignature(prayer.date, prayer.text);
          setLocal(PRAYER_DELETED_KEY, Array.from(new Set([...(Array.isArray(prevDel) ? prevDel : []), String(prayer.id), oldSig])));
          setPrayerMeta((prev) => ({
            ...prev,
            [promotedId]: { ...(prev[prayer.id] || { orderNo: prayer.orderNo }), orderNo: prayer.orderNo }
          }));
          persistMyPrayersEverywhere([{ ...prayer, id: promotedId, status: 'answered', answeredDate: todayStr, source: 'prayerBox' }, ...baseStore]);
        }
      }

      const diaries = getLocal('goodtree_diary_entries', []);
      diaries.push({
        id: Date.now(),
        date: todayStr,
        content: `[기도 응답 감사 · No.${String(prayer.orderNo).padStart(2, '0')}]\n제목: ${prayer.text}\n시작일: ${prayer.date || todayStr} → 응답일: ${todayStr}\n\n신실하신 하나님께서 기도를 들으시고 응답하셨습니다.`
      });
      setLocal('goodtree_diary_entries', diaries);

      const qtDaily = getLocal('qt_daily', {});
      const curQt = qtDaily[todayStr] || {};
      const ansLine = `[기도 응답] ${prayer.text}`;
      const nextThanks = curQt.thanksText
        ? curQt.thanksText.includes(prayer.text)
          ? curQt.thanksText
          : `${curQt.thanksText}\n${ansLine}`
        : ansLine;
      qtDaily[todayStr] = {
        ...curQt,
        thanksText: nextThanks,
        checks: { ...(curQt.checks || {}), 기도하기: true, 기도: true, 감사: true }
      };
      setLocal('qt_daily', qtDaily);

      syncDiaryDayPrayers(todayStr, prayer.text, 'check');
      setSyncTick((n) => n + 1);
      showToast(`No. ${String(prayer.orderNo).padStart(2, '0')} 기도가 응답 처리되어 감사다이어리에 기록되었습니다!`);
    } catch (_) {
      showToast('처리 중 오류가 발생했습니다.');
    }
  };

  const handleCopyAllNotebook = () => {
    const lines = filteredPrayers.map(
      (p) =>
        `${String(p.orderNo).padStart(2, '0')}. [${p.category}${p.date ? ` · ${p.date}` : ''}] ${p.text}${
          p.prayedDates.length > 0 ? ` (총 ${p.prayedDates.length}회 기도)` : ''
        }`
    );
    if (!lines.length) return showToast('복사할 기도제목이 없습니다.');
    const body = `[나의 기도수첩 · ${targetDateYmd}]\n\n${lines.join('\n')}`;
    navigator.clipboard?.writeText(body).then(() => showToast(`기도수첩 ${lines.length}건이 순서대로 복사되었습니다.`)).catch(() => {});
  };

  // YouTube BGM 플레이어
  const [isPlayingBgm, setIsPlayingBgm] = useState(false);
  const [selectedBgmId, setSelectedBgmId] = useState('lZAo5miNkzQ');
  const ytPlayerRef = useRef(null);
  const ytWrapperRef = useRef(null);
  const isPlayerReadyRef = useRef(false);
  const bgmList = [
    { id: 'lZAo5miNkzQ', label: '아침 묵상 피아노' },
    { id: 'MDyaW3m4y84', label: '깊은 기도원 찬송' },
    { id: 'uw_jj4NKR4c', label: '잔잔한 워십' }
  ];

  // 기도 타이머
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef(null);

  // 훈련 & 저널 상태
  const [chk, setChk] = useState(() => getLocal('pb_chk_final_v14', {}) || {});
  const [tNote, setTNote] = useState(
    () =>
      getLocal('pb_tnote_final_v14', {
        w1CurHabit: '', w1TimePlace: '', w2Verse: '', w2Lesson: '', w2Thanks: '', w2Confess: '', w2Request: '',
        w3Event: '', w3Question: '', w3MyFault: '', w3Action: '', w4Target: '', w4Prayer: '', w4ShareMsg: ''
      }) || {}
  );
  const [comfortChecks, setComfortChecks] = useState(() => getLocal('pb_com_chk_final_v14', {}) || {});
  const [comfortForms, setComfortForms] = useState(() => getLocal('pb_com_forms_final_v14', {}) || {});
  const [pipelineData, setPipelineData] = useState({ pain: '', application: '' });

  useEffect(() => setLocal('pb_chk_final_v14', chk), [chk]);
  useEffect(() => setLocal('pb_tnote_final_v14', tNote), [tNote]);
  useEffect(() => setLocal('pb_com_chk_final_v14', comfortChecks), [comfortChecks]);
  useEffect(() => setLocal('pb_com_forms_final_v14', comfortForms), [comfortForms]);

  const toggleChk = (id) => setChk((p) => ({ ...(p || {}), [id]: !p?.[id] }));
  const toggleComfortCheck = (id) => setComfortChecks((p) => ({ ...(p || {}), [id]: !p?.[id] }));

  const trainingCompletionRate = useMemo(() => {
    const checkedCount = Object.values(chk || {}).filter(Boolean).length;
    return Math.min(100, Math.round((checkedCount / 14) * 100));
  }, [chk]);

  useEffect(() => {
    if (activeTab === 'prayerRoom' && isTimerRunning) {
      timerRef.current = setInterval(() => setTimeElapsed((prev) => prev + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [activeTab, isTimerRunning]);

  useEffect(() => {
    let cancelled = false;
    isPlayerReadyRef.current = false;
    const container = document.createElement('div');
    if (ytWrapperRef.current) ytWrapperRef.current.appendChild(container);

    loadYouTubeIframeAPI().then((YT) => {
      if (cancelled || !container) return;
      try {
        ytPlayerRef.current = new YT.Player(container, {
          height: '1',
          width: '1',
          videoId: selectedBgmId,
          playerVars: { autoplay: 0, playsinline: 1, loop: 1, playlist: selectedBgmId, controls: 0 },
          events: {
            onReady: () => { isPlayerReadyRef.current = true; },
            onStateChange: (e) => {
              if (e.data === YT.PlayerState.PLAYING) setIsPlayingBgm(true);
              else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) setIsPlayingBgm(false);
            }
          }
        });
      } catch (_) {}
    });

    return () => {
      cancelled = true;
      isPlayerReadyRef.current = false;
      if (ytPlayerRef.current?.destroy) {
        try { ytPlayerRef.current.destroy(); } catch (_) {}
        ytPlayerRef.current = null;
      }
      if (container.parentNode) {
        try { container.parentNode.removeChild(container); } catch (_) {}
      }
      setIsPlayingBgm(false);
    };
  }, []);

  const playBgm = () => {
    if (ytPlayerRef.current && isPlayerReadyRef.current && typeof ytPlayerRef.current.playVideo === 'function') {
      try { ytPlayerRef.current.playVideo(); } catch (_) {}
    }
  };
  const pauseBgm = () => {
    if (ytPlayerRef.current && isPlayerReadyRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
      try { ytPlayerRef.current.pauseVideo(); } catch (_) {}
    }
  };
  const changeBgm = (id) => {
    setSelectedBgmId(id);
    if (ytPlayerRef.current && isPlayerReadyRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
      try { ytPlayerRef.current.loadVideoById(id); } catch (_) {}
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleExportToApplyTracker = (prayerText) => {
    if (!prayerText || !prayerText.trim()) return;
    try {
      const saved = getLocal('apply_tracker_items', []);
      setLocal('apply_tracker_items', [
        { id: Date.now(), date: targetDateYmd, text: `[기도 중 순종 결단] ${prayerText.trim()}`, category: '개인 영성', source: 'prayer', completed: false },
        ...(Array.isArray(saved) ? saved : [])
      ]);
      window.dispatchEvent(new Event('storage'));
      showToast('삶의 실천 트래커에 등록되었습니다.');
    } catch (_) {
      showToast('등록에 실패했습니다.');
    }
  };

  const handleSendPrayerToCell = async (prayerText) => {
    if (!prayerText || !prayerText.trim()) return showToast('전송할 기도제목이 없습니다.');
    try {
      const currentAuth = authUser || getLocal('church_auth_user', {});
      const uName = currentAuth?.name || '나';
      const activeCell = localStorage.getItem('active_cell_name');
      const cellName =
        (activeCell && activeCell !== '목장 미배정' ? activeCell : null) ||
        currentAuth?.shepherdName ||
        currentAuth?.group ||
        '내 목장';
      const todayStr = targetDateYmd;
      const entryId = `pb_${Date.now()}`;
      const encryptedText = encryptField(prayerText.trim());

      const incoming = getLocal('cell_incoming_prayers', []);
      incoming.unshift({
        id: entryId,
        name: uName,
        text: encryptedText,
        date: todayStr,
        targetCell: cellName,
        answered: false
      });
      setLocal('cell_incoming_prayers', incoming);

      const cellData = getLocal('global_cell_data', {});
      const curPrayers = Array.isArray(cellData.groupPrayers) ? [...cellData.groupPrayers] : [];
      const newEntry = {
        id: entryId,
        name: uName,
        text: encryptedText,
        date: todayStr,
        scopeKey: cellName && cellName !== '목장 미배정' ? `cell::${cellName}` : '',
        answered: false
      };
      const nextCellData = { ...cellData, groupPrayers: [newEntry, ...curPrayers.filter((p) => p?.id !== entryId)] };
      setLocal('global_cell_data', nextCellData);
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('cell-incoming-updated'));

      // ★ 기존 클라우드 데이터(submissions·공지·중보·감사피드)를 보존한 채 기도제목만 안전 병합
      if (supabase && cellName && cellName !== '목장 미배정' && cellName !== '내 목장') {
        const { data: existingRow } = await supabase
          .from('cell_groups')
          .select('data')
          .eq('group_name', cellName)
          .maybeSingle();
        const base = existingRow?.data && typeof existingRow.data === 'object' ? existingRow.data : {};
        const basePrayers = Array.isArray(base.groupPrayers) ? base.groupPrayers : [];
        const mergedPayload = {
          ...base,
          groupPrayers: [newEntry, ...basePrayers.filter((p) => p?.id !== entryId)].slice(0, 150)
        };
        await supabase.from('cell_groups').upsert([{ group_name: cellName, data: mergedPayload }], { onConflict: 'group_name' });
      }
      showToast(`[${cellName}] 목장 모임으로 기도제목이 전송되었습니다.`);
    } catch (_) {
      showToast('목장 모임 전송 중 오류가 발생했습니다.');
    }
  };

  const copyTrainingNote = () => {
    const selectedWeek = parseInt(activeTab.replace('w', ''), 10) || 0;
    let text = `[기도 훈련소 ${selectedWeek}주차 기록]\n\n`;
    if (selectedWeek === 1) text += `기존 습관: ${tNote.w1CurHabit || ''}\n결단(장소/시간): ${tNote.w1TimePlace || ''}`;
    if (selectedWeek === 2) text += `본문: ${tNote.w2Verse || ''}\n교훈: ${tNote.w2Lesson || ''}\n감사: ${tNote.w2Thanks || ''}\n고백: ${tNote.w2Confess || ''}\n간구: ${tNote.w2Request || ''}`;
    if (selectedWeek === 3) text += `사건: ${tNote.w3Event || ''}\n질문: ${tNote.w3Question || ''}\n회개: ${tNote.w3MyFault || ''}\n적용: ${tNote.w3Action || ''}`;
    if (selectedWeek === 4) text += `그 한 사람: ${tNote.w4Target || ''}\n기도문: ${tNote.w4Prayer || ''}\n나눔: ${tNote.w4ShareMsg || ''}`;

    navigator.clipboard?.writeText(text).then(() => showToast('훈련 노트가 복사되었습니다.')).catch(() => {});
  };

  const handleExportTrainingToTracker = () => {
    const selectedWeek = parseInt(activeTab.replace('w', ''), 10) || 0;
    const actionItem =
      selectedWeek === 1 ? tNote.w1TimePlace : selectedWeek === 2 ? tNote.w2Request : selectedWeek === 3 ? tNote.w3Action : tNote.w4ShareMsg;
    if (!actionItem || !actionItem.trim()) return showToast('이관할 훈련 결단 내용이 없습니다.');
    handleExportToApplyTracker(`[기도훈련 ${selectedWeek}주차] ${actionItem.trim()}`);
  };

  const handlePipelineSubmit = () => {
    if (!pipelineData.pain && !pipelineData.application) return showToast('고난이나 적용 내용을 입력해주세요.');
    const todayStr = targetDateYmd;
    if (pipelineData.pain) {
      const baseStore = rawMyList.filter((x) => !String(x.id).startsWith('diary_'));
      const newItem = { id: Date.now(), text: pipelineData.pain.trim(), status: 'praying', date: todayStr, source: 'prayerBox' };
      persistMyPrayersEverywhere([newItem, ...baseStore]);
      syncDiaryDayPrayers(todayStr, pipelineData.pain.trim(), 'add');
    }
    if (pipelineData.application) {
      const diaries = getLocal('goodtree_diary_entries', []);
      diaries.push({ id: Date.now(), date: todayStr, content: pipelineData.application.trim() });
      setLocal('goodtree_diary_entries', diaries);
    }
    setSyncTick((n) => n + 1);
    showToast('기도수첩과 감사 일기장으로 동시 전송되었습니다.');
    setPipelineData({ pain: '', application: '' });
  };

  const checkListContent = {
    1: [
      { id: 'w1c1', text: '내가 편안함을 느끼는 지정된 기도 장소를 정했는가?' },
      { id: 'w1c2', text: '매일 고정된 시간에 단 10분이라도 무릎을 꿇기로 결단했는가?' },
      { id: 'w1c3', text: '내 기도 목록이 소원 쟁취 위주였는지 정직하게 점검했는가?' }
    ],
    2: [
      { id: 'w2c1', text: '십계명, 주기도문, 사도신경 중 한 구절을 택했는가?' },
      { id: 'w2c2', text: '간구 전에 말씀에서 주시는 교훈과 감사를 적었는가?' },
      { id: 'w2c3', text: '타인을 핑계 대지 않고 나의 구체적인 죄를 고백했는가?' },
      { id: 'w2c4', text: '붙잡은 말씀을 근거로 기도(간구)했는가?' }
    ],
    3: [
      { id: 'w3c1', text: '최근 나를 힘들게 한 구체적인 사건을 직면했는가?' },
      { id: 'w3c2', text: '하나님께 "왜 이 사건이 나에게 왔는가?"라고 질문했는가?' },
      { id: 'w3c3', text: '상대의 잘못보다 나의 회개할 몫을 먼저 찾았는가?' }
    ],
    4: [
      { id: 'w4c1', text: '하나님만 기뻐하시는 영의 기도로 나아갔는가?' },
      { id: 'w4c2', text: '기도해야 할 그 한 사람을 구체적으로 특정했는가?' },
      { id: 'w4c3', text: '안전한 공동체에 나눌 결단 문장을 준비했는가?' }
    ]
  };

  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#F6F7FA]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#262B36] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2563EB]'
    : 'bg-[#F8F9FA] border-[#E5E8EC] text-[#191F28] placeholder:text-[#94A3B8] focus:border-[#2563EB]';

  const renderWeek = (weekNum, title, desc, fields) => (
    <div>
      <SectionHeader title={title} desc={desc} borderClass={borderClass} textSub={textSub} />
      <ContentTitle>체크리스트</ContentTitle>
      <div className="mb-4">
        {(checkListContent[weekNum] || []).map((item) => (
          <CheckItem
            key={item.id}
            isChecked={Boolean(chk[item.id])}
            onToggle={() => toggleChk(item.id)}
            label={item.text}
            borderClass={borderClass}
            textMain={textMain}
            textSub={textSub}
          />
        ))}
      </div>
      <div className={`flex flex-wrap justify-between items-center border-b ${borderClass} pb-2 mb-3 gap-2`}>
        <h3 className="text-[14px] font-bold">실전 훈련 노트</h3>
        <div className="flex items-center gap-3 text-[12px] font-bold">
          <button type="button" onClick={handleExportTrainingToTracker} className="text-[#0D9488] hover:underline flex items-center gap-1 cursor-pointer">
            <Target className="w-3.5 h-3.5" /> 실천 이관
          </button>
          <button type="button" onClick={copyTrainingNote} className="text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer">
            <Copy className="w-3.5 h-3.5" /> 복사
          </button>
        </div>
      </div>
      {fields.map((f) => (
        <InputBox
          key={f.id}
          id={f.id}
          label={f.label}
          placeholder={f.placeholder}
          isTextarea={f.isTextarea}
          stateObj={tNote}
          stateSetter={setTNote}
          inputClass={inputClass}
        />
      ))}
    </div>
  );

  const renderPaginationBar = (curPage, totalP, totalCnt, startIdx, shownCnt, isAnswered = false) => {
    if (totalCnt === 0) return null;
    const win = getPageWindow(curPage, totalP);
    const fromNo = startIdx + 1;
    const toNo = Math.min(totalCnt, startIdx + shownCnt);
    return (
      <div className={`px-3 py-3 border-t ${borderClass} ${subBg} flex flex-col sm:flex-row items-center justify-between gap-2.5`}>
        <div className={`text-[11px] font-bold flex items-center gap-2 ${textSub}`}>
          <span className="font-mono">{fromNo}~{toNo} / {totalCnt}건</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
              setAnsweredPage(1);
            }}
            className={`h-7 px-1.5 rounded-lg border text-[11px] font-bold outline-none ${inputClass}`}
          >
            <option value={10}>10개씩</option>
            <option value={20}>20개씩</option>
            <option value={30}>30개씩</option>
            <option value={0}>전체</option>
          </select>
        </div>

        {totalP > 1 && (
          <div className="flex items-center gap-1 flex-wrap justify-center">
            <button
              type="button"
              disabled={curPage <= 1}
              onClick={() => handleChangePage(1, isAnswered)}
              className={`h-8 min-w-[30px] px-1.5 rounded-lg border ${borderClass} ${surfaceBg} text-[11px] font-bold disabled:opacity-35 cursor-pointer`}
              title="첫 페이지"
            >
              «
            </button>
            <button
              type="button"
              disabled={curPage <= 1}
              onClick={() => handleChangePage(curPage - 1, isAnswered)}
              className={`h-8 w-8 rounded-lg border ${borderClass} ${surfaceBg} flex items-center justify-center disabled:opacity-35 cursor-pointer`}
              title="이전 페이지"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {win.map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => handleChangePage(pNum, isAnswered)}
                className={`h-8 min-w-[32px] px-2 rounded-lg text-[11.5px] font-mono font-bold transition-colors cursor-pointer ${
                  pNum === curPage
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : `border ${borderClass} ${surfaceBg} ${textSub} hover:border-[#2563EB]`
                }`}
              >
                {pNum}
              </button>
            ))}

            <button
              type="button"
              disabled={curPage >= totalP}
              onClick={() => handleChangePage(curPage + 1, isAnswered)}
              className={`h-8 w-8 rounded-lg border ${borderClass} ${surfaceBg} flex items-center justify-center disabled:opacity-35 cursor-pointer`}
              title="다음 페이지"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={curPage >= totalP}
              onClick={() => handleChangePage(totalP, isAnswered)}
              className={`h-8 min-w-[30px] px-1.5 rounded-lg border ${borderClass} ${surfaceBg} text-[11px] font-bold disabled:opacity-35 cursor-pointer`}
              title="마지막 페이지"
            >
              »
            </button>

            <select
              value={curPage}
              onChange={(e) => handleChangePage(Number(e.target.value), isAnswered)}
              aria-label="페이지 바로 이동"
              className={`h-8 px-1.5 ml-1 rounded-lg border text-[11px] font-mono font-bold outline-none ${inputClass}`}
            >
              {Array.from({ length: totalP }, (_, i) => i + 1).map((pNum) => (
                <option key={pNum} value={pNum}>
                  {pNum}/{totalP}P
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  };

  const tabs = [
    { id: 'prayerRoom', label: '나의 기도수첩' },
    { id: 'seminar', label: '세미나 가이드' },
    { id: 'w1', label: '1주차' },
    { id: 'w2', label: '2주차' },
    { id: 'w3', label: '3주차' },
    { id: 'w4', label: '4주차' },
    { id: 'comfortText', label: '위로의 글' },
    { id: 'comfortJournal', label: '회복 저널' }
  ];

  const visibleJournalGroups = useMemo(() => {
    if (!selectedJournalDate) return journalByDate;
    return journalByDate.filter((g) => g.date === selectedJournalDate);
  }, [journalByDate, selectedJournalDate]);

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`prayer-box-root flex-1 flex flex-col h-full pointer-events-auto font-sans relative overflow-hidden select-none text-left ${pageBg} ${textMain}`}
    >
      <style>{`
        .prayer-box-root input,
        .prayer-box-root textarea,
        .prayer-box-root select {
          color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          caret-color: #2563EB;
        }
        .prayer-box-root option {
          background-color: ${isDark ? '#171A21' : '#FFFFFF'};
          color: ${isDark ? '#F8FAFC' : '#191F28'};
        }
        .prayer-box-root input::placeholder,
        .prayer-box-root textarea::placeholder {
          color: ${isDark ? '#94A3B8' : '#64748B'} !important;
          -webkit-text-fill-color: ${isDark ? '#94A3B8' : '#64748B'} !important;
        }
      `}</style>

      {toastMsg && (
        <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[999999] bg-[#191F28] text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 max-w-[92vw] text-center">
          <Check className="w-4 h-4 text-[#34D399] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      <div
        ref={ytWrapperRef}
        style={{ position: 'fixed', top: '-9999px', left: '-9999px', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none', zIndex: -9999 }}
      />

      {/* 1. 슬림 상단 고정 헤더 */}
      <header className={`shrink-0 px-3 sm:px-5 pt-2 pb-0 border-b ${borderClass} ${surfaceBg} z-20`}>
        <div className="max-w-[1320px] mx-auto flex items-center justify-between gap-2 pb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveScreen && setActiveScreen('home')}
              className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0 ${textMain}`}
              aria-label="뒤로"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <ChurchSketchIcon name="prayer-hands" className="w-5 h-5 shrink-0 hidden sm:block" isDarkMode={isDark} />
            <h1 className="text-[15px] font-bold tracking-tight truncate">기도수첩 · 위로 보관함</h1>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2563EB]/10 text-[#2563EB] text-[10.5px] font-bold shrink-0">
              <RefreshCw className="w-2.5 h-2.5" /> 다이어리 양방향 연동
              {diarySyncedCount > 0 ? ` (${diarySyncedCount})` : ''}
            </span>
            {isTodayPrayerChecked && (
              <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/15 text-[#0D9488] text-[10.5px] font-bold flex items-center gap-0.5 shrink-0">
                <Check className="w-3 h-3" /> 5종세트 완료
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {[
              { id: 'qt', label: 'QT' },
              { id: 'sermon', label: '설교' },
              { id: 'applyTracker', label: '실천' },
              { id: 'diary', label: '다이어리' },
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
              className={`p-1.5 rounded-lg md:hidden ${textMain} cursor-pointer`}
              aria-label="메뉴"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="max-w-[1320px] mx-auto flex overflow-x-auto hide-scrollbar gap-4 sm:gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 text-[12.5px] sm:text-[13px] font-bold border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id ? 'border-[#2563EB] text-[#2563EB]' : `border-transparent ${textSub}`
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* 2. 메인 스크롤 뷰포트 */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3 pb-[calc(7.5rem+env(safe-area-inset-bottom))] hide-scrollbar">
        <div className="max-w-[1320px] mx-auto space-y-3.5">
          {/* 공통 4대 핵심 KPI 지표 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => { setActiveTab('prayerRoom'); setPrayerFilter('all'); setViewLayout('notebook'); }}
              className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} hover:border-[#2563EB] text-left space-y-1 cursor-pointer transition-colors`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-[11px] font-bold ${textSub}`}>기도수첩 전체</span>
                <BookMarked className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[23px] font-mono font-bold text-[#2563EB]">{unifiedActive.length}</span>
                <span className={`text-[11px] ${textSub}`}>건 (나의 {prayingMyCount} · 중보 {prayingInterCount})</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('prayerRoom'); setPrayerFilter('todayPrayed'); }}
              className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} hover:border-[#0D9488] text-left space-y-1 cursor-pointer transition-colors`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-[11px] font-bold ${textSub}`}>오늘 기도 체크</span>
                <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[23px] font-mono font-bold text-[#0D9488]">{prayedTodayCount}</span>
                <span className={`text-[11px] font-mono ${textSub}`}>/ {unifiedActive.length} ({todayPrayerPct}%)</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('prayerRoom'); setPrayerFilter('answered'); }}
              className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} hover:border-[#D97706] text-left space-y-1 cursor-pointer transition-colors`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-[11px] font-bold ${textSub}`}>응답된 기도</span>
                <Sparkles className="w-4 h-4 text-[#D97706]" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[23px] font-mono font-bold text-[#D97706]">{unifiedAnswered.length}</span>
                <span className={`text-[11px] ${textSub}`}>건 · 감사일기 연동</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab('prayerRoom'); setViewLayout('journal'); }}
              className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} hover:border-[#4F46E5] text-left space-y-1 cursor-pointer transition-colors`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-[11px] font-bold ${textSub}`}>기도 기록 일수</span>
                <CalendarIcon className="w-4 h-4 text-[#4F46E5]" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[23px] font-mono font-bold text-[#4F46E5]">{journalByDate.filter((g) => g.date !== '날짜 미지정').length}</span>
                <span className={`text-[11px] ${textSub}`}>일 · 날짜별 보기</span>
              </div>
            </button>
          </div>

          {activeTab === 'prayerRoom' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* 좌측 4컬럼: 새 기도제목 등록(날짜 지정 + 다이어리 연동) + 임재의 골방 타이머/BGM + 익명 중보 */}
              <div className="lg:col-span-4 space-y-3 min-w-0">
                <section className={`p-4 rounded-xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-[#2563EB] flex items-center gap-1.5">
                      <BookMarked className="w-4 h-4" /> 기도수첩 새 항목
                    </span>
                    <div className={`flex p-0.5 rounded-lg border ${borderClass} ${subBg} text-[11px] font-bold`}>
                      <button
                        type="button"
                        onClick={() => setQuickPrayerType('my')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer ${quickPrayerType === 'my' ? `${surfaceBg} text-[#2563EB]` : textSub}`}
                      >
                        나의 기도
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickPrayerType('inter')}
                        className={`px-2 py-0.5 rounded-md cursor-pointer ${quickPrayerType === 'inter' ? `${surfaceBg} text-[#D97706]` : textSub}`}
                      >
                        중보 기도
                      </button>
                    </div>
                  </div>

                  {/* 기록 날짜 선택기 */}
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className={`font-bold ${textSub} shrink-0`}>기도 날짜</span>
                    <input
                      type="date"
                      value={quickPrayerDate}
                      onChange={(e) => setQuickPrayerDate(e.target.value)}
                      className={`h-8 px-2.5 rounded-lg border font-mono text-[12px] outline-none ${inputClass}`}
                    />
                  </div>

                  <textarea
                    rows={3}
                    value={quickPrayerText}
                    onChange={(e) => setQuickPrayerText(e.target.value)}
                    placeholder={
                      quickPrayerType === 'my'
                        ? '기도수첩에 번호를 매겨 기록합니다. 작성 시 감사다이어리와 영적 5종세트에 자동 연동됩니다...'
                        : '가족·이웃·목장 지체를 위한 중보기도제목을 기록하세요...'
                    }
                    className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                      {PRAYER_QUICK_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setQuickPrayerText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${chip} `)}
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#2563EB] cursor-pointer`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      <button
                        type="button"
                        onClick={() => openModal && openModal(quickPrayerType === 'inter' ? 'globalIntercession' : 'globalPrayer')}
                        className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} text-[11px] font-bold cursor-pointer`}
                      >
                        전체 관리
                      </button>
                      <button
                        type="button"
                        onClick={handleQuickAddPrayer}
                        disabled={!quickPrayerText.trim()}
                        className="h-8 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> 수첩 등록
                      </button>
                    </div>
                  </div>
                </section>

                {/* 임재의 골방 타이머 & BGM 콘솔 */}
                <section className={`p-4 rounded-xl border ${borderClass} ${surfaceBg} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10.5px] font-mono font-bold text-[#0D9488] block">PRAYER ROOM · 임재의 골방</span>
                      <span className="text-[28px] font-mono font-bold tabular-nums leading-tight block mt-0.5">
                        {formatTime(timeElapsed)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsTimerRunning((r) => !r)}
                        className={`h-8.5 px-3 rounded-xl text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${
                          isTimerRunning ? 'bg-[#0D9488]/15 text-[#0D9488]' : 'bg-[#2563EB] text-white'
                        }`}
                      >
                        {isTimerRunning ? <><Pause className="w-3.5 h-3.5" /> 일시정지</> : <><Play className="w-3.5 h-3.5" /> 시작</>}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeElapsed(0)}
                        className={`w-8.5 h-8.5 rounded-xl border ${borderClass} ${subBg} flex items-center justify-center cursor-pointer`}
                        title="타이머 초기화"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`pt-2.5 border-t ${borderClass} flex flex-wrap items-center justify-between gap-2`}>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${borderClass} ${subBg} flex-1 min-w-0`}>
                      <button
                        type="button"
                        onClick={() => (isPlayingBgm ? pauseBgm() : playBgm())}
                        className="p-1 text-[#2563EB] cursor-pointer shrink-0"
                        aria-label="BGM 재생"
                      >
                        {isPlayingBgm ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <select
                        value={selectedBgmId}
                        onChange={(e) => changeBgm(e.target.value)}
                        className="bg-transparent outline-none text-[12px] font-bold cursor-pointer flex-1 min-w-0 truncate"
                      >
                        {bgmList.map((b) => (
                          <option key={b.id} value={b.id}>{b.label}</option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsTimerRunning(false);
                        setTimeElapsed(0);
                        pauseBgm();
                        syncDiaryDayPrayers(targetDateYmd, '', 'check');
                        setSyncTick((n) => n + 1);
                        showToast('기도를 마쳤습니다. 영적 5종세트(기도)에 체크되었습니다.');
                      }}
                      className="px-3 py-2 rounded-xl font-bold text-[11.5px] bg-[#2563EB] text-white cursor-pointer shrink-0"
                    >
                      기도 마치기
                    </button>
                  </div>
                </section>

                {/* 익명의 중보 기도의 손길 */}
                {secretPrayers.length > 0 && (
                  <section className="p-3.5 rounded-xl border border-[#D97706]/35 bg-[#D97706]/10 space-y-2">
                    <span className="text-[12.5px] font-bold text-[#D97706] block">중보 기도의 손길</span>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto hide-scrollbar">
                      {secretPrayers.map((sp) => (
                        <p key={sp.id} className={`p-2.5 rounded-lg ${surfaceBg} text-[12.5px] leading-relaxed`}>
                          “{sp.content}”
                        </p>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* 우측 8컬럼: 고도화된 기도수첩 */}
              <div ref={listTopRef} className="lg:col-span-8 space-y-3 min-w-0">
                {/* 1) 뷰 모드 + 필터 + 정렬 + 검색 + 전체 복사 통합 툴바 */}
                <div className={`p-3 rounded-xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`flex p-0.5 rounded-xl border ${borderClass} ${subBg} text-[11.5px] font-bold overflow-x-auto hide-scrollbar`}>
                      {[
                        { id: 'notebook', label: '기도수첩 (한눈에)', icon: BookMarked },
                        { id: 'journal', label: '날짜별 다이어리', icon: CalendarIcon },
                        { id: 'list', label: '상세 카드', icon: List },
                        { id: 'cards', label: '몰입 넘김', icon: LayoutGrid }
                      ].map((v) => {
                        const IC = v.icon;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setViewLayout(v.id);
                              if (prayerFilter === 'answered' && v.id !== 'journal') setPrayerFilter('all');
                            }}
                            className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                              viewLayout === v.id ? 'bg-[#2563EB] text-white shadow-xs' : textSub
                            }`}
                          >
                            <IC className="w-3.5 h-3.5" />
                            <span>{v.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSyncTick((n) => n + 1);
                          showToast('감사다이어리와 기도수첩 데이터를 최신화했습니다.');
                        }}
                        className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} text-[11px] font-bold flex items-center gap-1 cursor-pointer`}
                        title="다이어리 최신 동기화"
                      >
                        <RefreshCw className="w-3 h-3 text-[#2563EB]" /> 동기화
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyAllNotebook}
                        className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} text-[11px] font-bold flex items-center gap-1 cursor-pointer`}
                        title="번호 매겨진 기도제목 한 번에 복사"
                      >
                        <Copy className="w-3 h-3" /> 전체 복사
                      </button>
                    </div>
                  </div>

                  {viewLayout !== 'journal' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                        {[
                          { id: 'all', label: `전체 (${unifiedActive.length})` },
                          { id: 'my', label: `나의 기도 (${prayingMyCount})` },
                          { id: 'inter', label: `중보 (${prayingInterCount})` },
                          { id: 'todayPrayed', label: `오늘 기도함 (${prayedTodayCount})` },
                          { id: 'answered', label: `응답 (${unifiedAnswered.length})` }
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setPrayerFilter(f.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                              prayerFilter === f.id ? 'bg-[#191F28] text-white dark:bg-[#F8FAFC] dark:text-[#111827]' : `${subBg} ${textSub}`
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        {prayerFilter !== 'answered' && (
                          <select
                            value={sortMode}
                            onChange={(e) => setSortMode(e.target.value)}
                            className={`h-8 px-2 rounded-lg border text-[11px] font-bold outline-none ${inputClass}`}
                          >
                            <option value="number">수첩 번호순</option>
                            <option value="newest">최신 날짜순</option>
                            <option value="oldest">오래된 순</option>
                            <option value="unprayed">오늘 미기도 우선</option>
                          </select>
                        )}
                        <div className={`flex items-center gap-1.5 px-2.5 h-8 rounded-lg border ${inputClass}`}>
                          <Search className={`w-3.5 h-3.5 ${textSub} shrink-0`} />
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="번호·날짜·내용 검색"
                            className="bg-transparent outline-none text-[11.5px] w-28 sm:w-36 select-text"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {unifiedActive.length > 0 && prayerFilter !== 'answered' && viewLayout !== 'journal' && (
                    <div className={`pt-2 border-t ${borderClass} flex items-center gap-3 text-[11px]`}>
                      <span className={`font-bold shrink-0 ${textSub}`}>오늘({targetDateYmd}) 기도 점검</span>
                      <div className={`flex-1 h-2 rounded-full ${subBg} overflow-hidden`}>
                        <div className="h-full bg-[#0D9488] transition-all duration-300" style={{ width: `${todayPrayerPct}%` }} />
                      </div>
                      <span className="font-mono font-bold text-[#0D9488] shrink-0">
                        {prayedTodayCount}/{unifiedActive.length} ({todayPrayerPct}%)
                      </span>
                    </div>
                  )}
                </div>

                {/* VIEW A: 날짜별 다이어리 뷰 (미니 달력 + 날짜별 기도 발자취 타임라인) */}
                {viewLayout === 'journal' ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <div className={`md:col-span-5 p-3.5 rounded-xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                          className={`p-1 rounded-lg border ${borderClass} ${subBg} cursor-pointer`}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-[13px] font-bold font-mono">
                          {calMonth.getFullYear()}년 {calMonth.getMonth() + 1}월
                        </span>
                        <button
                          type="button"
                          onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                          className={`p-1 rounded-lg border ${borderClass} ${subBg} cursor-pointer`}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold">
                        {['일', '월', '화', '수', '목', '금', '토'].map((w, i) => (
                          <div key={w} className={`py-1 ${i === 0 ? 'text-rose-500' : i === 6 ? 'text-[#2563EB]' : textSub}`}>{w}</div>
                        ))}
                        {calendarCells.map((c, idx) => {
                          if (!c) return <div key={`e_${idx}`} className="h-9" />;
                          const isSel = selectedJournalDate === c.ymd;
                          const isToday = c.ymd === getLocalTodayYmd();
                          return (
                            <button
                              key={c.ymd}
                              type="button"
                              onClick={() => setSelectedJournalDate(isSel ? '' : c.ymd)}
                              className={`h-9 rounded-lg flex flex-col items-center justify-center relative cursor-pointer transition-colors ${
                                isSel
                                  ? 'bg-[#2563EB] text-white font-bold'
                                  : isToday
                                  ? 'border border-[#2563EB] text-[#2563EB] font-bold'
                                  : c.count > 0
                                  ? `${subBg} font-bold hover:border hover:border-[#2563EB]/40`
                                  : `${textSub} opacity-65 hover:opacity-100`
                              }`}
                            >
                              <span className="text-[11px] font-mono leading-none">{c.day}</span>
                              {c.count > 0 && (
                                <span className="flex items-center gap-0.5 mt-0.5">
                                  <span className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : c.hasAnswered ? 'bg-[#0D9488]' : 'bg-[#2563EB]'}`} />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className={`pt-2 border-t ${borderClass} flex items-center justify-between text-[11px]`}>
                        <span className={textSub}>
                          {selectedJournalDate ? `${selectedJournalDate} 선택됨` : '점 표시된 날짜를 눌러보세요'}
                        </span>
                        {selectedJournalDate && (
                          <button
                            type="button"
                            onClick={() => setSelectedJournalDate('')}
                            className="text-[#2563EB] font-bold hover:underline cursor-pointer"
                          >
                            전체 날짜 보기
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-2.5">
                      {visibleJournalGroups.length === 0 ? (
                        <div className={`p-8 rounded-xl border border-dashed ${borderClass} ${surfaceBg} text-center space-y-1.5`}>
                          <p className="text-[13.5px] font-bold">선택한 날짜의 기도 기록이 없습니다.</p>
                          <p className={`text-[12px] ${textSub}`}>좌측에서 날짜를 지정해 기도제목을 남기거나 [전체 날짜 보기]를 눌러주세요.</p>
                        </div>
                      ) : (
                        visibleJournalGroups.map((grp) => (
                          <section key={grp.date} className={`rounded-xl border ${borderClass} ${surfaceBg} overflow-hidden`}>
                            <div className={`px-4 py-2.5 border-b ${borderClass} ${subBg} flex items-center justify-between gap-2`}>
                              <div className="flex items-center gap-2">
                                <CalendarIcon className="w-3.5 h-3.5 text-[#2563EB]" />
                                <span className="text-[12.5px] font-bold">{formatKoreanDateLabel(grp.date)}</span>
                              </div>
                              <span className={`text-[11px] font-mono ${textSub}`}>
                                등록 {grp.created.length} · 기도함 {grp.prayed.length}
                                {grp.answered.length > 0 ? ` · 응답 ${grp.answered.length}` : ''}
                              </span>
                            </div>

                            <div className="p-3.5 space-y-2">
                              {grp.created.map((p) => (
                                <div key={`cr_${p.id}`} className="flex items-start gap-2.5 text-[13px]">
                                  <span className="px-1.5 py-0.5 rounded bg-[#2563EB]/12 text-[#2563EB] font-mono text-[10.5px] font-bold shrink-0 mt-0.5">
                                    No.{String(p.orderNo).padStart(2, '0')}
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${p.source === 'diary' ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300' : 'bg-black/5 dark:bg-white/10'}`}>
                                        {p.source === 'diary' ? '다이어리 기록' : p.category}
                                      </span>
                                      {p.status === 'answered' && (
                                        <span className="text-[10px] font-bold text-[#0D9488]">응답완료</span>
                                      )}
                                    </div>
                                    <p className={`mt-0.5 leading-relaxed break-keep ${p.status === 'answered' ? `line-through ${textSub}` : ''}`}>
                                      {p.text}
                                    </p>
                                  </div>
                                </div>
                              ))}

                              {grp.prayed.length > 0 && (
                                <div className={`pt-2 ${grp.created.length > 0 ? `border-t ${borderClass}` : ''} space-y-1.5`}>
                                  <span className="text-[10.5px] font-bold text-[#0D9488] block">이날 이어서 기도한 제목</span>
                                  {grp.prayed.map((p) => (
                                    <div key={`pr_${p.id}`} className="flex items-center gap-2 text-[12px]">
                                      <Check className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                                      <span className="font-mono text-[10.5px] font-bold text-[#0D9488] shrink-0">
                                        No.{String(p.orderNo).padStart(2, '0')}
                                      </span>
                                      <span className="truncate">{p.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {grp.answered.length > 0 && (
                                <div className={`pt-2 border-t ${borderClass} space-y-1.5`}>
                                  <span className="text-[10.5px] font-bold text-[#D97706] block">이날 응답받은 기도</span>
                                  {grp.answered.map((p) => (
                                    <div key={`an_${p.id}`} className="flex items-center gap-2 text-[12px]">
                                      <Sparkles className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                                      <span className="font-mono text-[10.5px] font-bold text-[#D97706] shrink-0">
                                        No.{String(p.orderNo).padStart(2, '0')}
                                      </span>
                                      <span className="truncate font-semibold">{p.text}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </section>
                        ))
                      )}
                    </div>
                  </div>
                ) : prayerFilter === 'answered' ? (
                  unifiedAnswered.length === 0 ? (
                    <div className={`p-10 rounded-xl border border-dashed ${borderClass} ${surfaceBg} text-center space-y-1`}>
                      <p className="text-[14px] font-bold">아직 응답으로 표시된 기도가 없습니다.</p>
                      <p className={`text-[12.5px] ${textSub}`}>기도수첩 항목에서 [응답]을 누르면 이곳과 감사다이어리에 함께 기록됩니다.</p>
                    </div>
                  ) : (
                    <div className={`rounded-2xl border ${borderClass} ${surfaceBg} overflow-hidden shadow-xs`}>
                      <div className="p-2.5 space-y-2">
                      {pagedAnswered.map((ans) => (
                        <div key={ans.id} className={`p-3.5 rounded-xl border border-[#0D9488]/35 ${surfaceBg} flex items-center justify-between gap-3`}>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-[#0D9488]/15 text-[#0D9488] font-mono text-[10.5px] font-bold">
                                No.{String(ans.orderNo).padStart(2, '0')} · 응답 완료
                              </span>
                              {ans.date && <span className={`text-[11px] font-mono ${textSub}`}>시작 {ans.date}</span>}
                              {ans.answeredDate && <span className="text-[11px] font-mono font-bold text-[#0D9488]">→ 응답 {ans.answeredDate}</span>}
                            </div>
                            <p className={`text-[13.5px] ${textSub} line-through break-keep`}>{ans.text}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveScreen && setActiveScreen('diary')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0D9488]/12 text-[#0D9488] text-[11.5px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> 감사일기
                          </button>
                        </div>
                      ))}
                      </div>
                      {renderPaginationBar(
                        safeAnsweredPage,
                        answeredTotalPages,
                        unifiedAnswered.length,
                        answeredStartIdx,
                        pagedAnswered.length,
                        true
                      )}
                    </div>
                  )
                ) : filteredPrayers.length === 0 ? (
                  <div className={`p-10 rounded-xl border border-dashed ${borderClass} ${surfaceBg} text-center space-y-2`}>
                    <p className={`text-[14px] font-bold ${textSub}`}>
                      {searchTerm ? '검색 결과가 없습니다.' : '표시할 기도제목이 없습니다.'}
                    </p>
                    <p className={`text-[12.5px] ${textSub}`}>좌측에서 기도제목을 적거나 감사다이어리에 기록하면 자동으로 수첩에 채워집니다.</p>
                  </div>
                ) : viewLayout === 'notebook' ? (
                  /* VIEW B: ★ 기도수첩 목차 (한눈에 보기 + 고정 넘버링 + 드래그 재정렬 + 오늘 기도 체크 + 아코디언 상세) */
                  <div className={`rounded-2xl border ${borderClass} ${surfaceBg} overflow-hidden shadow-xs`}>
                    <div className={`px-3 sm:px-4 py-2.5 border-b ${borderClass} ${subBg} flex items-center justify-between gap-2 text-[11px] font-bold ${textSub}`}>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                        <span className="truncate">
                          나의 기도수첩 목차 ({filteredPrayers.length}건 · {pageStartIdx + 1}~{Math.min(filteredPrayers.length, pageStartIdx + pagedPrayers.length)})
                        </span>
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {totalPages > 1 ? (
                          <>
                            <button
                              type="button"
                              disabled={safeCurrentPage <= 1}
                              onClick={() => handleChangePage(safeCurrentPage - 1)}
                              className={`h-6 w-6 rounded border ${borderClass} ${surfaceBg} flex items-center justify-center disabled:opacity-35 cursor-pointer`}
                              title="이전 페이지"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <span className="font-mono text-[10.5px] min-w-[38px] text-center">
                              {safeCurrentPage}/{totalPages}P
                            </span>
                            <button
                              type="button"
                              disabled={safeCurrentPage >= totalPages}
                              onClick={() => handleChangePage(safeCurrentPage + 1)}
                              className={`h-6 w-6 rounded border ${borderClass} ${surfaceBg} flex items-center justify-center disabled:opacity-35 cursor-pointer`}
                              title="다음 페이지"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </>
                        ) : (
                          <span className="hidden sm:inline font-mono">드래그 또는 ↑↓로 순서 변경</span>
                        )}
                      </div>
                    </div>

                    <div className={`divide-y ${borderClass}`}>
                      {pagedPrayers.map((prayer, idx) => {
                        const globalIdx = pageStartIdx + idx;
                        const isExpanded = expandedId === prayer.id;
                        const isEditing = editingPrayerId === prayer.id;
                        const elapsedLabel = calcDaysElapsed(prayer.date);
                        const isDragOver = dragOverId === prayer.id && draggingId !== prayer.id;

                        return (
                          <div
                            key={prayer.id}
                            draggable={sortMode === 'number' && !isEditing}
                            onDragStart={() => setDraggingId(prayer.id)}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (draggingId && draggingId !== prayer.id) setDragOverId(prayer.id);
                            }}
                            onDragLeave={() => { if (dragOverId === prayer.id) setDragOverId(null); }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (draggingId) handleSwapOrder(draggingId, prayer.id);
                              setDraggingId(null);
                              setDragOverId(null);
                            }}
                            className={`transition-colors ${
                              isDragOver ? 'bg-[#2563EB]/10 ring-1 ring-inset ring-[#2563EB]' : ''
                            } ${prayer.prayedToday ? (isDark ? 'bg-[#0D9488]/[0.06]' : 'bg-[#F0FDFA]/60') : ''}`}
                          >
                            <div
                              onClick={() => setExpandedId(isExpanded ? null : prayer.id)}
                              className="px-3 sm:px-4 py-2.5 flex items-center gap-2 sm:gap-3 cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                            >
                              <span
                                className={`hidden sm:inline-flex ${textSub} opacity-40 hover:opacity-100 cursor-grab shrink-0`}
                                title="드래그해 순서 변경"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </span>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleTogglePrayedToday(prayer);
                                }}
                                title={prayer.prayedToday ? '오늘 기도함 (클릭 시 취소)' : '오늘 이 제목으로 기도함 체크'}
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  prayer.prayedToday
                                    ? 'bg-[#0D9488] border-[#0D9488] text-white'
                                    : `${borderClass} hover:border-[#0D9488]`
                                }`}
                              >
                                {prayer.prayedToday && <Check className="w-3.5 h-3.5" />}
                              </button>

                              <span
                                className={`w-12 text-center py-0.5 rounded-md font-mono text-[11px] font-extrabold shrink-0 ${
                                  prayer.pinned
                                    ? 'bg-amber-500/15 text-[#B45309] dark:text-amber-300'
                                    : prayer.type === 'inter'
                                    ? 'bg-[#D97706]/12 text-[#D97706]'
                                    : 'bg-[#2563EB]/12 text-[#2563EB]'
                                }`}
                              >
                                {prayer.pinned ? '★' : ''}{String(prayer.orderNo).padStart(2, '0')}
                              </span>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`text-[13.5px] font-semibold truncate max-w-full ${prayer.prayedToday ? 'text-[#0F766E] dark:text-[#5EEAD4]' : textMain}`}>
                                    {prayer.text}
                                  </span>
                                </div>
                                <div className={`flex items-center gap-2 mt-0.5 text-[10.5px] flex-wrap ${textSub}`}>
                                  <span className={`font-bold ${prayer.type === 'inter' ? 'text-[#D97706]' : 'text-[#2563EB]'}`}>
                                    {prayer.category}
                                  </span>
                                  {prayer.source === 'diary' && (
                                    <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-bold text-[9.5px]">
                                      다이어리 연동
                                    </span>
                                  )}
                                  <span className="font-mono">
                                    {prayer.date || '날짜 미지정'}
                                    {elapsedLabel ? ` · ${elapsedLabel}` : ''}
                                  </span>
                                  {prayer.prayedDates.length > 0 && (
                                    <span className="text-[#0D9488] font-bold">
                                      총 {prayer.prayedDates.length}회 기도
                                    </span>
                                  )}
                                  {prayer.notes.length > 0 && (
                                    <span className="font-semibold">메모 {prayer.notes.length}</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => handleMarkAsAnswered(prayer)}
                                  className="h-7 px-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  응답
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setExpandedId(isExpanded ? null : prayer.id)}
                                  className={`p-1.5 rounded-lg ${textSub} hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer`}
                                >
                                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className={`px-4 pb-4 pt-3 border-t ${borderClass} ${subBg}/50 space-y-3`}>
                                {isEditing ? (
                                  <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[11px]">
                                      <span className={`font-bold ${textSub}`}>기도 날짜 수정</span>
                                      <input
                                        type="date"
                                        value={editingPrayerDate}
                                        onChange={(e) => setEditingPrayerDate(e.target.value)}
                                        className={`h-7.5 px-2 rounded-lg border font-mono text-[11.5px] outline-none ${inputClass}`}
                                      />
                                    </div>
                                    <textarea
                                      rows={3}
                                      value={editingPrayerText}
                                      onChange={(e) => setEditingPrayerText(e.target.value)}
                                      className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                                    />
                                    <div className="flex justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => { setEditingPrayerId(null); setEditingPrayerText(''); }}
                                        className={`px-3 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${surfaceBg} flex items-center gap-1 cursor-pointer`}
                                      >
                                        <X className="w-3 h-3" /> 취소
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditPrayer(prayer)}
                                        className="px-3 py-1 rounded-lg text-[11.5px] font-bold bg-[#2563EB] text-white flex items-center gap-1 cursor-pointer"
                                      >
                                        <Check className="w-3 h-3" /> 저장
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-[14px] font-medium leading-[1.75] whitespace-pre-wrap break-keep select-text">
                                    {prayer.text}
                                  </p>
                                )}

                                {prayer.prayedDates.length > 0 && (
                                  <div className="flex items-center gap-1.5 flex-wrap text-[10.5px]">
                                    <span className={`font-bold inline-flex items-center gap-1 ${textSub}`}>
                                      <Clock className="w-3 h-3" /> 기도 발자취:
                                    </span>
                                    {prayer.prayedDates.slice(0, 10).map((pd) => (
                                      <span key={pd} className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0D9488] font-mono font-bold">
                                        {pd}
                                      </span>
                                    ))}
                                    {prayer.prayedDates.length > 10 && (
                                      <span className={textSub}>+{prayer.prayedDates.length - 10}일</span>
                                    )}
                                  </div>
                                )}

                                <div className="space-y-1.5">
                                  {prayer.notes.length > 0 && (
                                    <div className="space-y-1">
                                      {prayer.notes.map((nt) => (
                                        <div key={nt.id} className={`px-3 py-1.5 rounded-lg border ${borderClass} ${surfaceBg} text-[12px] flex items-start gap-2`}>
                                          <span className={`font-mono text-[10.5px] shrink-0 mt-0.5 ${textSub}`}>{nt.date}</span>
                                          <span className="break-keep">{nt.text}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  <div className="flex gap-1.5">
                                    <input
                                      type="text"
                                      value={memoInputMap[prayer.id] || ''}
                                      onChange={(e) => setMemoInputMap((p) => ({ ...p, [prayer.id]: e.target.value }))}
                                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddPrayerMemo(prayer); }}
                                      placeholder="기도 중 주신 마음·묵상 메모를 날짜와 함께 남기세요..."
                                      className={`flex-1 h-8 px-2.5 rounded-lg border text-[12px] outline-none select-text ${inputClass}`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddPrayerMemo(prayer)}
                                      className="h-8 px-3 rounded-lg bg-[#191F28] dark:bg-[#F8FAFC] text-white dark:text-[#111827] text-[11px] font-bold cursor-pointer shrink-0"
                                    >
                                      메모 추가
                                    </button>
                                  </div>
                                </div>

                                <div className={`pt-2 border-t ${borderClass} flex flex-wrap items-center justify-between gap-2`}>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button type="button" onClick={() => handleTogglePin(prayer)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${borderClass} ${surfaceBg} flex items-center gap-1 cursor-pointer ${prayer.pinned ? 'text-[#B45309]' : textSub}`}>
                                      <Pin className="w-3 h-3" /> {prayer.pinned ? '고정해제' : '상단고정'}
                                    </button>
                                    {sortMode === 'number' && (
                                      <>
                                        <button type="button" disabled={globalIdx === 0} onClick={() => handleSwapOrder(prayer.id, filteredPrayers[globalIdx - 1]?.id)} className={`p-1.5 rounded-lg border ${borderClass} ${surfaceBg} disabled:opacity-30 cursor-pointer`} title="번호 위로"><ArrowUp className="w-3 h-3" /></button>
                                        <button type="button" disabled={globalIdx >= filteredPrayers.length - 1} onClick={() => handleSwapOrder(prayer.id, filteredPrayers[globalIdx + 1]?.id)} className={`p-1.5 rounded-lg border ${borderClass} ${surfaceBg} disabled:opacity-30 cursor-pointer`} title="번호 아래로"><ArrowDown className="w-3 h-3" /></button>
                                      </>
                                    )}
                                    <button type="button" onClick={() => handleExportToApplyTracker(prayer.text)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${borderClass} ${surfaceBg} ${textSub} hover:text-[#2563EB] flex items-center gap-1 cursor-pointer`}>
                                      <Target className="w-3 h-3" /> 순종 실천
                                    </button>
                                    <button type="button" onClick={() => handleSendPrayerToCell(prayer.text)} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${borderClass} ${surfaceBg} ${textSub} hover:text-[#D97706] flex items-center gap-1 cursor-pointer`}>
                                      <Users className="w-3 h-3" /> 목장으로
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    {!isEditing && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingPrayerId(prayer.id);
                                          setEditingPrayerText(prayer.text);
                                          setEditingPrayerDate(prayer.date || targetDateYmd);
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${borderClass} ${surfaceBg} ${textSub} hover:text-[#2563EB] flex items-center gap-1 cursor-pointer`}
                                      >
                                        <Edit3 className="w-3 h-3" /> 수정
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeletePrayer(prayer)}
                                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" /> 삭제
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {renderPaginationBar(
                      safeCurrentPage,
                      totalPages,
                      filteredPrayers.length,
                      pageStartIdx,
                      pagedPrayers.length,
                      false
                    )}
                  </div>
                ) : viewLayout === 'cards' ? (
                  <div className="space-y-2.5">
                    <div className="w-full flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 hide-scrollbar">
                    {pagedPrayers.map((prayer, idx) => (
                      <article
                        key={prayer.id || idx}
                        className={`shrink-0 w-[92%] sm:w-[82%] snap-center rounded-2xl border ${borderClass} ${surfaceBg} p-5 flex flex-col justify-between min-h-[230px] space-y-4`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] font-extrabold px-2 py-0.5 rounded-md bg-[#2563EB]/12 text-[#2563EB]">
                              No.{String(prayer.orderNo).padStart(2, '0')}
                            </span>
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${prayer.type === 'inter' ? 'bg-[#D97706]/15 text-[#D97706]' : 'bg-black/5 dark:bg-white/10'}`}>
                              {prayer.category}
                            </span>
                            {prayer.date && <span className={`text-[11px] font-mono ${textSub}`}>{prayer.date}</span>}
                          </div>
                          <span className={`text-[12px] font-mono font-bold ${textSub}`}>
                            {pageStartIdx + idx + 1} / {filteredPrayers.length}
                          </span>
                        </div>
                        <h2 className="text-[16.5px] sm:text-[18px] font-bold leading-relaxed break-keep">
                          “{prayer.text}”
                        </h2>
                        <div className={`pt-3 border-t ${borderClass} flex flex-wrap gap-1.5`}>
                          <button type="button" onClick={() => handleTogglePrayedToday(prayer)} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${prayer.prayedToday ? 'bg-[#0D9488] text-white' : 'bg-[#0D9488]/12 text-[#0D9488]'}`}>
                            <Check className="w-3.5 h-3.5" /> {prayer.prayedToday ? '오늘 기도 완료' : '오늘 기도 체크'}
                          </button>
                          <button type="button" onClick={() => handleMarkAsAnswered(prayer)} className="px-2.5 py-1 rounded-lg text-[11.5px] font-bold bg-amber-500/15 text-[#B45309] flex items-center gap-1 cursor-pointer">
                            <Sparkles className="w-3.5 h-3.5" /> 응답 감사
                          </button>
                          <button type="button" onClick={() => handleExportToApplyTracker(prayer.text)} className="px-2.5 py-1 rounded-lg text-[11.5px] font-bold bg-[#2563EB]/10 text-[#2563EB] flex items-center gap-1 cursor-pointer">
                            <Target className="w-3.5 h-3.5" /> 순종 실천
                          </button>
                          <button type="button" onClick={() => handleSendPrayerToCell(prayer.text)} className="px-2.5 py-1 rounded-lg text-[11.5px] font-bold bg-[#D97706]/12 text-[#D97706] flex items-center gap-1 cursor-pointer">
                            <Users className="w-3.5 h-3.5" /> 목장으로
                          </button>
                        </div>
                      </article>
                    ))}
                    </div>
                    <div className={`rounded-2xl border ${borderClass} ${surfaceBg} overflow-hidden shadow-xs`}>
                      {renderPaginationBar(
                        safeCurrentPage,
                        totalPages,
                        filteredPrayers.length,
                        pageStartIdx,
                        pagedPrayers.length,
                        false
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {pagedPrayers.map((prayer, idx) => {
                      const isEditing = editingPrayerId === prayer.id;
                      return (
                        <article key={prayer.id || idx} className={`rounded-xl border ${borderClass} ${surfaceBg} overflow-hidden flex`}>
                          <div className="flex-1 p-4 space-y-2.5 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[11.5px] font-extrabold px-2 py-0.5 rounded-md bg-[#191F28] text-white dark:bg-[#F8FAFC] dark:text-[#111827]">
                                  No.{String(prayer.orderNo).padStart(2, '0')}
                                </span>
                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${prayer.type === 'inter' ? 'bg-[#D97706]/15 text-[#D97706]' : 'bg-[#2563EB]/12 text-[#2563EB]'}`}>
                                  {prayer.category}
                                </span>
                                {prayer.source === 'diary' && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">다이어리 연동</span>
                                )}
                                <span className={`text-[11px] font-mono ${textSub}`}>
                                  {prayer.date || '날짜 미지정'}
                                  {calcDaysElapsed(prayer.date) ? ` (${calcDaysElapsed(prayer.date)})` : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePin(prayer)}
                                  className={`p-1 cursor-pointer ${prayer.pinned ? 'text-[#B45309]' : textSub}`}
                                  title="상단 고정"
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                                {!isEditing && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPrayerId(prayer.id);
                                      setEditingPrayerText(prayer.text);
                                      setEditingPrayerDate(prayer.date || targetDateYmd);
                                    }}
                                    className={`${textSub} hover:text-[#2563EB] p-1 cursor-pointer`}
                                    title="수정"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeletePrayer(prayer)}
                                  className="text-rose-500/80 hover:text-rose-500 p-1 cursor-pointer"
                                  title="삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {isEditing ? (
                              <div className="space-y-2">
                                <input
                                  type="date"
                                  value={editingPrayerDate}
                                  onChange={(e) => setEditingPrayerDate(e.target.value)}
                                  className={`h-8 px-2 rounded-lg border font-mono text-[11.5px] outline-none ${inputClass}`}
                                />
                                <textarea
                                  rows={3}
                                  value={editingPrayerText}
                                  onChange={(e) => setEditingPrayerText(e.target.value)}
                                  className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                                />
                                <div className="flex justify-end gap-1.5">
                                  <button type="button" onClick={() => { setEditingPrayerId(null); setEditingPrayerText(''); }} className={`px-3 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} flex items-center gap-1 cursor-pointer`}>
                                    <X className="w-3 h-3" /> 취소
                                  </button>
                                  <button type="button" onClick={() => handleSaveEditPrayer(prayer)} className="px-3 py-1 rounded-lg text-[11.5px] font-bold bg-[#2563EB] text-white flex items-center gap-1 cursor-pointer">
                                    <Check className="w-3 h-3" /> 저장
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-[14px] font-medium leading-[1.7] whitespace-pre-wrap break-keep select-text">
                                {prayer.text}
                              </p>
                            )}

                            <div className={`pt-2.5 border-t ${borderClass} flex flex-wrap gap-1.5`}>
                              <button
                                type="button"
                                onClick={() => handleTogglePrayedToday(prayer)}
                                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold flex items-center gap-1 cursor-pointer ${
                                  prayer.prayedToday ? 'bg-[#0D9488] text-white' : `border ${borderClass} ${subBg} text-[#0D9488]`
                                }`}
                              >
                                <Check className="w-3 h-3" /> {prayer.prayedToday ? `오늘 기도함 (총 ${prayer.prayedDates.length}회)` : '오늘 기도함 체크'}
                              </button>
                              <button type="button" onClick={() => handleExportToApplyTracker(prayer.text)} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#2563EB] flex items-center gap-1 cursor-pointer`}>
                                <Target className="w-3 h-3" /> 순종 실천
                              </button>
                              <button type="button" onClick={() => handleSendPrayerToCell(prayer.text)} className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${borderClass} ${subBg} ${textSub} hover:text-[#D97706] flex items-center gap-1 cursor-pointer`}>
                                <Users className="w-3 h-3" /> 목장으로
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleMarkAsAnswered(prayer)}
                            className="w-12 sm:w-14 bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-[12px] flex flex-col items-center justify-center shrink-0 cursor-pointer transition-colors"
                            title="기도 응답 확정"
                          >
                            <span>응</span>
                            <span className="mt-0.5">답</span>
                          </button>
                        </article>
                      );
                    })}
                    <div className={`rounded-2xl border ${borderClass} ${surfaceBg} overflow-hidden shadow-xs`}>
                      {renderPaginationBar(
                        safeCurrentPage,
                        totalPages,
                        filteredPrayers.length,
                        pageStartIdx,
                        pagedPrayers.length,
                        false
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              <aside className="lg:col-span-4 space-y-3">
                <div className={`p-4 rounded-xl border ${borderClass} ${surfaceBg} space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold">4주 기도훈련 진척도</span>
                    <span className="text-[12px] font-mono font-bold text-[#0D9488]">{trainingCompletionRate}%</span>
                  </div>
                  <div className={`w-full h-2 rounded-full ${subBg} overflow-hidden`}>
                    <div className="h-full bg-[#0D9488] transition-all duration-300" style={{ width: `${trainingCompletionRate}%` }} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {['w1', 'w2', 'w3', 'w4'].map((wId, idx) => (
                      <button
                        key={wId}
                        type="button"
                        onClick={() => setActiveTab(wId)}
                        className={`py-2 rounded-lg text-[12px] font-bold border cursor-pointer ${
                          activeTab === wId ? 'bg-[#2563EB] text-white border-[#2563EB]' : `${borderClass} ${subBg} ${textSub}`
                        }`}
                      >
                        {idx + 1}주차 훈련
                      </button>
                    ))}
                  </div>
                </div>

                {secretPrayers.length > 0 && (
                  <div className={`p-3.5 rounded-xl border ${borderClass} ${surfaceBg} space-y-2`}>
                    <span className="text-[12.5px] font-bold text-[#D97706] block">중보 기도의 손길</span>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto hide-scrollbar">
                      {secretPrayers.map((sp) => (
                        <p key={sp.id} className={`text-[12.5px] leading-relaxed pl-2.5 border-l-2 border-[#D97706] ${textSub}`}>
                          “{sp.content}”
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </aside>

              <section className={`lg:col-span-8 p-4 sm:p-5 rounded-xl border ${borderClass} ${surfaceBg}`}>
                {activeTab === 'seminar' && (
                  <div>
                    <SectionHeader
                      title="마틴 루터와 김양재 목사에게 배우는 기도"
                      desc="기도는 종교적 성취가 아니라 하나님 말씀에 대한 반응이자 응답입니다."
                      borderClass={borderClass}
                      textSub={textSub}
                    />
                    <ContentTitle>PART 1. 마틴 루터에게 배우는 기도</ContentTitle>
                    <ContentP textSub={textSub}>
                      <strong>1. 이발사 페터에게 보낸 편지:</strong> 1535년 『단순한 기도의 방법』에서 기도의 순서를 기도(oratio) → 묵상(meditatio) → 시련(tentatio)으로 제시합니다.
                    </ContentP>
                    <ContentP textSub={textSub}>
                      <strong>2. 네 겹 묵상법:</strong> 본문 한 구절을 교훈(가르침) → 감사 → 고백(회개) → 기도(간구)의 네 겹으로 되새깁니다.
                    </ContentP>
                    <ContentTitle>PART 2. 김양재 목사에게 배우는 기도</ContentTitle>
                    <ContentP textSub={textSub}>
                      <strong>1. Question Time:</strong> 반복되는 고난 속에서 “이 사건이 왜 나에게 왔는가, 내가 봐야 할 나의 몫은 무엇인가”를 묻는 훈련입니다.
                    </ContentP>
                    <ContentP textSub={textSub}>
                      <strong>2. 회개가 최고의 응답이다:</strong> 억울한 상황에서도 자신의 죄를 보고 회개했다면 그것이 최고의 응답입니다.
                    </ContentP>
                  </div>
                )}

                {activeTab === 'w1' &&
                  renderWeek(1, '나의 기도 습관 점검과 결단', '지정된 장소와 시간에서 하나님과 독대하는 훈련을 시작합니다.', [
                    { id: 'w1CurHabit', label: '1. 나의 기존 기도 습관 분석', placeholder: '솔직하게 적어보세요.', isTextarea: true },
                    { id: 'w1TimePlace', label: '2. 고정 기도 시간 및 장소 결단', placeholder: '예: 매일 밤 10시 30분, 내 방 책상 앞', isTextarea: false }
                  ])}

                {activeTab === 'w2' &&
                  renderWeek(2, '루터의 네 겹 묵상 기도', '말씀에서 교훈, 감사, 회개를 먼저 끌어냅니다.', [
                    { id: 'w2Verse', label: '1. 오늘의 본문', placeholder: '묵상할 한 구절...', isTextarea: false },
                    { id: 'w2Lesson', label: '2. 교훈 (가르침)', placeholder: '요구하는 것은 무엇인가?', isTextarea: true },
                    { id: 'w2Thanks', label: '3. 감사', placeholder: '감사할 것은?', isTextarea: true },
                    { id: 'w2Confess', label: '4. 고백 (회개)', placeholder: '회개할 것은?', isTextarea: true },
                    { id: 'w2Request', label: '5. 간구 (기도)', placeholder: '구할 것은?', isTextarea: true }
                  ])}

                {activeTab === 'w3' &&
                  renderWeek(3, '질문의 시간과 회개의 기도', '고난 속에서 나의 회개할 몫을 발견합니다.', [
                    { id: 'w3Event', label: '1. 직면한 사건', placeholder: '힘든 사건이나 억울한 일...', isTextarea: false },
                    { id: 'w3Question', label: '2. 질문하기 (Question Time)', placeholder: '왜 이 사건이 나에게 왔는가?', isTextarea: true },
                    { id: 'w3MyFault', label: '3. 나의 몫 (회개)', placeholder: '본질적인 나의 죄는 무엇인가?', isTextarea: true },
                    { id: 'w3Action', label: '4. 오늘의 구체적인 적용', placeholder: '당장 실천할 행동 하나', isTextarea: true }
                  ])}

                {activeTab === 'w4' &&
                  renderWeek(4, '한 사람을 위한 영의 기도', '기도해야 할 그 한 사람을 품고 공동체에 나눕니다.', [
                    { id: 'w4Target', label: '1. 품어야 할 그 한 사람', placeholder: '이름과 기도 이유...', isTextarea: false },
                    { id: 'w4Prayer', label: '2. 영의 기도문', placeholder: '구원을 위한 기도문...', isTextarea: true },
                    { id: 'w4ShareMsg', label: '3. 목장 나눔 요약', placeholder: '나눌 나의 결단 요약', isTextarea: true }
                  ])}

                {activeTab === 'comfortText' && (
                  <div>
                    <SectionHeader
                      title="하나님의 위로"
                      desc="성경 · 우리들교회 김양재 목사 · 김포좋은나무교회 이성현 목사의 가르침을 따라"
                      borderClass={borderClass}
                      textSub={textSub}
                    />
                    <ContentTitle>1부. 위로의 근원 — 모든 위로의 하나님</ContentTitle>
                    <ContentP textSub={textSub}>
                      위로의 근원은 하나님 자신이시며, 위로는 환난 중에 와서 다른 사람에게로 흘러가도록 설계되어 있습니다 (사 40:1, 사 41:10).
                    </ContentP>
                    <ContentTitle>2부. 당신의 어려움은 무엇입니까</ContentTitle>
                    <ContentP textSub={textSub}>
                      마음이 무너질 때 시편 42편 5절처럼 정직하게 묻고 하나님을 바라보며, 병상에서도 공동체에 알려 함께 기도해야 합니다 (시 34:18, 약 5:14-15, 마 11:28-30).
                    </ContentP>
                    <ContentTitle>3부. 김양재 목사 &amp; 이성현 목사가 전하는 위로</ContentTitle>
                    <ContentP textSub={textSub}>
                      위로는 짐을 없애는 것이 아니라 예수님의 멍에를 함께 메어 짐을 지는 방식을 바꾸는 것입니다. 위로받은 사람이 위로하는 사람이 됩니다 (고후 1:4).
                    </ContentP>
                  </div>
                )}

                {activeTab === 'comfortJournal' && (
                  <div>
                    <SectionHeader title="위로 저널 및 파이프라인" desc="나의 삶에 대입하고 기도수첩·감사일기로 연결합니다." borderClass={borderClass} textSub={textSub} />

                    <ContentTitle>위로를 받는 우리의 자세</ContentTitle>
                    <div className="mb-4">
                      {[
                        ['c1', "내가 구하는 것이 '상황의 변화'인가, '하나님 자신'인가? (고후 1:3-4)"],
                        ['c2', '지금 내 마음 상태를 하나님께 정직하게 아뢰었는가? (시 42:5)'],
                        ['c3', '혼자 견디지 않고 공동체에 알려 기도를 구했는가? (약 5:14-15)'],
                        ['c4', '용서하지 못한 채 붙들고 있는 관계가 있는가? (엡 4:32)'],
                        ['c5', '지금 내 짐을 예수님께 가져갔는가? (마 11:28-30)'],
                        ['c6', '받은 위로를 누군가에게 흘려보낼 수 있는가?'],
                        ['c7', '오늘 말씀 묵상(큐티)으로 하루를 시작했는가?']
                      ].map(([k, label]) => (
                        <CheckItem
                          key={k}
                          isChecked={Boolean(comfortChecks[k])}
                          onToggle={() => toggleComfortCheck(k)}
                          label={label}
                          borderClass={borderClass}
                          textMain={textMain}
                          textSub={textSub}
                        />
                      ))}
                    </div>

                    <ContentTitle>오늘 실천할 것들</ContentTitle>
                    <InputBox id="cj1" label="1. 매일 묵상 시간 확보" placeholder="언제 어디서 묵상할지 적어보세요." isTextarea stateObj={comfortForms} stateSetter={setComfortForms} inputClass={inputClass} />
                    <InputBox id="cj2" label="2. 위로 일기 쓰기" placeholder="오늘 어디서 위로를 받았는가 / 누구를 위로했는가?" isTextarea stateObj={comfortForms} stateSetter={setComfortForms} inputClass={inputClass} />
                    <InputBox id="cj3" label="3. 짐을 구체적으로 아뢰기" placeholder="구체적인 짐을 명확히 적어보세요." isTextarea stateObj={comfortForms} stateSetter={setComfortForms} inputClass={inputClass} />

                    <ContentTitle>나의 고난 기록 및 기도/나눔 전송</ContentTitle>
                    <div className="space-y-2.5">
                      <textarea
                        rows={3}
                        value={pipelineData.pain}
                        onChange={(e) => setPipelineData({ ...pipelineData, pain: e.target.value })}
                        placeholder="기도수첩으로 자동 전송할 나의 아픔과 고난..."
                        className={`w-full p-3 text-[13.5px] rounded-xl border outline-none resize-none select-text ${inputClass}`}
                      />
                      <textarea
                        rows={3}
                        value={pipelineData.application}
                        onChange={(e) => setPipelineData({ ...pipelineData, application: e.target.value })}
                        placeholder="감사/간증으로 자동 전송할 나의 적용과 회복..."
                        className={`w-full p-3 text-[13.5px] rounded-xl border outline-none resize-none select-text ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={handlePipelineSubmit}
                        className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Send className="w-4 h-4" /> 위로 저널 저장 및 전송
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
