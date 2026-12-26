// src/components/BlossomTopperStudioPro.js
// Blossom Atelier — 사용자 도안 직접 업로드(SVG·PNG·JPG 누끼) · 순수 자유 드로잉(열린 선/채우기 분리) · 종이별 실루엣 분리 스튜디오
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  CheckCircle2,
  Combine,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  FilePlus2,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  ImagePlus,
  Layers,
  Lock,
  MousePointer2,
  Move,
  PaintBucket,
  PenTool,
  Printer,
  RotateCcw,
  RotateCw,
  Play,
  Save,
  Scissors,
  Shapes,
  Sparkles,
  Spline,
  Sun,
  Trash2,
  Type,
  Unlock,
  Upload,
  Users
} from 'lucide-react';
import {
  PAPER_SIZE_PRESETS,
  SILHOUETTE_CUT_PRESETS,
  TOPPER_GENRES
} from './BlossomCraftSpecs';
import { OneEuroStabilizer, rdpSimplify } from './BlossomPrecisionVectorKernel';
import { smartRemoveBackground } from './BlossomProCreativeEngine';
import BlossomColorStudio from './BlossomColorStudio';
import { BLOSSOM_FONT_CATALOG, ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';
import BlossomVectorQuickDock from './BlossomVectorDesignerKit';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import { findShapeBuilderHits, rotatePolygonLocal, roundPolygonCorners, simplifyPolygonRdp } from './BlossomVectorSuperEngine';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';
import {
  computeSmartSnapGuides,
  deleteVertexFromPoly,
  makeDragShapePolygon,
  distToSegment,
  insertVertexOnPoly,
  mirrorPoly,
  pointInPoly,
  sampleNodesToPoly,
  splitPolygonWithLine,
  transformPoly
} from './BlossomGlassVectorEngine';
import {
  CAMEO_PAPER_SETTINGS,
  TOPPER_5_LAYERS,
  TOPPER_CAKE_SPECS,
  TOPPER_WORKFLOW_6_STAGES,
  analyzeTopperEngineeringQC,
  buildTopper4LayerMasterSvg,
  buildTopperMasterBuilderJsx
} from './BlossomTopperProductionKit';
import {
  TOPPER_FONT_CATALOG,
  TOPPER_STUDIO_BG_PRESETS,
  ensureTopperGoogleFontsLoaded,
  buildPaperSeparatedSheets,
  buildTopperSingleSheetDxf,
  buildTopperSingleSheetSvg,
  createBlankTopperDocV33,
  getTopperPartBounds,
  offsetTopperPolygon,
  parseUploadedSvgToTopperParts,
  renderTopperArtisticCanvas,
  renderTopperAssemblyBlueprintCanvas,
  renderTopperPaperMatCanvas,
  runTopperBooleanOp
} from './BlossomTopperPaperEngine';

const TOPPER_DOC_STORAGE_KEY = 'blossom_topper_pro_clean_v34';
const TOPPER_LIB_IDB_NAME = 'blossom_topper_user_library_v1';
const TOPPER_LIB_STORE = 'templates';
const MERGED_TOPPER_FONTS = [
  ...TOPPER_FONT_CATALOG,
  ...BLOSSOM_FONT_CATALOG.map((f) => ({
    id: f.family,
    label: `[무료팩] ${f.ko}`,
    family: `'${f.family}', 'Pretendard', sans-serif`
  }))
];

function uid(prefix = 'tp') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

// 5MB 제한 없는 IndexedDB 개인 도안 보관함 유틸
function openTopperLibDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IDB'));
    const req = indexedDB.open(TOPPER_LIB_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(TOPPER_LIB_STORE)) {
        req.result.createObjectStore(TOPPER_LIB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbListSavedToppers() {
  try {
    const db = await openTopperLibDb();
    const list = await new Promise((resolve, reject) => {
      const tx = db.transaction(TOPPER_LIB_STORE, 'readonly');
      const req = tx.objectStore(TOPPER_LIB_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  } catch (_) {
    return [];
  }
}

async function idbPutSavedTopper(entry) {
  try {
    const db = await openTopperLibDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(TOPPER_LIB_STORE, 'readwrite');
      tx.objectStore(TOPPER_LIB_STORE).put(entry);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (_) {
    return false;
  }
}

async function idbDeleteSavedTopper(id) {
  try {
    const db = await openTopperLibDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(TOPPER_LIB_STORE, 'readwrite');
      tx.objectStore(TOPPER_LIB_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (_) {
    return false;
  }
}

export default function BlossomTopperStudioPro({ isDark = false, onNotify, logoDataUrl = '' }) {
  const layout = useAdaptiveStudioLayout();

  // 순수 A4 백지 시작 (샘플 도안 0%!)
  const [doc, setDoc] = useState(() => {
    const saved = safeStorage.load(TOPPER_DOC_STORAGE_KEY, null);
    return saved && Array.isArray(saved.parts) ? saved : createBlankTopperDocV33('cake', 210, 297);
  });
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [savedLibrary, setSavedLibrary] = useState([]);

  // 4대 실전 제작 스테이지
  const [viewMode, setViewMode] = useState('cad'); // 'cad' | 'sheets' | 'blueprint' | 'inspect'

  // 2D 드로잉 도구 (브러시는 열린 선만, 채우기는 명시적 Fill 툴로!)
  const [cadTool, setCadTool] = useState('select'); // 'select' | 'node' | 'text' | 'shape' | 'freehand' | 'bezier' | 'fill' | 'knife' | 'eraser'
  const [dragShapeKind, setDragShapeKind] = useState('roundRect'); // 'roundRect' | 'circle' | 'heart' | 'star' | 'arch' | 'banner' | 'rect' | 'line'
  const [dragShapeFill, setDragShapeFill] = useState(false);
  const [dragShapeDraft, setDragShapeDraft] = useState(null);
  const [bezierDragIdx, setBezierDragIdx] = useState(-1);
  const [smartGuides, setSmartGuides] = useState([]);
  const [selectedPartIds, setSelectedPartIds] = useState([]);
  const [activePaperId, setActivePaperId] = useState('paper_black_350');
  const [activeColor, setActiveColor] = useState('#1B1A19');
  const [brushWidthMm, setBrushWidthMm] = useState(2.0);
  const [stabilizerPct, setStabilizerPct] = useState(65);
  const [showCakeGuide, setShowCakeGuide] = useState(true);
  const [showStick, setShowStick] = useState(true);
  const [showCutOnly, setShowCutOnly] = useState(false);
  const [cakeSpecId, setCakeSpecId] = useState('cake_1');
  const [midOffsetMm, setMidOffsetMm] = useState(2.5);
  const [baseOffsetMm, setBaseOffsetMm] = useState(5.0);
  const [includeBackplate, setIncludeBackplate] = useState(true);
  const [showCogOverlay, setShowCogOverlay] = useState(true);
  const [assemblyPhase, setAssemblyPhase] = useState(5);
  const [phaseAutoPlay, setPhaseAutoPlay] = useState(false);
  const [shapeBuilderMode, setShapeBuilderMode] = useState(null);
  const [sbTrail, setSbTrail] = useState(null);
  const [studioBgPreset, setStudioBgPreset] = useState('cream_linen');
  const processCanvasRef = useRef(null);

  // 업로드 · 밑그림 상태
  const [removeBgOnUpload, setRemoveBgOnUpload] = useState(true);
  const [underlayImg, setUnderlayImg] = useState(null);
  const [underlayOpacity, setUnderlayOpacity] = useState(0.35);
  const [imgRedrawTick, setImgRedrawTick] = useState(0);

  // 종이별 분리 매트 옵션
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [matRegMarks, setMatRegMarks] = useState(false);
  const [matWeeding, setMatWeeding] = useState(true);
  const [matMirrorOverride, setMatMirrorOverride] = useState(false);

  // 실물 지류 검수 옵션
  const [lightAngleDeg, setLightAngleDeg] = useState(34);
  const [brandTag, setBrandTag] = useState('@blossom_topper_');

  // 단체 이름 생성
  const [batchNamesText, setBatchNamesText] = useState('서윤\n하준\n지우\n도윤\n서아');

  // 좌/우 패널 탭 (샘플/부티크 탭 완전 제거 → 올리기·도안함 최우선!)
  const [leftTab, setLeftTab] = useState('upload'); // 'upload' | 'text' | 'papers' | 'batch'
  const [rightTab, setRightTab] = useState('edit'); // 'edit' | 'layers' | 'export'

  // 드로잉 드래프트
  const [bezierNodes, setBezierNodes] = useState([]);
  const [bezierCursor, setBezierCursor] = useState(null);
  const [freehandDraft, setFreehandDraft] = useState(null);
  const [knifeDraft, setKnifeDraft] = useState(null);
  const [textQuickInput, setTextQuickInput] = useState('');
  const [textQuickFont, setTextQuickFont] = useState('serif_lux');
  const stabRef = useRef(null);
  const dragRef = useRef(null);

  // 파일 input Refs
  const svgUploadRef = useRef(null);
  const imgUploadRef = useRef(null);
  const underlayUploadRef = useRef(null);
  const jsonLoadRef = useRef(null);

  // 캔버스 Refs
  const cadCanvasRef = useRef(null);
  const matCanvasRef = useRef(null);
  const blueprintCanvasRef = useRef(null);
  const inspectCanvasRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  const papersMap = useMemo(() => {
    const m = {};
    SILHOUETTE_CUT_PRESETS.forEach((p) => { m[p.id] = p; });
    return m;
  }, []);

  const topperQC = useMemo(
    () => analyzeTopperEngineeringQC(doc, cakeSpecId, {
      midOffsetMm,
      baseOffsetMm,
      hasBackplate: includeBackplate,
      glitterFlipOn: matMirrorOverride
    }),
    [doc, cakeSpecId, midOffsetMm, baseOffsetMm, includeBackplate, matMirrorOverride]
  );

  const separatedSheets = useMemo(() => buildPaperSeparatedSheets(doc, papersMap), [doc, papersMap]);
  const primarySelId = selectedPartIds[0] || null;
  const selectedPart = useMemo(
    () => (doc.parts || []).find((p) => p.id === primarySelId) || null,
    [doc.parts, primarySelId]
  );

  // 개인 보관함 로드 + 26종 Google Fonts 자동 로드
  useEffect(() => {
    ensureTopperGoogleFontsLoaded();
    ensureBlossomFontsLoaded();
    idbListSavedToppers().then(setSavedLibrary);
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => setImgRedrawTick((t) => t + 1)).catch(() => {});
      const onLoaded = () => setImgRedrawTick((t) => t + 1);
      document.fonts.addEventListener?.('loadingdone', onLoaded);
      return () => document.fonts.removeEventListener?.('loadingdone', onLoaded);
    }
    return undefined;
  }, []);

  // Phase 1->5 공정 시뮬레이션 자동재생 타이머
  useEffect(() => {
    if (!phaseAutoPlay || viewMode !== 'process') return undefined;
    const iv = setInterval(() => {
      setAssemblyPhase((p) => (p >= 5 ? 1 : p + 1));
    }, 1500);
    return () => clearInterval(iv);
  }, [phaseAutoPlay, viewMode]);

  // 로컬 자동 저장 (대용량 dataUrl 이미지는 안전하게 IndexedDB/보관함 권장, localStorage 초과 방어)
  useEffect(() => {
    try {
      const approx = JSON.stringify(doc);
      if (approx.length < 1_500_000) safeStorage.save(TOPPER_DOC_STORAGE_KEY, doc);
    } catch (_) {}
  }, [doc]);

  useEffect(() => {
    if (activeSheetIdx >= separatedSheets.length && separatedSheets.length > 0) setActiveSheetIdx(0);
  }, [separatedSheets.length, activeSheetIdx]);

  useEffect(() => {
    const sh = separatedSheets[activeSheetIdx];
    if (sh) setMatMirrorOverride(Boolean(sh.mirrorRecommended));
  }, [activeSheetIdx, separatedSheets]);

  const commitDoc = useCallback((updater, pushUndo = true) => {
    setDoc((prev) => {
      if (pushUndo) {
        setUndoStack((u) => [prev, ...u.slice(0, 39)]);
        setRedoStack([]);
      }
      return typeof updater === 'function' ? updater(prev) : updater;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [doc, ...r.slice(0, 39)]);
    setUndoStack(rest);
    setDoc(prev);
    setSelectedPartIds([]);
  }, [undoStack, doc]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [doc, ...u.slice(0, 39)]);
    setRedoStack(rest);
    setDoc(next);
    setSelectedPartIds([]);
  }, [redoStack, doc]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedPartIds.length) return;
    const delSet = new Set(selectedPartIds);
    commitDoc((prev) => ({
      ...prev,
      parts: (prev.parts || []).filter((p) => !delSet.has(p.id) || p.locked)
    }));
    setSelectedPartIds([]);
    notify('선택한 파츠를 삭제했습니다.');
  }, [selectedPartIds, commitDoc, notify]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedPartIds.length) return;
    const selSet = new Set(selectedPartIds);
    const clones = (doc.parts || [])
      .filter((p) => selSet.has(p.id))
      .map((p) => ({
        ...p,
        id: uid('pt'),
        name: `${p.name || '파츠'} 복제`,
        ...(p.kind === 'poly' || p.kind === 'stroke'
          ? { points: transformPoly(p.points, { dx: 8, dy: 8 }) }
          : { x: (p.x || 80) + 8, y: (p.y || 70) + 8 })
      }));
    if (!clones.length) return;
    commitDoc((prev) => ({ ...prev, parts: [...prev.parts, ...clones] }));
    setSelectedPartIds(clones.map((c) => c.id));
    notify(`${clones.length}개 파츠 복제 완료`);
  }, [selectedPartIds, doc.parts, commitDoc, notify]);

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo(); else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); handleRedo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'd') { e.preventDefault(); handleDuplicateSelected(); return; }
      if (k === 'delete' || k === 'backspace') {
        if (bezierNodes.length > 0) { e.preventDefault(); setBezierNodes((p) => p.slice(0, -1)); }
        else if (selectedPartIds.length > 0) { e.preventDefault(); handleDeleteSelected(); }
        return;
      }
      if (k === 'escape') {
        setBezierNodes([]); setBezierCursor(null); setKnifeDraft(null); setFreehandDraft(null); setDragShapeDraft(null); setBezierDragIdx(-1); setSelectedPartIds([]);
        return;
      }
      if (k === 'v') setCadTool('select');
      else if (k === 'a') setCadTool('node');
      else if (k === 'b') setCadTool('freehand');
      else if (k === 'p') setCadTool('bezier');
      else if (k === 'g') setCadTool('fill');
      else if (k === 'k') setCadTool('knife');
      else if (k === 't') setCadTool('text');
      else if (k === 's') setCadTool('shape');
      else if (k === 'e') setCadTool('eraser');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, handleDuplicateSelected, handleDeleteSelected, bezierNodes.length, selectedPartIds.length]);

  // =====================================================================
  // 사용자 직접 업로드 (SVG 벡터 / PNG·JPG 누끼 / 밑그림 트레이싱 / 내 보관함 저장)
  // =====================================================================
  const handleUploadSvgFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const svgStr = String(reader.result || '');
      const parsedParts = parseUploadedSvgToTopperParts(svgStr, doc.boardW, doc.boardH, activePaperId);
      if (!parsedParts.length) {
        notify('SVG에서 벡터 경로를 찾지 못했습니다. 일러스트/실루엣에서 윤곽선(Outline)으로 저장한 SVG를 올려주세요.');
        return;
      }
      commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), ...parsedParts] }));
      setSelectedPartIds(parsedParts.map((p) => p.id));
      setCadTool('select');
      notify(`내 SVG 도안 업로드 완료! (${parsedParts.length}개 벡터 파츠 추가됨)`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUploadImagePart = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let finalUrl = String(reader.result || '');
        let wPx = img.width || 300;
        let hPx = img.height || 300;
        if (removeBgOnUpload) {
          try {
            const cut = smartRemoveBackground(img, { tolerance: 36, feather: 2, maxSide: 900, tightenCrop: true });
            if (cut?.dataUrl) {
              finalUrl = cut.dataUrl;
              wPx = cut.width || wPx;
              hPx = cut.height || hPx;
            }
          } catch (_) {}
        }
        const maxMm = Math.min(doc.boardW * 0.62, doc.boardH * 0.56, 130);
        const ratio = maxMm / Math.max(1, wPx, hPx);
        const wMm = Number((wPx * ratio).toFixed(1));
        const hMm = Number((hPx * ratio).toFixed(1));
        const np = {
          id: uid('img'),
          kind: 'image',
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 16),
          layerIdx: 2,
          paperId: 'paper_snow_white',
          color: '#FFFFFF',
          dataUrl: finalUrl,
          x: Number((doc.boardW / 2).toFixed(1)),
          y: Number((doc.boardH * 0.44).toFixed(1)),
          w: wMm,
          h: hMm,
          rotate: 0,
          locked: false,
          hidden: false
        };
        commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
        setSelectedPartIds([np.id]);
        setCadTool('select');
        setImgRedrawTick((t) => t + 1);
        notify(`내 이미지 도안 [${np.name}] 추가 완료${removeBgOnUpload ? ' (배경 자동 제거됨)' : ''}`);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUploadUnderlay = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        notify('트레이싱 밑그림이 깔렸습니다. 브러시(B) 또는 베지어(P)로 자유롭게 선을 그려보세요.');
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveToMyLibrary = async () => {
    const entry = {
      id: doc.id || uid('lib'),
      title: doc.title || '내 토퍼 도안',
      savedAt: Date.now(),
      partCount: (doc.parts || []).length,
      doc: { ...doc }
    };
    const ok = await idbPutSavedTopper(entry);
    if (ok) {
      setSavedLibrary(await idbListSavedToppers());
      notify(`[${entry.title}] 내 보관함에 저장되었습니다.`);
    } else {
      notify('보관함 저장에 실패했습니다.');
    }
  };

  const handleLoadFromLibrary = (entry) => {
    if (!entry?.doc) return;
    commitDoc(entry.doc);
    setSelectedPartIds([]);
    notify(`내 보관함 [${entry.title}] 불러오기 완료`);
  };

  const handleDeleteFromLibrary = async (id) => {
    await idbDeleteSavedTopper(id);
    setSavedLibrary(await idbListSavedToppers());
    notify('보관함에서 삭제했습니다.');
  };

  // 문구 · 백지 · 패스파인더 · 베지어 · 단체 생성
  const handleAddText = () => {
    const txt = textQuickInput.trim();
    if (!txt) return notify('문구를 입력해 주세요.');
    const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
    const np = {
      id: uid('txt'),
      kind: 'text',
      name: txt.slice(0, 12),
      layerIdx: 3,
      paperId: pSpec.id,
      color: activeColor || pSpec.color,
      text: txt,
      fontId: textQuickFont,
      x: Number((doc.boardW / 2).toFixed(1)),
      y: Number((doc.boardH * 0.42 + ((doc.parts || []).length % 3) * 18).toFixed(1)),
      fontSize: 16,
      curveDeg: 0,
      letterSpacing: 0.4,
      locked: false,
      hidden: false
    };
    commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
    setSelectedPartIds([np.id]);
    setTextQuickInput('');
    setCadTool('select');
    notify(`문구 [${txt}] 추가 완료`);
  };

  const handleNewBlank = () => {
    commitDoc(createBlankTopperDocV33('cake', 210, 297));
    setSelectedPartIds([]);
    setBezierNodes([]);
    setUnderlayImg(null);
    setCadTool('freehand');
    notify('새 A4 백지가 준비되었습니다. 브러시(B)로 자유롭게 그리거나 내 도안을 올려주세요.');
  };

  const handleBooleanOp = (op) => {
    const res = runTopperBooleanOp(doc.parts || [], selectedPartIds, op);
    if (!res || !res.length) return notify('겹치는 닫힌 도형 파츠를 2개 이상 Shift+클릭으로 선택해 주세요.');
    const selSet = new Set(selectedPartIds);
    const first = (doc.parts || []).find((p) => p.id === selectedPartIds[0]);
    const labelMap = { union: '합치기', subtract: '빼기', intersect: '교차' };
    const created = res.map((pts, i) => ({
      id: uid('bool'),
      kind: 'poly',
      name: `${first?.name || '도형'} (${labelMap[op]}${res.length > 1 ? ` ${i + 1}` : ''})`,
      layerIdx: first?.layerIdx || 2,
      paperId: first?.paperId || activePaperId,
      color: first?.color || activeColor,
      fillEnabled: first?.fillEnabled !== false,
      points: pts,
      locked: false,
      hidden: false
    }));
    commitDoc((prev) => ({
      ...prev,
      parts: [...prev.parts.filter((p) => !selSet.has(p.id) || p.kind !== 'poly'), ...created]
    }));
    setSelectedPartIds(created.map((c) => c.id));
    notify(`패스파인더 [${labelMap[op]}] 완료`);
  };

  const commitBezierPath = (closed = false) => {
    if (bezierNodes.length < 2) {
      setBezierNodes([]);
      setBezierCursor(null);
      return;
    }
    const pts = sampleNodesToPoly(bezierNodes, closed, 8);
    const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
    if (closed && pts.length >= 3) {
      const np = {
        id: uid('bez'),
        kind: 'poly',
        name: '베지어 닫힌 도형',
        layerIdx: 2,
        paperId: pSpec.id,
        color: activeColor || pSpec.color,
        fillEnabled: false, // 기본은 선만! 채우기는 채우기(G)로 명시적 적용
        strokeWidth: brushWidthMm,
        points: pts,
        locked: false,
        hidden: false
      };
      commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
      setSelectedPartIds([np.id]);
      notify('베지어 닫힌 도형 생성됨 (내부를 채우려면 채우기(G)를 클릭하세요)');
    } else {
      const np = {
        id: uid('bzs'),
        kind: 'stroke',
        name: '베지어 열린 선',
        layerIdx: 2,
        paperId: pSpec.id,
        color: activeColor || pSpec.color,
        strokeWidth: brushWidthMm,
        points: pts,
        locked: false,
        hidden: false
      };
      commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
      setSelectedPartIds([np.id]);
      notify('베지어 열린 선 생성됨');
    }
    setBezierNodes([]);
    setBezierCursor(null);
  };

  const handleBatchGenerateNames = () => {
    const names = batchNamesText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 30);
    if (!names.length) return notify('이름 목록을 한 줄에 하나씩 입력해 주세요.');
    const cols = 3;
    const cellW = 54;
    const cellH = 24;
    const parts = names.map((nm, idx) => ({
      id: uid(`bn${idx}`),
      kind: 'text',
      name: `단체이름 ${nm}`,
      layerIdx: 3,
      paperId: activePaperId,
      color: activeColor,
      text: nm,
      fontId: textQuickFont,
      x: Number((38 + (idx % cols) * cellW).toFixed(1)),
      y: Number((28 + Math.floor(idx / cols) * cellH).toFixed(1)),
      fontSize: 13.5,
      curveDeg: 0,
      letterSpacing: 0.4,
      locked: false,
      hidden: false
    }));
    commitDoc((prev) => ({
      ...prev,
      title: `단체 이름 토퍼 (${names.length}명)`,
      genre: 'batch',
      boardW: 210,
      boardH: Math.max(160, Math.ceil(names.length / cols) * cellH + 40),
      parts
    }));
    setSelectedPartIds([]);
    notify(`단체 ${names.length}명 일괄 생성 완료`);
  };

  // =====================================================================
  // 2D CAD 좌표 변환 & 렌더링
  // =====================================================================
  const getCadTransform = useCallback(() => {
    const W = 800;
    const H = 600;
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

  const clientToMm = useCallback((e) => {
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
  }, [getCadTransform]);

  const hitTestPart = useCallback((pt, list) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if (p.hidden) continue;
      if (p.kind === 'poly' && p.points?.length >= 3) {
        if (pointInPoly(pt, p.points)) return p;
        for (let k = 0; k < p.points.length; k++) {
          if (distToSegment(pt, p.points[k], p.points[(k + 1) % p.points.length]).dist < 4.0) return p;
        }
      } else if (p.kind === 'stroke' && p.points?.length >= 2) {
        for (let k = 0; k < p.points.length - 1; k++) {
          if (distToSegment(pt, p.points[k], p.points[k + 1]).dist < Math.max(4.0, (p.strokeWidth || 2) + 2)) return p;
        }
      } else {
        const bb = getTopperPartBounds(p);
        if (pt.x >= bb.minX - 3 && pt.x <= bb.maxX + 3 && pt.y >= bb.minY - 3 && pt.y <= bb.maxY + 3) return p;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    const onImgLoaded = () => setImgRedrawTick((t) => t + 1);
    if (viewMode === 'cad' && cadCanvasRef.current) {
      renderTopperArtisticCanvas(cadCanvasRef.current, doc, papersMap, {
        W: 800,
        H: 600,
        isDark,
        lightAngleDeg,
        selectedPartIds,
        showCakeGuide,
        showStick,
        showCutOnly,
        studioBg: false,
        underlayImg,
        underlayOpacity,
        knifeDraft,
        freehandDraft,
        freehandColor: activeColor,
        freehandWidthMm: brushWidthMm,
        bezierNodes,
        bezierCursor: bezierDragIdx < 0 ? bezierCursor : null,
        dragShapeDraft,
        smartGuides,
        activeTool: cadTool,
        sbTrail,
        shapeBuilderMode,
        onImgLoad: onImgLoaded
      });
      if (cadCanvasRef.current) {
        const c = cadCanvasRef.current;
        const ctx = c.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const { bh, scale, offX, offY } = getCadTransform();
        ctx.save();
        ctx.scale(dpr, dpr);
        if (showCogOverlay && (doc.parts || []).length > 0) {
          const cogPx = offX + topperQC.cog.x * scale;
          const cogPy = offY + topperQC.cog.y * scale;
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cogPx, cogPy, 6, 0, Math.PI * 2);
          ctx.moveTo(cogPx - 10, cogPy); ctx.lineTo(cogPx + 10, cogPy);
          ctx.moveTo(cogPx, cogPy - 10); ctx.lineTo(cogPx, cogPy + 10);
          ctx.stroke();
          ctx.fillStyle = '#E11D48';
          ctx.font = '800 9px ui-monospace, monospace';
          ctx.fillText(`CoG (${topperQC.cog.shiftX >= 0 ? `+${topperQC.cog.shiftX}` : topperQC.cog.shiftX}mm · ${topperQC.recommendedSticks}스틱)`, cogPx + 10, cogPy - 4);
        }
        const barPx = 50 * scale;
        const sx = offX + 8;
        const sy = offY + bh * scale - 8;
        ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.65)' : '#334155';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx, sy - barPx); ctx.lineTo(sx, sy); ctx.lineTo(sx + barPx, sy);
        ctx.stroke();
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.font = '700 8.5px ui-monospace, monospace';
        ctx.fillText('50×50mm (100% 검수)', sx + 4, sy - 4);
        ctx.restore();
      }
    } else if (viewMode === 'sheets' && matCanvasRef.current && separatedSheets[activeSheetIdx]) {
      renderTopperPaperMatCanvas(matCanvasRef.current, separatedSheets[activeSheetIdx], {
        isDark,
        showRegMarks: matRegMarks,
        showWeeding: matWeeding,
        mirrorCut: matMirrorOverride
      });
    } else if (viewMode === 'blueprint' && blueprintCanvasRef.current) {
      renderTopperAssemblyBlueprintCanvas(blueprintCanvasRef.current, doc, separatedSheets, papersMap, { isDark });
    } else if (viewMode === 'process' && processCanvasRef.current) {
      renderTopperArtisticCanvas(processCanvasRef.current, { ...doc, baseEnabled: true, midHaloEnabled: midOffsetMm > 0, baseOffsetMm, midHaloOffsetMm: midOffsetMm }, papersMap, {
        W: 840,
        H: 620,
        isDark,
        lightAngleDeg,
        selectedPartIds: [],
        showCakeGuide: assemblyPhase === 5,
        showStick: assemblyPhase >= 2,
        showCutOnly: false,
        studioBg: assemblyPhase === 5,
        studioBgPreset,
        assemblyPhase,
        onImgLoad: onImgLoaded
      });
    } else if (viewMode === 'inspect' && inspectCanvasRef.current) {
      renderTopperArtisticCanvas(inspectCanvasRef.current, { ...doc, baseEnabled: true, midHaloEnabled: midOffsetMm > 0, baseOffsetMm, midHaloOffsetMm: midOffsetMm }, papersMap, {
        W: 840,
        H: 660,
        isDark,
        lightAngleDeg,
        selectedPartIds: [],
        showCakeGuide: studioBgPreset === 'cake_pastel',
        showStick: true,
        showCutOnly: false,
        studioBg: true,
        studioBgPreset,
        onImgLoad: onImgLoaded
      });
    }
  }, [
    viewMode, doc, papersMap, isDark, lightAngleDeg, selectedPartIds, showCakeGuide, showStick, showCutOnly,
    underlayImg, underlayOpacity, knifeDraft, freehandDraft, activeColor, brushWidthMm, bezierNodes, bezierCursor, bezierDragIdx, dragShapeDraft, smartGuides, cadTool,
    separatedSheets, activeSheetIdx, matRegMarks, matWeeding, matMirrorOverride, imgRedrawTick, getCadTransform, showCogOverlay, topperQC, assemblyPhase, studioBgPreset, midOffsetMm, baseOffsetMm, sbTrail, shapeBuilderMode
  ]);

  // =====================================================================
  // 2D CAD 포인터 이벤트 (자유 브러시 = 순수 열린 선만! 채우기/지우개 분리!)
  // =====================================================================
  const handleCadDown = (e) => {
    const pt = clientToMm(e);
    const list = doc.parts || [];

    if (shapeBuilderMode) {
      setSbTrail([pt]);
      return;
    }
    if (cadTool === 'eraser') {
      const target = hitTestPart(pt, list);
      if (target && !target.locked) {
        commitDoc((prev) => ({ ...prev, parts: prev.parts.filter((x) => x.id !== target.id) }));
        setSelectedPartIds((prev) => prev.filter((id) => id !== target.id));
      }
      return;
    }

    if (cadTool === 'fill') {
      const target = hitTestPart(pt, list);
      if (target && !target.locked) {
        const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
        commitDoc((prev) => ({
          ...prev,
          parts: prev.parts.map((x) => {
            if (x.id !== target.id) return x;
            if (x.kind === 'stroke') {
              // 열린 선을 채우기 클릭 시 닫힌 면으로 변환할지 선택적으로 채움 적용
              return { ...x, kind: 'poly', fillEnabled: true, paperId: pSpec.id, color: activeColor || pSpec.color };
            }
            return { ...x, fillEnabled: true, paperId: pSpec.id, color: activeColor || pSpec.color };
          })
        }));
        setSelectedPartIds([target.id]);
      }
      return;
    }

    if (cadTool === 'text') {
      const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
      const np = {
        id: uid('txt'),
        kind: 'text',
        name: '새 문구',
        layerIdx: 3,
        paperId: pSpec.id,
        color: activeColor || pSpec.color,
        text: textQuickInput.trim() || '여기를 눌러\n문구를 수정하세요',
        fontId: textQuickFont,
        x: pt.x,
        y: pt.y,
        fontSize: 16,
        lineHeight: 0.98,
        curveDeg: 0,
        letterSpacing: -0.6,
        rotate: 0,
        locked: false,
        hidden: false
      };
      commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
      setSelectedPartIds([np.id]);
      setRightTab('edit');
      setCadTool('select');
      notify('문구 배치 완료 — 우측 패널에서 줄바꿈·자간(접합)·크기를 바로 편집하세요.');
      return;
    }

    if (cadTool === 'shape') {
      setDragShapeDraft({ kind: dragShapeKind, a: pt, b: pt, shift: e.shiftKey, fill: dragShapeFill });
      return;
    }

    if (cadTool === 'knife') {
      setKnifeDraft({ a: pt, b: pt });
      return;
    }

    if (cadTool === 'freehand') {
      stabRef.current = new OneEuroStabilizer(stabilizerPct);
      setFreehandDraft([stabRef.current.filter(pt.x, pt.y, Date.now())]);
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

    if (cadTool === 'node' && selectedPart && (selectedPart.kind === 'poly' || selectedPart.kind === 'stroke') && !selectedPart.locked) {
      const vIdx = selectedPart.points.findIndex((vp) => Math.hypot(vp.x - pt.x, vp.y - pt.y) < 5.5);
      if (vIdx >= 0) {
        if (e.altKey) {
          const nextPts = deleteVertexFromPoly(selectedPart.points, vIdx);
          commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, points: nextPts } : x)) }));
          return;
        }
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = { kind: 'vertex', partId: selectedPart.id, vIdx };
        return;
      }
      let bestSeg = -1;
      let bestProj = null;
      let bestD = 4.2;
      const pts = selectedPart.points;
      const segCnt = selectedPart.kind === 'poly' ? pts.length : pts.length - 1;
      for (let i = 0; i < segCnt; i++) {
        const r = distToSegment(pt, pts[i], pts[(i + 1) % pts.length]);
        if (r.dist < bestD && r.t > 0.08 && r.t < 0.92) { bestD = r.dist; bestSeg = i; bestProj = r.proj; }
      }
      if (bestSeg >= 0 && bestProj) {
        const nextPts = insertVertexOnPoly(pts, bestSeg, bestProj);
        commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, points: nextPts } : x)) }));
        notify('변 위에 정점을 추가했습니다.');
        return;
      }
    }

    if (cadTool === 'select' && selectedPart && selectedPartIds.length === 1 && !selectedPart.locked) {
      const bb = getTopperPartBounds(selectedPart);
      const cxM = (bb.minX + bb.maxX) / 2;
      const cyM = (bb.minY + bb.maxY) / 2;
      const { scale: curSc } = getCadTransform();
      const rotHandleY = bb.minY - 22 / Math.max(0.5, curSc);
      if (Math.hypot(pt.x - cxM, pt.y - rotHandleY) < 6.0) {
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = {
          kind: 'rotate_part',
          partId: selectedPart.id,
          pivot: { x: cxM, y: cyM },
          startAng: Math.atan2(pt.y - cyM, pt.x - cxM),
          origRot: Number(selectedPart.rotate) || 0,
          origPts: (selectedPart.kind === 'poly' || selectedPart.kind === 'stroke') ? selectedPart.points.map((p) => ({ ...p })) : null
        };
        return;
      }
      const padM = 4 / Math.max(0.5, curSc);
      const corners = [
        { x: bb.minX - padM, y: bb.minY - padM, ax: bb.maxX, ay: bb.maxY },
        { x: bb.maxX + padM, y: bb.minY - padM, ax: bb.minX, ay: bb.maxY },
        { x: bb.maxX + padM, y: bb.maxY + padM, ax: bb.minX, ay: bb.minY },
        { x: bb.minX - padM, y: bb.maxY + padM, ax: bb.maxX, ay: bb.minY }
      ];
      const hitCorner = corners.find((cn) => Math.hypot(pt.x - cn.x, pt.y - cn.y) < 5.5);
      if (hitCorner) {
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = {
          kind: 'scale_part',
          partId: selectedPart.id,
          anchor: { x: hitCorner.ax, y: hitCorner.ay },
          origW: Math.max(6, bb.w),
          origH: Math.max(6, bb.h),
          origFontSize: Number(selectedPart.fontSize) || 15,
          origImgW: Number(selectedPart.w) || 80,
          origImgH: Number(selectedPart.h) || 80,
          origPts: (selectedPart.kind === 'poly' || selectedPart.kind === 'stroke') ? selectedPart.points.map((p) => ({ ...p })) : null
        };
        return;
      }
    }

    if (cadTool === 'node' && selectedPart && selectedPartIds.length === 1 && (selectedPart.kind === 'poly' || selectedPart.kind === 'stroke') && !selectedPart.locked) {
      const vIdx = selectedPart.points.findIndex((vp) => Math.hypot(vp.x - pt.x, vp.y - pt.y) < 5.0);
      if (vIdx >= 0) {
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        dragRef.current = { kind: 'vertex', partId: selectedPart.id, vIdx };
        return;
      }
    }

    const hit = hitTestPart(pt, list);
    if (hit) {
      let nextSel = selectedPartIds;
      if (e.shiftKey) {
        nextSel = selectedPartIds.includes(hit.id) ? selectedPartIds.filter((id) => id !== hit.id) : [...selectedPartIds, hit.id];
      } else if (!selectedPartIds.includes(hit.id)) {
        nextSel = [hit.id];
      }
      setSelectedPartIds(nextSel);
      if (!hit.locked) {
        setUndoStack((u) => [doc, ...u.slice(0, 39)]);
        const origMap = {};
        list.forEach((x) => {
          if (nextSel.includes(x.id) && !x.locked) {
            origMap[x.id] = (x.kind === 'poly' || x.kind === 'stroke') ? { points: x.points.map((v) => ({ ...v })) } : { x: x.x, y: x.y };
          }
        });
        dragRef.current = { kind: 'move_multi', sx: pt.x, sy: pt.y, origMap };
      }
      return;
    }
    setSelectedPartIds([]);
  };

  const handleCadMove = (e) => {
    const pt = clientToMm(e);
    if (cadTool === 'bezier') {
      if (bezierDragIdx >= 0) {
        setBezierNodes((prev) =>
          prev.map((nd, idx) => {
            if (idx !== bezierDragIdx) return nd;
            const dx = pt.x - nd.x;
            const dy = pt.y - nd.y;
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
        return;
      }
      if (bezierNodes.length > 0) { setBezierCursor(pt); return; }
    }
    if (sbTrail) {
      setSbTrail((prev) => (prev ? [...prev, pt] : null));
      return;
    }
    if (dragShapeDraft) { setDragShapeDraft((p) => (p ? { ...p, b: pt, shift: e.shiftKey } : null)); return; }
    if (knifeDraft) { setKnifeDraft((p) => (p ? { ...p, b: pt } : null)); return; }
    if (freehandDraft) {
      const last = freehandDraft[freehandDraft.length - 1];
      const f = stabRef.current ? stabRef.current.filter(pt.x, pt.y, Date.now()) : pt;
      if (Math.hypot(f.x - last.x, f.y - last.y) >= 1.1) {
        setFreehandDraft((p) => (p ? [...p, f] : null));
      }
      return;
    }
    if (!dragRef.current) return;
    const d = dragRef.current;
    if (d.kind === 'vertex') {
      setDoc((prev) => ({
        ...prev,
        parts: prev.parts.map((p) => (p.id !== d.partId ? p : { ...p, points: p.points.map((vp, idx) => (idx === d.vIdx ? pt : vp)) }))
      }));
    } else if (d.kind === 'rotate_part') {
      const curAng = Math.atan2(pt.y - d.pivot.y, pt.x - d.pivot.x);
      let deg = ((curAng - d.startAng) * 180) / Math.PI;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      setDoc((prev) => ({
        ...prev,
        parts: prev.parts.map((p) => {
          if (p.id !== d.partId) return p;
          if (d.origPts) return { ...p, points: transformPoly(d.origPts, { rotDeg: deg, pivot: d.pivot }) };
          return { ...p, rotate: Math.round(d.origRot + deg) };
        })
      }));
    } else if (d.kind === 'scale_part') {
      const sx = Math.max(0.18, Math.abs(pt.x - d.anchor.x) / d.origW);
      const sy = Math.max(0.18, Math.abs(pt.y - d.anchor.y) / d.origH);
      const uni = (sx + sy) / 2;
      setDoc((prev) => ({
        ...prev,
        parts: prev.parts.map((p) => {
          if (p.id !== d.partId) return p;
          if (d.origPts) {
            const fx = e.shiftKey ? uni : sx;
            const fy = e.shiftKey ? uni : sy;
            return {
              ...p,
              points: d.origPts.map((v) => ({
                x: Number((d.anchor.x + (v.x - d.anchor.x) * fx).toFixed(2)),
                y: Number((d.anchor.y + (v.y - d.anchor.y) * fy).toFixed(2))
              }))
            };
          }
          if (p.kind === 'text') {
            return { ...p, fontSize: Number(Math.max(6, Math.min(60, d.origFontSize * uni)).toFixed(1)) };
          }
          if (p.kind === 'image') {
            return {
              ...p,
              w: Number(Math.max(12, d.origImgW * uni).toFixed(1)),
              h: Number(Math.max(12, d.origImgH * uni).toFixed(1))
            };
          }
          return p;
        })
      }));
    } else if (d.kind === 'move_multi') {
      let dx = pt.x - d.sx;
      let dy = pt.y - d.sy;
      // 실루엣 스마트 스냅핑 (보드 중앙 및 타 파츠 엣지/중앙 자동 정렬!)
      const movingParts = (doc.parts || []).filter((p) => Boolean(d.origMap[p.id])).map((p) => {
        const orig = d.origMap[p.id];
        if (p.kind === 'poly' || p.kind === 'stroke') {
          return { ...p, points: orig.points.map((v) => ({ x: v.x + dx, y: v.y + dy })) };
        }
        return { ...p, x: orig.x + dx, y: orig.y + dy };
      });
      if (movingParts.length > 0) {
        const bbs = movingParts.map(getTopperPartBounds);
        const unionBb = {
          minX: Math.min(...bbs.map((b) => b.minX)),
          maxX: Math.max(...bbs.map((b) => b.maxX)),
          minY: Math.min(...bbs.map((b) => b.minY)),
          maxY: Math.max(...bbs.map((b) => b.maxY))
        };
        const otherBbs = (doc.parts || []).filter((p) => !d.origMap[p.id] && !p.hidden).map(getTopperPartBounds);
        const sg = computeSmartSnapGuides(unionBb, otherBbs, doc.boardW, doc.boardH, 2.5);
        dx += sg.dx;
        dy += sg.dy;
        setSmartGuides(sg.guides);
        if (sg.guides.length === 0) {
          dx = Math.round(dx * 2) / 2;
          dy = Math.round(dy * 2) / 2;
        }
      }
      setDoc((prev) => ({
        ...prev,
        parts: prev.parts.map((p) => {
          const orig = d.origMap[p.id];
          if (!orig) return p;
          if (p.kind === 'poly' || p.kind === 'stroke') {
            return { ...p, points: orig.points.map((v) => ({ x: Number((v.x + dx).toFixed(2)), y: Number((v.y + dy).toFixed(2)) })) };
          }
          return { ...p, x: Number((orig.x + dx).toFixed(2)), y: Number((orig.y + dy).toFixed(2)) };
        })
      }));
    }
  };

  const handleCadUp = () => {
    dragRef.current = null;
    setSmartGuides([]);
    if (bezierDragIdx >= 0) {
      setBezierDragIdx(-1);
      return;
    }
    if (sbTrail && sbTrail.length >= 2) {
      const hitIds = findShapeBuilderHits(sbTrail, doc.parts || [], (p) => (p.kind === 'poly' ? p.points : null));
      setSbTrail(null);
      if (shapeBuilderMode === 'erase' && hitIds.length > 0) {
        const delSet = new Set(hitIds);
        commitDoc((prev) => ({ ...prev, parts: prev.parts.filter((x) => !delSet.has(x.id)) }));
        setSelectedPartIds([]);
        notify(`드래그 셰이프 삭제: ${hitIds.length}개 파츠 제거됨`);
      } else if (shapeBuilderMode === 'merge' && hitIds.length >= 2) {
        const res = runTopperBooleanOp(doc.parts || [], hitIds, 'union');
        if (res && res.length > 0) {
          const selSet = new Set(hitIds);
          const first = (doc.parts || []).find((p) => p.id === hitIds[0]);
          const created = res.map((pts, i) => ({
            id: uid('sb'),
            kind: 'poly',
            name: `드래그 합친 파츠 ${i + 1}`,
            layerIdx: first?.layerIdx || 2,
            paperId: first?.paperId || activePaperId,
            color: first?.color || activeColor,
            gradient: first?.gradient || null,
            fillEnabled: true,
            points: pts,
            locked: false,
            hidden: false
          }));
          commitDoc((prev) => ({ ...prev, parts: [...prev.parts.filter((x) => !selSet.has(x.id)), ...created] }));
          setSelectedPartIds(created.map((c) => c.id));
          notify(`드래그 셰이프 빌더: ${hitIds.length}개 파츠 하나로 합치기 완료!`);
        }
      }
      return;
    }
    if (dragShapeDraft) {
      const dr = dragShapeDraft;
      setDragShapeDraft(null);
      if (Math.hypot(dr.b.x - dr.a.x, dr.b.y - dr.a.y) >= 3) {
        const res = makeDragShapePolygon(dr.kind, dr.a, dr.b, dr.shift);
        const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
        if (res.isLine) {
          const np = {
            id: uid('ln'),
            kind: 'stroke',
            name: '직선·연결바',
            layerIdx: 2,
            paperId: pSpec.id,
            color: activeColor || pSpec.color,
            strokeWidth: brushWidthMm,
            points: res.points,
            locked: false,
            hidden: false
          };
          commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
          setSelectedPartIds([np.id]);
        } else {
          const np = {
            id: uid('sh'),
            kind: 'poly',
            name: `도형 (${dr.kind})`,
            layerIdx: 2,
            paperId: pSpec.id,
            color: activeColor || pSpec.color,
            fillEnabled: Boolean(dr.fill),
            strokeWidth: brushWidthMm,
            points: res.points,
            locked: false,
            hidden: false
          };
          commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
          setSelectedPartIds([np.id]);
        }
      }
      return;
    }
    if (knifeDraft) {
      const { a, b } = knifeDraft;
      setKnifeDraft(null);
      if (Math.hypot(b.x - a.x, b.y - a.y) >= 4) {
        let splits = 0;
        const nextParts = [];
        (doc.parts || []).forEach((p) => {
          if (p.kind === 'poly' && !p.locked && !p.hidden) {
            const res = splitPolygonWithLine(p.points, a, b);
            if (res) {
              splits += 1;
              nextParts.push({ ...p, id: uid('sp'), points: res[0] });
              nextParts.push({ ...p, id: uid('sp'), name: `${p.name} 분할`, points: res[1] });
              return;
            }
          }
          nextParts.push(p);
        });
        if (splits > 0) {
          commitDoc((prev) => ({ ...prev, parts: nextParts }));
          notify(`나이프 분할 완료 (${splits}개 도형 분리)`);
        }
      }
      return;
    }

    if (freehandDraft) {
      const raw = freehandDraft;
      setFreehandDraft(null);
      if (raw.length >= 2) {
        const simp = rdpSimplify(raw, 0.55 + (stabilizerPct / 100) * 1.1);
        if (simp.length >= 2) {
          const pSpec = papersMap[activePaperId] || SILHOUETTE_CUT_PRESETS[0];
          // 핵심 수정: 자유 드로잉은 절대 자동으로 칸을 채우지 않는 순수 열린 선(stroke)으로 저장!
          const np = {
            id: uid('st'),
            kind: 'stroke',
            name: '자유 드로잉 선',
            layerIdx: 2,
            paperId: pSpec.id,
            color: activeColor || pSpec.color,
            strokeWidth: brushWidthMm,
            points: simp,
            locked: false,
            hidden: false
          };
          commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), np] }));
        }
      }
    }
  };

  // 출력 핸들러
  const safeSlug = (doc.title || 'topper').replace(/\s+/g, '_');

  const handleExportActiveSheetSvg = () => {
    const sh = separatedSheets[activeSheetIdx];
    if (!sh) return notify('출력할 종이 시트가 없습니다.');
    const svg = buildTopperSingleSheetSvg(sh, { showRegMarks: matRegMarks, mirrorCut: matMirrorOverride });
    triggerFileDownload(svg, `${safeSlug}_Sheet${sh.sheetIndex}_${sh.paper.name.replace(/\s+/g, '_')}.svg`, 'image/svg+xml');
    notify(`[Sheet ${sh.sheetIndex} · ${sh.paper.name}] 실루엣 1:1 SVG 저장 완료`);
  };

  const handleExportTopper4LayerSvg = () => {
    const svg = buildTopper4LayerMasterSvg(doc, {
      midOffsetMm,
      baseOffsetMm,
      includeBackplate,
      glitterFlipMain: matMirrorOverride
    });
    triggerFileDownload(svg, `${safeSlug}_Topper_4Layer_50mm.svg`, 'image/svg+xml');
    notify('토퍼 4-레이어(메인·1차·통판·뒷면 마감판) 1:1 SVG 저장 완료');
  };

  const handleDownloadTopperJsx = () => {
    const jsx = buildTopperMasterBuilderJsx({
      midOffsetMm,
      baseOffsetMm,
      includeBackplate,
      glitterFlipMain: matMirrorOverride
    });
    triggerFileDownload(jsx, 'TP_Master_Builder.jsx', 'text/plain;charset=utf-8');
    notify('TP_Master_Builder.jsx 다운로드 완료 (Illustrator 스크립트 폴더에 복사)');
  };

  const handleExportActiveSheetDxf = () => {
    const sh = separatedSheets[activeSheetIdx];
    if (!sh) return notify('출력할 종이 시트가 없습니다.');
    const dxf = buildTopperSingleSheetDxf(sh, matMirrorOverride);
    triggerFileDownload(dxf, `${safeSlug}_Sheet${sh.sheetIndex}_${sh.paper.name.replace(/\s+/g, '_')}_R12.dxf`, 'application/dxf');
    notify(`[Sheet ${sh.sheetIndex} · ${sh.paper.name}] AutoCAD R12 DXF 저장 완료`);
  };

  const handleDownloadClientProofPng = () => {
    const c = document.createElement('canvas');
    renderTopperArtisticCanvas(c, { ...doc, baseEnabled: true, midHaloEnabled: midOffsetMm > 0, baseOffsetMm, midHaloOffsetMm: midOffsetMm }, papersMap, {
      W: 1080,
      H: 1080,
      isDark: studioBgPreset === 'dark_luxury',
      lightAngleDeg,
      selectedPartIds: [],
      showCakeGuide: studioBgPreset === 'cake_pastel',
      showStick: true,
      showCutOnly: false,
      studioBg: true,
      studioBgPreset
    });
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(28,25,23,0.72)';
    ctx.font = '800 22px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${doc.title} · ${brandTag}`, 540, 1044);
    c.toBlob((blob) => {
      if (blob) triggerFileDownload(blob, `${safeSlug}_ClientProof_1080.png`, 'image/png');
      notify('1080px 고객 시안 고화질 PNG 저장 완료');
    }, 'image/png');
  };

  const handlePrintAssemblySheet = () => {
    const c = document.createElement('canvas');
    renderTopperAssemblyBlueprintCanvas(c, doc, separatedSheets, papersMap, { isDark: false });
    const url = c.toDataURL('image/png');
    const w = window.open('', '_blank', 'width=960,height=780');
    if (!w) return notify('팝업 차단을 해제해 주세요.');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${doc.title} 조립 평면도</title>
      <style>@page{size:A4 landscape;margin:6mm;}body{margin:0;display:flex;justify-content:center;}img{width:100%;max-width:285mm;height:auto;}</style>
    </head><body><img src="${url}"/><script>window.onload=()=>setTimeout(()=>window.print(),250);</script></body></html>`);
    w.document.close();
  };

  const handleSaveJson = () => {
    triggerFileDownload(JSON.stringify({ version: 'topper_pro_v34', doc }, null, 2), `${safeSlug}.topper.json`, 'application/json');
    notify('토퍼 프로젝트(.topper.json) 백업 완료');
  };

  const handleLoadJson = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed?.doc && Array.isArray(parsed.doc.parts)) {
          commitDoc(parsed.doc);
          setSelectedPartIds([]);
          notify(`프로젝트 [${parsed.doc.title}] 불러오기 완료`);
        }
      } catch (_) {
        notify('올바른 .topper.json 파일이 아닙니다.');
      }
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  const ui = {
    bg: isDark ? 'bg-[#121110] text-[#F4EFEA]' : 'bg-[#F6F4F0] text-[#1C1917]',
    panel: isDark ? 'bg-[#1B1917]' : 'bg-white',
    sub: isDark ? 'bg-[#151311]' : 'bg-[#FAF8F5]',
    border: isDark ? 'border-white/10' : 'border-[#E5DDD4]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F4EFEA]' : 'bg-white hover:bg-[#F3EFE9] border-[#DFD7CC] text-[#1C1917]',
    btnAct: 'bg-[#C47B6A] text-white border-[#C47B6A]',
    muted: isDark ? 'text-stone-400' : 'text-stone-500'
  };

  void logoDataUrl;

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 w-full min-w-0">
      <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-sb">
        <span className="px-2 py-0.5 rounded-md bg-[#C47B6A] text-white font-mono text-[10px] font-black shrink-0">TOPPER STUDIO</span>
        <input
          type="text"
          value={doc.title}
          onChange={(e) => setDoc((p) => ({ ...p, title: e.target.value }))}
          className={`h-[28px] w-[96px] xl:w-[132px] px-2 rounded-lg border text-[11px] font-extrabold outline-none shrink-0 ${ui.sub} ${ui.border}`}
        />
        <button type="button" onClick={handleNewBlank} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`}>
          <FilePlus2 className="w-3.5 h-3.5 text-[#C47B6A]" /> 새 백지
        </button>
        <button type="button" onClick={handleUndo} disabled={!undoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="실행 취소 (Ctrl+Z)"><RotateCcw className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={handleRedo} disabled={!redoStack.length} className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-35 ${ui.btn}`} title="다시 실행 (Ctrl+Y)"><RotateCw className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={handleSaveToMyLibrary} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${ui.btn}`} title="내 도안 보관함에 저장">
          <Save className="w-3.5 h-3.5 text-[#C47B6A]" /> 보관함저장
        </button>
      </div>

      <div className={`flex items-center p-0.5 rounded-lg border overflow-x-auto no-sb shrink-0 ${ui.sub} ${ui.border}`}>
        {[
          { id: 'cad', label: '1. 드로잉' },
          { id: 'process', label: '2. 공정시뮬' },
          { id: 'sheets', label: `3. 종이분리(${separatedSheets.length})` },
          { id: 'blueprint', label: '4. 조립평면' },
          { id: 'inspect', label: '5. 최종완성' }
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
        }}
        className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none shrink-0 cursor-pointer ${ui.panel} ${ui.border}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
        <option value="custom">사용자 ({doc.boardW}×{doc.boardH})</option>
      </select>
      <span className={`font-bold shrink-0 ${ui.muted}`}>장르</span>
      {TOPPER_GENRES.slice(0, 6).map((g) => (
        <button key={g.id} type="button" onClick={() => commitDoc((p) => ({ ...p, genre: g.id }))} className={`h-[26px] px-2.5 rounded-lg border font-bold whitespace-nowrap shrink-0 cursor-pointer ${doc.genre === g.id ? ui.btnAct : ui.btn}`}>
          {g.short}
        </button>
      ))}
      <select
        value={cakeSpecId}
        onChange={(e) => {
          setCakeSpecId(e.target.value);
          const sp = TOPPER_CAKE_SPECS.find((x) => x.id === e.target.value);
          if (sp) notify(`규격: ${sp.label} — ${sp.note}`);
        }}
        className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-bold outline-none shrink-0 cursor-pointer ${ui.panel} ${ui.border}`}
        title="케이크 호수·용도별 무게중심(CoG) 및 스틱 기준"
      >
        {TOPPER_CAKE_SPECS.map((sp) => <option key={sp.id} value={sp.id}>{sp.label}</option>)}
      </select>
      <button
        type="button"
        onClick={() => setShowCogOverlay((v) => !v)}
        className={`h-[26px] px-2 rounded-lg border text-[10px] font-extrabold shrink-0 cursor-pointer ${showCogOverlay ? ui.btnAct : ui.btn}`}
        title="무게중심(CoG) 및 스틱 축 표시"
      >
        CoG
      </button>
      <button
        type="button"
        onClick={() => {
          const nextOn = !doc.baseEnabled;
          commitDoc((p) => ({
            ...p,
            baseEnabled: nextOn,
            midHaloEnabled: nextOn,
            baseOffsetMm,
            midHaloOffsetMm: midOffsetMm
          }));
          notify(nextOn ? '자동 다단 배경(+2.5 / +5.0mm) 입히기 ON' : '자동 배경 OFF (순수 파츠만 보기)');
        }}
        className={`h-[26px] px-2 rounded-lg border text-[10px] font-extrabold shrink-0 cursor-pointer whitespace-nowrap ${doc.baseEnabled ? ui.btnAct : ui.btn}`}
        title="글자나 그림을 그리면 뒤에 1차 배경과 통판 베이스를 자연스럽게 자동 입힘"
      >
        자동배경 {doc.baseEnabled ? 'ON' : 'OFF'}
      </button>
      <div className="ml-auto flex items-center gap-1 shrink-0">
        <input ref={jsonLoadRef} type="file" accept=".json,.topper.json,application/json" className="hidden" onChange={handleLoadJson} />
        <button type="button" onClick={() => jsonLoadRef.current?.click()} className={`h-[26px] px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><FolderOpen className="w-3.5 h-3.5" /> 파일열기</button>
        <button type="button" onClick={handleSaveJson} className={`h-[26px] px-2 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Download className="w-3.5 h-3.5" /> JSON백업</button>
      </div>
    </div>
  );

  // 좌측 패널: 내 도안 업로드·보관함 / 문구·컬러 / 지류(17) / 단체 (기본 샘플 도안 0%!)
  const leftPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <input ref={svgUploadRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleUploadSvgFile} />
      <input ref={imgUploadRef} type="file" accept="image/*" className="hidden" onChange={handleUploadImagePart} />
      <input ref={underlayUploadRef} type="file" accept="image/*" className="hidden" onChange={handleUploadUnderlay} />

      <div className={`shrink-0 p-1.5 border-b grid grid-cols-4 gap-1 ${ui.border}`}>
        {[
          { id: 'upload', label: '올리기' },
          { id: 'text', label: '문구·색' },
          { id: 'papers', label: '지류(17)' },
          { id: 'batch', label: '단체' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setLeftTab(t.id)} className={`h-7 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${leftTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {leftTab === 'upload' && (
          <>
            {/* 내 도안 직접 올리기 (SVG / PNG·JPG 누끼 / 트레이싱 밑그림) */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11.5px] font-black flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-[#C47B6A]" /> 내 토퍼 도안 직접 올리기
              </div>
              <button type="button" onClick={() => svgUploadRef.current?.click()} className={`w-full h-9 rounded-xl text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAct}`}>
                <FileCode2 className="w-4 h-4" /> 내 SVG 벡터 도안 올리기
              </button>
              <button type="button" onClick={() => imgUploadRef.current?.click()} className={`w-full h-9 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <ImagePlus className="w-4 h-4 text-[#C47B6A]" /> 내 PNG·JPG 이미지 파츠 올리기
              </button>
              <label className="flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer pt-0.5">
                <input type="checkbox" checked={removeBgOnUpload} onChange={(e) => setRemoveBgOnUpload(e.target.checked)} className="accent-[#C47B6A]" />
                <span>이미지 올릴 때 배경 자동 제거 (누끼)</span>
              </label>
            </div>

            {/* 밑그림 트레이싱 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11px] font-extrabold">트레이싱 밑그림 (따라 그리기용)</div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => underlayUploadRef.current?.click()} className={`flex-1 h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                  밑그림 깔기
                </button>
                {underlayImg && (
                  <button type="button" onClick={() => setUnderlayImg(null)} className="h-8 px-2.5 rounded-lg border border-rose-500/40 text-rose-500 text-[11px] font-bold cursor-pointer">
                    제거
                  </button>
                )}
              </div>
              {underlayImg && (
                <label className="block space-y-0.5 text-[10px]">
                  <div className="flex justify-between"><span className={ui.muted}>밑그림 투명도</span><b className="font-mono">{Math.round(underlayOpacity * 100)}%</b></div>
                  <input type="range" min={10} max={85} value={Math.round(underlayOpacity * 100)} onChange={(e) => setUnderlayOpacity(Number(e.target.value) / 100)} className="w-full accent-[#C47B6A]" />
                </label>
              )}
            </div>

            {/* 내 도안 보관함 (IndexedDB — 사용자가 직접 저장한 도안만 표시!) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold">내 도안 보관함 ({savedLibrary.length})</span>
                <button type="button" onClick={handleSaveToMyLibrary} className="text-[10.5px] font-extrabold text-[#C47B6A] cursor-pointer">+ 현재 도안 저장</button>
              </div>
              {savedLibrary.length === 0 ? (
                <div className={`p-4 rounded-xl border text-center text-[10.5px] leading-relaxed ${ui.sub} ${ui.border} ${ui.muted}`}>
                  저장된 내 도안이 없습니다.<br />직접 올리거나 그린 뒤 [+ 현재 도안 저장]을 누르면 여기에 보관됩니다.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {savedLibrary.map((entry) => (
                    <div key={entry.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${ui.sub} ${ui.border}`}>
                      <button type="button" onClick={() => handleLoadFromLibrary(entry)} className="flex-1 min-w-0 text-left cursor-pointer">
                        <div className="text-[11.5px] font-extrabold truncate">{entry.title}</div>
                        <div className={`text-[9.5px] font-mono ${ui.muted}`}>파츠 {entry.partCount || 0}개</div>
                      </button>
                      <button type="button" onClick={() => handleDeleteFromLibrary(entry.id)} className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer" title="삭제">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {leftTab === 'text' && (
          <>
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
              <div className="text-[11px] font-extrabold flex items-center gap-1"><Type className="w-3.5 h-3.5 text-[#C47B6A]" /> 토퍼 레터링 추가</div>
              <select value={textQuickFont} onChange={(e) => setTextQuickFont(e.target.value)} className={`w-full h-7 px-2 rounded-lg border text-[11px] font-bold outline-none ${ui.panel} ${ui.border}`}>
                {MERGED_TOPPER_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={textQuickInput}
                  onChange={(e) => setTextQuickInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddText(); }}
                  placeholder="원하는 문구 입력..."
                  className={`flex-1 min-w-0 h-8 px-2 rounded-lg border text-[11.5px] font-bold outline-none ${ui.panel} ${ui.border}`}
                />
                <button type="button" onClick={handleAddText} className={`h-8 px-3 rounded-lg text-[11px] font-black shrink-0 cursor-pointer ${ui.btnAct}`}>추가</button>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.sub} ${ui.border}`}>
              <div className="text-[10.5px] font-extrabold">선 · 채우기 색상 피커</div>
              <BlossomColorStudio color={activeColor} onChange={setActiveColor} isDark={isDark} compact />
            </div>
          </>
        )}

        {leftTab === 'papers' && (
          <div className="space-y-1.5">
            <div className={`text-[10.5px] font-bold ${ui.muted}`}>지류 클릭 시 현재 선택 파츠에 즉시 반영됩니다</div>
            {SILHOUETTE_CUT_PRESETS.map((p) => {
              const act = activePaperId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePaperId(p.id);
                    setActiveColor(p.color);
                    if (selectedPartIds.length > 0) {
                      const selSet = new Set(selectedPartIds);
                      commitDoc((prev) => ({
                        ...prev,
                        parts: prev.parts.map((x) => (selSet.has(x.id) ? { ...x, paperId: p.id, color: p.color } : x))
                      }));
                    }
                  }}
                  className={`w-full p-2 rounded-xl border text-left flex items-center gap-2 cursor-pointer ${act ? 'border-[#C47B6A] ring-1 ring-[#C47B6A] bg-[#C47B6A]/10' : ui.btn}`}
                >
                  <span className="w-6 h-6 rounded-lg border border-black/15 shrink-0" style={{ background: `linear-gradient(135deg, ${p.color2 || p.color}, ${p.color})` }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-extrabold truncate">{p.name}</div>
                    <div className={`text-[9.5px] font-mono ${ui.muted}`}>날{p.blade} · 강도{p.force} · {p.passes}패스{p.mirrorCut ? ' · 반전컷' : ''}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {leftTab === 'batch' && (
          <div className="space-y-2.5">
            <div className="text-[11.5px] font-extrabold flex items-center gap-1"><Users className="w-3.5 h-3.5 text-[#C47B6A]" /> 단체 30명 일괄 토퍼 생성</div>
            <textarea
              rows={8}
              value={batchNamesText}
              onChange={(e) => setBatchNamesText(e.target.value)}
              placeholder="한 줄에 이름 1개씩 입력..."
              className={`w-full p-2.5 rounded-xl border text-[12px] font-bold outline-none resize-none ${ui.sub} ${ui.border}`}
            />
            <button type="button" onClick={handleBatchGenerateNames} className={`w-full h-9 rounded-xl text-[11.5px] font-black cursor-pointer ${ui.btnAct}`}>
              단체 이름 일괄 배치
            </button>
          </div>
        )}
      </div>
    </div>
  );

  // 우측 패널
  const rightPanel = (
    <div className="h-full flex flex-col overflow-hidden">
      <div className={`shrink-0 p-1.5 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'edit', label: '구조·속성' },
          { id: 'layers', label: `파츠(${(doc.parts || []).length})` },
          { id: 'export', label: '분리·출력' }
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setRightTab(t.id)} className={`h-7 rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === t.id ? ui.btnAct : ui.muted}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        {rightTab === 'edit' && (
          <>
            {selectedPartIds.length > 0 && (
              <div className={`p-3 rounded-xl border space-y-2 ${ui.sub} ${ui.border}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold truncate">
                    {selectedPartIds.length > 1 ? `다중 선택 (${selectedPartIds.length}개)` : selectedPart?.name || '선택 파츠'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={handleDuplicateSelected} className={`p-1 rounded border cursor-pointer ${ui.btn}`} title="복제"><Copy className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={handleDeleteSelected} className="p-1 rounded border border-rose-500/40 text-rose-500 cursor-pointer" title="삭제"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {selectedPartIds.length >= 2 && (
                  <div className="grid grid-cols-3 gap-1">
                    <button type="button" onClick={() => handleBooleanOp('union')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center justify-center gap-0.5 cursor-pointer ${ui.btn}`}><Combine className="w-3 h-3" /> 합치기</button>
                    <button type="button" onClick={() => handleBooleanOp('subtract')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>빼기</button>
                    <button type="button" onClick={() => handleBooleanOp('intersect')} className={`h-7 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>교차</button>
                  </div>
                )}

                {selectedPart && selectedPartIds.length === 1 && (
                  <div className="space-y-2 text-[11px]">
                    {selectedPart.kind === 'text' && (
                      <>
                        <textarea
                          rows={2}
                          value={selectedPart.text || ''}
                          onChange={(e) => commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, text: e.target.value, name: e.target.value.replace(/\s+/g, ' ').slice(0, 12) } : x)) }), false)}
                          placeholder="Enter로 줄바꿈 가능..."
                          className={`w-full p-2 rounded-lg border font-bold outline-none resize-none ${ui.panel} ${ui.border}`}
                        />
                        <select
                          value={selectedPart.fontId || 'serif_lux'}
                          onChange={(e) => {
                            const nextFid = e.target.value;
                            commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, fontId: nextFid } : x)) }));
                            if (typeof document !== 'undefined' && document.fonts?.load) {
                              document.fonts.load(`400 24px "${nextFid}"`).then(() => setImgRedrawTick((t) => t + 1)).catch(() => {});
                            }
                          }}
                          className={`w-full h-7 px-2 rounded-lg border text-[10.5px] font-bold ${ui.panel} ${ui.border}`}
                        >
                          {MERGED_TOPPER_FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                        </select>
                        <label className="block space-y-0.5 text-[10px]">
                          <div className="flex justify-between"><span className={ui.muted}>글자 크기</span><b className="font-mono">{selectedPart.fontSize}mm</b></div>
                          <input type="range" min={8} max={34} step={0.5} value={selectedPart.fontSize || 15} onChange={(e) => setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, fontSize: Number(e.target.value) } : x)) }))} className="w-full accent-[#C47B6A]" />
                        </label>
                        <label className="block space-y-0.5 text-[10px]">
                          <div className="flex justify-between"><span className={ui.muted}>자간 (음수=글자 접합)</span><b className="font-mono">{Number(selectedPart.letterSpacing || 0).toFixed(1)}mm</b></div>
                          <input type="range" min={-3.5} max={5.0} step={0.1} value={selectedPart.letterSpacing ?? 0} onChange={(e) => setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, letterSpacing: Number(e.target.value) } : x)) }))} className="w-full accent-[#C47B6A]" />
                        </label>
                        <label className="block space-y-0.5 text-[10px]">
                          <div className="flex justify-between"><span className={ui.muted}>줄간격 (행간)</span><b className="font-mono">{Number(selectedPart.lineHeight || 1.05).toFixed(2)}</b></div>
                          <input type="range" min={0.72} max={1.5} step={0.04} value={selectedPart.lineHeight ?? 1.05} onChange={(e) => setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, lineHeight: Number(e.target.value) } : x)) }))} className="w-full accent-[#C47B6A]" />
                        </label>
                        <label className="block space-y-0.5 text-[10px]">
                          <div className="flex justify-between"><span className={ui.muted}>텍스트 커브 (아치)</span><b className="font-mono">{selectedPart.curveDeg || 0}°</b></div>
                          <input type="range" min={-65} max={65} value={selectedPart.curveDeg || 0} onChange={(e) => setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, curveDeg: Number(e.target.value) } : x)) }))} className="w-full accent-[#C47B6A]" />
                        </label>
                      </>
                    )}

                    {selectedPart.kind === 'image' && (
                      <label className="block space-y-0.5 text-[10px]">
                        <div className="flex justify-between"><span className={ui.muted}>이미지 크기(W)</span><b className="font-mono">{selectedPart.w}mm</b></div>
                        <input
                          type="range"
                          min={20}
                          max={200}
                          step={1}
                          value={selectedPart.w || 80}
                          onChange={(e) => {
                            const nw = Number(e.target.value);
                            const ratio = (selectedPart.h || 80) / Math.max(1, selectedPart.w || 80);
                            setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, w: nw, h: Number((nw * ratio).toFixed(1)) } : x)) }));
                          }}
                          className="w-full accent-[#C47B6A]"
                        />
                      </label>
                    )}

                    {selectedPart.kind === 'stroke' && (
                      <label className="block space-y-0.5 text-[10px]">
                        <div className="flex justify-between"><span className={ui.muted}>선 두께</span><b className="font-mono">{selectedPart.strokeWidth || 2}mm</b></div>
                        <input
                          type="range"
                          min={0.5}
                          max={8}
                          step={0.5}
                          value={selectedPart.strokeWidth || 2}
                          onChange={(e) => setDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, strokeWidth: Number(e.target.value) } : x)) }))}
                          className="w-full accent-[#C47B6A]"
                        />
                      </label>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={selectedPart.layerIdx || 2}
                        onChange={(e) => commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, layerIdx: Number(e.target.value) } : x)) }))}
                        className={`h-7 px-1.5 rounded-lg border text-[10.5px] font-bold ${ui.panel} ${ui.border}`}
                      >
                        <option value={1}>Z-1층 (베이스 위)</option>
                        <option value={2}>Z-2층 (중간 단차)</option>
                        <option value={3}>Z-3층 (최상단)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          commitDoc((p) => ({
                            ...p,
                            parts: p.parts.map((x) => {
                              if (x.id !== selectedPart.id) return x;
                              if (x.kind === 'poly' || x.kind === 'stroke') {
                                const bb = getTopperPartBounds(x);
                                return { ...x, points: transformPoly(x.points, { dx: p.boardW / 2 - (bb.minX + bb.maxX) / 2 }) };
                              }
                              return { ...x, x: p.boardW / 2 };
                            })
                          }));
                        }}
                        className={`h-7 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}
                      >
                        <AlignCenterHorizontal className="w-3 h-3" /> 중앙정렬
                      </button>
                    </div>

                    {selectedPart.kind === 'poly' && (
                      <div className="grid grid-cols-3 gap-1">
                        <button type="button" onClick={() => commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, fillEnabled: !(x.fillEnabled !== false) } : x)) }))} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${selectedPart.fillEnabled !== false ? ui.btnAct : ui.btn}`}>
                          {selectedPart.fillEnabled !== false ? '채움 ON' : '선만'}
                        </button>
                        <button type="button" onClick={() => commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (x.id === selectedPart.id ? { ...x, points: mirrorPoly(x.points, 'x', p.boardW, p.boardH) } : x)) }))} className={`h-7 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer ${ui.btn}`}><FlipHorizontal2 className="w-3 h-3" /> 반전</button>
                        <button
                          type="button"
                          onClick={() => {
                            const off = offsetTopperPolygon(selectedPart.points, 2.5);
                            if (!off) return;
                            const np = { ...selectedPart, id: uid('off'), name: `${selectedPart.name} +2.5mm`, layerIdx: Math.max(1, (selectedPart.layerIdx || 2) - 1), points: off };
                            commitDoc((p) => ({ ...p, parts: [...p.parts, np] }));
                            setSelectedPartIds([np.id]);
                          }}
                          className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}
                        >
                          +오프셋
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 통합 베이스 받침 (기본 OFF — 필요 시 ON!) */}
            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between text-[11.5px] font-extrabold">
                <span>통합 베이스 받침 (Weld)</span>
                <button
                  type="button"
                  onClick={() => commitDoc((p) => ({ ...p, baseEnabled: !p.baseEnabled }))}
                  className={`px-2 py-0.5 rounded text-[10px] font-black cursor-pointer ${doc.baseEnabled ? 'bg-[#C47B6A] text-white' : ui.btn}`}
                >
                  {doc.baseEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              {doc.baseEnabled && (
                <>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'paper_mermaid_350', c: '#F5F0E6', t: '크림 350g' },
                      { id: 'paper_snow_white', c: '#FFFFFF', t: '화이트 300g' },
                      { id: 'paper_stardream', c: '#EDE1D1', t: '펄지 285g' },
                      { id: 'paper_kraft', c: '#B89167', t: '크라프트 300g' },
                      { id: 'paper_mermaid_210', c: '#F4C2C2', t: '로즈 210g' },
                      { id: 'paper_black_350', c: '#1B1A19', t: '흑지 350g' }
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        title={b.t}
                        onClick={() => commitDoc((p) => ({ ...p, basePaperId: b.id, baseColor: b.c }))}
                        className={`w-6 h-6 rounded-full border cursor-pointer ${doc.basePaperId === b.id && doc.baseColor === b.c ? 'ring-2 ring-[#C47B6A] scale-110' : 'border-black/25'}`}
                        style={{ backgroundColor: b.c }}
                      />
                    ))}
                  </div>
                  <label className="block space-y-0.5 text-[10.5px]">
                    <div className="flex justify-between"><span className={ui.muted}>통합 오프셋</span><b className="font-mono">+{doc.baseOffsetMm}mm</b></div>
                    <input type="range" min={2} max={8} step={0.5} value={doc.baseOffsetMm} onChange={(e) => setDoc((p) => ({ ...p, baseOffsetMm: Number(e.target.value) }))} className="w-full accent-[#C47B6A]" />
                  </label>
                  <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                    <span>속구멍 자동 메꾸기 (찢어짐 방지)</span>
                    <input type="checkbox" checked={doc.fillInternalHoles !== false} onChange={(e) => commitDoc((p) => ({ ...p, fillInternalHoles: e.target.checked }))} className="accent-[#C47B6A]" />
                  </label>
                  <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                    <span>중간 1단 오프셋 할로 (+{doc.midHaloOffsetMm}mm)</span>
                    <input type="checkbox" checked={Boolean(doc.midHaloEnabled)} onChange={(e) => commitDoc((p) => ({ ...p, midHaloEnabled: e.target.checked }))} className="accent-[#C47B6A]" />
                  </label>
                </>
              )}
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <select value={doc.stickMode} onChange={(e) => setDoc((p) => ({ ...p, stickMode: e.target.value }))} className={`h-7 px-1.5 rounded-lg border font-bold ${ui.panel} ${ui.border}`}>
                  <option value="single">아크릴 막대 1개</option>
                  <option value="double">막대 2개 (대형)</option>
                  <option value="none">막대 없음</option>
                </select>
                <select value={doc.cakeCm || 15} onChange={(e) => setDoc((p) => ({ ...p, cakeCm: Number(e.target.value) }))} className={`h-7 px-1.5 rounded-lg border font-bold ${ui.panel} ${ui.border}`}>
                  <option value={10}>도시락 (10cm)</option>
                  <option value={15}>1호 (15cm)</option>
                  <option value={18}>2호 (18cm)</option>
                </select>
              </div>
              <label className="flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer">
                <input type="checkbox" checked={Boolean(doc.backCoverEnabled)} onChange={(e) => commitDoc((p) => ({ ...p, backCoverEnabled: e.target.checked }))} className="accent-[#C47B6A]" />
                <span>뒷면 막대 마감지(좌우반전) 자동 분리</span>
              </label>
            </div>
          </>
        )}

        {rightTab === 'layers' && (
          <div className="space-y-2.5">
            <div className={`p-2.5 rounded-xl border space-y-1.5 text-[10.5px] ${ui.sub} ${ui.border}`}>
              <div className="flex items-center justify-between font-extrabold">
                <span>구조 · 무게중심(CoG) 검수</span>
                <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-black ${topperQC.score >= 80 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-600'}`}>
                  {topperQC.score}점
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-center font-mono text-[9.5px]">
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>실측 크기</div>
                  <div className="font-black">{topperQC.artBounds.w}×{topperQC.artBounds.h}</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>권장 스틱</div>
                  <div className="font-black text-[#C47B6A]">{topperQC.recommendedSticks}개 (≥{topperQC.stickOverlapMm}mm)</div>
                </div>
                <div className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className={ui.muted}>CoG 편차</div>
                  <div className="font-black">{topperQC.cog.shiftX >= 0 ? `+${topperQC.cog.shiftX}` : topperQC.cog.shiftX}mm</div>
                </div>
              </div>
              <div className="space-y-1 pt-1">
                {topperQC.checklist.map((ck) => (
                  <div key={ck.id} className="flex items-center justify-between gap-1 text-[10px]">
                    <span className={`truncate font-semibold ${ck.pass ? '' : 'text-rose-500 font-black'}`}>
                      {ck.pass ? '✓' : '⚠'} {ck.label}
                    </span>
                    <span className={`font-mono text-[9.5px] shrink-0 ${ck.pass ? ui.muted : 'text-rose-500 font-bold'}`}>{ck.detail}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1 text-[10px] ${ui.sub} ${ui.border}`}>
              <div className="font-extrabold text-[10.5px] flex items-center justify-between">
                <span>5단 표준 토퍼 레이어</span>
                <span className="font-mono text-[9px] text-[#C47B6A]">+{midOffsetMm} / +{baseOffsetMm}mm</span>
              </div>
              {TOPPER_5_LAYERS.map((ly) => (
                <div key={ly.id} title={ly.desc} className="flex items-center justify-between gap-1.5 py-0.5">
                  <span className="font-mono font-black text-[#C47B6A] shrink-0">{ly.code}</span>
                  <span className="truncate font-semibold">{ly.label}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1">
            {(doc.parts || []).map((p, idx) => {
              const isSel = selectedPartIds.includes(p.id);
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedPartIds([p.id])}
                  className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 text-[11px] cursor-pointer ${isSel ? 'border-[#C47B6A] bg-[#C47B6A]/10' : `${ui.sub} ${ui.border}`}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[9.5px] font-black px-1 rounded bg-black/10 dark:bg-white/10">Z{p.layerIdx || 2}</span>
                    <span className="w-3.5 h-3.5 rounded border border-black/15 shrink-0" style={{ backgroundColor: p.color }} />
                    <span className={`truncate font-bold ${p.hidden ? 'line-through opacity-45' : ''}`}>{p.name || `파츠 ${idx + 1}`}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => commitDoc((prev) => ({ ...prev, parts: prev.parts.map((x) => (x.id === p.id ? { ...x, hidden: !x.hidden } : x)) }))} className="p-0.5 cursor-pointer">{p.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}</button>
                    <button type="button" onClick={() => commitDoc((prev) => ({ ...prev, parts: prev.parts.map((x) => (x.id === p.id ? { ...x, locked: !x.locked } : x)) }))} className="p-0.5 cursor-pointer">{p.locked ? <Lock className="w-3 h-3 text-amber-500" /> : <Unlock className="w-3 h-3" />}</button>
                  </div>
                </div>
              );
            })}
            {(doc.parts || []).length === 0 && (
              <div className={`p-6 rounded-xl border text-center text-[11px] ${ui.sub} ${ui.border} ${ui.muted}`}>
                아직 파츠가 없습니다.<br />좌측 [올리기]로 내 SVG/PNG 도안을 올리거나 브러시(B)로 자유롭게 그려보세요.
              </div>
            )}
            </div>
          </div>
        )}

        {rightTab === 'export' && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-[#C47B6A] text-white space-y-0.5">
              <div className="text-[10.5px] opacity-85">종이별 자동 분리 시트</div>
              <div className="text-[20px] font-mono font-black">총 {separatedSheets.length}종 지류</div>
              <div className="text-[10px] opacity-90">각 시트별 실루엣 300×300 매트 자동 배치</div>
            </div>
            <button type="button" onClick={() => setViewMode('sheets')} className={`w-full h-9 rounded-xl text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAct}`}>
              <Grid className="w-4 h-4" /> 종이별 컷팅 매트 보기
            </button>
            <button type="button" onClick={handlePrintAssemblySheet} className={`w-full h-9 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <Printer className="w-4 h-4 text-[#C47B6A]" /> 조립 평면도 · 단면 A4 인쇄
            </button>
            <button type="button" onClick={handleDownloadClientProofPng} className={`w-full h-9 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
              <Download className="w-4 h-4 text-[#C47B6A]" /> 1080px 고객시안 PNG
            </button>
            <button
              type="button"
              onClick={() => {
                sendStudioToBusinessOS({
                  craftKey: 'topper',
                  craftLabel: '페이퍼 토퍼',
                  title: doc.title,
                  widthMm: topperQC.artBounds.w || doc.boardW,
                  heightMm: topperQC.artBounds.h || doc.boardH,
                  materialCost: Math.max(2500, separatedSheets.length * 1400),
                  sellPrice: 18000,
                  bomSummary: `지류 ${separatedSheets.length}종 · 오프셋 +${midOffsetMm}/+${baseOffsetMm}mm · 권장 스틱 ${topperQC.recommendedSticks}개`
                });
                notify('경영OS(원가·견적·CRM·인스타/블로그)로 토퍼 스펙을 전송했습니다!');
              }}
              className="w-full h-9 rounded-xl bg-[#1C2120] dark:bg-[#0F766E] text-white text-[11.5px] font-black cursor-pointer"
            >
              경영OS · 인스타/블로그/견적 연동
            </button>

            <div className={`p-2.5 rounded-xl border space-y-2 text-[10.5px] ${ui.sub} ${ui.border}`}>
              <div className="font-extrabold flex items-center justify-between">
                <span>다단 오프셋 · 샌드위치 마감판</span>
                <span className="font-mono text-[9.5px] text-[#C47B6A]">Round Join</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <label className="space-y-0.5">
                  <span className="flex justify-between"><span className={ui.muted}>1차 배경</span><b className="font-mono">+{midOffsetMm}mm</b></span>
                  <input type="range" min={0} max={4} step={0.5} value={midOffsetMm} onChange={(e) => { const v = Number(e.target.value); setMidOffsetMm(v); setDoc((p) => ({ ...p, midHaloOffsetMm: v, midHaloEnabled: v > 0 })); }} className="w-full accent-[#C47B6A]" />
                </label>
                <label className="space-y-0.5">
                  <span className="flex justify-between"><span className={ui.muted}>통판 베이스</span><b className="font-mono">+{baseOffsetMm}mm</b></span>
                  <input type="range" min={0} max={7} step={0.5} value={baseOffsetMm} onChange={(e) => { const v = Number(e.target.value); setBaseOffsetMm(v); setDoc((p) => ({ ...p, baseOffsetMm: v, baseEnabled: v > 0 })); }} className="w-full accent-[#C47B6A]" />
                </label>
              </div>
              <label className="flex items-center justify-between text-[10px] font-bold cursor-pointer">
                <span>스틱 은폐용 뒷면 마감판 (좌우 반전)</span>
                <input type="checkbox" checked={includeBackplate} onChange={(e) => setIncludeBackplate(e.target.checked)} className="accent-[#C47B6A]" />
              </label>
              <button type="button" onClick={handleExportTopper4LayerSvg} className={`w-full h-8 rounded-lg border text-[10.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                <Layers className="w-3.5 h-3.5 text-[#C47B6A]" /> 4-레이어 마스터 SVG (50mm바)
              </button>
              <button type="button" onClick={handleDownloadTopperJsx} className={`w-full h-8 rounded-lg border text-[10.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                <FileCode2 className="w-3.5 h-3.5 text-[#C47B6A]" /> Illustrator TP_Master_Builder.jsx
              </button>
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1.5 text-[9.5px] ${ui.sub} ${ui.border}`}>
              <div className="font-extrabold text-[10.5px]">실루엣 카메오 4/5 지류별 권장 세팅</div>
              {CAMEO_PAPER_SETTINGS.map((ps) => (
                <div key={ps.id} title={ps.tip} className={`p-1.5 rounded-lg border ${ui.panel} ${ui.border}`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>{ps.name} ({ps.gsm})</span>
                    {ps.flip && <span className="px-1 rounded bg-rose-500/15 text-rose-500 font-black">반전필수</span>}
                  </div>
                  <div className={`font-mono mt-0.5 ${ui.muted}`}>
                    날 {ps.blade} · 압력 {ps.force} · 속도 {ps.speed} · 패스 {ps.pass}{ps.overcut ? ' · 오버컷ON' : ''}
                  </div>
                </div>
              ))}
            </div>

            <div className={`p-2.5 rounded-xl border space-y-1 text-[10px] ${ui.sub} ${ui.border}`}>
              <div className="font-extrabold text-[10.5px] mb-0.5">6단계 토퍼 정밀 제작 가이드</div>
              {TOPPER_WORKFLOW_6_STAGES.map((st) => (
                <div key={st.step} className="flex items-center justify-between gap-1.5 py-0.5">
                  <span className="truncate font-semibold">{st.step}. {st.title}</span>
                  <span className={`font-mono text-[9px] shrink-0 ${ui.muted}`}>{st.hint}</span>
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
      accentColor="#C47B6A"
      bgClass={ui.bg}
      panelClass={ui.panel}
      borderClass={ui.border}
      btnClass={ui.btn}
      btnActiveClass={ui.btnAct}
      headerContent={headerContent}
      subBarContent={subBarContent}
      leftTitle="내 도안·지류"
      rightTitle="구조·분리출력"
      leftPanel={leftPanel}
      rightPanel={rightPanel}
      mobileSheetActions={[
        { id: 'sheets', label: '종이분리', icon: Grid, active: viewMode === 'sheets', onClick: () => setViewMode('sheets') },
        { id: 'proof', label: '시안PNG', icon: Download, onClick: handleDownloadClientProofPng }
      ]}
    >
      {viewMode === 'cad' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2 sm:p-3 gap-2">
          <div className={`shrink-0 px-2.5 py-1.5 rounded-xl border flex items-center gap-1 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
            {[
              { id: 'select', label: '선택(V)', icon: MousePointer2 },
              { id: 'node', label: '정점(A)', icon: Move },
              { id: 'text', label: '문구(T)', icon: Type },
              { id: 'shape', label: '도형(S)', icon: Shapes },
              { id: 'freehand', label: '브러시(B)', icon: PenTool },
              { id: 'bezier', label: '베지어(P)', icon: Spline },
              { id: 'fill', label: '채우기(G)', icon: PaintBucket },
              { id: 'knife', label: '나이프(K)', icon: Scissors },
              { id: 'eraser', label: '지우개(E)', icon: Eraser }
            ].map((tl) => {
              const IC = tl.icon;
              return (
                <button key={tl.id} type="button" onClick={() => setCadTool(tl.id)} className={`h-[30px] px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${cadTool === tl.id ? ui.btnAct : ui.btn}`}>
                  <IC className="w-3.5 h-3.5 shrink-0" /> {tl.label}
                </button>
              );
            })}

            {cadTool === 'shape' && (
              <div className="inline-flex items-center gap-1 shrink-0">
                <select
                  value={dragShapeKind}
                  onChange={(e) => setDragShapeKind(e.target.value)}
                  className={`h-[28px] px-1.5 rounded-lg border text-[10.5px] font-extrabold outline-none cursor-pointer ${ui.btnAct}`}
                >
                  <option value="roundRect">라운드사각</option>
                  <option value="circle">원/타원</option>
                  <option value="heart">하트</option>
                  <option value="star">별</option>
                  <option value="arch">아치</option>
                  <option value="banner">리본띠</option>
                  <option value="rect">직사각</option>
                  <option value="line">연결브릿지(선)</option>
                </select>
                <button
                  type="button"
                  onClick={() => setDragShapeFill((v) => !v)}
                  className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${dragShapeFill ? ui.btnAct : ui.btn}`}
                >
                  {dragShapeFill ? '채움' : '선만'}
                </button>
              </div>
            )}
            {(cadTool === 'freehand' || cadTool === 'bezier' || cadTool === 'shape') && (
              <div className="inline-flex items-center gap-2 px-1.5 font-mono text-[10px] shrink-0">
                <label className="inline-flex items-center gap-1">
                  <span className={ui.muted}>굵기</span>
                  <input type="range" min={0.5} max={8} step={0.5} value={brushWidthMm} onChange={(e) => setBrushWidthMm(Number(e.target.value))} className="w-12 accent-[#C47B6A]" />
                  <b>{brushWidthMm}mm</b>
                </label>
                {cadTool === 'freehand' && (
                  <label className="inline-flex items-center gap-1">
                    <span className={ui.muted}>보정</span>
                    <input type="range" min={0} max={100} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-12 accent-[#C47B6A]" />
                    <b>{stabilizerPct}%</b>
                  </label>
                )}
              </div>
            )}

            <span className="w-px h-4 bg-black/10 dark:bg-white/10 shrink-0 mx-0.5" />
            <button type="button" onClick={() => commitDoc((p) => ({ ...p, baseEnabled: !p.baseEnabled }))} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold shrink-0 cursor-pointer ${doc.baseEnabled ? ui.btnAct : ui.btn}`}>
              자동받침 {doc.baseEnabled ? 'ON' : 'OFF'}
            </button>
            <button type="button" onClick={() => setShowCakeGuide((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showCakeGuide ? ui.btnAct : ui.btn}`}>케이크폭</button>
            <button type="button" onClick={() => setShowStick((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showStick ? ui.btnAct : ui.btn}`}>막대</button>
            <button type="button" onClick={() => setShowCutOnly((v) => !v)} className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-bold shrink-0 cursor-pointer ${showCutOnly ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}>X-Ray</button>
          </div>

          <BlossomVectorQuickDock
            accentColor="#C47B6A"
            isDark={isDark}
            selectedCount={selectedPartIds.length}
            shapeBuilderMode={shapeBuilderMode}
            onToggleShapeBuilder={(m) => {
              setShapeBuilderMode(m);
              if (m) notify(m === 'merge' ? '드래그 합치기 ON — 겹친 도형 위를 쓱 그으세요!' : '드래그 삭제 ON — 지울 도형 위를 쓱 그으세요!');
            }}
            onApplyGradient={(grad) => {
              if (!selectedPartIds.length) return notify('그라데이션을 적용할 파츠를 먼저 선택하세요.');
              const selSet = new Set(selectedPartIds);
              commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selSet.has(x.id) ? { ...x, gradient: grad, color: grad.c1, fillEnabled: true } : x)) }));
              notify('실시간 그라데이션 적용 완료!');
            }}
            onInsertVectorPolys={(polys, label) => {
              const cx = (doc.boardW || 210) / 2;
              const cy = (doc.boardH || 297) / 2;
              const created = polys.map((pts, i) => ({
                id: uid('vec'),
                kind: 'poly',
                name: polys.length > 1 ? `${label} ${i + 1}` : label,
                layerIdx: 2,
                paperId: activePaperId,
                color: activeColor,
                points: pts.map((p) => ({ x: Number((p.x - 105 + cx).toFixed(2)), y: Number((p.y - 130 + cy).toFixed(2)) })),
                locked: false,
                hidden: false
              }));
              commitDoc((prev) => ({ ...prev, parts: [...(prev.parts || []), ...created] }));
              setSelectedPartIds(created.map((c) => c.id));
              setCadTool('select');
              notify(`[${label}] 편집 가능한 벡터 파츠 ${created.length}개 삽입 완료`);
            }}
            onBooleanOp={(op) => {
              if (selectedPartIds.length < 2) return notify('Shift+클릭으로 2개 이상 파츠를 선택해 주세요.');
              const res = runTopperBooleanOp(doc.parts, selectedPartIds, op);
              if (!res || !res.length) return notify('겹치는 벡터 파츠가 없습니다.');
              const selSet = new Set(selectedPartIds);
              const created = res.map((pts, i) => ({
                id: uid('bool'),
                kind: 'poly',
                name: `셰이프빌더 ${i + 1}`,
                layerIdx: 2,
                paperId: activePaperId,
                color: activeColor,
                points: pts,
                locked: false,
                hidden: false
              }));
              commitDoc((p) => ({ ...p, parts: [...p.parts.filter((x) => !selSet.has(x.id)), ...created] }));
              setSelectedPartIds(created.map((x) => x.id));
              notify(`셰이프 빌더 [${op}] 완료!`);
            }}
            onQuickAction={(act) => {
              if (act === 'duplicate') handleDuplicateSelected();
              else if (act === 'delete') handleDeleteSelected();
              else if (act === 'flipH') {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) && x.points ? { ...x, points: mirrorPoly(x.points, 'x', p.boardW, p.boardH) } : x)) }));
              } else if (act === 'flipV') {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) && x.points ? { ...x, points: mirrorPoly(x.points, 'y', p.boardW, p.boardH) } : x)) }));
              } else if (act === 'smooth') {
                setCadTool('node');
                notify('정점(A) 도구로 전환되었습니다 — 곡선을 자유롭게 다듬으세요.');
              } else if (act === 'round' && selectedPartIds.length) {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) && x.points ? { ...x, points: roundPolygonCorners(x.points, 4.5, 4) } : x)) }));
                notify('토퍼 파츠 모서리 둥글게 적용 완료!');
              } else if (act === 'simplify' && selectedPartIds.length) {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) && x.points ? { ...x, points: simplifyPolygonRdp(x.points, 1.4) } : x)) }));
                notify('토퍼 파츠 앵커 점 단순화 완료!');
              } else if (act === 'rotate45' && selectedPartIds.length) {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) && x.points ? { ...x, points: rotatePolygonLocal(x.points, 45) } : x)) }));
              }
            }}
            onPickPaletteColor={(hex) => {
              setActiveColor(hex);
              if (selectedPartIds.length > 0) {
                commitDoc((p) => ({ ...p, parts: p.parts.map((x) => (selectedPartIds.includes(x.id) ? { ...x, color: hex } : x)) }));
              }
            }}
          />

          <div className="flex-1 min-h-0 flex items-center justify-center relative">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
              <canvas
                ref={cadCanvasRef}
                onPointerDown={handleCadDown}
                onPointerMove={handleCadMove}
                onPointerUp={handleCadUp}
                onPointerCancel={handleCadUp}
                onDoubleClick={() => { if (cadTool === 'bezier' && bezierNodes.length >= 2) commitBezierPath(false); }}
                className={`w-full max-w-[1240px] max-h-full aspect-[800/600] rounded-xl border shadow-sm touch-none ${cadTool === 'select' || cadTool === 'node' ? 'cursor-default' : 'cursor-crosshair'}`}
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFD7CC' }}
              />
            </ZoomableCanvasViewport>

            {(doc.parts || []).length === 0 && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-stone-900/85 text-white text-[11px] font-bold shadow-lg pointer-events-none whitespace-nowrap">
                빈 화면 시작: ① 문구(T)·도형(S)·브러시(B)·베지어(P) 또는 좌측 [올리기] → ② 자동받침 ON(속구멍 메꾸기) → ③ 종이별 분리 매트
              </div>
            )}
            {cadTool === 'bezier' && bezierNodes.length > 0 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-900/95 text-white text-[11px] font-bold flex items-center gap-2 shadow-xl">
                <span className="font-mono text-amber-300">점 {bezierNodes.length}개</span>
                <button type="button" onClick={() => commitBezierPath(false)} className="px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer">열린 선</button>
                {bezierNodes.length >= 3 && (
                  <button type="button" onClick={() => commitBezierPath(true)} className="px-2.5 py-0.5 rounded-full bg-[#C47B6A] text-white cursor-pointer">닫힌 도형</button>
                )}
                <button type="button" onClick={() => { setBezierNodes([]); setBezierCursor(null); }} className="text-slate-400 hover:text-white cursor-pointer">취소</button>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'sheets' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto no-sb">
                {separatedSheets.map((sh, idx) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => setActiveSheetIdx(idx)}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${activeSheetIdx === idx ? ui.btnAct : ui.btn}`}
                  >
                    <span className="w-3.5 h-3.5 rounded border border-black/20" style={{ backgroundColor: sh.paper.color }} />
                    <span>Sheet {sh.sheetIndex} · {sh.paper.name.split(' ')[0]} ({sh.items.length})</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={handleExportActiveSheetSvg} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}><FileCode2 className="w-3.5 h-3.5" /> 이 종이 SVG</button>
                <button type="button" onClick={handleExportActiveSheetDxf} className={`h-8 px-3 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><FileCode2 className="w-3.5 h-3.5" /> R12 DXF</button>
              </div>
            </div>

            {separatedSheets[activeSheetIdx] && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-black/5 dark:border-white/10 text-[11px]">
                <div className="font-mono font-bold text-[#C47B6A]">
                  실루엣 추천값: 날 {separatedSheets[activeSheetIdx].paper.blade} · 강도 {separatedSheets[activeSheetIdx].paper.force} · 속도 {separatedSheets[activeSheetIdx].paper.speed} · {separatedSheets[activeSheetIdx].paper.passes}패스
                </div>
                <div className="flex items-center gap-3 font-bold">
                  <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={matMirrorOverride} onChange={(e) => setMatMirrorOverride(e.target.checked)} className="accent-[#C47B6A]" /><span>뒷면 반전컷</span></label>
                  <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={matWeeding} onChange={(e) => setMatWeeding(e.target.checked)} className="accent-[#C47B6A]" /><span>위딩선</span></label>
                  <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={matRegMarks} onChange={(e) => setMatRegMarks(e.target.checked)} className="accent-[#C47B6A]" /><span>등록마크</span></label>
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            {separatedSheets.length > 0 ? (
              <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
                <canvas ref={matCanvasRef} className="w-full max-w-[960px] max-h-full aspect-square rounded-xl border shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFD7CC' }} />
              </ZoomableCanvasViewport>
            ) : (
              <div className={`p-8 rounded-2xl border text-center text-[12px] font-bold ${ui.panel} ${ui.border} ${ui.muted}`}>
                먼저 [1. 드로잉·도안]에서 내 도안을 올리거나 자유롭게 그려주세요.
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'blueprint' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="text-[12px] font-extrabold inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#C47B6A]" /> 종이별 분해 조립 평면도 ({separatedSheets.length}종) &amp; Z-축 단면도
            </div>
            <button type="button" onClick={handlePrintAssemblySheet} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
              <Printer className="w-3.5 h-3.5" /> A4 조립 평면도 인쇄 · PDF
            </button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
              <canvas ref={blueprintCanvasRef} className="w-full max-w-[1220px] max-h-full aspect-[920/680] rounded-xl border shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFD7CC' }} />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}

      {viewMode === 'process' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto no-sb">
                {[
                  { p: 1, label: 'Phase 1 · 통판베이스' },
                  { p: 2, label: 'Phase 2 · 스틱·마감판' },
                  { p: 3, label: 'Phase 3 · 1차배경' },
                  { p: 4, label: 'Phase 4 · 메인글자/그림' },
                  { p: 5, label: 'Phase 5 · 최종완성장' }
                ].map((st) => (
                  <button
                    key={st.p}
                    type="button"
                    onClick={() => { setPhaseAutoPlay(false); setAssemblyPhase(st.p); }}
                    className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${assemblyPhase === st.p ? ui.btnAct : ui.btn}`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPhaseAutoPlay((v) => !v)}
                className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 ${phaseAutoPlay ? 'bg-rose-500 text-white' : ui.btnAct}`}
              >
                <Play className="w-3.5 h-3.5" /> {phaseAutoPlay ? '자동재생 중지' : '1→5단계 자동재생'}
              </button>
            </div>
            {assemblyPhase === 5 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-sb pt-1 border-t border-black/5 dark:border-white/10 text-[10.5px]">
                <span className={`font-bold shrink-0 ${ui.muted}`}>최종장 완성 배경:</span>
                {TOPPER_STUDIO_BG_PRESETS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setStudioBgPreset(bg.id)}
                    className={`h-7 px-2.5 rounded-lg border font-bold whitespace-nowrap shrink-0 cursor-pointer ${studioBgPreset === bg.id ? ui.btnAct : ui.btn}`}
                  >
                    {bg.label}
                  </button>
                ))}
                <button type="button" onClick={handleDownloadClientProofPng} className={`ml-auto h-7 px-3 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer ${ui.btnAct}`}>
                  최종장 PNG 저장
                </button>
              </div>
            )}
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
              <canvas ref={processCanvasRef} className="w-full max-w-[1160px] max-h-full aspect-[840/620] rounded-2xl border shadow-xl" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFD7CC' }} />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}

      {viewMode === 'inspect' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-2.5 sm:p-4 gap-2.5">
          <div className={`shrink-0 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${ui.panel} ${ui.border}`}>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[12px] font-extrabold inline-flex items-center gap-1"><Sparkles className="w-4 h-4 text-[#C47B6A]" /> 최종 완성장 · 배경 합성</span>
              <div className="flex items-center gap-1 overflow-x-auto no-sb">
                {TOPPER_STUDIO_BG_PRESETS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setStudioBgPreset(bg.id)}
                    className={`h-7 px-2 rounded-lg border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${studioBgPreset === bg.id ? ui.btnAct : ui.btn}`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-mono">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>광원 각도 {lightAngleDeg}°</span>
                <input type="range" min={0} max={180} value={lightAngleDeg} onChange={(e) => setLightAngleDeg(Number(e.target.value))} className="w-28 accent-[#C47B6A]" />
              </label>
              <input type="text" value={brandTag} onChange={(e) => setBrandTag(e.target.value)} className={`h-7 w-32 px-2 rounded-lg border font-mono text-[11px] ${ui.sub} ${ui.border}`} />
            </div>
            <button type="button" onClick={handleDownloadClientProofPng} className={`h-8 px-3 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.btnAct}`}>
              <CheckCircle2 className="w-3.5 h-3.5" /> 1080px 고객시안 PNG 저장
            </button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ZoomableCanvasViewport isDark={isDark} accentColor="#C47B6A">
              <canvas ref={inspectCanvasRef} className="w-full max-w-[1160px] max-h-full aspect-[840/660] rounded-2xl border shadow-xl" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#DFD7CC' }} />
            </ZoomableCanvasViewport>
          </div>
        </div>
      )}
    </AdaptiveStudioFrame>
  );
}
