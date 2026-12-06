// src/components/viewer/DrawMaskOverlay.js (Pro Mask Studio — Live Cutout/Invert · Linear/Expansion/Opacity Export · AI Auto-Matte)
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNLEStore } from '../../store/useNLEStore';
import { aiVisionEngine } from '../../engine/AIVisionEngine';

const SvgBrush = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.14 8.14a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
  </svg>
);
const SvgEraser = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75L14.25 12m0 0l2.25 2.25M14.25 12l2.25-2.25M14.25 12L12 14.25m-2.58 4.92l-6.375-6.375a2.25 2.25 0 010-3.182L9.42 3.238a2.25 2.25 0 013.182 0l8.16 8.16a2.25 2.25 0 010 3.182l-6.375 6.375a2.25 2.25 0 01-3.182 0z" />
  </svg>
);
const SvgRect = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <rect x="3.75" y="5.25" width="16.5" height="13.5" rx="2" />
  </svg>
);
const SvgCircle = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <ellipse cx="12" cy="12" rx="8.25" ry="8.25" />
  </svg>
);
const SvgPen = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
  </svg>
);
const SvgLinear = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
  </svg>
);
const SvgInvert = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-9L21 12m0 0l-4.5 4.5M21 12H7.5" />
  </svg>
);
const SvgUndo = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
  </svg>
);
const SvgRedo = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l6-6m0 0l-6-6m6 6H9a6 6 0 000 12h3" />
  </svg>
);
const SvgClose = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export default function DrawMaskOverlay({ clipId, onClose }) {
  const { entities, updateClip, playhead } = useNLEStore();
  const clip = entities?.clips?.[clipId];
  const savedMask = clip?.maskConfig || {};

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const mediaPreviewRef = useRef(null);
  const animFrameRef = useRef(null);

  const [activeTool, setActiveTool] = useState('brush');
  const [viewMode, setViewMode] = useState('overlay'); // 'overlay' | 'cutout' | 'matte'

  // 기존 저장된 마스크 파라미터 100% 복원
  const [brushSize, setBrushSize] = useState(32);
  const [brushFeather, setBrushFeather] = useState(savedMask.feather ?? 14);
  const [maskOpacity, setMaskOpacity] = useState(savedMask.opacity ?? 100);
  const [maskExpansion, setMaskExpansion] = useState(savedMask.expansion ?? 0);
  const [isInverted, setIsInverted] = useState(Boolean(savedMask.inverted));
  const [aiMatteUrl, setAiMatteUrl] = useState(savedMask.aiMatteUrl || null);

  const [shapes, setShapes] = useState(() => (Array.isArray(savedMask.shapes) ? savedMask.shapes : []));
  const [historyStack, setHistoryStack] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);

  const [currentStroke, setCurrentStroke] = useState([]);
  const [shapeStartPos, setShapeStartPos] = useState(null);
  const [currentShapePreview, setCurrentShapePreview] = useState(null);
  const [polygonPoints, setPolygonPoints] = useState([]);
  const [cursorPos, setCursorPos] = useState(null);
  const [liveCutoutUrl, setLiveCutoutUrl] = useState(savedMask.maskDataUrl || null);
  const [zoomLevel, setZoomLevel] = useState(100);

  // 동영상 프레임 동기화
  useEffect(() => {
    if (clip && mediaPreviewRef.current && clip.type === 'video') {
      const offsetInClip = Math.max(0, (clip.inPoint || clip.mediaOffset || 0) + Math.max(0, playhead - (clip.start || 0)));
      mediaPreviewRef.current.currentTime = offsetInClip;
    }
  }, [clip, playhead]);

  // 단일 도형 벡터 렌더러 (프리뷰 캔버스 & 최종 720x1280 알파 매트 100% 공용)
  const renderMaskShapesToCtx = useCallback(
    (ctx, w, h, scaleFactor, opts = {}) => {
      const {
        isExport = false,
        fillCol = '#FFFFFF',
        shadowCol = '#FFFFFF',
        shapeList = shapes,
        inverted = isInverted
      } = opts;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (inverted) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(0, 0, w, h);
      }

      const expPx = maskExpansion * scaleFactor;
      const featherPx = brushFeather * scaleFactor;

      const drawOne = (s) => {
        ctx.save();
        ctx.beginPath();

        // 반전 모드에서는 일반 도형이 구멍(destination-out)을 뚫고, 지우개가 복구(source-over)함
        const isPunchOut = inverted ? !s.isEraser : Boolean(s.isEraser);
        ctx.globalCompositeOperation = isPunchOut ? 'destination-out' : 'source-over';
        ctx.fillStyle = isPunchOut ? '#000000' : fillCol;
        ctx.strokeStyle = isPunchOut ? '#000000' : fillCol;
        ctx.shadowBlur = isPunchOut && !inverted ? 0 : (s.feather ?? brushFeather) * scaleFactor;
        ctx.shadowColor = isPunchOut ? 'transparent' : shadowCol;

        if (s.type === 'brush' || !s.type) {
          if (!s.points || s.points.length < 2) {
            ctx.restore();
            return;
          }
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(2, ((s.size || brushSize) + maskExpansion) * scaleFactor);
          ctx.moveTo(s.points[0].nx * w, s.points[0].ny * h);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].nx * w, s.points[i].ny * h);
          }
          ctx.stroke();
        } else if (s.type === 'rect') {
          const x = Math.min(s.startX, s.endX) * w;
          const y = Math.min(s.startY, s.endY) * h;
          const rw = Math.abs(s.endX - s.startX) * w;
          const rh = Math.abs(s.endY - s.startY) * h;
          ctx.shadowBlur = featherPx;
          ctx.rect(x - expPx, y - expPx, Math.max(2, rw + expPx * 2), Math.max(2, rh + expPx * 2));
          ctx.fill();
        } else if (s.type === 'circle') {
          const cx = ((s.startX + s.endX) / 2) * w;
          const cy = ((s.startY + s.endY) / 2) * h;
          const rx = Math.max(2, Math.abs(((s.endX - s.startX) * w) / 2) + expPx);
          const ry = Math.max(2, Math.abs(((s.endY - s.startY) * h) / 2) + expPx);
          ctx.shadowBlur = featherPx;
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.type === 'linear') {
          const grad = ctx.createLinearGradient(s.startX * w, s.startY * h, s.endX * w, s.endY * h);
          grad.addColorStop(0, isPunchOut ? 'rgba(0,0,0,1)' : fillCol);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.shadowBlur = 0;
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        } else if (s.type === 'pen' && s.points?.length >= 3) {
          ctx.shadowBlur = featherPx;
          ctx.moveTo(s.points[0].nx * w, s.points[0].ny * h);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].nx * w, s.points[i].ny * h);
          }
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      };

      shapeList.forEach(drawOne);

      if (!isExport) {
        if (currentStroke.length > 1) {
          drawOne({
            type: 'brush',
            points: currentStroke,
            size: brushSize,
            feather: brushFeather,
            isEraser: activeTool === 'eraser'
          });
        }
        if (currentShapePreview) drawOne(currentShapePreview);
      }

      // 마스크 전체 불투명도 적용 (Export 시)
      if (isExport && maskOpacity < 100) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0.05, maskOpacity / 100)})`;
        ctx.fillRect(0, 0, w, h);
      }

      ctx.restore();
    },
    [shapes, isInverted, maskExpansion, brushFeather, brushSize, currentStroke, activeTool, currentShapePreview, maskOpacity]
  );

  // 고해상도 720x1280 알파 매트 생성기
  const buildAlphaMatteDataUrl = useCallback(() => {
    if (shapes.length === 0 && aiMatteUrl) return aiMatteUrl;
    if (shapes.length === 0) return null;

    const expCanvas = document.createElement('canvas');
    expCanvas.width = 720;
    expCanvas.height = 1280;
    const ctx = expCanvas.getContext('2d');
    renderMaskShapesToCtx(ctx, 720, 1280, 2.2, {
      isExport: true,
      fillCol: '#FFFFFF',
      shadowCol: '#FFFFFF',
      shapeList: shapes,
      inverted: isInverted
    });
    return expCanvas.toDataURL('image/png');
  }, [shapes, aiMatteUrl, renderMaskShapesToCtx, isInverted]);

  // 컷아웃 모드일 때 실시간 알파 매트 갱신
  useEffect(() => {
    if (viewMode === 'cutout') {
      setLiveCutoutUrl(buildAlphaMatteDataUrl());
    }
  }, [viewMode, shapes, isInverted, brushFeather, maskExpansion, maskOpacity, buildAlphaMatteDataUrl]);

  // 캔버스 프리뷰 리드로우
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    const w = canvas.width;
    const h = canvas.height;
    const dpr = window.devicePixelRatio || 1;

    if (viewMode === 'cutout') {
      ctx.clearRect(0, 0, w, h);
    } else {
      const fillCol = viewMode === 'matte' ? '#FFFFFF' : `rgba(239, 68, 68, ${0.8 * (maskOpacity / 100)})`;
      const shadowCol = viewMode === 'matte' ? 'rgba(255,255,255,0.85)' : 'rgba(239, 68, 68, 0.9)';
      renderMaskShapesToCtx(ctx, w, h, dpr, { isExport: false, fillCol, shadowCol });
    }

    // 펜툴 가이드라인 렌더링
    if (polygonPoints.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 2 * dpr;
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.moveTo(polygonPoints[0].nx * w, polygonPoints[0].ny * h);
      for (let i = 1; i < polygonPoints.length; i++) {
        ctx.lineTo(polygonPoints[i].nx * w, polygonPoints[i].ny * h);
      }
      ctx.stroke();

      polygonPoints.forEach((pt, pIdx) => {
        ctx.beginPath();
        ctx.fillStyle = pIdx === 0 ? '#10B981' : '#00E5FF';
        ctx.arc(pt.nx * w, pt.ny * h, (pIdx === 0 ? 6 : 4.5) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  }, [viewMode, maskOpacity, renderMaskShapesToCtx, polygonPoints]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvasRef.current.width = Math.round(rect.width * dpr);
        canvasRef.current.height = Math.round(rect.height * dpr);
        redrawCanvas();
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [redrawCanvas]);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(() => redrawCanvas());
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [redrawCanvas]);

  const getNormalizedPos = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { nx: 0, ny: 0, px: 0, py: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX ?? (e.touches?.[0]?.clientX || 0);
    const clientY = e.clientY ?? (e.touches?.[0]?.clientY || 0);
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      nx: Math.max(0, Math.min(1, px / rect.width)),
      ny: Math.max(0, Math.min(1, py / rect.height)),
      px,
      py
    };
  };

  const pushShape = (newShape) => {
    setAiMatteUrl(null);
    setShapes((prev) => [...prev, newShape]);
    setHistoryStack([]);
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    try { e.target.setPointerCapture?.(e.pointerId); } catch (_) {}

    const pos = getNormalizedPos(e);

    if (activeTool === 'pen') {
      if (polygonPoints.length > 2) {
        const startPt = polygonPoints[0];
        if (Math.hypot(pos.nx - startPt.nx, pos.ny - startPt.ny) < 0.05) {
          pushShape({ type: 'pen', points: [...polygonPoints, startPt] });
          setPolygonPoints([]);
          return;
        }
      }
      setPolygonPoints((prev) => [...prev, { nx: pos.nx, ny: pos.ny }]);
      return;
    }

    setIsDrawing(true);
    setShapeStartPos({ nx: pos.nx, ny: pos.ny });
    if (activeTool === 'brush' || activeTool === 'eraser') {
      setCurrentStroke([{ nx: pos.nx, ny: pos.ny }]);
    }
  };

  const handlePointerMove = (e) => {
    const pos = getNormalizedPos(e);
    setCursorPos({ x: pos.px, y: pos.py });
    if (!isDrawing) return;
    e.preventDefault();

    if (activeTool === 'brush' || activeTool === 'eraser') {
      setCurrentStroke((prev) => [...prev, { nx: pos.nx, ny: pos.ny }]);
    } else if (['rect', 'circle', 'linear'].includes(activeTool) && shapeStartPos) {
      setCurrentShapePreview({
        type: activeTool,
        startX: shapeStartPos.nx,
        startY: shapeStartPos.ny,
        endX: pos.nx,
        endY: pos.ny
      });
    }
  };

  const handlePointerUp = (e) => {
    try { e.target.releasePointerCapture?.(e.pointerId); } catch (_) {}
    if (!isDrawing) return;
    setIsDrawing(false);

    if (activeTool === 'brush' || activeTool === 'eraser') {
      if (currentStroke.length > 1) {
        pushShape({
          type: 'brush',
          points: currentStroke,
          size: brushSize,
          feather: brushFeather,
          isEraser: activeTool === 'eraser'
        });
      }
      setCurrentStroke([]);
    } else if (currentShapePreview) {
      pushShape(currentShapePreview);
      setCurrentShapePreview(null);
      setShapeStartPos(null);
    }
  };

  const handleUndo = () => {
    if (polygonPoints.length > 0) {
      setPolygonPoints((prev) => prev.slice(0, -1));
      return;
    }
    if (shapes.length === 0) return;
    setHistoryStack((prev) => [...prev, shapes[shapes.length - 1]]);
    setShapes((prev) => prev.slice(0, -1));
  };

  const handleRedo = () => {
    if (historyStack.length === 0) return;
    setShapes((prev) => [...prev, historyStack[historyStack.length - 1]]);
    setHistoryStack((prev) => prev.slice(0, -1));
  };

  const handleClearAll = () => {
    if (window.confirm('그려진 모든 마스크를 초기화하시겠습니까?')) {
      setShapes([]);
      setPolygonPoints([]);
      setHistoryStack([]);
      setAiMatteUrl(null);
      setLiveCutoutUrl(null);
    }
  };

  // 원클릭 AI 인물 자동 배경 분리
  const handleAiAutoSegment = () => {
    if (!mediaPreviewRef.current) return;
    const matte = aiVisionEngine.generateAutoSegmentationMatte(mediaPreviewRef.current);
    if (!matte) return alert('AI 배경 분리에 실패했습니다. 미디어 로딩 후 다시 시도해 주세요.');
    setShapes([]);
    setAiMatteUrl(matte);
    setLiveCutoutUrl(matte);
    setViewMode('cutout');
  };

  const handleApply = () => {
    const maskDataUrl = buildAlphaMatteDataUrl();
    if (!maskDataUrl) {
      updateClip(clipId, { maskConfig: { enabled: false, shapes: [], maskDataUrl: null } });
      onClose();
      return;
    }

    updateClip(clipId, {
      maskConfig: {
        enabled: true,
        inverted: isInverted,
        opacity: maskOpacity,
        feather: brushFeather,
        expansion: maskExpansion,
        shapes,
        aiMatteUrl,
        maskDataUrl
      }
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#07080B]/95 backdrop-blur-2xl flex flex-col items-center justify-between p-2 sm:p-4 select-none text-zinc-100 font-sans pb-[env(safe-area-inset-bottom,8px)] pt-[env(safe-area-inset-top,8px)]">
      {/* 1. 상단 툴 선택 및 조절 바 */}
      <div className="w-full max-w-4xl bg-[#12141C] border border-white/10 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xl shrink-0">
        <div className="flex items-center gap-1 bg-[#0A0B0E] p-1 rounded-xl border border-white/5 overflow-x-auto hide-scrollbar">
          {[
            { id: 'brush', icon: <SvgBrush />, label: '브러시' },
            { id: 'eraser', icon: <SvgEraser />, label: '지우개' },
            { id: 'rect', icon: <SvgRect />, label: '직사각형' },
            { id: 'circle', icon: <SvgCircle />, label: '타원' },
            { id: 'pen', icon: <SvgPen />, label: '펜툴' },
            { id: 'linear', icon: <SvgLinear />, label: '리니어' }
          ].map((tool) => (
            <button
              key={tool.id}
              onClick={() => { setActiveTool(tool.id); setPolygonPoints([]); }}
              className={`px-2 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-all ${
                activeTool === tool.id ? 'bg-[#00E5FF] text-black font-black shadow-sm' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tool.icon}
              <span className="hidden sm:inline">{tool.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex flex-col">
            <div className="flex justify-between text-[9px] font-mono text-zinc-400 font-bold">
              <span>반경</span><span className="text-[#00E5FF]">{brushSize}px</span>
            </div>
            <input type="range" min="4" max="120" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-16 h-1 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
          </div>
          <div className="flex flex-col">
            <div className="flex justify-between text-[9px] font-mono text-zinc-400 font-bold">
              <span>페더</span><span className="text-[#00E5FF]">{brushFeather}px</span>
            </div>
            <input type="range" min="0" max="50" value={brushFeather} onChange={(e) => setBrushFeather(Number(e.target.value))} className="w-16 h-1 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
          </div>
          <div className="flex flex-col">
            <div className="flex justify-between text-[9px] font-mono text-zinc-400 font-bold">
              <span>확장</span><span className="text-[#00E5FF]">{maskExpansion > 0 ? `+${maskExpansion}` : maskExpansion}px</span>
            </div>
            <input type="range" min="-30" max="30" value={maskExpansion} onChange={(e) => setMaskExpansion(Number(e.target.value))} className="w-16 h-1 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
          </div>
          <div className="flex flex-col">
            <div className="flex justify-between text-[9px] font-mono text-zinc-400 font-bold">
              <span>불투명</span><span className="text-[#00E5FF]">{maskOpacity}%</span>
            </div>
            <input type="range" min="10" max="100" value={maskOpacity} onChange={(e) => setMaskOpacity(Number(e.target.value))} className="w-16 h-1 accent-[#00E5FF] bg-zinc-800 rounded cursor-pointer" />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleAiAutoSegment}
            className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-gradient-to-r from-indigo-600 to-sky-600 text-white cursor-pointer active:scale-95"
            title="AI 인물 자동 배경 분리"
          >
            ✨ AI 분리
          </button>
          <button
            onClick={() => setIsInverted(!isInverted)}
            className={`px-2 py-1 rounded-lg text-xs font-bold border flex items-center gap-1 cursor-pointer transition-all ${
              isInverted ? 'bg-[#00E5FF]/20 border-[#00E5FF] text-[#00E5FF]' : 'bg-white/5 border-white/10 text-zinc-400'
            }`}
            title="마스크 영역 반전"
          >
            <SvgInvert /><span className="hidden sm:inline">반전</span>
          </button>
          <button onClick={handleUndo} disabled={shapes.length === 0 && polygonPoints.length === 0} className="p-1 rounded bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30 cursor-pointer"><SvgUndo /></button>
          <button onClick={handleRedo} disabled={historyStack.length === 0} className="p-1 rounded bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30 cursor-pointer"><SvgRedo /></button>
          <button onClick={onClose} className="w-6 h-6 rounded bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer ml-1"><SvgClose /></button>
        </div>
      </div>

      {/* 2. 중앙 9:16 뷰포트 */}
      <div
        ref={containerRef}
        style={{ transform: `scale(${zoomLevel / 100})` }}
        className="relative flex-1 min-h-0 aspect-[9/16] border-2 border-[#00E5FF]/60 rounded-2xl overflow-hidden shadow-2xl cursor-crosshair touch-none my-1 bg-black transition-transform duration-100"
      >
        {/* 컷아웃 체커보드 배경 */}
        {viewMode === 'cutout' && (
          <div
            className="absolute inset-0 pointer-events-none opacity-40"
            style={{
              backgroundImage: 'linear-gradient(45deg, #27272a 25%, transparent 25%), linear-gradient(-45deg, #27272a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272a 75%), linear-gradient(-45deg, transparent 75%, #27272a 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px'
            }}
          />
        )}

        {clip && (
          <div
            className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden"
            style={
              viewMode === 'cutout' && liveCutoutUrl
                ? {
                    maskImage: `url(${liveCutoutUrl})`,
                    WebkitMaskImage: `url(${liveCutoutUrl})`,
                    maskSize: 'cover',
                    WebkitMaskSize: 'cover'
                  }
                : viewMode === 'matte'
                ? { opacity: 0 }
                : undefined
            }
          >
            {clip.type === 'video' ? (
              <video ref={mediaPreviewRef} src={clip.url} crossOrigin="anonymous" className="w-full h-full object-cover" muted playsInline />
            ) : (
              <img ref={mediaPreviewRef} src={clip.url} crossOrigin="anonymous" alt="" className="w-full h-full object-cover" />
            )}
          </div>
        )}

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setCursorPos(null)}
          className="absolute inset-0 w-full h-full z-20 touch-none"
        />

        {/* 브러시/지우개 실시간 반경 커서 링 */}
        {cursorPos && (activeTool === 'brush' || activeTool === 'eraser') && (
          <div
            className={`absolute rounded-full border pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 ${
              activeTool === 'eraser' ? 'border-white bg-white/10' : 'border-[#00E5FF] bg-[#00E5FF]/15'
            }`}
            style={{
              left: `${cursorPos.x}px`,
              top: `${cursorPos.y}px`,
              width: `${Math.max(6, brushSize + maskExpansion)}px`,
              height: `${Math.max(6, brushSize + maskExpansion)}px`
            }}
          />
        )}

        <div className="absolute top-2 left-2 z-30 bg-black/80 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[9px] text-[#00E5FF] font-bold border border-white/10 pointer-events-none flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] animate-ping" />
          {activeTool === 'pen'
            ? '점들을 찍고 초록색 시작점을 터치해 닫으세요'
            : activeTool === 'linear'
            ? '드래그 방향으로 부드러운 그라데이션 마스크를 생성합니다'
            : isInverted
            ? '반전 활성: 붉은 영역이 보존되고 칠한 부분이 뚫립니다'
            : '붉은색 마킹 영역이 마스크 투과 구역입니다'}
        </div>
      </div>

      {/* 3. 하단 프리뷰 모드 및 확정 액션 바 */}
      <div className="w-full max-w-4xl bg-[#12141C] border border-white/10 rounded-2xl p-2 sm:p-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xl shrink-0">
        <div className="flex items-center gap-1.5">
          <div className="flex bg-[#0A0B0E] p-0.5 rounded-lg border border-white/5">
            {[
              { id: 'overlay', label: '오버레이' },
              { id: 'cutout', label: '실시간 컷아웃' },
              { id: 'matte', label: '알파 매트' }
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setViewMode(m.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-all ${
                  viewMode === m.id ? 'bg-[#00E5FF] text-black font-black shadow-sm' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 ml-1 font-mono text-[9px]">
            {[100, 125, 150].map((z) => (
              <button key={z} onClick={() => setZoomLevel(z)} className={`px-1.5 py-0.5 rounded cursor-pointer ${zoomLevel === z ? 'bg-[#00E5FF] text-black font-black' : 'bg-white/5 text-zinc-300'}`}>
                {z}%
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={handleClearAll} className="px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-300 rounded-lg text-xs font-bold cursor-pointer">초기화</button>
          <button onClick={onClose} className="px-4 py-1.5 bg-white/5 hover:bg-white/10 text-zinc-300 rounded-lg text-xs font-bold cursor-pointer border border-white/10">취소</button>
          <button onClick={handleApply} className="px-5 py-1.5 bg-[#00E5FF] hover:bg-[#00cce6] text-black font-black rounded-lg text-xs shadow-md cursor-pointer active:scale-95">마스크 확정</button>
        </div>
      </div>
    </div>
  );
}