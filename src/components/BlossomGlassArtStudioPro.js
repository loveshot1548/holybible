// src/components/BlossomGlassArtStudioPro.js
// Blossom Atelier — 글라스아트(스테인드글라스 필름 공예) 전용 프로 스튜디오
// - 도안 실루엣 아크릴 누끼 커팅(Die-Cut) & 8종 규격 판재/입체(6각등갓·4면무드등·티슈케이스·거울)
// - One-Euro 손떨림 방지 스마트펜 · 실제 폴리곤 납선 면분할(Cell Split) · 정점 직접 편집 · PBR 필름 질감 · 입체 메탈릭 납선
// - 창가 햇살 Caustics 실사 룩북 · WebGL 3D 실시간 연동 · 내 도안 기반 아크릴 전개도/발주 SVG·DXF · A4 1:1 DIY 키트
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Camera,
  CheckCircle2,
  Download,
  FileCode2,
  FilePlus2,
  FlipHorizontal2,
  Hash,
  ImagePlus,
  Layers,
  MousePointer2,
  PaintBucket,
  PenTool,
  Printer,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Sun,
  Trash2
} from 'lucide-react';
import {
  GLASS_DEFAULT_FILMS,
  GLASS_FILM_TYPES,
  GLASS_LEADLINE_COLORS,
  GLASS_LEADLINE_SPECS,
  GLASS_LIGHT_SOURCES,
  PAPER_SIZE_PRESETS
} from './BlossomCraftSpecs';
import { useThreeViewport } from './BlossomThreeCore';
import { OneEuroStabilizer, rdpSimplify } from './BlossomPrecisionVectorKernel';
import {
  useCommercial,
  PlanLockPill,
  applyCommercialWatermarkToCanvas,
  buildSvgWatermarkGroup,
  buildPrintWatermarkHtml
} from './BlossomCommercialCore';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';
import {
  GLASS_FORM_PRESETS,
  GLASS_MASTER_DESIGNS,
  createBlankGlassDocV30,
  computeAcrylicCutOutline,
  computeGlassBillOfMaterials,
  pointInPoly,
  splitPolygonWithLine,
  renderGlassArtworkToCanvas,
  renderGlassPhotorealLookbook,
  renderGlassEngineeringNetCanvas,
  renderGlassDiyKitA4Canvas,
  buildGlassMasterOrderSvg,
  buildGlassMasterOrderDxf,
  buildGlassReal3DScene
} from './BlossomGlassArtEngine';

const GLASS_DOC_STORAGE_KEY = 'blossom_glass_art_pro_doc_v30';
const GLASS_CUSTOM_FILMS_KEY = 'blossom_glass_custom_films_v15';

function uid(prefix = 'gl') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

// 빠른 정밀 도형 생성기 (다분할 유리 셀용)
function makeGlassShapePoly(kind, cx, cy, r = 24) {
  if (kind === 'circle') {
    return Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return { x: Number((cx + Math.cos(a) * r).toFixed(2)), y: Number((cy + Math.sin(a) * r).toFixed(2)) };
    });
  }
  if (kind === 'hex') {
    return Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      return { x: Number((cx + Math.cos(a) * r).toFixed(2)), y: Number((cy + Math.sin(a) * r).toFixed(2)) };
    });
  }
  if (kind === 'diamond') {
    return [
      { x: cx, y: cy - r * 1.25 },
      { x: cx + r * 0.85, y: cy },
      { x: cx, y: cy + r * 1.25 },
      { x: cx - r * 0.85, y: cy }
    ];
  }
  if (kind === 'petal') {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const a = -Math.PI / 2 + t * Math.PI * 2;
      const rx = r * 0.62 * Math.sin(t * Math.PI);
      const y = cy - r + t * r * 2;
      pts.push({ x: Number((cx + rx).toFixed(2)), y: Number(y.toFixed(2)) });
      void a;
    }
    for (let i = 13; i >= 1; i--) {
      const t = i / 14;
      const rx = r * 0.62 * Math.sin(t * Math.PI);
      const y = cy - r + t * r * 2;
      pts.push({ x: Number((cx - rx).toFixed(2)), y: Number(y.toFixed(2)) });
    }
    return pts;
  }
  if (kind === 'leaf') {
    return [
      { x: cx, y: cy - r * 1.3 },
      { x: cx + r * 0.68, y: cy - r * 0.45 },
      { x: cx + r * 0.72, y: cy + r * 0.45 },
      { x: cx, y: cy + r * 1.25 },
      { x: cx - r * 0.72, y: cy + r * 0.45 },
      { x: cx - r * 0.68, y: cy - r * 0.45 }
    ];
  }
  // heart
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return { x: Number((cx + (hx / 16) * r).toFixed(2)), y: Number((cy + (hy / 16) * r).toFixed(2)) };
  });
}

export default function BlossomGlassArtStudioPro({ isDark = false, onNotify }) {
  const commercial = useCommercial();
  const layout = useAdaptiveStudioLayout();

  // 초기 진입: 깨끗한 A4 백지(210×297mm) 빈 종이 시작 페이지 (프로 도안은 좌측 [프로 도안(6)]에서 원클릭 로드)
  const [doc, setDoc] = useState(() => createBlankGlassDocV30('blank_a4'));
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  // 4대 핵심 뷰 (중복 0%)
  const [viewMode, setViewMode] = useState('cad'); // 'cad' | 'showcase' | 'net' | 'kit'
  const [showcaseMode, setShowcaseMode] = useState('window_sun'); // 'window_sun' | 'day_night' | 'wood_stand' | '3d'
  const [promoRatio, setPromoRatio] = useState('4:5');
  const [backlit, setBacklit] = useState(false);
  const [lightSourceId, setLightSourceId] = useState('k2700');
  const [lightAzimuth, setLightAzimuth] = useState(28);
  const [lightElevation, setLightElevation] = useState(34);
  const [autoRotate3D, setAutoRotate3D] = useState(false);

  // 2D 정밀 편집 도구 상태
  const [cadTool, setCadTool] = useState('pen'); // 'select' | 'split' | 'pen' | 'fill' | 'hole'
  const [activeFilmId, setActiveFilmId] = useState(GLASS_DEFAULT_FILMS[2].id);
  const [selectedCellId, setSelectedCellId] = useState(null);
  const [stabilizerPct, setStabilizerPct] = useState(72);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showAcrylicCut, setShowAcrylicCut] = useState(true);
  const [showOrderSteps, setShowOrderSteps] = useState(false);

  // 밑그림 트레이싱
  const [traceImg, setTraceImg] = useState(null);
  const [traceOpacity, setTraceOpacity] = useState(0.32);
  const traceFileRef = useRef(null);

  // 커스텀 시트지
  const [customFilms, setCustomFilms] = useState(() => safeStorage.load(GLASS_CUSTOM_FILMS_KEY, []));
  const [newFilmName, setNewFilmName] = useState('');
  const [newFilmColor, setNewFilmColor] = useState('#7FB3D5');
  const [newFilmType, setNewFilmType] = useState('waterglass');

  // 좌/우 패널 탭
  const [leftTab, setLeftTab] = useState('films'); // 'films' | 'presets' | 'shapes'
  const [rightTab, setRightTab] = useState('lead'); // 'lead' | 'bom' | 'export'

  // 드로잉 드래프트
  const [splitLineDraft, setSplitLineDraft] = useState(null);
  const [penDraft, setPenDraft] = useState(null);
  const stabRef = useRef(null);
  const dragRef = useRef(null);

  // 캔버스 Ref들
  const cadCanvasRef = useRef(null);
  const lookbookCanvasRef = useRef(null);
  const netCanvasRef = useRef(null);
  const kitCanvasRef = useRef(null);
  const threeHostRef = useRef(null);

  const notify = (msg) => { if (typeof onNotify === 'function') onNotify(msg); };

  const allFilms = useMemo(() => [...GLASS_DEFAULT_FILMS, ...customFilms], [customFilms]);
  const filmsMap = useMemo(() => {
    const m = {};
    allFilms.forEach((f) => { m[f.id] = f; });
    return m;
  }, [allFilms]);

  const acrylicOutline = useMemo(() => computeAcrylicCutOutline(doc), [doc]);
  const bom = useMemo(() => computeGlassBillOfMaterials(doc, filmsMap), [doc, filmsMap]);
  const selectedCell = useMemo(() => (doc.cells || []).find((c) => c.id === selectedCellId) || null, [doc.cells, selectedCellId]);
  const lightMeta = useMemo(() => GLASS_LIGHT_SOURCES.find((l) => l.id === lightSourceId) || GLASS_LIGHT_SOURCES[0], [lightSourceId]);

  // 자동 저장
  useEffect(() => {
    safeStorage.save(GLASS_DOC_STORAGE_KEY, doc);
  }, [doc]);

  const commitDoc = (updater, pushUndo = true) => {
    setDoc((prev) => {
      if (pushUndo) {
        setUndoStack((u) => [prev, ...u.slice(0, 29)]);
        setRedoStack([]);
      }
      const next = typeof updater === 'function' ? updater(prev) : updater;
      // 셀 번호 1..N 자동 재정렬
      const renumbered = (next.cells || []).map((c, idx) => ({ ...c, num: idx + 1 }));
      return { ...next, cells: renumbered };
    });
  };

  const handleUndo = () => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [doc, ...r.slice(0, 29)]);
    setUndoStack(rest);
    setDoc(prev);
    setSelectedCellId(null);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [doc, ...u.slice(0, 29)]);
    setRedoStack(rest);
    setDoc(next);
    setSelectedCellId(null);
  };

  const handleSwitchForm = (formId) => {
    const preset = GLASS_FORM_PRESETS.find((f) => f.id === formId);
    if (!preset) return;
    commitDoc((prev) => ({
      ...prev,
      formId: preset.id,
      boardW: preset.w,
      boardH: preset.h,
      topW: preset.topW || prev.topW || 48,
      botW: preset.botW || prev.botW || 102,
      acrylicMarginMm: preset.id === 'diecut' ? (prev.acrylicMarginMm || 3.5) : 0
    }));
    notify(`아크릴 판재 → ${preset.label} (${preset.w}×${preset.h}mm)`);
  };

  const handleLoadMasterDesign = (design) => {
    commitDoc(design.buildDoc());
    setSelectedCellId(null);
    setCadTool('fill');
    notify(`[${design.label}] 프로 글라스아트 도안 로드 완료`);
  };

  const handleNewBlank = () => {
    commitDoc(createBlankGlassDocV30('blank_a4'));
    setSelectedCellId(null);
    setTraceImg(null);
    setCadTool('pen');
    notify('새 A4 백지(210×297mm) 준비 완료');
  };

  const handleAddShape = (kind, label) => {
    const cx = doc.boardW / 2;
    const cy = doc.boardH / 2;
    const r = Math.min(doc.boardW, doc.boardH) * 0.19;
    const pts = makeGlassShapePoly(kind, cx, cy, r);
    const cell = {
      id: uid('cell'),
      num: (doc.cells || []).length + 1,
      name: `${label} 유리 셀`,
      filmId: activeFilmId,
      points: pts,
      isMirror: false
    };
    commitDoc((prev) => ({ ...prev, cells: [...(prev.cells || []), cell] }));
    setSelectedCellId(cell.id);
    setCadTool('select');
    notify(`[${label}] 셀 추가됨 — 납선 면분할 툴로 선을 그어 자유롭게 쪼갤 수 있습니다`);
  };

  const handleMirrorDuplicateCell = () => {
    if (!selectedCell) return;
    const mirrored = {
      ...selectedCell,
      id: uid('cell'),
      name: `${selectedCell.name} (대칭)`,
      points: selectedCell.points.map((p) => ({ x: Number((doc.boardW - p.x).toFixed(2)), y: p.y })).reverse()
    };
    commitDoc((prev) => ({ ...prev, cells: [...prev.cells, mirrored] }));
    setSelectedCellId(mirrored.id);
    notify('좌우 대칭 유리 셀 복제 완료');
  };

  // =====================================================================
  // 2D CAD 캔버스 렌더링 (720×560 논리 + HiDPI + mm 눈금자)
  // =====================================================================
  const getCadTransform = () => {
    const W = 720, H = 560;
    const padL = 38, padT = 32, padR = 20, padB = 26;
    const bw = Math.max(60, doc.boardW || 150);
    const bh = Math.max(60, doc.boardH || 170);
    const scale = Math.min((W - padL - padR) / bw, (H - padT - padB) / bh);
    const offX = padL + (W - padL - padR - bw * scale) / 2;
    const offY = padT + (H - padT - padB - bh * scale) / 2;
    return { W, H, bw, bh, scale, offX, offY };
  };

  const clientToBoardMm = (e) => {
    const c = cadCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    const { W, H, scale, offX, offY } = getCadTransform();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    return {
      x: Number(((cx - offX) / Math.max(0.01, scale)).toFixed(2)),
      y: Number(((cy - offY) / Math.max(0.01, scale)).toFixed(2))
    };
  };

  useEffect(() => {
    if (viewMode !== 'cad' || !cadCanvasRef.current) return;
    const c = cadCanvasRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { W, H, bw, bh, scale, offX, offY } = getCadTransform();
    if (c.width !== W * dpr || c.height !== H * dpr) {
      c.width = W * dpr;
      c.height = H * dpr;
    }
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    // 작업대 배경
    ctx.fillStyle = backlit ? '#0E121A' : (isDark ? '#15181C' : '#F2F0EC');
    ctx.fillRect(0, 0, W, H);

    // 실측 아트보드 영역 + 10mm 모눈 격자
    ctx.fillStyle = backlit ? '#131822' : (isDark ? '#1B1F24' : '#FFFFFF');
    ctx.fillRect(offX, offY, bw * scale, bh * scale);

    ctx.strokeStyle = isDark || backlit ? 'rgba(255,255,255,0.06)' : 'rgba(15,118,110,0.08)';
    ctx.lineWidth = 0.8;
    for (let x = 0; x <= bw; x += 10) {
      const px = offX + x * scale;
      ctx.beginPath(); ctx.moveTo(px, offY); ctx.lineTo(px, offY + bh * scale); ctx.stroke();
    }
    for (let y = 0; y <= bh; y += 10) {
      const py = offY + y * scale;
      ctx.beginPath(); ctx.moveTo(offX, py); ctx.lineTo(offX + bw * scale, py); ctx.stroke();
    }

    // 상단/좌측 mm 눈금자
    ctx.fillStyle = isDark || backlit ? '#94A3B8' : '#64748B';
    ctx.font = '600 9px monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= bw; x += 20) {
      ctx.fillText(String(x), offX + x * scale, offY - 8);
    }
    ctx.textAlign = 'right';
    for (let y = 0; y <= bh; y += 20) {
      ctx.fillText(String(y), offX - 6, offY + y * scale + 3);
    }
    ctx.textAlign = 'left';

    // 밑그림 트레이싱 이미지
    if (traceImg) {
      ctx.save();
      ctx.globalAlpha = traceOpacity;
      const r = Math.min((bw * scale) / traceImg.width, (bh * scale) / traceImg.height);
      const tw = traceImg.width * r, th = traceImg.height * r;
      ctx.drawImage(traceImg, offX + (bw * scale - tw) / 2, offY + (bh * scale - th) / 2, tw, th);
      ctx.restore();
    }

    // 글라스아트 본체 (실제 PBR 필름 + 입체 메탈릭 납선 + 아크릴 누끼 커팅선 + 셀 번호)
    renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
      offX,
      offY,
      scale,
      backlit,
      lightAngleDeg: lightAzimuth,
      showNumbers,
      showAcrylicCut,
      showOrderSteps,
      selectedCellId,
      acrylicOutline,
      renderAcrylicBody: true
    });

    // 납선 면분할 드래프트 라인
    if (splitLineDraft) {
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(offX + splitLineDraft.a.x * scale, offY + splitLineDraft.a.y * scale);
      ctx.lineTo(offX + splitLineDraft.b.x * scale, offY + splitLineDraft.b.y * scale);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 스마트펜 드래프트
    if (penDraft && penDraft.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = Math.max(2, (doc.leadMm || 3) * scale * 0.65);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      penDraft.forEach((pt, i) => {
        const px = offX + pt.x * scale;
        const py = offY + pt.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [viewMode, doc, filmsMap, backlit, isDark, lightAzimuth, showNumbers, showAcrylicCut, showOrderSteps, selectedCellId, acrylicOutline, splitLineDraft, penDraft, traceImg, traceOpacity]);

  // 실사 룩북 / 전개도 / DIY 키트 캔버스 실시간 동기화
  useEffect(() => {
    if (viewMode === 'showcase' && showcaseMode !== '3d' && lookbookCanvasRef.current) {
      renderGlassPhotorealLookbook(lookbookCanvasRef.current, doc, filmsMap, {
        scene: showcaseMode,
        lightAzimuth,
        lightElevation,
        ratio: promoRatio,
        brandTag: commercial.license?.brandTag || '@blossom_topper_'
      });
      applyCommercialWatermarkToCanvas(lookbookCanvasRef.current.getContext('2d'), lookbookCanvasRef.current.width, lookbookCanvasRef.current.height, commercial);
    }
  }, [viewMode, showcaseMode, doc, filmsMap, lightAzimuth, lightElevation, promoRatio, commercial]);

  useEffect(() => {
    if (viewMode === 'net' && netCanvasRef.current) {
      renderGlassEngineeringNetCanvas(netCanvasRef.current, doc, filmsMap, { isDark });
    }
  }, [viewMode, doc, filmsMap, isDark]);

  useEffect(() => {
    if (viewMode === 'kit' && kitCanvasRef.current) {
      renderGlassDiyKitA4Canvas(kitCanvasRef.current, doc, filmsMap, bom, commercial.license?.brandTag || '@blossom_topper_');
      applyCommercialWatermarkToCanvas(kitCanvasRef.current.getContext('2d'), kitCanvasRef.current.width, kitCanvasRef.current.height, commercial);
    }
  }, [viewMode, doc, filmsMap, bom, commercial]);

  // WebGL 3D 실물 연동
  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === 'showcase' && showcaseMode === '3d',
    isDark: backlit ? true : isDark,
    bgHex: backlit ? '#0B0E14' : (isDark ? '#14171B' : '#EFECE6'),
    autoRotate: autoRotate3D,
    initialYaw: 0.35,
    initialPitch: 0.28,
    initialDist: 4.8,
    onSceneBuild: (THREE, root, bundle) => {
      buildGlassReal3DScene(THREE, root, bundle, doc, filmsMap, {
        backlit,
        lightColor: lightMeta.glow
      });
    },
    deps: [doc, filmsMap, backlit, lightMeta]
  });

  // =====================================================================
  // 2D CAD 포인터 이벤트 (면분할 / 스마트펜 / 시트지 채우기 / 정점 드래그 / 타공)
  // =====================================================================
  const handleCadDown = (e) => {
    const pt = clientToBoardMm(e);

    if (cadTool === 'hole') {
      const nh = { id: uid('h'), x: pt.x, y: pt.y, diaMm: 3.5 };
      commitDoc((prev) => ({ ...prev, holes: [...(prev.holes || []), nh] }));
      notify(`타공 Ø3.5mm 추가 (${pt.x}, ${pt.y}mm)`);
      return;
    }

    if (cadTool === 'fill') {
      for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
        const c = doc.cells[i];
        if (pointInPoly(pt, c.points)) {
          commitDoc((prev) => ({
            ...prev,
            cells: prev.cells.map((x) => (x.id === c.id ? { ...x, filmId: activeFilmId, isMirror: false } : x))
          }));
          setSelectedCellId(c.id);
          return;
        }
      }
      return;
    }

    if (cadTool === 'split') {
      setSplitLineDraft({ a: pt, b: pt });
      return;
    }

    if (cadTool === 'pen') {
      stabRef.current = new OneEuroStabilizer(stabilizerPct);
      const p0 = stabRef.current.filter(pt.x, pt.y, Date.now());
      setPenDraft([p0]);
      return;
    }

    // select 모드: 선택된 셀의 꼭짓점(정점) 핸들 우선 히트 -> 셀 이동
    if (selectedCell) {
      const vIdx = selectedCell.points.findIndex((vp) => Math.hypot(vp.x - pt.x, vp.y - pt.y) < 5.5);
      if (vIdx >= 0) {
        setUndoStack((u) => [doc, ...u.slice(0, 29)]);
        dragRef.current = { kind: 'vertex', cellId: selectedCell.id, vIdx };
        return;
      }
    }
    for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
      const c = doc.cells[i];
      if (pointInPoly(pt, c.points)) {
        setSelectedCellId(c.id);
        setUndoStack((u) => [doc, ...u.slice(0, 29)]);
        dragRef.current = { kind: 'move', cellId: c.id, sx: pt.x, sy: pt.y, origPts: c.points.map((p) => ({ ...p })) };
        return;
      }
    }
    setSelectedCellId(null);
  };

  const handleCadMove = (e) => {
    const pt = clientToBoardMm(e);
    if (splitLineDraft) {
      setSplitLineDraft((prev) => (prev ? { ...prev, b: pt } : null));
      return;
    }
    if (penDraft) {
      const last = penDraft[penDraft.length - 1];
      const f = stabRef.current ? stabRef.current.filter(pt.x, pt.y, Date.now()) : pt;
      if (Math.hypot(f.x - last.x, f.y - last.y) >= 1.2) {
        setPenDraft((prev) => (prev ? [...prev, f] : null));
      }
      return;
    }
    if (!dragRef.current) return;
    const d = dragRef.current;
    if (d.kind === 'vertex') {
      setDoc((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          c.id !== d.cellId ? c : { ...c, points: c.points.map((vp, idx) => (idx === d.vIdx ? pt : vp)) }
        )
      }));
    } else if (d.kind === 'move') {
      const dx = pt.x - d.sx, dy = pt.y - d.sy;
      setDoc((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          c.id !== d.cellId ? c : {
            ...c,
            points: d.origPts.map((vp) => ({ x: Number((vp.x + dx).toFixed(2)), y: Number((vp.y + dy).toFixed(2)) }))
          }
        )
      }));
    }
  };

  const handleCadUp = () => {
    dragRef.current = null;
    if (splitLineDraft) {
      const { a, b } = splitLineDraft;
      setSplitLineDraft(null);
      if (Math.hypot(b.x - a.x, b.y - a.y) >= 4) {
        let splitCount = 0;
        const nextCells = [];
        (doc.cells || []).forEach((cell) => {
          const res = splitPolygonWithLine(cell.points, a, b);
          if (res) {
            splitCount++;
            nextCells.push({ ...cell, id: uid('cell'), points: res[0] });
            nextCells.push({ ...cell, id: uid('cell'), name: `${cell.name} 분할`, points: res[1] });
          } else {
            nextCells.push(cell);
          }
        });
        if (splitCount > 0) {
          commitDoc((prev) => ({ ...prev, cells: nextCells }));
          notify(`납선 면분할 완료! (${splitCount}개 셀이 독립 유리 조각으로 분할됨)`);
        } else {
          // 기존 셀과 안 겹치면 장식 납선으로 추가
          commitDoc((prev) => ({ ...prev, extraLines: [...(prev.extraLines || []), { id: uid('ln'), points: [a, b] }] }));
          notify('장식 납선 1개 추가됨');
        }
      }
      return;
    }

    if (penDraft) {
      const raw = penDraft;
      setPenDraft(null);
      if (raw.length >= 4) {
        const eps = 0.8 + (stabilizerPct / 100) * 1.8;
        const simp = rdpSimplify(raw, eps);
        const closed = Math.hypot(simp[0].x - simp[simp.length - 1].x, simp[0].y - simp[simp.length - 1].y) < 16;
        if (closed && simp.length >= 3) {
          const newCell = {
            id: uid('cell'),
            num: (doc.cells || []).length + 1,
            name: '직접 그린 유리 셀',
            filmId: activeFilmId,
            points: simp,
            isMirror: false
          };
          commitDoc((prev) => ({ ...prev, cells: [...prev.cells, newCell] }));
          setSelectedCellId(newCell.id);
          notify('닫힌 유리 셀 생성 완료 (아크릴 누끼 커팅선 자동 갱신)');
        } else {
          commitDoc((prev) => ({ ...prev, extraLines: [...(prev.extraLines || []), { id: uid('ln'), points: simp }] }));
          notify('손떨림 보정 곡선 납선 추가됨');
        }
      }
    }
  };

  // =====================================================================
  // 출력 핸들러 (아크릴 발주 SVG / AutoCAD R12 DXF / 룩북 PNG / A4 1:1 인쇄)
  // =====================================================================
  const handleExportAcrylicSvg = () => {
    if (!commercial.requireFeature('acrylic_vector', '아크릴 레이저 발주 1:1 SVG')) return;
    const wm = buildSvgWatermarkGroup(doc.boardW, doc.boardH, commercial);
    const svg = buildGlassMasterOrderSvg(doc, filmsMap, { watermarkXml: wm });
    triggerFileDownload(svg, `${(doc.title || 'glassart').replace(/\s+/g, '_')}_AcrylicCut_1to1.svg`, 'image/svg+xml');
    notify('아크릴 레이저 발주 1:1 SVG 저장 완료 (빨강=커팅선, 타공 포함)');
  };

  const handleExportAcrylicDxf = () => {
    if (!commercial.requireFeature('acrylic_vector', '아크릴 발주 AutoCAD R12 DXF')) return;
    const dxf = buildGlassMasterOrderDxf(doc);
    triggerFileDownload(dxf, `${(doc.title || 'glassart').replace(/\s+/g, '_')}_AcrylicCut_R12.dxf`, 'application/dxf');
    notify('아크릴/실루엣 1:1 R12 DXF 저장 완료');
  };

  const handleDownloadLookbookPng = () => {
    const c = lookbookCanvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `${(doc.title || 'glassart').replace(/\s+/g, '_')}_Lookbook.png`, 'image/png');
      notify('실사 룩북 고해상도 PNG 저장 완료');
    }, 'image/png');
  };

  const handlePrintKitA4 = () => {
    if (viewMode !== 'kit') {
      setViewMode('kit');
      setTimeout(() => handlePrintKitA4(), 120);
      return;
    }
    const c = kitCanvasRef.current;
    if (!c) return;
    const url = c.toDataURL('image/png');
    const w = window.open('', '_blank', 'width=880,height=1120');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${doc.title} A4 키트</title>
      <style>@page{size:A4 portrait;margin:0;}body{margin:0;display:flex;justify-content:center;}img{width:210mm;height:297mm;object-fit:contain;}</style>
    </head><body>${buildPrintWatermarkHtml(commercial)}<img src="${url}"/><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>`);
    w.document.close();
  };

  const ui = {
    bg: isDark ? 'bg-[#121518] text-[#F2EFEA]' : 'bg-[#F6F5F1] text-[#1C2120]',
    panel: isDark ? 'bg-[#1A1E22]' : 'bg-white',
    sub: isDark ? 'bg-[#14181C]' : 'bg-[#FAF9F6]',
    border: isDark ? 'border-white/10' : 'border-[#E2DED6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F5F3EE] border-[#DFDAD0] text-[#1C2120]',
    btnAct: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-stone-400' : 'text-stone-500'
  };

  // =====================================================================
  // 헤더 & 서브바 (중복 버튼 싹 정리!)
  // =====================================================================
  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 w-full min-w-0">
      <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-sb">
        <span className="px-2 py-0.5 rounded-md bg-[#0F766E] text-white font-mono text-[10px] font-black shrink-0">GLASS PRO</span>
        <input
          type="text"
          value={doc.title}
          onChange={(e) => setDoc((p) => ({ ...p, title: e.target.value }))}
          className={`h-[28px] w-[112px] sm:w-[140px] px-2 rounded-lg border text-[11px] font-extrabold outline-none shrink-0 ${ui.sub} ${ui.border}`}
        />
        <button type="button" onClick={handleNewBlank} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`}>
          <FilePlus2 className="w-3.5 h-3.5 text-[#0F766E]" /> 새 백지
        </button>
        <button type="button" onClick={handleUndo} disabled={!undoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="실행 취소"><RotateCcw className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={handleRedo} disabled={!redoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="다시 실행"><RotateCw className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => setBacklit((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${backlit ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>
          <Sun className="w-3.5 h-3.5" /> 점등
        </button>
        <button type="button" onClick={handleExportAcrylicSvg} className={`h-[28px] px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btnAct}`}>
          <FileCode2 className="w-3.5 h-3.5" /> SVG<PlanLockPill featureKey="acrylic_vector" />
        </button>
      </div>

      {/* 4대 핵심 뷰 전환 */}
      <div className={`flex items-center p-0.5 rounded-lg border overflow-x-auto no-sb shrink-0 ${ui.sub} ${ui.border}`}>
        {[
          { id: 'cad', label: '1. 2D 백지·CAD' },
          { id: 'showcase', label: '2. 실사·3D' },
          { id: 'net', label: `3. 전개도(${bom.panels})` },
          { id: 'kit', label: '4. 키트 A4' }
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setViewMode(tb.id)}
            className={`h-[26px] px-2 rounded-md text-[10.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${viewMode === tb.id ? ui.btnAct : ui.muted}`}
          >
            {tb.label}
          </button>
        ))}
      </div>
    </div>
  );

  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb text-[11px] ${ui.sub}`}>
      <select
        value={PAPER_SIZE_PRESETS.find((ps) => ps.w === doc.boardW && ps.h === doc.boardH)?.id || 'custom'}
        onChange={(e) => {
          const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
          if (!ps) return;
          commitDoc((prev) => ({ ...prev, boardW: ps.w, boardH: ps.h }));
          notify(`용지 규격 → ${ps.label} (${ps.w}×${ps.h}mm)`);
        }}
        className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none cursor-pointer shrink-0 ${ui.panel} ${ui.border}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
        <option value="custom">사용자 ({doc.boardW}×{doc.boardH})</option>
      </select>
      <span className={`font-bold shrink-0 ${ui.muted}`}>틀</span>
      {GLASS_FORM_PRESETS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => handleSwitchForm(f.id)}
          className={`h-[26px] px-2.5 rounded-lg border font-bold whitespace-nowrap shrink-0 cursor-pointer ${doc.formId === f.id ? ui.btnAct : ui.btn}`}
        >
          {f.label}
        </button>
      ))}
      {doc.formId === 'diecut' && (
        <label className="inline-flex items-center gap-1.5 ml-1 pl-2 border-l border-black/10 dark:border-white/10 shrink-0 font-mono text-[10.5px]">
          <span className={ui.muted}>누끼여유</span>
          <input type="range" min={0} max={7} step={0.5} value={doc.acrylicMarginMm ?? 3.5} onChange={(e) => setDoc((p) => ({ ...p, acrylicMarginMm: Number(e.target.value) }))} className="w-16 accent-[#0F766E]" />
          <b>+{doc.acrylicMarginMm ?? 3.5}mm</b>
        </label>
      )}
      <button type="button" onClick={handleNewBlank} className={`ml-auto h-[26px] px-2.5 rounded-lg border font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`}>
        <FilePlus2 className="w-3.5 h-3.5 text-[#0F766E]" /> 새 백지
      </button>
    </div>
  );

  // =====================================================================
  // 좌측 패널: 시트지(필름) · 마스터 도안 6종 · 도형 추가
  // =====================================================================
  const leftPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 p-1.5 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'films', label: '필름 시트지' },
          { id: 'presets', label: '프로 도안(6)' },
          { id: 'shapes', label: '도형·밑그림' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setLeftTab(t.id)} className={`h-7 rounded-lg text-[11px] font-extrabold cursor-pointer ${leftTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {leftTab === 'films' && (
          <>
            <div className={`text-[11px] font-bold ${ui.muted}`}>시트지를 고른 뒤 2D 유리 조각을 탭하면 즉시 채워집니다</div>
            <div className="grid grid-cols-2 gap-1.5">
              {allFilms.map((f) => {
                const act = activeFilmId === f.id;
                const tMeta = GLASS_FILM_TYPES.find((x) => x.id === f.type);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => { setActiveFilmId(f.id); setCadTool('fill'); }}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${act ? 'border-[#0F766E] ring-1 ring-[#0F766E] bg-[#0F766E]/10' : ui.btn}`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-lg border border-black/15 shrink-0"
                        style={{ background: `linear-gradient(135deg, ${f.color2 || f.color}, ${f.color})` }}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-extrabold truncate">{f.name}</div>
                        <div className={`text-[9.5px] truncate ${ui.muted}`}>{tMeta?.name?.split(' ')[0] || f.type}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 커스텀 시트지 추가 */}
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11px] font-extrabold">내 공방 시트지 직접 추가</div>
              <div className="flex gap-1.5">
                <input type="color" value={newFilmColor} onChange={(e) => setNewFilmColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer bg-transparent shrink-0" />
                <input type="text" value={newFilmName} onChange={(e) => setNewFilmName(e.target.value)} placeholder="예: 에메랄드 리플" className={`flex-1 h-8 px-2 rounded-lg border text-[11.5px] outline-none ${ui.panel} ${ui.border}`} />
              </div>
              <div className="flex gap-1.5">
                <select value={newFilmType} onChange={(e) => setNewFilmType(e.target.value)} className={`flex-1 h-8 px-2 rounded-lg border text-[11px] outline-none ${ui.panel} ${ui.border}`}>
                  {GLASS_FILM_TYPES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newFilmName.trim()) return;
                    const nf = { id: uid('cf'), code: `MY-${customFilms.length + 1}`, name: newFilmName.trim(), type: newFilmType, color: newFilmColor, color2: '#FFFFFF' };
                    const next = [nf, ...customFilms];
                    setCustomFilms(next);
                    safeStorage.save(GLASS_CUSTOM_FILMS_KEY, next);
                    setActiveFilmId(nf.id);
                    setNewFilmName('');
                    notify(`[${nf.name}] 시트지 저장됨`);
                  }}
                  className={`h-8 px-3 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnAct}`}
                >
                  추가
                </button>
              </div>
            </div>
          </>
        )}

        {leftTab === 'presets' && (
          <div className="space-y-2">
            {GLASS_MASTER_DESIGNS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => handleLoadMasterDesign(pr)}
                className={`w-full p-3 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${ui.btn}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-black">{pr.label}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0F766E]/15 text-[#0F766E] dark:text-emerald-300 text-[9.5px] font-extrabold">{pr.category}</span>
                </div>
                <p className={`text-[10.5px] leading-snug ${ui.muted}`}>{pr.desc}</p>
              </button>
            ))}
          </div>
        )}

        {leftTab === 'shapes' && (
          <div className="space-y-3">
            <div className="text-[11px] font-extrabold">유리 셀 도형 추가 (추가 후 납선 면분할 가능)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'circle', label: '원형 유리' },
                { id: 'hex', label: '육각 유리' },
                { id: 'diamond', label: '마름모 보석' },
                { id: 'petal', label: '꽃잎 셀' },
                { id: 'leaf', label: '나뭇잎 셀' },
                { id: 'heart', label: '하트 셀' }
              ].map((s) => (
                <button key={s.id} type="button" onClick={() => handleAddShape(s.id, s.label)} className={`h-9 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>
                  + {s.label}
                </button>
              ))}
            </div>

            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11.5px] font-extrabold">밑그림 사진 트레이싱</div>
              <input
                ref={traceFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const im = new Image();
                    im.onload = () => { setTraceImg(im); notify('밑그림 로드됨 — 스마트펜으로 외곽과 분할선을 따라 그리세요'); };
                    im.src = String(reader.result || '');
                  };
                  reader.readAsDataURL(f);
                  e.target.value = '';
                }}
              />
              <div className="flex gap-1.5">
                <button type="button" onClick={() => traceFileRef.current?.click()} className={`flex-1 h-8 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnAct}`}>
                  <ImagePlus className="w-3.5 h-3.5" /> 밑그림 올리기
                </button>
                {traceImg && (
                  <button type="button" onClick={() => setTraceImg(null)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>제거</button>
                )}
              </div>
              {traceImg && (
                <label className="flex items-center gap-2 text-[10.5px]">
                  <span className={ui.muted}>투명도 {Math.round(traceOpacity * 100)}%</span>
                  <input type="range" min={0.1} max={0.85} step={0.05} value={traceOpacity} onChange={(e) => setTraceOpacity(Number(e.target.value))} className="flex-1 accent-[#0F766E]" />
                </label>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // =====================================================================
  // 우측 패널: 납선·조명 속성 / 물량·원가 BOM / 아크릴·키트 출력
  // =====================================================================
  const rightPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 p-1.5 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'lead', label: '납선·조명' },
          { id: 'bom', label: '물량·원가' },
          { id: 'export', label: '발주·출력' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setRightTab(t.id)} className={`h-7 rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {rightTab === 'lead' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11.5px] font-extrabold">납선(Lead Line) 규격</div>
              <div className="grid grid-cols-3 gap-1">
                {GLASS_LEADLINE_SPECS.slice(0, 5).map((sp) => (
                  <button key={sp.mm} type="button" onClick={() => setDoc((p) => ({ ...p, leadMm: sp.mm }))} className={`h-8 rounded-lg border font-mono text-[11px] font-black cursor-pointer ${doc.leadMm === sp.mm ? ui.btnAct : ui.btn}`}>
                    {sp.mm}mm
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-bold pt-1">납선 메탈 컬러</div>
              <div className="grid grid-cols-4 gap-1.5">
                {GLASS_LEADLINE_COLORS.map((lc) => (
                  <button
                    key={lc.id}
                    type="button"
                    onClick={() => setDoc((p) => ({ ...p, leadColorId: lc.id }))}
                    title={lc.name}
                    className={`h-8 rounded-lg border flex items-center justify-center cursor-pointer ${doc.leadColorId === lc.id ? 'ring-2 ring-[#0F766E] border-[#0F766E]' : ui.border}`}
                    style={{ background: `linear-gradient(135deg, ${lc.hi}, ${lc.hex}, ${lc.lo})` }}
                  />
                ))}
              </div>
            </div>

            {selectedCell && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">선택 셀 #{selectedCell.num}</span>
                  <button
                    type="button"
                    onClick={() => {
                      commitDoc((p) => ({ ...p, cells: p.cells.filter((c) => c.id !== selectedCell.id) }));
                      setSelectedCellId(null);
                    }}
                    className="text-rose-500 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={handleMirrorDuplicateCell} className={`h-8 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                    <FlipHorizontal2 className="w-3.5 h-3.5" /> 대칭복제
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, isMirror: !c.isMirror } : c)) }))}
                    className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${selectedCell.isMirror ? ui.btnAct : ui.btn}`}
                  >
                    {selectedCell.isMirror ? '거울면 ON' : '거울면 전환'}
                  </button>
                </div>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11.5px] font-extrabold">조명 · 자연광 시뮬레이션</div>
              <div className="grid grid-cols-2 gap-1">
                {GLASS_LIGHT_SOURCES.map((ls) => (
                  <button key={ls.id} type="button" onClick={() => { setLightSourceId(ls.id); setBacklit(true); }} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold truncate cursor-pointer ${lightSourceId === ls.id && backlit ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>
                    {ls.name.split(' ')[0]} {ls.name.split(' ')[1]}
                  </button>
                ))}
              </div>
              <label className="block space-y-1 text-[10.5px]">
                <div className="flex justify-between"><span className={ui.muted}>햇살 각도</span><b className="font-mono">{lightAzimuth}°</b></div>
                <input type="range" min={-55} max={55} value={lightAzimuth} onChange={(e) => setLightAzimuth(Number(e.target.value))} className="w-full accent-[#0F766E]" />
              </label>
              <label className="block space-y-1 text-[10.5px]">
                <div className="flex justify-between"><span className={ui.muted}>태양 고도</span><b className="font-mono">{lightElevation}°</b></div>
                <input type="range" min={15} max={68} value={lightElevation} onChange={(e) => setLightElevation(Number(e.target.value))} className="w-full accent-[#0F766E]" />
              </label>
            </div>
          </>
        )}

        {rightTab === 'bom' && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-[#0F766E] text-white space-y-1">
              <div className="text-[10.5px] opacity-80">추정 재료 원가 ({bom.panels}면 기준)</div>
              <div className="text-[20px] font-mono font-black">{bom.estimatedCostKRW.toLocaleString()}원</div>
              <div className="text-[10.5px] opacity-90">
                납선 {doc.leadMm}mm · {bom.totalLeadWithLossM}m (+15%) · 필름 {bom.totalFilmCm2}cm²
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold">사용 시트지 내역 (+1.5mm 재단여유)</div>
              {bom.filmRows.map((r) => (
                <div key={r.film.id} className={`p-2 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${ui.sub} ${ui.border}`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-4 h-4 rounded border border-black/15 shrink-0" style={{ backgroundColor: r.film.color }} />
                    <div className="min-w-0">
                      <div className="font-bold truncate">{r.film.name}</div>
                      <div className={`text-[9.5px] font-mono ${ui.muted}`}>셀 #{r.cellNums.join(',')}</div>
                    </div>
                  </div>
                  <span className="font-mono font-black shrink-0">{r.cutAreaCm2}cm²</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rightTab === 'export' && (
          <div className="space-y-2">
            <button type="button" onClick={handleExportAcrylicSvg} className={`w-full h-10 rounded-xl text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAct}`}>
              <FileCode2 className="w-4 h-4" /> 아크릴 레이저 발주 SVG (1:1)<PlanLockPill featureKey="acrylic_vector" />
            </button>
            <button type="button" onClick={handleExportAcrylicDxf} className={`w-full h-10 rounded-xl border text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <FileCode2 className="w-4 h-4 text-[#0F766E]" /> AutoCAD R12 DXF (1:1 mm)<PlanLockPill featureKey="acrylic_vector" />
            </button>
            <button type="button" onClick={handlePrintKitA4} className={`w-full h-10 rounded-xl border text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <Printer className="w-4 h-4 text-[#0F766E]" /> A4 1:1 원데이 DIY 키트 인쇄
            </button>
            <button type="button" onClick={() => { setViewMode('showcase'); setShowcaseMode('window_sun'); }} className={`w-full h-10 rounded-xl border text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <Camera className="w-4 h-4 text-[#0F766E]" /> 창가 투광 실사 룩북 PNG
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <AdaptiveStudioFrame
      containerRef={layout.containerRef}
      mode={layout.mode}
      accentColor="#0F766E"
      bgClass={ui.bg}
      panelClass={ui.panel}
      borderClass={ui.border}
      btnClass={ui.btn}
      btnActiveClass={ui.btnAct}
      headerContent={headerContent}
      subBarContent={subBarContent}
      leftTitle="시트지·도안"
      rightTitle="납선·발주"
      leftPanel={leftPanel}
      rightPanel={rightPanel}
      mobileSheetActions={[
        { id: 'acrylic', label: '아크릴컷', icon: Scissors, onClick: handleExportAcrylicSvg },
        { id: 'kit', label: 'A4키트', icon: Printer, active: viewMode === 'kit', onClick: () => setViewMode('kit') }
      ]}
    >
      {/* ================================================================= */}
      {/* VIEW 1: 2D 정밀 글라스아트 CAD (줌/핀치/팬 + One-Euro 스마트펜 + 진짜 면분할) */}
      {/* ================================================================= */}
      {viewMode === 'cad' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2 sm:p-3 gap-2">
          {/* 1줄 정밀 도구 바 */}
          <div className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
            {[
              { id: 'fill', label: '시트지채우기', icon: PaintBucket },
              { id: 'split', label: '납선 면분할', icon: Scissors },
              { id: 'pen', label: '스마트펜', icon: PenTool },
              { id: 'select', label: '선택·정점', icon: MousePointer2 },
              { id: 'hole', label: '타공 Ø3.5', icon: CheckCircle2 }
            ].map((tl) => {
              const IC = tl.icon;
              return (
                <button
                  key={tl.id}
                  type="button"
                  onClick={() => setCadTool(tl.id)}
                  className={`h-[30px] px-2.5 rounded-lg border font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${cadTool === tl.id ? ui.btnAct : ui.btn}`}
                >
                  <IC className="w-3.5 h-3.5 shrink-0" /> {tl.label}
                </button>
              );
            })}

            {cadTool === 'pen' && (
              <label className="inline-flex items-center gap-1.5 px-2 font-mono text-[10.5px] shrink-0">
                <span className={ui.muted}>손떨림방지</span>
                <input type="range" min={0} max={100} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-16 accent-[#0F766E]" />
                <b>{stabilizerPct}%</b>
              </label>
            )}

            <span className="w-px h-4 bg-black/10 dark:bg-white/10 shrink-0" />

            <button type="button" onClick={() => setShowNumbers((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${showNumbers ? ui.btnAct : ui.btn}`}>
              <Hash className="w-3 h-3" /> 번호
            </button>
            <button type="button" onClick={() => setShowAcrylicCut((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showAcrylicCut ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}>
              아크릴컷선
            </button>
            <button type="button" onClick={() => setShowOrderSteps((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showOrderSteps ? ui.btnAct : ui.btn}`}>
              제작순서
            </button>
          </div>

          {/* 줌·핀치·팬 지원 메인 2D CAD 캔버스 */}
          <div className="flex-1 min-h-0 flex items-center justify-center relative">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
              <canvas
                ref={cadCanvasRef}
                onPointerDown={handleCadDown}
                onPointerMove={handleCadMove}
                onPointerUp={handleCadUp}
                onPointerCancel={handleCadUp}
                className={`w-full max-w-[740px] max-h-full aspect-[720/560] rounded-xl border shadow-sm touch-none ${
                  cadTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
                }`}
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }}
              />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: 실사 창가 Caustics 룩북 & WebGL 3D 실물 (내 도안 100% 반영) */}
      {/* ================================================================= */}
      {viewMode === 'showcase' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="flex items-center gap-1 overflow-x-auto no-sb">
              {[
                { id: 'window_sun', label: '창가 햇살(Caustics)', icon: Sun },
                { id: 'day_night', label: '주간/야간 점등', icon: Sparkles },
                { id: 'wood_stand', label: '우드 스탠드', icon: Layers },
                { id: '3d', label: '3D 실물(360°)', icon: Box }
              ].map((sc) => {
                const IC = sc.icon;
                return (
                  <button key={sc.id} type="button" onClick={() => setShowcaseMode(sc.id)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${showcaseMode === sc.id ? ui.btnAct : ui.btn}`}>
                    <IC className="w-3.5 h-3.5" /> {sc.label}
                  </button>
                );
              })}
            </div>

            {showcaseMode !== '3d' ? (
              <div className="flex items-center gap-1.5">
                {['1:1', '4:5', '9:16'].map((rt) => (
                  <button key={rt} type="button" onClick={() => setPromoRatio(rt)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold cursor-pointer ${promoRatio === rt ? ui.btnAct : ui.btn}`}>{rt}</button>
                ))}
                <button type="button" onClick={handleDownloadLookbookPng} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                  <Download className="w-3.5 h-3.5" /> PNG 저장
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold cursor-pointer ${autoRotate3D ? ui.btnAct : ui.btn}`}>
                360° 자동회전
              </button>
            )}
          </div>

          {showcaseMode === '3d' ? (
            <div className="flex-1 min-h-0 rounded-2xl overflow-hidden border relative shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }}>
              <div ref={threeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">3D 실물 렌더링 중...</div>
              )}
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center">
              <canvas ref={lookbookCanvasRef} className="max-w-full max-h-full w-auto h-auto rounded-2xl shadow-xl border border-black/10" />
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: 내 도안 실시간 반영 아크릴 전개도 & 레이저 발주 CAD */}
      {/* ================================================================= */}
      {viewMode === 'net' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="text-[12px] font-extrabold">
              내 도안 실시간 아크릴 전개도 · 총 {bom.panels}면 · 납선 {bom.totalLeadWithLossM}m
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handleExportAcrylicSvg} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                <FileCode2 className="w-3.5 h-3.5" /> 발주 1:1 SVG<PlanLockPill featureKey="acrylic_vector" />
              </button>
              <button type="button" onClick={handleExportAcrylicDxf} className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                <FileCode2 className="w-3.5 h-3.5" /> R12 DXF<PlanLockPill featureKey="acrylic_vector" />
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
              <canvas ref={netCanvasRef} className="w-full max-w-[860px] max-h-full aspect-[860/640] rounded-xl border shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }} />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 4: A4 1:1 원데이 DIY 키트 & 시트지/납선 재단 발주서 */}
      {/* ================================================================= */}
      {viewMode === 'kit' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="text-[12px] font-extrabold">
              A4 1:1 실측 도안 · 시트지 {bom.filmRows.length}색 ({bom.totalFilmCm2}cm²) · 납선 {bom.totalLeadWithLossM}m
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handlePrintKitA4} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                <Printer className="w-3.5 h-3.5" /> A4 1:1 인쇄 · PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  const c = kitCanvasRef.current;
                  if (!c) return;
                  c.toBlob((blob) => { if (blob) triggerFileDownload(blob, `${(doc.title || 'glassart').replace(/\s+/g, '_')}_A4_Kit.png`, 'image/png'); });
                  notify('DIY 키트 A4 PNG 저장됨');
                }}
                className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
              >
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto flex justify-center">
            <canvas ref={kitCanvasRef} className="w-full max-w-[640px] aspect-[840/1188] rounded-xl shadow-lg bg-white border border-black/10 shrink-0" />
          </div>
        </div>
      )}
    </AdaptiveStudioFrame>
  );
}
