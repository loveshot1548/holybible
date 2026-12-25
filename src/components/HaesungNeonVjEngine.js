// src/components/HaesungNeonVjEngine.js
// Ultra-HD 60fps Audio-Reactive Neon & Worship 4K Motion Background Engine
// Shared seamlessly by HaesungMusicStudio (VJ Stage) & HaesungWorshipLive (bgType: 'neon_vj')
import React, { useEffect, useRef } from 'react';

export const NEON_WORSHIP_SCENES = [
  { id: 'neon_aurora', label: '네온 오로라 리본', cat: '네온', tag: '4K', c1: '#050816', c2: '#0F172A', a1: '#00F5D4', a2: '#9B5DE5', a3: '#F15BB5', textColor: '#FFFFFF', accentColor: '#00F5D4', isLight: false },
  { id: 'cyber_horizon', label: '네온 워십 호라이즌', cat: '네온', tag: '4K', c1: '#060414', c2: '#1B0B3B', a1: '#00BBF9', a2: '#F15BB5', a3: '#FEE440', textColor: '#FFFFFF', accentColor: '#FEE440', isLight: false },
  { id: 'neon_prism', label: '성전 네온 프리즘', cat: '네온', tag: '4K', c1: '#040712', c2: '#111827', a1: '#38BDF8', a2: '#C084FC', a3: '#34D399', textColor: '#FFFFFF', accentColor: '#38BDF8', isLight: false },
  { id: 'beat_rings', label: '일렉트릭 펄스 링', cat: '네온', tag: '4K', c1: '#050510', c2: '#140B29', a1: '#F43F5E', a2: '#38BDF8', a3: '#FACC15', textColor: '#FFFFFF', accentColor: '#FACC15', isLight: false },
  { id: 'laser_sweep', label: '딥 블랙 레이저 빔', cat: '네온', tag: '4K', c1: '#02040A', c2: '#0B1120', a1: '#22D3EE', a2: '#E879F9', a3: '#FDE047', textColor: '#FFFFFF', accentColor: '#22D3EE', isLight: false },
  { id: 'grace_ocean', label: '은혜의 파도 4K', cat: '주일', tag: '4K', c1: '#061B2E', c2: '#0F3B5C', a1: '#38BDF8', a2: '#7DD3FC', a3: '#E0F2FE', textColor: '#FFFFFF', accentColor: '#7DD3FC', isLight: false },
  { id: 'cross_rays', label: '십자가 광선 빛줄기', cat: '설교', tag: '4K', c1: '#140D07', c2: '#2D1B0C', a1: '#F59E0B', a2: '#FDE68A', a3: '#FFFBEB', textColor: '#FFFBEB', accentColor: '#FBBF24', isLight: false },
  { id: 'sanctuary_gold', label: '교회 성전 황금빛', cat: '예배', tag: '4K', c1: '#12101A', c2: '#271E12', a1: '#EAB308', a2: '#FEF08A', a3: '#FB923C', textColor: '#FFFBEB', accentColor: '#FACC15', isLight: false },
  { id: 'galilee_sunset', label: '노을빛 갈릴리', cat: '찬양', tag: '4K', c1: '#1E1025', c2: '#5B2333', a1: '#FB7185', a2: '#FDBA74', a3: '#FDE047', textColor: '#FFFFFF', accentColor: '#FDBA74', isLight: false },
  { id: 'purple_beams', label: '보라 영광 빛줄기', cat: '찬양', tag: '4K', c1: '#100824', c2: '#2E1065', a1: '#A855F7', a2: '#E879F9', a3: '#60A5FA', textColor: '#FFFFFF', accentColor: '#E879F9', isLight: false },
  { id: 'forest_sunlight', label: '숲속 햇살 묵상', cat: '묵상', tag: '4K', c1: '#051B14', c2: '#113C2E', a1: '#34D399', a2: '#A7F3D0', a3: '#FEF08A', textColor: '#ECFDF5', accentColor: '#A7F3D0', isLight: false },
  { id: 'holy_embers', label: '성령의 불꽃 파티클', cat: '집회', tag: '4K', c1: '#160606', c2: '#3B0D0C', a1: '#F97316', a2: '#EF4444', a3: '#FDE047', textColor: '#FFFFFF', accentColor: '#FDE047', isLight: false },
  { id: 'deep_nebula', label: '은하수 성단 스타필드', cat: '찬양', tag: '4K', c1: '#030614', c2: '#0F1B3D', a1: '#60A5FA', a2: '#C084FC', a3: '#F8FAFC', textColor: '#FFFFFF', accentColor: '#93C5FD', isLight: false },
  { id: 'dawn_mist', label: '새벽기도 여명 안개', cat: '새벽', tag: '4K', c1: '#0B132B', c2: '#1C2541', a1: '#93C5FD', a2: '#FDE68A', a3: '#E2E8F0', textColor: '#F8FAFC', accentColor: '#FDE68A', isLight: false },
  { id: 'festive_bokeh', label: '성탄 골드 보케', cat: '절기', tag: '4K', c1: '#15080B', c2: '#2D1115', a1: '#FACC15', a2: '#FB7185', a3: '#FEF3C7', textColor: '#FFFBEB', accentColor: '#FACC15', isLight: false },
  { id: 'blossom_pastel', label: '블라썸 감성 오로라', cat: '블라썸', tag: '4K', c1: '#1F1418', c2: '#3D252E', a1: '#F4A29E', a2: '#FDE2D2', a3: '#B8E0D2', textColor: '#FFF7F5', accentColor: '#FDE2D2', isLight: false }
];

export const NEON_WORSHIP_MAP = NEON_WORSHIP_SCENES.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

export function renderNeonWorshipFrame(ctx, W, H, sceneId, tSec, energy = 0.24, bass = 0.2, treble = 0.2, opts = {}) {
  const scene = NEON_WORSHIP_MAP[sceneId] || NEON_WORSHIP_SCENES[0];
  const speed = Math.max(0.15, Number(opts.speed) || 1.0);
  const glow = Math.max(0.3, Number(opts.glow) || 1.0);
  const t = tSec * speed;
  const pulse = 1 + bass * 0.48 * glow;

  const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
  bg.addColorStop(0, scene.c1);
  bg.addColorStop(1, scene.c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.save();

  if (sceneId === 'cyber_horizon') {
    const horizonY = H * 0.56;
    const sunR = Math.min(W, H) * (0.19 + bass * 0.055);
    const sg = ctx.createRadialGradient(W / 2, horizonY - sunR * 0.28, sunR * 0.08, W / 2, horizonY - sunR * 0.28, sunR * 1.45);
    sg.addColorStop(0, scene.a3);
    sg.addColorStop(0.5, scene.a2);
    sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(W / 2, horizonY - sunR * 0.28, sunR * 1.45, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = scene.a1;
    ctx.lineWidth = 2 + bass * 3.5;
    ctx.beginPath(); ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY); ctx.stroke();

    ctx.strokeStyle = `${scene.a1}88`;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 14; i++) {
      const f = ((i / 14) + (t * 0.28) % 1) % 1;
      const y = horizonY + Math.pow(f, 2.15) * (H - horizonY);
      ctx.globalAlpha = 0.16 + f * 0.72;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let v = -9; v <= 9; v++) {
      ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.moveTo(W / 2 + v * (W * 0.025), horizonY);
      ctx.lineTo(W / 2 + v * (W * 0.165), H);
      ctx.stroke();
    }
  } else if (sceneId === 'cross_rays' || sceneId === 'sanctuary_gold' || sceneId === 'purple_beams') {
    const cx = W * 0.5;
    const cy = H * 0.34;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + Math.sin(t * 0.25 + i) * 0.08 + t * 0.04;
      const spread = 0.08 + (i % 3) * 0.035;
      const len = Math.max(W, H) * 1.1;
      const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, len * 0.72);
      rg.addColorStop(0, `${scene.a2}58`);
      rg.addColorStop(0.45, `${scene.a1}24`);
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, len, ang - spread, ang + spread); ctx.closePath(); ctx.fill();
    }
    if (sceneId === 'cross_rays') {
      ctx.fillStyle = `${scene.a2}2B`;
      const cw = Math.max(12, W * 0.024 * pulse);
      ctx.fillRect(cx - cw / 2, H * 0.12, cw, H * 0.68);
      ctx.fillRect(cx - W * 0.15, H * 0.30 - cw / 2, W * 0.30, cw);
    }
    for (let i = 0; i < 42; i++) {
      const px = (Math.sin(i * 19.3 + t * 0.18) * 0.5 + 0.5) * W;
      const py = ((i * 37.1 - t * (16 + (i % 5) * 6)) % H + H) % H;
      ctx.fillStyle = i % 2 === 0 ? scene.a2 : scene.a3;
      ctx.globalAlpha = 0.28 + Math.sin(t * 2 + i) * 0.22;
      ctx.beginPath(); ctx.arc(px, py, (1.2 + (i % 4) * 0.9) * pulse, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sceneId === 'grace_ocean' || sceneId === 'galilee_sunset' || sceneId === 'dawn_mist') {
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
          Math.sin(x * 0.008 + t * (0.65 + l * 0.14) + l * 1.4) * (12 + bass * 24) +
          Math.cos(x * 0.015 - t * 0.4 + l) * (6 + treble * 10);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = l % 2 === 0 ? `${scene.a1}2E` : `${scene.a2}24`;
      ctx.fill();
      ctx.strokeStyle = `${scene.a3}48`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (sceneId === 'neon_prism' || sceneId === 'beat_rings') {
    ctx.globalCompositeOperation = 'lighter';
    const cx = W / 2;
    const cy = H / 2;
    const maxR = Math.min(W, H) * 0.54;
    const count = sceneId === 'beat_rings' ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const f = ((i / count) + t * 0.18) % 1;
      const r = (0.12 + f * 0.92) * maxR * (0.9 + bass * 0.30);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * (i % 2 === 0 ? 0.25 : -0.20) + i * 0.5);
      ctx.strokeStyle = i % 3 === 0 ? scene.a1 : i % 3 === 1 ? scene.a2 : scene.a3;
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.74;
      ctx.lineWidth = 2.0 + bass * 4.2;
      ctx.beginPath();
      if (sceneId === 'beat_rings') {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      } else {
        for (let s = 0; s <= 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (sceneId === 'laser_sweep') {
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
      ctx.moveTo(ox - 4, 0); ctx.lineTo(ox + 4, 0);
      ctx.lineTo(ox + sway + 36 * pulse, H); ctx.lineTo(ox + sway - 36 * pulse, H);
      ctx.closePath(); ctx.fill();
    }
  } else if (sceneId === 'holy_embers' || sceneId === 'festive_bokeh' || sceneId === 'deep_nebula') {
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 4; b++) {
      const bx = W * (0.25 + 0.5 * (Math.sin(t * 0.2 + b * 2.1) * 0.5 + 0.5));
      const by = H * (0.25 + 0.5 * (Math.cos(t * 0.17 + b * 1.7) * 0.5 + 0.5));
      const br = Math.min(W, H) * (0.38 + bass * 0.14);
      const rg = ctx.createRadialGradient(bx, by, 4, bx, by, br);
      rg.addColorStop(0, `${b % 2 === 0 ? scene.a1 : scene.a2}40`);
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
      const r = sceneId === 'festive_bokeh' ? (6 + (i % 5) * 6.5) * pulse : (1.2 + (i % 4) * 1.3) * pulse;
      ctx.fillStyle = i % 3 === 0 ? scene.a1 : i % 3 === 1 ? scene.a2 : scene.a3;
      ctx.globalAlpha = sceneId === 'festive_bokeh' ? 0.22 + (i % 3) * 0.08 : 0.45 + Math.sin(t * 3 + i) * 0.3;
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.globalCompositeOperation = 'lighter';
    for (let r = 0; r < 5; r++) {
      const col = r % 3 === 0 ? scene.a1 : r % 3 === 1 ? scene.a2 : scene.a3;
      const cy = H * (0.22 + r * 0.15);
      const rg = ctx.createLinearGradient(0, cy - H * 0.22, W, cy + H * 0.22);
      rg.addColorStop(0, 'transparent');
      rg.addColorStop(0.35, `${col}54`);
      rg.addColorStop(0.65, `${col}3C`);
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
    for (let i = 0; i < 28; i++) {
      const px = ((i * 73.1 + t * 9) % W + W) % W;
      const py = ((i * 41.9 + Math.sin(t + i) * 18) % H + H) % H;
      ctx.fillStyle = scene.a3;
      ctx.globalAlpha = 0.24 + Math.sin(t * 2.4 + i) * 0.18;
      ctx.beginPath(); ctx.arc(px, py, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();

  if (opts.flashAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.65, opts.flashAlpha)})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (opts.vignette !== false) {
    const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }
}

export default function HaesungNeonVjCanvas({
  sceneId = 'neon_aurora',
  animate = true,
  speed = 1.0,
  glow = 1.0,
  reactivity = 1.0,
  flashNonce = 0,
  engineRef = null,
  overlayTitle = '',
  overlaySubtitle = '',
  activeChordLabel = '',
  bpm = 0,
  vjTuning = null,
  quality = '4k',
  vignette = true,
  className = 'w-full h-full'
}) {
  const canvasRef = useRef(null);
  const flashAlphaRef = useRef(0);

  useEffect(() => {
    if (flashNonce > 0) flashAlphaRef.current = 0.55;
  }, [flashNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let rafId = 0;
    const startTs = performance.now();
    let lastDraw = 0;
    const minFrameMs = quality === 'preview' ? 45 : 0;

    const drawLoop = (now) => {
      if (minFrameMs > 0 && now - lastDraw < minFrameMs && animate) {
        rafId = requestAnimationFrame(drawLoop);
        return;
      }
      lastDraw = now;
      const rect = canvas.getBoundingClientRect();
      const dpr = quality === 'lite' ? 0.65 : quality === 'preview' ? 0.9 : Math.min(1.75, window.devicePixelRatio || 1);
      const tw = Math.max(160, Math.round(rect.width * dpr));
      const th = Math.max(90, Math.round(rect.height * dpr));
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }
      const ctx = canvas.getContext('2d');
      const tSec = (now - startTs) / 1000;
      const analyser = engineRef?.current?.getAnalyserData?.();
      const rms = (analyser?.rms || 0.16) * reactivity;
      const bass = Math.min(1, rms * 1.18);
      const treble = Math.min(1, rms * 0.85);
      if (flashAlphaRef.current > 0.01) flashAlphaRef.current *= 0.86;

      renderNeonWorshipFrame(ctx, tw, th, sceneId, tSec, rms, bass, treble, {
        speed: vjTuning?.speed ?? speed,
        glow: vjTuning?.glow ?? glow,
        flashAlpha: flashAlphaRef.current,
        vignette
      });

      if (animate && quality !== 'lite') {
        rafId = requestAnimationFrame(drawLoop);
      }
    };

    rafId = requestAnimationFrame(drawLoop);
    return () => { if (rafId) cancelAnimationFrame(rafId); };
  }, [sceneId, animate, speed, glow, reactivity, engineRef, vjTuning?.speed, vjTuning?.glow, quality, vignette]);

  const filterCss = vjTuning
    ? `hue-rotate(${vjTuning.hue || 0}deg) brightness(${vjTuning.dimmer ?? 1}) blur(${vjTuning.blur || 0}px)`
    : undefined;

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      <canvas ref={canvasRef} style={{ filter: filterCss }} className={`${className} block`} />
      {vjTuning?.blackout && <div className="absolute inset-0 bg-black z-30" />}
      {vjTuning?.whiteFlash && <div className="absolute inset-0 bg-white/85 z-30" />}
      {!vjTuning?.cleanTextOff && (overlayTitle || overlaySubtitle) && (
        <div
          className={`absolute inset-0 z-20 flex flex-col items-center px-6 text-center pointer-events-none ${
            vjTuning?.posY === 'top' ? 'justify-start pt-10' : vjTuning?.posY === 'bottom' ? 'justify-end pb-10' : 'justify-center'
          }`}
        >
          <div className={vjTuning?.subtitleBar ? 'px-6 py-4 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15' : ''}>
            {overlayTitle && (
              <div
                style={{ fontSize: `${vjTuning?.fontSize || 38}px` }}
                className="font-black tracking-tight text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.85)] leading-tight"
              >
                {vjTuning?.logoOnly ? 'HAESUNG WORSHIP' : overlayTitle}
              </div>
            )}
            {overlaySubtitle && !vjTuning?.logoOnly && (
              <div
                style={{ fontSize: `${vjTuning?.subFontSize || 18}px` }}
                className="mt-2 font-bold text-white/90 drop-shadow-[0_3px_14px_rgba(0,0,0,0.85)] whitespace-pre-line break-keep"
              >
                {overlaySubtitle}
              </div>
            )}
          </div>
        </div>
      )}
      {activeChordLabel && (
        <div className="absolute bottom-2.5 right-3 z-20 px-2.5 py-0.5 rounded-full bg-black/60 border border-white/15 font-mono text-[10.5px] font-black text-amber-300 pointer-events-none">
          {activeChordLabel} {bpm ? `· ${bpm} BPM` : ''}
        </div>
      )}
    </div>
  );
}

const _thumbCache = new Map();
export function getNeonVjThumbUrl(sceneId) {
  if (_thumbCache.has(sceneId)) return _thumbCache.get(sceneId);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 135;
  const ctx = c.getContext('2d');
  renderNeonWorshipFrame(ctx, 240, 135, sceneId, 2.4, 0.45, 0.36, 0.32, { speed: 1, glow: 1.15, vignette: true });
  const url = c.toDataURL('image/jpeg', 0.82);
  _thumbCache.set(sceneId, url);
  return url;
}
