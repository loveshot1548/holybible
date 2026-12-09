// src/lib/privateVault.js
// 서버 검증 세션 토큰 · 런타임 복호화 키 관리 모듈 (클라이언트 코드 내 키/실명/평문 0건)
import { useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import { supabase } from './supabase';

const SESSION_TOKEN_KEY = 'gtc_private_session_token';
export const ENC_PREFIX = 'ENC_SEC_v2::';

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

// 3) 로그아웃 시 서버 세션 즉시 폐기 + 메모리 키 소거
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
  } catch (_) {}

  currentVault = { ...EMPTY_VAULT, checked: true };
  notifyListeners();

  if (supabase && token) {
    try {
      await supabase.rpc('revoke_private_session', { p_token: token });
    } catch (_) {}
  }
};

// 4) 제어센터 PIN 서버 검증 및 변경 (owner 세션 전용)
export const verifyOrUpdatePrivatePin = async (pinPlain, newPinPlain = null) => {
  if (!supabase || !currentVault.authorized || currentVault.role !== 'owner' || !currentVault.token) {
    return { ok: false, reason: 'unauthorized' };
  }
  try {
    const pinHash = await sha256Hex(pinPlain);
    const newPinHash = newPinPlain ? await sha256Hex(newPinPlain) : null;
    const { data, error } = await supabase.rpc('verify_or_update_private_pin', {
      p_token: currentVault.token,
      p_pin_hash: pinHash,
      p_new_pin_hash: newPinHash
    });
    if (error || !data) return { ok: false, reason: 'error' };
    return data;
  } catch (_) {
    return { ok: false, reason: 'error' };
  }
};

// =====================================================================
// AES-256 런타임 암복호화 유틸리티 (메모리 키만 사용)
// =====================================================================
export const encVault = (plainText) => {
  if (!plainText || typeof plainText !== 'string') return plainText;
  if (!currentVault.saltKey) return plainText;
  if (plainText.startsWith(ENC_PREFIX)) return plainText;
  try {
    const cipher = CryptoJS.AES.encrypt(plainText, currentVault.saltKey).toString();
    return `${ENC_PREFIX}${cipher}`;
  } catch (_) {
    return plainText;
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
  if (!currentVault.chatKey) return plainText;
  try {
    return CryptoJS.AES.encrypt(plainText, currentVault.chatKey).toString();
  } catch (_) {
    return plainText;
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
    localStorage.setItem(key, encVault(raw));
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
    localStorage.setItem(key, encChat(JSON.stringify(value)));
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