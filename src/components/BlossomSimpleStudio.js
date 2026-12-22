// src/components/BlossomSimpleStudio.js
// 블라썸토퍼 아틀리에 Pro v23.0 — 근본 심플 도안 스튜디오 (첫 화면)
// - 초등학교 1학년도 3초 만에 이해하는 6대 기본기(그리기·도형·글자·색칠·사진·이동/지우개)
// - 이 기본기 하나로 공방 5대 품목(글라스아트·토퍼·슈링클스·제스모나이트·발포세라믹) 실물 미리보기·A4 1:1 도안·PNG·SVG까지 완결
// - 찌그러짐·짤림·줄바뀜 0% (표준 Tailwind v3 클래스 + 단일 행 flex-nowrap + 에디토리얼 풀블리드 캔버스)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowRight,
  Download,
  Eraser,
  Eye,
  FileCode2,
  ImagePlus,
  Move,
  PaintBucket,
  PenTool,
  Printer,
  RotateCcw,
  RotateCw,
  Scissors,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Wand2
} from 'lucide-react';
import {
  stabilizeStrokePoint,
  recognizeQuickShape,
  smartRemoveBackground
} from './BlossomProCreativeEngine';
import { triggerFileDownload } from './BlossomStudioShell';

function uid(prefix = 'sm') {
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

// 5대 공방 심플 프리셋
const SIMPLE_CRAFTS = [
  {
    id: 'glass_pro',
    key: 'glass',
    label: '글라스아트',
    accent: '#0F766E',
    defaultPlate: 'blank',
    baseW: 140,
    baseH: 140,
    previewTitle: '창가 햇살 스테인드글라스 미리보기',
    unitGuide: '투명 아크릴 · 3mm 납선 · 컬러 유리 시트지'
  },
  {
    id: 'topper_pro',
    key: 'topper',
    label: '토퍼',
    accent: '#C47B6A',
    defaultPlate: 'blank',
    baseW: 160,
    baseH: 130,
    previewTitle: '350g 흑지 받침 입체 토퍼 미리보기',
    unitGuide: '350g 흑지 베이스 · +4.5mm 오프셋 · 아크릴 막대'
  },
  {
    id: 'shrink_pro',
    key: 'shrinkles',
    label: '슈링클스',
    accent: '#6E4E65',
    defaultPlate: 'blank',
    baseW: 105,
    baseH: 114,
    previewTitle: '오븐 수축(42%) + UV레진 키링 미리보기',
    unitGuide: '원판 10.5cm → 구운 후 약 4.4cm · 두께 1.8mm'
  },
  {
    id: 'jesmo_pro',
    key: 'jesmonite',
    label: '제스모나이트',
    accent: '#5A6E5C',
    defaultPlate: 'blank',
    baseW: 170,
    baseH: 115,
    previewTitle: 'AC100 스톤 트레이 오브제 미리보기',
    unitGuide: 'AC100 2.5:1 배합 · 측벽 9mm · 무광 실러'
  },
  {
    id: 'foam_pro',
    key: 'foaming',
    label: '발포세라믹',
    accent: '#8C5B44',
    defaultPlate: 'blank',
    baseW: 150,
    baseH: 110,
    previewTitle: '제주 현무암 다공성 오브제 미리보기',
    unitGuide: '분말:물 100:38 · 안전 주입 85% · 스칸디아모스'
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

const STAMP_SHAPES = [
  { id: 'circle', label: '동그라미' },
  { id: 'rect', label: '네모' },
  { id: 'heart', label: '하트' },
  { id: 'star', label: '별' },
  { id: 'flower', label: '꽃' },
  { id: 'cloud', label: '구름' },
  { id: 'leaf', label: '나뭇잎' }
];

const SIMPLE_PALETTE = [
  { hex: '#1E293B', name: '차콜 블랙' },
  { hex: '#FFFFFF', name: '밀키 화이트' },
  { hex: '#F29CB0', name: '로즈 핑크' },
  { hex: '#F26B7A', name: '코랄 레드' },
  { hex: '#F6DC78', name: '버터 옐로우' },
  { hex: '#E89B3C', name: '허니 앰버' },
  { hex: '#6DD3C2', name: '민트 글라스' },
  { hex: '#5FA67A', name: '세이지 그린' },
  { hex: '#60B6E8', name: '스카이 블루' },
  { hex: '#2855C8', name: '코발트 블루' },
  { hex: '#B09AE8', name: '라벤더 오팔' },
  { hex: '#9A6B4F', name: '코코아 브라운' }
];

// 판 외곽 패스 (400×400 논리 좌표계 기준)
function buildPlatePath400(shape) {
  if (shape === 'blank') {
    return 'M 14 14 L 386 14 L 386 386 L 14 386 Z';
  }
  if (shape === 'circle') {
    return 'M 200 32 A 168 168 0 1 0 200.1 32 Z';
  }
  if (shape === 'arch') {
    return 'M 54 368 L 54 176 A 146 146 0 0 1 346 176 L 346 368 Z';
  }
  if (shape === 'heart') {
    return 'M 200 356 C 84 282 32 206 32 134 C 32 76 76 42 128 42 C 164 42 188 64 200 92 C 212 64 236 42 272 42 C 324 42 368 76 368 134 C 368 206 316 282 200 356 Z';
  }
  if (shape === 'cloud') {
    return 'M 98 318 L 302 318 C 344 318 370 286 366 248 C 362 214 334 190 298 190 C 288 132 242 104 194 108 C 146 112 114 146 106 190 C 60 190 30 222 34 260 C 38 296 64 318 98 318 Z';
  }
  return 'M 62 42 L 338 42 Q 362 42 362 66 L 362 334 Q 362 358 338 358 L 62 358 Q 38 358 38 334 L 38 66 Q 38 42 62 42 Z';
}

// 도장 벡터 도형 패스 생성 (중심 cx, cy, 반지름 r)
function buildStampPath(kind, cx, cy, r) {
  if (kind === 'circle') {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx + 0.01} ${cy - r} Z`;
  }
  if (kind === 'rect') {
    const x0 = cx - r, y0 = cy - r * 0.82, w = r * 2, h = r * 1.64, cr = Math.min(12, r * 0.25);
    return `M ${x0 + cr} ${y0} L ${x0 + w - cr} ${y0} Q ${x0 + w} ${y0} ${x0 + w} ${y0 + cr} L ${x0 + w} ${y0 + h - cr} Q ${x0 + w} ${y0 + h} ${x0 + w - cr} ${y0 + h} L ${x0 + cr} ${y0 + h} Q ${x0} ${y0 + h} ${x0} ${y0 + h - cr} L ${x0} ${y0 + cr} Q ${x0} ${y0} ${x0 + cr} ${y0} Z`;
  }
  if (kind === 'heart') {
    return `M ${cx} ${cy + r * 0.92} C ${cx - r * 0.95} ${cy + r * 0.35} ${cx - r * 1.08} ${cy - r * 0.22} ${cx - r * 0.62} ${cy - r * 0.68} C ${cx - r * 0.32} ${cy - r * 0.96} ${cx - r * 0.06} ${cy - r * 0.68} ${cx} ${cy - r * 0.42} C ${cx + r * 0.06} ${cy - r * 0.68} ${cx + r * 0.32} ${cy - r * 0.96} ${cx + r * 0.62} ${cy - r * 0.68} C ${cx + r * 1.08} ${cy - r * 0.22} ${cx + r * 0.95} ${cy + r * 0.35} ${cx} ${cy + r * 0.92} Z`;
  }
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(ang) * rad).toFixed(1)} ${(cy + Math.sin(ang) * rad).toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  if (kind === 'flower') {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const a1 = a0 + Math.PI / 5;
      const a2 = a0 + (2 * Math.PI) / 5;
      const x1 = cx + Math.cos(a0) * r * 0.42;
      const y1 = cy + Math.sin(a0) * r * 0.42;
      const c1x = cx + Math.cos(a0 + 0.12) * r * 1.18;
      const c1y = cy + Math.sin(a0 + 0.12) * r * 1.18;
      const c2x = cx + Math.cos(a1 + 0.18) * r * 1.18;
      const c2y = cy + Math.sin(a1 + 0.18) * r * 1.18;
      const x2 = cx + Math.cos(a2) * r * 0.42;
      const y2 = cy + Math.sin(a2) * r * 0.42;
      if (i === 0) pts.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)}`);
      pts.push(`C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  if (kind === 'cloud') {
    return `M ${cx - r * 0.65} ${cy + r * 0.42} L ${cx + r * 0.65} ${cy + r * 0.42} C ${cx + r * 0.98} ${cy + r * 0.42} ${cx + r * 1.02} ${cy - r * 0.05} ${cx + r * 0.66} ${cy - r * 0.12} C ${cx + r * 0.60} ${cy - r * 0.62} ${cx + r * 0.06} ${cy - r * 0.72} ${cx - r * 0.14} ${cy - r * 0.44} C ${cx - r * 0.48} ${cy - r * 0.56} ${cx - r * 0.88} ${cy - r * 0.28} ${cx - r * 0.80} ${cy + r * 0.04} C ${cx - r * 1.04} ${cy + r * 0.12} ${cx - r * 0.94} ${cy + r * 0.42} ${cx - r * 0.65} ${cy + r * 0.42} Z`;
  }
  // leaf
  return `M ${cx - r * 0.75} ${cy + r * 0.65} C ${cx - r * 0.65} ${cy - r * 0.45} ${cx + r * 0.15} ${cy - r * 0.85} ${cx + r * 0.82} ${cy - r * 0.72} C ${cx + r * 0.72} ${cy + r * 0.15} ${cx + r * 0.15} ${cy + r * 0.75} ${cx - r * 0.75} ${cy + r * 0.65} Z`;
}

export default function BlossomSimpleStudio({
  isDark = false,
  onNotify,
  onOpenProStudio
}) {
  const [craftKey, setCraftKey] = useState('glass');
  const craftMeta = useMemo(
    () => SIMPLE_CRAFTS.find((c) => c.key === craftKey) || SIMPLE_CRAFTS[0],
    [craftKey]
  );

  const [title, setTitle] = useState('나의 첫 블라썸 도안');
  const [plateShape, setPlateShape] = useState('blank');
  const canvasBoxRef = useRef(null);
  const [canvasCssSize, setCanvasCssSize] = useState({ w: 520, h: 455 });

  useEffect(() => {
    const el = canvasBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => {
      const bw = Math.max(220, el.clientWidth - 8);
      const bh = Math.max(180, el.clientHeight - 8);
      const ratio = 640 / 560;
      let w = bw;
      let h = w / ratio;
      if (h > bh) {
        h = bh;
        w = h * ratio;
      }
      setCanvasCssSize({ w: Math.floor(w), h: Math.floor(h) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [sizeScale, setSizeScale] = useState(1.0); // 0.8 | 1.0 | 1.25
  const [viewMode, setViewMode] = useState('draw'); // 'draw' | 'preview'
  const [lightAngleDeg, setLightAngleDeg] = useState(38);

  // 6대 근본 도구
  const [tool, setTool] = useState('pen'); // 'pen' | 'stamp' | 'text' | 'fill' | 'move' | 'eraser'
  const [stampKind, setStampKind] = useState('heart');
  const [autoShapeOn, setAutoShapeOn] = useState(true);
  const [color, setColor] = useState('#F29CB0');
  const [strokeSize, setStrokeSize] = useState(4.5); // 2.5 | 4.5 | 8.5
  const [textDraft, setTextDraft] = useState('');

  // 캔버스 오브젝트 (통합 단순 구조: stroke | shape | text | sticker)
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [liveStroke, setLiveStroke] = useState(null);

  // 밑그림 트레이싱
  const [underlayImg, setUnderlayImg] = useState(null);
  const [underlayOp, setUnderlayOp] = useState(0.32);

  // 저장/출력 팝오버 & 사진 팝오버
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false);

  const canvasRef = useRef(null);
  const underlayInputRef = useRef(null);
  const stickerInputRef = useRef(null);
  const imgCacheRef = useRef({});
  const [imgTick, setImgTick] = useState(0);
  const dragRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const commitItems = useCallback((nextItems) => {
    setHistory((h) => [items, ...h.slice(0, 29)]);
    setFuture([]);
    setItems(nextItems);
  }, [items]);

  const handleUndo = () => {
    if (!history.length) return;
    const [prev, ...rest] = history;
    setFuture((f) => [items, ...f.slice(0, 29)]);
    setHistory(rest);
    setItems(prev);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (!future.length) return;
    const [next, ...rest] = future;
    setHistory((h) => [items, ...h.slice(0, 29)]);
    setFuture(rest);
    setItems(next);
    setSelectedId(null);
  };

  const handleSelectCraft = (key) => {
    const found = SIMPLE_CRAFTS.find((c) => c.key === key);
    if (!found) return;
    setCraftKey(key);
    notify(`[${found.label}] 모드로 전환되었습니다.`);
  };

  const realW = Math.round(craftMeta.baseW * sizeScale);
  const realH = Math.round(craftMeta.baseH * sizeScale);
  const selectedItem = useMemo(() => items.find((it) => it.id === selectedId) || null, [items, selectedId]);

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

  // 도형 도장 바로 추가
  const handleStampAdd = (kind) => {
    setStampKind(kind);
    const r = 46;
    const cx = 200 + Math.round((Math.random() - 0.5) * 44);
    const cy = 200 + Math.round((Math.random() - 0.5) * 44);
    const newItem = {
      id: uid('sh'),
      kind: 'shape',
      stampKind: kind,
      cx,
      cy,
      r,
      fill: color,
      stroke: '#1E293B',
      strokeWidth: 4,
      d: buildStampPath(kind, cx, cy, r)
    };
    commitItems([...items, newItem]);
    setSelectedId(newItem.id);
    setTool('move');
    notify(`도형 추가됨 — 드래그로 위치를 옮기거나 색칠해 보세요.`);
  };

  // 글자 바로 추가
  const handleAddText = () => {
    const txt = textDraft.trim() || 'BLOSSOM';
    const newItem = {
      id: uid('tx'),
      kind: 'text',
      text: txt,
      x: 200,
      y: 205,
      size: 36,
      color: color === '#FFFFFF' ? '#1E293B' : color
    };
    commitItems([...items, newItem]);
    setSelectedId(newItem.id);
    setTextDraft('');
    setTool('move');
    notify(`"${txt}" 글자가 놓였습니다. 드래그로 원하는 곳에 옮기세요.`);
  };

  // 사진 밑그림 올리기
  const handleUploadUnderlay = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        setViewMode('draw');
        setTool('pen');
        setPhotoMenuOpen(false);
        notify('밑그림이 깔렸습니다. 펜으로 선을 따라 그려보세요.');
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // 사진 배경 자동 제거 스티커 올리기
  const handleUploadCutoutSticker = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const res = smartRemoveBackground(im, { tolerance: 36, feather: 2, maxSide: 460, tightenCrop: true });
        const aspect = res.width / Math.max(1, res.height);
        const w = aspect >= 1 ? 150 : Math.round(150 * aspect);
        const h = aspect >= 1 ? Math.round(150 / aspect) : 150;
        const newItem = {
          id: uid('stk'),
          kind: 'sticker',
          src: res.dataUrl,
          x: Math.round(200 - w / 2),
          y: Math.round(200 - h / 2),
          w,
          h
        };
        commitItems([...items, newItem]);
        setSelectedId(newItem.id);
        setViewMode('draw');
        setTool('move');
        setPhotoMenuOpen(false);
        notify('배경이 자동 제거된 스티커가 배치되었습니다.');
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // =====================================================================
  // 핵심 캔버스 렌더러 (2D 도안 모드 + 5대 공방 실물 미리보기 모드 통합!)
  // =====================================================================
  const drawArtworkItems = useCallback((ctx, renderStyle = 'draw') => {
    const isGlass = renderStyle === 'glass';
    const isShrink = renderStyle === 'shrinkles';
    const isTopper = renderStyle === 'topper';

    items.forEach((it, idx) => {
      ctx.save();
      if (it.kind === 'shape' && it.d) {
        const p2d = new Path2D(it.d);
        if (it.fill && it.fill !== 'none') {
          ctx.fillStyle = it.fill;
          ctx.globalAlpha = isGlass ? 0.80 : 0.96;
          ctx.fill(p2d);
          if (isGlass) {
            ctx.save();
            ctx.clip(p2d);
            ctx.strokeStyle = 'rgba(255,255,255,0.32)';
            ctx.lineWidth = 2.2;
            for (let w = 0; w < 6; w++) {
              const wy = 40 + w * 60;
              ctx.beginPath();
              ctx.moveTo(0, wy);
              ctx.bezierCurveTo(140, wy - 14, 260, wy + 14, 400, wy);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        ctx.globalAlpha = 1;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (isGlass) {
          ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 7.5; ctx.stroke(p2d);
          ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4.6; ctx.stroke(p2d);
          ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 1.4; ctx.stroke(p2d);
        } else if (!isTopper) {
          ctx.strokeStyle = it.stroke || '#1E293B';
          ctx.lineWidth = it.strokeWidth || 3.5;
          ctx.stroke(p2d);
        }
      } else if (it.kind === 'stroke' && it.points?.length) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const drawPath = () => {
          ctx.beginPath();
          ctx.moveTo(it.points[0].x, it.points[0].y);
          if (it.points.length === 1) {
            ctx.lineTo(it.points[0].x + 0.2, it.points[0].y + 0.2);
          } else {
            for (let i = 1; i < it.points.length - 1; i++) {
              const mx = (it.points[i].x + it.points[i + 1].x) * 0.5;
              const my = (it.points[i].y + it.points[i + 1].y) * 0.5;
              ctx.quadraticCurveTo(it.points[i].x, it.points[i].y, mx, my);
            }
            const last = it.points[it.points.length - 1];
            ctx.lineTo(last.x, last.y);
          }
          ctx.stroke();
        };
        if (isGlass) {
          ctx.strokeStyle = '#1E293B'; ctx.lineWidth = Math.max(5.5, it.width + 2.5); drawPath();
          ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = Math.max(3.4, it.width); drawPath();
        } else {
          ctx.strokeStyle = it.color;
          ctx.lineWidth = isShrink ? it.width * 1.15 : it.width;
          drawPath();
        }
      } else if (it.kind === 'text') {
        ctx.font = `900 ${it.size || 36}px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (isTopper) {
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#18181B';
          ctx.lineWidth = 10;
          ctx.strokeText(it.text, it.x, it.y);
        }
        ctx.fillStyle = it.color || '#1E293B';
        ctx.fillText(it.text, it.x, it.y);
      } else if (it.kind === 'sticker' && imgCacheRef.current[it.src]) {
        ctx.drawImage(imgCacheRef.current[it.src], it.x, it.y, it.w, it.h);
      }

      // 선택 박스 (도안 편집 모드일 때만)
      if (renderStyle === 'draw' && selectedId === it.id) {
        ctx.strokeStyle = craftMeta.accent;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        if (it.kind === 'shape') {
          ctx.strokeRect(it.cx - it.r - 6, it.cy - it.r - 6, (it.r + 6) * 2, (it.r + 6) * 2);
        } else if (it.kind === 'text') {
          const wEst = Math.max(60, (it.text || '').length * (it.size || 36) * 0.72);
          ctx.strokeRect(it.x - wEst / 2 - 8, it.y - (it.size || 36) * 0.65, wEst + 16, (it.size || 36) * 1.3);
        } else if (it.kind === 'sticker') {
          ctx.strokeRect(it.x - 4, it.y - 4, it.w + 8, it.h + 8);
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
      void idx;
    });
  }, [items, selectedId, craftMeta.accent]);

  const renderMainCanvas = useCallback((targetCanvas, hiRes = false) => {
    if (!targetCanvas) return;
    const W = 640;
    const H = 560;
    const dpr = hiRes ? 2 : Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== W * dpr || targetCanvas.height !== H * dpr) {
      targetCanvas.width = W * dpr;
      targetCanvas.height = H * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const plateD = buildPlatePath400(plateShape);
    const platePath = new Path2D(plateD);

    if (viewMode === 'draw') {
      // [모드 A] 깔끔한 2D 심플 도안 캔버스
      ctx.fillStyle = isDark ? '#15181A' : '#F4F2ED';
      ctx.fillRect(0, 0, W, H);

      // 미세 도트 패턴
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(28,33,32,0.08)';
      for (let gx = 24; gx < W; gx += 24) {
        for (let gy = 24; gy < H; gy += 24) {
          ctx.beginPath(); ctx.arc(gx, gy, 0.9, 0, Math.PI * 2); ctx.fill();
        }
      }

      const ox = (W - 440) / 2;
      const oy = (H - 440) / 2;
      const sc = 440 / 400;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sc, sc);

      // 판 그림자 + 화이트 캔버스 판
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(24,24,27,0.09)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.fill(platePath);
      ctx.restore();

      ctx.save();
      ctx.clip(platePath);
      if (underlayImg) {
        ctx.globalAlpha = underlayOp;
        const ar = (underlayImg.width || 1) / Math.max(1, underlayImg.height || 1);
        const uw = ar >= 1 ? 300 : 300 * ar;
        const uh = ar >= 1 ? 300 / ar : 300;
        ctx.drawImage(underlayImg, (400 - uw) / 2, (400 - uh) / 2, uw, uh);
        ctx.globalAlpha = 1;
      }
      drawArtworkItems(ctx, 'draw');

      // 실시간 펜 그리기 선
      if (liveStroke && liveStroke.points.length > 0) {
        ctx.strokeStyle = liveStroke.color;
        ctx.lineWidth = liveStroke.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(liveStroke.points[0].x, liveStroke.points[0].y);
        for (let i = 1; i < liveStroke.points.length; i++) {
          ctx.lineTo(liveStroke.points[i].x, liveStroke.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 백지('blank') 모드일 때는 아무 도안/점선/구멍도 강제로 그리지 않음 (순수 백지 도화지!)
      if (plateShape === 'blank') {
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(28,33,32,0.12)';
        ctx.lineWidth = 1.0;
        ctx.stroke(platePath);
      } else {
        ctx.strokeStyle = craftMeta.accent;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 4]);
        ctx.stroke(platePath);
        ctx.setLineDash([]);
        if (craftKey === 'glass' || craftKey === 'shrinkles') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = craftMeta.accent;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(200, 56, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();

      // 하단 실측 mm 표기
      ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
      ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        craftKey === 'shrinkles'
          ? `원판 ${realW} × ${realH} mm  →  구운 후 약 ${Math.round(realW * 0.42)} × ${Math.round(realH * 0.42)} mm`
          : `실측 규격  ${realW} × ${realH} mm`,
        W / 2,
        H - 18
      );
    } else {
      // [모드 B] 5대 공방 실물 미리보기!
      if (craftKey === 'glass') {
        // 창가 원목 테이블 + 실시간 빛 각도 Caustics!
        const sky = ctx.createLinearGradient(0, 0, W, H * 0.72);
        sky.addColorStop(0, '#EDF5FA'); sky.addColorStop(0.6, '#FAF9F6'); sky.addColorStop(1, '#FDF4E3');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
        const tblY = H * 0.74;
        const wood = ctx.createLinearGradient(0, tblY, 0, H);
        wood.addColorStop(0, '#E8D5B7'); wood.addColorStop(1, '#BA9566');
        ctx.fillStyle = wood; ctx.fillRect(0, tblY, W, H - tblY);

        const rad = ((lightAngleDeg - 90) * Math.PI) / 180;
        const shiftX = Math.cos(rad) * 85;
        ctx.save();
        ctx.beginPath(); ctx.rect(0, tblY, W, H - tblY); ctx.clip();
        ctx.filter = 'blur(11px)';
        ctx.globalAlpha = 0.56;
        ctx.translate(W / 2 + shiftX, tblY + 10);
        ctx.transform(1.02, 0, Math.cos(rad) * 0.42, 0.28, -190, 0);
        ctx.scale(0.95, 0.95);
        drawArtworkItems(ctx, 'glass');
        ctx.restore();

        // 상단 실버 체인
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(W / 2 - 75, 110); ctx.lineTo(W / 2, 18); ctx.lineTo(W / 2 + 75, 110); ctx.stroke();
        ctx.setLineDash([]);

        const sc = 360 / 400;
        ctx.save();
        ctx.translate((W - 360) / 2, 74);
        ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(242,249,254,0.68)';
        ctx.fill(platePath);
        ctx.save();
        ctx.clip(platePath);
        for (let i = 0; i < 65; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(148,163,184,0.12)';
          ctx.beginPath(); ctx.arc(hash2(i, 1, 7) * 400, hash2(i, 2, 7) * 400, 3 + hash2(i, 3, 7) * 7, 0, Math.PI * 2); ctx.fill();
        }
        drawArtworkItems(ctx, 'glass');
        ctx.restore();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 9; ctx.stroke(platePath);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 3; ctx.stroke(platePath);
        ctx.restore();
      } else if (craftKey === 'topper') {
        // 350g 흑지 베이스 + 아크릴 막대 + 생크림 케이크 실루엣
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#FBF9F6'); bg.addColorStop(1, '#EFEAE2');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // 케이크 상단
        ctx.fillStyle = '#FDF6E9';
        ctx.beginPath(); ctx.ellipse(W / 2, H - 30, 175, 58, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#E5DCCB'; ctx.lineWidth = 2; ctx.stroke();
        // 아크릴 투명 막대
        ctx.fillStyle = 'rgba(224,242,254,0.72)';
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1.5;
        ctx.fillRect(W / 2 - 5, 340, 10, 180);
        ctx.strokeRect(W / 2 - 5, 340, 10, 180);

        const sc = 330 / 400;
        ctx.save();
        ctx.translate((W - 330) / 2, 46);
        ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(24,24,27,0.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#1E1D1B';
        ctx.fill(platePath);
        ctx.shadowColor = 'transparent';
        ctx.save();
        ctx.clip(platePath);
        drawArtworkItems(ctx, 'topper');
        ctx.restore();
        ctx.restore();
      } else if (craftKey === 'shrinkles') {
        // 오븐 열수축 후 42% 축소 + UV레진 유리 광택 + 실버 키링 D링!
        const bg = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * 0.7);
        bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, '#EDE7EC');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        // 실버 키링 고리
        ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(W / 2, 118, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(W / 2, 118, 28, 0, Math.PI * 2); ctx.stroke();

        const sc = 250 / 400;
        ctx.save();
        ctx.translate((W - 250) / 2, 142);
        ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(30,20,28,0.24)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#FAF8F5';
        ctx.fill(platePath);
        ctx.shadowColor = 'transparent';
        ctx.save();
        ctx.clip(platePath);
        drawArtworkItems(ctx, 'shrinkles');
        // UV 레진 유리 도밍 하이라이트
        const sheen = ctx.createLinearGradient(40, 40, 260, 260);
        sheen.addColorStop(0, 'rgba(255,255,255,0.58)');
        sheen.addColorStop(0.35, 'rgba(255,255,255,0.08)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, 0, 400, 400);
        ctx.restore();
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 5; ctx.stroke(platePath);
        ctx.restore();

        ctx.fillStyle = '#6E4E65'; ctx.font = '800 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`오븐 수축 완성: 약 ${Math.round(realW * 0.42)} × ${Math.round(realH * 0.42)} mm (두께 1.8mm · UV레진 마감)`, W / 2, H - 36);
      } else {
        // 제스모나이트 / 발포세라믹 오브제 스튜디오 프리뷰
        const isFoam = craftKey === 'foaming';
        const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.72);
        bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(1, isFoam ? '#EBE5DD' : '#EAECE8');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

        const sc = 370 / 400;
        ctx.save();
        ctx.translate((W - 370) / 2, 86);
        ctx.scale(sc, sc);
        ctx.shadowColor = 'rgba(28,24,20,0.22)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 14;
        ctx.fillStyle = isFoam ? '#494B4E' : '#F3EFE8';
        ctx.fill(platePath);
        ctx.shadowColor = 'transparent';
        ctx.save();
        ctx.clip(platePath);
        if (isFoam) {
          // 현무암 다공성 기공 텍스처
          for (let i = 0; i < 240; i++) {
            ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,15,18,0.45)';
            ctx.beginPath(); ctx.arc(hash2(i, 1, 3) * 400, hash2(i, 2, 3) * 400, 1.5 + hash2(i, 3, 3) * 4.5, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // 제스모나이트 미세 석고 테라조 입자
          const chips = ['#E57A93', '#5FA67A', '#D4B475', '#60B6E8'];
          for (let i = 0; i < 90; i++) {
            ctx.fillStyle = rgbaHex(chips[i % 4], 0.35);
            ctx.beginPath(); ctx.arc(hash2(i, 1, 5) * 400, hash2(i, 2, 5) * 400, 2 + hash2(i, 3, 5) * 6, 0, Math.PI * 2); ctx.fill();
          }
        }
        drawArtworkItems(ctx, 'draw');
        ctx.restore();
        ctx.strokeStyle = isFoam ? '#2A2C2E' : '#D6CEC2'; ctx.lineWidth = 10; ctx.stroke(platePath);
        ctx.restore();
      }
    }

    ctx.restore();
  }, [plateShape, viewMode, isDark, underlayImg, underlayOp, drawArtworkItems, liveStroke, craftMeta.accent, craftKey, realW, realH, lightAngleDeg]);

  useEffect(() => {
    renderMainCanvas(canvasRef.current, false);
  }, [renderMainCanvas, imgTick]);

  // 포인터 좌표 (400×400 논리 좌표계)
  const getLogicalPt = (e) => {
    const c = canvasRef.current;
    if (!c) return { x: 200, y: 200 };
    const rect = c.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 640;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 560;
    const ox = (640 - 440) / 2;
    const oy = (560 - 440) / 2;
    const sc = 440 / 400;
    return { x: (cx - ox) / sc, y: (cy - oy) / sc };
  };

  const hitTestItem = (pt) => {
    const ctx = canvasRef.current?.getContext('2d');
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.kind === 'shape' && it.d && ctx) {
        if (ctx.isPointInPath(new Path2D(it.d), pt.x, pt.y)) return it;
      } else if (it.kind === 'text') {
        const wEst = Math.max(60, (it.text || '').length * (it.size || 36) * 0.72);
        if (Math.abs(pt.x - it.x) <= wEst / 2 + 12 && Math.abs(pt.y - it.y) <= (it.size || 36) * 0.7) return it;
      } else if (it.kind === 'sticker') {
        if (pt.x >= it.x && pt.x <= it.x + it.w && pt.y >= it.y && pt.y <= it.y + it.h) return it;
      } else if (it.kind === 'stroke' && it.points?.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= Math.max(12, it.width + 6))) {
        return it;
      }
    }
    return null;
  };

  const handlePointerDown = (e) => {
    if (viewMode !== 'draw') return;
    const pt = getLogicalPt(e);

    if (tool === 'eraser') {
      const hit = hitTestItem(pt);
      if (hit) {
        commitItems(items.filter((x) => x.id !== hit.id));
        if (selectedId === hit.id) setSelectedId(null);
      }
      return;
    }

    if (tool === 'fill') {
      const hit = hitTestItem(pt);
      if (hit) {
        const next = items.map((x) => {
          if (x.id !== hit.id) return x;
          if (x.kind === 'shape') return { ...x, fill: color };
          if (x.kind === 'text') return { ...x, color };
          if (x.kind === 'stroke') return { ...x, color };
          return x;
        });
        commitItems(next);
        setSelectedId(hit.id);
      }
      return;
    }

    if (tool === 'move') {
      const hit = hitTestItem(pt);
      if (hit) {
        setSelectedId(hit.id);
        setHistory((h) => [items, ...h.slice(0, 29)]);
        dragRef.current = {
          id: hit.id,
          sx: pt.x,
          sy: pt.y,
          orig: { ...hit, points: hit.points ? hit.points.map((p) => ({ ...p })) : undefined }
        };
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (tool === 'pen') {
      setLiveStroke({ color, width: strokeSize, points: [{ x: pt.x, y: pt.y, t: Date.now() }] });
    }
  };

  const handlePointerMove = (e) => {
    if (viewMode !== 'draw') return;
    const pt = getLogicalPt(e);

    if (liveStroke) {
      const prev = liveStroke.points[liveStroke.points.length - 1];
      const st = stabilizeStrokePoint(prev, { x: pt.x, y: pt.y, t: Date.now() }, 60);
      if (Math.hypot(st.x - prev.x, st.y - prev.y) >= 1.5) {
        setLiveStroke((p) => (p ? { ...p, points: [...p.points, st] } : null));
      }
      return;
    }

    if (dragRef.current) {
      const { id, sx, sy, orig } = dragRef.current;
      const dx = pt.x - sx;
      const dy = pt.y - sy;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          if (it.kind === 'shape') {
            const ncx = Math.round(orig.cx + dx);
            const ncy = Math.round(orig.cy + dy);
            return { ...it, cx: ncx, cy: ncy, d: buildStampPath(it.stampKind, ncx, ncy, it.r) };
          }
          if (it.kind === 'text' || it.kind === 'sticker') {
            return { ...it, x: Math.round(orig.x + dx), y: Math.round(orig.y + dy) };
          }
          if (it.kind === 'stroke' && orig.points) {
            return { ...it, points: orig.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })) };
          }
          return it;
        })
      );
    }
  };

  const handlePointerUp = () => {
    if (liveStroke) {
      const pts = liveStroke.points;
      if (pts.length >= 2) {
        let added = null;
        if (autoShapeOn && pts.length >= 7) {
          const rec = recognizeQuickShape(pts);
          if (rec && (rec.shapeType === 'circle' || rec.shapeType === 'ellipse' || rec.shapeType === 'rect' || rec.shapeType === 'triangle')) {
            const cx = rec.cx || 200;
            const cy = rec.cy || 200;
            const r = Math.round(Math.max(18, rec.rx || (rec.w ? rec.w / 2 : 42)));
            added = {
              id: uid('sh'),
              kind: 'shape',
              stampKind: rec.shapeType === 'rect' ? 'rect' : 'circle',
              cx,
              cy,
              r,
              fill: color,
              stroke: '#1E293B',
              strokeWidth: 4,
              d: rec.svgD
            };
            notify(`${rec.label} 완료`);
          } else if (rec && rec.shapeType === 'line') {
            added = {
              id: uid('st'),
              kind: 'stroke',
              color: liveStroke.color,
              width: liveStroke.width,
              points: [{ x: rec.x1, y: rec.y1 }, { x: rec.x2, y: rec.y2 }]
            };
          }
        }
        if (!added) {
          added = { id: uid('st'), kind: 'stroke', color: liveStroke.color, width: liveStroke.width, points: pts };
        }
        commitItems([...items, added]);
      }
      setLiveStroke(null);
    }
    dragRef.current = null;
  };

  // 고화질 PNG 저장
  const handleSavePng = () => {
    const c = document.createElement('canvas');
    renderMainCanvas(c, true);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${title.replace(/\s+/g, '_')}_${craftMeta.label}.png`;
    a.click();
    setExportMenuOpen(false);
    notify('고화질 PNG 파일이 저장되었습니다.');
  };

  // 실루엣/레이저 1:1 mm SVG 저장
  const handleSaveSvg = () => {
    const plateD = buildPlatePath400(plateShape);
    const itemsXml = items.map((it) => {
      if (it.kind === 'shape') return `  <path d="${it.d}" fill="${it.fill || 'none'}" stroke="${it.stroke || '#1E293B'}" stroke-width="${it.strokeWidth || 3}" />`;
      if (it.kind === 'stroke') return `  <polyline points="${it.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${it.color}" stroke-width="${it.width}" stroke-linecap="round" stroke-linejoin="round" />`;
      if (it.kind === 'text') return `  <text x="${it.x}" y="${it.y}" text-anchor="middle" dominant-baseline="middle" font-size="${it.size}" font-weight="900" fill="${it.color}">${it.text}</text>`;
      return '';
    }).join('\n');
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${realW}mm" height="${realH}mm" viewBox="0 0 400 400">\n  <path d="${plateD}" fill="none" stroke="#1E293B" stroke-width="2" />\n${itemsXml}\n</svg>`;
    triggerFileDownload(svg, `${title.replace(/\s+/g, '_')}_1to1.svg`, 'image/svg+xml');
    setExportMenuOpen(false);
    notify('1:1 실측 SVG 도안이 저장되었습니다.');
  };

  // A4 1:1 실측 도안 인쇄 / PDF
  const handlePrintA4 = () => {
    const win = window.open('', '_blank', 'width=920,height=1080');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const c = document.createElement('canvas');
    const prevMode = viewMode;
    renderMainCanvas(c, true);
    void prevMode;
    const dataUrl = c.toDataURL('image/png');
    const usedColors = Array.from(new Set(items.map((it) => it.fill || it.color).filter(Boolean)));
    const swatchesHtml = usedColors
      .map((hex, i) => `<div style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;"><span style="width:14px;height:14px;border-radius:4px;background:${hex};border:1px solid #cbd5e1;display:inline-block;"></span>#${i + 1} ${SIMPLE_PALETTE.find((p) => p.hex.toLowerCase() === hex.toLowerCase())?.name || hex}</div>`)
      .join('');

    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title} — A4 1:1 도안</title>
      <style>
        @page{size:A4;margin:12mm;} body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:0;color:#18181B;}
        .hdr{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1.5px solid #18181B;padding-bottom:8px;margin-bottom:14px;}
        .art{display:flex;justify-content:center;padding:8mm 0;}
        .art img{width:${Math.min(175, realW)}mm;height:auto;border:1px dashed #cbd5e1;border-radius:8px;}
        .meta{border:1px solid #e2e8f0;border-radius:10px;padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;}
        .ruler{margin-top:14px;display:flex;align-items:center;justify-content:space-between;font-family:monospace;font-size:10px;color:#475569;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="no-print" style="padding:10px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;font-weight:800;">인쇄 설정에서 [실제 크기 / 배율 100%]를 선택해 주세요.</span>
        <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 실측 인쇄 / PDF 저장</button>
      </div>
      <div style="padding:6mm;">
        <div class="hdr">
          <div><div style="font-size:18px;font-weight:900;">${title} (${craftMeta.label})</div><div style="font-size:11.5px;color:#64748B;margin-top:2px;">실측 ${realW} × ${realH} mm · ${craftMeta.unitGuide}</div></div>
          <div style="font-size:11px;font-family:monospace;font-weight:800;color:${craftMeta.accent};">@blossom_topper_</div>
        </div>
        <div class="art"><img src="${dataUrl}" alt="도안" /></div>
        ${swatchesHtml ? `<div class="meta">${swatchesHtml}</div>` : ''}
        <div class="ruler">
          <div><div style="width:50mm;height:5px;border-bottom:1.5px solid #18181B;border-left:1.5px solid #18181B;border-right:1.5px solid #18181B;"></div><span style="display:block;margin-top:3px;">1:1 실측 확인자 50mm (5cm)</span></div>
          <div>BLOSSOM ATELIER SIMPLE STUDIO</div>
        </div>
      </div></body></html>`);
    win.document.close();
    setExportMenuOpen(false);
  };

  const ui = isDark
    ? {
        bg: 'bg-[#111315] text-[#F4F3F0]',
        bar: 'bg-[#171A1C] border-white/[0.08]',
        pillBg: 'bg-white/[0.06]',
        dock: 'bg-[#1B1F22]/95 border-white/[0.10] shadow-2xl',
        btn: 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.10] text-[#ECEEEB]',
        muted: 'text-[#8F9996]',
        input: 'bg-[#111315] border-white/[0.14] text-white'
      }
    : {
        bg: 'bg-[#F7F5F1] text-[#1C2120]',
        bar: 'bg-white border-[#E6E2DA]',
        pillBg: 'bg-[#EFECE6]',
        dock: 'bg-white/95 border-[#E2DDD4] shadow-xl',
        btn: 'bg-white hover:bg-[#F3F1EC] border-[#DFDAD0] text-[#1C2120]',
        muted: 'text-[#6B7370]',
        input: 'bg-[#FAF9F6] border-[#DDD8CE] text-[#1C2120]'
      };

  return (
    <div className={`h-full w-full min-w-0 flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input ref={underlayInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadUnderlay(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={stickerInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadCutoutSticker(e.target.files?.[0]); e.target.value = ''; }} />

      {/* 1. 초간단 단일 행 상단 컨트롤 바 (1024px 이상에서 100% 짤림 없음) */}
      <div className={`shrink-0 h-[44px] px-3 border-b flex items-center justify-between gap-2 flex-nowrap overflow-x-auto no-sb ${ui.bar}`}>
        {/* 좌측: 5대 공방 원클릭 필 */}
        <div className={`flex items-center p-0.5 rounded-lg flex-nowrap shrink-0 ${ui.pillBg}`}>
          {SIMPLE_CRAFTS.map((c) => {
            const act = craftKey === c.key;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => handleSelectCraft(c.key)}
                style={act ? { backgroundColor: c.accent, color: '#FFFFFF' } : undefined}
                className={`h-[28px] px-2.5 rounded-md text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${act ? 'shadow-sm' : ui.muted}`}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* 중앙: 제목(XL) + 선택형 가이드 틀(기본: 백지) + 크기 */}
        <div className="hidden md:flex items-center gap-1.5 flex-nowrap shrink-0">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`hidden 2xl:block h-[28px] w-[136px] px-2 rounded-lg border text-[11.5px] font-bold outline-none shrink-0 ${ui.input}`}
          />
          <div className={`flex items-center p-0.5 rounded-lg flex-nowrap shrink-0 ${ui.pillBg}`}>
            {PLATE_SHAPES.map((ps) => (
              <button
                key={ps.id}
                type="button"
                onClick={() => setPlateShape(ps.id)}
                className={`h-[24px] px-2 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  plateShape === ps.id ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#1C2120] shadow-sm') : ui.muted
                }`}
              >
                {ps.label}
              </button>
            ))}
          </div>
          <div className={`hidden xl:flex items-center p-0.5 rounded-lg flex-nowrap shrink-0 ${ui.pillBg}`}>
            {[{ v: 0.8, l: '소' }, { v: 1.0, l: '중' }, { v: 1.25, l: '대' }].map((sz) => (
              <button
                key={sz.l}
                type="button"
                onClick={() => setSizeScale(sz.v)}
                className={`h-[24px] px-2 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  sizeScale === sz.v ? (isDark ? 'bg-white/15 text-white' : 'bg-white text-[#1C2120] shadow-sm') : ui.muted
                }`}
              >
                {sz.l}
              </button>
            ))}
          </div>
        </div>

        {/* 우측: 3대 완성 액션 */}
        <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'draw' ? 'preview' : 'draw'))}
            style={viewMode === 'preview' ? { backgroundColor: craftMeta.accent, color: '#FFFFFF', borderColor: craftMeta.accent } : undefined}
            className={`h-[28px] px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${viewMode === 'preview' ? '' : ui.btn}`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>{viewMode === 'preview' ? '편집' : '미리보기'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExportMenuOpen((v) => !v)}
            style={{ backgroundColor: craftMeta.accent }}
            className="h-[28px] px-3 rounded-lg text-white text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>저장·인쇄</span>
          </button>

          {typeof onOpenProStudio === 'function' && (
            <button
              type="button"
              onClick={() => onOpenProStudio(craftMeta.id)}
              className={`h-[28px] px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
            >
              <span>전문가</span>
              <ArrowRight className="w-3 h-3 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* 저장/인쇄 깔끔한 플로팅 팝오버 */}
      {exportMenuOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setExportMenuOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute top-[104px] right-4 w-[240px] rounded-2xl border p-2 space-y-1 z-50 ${ui.dock}`}
          >
            <button type="button" onClick={handlePrintA4} className={`w-full h-[38px] px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <Printer className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} />
              <span className="whitespace-nowrap">A4 1:1 실측 도안 인쇄</span>
            </button>
            <button type="button" onClick={handleSavePng} className={`w-full h-[38px] px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <Download className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} />
              <span className="whitespace-nowrap">고화질 PNG 저장</span>
            </button>
            <button type="button" onClick={handleSaveSvg} className={`w-full h-[38px] px-3 rounded-xl flex items-center gap-2.5 text-[12.5px] font-bold cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F4F2ED]'}`}>
              <FileCode2 className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} />
              <span className="whitespace-nowrap">실루엣 커팅 SVG 저장</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. 중앙 대형 풀블리드 캔버스 (상단 바 + 하단 도구 바 사이 자동 맞춤, 짤림 0%) */}
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-2 sm:p-4 overflow-hidden relative">
        {/* 모바일/태블릿용 판 모양 컴팩트 필 */}
        <div className="flex lg:hidden items-center gap-1.5 mb-2 overflow-x-auto no-sb max-w-full shrink-0">
          {PLATE_SHAPES.map((ps) => (
            <button
              key={ps.id}
              type="button"
              onClick={() => setPlateShape(ps.id)}
              className={`h-[28px] px-2.5 rounded-full border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${plateShape === ps.id ? 'bg-[#1C2120] text-white border-[#1C2120]' : ui.btn}`}
            >
              {ps.label}
            </button>
          ))}
        </div>

        {/* 실물 미리보기 시 상단 안내 & 글라스아트 빛 각도 */}
        {viewMode === 'preview' && (
          <div className={`mb-2.5 px-3.5 py-1.5 rounded-full border flex items-center gap-3 text-[11.5px] font-bold shrink-0 ${ui.dock}`}>
            <span className="whitespace-nowrap" style={{ color: craftMeta.accent }}>{craftMeta.previewTitle}</span>
            {craftKey === 'glass' && (
              <label className="inline-flex items-center gap-1.5 font-mono text-[11px] shrink-0">
                <span className={ui.muted}>햇살 각도 {lightAngleDeg}°</span>
                <input type="range" min={0} max={360} value={lightAngleDeg} onChange={(e) => setLightAngleDeg(Number(e.target.value))} className="w-24" />
              </label>
            )}
          </div>
        )}

        {/* 메인 캔버스 (ResizeObserver 실측 픽셀 바인딩 -> 하단 툴바 짤림 0%) */}
        <div ref={canvasBoxRef} className="relative w-full h-full min-h-0 flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: `${canvasCssSize.w}px`, height: `${canvasCssSize.h}px` }}
            className={`rounded-2xl shadow-md touch-none ${
              viewMode === 'preview' ? 'cursor-default' : tool === 'move' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
            }`}
          />



          {/* 선택된 아이템 크기 조절 미니 필 */}
          {viewMode === 'draw' && selectedItem && (
            <div className={`absolute top-3 right-3 px-2.5 py-1.5 rounded-xl border flex items-center gap-2 text-[11px] font-bold ${ui.dock}`}>
              <span className={ui.muted}>크기</span>
              <input
                type="range"
                min={18}
                max={130}
                value={selectedItem.kind === 'shape' ? selectedItem.r : selectedItem.kind === 'text' ? selectedItem.size : selectedItem.w}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setItems((prev) =>
                    prev.map((it) => {
                      if (it.id !== selectedItem.id) return it;
                      if (it.kind === 'shape') return { ...it, r: v, d: buildStampPath(it.stampKind, it.cx, it.cy, v) };
                      if (it.kind === 'text') return { ...it, size: Math.max(14, Math.min(84, v)) };
                      if (it.kind === 'sticker') {
                        const rRatio = it.h / Math.max(1, it.w);
                        return { ...it, w: v * 1.8, h: Math.round(v * 1.8 * rRatio) };
                      }
                      return it;
                    })
                  );
                }}
                className="w-20"
              />
              <button
                type="button"
                onClick={() => { commitItems(items.filter((x) => x.id !== selectedItem.id)); setSelectedId(null); }}
                className="text-rose-500 hover:opacity-80 cursor-pointer whitespace-nowrap"
              >
                삭제
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. 하단 고정 근본 도구 독 (일반 flex 흐름 shrink-0 -> 모든 화면에서 100% 항상 노출!) */}
      {viewMode === 'draw' && (
        <div className={`shrink-0 w-full px-3 py-2 border-t flex flex-col items-center gap-2 z-30 ${ui.bar}`}>
          {/* 도구별 컨텍스트 1줄 바 (도형 선택 / 글자 입력 / 사진 선택 / 밑그림 조절) */}
          {tool === 'stamp' && (
            <div className={`px-2.5 py-1.5 rounded-2xl border flex items-center gap-1.5 overflow-x-auto no-sb max-w-full ${ui.dock}`}>
              {STAMP_SHAPES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStampAdd(st.id)}
                  style={stampKind === st.id ? { backgroundColor: craftMeta.accent, color: '#FFFFFF', borderColor: craftMeta.accent } : undefined}
                  className={`h-[30px] px-3 rounded-xl border text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${stampKind === st.id ? '' : ui.btn}`}
                >
                  + {st.label}
                </button>
              ))}
            </div>
          )}

          {tool === 'text' && (
            <div className={`px-2.5 py-1.5 rounded-2xl border flex items-center gap-2 ${ui.dock}`}>
              <input
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddText(); }}
                placeholder="넣을 글자를 입력하세요 (예: 생일축하해)"
                className={`h-[32px] w-[220px] sm:w-[260px] px-3 rounded-xl border text-[12px] font-bold outline-none ${ui.input}`}
              />
              <button
                type="button"
                onClick={handleAddText}
                style={{ backgroundColor: craftMeta.accent }}
                className="h-[32px] px-3.5 rounded-xl text-white text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                캔버스에 넣기
              </button>
            </div>
          )}

          {photoMenuOpen && (
            <div className={`px-3 py-2 rounded-2xl border flex items-center gap-2 flex-nowrap ${ui.dock}`}>
              <button
                type="button"
                onClick={() => underlayInputRef.current?.click()}
                className={`h-[32px] px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
              >
                <ImagePlus className="w-3.5 h-3.5" style={{ color: craftMeta.accent }} />
                <span>밑그림 깔고 따라그리기</span>
              </button>
              <button
                type="button"
                onClick={() => stickerInputRef.current?.click()}
                style={{ backgroundColor: craftMeta.accent }}
                className="h-[32px] px-3 rounded-xl text-white text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>배경 지운 스티커로 올리기</span>
              </button>
              {underlayImg && (
                <div className="flex items-center gap-1.5 pl-1 border-l border-black/10 dark:border-white/10">
                  <input type="range" min={10} max={75} value={Math.round(underlayOp * 100)} onChange={(e) => setUnderlayOp(Number(e.target.value) / 100)} className="w-16" />
                  <button type="button" onClick={() => setUnderlayImg(null)} className="text-[11px] text-rose-500 font-bold whitespace-nowrap cursor-pointer">밑그림 끄기</button>
                </div>
              )}
            </div>
          )}

          {/* 메인 플로팅 독: 1줄 색상 + 1줄 6대 도구 */}
          <div className={`px-3 py-2 rounded-2xl border flex flex-col gap-2 max-w-full ${ui.dock}`}>
            {/* 색상 12칩 + 굵기 3단 + 자동 도형 */}
            <div className="flex items-center justify-between gap-3 overflow-x-auto no-sb">
              <div className="flex items-center gap-1.5 shrink-0">
                {SIMPLE_PALETTE.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => setColor(sw.hex)}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-[22px] h-[22px] rounded-full border shrink-0 cursor-pointer transition-transform ${
                      color.toLowerCase() === sw.hex.toLowerCase() ? 'ring-2 ring-offset-1 ring-[#0F766E] scale-110 border-black/30' : 'border-black/20'
                    }`}
                  />
                ))}
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} title="직접 색상 고르기" className="w-[22px] h-[22px] rounded-full border-0 bg-transparent cursor-pointer shrink-0" />
              </div>

              <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-black/10 dark:border-white/10">
                {[{ s: 2.5, l: '얇게' }, { s: 4.5, l: '보통' }, { s: 8.5, l: '굵게' }].map((st) => (
                  <button
                    key={st.l}
                    type="button"
                    onClick={() => setStrokeSize(st.s)}
                    className={`h-[24px] px-2 rounded-md text-[10.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                      strokeSize === st.s ? (isDark ? 'bg-white/20 text-white' : 'bg-[#1C2120] text-white') : ui.muted
                    }`}
                  >
                    {st.l}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoShapeOn((v) => !v)}
                  title="대충 그려도 원·네모·직선으로 자동 보정"
                  className={`h-[24px] px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    autoShapeOn ? 'bg-emerald-600 text-white' : ui.muted
                  }`}
                >
                  <Wand2 className="w-3 h-3" /> 자동보정
                </button>
              </div>
            </div>

            {/* 6대 근본 도구 버튼 */}
            <div className="flex items-center justify-between gap-1.5 overflow-x-auto no-sb">
              <div className="flex items-center gap-1 shrink-0">
                {[
                  { id: 'pen', label: '그리기', icon: PenTool },
                  { id: 'stamp', label: '도형', icon: Shapes },
                  { id: 'text', label: '글자', icon: Type },
                  { id: 'fill', label: '색칠', icon: PaintBucket },
                  { id: 'move', label: '이동', icon: Move },
                  { id: 'eraser', label: '지우개', icon: Eraser }
                ].map((tl) => {
                  const IC = tl.icon;
                  const act = tool === tl.id && !photoMenuOpen;
                  return (
                    <button
                      key={tl.id}
                      type="button"
                      onClick={() => { setTool(tl.id); setPhotoMenuOpen(false); }}
                      style={act ? { backgroundColor: craftMeta.accent, color: '#FFFFFF' } : undefined}
                      className={`h-[34px] px-3 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        act ? 'shadow-sm' : isDark ? 'hover:bg-white/[0.08] text-[#D8DFDD]' : 'hover:bg-[#F3F1EC] text-[#2C3331]'
                      }`}
                    >
                      <IC className="w-4 h-4 shrink-0" />
                      <span>{tl.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setPhotoMenuOpen((v) => !v)}
                  style={photoMenuOpen ? { backgroundColor: craftMeta.accent, color: '#FFFFFF' } : undefined}
                  className={`h-[34px] px-3 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    photoMenuOpen ? 'shadow-sm' : isDark ? 'hover:bg-white/[0.08] text-[#D8DFDD]' : 'hover:bg-[#F3F1EC] text-[#2C3331]'
                  }`}
                >
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>사진</span>
                </button>
              </div>

              <div className="flex items-center gap-1 pl-2 border-l border-black/10 dark:border-white/10 shrink-0">
                <button type="button" disabled={!history.length} onClick={handleUndo} title="되돌리기" className={`w-[32px] h-[32px] rounded-xl flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F1EC]'}`}><RotateCcw className="w-4 h-4" /></button>
                <button type="button" disabled={!future.length} onClick={handleRedo} title="다시실행" className={`w-[32px] h-[32px] rounded-xl flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F1EC]'}`}><RotateCw className="w-4 h-4" /></button>
                <button
                  type="button"
                  onClick={() => {
                    if (items.length || underlayImg) {
                      commitItems([]);
                      setUnderlayImg(null);
                      setSelectedId(null);
                      notify('새 백지로 깔끔하게 비웠습니다.');
                    }
                  }}
                  title="전체 지우기"
                  className="h-[32px] px-2.5 rounded-xl text-rose-500 hover:bg-rose-500/10 text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>비우기</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 실물 미리보기 하단 심플 안내 바 */}
      {viewMode === 'preview' && (
        <div className={`shrink-0 w-full px-4 py-2.5 border-t flex items-center justify-center gap-3 z-30 ${ui.bar}`}>
          <Sparkles className="w-4 h-4 shrink-0" style={{ color: craftMeta.accent }} />
          <span className="text-[12px] font-bold whitespace-nowrap">{craftMeta.unitGuide}</span>
          <button
            type="button"
            onClick={handlePrintA4}
            style={{ backgroundColor: craftMeta.accent }}
            className="h-[30px] px-3 rounded-lg text-white text-[11.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            A4 도안 출력
          </button>
        </div>
      )}
    </div>
  );
}
