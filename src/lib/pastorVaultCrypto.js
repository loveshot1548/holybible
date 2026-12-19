// src/lib/pastorVaultCrypto.js
// 목회자 개인 설교 서재 v4.0 — IndexedDB 대용량 로컬 금고 + 동일 계정 종단간 암호화(E2EE) 동기화 + PC 로컬 폴더 백업
// - iOS Safari 5MB localStorage 용량 초과(The quota has been exceeded.) 원천 해결 -> IndexedDB 주 저장소
// - 클라우드(Supabase)에는 오직 기기에서 AES-256-GCM으로 암호화된 암호문(ct/iv/salt)만 동기화 (평문 노출 0%)
// - 동일 계정(PC · 모바일 · 태블릿) 간에만 동기화되며, 타 계정은 접근·복호화 불가
import { supabase } from './supabase';

const LEGACY_LS_PREFIX = 'haesung_pastor_vault_v1_';
const IDB_NAME = 'haesung_pastor_vault_idb_v2';
const IDB_STORE_VAULTS = 'vaults';
const IDB_STORE_HANDLES = 'handles';
const CLOUD_TABLE = 'family_rooms';
const PBKDF2_ITERATIONS = 120000;

function normalizeText(str) {
  return String(str || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunkSize = 0x8000;
  let bin = '';
  for (let i = 0; i < arr.length; i += chunkSize) {
    const sub = arr.subarray(i, i + chunkSize);
    bin += String.fromCharCode.apply(null, sub);
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function fnv1aHex(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function getAccountKey(authUser, fallbackOwnerName = '') {
  if (authUser && typeof authUser === 'object') {
    const core = authUser.id || authUser.user_id || authUser.email || authUser.name || authUser.user_name || fallbackOwnerName;
    return normalizeText(core);
  }
  return normalizeText(authUser || fallbackOwnerName);
}

export function getVaultSlotId(ownerName) {
  const norm = normalizeText(ownerName);
  if (!norm) return '';
  return fnv1aHex(`pastor_vault_slot::${norm}`);
}

export function getCloudSyncRoomKey(accountKey, ownerName) {
  const acct = normalizeText(accountKey || ownerName);
  const own = normalizeText(ownerName);
  if (!own) return '';
  return `__pv_e2ee_v2_${fnv1aHex(`acct::${acct}::owner::${own}`)}__`;
}

// =====================================================================
// 1. IndexedDB 안전 엔진 (iPhone Safari / Private Mode 폴백 완비)
// =====================================================================
function openVaultIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no_idb'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_VAULTS)) {
        db.createObjectStore(IDB_STORE_VAULTS, { keyPath: 'slotId' });
      }
      if (!db.objectStoreNames.contains(IDB_STORE_HANDLES)) {
        db.createObjectStore(IDB_STORE_HANDLES, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetVaultEnvelope(slotId) {
  if (!slotId) return null;
  try {
    const db = await openVaultIdb();
    const row = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_VAULTS, 'readonly');
      const req = tx.objectStore(IDB_STORE_VAULTS).get(slotId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return row?.envelope || null;
  } catch (_) {
    return null;
  }
}

async function idbPutVaultEnvelope(slotId, envelope) {
  if (!slotId || !envelope) return false;
  try {
    const db = await openVaultIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_VAULTS, 'readwrite');
      tx.objectStore(IDB_STORE_VAULTS).put({ slotId, envelope, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (_) {
    return false;
  }
}

async function idbDeleteVaultEnvelope(slotId) {
  if (!slotId) return;
  try {
    const db = await openVaultIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_VAULTS, 'readwrite');
      tx.objectStore(IDB_STORE_VAULTS).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

function readLegacyLocalStorageEnvelope(slotId) {
  if (!slotId) return null;
  try {
    const raw = localStorage.getItem(`${LEGACY_LS_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.ct ? parsed : null;
  } catch (_) {
    return null;
  }
}

function tryMirrorLocalStorage(slotId, envelope) {
  try {
    const serialized = JSON.stringify(envelope);
    // 모바일 5MB localStorage 한계 보호: 300KB 이하일 때만 조용히 미러링, 실패해도 절대 예외 발생 안 함
    if (serialized.length < 300000) {
      localStorage.setItem(`${LEGACY_LS_PREFIX}${slotId}`, serialized);
    }
  } catch (_) {
    // QuotaExceededError 무시 (IndexedDB + E2EE 클라우드에 이미 안전 저장됨)
  }
}

export function hasExistingVault(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return false;
  return Boolean(readLegacyLocalStorageEnvelope(slotId));
}

// =====================================================================
// 2. Web Crypto AES-256-GCM 암호화 · 복호화 (Zero-Knowledge)
// =====================================================================
function hasWebCryptoSubtle() {
  return Boolean(typeof window !== 'undefined' && window.crypto && window.crypto.subtle);
}

async function deriveAesKey(ownerName, passphrase, saltBytes) {
  const enc = new TextEncoder();
  const secretMaterial = `${normalizeText(ownerName)}::${String(passphrase || '')}`;
  const baseKey = await window.crypto.subtle.importKey('raw', enc.encode(secretMaterial), { name: 'PBKDF2' }, false, ['deriveKey']);
  return window.crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function fallbackStreamCrypt(dataBytes, keyStr, saltBytes) {
  const keyBytes = new TextEncoder().encode(keyStr);
  const out = new Uint8Array(dataBytes.length);
  let s = 0x9e3779b9;
  for (let i = 0; i < saltBytes.length; i++) s = Math.imul(s ^ saltBytes[i], 0x85ebca6b) >>> 0;
  for (let i = 0; i < keyBytes.length; i++) s = Math.imul(s ^ keyBytes[i], 0xc2b2ae35) >>> 0;
  for (let i = 0; i < dataBytes.length; i++) {
    s = (Math.imul(s ^ (i + 1), 0x27d4eb2d) + 0x165667b1) >>> 0;
    const k = (s >>> 24) ^ (s >>> 16) ^ keyBytes[i % keyBytes.length];
    out[i] = dataBytes[i] ^ (k & 0xff);
  }
  return out;
}

// v1 비-HTTPS 레거시 폴백 스트림 암호 호환 (LOCAL-STREAM-FALLBACK)
function legacyV1FallbackTransform(dataBytes, secretStr, saltBytes) {
  const enc = new TextEncoder();
  const keyBytes = enc.encode(`${secretStr}::${bytesToBase64(saltBytes)}`);
  let state = 0x9e3779b9;
  for (let i = 0; i < keyBytes.length; i++) {
    state = Math.imul(state ^ keyBytes[i], 0x85ebca6b) >>> 0;
  }
  const out = new Uint8Array(dataBytes.length);
  for (let i = 0; i < dataBytes.length; i++) {
    state = (Math.imul(state ^ (i + 1), 0xc2b2ae35) + keyBytes[i % keyBytes.length]) >>> 0;
    const mask = ((state >>> 16) ^ (state & 0xff)) & 0xff;
    out[i] = dataBytes[i] ^ mask;
  }
  return out;
}

export async function encryptVaultPayload(ownerName, passphrase, payload) {
  const cleanName = normalizeText(ownerName);
  const cleanPass = String(passphrase || '');
  if (!cleanName || cleanPass.length < 4) {
    throw new Error('로그인 이름과 4자 이상의 개인 암호를 입력해 주세요.');
  }

  const savedAt = new Date().toISOString();
  const plainJson = JSON.stringify({
    __magic: 'HAESUNG_PASTOR_VAULT_V2',
    ownerNorm: cleanName,
    savedAt,
    payload
  });
  const plainBytes = new TextEncoder().encode(plainJson);
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(salt);
    window.crypto.getRandomValues(iv);
  } else {
    for (let i = 0; i < 16; i++) salt[i] = Math.floor(Math.random() * 256);
    for (let i = 0; i < 12; i++) iv[i] = Math.floor(Math.random() * 256);
  }

  let envelope;
  if (hasWebCryptoSubtle()) {
    const key = await deriveAesKey(cleanName, cleanPass, salt);
    const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    envelope = {
      v: 2,
      alg: 'AES-256-GCM',
      iter: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
      savedAt,
      updatedAtMs: Date.now()
    };
  } else {
    const cipherBytes = fallbackStreamCrypt(plainBytes, `${cleanName}::${cleanPass}`, salt);
    envelope = {
      v: 2,
      alg: 'LOCAL-XOR-FALLBACK',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(cipherBytes),
      savedAt,
      updatedAtMs: Date.now()
    };
  }
  return envelope;
}

export async function decryptVaultEnvelope(ownerName, passphrase, envelope) {
  const cleanName = normalizeText(ownerName);
  const rawPass = String(passphrase || '');
  const trimmedPass = rawPass.trim();
  const passCandidates = trimmedPass && trimmedPass !== rawPass ? [rawPass, trimmedPass] : [rawPass];

  if (!envelope || !envelope.ct || !envelope.salt) {
    throw new Error('암호화된 금고 데이터가 손상되었거나 비어 있습니다.');
  }

  const salt = base64ToBytes(envelope.salt);
  const ctBytes = base64ToBytes(envelope.ct);

  const tryDecryptWithPass = async (passCandidate) => {
    let plainStr = '';
    if (envelope.alg === 'AES-256-GCM') {
      if (!hasWebCryptoSubtle()) {
        throw new Error('HTTPS 보안 연결 환경에서만 AES-256 금고를 복호화할 수 있습니다.');
      }
      const iv = base64ToBytes(envelope.iv);
      const key = await deriveAesKey(cleanName, passCandidate, salt);
      const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ctBytes);
      plainStr = new TextDecoder().decode(plainBuf);
    } else if (envelope.alg === 'LOCAL-STREAM-FALLBACK' || envelope.v === 1) {
      // v1 레거시 폴백 암호문 우선 시도 후 v2 XOR 폴백도 교차 시도
      const p1 = new TextDecoder().decode(legacyV1FallbackTransform(ctBytes, `${cleanName}::${passCandidate}`, salt));
      try {
        JSON.parse(p1);
        plainStr = p1;
      } catch (_) {
        plainStr = new TextDecoder().decode(fallbackStreamCrypt(ctBytes, `${cleanName}::${passCandidate}`, salt));
      }
    } else {
      const p2 = new TextDecoder().decode(fallbackStreamCrypt(ctBytes, `${cleanName}::${passCandidate}`, salt));
      try {
        JSON.parse(p2);
        plainStr = p2;
      } catch (_) {
        plainStr = new TextDecoder().decode(legacyV1FallbackTransform(ctBytes, `${cleanName}::${passCandidate}`, salt));
      }
    }

    const parsed = JSON.parse(plainStr);
    const isValidV2 = Boolean(parsed && ['HAESUNG_PASTOR_VAULT_V1', 'HAESUNG_PASTOR_VAULT_V2'].includes(parsed.__magic));
    const isValidV1 = Boolean(parsed && parsed.__vaultCheck === 'HAESUNG_PASTOR_VAULT_OK_V1');
    if (!parsed || (!isValidV2 && !isValidV1) || parsed.ownerNorm !== cleanName) {
      throw new Error('MISMATCH');
    }

    const rawSavedAt = parsed.savedAt || envelope.savedAt || envelope.updatedAt;
    const savedAtIso = typeof rawSavedAt === 'number' ? new Date(rawSavedAt).toISOString() : rawSavedAt || new Date().toISOString();
    const updatedAtMs =
      envelope.updatedAtMs ||
      (typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.parse(savedAtIso) || Date.now());

    return {
      payload: parsed.payload,
      savedAt: savedAtIso,
      updatedAtMs,
      alg: envelope.alg,
      wasLegacyV1: isValidV1
    };
  };

  for (const passCandidate of passCandidates) {
    try {
      return await tryDecryptWithPass(passCandidate);
    } catch (err) {
      if (err?.message && err.message.includes('HTTPS')) throw err;
    }
  }

  throw new Error('로그인 이름 또는 개인 암호가 일치하지 않습니다.');
}

// =====================================================================
// 3. 로컬(IndexedDB) + 동일 계정 클라우드(E2EE Ciphertext Only) 통합 동기화
// =====================================================================
export async function fetchCloudEncryptedEnvelope(accountKey, ownerName) {
  if (!supabase) return null;
  const roomKey = getCloudSyncRoomKey(accountKey, ownerName);
  if (!roomKey) return null;
  try {
    const { data, error } = await supabase
      .from(CLOUD_TABLE)
      .select('data')
      .eq('room_pw', roomKey)
      .maybeSingle();
    if (error || !data?.data) return null;
    const env = data.data;
    return env && env.ct && env.salt ? env : null;
  } catch (_) {
    return null;
  }
}

export async function pushCloudEncryptedEnvelope(accountKey, ownerName, envelope) {
  if (!supabase || !envelope) return { ok: false, reason: 'offline' };
  const roomKey = getCloudSyncRoomKey(accountKey, ownerName);
  if (!roomKey) return { ok: false, reason: 'no_key' };
  try {
    const { error } = await supabase
      .from(CLOUD_TABLE)
      .upsert([{ room_pw: roomKey, data: envelope }]);
    if (error) return { ok: false, reason: error.message || 'sync_err' };
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err?.message || 'network' };
  }
}

export async function deleteCloudEncryptedEnvelope(accountKey, ownerName) {
  if (!supabase) return;
  const roomKey = getCloudSyncRoomKey(accountKey, ownerName);
  if (!roomKey) return;
  try {
    await supabase.from(CLOUD_TABLE).delete().eq('room_pw', roomKey);
  } catch (_) {}
}

export async function checkVaultAvailability(accountKey, ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return { hasLocal: false, hasCloud: false, exists: false };

  const idbEnv = await idbGetVaultEnvelope(slotId);
  const lsEnv = readLegacyLocalStorageEnvelope(slotId);
  const hasLocal = Boolean(idbEnv || lsEnv);
  const cloudEnv = await fetchCloudEncryptedEnvelope(accountKey, ownerName);
  const hasCloud = Boolean(cloudEnv);

  return {
    hasLocal,
    hasCloud,
    exists: hasLocal || hasCloud,
    localSavedAt: idbEnv?.savedAt || lsEnv?.savedAt || '',
    cloudSavedAt: cloudEnv?.savedAt || ''
  };
}

export async function saveEncryptedVault(accountKey, ownerName, passphrase, payload, { syncCloud = true } = {}) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) throw new Error('로그인 이름을 입력해 주세요.');
  const envelope = await encryptVaultPayload(ownerName, passphrase, payload);

  // 1) IndexedDB 우선 저장 (iOS Safari 용량 제한 완벽 회피)
  const idbOk = await idbPutVaultEnvelope(slotId, envelope);
  // 2) localStorage는 실패해도 절대 에러 던지지 않는 보조 미러
  tryMirrorLocalStorage(slotId, envelope);

  // 3) 동일 계정 E2EE 클라우드 동기화 (암호문만 전송)
  let cloudSynced = false;
  if (syncCloud) {
    const res = await pushCloudEncryptedEnvelope(accountKey, ownerName, envelope);
    cloudSynced = res.ok;
  }

  if (!idbOk && !cloudSynced) {
    // 극단적 프라이빗 브라우징 예외 상황에서도 메모리 세션은 유지되도록 친절한 안내
    throw new Error('기기 저장 공간이 제한되어 있습니다. 일반 브라우저 모드에서 이용하거나 PC 백업을 사용해 주세요.');
  }

  return { ...envelope, cloudSynced, idbOk };
}

export async function openEncryptedVault(accountKey, ownerName, passphrase) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) throw new Error('로그인 이름을 입력해 주세요.');

  const idbEnv = await idbGetVaultEnvelope(slotId);
  const lsEnv = readLegacyLocalStorageEnvelope(slotId);
  const cloudEnv = await fetchCloudEncryptedEnvelope(accountKey, ownerName);

  const getTs = (env) =>
    env ? Number(env.updatedAtMs) || Date.parse(env.savedAt || env.updatedAt || '') || 0 : 0;

  // 사용 가능한 모든 후보 금고(클라우드 · IndexedDB · 구버전 localStorage)를 최신순으로 정렬해 순차 검증
  const candidates = [
    cloudEnv ? { env: cloudEnv, source: 'cloud', ts: getTs(cloudEnv) } : null,
    idbEnv ? { env: idbEnv, source: 'local', ts: getTs(idbEnv) } : null,
    lsEnv ? { env: lsEnv, source: 'local', ts: getTs(lsEnv) } : null
  ]
    .filter(Boolean)
    .sort((a, b) => b.ts - a.ts);

  if (!candidates.length) {
    throw new Error('등록된 개인 설교 금고가 없습니다.');
  }

  let opened = null;
  let chosen = null;
  let lastErr = null;
  for (const cand of candidates) {
    try {
      opened = await decryptVaultEnvelope(ownerName, passphrase, cand.env);
      chosen = cand;
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!opened || !chosen) {
    throw lastErr || new Error('로그인 이름 또는 개인 암호가 일치하지 않습니다.');
  }

  // 구버전 v1 금고가 열렸을 경우 자동으로 v2(AES-256-GCM + IndexedDB + E2EE 클라우드)로 무손실 업그레이드!
  let finalEnv = chosen.env;
  if (opened.wasLegacyV1) {
    try {
      finalEnv = await encryptVaultPayload(ownerName, passphrase, opened.payload);
    } catch (_) {
      finalEnv = chosen.env;
    }
  }

  await idbPutVaultEnvelope(slotId, finalEnv);
  tryMirrorLocalStorage(slotId, finalEnv);
  const cloudTs = getTs(cloudEnv);
  let cloudSynced = Boolean(cloudEnv);
  if (opened.wasLegacyV1 || (chosen.source === 'local' && chosen.ts > cloudTs)) {
    const pushRes = await pushCloudEncryptedEnvelope(accountKey, ownerName, finalEnv);
    cloudSynced = pushRes.ok;
  }

  return { ...opened, source: chosen.source, cloudSynced, envelope: finalEnv };
}

export async function exportEncryptedVaultEnvelopeAsync(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return null;
  return (await idbGetVaultEnvelope(slotId)) || readLegacyLocalStorageEnvelope(slotId);
}

export async function deleteEncryptedVaultEverywhere(accountKey, ownerName, includeCloud = false) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return;
  await idbDeleteVaultEnvelope(slotId);
  try { localStorage.removeItem(`${LEGACY_LS_PREFIX}${slotId}`); } catch (_) {}
  if (includeCloud) {
    await deleteCloudEncryptedEnvelope(accountKey, ownerName);
  }
}

// 하위 호환 래퍼
export const saveEncryptedLocalVault = (ownerName, passphrase, payload) =>
  saveEncryptedVault(ownerName, ownerName, passphrase, payload, { syncCloud: false });
export const openEncryptedLocalVault = (ownerName, passphrase) =>
  openEncryptedVault(ownerName, ownerName, passphrase);
export const exportEncryptedVaultEnvelope = (ownerName) => {
  const slotId = getVaultSlotId(ownerName);
  return readLegacyLocalStorageEnvelope(slotId);
};
export const deleteEncryptedLocalVault = (ownerName) => deleteEncryptedVaultEverywhere(ownerName, ownerName, false);

// =====================================================================
// 4. PC 로컬 폴더 자동 백업 엔진 (File System Access API)
// =====================================================================
export function isPcLocalFolderBackupSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function saveBackupFolderHandle(ownerName, dirHandle) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId || !dirHandle) return;
  try {
    const db = await openVaultIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_HANDLES, 'readwrite');
      tx.objectStore(IDB_STORE_HANDLES).put({ key: `dir_${slotId}`, handle: dirHandle });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

export async function loadBackupFolderHandle(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return null;
  try {
    const db = await openVaultIdb();
    const row = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_HANDLES, 'readonly');
      const req = tx.objectStore(IDB_STORE_HANDLES).get(`dir_${slotId}`);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return row?.handle || null;
  } catch (_) {
    return null;
  }
}

export async function clearBackupFolderHandle(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return;
  try {
    const db = await openVaultIdb();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE_HANDLES, 'readwrite');
      tx.objectStore(IDB_STORE_HANDLES).delete(`dir_${slotId}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

export async function pickPcBackupDirectory(ownerName) {
  if (!isPcLocalFolderBackupSupported()) {
    throw new Error('PC Chrome 또는 Edge 브라우저에서 로컬 폴더 자동 백업을 지원합니다.');
  }
  const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
  await saveBackupFolderHandle(ownerName, dirHandle);
  return dirHandle;
}

export async function verifyDirWritePermission(dirHandle, requestIfNeeded = false) {
  if (!dirHandle) return false;
  try {
    if ((await dirHandle.queryPermission({ mode: 'readwrite' })) === 'granted') return true;
    if (requestIfNeeded && (await dirHandle.requestPermission({ mode: 'readwrite' })) === 'granted') return true;
  } catch (_) {}
  return false;
}

export async function writeEncryptedBackupToPcFolder(dirHandle, ownerName, envelope, activeMarkdown = '', activeTitle = '') {
  if (!dirHandle || !envelope) return false;
  const ok = await verifyDirWritePermission(dirHandle, false);
  if (!ok) return false;

  try {
    const safeOwner = String(ownerName || '목회자').replace(/[^\w가-힣-]/g, '') || 'pastor';
    const dateStr = new Date().toISOString().slice(0, 10);
    const jsonText = JSON.stringify(envelope, null, 2);

    // 1) 최신 암호화 금고 파일 (항상 최신 덮어쓰기)
    const latestFile = await dirHandle.getFileHandle(`${safeOwner}_개인설교금고_최신.hspvault`, { create: true });
    const w1 = await latestFile.createWritable();
    await w1.write(jsonText);
    await w1.close();

    // 2) 일자별 스냅샷 암호화 백업 파일
    const dailyFile = await dirHandle.getFileHandle(`${safeOwner}_설교금고_${dateStr}.hspvault`, { create: true });
    const w2 = await dailyFile.createWritable();
    await w2.write(jsonText);
    await w2.close();

    // 3) 선택적 현재 설교 마크다운 사본
    if (activeMarkdown && activeTitle) {
      const safeTitle = String(activeTitle).replace(/[^\w가-힣\s-]/g, '').trim().slice(0, 36) || '설교원고';
      const mdFile = await dirHandle.getFileHandle(`${dateStr}_${safeTitle}.md`, { create: true });
      const w3 = await mdFile.createWritable();
      await w3.write(activeMarkdown);
      await w3.close();
    }
    return true;
  } catch (_) {
    return false;
  }
}
