// src/components/WorshipProStudio.js
// 해성교회 예배 자막·송출 Pro Studio Ultra v2.0 (ProPresenter 22 + Figma + Canva + Broadcast Studio 융합)
// - 3-페이즈 키네틱 타이포그래피 (글자 하나씩 타이핑·순차 페이드·나왔다 들어가기·단어 리듬·블러 리빌·퇴장 모션 + 실시간 재생 테스트)
// - 14종 프로 도형 + 20종 벡터 + 4종 방송 스마트 위젯(로어서드/흐르는 티커/카운트다운·시계/이중언어 성경) + 21종 에이전시 템플릿
// - 4탭 정밀 인스펙터(STYLE · MOTION · ARRANGE · BG·FX) + 8방향 리사이즈 + 안전영역(Safe Area 90%) + Undo/Redo + 스타일 복사/붙여넣기
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  Monitor,
  Moon,
  Play,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  RotateCw,
  Shapes,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Tv,
  Type,
  Unlock,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import { FONT_OPTIONS_V5 } from './WorshipSlideDesigner';
import {
  AMBIENT_FX_PRESETS,
  ANIM_EASING_PRESETS,
  AUTO_DECK_THEMES,
  LOWER_THIRD_STYLES,
  MOTION_COMBO_PRESETS,
  PRO_BG_PRESETS,
  PRO_SHAPES,
  PRO_TEMPLATES,
  PRO_VECTORS,
  READABILITY_PRESETS,
  SLIDE_TRANSITION_PRESETS,
  TEXT_ANIM_IN_PRESETS,
  TEXT_ANIM_LOOP_PRESETS,
  TEXT_ANIM_OUT_PRESETS,
  TEXT_GRADIENT_PRESETS,
  TEXT_STYLE_PRESETS,
  ProSlideRenderer,
  composeAutoProDeck
} from './WorshipProCanvasData';

const PRO_THEME_KEY = 'haesung_pro_studio_theme_v1';
const CHORD_NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

function transposeChordChart(text, delta) {
  if (!text || !delta) return text;
  return String(text).replace(/\b([A-G])([#b]?)(m|maj7|m7|7|sus4|add9|dim|aug)?(\/[A-G][#b]?)?\b/g, (full, root, acc, qual = '', bass = '') => {
    const normalize = (n) => ({ Db: 'C#', 'D#': 'Eb', Gb: 'F#', 'G#': 'Ab', 'A#': 'Bb' }[n] || n);
    const shift = (note) => {
      const idx = CHORD_NOTES.indexOf(normalize(note));
      if (idx < 0) return note;
      return CHORD_NOTES[(idx + delta + 120) % 12];
    };
    const nextRoot = shift(`${root}${acc || ''}`);
    const nextBass = bass ? `/${shift(bass.slice(1))}` : '';
    return `${nextRoot}${qual}${nextBass}`;
  });
}

function mkLayerId() {
  return `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

// 기본 텍스트 슬라이드를 Pro Canvas 레이어로 매끄럽게 업그레이드
function ensureSlideProCanvas(slide, baseStyle) {
  if (slide?.proCanvas && Array.isArray(slide.proCanvas.layers)) {
    return slide.proCanvas;
  }
  const isLight = Boolean(baseStyle?.isLight);
  const stops = Array.isArray(baseStyle?.bgGradStops) && baseStyle.bgGradStops.length >= 2
    ? baseStyle.bgGradStops
    : ['#0B0F17', '#182234'];
  const bgGradient = `linear-gradient(${baseStyle?.bgGradAngle ?? 140}deg, ${stops.join(', ')})`;

  const layers = [];
  if (slide?.header) {
    layers.push({
      id: mkLayerId(),
      type: 'eyebrow',
      name: '소제목',
      text: String(slide.header),
      x: 10,
      y: 22,
      w: 80,
      h: 6,
      fontSize: 22,
      fontId: baseStyle?.fontId || 'pretendard',
      fontWeight: 800,
      letterSpacing: 0.14,
      color: baseStyle?.accentColor || (isLight ? '#D97706' : '#38BDF8'),
      align: 'center',
      opacity: 1,
      rotate: 0,
      shadow: false,
      locked: false,
      hidden: false
    });
  }
  layers.push({
    id: mkLayerId(),
    type: 'headline',
    name: '메인 문구',
    text: String(slide?.text || slide?.header || '새 슬라이드 내용을 입력하세요'),
    x: 9,
    y: 32,
    w: 82,
    h: 34,
    fontSize: Math.max(44, Math.min(82, Number(baseStyle?.fontSize) || 64)),
    fontId: baseStyle?.fontId || 'pretendard',
    fontWeight: 800,
    letterSpacing: -0.025,
    lineHeight: 1.28,
    color: isLight ? (baseStyle?.textColor || '#1C1917') : '#FFFFFF',
    align: baseStyle?.textAlign || 'center',
    opacity: 1,
    rotate: 0,
    shadow: !isLight,
    locked: false,
    hidden: false
  });
  if (slide?.sub) {
    layers.push({
      id: mkLayerId(),
      type: 'body',
      name: '하단 부제',
      text: String(slide.sub),
      x: 14,
      y: 72,
      w: 72,
      h: 8,
      fontSize: 24,
      fontId: baseStyle?.fontId || 'pretendard',
      fontWeight: 600,
      lineHeight: 1.4,
      color: isLight ? 'rgba(28,25,23,0.72)' : 'rgba(255,255,255,0.75)',
      align: 'center',
      opacity: 1,
      rotate: 0,
      shadow: false,
      locked: false,
      hidden: false
    });
  }

  return {
    bgType: baseStyle?.bgType === 'image' && baseStyle?.bgImage ? 'image' : baseStyle?.bgType === 'solid' ? 'solid' : 'gradient',
    bgColor: baseStyle?.bgSolid || '#0B0F17',
    bgGradient,
    bgImage: baseStyle?.bgImage || '',
    readability: baseStyle?.bgType === 'image' && baseStyle?.bgImage ? 'left_scrim' : 'none',
    readabilityStrength: 65,
    ambientFx: 'none',
    ambientStrength: 65,
    slideTransition: 'fade',
    layers
  };
}

// 1920x1080 정밀 스케일 캔버스 컨테이너
function ProScaledStageBox({ children, stageOuterRef }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(0.45);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      setScale(Math.min(r.width / 1920, r.height / 1080));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    <div ref={wrapRef} className="w-full h-full flex items-center justify-center overflow-hidden">
      <div
        ref={stageOuterRef}
        style={{
          width: '1920px',
          height: '1080px',
          transform: `scale(${scale})`,
          transformOrigin: 'center center'
        }}
        className="shrink-0 relative overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
      >
        {children}
      </div>
    </div>
  );
}

// =====================================================================
// 메인 컴포넌트: WorshipProStudio (Ultra v2.0)
// =====================================================================
export default function WorshipProStudio({
  cues,
  activeCue,
  liveState,
  baseStyle,
  wordmarkSrc,
  centerLedMode = 'ambient',
  onChangeCenterLedMode,
  onSelectCue,
  onGoLiveSlide,
  onUpdateSlideProData,
  onAddProSlideToCue,
  onInsertProDeckAsCue,
  onDeleteSlide,
  onDuplicateSlide,
  onStepSlide,
  onToggleMode,
  onClearAll,
  onApplyMacro,
  onOpenWindow,
  onExitProStudio,
  notify,
  appDarkMode = true
}) {
  // 1. 시스템(iPhone 다크모드 자동 추종) / 다크 / 라이트 테마 엔진
  const [themePref, setThemePref] = useState(() => {
    try { return localStorage.getItem(PRO_THEME_KEY) || 'system'; } catch (_) { return 'system'; }
  });
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : Boolean(appDarkMode)
  );

  useEffect(() => {
    try { localStorage.setItem(PRO_THEME_KEY, themePref); } catch (_) {}
  }, [themePref]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const isDark = themePref === 'dark' ? true : themePref === 'light' ? false : systemDark;

  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    const onR = () => setVw(window.innerWidth);
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);
  const isDesktop = vw >= 1080;

  const slides = activeCue?.slides || [];
  const [activeSlideIdx, setActiveSlideIdx] = useState(() => {
    if (activeCue && liveState?.cueId === activeCue.id) {
      return Math.min(liveState.slideIdx || 0, Math.max(0, slides.length - 1));
    }
    return 0;
  });

  useEffect(() => {
    if (!activeCue) return;
    if (liveState?.cueId === activeCue.id) {
      setActiveSlideIdx(Math.min(liveState.slideIdx || 0, Math.max(0, (activeCue.slides?.length || 1) - 1)));
    } else if (activeSlideIdx >= (activeCue.slides?.length || 1)) {
      setActiveSlideIdx(0);
    }
  }, [activeCue?.id, activeCue?.slides?.length]);

  const currentSlide = slides[activeSlideIdx] || slides[0] || null;

  // 편집 중인 ProCanvas 상태 + Undo/Redo 양방향 히스토리 (30단계)
  const [proCanvas, setProCanvas] = useState(() => ensureSlideProCanvas(currentSlide, baseStyle));
  const [notesText, setNotesText] = useState(() => currentSlide?.notes || '');
  const [chordsText, setChordsText] = useState(() => currentSlide?.chords || 'Key G\nG  D/F#  Em7  C2\nG  D     C2   G');
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [selectedLayerId, setSelectedLayerId] = useState('');
  const [editingLayerId, setEditingLayerId] = useState('');
  const [snapGuides, setSnapGuides] = useState({ v: null, h: null });
  const [copiedStyle, setCopiedStyle] = useState(null);

  // 모션 재생 테스트 & 안전영역 가이드 상태
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [animPhase, setAnimPhase] = useState('in'); // 'in' | 'out'
  const [showSafeArea, setShowSafeArea] = useState(false);

  // 스튜디오 UI 상태
  const [editAsTextMode, setEditAsTextMode] = useState(false);
  const [rightTab, setRightTab] = useState('inspector'); // 'outputs' | 'inspector'
  const [inspectorSubTab, setInspectorSubTab] = useState('style'); // 'style' | 'motion' | 'arrange' | 'bg'
  const [mobileTab, setMobileTab] = useState('canvas');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [drawerOverlay, setDrawerOverlay] = useState(''); // '' | 'templates' | 'autocopy'
  const [templateCat, setTemplateCat] = useState('전체');
  const [bottomDockOpen, setBottomDockOpen] = useState(true);
  const [autoLiveSync, setAutoLiveSync] = useState(true);

  // 스마트 카피 자동 조판 폼 상태
  const [autoMode, setAutoMode] = useState('event');
  const [autoTheme, setAutoTheme] = useState('editorial_dark');
  const [autoEyebrow, setAutoEyebrow] = useState('HAESUNG SPECIAL EVENT');
  const [autoHeadline, setAutoHeadline] = useState('마음을 나누는 성탄 축제\n온가족 초청 예배');
  const [autoSubcopy, setAutoSubcopy] = useState('2026년 12월 25일 (금) 오전 11:00 · 해성교회 본당');
  const [autoCta, setAutoCta] = useState('모바일 초청장으로 가족·이웃 초대하기');
  const [autoQrUrl, setAutoQrUrl] = useState('');
  const [autoPointsRaw, setAutoPointsRaw] = useState('');

  const stageRef = useRef(null);
  const bgFileRef = useRef(null);
  const layerImgFileRef = useRef(null);
  const dragRef = useRef(null);

  // 슬라이드 전환 시 ProCanvas 동기화
  const slideKey = `${activeCue?.id || ''}_${currentSlide?.id || ''}`;
  useEffect(() => {
    const nextCanvas = ensureSlideProCanvas(currentSlide, baseStyle);
    setProCanvas(nextCanvas);
    setNotesText(currentSlide?.notes || '');
    setChordsText(currentSlide?.chords || 'Key G\nG  D/F#  Em7  C2\nG  D     C2   G');
    setSelectedLayerId(nextCanvas.layers?.[0]?.id || '');
    setEditingLayerId('');
    setUndoStack([]);
    setRedoStack([]);
    setAnimPhase('in');
    setAnimReplayKey((k) => k + 1);
  }, [slideKey]);

  const triggerMotionPreview = useCallback((phase = 'in') => {
    setAnimPhase(phase);
    setAnimReplayKey((k) => k + 1);
  }, []);

  // 변경 사항을 상위 큐시트 + 라이브 송출에 반영
  const pushCanvasCommit = useCallback(
    (nextCanvas, opts = {}) => {
      if (!activeCue || !currentSlide) return;
      if (opts.recordUndo !== false) {
        setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
        setRedoStack([]);
      }
      setProCanvas(nextCanvas);

      const primaryHeadline = nextCanvas.layers?.find((l) => l.type === 'headline' && !l.hidden)?.text || currentSlide.text || '';
      const primaryEyebrow = nextCanvas.layers?.find((l) => l.type === 'eyebrow' && !l.hidden)?.text || currentSlide.header || '';
      const primaryBody = nextCanvas.layers?.find((l) => l.type === 'body' && !l.hidden)?.text || '';
      const obsCaption = [primaryHeadline, primaryBody].filter(Boolean).join('\n').slice(0, 140);

      onUpdateSlideProData?.(
        activeCue.id,
        activeSlideIdx,
        {
          header: primaryEyebrow,
          text: primaryHeadline,
          captionText: obsCaption,
          notes: opts.notes !== undefined ? opts.notes : notesText,
          chords: opts.chords !== undefined ? opts.chords : chordsText,
          hideDefaultText: true,
          proCanvas: nextCanvas
        },
        autoLiveSync
      );
    },
    [activeCue, activeSlideIdx, currentSlide, proCanvas, notesText, chordsText, autoLiveSync, onUpdateSlideProData]
  );

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const [prevCanvas, ...rest] = undoStack;
    setRedoStack((r) => [proCanvas, ...r.slice(0, 29)]);
    setUndoStack(rest);
    pushCanvasCommit(prevCanvas, { recordUndo: false });
    notify?.('이전 작업으로 되돌렸습니다.');
  }, [undoStack, proCanvas, pushCanvasCommit, notify]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length) return;
    const [nextCanvas, ...rest] = redoStack;
    setUndoStack((u) => [proCanvas, ...u.slice(0, 29)]);
    setRedoStack(rest);
    pushCanvasCommit(nextCanvas, { recordUndo: false });
    notify?.('다시 실행했습니다.');
  }, [redoStack, proCanvas, pushCanvasCommit, notify]);

  const selectedLayer = useMemo(
    () => (proCanvas.layers || []).find((l) => l.id === selectedLayerId) || null,
    [proCanvas.layers, selectedLayerId]
  );

  const updateLayer = useCallback(
    (layerId, patch, recordUndo = true) => {
      const next = {
        ...proCanvas,
        layers: (proCanvas.layers || []).map((l) => (l.id === layerId ? { ...l, ...patch } : l))
      };
      pushCanvasCommit(next, { recordUndo });
    },
    [proCanvas, pushCanvasCommit]
  );

  const deleteLayer = useCallback(
    (layerId) => {
      const next = {
        ...proCanvas,
        layers: (proCanvas.layers || []).filter((l) => l.id !== layerId)
      };
      pushCanvasCommit(next);
      if (selectedLayerId === layerId) setSelectedLayerId('');
    },
    [proCanvas, selectedLayerId, pushCanvasCommit]
  );

  const duplicateLayer = useCallback(
    (layerId) => {
      const orig = (proCanvas.layers || []).find((l) => l.id === layerId);
      if (!orig) return;
      const copy = {
        ...orig,
        id: mkLayerId(),
        name: `${orig.name || orig.type} 복사`,
        x: Math.min(86, (orig.x || 0) + 3),
        y: Math.min(86, (orig.y || 0) + 3)
      };
      const next = { ...proCanvas, layers: [...(proCanvas.layers || []), copy] };
      pushCanvasCommit(next);
      setSelectedLayerId(copy.id);
    },
    [proCanvas, pushCanvasCommit]
  );

  const reorderLayer = useCallback(
    (layerId, delta) => {
      const list = [...(proCanvas.layers || [])];
      const idx = list.findIndex((l) => l.id === layerId);
      if (idx < 0) return;
      let target = idx + delta;
      if (delta === 999) target = list.length - 1;
      else if (delta === -999) target = 0;
      if (target < 0 || target >= list.length || target === idx) return;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      pushCanvasCommit({ ...proCanvas, layers: list });
    },
    [proCanvas, pushCanvasCommit]
  );

  // Figma 스타일 6방향 정렬 + 꽉 채우기
  const alignSelectedLayer = (mode) => {
    if (!selectedLayer || selectedLayer.locked) return;
    const w = selectedLayer.w || 20;
    const h = selectedLayer.h || 10;
    const patch = {};
    if (mode === 'left') patch.x = 5;
    else if (mode === 'centerX') patch.x = Number(((100 - w) / 2).toFixed(2));
    else if (mode === 'right') patch.x = Number((95 - w).toFixed(2));
    else if (mode === 'top') patch.y = 5;
    else if (mode === 'centerY') patch.y = Number(((100 - h) / 2).toFixed(2));
    else if (mode === 'bottom') patch.y = Number((95 - h).toFixed(2));
    else if (mode === 'fill') { patch.x = 0; patch.y = 0; patch.w = 100; patch.h = 100; }
    updateLayer(selectedLayer.id, patch, true);
  };

  // 스타일·모션 복사 / 붙여넣기
  const handleCopyStyle = () => {
    if (!selectedLayer) return;
    const keys = [
      'fontId', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'color', 'textGradient',
      'strokeWidth', 'strokeColor', 'shadowMode', 'glowColor', 'glowSize', 'bgHighlight',
      'bgHighlightPad', 'bgHighlightRadius', 'align', 'vAlign', 'italic', 'underline', 'uppercase',
      'fill', 'fillGrad2', 'borderColor', 'borderWidth', 'borderStyle', 'radius', 'blur', 'opacity',
      'blendMode', 'animIn', 'animLoop', 'animOut', 'animDuration', 'animDelay', 'animStagger', 'animEasing', 'animOutAfterSec'
    ];
    const snap = {};
    keys.forEach((k) => { if (selectedLayer[k] !== undefined) snap[k] = selectedLayer[k]; });
    setCopiedStyle(snap);
    notify?.('선택한 요소의 디자인·모션 스타일을 복사했습니다.');
  };

  const handlePasteStyle = () => {
    if (!selectedLayer || !copiedStyle) return;
    updateLayer(selectedLayer.id, copiedStyle, true);
    triggerMotionPreview('in');
    notify?.('복사한 스타일·모션을 적용했습니다.');
  };

  // 키보드 정밀 제어 (Undo, Redo, Delete, Duplicate, Arrow Nudge)
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingLayerId) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selectedLayerId) {
        e.preventDefault();
        duplicateLayer(selectedLayerId);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId && !selectedLayer?.locked) {
        e.preventDefault();
        deleteLayer(selectedLayerId);
        return;
      }
      if (selectedLayer && !selectedLayer.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 0.25 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateLayer(selectedLayer.id, {
          x: Number((selectedLayer.x + dx).toFixed(2)),
          y: Number((selectedLayer.y + dy).toFixed(2))
        }, false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingLayerId, selectedLayerId, selectedLayer, handleUndo, handleRedo, duplicateLayer, deleteLayer, updateLayer]);

  // 직접 드래그 & 8방향 리사이즈 포인터 엔진
  const startDragLayer = (e, layer) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
    setRedoStack([]);
    dragRef.current = {
      mode: 'move',
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      initX: layer.x,
      initY: layer.y,
      initW: layer.w,
      initH: layer.h,
      rectW: rect.width,
      rectH: rect.height
    };
  };

  const startResizeLayer = (e, layer, dir = 'se') => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
    setRedoStack([]);
    dragRef.current = {
      mode: 'resize',
      dir,
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      initX: layer.x,
      initY: layer.y,
      initW: layer.w,
      initH: layer.h,
      rectW: rect.width,
      rectH: rect.height
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dxPct = ((e.clientX - d.startX) / Math.max(1, d.rectW)) * 100;
      const dyPct = ((e.clientY - d.startY) / Math.max(1, d.rectH)) * 100;

      if (d.mode === 'move') {
        let nx = d.initX + dxPct;
        let ny = d.initY + dyPct;
        const centerX = nx + d.initW / 2;
        const centerY = ny + d.initH / 2;
        let gv = null;
        let gh = null;
        // 정밀 마그네틱 스냅 (중앙 50%, 3등분선 33.3/66.7%, 안전선 5/7/10%)
        if (Math.abs(centerX - 50) < 1.3) { nx = 50 - d.initW / 2; gv = 50; }
        else if (Math.abs(nx - 5) < 0.9) { nx = 5; gv = 5; }
        else if (Math.abs(nx - 7) < 0.9) { nx = 7; gv = 7; }
        else if (Math.abs(nx - 10) < 0.9) { nx = 10; gv = 10; }
        else if (Math.abs(centerX - 33.33) < 1.0) { nx = 33.33 - d.initW / 2; gv = 33.33; }
        else if (Math.abs(centerX - 66.67) < 1.0) { nx = 66.67 - d.initW / 2; gv = 66.67; }

        if (Math.abs(centerY - 50) < 1.3) { ny = 50 - d.initH / 2; gh = 50; }
        else if (Math.abs(ny - 5) < 0.9) { ny = 5; gh = 5; }
        else if (Math.abs(centerY - 33.33) < 1.0) { ny = 33.33 - d.initH / 2; gh = 33.33; }
        else if (Math.abs(centerY - 66.67) < 1.0) { ny = 66.67 - d.initH / 2; gh = 66.67; }

        setSnapGuides({ v: gv, h: gh });

        setProCanvas((prev) => ({
          ...prev,
          layers: (prev.layers || []).map((l) =>
            l.id === d.layerId ? { ...l, x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) } : l
          )
        }));
      } else if (d.mode === 'resize') {
        const dir = d.dir || 'se';
        let nx = d.initX;
        let ny = d.initY;
        let nw = d.initW;
        let nh = d.initH;

        if (dir.includes('e')) nw = Math.max(4, Math.min(100 - nx, d.initW + dxPct));
        if (dir.includes('s')) nh = Math.max(0.4, Math.min(100 - ny, d.initH + dyPct));
        if (dir.includes('w')) {
          const maxShift = d.initW - 4;
          const shift = Math.max(-d.initX, Math.min(maxShift, dxPct));
          nx = d.initX + shift;
          nw = d.initW - shift;
        }
        if (dir.includes('n')) {
          const maxShift = d.initH - 0.5;
          const shift = Math.max(-d.initY, Math.min(maxShift, dyPct));
          ny = d.initY + shift;
          nh = d.initH - shift;
        }

        setProCanvas((prev) => ({
          ...prev,
          layers: (prev.layers || []).map((l) =>
            l.id === d.layerId
              ? { ...l, x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)), w: Number(nw.toFixed(2)), h: Number(nh.toFixed(2)) }
              : l
          )
        }));
      }
    };

    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setSnapGuides({ v: null, h: null });
      setProCanvas((latest) => {
        if (activeCue && currentSlide) {
          onUpdateSlideProData?.(activeCue.id, activeSlideIdx, { hideDefaultText: true, proCanvas: latest }, autoLiveSync);
        }
        return latest;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [activeCue, activeSlideIdx, currentSlide, autoLiveSync, onUpdateSlideProData]);

  // 새 요소 추가 (+ Add 메가 메뉴 16종)
  const addNewElement = (kind, extra = {}) => {
    const presets = {
      eyebrow: {
        type: 'eyebrow', name: '아이브로우 라벨', text: 'HAESUNG WORSHIP SERIES',
        x: 8, y: 18, w: 50, h: 5, fontSize: 22, fontId: 'pretendard', fontWeight: 800,
        letterSpacing: 0.18, color: '#38BDF8', align: 'left', animIn: 'tracking_expand', animDuration: 0.8
      },
      headline: {
        type: 'headline', name: '대형 헤드라인', text: '핵심 카피를 입력하세요',
        x: 8, y: 30, w: 72, h: 22, fontSize: 76, fontId: 'pretendard', fontWeight: 900,
        letterSpacing: -0.03, lineHeight: 1.18, color: '#FFFFFF', align: 'left', shadowMode: 'deep',
        animIn: 'blur_reveal', animDuration: 0.85
      },
      kinetic: {
        type: 'headline', name: '움직이는 키네틱 글자', text: '한 글자씩 살아 움직이는 자막',
        x: 10, y: 40, w: 80, h: 18, fontSize: 74, fontId: 'pretendard', fontWeight: 900,
        letterSpacing: 0.02, lineHeight: 1.2, color: '#FFFFFF', textGradient: 'gold',
        glowColor: '#F59E0B', glowSize: 20, align: 'center', shadowMode: 'deep',
        animIn: 'char_in_out', animDuration: 3.0, animStagger: 70
      },
      body: {
        type: 'body', name: '본문 설명', text: '일시 · 장소 · 안내 문구를 간결하게 입력하세요.',
        x: 8, y: 66, w: 58, h: 12, fontSize: 25, fontId: 'pretendard', fontWeight: 500,
        lineHeight: 1.5, color: 'rgba(255,255,255,0.84)', align: 'left', animIn: 'fade_in', animDuration: 0.7
      },
      pill: {
        type: 'pill', name: 'CTA 알약 버튼', text: '지금 바로 참여하기',
        x: 8, y: 54, w: 38, h: 8, fontSize: 23, fontId: 'pretendard', fontWeight: 800,
        fill: '#0EA5E9', color: '#FFFFFF', radius: 999, align: 'center', animIn: 'elastic_pop', animDuration: 0.65
      },
      shape: {
        type: 'shape', name: '프로 도형', shapeId: extra.shapeId || 'rounded',
        x: 62, y: 22, w: 22, h: 36, fill: 'rgba(56,189,248,0.22)', fillGrad2: '#6366F1',
        stroke: 'rgba(255,255,255,0.35)', strokeWidth: 2, borderStyle: 'solid', opacity: 0.9, animIn: 'zoom_in', animDuration: 0.7
      },
      card: {
        type: 'card', name: '글래스 카드',
        x: 62, y: 20, w: 30, h: 58, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', borderWidth: 1.5, borderStyle: 'solid', radius: 24, blur: 14, animIn: 'rise_up', animDuration: 0.7
      },
      divider: {
        type: 'divider', name: '강조 라인',
        x: 8, y: 26, w: 14, h: 0.5, fill: '#38BDF8', animIn: 'mask_wipe', animDuration: 0.65
      },
      vector: {
        type: 'vector', name: '벡터 일러스트', vectorId: extra.vectorId || 'cross_minimal',
        x: 72, y: 16, w: 18, h: 28, color: '#FFFFFF', strokeWidth: 2.5, opacity: 0.4, animIn: 'fade_in', animDuration: 0.8
      },
      lowerThird: {
        type: 'lowerThird', name: '방송 로어서드 캡션', ltStyle: 'broadcast',
        title: '설교 · 담임목사님', subtitle: '창세기 1장 1절 · 태초에 하나님이 천지를 창조하시니라',
        accentColor: '#38BDF8', fill: 'rgba(9,13,22,0.88)', color: '#FFFFFF',
        fontSize: 38, fontId: 'pretendard', x: 6, y: 74, w: 62, h: 16,
        animIn: 'mask_wipe', animOut: 'wipe_out', animDuration: 0.7
      },
      ticker: {
        type: 'ticker', name: '흐르는 공지 티커', badgeText: 'NOTICE',
        text: '해성교회 주일예배에 오신 성도님과 새가족을 환영합니다   ·   예배 후 1층 로비에서 따뜻한 다과가 준비되어 있습니다',
        speedSec: 20, fill: 'rgba(9,13,22,0.9)', badgeFill: '#0EA5E9', badgeColor: '#FFFFFF', color: '#F8FAFC',
        fontSize: 24, fontId: 'pretendard', x: 0, y: 89, w: 100, h: 8, animIn: 'rise_up', animDuration: 0.6
      },
      timer: {
        type: 'timer', name: '실시간 카운트다운', timerMode: 'countdown', timerMinutes: 5,
        timerLabel: '잠시 후 예배가 시작됩니다', showProgress: true,
        accentColor: '#F59E0B', color: '#FFFFFF', fontSize: 112, fontId: 'pretendard',
        x: 24, y: 28, w: 52, h: 34, animIn: 'blur_reveal', animDuration: 0.8
      },
      scripture: {
        type: 'scripture', name: '이중언어 성경 블록',
        reference: '시편 23편 1절 · PSALM 23:1',
        primaryText: '여호와는 나의 목자시니\n내게 부족함이 없으리로다',
        secondaryText: 'The LORD is my shepherd; I shall not want. (ESV)',
        fill: 'rgba(255,255,255,0.9)', borderColor: '#E2D4BC', accentColor: '#B45309',
        color: '#1C1917', secondaryColor: '#57534E', fontSize: 46, fontId: 'maruburi',
        radius: 24, x: 10, y: 18, w: 80, h: 62, animIn: 'rise_up', animDuration: 0.8
      },
      qr: {
        type: 'qr', name: 'QR 스캔 코드',
        qrValue: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?invite=christmas` : 'https://haesung.church',
        caption: '카메라로 스캔하세요',
        x: 70, y: 26, w: 19, h: 38, fg: '#0F172A', bg: '#FFFFFF', captionColor: '#FDE68A', animIn: 'zoom_in', animDuration: 0.7
      },
      logo: {
        type: 'logo', name: '해성교회 로고',
        x: 77, y: 82, w: 16, h: 9, invert: true, opacity: 0.85
      },
      image: {
        type: 'image', name: '첨부 이미지', src: extra.src || '',
        x: 56, y: 18, w: 36, h: 64, radius: 20, opacity: 1, animIn: 'fade_in', animDuration: 0.7
      }
    };

    const spec = presets[kind];
    if (!spec) return;
    const item = { id: mkLayerId(), opacity: 1, rotate: 0, locked: false, hidden: false, ...spec };
    const next = { ...proCanvas, layers: [...(proCanvas.layers || []), item] };
    pushCanvasCommit(next);
    setSelectedLayerId(item.id);
    setRightTab('inspector');
    setInspectorSubTab(kind === 'kinetic' ? 'motion' : 'style');
    setShowAddMenu(false);
    triggerMotionPreview('in');
  };

  // Readability 1클릭 순환 최적화
  const cycleReadability = () => {
    const order = READABILITY_PRESETS.map((r) => r.id);
    const curIdx = Math.max(0, order.indexOf(proCanvas.readability || 'none'));
    const nextId = order[(curIdx + 1) % order.length];
    const nextMeta = READABILITY_PRESETS.find((r) => r.id === nextId);
    const nextCanvas = {
      ...proCanvas,
      readability: nextId,
      readabilityStrength: nextId === 'none' ? 0 : Math.max(55, proCanvas.readabilityStrength || 72),
      layers: (proCanvas.layers || []).map((l) =>
        ['headline', 'body'].includes(l.type) ? { ...l, shadowMode: nextId !== 'none' ? 'deep' : 'none' } : l
      )
    };
    pushCanvasCommit(nextCanvas);
    notify?.(`Readability 가독성 보정: ${nextMeta?.label}`);
  };

  // 템플릿 1클릭 적용
  const applyTemplateToCurrentSlide = (tpl, asNewSlide = false) => {
    const built = tpl.build();
    if (asNewSlide && activeCue) {
      const headline = built.layers.find((l) => l.type === 'headline')?.text || tpl.name;
      onAddProSlideToCue?.(activeCue.id, {
        id: `pro_sl_${Date.now()}`,
        header: tpl.name,
        text: headline,
        captionText: headline,
        hideDefaultText: true,
        proCanvas: built
      });
      setActiveSlideIdx(slides.length);
      setDrawerOverlay('');
      notify?.(`[${tpl.name}] 새 슬라이드로 추가 완료`);
    } else {
      pushCanvasCommit(built);
      setSelectedLayerId(built.layers?.[0]?.id || '');
      setDrawerOverlay('');
      triggerMotionPreview('in');
      notify?.(`[${tpl.name}] 현재 슬라이드에 적용 완료`);
    }
  };

  const handleGenerateAutoDeck = (e) => {
    e.preventDefault();
    const deckSlides = composeAutoProDeck({
      mode: autoMode,
      themeId: autoTheme,
      eyebrow: autoEyebrow,
      headline: autoHeadline,
      subcopy: autoSubcopy,
      cta: autoCta,
      qrUrl: autoQrUrl,
      pointsRaw: autoPointsRaw
    });
    const titleLabel = `${autoMode === 'event' ? '행사' : '설교'} · ${autoHeadline.trim().split('\n')[0] || '자동 조판'}`;
    onInsertProDeckAsCue?.(titleLabel, deckSlides);
    setDrawerOverlay('');
    notify?.(`프로 슬라이드 ${deckSlides.length}장 시리즈 자동 조판 완료`);
  };

  // 디자인 토큰
  const ui = isDark
    ? {
        root: 'bg-[#090A0D] text-[#EAECEF]',
        chrome: 'bg-[#0F1116]',
        panel: 'bg-[#111319]',
        stageWell: 'bg-[#06070A]',
        border: 'border-white/[0.08]',
        borderStrong: 'border-white/[0.15]',
        textMuted: 'text-[#8C93A3]',
        textSub: 'text-[#B4BAC7]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#E6E9EF]',
        btnActive: 'bg-[#F4F6FA] text-[#090A0D] border-[#F4F6FA]',
        accentBtn: 'bg-[#0EA5E9] hover:bg-[#38BDF8] text-[#06121A] border-[#0EA5E9]',
        dangerBtn: 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300',
        input: 'bg-[#0A0C10] border-white/[0.12] text-white placeholder:text-white/30 focus:border-sky-400',
        hoverRow: 'hover:bg-white/[0.04]',
        activeRow: 'bg-sky-500/15 text-white'
      }
    : {
        root: 'bg-[#F5F5F3] text-[#111318]',
        chrome: 'bg-[#FFFFFF]',
        panel: 'bg-[#FAF9F7]',
        stageWell: 'bg-[#E5E5E0]',
        border: 'border-slate-900/[0.09]',
        borderStrong: 'border-slate-900/[0.18]',
        textMuted: 'text-[#646B78]',
        textSub: 'text-[#3F4552]',
        btn: 'bg-slate-900/[0.04] hover:bg-slate-900/[0.09] border-slate-900/[0.10] text-[#181B22]',
        btnActive: 'bg-[#111318] text-white border-[#111318]',
        accentBtn: 'bg-[#0284C7] hover:bg-[#0369A1] text-white border-[#0284C7]',
        dangerBtn: 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/30 text-rose-700',
        input: 'bg-white border-slate-900/[0.14] text-[#111318] placeholder:text-slate-400 focus:border-sky-600',
        hoverRow: 'hover:bg-slate-900/[0.035]',
        activeRow: 'bg-sky-600/12 text-[#0C4A6E]'
      };

  const templateCategories = ['전체', '모션·방송', '광고·행사', '환영·QR', '설교·말씀', '헌금·소식', '유치부·다음세대', '찬양·경배'];
  const filteredTemplates = templateCat === '전체'
    ? PRO_TEMPLATES
    : PRO_TEMPLATES.filter((t) => t.category === templateCat);

  const curReadabilityMeta = READABILITY_PRESETS.find((r) => r.id === (proCanvas.readability || 'none')) || READABILITY_PRESETS[0];

  // =====================================================================
  // 서브 렌더러 1: 우측 OUTPUTS 멀티 스크린 월
  // =====================================================================
  const renderOutputsWall = () => (
    <div className="p-3 space-y-3 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>OUTPUTS · LIVE SCREENS</span>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-500">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> LIVE
        </span>
      </div>

      {/* 1. Side Screens */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Side Screens (본당 메인)</span>
          <button type="button" onClick={() => onOpenWindow?.('audience')} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>창 열기</button>
        </div>
        <div className="w-full aspect-video rounded-md overflow-hidden border border-black/30 bg-black relative">
          {liveState?.mode === 'black' ? (
            <div className="w-full h-full bg-black flex items-center justify-center text-[10px] font-mono text-white/40">BLACKOUT</div>
          ) : liveState?.mode === 'logo' ? (
            <div className="w-full h-full bg-[#0A0C10] flex items-center justify-center p-4">
              <img src={wordmarkSrc} alt="로고" className="max-h-7 object-contain brightness-0 invert" />
            </div>
          ) : (
            <ProSlideRenderer proCanvas={proCanvas} wordmarkSrc={wordmarkSrc} isMini />
          )}
          <span className="absolute top-1.5 left-1.5 px-1.5 py-[1px] rounded bg-rose-600 text-white text-[8.5px] font-mono font-bold">LIVE</span>
        </div>
      </div>

      {/* 2. Center LED */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Center LED (중앙 와이드)</span>
          <button type="button" onClick={() => onOpenWindow?.('center_led')} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>창 열기</button>
        </div>
        <div className="w-full aspect-video rounded-md overflow-hidden border border-black/30 bg-black relative">
          {centerLedMode === 'mirror' ? (
            <ProSlideRenderer proCanvas={proCanvas} wordmarkSrc={wordmarkSrc} isMini />
          ) : centerLedMode === 'logo' ? (
            <div className="w-full h-full bg-[#0B0D12] flex items-center justify-center p-4">
              <img src={wordmarkSrc} alt="로고" className="max-h-7 object-contain brightness-0 invert opacity-85" />
            </div>
          ) : (
            <ProSlideRenderer
              proCanvas={{ ...proCanvas, layers: (proCanvas.layers || []).filter((l) => l.type === 'vector' || l.type === 'shape') }}
              wordmarkSrc={wordmarkSrc}
              isMini
            />
          )}
          <span className="absolute top-1.5 left-1.5 px-1.5 py-[1px] rounded bg-sky-500 text-black text-[8.5px] font-mono font-bold">
            {centerLedMode === 'ambient' ? 'AMBIENT' : centerLedMode === 'mirror' ? 'MIRROR' : 'LOGO'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {[
            { id: 'ambient', label: '배경 무드만' },
            { id: 'mirror', label: '메인 미러' },
            { id: 'logo', label: '로고 고정' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeCenterLedMode?.(m.id)}
              className={`h-6 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${centerLedMode === m.id ? ui.btnActive : ui.btn}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Stage Display */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Stage Display (강단)</span>
          <button type="button" onClick={() => onOpenWindow?.('stage')} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>창 열기</button>
        </div>
        <div className="w-full aspect-video rounded-md overflow-hidden border border-black/30 bg-[#07090E] text-white p-2.5 flex flex-col justify-between">
          <div className="text-[8.5px] font-mono text-emerald-400">STAGE PROMPTER</div>
          <p className="text-[10.5px] font-bold leading-snug line-clamp-2 break-keep text-white/90">
            {notesText || (proCanvas.layers?.find((l) => l.type === 'headline')?.text || '강단 노트 대기')}
          </p>
          <div className="text-[8.5px] font-mono text-amber-300/80 truncate">
            NEXT: {slides[activeSlideIdx + 1]?.text?.split('\n')[0] || '마지막 슬라이드'}
          </div>
        </div>
      </div>

      {/* 4. OBS Stream */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">OBS Stream (방송 자막)</span>
          <button type="button" onClick={() => onOpenWindow?.('obs_lower')} className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>창 열기</button>
        </div>
        <div className="w-full h-14 rounded-md overflow-hidden border border-black/30 bg-[#0A2918] p-2 flex items-end">
          <div className="w-full px-2 py-1 rounded bg-black/85 border-l-2 border-sky-400 text-[9.5px] font-bold text-white truncate">
            {proCanvas.layers?.find((l) => l.type === 'headline' || l.type === 'lowerThird')?.text?.split('\n')[0] ||
              proCanvas.layers?.find((l) => l.type === 'lowerThird')?.title ||
              '하단 자막 미리보기'}
          </div>
        </div>
      </div>

      {/* 5. Macros */}
      <div className="space-y-1.5">
        <span className={`text-[10px] font-mono font-bold tracking-widest uppercase block ${ui.textMuted}`}>MACROS</span>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'start', label: '예배 대기' },
            { id: 'praise', label: '찬양 모드' },
            { id: 'sermon', label: '설교 집중' },
            { id: 'end', label: '로고 종료' }
          ].map((mc) => (
            <button key={mc.id} type="button" onClick={() => onApplyMacro?.(mc.id)} className={`h-7 px-2 rounded border text-[11px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>
              {mc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // =====================================================================
  // 서브 렌더러 2: 우측 4탭 정밀 인스펙터 (STYLE | MOTION | ARRANGE | BG·FX)
  // =====================================================================
  const renderInspectorPanel = () => (
    <div className="h-full flex flex-col overflow-hidden">
      {/* 인스펙터 4탭 서브 네비게이션 */}
      <div className={`shrink-0 px-2 py-1.5 border-b grid grid-cols-4 gap-1 ${ui.border}`}>
        {[
          { id: 'style', label: 'STYLE' },
          { id: 'motion', label: 'MOTION' },
          { id: 'arrange', label: 'ALIGN' },
          { id: 'bg', label: 'BG·FX' }
        ].map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setInspectorSubTab(st.id)}
            className={`h-6 rounded text-[9.5px] font-mono font-black tracking-wider cursor-pointer border ${
              inspectorSubTab === st.id ? ui.accentBtn : `${ui.btn}`
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3.5">
        {/* ================= [TAB 1: STYLE 디자인 세부 편집] ================= */}
        {inspectorSubTab === 'style' && (
          selectedLayer ? (
            <div className="space-y-3">
              {/* 선택 레이어 이름 + 복제/삭제 */}
              <div className={`flex items-center justify-between gap-1.5 pb-2 border-b ${ui.border}`}>
                <input
                  type="text"
                  value={selectedLayer.name || selectedLayer.type}
                  onChange={(e) => updateLayer(selectedLayer.id, { name: e.target.value }, false)}
                  className="bg-transparent text-[11.5px] font-black outline-none min-w-0 flex-1 truncate"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={handleCopyStyle} className={`h-6 px-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${ui.btn}`} title="스타일·모션 복사">복사</button>
                  {copiedStyle && (
                    <button type="button" onClick={handlePasteStyle} className={`h-6 px-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${ui.accentBtn}`} title="스타일·모션 붙여넣기">적용</button>
                  )}
                  <button type="button" onClick={() => duplicateLayer(selectedLayer.id)} className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${ui.btn}`} title="복제"><Copy className="w-3 h-3" /></button>
                  <button type="button" onClick={() => deleteLayer(selectedLayer.id)} className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${ui.dangerBtn}`} title="삭제"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>

              {/* (A) 텍스트 계열: eyebrow / headline / body / pill */}
              {['eyebrow', 'headline', 'body', 'pill'].includes(selectedLayer.type) && (
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>TEXT COPY</span>
                    <textarea
                      rows={selectedLayer.type === 'pill' || selectedLayer.type === 'eyebrow' ? 2 : 3}
                      value={selectedLayer.text || ''}
                      onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value }, false)}
                      className={`w-full p-2 rounded-md border text-[16px] md:text-[12px] outline-none resize-none leading-snug ${ui.input}`}
                    />
                  </label>

                  {/* 8종 원클릭 텍스트 스타일 프리셋 */}
                  {selectedLayer.type !== 'pill' && (
                    <div className="space-y-1">
                      <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>QUICK STYLE PRESETS</span>
                      <div className="grid grid-cols-2 gap-1">
                        {TEXT_STYLE_PRESETS.map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => updateLayer(selectedLayer.id, sp.patch)}
                            className={`h-6.5 py-1 px-2 rounded border text-[10px] font-bold truncate text-left cursor-pointer ${ui.btn}`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 폰트 & 크기 */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-1">
                      <span className={`text-[10px] font-mono font-bold ${ui.textMuted}`}>FONT</span>
                      <select
                        value={selectedLayer.fontId || 'pretendard'}
                        onChange={(e) => updateLayer(selectedLayer.id, { fontId: e.target.value })}
                        className={`w-full h-8 px-1.5 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
                      >
                        {FONT_OPTIONS_V5.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className={`text-[10px] font-mono font-bold ${ui.textMuted}`}>SIZE ({selectedLayer.fontSize}px)</span>
                      <input type="range" min={14} max={150} value={selectedLayer.fontSize || 36} onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)} className="w-full accent-sky-500 mt-1.5" />
                    </label>
                  </div>

                  {/* 굵기 · 자간 · 행간 */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>굵기 ({selectedLayer.fontWeight || 700})</span>
                      <input type="range" min={300} max={900} step={100} value={selectedLayer.fontWeight || 700} onChange={(e) => updateLayer(selectedLayer.id, { fontWeight: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>자간 ({selectedLayer.letterSpacing || 0})</span>
                      <input type="range" min={-0.06} max={0.35} step={0.01} value={selectedLayer.letterSpacing || 0} onChange={(e) => updateLayer(selectedLayer.id, { letterSpacing: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>행간 ({selectedLayer.lineHeight || 1.25})</span>
                      <input type="range" min={0.9} max={2.1} step={0.05} value={selectedLayer.lineHeight || 1.25} onChange={(e) => updateLayer(selectedLayer.id, { lineHeight: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>

                  {/* 정렬 + 기울임/밑줄/대문자 */}
                  <div className="grid grid-cols-6 gap-1">
                    {[
                      { id: 'left', icon: AlignLeft },
                      { id: 'center', icon: AlignCenter },
                      { id: 'right', icon: AlignRight }
                    ].map((al) => {
                      const IC = al.icon;
                      return (
                        <button key={al.id} type="button" onClick={() => updateLayer(selectedLayer.id, { align: al.id })} className={`h-7 rounded border flex items-center justify-center cursor-pointer ${(selectedLayer.align || 'left') === al.id ? ui.btnActive : ui.btn}`}>
                          <IC className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { italic: !selectedLayer.italic })} className={`h-7 rounded border text-[11px] font-serif italic font-bold cursor-pointer ${selectedLayer.italic ? ui.btnActive : ui.btn}`}>I</button>
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { underline: !selectedLayer.underline })} className={`h-7 rounded border text-[11px] underline font-bold cursor-pointer ${selectedLayer.underline ? ui.btnActive : ui.btn}`}>U</button>
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { uppercase: !selectedLayer.uppercase })} className={`h-7 rounded border text-[10px] font-mono font-bold cursor-pointer ${selectedLayer.uppercase ? ui.btnActive : ui.btn}`}>AA</button>
                  </div>

                  {/* 글자색 & 그라데이션 채우기 */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>글자색</span>
                      <input type="color" value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value, textGradient: '' }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    {selectedLayer.type === 'pill' ? (
                      <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                        <span>버튼색</span>
                        <input type="color" value={selectedLayer.fill?.startsWith('#') ? selectedLayer.fill : '#0EA5E9'} onChange={(e) => updateLayer(selectedLayer.id, { fill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                      </label>
                    ) : (
                      <select
                        value={selectedLayer.textGradient || 'none'}
                        onChange={(e) => updateLayer(selectedLayer.id, { textGradient: e.target.value === 'none' ? '' : e.target.value })}
                        className={`h-8 px-1.5 rounded-md border text-[10.5px] font-bold outline-none ${ui.input}`}
                      >
                        {TEXT_GRADIENT_PRESETS.map((g) => <option key={g.id} value={g.id}>그라데: {g.label}</option>)}
                      </select>
                    )}
                  </div>

                  {/* 외곽선(Stroke) + 네온 글로우 + 그림자 4종 + 배경 형광펜 */}
                  {selectedLayer.type !== 'pill' && (
                    <div className={`pt-2 border-t space-y-2 ${ui.border}`}>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-0.5">
                          <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>외곽선 ({selectedLayer.strokeWidth || 0}px)</span>
                          <input type="range" min={0} max={10} step={0.5} value={selectedLayer.strokeWidth || 0} onChange={(e) => updateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                        </label>
                        <label className={`h-7 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer self-end ${ui.btn}`}>
                          <span>외곽선색</span>
                          <input type="color" value={selectedLayer.strokeColor || '#000000'} onChange={(e) => updateLayer(selectedLayer.id, { strokeColor: e.target.value }, false)} className="w-4 h-4 bg-transparent border-0 cursor-pointer" />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-0.5">
                          <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>네온 글로우 ({selectedLayer.glowSize || 0})</span>
                          <input type="range" min={0} max={42} value={selectedLayer.glowSize || 0} onChange={(e) => updateLayer(selectedLayer.id, { glowSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                        </label>
                        <label className={`h-7 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer self-end ${ui.btn}`}>
                          <span>글로우색</span>
                          <input type="color" value={selectedLayer.glowColor || '#38BDF8'} onChange={(e) => updateLayer(selectedLayer.id, { glowColor: e.target.value }, false)} className="w-4 h-4 bg-transparent border-0 cursor-pointer" />
                        </label>
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {[
                          { id: 'none', label: '무그림자' },
                          { id: 'soft', label: '소프트' },
                          { id: 'deep', label: '시네마' },
                          { id: 'long', label: '입체' }
                        ].map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() => updateLayer(selectedLayer.id, { shadowMode: sh.id, shadow: sh.id !== 'none' })}
                            className={`h-6.5 py-1 rounded border text-[9.5px] font-bold cursor-pointer ${(selectedLayer.shadowMode || (selectedLayer.shadow ? 'deep' : 'none')) === sh.id ? ui.btnActive : ui.btn}`}
                          >
                            {sh.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateLayer(selectedLayer.id, { bgHighlight: selectedLayer.bgHighlight ? '' : '#FDE047' })}
                          className={`flex-1 h-7 rounded border text-[10.5px] font-bold cursor-pointer ${selectedLayer.bgHighlight ? ui.btnActive : ui.btn}`}
                        >
                          배경 형광펜 {selectedLayer.bgHighlight ? 'ON' : 'OFF'}
                        </button>
                        {selectedLayer.bgHighlight && (
                          <input type="color" value={selectedLayer.bgHighlight.startsWith('#') ? selectedLayer.bgHighlight : '#FDE047'} onChange={(e) => updateLayer(selectedLayer.id, { bgHighlight: e.target.value }, false)} className="w-7 h-7 bg-transparent border-0 cursor-pointer" />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* (B) 프로 도형 (Shape — 14종) */}
              {selectedLayer.type === 'shape' && (
                <div className="space-y-2.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>PRO SHAPE (14종)</span>
                  <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto pr-0.5">
                    {PRO_SHAPES.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => updateLayer(selectedLayer.id, { shapeId: sh.id, name: sh.label })}
                        className={`h-7 px-2 rounded border text-[10.5px] font-bold truncate text-left cursor-pointer ${selectedLayer.shapeId === sh.id ? ui.btnActive : ui.btn}`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>채우기 색</span>
                      <input type="color" value={selectedLayer.fill?.startsWith('#') ? selectedLayer.fill : '#38BDF8'} onChange={(e) => updateLayer(selectedLayer.id, { fill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>그라데 2색</span>
                      <input type="color" value={selectedLayer.fillGrad2?.startsWith('#') ? selectedLayer.fillGrad2 : '#6366F1'} onChange={(e) => updateLayer(selectedLayer.id, { fillGrad2: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { fill: selectedLayer.fill === 'transparent' ? '#38BDF8' : 'transparent', fillGrad2: '' })} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>
                      {selectedLayer.fill === 'transparent' ? '면 채우기 켜기' : '선만 남기기 (투명)'}
                    </button>
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { fillGrad2: selectedLayer.fillGrad2 ? '' : '#6366F1' })} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${selectedLayer.fillGrad2 ? ui.btnActive : ui.btn}`}>
                      그라데 {selectedLayer.fillGrad2 ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>테두리 색</span>
                      <input type="color" value={selectedLayer.stroke?.startsWith('#') ? selectedLayer.stroke : '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { stroke: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>테두리 ({selectedLayer.strokeWidth ?? 2}px)</span>
                      <input type="range" min={0} max={10} step={0.5} value={selectedLayer.strokeWidth ?? 2} onChange={(e) => updateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value), stroke: selectedLayer.stroke === 'none' ? '#FFFFFF' : selectedLayer.stroke }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'solid', label: '실선' },
                      { id: 'dashed', label: '대시' },
                      { id: 'dotted', label: '점선' }
                    ].map((bs) => (
                      <button key={bs.id} type="button" onClick={() => updateLayer(selectedLayer.id, { borderStyle: bs.id })} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${(selectedLayer.borderStyle || 'solid') === bs.id ? ui.btnActive : ui.btn}`}>
                        {bs.label}
                      </button>
                    ))}
                  </div>
                  <label className="block space-y-0.5">
                    <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>도형 네온 글로우 ({selectedLayer.glowSize || 0})</span>
                    <input type="range" min={0} max={40} value={selectedLayer.glowSize || 0} onChange={(e) => updateLayer(selectedLayer.id, { glowSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                </div>
              )}

              {/* (C) 방송국 로어서드 캡션 */}
              {selectedLayer.type === 'lowerThird' && (
                <div className="space-y-2.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>BROADCAST LOWER THIRD</span>
                  <div className="grid grid-cols-2 gap-1">
                    {LOWER_THIRD_STYLES.map((lt) => (
                      <button key={lt.id} type="button" onClick={() => updateLayer(selectedLayer.id, { ltStyle: lt.id })} className={`h-7 px-2 rounded border text-[10px] font-bold truncate cursor-pointer ${(selectedLayer.ltStyle || 'broadcast') === lt.id ? ui.btnActive : ui.btn}`}>
                        {lt.label}
                      </button>
                    ))}
                  </div>
                  <input type="text" value={selectedLayer.title || ''} onChange={(e) => updateLayer(selectedLayer.id, { title: e.target.value }, false)} placeholder="메인 이름/직분" className={`w-full h-8 px-2 rounded border text-[11.5px] font-bold outline-none ${ui.input}`} />
                  <input type="text" value={selectedLayer.subtitle || ''} onChange={(e) => updateLayer(selectedLayer.id, { subtitle: e.target.value }, false)} placeholder="보조 설명/본문" className={`w-full h-8 px-2 rounded border text-[11.5px] outline-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>포인트색</span>
                      <input type="color" value={selectedLayer.accentColor || '#38BDF8'} onChange={(e) => updateLayer(selectedLayer.id, { accentColor: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>크기 ({selectedLayer.fontSize || 38}px)</span>
                      <input type="range" min={20} max={64} value={selectedLayer.fontSize || 38} onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}

              {/* (D) 흐르는 공지 티커 바 */}
              {selectedLayer.type === 'ticker' && (
                <div className="space-y-2.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>CRAWLING TICKER BAR</span>
                  <input type="text" value={selectedLayer.badgeText || ''} onChange={(e) => updateLayer(selectedLayer.id, { badgeText: e.target.value }, false)} placeholder="좌측 배지 (예: NOTICE)" className={`w-full h-8 px-2 rounded border text-[11.5px] font-mono font-bold outline-none ${ui.input}`} />
                  <textarea rows={3} value={selectedLayer.text || ''} onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value }, false)} placeholder="흐르는 안내 문구..." className={`w-full p-2 rounded border text-[11.5px] outline-none resize-none ${ui.input}`} />
                  <label className="block space-y-0.5">
                    <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>스크롤 주기 ({selectedLayer.speedSec || 20}초 · 낮을수록 빠름)</span>
                    <input type="range" min={8} max={45} value={selectedLayer.speedSec || 20} onChange={(e) => updateLayer(selectedLayer.id, { speedSec: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>배지색</span>
                      <input type="color" value={selectedLayer.badgeFill || '#0EA5E9'} onChange={(e) => updateLayer(selectedLayer.id, { badgeFill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>글자색</span>
                      <input type="color" value={selectedLayer.color || '#F8FAFC'} onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                  </div>
                </div>
              )}

              {/* (E) 실시간 카운트다운 / 시계 */}
              {selectedLayer.type === 'timer' && (
                <div className="space-y-2.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>LIVE TIMER / CLOCK</span>
                  <div className="grid grid-cols-2 gap-1">
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { timerMode: 'countdown' })} className={`h-7 rounded border text-[10.5px] font-bold cursor-pointer ${(selectedLayer.timerMode || 'countdown') === 'countdown' ? ui.btnActive : ui.btn}`}>카운트다운</button>
                    <button type="button" onClick={() => updateLayer(selectedLayer.id, { timerMode: 'clock' })} className={`h-7 rounded border text-[10.5px] font-bold cursor-pointer ${selectedLayer.timerMode === 'clock' ? ui.btnActive : ui.btn}`}>현재 시계</button>
                  </div>
                  {(selectedLayer.timerMode || 'countdown') === 'countdown' && (
                    <label className="block space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>카운트다운 ({selectedLayer.timerMinutes || 5}분)</span>
                      <input type="range" min={1} max={30} value={selectedLayer.timerMinutes || 5} onChange={(e) => updateLayer(selectedLayer.id, { timerMinutes: Number(e.target.value) })} className="w-full accent-sky-500" />
                    </label>
                  )}
                  <input type="text" value={selectedLayer.timerLabel || ''} onChange={(e) => updateLayer(selectedLayer.id, { timerLabel: e.target.value }, false)} placeholder="하단 안내 문구" className={`w-full h-8 px-2 rounded border text-[11.5px] outline-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>포인트색</span>
                      <input type="color" value={selectedLayer.accentColor || '#F59E0B'} onChange={(e) => updateLayer(selectedLayer.id, { accentColor: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>숫자 크기 ({selectedLayer.fontSize || 112})</span>
                      <input type="range" min={48} max={180} value={selectedLayer.fontSize || 112} onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}

              {/* (F) 이중언어 성경 블록 */}
              {selectedLayer.type === 'scripture' && (
                <div className="space-y-2.5">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>BILINGUAL SCRIPTURE BLOCK</span>
                  <input type="text" value={selectedLayer.reference || ''} onChange={(e) => updateLayer(selectedLayer.id, { reference: e.target.value }, false)} placeholder="성경 장절 (예: 시편 23:1)" className={`w-full h-8 px-2 rounded border text-[11.5px] font-bold outline-none ${ui.input}`} />
                  <textarea rows={3} value={selectedLayer.primaryText || ''} onChange={(e) => updateLayer(selectedLayer.id, { primaryText: e.target.value }, false)} placeholder="한글 본문..." className={`w-full p-2 rounded border text-[11.5px] outline-none resize-none ${ui.input}`} />
                  <textarea rows={2} value={selectedLayer.secondaryText || ''} onChange={(e) => updateLayer(selectedLayer.id, { secondaryText: e.target.value }, false)} placeholder="영어(ESV/NIV) 또는 쉬운성경..." className={`w-full p-2 rounded border text-[11.5px] outline-none resize-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>강조색</span>
                      <input type="color" value={selectedLayer.accentColor || '#B45309'} onChange={(e) => updateLayer(selectedLayer.id, { accentColor: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>본문 크기 ({selectedLayer.fontSize || 48})</span>
                      <input type="range" min={24} max={84} value={selectedLayer.fontSize || 48} onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}

              {/* (G) 벡터 일러스트 20종 */}
              {selectedLayer.type === 'vector' && (
                <div className="space-y-2">
                  <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>VECTOR ASSET (20종)</span>
                  <div className="grid grid-cols-2 gap-1 max-h-48 overflow-y-auto pr-0.5">
                    {PRO_VECTORS.map((v) => (
                      <button key={v.id} type="button" onClick={() => updateLayer(selectedLayer.id, { vectorId: v.id, name: v.label })} className={`h-7 px-2 rounded border text-[10px] font-bold truncate text-left cursor-pointer ${selectedLayer.vectorId === v.id ? ui.btnActive : ui.btn}`}>
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>선/면 색</span>
                      <input type="color" value={selectedLayer.color || '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[10px] font-mono ${ui.textMuted}`}>선 굵기 ({selectedLayer.strokeWidth || 2.5})</span>
                      <input type="range" min={1} max={8} step={0.5} value={selectedLayer.strokeWidth || 2.5} onChange={(e) => updateLayer(selectedLayer.id, { strokeWidth: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}

              {/* (H) QR / 카드 / 구분선 / 로고 / 이미지 */}
              {selectedLayer.type === 'qr' && (
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>QR TARGET URL</span>
                    <input type="text" value={selectedLayer.qrValue || ''} onChange={(e) => updateLayer(selectedLayer.id, { qrValue: e.target.value }, false)} placeholder="https://..." className={`w-full h-8 px-2 rounded-md border text-[16px] md:text-[11.5px] font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>CAPTION</span>
                    <input type="text" value={selectedLayer.caption || ''} onChange={(e) => updateLayer(selectedLayer.id, { caption: e.target.value }, false)} className={`w-full h-8 px-2 rounded-md border text-[16px] md:text-[11.5px] outline-none ${ui.input}`} />
                  </label>
                </div>
              )}

              {selectedLayer.type === 'card' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="space-y-0.5">
                      <span className={`text-[10px] font-mono ${ui.textMuted}`}>라운드 ({selectedLayer.radius ?? 22}px)</span>
                      <input type="range" min={0} max={48} value={selectedLayer.radius ?? 22} onChange={(e) => updateLayer(selectedLayer.id, { radius: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[10px] font-mono ${ui.textMuted}`}>글래스 블러 ({selectedLayer.blur ?? 12}px)</span>
                      <input type="range" min={0} max={28} value={selectedLayer.blur ?? 12} onChange={(e) => updateLayer(selectedLayer.id, { blur: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className={`h-8 px-2 rounded border flex items-center justify-between text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                      <span>테두리 색</span>
                      <input type="color" value={selectedLayer.borderColor?.startsWith('#') ? selectedLayer.borderColor : '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { borderColor: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>글로우 ({selectedLayer.glowSize || 0})</span>
                      <input type="range" min={0} max={36} value={selectedLayer.glowSize || 0} onChange={(e) => updateLayer(selectedLayer.id, { glowSize: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}

              {selectedLayer.type === 'divider' && (
                <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  <span>라인 색상</span>
                  <input type="color" value={selectedLayer.fill || '#38BDF8'} onChange={(e) => updateLayer(selectedLayer.id, { fill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                </label>
              )}

              {selectedLayer.type === 'logo' && (
                <button type="button" onClick={() => updateLayer(selectedLayer.id, { invert: !selectedLayer.invert })} className={`w-full h-8 rounded-md border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  로고 톤: {selectedLayer.invert ? '화이트 (어두운 배경용)' : '다크 (밝은 배경용)'}
                </button>
              )}

              {selectedLayer.type === 'image' && (
                <label className="block space-y-0.5">
                  <span className={`text-[10px] font-mono ${ui.textMuted}`}>이미지 모서리 라운드 ({selectedLayer.radius || 0}px)</span>
                  <input type="range" min={0} max={80} value={selectedLayer.radius || 0} onChange={(e) => updateLayer(selectedLayer.id, { radius: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                </label>
              )}
            </div>
          ) : (
            <div className={`py-8 text-center text-[11.5px] ${ui.textMuted}`}>
              캔버스에서 요소를 클릭하면 세부 디자인을 편집할 수 있습니다.
            </div>
          )
        )}

        {/* ================= [TAB 2: MOTION 3-페이즈 키네틱 애니메이션] ================= */}
        {inspectorSubTab === 'motion' && (
          selectedLayer ? (
            <div className="space-y-3">
              {/* 즉시 모션 테스트 바 */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerMotionPreview('in')}
                  className={`h-8 rounded-md border text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${ui.accentBtn}`}
                >
                  <Play className="w-3 h-3 fill-current" /> 진입 모션 재생
                </button>
                <button
                  type="button"
                  onClick={() => triggerMotionPreview('out')}
                  className={`h-8 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}
                >
                  퇴장 테스트
                </button>
              </div>

              {/* 1클릭 프로 모션 콤보 프리셋 6종 */}
              <div className="space-y-1.5">
                <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>1-CLICK MOTION COMBOS</span>
                <div className="grid grid-cols-2 gap-1">
                  {MOTION_COMBO_PRESETS.map((mc) => (
                    <button
                      key={mc.id}
                      type="button"
                      onClick={() => {
                        updateLayer(selectedLayer.id, mc.patch);
                        triggerMotionPreview('in');
                      }}
                      className={`p-1.5 rounded-md border text-left cursor-pointer ${ui.btn}`}
                      title={mc.desc}
                    >
                      <div className="text-[10.5px] font-bold truncate">{mc.label}</div>
                      <div className={`text-[9px] truncate ${ui.textMuted}`}>{mc.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. 진입 애니메이션 (16종 — 글자 하나씩 포함) */}
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>BUILD IN · 진입 모션 (16종)</span>
                <select
                  value={selectedLayer.animIn || 'none'}
                  onChange={(e) => {
                    updateLayer(selectedLayer.id, { animIn: e.target.value });
                    triggerMotionPreview('in');
                  }}
                  className={`w-full h-8 px-2 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
                >
                  {TEXT_ANIM_IN_PRESETS.map((a) => (
                    <option key={a.id} value={a.id}>[{a.group}] {a.label}</option>
                  ))}
                </select>
              </label>

              {/* 2. 지속(루프) 모션 (8종 — 흐르는 전광판 글자 포함) */}
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>LOOP · 지속 모션 (8종)</span>
                <select
                  value={selectedLayer.animLoop || 'none'}
                  onChange={(e) => {
                    updateLayer(selectedLayer.id, { animLoop: e.target.value });
                    triggerMotionPreview('in');
                  }}
                  className={`w-full h-8 px-2 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
                >
                  {TEXT_ANIM_LOOP_PRESETS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </label>

              {/* 3. 퇴장 애니메이션 (7종 — 글자 역순 퇴장 포함) */}
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>BUILD OUT · 퇴장 모션 (7종)</span>
                <select
                  value={selectedLayer.animOut || 'none'}
                  onChange={(e) => {
                    updateLayer(selectedLayer.id, { animOut: e.target.value });
                    triggerMotionPreview('out');
                  }}
                  className={`w-full h-8 px-2 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
                >
                  {TEXT_ANIM_OUT_PRESETS.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </label>

              {/* 정밀 타이밍 슬라이더 */}
              <div className={`pt-2 border-t space-y-2 ${ui.border}`}>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={`text-[9.5px] font-mono flex justify-between ${ui.textMuted}`}>
                      <span>속도</span><span>{(selectedLayer.animDuration ?? 0.7).toFixed(1)}s</span>
                    </span>
                    <input type="range" min={0.2} max={4.5} step={0.1} value={selectedLayer.animDuration ?? 0.7} onChange={(e) => updateLayer(selectedLayer.id, { animDuration: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                  <label className="space-y-0.5">
                    <span className={`text-[9.5px] font-mono flex justify-between ${ui.textMuted}`}>
                      <span>시작 지연</span><span>{(selectedLayer.animDelay ?? 0).toFixed(1)}s</span>
                    </span>
                    <input type="range" min={0} max={4.0} step={0.1} value={selectedLayer.animDelay ?? 0} onChange={(e) => updateLayer(selectedLayer.id, { animDelay: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={`text-[9.5px] font-mono flex justify-between ${ui.textMuted}`}>
                      <span>글자 간격</span><span>{selectedLayer.animStagger ?? 50}ms</span>
                    </span>
                    <input type="range" min={15} max={180} step={5} value={selectedLayer.animStagger ?? 50} onChange={(e) => updateLayer(selectedLayer.id, { animStagger: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                  <label className="space-y-0.5">
                    <span className={`text-[9.5px] font-mono flex justify-between ${ui.textMuted}`}>
                      <span>자동 퇴장</span><span>{selectedLayer.animOutAfterSec ? `${selectedLayer.animOutAfterSec}s` : '유지'}</span>
                    </span>
                    <input type="range" min={0} max={10} step={0.5} value={selectedLayer.animOutAfterSec || 0} onChange={(e) => updateLayer(selectedLayer.id, { animOutAfterSec: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className={`text-[9.5px] font-mono font-bold uppercase ${ui.textMuted}`}>EASING CURVE</span>
                  <select
                    value={selectedLayer.animEasing || 'cinema'}
                    onChange={(e) => updateLayer(selectedLayer.id, { animEasing: e.target.value })}
                    className={`w-full h-7 px-2 rounded border text-[10.5px] font-bold outline-none ${ui.input}`}
                  >
                    {ANIM_EASING_PRESETS.map((ez) => <option key={ez.id} value={ez.id}>{ez.label}</option>)}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const motionPatch = {
                      animIn: selectedLayer.animIn || 'fade_in',
                      animLoop: selectedLayer.animLoop || 'none',
                      animOut: selectedLayer.animOut || 'none',
                      animDuration: selectedLayer.animDuration ?? 0.7,
                      animStagger: selectedLayer.animStagger ?? 50,
                      animEasing: selectedLayer.animEasing || 'cinema'
                    };
                    let idx = 0;
                    const nextLayers = (proCanvas.layers || []).map((l) => {
                      if (!['eyebrow', 'headline', 'body', 'pill'].includes(l.type)) return l;
                      return { ...l, ...motionPatch, animDelay: Number((idx++ * 0.2).toFixed(2)) };
                    });
                    pushCanvasCommit({ ...proCanvas, layers: nextLayers });
                    triggerMotionPreview('in');
                    notify?.('모든 텍스트 레이어에 순차 모션을 일괄 적용했습니다.');
                  }}
                  className={`w-full h-8 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}
                >
                  슬라이드 전체 텍스트에 순차 모션 일괄 적용
                </button>
              </div>
            </div>
          ) : (
            <div className={`py-8 text-center text-[11.5px] ${ui.textMuted}`}>
              애니메이션을 설정할 레이어를 캔버스에서 선택해 주세요.
            </div>
          )
        )}

        {/* ================= [TAB 3: ARRANGE 정렬 · 좌표 · 블렌딩] ================= */}
        {inspectorSubTab === 'arrange' && (
          selectedLayer ? (
            <div className="space-y-3">
              <div className="space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>CANVAS ALIGNMENT</span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'left', label: '좌측 맞춤' },
                    { id: 'centerX', label: '수평 중앙' },
                    { id: 'right', label: '우측 맞춤' },
                    { id: 'top', label: '상단 맞춤' },
                    { id: 'centerY', label: '수직 중앙' },
                    { id: 'bottom', label: '하단 맞춤' }
                  ].map((al) => (
                    <button key={al.id} type="button" onClick={() => alignSelectedLayer(al.id)} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>
                      {al.label}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => alignSelectedLayer('fill')} className={`w-full h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>
                  캔버스 전체 채우기 (100%)
                </button>
              </div>

              <div className="space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>LAYER ORDER</span>
                <div className="grid grid-cols-4 gap-1">
                  <button type="button" onClick={() => reorderLayer(selectedLayer.id, 999)} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>맨앞</button>
                  <button type="button" onClick={() => reorderLayer(selectedLayer.id, 1)} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>앞으로</button>
                  <button type="button" onClick={() => reorderLayer(selectedLayer.id, -1)} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>뒤로</button>
                  <button type="button" onClick={() => reorderLayer(selectedLayer.id, -999)} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>맨뒤</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { key: 'x', label: 'X (%)' },
                  { key: 'y', label: 'Y (%)' },
                  { key: 'w', label: 'W (%)' },
                  { key: 'h', label: 'H (%)' }
                ].map((f) => (
                  <label key={f.key} className="space-y-0.5">
                    <span className={`text-[9.5px] font-mono ${ui.textMuted}`}>{f.label}</span>
                    <input
                      type="number"
                      step={0.5}
                      value={selectedLayer[f.key] ?? 0}
                      onChange={(e) => updateLayer(selectedLayer.id, { [f.key]: Number(e.target.value) }, false)}
                      className={`w-full h-7 px-2 rounded border text-[11px] font-mono outline-none ${ui.input}`}
                    />
                  </label>
                ))}
              </div>

              <div className={`grid grid-cols-2 gap-2 pt-2 border-t ${ui.border}`}>
                <label className="space-y-0.5">
                  <span className={`text-[10px] font-mono flex justify-between ${ui.textMuted}`}>
                    <span>불투명도</span><span>{Math.round((selectedLayer.opacity ?? 1) * 100)}%</span>
                  </span>
                  <input type="range" min={5} max={100} value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(e) => updateLayer(selectedLayer.id, { opacity: Number(e.target.value) / 100 }, false)} className="w-full accent-sky-500" />
                </label>
                <label className="space-y-0.5">
                  <span className={`text-[10px] font-mono flex justify-between ${ui.textMuted}`}>
                    <span>회전</span><span>{selectedLayer.rotate || 0}°</span>
                  </span>
                  <input type="range" min={-180} max={180} value={selectedLayer.rotate || 0} onChange={(e) => updateLayer(selectedLayer.id, { rotate: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={selectedLayer.blendMode || 'normal'}
                  onChange={(e) => updateLayer(selectedLayer.id, { blendMode: e.target.value })}
                  className={`h-7 px-1.5 rounded border text-[10.5px] font-bold outline-none ${ui.input}`}
                >
                  <option value="normal">블렌드: 기본</option>
                  <option value="screen">블렌드: 스크린(발광)</option>
                  <option value="overlay">블렌드: 오버레이</option>
                  <option value="multiply">블렌드: 멀티플라이</option>
                </select>
                <button type="button" onClick={() => updateLayer(selectedLayer.id, { rotate: 0, opacity: 1, blendMode: 'normal' })} className={`h-7 rounded border text-[10px] font-bold cursor-pointer ${ui.btn}`}>
                  각도·투명도 리셋
                </button>
              </div>
            </div>
          ) : (
            <div className={`py-8 text-center text-[11.5px] ${ui.textMuted}`}>
              정렬할 요소를 캔버스에서 선택해 주세요.
            </div>
          )
        )}

        {/* ================= [TAB 4: BG·FX 캔버스 배경 · 파티클 · 슬라이드 전환] ================= */}
        {inspectorSubTab === 'bg' && (
          <div className="space-y-3.5">
            <div className="space-y-2">
              <span className={`text-[10px] font-mono font-bold tracking-widest uppercase block ${ui.textMuted}`}>CANVAS BACKGROUND</span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'solid', label: '단색' },
                  { id: 'gradient', label: '그라데' },
                  { id: 'image', label: '배경 사진' }
                ].map((bt) => (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => {
                      if (bt.id === 'image' && !proCanvas.bgImage) bgFileRef.current?.click();
                      else pushCanvasCommit({ ...proCanvas, bgType: bt.id });
                    }}
                    className={`h-7 rounded border text-[11px] font-bold whitespace-nowrap cursor-pointer ${proCanvas.bgType === bt.id ? ui.btnActive : ui.btn}`}
                  >
                    {bt.label}
                  </button>
                ))}
              </div>

              {proCanvas.bgType === 'solid' && (
                <label className={`h-8 px-2.5 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  <span>배경 색상</span>
                  <input type="color" value={proCanvas.bgColor || '#0B0F17'} onChange={(e) => pushCanvasCommit({ ...proCanvas, bgColor: e.target.value }, { recordUndo: false })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                </label>
              )}

              {proCanvas.bgType === 'gradient' && (
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {PRO_BG_PRESETS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => pushCanvasCommit({ ...proCanvas, bgType: 'gradient', bgGradient: bg.css })}
                      className={`h-8 px-2 rounded-md border flex items-center gap-1.5 text-[10px] font-bold cursor-pointer ${proCanvas.bgGradient === bg.css ? ui.btnActive : ui.btn}`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25" style={{ background: bg.css }} />
                      <span className="truncate">{bg.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {proCanvas.bgType === 'image' && (
                <div className="space-y-2">
                  <button type="button" onClick={() => bgFileRef.current?.click()} className={`w-full h-8 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                    <Upload className="w-3.5 h-3.5" /> 배경 사진 교체
                  </button>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="space-y-0.5">
                      <span className={`text-[9px] font-mono ${ui.textMuted}`}>블러 {proCanvas.bgBlur || 0}</span>
                      <input type="range" min={0} max={24} value={proCanvas.bgBlur || 0} onChange={(e) => pushCanvasCommit({ ...proCanvas, bgBlur: Number(e.target.value) }, { recordUndo: false })} className="w-full accent-sky-500" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9px] font-mono ${ui.textMuted}`}>밝기 {proCanvas.bgBrightness ?? 100}%</span>
                      <input type="range" min={30} max={140} value={proCanvas.bgBrightness ?? 100} onChange={(e) => pushCanvasCommit({ ...proCanvas, bgBrightness: Number(e.target.value) }, { recordUndo: false })} className="w-full accent-sky-500" />
                    </label>
                    <label className="space-y-0.5">
                      <span className={`text-[9px] font-mono ${ui.textMuted}`}>채도 {proCanvas.bgSaturate ?? 100}%</span>
                      <input type="range" min={0} max={160} value={proCanvas.bgSaturate ?? 100} onChange={(e) => pushCanvasCommit({ ...proCanvas, bgSaturate: Number(e.target.value) }, { recordUndo: false })} className="w-full accent-sky-500" />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* 실시간 앰비언트 배경 파티클 FX 6종 */}
            <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className={`font-bold uppercase ${ui.textMuted}`}>AMBIENT PARTICLE FX</span>
                <span className="font-bold text-sky-500">{proCanvas.ambientStrength ?? 65}%</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {AMBIENT_FX_PRESETS.map((fx) => (
                  <button
                    key={fx.id}
                    type="button"
                    onClick={() => pushCanvasCommit({ ...proCanvas, ambientFx: fx.id, ambientStrength: proCanvas.ambientStrength ?? 65 })}
                    className={`h-7 px-2 rounded border text-[10.5px] font-bold truncate cursor-pointer ${(proCanvas.ambientFx || 'none') === fx.id ? ui.btnActive : ui.btn}`}
                  >
                    {fx.label}
                  </button>
                ))}
              </div>
              {(proCanvas.ambientFx || 'none') !== 'none' && (
                <input type="range" min={15} max={100} value={proCanvas.ambientStrength ?? 65} onChange={(e) => pushCanvasCommit({ ...proCanvas, ambientStrength: Number(e.target.value) }, { recordUndo: false })} className="w-full accent-sky-500" />
              )}
            </div>

            {/* 슬라이드 전환 효과 6종 */}
            <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
              <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>SLIDE TRANSITION</span>
              <div className="grid grid-cols-2 gap-1">
                {SLIDE_TRANSITION_PRESETS.map((tr) => (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      pushCanvasCommit({ ...proCanvas, slideTransition: tr.id });
                      triggerMotionPreview('in');
                    }}
                    className={`h-7 px-2 rounded border text-[10.5px] font-bold truncate cursor-pointer ${(proCanvas.slideTransition || 'fade') === tr.id ? ui.btnActive : ui.btn}`}
                  >
                    {tr.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Readability 가독성 스크림 */}
            <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className={`font-bold uppercase ${ui.textMuted}`}>READABILITY SCRIM</span>
                <span className="font-bold text-sky-500">{proCanvas.readabilityStrength ?? 0}%</span>
              </div>
              <select
                value={proCanvas.readability || 'none'}
                onChange={(e) => pushCanvasCommit({ ...proCanvas, readability: e.target.value, readabilityStrength: e.target.value === 'none' ? 0 : Math.max(55, proCanvas.readabilityStrength || 72) })}
                className={`w-full h-8 px-2 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
              >
                {READABILITY_PRESETS.map((rp) => <option key={rp.id} value={rp.id}>{rp.label}</option>)}
              </select>
              {(proCanvas.readability || 'none') !== 'none' && (
                <input type="range" min={15} max={100} value={proCanvas.readabilityStrength ?? 72} onChange={(e) => pushCanvasCommit({ ...proCanvas, readabilityStrength: Number(e.target.value) }, { recordUndo: false })} className="w-full accent-sky-500" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // =====================================================================
  // 서브 렌더러 3: 하단 레이어 리스트
  // =====================================================================
  const renderLayersList = () => {
    const layers = [...(proCanvas.layers || [])].reverse();
    return (
      <div className="h-full flex flex-col overflow-hidden">
        <div className={`px-3 py-1.5 border-b flex items-center justify-between shrink-0 ${ui.border}`}>
          <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>
            LAYERS ({layers.length})
          </span>
          <button type="button" onClick={() => setShowAddMenu((v) => !v)} className="text-[10.5px] font-bold whitespace-nowrap cursor-pointer text-sky-500 hover:underline">
            + 추가
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.04]">
          {layers.map((ly) => {
            const sel = selectedLayerId === ly.id;
            const hasAnim = (ly.animIn && ly.animIn !== 'none') || (ly.animLoop && ly.animLoop !== 'none');
            return (
              <div
                key={ly.id}
                onClick={() => { setSelectedLayerId(ly.id); if (isDesktop) setRightTab('inspector'); }}
                className={`px-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer text-[11px] transition-colors ${sel ? ui.activeRow : ui.hoverRow}`}
              >
                <div className="min-w-0 flex items-center gap-1.5 flex-1">
                  <span className={`text-[9px] font-mono uppercase px-1 rounded border shrink-0 ${ui.border} ${ui.textMuted}`}>
                    {ly.type.slice(0, 3)}
                  </span>
                  <span className={`truncate font-semibold ${ly.hidden ? 'opacity-40 line-through' : ''}`}>
                    {ly.name || ly.text?.split('\n')[0] || ly.title || ly.type}
                  </span>
                  {hasAnim && <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" title="모션 적용됨" />}
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => reorderLayer(ly.id, 1)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" title="위로"><ChevronUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => reorderLayer(ly.id, -1)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" title="아래로"><ChevronDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => updateLayer(ly.id, { hidden: !ly.hidden })} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" title="숨김/표시">
                    {ly.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                  <button type="button" onClick={() => updateLayer(ly.id, { locked: !ly.locked })} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" title="잠금">
                    {ly.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className={`h-[100dvh] w-full flex flex-col overflow-hidden select-none font-sans antialiased ${ui.root}`}>
      <input
        ref={bgFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            const r = new FileReader();
            r.onload = () => {
              pushCanvasCommit({
                ...proCanvas,
                bgType: 'image',
                bgImage: String(r.result || ''),
                readability: proCanvas.readability === 'none' ? 'left_scrim' : proCanvas.readability,
                readabilityStrength: Math.max(60, proCanvas.readabilityStrength || 72)
              });
            };
            r.readAsDataURL(f);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={layerImgFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            const r = new FileReader();
            r.onload = () => addNewElement('image', { src: String(r.result || '') });
            r.readAsDataURL(f);
          }
          e.target.value = '';
        }}
      />

      {/* =============================================================== */}
      {/* 1. 상단 정밀 커맨드 바 */}
      {/* =============================================================== */}
      <header className={`shrink-0 h-11 px-2.5 sm:px-3.5 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <button type="button" onClick={onExitProStudio} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>표준 콘솔</span>
          </button>

          <span className={`hidden sm:inline-block text-[10px] font-mono font-black tracking-widest uppercase px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${ui.border} text-sky-500`}>
            PRO ULTRA
          </span>

          <select
            value={activeCue?.id || ''}
            onChange={(e) => {
              onSelectCue?.(e.target.value);
              setActiveSlideIdx(0);
            }}
            className={`h-7 px-2 rounded-md border text-[11.5px] font-bold outline-none min-w-0 max-w-[140px] sm:max-w-[200px] truncate ${ui.input}`}
          >
            {(cues || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>

        {isDesktop && (
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => onStepSlide?.(-1)} className={`h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`} title="이전 슬라이드"><ChevronLeft className="w-3.5 h-3.5" /></button>
            <button type="button" onClick={() => onStepSlide?.(1)} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}>
              <span>NEXT</span><ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className={`w-px h-4 mx-1 ${isDark ? 'bg-white/10' : 'bg-slate-900/10'}`} />
            <button type="button" onClick={onClearAll} className={`h-7 px-2.5 rounded-md border text-[10.5px] font-mono font-bold whitespace-nowrap cursor-pointer ${ui.dangerBtn}`}>CLEAR ALL</button>
            <button type="button" onClick={() => onToggleMode?.('clear')} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${liveState?.mode === 'clear' ? ui.btnActive : ui.btn}`}>Slide</button>
            <button type="button" onClick={() => onToggleMode?.('logo')} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${liveState?.mode === 'logo' ? ui.btnActive : ui.btn}`}>To Logo</button>
          </div>
        )}

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={cycleReadability}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${(proCanvas.readability || 'none') !== 'none' ? ui.btnActive : ui.btn}`}
            title="배경 위 가독성 스크림 1클릭 최적화"
          >
            <Sliders className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Readability</span>
            <span className="text-[9.5px] font-mono opacity-75">{curReadabilityMeta.short}</span>
          </button>

          {isDesktop && (
            <button type="button" onClick={() => setEditAsTextMode((v) => !v)} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold whitespace-nowrap cursor-pointer ${editAsTextMode ? ui.btnActive : ui.btn}`}>
              Edit as text
            </button>
          )}

          {/* 카테고리화 + Add 메가 메뉴 */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${showAddMenu ? ui.accentBtn : ui.btn}`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add</span>
            </button>

            {showAddMenu && (
              <div className={`absolute right-0 top-9 z-[120] w-[360px] max-w-[92vw] rounded-xl border shadow-2xl p-2.5 space-y-2.5 ${ui.chrome} ${ui.borderStrong}`}>
                <div>
                  <span className={`text-[9.5px] font-mono font-bold uppercase px-1 block mb-1 ${ui.textMuted}`}>TEXT &amp; KINETIC TYPOGRAPHY</span>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: 'headline', label: '대형 헤드라인', icon: Type },
                      { id: 'kinetic', label: '움직이는 글자 (순환)', icon: Sparkles },
                      { id: 'eyebrow', label: '아이브로우 소제목', icon: Type },
                      { id: 'body', label: '본문 · 안내 문구', icon: FileText },
                      { id: 'pill', label: '알약형 CTA 버튼', icon: Square }
                    ].map((opt) => {
                      const IC = opt.icon;
                      return (
                        <button key={opt.id} type="button" onClick={() => addNewElement(opt.id)} className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 text-left cursor-pointer ${ui.hoverRow}`}>
                          <IC className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`pt-2 border-t ${ui.border}`}>
                  <span className={`text-[9.5px] font-mono font-bold uppercase px-1 block mb-1 ${ui.textMuted}`}>BROADCAST &amp; SMART WIDGETS</span>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: 'lowerThird', label: '방송 로어서드 캡션', icon: Tv },
                      { id: 'ticker', label: '흐르는 공지 티커', icon: Radio },
                      { id: 'timer', label: '카운트다운 · 시계', icon: Clock },
                      { id: 'scripture', label: '이중언어 성경 블록', icon: FileText },
                      { id: 'qr', label: '오프라인 QR 코드', icon: QrCode }
                    ].map((opt) => {
                      const IC = opt.icon;
                      return (
                        <button key={opt.id} type="button" onClick={() => addNewElement(opt.id)} className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 text-left cursor-pointer ${ui.hoverRow}`}>
                          <IC className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`pt-2 border-t ${ui.border}`}>
                  <span className={`text-[9.5px] font-mono font-bold uppercase px-1 block mb-1 ${ui.textMuted}`}>SHAPES · VECTORS · MEDIA</span>
                  <div className="grid grid-cols-2 gap-1">
                    {[
                      { id: 'shape', label: '프로 도형 (14종)', icon: Shapes },
                      { id: 'vector', label: '벡터 일러스트 (20종)', icon: Sparkles },
                      { id: 'card', label: '글래스 패널 카드', icon: Layers },
                      { id: 'divider', label: '강조 구분선', icon: Minus },
                      { id: 'logo', label: '해성교회 로고', icon: Tv }
                    ].map((opt) => {
                      const IC = opt.icon;
                      return (
                        <button key={opt.id} type="button" onClick={() => addNewElement(opt.id)} className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 text-left cursor-pointer ${ui.hoverRow}`}>
                          <IC className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                    <button type="button" onClick={() => { setShowAddMenu(false); layerImgFileRef.current?.click(); }} className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 text-left cursor-pointer ${ui.hoverRow}`}>
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">사진 파일 첨부</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {isDesktop && (
            <>
              <button type="button" onClick={() => setDrawerOverlay((d) => (d === 'templates' ? '' : 'templates'))} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${drawerOverlay === 'templates' ? ui.btnActive : ui.btn}`}>
                <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                <span>템플릿 ({PRO_TEMPLATES.length})</span>
              </button>
              <button type="button" onClick={() => setDrawerOverlay((d) => (d === 'autocopy' ? '' : 'autocopy'))} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${drawerOverlay === 'autocopy' ? ui.accentBtn : ui.btn}`}>
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span>카피 조판</span>
              </button>
            </>
          )}

          <button type="button" onClick={() => setThemePref((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'light' : 'system'))} className={`h-7 px-2 rounded-md border text-[10px] font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}>
            {isDark ? <Moon className="w-3 h-3 text-sky-400" /> : <Sun className="w-3 h-3 text-amber-500" />}
            <span className="hidden sm:inline">{themePref === 'system' ? 'AUTO' : themePref === 'dark' ? 'DARK' : 'LIGHT'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeCue) onGoLiveSlide?.(activeCue.id, activeSlideIdx);
              notify?.('현재 디자인 슬라이드를 실시간 송출창에 반영했습니다.');
            }}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-black whitespace-nowrap cursor-pointer ${ui.accentBtn}`}
          >
            LIVE
          </button>
        </div>
      </header>

      {/* =============================================================== */}
      {/* 2. 메인 프로 워크스페이스 */}
      {/* =============================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {(!isDesktop && mobileTab !== 'canvas') ? null : (
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* 컨텍스트 인라인 리본 (Undo/Redo · 빠른 타이포 · 모션 재생 · 안전영역) */}
            <div className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.panel} ${ui.border}`}>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" disabled={!undoStack.length} onClick={handleUndo} className={`h-6 px-1.5 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="실행취소 (Ctrl+Z)">
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button type="button" disabled={!redoStack.length} onClick={handleRedo} className={`h-6 px-1.5 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="다시실행 (Ctrl+Y)">
                  <RotateCw className="w-3 h-3" />
                </button>

                {selectedLayer && ['eyebrow', 'headline', 'body', 'pill'].includes(selectedLayer.type) && (
                  <>
                    <select value={selectedLayer.fontId || 'pretendard'} onChange={(e) => updateLayer(selectedLayer.id, { fontId: e.target.value })} className={`h-6 px-1.5 rounded border text-[10.5px] font-bold outline-none ${ui.input}`}>
                      {FONT_OPTIONS_V5.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                    </select>
                    <input type="number" min={14} max={150} value={selectedLayer.fontSize || 36} onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })} className={`w-13 h-6 px-1 rounded border text-[11px] font-mono text-center outline-none ${ui.input}`} />
                    <input type="color" value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value, textGradient: '' }, false)} className="w-6 h-6 bg-transparent border-0 cursor-pointer shrink-0" title="글자색" />
                  </>
                )}

                <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/10' : 'bg-slate-900/10'}`} />
                <button
                  type="button"
                  onClick={() => triggerMotionPreview('in')}
                  className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.accentBtn}`}
                  title="현재 슬라이드 모든 진입·글자 애니메이션 즉시 재생"
                >
                  <Play className="w-2.5 h-2.5 fill-current" /> 모션 재생
                </button>
                <button
                  type="button"
                  onClick={() => triggerMotionPreview('out')}
                  className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${animPhase === 'out' ? ui.btnActive : ui.btn}`}
                  title="퇴장(페이드 아웃/글자 들어가기) 모션 테스트"
                >
                  퇴장 테스트
                </button>
                <button
                  type="button"
                  onClick={() => setShowSafeArea((v) => !v)}
                  className={`h-6 px-2 rounded border text-[10px] font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${showSafeArea ? ui.btnActive : ui.btn}`}
                  title="방송국 안전영역 (Title Safe 90% + 3x3 황금비율 그리드)"
                >
                  <Grid className="w-3 h-3" /> SAFE
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[10.5px]">
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer whitespace-nowrap">
                  <input type="checkbox" checked={autoLiveSync} onChange={(e) => setAutoLiveSync(e.target.checked)} className="accent-sky-500" />
                  <span className={ui.textMuted}>실시간 송출 연동</span>
                </label>
                {isDesktop && (
                  <button type="button" onClick={() => setBottomDockOpen((v) => !v)} className={`h-6 px-2 rounded border text-[10px] font-mono font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>
                    {bottomDockOpen ? 'DOCK 숨김' : 'LAYERS · NOTES'}
                  </button>
                )}
              </div>
            </div>

            {/* 중앙 16:9 인터랙티브 캔버스 OR Edit as text */}
            <div className={`flex-1 min-h-[210px] p-3 sm:p-5 overflow-hidden relative ${ui.stageWell}`}>
              {editAsTextMode ? (
                <div className={`max-w-2xl mx-auto h-full rounded-xl border p-4 overflow-y-auto space-y-3 ${ui.chrome} ${ui.border}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold">텍스트 일괄 편집 (Edit as text)</span>
                    <button type="button" onClick={() => setEditAsTextMode(false)} className={`h-7 px-3 rounded-md border text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>캔버스로 돌아가기</button>
                  </div>
                  {(proCanvas.layers || [])
                    .filter((l) => ['eyebrow', 'headline', 'body', 'pill', 'ticker'].includes(l.type))
                    .map((l) => (
                      <label key={l.id} className="block space-y-1">
                        <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>{l.name || l.type}</span>
                        <textarea rows={l.type === 'headline' || l.type === 'body' ? 3 : 1} value={l.text || ''} onChange={(e) => updateLayer(l.id, { text: e.target.value }, false)} className={`w-full p-2.5 rounded-lg border text-[16px] md:text-[13px] outline-none resize-none leading-relaxed ${ui.input}`} />
                      </label>
                    ))}
                </div>
              ) : (
                <ProScaledStageBox stageOuterRef={stageRef}>
                  <ProSlideRenderer
                    proCanvas={proCanvas}
                    wordmarkSrc={wordmarkSrc}
                    selectedLayerId={selectedLayerId}
                    editingLayerId={editingLayerId}
                    onSelectLayer={(id) => {
                      setSelectedLayerId(id);
                      if (id && isDesktop) setRightTab('inspector');
                    }}
                    onStartDragLayer={startDragLayer}
                    onStartResizeLayer={startResizeLayer}
                    onStartInlineEdit={(id) => setEditingLayerId(id)}
                    onInlineTextChange={(id, val) => updateLayer(id, { text: val }, false)}
                    onEndInlineEdit={() => setEditingLayerId('')}
                    snapGuides={snapGuides}
                    showSafeArea={showSafeArea}
                    animReplayKey={animReplayKey}
                    animPhase={animPhase}
                  />
                </ProScaledStageBox>
              )}
            </div>

            {/* 가로 비주얼 필름스트립 */}
            <div className={`shrink-0 border-t px-3 py-2 flex items-center gap-2 overflow-x-auto no-sb ${ui.chrome} ${ui.border}`}>
              {slides.map((sl, idx) => {
                const isCur = idx === activeSlideIdx;
                const isOnAir = liveState?.cueId === activeCue?.id && liveState?.slideIdx === idx && liveState?.mode === 'live';
                const thumbCanvas = ensureSlideProCanvas(sl, baseStyle);
                return (
                  <div
                    key={sl.id || idx}
                    onClick={() => {
                      setActiveSlideIdx(idx);
                      if (autoLiveSync && activeCue) onGoLiveSlide?.(activeCue.id, idx);
                    }}
                    className={`group relative shrink-0 w-28 sm:w-32 aspect-video rounded-md overflow-hidden border-2 cursor-pointer transition-all ${
                      isCur ? 'border-sky-400 ring-1 ring-sky-400/50' : `${ui.borderStrong} opacity-80 hover:opacity-100`
                    }`}
                  >
                    <ProSlideRenderer proCanvas={thumbCanvas} wordmarkSrc={wordmarkSrc} isMini />
                    <span className="absolute top-1 left-1 px-1 rounded bg-black/75 text-white text-[9px] font-mono font-bold">{idx + 1}</span>
                    {isOnAir && <span className="absolute top-1 right-1 px-1 rounded bg-rose-600 text-white text-[8px] font-mono font-bold">LIVE</span>}
                    <div className="absolute bottom-1 right-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={() => onDuplicateSlide?.(activeCue.id, idx)} className="p-0.5 rounded bg-black/80 text-white cursor-pointer"><Copy className="w-2.5 h-2.5" /></button>
                      {slides.length > 1 && (
                        <button type="button" onClick={() => onDeleteSlide?.(activeCue.id, idx)} className="p-0.5 rounded bg-black/80 text-rose-400 cursor-pointer"><Trash2 className="w-2.5 h-2.5" /></button>
                      )}
                    </div>
                  </div>
                );
              })}

              <button type="button" onClick={() => setDrawerOverlay('templates')} className={`shrink-0 w-28 sm:w-32 aspect-video rounded-md border border-dashed flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                <Plus className="w-4 h-4 text-sky-500" />
                <span>템플릿 슬라이드</span>
              </button>
            </div>

            {/* 데스크톱 하단 3단 프로 독 */}
            {isDesktop && bottomDockOpen && (
              <div className={`shrink-0 h-[172px] border-t grid grid-cols-12 divide-x overflow-hidden ${ui.panel} ${ui.border} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
                <div className="col-span-4 h-full overflow-hidden">{renderLayersList()}</div>

                <div className="col-span-4 h-full flex flex-col overflow-hidden">
                  <div className={`px-3 py-1.5 border-b flex items-center justify-between shrink-0 ${ui.border}`}>
                    <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>NOTES / STAGE DISPLAY</span>
                    <span className="text-[9.5px] font-mono text-emerald-500 font-bold">STAGE SYNC</span>
                  </div>
                  <textarea
                    value={notesText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNotesText(val);
                      pushCanvasCommit(proCanvas, { recordUndo: false, notes: val });
                    }}
                    placeholder="강단 프롬프터(Stage Display)에만 표시되는 인도자·설교자 메모를 입력하세요..."
                    className={`flex-1 w-full p-2.5 bg-transparent text-[12px] outline-none resize-none leading-relaxed ${isDark ? 'text-slate-200 placeholder:text-white/25' : 'text-slate-800 placeholder:text-slate-400'}`}
                  />
                </div>

                <div className="col-span-4 h-full flex flex-col overflow-hidden">
                  <div className={`px-3 py-1.5 border-b flex items-center justify-between shrink-0 ${ui.border}`}>
                    <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>CHORDS</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => { const next = transposeChordChart(chordsText, -1); setChordsText(next); pushCanvasCommit(proCanvas, { recordUndo: false, chords: next }); }} className={`h-5 px-1.5 rounded border text-[9.5px] font-mono font-bold cursor-pointer ${ui.btn}`}>-1 Key</button>
                      <button type="button" onClick={() => { const next = transposeChordChart(chordsText, 1); setChordsText(next); pushCanvasCommit(proCanvas, { recordUndo: false, chords: next }); }} className={`h-5 px-1.5 rounded border text-[9.5px] font-mono font-bold cursor-pointer ${ui.btn}`}>+1 Key</button>
                    </div>
                  </div>
                  <textarea
                    value={chordsText}
                    onChange={(e) => {
                      const val = e.target.value;
                      setChordsText(val);
                      pushCanvasCommit(proCanvas, { recordUndo: false, chords: val });
                    }}
                    placeholder="찬양 코드 진행 입력 (예: G  D/F#  Em7  C2)"
                    className={`flex-1 w-full p-2.5 bg-transparent font-mono text-[12px] outline-none resize-none leading-relaxed ${isDark ? 'text-amber-300/90 placeholder:text-white/25' : 'text-amber-800 placeholder:text-slate-400'}`}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 데스크톱 우측 레일: OUTPUTS <-> 4탭 INSPECTOR */}
        {isDesktop && (
          <aside className={`w-[312px] shrink-0 border-l flex flex-col overflow-hidden ${ui.chrome} ${ui.border}`}>
            <div className={`shrink-0 h-9 px-2 border-b grid grid-cols-2 gap-1 items-center ${ui.border}`}>
              <button type="button" onClick={() => setRightTab('outputs')} className={`h-6.5 py-1 rounded text-[10.5px] font-mono font-bold uppercase tracking-wider cursor-pointer ${rightTab === 'outputs' ? ui.btnActive : ui.textMuted}`}>
                OUTPUTS
              </button>
              <button type="button" onClick={() => setRightTab('inspector')} className={`h-6.5 py-1 rounded text-[10.5px] font-mono font-bold uppercase tracking-wider cursor-pointer ${rightTab === 'inspector' ? ui.btnActive : ui.textMuted}`}>
                INSPECTOR
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {rightTab === 'outputs' ? renderOutputsWall() : renderInspectorPanel()}
            </div>
          </aside>
        )}

        {/* 모바일 전용 3개 서브 탭 */}
        {!isDesktop && mobileTab === 'layers' && (
          <div className={`flex-1 min-h-0 overflow-y-auto divide-y ${ui.panel} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
            <div className="h-[200px]">{renderLayersList()}</div>
            <div className="min-h-[460px]">{renderInspectorPanel()}</div>
          </div>
        )}

        {!isDesktop && mobileTab === 'outputs' && (
          <div className={`flex-1 min-h-0 overflow-y-auto ${ui.panel}`}>{renderOutputsWall()}</div>
        )}

        {/* 에이전시 템플릿 (21종) & 카피 자동 조판 드로어 */}
        {((!isDesktop && mobileTab === 'templates') || (isDesktop && drawerOverlay)) && (
          <div
            onClick={() => isDesktop && setDrawerOverlay('')}
            className={isDesktop ? 'fixed inset-0 z-[140] bg-black/60 backdrop-blur-xs flex justify-end' : `flex-1 min-h-0 flex flex-col overflow-hidden ${ui.panel}`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={isDesktop ? `w-full max-w-[560px] h-full border-l flex flex-col shadow-2xl ${ui.chrome} ${ui.borderStrong}` : 'flex-1 min-h-0 flex flex-col overflow-hidden'}
            >
              <div className={`shrink-0 px-4 py-3 border-b flex items-center justify-between gap-2 ${ui.border}`}>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => setDrawerOverlay('templates')} className={`h-7 px-3 rounded-md border text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${drawerOverlay !== 'autocopy' ? ui.btnActive : ui.btn}`}>
                    에이전시 템플릿 ({PRO_TEMPLATES.length})
                  </button>
                  <button type="button" onClick={() => setDrawerOverlay('autocopy')} className={`h-7 px-3 rounded-md border text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${drawerOverlay === 'autocopy' ? ui.btnActive : ui.btn}`}>
                    광고 카피 · 설교 자동 조판
                  </button>
                </div>
                {isDesktop && (
                  <button type="button" onClick={() => setDrawerOverlay('')} className={`w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`}>
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {drawerOverlay === 'autocopy' ? (
                <form onSubmit={handleGenerateAutoDeck} className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => setAutoMode('event')} className={`h-8 rounded-md border text-[11.5px] font-bold cursor-pointer ${autoMode === 'event' ? ui.btnActive : ui.btn}`}>행사 · 광고 포스터 시리즈</button>
                    <button type="button" onClick={() => setAutoMode('sermon')} className={`h-8 rounded-md border text-[11.5px] font-bold cursor-pointer ${autoMode === 'sermon' ? ui.btnActive : ui.btn}`}>설교 대지 · 말씀 시리즈</button>
                  </div>
                  <div className="space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>DESIGN SYSTEM</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(AUTO_DECK_THEMES).map(([tid, meta]) => (
                        <button key={tid} type="button" onClick={() => setAutoTheme(tid)} className={`h-8 px-2.5 rounded-md border text-[11px] font-bold flex items-center gap-2 cursor-pointer ${autoTheme === tid ? ui.btnActive : ui.btn}`}>
                          <span className="w-3 h-3 rounded-full shrink-0 border border-black/20" style={{ background: meta.bgGradient }} />
                          <span className="truncate">{meta.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>EYEBROW</span>
                    <input type="text" value={autoEyebrow} onChange={(e) => setAutoEyebrow(e.target.value)} className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>HEADLINE</span>
                    <textarea rows={2} value={autoHeadline} onChange={(e) => setAutoHeadline(e.target.value)} className={`w-full p-2.5 rounded-md border text-[16px] md:text-[12.5px] font-bold outline-none resize-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>CTA PILL</span>
                    <input type="text" value={autoCta} onChange={(e) => setAutoCta(e.target.value)} className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>SUBCOPY</span>
                    <textarea rows={2} value={autoSubcopy} onChange={(e) => setAutoSubcopy(e.target.value)} className={`w-full p-2.5 rounded-md border text-[16px] md:text-[12px] outline-none resize-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>QR LINK (선택)</span>
                    <input type="text" value={autoQrUrl} onChange={(e) => setAutoQrUrl(e.target.value)} placeholder="https://..." className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>추가 대지 · 안내 항목 (줄바꿈당 1슬라이드)</span>
                    <textarea rows={3} value={autoPointsRaw} onChange={(e) => setAutoPointsRaw(e.target.value)} placeholder={'하나님의 시선으로 오늘을 바라보라\n약속의 말씀을 붙들고 순종하라\n공동체와 함께 감사를 나누라'} className={`w-full p-2.5 rounded-md border text-[16px] md:text-[12px] outline-none resize-none ${ui.input}`} />
                  </label>
                  <button type="submit" className={`w-full h-10 rounded-lg border text-[12.5px] font-black cursor-pointer ${ui.accentBtn}`}>
                    프로 시리즈 슬라이드 자동 조판 · 큐시트 추가
                  </button>
                </form>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className={`px-4 py-2 border-b flex items-center gap-1 overflow-x-auto no-sb shrink-0 ${ui.border}`}>
                    {templateCategories.map((cat) => (
                      <button key={cat} type="button" onClick={() => setTemplateCat(cat)} className={`h-6.5 px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border ${templateCat === cat ? ui.btnActive : ui.btn}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredTemplates.map((tpl) => {
                      const previewCanvas = tpl.build();
                      return (
                        <div key={tpl.id} className={`rounded-lg border overflow-hidden flex flex-col ${ui.panel} ${ui.border}`}>
                          <div className="w-full aspect-video relative overflow-hidden bg-black">
                            <ProSlideRenderer proCanvas={previewCanvas} wordmarkSrc={wordmarkSrc} isMini />
                          </div>
                          <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="text-[12px] font-bold leading-snug">{tpl.name}</div>
                              <div className={`text-[10.5px] mt-0.5 leading-snug ${ui.textMuted}`}>{tpl.desc}</div>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 pt-1">
                              <button type="button" onClick={() => applyTemplateToCurrentSlide(tpl, false)} className={`h-7 rounded border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>현재 슬라이드 적용</button>
                              <button type="button" onClick={() => applyTemplateToCurrentSlide(tpl, true)} className={`h-7 rounded border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>+ 새 슬라이드</button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 모바일 전용 하단 네비게이션 */}
      {!isDesktop && (
        <nav className={`shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 ${ui.chrome} ${ui.border}`}>
          {[
            { id: 'canvas', label: '캔버스', icon: Monitor },
            { id: 'layers', label: '레이어·속성', icon: Layers },
            { id: 'templates', label: '템플릿·카피', icon: LayoutTemplate },
            { id: 'outputs', label: '멀티 출력', icon: Radio }
          ].map((tb) => {
            const IC = tb.icon;
            const act = mobileTab === tb.id;
            return (
              <button key={tb.id} type="button" onClick={() => setMobileTab(tb.id)} className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${act ? ui.btnActive : ui.textMuted}`}>
                <IC className="w-4 h-4" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
