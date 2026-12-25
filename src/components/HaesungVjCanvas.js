// src/components/HaesungVjCanvas.js
// Shared Ultra-HD 60fps Audio-Reactive Neon & Worship Motion Background Engine + High-Density Optical Sheet Music Slicer
import React, { useEffect, useRef } from 'react';

export const MUSIC_WORSHIP_SYNC_CHANNEL = 'haesung_music_worship_live_sync_v2';
export const MUSIC_WORSHIP_SYNC_KEY = 'haesung_music_worship_bridge_v2';

export const WORSHIP_VJ_SCENES = [
  // 네온 · 찬양 · 유스 워십 절정 팩
  { id: 'neon_aurora', label: '네온 오로라 리본', cat: '네온', tag: '4K', c1: '#050816', c2: '#0F172A', a1: '#00F5D4', a2: '#9B5DE5', a3: '#F15BB5' },
  { id: 'cyber_horizon', label: '네온 워십 호라이즌', cat: '네온', tag: '4K', c1: '#060414', c2: '#1B0B3B', a1: '#00BBF9', a2: '#F15BB5', a3: '#FEE440' },
  { id: 'neon_prism', label: '성전 네온 프리즘', cat: '네온', tag: '4K', c1: '#040712', c2: '#111827', a1: '#38BDF8', a2: '#C084FC', a3: '#34D399' },
  { id: 'beat_rings', label: '일렉트릭 펄스 링', cat: '네온', tag: '4K', c1: '#050510', c2: '#140B29', a1: '#F43F5E', a2: '#38BDF8', a3: '#FACC15' },
  { id: 'laser_sweep', label: '딥 블랙 레이저 빔', cat: '네온', tag: '4K', c1: '#02040A', c2: '#0B1120', a1: '#22D3EE', a2: '#E879F9', a3: '#FDE047' },
  // 주일 대예배 · 은혜 · 묵상 4K 모션 팩
  { id: 'grace_ocean', label: '은혜의 파도', cat: '주일', tag: '4K', c1: '#061B2E', c2: '#0F3B5C', a1: '#38BDF8', a2: '#7DD3FC', a3: '#E0F2FE' },
  { id: 'cross_rays', label: '십자가 광선 빛줄기', cat: '설교', tag: '4K', c1: '#140D07', c2: '#2D1B0C', a1: '#F59E0B', a2: '#FDE68A', a3: '#FFFBEB' },
  { id: 'sanctuary_gold', label: '교회 성전 황금빛', cat: '예배', tag: '4K', c1: '#12101A', c2: '#271E12', a1: '#EAB308', a2: '#FEF08A', a3: '#FB923C' },
  { id: 'galilee_sunset', label: '노을빛 갈릴리', cat: '찬양', tag: '4K', c1: '#1E1025', c2: '#5B2333', a1: '#FB7185', a2: '#FDBA74', a3: '#FDE047' },
  { id: 'purple_beams', label: '보라 영광 빛줄기', cat: '찬양', tag: '4K', c1: '#100824', c2: '#2E1065', a1: '#A855F7', a2: '#E879F9', a3: '#60A5FA' },
  { id: 'forest_sunlight', label: '숲속 햇살 묵상', cat: '묵상', tag: '4K', c1: '#051B14', c2: '#113C2E', a1: '#34D399', a2: '#A7F3D0', a3: '#FEF08A' },
  { id: 'holy_embers', label: '성령의 불꽃 파티클', cat: '집회', tag: '4K', c1: '#160606', c2: '#3B0D0C', a1: '#F97316', a2: '#EF4444', a3: '#FDE047' },
  { id: 'deep_nebula', label: '은하수 성단 스타필드', cat: '찬양', tag: '4K', c1: '#030614', c2: '#0F1B3D', a1: '#60A5FA', a2: '#C084FC', a3: '#F8FAFC' },
  { id: 'dawn_mist', label: '새벽기도 여명 안개', cat: '새벽', tag: '4K', c1: '#0B132B', c2: '#1C2541', a1: '#93C5FD', a2: '#FDE68A', a3: '#E2E8F0' },
  { id: 'festive_bokeh', label: '크리스마스 골드 보케', cat: '절기', tag: '4K', c1: '#15080B', c2: '#2D1115', a1: '#FACC15', a2: '#FB7185', a3: '#FEF3C7' },
  { id: 'blossom_pastel', label: '블라썸 감성 오로라', cat: '블라썸', tag: '4K', c1: '#1F1619', c2: '#3D272E', a1: '#F4A29E', a2: '#FDE2D2', a3: '#B8E0D2' }
];

export const WORSHIP_VJ_MAP = WORSHIP_VJ_SCENES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

// =====================================================================
// Cross-Window Music <-> Worship Live Sync Bus
// =====================================================================
export function publishMusicWorshipSync(eventObj) {
  const payload = { ...eventObj, ts: Date.now() };
  try {
    localStorage.setItem(MUSIC_WORSHIP_SYNC_KEY, JSON.stringify(payload));
  } catch (_) {}
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(MUSIC_WORSHIP_SYNC_CHANNEL);
      bc.postMessage(payload);
      bc.close();
    }
  } catch (_) {}
}

export function subscribeMusicWorshipSync(handler) {
  let bc = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(MUSIC_WORSHIP_SYNC_CHANNEL);
      bc.onmessage = (e) => { if (e.data) handler(e.data); };
    } catch (_) {}
  }
  const onStorage = (e) => {
    if (e.key === MUSIC_WORSHIP_SYNC_KEY && e.newValue) {
      try { handler(JSON.parse(e.newValue)); } catch (_) {}
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    if (bc) try { bc.close(); } catch (_) {}
  };
}

// =====================================================================
// Procedural 60fps High-DPI Worship & Neon VJ Canvas Renderer
// =====================================================================
export function drawWorshipVjFrame(ctx, W, H, sceneId, tSec, energy = 0.25, bass = 0.2, treble = 0.2, opts = {}) {
  const scene = WORSHIP_VJ_MAP[sceneId] || WORSHIP_VJ_SCENES[0];
  const speed = Number(opts.speed) || 1.0;
  const glow = Number(opts.glow) || 1.0;
  const t = tSec * speed;
  const pulse = 1 + bass * 0.42 * glow;

  // Base deep gradient
  const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
  bg.addColorStop(0, scene.c1);
  bg.addColorStop(1, scene.c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();

  if (sceneId === 'cyber_horizon') {
    // Synthwave / Neon Worship Perspective Grid + Sun Orb
    const horizonY = H * 0.56;
    const sunR = Math.min(W, H) * (0.19 + bass * 0.05);
    const sg = ctx.createRadialGradient(W / 2, horizonY - sunR * 0.3, sunR * 0.1, W / 2, horizonY - sunR * 0.3, sunR * 1.4);
    sg.addColorStop(0, scene.a3);
    sg.addColorStop(0.5, scene.a2);
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(W / 2, horizonY - sunR * 0.3, sunR * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Horizon Glow Line
    ctx.strokeStyle = scene.a1;
    ctx.lineWidth = 2 + bass * 3;
    ctx.beginPath(); ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY); ctx.stroke();

    // Moving perspective horizontal grid lines
    ctx.strokeStyle = `${scene.a1}88`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      const f = ((i / 14) + (t * 0.28) % 1) % 1;
      const y = horizonY + Math.pow(f, 2.2) * (H - horizonY);
      ctx.globalAlpha = 0.15 + f * 0.7;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Radiating vertical perspective lines
    for (let v = -9; v <= 9; v++) {
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(W / 2 + v * (W * 0.025), horizonY);
      ctx.lineTo(W / 2 + v * (W * 0.16), H);
      ctx.stroke();
    }
  } else if (sceneId === 'cross_rays' || sceneId === 'sanctuary_gold' || sceneId === 'purple_beams') {
    // Volumetric God-Rays + Subtle Cross Light Beam
    const cx = W * 0.5;
    const cy = H * 0.34;
    const rayCnt = 16;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rayCnt; i++) {
      const ang = (i / rayCnt) * Math.PI * 2 + Math.sin(t * 0.25 + i) * 0.08 + t * 0.04;
      const spread = 0.08 + (i % 3) * 0.035;
      const len = Math.max(W, H) * 1.1;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, len * 0.72);
      rg.addColorStop(0, `${scene.a2}55`);
      rg.addColorStop(0.45, `${scene.a1}22`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, len, ang - spread, ang + spread);
      ctx.closePath();
      ctx.fill();
    }
    // Cross volumetric glow for cross_rays
    if (sceneId === 'cross_rays') {
      ctx.fillStyle = `${scene.a2}28`;
      const cw = Math.max(12, W * 0.024 * pulse);
      ctx.fillRect(cx - cw / 2, H * 0.12, cw, H * 0.68);
      ctx.fillRect(cx - W * 0.15, H * 0.30 - cw / 2, W * 0.30, cw);
    }
    // Floating golden dust motes
    for (let i = 0; i < 42; i++) {
      const px = ((Math.sin(i * 19.3 + t * 0.18) * 0.5 + 0.5) * W);
      const py = ((i * 37.1 - t * (16 + (i % 5) * 6)) % H + H) % H;
      const r = (1.2 + (i % 4) * 0.9) * pulse;
      ctx.fillStyle = i % 2 === 0 ? scene.a2 : scene.a3;
      ctx.globalAlpha = 0.28 + Math.sin(t * 2 + i) * 0.22;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sceneId === 'grace_ocean' || sceneId === 'galilee_sunset' || sceneId === 'dawn_mist') {
    // Layered Volumetric Wave Ribbons & Horizon Sun/Moon Glow
    const orbX = W * (0.5 + Math.sin(t * 0.12) * 0.12);
    const orbY = H * 0.30;
    const og = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, Math.min(W, H) * 0.55);
    og.addColorStop(0, `${scene.a3}75`);
    og.addColorStop(0.45, `${scene.a1}38`);
    og.addColorStop(1, 'transparent');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, W, H);

    for (let l = 0; l < 6; l++) {
      const baseY = H * (0.46 + l * 0.09);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += Math.max(12, Math.floor(W / 44))) {
        const y =
          baseY +
          Math.sin(x * 0.008 + t * (0.65 + l * 0.14) + l * 1.4) * (12 + bass * 22) +
          Math.cos(x * 0.015 - t * 0.4 + l) * (6 + treble * 10);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = l % 2 === 0 ? `${scene.a1}2C` : `${scene.a2}24`;
      ctx.fill();
      ctx.strokeStyle = `${scene.a3}44`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (sceneId === 'neon_prism' || sceneId === 'beat_rings') {
    // Sacred Neon Concentric Pulse Rings / Rotating Prism Geometry
    ctx.globalCompositeOperation = 'lighter';
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.54;
    const count = sceneId === 'beat_rings' ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const f = ((i / count) + (t * 0.18)) % 1;
      const r = (0.12 + f * 0.92) * maxR * (0.9 + bass * 0.28);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (i % 2 === 0 ? 0.25 : -0.20) + i * 0.5);
      ctx.strokeStyle = i % 3 === 0 ? scene.a1 : i % 3 === 1 ? scene.a2 : scene.a3;
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.72;
      ctx.lineWidth = 2.0 + bass * 4.0;
      ctx.beginPath();
      if (sceneId === 'beat_rings') {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      } else {
        const sides = 6;
        for (let s = 0; s <= sides; s++) {
          const a = (s / sides) * Math.PI * 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (sceneId === 'laser_sweep') {
    // Stage Neon Laser Sweep Beams
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const ox = W * ((i + 0.5) / 9);
      const sway = Math.sin(t * (0.7 + (i % 3) * 0.35) + i) * W * 0.36;
      const lg = ctx.createLinearGradient(ox, 0, ox + sway, H);
      const col = i % 3 === 0 ? scene.a1 : i % 3 === 1 ? scene.a2 : scene.a3;
      lg.addColorStop(0, `${col}99`);
      lg.addColorStop(0.7, `${col}22`);
      lg.addColorStop(1, 'transparent');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(ox - 4, 0);
      ctx.lineTo(ox + 4, 0);
      ctx.lineTo(ox + sway + 34 * pulse, H);
      ctx.lineTo(ox + sway - 34 * pulse, H);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sceneId === 'holy_embers' || sceneId === 'festive_bokeh' || sceneId === 'deep_nebula') {
    // Rich Floating Glowing Orbs / Nebula Clouds / Embers
    ctx.globalCompositeOperation = 'lighter';
    const blobs = 4;
    for (let b = 0; b < blobs; b++) {
      const bx = W * (0.25 + 0.5 * (Math.sin(t * 0.2 + b * 2.1) * 0.5 + 0.5));
      const by = H * (0.25 + 0.5 * (Math.cos(t * 0.17 + b * 1.7) * 0.5 + 0.5));
      const br = Math.min(W, H) * (0.38 + bass * 0.14);
      const rg = ctx.createRadialGradient(bx, by, 4, bx, by, br);
      const col = b % 2 === 0 ? scene.a1 : scene.a2;
      rg.addColorStop(0, `${col}40`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
    const pCnt = sceneId === 'deep_nebula' ? 75 : 46;
    for (let i = 0; i < pCnt; i++) {
      const px = ((i * 97.3 + Math.sin(t * 0.4 + i) * 35) % W + W) % W;
      const py = sceneId === 'holy_embers'
        ? ((H - ((t * (28 + (i % 5) * 14) + i * 41) % (H + 40))) + H) % H
        : ((i * 53.7 + Math.cos(t * 0.3 + i) * 28) % H + H) % H;
      const r = sceneId === 'festive_bokeh'
        ? (6 + (i % 5) * 6.5) * pulse
        : (1.2 + (i % 4) * 1.3) * pulse;
      ctx.fillStyle = i % 3 === 0 ? scene.a1 : i % 3 === 1 ? scene.a2 : scene.a3;
      ctx.globalAlpha = sceneId === 'festive_bokeh' ? 0.22 + (i % 3) * 0.08 : 0.45 + Math.sin(t * 3 + i) * 0.3;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Default & Neon Aurora Ribbons / Forest Sunlight / Blossom Pastel
    ctx.globalCompositeOperation = 'lighter';
    for (let r = 0; r < 5; r++) {
      const col = r % 3 === 0 ? scene.a1 : r % 3 === 1 ? scene.a2 : scene.a3;
      const cy = H * (0.22 + r * 0.15);
      const rg = ctx.createLinearGradient(0, cy - H * 0.22, W, cy + H * 0.22);
      rg.addColorStop(0, 'transparent');
      rg.addColorStop(0.35, `${col}52`);
      rg.addColorStop(0.65, `${col}3A`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      for (let x = 0; x <= W; x += Math.max(14, Math.floor(W / 32))) {
        const y =
          cy +
          Math.sin(x * 0.0055 + t * (0.42 + r * 0.1) + r * 1.6) * (H * 0.11 * pulse) +
          Math.cos(x * 0.011 - t * 0.3 + r) * (H * 0.045);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, cy + H * 0.28);
      ctx.lineTo(0, cy + H * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    // Subtle shimmering particles
    for (let i = 0; i < 28; i++) {
      const px = ((i * 73.1 + t * 9) % W + W) % W;
      const py = ((i * 41.9 + Math.sin(t + i) * 18) % H + H) % H;
      ctx.fillStyle = scene.a3;
      ctx.globalAlpha = 0.22 + Math.sin(t * 2.4 + i) * 0.18;
      ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();

  // Subtle bottom audio reactive energy ribbon (only when audioReactive & energy > 0.04)
  if (opts.audioBars && Array.isArray(opts.bars) && opts.bars.length > 0) {
    ctx.save();
    const bars = opts.bars;
    const bw = W / bars.length;
    for (let i = 0; i < bars.length; i++) {
      const bh = (bars[i] / 255) * H * 0.22;
      ctx.fillStyle = `${scene.a1}55`;
      ctx.fillRect(i * bw + 1, H - bh, Math.max(2, bw - 2), bh);
    }
    ctx.restore();
  }

  // Optional smooth vignette for text readability
  if (opts.vignette !== false) {
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }
}

export default function HaesungVjCanvas({
  sceneId = 'neon_aurora',
  animate = true,
  speed = 1.0,
  glow = 1.0,
  audioBars = false,
  getEnergyFn = null,
  vignette = true,
  className = 'w-full h-full'
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let rafId = 0;
    const startTs = performance.now();

    const drawOnce = (now) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      const targetW = Math.max(160, Math.round(rect.width * dpr));
      const targetH = Math.max(90, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const ctx = canvas.getContext('2d');
      const tSec = (now - startTs) / 1000;
      const spec = typeof getEnergyFn === 'function' ? getEnergyFn() : { energy: 0.22, bass: 0.18, treble: 0.18, bars: [] };
      drawWorshipVjFrame(ctx, targetW, targetH, sceneId, tSec, spec.energy, spec.bass, spec.treble, {
        speed,
        glow,
        audioBars,
        bars: spec.bars,
        vignette
      });
      if (animate) {
        rafId = requestAnimationFrame(drawOnce);
      }
    };

    rafId = requestAnimationFrame(drawOnce);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [sceneId, animate, speed, glow, audioBars, getEnergyFn, vignette]);

  return <canvas ref={canvasRef} className={className} />;
}

// Static thumbnail cache for fast selector grids (no 16 concurrent RAF loops!)
const _vjThumbCache = new Map();
export function getVjSceneThumbUrl(sceneId) {
  if (_vjThumbCache.has(sceneId)) return _vjThumbCache.get(sceneId);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 135;
  const ctx = c.getContext('2d');
  drawWorshipVjFrame(ctx, 240, 135, sceneId, 2.6, 0.45, 0.38, 0.35, { speed: 1, glow: 1.1, vignette: true });
  const url = c.toDataURL('image/jpeg', 0.82);
  _vjThumbCache.set(sceneId, url);
  return url;
}

// =====================================================================
// HIGH-DENSITY OPTICAL SHEET MUSIC SCANNER & INTELLIGENT SYSTEM SLICER
// (Horizontal Projection Ink-Density + Whitespace Valley Detection — NEVER cuts mid-staff/mid-lyric!)
// =====================================================================
export function analyzeSheetMusicCutLines(imgEl, opts = {}) {
  const { sensitivity = 0.55, minSystemHeightPct = 0.085, maxScanW = 1100 } = opts;
  const natW = imgEl.naturalWidth || imgEl.width || 800;
  const natH = imgEl.naturalHeight || imgEl.height || 1100;
  const scale = Math.min(1, maxScanW / Math.max(1, natW));
  const w = Math.max(120, Math.round(natW * scale));
  const h = Math.max(160, Math.round(natH * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h).data;
  const xStart = Math.floor(w * 0.05);
  const xEnd = Math.ceil(w * 0.95);
  const spanW = Math.max(1, xEnd - xStart);

  // 1) Row-by-row high-density ink profile + staff-line spike detection
  const rowDensity = new Float32Array(h);
  const inkThresh = 195 + Math.round((sensitivity - 0.5) * 45);
  for (let y = 0; y < h; y++) {
    let dark = 0;
    const rowOff = y * w * 4;
    for (let x = xStart; x < xEnd; x++) {
      const o = rowOff + x * 4;
      const lum = imgData[o] * 0.299 + imgData[o + 1] * 0.587 + imgData[o + 2] * 0.114;
      if (lum < inkThresh) dark++;
    }
    rowDensity[y] = dark / spanW;
  }

  // 2) Smooth density with 5px box window to bridge tiny staff gaps while keeping true system valleys crisp
  const smooth = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let s = 0, cnt = 0;
    for (let k = -2; k <= 2; k++) {
      const yy = y + k;
      if (yy >= 0 && yy < h) { s += rowDensity[yy]; cnt++; }
    }
    smooth[y] = s / cnt;
  }

  // 3) Trim top/bottom pure whitespace margins
  const valleyCut = 0.008 + (1 - sensitivity) * 0.010;
  let topContent = 0;
  while (topContent < h - 1 && smooth[topContent] <= valleyCut) topContent++;
  let botContent = h - 1;
  while (botContent > topContent && smooth[botContent] <= valleyCut) botContent--;

  // 4) Find all genuine whitespace valleys inside [topContent .. botContent]
  const minValleyPx = Math.max(8, Math.round(h * (0.011 + (1 - sensitivity) * 0.012)));
  const valleys = [];
  let inV = false;
  let vStart = 0;
  for (let y = topContent; y <= botContent; y++) {
    if (smooth[y] <= valleyCut) {
      if (!inV) { inV = true; vStart = y; }
    } else if (inV) {
      const vLen = y - vStart;
      if (vLen >= minValleyPx) {
        valleys.push({ start: vStart, end: y - 1, mid: Math.round((vStart + y - 1) / 2), height: vLen });
      }
      inV = false;
    }
  }

  // 5) Select system boundary cuts respecting minimum musical system height (staff + lyrics together!)
  const minSysPx = Math.max(40, Math.round(h * minSystemHeightPct));
  const cutsPx = [];
  let lastCut = Math.max(0, topContent - 6);
  valleys.forEach((v) => {
    if (v.mid - lastCut >= minSysPx && botContent - v.mid >= minSysPx * 0.72) {
      cutsPx.push(v.mid);
      lastCut = v.mid;
    }
  });

  const topRatio = Math.max(0, (topContent - 8) / h);
  const botRatio = Math.min(1, (botContent + 10) / h);
  const cutRatios = cutsPx.map((px) => Number((px / h).toFixed(4)));

  return {
    width: natW,
    height: natH,
    topRatio,
    botRatio,
    cutRatios,
    detectedSystems: cutRatios.length + 1
  };
}

export function sliceSheetMusicByRatios(imgEl, topRatio = 0, botRatio = 1, cutRatios = []) {
  const natW = imgEl.naturalWidth || imgEl.width || 800;
  const natH = imgEl.naturalHeight || imgEl.height || 1100;
  const sorted = [topRatio, ...cutRatios.filter((r) => r > topRatio + 0.02 && r < botRatio - 0.02).sort((a, b) => a - b), botRatio];

  const slices = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const sy = Math.max(0, Math.floor(sorted[i] * natH));
    const ey = Math.min(natH, Math.ceil(sorted[i + 1] * natH));
    const sh = Math.max(16, ey - sy);

    const out = document.createElement('canvas');
    const maxW = 1440;
    const sc = Math.min(1, maxW / natW);
    out.width = Math.round(natW * sc);
    out.height = Math.round(sh * sc);
    const octx = out.getContext('2d');
    octx.fillStyle = '#FFFFFF';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(imgEl, 0, sy, natW, sh, 0, 0, out.width, out.height);
    slices.push({
      id: `slice_${i + 1}_${Date.now().toString(36)}`,
      index: i + 1,
      startPct: Math.round(sorted[i] * 100),
      endPct: Math.round(sorted[i + 1] * 100),
      dataUrl: out.toDataURL('image/png')
    });
  }
  return slices;
}
