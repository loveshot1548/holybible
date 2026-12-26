// src/components/BlossomSimpleStudio.js
// 블라썸토퍼 아틀리에 Pro v26.0 — 상용급 5대 공방 올인원 벡터·도안 스튜디오
// - 기본 A4(210×297mm) 실측 mm 좌표계 + 종이 규격 자유 선택 (A4 세로/가로 · A5 · B5 · 정사각 · 직접 입력)
// - 5대 공방별(글라스아트·토퍼·슈링클스·제스모나이트·발포세라믹) 전용 작업 바 · 실시간 물리 계산 · 실물 미리보기 완비
// - 하트/구름 포함 모든 도형 타공 위치 도형 내부 안전 자동 배치 + 드래그 자유 이동
// - 일러스트레이터 핵심 벡터 엔진: Pulled-String+Chaikin 손떨림 보정 · 베지어 펜(P) · 앵커 점/핸들 편집(A) · 패스파인더(합치기/빼기) · 오프셋(+/-mm) · 6방향 정렬 · 대칭(Mirror) · 레이어 패널 · A4 PDF/PNG/SVG/DXF
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Brush,
  Combine,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  FlipHorizontal2,
  FlipVertical2,
  Grid,
  Hand,
  ImagePlus,
  Layers,
  ChevronDown,
  ChevronUp,
  Lock,
  Maximize2,
  MousePointer2,
  PaintBucket,
  PenTool,
  Pipette,
  Printer,
  RotateCcw,
  RotateCw,
  Scissors,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Wand2,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  PAPER_SIZE_PRESETS,
  getSafePunchHolePos
} from './BlossomCraftSpecs';
import {
  stabilizeStrokePoint,
  recognizeQuickShape,
  smartRemoveBackground,
  extractGlassAutoVectorParts
} from './BlossomProCreativeEngine';
import {
  useCommercial,
  PlanLockPill,
  applyCommercialWatermarkToCanvas,
  buildSvgWatermarkGroup,
  buildPrintWatermarkHtml
} from './BlossomCommercialCore';
import { triggerFileDownload, safeStorage, dispatchFullCanvasEvent } from './BlossomStudioShell';
import BlossomVectorQuickDock from './BlossomVectorDesignerKit';
import BlossomGlassLeadOrderKit from './BlossomGlassLeadOrderKit';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import {
  applyCanvasGradientFill,
  findShapeBuilderHits,
  rotatePolygonLocal,
  roundPolygonCorners,
  simplifyPolygonRdp
} from './BlossomVectorSuperEngine';
import { offsetPolygonNodes } from './BlossomThreeCore';
import { BLOSSOM_FONT_CATALOG, ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';
import {
  OneEuroStabilizer,
  fitStrokeToBezierNodes,
  sampleBezierNodesToPolygon,
  computeBooleanPolygons,
  computePolygonOffset
} from './BlossomPrecisionVectorKernel';

const SIMPLE_DOCS_STORAGE_KEY = 'blossom_simple_craft_docs_v30';

function uid(prefix = 'v') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function hash2(x, y, seed = 1) {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function hexToRgb(hex = '#222222') {
  const c = String(hex).replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '2').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaHex(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// 3-Pass Chaikin 스무딩 (손떨림 잔진동 완전 제거!)
function chaikinSmooth(pts, passes = 2) {
  if (!pts || pts.length < 3) return pts || [];
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    const nxt = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i + 1];
      nxt.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      nxt.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    nxt.push(cur[cur.length - 1]);
    cur = nxt;
  }
  return cur;
}

// =====================================================================
// 5대 공방 시그니처 프로파일 (확실한 변별력 & 전용 물리/디자인 스펙!)
// =====================================================================
const CRAFTS = [
  {
    id: 'glass_pro',
    key: 'glass',
    label: '글라스아트',
    accent: '#0F766E',
    defaultFill: '#9BD5B2',
    defaultStroke: '#B89552',
    previewTitle: '글라스아트 실물 투광 · 아크릴 목업 미리보기',
    guideText: '골드/실버 납선 · 반투명/보태니컬 유리 시트지 · 창가 Caustics'
  },
  {
    id: 'topper_pro',
    key: 'topper',
    label: '토퍼',
    accent: '#C47B6A',
    defaultFill: '#F4C2C2',
    defaultStroke: '#1B1A19',
    previewTitle: '350g 흑지 받침 · 케이크 입체 토퍼 미리보기',
    guideText: '통합 Weld 오프셋 받침 · 무게중심 막대 · 실루엣 1:1 커팅'
  },
  {
    id: 'shrink_pro',
    key: 'shrinkles',
    label: '슈링클스',
    accent: '#6E4E65',
    defaultFill: '#F29CB0',
    defaultStroke: '#1F1D1B',
    previewTitle: '열수축(42%) + UV레진 도밍 키링 미리보기',
    guideText: '원판 100% 드로잉 → 오븐 42% 수축 & 타공 Ø 자동 검증'
  },
  {
    id: 'jesmo_pro',
    key: 'jesmonite',
    label: '제스모나이트',
    accent: '#5A6E5C',
    defaultFill: '#C6EBD5',
    defaultStroke: '#4D5F4F',
    previewTitle: 'AC100 파스텔 스톤 · 테라조/골드베인 트레이 미리보기',
    guideText: 'AC100 2.5:1 배합 · 안전 내벽 가이드 · 테라조/골드베인/워터데칼'
  },
  {
    id: 'foam_pro',
    key: 'foaming',
    label: '발포세라믹',
    accent: '#8C5B44',
    defaultFill: '#7B5F58',
    defaultStroke: '#4A3631',
    previewTitle: '화산석 발포세라믹 화분 · 다육이/모스 디오라마 미리보기',
    guideText: '분말:물 100:38 · 안전주입선 85% · 다육이·모스·미니벤치 조합'
  }
];

const PLATE_SHAPES = [
  { id: 'blank', label: '백지' },
  { id: 'circle', label: '원형' },
  { id: 'arch', label: '아치' },
  { id: 'rect', label: '사각' },
  { id: 'heart', label: '하트' },
  { id: 'cloud', label: '구름' }
];

const VECTOR_STAMPS = [
  { id: 'circle', label: '원' },
  { id: 'rect', label: '사각' },
  { id: 'triangle', label: '삼각' },
  { id: 'heart', label: '하트' },
  { id: 'star', label: '별' },
  { id: 'flower', label: '꽃' },
  { id: 'cloud', label: '구름' },
  { id: 'leaf', label: '나뭇잎' },
  { id: 'tree', label: '트리' },
  { id: 'cat', label: '고양이' }
];

const GLASS_LEADS = [
  { id: 'gold', label: '골드', hex: '#D4AF37', hi: '#FFF5C0', lo: '#7A5B14' },
  { id: 'champagne', label: '샴페인', hex: '#B89552', hi: '#FDE68A', lo: '#61481A' },
  { id: 'silver', label: '실버', hex: '#A8B0B8', hi: '#F8FAFC', lo: '#475569' },
  { id: 'antique', label: '앤틱', hex: '#525860', hi: '#94A3B8', lo: '#1E293B' },
  { id: 'black', label: '블랙', hex: '#232428', hi: '#52525B', lo: '#09090B' }
];

const FOAM_BODIES = [
  { id: 'cocoa', label: '코코아', base: '#7B5F58', mid: '#987B72', dark: '#4A3631', rim: '#B89E96', pore: '#2B1D19' },
  { id: 'basalt', label: '현무암', base: '#42454A', mid: '#595D63', dark: '#1F2124', rim: '#767B82', pore: '#121316' },
  { id: 'white', label: '화이트', base: '#EBE8E1', mid: '#F7F5F0', dark: '#C6C1B8', rim: '#FFFFFF', pore: '#9E9990' },
  { id: 'sand', label: '사암', base: '#C7B59B', mid: '#DCCBB2', dark: '#8C7A61', rim: '#EAE0CE', pore: '#685944' }
];

const FOAM_QUICK_OBJECTS = [
  { id: 'succulent', label: '다육이', w: 46, h: 42 },
  { id: 'moss_bush', label: '모스부쉬', w: 40, h: 36 },
  { id: 'mini_bench', label: '미니벤치', w: 42, h: 30 },
  { id: 'candle', label: '티라이트', w: 36, h: 34 },
  { id: 'tillandsia', label: '틸란드시아', w: 42, h: 38 }
];

const PALETTE = [
  { hex: '#1E293B', name: '차콜 블랙' },
  { hex: '#FFFFFF', name: '밀키 화이트' },
  { hex: '#C6EBD5', name: '파스텔 민트' },
  { hex: '#FAF0B8', name: '버터 옐로우' },
  { hex: '#F29CB0', name: '로즈 핑크' },
  { hex: '#F26B7A', name: '코랄 레드' },
  { hex: '#E89B3C', name: '허니 앰버' },
  { hex: '#6DD3C2', name: '민트 글라스' },
  { hex: '#5FA67A', name: '세이지 그린' },
  { hex: '#60B6E8', name: '스카이 블루' },
  { hex: '#B09AE8', name: '라벤더 오팔' },
  { hex: '#7B5F58', name: '코코아 브라운' }
];

const FONT_OPTIONS = [
  { id: 'sans', label: '고딕', css: '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif' },
  { id: 'serif', label: '명조', css: 'Georgia, "Nanum Myeongjo", "Batang", serif' },
  { id: 'round', label: '둥근체', css: '"Jua", "Cafe24Ssurround", "Pretendard", sans-serif' },
  { id: 'mono', label: '모노', css: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
  ...BLOSSOM_FONT_CATALOG.map((f) => ({
    id: `bf_${f.family.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    label: f.ko,
    css: `"${f.family}", "Pretendard", sans-serif`
  }))
];

// =====================================================================
// 정밀 mm 좌표계 벡터 유틸 (Cubic Bezier 노드 배열 <-> SVG Path d)
// =====================================================================
function nodesToSvgD(nodes, closed = true) {
  if (!nodes || nodes.length === 0) return '';
  let d = `M ${nodes[0].x.toFixed(2)} ${nodes[0].y.toFixed(2)}`;
  const count = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < count; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    const hasHandle = a.cpOut || b.cpIn;
    if (hasHandle) {
      const c1 = a.cpOut || { x: a.x, y: a.y };
      const c2 = b.cpIn || { x: b.x, y: b.y };
      d += ` C ${c1.x.toFixed(2)} ${c1.y.toFixed(2)} ${c2.x.toFixed(2)} ${c2.y.toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
    } else {
      d += ` L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
    }
  }
  if (closed) d += ' Z';
  return d;
}

// 모든 공방 도형을 일러스트레이터에서 즉시 점 편집 가능한 Cubic Bezier 노드 배열로 생성!
function createStampNodes(kind, cx, cy, r) {
  const k = 0.55228475;
  if (kind === 'circle') {
    return [
      { x: cx, y: cy - r, cpIn: { x: cx - r * k, y: cy - r }, cpOut: { x: cx + r * k, y: cy - r } },
      { x: cx + r, y: cy, cpIn: { x: cx + r, y: cy - r * k }, cpOut: { x: cx + r, y: cy + r * k } },
      { x: cx, y: cy + r, cpIn: { x: cx + r * k, y: cy + r }, cpOut: { x: cx - r * k, y: cy + r } },
      { x: cx - r, y: cy, cpIn: { x: cx - r, y: cy + r * k }, cpOut: { x: cx - r, y: cy - r * k } }
    ];
  }
  if (kind === 'rect') {
    const hw = r, hh = r * 0.82;
    return [
      { x: cx - hw, y: cy - hh },
      { x: cx + hw, y: cy - hh },
      { x: cx + hw, y: cy + hh },
      { x: cx - hw, y: cy + hh }
    ];
  }
  if (kind === 'triangle') {
    return [
      { x: cx, y: cy - r },
      { x: cx + r * 0.92, y: cy + r * 0.82 },
      { x: cx - r * 0.92, y: cy + r * 0.82 }
    ];
  }
  if (kind === 'heart') {
    return [
      { x: cx, y: cy - r * 0.36, cpIn: { x: cx - r * 0.14, y: cy - r * 0.84 }, cpOut: { x: cx + r * 0.14, y: cy - r * 0.84 } },
      { x: cx + r * 0.96, y: cy - r * 0.20, cpIn: { x: cx + r * 0.68, y: cy - r * 0.98 }, cpOut: { x: cx + r * 1.02, y: cy + r * 0.34 } },
      { x: cx, y: cy + r * 0.96, cpIn: { x: cx + r * 0.42, y: cy + r * 0.66 }, cpOut: { x: cx - r * 0.42, y: cy + r * 0.66 } },
      { x: cx - r * 0.96, y: cy - r * 0.20, cpIn: { x: cx - r * 1.02, y: cy + r * 0.34 }, cpOut: { x: cx - r * 0.68, y: cy - r * 0.98 } }
    ];
  }
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      pts.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad });
    }
    return pts;
  }
  if (kind === 'flower') {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const a1 = a0 + (2 * Math.PI) / 5;
      pts.push({
        x: cx + Math.cos(a0) * r * 0.42,
        y: cy + Math.sin(a0) * r * 0.42,
        cpIn: { x: cx + Math.cos(a0 - 0.35) * r * 1.24, y: cy + Math.sin(a0 - 0.35) * r * 1.24 },
        cpOut: { x: cx + Math.cos(a0 + 0.35) * r * 1.24, y: cy + Math.sin(a0 + 0.35) * r * 1.24 }
      });
      void a1;
    }
    return pts;
  }
  if (kind === 'cloud') {
    return [
      { x: cx - r * 0.68, y: cy + r * 0.44, cpIn: { x: cx - r * 1.02, y: cy + r * 0.44 }, cpOut: { x: cx - r * 0.22, y: cy + r * 0.44 } },
      { x: cx + r * 0.68, y: cy + r * 0.44, cpIn: { x: cx + r * 0.22, y: cy + r * 0.44 }, cpOut: { x: cx + r * 1.04, y: cy + r * 0.44 } },
      { x: cx + r * 0.64, y: cy - r * 0.14, cpIn: { x: cx + r * 1.02, y: cy - r * 0.08 }, cpOut: { x: cx + r * 0.56, y: cy - r * 0.68 } },
      { x: cx - r * 0.08, y: cy - r * 0.52, cpIn: { x: cx + r * 0.18, y: cy - r * 0.72 }, cpOut: { x: cx - r * 0.48, y: cy - r * 0.62 } },
      { x: cx - r * 0.78, y: cy + r * 0.02, cpIn: { x: cx - r * 0.84, y: cy - r * 0.32 }, cpOut: { x: cx - r * 1.04, y: cy + r * 0.14 } }
    ];
  }
  if (kind === 'tree') {
    return [
      { x: cx, y: cy - r },
      { x: cx + r * 0.48, y: cy - r * 0.25 },
      { x: cx + r * 0.28, y: cy - r * 0.25 },
      { x: cx + r * 0.72, y: cy + r * 0.32 },
      { x: cx + r * 0.46, y: cy + r * 0.32 },
      { x: cx + r * 0.90, y: cy + r * 0.92 },
      { x: cx - r * 0.90, y: cy + r * 0.92 },
      { x: cx - r * 0.46, y: cy + r * 0.32 },
      { x: cx - r * 0.72, y: cy + r * 0.32 },
      { x: cx - r * 0.28, y: cy - r * 0.25 },
      { x: cx - r * 0.48, y: cy - r * 0.25 }
    ];
  }
  if (kind === 'cat') {
    return [
      { x: cx - r * 0.74, y: cy - r * 0.24 },
      { x: cx - r * 0.58, y: cy - r * 0.92 },
      { x: cx - r * 0.22, y: cy - r * 0.48, cpOut: { x: cx, y: cy - r * 0.56 } },
      { x: cx + r * 0.22, y: cy - r * 0.48, cpIn: { x: cx, y: cy - r * 0.56 } },
      { x: cx + r * 0.58, y: cy - r * 0.92 },
      { x: cx + r * 0.74, y: cy - r * 0.24, cpOut: { x: cx + r * 0.98, y: cy + r * 0.28 } },
      { x: cx, y: cy + r * 0.92, cpIn: { x: cx + r * 0.82, y: cy + r * 0.92 }, cpOut: { x: cx - r * 0.82, y: cy + r * 0.92 } }
    ];
  }
  // leaf
  return [
    { x: cx - r * 0.78, y: cy + r * 0.68, cpIn: { x: cx - r * 0.05, y: cy + r * 0.82 }, cpOut: { x: cx - r * 0.68, y: cy - r * 0.42 } },
    { x: cx + r * 0.82, y: cy - r * 0.72, cpIn: { x: cx + r * 0.14, y: cy - r * 0.86 }, cpOut: { x: cx + r * 0.72, y: cy + r * 0.16 } }
  ];
}

// 판 외곽 가이드 패스 생성 (mm 실측 아트보드 중앙 배치)
function buildPlateGuideMm(plateShape, paperW, paperH) {
  if (!plateShape || plateShape === 'blank') return null;
  const maxW = paperW * 0.76;
  const maxH = paperH * 0.72;
  const side = Math.min(maxW, maxH, 165);
  const w = plateShape === 'cloud' ? Math.min(maxW, side * 1.16) : plateShape === 'arch' ? side * 0.84 : side;
  const h = plateShape === 'cloud' ? side * 0.82 : plateShape === 'arch' ? Math.min(maxH, side * 1.08) : side;
  const x0 = (paperW - w) / 2;
  const y0 = (paperH - h) / 2;
  const cx = paperW / 2;
  const cy = paperH / 2;
  let d = '';
  if (plateShape === 'circle') {
    const r = Math.min(w, h) / 2;
    d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx + 0.01} ${cy - r} Z`;
  } else if (plateShape === 'arch') {
    const r = w / 2;
    d = `M ${x0} ${y0 + h} L ${x0} ${y0 + r} A ${r} ${r} 0 0 1 ${x0 + w} ${y0 + r} L ${x0 + w} ${y0 + h} Z`;
  } else if (plateShape === 'rect') {
    const cr = 8;
    d = `M ${x0 + cr} ${y0} L ${x0 + w - cr} ${y0} Q ${x0 + w} ${y0} ${x0 + w} ${y0 + cr} L ${x0 + w} ${y0 + h - cr} Q ${x0 + w} ${y0 + h} ${x0 + w - cr} ${y0 + h} L ${x0 + cr} ${y0 + h} Q ${x0} ${y0 + h} ${x0} ${y0 + h - cr} L ${x0} ${y0 + cr} Q ${x0} ${y0} ${x0 + cr} ${y0} Z`;
  } else if (plateShape === 'heart') {
    d = `M ${cx} ${y0 + h * 0.96} C ${x0 + w * 0.14} ${y0 + h * 0.68} ${x0} ${y0 + h * 0.44} ${x0} ${y0 + h * 0.26} C ${x0} ${y0 + h * 0.08} ${x0 + w * 0.14} ${y0} ${x0 + w * 0.30} ${y0} C ${x0 + w * 0.41} ${y0} ${x0 + w * 0.47} ${y0 + h * 0.09} ${cx} ${y0 + h * 0.19} C ${x0 + w * 0.53} ${y0 + h * 0.09} ${x0 + w * 0.59} ${y0} ${x0 + w * 0.70} ${y0} C ${x0 + w * 0.86} ${y0} ${x0 + w} ${y0 + h * 0.08} ${x0 + w} ${y0 + h * 0.26} C ${x0 + w} ${y0 + h * 0.44} ${x0 + w * 0.86} ${y0 + h * 0.68} ${cx} ${y0 + h * 0.96} Z`;
  } else {
    // cloud
    d = `M ${x0 + w * 0.20} ${y0 + h * 0.88} L ${x0 + w * 0.80} ${y0 + h * 0.88} C ${x0 + w * 0.94} ${y0 + h * 0.88} ${x0 + w * 1.02} ${y0 + h * 0.72} ${x0 + w * 0.98} ${y0 + h * 0.56} C ${x0 + w * 0.95} ${y0 + h * 0.42} ${x0 + w * 0.84} ${y0 + h * 0.34} ${x0 + w * 0.72} ${y0 + h * 0.34} C ${x0 + w * 0.68} ${y0 + h * 0.10} ${x0 + w * 0.54} ${y0 + h * 0.02} ${x0 + w * 0.44} ${y0 + h * 0.04} C ${x0 + w * 0.30} ${y0 + h * 0.06} ${x0 + w * 0.22} ${y0 + h * 0.20} ${x0 + w * 0.20} ${y0 + h * 0.34} C ${x0 + w * 0.06} ${y0 + h * 0.34} ${x0 - w * 0.02} ${y0 + h * 0.48} ${x0 + w * 0.02} ${y0 + h * 0.64} C ${x0 + w * 0.04} ${y0 + h * 0.78} ${x0 + w * 0.10} ${y0 + h * 0.88} ${x0 + w * 0.20} ${y0 + h * 0.88} Z`;
  }

  // 타공 위치: getSafePunchHolePos + 로컬 박스 오프셋으로 100% 도형 내부에 안전 배치!
  const relHole = getSafePunchHolePos(plateShape, w, h, 9);
  const safeHole = relHole
    ? {
        x: Number((x0 + relHole.cx).toFixed(1)),
        y: Number(
          (
            plateShape === 'heart'
              ? y0 + h * 0.29
              : plateShape === 'cloud'
              ? y0 + h * 0.16
              : y0 + relHole.cy
          ).toFixed(1)
        )
      }
    : null;

  return { d, x: x0, y: y0, w, h, cx, cy, defaultHole: safeHole };
}

function getItemBounds(it) {
  if (it.kind === 'path' && it.nodes?.length) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    it.nodes.forEach((n) => {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    });
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  if (it.kind === 'compound' && it.subPaths?.length) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    it.subPaths.forEach((sp) => (sp.nodes || []).forEach((n) => {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }));
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  if (it.kind === 'stroke' && it.points?.length) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    it.points.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    return { x: minX, y: minY, w: Math.max(4, maxX - minX), h: Math.max(4, maxY - minY) };
  }
  if (it.kind === 'text') {
    const fs = Number(it.size) || 18;
    const w = Math.max(18, String(it.text || '').length * fs * 0.86);
    const h = fs * 1.24;
    return { x: it.x - w / 2, y: it.y - h / 2, w, h };
  }
  return { x: Number(it.x) || 0, y: Number(it.y) || 0, w: Number(it.w) || 30, h: Number(it.h) || 30 };
}

function translateItem(it, dx, dy) {
  if (it.kind === 'path') {
    return {
      ...it,
      nodes: it.nodes.map((n) => ({
        ...n,
        x: n.x + dx,
        y: n.y + dy,
        cpIn: n.cpIn ? { x: n.cpIn.x + dx, y: n.cpIn.y + dy } : undefined,
        cpOut: n.cpOut ? { x: n.cpOut.x + dx, y: n.cpOut.y + dy } : undefined
      }))
    };
  }
  if (it.kind === 'compound') {
    return {
      ...it,
      subPaths: it.subPaths.map((sp) => ({
        ...sp,
        nodes: sp.nodes.map((n) => ({
          ...n,
          x: n.x + dx,
          y: n.y + dy,
          cpIn: n.cpIn ? { x: n.cpIn.x + dx, y: n.cpIn.y + dy } : undefined,
          cpOut: n.cpOut ? { x: n.cpOut.x + dx, y: n.cpOut.y + dy } : undefined
        }))
      }))
    };
  }
  if (it.kind === 'stroke') {
    return { ...it, points: it.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
  }
  return { ...it, x: it.x + dx, y: it.y + dy };
}

function scaleItemFromCenter(it, sx, sy) {
  const b = getItemBounds(it);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const mapPt = (p) => ({ x: cx + (p.x - cx) * sx, y: cy + (p.y - cy) * sy });
  if (it.kind === 'path') {
    return {
      ...it,
      nodes: it.nodes.map((n) => ({
        ...n,
        ...mapPt(n),
        cpIn: n.cpIn ? mapPt(n.cpIn) : undefined,
        cpOut: n.cpOut ? mapPt(n.cpOut) : undefined
      }))
    };
  }
  if (it.kind === 'compound') {
    return {
      ...it,
      subPaths: it.subPaths.map((sp) => ({
        ...sp,
        nodes: sp.nodes.map((n) => ({
          ...n,
          ...mapPt(n),
          cpIn: n.cpIn ? mapPt(n.cpIn) : undefined,
          cpOut: n.cpOut ? mapPt(n.cpOut) : undefined
        }))
      }))
    };
  }
  if (it.kind === 'stroke') {
    return { ...it, points: it.points.map((p) => ({ ...p, ...mapPt(p) })) };
  }
  if (it.kind === 'text') {
    return { ...it, size: Math.max(6, Math.min(90, Number((it.size * ((Math.abs(sx) + Math.abs(sy)) / 2)).toFixed(1)))) };
  }
  const nw = Math.max(8, b.w * Math.abs(sx));
  const nh = Math.max(8, b.h * Math.abs(sy));
  return { ...it, x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh };
}

// 실루엣 기본(Basic) 무료버전 DXF 생성기 (1:1 mm)
function buildSimpleDxf(items, paperW, paperH, plateGuide, holePos, holeDiaMm) {
  const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  const addPoly = (pts, layer, closed) => {
    if (!pts || pts.length < 2) return;
    lines.push('0', 'POLYLINE', '8', layer, '66', '1', '70', closed ? '1' : '0');
    pts.forEach((p) => {
      lines.push('0', 'VERTEX', '8', layer, '10', p.x.toFixed(3), '20', (paperH - p.y).toFixed(3));
    });
    lines.push('0', 'SEQEND');
  };
  if (plateGuide) {
    addPoly([
      { x: plateGuide.x, y: plateGuide.y },
      { x: plateGuide.x + plateGuide.w, y: plateGuide.y },
      { x: plateGuide.x + plateGuide.w, y: plateGuide.y + plateGuide.h },
      { x: plateGuide.x, y: plateGuide.y + plateGuide.h }
    ], '01_PLATE_BOUNDS', true);
  }
  if (holePos && holeDiaMm > 0) {
    lines.push('0', 'CIRCLE', '8', '02_PUNCH_HOLE', '10', holePos.x.toFixed(3), '20', (paperH - holePos.y).toFixed(3), '40', (holeDiaMm / 2).toFixed(3));
  }
  items.forEach((it, idx) => {
    if (it.hidden) return;
    if (it.kind === 'path' && it.nodes?.length) addPoly(it.nodes, `PATH_${idx + 1}`, it.closed !== false);
    else if (it.kind === 'stroke' && it.points?.length) addPoly(it.points, `STROKE_${idx + 1}`, false);
    else if (it.kind === 'compound') (it.subPaths || []).forEach((sp, si) => addPoly(sp.nodes, `COMP_${idx + 1}_${si + 1}`, sp.closed !== false));
  });
  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

export default function BlossomSimpleStudio({
  isDark = false,
  onNotify,
  onOpenProStudio
}) {
  const commercial = useCommercial();
  useEffect(() => { ensureBlossomFontsLoaded(); }, []);

  // 1. 공방 선택 + A4 기본 종이 규격
  const [craftKey, setCraftKey] = useState('glass');
  const craftMeta = useMemo(() => CRAFTS.find((c) => c.key === craftKey) || CRAFTS[0], [craftKey]);
  const [title, setTitle] = useState('나의 첫 블라썸 도안');
  const [paperId, setPaperId] = useState('a4_p'); // 기본: A4 세로 (210×297mm)
  const [paperW, setPaperW] = useState(210);
  const [paperH, setPaperH] = useState(297);
  const [plateShape, setPlateShape] = useState('blank'); // 초기 화면: 순수 백지 A4!
  const [showGrid, setShowGrid] = useState(true);
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('draw'); // 'draw' | 'preview'
  const [cutCheckMode, setCutCheckMode] = useState(false); // 즉시 X-Ray 커팅선·타공 확인 토글

  // 2. 5대 공방별 전용 물리·디자인 파라미터 (확실한 변별력!)
  // [글라스아트]
  const [glassLeadMm, setGlassLeadMm] = useState(3.0);
  const [glassLeadId, setGlassLeadId] = useState('gold');
  const [glassFilmStyle, setGlassFilmStyle] = useState('opal'); // 'opal' | 'clear' | 'waterglass' | 'botanical'
  const [glassMockup, setGlassMockup] = useState('window'); // 'window' | 'tissue_box'
  const [lightAngleDeg, setLightAngleDeg] = useState(38);
  const [glassStep, setGlassStep] = useState('sketch');
  const [showPartNumbers, setShowPartNumbers] = useState(true);
  const [leadKitOpen, setLeadKitOpen] = useState(false);
  // [토퍼]
  const [topperWeldOn, setTopperWeldOn] = useState(false);
  const [topperOffsetMm, setTopperOffsetMm] = useState(4.5);
  const [topperBaseColor, setTopperBaseColor] = useState('#1B1A19');
  const [topperStickMode, setTopperStickMode] = useState('single'); // 'none' | 'single' | 'double'
  const [topperCakeCm, setTopperCakeCm] = useState(15); // 10 | 15 | 18
  // [슈링클스]
  const [shrinkPct, setShrinkPct] = useState(42);
  const [shrinkPunchMm, setShrinkPunchMm] = useState(6);
  const [shrinkUvResin, setShrinkUvResin] = useState(true);
  const [shrinkBrightBoost, setShrinkBrightBoost] = useState(false);
  const [shrinkMirrorPrint, setShrinkMirrorPrint] = useState(false);
  const [shrinkTraceMode, setShrinkTraceMode] = useState(false);
  // [제스모나이트]
  const [jesmoTech, setJesmoTech] = useState('terrazzo'); // 'solid' | 'marble' | 'terrazzo' | 'gold_vein'
  const [jesmoWallMm, setJesmoWallMm] = useState(9);
  const [jesmoDepthMm, setJesmoDepthMm] = useState(18);
  // [발포세라믹]
  const [foamBodyId, setFoamBodyId] = useState('cocoa');
  const [foamPorePct, setFoamPorePct] = useState(74);
  const [foamDepthMm, setFoamDepthMm] = useState(48);
  const [customMoldImg, setCustomMoldImg] = useState(null);
  const [customMoldScale, setCustomMoldScale] = useState(100);
  const [customMoldPos, setCustomMoldPos] = useState({ x: 0, y: 0 });
  const [moveMoldMode, setMoveMoldMode] = useState(false);

  // 타공 상태 (도형 선택 시 내부 안전 위치 자동 세팅 + 드래그 자유 이동!)
  const [punchEnabled, setPunchEnabled] = useState(true);
  const [customHolePos, setCustomHolePos] = useState(null);

  // 3. 일러스트레이터 벡터 도구 & 속성 상태
  const [tool, setTool] = useState('pen'); // 'select' | 'pen' | 'bezier' | 'node' | 'shape' | 'text' | 'fill' | 'eyedropper' | 'eraser' | 'hand'
  const [stampKind, setStampKind] = useState('heart');
  const [stabilizerPct, setStabilizerPct] = useState(65); // 리얼 손떨림 보정 강도 0~100%
  const [quickShapeOn, setQuickShapeOn] = useState(true);
  const [mirrorMode, setMirrorMode] = useState('none'); // 'none' | 'v' | 'h'
  const [fillColor, setFillColor] = useState('#9BD5B2');
  const [strokeColor, setStrokeColor] = useState('#B89552');
  const [strokeMm, setStrokeMm] = useState(1.8);
  const [strokeDash, setStrokeDash] = useState('solid'); // 'solid' | 'dashed' | 'dotted'
  const [fontId, setFontId] = useState('sans');
  const [textDraft, setTextDraft] = useState('');
  const [offsetValMm, setOffsetValMm] = useState(4.0);

  // 4. 오브젝트 · 다중선택 · 베지어 드래프트 · 히스토리
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [liveStroke, setLiveStroke] = useState(null);
  const [shapeBuilderMode, setShapeBuilderMode] = useState(null); // null | 'merge' | 'erase'
  const [sbTrail, setSbTrail] = useState(null);
  const [bezierDraft, setBezierDraft] = useState(null); // { nodes: [], pulling: bool }
  const [marqueeBox, setMarqueeBox] = useState(null);
  const [underlayImg, setUnderlayImg] = useState(null);
  const [underlayOp, setUnderlayOp] = useState(0.32);

  // UI 팝오버/서랍
  const [layersOpen, setLayersOpen] = useState(false);
  const [fullCanvas, setFullCanvas] = useState(false);
  const [hoverZone, setHoverZone] = useState('');
  const hoverTimerRef = useRef(null);
  const isDrawingNowRef = useRef(false);

  useEffect(() => {
    const onFc = (e) => {
      if (typeof e?.detail?.active === 'boolean') {
        setFullCanvas(e.detail.active);
        if (e.detail.active) setHoverZone('');
      }
    };
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setFullCanvas((prev) => {
          const next = !prev;
          dispatchFullCanvasEvent(next);
          if (next) setHoverZone('');
          return next;
        });
      }
    };
    window.addEventListener('blossom:fullscreen-canvas', onFc);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('blossom:fullscreen-canvas', onFc);
      window.removeEventListener('keydown', onKey);
      if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const toggleSimpleFullCanvas = () => {
    const next = !fullCanvas;
    setFullCanvas(next);
    setHoverZone('');
    dispatchFullCanvasEvent(next);
  };
  const openSimpleHover = (z) => {
    if (isDrawingNowRef.current) return;
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setHoverZone(z);
  };
  const closeSimpleHover = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => setHoverZone(''), 280);
  };
  const [exportOpen, setExportOpen] = useState(false);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);
  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [customWInput, setCustomWInput] = useState(210);
  const [customHInput, setCustomHInput] = useState(297);

  const canvasBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const [boxPx, setBoxPx] = useState({ w: 680, h: 540 });
  const underlayInputRef = useRef(null);
  const stickerInputRef = useRef(null);
  const customMoldInputRef = useRef(null);
  const glassAutoTraceRef = useRef(null);
  const imgCacheRef = useRef({});
  const [imgTick, setImgTick] = useState(0);
  const dragRef = useRef(null);
  const stabilizerRef = useRef(null);
  const pinchRef = useRef(null);
  const craftDocsRef = useRef(safeStorage.load(SIMPLE_DOCS_STORAGE_KEY, {}));
  const craftUnderlayMapRef = useRef({});

  useEffect(() => {
    const saved = craftDocsRef.current?.['glass'];
    if (saved && Array.isArray(saved.items)) {
      setItems(saved.items);
      if (saved.title) setTitle(saved.title);
      if (saved.paperId) setPaperId(saved.paperId);
      if (saved.paperW) setPaperW(saved.paperW);
      if (saved.paperH) setPaperH(saved.paperH);
      if (saved.plateShape) setPlateShape(saved.plateShape);
    }
  }, []);

  useEffect(() => {
    craftUnderlayMapRef.current[craftKey] = underlayImg || null;
    craftDocsRef.current = {
      ...craftDocsRef.current,
      [craftKey]: {
        title, paperId, paperW, paperH, plateShape, zoom, pan,
        items: items.slice(0, 220)
      }
    };
    safeStorage.save(SIMPLE_DOCS_STORAGE_KEY, craftDocsRef.current);
  }, [craftKey, title, paperId, paperW, paperH, plateShape, zoom, pan, items, underlayImg]);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  // 컨테이너 실측 ResizeObserver -> 어떤 화면에서도 캔버스/하단 툴바 짤림 0%!
  useEffect(() => {
    const el = canvasBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => {
      const w = Math.max(240, Math.floor(el.clientWidth));
      const h = Math.max(200, Math.floor(el.clientHeight));
      setBoxPx({ w, h });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const commitItems = useCallback((nextItems) => {
    setHistory((h) => [items, ...h.slice(0, 34)]);
    setFuture([]);
    setItems(nextItems);
  }, [items]);

  const handleUndo = useCallback(() => {
    if (!history.length) return;
    const [prev, ...rest] = history;
    setFuture((f) => [items, ...f.slice(0, 34)]);
    setHistory(rest);
    setItems(prev);
    setSelectedIds([]);
  }, [history, items]);

  const handleRedo = useCallback(() => {
    if (!future.length) return;
    const [next, ...rest] = future;
    setHistory((h) => [items, ...h.slice(0, 34)]);
    setFuture(rest);
    setItems(next);
    setSelectedIds([]);
  }, [future, items]);

  // 판 가이드 & 안전 타공 위치 계산 (하트·구름 공중부양 0%!)
  const plateGuide = useMemo(() => buildPlateGuideMm(craftKey === 'topper' ? 'blank' : plateShape, paperW, paperH), [craftKey, plateShape, paperW, paperH]);
  const activeHolePos = useMemo(() => {
    if (!punchEnabled || (craftKey !== 'glass' && craftKey !== 'shrinkles')) return null;
    if (customHolePos) return customHolePos;
    return plateGuide?.defaultHole || null;
  }, [punchEnabled, craftKey, customHolePos, plateGuide]);

  // 형태 변경 시 커스텀 타공 리셋해 새 도형 안전 위치로 자동 스냅
  const handleSelectPlateShape = (psId) => {
    setPlateShape(psId);
    setCustomHolePos(null);
  };

  // 종이 규격 변경
  const handleSelectPaper = (pid) => {
    if (pid === 'custom') {
      setCustomWInput(paperW);
      setCustomHInput(paperH);
      setPaperModalOpen(true);
      return;
    }
    const found = PAPER_SIZE_PRESETS.find((p) => p.id === pid);
    if (!found) return;
    setPaperId(found.id);
    setPaperW(found.w);
    setPaperH(found.h);
    setCustomHolePos(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    notify(`용지 규격 → ${found.label} (${found.w}×${found.h}mm)`);
  };

  // 5대 공방별 완전 독립 도안 페이지 전환
  const handleSelectCraft = (key) => {
    if (key === craftKey) return;
    const found = CRAFTS.find((c) => c.key === key);
    if (!found) return;

    craftUnderlayMapRef.current[craftKey] = underlayImg || null;
    craftDocsRef.current[craftKey] = {
      title, paperId, paperW, paperH, plateShape, zoom, pan, items: items.slice(0, 220)
    };
    safeStorage.save(SIMPLE_DOCS_STORAGE_KEY, craftDocsRef.current);

    const nextDoc = craftDocsRef.current[key] || {
      title: `새 ${found.label} 도안`,
      paperId: 'a4_p', paperW: 210, paperH: 297, plateShape: 'blank',
      zoom: 1, pan: { x: 0, y: 0 }, items: []
    };

    setCraftKey(key);
    setTitle(nextDoc.title || `새 ${found.label} 도안`);
    setPaperId(nextDoc.paperId || 'a4_p');
    setPaperW(nextDoc.paperW || 210);
    setPaperH(nextDoc.paperH || 297);
    setPlateShape(key === 'topper' ? 'blank' : (nextDoc.plateShape || 'blank'));
    setZoom(nextDoc.zoom || 1);
    setPan(nextDoc.pan || { x: 0, y: 0 });
    setItems(Array.isArray(nextDoc.items) ? nextDoc.items : []);
    setHistory(Array.isArray(nextDoc.history) ? nextDoc.history : []);
    setFuture(Array.isArray(nextDoc.future) ? nextDoc.future : []);
    setUnderlayImg(craftUnderlayMapRef.current[key] || null);
    setSelectedIds([]);
    setLiveStroke(null);
    setBezierDraft(null);
    setCustomHolePos(null);
    setFillColor(found.defaultFill);
    setStrokeColor(found.defaultStroke);
    notify(`[${found.label}] 독립 도안 (${(nextDoc.items || []).length}개 요소)`);
  };

  // 스티커 이미지 캐시
  useEffect(() => {
    items.forEach((it) => {
      if (it.kind === 'sticker' && it.src && !imgCacheRef.current[it.src]) {
        const im = new Image();
        im.onload = () => { imgCacheRef.current[it.src] = im; setImgTick((t) => t + 1); };
        im.src = it.src;
      }
    });
  }, [items]);

  // 키보드 단축키 (일러스트레이터 표준!)
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); handleRedo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'd' && selectedIds.length) {
        e.preventDefault();
        const dupes = items.filter((it) => selectedIds.includes(it.id)).map((it) => ({ ...translateItem(it, 6, 6), id: uid(it.kind) }));
        commitItems([...items, ...dupes]);
        setSelectedIds(dupes.map((d) => d.id));
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length) {
        e.preventDefault();
        const s = new Set(selectedIds);
        commitItems(items.filter((it) => !s.has(it.id)));
        setSelectedIds([]);
        return;
      }
      if ((e.key === 'Enter' || e.key === 'Escape') && bezierDraft) {
        if (bezierDraft.nodes.length >= 2) {
          const np = {
            id: uid('bz'),
            kind: 'path',
            name: '베지어 곡선',
            closed: false,
            nodes: bezierDraft.nodes,
            fill: 'none',
            stroke: strokeColor,
            strokeWidth: strokeMm,
            strokeDash,
            rotate: 0
          };
          commitItems([...items, np]);
          setSelectedIds([np.id]);
        }
        setBezierDraft(null);
        return;
      }
      const toolMap = { v: 'select', b: 'pen', p: 'bezier', a: 'node', m: 'shape', t: 'text', g: 'fill', i: 'eyedropper', e: 'eraser', h: 'hand' };
      if (toolMap[k]) setTool(toolMap[k]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, selectedIds, items, commitItems, bezierDraft, strokeColor, strokeMm, strokeDash]);

  // =====================================================================
  // 5대 공방 실시간 물리/재료 요약 계산기
  // =====================================================================
  const craftAnalytics = useMemo(() => {
    let totalPerimMm = 0;
    let artMinX = Infinity, artMaxX = -Infinity, artMinY = Infinity, artMaxY = -Infinity;
    const colorSet = new Set();
    items.forEach((it) => {
      if (it.hidden) return;
      const b = getItemBounds(it);
      if (b.x < artMinX) artMinX = b.x;
      if (b.x + b.w > artMaxX) artMaxX = b.x + b.w;
      if (b.y < artMinY) artMinY = b.y;
      if (b.y + b.h > artMaxY) artMaxY = b.y + b.h;
      if (it.fill && it.fill !== 'none') colorSet.add(it.fill);
      if (it.kind === 'path' && it.nodes?.length > 1) {
        for (let i = 0; i < (it.closed ? it.nodes.length : it.nodes.length - 1); i++) {
          const a = it.nodes[i], nb = it.nodes[(i + 1) % it.nodes.length];
          totalPerimMm += Math.hypot(nb.x - a.x, nb.y - a.y) * 1.08;
        }
      } else if (it.kind === 'stroke' && it.points?.length > 1) {
        for (let i = 1; i < it.points.length; i++) {
          totalPerimMm += Math.hypot(it.points[i].x - it.points[i - 1].x, it.points[i].y - it.points[i - 1].y);
        }
      }
    });
    if (plateGuide) totalPerimMm += (plateGuide.w + plateGuide.h) * 1.8;

    const artW = artMaxX > artMinX ? Math.round(artMaxX - artMinX) : (plateGuide ? Math.round(plateGuide.w) : paperW);
    const artH = artMaxY > artMinY ? Math.round(artMaxY - artMinY) : (plateGuide ? Math.round(plateGuide.h) : paperH);
    const cogX = artMaxX > artMinX ? (artMinX + artMaxX) / 2 : paperW / 2;

    // 글라스아트 납선 cm (+15% 여유)
    const leadCm = Number(((totalPerimMm * 1.15) / 10).toFixed(1));
    // 슈링클스 수축 후 실측 & 타공
    const sr = shrinkPct / 100;
    const postW = Math.round(artW * sr);
    const postH = Math.round(artH * sr);
    const postHoleMm = Number((shrinkPunchMm * sr).toFixed(1));
    // 제스모나이트 AC100 (2.5:1)
    const areaCm2 = Math.max(25, (artW * artH * 0.72) / 100);
    const jesmoTotalG = Math.max(50, Math.round(areaCm2 * (jesmoDepthMm / 10) * 0.62 * 1.845));
    const jesmoPowderG = Math.round((jesmoTotalG * 2.5) / 3.5);
    const jesmoLiquidG = jesmoTotalG - jesmoPowderG;
    // 발포세라믹 (100:38, +18% 팽창)
    const foamVolCm3 = Math.max(40, Math.round(areaCm2 * (foamDepthMm / 10) * 0.68));
    const foamSlurryG = Math.round((foamVolCm3 / 1.18) * 1.15);
    const foamPowderG = Math.round(foamSlurryG / 1.38);
    const foamWaterG = foamSlurryG - foamPowderG;

    const jesmoRetarderG = Number(((jesmoTotalG / 1000) * 4).toFixed(1));
    return {
      artW, artH, cogX, leadCm, filmCount: colorSet.size,
      postW, postH, postHoleMm,
      jesmoPowderG, jesmoLiquidG, jesmoTotalG, jesmoRetarderG,
      foamPowderG, foamWaterG, foamSafeMm: Number((foamDepthMm / 1.18).toFixed(1))
    };
  }, [items, plateGuide, paperW, paperH, shrinkPct, shrinkPunchMm, jesmoDepthMm, foamDepthMm]);

  // =====================================================================
  // 일러스트레이터 핵심 액션 (도형 추가 · 글자 · 오프셋 · 패스파인더 · 6방향 정렬 · 반전 · 순서)
  // =====================================================================
  const primarySel = useMemo(() => items.find((it) => it.id === selectedIds[0]) || null, [items, selectedIds]);

  const handleAddStamp = (kind) => {
    setStampKind(kind);
    const r = Math.min(paperW, paperH) * 0.14;
    const cx = paperW / 2 + (Math.random() - 0.5) * 18;
    const cy = paperH / 2 + (Math.random() - 0.5) * 18;
    const nextNum = items.filter((x) => x.partNumber).length + 1;
    const np = {
      id: uid('sh'),
      kind: 'path',
      name: VECTOR_STAMPS.find((s) => s.id === kind)?.label || kind,
      partNumber: craftKey === 'glass' ? String(nextNum) : '',
      closed: true,
      nodes: createStampNodes(kind, cx, cy, r),
      fill: fillColor,
      stroke: strokeColor,
      strokeWidth: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
      strokeDash,
      rotate: 0
    };
    commitItems([...items, np]);
    setSelectedIds([np.id]);
    setTool('select');
    notify(`${np.name} 벡터 추가됨 (점 편집 A 또는 드래그 크기 조절 가능)`);
  };

  const handleAddFoamObject = (objMeta) => {
    const np = {
      id: uid('fmobj'),
      kind: 'foam_prop',
      propType: objMeta.id,
      name: objMeta.label,
      x: paperW / 2 - objMeta.w / 2 + (Math.random() - 0.5) * 24,
      y: paperH / 2 - objMeta.h / 2 + (Math.random() - 0.5) * 20,
      w: objMeta.w,
      h: objMeta.h,
      rotate: 0
    };
    commitItems([...items, np]);
    setSelectedIds([np.id]);
    setTool('select');
    notify(`[${objMeta.label}] 발포세라믹 오브제 배치 완료!`);
  };

  const handleAddText = () => {
    const txt = textDraft.trim() || (craftKey === 'jesmonite' ? '마음의 소원을 이루시고' : 'BLOSSOM');
    const nt = {
      id: uid('tx'),
      kind: 'text',
      name: `글자 "${txt.slice(0, 8)}"`,
      text: txt,
      x: paperW / 2,
      y: paperH / 2,
      size: craftKey === 'jesmonite' ? 11 : 22,
      fontId,
      color: fillColor === '#FFFFFF' ? '#1E293B' : fillColor,
      stroke: craftKey === 'topper' ? '#1B1A19' : 'none',
      strokeWidth: craftKey === 'topper' ? 1.6 : 0,
      rotate: 0
    };
    commitItems([...items, nt]);
    setSelectedIds([nt.id]);
    setTextDraft('');
    setTool('select');
  };

  // 일러스트레이터: 정밀 법선 오프셋 패스 생성 (+/- mm)
  const handleRunOffsetPath = (deltaMm = offsetValMm) => {
    if (!commercial.requireFeature('vector_pathfinder', '정밀 오프셋 패스')) return;
    if (!primarySel) return notify('오프셋을 적용할 도형이나 글자를 먼저 선택하세요.');

    const itemToPolys = (it) => {
      if (it.kind === 'path' && it.nodes?.length >= 3) {
        const sampled = sampleBezierNodesToPolygon(
          it.nodes.map((n) => ({
            x: n.x, y: n.y,
            inX: n.cpIn?.x ?? n.x, inY: n.cpIn?.y ?? n.y,
            outX: n.cpOut?.x ?? n.x, outY: n.cpOut?.y ?? n.y
          })),
          it.closed !== false,
          8
        );
        return sampled.length >= 3 ? [sampled] : [];
      }
      if (it.kind === 'compound' && it.subPaths?.length) {
        return it.subPaths.map((sp) => sp.nodes || []).filter((n) => n.length >= 3);
      }
      const b = getItemBounds(it);
      return [[
        { x: b.x, y: b.y }, { x: b.x + b.w, y: b.y },
        { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }
      ]];
    };

    const srcPolys = itemToPolys(primarySel);
    const outLoops = computePolygonOffset(srcPolys, deltaMm);
    const fallbackNodes = primarySel.kind === 'path' && primarySel.nodes?.length >= 3
      ? offsetPolygonNodes(primarySel.nodes, deltaMm, primarySel.closed !== false)
      : null;

    const resultNodes = outLoops[0] || fallbackNodes;
    if (!resultNodes || resultNodes.length < 3) {
      return notify('내부 오프셋 폭이 도형보다 커서 생성할 수 없습니다.');
    }

    const offItem = {
      id: uid('off'),
      kind: 'path',
      name: `${primarySel.name} 오프셋(${deltaMm > 0 ? '+' : ''}${deltaMm}mm)`,
      closed: true,
      nodes: resultNodes,
      fill: deltaMm > 0 && craftKey === 'topper' ? topperBaseColor : 'none',
      stroke: deltaMm > 0 ? '#DC2626' : '#0F766E',
      strokeWidth: 1.0,
      strokeDash: deltaMm < 0 ? 'dashed' : 'solid',
      rotate: 0
    };
    const idx = items.findIndex((it) => it.id === primarySel.id);
    const next = [...items];
    next.splice(Math.max(0, deltaMm > 0 ? idx : idx + 1), 0, offItem);
    commitItems(next);
    setSelectedIds([offItem.id]);
    notify(`${deltaMm > 0 ? `+${deltaMm}` : deltaMm}mm 정밀 오프셋 생성`);
  };

  // 일러스트레이터: 진짜 패스파인더 Boolean (합치기 / 앞면빼기 / 교차)
  const handlePathfinder = (mode) => {
    if (!commercial.requireFeature('vector_pathfinder', '패스파인더 Boolean 연산')) return;
    const picked = items.filter((it) => selectedIds.includes(it.id) && (it.kind === 'path' || it.kind === 'compound'));
    if (picked.length < 2) return notify('2개 이상의 벡터 도형을 선택하세요.');

    const toPolys = (it) => {
      if (it.kind === 'path' && it.nodes?.length >= 3) {
        const s = sampleBezierNodesToPolygon(
          it.nodes.map((n) => ({
            x: n.x, y: n.y,
            inX: n.cpIn?.x ?? n.x, inY: n.cpIn?.y ?? n.y,
            outX: n.cpOut?.x ?? n.x, outY: n.cpOut?.y ?? n.y
          })),
          true,
          8
        );
        return s.length >= 3 ? [s] : [];
      }
      if (it.kind === 'compound') return (it.subPaths || []).map((sp) => sp.nodes || []).filter((n) => n.length >= 3);
      return [];
    };

    const base = picked[0];
    let loops = [];
    if (mode === 'unite') {
      loops = computeBooleanPolygons(picked.flatMap(toPolys), [], 'union', 0);
    } else if (mode === 'subtract') {
      loops = computeBooleanPolygons(toPolys(picked[0]), picked.slice(1).flatMap(toPolys), 'subtract', 0);
    } else if (mode === 'intersect') {
      loops = computeBooleanPolygons(toPolys(picked[0]), picked.slice(1).flatMap(toPolys), 'intersect', 0);
    }

    if (!loops.length) return notify('겹치는 영역이 없어 연산 결과가 비어 있습니다.');

    const resultItem =
      loops.length === 1
        ? {
            id: uid('bool'),
            kind: 'path',
            name: mode === 'subtract' ? '빼기 도형' : mode === 'intersect' ? '교차 도형' : '용접 합친 도형',
            closed: true,
            nodes: loops[0],
            fill: base.fill || fillColor,
            stroke: base.stroke || strokeColor,
            strokeWidth: base.strokeWidth || strokeMm,
            strokeDash: base.strokeDash || 'solid',
            rotate: 0
          }
        : {
            id: uid('cmp'),
            kind: 'compound',
            name: mode === 'subtract' ? '구멍뚫기 복합패스' : '복합 합친 도형',
            fillRule: 'evenodd',
            subPaths: loops.map((lp) => ({ nodes: lp, closed: true })),
            fill: base.fill || fillColor,
            stroke: base.stroke || strokeColor,
            strokeWidth: base.strokeWidth || strokeMm,
            strokeDash: base.strokeDash || 'solid',
            rotate: 0
          };

    const selSet = new Set(picked.map((p) => p.id));
    commitItems([...items.filter((it) => !selSet.has(it.id)), resultItem]);
    setSelectedIds([resultItem.id]);
    notify(mode === 'subtract' ? '앞면 빼기 완료' : mode === 'intersect' ? '교차 추출 완료' : '단일 외곽선 합치기 완료');
  };

  // 일러스트레이터: 6방향 정렬 (단일=아트보드 기준 / 다중=선택 영역 기준!)
  const handleAlign = (dir) => {
    if (!selectedIds.length) return notify('정렬할 오브젝트를 선택해 주세요.');
    const targets = items.filter((it) => selectedIds.includes(it.id));
    let refMinX = 0, refMaxX = paperW, refMinY = 0, refMaxY = paperH;
    if (targets.length > 1) {
      refMinX = Infinity; refMaxX = -Infinity; refMinY = Infinity; refMaxY = -Infinity;
      targets.forEach((t) => {
        const b = getItemBounds(t);
        if (b.x < refMinX) refMinX = b.x;
        if (b.x + b.w > refMaxX) refMaxX = b.x + b.w;
        if (b.y < refMinY) refMinY = b.y;
        if (b.y + b.h > refMaxY) refMaxY = b.y + b.h;
      });
    }
    const selSet = new Set(selectedIds);
    const next = items.map((it) => {
      if (!selSet.has(it.id)) return it;
      const b = getItemBounds(it);
      let dx = 0, dy = 0;
      if (dir === 'left') dx = refMinX - b.x;
      else if (dir === 'centerH') dx = (refMinX + refMaxX) / 2 - (b.x + b.w / 2);
      else if (dir === 'right') dx = refMaxX - (b.x + b.w);
      else if (dir === 'top') dy = refMinY - b.y;
      else if (dir === 'centerV') dy = (refMinY + refMaxY) / 2 - (b.y + b.h / 2);
      else if (dir === 'bottom') dy = refMaxY - (b.y + b.h);
      return translateItem(it, dx, dy);
    });
    commitItems(next);
  };

  const handleFlipSelected = (axis) => {
    if (!selectedIds.length) return;
    const selSet = new Set(selectedIds);
    commitItems(items.map((it) => (selSet.has(it.id) ? scaleItemFromCenter(it, axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1) : it)));
  };

  const handleShiftOrder = (id, delta) => {
    const idx = items.findIndex((x) => x.id === id);
    const nIdx = idx + delta;
    if (idx < 0 || nIdx < 0 || nIdx >= items.length) return;
    const copy = [...items];
    const [m] = copy.splice(idx, 1);
    copy.splice(nIdx, 0, m);
    commitItems(copy);
  };

  // 사진 밑그림 & 배경 제거 스티커 업로드
  const handleUploadUnderlay = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => { setUnderlayImg(im); setPhotoMenuOpen(false); setTool('pen'); notify('밑그림 배치 완료 — 손떨림 보정 펜으로 따라 그리세요.'); };
      im.src = String(r.result || '');
    };
    r.readAsDataURL(file);
  };

  const handleUploadSticker = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const res = smartRemoveBackground(im, { tolerance: 36, feather: 2, maxSide: 480, tightenCrop: true });
        const ar = res.width / Math.max(1, res.height);
        const w = ar >= 1 ? 68 : Math.round(68 * ar);
        const h = ar >= 1 ? Math.round(68 / ar) : 68;
        const nk = { id: uid('stk'), kind: 'sticker', name: '누끼 사진', src: res.dataUrl, x: (paperW - w) / 2, y: (paperH - h) / 2, w, h, rotate: 0 };
        commitItems([...items, nk]);
        setSelectedIds([nk.id]);
        setPhotoMenuOpen(false);
        setTool('select');
        notify('배경 자동 제거 실사 아이템이 배치되었습니다 — 드래그로 자유 이동/크기 조절 가능!');
      };
      im.src = String(r.result || '');
    };
    r.readAsDataURL(file);
  };

  const handleUploadCustomMold = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const res = smartRemoveBackground(im, { tolerance: 36, feather: 2, maxSide: 520, tightenCrop: true });
        const cleanIm = new Image();
        cleanIm.onload = () => {
          setCustomMoldImg(cleanIm);
          setCustomMoldScale(100);
          setCustomMoldPos({ x: 0, y: 0 });
          setMoveMoldMode(false);
          notify('실생활 몰드(실사 틀) 배경 스마트 제거 완료! 이제 실사 파츠를 올려 자유롭게 배치하세요.');
        };
        cleanIm.src = res.dataUrl;
      };
      im.src = String(r.result || '');
    };
    r.readAsDataURL(file);
  };

  const handleGlassAutoTrace = (file) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        setUnderlayOp(0.28);
        extractGlassAutoVectorParts(im, {
          widthMm: paperW,
          heightMm: paperH,
          tolerance: 36,
          edgeThreshold: 130,
          partCount: 5
        }).then((res) => {
          const existingCount = items.filter((it) => it.partNumber).length;
          const addedPaths = res.shapes.map((sh, i) => ({
            id: uid('gp'),
            kind: 'path',
            name: `유리 파츠 #${existingCount + i + 1}`,
            partNumber: String(existingCount + i + 1),
            closed: true,
            nodes: [
              { x: sh.x, y: sh.y },
              { x: sh.x + sh.w, y: sh.y },
              { x: sh.x + sh.w, y: sh.y + sh.h },
              { x: sh.x, y: sh.y + sh.h }
            ],
            fill: sh.fillHex || fillColor,
            stroke: strokeColor,
            strokeWidth: glassLeadMm * 0.55,
            strokeDash: 'solid',
            rotate: 0
          }));
          const addedLeads = res.segments.map((sg) => ({
            id: uid('gln'),
            kind: 'stroke',
            name: '자동추출 납선',
            points: [{ x: sg.x1, y: sg.y1 }, { x: sg.x2, y: sg.y2 }],
            stroke: strokeColor,
            strokeWidth: glassLeadMm * 0.55,
            strokeDash: 'solid',
            rotate: 0
          }));
          commitItems([...items, ...addedPaths, ...addedLeads]);
          setGlassStep('parts');
          setShowPartNumbers(true);
          notify(`자동 누끼 라인따기 완료! 파츠 ${addedPaths.length}개 · 납선 ${addedLeads.length}개 생성됨`);
        });
      };
      im.src = String(r.result || '');
    };
    r.readAsDataURL(file);
  };

  // =====================================================================
  // 뷰포트 변환 계산 (CSS px <-> 실측 mm 정확 1:1 매핑!)
  // =====================================================================
  const viewportTransform = useMemo(() => {
    const ruler = viewMode === 'draw' ? 22 : 0;
    const pad = viewMode === 'draw' ? 26 : 16;
    const availW = Math.max(120, boxPx.w - ruler - pad * 2);
    const availH = Math.max(120, boxPx.h - ruler - pad * 2);
    const baseScale = Math.min(availW / paperW, availH / paperH);
    const scale = baseScale * zoom;
    const offX = ruler + (boxPx.w - ruler - paperW * scale) / 2 + pan.x;
    const offY = ruler + (boxPx.h - ruler - paperH * scale) / 2 + pan.y;
    return { ruler, scale, offX, offY };
  }, [boxPx, paperW, paperH, zoom, pan, viewMode]);

  const clientToMm = (e) => {
    const c = canvasRef.current;
    if (!c) return { x: paperW / 2, y: paperH / 2 };
    const rect = c.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    return {
      x: (px - viewportTransform.offX) / viewportTransform.scale,
      y: (py - viewportTransform.offY) / viewportTransform.scale
    };
  };

  // =====================================================================
  // 발포세라믹 입체 오브제 2D/프리뷰 고선명 벡터 드로잉 헬퍼
  // =====================================================================
  const drawFoamProp = useCallback((ctx, it) => {
    const cx = it.x + it.w / 2;
    const cy = it.y + it.h / 2;
    const rx = it.w / 2;
    const ry = it.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    if (it.rotate) ctx.rotate((it.rotate * Math.PI) / 180);
    // 소프트 접지 그림자
    ctx.fillStyle = 'rgba(20,14,10,0.24)';
    ctx.beginPath(); ctx.ellipse(0, ry * 0.72, rx * 0.85, ry * 0.25, 0, 0, Math.PI * 2); ctx.fill();

    if (it.propType === 'succulent') {
      // 20엽 에케베리아 다육이 로제트!
      for (let k = 19; k >= 0; k--) {
        const t = k / 19;
        const a = k * 2.39996;
        const dist = t * rx * 0.62;
        const lw = rx * (0.28 + t * 0.24);
        const lh = ry * (0.32 + t * 0.28);
        ctx.save();
        ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist * 0.82);
        ctx.rotate(a);
        ctx.fillStyle = t < 0.3 ? '#B2D8A3' : t < 0.68 ? '#87B57A' : '#65925A';
        ctx.strokeStyle = '#3F6339';
        ctx.lineWidth = 0.45;
        ctx.beginPath(); ctx.ellipse(0, 0, lh * 0.65, lw * 0.55, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (it.propType === 'moss_bush') {
      const cols = ['#4E8A26', '#67A834', '#D62478', '#E94391', '#C21A68', '#F26BAA'];
      for (let k = 0; k < 26; k++) {
        const a = k * 2.39996;
        const d = Math.sqrt(k / 26) * rx * 0.82;
        ctx.fillStyle = cols[k < 8 ? k % 2 : 2 + (k % 4)];
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d * 0.85, rx * (0.14 + (k % 3) * 0.05), 0, Math.PI * 2); ctx.fill();
      }
    } else if (it.propType === 'mini_bench') {
      ctx.fillStyle = '#F6F4EF'; ctx.strokeStyle = '#B8B1A6'; ctx.lineWidth = 0.6;
      [-0.72, -0.32, 0.14].forEach((yf) => {
        ctx.beginPath(); ctx.roundRect(-rx * 0.85, ry * yf, rx * 1.7, ry * 0.26, 1.2); ctx.fill(); ctx.stroke();
      });
      [-0.68, 0.52].forEach((xf) => {
        ctx.fillStyle = '#E8E3DA';
        ctx.fillRect(rx * xf, -ry * 0.78, rx * 0.16, ry * 1.56);
      });
    } else if (it.propType === 'candle') {
      const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
      g.addColorStop(0, 'rgba(232,246,252,0.82)'); g.addColorStop(1, 'rgba(176,210,228,0.48)');
      ctx.fillStyle = g; ctx.strokeStyle = '#7A96A8'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.roundRect(-rx * 0.76, -ry * 0.62, rx * 1.52, ry * 1.32, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F6EBD0';
      ctx.fillRect(-rx * 0.62, 0, rx * 1.24, ry * 0.6);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath(); ctx.ellipse(0, -ry * 0.24, rx * 0.14, ry * 0.28, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      // tillandsia
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = k % 3 === 0 ? '#9BB585' : '#6A8756';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(rx * 0.2, -ry * 0.5, 0, -ry * 0.98); ctx.quadraticCurveTo(-rx * 0.18, -ry * 0.5, 0, 0); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }, []);

  // =====================================================================
  // 메인 캔버스 렌더링 (2D 일러스트레이터 CAD + 5대 공방 실물 미리보기!)
  // =====================================================================
  const drawSingleItem = useCallback((ctx, it, styleMode) => {
    if (it.hidden) return;
    const isGlass = styleMode === 'glass' || (styleMode === 'draw' && craftKey === 'glass');
    const isTopper = styleMode === 'topper';
    const leadMeta = GLASS_LEADS.find((l) => l.id === glassLeadId) || GLASS_LEADS[0];

    ctx.save();
    if (it.kind === 'foam_prop') {
      drawFoamProp(ctx, it);
      ctx.restore();
      return;
    }
    if (it.kind === 'sticker' && imgCacheRef.current[it.src]) {
      const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
      ctx.translate(cx, cy);
      if (it.rotate) ctx.rotate((it.rotate * Math.PI) / 180);
      ctx.drawImage(imgCacheRef.current[it.src], -it.w / 2, -it.h / 2, it.w, it.h);
      ctx.restore();
      return;
    }

    const applyDash = (dashType) => {
      if (dashType === 'dashed') ctx.setLineDash([4.5, 2.8]);
      else if (dashType === 'dotted') ctx.setLineDash([1.2, 2.2]);
      else ctx.setLineDash([]);
    };

    const paintFillAndStroke = (path2d, fillRule = 'nonzero', closed = true) => {
      if (closed && (it.gradient || (it.fill && it.fill !== 'none'))) {
        ctx.save();
        ctx.fillStyle = it.gradient ? (applyCanvasGradientFill(ctx, getItemBounds(it), it.gradient) || it.fill || '#38BDF8') : it.fill;
        ctx.globalAlpha = isGlass ? (glassFilmStyle === 'clear' ? 0.54 : 0.80) : 0.96;
        ctx.fill(path2d, fillRule);
        // 글라스아트 유리/보태니컬 질감
        if (isGlass) {
          ctx.clip(path2d, fillRule);
          const b = getItemBounds(it);
          if (glassFilmStyle === 'botanical') {
            ctx.strokeStyle = 'rgba(30,72,44,0.42)';
            ctx.lineWidth = 0.55;
            for (let k = 0; k < 10; k++) {
              const lx = b.x + hash2(k, 1, 7) * b.w;
              const ly = b.y + hash2(k, 2, 7) * b.h;
              ctx.beginPath(); ctx.ellipse(lx, ly, 3.2, 1.4, k * 0.8, 0, Math.PI * 2); ctx.stroke();
            }
          } else {
            ctx.strokeStyle = 'rgba(255,255,255,0.34)';
            ctx.lineWidth = 0.9;
            for (let w = 0; w < 6; w++) {
              const wy = b.y + (w / 6) * b.h;
              ctx.beginPath(); ctx.moveTo(b.x, wy); ctx.bezierCurveTo(b.x + b.w * 0.35, wy - 4, b.x + b.w * 0.65, wy + 4, b.x + b.w, wy); ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
      // 선 스트로크 (글라스아트일 땐 실제 3단 메탈 베벨 납선!)
      if (it.stroke && it.stroke !== 'none' && (it.strokeWidth || 0) > 0) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        applyDash(it.strokeDash);
        if (isGlass) {
          const wLead = Math.max(1.2, glassLeadMm * 0.62);
          ctx.strokeStyle = leadMeta.lo; ctx.lineWidth = wLead + 0.55; ctx.stroke(path2d);
          ctx.strokeStyle = leadMeta.hex; ctx.lineWidth = wLead * 0.68; ctx.stroke(path2d);
          ctx.strokeStyle = leadMeta.hi; ctx.lineWidth = Math.max(0.26, wLead * 0.22); ctx.stroke(path2d);
        } else if (!isTopper || !it.fill || it.fill === 'none') {
          ctx.strokeStyle = it.stroke;
          ctx.lineWidth = it.strokeWidth;
          ctx.stroke(path2d);
        }
        ctx.setLineDash([]);
      }
    };

    if (it.kind === 'path' && it.nodes?.length) {
      const b = getItemBounds(it);
      if (it.rotate) {
        ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
        ctx.rotate((it.rotate * Math.PI) / 180);
        ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
      }
      const d = nodesToSvgD(it.nodes, it.closed !== false);
      paintFillAndStroke(new Path2D(d), 'nonzero', it.closed !== false);
    } else if (it.kind === 'compound' && it.subPaths?.length) {
      const fullD = it.subPaths.map((sp) => nodesToSvgD(sp.nodes, sp.closed !== false)).join(' ');
      paintFillAndStroke(new Path2D(fullD), it.fillRule || 'evenodd', true);
    } else if (it.kind === 'stroke' && it.points?.length) {
      const p = new Path2D();
      p.moveTo(it.points[0].x, it.points[0].y);
      if (it.points.length === 1) {
        p.lineTo(it.points[0].x + 0.15, it.points[0].y + 0.15);
      } else {
        for (let i = 1; i < it.points.length - 1; i++) {
          const mx = (it.points[i].x + it.points[i + 1].x) * 0.5;
          const my = (it.points[i].y + it.points[i + 1].y) * 0.5;
          p.quadraticCurveTo(it.points[i].x, it.points[i].y, mx, my);
        }
        const last = it.points[it.points.length - 1];
        p.lineTo(last.x, last.y);
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      applyDash(it.strokeDash);
      if (isGlass) {
        const wLead = Math.max(1.2, glassLeadMm * 0.62);
        ctx.strokeStyle = leadMeta.lo; ctx.lineWidth = wLead + 0.55; ctx.stroke(p);
        ctx.strokeStyle = leadMeta.hex; ctx.lineWidth = wLead * 0.68; ctx.stroke(p);
        ctx.strokeStyle = leadMeta.hi; ctx.lineWidth = Math.max(0.25, wLead * 0.22); ctx.stroke(p);
      } else {
        ctx.strokeStyle = it.stroke || '#1E293B';
        ctx.lineWidth = it.strokeWidth || 1.6;
        ctx.stroke(p);
      }
      ctx.setLineDash([]);
    } else if (it.kind === 'text') {
      const fCss = (FONT_OPTIONS.find((f) => f.id === it.fontId) || FONT_OPTIONS[0]).css;
      ctx.translate(it.x, it.y);
      if (it.rotate) ctx.rotate((it.rotate * Math.PI) / 180);
      ctx.font = `900 ${it.size || 20}px ${fCss}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isTopper || (it.stroke && it.stroke !== 'none' && it.strokeWidth > 0)) {
        ctx.lineJoin = 'round';
        ctx.strokeStyle = isTopper ? topperBaseColor : it.stroke;
        ctx.lineWidth = isTopper ? topperOffsetMm * 1.4 : it.strokeWidth;
        ctx.strokeText(it.text || '', 0, 0);
      }
      ctx.fillStyle = it.color || '#1E293B';
      ctx.fillText(it.text || '', 0, 0);
    }
    ctx.restore();
  }, [craftKey, glassLeadId, glassLeadMm, glassFilmStyle, topperBaseColor, topperOffsetMm, drawFoamProp]);

  const renderCanvas = useCallback((targetCanvas, exportOpts = null) => {
    if (!targetCanvas) return;
    const isExport = Boolean(exportOpts);
    const W = isExport ? exportOpts.w : boxPx.w;
    const H = isExport ? exportOpts.h : boxPx.h;
    const dpr = isExport ? 1 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const effScale = isExport ? Math.min((W - 40) / paperW, (H - 40) / paperH) : viewportTransform.scale;
    const effOffX = isExport ? (W - paperW * effScale) / 2 : viewportTransform.offX;
    const effOffY = isExport ? (H - paperH * effScale) / 2 : viewportTransform.offY;

    if (viewMode === 'draw' || isExport) {
      const isXray = !isExport && cutCheckMode;
      ctx.fillStyle = isExport ? '#FFFFFF' : (isXray ? '#0B111E' : (isDark ? '#121517' : '#ECEAE4'));
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      if (!isExport) {
        ctx.shadowColor = isDark || isXray ? 'rgba(0,0,0,0.5)' : 'rgba(24,24,27,0.12)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 6;
      }
      ctx.fillStyle = isXray ? '#111827' : '#FFFFFF';
      ctx.fillRect(effOffX, effOffY, paperW * effScale, paperH * effScale);
      ctx.restore();

      ctx.save();
      ctx.translate(effOffX, effOffY);
      ctx.scale(effScale, effScale);

      // 10mm 모눈 격자
      if (showGrid && !isExport) {
        ctx.strokeStyle = 'rgba(28,33,32,0.06)';
        ctx.lineWidth = 0.3 / Math.max(0.5, zoom);
        for (let gx = 10; gx < paperW; gx += 10) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, paperH); ctx.stroke();
        }
        for (let gy = 10; gy < paperH; gy += 10) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(paperW, gy); ctx.stroke();
        }
      }

      // 대칭 기준선
      if (mirrorMode !== 'none' && !isExport) {
        ctx.save();
        ctx.strokeStyle = rgbaHex(craftMeta.accent, 0.45);
        ctx.lineWidth = 0.6;
        ctx.setLineDash([3, 2.5]);
        if (mirrorMode === 'v') {
          ctx.beginPath(); ctx.moveTo(paperW / 2, 0); ctx.lineTo(paperW / 2, paperH); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.moveTo(0, paperH / 2); ctx.lineTo(paperW, paperH / 2); ctx.stroke();
        }
        ctx.restore();
      }

      if (craftKey === 'foaming' && customMoldImg) {
        ctx.save();
        const ar = (customMoldImg.width || 1) / Math.max(1, customMoldImg.height || 1);
        const mw = paperW * 0.72 * (customMoldScale / 100);
        const mh = paperH * 0.64 * (customMoldScale / 100);
        let uw = mw, uh = mw / ar;
        if (uh > mh) { uh = mh; uw = mh * ar; }
        ctx.shadowColor = 'rgba(24,18,14,0.18)';
        ctx.shadowBlur = 8;
        ctx.drawImage(customMoldImg, (paperW - uw) / 2 + customMoldPos.x, (paperH - uh) / 2 + customMoldPos.y, uw, uh);
        ctx.restore();
      }

      // 밑그림 트레이싱 이미지
      if (underlayImg && typeof HTMLImageElement !== 'undefined' && underlayImg instanceof HTMLImageElement && underlayImg.complete && underlayImg.naturalWidth > 0 && !isExport) {
        ctx.save();
        ctx.globalAlpha = underlayOp;
        const ar = (underlayImg.width || 1) / Math.max(1, underlayImg.height || 1);
        const mw = paperW * 0.78, mh = paperH * 0.78;
        let uw = mw, uh = mw / ar;
        if (uh > mh) { uh = mh; uw = mh * ar; }
        ctx.drawImage(underlayImg, (paperW - uw) / 2, (paperH - uh) / 2, uw, uh);
        ctx.restore();
      }

      // 선택형 판 틀 가이드 (X-Ray 커팅확인 시 외곽 커팅선 #FF3B5C 실선 강조!)
      if (plateGuide) {
        const pgPath = new Path2D(plateGuide.d);
        ctx.save();
        ctx.strokeStyle = (!isExport && cutCheckMode) ? '#FF3B5C' : craftMeta.accent;
        ctx.lineWidth = (!isExport && cutCheckMode) ? 1.25 : 0.7;
        if (isExport || !cutCheckMode) ctx.setLineDash([3.5, 2.2]);
        ctx.stroke(pgPath);
        ctx.setLineDash([]);
        // 제스모나이트 선택 시 안전 내벽 가이드 점선 표시!
        if (craftKey === 'jesmonite') {
          ctx.save();
          const scX = Math.max(0.5, (plateGuide.w - jesmoWallMm * 2) / plateGuide.w);
          const scY = Math.max(0.5, (plateGuide.h - jesmoWallMm * 2) / plateGuide.h);
          ctx.translate(plateGuide.cx, plateGuide.cy);
          ctx.scale(scX, scY);
          ctx.translate(-plateGuide.cx, -plateGuide.cy);
          ctx.strokeStyle = 'rgba(90,110,92,0.55)';
          ctx.lineWidth = 0.55;
          ctx.setLineDash([2, 2]);
          ctx.stroke(pgPath);
          ctx.restore();
        }
        ctx.restore();
      }

      // 토퍼 모드: 실시간 자동 통합 외곽 받침 (Weld Offset!) + 케이크 호수 기준폭 가이드
      if (craftKey === 'topper') {
        if (topperWeldOn && items.length > 0) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          items.forEach((it) => {
            if (it.hidden) return;
            if (it.kind === 'path' && it.nodes?.length) {
              const isClosedPath = it.closed !== false;
              const p = new Path2D(nodesToSvgD(it.nodes, isClosedPath));
              ctx.strokeStyle = topperBaseColor;
              ctx.lineWidth = topperOffsetMm * 2;
              ctx.stroke(p);
              if (isClosedPath) {
                ctx.fillStyle = topperBaseColor;
                ctx.fill(p);
              }
            } else if (it.kind === 'stroke' && it.points?.length > 1) {
              ctx.beginPath();
              ctx.moveTo(it.points[0].x, it.points[0].y);
              for (let k = 1; k < it.points.length; k++) ctx.lineTo(it.points[k].x, it.points[k].y);
              ctx.strokeStyle = topperBaseColor;
              ctx.lineWidth = (it.strokeWidth || 1.6) + topperOffsetMm * 2;
              ctx.stroke();
            } else if (it.kind === 'text') {
              const fCss = (FONT_OPTIONS.find((f) => f.id === it.fontId) || FONT_OPTIONS[0]).css;
              ctx.font = `900 ${it.size || 20}px ${fCss}`;
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.strokeStyle = topperBaseColor;
              ctx.lineWidth = topperOffsetMm * 2.1;
              ctx.strokeText(it.text || '', it.x, it.y);
            }
          });
          ctx.restore();
        }
        // 케이크 호수 기준폭 가이드 라인 (10/15/18cm)
        if (!isExport) {
          const cakeMm = topperCakeCm * 10;
          const x1 = (paperW - cakeMm) / 2;
          const yBase = paperH - 22;
          ctx.save();
          ctx.strokeStyle = 'rgba(196,123,106,0.55)';
          ctx.lineWidth = 0.6;
          ctx.setLineDash([3, 2]);
          ctx.beginPath(); ctx.moveTo(x1, yBase); ctx.lineTo(x1 + cakeMm, yBase); ctx.stroke();
          ctx.fillStyle = '#C47B6A';
          ctx.font = '700 4.8px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`케이크 기준폭 ${topperCakeCm}cm (${cakeMm}mm)`, paperW / 2, yBase + 6.5);
          // 무게중심(CoG) + 아크릴 지지 막대 위치
          if (topperStickMode !== 'none' && items.length > 0) {
            ctx.strokeStyle = 'rgba(16,185,129,0.55)';
            ctx.beginPath(); ctx.moveTo(craftAnalytics.cogX, 14); ctx.lineTo(craftAnalytics.cogX, yBase); ctx.stroke();
          }
          ctx.restore();
        }
      }

      items.forEach((it) => {
        if (!isExport && cutCheckMode) {
          drawSingleItem(ctx, { ...it, fill: 'none', stroke: '#38BDF8', strokeWidth: Math.max(0.85, (it.strokeWidth || 1.2) * 0.65), color: '#38BDF8' }, 'draw');
        } else if (craftKey === 'shrinkles' && shrinkTraceMode && it.kind === 'path') {
          drawSingleItem(ctx, { ...it, fill: 'none', stroke: '#111827', strokeWidth: Math.max(1.2, it.strokeWidth || 1.2) }, 'draw');
        } else {
          drawSingleItem(ctx, it, 'draw');
        }
        if (craftKey === 'glass' && showPartNumbers && !it.hidden && it.partNumber) {
          const b = getItemBounds(it);
          const pcx = b.x + b.w / 2;
          const pcy = b.y + b.h / 2;
          ctx.save();
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeStyle = '#0F766E';
          ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.arc(pcx, pcy, 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#0F766E';
          ctx.font = '800 4.6px ui-monospace, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(it.partNumber), pcx, pcy + 0.25);
          ctx.restore();
        }
      });

      // 타공 위치 표시 (도형 내부 안전 좌표 + 드래그 이동 가능!)
      if (activeHolePos) {
        const hr = craftKey === 'shrinkles' ? shrinkPunchMm / 2 : 2.0;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = craftKey === 'shrinkles' ? '#DC2626' : craftMeta.accent;
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(activeHolePos.x, activeHolePos.y, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 정밀 십자선
        ctx.beginPath();
        ctx.moveTo(activeHolePos.x - hr - 1.5, activeHolePos.y); ctx.lineTo(activeHolePos.x + hr + 1.5, activeHolePos.y);
        ctx.moveTo(activeHolePos.x, activeHolePos.y - hr - 1.5); ctx.lineTo(activeHolePos.x, activeHolePos.y + hr + 1.5);
        ctx.stroke();
        ctx.restore();
      }

      // 드래그 셰이프 빌더 실시간 레이저 궤적
      if (sbTrail && sbTrail.length > 1) {
        ctx.save();
        ctx.strokeStyle = shapeBuilderMode === 'erase' ? '#F43F5E' : '#F59E0B';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 2]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sbTrail[0].x, sbTrail[0].y);
        for (let i = 1; i < sbTrail.length; i++) ctx.lineTo(sbTrail[i].x, sbTrail[i].y);
        ctx.stroke();
        ctx.restore();
      }

      // 실시간 손떨림 보정 프리핸드 드래프트
      if (liveStroke && liveStroke.points.length > 1) {
        ctx.save();
        ctx.strokeStyle = liveStroke.color;
        ctx.lineWidth = liveStroke.width;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(liveStroke.points[0].x, liveStroke.points[0].y);
        for (let i = 1; i < liveStroke.points.length; i++) ctx.lineTo(liveStroke.points[i].x, liveStroke.points[i].y);
        ctx.stroke();
        ctx.restore();
      }

      // 베지어 펜 실시간 드래프트
      if (bezierDraft && bezierDraft.nodes.length > 0) {
        ctx.save();
        const d = nodesToSvgD(bezierDraft.nodes, false);
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 0.85;
        ctx.stroke(new Path2D(d));
        bezierDraft.nodes.forEach((n, idx) => {
          if (n.cpIn) {
            ctx.strokeStyle = 'rgba(14,165,233,0.6)'; ctx.lineWidth = 0.45;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.cpIn.x, n.cpIn.y); ctx.stroke();
            ctx.fillStyle = '#0EA5E9'; ctx.beginPath(); ctx.arc(n.cpIn.x, n.cpIn.y, 1.3, 0, Math.PI * 2); ctx.fill();
          }
          if (n.cpOut) {
            ctx.strokeStyle = 'rgba(14,165,233,0.6)'; ctx.lineWidth = 0.45;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.cpOut.x, n.cpOut.y); ctx.stroke();
            ctx.fillStyle = '#0EA5E9'; ctx.beginPath(); ctx.arc(n.cpOut.x, n.cpOut.y, 1.3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = idx === 0 ? '#10B981' : '#FFFFFF';
          ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 0.7;
          ctx.fillRect(n.x - 1.7, n.y - 1.7, 3.4, 3.4);
          ctx.strokeRect(n.x - 1.7, n.y - 1.7, 3.4, 3.4);
        });
        ctx.restore();
      }

      // 선택 바운딩 박스 (8방향 리사이즈 핸들 + 회전 핸들 OR 앵커 점/핸들 편집!)
      if (!isExport && selectedIds.length > 0) {
        selectedIds.forEach((sid) => {
          const it = items.find((x) => x.id === sid);
          if (!it || it.hidden) return;
          if (tool === 'node' && it.kind === 'path' && it.nodes?.length) {
            // 일러스트레이터 직접 선택 (A): 앵커 점 + Cubic Bezier 핸들
            ctx.save();
            ctx.strokeStyle = '#0EA5E9';
            ctx.lineWidth = 0.45;
            ctx.stroke(new Path2D(nodesToSvgD(it.nodes, it.closed !== false)));
            it.nodes.forEach((n) => {
              if (n.cpIn) {
                ctx.strokeStyle = 'rgba(245,158,11,0.75)'; ctx.lineWidth = 0.4;
                ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.cpIn.x, n.cpIn.y); ctx.stroke();
                ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(n.cpIn.x, n.cpIn.y, 1.5, 0, Math.PI * 2); ctx.fill();
              }
              if (n.cpOut) {
                ctx.strokeStyle = 'rgba(245,158,11,0.75)'; ctx.lineWidth = 0.4;
                ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.cpOut.x, n.cpOut.y); ctx.stroke();
                ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(n.cpOut.x, n.cpOut.y, 1.5, 0, Math.PI * 2); ctx.fill();
              }
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#0EA5E9'; ctx.lineWidth = 0.7;
              ctx.fillRect(n.x - 1.8, n.y - 1.8, 3.6, 3.6);
              ctx.strokeRect(n.x - 1.8, n.y - 1.8, 3.6, 3.6);
            });
            ctx.restore();
          } else {
            const b = getItemBounds(it);
            ctx.save();
            ctx.strokeStyle = craftMeta.accent;
            ctx.lineWidth = 0.6 / Math.max(0.5, zoom);
            ctx.setLineDash([2.4, 1.8]);
            ctx.strokeRect(b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3);
            ctx.setLineDash([]);
            if (selectedIds.length === 1) {
              const hs = 2.6 / Math.max(0.6, zoom);
              // 4코너 리사이즈 핸들
              [[b.x - 1.5, b.y - 1.5], [b.x + b.w + 1.5, b.y - 1.5], [b.x - 1.5, b.y + b.h + 1.5], [b.x + b.w + 1.5, b.y + b.h + 1.5]].forEach(([hx, hy]) => {
                ctx.fillStyle = '#FFFFFF';
                ctx.strokeStyle = craftMeta.accent;
                ctx.lineWidth = 0.65 / Math.max(0.6, zoom);
                ctx.fillRect(hx - hs, hy - hs, hs * 2, hs * 2);
                ctx.strokeRect(hx - hs, hy - hs, hs * 2, hs * 2);
              });
              // 상단 회전 핸들
              const rcx = b.x + b.w / 2;
              const rcy = b.y - 10 / Math.max(0.6, zoom);
              ctx.beginPath(); ctx.moveTo(rcx, b.y - 1.5); ctx.lineTo(rcx, rcy); ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath(); ctx.arc(rcx, rcy, hs * 1.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
          }
        });
      }

      // 드래그 다중선택 마퀴 박스
      if (marqueeBox) {
        ctx.save();
        ctx.fillStyle = rgbaHex(craftMeta.accent, 0.12);
        ctx.strokeStyle = craftMeta.accent;
        ctx.lineWidth = 0.6;
        ctx.fillRect(marqueeBox.x, marqueeBox.y, marqueeBox.w, marqueeBox.h);
        ctx.strokeRect(marqueeBox.x, marqueeBox.y, marqueeBox.w, marqueeBox.h);
        ctx.restore();
      }
      ctx.restore();

      // 상단/좌측 실측 mm 눈금자 (Ruler)
      if (!isExport) {
        const rs = viewportTransform.ruler;
        ctx.fillStyle = isDark ? '#171A1C' : '#F4F2ED';
        ctx.fillRect(0, 0, W, rs);
        ctx.fillRect(0, 0, rs, H);
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : '#DCD7CD';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, rs); ctx.lineTo(W, rs);
        ctx.moveTo(rs, 0); ctx.lineTo(rs, H);
        ctx.stroke();

        ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
        ctx.font = '700 8.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        const step = paperW > 240 ? 20 : 10;
        for (let x = 0; x <= paperW; x += step) {
          const px = effOffX + x * effScale;
          if (px < rs || px > W) continue;
          const maj = x % (step * 2) === 0;
          ctx.beginPath(); ctx.moveTo(px, rs); ctx.lineTo(px, rs - (maj ? 8 : 4)); ctx.stroke();
          if (maj) ctx.fillText(String(x), px, 10);
        }
        for (let y = 0; y <= paperH; y += step) {
          const py = effOffY + y * effScale;
          if (py < rs || py > H) continue;
          const maj = y % (step * 2) === 0;
          ctx.beginPath(); ctx.moveTo(rs, py); ctx.lineTo(rs - (maj ? 8 : 4), py); ctx.stroke();
          if (maj) {
            ctx.save(); ctx.translate(9, py); ctx.rotate(-Math.PI / 2); ctx.fillText(String(y), 0, 0); ctx.restore();
          }
        }
        ctx.fillStyle = craftMeta.accent;
        ctx.fillRect(0, 0, rs, rs);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 8px ui-monospace, monospace';
        ctx.fillText('mm', rs / 2, 13.5);
      }
    } else {
      // =====================================================================
      // [모드 2] 5대 공방별 실제 제품 룩북 실물 미리보기! (공방별 완전 차별화!)
      // =====================================================================
      const cx = W / 2;
      const cy = H / 2;
      const artBoxScale = Math.min((W * 0.62) / paperW, (H * 0.62) / paperH);

      if (craftKey === 'glass') {
        if (glassMockup === 'tissue_box') {
          // IMG_2138 스타일: 투명 아크릴 큐브 티슈케이스 + 상단 티슈 + 전면 골드 납선 아트워크!
          const bg = ctx.createLinearGradient(0, 0, W, H);
          bg.addColorStop(0, '#F6F4F0'); bg.addColorStop(1, '#E6DFD5');
          ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
          const tblY = H * 0.78;
          ctx.fillStyle = '#D9BE99'; ctx.fillRect(0, tblY, W, H - tblY);

          const bw = Math.min(280, W * 0.52);
          const bh = bw * 0.94;
          const bx = cx - bw / 2;
          const by = tblY - bh + 6;
          // 상단 티슈 웨이브
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(cx - 48, by + 6);
          ctx.bezierCurveTo(cx - 56, by - 58, cx + 12, by - 76, cx + 68, by - 36);
          ctx.bezierCurveTo(cx + 42, by - 6, cx + 38, by + 4, cx + 30, by + 6);
          ctx.closePath(); ctx.fill();
          // 투명 아크릴 박스 입체면
          ctx.fillStyle = 'rgba(248,252,255,0.58)';
          ctx.strokeStyle = 'rgba(148,163,184,0.65)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill(); ctx.stroke();
          // 전면 아트워크
          const sc = Math.min((bw - 24) / paperW, (bh - 24) / paperH);
          ctx.save();
          ctx.translate(bx + (bw - paperW * sc) / 2, by + (bh - paperH * sc) / 2);
          ctx.scale(sc, sc);
          items.forEach((it) => drawSingleItem(ctx, it, 'glass'));
          ctx.restore();
          // 아크릴 유광 사선 반사
          const sheen = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
          sheen.addColorStop(0, 'rgba(255,255,255,0.42)'); sheen.addColorStop(0.35, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,0.16)');
          ctx.fillStyle = sheen;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill();
        } else {
          // 창가 자연광 원목 테이블 Caustics 투광!
          const sky = ctx.createLinearGradient(0, 0, W, H * 0.72);
          sky.addColorStop(0, '#EAF3F9'); sky.addColorStop(0.6, '#FAF9F6'); sky.addColorStop(1, '#FDF3E1');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
          const tblY = H * 0.74;
          const wood = ctx.createLinearGradient(0, tblY, 0, H);
          wood.addColorStop(0, '#E8D5B7'); wood.addColorStop(1, '#BA9566');
          ctx.fillStyle = wood; ctx.fillRect(0, tblY, W, H - tblY);

          const rad = ((lightAngleDeg - 90) * Math.PI) / 180;
          ctx.save();
          ctx.beginPath(); ctx.rect(0, tblY, W, H - tblY); ctx.clip();
          ctx.filter = 'blur(10px)'; ctx.globalAlpha = 0.56;
          ctx.translate(cx + Math.cos(rad) * 80, tblY + 14);
          ctx.transform(1.0, 0, Math.cos(rad) * 0.45, 0.28, -(paperW * artBoxScale) / 2, 0);
          ctx.scale(artBoxScale, artBoxScale);
          items.forEach((it) => drawSingleItem(ctx, it, 'glass'));
          ctx.restore();

          ctx.save();
          ctx.translate(cx - (paperW * artBoxScale) / 2, cy - (paperH * artBoxScale) / 2 - 18);
          ctx.scale(artBoxScale, artBoxScale);
          if (plateGuide) {
            const p = new Path2D(plateGuide.d);
            ctx.fillStyle = 'rgba(242,249,254,0.64)'; ctx.fill(p);
            const lm = GLASS_LEADS.find((l) => l.id === glassLeadId) || GLASS_LEADS[0];
            ctx.strokeStyle = lm.lo; ctx.lineWidth = glassLeadMm * 0.9; ctx.stroke(p);
            ctx.strokeStyle = lm.hex; ctx.lineWidth = glassLeadMm * 0.55; ctx.stroke(p);
          }
          items.forEach((it) => drawSingleItem(ctx, it, 'glass'));
          ctx.restore();
        }
      } else if (craftKey === 'topper') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#FBF9F6'); bg.addColorStop(1, '#EFEAE2');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // 생크림 케이크
        const cakeRx = Math.min(W * 0.34, (topperCakeCm * 10 * artBoxScale) / 2);
        ctx.fillStyle = '#FDF6E9'; ctx.strokeStyle = '#E5DCCB'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, H - 36, cakeRx, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // 투명 아크릴 막대
        if (topperStickMode !== 'none') {
          const xs = topperStickMode === 'double' ? [cx - 48, cx + 48] : [cx];
          xs.forEach((sx) => {
            ctx.fillStyle = 'rgba(224,242,254,0.75)'; ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1.4;
            ctx.fillRect(sx - 4, cy + 40, 8, H - cy - 72); ctx.strokeRect(sx - 4, cy + 40, 8, H - cy - 72);
          });
        }
        ctx.save();
        ctx.translate(cx - (paperW * artBoxScale) / 2, cy - (paperH * artBoxScale) / 2 - 26);
        ctx.scale(artBoxScale, artBoxScale);
        if (topperWeldOn) {
          ctx.shadowColor = 'rgba(20,16,12,0.28)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
          items.forEach((it) => {
            if (it.hidden) return;
            if (it.kind === 'path' && it.nodes?.length) {
              const isClosedPath = it.closed !== false;
              const p = new Path2D(nodesToSvgD(it.nodes, isClosedPath));
              ctx.strokeStyle = topperBaseColor; ctx.lineWidth = topperOffsetMm * 2.1; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(p);
              if (isClosedPath) { ctx.fillStyle = topperBaseColor; ctx.fill(p); }
            }
          });
          ctx.shadowColor = 'transparent';
        }
        items.forEach((it) => drawSingleItem(ctx, it, 'topper'));
        ctx.restore();
      } else if (craftKey === 'shrinkles') {
        const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, W * 0.65);
        bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, '#EDE7EC');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // 실버 키링 D링
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cx, cy - 118, 22, 0, Math.PI * 2); ctx.stroke();
        const shrinkSc = artBoxScale * 0.62;
        ctx.save();
        ctx.translate(cx - (paperW * shrinkSc) / 2, cy - (paperH * shrinkSc) / 2 + 12);
        ctx.scale(shrinkSc, shrinkSc);
        ctx.shadowColor = 'rgba(30,20,28,0.24)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 9;
        if (plateGuide) {
          const p = new Path2D(plateGuide.d);
          ctx.fillStyle = '#FAF8F5'; ctx.fill(p);
        }
        ctx.shadowColor = 'transparent';
        items.forEach((it) => drawSingleItem(ctx, it, 'draw'));
        if (shrinkUvResin) {
          const sh = ctx.createLinearGradient(0, 0, paperW, paperH);
          sh.addColorStop(0, 'rgba(255,255,255,0.48)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0.14)');
          ctx.fillStyle = sh; ctx.fillRect(0, 0, paperW, paperH);
        }
        ctx.restore();
      } else if (craftKey === 'jesmonite') {
        // IMG_2130 & IMG_2137 스타일: 무광 파스텔 스톤 트레이 + 테라조/골드베인!
        const bg = ctx.createRadialGradient(cx, cy, 30, cx, cy, W * 0.7);
        bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, '#EAECE8');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(cx - (paperW * artBoxScale) / 2, cy - (paperH * artBoxScale) / 2);
        ctx.scale(artBoxScale, artBoxScale);
        if (plateGuide) {
          const p = new Path2D(plateGuide.d);
          ctx.shadowColor = 'rgba(30,36,30,0.22)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
          ctx.fillStyle = fillColor; ctx.fill(p);
          ctx.shadowColor = 'transparent';
          ctx.save(); ctx.clip(p);
          if (jesmoTech === 'terrazzo') {
            const chips = ['#B91C1C', '#166534', '#D4AF37', '#FFFFFF', '#1E293B'];
            for (let i = 0; i < 85; i++) {
              ctx.fillStyle = chips[i % chips.length];
              ctx.beginPath(); ctx.arc(plateGuide.x + hash2(i, 1, 5) * plateGuide.w, plateGuide.y + hash2(i, 2, 5) * plateGuide.h, 1.2 + hash2(i, 3, 5) * 3.0, 0, Math.PI * 2); ctx.fill();
            }
          } else if (jesmoTech === 'gold_vein') {
            ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(plateGuide.x + 15, plateGuide.y + plateGuide.h * 0.25);
            ctx.bezierCurveTo(plateGuide.cx, plateGuide.y + plateGuide.h * 0.45, plateGuide.cx - 24, plateGuide.y + plateGuide.h * 0.65, plateGuide.x + plateGuide.w - 18, plateGuide.y + plateGuide.h * 0.78);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = jesmoWallMm * 0.45; ctx.stroke(p);
        }
        items.forEach((it) => drawSingleItem(ctx, it, 'draw'));
        ctx.restore();
      } else {
        // 발포세라믹 IMG_2133 스타일: 입체 원통 코코아/현무암 화산석 화분 + 다육이/모스/벤치!
        const body = FOAM_BODIES.find((b) => b.id === foamBodyId) || FOAM_BODIES[0];
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#FBF9F6'); bg.addColorStop(1, '#EAE3DA');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // 화이트 퍼 러그 실루엣
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 92, 188, 72, 0, 0, Math.PI * 2); ctx.fill();
        if (customMoldImg) {
          const ar = (customMoldImg.width || 1) / Math.max(1, customMoldImg.height || 1);
          const mw = 280 * (customMoldScale / 100);
          const mh = 240 * (customMoldScale / 100);
          let uw = mw, uh = mw / ar;
          if (uh > mh) { uh = mh; uw = mh * ar; }
          ctx.save();
          ctx.shadowColor = 'rgba(20,16,12,0.24)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
          ctx.drawImage(customMoldImg, cx - uw / 2, cy - uh / 2 + 12, uw, uh);
          ctx.restore();
          const sc = Math.min(240 / paperW, 240 / paperH);
          ctx.save();
          ctx.translate(cx - (paperW * sc) / 2, cy - (paperH * sc) / 2 + 12);
          ctx.scale(sc, sc);
          items.forEach((it) => drawSingleItem(ctx, it, 'draw'));
          ctx.restore();
        } else {
        // 입체 원통 발포세라믹 화분
        const potRx = 112, potRy = 42, potH = 116, potTopY = cy + 4;
        const sideG = ctx.createLinearGradient(cx - potRx, potTopY, cx + potRx, potTopY);
        sideG.addColorStop(0, body.dark); sideG.addColorStop(0.35, body.base); sideG.addColorStop(0.7, body.mid); sideG.addColorStop(1, body.dark);
        ctx.fillStyle = sideG;
        ctx.beginPath();
        ctx.ellipse(cx, potTopY + potH, potRx * 0.94, potRy * 0.92, 0, 0, Math.PI);
        ctx.lineTo(cx - potRx, potTopY);
        ctx.ellipse(cx, potTopY, potRx, potRy, 0, Math.PI, 0, true);
        ctx.closePath(); ctx.fill();
        // 상면 림
        ctx.fillStyle = body.base;
        ctx.beginPath(); ctx.ellipse(cx, potTopY, potRx, potRy, 0, 0, Math.PI * 2); ctx.fill();
        // 다공성 화산석 기공 스캐터
        const pCnt = Math.round(foamPorePct * 4.5);
        for (let i = 0; i < pCnt; i++) {
          const px = cx + (hash2(i, 1, 13) * 2 - 1) * potRx * 0.92;
          const py = potTopY - potRy * 0.7 + hash2(i, 2, 13) * (potH + potRy * 1.4);
          const pr = 1.0 + hash2(i, 3, 13) * 3.0;
          ctx.fillStyle = i % 3 === 0 ? rgbaHex(body.rim, 0.35) : rgbaHex(body.pore, 0.72);
          ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.75, 0, 0, Math.PI * 2); ctx.fill();
        }
        // 화분 위 배치된 다육이/모스/벤치/오브제 합성!
        const sc = Math.min(220 / paperW, 220 / paperH);
        ctx.save();
        ctx.translate(cx - (paperW * sc) / 2, potTopY - 68 - (paperH * sc) / 2);
        ctx.scale(sc, sc);
        items.forEach((it) => drawSingleItem(ctx, it, 'draw'));
        ctx.restore();
        }
      }
    }

    ctx.restore();
  }, [
    boxPx, paperW, paperH, viewportTransform, viewMode, isDark, showGrid, zoom, mirrorMode,
    craftMeta.accent, underlayImg, underlayOp, plateGuide, craftKey, jesmoWallMm, topperWeldOn,
    topperBaseColor, topperOffsetMm, topperCakeCm, topperStickMode, craftAnalytics.cogX,
    items, drawSingleItem, activeHolePos, shrinkPunchMm, liveStroke, bezierDraft, selectedIds,
    tool, marqueeBox, glassMockup, lightAngleDeg, glassLeadId, glassLeadMm, shrinkUvResin,
    fillColor, jesmoTech, foamBodyId, foamPorePct, showPartNumbers, shrinkTraceMode, customMoldImg, customMoldScale, customMoldPos, cutCheckMode, sbTrail, shapeBuilderMode
  ]);

  useEffect(() => {
    renderCanvas(canvasRef.current, null);
  }, [renderCanvas, imgTick]);

  // =====================================================================
  // 캔버스 포인터 인터랙션 (선택·8핸들·회전·타공드래그·손떨림펜·베지어펜·점편집·채우기·스포이드·지우개·팬)
  // =====================================================================
  const hitTest = (mmPt) => {
    const ctx = canvasRef.current?.getContext('2d');
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.hidden || it.locked) continue;
      if (it.kind === 'path' && it.nodes?.length && ctx) {
        const p2d = new Path2D(nodesToSvgD(it.nodes, it.closed !== false));
        if (it.closed !== false && ctx.isPointInPath(p2d, mmPt.x, mmPt.y)) return it;
        const b = getItemBounds(it);
        if (mmPt.x >= b.x - 3 && mmPt.x <= b.x + b.w + 3 && mmPt.y >= b.y - 3 && mmPt.y <= b.y + b.h + 3) {
          if (it.nodes.some((n) => Math.hypot(n.x - mmPt.x, n.y - mmPt.y) < 6)) return it;
        }
      } else if (it.kind === 'compound' && it.subPaths?.length && ctx) {
        const fullD = it.subPaths.map((sp) => nodesToSvgD(sp.nodes, sp.closed !== false)).join(' ');
        if (ctx.isPointInPath(new Path2D(fullD), mmPt.x, mmPt.y, it.fillRule || 'evenodd')) return it;
      } else if (it.kind === 'stroke' && it.points?.length) {
        if (it.points.some((p) => Math.hypot(p.x - mmPt.x, p.y - mmPt.y) <= Math.max(4, (it.strokeWidth || 2) + 2.5))) return it;
      } else {
        const b = getItemBounds(it);
        if (mmPt.x >= b.x - 3 && mmPt.x <= b.x + b.w + 3 && mmPt.y >= b.y - 3 && mmPt.y <= b.y + b.h + 3) return it;
      }
    }
    return null;
  };

  const handlePointerDown = (e) => {
    if (viewMode !== 'draw') return;
    const mmPt = clientToMm(e);

    if (shapeBuilderMode) {
      setSbTrail([mmPt]);
      return;
    }
    if (tool === 'hand') {
      dragRef.current = { mode: 'pan', sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
      return;
    }

    if (tool === 'eyedropper') {
      const hit = hitTest(mmPt);
      if (hit) {
        const picked = hit.kind === 'text' ? hit.color : (hit.fill && hit.fill !== 'none' ? hit.fill : hit.stroke);
        if (picked) { setFillColor(picked); notify(`스포이드 색상 추출: ${picked}`); }
      }
      return;
    }

    if (tool === 'eraser') {
      const hit = hitTest(mmPt);
      if (hit) {
        commitItems(items.filter((x) => x.id !== hit.id));
        setSelectedIds((prev) => prev.filter((id) => id !== hit.id));
      }
      return;
    }

    if (tool === 'fill') {
      const hit = hitTest(mmPt);
      if (hit) {
        commitItems(items.map((x) => {
          if (x.id !== hit.id) return x;
          if (x.kind === 'text') return { ...x, color: fillColor };
          if (x.kind === 'stroke') return { ...x, stroke: fillColor };
          return { ...x, fill: fillColor };
        }));
        setSelectedIds([hit.id]);
      }
      return;
    }

    // 베지어 펜 툴 (P): 클릭=직선점, 드래그=부드러운 곡선 핸들, 첫 점 클릭=닫힌 도형!
    if (tool === 'bezier') {
      if (bezierDraft && bezierDraft.nodes.length >= 3) {
        const first = bezierDraft.nodes[0];
        if (Math.hypot(mmPt.x - first.x, mmPt.y - first.y) < 5.5) {
          const closedPath = {
            id: uid('bz'),
            kind: 'path',
            name: '베지어 도형',
            closed: true,
            nodes: bezierDraft.nodes,
            fill: fillColor,
            stroke: strokeColor,
            strokeWidth: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
            strokeDash,
            rotate: 0
          };
          commitItems([...items, closedPath]);
          setSelectedIds([closedPath.id]);
          setBezierDraft(null);
          notify('닫힌 베지어 도형 완성! (A 툴로 점/곡선 미세 편집 가능)');
          return;
        }
      }
      const newNode = { x: Number(mmPt.x.toFixed(1)), y: Number(mmPt.y.toFixed(1)) };
      setBezierDraft((prev) => ({
        nodes: prev ? [...prev.nodes, newNode] : [newNode],
        pulling: true
      }));
      return;
    }

    // 직접 선택 / 앵커 점 편집 (A)
    if (tool === 'node') {
      const target = primarySel?.kind === 'path' ? primarySel : hitTest(mmPt);
      if (target && target.kind === 'path') {
        setSelectedIds([target.id]);
        // 1) 제어 핸들 체크
        for (let i = 0; i < target.nodes.length; i++) {
          const n = target.nodes[i];
          if (n.cpIn && Math.hypot(n.cpIn.x - mmPt.x, n.cpIn.y - mmPt.y) < 4.5) {
            setHistory((h) => [items, ...h.slice(0, 34)]);
            dragRef.current = { mode: 'node_handle', itemId: target.id, nodeIdx: i, which: 'cpIn' };
            return;
          }
          if (n.cpOut && Math.hypot(n.cpOut.x - mmPt.x, n.cpOut.y - mmPt.y) < 4.5) {
            setHistory((h) => [items, ...h.slice(0, 34)]);
            dragRef.current = { mode: 'node_handle', itemId: target.id, nodeIdx: i, which: 'cpOut' };
            return;
          }
        }
        // 2) 앵커 점 체크 (Alt+클릭 = 점 삭제, 일반 드래그 = 점 이동)
        for (let i = 0; i < target.nodes.length; i++) {
          const n = target.nodes[i];
          if (Math.hypot(n.x - mmPt.x, n.y - mmPt.y) < 5.0) {
            if (e.altKey && target.nodes.length > 3) {
              commitItems(items.map((it) => (it.id === target.id ? { ...it, nodes: it.nodes.filter((_, ni) => ni !== i) } : it)));
              notify('앵커 점 삭제됨');
              return;
            }
            setHistory((h) => [items, ...h.slice(0, 34)]);
            dragRef.current = { mode: 'node_anchor', itemId: target.id, nodeIdx: i, sx: mmPt.x, sy: mmPt.y, orig: { ...n } };
            return;
          }
        }
        // 3) 변 위 클릭 -> 새 앵커 점 삽입!
        for (let i = 0; i < target.nodes.length; i++) {
          const a = target.nodes[i];
          const b = target.nodes[(i + 1) % target.nodes.length];
          const dx = b.x - a.x, dy = b.y - a.y;
          const lenSq = dx * dx + dy * dy || 1;
          const t = Math.max(0.1, Math.min(0.9, ((mmPt.x - a.x) * dx + (mmPt.y - a.y) * dy) / lenSq));
          const px = a.x + t * dx, py = a.y + t * dy;
          if (Math.hypot(mmPt.x - px, mmPt.y - py) < 4.0) {
            const ins = { x: Number(px.toFixed(1)), y: Number(py.toFixed(1)) };
            const nextNodes = [...target.nodes];
            nextNodes.splice(i + 1, 0, ins);
            commitItems(items.map((it) => (it.id === target.id ? { ...it, nodes: nextNodes } : it)));
            notify('새 앵커 점 추가됨');
            return;
          }
        }
      }
      return;
    }

    // 리얼 손떨림 보정 브러시 (B)
    if (tool === 'pen') {
      stabilizerRef.current = new OneEuroStabilizer(stabilizerPct);
      setLiveStroke({
        color: strokeColor,
        width: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
        points: [{ x: mmPt.x, y: mmPt.y, t: Date.now() }]
      });
      return;
    }

    // 선택 & 변형 (V) — 타공 드래그 + 회전 핸들 + 4코너 리사이즈 + 다중선택 마퀴
    if (craftKey === 'foaming' && moveMoldMode && customMoldImg) {
      dragRef.current = { mode: 'move_mold', sx: mmPt.x, sy: mmPt.y, ox: customMoldPos.x, oy: customMoldPos.y };
      return;
    }

    if (tool === 'select') {
      // 0) 타공 위치 직접 드래그 이동!
      if (activeHolePos && Math.hypot(mmPt.x - activeHolePos.x, mmPt.y - activeHolePos.y) < 6.0) {
        dragRef.current = { mode: 'hole' };
        return;
      }
      // 1) 단일 선택 시 회전/리사이즈 핸들 체크
      if (selectedIds.length === 1 && primarySel && !primarySel.locked) {
        const b = getItemBounds(primarySel);
        const rcx = b.x + b.w / 2;
        const rcy = b.y - 10 / Math.max(0.6, zoom);
        if (Math.hypot(mmPt.x - rcx, mmPt.y - rcy) < 5.5) {
          setHistory((h) => [items, ...h.slice(0, 34)]);
          dragRef.current = { mode: 'rotate', id: primarySel.id, cx: b.x + b.w / 2, cy: b.y + b.h / 2 };
          return;
        }
        const corners = [[b.x - 1.5, b.y - 1.5], [b.x + b.w + 1.5, b.y - 1.5], [b.x - 1.5, b.y + b.h + 1.5], [b.x + b.w + 1.5, b.y + b.h + 1.5]];
        for (let ci = 0; ci < corners.length; ci++) {
          if (Math.hypot(mmPt.x - corners[ci][0], mmPt.y - corners[ci][1]) < 5.5) {
            setHistory((h) => [items, ...h.slice(0, 34)]);
            dragRef.current = { mode: 'resize', id: primarySel.id, orig: primarySel, cx: b.x + b.w / 2, cy: b.y + b.h / 2, origDist: Math.max(4, Math.hypot(mmPt.x - (b.x + b.w / 2), mmPt.y - (b.y + b.h / 2))) };
            return;
          }
        }
      }
      const hit = hitTest(mmPt);
      if (hit) {
        const nextSel = e.shiftKey
          ? (selectedIds.includes(hit.id) ? selectedIds.filter((x) => x !== hit.id) : [...selectedIds, hit.id])
          : (selectedIds.includes(hit.id) ? selectedIds : [hit.id]);
        setSelectedIds(nextSel);
        setHistory((h) => [items, ...h.slice(0, 34)]);
        const origMap = {};
        items.filter((it) => nextSel.includes(it.id)).forEach((it) => { origMap[it.id] = it; });
        dragRef.current = { mode: 'move', ids: nextSel, sx: mmPt.x, sy: mmPt.y, origMap };
      } else {
        setSelectedIds([]);
        dragRef.current = { mode: 'marquee', sx: mmPt.x, sy: mmPt.y };
        setMarqueeBox({ x: mmPt.x, y: mmPt.y, w: 0, h: 0 });
      }
    }
  };

  const handlePointerMove = (e) => {
    if (viewMode !== 'draw') return;
    const mmPt = clientToMm(e);

    if (sbTrail) {
      setSbTrail((prev) => (prev ? [...prev, mmPt] : null));
      return;
    }
    if (liveStroke) {
      const prev = liveStroke.points[liveStroke.points.length - 1];
      const filt = stabilizerRef.current
        ? stabilizerRef.current.filter(mmPt.x, mmPt.y, Date.now())
        : stabilizeStrokePoint(prev, { x: mmPt.x, y: mmPt.y, t: Date.now() }, stabilizerPct);
      if (Math.hypot(filt.x - prev.x, filt.y - prev.y) >= 0.7) {
        setLiveStroke((p) => (p ? { ...p, points: [...p.points, filt] } : null));
      }
      return;
    }

    if (bezierDraft?.pulling) {
      setBezierDraft((prev) => {
        if (!prev || !prev.nodes.length) return prev;
        const lastIdx = prev.nodes.length - 1;
        const a = prev.nodes[lastIdx];
        const dx = mmPt.x - a.x;
        const dy = mmPt.y - a.y;
        if (Math.hypot(dx, dy) < 1.5) return prev;
        const updated = { ...a, cpOut: { x: mmPt.x, y: mmPt.y }, cpIn: { x: a.x - dx, y: a.y - dy } };
        return { ...prev, nodes: prev.nodes.map((n, i) => (i === lastIdx ? updated : n)) };
      });
      return;
    }

    const d = dragRef.current;
    if (!d) return;

    if (d.mode === 'move_mold') {
      setCustomMoldPos({ x: Number((d.ox + (mmPt.x - d.sx)).toFixed(1)), y: Number((d.oy + (mmPt.y - d.sy)).toFixed(1)) });
      return;
    }
    if (d.mode === 'pan') {
      setPan({ x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) });
    } else if (d.mode === 'hole') {
      setCustomHolePos({ x: Number(Math.max(4, Math.min(paperW - 4, mmPt.x)).toFixed(1)), y: Number(Math.max(4, Math.min(paperH - 4, mmPt.y)).toFixed(1)) });
    } else if (d.mode === 'move') {
      const dx = mmPt.x - d.sx, dy = mmPt.y - d.sy;
      setItems((prev) => prev.map((it) => (d.origMap[it.id] ? translateItem(d.origMap[it.id], dx, dy) : it)));
    } else if (d.mode === 'resize') {
      const curDist = Math.max(4, Math.hypot(mmPt.x - d.cx, mmPt.y - d.cy));
      const factor = Math.max(0.2, Math.min(5.0, curDist / d.origDist));
      setItems((prev) => prev.map((it) => (it.id === d.id ? scaleItemFromCenter(d.orig, factor, factor) : it)));
    } else if (d.mode === 'rotate') {
      const deg = Math.round((Math.atan2(mmPt.y - d.cy, mmPt.x - d.cx) * 180) / Math.PI + 90);
      setItems((prev) => prev.map((it) => (it.id === d.id ? { ...it, rotate: deg } : it)));
    } else if (d.mode === 'marquee') {
      setMarqueeBox({ x: Math.min(d.sx, mmPt.x), y: Math.min(d.sy, mmPt.y), w: Math.abs(mmPt.x - d.sx), h: Math.abs(mmPt.y - d.sy) });
    } else if (d.mode === 'node_anchor') {
      const dx = mmPt.x - d.sx, dy = mmPt.y - d.sy;
      setItems((prev) => prev.map((it) => {
        if (it.id !== d.itemId) return it;
        return {
          ...it,
          nodes: it.nodes.map((n, i) => (i !== d.nodeIdx ? n : {
            x: d.orig.x + dx,
            y: d.orig.y + dy,
            cpIn: d.orig.cpIn ? { x: d.orig.cpIn.x + dx, y: d.orig.cpIn.y + dy } : undefined,
            cpOut: d.orig.cpOut ? { x: d.orig.cpOut.x + dx, y: d.orig.cpOut.y + dy } : undefined
          }))
        };
      }));
    } else if (d.mode === 'node_handle') {
      setItems((prev) => prev.map((it) => {
        if (it.id !== d.itemId) return it;
        return {
          ...it,
          nodes: it.nodes.map((n, i) => {
            if (i !== d.nodeIdx) return n;
            const opp = d.which === 'cpIn' ? 'cpOut' : 'cpIn';
            const dx = mmPt.x - n.x, dy = mmPt.y - n.y;
            return { ...n, [d.which]: { x: mmPt.x, y: mmPt.y }, [opp]: { x: n.x - dx, y: n.y - dy } };
          })
        };
      }));
    }
  };

  const handlePointerUp = () => {
    if (sbTrail && sbTrail.length >= 2) {
      const hitIds = findShapeBuilderHits(sbTrail, items, (it) => (it.kind === 'path' ? it.nodes : null));
      setSbTrail(null);
      if (shapeBuilderMode === 'erase' && hitIds.length > 0) {
        const delSet = new Set(hitIds);
        commitItems(items.filter((x) => !delSet.has(x.id)));
        setSelectedIds([]);
        notify(`드래그 셰이프 지우개: ${hitIds.length}개 도형 삭제됨`);
      } else if (shapeBuilderMode === 'merge' && hitIds.length >= 2) {
        const picked = items.filter((it) => hitIds.includes(it.id) && it.kind === 'path' && it.nodes?.length >= 3);
        if (picked.length >= 2) {
          const loops = computeBooleanPolygons(picked.map((p) => p.nodes), [], 'union', 0);
          if (loops && loops.length > 0) {
            const base = picked[0];
            const merged = {
              id: uid('sb'),
              kind: 'path',
              name: '드래그 합친 도형',
              closed: true,
              nodes: loops[0],
              fill: base.fill || fillColor,
              gradient: base.gradient || null,
              stroke: base.stroke || strokeColor,
              strokeWidth: base.strokeWidth || strokeMm,
              strokeDash: base.strokeDash || 'solid',
              rotate: 0
            };
            const selSet = new Set(picked.map((p) => p.id));
            commitItems([...items.filter((x) => !selSet.has(x.id)), merged]);
            setSelectedIds([merged.id]);
            notify(`드래그 셰이프 빌더: ${picked.length}개 도형을 하나로 완벽 합치기!`);
          }
        }
      }
      return;
    }
    if (bezierDraft?.pulling) {
      setBezierDraft((p) => (p ? { ...p, pulling: false } : null));
    }

    if (liveStroke) {
      const rawPts = liveStroke.points;
      if (rawPts.length >= 2) {
        const smoothPts = stabilizerPct >= 25 ? chaikinSmooth(rawPts, stabilizerPct >= 70 ? 3 : 2) : rawPts;
        const addedList = [];
        let primaryAdded = null;

        if (quickShapeOn && smoothPts.length >= 8) {
          const rec = recognizeQuickShape(smoothPts);
          if (rec && ['circle', 'ellipse', 'rect', 'triangle'].includes(rec.shapeType)) {
            const r = Math.max(8, rec.rx || (rec.w ? rec.w / 2 : 24));
            primaryAdded = {
              id: uid('qsh'),
              kind: 'path',
              name: rec.label,
              closed: true,
              nodes: createStampNodes(rec.shapeType === 'ellipse' ? 'circle' : rec.shapeType, rec.cx || paperW / 2, rec.cy || paperH / 2, r),
              fill: 'none',
              stroke: strokeColor,
              strokeWidth: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
              strokeDash,
              rotate: 0
            };
            notify(rec.label);
          } else if (rec && rec.shapeType === 'line') {
            primaryAdded = {
              id: uid('ln'),
              kind: 'path',
              name: '스마트 직선',
              closed: false,
              nodes: [{ x: rec.x1, y: rec.y1 }, { x: rec.x2, y: rec.y2 }],
              fill: 'none',
              stroke: strokeColor,
              strokeWidth: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
              strokeDash,
              rotate: 0
            };
          }
        }
        if (!primaryAdded) {
          const isClosedStroke =
            smoothPts.length >= 6 &&
            Math.hypot(smoothPts[0].x - smoothPts[smoothPts.length - 1].x, smoothPts[0].y - smoothPts[smoothPts.length - 1].y) < 7;
          const bzNodes = fitStrokeToBezierNodes(smoothPts, stabilizerPct, isClosedStroke);
          if (bzNodes.length >= 2) {
            primaryAdded = {
              id: uid('bzs'),
              kind: 'path',
              name: isClosedStroke ? '스마트 닫힌곡선' : '스마트 베지어선',
              closed: isClosedStroke,
              nodes: bzNodes.map((bn) => ({
                x: bn.x, y: bn.y,
                cpIn: bn.smooth ? { x: bn.inX, y: bn.inY } : undefined,
                cpOut: bn.smooth ? { x: bn.outX, y: bn.outY } : undefined
              })),
              fill: 'none',
              stroke: liveStroke.color,
              strokeWidth: liveStroke.width,
              strokeDash,
              rotate: 0
            };
          } else {
            primaryAdded = {
              id: uid('st'),
              kind: 'stroke',
              name: '브러시 선',
              points: smoothPts,
              stroke: liveStroke.color,
              strokeWidth: liveStroke.width,
              strokeDash,
              rotate: 0
            };
          }
        }
        addedList.push(primaryAdded);

        // 좌우/상하 대칭(Mirror) 복제 동시 생성!
        if (mirrorMode !== 'none') {
          const mirrorPt = (p) => (mirrorMode === 'v' ? { ...p, x: paperW - p.x } : { ...p, y: paperH - p.y });
          if (primaryAdded.kind === 'stroke') {
            addedList.push({ ...primaryAdded, id: uid('stm'), points: primaryAdded.points.map(mirrorPt) });
          } else if (primaryAdded.kind === 'path') {
            addedList.push({
              ...primaryAdded,
              id: uid('shm'),
              nodes: primaryAdded.nodes.map((n) => ({
                ...mirrorPt(n),
                cpIn: n.cpIn ? mirrorPt(n.cpIn) : undefined,
                cpOut: n.cpOut ? mirrorPt(n.cpOut) : undefined
              }))
            });
          }
        }
        commitItems([...items, ...addedList]);
      }
      setLiveStroke(null);
    }

    if (marqueeBox && marqueeBox.w > 2 && marqueeBox.h > 2) {
      const hitIds = items
        .filter((it) => {
          if (it.hidden || it.locked) return false;
          const b = getItemBounds(it);
          return !(b.x + b.w < marqueeBox.x || b.x > marqueeBox.x + marqueeBox.w || b.y + b.h < marqueeBox.y || b.y > marqueeBox.y + marqueeBox.h);
        })
        .map((it) => it.id);
      setSelectedIds(hitIds);
    }
    setMarqueeBox(null);
    dragRef.current = null;
  };

  // =====================================================================
  // 4대 전문 출력 (A4 1:1 실측 PDF/인쇄 · 300DPI PNG · 1:1 mm SVG · 실루엣 DXF)
  // =====================================================================
  const handleSavePng = () => {
    const c = document.createElement('canvas');
    const ratio = paperW / paperH;
    const cw = Math.round(1400 * Math.min(1.4, ratio));
    const ch = Math.round(1400 / Math.max(0.7, ratio));
    renderCanvas(c, { w: cw, h: ch });
    applyCommercialWatermarkToCanvas(c.getContext('2d'), cw, ch, commercial);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${title.replace(/\s+/g, '_')}_${paperW}x${paperH}mm.png`;
    a.click();
    setExportOpen(false);
    notify('300DPI 고해상도 PNG 저장 완료');
  };

  const handleSaveAcrylicIllustratorSvg = () => {
    if (!commercial.requireFeature('acrylic_vector', '아크릴 커팅 일러스트 SVG')) return;
    const outerD = plateGuide ? plateGuide.d : `M 10 10 L ${paperW - 10} 10 L ${paperW - 10} ${paperH - 10} L 10 ${paperH - 10} Z`;
    const partsXml = [];
    const leadsXml = [];
    const labelsXml = [];
    items.forEach((it, idx) => {
      if (it.hidden) return;
      if (it.kind === 'path' && it.nodes?.length) {
        const d = nodesToSvgD(it.nodes, it.closed !== false);
        partsXml.push(`    <path id="part_${idx + 1}" d="${d}" fill="${it.fill || 'none'}" fill-opacity="0.72" stroke="none" />`);
        leadsXml.push(`    <path id="lead_${idx + 1}" d="${d}" fill="none" stroke="${it.stroke || '#1E293B'}" stroke-width="${glassLeadMm}" stroke-linecap="round" stroke-linejoin="round" />`);
        if (it.partNumber) {
          const b = getItemBounds(it);
          const cx = (b.x + b.w / 2).toFixed(1), cy = (b.y + b.h / 2).toFixed(1);
          labelsXml.push(`    <g id="lbl_${idx + 1}"><circle cx="${cx}" cy="${cy}" r="4.2" fill="#FFFFFF" stroke="#0F766E" stroke-width="0.4" /><text x="${cx}" y="${(Number(cy) + 1.5).toFixed(1)}" text-anchor="middle" font-size="4.4" font-weight="800" fill="#0F766E">${it.partNumber}</text></g>`);
        }
      } else if (it.kind === 'stroke' && it.points?.length) {
        leadsXml.push(`    <polyline id="seg_${idx + 1}" points="${it.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${it.stroke || '#1E293B'}" stroke-width="${glassLeadMm}" stroke-linecap="round" stroke-linejoin="round" />`);
      }
    });
    const holeXml = activeHolePos ? `    <circle id="acrylic_hole" cx="${activeHolePos.x}" cy="${activeHolePos.y}" r="2.0" fill="none" stroke="#FF0000" stroke-width="0.025" />
` : '';
    const wmXml = buildSvgWatermarkGroup(paperW, paperH, commercial);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Blossom Atelier v27 — Adobe Illustrator & Acrylic Laser Cutter 1:1 mm -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${paperW}mm" height="${paperH}mm" viewBox="0 0 ${paperW} ${paperH}">
  <g id="02_COLOR_PARTS" inkscape:groupmode="layer" inkscape:label="COLOR_PARTS">
${partsXml.join('\n')}
  </g>
  <g id="03_LEAD_LINES" inkscape:groupmode="layer" inkscape:label="LEAD_LINES">
${leadsXml.join('\n')}
  </g>
  <g id="04_PART_LABELS" inkscape:groupmode="layer" inkscape:label="PART_LABELS">
${labelsXml.join('\n')}
  </g>
  <g id="01_CUT_OUTLINE" inkscape:groupmode="layer" inkscape:label="CUT_OUTLINE_LASER_RED">
    <path id="acrylic_outer_cut" d="${outerD}" fill="none" stroke="#FF0000" stroke-width="0.025" stroke-linejoin="round" />
${holeXml}  </g>${wmXml}
</svg>`;
    triggerFileDownload(svg, `${title.replace(/\s+/g, '_')}_아크릴커팅_일러스트1to1.svg`, 'image/svg+xml');
    setExportOpen(false);
    notify('아크릴 커팅용 일러스트 호환 SVG (CUT_OUTLINE #FF0000 0.025mm) 저장 완료!');
  };

  const handleSaveSvg = () => {
    if (!commercial.requireFeature('dxf_svg_export', '1:1 실측 SVG 내보내기')) return;
    const body = [];
    if (plateGuide) body.push(`  <path id="plate_guide" d="${plateGuide.d}" fill="none" stroke="${craftMeta.accent}" stroke-width="0.6" stroke-dasharray="3 2" />`);
    if (activeHolePos) {
      const hr = craftKey === 'shrinkles' ? shrinkPunchMm / 2 : 2.0;
      body.push(`  <circle id="punch_hole" cx="${activeHolePos.x}" cy="${activeHolePos.y}" r="${hr}" fill="none" stroke="#DC2626" stroke-width="0.5" />`);
    }
    items.forEach((it, idx) => {
      if (it.hidden) return;
      if (it.kind === 'path' && it.nodes?.length) {
        body.push(`  <path id="path_${idx + 1}" d="${nodesToSvgD(it.nodes, it.closed !== false)}" fill="${it.fill || 'none'}" stroke="${it.stroke || '#1E293B'}" stroke-width="${it.strokeWidth || 1}" />`);
      } else if (it.kind === 'compound') {
        const d = it.subPaths.map((sp) => nodesToSvgD(sp.nodes, sp.closed !== false)).join(' ');
        body.push(`  <path id="comp_${idx + 1}" d="${d}" fill="${it.fill || 'none'}" fill-rule="${it.fillRule || 'evenodd'}" stroke="${it.stroke || '#1E293B'}" stroke-width="${it.strokeWidth || 1}" />`);
      } else if (it.kind === 'stroke') {
        body.push(`  <polyline id="stroke_${idx + 1}" points="${it.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${it.stroke || '#1E293B'}" stroke-width="${it.strokeWidth || 1}" stroke-linecap="round" stroke-linejoin="round" />`);
      } else if (it.kind === 'text') {
        body.push(`  <text id="text_${idx + 1}" x="${it.x}" y="${it.y}" text-anchor="middle" dominant-baseline="middle" font-size="${it.size}" font-weight="900" fill="${it.color}">${it.text}</text>`);
      }
    });
    const wmXml = buildSvgWatermarkGroup(paperW, paperH, commercial);
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${paperW}mm" height="${paperH}mm" viewBox="0 0 ${paperW} ${paperH}">\n${body.join('\n')}${wmXml}\n</svg>`;
    triggerFileDownload(svg, `${title.replace(/\s+/g, '_')}_1to1_${paperW}x${paperH}mm.svg`, 'image/svg+xml');
    setExportOpen(false);
    notify('일러스트·실루엣 호환 1:1 mm SVG 저장 완료');
  };

  const handleSaveDxf = () => {
    if (!commercial.requireFeature('dxf_svg_export', '실루엣 DXF 내보내기')) return;
    const dxf = buildSimpleDxf(items, paperW, paperH, plateGuide, activeHolePos, craftKey === 'shrinkles' ? shrinkPunchMm : 4);
    triggerFileDownload(dxf, `${title.replace(/\s+/g, '_')}_SilhouetteBasic.dxf`, 'application/dxf');
    setExportOpen(false);
    notify('실루엣 스튜디오 무료(Basic) DXF 저장 완료');
  };

  const handlePrintA4 = () => {
    const win = window.open('', '_blank', 'width=940,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const c = document.createElement('canvas');
    renderCanvas(c, { w: Math.round(paperW * 6), h: Math.round(paperH * 6) });
    const dataUrl = c.toDataURL('image/png');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title} (${paperW}×${paperH}mm)</title>
      <style>
        @page{size:${paperW > paperH ? 'A4 landscape' : 'A4 portrait'};margin:0;}
        body{margin:0;font-family:'Pretendard','Malgun Gothic',sans-serif;display:flex;flex-direction:column;align-items:center;}
        .bar{width:100%;padding:10px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;}
        .sheet{width:${paperW}mm;height:${paperH}mm;position:relative;overflow:hidden;}
        .sheet img{width:100%;height:100%;object-fit:contain;display:block;${craftKey === 'shrinkles' && shrinkBrightBoost ? 'filter:brightness(1.35) contrast(0.92);' : ''}${craftKey === 'shrinkles' && shrinkMirrorPrint ? 'transform:scaleX(-1);' : ''}}
        .ruler{position:absolute;left:10mm;bottom:8mm;font-family:monospace;font-size:9px;color:#334155;}
        .rline{width:50mm;height:4px;border-bottom:1.5px solid #18181B;border-left:1.5px solid #18181B;border-right:1.5px solid #18181B;margin-bottom:2px;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="bar no-print">
        <span style="font-size:12px;font-weight:800;">인쇄 시 반드시 [배율 100% / 실제 크기]를 선택하세요 (${paperW}×${paperH}mm · ${craftMeta.label})</span>
        <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">1:1 실측 인쇄 / PDF 저장</button>
      </div>
      ${buildPrintWatermarkHtml(commercial)}
      <div class="sheet">
        <img src="${dataUrl}" alt="도안" />
        <div class="ruler"><div class="rline"></div>1:1 SCALE CHECK 50mm (5cm) · ${title} (${craftMeta.label}) · @blossom_topper_</div>
      </div></body></html>`);
    win.document.close();
    setExportOpen(false);
  };

  const ui = isDark
    ? {
        bg: 'bg-[#111315] text-[#F4F3F0]',
        bar: 'bg-[#171A1C] border-white/[0.08]',
        sub: 'bg-[#1B1F22] border-white/[0.08]',
        pillBg: 'bg-white/[0.06]',
        dock: 'bg-[#1B1F22]/96 border-white/[0.11] shadow-2xl',
        btn: 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.10] text-[#ECEEEB]',
        muted: 'text-[#8F9996]',
        input: 'bg-[#111315] border-white/[0.14] text-white'
      }
    : {
        bg: 'bg-[#F5F3EE] text-[#1C2120]',
        bar: 'bg-white border-[#E6E2DA]',
        sub: 'bg-[#FAF8F4] border-[#E6E2DA]',
        pillBg: 'bg-[#EFECE6]',
        dock: 'bg-white/96 border-[#E2DDD4] shadow-xl',
        btn: 'bg-white hover:bg-[#F3F1EC] border-[#DFDAD0] text-[#1C2120]',
        muted: 'text-[#6B7370]',
        input: 'bg-[#FAF9F6] border-[#DDD8CE] text-[#1C2120]'
      };

  const canModifySel = selectedIds.length > 0;

  return (
    <div className={`h-full w-full min-w-0 flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input ref={underlayInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadUnderlay(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={stickerInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadSticker(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={customMoldInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadCustomMold(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={glassAutoTraceRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleGlassAutoTrace(e.target.files?.[0]); e.target.value = ''; }} />

      {fullCanvas && hoverZone !== 'top' && (
        <div onMouseEnter={() => openSimpleHover('top')} className="absolute top-0 left-16 right-16 h-[12px] z-[55] flex justify-center items-start">
          <button type="button" onClick={() => setHoverZone('top')} className={`mt-1 px-3 py-0.5 rounded-full border text-[9.5px] font-extrabold shadow-md backdrop-blur-md opacity-70 hover:opacity-100 cursor-pointer inline-flex items-center gap-1 ${ui.dock}`}>
            <ChevronDown className="w-3 h-3" /> 공방 · 규격 메뉴
          </button>
        </div>
      )}
      {(!fullCanvas || hoverZone === 'top') && (
      <div
        onMouseEnter={() => { if (fullCanvas) openSimpleHover('top'); }}
        onMouseLeave={() => { if (fullCanvas) closeSimpleHover(); }}
        className={fullCanvas ? 'absolute top-2 left-3 right-3 z-[60] rounded-2xl border shadow-2xl overflow-hidden backdrop-blur-xl' : 'shrink-0'}
      >
      {/* 1단: 공방 선택 + A4 종이 규격 + 즉시 커팅선/실물/저장/전문가 Pro */}
      <div className={`shrink-0 px-2.5 sm:px-4 py-1.5 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 ${ui.bar}`}>
        <div className="flex items-center gap-1.5 overflow-x-auto no-sb flex-nowrap">
          <div className={`flex items-center p-0.5 rounded-lg flex-nowrap shrink-0 ${ui.pillBg}`}>
            {CRAFTS.map((c) => {
              const act = craftKey === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => handleSelectCraft(c.key)}
                  style={act ? { backgroundColor: c.accent, color: '#FFFFFF' } : undefined}
                  className={`h-[30px] sm:h-[28px] px-2.5 rounded-md text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${act ? 'shadow-sm' : ui.muted}`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`hidden xl:block h-[28px] w-[140px] px-2 rounded-lg border text-[11.5px] font-bold outline-none shrink-0 ${ui.input}`}
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1.5 overflow-x-auto no-sb flex-nowrap">
          <select
            value={paperId}
            onChange={(e) => handleSelectPaper(e.target.value)}
            className={`h-[30px] sm:h-[28px] px-2 rounded-lg border text-[11px] font-mono font-bold outline-none shrink-0 cursor-pointer ${ui.input}`}
          >
            {PAPER_SIZE_PRESETS.map((ps) => (
              <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>
            ))}
            <option value="custom">직접입력 ({paperW}×{paperH})</option>
          </select>

          <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
            <button
              type="button"
              onClick={() => { setViewMode('draw'); setCutCheckMode((v) => !v); }}
              className={`h-[30px] sm:h-[28px] px-2.5 rounded-lg border text-[11px] sm:text-[11.5px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${cutCheckMode && viewMode === 'draw' ? 'bg-rose-600 text-white border-rose-600 shadow-sm' : ui.btn}`}
            >
              <Scissors className="w-3.5 h-3.5 shrink-0" />
              <span>커팅선</span>
            </button>

            <button
              type="button"
              onClick={() => { setCutCheckMode(false); setViewMode((m) => (m === 'draw' ? 'preview' : 'draw')); }}
              style={viewMode === 'preview' ? { backgroundColor: craftMeta.accent, color: '#FFFFFF', borderColor: craftMeta.accent } : undefined}
              className={`h-[30px] sm:h-[28px] px-2.5 rounded-lg border text-[11px] sm:text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${viewMode === 'preview' ? '' : ui.btn}`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{viewMode === 'preview' ? '편집' : '실물'}</span>
            </button>

            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              style={{ backgroundColor: craftMeta.accent }}
              className="h-[30px] sm:h-[28px] px-2.5 sm:px-3 rounded-lg text-white text-[11px] sm:text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>저장</span>
            </button>

            <button
              type="button"
              onClick={toggleSimpleFullCanvas}
              title="풀사이즈 드로잉 집중 모드 (Tab)"
              className={`inline-flex h-[30px] sm:h-[28px] px-2 rounded-lg border text-[11px] font-extrabold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${fullCanvas ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{fullCanvas ? '해제' : '풀화면'}</span>
            </button>

            {typeof onOpenProStudio === 'function' && (
              <button
                type="button"
                onClick={() => onOpenProStudio(craftMeta.id)}
                className={`inline-flex h-[30px] sm:h-[28px] px-2.5 rounded-lg border text-[11px] sm:text-[11.5px] font-extrabold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
              >
                <span>전문가 Pro</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2단: 5대 공방별 전용 워크벤치 스트립 (각 아이템마다 변별력·특수 옵션·실시간 수치 완벽 분리!) */}
      <div className={`shrink-0 px-2.5 sm:px-4 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.sub}`}>
        <div className="flex items-center gap-1.5 shrink-0 flex-nowrap">
          {craftKey !== 'topper' ? (
            <>
              <div className={`flex items-center p-0.5 rounded-lg shrink-0 ${ui.pillBg}`}>
                {PLATE_SHAPES.map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() => handleSelectPlateShape(ps.id)}
                    className={`h-[24px] px-2 rounded-md text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      plateShape === ps.id ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#1C2120] shadow-sm') : ui.muted
                    }`}
                  >
                    {ps.label}
                  </button>
                ))}
              </div>
              <span className="w-px h-4 bg-black/10 dark:bg-white/10 shrink-0" />
            </>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-[#C47B6A]/15 text-[#C47B6A] font-extrabold text-[10.5px] shrink-0">
              자유 드로잉 · 레터링 도안
            </span>
          )}

          {/* 공방별 전용 파라미터 컨트롤 */}
          {craftKey === 'glass' && (
            <>
              <span className="font-extrabold whitespace-nowrap shrink-0" style={{ color: craftMeta.accent }}>납선</span>
              {[2.0, 3.0, 4.5, 6.0].map((mm) => (
                <button key={mm} type="button" onClick={() => setGlassLeadMm(mm)} className={`h-[24px] px-1.5 rounded-md border font-mono text-[10px] font-bold cursor-pointer shrink-0 ${glassLeadMm === mm ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}>{mm}</button>
              ))}
              {GLASS_LEADS.map((gl) => (
                <button key={gl.id} type="button" title={`납선 ${gl.label}`} onClick={() => { setGlassLeadId(gl.id); setStrokeColor(gl.hex); }} className={`w-[20px] h-[20px] rounded-full border shrink-0 cursor-pointer ${glassLeadId === gl.id ? 'ring-2 ring-[#0F766E]' : 'border-black/25'}`} style={{ background: `linear-gradient(135deg,${gl.hi},${gl.hex},${gl.lo})` }} />
              ))}
              <select value={glassFilmStyle} onChange={(e) => setGlassFilmStyle(e.target.value)} className={`h-[24px] px-1.5 rounded-md border text-[10.5px] font-bold outline-none shrink-0 ${ui.input}`}>
                <option value="opal">오팔 유리</option>
                <option value="clear">클리어 선캐처</option>
                <option value="waterglass">워터글라스</option>
                <option value="botanical">보태니컬 패턴</option>
              </select>
              <button type="button" onClick={() => setPunchEnabled((v) => !v)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${punchEnabled ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}>타공</button>
              <button type="button" onClick={() => setShowPartNumbers((v) => !v)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${showPartNumbers ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}>번호</button>
              <button type="button" onClick={() => { setGlassStep('trace'); glassAutoTraceRef.current?.click(); }} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-extrabold shrink-0 cursor-pointer ${glassStep === 'trace' ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}>라인따기(누끼)</button>
              <button type="button" onClick={handleSaveAcrylicIllustratorSvg} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-extrabold shrink-0 cursor-pointer ${ui.btn}`}>아크릴컷 SVG</button>
              <button type="button" onClick={() => setLeadKitOpen(true)} className="h-[24px] px-2 rounded-md bg-[#0F766E] text-white text-[10.5px] font-extrabold shrink-0 cursor-pointer">납선순서·계산기</button>
              <span className="font-mono text-[10.5px] font-bold shrink-0 ml-1" style={{ color: craftMeta.accent }}>납선 {craftAnalytics.leadCm}cm ({(craftAnalytics.leadCm / 100).toFixed(2)}m) · {craftAnalytics.artW}×{craftAnalytics.artH}mm</span>
            </>
          )}

          {craftKey === 'topper' && (
            <>
              <button type="button" onClick={() => setTopperWeldOn((v) => !v)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${topperWeldOn ? 'bg-[#C47B6A] text-white border-[#C47B6A]' : ui.btn}`}>자동받침 {topperWeldOn ? `+${topperOffsetMm}mm` : 'OFF'}</button>
              <input type="range" min={2} max={8} step={0.5} value={topperOffsetMm} onChange={(e) => setTopperOffsetMm(Number(e.target.value))} className="w-14 shrink-0" />
              {['#1B1A19', '#B89167', '#FFFFFF', '#D4B475'].map((bc) => (
                <button key={bc} type="button" onClick={() => setTopperBaseColor(bc)} className={`w-[18px] h-[18px] rounded-full border shrink-0 cursor-pointer ${topperBaseColor === bc ? 'ring-2 ring-[#C47B6A]' : 'border-black/25'}`} style={{ backgroundColor: bc }} />
              ))}
              <select value={topperCakeCm} onChange={(e) => setTopperCakeCm(Number(e.target.value))} className={`h-[24px] px-1.5 rounded-md border text-[10.5px] font-bold outline-none shrink-0 ${ui.input}`}>
                <option value={10}>도시락(10cm)</option>
                <option value={15}>케이크1호(15cm)</option>
                <option value={18}>케이크2호(18cm)</option>
              </select>
              <select value={topperStickMode} onChange={(e) => setTopperStickMode(e.target.value)} className={`h-[24px] px-1.5 rounded-md border text-[10.5px] font-bold outline-none shrink-0 ${ui.input}`}>
                <option value="single">아크릴 막대 1개</option>
                <option value="double">막대 2개(대형)</option>
                <option value="none">막대 없음</option>
              </select>
            </>
          )}

          {craftKey === 'shrinkles' && (
            <>
              <span className="font-extrabold whitespace-nowrap shrink-0" style={{ color: craftMeta.accent }}>수축률</span>
              {[40, 42, 45].map((pct) => (
                <button key={pct} type="button" onClick={() => setShrinkPct(pct)} className={`h-[24px] px-1.5 rounded-md border font-mono text-[10px] font-bold cursor-pointer shrink-0 ${shrinkPct === pct ? 'bg-[#6E4E65] text-white border-[#6E4E65]' : ui.btn}`}>{pct}%</button>
              ))}
              <select value={punchEnabled ? shrinkPunchMm : 0} onChange={(e) => { const v = Number(e.target.value); setPunchEnabled(v > 0); if (v > 0) setShrinkPunchMm(v); }} className={`h-[24px] px-1.5 rounded-md border font-mono text-[10.5px] font-bold outline-none shrink-0 ${ui.input}`}>
                <option value={0}>타공없음</option>
                <option value={4}>타공 Ø4mm</option>
                <option value={6}>타공 Ø6mm(권장)</option>
                <option value={8}>타공 Ø8mm</option>
              </select>
              <button type="button" onClick={() => setShrinkUvResin((v) => !v)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${shrinkUvResin ? 'bg-[#6E4E65] text-white border-[#6E4E65]' : ui.btn}`}>UV레진</button>
              <button type="button" onClick={() => setShrinkMirrorPrint((v) => !v)} title="거친 면 채색용 좌우 반전 인쇄" className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${shrinkMirrorPrint ? 'bg-[#6E4E65] text-white border-[#6E4E65]' : ui.btn}`}>거친면반전</button>
              <button type="button" onClick={() => setShrinkTraceMode((v) => !v)} title="손그림 따라그리기용 고대비 선화 모드" className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${shrinkTraceMode ? 'bg-[#6E4E65] text-white border-[#6E4E65]' : ui.btn}`}>선화도안</button>
              <button type="button" onClick={() => setShrinkBrightBoost((v) => !v)} title="프린터블 슈링클지 출력 시 밝기 +35% 사전 보정" className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${shrinkBrightBoost ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>밝기+35%</button>
              <span className={`font-mono text-[10.5px] font-bold shrink-0 ${punchEnabled && craftAnalytics.postHoleMm < 2.2 ? 'text-rose-500' : ''}`}>
                완성 {craftAnalytics.postW}×{craftAnalytics.postH}mm {punchEnabled ? `· 구멍 Ø${craftAnalytics.postHoleMm}mm` : ''}
              </span>
            </>
          )}

          {craftKey === 'jesmonite' && (
            <>
              {[
                { id: 'terrazzo', l: '테라조' },
                { id: 'gold_vein', l: '골드베인' },
                { id: 'marble', l: '파스텔마블' },
                { id: 'solid', l: '솔리드' }
              ].map((t) => (
                <button key={t.id} type="button" onClick={() => setJesmoTech(t.id)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${jesmoTech === t.id ? 'bg-[#5A6E5C] text-white border-[#5A6E5C]' : ui.btn}`}>{t.l}</button>
              ))}
              <label className="inline-flex items-center gap-1 font-mono text-[10.5px] shrink-0">
                <span className={ui.muted}>내벽</span>
                <select value={jesmoWallMm} onChange={(e) => setJesmoWallMm(Number(e.target.value))} className={`h-[24px] px-1 rounded border font-mono ${ui.input}`}>
                  {[8, 9, 10, 12].map((w) => <option key={w} value={w}>{w}mm</option>)}
                </select>
              </label>
              <label className="inline-flex items-center gap-1 font-mono text-[10.5px] shrink-0">
                <span className={ui.muted}>높이</span>
                <input type="number" min={10} max={60} value={jesmoDepthMm} onChange={(e) => setJesmoDepthMm(Number(e.target.value))} className={`w-11 h-[24px] px-1 rounded border font-mono text-center ${ui.input}`} />
              </label>
              <span className="font-mono text-[10.5px] font-bold shrink-0" style={{ color: craftMeta.accent }}>
                AC100 파우더 {craftAnalytics.jesmoPowderG}g : 리퀴드 {craftAnalytics.jesmoLiquidG}g (리타더 {craftAnalytics.jesmoRetarderG}g)
              </span>
            </>
          )}

          {craftKey === 'foaming' && (
            <>
              {FOAM_BODIES.map((fb) => (
                <button key={fb.id} type="button" onClick={() => setFoamBodyId(fb.id)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${foamBodyId === fb.id ? 'bg-[#8C5B44] text-white border-[#8C5B44]' : ui.btn}`}>
                  <span className="w-2.5 h-2.5 rounded-full border border-black/25" style={{ backgroundColor: fb.base }} />
                  <span>{fb.label}</span>
                </button>
              ))}
              <span className="w-px h-4 bg-black/10 dark:bg-white/10 shrink-0" />
              <button type="button" onClick={() => customMoldInputRef.current?.click()} className="h-[24px] px-2 rounded-md bg-[#8C5B44] text-white text-[10.5px] font-extrabold shrink-0 cursor-pointer">+ 내 틀 사진(종이컵·캔)</button>
              {customMoldImg && (
                <>
                  <button type="button" onClick={() => setMoveMoldMode((v) => !v)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-extrabold shrink-0 cursor-pointer ${moveMoldMode ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>{moveMoldMode ? '틀 이동 ON' : '틀 이동'}</button>
                  <input type="range" min={50} max={150} value={customMoldScale} onChange={(e) => setCustomMoldScale(Number(e.target.value))} className="w-12 shrink-0" title="실사 틀 크기" />
                  <button type="button" onClick={() => { setCustomMoldImg(null); setMoveMoldMode(false); }} className="text-[10px] text-rose-500 font-bold shrink-0 cursor-pointer">틀제거</button>
                </>
              )}
              <button type="button" onClick={() => stickerInputRef.current?.click()} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-extrabold shrink-0 cursor-pointer ${ui.btn}`}>+ 실사 아이템(누끼·이동)</button>
              {FOAM_QUICK_OBJECTS.map((fo) => (
                <button key={fo.id} type="button" onClick={() => handleAddFoamObject(fo)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${ui.btn}`}>+ {fo.label}</button>
              ))}
              <label className="inline-flex items-center gap-1 font-mono text-[10px] shrink-0">
                <span className={ui.muted}>기공</span>
                <input type="range" min={25} max={100} value={foamPorePct} onChange={(e) => setFoamPorePct(Number(e.target.value))} className="w-12" />
              </label>
              <label className="inline-flex items-center gap-1 font-mono text-[10px] shrink-0">
                <span className={ui.muted}>높이</span>
                <input type="number" min={20} max={110} value={foamDepthMm} onChange={(e) => setFoamDepthMm(Number(e.target.value))} className={`w-11 h-[24px] px-1 rounded border font-mono text-center ${ui.input}`} />
              </label>
              <span className="font-mono text-[10.5px] font-bold shrink-0" style={{ color: craftMeta.accent }}>
                파우더 {craftAnalytics.foamPowderG}g : 38°C온수 {craftAnalytics.foamWaterG}g (주입 {craftAnalytics.foamSafeMm}mm)
              </span>
            </>
          )}
        </div>

        {/* 우측 줌 · 격자 · 레이어 버튼 */}
        {viewMode === 'draw' && (
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))} className={`w-[24px] h-[24px] rounded border flex items-center justify-center cursor-pointer ${ui.btn}`}><ZoomOut className="w-3 h-3" /></button>
            <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className={`h-[24px] px-1.5 rounded border font-mono text-[10px] font-bold cursor-pointer ${ui.btn}`}>{Math.round(zoom * 100)}%</button>
            <button type="button" onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.15).toFixed(2))))} className={`w-[24px] h-[24px] rounded border flex items-center justify-center cursor-pointer ${ui.btn}`}><ZoomIn className="w-3 h-3" /></button>
            <button type="button" onClick={() => setShowGrid((v) => !v)} title="10mm 모눈 격자" className={`w-[24px] h-[24px] rounded border flex items-center justify-center cursor-pointer ${showGrid ? 'bg-[#1C2120] text-white border-[#1C2120]' : ui.btn}`}><Grid className="w-3 h-3" /></button>
            <button type="button" onClick={() => setLayersOpen((v) => !v)} className={`h-[24px] px-2 rounded border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${layersOpen ? 'bg-[#1C2120] text-white border-[#1C2120]' : ui.btn}`}>
              <Layers className="w-3 h-3" /> <span>{items.length}</span>
            </button>
          </div>
        )}
      </div>

      </div>
      )}

      {viewMode === 'draw' && !fullCanvas && (
        <div className="shrink-0 px-2.5 sm:px-4 pt-1.5">
          <BlossomVectorQuickDock
            accentColor={craftMeta.accent}
            isDark={isDark}
            selectedCount={selectedIds.length}
            shapeBuilderMode={shapeBuilderMode}
            onToggleShapeBuilder={(m) => {
              setShapeBuilderMode(m);
              if (m) notify(m === 'merge' ? '드래그 합치기 ON — 겹친 도형 위를 선으로 쓱 그으세요!' : '드래그 삭제 ON — 지울 도형 위를 쓱 그으세요!');
            }}
            onApplyGradient={(grad) => {
              if (!selectedIds.length) return notify('그라데이션을 적용할 도형을 먼저 선택하세요.');
              const selSet = new Set(selectedIds);
              commitItems(items.map((it) => (selSet.has(it.id) ? { ...it, gradient: grad, fill: grad.c1 } : it)));
              notify('실시간 그라데이션 적용 완료!');
            }}
            onInsertVectorPolys={(polys, label) => {
              const cx = paperW / 2;
              const cy = paperH / 2;
              const created = polys.map((pts, i) => ({
                id: uid('vec'),
                kind: 'path',
                name: polys.length > 1 ? `${label} ${i + 1}` : label,
                closed: true,
                nodes: pts.map((p) => ({ x: Number((p.x - 105 + cx).toFixed(2)), y: Number((p.y - 130 + cy).toFixed(2)) })),
                fill: fillColor,
                stroke: strokeColor,
                strokeWidth: craftKey === 'glass' ? glassLeadMm * 0.55 : strokeMm,
                strokeDash,
                rotate: 0
              }));
              commitItems([...items, ...created]);
              setSelectedIds(created.map((c) => c.id));
              setTool('select');
              notify(`[${label}] 편집 가능한 벡터 ${created.length}개 삽입 완료`);
            }}
            onBooleanOp={(op) => handlePathfinder(op === 'union' ? 'unite' : op)}
            onQuickAction={(act) => {
              if (act === 'duplicate' && selectedIds.length) {
                const dupes = items.filter((it) => selectedIds.includes(it.id)).map((it) => ({ ...translateItem(it, 6, 6), id: uid(it.kind) }));
                commitItems([...items, ...dupes]);
                setSelectedIds(dupes.map((d) => d.id));
              } else if (act === 'delete' && selectedIds.length) {
                const s = new Set(selectedIds);
                commitItems(items.filter((it) => !s.has(it.id)));
                setSelectedIds([]);
              } else if (act === 'flipH') {
                handleFlipSelected('h');
              } else if (act === 'flipV') {
                handleFlipSelected('v');
              } else if (act === 'smooth') {
                setTool('node');
                notify('점편집(A) 모드로 전환되었습니다 — 앵커와 핸들을 드래그해 곡선을 다듬으세요.');
              } else if (act === 'round' && selectedIds.length) {
                const selSet = new Set(selectedIds);
                commitItems(items.map((it) => (selSet.has(it.id) && it.kind === 'path' ? { ...it, nodes: roundPolygonCorners(it.nodes, 5, 4) } : it)));
                notify('모서리 둥글게(코너 필렛) 적용 완료!');
              } else if (act === 'simplify' && selectedIds.length) {
                const selSet = new Set(selectedIds);
                commitItems(items.map((it) => (selSet.has(it.id) && it.kind === 'path' ? { ...it, nodes: simplifyPolygonRdp(it.nodes, 1.5) } : it)));
                notify('불필요한 앵커 점 단순화 완료!');
              } else if (act === 'rotate45' && selectedIds.length) {
                const selSet = new Set(selectedIds);
                commitItems(items.map((it) => (selSet.has(it.id) && it.kind === 'path' ? { ...it, nodes: rotatePolygonLocal(it.nodes, 45) } : it)));
              }
            }}
            onPickPaletteColor={(hex) => {
              setFillColor(hex);
              if (tool === 'pen') setStrokeColor(hex);
              if (selectedIds.length) {
                const selSet = new Set(selectedIds);
                commitItems(items.map((it) => {
                  if (!selSet.has(it.id)) return it;
                  if (it.kind === 'text') return { ...it, color: hex };
                  if (it.kind === 'stroke') return { ...it, stroke: hex };
                  return { ...it, fill: hex };
                }));
              }
            }}
          />
        </div>
      )}

      {/* 3단: 중앙 풀블리드 실측 mm 캔버스 + 일러스트레이터 플로팅 선택 바 & 레이어 서랍 */}
      <div
        ref={canvasBoxRef}
        onWheel={(e) => {
          if (viewMode !== 'draw') return;
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const f = e.deltaY < 0 ? 1.12 : 0.9;
            setZoom((z) => Math.max(0.4, Math.min(4.0, Number((z * f).toFixed(2)))));
          }
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            setLiveStroke(null);
            dragRef.current = null;
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            pinchRef.current = { dist: Math.hypot(dx, dy), z0: zoom, mx, my, px0: pan.x, py0: pan.y };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinchRef.current) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
            const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            const dist = Math.hypot(dx, dy);
            const nz = Math.max(0.4, Math.min(4.0, Number((pinchRef.current.z0 * (dist / Math.max(12, pinchRef.current.dist))).toFixed(2))));
            setZoom(nz);
            setPan({ x: Math.round(pinchRef.current.px0 + (mx - pinchRef.current.mx)), y: Math.round(pinchRef.current.py0 + (my - pinchRef.current.my)) });
          }
        }}
        onTouchEnd={(e) => { if (e.touches.length < 2) pinchRef.current = null; }}
        className="flex-1 min-h-[240px] w-full relative overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => { if (pinchRef.current) return; isDrawingNowRef.current = true; if (fullCanvas) setHoverZone(''); handlePointerDown(e); }}
          onPointerMove={(e) => { if (pinchRef.current) return; handlePointerMove(e); }}
          onPointerUp={(e) => { isDrawingNowRef.current = false; handlePointerUp(e); }}
          onPointerCancel={(e) => { isDrawingNowRef.current = false; handlePointerUp(e); }}
          style={{ width: `${boxPx.w}px`, height: `${boxPx.h}px` }}
          className={`block touch-none ${
            viewMode === 'preview' ? 'cursor-default' : tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair'
          }`}
        />

        {viewMode === 'draw' && (
          <div className={`absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${ui.dock}`}>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.2).toFixed(2))))} title="축소" className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} title="100% 맞춤" className="h-7 px-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 font-mono text-[10.5px] font-black cursor-pointer min-w-[42px]">{Math.round(zoom * 100)}%</button>
            <button type="button" onClick={() => setZoom((z) => Math.min(4.0, Number((z + 0.2).toFixed(2))))} title="확대" className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
          </div>
        )}

        {/* 실물 미리보기 시 상단 플로팅 씬 컨트롤 */}
        {viewMode === 'preview' && (
          <div className={`absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full border flex items-center gap-2.5 text-[11px] font-bold z-20 max-w-[94%] overflow-x-auto no-sb ${ui.dock}`}>
            <span className="whitespace-nowrap" style={{ color: craftMeta.accent }}>{craftMeta.previewTitle}</span>
            {craftKey === 'glass' && (
              <>
                <button type="button" onClick={() => setGlassMockup((m) => (m === 'window' ? 'tissue_box' : 'window'))} className={`h-[24px] px-2 rounded-full border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>
                  {glassMockup === 'window' ? '티슈케이스로 보기' : '창가 투광 보기'}
                </button>
                {glassMockup === 'window' && (
                  <label className="inline-flex items-center gap-1 font-mono text-[10.5px] shrink-0">
                    <span>빛 {lightAngleDeg}°</span>
                    <input type="range" min={0} max={360} value={lightAngleDeg} onChange={(e) => setLightAngleDeg(Number(e.target.value))} className="w-16" />
                  </label>
                )}
              </>
            )}
          </div>
        )}

        {/* 선택 오브젝트 일러스트레이터 액션 플로팅 바 (정렬 · 오프셋 · 패스파인더 · 반전 · 복제 · 점편집!) */}
        {viewMode === 'draw' && canModifySel && (
          <div className={`absolute top-7 left-1/2 -translate-x-1/2 px-2.5 py-1.5 rounded-xl border flex items-center gap-1 text-[10.5px] font-bold z-20 max-w-[94%] overflow-x-auto no-sb ${ui.dock}`}>
            <span className="font-mono px-1 whitespace-nowrap" style={{ color: craftMeta.accent }}>{selectedIds.length}선택</span>
            {craftKey === 'glass' && selectedIds.length === 1 && primarySel?.kind === 'path' && (
              <label className="inline-flex items-center gap-1 px-1 text-[10px] shrink-0">
                <span className={ui.muted}>번호#</span>
                <input
                  type="text"
                  value={primarySel.partNumber || ''}
                  placeholder="-"
                  onChange={(e) => commitItems(items.map((x) => (x.id === primarySel.id ? { ...x, partNumber: e.target.value } : x)))}
                  className={`w-9 h-[24px] px-1 rounded border font-mono text-center ${ui.input}`}
                />
              </label>
            )}
            <button type="button" onClick={() => handleAlign('left')} title="왼쪽 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignStartVertical className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleAlign('centerH')} title="수평 중앙 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleAlign('right')} title="오른쪽 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignEndVertical className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleAlign('top')} title="위쪽 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignStartHorizontal className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleAlign('centerV')} title="수직 중앙 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignCenterVertical className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleAlign('bottom')} title="아래쪽 정렬" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><AlignEndHorizontal className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleFlipSelected('h')} title="좌우 반전" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><FlipHorizontal2 className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleFlipSelected('v')} title="상하 반전" className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}><FlipVertical2 className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => handleRunOffsetPath(offsetValMm)} className={`h-[26px] px-2 rounded-md border whitespace-nowrap cursor-pointer ${ui.btn}`}>+오프셋({offsetValMm}mm)</button>
            <button type="button" onClick={() => handleRunOffsetPath(-offsetValMm)} className={`h-[26px] px-2 rounded-md border whitespace-nowrap cursor-pointer ${ui.btn}`}>-내벽</button>
            <input type="number" min={1} max={20} step={0.5} value={offsetValMm} onChange={(e) => setOffsetValMm(Number(e.target.value))} className={`w-11 h-[26px] px-1 rounded border font-mono text-center ${ui.input}`} />
            {selectedIds.length >= 2 && (
              <>
                <button type="button" onClick={() => handlePathfinder('unite')} className="h-[26px] px-2 rounded-md bg-[#1C2120] text-white inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"><Combine className="w-3 h-3" /> 합치기<PlanLockPill featureKey="vector_pathfinder" /></button>
                <button type="button" onClick={() => handlePathfinder('subtract')} className="h-[26px] px-2 rounded-md bg-[#C47B6A] text-white whitespace-nowrap cursor-pointer">앞면빼기</button>
                <button type="button" onClick={() => handlePathfinder('intersect')} className="h-[26px] px-2 rounded-md bg-[#0F766E] text-white whitespace-nowrap cursor-pointer">교차</button>
              </>
            )}
            {selectedIds.length === 1 && primarySel?.kind === 'path' && (
              <button type="button" onClick={() => setTool((t) => (t === 'node' ? 'select' : 'node'))} className={`h-[26px] px-2 rounded-md border inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${tool === 'node' ? 'bg-sky-600 text-white border-sky-600' : ui.btn}`}>
                <Waypoints className="w-3 h-3" /> 점편집
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const dupes = items.filter((it) => selectedIds.includes(it.id)).map((it) => ({ ...translateItem(it, 6, 6), id: uid(it.kind) }));
                commitItems([...items, ...dupes]);
                setSelectedIds(dupes.map((d) => d.id));
              }}
              title="복제 (Ctrl+D)"
              className={`h-[26px] px-1.5 rounded-md border cursor-pointer ${ui.btn}`}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const s = new Set(selectedIds);
                commitItems(items.filter((x) => !s.has(x.id)));
                setSelectedIds([]);
              }}
              className="h-[26px] px-2 rounded-md bg-rose-600 text-white whitespace-nowrap cursor-pointer"
            >
              삭제
            </button>
          </div>
        )}

        {/* 우측 슬라이드 레이어 패널 */}
        {layersOpen && viewMode === 'draw' && (
          <div className={`absolute top-2 right-2 bottom-2 w-[216px] rounded-2xl border flex flex-col overflow-hidden z-30 ${ui.dock}`}>
            <div className={`px-3 py-2 border-b flex items-center justify-between text-[11.5px] font-extrabold ${ui.bar}`}>
              <span>레이어 ({items.length})</span>
              <button type="button" onClick={() => setLayersOpen(false)} className="p-0.5 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
              {items.length === 0 ? (
                <div className={`py-8 text-center text-[11px] ${ui.muted}`}>아직 요소가 없습니다.</div>
              ) : (
                [...items].reverse().map((it) => {
                  const sel = selectedIds.includes(it.id);
                  return (
                    <div
                      key={it.id}
                      onClick={() => setSelectedIds([it.id])}
                      className={`px-2 py-1.5 rounded-lg flex items-center justify-between gap-1 text-[11px] cursor-pointer ${sel ? 'bg-[#0F766E] text-white font-bold' : isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F1EC]'}`}
                    >
                      <span className="truncate flex-1">{it.name || it.kind}</span>
                      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button type="button" onClick={() => handleShiftOrder(it.id, 1)} className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                        <button type="button" onClick={() => handleShiftOrder(it.id, -1)} className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                        <button type="button" onClick={() => commitItems(items.map((x) => (x.id === it.id ? { ...x, hidden: !x.hidden } : x)))} className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer">{it.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}</button>
                        <button type="button" onClick={() => commitItems(items.map((x) => (x.id === it.id ? { ...x, locked: !x.locked } : x)))} className="p-0.5 opacity-75 hover:opacity-100 cursor-pointer">{it.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}</button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {fullCanvas && hoverZone !== 'bottom' && (
        <div onMouseEnter={() => openSimpleHover('bottom')} className="absolute bottom-0 left-20 right-20 h-[14px] z-[55] flex justify-center items-end">
          <button type="button" onClick={() => setHoverZone('bottom')} className={`mb-1 px-3 py-0.5 rounded-full border text-[9.5px] font-extrabold shadow-md backdrop-blur-md opacity-75 hover:opacity-100 cursor-pointer inline-flex items-center gap-1 ${ui.dock}`}>
            <ChevronUp className="w-3 h-3" /> 브러시 · 컬러 · 도구
          </button>
        </div>
      )}
      {(!fullCanvas || hoverZone === 'bottom') && (
      <div
        onMouseEnter={() => { if (fullCanvas) openSimpleHover('bottom'); }}
        onMouseLeave={() => { if (fullCanvas) closeSimpleHover(); }}
        className={fullCanvas ? 'absolute bottom-2 left-3 right-3 z-[60] rounded-2xl border shadow-2xl overflow-hidden backdrop-blur-xl' : 'shrink-0 w-full'}
      >
      {/* 4단: 하단 일러스트레이터 도구 & 손떨림 보정 & 컬러 독 */}
      {viewMode === 'draw' ? (
        <div className={`shrink-0 w-full px-2.5 sm:px-4 py-2 border-t flex flex-col items-center gap-1.5 z-30 ${ui.bar}`}>
          {/* 컨텍스트 1줄 바: 도형 / 글자 / 베지어 / 사진 */}
          {tool === 'shape' && (
            <div className={`px-2 py-1 rounded-xl border flex items-center gap-1 overflow-x-auto no-sb max-w-full ${ui.dock}`}>
              {VECTOR_STAMPS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleAddStamp(st.id)}
                  style={stampKind === st.id ? { backgroundColor: craftMeta.accent, color: '#FFFFFF', borderColor: craftMeta.accent } : undefined}
                  className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${stampKind === st.id ? '' : ui.btn}`}
                >
                  + {st.label}
                </button>
              ))}
            </div>
          )}

          {tool === 'text' && (
            <div className={`px-2 py-1 rounded-xl border flex items-center gap-1.5 max-w-full overflow-x-auto no-sb ${ui.dock}`}>
              <select value={fontId} onChange={(e) => setFontId(e.target.value)} className={`h-[28px] px-1.5 rounded-lg border text-[11px] font-bold outline-none ${ui.input}`}>
                {FONT_OPTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddText(); }}
                placeholder="문구 입력 (예: 생일축하해 / OPEN)"
                className={`h-[28px] w-[180px] sm:w-[240px] px-2.5 rounded-lg border text-[11.5px] font-bold outline-none ${ui.input}`}
              />
              <button type="button" onClick={handleAddText} style={{ backgroundColor: craftMeta.accent }} className="h-[28px] px-3 rounded-lg text-white text-[11.5px] font-bold whitespace-nowrap cursor-pointer">
                넣기
              </button>
            </div>
          )}

          {tool === 'bezier' && (
            <div className={`px-3 py-1 rounded-xl border flex items-center gap-2 text-[11px] font-bold ${ui.dock}`}>
              <span className={ui.muted}>클릭=직선 · 드래그=곡선 핸들 · 초록 첫점=닫힌 도형</span>
              {bezierDraft && (
                <button
                  type="button"
                  onClick={() => {
                    if (bezierDraft.nodes.length >= 2) {
                      const np = { id: uid('bz'), kind: 'path', name: '베지어 곡선', closed: false, nodes: bezierDraft.nodes, fill: 'none', stroke: strokeColor, strokeWidth: strokeMm, strokeDash, rotate: 0 };
                      commitItems([...items, np]);
                    }
                    setBezierDraft(null);
                  }}
                  className="h-[24px] px-2 rounded-md bg-sky-600 text-white cursor-pointer"
                >
                  선 완료
                </button>
              )}
            </div>
          )}

          {photoMenuOpen && (
            <div className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 max-w-full overflow-x-auto no-sb ${ui.dock}`}>
              <button type="button" onClick={() => underlayInputRef.current?.click()} className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}>
                <ImagePlus className="w-3.5 h-3.5" style={{ color: craftMeta.accent }} /> 밑그림 깔기
              </button>
              <button type="button" onClick={() => stickerInputRef.current?.click()} style={{ backgroundColor: craftMeta.accent }} className="h-[28px] px-2.5 rounded-lg text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer">
                <Scissors className="w-3.5 h-3.5" /> 배경 제거 스티커
              </button>
              {underlayImg && (
                <>
                  <input type="range" min={10} max={75} value={Math.round(underlayOp * 100)} onChange={(e) => setUnderlayOp(Number(e.target.value) / 100)} className="w-16" />
                  <button type="button" onClick={() => setUnderlayImg(null)} className="text-[11px] text-rose-500 font-bold whitespace-nowrap cursor-pointer">밑그림 제거</button>
                </>
              )}
            </div>
          )}

          {/* 1행: 채움/선 컬러 팔레트 + 손떨림 보정 슬라이더 + 선 굵기/스타일 + 대칭 */}
          <div className="w-full max-w-[980px] flex items-center justify-between gap-2 overflow-x-auto no-sb">
            <div className="flex items-center gap-1.5 shrink-0">
              {PALETTE.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.name}
                  onClick={() => {
                    setFillColor(sw.hex);
                    if (tool === 'pen') setStrokeColor(sw.hex);
                    if (selectedIds.length) {
                      const selSet = new Set(selectedIds);
                      commitItems(items.map((it) => {
                        if (!selSet.has(it.id)) return it;
                        if (it.kind === 'text') return { ...it, color: sw.hex };
                        if (it.kind === 'stroke') return { ...it, stroke: sw.hex };
                        return { ...it, fill: sw.hex };
                      }));
                    }
                  }}
                  style={{ backgroundColor: sw.hex }}
                  className={`w-[20px] h-[20px] rounded-full border shrink-0 cursor-pointer ${fillColor.toLowerCase() === sw.hex.toLowerCase() ? 'ring-2 ring-offset-1 ring-[#0F766E] scale-110 border-black/30' : 'border-black/20'}`}
                />
              ))}
              <input type="color" value={fillColor} onChange={(e) => { setFillColor(e.target.value); if (tool === 'pen') setStrokeColor(e.target.value); }} className="w-[20px] h-[20px] rounded-full border-0 bg-transparent cursor-pointer shrink-0" />
            </div>

            <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-black/10 dark:border-white/10 text-[10.5px]">
              <label className="inline-flex items-center gap-1 font-mono shrink-0" title="Pulled-String + Chaikin 실시간 손떨림 보정">
                <span className={ui.muted}>손떨림 {stabilizerPct}%</span>
                <input type="range" min={0} max={100} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-14" />
              </label>
              <label className="inline-flex items-center gap-1 font-mono shrink-0">
                <span className={ui.muted}>선</span>
                <input type="range" min={0.5} max={6.0} step={0.5} value={strokeMm} onChange={(e) => setStrokeMm(Number(e.target.value))} className="w-12" />
              </label>
              <button type="button" onClick={() => setStrokeDash((d) => (d === 'solid' ? 'dashed' : d === 'dashed' ? 'dotted' : 'solid'))} className={`h-[22px] px-1.5 rounded border font-bold cursor-pointer ${ui.btn}`}>
                {strokeDash === 'solid' ? '실선' : strokeDash === 'dashed' ? '파선' : '점선'}
              </button>
              <button type="button" onClick={() => setMirrorMode((m) => (m === 'none' ? 'v' : m === 'v' ? 'h' : 'none'))} className={`h-[22px] px-1.5 rounded border font-bold cursor-pointer ${mirrorMode !== 'none' ? 'bg-[#0F766E] text-white border-[#0F766E]' : ui.btn}`}>
                {mirrorMode === 'none' ? '대칭OFF' : mirrorMode === 'v' ? '좌우대칭' : '상하대칭'}
              </button>
              <button type="button" onClick={() => setQuickShapeOn((v) => !v)} className={`h-[22px] px-1.5 rounded border font-bold inline-flex items-center gap-0.5 cursor-pointer ${quickShapeOn ? 'bg-emerald-600 text-white border-emerald-600' : ui.btn}`}>
                <Wand2 className="w-3 h-3" /> 보정
              </button>
            </div>
          </div>

          {/* 2행: 일러스트레이터 전체 핵심 툴바 */}
          <div className="w-full max-w-[980px] flex items-center justify-between gap-1.5 overflow-x-auto no-sb">
            <div className="flex items-center gap-1 shrink-0">
              {[
                { id: 'select', label: '선택', icon: MousePointer2 },
                { id: 'pen', label: '브러시', icon: Brush },
                { id: 'bezier', label: '베지어펜', icon: PenTool },
                { id: 'node', label: '점편집', icon: Waypoints },
                { id: 'shape', label: '도형', icon: Shapes },
                { id: 'text', label: '글자', icon: Type },
                { id: 'fill', label: '채우기', icon: PaintBucket },
                { id: 'eyedropper', label: '스포이드', icon: Pipette },
                { id: 'eraser', label: '지우개', icon: Eraser },
                { id: 'hand', label: '이동', icon: Hand }
              ].map((tl) => {
                const IC = tl.icon;
                const act = tool === tl.id && !photoMenuOpen;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() => { setTool(tl.id); setPhotoMenuOpen(false); if (tl.id !== 'bezier') setBezierDraft(null); }}
                    style={act ? { backgroundColor: craftMeta.accent, color: '#FFFFFF' } : undefined}
                    className={`h-[36px] sm:h-[32px] px-2.5 rounded-xl text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      act ? 'shadow-sm' : isDark ? 'hover:bg-white/[0.08] text-[#D8DFDD]' : 'hover:bg-[#F3F1EC] text-[#2C3331]'
                    }`}
                  >
                    <IC className="w-3.5 h-3.5 shrink-0" />
                    <span>{tl.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPhotoMenuOpen((v) => !v)}
                style={photoMenuOpen ? { backgroundColor: craftMeta.accent, color: '#FFFFFF' } : undefined}
                className={`h-[32px] px-2.5 rounded-xl text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  photoMenuOpen ? 'shadow-sm' : isDark ? 'hover:bg-white/[0.08] text-[#D8DFDD]' : 'hover:bg-[#F3F1EC] text-[#2C3331]'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                <span>사진</span>
              </button>
            </div>

            <div className="flex items-center gap-1 pl-2 border-l border-black/10 dark:border-white/10 shrink-0">
              <button type="button" disabled={!history.length} onClick={handleUndo} title="되돌리기 (Ctrl+Z)" className={`w-[30px] h-[30px] rounded-lg flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F1EC]'}`}><RotateCcw className="w-3.5 h-3.5" /></button>
              <button type="button" disabled={!future.length} onClick={handleRedo} title="다시실행 (Ctrl+Y)" className={`w-[30px] h-[30px] rounded-lg flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F1EC]'}`}><RotateCw className="w-3.5 h-3.5" /></button>
              <button
                type="button"
                onClick={() => {
                  if (items.length || underlayImg) {
                    commitItems([]); setUnderlayImg(null); setSelectedIds([]); setBezierDraft(null);
                    notify('A4 백지로 깔끔하게 비웠습니다.');
                  }
                }}
                className="h-[30px] px-2 rounded-lg text-rose-500 hover:bg-rose-500/10 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> 비우기
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className={`shrink-0 w-full px-4 py-2 border-t flex items-center justify-center gap-3 z-30 ${ui.bar}`}>
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} />
          <span className="text-[11.5px] font-bold truncate">{craftMeta.guideText}</span>
          <button type="button" onClick={handlePrintA4} style={{ backgroundColor: craftMeta.accent }} className="h-[28px] px-3 rounded-lg text-white text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer">
            1:1 실측 출력
          </button>
        </div>
      )}

      </div>
      )}

      {/* 저장/출력 4종 팝오버 */}
      {exportOpen && (
        <div className="fixed inset-0 z-50" onClick={() => setExportOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`absolute top-[92px] right-4 w-[240px] rounded-2xl border p-2 space-y-1 ${ui.dock}`}>
            <button type="button" onClick={handlePrintA4} className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2 text-[12px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <Printer className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} /> A4 1:1 실측 PDF · 인쇄
            </button>
            <button type="button" onClick={handleSavePng} className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2 text-[12px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <Download className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} /> 300DPI 고해상도 PNG
            </button>
            <button type="button" onClick={handleSaveAcrylicIllustratorSvg} className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2 text-[12px] font-extrabold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <FileCode2 className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} /> 아크릴 커팅 일러스트 SVG <PlanLockPill featureKey="acrylic_vector" />
            </button>
            <button type="button" onClick={handleSaveSvg} className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2 text-[12px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <FileCode2 className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} /> 일러스트·실루엣 1:1 SVG <PlanLockPill featureKey="dxf_svg_export" />
            </button>
            <button type="button" onClick={handleSaveDxf} className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2 text-[12px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <FileCode2 className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} /> 실루엣 Basic DXF <PlanLockPill featureKey="dxf_svg_export" />
            </button>
            <button
              type="button"
              onClick={() => {
                sendStudioToBusinessOS({
                  craftKey: craftKey === 'glass' ? 'glass_art' : craftKey === 'foaming' ? 'foaming_ceramic' : craftKey,
                  craftLabel: craftMeta.label,
                  title,
                  widthMm: craftAnalytics.artW,
                  heightMm: craftAnalytics.artH,
                  materialCost: 6500,
                  sellPrice: 32000,
                  bomSummary: `${craftMeta.label} · ${craftAnalytics.artW}×${craftAnalytics.artH}mm · 요소 ${items.length}개`
                });
                setExportOpen(false);
                notify('경영OS(원가·견적·CRM·인스타/블로그)로 도안을 전송했습니다!');
              }}
              className="w-full h-[36px] px-3 rounded-xl bg-[#0F766E] text-white flex items-center justify-center gap-1.5 text-[11.5px] font-black cursor-pointer"
            >
              경영OS · SNS/견적 연동
            </button>
          </div>
        </div>
      )}

      {leadKitOpen && (
        <div className="fixed inset-0 z-[520] bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-5xl h-[92dvh] rounded-2xl overflow-hidden shadow-2xl border border-white/15">
            <BlossomGlassLeadOrderKit
              title={title}
              boardW={paperW}
              boardH={paperH}
              polylines={[
                ...items.filter((it) => !it.hidden && it.kind === 'path' && it.nodes?.length >= 2).map((it) => ({ points: it.nodes, closed: it.closed !== false })),
                ...items.filter((it) => !it.hidden && it.kind === 'stroke' && it.points?.length >= 2).map((it) => ({ points: it.points, closed: false }))
              ]}
              isDark={isDark}
              onNotify={notify}
              onClose={() => setLeadKitOpen(false)}
            />
          </div>
        </div>
      )}

      {/* 사용자 종이 규격 직접 입력 모달 */}
      {paperModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4" onClick={() => setPaperModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-xs rounded-2xl border p-4 space-y-3 ${ui.dock}`}>
            <div className="flex items-center justify-between text-[13.5px] font-extrabold">
              <span>종이 규격 직접 입력 (mm)</span>
              <button type="button" onClick={() => setPaperModalOpen(false)} className="p-0.5 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <label className="space-y-1">
                <span className={ui.muted}>가로 W (mm)</span>
                <input type="number" min={50} max={600} value={customWInput} onChange={(e) => setCustomWInput(Number(e.target.value))} className={`w-full h-8 px-2 rounded-lg border font-mono ${ui.input}`} />
              </label>
              <label className="space-y-1">
                <span className={ui.muted}>세로 H (mm)</span>
                <input type="number" min={50} max={600} value={customHInput} onChange={(e) => setCustomHInput(Number(e.target.value))} className={`w-full h-8 px-2 rounded-lg border font-mono ${ui.input}`} />
              </label>
            </div>
            <div className="flex justify-end gap-1.5">
              <button type="button" onClick={() => setPaperModalOpen(false)} className={`h-8 px-3 rounded-lg border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button
                type="button"
                onClick={() => {
                  const w = Math.max(50, Math.min(600, Number(customWInput) || 210));
                  const h = Math.max(50, Math.min(600, Number(customHInput) || 297));
                  setPaperId('custom'); setPaperW(w); setPaperH(h); setCustomHolePos(null); setPaperModalOpen(false);
                  notify(`사용자 용지 규격 (${w}×${h}mm) 적용 완료`);
                }}
                style={{ backgroundColor: craftMeta.accent }}
                className="h-8 px-4 rounded-lg text-white text-[11.5px] font-bold cursor-pointer"
              >
                적용
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
