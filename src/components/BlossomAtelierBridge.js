// src/components/BlossomAtelierBridge.js
// Blossom Atelier Global SaaS Cross-Module Data Bridge
// Connects Glass Art · Paper Topper · Shrinkles · Foaming Ceramic · Simple Studio -> Business OS (Cost / Quote / CRM / SNS & Blog)

const BRIDGE_STORAGE_KEY = 'blossom_atelier_handoff_payload_v50';
const BRIDGE_EVENT_NAME = 'blossom:studio-handoff';

export function sendStudioToBusinessOS(payload = {}) {
  const enriched = {
    id: `ho_${Date.now().toString(36)}`,
    sentAt: new Date().toISOString(),
    craftKey: payload.craftKey || 'glass_art',
    craftLabel: payload.craftLabel || '블라썸 공방 작품',
    title: payload.title || '새 공방 도안',
    widthMm: Number(payload.widthMm) || 150,
    heightMm: Number(payload.heightMm) || 200,
    materialCost: Math.max(0, Math.round(Number(payload.materialCost) || 6500)),
    sellPrice: Math.max(0, Math.round(Number(payload.sellPrice) || 35000)),
    bomSummary: payload.bomSummary || '',
    specsLine: payload.specsLine || '',
    proofDataUrl: payload.proofDataUrl || ''
  };
  try {
    localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(enriched));
  } catch (_) {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BRIDGE_EVENT_NAME, { detail: enriched }));
  }
  return enriched;
}

export function loadLatestStudioHandoff() {
  try {
    const raw = localStorage.getItem(BRIDGE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function clearStudioHandoff() {
  try {
    localStorage.removeItem(BRIDGE_STORAGE_KEY);
  } catch (_) {}
}

export function subscribeStudioHandoff(cb) {
  if (typeof window === 'undefined') return () => {};
  const handler = (e) => {
    if (e?.detail) cb(e.detail);
  };
  window.addEventListener(BRIDGE_EVENT_NAME, handler);
  return () => window.removeEventListener(BRIDGE_EVENT_NAME, handler);
}
