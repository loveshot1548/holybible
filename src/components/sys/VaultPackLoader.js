// src/components/sys/VaultPackLoader.js
// AES-256 암호화 클라우드 마스터 팩 공용 로더 (메모리 전용 복호화 · localStorage 평문 저장 0%)
import { supabase } from '../../lib/supabase';
import { decVault } from '../../lib/privateVault';

export const CLOUD_VAULT_MASTER_PACK_KEY = 'gtc_sm_content_pack_v1';

let _memPackCache = null;
let _memPackLoadedAt = 0;
let _inflightPromise = null;

export function invalidateVaultPackCache() {
  _memPackCache = null;
  _memPackLoadedAt = 0;
  _inflightPromise = null;
}

export function resolvePackTokens(value, tokens = {}) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    let out = value;
    Object.entries(tokens).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        out = out.split(k).join(String(v));
      }
    });
    return out;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolvePackTokens(item, tokens));
  }
  if (typeof value === 'object') {
    const out = {};
    Object.keys(value).forEach((k) => {
      out[k] = resolvePackTokens(value[k], tokens);
    });
    return out;
  }
  return value;
}

export async function fetchVaultMasterPack({ force = false } = {}) {
  if (!supabase) return null;
  if (!force && _memPackCache && Date.now() - _memPackLoadedAt < 60000) {
    return _memPackCache;
  }
  if (!force && _inflightPromise) return _inflightPromise;

  _inflightPromise = (async () => {
    try {
      const { data, error } = await supabase
        .from('private_sync_store')
        .select('payload')
        .eq('key', CLOUD_VAULT_MASTER_PACK_KEY)
        .maybeSingle();
      if (error || !data?.payload) return null;
      const decrypted = decVault(data.payload);
      if (!decrypted) return null;
      const parsed = JSON.parse(decrypted);
      if (parsed && typeof parsed === 'object') {
        _memPackCache = parsed;
        _memPackLoadedAt = Date.now();
        return parsed;
      }
    } catch (_) {
      return null;
    } finally {
      _inflightPromise = null;
    }
    return null;
  })();

  return _inflightPromise;
}

export function subscribeVaultPackUpdates(onUpdated) {
  if (!supabase) return () => {};
  const chName = `gtc_master_pack_rt_${Math.random().toString(36).slice(2, 8)}`;
  const ch = supabase
    .channel(chName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'private_sync_store',
        filter: `key=eq.${CLOUD_VAULT_MASTER_PACK_KEY}`
      },
      async () => {
        invalidateVaultPackCache();
        const fresh = await fetchVaultMasterPack({ force: true });
        if (typeof onUpdated === 'function') onUpdated(fresh);
      }
    )
    .subscribe();

  return () => {
    try {
      supabase.removeChannel(ch);
    } catch (_) {}
  };
}
