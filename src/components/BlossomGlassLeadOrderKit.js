// src/components/BlossomGlassLeadOrderKit.js
// 블라썸 아틀리에 — 완성 도안(JPG/PNG/PDF) 직접 불러오기 · 납선 순서 그리기(1~15 · 시작●/끝★ · 자석 스냅) · 수업용 A4 유인물 · 정밀 납선 계산기
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Calculator,
  Check,
  Copy,
  Eraser,
  Film,
  Magnet,
  Move,
  Pause,
  PenTool,
  Play,
  Printer,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Video,
  X
} from 'lucide-react';
import { renderPdfFileToDataUrl } from './BlossomAutoTrace';

const SEQ_COLORS = [
  '#C2410C', '#B45309', '#A16207', '#15803D', '#0284C7',
  '#1D4ED8', '#6D28D9', '#BE185D', '#374151', '#0F766E',
  '#111827', '#DC2626', '#D97706', '#059669', '#4F46E5'
];

const DEFAULT_STEPS_TEXT = `1. 아크릴/유리 보호필름을 제거하고 알코올로 깨끗이 닦아요.
2. 필름지를 도안에 맞게 자르고, 아크릴 뒷면에 붙여요.
* 기포가 생기지 않게 헤라로 천천히 밀착해주세요.
3. 위의 번호 순서대로 앞면에 납선을 붙여요.
4. 부자재를 연결해 마무리해요.`;

const DEFAULT_CAUTION_TEXT = `납선은 부드러운 형태라 손톱으로 누르면 상처가 생겨요.
손톱 대신 손 안쪽 살로 살살 눌러주세요.
납선의 시작(●)과 끝(★)을 다음 선이 지나갈 때 덮어주어야 깔끔하게 작업됩니다.
본폴더(우드스틱) 끝부분으로 납선을 더 예쁘게 다듬을 수 있어요.`;

function distPtSeg(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return { d: Math.hypot(p.x - a.x, p.y - a.y), proj: { x: a.x, y: a.y } };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { d: Math.hypot(p.x - proj.x, p.y - proj.y), proj };
}

function drawStar(ctx, cx, cy, r, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function extractSegmentsAndLength(polylines = [], dedupeOverlap = true) {
  const rawSegs = [];
  polylines.forEach((pl) => {
    const pts = pl.points || [];
    const n = pl.closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len >= 0.5) rawSegs.push({ a, b, len });
    }
  });

  if (!dedupeOverlap) {
    const totalMm = rawSegs.reduce((s, x) => s + x.len, 0);
    return { segs: rawSegs, totalMm, count: rawSegs.length };
  }

  const unique = [];
  rawSegs.forEach((seg) => {
    const dup = unique.some((u) => {
      const sameDir = Math.hypot(u.a.x - seg.a.x, u.a.y - seg.a.y) < 1.8 && Math.hypot(u.b.x - seg.b.x, u.b.y - seg.b.y) < 1.8;
      const revDir = Math.hypot(u.a.x - seg.b.x, u.a.y - seg.b.y) < 1.8 && Math.hypot(u.b.x - seg.a.x, u.b.y - seg.a.y) < 1.8;
      return sameDir || revDir;
    });
    if (!dup) unique.push(seg);
  });
  const totalMm = unique.reduce((s, x) => s + x.len, 0);
  return { segs: unique, totalMm, count: unique.length };
}

// 업로드된 도안 이미지에서 어두운 선 픽셀 마스크 추출 (이미지 위 자석 스냅용!)
function buildDarkLineMaskFromImage(img, gridW = 240) {
  const sc = Math.min(1, gridW / Math.max(1, img.width));
  const w = Math.max(32, Math.round(img.width * sc));
  const h = Math.max(32, Math.round(img.height * sc));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
    if (d[p + 3] > 80 && lum < 155) mask[i] = 1;
  }
  return { w, h, mask };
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
  const [subTab, setSubTab] = useState('order'); // 'order' | 'calc'

  // 완성 도안 직접 불러오기 (JPG/PNG/PDF)
  const [uploadedImg, setUploadedImg] = useState(null);
  const [uploadedName, setUploadedName] = useState('');
  const [uploadedMask, setUploadedMask] = useState(null);
  const [effBoardW, setEffBoardW] = useState(boardW || 160);
  const [effBoardH, setEffBoardH] = useState(boardH || 160);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!uploadedImg) {
      setEffBoardW(boardW || 160);
      setEffBoardH(boardH || 160);
    }
  }, [boardW, boardH, uploadedImg]);

  // 1. 납선 순서 그리기 상태
  const [activeNum, setActiveNum] = useState(1);
  const [drawTool, setDrawTool] = useState('draw'); // 'draw' | 'move_num' | 'erase'
  const [strokePx, setStrokePx] = useState(6);
  const [origLineOpacity, setOrigLineOpacity] = useState(100);
  const [magnetSnap, setMagnetSnap] = useState(true);
  const [autoNextNum, setAutoNextNum] = useState(true);
  const [sameNumMulti, setSameNumMulti] = useState(false);
  const [seqLines, setSeqLines] = useState([]);
  const [livePts, setLivePts] = useState(null);
  const dragLabelRef = useRef(null);

  // 2. 수업용 A4 유인물 상태
  const [stepsText, setStepsText] = useState(DEFAULT_STEPS_TEXT);
  const [cautionTitle, setCautionTitle] = useState('[납선 작업시 주의사항]');
  const [cautionText, setCautionText] = useState(DEFAULT_CAUTION_TEXT);
  const [studioName, setStudioName] = useState('블라썸토퍼 아틀리에');
  const [footerNote, setFooterNote] = useState('@blossom_topper_');
  const [printLayout, setPrintLayout] = useState('auto');

  // 3. 정밀 납선 길이·원가·인원 계산기 상태
  const [marginPct, setMarginPct] = useState(10);
  const [endMarginMm, setEndMarginMm] = useState(5);
  const [rollLengthM, setRollLengthM] = useState(50);
  const [rollPriceKrw, setRollPriceKrw] = useState(80000);
  const [studentCount, setStudentCount] = useState(1);
  const [doubleSided, setDoubleSided] = useState(false);
  const [dedupeOverlap, setDedupeOverlap] = useState(true);
  const [copiedCalc, setCopiedCalc] = useState(false);

  // 4. 납선 순서 PT 애니메이션 & 영상화(MediaRecorder) 상태
  const [ptPlaying, setPtPlaying] = useState(false);
  const [ptSpeed, setPtSpeed] = useState(1); // 0.5 | 1 | 2
  const [ptLoopAll, setPtLoopAll] = useState(true);
  const [ptLoopSingle, setPtLoopSingle] = useState(false);
  const [ptStepIdx, setPtStepIdx] = useState(0); // 0..seqLines.length-1
  const [ptStepProg, setPtStepProg] = useState(0); // 0..1
  const [exportAspect, setExportAspect] = useState('16:9'); // '16:9' | '9:16'
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [recordProgressPct, setRecordProgressPct] = useState(0);
  const videoCanvasRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameTsRef = useRef(0);

  const canvasRef = useRef(null);
  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);

  // 외부 완성 도안 파일(JPG/PNG/PDF) 불러오기
  const handleUploadBlueprint = async (file) => {
    if (!file) return;
    try {
      let dataUrl = '';
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        notify('PDF 도안을 고해상도 이미지로 변환 중...');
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
        setUploadedImg(im);
        setUploadedName(file.name.replace(/\.[^.]+$/, ''));
        setUploadedMask(buildDarkLineMaskFromImage(im, 240));
        // 비율에 맞게 기본 실측 크기 자동 세팅 (가로 150mm 기준)
        const ar = im.width / Math.max(1, im.height);
        const wMm = ar >= 1 ? 160 : Math.round(160 * ar);
        const hMm = ar >= 1 ? Math.round(160 / ar) : 160;
        setEffBoardW(wMm);
        setEffBoardH(hMm);
        setSeqLines([]);
        setActiveNum(1);
        notify(`[${file.name}] 도안 불러오기 완료! 도안 선 위를 따라 그리며 번호를 매겨보세요.`);
      };
      im.src = dataUrl;
    } catch (err) {
      notify('도안 파일 불러오기 실패: ' + (err?.message || '오류'));
    }
  };

  // 도안 선분 & 길이 계산 (외부 도안 이미지를 올렸을 땐 그린 seqLines 기준으로 자동 계산!)
  const activePolylinesForCalc = useMemo(() => {
    if (uploadedImg || seqLines.length > 0) {
      if (seqLines.length > 0) {
        return seqLines.map((sl) => ({ points: sl.points, closed: false }));
      }
    }
    return polylines;
  }, [uploadedImg, seqLines, polylines]);

  const segStats = useMemo(() => extractSegmentsAndLength(activePolylinesForCalc, dedupeOverlap), [activePolylinesForCalc, dedupeOverlap]);

  const calcResult = useMemo(() => {
    const baseMm = segStats.totalMm;
    const endExtraMm = segStats.count * Math.max(0, Number(endMarginMm) || 0);
    const singleRawMm = baseMm + endExtraMm;
    const singleWithPctMm = singleRawMm * (1 + Math.max(0, Number(marginPct) || 0) / 100);
    const sideMul = doubleSided ? 2 : 1;
    const qty = Math.max(1, Number(studentCount) || 1);
    const totalCm = Number(((singleWithPctMm * sideMul * qty) / 10).toFixed(1));
    const totalM = Number((totalCm / 100).toFixed(2));
    const rollCm = Math.max(100, (Number(rollLengthM) || 50) * 100);
    const rollsNeeded = Math.max(1, Math.ceil(totalCm / rollCm));
    const remainCm = Number(Math.max(0, rollsNeeded * rollCm - totalCm).toFixed(1));
    const pricePerCm = (Number(rollPriceKrw) || 80000) / rollCm;
    const estPrice = Math.round(totalCm * pricePerCm);
    return {
      baseCm: Number((baseMm / 10).toFixed(1)),
      extraCm: Number(((singleWithPctMm - baseMm) / 10).toFixed(1)),
      totalCm,
      totalM,
      rollsNeeded,
      remainCm,
      pricePerCm: Number(pricePerCm.toFixed(1)),
      estPrice,
      lineCount: segStats.count
    };
  }, [segStats, endMarginMm, marginPct, doubleSided, studentCount, rollLengthM, rollPriceKrw]);

  const CW = 640;
  const CH = 480;
  const xform = useMemo(() => {
    const pad = 28;
    const sc = Math.min((CW - pad * 2) / Math.max(40, effBoardW), (CH - pad * 2) / Math.max(40, effBoardH));
    const ox = (CW - effBoardW * sc) / 2;
    const oy = (CH - effBoardH * sc) / 2;
    return { sc, ox, oy };
  }, [effBoardW, effBoardH]);

  const clientToMm = (e) => {
    const c = canvasRef.current;
    if (!c) return { x: effBoardW / 2, y: effBoardH / 2 };
    const r = c.getBoundingClientRect();
    const px = ((e.clientX - r.left) / Math.max(1, r.width)) * CW;
    const py = ((e.clientY - r.top) / Math.max(1, r.height)) * CH;
    return { x: (px - xform.ox) / xform.sc, y: (py - xform.oy) / xform.sc };
  };

  // 도안 선 자석 스냅 (벡터 선분 + 업로드된 도안 이미지의 어두운 선 픽셀 모두 지원!)
  const snapToBlueprint = useCallback((pt) => {
    if (!magnetSnap) return pt;
    if (uploadedMask) {
      const { w, h, mask } = uploadedMask;
      const gx0 = Math.round((pt.x / Math.max(1, effBoardW)) * w);
      const gy0 = Math.round((pt.y / Math.max(1, effBoardH)) * h);
      const rad = 7;
      let bestDistSq = rad * rad + 1;
      let bx = -1, by = -1;
      for (let dy = -rad; dy <= rad; dy++) {
        const y = gy0 + dy;
        if (y < 0 || y >= h) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          const x = gx0 + dx;
          if (x < 0 || x >= w) continue;
          if (mask[y * w + x]) {
            const d2 = dx * dx + dy * dy;
            if (d2 < bestDistSq) {
              bestDistSq = d2;
              bx = x; by = y;
            }
          }
        }
      }
      if (bx >= 0) {
        return { x: (bx / w) * effBoardW, y: (by / h) * effBoardH };
      }
      return pt;
    }

    if (segStats.segs.length === 0) return pt;
    let best = pt;
    let bestD = 5.5;
    for (let i = 0; i < segStats.segs.length; i++) {
      const s = segStats.segs[i];
      const res = distPtSeg(pt, s.a, s.b);
      if (res.d < bestD) {
        bestD = res.d;
        best = res.proj;
      }
    }
    return best;
  }, [magnetSnap, uploadedMask, effBoardW, effBoardH, segStats.segs]);

  const drawOrderCanvas = useCallback((targetCanvas, opts = {}) => {
    if (!targetCanvas) return;
    const { hideSeq = false } = opts;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (targetCanvas.width !== CW * dpr || targetCanvas.height !== CH * dpr) {
      targetCanvas.width = CW * dpr;
      targetCanvas.height = CH * dpr;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CW, CH);

    const { sc, ox, oy } = xform;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, effBoardW * sc, effBoardH * sc);

    // 원본 도안 (업로드한 이미지 또는 벡터 폴리라인)
    ctx.save();
    ctx.globalAlpha = hideSeq ? 1 : Math.max(0.1, origLineOpacity / 100);
    if (uploadedImg) {
      ctx.drawImage(uploadedImg, ox, oy, effBoardW * sc, effBoardH * sc);
    } else {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = hideSeq ? 1.4 : 1.5;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      polylines.forEach((pl) => {
        const pts = pl.points || [];
        if (pts.length < 2) return;
        ctx.beginPath();
        pts.forEach((p, idx) => {
          const x = ox + p.x * sc;
          const y = oy + p.y * sc;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        if (pl.closed) ctx.closePath();
        ctx.stroke();
      });
    }
    ctx.restore();

    if (!hideSeq) {
      const drawOneSeq = (sl, isLive = false) => {
        const pts = sl.points || [];
        if (pts.length < 2) return;
        ctx.save();
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = strokePx;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        pts.forEach((p, idx) => {
          const x = ox + p.x * sc;
          const y = oy + p.y * sc;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const s0 = pts[0];
        ctx.fillStyle = sl.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ox + s0.x * sc, oy + s0.y * sc, Math.max(4.5, strokePx * 0.72), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const se = pts[pts.length - 1];
        drawStar(ctx, ox + se.x * sc, oy + se.y * sc, Math.max(7, strokePx * 1.1), sl.color);

        if (!isLive && sl.labelPos) {
          const lx = ox + sl.labelPos.x * sc;
          const ly = oy + sl.labelPos.y * sc;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lx, ly, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = sl.color;
          ctx.font = '900 10.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(sl.num), lx, ly + 0.5);
        }
        ctx.restore();
      };

      seqLines.forEach((sl) => drawOneSeq(sl, false));
      if (livePts && livePts.length > 1) {
        drawOneSeq({ num: activeNum, color: SEQ_COLORS[(activeNum - 1) % SEQ_COLORS.length], points: livePts }, true);
      }
    }
    ctx.restore();
  }, [xform, effBoardW, effBoardH, uploadedImg, polylines, origLineOpacity, seqLines, livePts, activeNum, strokePx]);

  useEffect(() => {
    if (subTab === 'order') drawOrderCanvas(canvasRef.current, { hideSeq: false });
  }, [subTab, drawOrderCanvas]);

  const handlePointerDown = (e) => {
    const raw = clientToMm(e);
    if (drawTool === 'move_num') {
      const hit = seqLines.find((sl) => sl.labelPos && Math.hypot(sl.labelPos.x - raw.x, sl.labelPos.y - raw.y) < 9);
      if (hit) dragLabelRef.current = hit.id;
      return;
    }
    if (drawTool === 'erase') {
      const hit = [...seqLines].reverse().find((sl) =>
        (sl.points || []).some((p) => Math.hypot(p.x - raw.x, p.y - raw.y) < 7)
      );
      if (hit) setSeqLines((prev) => prev.filter((x) => x.id !== hit.id));
      return;
    }
    const snapped = snapToBlueprint(raw);
    setLivePts([snapped]);
  };

  const handlePointerMove = (e) => {
    const raw = clientToMm(e);
    if (drawTool === 'move_num' && dragLabelRef.current) {
      const tid = dragLabelRef.current;
      setSeqLines((prev) => prev.map((sl) => (sl.id === tid ? { ...sl, labelPos: raw } : sl)));
      return;
    }
    if (!livePts) return;
    const snapped = snapToBlueprint(raw);
    const last = livePts[livePts.length - 1];
    if (Math.hypot(snapped.x - last.x, snapped.y - last.y) >= 1.4) {
      setLivePts((prev) => (prev ? [...prev, snapped] : null));
    }
  };

  const handlePointerUp = () => {
    if (dragLabelRef.current) {
      dragLabelRef.current = null;
      return;
    }
    if (!livePts) return;
    const pts = livePts;
    setLivePts(null);
    if (pts.length < 2) return;
    const mid = pts[Math.floor(pts.length / 2)];
    const color = SEQ_COLORS[(activeNum - 1) % SEQ_COLORS.length];
    const newLine = {
      id: `seq_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      num: activeNum,
      color,
      points: pts,
      labelPos: { x: mid.x, y: Math.max(6, mid.y - 6) }
    };
    setSeqLines((prev) => [...prev, newLine]);
    if (autoNextNum && !sameNumMulti) {
      setActiveNum((n) => (n >= 15 ? 15 : n + 1));
    }
  };

  const docDisplayTitle = uploadedName || title;

  // 순서도 1프레임 렌더링 (라이브 PT & 16:9 / 9:16 영상 녹화 공용)
  const renderSequenceFrame = useCallback((targetCanvas, stepIdx, stepProg, aspect = '16:9') => {
    if (!targetCanvas) return;
    const isVertical = aspect === '9:16';
    const W = isVertical ? 720 : 1280;
    const H = isVertical ? 1280 : 720;
    if (targetCanvas.width !== W || targetCanvas.height !== H) {
      targetCanvas.width = W;
      targetCanvas.height = H;
    }
    const ctx = targetCanvas.getContext('2d');
    ctx.save();

    // 배경 그라데이션
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#F8F6F1');
    bgGrad.addColorStop(1, '#EFECE4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 상단 타이틀 배너
    const headerH = isVertical ? 130 : 84;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, headerH);
    ctx.fillStyle = '#14B8A6';
    ctx.font = `900 ${isVertical ? 18 : 14}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('GLASS ART LEADLINE SEQUENCE', 32, isVertical ? 46 : 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isVertical ? 32 : 24}px Pretendard, sans-serif`;
    ctx.fillText(`${docDisplayTitle} — 납선 순서 가이드`, 32, isVertical ? 96 : 62);

    // 현재 단계 우측 배지
    const totalSteps = Math.max(1, seqLines.length);
    const curStepNum = seqLines[stepIdx]?.num ?? (stepIdx + 1);
    const curColor = seqLines[stepIdx]?.color || '#0F766E';
    ctx.fillStyle = curColor;
    ctx.beginPath();
    ctx.roundRect(W - 196, isVertical ? 38 : 20, 164, 44, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STEP ${curStepNum} / ${totalSteps}`, W - 114, isVertical ? 60 : 42);
    ctx.textBaseline = 'alphabetic';

    // 중앙 도안 카드 영역
    const footerH = isVertical ? 120 : 66;
    const padX = isVertical ? 36 : 72;
    const padY = 26;
    const cardX = padX;
    const cardY = headerH + padY;
    const cardW = W - padX * 2;
    const cardH = H - headerH - footerH - padY * 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2DDD4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.fill();
    ctx.stroke();

    const innerPad = 34;
    const sc = Math.min((cardW - innerPad * 2) / Math.max(40, effBoardW), (cardH - innerPad * 2) / Math.max(40, effBoardH));
    const ox = cardX + (cardW - effBoardW * sc) / 2;
    const oy = cardY + (cardH - effBoardH * sc) / 2;

    // 원본 도안 (흐리게 깔기)
    ctx.save();
    ctx.globalAlpha = Math.max(0.18, (origLineOpacity / 100) * 0.45);
    if (uploadedImg) {
      ctx.drawImage(uploadedImg, ox, oy, effBoardW * sc, effBoardH * sc);
    } else {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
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

    // 순서선 그리기 (0..stepIdx-1 완료, stepIdx는 stepProg만큼 진행)
    const drawSeqStroke = (sl, frac, isCurrent) => {
      const pts = sl.points || [];
      if (pts.length < 2 || frac <= 0) return;

      // 누적 길이 계산
      const segLens = [];
      let totalLen = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        segLens.push(l);
        totalLen += l;
      }
      const targetLen = totalLen * Math.min(1, Math.max(0, frac));

      const drawn = [pts[0]];
      let acc = 0;
      for (let i = 0; i < segLens.length; i++) {
        const l = segLens[i];
        if (acc + l <= targetLen) {
          drawn.push(pts[i + 1]);
          acc += l;
        } else {
          const rem = Math.max(0, targetLen - acc);
          const r = l > 1e-6 ? rem / l : 0;
          drawn.push({
            x: pts[i].x + (pts[i + 1].x - pts[i].x) * r,
            y: pts[i].y + (pts[i + 1].y - pts[i].y) * r
          });
          break;
        }
      }

      ctx.save();
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(5, strokePx * (isVertical ? 1.15 : 1.3));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (isCurrent) {
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 12;
      }
      ctx.beginPath();
      drawn.forEach((p, idx) => (idx === 0 ? ctx.moveTo(ox + p.x * sc, oy + p.y * sc) : ctx.lineTo(ox + p.x * sc, oy + p.y * sc)));
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 시작점 ●
      const s0 = pts[0];
      ctx.fillStyle = sl.color;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox + s0.x * sc, oy + s0.y * sc, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 진행 중인 펜촉 글로우 또는 완료 시 끝점 ★
      const tip = drawn[drawn.length - 1];
      if (frac >= 0.98) {
        drawStar(ctx, ox + tip.x * sc, oy + tip.y * sc, 11, sl.color);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ox + tip.x * sc, oy + tip.y * sc, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 번호 배지 (절반 이상 그려지면 팝인)
      if (frac >= 0.5 && sl.labelPos) {
        const lx = ox + sl.labelPos.x * sc;
        const ly = oy + sl.labelPos.y * sc;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = sl.color;
        ctx.font = '900 16px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(sl.num), lx, ly + 1);
      }
      ctx.restore();
    };

    for (let i = 0; i < seqLines.length; i++) {
      if (i < stepIdx) drawSeqStroke(seqLines[i], 1, false);
      else if (i === stepIdx) drawSeqStroke(seqLines[i], stepProg, true);
    }

    // 하단 워터마크 & 진행 바
    const barY = H - footerH + 14;
    const overallProg = seqLines.length > 0 ? (stepIdx + stepProg) / seqLines.length : 0;
    ctx.fillStyle = '#E2DDD4';
    ctx.beginPath();
    ctx.roundRect(padX, barY, cardW, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(padX, barY, Math.max(8, cardW * overallProg), 8, 4);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.font = `800 ${isVertical ? 18 : 14}px Pretendard, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(`${studioName} · ● 시작 → ★ 끝 순서대로 부착하세요`, padX, barY + (isVertical ? 44 : 32));
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F766E';
    ctx.font = `900 ${isVertical ? 20 : 15}px ui-monospace, monospace`;
    ctx.fillText(footerNote || '@blossom_topper_', W - padX, barY + (isVertical ? 44 : 32));

    ctx.restore();
  }, [docDisplayTitle, seqLines, effBoardW, effBoardH, origLineOpacity, uploadedImg, polylines, strokePx, studioName, footerNote]);

  // 라이브 PT 애니메이션 루프
  useEffect(() => {
    if (subTab !== 'video' || recordingVideo) return undefined;
    if (seqLines.length === 0) {
      renderSequenceFrame(videoCanvasRef.current, 0, 0, exportAspect);
      return undefined;
    }
    renderSequenceFrame(videoCanvasRef.current, Math.min(ptStepIdx, seqLines.length - 1), ptStepProg, exportAspect);
    if (!ptPlaying) return undefined;

    lastFrameTsRef.current = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;
      setPtStepProg((prev) => {
        const next = prev + dt * 0.65 * ptSpeed;
        if (next >= 1.15) {
          if (ptLoopSingle) return 0;
          setPtStepIdx((sIdx) => {
            if (sIdx + 1 < seqLines.length) return sIdx + 1;
            if (ptLoopAll) return 0;
            setPtPlaying(false);
            return sIdx;
          });
          return 0;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [subTab, ptPlaying, ptSpeed, ptLoopAll, ptLoopSingle, ptStepIdx, ptStepProg, seqLines, exportAspect, recordingVideo, renderSequenceFrame]);

  // 1클릭 순서 영상 녹화 & 다운로드 (Canvas captureStream + MediaRecorder)
  const handleExportSequenceVideo = async (aspectMode = exportAspect) => {
    if (seqLines.length === 0) return notify('먼저 [납선 순서 그리기] 탭에서 1번 이상 순서를 그려주세요.');
    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
    setPtPlaying(false);
    setRecordingVideo(true);
    setRecordProgressPct(0);

    const recCanvas = document.createElement('canvas');
    const isVert = aspectMode === '9:16';
    recCanvas.width = isVert ? 720 : 1280;
    recCanvas.height = isVert ? 1280 : 720;

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : 'video/mp4';

    const stream = recCanvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4500000 });
    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.href = url;
        a.download = `${docDisplayTitle.replace(/\s+/g, '_')}_납선순서_${isVert ? '9x16_릴스' : '16x9_PT'}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        resolve();
      };
    });

    recorder.start();
    const framesPerStep = Math.max(18, Math.round(42 / ptSpeed));
    const totalFrames = seqLines.length * framesPerStep + 30;
    let f = 0;

    await new Promise((resolve) => {
      const stepFrame = () => {
        if (f < seqLines.length * framesPerStep) {
          const sIdx = Math.floor(f / framesPerStep);
          const sProg = Math.min(1, (f % framesPerStep) / (framesPerStep * 0.82));
          renderSequenceFrame(recCanvas, sIdx, sProg, aspectMode);
          renderSequenceFrame(videoCanvasRef.current, sIdx, sProg, aspectMode);
        } else {
          renderSequenceFrame(recCanvas, seqLines.length - 1, 1, aspectMode);
        }
        f++;
        setRecordProgressPct(Math.min(100, Math.round((f / totalFrames) * 100)));
        if (f <= totalFrames) {
          setTimeout(stepFrame, 33);
        } else {
          resolve();
        }
      };
      stepFrame();
    });

    recorder.stop();
    await donePromise;
    setRecordingVideo(false);
    notify(`🎬 납선 순서 영상 (${isVert ? '9:16 릴스용' : '16:9 PT용'}) 저장 완료!`);
  };

  const handlePrintWorkshopHandout = () => {
    const orderCanvas = document.createElement('canvas');
    drawOrderCanvas(orderCanvas, { hideSeq: false });
    const orderImgUrl = orderCanvas.toDataURL('image/png');

    const cutCanvas = document.createElement('canvas');
    drawOrderCanvas(cutCanvas, { hideSeq: true });
    const cutImgUrl = cutCanvas.toDataURL('image/png');

    const stepLinesHtml = stepsText
      .split('\n')
      .map((ln) => ln.trim())
      .filter(Boolean)
      .map((ln) =>
        ln.startsWith('*')
          ? `<div style="color:#64748b;font-size:10.5px;padding-left:10px;margin:2px 0;">${ln}</div>`
          : `<div style="font-size:11.5px;font-weight:600;margin:4px 0;color:#0f172a;">${ln}</div>`
      )
      .join('');

    const cautionLinesHtml = cautionText
      .split('\n')
      .map((ln) => ln.trim())
      .filter(Boolean)
      .map((ln) => `<li style="margin:3px 0;">${ln}</li>`)
      .join('');

    const isTwoPage = printLayout === 'a4_2p' || (printLayout === 'auto' && Math.max(effBoardW, effBoardH) > 150);
    const isLand = printLayout === 'a4_land_1' || printLayout === 'a4_2up';

    const guideCardHtml = `
      <div style="border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;background:#fafaf9;">
        <div style="font-size:13px;font-weight:900;color:#0f766e;margin-bottom:6px;">&lt;제작 순서&gt;</div>
        ${stepLinesHtml}
        <div style="font-size:12px;font-weight:900;color:#b45309;margin:10px 0 4px;">${cautionTitle}</div>
        <ul style="margin:0;padding-left:16px;font-size:10.5px;line-height:1.55;color:#334155;">${cautionLinesHtml}</ul>
        <div style="margin-top:10px;padding-top:6px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;font-size:10px;color:#64748b;font-weight:700;">
          <span>${studioName}</span>
          <span>예상 납선 ${calcResult.totalCm}cm (${calcResult.totalM}m) · ${footerNote}</span>
        </div>
      </div>`;

    const pagesHtml = isTwoPage
      ? `
        <div class="sheet">
          <div class="hd"><b>${docDisplayTitle} — 1P 컷팅용 실측 도안</b><span>${effBoardW}×${effBoardH}mm · 실제 크기(100%) 인쇄</span></div>
          <div class="imgbox"><img src="${cutImgUrl}" /></div>
          <div class="ft">● 시작점 / ★ 끝점 · ${studioName} · ${footerNote}</div>
        </div>
        <div class="sheet">
          <div class="hd"><b>${docDisplayTitle} — 2P 납선 순서 그림 &amp; 제작 설명서</b><span>총 ${seqLines.length}번 순서</span></div>
          <div class="imgbox" style="height:140mm;"><img src="${orderImgUrl}" /></div>
          <div style="margin-top:8mm;">${guideCardHtml}</div>
        </div>`
      : `
        <div class="sheet land">
          <div class="hd"><b>${docDisplayTitle} — 납선 순서 &amp; 제작 가이드</b><span>${effBoardW}×${effBoardH}mm · ${studioName}</span></div>
          <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:10mm;align-items:start;margin-top:4mm;">
            <div class="imgbox" style="height:155mm;"><img src="${orderImgUrl}" /></div>
            <div>${guideCardHtml}</div>
          </div>
        </div>`;

    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${docDisplayTitle} — 수업용 A4 유인물</title>
      <style>
        @page { size: ${isLand ? 'A4 landscape' : 'A4 portrait'}; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#f1f5f9; }
        .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 16px; border:0; border-radius:8px; background:#14b8a6; color:#0f172a; font-weight:900; cursor:pointer; }
        .sheet { width:${isLand ? '297mm' : '210mm'}; height:${isLand ? '210mm' : '297mm'}; margin:10px auto; padding:12mm; background:#fff; box-sizing:border-box; page-break-after:always; }
        .hd { display:flex; justify-content:space-between; font-size:12px; border-bottom:1.5px solid #0f172a; padding-bottom:4px; margin-bottom:6mm; }
        .imgbox { width:100%; height:235mm; border:1px solid #e2e8f0; border-radius:8px; display:flex; align-items:center; justify-content:center; overflow:hidden; }
        .imgbox img { max-width:100%; max-height:100%; object-fit:contain; }
        .ft { margin-top:5mm; font-size:10px; color:#64748b; text-align:right; }
        @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
      </style></head><body>
      <div class="bar">
        <span style="font-size:12px;font-weight:700;">인쇄 시 반드시 [배율 100% / 실제 크기]를 선택하세요.</span>
        <button onclick="window.print()">A4 유인물 인쇄 / PDF 저장</button>
      </div>
      ${pagesHtml}
      </body></html>`);
    win.document.close();
  };

  const handleCopyCalc = () => {
    const txt = `[${docDisplayTitle} 납선 계산 결과]\n• 준비할 납선: ${calcResult.totalCm}cm (약 ${calcResult.totalM}m)\n• 도안 선 길이(${calcResult.lineCount}줄): ${calcResult.baseCm}cm + 여유분(${marginPct}% / 끝 ${endMarginMm}mm): +${calcResult.extraCm}cm\n• 인원/작품 수: ${studentCount}개 ${doubleSided ? '(양면 2배)' : '(단면)'}\n• 필요 롤(${rollLengthM}m): ${calcResult.rollsNeeded}롤 (남는 양 약 ${calcResult.remainCm}cm)\n• 예상 납선 금액: 약 ${calcResult.estPrice.toLocaleString()}원 (1cm당 ${calcResult.pricePerCm}원)`;
    navigator.clipboard?.writeText?.(txt);
    setCopiedCalc(true);
    setTimeout(() => setCopiedCalc(false), 1800);
    notify('납선 길이·금액 계산 결과가 복사되었습니다!');
  };

  const ui = {
    bg: isDark ? 'bg-[#101318] text-[#F2EFEA]' : 'bg-[#F5F4F0] text-[#1C2120]',
    card: isDark ? 'bg-[#181C22] border-white/10' : 'bg-white border-[#E2DED6]',
    sub: isDark ? 'bg-[#13171C] border-white/10' : 'bg-[#FAF9F6] border-[#E2DED6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F1EC] border-[#DFDAD0] text-[#1C2120]',
    act: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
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

      {/* 상단 전환 바 + 완성 도안 직접 불러오기 버튼 */}
      <div className={`shrink-0 px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('order')}
            className={`h-8 px-3 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${subTab === 'order' ? ui.act : ui.btn}`}
          >
            <PenTool className="w-3.5 h-3.5" /> 납선 순서 그리기 · A4 유인물
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calc')}
            className={`h-8 px-3 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${subTab === 'calc' ? ui.act : ui.btn}`}
          >
            <Calculator className="w-3.5 h-3.5" /> 납선 길이 · 롤 · 원가 계산기 ({calcResult.totalCm}cm)
          </button>
          <button
            type="button"
            onClick={() => { setSubTab('video'); setPtStepIdx(0); setPtStepProg(0); setPtPlaying(seqLines.length > 0); }}
            className={`h-8 px-3 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${subTab === 'video' ? ui.act : ui.btn}`}
          >
            <Film className="w-3.5 h-3.5" /> PT 재생 · 릴스 영상화
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-8 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Upload className="w-3.5 h-3.5" /> {uploadedImg ? '다른 도안 불러오기' : '완성 도안 불러오기 (JPG·PNG·PDF)'}
          </button>
          {uploadedImg && (
            <>
              <div className="flex items-center gap-1 text-[10.5px] font-mono">
                <input type="number" min={30} max={400} value={effBoardW} onChange={(e) => setEffBoardW(Math.max(30, Number(e.target.value) || 150))} className={`w-14 h-7 px-1.5 rounded-lg border text-center ${ui.sub}`} title="도안 실제 가로(mm)" />
                <span>×</span>
                <input type="number" min={30} max={400} value={effBoardH} onChange={(e) => setEffBoardH(Math.max(30, Number(e.target.value) || 150))} className={`w-14 h-7 px-1.5 rounded-lg border text-center ${ui.sub}`} title="도안 실제 세로(mm)" />
                <span className={ui.muted}>mm</span>
              </div>
              <button
                type="button"
                onClick={() => { setUploadedImg(null); setUploadedMask(null); setUploadedName(''); setSeqLines([]); setActiveNum(1); }}
                className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold text-rose-500 cursor-pointer ${ui.btn}`}
              >
                도안 비우기
              </button>
            </>
          )}
          {typeof onClose === 'function' && (
            <button type="button" onClick={onClose} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: 납선 순서 그리기 + 수업용 유인물 */}
      {subTab === 'order' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className={`lg:col-span-7 p-3.5 rounded-2xl border flex flex-col gap-2.5 ${ui.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-black">납선 순서 그리기 (시작 ● → 끝 ★)</div>
                <div className={`text-[10.5px] ${ui.muted}`}>
                  {uploadedImg
                    ? `불러온 도안 [${uploadedName}] 선 위를 따라 그리면 자석처럼 붙으며 번호가 자동 매겨집니다.`
                    : '번호를 고르고 도안 선 위를 따라 그리세요. 기존 도안이 있다면 우측 상단 [완성 도안 불러오기]를 누르세요.'}
                </div>
              </div>
              <span className="font-mono text-[11px] font-black text-[#0F766E]">그린 순서 {seqLines.length}줄</span>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {SEQ_COLORS.map((col, idx) => {
                const n = idx + 1;
                const act = activeNum === n;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => { setActiveNum(n); setDrawTool('draw'); }}
                    style={{ backgroundColor: col }}
                    className={`w-7 h-7 rounded-full text-white font-mono text-[11px] font-black cursor-pointer transition-transform ${act ? 'ring-2 ring-offset-2 ring-[#0F766E] scale-110' : 'opacity-80 hover:opacity-100'}`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'draw', label: '그리기', icon: PenTool },
                { id: 'move_num', label: '번호 옮기기', icon: Move },
                { id: 'erase', label: '선 지우기', icon: Eraser }
              ].map((t) => {
                const IC = t.icon;
                return (
                  <button key={t.id} type="button" onClick={() => setDrawTool(t.id)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${drawTool === t.id ? ui.act : ui.btn}`}>
                    <IC className="w-3.5 h-3.5" /> {t.label}
                  </button>
                );
              })}
              <button type="button" onClick={() => setSeqLines((p) => p.slice(0, -1))} disabled={!seqLines.length} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 ${ui.btn}`}>
                <RotateCcw className="w-3.5 h-3.5" /> 되돌리기
              </button>
              <button type="button" onClick={() => { setSeqLines([]); setActiveNum(1); }} disabled={!seqLines.length} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 text-rose-500 cursor-pointer disabled:opacity-35 ${ui.btn}`}>
                <Trash2 className="w-3.5 h-3.5" /> 전부 지우기
              </button>
            </div>

            <div className="flex-1 min-h-[280px] flex items-center justify-center rounded-xl border border-black/10 bg-white overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`w-full max-w-[640px] aspect-[4/3] touch-none ${drawTool === 'draw' ? 'cursor-crosshair' : 'cursor-pointer'}`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
              <div className="flex items-center gap-3 flex-wrap">
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={magnetSnap} onChange={(e) => setMagnetSnap(e.target.checked)} className="accent-[#0F766E]" />
                  <Magnet className="w-3.5 h-3.5 text-[#0F766E]" /> 도안 선에 자석처럼 붙이기
                </label>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={autoNextNum} onChange={(e) => setAutoNextNum(e.target.checked)} className="accent-[#0F766E]" />
                  다 그리면 다음 번호로
                </label>
                <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                  <input type="checkbox" checked={sameNumMulti} onChange={(e) => setSameNumMulti(e.target.checked)} className="accent-[#0F766E]" />
                  같은 번호로 따로 그리기
                </label>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10.5px]">
                <label className="inline-flex items-center gap-1">선 굵기 <input type="range" min={3} max={12} value={strokePx} onChange={(e) => setStrokePx(Number(e.target.value))} className="w-16 accent-[#0F766E]" /> {strokePx}</label>
                <label className="inline-flex items-center gap-1">원본 선 <input type="range" min={15} max={100} value={origLineOpacity} onChange={(e) => setOrigLineOpacity(Number(e.target.value))} className="w-16 accent-[#0F766E]" /> {origLineOpacity}%</label>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-5 p-3.5 rounded-2xl border flex flex-col gap-3 ${ui.card}`}>
            <div className="text-[13px] font-black">&lt;수업용 A4 유인물 &amp; 제작 설명서&gt;</div>

            <label className="space-y-1 text-[11px]">
              <span className={`font-bold ${ui.muted}`}>제작 순서 (한 줄씩, *로 시작하면 회색 팁)</span>
              <textarea rows={5} value={stepsText} onChange={(e) => setStepsText(e.target.value)} className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${ui.sub}`} />
            </label>

            <label className="space-y-1 text-[11px]">
              <span className={`font-bold ${ui.muted}`}>주의사항 제목</span>
              <input type="text" value={cautionTitle} onChange={(e) => setCautionTitle(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.sub}`} />
            </label>

            <label className="space-y-1 text-[11px]">
              <span className={`font-bold ${ui.muted}`}>주의사항 내용 (한 줄씩)</span>
              <textarea rows={4} value={cautionText} onChange={(e) => setCautionText(e.target.value)} className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${ui.sub}`} />
            </label>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <label className="space-y-1">
                <span className={`font-bold ${ui.muted}`}>공방 이름</span>
                <input type="text" value={studioName} onChange={(e) => setStudioName(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.sub}`} />
              </label>
              <label className="space-y-1">
                <span className={`font-bold ${ui.muted}`}>작게 들어갈 문구 (출처 등)</span>
                <input type="text" value={footerNote} onChange={(e) => setFooterNote(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] font-mono outline-none ${ui.sub}`} />
              </label>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <span className={`font-bold ${ui.muted}`}>유인물 모양</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'auto', label: '자동 맞춤' },
                  { id: 'a4_land_1', label: 'A4 가로 1장' },
                  { id: 'a4_2p', label: 'A4 2장(도안+설명)' }
                ].map((opt) => (
                  <button key={opt.id} type="button" onClick={() => setPrintLayout(opt.id)} className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${printLayout === opt.id ? ui.act : ui.btn}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePrintWorkshopHandout}
              className="mt-auto w-full h-11 rounded-xl bg-[#0F766E] hover:brightness-110 text-white text-[13px] font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <Printer className="w-4 h-4" /> 수업용 A4 유인물 인쇄 · PDF 저장
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: 정밀 납선 길이 · 롤 · 원가 · 수업 인원 계산기 */}
      {subTab === 'calc' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 max-w-3xl mx-auto w-full space-y-4">
          <div className={`p-5 rounded-2xl border space-y-4 ${ui.card}`}>
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-black/10 dark:border-white/10 pb-4">
              <div>
                <div className={`text-[11px] font-bold ${ui.muted}`}>준비할 납선 총 길이 ({studentCount}개 · {doubleSided ? '양면 2배' : '단면'})</div>
                <div className="text-[34px] font-mono font-black text-[#0F766E] leading-tight mt-0.5">
                  {calcResult.totalCm} <span className="text-[18px]">cm</span>
                </div>
                <div className={`text-[12px] font-mono ${ui.muted}`}>
                  약 {calcResult.totalM} m · {rollLengthM}m 롤 <b>{calcResult.rollsNeeded}롤</b> 필요 (남는 양 약 {calcResult.remainCm.toLocaleString()} cm)
                </div>
              </div>
              <div className="text-right">
                <div className={`text-[11px] font-bold ${ui.muted}`}>예상 납선 금액</div>
                <div className="text-[24px] font-mono font-black">{calcResult.estPrice.toLocaleString()}원</div>
                <div className={`text-[10.5px] font-mono ${ui.muted}`}>1cm당 {calcResult.pricePerCm}원 ({rollLengthM}m 1롤 {Number(rollPriceKrw).toLocaleString()}원 기준)</div>
              </div>
            </div>

            <div className={`p-3 rounded-xl border grid grid-cols-3 gap-2 text-center font-mono text-[11.5px] ${ui.sub}`}>
              <div><div className={`text-[10px] font-sans ${ui.muted}`}>도안 선 길이 ({calcResult.lineCount}줄)</div><b>{calcResult.baseCm} cm</b></div>
              <div><div className={`text-[10px] font-sans ${ui.muted}`}>여유분 ({marginPct}% + 끝{endMarginMm}mm)</div><b>+{calcResult.extraCm} cm</b></div>
              <div><div className={`text-[10px] font-sans ${ui.muted}`}>최종 합계</div><b className="text-[#0F766E]">{calcResult.totalCm} cm</b></div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11.5px]">
              <label className="space-y-1">
                <span className="font-bold">여유분 (%)</span>
                <input type="number" min={0} max={50} value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
              </label>
              <label className="space-y-1">
                <span className="font-bold">선마다 끝 여유 (mm)</span>
                <input type="number" min={0} max={30} value={endMarginMm} onChange={(e) => setEndMarginMm(Number(e.target.value))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
              </label>
              <label className="space-y-1">
                <span className="font-bold">만들 작품 수 / 인원</span>
                <input type="number" min={1} max={200} value={studentCount} onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value)))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
              </label>
              <label className="space-y-1">
                <span className="font-bold">납선 1롤 길이 (m)</span>
                <input type="number" min={1} max={200} value={rollLengthM} onChange={(e) => setRollLengthM(Number(e.target.value))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold">납선 1롤 금액 (원)</span>
                <input type="number" min={1000} step={1000} value={rollPriceKrw} onChange={(e) => setRollPriceKrw(Number(e.target.value))} className={`w-full h-9 px-3 rounded-xl border font-mono font-bold outline-none ${ui.sub}`} />
              </label>
            </div>

            <div className="space-y-2 pt-1 text-[12px]">
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={doubleSided} onChange={(e) => setDoubleSided(e.target.checked)} className="w-4 h-4 accent-[#0F766E]" />
                <span>양면 작업 (아크릴 앞뒤로 납선 부착 → 2배 계산)</span>
              </label>
              <label className="flex items-center gap-2 font-bold cursor-pointer">
                <input type="checkbox" checked={dedupeOverlap} onChange={(e) => setDedupeOverlap(e.target.checked)} className="w-4 h-4 accent-[#0F766E]" />
                <span>겹친 선은 한 번만 세기 (맞닿은 셀 경계선 중복 제거 — 권장 ON)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleCopyCalc}
              className="w-full h-11 rounded-xl bg-[#0F766E] hover:brightness-110 text-white text-[13px] font-black inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedCalc ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCalc ? '계산 결과 복사 완료!' : '계산 결과 텍스트 복사 (견적·발주용)'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: 원데이 클래스 PT 무한반복 플레이어 + 16:9 PT / 9:16 릴스 영상 녹화 */}
      {subTab === 'video' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 max-w-5xl mx-auto w-full space-y-3">
          <div className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={!seqLines.length || recordingVideo}
                onClick={() => setPtPlaying((v) => !v)}
                className="h-9 px-3.5 rounded-xl bg-[#0F766E] text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {ptPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {ptPlaying ? '일시정지' : '순서 재생'}
              </button>
              <button
                type="button"
                disabled={!seqLines.length || recordingVideo}
                onClick={() => { setPtStepIdx((i) => Math.max(0, i - 1)); setPtStepProg(0); }}
                className={`h-9 px-2.5 rounded-xl border cursor-pointer disabled:opacity-35 ${ui.btn}`}
                title="이전 번호"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!seqLines.length || recordingVideo}
                onClick={() => { setPtStepIdx((i) => Math.min(Math.max(0, seqLines.length - 1), i + 1)); setPtStepProg(0); }}
                className={`h-9 px-2.5 rounded-xl border cursor-pointer disabled:opacity-35 ${ui.btn}`}
                title="다음 번호"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              {/* 배속 0.5x / 1x / 2x */}
              <div className="flex items-center gap-1 pl-1">
                {[0.5, 1, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setPtSpeed(sp)}
                    className={`h-8 px-2.5 rounded-lg border font-mono text-[11px] font-black cursor-pointer ${ptSpeed === sp ? ui.act : ui.btn}`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPtLoopAll((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ptLoopAll ? ui.act : ui.btn}`}
              >
                <Repeat className="w-3.5 h-3.5" /> 무한 반복
              </button>
              <button
                type="button"
                onClick={() => setPtLoopSingle((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ptLoopSingle ? 'bg-amber-600 text-white border-amber-500' : ui.btn}`}
              >
                현재 번호만 반복
              </button>
            </div>

            {/* 16:9 PT용 / 9:16 릴스용 영상 저장 */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                disabled={!seqLines.length || recordingVideo}
                onClick={() => { setExportAspect('16:9'); handleExportSequenceVideo('16:9'); }}
                className="h-9 px-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Video className="w-3.5 h-3.5" /> {recordingVideo && exportAspect === '16:9' ? `녹화 중 ${recordProgressPct}%` : '16:9 PT 영상 저장'}
              </button>
              <button
                type="button"
                disabled={!seqLines.length || recordingVideo}
                onClick={() => { setExportAspect('9:16'); handleExportSequenceVideo('9:16'); }}
                className="h-9 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Film className="w-3.5 h-3.5" /> {recordingVideo && exportAspect === '9:16' ? `녹화 중 ${recordProgressPct}%` : '9:16 릴스·쇼츠 저장'}
              </button>
            </div>
          </div>

          {/* 번호별 퀵 점프 바 */}
          {seqLines.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {seqLines.map((sl, idx) => (
                <button
                  key={sl.id}
                  type="button"
                  onClick={() => { setPtStepIdx(idx); setPtStepProg(0); }}
                  style={{ backgroundColor: idx === ptStepIdx ? sl.color : undefined }}
                  className={`h-7 px-2.5 rounded-full border font-mono text-[11px] font-black cursor-pointer ${
                    idx === ptStepIdx ? 'text-white border-transparent scale-105 shadow' : ui.btn
                  }`}
                >
                  #{sl.num}
                </button>
              ))}
            </div>
          )}

          {/* 라이브 PT 프리뷰 캔버스 */}
          <div className={`p-3 rounded-2xl border flex items-center justify-center ${ui.card}`}>
            {seqLines.length === 0 ? (
              <div className={`py-20 text-center space-y-2 text-[13px] ${ui.muted}`}>
                <div className="font-black">아직 그려진 납선 순서가 없습니다.</div>
                <div>[납선 순서 그리기] 탭에서 1번부터 순서를 그리면 여기서 바로 PT 재생 및 릴스 영상으로 저장할 수 있습니다.</div>
              </div>
            ) : (
              <canvas
                ref={videoCanvasRef}
                className={`rounded-xl shadow-lg border border-black/10 ${
                  exportAspect === '9:16' ? 'h-[62dvh] w-auto aspect-[9/16]' : 'w-full max-w-[960px] aspect-[16/9]'
                }`}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
