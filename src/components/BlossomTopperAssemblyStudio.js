// src/components/BlossomTopperAssemblyStudio.js
// 블라썸 아틀리에 오리지널 v3.0 — 진짜 페이퍼 아트 색지 정밀 분해(귀·볼·눈·별·하이라이트 개별 파츠) · 순수 벡터 칼선 · 2.5D 분해도 · 색지별 커팅 SVG · 연속 시뮬/릴스 스튜디오
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  Combine,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  Hand,
  ImagePlus,
  Layers,
  Magnet,
  Maximize2,
  Move,
  PanelLeft,
  PanelRight,
  Pause,
  PenTool,
  Play,
  Plus,
  Printer,
  Repeat,
  RotateCcw,
  RotateCw,
  Scissors,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Video,
  Wand2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

// ============================================================================
// [1] 토퍼 전용 종이 재질 · 접착 방식 · 케이크 규격 메타
// ============================================================================
const PAPER_FINISHES = [
  // 1) 매트 기본지
  { id: 'black_350', group: '기본지', label: '흑지 350g', hex: '#1B1A19', finish: 'matte', sheetCost: 450, perA4: 2 },
  { id: 'snow_white', group: '기본지', label: '스노우지 250g', hex: '#FFFFFF', finish: 'matte', sheetCost: 220, perA4: 4 },
  { id: 'mermaid_210', group: '기본지', label: '머메이드 210g (엠보)', hex: '#F6C6D4', finish: 'emboss', sheetCost: 350, perA4: 4 },
  { id: 'tant_130', group: '기본지', label: '탄트지 130g (텍스처)', hex: '#E6DDD0', finish: 'emboss', sheetCost: 380, perA4: 4 },
  // 2) 반짝이(논셰드 글리터) 개별 색지 9종
  { id: 'glitter_gold', group: '글리터', label: '글리터 골드 (반짝이)', hex: '#EAB308', finish: 'glitter', hi: '#FFFBEB', lo: '#854D0E', sparkle: '#FEF08A', sheetCost: 1100, perA4: 6 },
  { id: 'glitter_silver', group: '글리터', label: '글리터 실버 (반짝이)', hex: '#CBD5E1', finish: 'glitter', hi: '#FFFFFF', lo: '#475569', sparkle: '#F8FAFC', sheetCost: 1100, perA4: 6 },
  { id: 'glitter_champagne', group: '글리터', label: '글리터 샴페인 (반짝이)', hex: '#D6B88D', finish: 'glitter', hi: '#FEF3C7', lo: '#785A32', sparkle: '#FFFBEB', sheetCost: 1150, perA4: 6 },
  { id: 'glitter_pink', group: '글리터', label: '글리터 베이비핑크 (반짝이)', hex: '#F472B6', finish: 'glitter', hi: '#FCE7F3', lo: '#9D174D', sparkle: '#FBCFE8', sheetCost: 1100, perA4: 6 },
  { id: 'glitter_ruby', group: '글리터', label: '글리터 루비레드 (반짝이)', hex: '#E11D48', finish: 'glitter', hi: '#FFE4E6', lo: '#881337', sparkle: '#FDA4AF', sheetCost: 1150, perA4: 6 },
  { id: 'glitter_sky', group: '글리터', label: '글리터 스카이블루 (반짝이)', hex: '#38BDF8', finish: 'glitter', hi: '#E0F2FE', lo: '#075985', sparkle: '#BAE6FD', sheetCost: 1150, perA4: 6 },
  { id: 'glitter_mint', group: '글리터', label: '글리터 민트 (반짝이)', hex: '#34D399', finish: 'glitter', hi: '#D1FAE5', lo: '#065F46', sparkle: '#A7F3D0', sheetCost: 1150, perA4: 6 },
  { id: 'glitter_lavender', group: '글리터', label: '글리터 라벤더 (반짝이)', hex: '#A78BFA', finish: 'glitter', hi: '#EDE9FE', lo: '#4C1D95', sparkle: '#DDD6FE', sheetCost: 1150, perA4: 6 },
  { id: 'glitter_black', group: '글리터', label: '글리터 블랙 (반짝이)', hex: '#27272A', finish: 'glitter', hi: '#A1A1AA', lo: '#09090B', sparkle: '#E4E4E7', sheetCost: 1150, perA4: 6 },
  // 3) 미러 · 메탈릭 호일지 4종
  { id: 'foil_gold', group: '미러호일', label: '미러 골드 호일', hex: '#D9AE4E', finish: 'foil', hi: '#FFFCE0', lo: '#7A5612', sheetCost: 900, perA4: 4 },
  { id: 'foil_rose', group: '미러호일', label: '미러 로즈골드 호일', hex: '#DF9AA4', finish: 'foil', hi: '#FFF0F3', lo: '#8F4D5A', sheetCost: 900, perA4: 4 },
  { id: 'foil_silver', group: '미러호일', label: '미러 실버 호일', hex: '#B8C1CC', finish: 'foil', hi: '#FFFFFF', lo: '#475569', sheetCost: 900, perA4: 4 },
  { id: 'foil_champagne', group: '미러호일', label: '브러시드 샴페인 호일', hex: '#C9AD82', finish: 'foil', hi: '#FDF4E3', lo: '#6E532C', sheetCost: 950, perA4: 4 },
  // 4) 특수 포인트지 4종
  { id: 'hologram', group: '특수지', label: '오로라 홀로그램', hex: '#93C5FD', finish: 'hologram', hi: '#F5D0FE', lo: '#38BDF8', sheetCost: 1200, perA4: 6 },
  { id: 'pearl_ivory', group: '특수지', label: '펄 쉬머 아이보리', hex: '#FBF7EE', finish: 'pearl', hi: '#FFFFFF', lo: '#D6C8B2', sheetCost: 650, perA4: 4 },
  { id: 'vellum_frost', group: '특수지', label: '벨럼 반투명 트레싱지', hex: '#F8FAFC', finish: 'vellum', sheetCost: 550, perA4: 4 },
  { id: 'acetate_clear', group: '특수지', label: '아세테이트 투명 필름', hex: '#E0F2FE', finish: 'acetate', sheetCost: 700, perA4: 4 }
];

const TOPPER_BACKDROPS = [
  { id: 'warm_atelier', label: '웜 아틀리에', c1: '#F4EFE6', c2: '#E7DFD3', dark: false },
  { id: 'sage_mat', label: '세이지 공방', c1: '#ECF2ED', c2: '#DAE4DC', dark: false },
  { id: 'blossom_cream', label: '블라썸 크림', c1: '#FAF2EE', c2: '#EEDFD8', dark: false },
  { id: 'dark_gallery', label: '다크 갤러리', c1: '#23252C', c2: '#111318', dark: true }
];

function suggestGlitterPaperForColor(hex = '#EAB308') {
  const hStr = String(hex || '#EAB308').replace('#', '');
  const n = parseInt(hStr.length === 3 ? hStr.split('').map((c) => c + c).join('') : hStr, 16) || 0;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const { h, s, l } = rgbToHsl(r, g, b);
  if (l < 0.22) return 'glitter_black';
  if (s < 0.15) return l > 0.72 ? 'glitter_silver' : 'glitter_champagne';
  if (h < 18 || h >= 342) return l > 0.62 ? 'glitter_pink' : 'glitter_ruby';
  if (h < 68) return 'glitter_gold';
  if (h < 172) return 'glitter_mint';
  if (h < 245) return 'glitter_sky';
  if (h < 305) return 'glitter_lavender';
  return 'glitter_pink';
}

const ADHESIVES = [
  { id: 'none', label: '바닥(기준)', badge: 'BASE', color: '#334155', liftMm: 0, costPerLayer: 0 },
  { id: 'wood_glue', label: '목공풀', badge: '💧 목공풀', color: '#0284C7', liftMm: 0.4, costPerLayer: 30 },
  { id: 'double_tape', label: '양면테이프', badge: '━ 양면', color: '#0F766E', liftMm: 0.4, costPerLayer: 40 },
  { id: 'foam_15', label: '폼테이프 1.5mm', badge: '▣ 폼1.5', color: '#D97706', liftMm: 1.8, costPerLayer: 90 },
  { id: 'foam_30', label: '폼테이프 3mm', badge: '▣▣ 폼3.0', color: '#EA580C', liftMm: 3.2, costPerLayer: 140 },
  { id: 'transfer', label: '전사지 이동', badge: '📋 전사지', color: '#7C3AED', liftMm: 0.5, costPerLayer: 120 },
  { id: 'tweezer', label: '핀셋 정밀', badge: '✂ 핀셋', color: '#BE185D', liftMm: 0.5, costPerLayer: 30 }
];

const CAKE_SIZES = [
  { id: 'none', label: '없음', widthMm: 0 },
  { id: 'dosirak', label: '도시락(10cm)', widthMm: 100 },
  { id: 'size1', label: '1호(15cm)', widthMm: 150 },
  { id: 'size2', label: '2호(18cm)', widthMm: 180 },
  { id: 'size3', label: '3호(21cm)', widthMm: 210 }
];

function hslToHex(h, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const col = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function rgbToHsl(r, g, b) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  return { h, s, l };
}

function describePaperColorKo(r, g, b) {
  const { h, s, l } = rgbToHsl(r, g, b);
  if (l > 0.87 && s < 0.14) return { name: '스노우 화이트', paperId: 'snow_white', isWhite: true };
  if (l < 0.22) return { name: '딥 블랙·브라운', paperId: 'black_350', isDark: true };
  if (s < 0.13) return { name: '웜 그레이 색지', paperId: 'mermaid_210' };
  if (h < 14 || h >= 342) return { name: l > 0.65 ? '로즈 핑크 색지' : '코랄 레드 색지', paperId: 'mermaid_210' };
  if (h < 38) return { name: l > 0.68 ? '살구·피치 색지' : '오렌지 색지', paperId: 'mermaid_210' };
  if (h < 68) return { name: l > 0.72 ? '버터 옐로우 색지' : '레몬 옐로우 색지', paperId: 'mermaid_210' };
  if (h < 168) return { name: l > 0.68 ? '민트 그린 색지' : '애플 그린 색지', paperId: 'mermaid_210' };
  if (h < 228) return { name: l > 0.62 ? '스카이 블루 색지' : '오션 블루 색지', paperId: 'mermaid_210' };
  if (h < 262) return { name: '코발트 블루 색지', paperId: 'mermaid_210' };
  if (h < 305) return { name: '라벤더 퍼플 색지', paperId: 'mermaid_210' };
  return { name: '파스텔 핑크 색지', paperId: 'mermaid_210' };
}

function positionLabelKo(rx, ry) {
  if (ry < 0.28) return rx < 0.4 ? '좌상단·귀' : rx > 0.6 ? '우상단·귀' : '상단·앞머리';
  if (ry > 0.72) return '하단 파츠';
  if (rx < 0.36) return '좌측 파츠';
  if (rx > 0.64) return '우측 파츠';
  return '중앙 파츠';
}

// ============================================================================
// [2] Exact 2D EDT + Marching Squares + 코너 보존 Chaikin 벡터 칼선 커널
// ============================================================================
function edt1d(f, n, out) {
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const d = q - v[k];
    out[q] = d * d + f[v[k]];
  }
}

function exactDilateMaskEDT(mask, w, h, radiusPx) {
  if (radiusPx <= 0.35) return mask;
  const INF = 1e12;
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) grid[i] = mask[i] ? 0 : INF;

  const colIn = new Float32Array(h);
  const colOut = new Float32Array(h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) colIn[y] = grid[y * w + x];
    edt1d(colIn, h, colOut);
    for (let y = 0; y < h; y++) grid[y * w + x] = colOut[y];
  }

  const rowIn = new Float32Array(w);
  const rowOut = new Float32Array(w);
  const r2 = radiusPx * radiusPx;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const off = y * w;
    for (let x = 0; x < w; x++) rowIn[x] = grid[off + x];
    edt1d(rowIn, w, rowOut);
    for (let x = 0; x < w; x++) {
      if (rowOut[x] <= r2) out[off + x] = 1;
    }
  }
  return out;
}

// 마스크 내부의 닫힌 구멍을 깔끔하게 메움 (풀 레이어 페이퍼 아트용 — 스위스 치즈 구멍 방지!)
function fillInteriorMaskHoles(mask, w, h, maxHoleAreaPx = 1e9) {
  const ext = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let head = 0, tail = 0;
  const push = (idx) => {
    if (!mask[idx] && !ext[idx]) {
      ext[idx] = 1;
      q[tail++] = idx;
    }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + (w - 1)); }

  while (head < tail) {
    const p = q[head++];
    const x = p % w, y = (p - x) / w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (y > 0) push(p - w);
    if (y < h - 1) push(p + w);
  }

  // 내부 구멍 컴포넌트별로 크기 확인 후 maxHoleAreaPx 이하만 채움
  const out = new Uint8Array(mask);
  const vis = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (mask[i] || ext[i] || vis[i]) continue;
    let h2 = 0, t2 = 0;
    vis[i] = 1;
    q[t2++] = i;
    while (h2 < t2) {
      const p = q[h2++];
      const x = p % w, y = (p - x) / w;
      const nbs = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni >= 0 && !mask[ni] && !ext[ni] && !vis[ni]) {
          vis[ni] = 1;
          q[t2++] = ni;
        }
      }
    }
    if (t2 <= maxHoleAreaPx) {
      for (let k = 0; k < t2; k++) out[q[k]] = 1;
    }
  }
  return out;
}

function extractMaskContours(mask, w, h) {
  const segs = [];
  const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? mask[y * w + x] : 0);

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const code = (get(x, y) << 3) | (get(x + 1, y) << 2) | (get(x + 1, y + 1) << 1) | get(x, y + 1);
      if (code === 0 || code === 15) continue;
      const top = [x + 0.5, y];
      const right = [x + 1, y + 0.5];
      const bottom = [x + 0.5, y + 1];
      const left = [x, y + 0.5];
      switch (code) {
        case 1: segs.push([left, bottom]); break;
        case 2: segs.push([bottom, right]); break;
        case 3: segs.push([left, right]); break;
        case 4: segs.push([top, right]); break;
        case 5: segs.push([left, top], [bottom, right]); break;
        case 6: segs.push([top, bottom]); break;
        case 7: segs.push([left, top]); break;
        case 8: segs.push([top, left]); break;
        case 9: segs.push([top, bottom]); break;
        case 10: segs.push([top, right], [left, bottom]); break;
        case 11: segs.push([top, right]); break;
        case 12: segs.push([right, left]); break;
        case 13: segs.push([bottom, right]); break;
        case 14: segs.push([left, bottom]); break;
        default: break;
      }
    }
  }

  const keyOf = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const adj = new Map();
  segs.forEach((s, idx) => {
    const k1 = keyOf(s[0]);
    const k2 = keyOf(s[1]);
    if (!adj.has(k1)) adj.set(k1, []);
    if (!adj.has(k2)) adj.set(k2, []);
    adj.get(k1).push({ idx, other: s[1], otherKey: k2 });
    adj.get(k2).push({ idx, other: s[0], otherKey: k1 });
  });

  const used = new Uint8Array(segs.length);
  const loops = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const loop = [{ x: segs[i][0][0], y: segs[i][0][1] }, { x: segs[i][1][0], y: segs[i][1][1] }];
    let curKey = keyOf(segs[i][1]);
    let guard = 0;
    while (guard++ < 22000) {
      const list = adj.get(curKey) || [];
      const nxt = list.find((e) => !used[e.idx]);
      if (!nxt) break;
      used[nxt.idx] = 1;
      loop.push({ x: nxt.other[0], y: nxt.other[1] });
      curKey = nxt.otherKey;
    }
    if (loop.length >= 6) loops.push(loop);
  }
  return loops;
}

// 3x3 다수결 바이너리 마스크 정제 (1px 계단 톱니 제거, 크기/비율 100% 보존!)
function smoothBinaryMask3x3(mask, w, h, passes = 1) {
  let src = mask;
  for (let p = 0; p < passes; p++) {
    const dst = new Uint8Array(src.length);
    for (let y = 1; y < h - 1; y++) {
      const off = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = off + x;
        const cnt =
          src[i - w - 1] + src[i - w] + src[i - w + 1] +
          src[i - 1] + src[i] + src[i + 1] +
          src[i + w - 1] + src[i + w] + src[i + w + 1];
        dst[i] = cnt >= 5 ? 1 : 0;
      }
    }
    src = dst;
  }
  return src;
}

// 최장 직경 쌍 기준 닫힌 RDP (임의 시작점 찌그러짐·핀치 현상 0%!)
function rdpClosed(pts, eps = 0.28) {
  if (!pts || pts.length <= 5) return pts || [];
  const n = pts.length;
  // 대략적 최장 거리 두 정점(iA, iB) 탐색 -> 대칭 분할
  const step = Math.max(1, Math.floor(n / 48));
  let iA = 0, iB = Math.floor(n / 2), bestD2 = -1;
  for (let i = 0; i < n; i += step) {
    for (let j = i + step; j < n; j += step) {
      const dx = pts[i].x - pts[j].x;
      const dy = pts[i].y - pts[j].y;
      const d2 = dx * dx + dy * dy;
      if (d2 > bestD2) { bestD2 = d2; iA = i; iB = j; }
    }
  }
  const rotated = [...pts.slice(iA), ...pts.slice(0, iA)];
  const splitIdx = (iB - iA + n) % n;

  const rdpOpen = (arr) => {
    if (arr.length <= 2) return arr;
    let maxD = 0, idx = 0;
    const a = arr[0], b = arr[arr.length - 1];
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy || 1;
    for (let i = 1; i < arr.length - 1; i++) {
      const t = Math.max(0, Math.min(1, ((arr[i].x - a.x) * dx + (arr[i].y - a.y) * dy) / l2));
      const d = Math.hypot(arr[i].x - (a.x + t * dx), arr[i].y - (a.y + t * dy));
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps) {
      const l = rdpOpen(arr.slice(0, idx + 1));
      const r = rdpOpen(arr.slice(idx));
      return [...l.slice(0, -1), ...r];
    }
    return [a, b];
  };

  const p1 = rdpOpen(rotated.slice(0, splitIdx + 1));
  const p2 = rdpOpen([...rotated.slice(splitIdx), rotated[0]]);
  return [...p1.slice(0, -1), ...p2.slice(0, -1)];
}

// 무수축 Taubin(λ/μ) 코너 보존 곡선 정제 — 귀 끝·별 꼭짓점은 날카롭게 유지하고 픽셀 울퉁불퉁만 매끄럽게 제거!
function taubinSmoothClosed(pts, iters = 3, sharpDeg = 112) {
  if (!pts || pts.length < 4) return pts || [];
  let cur = pts.map((p) => ({ x: p.x, y: p.y }));
  const n = cur.length;

  // 예리한 꼭짓점 인덱스 사전 잠금
  const locked = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const prev = cur[(i - 1 + n) % n];
    const p = cur[i];
    const next = cur[(i + 1) % n];
    const v1x = prev.x - p.x, v1y = prev.y - p.y;
    const v2x = next.x - p.x, v2y = next.y - p.y;
    const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
    if (l1 > 0.25 && l2 > 0.25) {
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      if ((Math.acos(dot) * 180) / Math.PI < sharpDeg) locked[i] = 1;
    }
  }

  const stepPass = (arr, factor) => arr.map((p, i) => {
    if (locked[i]) return p;
    const prev = arr[(i - 1 + n) % n];
    const next = arr[(i + 1) % n];
    const mx = (prev.x + next.x) * 0.5;
    const my = (prev.y + next.y) * 0.5;
    return {
      x: p.x + factor * (mx - p.x),
      y: p.y + factor * (my - p.y)
    };
  });

  for (let k = 0; k < iters; k++) {
    cur = stepPass(cur, 0.46);
    cur = stepPass(cur, -0.48);
  }
  return cur;
}

function chaikinClosedCornerSafe(pts, passes = 1, sharpDeg = 110) {
  if (!pts || pts.length < 3) return pts || [];
  let cur = taubinSmoothClosed(pts, 2, sharpDeg);
  for (let pass = 0; pass < passes; pass++) {
    const n = cur.length;
    const nxt = [];
    for (let i = 0; i < n; i++) {
      const prev = cur[(i - 1 + n) % n];
      const p = cur[i];
      const next = cur[(i + 1) % n];
      const v1x = prev.x - p.x, v1y = prev.y - p.y;
      const v2x = next.x - p.x, v2y = next.y - p.y;
      const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
      let isCorner = false;
      if (l1 > 0.25 && l2 > 0.25) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        if ((Math.acos(dot) * 180) / Math.PI < sharpDeg) isCorner = true;
      }
      if (isCorner) {
        nxt.push(p);
      } else {
        nxt.push({ x: prev.x * 0.22 + p.x * 0.78, y: prev.y * 0.22 + p.y * 0.78 });
        nxt.push({ x: p.x * 0.78 + next.x * 0.22, y: p.y * 0.78 + next.y * 0.22 });
      }
    }
    cur = nxt;
  }
  return cur;
}

function polyBoundsMm(polys = []) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  polys.forEach((poly) => {
    poly.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
  });
  if (maxX < minX) return { x: 0, y: 0, w: 40, h: 40 };
  return { x: Number(minX.toFixed(1)), y: Number(minY.toFixed(1)), w: Number(Math.max(4, maxX - minX).toFixed(1)), h: Number(Math.max(4, maxY - minY).toFixed(1)) };
}

// ★ 1:1 등방성(Isotropic) 변환 — X와 Y 축척을 수학적으로 완벽히 통일해 찌그러짐 0%!
function maskToMmPolys(mask, w, h, padPx, w0, h0, bx, by, finalW, finalH, simpMm = 0.26, applySmooth = true) {
  const cleanMask = applySmooth ? smoothBinaryMask3x3(mask, w, h, 1) : mask;
  const rawLoops = extractMaskContours(cleanMask, w, h);
  const scaleX = finalW / Math.max(1, w0);
  const scaleY = finalH / Math.max(1, h0);
  return rawLoops
    .map((lp) => {
      const mm = lp.map((p) => ({
        x: Number((bx + (p.x - padPx) * scaleX).toFixed(2)),
        y: Number((by + (p.y - padPx) * scaleY).toFixed(2))
      }));
      const simplified = rdpClosed(mm, simpMm);
      return taubinSmoothClosed(simplified, 3, 114);
    })
    .filter((lp) => lp.length >= 3);
}

function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const hit = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function polySignedArea(poly) {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    s += (poly[j].x + poly[i].x) * (poly[j].y - poly[i].y);
  }
  return Math.abs(s * 0.5);
}

function splitPolysIntoPhysicalPieces(polys = []) {
  if (polys.length <= 1) return polys.length ? [polys] : [];
  const indexed = polys.map((p, idx) => ({ p, idx, area: polySignedArea(p) })).sort((a, b) => b.area - a.area);
  const groups = [];
  indexed.forEach((item) => {
    const samplePt = item.p[0];
    let placed = false;
    for (let g = 0; g < groups.length; g++) {
      if (pointInPoly(samplePt, groups[g][0])) {
        groups[g].push(item.p);
        placed = true;
        break;
      }
    }
    if (!placed) groups.push([item.p]);
  });
  return groups;
}

// ============================================================================
// [3] 900px 초고해상도 · 1:1 비율 무결점 페이퍼 아트 색지 정밀 분해 엔진 v4.0
// ============================================================================
function decomposeToPaperArt(imgEl, opts = {}) {
  const {
    boardW = 175,
    boardH = 140,
    backerOffsetMm = 2.0,
    granularity = 'by_color',
    stackStyle = 'full_stack',
    filterNoise = true,
    scanClean = true
  } = opts;

  // 1) 900px 초고해상도 분석 캔버스 (양면 2캐릭터 시트에서도 캐릭터당 ~420px 확보!)
  const sw = imgEl.naturalWidth || imgEl.width || 400;
  const sh = imgEl.naturalHeight || imgEl.height || 400;
  const maxGrid = 900;
  const sc = Math.min(1, maxGrid / Math.max(1, sw, sh));
  const wRaw = Math.max(64, Math.round(sw * sc));
  const hRaw = Math.max(64, Math.round(sh * sc));

  const rawC = document.createElement('canvas');
  rawC.width = wRaw;
  rawC.height = hRaw;
  const rctx = rawC.getContext('2d', { willReadFrequently: true });
  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.drawImage(imgEl, 0, 0, wRaw, hRaw);
  const rawImgData = rctx.getImageData(0, 0, wRaw, hRaw);
  const rd = rawImgData.data;

  // ★ 스캔본 적응형 화이트 밸런스 보정 (스캐너 회색 그림자·누런 종이 배경을 순백으로 자동 정규화!)
  if (scanClean) {
    let bgR = 0, bgG = 0, bgB = 0, bgN = 0;
    const samplePts = [
      [2, 2], [wRaw - 3, 2], [2, hRaw - 3], [wRaw - 3, hRaw - 3],
      [Math.floor(wRaw * 0.5), 2], [Math.floor(wRaw * 0.5), hRaw - 3]
    ];
    samplePts.forEach(([sx, sy]) => {
      const o = (sy * wRaw + sx) * 4;
      if (rd[o + 3] > 200) { bgR += rd[o]; bgG += rd[o + 1]; bgB += rd[o + 2]; bgN++; }
    });
    if (bgN > 0) {
      const mr = bgR / bgN, mg = bgG / bgN, mb = bgB / bgN;
      const lum = 0.299 * mr + 0.587 * mg + 0.114 * mb;
      // 스캔된 종이 배경이 밝은 회색/미색(185~250)인 경우 백색점으로 정규화
      if (lum >= 182 && lum < 252) {
        const gainR = 255 / Math.max(180, mr);
        const gainG = 255 / Math.max(180, mg);
        const gainB = 255 / Math.max(180, mb);
        for (let i = 0; i < rd.length; i += 4) {
          if (rd[i + 3] < 20) continue;
          const r1 = Math.min(255, Math.round(rd[i] * gainR));
          const g1 = Math.min(255, Math.round(rd[i + 1] * gainG));
          const b1 = Math.min(255, Math.round(rd[i + 2] * gainB));
          // 어두운 검은 윤곽선 대비 강화
          const l1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
          if (l1 < 78) {
            rd[i] = Math.round(r1 * 0.72);
            rd[i + 1] = Math.round(g1 * 0.72);
            rd[i + 2] = Math.round(b1 * 0.72);
          } else {
            rd[i] = r1; rd[i + 1] = g1; rd[i + 2] = b1;
          }
        }
      }
    }
  }

  // 2) 외곽 배경 제거 (Border Flood-Fill)
  const bg = new Uint8Array(wRaw * hRaw);
  const q = new Int32Array(wRaw * hRaw);
  const seeds = [
    [0, 0], [wRaw - 1, 0], [0, hRaw - 1], [wRaw - 1, hRaw - 1],
    [Math.floor(wRaw * 0.5), 0], [Math.floor(wRaw * 0.5), hRaw - 1],
    [0, Math.floor(hRaw * 0.5)], [wRaw - 1, Math.floor(hRaw * 0.5)]
  ];
  seeds.forEach(([sx, sy]) => {
    const sIdx = sy * wRaw + sx;
    if (bg[sIdx]) return;
    const sp = sIdx * 4;
    const isTransparentSeed = rd[sp + 3] < 25;
    const sr = rd[sp], sg = rd[sp + 1], sb = rd[sp + 2];
    let head = 0, tail = 0;
    bg[sIdx] = 1;
    q[tail++] = sIdx;
    while (head < tail) {
      const p = q[head++];
      const x = p % wRaw, y = (p - x) / wRaw;
      const nbs = [x > 0 ? p - 1 : -1, x < wRaw - 1 ? p + 1 : -1, y > 0 ? p - wRaw : -1, y < hRaw - 1 ? p + wRaw : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni < 0 || bg[ni]) continue;
        const o = ni * 4;
        if (rd[o + 3] < 25) {
          bg[ni] = 1; q[tail++] = ni;
        } else if (!isTransparentSeed && Math.hypot(rd[o] - sr, rd[o + 1] - sg, rd[o + 2] - sb) <= 34) {
          bg[ni] = 1; q[tail++] = ni;
        }
      }
    }
  });

  // 3) 메인 전경 필터링 (상단 타이틀 텍스트 배너·잡티 제외)
  const fgRaw = new Uint8Array(wRaw * hRaw);
  for (let i = 0; i < wRaw * hRaw; i++) if (!bg[i]) fgRaw[i] = 1;

  const fgLbl = new Int32Array(wRaw * hRaw);
  const comps = [];
  let curComp = 0;
  let maxCompArea = 0;
  for (let i = 0; i < wRaw * hRaw; i++) {
    if (!fgRaw[i] || fgLbl[i]) continue;
    curComp++;
    let head = 0, tail = 0;
    let mnx = wRaw, mxx = 0, mny = hRaw, mxy = 0;
    fgLbl[i] = curComp;
    q[tail++] = i;
    while (head < tail) {
      const p = q[head++];
      const x = p % wRaw, y = (p - x) / wRaw;
      if (x < mnx) mnx = x; if (x > mxx) mxx = x;
      if (y < mny) mny = y; if (y > mxy) mxy = y;
      if (x > 0 && fgRaw[p - 1] && !fgLbl[p - 1]) { fgLbl[p - 1] = curComp; q[tail++] = p - 1; }
      if (x < wRaw - 1 && fgRaw[p + 1] && !fgLbl[p + 1]) { fgLbl[p + 1] = curComp; q[tail++] = p + 1; }
      if (y > 0 && fgRaw[p - wRaw] && !fgLbl[p - wRaw]) { fgLbl[p - wRaw] = curComp; q[tail++] = p - wRaw; }
      if (y < hRaw - 1 && fgRaw[p + wRaw] && !fgLbl[p + wRaw]) { fgLbl[p + wRaw] = curComp; q[tail++] = p + wRaw; }
    }
    const bw = mxx - mnx + 1, bh = mxy - mny + 1;
    comps.push({ id: curComp, area: tail, bw, bh, ar: bw / Math.max(1, bh), mnx, mxx, mny, mxy });
    if (tail > maxCompArea) maxCompArea = tail;
  }

  const keepSet = new Set();
  comps.forEach((c) => {
    if (!filterNoise) {
      keepSet.add(c.id);
    } else {
      const isTiny = c.area < Math.max(60, maxCompArea * 0.045);
      const isTextBanner = (c.ar > 3.5 && c.area < maxCompArea * 0.28) || (c.bh < hRaw * 0.09 && c.bw > wRaw * 0.22 && c.area < maxCompArea * 0.25);
      if (!isTiny && !isTextBanner) keepSet.add(c.id);
    }
  });
  if (keepSet.size === 0 && comps.length > 0) {
    comps.sort((a, b) => b.area - a.area);
    keepSet.add(comps[0].id);
  }

  let cMinX = wRaw, cMinY = hRaw, cMaxX = -1, cMaxY = -1;
  for (let y = 0; y < hRaw; y++) {
    for (let x = 0; x < wRaw; x++) {
      if (keepSet.has(fgLbl[y * wRaw + x])) {
        if (x < cMinX) cMinX = x; if (x > cMaxX) cMaxX = x;
        if (y < cMinY) cMinY = y; if (y > cMaxY) cMaxY = y;
      }
    }
  }
  if (cMaxX <= cMinX || cMaxY <= cMinY) {
    return { layers: [], rect: { x: 20, y: 15, w: boardW - 40, h: boardH - 30 }, refCanvas: rawC };
  }

  // ★ 1:1 완전 등방성 비율 계산 (찌그러짐 원천 차단!)
  const w0 = cMaxX - cMinX + 1;
  const h0 = cMaxY - cMinY + 1;
  const mmPerPx = Math.min((boardW * 0.86) / Math.max(1, w0), (boardH * 0.82) / Math.max(1, h0));
  const finalW = Number((w0 * mmPerPx).toFixed(2));
  const finalH = Number((h0 * mmPerPx).toFixed(2));
  const bx = Number(((boardW - finalW) / 2).toFixed(2));
  const by = Number(((boardH - finalH) / 2 - 3).toFixed(2));

  const refCanvas = document.createElement('canvas');
  refCanvas.width = w0; refCanvas.height = h0;
  const refCtx = refCanvas.getContext('2d', { willReadFrequently: true });
  const refImg = refCtx.createImageData(w0, h0);
  const fg = new Uint8Array(w0 * h0);
  const R = new Uint8Array(w0 * h0);
  const G = new Uint8Array(w0 * h0);
  const B = new Uint8Array(w0 * h0);
  let totalFgPx = 0;

  for (let y = 0; y < h0; y++) {
    for (let x = 0; x < w0; x++) {
      const si = (cMinY + y) * wRaw + (cMinX + x);
      const di = y * w0 + x;
      if (keepSet.has(fgLbl[si])) {
        fg[di] = 1;
        totalFgPx++;
        const so = si * 4, dO = di * 4;
        R[di] = rd[so]; G[di] = rd[so + 1]; B[di] = rd[so + 2];
        refImg.data[dO] = rd[so]; refImg.data[dO + 1] = rd[so + 1]; refImg.data[dO + 2] = rd[so + 2]; refImg.data[dO + 3] = 255;
      }
    }
  }
  refCtx.putImageData(refImg, 0, 0);

  // 4) 어두운 윤곽선(검정·진갈색) vs 내부 부유 표정 파츠(눈·눈썹·볼선) 분리
  const darkMask = new Uint8Array(w0 * h0);
  let darkCount = 0;
  let darkSumR = 0, darkSumG = 0, darkSumB = 0;
  for (let i = 0; i < w0 * h0; i++) {
    if (!fg[i]) continue;
    const r = R[i], g = G[i], b = B[i];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if (lum < 116 && chroma < 72) {
      darkMask[i] = 1;
      darkCount++;
      darkSumR += r; darkSumG += g; darkSumB += b;
    }
  }
  const baseDarkHex = darkCount > 20 ? rgbToHex(darkSumR / darkCount, darkSumG / darkCount, darkSumB / darkCount) : '#1B1A19';

  const dLbl = new Int32Array(w0 * h0);
  const dq = new Int32Array(w0 * h0);
  const innerDarkMask = new Uint8Array(w0 * h0);
  const innerDarkComps = [];
  let dcCur = 0;
  for (let i = 0; i < w0 * h0; i++) {
    if (!darkMask[i] || dLbl[i]) continue;
    dcCur++;
    let head = 0, tail = 0;
    let touchesBg = false;
    let sx = 0, sy = 0;
    dLbl[i] = dcCur;
    dq[tail++] = i;
    while (head < tail) {
      const p = dq[head++];
      const x = p % w0, y = (p - x) / w0;
      sx += x; sy += y;
      const nbs = [x > 0 ? p - 1 : -1, x < w0 - 1 ? p + 1 : -1, y > 0 ? p - w0 : -1, y < h0 - 1 ? p + w0 : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni < 0 || !fg[ni]) {
          touchesBg = true;
        } else if (darkMask[ni] && !dLbl[ni]) {
          dLbl[ni] = dcCur;
          dq[tail++] = ni;
        }
      }
    }
    if (!touchesBg && tail >= 12) {
      for (let k = 0; k < tail; k++) innerDarkMask[dq[k]] = 1;
      innerDarkComps.push({ id: dcCur, area: tail, cx: sx / tail, cy: sy / tail, pixels: dq.slice(0, tail) });
    }
  }

  // 5) 2단계 엄격 Core-First 분할 + 안티앨리어싱 실선 찌꺼기 원천 차단!
  const colorMask = new Uint8Array(w0 * h0);
  for (let i = 0; i < w0 * h0; i++) if (fg[i] && !darkMask[i]) colorMask[i] = 1;

  // 2px 침식 순수 코어 (검은 윤곽선 경계의 안티앨리어싱 번짐 100% 배제!)
  const core1 = new Uint8Array(w0 * h0);
  for (let y = 1; y < h0 - 1; y++) {
    const off = y * w0;
    for (let x = 1; x < w0 - 1; x++) {
      const i = off + x;
      if (colorMask[i] && colorMask[i - 1] && colorMask[i + 1] && colorMask[i - w0] && colorMask[i + w0]) {
        core1[i] = 1;
      }
    }
  }
  const core2 = new Uint8Array(w0 * h0);
  for (let y = 1; y < h0 - 1; y++) {
    const off = y * w0;
    for (let x = 1; x < w0 - 1; x++) {
      const i = off + x;
      if (core1[i] && core1[i - 1] && core1[i + 1] && core1[i - w0] && core1[i + w0]) {
        core2[i] = 1;
      }
    }
  }

  const regLbl = new Int32Array(w0 * h0);
  const atomicRegions = [];
  let rCur = 0;

  const runRegionPass = (srcMask, minArea, colorTol, allowSparkleOnly = false) => {
    for (let i = 0; i < w0 * h0; i++) {
      if (!srcMask[i] || regLbl[i]) continue;
      rCur++;
      let head = 0, tail = 0;
      const r0 = R[i], g0 = G[i], b0 = B[i];
      let sr = 0, sg = 0, sb = 0, sx = 0, sy = 0;
      let darkTouch = 0, otherTouch = 0, perim = 0;
      regLbl[i] = rCur;
      dq[tail++] = i;
      while (head < tail) {
        const p = dq[head++];
        const x = p % w0, y = (p - x) / w0;
        sr += R[p]; sg += G[p]; sb += B[p]; sx += x; sy += y;
        const nbs = [x > 0 ? p - 1 : -1, x < w0 - 1 ? p + 1 : -1, y > 0 ? p - w0 : -1, y < h0 - 1 ? p + w0 : -1];
        for (let k = 0; k < 4; k++) {
          const ni = nbs[k];
          if (ni < 0) { perim++; continue; }
          if (srcMask[ni] && !regLbl[ni]) {
            if (Math.hypot(R[ni] - r0, G[ni] - g0, B[ni] - b0) <= colorTol) {
              regLbl[ni] = rCur;
              dq[tail++] = ni;
            } else {
              perim++;
            }
          } else if (darkMask[ni]) {
            darkTouch++; perim++;
          } else if (colorMask[ni] && regLbl[ni] && regLbl[ni] !== rCur) {
            otherTouch++; perim++;
          } else if (!srcMask[ni]) {
            perim++;
          }
        }
      }
      const mr = sr / Math.max(1, tail), mg = sg / Math.max(1, tail), mb = sb / Math.max(1, tail);
      const hsl = rgbToHsl(mr, mg, mb);
      const isEyeSparkle = tail >= 8 && tail < Math.max(240, totalFgPx * 0.004) && hsl.l > 0.84 && hsl.s < 0.16 && otherTouch === 0 && darkTouch >= 8;
      // 얇은 1~2px 안티앨리어싱 실선 찌꺼기(sliver) 배제!
      const isThinSliver = !isEyeSparkle && tail < Math.max(60, totalFgPx * 0.0012) && (tail / Math.max(1, perim)) < 1.35;
      const valid = tail >= minArea && !isThinSliver && (!allowSparkleOnly || isEyeSparkle);

      if (valid) {
        atomicRegions.push({
          id: rCur,
          area: tail,
          r: mr, g: mg, b: mb,
          hsl,
          cx: sx / tail, cy: sy / tail,
          isEyeSparkle
        });
      } else {
        for (let k = 0; k < tail; k++) regLbl[dq[k]] = 0;
      }
    }
  };

  // Pass A: 2px 순수 코어 (안티앨리어싱 경계 완벽 제거)
  runRegionPass(core2, Math.max(28, Math.round(totalFgPx * 0.0004)), 34, false);
  // Pass B: 1px 코어에서 작은 입·리본 매듭 등 복구
  runRegionPass(core1, Math.max(20, Math.round(totalFgPx * 0.0003)), 34, false);
  // Pass C: 눈동자 반짝이 하이라이트 전용 복구
  runRegionPass(colorMask, 8, 36, true);

  // Voronoi 5-Pass 확장: 안티앨리어싱 경계를 가장 가까운 진짜 색지 파츠로 깔끔히 흡수!
  for (let pass = 0; pass < 5; pass++) {
    const nextLbl = new Int32Array(regLbl);
    for (let y = 1; y < h0 - 1; y++) {
      const off = y * w0;
      for (let x = 1; x < w0 - 1; x++) {
        const i = off + x;
        if (!colorMask[i] || regLbl[i]) continue;
        const cand = regLbl[i - 1] || regLbl[i + 1] || regLbl[i - w0] || regLbl[i + w0];
        if (cand) nextLbl[i] = cand;
      }
    }
    regLbl.set(nextLbl);
  }

  // 6) 지각 색지 통합 그룹핑 (동일 색지는 단 하나의 대표 Hex로 통일 -> 19개 가짜 색지 폭증 완전 차단!)
  const colorGroups = [];
  const sparkleRegs = [];

  const isSameCardstock = (a, b) => {
    const aWhite = a.hsl.l > 0.86 && a.hsl.s < 0.16;
    const bWhite = b.hsl.l > 0.86 && b.hsl.s < 0.16;
    if (aWhite !== bWhite) return false;
    if (aWhite && bWhite) return true;
    const aGray = a.hsl.s < 0.15;
    const bGray = b.hsl.s < 0.15;
    if (aGray !== bGray) return false;
    if (aGray && bGray) return Math.abs(a.hsl.l - b.hsl.l) < 0.22;
    const dh = Math.min(Math.abs(a.hsl.h - b.hsl.h), 360 - Math.abs(a.hsl.h - b.hsl.h));
    return dh < 28 && Math.abs(a.hsl.s - b.hsl.s) < 0.38 && Math.abs(a.hsl.l - b.hsl.l) < 0.30;
  };

  atomicRegions
    .sort((a, b) => b.area - a.area)
    .forEach((rg) => {
      if (rg.isEyeSparkle) {
        sparkleRegs.push(rg);
        return;
      }
      if (rg.area < Math.max(26, totalFgPx * 0.0005)) return;
      let grp = colorGroups.find((g) => isSameCardstock(g, rg));
      if (!grp) {
        grp = {
          sumR: 0, sumG: 0, sumB: 0,
          r: rg.r, g: rg.g, b: rg.b, hsl: rg.hsl,
          totalArea: 0,
          regions: []
        };
        colorGroups.push(grp);
      }
      grp.regions.push(rg);
      grp.sumR += rg.r * rg.area;
      grp.sumG += rg.g * rg.area;
      grp.sumB += rg.b * rg.area;
      grp.totalArea += rg.area;
      grp.r = grp.sumR / grp.totalArea;
      grp.g = grp.sumG / grp.totalArea;
      grp.b = grp.sumB / grp.totalArea;
      grp.hsl = rgbToHsl(grp.r, grp.g, grp.b);
    });

  // 7) L01: Exact 2D EDT 1:1 등방성 정밀 벡터 흑지 베이스
  const padPx = Math.max(5, Math.min(64, Math.ceil((Math.max(0, backerOffsetMm) + 2) / Math.max(0.03, mmPerPx))));
  const pw = w0 + padPx * 2;
  const ph = h0 + padPx * 2;
  const fgPadded = new Uint8Array(pw * ph);
  for (let y = 0; y < h0; y++) {
    for (let x = 0; x < w0; x++) {
      if (fg[y * w0 + x]) fgPadded[(y + padPx) * pw + (x + padPx)] = 1;
    }
  }
  const offPx = Math.max(0, backerOffsetMm / Math.max(0.03, mmPerPx));
  const backerMask = offPx > 0.35 ? exactDilateMaskEDT(fgPadded, pw, ph, offPx) : fgPadded;
  // ★ finalH 전달 (1:1 완벽 비율!)
  const backerPolys = maskToMmPolys(backerMask, pw, ph, padPx, w0, h0, bx, by, finalW, finalH, 0.28, true);

  const outLayers = [
    {
      id: `tp_base_${Date.now().toString(36)}`,
      name: `흑지 베이스 뒷대 (${backerOffsetMm > 0 ? `+${backerOffsetMm}mm` : '라인 딱맞춤'})`,
      kind: 'paper_vector',
      isBacker: true,
      paperId: 'black_350',
      color: baseDarkHex,
      adhesive: 'none',
      tip: '350g 흑지 베이스를 바닥에 놓습니다. 모든 외곽 윤곽선의 기준 틀 역할을 합니다.',
      vectorPolys: backerPolys,
      knifePolys: backerPolys,
      ...polyBoundsMm(backerPolys),
      glueDots: [],
      hidden: false
    }
  ];

  // 8) 색지 그룹 정렬: 넓은 화이트 바탕 먼저 -> 중간 색지(귀·별·리본) -> 작은 포인트(볼·입)
  colorGroups.sort((a, b) => {
    const aWhite = a.hsl.l > 0.86 && a.hsl.s < 0.16 ? 1 : 0;
    const bWhite = b.hsl.l > 0.86 && b.hsl.s < 0.16 ? 1 : 0;
    if (aWhite !== bWhite) return bWhite - aWhite;
    return b.totalArea - a.totalArea;
  });

  const makeLayerFromRegionIds = (idSet, rVal, gVal, bVal, areaSum, cx, cy, zOrderIdx, customLabel = '') => {
    const subMask = new Uint8Array(pw * ph);
    for (let y = 0; y < h0; y++) {
      for (let x = 0; x < w0; x++) {
        if (idSet.has(regLbl[y * w0 + x])) {
          subMask[(y + padPx) * pw + (x + padPx)] = 1;
        }
      }
    }
    // 작은 표정 구멍(눈·눈썹·볼 빗금: 2.2% 이하)만 메워 큰 파츠 윤곽선이 망가지지 않게 보호!
    const processedMask = stackStyle === 'full_stack'
      ? fillInteriorMaskHoles(subMask, pw, ph, Math.round(totalFgPx * 0.022))
      : subMask;

    const polys = maskToMmPolys(processedMask, pw, ph, padPx, w0, h0, bx, by, finalW, finalH, 0.24, areaSum > 180);
    if (!polys.length) return null;

    const meta = describePaperColorKo(rVal, gVal, bVal);
    // 화이트는 순수 #FFFFFF로 통일!
    const hex = meta.isWhite ? '#FFFFFF' : rgbToHex(rVal, gVal, bVal);
    const areaRatio = areaSum / Math.max(1, totalFgPx);
    const posKo = positionLabelKo(cx / Math.max(1, w0), cy / Math.max(1, h0));
    const isTiny = areaRatio < 0.03;
    const isMedium = areaRatio >= 0.03 && areaRatio < 0.16;

    const adhesive = meta.isWhite && areaRatio > 0.12
      ? 'double_tape'
      : isTiny
      ? 'tweezer'
      : isMedium
      ? 'foam_15'
      : 'wood_glue';

    const tip = meta.isWhite && areaRatio > 0.12
      ? '흑지 베이스의 외곽 테두리가 균일하게 보이도록 바탕 색지를 부착합니다.'
      : isTiny
      ? '작은 포인트 색지 조각입니다. 핀셋으로 집어 목공풀로 정교하게 올립니다.'
      : isMedium
      ? '입체감이 살아나도록 1.5mm 폼테이프 또는 목공풀로 부착합니다.'
      : '하위 색지 경계선과 위치를 맞춰 깔끔하게 밀착합니다.';

    return {
      id: `tp_pv_${Date.now().toString(36)}_${zOrderIdx}_${Math.random().toString(36).slice(2, 5)}`,
      name: customLabel || `${meta.name} (${areaRatio > 0.2 ? '바탕·몸통' : posKo})`,
      kind: 'paper_vector',
      paperId: meta.paperId,
      color: hex,
      adhesive,
      tip,
      vectorPolys: polys,
      knifePolys: polys,
      ...polyBoundsMm(polys),
      glueDots: [],
      hidden: false
    };
  };

  let layerIdx = 1;
  colorGroups.forEach((grp) => {
    const grpMeta = describePaperColorKo(grp.r, grp.g, grp.b);
    if (granularity === 'by_part') {
      // 개별 파츠 모드에서도 그룹의 통일 대표색(grp.r/g/b)을 적용해 BOM 색지가 중복 폭증하지 않도록!
      grp.regions.forEach((rg) => {
        const ly = makeLayerFromRegionIds(new Set([rg.id]), grp.r, grp.g, grp.b, rg.area, rg.cx, rg.cy, layerIdx++);
        if (ly) outLayers.push(ly);
      });
    } else {
      const idSet = new Set(grp.regions.map((r) => r.id));
      let sx = 0, sy = 0;
      grp.regions.forEach((r) => { sx += r.cx * r.area; sy += r.cy * r.area; });
      const grpLabel = grpMeta.isWhite
        ? `${grpMeta.name} (몸통·얼굴)`
        : `${grpMeta.name} (${grp.regions.length > 1 ? `${grp.regions.length}파츠` : positionLabelKo((sx / Math.max(1, grp.totalArea)) / w0, (sy / Math.max(1, grp.totalArea)) / h0)})`;
      const ly = makeLayerFromRegionIds(idSet, grp.r, grp.g, grp.b, grp.totalArea, sx / Math.max(1, grp.totalArea), sy / Math.max(1, grp.totalArea), layerIdx++, grpLabel);
      if (ly) outLayers.push(ly);
    }
  });

  // 9) 표정 디테일 (눈·눈썹·볼선 · 흑지)
  if (stackStyle === 'full_stack' && innerDarkComps.length > 0) {
    if (granularity === 'by_part' && innerDarkComps.length <= 10) {
      innerDarkComps.forEach((dc, idx) => {
        const sub = new Uint8Array(pw * ph);
        for (let k = 0; k < dc.pixels.length; k++) {
          const p = dc.pixels[k];
          const x = p % w0, y = (p - x) / w0;
          sub[(y + padPx) * pw + (x + padPx)] = 1;
        }
        const polys = maskToMmPolys(sub, pw, ph, padPx, w0, h0, bx, by, finalW, finalH, 0.20, false);
        if (polys.length) {
          outLayers.push({
            id: `tp_face_${Date.now().toString(36)}_${idx}`,
            name: `표정 파츠 · ${positionLabelKo(dc.cx / w0, dc.cy / h0)} (흑지)`,
            kind: 'paper_vector',
            paperId: 'black_350',
            color: baseDarkHex,
            adhesive: 'tweezer',
            tip: '눈·눈썹·볼선 디테일을 핀셋으로 집어 정확한 표정 위치에 부착합니다.',
            vectorPolys: polys,
            knifePolys: polys,
            ...polyBoundsMm(polys),
            glueDots: [],
            hidden: false
          });
        }
      });
    } else {
      const sub = new Uint8Array(pw * ph);
      for (let y = 0; y < h0; y++) {
        for (let x = 0; x < w0; x++) {
          if (innerDarkMask[y * w0 + x]) sub[(y + padPx) * pw + (x + padPx)] = 1;
        }
      }
      const polys = maskToMmPolys(sub, pw, ph, padPx, w0, h0, bx, by, finalW, finalH, 0.20, false);
      if (polys.length) {
        outLayers.push({
          id: `tp_face_all_${Date.now().toString(36)}`,
          name: '표정 디테일 (눈·눈썹·볼선 · 흑지)',
          kind: 'paper_vector',
          paperId: 'black_350',
          color: baseDarkHex,
          adhesive: 'tweezer',
          tip: '눈·눈썹·볼 빗금 파츠를 핀셋과 목공풀로 얼굴·볼 위에 정교하게 올립니다.',
          vectorPolys: polys,
          knifePolys: polys,
          ...polyBoundsMm(polys),
          glueDots: [],
          hidden: false
        });
      }
    }
  }

  // 10) 눈동자 하이라이트 (화이트 포인트)
  if (sparkleRegs.length > 0) {
    const idSet = new Set(sparkleRegs.map((r) => r.id));
    const spMask = new Uint8Array(pw * ph);
    for (let y = 0; y < h0; y++) {
      for (let x = 0; x < w0; x++) {
        if (idSet.has(regLbl[y * w0 + x])) spMask[(y + padPx) * pw + (x + padPx)] = 1;
      }
    }
    const spPolys = maskToMmPolys(spMask, pw, ph, padPx, w0, h0, bx, by, finalW, finalH, 0.16, false);
    if (spPolys.length) {
      outLayers.push({
        id: `tp_sparkle_${Date.now().toString(36)}`,
        name: '눈동자 하이라이트 (화이트 포인트)',
        kind: 'paper_vector',
        paperId: 'snow_white',
        color: '#FFFFFF',
        adhesive: 'tweezer',
        tip: '가장 작은 눈동자 반짝이를 핀셋으로 찍어 마지막 생기를 불어넣습니다.',
        vectorPolys: spPolys,
        knifePolys: spPolys,
        ...polyBoundsMm(spPolys),
        glueDots: [],
        hidden: false
      });
    }
  }

  return {
    layers: outLayers,
    rect: { x: bx, y: by, w: finalW, h: finalH },
    refCanvas
  };
}

// Sobel 윤곽 에지 필드 (칼선 펜 자석 스냅용)
function buildEdgeMagnetField(srcCanvas, maxSide = 440) {
  const sc = Math.min(1, maxSide / Math.max(1, srcCanvas.width, srcCanvas.height));
  const w = Math.max(32, Math.round(srcCanvas.width * sc));
  const h = Math.max(32, Math.round(srcCanvas.height * sc));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(srcCanvas, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = d[p + 3] < 30 ? 255 : (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
  }
  const mag = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx = -gray[idx - w - 1] - 2 * gray[idx - 1] - gray[idx + w - 1] + gray[idx - w + 1] + 2 * gray[idx + 1] + gray[idx + w + 1];
      const gy = -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] + gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];
      const m = Math.hypot(gx, gy);
      if (m > 48) mag[idx] = m;
    }
  }
  return { w, h, mag };
}

function snapToImageEdge(ptMm, edgeField, rect, radPx = 9) {
  if (!edgeField || !rect) return { pt: ptMm, snapped: false };
  const { w, h, mag } = edgeField;
  const gx0 = Math.round(((ptMm.x - rect.x) / Math.max(1, rect.w)) * w);
  const gy0 = Math.round(((ptMm.y - rect.y) / Math.max(1, rect.h)) * h);
  let best = 0, bx = -1, by = -1;
  for (let dy = -radPx; dy <= radPx; dy++) {
    const y = gy0 + dy;
    if (y < 1 || y >= h - 1) continue;
    for (let dx = -radPx; dx <= radPx; dx++) {
      const x = gx0 + dx;
      if (x < 1 || x >= w - 1) continue;
      const m = mag[y * w + x];
      if (!m) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > radPx) continue;
      const sc = m - dist * 16;
      if (sc > best) { best = sc; bx = x; by = y; }
    }
  }
  if (bx < 0) return { pt: ptMm, snapped: false };
  return {
    pt: {
      x: Number((rect.x + (bx / w) * rect.w).toFixed(2)),
      y: Number((rect.y + (by / h) * rect.h).toFixed(2))
    },
    snapped: true
  };
}

// ============================================================================
// [4] 기본 샘플 페이퍼 아트 토퍼 (6층 색지 구조)
// ============================================================================
function buildDefaultSampleTopper() {
  return [
    {
      id: 'smp_01_backer',
      name: '흑지 베이스 뒷대 (350g)',
      kind: 'shape',
      shapeType: 'cloud_base',
      isBacker: true,
      paperId: 'black_350',
      color: '#1B1A19',
      adhesive: 'none',
      tip: '350g 흑지 뒷대를 작업대 정중앙에 놓습니다. 모든 색지 파츠의 기준 틀입니다.',
      x: 20, y: 18, w: 135, h: 98,
      glueDots: [],
      hidden: false
    },
    {
      id: 'smp_02_mat',
      name: '파스텔 핑크 받침지',
      kind: 'shape',
      shapeType: 'cloud_inner',
      paperId: 'mermaid_210',
      color: '#F6C6D4',
      adhesive: 'double_tape',
      tip: '흑지 테두리가 사방 4mm 고르게 보이도록 양면테이프로 밀착합니다.',
      x: 26, y: 24, w: 123, h: 86,
      glueDots: [{ x: 52, y: 66 }, { x: 88, y: 66 }, { x: 122, y: 66 }],
      hidden: false
    },
    {
      id: 'smp_03_subtext',
      name: '상단 문구 (HAPPY)',
      kind: 'text',
      text: 'HAPPY',
      fontSize: 20,
      paperId: 'foil_gold',
      color: '#D9AE4E',
      adhesive: 'transfer',
      tip: '전사지로 글자 간격을 유지한 채 핑크 받침 상단에 한 번에 붙입니다.',
      x: 87.5, y: 50, w: 88, h: 24,
      glueDots: [{ x: 87.5, y: 50 }],
      hidden: false
    },
    {
      id: 'smp_04_maintext',
      name: '메인 문구 (생일 축하해)',
      kind: 'text',
      text: '생일 축하해',
      fontSize: 24,
      paperId: 'snow_white',
      color: '#FFFFFF',
      adhesive: 'foam_15',
      tip: '뒷면에 1.5mm 폼테이프를 붙여 입체감이 살아나게 중앙에 얹습니다.',
      x: 87.5, y: 82, w: 112, h: 28,
      glueDots: [{ x: 58, y: 82 }, { x: 87.5, y: 82 }, { x: 117, y: 82 }],
      hidden: false
    },
    {
      id: 'smp_05_crown',
      name: '글리터 로얄 왕관',
      kind: 'shape',
      shapeType: 'crown',
      paperId: 'glitter_gold',
      color: '#EAB308',
      adhesive: 'foam_30',
      tip: '3mm 폼테이프로 상단 왼쪽에 살짝 기울여 포인트를 줍니다.',
      x: 28, y: 8, w: 36, h: 26,
      glueDots: [{ x: 46, y: 22 }],
      hidden: false
    },
    {
      id: 'smp_06_heart',
      name: '홀로그램 볼륨 하트',
      kind: 'shape',
      shapeType: 'heart',
      paperId: 'hologram',
      color: '#F472B6',
      adhesive: 'tweezer',
      tip: '핀셋으로 하트 파츠를 집어 우측 하단에 목공풀로 마무리합니다.',
      x: 126, y: 88, w: 24, h: 22,
      glueDots: [{ x: 138, y: 98 }],
      hidden: false
    }
  ];
}

// ============================================================================
// [5] 순수 페이퍼 아트 카드스톡 렌더러 (종이 결 · 입체 그림자 · 호일/글리터 광택)
// ============================================================================
function makePaperFill(ctx, paperId, baseColor, x, y, w, h, sheenPhase = 0.42) {
  const meta = PAPER_FINISHES.find((p) => p.id === paperId) || PAPER_FINISHES[2];
  if (meta.finish === 'hologram') {
    const shift = Math.sin(sheenPhase * Math.PI * 2) * w * 0.25;
    const g = ctx.createLinearGradient(x - shift, y, x + w - shift, y + h);
    g.addColorStop(0, '#A5F3FC');
    g.addColorStop(0.28, '#F5D0FE');
    g.addColorStop(0.54, '#FEF08A');
    g.addColorStop(0.78, '#86EFAC');
    g.addColorStop(1, '#C7D2FE');
    return g;
  }
  if (meta.finish === 'foil') {
    const pos = Math.max(0.08, Math.min(0.92, sheenPhase));
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, meta.lo || '#7A5612');
    g.addColorStop(Math.max(0, pos - 0.20), baseColor || meta.hex);
    g.addColorStop(pos, meta.hi || '#FFFDF5');
    g.addColorStop(Math.min(1, pos + 0.14), baseColor || meta.hex);
    g.addColorStop(1, meta.lo || '#7A5612');
    return g;
  }
  if (meta.finish === 'glitter') {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, meta.lo || '#854D0E');
    g.addColorStop(0.35, baseColor || meta.hex);
    g.addColorStop(0.55, meta.hi || '#FFFBEB');
    g.addColorStop(0.75, baseColor || meta.hex);
    g.addColorStop(1, meta.lo || '#854D0E');
    return g;
  }
  if (meta.finish === 'pearl') {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#EFE6D8');
    g.addColorStop(0.5, '#FFFFFF');
    g.addColorStop(1, '#E6D8C3');
    return g;
  }
  if (meta.finish === 'vellum') return 'rgba(255,255,255,0.56)';
  if (meta.finish === 'acetate') return 'rgba(224,242,254,0.28)';
  return baseColor || meta.hex;
}

function traceSmoothClosedPoly(ctx, poly, ox, oy, sc, offPxX = 0, offPxY = 0) {
  const n = poly.length;
  if (n < 3) return;
  const gx = (p) => ox + p.x * sc + offPxX;
  const gy = (p) => oy + p.y * sc + offPxY;
  const mid0x = (gx(poly[n - 1]) + gx(poly[0])) * 0.5;
  const mid0y = (gy(poly[n - 1]) + gy(poly[0])) * 0.5;
  ctx.moveTo(mid0x, mid0y);
  for (let i = 0; i < n; i++) {
    const prev = poly[(i - 1 + n) % n];
    const cur = poly[i];
    const nxt = poly[(i + 1) % n];
    const mx = (gx(cur) + gx(nxt)) * 0.5;
    const my = (gy(cur) + gy(nxt)) * 0.5;
    const v1x = prev.x - cur.x, v1y = prev.y - cur.y;
    const v2x = nxt.x - cur.x, v2y = nxt.y - cur.y;
    const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
    let sharp = false;
    if (l1 > 0.2 && l2 > 0.2) {
      const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
      if ((Math.acos(dot) * 180) / Math.PI < 110) sharp = true;
    }
    if (sharp) {
      ctx.lineTo(gx(cur), gy(cur));
      ctx.lineTo(mx, my);
    } else {
      ctx.quadraticCurveTo(gx(cur), gy(cur), mx, my);
    }
  }
  ctx.closePath();
}

function traceTopperShapePath(ctx, shapeType, x, y, w, h) {
  ctx.beginPath();
  if (shapeType === 'cloud_base' || shapeType === 'cloud_inner') {
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.24);
  } else if (shapeType === 'crown') {
    ctx.moveTo(x + w * 0.1, y + h * 0.88);
    ctx.lineTo(x + w * 0.04, y + h * 0.24);
    ctx.lineTo(x + w * 0.30, y + h * 0.52);
    ctx.lineTo(x + w * 0.50, y + h * 0.08);
    ctx.lineTo(x + w * 0.70, y + h * 0.52);
    ctx.lineTo(x + w * 0.96, y + h * 0.24);
    ctx.lineTo(x + w * 0.90, y + h * 0.88);
    ctx.closePath();
  } else if (shapeType === 'heart') {
    const cx = x + w / 2;
    ctx.moveTo(cx, y + h * 0.92);
    ctx.bezierCurveTo(x + w * 0.05, y + h * 0.62, x, y + h * 0.18, x + w * 0.27, y + h * 0.08);
    ctx.bezierCurveTo(x + w * 0.42, y + h * 0.03, cx, y + h * 0.18, cx, y + h * 0.28);
    ctx.bezierCurveTo(cx, y + h * 0.18, x + w * 0.58, y + h * 0.03, x + w * 0.73, y + h * 0.08);
    ctx.bezierCurveTo(x + w, y + h * 0.18, x + w * 0.95, y + h * 0.62, cx, y + h * 0.92);
    ctx.closePath();
  } else {
    const cx = x + w / 2, cy = y + h / 2;
    const rx = w * 0.48, ry = h * 0.48;
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const k = i % 2 === 0 ? 1 : 0.44;
      const px = cx + Math.cos(a) * rx * k;
      const py = cy + Math.sin(a) * ry * k;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
}

function drawSingleTopperLayer(ctx, layer, opts = {}) {
  const {
    ox = 0, oy = 0, sc = 1,
    imgCache = {},
    offsetPxX = 0, offsetPxY = 0,
    elevationMm = 0,
    highlightNew = false,
    showGlueDots = false,
    showKnifeLines = false,
    sheenPhase = 0.42,
    alpha = 1
  } = opts;

  const lx = ox + layer.x * sc + offsetPxX;
  const ly = oy + layer.y * sc + offsetPxY;
  const lw = Math.max(8, (layer.w || 40) * sc);
  const lh = Math.max(8, (layer.h || 30) * sc);
  const dxMm = layer.dxMm || 0;
  const dyMm = layer.dyMm || 0;

  ctx.save();
  ctx.globalAlpha = alpha;

  // 진짜 종이 적층 입체 그림자 (폼테이프/층 높이에 비례!)
  const shBlur = Math.max(2.5, (1.5 + elevationMm * 1.8) * Math.min(2.2, sc * 0.42));
  const shOffY = Math.max(1.2, (0.85 + elevationMm * 1.15) * Math.min(2.2, sc * 0.42));
  ctx.shadowColor = highlightNew ? 'rgba(217,119,6,0.52)' : 'rgba(15,23,42,0.32)';
  ctx.shadowBlur = highlightNew ? shBlur + 6 : shBlur;
  ctx.shadowOffsetY = shOffY;

  const meta = PAPER_FINISHES.find((p) => p.id === layer.paperId) || PAPER_FINISHES[2];

  if ((layer.kind === 'paper_vector' || layer.kind === 'vector_backer') && layer.vectorPolys?.length > 0) {
    // ★ 진짜 순수 벡터 색지 파츠 (종이 재질·글리터·호일·홀로그램·미세 종이 단면 입체감!)
    ctx.beginPath();
    layer.vectorPolys.forEach((poly) => traceSmoothClosedPoly(ctx, poly, ox + dxMm * sc, oy + dyMm * sc, sc, offsetPxX, offsetPxY));
    ctx.fillStyle = makePaperFill(ctx, layer.paperId, layer.color, lx, ly, lw, lh, sheenPhase);
    ctx.fill('evenodd');

    // 초정밀 글리터(반짝이) 다층 결정체 + 십자 스파클 + 아세테이트 광택!
    if (meta.finish === 'glitter') {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.clip('evenodd');
      const sparkCol = meta.sparkle || '#FFFBEB';
      for (let i = 0; i < 96; i++) {
        const px = lx + (((i * 37.7 + 13) % 100) / 100) * lw;
        const py = ly + (((i * 61.3 + 29) % 100) / 100) * lh;
        const rDot = (i % 5 === 0 ? 1.55 : i % 2 === 0 ? 0.95 : 0.65) * Math.max(0.8, sc * 0.28);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.92)' : i % 3 === 1 ? sparkCol : 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.arc(px, py, rDot, 0, Math.PI * 2);
        ctx.fill();
        if (i % 13 === 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.88)';
          ctx.lineWidth = Math.max(0.8, sc * 0.22);
          ctx.beginPath();
          ctx.moveTo(px - rDot * 2.4, py); ctx.lineTo(px + rDot * 2.4, py);
          ctx.moveTo(px, py - rDot * 2.4); ctx.lineTo(px, py + rDot * 2.4);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (meta.finish === 'acetate' || meta.finish === 'foil') {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.clip('evenodd');
      const spec = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh);
      spec.addColorStop(0.28, 'rgba(255,255,255,0)');
      spec.addColorStop(0.42, meta.finish === 'acetate' ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.34)');
      spec.addColorStop(0.54, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.fillRect(lx, ly, lw, lh);
      ctx.restore();
    } else if (meta.finish === 'emboss') {
      // 머메이드/탄트지 미세 엠보 종이결
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.clip('evenodd');
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 48; i++) {
        const px = lx + (((i * 29.1) % 100) / 100) * lw;
        const py = ly + (((i * 47.7) % 100) / 100) * lh;
        ctx.fillRect(px, py, Math.max(1.2, sc * 0.45), Math.max(1.2, sc * 0.45));
      }
      ctx.restore();
    }

    // 종이 컷팅 단면 미세 엣지 (실제 종이 겹침처럼 선명한 경계!)
    ctx.shadowBlur = 0;
    if (showKnifeLines) {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    } else if (highlightNew) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.0;
      ctx.stroke();
    } else {
      ctx.strokeStyle = layer.isBacker ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  } else if (layer.kind === 'image' && layer.dataUrl) {
    const im = imgCache[layer.dataUrl];
    if (im && im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, lx, ly, lw, lh);
      ctx.shadowBlur = 0;
      if ((showKnifeLines || highlightNew) && layer.knifePolys?.length > 0) {
        ctx.beginPath();
        layer.knifePolys.forEach((poly) => traceSmoothClosedPoly(ctx, poly, ox + dxMm * sc, oy + dyMm * sc, sc, offsetPxX, offsetPxY));
        ctx.strokeStyle = showKnifeLines ? '#EF4444' : '#F59E0B';
        ctx.lineWidth = showKnifeLines ? 1.3 : 1.9;
        ctx.stroke();
      }
    }
  } else if (layer.kind === 'text') {
    const fpx = Math.max(12, (layer.fontSize || 22) * sc);
    ctx.font = `900 ${fpx}px Pretendard, 'Malgun Gothic', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, fpx * 0.14);
    ctx.strokeStyle = layer.paperId === 'black_350' ? 'rgba(255,255,255,0.22)' : 'rgba(27,26,25,0.88)';
    ctx.strokeText(layer.text || 'HAPPY', lx, ly);
    ctx.fillStyle = makePaperFill(ctx, layer.paperId, layer.color, lx - lw / 2, ly - fpx / 2, lw, fpx, sheenPhase);
    ctx.fillText(layer.text || 'HAPPY', lx, ly);
    if (showKnifeLines) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.0;
      ctx.strokeText(layer.text || 'HAPPY', lx, ly);
    }
  } else {
    traceTopperShapePath(ctx, layer.shapeType || 'cloud_base', lx, ly, lw, lh);
    ctx.fillStyle = makePaperFill(ctx, layer.paperId, layer.color, lx, ly, lw, lh, sheenPhase);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = showKnifeLines ? '#EF4444' : highlightNew ? '#F59E0B' : 'rgba(27,26,25,0.22)';
    ctx.lineWidth = showKnifeLines ? 1.3 : highlightNew ? 2.1 : 1.0;
    ctx.stroke();
  }

  if (showGlueDots && layer.glueDots?.length > 0) {
    ctx.shadowBlur = 0;
    const adh = ADHESIVES.find((a) => a.id === layer.adhesive) || ADHESIVES[1];
    layer.glueDots.forEach((gd) => {
      const gx = ox + gd.x * sc + offsetPxX;
      const gy = oy + gd.y * sc + offsetPxY;
      ctx.fillStyle = adh.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  ctx.restore();
}

function drawAcrylicStickAndCake(ctx, opts) {
  const { ox, oy, sc, boardW, boardH, cogX, stickEnabled, stickType, cakeSize, stickDropOffsetPx = 0 } = opts;
  const baseBotY = oy + boardH * 0.78 * sc;
  const stickH = 68 * sc;

  if (stickEnabled) {
    const xs = stickType === 'double' ? [ox + (cogX - 24) * sc, ox + (cogX + 24) * sc] : [ox + cogX * sc];
    xs.forEach((sx) => {
      ctx.save();
      const sw = Math.max(4, 3.6 * sc);
      const sy = baseBotY - 12 * sc + stickDropOffsetPx;
      const g = ctx.createLinearGradient(sx - sw / 2, sy, sx + sw / 2, sy);
      g.addColorStop(0, 'rgba(203,213,225,0.85)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(148,163,184,0.85)');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(100,116,139,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(sx - sw / 2, sy, sw, stickH, sw / 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  const cakeMeta = CAKE_SIZES.find((c) => c.id === cakeSize);
  if (cakeMeta && cakeMeta.widthMm > 0) {
    const cw = cakeMeta.widthMm * sc;
    const ch = 46 * sc;
    const cx = ox + (boardW / 2) * sc;
    const cy = baseBotY + 30 * sc;
    ctx.save();
    ctx.fillStyle = 'rgba(255,248,240,0.94)';
    ctx.strokeStyle = '#D6C7B2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - cw / 2, cy, cw, ch, [14, 14, 4, 4]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(246,198,212,0.55)';
    ctx.beginPath();
    ctx.roundRect(cx - cw / 2, cy, cw, Math.max(8, 10 * sc), [14, 14, 6, 6]);
    ctx.fill();
    ctx.fillStyle = '#78716C';
    ctx.font = '800 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`CAKE ${cakeMeta.label}`, cx, cy + ch * 0.66);
    ctx.restore();
  }
}

// 무오버슈트 초정밀 착지 이징 (칼선·아이템 0.00mm 완벽 일치 보장!)
function easeOutBack(t) {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 4);
}

export default function BlossomTopperAssemblyStudio({
  title = '블라썸 페이퍼아트 토퍼',
  isDark = false,
  onNotify,
  onClose = null
}) {
  const rootRef = useRef(null);
  const canvasBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const videoCanvasRef = useRef(null);
  const photoDecomposeInputRef = useRef(null);
  const multiPartsInputRef = useRef(null);
  const customBgInputRef = useRef(null);
  const customBgImgRef = useRef(null);

  const [rootW, setRootW] = useState(1280);
  const [boxPx, setBoxPx] = useState({ w: 720, h: 560 });

  // 좌/우 슬라이드 패널 폭 조절
  const [leftW, setLeftW] = useState(264);
  const [rightW, setRightW] = useState(288);
  const [layoutPopoverOpen, setLayoutPopoverOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('');
  const resizeDragRef = useRef(null);

  const [rightTab, setRightTab] = useState('bom'); // 'bom' | 'diy' | 'video'

  // 토퍼 보드 & 레이어 상태
  const [docTitle, setDocTitle] = useState(title);
  const [boardW, setBoardW] = useState(175);
  const [boardH, setBoardH] = useState(140);
  const [layers, setLayers] = useState(() => buildDefaultSampleTopper());
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedId, setSelectedId] = useState('smp_04_maintext');

  // ★ 페이퍼 아트 분해 옵션 (색지별 묶음 vs 개별 파츠 | 풀 레이어 적층 vs 흑지 투과)
  const [granularity, setGranularity] = useState('by_color'); // 'by_color' (색지별 깔끔 분해) | 'by_part' (귀·볼·별·눈 개별 파츠)
  const [stackStyle, setStackStyle] = useState('full_stack'); // 'full_stack' | 'inlay'
  const [backerOffsetMm, setBackerOffsetMm] = useState(2.0);
  const [filterNoiseOn, setFilterNoiseOn] = useState(true);
  const [showKnifeLines, setShowKnifeLines] = useState(false);
  const [edgeMagnetOn, setEdgeMagnetOn] = useState(true);

  const [rawSourceImg, setRawSourceImg] = useState(null);
  const [sourcePhotoCanvas, setSourcePhotoCanvas] = useState(null);
  const [sourcePhotoRect, setSourcePhotoRect] = useState(null);
  const [edgeField, setEdgeField] = useState(null);
  const [knifePenPts, setKnifePenPts] = useState([]);
  const [knifeHoverSnap, setKnifeHoverSnap] = useState(null);

  // 막대 · 마감지 · 케이크 · 무게중심
  const [stickEnabled, setStickEnabled] = useState(true);
  const [stickType, setStickType] = useState('single');
  const [backCoverEnabled, setBackCoverEnabled] = useState(true);
  const [cakeSize, setCakeSize] = useState('size1');
  const [studioBackdropId, setStudioBackdropId] = useState('warm_atelier');
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [showCogGuide, setShowCogGuide] = useState(true);

  // 캔버스 모드 & 편집 도구 & 줌/팬
  const [canvasMode, setCanvasMode] = useState('edit'); // 'edit' | 'preview' | 'explode'
  const [editTool, setEditTool] = useState('move'); // 'move' | 'knife_pen' | 'magic_slice' | 'glue' | 'hand'
  const [explodePct, setExplodePct] = useState(68);
  const [viewZoom, setViewZoom] = useState(1.0);
  const [viewPan, setViewPan] = useState({ x: 0, y: 0 });
  const dragObjRef = useRef(null);
  const panDragRef = useRef(null);
  const penTraceDownRef = useRef(false);

  // 오리지널 HSL 스펙트럼 톤 바
  const [hueVal, setHueVal] = useState(345);
  const [lightVal, setLightVal] = useState(72);

  // 이미지 캐시
  const imgCacheRef = useRef({});
  const [, setImgTick] = useState(0);

  // 물량·원가 상태
  const [studentCount, setStudentCount] = useState(1);
  const [stickCost, setStickCost] = useState(180);
  const [oppCost, setOppCost] = useState(150);
  const [copiedBom, setCopiedBom] = useState(false);

  // DIY 설명서 상태
  const [studioName, setStudioName] = useState('블라썸토퍼 아틀리에');
  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');

  // ★ 단일 Ref 기반 연속 시뮬레이션 타임라인 (팝인·더블스킵 0%!)
  const [ptPlaying, setPtPlaying] = useState(false);
  const [ptSpeed, setPtSpeed] = useState(1);
  const [ptLoopAll, setPtLoopAll] = useState(true);
  const [ptLoopSingle, setPtLoopSingle] = useState(false);
  const [simTimeSec, setSimTimeSec] = useState(0);
  const simTimeRef = useRef(0);
  const [exportAspect, setExportAspect] = useState('9:16');
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);
  const isDesktop = rootW >= 960;
  const visibleLayers = useMemo(() => layers.filter((l) => !l.hidden), [layers]);
  const selectedLayer = useMemo(() => layers.find((l) => l.id === selectedId) || null, [layers, selectedId]);

  // 전체 조립 시퀀스 스텝 (0: 완성품 -> 1..N: 흑지 베이스부터 각 색지 파츠 순차 착지 -> 끝: 아크릴 막대)
  const assemblySteps = useMemo(() => {
    const arr = [{ kind: 'hero', label: '완성품 프리뷰', badge: 'FINAL', tip: '모든 색지 파츠가 적층된 페이퍼 아트 완성 구도를 확인합니다.' }];
    visibleLayers.forEach((ly, i) => {
      const adh = ADHESIVES.find((a) => a.id === ly.adhesive) || ADHESIVES[0];
      arr.push({
        kind: 'layer',
        layerIndex: i,
        layer: ly,
        label: `L${String(i + 1).padStart(2, '0')} · ${ly.name}`,
        badge: adh.badge,
        tip: ly.tip || `${ly.name} 색지 파츠를 위치에 맞춰 부착합니다.`
      });
    });
    if (stickEnabled || backCoverEnabled) {
      arr.push({
        kind: 'finish',
        label: backCoverEnabled ? '아크릴 막대 · 뒷면 마감지' : '아크릴 막대 부착',
        badge: '✨ 최종 완성',
        tip: '무게중심 수직선에 맞춰 아크릴 막대를 글루건으로 고정하고 뒷면 마감지로 마무리합니다.'
      });
    }
    return arr;
  }, [visibleLayers, stickEnabled, backCoverEnabled]);

  // 연속 타임라인 계산 (각 스텝 1.15초 균일 드롭 + 0.25초 정착)
  const simTimeline = useMemo(() => {
    const items = [];
    let cursor = 0;
    assemblySteps.forEach((st, idx) => {
      const dur = st.kind === 'hero' ? 1.35 : 0.92;
      const pause = 0.24;
      items.push({ idx, st, startSec: cursor, drawEndSec: cursor + dur, endSec: cursor + dur + pause });
      cursor += dur + pause;
    });
    return { items, totalSec: Math.max(0.1, cursor) };
  }, [assemblySteps]);

  const activeSimInfo = useMemo(() => {
    const items = simTimeline.items;
    if (!items.length) return { idx: 0, prog: 1, st: null };
    const t = Math.max(0, Math.min(simTimeline.totalSec, simTimeSec));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (t < it.endSec || i === items.length - 1) {
        const p = (t - it.startSec) / Math.max(0.05, it.drawEndSec - it.startSec);
        return { idx: i, prog: Math.max(0, Math.min(1, p)), st: it.st };
      }
    }
    return { idx: items.length - 1, prog: 1, st: items[items.length - 1].st };
  }, [simTimeline, simTimeSec]);

  const setSimTimeClamped = useCallback((nextT) => {
    const c = Math.max(0, Math.min(simTimeline.totalSec, nextT));
    simTimeRef.current = c;
    setSimTimeSec(c);
  }, [simTimeline.totalSec]);

  useEffect(() => {
    if (!customBgUrl) { customBgImgRef.current = null; setImgTick((t) => t + 1); return; }
    const im = new Image();
    im.onload = () => { customBgImgRef.current = im; setImgTick((t) => t + 1); };
    im.src = customBgUrl;
  }, [customBgUrl]);

  useEffect(() => {
    layers.forEach((ly) => {
      if (ly.kind === 'image' && ly.dataUrl && !imgCacheRef.current[ly.dataUrl]) {
        const im = new Image();
        im.onload = () => setImgTick((t) => t + 1);
        im.src = ly.dataUrl;
        imgCacheRef.current[ly.dataUrl] = im;
      }
    });
  }, [layers]);

  const cogX = useMemo(() => {
    if (!visibleLayers.length) return boardW / 2;
    let sumWX = 0, sumW = 0;
    visibleLayers.forEach((ly) => {
      const cx = ly.kind === 'text' ? ly.x : ly.x + (ly.w || 40) / 2;
      const area = Math.max(100, (ly.w || 40) * (ly.h || 30));
      sumWX += cx * area;
      sumW += area;
    });
    return sumW > 0 ? Number((sumWX / sumW).toFixed(1)) : boardW / 2;
  }, [visibleLayers, boardW]);

  useEffect(() => {
    const rEl = rootRef.current;
    if (!rEl || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w > 0) setRootW(Math.round(w));
    });
    ro.observe(rEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cEl = canvasBoxRef.current;
    if (!cEl || typeof ResizeObserver === 'undefined') return undefined;
    const upd = () => setBoxPx({ w: Math.max(220, Math.floor(cEl.clientWidth)), h: Math.max(200, Math.floor(cEl.clientHeight)) });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(cEl);
    return () => ro.disconnect();
  }, [leftW, rightW, isDesktop]);

  useEffect(() => {
    const onMove = (e) => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.sx;
      if (rz.side === 'left') setLeftW(Math.max(44, Math.min(430, rz.sw + dx)));
      else setRightW(Math.max(44, Math.min(460, rz.sw - dx)));
    };
    const onUp = () => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      resizeDragRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') setLeftW((w) => (w <= 96 ? 44 : Math.max(180, w)));
      else setRightW((w) => (w <= 108 ? 44 : Math.max(224, w)));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // ★ 치수 정밀 동기화: 가로/세로 mm 변경 시 모든 레이어와 칼선 좌표를 0.00mm 오차 없이 정비례 스케일링!
  const handleResizeBoard = useCallback((nextW, nextH) => {
    const nw = Number(Math.max(40, Math.min(400, Number(nextW) || boardW)).toFixed(1));
    const nh = Number(Math.max(40, Math.min(400, Number(nextH) || boardH)).toFixed(1));
    const sx = nw / Math.max(1, boardW);
    const sy = nh / Math.max(1, boardH);
    setBoardW(nw);
    setBoardH(nh);
    if (Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4) {
      const scalePolys = (arr) => (arr || []).map((poly) => poly.map((p) => ({ x: Number((p.x * sx).toFixed(2)), y: Number((p.y * sy).toFixed(2)) })));
      setLayers((prev) => prev.map((ly) => ({
        ...ly,
        x: Number(((ly.x || 0) * sx).toFixed(2)),
        y: Number(((ly.y || 0) * sy).toFixed(2)),
        w: Number(((ly.w || 40) * sx).toFixed(2)),
        h: Number(((ly.h || 30) * sy).toFixed(2)),
        dxMm: Number(((ly.dxMm || 0) * sx).toFixed(2)),
        dyMm: Number(((ly.dyMm || 0) * sy).toFixed(2)),
        fontSize: ly.fontSize ? Number((ly.fontSize * Math.min(sx, sy)).toFixed(1)) : ly.fontSize,
        vectorPolys: ly.vectorPolys ? scalePolys(ly.vectorPolys) : ly.vectorPolys,
        knifePolys: ly.knifePolys ? scalePolys(ly.knifePolys) : ly.knifePolys,
        glueDots: (ly.glueDots || []).map((g) => ({ x: Number((g.x * sx).toFixed(2)), y: Number((g.y * sy).toFixed(2)) }))
      })));
    }
  }, [boardW, boardH]);

  const commitLayers = useCallback((next) => {
    setHistory((h) => [layers, ...h.slice(0, 34)]);
    setFuture([]);
    setLayers(next);
  }, [layers]);

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    const [prev, ...rest] = history;
    setFuture((f) => [layers, ...f.slice(0, 34)]);
    setHistory(rest);
    setLayers(prev);
  }, [history, layers]);

  const handleRedo = useCallback(() => {
    if (!future.length) return;
    const [nxt, ...rest] = future;
    setHistory((h) => [layers, ...h.slice(0, 34)]);
    setFuture(rest);
    setLayers(nxt);
  }, [future, layers]);

  // ★ 페이퍼 아트 재분해 실행기 (원본 업로드 시 & 옵션 변경 시 즉시 재분해!)
  const runPaperArtDecompose = useCallback((imgEl, optsOverride = {}, nameOverride = '') => {
    if (!imgEl) return;
    const gMode = optsOverride.granularity ?? granularity;
    const sMode = optsOverride.stackStyle ?? stackStyle;
    const bOff = optsOverride.backerOffsetMm ?? backerOffsetMm;
    const fNoise = optsOverride.filterNoise ?? filterNoiseOn;

    const res = decomposeToPaperArt(imgEl, {
      boardW,
      boardH,
      backerOffsetMm: bOff,
      granularity: gMode,
      stackStyle: sMode,
      filterNoise: fNoise
    });
    if (!res.layers.length) return notify('색지 파츠를 추출할 수 없습니다. 선명한 이미지를 사용해 주세요.');
    if (nameOverride) setDocTitle(nameOverride);
    setSourcePhotoCanvas(res.refCanvas);
    setSourcePhotoRect(res.rect);
    setEdgeField(buildEdgeMagnetField(res.refCanvas, 440));
    commitLayers(res.layers);
    setSelectedId(res.layers[0]?.id || '');
    setSimTimeClamped(0);
    notify(`✂️ 진짜 페이퍼 아트 분해 완료! 총 ${res.layers.length}개 색지 파츠(귀·볼·별·표정·하이라이트)로 분리되었습니다.`);
  }, [granularity, stackStyle, backerOffsetMm, filterNoiseOn, boardW, boardH, commitLayers, setSimTimeClamped, notify]);

  const handleTrackAPhotoUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setRawSourceImg(im);
        runPaperArtDecompose(im, {}, file.name.replace(/\.[^.]+$/, ''));
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // ★ 개별 조각 쪼개기 (한 색지 레이어 안의 좌/우 귀, 좌/우 볼, 앞/뒤 캐릭터를 독립 레이어로 분리!)
  const handleSplitLayerPieces = (targetId) => {
    const idx = layers.findIndex((l) => l.id === targetId);
    if (idx < 0) return;
    const ly = layers[idx];
    const polys = ly.vectorPolys || [];
    const pieces = splitPolysIntoPhysicalPieces(polys);
    if (pieces.length <= 1) return notify('이 레이어는 이미 단일 파츠(1조각)입니다.');

    const splitItems = pieces.map((grpPolys, pi) => {
      const b = polyBoundsMm(grpPolys);
      const rx = (b.x + b.w / 2) / Math.max(1, boardW);
      const ry = (b.y + b.h / 2) / Math.max(1, boardH);
      return {
        ...ly,
        id: `${ly.id}_p${pi}_${Date.now().toString(36).slice(-3)}`,
        name: `${ly.name.replace(/\s*\([^)]*\)$/, '')} · ${positionLabelKo(rx, ry)} #${pi + 1}`,
        vectorPolys: grpPolys,
        knifePolys: grpPolys,
        ...b,
        glueDots: []
      };
    });
    const next = [...layers.slice(0, idx), ...splitItems, ...layers.slice(idx + 1)];
    commitLayers(next);
    setSelectedId(splitItems[0].id);
    notify(`✂️ [${ly.name}]을(를) ${splitItems.length}개 개별 색지 파츠로 쪼갰습니다! 불필요한 조각은 휴지통으로 지울 수 있습니다.`);
  };

  // ★ 1클릭 반짝이·호일 포인트 자동 배정 (작은 포인트 파츠를 색상별 개별 글리터·미러호일 색지로 업그레이드!)
  const handleAutoAssignGlitterPoints = () => {
    let changed = 0;
    const totalArea = boardW * boardH;
    const next = layers.map((ly) => {
      if (ly.isBacker || ly.hidden) return ly;
      const area = (ly.w || 30) * (ly.h || 20);
      const isHighlightPart = ly.kind === 'text' || area < totalArea * 0.14;
      if (!isHighlightPart) return ly;
      const sugId = suggestGlitterPaperForColor(ly.color);
      const pm = PAPER_FINISHES.find((p) => p.id === sugId);
      if (!pm || ly.paperId === sugId) return ly;
      changed++;
      return { ...ly, paperId: sugId, color: pm.hex, adhesive: ly.adhesive === 'none' ? 'foam_15' : ly.adhesive };
    });
    if (changed === 0) return notify('포인트로 지정할 작은 파츠가 없거나 이미 글리터 색지가 적용되어 있습니다.');
    commitLayers(next);
    notify(`✨ ${changed}개 포인트 파츠에 색상별 개별 반짝이(글리터) 색지를 자동 매핑했습니다!`);
  };

  // ★ 같은 색지끼리 묶기 (실루엣 컷팅용으로 동일 색상 레이어 통합!)
  const handleGroupSamePaperColors = () => {
    const merged = [];
    const keyMap = new Map();
    layers.forEach((ly) => {
      if (ly.kind !== 'paper_vector' || ly.isBacker) {
        merged.push(ly);
        return;
      }
      const key = `${ly.paperId}_${(ly.color || '').toUpperCase()}_${ly.adhesive}`;
      if (!keyMap.has(key)) {
        const clone = { ...ly, vectorPolys: [...(ly.vectorPolys || [])], knifePolys: [...(ly.knifePolys || [])] };
        keyMap.set(key, clone);
        merged.push(clone);
      } else {
        const target = keyMap.get(key);
        target.vectorPolys = [...target.vectorPolys, ...(ly.vectorPolys || [])];
        target.knifePolys = target.vectorPolys;
        const b = polyBoundsMm(target.vectorPolys);
        target.x = b.x; target.y = b.y; target.w = b.w; target.h = b.h;
      }
    });
    if (merged.length === layers.length) return notify('합칠 수 있는 동일 색지 레이어가 없습니다.');
    commitLayers(merged);
    notify(`✨ 같은 색지 레이어를 ${layers.length}층 → ${merged.length}층으로 깔끔하게 묶었습니다!`);
  };

  // ★ 칼선 펜 확정 -> 순수 벡터 색지 파츠 생성!
  const handleFinalizeKnifePen = useCallback((action = 'slice') => {
    if (knifePenPts.length < 3) return notify('칼선 점을 3개 이상 찍어 닫힌 모양을 만드세요.');
    const smoothPoly = chaikinClosedCornerSafe(rdpClosed(knifePenPts, 0.45), 2, 106);

    if (action === 'backer') {
      const backerLayer = {
        id: `tp_base_${Date.now().toString(36)}`,
        name: '직접 딴 흑지 베이스 (정밀 칼선)',
        kind: 'paper_vector',
        isBacker: true,
        paperId: 'black_350',
        color: '#1B1A19',
        adhesive: 'none',
        tip: '직접 딴 정밀 칼선으로 350g 흑지 베이스를 컷팅합니다.',
        vectorPolys: [smoothPoly],
        knifePolys: [smoothPoly],
        ...polyBoundsMm([smoothPoly]),
        glueDots: [],
        hidden: false
      };
      commitLayers([backerLayer, ...layers.filter((l) => !l.isBacker)]);
      setSelectedId(backerLayer.id);
      setKnifePenPts([]);
      notify('✂️ 직접 그린 정밀 칼선으로 350g 흑지 베이스를 교체했습니다!');
      return;
    }

    // 선택 영역 내부 평균 색을 원본에서 샘플링해 순수 색지 파츠로 생성!
    let sampleHex = hslToHex(hueVal, 74, lightVal);
    let samplePaper = 'mermaid_210';
    if (sourcePhotoCanvas && sourcePhotoRect) {
      const b = polyBoundsMm([smoothPoly]);
      const cx = Math.max(0, Math.min(sourcePhotoCanvas.width - 1, Math.round(((b.x + b.w / 2 - sourcePhotoRect.x) / Math.max(1, sourcePhotoRect.w)) * sourcePhotoCanvas.width)));
      const cy = Math.max(0, Math.min(sourcePhotoCanvas.height - 1, Math.round(((b.y + b.h / 2 - sourcePhotoRect.y) / Math.max(1, sourcePhotoRect.h)) * sourcePhotoCanvas.height)));
      const px = sourcePhotoCanvas.getContext('2d', { willReadFrequently: true }).getImageData(cx, cy, 1, 1).data;
      if (px[3] > 60) {
        sampleHex = rgbToHex(px[0], px[1], px[2]);
        samplePaper = describePaperColorKo(px[0], px[1], px[2]).paperId;
      }
    }

    const newId = `tp_kcut_${Date.now().toString(36)}`;
    const newLayer = {
      id: newId,
      name: `직접 딴 색지 파츠 ${layers.length + 1}`,
      kind: 'paper_vector',
      paperId: samplePaper,
      color: sampleHex,
      adhesive: 'foam_15',
      tip: '칼선 펜으로 직접 딴 순수 색지 파츠를 폼테이프로 입체 부착합니다.',
      vectorPolys: [smoothPoly],
      knifePolys: [smoothPoly],
      ...polyBoundsMm([smoothPoly]),
      glueDots: [],
      hidden: false
    };
    commitLayers([...layers, newLayer]);
    setSelectedId(newId);
    setKnifePenPts([]);
    notify('✂️ 정밀 칼선 펜 경로가 순수 벡터 색지 파츠로 추가되었습니다!');
  }, [knifePenPts, layers, hueVal, lightVal, sourcePhotoCanvas, sourcePhotoRect, commitLayers, notify]);

  // ★ 원클릭 색지 파츠 추출 (클릭한 구역 1개만 순수 벡터 색지 파츠로!)
  const handleMagicSliceAt = useCallback((ptMm) => {
    if (!sourcePhotoCanvas || !sourcePhotoRect) {
      return notify('먼저 상단 [페이퍼아트 분해]로 도안을 올려주세요.');
    }
    const w = sourcePhotoCanvas.width;
    const h = sourcePhotoCanvas.height;
    const gx = Math.round(((ptMm.x - sourcePhotoRect.x) / Math.max(1, sourcePhotoRect.w)) * w);
    const gy = Math.round(((ptMm.y - sourcePhotoRect.y) / Math.max(1, sourcePhotoRect.h)) * h);
    if (gx < 0 || gx >= w || gy < 0 || gy >= h) return notify('도안 안쪽의 추출할 색지 부위를 클릭하세요.');

    const d = sourcePhotoCanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const sIdx = gy * w + gx;
    if (d[sIdx * 4 + 3] < 40) return notify('투명 배경이 아닌 파츠 안쪽을 클릭하세요.');

    const sr = d[sIdx * 4], sg = d[sIdx * 4 + 1], sb = d[sIdx * 4 + 2];
    const selMask = new Uint8Array(w * h);
    const q = new Int32Array(w * h);
    let head = 0, tail = 0;
    selMask[sIdx] = 1;
    q[tail++] = sIdx;
    while (head < tail) {
      const p = q[head++];
      const x = p % w, y = (p - x) / w;
      const nbs = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni >= 0 && !selMask[ni] && d[ni * 4 + 3] > 50) {
          const o = ni * 4;
          if (Math.hypot(d[o] - sr, d[o + 1] - sg, d[o + 2] - sb) <= 38) {
            selMask[ni] = 1; q[tail++] = ni;
          }
        }
      }
    }
    if (tail < 12) return notify('영역이 너무 작습니다. 다른 부위를 클릭하거나 [칼선 펜]을 사용하세요.');

    const mmPolys = maskToMmPolys(selMask, w, h, 0, w, h, sourcePhotoRect.x, sourcePhotoRect.y, sourcePhotoRect.w, sourcePhotoRect.h, 0.34);
    if (!mmPolys.length) return;

    const meta = describePaperColorKo(sr, sg, sb);
    const hex = rgbToHex(sr, sg, sb);
    const newId = `tp_magic_${Date.now().toString(36)}`;
    commitLayers([
      ...layers,
      {
        id: newId,
        name: `${meta.name} (원클릭 파츠)`,
        kind: 'paper_vector',
        paperId: meta.paperId,
        color: hex,
        adhesive: 'foam_15',
        tip: '원클릭으로 추출한 독립 색지 파츠를 폼테이프로 입체 부착합니다.',
        vectorPolys: mmPolys,
        knifePolys: mmPolys,
        ...polyBoundsMm(mmPolys),
        glueDots: [],
        hidden: false
      }
    ]);
    setSelectedId(newId);
    notify(`✨ 클릭한 구역(${meta.name})을 순수 벡터 색지 파츠로 추출했습니다!`);
  }, [sourcePhotoCanvas, sourcePhotoRect, layers, commitLayers, notify]);

  // 트랙 B: 파츠 PNG/SVG 여러 장 일괄 업로드
  const handleTrackBMultiUpload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const added = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const dataUrl = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(f);
      });
      const im = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = dataUrl;
      });
      if (!im) continue;
      const iw = im.naturalWidth || 100;
      const ih = im.naturalHeight || 100;
      const kSc = Math.min((boardW * 0.80) / Math.max(1, iw), (boardH * 0.76) / Math.max(1, ih));
      const fitW = iw * kSc;
      const fh = ih * kSc;
      added.push({
        id: `tp_part_${Date.now().toString(36)}_${i}`,
        name: f.name.replace(/\.[^.]+$/, ''),
        kind: 'image',
        paperId: i === 0 ? 'mermaid_210' : i === files.length - 1 ? 'foil_gold' : 'snow_white',
        color: '#FFFFFF',
        adhesive: i === 0 ? 'double_tape' : 'foam_15',
        tip: `${f.name.replace(/\.[^.]+$/, '')} 파츠를 위치에 맞춰 부착합니다.`,
        dataUrl,
        x: Number(((boardW - fitW) / 2).toFixed(1)),
        y: Number(((boardH - fh) / 2 - 4).toFixed(1)),
        w: Number(fitW.toFixed(1)),
        h: Number(fh.toFixed(1)),
        glueDots: [],
        hidden: false
      });
    }
    if (added.length) {
      commitLayers([...layers, ...added]);
      setSelectedId(added[added.length - 1].id);
      notify(`파츠 ${added.length}장이 타임라인에 추가되었습니다!`);
    }
  };

  // 현재 모든 파츠 외곽을 감싸는 Exact EDT 흑지 베이스 재생성
  const handleAutoGenerateBacker = () => {
    const nonBackers = layers.filter((l) => !l.isBacker && !l.hidden);
    if (!nonBackers.length) return notify('뒷대를 생성할 파츠가 없습니다.');
    const scale = 3.0;
    const comp = document.createElement('canvas');
    comp.width = Math.round(boardW * scale);
    comp.height = Math.round(boardH * scale);
    const cctx = comp.getContext('2d');
    nonBackers.forEach((ly) => {
      drawSingleTopperLayer(cctx, ly, { ox: 0, oy: 0, sc: scale, imgCache: imgCacheRef.current, elevationMm: 0 });
    });

    const w0 = comp.width, h0 = comp.height;
    const padPx = Math.max(6, Math.ceil((Math.max(0, backerOffsetMm) + 2) * scale));
    const pw = w0 + padPx * 2, ph = h0 + padPx * 2;
    const d = cctx.getImageData(0, 0, w0, h0).data;
    const mask = new Uint8Array(pw * ph);
    for (let y = 0; y < h0; y++) {
      for (let x = 0; x < w0; x++) {
        if (d[(y * w0 + x) * 4 + 3] > 30) mask[(y + padPx) * pw + (x + padPx)] = 1;
      }
    }
    const dil = backerOffsetMm > 0.2 ? exactDilateMaskEDT(mask, pw, ph, backerOffsetMm * scale) : mask;
    const polys = maskToMmPolys(dil, pw, ph, padPx, w0, h0, 0, 0, boardW, boardH, 0.4);
    if (!polys.length) return notify('외곽 칼선을 추출할 수 없습니다.');

    const backerLayer = {
      id: `tp_base_${Date.now().toString(36)}`,
      name: `흑지 베이스 뒷대 (${backerOffsetMm > 0 ? `+${backerOffsetMm}mm` : '라인 딱맞춤'})`,
      kind: 'paper_vector',
      isBacker: true,
      paperId: 'black_350',
      color: '#1B1A19',
      adhesive: 'none',
      tip: '350g 흑지 정밀 칼선 뒷대를 바닥에 먼저 놓고 기준을 잡습니다.',
      vectorPolys: polys,
      knifePolys: polys,
      ...polyBoundsMm(polys),
      glueDots: [],
      hidden: false
    };
    commitLayers([backerLayer, ...layers.filter((l) => !l.isBacker)]);
    setSelectedId(backerLayer.id);
    notify(`✂️ 정밀 벡터 흑지 베이스(${backerOffsetMm === 0 ? '라인 딱맞춤' : `+${backerOffsetMm}mm`})가 재생성되었습니다!`);
  };

  // ★ 실루엣 스튜디오 1:1 색지별 분리 칼선 SVG 내보내기!
  const handleExportKnifeSvg = (separatedByColor = false) => {
    const validLayers = visibleLayers.filter((ly) => (ly.knifePolys || ly.vectorPolys || []).length > 0);
    if (!validLayers.length) return notify('내보낼 벡터 칼선 레이어가 없습니다.');

    if (!separatedByColor) {
      const groups = validLayers.map((ly, idx) => {
        const polys = ly.knifePolys || ly.vectorPolys || [];
        const dx = ly.dxMm || 0, dy = ly.dyMm || 0;
        const dStr = polys.map((poly) => `M ${poly.map((p) => `${(p.x + dx).toFixed(2)},${(p.y + dy).toFixed(2)}`).join(' L ')} Z`).join(' ');
        return `  <g id="L${String(idx + 1).padStart(2, '0')}_${ly.paperId}" data-color="${ly.color}">\n    <path d="${dStr}" fill="none" stroke="${ly.isBacker ? '#000000' : ly.color === '#FFFFFF' ? '#0F766E' : ly.color}" stroke-width="0.25" />\n  </g>`;
      });
      const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${boardW}mm" height="${boardH}mm" viewBox="0 0 ${boardW} ${boardH}">\n${groups.join('\n')}\n</svg>`;
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${docTitle.replace(/\s+/g, '_')}_페이퍼아트_칼선_1to1.svg`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2500);
      notify('✂️ 1:1 겹침 칼선 SVG가 저장되었습니다!');
      return;
    }

    // 색지별 커팅 시트 자동 배치 (각 색지별로 나란히 펼쳐서 실루엣 매트에 바로 컷팅!)
    const cols = Math.min(3, validLayers.length);
    const rows = Math.ceil(validLayers.length / cols);
    const cellW = boardW + 14;
    const cellH = boardH + 22;
    const totalW = cols * cellW + 10;
    const totalH = rows * cellH + 10;

    const cellsXml = validLayers.map((ly, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const ox = 8 + col * cellW;
      const oy = 16 + row * cellH;
      const dx = ly.dxMm || 0, dy = ly.dyMm || 0;
      const polys = ly.knifePolys || ly.vectorPolys || [];
      const dStr = polys.map((poly) => `M ${poly.map((p) => `${(ox + p.x + dx).toFixed(2)},${(oy + p.y + dy).toFixed(2)}`).join(' L ')} Z`).join(' ');
      return `  <g id="SHEET_${String(idx + 1).padStart(2, '0')}">\n    <text x="${ox}" y="${oy - 4}" font-size="5" font-family="sans-serif" fill="#334155">L${String(idx + 1).padStart(2, '0')} ${ly.name} (${ly.color})</text>\n    <path d="${dStr}" fill="${ly.color}" fill-opacity="0.18" stroke="#FF0000" stroke-width="0.25" />\n  </g>`;
    });
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${totalH}mm" viewBox="0 0 ${totalW} ${totalH}">\n${cellsXml.join('\n')}\n</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docTitle.replace(/\s+/g, '_')}_색지별_분리커팅시트.svg`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    notify('✂️ 색지별 분리 커팅 시트 SVG가 저장되었습니다! 실루엣 스튜디오에서 바로 컷팅하세요.');
  };

  // 단축키
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); handleRedo(); return; }
      if (k === 'enter' && knifePenPts.length >= 3) { e.preventDefault(); handleFinalizeKnifePen('slice'); return; }
      if (k === 'escape' && knifePenPts.length > 0) { setKnifePenPts([]); return; }
      if (k === ' ' && canvasMode === 'preview') {
        e.preventDefault();
        if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0);
        setPtPlaying((v) => !v);
        return;
      }
      if (k === 'tab' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const both = leftW <= 56 && rightW <= 56;
        setLeftW(both ? 264 : 44);
        setRightW(both ? 288 : 44);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, knifePenPts, handleFinalizeKnifePen, canvasMode, ptPlaying, simTimeline.totalSec, setSimTimeClamped, leftW, rightW]);

  // 물량·원가 자동 계산 (실제 색지 색상별로 정확히 집계!)
  const bomStats = useMemo(() => {
    const byColorSheet = {};
    let adhesiveCost = 0;
    visibleLayers.forEach((ly) => {
      const pm = PAPER_FINISHES.find((p) => p.id === ly.paperId) || PAPER_FINISHES[2];
      const key = `${pm.id}_${(ly.color || pm.hex).toUpperCase()}`;
      if (!byColorSheet[key]) {
        byColorSheet[key] = { key, label: `${pm.label}`, hex: ly.color || pm.hex, sheetCost: pm.sheetCost, perA4: pm.perA4, count: 0 };
      }
      byColorSheet[key].count += 1;
      const ad = ADHESIVES.find((a) => a.id === ly.adhesive);
      if (ad) adhesiveCost += ad.costPerLayer;
    });
    if (backCoverEnabled) {
      const bm = PAPER_FINISHES[0];
      const key = `${bm.id}_#1B1A19`;
      if (!byColorSheet[key]) byColorSheet[key] = { key, label: bm.label, hex: '#1B1A19', sheetCost: bm.sheetCost, perA4: bm.perA4, count: 0 };
      byColorSheet[key].count += 1;
    }

    let paperUnitCost = 0;
    const paperRows = Object.values(byColorSheet).map((row) => {
      const unitC = Math.round((row.sheetCost / Math.max(1, row.perA4)) * row.count);
      paperUnitCost += unitC;
      const totalSheets = Math.ceil((row.count * studentCount) / Math.max(1, row.perA4));
      return { ...row, unitCost: unitC, totalSheets };
    });

    const stickUnit = stickEnabled ? (stickType === 'double' ? stickCost * 2 : stickCost) : 0;
    const unitTotal = paperUnitCost + adhesiveCost + stickUnit + oppCost;
    const batchTotal = unitTotal * Math.max(1, studentCount);
    const suggestedSale = Math.ceil((unitTotal * 3.8 + 5000) / 1000) * 1000;
    return { paperRows, paperUnitCost, adhesiveCost, stickUnit, unitTotal, batchTotal, suggestedSale };
  }, [visibleLayers, backCoverEnabled, studentCount, stickEnabled, stickType, stickCost, oppCost]);

  // 동적 풀블리드 뷰포트
  const viewport = useMemo(() => {
    const W = boxPx.w;
    const H = boxPx.h;
    const extraBottomMm = cakeSize !== 'none' ? 76 : stickEnabled ? 46 : 10;
    const pad = 20;
    const fitSc = Math.min((W - pad * 2) / Math.max(40, boardW), (H - pad * 2) / Math.max(40, boardH + extraBottomMm));
    const sc = fitSc * viewZoom;
    const ox = (W - boardW * sc) / 2 + viewPan.x;
    const oy = (H - (boardH + extraBottomMm * 0.65) * sc) / 2 + viewPan.y;
    return { W, H, sc, ox, oy };
  }, [boxPx, boardW, boardH, cakeSize, stickEnabled, viewZoom, viewPan]);

  const clientToMm = useCallback((e) => {
    const c = canvasRef.current;
    if (!c) return { x: boardW / 2, y: boardH / 2 };
    const r = c.getBoundingClientRect();
    return {
      x: (e.clientX - r.left - viewport.ox) / Math.max(0.05, viewport.sc),
      y: (e.clientY - r.top - viewport.oy) / Math.max(0.05, viewport.sc)
    };
  }, [viewport, boardW, boardH]);

  // 통합 캔버스 렌더러
  const renderScene = useCallback((targetCanvas, overrideOpts = null) => {
    if (!targetCanvas) return;
    const isOff = Boolean(overrideOpts?.offscreen);
    const W = isOff ? overrideOpts.w : viewport.W;
    const H = isOff ? overrideOpts.h : viewport.H;
    const dpr = isOff ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const mode = overrideOpts?.mode || canvasMode;
    const stepIdx = overrideOpts?.stepIdx ?? activeSimInfo.idx;
    const stepProg = overrideOpts?.stepProg ?? activeSimInfo.prog;

    const bdMeta = TOPPER_BACKDROPS.find((b) => b.id === studioBackdropId) || TOPPER_BACKDROPS[0];
    if (!isOff && customBgImgRef.current && customBgImgRef.current.complete && customBgImgRef.current.naturalWidth > 0) {
      const bi = customBgImgRef.current;
      const bSc = Math.max(W / bi.naturalWidth, H / bi.naturalHeight);
      const bw = bi.naturalWidth * bSc, bh = bi.naturalHeight * bSc;
      ctx.drawImage(bi, (W - bw) / 2, (H - bh) / 2, bw, bh);
    } else {
      const bgG = ctx.createLinearGradient(0, 0, W, H);
      if (isOff) {
        bgG.addColorStop(0, '#FFFFFF'); bgG.addColorStop(1, '#FAF8F4');
      } else if (isDark || bdMeta.dark) {
        bgG.addColorStop(0, bdMeta.dark ? bdMeta.c1 : '#14171F'); bgG.addColorStop(1, bdMeta.dark ? bdMeta.c2 : '#1B202B');
      } else {
        bgG.addColorStop(0, bdMeta.c1); bgG.addColorStop(1, bdMeta.c2);
      }
      ctx.fillStyle = bgG;
      ctx.fillRect(0, 0, W, H);
    }

    const extraB = (overrideOpts?.hideCake ? 16 : (cakeSize !== 'none' ? 76 : stickEnabled ? 46 : 10));
    const sc = isOff ? Math.min((W - 48) / Math.max(40, boardW), (H - 48) / Math.max(40, boardH + extraB)) : viewport.sc;
    const ox = isOff ? (W - boardW * sc) / 2 : viewport.ox;
    const oy = isOff ? (H - (boardH + extraB * 0.55) * sc) / 2 : viewport.oy;

    if (mode === 'edit' && !isOff) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.74)';
      ctx.strokeStyle = 'rgba(15,118,110,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(ox, oy, boardW * sc, boardH * sc, 10); ctx.fill(); ctx.stroke();

      if (showCogGuide) {
        const cx = ox + cogX * sc;
        ctx.strokeStyle = 'rgba(217,119,6,0.45)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(cx, oy - 8); ctx.lineTo(cx, oy + boardH * sc + 24); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#B45309';
        ctx.font = '800 9.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`무게중심 ${cogX}mm`, cx, oy - 12);
      }
      ctx.restore();
    }

    if (mode === 'explode') {
      const spread = explodePct / 100;
      const count = visibleLayers.length;
      const stepY = Math.min(26, 210 / Math.max(4, count));
      const stepX = Math.min(14, 110 / Math.max(4, count));
      let accLift = 0;

      visibleLayers.forEach((ly, i) => {
        const adh = ADHESIVES.find((a) => a.id === ly.adhesive) || ADHESIVES[0];
        accLift += 0.9 + adh.liftMm * 0.3;
        const dx = (i - (count - 1) / 2) * stepX * spread;
        const dy = -((i - (count - 1) / 2) * stepY * spread);

        drawSingleTopperLayer(ctx, ly, {
          ox, oy, sc,
          imgCache: imgCacheRef.current,
          offsetPxX: dx, offsetPxY: dy,
          elevationMm: accLift * 0.6,
          highlightNew: ly.id === selectedId,
          showGlueDots: true,
          showKnifeLines,
          sheenPhase: 0.45
        });

        const bx = ox + (boardW + 4) * sc + dx;
        const by = oy + (boardH * 0.5) * sc + dy;
        ctx.save();
        ctx.fillStyle = ly.id === selectedId ? '#0F766E' : '#1E293B';
        ctx.beginPath(); ctx.roundRect(bx - 4, by - 10, 132, 20, 5); ctx.fill();
        ctx.fillStyle = ly.color || '#FFF';
        ctx.fillRect(bx, by - 6, 8, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 9.5px Pretendard, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(`L${String(i + 1).padStart(2, '0')} ${ly.name.slice(0, 11)}`, bx + 12, by);
        ctx.restore();
      });
      ctx.restore();
      return;
    }

    const curStep = assemblySteps[Math.min(stepIdx, Math.max(0, assemblySteps.length - 1))] || assemblySteps[0];
    const showAllHero = mode === 'edit' || curStep?.kind === 'hero' || curStep?.kind === 'finish';
    const showStickNow = mode === 'edit' || curStep?.kind === 'hero' || curStep?.kind === 'finish';

    if (showStickNow && !overrideOpts?.hideStick) {
      const stickDropPx = curStep?.kind === 'finish' && stepProg < 1 ? (1 - easeOutBack(stepProg)) * 75 : 0;
      drawAcrylicStickAndCake(ctx, {
        ox, oy, sc, boardW, boardH, cogX,
        stickEnabled, stickType,
        cakeSize: overrideOpts?.hideCake ? 'none' : cakeSize,
        stickDropOffsetPx: stickDropPx
      });
    }

    let cumElevation = 0;
    visibleLayers.forEach((ly, i) => {
      const adh = ADHESIVES.find((a) => a.id === ly.adhesive) || ADHESIVES[0];
      cumElevation += 0.4 + adh.liftMm;
      if (!showAllHero && curStep?.kind === 'layer' && i > curStep.layerIndex) return;

      const isDroppingNow = mode === 'preview' && curStep?.kind === 'layer' && i === curStep.layerIndex;
      const dropEase = isDroppingNow ? easeOutBack(Math.min(1, stepProg)) : 1;
      const dropY = isDroppingNow ? -(1 - dropEase) * 85 : 0;
      const alpha = isDroppingNow ? Math.min(1, stepProg * 2.4) : 1;
      const sheen = curStep?.kind === 'hero' ? (0.15 + (stepProg % 1) * 0.72) : 0.42;

      drawSingleTopperLayer(ctx, ly, {
        ox, oy, sc,
        imgCache: imgCacheRef.current,
        offsetPxY: dropY,
        elevationMm: cumElevation,
        highlightNew: isDroppingNow || (mode === 'edit' && ly.id === selectedId),
        showGlueDots: mode === 'edit' || isDroppingNow,
        showKnifeLines: mode === 'edit' ? showKnifeLines : false,
        sheenPhase: sheen,
        alpha
      });
    });

    if (mode === 'edit' && editTool === 'knife_pen') {
      if (knifePenPts.length > 0) {
        ctx.save();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        knifePenPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(ox + p.x * sc, oy + p.y * sc) : ctx.lineTo(ox + p.x * sc, oy + p.y * sc)));
        if (knifeHoverSnap) ctx.lineTo(ox + knifeHoverSnap.pt.x * sc, oy + knifeHoverSnap.pt.y * sc);
        ctx.stroke();

        knifePenPts.forEach((p, idx) => {
          const px = ox + p.x * sc, py = oy + p.y * sc;
          ctx.fillStyle = idx === 0 ? '#10B981' : '#FFFFFF';
          ctx.strokeStyle = idx === 0 ? '#FFFFFF' : '#EF4444';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(px, py, idx === 0 ? 6 : 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        ctx.restore();
      }
      if (knifeHoverSnap) {
        const sx = ox + knifeHoverSnap.pt.x * sc, sy = oy + knifeHoverSnap.pt.y * sc;
        ctx.save();
        ctx.strokeStyle = knifeHoverSnap.snapped ? '#10B981' : '#EF4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(sx, sy, knifeHoverSnap.snapped ? 7 : 4.5, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }, [
    viewport, canvasMode, activeSimInfo, isDark, cakeSize, stickEnabled, stickType,
    boardW, boardH, showCogGuide, cogX, explodePct, visibleLayers, selectedId, assemblySteps,
    showKnifeLines, editTool, knifePenPts, knifeHoverSnap, studioBackdropId, customBgUrl
  ]);

  useEffect(() => {
    renderScene(canvasRef.current, null);
  }, [renderScene]);

  const handlePointerDown = (e) => {
    if (canvasMode !== 'edit' || editTool === 'hand' || e.button === 1) {
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      panDragRef.current = { sx: e.clientX, sy: e.clientY, ox: viewPan.x, oy: viewPan.y };
      return;
    }
    const raw = clientToMm(e);

    if (editTool === 'magic_slice') {
      handleMagicSliceAt(raw);
      return;
    }

    if (editTool === 'knife_pen') {
      const snap = edgeMagnetOn && edgeField && sourcePhotoRect
        ? snapToImageEdge(raw, edgeField, sourcePhotoRect, 9)
        : { pt: raw, snapped: false };
      if (knifePenPts.length >= 3 && Math.hypot(snap.pt.x - knifePenPts[0].x, snap.pt.y - knifePenPts[0].y) < Math.max(4, 12 / Math.max(0.4, viewport.sc))) {
        handleFinalizeKnifePen('slice');
        return;
      }
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      penTraceDownRef.current = true;
      setKnifePenPts((prev) => [...prev, snap.pt]);
      return;
    }

    if (editTool === 'glue') {
      if (!selectedId) return notify('접착점을 찍을 레이어를 좌측에서 먼저 선택하세요.');
      commitLayers(layers.map((ly) => (ly.id === selectedId ? { ...ly, glueDots: [...(ly.glueDots || []), { x: Number(raw.x.toFixed(1)), y: Number(raw.y.toFixed(1)) }] } : ly)));
      return;
    }

    const hit = [...visibleLayers].reverse().find((ly) => {
      if (ly.kind === 'text') {
        return Math.abs(raw.x - ly.x) <= (ly.w || 60) / 2 && Math.abs(raw.y - ly.y) <= (ly.h || 24) / 2;
      }
      return raw.x >= ly.x && raw.x <= ly.x + (ly.w || 40) && raw.y >= ly.y && raw.y <= ly.y + (ly.h || 30);
    });
    if (hit) {
      setSelectedId(hit.id);
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      setHistory((h) => [layers, ...h.slice(0, 34)]);
      dragObjRef.current = {
        id: hit.id,
        sx: raw.x, sy: raw.y,
        ox: hit.x, oy: hit.y,
        odx: hit.dxMm || 0, ody: hit.dyMm || 0,
        origDots: (hit.glueDots || []).map((g) => ({ ...g }))
      };
    }
  };

  const handlePointerMove = (e) => {
    if (panDragRef.current) {
      const p = panDragRef.current;
      setViewPan({ x: p.ox + (e.clientX - p.sx), y: p.oy + (e.clientY - p.sy) });
      return;
    }
    const raw = clientToMm(e);

    if (editTool === 'knife_pen') {
      const snap = edgeMagnetOn && edgeField && sourcePhotoRect
        ? snapToImageEdge(raw, edgeField, sourcePhotoRect, 9)
        : { pt: raw, snapped: false };
      setKnifeHoverSnap(snap);
      if (penTraceDownRef.current && knifePenPts.length > 0) {
        const last = knifePenPts[knifePenPts.length - 1];
        if (Math.hypot(snap.pt.x - last.x, snap.pt.y - last.y) >= 2.0) {
          setKnifePenPts((prev) => [...prev, snap.pt]);
        }
      }
      return;
    }

    if (dragObjRef.current) {
      const d = dragObjRef.current;
      const dx = raw.x - d.sx;
      const dy = raw.y - d.sy;
      setLayers((prev) => prev.map((ly) => (ly.id !== d.id ? ly : {
        ...ly,
        x: Number((d.ox + dx).toFixed(1)),
        y: Number((d.oy + dy).toFixed(1)),
        dxMm: Number((d.odx + dx).toFixed(1)),
        dyMm: Number((d.ody + dy).toFixed(1)),
        glueDots: d.origDots.map((g) => ({ x: Number((g.x + dx).toFixed(1)), y: Number((g.y + dy).toFixed(1)) }))
      })));
    }
  };

  const handlePointerUp = () => {
    if (panDragRef.current) { panDragRef.current = null; return; }
    if (dragObjRef.current) { dragObjRef.current = null; return; }
    penTraceDownRef.current = false;
  };

  // 비디오 프레임 렌더러 (연속 simTimeSec 기반!)
  const renderVideoFrameAtTime = useCallback((targetCanvas, tSec, aspect = '9:16') => {
    if (!targetCanvas) return;
    const isVert = aspect === '9:16';
    const W = isVert ? 720 : 1280;
    const H = isVert ? 1280 : 720;
    if (targetCanvas.width !== W || targetCanvas.height !== H) {
      targetCanvas.width = W; targetCanvas.height = H;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = '#14171E';
    ctx.fillRect(0, 0, W, H);

    const items = simTimeline.items;
    const tClamped = Math.max(0, Math.min(simTimeline.totalSec, tSec));
    let cur = items[0];
    for (let i = 0; i < items.length; i++) {
      if (tClamped < items[i].endSec || i === items.length - 1) { cur = items[i]; break; }
    }
    const stepIdx = cur ? cur.idx : 0;
    const stepProg = cur ? Math.max(0, Math.min(1, (tClamped - cur.startSec) / Math.max(0.05, cur.drawEndSec - cur.startSec))) : 1;
    const stepMeta = cur?.st || assemblySteps[0];

    const headerH = isVert ? 138 : 84;
    ctx.fillStyle = '#F59E0B';
    ctx.font = `900 ${isVert ? 16 : 13}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('BLOSSOM PAPER ART · LAYERED TOPPER', 32, isVert ? 44 : 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isVert ? 30 : 22}px Pretendard, sans-serif`;
    ctx.fillText(docTitle, 32, isVert ? 92 : 60);

    const badgeLabel = stepMeta.kind === 'hero'
      ? 'FINAL LOOK'
      : `STEP ${String(stepIdx).padStart(2, '0')} / ${String(Math.max(1, assemblySteps.length - 1)).padStart(2, '0')}`;
    ctx.fillStyle = stepMeta.kind === 'hero' ? '#D97706' : '#0F766E';
    ctx.beginPath(); ctx.roundRect(W - 196, isVert ? 38 : 20, 164, 44, 14); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, W - 114, isVert ? 60 : 42);
    ctx.textBaseline = 'alphabetic';

    const footerH = isVert ? 164 : 84;
    const padX = isVert ? 32 : 72;
    const cardY = headerH + 12;
    const cardW = W - padX * 2;
    const cardH = H - headerH - footerH - 24;

    const stageC = document.createElement('canvas');
    renderScene(stageC, { offscreen: true, w: Math.round(cardW), h: Math.round(cardH), mode: 'preview', stepIdx, stepProg });
    ctx.save();
    ctx.beginPath(); ctx.roundRect(padX, cardY, cardW, cardH, 24); ctx.clip();
    ctx.drawImage(stageC, padX, cardY);
    ctx.restore();

    const fy = cardY + cardH + (isVert ? 36 : 26);
    ctx.fillStyle = '#FDE68A';
    ctx.font = `900 ${isVert ? 22 : 16}px Pretendard, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${stepMeta.label}${stepMeta.badge ? `  [${stepMeta.badge}]` : ''}`, padX, fy);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 ${isVert ? 16 : 13}px Pretendard, sans-serif`;
    ctx.fillText(stepMeta.tip || '', padX, fy + (isVert ? 32 : 24));
    ctx.fillStyle = '#2DD4BF';
    ctx.font = `900 ${isVert ? 18 : 14}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(`${studioName} · ${brandHandle}`, W - padX, H - (isVert ? 28 : 18));
    ctx.restore();
  }, [simTimeline, assemblySteps, docTitle, renderScene, studioName, brandHandle]);

  useEffect(() => {
    if (rightTab === 'video' && !recordingVideo) {
      renderVideoFrameAtTime(videoCanvasRef.current, simTimeSec, exportAspect);
    }
  }, [rightTab, recordingVideo, simTimeSec, exportAspect, renderVideoFrameAtTime]);

  // ★ 단일 Ref 기반 60fps 연속 시뮬레이션 루프 (스킵·팝인 0%!)
  useEffect(() => {
    if (recordingVideo || !ptPlaying || !simTimeline.items.length) return undefined;
    if (rightTab !== 'video' && canvasMode !== 'preview') return undefined;

    lastTsRef.current = performance.now();
    let active = true;
    const tick = (now) => {
      if (!active) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;

      let nextT = simTimeRef.current + dt * ptSpeed;
      if (ptLoopSingle) {
        const curItem = simTimeline.items.find((it, i) => simTimeRef.current < it.endSec || i === simTimeline.items.length - 1);
        if (curItem && nextT >= curItem.endSec) nextT = curItem.startSec;
      } else if (nextT >= simTimeline.totalSec) {
        if (ptLoopAll) nextT = 0;
        else {
          nextT = simTimeline.totalSec;
          simTimeRef.current = nextT;
          setSimTimeSec(nextT);
          setPtPlaying(false);
          return;
        }
      }
      simTimeRef.current = nextT;
      setSimTimeSec(nextT);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { active = false; if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [ptPlaying, ptSpeed, ptLoopAll, ptLoopSingle, recordingVideo, simTimeline, rightTab, canvasMode]);

  const handleExportVideo = async (aspectMode) => {
    if (!visibleLayers.length) return notify('조립할 토퍼 레이어가 없습니다.');
    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
    setPtPlaying(false);
    setExportAspect(aspectMode);
    setRecordingVideo(true);
    setRecordPct(0);

    const recC = document.createElement('canvas');
    const isVert = aspectMode === '9:16';
    recC.width = isVert ? 720 : 1280;
    recC.height = isVert ? 1280 : 720;
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
    const rec = new MediaRecorder(recC.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4500000 });
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    const done = new Promise((resolve) => {
      rec.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
        const a = document.createElement('a');
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.href = url;
        a.download = `${docTitle.replace(/\s+/g, '_')}_페이퍼아트토퍼_${isVert ? '9x16_릴스' : '16x9_PT'}.${ext}`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      };
    });

    rec.start();
    const fps = 30;
    const playSec = simTimeline.totalSec / Math.max(0.25, ptSpeed);
    const totalF = Math.max(30, Math.ceil((playSec + 0.9) * fps));
    let f = 0;
    await new Promise((resolve) => {
      const next = () => {
        const t = Math.min(simTimeline.totalSec, (f / fps) * ptSpeed);
        renderVideoFrameAtTime(recC, t, aspectMode);
        renderVideoFrameAtTime(videoCanvasRef.current, t, aspectMode);
        f++;
        setRecordPct(Math.min(100, Math.round((f / totalF) * 100)));
        if (f <= totalF) setTimeout(next, 33);
        else resolve();
      };
      next();
    });
    rec.stop();
    await done;
    setRecordingVideo(false);
    notify(`🎬 페이퍼아트 토퍼 조립 영상 (${isVert ? '9:16 릴스' : '16:9 PT'}) 저장 완료!`);
  };

  const handlePrintDiyManual = () => {
    const heroC = document.createElement('canvas');
    renderScene(heroC, { offscreen: true, w: 640, h: 460, mode: 'preview', stepIdx: 0, stepProg: 0.45, hideCake: true });
    const heroImg = heroC.toDataURL('image/png');

    const stepCardsHtml = assemblySteps.slice(1).map((st, idx) => {
      const tc = document.createElement('canvas');
      renderScene(tc, { offscreen: true, w: 420, h: 300, mode: 'preview', stepIdx: idx + 1, stepProg: 1, hideCake: true });
      const img = tc.toDataURL('image/png');
      return `
        <div class="card">
          <div class="card-hd">
            <span class="step-tag">STEP ${String(idx + 1).padStart(2, '0')}</span>
            <span class="step-name">${st.label.replace(/^L\d+\s*·\s*/, '')}</span>
            ${st.badge ? `<span class="adh-tag">${st.badge}</span>` : ''}
          </div>
          <div class="card-img"><img src="${img}" /></div>
          <div class="card-tip">${st.tip}</div>
        </div>`;
    }).join('');

    const kitChecklistHtml = [
      ...visibleLayers.map((ly, i) => {
        const pm = PAPER_FINISHES.find((p) => p.id === ly.paperId);
        return `<li>□ <span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${ly.color};border:1px solid #cbd5e1;vertical-align:middle;margin-right:4px;"></span><b>L${String(i + 1).padStart(2, '0')}</b> ${ly.name} (${pm?.label || '색지'})</li>`;
      }),
      ...(stickEnabled ? [`<li>□ 투명 아크릴 막대 ${stickType === 'double' ? '2개' : '1개'}</li>`] : []),
      ...(backCoverEnabled ? ['<li>□ 뒷면 깔끔 마감지 1장</li>'] : []),
      '<li>□ 양면테이프 · 폼테이프 · 목공풀 · 핀셋</li>'
    ].join('');

    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${docTitle} — 페이퍼아트 DIY 조립 설명서</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#f1f5f9; color:#0f172a; }
        .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 16px; border:0; border-radius:8px; background:#f59e0b; color:#0f172a; font-weight:900; cursor:pointer; }
        .sheet { width:210mm; min-height:297mm; margin:10px auto; padding:11mm; background:#fff; box-sizing:border-box; }
        .hd { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #0f766e; padding-bottom:5px; margin-bottom:6mm; }
        .hero { display:grid; grid-template-columns:1.1fr 1fr; gap:6mm; margin-bottom:6mm; }
        .hero-box { border:1px solid #e2e8f0; border-radius:10px; padding:6px; display:flex; align-items:center; justify-content:center; height:64mm; background:#faf8f4; }
        .hero-box img { max-width:100%; max-height:100%; object-fit:contain; }
        .kit { border:1px solid #cbd5e1; border-radius:10px; padding:10px 12px; background:#fafaf9; max-height:64mm; overflow:hidden; }
        .kit ul { list-style:none; padding:0; margin:5px 0 0; font-size:9.8px; line-height:1.62; }
        .grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:4.5mm; }
        .card { border:1px solid #e2e8f0; border-radius:10px; padding:8px; break-inside:avoid; background:#fff; }
        .card-hd { display:flex; align-items:center; gap:5px; font-size:10.5px; font-weight:800; margin-bottom:5px; }
        .step-tag { background:#0f766e; color:#fff; padding:1px 6px; border-radius:99px; font-family:monospace; font-size:9.5px; }
        .adh-tag { margin-left:auto; background:#fef3c7; color:#92400e; padding:1px 6px; border-radius:6px; font-size:9px; }
        .card-img { height:44mm; display:flex; align-items:center; justify-content:center; background:#faf8f4; border-radius:8px; overflow:hidden; }
        .card-img img { max-width:100%; max-height:100%; object-fit:contain; }
        .card-tip { margin-top:5px; font-size:9.8px; color:#475569; line-height:1.42; }
        .ft { margin-top:6mm; padding-top:4px; border-top:1px dashed #cbd5e1; display:flex; justify-content:space-between; font-size:10px; color:#64748b; }
        @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
      </style></head><body>
      <div class="bar"><span style="font-size:12px;font-weight:700;">페이퍼아트 토퍼 DIY 조립 설명서 (${studioName})</span><button onclick="window.print()">A4 인쇄 / PDF 저장</button></div>
      <div class="sheet">
        <div class="hd">
          <div><div style="font-size:10px;color:#0f766e;font-weight:900;letter-spacing:1px;">BLOSSOM PAPER ART · DIY TOPPER GUIDE</div><div style="font-size:17px;font-weight:900;">${docTitle}</div></div>
          <div style="font-size:11px;font-family:monospace;color:#475569;">${boardW}×${boardH}mm · 총 ${visibleLayers.length}색지 파츠</div>
        </div>
        <div class="hero">
          <div class="hero-box"><img src="${heroImg}" /></div>
          <div class="kit">
            <div style="font-size:12px;font-weight:900;color:#0f766e;">📦 색지 구성품 체크리스트</div>
            <ul>${kitChecklistHtml}</ul>
          </div>
        </div>
        <div class="grid">${stepCardsHtml}</div>
        <div class="ft"><span>${studioName}</span><span>${brandHandle} · 원데이 클래스 &amp; DIY 키트 전용</span></div>
      </div></body></html>`);
    win.document.close();
  };

  const addQuickLayer = (kind) => {
    const newId = `tp_add_${Date.now().toString(36)}`;
    const item = kind === 'text'
      ? { id: newId, name: '추가 문구', kind: 'text', text: '사랑해요', fontSize: 22, paperId: 'foil_gold', color: '#D9AE4E', adhesive: 'foam_15', tip: '전사지 또는 폼테이프로 중앙에 부착합니다.', x: boardW / 2, y: boardH / 2, w: 86, h: 26, glueDots: [], hidden: false }
      : { id: newId, name: '포인트 별 장식', kind: 'shape', shapeType: 'star', paperId: 'glitter_gold', color: '#EAB308', adhesive: 'tweezer', tip: '핀셋으로 집어 여백 포인트에 부착합니다.', x: boardW * 0.68, y: boardH * 0.14, w: 26, h: 26, glueDots: [], hidden: false };
    commitLayers([...layers, item]);
    setSelectedId(newId);
  };

  const moveLayerOrder = (idx, dir) => {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= layers.length) return;
    const arr = [...layers];
    const [it] = arr.splice(idx, 1);
    arr.splice(nxt, 0, it);
    commitLayers(arr);
  };

  const ui = {
    bg: isDark ? 'bg-[#111419] text-[#F2EFEA]' : 'bg-[#F3F1EC] text-[#1C2120]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E2DDD4]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF9F5] border-[#E5E0D6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F1EC] border-[#DDD8CE] text-[#1C2120]',
    act: 'bg-[#C47B6A] text-white border-[#C47B6A]',
    teal: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const leftCollapsed = leftW <= 56;
  const rightCollapsed = rightW <= 56;

  return (
    <div ref={rootRef} className={`h-full w-full flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input ref={photoDecomposeInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleTrackAPhotoUpload(f); }} />
      <input ref={multiPartsInputRef} type="file" accept="image/*,.svg" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) handleTrackBMultiUpload(e.target.files); e.target.value = ''; }} />
      <input ref={customBgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => { setCustomBgUrl(String(r.result || '')); notify('🖼️ 토퍼 스튜디오 커스텀 배경 사진이 적용되었습니다.'); }; r.readAsDataURL(f); }} />

      {/* 상단 1행 헤더 */}
      <div className={`shrink-0 px-2.5 sm:px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-[#C47B6A] text-white font-mono text-[10px] font-black tracking-wider">BLOSSOM PAPER ART</span>
          <button type="button" onClick={() => photoDecomposeInputRef.current?.click()} className="h-8 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm" title="귀·볼·별·눈·하이라이트를 색지별 순수 벡터 파츠로 정밀 분해">
            <Sparkles className="w-3.5 h-3.5" /> 페이퍼아트 정밀분해
          </button>
          <button type="button" onClick={() => multiPartsInputRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <ImagePlus className="w-3.5 h-3.5 text-[#C47B6A]" /> 파츠 여러장
          </button>
          <button type="button" onClick={handleAutoGenerateBacker} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`} title="현재 파츠 외곽에 350g 흑지 베이스 칼선을 재생성합니다">
            <Scissors className="w-3.5 h-3.5 text-rose-500" /> 흑지 뒷대
          </button>
          <button type="button" onClick={() => handleExportKnifeSvg(true)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`} title="색지별로 펼쳐진 실루엣 1:1 컷팅 시트 SVG 다운로드">
            <Download className="w-3.5 h-3.5 text-[#0F766E]" /> 색지별 SVG
          </button>
          <button type="button" onClick={handleAutoAssignGlitterPoints} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`} title="포인트 파츠를 색상별 개별 반짝이(글리터) 색지로 자동 배정">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> 반짝이 자동배정
          </button>
          <button type="button" onClick={() => customBgInputRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${customBgUrl ? ui.teal : ui.btn}`} title="흰 배경 대신 공방 테이블 등 원하는 배경 사진을 직접 업로드">
            <Upload className="w-3.5 h-3.5" /> {customBgUrl ? '배경 변경' : '배경 사진'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {isDesktop && (
            <>
              <button type="button" onClick={() => setLayoutPopoverOpen((v) => !v)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${layoutPopoverOpen ? ui.act : ui.btn}`}>
                <SlidersHorizontal className="w-3.5 h-3.5" /> 좌우 폭
              </button>
              <button type="button" onClick={() => setLeftW((w) => (w <= 56 ? 264 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!leftCollapsed ? ui.act : ui.btn}`}><PanelLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setRightW((w) => (w <= 56 ? 288 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!rightCollapsed ? ui.act : ui.btn}`}><PanelRight className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { const m = leftCollapsed && rightCollapsed; setLeftW(m ? 264 : 44); setRightW(m ? 288 : 44); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${leftCollapsed && rightCollapsed ? 'bg-slate-900 text-white border-slate-900' : ui.btn}`} title="풀캔버스 (Tab)"><Maximize2 className="w-3.5 h-3.5" /></button>
            </>
          )}
          <button type="button" onClick={handlePrintDiyManual} className="h-8 px-2.5 rounded-xl bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> DIY 설명서
          </button>
          {typeof onClose === 'function' && (
            <button type="button" onClick={onClose} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><X className="w-4 h-4" /></button>
          )}
        </div>
      </div>

      {/* 좌우 패널 폭 슬라이더 바 */}
      {isDesktop && layoutPopoverOpen && (
        <div className={`shrink-0 px-4 py-2 border-b flex flex-wrap items-center justify-between gap-4 text-[11px] ${ui.sub}`}>
          <div className="flex items-center gap-5 flex-wrap">
            <label className="inline-flex items-center gap-2 font-bold">
              <span>좌측 색지 파츠 폭</span>
              <input type="range" min={44} max={430} value={leftW} onChange={(e) => setLeftW(Number(e.target.value))} className="w-32 accent-[#C47B6A]" />
              <span className="font-mono text-[#C47B6A] w-11">{leftCollapsed ? '접힘' : `${leftW}px`}</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold">
              <span>우측 인스펙터 폭</span>
              <input type="range" min={44} max={460} value={rightW} onChange={(e) => setRightW(Number(e.target.value))} className="w-32 accent-[#C47B6A]" />
              <span className="font-mono text-[#C47B6A] w-11">{rightCollapsed ? '접힘' : `${rightW}px`}</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { setLeftW(264); setRightW(288); }} className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>기본 비율</button>
            <button type="button" onClick={() => { setLeftW(44); setRightW(44); }} className="h-7 px-2.5 rounded-lg bg-[#C47B6A] text-white font-bold cursor-pointer">도안 최대화</button>
            <button type="button" onClick={() => setLayoutPopoverOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      )}

      {/* 3단 능동형 플렉스 워크벤치 */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* [좌측] 페이퍼 아트 색지 파츠 타임라인 (쪼개기 · 같은 색지 묶기 · 순서/재질) */}
        {isDesktop && (
          <>
            <aside style={{ width: `${leftW}px` }} className={`shrink-0 border-r flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {leftCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  <button type="button" onClick={() => setLeftW(264)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><Layers className="w-4 h-4 text-[#C47B6A]" /></button>
                  <span className="font-mono text-[10px] font-black text-[#C47B6A]">{layers.length}</span>
                </div>
              ) : (
                <>
                  <div className={`shrink-0 px-2.5 py-2 border-b flex items-center justify-between gap-1 ${ui.sub}`}>
                    <span className="text-[11px] font-black inline-flex items-center gap-1 truncate"><Layers className="w-3.5 h-3.5 text-[#C47B6A] shrink-0" /> 색지 파츠 ({layers.length})</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={handleGroupSamePaperColors} title="같은 색지 파츠를 한 층으로 묶기" className={`h-6 px-1.5 rounded-md border text-[9.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}><Combine className="w-3 h-3" /> 묶기</button>
                      <button type="button" onClick={() => addQuickLayer('text')} className={`h-6 px-1.5 rounded-md border text-[9.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}><Type className="w-3 h-3" /></button>
                      <button type="button" onClick={() => addQuickLayer('shape')} className={`h-6 px-1.5 rounded-md border text-[9.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}><Plus className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {layers.map((ly, idx) => {
                      const isSel = ly.id === selectedId;
                      const pm = PAPER_FINISHES.find((p) => p.id === ly.paperId) || PAPER_FINISHES[2];
                      const ad = ADHESIVES.find((a) => a.id === ly.adhesive) || ADHESIVES[0];
                      const pieceCnt = ly.kind === 'paper_vector' ? splitPolysIntoPhysicalPieces(ly.vectorPolys || []).length : 1;
                      return (
                        <div key={ly.id} onClick={() => setSelectedId(ly.id)} className={`p-2 rounded-xl border cursor-pointer transition-all space-y-1.5 ${isSel ? 'border-[#C47B6A] bg-[#C47B6A]/10' : ui.sub}`}>
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[9.5px] font-black shrink-0">L{String(idx + 1).padStart(2, '0')}</span>
                            <span className="w-3.5 h-3.5 rounded-sm border border-black/25 shrink-0" style={{ backgroundColor: ly.color || pm.hex }} />
                            <input
                              type="text"
                              value={ly.name}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setLayers((prev) => prev.map((x) => (x.id === ly.id ? { ...x, name: e.target.value } : x)))}
                              className="min-w-0 flex-1 bg-transparent text-[11px] font-bold outline-none"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[9.5px]">
                            <span className={`px-1.5 py-0.5 rounded-md font-bold ${ui.card}`}>{pm.label}{pieceCnt > 1 ? ` · ${pieceCnt}조각` : ''}</span>
                            <span style={{ backgroundColor: `${ad.color}22`, color: ad.color }} className="px-1.5 py-0.5 rounded-md font-extrabold">{ad.badge}</span>
                          </div>
                          <div className="flex items-center justify-between pt-0.5">
                            <div className="flex items-center gap-0.5">
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveLayerOrder(idx, -1); }} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveLayerOrder(idx, 1); }} disabled={idx === layers.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                              {pieceCnt > 1 && (
                                <button type="button" onClick={(e) => { e.stopPropagation(); handleSplitLayerPieces(ly.id); }} title="이 색지의 조각들을 개별 파츠로 쪼개기" className="h-5 px-1.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-black cursor-pointer">
                                  쪼개기
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button type="button" onClick={(e) => { e.stopPropagation(); setLayers((p) => p.map((x) => (x.id === ly.id ? { ...x, hidden: !x.hidden } : x))); }} className="p-1 rounded hover:bg-black/10 cursor-pointer">{ly.hidden ? <EyeOff className="w-3 h-3 text-slate-400" /> : <Eye className="w-3 h-3" />}</button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); commitLayers(layers.filter((x) => x.id !== ly.id)); }} className="p-1 rounded hover:bg-rose-500/15 text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 선택 레이어 색지 재질 · HSL 톤 · 접착 · 팁 */}
                  {selectedLayer && (
                    <div className={`shrink-0 p-2.5 border-t space-y-2 text-[10.5px] ${ui.sub}`}>
                      <div className="font-black text-[#C47B6A] flex items-center justify-between">
                        <span className="truncate">선택 색지 재질 · 접착</span>
                        {selectedLayer.glueDots?.length > 0 && (
                          <button type="button" onClick={() => commitLayers(layers.map((x) => (x.id === selectedLayer.id ? { ...x, glueDots: [] } : x)))} className="text-[9.5px] text-rose-500 cursor-pointer">접착점 초기화</button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select value={selectedLayer.paperId} onChange={(e) => { const pm = PAPER_FINISHES.find((p) => p.id === e.target.value); setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, paperId: e.target.value, color: pm?.finish === 'matte' || pm?.finish === 'emboss' ? x.color : (pm?.hex || x.color) } : x))); }} className={`h-7 px-1.5 rounded-lg border text-[10px] font-bold outline-none ${ui.card}`}>
                          {['기본지', '글리터', '미러호일', '특수지'].map((grp) => (
                            <optgroup key={grp} label={`── ${grp} ──`}>
                              {PAPER_FINISHES.filter((p) => p.group === grp).map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                            </optgroup>
                          ))}
                        </select>
                        <select value={selectedLayer.adhesive} onChange={(e) => setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, adhesive: e.target.value } : x)))} className={`h-7 px-1.5 rounded-lg border text-[10px] font-bold outline-none ${ui.card}`}>
                          {ADHESIVES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                        </select>
                      </div>
                      {selectedLayer.kind === 'text' && (
                        <input type="text" value={selectedLayer.text || ''} onChange={(e) => setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, text: e.target.value } : x)))} placeholder="토퍼 문구" className={`w-full h-7 px-2 rounded-lg border font-bold outline-none ${ui.card}`} />
                      )}
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-md border border-black/15 shrink-0" style={{ backgroundColor: selectedLayer.color }} />
                          <input
                            type="range" min={0} max={359} value={hueVal}
                            onChange={(e) => {
                              const h = Number(e.target.value); setHueVal(h);
                              const hex = hslToHex(h, 74, lightVal);
                              setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, color: hex } : x)));
                            }}
                            style={{ background: 'linear-gradient(90deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)' }}
                            className="flex-1 h-2 rounded-full appearance-none cursor-pointer"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 text-[9.5px] font-mono">
                          <span className={ui.muted}>명도</span>
                          <input
                            type="range" min={10} max={98} value={lightVal}
                            onChange={(e) => {
                              const l = Number(e.target.value); setLightVal(l);
                              const hex = hslToHex(hueVal, 74, l);
                              setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, color: hex } : x)));
                            }}
                            className="flex-1 h-1.5 accent-[#C47B6A] cursor-pointer"
                          />
                          <span>{selectedLayer.color}</span>
                        </div>
                      </div>
                      <input type="text" value={selectedLayer.tip || ''} onChange={(e) => setLayers((p) => p.map((x) => (x.id === selectedLayer.id ? { ...x, tip: e.target.value } : x)))} placeholder="조립 팁 (설명서·자막 표시)" className={`w-full h-7 px-2 rounded-lg border text-[10px] outline-none ${ui.card}`} />
                    </div>
                  )}
                </>
              )}
            </aside>

            <div role="separator" onDoubleClick={() => setLeftW((w) => (w <= 56 ? 264 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'left', sx: e.clientX, sw: leftW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#C47B6A]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#C47B6A]" />
            </div>
          </>
        )}

        {/* [중앙] 능동형 풀블리드 캔버스 */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden p-1.5 sm:p-2 gap-1.5">
          <div className={`shrink-0 px-2 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-1.5 text-[11px] ${ui.card}`}>
            <div className={`flex items-center p-0.5 rounded-lg border shrink-0 ${ui.sub}`}>
              <button type="button" onClick={() => { setCanvasMode('edit'); setPtPlaying(false); }} className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'edit' ? ui.act : ui.muted}`}>
                <Move className="w-3.5 h-3.5" /> 편집
              </button>
              <button type="button" onClick={() => { setCanvasMode('preview'); setSimTimeClamped(0); setPtPlaying(true); }} className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'preview' ? 'bg-amber-600 text-white' : ui.muted}`}>
                <Play className="w-3.5 h-3.5" /> 조립 시뮬
              </button>
              <button type="button" onClick={() => { setCanvasMode('explode'); setPtPlaying(false); }} className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'explode' ? ui.teal : ui.muted}`}>
                <Layers className="w-3.5 h-3.5" /> 2.5D 분해도
              </button>
            </div>

            {canvasMode === 'edit' && (
              <div className="flex items-center gap-1 flex-wrap">
                {[
                  { id: 'move', l: '배치', ic: Move },
                  { id: 'knife_pen', l: '칼선 펜', ic: Scissors },
                  { id: 'magic_slice', l: '원클릭 추출', ic: Wand2 },
                  { id: 'glue', l: '접착점', ic: PenTool },
                  { id: 'hand', l: '이동', ic: Hand }
                ].map((t) => {
                  const IC = t.ic;
                  return (
                    <button key={t.id} type="button" onClick={() => { setEditTool(t.id); if (t.id !== 'knife_pen') setKnifePenPts([]); }} className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${editTool === t.id ? (t.id === 'knife_pen' ? 'bg-rose-600 text-white border-rose-500' : ui.act) : ui.btn}`}>
                      <IC className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{t.l}</span>
                    </button>
                  );
                })}
                <button type="button" onClick={() => setShowKnifeLines((v) => !v)} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${showKnifeLines ? 'bg-rose-500/15 border-rose-400 text-rose-600 dark:text-rose-300' : ui.btn}`}>
                  칼선 {showKnifeLines ? 'ON' : 'OFF'}
                </button>
                <button type="button" onClick={handleUndo} disabled={!history.length} className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`}><RotateCcw className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={handleRedo} disabled={!future.length} className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`}><RotateCw className="w-3.5 h-3.5" /></button>
              </div>
            )}

            {canvasMode === 'explode' && (
              <label className="inline-flex items-center gap-2 font-bold text-[11px]">
                <span>층 분해 간격</span>
                <input type="range" min={0} max={100} value={explodePct} onChange={(e) => setExplodePct(Number(e.target.value))} className="w-32 accent-[#0F766E]" />
                <span className="font-mono text-[#0F766E] w-9">{explodePct}%</span>
              </label>
            )}

            <div className="flex items-center gap-1">
              <select value={customBgUrl ? '__custom__' : studioBackdropId} onChange={(e) => { if (e.target.value === '__custom__') customBgInputRef.current?.click(); else { setCustomBgUrl(''); setStudioBackdropId(e.target.value); } }} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none cursor-pointer ${ui.sub}`}>
                {TOPPER_BACKDROPS.map((b) => <option key={b.id} value={b.id}>배경: {b.label}</option>)}
                <option value="__custom__">배경: 내 사진 올리기...</option>
              </select>
              <select value={cakeSize} onChange={(e) => setCakeSize(e.target.value)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none cursor-pointer ${ui.sub}`}>
                {CAKE_SIZES.map((c) => <option key={c.id} value={c.id}>케이크: {c.label}</option>)}
              </select>
            </div>
          </div>

          {/* 칼선 펜 활성 시 전용 가이드 바 */}
          {canvasMode === 'edit' && editTool === 'knife_pen' && (
            <div className="shrink-0 px-3 py-1.5 rounded-xl border border-rose-400/50 bg-rose-500/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-rose-600 dark:text-rose-300">✂️ 칼선 펜: 윤곽을 따라 클릭·드래그하고 첫 점(초록) 또는 Enter로 순수 색지 파츠 생성</span>
                <button type="button" onClick={() => setEdgeMagnetOn((v) => !v)} className={`h-6 px-2 rounded-lg border text-[10px] font-black inline-flex items-center gap-1 cursor-pointer ${edgeMagnetOn ? 'bg-emerald-600 text-white border-emerald-500' : ui.btn}`}>
                  <Magnet className="w-3 h-3" /> 윤곽 자석 {edgeMagnetOn ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={knifePenPts.length < 3} onClick={() => handleFinalizeKnifePen('slice')} className="h-7 px-2.5 rounded-lg bg-rose-600 text-white font-black disabled:opacity-40 cursor-pointer">색지 파츠 생성 ({knifePenPts.length}점)</button>
                <button type="button" disabled={knifePenPts.length < 3} onClick={() => handleFinalizeKnifePen('backer')} className="h-7 px-2.5 rounded-lg bg-slate-900 text-white font-black disabled:opacity-40 cursor-pointer">뒷대 교체</button>
                {knifePenPts.length > 0 && <button type="button" onClick={() => setKnifePenPts([])} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>취소</button>}
              </div>
            </div>
          )}

          {/* 풀블리드 캔버스 */}
          <div
            ref={canvasBoxRef}
            onWheel={(e) => { e.preventDefault(); setViewZoom((z) => Math.max(0.45, Math.min(4.5, Number((z * (e.deltaY < 0 ? 1.12 : 0.89)).toFixed(2))))); }}
            className="flex-1 min-h-[260px] w-full rounded-2xl border border-black/10 relative overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: `${boxPx.w}px`, height: `${boxPx.h}px` }}
              className={`block touch-none ${editTool === 'hand' || canvasMode !== 'edit' ? 'cursor-grab active:cursor-grabbing' : editTool === 'knife_pen' || editTool === 'magic_slice' || editTool === 'glue' ? 'cursor-crosshair' : 'cursor-move'}`}
            />

            <div className={`absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${ui.card}`}>
              <button type="button" onClick={() => setViewZoom((z) => Math.max(0.45, Number((z - 0.2).toFixed(2))))} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setViewZoom(1); setViewPan({ x: 0, y: 0 }); }} className="h-7 px-1.5 rounded-lg hover:bg-black/10 font-mono text-[10.5px] font-black cursor-pointer min-w-[44px]">{Math.round(viewZoom * 100)}%</button>
              <button type="button" onClick={() => setViewZoom((z) => Math.min(4.5, Number((z + 0.2).toFixed(2))))} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
            </div>

            {canvasMode === 'preview' && assemblySteps.length > 0 && (
              <div className={`absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md flex items-center gap-2 text-[11px] max-w-[96%] overflow-x-auto ${ui.card}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0);
                    setPtPlaying((v) => !v);
                  }}
                  className="h-7 px-3 rounded-full bg-[#C47B6A] text-white font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                </button>
                <button type="button" onClick={() => { setPtPlaying(false); const p = Math.max(0, activeSimInfo.idx - 1); setSimTimeClamped(simTimeline.items[p]?.drawEndSec || 0); }} className="p-1 rounded-full hover:bg-black/10 cursor-pointer shrink-0"><SkipBack className="w-3.5 h-3.5" /></button>
                <input
                  type="range" min={0} max={1000}
                  value={Math.round((simTimeSec / Math.max(0.01, simTimeline.totalSec)) * 1000)}
                  onChange={(e) => { setPtPlaying(false); setSimTimeClamped((Number(e.target.value) / 1000) * simTimeline.totalSec); }}
                  className="w-24 sm:w-32 accent-[#C47B6A] shrink-0"
                />
                <button type="button" onClick={() => { setPtPlaying(false); const n = Math.min(simTimeline.items.length - 1, activeSimInfo.idx + 1); setSimTimeClamped(simTimeline.items[n]?.drawEndSec || simTimeline.totalSec); }} className="p-1 rounded-full hover:bg-black/10 cursor-pointer shrink-0"><SkipForward className="w-3.5 h-3.5" /></button>
                <span className="font-extrabold text-[11px] whitespace-nowrap px-1">{activeSimInfo.st?.label}</span>
                <button type="button" onClick={() => setPtSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))} className={`h-6 px-2 rounded-full border font-mono text-[10px] font-black cursor-pointer shrink-0 ${ui.btn}`}>{ptSpeed}x</button>
              </div>
            )}

            {canvasMode === 'preview' && activeSimInfo.st && (
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 max-w-[70%] px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-[11px] font-bold backdrop-blur-md">
                {activeSimInfo.st.badge && <span className="text-amber-300 mr-1.5">[{activeSimInfo.st.badge}]</span>}
                {activeSimInfo.st.tip}
              </div>
            )}
          </div>

          {/* 하단 페이퍼 아트 정밀 분해 컨트롤 바 */}
          <div className={`shrink-0 px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${ui.card}`}>
            <div className="flex items-center gap-2 flex-wrap">
              {/* 분해 단위: 개별 파츠(귀·볼·별·눈) vs 색지별 묶음 */}
              <div className={`inline-flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
                <button
                  type="button"
                  onClick={() => { setGranularity('by_part'); if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { granularity: 'by_part' }); }}
                  className={`h-6 px-2 rounded font-extrabold cursor-pointer ${granularity === 'by_part' ? ui.act : ui.muted}`}
                >
                  개별 파츠 분해
                </button>
                <button
                  type="button"
                  onClick={() => { setGranularity('by_color'); if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { granularity: 'by_color' }); }}
                  className={`h-6 px-2 rounded font-extrabold cursor-pointer ${granularity === 'by_color' ? ui.act : ui.muted}`}
                >
                  색지별 묶음
                </button>
              </div>
              {/* 적층 방식: 표정 분리 풀 적층 vs 흑지 투과 인레이 */}
              <div className={`inline-flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
                <button
                  type="button"
                  onClick={() => { setStackStyle('full_stack'); if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { stackStyle: 'full_stack' }); }}
                  className={`h-6 px-2 rounded font-extrabold cursor-pointer ${stackStyle === 'full_stack' ? ui.teal : ui.muted}`}
                  title="흰 얼굴을 온전한 1장으로 자르고, 눈·입·볼 파츠를 위에 올리는 풀 페이퍼아트 적층"
                >
                  표정 분리 적층
                </button>
                <button
                  type="button"
                  onClick={() => { setStackStyle('inlay'); if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { stackStyle: 'inlay' }); }}
                  className={`h-6 px-2 rounded font-extrabold cursor-pointer ${stackStyle === 'inlay' ? ui.teal : ui.muted}`}
                  title="바닥 흑지 베이스가 눈·윤곽선 사이로 자연스럽게 비치는 인레이 컷아웃 방식"
                >
                  흑지 투과 인레이
                </button>
              </div>
              <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={stickEnabled} onChange={(e) => setStickEnabled(e.target.checked)} className="accent-[#C47B6A]" /> 막대</label>
              <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={backCoverEnabled} onChange={(e) => setBackCoverEnabled(e.target.checked)} className="accent-[#C47B6A]" /> 마감지</label>
              <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={filterNoiseOn} onChange={(e) => { setFilterNoiseOn(e.target.checked); if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { filterNoise: e.target.checked }); }} className="accent-[#C47B6A]" /> 글씨·잡티 제외</label>
              <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={showCogGuide} onChange={(e) => setShowCogGuide(e.target.checked)} className="accent-[#C47B6A]" /> 무게중심</label>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span>흑지 여유 {backerOffsetMm === 0 ? '0mm' : `+${backerOffsetMm}mm`}</span>
              <input type="range" min={0} max={6} step={0.5} value={backerOffsetMm} onChange={(e) => setBackerOffsetMm(Number(e.target.value))} onMouseUp={() => { if (rawSourceImg) runPaperArtDecompose(rawSourceImg, { backerOffsetMm }); }} className="w-16 accent-rose-500" />
            </div>
          </div>
        </main>

        {/* [우측] 통합 인스펙터 */}
        {isDesktop && (
          <>
            <div role="separator" onDoubleClick={() => setRightW((w) => (w <= 56 ? 288 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'right', sx: e.clientX, sw: rightW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#C47B6A]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#C47B6A]" />
            </div>

            <aside style={{ width: `${rightW}px` }} className={`shrink-0 border-l flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {rightCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  {[
                    { id: 'bom', ic: Calculator, l: '물량·원가' },
                    { id: 'diy', ic: Printer, l: 'DIY 설명서' },
                    { id: 'video', ic: Film, l: 'PT·릴스' }
                  ].map((tb) => {
                    const IC = tb.ic;
                    return (
                      <button key={tb.id} type="button" title={tb.l} onClick={() => { setRightTab(tb.id); setRightW(288); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightTab === tb.id ? ui.act : ui.btn}`}><IC className="w-4 h-4" /></button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className={`p-1.5 border-b grid grid-cols-3 gap-1 ${ui.sub}`}>
                    {[
                      { id: 'bom', label: '물량·원가', ic: Calculator },
                      { id: 'diy', label: 'DIY 설명서', ic: Printer },
                      { id: 'video', label: 'PT·릴스', ic: Film }
                    ].map((tb) => {
                      const IC = tb.ic;
                      return (
                        <button key={tb.id} type="button" onClick={() => { setRightTab(tb.id); if (tb.id === 'video') { setSimTimeClamped(0); setPtPlaying(true); } }} className={`h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${rightTab === tb.id ? ui.act : ui.muted}`}>
                          <IC className="w-3.5 h-3.5" /> {tb.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {rightTab === 'bom' && (
                      <>
                        <div className="p-3.5 rounded-2xl bg-[#C47B6A] text-white space-y-1">
                          <div className="text-[10.5px] opacity-90">토퍼 1개 재료 원가 ({visibleLayers.length}파츠 · {bomStats.paperRows.length}색지)</div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-[24px] font-mono font-black">{bomStats.unitTotal.toLocaleString()}원</span>
                            <span className="text-[12px] font-mono font-bold">권장가 {bomStats.suggestedSale.toLocaleString()}원</span>
                          </div>
                          <div className="text-[10.5px] font-mono opacity-90">{studentCount}개 제작 총 재료비: {bomStats.batchTotal.toLocaleString()}원</div>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[10.5px] font-black text-[#C47B6A]">색지 색상별 A4 발주량 ({studentCount}명)</div>
                          {bomStats.paperRows.map((row) => (
                            <div key={row.key} className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${ui.sub}`}>
                              <span className="inline-flex items-center gap-1.5 font-bold min-w-0 truncate">
                                <span className="w-3 h-3 rounded-xs border border-black/20 shrink-0" style={{ backgroundColor: row.hex }} />
                                <span className="truncate">{row.label} ({row.count})</span>
                              </span>
                              <span className="font-mono font-black text-[#0F766E] shrink-0">A4 {row.totalSheets}장</span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[10.5px]">
                          <label className="space-y-1"><span className="font-bold">인원/수량</span><input type="number" min={1} max={300} value={studentCount} onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value)))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">막대(원)</span><input type="number" min={0} step={50} value={stickCost} onChange={(e) => setStickCost(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">OPP(원)</span><input type="number" min={0} step={50} value={oppCost} onChange={(e) => setOppCost(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const lines = bomStats.paperRows.map((r) => `  - ${r.label} [${r.hex}]: A4 ${r.totalSheets}장`).join('\n');
                            const txt = `[${docTitle} 페이퍼아트 토퍼 발주표]\n• 수량: ${studentCount}개 (${visibleLayers.length}파츠 / ${bomStats.paperRows.length}색지)\n• 1개 원가: ${bomStats.unitTotal.toLocaleString()}원 / 총액: ${bomStats.batchTotal.toLocaleString()}원\n• 권장 판매가: ${bomStats.suggestedSale.toLocaleString()}원\n• 색지 목록:\n${lines}`;
                            navigator.clipboard?.writeText?.(txt);
                            setCopiedBom(true);
                            setTimeout(() => setCopiedBom(false), 1800);
                            notify('페이퍼아트 색지 발주표가 복사되었습니다.');
                          }}
                          className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedBom ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copiedBom ? '복사 완료!' : '색지 발주·원가표 복사'}
                        </button>
                      </>
                    )}

                    {rightTab === 'diy' && (
                      <>
                        <label className="block space-y-1 text-[11px]">
                          <span className="font-bold">도안 제목</span>
                          <input type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-bold ${ui.sub}`} />
                        </label>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">공방명</span><input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className={`w-full h-8 px-2 rounded-xl border ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">워터마크</span><input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">실측 가로 (mm)</span><input type="number" min={40} max={400} step={1} value={boardW} onChange={(e) => handleResizeBoard(Number(e.target.value), boardH)} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">실측 세로 (mm)</span><input type="number" min={40} max={400} step={1} value={boardH} onChange={(e) => handleResizeBoard(boardW, Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>
                        <button type="button" onClick={handlePrintDiyManual} className="w-full h-10 rounded-xl bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Printer className="w-4 h-4" /> A4 DIY 조립 설명서 인쇄 · PDF
                        </button>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" onClick={() => handleExportKnifeSvg(false)} className={`h-9 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                            <Download className="w-3.5 h-3.5 text-rose-500" /> 겹침 칼선 SVG
                          </button>
                          <button type="button" onClick={() => handleExportKnifeSvg(true)} className={`h-9 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                            <Download className="w-3.5 h-3.5 text-[#0F766E]" /> 색지별 시트 SVG
                          </button>
                        </div>
                      </>
                    )}

                    {rightTab === 'video' && (
                      <>
                        <div className="rounded-xl border border-black/15 bg-[#14171E] p-2 flex items-center justify-center">
                          <canvas ref={videoCanvasRef} className={`rounded-lg ${exportAspect === '9:16' ? 'h-[260px] w-auto aspect-[9/16]' : 'w-full aspect-[16/9]'}`} />
                        </div>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1">
                            <button type="button" disabled={!assemblySteps.length || recordingVideo} onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className="h-8 px-3 rounded-lg bg-[#C47B6A] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
                              {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                            </button>
                            <button type="button" onClick={() => { const p = Math.max(0, activeSimInfo.idx - 1); setSimTimeClamped(simTimeline.items[p]?.startSec || 0); }} className={`h-8 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipBack className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => { const n = Math.min(simTimeline.items.length - 1, activeSimInfo.idx + 1); setSimTimeClamped(simTimeline.items[n]?.startSec || 0); }} className={`h-8 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipForward className="w-3.5 h-3.5" /></button>
                          </div>
                          <div className="flex items-center gap-1">
                            {[0.5, 1, 2].map((sp) => (
                              <button key={sp} type="button" onClick={() => setPtSpeed(sp)} className={`h-7 px-2 rounded-lg border font-mono text-[10.5px] font-black cursor-pointer ${ptSpeed === sp ? ui.act : ui.btn}`}>{sp}x</button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" onClick={() => setPtLoopAll((v) => !v)} className={`h-8 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ptLoopAll ? ui.act : ui.btn}`}><Repeat className="w-3.5 h-3.5" /> 전체 반복</button>
                          <button type="button" onClick={() => setPtLoopSingle((v) => !v)} className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ptLoopSingle ? 'bg-amber-600 text-white border-amber-500' : ui.btn}`}>현재 층 반복</button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button type="button" disabled={!visibleLayers.length || recordingVideo} onClick={() => handleExportVideo('16:9')} className="h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Video className="w-3.5 h-3.5" /> {recordingVideo && exportAspect === '16:9' ? `${recordPct}%` : '16:9 PT 저장'}
                          </button>
                          <button type="button" disabled={!visibleLayers.length || recordingVideo} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Film className="w-3.5 h-3.5" /> {recordingVideo && exportAspect === '9:16' ? `${recordPct}%` : '9:16 릴스 저장'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </aside>
          </>
        )}
      </div>

      {/* 모바일/태블릿 하단 바 */}
      {!isDesktop && (
        <div className={`shrink-0 border-t ${ui.card}`}>
          {mobilePanel && (
            <div className="max-h-[36dvh] overflow-y-auto p-3 border-b border-black/10 space-y-2">
              {mobilePanel === 'layers' ? (
                layers.map((ly, idx) => (
                  <div key={ly.id} onClick={() => setSelectedId(ly.id)} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${ly.id === selectedId ? 'border-[#C47B6A]' : ui.sub}`}>
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[10px] font-black">L{String(idx + 1).padStart(2, '0')}</span>
                    <span className="w-3 h-3 rounded-xs border border-black/20 shrink-0" style={{ backgroundColor: ly.color }} />
                    <span className="text-[11.5px] font-bold flex-1 truncate">{ly.name}</span>
                    <button type="button" onClick={(e) => { e.stopPropagation(); commitLayers(layers.filter((x) => x.id !== ly.id)); }} className="p-1 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))
              ) : (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-[#C47B6A] text-white flex justify-between font-mono font-black">
                    <span>1개 원가 {bomStats.unitTotal.toLocaleString()}원</span>
                    <span>{bomStats.paperRows.length}색지</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => handleExportVideo('16:9')} className="h-9 rounded-xl bg-slate-900 text-white text-[11.5px] font-black">16:9 PT 영상</button>
                    <button type="button" onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-rose-600 text-white text-[11.5px] font-black">9:16 릴스 영상</button>
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="grid grid-cols-3 gap-1 p-1.5">
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'layers' ? '' : 'layers'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'layers' ? ui.act : ui.btn}`}>색지 ({layers.length})</button>
            <button type="button" onClick={() => { if (canvasMode === 'preview') { setCanvasMode('edit'); setPtPlaying(false); } else { setCanvasMode('preview'); setSimTimeClamped(0); setPtPlaying(true); } }} className={`h-9 rounded-xl border text-[11.5px] font-bold ${canvasMode === 'preview' ? 'bg-amber-600 text-white' : ui.btn}`}>{canvasMode === 'preview' ? '편집 복귀' : '조립 시뮬'}</button>
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'inspector' ? '' : 'inspector'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'inspector' ? ui.act : ui.btn}`}>원가·영상</button>
          </div>
        </div>
      )}
    </div>
  );
}
