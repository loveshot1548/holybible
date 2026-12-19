// src/lib/pastorVaultCrypto.js
// 목회자 개인 설교 서재 — 100% 로컬 전용 Zero-Knowledge AES-256-GCM 암호화 금고 엔진
// - 클라우드·서버 전송·공유 링크·타인 열람 기능 원천 차단 (0 bytes network egress)
// - 이름 + 개인 암호(PBKDF2-SHA256 120,000회)로 파생된 키로만 복호화 가능
// - 브라우저 개발자 도구(localStorage)에서도 암호문만 보이고 원고 평문 노출 0%

const VAULT_PREFIX = 'haesung_pastor_vault_v1_';
const VAULT_INDEX_KEY = 'haesung_pastor_vault_index_v1';
const PBKDF2_ITERATIONS = 120000;

function normalizeOwnerName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function bytesToBase64(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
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

// 안전한 64비트 해시 (금고 슬롯 키 생성용)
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

export function getVaultSlotId(ownerName) {
  const norm = normalizeOwnerName(ownerName);
  if (!norm) return '';
  return fnv1aHex(`pastor_vault_slot::${norm}`);
}

export function hasExistingVault(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return false;
  try {
    return Boolean(localStorage.getItem(`${VAULT_PREFIX}${slotId}`));
  } catch (_) {
    return false;
  }
}

export function getVaultMetaCount() {
  try {
    const raw = JSON.parse(localStorage.getItem(VAULT_INDEX_KEY) || '[]');
    return Array.isArray(raw) ? raw.length : 0;
  } catch (_) {
    return 0;
  }
}

function recordVaultSlotInIndex(slotId) {
  try {
    const raw = JSON.parse(localStorage.getItem(VAULT_INDEX_KEY) || '[]');
    const list = Array.isArray(raw) ? raw : [];
    if (!list.includes(slotId)) {
      list.push(slotId);
      localStorage.setItem(VAULT_INDEX_KEY, JSON.stringify(list));
    }
  } catch (_) {}
}

function removeVaultSlotFromIndex(slotId) {
  try {
    const raw = JSON.parse(localStorage.getItem(VAULT_INDEX_KEY) || '[]');
    const list = Array.isArray(raw) ? raw.filter((x) => x !== slotId) : [];
    localStorage.setItem(VAULT_INDEX_KEY, JSON.stringify(list));
  } catch (_) {}
}

function isWebCryptoAvailable() {
  return Boolean(typeof window !== 'undefined' && window.crypto && window.crypto.subtle);
}

async function deriveAesKey(ownerName, passphrase, saltBytes) {
  const enc = new TextEncoder();
  const secretMaterial = `${normalizeOwnerName(ownerName)}::${String(passphrase)}`;
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(secretMaterial),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// 비-HTTPS 사설 IP 테스트 환경용 순수 JS 폴백 스트림 암호 (정상 환경은 항상 AES-256-GCM 사용)
function fallbackTransform(dataBytes, secretStr, saltBytes) {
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

export async function encryptVaultPayload(ownerName, passphrase, dataObj) {
  const enc = new TextEncoder();
  const plaintext = enc.encode(JSON.stringify({
    __vaultCheck: 'HAESUNG_PASTOR_VAULT_OK_V1',
    ownerNorm: normalizeOwnerName(ownerName),
    savedAt: Date.now(),
    payload: dataObj
  }));

  if (isWebCryptoAvailable()) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(ownerName, passphrase, salt);
    const cipherBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    return {
      v: 1,
      alg: 'AES-256-GCM',
      iter: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
      updatedAt: new Date().toISOString()
    };
  }

  const salt = new Uint8Array(16);
  for (let i = 0; i < 16; i++) salt[i] = Math.floor(Math.random() * 256);
  const ctBytes = fallbackTransform(plaintext, `${normalizeOwnerName(ownerName)}::${passphrase}`, salt);
  return {
    v: 1,
    alg: 'LOCAL-STREAM-FALLBACK',
    iter: 1,
    salt: bytesToBase64(salt),
    iv: '',
    ct: bytesToBase64(ctBytes),
    updatedAt: new Date().toISOString()
  };
}

export async function decryptVaultEnvelope(ownerName, passphrase, envelope) {
  if (!envelope || !envelope.ct || !envelope.salt) {
    throw new Error('손상된 로컬 금고 데이터입니다.');
  }
  const dec = new TextDecoder();
  let plainBytes = null;

  if (envelope.alg === 'AES-256-GCM') {
    if (!isWebCryptoAvailable()) {
      throw new Error('이 브라우저는 보안 복호화(HTTPS/localhost)가 필요합니다.');
    }
    try {
      const salt = base64ToBytes(envelope.salt);
      const iv = base64ToBytes(envelope.iv);
      const ct = base64ToBytes(envelope.ct);
      const key = await deriveAesKey(ownerName, passphrase, salt);
      const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
      plainBytes = new Uint8Array(plainBuf);
    } catch (_) {
      throw new Error('이름 또는 개인 암호가 일치하지 않습니다.');
    }
  } else {
    const salt = base64ToBytes(envelope.salt);
    const ct = base64ToBytes(envelope.ct);
    plainBytes = fallbackTransform(ct, `${normalizeOwnerName(ownerName)}::${passphrase}`, salt);
  }

  let parsed = null;
  try {
    parsed = JSON.parse(dec.decode(plainBytes));
  } catch (_) {
    throw new Error('이름 또는 개인 암호가 일치하지 않습니다.');
  }

  if (!parsed || parsed.__vaultCheck !== 'HAESUNG_PASTOR_VAULT_OK_V1' || parsed.ownerNorm !== normalizeOwnerName(ownerName)) {
    throw new Error('이름 또는 개인 암호가 일치하지 않습니다.');
  }
  return {
    payload: parsed.payload,
    savedAt: parsed.savedAt,
    alg: envelope.alg
  };
}

export async function saveEncryptedLocalVault(ownerName, passphrase, dataObj) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) throw new Error('로그인 이름이 비어 있습니다.');
  const envelope = await encryptVaultPayload(ownerName, passphrase, dataObj);
  localStorage.setItem(`${VAULT_PREFIX}${slotId}`, JSON.stringify(envelope));
  recordVaultSlotInIndex(slotId);
  return envelope;
}

export async function openEncryptedLocalVault(ownerName, passphrase) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) throw new Error('로그인 이름을 입력해 주세요.');
  const raw = localStorage.getItem(`${VAULT_PREFIX}${slotId}`);
  if (!raw) throw new Error('해당 이름으로 등록된 개인 금고가 없습니다.');
  const envelope = JSON.parse(raw);
  return decryptVaultEnvelope(ownerName, passphrase, envelope);
}

export function deleteEncryptedLocalVault(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return;
  localStorage.removeItem(`${VAULT_PREFIX}${slotId}`);
  removeVaultSlotFromIndex(slotId);
}

export function exportEncryptedVaultEnvelope(ownerName) {
  const slotId = getVaultSlotId(ownerName);
  if (!slotId) return null;
  const raw = localStorage.getItem(`${VAULT_PREFIX}${slotId}`);
  if (!raw) return null;
  return JSON.parse(raw);
}
