// src/pages/GeneralNote.js
// 자유 말씀 & 아트 드로잉 노트 Pro — 30종 수채화·드라이아크릴·갈필·손그림패턴·스탬프 엔진 + 60fps 레이어 캐시
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  BRUSH_CATEGORIES,
  ART_BRUSH_CATALOG,
  ART_BRUSH_MAP,
  CURATED_COLOR_PALETTES,
  resolveAdaptiveColor,
  renderRealTextureStroke,
  renderHighlighterPath,
  renderAnyDrawingStroke,
  renderMovingBlenderStroke,
  getBrushPreviewDataUrl
} from '../components/GeneralNoteBrushEngine';

// 기존 외부 모듈 호환성 100% 유지
export { renderRealTextureStroke, renderHighlighterPath };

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
const IconBrushLib = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
  </svg>
);
const IconSliders = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
  </svg>
);
const IconPhoto = () => (
  <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
  </svg>
);

const WATERCOLOR_PAPER_SVG =
  "data:image/svg+xml,%3Csvg viewBox='0 0 220 220' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='w'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23w)' opacity='0.09'/%3E%3C/svg%3E";

const CANVAS_CLOTH_SVG =
  "data:image/svg+xml,%3Csvg width='16' height='16' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 4h16M0 12h16M4 0v16M12 0v16' stroke='%23948b7e' stroke-opacity='0.14' stroke-width='1'/%3E%3C/svg%3E";

const LOCAL_STROKES_KEY = 'gt_general_note_vector_strokes_v3';
const IDB_NAME = 'gt_general_note_draw_idb_v1';
const IDB_STORE = 'kv';

const safeSetStorage = (key, val) => {
  try {
    if (typeof val === 'string' && val.length > 1600000) return false;
    localStorage.setItem(key, val);
    return true;
  } catch (_) {
    return false;
  }
};

const openNoteIdb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const idbSaveDraft = async (key, val) => {
  try {
    const db = await openNoteIdb();
    await new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch (_) {}
};

const idbLoadDraft = async (key) => {
  try {
    const db = await openNoteIdb();
    const out = await new Promise((res, rej) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => res(req.result ?? null);
      req.onerror = () => rej(req.error);
    });
    db.close();
    return out;
  } catch (_) {
    return null;
  }
};

// 하단 퀵 도크 즐겨찾기 브러시 8종 (나머지 22종은 브러시·패턴 라이브러리에서 즉시 선택!)
const QUICK_DOCK_BRUSHES = [
  { id: 'wcHard', short: '수채' },
  { id: 'wcBloom', short: '물번짐' },
  { id: 'dryAcrylic', short: '평붓' },
  { id: 'inkDry', short: '갈필' },
  { id: 'patLoop', short: '패턴' },
  { id: 'fountain', short: '만년필' },
  { id: 'highlighter', short: '형광펜' },
  { id: 'eraser', short: '지우개' }
];

const QUICK_DOT_COLORS = ['#1E293B', '#1E4E5F', '#2B6CC4', '#E11D48', '#10B981', '#F59E0B'];

const PAPER_OPTIONS = [
  { id: 'watercolor', label: '수채화지' },
  { id: 'canvas', label: '캔버스' },
  { id: 'kraft', label: '크라프트' },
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
    border: isDark ? 'border-white/10' : 'border-stone-300/80',
    card: isDark ? 'bg-[#1C1E26]/96 border-white/15 text-white' : 'bg-white/96 border-stone-200 text-slate-900'
  };

  // 캔버스 Refs (committedCanvasRef 캐시로 60fps 제로 렉 보장!)
  const canvasRef = useRef(null);
  const committedCanvasRef = useRef(null);
  const scratchCanvasRef = useRef(null);
  const stampCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const underlayInputRef = useRef(null);

  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef([]);
  const activeSeedRef = useRef(1001);
  const rafRef = useRef(0);

  const activeNote = (Array.isArray(generalNotes) ? generalNotes : []).find((n) => n.id === currentGenNoteId) || null;
  const [noteTitle, setNoteTitle] = useState(activeNote?.title || '');
  const [toastMsg, setToastMsg] = useState('');
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const [strokes, setStrokes] = useState(() => {
    if (activeNote?.strokes && Array.isArray(activeNote.strokes)) return activeNote.strokes;
    try {
      const saved = localStorage.getItem(LOCAL_STROKES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [redoStack, setRedoStack] = useState([]);

  // 브러시 & 드로잉 옵션 상태
  const [currentTool, setCurrentTool] = useState('wcHard');
  const [brushLibCat, setBrushLibCat] = useState('watercolor');
  const [isRulerMode, setIsRulerMode] = useState(false);
  const [stabilizerOn, setStabilizerOn] = useState(true);
  const [penOnlyMode, setPenOnlyMode] = useState(false);
  const [strokeColor, setStrokeColor] = useState('#2B6CC4');
  const [strokeWidth, setStrokeWidth] = useState(7);
  const [strokeOpacity, setStrokeOpacity] = useState(0.78);
  const [brushRoughness, setBrushRoughness] = useState(0.65);
  const [paperStyle, setPaperStyle] = useState('watercolor');

  // 밑그림 트레이싱 이미지
  const [underlayUrl, setUnderlayUrl] = useState('');
  const [underlayOpacity, setUnderlayOpacity] = useState(0.32);

  // 팝오버 패널 상태 ('none' | 'library' | 'settings')
  const [openPopover, setOpenPopover] = useState('none');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2200);
  }, []);

  const triggerHaptic = useCallback((pattern = 10) => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) {}
    }
  }, []);

  // IndexedDB 대용량 드로잉 복원 (localStorage 초과 시에도 복원)
  useEffect(() => {
    if (activeNote?.strokes?.length) return;
    if (strokes.length > 0) return;
    let alive = true;
    idbLoadDraft(LOCAL_STROKES_KEY).then((saved) => {
      if (alive && Array.isArray(saved) && saved.length > 0) {
        setStrokes(saved);
      }
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const found = (Array.isArray(generalNotes) ? generalNotes : []).find((n) => n.id === currentGenNoteId) || null;
    setNoteTitle(found?.title || '');
    if (found?.strokes && Array.isArray(found.strokes)) {
      setStrokes(found.strokes);
      setRedoStack([]);
    }
  }, [currentGenNoteId, generalNotes]);

  const selectBrushTool = useCallback((brushId, closeLib = false) => {
    const meta = ART_BRUSH_MAP[brushId];
    setCurrentTool(brushId);
    if (meta) {
      setBrushLibCat(meta.cat);
      if (brushId !== 'eraser') {
        setStrokeWidth(meta.defaultSize || 6);
        setStrokeOpacity(meta.defaultOpacity ?? 0.88);
      }
    }
    triggerHaptic(10);
    if (closeLib) setOpenPopover('none');
  }, [triggerHaptic]);

  // 1) 확정된 스트로크 레이어를 오프스크린 캐시에 렌더링 (strokes / isDark / resize 때만 실행 -> 초고속!)
  const rebuildCommittedCache = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;
    const dpr = window.devicePixelRatio || 1;

    if (!committedCanvasRef.current) committedCanvasRef.current = document.createElement('canvas');
    if (committedCanvasRef.current.width !== canvas.width || committedCanvasRef.current.height !== canvas.height) {
      committedCanvasRef.current.width = canvas.width;
      committedCanvasRef.current.height = canvas.height;
    }
    if (!scratchCanvasRef.current) scratchCanvasRef.current = document.createElement('canvas');
    if (scratchCanvasRef.current.width !== canvas.width || scratchCanvasRef.current.height !== canvas.height) {
      scratchCanvasRef.current.width = canvas.width;
      scratchCanvasRef.current.height = canvas.height;
    }
    if (!stampCanvasRef.current) stampCanvasRef.current = document.createElement('canvas');

    const cCtx = committedCanvasRef.current.getContext('2d');
    cCtx.setTransform(1, 0, 0, 1, 0, 0);
    cCtx.clearRect(0, 0, committedCanvasRef.current.width, committedCanvasRef.current.height);

    strokes.forEach((s) => {
      renderAnyDrawingStroke(
        cCtx,
        committedCanvasRef.current,
        s,
        isDark,
        dpr,
        scratchCanvasRef.current,
        stampCanvasRef.current
      );
    });
  }, [strokes, isDark]);

  // 2) 화면 합성 (캐시 1회 블릿 + 현재 그리는 1획만 렌더링 -> 60fps!)
  const compositeLiveFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (committedCanvasRef.current && committedCanvasRef.current.width === canvas.width) {
      ctx.drawImage(committedCanvasRef.current, 0, 0);
    }

    const pts = currentPointsRef.current;
    if (pts.length > 0) {
      const livePts = isRulerMode && pts.length >= 2 ? [pts[0], pts[pts.length - 1]] : pts;
      const liveStroke = {
        tool: currentTool,
        color: strokeColor,
        size: strokeWidth,
        opacity: strokeOpacity,
        roughness: brushRoughness,
        seed: activeSeedRef.current,
        isRulerLine: isRulerMode && !currentTool.startsWith('stamp'),
        points: livePts
      };

      if (currentTool === 'blender') {
        renderMovingBlenderStroke(ctx, canvas, liveStroke, dpr, stampCanvasRef.current);
      } else {
        renderAnyDrawingStroke(ctx, canvas, liveStroke, isDark, dpr, scratchCanvasRef.current, stampCanvasRef.current);
      }
    }
  }, [currentTool, strokeColor, strokeWidth, strokeOpacity, brushRoughness, isRulerMode, isDark]);

  const scheduleLiveComposite = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      compositeLiveFrame();
    });
  }, [compositeLiveFrame]);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    rebuildCommittedCache();
    compositeLiveFrame();
  }, [rebuildCommittedCache, compositeLiveFrame]);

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
    const raw = JSON.stringify(strokes);
    safeSetStorage(LOCAL_STROKES_KEY, raw);
    idbSaveDraft(LOCAL_STROKES_KEY, strokes);
    rebuildCommittedCache();
    compositeLiveFrame();
  }, [strokes, rebuildCommittedCache, compositeLiveFrame]);

  // 단축키 지원 (Ctrl+Z/Y, [ / ] 굵기, E 지우개)
  const handleUndo = useCallback(() => {
    if (strokes.length === 0) return;
    triggerHaptic(12);
    setRedoStack((prev) => [...prev, strokes[strokes.length - 1]]);
    setStrokes((prev) => prev.slice(0, -1));
  }, [strokes, triggerHaptic]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    triggerHaptic(12);
    setStrokes((prev) => [...prev, redoStack[redoStack.length - 1]]);
    setRedoStack((prev) => prev.slice(0, -1));
  }, [redoStack, triggerHaptic]);

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo(); else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '[') {
        setStrokeWidth((w) => Math.max(1, Number((w - 1).toFixed(1))));
      } else if (e.key === ']') {
        setStrokeWidth((w) => Math.min(26, Number((w + 1).toFixed(1))));
      } else if (k === 'e') {
        setCurrentTool('eraser');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  // 포인터 입력 (필압 + 손떨림 스무딩 + 펜 전용 모드)
  const getCoordinates = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0, p: 0.5 };
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? Math.max(0.15, Math.min(1, e.pressure)) : 0.6;
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: pressure
    };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (penOnlyMode && e.pointerType === 'touch') return;
    setOpenPopover('none');
    setShowMoreMenu(false);
    isDrawingRef.current = true;
    activeSeedRef.current = Math.floor(Math.random() * 90000) + 1000;
    currentPointsRef.current = [getCoordinates(e)];
    e.target.setPointerCapture?.(e.pointerId);
    scheduleLiveComposite();
  };

  const onPointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const raw = getCoordinates(e);
    const pts = currentPointsRef.current;
    const last = pts[pts.length - 1];

    if (currentTool.startsWith('stamp')) {
      if (pts.length === 1) pts.push(raw);
      else pts[1] = raw;
      scheduleLiveComposite();
      return;
    }

    const minDist = currentTool.startsWith('pat') ? 2.8 : 2.0;
    if (!last || Math.hypot(raw.x - last.x, raw.y - last.y) >= minDist) {
      if (stabilizerOn && last) {
        const smoothPt = {
          x: last.x * 0.34 + raw.x * 0.66,
          y: last.y * 0.34 + raw.y * 0.66,
          p: last.p * 0.35 + raw.p * 0.65
        };
        pts.push(smoothPt);
      } else {
        pts.push(raw);
      }
      scheduleLiveComposite();
    }
  };

  const onPointerUp = (e) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    e.target.releasePointerCapture?.(e.pointerId);
    if (currentPointsRef.current.length > 0) {
      const pts = currentPointsRef.current;
      const finalPoints =
        (isRulerMode && !currentTool.startsWith('stamp') && pts.length >= 2)
          ? [pts[0], pts[pts.length - 1]]
          : [...pts];
      setStrokes((prev) => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          seed: activeSeedRef.current,
          tool: currentTool,
          color: strokeColor,
          size: strokeWidth,
          opacity: strokeOpacity,
          roughness: brushRoughness,
          isRulerLine: isRulerMode && !currentTool.startsWith('stamp'),
          points: finalPoints
        }
      ]);
      setRedoStack([]);
    }
    currentPointsRef.current = [];
  };

  const handleSaveToNoteList = () => {
    if (!setGeneralNotes) return;
    const nowStr = new Date().toLocaleDateString('ko-KR');
    const titleToSave = noteTitle.trim() || `${date || nowStr} 자유 말씀 노트`;
    const previewImg = canvasRef.current ? canvasRef.current.toDataURL('image/png') : '';

    if (activeNote) {
      const next = generalNotes.map((n) =>
        n.id === activeNote.id
          ? { ...n, title: titleToSave, content: `[아트 드로잉 ${strokes.length}획]`, strokes, previewImg, updatedAt: nowStr }
          : n
      );
      setGeneralNotes(next);
      safeSetStorage('general_notes', JSON.stringify(next));
    } else {
      const newId = Date.now();
      const newNote = { id: newId, title: titleToSave, content: `[아트 드로잉 ${strokes.length}획]`, strokes, previewImg, updatedAt: nowStr };
      const next = [newNote, ...(Array.isArray(generalNotes) ? generalNotes : [])];
      setGeneralNotes(next);
      if (setCurrentGenNoteId) setCurrentGenNoteId(newId);
      safeSetStorage('general_notes', JSON.stringify(next));
    }
    triggerHaptic(18);
    setShowMoreMenu(false);
    showToast('자유 드로잉 노트가 저장되었습니다.');
  };

  const handleCreateNewNote = () => {
    if (setCurrentGenNoteId) setCurrentGenNoteId(null);
    setNoteTitle('');
    setStrokes([]);
    setRedoStack([]);
    setUnderlayUrl('');
    setShowMoreMenu(false);
    try { localStorage.removeItem(LOCAL_STROKES_KEY); } catch (_) {}
    idbSaveDraft(LOCAL_STROKES_KEY, []);
    showToast('새 노트를 열었습니다.');
  };

  const handleClearAll = () => {
    setShowMoreMenu(false);
    if (strokes.length === 0) return;
    if (!window.confirm('그린 모든 내용을 지우시겠습니까?')) return;
    triggerHaptic(25);
    setStrokes([]);
    setRedoStack([]);
    try { localStorage.removeItem(LOCAL_STROKES_KEY); } catch (_) {}
    idbSaveDraft(LOCAL_STROKES_KEY, []);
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
    ctx.fillStyle = paperStyle === 'kraft' ? (isDark ? '#2A2118' : '#E7D5BA') : (isDark ? '#14161B' : '#FAF8F2');
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = `${noteTitle.trim() || '자유드로잉'}_${new Date().toISOString().slice(0, 10)}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    showToast('고화질 PNG 이미지로 저장되었습니다.');
  };

  const handleUploadUnderlay = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      setUnderlayUrl(String(reader.result || ''));
      setShowMoreMenu(false);
      showToast('트레이싱 밑그림이 깔렸습니다. (PNG 저장 시엔 그림만 저장됩니다)');
    };
    reader.readAsDataURL(f);
    e.target.value = '';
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
    if (paperStyle === 'canvas') {
      return {
        backgroundColor: isDark ? '#181A20' : '#F6F3EB',
        backgroundImage: `url("${CANVAS_CLOTH_SVG}")`,
        backgroundSize: '16px 16px'
      };
    }
    if (paperStyle === 'kraft') {
      return {
        backgroundColor: isDark ? '#272019' : '#E8D8BE',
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

  const activeBrushMeta = ART_BRUSH_MAP[currentTool] || ART_BRUSH_CATALOG[0];
  const filteredLibraryBrushes = useMemo(
    () => ART_BRUSH_CATALOG.filter((b) => b.cat === brushLibCat),
    [brushLibCat]
  );

  return (
    <div className={`flex-1 flex flex-col h-full pointer-events-auto font-sans relative ${ui.bgApp} overflow-hidden select-none touch-none`}>
      <input ref={underlayInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadUnderlay} />

      {toastMsg && (
        <div className="fixed bottom-[104px] left-1/2 -translate-x-1/2 z-[200] px-4 py-1.5 rounded-full bg-slate-900/95 text-white text-[12px] font-bold shadow-lg whitespace-nowrap pointer-events-none">
          {toastMsg}
        </div>
      )}

      {/* 1. 상단 반응형 헤더 */}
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
            placeholder="자유 말씀 · 아트 드로잉 노트..."
            className={`flex-1 min-w-0 max-w-[240px] h-8 px-2.5 rounded-lg text-[13px] font-bold bg-black/5 dark:bg-white/10 outline-none select-text ${ui.textMain}`}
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
          <div className="hidden xl:flex items-center bg-black/5 dark:bg-white/5 p-0.5 rounded-xl border border-black/5 dark:border-white/10 text-[11px] font-bold">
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
            onClick={() => underlayInputRef.current?.click()}
            className={`hidden sm:flex w-8 h-8 rounded-lg border ${ui.border} ${underlayUrl ? 'bg-blue-600 text-white border-blue-600' : ui.textSub} items-center justify-center cursor-pointer shrink-0`}
            title="트레이싱 밑그림 사진 올리기"
          >
            <IconPhoto />
          </button>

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
            title="PNG 이미지 저장"
          >
            <IconDownload />
          </button>

          <button
            type="button"
            onClick={() => setShowMoreMenu((v) => !v)}
            className={`xl:hidden w-8 h-8 rounded-lg border ${ui.border} ${ui.textMain} flex items-center justify-center cursor-pointer shrink-0`}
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
          <div className={`absolute right-2.5 top-12 z-50 w-60 rounded-2xl border shadow-2xl p-2.5 space-y-2.5 ${ui.card}`}>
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
              <button type="button" onClick={() => underlayInputRef.current?.click()} className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                트레이싱 밑그림 사진 깔기
              </button>
              {underlayUrl && (
                <button type="button" onClick={() => { setUnderlayUrl(''); setShowMoreMenu(false); }} className="w-full px-2.5 py-1.5 rounded-lg text-left text-amber-600 hover:bg-amber-500/10 cursor-pointer">
                  밑그림 사진 제거
                </button>
              )}
              <button type="button" onClick={() => { setShowMoreMenu(false); openModal && openModal('generalNoteHistory'); }} className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer flex justify-between">
                <span>저장된 노트 목록</span><span className="text-blue-500">{(generalNotes || []).length}</span>
              </button>
              <button type="button" onClick={handleCreateNewNote} className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                + 새 노트 열기
              </button>
              <button type="button" onClick={handleExportImage} className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                PNG 이미지로 저장
              </button>
              <button type="button" onClick={handleClearAll} className="w-full px-2.5 py-2 rounded-lg text-left text-rose-500 hover:bg-rose-500/10 cursor-pointer">
                전체 지우기
              </button>
            </div>
          </div>
        )}
      </header>

      {/* 2. 메인 아트 드로잉 캔버스 */}
      <div className="flex-1 relative w-full h-full p-2 sm:p-4 pb-[90px] overflow-hidden flex flex-col">
        <div
          ref={containerRef}
          style={getPaperBackgroundStyle()}
          className={`flex-1 relative w-full h-full rounded-[20px] sm:rounded-[24px] shadow-inner border ${ui.border} overflow-hidden touch-none cursor-crosshair`}
        >
          {/* 트레이싱 밑그림 레이어 */}
          {underlayUrl && (
            <>
              <img
                src={underlayUrl}
                alt="밑그림"
                style={{ opacity: underlayOpacity }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-[2]"
              />
              <div className="absolute top-2.5 right-2.5 z-20 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[10.5px] font-bold flex items-center gap-2 backdrop-blur-md">
                <span>밑그림</span>
                <input
                  type="range"
                  min={10}
                  max={80}
                  value={Math.round(underlayOpacity * 100)}
                  onChange={(e) => setUnderlayOpacity(Number(e.target.value) / 100)}
                  className="w-16 accent-sky-400 h-1 cursor-pointer"
                />
                <button type="button" onClick={() => setUnderlayUrl('')} className="text-rose-300 hover:text-white cursor-pointer">✕</button>
              </div>
            </>
          )}

          {/* 활성 모드 상태 뱃지 */}
          <div className="absolute top-2.5 left-3 z-20 flex items-center gap-1.5 pointer-events-none">
            <span className="px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[10.5px] font-extrabold backdrop-blur-md shadow">
              {activeBrushMeta.label} · {strokeWidth.toFixed(1)}px
            </span>
            {isRulerMode && (
              <span className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10.5px] font-black shadow">직선자 ON</span>
            )}
            {activeBrushMeta.isStamp && (
              <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-[10.5px] font-black shadow">톡 찍기 또는 드래그로 크기조절</span>
            )}
          </div>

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

      {/* 3. 하단 프로크리에이트급 플로팅 브러시·패턴 도크 */}
      <div className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[130] w-[96vw] max-w-[640px] pointer-events-auto select-none flex flex-col items-center">
        {/* A. 브러시 · 패턴 · 스탬프 라이브러리 팝업 (실제 캔버스 스트로크 썸네일!) */}
        {openPopover === 'library' && (
          <div className={`mb-2 w-full max-w-[560px] rounded-3xl border shadow-2xl backdrop-blur-2xl overflow-hidden ${ui.card}`}>
            <div className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${ui.border}`}>
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar">
                {BRUSH_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setBrushLibCat(cat.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black whitespace-nowrap cursor-pointer transition-colors ${
                      brushLibCat === cat.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-black/5 dark:bg-white/10 text-zinc-500 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setOpenPopover('none')}
                className="w-7 h-7 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-xs font-bold cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[44vh] overflow-y-auto">
              {filteredLibraryBrushes.map((br) => {
                const isSel = currentTool === br.id;
                const previewUrl = getBrushPreviewDataUrl(
                  br.id,
                  br.id === 'eraser' ? '#F472B6' : resolveAdaptiveColor(strokeColor, isDark),
                  isDark
                );
                return (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => selectBrushTool(br.id, true)}
                    className={`p-2 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                      isSel
                        ? 'border-blue-500 ring-2 ring-blue-500/40 bg-blue-500/10'
                        : `${ui.border} bg-black/[0.02] dark:bg-white/[0.04] hover:border-blue-400/60`
                    }`}
                  >
                    <div className={`w-full h-9 rounded-xl flex items-center justify-center overflow-hidden ${isDark ? 'bg-[#12141A]' : 'bg-[#FAF8F2]'}`}>
                      {previewUrl && <img src={previewUrl} alt={br.label} className="w-full h-full object-contain" />}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11.5px] font-black truncate">{br.label}</span>
                      {br.isStamp && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[8.5px] font-black shrink-0">STAMP</span>
                      )}
                    </div>
                    <span className={`text-[9.5px] leading-tight line-clamp-1 ${ui.textSub}`}>{br.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* B. 굵기 · 농도 · 거칠기 · 큐레이션 수채 팔레트 설정 팝업 */}
        {openPopover === 'settings' && (
          <div className={`mb-2 w-full max-w-[400px] p-3.5 rounded-3xl border shadow-2xl backdrop-blur-2xl space-y-3 ${ui.card}`}>
            <div className="flex items-center justify-between text-[12px] font-black">
              <span>{activeBrushMeta.label} 상세 조절 &amp; 팔레트</span>
              <button type="button" onClick={() => setOpenPopover('none')} className="opacity-60 hover:opacity-100 cursor-pointer">✕</button>
            </div>

            <div className="space-y-2 text-[11px] font-bold">
              <label className="flex items-center gap-2">
                <span className="w-12">굵기</span>
                <input type="range" min="1" max="26" step="0.5" value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} className="flex-1 accent-blue-600 cursor-pointer h-1.5" />
                <span className="w-10 text-right font-mono">{strokeWidth.toFixed(1)}</span>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-12">농도</span>
                <input type="range" min="15" max="100" step="2" value={Math.round(strokeOpacity * 100)} onChange={(e) => setStrokeOpacity(Number(e.target.value) / 100)} className="flex-1 accent-emerald-600 cursor-pointer h-1.5" />
                <span className="w-10 text-right font-mono">{Math.round(strokeOpacity * 100)}%</span>
              </label>
              <label className="flex items-center gap-2">
                <span className="w-12">거칠기</span>
                <input type="range" min="10" max="100" step="5" value={Math.round(brushRoughness * 100)} onChange={(e) => setBrushRoughness(Number(e.target.value) / 100)} className="flex-1 accent-amber-500 cursor-pointer h-1.5" />
                <span className="w-10 text-right font-mono">{Math.round(brushRoughness * 100)}%</span>
              </label>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] font-extrabold">
              <button
                type="button"
                onClick={() => setStabilizerOn((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border cursor-pointer ${stabilizerOn ? 'bg-blue-600 text-white border-blue-600' : `${ui.border} opacity-70`}`}
              >
                손떨림 보정 {stabilizerOn ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setIsRulerMode((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border cursor-pointer ${isRulerMode ? 'bg-amber-400 text-slate-950 border-amber-400' : `${ui.border} opacity-70`}`}
              >
                직선자 {isRulerMode ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setPenOnlyMode((v) => !v)}
                className={`px-2.5 py-1 rounded-xl border cursor-pointer ${penOnlyMode ? 'bg-emerald-600 text-white border-emerald-600' : `${ui.border} opacity-70`}`}
              >
                애플펜슬 전용 {penOnlyMode ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* 수채화 · 감성 · 파스텔 큐레이션 팔레트 */}
            <div className={`pt-2 border-t space-y-2 ${ui.border}`}>
              {CURATED_COLOR_PALETTES.map((pal) => (
                <div key={pal.name} className="space-y-1">
                  <span className={`text-[10px] font-bold block ${ui.textSub}`}>{pal.name}</span>
                  <div className="flex items-center gap-1.5">
                    {pal.colors.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => {
                          setStrokeColor(hex);
                          if (currentTool === 'eraser' || currentTool === 'blender') setCurrentTool('wcHard');
                        }}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          strokeColor.toUpperCase() === hex.toUpperCase() ? 'scale-115 ring-2 ring-offset-1 ring-blue-500' : 'hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* C. 컴팩트 하단 플로팅 메인 도크 */}
        <div
          className={`w-full h-[64px] px-2.5 sm:px-3 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.16)] border backdrop-blur-2xl flex items-center justify-between gap-1.5 overflow-hidden ${
            isDark ? 'bg-[#1D1F27]/95 border-white/15' : 'bg-[#FAF9F5]/95 border-stone-300/80'
          }`}
        >
          {/* 실행취소 / 다시실행 */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={strokes.length === 0}
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-25 ${
                isDark ? 'bg-white/10 text-white' : 'bg-stone-200/80 text-stone-700'
              }`}
              title="실행 취소 (Ctrl+Z)"
            >
              <IconUndo />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-25 ${
                isDark ? 'bg-white/10 text-white' : 'bg-stone-200/80 text-stone-700'
              }`}
              title="다시 실행 (Ctrl+Y)"
            >
              <IconRedo />
            </button>
          </div>

          {/* 30종 브러시 · 패턴 라이브러리 버튼 */}
          <button
            type="button"
            onClick={() => setOpenPopover((v) => (v === 'library' ? 'none' : 'library'))}
            className={`h-9 px-2.5 sm:px-3 rounded-full text-[11.5px] font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-all ${
              openPopover === 'library'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
            }`}
          >
            <IconBrushLib />
            <span className="whitespace-nowrap">브러시·패턴 (30)</span>
          </button>

          {/* 즐겨찾기 퀵 브러시 칩 */}
          <div className="flex items-center gap-1 flex-1 min-w-0 overflow-x-auto hide-scrollbar py-1">
            {QUICK_DOCK_BRUSHES.map((qb) => {
              const isSel = currentTool === qb.id;
              return (
                <button
                  key={qb.id}
                  type="button"
                  onClick={() => selectBrushTool(qb.id, true)}
                  className={`h-8 px-2.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    isSel
                      ? 'bg-blue-600 text-white shadow-sm'
                      : isDark
                      ? 'bg-white/10 text-zinc-200 hover:bg-white/20'
                      : 'bg-stone-200/75 text-stone-700 hover:bg-stone-300/80'
                  }`}
                >
                  {qb.short}
                </button>
              );
            })}
          </div>

          {/* 세부 설정 + 퀵 컬러 피커 */}
          <div className="flex items-center gap-1.5 pl-1.5 border-l border-stone-300/70 dark:border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setOpenPopover((v) => (v === 'settings' ? 'none' : 'settings'))}
              title="굵기 · 농도 · 거칠기 · 수채 팔레트"
              className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                openPopover === 'settings'
                  ? 'bg-emerald-600 text-white'
                  : isDark
                  ? 'bg-white/10 text-white'
                  : 'bg-stone-200/80 text-stone-700'
              }`}
            >
              <IconSliders />
            </button>

            <div className="hidden sm:flex items-center gap-1">
              {QUICK_DOT_COLORS.slice(0, 4).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setStrokeColor(hex);
                    if (currentTool === 'eraser' || currentTool === 'blender') setCurrentTool('wcHard');
                  }}
                  style={{ backgroundColor: hex }}
                  className={`w-5 h-5 rounded-full cursor-pointer transition-all ${
                    strokeColor.toUpperCase() === hex.toUpperCase() ? 'scale-115 ring-2 ring-offset-1 ring-blue-500' : 'opacity-90'
                  }`}
                />
              ))}
            </div>

            <label
              title="자유 색상 선택"
              className="w-7 h-7 rounded-full cursor-pointer relative overflow-hidden ring-2 ring-white/80 dark:ring-white/20 shadow"
              style={{ background: `radial-gradient(circle, ${strokeColor} 45%, transparent 48%), conic-gradient(#ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)` }}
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
