// src/pages/Cell.js (Fixed safeLocalSet Recursion · Deduplicated Auto-Import · No Top Toast · Gratitude Feed Crash Fix · Strict Cell Isolation)
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Check,
  Copy,
  Heart,
  Menu,
  Plus,
  Sparkles,
  Trash2,
  Edit3,
  X,
  Download,
  Shield,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import ChurchSketchIcon from '../components/ChurchSketchIcon';
import { supabase } from '../lib/supabase';
import CryptoJS from 'crypto-js';

// =====================================================================
// 보안 표준화: AES-256 종단간 암호화 (구버전 Base64 호환)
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

// ★ 무한 재귀 버그 수정 + 모바일 localStorage 5MB 용량 초과 강력 자동 복구 + IndexedDB 이중 백업
const CELL_IDB_NAME = 'gtc_cell_backup_idb_v1';
const CELL_IDB_STORE = 'cell_kv';
let cellIdbPromise = null;

function openCellIdb() {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  if (cellIdbPromise) return cellIdbPromise;
  cellIdbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(CELL_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CELL_IDB_STORE)) db.createObjectStore(CELL_IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return cellIdbPromise;
}

async function cellIdbSet(key, val) {
  const db = await openCellIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CELL_IDB_STORE, 'readwrite');
      tx.objectStore(CELL_IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function cellIdbGet(key) {
  const db = await openCellIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CELL_IDB_STORE, 'readonly');
      const req = tx.objectStore(CELL_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

const safeLocalSet = (key, val) => {
  const strVal = typeof val === 'string' ? val : JSON.stringify(val);
  // 중요 목장 데이터는 IndexedDB에도 항상 이중 백업
  if (
    key === 'global_cell_data' ||
    key.startsWith('cell_draft_') ||
    key.startsWith('gratitude_feed_') ||
    key.startsWith('cell_history_') ||
    key.startsWith('cell_intercession_') ||
    key.startsWith('cell_notice_')
  ) {
    cellIdbSet(key, strVal).catch(() => {});
  }
  try {
    localStorage.setItem(key, strVal);
    return true;
  } catch (_) {
    try {
      // 1단계: IndexedDB로 이관 가능한 무거운 다이어리 미디어/임시 키 정리
      Object.keys(localStorage).forEach((k) => {
        if (
          k !== key &&
          (k.startsWith('thanks_book_sketch_') ||
            k.startsWith('thanks_book_monthly_draw_') ||
            k.startsWith('thanks_book_photo_') ||
            k.startsWith('thanks_book_stickers_') ||
            k.startsWith('thanks_book_monthly_stickers_') ||
            k === 'diary_custom_sticker_lib_v1' ||
            k === 'gtc_gram_draft')
        ) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem(key, strVal);
      return true;
    } catch (__) {
      try {
        // 2단계: 타 모듈 초대용량(>180KB) 이미지 아카이브 키 정리 후 재시도
        const heavy = Object.keys(localStorage)
          .filter(
            (k) =>
              k !== key &&
              (k.startsWith('blossom_naver_blog_archive_') ||
                k.startsWith('blossom_promo_archive_') ||
                k.startsWith('blossom_atelier_custom_textures_') ||
                k.startsWith('blossom_atelier_accessories_'))
          )
          .map((k) => ({ k, len: (localStorage.getItem(k) || '').length }))
          .filter((x) => x.len > 150000)
          .sort((a, b) => b.len - a.len);
        for (const item of heavy) {
          localStorage.removeItem(item.k);
          try {
            localStorage.setItem(key, strVal);
            return true;
          } catch (___) {}
        }
      } catch (___) {}
      return false;
    }
  }
};

// ★ 중복 줄 자동 정리 유틸 (기존 중복 감사제목 자동 클린업)
const dedupeLines = (text) => {
  if (!text || typeof text !== 'string') return '';
  const seen = new Set();
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      if (!line || seen.has(line)) return false;
      seen.add(line);
      return true;
    })
    .join('\n');
};

const dedupeFeedItems = (list) => {
  if (!Array.isArray(list)) return [];
  const seenKey = new Set();
  const result = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item) continue;
    const text = decryptField(item.text || '').trim();
    if (!text) continue;
    const sig = `${item.name || ''}::${item.date || ''}::${text}`;
    if (seenKey.has(sig)) continue;
    seenKey.add(sig);
    result.push({ ...item, text });
  }
  return result;
};

const formatDateYmd = (dt) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

const getWeekRangeForDate = (baseDateInput, offsetWeeks = 0) => {
  const rawStr = typeof baseDateInput === 'string' ? baseDateInput.trim() : '';
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(rawStr)
    ? new Date(`${rawStr}T00:00:00`)
    : baseDateInput
    ? new Date(baseDateInput)
    : new Date();
  const day = baseDate.getDay();
  const diffToMon = (day === 0 ? -6 : 1) - day;
  const mon = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + diffToMon + offsetWeeks * 7);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  const dates = Array.from({ length: 7 }, (_, i) => {
    const target = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    return formatDateYmd(target);
  });

  return {
    fullRange: `${formatDateYmd(mon)} ~ ${formatDateYmd(sun)}`,
    shortLabel: `${mon.getMonth() + 1}.${mon.getDate()} ~ ${sun.getMonth() + 1}.${sun.getDate()}`,
    dates,
    daysKo: ['월', '화', '수', '목', '금', '토', '일'],
    monthName: mon.toLocaleDateString('ko-KR', { month: 'long', year: 'numeric' }),
    monTimestamp: mon.getTime(),
    monDateStr: formatDateYmd(mon)
  };
};

export default function Cell({
  t,
  isDarkMode,
  setActiveScreen,
  isSidebarOpen,
  setIsSidebarOpen,
  date,
  currDay = {},
  authUser = {},
  globalCellData = {},
  handleUpdateCell,
  copyCellReport,
  getArr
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

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null);
  const [subView, setSubView] = useState('main');
  const [syncTick, setSyncTick] = useState(0);
  const [bottomToast, setBottomToast] = useState('');

  // 상단 알림 팝업 제거 — 사용자가 직접 버튼(복사/제출 등)을 누른 경우에만 하단에 짧게 표시
  const showActionNotice = useCallback((msg) => {
    setBottomToast(msg);
    setTimeout(() => setBottomToast(''), 2000);
  }, []);

  const safeGetArr = useCallback(
    (arr) => (getArr ? getArr(arr) : Array.isArray(arr) ? arr : []),
    [getArr]
  );

  const userName = authUser?.name || '성도';
  const userRole = authUser?.role || '목원';

  const isSuperAdmin = userName === '정신동' || authUser?.isAdmin;
  const isShepherd = userRole === '목자';
  const isAdminOrSuper = ['관리자', '운영자'].includes(userRole) || isSuperAdmin;
  const canManageNotice = ['부목자', '목자', '관리자', '운영자'].includes(userRole) || isSuperAdmin;
  const canViewSharedReports = ['목자', '관리자', '운영자'].includes(userRole) || isSuperAdmin;

  const [myAssignedCells, setMyAssignedCells] = useState([]);
  const [selectedCellIndex, setSelectedCellIndex] = useState(0);
  const [isCellMappingReady, setIsCellMappingReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) {
      setIsCellMappingReady(true);
      return;
    }
    let isMounted = true;
    const fetchUserCellMapping = async () => {
      try {
        const myDirectCell = userName.endsWith('목장') ? userName : `${userName} 목장`;
        const initialList = [];
        if (isShepherd) initialList.push(myDirectCell);

        const { data: memberRows, error: mErr } = await supabase
          .from('cell_members')
          .select('cell_id')
          .eq('user_name', userName);

        if (mErr || !memberRows || memberRows.length === 0) {
          if (isMounted) {
            const fallback = authUser?.shepherdName || authUser?.group;
            setMyAssignedCells(fallback ? [fallback] : ['목장 미배정']);
          }
          return;
        }

        const cellIds = memberRows.map((r) => r.cell_id).filter(Boolean);
        const { data: cellDataRows } = await supabase.from('cells').select('id, name').in('id', cellIds);
        if (!isMounted) return;
        if (cellDataRows && cellDataRows.length > 0) {
          initialList.push(...cellDataRows.map((c) => c.name).filter(Boolean));
        }

        const uniqueList = Array.from(new Set(initialList.filter(Boolean)));
        setMyAssignedCells(uniqueList.length > 0 ? uniqueList : ['목장 미배정']);
      } catch (_) {
        if (isMounted) setMyAssignedCells(['목장 미배정']);
      } finally {
        if (isMounted) setIsCellMappingReady(true);
      }
    };
    fetchUserCellMapping();
    return () => {
      isMounted = false;
    };
  }, [userName, authUser, isShepherd]);

  const [activeGroup, setActiveGroup] = useState('cell');
  const isLeadershipView = activeGroup === 'leadership' && (isShepherd || isAdminOrSuper || isSuperAdmin);

  const [allShepherdList, setAllShepherdList] = useState([]);
  const [operatorSelectedShepherd, setOperatorSelectedShepherd] = useState('');
  const [isShepherdListReady, setIsShepherdListReady] = useState(!supabase || !isSuperAdmin);

  useEffect(() => {
    if (!supabase || !isSuperAdmin) {
      setIsShepherdListReady(true);
      return;
    }
    let isMounted = true;
    const fetchShepherds = async () => {
      try {
        const { data } = await supabase.from('cells').select('name');
        if (data && isMounted) {
          const names = Array.from(new Set(data.map((d) => d.name).filter(Boolean)));
          setAllShepherdList(names);
          if (!operatorSelectedShepherd && names.length > 0) {
            const savedActive = localStorage.getItem('active_cell_name');
            const preferred =
              (savedActive && names.includes(savedActive) && savedActive) ||
              (authUser?.shepherdName && names.includes(authUser.shepherdName) && authUser.shepherdName) ||
              (authUser?.group && names.includes(authUser.group) && authUser.group) ||
              names[0];
            setOperatorSelectedShepherd(preferred);
          }
        }
      } finally {
        if (isMounted) setIsShepherdListReady(true);
      }
    };
    fetchShepherds();
    return () => {
      isMounted = false;
    };
  }, [isSuperAdmin, operatorSelectedShepherd, authUser?.shepherdName, authUser?.group]);

  useEffect(() => {
    const handleStorageChange = () => setSyncTick((prev) => prev + 1);
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('bible-progress-updated', handleStorageChange);
    window.addEventListener('cell-incoming-updated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('bible-progress-updated', handleStorageChange);
      window.removeEventListener('cell-incoming-updated', handleStorageChange);
    };
  }, []);

  const targetCellName = useMemo(() => {
    if (isLeadershipView) return '리더십 연합';
    if (isSuperAdmin && operatorSelectedShepherd) return operatorSelectedShepherd;
    if (myAssignedCells.length > 0 && myAssignedCells[selectedCellIndex]) {
      return myAssignedCells[selectedCellIndex];
    }
    if (isShepherd) return userName.endsWith('목장') ? userName : `${userName} 목장`;
    return authUser?.shepherdName || authUser?.group || '목장 미배정';
  }, [authUser, isShepherd, isLeadershipView, isSuperAdmin, operatorSelectedShepherd, userName, myAssignedCells, selectedCellIndex]);

  const scopeKey = useMemo(
    () => (isLeadershipView ? 'leadership::리더십 연합' : `cell::${targetCellName}`),
    [isLeadershipView, targetCellName]
  );

  const isUnassignedCell = !isLeadershipView && (!targetCellName || targetCellName === '목장 미배정');

  // ★ 전용 공유 뷰어: 김수연 · 모하나만 정신동의 기도/감사를 추가 열람
  const isSpecialViewer = userName === '김수연' || userName === '모하나';
  const [ownerSharedFeed, setOwnerSharedFeed] = useState({ prayers: [], gratitudes: [] });
  const lastOwnerFeedFetchRef = useRef(0);

  useEffect(() => {
    if (!supabase || !isSpecialViewer) return;
    const now = Date.now();
    // storage 이벤트 연쇄로 인한 중복 조회 방지 (최소 30초 쿨다운)
    if (syncTick > 0 && now - lastOwnerFeedFetchRef.current < 30000) return;
    lastOwnerFeedFetchRef.current = now;
    let alive = true;
    const fetchOwnerShared = async () => {
      try {
        const { data } = await supabase
          .from('cell_groups')
          .select('data')
          .eq('group_name', '__shared_owner_feed__')
          .maybeSingle();
        if (alive && data?.data) {
          setOwnerSharedFeed({
            prayers: Array.isArray(data.data.prayers) ? data.data.prayers : [],
            gratitudes: Array.isArray(data.data.gratitudes) ? data.data.gratitudes : []
          });
        }
      } catch (_) {}
    };
    fetchOwnerShared();
    return () => {
      alive = false;
    };
  }, [isSpecialViewer, syncTick]);

  // 정신동 작성 시 기도·감사를 김수연·모하나 전용 피드에만 미러링 (일반 성도 비공개)
  const mirrorOwnerShare = useCallback(
    async (type, item) => {
      if (!supabase || userName !== '정신동') return;
      try {
        const { data } = await supabase
          .from('cell_groups')
          .select('data')
          .eq('group_name', '__shared_owner_feed__')
          .maybeSingle();
        const prev = data?.data || { prayers: [], gratitudes: [] };
        const next = {
          prayers: type === 'prayer' ? [item, ...(prev.prayers || []).filter((x) => x?.id !== item.id)].slice(0, 40) : prev.prayers || [],
          gratitudes: type === 'gratitude' ? [item, ...(prev.gratitudes || []).filter((x) => x?.id !== item.id)].slice(0, 40) : prev.gratitudes || []
        };
        await supabase.from('cell_groups').upsert([{ group_name: '__shared_owner_feed__', data: next }]);
      } catch (_) {}
    },
    [userName]
  );

  // ★ 안전한 오늘 날짜(YYYY-MM-DD) 보정 (date prop 누락·형식 오류 방어)
  const safeDate = useMemo(() => {
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())) return String(date).trim();
    return formatDateYmd(new Date());
  }, [date]);

  // 주차 계산 (월~일 기준)
  const currentWeek = useMemo(() => getWeekRangeForDate(safeDate, 0), [safeDate]);
  const [weekOffset, setWeekOffset] = useState(0);
  const selectedWeek = useMemo(
    () => (weekOffset === 0 ? currentWeek : getWeekRangeForDate(safeDate, weekOffset)),
    [currentWeek, weekOffset, safeDate]
  );

  // ★ 목장별 Supabase cell_groups 클라우드 양방향 동기화 + 로컬/IDB 백업 상태
  const cloudGroupKey = useMemo(
    () => (isLeadershipView ? '__leadership_union__' : targetCellName),
    [isLeadershipView, targetCellName]
  );
  const [cloudCellData, setCloudCellData] = useState({ submissions: [], groupPrayers: [] });

  useEffect(() => {
    if (isUnassignedCell || !cloudGroupKey) {
      setCloudCellData({ submissions: [], groupPrayers: [] });
      return;
    }
    let alive = true;

    // 1) IndexedDB 백업 즉시 복원
    cellIdbGet('global_cell_data').then((raw) => {
      if (!alive || !raw) return;
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === 'object') {
          setCloudCellData((prev) => ({
            ...prev,
            submissions: [...safeGetArr(prev.submissions), ...safeGetArr(parsed.submissions)],
            groupPrayers: [...safeGetArr(prev.groupPrayers), ...safeGetArr(parsed.groupPrayers)]
          }));
        }
      } catch (_) {}
    });

    // 2) Supabase cell_groups에서 해당 목장 데이터 실시간 로드 & 구독
    if (!supabase) return () => { alive = false; };
    const fetchCloudCell = async () => {
      try {
        const { data } = await supabase
          .from('cell_groups')
          .select('data')
          .eq('group_name', cloudGroupKey)
          .maybeSingle();
        if (!alive || !data?.data) return;
        const payload = data.data || {};
        setCloudCellData((prev) => {
          const mergeById = (cloudArr, prevArr) => {
            const m = new Map();
            [...safeGetArr(prevArr), ...safeGetArr(cloudArr)].forEach((x) => {
              if (x && x.id !== undefined) m.set(String(x.id), x);
            });
            return Array.from(m.values());
          };
          return {
            ...prev,
            submissions: mergeById(payload.submissions, prev?.submissions),
            groupPrayers: mergeById(payload.groupPrayers, prev?.groupPrayers)
          };
        });
        // 공지·중보·감사피드도 클라우드에 더 최신 데이터가 있으면 반영
        if (typeof payload.notice === 'string' && payload.notice && !localStorage.getItem(`cell_notice_v2_${scopeKey}`)) {
          safeLocalSet(`cell_notice_v2_${scopeKey}`, payload.notice);
        }
        if (payload.intercessions && typeof payload.intercessions === 'object') {
          Object.entries(payload.intercessions).forEach(([wk, txt]) => {
            if (txt && !localStorage.getItem(`cell_intercession_v2_${scopeKey}_${wk}`)) {
              safeLocalSet(`cell_intercession_v2_${scopeKey}_${wk}`, decryptField(txt));
            }
          });
        }
        if (Array.isArray(payload.gratitudeFeed) && payload.gratitudeFeed.length > 0) {
          try {
            const curFeed = dedupeFeedItems(JSON.parse(localStorage.getItem(`gratitude_feed_v2_${scopeKey}`) || '[]'));
            const mergedF = dedupeFeedItems([...payload.gratitudeFeed, ...curFeed]);
            if (mergedF.length > curFeed.length) {
              safeLocalSet(`gratitude_feed_v2_${scopeKey}`, JSON.stringify(mergedF));
              setSyncTick((t) => t + 1);
            }
          } catch (_) {}
        }
      } catch (_) {}
    };
    fetchCloudCell();

    const ch = supabase
      .channel(`cell_group_sync_${cloudGroupKey.replace(/[^a-zA-Z0-9가-힣_-]/g, '_')}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'cell_groups', filter: `group_name=eq.${cloudGroupKey}` },
        () => fetchCloudCell()
      )
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(ch);
    };
  }, [isUnassignedCell, cloudGroupKey, scopeKey, safeGetArr]);

  // ★ Supabase cell_groups 안전 업서트 헬퍼 (목장 나눔/기도/감사/공지/중보 클라우드 영구 저장)
  const upsertCloudCellData = useCallback(
    async (mutatorFn) => {
      if (!supabase || isUnassignedCell || !cloudGroupKey) return;
      try {
        const { data: existingRow } = await supabase
          .from('cell_groups')
          .select('data')
          .eq('group_name', cloudGroupKey)
          .maybeSingle();
        const base = existingRow?.data && typeof existingRow.data === 'object' ? existingRow.data : {};
        const nextPayload = mutatorFn(base);
        const { error } = await supabase
          .from('cell_groups')
          .upsert([{ group_name: cloudGroupKey, data: nextPayload }], { onConflict: 'group_name' });
        if (error) {
          // onConflict 컬럼 제약이 없을 경우 update → insert 폴백
          const { data: updRows } = await supabase
            .from('cell_groups')
            .update({ data: nextPayload })
            .eq('group_name', cloudGroupKey)
            .select('group_name');
          if (!updRows || updRows.length === 0) {
            await supabase.from('cell_groups').insert([{ group_name: cloudGroupKey, data: nextPayload }]);
          }
        }
      } catch (_) {}
    },
    [isUnassignedCell, cloudGroupKey]
  );

  useEffect(() => {
    if (!isUnassignedCell && targetCellName && targetCellName !== '리더십 연합') {
      safeLocalSet('active_cell_name', targetCellName);
    }
  }, [isUnassignedCell, targetCellName]);

  // ★ 기도보관함·다이어리 전송 기도제목 수신 (localStorage + 공유 IndexedDB 이중 큐 수신 + 날짜별 정확한 주차 매칭)
  useEffect(() => {
    if (!isCellMappingReady || !isShepherdListReady || isUnassignedCell) return;
    let alive = true;
    const drainIncomingPrayers = async () => {
    try {
      let lsIncoming = [];
      try { lsIncoming = JSON.parse(localStorage.getItem('cell_incoming_prayers') || '[]'); } catch (_) {}
      let idbIncoming = [];
      try {
        const rawIdb = await cellIdbGet('queue_cell_incoming_prayers');
        if (rawIdb) idbIncoming = typeof rawIdb === 'string' ? JSON.parse(rawIdb) : rawIdb;
      } catch (_) {}
      if (!alive) return;

      const combinedMap = new Map();
      [...(Array.isArray(lsIncoming) ? lsIncoming : []), ...(Array.isArray(idbIncoming) ? idbIncoming : [])].forEach((it) => {
        if (it && it.id) combinedMap.set(String(it.id), it);
      });
      const rawIncoming = Array.from(combinedMap.values());
      if (rawIncoming.length === 0) return;

      const importedKey = `cell_imported_prayer_ids_${scopeKey}`;
      const importedIds = new Set(JSON.parse(localStorage.getItem(importedKey) || '[]'));
      const toAdd = [];

      rawIncoming.forEach((item) => {
        if (!item || !item.id || importedIds.has(item.id)) return;
        const plain = decryptField(item.text || '').trim();
        if (!plain) return;
        importedIds.add(item.id);
        const itemDate = item.date || safeDate;
        const itemWeekRange = getWeekRangeForDate(itemDate, 0).fullRange;
        const entry = {
          id: item.id,
          name: item.name || userName,
          text: plain,
          date: itemDate,
          weekRange: itemWeekRange,
          scopeKey,
          author: item.name || userName,
          answered: false
        };
        toAdd.push(entry);
        if (entry.name === '정신동') mirrorOwnerShare('prayer', entry);
      });

      // 처리 완료 즉시 양쪽 큐 비우기 → 재진입 시 절대 재등록되지 않음
      safeLocalSet('cell_incoming_prayers', '[]');
      cellIdbSet('queue_cell_incoming_prayers', '[]').catch(() => {});
      safeLocalSet(importedKey, JSON.stringify(Array.from(importedIds).slice(-200)));

      if (toAdd.length > 0) {
        const localGlobal = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
        const existingPrayers = safeGetArr(localGlobal.groupPrayers);
        const existingIds = new Set(existingPrayers.map((p) => p?.id));
        const existingSigs = new Set(existingPrayers.map((p) => `${p?.name || ''}::${p?.date || ''}::${decryptField(p?.text || '').trim()}`));
        const filteredNew = toAdd.filter((x) => !existingIds.has(x.id) && !existingSigs.has(`${x.name}::${x.date}::${x.text.trim()}`));

        if (filteredNew.length > 0) {
          const mergedPrayers = [...filteredNew, ...existingPrayers];
          safeLocalSet('global_cell_data', JSON.stringify({ ...localGlobal, groupPrayers: mergedPrayers }));
          setCloudCellData((prev) => {
            const prevList = safeGetArr(prev.groupPrayers);
            const prevIds = new Set(prevList.map((p) => p?.id));
            const addList = filteredNew.filter((x) => !prevIds.has(x.id));
            return { ...prev, groupPrayers: [...addList, ...prevList] };
          });
          if (handleUpdateCell) {
            handleUpdateCell((prev) => {
              const prevList = safeGetArr(prev.groupPrayers);
              const prevIds = new Set(prevList.map((p) => p?.id));
              const addList = filteredNew.filter((x) => !prevIds.has(x.id));
              return { ...prev, groupPrayers: [...addList, ...prevList] };
            });
          }
          upsertCloudCellData((base) => {
            const baseList = safeGetArr(base.groupPrayers);
            const baseIds = new Set(baseList.map((p) => p?.id));
            const addList = filteredNew.filter((x) => !baseIds.has(x.id));
            return { ...base, groupPrayers: [...addList, ...baseList].slice(0, 150) };
          });
          setSyncTick((p) => p + 1);
        }
      }
    } catch (_) {}
    };
    drainIncomingPrayers();
    return () => { alive = false; };
  }, [
    isCellMappingReady,
    isShepherdListReady,
    isUnassignedCell,
    scopeKey,
    userName,
    safeDate,
    currentWeek.fullRange,
    syncTick,
    handleUpdateCell,
    safeGetArr,
    mirrorOwnerShare,
    upsertCloudCellData
  ]);

  const [selectedMemberForPrayer, setSelectedMemberForPrayer] = useState('');
  const [adminPrayerInput, setAdminPrayerInput] = useState('');
  useEffect(() => {
    setSelectedMemberForPrayer('');
    setAdminPrayerInput('');
    setSelectedHistoryItem(null);
  }, [scopeKey]);

  const activeNoticeText = useMemo(() => {
    if (isUnassignedCell) return '';
    const scopedNotice = localStorage.getItem(`cell_notice_v2_${scopeKey}`);
    if (scopedNotice !== null) return scopedNotice;
    if (!isLeadershipView) {
      const legacyNotice = localStorage.getItem(`cell_notice_${targetCellName}`);
      if (legacyNotice) return legacyNotice;
    }
    return '';
  }, [isUnassignedCell, scopeKey, isLeadershipView, targetCellName, syncTick]);

  const currentPersonalThanks = useMemo(() => {
    const list = [];
    if (currDay?.thanksText) list.push(currDay.thanksText);
    if (currDay?.thanksDeclarations && Array.isArray(currDay.thanksDeclarations)) {
      list.push(...currDay.thanksDeclarations.filter(Boolean));
    }
    return dedupeLines(list.join('\n'));
  }, [currDay]);

  const draftKey = `cell_draft_v3_${userName}_${scopeKey}_${selectedWeek.fullRange}`;
  const [drafts, setDrafts] = useState({ wordShare: '', thanksShare: '', prayerReq: '', shareToBoard: false });

  // 드래프트 로드 시 기존에 중복 복사되어 있던 감사제목도 자동으로 1줄씩 깔끔하게 정리
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        const cleanedThanks = dedupeLines(parsed.thanksShare || '');
        const next = {
          wordShare: parsed.wordShare || '',
          thanksShare: cleanedThanks,
          prayerReq: parsed.prayerReq || '',
          shareToBoard: Boolean(parsed.shareToBoard)
        };
        setDrafts(next);
        if (cleanedThanks !== (parsed.thanksShare || '')) {
          safeLocalSet(draftKey, JSON.stringify(next));
        }
      } else {
        setDrafts({ wordShare: '', thanksShare: '', prayerReq: '', shareToBoard: false });
      }
    } catch (_) {
      setDrafts({ wordShare: '', thanksShare: '', prayerReq: '', shareToBoard: false });
    }
  }, [draftKey]);

  const handleDraftChange = useCallback(
    (field, val) => {
      setDrafts((prev) => {
        const next = { ...prev, [field]: val };
        safeLocalSet(draftKey, JSON.stringify(next));
        return next;
      });
    },
    [draftKey]
  );

  const autoGrow = useCallback((e) => {
    if (!e || !e.target) return;
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.max(64, el.scrollHeight)}px`;
  }, []);

  const [cellMembers, setCellMembers] = useState([]);
  useEffect(() => {
    if (!supabase) return;
    let isMounted = true;
    const fetchCellMembersRealtime = async () => {
      try {
        if (isLeadershipView) {
          const { data } = await supabase
            .from('app_users')
            .select('name, role, shepherd_name')
            .in('role', ['목자', '관리자', '운영자', '부목자']);
          if (isMounted) setCellMembers(data || []);
          return;
        }

        if (targetCellName === '목장 미배정') {
          if (isMounted) setCellMembers([]);
          return;
        }

        const { data: cellRow } = await supabase.from('cells').select('id, name').eq('name', targetCellName).maybeSingle();
        if (!isMounted) return;

        if (cellRow) {
          const { data: memberRows } = await supabase
            .from('cell_members')
            .select('user_name, assigned_role')
            .eq('cell_id', cellRow.id);
          if (!isMounted) return;

          if (memberRows && memberRows.length > 0) {
            const names = memberRows.map((m) => m.user_name);
            const { data: userRows } = await supabase
              .from('app_users')
              .select('name, role, shepherd_name')
              .in('name', names);
            if (isMounted) setCellMembers(userRows || memberRows.map((m) => ({ name: m.user_name, role: m.assigned_role })));
          } else {
            if (isMounted) setCellMembers([]);
          }
        } else {
          const { data } = await supabase.from('app_users').select('name, role, shepherd_name');
          if (isMounted) {
            setCellMembers((data || []).filter((m) => m.shepherd_name === targetCellName || m.name === targetCellName));
          }
        }
      } catch (_) {}
    };
    fetchCellMembersRealtime();
    return () => {
      isMounted = false;
    };
  }, [targetCellName, isLeadershipView, syncTick]);

  const feedStorageKey = `gratitude_feed_v2_${scopeKey}`;
  const [gratitudeFeed, setGratitudeFeed] = useState([]);
  const [editingFeedId, setEditingFeedId] = useState(null);
  const [editText, setEditText] = useState('');

  useEffect(() => {
    if (isUnassignedCell) {
      setGratitudeFeed([]);
      return;
    }
    let alive = true;
    const loadFeed = async () => {
      let savedFeed = [];
      try { savedFeed = JSON.parse(localStorage.getItem(feedStorageKey) || '[]'); } catch (_) {}
      let idbFeed = [];
      try {
        const rawIdb = await cellIdbGet(feedStorageKey);
        if (rawIdb) idbFeed = typeof rawIdb === 'string' ? JSON.parse(rawIdb) : rawIdb;
      } catch (_) {}
      if (!alive) return;
      const cleaned = dedupeFeedItems([...(Array.isArray(savedFeed) ? savedFeed : []), ...(Array.isArray(idbFeed) ? idbFeed : [])]);
      setGratitudeFeed(cleaned);
      if (cleaned.length > 0 && (!Array.isArray(savedFeed) || cleaned.length !== savedFeed.length)) {
        safeLocalSet(feedStorageKey, JSON.stringify(cleaned));
      }
    };
    loadFeed();
    return () => { alive = false; };
  }, [isUnassignedCell, feedStorageKey, syncTick]);

  // ★ 외부 감사제목 수신: localStorage + 공유 IndexedDB 이중 큐 수신 + 감사피드·제출나눔·드래프트·Supabase 동시 저장
  useEffect(() => {
    if (!isCellMappingReady || !isShepherdListReady || isUnassignedCell) return;
    let alive = true;
    const drainIncomingThanks = async () => {
    try {
      let lsShared = [];
      try { lsShared = JSON.parse(localStorage.getItem('cell_shared_thanks') || '[]'); } catch (_) {}
      let idbShared = [];
      try {
        const rawIdb = await cellIdbGet('queue_cell_shared_thanks');
        if (rawIdb) idbShared = typeof rawIdb === 'string' ? JSON.parse(rawIdb) : rawIdb;
      } catch (_) {}
      if (!alive) return;

      const combinedMap = new Map();
      [...(Array.isArray(lsShared) ? lsShared : []), ...(Array.isArray(idbShared) ? idbShared : [])].forEach((it, idx) => {
        if (!it) return;
        const k = String(it.id || `${it.date || safeDate}_${idx}`);
        combinedMap.set(k, it);
      });
      const rawShared = Array.from(combinedMap.values());
      if (rawShared.length === 0) return;

      const importedIdsKey = `cell_imported_thanks_ids_${scopeKey}`;
      const importedIds = new Set(JSON.parse(localStorage.getItem(importedIdsKey) || '[]'));

      const existingFeed = dedupeFeedItems(JSON.parse(localStorage.getItem(feedStorageKey) || '[]'));
      const existingTextSet = new Set(existingFeed.map((f) => (f.text || '').trim()));
      const newFeedItems = [];
      const newDraftLines = [];

      rawShared.forEach((item) => {
        if (!item) return;
        const itemId = item.id || `${item.date || safeDate}_${item.text || ''}`;
        if (importedIds.has(itemId)) return;
        importedIds.add(itemId);

        const plain = decryptField(item.text || '').trim();
        if (!plain) return;

        const itemDate = item.date || safeDate;
        const itemWeekRange = getWeekRangeForDate(itemDate, 0).fullRange;
        if (!existingTextSet.has(plain)) {
          existingTextSet.add(plain);
          const feedObj = {
            id: `imp_${itemId}`,
            name: item.writer || userName,
            text: plain,
            date: itemDate,
            weekRange: itemWeekRange,
            likes: 0,
            importedFrom: item.source || '외부 전송'
          };
          newFeedItems.push(feedObj);
          if (feedObj.name === '정신동') mirrorOwnerShare('gratitude', feedObj);
        }
        newDraftLines.push(plain);
      });

      // 처리 완료 즉시 양쪽 큐 비우기 + ID 기록 → 창 나갔다 들어와도 절대 재복사 안 됨
      safeLocalSet('cell_shared_thanks', '[]');
      cellIdbSet('queue_cell_shared_thanks', '[]').catch(() => {});
      safeLocalSet(importedIdsKey, JSON.stringify(Array.from(importedIds).slice(-200)));

      if (newFeedItems.length > 0) {
        const mergedFeed = dedupeFeedItems([...newFeedItems, ...existingFeed]);
        safeLocalSet(feedStorageKey, JSON.stringify(mergedFeed));
        setGratitudeFeed(mergedFeed);

        // 메인 화면 [제출된 나눔]에도 감사 기록 자동 병합 (목장 들어갔을 때 바로 보이도록)
        const mergeThanksIntoSubs = (subsArr) => {
          const list = [...safeGetArr(subsArr)];
          newFeedItems.forEach((fi) => {
            const idx = list.findIndex(
              (s) =>
                s &&
                s.name === fi.name &&
                (s.weekRange ? s.weekRange === fi.weekRange : s.date === fi.date) &&
                (s.scopeKey || `cell::${s.shepherdName || ''}`) === scopeKey
            );
            if (idx >= 0) {
              const prevT = decryptField(list[idx].thanksShare || '');
              list[idx] = {
                ...list[idx],
                thanksShare: encryptField(dedupeLines([prevT, fi.text].filter(Boolean).join('\n')))
              };
            } else {
              list.unshift({
                id: Date.now() + Math.floor(Math.random() * 1000),
                name: fi.name,
                shepherdName: targetCellName,
                scopeKey,
                weekRange: fi.weekRange,
                wordShare: encryptField(''),
                thanksShare: encryptField(fi.text),
                prayerReq: encryptField(''),
                date: fi.date
              });
            }
          });
          return list;
        };

        try {
          const lg = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
          safeLocalSet('global_cell_data', JSON.stringify({ ...lg, submissions: mergeThanksIntoSubs(lg.submissions) }));
        } catch (_) {}
        setCloudCellData((prev) => ({ ...prev, submissions: mergeThanksIntoSubs(prev.submissions) }));
        if (handleUpdateCell) {
          handleUpdateCell((prev) => ({ ...prev, submissions: mergeThanksIntoSubs(prev.submissions) }));
        }
        upsertCloudCellData((base) => ({
          ...base,
          submissions: mergeThanksIntoSubs(base.submissions).slice(0, 120),
          gratitudeFeed: dedupeFeedItems([...newFeedItems, ...safeGetArr(base.gratitudeFeed)]).slice(0, 80)
        }));
      }

      if (newDraftLines.length > 0) {
        let storedDraft = {};
        try {
          storedDraft = JSON.parse(localStorage.getItem(draftKey) || '{}') || {};
        } catch (_) {}
        setDrafts((prev) => {
          const baseThanks = prev.thanksShare || storedDraft.thanksShare || '';
          const dedupedThanks = dedupeLines([baseThanks, ...newDraftLines].filter(Boolean).join('\n'));
          const next = { ...storedDraft, ...prev, thanksShare: dedupedThanks };
          safeLocalSet(draftKey, JSON.stringify(next));
          return next;
        });
      }
    } catch (_) {}
    };
    drainIncomingThanks();
    return () => { alive = false; };
  }, [
    isCellMappingReady,
    isShepherdListReady,
    isUnassignedCell,
    scopeKey,
    feedStorageKey,
    draftKey,
    userName,
    safeDate,
    currentWeek.fullRange,
    syncTick,
    targetCellName,
    handleUpdateCell,
    mirrorOwnerShare,
    upsertCloudCellData,
    safeGetArr
  ]);

  const handleLikeFeed = (id) => {
    const updated = gratitudeFeed.map((f) => (f.id === id ? { ...f, likes: (f.likes || 0) + 1 } : f));
    setGratitudeFeed(updated);
    safeLocalSet(feedStorageKey, JSON.stringify(updated));
  };

  const handleDeleteFeed = (id) => {
    if (!window.confirm('이 감사 나눔을 삭제하시겠습니까?')) return;
    const updated = gratitudeFeed.filter((f) => f.id !== id);
    setGratitudeFeed(updated);
    safeLocalSet(feedStorageKey, JSON.stringify(updated));
  };

  const handleUpdateFeedText = (id) => {
    if (!editText.trim()) return showActionNotice('내용을 입력해주세요.');
    const updated = gratitudeFeed.map((f) => (f.id === id ? { ...f, text: editText.trim() } : f));
    setGratitudeFeed(updated);
    safeLocalSet(feedStorageKey, JSON.stringify(updated));
    setEditingFeedId(null);
    setEditText('');
    showActionNotice('감사 나눔이 수정되었습니다.');
  };

  const mergedCellData = useMemo(() => {
    let localGlobal = {};
    try {
      localGlobal = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
    } catch (_) {}

    const propSubs = safeGetArr(globalCellData?.submissions);
    const localSubs = safeGetArr(localGlobal?.submissions);
    const cloudSubs = safeGetArr(cloudCellData?.submissions);
    const subMap = new Map();
    [...cloudSubs, ...propSubs, ...localSubs].forEach((s) => {
      if (s && s.id) subMap.set(String(s.id), s);
    });

    const propPrayers = safeGetArr(globalCellData?.groupPrayers);
    const localPrayers = safeGetArr(localGlobal?.groupPrayers);
    const cloudPrayers = safeGetArr(cloudCellData?.groupPrayers);
    const prayerMap = new Map();
    const seenPrayerSig = new Set();
    [...cloudPrayers, ...propPrayers, ...localPrayers].forEach((p) => {
      if (!p) return;
      const plainTxt = decryptField(p.text || '').trim();
      const pDate = p.date || safeDate;
      const sig = `${p.name || ''}::${pDate}::${plainTxt}`;
      if (plainTxt && seenPrayerSig.has(sig)) return;
      if (plainTxt) seenPrayerSig.add(sig);
      const pid = String(p.id || sig);
      prayerMap.set(pid, {
        ...p,
        id: p.id || pid,
        text: plainTxt,
        date: pDate,
        weekRange: p.weekRange || getWeekRangeForDate(pDate, 0).fullRange,
        scopeKey: p.scopeKey || (p.shepherdName ? `cell::${p.shepherdName}` : '')
      });
    });

    return {
      ...(globalCellData || {}),
      submissions: Array.from(subMap.values()).sort((a, b) => Number(b.id || 0) - Number(a.id || 0)),
      groupPrayers: Array.from(prayerMap.values())
    };
  }, [globalCellData, cloudCellData, safeDate, currentWeek.fullRange, syncTick, safeGetArr]);

  const historyStorageKey = `cell_history_v2_${scopeKey}`;
  const [shepherdHistories, setShepherdHistories] = useState([]);

  useEffect(() => {
    if (isUnassignedCell) {
      setShepherdHistories([]);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
      setShepherdHistories(Array.isArray(saved) ? saved : []);
    } catch (_) {
      setShepherdHistories([]);
    }
  }, [isUnassignedCell, historyStorageKey, syncTick]);

  useEffect(() => {
    if (isUnassignedCell) return;
    const lastWeekKey = `cell_last_active_week_${scopeKey}`;
    const prevWeekRange = localStorage.getItem(lastWeekKey);

    if (prevWeekRange && prevWeekRange !== currentWeek.fullRange) {
      try {
        const existingHist = JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
        const alreadyArchived = existingHist.some((h) => h.weekRange === prevWeekRange);

        if (!alreadyArchived) {
          const prevIntercession = localStorage.getItem(`cell_intercession_v2_${scopeKey}_${prevWeekRange}`) || '';
          const prevPrayers = mergedCellData.groupPrayers.filter(
            (p) => p.weekRange === prevWeekRange && p.scopeKey === scopeKey
          );
          const prevSubs = mergedCellData.submissions.filter((s) => {
            if (s.scopeKey && s.scopeKey !== scopeKey) return false;
            return s.date && s.date >= prevWeekRange.slice(0, 10) && s.date <= prevWeekRange.slice(-10);
          });

          if (prevIntercession.trim() || prevPrayers.length > 0 || prevSubs.length > 0) {
            const autoEntry = {
              id: `auto_rep_${Date.now()}`,
              scopeKey,
              isLeadership: isLeadershipView,
              cell_name: targetCellName,
              shepherd_name: targetCellName,
              weekRange: prevWeekRange,
              notice: activeNoticeText,
              intercession: encryptField(prevIntercession),
              submissions: prevSubs,
              groupPrayers: prevPrayers,
              autoArchived: true,
              created_at: new Date().toISOString()
            };
            const nextHist = [autoEntry, ...existingHist];
            safeLocalSet(historyStorageKey, JSON.stringify(nextHist));
            setShepherdHistories(nextHist);
          }
        }
      } catch (_) {}
    }

    safeLocalSet(lastWeekKey, currentWeek.fullRange);
  }, [isUnassignedCell, scopeKey, currentWeek.fullRange, historyStorageKey, isLeadershipView, targetCellName, activeNoticeText, mergedCellData]);

  const currentWeekSubmittedReport = useMemo(
    () => shepherdHistories.find((h) => h.weekRange === selectedWeek.fullRange) || null,
    [shepherdHistories, selectedWeek.fullRange]
  );

  const selectedWeekSubmissions = useMemo(() => {
    if (isUnassignedCell) return [];
    const weekSet = new Set(selectedWeek.dates);
    return mergedCellData.submissions.filter((s) => {
      if (!s) return false;
      const inWeek = s.weekRange ? s.weekRange === selectedWeek.fullRange : Boolean(s.date && weekSet.has(s.date));
      if (!inWeek) return false;
      if (s.scopeKey) return s.scopeKey === scopeKey;
      if (isLeadershipView) return s.shepherdName === '리더십 연합';
      return s.shepherdName === targetCellName;
    });
  }, [isUnassignedCell, mergedCellData.submissions, selectedWeek.dates, selectedWeek.fullRange, scopeKey, isLeadershipView, targetCellName]);

  // ★ 선택된 주차의 감사 피드 (같은 목장 + 김수연/모하나 전용 병합 + 중복 제거)
  const selectedWeekGratitudeFeed = useMemo(() => {
    if (isUnassignedCell && !isSpecialViewer) return [];
    const weekSet = new Set(selectedWeek.dates);
    const baseFeed = isUnassignedCell
      ? []
      : gratitudeFeed.filter((f) => f && (f.weekRange ? f.weekRange === selectedWeek.fullRange : !f.date || weekSet.has(f.date)));

    if (!isSpecialViewer) return dedupeFeedItems(baseFeed);

    const sharedGrats = (ownerSharedFeed.gratitudes || []).filter((f) =>
      f && (f.weekRange ? f.weekRange === selectedWeek.fullRange : !f.date || weekSet.has(f.date))
    );
    return dedupeFeedItems([...sharedGrats, ...baseFeed]);
  }, [isUnassignedCell, isSpecialViewer, gratitudeFeed, ownerSharedFeed.gratitudes, selectedWeek.dates, selectedWeek.fullRange]);

  const activeWeekIntercession = useMemo(() => {
    if (isUnassignedCell) return '';
    const weekRange = selectedWeek.fullRange;
    const saved = localStorage.getItem(`cell_intercession_v2_${scopeKey}_${weekRange}`);
    if (saved !== null) return saved;
    if (currentWeekSubmittedReport?.intercession) return decryptField(currentWeekSubmittedReport.intercession);
    return '';
  }, [isUnassignedCell, scopeKey, selectedWeek.fullRange, currentWeekSubmittedReport, syncTick]);

  const handleUpdateIntercessionText = (text) => {
    safeLocalSet(`cell_intercession_v2_${scopeKey}_${selectedWeek.fullRange}`, text);
    setSyncTick((p) => p + 1);
    upsertCloudCellData((base) => ({
      ...base,
      intercessions: { ...(base.intercessions || {}), [selectedWeek.fullRange]: encryptField(text) }
    }));
  };

  // ★ 선택된 주차의 목원 기도제목 (소속 목장 철저 격리 + 김수연/모하나 전용 공유 피드 병합)
  const selectedWeekPrayers = useMemo(() => {
    if (isUnassignedCell && !isSpecialViewer) return [];
    const weekSet = new Set(selectedWeek.dates);
    const cellMemberNameSet = new Set(cellMembers.map((m) => m.name));
    let filtered = isUnassignedCell
      ? []
      : mergedCellData.groupPrayers.filter((p) => {
          if (!p) return false;
          const inWeek = p.weekRange ? p.weekRange === selectedWeek.fullRange : p.date && weekSet.has(p.date);
          if (!inWeek) return false;
          if (p.scopeKey) return p.scopeKey === scopeKey;
          if (isLeadershipView) return false;
          return p.name === userName || cellMemberNameSet.has(p.name);
        });

    if (filtered.length === 0 && currentWeekSubmittedReport && safeGetArr(currentWeekSubmittedReport.groupPrayers).length > 0) {
      filtered = safeGetArr(currentWeekSubmittedReport.groupPrayers).map((gp) => ({ ...gp, text: decryptField(gp.text || '') }));
    }

    if (isSpecialViewer && (ownerSharedFeed.prayers || []).length > 0) {
      const sharedPr = ownerSharedFeed.prayers
        .filter((p) => p && (p.weekRange ? p.weekRange === selectedWeek.fullRange : p.date && weekSet.has(p.date)))
        .map((p) => ({ ...p, text: decryptField(p.text || '') }));
      const pMap = new Map();
      [...sharedPr, ...filtered].forEach((p) => {
        if (p && p.id) pMap.set(p.id, p);
      });
      return Array.from(pMap.values());
    }

    return filtered;
  }, [
    isUnassignedCell,
    isSpecialViewer,
    ownerSharedFeed.prayers,
    cellMembers,
    userName,
    mergedCellData.groupPrayers,
    selectedWeek.dates,
    selectedWeek.fullRange,
    scopeKey,
    isLeadershipView,
    currentWeekSubmittedReport,
    safeGetArr
  ]);

  const syncGlobalPrayersEverywhere = useCallback(
    (updaterFn) => {
      let computedNext = [];
      try {
        const localGlobal = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
        const basePrayers = safeGetArr(localGlobal.groupPrayers).length > 0
          ? safeGetArr(localGlobal.groupPrayers)
          : safeGetArr(cloudCellData.groupPrayers);
        computedNext = updaterFn(basePrayers);
        safeLocalSet('global_cell_data', JSON.stringify({ ...localGlobal, groupPrayers: computedNext }));
      } catch (_) {}
      setCloudCellData((prev) => ({ ...prev, groupPrayers: updaterFn(safeGetArr(prev.groupPrayers)) }));
      if (handleUpdateCell) {
        handleUpdateCell((prev) => ({
          ...prev,
          groupPrayers: updaterFn(safeGetArr(prev.groupPrayers))
        }));
      }
      upsertCloudCellData((base) => ({
        ...base,
        groupPrayers: updaterFn(safeGetArr(base.groupPrayers))
      }));
      setSyncTick((p) => p + 1);
    },
    [handleUpdateCell, safeGetArr, cloudCellData.groupPrayers, upsertCloudCellData]
  );

  const handleResetCurrentWeekBoard = () => {
    if (!window.confirm(`${selectedWeek.shortLabel} 주차의 대표 중보기도와 목원 기도제목을 빈칸으로 초기화하시겠습니까?`)) return;
    safeLocalSet(`cell_intercession_v2_${scopeKey}_${selectedWeek.fullRange}`, '');
    syncGlobalPrayersEverywhere((list) =>
      list.filter((p) => !(p.weekRange === selectedWeek.fullRange && (p.scopeKey || `cell::${targetCellName}`) === scopeKey))
    );
    showActionNotice('이번 주 기도 나눔 보드가 초기화되었습니다.');
  };

  const handleImportPreviousWeekIntercession = () => {
    const prev = getWeekRangeForDate(new Date(selectedWeek.monTimestamp - 7 * 86400000), 0);
    const prevSaved = localStorage.getItem(`cell_intercession_v2_${scopeKey}_${prev.fullRange}`);
    const hist = shepherdHistories.find((h) => h.weekRange === prev.fullRange);
    const prevText = prevSaved || (hist ? decryptField(hist.intercession || '') : '');
    if (!prevText || !prevText.trim()) return showActionNotice('불러올 지난주 중보기도 내용이 없습니다.');
    handleUpdateIntercessionText(prevText);
    showActionNotice('지난주 중보기도 내용을 불러왔습니다.');
  };

  const handleAddMemberPrayerByShepherd = () => {
    const targetMember = selectedMemberForPrayer || cellMembers[0]?.name || userName;
    if (!adminPrayerInput.trim()) return showActionNotice('기도제목 내용을 입력해주세요.');

    const newPrayerEntry = {
      id: `gp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: targetMember,
      text: adminPrayerInput.trim(),
      date: selectedWeek.monDateStr,
      weekRange: selectedWeek.fullRange,
      scopeKey,
      author: userName,
      answered: false
    };

    syncGlobalPrayersEverywhere((list) => [newPrayerEntry, ...list]);
    if (targetMember === '정신동') mirrorOwnerShare('prayer', newPrayerEntry);
    setAdminPrayerInput('');
    showActionNotice(`${targetMember} 님의 기도제목이 추가되었습니다.`);
  };

  const handleTogglePrayerAnswered = (prayerId) => {
    syncGlobalPrayersEverywhere((list) =>
      list.map((p) => (p.id === prayerId ? { ...p, answered: !p.answered } : p))
    );
  };

  const handleImportPreviousWeekPrayers = () => {
    const prev = getWeekRangeForDate(new Date(selectedWeek.monTimestamp - 7 * 86400000), 0);
    const hist = shepherdHistories.find((h) => h.weekRange === prev.fullRange);
    const prevList =
      hist?.groupPrayers ||
      mergedCellData.groupPrayers.filter((p) => p.weekRange === prev.fullRange && (p.scopeKey || `cell::${targetCellName}`) === scopeKey);

    if (!prevList || prevList.length === 0) return showActionNotice('불러올 지난주 기도제목이 없습니다.');

    const carried = prevList.map((p) => ({
      ...p,
      id: `gp_carry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: decryptField(p.text || ''),
      date: selectedWeek.monDateStr,
      weekRange: selectedWeek.fullRange,
      scopeKey,
      answered: false
    }));

    syncGlobalPrayersEverywhere((list) => [...carried, ...list]);
    showActionNotice(`지난주 기도제목 ${carried.length}건을 불러왔습니다.`);
  };

  const handleDeleteMemberPrayer = (prayerId) => {
    if (!window.confirm('이 기도제목을 삭제하시겠습니까?')) return;
    syncGlobalPrayersEverywhere((list) => list.filter((p) => p.id !== prayerId));
  };

  const groupedPrayers = useMemo(() => {
    const map = new Map();
    selectedWeekPrayers.forEach((item) => {
      if (!item || !item.name) return;
      const key = item.name.trim();
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return Array.from(map.entries());
  }, [selectedWeekPrayers]);

  const [dbAttendance, setDbAttendance] = useState([]);

  useEffect(() => {
    if (!supabase || !currentWeek?.dates) return;
    const fetchAttendance = async () => {
      const { data } = await supabase.from('attendance_records').select('*').in('date', currentWeek.dates);
      if (data) setDbAttendance(data);
    };
    fetchAttendance();

    const channel = supabase
      .channel('cell_attendance_realtime_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_records' }, () => fetchAttendance())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [currentWeek.dates]);

  const masterDays = useMemo(() => {
    let md = {};
    try {
      ['qt_daily', 'days_data', 'bible_progress', 'mcheyne_daily', 'daily_routine'].forEach((k) => {
        const r = localStorage.getItem(k);
        if (r) md = { ...md, ...JSON.parse(r) };
      });
    } catch (_) {}
    if (date && currDay) md[date] = { ...(md[date] || {}), ...currDay };
    return md;
  }, [date, currDay, syncTick]);

  const calculateUserStats = (uName) => {
    let qt = 0;
    let weeklyBiChaps = 0;
    let totalBiChaps = 0;
    let th = 0;

    if (uName === userName) {
      const readSet = new Set();
      try {
        const raw = localStorage.getItem('read_verses');
        if (raw) {
          const parsed = JSON.parse(raw);
          Object.keys(parsed || {}).forEach((k) => {
            if (parsed[k]) {
              const parts = k.split('-');
              if (parts.length >= 2) readSet.add(`${parts[0]}-${parts[1]}`);
            }
          });
        }
      } catch (_) {}
      totalBiChaps = readSet.size;
    }

    currentWeek.dates.forEach((dStr) => {
      const isMe = uName === userName;
      const dayD = isMe ? masterDays[dStr] || {} : {};
      const chk = dayD.checks || {};

      const dbHasQt = dbAttendance.some((a) => a.user_name === uName && a.date === dStr && (a.type === 'QT' || a.type === '큐티') && a.status === '출석');
      if (chk['QTin'] || chk['QT'] || dayD.qtTitle || dbHasQt) qt++;

      if (isMe) {
        let dailyChaps = 0;
        const storedChaps = localStorage.getItem(`chap_count_${dStr}`);
        if (storedChaps) {
          const val = parseInt(storedChaps, 10);
          if (!isNaN(val) && val > 0 && val < 50) dailyChaps = val;
        }
        if (dailyChaps === 0) {
          if (chk['성경읽기'] || chk['맥체인']) dailyChaps = 4;
          else if (chk['통독365'] || chk['성경통독']) dailyChaps = 1;
        }
        weeklyBiChaps += dailyChaps;
      } else {
        const dbHasBi = dbAttendance.some((a) => a.user_name === uName && a.date === dStr && (a.type === '맥체인' || a.type === '성경') && a.status === '출석');
        if (dbHasBi) weeklyBiChaps += 4;
      }

      const dbHasTh = dbAttendance.some((a) => a.user_name === uName && a.date === dStr && (a.type === '감사' || a.type === '목장') && a.status === '출석');
      if (chk['감사'] || dayD.thanksText || dayD.thanksShare || dbHasTh) th++;
    });

    totalBiChaps = Math.max(totalBiChaps, weeklyBiChaps);
    return { qt, bi: `${totalBiChaps} / ${weeklyBiChaps}`, th, weeklyBiChaps };
  };

  const myStats = calculateUserStats(userName);

  const handleAutoRollupWeeklyReport = () => {
    if (isUnassignedCell) return showActionNotice('목장 배정 후 이용할 수 있습니다.');
    const subs = selectedWeekSubmissions;
    const feeds = selectedWeekGratitudeFeed.slice(0, 6);
    if (subs.length === 0 && feeds.length === 0 && selectedWeekPrayers.length === 0) {
      return showActionNotice('취합할 이번 주 나눔이나 감사·기도가 아직 없습니다.');
    }

    let rollup = `[${targetCellName} 주간 결산 브리핑 - ${selectedWeek.shortLabel}]\n\n`;
    rollup += `참여: ${subs.map((s) => s.name).join(', ') || '진행중'}\n\n`;
    if (subs.length > 0) {
      rollup += `[말씀 묵상 및 나눔]\n`;
      subs.forEach((s, idx) => {
        if (s.wordShare) rollup += `${idx + 1}. ${s.name}: ${decryptField(s.wordShare)}\n`;
      });
      rollup += `\n`;
    }
    if (selectedWeekPrayers.length > 0) {
      rollup += `[집중 중보기도]\n`;
      selectedWeekPrayers.slice(0, 10).forEach((p, idx) => {
        rollup += `${idx + 1}. [${p.name}] ${p.answered ? '(응답) ' : ''}${p.text}\n`;
      });
    }
    handleUpdateIntercessionText(rollup.trim());
    showActionNotice('주간 나눔이 대표 중보 브리핑으로 취합되었습니다.');
  };

  const handlePostDirectGratitude = () => {
    if (isUnassignedCell) return showActionNotice('목장 배정 후 감사 피드를 이용할 수 있습니다.');
    const textToPost = dedupeLines(drafts.thanksShare || currentPersonalThanks);
    if (!textToPost || !textToPost.trim()) return showActionNotice('작성된 감사 내용이 없습니다.');
    const subDate = selectedWeek.dates.includes(safeDate) ? safeDate : selectedWeek.monDateStr;
    const newFeedItem = {
      id: Date.now(),
      name: userName,
      text: textToPost.trim(),
      date: subDate,
      weekRange: selectedWeek.fullRange,
      likes: 0
    };
    const existingFeed = dedupeFeedItems(JSON.parse(localStorage.getItem(feedStorageKey) || '[]'));
    const nextFeed = dedupeFeedItems([newFeedItem, ...existingFeed]);
    safeLocalSet(feedStorageKey, JSON.stringify(nextFeed));
    setGratitudeFeed(nextFeed);
    upsertCloudCellData((base) => ({
      ...base,
      gratitudeFeed: dedupeFeedItems([newFeedItem, ...safeGetArr(base.gratitudeFeed)]).slice(0, 80)
    }));
    mirrorOwnerShare('gratitude', newFeedItem);
    showActionNotice(`${targetCellName} 감사 피드로 전송되었습니다.`);
  };

  const handleMemberSubmitSharing = async () => {
    if (isUnassignedCell) return showActionNotice('목장 배정 후 나눔지를 제출할 수 있습니다.');
    const wordVal = String(drafts.wordShare || '').trim();
    const cleanedThanks = dedupeLines(drafts.thanksShare || '');
    const prayerVal = String(drafts.prayerReq || '').trim();
    if (!prayerVal && !wordVal && !cleanedThanks) {
      return showActionNotice('나눔 내용을 한 항목 이상 작성해주세요.');
    }

    const subDate = selectedWeek.dates.includes(safeDate) ? safeDate : selectedWeek.monDateStr;
    const nowId = Date.now();
    const submission = {
      id: nowId,
      name: userName,
      shepherdName: targetCellName,
      scopeKey,
      weekRange: selectedWeek.fullRange,
      wordShare: encryptField(wordVal),
      thanksShare: encryptField(cleanedThanks),
      prayerReq: encryptField(prayerVal),
      date: subDate
    };

    const prayerEntry = prayerVal
      ? {
          id: `gp_sub_${nowId}`,
          name: userName,
          text: prayerVal,
          date: subDate,
          weekRange: selectedWeek.fullRange,
          scopeKey,
          author: userName,
          answered: false
        }
      : null;

    const dedupeSub = (arr) => [
      submission,
      ...safeGetArr(arr).filter(
        (s) =>
          !(
            s?.name === userName &&
            (s?.weekRange ? s.weekRange === selectedWeek.fullRange : s?.date === subDate) &&
            (s?.scopeKey || `cell::${s?.shepherdName || ''}`) === scopeKey
          )
      )
    ];

    // 1) localStorage('global_cell_data') + IndexedDB 원자적 동시 저장 (기존 덮어쓰기/증발 버그 완전 해결!)
    try {
      const localGlobal = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
      const nextSubs = dedupeSub(localGlobal.submissions);
      const nextPrayers = prayerEntry ? [prayerEntry, ...safeGetArr(localGlobal.groupPrayers)] : safeGetArr(localGlobal.groupPrayers);
      safeLocalSet('global_cell_data', JSON.stringify({ ...localGlobal, submissions: nextSubs, groupPrayers: nextPrayers }));
    } catch (_) {}

    // 2) 컴포넌트 상태 즉시 반영 (새로고침 없이 바로 라이브 나눔 캔버스에 표시)
    setCloudCellData((prev) => ({
      ...prev,
      submissions: dedupeSub(prev.submissions),
      groupPrayers: prayerEntry ? [prayerEntry, ...safeGetArr(prev.groupPrayers)] : safeGetArr(prev.groupPrayers)
    }));

    // 3) 상위 App.js 상태 동기화
    if (handleUpdateCell) {
      handleUpdateCell((p) => ({
        ...p,
        submissions: dedupeSub(p.submissions),
        groupPrayers: prayerEntry ? [prayerEntry, ...safeGetArr(p.groupPrayers)] : safeGetArr(p.groupPrayers)
      }));
    }

    // 4) Supabase cell_groups 클라우드 영구 저장 (다른 기기·목자님 폰 실시간 동기화!)
    await upsertCloudCellData((base) => ({
      ...base,
      submissions: dedupeSub(base.submissions).slice(0, 120),
      groupPrayers: prayerEntry ? [prayerEntry, ...safeGetArr(base.groupPrayers)].slice(0, 150) : safeGetArr(base.groupPrayers)
    }));

    if (prayerEntry) {
      mirrorOwnerShare('prayer', prayerEntry);
    }

    if (supabase && drafts.shareToBoard) {
      try {
        const postBody = `[${userName} 성도의 ${targetCellName} 나눔]\n\n말씀: ${wordVal}\n감사: ${cleanedThanks}\n기도: ${prayerVal}`;
        await supabase.from('test_board').insert([{ author: userName, content: encryptField(postBody), created_at: new Date().toISOString() }]);
      } catch (_) {}
    }

    window.dispatchEvent(new Event('storage'));
    setSyncTick((p) => p + 1);
    showActionNotice(`${targetCellName}에 나눔지가 안전하게 저장·제출되었습니다.`);
  };

  const handleShepherdSubmitFinalReport = async () => {
    if (isUnassignedCell) return showActionNotice('목장 배정 후 보고서를 제출할 수 있습니다.');
    const subs = selectedWeekSubmissions;
    const gPrayers = selectedWeekPrayers;

    let combinedPrayers = '';
    if (activeWeekIntercession && activeWeekIntercession.trim()) {
      combinedPrayers += `[${isLeadershipView ? '리더십' : '목장'} 대표 중보기도]\n${activeWeekIntercession.trim()}\n\n`;
    }
    if (groupedPrayers.length > 0) {
      combinedPrayers += `[${isLeadershipView ? '리더' : '목원'}별 기도제목]\n`;
      groupedPrayers.forEach(([mName, prayers]) => {
        combinedPrayers += `- ${mName} (${prayers.length}개)\n`;
        prayers.forEach((p, idx) => {
          combinedPrayers += `  ${idx + 1}. ${p.answered ? '[응답] ' : ''}${p.text}\n`;
        });
      });
    }

    const finalPrayerRequests = combinedPrayers.trim() || '등록된 기도제목이 없습니다.';

    const reportEntry = {
      id: `rep_${Date.now()}`,
      scopeKey,
      isLeadership: isLeadershipView,
      cell_name: targetCellName,
      shepherd_name: targetCellName,
      weekRange: selectedWeek.fullRange,
      notice: activeNoticeText,
      intercession: encryptField(activeWeekIntercession || ''),
      prayer_requests: encryptField(finalPrayerRequests),
      submissions: subs,
      groupPrayers: gPrayers,
      created_at: new Date().toISOString()
    };

    try {
      const existingHistory = JSON.parse(localStorage.getItem(historyStorageKey) || '[]');
      const updatedHistory = [reportEntry, ...existingHistory.filter((h) => h.weekRange !== selectedWeek.fullRange)];
      safeLocalSet(historyStorageKey, JSON.stringify(updatedHistory));
      setShepherdHistories(updatedHistory);
    } catch (_) {}

    if (supabase) {
      try {
        await supabase.from('cell_reports').insert([
          {
            cell_name: isLeadershipView ? '[리더십] 리더십 연합' : targetCellName,
            author_name: userName,
            word_sharing: encryptField(`[${selectedWeek.fullRange}] ${targetCellName} 주간 보고서`),
            thanks_sharing: encryptField(JSON.stringify(subs)),
            prayer_requests: encryptField(finalPrayerRequests),
            created_at: new Date().toISOString()
          }
        ]);
      } catch (_) {}
    }

    setSyncTick((p) => p + 1);
    showActionNotice(`${selectedWeek.shortLabel} 주간 보고서가 이력에 저장되었습니다.`);
  };

  const handleCopyHistoryReport = (hist) => {
    if (!hist) return;
    let txt = `[${hist.cell_name || targetCellName} 모임지 · ${hist.weekRange}]\n\n`;
    if (hist.notice) txt += `[공지]\n${hist.notice}\n\n`;
    if (hist.intercession) txt += `[대표 중보기도]\n${decryptField(hist.intercession)}\n\n`;
    const gList = safeGetArr(hist.groupPrayers);
    if (gList.length > 0) {
      txt += `[식구 기도제목 (${gList.length}건)]\n`;
      gList.forEach((gp, i) => {
        txt += `${i + 1}. ${gp.name}: ${decryptField(gp.text || '')}\n`;
      });
      txt += '\n';
    }
    const sList = safeGetArr(hist.submissions);
    if (sList.length > 0) {
      txt += `[제출된 나눔 (${sList.length}건)]\n`;
      sList.forEach((s) => {
        txt += `- ${s.name}: ${decryptField(s.wordShare || '')} / ${decryptField(s.thanksShare || '')}\n`;
      });
    }
    navigator.clipboard?.writeText?.(txt);
    showActionNotice('모임지 이력이 클립보드에 복사되었습니다.');
  };

  const handlePullLast7Days = () => {
    let pulledWord = '';
    let pulledThanks = '';
    let pulledPrayer = '';
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dStr = formatDateYmd(d);
      const dayRec = masterDays[dStr] || {};
      if (!pulledWord && (dayRec.qtGraceLine || dayRec.qtMeditation || dayRec.sermonNotes)) {
        pulledWord = dayRec.qtGraceLine || dayRec.qtMeditation || dayRec.sermonNotes;
      }
      if (dayRec.thanksText && !pulledThanks.includes(dayRec.thanksText)) {
        pulledThanks += (pulledThanks ? '\n' : '') + dayRec.thanksText;
      }
      try {
        const diaryPage = JSON.parse(localStorage.getItem(`thanks_book_page_${dStr}`) || 'null');
        const diaryLines = (diaryPage?.thanksItems || []).map((x) => (x?.text || '').trim()).filter(Boolean).join('\n');
        if (diaryLines && !pulledThanks.includes(diaryLines)) {
          pulledThanks += (pulledThanks ? '\n' : '') + diaryLines;
        }
      } catch (_) {}
      if (!pulledPrayer && dayRec.prayerReq) pulledPrayer = dayRec.prayerReq;
      if (!pulledPrayer && Array.isArray(dayRec.diaryPrayers) && dayRec.diaryPrayers.length > 0) {
        pulledPrayer = dayRec.diaryPrayers.map((p) => (typeof p === 'string' ? p : p?.text || '')).filter(Boolean).join('\n');
      }
    }

    handleDraftChange('wordShare', pulledWord || drafts.wordShare || '말씀을 통해 주님의 은혜를 구했습니다.');
    handleDraftChange('thanksShare', dedupeLines(pulledThanks || drafts.thanksShare || currentPersonalThanks || '한 주간 지켜주신 하나님께 감사드립니다.'));
    handleDraftChange('prayerReq', pulledPrayer || drafts.prayerReq || '공동체가 말씀대로 살아내기를 기도합니다.');
    showActionNotice('최근 7일간의 묵상과 감사가 채워졌습니다.');
  };

  const MENU_LIST = useMemo(() => {
    const list = [
      { id: 'main', label: isLeadershipView ? '리더십 나눔' : '메인 나눔' },
      { id: 'checklist', label: '주간 출결', needAuth: true },
      { id: 'gratitude', label: `감사 피드 (${selectedWeekGratitudeFeed.length})` },
      { id: 'shepherdRoom', label: '묵상실', needReport: true }
    ];
    return list.filter((item) => {
      if (item.needAuth && !canManageNotice) return false;
      if (item.needReport && !canViewSharedReports) return false;
      return true;
    });
  }, [canManageNotice, canViewSharedReports, isLeadershipView, selectedWeekGratitudeFeed.length]);

  const pageBg = isDark ? 'bg-[#0F1115]' : 'bg-[#F5F6F8]';
  const surfaceBg = isDark ? 'bg-[#171A21]' : 'bg-white';
  const subBg = isDark ? 'bg-[#20242E]' : 'bg-[#F1F3F6]';
  const borderClass = isDark ? 'border-[#262B36]' : 'border-[#E5E8EC]';
  const textMain = isDark ? 'text-[#F8FAFC]' : 'text-[#191F28]';
  const textSub = isDark ? 'text-[#94A3B8]' : 'text-[#64748B]';
  const inputClass = isDark
    ? 'bg-[#20242E] border-[#262B36] text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#2563EB]'
    : 'bg-[#F8F9FA] border-[#E5E8EC] text-[#191F28] placeholder:text-[#94A3B8] focus:border-[#2563EB]';

  const accentText = isLeadershipView ? 'text-[#7C3AED]' : 'text-[#2563EB]';
  const accentBg = isLeadershipView ? 'bg-[#7C3AED]' : 'bg-[#2563EB]';
  const accentSoftBg = isLeadershipView ? 'bg-[#7C3AED]/12 text-[#7C3AED]' : 'bg-[#2563EB]/10 text-[#2563EB]';

  return (
    <div
      style={{ colorScheme: isDark ? 'dark' : 'light' }}
      className={`cell-root flex flex-col h-[100dvh] w-full relative font-sans overflow-hidden select-none ${pageBg} ${textMain}`}
    >
      <style>{`
        .cell-root input,
        .cell-root textarea,
        .cell-root select {
          color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          -webkit-text-fill-color: ${isDark ? '#F8FAFC' : '#191F28'} !important;
          caret-color: #2563EB;
        }
        .cell-root input::placeholder,
        .cell-root textarea::placeholder {
          color: ${isDark ? '#94A3B8' : '#64748B'} !important;
          -webkit-text-fill-color: ${isDark ? '#94A3B8' : '#64748B'} !important;
        }
      `}</style>

      {/* 수동 버튼 클릭 시에만 하단에 짧게 표시 (상단 팝업 완전 제거) */}
      {bottomToast && (
        <div className="fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[150] bg-[#191F28]/95 text-white text-[12px] font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 whitespace-nowrap pointer-events-none">
          <Check className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{bottomToast}</span>
        </div>
      )}

      {/* 1. 상단 고정 헤더 & 목장/리더십 분리 스위처 */}
      <header className={`shrink-0 px-3 sm:px-5 pt-2 pb-2 border-b ${borderClass} ${surfaceBg} z-30 space-y-2`}>
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => (subView === 'main' ? setActiveScreen('home') : setSubView('main'))}
              className={`p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer ${textMain}`}
              aria-label="뒤로 가기"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <ChurchSketchIcon name="community" className="w-5 h-5 shrink-0 hidden sm:block" isDarkMode={isDark} />

            <div className={`flex items-center p-0.5 rounded-lg ${subBg} border ${borderClass} overflow-x-auto hide-scrollbar min-w-0`}>
              {myAssignedCells.length > 0 ? (
                myAssignedCells.map((cName, idx) => {
                  const active = activeGroup === 'cell' && selectedCellIndex === idx;
                  return (
                    <button
                      key={cName}
                      type="button"
                      onClick={() => {
                        setActiveGroup('cell');
                        setSelectedCellIndex(idx);
                        setSubView('main');
                      }}
                      className={`px-2.5 py-1 rounded-md text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                        active ? `${surfaceBg} text-[#2563EB] shadow-2xs` : textSub
                      }`}
                    >
                      {cName}
                    </button>
                  );
                })
              ) : (
                <span className={`px-2.5 py-1 text-[12px] font-medium ${textSub}`}>목장 미배정</span>
              )}

              {(isShepherd || isAdminOrSuper || isSuperAdmin) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveGroup('leadership');
                    setSubView('main');
                  }}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1 ${
                    activeGroup === 'leadership' ? 'bg-[#7C3AED] text-white shadow-2xs' : textSub
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  <span>리더십</span>
                </button>
              )}
            </div>

            {isSuperAdmin && activeGroup === 'cell' && allShepherdList.length > 0 && (
              <select
                value={operatorSelectedShepherd}
                onChange={(e) => setOperatorSelectedShepherd(e.target.value)}
                className={`h-8 px-2 rounded-lg border text-[12px] font-bold outline-none cursor-pointer max-w-[115px] truncate shrink-0 ${inputClass}`}
              >
                {allShepherdList.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} ${textMain} text-[12px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap`}
            >
              <ChurchSketchIcon name="note" className="w-3.5 h-3.5" isDarkMode={isDark} />
              <span>이력 ({shepherdHistories.length})</span>
            </button>
            <button
              type="button"
              onClick={() => (setIsSidebarOpen ? setIsSidebarOpen(!isSidebarOpen) : setActiveScreen('home'))}
              className={`h-8 w-8 rounded-lg border ${borderClass} ${subBg} ${textMain} flex items-center justify-center cursor-pointer`}
              aria-label="메뉴"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto">
          <div
            style={{ gridTemplateColumns: `repeat(${MENU_LIST.length}, minmax(0, 1fr))` }}
            className={`grid p-0.5 rounded-xl ${subBg} border ${borderClass} gap-0.5`}
          >
            {MENU_LIST.map((menu) => {
              const isActive = subView === menu.id;
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => setSubView(menu.id)}
                  className={`py-1.5 px-2 rounded-lg text-[12px] sm:text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                    isActive ? `${surfaceBg} ${accentText} shadow-2xs` : textSub
                  }`}
                >
                  {menu.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* 2. 메인 스크롤 뷰포트 */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] hide-scrollbar">
        <div className="max-w-[1280px] mx-auto w-full">
          {subView === 'main' && (
            <div className="space-y-3">
              {/* 주간 현황 요약 바 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className={`${surfaceBg} rounded-xl border ${borderClass} px-3.5 py-2.5 flex items-center justify-between`}>
                  <span className={`text-[11.5px] font-bold ${textSub}`}>제출 나눔</span>
                  <span className={`text-[15px] font-mono font-bold ${accentText}`}>{selectedWeekSubmissions.length}건</span>
                </div>
                <div className={`${surfaceBg} rounded-xl border ${borderClass} px-3.5 py-2.5 flex items-center justify-between`}>
                  <span className={`text-[11.5px] font-bold ${textSub}`}>이번 주 기도</span>
                  <span className="text-[15px] font-mono font-bold text-[#0D9488]">{selectedWeekPrayers.length}건</span>
                </div>
                <div className={`${surfaceBg} rounded-xl border ${borderClass} px-3.5 py-2.5 flex items-center justify-between`}>
                  <span className={`text-[11.5px] font-bold ${textSub}`}>감사 피드</span>
                  <span className="text-[15px] font-mono font-bold text-[#D97706]">{selectedWeekGratitudeFeed.length}건</span>
                </div>
                <div className={`${surfaceBg} rounded-xl border ${borderClass} px-3.5 py-2.5 flex items-center justify-between`}>
                  <span className={`text-[11.5px] font-bold ${textSub}`}>주간 상태</span>
                  <span className={`text-[11.5px] font-bold ${currentWeekSubmittedReport ? 'text-[#0D9488]' : 'text-[#D97706]'}`}>
                    {currentWeekSubmittedReport ? '마감 완료' : '진행 중'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* 좌측 6컬럼 */}
                <div className="lg:col-span-6 space-y-3 min-w-0">
                  <section className={`${surfaceBg} rounded-xl border p-3.5 flex items-center justify-between gap-2 ${isLeadershipView ? 'border-[#7C3AED]/45' : borderClass}`}>
                    <div className="flex items-center gap-2 min-w-0">
                      {isLeadershipView && (
                        <span className="px-2 py-0.5 rounded-md bg-[#7C3AED] text-white text-[10.5px] font-bold shrink-0">리더십 전용</span>
                      )}
                      <h2 className="text-[16px] font-bold tracking-tight truncate">{targetCellName}</h2>
                      <span className={`px-2 py-0.5 rounded-md text-[11.5px] font-bold shrink-0 ${accentSoftBg}`}>{cellMembers.length}명</span>
                    </div>
                    <span className={`text-[12px] font-medium flex items-center gap-1 ${textSub} shrink-0`}>
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{selectedWeek.shortLabel}</span>
                    </span>
                  </section>

                  <section className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold flex items-center gap-1.5">
                        <ChurchSketchIcon name="bell" className="w-4 h-4" isDarkMode={isDark} />
                        <span>{isLeadershipView ? '리더십 공지사항' : '목장 공지사항'}</span>
                      </span>
                      {canManageNotice && !isUnassignedCell && <span className={`text-[11px] ${textSub}`}>자동 저장</span>}
                    </div>
                    {canManageNotice && !isUnassignedCell ? (
                      <textarea
                        value={activeNoticeText}
                        onChange={(e) => {
                          const val = e.target.value;
                          safeLocalSet(`cell_notice_v2_${scopeKey}`, val);
                          setSyncTick((p) => p + 1);
                          upsertCloudCellData((base) => ({ ...base, notice: val }));
                        }}
                        onInput={autoGrow}
                        rows={2}
                        className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                        placeholder={isLeadershipView ? '리더십 모임 일정 및 사역 공지를 입력하세요.' : '목장 모임 장소, 시간, 공지사항을 입력하세요.'}
                      />
                    ) : (
                      <p className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${textSub}`}>
                        {isUnassignedCell ? '소속 목장 배정 후 공지사항이 표시됩니다.' : activeNoticeText || '등록된 공지사항이 없습니다.'}
                      </p>
                    )}
                  </section>

                  <section className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold flex items-center gap-1.5">
                        <ChurchSketchIcon name="chart" className="w-4 h-4" isDarkMode={isDark} />
                        <span>이번 주 영적 여정</span>
                      </span>
                      <button
                        type="button"
                        onClick={handlePullLast7Days}
                        className="px-2.5 py-1 rounded-lg bg-[#0D9488]/10 text-[#0D9488] text-[11.5px] font-bold flex items-center gap-1 cursor-pointer hover:bg-[#0D9488]/20"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>최근 7일 불러오기</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className={`p-2.5 rounded-xl border ${borderClass} ${subBg} text-center`}>
                        <span className={`text-[11px] font-bold ${textSub} block`}>매일 QT</span>
                        <span className="text-[18px] font-bold text-[#2563EB]">{myStats.qt}<span className={`text-[11px] font-medium ${textSub} ml-0.5`}>/7</span></span>
                      </div>
                      <div className={`p-2.5 rounded-xl border ${borderClass} ${subBg} text-center`}>
                        <span className={`text-[11px] font-bold ${textSub} block`}>성경 읽기</span>
                        <span className="text-[15px] font-bold text-[#0D9488] block mt-0.5">{myStats.bi}<span className={`text-[10.5px] font-medium ${textSub} ml-0.5`}>장</span></span>
                      </div>
                      <div className={`p-2.5 rounded-xl border ${borderClass} ${subBg} text-center`}>
                        <span className={`text-[11px] font-bold ${textSub} block`}>감사 일기</span>
                        <span className="text-[18px] font-bold text-[#D97706]">{myStats.th}<span className={`text-[11px] font-medium ${textSub} ml-0.5`}>회</span></span>
                      </div>
                    </div>
                  </section>

                  <section className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 space-y-3`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-bold flex items-center gap-1.5">
                        <ChurchSketchIcon name="pencil" className="w-4 h-4" isDarkMode={isDark} />
                        <span>{isLeadershipView ? '리더십 나눔 작성' : '나의 모임지 나눔 작성'}</span>
                      </h3>
                      <span className={`text-[11px] font-mono ${textSub}`}>{selectedWeek.shortLabel}</span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[12px] font-bold flex items-center gap-1.5 text-[#2563EB]">
                        <ChurchSketchIcon name="bible" className="w-3.5 h-3.5" isDarkMode={isDark} />
                        <span>1. 말씀 나눔</span>
                      </label>
                      <textarea
                        value={drafts.wordShare}
                        onChange={(e) => handleDraftChange('wordShare', e.target.value)}
                        onInput={autoGrow}
                        rows={3}
                        className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                        placeholder="한 주간 말씀을 통해 받은 은혜와 적용을 나눠주세요."
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[12px] font-bold flex items-center gap-1.5 text-[#0D9488]">
                          <ChurchSketchIcon name="hand-heart" className="w-3.5 h-3.5" isDarkMode={isDark} />
                          <span>2. 감사 나눔</span>
                        </label>
                        <button
                          type="button"
                          onClick={handlePostDirectGratitude}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${subBg} ${textMain} hover:text-[#2563EB] cursor-pointer`}
                        >
                          감사 피드로 전송
                        </button>
                      </div>
                      <textarea
                        value={drafts.thanksShare}
                        onChange={(e) => handleDraftChange('thanksShare', e.target.value)}
                        onInput={autoGrow}
                        rows={2}
                        className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                        placeholder="한 주간의 감사 제목을 기록해주세요. (일기장/예배노트 전송 시 자동 반영)"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[12px] font-bold flex items-center gap-1.5 text-[#D97706]">
                        <ChurchSketchIcon name="prayer-hands" className="w-3.5 h-3.5" isDarkMode={isDark} />
                        <span>3. 개인 기도제목</span>
                      </label>
                      <textarea
                        value={drafts.prayerReq}
                        onChange={(e) => handleDraftChange('prayerReq', e.target.value)}
                        onInput={autoGrow}
                        rows={3}
                        className={`w-full p-2.5 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                        placeholder="우리 목장이 함께 기도할 제목을 적어주세요. (제출 시 기도 보드에 자동 등록)"
                      />
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={drafts.shareToBoard}
                        onChange={() => handleDraftChange('shareToBoard', !drafts.shareToBoard)}
                        className="w-4 h-4 rounded accent-[#2563EB] cursor-pointer"
                      />
                      <span className={`text-[12.5px] font-medium ${textSub}`}>공동체 게시판(기도/감사)에도 함께 나누기</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleMemberSubmitSharing}
                      className={`w-full py-2.5 rounded-xl ${accentBg} hover:opacity-95 text-white font-bold text-[13.5px] cursor-pointer`}
                    >
                      {isLeadershipView ? '리더십 나눔 제출하기' : '나눔지 제출하기'}
                    </button>
                  </section>
                </div>

                {/* 우측 6컬럼: 주간 레포팅 캔버스 & 기도 나눔 보드 */}
                <div className="lg:col-span-6 space-y-3 min-w-0">
                  <section className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 space-y-3`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isLeadershipView ? 'bg-[#7C3AED]' : 'bg-[#0D9488]'}`} />
                        <h3 className="text-[15px] font-bold">{isLeadershipView ? '리더십 주간 레포팅' : '라이브 나눔 캔버스'}</h3>
                      </div>

                      {!isUnassignedCell && (
                        <div className="flex items-center gap-1.5">
                          {canManageNotice && (
                            <button
                              type="button"
                              onClick={handleAutoRollupWeeklyReport}
                              className="h-8 px-2.5 rounded-lg bg-[#D97706] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>주간 자동취합</span>
                            </button>
                          )}
                          {canManageNotice && (
                            <button
                              type="button"
                              onClick={copyCellReport}
                              className={`h-8 px-2.5 rounded-lg border ${borderClass} ${subBg} ${textMain} text-[11.5px] font-bold flex items-center gap-1 cursor-pointer`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>복사</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isUnassignedCell && !isSpecialViewer ? (
                      <div className={`p-8 rounded-xl border border-dashed ${borderClass} text-center space-y-1.5`}>
                        <p className="text-[13.5px] font-bold">목장 배정 후 이용할 수 있습니다</p>
                        <p className={`text-[12px] ${textSub}`}>
                          소속 목장이 배정되면 같은 목장 식구들의 나눔과 기도제목이 이곳에 표시됩니다.
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* 주차 이동 컨트롤 */}
                        <div className={`flex items-center justify-between p-1.5 rounded-xl ${subBg} border ${borderClass}`}>
                          <button
                            type="button"
                            onClick={() => setWeekOffset((prev) => prev - 1)}
                            className={`h-8 px-2.5 rounded-lg ${surfaceBg} border ${borderClass} text-[12px] font-bold flex items-center gap-1 cursor-pointer`}
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            <span>이전 주</span>
                          </button>
                          <div className="text-center">
                            <span className="text-[13px] font-bold block">{selectedWeek.shortLabel}</span>
                            <span className={`text-[10.5px] font-mono ${textSub}`}>{selectedWeek.fullRange}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setWeekOffset((prev) => prev + 1)}
                            className={`h-8 px-2.5 rounded-lg ${surfaceBg} border ${borderClass} text-[12px] font-bold flex items-center gap-1 cursor-pointer`}
                          >
                            <span>다음 주</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {!isUnassignedCell && (() => {
                          const visibleSubs = canViewSharedReports
                            ? selectedWeekSubmissions
                            : selectedWeekSubmissions.filter((s) => s.name === userName);
                          return (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[12.5px] font-bold">
                                {canViewSharedReports ? `제출된 나눔 (${visibleSubs.length}건)` : `내가 제출한 나눔 (${visibleSubs.length}건)`}
                              </span>
                              <span className="text-[10.5px] font-mono font-bold text-[#0D9488]">LIVE</span>
                            </div>

                            {visibleSubs.length === 0 ? (
                              <div className={`p-5 rounded-xl border border-dashed ${borderClass} text-center text-[12.5px] ${textSub}`}>
                                해당 주차에 제출된 나눔지가 없습니다.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {visibleSubs.map((sub) => (
                                  <article key={sub.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-2`}>
                                    <div className={`flex items-center justify-between pb-1.5 border-b ${borderClass}`}>
                                      <div className="flex items-center gap-2">
                                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${accentSoftBg}`}>
                                          {(sub?.name || '성').charAt(0)}
                                        </span>
                                        <span className="text-[13.5px] font-bold">{sub.name}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className={`text-[11px] font-mono ${textSub}`}>{sub.date}</span>
                                        {canManageNotice && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              try {
                                                const lg = JSON.parse(localStorage.getItem('global_cell_data') || '{}') || {};
                                                safeLocalSet(
                                                  'global_cell_data',
                                                  JSON.stringify({ ...lg, submissions: safeGetArr(lg.submissions).filter((x) => x.id !== sub.id) })
                                                );
                                              } catch (_) {}
                                              setCloudCellData((prev) => ({
                                                ...prev,
                                                submissions: safeGetArr(prev.submissions).filter((x) => x.id !== sub.id)
                                              }));
                                              if (handleUpdateCell) {
                                                handleUpdateCell((p) => ({
                                                  ...p,
                                                  submissions: safeGetArr(p.submissions).filter((x) => x.id !== sub.id)
                                                }));
                                              }
                                              upsertCloudCellData((base) => ({
                                                ...base,
                                                submissions: safeGetArr(base.submissions).filter((x) => x.id !== sub.id)
                                              }));
                                              setSyncTick((t) => t + 1);
                                            }}
                                            className="text-rose-500 hover:underline text-[11px] font-bold cursor-pointer"
                                          >
                                            삭제
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    <div className="space-y-1.5 text-[13px] leading-relaxed">
                                      {sub.wordShare && (
                                        <div>
                                          <span className="text-[10.5px] font-bold text-[#2563EB] block">말씀</span>
                                          <p className="whitespace-pre-wrap break-keep">{decryptField(sub.wordShare)}</p>
                                        </div>
                                      )}
                                      {sub.thanksShare && (
                                        <div>
                                          <span className="text-[10.5px] font-bold text-[#0D9488] block">감사</span>
                                          <p className="whitespace-pre-wrap break-keep">{decryptField(sub.thanksShare)}</p>
                                        </div>
                                      )}
                                      {sub.prayerReq && (
                                        <div>
                                          <span className="text-[10.5px] font-bold text-[#D97706] block">기도</span>
                                          <p className="whitespace-pre-wrap break-keep">{decryptField(sub.prayerReq)}</p>
                                        </div>
                                      )}
                                    </div>
                                  </article>
                                ))}
                              </div>
                            )}
                          </div>
                          );
                        })()}

                        {/* 기도 나눔 보드 */}
                        <div className={`pt-3 border-t ${borderClass} space-y-2.5`}>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[13px] font-bold flex items-center gap-1.5">
                              <ChurchSketchIcon name="prayer-hands" className="w-4 h-4" isDarkMode={isDark} />
                              <span>기도 나눔 보드</span>
                            </span>
                            {canManageNotice && !isUnassignedCell && (
                              <div className="flex items-center gap-2">
                                <button type="button" onClick={handleImportPreviousWeekPrayers} className="text-[11.5px] font-bold text-[#2563EB] hover:underline cursor-pointer">
                                  지난주 기도제목 불러오기
                                </button>
                                <button type="button" onClick={handleResetCurrentWeekBoard} className={`text-[11.5px] font-bold ${textSub} hover:text-rose-500 flex items-center gap-0.5 cursor-pointer`}>
                                  <RotateCcw className="w-3 h-3" /> 리셋
                                </button>
                              </div>
                            )}
                          </div>

                          {!isUnassignedCell && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <span className={`text-[11.5px] font-bold ${textSub}`}>
                                  {isLeadershipView ? '리더십 대표 중보기도' : '목장 대표 중보기도'} ({selectedWeek.shortLabel})
                                </span>
                                {canManageNotice && !activeWeekIntercession && (
                                  <button type="button" onClick={handleImportPreviousWeekIntercession} className="text-[11px] font-bold text-[#0D9488] hover:underline cursor-pointer">
                                    지난주 중보 복사
                                  </button>
                                )}
                              </div>

                              {canManageNotice ? (
                                <textarea
                                  value={activeWeekIntercession}
                                  onChange={(e) => handleUpdateIntercessionText(e.target.value)}
                                  onInput={autoGrow}
                                  rows={4}
                                  className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                                  placeholder={`${selectedWeek.shortLabel} 주차 대표 중보기도를 새로 작성하세요.`}
                                />
                              ) : (
                                <p className={`p-3 rounded-xl border ${borderClass} ${subBg} text-[13px] leading-relaxed whitespace-pre-wrap`}>
                                  {activeWeekIntercession || '이번 주 등록된 대표 중보기도가 없습니다.'}
                                </p>
                              )}
                            </div>
                          )}

                          {canManageNotice && !isUnassignedCell && (
                            <div className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-2.5`}>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-bold text-[#D97706]">
                                  {isLeadershipView ? '지정 리더 기도제목 추가' : '지정 목원 기도제목 추가'}
                                </span>
                                <select
                                  value={selectedMemberForPrayer}
                                  onChange={(e) => setSelectedMemberForPrayer(e.target.value)}
                                  className={`h-8 px-2.5 rounded-lg border text-[12px] font-bold outline-none cursor-pointer min-w-[120px] ${inputClass}`}
                                >
                                  <option value="">{isLeadershipView ? '리더 선택' : '목원 선택'}</option>
                                  {cellMembers.map((m) => (
                                    <option key={m.name} value={m.name}>{m.name}</option>
                                  ))}
                                </select>
                              </div>

                              <textarea
                                rows={3}
                                value={adminPrayerInput}
                                onChange={(e) => setAdminPrayerInput(e.target.value)}
                                onInput={autoGrow}
                                placeholder="기도제목을 입력하세요... (여러 줄 입력 가능)"
                                className={`w-full p-3 rounded-xl border text-[13.5px] leading-relaxed outline-none resize-none select-text ${inputClass}`}
                              />

                              <button
                                type="button"
                                onClick={handleAddMemberPrayerByShepherd}
                                className="w-full py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                                <span>기도제목 추가</span>
                              </button>
                            </div>
                          )}

                          {/* 목원별 기도제목 목록 */}
                          <div className="space-y-1.5">
                            {groupedPrayers.length === 0 ? (
                              <p className={`py-4 text-center text-[12.5px] ${textSub}`}>
                                이번 주 등록된 {isLeadershipView ? '리더' : '목원'} 기도제목이 없습니다.
                              </p>
                            ) : (
                              groupedPrayers.map(([mName, prayers]) => (
                                <div key={mName} className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-1.5`}>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`w-2 h-2 rounded-full ${accentBg}`} />
                                    <span className="text-[13px] font-bold">{mName}</span>
                                    {prayers.length > 1 && <span className={`text-[11px] font-bold ${textSub}`}>({prayers.length})</span>}
                                  </div>
                                  <div className="space-y-1.5 pl-3.5">
                                    {prayers.map((gp, pIdx) => (
                                      <div key={gp.id} className="flex items-start justify-between gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleTogglePrayerAnswered(gp.id)}
                                          className="flex items-start gap-1.5 text-left flex-1 cursor-pointer"
                                          title="클릭하여 응답 여부 표시"
                                        >
                                          <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${gp.answered ? 'text-[#0D9488]' : `${textSub} opacity-40`}`} />
                                          <p className={`text-[13px] leading-relaxed whitespace-pre-wrap break-keep ${gp.answered ? `${textSub} line-through` : textMain}`}>
                                            {prayers.length > 1 && <b className={`${accentText} mr-1`}>{pIdx + 1}.</b>}
                                            {gp.text}
                                          </p>
                                        </button>
                                        {canManageNotice && (
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteMemberPrayer(gp.id)}
                                            className={`p-1 ${textSub} hover:text-rose-500 cursor-pointer shrink-0`}
                                            aria-label="삭제"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))
                            )}
                          </div>

                          {canViewSharedReports && !isUnassignedCell && (
                            <button
                              type="button"
                              onClick={handleShepherdSubmitFinalReport}
                              className={`w-full py-3 rounded-xl font-bold text-[13.5px] text-white cursor-pointer mt-1 ${
                                isLeadershipView ? 'bg-[#7C3AED] hover:bg-[#6D28D9]' : 'bg-[#0D9488] hover:bg-[#0F766E]'
                              }`}
                            >
                              {selectedWeek.shortLabel} {isLeadershipView ? '리더십 보고서' : '목장 보고서'}{' '}
                              {currentWeekSubmittedReport ? '수정 제출' : '최종 제출'}
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* [주간 출결 체크표 탭] */}
          {subView === 'checklist' && (
            <section className={`${surfaceBg} rounded-xl border ${borderClass} p-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[15.5px] font-bold">{targetCellName} 주간 영적 출결</h2>
                  <p className={`text-[12px] ${textSub}`}>Q: 매일 QT · M: 성경/맥체인 · T: 감사 일기</p>
                </div>
                <span className={`text-[12.5px] font-bold ${textSub}`}>{currentWeek.monthName}</span>
              </div>

              <div className={`grid grid-cols-[64px_repeat(7,minmax(0,1fr))] sm:grid-cols-[90px_repeat(7,minmax(0,1fr))] gap-1 items-center p-1.5 rounded-xl ${subBg} border ${borderClass}`}>
                <div className={`text-center text-[11px] font-bold ${textSub}`}>성도</div>
                {currentWeek.daysKo.map((d, i) => {
                  const isToday = currentWeek.dates[i] === date;
                  return (
                    <div key={i} className={`py-1 rounded-lg text-center ${isToday ? 'bg-[#2563EB] text-white' : ''}`}>
                      <span className={`text-[10px] font-bold block ${!isToday && d === '일' ? 'text-rose-500' : !isToday && d === '토' ? 'text-[#2563EB]' : ''}`}>{d}</span>
                      <span className="text-[11.5px] font-bold">{currentWeek.dates[i].slice(8)}</span>
                    </div>
                  );
                })}
              </div>

              <div className={`divide-y ${isDark ? 'divide-[#262B36]' : 'divide-[#EEF0F3]'} border ${borderClass} rounded-xl overflow-hidden`}>
                {cellMembers.map((m, mIdx) => (
                  <div key={mIdx} className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] sm:grid-cols-[90px_repeat(7,minmax(0,1fr))] gap-1 items-center py-2 px-1.5">
                    <span className="text-[12.5px] font-bold truncate text-center">{m.name}</span>
                    {currentWeek.dates.map((dateStr, dIdx) => {
                      const isMe = m.name === userName;
                      const dayD = isMe ? masterDays[dateStr] || {} : {};
                      const chk = dayD.checks || {};

                      const hasQt = dbAttendance.some((a) => a.user_name === m.name && a.date === dateStr && (a.type === 'QT' || a.type === '큐티') && a.status === '출석') || (isMe && (chk['QTin'] || chk['QT'] || dayD.qtTitle));
                      const hasBible = dbAttendance.some((a) => a.user_name === m.name && a.date === dateStr && (a.type === '맥체인' || a.type === '성경') && a.status === '출석') || (isMe && (chk['성경읽기'] || chk['맥체인'] || chk['통독365'] || chk['성경통독']));
                      const hasThanks = dbAttendance.some((a) => a.user_name === m.name && a.date === dateStr && (a.type === '감사' || a.type === '목장') && a.status === '출석') || (isMe && (chk['감사'] || dayD.thanksText));

                      return (
                        <div key={dIdx} className="flex flex-col items-center gap-0.5">
                          <span className={`w-4 h-4 rounded text-[9.5px] font-bold flex items-center justify-center ${hasQt ? 'bg-[#2563EB] text-white' : `${subBg} ${textSub} opacity-45`}`}>Q</span>
                          <span className={`w-4 h-4 rounded text-[9.5px] font-bold flex items-center justify-center ${hasBible ? 'bg-[#0D9488] text-white' : `${subBg} ${textSub} opacity-45`}`}>M</span>
                          <span className={`w-4 h-4 rounded text-[9.5px] font-bold flex items-center justify-center ${hasThanks ? 'bg-[#D97706] text-white' : `${subBg} ${textSub} opacity-45`}`}>T</span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* [감사 피드 탭] — sub.name ReferenceError 크래시 수정 완료 */}
          {subView === 'gratitude' && (
            <div className="max-w-[760px] mx-auto space-y-2.5">
              <div className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 flex items-center justify-between`}>
                <h2 className="text-[15px] font-bold flex items-center gap-1.5">
                  <ChurchSketchIcon name="hand-heart" className="w-4 h-4" isDarkMode={isDark} />
                  <span>{targetCellName} 감사 피드 ({selectedWeek.shortLabel})</span>
                </h2>
                <span className={`text-[12px] font-bold ${textSub}`}>총 {selectedWeekGratitudeFeed.length}건</span>
              </div>

              {selectedWeekGratitudeFeed.length === 0 ? (
                <div className={`${surfaceBg} rounded-xl border border-dashed ${borderClass} p-10 text-center space-y-1`}>
                  <p className="text-[14px] font-bold">
                    {isUnassignedCell && !isSpecialViewer ? '목장 배정 후 이용할 수 있습니다.' : '이번 주 등록된 감사가 없습니다.'}
                  </p>
                  <p className={`text-[12.5px] ${textSub}`}>
                    {isUnassignedCell && !isSpecialViewer
                      ? '소속 목장이 배정되면 같은 목장 식구들의 감사 피드가 표시됩니다.'
                      : '감사일기장이나 메인 나눔에서 전송하면 자동으로 이곳에 등록됩니다.'}
                  </p>
                </div>
              ) : (
                selectedWeekGratitudeFeed.map((feed, idx) => {
                  const feedName = feed?.name || '성도';
                  const isMyFeed = feedName === userName;
                  const isEditing = editingFeedId === feed.id;
                  return (
                    <article key={feed.id || idx} className={`${surfaceBg} rounded-xl border ${borderClass} p-3.5 space-y-2`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-[#D97706]/15 text-[#D97706] flex items-center justify-center text-[11px] font-bold">
                            {feedName.charAt(0)}
                          </span>
                          <span className="text-[13.5px] font-bold">{feedName}</span>
                          <span className={`text-[11.5px] font-mono ${textSub}`}>{feed?.date || ''}</span>
                        </div>
                        {isMyFeed && !isEditing && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => { setEditingFeedId(feed.id); setEditText(feed.text || ''); }}
                              className={`text-[11.5px] font-bold ${textSub} hover:text-[#2563EB] flex items-center gap-0.5 cursor-pointer`}
                            >
                              <Edit3 className="w-3.5 h-3.5" /> 수정
                            </button>
                            <button type="button" onClick={() => handleDeleteFeed(feed.id)} className="text-[11.5px] font-bold text-rose-500 cursor-pointer">삭제</button>
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            className={`w-full p-2.5 rounded-xl border text-[13.5px] outline-none resize-none select-text ${inputClass}`}
                          />
                          <div className="flex justify-end gap-1.5">
                            <button type="button" onClick={() => setEditingFeedId(null)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold ${subBg} cursor-pointer`}>취소</button>
                            <button type="button" onClick={() => handleUpdateFeedText(feed.id)} className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-[#2563EB] text-white cursor-pointer">저장</button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-keep">{feed?.text || ''}</p>
                      )}

                      <div className={`pt-2 border-t ${borderClass} flex justify-end`}>
                        <button
                          type="button"
                          onClick={() => handleLikeFeed(feed.id)}
                          className={`px-3 py-1 rounded-full ${subBg} text-[12px] font-bold flex items-center gap-1.5 cursor-pointer hover:text-rose-500`}
                        >
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-current" />
                          <span>아멘 {feed?.likes || 0}</span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* [묵상실 탭] */}
          {subView === 'shepherdRoom' && (
            <div className="max-w-[760px] mx-auto space-y-3">
              <section className={`${surfaceBg} rounded-xl border ${borderClass} p-4 space-y-2`}>
                <h3 className="text-[14px] font-bold text-[#2563EB]">오늘의 QT 묵상</h3>
                <p className="text-[13px] font-bold">{currDay?.qtTitle || '오늘 작성된 QT 제목이 없습니다.'}</p>
                <p className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${textSub}`}>
                  {currDay?.qtMeditation || currDay?.qtApplication || currDay?.qtText || currDay?.content || '작성된 묵상 내용이 없습니다.'}
                </p>
              </section>
              <section className={`${surfaceBg} rounded-xl border ${borderClass} p-4 space-y-2`}>
                <h3 className="text-[14px] font-bold text-[#0D9488]">오늘 나의 감사</h3>
                <p className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${textSub}`}>{currentPersonalThanks || '오늘 작성된 감사가 없습니다.'}</p>
              </section>
              <section className={`${surfaceBg} rounded-xl border ${borderClass} p-4 space-y-2`}>
                <h3 className="text-[14px] font-bold text-[#D97706]">오늘의 기도제목</h3>
                <p className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${textSub}`}>{currDay?.prayerReq || drafts.prayerReq || '오늘 작성된 기도제목이 없습니다.'}</p>
              </section>
            </div>
          )}
        </div>
      </main>

      {/* 모임지 이력 모달 */}
      {showHistoryModal && (
        <div
          onClick={() => { setShowHistoryModal(false); setSelectedHistoryItem(null); }}
          className="fixed inset-0 z-[999999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border ${borderClass} ${surfaceBg} ${textMain} flex flex-col max-h-[85vh] overflow-hidden`}
          >
            <div className={`px-4 py-3.5 border-b ${borderClass} flex justify-between items-center shrink-0`}>
              <span className="font-bold text-[15px]">
                {isLeadershipView ? '리더십 연합 주간 보고서 이력' : `${targetCellName} 모임지 이력`}
              </span>
              <button type="button" onClick={() => { setShowHistoryModal(false); setSelectedHistoryItem(null); }} className={`p-1 rounded-lg ${subBg} cursor-pointer`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 hide-scrollbar p-4 space-y-2.5 text-left">
              {selectedHistoryItem ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <button type="button" onClick={() => setSelectedHistoryItem(null)} className={`text-[12.5px] font-bold ${accentText} flex items-center gap-1 cursor-pointer`}>
                      <ChevronLeft className="w-4 h-4" /> 목록으로
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyHistoryReport(selectedHistoryItem)}
                      className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> 이력 복사
                    </button>
                  </div>

                  <div className={`p-3.5 rounded-xl border ${borderClass} ${subBg} space-y-2`}>
                    <h4 className="font-bold text-[14px]">{selectedHistoryItem.weekRange}</h4>
                    {selectedHistoryItem.notice && <p className="text-[13px] leading-relaxed"><b>공지:</b> {selectedHistoryItem.notice}</p>}
                    {selectedHistoryItem.intercession && <p className="text-[13px] leading-relaxed whitespace-pre-wrap"><b>대표 중보:</b> {decryptField(selectedHistoryItem.intercession)}</p>}
                    {safeGetArr(selectedHistoryItem.groupPrayers).length > 0 && (
                      <div className="pt-1.5 border-t border-black/10 dark:border-white/10 space-y-1">
                        <span className="text-[12px] font-bold block">기도제목 ({selectedHistoryItem.groupPrayers.length}건)</span>
                        {selectedHistoryItem.groupPrayers.map((gp, i) => (
                          <p key={gp.id || i} className="text-[12.5px]">• <b>{gp.name}:</b> {decryptField(gp.text || '')}</p>
                        ))}
                      </div>
                    )}
                  </div>

                  <h5 className="font-bold text-[13px]">제출된 나눔 ({safeGetArr(selectedHistoryItem.submissions).length}건)</h5>
                  <div className="space-y-2">
                    {safeGetArr(selectedHistoryItem.submissions).map((sub) => (
                      <div key={sub.id} className={`p-3 rounded-xl border ${borderClass} ${subBg} space-y-1 text-[13px]`}>
                        <div className="flex justify-between items-center">
                          <span className={`font-bold ${accentText}`}>{sub.name}</span>
                          <span className={`text-[11px] font-mono ${textSub}`}>{sub.date}</span>
                        </div>
                        {sub.wordShare && <p className="leading-relaxed"><b>말씀:</b> {decryptField(sub.wordShare)}</p>}
                        {sub.thanksShare && <p className="leading-relaxed"><b>감사:</b> {decryptField(sub.thanksShare)}</p>}
                        {sub.prayerReq && <p className="leading-relaxed"><b>기도:</b> {decryptField(sub.prayerReq)}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              ) : safeGetArr(shepherdHistories).length === 0 ? (
                <div className={`text-center py-12 text-[13px] ${textSub}`}>저장된 주간 보고서 이력이 없습니다.</div>
              ) : (
                safeGetArr(shepherdHistories).map((hist) => (
                  <button
                    key={hist.id}
                    type="button"
                    onClick={() => setSelectedHistoryItem(hist)}
                    className={`w-full p-3.5 rounded-xl border ${borderClass} ${subBg} text-left space-y-1 cursor-pointer hover:border-[#2563EB] transition-colors`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[13.5px]">
                        {hist.weekRange} {hist.autoArchived && <span className="text-[10px] text-[#0D9488] ml-1">(자동보관)</span>}
                      </span>
                      <span className={`text-[11.5px] font-bold ${accentText}`}>
                        나눔 {safeGetArr(hist.submissions).length} · 기도 {safeGetArr(hist.groupPrayers).length}
                      </span>
                    </div>
                    {hist.notice && <p className={`text-[12px] ${textSub} truncate`}>공지: {hist.notice}</p>}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}