// src/components/sys/PresetManager.js
// 서버 검증 세션(owner) 전용 프리셋·수치/고수위 미션·스크래치·코스·쿠폰·기록장 통합 관리 패널
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import {
  usePrivateVault,
  encVault as encryptSecret,
  decVault as decryptSecret,
  encBroadcast,
  fetchEncryptedPreset,
  CLOUD_WALLET_KEY,
  CLOUD_NEGOTIATION_KEY,
  CLOUD_SCRATCH_KEY,
  fetchRewardWallet,
  saveRewardWallet,
  awardMissionPoints,
  fetchMissionHistory,
  appendMissionHistory,
  fetchMissionNegotiation,
  saveMissionNegotiation,
  fetchScratchCard,
  saveScratchCard,
  fetchMissionCourse,
  saveMissionCourse,
  appendVaultAuditLog
} from '../../lib/privateVault';
import { fetchVaultMasterPack, resolvePackTokens, subscribeVaultPackUpdates } from './VaultPackLoader';

const LOCAL_STORAGE_KEY = 'gtc_cfg_presets_v5';
const LEGACY_PRESET_KEYS = ['gtc_cfg_presets_v4', 'gtc_cfg_presets_v3', 'gtc_cfg_presets_v2', 'gtc_cfg_presets_v1'];
const CLOUD_ACTIVE_MISSION_KEY = 'gtc_active_mission_v2';
const CLOUD_ACTIVE_MISSION_PHOTO_KEY = 'gtc_active_mission_photo_v1';
const IDB_NAME = 'gtc_vault_presets_idb_v1';
const IDB_STORE = 'kv';

const openPresetsIdb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const idbSavePreset = async (key, val) => {
  try {
    const db = await openPresetsIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (_) {}
};

const idbLoadPreset = async (key) => {
  try {
    const db = await openPresetsIdb();
    const res = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch (_) {
    return null;
  }
};

const unwrapSafeImageUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  let cur = raw.trim();
  // 기존 이중 암호화 버그로 누적된 암호문 자동 복구 (최대 5회 해제)
  for (let i = 0; i < 5; i++) {
    if (/^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur)) break;
    try {
      const dec = decryptSecret(cur);
      if (!dec || dec === cur) break;
      cur = dec.trim();
    } catch (_) {
      break;
    }
  }
  return /^(https?:\/\/|\/|blob:|data:image\/)/i.test(cur) ? cur : '';
};

const sanitizeMissionsForLocalStorage = (list, stripHeavyImages = false) =>
  (Array.isArray(list) ? list : []).map((m) => {
    if (!m || typeof m !== 'object') return m;
    let img = unwrapSafeImageUrl(m.reference_image_url || '');
    if (stripHeavyImages || (img.startsWith('data:') && img.length > 2048)) {
      img = '';
    }
    return {
      ...m,
      reference_image_url: img
    };
  });
const generateSafeInt4Id = () => Math.floor(10000 + Math.random() * 890000);

const TAG_FILTERS = ['전체', '기본', '인증샷', '자세유지', '음성/고백', '역전', '연속코스'];

const EMPTY_ROULETTE_EXT = {
  places: [],
  primaryPoses: [],
  secondaryPoses: [],
  primaryRules: [],
  secondaryRules: [],
  penalties: []
};

const EMPTY_INSTANT_COMMANDS = {
  primary: [],
  secondary: []
};

// Supabase UUID(RFC 4122) 100% 규격 자동 변환 헬퍼
const toValidUUID = (rawId) => {
  if (!rawId) return '00000000-0000-4000-a000-000000000001';
  const str = String(rawId).trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)) {
    return str;
  }
  const hexNum = Number(str.replace(/[^0-9]/g, '')) || 1;
  const padded = hexNum.toString(16).padStart(12, '0');
  return `00000000-0000-4000-a000-${padded}`;
};

const mergeWithDefaults = (loadedList, baseDefaults = []) => {
  const map = new Map();
  (Array.isArray(baseDefaults) ? baseDefaults : []).forEach(t => map.set(t.id, { ...t }));

  if (Array.isArray(loadedList) && loadedList.length > 0) {
    loadedList.forEach(item => {
      if (!item || !item.id) return;
      const existing = map.get(item.id) || {};
      map.set(item.id, {
        ...existing,
        ...item,
        uuid: item.uuid || existing.uuid || toValidUUID(item.id),
        tags: Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : existing.tags || [],
        points: Number(item.points) || Number(existing.points) || 30,
        leader_guide: item.leader_guide || existing.leader_guide || '',
        partner_mission: item.partner_mission || existing.partner_mission || '',
        steps: (item.steps && item.steps.length > 0) ? item.steps : existing.steps || [],
        penalty: (item.penalty && item.penalty.title) ? item.penalty : existing.penalty || { title: '', description: '' }
      });
    });
  }

  return Array.from(map.values()).sort((a, b) => a.id - b.id);
};

export default function PresetManager({ liveBusChannelRef = null, partnerBusOnline = false, nakjangLocked = false, nakjangRemainLabel = '', onTriggerNakjangLock = null } = {}) {
  const vault = usePrivateVault();
  const manifest = vault.manifest;
  const tbl = manifest?.tables || {};
  const sk = manifest?.syncKeys || {};
  const bkt = manifest?.buckets || {};
  const lk = manifest?.leaderKeys || {};
  const isOwner = Boolean(vault.authorized && vault.role === 'owner' && manifest);
  const ownerName = vault.ownerName || 'ADMIN';
  const targetName = vault.targetName || 'USER';
  const currentUserName = vault.userName || ownerName;

  const primaryKey = lk.primary || 'primary';
  const secondaryKey = lk.secondary || 'secondary';

  // ★ AES-256 암호화 클라우드 마스터 팩 (Owner 인증 세션 메모리 전용 복호화)
  const [vaultPack, setVaultPack] = useState(null);

  useEffect(() => {
    if (!isOwner) {
      setVaultPack(null);
      return undefined;
    }
    let alive = true;
    fetchVaultMasterPack().then((pk) => {
      if (alive && pk) setVaultPack(pk);
    });
    const unsub = subscribeVaultPackUpdates((pk) => {
      if (alive) setVaultPack(pk || null);
    });
    return () => {
      alive = false;
      unsub();
    };
  }, [isOwner]);

  const packTokens = useMemo(
    () => ({
      '{{PRIMARY}}': primaryKey,
      '{{SECONDARY}}': secondaryKey,
      '{{OWNER}}': ownerName,
      '{{TARGET}}': targetName
    }),
    [primaryKey, secondaryKey, ownerName, targetName]
  );

  const spicyDefaults = useMemo(() => {
    if (!Array.isArray(vaultPack?.spicyExpansionMissions)) return [];
    return resolvePackTokens(vaultPack.spicyExpansionMissions, packTokens);
  }, [vaultPack, packTokens]);

  const rouletteExt = useMemo(
    () => (vaultPack?.rouletteExt ? { ...EMPTY_ROULETTE_EXT, ...vaultPack.rouletteExt } : EMPTY_ROULETTE_EXT),
    [vaultPack]
  );

  const instantCmdExt = useMemo(
    () => (vaultPack?.instantCommands ? { ...EMPTY_INSTANT_COMMANDS, ...vaultPack.instantCommands } : EMPTY_INSTANT_COMMANDS),
    [vaultPack]
  );

  const scratchCardPresets = useMemo(
    () => (Array.isArray(vaultPack?.scratchCards) ? resolvePackTokens(vaultPack.scratchCards, packTokens) : []),
    [vaultPack, packTokens]
  );

  const coursePresets = useMemo(
    () => (Array.isArray(vaultPack?.coursePresets) ? resolvePackTokens(vaultPack.coursePresets, packTokens) : []),
    [vaultPack, packTokens]
  );

  const reversePenaltiesMap = useMemo(
    () => (vaultPack?.reversePenalties && typeof vaultPack.reversePenalties === 'object' ? resolvePackTokens(vaultPack.reversePenalties, packTokens) : {}),
    [vaultPack, packTokens]
  );

  // 서브 섹션 탭: editor | course | wallet | history
  const [subSection, setSubSection] = useState('editor');
  const [activeLeaderTab, setActiveLeaderTab] = useState('primary');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('전체');

  const [defaultTemplates, setDefaultTemplates] = useState([]);
  const [roulettePools, setRoulettePools] = useState({});
  const [instantCmdPresets, setInstantCmdPresets] = useState({});

  const [missions, setMissions] = useState(() => {
    try {
      const encryptedSaved = localStorage.getItem(LOCAL_STORAGE_KEY) || localStorage.getItem('gtc_cfg_presets_v4');
      if (encryptedSaved) {
        const decryptedStr = decryptSecret(encryptedSaved);
        if (decryptedStr) {
          const parsed = JSON.parse(decryptedStr);
          if (Array.isArray(parsed)) return parsed;
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // IndexedDB 백업 프리셋 복원 (localStorage 용량 초과 시에도 영속성 보장)
  useEffect(() => {
    let alive = true;
    idbLoadPreset(LOCAL_STORAGE_KEY).then((encStr) => {
      if (!alive || !encStr) return;
      try {
        const dec = decryptSecret(encStr);
        if (!dec) return;
        const parsed = JSON.parse(dec);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMissions((prev) => mergeWithDefaults(parsed, prev));
        }
      } catch (_) {}
    });
    return () => { alive = false; };
  }, []);

  // 서버 검증 owner 세션에서만 암호화된 기본 템플릿 + 수치/고수위 16종 확장팩 자동 병합 로드
  useEffect(() => {
    if (!isOwner) return;
    let alive = true;
    fetchEncryptedPreset(sk.positionPresets, null).then((presets) => {
      if (!alive) return;
      const baseList = Array.isArray(presets?.templates) ? presets.templates : [];
      const mergedDefaults = mergeWithDefaults(spicyDefaults, baseList);
      setDefaultTemplates(mergedDefaults);
      if (presets?.roulettePools) setRoulettePools(presets.roulettePools);
      if (presets?.instantCommands) setInstantCmdPresets(presets.instantCommands);
      setMissions((prev) => mergeWithDefaults(prev, mergedDefaults));
    });
    return () => { alive = false; };
  }, [isOwner, sk.positionPresets, spicyDefaults]);

  const resolvedLeaderKey = activeLeaderTab === 'primary' ? primaryKey : secondaryKey;
  const [selectedMissionId, setSelectedMissionId] = useState(201);

  // 폼 편집 상태
  const [editTitle, setEditTitle] = useState('');
  const [editSpace, setEditSpace] = useState('');
  const [editLeaderGuide, setEditLeaderGuide] = useState('');
  const [editPartnerMission, setEditPartnerMission] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editTimeLimit, setEditTimeLimit] = useState(120);
  const [editPoints, setEditPoints] = useState(35);
  const [editTagsStr, setEditTagsStr] = useState('수치/고수위, 인증샷');
  const [editSteps, setEditSteps] = useState([{ id: Date.now(), step_order: 1, instruction: '', requires_photo_auth: false }]);
  const [editPenalty, setEditPenalty] = useState({ title: '', description: '' });
  const [customInstantCommand, setCustomInstantCommand] = useState('');

  const [isMissionActiveOnPartnerPhone, setIsMissionActiveOnPartnerPhone] = useState(false);
  const [testPreviewActive, setTestPreviewActive] = useState(false);

  const [panicMode, setPanicMode] = useState(false);
  const [missionTtlHours, setMissionTtlHours] = useState(3);
  const [partnerStatus, setPartnerStatus] = useState('unread');
  const [partnerQuickReply, setPartnerQuickReply] = useState('');
  const [partnerQuickReplyAt, setPartnerQuickReplyAt] = useState('');
  const [partnerAuthPhoto, setPartnerAuthPhoto] = useState(null);
  const [inspectPhotoModal, setInspectPhotoModal] = useState(false);
  const [rouletteResultBanner, setRouletteResultBanner] = useState(null);

  // 신규 확장 상태: 협상(연장/스킵) · 스크래치 · 코스/예약 · 포인트/쿠폰 지갑 · 미션 기록장
  const [negotiation, setNegotiation] = useState(null);
  const [activeScratch, setActiveScratch] = useState(null);
  const [customScratchTitle, setCustomScratchTitle] = useState('');
  const [customScratchBody, setCustomScratchBody] = useState('');
  const [customScratchPts, setCustomScratchPts] = useState(40);

  const [courseQueue, setCourseQueue] = useState([]); // [{ id, title }]
  const [courseIntervalMin, setCourseIntervalMin] = useState(2);
  const [scheduledAt, setScheduledAt] = useState('');
  const [courseState, setCourseState] = useState(null);

  const [wallet, setWallet] = useState({ points: 100, streak: 0, bestStreak: 0, totalCompleted: 0, totalFailed: 0, coupons: [], redemptions: [] });
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponCost, setNewCouponCost] = useState(80);
  const [historyList, setHistoryList] = useState([]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setPanicMode(prev => !prev);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const syncFormToMission = useCallback((missionId, missionList) => {
    const target = missionList.find(m => m.id === missionId);
    if (target) {
      setEditTitle(target.title || '');
      setEditSpace(target.space || '');
      setEditLeaderGuide(target.leader_guide || '');
      setEditPartnerMission(target.partner_mission || '');
      setEditImageUrl(unwrapSafeImageUrl(target.reference_image_url || ''));
      setEditTimeLimit(target.time_limit_sec || 120);
      setEditPoints(Number(target.points) || 35);
      setEditTagsStr(Array.isArray(target.tags) && target.tags.length > 0 ? target.tags.join(', ') : '');
      setEditSteps(
        target.steps && target.steps.length > 0
          ? target.steps.map((s, idx) => ({ ...s, step_order: idx + 1 }))
          : [{ id: Date.now(), step_order: 1, instruction: '', requires_photo_auth: false }]
      );
      setEditPenalty(target.penalty || { title: '', description: '' });
    }
  }, []);

  useEffect(() => {
    if (missions.length > 0 && !missions.some((m) => m.id === selectedMissionId)) {
      const first = missions.find((m) => m.leader_type === resolvedLeaderKey) || missions[0];
      if (first) setSelectedMissionId(first.id);
    } else {
      syncFormToMission(selectedMissionId, missions);
    }
  }, [selectedMissionId, missions, resolvedLeaderKey, syncFormToMission]);

  const saveEncryptedLocal = (data) => {
    const cleanFull = sanitizeMissionsForLocalStorage(data, false);
    const encFull = encryptSecret(JSON.stringify(cleanFull));
    // 1) 대용량 안전 저장소(IndexedDB)에 항상 비동기 백업 (5MB 제한 없음)
    idbSavePreset(LOCAL_STORAGE_KEY, encFull);

    // 2) 구버전 잔여 키 정리 후 localStorage 저장 (QuotaExceededError 원천 방어)
    try {
      LEGACY_PRESET_KEYS.forEach((k) => {
        try { localStorage.removeItem(k); } catch (_) {}
      });
      localStorage.setItem(LOCAL_STORAGE_KEY, encFull);
      return true;
    } catch (_) {
      // localStorage 5MB 초과 시: 인라인 이미지 제거 후 재시도 -> 그래도 초과하면 기존 키 정리 후 IndexedDB 전용 유지 (절대 크래시 금지)
      try {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        const lightList = sanitizeMissionsForLocalStorage(data, true);
        localStorage.setItem(LOCAL_STORAGE_KEY, encryptSecret(JSON.stringify(lightList)));
        return true;
      } catch (_err2) {
        try { localStorage.removeItem(LOCAL_STORAGE_KEY); } catch (_) {}
        return false;
      }
    }
  };

  // 지갑 · 기록 · 협상 · 스크래치 · 코스 초기 로드
  const loadExtendedStores = useCallback(async () => {
    if (!isOwner) return;
    const [w, h, neg, sc, crs] = await Promise.all([
      fetchRewardWallet(),
      fetchMissionHistory(),
      fetchMissionNegotiation(),
      fetchScratchCard(),
      fetchMissionCourse()
    ]);
    if (w) setWallet(w);
    if (Array.isArray(h)) setHistoryList(h);
    setNegotiation(neg && neg.status === 'pending' ? neg : null);
    setActiveScratch(sc && sc.active ? sc : null);
    if (crs) {
      setCourseState(crs);
      if (Array.isArray(crs.queue)) setCourseQueue(crs.queue);
      if (crs.intervalMin !== undefined) setCourseIntervalMin(Number(crs.intervalMin) || 0);
      if (crs.scheduledAt) setScheduledAt(crs.scheduledAt);
    }
  }, [isOwner]);

  // 활성 세션 + partner_quick_reply(누락 연동 복구) 실시간 조회
  const fetchTemplates = useCallback(async () => {
    if (!supabase || !tbl.missionSession) return;
    try {
      const [{ data: sessionData }, { data: statusData }, { data: cloudMissionRow }, { data: photoRow }] = await Promise.all([
        tbl.missionSession
          ? supabase.from(tbl.missionSession).select('*').eq('id', 1).maybeSingle()
          : Promise.resolve({ data: null }),
        tbl.missionStatus
          ? supabase.from(tbl.missionStatus).select('*').eq('id', 1).maybeSingle()
          : Promise.resolve({ data: null }),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_ACTIVE_MISSION_KEY).maybeSingle(),
        supabase.from('private_sync_store').select('payload').eq('key', CLOUD_ACTIVE_MISSION_PHOTO_KEY).maybeSingle()
      ]);

      let cloudMission = null;
      if (cloudMissionRow?.payload) {
        try {
          cloudMission = JSON.parse(decryptSecret(cloudMissionRow.payload));
        } catch (_) {}
      }

      const activeSource = (() => {
        const sTs = sessionData?.updated_at ? new Date(sessionData.updated_at).getTime() : 0;
        const cTs = cloudMission?.updated_at ? new Date(cloudMission.updated_at).getTime() : (cloudMission?.dispatchedAt || 0);
        if (cloudMission && cTs >= sTs) return cloudMission;
        return sessionData || cloudMission;
      })();

      if (activeSource) {
        if (activeSource.expires_at && new Date(activeSource.expires_at) < new Date()) {
          setIsMissionActiveOnPartnerPhone(false);
        } else {
          setIsMissionActiveOnPartnerPhone(!!activeSource.is_active);
          setPartnerStatus(activeSource.step_status || 'unread');
          const storePhoto = photoRow?.payload ? unwrapSafeImageUrl(photoRow.payload) : '';
          const rawPhoto = activeSource.auth_photo_url ? unwrapSafeImageUrl(activeSource.auth_photo_url) : '';
          const bestPhoto = (activeSource.step_status === 'pending_approval' || storePhoto || rawPhoto)
            ? (storePhoto || rawPhoto || null)
            : null;
          setPartnerAuthPhoto(bestPhoto);
        }
      }
      if (statusData?.partner_quick_reply) {
        const decReply = decryptSecret(statusData.partner_quick_reply);
        if (decReply) {
          setPartnerQuickReply(decReply);
          setPartnerQuickReplyAt(statusData.updated_at || '');
        }
      } else {
        setPartnerQuickReply('');
      }
    } catch (e) {}
  }, [tbl.missionSession, tbl.missionStatus]);

  useEffect(() => {
    fetchTemplates();
    loadExtendedStores();
    if (!supabase || !tbl.missionSession) return;

    const channel = supabase.channel('gtc_preset_stream_v2')
      .on('postgres_changes', { event: '*', schema: 'public', table: tbl.missionSession }, (payload) => {
        if (payload.new) {
          setIsMissionActiveOnPartnerPhone(!!payload.new.is_active);
          if (payload.new.step_status) setPartnerStatus(payload.new.step_status);
          fetchTemplates();
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_sync_store' }, (payload) => {
        const k = payload.new?.key;
        if (k === CLOUD_NEGOTIATION_KEY || k === CLOUD_WALLET_KEY || k === CLOUD_SCRATCH_KEY) {
          loadExtendedStores();
        }
        if (k === CLOUD_ACTIVE_MISSION_KEY || k === CLOUD_ACTIVE_MISSION_PHOTO_KEY) {
          fetchTemplates();
        }
      });

    if (tbl.missionStatus) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table: tbl.missionStatus }, (payload) => {
        if (payload.new?.partner_quick_reply) {
          const dec = decryptSecret(payload.new.partner_quick_reply);
          if (dec) {
            setPartnerQuickReply(dec);
            setPartnerQuickReplyAt(payload.new.updated_at || new Date().toISOString());
          }
        }
      });
    }

    channel.subscribe();
    // Realtime 구독이 즉시 반영하므로 백업 폴링은 60초 + 탭 복귀 시 갱신으로 완화
    const poll = setInterval(() => {
      if (document.hidden) return;
      fetchTemplates();
      loadExtendedStores();
    }, 60000);
    const onPmVis = () => {
      if (!document.hidden) {
        fetchTemplates();
        loadExtendedStores();
      }
    };
    document.addEventListener('visibilitychange', onPmVis);

    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', onPmVis);
      supabase.removeChannel(channel);
    };
  }, [fetchTemplates, loadExtendedStores, tbl.missionSession, tbl.missionStatus]);

  // 특정 미션 객체 즉시 발령 공용 헬퍼 (E2EE private_sync_store 이중채널 + 기존 테이블 병행 동기화)
  const dispatchMissionObject = useCallback(async (targetMission, silent = false) => {
    if (!supabase || !targetMission) return false;
    const rawNum = Number(targetMission.id);
    const safeDbId = Number.isInteger(rawNum) && rawNum > 0 && rawNum < 2000000000 ? rawNum : generateSafeInt4Id();
    const validUUID = toValidUUID(safeDbId);
    const nowIso = new Date().toISOString();
    const expiresAt = missionTtlHours > 0
      ? new Date(Date.now() + missionTtlHours * 60 * 60 * 1000).toISOString()
      : null;

    const cleanSteps = (targetMission.steps && targetMission.steps.length > 0
      ? targetMission.steps
      : [{ id: 1, step_order: 1, instruction: targetMission.partner_mission || '지시에 따라 수행하세요.', requires_photo_auth: false }]
    ).map((s, i) => ({
      id: s.id || i + 1,
      step_order: i + 1,
      instruction: String(s.instruction || ''),
      requires_photo_auth: !!s.requires_photo_auth
    }));

    const encRefImg = targetMission.reference_image_url ? encryptSecret(targetMission.reference_image_url) : '';

    try {
      // 1) 최우선: AES-256 암호화 통합 미션 스냅샷을 private_sync_store에 저장 (수신 대상: targetName 고정)
      const cloudMissionSnapshot = {
        id: safeDbId,
        uuid: validUUID,
        is_active: true,
        current_mission_id: validUUID,
        step_status: 'reading',
        current_step_order: 1,
        auth_photo_url: null,
        expires_at: expiresAt,
        updated_at: nowIso,
        dispatchedAt: Date.now(),
        targetUser: targetName,
        mission: {
          id: safeDbId,
          leader_type: targetMission.leader_type || resolvedLeaderKey,
          title: targetMission.title || '미션 안내',
          space: targetMission.space || '기본',
          leader_guide: targetMission.leader_guide || '',
          partner_mission: targetMission.partner_mission || '',
          reference_image_url: targetMission.reference_image_url || '',
          time_limit_sec: Number(targetMission.time_limit_sec) || 120,
          points: Number(targetMission.points) || 35,
          steps: cleanSteps,
          penalty: targetMission.penalty || { title: '', description: '' }
        }
      };

      const { error: cloudErr } = await supabase.from('private_sync_store').upsert([
        { key: CLOUD_ACTIVE_MISSION_KEY, payload: encryptSecret(JSON.stringify(cloudMissionSnapshot)) },
        { key: CLOUD_ACTIVE_MISSION_PHOTO_KEY, payload: '' }
      ], { onConflict: 'key' });

      // 2) 기존 테이블(missionTemplates / missionSteps / penalty / missionSession / missionStatus) 병행 동기화
      let legacySessionErr = null;
      if (tbl.missionTemplates) {
        const { error: tplErr } = await supabase.from(tbl.missionTemplates).upsert([{
          id: safeDbId,
          leader_type: targetMission.leader_type || resolvedLeaderKey,
          title: encryptSecret(targetMission.title),
          space: encryptSecret(targetMission.space || '기본'),
          leader_guide: encryptSecret(targetMission.leader_guide || ''),
          partner_mission: encryptSecret(targetMission.partner_mission || ''),
          reference_image_url: encRefImg,
          time_limit_sec: Number(targetMission.time_limit_sec) || 120
        }], { onConflict: 'id' });
        if (tplErr) console.warn('[PresetManager] missionTemplates upsert warn:', tplErr.message);
      }

      if (tbl.missionSteps && cleanSteps.length > 0) {
        await supabase.from(tbl.missionSteps).delete().eq('mission_id', safeDbId);
        const { error: stpErr } = await supabase.from(tbl.missionSteps).insert(
          cleanSteps.map((s) => ({
            mission_id: safeDbId,
            step_order: s.step_order,
            instruction: encryptSecret(s.instruction),
            requires_photo_auth: !!s.requires_photo_auth
          }))
        );
        if (stpErr) console.warn('[PresetManager] missionSteps insert warn:', stpErr.message);
      }

      if (tbl.penalty && targetMission.penalty && targetMission.penalty.title) {
        await supabase.from(tbl.penalty).delete().eq('mission_id', safeDbId);
        const { error: penErr } = await supabase.from(tbl.penalty).insert([{
          mission_id: safeDbId,
          title: encryptSecret(targetMission.penalty.title),
          description: encryptSecret(targetMission.penalty.description || '')
        }]);
        if (penErr) console.warn('[PresetManager] penalty insert warn:', penErr.message);
      }

      if (tbl.missionSession) {
        const { error: sErr } = await supabase.from(tbl.missionSession).upsert({
          id: 1,
          is_active: true,
          current_mission_id: validUUID,
          step_status: 'reading',
          current_step_order: 1,
          auth_photo_url: null,
          expires_at: expiresAt,
          updated_at: nowIso
        }, { onConflict: 'id' });
        legacySessionErr = sErr || null;
      }

      if (tbl.missionStatus) {
        try {
          await supabase.from(tbl.missionStatus).upsert({
            id: 1,
            partner_status: 'reading',
            partner_quick_reply: null,
            updated_at: nowIso
          }, { onConflict: 'id' });
        } catch (_) {}
      }

      // ★ E2EE Realtime Broadcast 즉시 발사 (상대방 화면 0.1초 팝업)
      let busSent = false;
      if (liveBusChannelRef?.current) {
        try {
          const br = await liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_mission_live',
            payload: encBroadcast(cloudMissionSnapshot)
          });
          busSent = br === 'ok';
        } catch (_) {}
      }

      if (cloudErr && legacySessionErr && !busSent) {
        throw new Error(`동기화 실패 (${cloudErr.message} / ${legacySessionErr.message})`);
      }

      try { await saveMissionNegotiation(null); } catch (_) {}
      setNegotiation(null);

      // 실시간 펄스 알림도 암호화 전송
      if (sk.pulse) {
        supabase.from('private_sync_store').upsert([{
          key: sk.pulse,
          payload: encryptSecret(JSON.stringify({
            sender: currentUserName,
            targetUser: targetName,
            message: '🔥 새 미션 알림이 도착했습니다.',
            temp: 39.8,
            timestamp: Date.now()
          }))
        }], { onConflict: 'key' }).then(() => {}).catch(() => {});
      }

      setIsMissionActiveOnPartnerPhone(true);
      setPartnerStatus('reading');
      Promise.resolve(appendVaultAuditLog({
        type: 'mission_dispatch',
        severity: 'info',
        detail: `미션 발동 완료 (#${safeDbId} · 대상:${targetName})`
      })).catch(() => {});
      if (typeof onTriggerNakjangLock === 'function') await onTriggerNakjangLock(`미션 발동 (${targetMission.title})`);
      if (!silent) alert(`🔥 [${targetMission.title}] 미션이 ${targetName} 화면에 암호화 발동되었습니다!\n(${partnerBusOnline ? '🟢 상대방 실시간 수신 연결됨 — 즉시 팝업됨' : '⚪ 상대방 오프라인 — 접속 시 자동 팝업 예약됨'})`);
      return true;
    } catch (e) {
      if (!silent) alert('미션 발령 오류: ' + e.message);
      return false;
    }
  }, [missionTtlHours, resolvedLeaderKey, targetName, currentUserName, sk.pulse, tbl.missionTemplates, tbl.missionSteps, tbl.penalty, tbl.missionSession, tbl.missionStatus, liveBusChannelRef, partnerBusOnline]);

  // 예약 발동 스케줄러 (10초마다 체크)
  useEffect(() => {
    if (!isOwner || !courseState?.active || !courseState?.scheduledAt) return undefined;
    const t = setInterval(async () => {
      const targetMs = new Date(courseState.scheduledAt).getTime();
      if (!isNaN(targetMs) && Date.now() >= targetMs && !courseState.dispatchedFirst) {
        const firstId = courseState.queue?.[0]?.id;
        const target = missions.find((m) => m.id === firstId);
        if (target) {
          const nextCrs = { ...courseState, dispatchedFirst: true, currentIndex: 0 };
          setCourseState(nextCrs);
          await saveMissionCourse(nextCrs);
          await dispatchMissionObject(target, true);
        }
      }
    }, 10000);
    return () => clearInterval(t);
  }, [isOwner, courseState, missions, dispatchMissionObject]);

  // 랜덤 조합 생성기 (DB 풀 + 수치/고수위 확장 풀 통합)
  const handleSpinRandomPreset = () => {
    const isPrimary = activeLeaderTab === 'primary';
    const prefix = isPrimary ? primaryKey : secondaryKey;
    const poolKeys = Object.keys(roulettePools || {});
    const places = [...(roulettePools.places || []), ...rouletteExt.places];
    const poseKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('Poses'));
    const ruleKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('es') && k !== poseKey && !k.endsWith('ties'));
    const extraKey = poolKeys.find((k) => k.startsWith(prefix) && k.endsWith('ties'));

    const posePool = [...((poseKey && roulettePools[poseKey]) || []), ...(isPrimary ? rouletteExt.primaryPoses : rouletteExt.secondaryPoses)];
    const rulePool = [...((ruleKey && roulettePools[ruleKey]) || []), ...(isPrimary ? rouletteExt.primaryRules : rouletteExt.secondaryRules)];
    const extraPool = [...((extraKey && roulettePools[extraKey]) || []), ...rouletteExt.penalties];

    const randPlace = places[Math.floor(Math.random() * places.length)];
    const randPose = posePool[Math.floor(Math.random() * posePool.length)];
    const randRule = rulePool[Math.floor(Math.random() * rulePool.length)];
    const randExtra = extraPool[Math.floor(Math.random() * extraPool.length)];

    const generatedTitle = isPrimary
      ? `🔞 [${ownerName} 랜덤수치] ${randPlace}`
      : `👑 [${targetName} 랜덤역전] ${randPlace}`;

    setEditTitle(generatedTitle);
    setEditSpace(randPlace);
    setEditLeaderGuide(`[장소: ${randPlace}] ${randPose}`);
    setEditPartnerMission(`[필수 수치 수칙] ${randRule}`);
    setEditTagsStr(isPrimary ? '수치/고수위, 자세유지, 인증샷' : '수치/고수위, 역전, 인증샷');
    setEditPoints(45);
    setEditSteps([
      { id: Date.now() + 1, step_order: 1, instruction: `${randPlace}에서 '${randPose}' 자세를 즉시 취하고 30초간 버틴다.`, requires_photo_auth: false },
      { id: Date.now() + 2, step_order: 2, instruction: `수칙(${randRule})을 지키며 인증샷을 즉시 전송한다.`, requires_photo_auth: true }
    ]);
    setEditPenalty({ title: randExtra.title, description: randExtra.desc });
    setRouletteResultBanner({ place: randPlace, pose: randPose, rule: randRule });

    if (navigator.vibrate) try { navigator.vibrate([80, 60, 140]); } catch (_) {}
  };

  // 실시간 퀵 메시지 발송기
  const handleSendQuickSignal = async (commandMsg) => {
    const trimmed = (commandMsg || '').trim();
    if (!trimmed) return alert('전송할 문구를 입력하거나 선택해주세요.');
    if (!supabase) return;
    try {
      const { error: pulseErr } = await supabase.from('private_sync_store').upsert([{
        key: sk.pulse,
        payload: encryptSecret(JSON.stringify({
          sender: currentUserName,
          targetUser: targetName,
          message: `⚡ [즉석 명령] ${trimmed}`,
          temp: 40.5,
          timestamp: Date.now()
        }))
      }], { onConflict: 'key' });
      if (pulseErr) throw pulseErr;
      if (navigator.vibrate) try { navigator.vibrate([100, 80, 150]); } catch (_) {}
      setCustomInstantCommand('');
      alert(`${targetName} 화면에 [${trimmed}] 즉석 명령이 암호화 전송되었습니다.`);
    } catch (err) {
      alert('즉석 명령 전송 실패: ' + (err?.message || 'DB 오류'));
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !supabase) return;
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `mission_${Date.now()}.${fileExt}`;
      const { error } = await supabase.storage.from(bkt.mission).upload(fileName, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from(bkt.mission).getPublicUrl(fileName);
      setEditImageUrl(publicUrl);
    } catch (err) { alert('이미지 업로드에 실패했습니다: ' + err.message); }
  };

  const handleSaveMission = async () => {
    if (!editTitle.trim()) return alert('제목을 입력해주세요.');
    const targetUUID = toValidUUID(selectedMissionId);
    const parsedTags = editTagsStr.split(',').map((t) => t.trim()).filter(Boolean);

    const updated = missions.map(m => {
      if (m.id === selectedMissionId) {
        return {
          ...m,
          uuid: m.uuid || targetUUID,
          leader_type: resolvedLeaderKey,
          title: editTitle.trim(),
          space: editSpace.trim(),
          tags: parsedTags,
          points: Number(editPoints) || 35,
          leader_guide: editLeaderGuide.trim(),
          partner_mission: editPartnerMission.trim(),
          reference_image_url: unwrapSafeImageUrl(editImageUrl || ''),
          time_limit_sec: editTimeLimit,
          steps: editSteps.map((s, idx) => ({ ...s, step_order: idx + 1 })),
          penalty: editPenalty
        };
      }
      return m;
    });

    setMissions(updated);
    saveEncryptedLocal(updated);

    if (supabase) {
      try {
        await supabase.from(tbl.missionTemplates).upsert([{
          id: selectedMissionId,
          leader_type: resolvedLeaderKey,
          title: encryptSecret(editTitle.trim()),
          space: encryptSecret(editSpace.trim()),
          leader_guide: encryptSecret(editLeaderGuide.trim()),
          partner_mission: encryptSecret(editPartnerMission.trim()),
          reference_image_url: editImageUrl,
          time_limit_sec: editTimeLimit
        }], { onConflict: 'id' });

        await supabase.from(tbl.missionSteps).delete().eq('mission_id', selectedMissionId);
        await supabase.from(tbl.missionSteps).insert(
          editSteps.map((s, i) => ({
            mission_id: selectedMissionId,
            step_order: i + 1,
            instruction: encryptSecret(s.instruction),
            requires_photo_auth: !!s.requires_photo_auth
          }))
        );

        if (editPenalty.title) {
          await supabase.from(tbl.penalty).delete().eq('mission_id', selectedMissionId);
          await supabase.from(tbl.penalty).insert([{
            mission_id: selectedMissionId,
            title: encryptSecret(editPenalty.title),
            description: encryptSecret(editPenalty.description)
          }]);
        }
      } catch (e) {}
    }

    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    alert('수정사항이 암호화 저장되었습니다.');
  };

  const handleCreateNewMission = async () => {
    const newId = generateSafeInt4Id();
    const isPrimaryLead = activeLeaderTab === 'primary';
    const newMission = {
      id: newId,
      uuid: toValidUUID(newId),
      leader_type: resolvedLeaderKey,
      tags: isPrimaryLead ? ['수치/고수위', '인증샷'] : ['수치/고수위', '역전'],
      points: 35,
      title: isPrimaryLead ? `🔞 ${ownerName} 신규 수치 미션` : `👑 ${targetName} 신규 역전 미션`,
      space: '침실',
      leader_guide: '',
      partner_mission: '',
      reference_image_url: '',
      time_limit_sec: 150,
      steps: [{ id: Date.now(), step_order: 1, instruction: '지정된 자세와 미션을 수행하고 인증샷을 전송합니다.', requires_photo_auth: true }],
      penalty: { title: '시간 초과 페널티', description: '' }
    };

    const nextMissions = [...missions, newMission];
    setMissions(nextMissions);
    setSelectedMissionId(newId);
    saveEncryptedLocal(nextMissions);
  };

  const handleDuplicateMission = async (sourceMission) => {
    const newId = generateSafeInt4Id();
    const duplicated = {
      ...sourceMission,
      id: newId,
      uuid: toValidUUID(newId),
      title: `${sourceMission.title} (복제)`
    };
    const nextMissions = [...missions, duplicated];
    setMissions(nextMissions);
    setSelectedMissionId(newId);
    saveEncryptedLocal(nextMissions);
    alert('항목이 복제되었습니다.');
  };

  const handleResetSingleMission = () => {
    const defaultTarget = defaultTemplates.find(t => t.id === selectedMissionId);
    if (!defaultTarget) return alert('사용자 추가 항목입니다. 기본/수치팩 항목만 개별 복원이 가능합니다.');
    if (!window.confirm(`[${defaultTarget.title}] 미션을 기본값으로 되돌리시겠습니까?`)) return;
    const updated = missions.map(m => (m.id === selectedMissionId ? { ...defaultTarget } : m));
    setMissions(updated);
    saveEncryptedLocal(updated);
    syncFormToMission(selectedMissionId, updated);
  };

  const handleResetToDefaultTemplates = async () => {
    if (!window.confirm(`기본 프리셋 + 수치/고수위 16종 확장팩(총 ${defaultTemplates.length}종)을 전체 복원·동기화하시겠습니까?`)) return;
    setMissions(defaultTemplates);
    saveEncryptedLocal(defaultTemplates);
    const first = defaultTemplates.find((m) => m.leader_type === resolvedLeaderKey) || defaultTemplates[0];
    if (first) {
      setSelectedMissionId(first.id);
      syncFormToMission(first.id, defaultTemplates);
    }
    alert(`총 ${defaultTemplates.length}종 미션팩이 복원되었습니다!`);
  };

  const handleDeleteMission = async (idToDelete) => {
    if (!window.confirm('이 프리셋을 삭제하시겠습니까?')) return;
    const filtered = missions.filter(m => m.id !== idToDelete);
    const finalMissions = filtered.length > 0 ? filtered : defaultTemplates;
    setMissions(finalMissions);
    saveEncryptedLocal(finalMissions);
    const nextCandidates = finalMissions.filter(m => m.leader_type === resolvedLeaderKey);
    if (nextCandidates.length > 0) setSelectedMissionId(nextCandidates[0].id);
  };

  const handleRemoveStep = (idxToRemove) => {
    if (editSteps.length <= 1) return alert('최소 1개의 수행 스텝이 필요합니다.');
    setEditSteps(editSteps.filter((_, idx) => idx !== idxToRemove).map((s, i) => ({ ...s, step_order: i + 1 })));
  };

  const handleToggleDispatch = async (forceAction = 'toggle') => {
    const nextStatus = forceAction === 'dispatch' ? true : forceAction === 'revoke' ? false : !isMissionActiveOnPartnerPhone;
    const parsedTags = editTagsStr.split(',').map((t) => t.trim()).filter(Boolean);
    const targetMission = {
      id: selectedMissionId,
      uuid: toValidUUID(selectedMissionId),
      leader_type: resolvedLeaderKey,
      tags: parsedTags,
      points: Number(editPoints) || 35,
      title: editTitle.trim() || '프리셋 알림',
      space: editSpace.trim() || '기본',
      leader_guide: editLeaderGuide.trim(),
      partner_mission: editPartnerMission.trim(),
      reference_image_url: editImageUrl,
      time_limit_sec: editTimeLimit || 120,
      steps: editSteps.map((s, idx) => ({ ...s, step_order: idx + 1 })),
      penalty: editPenalty
    };

    const updatedList = missions.map(m => (m.id === selectedMissionId ? targetMission : m));
    setMissions(updatedList);
    saveEncryptedLocal(updatedList);

    if (navigator.vibrate) try { navigator.vibrate([100, 50, 150]); } catch (e) {}

    if (!nextStatus && nakjangLocked) {
      alert(`🔒 [낙장불입 잠금 중] 미션 회수가 차단되었습니다! (남은 시간: ${nakjangRemainLabel})`);
      return;
    }
    if (nextStatus) {
      await dispatchMissionObject(targetMission, false);
    } else if (supabase) {
      try {
        const nowIso = new Date().toISOString();
        const { error: cloudRevokeErr } = await supabase.from('private_sync_store').upsert([{
          key: CLOUD_ACTIVE_MISSION_KEY,
          payload: encryptSecret(JSON.stringify({ is_active: false, step_status: 'idle', updated_at: nowIso, revokedAt: Date.now(), targetUser: targetName }))
        }], { onConflict: 'key' });
        let legacyRevokeErr = null;
        if (tbl.missionSession) {
          const { error: rErr } = await supabase.from(tbl.missionSession).upsert({
            id: 1,
            is_active: false,
            current_mission_id: null,
            step_status: 'idle',
            current_step_order: 1,
            auth_photo_url: null,
            expires_at: null,
            updated_at: nowIso
          }, { onConflict: 'id' });
          legacyRevokeErr = rErr || null;
        }
        if (liveBusChannelRef?.current) {
          liveBusChannelRef.current.send({
            type: 'broadcast',
            event: 'vault_mission_live',
            payload: encBroadcast({ is_active: false, step_status: 'idle', updated_at: nowIso, targetUser: targetName })
          }).catch(() => {});
        }
        if (cloudRevokeErr && legacyRevokeErr) throw (cloudRevokeErr || legacyRevokeErr);
        if (tbl.missionStatus) {
          try {
            await supabase.from(tbl.missionStatus).upsert({
              id: 1,
              partner_status: 'idle',
              partner_quick_reply: null,
              updated_at: new Date().toISOString()
            }, { onConflict: 'id' });
          } catch (_) {}
        }
        try {
          await saveMissionNegotiation(null);
        } catch (_) {}
        setIsMissionActiveOnPartnerPhone(false);
        setPartnerStatus('unread');
        setPartnerQuickReply('');
        setPartnerAuthPhoto(null);
        setNegotiation(null);
        alert(`미션이 회수되어 ${targetName} 화면에서도 닫혔습니다.`);
      } catch (e) {
        alert('회수 오류: ' + e.message);
      }
    }
  };

  // 현재 편집 중인 미션을 스크래치 복권 카드로 발사
  const handleLaunchScratchFromMission = async () => {
    const card = {
      id: `sc_${Date.now()}`,
      active: true,
      targetUser: targetName,
      badge: '🔞 시크릿 수치 스크래치',
      title: editTitle.trim() || '시크릿 미션',
      body: `${editPartnerMission.trim() || editLeaderGuide.trim()}\n\n📍 장소: ${editSpace || '침실'}\n⏱️ 제한시간: ${editTimeLimit}초`,
      rewardPoints: Number(editPoints) || 40,
      linkedMissionId: selectedMissionId,
      createdAt: new Date().toISOString()
    };
    await saveScratchCard(card);
    if (liveBusChannelRef?.current) { liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_scratch_live', payload: encBroadcast(card) }).catch(() => {}); }
    setActiveScratch(card);
    if (typeof onTriggerNakjangLock === 'function') await onTriggerNakjangLock(`스크래치 복권 발사 (${card.title})`);
    alert(`🎟️ [${card.title}] 스크래치 복권 카드가 ${targetName} 화면에 발사되었습니다!`);
  };

  const handleLaunchScratchPreset = async (preset) => {
    const card = {
      ...preset,
      id: `sc_${Date.now()}`,
      active: true,
      targetUser: targetName,
      createdAt: new Date().toISOString()
    };
    await saveScratchCard(card);
    if (liveBusChannelRef?.current) { liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_scratch_live', payload: encBroadcast(card) }).catch(() => {}); }
    setActiveScratch(card);
    if (typeof onTriggerNakjangLock === 'function') await onTriggerNakjangLock(`스크래치 카드 발사 (${card.title})`);
    alert(`🎟️ [${card.title}] 스크래치 카드가 ${targetName}에게 발사되었습니다!`);
  };

  const handleClearScratch = async () => {
    if (nakjangLocked) return alert(`🔒 [낙장불입 잠금 중] 스크래치 회수가 차단되었습니다! (남은 시간: ${nakjangRemainLabel})`);
    await saveScratchCard({ active: false, clearedAt: new Date().toISOString() });
    if (liveBusChannelRef?.current) { liveBusChannelRef.current.send({ type: 'broadcast', event: 'vault_scratch_live', payload: encBroadcast({ active: false, targetUser: targetName }) }).catch(() => {}); }
    setActiveScratch(null);
    alert('발사 중이던 스크래치 카드를 회수했습니다.');
  };

  // 협상 요청(타이머 연장 +60초 / 면제권 스킵) 승인·거절 처리
  const handleResolveNegotiation = async (approved) => {
    if (!negotiation) return;
    const isSkip = negotiation.type === 'skip_pass';
    const nextNeg = {
      ...negotiation,
      status: approved ? 'approved' : 'rejected',
      resolvedAt: Date.now()
    };
    await saveMissionNegotiation(nextNeg);
    setNegotiation(null);

    if (approved && isSkip) {
      // 면제권 스킵 승인 -> 포인트 80P 차감 + 세션 완료 + 히스토리 기록
      const nextW = await awardMissionPoints(-80, { won: false, skipped: true });
      setWallet(nextW);
      const nextH = await appendMissionHistory({
        title: editTitle || '미션',
        space: editSpace,
        leader: activeLeaderTab,
        status: 'skipped',
        pointsDelta: -80
      });
      setHistoryList(nextH);
      if (supabase && tbl.missionSession) {
        await supabase.from(tbl.missionSession).update({
          step_status: 'completed',
          updated_at: new Date().toISOString()
        }).eq('id', 1);
      }
      alert('🛡️ 면제권 스킵을 승인했습니다 (-80P 차감, 미션 완료 처리).');
    } else if (approved && !isSkip) {
      alert('⏱️ +60초 타이머 연장을 승인했습니다! 상대방 타이머에 즉시 추가됩니다.');
    } else {
      alert('요청을 거절했습니다. (상대방 화면에 거절 알림 전송됨)');
    }
  };

  // 인증샷 승인/반려 + 포인트 자동 적립 + 기록장 자동 저장 + 연속 코스 다음 미션 예약
  const handleApprovePhoto = async (isApproved) => {
    if (!supabase) return;
    try {
      const { data: session } = await supabase.from(tbl.missionSession).select('*').eq('id', 1).maybeSingle();
      if (!session) return;

      const rawUuid = String(session.current_mission_id || '');
      const numericMissionId = rawUuid.startsWith('00000000-0000-4000-a000-')
        ? parseInt(rawUuid.replace('00000000-0000-4000-a000-', ''), 16)
        : Number(rawUuid) || selectedMissionId;

      const activeMissionObj = missions.find(m => m.id === numericMissionId) || missions.find(m => m.id === selectedMissionId);
      const totalStepsCount = activeMissionObj?.steps?.length || 2;
      const rewardPts = Number(activeMissionObj?.points) || 35;

      const nextStep = (session.current_step_order || 1) + 1;
      const isLast = nextStep > totalStepsCount;

      if (isApproved && session.auth_photo_url) {
        const decUrl = decryptSecret(session.auth_photo_url);
        const fileNameMatch = decUrl.match(/\/([^/?#]+)(?:\?|#|$)/);
        if (fileNameMatch && fileNameMatch[1]) {
          const targetFile = fileNameMatch[1];
          [bkt.auth, bkt.mission, bkt.chat].filter(Boolean).forEach(bName => {
            Promise.resolve(supabase.storage.from(bName).remove([targetFile])).catch(() => {});
          });
        }
      }

      const nextStepStatus = isApproved ? (isLast ? 'completed' : 'acting') : 'failed';
      const nextStepOrder = isApproved && !isLast ? nextStep : (session.current_step_order || 1);
      const nextPhotoUrl = isApproved ? null : session.auth_photo_url;
      const nowIso = new Date().toISOString();

      if (tbl.missionSession) {
        await supabase.from(tbl.missionSession).update({
          step_status: nextStepStatus,
          current_step_order: nextStepOrder,
          auth_photo_url: nextPhotoUrl,
          updated_at: nowIso
        }).eq('id', 1);
      }
      try {
        const { data: cmRow } = await supabase.from('private_sync_store').select('payload').eq('key', CLOUD_ACTIVE_MISSION_KEY).maybeSingle();
        if (cmRow?.payload) {
          const cmObj = JSON.parse(decryptSecret(cmRow.payload));
          await supabase.from('private_sync_store').upsert([{
            key: CLOUD_ACTIVE_MISSION_KEY,
            payload: encryptSecret(JSON.stringify({
              ...cmObj,
              step_status: nextStepStatus,
              current_step_order: nextStepOrder,
              auth_photo_url: nextPhotoUrl,
              updated_at: nowIso
            }))
          }], { onConflict: 'key' });
        }
      } catch (_) {}

      if (isApproved) {
        setPartnerAuthPhoto(null);
        supabase.from('private_sync_store').upsert([{ key: CLOUD_ACTIVE_MISSION_PHOTO_KEY, payload: '' }], { onConflict: 'key' }).then(() => {}).catch(() => {});
        if (isLast) {
          const nextW = await awardMissionPoints(rewardPts, { won: true });
          setWallet(nextW);
          const nextH = await appendMissionHistory({
            title: activeMissionObj?.title || editTitle,
            space: activeMissionObj?.space || editSpace,
            leader: activeMissionObj?.leader_type === secondaryKey ? 'secondary' : 'primary',
            status: 'completed',
            durationSec: activeMissionObj?.time_limit_sec || 120,
            pointsDelta: rewardPts
          });
          setHistoryList(nextH);

          // 연속 코스 다음 미션 자동 예약 발동
          if (courseState?.active && Array.isArray(courseState.queue)) {
            const nextIdx = (Number(courseState.currentIndex) || 0) + 1;
            if (nextIdx < courseState.queue.length) {
              const nextItem = missions.find((m) => m.id === courseState.queue[nextIdx].id);
              const delayMs = Math.max(0, (Number(courseState.intervalMin) || 0) * 60 * 1000);
              const updatedCrs = { ...courseState, currentIndex: nextIdx };
              setCourseState(updatedCrs);
              await saveMissionCourse(updatedCrs);
              if (nextItem) {
                setTimeout(() => {
                  dispatchMissionObject(nextItem, true);
                }, Math.min(delayMs, 600000));
                alert(`🎉 완료! +${rewardPts}P 적립 (${nextW.streak}연승). 코스 다음 미션 [${nextItem.title}]가 ${courseState.intervalMin}분 후 자동 발동됩니다!`);
                return;
              }
            } else {
              const finishedCrs = { ...courseState, active: false };
              setCourseState(finishedCrs);
              await saveMissionCourse(finishedCrs);
            }
          }

          alert(`🎉 모든 단계 완료! +${rewardPts}P 적립 (현재 ${nextW.points}P · ${nextW.streak}연승)`);
        } else {
          alert(`Step ${session.current_step_order} 인증 승인! 다음 단계(Step ${nextStep})로 진행됩니다.`);
        }
      } else {
        const nextW = await awardMissionPoints(0, { won: false });
        setWallet(nextW);
        const nextH = await appendMissionHistory({
          title: activeMissionObj?.title || editTitle,
          space: activeMissionObj?.space || editSpace,
          leader: activeMissionObj?.leader_type === secondaryKey ? 'secondary' : 'primary',
          status: 'failed',
          pointsDelta: 0
        });
        setHistoryList(nextH);
        alert("반려(재확인/페널티) 처리되었으며 기록장에 저장되었습니다.");
      }
    } catch (e) {
      alert("승인 처리 중 오류 발생: " + e.message);
    }
  };

  // 암호화 클라우드 연속 코스 프리셋 1클릭 큐 적용
  const handleApplyCoursePreset = async (preset) => {
    if (!preset || !Array.isArray(preset.missions) || preset.missions.length === 0) return;
    let working = [...missions];
    const nextQueue = [];
    let nextId = Math.max(350, ...working.map((m) => Number(m.id) || 0)) + 1;

    preset.missions.forEach((cm, idx) => {
      const cleanKey = String(cm.title || '').slice(0, 12);
      let found = working.find((m) => m.title === cm.title || (cleanKey && String(m.title || '').includes(cleanKey) && m.leader_type === secondaryKey));
      if (!found) {
        const nid = nextId++;
        found = {
          id: nid,
          uuid: toValidUUID(nid),
          leader_type: secondaryKey,
          tags: ['역전', '연속코스'],
          points: Number(cm.points) || 55,
          title: cm.title,
          space: '실내',
          leader_guide: `${targetName} 주도 코스 ${idx + 1}단계 지령: ${cm.body}`,
          partner_mission: cm.body,
          reference_image_url: '',
          time_limit_sec: Number(cm.timeLimit) || 180,
          steps: [
            { id: nid * 10 + 1, step_order: 1, instruction: cm.body, requires_photo_auth: true }
          ],
          penalty: reversePenaltiesMap.time_over_basic || { title: '시간 초과', description: '지정 시간 내 미완료 시 재도전' }
        };
        working.push(found);
      }
      nextQueue.push({ id: found.id, title: found.title });
    });

    if (working.length !== missions.length) {
      setMissions(working);
      try { saveEncryptedLocal(working); } catch (_) {}
    }
    setCourseQueue(nextQueue);
    setCourseIntervalMin(Number(preset.intervalMin) || 3);
    alert(`[${preset.name}] ${nextQueue.length}단계가 시퀀서 큐에 세팅되었습니다.`);
  };

  // 코스 관리 핸들러
  const handleStartCourse = async () => {
    if (courseQueue.length === 0) return alert('코스에 최소 1개 이상의 미션을 추가하세요.');
    const crs = {
      active: true,
      queue: courseQueue,
      intervalMin: Number(courseIntervalMin) || 0,
      scheduledAt: scheduledAt || '',
      currentIndex: 0,
      dispatchedFirst: !scheduledAt
    };
    setCourseState(crs);
    await saveMissionCourse(crs);
    if (!scheduledAt) {
      const first = missions.find((m) => m.id === courseQueue[0].id);
      if (first) await dispatchMissionObject(first, false);
    } else {
      alert(`⏰ [${new Date(scheduledAt).toLocaleString('ko-KR')}]에 코스 1번 미션이 자동 발동되도록 예약되었습니다!`);
    }
  };

  const handleStopCourse = async () => {
    if (nakjangLocked) return alert(`🔒 [낙장불입 잠금 중] 연속 코스 중지가 차단되었습니다! (남은 시간: ${nakjangRemainLabel})`);
    const off = { active: false, queue: courseQueue, intervalMin: courseIntervalMin, scheduledAt: '' };
    setCourseState(off);
    setScheduledAt('');
    await saveMissionCourse(off);
    alert('연속 코스/예약 발동이 중지되었습니다.');
  };

  // 쿠폰 · 포인트 지갑 관리 핸들러
  const handleAdjustPoints = async (delta) => {
    const next = { ...wallet, points: Math.max(0, (Number(wallet.points) || 0) + delta) };
    setWallet(next);
    await saveRewardWallet(next);
  };

  const handleAddCoupon = async () => {
    if (!newCouponTitle.trim()) return alert('쿠폰 이름을 입력하세요.');
    const cp = {
      id: `cp_${Date.now()}`,
      title: newCouponTitle.trim(),
      desc: newCouponDesc.trim() || '사용 요청 시 즉시 이행',
      cost: Math.max(10, Number(newCouponCost) || 50),
      badge: '🎟️ 커스텀'
    };
    const next = { ...wallet, coupons: [cp, ...(wallet.coupons || [])] };
    setWallet(next);
    await saveRewardWallet(next);
    setNewCouponTitle('');
    setNewCouponDesc('');
  };

  const handleDeleteCoupon = async (cpId) => {
    const next = { ...wallet, coupons: (wallet.coupons || []).filter((c) => c.id !== cpId) };
    setWallet(next);
    await saveRewardWallet(next);
  };

  const handleResolveRedemption = async (redId, nextStatus) => {
    const next = {
      ...wallet,
      redemptions: (wallet.redemptions || []).map((r) => (r.id === redId ? { ...r, status: nextStatus, resolvedAt: new Date().toISOString() } : r))
    };
    setWallet(next);
    await saveRewardWallet(next);
  };

  const handleTabSwitch = (newTab) => {
    setActiveLeaderTab(newTab);
    const targetKey = newTab === 'primary' ? primaryKey : secondaryKey;
    const firstTarget = missions.find(m => m.leader_type === targetKey);
    if (firstTarget) {
      setSelectedMissionId(firstTarget.id);
      syncFormToMission(firstTarget.id, missions);
    }
  };

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return missions.filter(m => {
      if (m.leader_type !== resolvedLeaderKey) return false;
      if (selectedTag !== '전체') {
        const tags = Array.isArray(m.tags) ? m.tags : [];
        if (!tags.includes(selectedTag)) return false;
      }
      if (q) {
        const hay = `${m.title || ''} ${m.space || ''} ${m.leader_guide || ''} ${m.partner_mission || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [missions, resolvedLeaderKey, selectedTag, searchQuery]);

  const instantCommandsList = useMemo(() => {
    const dbCmds = activeLeaderTab === 'primary'
      ? (instantCmdPresets[primaryKey] || [])
      : (instantCmdPresets[secondaryKey] || []);
    const spicyCmds = activeLeaderTab === 'primary' ? instantCmdExt.primary : instantCmdExt.secondary;
    return Array.from(new Set([...spicyCmds, ...dbCmds]));
  }, [activeLeaderTab, instantCmdPresets, instantCmdExt, primaryKey, secondaryKey]);

  const primaryCount = useMemo(() => missions.filter((m) => m.leader_type === primaryKey).length, [missions, primaryKey]);
  const secondaryCount = useMemo(() => missions.filter((m) => m.leader_type === secondaryKey).length, [missions, secondaryKey]);
  const pendingRedemptions = (wallet.redemptions || []).filter((r) => r.status === 'pending');

  if (!isOwner) return null;

  if (panicMode) {
    return (
      <div className="w-full max-w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-6 text-zinc-800 dark:text-zinc-200 shadow-xl select-none font-sans text-xs box-border overflow-hidden">
        <div className="flex justify-between items-center border-b border-zinc-200 dark:border-zinc-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-base">📖</span>
            <h2 className="text-sm font-black text-zinc-900 dark:text-white">매일 성경 묵상 및 기도 일지</h2>
          </div>
          <button
            onClick={() => setPanicMode(false)}
            className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-500 text-[11px] font-mono cursor-pointer"
          >
            복귀 (ESC)
          </button>
        </div>
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-800/40">
          <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">[오늘의 말씀] 시편 23편 1절</span>
          <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">"여호와는 나의 목자시니 내게 부족함이 없으리로다."</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full bg-[#07080B] border border-rose-950/80 rounded-2xl sm:rounded-3xl p-3 sm:p-5 text-zinc-200 shadow-2xl select-none font-sans text-xs box-border overflow-x-hidden animate-fade-in">

      {/* 상단 헤더 & 4대 기능 서브 탭 */}
      <div className="flex flex-col gap-3 border-b border-rose-950/60 pb-3.5 mb-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e] shrink-0 animate-ping" />
              <span className="font-mono font-black text-xs sm:text-sm text-rose-500 tracking-wider truncate">
                SPICY MISSION &amp; REWARD STUDIO
              </span>
            </div>
            <span className="text-[10.5px] text-zinc-400 block mt-0.5">
              {partnerBusOnline ? `🟢 ${targetName} 수신기 연결됨` : `⚪ ${targetName} 오프라인(접속시 팝업)`} · 💎 {wallet.points}P · 🔥 {wallet.streak}연승
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleSpinRandomPreset}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-600 hover:brightness-110 text-white font-black text-[11px] shadow-[0_0_16px_rgba(225,29,72,0.45)] cursor-pointer active:scale-95 transition-all shrink-0"
            >
              🎲 랜덤 수치 조합
            </button>
            <button
              onClick={handleLaunchScratchFromMission}
              className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] cursor-pointer active:scale-95 transition-all shrink-0"
              title="현재 편집 중인 미션을 긁어서 확인하는 스크래치 복권 카드로 발사"
            >
              🎟️ 스크래치 발사
            </button>
          </div>
        </div>

        {/* 4개 서브 섹션 네비게이션 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[
            { id: 'editor', label: `🔥 미션·수치팩 (${missions.length})` },
            { id: 'course', label: `🎟️ 스크래치·코스${courseState?.active ? ' ●' : ''}` },
            { id: 'wallet', label: `💎 지갑·쿠폰${pendingRedemptions.length ? ` (${pendingRedemptions.length})` : ''}` },
            { id: 'history', label: `📊 기록장 (${historyList.length})` }
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setSubSection(tb.id)}
              className={`py-2 px-2 rounded-xl text-[11px] font-black border cursor-pointer transition-all truncate ${
                subSection === tb.id
                  ? 'bg-rose-600/25 border-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.25)]'
                  : 'bg-black/40 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {/* 🚨 상대방 연장/스킵 협상 실시간 요청 배너 */}
        {negotiation && negotiation.status === 'pending' && (
          <div className="p-3 rounded-xl bg-amber-950/60 border-2 border-amber-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-pulse">
            <div className="space-y-0.5">
              <span className="text-[10.5px] font-mono font-black text-amber-300 uppercase block">
                ⚡ {targetName} 실시간 협상 요청 도착!
              </span>
              <p className="text-[12px] font-black text-white">
                {negotiation.type === 'skip_pass'
                  ? '🛡️ 면제권(-80P)으로 이번 미션 스킵을 요청했습니다.'
                  : '⏱️ 제한시간 +60초 연장을 요청했습니다.'}
              </p>
              {negotiation.note && <p className="text-[11px] text-amber-200">"{negotiation.note}"</p>}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleResolveNegotiation(true)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] cursor-pointer"
              >
                ✓ 승인
              </button>
              <button
                type="button"
                onClick={() => handleResolveNegotiation(false)}
                className="px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-black text-[11px] cursor-pointer"
              >
                ✕ 거절
              </button>
            </div>
          </div>
        )}

        {/* 활성 미션 라이브 상태 + 상대방 빠른 응답(partner_quick_reply) 실시간 표시 */}
        {isMissionActiveOnPartnerPhone && (
          <div className="p-3.5 rounded-xl border border-rose-600 bg-rose-950/25 flex flex-col gap-2.5">
            <div className="flex justify-between items-center gap-2">
              <span className="font-black text-rose-400 uppercase text-[11px]">PARTNER LIVE STATUS</span>
              <span className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${partnerStatus === 'pending_approval' ? 'bg-amber-600 text-white animate-bounce' : 'bg-zinc-800 text-zinc-300'}`}>
                {partnerStatus === 'pending_approval' ? '📸 인증샷 도착 (확인 필요)' : partnerStatus === 'completed' ? '완료됨' : partnerStatus === 'failed' ? '시간 초과 / 반려' : '수행 중'}
              </span>
            </div>

            {partnerQuickReply && (
              <div className="px-3 py-2 rounded-lg bg-black/60 border border-rose-500/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[9.5px] font-mono text-rose-400 block">💬 {targetName} 마지막 빠른 응답</span>
                  <span className="text-[12px] font-black text-white break-keep">{partnerQuickReply}</span>
                </div>
                {partnerQuickReplyAt && (
                  <span className="text-[9.5px] font-mono text-zinc-500 shrink-0">
                    {new Date(partnerQuickReplyAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            )}

            {partnerStatus === 'pending_approval' && (
              <div className="flex flex-col gap-2">
                {partnerAuthPhoto ? (
                  <img
                    src={partnerAuthPhoto}
                    alt="첨부 사진"
                    onClick={() => setInspectPhotoModal(true)}
                    onError={() => fetchTemplates()}
                    className="w-full max-h-64 object-cover rounded-lg border border-white/20 cursor-pointer hover:opacity-90 bg-black/50"
                    title="클릭하여 확대 확인"
                  />
                ) : (
                  <div className="w-full py-8 rounded-lg border border-white/15 bg-black/40 text-center text-[11px] text-amber-200 animate-pulse">
                    🔐 암호화 인증샷 복호화 로딩 중...
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => handleApprovePhoto(true)} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-lg cursor-pointer">
                    ✓ 승인 (+{editPoints}P &amp; 다음 단계)
                  </button>
                  <button onClick={() => handleApprovePhoto(false)} className="flex-1 py-2 bg-red-800 hover:bg-red-700 text-white font-bold rounded-lg border border-red-500 cursor-pointer">
                    ✕ 반려 (페널티)
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-[10px] border-t border-rose-900/40 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-zinc-400 font-mono">자동 만료:</span>
                <select
                  value={missionTtlHours}
                  onChange={e => setMissionTtlHours(Number(e.target.value))}
                  className="bg-black border border-rose-900/60 rounded px-1.5 py-0.5 text-rose-300 font-mono outline-none cursor-pointer"
                >
                  <option value="1">1시간 후</option>
                  <option value="3">3시간 후</option>
                  <option value="6">6시간 후</option>
                  <option value="0">무제한</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => handleToggleDispatch('revoke')}
                className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-black cursor-pointer"
              >
                즉시 회수 ⏹
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* SUB-TAB 1: 미션 편집 · 수치/고수위 팩 · 즉석 명령                  */}
      {/* ================================================================= */}
      {subSection === 'editor' && (
        <div className="space-y-3">
          {rouletteResultBanner && (
            <div className="p-3 rounded-xl bg-gradient-to-r from-fuchsia-950/60 via-rose-950/60 to-black border border-fuchsia-500/50 flex flex-col gap-1 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-black text-fuchsia-300">🎲 랜덤 수치 조합이 아래 편집창에 입력되었습니다.</span>
                <button onClick={() => setRouletteResultBanner(null)} className="text-[10px] text-zinc-400 hover:text-white cursor-pointer">✕</button>
              </div>
              <p className="text-[11px] text-white font-bold">• 장소: <span className="text-amber-300">{rouletteResultBanner.place}</span> / 자세: <span className="text-rose-300">{rouletteResultBanner.pose}</span></p>
              <p className="text-[10.5px] text-fuchsia-200">• 수치 수칙: {rouletteResultBanner.rule}</p>
            </div>
          )}

          {/* 실시간 즉석 명령 바 */}
          <div className="flex flex-col gap-1.5 bg-black/50 p-2.5 rounded-xl border border-rose-950/60">
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar py-0.5">
              <span className="text-[10px] font-mono font-black text-rose-400 shrink-0 mr-1">
                ⚡ {activeLeaderTab === 'primary' ? `${ownerName}➔${targetName}` : `${targetName}➔${ownerName}`} 즉석 명령:
              </span>
              {instantCommandsList.map((cmd, cIdx) => (
                <button
                  key={cIdx}
                  onClick={() => handleSendQuickSignal(cmd)}
                  className="px-2.5 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  "{cmd}"
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 pt-1 border-t border-white/5">
              <input
                type="text"
                value={customInstantCommand}
                onChange={(e) => setCustomInstantCommand(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSendQuickSignal(customInstantCommand); }}
                placeholder="상대방 화면 상단에 보낼 직설적 즉석 명령을 입력하세요..."
                className="flex-1 bg-black border border-rose-900/60 rounded-lg px-2.5 py-1 text-[11px] text-white outline-none focus:border-rose-500 select-text"
              />
              <button onClick={() => handleSendQuickSignal(customInstantCommand)} className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] shrink-0 cursor-pointer">
                즉시 발송 ⚡
              </button>
            </div>
          </div>

          {/* 제어 액션 3버튼 */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 w-full">
            <button onClick={() => setPanicMode(true)} className="py-2 px-2.5 rounded-xl border border-emerald-900/60 bg-emerald-950/40 hover:bg-emerald-900/80 text-emerald-300 font-bold text-[11px] cursor-pointer text-center truncate">
              화면 전환 (ESC)
            </button>
            <button onClick={() => setTestPreviewActive(!testPreviewActive)} className="py-2 px-2.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-zinc-300 font-bold text-[11px] cursor-pointer text-center truncate">
              {testPreviewActive ? '✕ 시뮬 닫기' : '📱 수신 화면 미리보기'}
            </button>
            <button
              onClick={() => handleToggleDispatch('dispatch')}
              className="col-span-2 sm:col-auto flex-1 py-2.5 px-4 rounded-xl font-black text-[11.5px] transition-all cursor-pointer shadow-md flex items-center justify-center gap-1.5 bg-gradient-to-r from-rose-700 to-red-700 hover:from-rose-600 text-white border border-rose-500/50"
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${isMissionActiveOnPartnerPhone ? 'bg-amber-300 animate-ping' : 'bg-rose-300'}`} />
              {`[${editTitle.slice(0, 18)}...] ${targetName}에게 즉시 발동`}
            </button>
            {isMissionActiveOnPartnerPhone && (
              <button
                onClick={() => handleToggleDispatch('revoke')}
                className="col-span-2 sm:col-auto py-2.5 px-3 rounded-xl font-black text-[11px] bg-amber-600 hover:bg-amber-500 text-white cursor-pointer shrink-0"
              >
                회수 ⏹
              </button>
            )}
          </div>

          {testPreviewActive && (
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-rose-950/80 via-black to-slate-900 border border-rose-500/60 shadow-lg animate-fade-in">
              <div className="flex items-center justify-between border-b border-rose-800/40 pb-1.5 mb-2">
                <span className="text-[10.5px] font-black text-rose-300">수신 화면 시뮬레이션 (+{editPoints}P 보상)</span>
                <span className="text-[9.5px] font-mono text-zinc-400">PREVIEW</span>
              </div>
              <h4 className="text-xs font-black text-white">{editTitle || '제목 없음'}</h4>
              <span className="text-[10px] font-mono text-rose-400 block mb-2">📍 {editSpace || '장소 미지정'} · ⏳ {editTimeLimit}초</span>
              <div className="p-2.5 bg-black/60 rounded-xl border border-white/10 space-y-1.5">
                <p className="text-[11px] text-rose-100 leading-relaxed whitespace-pre-wrap">{editPartnerMission || '내용 없음'}</p>
                <p className="text-[10.5px] text-zinc-400 leading-relaxed whitespace-pre-wrap border-t border-white/5 pt-1.5">{editLeaderGuide || ''}</p>
              </div>
            </div>
          )}

          {/* 주도권 탭 스위치 */}
          <div className="grid grid-cols-2 gap-1.5 w-full">
            <button
              onClick={() => handleTabSwitch('primary')}
              className={`py-2.5 px-2 rounded-xl font-black text-[11px] sm:text-xs transition-all cursor-pointer border text-center truncate ${
                activeLeaderTab === 'primary'
                  ? 'bg-rose-950 text-white border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
                  : 'bg-[#101217] text-zinc-500 border-zinc-900 hover:text-zinc-300'
              }`}
            >
              🔥 {ownerName} 주도 · 수치팩 ({primaryCount}종)
            </button>
            <button
              onClick={() => handleTabSwitch('secondary')}
              className={`py-2.5 px-2 rounded-xl font-black text-[11px] sm:text-xs transition-all cursor-pointer border text-center truncate ${
                activeLeaderTab === 'secondary'
                  ? 'bg-fuchsia-950 text-white border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.35)]'
                  : 'bg-[#101217] text-zinc-500 border-zinc-900 hover:text-zinc-300'
              }`}
            >
              👑 {targetName} 역전 · 주도팩 ({secondaryCount}종)
            </button>
          </div>

          {/* 검색 + 태그 필터 바 */}
          <div className="flex flex-col sm:flex-row gap-2 bg-[#0D1017] p-2.5 rounded-xl border border-white/5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 미션 제목 · 장소 · 키워드 검색..."
              className="sm:w-52 px-2.5 py-1.5 rounded-lg bg-black border border-white/10 text-[11px] text-white outline-none focus:border-rose-500 select-text"
            />
            <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar flex-1">
              {TAG_FILTERS.map((tg) => (
                <button
                  key={tg}
                  type="button"
                  onClick={() => setSelectedTag(tg)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                    selectedTag === tg
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-black/50 border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  #{tg}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full box-border">
            {/* 좌측: 미션 목록 */}
            <div className="space-y-2 w-full min-w-0">
              <div className="flex justify-between items-center px-1">
                <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase">
                  목록 ({filteredMissions.length}개)
                </span>
                <div className="flex items-center gap-2">
                  <button onClick={handleResetToDefaultTemplates} className="text-[10px] text-amber-400 hover:text-white cursor-pointer underline font-bold">
                    전체 복원
                  </button>
                  <button onClick={handleCreateNewMission} className="text-[10px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer">
                    + 새 미션
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[260px] sm:max-h-[580px] overflow-y-auto hide-scrollbar w-full">
                {filteredMissions.map(m => {
                  const isSelected = selectedMissionId === m.id;
                  const inCourse = courseQueue.some((c) => c.id === m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={() => {
                        setSelectedMissionId(m.id);
                        syncFormToMission(m.id, missions);
                      }}
                      className={`p-2.5 rounded-xl border transition-all cursor-pointer flex justify-between items-center w-full box-border ${
                        isSelected
                          ? 'bg-rose-950/60 border-rose-500 text-white shadow-md'
                          : 'bg-[#0E1015] border-zinc-900 text-zinc-400 hover:border-zinc-700'
                      }`}
                    >
                      <div className="min-w-0 flex-1 pr-1.5">
                        <span className="font-bold text-xs truncate block">{m.title}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[9.5px] font-mono text-zinc-500 truncate">{m.space || '장소 미정'}</span>
                          <span className="text-[9px] font-mono text-amber-400 shrink-0">+{m.points || 35}P</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (inCourse) setCourseQueue((prev) => prev.filter((c) => c.id !== m.id));
                            else if (courseQueue.length < 4) setCourseQueue((prev) => [...prev, { id: m.id, title: m.title }]);
                            else alert('연속 코스는 최대 4개까지 담을 수 있습니다.');
                          }}
                          className={`text-[10px] px-1.5 py-0.5 rounded font-bold cursor-pointer ${inCourse ? 'bg-amber-600 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'}`}
                          title="연속 코스에 추가/제거"
                        >
                          {inCourse ? '코스✓' : '+코스'}
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDuplicateMission(m); }} className="text-zinc-500 hover:text-white text-xs px-0.5 cursor-pointer" title="복제">📋</button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteMission(m.id); }} className="text-zinc-500 hover:text-red-400 text-xs px-0.5 cursor-pointer" title="삭제">✕</button>
                      </div>
                    </div>
                  );
                })}
                {filteredMissions.length === 0 && (
                  <div className="py-8 text-center text-zinc-500 text-[11px]">조건에 맞는 미션이 없습니다.</div>
                )}
              </div>
            </div>

            {/* 우측: 미션 상세 편집기 */}
            <div className="md:col-span-2 bg-[#090A0E] border border-rose-950/80 rounded-2xl p-3.5 sm:p-4 flex flex-col gap-2.5 w-full min-w-0 box-border overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-[11px] font-black text-rose-400">
                  선택된 미션 편집기 ({activeLeaderTab === 'primary' ? `${ownerName} 주도` : `${targetName} 역전`})
                </span>
                <button onClick={handleResetSingleMission} className="text-[10px] text-zinc-400 hover:text-amber-300 underline cursor-pointer">
                  ↺ 기본값 복원
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 bg-rose-950/20 border border-rose-900/50 rounded-xl">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-rose-400">제한시간 (초)</span>
                  <input type="number" value={editTimeLimit} onChange={e => setEditTimeLimit(Number(e.target.value))} className="px-2 py-1 bg-black border border-rose-500/50 text-white rounded font-mono font-bold text-right" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-amber-400">완료 보상 포인트</span>
                  <input type="number" value={editPoints} onChange={e => setEditPoints(Number(e.target.value))} className="px-2 py-1 bg-black border border-amber-500/50 text-amber-300 rounded font-mono font-bold text-right" />
                </div>
                <div className="col-span-2 sm:col-span-1 flex flex-col justify-between gap-1">
                  <span className="text-[10px] font-bold text-zinc-400">참고 이미지</span>
                  <div className="flex items-center gap-1">
                    {editImageUrl && <button onClick={() => setEditImageUrl('')} className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-[10px] cursor-pointer">삭제</button>}
                    <label className="flex-1 text-center bg-rose-900 hover:bg-rose-800 text-white px-2 py-1 rounded text-[10px] font-bold cursor-pointer">
                      업로드 <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              {editImageUrl && <img src={editImageUrl} alt="가이드" className="h-24 w-auto object-cover rounded border border-rose-500/50 self-start" />}

              <div className="flex flex-col sm:flex-row gap-2">
                <input type="text" placeholder="미션 제목..." value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/15 text-white text-xs font-bold outline-none focus:border-rose-500 select-text" />
                <input type="text" placeholder="장소..." value={editSpace} onChange={(e) => setEditSpace(e.target.value)} className="sm:w-44 px-3 py-2 rounded-xl bg-black border border-white/15 text-white text-xs outline-none focus:border-rose-500 select-text" />
              </div>

              <input type="text" placeholder="태그 (쉼표 구분: 수치/고수위, 인증샷, 자세유지)" value={editTagsStr} onChange={(e) => setEditTagsStr(e.target.value)} className="w-full px-3 py-1.5 rounded-xl bg-black border border-white/10 text-[11px] text-rose-200 outline-none focus:border-rose-500 select-text" />

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-black text-rose-400 font-mono">
                  {activeLeaderTab === 'primary' ? `🔥 [${ownerName} 주도 디렉팅]` : `👑 [${targetName} 주도 디렉팅]`}
                </label>
                <textarea rows={3} value={editLeaderGuide} onChange={(e) => setEditLeaderGuide(e.target.value)} className="w-full p-2.5 rounded-xl bg-black border border-white/15 text-zinc-100 text-xs leading-relaxed outline-none resize-y focus:border-rose-500 select-text" />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-black text-indigo-400 font-mono">
                  {activeLeaderTab === 'primary' ? `🙇‍♀️ [${targetName} 직접 수행 미션]` : `🙇‍♂️ [${ownerName} 직접 수행 미션]`}
                </label>
                <textarea rows={3} value={editPartnerMission} onChange={(e) => setEditPartnerMission(e.target.value)} className="w-full p-2.5 rounded-xl bg-black border border-white/15 text-zinc-100 text-xs leading-relaxed outline-none resize-y focus:border-indigo-500 select-text" />
              </div>

              <div className="flex flex-col gap-2 p-3 bg-zinc-900/90 border border-zinc-700 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-400 text-[11px]">단계별 수행 스텝</span>
                  <button onClick={() => setEditSteps([...editSteps, { id: Date.now(), step_order: editSteps.length + 1, instruction: '', requires_photo_auth: true }])} className="px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 font-bold text-[10px] cursor-pointer">
                    + 스텝 추가
                  </button>
                </div>
                {editSteps.map((step, idx) => (
                  <div key={step.id || idx} className="flex flex-col gap-1.5 p-2.5 bg-black rounded-lg border border-white/10">
                    <div className="flex justify-between items-center">
                      <span className="text-rose-400 font-mono font-black text-[10.5px]">STEP {idx + 1}</span>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1 text-[10px] text-amber-300 font-bold cursor-pointer">
                          <input type="checkbox" checked={!!step.requires_photo_auth} onChange={e => { const ns = [...editSteps]; ns[idx].requires_photo_auth = e.target.checked; setEditSteps(ns); }} /> 사진 인증 필수
                        </label>
                        {editSteps.length > 1 && <button onClick={() => handleRemoveStep(idx)} className="text-[10px] text-zinc-500 hover:text-red-400 font-bold cursor-pointer">삭제 ✕</button>}
                      </div>
                    </div>
                    <textarea rows={2} value={step.instruction} onChange={e => { const ns = [...editSteps]; ns[idx].instruction = e.target.value; setEditSteps(ns); }} className="bg-zinc-950/80 border border-zinc-800 rounded p-2 text-white outline-none resize-y text-[11px] select-text" />
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-1.5 p-3 bg-red-950/25 border border-red-900/60 rounded-xl">
                <span className="font-bold text-red-400 text-[11px]">시간 초과 / 실패 시 페널티</span>
                {Object.keys(reversePenaltiesMap).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(reversePenaltiesMap).map(([pk, pv]) => (
                      <button
                        key={pk}
                        type="button"
                        onClick={() => setEditPenalty({ title: pv.title, description: pv.description })}
                        className="px-2 py-0.5 rounded-md bg-red-950/70 hover:bg-red-800/80 border border-red-700/50 text-rose-200 text-[9.5px] font-bold cursor-pointer"
                      >
                        {pv.title}
                      </button>
                    ))}
                  </div>
                )}
                <input type="text" placeholder="페널티 제목..." value={editPenalty.title} onChange={e => setEditPenalty({ ...editPenalty, title: e.target.value })} className="bg-black border border-red-900/80 px-2.5 py-1.5 text-white font-bold rounded outline-none text-[11px] select-text" />
                <textarea rows={2} placeholder="페널티 상세..." value={editPenalty.description} onChange={e => setEditPenalty({ ...editPenalty, description: e.target.value })} className="bg-black border border-red-900/80 p-2 text-white rounded outline-none resize-y text-[11px] select-text" />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-900 gap-2">
                <span className="text-[9.5px] font-mono text-zinc-500">AES-256 E2EE</span>
                <button onClick={handleSaveMission} className="px-5 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 text-white font-black text-xs rounded-xl shadow-md active:scale-95 transition-all cursor-pointer">
                  수정사항 암호화 저장 💾
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 2: 스크래치 복권 발사기 & 연속 미션 코스 · 예약 발동        */}
      {/* ================================================================= */}
      {subSection === 'course' && (
        <div className="space-y-4 animate-fade-in">
          {/* 1) 스크래치 복권 카드 발사기 */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/35 via-black to-rose-950/30 border border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <h4 className="text-[13.5px] font-black text-amber-300">🎟️ 스크래치 복권 미션 카드 (손가락 긁기)</h4>
                <p className="text-[10.5px] text-zinc-400 mt-0.5">발사하면 {targetName} 화면에 금박 스크래치 복권이 팝업되어 직접 문질러야 내용이 공개됩니다.</p>
              </div>
              {activeScratch?.active && (
                <button onClick={handleClearScratch} className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-black text-[11px] cursor-pointer shrink-0">
                  발사 중 회수 ✕
                </button>
              )}
            </div>

            {scratchCardPresets.length === 0 && (
              <div className="p-3 rounded-xl bg-black/40 border border-dashed border-amber-500/30 text-[11px] text-amber-200/80 text-center">
                암호화 마스터 팩(vault_master_pack_upload.json)을 클라우드에 업로드하면 24종 스크래치 카드 프리셋이 자동 복호화됩니다.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {scratchCardPresets.map((sc) => (
                <div key={sc.id} className="p-3 rounded-xl bg-black/55 border border-white/10 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black text-amber-300">{sc.badge}</span>
                      <span className="text-[10px] font-mono text-emerald-400">+{sc.rewardPoints}P</span>
                    </div>
                    <div className="text-[12px] font-black text-white mt-0.5">{sc.title}</div>
                    <p className="text-[10.5px] text-zinc-400 mt-1 leading-snug break-keep">{sc.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunchScratchPreset(sc)}
                    className="w-full py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-rose-600 hover:brightness-110 text-white font-black text-[11px] cursor-pointer"
                  >
                    🎟️ 이 카드로 즉시 발사
                  </button>
                </div>
              ))}
            </div>

            {/* 커스텀 스크래치 카드 직접 작성 */}
            <div className="p-3 rounded-xl bg-black/60 border border-amber-500/30 space-y-2">
              <span className="text-[11px] font-black text-amber-200 block">직접 작성해서 스크래치 카드 발사</span>
              <div className="flex gap-2">
                <input type="text" value={customScratchTitle} onChange={(e) => setCustomScratchTitle(e.target.value)} placeholder="카드 제목을 입력하세요..." className="flex-1 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-white text-[11.5px] outline-none select-text" />
                <input type="number" value={customScratchPts} onChange={(e) => setCustomScratchPts(Number(e.target.value))} className="w-20 px-2 py-1.5 rounded-lg bg-zinc-950 border border-amber-500/40 text-amber-300 font-mono text-right text-[11.5px]" />
              </div>
              <textarea rows={2} value={customScratchBody} onChange={(e) => setCustomScratchBody(e.target.value)} placeholder="긁었을 때 나타날 미션/보상 내용을 입력하세요..." className="w-full p-2.5 rounded-lg bg-zinc-950 border border-white/15 text-white text-[11.5px] outline-none resize-none select-text" />
              <button
                type="button"
                onClick={() => {
                  if (!customScratchTitle.trim() || !customScratchBody.trim()) return alert('제목과 내용을 모두 입력하세요.');
                  handleLaunchScratchPreset({ badge: '🔞 커스텀 스크래치', title: customScratchTitle.trim(), body: customScratchBody.trim(), rewardPoints: Number(customScratchPts) || 40 });
                  setCustomScratchTitle(''); setCustomScratchBody('');
                }}
                className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11.5px] cursor-pointer"
              >
                🎟️ 커스텀 스크래치 발사
              </button>
            </div>
          </div>

          {/* 2) 연속 미션 코스(시퀀서) & 예약 발동 */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-rose-500/35 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div>
                <h4 className="text-[13.5px] font-black text-rose-300">⛓️ 연속 미션 코스(시퀀서) &amp; 예약 발동</h4>
                <p className="text-[10.5px] text-zinc-400 mt-0.5">미션 목록에서 [+코스]를 눌러 2~4개를 순서대로 담으세요. 앞 미션 승인 후 지정 간격 뒤 다음 미션이 자동 발동됩니다.</p>
              </div>
              {courseState?.active && (
                <button onClick={handleStopCourse} className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-black text-[11px] cursor-pointer shrink-0">
                  코스 중지
                </button>
              )}
            </div>

            {coursePresets.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {coursePresets.map((cp) => (
                  <div key={cp.id} className="p-2.5 rounded-xl bg-rose-950/35 border border-rose-500/35 flex flex-col justify-between gap-1.5">
                    <div>
                      <div className="text-[11px] font-black text-rose-200">{cp.name}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5 break-keep">{cp.description} · 간격 {cp.intervalMin}분</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyCoursePreset(cp)}
                      className="w-full py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-black text-[10.5px] cursor-pointer"
                    >
                      이 코스 큐에 담기 ({cp.missions.length}단계)
                    </button>
                  </div>
                ))}
              </div>
            )}

            {courseQueue.length === 0 ? (
              <div className="py-6 text-center text-zinc-500 text-[11.5px] border border-dashed border-white/10 rounded-xl">
                [미션·수치팩] 탭에서 원하는 미션 우측의 <b>[+코스]</b> 버튼을 눌러 순서대로 담아주세요.
              </div>
            ) : (
              <div className="space-y-1.5">
                {courseQueue.map((c, idx) => (
                  <div key={`${c.id}_${idx}`} className="px-3 py-2 rounded-xl bg-black/60 border border-rose-500/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-mono font-black text-[10px] flex items-center justify-center shrink-0">{idx + 1}</span>
                      <span className="text-[12px] font-bold text-white truncate">{c.title}</span>
                    </div>
                    <button onClick={() => setCourseQueue((prev) => prev.filter((_, i) => i !== idx))} className="text-zinc-400 hover:text-rose-400 cursor-pointer">✕</button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-zinc-300">단계 간 자동 대기 시간 (분)</label>
                <input type="number" min={0} max={10} value={courseIntervalMin} onChange={(e) => setCourseIntervalMin(Number(e.target.value))} className="px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono text-[12px]" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[10.5px] font-bold text-zinc-300">예약 시작 시각 (비워두면 즉시 시작)</label>
                <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="px-3 py-2 rounded-xl bg-black border border-white/15 text-white font-mono text-[11.5px]" />
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartCourse}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-fuchsia-700 hover:brightness-110 text-white font-black text-[12px] cursor-pointer"
            >
              {scheduledAt ? '⏰ 예약 코스 등록하기' : '🔥 연속 코스 지금 시작하기'}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 3: 포인트 · 커스텀 소원권(쿠폰) 지갑 관리                  */}
      {/* ================================================================= */}
      {subSection === 'wallet' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-black to-rose-950/40 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono text-amber-400 font-black uppercase">REWARD WALLET</span>
              <div className="text-[22px] font-mono font-black text-white mt-0.5">
                💎 {wallet.points} P <span className="text-[12px] text-rose-300 font-sans ml-2">🔥 {wallet.streak}연승 (최고 {wallet.bestStreak})</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[20, 50, -30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleAdjustPoints(d)}
                  className={`px-3 py-1.5 rounded-lg font-mono font-black text-[11px] cursor-pointer ${d > 0 ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-rose-800 hover:bg-rose-700 text-white'}`}
                >
                  {d > 0 ? `+${d}P 지급` : `${d}P 차감`}
                </button>
              ))}
            </div>
          </div>

          {/* 상대방 쿠폰 사용 요청 승인함 */}
          {pendingRedemptions.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/50 space-y-2">
              <span className="text-[11.5px] font-black text-emerald-300 block">🎁 {targetName} 쿠폰 사용 요청 ({pendingRedemptions.length}건)</span>
              {pendingRedemptions.map((r) => (
                <div key={r.id} className="p-2.5 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[12px] font-black text-white">{r.couponTitle} (-{r.cost}P)</div>
                    {r.note && <div className="text-[10.5px] text-emerald-200">"{r.note}"</div>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button onClick={() => handleResolveRedemption(r.id, 'approved')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-black text-[10.5px] cursor-pointer">이행 확정</button>
                    <button onClick={() => handleResolveRedemption(r.id, 'rejected')} className="px-2.5 py-1 rounded-lg bg-zinc-700 text-zinc-200 font-bold text-[10.5px] cursor-pointer">반려</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 커스텀 소원권 쿠폰 발행 */}
          <div className="p-4 rounded-2xl bg-black/50 border border-white/10 space-y-2.5">
            <span className="text-[12px] font-black text-amber-300 block">🎟️ 새 커스텀 쿠폰 / 소원권 발행</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input type="text" value={newCouponTitle} onChange={(e) => setNewCouponTitle(e.target.value)} placeholder="쿠폰 이름 (예: 거절 불가 체위 지정권)" className="sm:col-span-2 px-3 py-2 rounded-lg bg-zinc-950 border border-white/15 text-white text-[11.5px] outline-none select-text" />
              <input type="number" value={newCouponCost} onChange={(e) => setNewCouponCost(Number(e.target.value))} placeholder="필요 포인트" className="px-3 py-2 rounded-lg bg-zinc-950 border border-amber-500/40 text-amber-300 font-mono text-right text-[11.5px]" />
            </div>
            <div className="flex gap-2">
              <input type="text" value={newCouponDesc} onChange={(e) => setNewCouponDesc(e.target.value)} placeholder="사용 조건 / 설명..." className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-white/15 text-white text-[11.5px] outline-none select-text" />
              <button onClick={handleAddCoupon} className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11.5px] cursor-pointer shrink-0">발행</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              {(wallet.coupons || []).map((cp) => (
                <div key={cp.id} className="p-3 rounded-xl bg-zinc-950/90 border border-white/10 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black text-amber-300">{cp.badge || '🎟️'}</span>
                      <span className="text-[12px] font-black text-white truncate">{cp.title}</span>
                    </div>
                    <p className="text-[10.5px] text-zinc-400 mt-0.5 break-keep">{cp.desc}</p>
                    <span className="text-[10px] font-mono font-black text-emerald-400 mt-1 block">{cp.cost} P</span>
                  </div>
                  <button onClick={() => handleDeleteCoupon(cp.id)} className="text-zinc-500 hover:text-rose-400 text-xs cursor-pointer">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-TAB 4: 미션 누적 기록장 & 스트릭 통계                          */}
      {/* ================================================================= */}
      {subSection === 'history' && (
        <div className="space-y-3 animate-fade-in">
          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-black/50 border border-emerald-500/30 text-center">
              <span className="text-[10px] text-zinc-400 block">성공률</span>
              <span className="text-[18px] font-mono font-black text-emerald-400">
                {wallet.totalCompleted + wallet.totalFailed > 0
                  ? `${Math.round((wallet.totalCompleted / (wallet.totalCompleted + wallet.totalFailed)) * 100)}%`
                  : '-'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-black/50 border border-rose-500/30 text-center">
              <span className="text-[10px] text-zinc-400 block">현재 연승</span>
              <span className="text-[18px] font-mono font-black text-rose-400">🔥 {wallet.streak}</span>
            </div>
            <div className="p-3 rounded-xl bg-black/50 border border-amber-500/30 text-center">
              <span className="text-[10px] text-zinc-400 block">최고 스트릭</span>
              <span className="text-[18px] font-mono font-black text-amber-300">👑 {wallet.bestStreak}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 divide-y divide-white/5 max-h-[340px] overflow-y-auto hide-scrollbar">
            {historyList.length === 0 ? (
              <div className="py-10 text-center text-zinc-500 text-[11.5px]">아직 기록된 미션 이력이 없습니다.</div>
            ) : (
              historyList.map((h) => (
                <div key={h.id} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-black ${
                        h.status === 'completed' ? 'bg-emerald-500/20 text-emerald-300' : h.status === 'skipped' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
                      }`}>
                        {h.status === 'completed' ? '성공' : h.status === 'skipped' ? '면제스킵' : '실패'}
                      </span>
                      <span className="text-[12px] font-bold text-white truncate">{h.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {h.ts ? new Date(h.ts).toLocaleString('ko-KR') : ''} {h.space ? `· ${h.space}` : ''}
                    </span>
                  </div>
                  <span className={`text-[11px] font-mono font-black shrink-0 ${h.pointsDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {h.pointsDelta >= 0 ? `+${h.pointsDelta}P` : `${h.pointsDelta}P`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {inspectPhotoModal && partnerAuthPhoto && (
        <div className="fixed inset-0 z-[100000] bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setInspectPhotoModal(false)}>
          <div className="relative max-w-3xl max-h-[90vh] flex flex-col items-center">
            <img src={partnerAuthPhoto} alt="첨부 사진 원본" className="max-h-[80vh] w-auto rounded-xl object-contain border border-white/20" />
            <button onClick={() => setInspectPhotoModal(false)} className="mt-3 px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl text-xs cursor-pointer">
              확대창 닫기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
