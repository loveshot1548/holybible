// src/components/BlossomGlassArtStudioPro.js
// Blossom Atelier — 실루엣 스튜디오급 리얼 글라스아트 올인원 스튜디오 (도안 설계 → 공정 시뮬 → 실루엣·아크릴 재단 → A4 1:1 키트)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  CheckCircle2,
  Combine,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FilePlus2,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  Hash,
  ImagePlus,
  Layers,
  Lock,
  MousePointer2,
  Move,
  PaintBucket,
  PenTool,
  Pipette,
  Play,
  Printer,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  ShieldCheck,
  Sparkles,
  Spline,
  Sun,
  Trash2,
  Unlock,
  Wand2
} from 'lucide-react';
import {
  GLASS_DEFAULT_FILMS,
  GLASS_FILM_TYPES,
  GLASS_LEADLINE_COLORS,
  GLASS_LEADLINE_SPECS,
  PAPER_SIZE_PRESETS
} from './BlossomCraftSpecs';
import { OneEuroStabilizer, rdpSimplify } from './BlossomPrecisionVectorKernel';
import BlossomColorStudio from './BlossomColorStudio';
import BlossomGlassLeadOrderKit from './BlossomGlassLeadOrderKit';
import BlossomVectorQuickDock from './BlossomVectorDesignerKit';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import { flipPolygonLocal, rotatePolygonLocal, roundPolygonCorners, simplifyPolygonRdp } from './BlossomVectorSuperEngine';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';
import {
  alignGlassCells,
  analyzeGlassCraftQC,
  autoTraceImageToGlassCells,
  deleteVertexFromPoly,
  distToSegment,
  expandWithSymmetry,
  insertVertexOnPoly,
  mirrorPoly,
  offsetGlassPolygon,
  pointInPoly,
  polyAreaMm2,
  polyBounds,
  runGlassBooleanOp,
  sampleNodesToPoly,
  smoothPolygonChaikin,
  snapBoardPoint,
  splitPolygonWithLine,
  transformPoly
} from './BlossomGlassVectorEngine';
import {
  buildGlassWorkshopPrintHtml,
  buildSingleFilmSheetDxf,
  buildSingleFilmSheetSvg,
  computeColorSeparatedFilmSheets,
  renderSilhouetteFilmCutMatCanvas
} from './BlossomGlassExportEngine';
import {
  GLASS_FORM_PRESETS,
  GLASS_MASTER_DESIGNS,
  LIGHTBOX_KELVIN_PRESETS,
  buildGlassMasterOrderDxf,
  buildGlassMasterOrderSvg,
  computeAcrylicCutOutline,
  computeGlassBillOfMaterials,
  computeLeadlineFabricationOrder,
  createBlankGlassDocV30,
  renderGlassArtworkToCanvas,
  renderGlassDiyKitA4Canvas,
  renderGlassEngineeringNetCanvas
} from './BlossomGlassArtEngine';
import {
  APPEARANCE_VIEW_MODES,
  GLASS_5_LAYERS,
  SUBSTRATE_SPECS,
  WORKFLOW_6_STAGES,
  analyzeOpticalAndPhysicsWarnings,
  buildGlassBomCsv,
  buildIllustrator4ArtboardSvg,
  buildIllustratorProductionJsx,
  buildIllustratorTemplateJsx,
  computeSheetFitOptimization,
  detectPokaYokeRisks
} from './BlossomGlassProductionKit';

const GLASS_DOC_STORAGE_KEY = 'blossom_glass_art_ultimate_doc_v40';
const GLASS_CUSTOM_FILMS_KEY = 'blossom_glass_custom_films_v15';

function uid(prefix = 'gl') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

function makeGlassShapePoly(kind, cx, cy, r = 24) {
  const mkCircle = (n, rx = r, ry = r, rotOffset = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + rotOffset;
      return { x: Number((cx + Math.cos(a) * rx).toFixed(2)), y: Number((cy + Math.sin(a) * ry).toFixed(2)) };
    });

  if (kind === 'circle') return mkCircle(28);
  if (kind === 'hex') return mkCircle(6, r, r, -Math.PI / 2);
  if (kind === 'octagon') return mkCircle(8, r, r, Math.PI / 8);
  if (kind === 'diamond') {
    return [
      { x: cx, y: Number((cy - r * 1.25).toFixed(2)) },
      { x: Number((cx + r * 0.85).toFixed(2)), y: cy },
      { x: cx, y: Number((cy + r * 1.25).toFixed(2)) },
      { x: Number((cx - r * 0.85).toFixed(2)), y: cy }
    ];
  }
  if (kind === 'arch') {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI + (i / 16) * Math.PI;
      pts.push({ x: Number((cx + Math.cos(a) * r * 0.85).toFixed(2)), y: Number((cy - r * 0.25 + Math.sin(a) * r * 0.85).toFixed(2)) });
    }
    pts.push({ x: Number((cx + r * 0.85).toFixed(2)), y: Number((cy + r * 1.1).toFixed(2)) });
    pts.push({ x: Number((cx - r * 0.85).toFixed(2)), y: Number((cy + r * 1.1).toFixed(2)) });
    return pts;
  }
  if (kind === 'rect') {
    return [
      { x: Number((cx - r).toFixed(2)), y: Number((cy - r * 0.78).toFixed(2)) },
      { x: Number((cx + r).toFixed(2)), y: Number((cy - r * 0.78).toFixed(2)) },
      { x: Number((cx + r).toFixed(2)), y: Number((cy + r * 0.78).toFixed(2)) },
      { x: Number((cx - r).toFixed(2)), y: Number((cy + r * 0.78).toFixed(2)) }
    ];
  }
  if (kind === 'star') {
    return Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r * 1.1 : r * 0.48;
      return { x: Number((cx + Math.cos(a) * rr).toFixed(2)), y: Number((cy + Math.sin(a) * rr).toFixed(2)) };
    });
  }
  if (kind === 'petal') {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const rx = r * 0.62 * Math.sin(t * Math.PI);
      pts.push({ x: Number((cx + rx).toFixed(2)), y: Number((cy - r + t * r * 2).toFixed(2)) });
    }
    for (let i = 11; i >= 1; i--) {
      const t = i / 12;
      const rx = r * 0.62 * Math.sin(t * Math.PI);
      pts.push({ x: Number((cx - rx).toFixed(2)), y: Number((cy - r + t * r * 2).toFixed(2)) });
    }
    return pts;
  }
  if (kind === 'leaf') {
    return [
      { x: cx, y: Number((cy - r * 1.25).toFixed(2)) },
      { x: Number((cx + r * 0.68).toFixed(2)), y: Number((cy - r * 0.42).toFixed(2)) },
      { x: Number((cx + r * 0.72).toFixed(2)), y: Number((cy + r * 0.42).toFixed(2)) },
      { x: cx, y: Number((cy + r * 1.25).toFixed(2)) },
      { x: Number((cx - r * 0.72).toFixed(2)), y: Number((cy + r * 0.42).toFixed(2)) },
      { x: Number((cx - r * 0.68).toFixed(2)), y: Number((cy - r * 0.42).toFixed(2)) }
    ];
  }
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return { x: Number((cx + (hx / 16) * r).toFixed(2)), y: Number((cy + (hy / 16) * r).toFixed(2)) };
  });
}

const FABRICATION_STEPS = [
  { id: 1, title: '1단계 · 유리/아크릴 탈지 & 뒷면 반전 도안 고정', desc: '투명 아크릴 양면 보호필름을 제거하고 알코올 스왑으로 유분을 닦은 뒤, [뒷면 반전 도안] 위에 아크릴 뒷면이 위로 오도록 마스킹테이프로 고정합니다.' },
  { id: 2, title: '2단계 · 뒷면 컬러 시트지 재단 & 기포 제거 부착', desc: '아래 시트지 색상을 선택해 해당 번호 셀 위치를 확인하세요. 납선 중심선보다 +1.5mm 여유 있게 자른 시트지를 헤라로 중앙→바깥쪽으로 밀어 부착합니다.' },
  { id: 3, title: '3단계 · 앞면 뒤집기 & 내부 납선 순차 시공', desc: '아크릴을 뒤집어 정방향 도안에 맞춘 뒤, 중심부 짧은 곡선부터 외곽 방향으로 납선을 순서대로 붙여 나갑니다.' },
  { id: 4, title: '4단계 · 외곽 프레임 납선 & 45° 마이터 본폴더 압착', desc: '청록 원으로 표시된 모든 교차점을 칼날로 45° 맞대기 커팅해 단차를 없애고, 본폴더(우드스틱)로 꾹 눌러 납선을 단단히 압착합니다.' },
  { id: 5, title: '5단계 · 라이트테이블 투광 검수 & 부자재 완성', desc: '광학 라이트테이블을 켜서 필름 틈새 빛샘과 기포를 최종 확인하고, 상단 타공 홀에 O링/체인 또는 스탠드를 결합해 작품을 완성합니다.' }
];

export default function BlossomGlassArtStudioPro({ isDark = false, onNotify, initialTracePayload = null, onConsumeInitialTrace = null }) {
  const layout = useAdaptiveStudioLayout();

  const [doc, setDoc] = useState(() => {
    const saved = safeStorage.load(GLASS_DOC_STORAGE_KEY, null);
    return saved && Array.isArray(saved.cells) ? saved : createBlankGlassDocV30('blank_a4');
  });
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const [viewMode, setViewMode] = useState('cad');
  const [cutMatSubView, setCutMatSubView] = useState('silhouette');

  const [cadTool, setCadTool] = useState('select');
  const [activeFilmId, setActiveFilmId] = useState(GLASS_DEFAULT_FILMS[2].id);
  const [selectedCellIds, setSelectedCellIds] = useState([]);
  const [mirrorDrawMode, setMirrorDrawMode] = useState('none');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [snapGridMm, setSnapGridMm] = useState(1);
  const [stabilizerPct, setStabilizerPct] = useState(72);

  const [mirrorBackside, setMirrorBackside] = useState(false);
  const [lightboxOn, setLightboxOn] = useState(false);
  const [kelvinId, setKelvinId] = useState('k4000');
  const [lightboxPower, setLightboxPower] = useState(85);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showAcrylicCut, setShowAcrylicCut] = useState(true);
  const [showQcOverlay, setShowQcOverlay] = useState(false);
  const [appearanceMode, setAppearanceMode] = useState('preview');
  const [substrate, setSubstrate] = useState('glass');
  const [safeMarginMm, setSafeMarginMm] = useState(5);
  const [showSafeGuide, setShowSafeGuide] = useState(true);
  const [showWorkSymbols, setShowWorkSymbols] = useState(false);
  const [workflowTipOpen, setWorkflowTipOpen] = useState(false);
  const [layerVis, setLayerVis] = useState({ info: true, lead: true, film: true, sketch: true, guide: true });

  const [processStep, setProcessStep] = useState(2);
  const [processHighlightFilmId, setProcessHighlightFilmId] = useState('');
  const [processLeadProgress, setProcessLeadProgress] = useState(999);
  const [processAutoPlaying, setProcessAutoPlaying] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState({});

  const [filmOverlapMm, setFilmOverlapMm] = useState(1.5);
  const [matMirrorBackside, setMatMirrorBackside] = useState(true);
  const [matRegMarks, setMatRegMarks] = useState(true);
  const [activeFilmSheetIdx, setActiveFilmSheetIdx] = useState(0);

  const [kitSideMode, setKitSideMode] = useState('front');
  const [brandTag, setBrandTag] = useState('@blossom_topper_');

  const [traceImg, setTraceImg] = useState(null);
  const [traceOpacity, setTraceOpacity] = useState(0.32);
  const [autoTraceThreshold, setAutoTraceThreshold] = useState(135);
  const traceFileRef = useRef(null);
  const jsonImportRef = useRef(null);

  const [customFilms, setCustomFilms] = useState(() => safeStorage.load(GLASS_CUSTOM_FILMS_KEY, []));
  const [newFilmName, setNewFilmName] = useState('');
  const [newFilmColor, setNewFilmColor] = useState('#7FB3D5');
  const [newFilmType, setNewFilmType] = useState('waterglass');

  const [leftTab, setLeftTab] = useState('films');
  const [rightTab, setRightTab] = useState('props');

  const [splitLineDraft, setSplitLineDraft] = useState(null);
  const [freehandDraft, setFreehandDraft] = useState(null);
  const [bezierNodes, setBezierNodes] = useState([]);
  const [bezierCursor, setBezierCursor] = useState(null);
  const [bezierDragIdx, setBezierDragIdx] = useState(-1);
  const [marqueeBox, setMarqueeBox] = useState(null);
  const [snapGuide, setSnapGuide] = useState(null);
  const [cursorMm, setCursorMm] = useState({ x: 0, y: 0 });
  const stabRef = useRef(null);
  const dragRef = useRef(null);

  const cadCanvasRef = useRef(null);
  const processCanvasRef = useRef(null);
  const matCanvasRef = useRef(null);
  const netCanvasRef = useRef(null);
  const kitCanvasRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const allFilms = useMemo(() => [...GLASS_DEFAULT_FILMS, ...customFilms], [customFilms]);
  const filmsMap = useMemo(() => {
    const m = {};
    allFilms.forEach((f) => { m[f.id] = f; });
    return m;
  }, [allFilms]);

  const kelvinMeta = useMemo(
    () => LIGHTBOX_KELVIN_PRESETS.find((k) => k.id === kelvinId) || LIGHTBOX_KELVIN_PRESETS[1],
    [kelvinId]
  );
  const acrylicOutline = useMemo(() => computeAcrylicCutOutline(doc), [doc]);
  const bom = useMemo(() => computeGlassBillOfMaterials(doc, filmsMap), [doc, filmsMap]);
  const sheetFit = useMemo(() => computeSheetFitOptimization(bom), [bom]);
  const opticalDiag = useMemo(
    () => analyzeOpticalAndPhysicsWarnings(doc, filmsMap, { substrate, kelvinId, lightboxOn }),
    [doc, filmsMap, substrate, kelvinId, lightboxOn]
  );
  const qc = useMemo(
    () => analyzeGlassCraftQC(doc, { substrate, isCoatedLead: opticalDiag.isCoatedLead }),
    [doc, substrate, opticalDiag.isCoatedLead]
  );
  const pokaYokePairs = useMemo(() => detectPokaYokeRisks(doc), [doc]);
  const leadOrder = useMemo(() => computeLeadlineFabricationOrder(doc), [doc]);
  const filmCutSheets = useMemo(
    () => computeColorSeparatedFilmSheets(doc, filmsMap, { filmOverlapMm, mirrorForBackside: matMirrorBackside }),
    [doc, filmsMap, filmOverlapMm, matMirrorBackside]
  );

  const primarySelId = selectedCellIds[0] || null;
  const selectedCell = useMemo(
    () => (doc.cells || []).find((c) => c.id === primarySelId) || null,
    [doc.cells, primarySelId]
  );

  useEffect(() => {
    safeStorage.save(GLASS_DOC_STORAGE_KEY, doc);
  }, [doc]);

  useEffect(() => {
    if (!initialTracePayload?.src) return;
    const im = new Image();
    im.onload = () => {
      setTraceImg(im);
      setViewMode('cad');
      const traced = autoTraceImageToGlassCells(im, doc.boardW || 160, doc.boardH || 160, allFilms, {
        threshold: autoTraceThreshold,
        minCellAreaMm2: 35,
        simplifyEps: 1.4
      });
      if (traced.length > 0) {
        commitDoc((prev) => ({
          ...prev,
          title: initialTracePayload.name ? initialTracePayload.name.replace(/\s*\([^)]*\)\s*$/, '') : prev.title,
          cells: traced
        }));
        setSelectedCellIds(traced.map((c) => c.id));
        setCadTool('fill');
        notify(`누끼 → 글라스아트 자동 변환 완료! 유리 셀 ${traced.length}개가 생성되었습니다. 시트지 색상을 눌러 채워보세요.`);
      } else {
        setLeftTab('shapes');
        notify('누끼 이미지를 밑그림으로 불러왔습니다. 좌측 [도형·트레이스]에서 감도를 조절해 셀을 추출하거나 베지어 펜(P)으로 그려보세요.');
      }
      if (typeof onConsumeInitialTrace === 'function') onConsumeInitialTrace();
    };
    im.src = initialTracePayload.src;
  }, [initialTracePayload?.ts]);

  useEffect(() => {
    if (activeFilmSheetIdx >= filmCutSheets.length && filmCutSheets.length > 0) {
      setActiveFilmSheetIdx(0);
    }
  }, [filmCutSheets.length, activeFilmSheetIdx]);

  useEffect(() => {
    if (!processAutoPlaying || viewMode !== 'process' || processStep !== 3) return undefined;
    const total = Math.max(1, leadOrder.length);
    const id = setInterval(() => {
      setProcessLeadProgress((prev) => {
        if (prev >= total) {
          setProcessAutoPlaying(false);
          return total;
        }
        return prev + 1;
      });
    }, 520);
    return () => clearInterval(id);
  }, [processAutoPlaying, viewMode, processStep, leadOrder.length]);

  const commitDoc = useCallback((updater, pushUndo = true) => {
    setDoc((prev) => {
      if (pushUndo) {
        setUndoStack((u) => [prev, ...u.slice(0, 39)]);
        setRedoStack([]);
      }
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const renumbered = (next.cells || []).map((c, idx) => ({ ...c, num: idx + 1 }));
      return { ...next, cells: renumbered };
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [doc, ...r.slice(0, 39)]);
    setUndoStack(rest);
    setDoc(prev);
    setSelectedCellIds([]);
  }, [undoStack, doc]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [doc, ...u.slice(0, 39)]);
    setRedoStack(rest);
    setDoc(next);
    setSelectedCellIds([]);
  }, [redoStack, doc]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedCellIds.length) return;
    const delSet = new Set(selectedCellIds);
    commitDoc((prev) => ({
      ...prev,
      cells: (prev.cells || []).filter((c) => !delSet.has(c.id) || c.locked)
    }));
    setSelectedCellIds([]);
    notify('선택한 유리 셀을 삭제했습니다.');
  }, [selectedCellIds, commitDoc, notify]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedCellIds.length) return;
    const selSet = new Set(selectedCellIds);
    const clones = (doc.cells || [])
      .filter((c) => selSet.has(c.id))
      .map((c) => ({
        ...c,
        id: uid('cell'),
        name: `${c.name} 복제`,
        points: transformPoly(c.points, { dx: 8, dy: 8 })
      }));
    if (!clones.length) return;
    commitDoc((prev) => ({ ...prev, cells: [...prev.cells, ...clones] }));
    setSelectedCellIds(clones.map((c) => c.id));
    notify(`${clones.length}개 셀 복제 완료`);
  }, [selectedCellIds, doc.cells, commitDoc, notify]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        if (bezierNodes.length > 0) {
          e.preventDefault();
          setBezierNodes((prev) => prev.slice(0, -1));
        } else if (selectedCellIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
        return;
      }
      if (key === 'escape') {
        setBezierNodes([]);
        setBezierCursor(null);
        setSplitLineDraft(null);
        setFreehandDraft(null);
        setSelectedCellIds([]);
        return;
      }
      if (key === 'v') setCadTool('select');
      else if (key === 'a') setCadTool('node');
      else if (key === 'p') setCadTool('bezier');
      else if (key === 'k') setCadTool('split');
      else if (key === 'b') setCadTool('freehand');
      else if (key === 'g') setCadTool('fill');
      else if (key === 'i') setCadTool('eyedropper');
      else if (key === 'm') setMirrorBackside((v) => !v);
      else if (key === 'l') setLightboxOn((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, bezierNodes.length, selectedCellIds.length]);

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
    notify(`판재 규격 → ${preset.label} (${preset.w}×${preset.h}mm)`);
  };

  const handleLoadMasterDesign = (design) => {
    commitDoc(design.buildDoc());
    setSelectedCellIds([]);
    setMirrorBackside(false);
    setCadTool('fill');
    notify(`[${design.label}] 정밀 마스터 도안 로드 완료`);
  };

  const handleNewBlank = () => {
    commitDoc(createBlankGlassDocV30('blank_a4'));
    setSelectedCellIds([]);
    setTraceImg(null);
    setBezierNodes([]);
    setMirrorBackside(false);
    setCadTool('bezier');
    notify('새 A4 백지(210×297mm)가 준비되었습니다.');
  };

  const handleAddShape = (kind, label) => {
    const cx = doc.boardW / 2;
    const cy = doc.boardH / 2;
    const r = Math.min(doc.boardW, doc.boardH) * 0.17;
    const basePts = makeGlassShapePoly(kind, cx, cy, r);
    const symPolys = expandWithSymmetry(basePts, mirrorDrawMode, doc.boardW, doc.boardH);
    const created = symPolys.map((pts, i) => ({
      id: uid('cell'),
      num: (doc.cells || []).length + i + 1,
      name: i === 0 ? `${label} 셀` : `${label} 대칭 ${i}`,
      filmId: activeFilmId,
      points: pts,
      isMirror: false,
      locked: false,
      hidden: false
    }));
    commitDoc((prev) => ({ ...prev, cells: [...(prev.cells || []), ...created] }));
    setSelectedCellIds(created.map((c) => c.id));
    setCadTool('select');
    notify(`[${label}] ${created.length}개 셀 추가됨 — 납선 면분할(K)로 자유롭게 분할하세요.`);
  };

  const handleBooleanOp = (op) => {
    if (selectedCellIds.length < 2) return notify('Shift+클릭으로 2개 이상의 유리 셀을 선택해 주세요.');
    const resPolys = runGlassBooleanOp(doc.cells, selectedCellIds, op);
    if (!resPolys || !resPolys.length) return notify('선택한 셀이 서로 겹치지 않아 연산할 수 없습니다.');
    const selSet = new Set(selectedCellIds);
    const first = doc.cells.find((c) => c.id === selectedCellIds[0]);
    const labelMap = { union: '합치기', subtract: '빼기', intersect: '교차' };
    const newCells = resPolys.map((pts, i) => ({
      id: uid('bool'),
      num: 1,
      name: `${first?.name || '유리'} (${labelMap[op]}${resPolys.length > 1 ? ` ${i + 1}` : ''})`,
      filmId: first?.filmId || activeFilmId,
      points: pts,
      isMirror: false,
      locked: false,
      hidden: false
    }));
    commitDoc((prev) => ({
      ...prev,
      cells: [...prev.cells.filter((c) => !selSet.has(c.id)), ...newCells]
    }));
    setSelectedCellIds(newCells.map((c) => c.id));
    notify(`패스파인더 [${labelMap[op]}] 완료 (${newCells.length}개 셀 생성)`);
  };

  const handleOffsetSelected = (offsetMm) => {
    if (!selectedCell) return;
    const offPts = offsetGlassPolygon(selectedCell.points, offsetMm);
    if (!offPts) return notify('오프셋을 적용할 수 없는 형태입니다.');
    const newCell = {
      id: uid('off'),
      num: 1,
      name: `${selectedCell.name} (${offsetMm > 0 ? `+${offsetMm}` : offsetMm}mm)`,
      filmId: activeFilmId,
      points: offPts,
      isMirror: false,
      locked: false,
      hidden: false
    };
    commitDoc((prev) => ({ ...prev, cells: [...prev.cells, newCell] }));
    setSelectedCellIds([newCell.id]);
    notify(`오프셋 ${offsetMm > 0 ? `+${offsetMm}` : offsetMm}mm 셀 생성됨`);
  };

  const handleSmoothSelected = () => {
    if (!selectedCell) return;
    const smoothed = smoothPolygonChaikin(selectedCell.points, 1, true);
    const simplified = rdpSimplify(smoothed, 0.7);
    commitDoc((prev) => ({
      ...prev,
      cells: prev.cells.map((c) => (c.id === selectedCell.id ? { ...c, points: simplified } : c))
    }));
    notify(`곡선 스무딩 완료 (정점 ${simplified.length}개)`);
  };

  const handleAlignSelected = (alignMode) => {
    if (!selectedCellIds.length) return;
    commitDoc((prev) => ({
      ...prev,
      cells: alignGlassCells(prev.cells, selectedCellIds, alignMode, prev.boardW, prev.boardH)
    }));
  };

  const handleRunAutoTrace = () => {
    if (!traceImg) return notify('먼저 밑그림 또는 스케치 사진을 업로드해 주세요.');
    const traced = autoTraceImageToGlassCells(traceImg, doc.boardW, doc.boardH, allFilms, {
      threshold: autoTraceThreshold,
      minCellAreaMm2: 40,
      simplifyEps: 1.5
    });
    if (!traced.length) {
      return notify('인식된 폐영역이 없습니다. 선화 감도 슬라이더를 조절한 뒤 다시 시도해 주세요.');
    }
    commitDoc((prev) => ({ ...prev, cells: [...(prev.cells || []), ...traced] }));
    setSelectedCellIds(traced.map((c) => c.id));
    notify(`자동 도안 인식 완료! ${traced.length}개의 편집 가능한 스테인드글라스 셀이 생성되었습니다.`);
  };

  const commitBezierPath = (closed = true) => {
    if (bezierNodes.length < 2) {
      setBezierNodes([]);
      setBezierCursor(null);
      return;
    }
    const sampled = sampleNodesToPoly(bezierNodes, closed, 10);
    if (closed && sampled.length >= 3) {
      const symPolys = expandWithSymmetry(sampled, mirrorDrawMode, doc.boardW, doc.boardH);
      const created = symPolys.map((pts, i) => ({
        id: uid('bez'),
        num: 1,
        name: i === 0 ? '베지어 유리 셀' : `베지어 대칭 ${i}`,
        filmId: activeFilmId,
        points: pts,
        isMirror: false,
        locked: false,
        hidden: false
      }));
      commitDoc((prev) => ({ ...prev, cells: [...prev.cells, ...created] }));
      setSelectedCellIds(created.map((c) => c.id));
      notify(`정밀 베지어 유리 셀 ${created.length}개 생성됨`);
    } else {
      const symLines = expandWithSymmetry(sampled, mirrorDrawMode, doc.boardW, doc.boardH);
      const created = symLines.map((pts) => ({ id: uid('ln'), points: pts }));
      commitDoc((prev) => ({ ...prev, extraLines: [...(prev.extraLines || []), ...created] }));
      notify('곡선 납선 추가됨');
    }
    setBezierNodes([]);
    setBezierCursor(null);
    setBezierDragIdx(-1);
  };

  const getCadTransform = useCallback(() => {
    const W = 760;
    const H = 580;
    const padL = 38;
    const padT = 32;
    const padR = 20;
    const padB = 26;
    const bw = Math.max(60, doc.boardW || 210);
    const bh = Math.max(60, doc.boardH || 297);
    const scale = Math.min((W - padL - padR) / bw, (H - padT - padB) / bh);
    const offX = padL + (W - padL - padR - bw * scale) / 2;
    const offY = padT + (H - padT - padB - bh * scale) / 2;
    return { W, H, bw, bh, scale, offX, offY };
  }, [doc.boardW, doc.boardH]);

  const clientToBoardMm = useCallback((e, allowSnap = false) => {
    const c = cadCanvasRef.current;
    if (!c) return { x: 0, y: 0, type: 'free', guideX: null, guideY: null };
    const rect = c.getBoundingClientRect();
    const { W, H, bw, scale, offX, offY } = getCadTransform();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
    let rawX = (cx - offX) / Math.max(0.01, scale);
    const rawY = (cy - offY) / Math.max(0.01, scale);
    if (mirrorBackside) rawX = bw - rawX;
    const raw = { x: Number(rawX.toFixed(2)), y: Number(rawY.toFixed(2)) };
    if (!allowSnap) return { ...raw, type: 'free', guideX: null, guideY: null };
    return snapBoardPoint(raw, doc, { snapGridMm, snapEnabled, excludeCellIds: dragRef.current ? selectedCellIds : [] });
  }, [getCadTransform, mirrorBackside, doc, snapGridMm, snapEnabled, selectedCellIds]);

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

    ctx.fillStyle = lightboxOn ? kelvinMeta.bgHex : (isDark ? '#14171C' : '#F1EFEA');
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = lightboxOn ? '#1D222C' : (isDark ? '#1B2027' : '#FFFFFF');
    ctx.fillRect(offX, offY, bw * scale, bh * scale);

    if (lightboxOn) {
      const lbg = ctx.createRadialGradient(
        offX + (bw * scale) / 2,
        offY + (bh * scale) / 2,
        16,
        offX + (bw * scale) / 2,
        offY + (bh * scale) / 2,
        Math.max(bw, bh) * scale * 0.65
      );
      lbg.addColorStop(0, `rgba(255,252,240,${0.26 * (lightboxPower / 100)})`);
      lbg.addColorStop(1, 'rgba(15,23,42,0.05)');
      ctx.fillStyle = lbg;
      ctx.fillRect(offX, offY, bw * scale, bh * scale);
    }

    for (let x = 0; x <= bw; x += 10) {
      const px = offX + x * scale;
      ctx.strokeStyle = x % 50 === 0
        ? (isDark || lightboxOn ? 'rgba(255,255,255,0.12)' : 'rgba(15,118,110,0.16)')
        : (isDark || lightboxOn ? 'rgba(255,255,255,0.04)' : 'rgba(15,118,110,0.06)');
      ctx.lineWidth = x % 50 === 0 ? 1 : 0.7;
      ctx.beginPath(); ctx.moveTo(px, offY); ctx.lineTo(px, offY + bh * scale); ctx.stroke();
    }
    for (let y = 0; y <= bh; y += 10) {
      const py = offY + y * scale;
      ctx.strokeStyle = y % 50 === 0
        ? (isDark || lightboxOn ? 'rgba(255,255,255,0.12)' : 'rgba(15,118,110,0.16)')
        : (isDark || lightboxOn ? 'rgba(255,255,255,0.04)' : 'rgba(15,118,110,0.06)');
      ctx.lineWidth = y % 50 === 0 ? 1 : 0.7;
      ctx.beginPath(); ctx.moveTo(offX, py); ctx.lineTo(offX + bw * scale, py); ctx.stroke();
    }

    if (mirrorDrawMode !== 'none') {
      ctx.save();
      ctx.strokeStyle = 'rgba(15,118,110,0.58)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      if (mirrorDrawMode === 'vertical' || mirrorDrawMode === 'quad') {
        const mx = offX + (bw / 2) * scale;
        ctx.beginPath(); ctx.moveTo(mx, offY); ctx.lineTo(mx, offY + bh * scale); ctx.stroke();
      }
      if (mirrorDrawMode === 'horizontal' || mirrorDrawMode === 'quad') {
        const my = offY + (bh / 2) * scale;
        ctx.beginPath(); ctx.moveTo(offX, my); ctx.lineTo(offX + bw * scale, my); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.fillStyle = isDark || lightboxOn ? '#94A3B8' : '#64748B';
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= bw; x += 20) ctx.fillText(String(x), offX + x * scale, offY - 8);
    ctx.textAlign = 'right';
    for (let y = 0; y <= bh; y += 20) ctx.fillText(String(y), offX - 6, offY + y * scale + 3);
    ctx.textAlign = 'left';

    if (traceImg && layerVis.sketch) {
      ctx.save();
      ctx.globalAlpha = traceOpacity;
      const r = Math.min((bw * scale) / traceImg.width, (bh * scale) / traceImg.height);
      const tw = traceImg.width * r;
      const th = traceImg.height * r;
      if (mirrorBackside) {
        ctx.translate(offX + bw * scale, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(traceImg, (bw * scale - tw) / 2, offY + (bh * scale - th) / 2, tw, th);
      } else {
        ctx.drawImage(traceImg, offX + (bw * scale - tw) / 2, offY + (bh * scale - th) / 2, tw, th);
      }
      ctx.restore();
    }

    renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
      offX,
      offY,
      scale,
      lightboxOn,
      kelvinTint: kelvinMeta.tint,
      lightboxPower: lightboxPower / 100,
      mirrorBackside,
      showNumbers,
      showAcrylicCut,
      showQcOverlay,
      qcData: qc,
      selectedCellIds,
      acrylicOutline,
      appearanceMode,
      substrate,
      layerVis,
      safeMarginMm,
      showSafeGuide,
      showWorkSymbols,
      showScaleBar: true,
      renderAcrylicBody: true
    });

    const toScreenX = (mx) => offX + (mirrorBackside ? bw - mx : mx) * scale;
    const toScreenY = (my) => offY + my * scale;

    if (snapGuide) {
      ctx.save();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 1.0;
      ctx.setLineDash([4, 3]);
      if (snapGuide.guideX !== null) {
        const sx = toScreenX(snapGuide.guideX);
        ctx.beginPath(); ctx.moveTo(sx, offY); ctx.lineTo(sx, offY + bh * scale); ctx.stroke();
      }
      if (snapGuide.guideY !== null) {
        const sy = toScreenY(snapGuide.guideY);
        ctx.beginPath(); ctx.moveTo(offX, sy); ctx.lineTo(offX + bw * scale, sy); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (snapGuide.type === 'vertex' || snapGuide.type === 'midpoint') {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(toScreenX(snapGuide.x), toScreenY(snapGuide.y), 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (cadTool === 'bezier' && bezierNodes.length > 0) {
      const previewNodes = bezierCursor && bezierDragIdx < 0 ? [...bezierNodes, bezierCursor] : bezierNodes;
      const sampled = sampleNodesToPoly(previewNodes, false, 10);
      ctx.save();
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      sampled.forEach((p, i) => {
        if (i === 0) ctx.moveTo(toScreenX(p.x), toScreenY(p.y));
        else ctx.lineTo(toScreenX(p.x), toScreenY(p.y));
      });
      ctx.stroke();
      ctx.setLineDash([]);
      bezierNodes.forEach((nd, idx) => {
        if (nd.hx1 !== undefined && nd.hx2 !== undefined) {
          ctx.strokeStyle = '#0EA5E9';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(toScreenX(nd.hx1), toScreenY(nd.hy1));
          ctx.lineTo(toScreenX(nd.hx2), toScreenY(nd.hy2));
          ctx.stroke();
          ctx.fillStyle = '#0EA5E9';
          ctx.beginPath(); ctx.arc(toScreenX(nd.hx1), toScreenY(nd.hy1), 3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(toScreenX(nd.hx2), toScreenY(nd.hy2), 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = idx === 0 ? '#F59E0B' : '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.fillRect(toScreenX(nd.x) - 3.5, toScreenY(nd.y) - 3.5, 7, 7);
        ctx.strokeRect(toScreenX(nd.x) - 3.5, toScreenY(nd.y) - 3.5, 7, 7);
      });
      ctx.restore();
    }

    if (splitLineDraft) {
      const ax = toScreenX(splitLineDraft.a.x);
      const ay = toScreenY(splitLineDraft.a.y);
      const bx = toScreenX(splitLineDraft.b.x);
      const by = toScreenY(splitLineDraft.b.y);
      const lenMm = Math.hypot(splitLineDraft.b.x - splitLineDraft.a.x, splitLineDraft.b.y - splitLineDraft.a.y);
      ctx.save();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.roundRect(bx + 8, by - 18, 62, 18, 4); ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText(`${lenMm.toFixed(1)}mm`, bx + 14, by - 6);
      ctx.restore();
    }

    if (freehandDraft && freehandDraft.length >= 2) {
      ctx.save();
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = Math.max(2, (doc.leadMm || 3) * scale * 0.65);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      freehandDraft.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(toScreenX(pt.x), toScreenY(pt.y));
        else ctx.lineTo(toScreenX(pt.x), toScreenY(pt.y));
      });
      ctx.stroke();
      ctx.restore();
    }

    if (marqueeBox) {
      const x1 = toScreenX(marqueeBox.a.x);
      const y1 = toScreenY(marqueeBox.a.y);
      const x2 = toScreenX(marqueeBox.b.x);
      const y2 = toScreenY(marqueeBox.b.y);
      ctx.save();
      ctx.fillStyle = 'rgba(14,165,233,0.12)';
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.fillRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (mirrorBackside) {
      ctx.fillStyle = 'rgba(15,118,110,0.92)';
      ctx.beginPath(); ctx.roundRect(W - 194, 8, 182, 22, 6); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 10.5px Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('뒷면 필름 부착 모드 (좌우반전)', W - 103, 22.5);
    }

    ctx.restore();
  }, [
    viewMode, doc, filmsMap, getCadTransform, lightboxOn, kelvinMeta, lightboxPower, isDark,
    mirrorBackside, mirrorDrawMode, showNumbers, showAcrylicCut, showQcOverlay, qc,
    selectedCellIds, acrylicOutline, traceImg, traceOpacity, snapGuide, cadTool,
    bezierNodes, bezierCursor, bezierDragIdx, splitLineDraft, freehandDraft, marqueeBox
  ]);

  useEffect(() => {
    if (viewMode !== 'process' || !processCanvasRef.current) return;
    const c = processCanvasRef.current;
    const W = 760;
    const H = 560;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== W * dpr || c.height !== H * dpr) {
      c.width = W * dpr;
      c.height = H * dpr;
    }
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isBack = processStep === 1 || processStep === 2;
    const isLight = processStep === 5;
    ctx.fillStyle = isLight ? '#10141C' : (isDark ? '#14171C' : '#F2F0EC');
    ctx.fillRect(0, 0, W, H);

    const bw = Math.max(60, doc.boardW || 210);
    const bh = Math.max(60, doc.boardH || 297);
    const sc = Math.min((W - 80) / bw, (H - 80) / bh);
    const offX = (W - bw * sc) / 2;
    const offY = (H - bh * sc) / 2;

    renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
      offX,
      offY,
      scale: sc,
      mirrorBackside: isBack,
      lineArtOnly: processStep === 1,
      lightboxOn: isLight,
      kelvinTint: kelvinMeta.tint,
      lightboxPower: 0.92,
      showNumbers: processStep <= 3,
      showAcrylicCut: processStep === 1 || processStep === 4,
      showQcOverlay: processStep === 4 || processStep === 5,
      qcData: qc,
      highlightFilmId: processStep === 2 ? (processHighlightFilmId || null) : null,
      activeLeadLimit: processStep === 3 ? processLeadProgress : null,
      acrylicOutline,
      renderAcrylicBody: true
    });
    ctx.restore();
  }, [viewMode, processStep, processHighlightFilmId, processLeadProgress, doc, filmsMap, isDark, kelvinMeta, qc, acrylicOutline, appearanceMode, substrate, layerVis, safeMarginMm, showSafeGuide, showWorkSymbols]);

  useEffect(() => {
    if (viewMode !== 'cutmat') return;
    if (cutMatSubView === 'silhouette' && matCanvasRef.current && filmCutSheets[activeFilmSheetIdx]) {
      renderSilhouetteFilmCutMatCanvas(matCanvasRef.current, filmCutSheets[activeFilmSheetIdx], {
        isDark,
        showRegMarks: matRegMarks
      });
    } else if (cutMatSubView === 'acrylic' && netCanvasRef.current) {
      renderGlassEngineeringNetCanvas(netCanvasRef.current, doc, filmsMap, { isDark });
    }
  }, [viewMode, cutMatSubView, filmCutSheets, activeFilmSheetIdx, matRegMarks, doc, filmsMap, isDark]);

  useEffect(() => {
    if (viewMode !== 'kit' || !kitCanvasRef.current) return;
    renderGlassDiyKitA4Canvas(kitCanvasRef.current, doc, filmsMap, bom, brandTag, {
      mirrorBackside: kitSideMode === 'back',
      lineArtOnly: kitSideMode === 'lineart',
      showQcOverlay: kitSideMode === 'front'
    });
  }, [viewMode, doc, filmsMap, bom, brandTag, kitSideMode]);

  const handleCadDown = (e) => {
    const snapped = clientToBoardMm(e, true);
    const raw = clientToBoardMm(e, false);
    const pt = { x: snapped.x, y: snapped.y };
    setSnapGuide(snapped.type !== 'free' ? snapped : null);

    if (cadTool === 'hole') {
      const nh = { id: uid('h'), x: pt.x, y: pt.y, diaMm: 3.5 };
      commitDoc((prev) => ({ ...prev, holes: [...(prev.holes || []), nh] }));
      notify(`타공 Ø3.5mm 추가 (${pt.x}, ${pt.y}mm)`);
      return;
    }

    if (cadTool === 'eyedropper') {
      for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
        const c = doc.cells[i];
        if (!c.hidden && pointInPoly(raw, c.points)) {
          setActiveFilmId(c.filmId);
          setCadTool('fill');
          notify(`스포이드 복사: ${filmsMap[c.filmId]?.name || c.filmId}`);
          return;
        }
      }
      return;
    }

    if (cadTool === 'fill') {
      for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
        const c = doc.cells[i];
        if (!c.hidden && !c.locked && pointInPoly(raw, c.points)) {
          commitDoc((prev) => ({
            ...prev,
            cells: prev.cells.map((x) => (x.id === c.id ? { ...x, filmId: activeFilmId, isMirror: false } : x))
          }));
          setSelectedCellIds([c.id]);
          return;
        }
      }
      return;
    }

    if (cadTool === 'split') {
      setSplitLineDraft({ a: pt, b: pt });
      return;
    }

    if (cadTool === 'freehand') {
      stabRef.current = new OneEuroStabilizer(stabilizerPct);
      const p0 = stabRef.current.filter(raw.x, raw.y, Date.now());
      setFreehandDraft([p0]);
      return;
    }

    if (cadTool === 'bezier') {
      if (bezierNodes.length >= 3 && Math.hypot(pt.x - bezierNodes[0].x, pt.y - bezierNodes[0].y) < 5.5) {
        commitBezierPath(true);
        return;
      }
      const nextIdx = bezierNodes.length;
      setBezierNodes((prev) => [...prev, { x: pt.x, y: pt.y }]);
      setBezierDragIdx(nextIdx);
      return;
    }

    if (cadTool === 'node' && selectedCell && !selectedCell.locked) {
      const vIdx = selectedCell.points.findIndex((vp) => Math.hypot(vp.x - raw.x, vp.y - raw.y) < 5.5);
      if (vIdx >= 0) {
        if (e.altKey) {
          const nextPts = deleteVertexFromPoly(selectedCell.points, vIdx);
          commitDoc((prev) => ({
            ...prev,
            cells: prev.cells.map((c) => (c.id === selectedCell.id ? { ...c, points: nextPts } : c))
          }));
          notify('정점 삭제됨');
          return;
        }
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = { kind: 'vertex', cellId: selectedCell.id, vIdx };
        return;
      }
      let bestSeg = -1;
      let bestProj = null;
      let bestD = 4.2;
      const pts = selectedCell.points;
      for (let i = 0; i < pts.length; i++) {
        const res = distToSegment(raw, pts[i], pts[(i + 1) % pts.length]);
        if (res.dist < bestD && res.t > 0.08 && res.t < 0.92) {
          bestD = res.dist;
          bestSeg = i;
          bestProj = res.proj;
        }
      }
      if (bestSeg >= 0 && bestProj) {
        const nextPts = insertVertexOnPoly(pts, bestSeg, bestProj);
        commitDoc((prev) => ({
          ...prev,
          cells: prev.cells.map((c) => (c.id === selectedCell.id ? { ...c, points: nextPts } : c))
        }));
        notify('변 위에 새 정점이 추가되었습니다.');
        return;
      }
    }

    if (selectedCell && selectedCellIds.length === 1 && !selectedCell.locked) {
      const vIdx = selectedCell.points.findIndex((vp) => Math.hypot(vp.x - raw.x, vp.y - raw.y) < 5.0);
      if (vIdx >= 0) {
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = { kind: 'vertex', cellId: selectedCell.id, vIdx };
        return;
      }
    }

    for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
      const c = doc.cells[i];
      if (!c.hidden && pointInPoly(raw, c.points)) {
        let nextSel = selectedCellIds;
        if (e.shiftKey) {
          nextSel = selectedCellIds.includes(c.id)
            ? selectedCellIds.filter((id) => id !== c.id)
            : [...selectedCellIds, c.id];
        } else if (!selectedCellIds.includes(c.id)) {
          nextSel = [c.id];
        }
        setSelectedCellIds(nextSel);
        if (!c.locked) {
          setUndoStack((u) => [doc, ...u.slice(0, 39)]);
          const origMap = {};
          (doc.cells || []).forEach((x) => {
            if (nextSel.includes(x.id) && !x.locked) origMap[x.id] = x.points.map((p) => ({ ...p }));
          });
          dragRef.current = { kind: 'move_multi', sx: raw.x, sy: raw.y, origMap };
        }
        return;
      }
    }

    setSelectedCellIds([]);
    setMarqueeBox({ a: raw, b: raw });
  };

  const handleCadMove = (e) => {
    const raw = clientToBoardMm(e, false);
    const snapped = clientToBoardMm(e, true);
    setCursorMm({ x: snapped.x, y: snapped.y });

    if (cadTool === 'bezier') {
      if (bezierDragIdx >= 0) {
        setBezierNodes((prev) =>
          prev.map((nd, idx) => {
            if (idx !== bezierDragIdx) return nd;
            const dx = snapped.x - nd.x;
            const dy = snapped.y - nd.y;
            if (Math.hypot(dx, dy) < 1.2) return nd;
            return {
              ...nd,
              hx2: Number((nd.x + dx).toFixed(2)),
              hy2: Number((nd.y + dy).toFixed(2)),
              hx1: Number((nd.x - dx).toFixed(2)),
              hy1: Number((nd.y - dy).toFixed(2))
            };
          })
        );
      } else if (bezierNodes.length > 0) {
        setBezierCursor({ x: snapped.x, y: snapped.y });
      }
      setSnapGuide(snapped.type !== 'free' ? snapped : null);
      return;
    }

    if (splitLineDraft) {
      setSplitLineDraft((prev) => (prev ? { ...prev, b: { x: snapped.x, y: snapped.y } } : null));
      setSnapGuide(snapped.type !== 'free' ? snapped : null);
      return;
    }

    if (freehandDraft) {
      const last = freehandDraft[freehandDraft.length - 1];
      const f = stabRef.current ? stabRef.current.filter(raw.x, raw.y, Date.now()) : raw;
      if (Math.hypot(f.x - last.x, f.y - last.y) >= 1.2) {
        setFreehandDraft((prev) => (prev ? [...prev, f] : null));
      }
      return;
    }

    if (marqueeBox) {
      setMarqueeBox((prev) => (prev ? { ...prev, b: raw } : null));
      return;
    }

    if (!dragRef.current) return;
    const d = dragRef.current;
    if (d.kind === 'vertex') {
      setSnapGuide(snapped.type !== 'free' ? snapped : null);
      setDoc((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          c.id !== d.cellId
            ? c
            : { ...c, points: c.points.map((vp, idx) => (idx === d.vIdx ? { x: snapped.x, y: snapped.y } : vp)) }
        )
      }));
    } else if (d.kind === 'move_multi') {
      const g = snapEnabled ? Math.max(0.5, Number(snapGridMm) || 1) : 0.1;
      const dx = Math.round((raw.x - d.sx) / g) * g;
      const dy = Math.round((raw.y - d.sy) / g) * g;
      setDoc((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          !d.origMap[c.id]
            ? c
            : { ...c, points: d.origMap[c.id].map((vp) => ({ x: Number((vp.x + dx).toFixed(2)), y: Number((vp.y + dy).toFixed(2)) })) }
        )
      }));
    }
  };

  const handleCadUp = () => {
    dragRef.current = null;
    setSnapGuide(null);
    if (bezierDragIdx >= 0) {
      setBezierDragIdx(-1);
      return;
    }

    if (marqueeBox) {
      const minX = Math.min(marqueeBox.a.x, marqueeBox.b.x);
      const maxX = Math.max(marqueeBox.a.x, marqueeBox.b.x);
      const minY = Math.min(marqueeBox.a.y, marqueeBox.b.y);
      const maxY = Math.max(marqueeBox.a.y, marqueeBox.b.y);
      if (maxX - minX > 3 || maxY - minY > 3) {
        const picked = (doc.cells || [])
          .filter((c) => {
            if (c.hidden) return false;
            const bb = polyBounds(c.points);
            const cx = (bb.minX + bb.maxX) / 2;
            const cy = (bb.minY + bb.maxY) / 2;
            return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
          })
          .map((c) => c.id);
        setSelectedCellIds(picked);
      }
      setMarqueeBox(null);
      return;
    }

    if (splitLineDraft) {
      const { a, b } = splitLineDraft;
      setSplitLineDraft(null);
      if (Math.hypot(b.x - a.x, b.y - a.y) >= 4) {
        const linesToApply = [{ a, b }];
        if (mirrorDrawMode === 'vertical' || mirrorDrawMode === 'quad') {
          linesToApply.push({ a: { x: doc.boardW - a.x, y: a.y }, b: { x: doc.boardW - b.x, y: b.y } });
        }
        let workingCells = [...(doc.cells || [])];
        let totalSplits = 0;
        linesToApply.forEach((seg) => {
          const nextPass = [];
          workingCells.forEach((cell) => {
            if (cell.locked || cell.hidden) {
              nextPass.push(cell);
              return;
            }
            const res = splitPolygonWithLine(cell.points, seg.a, seg.b);
            if (res) {
              totalSplits += 1;
              nextPass.push({ ...cell, id: uid('cell'), points: res[0] });
              nextPass.push({ ...cell, id: uid('cell'), name: `${cell.name} 분할`, points: res[1] });
            } else {
              nextPass.push(cell);
            }
          });
          workingCells = nextPass;
        });

        if (totalSplits > 0) {
          commitDoc((prev) => ({ ...prev, cells: workingCells }));
          notify(`납선 면분할 완료! (${totalSplits}개 영역이 독립 유리 셀로 분할됨)`);
        } else {
          const extra = linesToApply.map((seg) => ({ id: uid('ln'), points: [seg.a, seg.b] }));
          commitDoc((prev) => ({ ...prev, extraLines: [...(prev.extraLines || []), ...extra] }));
          notify('장식 납선 추가됨');
        }
      }
      return;
    }

    if (freehandDraft) {
      const raw = freehandDraft;
      setFreehandDraft(null);
      if (raw.length >= 4) {
        const eps = 0.7 + (stabilizerPct / 100) * 1.6;
        const simp = rdpSimplify(raw, eps);
        const closed = Math.hypot(simp[0].x - simp[simp.length - 1].x, simp[0].y - simp[simp.length - 1].y) < 16;
        if (closed && simp.length >= 3) {
          const symPolys = expandWithSymmetry(simp, mirrorDrawMode, doc.boardW, doc.boardH);
          const created = symPolys.map((pts, i) => ({
            id: uid('cell'),
            num: 1,
            name: i === 0 ? '직접 그린 유리 셀' : `대칭 셀 ${i}`,
            filmId: activeFilmId,
            points: pts,
            isMirror: false,
            locked: false,
            hidden: false
          }));
          commitDoc((prev) => ({ ...prev, cells: [...prev.cells, ...created] }));
          setSelectedCellIds(created.map((c) => c.id));
          notify(`유리 셀 ${created.length}개 생성됨 (아크릴 커팅선 자동 반영)`);
        } else {
          const symLines = expandWithSymmetry(simp, mirrorDrawMode, doc.boardW, doc.boardH);
          const created = symLines.map((pts) => ({ id: uid('ln'), points: pts }));
          commitDoc((prev) => ({ ...prev, extraLines: [...(prev.extraLines || []), ...created] }));
          notify('손떨림 보정 곡선 납선 추가됨');
        }
      }
    }
  };

  const safeSlug = (doc.title || 'glassart').replace(/\s+/g, '_');

  const handleExportMasterSvg = () => {
    const svg = buildGlassMasterOrderSvg(doc, filmsMap, { includeFilmCutOffset: true, showRegMarks: matRegMarks });
    triggerFileDownload(svg, `${safeSlug}_Silhouette_Master_1to1.svg`, 'image/svg+xml');
    notify('실루엣·아크릴 마스터 1:1 SVG 저장 완료 (필름 +1.5mm · 납선 · 아크릴 빨간컷선 포함)');
  };

  const handleExportMasterDxf = () => {
    const dxf = buildGlassMasterOrderDxf(doc);
    triggerFileDownload(dxf, `${safeSlug}_Silhouette_Laser_R12.dxf`, 'application/dxf');
    notify('실루엣·레이저 1:1 AutoCAD R12 DXF 저장 완료');
  };

  const handleExport4ArtboardAiSvg = () => {
    const offMm = (doc.leadMm || 3) <= 3.2 ? -0.35 : (doc.leadMm || 3) <= 5.0 ? -0.55 : -0.75;
    const svg = buildIllustrator4ArtboardSvg(doc, filmsMap, { safeMarginMm, filmOffsetMm: offMm });
    triggerFileDownload(svg, `${safeSlug}_Ai_4Artboard_5Layer.svg`, 'image/svg+xml');
    notify('일러스트레이터 4-대지 · 5단 레이어 마스터 SVG 저장 완료');
  };

  const handleExportBomCsv = () => {
    const csv = buildGlassBomCsv(doc, bom, sheetFit);
    triggerFileDownload(csv, `${safeSlug}_film_BOM.csv`, 'text/csv;charset=utf-8');
    notify('색상별 면적 · A4 Sheet-Fit BOM CSV 저장 완료');
  };

  const handleDownloadJsxTemplate = () => {
    const jsx = buildIllustratorTemplateJsx(doc);
    triggerFileDownload(jsx, 'GA_01_Template_Generator.jsx', 'text/plain;charset=utf-8');
    notify('GA_01_Template_Generator.jsx 다운로드 완료 (Illustrator 스크립트 폴더에 복사)');
  };

  const handleDownloadJsxProduction = () => {
    const jsx = buildIllustratorProductionJsx(doc);
    triggerFileDownload(jsx, 'GA_02_Master_Production.jsx', 'text/plain;charset=utf-8');
    notify('GA_02_Master_Production.jsx 다운로드 완료 (넘버링·분리·공차·BOM 자동화)');
  };

  const handleExportActiveFilmMatSvg = () => {
    const sheet = filmCutSheets[activeFilmSheetIdx];
    if (!sheet) return notify('내보낼 시트지 셀이 없습니다.');
    const svg = buildSingleFilmSheetSvg(sheet, { showRegMarks: matRegMarks });
    triggerFileDownload(svg, `${safeSlug}_FilmCut_${sheet.film.code || sheet.film.name}.svg`, 'image/svg+xml');
    notify(`[${sheet.film.name}] 실루엣 300×300mm 시트지 커팅 SVG 저장 완료`);
  };

  const handleExportActiveFilmMatDxf = () => {
    const sheet = filmCutSheets[activeFilmSheetIdx];
    if (!sheet) return notify('내보낼 시트지 셀이 없습니다.');
    const dxf = buildSingleFilmSheetDxf(sheet);
    triggerFileDownload(dxf, `${safeSlug}_FilmCut_${sheet.film.code || sheet.film.name}_R12.dxf`, 'application/dxf');
    notify(`[${sheet.film.name}] 실루엣 시트지 커팅 R12 DXF 저장 완료`);
  };

  const handlePrintAllInOneWorkshopPdf = () => {
    const frontC = document.createElement('canvas');
    const backC = document.createElement('canvas');
    renderGlassDiyKitA4Canvas(frontC, doc, filmsMap, bom, brandTag, { mirrorBackside: false, lineArtOnly: false, showQcOverlay: true });
    renderGlassDiyKitA4Canvas(backC, doc, filmsMap, bom, brandTag, { mirrorBackside: true, lineArtOnly: false, showQcOverlay: false });

    const html = buildGlassWorkshopPrintHtml({
      doc,
      bom,
      qc,
      frontPngUrl: frontC.toDataURL('image/png'),
      backPngUrl: backC.toDataURL('image/png'),
      brandTag
    });
    const w = window.open('', '_blank', 'width=940,height=1120');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(html);
    w.document.close();
  };

  const handleSaveProjectJson = () => {
    const payload = JSON.stringify({ version: 'glass_pro_v40', exportedAt: new Date().toISOString(), doc, customFilms }, null, 2);
    triggerFileDownload(payload, `${safeSlug}.glass.json`, 'application/json');
    notify('도안 프로젝트(.glass.json) 파일로 백업했습니다.');
  };

  const handleLoadProjectJson = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed?.doc && Array.isArray(parsed.doc.cells)) {
          commitDoc(parsed.doc);
          if (Array.isArray(parsed.customFilms) && parsed.customFilms.length > 0) {
            const merged = [...customFilms];
            parsed.customFilms.forEach((cf) => {
              if (!merged.some((x) => x.id === cf.id)) merged.push(cf);
            });
            setCustomFilms(merged);
            safeStorage.save(GLASS_CUSTOM_FILMS_KEY, merged);
          }
          setSelectedCellIds([]);
          notify(`프로젝트 [${parsed.doc.title || f.name}] 열기 완료`);
        } else {
          notify('올바른 글라스아트 프로젝트(.glass.json) 파일이 아닙니다.');
        }
      } catch (_) {
        notify('파일을 읽을 수 없습니다.');
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const ui = {
    bg: isDark ? 'bg-[#101318] text-[#F2EFEA]' : 'bg-[#F5F4F0] text-[#1C2120]',
    panel: isDark ? 'bg-[#181C22]' : 'bg-white',
    sub: isDark ? 'bg-[#13171C]' : 'bg-[#FAF9F6]',
    border: isDark ? 'border-white/10' : 'border-[#E2DED6]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F1EC] border-[#DFDAD0] text-[#1C2120]',
    btnAct: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 w-full min-w-0">
      <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-sb">
        <span className="px-2 py-0.5 rounded-md bg-[#0F766E] text-white font-mono text-[10px] font-black shrink-0">GLASS STUDIO</span>
        <input
          type="text"
          value={doc.title}
          onChange={(e) => setDoc((p) => ({ ...p, title: e.target.value }))}
          className={`h-[28px] w-[96px] xl:w-[132px] px-2 rounded-lg border text-[11px] font-extrabold outline-none shrink-0 ${ui.sub} ${ui.border}`}
        />
        <button type="button" onClick={handleNewBlank} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`}>
          <FilePlus2 className="w-3.5 h-3.5 text-[#0F766E]" /> 새 도안
        </button>
        <button type="button" onClick={handleUndo} disabled={!undoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="실행 취소 (Ctrl+Z)">
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={handleRedo} disabled={!redoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="다시 실행 (Ctrl+Shift+Z)">
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => setMirrorBackside((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${mirrorBackside ? ui.btnAct : ui.btn}`} title="앞면(납선) ↔ 뒷면(필름 반전) 전환 (M)">
          <FlipHorizontal2 className="w-3.5 h-3.5" /> {mirrorBackside ? '뒷면(필름)' : '앞면(납선)'}
        </button>
        <button type="button" onClick={() => setLightboxOn((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${lightboxOn ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`} title="광학 라이트테이블 투광 검수 (L)">
          <Sun className="w-3.5 h-3.5" /> 라이트박스
        </button>
        <button type="button" onClick={() => setWorkflowTipOpen((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${workflowTipOpen ? 'bg-emerald-600 text-white border-emerald-500' : ui.btn}`} title="글라스아트 도안 → 완성 5단계 순서 가이드">
          💡 순서 Tip
        </button>
      </div>

      <div className={`flex items-center p-0.5 rounded-lg border overflow-x-auto no-sb shrink-0 ${ui.sub} ${ui.border}`}>
        {[
          { id: 'cad', label: '1. 도안설계' },
          { id: 'process', label: '2. 공정시뮬' },
          { id: 'cutmat', label: `3. 실루엣(${filmCutSheets.length})` },
          { id: 'kit', label: '4. A4키트' },
          { id: 'leadkit', label: '5. 납선순서·계산' }
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setViewMode(tb.id)}
            className={`h-[26px] px-2.5 rounded-md text-[10.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${viewMode === tb.id ? ui.btnAct : ui.muted}`}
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
      <span className={`font-bold shrink-0 ${ui.muted}`}>판재</span>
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
          <span className={ui.muted}>아크릴여유</span>
          <input type="range" min={0} max={7} step={0.5} value={doc.acrylicMarginMm ?? 3.5} onChange={(e) => setDoc((p) => ({ ...p, acrylicMarginMm: Number(e.target.value) }))} className="w-16 accent-[#0F766E]" />
          <b>+{doc.acrylicMarginMm ?? 3.5}mm</b>
        </label>
      )}
      <div className="inline-flex items-center p-0.5 rounded-lg border border-black/10 dark:border-white/10 shrink-0">
        {APPEARANCE_VIEW_MODES.map((am) => (
          <button
            key={am.id}
            type="button"
            title={am.desc}
            onClick={() => setAppearanceMode(am.id)}
            className={`h-[22px] px-2 rounded text-[10px] font-black cursor-pointer whitespace-nowrap ${appearanceMode === am.id ? ui.btnAct : ui.muted}`}
          >
            {am.label}
          </button>
        ))}
      </div>
      <select
        value={substrate}
        onChange={(e) => {
          setSubstrate(e.target.value);
          const meta = SUBSTRATE_SPECS.find((s) => s.id === e.target.value);
          if (meta) notify(`기판 변경: ${meta.label} — ${meta.desc}`);
        }}
        className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-bold outline-none cursor-pointer shrink-0 ${ui.panel} ${ui.border}`}
        title="기판 재질 물리 시뮬레이션 (유리 / 아크릴 65mm 제한 / 거울 2× 광감쇠)"
      >
        {SUBSTRATE_SPECS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
      <div className="ml-auto flex items-center gap-1 shrink-0">
        <input ref={jsonImportRef} type="file" accept=".json,.glass.json,application/json" className="hidden" onChange={handleLoadProjectJson} />
        <button type="button" onClick={() => jsonImportRef.current?.click()} className={`h-[26px] px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`} title="프로젝트(.glass.json) 열기">
          <FolderOpen className="w-3.5 h-3.5" /> 열기
        </button>
        <button type="button" onClick={handleSaveProjectJson} className={`h-[26px] px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`} title="프로젝트(.glass.json) 백업">
          <Save className="w-3.5 h-3.5" /> 저장
        </button>
      </div>
    </div>
  );

  const leftPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 p-1.5 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'films', label: '필름 시트지' },
          { id: 'presets', label: `도안(${GLASS_MASTER_DESIGNS.length})` },
          { id: 'shapes', label: '도형·트레이스' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setLeftTab(t.id)} className={`h-7 rounded-lg text-[11px] font-extrabold cursor-pointer ${leftTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {leftTab === 'films' && (
          <>
            <div className={`text-[11px] font-bold ${ui.muted}`}>필름을 선택한 뒤 유리 셀을 클릭하면 즉시 적용됩니다</div>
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

            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11px] font-extrabold">커스텀 시트지 직접 만들기</div>
              <BlossomColorStudio color={newFilmColor} onChange={setNewFilmColor} isDark={isDark} compact />
              <input
                type="text"
                value={newFilmName}
                onChange={(e) => setNewFilmName(e.target.value)}
                placeholder="시트지 이름 (예: 에메랄드 리플)"
                className={`w-full h-8 px-2 rounded-lg border text-[11.5px] outline-none ${ui.panel} ${ui.border}`}
              />
              <div className="flex gap-1.5">
                <select value={newFilmType} onChange={(e) => setNewFilmType(e.target.value)} className={`flex-1 h-8 px-2 rounded-lg border text-[11px] outline-none ${ui.panel} ${ui.border}`}>
                  {GLASS_FILM_TYPES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newFilmName.trim()) return notify('시트지 이름을 입력해 주세요.');
                    const nf = { id: uid('cf'), code: `MY-${customFilms.length + 1}`, name: newFilmName.trim(), type: newFilmType, color: newFilmColor, color2: '#FFFFFF' };
                    const next = [nf, ...customFilms];
                    setCustomFilms(next);
                    safeStorage.save(GLASS_CUSTOM_FILMS_KEY, next);
                    setActiveFilmId(nf.id);
                    setNewFilmName('');
                    notify(`[${nf.name}] 커스텀 시트지 저장 완료`);
                  }}
                  className={`h-8 px-3 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnAct}`}
                >
                  저장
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
            <div className="text-[11px] font-extrabold">유리 셀 도형 추가 (대칭 모드 연동)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'circle', label: '원형 유리' },
                { id: 'arch', label: '아치 유리' },
                { id: 'hex', label: '육각 유리' },
                { id: 'octagon', label: '팔각 유리' },
                { id: 'diamond', label: '마름모 보석' },
                { id: 'rect', label: '사각 패널' },
                { id: 'petal', label: '꽃잎 셀' },
                { id: 'leaf', label: '나뭇잎 셀' },
                { id: 'heart', label: '하트 셀' },
                { id: 'star', label: '별 보석' }
              ].map((s) => (
                <button key={s.id} type="button" onClick={() => handleAddShape(s.id, s.label)} className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  + {s.label}
                </button>
              ))}
            </div>

            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.sub} ${ui.border}`}>
              <div className="text-[11.5px] font-extrabold flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-[#0F766E]" /> 사진 · 스케치 자동 도안 인식
              </div>
              <p className={`text-[10.5px] leading-snug ${ui.muted}`}>
                손스케치나 도안 이미지를 올린 뒤 [자동 셀 추출]을 누르면 유리 조각과 납선이 자동으로 벡터화됩니다.
              </p>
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
                    im.onload = () => {
                      setTraceImg(im);
                      notify('밑그림 로드 완료 — [자동 셀 추출] 또는 베지어 펜(P)으로 도안을 완성하세요.');
                    };
                    im.src = String(reader.result || '');
                  };
                  reader.readAsDataURL(f);
                  e.target.value = '';
                }}
              />
              <div className="flex gap-1.5">
                <button type="button" onClick={() => traceFileRef.current?.click()} className={`flex-1 h-8 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnAct}`}>
                  <ImagePlus className="w-3.5 h-3.5" /> 도안·사진 열기
                </button>
                {traceImg && (
                  <button type="button" onClick={() => setTraceImg(null)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>제거</button>
                )}
              </div>
              {traceImg && (
                <div className="space-y-2 pt-1">
                  <label className="block space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between"><span className={ui.muted}>밑그림 투명도</span><b className="font-mono">{Math.round(traceOpacity * 100)}%</b></div>
                    <input type="range" min={0.1} max={0.85} step={0.05} value={traceOpacity} onChange={(e) => setTraceOpacity(Number(e.target.value))} className="w-full accent-[#0F766E]" />
                  </label>
                  <label className="block space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between"><span className={ui.muted}>선화 인식 감도</span><b className="font-mono">{autoTraceThreshold}</b></div>
                    <input type="range" min={60} max={210} step={5} value={autoTraceThreshold} onChange={(e) => setAutoTraceThreshold(Number(e.target.value))} className="w-full accent-[#0F766E]" />
                  </label>
                  <button type="button" onClick={handleRunAutoTrace} className="w-full h-8 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Sparkles className="w-3.5 h-3.5" /> 자동 유리 셀·납선 추출
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const rightPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 p-1.5 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'props', label: '속성·변형' },
          { id: 'layers', label: `셀(${(doc.cells || []).length})` },
          { id: 'bom', label: '물량·출력' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setRightTab(t.id)} className={`h-7 rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {rightTab === 'props' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between text-[11.5px] font-extrabold">
                <span>납선 (Leadline) 규격</span>
                <span className="font-mono text-[10px] text-[#0F766E]">R≥{qc.minRadiusMm}mm</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {GLASS_LEADLINE_SPECS.map((sp) => (
                  <button key={sp.mm} type="button" onClick={() => setDoc((p) => ({ ...p, leadMm: sp.mm }))} className={`h-7 rounded-lg border font-mono text-[10.5px] font-black cursor-pointer ${doc.leadMm === sp.mm ? ui.btnAct : ui.btn}`}>
                    {sp.mm}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                {GLASS_LEADLINE_COLORS.map((lc) => (
                  <button
                    key={lc.id}
                    type="button"
                    onClick={() => setDoc((p) => ({ ...p, leadColorId: lc.id }))}
                    title={lc.name}
                    className={`h-7 rounded-lg border cursor-pointer ${doc.leadColorId === lc.id ? 'ring-2 ring-[#0F766E] border-[#0F766E]' : ui.border}`}
                    style={{ background: `linear-gradient(135deg, ${lc.hi}, ${lc.hex}, ${lc.lo})` }}
                  />
                ))}
              </div>
            </div>

            {selectedCellIds.length > 0 && (
              <div className={`p-3 rounded-xl border space-y-2.5 ${ui.sub} ${ui.border}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">
                    {selectedCellIds.length > 1 ? `다중 선택 (${selectedCellIds.length}개 셀)` : `선택 셀 #${selectedCell?.num}`}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={handleDuplicateSelected} className={`p-1.5 rounded-md border cursor-pointer ${ui.btn}`} title="복제 (Ctrl+D)"><Copy className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={handleDeleteSelected} className="p-1.5 rounded-md border border-rose-500/40 text-rose-500 cursor-pointer" title="삭제 (Del)"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {selectedCellIds.length >= 2 && (
                  <div className="space-y-1">
                    <div className={`text-[10px] font-bold flex items-center gap-1 ${ui.muted}`}><Combine className="w-3 h-3" /> 실루엣 패스파인더</div>
                    <div className="grid grid-cols-3 gap-1">
                      <button type="button" onClick={() => handleBooleanOp('union')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>합치기</button>
                      <button type="button" onClick={() => handleBooleanOp('subtract')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>빼기</button>
                      <button type="button" onClick={() => handleBooleanOp('intersect')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>교차</button>
                    </div>
                  </div>
                )}

                {selectedCell && selectedCellIds.length === 1 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const mir = { ...selectedCell, id: uid('cell'), name: `${selectedCell.name} (대칭)`, points: mirrorPoly(selectedCell.points, 'x', doc.boardW, doc.boardH) };
                        commitDoc((p) => ({ ...p, cells: [...p.cells, mir] }));
                        setSelectedCellIds([mir.id]);
                        notify('좌우 대칭 셀 복제 완료');
                      }}
                      className={`h-7 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}
                    >
                      <FlipHorizontal2 className="w-3 h-3" /> 대칭복제
                    </button>
                    <button
                      type="button"
                      onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, isMirror: !c.isMirror } : c)) }))}
                      className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${selectedCell.isMirror ? ui.btnAct : ui.btn}`}
                    >
                      {selectedCell.isMirror ? '거울면 ON' : '은경 거울면'}
                    </button>
                    <button type="button" onClick={handleSmoothSelected} className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>곡선 스무딩</button>
                    <button
                      type="button"
                      onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, points: transformPoly(c.points, { rotDeg: 15 }) } : c)) }))}
                      className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}
                    >
                      +15° 회전
                    </button>
                    <button type="button" onClick={() => handleOffsetSelected(2.5)} className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>외곽 +2.5mm</button>
                    <button type="button" onClick={() => handleOffsetSelected(-2.5)} className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>내부 -2.5mm</button>
                  </div>
                )}

                <div className="grid grid-cols-6 gap-1 pt-1">
                  {[
                    { id: 'left', icon: AlignStartVertical, t: '왼쪽 정렬' },
                    { id: 'centerH', icon: AlignCenterVertical, t: '가로 중앙' },
                    { id: 'right', icon: AlignEndVertical, t: '오른쪽 정렬' },
                    { id: 'top', icon: AlignStartHorizontal, t: '위쪽 정렬' },
                    { id: 'centerV', icon: AlignCenterHorizontal, t: '세로 중앙' },
                    { id: 'bottom', icon: AlignEndHorizontal, t: '아래쪽 정렬' }
                  ].map((al) => {
                    const IC = al.icon;
                    return (
                      <button key={al.id} type="button" onClick={() => handleAlignSelected(al.id)} title={al.t} className={`h-7 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`}>
                        <IC className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between text-[11.5px] font-extrabold">
                <span>광학 라이트테이블 검수</span>
                <button type="button" onClick={() => setLightboxOn((v) => !v)} className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${lightboxOn ? 'bg-amber-500 text-slate-950' : ui.btn}`}>
                  {lightboxOn ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {LIGHTBOX_KELVIN_PRESETS.map((k) => (
                  <button key={k.id} type="button" onClick={() => { setKelvinId(k.id); setLightboxOn(true); }} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold truncate cursor-pointer ${kelvinId === k.id && lightboxOn ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>
                    {k.label}
                  </button>
                ))}
              </div>
              <label className="block space-y-0.5 text-[10.5px]">
                <div className="flex justify-between"><span className={ui.muted}>투과광 밝기</span><b className="font-mono">{lightboxPower}%</b></div>
                <input type="range" min={25} max={100} value={lightboxPower} onChange={(e) => setLightboxPower(Number(e.target.value))} className="w-full accent-[#0F766E]" />
              </label>
            </div>

            {selectedCell && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
                <div className="flex items-center justify-between text-[11px] font-extrabold">
                  <span>이중 적층 · 결 방향 (셀 #{selectedCell.num})</span>
                  <span className="font-mono text-[9.5px] text-[#0F766E]">-0.4 / -1.0mm</span>
                </div>
                <label className="block space-y-1 text-[10.5px]">
                  <span className={ui.muted}>2차 겹침 필름 (제3색 혼합)</span>
                  <select
                    value={selectedCell.overlayFilmId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      commitDoc((p) => ({
                        ...p,
                        cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, overlayFilmId: val } : c))
                      }));
                    }}
                    className={`w-full h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none ${ui.panel} ${ui.border}`}
                  >
                    <option value="">단층 필름 (겹침 없음)</option>
                    {allFilms.map((f) => <option key={f.id} value={f.id}>{f.name} ({f.code || f.type})</option>)}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-1 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, grainDir: 'v' } : c)) }))}
                    className={`h-7 rounded-lg border font-bold cursor-pointer ${(selectedCell.grainDir || 'v') === 'v' ? ui.btnAct : ui.btn}`}
                  >
                    ↕ 세로결 고정
                  </button>
                  <button
                    type="button"
                    onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (c.id === selectedCell.id ? { ...c, grainDir: 'h' } : c)) }))}
                    className={`h-7 rounded-lg border font-bold cursor-pointer ${selectedCell.grainDir === 'h' ? ui.btnAct : ui.btn}`}
                  >
                    ↔ 가로결 고정
                  </button>
                </div>
              </div>
            )}

            {opticalDiag.warnings.length > 0 && (
              <div className="space-y-1.5">
                {opticalDiag.warnings.map((w) => (
                  <div
                    key={w.code}
                    className={`p-2.5 rounded-xl border text-[10.5px] space-y-0.5 ${
                      w.level === 'warn'
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200'
                        : w.level === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-800 dark:text-emerald-200'
                        : 'bg-sky-500/10 border-sky-500/35 text-sky-800 dark:text-sky-200'
                    }`}
                  >
                    <div className="font-black">{w.title}</div>
                    <div className="opacity-85 leading-snug">{w.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {rightTab === 'layers' && (
          <>
            <div className={`p-3 rounded-xl border space-y-1.5 ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-extrabold flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" /> 제작 적합성 QC</span>
                <span className={`px-2 py-0.5 rounded font-mono text-[11px] font-black ${qc.score >= 85 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-600'}`}>
                  {qc.score}점
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>T교차(●)</div>
                  <div className="font-black text-[#0F766E]">{qc.miterJoints.length}곳</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>4선십자(+)</div>
                  <div className={`font-black ${qc.xJunctions.length ? 'text-amber-500' : ''}`}>{qc.xJunctions.length}곳</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>30° 예각</div>
                  <div className={`font-black ${qc.acuteAngles.length ? 'text-rose-500' : ''}`}>{qc.acuteAngles.length}곳</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>협소(&lt;8mm)</div>
                  <div className={`font-black ${qc.narrowCells.length ? 'text-rose-500' : ''}`}>{qc.narrowCells.length}개</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>미세 셀</div>
                  <div className={`font-black ${qc.tinyCells.length ? 'text-amber-500' : ''}`}>{qc.tinyCells.length}개</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>오조립 주의</div>
                  <div className={`font-black ${pokaYokePairs.length ? 'text-amber-500' : ''}`}>{pokaYokePairs.length}쌍</div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 pt-1 text-[10px]">
                <label className="inline-flex items-center gap-1 font-bold cursor-pointer">
                  <input type="checkbox" checked={showSafeGuide} onChange={(e) => setShowSafeGuide(e.target.checked)} className="accent-[#0F766E]" />
                  <span>-{safeMarginMm}mm 안전선</span>
                </label>
                <label className="inline-flex items-center gap-1 font-bold cursor-pointer">
                  <input type="checkbox" checked={showWorkSymbols} onChange={(e) => setShowWorkSymbols(e.target.checked)} className="accent-[#0F766E]" />
                  <span>기호(●/↕↔)</span>
                </label>
                <label className="inline-flex items-center gap-1 font-bold cursor-pointer">
                  <input type="checkbox" checked={showQcOverlay} onChange={(e) => setShowQcOverlay(e.target.checked)} className="accent-rose-500" />
                  <span>QC표시</span>
                </label>
              </div>
              <label className="flex items-center justify-between gap-2 pt-1 text-[10px]">
                <span className={ui.muted}>액자 턱 안전 여백</span>
                <input type="range" min={2} max={15} step={1} value={safeMarginMm} onChange={(e) => setSafeMarginMm(Number(e.target.value))} className="w-24 accent-[#0F766E]" />
                <span className="font-mono font-bold">-{safeMarginMm}mm</span>
              </label>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5 text-[#0F766E]" /> 5단 표준 CAD 레이어</span>
                <span className="font-mono text-[9.5px] opacity-70">Ai 표준</span>
              </div>
              <div className="space-y-1">
                {GLASS_5_LAYERS.map((ly) => {
                  const on = layerVis[ly.id] !== false;
                  return (
                    <button
                      key={ly.id}
                      type="button"
                      title={ly.desc}
                      onClick={() => setLayerVis((p) => ({ ...p, [ly.id]: !on }))}
                      className={`w-full px-2 py-1 rounded-lg border flex items-center justify-between text-[10px] cursor-pointer ${on ? `${ui.panel} ${ui.border}` : 'opacity-45 border-transparent'}`}
                    >
                      <span className="font-mono font-black text-[#0F766E]">{ly.code}</span>
                      <span className="truncate mx-1.5 font-semibold flex-1 text-left">{ly.label}</span>
                      {on ? <Eye className="w-3 h-3 shrink-0" /> : <EyeOff className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              {(doc.cells || []).map((c) => {
                const isSel = selectedCellIds.includes(c.id);
                const film = filmsMap[c.filmId];
                const areaCm2 = (polyAreaMm2(c.points) / 100).toFixed(1);
                return (
                  <div
                    key={c.id}
                    onClick={() => setSelectedCellIds([c.id])}
                    className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] cursor-pointer ${isSel ? 'border-[#0F766E] bg-[#0F766E]/10' : `${ui.sub} ${ui.border}`}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono text-[10px] font-black w-5 text-center shrink-0">#{c.num}</span>
                      <span className="w-3.5 h-3.5 rounded border border-black/15 shrink-0" style={{ backgroundColor: c.isMirror ? '#CBD5E1' : (film?.color || '#94A3B8') }} />
                      <span className={`truncate font-bold ${c.hidden ? 'line-through opacity-45' : ''}`}>{c.name}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <span className={`font-mono text-[9.5px] ${ui.muted}`}>{areaCm2}cm²</span>
                      <button type="button" onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((x) => (x.id === c.id ? { ...x, hidden: !x.hidden } : x)) }))} className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer">
                        {c.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                      <button type="button" onClick={() => commitDoc((p) => ({ ...p, cells: p.cells.map((x) => (x.id === c.id ? { ...x, locked: !x.locked } : x)) }))} className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer">
                        {c.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
              {(doc.cells || []).length === 0 && (
                <div className={`p-6 rounded-xl border text-center text-[11px] ${ui.sub} ${ui.border} ${ui.muted}`}>
                  아직 유리 셀이 없습니다.<br />좌측 [도형] 또는 [베지어 펜(P)]으로 시작하세요.
                </div>
              )}
            </div>
          </>
        )}

        {rightTab === 'bom' && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-[#0F766E] text-white space-y-1">
              <div className="text-[10.5px] opacity-85">추정 재료 원가 ({bom.panels}면 · {bom.totalCellsAllPanels}셀)</div>
              <div className="text-[20px] font-mono font-black">{bom.estimatedCostKRW.toLocaleString()}원</div>
              <div className="text-[10.5px] opacity-90 font-mono">
                납선 {doc.leadMm}mm · {bom.totalLeadWithLossM}m (+15%) · 필름 {bom.totalFilmCm2}cm²
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1.5 text-[10.5px] ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between font-extrabold">
                <span>Sheet-Fit 원가 · 키트 핏</span>
                <span className="font-mono text-[#0F766E]">A4 총 {sheetFit.totalSheets}장</span>
              </div>
              {sheetFit.wasteAlerts.length > 0 ? (
                <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-200 leading-snug">
                  <b>원가 절감 경보:</b> {sheetFit.wasteAlerts.map((w) => `${w.film.name}(${w.sheetsExact}장)`).join(', ')} — 배경 1~2셀을 인접 색으로 치환하면 필름 1장(20~35%) 절감!
                </div>
              ) : (
                <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                  {sheetFit.allQuarterFit ? '✓ 모든 색상이 A4 1/4장(90cm²) 원데이 키트 규격에 핏됩니다.' : '✓ 필름 낭비 구간(1.01~1.22장) 0건 — 효율적 배색입니다.'}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <button type="button" onClick={handleExportMasterSvg} className={`w-full h-9 rounded-xl text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAct}`}>
                <FileCode2 className="w-4 h-4" /> 실루엣·레이저 마스터 SVG (1:1)
              </button>
              <button type="button" onClick={handleExport4ArtboardAiSvg} className={`w-full h-8 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Layers className="w-3.5 h-3.5 text-[#0F766E]" /> Ai 4-대지 · 5단 레이어 SVG (50mm바)
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={handleExportMasterDxf} className={`h-8 rounded-xl border text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                  <FileCode2 className="w-3.5 h-3.5 text-[#0F766E]" /> R12 DXF
                </button>
                <button type="button" onClick={handleExportBomCsv} className={`h-8 rounded-xl border text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                  <Download className="w-3.5 h-3.5 text-[#0F766E]" /> BOM CSV
                </button>
              </div>
              <button type="button" onClick={handlePrintAllInOneWorkshopPdf} className={`w-full h-9 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Printer className="w-4 h-4 text-[#0F766E]" /> A4 1:1 3P 올인원 키트 PDF 인쇄
              </button>
              <button
                type="button"
                onClick={() => {
                  sendStudioToBusinessOS({
                    craftKey: 'glass_art',
                    craftLabel: '글라스아트',
                    title: doc.title,
                    widthMm: doc.boardW,
                    heightMm: doc.boardH,
                    materialCost: bom.estimatedCostKRW,
                    sellPrice: Math.ceil((bom.estimatedCostKRW * 3.5) / 1000) * 1000,
                    bomSummary: `납선 ${doc.leadMm}mm (${bom.totalLeadWithLossM}m) · 필름 ${bom.totalFilmCm2}cm² · ${bom.totalCellsAllPanels}셀`
                  });
                  notify('경영OS(원가·견적·CRM·인스타/블로그)로 글라스아트 BOM을 전송했습니다!');
                }}
                className="w-full h-9 rounded-xl bg-[#1C2120] dark:bg-emerald-600 text-white text-[11.5px] font-black cursor-pointer"
              >
                경영OS · 인스타/블로그/견적 연동
              </button>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.sub} ${ui.border}`}>
              <div className="text-[10.5px] font-extrabold flex items-center justify-between">
                <span>Illustrator (.jsx) 자동화 스크립트</span>
                <span className="font-mono text-[9.5px] text-[#0F766E]">현재치수 반영</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={handleDownloadJsxTemplate} className={`h-8 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${ui.btn}`} title="4-대지 · 5단 레이어 · 50mm 검수바 자동 생성">
                  GA_01 템플릿.jsx
                </button>
                <button type="button" onClick={handleDownloadJsxProduction} className={`h-8 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${ui.btn}`} title="자동 넘버링 · 색상별 분리 · Offset Path · 반전 · CSV">
                  GA_02 생산자동.jsx
                </button>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1 text-[10px] ${ui.sub} ${ui.border}`}>
              <div className="font-extrabold text-[10.5px] mb-1">6단계 정밀 도안 워크플로우</div>
              {WORKFLOW_6_STAGES.map((st) => (
                <div key={st.step} className="flex items-center justify-between gap-1.5 py-0.5">
                  <span className="truncate font-semibold">{st.step}. {st.title}</span>
                  <span className={`font-mono text-[9px] shrink-0 ${ui.muted}`}>{st.keyHint}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-1">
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
                  <div className="text-right shrink-0">
                    <div className="font-mono font-black">{r.cutAreaCm2}cm²</div>
                    <div className={`text-[9px] font-mono ${sheetFit.rows.find((x) => x.film.id === r.film.id)?.isWasteAlert ? 'text-amber-500 font-black' : ui.muted}`}>
                      {sheetFit.rows.find((x) => x.film.id === r.film.id)?.kitFit || ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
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
      rightTitle="속성·물량"
      leftPanel={leftPanel}
      rightPanel={rightPanel}
      mobileSheetActions={[
        { id: 'svg', label: '실루엣SVG', icon: FileCode2, onClick: handleExportMasterSvg },
        { id: 'kit', label: 'A4키트', icon: Printer, active: viewMode === 'kit', onClick: () => setViewMode('kit') }
      ]}
    >
      {workflowTipOpen && (
        <div className={`shrink-0 mx-2.5 sm:mx-3 mt-2 p-3 rounded-2xl border space-y-2 text-[11px] ${isDark ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100' : 'bg-emerald-50/90 border-emerald-300 text-slate-800'}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-black text-[#0F766E] dark:text-emerald-300 text-[12px]">💡 블라썸 글라스아트 5단계 표준 작업 순서 Tip</span>
            <button type="button" onClick={() => setWorkflowTipOpen(false)} className="px-2 py-0.5 rounded-lg bg-black/10 dark:bg-white/10 text-[10.5px] font-bold cursor-pointer">닫기</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
            {[
              { n: 'STEP 1', t: '도안·셀 준비', d: '사진 누끼 전송 또는 [도형·트레이스]로 유리 셀·납선 생성 (면분할 K로 세밀 분할)' },
              { n: 'STEP 2', t: '1. 도안설계 배색', d: '좌측 [필름 시트지]에서 색상을 골라 각 칸 클릭 · 라이트박스로 투광 느낌 검수' },
              { n: 'STEP 3', t: '2. 공정시뮬 확인', d: '뒷면 반전 필름 부착 → 앞면 짧은 안쪽 선부터 외곽 순으로 납선 시공 시뮬' },
              { n: 'STEP 4', t: '3.실루엣 · 4.A4키트', d: '색상별 시트지 커팅(SVG/DXF) 및 앞면/뒷면 1:1 실측 도안 PDF 출력' },
              { n: 'STEP 5', t: '5. 납선순서·계산', d: '1~15번 납선 순서(●→★) 표시, 수업용 A4 유인물 인쇄, 납선 롤·원가 계산' }
            ].map((s) => (
              <div key={s.n} className={`p-2 rounded-xl border ${isDark ? 'bg-black/35 border-white/10' : 'bg-white/90 border-emerald-200/80'}`}>
                <div className="font-mono text-[9.5px] font-black text-[#0F766E] dark:text-emerald-400">{s.n}</div>
                <div className="font-extrabold text-[11px] mt-0.5">{s.t}</div>
                <div className="text-[10px] opacity-80 leading-snug mt-0.5 break-keep">{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'cad' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2 sm:p-3 gap-2">
          <div className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
            {[
              { id: 'select', label: '선택(V)', icon: MousePointer2 },
              { id: 'node', label: '정점(A)', icon: Move },
              { id: 'bezier', label: '베지어(P)', icon: Spline },
              { id: 'split', label: '면분할(K)', icon: Scissors },
              { id: 'freehand', label: '프리핸드(B)', icon: PenTool },
              { id: 'fill', label: '채우기(G)', icon: PaintBucket },
              { id: 'eyedropper', label: '스포이드(I)', icon: Pipette },
              { id: 'hole', label: '타공 Ø3.5', icon: CheckCircle2 }
            ].map((tl) => {
              const IC = tl.icon;
              return (
                <button
                  key={tl.id}
                  type="button"
                  onClick={() => setCadTool(tl.id)}
                  className={`h-[30px] px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${cadTool === tl.id ? ui.btnAct : ui.btn}`}
                >
                  <IC className="w-3.5 h-3.5 shrink-0" /> {tl.label}
                </button>
              );
            })}

            <span className="w-px h-4 bg-black/10 dark:bg-white/10 shrink-0 mx-0.5" />

            <select
              value={mirrorDrawMode}
              onChange={(e) => setMirrorDrawMode(e.target.value)}
              className={`h-[28px] px-1.5 rounded-lg border text-[10.5px] font-bold outline-none shrink-0 cursor-pointer ${ui.sub} ${ui.border}`}
              title="실시간 대칭 드로잉"
            >
              <option value="none">대칭 OFF</option>
              <option value="vertical">좌우 대칭</option>
              <option value="horizontal">상하 대칭</option>
              <option value="quad">4방 만다라</option>
            </select>

            <button type="button" onClick={() => setSnapEnabled((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${snapEnabled ? ui.btnAct : ui.btn}`} title="정점·중점·격자 자석 스냅">
              <Grid className="w-3 h-3" /> 스냅
            </button>
            {snapEnabled && (
              <select value={snapGridMm} onChange={(e) => setSnapGridMm(Number(e.target.value))} className={`h-[28px] px-1 rounded-lg border font-mono text-[10px] font-bold outline-none shrink-0 ${ui.sub} ${ui.border}`}>
                <option value={0.5}>0.5mm</option>
                <option value={1}>1mm</option>
                <option value={5}>5mm</option>
              </select>
            )}

            {cadTool === 'freehand' && (
              <label className="inline-flex items-center gap-1 px-1.5 font-mono text-[10px] shrink-0">
                <span className={ui.muted}>보정</span>
                <input type="range" min={0} max={100} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-14 accent-[#0F766E]" />
                <b>{stabilizerPct}%</b>
              </label>
            )}

            <button type="button" onClick={() => setShowNumbers((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${showNumbers ? ui.btnAct : ui.btn}`}>
              <Hash className="w-3 h-3" /> 번호
            </button>
            <button type="button" onClick={() => setShowAcrylicCut((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showAcrylicCut ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}>
              아크릴컷
            </button>
            <button type="button" onClick={() => setShowQcOverlay((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${showQcOverlay ? 'bg-amber-500 text-slate-950 border-amber-500' : ui.btn}`}>
              <ShieldCheck className="w-3 h-3" /> 마이터QC
            </button>
          </div>

          <BlossomVectorQuickDock
            accentColor="#0F766E"
            isDark={isDark}
            selectedCount={selectedCellIds.length}
            onInsertVectorPolys={(polys, label) => {
              const cx = (doc.boardW || 210) / 2;
              const cy = (doc.boardH || 297) / 2;
              const created = polys.map((pts, i) => ({
                id: uid('vec'),
                num: 1,
                name: polys.length > 1 ? `${label} ${i + 1}` : label,
                filmId: activeFilmId,
                points: pts.map((p) => ({ x: Number((p.x - 105 + cx).toFixed(2)), y: Number((p.y - 130 + cy).toFixed(2)) })),
                isMirror: false,
                locked: false,
                hidden: false
              }));
              commitDoc((prev) => ({ ...prev, cells: [...(prev.cells || []), ...created] }));
              setSelectedCellIds(created.map((c) => c.id));
              setCadTool('select');
              notify(`[${label}] 편집 가능한 벡터 셀 ${created.length}개 삽입 완료`);
            }}
            onBooleanOp={handleBooleanOp}
            onQuickAction={(act) => {
              if (act === 'duplicate') handleDuplicateSelected();
              else if (act === 'delete') handleDeleteSelected();
              else if (act === 'smooth') handleSmoothSelected();
              else if (act === 'flipH' && selectedCell) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, points: mirrorPoly(c.points, 'x', p.boardW, p.boardH) } : c)) }));
              } else if (act === 'flipV' && selectedCell) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, points: flipPolygonLocal(c.points, 'v') } : c)) }));
              } else if (act === 'round' && selectedCellIds.length) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, points: roundPolygonCorners(c.points, 4.5, 4) } : c)) }));
                notify('유리 셀 모서리 둥글게(필렛) 적용 완료!');
              } else if (act === 'simplify' && selectedCellIds.length) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, points: simplifyPolygonRdp(c.points, 1.4) } : c)) }));
                notify('유리 셀 앵커 점 단순화 완료!');
              } else if (act === 'rotate45' && selectedCellIds.length) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, points: rotatePolygonLocal(c.points, 45) } : c)) }));
              }
            }}
            onPickPaletteColor={(hex) => {
              const existing = allFilms.find((f) => String(f.color).toLowerCase() === hex.toLowerCase());
              let targetId = existing?.id;
              if (!targetId) {
                const nf = { id: uid('pal'), code: `PAL-${customFilms.length + 1}`, name: `팔레트 ${hex}`, type: 'waterglass', color: hex, color2: '#FFFFFF' };
                const next = [nf, ...customFilms];
                setCustomFilms(next);
                safeStorage.save(GLASS_CUSTOM_FILMS_KEY, next);
                targetId = nf.id;
              }
              setActiveFilmId(targetId);
              if (selectedCellIds.length > 0) {
                commitDoc((p) => ({ ...p, cells: p.cells.map((c) => (selectedCellIds.includes(c.id) ? { ...c, filmId: targetId, isMirror: false } : c)) }));
              }
            }}
          />

          <div className="flex-1 min-h-0 flex items-center justify-center relative">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
              <canvas
                ref={cadCanvasRef}
                onPointerDown={handleCadDown}
                onPointerMove={handleCadMove}
                onPointerUp={handleCadUp}
                onPointerCancel={handleCadUp}
                onDoubleClick={() => {
                  if (cadTool === 'bezier' && bezierNodes.length >= 2) commitBezierPath(false);
                }}
                className={`w-full max-w-[1240px] max-h-full aspect-[760/580] rounded-xl border shadow-sm touch-none ${
                  cadTool === 'select' || cadTool === 'node' ? 'cursor-default' : 'cursor-crosshair'
                }`}
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }}
              />
            </ZoomableCanvasViewport>

            {cadTool === 'bezier' && bezierNodes.length > 0 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-900/95 text-white text-[11px] font-bold flex items-center gap-2 shadow-xl">
                <span className="font-mono text-emerald-300">점 {bezierNodes.length}개</span>
                <button type="button" onClick={() => commitBezierPath(false)} className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer">열린 납선</button>
                {bezierNodes.length >= 3 && (
                  <button type="button" onClick={() => commitBezierPath(true)} className="px-2.5 py-0.5 rounded-full bg-[#0F766E] text-white cursor-pointer">유리 셀 닫기</button>
                )}
                <button type="button" onClick={() => { setBezierNodes([]); setBezierCursor(null); }} className="text-slate-400 hover:text-white cursor-pointer">취소</button>
              </div>
            )}

            <div className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded-lg bg-slate-900/80 text-slate-200 font-mono text-[10px] pointer-events-none flex items-center gap-2">
              <span>X {cursorMm.x.toFixed(1)} · Y {cursorMm.y.toFixed(1)} mm</span>
              <span className="opacity-50">|</span>
              <span>셀 {(doc.cells || []).length}개 · 납선 {bom.totalLeadWithLossM}m</span>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'process' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
            <div className="flex items-center gap-1 overflow-x-auto no-sb">
              {FABRICATION_STEPS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setProcessStep(st.id);
                    setProcessAutoPlaying(false);
                    if (st.id === 3) setProcessLeadProgress(Math.min(3, leadOrder.length));
                  }}
                  className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${processStep === st.id ? ui.btnAct : ui.btn}`}
                >
                  <span className="font-mono">{st.id}</span>
                  <span>{st.title.split('·')[1]?.trim().slice(0, 14)}</span>
                  {checkedSteps[st.id] && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
              <p className={`flex-1 min-w-[220px] font-semibold leading-snug ${ui.muted}`}>
                {FABRICATION_STEPS.find((s) => s.id === processStep)?.desc}
              </p>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-extrabold cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(checkedSteps[processStep])}
                  onChange={(e) => setCheckedSteps((p) => ({ ...p, [processStep]: e.target.checked }))}
                  className="w-4 h-4 accent-[#0F766E]"
                />
                <span>이 공정 완료 체크</span>
              </label>
            </div>

            {processStep === 2 && bom.filmRows.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-sb pt-1 border-t border-black/5 dark:border-white/10">
                <button type="button" onClick={() => setProcessHighlightFilmId('')} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${!processHighlightFilmId ? ui.btnAct : ui.btn}`}>전체 보기</button>
                {bom.filmRows.map((r) => (
                  <button
                    key={r.film.id}
                    type="button"
                    onClick={() => setProcessHighlightFilmId(r.film.id)}
                    className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${processHighlightFilmId === r.film.id ? ui.btnAct : ui.btn}`}
                  >
                    <span className="w-3.5 h-3.5 rounded-sm border border-black/20" style={{ backgroundColor: r.film.color }} />
                    <span>{r.film.name} (#{r.cellNums.join(',')})</span>
                  </button>
                ))}
              </div>
            )}

            {processStep === 3 && (
              <div className="flex items-center gap-2 pt-1 border-t border-black/5 dark:border-white/10 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    if (processLeadProgress >= leadOrder.length) setProcessLeadProgress(1);
                    setProcessAutoPlaying((v) => !v);
                  }}
                  className={`h-7 px-3 rounded-lg font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${ui.btnAct}`}
                >
                  <Play className="w-3 h-3" /> {processAutoPlaying ? '일시정지' : '납선 순서 재생'}
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, leadOrder.length)}
                  value={Math.min(processLeadProgress, leadOrder.length)}
                  onChange={(e) => { setProcessAutoPlaying(false); setProcessLeadProgress(Number(e.target.value)); }}
                  className="flex-1 accent-[#0F766E]"
                />
                <span className="font-mono font-bold shrink-0">
                  {Math.min(processLeadProgress, leadOrder.length)} / {leadOrder.length} 셀
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
              <canvas
                ref={processCanvasRef}
                className="w-full max-w-[1240px] max-h-full aspect-[760/560] rounded-xl border shadow-sm"
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }}
              />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}

      {viewMode === 'cutmat' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={`flex items-center p-0.5 rounded-lg border ${ui.sub} ${ui.border}`}>
                <button type="button" onClick={() => setCutMatSubView('silhouette')} className={`h-7 px-2.5 rounded-md text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${cutMatSubView === 'silhouette' ? ui.btnAct : ui.muted}`}>
                  <Grid className="w-3.5 h-3.5" /> 시트지 실루엣 매트 ({filmCutSheets.length}색)
                </button>
                <button type="button" onClick={() => setCutMatSubView('acrylic')} className={`h-7 px-2.5 rounded-md text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${cutMatSubView === 'acrylic' ? ui.btnAct : ui.muted}`}>
                  <Layers className="w-3.5 h-3.5" /> 아크릴 레이저 전개도 ({bom.panels}면)
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {cutMatSubView === 'silhouette' ? (
                  <>
                    <button type="button" onClick={handleExportActiveFilmMatSvg} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                      <FileCode2 className="w-3.5 h-3.5" /> 이 색상 실루엣 SVG
                    </button>
                    <button type="button" onClick={handleExportActiveFilmMatDxf} className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                      <FileCode2 className="w-3.5 h-3.5" /> 이 색상 R12 DXF
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={handleExportMasterSvg} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                      <FileCode2 className="w-3.5 h-3.5" /> 아크릴 발주 1:1 SVG
                    </button>
                    <button type="button" onClick={handleExportMasterDxf} className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                      <FileCode2 className="w-3.5 h-3.5" /> R12 DXF
                    </button>
                  </>
                )}
              </div>
            </div>

            {cutMatSubView === 'silhouette' && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/5 dark:border-white/10 text-[11px]">
                <div className="flex items-center gap-1 overflow-x-auto no-sb">
                  {filmCutSheets.map((sh, idx) => (
                    <button
                      key={sh.film.id}
                      type="button"
                      onClick={() => setActiveFilmSheetIdx(idx)}
                      className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${activeFilmSheetIdx === idx ? ui.btnAct : ui.btn}`}
                    >
                      <span className="w-3.5 h-3.5 rounded-sm border border-black/20" style={{ backgroundColor: sh.film.color }} />
                      <span>{sh.film.name} ({sh.pieces.length})</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 shrink-0 font-mono text-[10.5px]">
                  <label className="inline-flex items-center gap-1">
                    <span className={ui.muted}>여유</span>
                    <input type="number" min={0} max={4} step={0.5} value={filmOverlapMm} onChange={(e) => setFilmOverlapMm(Number(e.target.value))} className={`w-12 h-6 px-1 rounded border text-center ${ui.sub} ${ui.border}`} />
                    <span>mm</span>
                  </label>
                  <label className="inline-flex items-center gap-1 font-sans font-bold cursor-pointer">
                    <input type="checkbox" checked={matMirrorBackside} onChange={(e) => setMatMirrorBackside(e.target.checked)} className="accent-[#0F766E]" />
                    <span>뒷면 반전</span>
                  </label>
                  <label className="inline-flex items-center gap-1 font-sans font-bold cursor-pointer">
                    <input type="checkbox" checked={matRegMarks} onChange={(e) => setMatRegMarks(e.target.checked)} className="accent-[#0F766E]" />
                    <span>등록마크</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            {cutMatSubView === 'silhouette' ? (
              filmCutSheets.length > 0 ? (
                <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
                  <canvas ref={matCanvasRef} className="w-full max-w-[1040px] max-h-full aspect-square rounded-xl border shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }} />
                </ZoomableCanvasViewport>
              ) : (
                <div className={`p-8 rounded-2xl border text-center text-[12px] font-bold ${ui.panel} ${ui.border} ${ui.muted}`}>
                  먼저 [1. 도안 설계]에서 유리 셀을 그리거나 프로 도안을 불러오세요.
                </div>
              )
            ) : (
              <ZoomableCanvasViewport isDark={isDark} accentColor="#0F766E">
                <canvas ref={netCanvasRef} className="w-full max-w-[1240px] max-h-full aspect-[860/640] rounded-xl border shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFDAD0' }} />
              </ZoomableCanvasViewport>
            )}
          </div>
        </div>
      )}

      {viewMode === 'leadkit' && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <BlossomGlassLeadOrderKit
            title={doc.title || '글라스아트 도안'}
            boardW={doc.boardW || 160}
            boardH={doc.boardH || 160}
            polylines={[
              ...(acrylicOutline?.length >= 3 ? [{ points: acrylicOutline, closed: true }] : []),
              ...(doc.cells || []).filter((c) => !c.hidden && c.points?.length >= 3).map((c) => ({ points: c.points, closed: true })),
              ...(doc.extraLines || []).filter((l) => l.points?.length >= 2).map((l) => ({ points: l.points, closed: false }))
            ]}
            isDark={isDark}
            onNotify={notify}
          />
        </div>
      )}

      {viewMode === 'kit' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'front', label: '1P 앞면 납선 (1:1)' },
                { id: 'back', label: '2P 뒷면 반전 필름 (1:1)' },
                { id: 'lineart', label: '흑백 선화 트레이싱' }
              ].map((md) => (
                <button key={md.id} type="button" onClick={() => setKitSideMode(md.id)} className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold cursor-pointer ${kitSideMode === md.id ? ui.btnAct : ui.btn}`}>
                  {md.label}
                </button>
              ))}
              <input
                type="text"
                value={brandTag}
                onChange={(e) => setBrandTag(e.target.value)}
                placeholder="@브랜드 표기"
                className={`h-8 w-32 px-2 rounded-lg border font-mono text-[11px] outline-none ${ui.sub} ${ui.border}`}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handlePrintAllInOneWorkshopPdf} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
                <Printer className="w-3.5 h-3.5" /> 3P 올인원 A4 인쇄 · PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  const c = kitCanvasRef.current;
                  if (!c) return;
                  c.toBlob((blob) => {
                    if (blob) triggerFileDownload(blob, `${safeSlug}_A4_${kitSideMode}.png`, 'image/png');
                  });
                  notify('현재 A4 1:1 도안지 PNG 저장 완료');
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
