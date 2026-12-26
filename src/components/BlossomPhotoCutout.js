// src/components/BlossomPhotoCutout.js
// 블라썸토퍼 아틀리에 Pro v10.0 — 초고도화 누끼 · 올가미 절단 · 선화 도안 변환 · 밑그림 트레이싱 연동 스튜디오
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Check,
  Eraser,
  FlipHorizontal2,
  Lasso,
  Paintbrush,
  PenTool,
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

  const rawMask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] > 40) rawMask[i] = 1;
  }

  const mmPerPx = targetW / Math.max(1, w);
  const padPx = Math.max(1, Math.min(28, Math.round((Number(offsetMm) || 0) / Math.max(0.05, mmPerPx))));
  const pw = w + padPx * 2 + 2;
  const ph = h + padPx * 2 + 2;
  const dil = new Uint8Array(pw * ph);

  const r2 = padPx * padPx;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!rawMask[y * w + x]) continue;
      const isInterior = x > 0 && x < w - 1 && y > 0 && y < h - 1 &&
        rawMask[y * w + x - 1] && rawMask[y * w + x + 1] && rawMask[(y - 1) * w + x] && rawMask[(y + 1) * w + x];
      const cx = x + padPx + 1, cy = y + padPx + 1;
      if (isInterior) {
        dil[cy * pw + cx] = 1;
      } else {
        for (let dy = -padPx; dy <= padPx; dy++) {
          for (let dx = -padPx; dx <= padPx; dx++) {
            if (dx * dx + dy * dy <= r2) dil[(cy + dy) * pw + (cx + dx)] = 1;
          }
        }
      }
    }
  }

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
      let cur = nxt, guard = 0;
      while (cur !== startK && guard < 60000) {
        guard++;
        const cands = adj.get(cur);
        if (!cands || !cands.length) break;
        const chosen = cands.pop();
        raw.push(chosen);
        cur = chosen;
      }
      if (raw.length > bestPts.length) bestPts = raw;
    }
  }
  if (bestPts.length < 8) return null;

  const step = Math.max(1, Math.floor(bestPts.length / 56));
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

// Sobel 선화(라인) 도안 자동 변환 (글라스아트/슈링클스용)
function convertCanvasToLineArt(srcCanvas) {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(srcCanvas, 0, 0);
  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = d[p + 3] < 25 ? 255 : (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]);
  }
  const res = ctx.createImageData(w, h);
  const rd = res.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (d[idx * 4 + 3] < 25) continue;
      const gx =
        -gray[idx - w - 1] - 2 * gray[idx - 1] - gray[idx + w - 1] +
        gray[idx - w + 1] + 2 * gray[idx + 1] + gray[idx + w + 1];
      const gy =
        -gray[idx - w - 1] - 2 * gray[idx - w] - gray[idx - w + 1] +
        gray[idx + w - 1] + 2 * gray[idx + w] + gray[idx + w + 1];
      const mag = Math.hypot(gx, gy);
      const isEdge = mag > 52;
      if (isEdge) {
        const alpha = Math.min(255, Math.round((mag - 42) * 3.2));
        rd[idx * 4] = 24;
        rd[idx * 4 + 1] = 24;
        rd[idx * 4 + 2] = 27;
        rd[idx * 4 + 3] = alpha;
      }
    }
  }
  ctx.putImageData(res, 0, 0);
  return out;
}

// 누끼 결과물에 흰색 스티커 테두리(Die-cut Border) 추가
function applyWhiteStickerBorder(srcCanvas, borderPx = 8) {
  if (borderPx <= 0) return srcCanvas;
  const pad = Math.round(borderPx);
  const out = document.createElement('canvas');
  out.width = srcCanvas.width + pad * 2;
  out.height = srcCanvas.height + pad * 2;
  const ctx = out.getContext('2d');

  // 흰색 실루엣 오프셋 합성
  const sil = document.createElement('canvas');
  sil.width = srcCanvas.width;
  sil.height = srcCanvas.height;
  const sctx = sil.getContext('2d');
  sctx.drawImage(srcCanvas, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = '#FFFFFF';
  sctx.fillRect(0, 0, sil.width, sil.height);

  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const ang = (i / steps) * Math.PI * 2;
    ctx.drawImage(sil, pad + Math.cos(ang) * pad, pad + Math.sin(ang) * pad);
  }
  ctx.drawImage(srcCanvas, pad, pad);
  return out;
}

export default function BlossomPhotoCutout({
  isOpen = false,
  onClose,
  onCommitCutout, // ({ src, name, w, h, x, y, offsetNodes, offsetMm, outputMode })
  workflow = 'topper',
  boardW = 200,
  boardH = 150,
  isDark = false
}) {
  const [sourceName, setSourceName] = useState('');
  const [hasImage, setHasImage] = useState(false);
  const [tool, setTool] = useState('wand'); // 'wand' | 'erase' | 'restore' | 'lasso'
  const [tolerance, setTolerance] = useState(38);
  const [contiguous, setContiguous] = useState(true);
  const [removeInnerBg, setRemoveInnerBg] = useState(true);
  const [feather, setFeather] = useState(1);
  const [brushSize, setBrushSize] = useState(24);
  const [maskShape, setMaskShape] = useState('none');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [flipH, setFlipH] = useState(false);
  const [previewBg, setPreviewBg] = useState('checker'); // 'checker' | 'dark' | 'white'
  const [stickerBorderPx, setStickerBorderPx] = useState(0);
  const [outputMode, setOutputMode] = useState('cutout'); // 'cutout' | 'underlay' | 'lineart'

  const presets = CRAFT_SIZE_PRESETS[workflow] || CRAFT_SIZE_PRESETS.topper;
  const [targetWidthMm, setTargetWidthMm] = useState(presets[1]?.mm || 95);
  const [generateCutOffset, setGenerateCutOffset] = useState(true);
  const [cutOffsetMm, setCutOffsetMm] = useState(3.0);
  const [undoCount, setUndoCount] = useState(0);
  const [lassoPts, setLassoPts] = useState(null);

  const fileInputRef = useRef(null);
  const displayCanvasRef = useRef(null);
  const origCanvasRef = useRef(null);
  const workCanvasRef = useRef(null);
  const undoStackRef = useRef([]);
  const paintingRef = useRef(false);

  useEffect(() => {
    setTargetWidthMm((CRAFT_SIZE_PRESETS[workflow] || CRAFT_SIZE_PRESETS.topper)[1]?.mm || 95);
  }, [workflow]);

  const redrawDisplay = useCallback(() => {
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

    // 올가미 드래그 미리보기 선
    if (lassoPts && lassoPts.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      lassoPts.forEach((p, idx) => {
        const lx = flipH ? disp.width - p.x : p.x;
        if (idx === 0) ctx.moveTo(lx, p.y);
        else ctx.lineTo(lx, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }
  }, [flipH, brightness, contrast, saturate, maskShape, lassoPts]);

  useEffect(() => {
    if (hasImage) redrawDisplay();
  }, [hasImage, redrawDisplay]);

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
    setStickerBorderPx(0);
    redrawDisplay();
  };

  // 초고도화 자동 배경 제거 (테두리 Flood-Fill + 안쪽 갇힌 배경 동시 제거 + 소프트 페더)
  const runAutoCutoutOnWork = useCallback((tolVal = tolerance, innerFlag = removeInnerBg, featherVal = feather, recordUndo = true) => {
    const work = workCanvasRef.current;
    if (!work) return;
    if (recordUndo) pushUndoSnapshot();
    const ctx = work.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, work.width, work.height);
    const d = imgData.data;
    const w = work.width, h = work.height;
    const tol = Number(tolVal) || 38;

    const seeds = [
      [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
      [Math.floor(w * 0.25), 0], [Math.floor(w * 0.5), 0], [Math.floor(w * 0.75), 0],
      [0, Math.floor(h * 0.33)], [0, Math.floor(h * 0.66)],
      [w - 1, Math.floor(h * 0.33)], [w - 1, Math.floor(h * 0.66)],
      [Math.floor(w * 0.5), h - 1]
    ];

    // 대표 배경색 평균 산출 (안쪽 갇힌 배경 판별용)
    let bgR = 0, bgG = 0, bgB = 0, bgCnt = 0;
    seeds.forEach(([sx, sy]) => {
      const p = (sy * w + sx) * 4;
      if (d[p + 3] > 20) { bgR += d[p]; bgG += d[p + 1]; bgB += d[p + 2]; bgCnt++; }
    });
    if (bgCnt > 0) { bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; }
    else { bgR = 255; bgG = 255; bgB = 255; }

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
        if (dist <= tol * 1.5) {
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
              if (Math.hypot(d[np] - sr, d[np + 1] - sg, d[np + 2] - sb) <= tol * 1.5) {
                visited[ni] = 1;
                q[tail++] = ni;
              }
            }
          }
        }
      }
    });

    // 안쪽 갇힌 배경(팔·다리 사이 등) 추가 제거 (배경색과 매우 유사하고 채도가 낮은 영역)
    if (innerFlag) {
      const innerTol = tol * 0.95;
      for (let i = 0; i < w * h; i++) {
        const p = i * 4;
        if (d[p + 3] === 0) continue;
        const r = d[p], g = d[p + 1], b = d[p + 2];
        const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
        const sat = maxC - minC;
        if (sat < 22 && Math.hypot(r - bgR, g - bgG, b - bgB) <= innerTol) {
          d[p + 3] = 0;
        }
      }
    }

    // 경계 부드러움(Feather) 안티앨리어싱
    if (featherVal > 0) {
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
            d[i * 4 + 3] = Math.round(alphaCopy[i] * Math.max(0.25, 1 - zeroNeighbors * 0.18 * featherVal));
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    redrawDisplay();
  }, [tolerance, removeInnerBg, feather, redrawDisplay]);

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
        // ★ 업로드 즉시 자동 누끼 실행!
        setTimeout(() => runAutoCutoutOnWork(tolerance, removeInnerBg, feather, false), 30);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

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
    const maxDist = (Number(tolerance) || 34) * 1.5;

    if (!contiguous) {
      for (let i = 0; i < w * h; i++) {
        const p = i * 4;
        if (d[p + 3] > 0 && Math.hypot(d[p] - sr, d[p + 1] - sg, d[p + 2] - sb) <= maxDist) d[p + 3] = 0;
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

  const paintBrushAt = (px, py) => {
    const work = workCanvasRef.current;
    const orig = origCanvasRef.current;
    if (!work || !orig) return;
    const ctx = work.getContext('2d');
    const r = Math.max(2, Number(brushSize) || 20);
    if (tool === 'erase') {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (tool === 'restore') {
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.clip();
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
    if (tool === 'lasso') {
      setLassoPts([pt]);
      paintingRef.current = true;
      return;
    }
    pushUndoSnapshot();
    paintingRef.current = true;
    paintBrushAt(pt.x, pt.y);
  };

  const handleCanvasMove = (e) => {
    if (!paintingRef.current || tool === 'wand') return;
    const pt = getCanvasCoords(e);
    if (tool === 'lasso') {
      setLassoPts((prev) => (prev ? [...prev, pt] : [pt]));
      return;
    }
    paintBrushAt(pt.x, pt.y);
  };

  const handleCanvasUp = () => {
    if (tool === 'lasso' && lassoPts && lassoPts.length >= 6) {
      const work = workCanvasRef.current;
      if (work) {
        pushUndoSnapshot();
        const tmp = document.createElement('canvas');
        tmp.width = work.width; tmp.height = work.height;
        const tctx = tmp.getContext('2d');
        tctx.beginPath();
        lassoPts.forEach((p, idx) => (idx === 0 ? tctx.moveTo(p.x, p.y) : tctx.lineTo(p.x, p.y)));
        tctx.closePath();
        tctx.clip();
        tctx.drawImage(work, 0, 0);
        const wctx = work.getContext('2d');
        wctx.clearRect(0, 0, work.width, work.height);
        wctx.drawImage(tmp, 0, 0);
      }
      setLassoPts(null);
      setTimeout(() => redrawDisplay(), 10);
    } else {
      setLassoPts(null);
    }
    paintingRef.current = false;
  };

  // 최종 배치 (누끼 사진 / 밑그림 도안 그리기 / 선화 도안 변환)
  const handleCommitToCanvas = (forcedMode = null) => {
    const disp = displayCanvasRef.current;
    if (!disp || !hasImage) return;
    const mode = forcedMode || outputMode;

    // 1) 투명 여백 타이트 크롭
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
    let cropped = document.createElement('canvas');
    cropped.width = cw; cropped.height = ch;
    cropped.getContext('2d').drawImage(disp, minX, minY, cw, ch, 0, 0, cw, ch);

    if (mode === 'lineart') {
      cropped = convertCanvasToLineArt(cropped);
    } else if (mode === 'cutout' && stickerBorderPx > 0) {
      cropped = applyWhiteStickerBorder(cropped, stickerBorderPx);
    }

    const outW = Math.max(12, Math.min(boardW * 0.92, Number(targetWidthMm) || 85));
    const outH = Number((outW * (cropped.height / Math.max(1, cropped.width))).toFixed(1));
    const finalW = outH > boardH * 0.9 ? Number((outW * ((boardH * 0.9) / outH)).toFixed(1)) : Number(outW.toFixed(1));
    const finalH = outH > boardH * 0.9 ? Number((boardH * 0.9).toFixed(1)) : outH;
    const px = Number(((boardW - finalW) / 2).toFixed(1));
    const py = Number(((boardH - finalH) / 2).toFixed(1));

    const offsetNodes = mode === 'cutout' && generateCutOffset
      ? extractAlphaOuterOffsetPath(cropped, px, py, finalW, finalH, cutOffsetMm)
      : null;

    onCommitCutout?.({
      src: cropped.toDataURL('image/png'),
      name: `${sourceName || '누끼 사진'}${mode === 'lineart' ? ' 선화도안' : ''} (${finalW}×${finalH}mm)`,
      x: px,
      y: py,
      w: finalW,
      h: finalH,
      offsetNodes,
      offsetMm: cutOffsetMm,
      outputMode: mode
    });
    onClose?.();
  };

  if (!isOpen) return null;

  const ui = isDark
    ? { modal: 'bg-[#1C1917] border-white/[0.10] text-[#ECEEEB]', panel: 'bg-[#24201D] border-white/[0.08]', muted: 'text-[#929894]', btn: 'bg-white/[0.05] hover:bg-white/[0.11] border-white/[0.09] text-[#E2E6E3]', btnPri: 'bg-[#C47B6A] text-white font-bold' }
    : { modal: 'bg-[#FFFFFF] border-[#E6DDD3] text-[#1F2321]', panel: 'bg-[#F2ECE4] border-[#E6DDD3]', muted: 'text-[#737874]', btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#2F3532]', btnPri: 'bg-[#C47B6A] text-white font-bold' };

  const previewBgStyle =
    previewBg === 'dark'
      ? { backgroundColor: '#18181B' }
      : previewBg === 'white'
      ? { backgroundColor: '#FFFFFF' }
      : {
          backgroundImage: 'linear-gradient(45deg, #d8d8d8 25%, transparent 25%), linear-gradient(-45deg, #d8d8d8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d8d8d8 75%), linear-gradient(-45deg, transparent 75%, #d8d8d8 75%)',
          backgroundSize: '18px 18px',
          backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
          backgroundColor: '#ffffff'
        };

  return (
    <div className="fixed inset-0 z-[540] bg-black/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-5xl max-h-[94dvh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${ui.modal}`}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) handleFileLoad(f);
          }}
        />

        {/* 상단 헤더 */}
        <div className={`px-5 py-3 border-b flex items-center justify-between gap-2 ${isDark ? 'border-white/[0.08]' : 'border-[#E6DDD3]'}`}>
          <div>
            <h3 className="text-[15.5px] font-extrabold flex items-center gap-2 text-[#C47B6A] dark:text-[#E0A494]">
              <Scissors className="w-4 h-4" /> 초고도화 누끼 · 올가미 절단 · 도안 트레이싱 스튜디오
            </h3>
            <p className={`text-[11px] mt-0.5 ${ui.muted}`}>사진을 올리면 즉시 자동 누끼 처리됩니다. 누끼가 덜 따져도 올가미 절단이나 [밑그림 도안 그리기]로 디테일을 100% 살릴 수 있습니다.</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => fileInputRef.current?.click()} className={`h-8 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              <Upload className="w-3.5 h-3.5" /> {hasImage ? '다른 사진' : '사진 불러오기'}
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        </div>

        {/* 본문 2단 */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* 좌측: 라이브 편집 캔버스 */}
          <div className={`lg:col-span-8 p-4 flex flex-col items-center justify-center relative overflow-hidden ${isDark ? 'bg-[#141210]' : 'bg-[#F1F3F6]'}`}>
            {!hasImage ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-md py-14 px-6 rounded-2xl border-2 border-dashed flex flex-col items-center gap-3 cursor-pointer transition-colors ${ui.panel}`}
              >
                <Upload className="w-9 h-9 text-[#C47B6A] dark:text-[#E0A494]" />
                <div className="text-[14px] font-extrabold">사진을 올리면 즉시 자동 누끼가 실행됩니다</div>
                <p className={`text-[11.5px] text-center ${ui.muted}`}>인물 토퍼, 캐릭터, 공방 작품 사진 모두 지원 · 안쪽 배경까지 자동 정리</p>
              </button>
            ) : (
              <div className="relative max-w-full max-h-[62dvh] flex items-center justify-center rounded-2xl overflow-hidden shadow-xl border border-black/15" style={previewBgStyle}>
                <canvas
                  ref={displayCanvasRef}
                  onPointerDown={handleCanvasDown}
                  onPointerMove={handleCanvasMove}
                  onPointerUp={handleCanvasUp}
                  onPointerLeave={handleCanvasUp}
                  style={{ touchAction: 'none', cursor: tool === 'wand' || tool === 'lasso' ? 'crosshair' : 'cell' }}
                  className="max-w-full max-h-[60dvh] object-contain"
                />
              </div>
            )}
            {hasImage && (
              <div className="mt-2.5 flex items-center gap-1.5 flex-wrap justify-center text-[11px]">
                <button type="button" disabled={undoCount === 0} onClick={handleUndo} className={`h-7 px-2.5 rounded-lg border font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer ${ui.btn}`}>
                  <RotateCcw className="w-3.5 h-3.5" /> 실행취소 ({undoCount})
                </button>
                <button type="button" onClick={handleResetAll} className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>원본 복원</button>
                <button type="button" onClick={() => setFlipH((v) => !v)} className={`h-7 px-2.5 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${flipH ? ui.btnPri : ui.btn}`}>
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> 반전
                </button>
                <span className="w-px h-4 bg-black/15 dark:bg-white/15 mx-0.5" />
                {[
                  { id: 'checker', l: '투명격자' },
                  { id: 'dark', l: '어두운배경(잔상검수)' },
                  { id: 'white', l: '흰배경' }
                ].map((bg) => (
                  <button key={bg.id} type="button" onClick={() => setPreviewBg(bg.id)} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${previewBg === bg.id ? ui.btnPri : ui.btn}`}>
                    {bg.l}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 우측: 누끼 · 올가미 · 도안 변환 컨트롤 */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l p-4 overflow-y-auto space-y-3.5">
            {/* 1. 자동 누끼 재실행 & 허용치 */}
            <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
              <button
                type="button"
                disabled={!hasImage}
                onClick={() => runAutoCutoutOnWork(tolerance, removeInnerBg, feather, true)}
                className={`w-full h-9 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.btnPri}`}
              >
                <Sparkles className="w-4 h-4" /> 자동 배경 제거 다시 적용
              </button>
              <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                <span>팔·다리 사이 안쪽 배경까지 일괄 제거</span>
                <input type="checkbox" checked={removeInnerBg} onChange={(e) => setRemoveInnerBg(e.target.checked)} className="accent-[#C47B6A]" />
              </label>
              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono">
                <label className="space-y-0.5"><span className={ui.muted}>허용치 {tolerance}</span><input type="range" min={8} max={90} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
                <label className="space-y-0.5"><span className={ui.muted}>경계 페더 {feather}px</span><input type="range" min={0} max={3} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full accent-[#C47B6A]" /></label>
              </div>
            </div>

            {/* 2. 정밀 수동 다듬기 4종 (마술봉 · 올가미 · 지우개 · 복원붓) */}
            <div className="space-y-2">
              <span className={`text-[10.5px] font-bold block ${ui.muted}`}>정밀 다듬기 도구 (누끼 잔여물 정리)</span>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: 'wand', label: '마술봉', ic: Wand2 },
                  { id: 'lasso', label: '올가미', ic: Lasso },
                  { id: 'erase', label: '지우개', ic: Eraser },
                  { id: 'restore', label: '복원붓', ic: Paintbrush }
                ].map((t) => {
                  const IC = t.ic;
                  return (
                    <button key={t.id} type="button" onClick={() => setTool(t.id)} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${tool === t.id ? ui.btnPri : ui.btn}`}>
                      <IC className="w-3 h-3" /> {t.label}
                    </button>
                  );
                })}
              </div>
              {tool === 'lasso' && (
                <p className={`text-[10.5px] ${ui.muted}`}>피사체 둘레를 쓱 감싸 그리면 바깥 배경이 한 번에 깔끔하게 잘립니다.</p>
              )}
              {tool === 'wand' && (
                <label className="flex items-center justify-between text-[11px] cursor-pointer">
                  <span>인접 영역만 제거 (연속 선택)</span>
                  <input type="checkbox" checked={contiguous} onChange={(e) => setContiguous(e.target.checked)} className="accent-[#C47B6A]" />
                </label>
              )}
              {(tool === 'erase' || tool === 'restore') && (
                <label className="block space-y-0.5 text-[10.5px] font-mono">
                  <span className={ui.muted}>브러시 크기 {brushSize}px</span>
                  <input type="range" min={4} max={64} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                </label>
              )}
            </div>

            {/* 3. 모양 클리핑 & 스티커 흰 테두리 */}
            <div className="space-y-2">
              <span className={`text-[10.5px] font-bold block ${ui.muted}`}>모양 프레임 &amp; 스티커 흰 테두리</span>
              <div className="grid grid-cols-5 gap-1">
                {CUTOUT_MASKS.map((m) => (
                  <button key={m.id} type="button" onClick={() => setMaskShape(m.id)} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${maskShape === m.id ? ui.btnPri : ui.btn}`}>{m.label}</button>
                ))}
              </div>
              <label className="block space-y-0.5 text-[10.5px] font-mono">
                <span className={ui.muted}>스티커 흰색 테두리 {stickerBorderPx}px</span>
                <input type="range" min={0} max={18} value={stickerBorderPx} onChange={(e) => setStickerBorderPx(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
              </label>
            </div>

            {/* 4. 배치 방식 선택 (사진 누끼 / 밑그림 도안 그리기 / 선화 도안) */}
            <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5 text-[#C47B6A]" /> 실측 규격 &amp; 배치 방식</span>
                <span className="font-mono">{targetWidthMm} mm</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {presets.map((pr) => (
                  <button key={pr.label} type="button" onClick={() => setTargetWidthMm(pr.mm)} className={`px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer ${targetWidthMm === pr.mm ? ui.btnPri : ui.btn}`}>{pr.label}</button>
                ))}
              </div>
              <input type="range" min={20} max={Math.round(boardW * 0.9)} value={targetWidthMm} onChange={(e) => setTargetWidthMm(Number(e.target.value))} className="w-full accent-[#C47B6A]" />

              <div className="grid grid-cols-3 gap-1 pt-1">
                {[
                  { id: 'cutout', l: '누끼 사진' },
                  { id: 'underlay', l: '밑그림 그리기' },
                  { id: 'lineart', l: '선화 도안화' }
                ].map((om) => (
                  <button key={om.id} type="button" onClick={() => setOutputMode(om.id)} className={`h-8 rounded-xl border text-[10.5px] font-extrabold cursor-pointer ${outputMode === om.id ? ui.btnPri : ui.btn}`}>
                    {om.l}
                  </button>
                ))}
              </div>

              {outputMode === 'cutout' && (
                <>
                  <label className="flex items-center justify-between text-[11px] font-semibold pt-0.5 cursor-pointer">
                    <span>피사체 윤곽 커팅선(+{cutOffsetMm}mm) 생성</span>
                    <input type="checkbox" checked={generateCutOffset} onChange={(e) => setGenerateCutOffset(e.target.checked)} className="accent-[#C47B6A]" />
                  </label>
                  {generateCutOffset && (
                    <input type="range" min={1.0} max={8.0} step={0.5} value={cutOffsetMm} onChange={(e) => setCutOffsetMm(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                  )}
                </>
              )}
              {outputMode === 'underlay' && (
                <p className={`text-[10.5px] leading-snug ${ui.muted}`}>
                  누끼가 100% 안 따져도 괜찮습니다! 캔버스 밑그림(35%)으로 깔고 바로 펜·브러시로 디테일을 그려 도안을 완성하세요.
                </p>
              )}
              {outputMode === 'lineart' && (
                <p className={`text-[10.5px] leading-snug ${ui.muted}`}>
                  피사체의 외곽·내부 디테일을 깔끔한 흑백 선화(라인) 도안으로 자동 변환해 배치합니다.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                disabled={!hasImage}
                onClick={() => handleCommitToCanvas()}
                className={`w-full h-10 rounded-xl text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 ${ui.btnPri}`}
              >
                {outputMode === 'underlay' ? <PenTool className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                {outputMode === 'underlay'
                  ? '밑그림으로 깔고 도안 그리기 시작'
                  : outputMode === 'lineart'
                  ? '선화 도안으로 캔버스에 배치하기'
                  : '누끼 + 윤곽 커팅선 캔버스 배치'}
              </button>
              <button
                type="button"
                disabled={!hasImage}
                onClick={() => handleCommitToCanvas('glass_pro')}
                className="w-full h-10 rounded-xl bg-[#0F766E] hover:brightness-110 text-white font-black text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 shadow-sm"
              >
                <Sparkles className="w-4 h-4" /> 글라스아트 Pro로 바로 넘기기 (시트지·납선 자동추출)
              </button>
              <div className={`p-2.5 rounded-xl border text-[10.5px] leading-relaxed ${ui.panel}`}>
                <div className="font-extrabold text-[#0F766E] dark:text-emerald-300 mb-0.5">💡 글라스아트 추천 작업 순서 Tip</div>
                <div className={ui.muted}>
                  ① 여기서 배경 누끼 정리 → <b>[글라스아트 Pro로 넘기기]</b><br />
                  ② <b>1.도안설계</b>에서 시트지 배색 · <b>2.공정시뮬</b>로 순서 확인<br />
                  ③ <b>3.실루엣</b> · <b>4.A4키트</b> · <b>5.납선순서·계산</b>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
