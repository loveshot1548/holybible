// src/pages/GeneralNote.js
import React, { useState, useEffect, useRef, useCallback } from 'react';

const IconArrowLeft = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.4} stroke="currentColor" className="w-5 h-5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);
const IconMenu = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.4} stroke="currentColor" className="w-5 h-5">
    <line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);
const IconMore = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-5 h-5">
    <circle cx="5" cy="12" r="1.5" fill="currentColor" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><circle cx="19" cy="12" r="1.5" fill="currentColor" />
  </svg>
);
const IconUndo = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
  </svg>
);
const IconRedo = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3" />
  </svg>
);
const IconTrash = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
  </svg>
);
const IconDownload = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

const WATERCOLOR_PAPER_SVG =
  "data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='w'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23w)' opacity='0.09'/%3E%3C/svg%3E";

const safeSetStorage = (key, val) => {
  try { localStorage.setItem(key, val); } catch (_) {}
};

const resolveAdaptiveColor = (color, isDark) => {
  if (!color) return isDark ? '#F8FAFC' : '#1E293B';
  const upper = color.toUpperCase();
  if (isDark && (upper === '#1E293B' || upper === '#111827' || upper === '#000000')) return '#F8FAFC';
  if (!isDark && (upper === '#F8FAFC' || upper === '#FFFFFF')) return '#1E293B';
  return color;
};

const traceSmoothPath = (ctx, points) => {
  if (!points || points.length === 0) return;
  ctx.beginPath();
  if (points.length === 1) {
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
    return;
  }
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + points[i + 1].x) / 2, (points[i].y + points[i + 1].y) / 2);
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
};

let cachedWcGrainCanvas = null;
const getWatercolorGrainCanvas = () => {
  if (cachedWcGrainCanvas) return cachedWcGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const gctx = c.getContext('2d');
  const img = gctx.createImageData(96, 96);
  const data = img.data;
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const idx = (y * 96 + x) * 4;
      const n1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const r1 = n1 - Math.floor(n1);
      const n2 = Math.sin((x >> 1) * 39.346 + (y >> 1) * 11.135) * 24634.6345;
      const r2 = n2 - Math.floor(n2);
      const val = r1 * 0.55 + r2 * 0.45;
      data[idx + 3] = val > 0.52 ? Math.round((val - 0.52) * 260) : 0;
    }
  }
  gctx.putImageData(img, 0, 0);
  cachedWcGrainCanvas = c;
  return c;
};

// 1) Wet On Dry (Hard Edge) 수채화 렌더러
const renderWetOnDryWatercolor = (ctx, stroke, isDark, dpr, scratchCanvas) => {
  const { color, size = 6, opacity = 0.78, points } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');
  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const strokeW = Math.max(8, size * 3.5);

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';

  sCtx.globalCompositeOperation = 'source-over';
  sCtx.strokeStyle = resolvedColor;
  sCtx.globalAlpha = 1.0;
  sCtx.lineWidth = strokeW;
  traceSmoothPath(sCtx, points);
  sCtx.stroke();

  if (strokeW > 5) {
    const rim = Math.max(2.0, Math.min(4.2, strokeW * 0.14));
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.lineWidth = Math.max(1.5, strokeW - rim * 2);
    sCtx.globalAlpha = 0.54;
    traceSmoothPath(sCtx, points);
    sCtx.stroke();
  }

  const pattern = sCtx.createPattern(getWatercolorGrainCanvas(), 'repeat');
  if (pattern) {
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.globalAlpha = 0.24;
    sCtx.fillStyle = pattern;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = Math.max(0.25, Math.min(0.95, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
};

// 2) Moving Blender (물블렌더) 스머지 렌더러
const renderMovingBlenderStroke = (ctx, sourceCanvas, stroke, dpr, stampCanvas) => {
  const { points, size = 6 } = stroke;
  if (!points || points.length < 2 || !sourceCanvas || !stampCanvas) return;

  const rPhys = Math.max(8, Math.round(size * 2.4 * dpr));
  const diam = rPhys * 2;
  if (stampCanvas.width !== diam || stampCanvas.height !== diam) {
    stampCanvas.width = diam;
    stampCanvas.height = diam;
  }
  const sCtx = stampCanvas.getContext('2d');

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  for (let i = 1; i < points.length; i++) {
    const x0 = points[i - 1].x * dpr;
    const y0 = points[i - 1].y * dpr;
    const x1 = points[i].x * dpr;
    const y1 = points[i].y * dpr;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (dist < 0.5) continue;

    const steps = Math.max(1, Math.ceil(dist / Math.max(2, rPhys * 0.3)));
    let prevX = x0;
    let prevY = y0;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const currX = x0 + (x1 - x0) * t;
      const currY = y0 + (y1 - y0) * t;

      sCtx.globalCompositeOperation = 'source-over';
      sCtx.clearRect(0, 0, diam, diam);
      sCtx.drawImage(sourceCanvas, prevX - rPhys, prevY - rPhys, diam, diam, 0, 0, diam, diam);

      sCtx.globalCompositeOperation = 'destination-in';
      const grad = sCtx.createRadialGradient(rPhys, rPhys, rPhys * 0.08, rPhys, rPhys, rPhys);
      grad.addColorStop(0, 'rgba(0,0,0,0.68)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, diam, diam);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.86;
      ctx.drawImage(stampCanvas, currX - rPhys, currY - rPhys);
      prevX = currX;
      prevY = currY;
    }
  }
  ctx.restore();
};

export const renderRealTextureStroke = (ctx, stroke, isDark) => {
  const { tool, color, size = 3.5, opacity = 1, points, isRulerLine } = stroke;
  if (!points || points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const resolvedColor = resolveAdaptiveColor(color, isDark);

  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = Math.max(12, size * 5.2);
    traceSmoothPath(ctx, points);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isRulerLine && points.length >= 2) {
    ctx.strokeStyle = resolvedColor;
    ctx.lineWidth = size;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'fountain') {
    ctx.strokeStyle = resolvedColor;
    ctx.fillStyle = resolvedColor;
    ctx.globalAlpha = opacity;
    const baseW = Math.max(1.4, size * 1.15);
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, baseW / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const nib = 0.42 + 0.78 * Math.abs(Math.sin(Math.atan2(dy, dx) - Math.PI / 4));
      const spd = Math.max(0.55, Math.min(1.35, 1.28 - dist * 0.025));
      ctx.beginPath();
      ctx.lineWidth = baseW * nib * spd;
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (tool === 'pencil') {
    ctx.fillStyle = resolvedColor;
    ctx.strokeStyle = resolvedColor;
    const baseR = Math.max(1.2, size * 0.75);
    ctx.globalAlpha = 0.35 * opacity;
    ctx.lineWidth = baseR * 0.85;
    traceSmoothPath(ctx, points);
    ctx.stroke();
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 1.6));
      for (let s = 0; s < steps; s++) {
        const cx = p0.x + ((p1.x - p0.x) * s) / steps;
        const cy = p0.y + ((p1.y - p0.y) * s) / steps;
        for (let g = 0; g < 3; g++) {
          const seed = Math.sin(cx * 12.9898 + cy * 78.233 + s + g * 17) * 43758.5453;
          const r1 = seed - Math.floor(seed);
          const r2 = seed * 1.9 - Math.floor(seed * 1.9);
          ctx.globalAlpha = (0.18 + r1 * 0.38) * opacity;
          ctx.fillRect(cx + (r1 - 0.5) * baseR * 2.2, cy + (r2 - 0.5) * baseR * 2.2, 1.3, 1.3);
        }
      }
    }
    ctx.restore();
    return;
  }

  if (tool === 'charcoal' || tool === 'marker') {
    ctx.fillStyle = resolvedColor;
    const spreadW = Math.max(4, size * 2.1);
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2.2));
      for (let s = 0; s < steps; s++) {
        const cx = p0.x + ((p1.x - p0.x) * s) / steps;
        const cy = p0.y + ((p1.y - p0.y) * s) / steps;
        for (let b = 0; b < 5; b++) {
          const seed = Math.sin((cx + b * 11) * 29.17 + (cy - b * 7) * 53.11) * 10000;
          const r1 = seed - Math.floor(seed);
          const r2 = seed * 2.3 - Math.floor(seed * 2.3);
          ctx.globalAlpha = (0.15 + r1 * 0.28) * opacity;
          ctx.beginPath();
          ctx.arc(cx + (r1 - 0.5) * spreadW, cy + (r2 - 0.5) * spreadW, Math.max(1.1, size * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  if (tool === 'brush') {
    ctx.strokeStyle = resolvedColor;
    ctx.shadowColor = resolvedColor;
    ctx.shadowBlur = size * 0.5;
    ctx.globalAlpha = opacity;
    const maxW = Math.max(2.5, size * 1.85);
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, maxW / 2, 0, Math.PI * 2);
      ctx.fillStyle = resolvedColor;
      ctx.fill();
      ctx.restore();
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const taper = Math.sin((i / points.length) * Math.PI);
      ctx.lineWidth = Math.max(1.1, maxW * (0.3 + 0.85 * taper));
      ctx.beginPath();
      ctx.moveTo(points[i - 1].x, points[i - 1].y);
      ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 기본 볼펜
  ctx.strokeStyle = resolvedColor;
  ctx.lineWidth = size;
  ctx.globalAlpha = opacity;
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = resolvedColor;
    ctx.fill();
    ctx.restore();
    return;
  }
  traceSmoothPath(ctx, points);
  ctx.stroke();
  ctx.restore();
};

export const renderHighlighterPath = (ctx, stroke) => {
  const { color, size = 4, points } = stroke;
  if (!points || points.length === 0) return;
  const hlColor = !color || color === '#1E293B' || color === '#111827' ? '#FACC15' : color;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1.0;
  ctx.strokeStyle = hlColor;
  ctx.fillStyle = hlColor;
  ctx.lineWidth = Math.max(14, size * 4.5);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  if (points.length === 1) {
    ctx.fillRect(points[0].x - 3, points[0].y - ctx.lineWidth / 2, 6, ctx.lineWidth);
    ctx.restore();
    return;
  }
  traceSmoothPath(ctx, points);
  ctx.stroke();
  ctx.restore();
};

const renderHighlighterIsolated = (ctx, stroke, isDark, dpr, scratchCanvas) => {
  if (!scratchCanvas) return;
  const sCtx = scratchCanvas.getContext('2d');
  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);
  renderHighlighterPath(sCtx, stroke);
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = isDark ? 0.45 : 0.34;
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
};

const BrushToolSVG = ({ type, activeColor }) => (
  <svg viewBox="0 0 28 76" className="w-[22px] sm:w-[25px] h-[64px] overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.16)] pointer-events-none">
    <defs>
      <linearGradient id="gnBody" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#E4E4E7" /><stop offset="35%" stopColor="#FFFFFF" /><stop offset="100%" stopColor="#C4C4CC" />
      </linearGradient>
      <linearGradient id="gnWater" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#BAE6FD" /><stop offset="45%" stopColor="#F0F9FF" /><stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
    </defs>

    {type === 'wcHard' && (
      <g>
        <path d="M14 3 C18 10, 20 17, 19 24 L9 24 C8 17, 10 10, 14 3 Z" fill={activeColor} />
        <rect x="8.5" y="24" width="11" height="6" rx="1" fill="#94A3B8" />
        <rect x="7.5" y="30" width="13" height="46" rx="1.5" fill="#E6EEF5" stroke="#CBD5E1" strokeWidth="0.6" />
        <rect x="7.5" y="36" width="13" height="5.5" fill={activeColor} />
      </g>
    )}
    {type === 'blender' && (
      <g>
        <path d="M14 4 C17.5 10, 19.5 17, 18.5 24 L9.5 24 C8.5 17, 10.5 10, 14 4 Z" fill="url(#gnWater)" stroke="#38BDF8" strokeWidth="0.6" />
        <rect x="8" y="24" width="12" height="5" rx="1" fill="#94A3B8" />
        <rect x="6.5" y="29" width="15" height="47" rx="2" fill="url(#gnWater)" stroke="#7DD3FC" strokeWidth="0.7" />
        <path d="M8.5 44 Q14 40 19.5 44 L19.5 74 L8.5 74 Z" fill="#0EA5E9" opacity="0.28" />
      </g>
    )}
    {type === 'fountain' && (
      <g>
        <path d="M14 6 L20 17 L17.5 25 L10.5 25 L8 17 Z" fill="#94A3B8" stroke="#475569" strokeWidth="0.6" />
        <line x1="14" y1="7" x2="14" y2="18" stroke="#1E293B" strokeWidth="1" />
        <rect x="6.5" y="26" width="15" height="50" rx="1" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
        <rect x="6.5" y="32" width="15" height="4.5" fill={activeColor} />
      </g>
    )}
    {type === 'pencil' && (
      <g>
        <path d="M14 8 L21 27 L7 27 Z" fill="#E8C7A0" />
        <path d="M14 8 L16.8 15.5 L11.2 15.5 Z" fill={activeColor} />
        <rect x="7" y="27" width="14" height="49" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
        <rect x="7" y="32" width="14" height="4" fill={activeColor} />
      </g>
    )}
    {type === 'highlighter' && (
      <g>
        <path d="M9 13 L19 8 L20 21 L8 21 Z" fill={activeColor} />
        <rect x="5" y="22" width="18" height="54" rx="2" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
        <rect x="8" y="32" width="12" height="5" rx="2" fill={activeColor} />
      </g>
    )}
    {type === 'charcoal' && (
      <g>
        <path d="M11 11 L17 11 L20 25 L8 25 Z" fill={activeColor} />
        <rect x="6.5" y="26" width="15" height="50" rx="1" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
        <rect x="6.5" y="32" width="15" height="4" fill={activeColor} />
      </g>
    )}
    {type === 'pen' && (
      <g>
        <rect x="12.8" y="8" width="2.4" height="5" rx="1" fill={activeColor} />
        <path d="M10 13 L18 13 L20 26 L8 26 Z" fill="#CBD5E1" />
        <rect x="7" y="26" width="14" height="50" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
        <rect x="7" y="32" width="14" height="4.5" fill={activeColor} />
      </g>
    )}
    {type === 'ruler' && (
      <g>
        <rect x="4.5" y="12" width="19" height="64" rx="2" fill="#F1F5F9" stroke={activeColor === '#FACC15' ? '#F59E0B' : '#94A3B8'} strokeWidth={activeColor === '#FACC15' ? '1.5' : '0.8'} />
        {[20, 26, 32, 38, 44, 50, 56, 62].map((yPos, idx) => (
          <line key={yPos} x1="5" y1={yPos} x2={idx % 2 === 0 ? '13' : '10'} y2={yPos} stroke="#475569" strokeWidth="1.1" />
        ))}
      </g>
    )}
    {type === 'eraser' && (
      <g>
        <path d="M5.5 28 C5.5 22, 22.5 22, 22.5 28 L22.5 42 L5.5 42 Z" fill="#F472B6" />
        <rect x="5" y="42" width="18" height="34" rx="1.5" fill="url(#gnBody)" stroke="#D4D4D8" strokeWidth="0.5" />
      </g>
    )}
  </svg>
);

const BRUSH_LIST = [
  { id: 'wcHard', label: '수채하드', defaultColor: '#2B6CC4' },
  { id: 'blender', label: '물블렌더', defaultColor: '#38BDF8' },
  { id: 'fountain', label: '만년필', defaultColor: '#1E293B' },
  { id: 'pencil', label: '미술연필', defaultColor: '#475569' },
  { id: 'highlighter', label: '형광펜', defaultColor: '#FACC15' },
  { id: 'pen', label: '볼펜', defaultColor: '#0284C7' },
  { id: 'charcoal', label: '크레용', defaultColor: '#EF4444' },
  { id: 'ruler', label: '직선자', defaultColor: '#94A3B8' },
  { id: 'eraser', label: '지우개', defaultColor: '#F472B6' }
];

const QUICK_DOT_COLORS = ['#1E293B', '#2B6CC4', '#6BA8E5', '#10B981', '#F59E0B', '#EF4444'];

const PAPER_OPTIONS = [
  { id: 'watercolor', label: '수채화지' },
  { id: 'line', label: '유선' },
  { id: 'dot', label: '도트' },
  { id: 'grid', label: '모눈' },
  { id: 'blank', label: '무지' }
];

export default function GeneralNote({
  t,
  isDarkMode,
  setActiveScreen,
  setIsSidebarOpen,
  isSidebarOpen,
  date,
  generalNotes = [],
  setGeneralNotes,
  currentGenNoteId,
  setCurrentGenNoteId,
  openModal
}) {
  const isDark = t?.appBg?.includes('dark') || t?.appBg?.includes('121212') || isDarkMode;

  const ui = {
    bgApp: isDark ? 'bg-[#121316]' : 'bg-[#F3F2EE]',
    textMain: isDark ? 'text-zinc-100' : 'text-zinc-900',
    textSub: isDark ? 'text-zinc-400' : 'text-zinc-500',
    border: isDark ? 'border-white/10' : 'border-stone-300/80'
  };

  const canvasRef = useRef(null);
  const scratchCanvasRef = useRef(null);
  const stampCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef([]);

  const activeNote = (Array.isArray(generalNotes) ? generalNotes : []).find((n) => n.id === currentGenNoteId) || null;
  const [noteTitle, setNoteTitle] = useState(activeNote?.title || '');
  const [toastMsg, setToastMsg] = useState('');
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const [strokes, setStrokes] = useState(() => {
    if (activeNote?.strokes && Array.isArray(activeNote.strokes)) return activeNote.strokes;
    try {
      const saved = localStorage.getItem('gt_general_note_vector_strokes_v3');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [redoStack, setRedoStack] = useState([]);

  const [currentTool, setCurrentTool] = useState('wcHard');
  const [isRulerMode, setIsRulerMode] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#2B6CC4');
  const [strokeWidth, setStrokeWidth] = useState(6);
  const [strokeOpacity, setStrokeOpacity] = useState(0.78);
  const [paperStyle, setPaperStyle] = useState('watercolor');
  const [showSizePopover, setShowSizePopover] = useState(false);

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  }, []);

  const triggerHaptic = useCallback((pattern = 10) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }, []);

  useEffect(() => {
    const found = (Array.isArray(generalNotes) ? generalNotes : []).find((n) => n.id === currentGenNoteId) || null;
    setNoteTitle(found?.title || '');
    if (found?.strokes && Array.isArray(found.strokes)) {
      setStrokes(found.strokes);
      setRedoStack([]);
    }
  }, [currentGenNoteId]);

  const handleSaveToNoteList = () => {
    if (!setGeneralNotes) return;
    const nowStr = new Date().toLocaleDateString('ko-KR');
    const titleToSave = noteTitle.trim() || `${date || nowStr} 자유 말씀 노트`;
    const previewImg = canvasRef.current ? canvasRef.current.toDataURL('image/png') : '';

    if (activeNote) {
      const next = generalNotes.map((n) =>
        n.id === activeNote.id
          ? { ...n, title: titleToSave, content: `[손필기 ${strokes.length}획]`, strokes, previewImg, updatedAt: nowStr }
          : n
      );
      setGeneralNotes(next);
      safeSetStorage('general_notes', JSON.stringify(next));
    } else {
      const newId = Date.now();
      const newNote = { id: newId, title: titleToSave, content: `[손필기 ${strokes.length}획]`, strokes, previewImg, updatedAt: nowStr };
      const next = [newNote, ...(Array.isArray(generalNotes) ? generalNotes : [])];
      setGeneralNotes(next);
      if (setCurrentGenNoteId) setCurrentGenNoteId(newId);
      safeSetStorage('general_notes', JSON.stringify(next));
    }
    triggerHaptic(18);
    setShowMoreMenu(false);
    showToast('자유 말씀 노트가 저장되었습니다.');
  };

  const handleCreateNewNote = () => {
    if (setCurrentGenNoteId) setCurrentGenNoteId(null);
    setNoteTitle('');
    setStrokes([]);
    setRedoStack([]);
    setShowMoreMenu(false);
    try { localStorage.removeItem('gt_general_note_vector_strokes_v3'); } catch (_) {}
    showToast('새 노트를 열었습니다.');
  };

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    if (!scratchCanvasRef.current) scratchCanvasRef.current = document.createElement('canvas');
    if (scratchCanvasRef.current.width !== canvas.width || scratchCanvasRef.current.height !== canvas.height) {
      scratchCanvasRef.current.width = canvas.width;
      scratchCanvasRef.current.height = canvas.height;
    }
    if (!stampCanvasRef.current) stampCanvasRef.current = document.createElement('canvas');

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);

    const allStrokes = [...strokes];
    if (currentPointsRef.current.length > 0) {
      allStrokes.push({
        tool: currentTool,
        color: strokeColor,
        size: strokeWidth,
        opacity: strokeOpacity,
        isRulerLine: isRulerMode,
        points: currentPointsRef.current
      });
    }

    allStrokes.forEach((s) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (s.tool === 'wcHard') {
        renderWetOnDryWatercolor(ctx, s, isDark, dpr, scratchCanvasRef.current);
      } else if (s.tool === 'blender') {
        renderMovingBlenderStroke(ctx, canvas, s, dpr, stampCanvasRef.current);
      } else if (s.tool === 'highlighter') {
        renderHighlighterIsolated(ctx, s, isDark, dpr, scratchCanvasRef.current);
      } else {
        renderRealTextureStroke(ctx, s, isDark);
      }
    });
  }, [strokes, currentTool, strokeColor, strokeWidth, strokeOpacity, isRulerMode, isDark]);

  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    redraw();
  }, [redraw]);

  useEffect(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [handleResize]);

  useEffect(() => {
    safeSetStorage('gt_general_note_vector_strokes_v3', JSON.stringify(strokes));
    redraw();
  }, [strokes, redraw]);

  const getCoordinates = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setShowSizePopover(false);
    setShowMoreMenu(false);
    isDrawingRef.current = true;
    currentPointsRef.current = [getCoordinates(e)];
    e.target.setPointerCapture?.(e.pointerId);
    redraw();
  };

  const onPointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const pos = getCoordinates(e);
    const pts = currentPointsRef.current;
    const lastPos = pts[pts.length - 1];
    if (!lastPos || Math.hypot(pos.x - lastPos.x, pos.y - lastPos.y) > 2.2) {
      pts.push(pos);
      redraw();
    }
  };

  const onPointerUp = (e) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    e.target.releasePointerCapture?.(e.pointerId);
    if (currentPointsRef.current.length > 0) {
      const pts = currentPointsRef.current;
      const finalPoints = isRulerMode && pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : [...pts];
      setStrokes((prev) => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          tool: currentTool,
          color: strokeColor,
          size: strokeWidth,
          opacity: strokeOpacity,
          isRulerLine: isRulerMode,
          points: finalPoints
        }
      ]);
      setRedoStack([]);
    }
    currentPointsRef.current = [];
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    triggerHaptic(15);
    setRedoStack((prev) => [...prev, strokes[strokes.length - 1]]);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    triggerHaptic(15);
    setStrokes((prev) => [...prev, redoStack[redoStack.length - 1]]);
    setRedoStack((prev) => prev.slice(0, -1));
  };

  const handleClearAll = () => {
    setShowMoreMenu(false);
    if (strokes.length === 0) return;
    if (!window.confirm('필기한 모든 내용을 지우시겠습니까?')) return;
    triggerHaptic(25);
    setStrokes([]);
    setRedoStack([]);
    try { localStorage.removeItem('gt_general_note_vector_strokes_v3'); } catch (_) {}
  };

  const handleExportImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setShowMoreMenu(false);
    triggerHaptic(20);
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = isDark ? '#14161B' : '#FAF8F2';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `${noteTitle.trim() || '묵상노트'}_${new Date().toISOString().slice(0, 10)}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast('PNG 이미지로 저장되었습니다.');
  };

  const getPaperBackgroundStyle = () => {
    const baseBg = isDark ? '#14161B' : '#FAF8F2';
    const dotColor = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(120, 113, 108, 0.28)';
    const lineColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(168, 162, 158, 0.32)';

    if (paperStyle === 'watercolor') {
      return {
        backgroundColor: isDark ? '#16181D' : '#FBF9F4',
        backgroundImage: `url("${WATERCOLOR_PAPER_SVG}")`,
        backgroundSize: '220px 220px'
      };
    }
    if (paperStyle === 'dot') {
      return { backgroundColor: baseBg, backgroundImage: `radial-gradient(${dotColor} 1.25px, transparent 1.25px)`, backgroundSize: '22px 22px' };
    }
    if (paperStyle === 'line') {
      return { backgroundColor: baseBg, backgroundImage: `linear-gradient(${lineColor} 1px, transparent 1px)`, backgroundSize: '100% 34px', backgroundPosition: '0 12px' };
    }
    if (paperStyle === 'grid') {
      return {
        backgroundColor: baseBg,
        backgroundImage: `linear-gradient(${lineColor} 1px, transparent 1px), linear-gradient(90deg, ${lineColor} 1px, transparent 1px)`,
        backgroundSize: '24px 24px'
      };
    }
    return { backgroundColor: baseBg };
  };

  const activeBrushMeta = BRUSH_LIST.find((b) => b.id === currentTool) || BRUSH_LIST[0];

  return (
    <div className={`flex-1 flex flex-col h-full pointer-events-auto font-sans relative ${ui.bgApp} overflow-hidden select-none touch-none`}>
      {toastMsg && (
        <div className="fixed bottom-[102px] left-1/2 -translate-x-1/2 z-[200] px-4 py-1.5 rounded-full bg-slate-900/95 text-white text-[12px] font-bold shadow-lg whitespace-nowrap pointer-events-none">
          {toastMsg}
        </div>
      )}

      {/* 1. 모바일 겹침 0% 반응형 헤더 */}
      <header className={`shrink-0 px-2.5 sm:px-5 h-12 flex items-center justify-between gap-1.5 border-b ${ui.border} bg-white/90 dark:bg-[#14161B]/95 backdrop-blur-md z-40 relative`}>
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setActiveScreen('home')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${ui.textSub} hover:${ui.textMain} hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer shrink-0`}
            title="홈으로"
          >
            <IconArrowLeft />
          </button>

          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="자유 말씀 노트 제목..."
            className={`flex-1 min-w-0 max-w-[260px] h-8 px-2.5 rounded-lg text-[13px] font-bold bg-black/5 dark:bg-white/10 outline-none select-text ${ui.textMain}`}
          />

          <button
            type="button"
            onClick={() => openModal && openModal('generalNoteHistory')}
            className="hidden sm:inline-flex h-8 px-2.5 items-center rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 text-[11.5px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            목록 ({(generalNotes || []).length})
          </button>
          <button
            type="button"
            onClick={handleCreateNewNote}
            className={`hidden md:inline-flex h-8 px-2.5 items-center rounded-lg border ${ui.border} ${ui.textSub} text-[11.5px] font-bold cursor-pointer whitespace-nowrap shrink-0`}
          >
            + 새 노트
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:flex items-center bg-black/5 dark:bg-white/5 p-0.5 rounded-xl border border-black/5 dark:border-white/10 text-[11px] font-bold">
            {PAPER_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { triggerHaptic(10); setPaperStyle(p.id); }}
                className={`px-2 py-1 rounded-lg cursor-pointer whitespace-nowrap ${
                  paperStyle === p.id ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white font-black shadow-2xs' : 'text-zinc-500'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveToNoteList}
            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            저장
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={strokes.length === 0}
            className={`hidden sm:flex w-8 h-8 rounded-lg border ${ui.border} ${ui.textSub} hover:text-rose-500 disabled:opacity-30 items-center justify-center cursor-pointer shrink-0`}
            title="전체 지우기"
          >
            <IconTrash />
          </button>
          <button
            type="button"
            onClick={handleExportImage}
            className="hidden sm:flex w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 items-center justify-center cursor-pointer shrink-0"
            title="PNG 저장"
          >
            <IconDownload />
          </button>

          <button
            type="button"
            onClick={() => setShowMoreMenu((v) => !v)}
            className={`lg:hidden w-8 h-8 rounded-lg border ${ui.border} ${ui.textMain} flex items-center justify-center cursor-pointer shrink-0`}
            aria-label="더보기"
          >
            <IconMore />
          </button>

          <button
            type="button"
            onClick={() => setIsSidebarOpen && setIsSidebarOpen(!isSidebarOpen)}
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${ui.textSub} hover:${ui.textMain} md:hidden cursor-pointer shrink-0`}
            aria-label="사이드바"
          >
            <IconMenu />
          </button>
        </div>

        {showMoreMenu && (
          <div
            className={`absolute right-2.5 top-12 z-50 w-56 rounded-2xl border shadow-2xl p-2.5 space-y-2.5 ${
              isDark ? 'bg-[#1C1E26] border-white/15 text-white' : 'bg-white border-stone-200 text-slate-900'
            }`}
          >
            <div className="space-y-1">
              <span className={`text-[10.5px] font-bold px-1 block ${ui.textSub}`}>용지 재질</span>
              <div className="grid grid-cols-3 gap-1">
                {PAPER_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setPaperStyle(p.id); setShowMoreMenu(false); }}
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      paperStyle === p.id ? 'bg-blue-600 text-white' : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`pt-2 border-t ${ui.border} flex flex-col gap-1 text-[12px] font-bold`}>
              <button
                type="button"
                onClick={() => { setShowMoreMenu(false); openModal && openModal('generalNoteHistory'); }}
                className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer flex justify-between"
              >
                <span>저장된 노트 목록</span>
                <span className="text-blue-500">{(generalNotes || []).length}</span>
              </button>
              <button
                type="button"
                onClick={handleCreateNewNote}
                className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                + 새 노트 열기
              </button>
              <button
                type="button"
                onClick={handleExportImage}
                className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                PNG 이미지로 저장
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full px-2.5 py-2 rounded-lg text-left text-rose-500 hover:bg-rose-500/10 cursor-pointer"
              >
                전체 지우기
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. 메인 드로잉 캔버스 */}
      <div className="flex-1 relative w-full h-full p-2 sm:p-4 pb-[92px] overflow-hidden flex flex-col">
        <div
          ref={containerRef}
          style={getPaperBackgroundStyle()}
          className={`flex-1 relative w-full h-full rounded-[20px] sm:rounded-[24px] shadow-inner border ${ui.border} overflow-hidden touch-none cursor-crosshair`}
        >
          {isRulerMode && (
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-amber-500/90 text-slate-950 text-[11px] font-black shadow-md pointer-events-none whitespace-nowrap">
              직선자 모드 켜짐
            </div>
          )}

          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{ touchAction: 'none' }}
            className="absolute inset-0 z-10 w-full h-full touch-none"
          />
        </div>
      </div>

      {/* 3. 하단 플로팅 브러시 & 컬러 도크 */}
      <div className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[130] w-[96vw] max-w-[540px] pointer-events-auto select-none flex flex-col items-center">
        {showSizePopover && (
          <div
            className={`mb-2 px-3.5 py-2.5 rounded-2xl shadow-2xl border backdrop-blur-2xl flex flex-col gap-2 w-[90%] max-w-[320px] ${
              isDark ? 'bg-[#1E2028]/95 border-white/15 text-white' : 'bg-white/95 border-stone-300 text-stone-800'
            }`}
          >
            <div className="flex items-center justify-between text-[11.5px] font-black">
              <span>{activeBrushMeta.label} 설정</span>
              <button type="button" onClick={() => setShowSizePopover(false)} className="opacity-60 hover:opacity-100 cursor-pointer">✕</button>
            </div>
            <label className="flex items-center gap-2 text-[11px] font-bold">
              <span className="w-8">굵기</span>
              <input type="range" min="1" max="20" step="0.5" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="flex-1 accent-blue-600 cursor-pointer h-1.5" />
              <span className="w-8 text-right font-mono">{strokeWidth.toFixed(1)}</span>
            </label>
            <label className="flex items-center gap-2 text-[11px] font-bold">
              <span className="w-8">농도</span>
              <input type="range" min="20" max="100" step="2" value={Math.round(strokeOpacity * 100)} onChange={(e) => setStrokeOpacity(Number(e.target.value) / 100)} className="flex-1 accent-emerald-600 cursor-pointer h-1.5" />
              <span className="w-8 text-right font-mono">{Math.round(strokeOpacity * 100)}%</span>
            </label>
          </div>
        )}

        <div
          className={`w-full h-[68px] px-2.5 sm:px-3.5 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.16)] border backdrop-blur-2xl flex items-center justify-between gap-1.5 overflow-hidden ${
            isDark ? 'bg-[#1D1F27]/95 border-white/15' : 'bg-[#FAF9F5]/95 border-stone-300/80'
          }`}
        >
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokes.length === 0}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-25 ${
                isDark ? 'bg-white/10 text-white' : 'bg-stone-200/80 text-stone-700'
              }`}
              title="실행 취소"
            >
              <IconUndo />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-25 ${
                isDark ? 'bg-white/10 text-white' : 'bg-stone-200/80 text-stone-700'
              }`}
              title="다시 실행"
            >
              <IconRedo />
            </button>
          </div>

          <div className="flex items-end gap-0.5 sm:gap-1 h-full pt-2 flex-1 min-w-0 overflow-x-auto hide-scrollbar">
            {BRUSH_LIST.map((bItem) => {
              const isSelected = bItem.id === 'ruler' ? isRulerMode : currentTool === bItem.id;
              const activeTipHex =
                isSelected && bItem.id !== 'eraser' && bItem.id !== 'ruler' && bItem.id !== 'blender'
                  ? resolveAdaptiveColor(strokeColor, false)
                  : bItem.id === 'ruler' && isRulerMode
                  ? '#FACC15'
                  : bItem.defaultColor;

              return (
                <button
                  key={bItem.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    if (bItem.id === 'ruler') {
                      setIsRulerMode((v) => !v);
                      return;
                    }
                    if (currentTool === bItem.id) {
                      setShowSizePopover((v) => !v);
                    } else {
                      setCurrentTool(bItem.id);
                      if (bItem.id === 'wcHard' && strokeWidth < 4) setStrokeWidth(6);
                      setShowSizePopover(false);
                    }
                  }}
                  title={`${bItem.label} (한 번 더 터치: 굵기·농도)`}
                  style={{
                    transform: isSelected ? 'translateY(2px) scale(1.06)' : 'translateY(14px) scale(0.94)',
                    transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                  className="relative flex flex-col items-center justify-end h-[64px] px-0.5 cursor-pointer shrink-0 focus:outline-none"
                >
                  <BrushToolSVG type={bItem.id} activeColor={activeTipHex} />
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1 pl-2 border-l border-stone-300/70 dark:border-white/10 shrink-0 items-center">
            {QUICK_DOT_COLORS.slice(0, 5).map((hex) => {
              const isSel = strokeColor.toUpperCase() === hex.toUpperCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setStrokeColor(hex);
                    if (currentTool === 'eraser' || currentTool === 'blender') setCurrentTool('wcHard');
                  }}
                  style={{ backgroundColor: hex }}
                  className={`w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] rounded-full cursor-pointer transition-all ${
                    isSel ? 'scale-115 ring-2 ring-offset-1 ring-blue-500' : 'opacity-90'
                  }`}
                />
              );
            })}
            <label
              title="색상 선택"
              className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] rounded-full cursor-pointer relative overflow-hidden ring-1 ring-black/20"
              style={{ background: 'conic-gradient(#ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)' }}
            >
              <input
                type="color"
                value={strokeColor}
                onChange={(e) => {
                  setStrokeColor(e.target.value);
                  if (currentTool === 'eraser' || currentTool === 'blender') setCurrentTool('wcHard');
                }}
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}