// src/components/BlossomGlassLeadOrderKit.js
// 블라썸 아틀리에 오리지널 v2.0 — 능동형 풀블리드 · 좌우 슬라이드 리사이징 · 컬러 팔레트 · 라이브 시뮬레이션 프리뷰 · 무결점 접합/통합 엔진
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  Combine,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  Film,
  Hand,
  Layers,
  Lock,
  Magnet,
  Maximize2,
  Move,
  Palette,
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
  Ruler,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Video,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { renderPdfFileToDataUrl } from './BlossomAutoTrace';

// 블라썸 아틀리에 오리지널 큐레이션 컬러 테마 (무드별 6색 덱)
const ATELIER_COLOR_THEMES = [
  {
    id: 'botanical',
    name: '아틀리에 웜',
    colors: ['#0F766E', '#C47B6A', '#B45309', '#4D7C0F', '#6D28D9', '#334155']
  },
  {
    id: 'stained',
    name: '스테인드 쥬얼',
    colors: ['#1D4ED8', '#BE123C', '#047857', '#B45309', '#6D28D9', '#0369A1']
  },
  {
    id: 'pastel',
    name: '선캐처 파스텔',
    colors: ['#0D9488', '#DB2777', '#2563EB', '#D97706', '#7C3AED', '#059669']
  },
  {
    id: 'architect',
    name: '모노톤 건축',
    colors: ['#0F172A', '#0F766E', '#475569', '#9A3412', '#1E3A8A', '#3F6212']
  }
];
const BLOSSOM_SEQ_PALETTE = ATELIER_COLOR_THEMES[0].colors;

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

// 실물 메탈릭 납선 마감 프리셋 (프리뷰 시뮬 & 실물 영상 공용)
const LEAD_FINISHES = [
  { id: 'gold', label: '골드', hex: '#D4AF37', hi: '#FFF5C2', lo: '#785712' },
  { id: 'champagne', label: '샴페인', hex: '#B89552', hi: '#FDE68A', lo: '#5C4417' },
  { id: 'silver', label: '실버', hex: '#A9B2BC', hi: '#F8FAFC', lo: '#475569' },
  { id: 'antique', label: '앤틱', hex: '#685D52', hi: '#BFB2A3', lo: '#2C2621' },
  { id: 'copper', label: '코퍼', hex: '#B87352', hi: '#F8D4C0', lo: '#5C311C' },
  { id: 'black', label: '블랙', hex: '#23262C', hi: '#646B76', lo: '#090A0D' }
];

const CUSTOM_COLORS_KEY = 'blossom_lead_custom_colors_v2';

const DEFAULT_WORKSHOP_STEPS = [
  '아크릴/유리 보호필름 제거 후 알코올 스왑으로 표면 탈지',
  '컬러 시트지를 도안 경계보다 +1.5mm 여유 있게 재단해 뒷면 부착',
  '헤라로 중앙에서 바깥쪽으로 밀어 미세 기포 제거',
  '타임라인 순서(01 → 끝)대로 앞면에 납선 테이프 시공 및 교차점 45° 마감',
  '본폴더로 납선 밀착 압착 후 O링·체인 등 부자재 체결'
];

// ============================================================================
// [1] 이미지 여백 자동 크롭 (실제 도안이 캔버스를 꽉 채우도록!)
// ============================================================================
function cropImageWhitespace(img, padRatio = 0.045) {
  const sw = img.naturalWidth || img.width || 1;
  const sh = img.naturalHeight || img.height || 1;
  const scanMax = 420;
  const sc = Math.min(1, scanMax / Math.max(sw, sh));
  const w = Math.max(16, Math.round(sw * sc));
  const h = Math.max(16, Math.round(sh * sc));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      if (d[p + 3] > 28 && lum < 238) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { canvas: c, cropNorm: { x: 0, y: 0, w: 1, h: 1 }, width: sw, height: sh, img };
  }

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const padX = Math.max(4, Math.round(bw * padRatio));
  const padY = Math.max(4, Math.round(bh * padRatio));

  const sx = Math.max(0, Math.floor(((minX - padX) / w) * sw));
  const sy = Math.max(0, Math.floor(((minY - padY) / h) * sh));
  const ex = Math.min(sw, Math.ceil(((maxX + padX + 1) / w) * sw));
  const ey = Math.min(sh, Math.ceil(((maxY + padY + 1) / h) * sh));
  const cw = Math.max(16, ex - sx);
  const ch = Math.max(16, ey - sy);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  octx.fillStyle = '#FFFFFF';
  octx.fillRect(0, 0, cw, ch);
  octx.drawImage(img, sx, sy, cw, ch, 0, 0, cw, ch);

  return {
    dataUrl: out.toDataURL('image/png'),
    cropNorm: { x: sx / sw, y: sy / sh, w: cw / sw, h: ch / sh },
    width: cw,
    height: ch
  };
}

// ============================================================================
// [2] 초정밀 720px Exact 2D EDT + Structure Tensor 방향장 + One-Euro 손떨림 제거 + 흰틈 점프 방지 커널
// ============================================================================
class OneEuroFilter2D {
  constructor(minCutoff = 1.65, beta = 0.018, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.xPrev = null;
    this.yPrev = null;
    this.dxPrev = 0;
    this.dyPrev = 0;
    this.tPrev = 0;
  }
  reset(x, y, tMs) {
    this.xPrev = x;
    this.yPrev = y;
    this.dxPrev = 0;
    this.dyPrev = 0;
    this.tPrev = tMs;
  }
  _alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * Math.max(0.001, cutoff));
    return 1 / (1 + tau / Math.max(0.001, dt));
  }
  filter(x, y, tMs) {
    if (this.xPrev === null) {
      this.reset(x, y, tMs);
      return { x, y };
    }
    const dt = Math.max(0.004, Math.min(0.08, (tMs - this.tPrev) / 1000));
    this.tPrev = tMs;
    const dx = (x - this.xPrev) / dt;
    const dy = (y - this.yPrev) / dt;
    const ad = this._alpha(this.dCutoff, dt);
    const edx = ad * dx + (1 - ad) * this.dxPrev;
    const edy = ad * dy + (1 - ad) * this.dyPrev;
    this.dxPrev = edx;
    this.dyPrev = edy;
    const speed = Math.hypot(edx, edy);
    const cutoff = this.minCutoff + this.beta * speed;
    const a = this._alpha(cutoff, dt);
    const fx = a * x + (1 - a) * this.xPrev;
    const fy = a * y + (1 - a) * this.yPrev;
    this.xPrev = fx;
    this.yPrev = fy;
    return { x: fx, y: fy };
  }
}

function edt1dSq(f, n, out) {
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

function buildPrecisionLineField(img, maxSide = 720) {
  const sw = img.naturalWidth || img.width || 1;
  const sh = img.naturalHeight || img.height || 1;
  const sc = Math.min(1, maxSide / Math.max(1, sw, sh));
  const w = Math.max(64, Math.round(sw * sc));
  const h = Math.max(64, Math.round(sh * sc));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;

  // 1) 적응형 어두운 선 마스크 + 그레이스케일 맵
  const mask = new Uint8Array(w * h);
  const gray = new Float32Array(w * h);
  const darkness = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const lum = d[p + 3] < 40 ? 255 : (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
    gray[i] = lum;
    if (lum < 182) {
      mask[i] = 1;
      darkness[i] = (255 - lum) / 255;
    }
  }

  // 2) Exact 2D Euclidean Distance Transform (배경으로부터 검은 선 내부 정중앙까지의 진짜 유클리드 반경!)
  const INF = 1e10;
  const grid = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) grid[i] = mask[i] ? INF : 0;

  const colIn = new Float32Array(h);
  const colOut = new Float32Array(h);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) colIn[y] = grid[y * w + x];
    edt1dSq(colIn, h, colOut);
    for (let y = 0; y < h; y++) grid[y * w + x] = colOut[y];
  }
  const rowIn = new Float32Array(w);
  const rowOut = new Float32Array(w);
  const ridge = new Float32Array(w * h);
  const ridgeSamples = [];
  for (let y = 0; y < h; y++) {
    const off = y * w;
    for (let x = 0; x < w; x++) rowIn[x] = grid[off + x];
    edt1dSq(rowIn, w, rowOut);
    for (let x = 0; x < w; x++) {
      if (mask[off + x]) {
        const r = Math.sqrt(Math.max(0, rowOut[x]));
        ridge[off + x] = r;
        if ((x + y) % 5 === 0) ridgeSamples.push(r);
      }
    }
  }
  ridgeSamples.sort((a, b) => a - b);
  const medianRadius = ridgeSamples.length ? Math.max(1.2, ridgeSamples[Math.floor(ridgeSamples.length * 0.65)]) : 2.5;

  // 3) Structure Tensor 지역 방향장 (각 검은 픽셀이 어느 방향 선분인지 계산 — 교차점에서 직진 고정 핵심!)
  const gxMap = new Float32Array(w * h);
  const gyMap = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    const off = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = off + x;
      if (!mask[idx]) continue;
      gxMap[idx] = -gray[idx - w - 1] - 2 * gray[idx - 1] - gray[idx + w - 1] + gray[idx - w + 1] + 2 * gray[idx + 1] + gray[idx + w + 1];
      gyMap[idx] = -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] + gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];
    }
  }

  const tanX = new Float32Array(w * h);
  const tanY = new Float32Array(w * h);
  const aniso = new Float32Array(w * h);
  const score = new Float32Array(w * h);

  for (let y = 2; y < h - 2; y++) {
    const off = y * w;
    for (let x = 2; x < w - 2; x++) {
      const idx = off + x;
      if (!mask[idx]) continue;
      // 국소 3x3 Structure Tensor (Jxx, Jxy, Jyy)
      let jxx = 0, jxy = 0, jyy = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const roff = (y + dy) * w;
        for (let dx = -1; dx <= 1; dx++) {
          const gxi = gxMap[roff + x + dx];
          const gyi = gyMap[roff + x + dx];
          jxx += gxi * gxi;
          jxy += gxi * gyi;
          jyy += gyi * gyi;
        }
      }
      const tr = jxx + jyy;
      const diff = jxx - jyy;
      const root = Math.hypot(diff, 2 * jxy);
      const l1 = (tr + root) * 0.5;
      const l2 = Math.max(0, (tr - root) * 0.5);
      // 최소 고유값 고유벡터 = 검은 선의 진행 방향(Tangent)
      const angle = 0.5 * Math.atan2(2 * jxy, diff) + Math.PI * 0.5;
      tanX[idx] = Math.cos(angle);
      tanY[idx] = Math.sin(angle);
      aniso[idx] = l1 > 10 ? (l1 - l2) / (l1 + l2 + 1e-4) : 0;

      // 국소 극대(정중앙 능선) 보너스: 좌우/상하보다 ridge가 높거나 같으면 중심선!
      const r0 = ridge[idx];
      const isLocalRidge =
        (r0 >= ridge[idx - 1] && r0 >= ridge[idx + 1]) ||
        (r0 >= ridge[idx - w] && r0 >= ridge[idx + w]);
      score[idx] = r0 * 2.1 + darkness[idx] * 1.1 + (isLocalRidge ? 1.6 : 0);
    }
  }

  return { w, h, mask, ridge, score, tanX, tanY, aniso, medianRadius };
}

// 두 픽셀 사이에 흰색 공백 틈이 있는지 검사 (인접한 평행 외곽선으로 튕김 원천 차단!)
function hasWhiteGapBetween(ax, ay, bx, by, field) {
  const { w, h, mask } = field;
  const dist = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(2, Math.ceil(dist * 1.5));
  let consecutiveWhite = 0;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.max(0, Math.min(w - 1, Math.round(ax + (bx - ax) * t)));
    const y = Math.max(0, Math.min(h - 1, Math.round(ay + (by - ay) * t)));
    if (!mask[y * w + x]) {
      consecutiveWhite++;
      if (consecutiveWhite >= 2) return true;
    } else {
      consecutiveWhite = 0;
    }
  }
  return false;
}

// 3x3 가중 무게중심으로 서브픽셀 정중앙 좌표 계산 (픽셀 계단현상 0%!)
function subpixelCenter(bx, by, field, boardW, boardH) {
  const { w, h, mask, score } = field;
  let sw = 0, sx = 0, sy = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const y = by + dy;
    if (y < 0 || y >= h) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const x = bx + dx;
      if (x < 0 || x >= w) continue;
      const idx = y * w + x;
      if (!mask[idx]) continue;
      const wt = Math.max(0.1, score[idx]);
      sw += wt;
      sx += x * wt;
      sy += y * wt;
    }
  }
  const fx = sw > 0 ? sx / sw : bx;
  const fy = sw > 0 ? sy / sw : by;
  return { x: (fx / w) * boardW, y: (fy / h) * boardH };
}

function snapPointToLineCenter(ptMm, field, boardW, boardH, searchRadPx = 10, refPtMm = null, prefDir = null, forbidWhiteJump = false) {
  if (!field) return { pt: ptMm, snapped: false };
  const { w, h, mask, score, tanX, tanY, aniso } = field;
  const gx0 = Math.round((ptMm.x / Math.max(1, boardW)) * w);
  const gy0 = Math.round((ptMm.y / Math.max(1, boardH)) * h);
  const hasRef = refPtMm && prefDir && Math.hypot(prefDir.x, prefDir.y) > 0.1;
  const rLen = hasRef ? Math.hypot(prefDir.x, prefDir.y) : 1;
  const rdx = hasRef ? prefDir.x / rLen : 0;
  const rdy = hasRef ? prefDir.y / rLen : 0;
  const refGx = hasRef ? Math.max(0, Math.min(w - 1, Math.round((refPtMm.x / Math.max(1, boardW)) * w))) : 0;
  const refGy = hasRef ? Math.max(0, Math.min(h - 1, Math.round((refPtMm.y / Math.max(1, boardH)) * h))) : 0;
  const refIsBlack = hasRef && mask[refGy * w + refGx] === 1;

  let bestScore = -1e9;
  let bx = -1;
  let by = -1;
  for (let dy = -searchRadPx; dy <= searchRadPx; dy++) {
    const y = gy0 + dy;
    if (y < 0 || y >= h) continue;
    for (let dx = -searchRadPx; dx <= searchRadPx; dx++) {
      const x = gx0 + dx;
      if (x < 0 || x >= w) continue;
      const idx = y * w + x;
      if (!mask[idx]) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > searchRadPx) continue;

      // 흰색 공백 너머의 평행선으로 점프 금지!
      if (forbidWhiteJump && refIsBlack && Math.hypot(x - refGx, y - refGy) > 2.5) {
        if (hasWhiteGapBetween(refGx, refGy, x, y, field)) continue;
      }

      let dirBonus = 0;
      let tensorBonus = 0;
      if (hasRef) {
        const vx = x - refGx;
        const vy = y - refGy;
        const vl = Math.hypot(vx, vy);
        if (vl > 1.2) {
          const dot = (vx / vl) * rdx + (vy / vl) * rdy;
          dirBonus = dot * 3.1;
        }
        // Structure Tensor 방향 일치 보너스 (교차하는 수직선 배제, 그리던 선 유지!)
        const align = Math.abs(tanX[idx] * rdx + tanY[idx] * rdy);
        tensorBonus = (align - 0.5) * 3.2 * aniso[idx];
      }

      const val = score[idx] * 1.9 - dist * 0.95 + dirBonus + tensorBonus;
      if (val > bestScore) {
        bestScore = val;
        bx = x;
        by = y;
      }
    }
  }
  if (bx < 0) return { pt: ptMm, snapped: false };
  return {
    pt: subpixelCenter(bx, by, field, boardW, boardH),
    snapped: true
  };
}

// 교차·겹침 구간 Structure-Tensor + 직진 복도 중심선 추적 (겹친 선 안 틀어짐!)
function traceRidgeSegment(aMm, bMm, field, boardW, boardH, prevDir = null) {
  if (!field) return [bMm];
  const { w, h, mask, score, tanX, tanY, aniso } = field;
  const ax = Math.max(0, Math.min(w - 1, Math.round((aMm.x / boardW) * w)));
  const ay = Math.max(0, Math.min(h - 1, Math.round((aMm.y / boardH) * h)));
  const bx = Math.max(0, Math.min(w - 1, Math.round((bMm.x / boardW) * w)));
  const by = Math.max(0, Math.min(h - 1, Math.round((bMm.y / boardH) * h)));
  const distPx = Math.hypot(bx - ax, by - ay);
  if (distPx < 2.2 || distPx > 64 || !mask[ay * w + ax] || !mask[by * w + bx]) {
    return [bMm];
  }

  const pad = 7;
  const minX = Math.max(0, Math.min(ax, bx) - pad);
  const maxX = Math.min(w - 1, Math.max(ax, bx) + pad);
  const minY = Math.max(0, Math.min(ay, by) - pad);
  const maxY = Math.min(h - 1, Math.max(ay, by) + pad);

  const visited = new Map();
  const parent = new Map();
  const startKey = ay * w + ax;
  const endKey = by * w + bx;
  const queue = [{ k: startKey, cost: 0 }];
  visited.set(startKey, 0);

  const dirs = [
    [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
    [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]
  ];

  const dragDx = (bx - ax) / Math.max(1e-5, distPx);
  const dragDy = (by - ay) / Math.max(1e-5, distPx);
  const hasPrev = prevDir && Math.hypot(prevDir.x, prevDir.y) > 0.1;
  const pLen = hasPrev ? Math.hypot(prevDir.x, prevDir.y) : 1;
  let cdx = hasPrev ? (prevDir.x / pLen) * 0.62 + dragDx * 0.38 : dragDx;
  let cdy = hasPrev ? (prevDir.y / pLen) * 0.62 + dragDy * 0.38 : dragDy;
  const cl = Math.hypot(cdx, cdy) || 1;
  cdx /= cl; cdy /= cl;

  let found = false;
  let guard = 0;
  while (queue.length > 0 && guard++ < 950) {
    let bestI = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].cost < queue[bestI].cost) bestI = i;
    }
    const cur = queue.splice(bestI, 1)[0];
    if (cur.k === endKey) { found = true; break; }

    const cx = cur.k % w;
    const cy = (cur.k - cx) / w;
    for (let d = 0; d < 8; d++) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
      const nk = ny * w + nx;
      if (!mask[nk]) continue;
      const ridgeCost = 1 / (1 + score[nk] * 0.55);
      const sLen = dirs[d][2];
      const dot = (dirs[d][0] / sLen) * cdx + (dirs[d][1] / sLen) * cdy;
      const dirPenalty = dot < 0.28 ? 2.4 : dot < 0.58 ? 0.65 : 0;
      const tensorAlign = Math.abs(tanX[nk] * cdx + tanY[nk] * cdy);
      const tensorPenalty = (1 - tensorAlign) * 0.9 * aniso[nk];
      const nCost = cur.cost + sLen * (0.38 + ridgeCost + dirPenalty + tensorPenalty);
      if (!visited.has(nk) || nCost < visited.get(nk)) {
        visited.set(nk, nCost);
        parent.set(nk, cur.k);
        queue.push({ k: nk, cost: nCost });
      }
    }
  }

  if (!found) return [bMm];
  const pathKeys = [];
  let cur = endKey;
  while (cur !== undefined && cur !== startKey) {
    pathKeys.push(cur);
    cur = parent.get(cur);
  }
  pathKeys.reverse();
  if (pathKeys.length > distPx * 1.75 + 4) return [bMm];
  return pathKeys.map((k) => {
    const x = k % w;
    const y = (k - x) / w;
    return subpixelCenter(x, y, field, boardW, boardH);
  });
}

// 균일 간격(mm) 리샘플링 — 애니메이션 속도 균일화 & 매끄러운 곡선 보정의 기반!
function resamplePolylineUniform(pts, spacingMm = 1.4) {
  if (!pts || pts.length < 2) return pts || [];
  const total = polyLenMm(pts);
  if (total < spacingMm * 1.5) return [pts[0], pts[pts.length - 1]];
  const count = Math.max(2, Math.round(total / spacingMm));
  const out = [{ x: pts[0].x, y: pts[0].y }];
  let segIdx = 0;
  let segAcc = 0;
  let segLen = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);

  for (let i = 1; i < count; i++) {
    const target = (i / count) * total;
    while (segIdx < pts.length - 2 && segAcc + segLen < target) {
      segAcc += segLen;
      segIdx++;
      segLen = Math.hypot(pts[segIdx + 1].x - pts[segIdx].x, pts[segIdx + 1].y - pts[segIdx].y);
    }
    const r = segLen > 1e-6 ? Math.max(0, Math.min(1, (target - segAcc) / segLen)) : 0;
    out.push({
      x: pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * r,
      y: pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * r
    });
  }
  out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out;
}

// [3] 지오메트리 & 정밀 접합·겹침제거·체인통합 엔진 (어그러짐 0%!)
// ============================================================================
function polyLenMm(pts = []) {
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    sum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return sum;
}

function distPtSeg(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return { d: Math.hypot(p.x - a.x, p.y - a.y), t: 0, proj: { x: a.x, y: a.y } };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { d: Math.hypot(p.x - proj.x, p.y - proj.y), t, proj };
}

function distPtToPolyline(p, pts = []) {
  let best = { d: Infinity, segIdx: -1, t: 0, proj: p };
  for (let i = 0; i < pts.length - 1; i++) {
    const r = distPtSeg(p, pts[i], pts[i + 1]);
    if (r.d < best.d) {
      best = { d: r.d, segIdx: i, t: r.t, proj: r.proj };
    }
  }
  return best;
}

function rdpPoints(pts, eps = 0.65) {
  if (!pts || pts.length <= 2) return pts || [];
  let maxD = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const t = Math.max(0, Math.min(1, ((pts[i].x - a.x) * dx + (pts[i].y - a.y) * dy) / l2));
    const d = Math.hypot(pts[i].x - (a.x + t * dx), pts[i].y - (a.y + t * dy));
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD > eps) {
    const left = rdpPoints(pts.slice(0, idx + 1), eps);
    const right = rdpPoints(pts.slice(idx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [a, b];
}

// 끝점을 고정(pin)하면서 내부 곡선만 매끄럽게 만드는 Chaikin 보정
function chaikinPinned(pts, passes = 2, cornerAngleDeg = 112) {
  if (!pts || pts.length < 3) return pts || [];
  let cur = pts.map((p) => ({ x: p.x, y: p.y }));
  for (let pass = 0; pass < passes; pass++) {
    const nxt = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const prev = cur[i - 1];
      const p = cur[i];
      const next = cur[i + 1];
      const v1x = prev.x - p.x;
      const v1y = prev.y - p.y;
      const v2x = next.x - p.x;
      const v2y = next.y - p.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      let isSharp = false;
      if (l1 > 0.3 && l2 > 0.3) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        const deg = (Math.acos(dot) * 180) / Math.PI;
        if (deg < cornerAngleDeg) isSharp = true;
      }
      if (isSharp) {
        nxt.push(p);
      } else {
        nxt.push({ x: prev.x * 0.25 + p.x * 0.75, y: prev.y * 0.25 + p.y * 0.75 });
        nxt.push({ x: p.x * 0.75 + next.x * 0.25, y: p.y * 0.75 + next.y * 0.25 });
      }
    }
    nxt.push(cur[cur.length - 1]);
    cur = nxt;
  }
  return cur;
}

// 스트로크 시작/끝 미세 갈고리(1.8mm 이내 급회전) 제거
function trimMicroHooks(pts, keepStart = false, keepEnd = false) {
  let out = pts.slice();
  const isHook = (a, b, c) => {
    if (Math.hypot(b.x - a.x, b.y - a.y) > 2.4) return false;
    const v1x = a.x - b.x, v1y = a.y - b.y;
    const v2x = c.x - b.x, v2y = c.y - b.y;
    const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
    if (l1 < 0.05 || l2 < 0.05) return true;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    return (Math.acos(dot) * 180) / Math.PI < 58;
  };
  if (!keepStart) {
    while (out.length > 3 && isHook(out[0], out[1], out[2])) out.shift();
  }
  if (!keepEnd) {
    while (out.length > 3 && isHook(out[out.length - 1], out[out.length - 2], out[out.length - 3])) out.pop();
  }
  return out;
}

// 기존 그려진 선과 앞/뒤가 중복 겹침될 때 깔끔하게 접합점까지만 트리밍
function trimRedundantOverlap(newPts, existingLines, overlapTolMm = 1.4) {
  const vis = existingLines.filter((l) => !l.hidden && l.points?.length >= 2);
  if (!vis.length || newPts.length < 4) return { pts: newPts, trimmedCount: 0 };

  const nearInfo = (pt) => {
    let best = { d: Infinity, proj: pt };
    for (let i = 0; i < vis.length; i++) {
      const r = distPtToPolyline(pt, vis[i].points);
      if (r.d < best.d) best = r;
    }
    return best;
  };

  let startIdx = 0;
  while (startIdx < newPts.length - 3 && nearInfo(newPts[startIdx]).d < overlapTolMm && nearInfo(newPts[startIdx + 1]).d < overlapTolMm) {
    startIdx++;
  }
  let endIdx = newPts.length - 1;
  while (endIdx > startIdx + 2 && nearInfo(newPts[endIdx]).d < overlapTolMm && nearInfo(newPts[endIdx - 1]).d < overlapTolMm) {
    endIdx--;
  }

  const trimmedCount = startIdx + (newPts.length - 1 - endIdx);
  if (trimmedCount === 0) return { pts: newPts, trimmedCount: 0 };
  const candidate = newPts.slice(startIdx, endIdx + 1);
  if (polyLenMm(candidate) < 3.5) return { pts: newPts, trimmedCount: 0 };

  // 접합점 끝을 기존 선 정중앙 좌표에 정확히 고정
  const sSnap = nearInfo(candidate[0]);
  if (sSnap.d < overlapTolMm * 2.2) candidate[0] = { x: sSnap.proj.x, y: sSnap.proj.y };
  const eSnap = nearInfo(candidate[candidate.length - 1]);
  if (eSnap.d < overlapTolMm * 2.2) candidate[candidate.length - 1] = { x: eSnap.proj.x, y: eSnap.proj.y };
  return { pts: candidate, trimmedCount };
}

// 특정 선의 특정 구간(segIdx)에 정점 삽입 (T-접합 시 양쪽 선이 정확한 동일 정점 공유)
function insertVertexIfNeeded(pts, segIdx, pt, minGapMm = 0.35) {
  if (segIdx < 0 || segIdx >= pts.length - 1) return pts;
  const a = pts[segIdx];
  const b = pts[segIdx + 1];
  if (Math.hypot(pt.x - a.x, pt.y - a.y) < minGapMm || Math.hypot(pt.x - b.x, pt.y - b.y) < minGapMm) {
    return pts;
  }
  const copy = pts.slice();
  copy.splice(segIdx + 1, 0, { x: pt.x, y: pt.y });
  return copy;
}

// 모든 선분의 끝점 & T-접합을 일괄 용접 (Auto-Weld) — 먼저 그려진 선 좌표를 기준(anchor)으로 고정!
function weldAllSegments(lines, weldTolMm = 3.8) {
  let out = lines.map((l) => ({ ...l, points: (l.points || []).map((p) => ({ x: p.x, y: p.y })) }));
  let weldedCount = 0;

  // 1) 끝점 ↔ 끝점 용접 (선 순서 기준: i < j 이면 i번 선 좌표를 앵커로 유지)
  for (let i = 0; i < out.length; i++) {
    if (out[i].hidden || out[i].points.length < 2) continue;
    const anchors = [out[i].points[0], out[i].points[out[i].points.length - 1]];
    for (let j = i + 1; j < out.length; j++) {
      if (out[j].hidden || out[j].points.length < 2) continue;
      const pj = out[j].points;
      const endIndices = [0, pj.length - 1];
      endIndices.forEach((ei) => {
        anchors.forEach((anc) => {
          const d = Math.hypot(pj[ei].x - anc.x, pj[ei].y - anc.y);
          if (d > 0.05 && d <= weldTolMm) {
            pj[ei] = { x: anc.x, y: anc.y };
            weldedCount++;
          }
        });
      });
    }
  }

  // 2) 남은 끝점 ↔ 다른 선의 내부 T-접합 용접 + 타깃 선 정점 공유 삽입
  for (let j = 0; j < out.length; j++) {
    if (out[j].hidden || out[j].points.length < 2) continue;
    const pj = out[j].points;
    [0, pj.length - 1].forEach((ei) => {
      const ep = pj[ei];
      // 이미 다른 끝점과 딱 맞붙어 있으면 스킵
      const alreadyJoined = out.some((other, oi) => {
        if (oi === j || other.hidden || other.points.length < 2) return false;
        const op = other.points;
        return Math.hypot(ep.x - op[0].x, ep.y - op[0].y) < 0.25 ||
          Math.hypot(ep.x - op[op.length - 1].x, ep.y - op[op.length - 1].y) < 0.25;
      });
      if (alreadyJoined) return;

      let best = { d: weldTolMm * 0.85, oi: -1, segIdx: -1, proj: null };
      for (let oi = 0; oi < out.length; oi++) {
        if (oi === j || out[oi].hidden || out[oi].points.length < 2) continue;
        const r = distPtToPolyline(ep, out[oi].points);
        if (r.d > 0.08 && r.d < best.d) {
          best = { d: r.d, oi, segIdx: r.segIdx, proj: r.proj };
        }
      }
      if (best.oi >= 0 && best.proj) {
        pj[ei] = { x: best.proj.x, y: best.proj.y };
        out[best.oi].points = insertVertexIfNeeded(out[best.oi].points, best.segIdx, best.proj);
        weldedCount++;
      }
    });
  }

  return { lines: out, weldedCount };
}

// 접합부 탐색: 연결 완료(●) & 거의 닿은 미세 틈(경고) 구분
function detectNetworkJunctions(lines) {
  const vis = lines.filter((l) => !l.hidden && l.points?.length >= 2);
  const buckets = new Map();
  const addNode = (pt, lineIdx, isEnd) => {
    const key = `${Math.round(pt.x * 0.8)},${Math.round(pt.y * 0.8)}`;
    if (!buckets.has(key)) buckets.set(key, { x: pt.x, y: pt.y, count: 0, endCount: 0, lines: new Set() });
    const b = buckets.get(key);
    b.lines.add(lineIdx);
    b.count++;
    if (isEnd) b.endCount++;
  };

  vis.forEach((sl, li) => {
    const pts = sl.points;
    addNode(pts[0], li, true);
    addNode(pts[pts.length - 1], li, true);
  });

  // T-접합 (한 선의 끝점이 다른 선의 내부에 닿음)
  vis.forEach((sl, li) => {
    [sl.points[0], sl.points[sl.points.length - 1]].forEach((ep) => {
      for (let oi = 0; oi < vis.length; oi++) {
        if (oi === li) continue;
        const r = distPtToPolyline(ep, vis[oi].points);
        if (r.d < 1.1) {
          addNode(ep, oi, false);
        }
      }
    });
  });

  const joined = [];
  buckets.forEach((b) => {
    if (b.lines.size >= 2) joined.push({ x: b.x, y: b.y, degree: b.lines.size });
  });

  // 진짜 미세 틈만 정확히 탐지 (1.0mm ~ 2.8mm, 관련 없는 평행 외곽선 오탐 제거!)
  const nearGaps = [];
  for (let i = 0; i < vis.length; i++) {
    [vis[i].points[0], vis[i].points[vis[i].points.length - 1]].forEach((ep) => {
      for (let j = i + 1; j < vis.length; j++) {
        const r = distPtToPolyline(ep, vis[j].points);
        if (r.d >= 1.0 && r.d <= 2.8) {
          nearGaps.push({ x: (ep.x + r.proj.x) / 2, y: (ep.y + r.proj.y) / 2, gapMm: r.d });
        }
      }
    });
  }
  return { joined, nearGaps };
}

// 두 연결 선분을 방향 자동 반전 + 이음새 국소 스무딩으로 단 하나의 매끄러운 곡선으로 통합!
function mergeTwoLinePoints(ptsA, ptsB, tolMm = 6.0) {
  if (!ptsA?.length || !ptsB?.length) return null;
  const aS = ptsA[0], aE = ptsA[ptsA.length - 1];
  const bS = ptsB[0], bE = ptsB[ptsB.length - 1];
  const cands = [
    { d: Math.hypot(aE.x - bS.x, aE.y - bS.y), revA: false, revB: false },
    { d: Math.hypot(aE.x - bE.x, aE.y - bE.y), revA: false, revB: true },
    { d: Math.hypot(aS.x - bS.x, aS.y - bS.y), revA: true, revB: false },
    { d: Math.hypot(aS.x - bE.x, aS.y - bE.y), revA: true, revB: true }
  ].sort((x, y) => x.d - y.d);
  if (cands[0].d > tolMm) return null;

  const A = cands[0].revA ? ptsA.slice().reverse() : ptsA.slice();
  const B = cands[0].revB ? ptsB.slice().reverse() : ptsB.slice();
  const seamIdx = A.length - 1;
  const midSeam = { x: (A[seamIdx].x + B[0].x) / 2, y: (A[seamIdx].y + B[0].y) / 2 };
  const joined = [...A.slice(0, seamIdx), midSeam, ...B.slice(1)];

  // 이음새 전후 3개 정점만 국소 부드럽게 보정 (먼 도안 곡선 틀어짐 0%)
  for (let pass = 0; pass < 2; pass++) {
    for (let k = Math.max(1, seamIdx - 2); k <= Math.min(joined.length - 2, seamIdx + 2); k++) {
      joined[k] = {
        x: joined[k - 1].x * 0.25 + joined[k].x * 0.5 + joined[k + 1].x * 0.25,
        y: joined[k - 1].y * 0.25 + joined[k].y * 0.5 + joined[k + 1].y * 0.25
      };
    }
  }
  return joined;
}

// 겹치지 않는 스마트 캡슐 배지 위치 계산 (접합부/타 배지 자동 회피!)
function computeSmartBadgePos(pts, existingBadges = [], junctions = []) {
  if (!pts || pts.length < 2) return { x: 0, y: 0 };
  const candidatesFracs = [0.22, 0.35, 0.5, 0.14, 0.65, 0.82];
  let best = { x: pts[0].x, y: pts[0].y };
  let bestScore = -1e9;

  const totalLen = polyLenMm(pts);
  const offsetDist = Math.min(9.5, Math.max(5.5, totalLen * 0.14));

  const ptAtFrac = (f) => {
    const target = totalLen * f;
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (acc + l >= target || i === pts.length - 1) {
        const r = l > 1e-6 ? Math.max(0, Math.min(1, (target - acc) / l)) : 0;
        const px = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * r;
        const py = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * r;
        const tx = (pts[i].x - pts[i - 1].x) / Math.max(1e-5, l);
        const ty = (pts[i].y - pts[i - 1].y) / Math.max(1e-5, l);
        return { px, py, nx: -ty, ny: tx };
      }
      acc += l;
    }
    return { px: pts[0].x, py: pts[0].y, nx: 0, ny: -1 };
  };

  for (const f of candidatesFracs) {
    const { px, py, nx, ny } = ptAtFrac(f);
    for (const sign of [1, -1]) {
      const cx = px + nx * offsetDist * sign;
      const cy = py + ny * offsetDist * sign;
      let minDistBadge = 999;
      for (const b of existingBadges) {
        const d = Math.hypot(cx - b.x, cy - b.y);
        if (d < minDistBadge) minDistBadge = d;
      }
      let minDistJunc = 999;
      for (const j of junctions) {
        const d = Math.hypot(cx - j.x, cy - j.y);
        if (d < minDistJunc) minDistJunc = d;
      }
      const sc = Math.min(24, minDistBadge) * 1.6 + Math.min(18, minDistJunc) * 1.1 - Math.abs(f - 0.25) * 4;
      if (sc > bestScore) {
        bestScore = sc;
        best = { x: cx, y: cy };
      }
    }
  }
  return best;
}

// ============================================================================
// [4] 통합 다중 패스(Multi-Pass) 무결점 납선 렌더러
//     (편집 · 프리뷰 시뮬 · 16:9/9:16 영상 · A4 유인물 모두 동일한 이음새 없는 품질!)
// ============================================================================
function drawChevron(ctx, x, y, angle, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.72, -size * 0.7);
  ctx.lineTo(-size * 0.34, 0);
  ctx.lineTo(-size * 0.72, size * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function getPartialPolyline(pts, frac) {
  if (!pts || pts.length < 2 || frac <= 0) return [];
  if (frac >= 0.999) return pts;
  const lens = [];
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    lens.push(l);
    sum += l;
  }
  const target = sum * frac;
  const out = [pts[0]];
  let acc = 0;
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] <= target) {
      out.push(pts[i + 1]);
      acc += lens[i];
    } else {
      const r = lens[i] > 1e-6 ? (target - acc) / lens[i] : 0;
      out.push({
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * r,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * r
      });
      break;
    }
  }
  return out;
}

function strokePolylinePath(ctx, pts, ox, oy, sc) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(ox + pts[0].x * sc, oy + pts[0].y * sc);
  if (pts.length === 2) {
    ctx.lineTo(ox + pts[1].x * sc, oy + pts[1].y * sc);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(ox + pts[i].x * sc, oy + pts[i].y * sc, ox + mx * sc, oy + my * sc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(ox + last.x * sc, oy + last.y * sc);
  }
  ctx.stroke();
}

function renderUnifiedLeadlineNetwork(ctx, drawItems, opts = {}) {
  const {
    ox = 0,
    oy = 0,
    sc = 1,
    strokePx = 6,
    renderStyle = 'color', // 'color' | 'metallic'
    leadFinish = LEAD_FINISHES[0],
    selectedId = '',
    hoveredId = '',
    showArrows = true,
    showBadges = true,
    showJoints = true,
    junctions = { joined: [], nearGaps: [] },
    isLightBackdrop = true
  } = opts;

  if (!drawItems.length) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // PASS 0: 선택/호버 소프트 글로우
  drawItems.forEach(({ sl, pts, isCurrent }) => {
    if (pts.length < 2) return;
    if (isCurrent || sl.id === selectedId || sl.id === hoveredId) {
      ctx.save();
      ctx.strokeStyle = renderStyle === 'metallic' ? leadFinish.hi : sl.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = strokePx + 9;
      strokePolylinePath(ctx, pts, ox, oy, sc);
      ctx.restore();
    }
  });

  // PASS 1: 모든 선의 통합 하단 섀도우/케이싱 (교차점마다 잘리는 현상 0%!)
  if (renderStyle === 'metallic') {
    ctx.save();
    ctx.shadowColor = isLightBackdrop ? 'rgba(15,23,42,0.34)' : 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = Math.max(3, strokePx * 0.7);
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = leadFinish.lo;
    ctx.lineWidth = strokePx + 2.4;
    drawItems.forEach(({ pts }) => strokePolylinePath(ctx, pts, ox, oy, sc));
    ctx.restore();
  } else {
    ctx.save();
    ctx.strokeStyle = isLightBackdrop ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.72)';
    ctx.lineWidth = strokePx + 2.6;
    drawItems.forEach(({ pts }) => strokePolylinePath(ctx, pts, ox, oy, sc));
    ctx.restore();
  }

  // PASS 2: 모든 선의 중심 코어 (Round Cap & 동일 정점 공유로 이음새 없이 하나로 융합!)
  if (renderStyle === 'metallic') {
    ctx.strokeStyle = leadFinish.hex;
    ctx.lineWidth = strokePx * 0.92;
    drawItems.forEach(({ pts }) => strokePolylinePath(ctx, pts, ox, oy, sc));
  } else {
    drawItems.forEach(({ sl, pts }) => {
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = sl.id === selectedId ? strokePx + 1.0 : strokePx;
      strokePolylinePath(ctx, pts, ox, oy, sc);
    });
  }

  // PASS 3: 메탈릭 실물 모드 상단 광택 하이라이트 능선
  if (renderStyle === 'metallic') {
    ctx.save();
    ctx.strokeStyle = leadFinish.hi;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = Math.max(1.1, strokePx * 0.28);
    drawItems.forEach(({ pts }) => strokePolylinePath(ctx, pts, ox - 0.6, oy - 0.7, sc));
    ctx.restore();
  }

  // PASS 4: 접합점(●) & 미세 틈 경고(!) 마커
  if (showJoints) {
    (junctions.joined || []).forEach((jn) => {
      const jx = ox + jn.x * sc;
      const jy = oy + jn.y * sc;
      ctx.save();
      ctx.fillStyle = renderStyle === 'metallic' ? leadFinish.hi : '#10B981';
      ctx.strokeStyle = renderStyle === 'metallic' ? leadFinish.lo : '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(jx, jy, Math.max(3.2, strokePx * 0.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    (junctions.nearGaps || []).forEach((gp) => {
      const gx = ox + gp.x * sc;
      const gy = oy + gp.y * sc;
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.arc(gx, gy, 7.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  // PASS 5: 진행 방향 쉐브론(▸) — 끝 접합부를 덮지 않도록 선의 ~74% 지점에 깔끔하게 배치!
  if (showArrows) {
    drawItems.forEach(({ sl, pts, frac }) => {
      if (pts.length < 2) return;
      const col = renderStyle === 'metallic' ? leadFinish.lo : sl.color;
      if (frac !== undefined && frac < 0.99) {
        // 애니메이션 진행 중에는 펜 끝 위치에 글로우 팁 표시
        const tip = pts[pts.length - 1];
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = renderStyle === 'metallic' ? leadFinish.hex : sl.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox + tip.x * sc, oy + tip.y * sc, Math.max(6.5, strokePx * 0.95), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const len = polyLenMm(pts);
        const f = len > 20 ? 0.72 : 0.54;
        const target = len * f;
        let acc = 0;
        for (let i = 1; i < pts.length; i++) {
          const slen = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          if (acc + slen >= target || i === pts.length - 1) {
            const r = slen > 1e-5 ? Math.max(0, Math.min(1, (target - acc) / slen)) : 0;
            const ax = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * r;
            const ay = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * r;
            const ang = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
            drawChevron(ctx, ox + ax * sc, oy + ay * sc, ang, Math.max(6, strokePx * 1.05), col);
            break;
          }
          acc += slen;
        }
      }
    });
  }

  // PASS 6: 비겹침 캡슐 번호 배지 (접합부를 가리지 않게 오프셋 + 얇은 지시선)
  if (showBadges) {
    drawItems.forEach(({ sl, seqNum, pts, isLive, frac }) => {
      if (isLive || !sl.labelPos || (frac !== undefined && frac < 0.35)) return;
      const lx = ox + sl.labelPos.x * sc;
      const ly = oy + sl.labelPos.y * sc;
      // 가장 가까운 선 위 점과 배지가 멀면 얇은 점선 리더 표시
      const near = distPtToPolyline(sl.labelPos, pts);
      if (near.d * sc > 18) {
        ctx.save();
        ctx.strokeStyle = renderStyle === 'metallic' ? leadFinish.hex : sl.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(ox + near.proj.x * sc, oy + near.proj.y * sc);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.restore();
      }
      const tag = `L${String(seqNum).padStart(2, '0')}`;
      const accentCol = renderStyle === 'metallic' ? leadFinish.hex : sl.color;
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = accentCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(lx - 17, ly - 10, 34, 20, 5);
      ctx.fill();
      ctx.stroke();
      // 좌측 컬러 액센트 바 (블라썸 건축 도면 태그 스타일)
      ctx.fillStyle = accentCol;
      ctx.beginPath();
      ctx.roundRect(lx - 16, ly - 9, 5, 18, [4, 0, 0, 4]);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = '900 9.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, lx + 2.5, ly + 0.5);
      ctx.restore();
    });
  }

  ctx.restore();
}

export default function BlossomGlassLeadOrderKit({
  title = '블라썸 글라스아트 도안',
  boardW = 160,
  boardH = 160,
  polylines = [],
  isDark = false,
  onNotify,
  onClose = null
}) {
  // 컨테이너 능동 리사이징 상태
  const rootRef = useRef(null);
  const canvasBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const videoCanvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const [rootW, setRootW] = useState(1280);
  const [boxPx, setBoxPx] = useState({ w: 720, h: 560 });

  // ★ 좌/우 슬라이드 패널 리사이징 (드래그 핸들 + 명시적 레인지 슬라이더 모두 지원!)
  const [leftW, setLeftW] = useState(236);
  const [rightW, setRightW] = useState(282);
  const [layoutPopoverOpen, setLayoutPopoverOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState(''); // '' | 'timeline' | 'inspector'
  const resizeDragRef = useRef(null);

  // 우측 인스펙터 탭
  const [rightTab, setRightTab] = useState('bom'); // 'bom' | 'handout' | 'video'

  // 도안 이미지 & 여백 자동 크롭 & 중심선 Ridge 필드
  const [rawImg, setRawImg] = useState(null);
  const [uploadedImg, setUploadedImg] = useState(null);
  const [uploadedName, setUploadedName] = useState('');
  const [autoCropEnabled, setAutoCropEnabled] = useState(true);
  const [lineField, setLineField] = useState(null);
  const [effBoardW, setEffBoardW] = useState(boardW || 160);
  const [effBoardH, setEffBoardH] = useState(boardH || 160);
  const [dimLocked, setDimLocked] = useState(true); // ★ 원본 도안 치수 잠금 (업로드 시 임의 변경 방지!)
  const [calibratePts, setCalibratePts] = useState([]); // 2점 실측 자 보정 포인트

  // ★ 캔버스 줌/팬 (능동형 100% 풀블리드)
  const [viewZoom, setViewZoom] = useState(1.0);
  const [viewPan, setViewPan] = useState({ x: 0, y: 0 });
  const panDragRef = useRef(null);
  const pinchRef = useRef(null);

  // ★ 편집 vs 프리뷰 시뮬레이션 모드
  const [canvasMode, setCanvasMode] = useState('edit'); // 'edit' | 'preview'
  const [previewStyle, setPreviewStyle] = useState('metallic'); // 'metallic' | 'color'
  const [previewBg, setPreviewBg] = useState('window'); // 'white' | 'window' | 'lightbox'
  const [leadFinishId, setLeadFinishId] = useState('gold');
  const [previewUnderlayPct, setPreviewUnderlayPct] = useState(18);
  const [showSimArrows, setShowSimArrows] = useState(false);
  const [showSimBadges, setShowSimBadges] = useState(false);
  const [showJointMarkers, setShowJointMarkers] = useState(true);
  const [showPreviewJoints, setShowPreviewJoints] = useState(false);

  // 드로잉 · 정밀 자석 · 자동 접합 · 점 편집
  const [drawTool, setDrawTool] = useState('trace'); // 'trace' | 'node' | 'move_badge' | 'erase' | 'hand'
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [autoWeldOn, setAutoWeldOn] = useState(true);
  const [dedupeOverlapOn, setDedupeOverlapOn] = useState(false);
  const [strokePx, setStrokePx] = useState(5.5);
  const [origLineOpacity, setOrigLineOpacity] = useState(82);

  // ★ 블라썸 오리지널 컬러 덱 (테마 무드 + HSL 스펙트럼 슬라이더)
  const [colorThemeId, setColorThemeId] = useState('botanical');
  const [hueVal, setHueVal] = useState(174);
  const [lightVal, setLightVal] = useState(32);
  const [activeColor, setActiveColor] = useState(ATELIER_COLOR_THEMES[0].colors[0]);
  const [autoCycleColor, setAutoCycleColor] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [customColors, setCustomColors] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_COLORS_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch (_) {
      return [];
    }
  });

  // 시퀀스 라인 & 히스토리(Undo/Redo)
  const [seqLines, setSeqLines] = useState([]);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedSeqId, setSelectedSeqId] = useState('');
  const [hoveredSeqId, setHoveredSeqId] = useState('');
  const [livePts, setLivePts] = useState(null);
  const [snapCursor, setSnapCursor] = useState(null);
  const startSnapRef = useRef(null);
  const lastSnapRef = useRef(null);
  const dragBadgeRef = useRef(null);
  const dragNodeRef = useRef(null);

  // 수업 카드 & A4 유인물 상태
  const [workshopSteps, setWorkshopSteps] = useState(DEFAULT_WORKSHOP_STEPS);
  const [studioName, setStudioName] = useState('블라썸토퍼 아틀리에');
  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');
  const [printMode, setPrintMode] = useState('2page');

  // 물량·원가 상태
  const [marginPct, setMarginPct] = useState(12);
  const [endMarginMm, setEndMarginMm] = useState(5);
  const [rollLengthM, setRollLengthM] = useState(50);
  const [rollPriceKrw, setRollPriceKrw] = useState(80000);
  const [studentCount, setStudentCount] = useState(1);
  const [doubleSided, setDoubleSided] = useState(false);
  const [copiedBom, setCopiedBom] = useState(false);

  // 라이브 PT 시뮬 & 영상 녹화 상태 (프리뷰 메인 캔버스와 우측 영상 탭 모두 공유!)
  const [ptPlaying, setPtPlaying] = useState(false);
  const [ptSpeed, setPtSpeed] = useState(1);
  const [ptLoopAll, setPtLoopAll] = useState(true);
  const [ptLoopSingle, setPtLoopSingle] = useState(false);
  const [simTimeSec, setSimTimeSec] = useState(0); // 단일 연속 시뮬레이션 타임라인 (초) — 스킵·팝인 원천 차단!
  const simTimeRef = useRef(0);
  const oneEuroRef = useRef(null);
  const [exportAspect, setExportAspect] = useState('16:9');
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);
  const docDisplayTitle = uploadedName || title;
  const activeLeadFinish = useMemo(() => LEAD_FINISHES.find((f) => f.id === leadFinishId) || LEAD_FINISHES[0], [leadFinishId]);
  const activeTheme = useMemo(() => ATELIER_COLOR_THEMES.find((t) => t.id === colorThemeId) || ATELIER_COLOR_THEMES[0], [colorThemeId]);
  const isDesktop = rootW >= 960;

  // ResizeObserver 2종: 루트 & 중앙 캔버스 컨테이너 실측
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
    const update = () => {
      setBoxPx({
        w: Math.max(220, Math.floor(cEl.clientWidth)),
        h: Math.max(200, Math.floor(cEl.clientHeight))
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(cEl);
    return () => ro.disconnect();
  }, [leftW, rightW, isDesktop]);

  // 좌우 드래그 스플리터 전역 리스너
  useEffect(() => {
    const onMove = (e) => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.sx;
      if (rz.side === 'left') {
        setLeftW(Math.max(44, Math.min(440, rz.sw + dx)));
      } else {
        setRightW(Math.max(44, Math.min(480, rz.sw - dx)));
      }
    };
    const onUp = () => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      resizeDragRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') setLeftW((w) => (w <= 96 ? 44 : Math.max(168, w)));
      else setRightW((w) => (w <= 108 ? 44 : Math.max(220, w)));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // 히스토리 커밋 헬퍼
  const commitLines = useCallback((nextLines) => {
    setHistory((h) => [seqLines, ...h.slice(0, 39)]);
    setFuture([]);
    setSeqLines(nextLines);
  }, [seqLines]);

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    const [prev, ...rest] = history;
    setFuture((f) => [seqLines, ...f.slice(0, 39)]);
    setHistory(rest);
    setSeqLines(prev);
  }, [history, seqLines]);

  const handleRedo = useCallback(() => {
    if (!future.length) return;
    const [next, ...rest] = future;
    setHistory((h) => [seqLines, ...h.slice(0, 39)]);
    setFuture(rest);
    setSeqLines(next);
  }, [future, seqLines]);


  useEffect(() => {
    if (!uploadedImg) {
      setEffBoardW(boardW || 160);
      setEffBoardH(boardH || 160);
    }
  }, [boardW, boardH, uploadedImg]);

  // 도안 이미지 적용 (원본 vs 여백 자동 크롭)
  const applyBlueprintImage = useCallback((imgObj, useCrop, preserveName = '') => {
    const finish = (finalImg, wPx, hPx) => {
      const field = buildPrecisionLineField(finalImg, 720);
      setUploadedImg(finalImg);
      if (preserveName) setUploadedName(preserveName);
      setLineField(field);
      const ar = wPx / Math.max(1, hPx);
      if (!dimLocked) {
        // 치수 잠금 해제 시에만 기존 가로폭을 기준으로 원본 종횡비에 맞춰 세로 계산
        const refW = Math.max(30, Number(effBoardW) || 160);
        setEffBoardW(Number(refW.toFixed(1)));
        setEffBoardH(Number(Math.max(30, refW / Math.max(0.1, ar)).toFixed(1)));
      }
      setViewZoom(1.0);
      setViewPan({ x: 0, y: 0 });
    };

    if (useCrop) {
      const trimmed = cropImageWhitespace(imgObj, 0.045);
      if (trimmed.dataUrl) {
        const cim = new Image();
        cim.onload = () => finish(cim, trimmed.width, trimmed.height);
        cim.src = trimmed.dataUrl;
        return;
      }
    }
    finish(imgObj, imgObj.naturalWidth || imgObj.width, imgObj.naturalHeight || imgObj.height);
  }, [dimLocked, effBoardW]);

  const handleUploadBlueprint = async (file) => {
    if (!file) return;
    try {
      let dataUrl = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        notify('PDF 도안을 고해상도로 변환 중...');
        const res = await renderPdfFileToDataUrl(file, 1);
        dataUrl = res.dataUrl;
      } else {
        dataUrl = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ''));
          r.onerror = reject;
          r.readAsDataURL(file);
        });
      }
      const im = new Image();
      im.onload = () => {
        setRawImg(im);
        setSeqLines([]);
        setHistory([]);
        setFuture([]);
        setSelectedSeqId('');
        applyBlueprintImage(im, autoCropEnabled, file.name.replace(/\.[^.]+$/, ''));
        notify(`[${file.name}] 여백 자동 최적화 + 720px 초정밀 유클리드 중심선 + 방향장 분석 완료!`);
      };
      im.src = dataUrl;
    } catch (err) {
      notify('도안 불러오기 실패: ' + (err?.message || '오류'));
    }
  };

  // 벡터 폴리라인 세그먼트
  const vectorSegs = useMemo(() => {
    const out = [];
    polylines.forEach((pl) => {
      const pts = pl.points || [];
      const n = pl.closed ? pts.length : pts.length - 1;
      for (let i = 0; i < n; i++) out.push({ a: pts[i], b: pts[(i + 1) % pts.length] });
    });
    return out;
  }, [polylines]);

  // 접합부 실시간 분석
  const junctions = useMemo(() => detectNetworkJunctions(seqLines), [seqLines]);
  const visibleSeqLines = useMemo(() => seqLines.filter((l) => !l.hidden), [seqLines]);

  // ★ 연속 호길이(Arc-Length) 기반 정밀 시뮬레이션 타임라인 (선 길이에 비례해 일정한 물리 속도로 부드럽게 드로잉!)
  const simTimeline = useMemo(() => {
    const items = [];
    let cursor = 0;
    visibleSeqLines.forEach((sl, idx) => {
      const lenMm = Math.max(8, polyLenMm(sl.points));
      // 44mm/sec 일정 물리 속도, 아주 짧은 선도 최소 0.62초는 천천히 그려져 "짜잔" 팝인 0%!
      const drawDur = Math.max(0.62, Math.min(3.8, lenMm / 44));
      const pauseDur = 0.22;
      items.push({
        idx,
        sl,
        lenMm,
        startSec: cursor,
        drawEndSec: cursor + drawDur,
        endSec: cursor + drawDur + pauseDur
      });
      cursor += drawDur + pauseDur;
    });
    return { items, totalSec: Math.max(0.01, cursor) };
  }, [visibleSeqLines]);

  // 현재 simTimeSec 기준 활성 스텝 정보 (슬라이더·배지·단일구간 반복 공용)
  const activeSimInfo = useMemo(() => {
    const items = simTimeline.items;
    if (!items.length) return { idx: 0, prog: 0, item: null };
    const t = Math.max(0, Math.min(simTimeline.totalSec, simTimeSec));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (t < it.endSec || i === items.length - 1) {
        const rawP = (t - it.startSec) / Math.max(0.05, it.drawEndSec - it.startSec);
        return { idx: i, prog: Math.max(0, Math.min(1, rawP)), item: it };
      }
    }
    return { idx: items.length - 1, prog: 1, item: items[items.length - 1] };
  }, [simTimeline, simTimeSec]);

  const setSimTimeClamped = useCallback((nextT) => {
    const clamped = Math.max(0, Math.min(simTimeline.totalSec, nextT));
    simTimeRef.current = clamped;
    setSimTimeSec(clamped);
  }, [simTimeline.totalSec]);

  // 단축키
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); handleRedo(); return; }
      if (k === 'b' || k === 'p') setDrawTool('trace');
      else if (k === 'a') setDrawTool('node');
      else if (k === 'h') setDrawTool('hand');
      else if (k === 'e') setDrawTool('erase');
      else if (k === ' ') {
        if (canvasMode === 'preview') {
          e.preventDefault();
          if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) {
            setSimTimeClamped(0);
          }
          setPtPlaying((v) => !v);
        }
      } else if (k === 'tab' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const bothCollapsed = leftW <= 50 && rightW <= 50;
        setLeftW(bothCollapsed ? 236 : 44);
        setRightW(bothCollapsed ? 282 : 44);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, canvasMode, leftW, rightW, ptPlaying, simTimeline.totalSec, setSimTimeClamped]);

  // 실시간 물량·원가 계산
  const bomStats = useMemo(() => {
    let baseMm = 0;
    let lineCount = 0;
    if (visibleSeqLines.length > 0) {
      lineCount = visibleSeqLines.length;
      baseMm = visibleSeqLines.reduce((s, l) => s + polyLenMm(l.points), 0);
    } else if (vectorSegs.length > 0) {
      lineCount = vectorSegs.length;
      baseMm = vectorSegs.reduce((s, sg) => s + Math.hypot(sg.b.x - sg.a.x, sg.b.y - sg.a.y), 0);
    }
    const endExtraMm = lineCount * Math.max(0, Number(endMarginMm) || 0);
    const singleMm = (baseMm + endExtraMm) * (1 + Math.max(0, Number(marginPct) || 0) / 100);
    const totalCm = Number(((singleMm * (doubleSided ? 2 : 1) * Math.max(1, Number(studentCount) || 1)) / 10).toFixed(1));
    const totalM = Number((totalCm / 100).toFixed(2));
    const rollCm = Math.max(100, (Number(rollLengthM) || 50) * 100);
    const rollsNeeded = Math.max(1, Math.ceil(totalCm / rollCm));
    const remainCm = Number(Math.max(0, rollsNeeded * rollCm - totalCm).toFixed(1));
    const pricePerCm = (Number(rollPriceKrw) || 80000) / rollCm;
    const estPrice = Math.round(totalCm * pricePerCm);
    return {
      baseCm: Number((baseMm / 10).toFixed(1)),
      totalCm,
      totalM,
      rollsNeeded,
      remainCm,
      pricePerCm: Number(pricePerCm.toFixed(1)),
      estPrice,
      lineCount
    };
  }, [visibleSeqLines, vectorSegs, endMarginMm, marginPct, doubleSided, studentCount, rollLengthM, rollPriceKrw]);

  // ★ 동적 풀블리드 뷰포트 변환 (박스 크기 92% 꽉 채움 + 줌/팬!)
  const viewport = useMemo(() => {
    const W = boxPx.w;
    const H = boxPx.h;
    const ruler = canvasMode === 'edit' ? 18 : 0;
    const pad = canvasMode === 'edit' ? 12 : 18;
    const availW = Math.max(120, W - ruler - pad * 2);
    const availH = Math.max(120, H - ruler - pad * 2);
    const fitScale = Math.min(availW / Math.max(20, effBoardW), availH / Math.max(20, effBoardH));
    const sc = fitScale * viewZoom;
    const ox = ruler + (W - ruler - effBoardW * sc) / 2 + viewPan.x;
    const oy = ruler + (H - ruler - effBoardH * sc) / 2 + viewPan.y;
    return { W, H, ruler, sc, ox, oy };
  }, [boxPx, effBoardW, effBoardH, viewZoom, viewPan, canvasMode]);

  const clientToMm = useCallback((e) => {
    const c = canvasRef.current;
    if (!c) return { x: effBoardW / 2, y: effBoardH / 2 };
    const r = c.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    return {
      x: (px - viewport.ox) / Math.max(0.05, viewport.sc),
      y: (py - viewport.oy) / Math.max(0.05, viewport.sc)
    };
  }, [viewport, effBoardW, effBoardH]);

  // 정밀 자석 스냅 — ★ 그리는 도중(midStroke)에는 기존 선으로 절대 튕기지 않고 도안 중심선만 진행 방향대로 추적!
  const snapPt = useCallback((rawPt, opts = {}) => {
    const { excludeId = null, excludeNodeIdx = -1, midStroke = false, refPt = null, prefDir = null } = opts;
    if (!magnetEnabled) return { pt: rawPt, type: 'free', snapped: false };

    const tightTolMm = Math.max(1.6, Math.min(4.2, 9 / Math.max(0.25, viewport.sc)));

    // 시작점/종료점/점편집일 때만 기존 선 끝점·T-접합 스냅 (그리는 중간엔 교차선을 그대로 직진 통과!)
    if (!midStroke && autoWeldOn) {
      let bestEp = { d: tightTolMm, pt: null, targetId: null, which: '' };
      seqLines.forEach((sl) => {
        if (sl.hidden || sl.points?.length < 2) return;
        const ends = [[0, 'start'], [sl.points.length - 1, 'end']];
        ends.forEach(([idx, which]) => {
          if (sl.id === excludeId && idx === excludeNodeIdx) return;
          const p = sl.points[idx];
          const d = Math.hypot(rawPt.x - p.x, rawPt.y - p.y);
          if (d < bestEp.d) bestEp = { d, pt: { x: p.x, y: p.y }, targetId: sl.id, which };
        });
      });
      if (bestEp.pt) {
        return { pt: bestEp.pt, type: 'endpoint', snapped: true, targetId: bestEp.targetId, which: bestEp.which };
      }

      let bestJn = { d: tightTolMm * 0.72, pt: null, targetId: null, segIdx: -1 };
      seqLines.forEach((sl) => {
        if (sl.hidden || sl.id === excludeId || sl.points?.length < 2) return;
        const r = distPtToPolyline(rawPt, sl.points);
        if (r.d < bestJn.d) bestJn = { d: r.d, pt: r.proj, targetId: sl.id, segIdx: r.segIdx };
      });
      if (bestJn.pt) {
        return { pt: bestJn.pt, type: 'junction', snapped: true, targetId: bestJn.targetId, segIdx: bestJn.segIdx };
      }
    }

    // 업로드 도안의 거리변환 중심선 Ridge (진행 방향 관성 보너스 적용)
    if (lineField) {
      const searchRad = Math.max(4, Math.min(10, Math.round(8.5 / Math.max(0.65, Math.sqrt(viewZoom)))));
      const r = snapPointToLineCenter(rawPt, lineField, effBoardW, effBoardH, searchRad, refPt, prefDir, midStroke);
      if (r.snapped) return { pt: r.pt, type: 'ridge', snapped: true };
    }

    // 내장 벡터 폴리라인 선분
    if (vectorSegs.length > 0) {
      let best = rawPt, bestD = tightTolMm * 1.15, hit = false;
      for (let i = 0; i < vectorSegs.length; i++) {
        const r = distPtSeg(rawPt, vectorSegs[i].a, vectorSegs[i].b);
        if (r.d < bestD) { bestD = r.d; best = r.proj; hit = true; }
      }
      if (hit) return { pt: best, type: 'ridge', snapped: true };
    }

    return { pt: rawPt, type: 'free', snapped: false };
  }, [magnetEnabled, autoWeldOn, viewport.sc, viewZoom, seqLines, lineField, effBoardW, effBoardH, vectorSegs]);

  // ★ 메인 캔버스 렌더링 (편집 모드 & 풀사이즈 프리뷰 시뮬레이션 통합!)
  const renderMainCanvas = useCallback((targetCanvas, overrideOpts = null) => {
    if (!targetCanvas) return;
    const isOffscreen = Boolean(overrideOpts?.offscreen);
    const W = isOffscreen ? overrideOpts.w : viewport.W;
    const H = isOffscreen ? overrideOpts.h : viewport.H;
    const dpr = isOffscreen ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isPreview = !overrideOpts?.forceEdit && canvasMode === 'preview';
    const isLightBg = !isPreview || previewBg !== 'lightbox';

    const sc = isOffscreen
      ? Math.min((W - 44) / Math.max(20, effBoardW), (H - 44) / Math.max(20, effBoardH))
      : viewport.sc;
    const ox = isOffscreen ? (W - effBoardW * sc) / 2 : viewport.ox;
    const oy = isOffscreen ? (H - effBoardH * sc) / 2 : viewport.oy;

    // 1) 배경 (편집 / 화이트 작업대 / 웜 창가 자연광 / 다크 라이트박스)
    if (isPreview && previewBg === 'lightbox') {
      const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) * 0.72);
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#070B12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    } else if (isPreview && previewBg === 'window') {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#EBF3F7');
      bg.addColorStop(0.55, '#FAF8F3');
      bg.addColorStop(1, '#F6EBDC');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = isOffscreen ? '#FFFFFF' : (isDark ? '#10141A' : '#E9E6DF');
      ctx.fillRect(0, 0, W, H);
    }

    // 2) 아트보드 카드 (그림자 + 투명 유리 효과)
    ctx.save();
    if (!isOffscreen) {
      ctx.shadowColor = isPreview && previewBg === 'lightbox' ? 'rgba(56,189,248,0.18)' : 'rgba(15,23,42,0.14)';
      ctx.shadowBlur = isPreview && previewBg === 'lightbox' ? 42 : 22;
      ctx.shadowOffsetY = 6;
    }
    ctx.fillStyle = isPreview && previewBg === 'lightbox'
      ? 'rgba(255,252,240,0.92)'
      : isPreview && previewBg === 'window'
      ? 'rgba(255,255,255,0.68)'
      : '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(ox, oy, effBoardW * sc, effBoardH * sc, isPreview ? 12 : 4);
    ctx.fill();
    ctx.restore();

    // 모눈 격자 (편집 모드)
    if (!isPreview && !isOffscreen) {
      ctx.save();
      ctx.strokeStyle = 'rgba(15,118,110,0.06)';
      ctx.lineWidth = 1;
      for (let x = 10; x < effBoardW; x += 10) {
        ctx.beginPath(); ctx.moveTo(ox + x * sc, oy); ctx.lineTo(ox + x * sc, oy + effBoardH * sc); ctx.stroke();
      }
      for (let y = 10; y < effBoardH; y += 10) {
        ctx.beginPath(); ctx.moveTo(ox, oy + y * sc); ctx.lineTo(ox + effBoardW * sc, oy + y * sc); ctx.stroke();
      }
      ctx.restore();
    }

    // 3) 원본 도안 밑그림
    const underlayAlpha = overrideOpts?.hideSeq
      ? 1
      : isPreview
      ? previewUnderlayPct / 100
      : Math.max(0.08, origLineOpacity / 100);
    if (underlayAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = underlayAlpha;
      if (uploadedImg) {
        ctx.drawImage(uploadedImg, ox, oy, effBoardW * sc, effBoardH * sc);
      } else {
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = Math.max(1.2, 0.55 * sc);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        polylines.forEach((pl) => {
          const pts = pl.points || [];
          if (pts.length < 2) return;
          ctx.beginPath();
          pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(ox + p.x * sc, oy + p.y * sc) : ctx.lineTo(ox + p.x * sc, oy + p.y * sc)));
          if (pl.closed) ctx.closePath();
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    // 4) 통합 다중 패스 납선 네트워크 렌더링
    if (!overrideOpts?.hideSeq) {
      const drawItems = [];
      if (isPreview) {
        const tNow = Math.max(0, Math.min(simTimeline.totalSec, simTimeSec));
        simTimeline.items.forEach((it) => {
          if (tNow <= it.startSec + 0.0005) return;
          if (tNow >= it.drawEndSec) {
            drawItems.push({ sl: it.sl, seqNum: it.idx + 1, pts: it.sl.points, frac: 1, isCurrent: false });
          } else {
            const lin = (tNow - it.startSec) / Math.max(0.05, it.drawEndSec - it.startSec);
            // 부드러운 가감속 블렌딩 (시작·끝 자연스럽고 중간은 일정 속도!)
            const eased = lin * 0.78 + (0.5 - 0.5 * Math.cos(Math.PI * lin)) * 0.22;
            const partPts = getPartialPolyline(it.sl.points, eased);
            if (partPts.length >= 2) {
              drawItems.push({ sl: it.sl, seqNum: it.idx + 1, pts: partPts, frac: eased, isCurrent: true });
            }
          }
        });
      } else {
        seqLines.forEach((sl, i) => {
          if (!sl.hidden) drawItems.push({ sl, seqNum: i + 1, pts: sl.points, isCurrent: false });
        });
        if (livePts && livePts.length > 1) {
          drawItems.push({
            sl: { id: '__live__', color: activeColor, points: livePts, labelPos: null },
            seqNum: seqLines.length + 1,
            pts: livePts,
            isLive: true,
            isCurrent: true
          });
        }
      }

      renderUnifiedLeadlineNetwork(ctx, drawItems, {
        ox,
        oy,
        sc,
        strokePx: isPreview ? Math.max(4.5, strokePx * 1.1) : strokePx,
        renderStyle: isPreview ? previewStyle : 'color',
        leadFinish: activeLeadFinish,
        selectedId: isPreview ? '' : selectedSeqId,
        hoveredId: hoveredSeqId,
        showArrows: isPreview ? showSimArrows : true,
        showBadges: isPreview ? showSimBadges : true,
        showJoints: isPreview ? showPreviewJoints : showJointMarkers,
        junctions,
        isLightBackdrop: isLightBg
      });

      // 점 편집(A) 앵커 핸들
      if (!isPreview && drawTool === 'node' && selectedSeqId) {
        const target = seqLines.find((x) => x.id === selectedSeqId);
        if (target && !target.hidden) {
          target.points.forEach((p, idx) => {
            const isEnd = idx === 0 || idx === target.points.length - 1;
            const px = ox + p.x * sc;
            const py = oy + p.y * sc;
            ctx.save();
            ctx.fillStyle = isEnd ? '#0284C7' : '#FFFFFF';
            ctx.strokeStyle = isEnd ? '#FFFFFF' : target.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (isEnd) ctx.rect(px - 5, py - 5, 10, 10);
            else ctx.arc(px, py, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          });
        }
      }

      // 2점 실측 자 보정 가이드 라인 표시
      if (!isPreview && calibratePts.length === 1) {
        const c0 = calibratePts[0];
        ctx.save();
        ctx.fillStyle = '#E11D48';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox + c0.x * sc, oy + c0.y * sc, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (snapCursor?.pt) {
          const c1 = snapCursor.pt;
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(ox + c0.x * sc, oy + c0.y * sc); ctx.lineTo(ox + c1.x * sc, oy + c1.y * sc); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      // 실시간 자석 스냅 타깃 표시 (끝점 시안 이중링 / T-접합 앰버 십자 / 중심선 에메랄드 링)
      if (!isPreview && snapCursor && (drawTool === 'trace' || drawTool === 'node')) {
        const sx = ox + snapCursor.pt.x * sc;
        const sy = oy + snapCursor.pt.y * sc;
        ctx.save();
        if (snapCursor.type === 'endpoint') {
          ctx.strokeStyle = '#06B6D4';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(sx, sy, 9.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.stroke();
        } else if (snapCursor.type === 'junction') {
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx - 11, sy); ctx.lineTo(sx + 11, sy); ctx.moveTo(sx, sy - 11); ctx.lineTo(sx, sy + 11); ctx.stroke();
        } else if (snapCursor.type === 'ridge') {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.arc(sx, sy, 6.5, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 5) 컴팩트 실측 mm 눈금자 (편집 모드)
    if (!isPreview && !isOffscreen && viewport.ruler > 0) {
      const rs = viewport.ruler;
      ctx.fillStyle = isDark ? '#161B22' : '#F4F2ED';
      ctx.fillRect(0, 0, W, rs);
      ctx.fillRect(0, 0, rs, H);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : '#D6D1C7';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, rs); ctx.lineTo(W, rs); ctx.moveTo(rs, 0); ctx.lineTo(rs, H); ctx.stroke();
      ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
      ctx.font = '700 8.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const step = sc < 2.2 ? 40 : 20;
      for (let x = 0; x <= effBoardW; x += step) {
        const px = ox + x * sc;
        if (px < rs || px > W - 6) continue;
        ctx.fillText(`${x}`, px, 12);
      }
      for (let y = 0; y <= effBoardH; y += step) {
        const py = oy + y * sc;
        if (py < rs + 6 || py > H - 6) continue;
        ctx.save(); ctx.translate(11, py); ctx.rotate(-Math.PI / 2); ctx.fillText(`${y}`, 0, 0); ctx.restore();
      }
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 0, rs, rs);
    }

    ctx.restore();
  }, [
    viewport, canvasMode, previewBg, previewStyle, activeLeadFinish, previewUnderlayPct,
    showSimArrows, showSimBadges, showJointMarkers, effBoardW, effBoardH, isDark,
    origLineOpacity, uploadedImg, polylines, seqLines, visibleSeqLines, livePts, activeColor,
    selectedSeqId, hoveredSeqId, strokePx, drawTool, snapCursor, calibratePts, junctions, showPreviewJoints, simTimeline, simTimeSec
  ]);

  useEffect(() => {
    renderMainCanvas(canvasRef.current, null);
  }, [renderMainCanvas]);

  // 캔버스 포인터 인터랙션
  const handlePointerDown = (e) => {
    if (canvasMode === 'preview') {
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      panDragRef.current = { sx: e.clientX, sy: e.clientY, ox: viewPan.x, oy: viewPan.y };
      return;
    }
    if (e.button === 1 || drawTool === 'hand') {
      try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
      panDragRef.current = { sx: e.clientX, sy: e.clientY, ox: viewPan.x, oy: viewPan.y };
      return;
    }
    const raw = clientToMm(e);

    if (drawTool === 'calibrate') {
      const snap = snapPt(raw, { midStroke: false });
      const pt = snap.pt;
      if (calibratePts.length === 0) {
        setCalibratePts([pt]);
        notify('📏 기준 길이의 끝점(두 번째 점)을 클릭하세요.');
      } else {
        const p0 = calibratePts[0];
        const curDist = Math.hypot(pt.x - p0.x, pt.y - p0.y);
        setCalibratePts([]);
        setDrawTool('trace');
        if (curDist < 2) return notify('두 점이 너무 가깝습니다. 다시 측정해 주세요.');
        const ans = window.prompt(`선택한 두 점 사이의 실제 치수(mm)를 입력하세요 (현재 ${curDist.toFixed(1)}mm):`, String(Math.round(curDist)));
        const realMm = Number(ans);
        if (!Number.isFinite(realMm) || realMm < 5 || realMm > 600) return;
        const ratio = realMm / curDist;
        rescaleBoardExact(effBoardW * ratio, effBoardH * ratio);
        setDimLocked(true);
        notify(`📏 2점 실측 보정 완료! 도안 실측: ${(effBoardW * ratio).toFixed(1)} × ${(effBoardH * ratio).toFixed(1)}mm`);
      }
      return;
    }

    if (drawTool === 'move_badge') {
      const hit = seqLines.find((sl) => sl.labelPos && Math.hypot(sl.labelPos.x - raw.x, sl.labelPos.y - raw.y) < Math.max(8, 16 / Math.max(0.4, viewport.sc)));
      if (hit) { try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {} dragBadgeRef.current = hit.id; setSelectedSeqId(hit.id); }
      return;
    }
    if (drawTool === 'erase') {
      const hit = [...seqLines].reverse().find((sl) => !sl.hidden && distPtToPolyline(raw, sl.points).d < Math.max(4, 10 / Math.max(0.4, viewport.sc)));
      if (hit) {
        commitLines(seqLines.filter((x) => x.id !== hit.id));
        if (selectedSeqId === hit.id) setSelectedSeqId('');
      }
      return;
    }
    if (drawTool === 'node') {
      const hitTol = Math.max(3.5, 11 / Math.max(0.35, viewport.sc));
      // 1) 선택된 선 정점 드래그 / Alt+클릭 삭제
      const sel = seqLines.find((x) => x.id === selectedSeqId && !x.hidden);
      if (sel) {
        for (let i = 0; i < sel.points.length; i++) {
          if (Math.hypot(sel.points[i].x - raw.x, sel.points[i].y - raw.y) < hitTol) {
            if (e.altKey && sel.points.length > 2) {
              commitLines(seqLines.map((x) => (x.id === sel.id ? { ...x, points: x.points.filter((_, pi) => pi !== i) } : x)));
              notify('제어점 삭제됨');
              return;
            }
            try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
            setHistory((h) => [seqLines, ...h.slice(0, 39)]);
            dragNodeRef.current = { lineId: sel.id, idx: i };
            return;
          }
        }
        // 선 위 클릭 -> 새 제어점 삽입
        const edgeHit = distPtToPolyline(raw, sel.points);
        if (edgeHit.d < hitTol * 0.7 && edgeHit.segIdx >= 0) {
          const newPts = insertVertexIfNeeded(sel.points, edgeHit.segIdx, edgeHit.proj, 0.8);
          commitLines(seqLines.map((x) => (x.id === sel.id ? { ...x, points: newPts } : x)));
          setHistory((h) => [seqLines, ...h.slice(0, 39)]);
          dragNodeRef.current = { lineId: sel.id, idx: edgeHit.segIdx + 1 };
          return;
        }
      }
      // 2) 다른 선 클릭 선택
      const clicked = [...seqLines].reverse().find((sl) => !sl.hidden && distPtToPolyline(raw, sl.points).d < hitTol);
      setSelectedSeqId(clicked ? clicked.id : '');
      return;
    }

    // drawTool === 'trace' — One-Euro 손떨림 안정화 필터 초기화
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
    const snap = snapPt(raw, { midStroke: false });
    if (!oneEuroRef.current) oneEuroRef.current = new OneEuroFilter2D(1.65, 0.018, 1.0);
    oneEuroRef.current.reset(raw.x, raw.y, performance.now());
    startSnapRef.current = snap;
    lastSnapRef.current = snap;
    setLivePts([snap.pt]);
  };

  const handlePointerMove = (e) => {
    if (panDragRef.current) {
      const pd = panDragRef.current;
      setViewPan({ x: pd.ox + (e.clientX - pd.sx), y: pd.oy + (e.clientY - pd.sy) });
      return;
    }
    const raw = clientToMm(e);

    if (dragNodeRef.current) {
      const { lineId, idx } = dragNodeRef.current;
      const sn = snapPt(raw, { excludeId: lineId, excludeNodeIdx: idx });
      setSnapCursor(sn);
      setSeqLines((prev) => prev.map((sl) => (sl.id !== lineId ? sl : {
        ...sl,
        points: sl.points.map((p, pi) => (pi === idx ? { x: sn.pt.x, y: sn.pt.y } : p))
      })));
      return;
    }

    if (drawTool === 'move_badge' && dragBadgeRef.current) {
      const tid = dragBadgeRef.current;
      setSeqLines((prev) => prev.map((sl) => (sl.id === tid ? { ...sl, labelPos: raw } : sl)));
      return;
    }

    if (!livePts) {
      const hoverSnap = snapPt(raw, { midStroke: false });
      lastSnapRef.current = hoverSnap;
      setSnapCursor(hoverSnap);
      return;
    }

    // One-Euro 적응형 손떨림 제거 필터 통과
    const filt = oneEuroRef.current ? oneEuroRef.current.filter(raw.x, raw.y, performance.now()) : raw;
    const last = livePts[livePts.length - 1];
    // 최근 4.5mm 구간의 평균 진행 방향 벡터 산출 (교차 구간 직진 관성!)
    let refBack = livePts[0];
    for (let k = livePts.length - 2; k >= 0; k--) {
      refBack = livePts[k];
      if (Math.hypot(last.x - refBack.x, last.y - refBack.y) >= 4.5) break;
    }
    const prevDir = livePts.length >= 2 ? { x: last.x - refBack.x, y: last.y - refBack.y } : { x: filt.x - last.x, y: filt.y - last.y };

    // midStroke: true -> 기존 색선 및 흰틈 너머 평행선으로 절대 점프하지 않고 현재 검은 선 중심만 추적!
    const snapRes = snapPt(filt, { midStroke: true, refPt: last, prefDir: prevDir });
    lastSnapRef.current = { ...snapRes, rawPt: filt };
    setSnapCursor(snapRes);

    const target = snapRes.pt;
    if (Math.hypot(target.x - last.x, target.y - last.y) < 0.9) return;

    if (e.shiftKey && livePts.length >= 1) {
      // Shift 직선 잠금: 시작점에서 현재 점까지 완벽한 직선!
      setLivePts((prev) => (prev ? [prev[0], target] : null));
    } else if (magnetEnabled && lineField && snapRes.type === 'ridge') {
      const bridge = traceRidgeSegment(last, target, lineField, effBoardW, effBoardH, prevDir);
      setLivePts((prev) => (prev ? [...prev, ...bridge] : null));
    } else {
      setLivePts((prev) => (prev ? [...prev, target] : null));
    }
  };

  const handlePointerUp = () => {
    if (panDragRef.current) { panDragRef.current = null; return; }
    if (dragNodeRef.current) { dragNodeRef.current = null; return; }
    if (dragBadgeRef.current) { dragBadgeRef.current = null; return; }
    if (!livePts) return;

    const raw = livePts;
    const startSnap = startSnapRef.current;
    const endRaw = lastSnapRef.current?.rawPt || raw[raw.length - 1];
    const endSnap = autoWeldOn ? snapPt(endRaw, { midStroke: false }) : (lastSnapRef.current || snapCursor);
    startSnapRef.current = null;
    lastSnapRef.current = null;
    setLivePts(null);
    if (raw.length < 2 || polyLenMm(raw) < 2.2) return;

    const pinStart = startSnap?.type === 'endpoint' || startSnap?.type === 'junction';
    const pinEnd = endSnap?.type === 'endpoint' || endSnap?.type === 'junction';

    // 1) 미세 갈고리 제거
    let clean = trimMicroHooks(raw, pinStart, pinEnd);

    // 2) RDP + 코너 보존 Chaikin 스무딩
    clean = chaikinPinned(rdpPoints(clean, 0.68), 2, 112);

    // 3) 교차점 보호 중심선 미세 정밀 정렬 (교차 뭉침 구간은 건너뛰어 절대 안 틀어짐!)
    if (magnetEnabled && lineField) {
      const { w: fw, h: fh, ridge: fRidge, aniso: fAniso, medianRadius } = lineField;
      clean = clean.map((p, idx) => {
        if ((idx === 0 && pinStart) || (idx === clean.length - 1 && pinEnd)) return p;
        const gx = Math.max(0, Math.min(fw - 1, Math.round((p.x / effBoardW) * fw)));
        const gy = Math.max(0, Math.min(fh - 1, Math.round((p.y / effBoardH) * fh)));
        const fIdx = gy * fw + gx;
        // 교차점(반경 팽창 또는 방향 이방성 낮음)에서는 좌표를 옆으로 당기지 않고 직진 곡선 그대로 보존!
        if (fRidge[fIdx] > medianRadius * 1.48 || fAniso[fIdx] < 0.34) return p;
        const prevP = clean[Math.max(0, idx - 1)];
        const nextP = clean[Math.min(clean.length - 1, idx + 1)];
        const locDir = { x: nextP.x - prevP.x, y: nextP.y - prevP.y };
        return snapPointToLineCenter(p, lineField, effBoardW, effBoardH, 3, prevP, locDir, false).pt;
      });
      clean = chaikinPinned(rdpPoints(clean, 0.50), 1, 112);
    }

    // 3.5) 균일 간격(1.3mm) 리샘플링 -> 시뮬레이션에서 한 땀도 튀지 않고 실크처럼 드로잉!
    clean = resamplePolylineUniform(clean, 1.3);

    // 4) 정확히 스냅된 시작/끝 좌표 재고정 (이음새 갭 0.00mm 보장!)
    if (pinStart && startSnap?.pt) clean[0] = { x: startSnap.pt.x, y: startSnap.pt.y };
    if (pinEnd && endSnap?.pt) clean[clean.length - 1] = { x: endSnap.pt.x, y: endSnap.pt.y };

    // 5) 기존 선과의 불필요한 앞/뒤 중복 겹침 자동 트리밍
    let workingLines = seqLines.slice();
    if (dedupeOverlapOn && workingLines.length > 0) {
      const tr = trimRedundantOverlap(clean, workingLines, 1.35);
      clean = tr.pts;
    }

    if (clean.length < 2 || polyLenMm(clean) < 2.0) return;

    // 6) T-접합 시 타깃 선에 공유 정점 삽입 (토폴로지 완벽 결합)
    if (autoWeldOn) {
      if (startSnap?.type === 'junction' && startSnap.targetId) {
        workingLines = workingLines.map((sl) =>
          sl.id === startSnap.targetId ? { ...sl, points: insertVertexIfNeeded(sl.points, startSnap.segIdx, clean[0]) } : sl
        );
      }
      if (endSnap?.type === 'junction' && endSnap.targetId) {
        workingLines = workingLines.map((sl) =>
          sl.id === endSnap.targetId ? { ...sl, points: insertVertexIfNeeded(sl.points, endSnap.segIdx, clean[clean.length - 1]) } : sl
        );
      }
    }

    const lineColor = activeColor;
    const existingBadges = workingLines.map((l) => l.labelPos).filter(Boolean);
    const curJuncs = detectNetworkJunctions(workingLines).joined;
    const badgePos = computeSmartBadgePos(clean, existingBadges, curJuncs);
    const newId = `bseq_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;

    const nextLines = [
      ...workingLines,
      {
        id: newId,
        memo: `납선 구간 ${workingLines.length + 1}`,
        color: lineColor,
        points: clean,
        labelPos: badgePos,
        hidden: false
      }
    ];
    commitLines(nextLines);
    setSelectedSeqId(newId);

    if (autoCycleColor) {
      const nextColor = activeTheme.colors[nextLines.length % activeTheme.colors.length];
      setActiveColor(nextColor);
    }
  };

  // 원클릭 전체 접합·정렬 (Auto-Weld)
  const handleAutoWeldAll = () => {
    if (seqLines.length < 2) return notify('접합할 선이 2개 이상 필요합니다.');
    const res = weldAllSegments(seqLines, 4.2);
    if (res.weldedCount === 0) return notify('모든 연결선이 이미 깔끔하게 접합되어 있습니다.');
    commitLines(res.lines);
    notify(`✨ 총 ${res.weldedCount}개 접합부·교차점을 완벽하게 하나로 맞물렸습니다.`);
  };

  // ★ 원본 치수 정밀 변경 시 그려진 모든 납선 좌표 정비례 동기화 (어긋남 0.00mm!)
  const rescaleBoardExact = useCallback((nextW, nextH) => {
    const nw = Number(Math.max(20, Math.min(600, Number(nextW) || effBoardW)).toFixed(1));
    const nh = Number(Math.max(20, Math.min(600, Number(nextH) || effBoardH)).toFixed(1));
    const sx = nw / Math.max(1, effBoardW);
    const sy = nh / Math.max(1, effBoardH);
    setEffBoardW(nw);
    setEffBoardH(nh);
    if (seqLines.length > 0 && (Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4)) {
      commitLines(seqLines.map((sl) => ({
        ...sl,
        points: (sl.points || []).map((p) => ({ x: p.x * sx, y: p.y * sy })),
        labelPos: sl.labelPos ? { x: sl.labelPos.x * sx, y: sl.labelPos.y * sy } : null
      })));
    }
  }, [effBoardW, effBoardH, seqLines, commitLines]);

  // ★ 원클릭 전체 매끈 보정 (끝점/교차점은 0.00mm 고정한 채 미세 손떨림 삐뚤빼뚤만 실크처럼 정제!)
  const handlePolishAllLines = () => {
    if (!seqLines.length) return notify('보정할 납선이 없습니다.');
    const polished = seqLines.map((sl) => {
      if (sl.hidden || (sl.points || []).length < 3) return sl;
      const s0 = sl.points[0];
      const sEnd = sl.points[sl.points.length - 1];
      let pts = chaikinPinned(rdpPoints(sl.points, 0.72), 2, 114);
      pts = resamplePolylineUniform(pts, 1.3);
      pts[0] = { x: s0.x, y: s0.y };
      pts[pts.length - 1] = { x: sEnd.x, y: sEnd.y };
      return { ...sl, points: pts };
    });
    const welded = weldAllSegments(polished, 2.6);
    commitLines(welded.lines);
    notify(`✨ 전체 ${seqLines.length}줄 납선을 끝점 고정 + 매끈 곡선으로 정밀 보정했습니다!`);
  };

  // 선택 선을 맞닿은 인접 선과 하나로 매끄럽게 병합!
  const handleMergeSelectedWithNeighbor = (targetId = selectedSeqId) => {
    const idx = seqLines.findIndex((l) => l.id === targetId);
    if (idx < 0) return notify('합칠 선을 먼저 선택하세요.');
    const base = seqLines[idx];
    let bestOtherIdx = -1;
    let bestMerged = null;
    let bestDist = 999;

    seqLines.forEach((other, oi) => {
      if (oi === idx || other.hidden) return;
      const dCands = [
        Math.hypot(base.points[base.points.length - 1].x - other.points[0].x, base.points[base.points.length - 1].y - other.points[0].y),
        Math.hypot(base.points[base.points.length - 1].x - other.points[other.points.length - 1].x, base.points[base.points.length - 1].y - other.points[other.points.length - 1].y),
        Math.hypot(base.points[0].x - other.points[0].x, base.points[0].y - other.points[0].y),
        Math.hypot(base.points[0].x - other.points[other.points.length - 1].x, base.points[0].y - other.points[other.points.length - 1].y)
      ];
      const minD = Math.min(...dCands);
      if (minD < 6.5 && minD < bestDist) {
        const m = mergeTwoLinePoints(base.points, other.points, 6.5);
        if (m) {
          bestDist = minD;
          bestOtherIdx = oi;
          bestMerged = m;
        }
      }
    });

    if (bestOtherIdx < 0 || !bestMerged) {
      return notify('인접한 끝점(6.5mm 이내)이 있는 연결선이 없습니다.');
    }

    const otherId = seqLines[bestOtherIdx].id;
    const updated = seqLines
      .filter((x) => x.id !== otherId)
      .map((x) => (x.id === base.id ? { ...x, points: bestMerged, memo: `${x.memo} (통합)` } : x));
    commitLines(updated);
    setSelectedSeqId(base.id);
    notify('두 연결선을 이음새 없이 하나의 곡선으로 합쳤습니다!');
  };

  // 전체 연결된 체인을 한 번에 자동 통합!
  const handleMergeAllChains = () => {
    if (seqLines.length < 2) return notify('통합할 선이 2개 이상 필요합니다.');
    let working = seqLines.map((l) => ({ ...l, points: l.points.slice() }));
    let mergedCount = 0;
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 40) {
      changed = false;
      for (let i = 0; i < working.length; i++) {
        if (working[i].hidden) continue;
        for (let j = i + 1; j < working.length; j++) {
          if (working[j].hidden) continue;
          const m = mergeTwoLinePoints(working[i].points, working[j].points, 4.5);
          if (m) {
            working[i] = { ...working[i], points: m };
            working.splice(j, 1);
            mergedCount++;
            changed = true;
            break;
          }
        }
        if (changed) break;
      }
    }
    if (mergedCount === 0) return notify('병합 가능한 인접 끝점이 없습니다.');
    commitLines(working);
    setSelectedSeqId(working[0]?.id || '');
    notify(`✨ 이어진 ${mergedCount}쌍의 라인을 매끄러운 단일 곡선으로 일괄 통합했습니다!`);
  };

  const handleSaveCustomColor = () => {
    const hex = String(activeColor).toUpperCase();
    if (!customColors.includes(hex)) {
      const next = [hex, ...customColors].slice(0, 12);
      setCustomColors(next);
      try { localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(next)); } catch (_) {}
      notify(`내 팔레트에 ${hex} 저장됨`);
    }
  };

  const moveSeqOrder = (idx, dir) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= seqLines.length) return;
    const arr = [...seqLines];
    const [item] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, item);
    commitLines(arr);
  };

  // 비디오 녹화용 프레임 렌더러 (연속 simTimeSec 기반 — 프리뷰 시뮬과 100% 동일한 무결점 드로잉!)
  const renderVideoFrameAtTime = useCallback((targetCanvas, tSec, aspect = '16:9') => {
    if (!targetCanvas) return;
    const isVert = aspect === '9:16';
    const W = isVert ? 720 : 1280;
    const H = isVert ? 1280 : 720;
    if (targetCanvas.width !== W || targetCanvas.height !== H) {
      targetCanvas.width = W; targetCanvas.height = H;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();

    ctx.fillStyle = '#12161C';
    ctx.fillRect(0, 0, W, H);

    const headerH = isVert ? 128 : 80;
    ctx.fillStyle = '#14B8A6';
    ctx.font = `900 ${isVert ? 16 : 13}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('BLOSSOM ATELIER · LEADLINE TIMELINE', 32, isVert ? 42 : 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isVert ? 30 : 22}px Pretendard, sans-serif`;
    ctx.fillText(docDisplayTitle, 32, isVert ? 88 : 58);

    const items = simTimeline.items;
    const total = Math.max(1, items.length);
    const tClamped = Math.max(0, Math.min(simTimeline.totalSec, tSec));
    let curItem = items[0] || null;
    for (let i = 0; i < items.length; i++) {
      if (tClamped < items[i].endSec || i === items.length - 1) { curItem = items[i]; break; }
    }
    const curStepNum = curItem ? curItem.idx + 1 : 1;

    ctx.fillStyle = previewStyle === 'metallic' ? activeLeadFinish.hex : (curItem?.sl?.color || '#0F766E');
    ctx.beginPath(); ctx.roundRect(W - 190, isVert ? 36 : 18, 158, 44, 14); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 19px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`STEP ${String(curStepNum).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, W - 111, isVert ? 58 : 40);
    ctx.textBaseline = 'alphabetic';

    const footerH = isVert ? 116 : 64;
    const padX = isVert ? 32 : 64;
    const cardY = headerH + 14;
    const cardW = W - padX * 2;
    const cardH = H - headerH - footerH - 28;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(padX, cardY, cardW, cardH, 24); ctx.fill();

    const sc = Math.min((cardW - 56) / Math.max(20, effBoardW), (cardH - 56) / Math.max(20, effBoardH));
    const ox = padX + (cardW - effBoardW * sc) / 2;
    const oy = cardY + (cardH - effBoardH * sc) / 2;

    if (uploadedImg && previewUnderlayPct > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.18, previewUnderlayPct / 100);
      ctx.drawImage(uploadedImg, ox, oy, effBoardW * sc, effBoardH * sc);
      ctx.restore();
    }

    const drawItems = [];
    items.forEach((it) => {
      if (tClamped <= it.startSec + 0.0005) return;
      if (tClamped >= it.drawEndSec) {
        drawItems.push({ sl: it.sl, seqNum: it.idx + 1, pts: it.sl.points, frac: 1, isCurrent: false });
      } else {
        const lin = (tClamped - it.startSec) / Math.max(0.05, it.drawEndSec - it.startSec);
        const eased = lin * 0.78 + (0.5 - 0.5 * Math.cos(Math.PI * lin)) * 0.22;
        const partPts = getPartialPolyline(it.sl.points, eased);
        if (partPts.length >= 2) {
          drawItems.push({ sl: it.sl, seqNum: it.idx + 1, pts: partPts, frac: eased, isCurrent: true });
        }
      }
    });

    renderUnifiedLeadlineNetwork(ctx, drawItems, {
      ox, oy, sc,
      strokePx: Math.max(5, strokePx * 1.25),
      renderStyle: previewStyle,
      leadFinish: activeLeadFinish,
      showArrows: true,
      showBadges: true,
      showJoints: false,
      junctions,
      isLightBackdrop: true
    });

    ctx.fillStyle = '#94A3B8';
    ctx.font = `700 ${isVert ? 17 : 13}px Pretendard, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${studioName} · ${curItem?.sl?.memo || '납선 부착 순서'}`, padX, H - (isVert ? 42 : 24));
    ctx.textAlign = 'right';
    ctx.fillStyle = '#2DD4BF';
    ctx.font = `900 ${isVert ? 18 : 14}px ui-monospace, monospace`;
    ctx.fillText(brandHandle, W - padX, H - (isVert ? 42 : 24));
    ctx.restore();
  }, [docDisplayTitle, simTimeline, effBoardW, effBoardH, uploadedImg, previewUnderlayPct, strokePx, previewStyle, activeLeadFinish, junctions, studioName, brandHandle]);

  // 우측 영상 프리뷰 캔버스 동기화
  useEffect(() => {
    if (rightTab === 'video' && !recordingVideo) {
      renderVideoFrameAtTime(videoCanvasRef.current, simTimeSec, exportAspect);
    }
  }, [rightTab, recordingVideo, simTimeSec, exportAspect, renderVideoFrameAtTime]);

  // ★ 단일 Ref 기반 무결점 60fps 시뮬레이션 루프 (StrictMode 이중 스킵 & 프레임 드롭 0%!)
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
        // 현재 활성 구간 내부만 매끄럽게 무한 반복
        const curItem = simTimeline.items.find((it, i) => simTimeRef.current < it.endSec || i === simTimeline.items.length - 1);
        if (curItem && nextT >= curItem.endSec) {
          nextT = curItem.startSec;
        }
      } else if (nextT >= simTimeline.totalSec) {
        if (ptLoopAll) {
          nextT = 0;
        } else {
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
    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [ptPlaying, ptSpeed, ptLoopAll, ptLoopSingle, recordingVideo, simTimeline, rightTab, canvasMode]);

  const handleExportVideo = async (aspectMode) => {
    if (!simTimeline.items.length) return notify('먼저 타임라인에 납선 순서를 1개 이상 그려주세요.');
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
        a.href = url;
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.download = `${docDisplayTitle.replace(/\s+/g, '_')}_납선타임라인_${isVert ? '9x16' : '16x9'}.${ext}`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      };
    });

    rec.start();
    const fps = 30;
    const playDurationSec = simTimeline.totalSec / Math.max(0.25, ptSpeed);
    const totalF = Math.max(30, Math.ceil((playDurationSec + 0.9) * fps));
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
    notify(`🎬 납선 순서 영상 (${isVert ? '9:16 릴스' : '16:9 PT'}) 저장 완료!`);
  };

  const handlePrintHandout = () => {
    const orderC = document.createElement('canvas');
    renderMainCanvas(orderC, { offscreen: true, w: 960, h: 720, forceEdit: true, hideSeq: false });
    const orderImg = orderC.toDataURL('image/png');
    const cutC = document.createElement('canvas');
    renderMainCanvas(cutC, { offscreen: true, w: 960, h: 720, forceEdit: true, hideSeq: true });
    const cutImg = cutC.toDataURL('image/png');

    const stepsHtml = workshopSteps.filter(Boolean).map((s, i) => `<div style="margin:4px 0;font-size:11.5px;"><b>${String(i + 1).padStart(2, '0')}.</b> ${s}</div>`).join('');
    const seqTableHtml = seqLines.map((sl, i) => `<span style="display:inline-flex;align-items:center;gap:4px;margin:2px 6px 2px 0;font-size:10.5px;"><b style="background:${sl.color};color:#fff;padding:1px 6px;border-radius:99px;font-family:monospace;">${String(i + 1).padStart(2, '0')}</b> ${sl.memo} (${(polyLenMm(sl.points) / 10).toFixed(1)}cm)</span>`).join('');

    const isLand = printMode === '1page_land';
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${docDisplayTitle} — 블라썸 수업 유인물</title>
      <style>
        @page { size: ${isLand ? 'A4 landscape' : 'A4 portrait'}; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#f1f5f9; }
        .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 16px; border:0; border-radius:8px; background:#14b8a6; color:#0f172a; font-weight:900; cursor:pointer; }
        .sheet { width:${isLand ? '297mm' : '210mm'}; height:${isLand ? '210mm' : '297mm'}; margin:10px auto; padding:12mm; background:#fff; box-sizing:border-box; page-break-after:always; }
        .hd { display:flex; justify-content:space-between; font-size:12px; border-bottom:2px solid #0f766e; padding-bottom:5px; margin-bottom:6mm; }
        .box { border:1px solid #e2e8f0; border-radius:10px; display:flex; align-items:center; justify-content:center; overflow:hidden; }
        .box img { max-width:100%; max-height:100%; object-fit:contain; }
        @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
      </style></head><body>
      <div class="bar"><span style="font-size:12px;font-weight:700;">배율 100% (실제 크기)로 인쇄하세요 · ${studioName}</span><button onclick="window.print()">A4 인쇄 / PDF 저장</button></div>
      ${isLand ? `
        <div class="sheet">
          <div class="hd"><b>${docDisplayTitle} — 블라썸 납선 순서 &amp; 원데이 가이드</b><span>${effBoardW}×${effBoardH}mm · 총 납선 ${bomStats.totalCm}cm</span></div>
          <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:8mm;">
            <div class="box" style="height:152mm;"><img src="${orderImg}" /></div>
            <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px;background:#fafaf9;">
              <div style="font-size:12.5px;font-weight:900;color:#0f766e;margin-bottom:6px;">WORKSHOP GUIDE</div>
              ${stepsHtml}
              <div style="margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;">${seqTableHtml}</div>
              <div style="margin-top:10px;font-size:10px;color:#64748b;font-weight:700;">${studioName} · ${brandHandle}</div>
            </div>
          </div>
        </div>` : `
        <div class="sheet">
          <div class="hd"><b>${docDisplayTitle} — 1P 컷팅용 실측 도안</b><span>${effBoardW}×${effBoardH}mm · 100% 실제 크기</span></div>
          <div class="box" style="height:240mm;"><img src="${cutImg}" /></div>
        </div>
        <div class="sheet">
          <div class="hd"><b>${docDisplayTitle} — 2P 납선 타임라인 &amp; 수업 카드</b><span>총 납선 ${bomStats.totalCm}cm (${bomStats.totalM}m)</span></div>
          <div class="box" style="height:142mm;"><img src="${orderImg}" /></div>
          <div style="margin-top:6mm;border:1px solid #cbd5e1;border-radius:10px;padding:12px;background:#fafaf9;">
            <div style="font-size:12.5px;font-weight:900;color:#0f766e;margin-bottom:6px;">WORKSHOP GUIDE · ${studioName}</div>
            ${stepsHtml}
            <div style="margin-top:8px;padding-top:6px;border-top:1px dashed #cbd5e1;">${seqTableHtml}</div>
          </div>
        </div>`}
      </body></html>`);
    win.document.close();
  };

  const ui = {
    bg: isDark ? 'bg-[#111419] text-[#F2EFEA]' : 'bg-[#F3F1EC] text-[#1C2120]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E2DDD4]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF9F5] border-[#E5E0D6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F1EC] border-[#DDD8CE] text-[#1C2120]',
    act: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const leftCollapsed = leftW <= 56;
  const rightCollapsed = rightW <= 56;

  return (
    <div ref={rootRef} className={`h-full w-full flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) handleUploadBlueprint(f);
        }}
      />

      {/* [상단 헤더] 컴팩트 1행 + 도안 업로드 + 여백 크롭 + 좌/우 폭 슬라이더 */}
      <div className={`shrink-0 px-2.5 sm:px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-[#0F766E] text-white font-mono text-[10px] font-black tracking-wider">BLOSSOM LEADLINE</span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" /> {uploadedImg ? '도안 변경' : '도안 업로드'}
          </button>

          {uploadedImg && (
            <button
              type="button"
              onClick={() => {
                const next = !autoCropEnabled;
                setAutoCropEnabled(next);
                if (rawImg) applyBlueprintImage(rawImg, next);
                notify(next ? '여백 자동 크롭 ON (도안을 크게 맞춥니다)' : '원본 여백 그대로 표시');
              }}
              className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${autoCropEnabled ? ui.act : ui.btn}`}
              title="불러온 도안 바깥의 빈 흰 여백을 자동으로 잘라 캔버스에 꽉 채웁니다"
            >
              여백크롭 {autoCropEnabled ? 'ON' : 'OFF'}
            </button>
          )}

          <div className="hidden md:flex items-center gap-1 text-[10.5px] font-mono">
            {[100, 150, 200].map((pw) => (
              <button
                key={pw}
                type="button"
                onClick={() => {
                  const ar = uploadedImg ? uploadedImg.width / Math.max(1, uploadedImg.height) : effBoardW / Math.max(1, effBoardH);
                  setEffBoardW(pw);
                  setEffBoardH(Math.max(30, Math.round(pw / ar)));
                }}
                className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${effBoardW === pw ? ui.act : ui.btn}`}
              >
                {pw}
              </button>
            ))}
            <input type="number" min={20} max={600} step={0.5} value={effBoardW} onChange={(e) => rescaleBoardExact(Number(e.target.value), effBoardH)} className={`w-14 h-7 px-1 rounded-lg border text-center font-bold ${ui.sub}`} title="원본 도안 실제 가로(mm)" />
            <span>×</span>
            <input type="number" min={20} max={600} step={0.5} value={effBoardH} onChange={(e) => rescaleBoardExact(effBoardW, Number(e.target.value))} className={`w-14 h-7 px-1 rounded-lg border text-center font-bold ${ui.sub}`} title="원본 도안 실제 세로(mm)" />
            <span className={ui.muted}>mm</span>
            <button
              type="button"
              onClick={() => setDimLocked((v) => !v)}
              title={dimLocked ? '치수 잠금 ON: 도안을 다시 올려도 입력한 실측 치수가 임의로 바뀌지 않습니다' : '치수 잠금 OFF'}
              className={`h-7 px-1.5 rounded-lg border inline-flex items-center gap-0.5 font-sans font-bold cursor-pointer ${dimLocked ? ui.act : ui.btn}`}
            >
              {dimLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => { setDrawTool((t) => (t === 'calibrate' ? 'trace' : 'calibrate')); setCalibratePts([]); notify('📏 도안 위의 기준이 되는 두 점을 차례로 클릭해 실측(mm)을 보정하세요.'); }}
              title="2점 실측 자 보정: 도안의 특정 구간을 클릭해 0.1mm 단위로 실제 치수 맞춤"
              className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 font-sans font-bold cursor-pointer ${drawTool === 'calibrate' ? 'bg-rose-600 text-white border-rose-500' : ui.btn}`}
            >
              <Ruler className="w-3 h-3" /> 실측보정
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isDesktop && (
            <>
              <button
                type="button"
                onClick={() => setLayoutPopoverOpen((v) => !v)}
                className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${layoutPopoverOpen ? ui.act : ui.btn}`}
                title="좌우 패널 폭을 슬라이더로 자유롭게 조절합니다"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> <span>좌우 폭</span>
              </button>
              <button
                type="button"
                onClick={() => setLeftW((w) => (w <= 56 ? 236 : 44))}
                title="좌측 타임라인 접기/펼치기"
                className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!leftCollapsed ? ui.act : ui.btn}`}
              >
                <PanelLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRightW((w) => (w <= 56 ? 282 : 44))}
                title="우측 인스펙터 접기/펼치기"
                className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!rightCollapsed ? ui.act : ui.btn}`}
              >
                <PanelRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const maxNow = leftCollapsed && rightCollapsed;
                  setLeftW(maxNow ? 236 : 44);
                  setRightW(maxNow ? 282 : 44);
                }}
                title="도안 집중 풀캔버스 (Tab)"
                className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${leftCollapsed && rightCollapsed ? 'bg-slate-900 text-white border-slate-900' : ui.btn}`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button type="button" onClick={handlePrintHandout} className="h-8 px-2.5 rounded-xl bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> A4 유인물
          </button>
          {typeof onClose === 'function' && (
            <button type="button" onClick={onClose} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ★ 명시적 좌우 패널 폭 슬라이더 플로팅 바 */}
      {isDesktop && layoutPopoverOpen && (
        <div className={`shrink-0 px-4 py-2 border-b flex flex-wrap items-center justify-between gap-4 text-[11px] ${ui.sub}`}>
          <div className="flex items-center gap-5 flex-wrap">
            <label className="inline-flex items-center gap-2 font-bold">
              <span>좌측 타임라인 폭</span>
              <input type="range" min={44} max={420} value={leftW} onChange={(e) => setLeftW(Number(e.target.value))} className="w-32 accent-[#0F766E]" />
              <span className="font-mono text-[#0F766E] w-11">{leftCollapsed ? '접힘' : `${leftW}px`}</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold">
              <span>우측 인스펙터 폭</span>
              <input type="range" min={44} max={460} value={rightW} onChange={(e) => setRightW(Number(e.target.value))} className="w-32 accent-[#0F766E]" />
              <span className="font-mono text-[#0F766E] w-11">{rightCollapsed ? '접힘' : `${rightW}px`}</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { setLeftW(236); setRightW(282); }} className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>기본 비율</button>
            <button type="button" onClick={() => { setLeftW(44); setRightW(44); }} className="h-7 px-2.5 rounded-lg bg-[#0F766E] text-white font-bold cursor-pointer">도안 최대화</button>
            <button type="button" onClick={() => setLayoutPopoverOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      )}

      {/* 본문 3단 능동형 플렉스 워크벤치 (고정 col-span 제거 -> 슬라이드 리사이징 100%!) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* [좌측 패널] 납선 시퀀스 타임라인 (슬라이드 리사이즈 & 아이콘 레일 자동 전환) */}
        {isDesktop && (
          <>
            <aside
              style={{ width: `${leftW}px` }}
              className={`shrink-0 border-r flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}
            >
              {leftCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  <button type="button" onClick={() => setLeftW(236)} title="타임라인 펼치기" className={`w-8 h-8 rounded-xl border flex flex-col items-center justify-center cursor-pointer ${ui.btn}`}>
                    <Layers className="w-4 h-4 text-[#0F766E]" />
                  </button>
                  <span className="font-mono text-[10px] font-black text-[#0F766E]">{seqLines.length}</span>
                </div>
              ) : (
                <>
                  <div className={`shrink-0 px-2.5 py-2 border-b flex items-center justify-between gap-1 ${ui.sub}`}>
                    <span className="text-[11px] font-black inline-flex items-center gap-1 truncate"><Layers className="w-3.5 h-3.5 text-[#0F766E] shrink-0" /> 타임라인 ({seqLines.length})</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {seqLines.length >= 2 && (
                        <button type="button" onClick={handleMergeAllChains} title="이어진 선 일괄 통합" className="h-6 px-1.5 rounded-md bg-[#0F766E]/12 text-[#0F766E] text-[9.5px] font-extrabold cursor-pointer">
                          통합
                        </button>
                      )}
                      {seqLines.length > 0 && (
                        <button type="button" onClick={() => { commitLines([]); setSelectedSeqId(''); }} className="text-[10px] font-bold text-rose-500 cursor-pointer px-1">비우기</button>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {seqLines.length === 0 ? (
                      <div className={`p-4 rounded-xl border border-dashed text-center text-[10.5px] space-y-1.5 ${ui.sub} ${ui.muted}`}>
                        <Sparkles className="w-5 h-5 mx-auto text-[#0F766E]" />
                        <div className="font-bold">도안 선을 따라 그려보세요</div>
                        <div>끝점에 가까이 가면 시안 링으로 0.00mm 자동 접합됩니다.</div>
                      </div>
                    ) : (
                      seqLines.map((sl, idx) => {
                        const isSel = sl.id === selectedSeqId;
                        const cm = (polyLenMm(sl.points) / 10).toFixed(1);
                        return (
                          <div
                            key={sl.id}
                            onMouseEnter={() => setHoveredSeqId(sl.id)}
                            onMouseLeave={() => setHoveredSeqId('')}
                            onClick={() => setSelectedSeqId(sl.id)}
                            className={`p-2 rounded-xl border transition-all cursor-pointer space-y-1 ${isSel ? 'border-[#0F766E] bg-[#0F766E]/10' : ui.sub}`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <label
                                  title="이 선 색상 바꾸기"
                                  onClick={(e) => e.stopPropagation()}
                                  className="relative shrink-0 cursor-pointer"
                                >
                                  <span style={{ backgroundColor: sl.color }} className="px-1.5 py-0.5 rounded-full text-white font-mono text-[10px] font-black block">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <input
                                    type="color"
                                    value={sl.color}
                                    onChange={(e) => setSeqLines((prev) => prev.map((x) => (x.id === sl.id ? { ...x, color: e.target.value } : x)))}
                                    className="sr-only"
                                  />
                                </label>
                                <input
                                  type="text"
                                  value={sl.memo}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => setSeqLines((prev) => prev.map((x) => (x.id === sl.id ? { ...x, memo: e.target.value } : x)))}
                                  className="min-w-0 flex-1 bg-transparent text-[11px] font-bold outline-none"
                                />
                              </div>
                              <span className="font-mono text-[9.5px] font-bold text-[#0F766E] shrink-0">{cm}cm</span>
                            </div>
                            <div className="flex items-center justify-between pt-0.5">
                              <div className="flex items-center gap-0.5">
                                <button type="button" onClick={(e) => { e.stopPropagation(); moveSeqOrder(idx, -1); }} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); moveSeqOrder(idx, 1); }} disabled={idx === seqLines.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); handleMergeSelectedWithNeighbor(sl.id); }} title="맞닿은 인접 선과 하나로 합치기" className="p-1 rounded hover:bg-[#0F766E]/15 text-[#0F766E] cursor-pointer"><Combine className="w-3 h-3" /></button>
                              </div>
                              <div className="flex items-center gap-0.5">
                                <button type="button" onClick={(e) => { e.stopPropagation(); setSeqLines((p) => p.map((x) => (x.id === sl.id ? { ...x, hidden: !x.hidden } : x))); }} className="p-1 rounded hover:bg-black/10 cursor-pointer">
                                  {sl.hidden ? <EyeOff className="w-3 h-3 text-slate-400" /> : <Eye className="w-3 h-3" />}
                                </button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); commitLines(seqLines.filter((x) => x.id !== sl.id)); }} className="p-1 rounded hover:bg-rose-500/15 text-rose-500 cursor-pointer">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </aside>

            {/* 좌측 슬라이드 드래그 스플리터 */}
            <div
              role="separator"
              title="드래그하여 좌측 패널 폭 조절 (더블클릭: 접기/펼치기)"
              onDoubleClick={() => setLeftW((w) => (w <= 56 ? 236 : 44))}
              onPointerDown={(e) => {
                e.preventDefault();
                resizeDragRef.current = { side: 'left', sx: e.clientX, sw: leftW };
                document.body.style.cursor = 'col-resize';
              }}
              className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 active:bg-[#0F766E]/45 transition-colors z-10"
            >
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>
          </>
        )}

        {/* [중앙 메인] 100% 능동형 풀블리드 캔버스 (편집 ↔ 라이브 프리뷰 시뮬) */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden p-1.5 sm:p-2 gap-1.5">
          {/* 컴팩트 캔버스 툴바 (편집/프리뷰 전환 + 도구 + 접합/병합 + 컬러 팔레트) */}
          <div className={`shrink-0 px-2 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-1.5 text-[11px] ${ui.card}`}>
            {/* 모드 전환: 편집 ↔ 프리뷰 시뮬 */}
            <div className={`flex items-center p-0.5 rounded-lg border shrink-0 ${ui.sub}`}>
              <button
                type="button"
                onClick={() => { setCanvasMode('edit'); setPtPlaying(false); }}
                className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'edit' ? ui.act : ui.muted}`}
              >
                <PenTool className="w-3.5 h-3.5" /> 편집
              </button>
              <button
                type="button"
                onClick={() => { setCanvasMode('preview'); setSimTimeClamped(simTimeline.totalSec); setPtPlaying(false); }}
                className={`h-7 px-2.5 rounded-md font-extrabold inline-flex items-center gap-1 cursor-pointer ${canvasMode === 'preview' ? 'bg-amber-600 text-white' : ui.muted}`}
              >
                <Sparkles className="w-3.5 h-3.5" /> 프리뷰 시뮬
              </button>
            </div>

            {canvasMode === 'edit' ? (
              <>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { id: 'trace', label: '선따기', ic: PenTool },
                    { id: 'node', label: '점편집', ic: Waypoints },
                    { id: 'move_badge', label: '번호', ic: Move },
                    { id: 'erase', label: '지우개', ic: Eraser },
                    { id: 'hand', label: '이동', ic: Hand }
                  ].map((t) => {
                    const IC = t.ic;
                    return (
                      <button key={t.id} type="button" onClick={() => setDrawTool(t.id)} className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${drawTool === t.id ? ui.act : ui.btn}`}>
                        <IC className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{t.label}</span>
                      </button>
                    );
                  })}
                  <button type="button" onClick={handleUndo} disabled={!history.length} title="되돌리기 (Ctrl+Z)" className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`}><RotateCcw className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={handleRedo} disabled={!future.length} title="다시실행 (Ctrl+Y)" className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`}><RotateCw className="w-3.5 h-3.5" /></button>
                </div>

                {/* 컬러 팔레트 스위치 + 자석 + 원클릭 접합 */}
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setPaletteOpen((v) => !v)}
                    className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1.5 cursor-pointer ${paletteOpen ? ui.act : ui.btn}`}
                    title="색상 팔레트 열기/닫기"
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-white/80 shadow-xs" style={{ backgroundColor: activeColor }} />
                    <Palette className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">팔레트</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMagnetEnabled((m) => !m)}
                    className={`h-7 px-2 rounded-lg border font-black inline-flex items-center gap-1 cursor-pointer ${magnetEnabled ? 'bg-emerald-600 text-white border-emerald-500' : ui.btn}`}
                    title="끝점(시안) · T-접합(앰버) · 중심선(에메랄드) 3단계 자석 스냅"
                  >
                    <Magnet className="w-3.5 h-3.5" /> <span className="hidden sm:inline">자석</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoWeldAll}
                    disabled={seqLines.length < 2}
                    className={`h-7 px-2 rounded-lg border font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 ${junctions.nearGaps.length > 0 ? 'bg-amber-500 text-slate-950 border-amber-400 animate-pulse' : ui.btn}`}
                    title="근접 끝점과 T-접합을 0.00mm로 정밀 용접해 어긋남을 제거합니다"
                  >
                    <Combine className="w-3.5 h-3.5" /> 접합{junctions.nearGaps.length > 0 ? `(${junctions.nearGaps.length})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={handlePolishAllLines}
                    disabled={!seqLines.length}
                    className={`h-7 px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 ${ui.btn}`}
                    title="끝점과 교차점을 0.00mm로 고정한 채 전체 납선의 손떨림만 매끄럽게 정제합니다"
                  >
                    <Sparkles className="w-3 h-3 text-[#0F766E]" /> <span className="hidden xl:inline">매끈보정</span>
                  </button>
                </div>
              </>
            ) : (
              /* 프리뷰 시뮬 상단 스타일 바 */
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className={`flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
                  <button type="button" onClick={() => setPreviewStyle('metallic')} className={`h-6 px-2 rounded font-bold cursor-pointer ${previewStyle === 'metallic' ? ui.act : ui.muted}`}>실물 메탈릭</button>
                  <button type="button" onClick={() => setPreviewStyle('color')} className={`h-6 px-2 rounded font-bold cursor-pointer ${previewStyle === 'color' ? ui.act : ui.muted}`}>시퀀스 컬러</button>
                </div>
                {previewStyle === 'metallic' && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {LEAD_FINISHES.map((lf) => (
                      <button
                        key={lf.id}
                        type="button"
                        onClick={() => setLeadFinishId(lf.id)}
                        className={`h-6 px-1.5 rounded-md border inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-all ${leadFinishId === lf.id ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] dark:text-emerald-300' : ui.btn}`}
                      >
                        <span className="w-3 h-3 rounded-xs border border-black/15" style={{ background: `linear-gradient(135deg, ${lf.hi}, ${lf.hex}, ${lf.lo})` }} />
                        <span className="hidden xl:inline">{lf.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className={`flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
                  {[
                    { id: 'white', l: '화이트' },
                    { id: 'window', l: '창가' },
                    { id: 'lightbox', l: '라이트박스' }
                  ].map((b) => (
                    <button key={b.id} type="button" onClick={() => setPreviewBg(b.id)} className={`h-6 px-2 rounded font-bold cursor-pointer ${previewBg === b.id ? 'bg-slate-900 text-white' : ui.muted}`}>{b.l}</button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ★ 블라썸 오리지널 에디토리얼 컬러 덱 (테마 카드 + HSL 스펙트럼 바 · 타사 동그라미 UI 완전 차별화!) */}
          {canvasMode === 'edit' && paletteOpen && (
            <div className={`shrink-0 p-2.5 rounded-2xl border space-y-2 text-[11px] ${ui.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* 4개 큐레이션 무드 테마 카드 */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {ATELIER_COLOR_THEMES.map((tm) => {
                    const active = tm.id === colorThemeId;
                    return (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => {
                          setColorThemeId(tm.id);
                          setActiveColor(tm.colors[0]);
                          if (seqLines.length > 0) {
                            commitLines(seqLines.map((x, i) => ({ ...x, color: tm.colors[i % tm.colors.length] })));
                            notify(`[${tm.name}] 컬러 무드가 전체 타임라인에 적용되었습니다.`);
                          }
                        }}
                        className={`h-7 px-2.5 rounded-lg border inline-flex items-center gap-1.5 font-bold cursor-pointer ${active ? ui.act : ui.btn}`}
                      >
                        <span className="inline-flex h-3 w-7 rounded-sm overflow-hidden border border-black/10">
                          {tm.colors.slice(0, 4).map((c) => <span key={c} style={{ backgroundColor: c }} className="flex-1 h-full" />)}
                        </span>
                        <span className="text-[10.5px]">{tm.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 text-[10.5px] font-bold cursor-pointer">
                    <input type="checkbox" checked={autoCycleColor} onChange={(e) => setAutoCycleColor(e.target.checked)} className="accent-[#0F766E]" /> 자동 배색
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (!seqLines.length) return;
                      commitLines(seqLines.map((x) => ({ ...x, color: activeColor })));
                      notify('모든 납선에 현재 톤을 통일 적용했습니다.');
                    }}
                    className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${ui.btn}`}
                  >
                    전체 통일
                  </button>
                </div>
              </div>

              {/* 2행: 스튜디오 HSL 스펙트럼 슬라이더 + 아키텍트 스와치 칩 */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/5 dark:border-white/5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border font-mono text-[10px] font-black" style={{ borderColor: activeColor }}>
                    <span className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: activeColor }} />
                    {activeColor.toUpperCase()}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[10px] font-bold">
                    <span className={ui.muted}>색상</span>
                    <input
                      type="range"
                      min={0}
                      max={359}
                      value={hueVal}
                      onChange={(e) => {
                        const h = Number(e.target.value);
                        setHueVal(h);
                        const hex = hslToHex(h, 76, lightVal);
                        setActiveColor(hex);
                        if (selectedSeqId) setSeqLines((prev) => prev.map((x) => (x.id === selectedSeqId ? { ...x, color: hex } : x)));
                      }}
                      style={{ background: 'linear-gradient(90deg, #ef4444, #f59e0b, #10b981, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)' }}
                      className="w-28 h-2 rounded-full appearance-none cursor-pointer"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[10px] font-bold">
                    <span className={ui.muted}>명도</span>
                    <input
                      type="range"
                      min={18}
                      max={62}
                      value={lightVal}
                      onChange={(e) => {
                        const l = Number(e.target.value);
                        setLightVal(l);
                        const hex = hslToHex(hueVal, 76, l);
                        setActiveColor(hex);
                        if (selectedSeqId) setSeqLines((prev) => prev.map((x) => (x.id === selectedSeqId ? { ...x, color: hex } : x)));
                      }}
                      className="w-20 h-2 accent-[#0F766E] cursor-pointer"
                    />
                  </label>
                  <button type="button" onClick={handleSaveCustomColor} className={`h-6 px-2 rounded-md border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}>
                    <Plus className="w-3 h-3" /> 덱 저장
                  </button>
                </div>

                {/* 현재 테마 6색 사각 건축 칩 + 사용자 저장 칩 */}
                <div className="flex items-center gap-1 flex-wrap">
                  {[...activeTheme.colors, ...customColors.filter((c) => !activeTheme.colors.includes(c))].slice(0, 10).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        setActiveColor(hex);
                        if (selectedSeqId) setSeqLines((prev) => prev.map((x) => (x.id === selectedSeqId ? { ...x, color: hex } : x)));
                      }}
                      style={{ backgroundColor: hex }}
                      title={hex}
                      className={`h-5 w-7 rounded-md border cursor-pointer transition-transform ${activeColor.toLowerCase() === hex.toLowerCase() ? 'ring-2 ring-offset-1 ring-[#0F766E] scale-105 border-white' : 'border-black/15 hover:scale-105'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 풀블리드 캔버스 스테이지 */}
          <div
            ref={canvasBoxRef}
            onWheel={(e) => {
              e.preventDefault();
              const f = e.deltaY < 0 ? 1.12 : 0.89;
              setViewZoom((z) => Math.max(0.45, Math.min(5.0, Number((z * f).toFixed(2)))));
            }}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                setLivePts(null);
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                pinchRef.current = { dist: Math.hypot(dx, dy), z0: viewZoom, mx, my, px0: viewPan.x, py0: viewPan.y };
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchRef.current) {
                e.preventDefault();
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                const nz = Math.max(0.45, Math.min(5.0, Number((pinchRef.current.z0 * (Math.hypot(dx, dy) / Math.max(12, pinchRef.current.dist))).toFixed(2))));
                setViewZoom(nz);
                setViewPan({ x: Math.round(pinchRef.current.px0 + (mx - pinchRef.current.mx)), y: Math.round(pinchRef.current.py0 + (my - pinchRef.current.my)) });
              }
            }}
            onTouchEnd={(e) => { if (e.touches.length < 2) pinchRef.current = null; }}
            className="flex-1 min-h-[260px] w-full rounded-2xl border border-black/10 relative overflow-hidden"
          >
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => { if (pinchRef.current) return; handlePointerDown(e); }}
              onPointerMove={(e) => { if (pinchRef.current) return; handlePointerMove(e); }}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => { if (!livePts && !panDragRef.current && !dragNodeRef.current && !dragBadgeRef.current) setSnapCursor(null); }}
              style={{ width: `${boxPx.w}px`, height: `${boxPx.h}px` }}
              className={`block touch-none ${
                canvasMode === 'preview' || drawTool === 'hand'
                  ? 'cursor-grab active:cursor-grabbing'
                  : drawTool === 'trace'
                  ? 'cursor-crosshair'
                  : 'cursor-pointer'
              }`}
            />

            {/* 우하단 플로팅 줌 컨트롤 */}
            <div className={`absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${ui.card}`}>
              <button type="button" onClick={() => setViewZoom((z) => Math.max(0.45, Number((z - 0.2).toFixed(2))))} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setViewZoom(1); setViewPan({ x: 0, y: 0 }); }} className="h-7 px-1.5 rounded-lg hover:bg-black/10 font-mono text-[10.5px] font-black cursor-pointer min-w-[44px]">{Math.round(viewZoom * 100)}%</button>
              <button type="button" onClick={() => setViewZoom((z) => Math.min(5.0, Number((z + 0.2).toFixed(2))))} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
            </div>

            {/* 좌하단 실시간 스냅 & 접합 상태 뱃지 */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[10px] font-bold backdrop-blur-md flex items-center gap-2">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> 접합 {junctions.joined.length}</span>
              {junctions.nearGaps.length > 0 && (
                <span className="text-amber-300">미세틈 {junctions.nearGaps.length}곳</span>
              )}
              <span className="font-mono opacity-80">{bomStats.totalCm}cm</span>
            </div>

            {/* 프리뷰 시뮬레이션 전용 플로팅 재생 컨트롤 (연속 호길이 타임라인 — 팝인 0%!) */}
            {canvasMode === 'preview' && visibleSeqLines.length > 0 && (
              <div className={`absolute top-2.5 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md flex items-center gap-2 text-[11px] max-w-[96%] overflow-x-auto ${ui.card}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) {
                      setSimTimeClamped(0);
                    }
                    setPtPlaying((v) => !v);
                  }}
                  className="h-7 px-3 rounded-full bg-[#0F766E] text-white font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {ptPlaying ? '정지' : '순서 시뮬'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPtPlaying(false);
                    const prevIdx = Math.max(0, activeSimInfo.idx - 1);
                    setSimTimeClamped(simTimeline.items[prevIdx]?.drawEndSec || 0);
                  }}
                  className="p-1 rounded-full hover:bg-black/10 cursor-pointer shrink-0"
                  title="이전 구간"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={Math.round((simTimeSec / Math.max(0.01, simTimeline.totalSec)) * 1000)}
                  onChange={(e) => {
                    setPtPlaying(false);
                    setSimTimeClamped((Number(e.target.value) / 1000) * simTimeline.totalSec);
                  }}
                  className="w-24 sm:w-32 accent-[#0F766E] shrink-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    setPtPlaying(false);
                    const nextIdx = Math.min(simTimeline.items.length - 1, activeSimInfo.idx + 1);
                    setSimTimeClamped(simTimeline.items[nextIdx]?.drawEndSec || simTimeline.totalSec);
                  }}
                  className="p-1 rounded-full hover:bg-black/10 cursor-pointer shrink-0"
                  title="다음 구간"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[10px] font-black text-[#0F766E] shrink-0">
                  L{String(activeSimInfo.idx + 1).padStart(2, '0')}/{String(visibleSeqLines.length).padStart(2, '0')}
                </span>
                <button type="button" onClick={() => setPtSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))} className={`h-6 px-2 rounded-full border font-mono text-[10px] font-black cursor-pointer shrink-0 ${ui.btn}`} title="재생 배속">
                  {ptSpeed}x
                </button>
                <button type="button" onClick={() => setShowSimBadges((v) => !v)} className={`h-6 px-2 rounded-full border text-[10px] font-bold cursor-pointer shrink-0 ${showSimBadges ? ui.act : ui.btn}`}>번호</button>
                <button type="button" onClick={() => setShowSimArrows((v) => !v)} className={`h-6 px-2 rounded-full border text-[10px] font-bold cursor-pointer shrink-0 ${showSimArrows ? ui.act : ui.btn}`}>방향</button>
                <button type="button" onClick={() => setShowPreviewJoints((v) => !v)} className={`h-6 px-2 rounded-full border text-[10px] font-bold cursor-pointer shrink-0 ${showPreviewJoints ? ui.act : ui.btn}`}>접합점</button>
                <label className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] shrink-0">
                  <span>도안</span>
                  <input type="range" min={0} max={100} value={previewUnderlayPct} onChange={(e) => setPreviewUnderlayPct(Number(e.target.value))} className="w-14 accent-[#0F766E]" />
                </label>
              </div>
            )}
          </div>

          {/* 하단 컴팩트 1행 컨트롤 바 */}
          <div className={`shrink-0 px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono ${ui.card}`}>
            <div className="flex items-center gap-3 flex-wrap">
              <label className="inline-flex items-center gap-1.5">납선 폭 <input type="range" min={3} max={12} step={0.5} value={strokePx} onChange={(e) => setStrokePx(Number(e.target.value))} className="w-20 accent-[#0F766E]" /> <b>{strokePx}</b></label>
              <label className="inline-flex items-center gap-1.5">도안 농도 <input type="range" min={0} max={100} value={origLineOpacity} onChange={(e) => setOrigLineOpacity(Number(e.target.value))} className="w-20 accent-[#0F766E]" /> <b>{origLineOpacity}%</b></label>
              <label className="inline-flex items-center gap-1 font-sans font-bold cursor-pointer">
                <input type="checkbox" checked={autoWeldOn} onChange={(e) => setAutoWeldOn(e.target.checked)} className="accent-[#0F766E]" /> 자동 접합
              </label>
              <label className="inline-flex items-center gap-1 font-sans font-bold cursor-pointer">
                <input type="checkbox" checked={dedupeOverlapOn} onChange={(e) => setDedupeOverlapOn(e.target.checked)} className="accent-[#0F766E]" /> 겹침 정리
              </label>
            </div>
            <div className="font-sans text-[10px] font-bold hidden xl:flex items-center gap-2">
              <span className="text-cyan-600 dark:text-cyan-400">◎ 끝점 연결</span>
              <span className="text-amber-600 dark:text-amber-400">⊕ T-접합</span>
              <span className="text-emerald-600 dark:text-emerald-400">○ 중심선</span>
            </div>
          </div>
        </main>

        {/* [우측 패널] 통합 인스펙터 (슬라이드 리사이즈 & 아이콘 레일 자동 전환) */}
        {isDesktop && (
          <>
            <div
              role="separator"
              title="드래그하여 우측 인스펙터 폭 조절 (더블클릭: 접기/펼치기)"
              onDoubleClick={() => setRightW((w) => (w <= 56 ? 282 : 44))}
              onPointerDown={(e) => {
                e.preventDefault();
                resizeDragRef.current = { side: 'right', sx: e.clientX, sw: rightW };
                document.body.style.cursor = 'col-resize';
              }}
              className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 active:bg-[#0F766E]/45 transition-colors z-10"
            >
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>

            <aside
              style={{ width: `${rightW}px` }}
              className={`shrink-0 border-l flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}
            >
              {rightCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  {[
                    { id: 'bom', ic: Calculator, l: '물량·원가' },
                    { id: 'handout', ic: Printer, l: '수업 카드' },
                    { id: 'video', ic: Film, l: 'PT·릴스영상' }
                  ].map((tb) => {
                    const IC = tb.ic;
                    return (
                      <button key={tb.id} type="button" title={tb.l} onClick={() => { setRightTab(tb.id); setRightW(282); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightTab === tb.id ? ui.act : ui.btn}`}>
                        <IC className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className={`p-1.5 border-b grid grid-cols-3 gap-1 ${ui.sub}`}>
                    {[
                      { id: 'bom', label: '물량·원가', ic: Calculator },
                      { id: 'handout', label: '수업 카드', ic: Printer },
                      { id: 'video', label: 'PT·릴스', ic: Film }
                    ].map((tb) => {
                      const IC = tb.ic;
                      return (
                        <button key={tb.id} type="button" onClick={() => { setRightTab(tb.id); if (tb.id === 'video') { setSimTimeClamped(0); setPtPlaying(visibleSeqLines.length > 0); } }} className={`h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${rightTab === tb.id ? ui.act : ui.muted}`}>
                          <IC className="w-3.5 h-3.5" /> {tb.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-3">
                    {rightTab === 'bom' && (
                      <>
                        <div className="p-3.5 rounded-2xl bg-[#0F766E] text-white space-y-1">
                          <div className="text-[10.5px] opacity-85">준비할 납선 총 길이 ({studentCount}명 · {doubleSided ? '양면' : '단면'})</div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-[26px] font-mono font-black">{bomStats.totalCm}cm</span>
                            <span className="text-[16px] font-mono font-black">{bomStats.estPrice.toLocaleString()}원</span>
                          </div>
                          <div className="text-[10px] font-mono opacity-90">
                            약 {bomStats.totalM}m · {rollLengthM}m 롤 {bomStats.rollsNeeded}개 (잔여 {bomStats.remainCm.toLocaleString()}cm)
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">여유분 (%)</span><input type="number" min={0} max={50} value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">선 끝 여유 (mm)</span><input type="number" min={0} max={25} value={endMarginMm} onChange={(e) => setEndMarginMm(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">수업 인원 / 작품 수</span><input type="number" min={1} max={200} value={studentCount} onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value)))} className={`w-full h-8 px-2.5 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">1롤 길이 (m)</span><input type="number" min={1} max={200} value={rollLengthM} onChange={(e) => setRollLengthM(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="col-span-2 space-y-1"><span className="font-bold">1롤 단가 (원)</span><input type="number" min={1000} step={1000} value={rollPriceKrw} onChange={(e) => setRollPriceKrw(Number(e.target.value))} className={`w-full h-8 px-2.5 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>

                        <label className="flex items-center gap-2 text-[11.5px] font-bold cursor-pointer">
                          <input type="checkbox" checked={doubleSided} onChange={(e) => setDoubleSided(e.target.checked)} className="w-4 h-4 accent-[#0F766E]" />
                          <span>양면 작업 (앞뒤 부착 ×2)</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            const txt = `[${docDisplayTitle} 납선 물량표]\n• 총 길이: ${bomStats.totalCm}cm (${bomStats.totalM}m) / ${studentCount}개 ${doubleSided ? '(양면)' : '(단면)'}\n• 필요 롤(${rollLengthM}m): ${bomStats.rollsNeeded}롤 · 예상 금액: ${bomStats.estPrice.toLocaleString()}원`;
                            navigator.clipboard?.writeText?.(txt);
                            setCopiedBom(true);
                            setTimeout(() => setCopiedBom(false), 1800);
                            notify('물량표가 복사되었습니다.');
                          }}
                          className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedBom ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copiedBom ? '복사 완료!' : '견적·발주용 물량표 복사'}
                        </button>
                      </>
                    )}

                    {rightTab === 'handout' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-black text-[#0F766E]">원데이 클래스 단계별 카드</div>
                          {workshopSteps.map((st, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-black text-[#0F766E] w-5">{String(idx + 1).padStart(2, '0')}</span>
                              <input
                                type="text"
                                value={st}
                                onChange={(e) => setWorkshopSteps((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))}
                                className={`flex-1 h-8 px-2 rounded-lg border text-[11px] outline-none ${ui.sub}`}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">공방명</span><input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className={`w-full h-8 px-2 rounded-lg border ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">워터마크</span><input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} className={`w-full h-8 px-2 rounded-lg border font-mono ${ui.sub}`} /></label>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" onClick={() => setPrintMode('2page')} className={`h-8 rounded-xl border text-[10.5px] font-bold cursor-pointer ${printMode === '2page' ? ui.act : ui.btn}`}>A4 2장 (도안+설명)</button>
                          <button type="button" onClick={() => setPrintMode('1page_land')} className={`h-8 rounded-xl border text-[10.5px] font-bold cursor-pointer ${printMode === '1page_land' ? ui.act : ui.btn}`}>A4 가로 1장 통합</button>
                        </div>
                        <button type="button" onClick={handlePrintHandout} className="w-full h-10 rounded-xl bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Printer className="w-4 h-4" /> A4 수업 유인물 인쇄 · PDF
                        </button>
                      </>
                    )}

                    {rightTab === 'video' && (
                      <>
                        <div className="rounded-xl border border-black/15 bg-[#12161C] p-2 flex items-center justify-center">
                          <canvas ref={videoCanvasRef} className={`rounded-lg ${exportAspect === '9:16' ? 'h-[250px] w-auto aspect-[9/16]' : 'w-full aspect-[16/9]'}`} />
                        </div>
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <div className="flex items-center gap-1">
                            <button type="button" disabled={!visibleSeqLines.length || recordingVideo} onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-40">
                              {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                            </button>
                            <button type="button" onClick={() => { const pIdx = Math.max(0, activeSimInfo.idx - 1); setSimTimeClamped(simTimeline.items[pIdx]?.startSec || 0); }} className={`h-8 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipBack className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => { const nIdx = Math.min(simTimeline.items.length - 1, activeSimInfo.idx + 1); setSimTimeClamped(simTimeline.items[nIdx]?.startSec || 0); }} className={`h-8 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipForward className="w-3.5 h-3.5" /></button>
                          </div>
                          <div className="flex items-center gap-1">
                            {[0.5, 1, 2].map((sp) => (
                              <button key={sp} type="button" onClick={() => setPtSpeed(sp)} className={`h-7 px-2 rounded-lg border font-mono text-[10.5px] font-black cursor-pointer ${ptSpeed === sp ? ui.act : ui.btn}`}>{sp}x</button>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" onClick={() => setPtLoopAll((v) => !v)} className={`h-8 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ptLoopAll ? ui.act : ui.btn}`}><Repeat className="w-3.5 h-3.5" /> 전체 반복</button>
                          <button type="button" onClick={() => setPtLoopSingle((v) => !v)} className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ptLoopSingle ? 'bg-amber-600 text-white border-amber-500' : ui.btn}`}>현재 번호 반복</button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button type="button" disabled={!visibleSeqLines.length || recordingVideo} onClick={() => handleExportVideo('16:9')} className="h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Video className="w-3.5 h-3.5" /> {recordingVideo && exportAspect === '16:9' ? `${recordPct}%` : '16:9 PT 저장'}
                          </button>
                          <button type="button" disabled={!visibleSeqLines.length || recordingVideo} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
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

      {/* 모바일/태블릿 하단 슬라이드 시트 탭 */}
      {!isDesktop && (
        <div className={`shrink-0 border-t ${ui.card}`}>
          {mobilePanel && (
            <div className="max-h-[38dvh] overflow-y-auto p-3 border-b border-black/10 space-y-2">
              {mobilePanel === 'timeline' ? (
                seqLines.length === 0 ? (
                  <div className={`py-4 text-center text-[11px] ${ui.muted}`}>캔버스에서 도안 선을 따라 그려보세요.</div>
                ) : (
                  seqLines.map((sl, idx) => (
                    <div key={sl.id} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${ui.sub}`}>
                      <span style={{ backgroundColor: sl.color }} className="px-2 py-0.5 rounded-full text-white font-mono text-[10px] font-black">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="text-[11.5px] font-bold flex-1 truncate">{sl.memo}</span>
                      <span className="font-mono text-[10px] text-[#0F766E]">{(polyLenMm(sl.points) / 10).toFixed(1)}cm</span>
                      <button type="button" onClick={() => handleMergeSelectedWithNeighbor(sl.id)} className="p-1 text-[#0F766E]"><Combine className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => commitLines(seqLines.filter((x) => x.id !== sl.id))} className="p-1 text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))
                )
              ) : (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-[#0F766E] text-white flex justify-between items-center font-mono">
                    <span className="font-black text-[18px]">{bomStats.totalCm}cm</span>
                    <span className="font-bold text-[13px]">{bomStats.estPrice.toLocaleString()}원</span>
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
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'timeline' ? '' : 'timeline'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'timeline' ? ui.act : ui.btn}`}>타임라인 ({seqLines.length})</button>
            <button type="button" onClick={() => { if (canvasMode === 'edit') { setCanvasMode('preview'); setSimTimeClamped(simTimeline.totalSec); setPtPlaying(false); } else { setCanvasMode('edit'); setPtPlaying(false); } }} className={`h-9 rounded-xl border text-[11.5px] font-bold ${canvasMode === 'preview' ? 'bg-amber-600 text-white' : ui.btn}`}>{canvasMode === 'preview' ? '편집 복귀' : '프리뷰 시뮬'}</button>
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'inspector' ? '' : 'inspector'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'inspector' ? ui.act : ui.btn}`}>물량·영상</button>
          </div>
        </div>
      )}
    </div>
  );
}
