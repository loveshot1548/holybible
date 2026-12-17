// src/lib/privateVault.js
// 서버 검증 세션 토큰 · 런타임 복호화 키 · PIN 잠금 방어 · 접근 감사 로그 · 원격 강제 잠금 통합 보안 모듈
// (클라이언트 코드 내 키/실명/평문 0건)
import { useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import { supabase } from './supabase';

const SESSION_TOKEN_KEY = 'gtc_private_session_token';
const PIN_GUARD_LOCAL_KEY = 'gtc_v_pguard_v1';
const AUDIT_LOCAL_KEY = 'gtc_v_audit_e';
const SEC_POLICY_LOCAL_KEY = 'gtc_v_sec_policy_e';

const CLOUD_PIN_GUARD_KEY = 'sys_pin_guard';
const CLOUD_AUDIT_LOG_KEY = 'sys_audit_log';
const CLOUD_KILL_SWITCH_KEY = 'sys_kill_switch';

export const ENC_PREFIX = 'ENC_SEC_v2::';

const LEGACY_PLAINTEXT_KEYS = [
  'gtc_cfg_flags',
  'gtc_cfg_ev_open',
  'gtc_cfg_theme_bg',
  'gtc_cfg_bg_preset',
  'gtc_cfg_dc_score'
];

const EMPTY_VAULT = Object.freeze({
  checked: false,
  authorized: false,
  role: 'none', // 'owner' | 'target' | 'none'
  token: '',
  userName: '',
  saltKey: '',
  chatKey: '',
  ownerName: '',
  targetName: '',
  watchName: '',
  ownerPhone: '',
  manifest: null
});

let currentVault = { ...EMPTY_VAULT };
const listeners = new Set();

const notifyListeners = () => {
  const snapshot = { ...currentVault };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch (_) {}
  });
};

export const getVault = () => ({ ...currentVault });

export const subscribeVault = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const usePrivateVault = () => {
  const [vault, setVault] = useState(() => getVault());
  useEffect(() => {
    setVault(getVault());
    return subscribeVault(setVault);
  }, []);
  return vault;
};

export const getDeviceSummary = () => {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
    ? 'Android'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X/i.test(ua)
    ? 'macOS'
    : 'Other';
  const br = /KAKAOTALK/i.test(ua)
    ? 'KakaoInApp'
    : /Edg/i.test(ua)
    ? 'Edge'
    : /CriOS|Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : 'Browser';
  return `${os} · ${br}`;
};

export const sha256Hex = async (str) => {
  const buf = new TextEncoder().encode(String(str || ''));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

// 1) 로그인 시 서버 RPC 비밀번호 검증 -> 30일 세션 토큰 발급
export const issuePrivateSession = async (name, password) => {
  if (!supabase || !name || !password) return { ok: false, role: 'none' };
  try {
    const { data, error } = await supabase.rpc('issue_private_session', {
      p_name: String(name).trim(),
      p_password: String(password).trim()
    });
    if (error || !data || !data.ok || !data.token) {
      try {
        localStorage.removeItem(SESSION_TOKEN_KEY);
      } catch (_) {}
      currentVault = { ...EMPTY_VAULT, checked: true };
      notifyListeners();
      return { ok: false, role: 'none' };
    }

    try {
      localStorage.setItem(SESSION_TOKEN_KEY, data.token);
    } catch (_) {}

    await verifyPrivateSession(data.token);
    appendVaultAuditLog({
      type: 'session_login',
      severity: 'info',
      detail: `세션 인증 완료 (${data.role || 'member'})`
    }).catch(() => {});
    return { ok: true, role: data.role || 'none' };
  } catch (_) {
    currentVault = { ...EMPTY_VAULT, checked: true };
    notifyListeners();
    return { ok: false, role: 'none' };
  }
};

// 2) 앱 진입/새로고침 시 세션 토큰 서버 검증 -> 런타임 메모리에만 키 보관
export const verifyPrivateSession = async (overrideToken = null) => {
  if (!supabase) {
    currentVault = { ...EMPTY_VAULT, checked: true };
    notifyListeners();
    return getVault();
  }

  let token = overrideToken;
  if (!token) {
    try {
      token = localStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch (_) {
      token = '';
    }
  }

  if (!token) {
    currentVault = { ...EMPTY_VAULT, checked: true };
    notifyListeners();
    return getVault();
  }

  try {
    const { data, error } = await supabase.rpc('verify_private_session', {
      p_token: token
    });

    if (error || !data || !data.authorized) {
      try {
        localStorage.removeItem(SESSION_TOKEN_KEY);
      } catch (_) {}
      currentVault = { ...EMPTY_VAULT, checked: true };
      notifyListeners();
      return getVault();
    }

    currentVault = {
      checked: true,
      authorized: true,
      role: data.role || 'none',
      token,
      userName: data.user_name || '',
      saltKey: data.salt_key || '',
      chatKey: data.chat_key || '',
      ownerName: data.owner_name || '',
      targetName: data.target_name || '',
      watchName: data.watch_name || '',
      ownerPhone: data.owner_phone || '',
      manifest: null
    };

    try {
      const { data: mRow } = await supabase
        .from('private_sync_store')
        .select('payload')
        .eq('key', 'sys_manifest')
        .maybeSingle();
      if (mRow?.payload) {
        const decStr = decVault(mRow.payload);
        if (decStr) {
          currentVault = { ...currentVault, manifest: JSON.parse(decStr) };
        }
      }
    } catch (_) {}

    notifyListeners();
    return getVault();
  } catch (_) {
    currentVault = { ...EMPTY_VAULT, checked: true };
    notifyListeners();
    return getVault();
  }
};

// 3) 로그아웃 시 서버 세션 즉시 폐기 + 메모리 키 소거 + 로컬 민감 캐시 정리
export const clearPrivateSession = async () => {
  let token = currentVault.token;
  if (!token) {
    try {
      token = localStorage.getItem(SESSION_TOKEN_KEY) || '';
    } catch (_) {
      token = '';
    }
  }
  try {
    localStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem('gtc_ev_seen');
  } catch (_) {}

  currentVault = { ...EMPTY_VAULT, checked: true };
  notifyListeners();

  if (supabase && token) {
    try {
      await supabase.rpc('revoke_private_session', { p_token: token });
    } catch (_) {}
  }
};

// =====================================================================
// PIN 무차별 대입 방어 (단계별 지수 백오프 잠금: 3회 30초 -> 4회 2분 -> 5회+ 10분)
// =====================================================================
const readLocalPinGuard = () => {
  try {
    const raw = localStorage.getItem(PIN_GUARD_LOCAL_KEY);
    if (!raw) return { fails: 0, lockedUntil: 0, lastFailAt: 0 };
    const decoded = raw.startsWith(ENC_PREFIX) ? decVault(raw) : raw;
    const parsed = JSON.parse(decoded || '{}');
    return {
      fails: Number(parsed.fails) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
      lastFailAt: Number(parsed.lastFailAt) || 0
    };
  } catch (_) {
    return { fails: 0, lockedUntil: 0, lastFailAt: 0 };
  }
};

const writeLocalPinGuard = (guardObj) => {
  try {
    const json = JSON.stringify(guardObj);
    const val = currentVault.saltKey ? encVault(json) : json;
    localStorage.setItem(PIN_GUARD_LOCAL_KEY, val);
  } catch (_) {}
};

export const getPinGuardState = () => {
  const g = readLocalPinGuard();
  const now = Date.now();
  // 마지막 실패로부터 30분 경과 & 잠금 종료 시 카운터 자동 초기화
  if (g.lockedUntil <= now && g.lastFailAt > 0 && now - g.lastFailAt > 30 * 60 * 1000) {
    const clean = { fails: 0, lockedUntil: 0, lastFailAt: 0 };
    writeLocalPinGuard(clean);
    return { ...clean, isLocked: false, remainSec: 0 };
  }
  const remainSec = g.lockedUntil > now ? Math.ceil((g.lockedUntil - now) / 1000) : 0;
  return { ...g, isLocked: remainSec > 0, remainSec };
};

export const syncPinGuardFromCloud = async () => {
  const local = getPinGuardState();
  if (!supabase || !currentVault.authorized || !currentVault.saltKey) return local;
  try {
    const cloud = await fetchEncryptedPreset(CLOUD_PIN_GUARD_KEY, null);
    if (!cloud) return local;
    const merged = {
      fails: Math.max(local.fails, Number(cloud.fails) || 0),
      lockedUntil: Math.max(local.lockedUntil, Number(cloud.lockedUntil) || 0),
      lastFailAt: Math.max(local.lastFailAt, Number(cloud.lastFailAt) || 0)
    };
    const now = Date.now();
    if (merged.lockedUntil <= now && merged.lastFailAt > 0 && now - merged.lastFailAt > 30 * 60 * 1000) {
      const clean = { fails: 0, lockedUntil: 0, lastFailAt: 0 };
      writeLocalPinGuard(clean);
      return { ...clean, isLocked: false, remainSec: 0 };
    }
    writeLocalPinGuard(merged);
    const remainSec = merged.lockedUntil > now ? Math.ceil((merged.lockedUntil - now) / 1000) : 0;
    return { ...merged, isLocked: remainSec > 0, remainSec };
  } catch (_) {
    return local;
  }
};

export const recordPinFailure = async (contextLabel = '제어센터 PIN') => {
  const cur = getPinGuardState();
  const nextFails = cur.fails + 1;
  const now = Date.now();
  let lockSec = 0;
  if (nextFails === 3) lockSec = 30;
  else if (nextFails === 4) lockSec = 120;
  else if (nextFails >= 5) lockSec = 600;

  const nextState = {
    fails: nextFails,
    lockedUntil: lockSec > 0 ? now + lockSec * 1000 : cur.lockedUntil,
    lastFailAt: now
  };
  writeLocalPinGuard(nextState);

  if (supabase && currentVault.authorized && currentVault.saltKey) {
    try {
      await supabase.from('private_sync_store').upsert(
        [{ key: CLOUD_PIN_GUARD_KEY, payload: encVault(JSON.stringify(nextState)) }],
        { onConflict: 'key' }
      );
    } catch (_) {}
  }

  await appendVaultAuditLog({
    type: lockSec > 0 ? 'pin_lockout' : 'pin_fail',
    severity: lockSec > 0 ? 'critical' : 'warn',
    detail:
      lockSec > 0
        ? `${contextLabel} ${nextFails}회 실패 — ${lockSec >= 60 ? `${Math.round(lockSec / 60)}분` : `${lockSec}초`} 잠금 발동`
        : `${contextLabel} 인증 실패 (${nextFails}회 누적)`
  });

  return {
    ...nextState,
    isLocked: lockSec > 0,
    remainSec: lockSec
  };
};

export const resetPinGuard = async () => {
  const clean = { fails: 0, lockedUntil: 0, lastFailAt: 0 };
  writeLocalPinGuard(clean);
  if (supabase && currentVault.authorized && currentVault.saltKey) {
    try {
      await supabase.from('private_sync_store').upsert(
        [{ key: CLOUD_PIN_GUARD_KEY, payload: encVault(JSON.stringify(clean)) }],
        { onConflict: 'key' }
      );
    } catch (_) {}
  }
  return { ...clean, isLocked: false, remainSec: 0 };
};

// 4) 제어센터 PIN 서버 검증 및 변경 (owner 세션 전용 · 잠금 가드 & 감사 로그 내장)
export const verifyOrUpdatePrivatePin = async (pinPlain, newPinPlain = null) => {
  if (!supabase || !currentVault.authorized || currentVault.role !== 'owner' || !currentVault.token) {
    return { ok: false, reason: 'unauthorized' };
  }

  const guard = await syncPinGuardFromCloud();
  if (guard.isLocked) {
    return { ok: false, reason: 'locked', remainSec: guard.remainSec, fails: guard.fails };
  }

  try {
    const pinHash = await sha256Hex(pinPlain);
    const newPinHash = newPinPlain ? await sha256Hex(newPinPlain) : null;
    const { data, error } = await supabase.rpc('verify_or_update_private_pin', {
      p_token: currentVault.token,
      p_pin_hash: pinHash,
      p_new_pin_hash: newPinHash
    });

    if (error || !data || !data.ok) {
      const nextGuard = await recordPinFailure(newPinPlain ? 'PIN 변경(현재 PIN)' : '제어센터 PIN');
      return {
        ok: false,
        reason: nextGuard.isLocked ? 'locked' : 'mismatch',
        fails: nextGuard.fails,
        remainSec: nextGuard.remainSec
      };
    }

    await resetPinGuard();
    await appendVaultAuditLog({
      type: newPinPlain ? 'pin_changed' : 'pin_success',
      severity: 'info',
      detail: newPinPlain ? '제어센터 PIN 서버 변경 완료' : '제어센터 PIN 인증 통과 · 콘솔 진입'
    });
    return { ...data, ok: true, fails: 0, remainSec: 0 };
  } catch (_) {
    return { ok: false, reason: 'error' };
  }
};

// =====================================================================
// 암호화 접근 감사 로그 (private_sync_store 'sys_audit_log' · AES-256 · 최대 80건)
// =====================================================================
export const fetchVaultAuditLogs = async () => {
  if (!currentVault.authorized || !currentVault.saltKey) return [];
  const localLogs = getEncLocal(AUDIT_LOCAL_KEY, [], true);
  if (!supabase) return Array.isArray(localLogs) ? localLogs : [];
  try {
    const cloudLogs = await fetchEncryptedPreset(CLOUD_AUDIT_LOG_KEY, null);
    if (Array.isArray(cloudLogs)) {
      setEncLocal(AUDIT_LOCAL_KEY, cloudLogs);
      return cloudLogs;
    }
  } catch (_) {}
  return Array.isArray(localLogs) ? localLogs : [];
};

export const appendVaultAuditLog = async ({ type = 'event', severity = 'info', detail = '', actor = '' } = {}) => {
  if (!currentVault.authorized || !currentVault.saltKey) return [];
  try {
    const entry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ts: new Date().toISOString(),
      type,
      severity, // 'info' | 'warn' | 'critical'
      actor: actor || currentVault.role || 'unknown',
      device: getDeviceSummary(),
      detail: String(detail || '').slice(0, 180)
    };
    const prev = await fetchVaultAuditLogs();
    const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 80);
    setEncLocal(AUDIT_LOCAL_KEY, next);
    if (supabase) {
      await supabase.from('private_sync_store').upsert(
        [{ key: CLOUD_AUDIT_LOG_KEY, payload: encVault(JSON.stringify(next)) }],
        { onConflict: 'key' }
      );
    }
    return next;
  } catch (_) {
    return [];
  }
};

export const clearVaultAuditLogs = async () => {
  if (!currentVault.authorized || !currentVault.saltKey) return [];
  const marker = [
    {
      id: `aud_${Date.now()}`,
      ts: new Date().toISOString(),
      type: 'audit_cleared',
      severity: 'info',
      actor: currentVault.role || 'owner',
      device: getDeviceSummary(),
      detail: '감사 로그 초기화 완료'
    }
  ];
  setEncLocal(AUDIT_LOCAL_KEY, marker);
  if (supabase) {
    try {
      await supabase.from('private_sync_store').upsert(
        [{ key: CLOUD_AUDIT_LOG_KEY, payload: encVault(JSON.stringify(marker)) }],
        { onConflict: 'key' }
      );
    } catch (_) {}
  }
  return marker;
};

// =====================================================================
// 보안 정책 설정 (자동 잠금 · 백그라운드 즉시 잠금) & 노출 위험도 자가 진단기
// =====================================================================
const DEFAULT_SEC_POLICY = {
  autoLockOnHide: true,
  idleLockMinutes: 3,
  autoDisguiseChatOnHide: true,
  blurChatOnWindowBlur: true
};

export const getVaultSecurityPolicy = () => {
  const saved = getEncLocal(SEC_POLICY_LOCAL_KEY, null, true);
  return { ...DEFAULT_SEC_POLICY, ...(saved && typeof saved === 'object' ? saved : {}) };
};

export const saveVaultSecurityPolicy = (patch) => {
  const next = { ...getVaultSecurityPolicy(), ...(patch || {}) };
  setEncLocal(SEC_POLICY_LOCAL_KEY, next);
  return next;
};

export const runVaultSecurityScan = () => {
  const checks = [];
  const plaintextKeys = [];

  const isHttps = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true;
  checks.push({
    id: 'https',
    label: 'HTTPS 암호화 통신',
    level: isHttps ? 'safe' : 'danger',
    detail: isHttps ? 'Secure Context (TLS) 활성화됨' : '비보안 HTTP 접속 감지 — 즉시 HTTPS로 전환 필요'
  });

  const hasRuntimeKeys = Boolean(currentVault.authorized && currentVault.saltKey && currentVault.chatKey && currentVault.manifest);
  checks.push({
    id: 'memory_key',
    label: '런타임 메모리 키 격리',
    level: hasRuntimeKeys ? 'safe' : 'warn',
    detail: hasRuntimeKeys ? '서버 RPC 검증 키만 메모리에 보관 (번들 평문 0건)' : '세션 키 또는 매니페스트 동기화 확인 필요'
  });

  // localStorage 평문 잔여물 스캔
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (LEGACY_PLAINTEXT_KEYS.includes(k) || k.startsWith('gtc_sched_done_')) {
        plaintextKeys.push(k);
        continue;
      }
      if (k.startsWith('gtc_cfg_') && !k.endsWith('_e')) {
        const val = localStorage.getItem(k) || '';
        const isCipher = val.startsWith(ENC_PREFIX) || val.startsWith('U2FsdGVkX1');
        if (val && !isCipher) {
          plaintextKeys.push(k);
        }
      }
    }
  } catch (_) {}

  checks.push({
    id: 'local_plaintext',
    label: '로컬 스토리지 평문 노출 점검',
    level: plaintextKeys.length === 0 ? 'safe' : plaintextKeys.length <= 2 ? 'warn' : 'danger',
    detail:
      plaintextKeys.length === 0
        ? '평문 설정 잔여물 0건 (전 항목 AES-256 암호화됨)'
        : `평문 노출 키 ${plaintextKeys.length}건 감지 (${plaintextKeys.slice(0, 3).join(', ')})`
  });

  const policy = getVaultSecurityPolicy();
  const autoLockOk = Boolean(policy.autoLockOnHide && policy.idleLockMinutes > 0);
  checks.push({
    id: 'auto_lock',
    label: '이탈 · 무입력 자동 잠금',
    level: autoLockOk ? 'safe' : 'warn',
    detail: autoLockOk
      ? `탭 이탈 즉시 잠금 ON · 무입력 ${policy.idleLockMinutes}분 자동 잠금`
      : '자동 잠금 일부 비활성화됨 — 활성화 권장'
  });

  const guard = getPinGuardState();
  checks.push({
    id: 'pin_guard',
    label: 'PIN 무차별 대입 차단 가드',
    level: guard.isLocked ? 'danger' : guard.fails > 0 ? 'warn' : 'safe',
    detail: guard.isLocked
      ? `현재 잠금 상태 (${guard.remainSec}초 남음 · 누적 ${guard.fails}회 실패)`
      : guard.fails > 0
      ? `최근 PIN 실패 ${guard.fails}회 감지됨 (감사 로그 확인 권장)`
      : '이상 접근 없음 · 3/4/5회 단계별 잠금 대기 중'
  });

  let score = 100;
  checks.forEach((c) => {
    if (c.level === 'danger') score -= 25;
    else if (c.level === 'warn') score -= 12;
  });
  score = Math.max(0, score);

  return {
    score,
    grade: score >= 90 ? 'SAFE' : score >= 70 ? 'WARN' : 'RISK',
    checks,
    plaintextKeys
  };
};

export const shredLocalVaultTraces = async ({ includeSessionToken = false } = {}) => {
  const removed = [];
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k) keys.push(k);
    }
    keys.forEach((k) => {
      if (
        k.startsWith('gtc_cfg_') ||
        k.startsWith('gtc_sched_') ||
        k === AUDIT_LOCAL_KEY ||
        (includeSessionToken && k === SESSION_TOKEN_KEY)
      ) {
        localStorage.removeItem(k);
        removed.push(k);
      }
    });
    sessionStorage.removeItem('gtc_ev_seen');
  } catch (_) {}

  if (!includeSessionToken) {
    await appendVaultAuditLog({
      type: 'local_shred',
      severity: 'info',
      detail: `로컬 캐시 흔적 ${removed.length}건 소거 완료`
    });
  }
  return removed;
};

// =====================================================================
// 원격 긴급 강제 잠금 (Kill-Switch: 다른 기기/탭 제어센터·오버레이·채널 즉시 위장 잠금)
// =====================================================================
export const triggerRemoteKillSwitch = async (reason = '관리자 원격 긴급 잠금') => {
  const payloadObj = {
    ts: Date.now(),
    by: currentVault.role || 'owner',
    device: getDeviceSummary(),
    reason
  };
  if (supabase && currentVault.authorized && currentVault.saltKey) {
    try {
      await supabase.from('private_sync_store').upsert(
        [{ key: CLOUD_KILL_SWITCH_KEY, payload: encVault(JSON.stringify(payloadObj)) }],
        { onConflict: 'key' }
      );
    } catch (_) {}
  }
  await appendVaultAuditLog({
    type: 'remote_kill',
    severity: 'critical',
    detail: reason
  });
  try {
    window.dispatchEvent(new CustomEvent('vault:remote-kill', { detail: payloadObj }));
  } catch (_) {}
  return payloadObj;
};

export const subscribeRemoteKillSwitch = (onKill) => {
  if (typeof window === 'undefined') return () => {};
  const mountedAt = Date.now();
  const handleLocalEvent = (e) => {
    if (typeof onKill === 'function') onKill(e?.detail || { ts: Date.now() });
  };
  window.addEventListener('vault:remote-kill', handleLocalEvent);

  let ch = null;
  if (supabase && currentVault.authorized && currentVault.saltKey) {
    ch = supabase
      .channel(`gtc_kill_sw_${Math.random().toString(36).slice(2, 7)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'private_sync_store', filter: `key=eq.${CLOUD_KILL_SWITCH_KEY}` },
        (payload) => {
          if (!payload.new?.payload) return;
          try {
            const dec = JSON.parse(decVault(payload.new.payload));
            if (dec?.ts && dec.ts >= mountedAt - 2000 && Date.now() - dec.ts < 30000) {
              if (typeof onKill === 'function') onKill(dec);
            }
          } catch (_) {}
        }
      )
      .subscribe();
  }

  return () => {
    window.removeEventListener('vault:remote-kill', handleLocalEvent);
    if (ch && supabase) supabase.removeChannel(ch);
  };
};

// =====================================================================
// 암호화 백업 내보내기 / 복원 (.enc.json)
// =====================================================================
export const exportEncryptedVaultBackup = (bundleObj) => {
  if (!currentVault.authorized || !currentVault.saltKey) return '';
  const envelope = {
    format: 'GTC_VAULT_BACKUP_V1',
    exportedAt: new Date().toISOString(),
    device: getDeviceSummary(),
    cipher: encVault(JSON.stringify(bundleObj || {}))
  };
  return JSON.stringify(envelope, null, 2);
};

export const importEncryptedVaultBackup = (rawJsonText) => {
  if (!currentVault.authorized || !currentVault.saltKey) return null;
  try {
    const parsed = JSON.parse(String(rawJsonText || ''));
    if (parsed?.format !== 'GTC_VAULT_BACKUP_V1' || !parsed?.cipher) return null;
    const decStr = decVault(parsed.cipher);
    if (!decStr) return null;
    return JSON.parse(decStr);
  } catch (_) {
    return null;
  }
};

// =====================================================================
// AES-256 런타임 암복호화 유틸리티 (메모리 키만 사용 · 평문 폴백 누출 차단)
// =====================================================================
export const encVault = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (!currentVault.saltKey) return '';
  if (plainText.startsWith(ENC_PREFIX)) return plainText;
  try {
    const cipher = CryptoJS.AES.encrypt(plainText, currentVault.saltKey).toString();
    return `${ENC_PREFIX}${cipher}`;
  } catch (_) {
    return '';
  }
};

export const decVault = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return cipherText || '';
  if (!cipherText.startsWith(ENC_PREFIX)) return cipherText;
  const rawCipher = cipherText.replace(ENC_PREFIX, '');
  const keysToTry = [currentVault.saltKey, currentVault.chatKey].filter(Boolean);
  for (const k of keysToTry) {
    try {
      const bytes = CryptoJS.AES.decrypt(rawCipher, k);
      const dec = bytes.toString(CryptoJS.enc.Utf8);
      if (dec) return dec;
    } catch (_) {}
  }
  return '';
};

export const encChat = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return '';
  if (!currentVault.chatKey) return '';
  try {
    return CryptoJS.AES.encrypt(plainText, currentVault.chatKey).toString();
  } catch (_) {
    return '';
  }
};

export const decChat = (cipherText) => {
  if (!cipherText || typeof cipherText !== 'string') return '';
  const keysToTry = [currentVault.chatKey, currentVault.saltKey].filter(Boolean);
  for (const k of keysToTry) {
    try {
      const target = cipherText.startsWith(ENC_PREFIX) ? cipherText.replace(ENC_PREFIX, '') : cipherText;
      const bytes = CryptoJS.AES.decrypt(target, k);
      const dec = bytes.toString(CryptoJS.enc.Utf8);
      if (dec) return dec;
    } catch (_) {}
  }
  return cipherText;
};

export const setEncLocal = (key, value) => {
  if (!currentVault.authorized || !currentVault.saltKey) return;
  try {
    const raw = typeof value === 'string' ? value : JSON.stringify(value);
    const cipher = encVault(raw);
    if (cipher && cipher.startsWith(ENC_PREFIX)) {
      localStorage.setItem(key, cipher);
    }
  } catch (_) {}
};

export const getEncLocal = (key, fallback, parseJson = false) => {
  if (!currentVault.authorized || !currentVault.saltKey) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const dec = decVault(raw);
    if (!dec) return fallback;
    return parseJson ? JSON.parse(dec) : dec;
  } catch (_) {
    return fallback;
  }
};

export const setEncChatLocal = (key, value) => {
  if (!currentVault.authorized || !currentVault.chatKey) return;
  try {
    const cipher = encChat(JSON.stringify(value));
    if (cipher) localStorage.setItem(key, cipher);
  } catch (_) {}
};

export const getEncChatLocal = (key, fallback) => {
  if (!currentVault.authorized || !currentVault.chatKey) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const dec = decChat(raw);
    return JSON.parse(dec);
  } catch (_) {
    return fallback;
  }
};

export const encBroadcast = (obj) => ({
  enc: encChat(JSON.stringify(obj))
});

export const decBroadcast = (payload) => {
  if (!payload) return null;
  if (payload.enc) {
    try {
      return JSON.parse(decChat(payload.enc));
    } catch (_) {
      return null;
    }
  }
  return payload;
};

// private_sync_store 암호화 단건 조회 헬퍼
export const fetchEncryptedPreset = async (storeKey, fallback = null) => {
  if (!supabase || !currentVault.authorized || !currentVault.saltKey) return fallback;
  try {
    const { data, error } = await supabase
      .from('private_sync_store')
      .select('payload')
      .eq('key', storeKey)
      .maybeSingle();
    if (error || !data?.payload) return fallback;
    const dec = decVault(data.payload);
    if (!dec) return fallback;
    return JSON.parse(dec);
  } catch (_) {
    return fallback;
  }
};


// =====================================================================
// [확장 엔진] 암호화 클라우드 KV 공통 헬퍼 (private_sync_store 재사용 · 추가 테이블 0개)
// =====================================================================
export const CLOUD_DURESS_PIN_KEY = 'sys_duress_pin';
export const CLOUD_WALLET_KEY = 'sys_reward_wallet';
export const CLOUD_HISTORY_KEY = 'sys_mission_history';
export const CLOUD_NEGOTIATION_KEY = 'sys_mission_negotiation';
export const CLOUD_SCRATCH_KEY = 'sys_scratch_card';
export const CLOUD_COURSE_KEY = 'sys_mission_course';
export const CLOUD_DC_STUDIO_KEY = 'sys_dc_studio_cfg';

export const saveEncryptedStore = async (storeKey, obj) => {
  if (!currentVault.authorized || !currentVault.saltKey) return false;
  const cipher = encVault(JSON.stringify(obj));
  if (!cipher || !cipher.startsWith(ENC_PREFIX)) return false;
  setEncLocal(`gtc_kv_${storeKey}_e`, obj);
  if (!supabase) return true;
  try {
    const { error } = await supabase
      .from('private_sync_store')
      .upsert([{ key: storeKey, payload: cipher }], { onConflict: 'key' });
    return !error;
  } catch (_) {
    return false;
  }
};

export const fetchEncryptedStore = async (storeKey, fallback = null) => {
  if (!currentVault.authorized || !currentVault.saltKey) return fallback;
  const localVal = getEncLocal(`gtc_kv_${storeKey}_e`, fallback, true);
  if (!supabase) return localVal;
  try {
    const cloudVal = await fetchEncryptedPreset(storeKey, null);
    if (cloudVal !== null && cloudVal !== undefined) {
      setEncLocal(`gtc_kv_${storeKey}_e`, cloudVal);
      return cloudVal;
    }
  } catch (_) {}
  return localVal;
};

// =====================================================================
// [보안 확장] 듀레스 PIN (가짜 위장 PIN) 관리 · 검증
// =====================================================================
export const saveDuressPin = async (pinPlain) => {
  const clean = String(pinPlain || '').trim();
  if (clean.length < 4) return { ok: false, reason: 'too_short' };
  const hash = await sha256Hex(`duress::${clean}`);
  const ok = await saveEncryptedStore(CLOUD_DURESS_PIN_KEY, { hash, updatedAt: new Date().toISOString() });
  if (ok) {
    await appendVaultAuditLog({
      type: 'duress_pin_set',
      severity: 'info',
      detail: '듀레스(위장) PIN 등록/변경 완료'
    });
  }
  return { ok };
};

export const clearDuressPin = async () => {
  const ok = await saveEncryptedStore(CLOUD_DURESS_PIN_KEY, { hash: '', updatedAt: new Date().toISOString() });
  if (ok) {
    await appendVaultAuditLog({
      type: 'duress_pin_cleared',
      severity: 'info',
      detail: '듀레스(위장) PIN 해제됨'
    });
  }
  return ok;
};

export const hasDuressPinConfigured = async () => {
  const data = await fetchEncryptedStore(CLOUD_DURESS_PIN_KEY, null);
  return Boolean(data && data.hash);
};

export const checkDuressPin = async (pinPlain) => {
  const clean = String(pinPlain || '').trim();
  if (!clean) return false;
  const data = await fetchEncryptedStore(CLOUD_DURESS_PIN_KEY, null);
  if (!data || !data.hash) return false;
  const hash = await sha256Hex(`duress::${clean}`);
  if (hash === data.hash) {
    await appendVaultAuditLog({
      type: 'duress_pin_used',
      severity: 'critical',
      detail: '듀레스(위장) PIN 입력 감지 — 성경 통독 유지보수 위장 화면 노출됨'
    });
    return true;
  }
  return false;
};

// =====================================================================
// [게임화 확장] 미션 포인트 & 커스텀 소원권(쿠폰) 지갑
// =====================================================================
export const DEFAULT_COUPONS = [
  { id: 'cp_exempt', title: '미션 1회 면제권 (스킵 패스)', desc: '진행 중인 수치/고수위 미션 1회를 벌칙 없이 즉시 패스', cost: 80, badge: '🛡️ 면제' },
  { id: 'cp_reverse', title: '주도권 완전 역전권 (1시간)', desc: '오늘 밤 1시간 동안 명령·자세·코스 주도권 100% 인수', cost: 120, badge: '👑 역전' },
  { id: 'cp_wish', title: '무조건 YES 소원권', desc: '원하는 체위·의상·상황극 1가지를 거절 없이 실행 요청', cost: 150, badge: '🔥 소원' },
  { id: 'cp_massage', title: '전신 오일 마사지 풀코스', desc: '20분간 손길 집중 전신 릴렉스 마사지 서비스', cost: 100, badge: '💆 힐링' },
  { id: 'cp_date', title: '데이트·야식 자유 지정권', desc: '원하는 메뉴·장소 즉시 지정 및 전액 부담', cost: 60, badge: '🍷 데이트' }
];

const DEFAULT_WALLET = {
  points: 100,
  streak: 0,
  bestStreak: 0,
  totalCompleted: 0,
  totalFailed: 0,
  coupons: DEFAULT_COUPONS,
  redemptions: []
};

export const fetchRewardWallet = async () => {
  const saved = await fetchEncryptedStore(CLOUD_WALLET_KEY, null);
  if (!saved || typeof saved !== 'object') return { ...DEFAULT_WALLET, coupons: [...DEFAULT_COUPONS], redemptions: [] };
  return {
    ...DEFAULT_WALLET,
    ...saved,
    coupons: Array.isArray(saved.coupons) && saved.coupons.length > 0 ? saved.coupons : [...DEFAULT_COUPONS],
    redemptions: Array.isArray(saved.redemptions) ? saved.redemptions : []
  };
};

export const saveRewardWallet = async (walletObj) => {
  return saveEncryptedStore(CLOUD_WALLET_KEY, { ...walletObj, updatedAt: new Date().toISOString() });
};

export const awardMissionPoints = async (delta, { won = true, skipped = false } = {}) => {
  const w = await fetchRewardWallet();
  const nextPoints = Math.max(0, (Number(w.points) || 0) + Number(delta || 0));
  const nextStreak = won ? (Number(w.streak) || 0) + 1 : skipped ? Number(w.streak) || 0 : 0;
  const nextBest = Math.max(Number(w.bestStreak) || 0, nextStreak);
  const nextWallet = {
    ...w,
    points: nextPoints,
    streak: nextStreak,
    bestStreak: nextBest,
    totalCompleted: (Number(w.totalCompleted) || 0) + (won ? 1 : 0),
    totalFailed: (Number(w.totalFailed) || 0) + (!won && !skipped ? 1 : 0)
  };
  await saveRewardWallet(nextWallet);
  return nextWallet;
};

// =====================================================================
// [기록 확장] 미션 누적 기록장 & 스트릭 히스토리 (최대 60건)
// =====================================================================
export const fetchMissionHistory = async () => {
  const list = await fetchEncryptedStore(CLOUD_HISTORY_KEY, []);
  return Array.isArray(list) ? list : [];
};

export const appendMissionHistory = async (entry) => {
  const prev = await fetchMissionHistory();
  const item = {
    id: `mh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    ts: new Date().toISOString(),
    title: String(entry?.title || '미션'),
    space: String(entry?.space || ''),
    leader: String(entry?.leader || 'primary'),
    status: entry?.status || 'completed', // 'completed' | 'failed' | 'skipped'
    durationSec: Number(entry?.durationSec) || 0,
    pointsDelta: Number(entry?.pointsDelta) || 0
  };
  const next = [item, ...prev].slice(0, 60);
  await saveEncryptedStore(CLOUD_HISTORY_KEY, next);
  return next;
};

// =====================================================================
// [협상 확장] 타이머 연장(+60s) · 면제권 스킵 요청/승인
// =====================================================================
export const fetchMissionNegotiation = async () => {
  return fetchEncryptedStore(CLOUD_NEGOTIATION_KEY, null);
};

export const saveMissionNegotiation = async (obj) => {
  return saveEncryptedStore(CLOUD_NEGOTIATION_KEY, obj);
};

// =====================================================================
// [스크래치 · 코스 · 다이렉트 설정 클라우드 동기화]
// =====================================================================
export const fetchScratchCard = async () => fetchEncryptedStore(CLOUD_SCRATCH_KEY, null);
export const saveScratchCard = async (cardObj) => saveEncryptedStore(CLOUD_SCRATCH_KEY, cardObj);

export const fetchMissionCourse = async () => fetchEncryptedStore(CLOUD_COURSE_KEY, null);
export const saveMissionCourse = async (courseObj) => saveEncryptedStore(CLOUD_COURSE_KEY, courseObj);

export const fetchDirectStudioConfig = async (fallback = null) => fetchEncryptedStore(CLOUD_DC_STUDIO_KEY, fallback);
export const saveDirectStudioConfig = async (cfgObj) => saveEncryptedStore(CLOUD_DC_STUDIO_KEY, cfgObj);
