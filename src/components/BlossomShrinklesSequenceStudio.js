// src/components/BlossomShrinklesSequenceStudio.js
// 블라썸 아틀리에 — 슈링클스 순서별 색칠 → ★검은색 테두리 마무리 → 펀칭 → 160°C 오븐 열수축(45% 축소·발색강화) → UV 레진 광택 → 악세사리화(키링·지비츠·헤어핀·자석·스마트톡) 스튜디오
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  Copy,
  Eye,
  EyeOff,
  Film,
  Flame,
  ImagePlus,
  Layers,
  Maximize2,
  PanelLeft,
  PanelRight,
  Pause,
  PenTool,
  Play,
  Printer,
  Repeat,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Upload,
  Video,
  X
} from 'lucide-react';

// ============================================================================
// [1] 악세사리 부자재 5종 · 채색 도구 · 스튜디오 배경 메타
// ============================================================================
const ACCESSORIES = [
  { id: 'keyring_gold', label: '키링 (골드 D링)', needsHole: true, metal: '#D4AF37', hi: '#FFF5C2', lo: '#785712', cost: 450 },
  { id: 'keyring_silver', label: '키링 (실버 D링)', needsHole: true, metal: '#CBD5E1', hi: '#FFFFFF', lo: '#475569', cost: 400 },
  { id: 'jibbitz', label: '지비츠 참 (크록스)', needsHole: false, metal: '#1E293B', hi: '#475569', lo: '#09090B', cost: 250 },
  { id: 'hairpin', label: '헤어핀 (집게/똑딱)', needsHole: false, metal: '#D4AF37', hi: '#FFF5C2', lo: '#785712', cost: 350 },
  { id: 'magnet', label: '냉장고 자석', needsHole: false, metal: '#94A3B8', hi: '#E2E8F0', lo: '#334155', cost: 220 },
  { id: 'smarttok', label: '스마트톡 (그립톡)', needsHole: false, metal: '#F8FAFC', hi: '#FFFFFF', lo: '#CBD5E1', cost: 650 }
];

const COLORING_MEDIA = [
  { id: 'pencil', label: '색연필 (부드러운 파스텔)', preAlpha: 0.62, postBoost: 'saturate(155%) contrast(116%)' },
  { id: 'marker', label: '아크릴 마카 (선명 발색)', preAlpha: 0.82, postBoost: 'saturate(138%) contrast(112%)' },
  { id: 'pastel', label: '소프트 파스텔 (그라데이션)', preAlpha: 0.56, postBoost: 'saturate(165%) contrast(114%)' }
];

const SHRINK_BACKDROPS = [
  { id: 'warm_wood', label: '오크 공방 테이블', c1: '#EFE3D1', c2: '#DCC8AE', dark: false },
  { id: 'warm_linen', label: '내추럴 린넨', c1: '#F5F0E7', c2: '#E6DDD0', dark: false },
  { id: 'pastel_desk', label: '크림 파스텔 매트', c1: '#FAF2EE', c2: '#EEDFD8', dark: false },
  { id: 'sage_craft', label: '세이지 커팅매트', c1: '#ECF3EE', c2: '#D7E4DB', dark: false },
  { id: 'dark_velvet', label: '다크 벨벳 쇼케이스', c1: '#23252C', c2: '#101217', dark: true }
];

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

function colorNameKo(r, g, b) {
  const { h, s, l } = rgbToHsl(r, g, b);
  if (l > 0.87 && s < 0.14) return '크림·화이트';
  if (l < 0.24) return '다크 포인트';
  if (s < 0.14) return '소프트 그레이';
  if (h < 15 || h >= 342) return l > 0.64 ? '로즈 핑크' : '코랄 레드';
  if (h < 40) return '살구·오렌지';
  if (h < 68) return '레몬·옐로우';
  if (h < 168) return '민트·그린';
  if (h < 245) return '스카이·블루';
  if (h < 305) return '라벤더·퍼플';
  return '베이비 핑크';
}

// ============================================================================
// [2] 슈링클스 도안 자동 파싱: 색칠 구역(밝은 색 -> 포인트 색) + ★검은색 테두리 분리!
// ============================================================================
function parseArtworkForShrinkles(imgEl, maxSide = 520) {
  const sw = imgEl.naturalWidth || imgEl.width || 400;
  const sh = imgEl.naturalHeight || imgEl.height || 400;
  const sc = Math.min(1, maxSide / Math.max(1, sw, sh));
  const w0 = Math.max(48, Math.round(sw * sc));
  const h0 = Math.max(48, Math.round(sh * sc));

  const c = document.createElement('canvas');
  c.width = w0; c.height = h0;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, w0, h0);
  const d = ctx.getImageData(0, 0, w0, h0).data;

  // 1) 외곽 배경 제거
  const bg = new Uint8Array(w0 * h0);
  const q = new Int32Array(w0 * h0);
  const seeds = [[0, 0], [w0 - 1, 0], [0, h0 - 1], [w0 - 1, h0 - 1], [Math.floor(w0 / 2), 0], [Math.floor(w0 / 2), h0 - 1]];
  seeds.forEach(([sx, sy]) => {
    const si = sy * w0 + sx;
    if (bg[si]) return;
    const sp = si * 4;
    const trans = d[sp + 3] < 25;
    const sr = d[sp], sg = d[sp + 1], sb = d[sp + 2];
    let head = 0, tail = 0;
    bg[si] = 1; q[tail++] = si;
    while (head < tail) {
      const p = q[head++];
      const x = p % w0, y = (p - x) / w0;
      const nbs = [x > 0 ? p - 1 : -1, x < w0 - 1 ? p + 1 : -1, y > 0 ? p - w0 : -1, y < h0 - 1 ? p + w0 : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni < 0 || bg[ni]) continue;
        const o = ni * 4;
        if (d[o + 3] < 25 || (!trans && Math.hypot(d[o] - sr, d[o + 1] - sg, d[o + 2] - sb) <= 34)) {
          bg[ni] = 1; q[tail++] = ni;
        }
      }
    }
  });

  // 타이트 바운딩 박스
  let minX = w0, minY = h0, maxX = -1, maxY = -1;
  for (let y = 0; y < h0; y++) {
    for (let x = 0; x < w0; x++) {
      if (!bg[y * w0 + x]) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return null;

  const pad = 16;
  const cw = maxX - minX + 1 + pad * 2;
  const ch = maxY - minY + 1 + pad * 2;

  // 2) 외곽 실루엣(슈링클스 투명/반투명 시트지 컷팅 형태) + 검은색 테두리 마스크 + 컬러 영역 분리
  const fgMask = new Uint8Array(cw * ch);
  const darkMask = new Uint8Array(cw * ch);
  const colorMask = new Uint8Array(cw * ch);
  const R = new Uint8Array(cw * ch);
  const G = new Uint8Array(cw * ch);
  const B = new Uint8Array(cw * ch);

  const outlineCanvas = document.createElement('canvas');
  outlineCanvas.width = cw; outlineCanvas.height = ch;
  const octx = outlineCanvas.getContext('2d');
  const oImg = octx.createImageData(cw, ch);

  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = cw; sheetCanvas.height = ch;
  const sctx = sheetCanvas.getContext('2d');
  const sImg = sctx.createImageData(cw, ch);

  let totalFg = 0;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const si = y * w0 + x;
      if (bg[si]) continue;
      const dx = x - minX + pad;
      const dy = y - minY + pad;
      const di = dy * cw + dx;
      const so = si * 4, dO = di * 4;
      fgMask[di] = 1;
      totalFg++;
      const r = d[so], g = d[so + 1], b = d[so + 2];
      R[di] = r; G[di] = g; B[di] = b;

      // 반투명 슈링클스 베이스 시트
      sImg.data[dO] = 250; sImg.data[dO + 1] = 250; sImg.data[dO + 2] = 252; sImg.data[dO + 3] = 225;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum < 118 && chroma < 68) {
        darkMask[di] = 1;
        // 선명한 검정 유성펜 테두리 레이어
        oImg.data[dO] = 22; oImg.data[dO + 1] = 20; oImg.data[dO + 2] = 22; oImg.data[dO + 3] = 255;
      } else {
        colorMask[di] = 1;
      }
    }
  }
  octx.putImageData(oImg, 0, 0);
  sctx.putImageData(sImg, 0, 0);

  // 시트지 바깥으로 살짝 +6px 여유 테두리 팽창 (실제 가위질 시트 형태!)
  const cutSheet = document.createElement('canvas');
  cutSheet.width = cw; cutSheet.height = ch;
  const csCtx = cutSheet.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    csCtx.drawImage(sheetCanvas, Math.cos(a) * 5, Math.sin(a) * 5);
  }
  csCtx.drawImage(sheetCanvas, 0, 0);

  // 3) 컬러 구역별 색칠 레이어 생성 (밝은 색부터 어두운 포인트 순으로 정렬!)
  const lbl = new Int32Array(cw * ch);
  const rq = new Int32Array(cw * ch);
  const regions = [];
  let rCur = 0;
  for (let i = 0; i < cw * ch; i++) {
    if (!colorMask[i] || lbl[i]) continue;
    rCur++;
    let head = 0, tail = 0;
    const r0 = R[i], g0 = G[i], b0 = B[i];
    let sr = 0, sg = 0, sb = 0;
    lbl[i] = rCur; rq[tail++] = i;
    while (head < tail) {
      const p = rq[head++];
      sr += R[p]; sg += G[p]; sb += B[p];
      const x = p % cw, y = (p - x) / cw;
      const nbs = [x > 0 ? p - 1 : -1, x < cw - 1 ? p + 1 : -1, y > 0 ? p - cw : -1, y < ch - 1 ? p + cw : -1];
      for (let k = 0; k < 4; k++) {
        const ni = nbs[k];
        if (ni >= 0 && colorMask[ni] && !lbl[ni]) {
          if (Math.hypot(R[ni] - r0, G[ni] - g0, B[ni] - b0) <= 36) {
            lbl[ni] = rCur; rq[tail++] = ni;
          }
        }
      }
    }
    if (tail >= Math.max(24, totalFg * 0.0012)) {
      regions.push({ id: rCur, area: tail, r: sr / tail, g: sg / tail, b: sb / tail, hsl: rgbToHsl(sr / tail, sg / tail, sb / tail) });
    }
  }

  // 비슷한 색상끼리 색칠 단계로 묶기 (최대 6개 채색 단계 + ★마지막 검은색 테두리!)
  const groups = [];
  regions.sort((a, b) => b.area - a.area).forEach((rg) => {
    const isW = rg.hsl.l > 0.87 && rg.hsl.s < 0.14;
    let grp = groups.find((g) => {
      const gW = g.hsl.l > 0.87 && g.hsl.s < 0.14;
      if (isW !== gW) return false;
      if (isW && gW) return true;
      const dh = Math.min(Math.abs(g.hsl.h - rg.hsl.h), 360 - Math.abs(g.hsl.h - rg.hsl.h));
      return dh < 26 && Math.abs(g.hsl.l - rg.hsl.l) < 0.28;
    });
    if (!grp) {
      grp = { r: rg.r, g: rg.g, b: rg.b, hsl: rg.hsl, area: 0, ids: new Set() };
      groups.push(grp);
    }
    grp.ids.add(rg.id);
    grp.area += rg.area;
  });

  // 실제 슈링클스 색칠 정석: 밝은 바탕색 먼저 -> 진한 포인트색 나중 (번짐 방지!)
  groups.sort((a, b) => b.hsl.l - a.hsl.l);

  const colorSteps = groups.slice(0, 6).map((grp, idx) => {
    const lc = document.createElement('canvas');
    lc.width = cw; lc.height = ch;
    const lctx = lc.getContext('2d');
    const lImg = lctx.createImageData(cw, ch);
    for (let i = 0; i < cw * ch; i++) {
      if (grp.ids.has(lbl[i])) {
        const o = i * 4;
        lImg.data[o] = R[i]; lImg.data[o + 1] = G[i]; lImg.data[o + 2] = B[i]; lImg.data[o + 3] = 255;
      }
    }
    lctx.putImageData(lImg, 0, 0);
    const hex = rgbToHex(grp.r, grp.g, grp.b);
    const cname = colorNameKo(grp.r, grp.g, grp.b);
    return {
      id: `sh_col_${idx}_${Date.now().toString(36)}`,
      name: `${cname} 채색`,
      color: hex,
      dataUrl: lc.toDataURL('image/png'),
      tip: idx === 0
        ? '사포면(거친 면)에 밝은 바탕색부터 연하게 결을 살려 채색합니다. 구우면 색이 2배 진해져요!'
        : `${cname} 포인트를 앞선 색과 번지지 않게 채색합니다.`,
      hidden: false
    };
  });

  return {
    w: cw,
    h: ch,
    sheetUrl: cutSheet.toDataURL('image/png'),
    outlineUrl: outlineCanvas.toDataURL('image/png'),
    colorSteps
  };
}

// 기본 스타터 슈링클스 도안 생성 (열자마자 색칠 -> 검정 테두리 -> 열수축 -> 키링 완성 시뮬 가능!)
function buildStarterShrinklesArtwork() {
  const c = document.createElement('canvas');
  c.width = 420; c.height = 420;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 420, 420);

  // 귀여운 블라썸 곰돌이 + 별 참
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1E1B18';
  // 귀
  ctx.fillStyle = '#F3D2B3';
  ctx.beginPath(); ctx.arc(135, 130, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(285, 130, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // 귓속 핑크
  ctx.fillStyle = '#F7A8BE';
  ctx.beginPath(); ctx.arc(135, 130, 22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(285, 130, 22, 0, Math.PI * 2); ctx.fill();
  // 얼굴
  ctx.fillStyle = '#F3D2B3';
  ctx.beginPath(); ctx.ellipse(210, 228, 118, 102, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // 입주변 크림
  ctx.fillStyle = '#FFF7ED';
  ctx.beginPath(); ctx.ellipse(210, 254, 42, 30, 0, 0, Math.PI * 2); ctx.fill();
  // 볼터치 핑크
  ctx.fillStyle = '#F7A8BE';
  ctx.beginPath(); ctx.ellipse(134, 246, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(286, 246, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
  // 상단 별 포인트
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 34 : 16;
    const x = 210 + Math.cos(a) * r, y = 132 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 눈 & 코 & 입 (검정 테두리 단계에서 선명하게 마무리!)
  ctx.fillStyle = '#1E1B18';
  ctx.beginPath(); ctx.arc(166, 214, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(254, 214, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(210, 244, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(210, 256, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  return parseArtworkForShrinkles(c, 420);
}

// ============================================================================
// [3] 악세사리 하드웨어 실사 렌더러 (키링 · 지비츠 · 헤어핀 · 자석 · 스마트톡)
// ============================================================================
function drawAccessoryHardware(ctx, accId, cx, cy, holeX, holeY, charmW, charmH, scaleUnit, alpha = 1) {
  const acc = ACCESSORIES.find((a) => a.id === accId) || ACCESSORIES[0];
  ctx.save();
  ctx.globalAlpha = alpha;

  if (accId === 'keyring_gold' || accId === 'keyring_silver') {
    const u = scaleUnit;
    // O링 (펀치 구멍 통과)
    ctx.strokeStyle = acc.lo;
    ctx.lineWidth = 4.6 * u;
    ctx.beginPath(); ctx.arc(holeX, holeY - 9 * u, 11 * u, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = acc.metal;
    ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.arc(holeX, holeY - 9 * u, 11 * u, 0, Math.PI * 2); ctx.stroke();

    // 연결 체인 2마디
    [24, 38].forEach((dy) => {
      ctx.strokeStyle = acc.metal;
      ctx.lineWidth = 3.2 * u;
      ctx.beginPath(); ctx.ellipse(holeX, holeY - dy * u, 5.5 * u, 9 * u, 0, 0, Math.PI * 2); ctx.stroke();
    });

    // D링 키링 고리
    const topY = holeY - 68 * u;
    const g = ctx.createLinearGradient(holeX - 22 * u, topY - 22 * u, holeX + 22 * u, topY + 22 * u);
    g.addColorStop(0, acc.lo);
    g.addColorStop(0.45, acc.hi);
    g.addColorStop(0.7, acc.metal);
    g.addColorStop(1, acc.lo);
    ctx.strokeStyle = g;
    ctx.lineWidth = 6 * u;
    ctx.beginPath();
    ctx.arc(holeX, topY, 20 * u, Math.PI * 0.85, Math.PI * 0.15, false);
    ctx.closePath();
    ctx.stroke();
  } else if (accId === 'jibbitz') {
    // 크록스 지비츠 버튼 받침 (뒤에 살짝 보이는 입체 실루엣 + 옆면 단면 가이드)
    const r = Math.min(charmW, charmH) * 0.34;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy + charmH * 0.36, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath(); ctx.arc(cx, cy + charmH * 0.36, r * 0.65, 0, Math.PI * 2); ctx.fill();
  } else if (accId === 'hairpin') {
    // 골드 헤어핀 클립 바 (참 뒤에서 오른쪽으로 뻗어 나옴)
    const clipW = charmW * 1.45;
    const clipH = Math.max(12, charmH * 0.22);
    const g = ctx.createLinearGradient(cx - clipW * 0.3, cy, cx + clipW * 0.85, cy);
    g.addColorStop(0, '#785712'); g.addColorStop(0.45, '#FFF5C2'); g.addColorStop(1, '#B8860B');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#785712';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(cx - clipW * 0.25, cy - clipH / 2, clipW, clipH, clipH / 2); ctx.fill(); ctx.stroke();
  } else if (accId === 'magnet') {
    // 네오디뮴 원형 자석 베이스 (살짝 offset 표시)
    const r = Math.min(charmW, charmH) * 0.36;
    const g = ctx.createRadialGradient(cx + 12, cy + 14, 2, cx + 12, cy + 14, r);
    g.addColorStop(0, '#E2E8F0'); g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx + charmW * 0.22, cy + charmH * 0.22, r, 0, Math.PI * 2); ctx.fill();
  } else if (accId === 'smarttok') {
    // 원형 그립톡 바디
    const r = Math.max(charmW, charmH) * 0.56;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(15,23,42,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

export default function BlossomShrinklesSequenceStudio({
  title = '블라썸 슈링클스 키링',
  isDark = false,
  onNotify = null,
  onClose = null
}) {
  const rootRef = useRef(null);
  const canvasBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const videoCanvasRef = useRef(null);
  const artworkInputRef = useRef(null);
  const customBgInputRef = useRef(null);

  const [rootW, setRootW] = useState(1280);
  const [boxPx, setBoxPx] = useState({ w: 720, h: 560 });
  const [leftW, setLeftW] = useState(262);
  const [rightW, setRightW] = useState(304);
  const [layoutBarOpen, setLayoutBarOpen] = useState(false);
  const resizeDragRef = useRef(null);

  const [docTitle, setDocTitle] = useState(title);
  const [rightTab, setRightTab] = useState('calc'); // 'calc' | 'handout' | 'video'

  // 슈링클스 파싱 도안 상태 (초기 스타터 자동 로드!)
  const [artwork, setArtwork] = useState(() => buildStarterShrinklesArtwork());
  const [colorSteps, setColorSteps] = useState(() => (buildStarterShrinklesArtwork()?.colorSteps || []));
  const [mediaId, setMediaId] = useState('pencil');
  const [accessoryId, setAccessoryId] = useState('keyring_gold');
  const [uvResinOn, setUvResinOn] = useState(true);
  const [holePos, setHolePos] = useState({ rx: 0.50, ry: 0.12 }); // 정규화 펀치 구멍 위치
  const [placingHole, setPlacingHole] = useState(false);

  // 배경 (커스텀 수동 업로드 + PBR 스튜디오 배경)
  const [backdropId, setBackdropId] = useState('warm_wood');
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [customBgBlur, setCustomBgBlur] = useState(0);

  // 실측 수축률 & 원가 계산기 (완성 목표 크기 -> 오븐 전 인쇄 크기 역산!)
  const [targetFinalMm, setTargetFinalMm] = useState(38); // 완성 키링 3.8cm
  const [shrinkRatioPct, setShrinkRatioPct] = useState(45); // 45%로 수축 (표준 슈링클스)
  const [studentCount, setStudentCount] = useState(1);
  const [copiedCalc, setCopiedCalc] = useState(false);
  const [studioName, setStudioName] = useState('블라썸토퍼 아틀리에');
  const [brandHandle, setBrandHandle] = useState('@blossom_topper_');

  // 연속 시뮬레이션 타임라인 (색칠 1..N -> ★마지막 검은색 테두리 마무리 -> 펀칭 -> 160°C 오븐 열수축 -> UV 레진 -> 악세사리 완성!)
  const [ptPlaying, setPtPlaying] = useState(false);
  const [ptSpeed, setPtSpeed] = useState(1);
  const [ptLoopAll, setPtLoopAll] = useState(true);
  const [simTimeSec, setSimTimeSec] = useState(0);
  const simTimeRef = useRef(0);
  const [exportAspect, setExportAspect] = useState('9:16');
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);

  // 이미지 캐시
  const imgCacheRef = useRef({});
  const customBgImgRef = useRef(null);
  const [, setImgTick] = useState(0);

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);
  const isDesktop = rootW >= 960;
  const visibleColorSteps = useMemo(() => colorSteps.filter((s) => !s.hidden), [colorSteps]);
  const activeAcc = useMemo(() => ACCESSORIES.find((a) => a.id === accessoryId) || ACCESSORIES[0], [accessoryId]);
  const activeMedia = useMemo(() => COLORING_MEDIA.find((m) => m.id === mediaId) || COLORING_MEDIA[0], [mediaId]);

  // 전체 슈링클스 공정 시퀀스 빌드 (★색칠 끝난 맨 마지막에 검은색 테두리 마무리 고정!)
  const processStages = useMemo(() => {
    const list = [];
    visibleColorSteps.forEach((cs, idx) => {
      list.push({
        kind: 'color',
        colorIdx: idx,
        stepObj: cs,
        label: `STEP ${String(idx + 1).padStart(2, '0')} · ${cs.name}`,
        badge: activeMedia.label.split(' ')[0],
        tip: cs.tip,
        dur: 1.15
      });
    });
    // ★ 핵심 포인트: 맨 마지막은 무조건 검은색 유성펜 테두리 마무리!
    list.push({
      kind: 'black_outline',
      label: `STEP ${String(list.length + 1).padStart(2, '0')} · 검은색 테두리 마무리`,
      badge: '🖋 블랙 라인 마감',
      tip: '색칠이 모두 끝난 맨 마지막에 검은색 유성펜/아크릴마카로 테두리를 선명하게 따서 번짐 없이 마무리합니다.',
      dur: 1.55
    });
    if (activeAcc.needsHole) {
      list.push({
        kind: 'punch',
        label: `STEP ${String(list.length + 1).padStart(2, '0')} · 6mm 펀치 타공 · 컷팅`,
        badge: '⭕ 6mm → 2.7mm',
        tip: '굽기 전에 상단에 6mm 펀치로 O링 구멍을 뚫어줍니다. (구우면 약 2.7mm로 딱 맞게 줄어듭니다)',
        dur: 1.0
      });
    }
    list.push({
      kind: 'oven_shrink',
      label: `STEP ${String(list.length + 1).padStart(2, '0')} · 160°C 오븐 열수축`,
      badge: `🔥 ${shrinkRatioPct}% 축소 · 7배 두께`,
      tip: '160°C 오븐/히팅건으로 20~35초 가열하면 살짝 말렸다가 45% 크기로 수축하며 색감이 2배 선명해집니다!',
      dur: 2.3
    });
    if (uvResinOn) {
      list.push({
        kind: 'uv_resin',
        label: `STEP ${String(list.length + 1).padStart(2, '0')} · UV/LED 레진 돔 코팅`,
        badge: '✨ 유리광택 코팅',
        tip: 'UV 레진을 돔 모양으로 도톰하게 올리고 60초 경화해 영롱한 유리광택과 내구성을 더합니다.',
        dur: 1.35
      });
    }
    list.push({
      kind: 'accessory',
      label: `FINAL · ${activeAcc.label} 악세사리 완성`,
      badge: '💍 완성',
      tip: `${activeAcc.label} 부자재를 결합해 세상에 하나뿐인 핸드메이드 슈링클스 악세사리를 완성합니다.`,
      dur: 1.8
    });
    return list;
  }, [visibleColorSteps, activeMedia, activeAcc, shrinkRatioPct, uvResinOn]);

  const simTimeline = useMemo(() => {
    const items = [];
    let cur = 0;
    processStages.forEach((st, idx) => {
      items.push({ idx, st, startSec: cur, endSec: cur + st.dur, dur: st.dur });
      cur += st.dur;
    });
    return { items, totalSec: Math.max(0.5, cur) };
  }, [processStages]);

  const activeSim = useMemo(() => {
    const t = Math.max(0, Math.min(simTimeline.totalSec, simTimeSec));
    for (let i = 0; i < simTimeline.items.length; i++) {
      const it = simTimeline.items[i];
      if (t < it.endSec || i === simTimeline.items.length - 1) {
        return { idx: i, prog: Math.max(0, Math.min(1, (t - it.startSec) / it.dur)), st: it.st };
      }
    }
    return { idx: 0, prog: 0, st: processStages[0] };
  }, [simTimeline, simTimeSec, processStages]);

  const setSimTimeClamped = useCallback((nextT) => {
    const c = Math.max(0, Math.min(simTimeline.totalSec, nextT));
    simTimeRef.current = c;
    setSimTimeSec(c);
  }, [simTimeline.totalSec]);

  // 이미지 캐시
  useEffect(() => {
    const urls = [artwork?.sheetUrl, artwork?.outlineUrl, ...colorSteps.map((c) => c.dataUrl)].filter(Boolean);
    urls.forEach((u) => {
      if (!imgCacheRef.current[u]) {
        const im = new Image();
        im.onload = () => setImgTick((t) => t + 1);
        im.src = u;
        imgCacheRef.current[u] = im;
      }
    });
  }, [artwork, colorSteps]);

  useEffect(() => {
    if (!customBgUrl) { customBgImgRef.current = null; setImgTick((t) => t + 1); return; }
    const im = new Image();
    im.onload = () => { customBgImgRef.current = im; setImgTick((t) => t + 1); };
    im.src = customBgUrl;
  }, [customBgUrl]);

  // ResizeObserver
  useEffect(() => {
    const r = rootRef.current;
    if (!r || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((e) => { const w = e[0]?.contentRect?.width; if (w > 0) setRootW(Math.round(w)); });
    ro.observe(r);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvasBoxRef.current;
    if (!c || typeof ResizeObserver === 'undefined') return undefined;
    const upd = () => setBoxPx({ w: Math.max(240, Math.floor(c.clientWidth)), h: Math.max(220, Math.floor(c.clientHeight)) });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(c);
    return () => ro.disconnect();
  }, [leftW, rightW, isDesktop]);

  useEffect(() => {
    const onMove = (e) => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.sx;
      if (rz.side === 'left') setLeftW(Math.max(44, Math.min(400, rz.sw + dx)));
      else setRightW(Math.max(44, Math.min(440, rz.sw - dx)));
    };
    const onUp = () => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      resizeDragRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') setLeftW((w) => (w <= 96 ? 44 : Math.max(185, w)));
      else setRightW((w) => (w <= 108 ? 44 : Math.max(240, w)));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // 60fps 연속 시뮬레이션 루프
  useEffect(() => {
    if (!ptPlaying || recording) return undefined;
    lastTsRef.current = performance.now();
    let alive = true;
    const tick = (now) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;
      let nxt = simTimeRef.current + dt * ptSpeed;
      if (nxt >= simTimeline.totalSec) {
        if (ptLoopAll) nxt = 0;
        else {
          nxt = simTimeline.totalSec;
          simTimeRef.current = nxt;
          setSimTimeSec(nxt);
          setPtPlaying(false);
          return;
        }
      }
      simTimeRef.current = nxt;
      setSimTimeSec(nxt);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { alive = false; if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [ptPlaying, ptSpeed, ptLoopAll, recording, simTimeline.totalSec]);

  // 도안 업로드 -> 색칠 구역 + 검은색 테두리 자동 파싱!
  const handleUploadArtwork = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const parsed = parseArtworkForShrinkles(im, 520);
        if (!parsed) return notify('도안을 인식할 수 없습니다.');
        setArtwork(parsed);
        setColorSteps(parsed.colorSteps);
        setDocTitle(file.name.replace(/\.[^.]+$/, ''));
        setSimTimeClamped(0);
        setPtPlaying(true);
        notify(`✨ [${file.name}] ${parsed.colorSteps.length}개 색칠 단계 + ★마지막 검은색 테두리 자동 분리 완료!`);
      };
      im.src = String(r.result || '');
    };
    r.readAsDataURL(file);
  };

  // 실측 축소율 & 원가 계산
  const shrinkCalc = useMemo(() => {
    const ratio = Math.max(30, Math.min(65, Number(shrinkRatioPct) || 45)) / 100;
    const finalMm = Math.max(15, Number(targetFinalMm) || 38);
    const drawMm = Math.round(finalMm / ratio);
    const punchPostMm = Number((6 * ratio).toFixed(1));
    const perA4 = Math.max(1, Math.floor(200 / Math.max(20, drawMm)) * Math.floor(285 / Math.max(20, drawMm)));
    const sheetCostPerOne = Math.round(700 / perA4);
    const resinCost = uvResinOn ? 380 : 0;
    const unitCost = sheetCostPerOne + activeAcc.cost + resinCost + 180;
    const qty = Math.max(1, Number(studentCount) || 1);
    return {
      drawMm,
      finalMm,
      punchPostMm,
      perA4,
      sheetsNeeded: Math.ceil(qty / perA4),
      unitCost,
      batchCost: unitCost * qty
    };
  }, [targetFinalMm, shrinkRatioPct, studentCount, uvResinOn, activeAcc]);

  // ★ 슈링클스 풀 시퀀스 물리 렌더러 (색칠 -> ★검정 테두리 -> 펀칭 -> 160°C 오븐 말림/수축/발색강화 -> UV 레진 -> 악세사리!)
  const renderShrinklesFrame = useCallback((targetCanvas, W, H, opts = {}) => {
    if (!targetCanvas || !artwork) return;
    const dpr = opts.offscreen ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isVert = H > W * 1.3;
    const s = Math.min(W, H) / 720;
    const stIdx = opts.stIdx ?? activeSim.idx;
    const stProg = opts.stProg ?? activeSim.prog;
    const curStage = processStages[Math.min(stIdx, processStages.length - 1)] || processStages[0];
    const bd = SHRINK_BACKDROPS.find((b) => b.id === backdropId) || SHRINK_BACKDROPS[0];

    // 1) 커스텀 배경 사진 또는 스튜디오 PBR 배경 (어색한 순백 방지!)
    if (customBgImgRef.current && customBgImgRef.current.complete && customBgImgRef.current.naturalWidth > 0) {
      const bi = customBgImgRef.current;
      const bsc = Math.max(W / bi.naturalWidth, H / bi.naturalHeight) * (customBgBlur > 0 ? 1.06 : 1);
      const bw = bi.naturalWidth * bsc, bh = bi.naturalHeight * bsc;
      ctx.save();
      if (customBgBlur > 0) ctx.filter = `blur(${Math.round(customBgBlur * s)}px)`;
      ctx.drawImage(bi, (W - bw) / 2, (H - bh) / 2, bw, bh);
      ctx.filter = 'none';
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, bd.c1);
      g.addColorStop(1, bd.c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    const isDarkBg = bd.dark && !customBgImgRef.current;
    const ink = isDarkBg ? '#F8F5EF' : '#1C1917';

    // 2) 상단 헤더
    const headerH = (isVert ? 98 : 64) * s;
    ctx.fillStyle = isDarkBg ? 'rgba(12,14,18,0.78)' : 'rgba(255,253,249,0.88)';
    ctx.fillRect(0, 0, W, headerH);
    ctx.fillStyle = '#0F766E';
    ctx.font = `900 ${Math.round((isVert ? 13.5 : 11) * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('BLOSSOM SHRINKLES · COLOR → BLACK LINE → HEAT SHRINK → ACCESSORY', 22 * s, (isVert ? 32 : 22) * s);
    ctx.fillStyle = ink;
    ctx.font = `900 ${Math.round((isVert ? 23 : 18) * s)}px Pretendard, sans-serif`;
    ctx.fillText(docTitle, 22 * s, (isVert ? 68 : 48) * s);

    // 3) 물리 수축 & 단계 상태 계산
    const ovenStageIdx = processStages.findIndex((p) => p.kind === 'oven_shrink');
    const blackStageIdx = processStages.findIndex((p) => p.kind === 'black_outline');
    const punchStageIdx = processStages.findIndex((p) => p.kind === 'punch');
    const resinStageIdx = processStages.findIndex((p) => p.kind === 'uv_resin');
    const accStageIdx = processStages.findIndex((p) => p.kind === 'accessory');

    let shrinkFactor = 1.0; // 1.0 (굽기 전) -> 0.45~0.52 (구운 후 실제 축소!)
    let curlRot = 0;
    let curlScaleX = 1.0;
    let curlScaleY = 1.0;
    let bakedRatio = 0; // 0: 굽기 전 연한 색감 -> 1: 구운 후 2.2배 진하고 두꺼워짐!
    const targetVisualShrink = Math.max(0.42, (shrinkRatioPct / 100) * 1.12);

    if (stIdx === ovenStageIdx) {
      // 160°C 오븐 열수축 3단계 물리 연출!
      if (stProg < 0.35) {
        // Phase 1: 열 받으며 휘고 말림
        const p = stProg / 0.35;
        curlRot = Math.sin(p * Math.PI) * 0.14;
        curlScaleX = 1 - Math.sin(p * Math.PI) * 0.16;
        curlScaleY = 1 - Math.sin(p * Math.PI) * 0.12;
        shrinkFactor = 1 - p * 0.14;
        bakedRatio = p * 0.25;
      } else if (stProg < 0.80) {
        // Phase 2: 급속 수축 + 발색 진해짐!
        const p = (stProg - 0.35) / 0.45;
        const ease = 1 - Math.pow(1 - p, 2);
        shrinkFactor = 0.86 - ease * (0.86 - targetVisualShrink);
        curlRot = Math.sin(p * Math.PI * 2) * 0.08 * (1 - p);
        curlScaleX = 1 - Math.sin(p * Math.PI) * 0.10 * (1 - p);
        bakedRatio = 0.25 + ease * 0.75;
      } else {
        // Phase 3: 평평하게 펴지며 두께 7배 경화
        shrinkFactor = targetVisualShrink;
        bakedRatio = 1;
      }
    } else if (stIdx > ovenStageIdx) {
      shrinkFactor = targetVisualShrink;
      bakedRatio = 1;
    }

    const footerH = (isVert ? 170 : 118) * s;
    const cx = W / 2;
    const cy = headerH + (H - headerH - footerH) * (stIdx >= accStageIdx ? 0.56 : 0.50);
    const maxBaseDim = Math.min(W * 0.72, (H - headerH - footerH) * 0.76);
    const baseSc = maxBaseDim / Math.max(artwork.w, artwork.h);

    const drawW = artwork.w * baseSc * shrinkFactor;
    const drawH = artwork.h * baseSc * shrinkFactor;

    // 굽기 전 크기 점선 비교 링 (오븐 열수축 시 얼마나 줄어드는지 한눈에 비교!)
    if (stIdx >= ovenStageIdx) {
      const preW = artwork.w * baseSc;
      const preH = artwork.h * baseSc;
      ctx.save();
      ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.22)' : 'rgba(120,104,88,0.32)';
      ctx.lineWidth = 1.6 * s;
      ctx.setLineDash([7 * s, 5 * s]);
      ctx.beginPath(); ctx.roundRect(cx - preW / 2, cy - preH / 2, preW, preH, 16 * s); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.55)' : '#78716C';
      ctx.font = `700 ${Math.round(11 * s)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(`굽기 전 ${shrinkCalc.drawMm}mm → 구운 후 ${shrinkCalc.finalMm}mm (${shrinkRatioPct}%)`, cx, cy - preH / 2 - 8 * s);
      ctx.restore();
    }

    // 오븐 가열 시 따뜻한 히팅 오렌지 열기 오라
    if (stIdx === ovenStageIdx) {
      ctx.save();
      const heatG = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxBaseDim * 0.68);
      heatG.addColorStop(0, `rgba(249,115,22,${0.26 * Math.sin(stProg * Math.PI)})`);
      heatG.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = heatG;
      ctx.fillRect(0, headerH, W, H - headerH - footerH);
      ctx.restore();
    }

    // 4) 악세사리 부자재 (뒤쪽에 붙는 지비츠/헤어핀/자석/스마트톡은 참보다 먼저 그림!)
    const holeX = cx - drawW / 2 + holePos.rx * drawW;
    const holeY = cy - drawH / 2 + holePos.ry * drawH;
    const showAcc = stIdx === accStageIdx;
    const accAlpha = showAcc ? Math.min(1, stProg * 2.2) : 0;

    if (showAcc && !activeAcc.needsHole) {
      drawAccessoryHardware(ctx, accessoryId, cx, cy, holeX, holeY, drawW, drawH, s, accAlpha);
    }

    // 5) 슈링클스 본체 렌더링 (반투명 시트 + 순서별 색칠 + ★마지막 검은색 테두리 + 7배 두께 + UV 레진 돔!)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(curlRot);
    ctx.scale(curlScaleX, curlScaleY);

    // 구운 뒤 7배 두께(1.8mm) 입체 단면 섀도우!
    const sheetImg = imgCacheRef.current[artwork.sheetUrl];
    if (sheetImg && sheetImg.complete) {
      if (bakedRatio > 0.1) {
        const thickPx = (5.5 * bakedRatio) * s;
        ctx.save();
        ctx.shadowColor = 'rgba(15,23,42,0.34)';
        ctx.shadowBlur = 22 * s;
        ctx.shadowOffsetY = 10 * s;
        ctx.drawImage(sheetImg, -drawW / 2, -drawH / 2 + thickPx, drawW, drawH);
        ctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = 0.72 + bakedRatio * 0.28;
      ctx.drawImage(sheetImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }

    // 굽기 전 연한 색감 -> 구운 후 2.2배 진하고 선명한 발색!
    ctx.save();
    if (bakedRatio > 0.05) {
      const sat = Math.round(100 + bakedRatio * 52);
      const con = Math.round(100 + bakedRatio * 15);
      ctx.filter = `saturate(${sat}%) contrast(${con}%)`;
    }

    // (a) 순서별 색칠 레이어 누적 그리기 (왼쪽->오른쪽 부드러운 붓질 스윕!)
    visibleColorSteps.forEach((cs, ci) => {
      const cImg = imgCacheRef.current[cs.dataUrl];
      if (!cImg || !cImg.complete) return;
      const done = stIdx > ci;
      const drawingNow = stIdx === ci;
      if (!done && !drawingNow) return;

      ctx.save();
      ctx.globalAlpha = Math.min(1, activeMedia.preAlpha + bakedRatio * (1 - activeMedia.preAlpha));
      if (drawingNow) {
        // 색칠이 붓/색연필로 칠해지듯 부드럽게 채워짐
        ctx.beginPath();
        ctx.rect(-drawW / 2, -drawH / 2, drawW * Math.min(1, stProg * 1.15), drawH);
        ctx.clip();
      }
      ctx.drawImage(cImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    });

    // (b) ★ 맨 마지막 검은색 테두리 마무리! (색칠 중에는 연한 연필 밑선만 보이고, black_outline 단계에서 선명하게 그려짐!)
    const outImg = imgCacheRef.current[artwork.outlineUrl];
    if (outImg && outImg.complete) {
      if (stIdx < blackStageIdx) {
        // 색칠 단계 중에는 연한 가이드 밑선(20%)만 표시
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(outImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      } else if (stIdx === blackStageIdx) {
        // 검은색 유성펜으로 테두리를 선명하게 쭉 마무리하는 하이라이트 연출!
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(outImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(-drawW / 2, -drawH / 2, drawW, drawH * Math.min(1, stProg * 1.1));
        ctx.clip();
        ctx.drawImage(outImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(outImg, -drawW / 2, -drawH / 2, drawW, drawH);
      }
    }
    ctx.filter = 'none';
    ctx.restore();

    // (c) 펀치 구멍 (punch 단계 이후 표시)
    if (activeAcc.needsHole && (punchStageIdx < 0 || stIdx >= punchStageIdx)) {
      const hx = -drawW / 2 + holePos.rx * drawW;
      const hy = -drawH / 2 + holePos.ry * drawH;
      const hr = (10 * shrinkFactor) * s;
      ctx.save();
      ctx.fillStyle = isDarkBg ? '#181A20' : '#E7DFD3';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // (d) UV/LED 레진 돔 광택 스윕!
    if (uvResinOn && resinStageIdx >= 0 && stIdx >= resinStageIdx) {
      const sweep = stIdx === resinStageIdx ? stProg : 0.42;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, 0, drawW * 0.45, drawH * 0.45, 0, 0, Math.PI * 2); ctx.clip();
      const gloss = ctx.createLinearGradient(-drawW / 2, -drawH / 2, drawW / 2, drawH / 2);
      const p = Math.max(0.1, Math.min(0.88, sweep));
      gloss.addColorStop(Math.max(0, p - 0.14), 'rgba(255,255,255,0)');
      gloss.addColorStop(p, 'rgba(255,255,255,0.58)');
      gloss.addColorStop(Math.min(1, p + 0.14), 'rgba(255,255,255,0)');
      ctx.fillStyle = gloss;
      ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    }
    ctx.restore();

    // (e) 키링 D링 + O링 (구멍에 걸리는 앞면 하드웨어!)
    if (showAcc && activeAcc.needsHole) {
      drawAccessoryHardware(ctx, accessoryId, cx, cy, holeX, holeY, drawW, drawH, s, accAlpha);
    }

    // 6) 하단 공정 안내 & 진행 바
    const fy = H - footerH + 10 * s;
    const fw = W - 44 * s;
    const fh = footerH - 22 * s;
    ctx.save();
    ctx.fillStyle = isDarkBg ? 'rgba(18,20,26,0.92)' : 'rgba(255,253,249,0.94)';
    ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.14)' : 'rgba(28,25,23,0.10)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath(); ctx.roundRect(22 * s, fy, fw, fh, 16 * s); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.12)' : '#E5E0D6';
    ctx.beginPath(); ctx.roundRect(38 * s, fy + 16 * s, fw - 32 * s, 5 * s, 3 * s); ctx.fill();
    ctx.fillStyle = curStage.kind === 'oven_shrink' ? '#EA580C' : curStage.kind === 'black_outline' ? '#111827' : '#0F766E';
    const overall = (stIdx + stProg) / Math.max(1, processStages.length);
    ctx.beginPath(); ctx.roundRect(38 * s, fy + 16 * s, Math.max(10 * s, (fw - 32 * s) * overall), 5 * s, 3 * s); ctx.fill();

    ctx.fillStyle = curStage.kind === 'oven_shrink' ? '#EA580C' : '#0F766E';
    ctx.font = `900 ${Math.round((isVert ? 15 : 13) * s)}px Pretendard, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${curStage.label}  [${curStage.badge}]`, 38 * s, fy + (isVert ? 50 : 44) * s);

    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round((isVert ? 14 : 12.5) * s)}px Pretendard, sans-serif`;
    ctx.fillText((curStage.tip || '').slice(0, isVert ? 42 : 68), 38 * s, fy + (isVert ? 80 : 68) * s);

    ctx.fillStyle = isDarkBg ? '#94A3B8' : '#78716C';
    ctx.font = `700 ${Math.round(11 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${studioName} · 도안 ${shrinkCalc.drawMm}mm → 완성 ${shrinkCalc.finalMm}mm`, 38 * s, fy + fh - 12 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F766E';
    ctx.fillText(brandHandle, 22 * s + fw - 16 * s, fy + fh - 12 * s);
    ctx.restore();

    ctx.restore();
  }, [artwork, activeSim, processStages, backdropId, customBgBlur, docTitle, shrinkRatioPct, shrinkCalc, holePos, activeAcc, accessoryId, visibleColorSteps, activeMedia, uvResinOn, studioName, brandHandle]);

  useEffect(() => {
    renderShrinklesFrame(canvasRef.current, boxPx.w, boxPx.h, {});
  }, [renderShrinklesFrame, boxPx]);

  useEffect(() => {
    if (rightTab === 'video' && !recording) {
      const isVert = exportAspect === '9:16';
      renderShrinklesFrame(videoCanvasRef.current, isVert ? 360 : 480, isVert ? 640 : 270, { offscreen: true });
    }
  }, [rightTab, recording, exportAspect, renderShrinklesFrame]);

  // 16:9 PT / 9:16 릴스 영상 녹화
  const handleExportVideo = async (aspectMode) => {
    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
    setPtPlaying(false);
    setExportAspect(aspectMode);
    setRecording(true);
    setRecordPct(0);

    const isVert = aspectMode === '9:16';
    const W = isVert ? 720 : 1280;
    const H = isVert ? 1280 : 720;
    const recC = document.createElement('canvas');
    recC.width = W; recC.height = H;
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
    const rec = new MediaRecorder(recC.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6000000 });
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    const done = new Promise((resolve) => {
      rec.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
        const a = document.createElement('a');
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.href = url;
        a.download = `${docTitle.replace(/\s+/g, '_')}_슈링클스_열수축악세사리_${isVert ? '9x16_릴스' : '16x9_PT'}.${ext}`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      };
    });

    rec.start();
    const fps = 30;
    const playSec = simTimeline.totalSec / Math.max(0.25, ptSpeed);
    const totalF = Math.max(30, Math.ceil((playSec + 0.8) * fps));
    let f = 0;
    await new Promise((resolve) => {
      const next = () => {
        const t = Math.min(simTimeline.totalSec, (f / fps) * ptSpeed);
        let sIdx = 0, sProg = 1;
        for (let i = 0; i < simTimeline.items.length; i++) {
          const it = simTimeline.items[i];
          if (t < it.endSec || i === simTimeline.items.length - 1) {
            sIdx = i;
            sProg = Math.max(0, Math.min(1, (t - it.startSec) / it.dur));
            break;
          }
        }
        renderShrinklesFrame(recC, W, H, { offscreen: true, stIdx: sIdx, stProg: sProg });
        f++;
        setRecordPct(Math.min(100, Math.round((f / totalF) * 100)));
        if (f <= totalF) setTimeout(next, 33);
        else resolve();
      };
      next();
    });
    rec.stop();
    await done;
    setRecording(false);
    notify(`🎬 슈링클스 색칠→검정테두리→열수축→악세사리 영상 (${isVert ? '9:16 릴스' : '16:9 PT'}) 저장 완료!`);
  };

  // A4 1:1 실측 도안 & 색칠·열수축 가이드 인쇄/PDF
  const handlePrintShrinklesHandout = () => {
    const finalC = document.createElement('canvas');
    renderShrinklesFrame(finalC, 540, 420, { offscreen: true, stIdx: processStages.length - 1, stProg: 1 });
    const finalUrl = finalC.toDataURL('image/png');
    const stepsHtml = processStages.map((st, idx) => `<div style="margin:3px 0;font-size:10.5px;"><b>${String(idx + 1).padStart(2, '0')}.</b> ${st.label} — <span style="color:#475569;">${st.tip}</span></div>`).join('');

    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${docTitle} — 슈링클스 실측 도안 & 가이드</title>
      <style>
        @page { size: A4 portrait; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#f1f5f9; color:#0f172a; }
        .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 16px; border:0; border-radius:8px; background:#14b8a6; color:#0f172a; font-weight:900; cursor:pointer; }
        .sheet { width:210mm; min-height:297mm; margin:10px auto; padding:12mm; background:#fff; box-sizing:border-box; }
        .hd { display:flex; justify-content:space-between; border-bottom:2px solid #0f766e; padding-bottom:5px; margin-bottom:6mm; }
        .trace-wrap { display:flex; gap:12mm; align-items:center; justify-content:center; padding:8mm; border:1px dashed #cbd5e1; border-radius:12px; margin-bottom:6mm; }
        .trace-box { width:${shrinkCalc.drawMm}mm; height:${shrinkCalc.drawMm}mm; border:1px solid #94a3b8; display:flex; align-items:center; justify-content:center; position:relative; }
        .trace-box img { max-width:92%; max-height:92%; object-fit:contain; }
        .post-box { width:${shrinkCalc.finalMm}mm; height:${shrinkCalc.finalMm}mm; border:1.5px solid #0f766e; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:9px; font-weight:800; color:#0f766e; text-align:center; }
        .guide { border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px; background:#fafaf9; }
        @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
      </style></head><body>
      <div class="bar"><span style="font-size:12px;font-weight:700;">배율 100%(실제 크기)로 인쇄해 슈링클스 시트를 대고 그리세요!</span><button onclick="window.print()">A4 인쇄 / PDF 저장</button></div>
      <div class="sheet">
        <div class="hd">
          <div><div style="font-size:9.5px;color:#0f766e;font-weight:900;">BLOSSOM SHRINKLES · 1:1 TRACE &amp; HEAT-SHRINK GUIDE</div><div style="font-size:17px;font-weight:900;">${docTitle}</div></div>
          <div style="font-size:10.5px;font-family:monospace;">도안 ${shrinkCalc.drawMm}mm → 완성 ${shrinkCalc.finalMm}mm (${shrinkRatioPct}%)</div>
        </div>
        <div class="trace-wrap">
          <div>
            <div style="font-size:10px;font-weight:800;text-align:center;margin-bottom:4px;">① 100% 실측 따라그리기 도안 (${shrinkCalc.drawMm}mm)</div>
            <div class="trace-box"><img src="${artwork?.outlineUrl || ''}" /></div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:10px;font-weight:800;margin-bottom:6px;">② 구운 후 완성 실측</div>
            <div class="post-box">${shrinkCalc.finalMm}mm<br/>${activeAcc.label}</div>
            <img src="${finalUrl}" style="width:48mm;border-radius:8px;margin-top:6mm;border:1px solid #e2e8f0;" />
          </div>
        </div>
        <div class="guide">
          <div style="font-size:12px;font-weight:900;color:#0f766e;margin-bottom:5px;">🎨 색칠 → ★검은색 테두리 마무리 → 열수축 → 악세사리 순서</div>
          ${stepsHtml}
          <div style="margin-top:8px;padding-top:5px;border-top:1px dashed #cbd5e1;font-size:10px;color:#64748b;display:flex;justify-content:space-between;">
            <span>${studioName}</span><span>${brandHandle} · 오븐 160°C · 6mm 펀치 → ${shrinkCalc.punchPostMm}mm</span>
          </div>
        </div>
      </div></body></html>`);
    win.document.close();
  };

  const moveColorStep = (idx, dir) => {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= colorSteps.length) return;
    setColorSteps((prev) => {
      const arr = [...prev];
      const [it] = arr.splice(idx, 1);
      arr.splice(nxt, 0, it);
      return arr;
    });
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
      <input ref={artworkInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) handleUploadArtwork(f); }} />
      <input ref={customBgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => { setCustomBgUrl(String(r.result || '')); notify('🖼️ 커스텀 배경 사진이 적용되었습니다.'); }; r.readAsDataURL(f); }} />

      {/* 상단 1행 헤더 */}
      <div className={`shrink-0 px-2.5 sm:px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-[#0F766E] text-white font-mono text-[10px] font-black tracking-wider">BLOSSOM SHRINKLES</span>
          <button type="button" onClick={() => artworkInputRef.current?.click()} className="h-8 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-sm">
            <ImagePlus className="w-3.5 h-3.5" /> 도안 업로드 (자동 색칠분리)
          </button>
          <select value={accessoryId} onChange={(e) => setAccessoryId(e.target.value)} className={`h-8 px-2 rounded-xl border text-[11px] font-extrabold outline-none cursor-pointer ${ui.sub}`}>
            {ACCESSORIES.map((a) => <option key={a.id} value={a.id}>악세사리: {a.label}</option>)}
          </select>
          <button type="button" onClick={() => customBgInputRef.current?.click()} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${customBgUrl ? ui.act : ui.btn}`}>
            <Upload className="w-3.5 h-3.5" /> {customBgUrl ? '배경 변경' : '배경 사진'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {isDesktop && (
            <>
              <button type="button" onClick={() => setLayoutBarOpen((v) => !v)} className={`h-8 px-2 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${layoutBarOpen ? ui.act : ui.btn}`}><SlidersHorizontal className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setLeftW((w) => (w <= 56 ? 262 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!leftCollapsed ? ui.act : ui.btn}`}><PanelLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setRightW((w) => (w <= 56 ? 304 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!rightCollapsed ? ui.act : ui.btn}`}><PanelRight className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { const m = leftCollapsed && rightCollapsed; setLeftW(m ? 262 : 44); setRightW(m ? 304 : 44); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${leftCollapsed && rightCollapsed ? 'bg-slate-900 text-white' : ui.btn}`}><Maximize2 className="w-3.5 h-3.5" /></button>
            </>
          )}
          <button type="button" onClick={handlePrintShrinklesHandout} className="h-8 px-2.5 rounded-xl bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> 1:1 실측 도안
          </button>
          {typeof onClose === 'function' && (
            <button type="button" onClick={onClose} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><X className="w-4 h-4" /></button>
          )}
        </div>
      </div>

      {isDesktop && layoutBarOpen && (
        <div className={`shrink-0 px-4 py-2 border-b flex items-center justify-between gap-4 text-[11px] ${ui.sub}`}>
          <div className="flex items-center gap-5">
            <label className="inline-flex items-center gap-2 font-bold"><span>좌측 순서 폭</span><input type="range" min={44} max={400} value={leftW} onChange={(e) => setLeftW(Number(e.target.value))} className="w-32 accent-[#0F766E]" /><span className="font-mono w-10">{leftCollapsed ? '접힘' : `${leftW}px`}</span></label>
            <label className="inline-flex items-center gap-2 font-bold"><span>우측 수축·영상 폭</span><input type="range" min={44} max={440} value={rightW} onChange={(e) => setRightW(Number(e.target.value))} className="w-32 accent-[#0F766E]" /><span className="font-mono w-10">{rightCollapsed ? '접힘' : `${rightW}px`}</span></label>
          </div>
          <button type="button" onClick={() => setLayoutBarOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* 3단 능동형 워크벤치 */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* [좌측] 색칠 순서 + 고정 피날레(검은색 테두리 -> 펀칭 -> 오븐 열수축 -> UV 레진 -> 악세사리) */}
        {isDesktop && (
          <>
            <aside style={{ width: `${leftW}px` }} className={`shrink-0 border-r flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {leftCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  <button type="button" onClick={() => setLeftW(262)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><Layers className="w-4 h-4 text-[#0F766E]" /></button>
                  <span className="font-mono text-[10px] font-black">{processStages.length}</span>
                </div>
              ) : (
                <>
                  <div className={`shrink-0 px-2.5 py-2 border-b flex items-center justify-between ${ui.sub}`}>
                    <span className="text-[11px] font-black inline-flex items-center gap-1"><PenTool className="w-3.5 h-3.5 text-[#0F766E]" /> 색칠 → 테두리 → 수축 ({processStages.length})</span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {colorSteps.map((cs, idx) => (
                      <div
                        key={cs.id}
                        onClick={() => { setPtPlaying(false); setSimTimeClamped(simTimeline.items[idx]?.startSec + 0.6 || 0); }}
                        className={`p-2 rounded-xl border cursor-pointer space-y-1 ${activeSim.st?.stepObj?.id === cs.id ? 'border-[#0F766E] bg-[#0F766E]/10' : ui.sub}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[9.5px] font-black">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="w-3.5 h-3.5 rounded-sm border border-black/20 shrink-0" style={{ backgroundColor: cs.color }} />
                          <input type="text" value={cs.name} onClick={(e) => e.stopPropagation()} onChange={(e) => setColorSteps((p) => p.map((x) => (x.id === cs.id ? { ...x, name: e.target.value } : x)))} className="min-w-0 flex-1 bg-transparent text-[11px] font-bold outline-none" />
                        </div>
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="flex items-center gap-0.5">
                            <button type="button" onClick={(e) => { e.stopPropagation(); moveColorStep(idx, -1); }} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                            <button type="button" onClick={(e) => { e.stopPropagation(); moveColorStep(idx, 1); }} disabled={idx === colorSteps.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <button type="button" onClick={(e) => { e.stopPropagation(); setColorSteps((p) => p.map((x) => (x.id === cs.id ? { ...x, hidden: !x.hidden } : x))); }} className="p-1 rounded hover:bg-black/10 cursor-pointer">{cs.hidden ? <EyeOff className="w-3 h-3 text-slate-400" /> : <Eye className="w-3 h-3" />}</button>
                            <button type="button" onClick={(e) => { e.stopPropagation(); setColorSteps((p) => p.filter((x) => x.id !== cs.id)); }} className="p-1 rounded hover:bg-rose-500/15 text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* 고정 피날레 단계 카드 (클릭 시 해당 단계 즉시 미리보기!) */}
                    <div className="pt-1 border-t border-dashed border-black/10 dark:border-white/10 space-y-1.5">
                      {processStages.slice(visibleColorSteps.length).map((st, offset) => {
                        const realIdx = visibleColorSteps.length + offset;
                        const isAct = activeSim.idx === realIdx;
                        return (
                          <button
                            key={st.kind}
                            type="button"
                            onClick={() => { setPtPlaying(false); setSimTimeClamped((simTimeline.items[realIdx]?.endSec || 0) - 0.05); }}
                            className={`w-full p-2 rounded-xl border text-left cursor-pointer transition-all ${
                              isAct
                                ? st.kind === 'oven_shrink' ? 'border-orange-500 bg-orange-500/15' : 'border-[#0F766E] bg-[#0F766E]/12'
                                : ui.sub
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10.5px] font-black">
                              <span className="truncate">{st.label}</span>
                              <span className="text-[9.5px] font-mono shrink-0 ml-1">{st.badge}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </aside>
            <div role="separator" onDoubleClick={() => setLeftW((w) => (w <= 56 ? 262 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'left', sx: e.clientX, sw: leftW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>
          </>
        )}

        {/* [중앙] 슈링클스 색칠 → 검정 테두리 → 오븐 열수축 → 악세사리 라이브 스테이지 */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden p-2 gap-1.5">
          <div className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-1.5 text-[11px] ${ui.card}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={recording}
                onClick={() => {
                  if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0);
                  setPtPlaying((v) => !v);
                }}
                className="h-7 px-3 rounded-lg bg-[#0F766E] text-white font-black inline-flex items-center gap-1 cursor-pointer"
              >
                {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {ptPlaying ? '정지' : '전체 시뮬'}
              </button>
              <button type="button" onClick={() => { setPtPlaying(false); const p = Math.max(0, activeSim.idx - 1); setSimTimeClamped((simTimeline.items[p]?.endSec || 0) - 0.05); }} className={`h-7 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipBack className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setPtPlaying(false); const n = Math.min(processStages.length - 1, activeSim.idx + 1); setSimTimeClamped((simTimeline.items[n]?.endSec || 0) - 0.05); }} className={`h-7 px-2 rounded-lg border cursor-pointer ${ui.btn}`}><SkipForward className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setPtSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))} className={`h-7 px-2 rounded-lg border font-mono text-[10.5px] font-black cursor-pointer ${ui.btn}`}>{ptSpeed}x</button>

              {/* 1클릭 오븐 열수축 점프 */}
              <button
                type="button"
                onClick={() => {
                  const oIdx = processStages.findIndex((p) => p.kind === 'oven_shrink');
                  if (oIdx >= 0) { setSimTimeClamped(simTimeline.items[oIdx].startSec); setPtPlaying(true); }
                }}
                className="h-7 px-2.5 rounded-lg bg-orange-600 text-white font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" /> 160°C 오븐 굽기!
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {activeAcc.needsHole && (
                <button type="button" onClick={() => setPlacingHole((v) => !v)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${placingHole ? 'bg-amber-600 text-white border-amber-500' : ui.btn}`}>
                  {placingHole ? '도안 위 클릭해 구멍 이동' : '펀치 구멍 위치'}
                </button>
              )}
              <select value={customBgUrl ? '__custom__' : backdropId} onChange={(e) => { if (e.target.value === '__custom__') customBgInputRef.current?.click(); else { setCustomBgUrl(''); setBackdropId(e.target.value); } }} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none cursor-pointer ${ui.sub}`}>
                {SHRINK_BACKDROPS.map((b) => <option key={b.id} value={b.id}>배경: {b.label}</option>)}
                <option value="__custom__">배경: 내 사진 올리기...</option>
              </select>
            </div>
          </div>

          <div ref={canvasBoxRef} className="flex-1 min-h-[260px] w-full rounded-2xl border border-black/10 relative overflow-hidden">
            <canvas
              ref={canvasRef}
              onClick={(e) => {
                if (!placingHole || !artwork) return;
                const r = e.currentTarget.getBoundingClientRect();
                const s = Math.min(boxPx.w, boxPx.h) / 720;
                const headerH = 64 * s, footerH = 118 * s;
                const cx = boxPx.w / 2, cy = headerH + (boxPx.h - headerH - footerH) * 0.50;
                const maxBaseDim = Math.min(boxPx.w * 0.72, (boxPx.h - headerH - footerH) * 0.76);
                const baseSc = maxBaseDim / Math.max(artwork.w, artwork.h);
                const dw = artwork.w * baseSc, dh = artwork.h * baseSc;
                const rx = Math.max(0.08, Math.min(0.92, (e.clientX - r.left - (cx - dw / 2)) / Math.max(1, dw)));
                const ry = Math.max(0.05, Math.min(0.92, (e.clientY - r.top - (cy - dh / 2)) / Math.max(1, dh)));
                setHolePos({ rx, ry });
                setPlacingHole(false);
                notify('⭕ 6mm 펀치 구멍 위치가 변경되었습니다.');
              }}
              style={{ width: `${boxPx.w}px`, height: `${boxPx.h}px` }}
              className={`block touch-none ${placingHole ? 'cursor-crosshair' : 'cursor-default'}`}
            />
          </div>

          {/* 하단 스크러버 + 채색 도구 / UV 레진 */}
          <div className={`shrink-0 px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${ui.card}`}>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={mediaId} onChange={(e) => setMediaId(e.target.value)} className={`h-6 px-2 rounded-lg border text-[10px] font-bold ${ui.sub}`}>
                {COLORING_MEDIA.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
              <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={uvResinOn} onChange={(e) => setUvResinOn(e.target.checked)} className="accent-[#0F766E]" /> UV 레진 돔 광택</label>
              {customBgUrl && (
                <label className="inline-flex items-center gap-1 font-mono text-[10px]">배경블러 <input type="range" min={0} max={18} value={customBgBlur} onChange={(e) => setCustomBgBlur(Number(e.target.value))} className="w-14 accent-[#0F766E]" /></label>
              )}
            </div>
            <div className="flex items-center gap-2 flex-1 min-w-[160px] max-w-[320px]">
              <input type="range" min={0} max={1000} value={Math.round((simTimeSec / Math.max(0.1, simTimeline.totalSec)) * 1000)} onChange={(e) => { setPtPlaying(false); setSimTimeClamped((Number(e.target.value) / 1000) * simTimeline.totalSec); }} className="flex-1 accent-[#0F766E]" />
              <span className="font-mono font-black text-[#0F766E]">{activeSim.idx + 1}/{processStages.length}</span>
            </div>
          </div>
        </main>

        {/* [우측] 실측 수축률·원가 계산기 | A4 1:1 도안 | PT·릴스 영상 */}
        {isDesktop && (
          <>
            <div role="separator" onDoubleClick={() => setRightW((w) => (w <= 56 ? 304 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'right', sx: e.clientX, sw: rightW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#0F766E]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#0F766E]" />
            </div>
            <aside style={{ width: `${rightW}px` }} className={`shrink-0 border-l flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {rightCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  {[
                    { id: 'calc', ic: Calculator, l: '수축·원가' },
                    { id: 'handout', ic: Printer, l: '1:1 도안' },
                    { id: 'video', ic: Film, l: 'PT·릴스' }
                  ].map((tb) => {
                    const IC = tb.ic;
                    return <button key={tb.id} type="button" title={tb.l} onClick={() => { setRightTab(tb.id); setRightW(304); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightTab === tb.id ? ui.act : ui.btn}`}><IC className="w-4 h-4" /></button>;
                  })}
                </div>
              ) : (
                <>
                  <div className={`p-1.5 border-b grid grid-cols-3 gap-1 ${ui.sub}`}>
                    {[
                      { id: 'calc', label: '수축·원가', ic: Calculator },
                      { id: 'handout', label: '1:1 도안', ic: Printer },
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
                    {rightTab === 'calc' && (
                      <>
                        <div className="p-3.5 rounded-2xl bg-[#0F766E] text-white space-y-1">
                          <div className="text-[10.5px] opacity-90">오븐 전 그려야 할 실측 크기 ({shrinkRatioPct}% 수축)</div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-[26px] font-mono font-black">{shrinkCalc.drawMm}mm</span>
                            <span className="text-[14px] font-mono font-bold">→ 완성 {shrinkCalc.finalMm}mm</span>
                          </div>
                          <div className="text-[10px] font-mono opacity-90">6mm 펀치 → {shrinkCalc.punchPostMm}mm · A4 1장당 {shrinkCalc.perA4}개</div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">완성 목표 크기 (mm)</span><input type="number" min={15} max={90} value={targetFinalMm} onChange={(e) => setTargetFinalMm(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">수축률 (%)</span><input type="number" min={35} max={60} value={shrinkRatioPct} onChange={(e) => setShrinkRatioPct(Number(e.target.value))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                          <label className="col-span-2 space-y-1"><span className="font-bold">수업 인원 / 제작 수량</span><input type="number" min={1} max={300} value={studentCount} onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value)))} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>

                        <div className={`p-2.5 rounded-xl border space-y-1 text-[11px] ${ui.sub}`}>
                          <div className="flex justify-between"><span>필요 A4 슈링클스 시트</span><b className="font-mono text-[#0F766E]">{shrinkCalc.sheetsNeeded}장</b></div>
                          <div className="flex justify-between"><span>부자재 ({activeAcc.label})</span><b className="font-mono">{studentCount}개</b></div>
                          <div className="flex justify-between"><span>1개 예상 재료 원가</span><b className="font-mono">{shrinkCalc.unitCost.toLocaleString()}원</b></div>
                          <div className="flex justify-between border-t border-black/10 pt-1"><b>총 예상 재료비</b><b className="font-mono text-[#0F766E]">{shrinkCalc.batchCost.toLocaleString()}원</b></div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const txt = `[${docTitle} 슈링클스 발주·수축표]\n• 도안 크기: ${shrinkCalc.drawMm}mm → 완성 ${shrinkCalc.finalMm}mm (${shrinkRatioPct}%)\n• 6mm 펀치 → ${shrinkCalc.punchPostMm}mm\n• 수량: ${studentCount}개 (A4 시트 ${shrinkCalc.sheetsNeeded}장 + ${activeAcc.label} ${studentCount}개)\n• 1개 원가: ${shrinkCalc.unitCost.toLocaleString()}원 / 총액: ${shrinkCalc.batchCost.toLocaleString()}원`;
                            navigator.clipboard?.writeText?.(txt);
                            setCopiedCalc(true);
                            setTimeout(() => setCopiedCalc(false), 1800);
                            notify('슈링클스 수축·원가표가 복사되었습니다.');
                          }}
                          className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {copiedCalc ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {copiedCalc ? '복사 완료!' : '수축·발주표 복사'}
                        </button>
                      </>
                    )}

                    {rightTab === 'handout' && (
                      <>
                        <label className="block space-y-1 text-[11px]"><span className="font-bold">도안 제목</span><input type="text" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-bold ${ui.sub}`} /></label>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-1"><span className="font-bold">공방명</span><input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className={`w-full h-8 px-2 rounded-xl border ${ui.sub}`} /></label>
                          <label className="space-y-1"><span className="font-bold">워터마크</span><input type="text" value={brandHandle} onChange={(e) => setBrandHandle(e.target.value)} className={`w-full h-8 px-2 rounded-xl border font-mono ${ui.sub}`} /></label>
                        </div>
                        <button type="button" onClick={handlePrintShrinklesHandout} className="w-full h-10 rounded-xl bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
                          <Printer className="w-4 h-4" /> A4 1:1 실측 도안 · 유인물 인쇄
                        </button>
                      </>
                    )}

                    {rightTab === 'video' && (
                      <>
                        <div className="rounded-xl border border-black/15 bg-[#12161C] p-2 flex items-center justify-center">
                          <canvas ref={videoCanvasRef} className={`rounded-lg ${exportAspect === '9:16' ? 'h-[260px] w-auto aspect-[9/16]' : 'w-full aspect-[16/9]'}`} />
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <button type="button" disabled={recording} onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
                            {ptPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {ptPlaying ? '정지' : '재생'}
                          </button>
                          <button type="button" onClick={() => setPtLoopAll((v) => !v)} className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ptLoopAll ? ui.act : ui.btn}`}><Repeat className="w-3.5 h-3.5" /> 반복</button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button type="button" disabled={recording} onClick={() => handleExportVideo('16:9')} className="h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Video className="w-3.5 h-3.5" /> {recording && exportAspect === '16:9' ? `${recordPct}%` : '16:9 PT 저장'}
                          </button>
                          <button type="button" disabled={recording} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40">
                            <Film className="w-3.5 h-3.5" /> {recording && exportAspect === '9:16' ? `${recordPct}%` : '9:16 릴스 저장'}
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

      {/* 모바일 하단 바 */}
      {!isDesktop && (
        <div className={`shrink-0 border-t ${ui.card}`}>
          <div className="grid grid-cols-3 gap-1 p-1.5">
            <button type="button" onClick={() => artworkInputRef.current?.click()} className={`h-9 rounded-xl border text-[11.5px] font-bold ${ui.btn}`}>도안 올리기</button>
            <button type="button" onClick={() => { if (!ptPlaying && simTimeRef.current >= simTimeline.totalSec - 0.05) setSimTimeClamped(0); setPtPlaying((v) => !v); }} className="h-9 rounded-xl bg-[#0F766E] text-white text-[11.5px] font-black">{ptPlaying ? '정지' : '시뮬 재생'}</button>
            <button type="button" disabled={recording} onClick={() => handleExportVideo('9:16')} className="h-9 rounded-xl bg-rose-600 text-white text-[11.5px] font-black">{recording ? `${recordPct}%` : '릴스 저장'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
