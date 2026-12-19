// src/components/WorshipProStudio.js
// 해성교회 예배 자막·송출 Pro Studio (Churchfront Screens + Figma + Canva 융합 전문가 모드)
// - 탈-박스 헤어라인 글로벌 SaaS 아키텍처 (이모지 0% · AI 스러움 0% · 밤티 0%)
// - 다크 / 라이트 / 시스템 자동(iPhone 다크모드 완벽 대응 · safe-area-inset · iOS 16px 줌 방지)
// - 직접 드래그·리사이즈·마그네틱 스냅·더블클릭 인라인 편집·Edit as text·Readability 1클릭 스크림
// - 하단 필름스트립 + 3단 독(LAYERS · NOTES/STAGE · CHORDS) + 우측 OUTPUTS 멀티스크린(Side / Center LED / Stage / OBS)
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
  Copy,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  Monitor,
  Moon,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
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
  AUTO_DECK_THEMES,
  PRO_TEMPLATES,
  PRO_VECTORS,
  READABILITY_PRESETS,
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
    layers
  };
}

// 1920x1080 정밀 스케일 캔버스 컨테이너 (ResizeObserver 기반 · 모든 화면에서 선명)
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
// 메인 컴포넌트: WorshipProStudio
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

  // 반응형 뷰포트 폭 감지 (PC / iPad / iPhone 완벽 분기)
  const [vw, setVw] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    const onR = () => setVw(window.innerWidth);
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);
  const isDesktop = vw >= 1080;

  // 현재 작업 대상 슬라이드 인덱스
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

  // 편집 중인 ProCanvas 상태 + Undo 히스토리 (30단계)
  const [proCanvas, setProCanvas] = useState(() => ensureSlideProCanvas(currentSlide, baseStyle));
  const [notesText, setNotesText] = useState(() => currentSlide?.notes || '');
  const [chordsText, setChordsText] = useState(() => currentSlide?.chords || 'Key G\nG  D/F#  Em7  C2\nG  D     C2   G');
  const [undoStack, setUndoStack] = useState([]);
  const [selectedLayerId, setSelectedLayerId] = useState('');
  const [editingLayerId, setEditingLayerId] = useState('');
  const [snapGuides, setSnapGuides] = useState({ v: null, h: null });

  // 스튜디오 UI 상태
  const [editAsTextMode, setEditAsTextMode] = useState(false);
  const [rightTab, setRightTab] = useState('outputs'); // 'outputs' | 'inspector'
  const [mobileTab, setMobileTab] = useState('canvas'); // 'canvas' | 'layers' | 'templates' | 'outputs'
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
  }, [slideKey]);

  // 변경 사항을 상위 큐시트 + 라이브 송출에 반영
  const pushCanvasCommit = useCallback(
    (nextCanvas, opts = {}) => {
      if (!activeCue || !currentSlide) return;
      if (opts.recordUndo !== false) {
        setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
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
    setUndoStack(rest);
    pushCanvasCommit(prevCanvas, { recordUndo: false });
    notify?.('이전 작업으로 되돌렸습니다.');
  }, [undoStack, pushCanvasCommit, notify]);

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
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= list.length) return;
      const [moved] = list.splice(idx, 1);
      list.splice(target, 0, moved);
      pushCanvasCommit({ ...proCanvas, layers: list });
    },
    [proCanvas, pushCanvasCommit]
  );

  // 키보드 정밀 제어 (Undo, Delete, Duplicate, Arrow Nudge)
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingLayerId) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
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
  }, [editingLayerId, selectedLayerId, selectedLayer, handleUndo, duplicateLayer, deleteLayer, updateLayer]);

  // 직접 드래그 & 코너 리사이즈 포인터 엔진 (마우스 + iPad/iPhone 터치 완벽 지원)
  const startDragLayer = (e, layer) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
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

  const startResizeLayer = (e, layer) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setUndoStack((prev) => [proCanvas, ...prev.slice(0, 29)]);
    dragRef.current = {
      mode: 'resize',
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
        // Figma 마그네틱 스냅 (중앙 50% · 좌측 마진 7% · 8%)
        if (Math.abs(centerX - 50) < 1.3) { nx = 50 - d.initW / 2; gv = 50; }
        else if (Math.abs(nx - 7) < 1.0) { nx = 7; gv = 7; }
        if (Math.abs(centerY - 50) < 1.3) { ny = 50 - d.initH / 2; gh = 50; }
        setSnapGuides({ v: gv, h: gh });

        setProCanvas((prev) => ({
          ...prev,
          layers: (prev.layers || []).map((l) =>
            l.id === d.layerId ? { ...l, x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) } : l
          )
        }));
      } else if (d.mode === 'resize') {
        const nw = Math.max(4, Math.min(98, d.initW + dxPct));
        const nh = Math.max(0.4, Math.min(96, d.initH + dyPct));
        setProCanvas((prev) => ({
          ...prev,
          layers: (prev.layers || []).map((l) =>
            l.id === d.layerId ? { ...l, w: Number(nw.toFixed(2)), h: Number(nh.toFixed(2)) } : l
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

  // 새 요소 추가 (+ Add)
  const addNewElement = (kind, extra = {}) => {
    const presets = {
      eyebrow: {
        type: 'eyebrow', name: '아이브로우 라벨', text: 'HAESUNG WORSHIP SERIES',
        x: 8, y: 18, w: 50, h: 5, fontSize: 21, fontId: 'pretendard', fontWeight: 800,
        letterSpacing: 0.18, color: '#38BDF8', align: 'left'
      },
      headline: {
        type: 'headline', name: '대형 헤드라인', text: '핵심 카피를 입력하세요',
        x: 8, y: 30, w: 68, h: 20, fontSize: 76, fontId: 'pretendard', fontWeight: 900,
        letterSpacing: -0.03, lineHeight: 1.15, color: '#FFFFFF', align: 'left', shadow: true
      },
      body: {
        type: 'body', name: '본문 설명', text: '일시 · 장소 · 안내 문구를 간결하게 입력하세요.',
        x: 8, y: 66, w: 58, h: 12, fontSize: 25, fontId: 'pretendard', fontWeight: 500,
        lineHeight: 1.5, color: 'rgba(255,255,255,0.82)', align: 'left'
      },
      pill: {
        type: 'pill', name: 'CTA 알약 버튼', text: '지금 바로 참여하기',
        x: 8, y: 54, w: 38, h: 7.5, fontSize: 23, fontId: 'pretendard', fontWeight: 800,
        fill: '#0EA5E9', color: '#FFFFFF', radius: 999, align: 'center'
      },
      card: {
        type: 'card', name: '글래스 카드',
        x: 62, y: 20, w: 30, h: 58, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', radius: 24, blur: 14
      },
      divider: {
        type: 'divider', name: '강조 라인',
        x: 8, y: 26, w: 12, h: 0.5, fill: '#38BDF8'
      },
      vector: {
        type: 'vector', name: '벡터 일러스트', vectorId: extra.vectorId || 'cross_minimal',
        x: 72, y: 16, w: 18, h: 28, color: '#FFFFFF', strokeWidth: 2.5, opacity: 0.35
      },
      qr: {
        type: 'qr', name: 'QR 스캔 코드',
        qrValue: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?invite=christmas` : 'https://haesung.church',
        caption: '카메라로 스캔하세요',
        x: 70, y: 26, w: 19, h: 38, fg: '#0F172A', bg: '#FFFFFF', captionColor: '#FDE68A'
      },
      logo: {
        type: 'logo', name: '해성교회 로고',
        x: 77, y: 82, w: 16, h: 9, invert: true, opacity: 0.85
      },
      image: {
        type: 'image', name: '첨부 이미지', src: extra.src || '',
        x: 56, y: 18, w: 36, h: 64, radius: 20, opacity: 1
      }
    };

    const spec = presets[kind];
    if (!spec) return;
    const item = { id: mkLayerId(), opacity: 1, rotate: 0, locked: false, hidden: false, ...spec };
    const next = { ...proCanvas, layers: [...(proCanvas.layers || []), item] };
    pushCanvasCommit(next);
    setSelectedLayerId(item.id);
    setRightTab('inspector');
    setShowAddMenu(false);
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
        ['headline', 'body'].includes(l.type) ? { ...l, shadow: nextId !== 'none' } : l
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

  // 디자인 토큰 (탈-박스 헤어라인 · Linear/Figma/Apple Pro 스타일 · 다크/라이트 완전 분리)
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

  const templateCategories = ['전체', '광고·행사', '환영·QR', '설교·말씀', '헌금·소식', '유치부·다음세대', '찬양·경배'];
  const filteredTemplates = templateCat === '전체'
    ? PRO_TEMPLATES
    : PRO_TEMPLATES.filter((t) => t.category === templateCat);

  const curReadabilityMeta = READABILITY_PRESETS.find((r) => r.id === (proCanvas.readability || 'none')) || READABILITY_PRESETS[0];

  // =====================================================================
  // 서브 렌더러: 우측 OUTPUTS 멀티 스크린 월 (Side / Center LED / Stage / OBS)
  // =====================================================================
  const renderOutputsWall = () => (
    <div className="p-3 space-y-3 overflow-y-auto h-full">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>OUTPUTS · LIVE SCREENS</span>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-500">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> LIVE
        </span>
      </div>

      {/* 1. Side Screens (메인 본당 송출) */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Side Screens (본당 메인)</span>
          <button
            type="button"
            onClick={() => onOpenWindow?.('audience')}
            className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
          >
            창 열기
          </button>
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

      {/* 2. Center LED (중앙 대형 스크린 독립 제어) */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Center LED (중앙 와이드)</span>
          <button
            type="button"
            onClick={() => onOpenWindow?.('center_led')}
            className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
          >
            창 열기
          </button>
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
              proCanvas={{ ...proCanvas, layers: (proCanvas.layers || []).filter((l) => l.type === 'vector') }}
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
              className={`h-6 rounded border text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                centerLedMode === m.id ? ui.btnActive : ui.btn
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Stage Display (강단 프롬프터) */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">Stage Display (강단)</span>
          <button
            type="button"
            onClick={() => onOpenWindow?.('stage')}
            className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
          >
            창 열기
          </button>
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

      {/* 4. OBS / Stream (방송 하단 자막) */}
      <div className={`border-b pb-3 space-y-1.5 ${ui.border}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold truncate">OBS Stream (방송 자막)</span>
          <button
            type="button"
            onClick={() => onOpenWindow?.('obs_lower')}
            className={`h-6 px-2 rounded border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
          >
            창 열기
          </button>
        </div>
        <div className="w-full h-14 rounded-md overflow-hidden border border-black/30 bg-[#0A2918] p-2 flex items-end">
          <div className="w-full px-2 py-1 rounded bg-black/85 border-l-2 border-sky-400 text-[9.5px] font-bold text-white truncate">
            {proCanvas.layers?.find((l) => l.type === 'headline')?.text?.split('\n')[0] || '하단 자막 미리보기'}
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
            <button
              key={mc.id}
              type="button"
              onClick={() => onApplyMacro?.(mc.id)}
              className={`h-7 px-2 rounded border text-[11px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}
            >
              {mc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // =====================================================================
  // 서브 렌더러: 우측 정밀 인스펙터 (선택 레이어 속성 + 캔버스 배경 & Readability)
  // =====================================================================
  const renderInspectorPanel = () => (
    <div className="p-3 space-y-4 overflow-y-auto h-full">
      {/* 선택 레이어 속성 */}
      {selectedLayer ? (
        <div className="space-y-3">
          <div className={`flex items-center justify-between pb-2 border-b ${ui.border}`}>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider truncate">
              {selectedLayer.name || selectedLayer.type}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button type="button" onClick={() => duplicateLayer(selectedLayer.id)} className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${ui.btn}`} title="복제">
                <Copy className="w-3 h-3" />
              </button>
              <button type="button" onClick={() => deleteLayer(selectedLayer.id)} className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${ui.dangerBtn}`} title="삭제">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* 텍스트 입력 (eyebrow / headline / body / pill) */}
          {['eyebrow', 'headline', 'body', 'pill'].includes(selectedLayer.type) && (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>TEXT COPY</span>
                <textarea
                  rows={selectedLayer.type === 'pill' || selectedLayer.type === 'eyebrow' ? 2 : 3}
                  value={selectedLayer.text || ''}
                  onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value }, false)}
                  className={`w-full p-2 rounded-md border text-[16px] md:text-[12px] outline-none resize-none leading-snug ${ui.input}`}
                />
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                <label className="space-y-1">
                  <span className={`text-[10px] font-mono font-bold ${ui.textMuted}`}>FONT</span>
                  <select
                    value={selectedLayer.fontId || 'pretendard'}
                    onChange={(e) => updateLayer(selectedLayer.id, { fontId: e.target.value })}
                    className={`w-full h-8 px-2 rounded-md border text-[11px] font-bold outline-none ${ui.input}`}
                  >
                    {FONT_OPTIONS_V5.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className={`text-[10px] font-mono font-bold ${ui.textMuted}`}>SIZE ({selectedLayer.fontSize}px)</span>
                  <input
                    type="range"
                    min={14}
                    max={140}
                    value={selectedLayer.fontSize || 36}
                    onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) }, false)}
                    className="w-full accent-sky-500 mt-1.5"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'left', icon: AlignLeft },
                  { id: 'center', icon: AlignCenter },
                  { id: 'right', icon: AlignRight }
                ].map((al) => {
                  const IC = al.icon;
                  return (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => updateLayer(selectedLayer.id, { align: al.id })}
                      className={`h-7 rounded border flex items-center justify-center cursor-pointer ${
                        (selectedLayer.align || 'left') === al.id ? ui.btnActive : ui.btn
                      }`}
                    >
                      <IC className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  <span>글자색</span>
                  <input type="color" value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'} onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                </label>
                {selectedLayer.type === 'pill' ? (
                  <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                    <span>버튼색</span>
                    <input type="color" value={selectedLayer.fill?.startsWith('#') ? selectedLayer.fill : '#0EA5E9'} onChange={(e) => updateLayer(selectedLayer.id, { fill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateLayer(selectedLayer.id, { shadow: !selectedLayer.shadow })}
                    className={`h-8 px-2 rounded-md border text-[11px] font-bold cursor-pointer ${selectedLayer.shadow ? ui.btnActive : ui.btn}`}
                  >
                    그림자 {selectedLayer.shadow ? 'ON' : 'OFF'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 벡터 일러스트 속성 */}
          {selectedLayer.type === 'vector' && (
            <div className="space-y-2">
              <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>VECTOR ASSET</span>
              <div className="grid grid-cols-2 gap-1">
                {PRO_VECTORS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => updateLayer(selectedLayer.id, { vectorId: v.id, name: v.label })}
                    className={`h-7 px-2 rounded border text-[10.5px] font-bold truncate text-left cursor-pointer ${
                      selectedLayer.vectorId === v.id ? ui.btnActive : ui.btn
                    }`}
                  >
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

          {/* QR 코드 속성 */}
          {selectedLayer.type === 'qr' && (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>QR TARGET URL / TEXT</span>
                <input
                  type="text"
                  value={selectedLayer.qrValue || ''}
                  onChange={(e) => updateLayer(selectedLayer.id, { qrValue: e.target.value }, false)}
                  placeholder="https://..."
                  className={`w-full h-8 px-2 rounded-md border text-[16px] md:text-[11.5px] font-mono outline-none ${ui.input}`}
                />
              </label>
              <label className="block space-y-1">
                <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>CAPTION</span>
                <input
                  type="text"
                  value={selectedLayer.caption || ''}
                  onChange={(e) => updateLayer(selectedLayer.id, { caption: e.target.value }, false)}
                  className={`w-full h-8 px-2 rounded-md border text-[16px] md:text-[11.5px] outline-none ${ui.input}`}
                />
              </label>
            </div>
          )}

          {/* 카드 / 구분선 / 로고 속성 */}
          {selectedLayer.type === 'card' && (
            <div className="grid grid-cols-2 gap-1.5">
              <label className="space-y-0.5">
                <span className={`text-[10px] font-mono ${ui.textMuted}`}>라운드 ({selectedLayer.radius ?? 22}px)</span>
                <input type="range" min={0} max={48} value={selectedLayer.radius ?? 22} onChange={(e) => updateLayer(selectedLayer.id, { radius: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
              </label>
              <label className="space-y-0.5">
                <span className={`text-[10px] font-mono ${ui.textMuted}`}>블러 ({selectedLayer.blur ?? 12}px)</span>
                <input type="range" min={0} max={28} value={selectedLayer.blur ?? 12} onChange={(e) => updateLayer(selectedLayer.id, { blur: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
              </label>
            </div>
          )}
          {selectedLayer.type === 'divider' && (
            <label className={`h-8 px-2 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
              <span>라인 색상</span>
              <input type="color" value={selectedLayer.fill || '#38BDF8'} onChange={(e) => updateLayer(selectedLayer.id, { fill: e.target.value }, false)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
            </label>
          )}
          {selectedLayer.type === 'logo' && (
            <button
              type="button"
              onClick={() => updateLayer(selectedLayer.id, { invert: !selectedLayer.invert })}
              className={`w-full h-8 rounded-md border text-[11px] font-bold cursor-pointer ${ui.btn}`}
            >
              로고 톤: {selectedLayer.invert ? '화이트 (어두운 배경용)' : '다크 (밝은 배경용)'}
            </button>
          )}

          {/* 공통 레이아웃 수치 (불투명도 · 회전) */}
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
              <input type="range" min={-45} max={45} value={selectedLayer.rotate || 0} onChange={(e) => updateLayer(selectedLayer.id, { rotate: Number(e.target.value) }, false)} className="w-full accent-sky-500" />
            </label>
          </div>
        </div>
      ) : (
        <div className={`py-4 text-[11.5px] ${ui.textMuted}`}>
          캔버스에서 요소를 클릭하면 세부 속성을 편집할 수 있습니다.
        </div>
      )}

      {/* 캔버스 배경 & Readability 스크림 섹션 */}
      <div className={`pt-3 border-t space-y-2.5 ${ui.border}`}>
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
              className={`h-7 rounded border text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                proCanvas.bgType === bt.id ? ui.btnActive : ui.btn
              }`}
            >
              {bt.label}
            </button>
          ))}
        </div>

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

        {proCanvas.bgType === 'solid' && (
          <label className={`h-8 px-2.5 rounded-md border flex items-center justify-between text-[11px] font-bold cursor-pointer ${ui.btn}`}>
            <span>배경 색상</span>
            <input type="color" value={proCanvas.bgColor || '#0B0F17'} onChange={(e) => pushCanvasCommit({ ...proCanvas, bgColor: e.target.value }, { recordUndo: false })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
          </label>
        )}

        {proCanvas.bgType === 'image' && (
          <button type="button" onClick={() => bgFileRef.current?.click()} className={`w-full h-8 rounded-md border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
            <Upload className="w-3.5 h-3.5" /> 배경 사진 교체
          </button>
        )}

        {/* Readability 가독성 스크림 상세 */}
        <div className="space-y-1.5 pt-1">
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
            <input
              type="range"
              min={15}
              max={100}
              value={proCanvas.readabilityStrength ?? 72}
              onChange={(e) => pushCanvasCommit({ ...proCanvas, readabilityStrength: Number(e.target.value) }, { recordUndo: false })}
              className="w-full accent-sky-500"
            />
          )}
        </div>
      </div>
    </div>
  );

  // =====================================================================
  // 서브 렌더러: 하단 3단 프로 독 (LAYERS | NOTES/STAGE | CHORDS)
  // =====================================================================
  const renderLayersList = () => {
    const layers = [...(proCanvas.layers || [])].reverse();
    return (
      <div className="h-full flex flex-col overflow-hidden">
        <div className={`px-3 py-1.5 border-b flex items-center justify-between shrink-0 ${ui.border}`}>
          <span className={`text-[10px] font-mono font-bold tracking-widest uppercase ${ui.textMuted}`}>
            LAYERS ({layers.length})
          </span>
          <button
            type="button"
            onClick={() => setShowAddMenu((v) => !v)}
            className={`text-[10.5px] font-bold whitespace-nowrap cursor-pointer text-sky-500 hover:underline`}
          >
            + 추가
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.04]">
          {layers.map((ly) => {
            const sel = selectedLayerId === ly.id;
            return (
              <div
                key={ly.id}
                onClick={() => { setSelectedLayerId(ly.id); if (isDesktop) setRightTab('inspector'); }}
                className={`px-2.5 py-1.5 flex items-center justify-between gap-1.5 cursor-pointer text-[11px] transition-colors ${
                  sel ? ui.activeRow : ui.hoverRow
                }`}
              >
                <div className="min-w-0 flex items-center gap-1.5 flex-1">
                  <span className={`text-[9px] font-mono uppercase px-1 rounded border shrink-0 ${ui.border} ${ui.textMuted}`}>
                    {ly.type.slice(0, 3)}
                  </span>
                  <span className={`truncate font-semibold ${ly.hidden ? 'opacity-40 line-through' : ''}`}>
                    {ly.name || ly.text?.split('\n')[0] || ly.type}
                  </span>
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
      {/* 1. 상단 정밀 커맨드 바 (Churchfront Screens · Linear 스타일 · 줄바꿈 0%) */}
      {/* =============================================================== */}
      <header className={`shrink-0 h-11 px-2.5 sm:px-3.5 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
        {/* 좌측: 표준 콘솔 복귀 + 현재 순서 선택 */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onExitProStudio}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>표준 콘솔</span>
          </button>

          <span className={`hidden sm:inline-block text-[10px] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${ui.border} ${ui.textMuted}`}>
            PRO STUDIO
          </span>

          <select
            value={activeCue?.id || ''}
            onChange={(e) => {
              onSelectCue?.(e.target.value);
              setActiveSlideIdx(0);
            }}
            className={`h-7 px-2 rounded-md border text-[11.5px] font-bold outline-none min-w-0 max-w-[150px] sm:max-w-[210px] truncate ${ui.input}`}
          >
            {(cues || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>

        {/* 중앙: 라이브 트랜스포트 + CLEAR ALL (데스크톱) */}
        {isDesktop && (
          <div className="flex items-center gap-1 shrink-0">
            <button type="button" onClick={() => onStepSlide?.(-1)} className={`h-7 w-7 rounded-md border flex items-center justify-center cursor-pointer ${ui.btn}`} title="이전 슬라이드">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => onStepSlide?.(1)} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}>
              <span>NEXT</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className={`w-px h-4 mx-1 ${isDark ? 'bg-white/10' : 'bg-slate-900/10'}`} />
            <button type="button" onClick={onClearAll} className={`h-7 px-2.5 rounded-md border text-[10.5px] font-mono font-bold whitespace-nowrap cursor-pointer ${ui.dangerBtn}`}>
              CLEAR ALL
            </button>
            <button type="button" onClick={() => onToggleMode?.('clear')} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${liveState?.mode === 'clear' ? ui.btnActive : ui.btn}`}>
              Slide
            </button>
            <button type="button" onClick={() => onToggleMode?.('logo')} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${liveState?.mode === 'logo' ? ui.btnActive : ui.btn}`}>
              To Logo
            </button>
          </div>
        )}

        {/* 우측: Readability · Edit as text · +Add · 템플릿 · 카피 자동조판 · 테마 */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={cycleReadability}
            className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              (proCanvas.readability || 'none') !== 'none' ? ui.btnActive : ui.btn
            }`}
            title="배경 위 가독성 스크림 1클릭 최적화"
          >
            <Sliders className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Readability</span>
            <span className="text-[9.5px] font-mono opacity-75">{curReadabilityMeta.short}</span>
          </button>

          {isDesktop && (
            <button
              type="button"
              onClick={() => setEditAsTextMode((v) => !v)}
              className={`h-7 px-2.5 rounded-md border text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                editAsTextMode ? ui.btnActive : ui.btn
              }`}
            >
              Edit as text
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                showAddMenu ? ui.accentBtn : ui.btn
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Add</span>
            </button>

            {showAddMenu && (
              <div className={`absolute right-0 top-9 z-[120] w-56 rounded-xl border shadow-2xl p-1.5 space-y-0.5 ${ui.chrome} ${ui.borderStrong}`}>
                {[
                  { id: 'eyebrow', label: '아이브로우 소제목', icon: Type },
                  { id: 'headline', label: '대형 헤드라인 타이틀', icon: Type },
                  { id: 'body', label: '본문 · 안내 문구', icon: FileText },
                  { id: 'pill', label: '알약형 CTA 버튼 (Pill)', icon: Square },
                  { id: 'card', label: '글래스 패널 카드', icon: Layers },
                  { id: 'divider', label: '강조 구분선 (Hairline)', icon: Minus },
                  { id: 'vector', label: '벡터 일러스트 (10종)', icon: Sparkles },
                  { id: 'qr', label: '오프라인 QR 스캔 코드', icon: QrCode },
                  { id: 'logo', label: '해성교회 공식 로고', icon: Tv }
                ].map((opt) => {
                  const IC = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => addNewElement(opt.id)}
                      className={`w-full px-2.5 py-2 rounded-lg text-[11.5px] font-semibold flex items-center gap-2 text-left cursor-pointer whitespace-nowrap ${ui.hoverRow}`}
                    >
                      <IC className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => { setShowAddMenu(false); layerImgFileRef.current?.click(); }}
                  className={`w-full px-2.5 py-2 rounded-lg text-[11.5px] font-semibold flex items-center gap-2 text-left cursor-pointer whitespace-nowrap ${ui.hoverRow}`}
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>사진 · 그래픽 파일 첨부</span>
                </button>
              </div>
            )}
          </div>

          {isDesktop && (
            <>
              <button
                type="button"
                onClick={() => setDrawerOverlay((d) => (d === 'templates' ? '' : 'templates'))}
                className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  drawerOverlay === 'templates' ? ui.btnActive : ui.btn
                }`}
              >
                <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />
                <span>템플릿</span>
              </button>
              <button
                type="button"
                onClick={() => setDrawerOverlay((d) => (d === 'autocopy' ? '' : 'autocopy'))}
                className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  drawerOverlay === 'autocopy' ? ui.accentBtn : ui.btn
                }`}
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" />
                <span>카피 조판</span>
              </button>
            </>
          )}

          {/* 다크 / 라이트 / 시스템(아이폰 다크모드 자동) 전환 */}
          <button
            type="button"
            onClick={() => setThemePref((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'light' : 'system'))}
            className={`h-7 px-2 rounded-md border text-[10px] font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btn}`}
            title="테마 모드: 시스템 자동(iPhone 다크모드) / 다크 / 라이트"
          >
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
      {/* 2. 메인 프로 워크스페이스 (데스크톱 2단 + 하단 3단 독 | 모바일 4탭) */}
      {/* =============================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* 좌측-중앙 핵심 스튜디오 영역 */}
        {(!isDesktop && mobileTab !== 'canvas') ? null : (
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* 컨텍스트 인라인 타이포 리본 (Churchfront / Figma 스타일) */}
            <div className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.panel} ${ui.border}`}>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!undoStack.length}
                  onClick={handleUndo}
                  className={`h-6 px-2 rounded border text-[10.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-35 ${ui.btn}`}
                >
                  <RotateCcw className="w-3 h-3" /> 실행취소
                </button>
                {selectedLayer && ['eyebrow', 'headline', 'body', 'pill'].includes(selectedLayer.type) && (
                  <>
                    <select
                      value={selectedLayer.fontId || 'pretendard'}
                      onChange={(e) => updateLayer(selectedLayer.id, { fontId: e.target.value })}
                      className={`h-6 px-1.5 rounded border text-[10.5px] font-bold outline-none ${ui.input}`}
                    >
                      {FONT_OPTIONS_V5.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                    </select>
                    <input
                      type="number"
                      min={14}
                      max={140}
                      value={selectedLayer.fontSize || 36}
                      onChange={(e) => updateLayer(selectedLayer.id, { fontSize: Number(e.target.value) })}
                      className={`w-14 h-6 px-1.5 rounded border text-[11px] font-mono text-center outline-none ${ui.input}`}
                    />
                    <input
                      type="color"
                      value={selectedLayer.color?.startsWith('#') ? selectedLayer.color : '#FFFFFF'}
                      onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value }, false)}
                      className="w-6 h-6 bg-transparent border-0 cursor-pointer shrink-0"
                      title="글자색"
                    />
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[10.5px]">
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer whitespace-nowrap">
                  <input type="checkbox" checked={autoLiveSync} onChange={(e) => setAutoLiveSync(e.target.checked)} className="accent-sky-500" />
                  <span className={ui.textMuted}>실시간 송출 연동</span>
                </label>
                {isDesktop && (
                  <button
                    type="button"
                    onClick={() => setBottomDockOpen((v) => !v)}
                    className={`h-6 px-2 rounded border text-[10px] font-mono font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}
                  >
                    {bottomDockOpen ? 'DOCK 숨김' : 'LAYERS · NOTES'}
                  </button>
                )}
              </div>
            </div>

            {/* 중앙 16:9 인터랙티브 캔버스 OR Edit as text 문서 편집기 */}
            <div className={`flex-1 min-h-[210px] p-3 sm:p-5 overflow-hidden relative ${ui.stageWell}`}>
              {editAsTextMode ? (
                <div className={`max-w-2xl mx-auto h-full rounded-xl border p-4 overflow-y-auto space-y-3 ${ui.chrome} ${ui.border}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold">텍스트 일괄 편집 (Edit as text)</span>
                    <button type="button" onClick={() => setEditAsTextMode(false)} className={`h-7 px-3 rounded-md border text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>
                      캔버스로 돌아가기
                    </button>
                  </div>
                  {(proCanvas.layers || [])
                    .filter((l) => ['eyebrow', 'headline', 'body', 'pill'].includes(l.type))
                    .map((l) => (
                      <label key={l.id} className="block space-y-1">
                        <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>{l.name || l.type}</span>
                        <textarea
                          rows={l.type === 'headline' || l.type === 'body' ? 3 : 1}
                          value={l.text || ''}
                          onChange={(e) => updateLayer(l.id, { text: e.target.value }, false)}
                          className={`w-full p-2.5 rounded-lg border text-[16px] md:text-[13px] outline-none resize-none leading-relaxed ${ui.input}`}
                        />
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
                  />
                </ProScaledStageBox>
              )}
            </div>

            {/* 가로 비주얼 필름스트립 (슬라이드 목록 + 추가/복제) */}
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

              <button
                type="button"
                onClick={() => setDrawerOverlay('templates')}
                className={`shrink-0 w-28 sm:w-32 aspect-video rounded-md border border-dashed flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold cursor-pointer ${ui.btn}`}
              >
                <Plus className="w-4 h-4 text-sky-500" />
                <span>템플릿 슬라이드</span>
              </button>
            </div>

            {/* 데스크톱 하단 3단 프로 독: LAYERS | NOTES / STAGE DISPLAY | CHORDS */}
            {isDesktop && bottomDockOpen && (
              <div className={`shrink-0 h-[178px] border-t grid grid-cols-12 divide-x overflow-hidden ${ui.panel} ${ui.border} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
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
                      <button
                        type="button"
                        onClick={() => {
                          const next = transposeChordChart(chordsText, -1);
                          setChordsText(next);
                          pushCanvasCommit(proCanvas, { recordUndo: false, chords: next });
                        }}
                        className={`h-5 px-1.5 rounded border text-[9.5px] font-mono font-bold cursor-pointer ${ui.btn}`}
                      >
                        -1 Key
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = transposeChordChart(chordsText, 1);
                          setChordsText(next);
                          pushCanvasCommit(proCanvas, { recordUndo: false, chords: next });
                        }}
                        className={`h-5 px-1.5 rounded border text-[9.5px] font-mono font-bold cursor-pointer ${ui.btn}`}
                      >
                        +1 Key
                      </button>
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

        {/* 데스크톱 우측 레일: OUTPUTS 멀티 출력 월 <-> INSPECTOR 정밀 속성 */}
        {isDesktop && (
          <aside className={`w-[296px] shrink-0 border-l flex flex-col overflow-hidden ${ui.chrome} ${ui.border}`}>
            <div className={`shrink-0 h-9 px-2 border-b grid grid-cols-2 gap-1 items-center ${ui.border}`}>
              <button
                type="button"
                onClick={() => setRightTab('outputs')}
                className={`h-6.5 py-1 rounded text-[10.5px] font-mono font-bold uppercase tracking-wider cursor-pointer ${
                  rightTab === 'outputs' ? ui.btnActive : ui.textMuted
                }`}
              >
                OUTPUTS
              </button>
              <button
                type="button"
                onClick={() => setRightTab('inspector')}
                className={`h-6.5 py-1 rounded text-[10.5px] font-mono font-bold uppercase tracking-wider cursor-pointer ${
                  rightTab === 'inspector' ? ui.btnActive : ui.textMuted
                }`}
              >
                INSPECTOR
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {rightTab === 'outputs' ? renderOutputsWall() : renderInspectorPanel()}
            </div>
          </aside>
        )}

        {/* 모바일 전용 3개 서브 탭 콘텐츠 (레이어·속성 | 템플릿·카피 | 멀티 출력) */}
        {!isDesktop && mobileTab === 'layers' && (
          <div className={`flex-1 min-h-0 overflow-y-auto divide-y ${ui.panel} ${isDark ? 'divide-white/[0.08]' : 'divide-slate-900/[0.08]'}`}>
            <div className="h-[220px]">{renderLayersList()}</div>
            <div>{renderInspectorPanel()}</div>
          </div>
        )}

        {!isDesktop && mobileTab === 'outputs' && (
          <div className={`flex-1 min-h-0 overflow-y-auto ${ui.panel}`}>{renderOutputsWall()}</div>
        )}

        {((!isDesktop && mobileTab === 'templates') || (isDesktop && drawerOverlay)) && (
          <div
            onClick={() => isDesktop && setDrawerOverlay('')}
            className={isDesktop ? 'fixed inset-0 z-[140] bg-black/60 backdrop-blur-xs flex justify-end' : `flex-1 min-h-0 flex flex-col overflow-hidden ${ui.panel}`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={isDesktop ? `w-full max-w-[540px] h-full border-l flex flex-col shadow-2xl ${ui.chrome} ${ui.borderStrong}` : 'flex-1 min-h-0 flex flex-col overflow-hidden'}
            >
              <div className={`shrink-0 px-4 py-3 border-b flex items-center justify-between gap-2 ${ui.border}`}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDrawerOverlay('templates')}
                    className={`h-7 px-3 rounded-md border text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${
                      drawerOverlay !== 'autocopy' ? ui.btnActive : ui.btn
                    }`}
                  >
                    에이전시 템플릿 (12)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawerOverlay('autocopy')}
                    className={`h-7 px-3 rounded-md border text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${
                      drawerOverlay === 'autocopy' ? ui.btnActive : ui.btn
                    }`}
                  >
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
                    <button type="button" onClick={() => setAutoMode('event')} className={`h-8 rounded-md border text-[11.5px] font-bold cursor-pointer ${autoMode === 'event' ? ui.btnActive : ui.btn}`}>
                      행사 · 광고 포스터 시리즈
                    </button>
                    <button type="button" onClick={() => setAutoMode('sermon')} className={`h-8 rounded-md border text-[11.5px] font-bold cursor-pointer ${autoMode === 'sermon' ? ui.btnActive : ui.btn}`}>
                      설교 대지 · 말씀 시리즈
                    </button>
                  </div>

                  <div className="space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase block ${ui.textMuted}`}>DESIGN SYSTEM</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.entries(AUTO_DECK_THEMES).map(([tid, meta]) => (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => setAutoTheme(tid)}
                          className={`h-8 px-2.5 rounded-md border text-[11px] font-bold flex items-center gap-2 cursor-pointer ${
                            autoTheme === tid ? ui.btnActive : ui.btn
                          }`}
                        >
                          <span className="w-3 h-3 rounded-full shrink-0 border border-black/20" style={{ background: meta.bgGradient }} />
                          <span className="truncate">{meta.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>EYEBROW (상단 영문/부서 라벨)</span>
                    <input type="text" value={autoEyebrow} onChange={(e) => setAutoEyebrow(e.target.value)} className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>HEADLINE (메인 카피 / 설교 제목)</span>
                    <textarea rows={2} value={autoHeadline} onChange={(e) => setAutoHeadline(e.target.value)} className={`w-full p-2.5 rounded-md border text-[16px] md:text-[12.5px] font-bold outline-none resize-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>CTA PILL (핵심 행동 유도 버튼)</span>
                    <input type="text" value={autoCta} onChange={(e) => setAutoCta(e.target.value)} placeholder="예: 주일 오전 11:00 · 해성교회 본당" className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>SUBCOPY (세부 안내 / 성경 본문)</span>
                    <textarea rows={2} value={autoSubcopy} onChange={(e) => setAutoSubcopy(e.target.value)} className={`w-full p-2.5 rounded-md border text-[16px] md:text-[12px] outline-none resize-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>QR LINK (선택 · 입력 시 우측 스캔 QR 자동 배치)</span>
                    <input type="text" value={autoQrUrl} onChange={(e) => setAutoQrUrl(e.target.value)} placeholder="https://..." className={`w-full h-9 px-3 rounded-md border text-[16px] md:text-[12px] font-mono outline-none ${ui.input}`} />
                  </label>
                  <label className="block space-y-1">
                    <span className={`text-[10px] font-mono font-bold uppercase ${ui.textMuted}`}>추가 대지 · 안내 항목 (줄바꿈당 1슬라이드 자동 생성)</span>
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
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTemplateCat(cat)}
                        className={`h-6.5 px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
                          templateCat === cat ? ui.btnActive : ui.btn
                        }`}
                      >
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
                              <button type="button" onClick={() => applyTemplateToCurrentSlide(tpl, false)} className={`h-7 rounded border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${ui.btn}`}>
                                현재 슬라이드 적용
                              </button>
                              <button type="button" onClick={() => applyTemplateToCurrentSlide(tpl, true)} className={`h-7 rounded border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${ui.accentBtn}`}>
                                + 새 슬라이드
                              </button>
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

      {/* =============================================================== */}
      {/* 3. 모바일 / iPhone 전용 하단 세그먼트 네비게이션 (safe-area-inset 적용) */}
      {/* =============================================================== */}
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
              <button
                key={tb.id}
                type="button"
                onClick={() => setMobileTab(tb.id)}
                className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${
                  act ? ui.btnActive : ui.textMuted
                }`}
              >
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
