// src/components/BlossomPhotoCutout.js
// 블라썸토퍼 아틀리에 Pro v8.0 — 포토샵급 누끼 따기(배경제거 · 마술봉 · 브러시 지우개/복원 · 톤보정 · 모양마스크) + 실측 mm 배치 + 실루엣 커팅 오프셋 자동 생성
import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  FlipHorizontal2,
  Paintbrush,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import { polylineToBezierNodes } from './BlossomAutoTrace';

const CUTOUT_MASKS = [
  { id: 'none', label: '자유 누끼' },
  { id: 'circle', label: '원형' },
  { id: 'arch', label: '아치' },
  { id: 'heart', label: '하트' },
  { id: 'rounded', label: '라운드' }
];

const CRAFT_SIZE_PRESETS = {
  glass: [
    { label: '미니 썬캐처 (70mm)', mm: 70 },
    { label: '표준 아치 (110mm)', mm: 110 },
    { label: '대형 프레임 (150mm)', mm: 150 }
  ],
  topper: [
    { label: '얼굴·캐릭터 (65mm)', mm: 65 },
    { label: '메인 토퍼 (115mm)', mm: 115 },
    { label: '대형 케이크 (150mm)', mm: 150 }
  ],
  shrinkles: [
    { label: '구운후 25mm용 (원판 60mm)', mm: 60 },
    { label: '구운후 40mm 키링 (원판 95mm)', mm: 95 },
    { label: '구운후 55mm 그립톡 (원판 130mm)', mm: 130 }
  ],
  object: [
    { label: '코스터 (95mm)', mm: 95 },
    { label: '트레이 (145mm)', mm: 145 },
    { label: '오브제 (110mm)', mm: 110 }
  ]
};

// 알파 채널 외곽선 추출 -> 실루엣 커팅 오프셋(+mm) 벡터 자동 생성
function extractAlphaOuterOffsetPath(canvas, targetX, targetY, targetW, targetH, offsetMm = 3.0) {
  const sw = 220;
  const sc = Math.min(1, sw / Math.max(canvas.width, canvas.height));
  const w = Math.max(16, Math.round(canvas.width * sc));
  const h = Math.max(16, Math.round(canvas.height * sc));
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;

  // 알파 마스크 생성 + 오프셋만큼 팽창(Dilation)
  const rawMask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] > 40) rawMask[i] = 1;
  }

  const mmPerPx = targetW / Math.max(1, w);
  const padPx = Math.max(1, Math.min(28, Math.round((Number(offsetMm) || 0) / Math.max(0.05, mmPerPx))));
  const pw = w + padPx * 2 + 2;
  const ph = h + padPx * 2 + 2;
  const dil = new Uint8Array(pw * ph);

  // 원형 커널 팽창
  const r2 = padPx * padPx;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!rawMask[y * w + x]) continue;
      // 경계 픽셀만 팽창 (속도 10배 향상)
      const isInterior = x > 0 && x < w - 1 && y > 0 && y < h - 1 &&
        rawMask[y * w + x - 1] && rawMask[y * w + x + 1] && rawMask[(y - 1) * w + x] && rawMask[(y + 1) * w + x];
      const cx = x + padPx + 1, cy = y + padPx + 1;
      if (isInterior) {
        dil[cy * pw + cx] = 1;
      } else {
        for (let dy = -padPx; dy <= padPx; dy++) {
          for (let dx = -padPx; dx <= padPx; dx++) {
            if (dx * dx + dy * dy <= r2) {
              dil[(cy + dy) * pw + (cx + dx)] = 1;
            }
          }
        }
      }
    }
  }

  // 방향성 경계선 추적 -> 가장 큰 외곽 루프 1개 추출
  const stride = pw + 1;
  const adj = new Map();
  const addE = (ax, ay, bx, by) => {
    const k = ay * stride + ax;
    let a = adj.get(k);
    if (!a) { a = []; adj.set(k, a); }
    a.push(by * stride + bx);
  };
  for (let y = 1; y < ph - 1; y++) {
    for (let x = 1; x < pw - 1; x++) {
      if (!dil[y * pw + x]) continue;
      if (!dil[(y - 1) * pw + x]) addE(x, y, x + 1, y);
      if (!dil[y * pw + (x + 1)]) addE(x + 1, y, x + 1, y + 1);
      if (!dil[(y + 1) * pw + x]) addE(x + 1, y + 1, x, y + 1);
      if (!dil[y * pw + (x - 1)]) addE(x, y + 1, x, y);
    }
  }

  let bestPts = [];
  for (const [startK, list] of adj.entries()) {
    while (list.length > 0) {
      const nxt = list.pop();
      const raw = [startK, nxt];
      let prev = startK, cur = nxt, guard = 0;
      while (cur !== startK && guard < 60000) {
        guard++;
        const cands = adj.get(cur);
        if (!cands || !cands.length) break;
        const chosen = cands.pop();
        raw.push(chosen);
        prev = cur; cur = chosen;
        void prev;
      }
      if (raw.length > bestPts.length) bestPts = raw;
    }
  }
  if (bestPts.length < 8) return null;

  // 샘플링 & 보드 mm 좌표 매핑
  const step = Math.max(1, Math.floor(bestPts.length / 44));
  const sampled = [];
  for (let i = 0; i < bestPts.length - 1; i += step) {
    const k = bestPts[i];
    const gx = (k % stride) - padPx - 1;
    const gy = ((k - (k % stride)) / stride) - padPx - 1;
    sampled.push({
      x: Number((targetX + (gx / w) * targetW).toFixed(2)),
      y: Number((targetY + (gy / h) * targetH).toFixed(2))
    });
  }
  return polylineToBezierNodes(sampled, true, 0.22);
}

export default function BlossomPhotoCutout({
  isOpen = false,
  onClose,
  onCommitCutout, // ({ src, name, w, h, x, y, offsetNodes, offsetMm })
  workflow = 'topper',
  boardW = 200,
  boardH = 150,
  isDark = false
}) {
  const [sourceName, setSourceName] = useState('');
  const [hasImage, setHasImage] = useState(false);
  const [tool, setTool] = useState('wand'); // 'wand' | 'erase' | 'restore'
  const [tolerance, setTolerance] = useState(34);
  const [contiguous, setContiguous] = useState(true);
  const [feather, setFeather] = useState(1);
  const [brushSize, setBrushSize] = useState(24);
  const [maskShape, setMaskShape] = useState('none');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [flipH, setFlipH] = useState(false);

  const presets = CRAFT_SIZE_PRESETS[workflow] || CRAFT_SIZE_PRESETS.topper;
  const [targetWidthMm, setTargetWidthMm] = useState(presets[1]?.mm || 95);
  const [generateCutOffset, setGenerateCutOffset] = useState(true);
  const [cutOffsetMm, setCutOffsetMm] = useState(3.0);
  const [undoCount, setUndoCount] = useState(0);

  const fileInputRef = useRef(null);
  const displayCanvasRef = useRef(null);
  const origCanvasRef = useRef(null);
  const workCanvasRef = useRef(null);
  const undoStackRef = useRef([]);
  const paintingRef = useRef(false);

  useEffect(() => {
    setTargetWidthMm((CRAFT_SIZE_PRESETS[workflow] || CRAFT_SIZE_PRESETS.topper)[1]?.mm || 95);
  }, [workflow]);

  const redrawDisplay = () => {
    const disp = displayCanvasRef.current;
    const work = workCanvasRef.current;
    if (!disp || !work) return;
    disp.width = work.width;
    disp.height = work.height;
    const ctx = disp.getContext('2d');
    ctx.clearRect(0, 0, disp.width, disp.height);
    ctx.save();
    if (flipH) {
      ctx.translate(disp.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;

    // 모양 클리핑 마스크 적용 미리보기
    if (maskShape !== 'none') {
      const W = disp.width, H = disp.height, cx = W / 2, cy = H / 2;
      ctx.beginPath();
      if (maskShape === 'circle') {
        ctx.arc(cx, cy, Math.min(W, H) * 0.48, 0, Math.PI * 2);
      } else if (maskShape === 'rounded') {
        const r = Math.min(W, H) * 0.14;
        ctx.moveTo(r, 0); ctx.arcTo(W, 0, W, H, r); ctx.arcTo(W, H, 0, H, r); ctx.arcTo(0, H, 0, 0, r); ctx.arcTo(0, 0, W, 0, r);
      } else if (maskShape === 'arch') {
        const rx = W * 0.46, left = cx - rx, right = cx + rx, topY = H * 0.04, botY = H * 0.96;
        ctx.moveTo(left, botY); ctx.lineTo(left, topY + rx); ctx.arc(cx, topY + rx, rx, Math.PI, 0, false); ctx.lineTo(right, botY); ctx.closePath();
      } else if (maskShape === 'heart') {
        ctx.moveTo(cx, H * 0.90);
        ctx.bezierCurveTo(W * 0.04, H * 0.56, W * 0.02, H * 0.16, W * 0.28, H * 0.08);
        ctx.bezierCurveTo(W * 0.42, H * 0.04, cx, H * 0.18, cx, H * 0.28);
        ctx.bezierCurveTo(cx, H * 0.18, W * 0.58, H * 0.04, W * 0.72, H * 0.08);
        ctx.bezierCurveTo(W * 0.98, H * 0.16, W * 0.96, H * 0.56, cx, H * 0.90);
      }
      ctx.closePath();
      ctx.clip();
    }
    ctx.drawImage(work, 0, 0);
    ctx.restore();
  };

  useEffect(() => {
    if (hasImage) redrawDisplay();
  });

  const pushUndoSnapshot = () => {
    const work = workCanvasRef.current;
    if (!work) return;
    const ctx = work.getContext('2d', { willReadFrequently: true });
    undoStackRef.current.push(ctx.getImageData(0, 0, work.width, work.height));
    if (undoStackRef.current.length > 15) undoStackRef.current.shift();
    setUndoCount(undoStackRef.current.length);
  };

  const handleUndo = () => {
    const work = workCanvasRef.current;
    if (!work || !undoStackRef.current.length) return;
    const prev = undoStackRef.current.pop();
    work.getContext('2d').putImageData(prev, 0, 0);
    setUndoCount(undoStackRef.current.length);
    redrawDisplay();
  };

  const handleResetAll = () => {
    const orig = origCanvasRef.current;
    const work = workCanvasRef.current;
    if (!orig || !work) return;
    pushUndoSnapshot();
    work.width = orig.width;
    work.height = orig.height;
    work.getContext('2d').drawImage(orig, 0, 0);
    setMaskShape('none');
    setBrightness(100); setContrast(100); setSaturate(100); setFlipH(false);
    redrawDisplay();
  };

  const handleFileLoad = (file) => {
    if (!file) return;
    setSourceName(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        const sc = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(32, Math.round(img.width * sc));
        const h = Math.max(32, Math.round(img.height * sc));
        const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
        oc.getContext('2d').drawImage(img, 0, 0, w, h);
        const wc = document.createElement('canvas'); wc.width = w; wc.height = h;
        wc.getContext('2d').drawImage(img, 0, 0, w, h);
        origCanvasRef.current = oc;
        workCanvasRef.current = wc;
        undoStackRef.current = [];
        setUndoCount(0);
        setHasImage(true);
        setTimeout(() => redrawDisplay(), 20);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // 원클릭 자동 배경 누끼 (4모서리 + 외곽 엣지 색상을 샘플링해 Flood-Fill + 소프트 페더 제거)
  const handleAutoRemoveBackground = () => {
    const work = workCanvasRef.current;
    if (!work) return;
    pushUndoSnapshot();
    const ctx = work.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, work.width, work.height);
    const d = imgData.data;
    const w = work.width, h = work.height;
    const tol = Number(tolerance) || 34;

    // 4개 모서리 픽셀 시드로 자동 플러드필
    const seeds = [
      [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
      [Math.floor(w / 2), 0], [0, Math.floor(h / 2)], [w - 1, Math.floor(h / 2)]
    ];
    const visited = new Uint8Array(w * h);
    const q = new Int32Array(w * h);

    seeds.forEach(([sx, sy]) => {
      const sIdx = sy * w + sx;
      if (visited[sIdx] || d[sIdx * 4 + 3] === 0) return;
      const sr = d[sIdx * 4], sg = d[sIdx * 4 + 1], sb = d[sIdx * 4 + 2];
      let head = 0, tail = 0;
      visited[sIdx] = 1;
      q[tail++] = sIdx;
      while (head < tail) {
        const cur = q[head++];
        const p4 = cur * 4;
        const dist = Math.hypot(d[p4] - sr, d[p4 + 1] - sg, d[p4 + 2] - sb);
        if (dist <= tol * 1.45) {
          d[p4 + 3] = 0;
          const cx = cur % w, cy = (cur - cx) / w;
          const nb = [
            cx > 0 ? cur - 1 : -1,
            cx < w - 1 ? cur + 1 : -1,
            cy > 0 ? cur - w : -1,
            cy < h - 1 ? cur + w : -1
          ];
          for (let k = 0; k < 4; k++) {
            const ni = nb[k];
            if (ni >= 0 && !visited[ni] && d[ni * 4 + 3] > 0) {
              const np = ni * 4;
              if (Math.hypot(d[np] - sr, d[np + 1] - sg, d[np + 2] - sb) <= tol * 1.45) {
                visited[ni] = 1;
                q[tail++] = ni;
              }
            }
          }
        }
      }
    });

    // 경계 부드러움(Feather) 처리: 투명 픽셀과 인접한 경계 알파 반투명 안티앨리어싱
    if (feather > 0) {
      const alphaCopy = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) alphaCopy[i] = d[i * 4 + 3];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (alphaCopy[i] === 0) continue;
          const zeroNeighbors =
            (alphaCopy[i - 1] === 0 ? 1 : 0) +
            (alphaCopy[i + 1] === 0 ? 1 : 0) +
            (alphaCopy[i - w] === 0 ? 1 : 0) +
            (alphaCopy[i + w] === 0 ? 1 : 0);
          if (zeroNeighbors > 0) {
            d[i * 4 + 3] = Math.round(alphaCopy[i] * Math.max(0.25, 1 - zeroNeighbors * 0.18 * feather));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    redrawDisplay();
  };

  // 마술봉 클릭 누끼
  const runMagicWandAt = (px, py) => {
    const work = workCanvasRef.current;
    if (!work) return;
    const w = work.width, h = work.height;
    const x0 = Math.max(0, Math.min(w - 1, Math.round(px)));
    const y0 = Math.max(0, Math.min(h - 1, Math.round(py)));
    pushUndoSnapshot();
    const ctx = work.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const sIdx = y0 * w + x0;
    const sr = d[sIdx * 4], sg = d[sIdx * 4 + 1], sb = d[sIdx * 4 + 2];
    const maxDist = (Number(tolerance) || 32) * 1.5;

    if (!contiguous) {
      for (let i = 0; i < w * h; i++) {
        const p = i * 4;
        if (d[p + 3] > 0 && Math.hypot(d[p] - sr, d[p + 1] - sg, d[p + 2] - sb) <= maxDist) {
          d[p + 3] = 0;
        }
      }
    } else {
      const visited = new Uint8Array(w * h);
      const q = new Int32Array(w * h);
      let head = 0, tail = 0;
      visited[sIdx] = 1; q[tail++] = sIdx;
      while (head < tail) {
        const cur = q[head++];
        d[cur * 4 + 3] = 0;
        const cx = cur % w, cy = (cur - cx) / w;
        const nbs = [cx > 0 ? cur - 1 : -1, cx < w - 1 ? cur + 1 : -1, cy > 0 ? cur - w : -1, cy < h - 1 ? cur + w : -1];
        for (let k = 0; k < 4; k++) {
          const ni = nbs[k];
          if (ni >= 0 && !visited[ni] && d[ni * 4 + 3] > 0) {
            const np = ni * 4;
            if (Math.hypot(d[np] - sr, d[np + 1] - sg, d[np + 2] - sb) <= maxDist) {
              visited[ni] = 1; q[tail++] = ni;
            }
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    redrawDisplay();
  };

  // 지우개 / 복원 브러시 페인팅
  const paintBrushAt = (px, py) => {
    const work = workCanvasRef.current;
    const orig = origCanvasRef.current;
    if (!work || !orig) return;
    const ctx = work.getContext('2d');
    const r = Math.max(2, Number(brushSize) || 20);
    if (tool === 'erase') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tool === 'restore') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(orig, 0, 0);
      ctx.restore();
    }
    redrawDisplay();
  };

  const getCanvasCoords = (e) => {
    const disp = displayCanvasRef.current;
    if (!disp) return { x: 0, y: 0 };
    const rect = disp.getBoundingClientRect();
    let x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * disp.width;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * disp.height;
    if (flipH) x = disp.width - x;
    return { x, y };
  };

  const handleCanvasDown = (e) => {
    if (!hasImage) return;
    const pt = getCanvasCoords(e);
    if (tool === 'wand') {
      runMagicWandAt(pt.x, pt.y);
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pushUndoSnapshot();
    paintingRef.current = true;
    paintBrushAt(pt.x, pt.y);
  };

  const handleCanvasMove = (e) => {
    if (!paintingRef.current || tool === 'wand') return;
    const pt = getCanvasCoords(e);
    paintBrushAt(pt.x, pt.y);
  };

  // 최종 투명 크롭 + 실측 mm 배치 + (옵션) 실루엣 커팅 오프셋 자동 생성
  const handleCommitToCanvas = () => {
    const disp = displayCanvasRef.current;
    if (!disp || !hasImage) return;
    const ctx = disp.getContext('2d', { willReadFrequently: true });
    const w = disp.width, h = disp.height;
    const data = ctx.getImageData(0, 0, w, h).data;

    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = w - 1; maxY = h - 1; }
    const cw = maxX - minX + 1, ch = maxY - minY + 1;
    const cropped = document.createElement('canvas');
    cropped.width = cw; cropped.height = ch;
    cropped.getContext('2d').drawImage(disp, minX, minY, cw, ch, 0, 0, cw, ch);

    const outW = Math.max(12, Math.min(boardW * 0.92, Number(targetWidthMm) || 85));
    const outH = Number((outW * (ch / cw)).toFixed(1));
    const finalW = outH > boardH * 0.9 ? Number((outW * ((boardH * 0.9) / outH)).toFixed(1)) : Number(outW.toFixed(1));
    const finalH = outH > boardH * 0.9 ? Number((boardH * 0.9).toFixed(1)) : outH;
    const px = Number(((boardW - finalW) / 2).toFixed(1));
    const py = Number(((boardH - finalH) / 2).toFixed(1));

    const offsetNodes = generateCutOffset
      ? extractAlphaOuterOffsetPath(cropped, px, py, finalW, finalH, cutOffsetMm)
      : null;

    onCommitCutout?.({
      src: cropped.toDataURL('image/png'),
      name: `${sourceName || '누끼 사진'} (${finalW}×${finalH}mm)`,
      x: px,
      y: py,
      w: finalW,
      h: finalH,
      offsetNodes,
      offsetMm: cutOffsetMm
    });
    onClose?.();
  };

  if (!isOpen) return null;

  const ui = isDark
    ? { modal: 'bg-[#1C1917] border-white/[0.10] text-[#ECEEEB]', panel: 'bg-[#24201D] border-white/[0.08]', muted: 'text-[#929894]', btn: 'bg-white/[0.05] hover:bg-white/[0.11] border-white/[0.09] text-[#E2E6E3]', btnPri: 'bg-[#C47B6A] text-white font-bold' }
    : { modal: 'bg-[#FFFFFF] border-[#E6DDD3] text-[#1F2321]', panel: 'bg-[#F2ECE4] border-[#E6DDD3]', muted: 'text-[#737874]', btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#2F3532]', btnPri: 'bg-[#C47B6A] text-white font-bold' };

  return (
    <div className="fixed inset-0 z-[540] bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5" onClick={onClose}>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleFileLoad(e.target.files?.[0]); e.target.value = ''; }} />
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-5xl max-h-[92dvh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${ui.modal}`}>
        {/* 상단 헤더 */}
        <div className={`px-5 py-3.5 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/[0.08]' : 'border-[#E6DDD3]'}`}>
          <div>
            <h3 className="text-[15.5px] font-extrabold flex items-center gap-2 text-[#C47B6A] dark:text-[#E0A494]">
              <Scissors className="w-4.5 h-4.5" /> 포토샵급 누끼 따기 · 실측 배치 & 커팅선 자동 생성
            </h3>
            <p className={`text-[11px] mt-0.5 ${ui.muted}`}>사진 배경을 원클릭 제거하고, 브러시로 다듬어 공방 실측 mm 규격 + 실루엣 커팅 오프셋선까지 한 번에 배치합니다.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => fileInputRef.current?.click()} className={`h-8 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              <Upload className="w-3.5 h-3.5" /> {hasImage ? '다른 사진 열기' : '사진 불러오기'}
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {/* 본문 2단 */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* 좌측: 투명 체크보드 라이브 편집 캔버스 */}
          <div className={`lg:col-span-8 p-4 flex flex-col items-center justify-center relative overflow-hidden ${isDark ? 'bg-[#141210]' : 'bg-[#F1F3F6]'}`}>
            {!hasImage ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-md py-14 px-6 rounded-2xl border-2 border-dashed flex flex-col items-center gap-3 cursor-pointer transition-colors ${ui.panel}`}
              >
                <Upload className="w-9 h-9 text-[#C47B6A] dark:text-[#E0A494]" />
                <div className="text-[14px] font-extrabold">누끼 딸 사진 · 제품 · 캐릭터를 올려주세요</div>
                <p className={`text-[11.5px] text-center ${ui.muted}`}>토퍼 얼굴 사진, 슈링클스 키링 캐릭터, 공방 작품 사진 모두 지원합니다.</p>
              </button>
            ) : (
              <div className="relative max-w-full max-h-[64dvh] flex items-center justify-center rounded-2xl overflow-hidden shadow-xl border border-black/15"
                style={{
                  backgroundImage: 'linear-gradient(45deg, #d8d8d8 25%, transparent 25%), linear-gradient(-45deg, #d8d8d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d8d8d8 75%), linear-gradient(-45deg, transparent 75%, #d8d8d8 75%)',
                  backgroundSize: '18px 18px',
                  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                  backgroundColor: '#ffffff'
                }}>
                <canvas
                  ref={displayCanvasRef}
                  onPointerDown={handleCanvasDown}
                  onPointerMove={handleCanvasMove}
                  onPointerUp={() => { paintingRef.current = false; }}
                  onPointerLeave={() => { paintingRef.current = false; }}
                  style={{ touchAction: 'none', cursor: tool === 'wand' ? 'crosshair' : 'cell' }}
                  className="max-w-full max-h-[62dvh] object-contain"
                />
              </div>
            )}
            {hasImage && (
              <div className="mt-2.5 flex items-center gap-2 text-[11px]">
                <button type="button" disabled={undoCount === 0} onClick={handleUndo} className={`h-7.5 px-3 rounded-lg border font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer ${ui.btn}`}>
                  <RotateCcw className="w-3.5 h-3.5" /> 실행취소 ({undoCount})
                </button>
                <button type="button" onClick={handleResetAll} className={`h-7.5 px-3 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>원본 복원</button>
                <button type="button" onClick={() => setFlipH((v) => !v)} className={`h-7.5 px-3 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${flipH ? ui.btnPri : ui.btn}`}>
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> 좌우반전
                </button>
              </div>
            )}
          </div>

          {/* 우측: 누끼 · 보정 · 실측 mm & 커팅선 컨트롤 */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l p-4 overflow-y-auto space-y-4">
            {/* 1. 원클릭 자동 배경제거 */}
            <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
              <button type="button" disabled={!hasImage} onClick={handleAutoRemoveBackground} className={`w-full h-9.5 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.btnPri}`}>
                <Sparkles className="w-4 h-4" /> 원클릭 자동 배경 제거 (누끼)
              </button>
              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono">
                <label className="space-y-0.5"><span className={ui.muted}>허용치 {tolerance}</span><input type="range" min={8} max={90} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
                <label className="space-y-0.5"><span className={ui.muted}>경계 페더 {feather}px</span><input type="range" min={0} max={3} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              </div>
            </div>

            {/* 2. 수동 정밀 도구 */}
            <div className="space-y-2">
              <span className={`text-[10.5px] font-bold block ${ui.muted}`}>정밀 누끼 다듬기 도구</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'wand', label: '마술봉', ic: Wand2 },
                  { id: 'erase', label: '지우개', ic: Eraser },
                  { id: 'restore', label: '복원붓', ic: Paintbrush }
                ].map((t) => {
                  const IC = t.ic;
                  return (
                    <button key={t.id} type="button" onClick={() => setTool(t.id)} className={`h-8.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${tool === t.id ? ui.btnPri : ui.btn}`}>
                      <IC className="w-3.5 h-3.5" /> {t.label}
                    </button>
                  );
                })}
              </div>
              {tool === 'wand' ? (
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span>인접 영역만 제거 (연속 선택)</span>
                  <input type="checkbox" checked={contiguous} onChange={(e) => setContiguous(e.target.checked)} className="accent-[#C47B6A]" />
                </label>
              ) : (
                <label className="block space-y-0.5 text-[10.5px] font-mono">
                  <span className={ui.muted}>브러시 크기 {brushSize}px</span>
                  <input type="range" min={4} max={64} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                </label>
              )}
            </div>

            {/* 3. 모양 클리핑 & 포토샵 톤 보정 */}
            <div className="space-y-2">
              <span className={`text-[10.5px] font-bold block ${ui.muted}`}>모양 클리핑 프레임</span>
              <div className="grid grid-cols-5 gap-1">
                {CUTOUT_MASKS.map((m) => (
                  <button key={m.id} type="button" onClick={() => setMaskShape(m.id)} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${maskShape === m.id ? ui.btnPri : ui.btn}`}>{m.label}</button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-mono pt-1">
                <label><span className={ui.muted}>밝기 {brightness}%</span><input type="range" min={60} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
                <label><span className={ui.muted}>대비 {contrast}%</span><input type="range" min={60} max={150} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
                <label><span className={ui.muted}>채도 {saturate}%</span><input type="range" min={0} max={180} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              </div>
            </div>

            {/* 4. 공방 실측 mm 배치 & 실루엣 커팅 오프셋 자동 생성 */}
            <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5 text-[#C47B6A] dark:text-[#E0A494]" /> 실측 배치 규격 (mm)</span>
                <span className="font-mono">{targetWidthMm} mm</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {presets.map((pr) => (
                  <button key={pr.label} type="button" onClick={() => setTargetWidthMm(pr.mm)} className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${targetWidthMm === pr.mm ? ui.btnPri : ui.btn}`}>{pr.label}</button>
                ))}
              </div>
              <input type="range" min={20} max={Math.round(boardW * 0.9)} value={targetWidthMm} onChange={(e) => setTargetWidthMm(Number(e.target.value))} className="w-full accent-[#C47B6A]" />

              <label className="flex items-center justify-between text-[11px] font-semibold pt-1 cursor-pointer">
                <span>실루엣 커팅 외곽선(+{cutOffsetMm}mm) 함께 생성</span>
                <input type="checkbox" checked={generateCutOffset} onChange={(e) => setGenerateCutOffset(e.target.checked)} className="accent-[#C47B6A]" />
              </label>
              {generateCutOffset && (
                <input type="range" min={1.0} max={8.0} step={0.5} value={cutOffsetMm} onChange={(e) => setCutOffsetMm(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
              )}
            </div>

            <button type="button" disabled={!hasImage} onClick={handleCommitToCanvas} className={`w-full h-10 rounded-xl text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.btnPri}`}>
              <Check className="w-4 h-4" /> 도면 캔버스에 실측 배치하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
