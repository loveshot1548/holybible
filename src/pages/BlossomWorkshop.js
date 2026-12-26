// src/pages/BlossomWorkshop.js
// 블라썸토퍼 아틀리에 Pro v34 Full-Audit Production Edition (오영화 · 정신동 · 모하나)
// - 첫 화면 스마트 런치패드 (LG Smart Assistant 감성 + 스포티 바이올렛/인디고 UX)
// - 99% 고정밀 서브픽셀 Marching Squares 스케치·PDF 자동 벡터 인식 (선화 + 채색 파트 자동분할)
// - 원데이 클래스 PT 슬라이드 + 영상 시네마 플레이 + 실습 카운트다운 타이머 + 화면 위 형광펜 판서
// - 인스타그램 스토리 · 릴스 · 피드 (9:16 / 4:5 / 1:1 / 16:9) 원터치 컷팅 & 자동 타임랩스 릴스 제작
// - 7대 공방 품목 완전 독립 백지 스튜디오 · 자유 2D 컬러 · 프로 스케치 · 올가미 · 미러 대칭 · 원터치 A4 PDF/SVG/DXF/포토샵
import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Box,
  Brush,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  FileDown,
  FileText,
  Film,
  FlipHorizontal2,
  FolderOpen,
  FolderPlus,
  Grid,
  Hand,
  Hash,
  HelpCircle,
  Highlighter,
  Home,
  ImagePlus,
  Lasso,
  Layers,
  LayoutTemplate,
  Lock,
  Maximize2,
  Menu,
  Minus,
  Monitor,
  Moon,
  MousePointer2,
  PaintBucket,
  Palette,
  PanelLeft,
  PanelRight,
  Pause,
  PenTool,
  Pipette,
  Play,
  Plus,
  Presentation,
  Printer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  ArrowDown,
  ArrowUp,
  ScanLine,
  Scissors,
  Shapes,
  SlidersHorizontal,
  Sparkles,
  Spline,
  Sun,
  Trash2,
  Tv,
  Type,
  Unlock,
  Upload,
  Video,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import {
  ALL_MATERIALS,
  BLOSSOM_ALLOWED_USERS,
  BLOSSOM_FONT_LIST,
  BOARD_SIZE_PRESETS,
  CRAFT_CATEGORIES,
  CRAFT_SHAPES,
  MATERIAL_PALETTES,
  MIRROR_MODES,
  SKETCH_BRUSHES,
  STEP_ANIMATIONS,
  WORKFLOW_MATERIALS,
  BlossomBlueprintCanvas,
  BlossomDefaultLogo,
  buildIllustratorSvgString,
  createBlossomStarterProjects,
  combineElementsToCompoundPath,
  convertElementToBezierPath,
  createSilhouetteOffsetElement,
  getCraftCategoryMeta,
  mkBlossomId,
  parseIllustratorSvgToElements,
  parseYoutubeEmbedUrl,
  buildAlignPatchesForElements,
  createStepAndRepeatElements,
  createTopperStickBridgeElement,
  optimizePathNodes,
  resizeProjectArtwork,
  separateSampleImageIntoLayers
} from '../components/BlossomCraftEngine';
import {
  LINE_ROLE_META,
  computeElementMetrics,
  computeProjectMaterialSummary,
  openA4BlueprintPrintSheet
} from '../components/BlossomPrintStudio';
import {
  analyzeSketchToVectors,
  buildSilhouetteDxfString,
  downloadDirectA4VectorPdf,
  exportPhotoshopTransparentLayerPngs,
  renderPdfFileToDataUrl
} from '../components/BlossomAutoTrace';
import BlossomColorStudio from '../components/BlossomColorStudio';
import BlossomLaunchpad from '../components/BlossomLaunchpad';
import BlossomSocialStudio from '../components/BlossomSocialStudio';
import BlossomBusinessOS, { getBusinessOsSnapshot } from '../components/BlossomBusinessOS';
import BlossomPhotoCutout from '../components/BlossomPhotoCutout';
import BlossomNaverBlogStudio from '../components/BlossomNaverBlogStudio';
import { StudioErrorBoundary, dispatchFullCanvasEvent } from '../components/BlossomStudioShell';
import { CommercialPlanBadge, CommercialProvider, PlanLockPill, useCommercial } from '../components/BlossomCommercialCore';
import BlossomSimpleStudio from '../components/BlossomSimpleStudio';
import BlossomTopperStudioPro from '../components/BlossomTopperStudioPro';
import BlossomGlassArtStudioPro from '../components/BlossomGlassArtStudioPro';
import BlossomGlassLeadOrderKit from '../components/BlossomGlassLeadOrderKit';
import BlossomTopperAssemblyStudio from '../components/BlossomTopperAssemblyStudio';
import BlossomJesmoniteStudioPro from '../components/BlossomJesmoniteStudioPro';
import BlossomFoamingCeramicStudioPro from '../components/BlossomFoamingCeramicStudioPro';
import BlossomShrinklesStudioPro from '../components/BlossomShrinklesStudioPro';
import { GLASS_LEADLINE_SPECS, computeCraftEngineeringReport } from '../components/BlossomCraftSpecs';
import {
  getCraftStudioProfile,
  buildStarterStepsForPreset,
  createInnerWallOffsetElement,
  createTerrazzoChipsElements,
  createPunchHoleElement,
  createGlassLeadBorderElement,
  createAccentDecorElement
} from '../components/BlossomCraftProfiles';
import {
  WORKSPACE_SUBFOLDERS,
  clearSavedDirectoryHandle,
  deleteMediaBlobIdb,
  downloadBlueprintJson,
  downloadWindowsCDriveSetupBat,
  isLocalFolderApiSupported,
  loadMediaBlobIdb,
  loadSavedDirectoryHandle,
  pickAndInitLocalWorkspace,
  readBlueprintFromFileHandle,
  saveAssetToLocalFolder,
  saveBlueprintToLocalFolder,
  saveMediaBlobIdb,
  saveVideoToLocalFolder,
  scanLocalWorkspaceFiles,
  verifyDirPermission
} from '../components/BlossomLocalVault';

const HaesungWorshipLive = lazy(() => import('./HaesungWorshipLive'));

const PROJECTS_KEY = 'blossom_atelier_projects_v5';
const ACCESSORIES_KEY = 'blossom_atelier_accessories_v5';
const CUSTOM_TEX_KEY = 'blossom_atelier_custom_textures_v5';
const LOGO_KEY = 'blossom_workshop_logo_v1';
const THEME_PREF_KEY = 'blossom_atelier_theme_pref_v3';
const EASY_MODE_KEY = 'blossom_atelier_easy_mode_v5';

const TOOL_GUIDES = {
  select: '선택·이동: 도형을 클릭해 옮기거나 빈 곳을 드래그해 여러 개를 묶어 선택하세요. 위쪽 동그라미로 회전합니다.',
  lasso: '올가미 선택: 원하는 그림 둘레를 감싸 그려 여러 파트를 한 번에 선택하세요.',
  sketch: '프로 스케치: 연필·만년필·마카·수채화와 [좌우 대칭]·손떨림 보정으로 부드럽게 그리세요.',
  pen: '베지어 펜: 클릭하면 직선, 드래그하면 곡선이 그려집니다. 첫 점을 누르면 닫힌 도형이 됩니다.',
  node_edit: '점·곡선 편집: 그린 선의 점과 핸들을 직접 움직여 곡선을 매끄럽게 다듬으세요.',
  bucket: '페인트 통: 색상을 고른 뒤 자동 인식된 파트나 도형 안쪽을 클릭하면 톡 하고 색과 재질이 입혀집니다.',
  eraser: '지우개: 지우고 싶은 선이나 도형을 클릭하거나 문지르면 바로 지워집니다.',
  line: '직선 그리기: 드래그로 선을 그리세요. Shift를 누르면 수평·수직·15°로 반듯하게 그려집니다.',
  curve: '아치 곡선: 선을 그린 뒤 선택(V) 도구로 가운데 점을 움직여 곡선을 조절하세요.',
  shape: '공방 도형: 왼쪽에서 도형을 고르고 캔버스에 드래그해 놓으세요.',
  text: '레터링 글자: 원하는 위치를 클릭하면 글자가 놓입니다.',
  eyedropper: '스포이드: 캔버스 도형을 클릭하면 그 색상과 재질을 그대로 뽑아옵니다.',
  hand: '화면 이동: 캔버스를 드래그해 이동하고 휠로 확대·축소하세요.'
};

function loadJson(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
}
function saveJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (_) { return false; }
}
function fileToPngDataUrl(file, maxSide = 1280, asJpeg = false) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일 읽기 오류'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio)), h = Math.max(1, Math.round(img.height * ratio));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d'); ctx.clearRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        resolve(asJpeg ? c.toDataURL('image/jpeg', 0.85) : c.toDataURL('image/png'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function playGentleChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.48);
    });
  } catch (_) {}
}

function BlossomWorkshopInner({
  authUser = null,
  isDarkMode = false,
  setIsSidebarOpen,
  onBack
}) {
  const commercial = useCommercial();
  const currentUserName =
    typeof authUser === 'string'
      ? authUser.trim()
      : String(authUser?.name || authUser?.user_name || '').trim();
  const isAuthorized = BLOSSOM_ALLOWED_USERS.includes(currentUserName);

  // 1. OS/아이폰 다크모드 자동 추적 + 쉬운 모드
  const [themePref, setThemePref] = useState(() => {
    try { return localStorage.getItem(THEME_PREF_KEY) || 'system'; } catch (_) { return 'system'; }
  });
  const [osDark, setOsDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : Boolean(isDarkMode)
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e) => setOsDark(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  const isDark = themePref === 'dark' ? true : themePref === 'light' ? false : osDark || Boolean(isDarkMode);
  const cycleThemePref = () => {
    const order = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(themePref) + 1) % order.length];
    setThemePref(next);
    try { localStorage.setItem(THEME_PREF_KEY, next); } catch (_) {}
  };

  const [easyMode, setEasyMode] = useState(() => {
    try { const v = localStorage.getItem(EASY_MODE_KEY); return v === null ? true : v === '1'; } catch (_) { return true; }
  });
  const toggleEasyMode = () => {
    setEasyMode((prev) => {
      const next = !prev;
      try { localStorage.setItem(EASY_MODE_KEY, next ? '1' : '0'); } catch (_) {}
      return next;
    });
  };

  // 2. 컨테이너 실측 기반 능동형 레이아웃
  const rootRef = useRef(null);
  const [containerW, setContainerW] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  const [containerH, setContainerH] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect?.width > 0) setContainerW(Math.round(rect.width));
      if (rect?.height > 0) setContainerH(Math.round(rect.height));
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const layoutClass =
    containerW >= 1260 && containerH >= 560
      ? 'wide'
      : containerW >= 960 && containerH >= 540
      ? 'medium'
      : containerW >= 768 && containerH >= 520
      ? 'tablet'
      : 'mobile';
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(true);
  const [leftPanelW, setLeftPanelW] = useState(252);
  const [rightPanelW, setRightPanelW] = useState(286);
  const [autoVectorPath, setAutoVectorPath] = useState(true);
  const [quickShapeEnabled, setQuickShapeEnabled] = useState(true);
  const [penOnlyDraw, setPenOnlyDraw] = useState(false);
  const [mobileSheet, setMobileSheet] = useState(''); // '' | 'draw' | 'color' | 'shapes' | 'more'
  const panelResizeRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      const rz = panelResizeRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.startX;
      if (rz.side === 'left') {
        const nextW = Math.max(54, Math.min(360, rz.startW + dx));
        setLeftPanelW(nextW);
      } else {
        const nextW = Math.max(54, Math.min(380, rz.startW - dx));
        setRightPanelW(nextW);
      }
    };
    const onUp = () => {
      const rz = panelResizeRef.current;
      if (!rz) return;
      panelResizeRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') {
        setLeftPanelW((w) => (w <= 112 ? 54 : Math.max(210, w)));
      } else {
        setRightPanelW((w) => (w <= 112 ? 54 : Math.max(230, w)));
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);
  const [mobileTab, setMobileTab] = useState('canvas');
  const [leftSubTab, setLeftSubTab] = useState('color');
  const [rightSubTab, setRightSubTab] = useState('props');

  useEffect(() => {
    if (layoutClass === 'wide') { setLeftDrawerOpen(true); setRightDrawerOpen(true); }
    else if (layoutClass === 'medium') { setLeftDrawerOpen(true); setRightDrawerOpen(false); }
    else if (layoutClass === 'tablet') { setLeftDrawerOpen(false); setRightDrawerOpen(false); }
  }, [layoutClass]);

  // 3. 5대 워크스페이스: 첫 화면은 스포티 런치패드('home')!
  const [workspaceMode, setWorkspaceMode] = useState(() => (commercial.isPro ? 'home' : 'simple'));

  // 플랜 변경 시 첫 화면 자동 정렬 (Basic 프리 -> 심플 드로잉만 / Pro·Master -> 홈 런치패드)
  const prevPlanRef = useRef(commercial.planId);
  useEffect(() => {
    if (prevPlanRef.current !== commercial.planId) {
      prevPlanRef.current = commercial.planId;
      if (!commercial.isPro) {
        setWorkspaceMode('simple');
        setProMoreMenuOpen(false);
      } else if (workspaceMode === 'simple') {
        setWorkspaceMode('home');
      }
    }
  }, [commercial.planId, commercial.isPro, workspaceMode]);
  const [fullCanvasMode, setFullCanvasMode] = useState(false);
  const [masterHoverOpen, setMasterHoverOpen] = useState(false);
  const masterHoverTimerRef = useRef(null);

  useEffect(() => {
    const onFc = (e) => {
      if (typeof e?.detail?.active === 'boolean') {
        setFullCanvasMode(e.detail.active);
        if (!e.detail.active) setMasterHoverOpen(false);
      }
    };
    window.addEventListener('blossom:fullscreen-canvas', onFc);
    return () => {
      window.removeEventListener('blossom:fullscreen-canvas', onFc);
      if (masterHoverTimerRef.current) clearTimeout(masterHoverTimerRef.current);
    };
  }, []);

  const toggleMasterFullCanvas = () => {
    const next = !fullCanvasMode;
    setFullCanvasMode(next);
    setMasterHoverOpen(false);
    dispatchFullCanvasEvent(next);
  };
  const [lastProMode, setLastProMode] = useState('glass_pro');
  const [proMoreMenuOpen, setProMoreMenuOpen] = useState(false);
  const [presentPlayMode, setPresentPlayMode] = useState('pt'); // 'pt' | 'video'
  const [businessTab, setBusinessTab] = useState('dashboard'); // 'dashboard' | 'calendar' | 'ledger' | 'inventory'
  const [businessTick, setBusinessTick] = useState(0);
  const businessSnapshot = useMemo(() => getBusinessOsSnapshot(), [businessTick, workspaceMode]);

  // 원데이 클래스 실습 타이머 & 형광펜 판서
  const [classTimerSec, setClassTimerSec] = useState(900); // 기본 15분
  const [classTimerRunning, setClassTimerRunning] = useState(false);
  const [presentPenOn, setPresentPenOn] = useState(false);
  const [presentStrokes, setPresentStrokes] = useState([]);
  const presentDrawingRef = useRef(false);

  useEffect(() => {
    if (!classTimerRunning) return undefined;
    const id = setInterval(() => {
      setClassTimerSec((s) => {
        if (s <= 1) {
          setClassTimerRunning(false);
          playGentleChime();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [classTimerRunning]);

  // 4. 7개 품목 독립 도안 상태
  const [activeCategory, setActiveCategory] = useState('glass_art');
  const [projects, setProjects] = useState(() => {
    const saved = loadJson(PROJECTS_KEY, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : createBlossomStarterProjects();
  });
  const [activeProjectByCat, setActiveProjectByCat] = useState({});
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [accessories, setAccessories] = useState(() => loadJson(ACCESSORIES_KEY, []));
  const [customTextures, setCustomTextures] = useState(() => loadJson(CUSTOM_TEX_KEY, []));
  const [logoDataUrl, setLogoDataUrl] = useState(() => { try { return localStorage.getItem(LOGO_KEY) || ''; } catch (_) { return ''; } });

  // 5. 캔버스 뷰 · 스케치 · 미러 · 색상
  const [viewMode, setViewMode] = useState('2d');
  const [renderStyle, setRenderStyle] = useState('design');
  const [showPartNumbers, setShowPartNumbers] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [visibleLineRoles, setVisibleLineRoles] = useState({ cut: true, print: true, score: true, guide: true });
  const [explodePct, setExplodePct] = useState(46);
  const [focusCurrentOnly, setFocusCurrentOnly] = useState(false);
  const [orbitTilt, setOrbitTilt] = useState(52);
  const [orbitYaw, setOrbitYaw] = useState(-30);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [snapMm, setSnapMm] = useState(1);

  const catMeta = getCraftCategoryMeta(activeCategory);
  const studioProfile = getCraftStudioProfile(activeCategory);
  const workflow = catMeta.workflow;
  const workflowMaterials = useMemo(() => {
    const base = WORKFLOW_MATERIALS[workflow] || WORKFLOW_MATERIALS.glass;
    if (Array.isArray(studioProfile.allowedMaterials) && studioProfile.allowedMaterials.length > 0) {
      const filtered = studioProfile.allowedMaterials
        .map((id) => ALL_MATERIALS.find((m) => m.id === id))
        .filter(Boolean);
      if (filtered.length > 0) return filtered;
    }
    return base;
  }, [workflow, studioProfile]);
  const activeBrushes = studioProfile.brushes || SKETCH_BRUSHES;
  const activeLineRoles = studioProfile.lineRoles || Object.values(LINE_ROLE_META);

  const [activeTool, setActiveTool] = useState('sketch');
  const [activeBrush, setActiveBrush] = useState('calligraphy');
  const [brushStabilizer, setBrushStabilizer] = useState(55);
  const [mirrorMode, setMirrorMode] = useState('none');
  const [activeShapeId, setActiveShapeId] = useState('arch');
  const [activeMaterial, setActiveMaterial] = useState(catMeta.defaultMaterial);
  const [activeLineRole, setActiveLineRole] = useState(workflow === 'topper' ? 'cut' : 'print');
  const [activeColor, setActiveColor] = useState('#2E2B28');
  const [activeGradient, setActiveGradient] = useState({ enabled: false, color2: '#E8D5C4', angle: 135 });
  const [activeStrokeColor, setActiveStrokeColor] = useState('#1C1917');
  const [activeStrokeWidth, setActiveStrokeWidth] = useState(1.6);
  const [activeStrokeDash, setActiveStrokeDash] = useState('solid');
  const [nodeEditAction, setNodeEditAction] = useState('move'); // move | add | delete | smooth
  const [cutoutModalOpen, setCutoutModalOpen] = useState(false);
  const [pendingGlassTraceImg, setPendingGlassTraceImg] = useState(null);
  const [activeOpacity, setActiveOpacity] = useState(0.92);
  const [selectedElIds, setSelectedElIds] = useState([]);
  const primarySelId = selectedElIds[0] || '';

  // 6. 모달 (A4 PDF · 리사이징 · 고정밀 v6.0 Auto-Trace)
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printMode, setPrintMode] = useState('combined');
  const [printOrient, setPrintOrient] = useState('portrait');
  const [printCopies, setPrintCopies] = useState(1);
  const [printBlueprintLinesOnly, setPrintBlueprintLinesOnly] = useState(true);

  const [resizeModalOpen, setResizeModalOpen] = useState(false);
  const [resizeScalePct, setResizeScalePct] = useState(100);
  const [resizeTargetW, setResizeTargetW] = useState('');
  const [customBoardW, setCustomBoardW] = useState('');
  const [customBoardH, setCustomBoardH] = useState('');

  const [traceModalOpen, setTraceModalOpen] = useState(false);
  const [traceSourceImg, setTraceSourceImg] = useState('');
  const [traceSourceName, setTraceSourceName] = useState('');
  const [traceThreshold, setTraceThreshold] = useState(172);
  const [traceSmoothness, setTraceSmoothness] = useState(1.0);
  const [traceMode, setTraceMode] = useState('lineart_parts'); // 'lineart_parts' | 'crisp_ink' | 'outline_cut'
  const [traceKeepUnderlay, setTraceKeepUnderlay] = useState(false);
  const [tracePreview, setTracePreview] = useState({ url: '', count: 0, regionCount: 0, elements: [] });
  const [traceBusy, setTraceBusy] = useState(false);

  const [offsetMm, setOffsetMm] = useState(3.5);
  const [sampleSplitCount, setSampleSplitCount] = useState(4);
  const [isSplittingSample, setIsSplittingSample] = useState(false);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [animTriggerKey, setAnimTriggerKey] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const [localDirHandle, setLocalDirHandle] = useState(null);
  const [savedDirHandle, setSavedDirHandle] = useState(null);
  const [localFiles, setLocalFiles] = useState({ blueprints: [], videos: [], assets: [], exports: [] });
  const [stepVideoUrls, setStepVideoUrls] = useState({});
  const [toastMsg, setToastMsg] = useState('');

  const logoInputRef = useRef(null);
  const accessoryInputRef = useRef(null);
  const customTexInputRef = useRef(null);
  const underlayInputRef = useRef(null);
  const sampleSplitInputRef = useRef(null);
  const traceUploadInputRef = useRef(null);
  const svgImportInputRef = useRef(null);
  const jsonImportInputRef = useRef(null);
  const stepVideoInputRef = useRef(null);
  const svgExportRef = useRef(null);
  const autoPlayTimerRef = useRef(null);

  const notify = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 3000);
  }, []);

  useEffect(() => { saveJson(PROJECTS_KEY, projects); }, [projects]);
  useEffect(() => { saveJson(ACCESSORIES_KEY, accessories); }, [accessories]);
  useEffect(() => { saveJson(CUSTOM_TEX_KEY, customTextures); }, [customTextures]);

  useEffect(() => {
    const meta = getCraftCategoryMeta(activeCategory);
    const prof = getCraftStudioProfile(activeCategory);
    const firstBrush = prof.brushes?.[0];
    setActiveMaterial(meta.defaultMaterial);
    setActiveLineRole(prof.defaultLineRole || (meta.workflow === 'topper' ? 'cut' : 'print'));
    if (firstBrush) {
      setActiveBrush(firstBrush.id);
      setActiveStrokeWidth(firstBrush.defaultWidth);
      setActiveOpacity(firstBrush.opacity);
    }
    if (prof.defaultStrokeColor) setActiveStrokeColor(prof.defaultStrokeColor);
    setRenderStyle('design');
    setActiveStepIdx(0);
    setSelectedElIds([]);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [activeCategory]);

  useEffect(() => {
    let alive = true;
    loadSavedDirectoryHandle().then(async (h) => {
      if (!alive || !h) return;
      setSavedDirHandle(h);
      if (await verifyDirPermission(h, false)) {
        setLocalDirHandle(h);
        const scanned = await scanLocalWorkspaceFiles(h);
        if (alive) setLocalFiles(scanned);
      }
    });
    return () => { alive = false; };
  }, []);

  const categoryProjects = useMemo(() => projects.filter((p) => p.category === activeCategory), [projects, activeCategory]);
  const activeProject = useMemo(() => {
    const pref = activeProjectByCat[activeCategory];
    return categoryProjects.find((p) => p.id === pref) || categoryProjects[0] || null;
  }, [categoryProjects, activeProjectByCat, activeCategory]);

  const steps = activeProject?.steps || [];
  const safeStepIdx = Math.max(0, Math.min(activeStepIdx, Math.max(0, steps.length - 1)));
  const activeStep = steps[safeStepIdx] || null;
  const boardW = activeProject?.boardW || catMeta.defaultBoard.w;
  const boardH = activeProject?.boardH || catMeta.defaultBoard.h;
  const cm = activeProject?.craftMeta || {};
  const materialSummary = useMemo(() => computeProjectMaterialSummary(activeProject, workflow), [activeProject, workflow]);
  const engineeringReport = useMemo(() => computeCraftEngineeringReport(activeProject, activeCategory, materialSummary), [activeProject, activeCategory, materialSummary]);

  // v6.0 고정밀 Marching Squares 자동 벡터 인식 미리보기
  useEffect(() => {
    if (!traceModalOpen || !traceSourceImg) return undefined;
    let alive = true;
    setTraceBusy(true);
    const timer = setTimeout(() => {
      analyzeSketchToVectors(traceSourceImg, {
        threshold: traceThreshold,
        smoothness: traceSmoothness,
        mode: traceMode,
        boardW,
        boardH,
        defaultMaterial: activeMaterial,
        strokeColor: activeStrokeColor,
        lineRole: activeLineRole
      })
        .then((res) => { if (alive) setTracePreview({ url: res.previewUrl, count: res.contourCount, regionCount: res.regionCount || 0, elements: res.elements }); })
        .catch(() => {})
        .finally(() => { if (alive) setTraceBusy(false); });
    }, 120);
    return () => { alive = false; clearTimeout(timer); };
  }, [traceModalOpen, traceSourceImg, traceThreshold, traceSmoothness, traceMode, boardW, boardH, activeMaterial, activeStrokeColor, activeLineRole]);

  useEffect(() => {
    if (!activeStep?.videoBlobKey || stepVideoUrls[activeStep.videoBlobKey]) return;
    let alive = true;
    loadMediaBlobIdb(activeStep.videoBlobKey).then((blob) => {
      if (alive && blob) setStepVideoUrls((prev) => ({ ...prev, [activeStep.videoBlobKey]: URL.createObjectURL(blob) }));
    });
    return () => { alive = false; };
  }, [activeStep?.videoBlobKey, stepVideoUrls]);

  useEffect(() => {
    if (!isAutoPlaying || !steps.length) return undefined;
    autoPlayTimerRef.current = setTimeout(() => {
      if (safeStepIdx < steps.length - 1) { setActiveStepIdx((i) => i + 1); setAnimTriggerKey((k) => k + 1); }
      else { if (viewMode === '2.5d' || viewMode === '3d') setExplodePct(0); setIsAutoPlaying(false); notify('전체 레이어 조립 시퀀스 완료'); }
    }, 1900);
    return () => clearTimeout(autoPlayTimerRef.current);
  }, [isAutoPlaying, safeStepIdx, steps.length, viewMode, notify]);

  const startAssemblyPlayback = () => {
    if (!steps.length) return;
    setSelectedElIds([]); setActiveStepIdx(0);
    if (viewMode === '2.5d' || viewMode === '3d') setExplodePct(56);
    setAnimTriggerKey((k) => k + 1); setIsAutoPlaying(true);
  };

  const commitProject = useCallback((updater, recordUndo = true) => {
    if (!activeProject) return;
    if (recordUndo) { setUndoStack((prev) => [activeProject, ...prev.slice(0, 29)]); setRedoStack([]); }
    setProjects((prev) => prev.map((p) => (p.id !== activeProject.id ? p : { ...(typeof updater === 'function' ? updater(p) : { ...p, ...updater }), updatedAt: new Date().toISOString() })));
  }, [activeProject]);

  const handleUndo = useCallback(() => {
    if (!undoStack.length || !activeProject) return;
    const [prevProj, ...rest] = undoStack;
    setRedoStack((r) => [activeProject, ...r.slice(0, 29)]); setUndoStack(rest);
    setProjects((list) => list.map((p) => (p.id === activeProject.id ? prevProj : p)));
  }, [undoStack, activeProject]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length || !activeProject) return;
    const [nextProj, ...rest] = redoStack;
    setUndoStack((u) => [activeProject, ...u.slice(0, 29)]); setRedoStack(rest);
    setProjects((list) => list.map((p) => (p.id === activeProject.id ? nextProj : p)));
  }, [redoStack, activeProject]);

  const updateActiveStep = useCallback((patch, recordUndo = true) => {
    if (!activeStep) return;
    commitProject((proj) => ({ ...proj, steps: proj.steps.map((st, idx) => (idx === safeStepIdx ? { ...st, ...patch } : st)) }), recordUndo);
  }, [activeStep, safeStepIdx, commitProject]);

  const handleAddElements = useCallback((els) => {
    if (!activeStep || !Array.isArray(els) || !els.length) return;
    updateActiveStep({ elements: [...(activeStep.elements || []), ...els] }, true);
    if (activeTool !== 'sketch') setSelectedElIds([els[0].id]);
  }, [activeStep, activeTool, updateActiveStep]);

  const handleUpdateElement = useCallback((elId, patch, recordUndo = true) => {
    if (!activeStep) return;
    updateActiveStep({ elements: (activeStep.elements || []).map((el) => (el.id === elId ? { ...el, ...patch } : el)) }, recordUndo);
  }, [activeStep, updateActiveStep]);

  const handleUpdateElementsBulk = useCallback((patchMap, recordUndo = true) => {
    if (!activeStep) return;
    updateActiveStep({ elements: (activeStep.elements || []).map((el) => (patchMap[el.id] ? { ...el, ...patchMap[el.id] } : el)) }, recordUndo);
  }, [activeStep, updateActiveStep]);

  const handleUpdateElementInAnyStep = useCallback((stepIdx, elId, patch) => {
    commitProject((proj) => ({ ...proj, steps: proj.steps.map((st, sIdx) => (sIdx !== stepIdx ? st : { ...st, elements: (st.elements || []).map((el) => (el.id === elId ? { ...el, ...patch } : el)) })) }), false);
  }, [commitProject]);

  const handleDeleteElement = useCallback((elId) => {
    if (!activeStep) return;
    updateActiveStep({ elements: (activeStep.elements || []).filter((el) => el.id !== elId) }, true);
    setSelectedElIds((prev) => prev.filter((id) => id !== elId));
  }, [activeStep, updateActiveStep]);

  const handleDeleteSelectedMulti = useCallback(() => {
    if (!activeStep || !selectedElIds.length) return;
    const setIds = new Set(selectedElIds);
    updateActiveStep({ elements: (activeStep.elements || []).filter((el) => !setIds.has(el.id)) }, true);
    setSelectedElIds([]);
  }, [activeStep, selectedElIds, updateActiveStep]);

  // 단축키 (스튜디오 & 발표 PT 키보드 제어)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (workspaceMode === 'present') {
        if (e.key === 'ArrowRight') { setIsAutoPlaying(false); setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1)); setAnimTriggerKey((k) => k + 1); }
        else if (e.key === 'ArrowLeft') { setIsAutoPlaying(false); setActiveStepIdx((i) => Math.max(0, i - 1)); setAnimTriggerKey((k) => k + 1); }
        else if (e.key === ' ') { e.preventDefault(); setIsAutoPlaying((v) => !v); }
        return;
      }
      if (workspaceMode !== 'studio') return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? handleRedo() : handleUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); handleRedo(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElIds.length) { e.preventDefault(); handleDeleteSelectedMulti(); return; }
      const map = { v: 'select', q: 'lasso', a: 'node_edit', p: 'pen', b: 'sketch', e: 'eraser', g: 'bucket', l: 'line', c: 'curve', m: 'shape', t: 'text', i: 'eyedropper', h: 'hand' };
      if (map[k]) { setActiveTool(map[k]); if (viewMode !== '2d') setViewMode('2d'); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [workspaceMode, steps.length, selectedElIds, viewMode, handleUndo, handleRedo, handleDeleteSelectedMulti]);

  const handleApplyColorToSelectedMulti = (hex) => {
    if (!selectedElIds.length || !activeStep) return;
    const patches = {};
    (activeStep.elements || []).filter((el) => selectedElIds.includes(el.id)).forEach((el) => {
      if (['shape', 'path', 'raw_path', 'compound_path'].includes(el.type)) patches[el.id] = { fill: hex, fillGradient: null, fillOpacity: Math.max(0.6, el.fillOpacity || 0.85) };
      else if (el.type === 'text') patches[el.id] = { color: hex };
      else patches[el.id] = { stroke: hex };
    });
    handleUpdateElementsBulk(patches, true);
  };

  const handleDuplicateElement = useCallback((elId, mirrorHorizontal = false) => {
    if (!activeStep) return;
    const orig = (activeStep.elements || []).find((el) => el.id === elId);
    if (!orig) return;
    const copy = { ...orig, id: mkBlossomId(orig.type) };
    if (mirrorHorizontal) {
      copy.flipX = !orig.flipX;
      if (copy.x !== undefined) copy.x = Number((boardW - (orig.x + (orig.w || 20))).toFixed(2));
      else if (copy.type === 'line') { copy.x1 = Number((boardW - orig.x1).toFixed(2)); copy.x2 = Number((boardW - orig.x2).toFixed(2)); }
      else if (copy.type === 'curve') { copy.x1 = Number((boardW - orig.x1).toFixed(2)); copy.cx = Number((boardW - orig.cx).toFixed(2)); copy.x2 = Number((boardW - orig.x2).toFixed(2)); }
    } else {
      if (copy.type === 'line') { copy.x1 += 6; copy.y1 += 6; copy.x2 += 6; copy.y2 += 6; }
      else if (copy.type === 'curve') { copy.x1 += 6; copy.y1 += 6; copy.cx += 6; copy.cy += 6; copy.x2 += 6; copy.y2 += 6; }
      else if (copy.type === 'path') copy.nodes = (copy.nodes || []).map((n) => ({ ...n, x: n.x + 6, y: n.y + 6 }));
      else if (copy.type === 'freehand') copy.points = (copy.points || []).map((p) => ({ x: p.x + 6, y: p.y + 6 }));
      else { copy.x = (copy.x || 0) + 6; copy.y = (copy.y || 0) + 6; }
    }
    updateActiveStep({ elements: [...(activeStep.elements || []), copy] }, true);
    setSelectedElIds([copy.id]);
  }, [activeStep, boardW, updateActiveStep]);

  const handleRunOffset = (target = 'current') => {
    const sel = (activeStep?.elements || []).find((el) => el.id === primarySelId);
    if (!sel) return notify('오프셋할 도형이나 글자를 먼저 선택해 주세요.');
    const offEl = createSilhouetteOffsetElement(sel, offsetMm);
    if (!offEl) return notify('이 요소에는 오프셋을 적용할 수 없습니다.');
    if (target === 'new_below') {
      const newStep = { id: mkBlossomId('st'), title: `00 · 오프셋 받침 (${offsetMm > 0 ? `+${offsetMm}` : offsetMm}mm)`, duration: '10분', thicknessMm: 2.4, materials: '베이스 지류', animation: 'stack_drop', description: '', connectionNote: '', tip: '', videoUrl: '', videoBlobKey: '', videoName: '', elements: [offEl] };
      commitProject((proj) => { const next = [...proj.steps]; next.splice(safeStepIdx, 0, newStep); return { ...proj, steps: next }; }, true);
      setSelectedElIds([offEl.id]);
      notify(`${offsetMm}mm 오프셋 받침층 생성 완료`);
    } else {
      updateActiveStep({ elements: [offEl, ...(activeStep.elements || [])] }, true);
      setSelectedElIds([offEl.id]);
      notify(`${offsetMm}mm 오프셋 생성 완료`);
    }
  };

  // v8.0 일러스트레이터: 도형/선/곡선 -> 편집 가능 베지어 점 패스로 변환
  const handleConvertSelectedToPath = (elId = primarySelId) => {
    if (!activeStep || !elId) return;
    const target = (activeStep.elements || []).find((e) => e.id === elId);
    if (!target) return;
    if (target.type === 'path') {
      setActiveTool('node_edit');
      return notify('이미 편집 가능한 베지어 벡터입니다. 점을 추가/삭제/곡선 전환해 보세요.');
    }
    const converted = convertElementToBezierPath(target);
    if (!converted) return notify('이 요소는 베지어 점으로 변환할 수 없습니다.');
    updateActiveStep({ elements: (activeStep.elements || []).map((e) => (e.id === elId ? converted : e)) }, true);
    setActiveTool('node_edit');
    setNodeEditAction('move');
    notify('베지어 벡터 점으로 변환되었습니다! 선 위 클릭으로 점 추가·삭제·곡선 조절이 가능합니다.');
  };

  // v8.0 일러스트레이터 패스파인더 (구멍 뚫기 / 복합 합치기)
  const handleRunPathfinder = (opMode = 'subtract') => {
    if (!activeStep || selectedElIds.length < 2) return notify('2개 이상 도형을 선택해 주세요.');
    const picked = (activeStep.elements || []).filter((e) => selectedElIds.includes(e.id));
    const combined = combineElementsToCompoundPath(picked, opMode);
    if (!combined) return notify('선택한 요소들을 복합 패스로 결합할 수 없습니다.');
    const selSet = new Set(selectedElIds);
    updateActiveStep({
      elements: [...(activeStep.elements || []).filter((e) => !selSet.has(e.id)), combined]
    }, true);
    setSelectedElIds([combined.id]);
    notify(opMode === 'subtract' ? '구멍 뚫기(복합 패스 빼기) 완료!' : '복합 패스 합치기 완료!');
  };

  // v8.0 레이어 내 Z-순서(앞으로/뒤로) 및 다른 레이어로 요소 이동
  const handleShiftElementZ = (elId, delta) => {
    if (!activeStep) return;
    const list = [...(activeStep.elements || [])];
    const idx = list.findIndex((e) => e.id === elId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(targetIdx, 0, item);
    updateActiveStep({ elements: list }, true);
  };

  const handleMoveElementToStep = (elId, targetStepIdx) => {
    if (!activeProject || !activeStep || targetStepIdx === safeStepIdx) return;
    const moving = (activeStep.elements || []).find((e) => e.id === elId);
    if (!moving) return;
    commitProject((proj) => ({
      ...proj,
      steps: proj.steps.map((st, idx) => {
        if (idx === safeStepIdx) return { ...st, elements: (st.elements || []).filter((e) => e.id !== elId) };
        if (idx === targetStepIdx) return { ...st, elements: [...(st.elements || []), moving] };
        return st;
      })
    }), true);
    setActiveStepIdx(targetStepIdx);
    setSelectedElIds([elId]);
    notify(`요소를 레이어 L${String(targetStepIdx + 1).padStart(2, '0')}로 이동했습니다.`);
  };

  const handleDuplicateStep = (idx) => {
    if (!activeProject || !steps[idx]) return;
    const orig = steps[idx];
    const copy = {
      ...orig,
      id: mkBlossomId('st'),
      title: `${String(steps.length + 1).padStart(2, '0')} · ${orig.title?.replace(/^\d+\s*·?\s*/, '') || '레이어'} 복사`,
      elements: (orig.elements || []).map((el) => ({ ...el, id: mkBlossomId(el.type) }))
    };
    commitProject((proj) => {
      const next = [...proj.steps];
      next.splice(idx + 1, 0, copy);
      return { ...proj, steps: next };
    }, true);
    setActiveStepIdx(idx + 1);
    notify('레이어가 복제되었습니다.');
  };

  // v8.0 포토샵급 누끼 따기 결과물 실측 mm 배치 + (옵션) 실루엣 커팅 오프셋 자동 생성
  const handleCommitPhotoCutout = ({ src, name, x, y, w, h, offsetNodes, offsetMm: cutOff, outputMode = 'cutout' }) => {
    if (!src) return;
    if (outputMode === 'glass_pro') {
      setPendingGlassTraceImg({ src, name: name || '누끼 도안', ts: Date.now() });
      setLastProMode('glass_pro');
      setWorkspaceMode('glass_pro');
      notify('글라스아트 Pro로 누끼 이미지를 전송했습니다! 유리 셀과 납선을 자동 추출합니다.');
      return;
    }
    if (outputMode === 'underlay') {
      commitProject({ underlayImage: src, underlayOpacity: 0.35 }, false);
      setWorkspaceMode('studio');
      setViewMode('2d');
      setActiveTool('sketch');
      notify('밑그림(35%)으로 배치되었습니다! 이제 스케치/베지어 펜으로 디테일을 직접 그려 도안을 완성하세요.');
      return;
    }
    if (!activeStep) {
      setWorkspaceMode('studio');
      setViewMode('2d');
      return;
    }
    const newEls = [];
    if (offsetNodes && offsetNodes.length >= 3) {
      newEls.push({
        id: mkBlossomId('cut'),
        type: 'path',
        lineRole: 'cut',
        name: `${name} 커팅선 (+${cutOff}mm)`,
        partNo: '',
        partSpec: `실루엣 커팅 오프셋 +${cutOff}mm`,
        closed: true,
        nodes: offsetNodes,
        fill: '#FFFFFF',
        fillOpacity: 0.96,
        stroke: '#C84B31',
        strokeWidth: 0.75,
        material: activeMaterial,
        fillMaterial: activeMaterial,
        opacity: 1,
        rotate: 0
      });
    }
    const pngEl = {
      id: mkBlossomId('png'),
      type: 'png',
      lineRole: 'print',
      name,
      partNo: '',
      partSpec: `누끼 사진 (${w}×${h}mm)`,
      src, x, y, w, h,
      opacity: 1, rotate: 0, flipX: false, tintHue: 0, tintSat: 100, tintBright: 100
    };
    newEls.push(pngEl);
    updateActiveStep({ elements: [...(activeStep.elements || []), ...newEls] }, true);
    setWorkspaceMode('studio');
    setViewMode('2d');
    setActiveTool('select');
    setSelectedElIds([pngEl.id]);
    notify(offsetNodes ? `누끼 사진(${w}×${h}mm) + 커팅 오프셋(+${cutOff}mm) 배치 완료!` : `누끼 사진(${w}×${h}mm) 실측 배치 완료!`);
  };

  const handleAlignSelected = (axis) => {
    const sel = (activeStep?.elements || []).find((el) => el.id === primarySelId);
    if (!sel || ['line', 'curve', 'path', 'freehand'].includes(sel.type)) return;
    if (axis === 'h') handleUpdateElement(sel.id, { x: Number(((boardW - (sel.w || 20)) / 2).toFixed(2)) }, true);
    else handleUpdateElement(sel.id, { y: Number(((boardH - (sel.h || 20)) / 2).toFixed(2)) }, true);
  };

  // 스케치·PDF 자동 벡터 인식
  const handleTraceFileUpload = async (file) => {
    if (!file) return;
    setTraceBusy(true); setTraceSourceName(file.name); setTraceModalOpen(true);
    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        notify('PDF 고해상도 분석 중...');
        const { dataUrl } = await renderPdfFileToDataUrl(file, 1);
        setTraceSourceImg(dataUrl);
      } else {
        setTraceSourceImg(await fileToPngDataUrl(file, 1280));
      }
    } catch (err) {
      notify(err?.message || '파일 분석 실패');
      setTraceModalOpen(false);
    } finally { setTraceBusy(false); }
  };

  const handleCommitTracedVectors = () => {
    if (!tracePreview.elements.length) return notify('추출된 벡터가 없습니다. 감도를 조절해 보세요.');
    updateActiveStep({ elements: [...(activeStep?.elements || []), ...tracePreview.elements] }, true);
    if (traceKeepUnderlay && traceSourceImg) commitProject({ underlayImage: traceSourceImg, underlayOpacity: 0.25 }, false);
    setTraceModalOpen(false);
    setWorkspaceMode('studio');
    setActiveTool(traceMode === 'lineart_parts' ? 'bucket' : 'select');
    setViewMode('2d');
    notify(
      traceMode === 'lineart_parts'
        ? `원본 선화 + 채색 파트 ${tracePreview.regionCount}개 변환 완료! 페인트 통으로 바로 색을 입혀보세요.`
        : `고정밀 일러스트 벡터 변환 완료 (${tracePreview.count}개 루프)`
    );
  };

  // 리사이징 & 4대 원터치 내보내기
  const handleApplyBlueprintResize = () => {
    if (!activeProject) return;
    let ratio = (Number(resizeScalePct) || 100) / 100;
    const tw = Number(resizeTargetW);
    if (tw > 10 && materialSummary.artW > 0) ratio = tw / materialSummary.artW;
    const nbw = Number(customBoardW) > 30 ? Number(customBoardW) : boardW;
    const nbh = Number(customBoardH) > 30 ? Number(customBoardH) : boardH;
    commitProject((proj) => resizeProjectArtwork(proj, ratio, ratio, nbw, nbh), true);
    setResizeModalOpen(false); setResizeScalePct(100); setResizeTargetW('');
    notify(`정밀 리사이징 완료 (${Math.round(ratio * 100)}% · ${nbw}×${nbh}mm)`);
  };

  const handleLaunchA4PrintSheet = () => {
    if (!activeProject) return;
    const svgMarkup = buildIllustratorSvgString(activeProject, -1, showPartNumbers, { blueprintOnly: printBlueprintLinesOnly, visibleLineRoles });
    const ok = openA4BlueprintPrintSheet({ project: activeProject, workflow, categoryLabel: catMeta.label, svgMarkup, logoDataUrl, printMode, orientation: printOrient, copiesPerSheet: printMode === 'blueprint_only' ? printCopies : 1, includePartNumbers: showPartNumbers, includeCalibrationRuler: true });
    if (ok) { setPrintModalOpen(false); notify('A4 한 장 인쇄·PDF 창이 열렸습니다.'); }
    else notify('팝업 차단을 해제하거나 [1:1 벡터 PDF 바로 저장]을 눌러주세요.');
  };

  const handleDirectOneClickPdf = () => {
    if (!activeProject) return;
    downloadDirectA4VectorPdf(activeProject, { orientation: printOrient, copies: printMode === 'blueprint_only' ? printCopies : 1 });
    setPrintModalOpen(false);
    notify('A4 1:1 실측 벡터 PDF 파일이 바로 저장되었습니다!');
  };

  const handleExportIllustratorSvg = () => {
    if (!activeProject) return;
    const svgStr = buildIllustratorSvgString(activeProject, -1, showPartNumbers, { visibleLineRoles });
    const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `Blossom_${activeProject.title}_Illustrator.svg`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Adobe Illustrator · Silhouette SVG 저장 완료');
  };

  const handleExportSilhouetteDxf = () => {
    if (!activeProject) return;
    const dxfStr = buildSilhouetteDxfString(activeProject);
    const url = URL.createObjectURL(new Blob([dxfStr], { type: 'application/dxf' }));
    const a = document.createElement('a'); a.href = url; a.download = `Blossom_${activeProject.title}_Silhouette.dxf`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('실루엣 스튜디오 무료버전 DXF 저장 완료');
  };

  const handleExportPhotoshopLayers = async () => {
    if (!activeProject) return;
    notify('포토샵 호환 300DPI 레이어별 투명 PNG 생성 중...');
    const cnt = await exportPhotoshopTransparentLayerPngs(activeProject, buildIllustratorSvgString);
    notify(`포토샵 300DPI 투명 PNG ${cnt}개 레이어 저장 완료!`);
  };

  const handleExportPng = () => {
    const svgEl = svgExportRef.current;
    if (!svgEl) return notify('스튜디오 2D 화면에서 PNG 저장을 눌러주세요.');
    try {
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svgEl)], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = boardW * 12; c.height = boardH * 12;
        const ctx = c.getContext('2d');
        ctx.fillStyle = renderStyle === 'blueprint' ? '#FFFFFF' : (activeProject?.boardBg || '#FFFFFF');
        ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `Blossom_${activeProject?.title || 'design'}.png`; a.click();
        notify('고해상도 PNG 저장 완료');
      };
      img.src = url;
    } catch (_) { notify('PNG 저장 오류'); }
  };

  const handleCustomTextureUpload = async (file) => {
    if (!file) return;
    try {
      const src = await fileToPngDataUrl(file, 420, true);
      const texName = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || `내 재질 ${customTextures.length + 1}`;
      const tex = { id: mkBlossomId('tex'), name: texName, src };
      setCustomTextures((prev) => [tex, ...prev.slice(0, 19)]);
      const matId = `custom_${tex.id}`;
      setActiveMaterial(matId);
      if (primarySelId) handleUpdateElement(primarySelId, { material: matId, fillMaterial: matId, partSpec: `내 재질: ${texName}` }, true);
      if (localDirHandle) saveAssetToLocalFolder(localDirHandle, file).catch(() => {});
      notify(`[${texName}] 사진 재질 등록 완료!`);
    } catch (_) { notify('재질 사진 등록 오류'); }
  };

  const handleAddStep = () => {
    if (!activeProject) return;
    const nextNum = String(steps.length + 1).padStart(2, '0');
    const newStep = { id: mkBlossomId('st'), title: `${nextNum} · 새 레이어`, duration: '15분', thicknessMm: workflow === 'object' ? 4.5 : 1.8, materials: '', animation: 'stack_drop', description: '', connectionNote: '', tip: '', videoUrl: '', videoBlobKey: '', videoName: '', elements: [] };
    commitProject((proj) => ({ ...proj, steps: [...proj.steps, newStep] }), true);
    setActiveStepIdx(steps.length); setSelectedElIds([]);
  };

  const handleDeleteStep = (idx) => {
    if (steps.length <= 1) return notify('최소 1개 레이어가 필요합니다.');
    if (steps[idx]?.videoBlobKey) deleteMediaBlobIdb(steps[idx].videoBlobKey);
    commitProject((proj) => ({ ...proj, steps: proj.steps.filter((_, i) => i !== idx) }), true);
    setActiveStepIdx(Math.max(0, idx - 1)); setSelectedElIds([]);
  };

  const handleMoveStep = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= steps.length) return;
    commitProject((proj) => { const next = [...proj.steps]; const [m] = next.splice(idx, 1); next.splice(target, 0, m); return { ...proj, steps: next }; }, true);
    setActiveStepIdx(target);
  };

  const handleCreateBlankProject = () => {
    const defaultMeta = workflow === 'glass' ? { leadlineMm: 3, lightAngle: 32, lightIntensity: 82, glassEnv: 'window' } : workflow === 'shrinkles' ? { shrinkPct: 42, uvResin: true, punchMm: 6 } : workflow === 'object' ? { totalWeightG: 200, chipRatioPct: 20, pigmentPct: 1.5, wallMm: 9, heightMm: 18 } : { bladeDepth: 6, foamTapeMm: 1.5, stickLengthMm: 120 };
    const newProj = {
      id: mkBlossomId('proj'), category: activeCategory, title: `새 ${catMeta.label} 도안`, subtitle: catMeta.subtitle,
      boardW: catMeta.defaultBoard.w, boardH: catMeta.defaultBoard.h, boardBg: '#FFFFFF', boardGrid: true,
      craftMeta: defaultMeta, underlayImage: '', underlayOpacity: 0.35, updatedAt: new Date().toISOString(),
      steps: [{ id: mkBlossomId('st'), title: '01 · 기본 레이어', duration: '15분', thicknessMm: workflow === 'object' ? 5.0 : 2.0, materials: '', animation: 'draw_line', description: '', connectionNote: '', tip: '', videoUrl: '', videoBlobKey: '', videoName: '', elements: [] }]
    };
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectByCat((prev) => ({ ...prev, [activeCategory]: newProj.id }));
    setActiveStepIdx(0); setSelectedElIds([]); setViewMode('2d');
    notify(`[${catMeta.label}] 새 백지 도안이 열렸습니다.`);
  };

  const handleDeleteCurrentProject = () => {
    if (!activeProject || categoryProjects.length <= 1) return notify('최소 1개 도안이 필요합니다.');
    if (!window.confirm(`[${activeProject.title}] 도안을 삭제하시겠습니까?`)) return;
    setProjects((prev) => prev.filter((p) => p.id !== activeProject.id));
    setActiveStepIdx(0); setSelectedElIds([]);
  };

  const handleConnectLocalFolder = async () => {
    try {
      let handle = null;
      if (!localDirHandle && savedDirHandle && (await verifyDirPermission(savedDirHandle, true))) handle = savedDirHandle;
      if (!handle) handle = await pickAndInitLocalWorkspace();
      setLocalDirHandle(handle); setSavedDirHandle(handle);
      setLocalFiles(await scanLocalWorkspaceFiles(handle));
      notify(`[${handle.name}] PC 폴더 연결 완료`);
    } catch (err) { if (err?.name !== 'AbortError') notify(err?.message || '폴더 연결 취소'); }
  };

  const handleSaveCurrentToLocalFolder = async () => {
    if (!activeProject) return;
    const svgStr = buildIllustratorSvgString(activeProject, -1, showPartNumbers, { visibleLineRoles });
    if (localDirHandle) {
      try {
        const savedName = await saveBlueprintToLocalFolder(localDirHandle, activeProject, svgStr);
        setLocalFiles(await scanLocalWorkspaceFiles(localDirHandle));
        notify(`PC 폴더 저장 완료: ${savedName}`);
        return;
      } catch (err) { notify(`폴더 저장 실패: ${err?.message || '권한 확인'}`); }
    }
    downloadBlueprintJson(activeProject);
    notify('도안 파일(.blossom.json)이 저장되었습니다.');
  };

  const handleOpenBlueprintFromLocalHandle = async (fileEntry) => {
    try {
      const loaded = await readBlueprintFromFileHandle(fileEntry.handle);
      if (!loaded?.steps?.length) return notify('유효한 블라썸 도안이 아닙니다.');
      const targetCat = CRAFT_CATEGORIES.some((c) => c.id === loaded.category) ? loaded.category : activeCategory;
      const fixed = { ...loaded, id: loaded.id || mkBlossomId('proj'), category: targetCat };
      setProjects((prev) => (prev.some((p) => p.id === fixed.id) ? prev.map((p) => (p.id === fixed.id ? fixed : p)) : [fixed, ...prev]));
      setActiveCategory(targetCat); setActiveProjectByCat((prev) => ({ ...prev, [targetCat]: fixed.id })); setActiveStepIdx(0); setWorkspaceMode('studio');
      notify(`[${fixed.title}] 불러오기 완료`);
    } catch (_) { notify('도안 파일 읽기 실패'); }
  };

  const handleImportJsonFile = async (file) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed?.steps?.length) return notify('올바른 .blossom.json 파일이 아닙니다.');
      const targetCat = CRAFT_CATEGORIES.some((c) => c.id === parsed.category) ? parsed.category : activeCategory;
      const fixed = { ...parsed, id: mkBlossomId('proj'), category: targetCat };
      setProjects((prev) => [fixed, ...prev]); setActiveCategory(targetCat); setActiveProjectByCat((prev) => ({ ...prev, [targetCat]: fixed.id })); setActiveStepIdx(0); setWorkspaceMode('studio');
      notify(`[${fixed.title}] 불러오기 완료`);
    } catch (_) { notify('JSON 파일 오류'); }
  };

  const handleImportIllustratorSvg = async (file) => {
    if (!file || !activeStep) return;
    try {
      const els = parseIllustratorSvgToElements(await file.text(), boardW, boardH, activeMaterial, 1);
      if (!els.length) return notify('SVG에서 벡터 도형을 찾지 못했습니다.');
      updateActiveStep({ elements: [...(activeStep.elements || []), ...els] }, true);
      setActiveTool('select'); setViewMode('2d'); setWorkspaceMode('studio');
      notify(`SVG 벡터 ${els.length}개 불러오기 완료`);
    } catch (_) { notify('SVG 불러오기 오류'); }
  };

  const handleSampleImageAutoSplit = async (file) => {
    if (!file) return;
    setIsSplittingSample(true);
    try {
      if (localDirHandle) saveAssetToLocalFolder(localDirHandle, file).catch(() => {});
      const separated = await separateSampleImageIntoLayers(file, sampleSplitCount, boardW, boardH);
      const newSteps = separated.map((ly, idx) => ({
        id: mkBlossomId('st'), title: `${String(idx + 1).padStart(2, '0')} · ${ly.label}`,
        duration: '15분', thicknessMm: idx === 0 ? 3.0 : 1.8, materials: `추출 톤 ${ly.colorHex.toUpperCase()}`,
        animation: idx === 0 ? 'stack_drop' : 'film_sweep', description: '', connectionNote: '', tip: '', videoUrl: '', videoBlobKey: '', videoName: '',
        elements: [{ id: mkBlossomId('png'), type: 'png', lineRole: 'print', name: ly.label, partNo: String(idx + 1), partSpec: `추출 ${ly.colorHex.toUpperCase()}`, src: ly.src, x: ly.x, y: ly.y, w: ly.w, h: ly.h, opacity: 1, rotate: 0, flipX: false, tintHue: 0, tintSat: 100, tintBright: 100 }]
      }));
      commitProject({ title: file.name.replace(/\.[^.]+$/, '') || activeProject.title, steps: newSteps }, true);
      setActiveStepIdx(newSteps.length - 1); setWorkspaceMode('studio'); setViewMode('2.5d'); setExplodePct(52); setAnimTriggerKey((k) => k + 1);
      notify(`샘플을 ${newSteps.length}개 레이어로 분리했습니다.`);
    } catch (err) { notify(err?.message || '분리 오류'); }
    finally { setIsSplittingSample(false); }
  };

  const handleUnderlayUpload = async (file) => {
    if (!file) return;
    try {
      const dataUrl = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
        ? (await renderPdfFileToDataUrl(file, 1)).dataUrl
        : await fileToPngDataUrl(file, 1200);
      commitProject({ underlayImage: dataUrl, underlayOpacity: 0.35 }, false);
      setWorkspaceMode('studio'); setViewMode('2d'); notify('밑그림 적용 완료');
    } catch (_) { notify('밑그림 로드 실패'); }
  };

  const handleLogoUpload = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await fileToPngDataUrl(file, 480);
      setLogoDataUrl(dataUrl); try { localStorage.setItem(LOGO_KEY, dataUrl); } catch (_) {}
      notify('공식 로고 반영 완료');
    } catch (_) { notify('로고 업로드 오류'); }
  };

  const handleAccessoryUpload = async (files) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    for (const f of list.slice(0, 6)) {
      try {
        if (localDirHandle) saveAssetToLocalFolder(localDirHandle, f).catch(() => {});
        const src = await fileToPngDataUrl(f, 720);
        const acc = { id: mkBlossomId('acc'), name: f.name.replace(/\.[^.]+$/, ''), src };
        setAccessories((prev) => [acc, ...prev.slice(0, 29)]);
        handleAddElements([{ id: mkBlossomId('png'), type: 'png', lineRole: 'print', name: acc.name, partNo: '', partSpec: '악세사리 PNG', src, x: Number((boardW * 0.36).toFixed(1)), y: Number((boardH * 0.3).toFixed(1)), w: 42, h: 42, opacity: 1, rotate: 0, flipX: false, tintHue: 0, tintSat: 100, tintBright: 100 }]);
      } catch (_) {}
    }
    setActiveTool('select'); notify(`악세사리 PNG ${list.length}개 배치 완료`);
  };

  const handleStepVideoUpload = async (file) => {
    if (!file || !activeStep) return;
    const blobKey = `ba6_vid_${activeStep.id}_${Date.now()}`;
    await saveMediaBlobIdb(blobKey, file);
    if (localDirHandle) saveVideoToLocalFolder(localDirHandle, file, activeProject?.title || '').then(() => scanLocalWorkspaceFiles(localDirHandle).then(setLocalFiles)).catch(() => {});
    setStepVideoUrls((prev) => ({ ...prev, [blobKey]: URL.createObjectURL(file) }));
    updateActiveStep({ videoBlobKey: blobKey, videoName: file.name, videoUrl: '' }, false);
    notify(`[${file.name}] 제작 샘플 영상 연결 완료`);
  };

  const partsBomList = useMemo(() => {
    const rows = [];
    steps.forEach((st, sIdx) => (st.elements || []).forEach((el) => {
      if (el.hidden) return;
      if (!el.partNo && el.type === 'line') return;
      const m = computeElementMetrics(el, workflow, cm);
      const colorVal = el.type === 'text' ? el.color : (el.fill && el.fill !== 'none' ? el.fill : el.stroke || '#22201E');
      rows.push({ stepIdx: sIdx, stepLabel: `L${String(sIdx + 1).padStart(2, '0')}`, el, colorVal, metrics: m });
    }));
    return rows.sort((a, b) => {
      const an = parseInt(a.el.partNo || '999', 10), bn = parseInt(b.el.partNo || '999', 10);
      return an !== bn ? an - bn : String(a.el.partNo || '').localeCompare(String(b.el.partNo || ''));
    });
  }, [steps, workflow, cm]);

  if (!isAuthorized) {
    return (
      <div className="h-[100dvh] w-full flex flex-col items-center justify-center p-6 text-center bg-[#F8F4EE] text-[#2C2623] space-y-3">
        <BlossomDefaultLogo size="lg" />
        <div className="text-[15px] font-bold mt-2">블라썸 공방 전용 아틀리에</div>
        <p className="text-[12.5px] text-slate-500 max-w-xs">허가된 계정(오영화 · 정신동 · 모하나)으로 로그인한 경우에만 열람할 수 있습니다.</p>
        {onBack && <button type="button" onClick={onBack} className="mt-2 h-9 px-4 rounded-xl bg-[#C47B6A] text-white text-[12px] font-bold cursor-pointer">돌아가기</button>}
      </div>
    );
  }

  // 블라썸 웜 파스텔 아틀리에 디자인 시스템 (AI 블루 · 이모지 · 밤티 0% — 웜 리넨 · 더스티 테라코타 · 세이지)
  const ui = isDark
    ? {
        root: 'bg-[#141210] text-[#F4EFEA]',
        chrome: 'bg-[#1B1917]',
        rail: 'bg-[#171513]',
        panel: 'bg-[#23201E]',
        border: 'border-white/[0.09]',
        muted: 'text-[#A89E96]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.11] border-white/[0.10] text-[#F2EDE7]',
        btnActive: 'bg-[var(--craft-accent)] hover:bg-[var(--craft-accent-hover)] text-white border-transparent font-bold shadow-sm',
        btnAccent: 'bg-[#F4EFEA] hover:bg-white text-[#1F1B18] border-transparent font-bold',
        input: 'bg-[#23201E] border-white/[0.13] text-[#F4EFEA] placeholder:text-[#786C65] focus:border-[var(--craft-accent)]'
      }
    : {
        root: 'bg-[#F7F4EF] text-[#231F1D]',
        chrome: 'bg-[#FFFFFF]',
        rail: 'bg-[#FAF8F5]',
        panel: 'bg-[#F4F0EA]',
        border: 'border-[#E5DDD4]',
        muted: 'text-[#736962]',
        btn: 'bg-[#FAF8F5] hover:bg-[#F1ECE4] border-[#E2D9CE] text-[#3F3732]',
        btnActive: 'bg-[var(--craft-accent)] hover:bg-[var(--craft-accent-hover)] text-white border-transparent font-bold shadow-sm',
        btnAccent: 'bg-[#26211F] hover:bg-[#38312E] text-white border-transparent font-bold',
        input: 'bg-[#FFFFFF] border-[#D7CCC0] text-[#231F1D] placeholder:text-[#9E938B] focus:border-[var(--craft-accent)]'
      };

  const selectedEl = (activeStep?.elements || []).find((el) => el.id === primarySelId) || null;

  // 일러스트레이터(CAD) 전문 액션: 8방향 정렬/균등분배 · 앵커 최적화 · 1~3차 토퍼 오프셋 · 막대 브릿지 · 2×2 타일링
  const handleIllustratorAlign = (mode) => {
    const targetEls = selectedElIds.length > 0
      ? (activeStep?.elements || []).filter((el) => selectedElIds.includes(el.id))
      : [];
    if (!targetEls.length) return notify('정렬할 오브젝트를 먼저 선택해 주세요.');
    const patches = buildAlignPatchesForElements(targetEls, mode, boardW, boardH);
    if (Object.keys(patches).length === 0) return notify('이미 정렬되어 있습니다.');
    handleUpdateElementsBulk(patches, true);
    notify('선택 오브젝트 정렬을 완료했습니다.');
  };

  const handleOptimizeSelectedPath = () => {
    if (!selectedEl) return notify('최적화할 선 또는 패스를 먼저 선택해 주세요.');
    const opt = optimizePathNodes(selectedEl, 1.3);
    if (!opt) return;
    const beforeCnt = selectedEl.nodes?.length || selectedEl.points?.length || 0;
    const afterCnt = opt.nodes?.length || opt.points?.length || 0;
    handleUpdateElement(selectedEl.id, opt.nodes ? { nodes: opt.nodes } : { points: opt.points }, true);
    notify(`커팅 앵커 점 최적화 완료 (${beforeCnt}점 → ${afterCnt}점)`);
  };

  const handleCreateTripleTopperOffset = () => {
    if (!selectedEl) return notify('오프셋을 만들 도형이나 글자를 먼저 선택해 주세요.');
    const created = [2.5, 5.0, 7.5]
      .map((mm, idx) => {
        const el = createSilhouetteOffsetElement(selectedEl, mm);
        if (!el) return null;
        return {
          ...el,
          name: `${selectedEl.name || '토퍼'} ${idx + 1}차 받침 (+${mm}mm)`,
          fill: idx === 0 ? '#FFFFFF' : idx === 1 ? '#F2DFD5' : '#D9B8A7',
          fillOpacity: 0.92,
          stroke: '#C84B31',
          strokeWidth: 0.7
        };
      })
      .filter(Boolean);
    if (!created.length) return notify('이 오브젝트는 오프셋을 생성할 수 없습니다.');
    handleAddElements(created);
    notify(`토퍼 1·2·3차 다중 오프셋(+2.5/+5.0/+7.5mm) ${created.length}개 생성 완료`);
  };

  const handleAttachTopperStick = () => {
    const stick = createTopperStickBridgeElement(selectedEl, 4.5, 65);
    handleAddElements([stick]);
    notify('토퍼 지지 막대 브릿지를 하단 중앙에 부착했습니다.');
  };

  const handleStepAndRepeat2x2 = () => {
    if (!selectedEl) return notify('대량 배열할 오브젝트를 먼저 선택해 주세요.');
    const tiles = createStepAndRepeatElements(selectedEl, 2, 2, 6, boardW, boardH);
    if (!tiles.length) return notify('보드 여백이 부족해 타일 복제가 불가합니다.');
    handleAddElements(tiles);
    notify(`2×2 자동 배열 복제 (+${tiles.length}개) 완료`);
  };

  // v13.0 공방별 전용 1클릭 스타터 도안 로더
  const handleLoadStarterPreset = (presetId) => {
    if (presetId === 'sketch') { setActiveTool('sketch'); setLeftSubTab('color'); return; }
    if (presetId === 'shape') { setActiveTool('shape'); setLeftSubTab('shapes'); setLeftDrawerOpen(true); return; }
    if (presetId === 'trace') { traceUploadInputRef.current?.click(); return; }
    const built = buildStarterStepsForPreset(presetId, boardW, boardH);
    if (!built || !built.steps?.length) return;
    commitProject({ title: built.title, craftMeta: { ...cm, ...(built.craftMeta || {}) }, steps: built.steps }, true);
    setActiveStepIdx(0);
    setSelectedElIds([]);
    setActiveTool('select');
    setAnimTriggerKey((k) => k + 1);
    notify(`[${built.title}] 실전 멀티레이어 도안이 배치되었습니다.`);
  };

  // v13.0 공방별 전용 인스펙터 액션 핸들러
  const handleCraftSpecificAction = (actionId) => {
    if (actionId === 'triple_offset') return handleCreateTripleTopperOffset();
    if (actionId === 'attach_stick') return handleAttachTopperStick();
    if (actionId === 'optimize_nodes') return handleOptimizeSelectedPath();
    if (actionId === 'step_repeat') return handleStepAndRepeat2x2();
    if (actionId === 'glass_lead_border') {
      if (!selectedEl) return notify('납선 테두리를 감쌀 유리 도형을 먼저 선택해 주세요.');
      const borderEl = createGlassLeadBorderElement(selectedEl, Number(cm.leadlineMm) || 3);
      if (!borderEl) return notify('이 요소에는 납선 테두리를 만들 수 없습니다.');
      handleAddElements([borderEl]);
      return notify(`${Number(cm.leadlineMm) || 3}mm 납선 외곽 테두리가 추가되었습니다.`);
    }
    if (actionId === 'add_punch_hole') {
      const punch = createPunchHoleElement(selectedEl, boardW, boardH, Number(cm.punchMm) || 6);
      handleAddElements([punch]);
      return notify(`키링 타공 Ø${cm.punchMm || 6}mm가 상단 중앙에 배치되었습니다.`);
    }
    if (actionId === 'inner_wall_9' || actionId === 'inner_wall_8') {
      if (!selectedEl) return notify('내벽을 생성할 몰드/오브제 외곽 도형을 먼저 선택해 주세요.');
      const wMm = actionId === 'inner_wall_9' ? (Number(cm.wallMm) || 9) : Math.max(8, Number(cm.wallMm) || 10);
      const inner = createInnerWallOffsetElement(
        selectedEl,
        wMm,
        activeCategory === 'jesmonite' ? 'AC100 트레이 내벽' : '발포세라믹 안전 내벽',
        activeCategory === 'jesmonite' ? 'jesmonite_stone' : 'ceramic_porous'
      );
      if (!inner) return notify('선택한 도형에 내벽 오프셋을 생성할 수 없습니다.');
      handleAddElements([inner]);
      return notify(`-${wMm}mm 안전 내벽 오프셋이 생성되었습니다.`);
    }
    if (actionId === 'terrazzo_scatter') {
      if (!selectedEl) return notify('테라조 칩을 뿌릴 트레이/코스터 도형을 먼저 선택해 주세요.');
      const chips = createTerrazzoChipsElements(selectedEl, 14);
      if (!chips.length) return notify('도형 면적이 너무 작아 칩을 배치할 수 없습니다.');
      handleAddElements(chips);
      return notify(`테라조 칩 ${chips.length}개가 자연스럽게 산포되었습니다.`);
    }
    if (actionId === 'add_crown_accent') {
      const crown = createAccentDecorElement('crown', selectedEl, boardW, boardH);
      handleAddElements([crown]);
      return notify('샴페인 골드 생일 왕관 장식이 추가되었습니다.');
    }
    if (actionId === 'add_leaf_accent') {
      const leaf = createAccentDecorElement('leaf', selectedEl, boardW, boardH);
      handleAddElements([leaf]);
      return notify('보태니컬 잎 장식이 추가되었습니다.');
    }
    if (actionId === 'ceramic_carve_dots') {
      const carve = createAccentDecorElement('ceramic', selectedEl, boardW, boardH);
      handleAddElements([carve]);
      return notify('발포세라믹 부조 음각 리브선이 추가되었습니다.');
    }
  };

  const stepYoutubeEmbed = parseYoutubeEmbedUrl(activeStep?.videoUrl);
  const stepLocalVideoSrc = activeStep?.videoBlobKey ? stepVideoUrls[activeStep.videoBlobKey] : '';
  const stepDirectMp4 = activeStep?.videoUrl && !stepYoutubeEmbed ? activeStep.videoUrl : '';
  const hasStepVideo = Boolean(stepLocalVideoSrc || stepYoutubeEmbed || stepDirectMp4);

  const renderStyleOptions =
    workflow === 'glass'
      ? [{ id: 'design', label: '디자인' }, { id: 'realistic', label: '실사 유리' }, { id: 'tracing', label: '종이 덧대기' }, { id: 'blueprint', label: '선도안' }]
      : workflow === 'shrinkles'
      ? [{ id: 'design', label: '원판 100%' }, { id: 'realistic', label: `구운후 ${cm.shrinkPct || 42}%` }, { id: 'tracing', label: '종이 덧대기' }, { id: 'blueprint', label: '인쇄선' }]
      : workflow === 'topper'
      ? [{ id: 'design', label: '페이퍼크래프트' }, { id: 'realistic', label: '실물 시안' }, { id: 'blueprint', label: '커팅선' }]
      : [{ id: 'design', label: '디자인' }, { id: 'realistic', label: '실물 오브제' }, { id: 'blueprint', label: '몰드 단면' }];

  const baseProTools = [
    { id: 'select', key: 'V', short: '선택', label: '선택 · 이동 · 회전 (V)', icon: MousePointer2 },
    { id: 'lasso', key: 'Q', short: '올가미', label: '올가미 다중 선택 (Q)', icon: Lasso },
    { id: 'sketch', key: 'B', short: '스케치', label: `${studioProfile.brushes?.[0]?.label || '프로 스케치'} 브러시 (B)`, icon: Brush },
    { id: 'pen', key: 'P', short: '펜', label: '베지어 펜 곡선 (P)', icon: PenTool },
    { id: 'node_edit', key: 'A', short: '점편집', label: '앵커 점·핸들 편집 (A)', icon: Waypoints },
    { id: 'shape', key: 'M', short: '도형', label: '공방 도형 20종 (M)', icon: Shapes },
    { id: 'bucket', key: 'G', short: '채우기', label: '페인트 통 채우기 (G)', icon: PaintBucket },
    { id: 'eraser', key: 'E', short: '지우개', label: '지우개 (E)', icon: Eraser },
    { id: 'line', key: 'L', short: '직선', label: '직선 (L)', icon: Minus },
    { id: 'curve', key: 'C', short: '곡선', label: '아치 곡선 (C)', icon: Spline },
    { id: 'text', key: 'T', short: '글자', label: '레터링 글자 (T)', icon: Type },
    { id: 'eyedropper', key: 'I', short: '스포이드', label: '색상 스포이드 (I)', icon: Pipette },
    { id: 'hand', key: 'H', short: '이동', label: '화면 손 이동 (H)', icon: Hand }
  ];
  const proTools = useMemo(() => {
    const order = studioProfile.priorityTools || [];
    if (!order.length) return baseProTools;
    return [...baseProTools].sort((a, b) => {
      const ia = order.indexOf(a.id);
      const ib = order.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [studioProfile]);

  const proCraftNavItems = [
    { id: 'glass_pro', label: '글라스아트', icon: Sparkles },
    { id: 'topper_pro', label: '토퍼', icon: Scissors },
    { id: 'shrink_pro', label: '슈링클스', icon: Brush },
    { id: 'jesmo_pro', label: '제스모나이트', icon: Box },
    { id: 'foam_pro', label: '발포세라믹', icon: Layers }
  ];
  const proUtilityNavItems = [
    { id: 'studio', label: '자유 벡터 도안', icon: PenTool, featureKey: 'basic_draw' },
    { id: 'home', label: '홈 런치패드', icon: Home, featureKey: 'home_launchpad' },
    { id: 'lead_studio', label: '납선 시퀀스 · 영상화', icon: Film, featureKey: 'basic_draw' },
    { id: 'topper_seq_studio', label: '토퍼 조립 · 영상화', icon: Layers, featureKey: 'basic_draw' },
    { id: 'business', label: '공방 경영 OS · 원가/견적', icon: BarChart3, featureKey: 'business_quote' },
    { id: 'blog', label: '네이버 블로그 SEO', icon: BookOpen, featureKey: 'blog_studio' },
    { id: 'social', label: '인스타 홍보물 PNG', icon: LayoutTemplate, featureKey: 'social_hd' },
    { id: 'present', label: '원데이 클래스 PT', icon: Presentation, featureKey: 'class_console' },
    { id: 'media', label: '영상 송출 콘솔', icon: Tv, featureKey: 'class_console' }
  ];
  const isSimpleMode = workspaceMode === 'simple';
  const selectProWorkspace = (id) => {
    if (!commercial.isPro) {
      commercial.requireFeature('pro_studios', '홈 런치패드 및 전문가 스튜디오');
      setProMoreMenuOpen(false);
      return;
    }
    const util = proUtilityNavItems.find((u) => u.id === id);
    if (util?.featureKey && util.featureKey !== 'basic_draw') {
      if (!commercial.requireFeature(util.featureKey, util.label)) {
        setProMoreMenuOpen(false);
        return;
      }
    }
    setLastProMode(id);
    setWorkspaceMode(id);
    setProMoreMenuOpen(false);
    if (id === 'present') setAnimTriggerKey((k) => k + 1);
  };

  const totalG = Math.max(20, Number(cm.totalWeightG) || 210);
  const acBaseG = Math.round((totalG * 2.5) / 3.5);
  const acLiquidG = totalG - acBaseG;
  const pigmentMaxG = Number(((totalG * (Number(cm.pigmentPct) || 1.5)) / 100).toFixed(1));
  const chipG = Math.round((totalG * (Number(cm.chipRatioPct) || 20)) / 100);
  const foamExpandPct = Number(cm.foamExpandPct) || 18;
  const ceramicPowderG = Math.max(30, Number(cm.totalWeightG) || engineeringReport?.autoCalcG || 190);
  const ceramicWaterG = Math.round(ceramicPowderG * 0.38);
  const ceramicFillLimitPct = Math.round(100 / (1 + foamExpandPct / 100));

  const timerMin = String(Math.floor(classTimerSec / 60)).padStart(2, '0');
  const timerSec = String(classTimerSec % 60).padStart(2, '0');

  const showLeftDrawer = layoutClass === 'mobile' ? false : leftDrawerOpen;
  const showRightDrawer = layoutClass === 'mobile' ? false : rightDrawerOpen;
  const showCanvas = true;
  const railWidthPx = easyMode ? 60 : 44;

  return (
    <div
      ref={rootRef}
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        '--craft-accent': studioProfile.accent,
        '--craft-accent-hover': studioProfile.accentHover,
        '--craft-soft': isDark ? studioProfile.accentSoftDark : studioProfile.accentSoftLight
      }}
      className={`blossom-atelier-root h-[100dvh] w-full min-w-0 max-w-full flex flex-col overflow-hidden select-none font-sans antialiased ${ui.root}`}
    >
      <style>{`
        .blossom-atelier-root input[type="range"] {
          -webkit-appearance: none; appearance: none; height: 4px; border-radius: 999px;
          background: ${isDark ? '#3A3430' : '#E2D7CB'}; outline: none; cursor: pointer;
        }
        .blossom-atelier-root input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none; width: 13px; height: 13px; border-radius: 50%;
          background: var(--craft-accent); border: 2px solid ${isDark ? '#1C1917' : '#FFFDF9'};
          box-shadow: 0 1px 3px rgba(44,38,35,0.28); cursor: pointer;
        }
        .blossom-atelier-root input[type="range"]::-moz-range-thumb {
          width: 13px; height: 13px; border-radius: 50%; background: var(--craft-accent);
          border: 2px solid ${isDark ? '#1C1917' : '#FFFDF9'}; cursor: pointer;
        }
        @media (pointer: coarse) {
          .blossom-atelier-root input[type="range"] { height: 6px; }
          .blossom-atelier-root input[type="range"]::-webkit-slider-thumb { width: 22px; height: 22px; }
          .blossom-atelier-root input[type="range"]::-moz-range-thumb { width: 22px; height: 22px; }
        }
        .no-sb::-webkit-scrollbar { display: none; }
        .no-sb { -ms-overflow-style: none; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
      `}</style>
      {/* 숨겨진 파일 인풋 9종 (항상 마운트 -> 홈 런치패드에서도 즉시 동작!) */}
      <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleLogoUpload(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={accessoryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { handleAccessoryUpload(e.target.files); e.target.value = ''; }} />
      <input ref={customTexInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { handleCustomTextureUpload(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={underlayInputRef} type="file" accept="image/*,.pdf,application/pdf" className="hidden" onChange={(e) => { handleUnderlayUpload(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={traceUploadInputRef} type="file" accept="image/*,.pdf,application/pdf" className="hidden" onChange={(e) => { handleTraceFileUpload(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={sampleSplitInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleSampleImageAutoSplit(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={svgImportInputRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={(e) => { handleImportIllustratorSvg(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={jsonImportInputRef} type="file" accept=".json,.blossom.json,application/json" className="hidden" onChange={(e) => { handleImportJsonFile(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={stepVideoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { handleStepVideoUpload(e.target.files?.[0]); e.target.value = ''; }} />

      {/* =====================================================================
          [0] v28.1 반응형 마스터 헤더 (PC 1단 · 모바일/태블릿 2단 분리 · 메뉴 축약/숨김 0%)
      ===================================================================== */}
      {fullCanvasMode && !masterHoverOpen && (
        <div
          onMouseEnter={() => {
            if (masterHoverTimerRef.current) clearTimeout(masterHoverTimerRef.current);
            setMasterHoverOpen(true);
          }}
          className="fixed top-0 left-0 w-[140px] h-[14px] z-[90] flex items-start pl-2"
        >
          <button
            type="button"
            onClick={() => setMasterHoverOpen(true)}
            title="상단 공방 전환 바 열기 (마우스 호버)"
            className={`mt-1 px-2.5 py-0.5 rounded-full border text-[9.5px] font-black shadow-md backdrop-blur-md opacity-75 hover:opacity-100 cursor-pointer ${isDark ? 'bg-[#151719]/90 border-white/15 text-white' : 'bg-white/95 border-[#DDD6CC] text-[#1C2120]'}`}
          >
            BLOSSOM ▾
          </button>
        </div>
      )}

      {(!fullCanvasMode || masterHoverOpen) && (
      <header
        onMouseEnter={() => {
          if (masterHoverTimerRef.current) clearTimeout(masterHoverTimerRef.current);
        }}
        onMouseLeave={() => {
          if (fullCanvasMode) {
            masterHoverTimerRef.current = setTimeout(() => setMasterHoverOpen(false), 300);
          }
        }}
        className={`${fullCanvasMode ? 'fixed top-0 left-0 right-0 shadow-2xl backdrop-blur-xl' : 'shrink-0'} border-b z-[85] ${isDark ? 'bg-[#151719]/95 border-white/[0.08] text-[#F2F3F2]' : 'bg-white/95 border-[#E5E1D8] text-[#1C2120]'}`}
      >
        <div className="min-h-[40px] px-2 sm:px-3.5 py-1 lg:py-0 lg:h-[42px] flex items-center justify-between gap-2 lg:gap-2.5 flex-nowrap">
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-nowrap shrink-0 min-w-0">
            {onBack && (
              <button type="button" onClick={onBack} title="앱 메인으로 돌아가기" className={`w-[32px] h-[32px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-[32px] h-[32px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}>
                <Menu className="w-4 h-4" />
              </button>
            )}
            <button type="button" onClick={() => setWorkspaceMode('simple')} className="hidden sm:flex items-center shrink-0 cursor-pointer hover:opacity-80">
              {logoDataUrl ? <img src={logoDataUrl} alt="블라썸토퍼" className="h-[22px] max-w-[110px] object-contain" /> : <BlossomDefaultLogo dark={isDark} size="sm" />}
            </button>

            {commercial.isPro ? (
              <div className={`flex items-center p-0.5 rounded-lg flex-nowrap shrink-0 ${isDark ? 'bg-white/[0.07]' : 'bg-[#EFECE6]'}`}>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMode('home'); setProMoreMenuOpen(false); }}
                  className={`h-[30px] sm:h-[28px] px-2.5 rounded-md text-[11.5px] sm:text-[12px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    workspaceMode === 'home'
                      ? isDark ? 'bg-[#C47B6A] text-white' : 'bg-[#1C2120] text-white shadow-sm'
                      : ui.muted
                  }`}
                >
                  <Home className="w-3.5 h-3.5 shrink-0" />
                  <span>홈</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setWorkspaceMode('simple'); setProMoreMenuOpen(false); }}
                  className={`h-[30px] sm:h-[28px] px-2.5 sm:px-3 rounded-md text-[11.5px] sm:text-[12px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isSimpleMode
                      ? isDark ? 'bg-[#0F766E] text-white' : 'bg-white text-[#0F766E] shadow-sm'
                      : ui.muted
                  }`}
                >
                  심플 도안
                </button>
                <button
                  type="button"
                  onClick={() => selectProWorkspace(lastProMode || 'glass_pro')}
                  className={`h-[30px] sm:h-[28px] px-2.5 sm:px-3 rounded-md text-[11.5px] sm:text-[12px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    !isSimpleMode && workspaceMode !== 'home'
                      ? isDark ? 'bg-[#C47B6A] text-white' : 'bg-[#1C2120] text-white shadow-sm'
                      : ui.muted
                  }`}
                >
                  전문가 모드
                </button>
              </div>
            ) : (
              <span className="h-[28px] px-2.5 rounded-lg bg-[#0F766E]/12 text-[#0F766E] dark:text-emerald-300 text-[11.5px] font-extrabold inline-flex items-center whitespace-nowrap shrink-0">
                Basic 기본 드로잉
              </span>
            )}
          </div>

          {!isSimpleMode ? (
            <div className="hidden lg:flex flex-1 min-w-0 items-center justify-center gap-1.5 overflow-x-auto no-sb flex-nowrap">
              {proCraftNavItems.map((nav) => {
                const IC = nav.icon;
                const isAct = workspaceMode === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => selectProWorkspace(nav.id)}
                    className={`h-[30px] px-3 rounded-lg text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isAct
                        ? isDark ? 'bg-white/15 text-white' : 'bg-[#F2EFEA] text-[#1C2120]'
                        : `${ui.muted} hover:text-current`
                    }`}
                  >
                    <IC className="w-3.5 h-3.5 shrink-0" />
                    <span>{nav.label}</span>
                  </button>
                );
              })}

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setProMoreMenuOpen((v) => !v)}
                  className={`h-[30px] px-3 rounded-lg border text-[12px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    proUtilityNavItems.some((u) => u.id === workspaceMode) || proMoreMenuOpen ? ui.btnAccent : ui.btn
                  }`}
                >
                  <span>{proUtilityNavItems.find((u) => u.id === workspaceMode)?.label || '공방 도구'}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          ) : (
            <div className="hidden md:flex items-center justify-center flex-1 min-w-0">
              <span className={`text-[11.5px] font-semibold whitespace-nowrap truncate ${ui.muted}`}>
                5대 공방 독립 도안 스튜디오
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-nowrap shrink-0">
            {!isSimpleMode && (
              <button
                type="button"
                onClick={() => {
                  if (!commercial.requireFeature('auto_trace', '스케치·PDF 자동 벡터 도안 인식')) return;
                  traceUploadInputRef.current?.click();
                }}
                title="스케치·PDF 자동 벡터 인식"
                className={`inline-flex h-[30px] px-2 sm:px-2.5 rounded-lg border text-[11px] sm:text-[11.5px] font-bold items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}
              >
                <ScanLine className="w-3.5 h-3.5 shrink-0" />
                <span>도안 인식</span>
                <PlanLockPill featureKey="auto_trace" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleMasterFullCanvas}
              title="풀사이즈 캔버스 집중 모드 (Tab)"
              className={`h-[28px] px-2 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${fullCanvasMode ? ui.btnAccent : ui.btn}`}
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{fullCanvasMode ? '풀화면 해제' : '풀캔버스'}</span>
            </button>
            <CommercialPlanBadge isDark={isDark} />
            <button type="button" onClick={cycleThemePref} title="다크/라이트 테마 전환" className={`w-[28px] h-[28px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}>
              {themePref === 'system' ? <Monitor className="w-3.5 h-3.5" /> : isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {!isSimpleMode && (
          <div className={`lg:hidden px-2.5 py-1.5 border-t flex items-center gap-1.5 overflow-x-auto no-sb flex-nowrap ${isDark ? 'border-white/[0.08] bg-[#181B1E]' : 'border-[#EAE4DC] bg-[#FAF8F4]'}`}>
            {proCraftNavItems.map((nav) => {
              const IC = nav.icon;
              const isAct = workspaceMode === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => selectProWorkspace(nav.id)}
                  className={`h-[32px] px-3 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isAct
                      ? isDark ? 'bg-[#C47B6A] text-white shadow-sm' : 'bg-[#1C2120] text-white shadow-sm'
                      : isDark ? 'bg-white/[0.05] text-[#D8D3CE]' : 'bg-white border border-[#E5DDD4] text-[#3F3732]'
                  }`}
                >
                  <IC className="w-3.5 h-3.5 shrink-0" />
                  <span>{nav.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setProMoreMenuOpen((v) => !v)}
              className={`h-[32px] px-3 rounded-lg border text-[11.5px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                proUtilityNavItems.some((u) => u.id === workspaceMode) || proMoreMenuOpen ? ui.btnAccent : ui.btn
              }`}
            >
              <span>{proUtilityNavItems.find((u) => u.id === workspaceMode)?.label || '공방 도구'}</span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        )}
      </header>
      )}

      {/* 전문가 모드 [공방 도구] 깔끔한 플로팅 메뉴 */}
      {proMoreMenuOpen && (
        <div className="fixed inset-0 z-[510]" onClick={() => setProMoreMenuOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute top-[54px] right-4 sm:right-24 w-[216px] rounded-2xl border p-1.5 shadow-2xl space-y-0.5 ${isDark ? 'bg-[#1B1F22] border-white/10' : 'bg-white border-[#E5E1D8]'}`}
          >
            {proUtilityNavItems.map((ut) => {
              const IC = ut.icon;
              const act = workspaceMode === ut.id;
              return (
                <button
                  key={ut.id}
                  type="button"
                  onClick={() => selectProWorkspace(ut.id)}
                  className={`w-full h-[36px] px-3 rounded-xl flex items-center gap-2.5 text-[12px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    act
                      ? isDark ? 'bg-[#C47B6A] text-white' : 'bg-[#1C2120] text-white'
                      : isDark ? 'hover:bg-white/10 text-[#E6EEEC]' : 'hover:bg-[#F5F3EE] text-[#1C2120]'
                  }`}
                >
                  <IC className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-left truncate">{ut.label}</span>
                  {ut.featureKey && ut.featureKey !== 'basic_draw' && <PlanLockPill featureKey={ut.featureKey} />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 메인 콘텐츠 컨테이너 (min-h-0 필수: 하단 툴바 짤림 원천 차단) */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* =====================================================================
            모드 0: 첫 화면 스마트 런치패드 (LG Smart Assistant 영감 + 스포티 UI)
        ===================================================================== */}
        {/* =====================================================================
            첫 화면: 초간단 근본 심플 도안 스튜디오 (초등학교 1학년도 통달하는 기본기)
        ===================================================================== */}
        {workspaceMode === 'simple' && (
          <div className="flex-1 min-h-0 overflow-hidden">
            <StudioErrorBoundary studioName="심플 도안 스튜디오">
              <BlossomSimpleStudio
                isDark={isDark}
                onNotify={notify}
                onOpenProStudio={commercial.isPro ? ((targetProId) => selectProWorkspace(targetProId || 'glass_pro')) : undefined}
              />
            </StudioErrorBoundary>
          </div>
        )}

        {workspaceMode === 'home' && (
          <>
            <div className="flex-1 min-h-0 overflow-hidden">
              <BlossomLaunchpad
                activeCategory={activeCategory}
                onSelectCategory={setActiveCategory}
                projects={projects}
                businessSnapshot={businessSnapshot}
                onLaunchBusiness={(tabId) => { setBusinessTab(tabId || 'dashboard'); setWorkspaceMode('business'); }}
                onOpenProject={(p) => {
                  setActiveCategory(p.category);
                  setActiveProjectByCat((prev) => ({ ...prev, [p.category]: p.id }));
                  setActiveStepIdx(0);
                  setWorkspaceMode('studio');
                }}
                onLaunchStudio={() => setWorkspaceMode('studio')}
                onLaunchTrace={() => traceUploadInputRef.current?.click()}
                onLaunchCutout={() => {
                  setWorkspaceMode('studio');
                  setViewMode('2d');
                  setCutoutModalOpen(true);
                }}
                onLaunchLeadStudio={() => setWorkspaceMode('lead_studio')}
                onLaunchTopperSeq={() => setWorkspaceMode('topper_seq_studio')}
                onLaunchBlog={() => { if (commercial.requireFeature('blog_studio', '네이버 블로그 SEO 스튜디오')) setWorkspaceMode('blog'); }}
                onLaunchPresentPT={() => { if (commercial.requireFeature('class_console', '원데이 클래스 PT 발표')) { setPresentPlayMode('pt'); setWorkspaceMode('present'); setAnimTriggerKey((k) => k + 1); } }}
                onLaunchPresentVideo={() => { if (commercial.requireFeature('class_console', '원데이 영상 시네마')) { setPresentPlayMode('video'); setWorkspaceMode('present'); setAnimTriggerKey((k) => k + 1); } }}
                onLaunchSocial={() => { if (commercial.requireFeature('social_hd', '인스타·릴스 브랜드 홍보물')) setWorkspaceMode('social'); }}
                onLaunchMedia={() => { if (commercial.requireFeature('class_console', '공방 단독 송출 콘솔')) setWorkspaceMode('media'); }}
                onConnectPcFolder={handleConnectLocalFolder}
                onOpenA4Print={() => setPrintModalOpen(true)}
                onUploadCustomTexture={() => customTexInputRef.current?.click()}
                onImportJson={() => jsonImportInputRef.current?.click()}
                onUploadUnderlay={() => underlayInputRef.current?.click()}
                onUploadStepVideo={() => stepVideoInputRef.current?.click()}
                localFolderName={localDirHandle?.name || ''}
                isDark={isDark}
                onToggleTheme={cycleThemePref}
                easyMode={easyMode}
                onToggleEasyMode={toggleEasyMode}
                mirrorMode={mirrorMode}
                onToggleMirror={() => setMirrorMode((m) => (m === 'none' ? 'vertical' : 'none'))}
                showDimensions={showDimensions}
                onToggleDimensions={() => setShowDimensions((v) => !v)}
                showPartNumbers={showPartNumbers}
                onTogglePartNumbers={() => setShowPartNumbers((v) => !v)}
                boardGrid={activeProject?.boardGrid !== false}
                onToggleGrid={() => commitProject({ boardGrid: !(activeProject?.boardGrid !== false) }, false)}
              />
            </div>
          </>
        )}


        {workspaceMode === 'lead_studio' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <header className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                  <Home className="w-3.5 h-3.5" /> 홈
                </button>
                <span className="text-[12.5px] font-extrabold text-[#0F766E] dark:text-emerald-300">블라썸 납선 시퀀스 · PT/릴스 영상화 스튜디오</span>
              </div>
              <button type="button" onClick={() => setWorkspaceMode('glass_pro')} className={`h-[28px] px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>
                글라스아트 Pro 열기
              </button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden">
              <StudioErrorBoundary studioName="납선 시퀀스 스튜디오">
                <BlossomGlassLeadOrderKit
                  title={activeProject?.title || '블라썸 글라스아트 도안'}
                  boardW={boardW || 160}
                  boardH={boardH || 160}
                  isDark={isDark}
                  onNotify={notify}
                />
              </StudioErrorBoundary>
            </div>
          </div>
        )}

        {workspaceMode === 'topper_seq_studio' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <header className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                  <Home className="w-3.5 h-3.5" /> 홈
                </button>
                <span className="text-[12.5px] font-extrabold text-[#C47B6A] dark:text-[#E0A494]">블라썸 토퍼 조립 시퀀스 · DIY 설명서 · PT/릴스 스튜디오</span>
              </div>
              <button type="button" onClick={() => setWorkspaceMode('topper_pro')} className={`h-[28px] px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>
                토퍼 Pro 열기
              </button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden">
              <StudioErrorBoundary studioName="토퍼 조립 스튜디오">
                <BlossomTopperAssemblyStudio
                  title={activeProject?.title || '블라썸 생일 토퍼'}
                  isDark={isDark}
                  onNotify={notify}
                />
              </StudioErrorBoundary>
            </div>
          </div>
        )}

        {/* =====================================================================
            모드 5: 1인 공방 올인원 경영 OS (달력 · 원데이 · 출강표 · 수입/지출 · 재료 재고 · CRM)
        ===================================================================== */}
        {(workspaceMode === 'topper_pro' || workspaceMode === 'glass_pro' || workspaceMode === 'jesmo_pro' || workspaceMode === 'foam_pro' || workspaceMode === 'shrink_pro') && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">

            <div className="flex-1 min-h-0 overflow-hidden">
              {workspaceMode === 'topper_pro' && (
                <StudioErrorBoundary studioName="토퍼 Pro 스튜디오">
                  <BlossomTopperStudioPro isDark={isDark} onNotify={notify} logoDataUrl={logoDataUrl} />
                </StudioErrorBoundary>
              )}
              {workspaceMode === 'glass_pro' && (
                <StudioErrorBoundary studioName="글라스아트 Pro v2 스튜디오">
                  <BlossomGlassArtStudioPro
                    isDark={isDark}
                    onNotify={notify}
                    initialTracePayload={pendingGlassTraceImg}
                    onConsumeInitialTrace={() => setPendingGlassTraceImg(null)}
                  />
                </StudioErrorBoundary>
              )}
              {workspaceMode === 'jesmo_pro' && (
                <StudioErrorBoundary studioName="제스모나이트 Pro 스튜디오">
                  <BlossomJesmoniteStudioPro isDark={isDark} onNotify={notify} />
                </StudioErrorBoundary>
              )}
              {workspaceMode === 'foam_pro' && (
                <StudioErrorBoundary studioName="발포세라믹 Pro 스튜디오">
                  <BlossomFoamingCeramicStudioPro isDark={isDark} onNotify={notify} />
                </StudioErrorBoundary>
              )}
              {workspaceMode === 'shrink_pro' && (
                <StudioErrorBoundary studioName="슈링클스 Pro 스튜디오">
                  <BlossomShrinklesStudioPro isDark={isDark} onNotify={notify} />
                </StudioErrorBoundary>
              )}
            </div>
          </div>
        )}

        {workspaceMode === 'business' && (
          <>
            <header className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Home className="w-3.5 h-3.5" /> 홈</button>
                <span className="text-[13px] font-extrabold">블라썸 공방 올인원 경영 OS</span>
                <span className={`hidden sm:inline text-[11px] ${ui.muted}`}>달력 · 원데이/출강 · 수입지출 지표 · 재료 재고 · CRM</span>
              </div>
              <button type="button" onClick={() => setWorkspaceMode('studio')} className={`h-[30px] px-3 rounded-lg text-[11px] cursor-pointer ${ui.btnActive}`}>도안 스튜디오 열기</button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden">
              <BlossomBusinessOS
                initialTab={businessTab}
                isDark={isDark}
                logoDataUrl={logoDataUrl}
                onNotify={notify}
                onDataChanged={() => setBusinessTick((t) => t + 1)}
              />
            </div>
          </>
        )}


        {/* =====================================================================
            모드 6: 네이버 블로그 스마트에디터 ONE 원터치 복사 & 기본 폼 잠금 스튜디오
        ===================================================================== */}
        {workspaceMode === 'blog' && (
          <>
            <header className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Home className="w-3.5 h-3.5" /> 홈</button>
                <span className="text-[13px] font-extrabold">네이버 블로그 원터치 포스팅 스튜디오</span>
                <span className={`hidden sm:inline text-[11px] ${ui.muted}`}>기본 폼 잠금 · 블록 드래그 · 사진·영상·색상·라인 그대로 복사</span>
              </div>
              <button type="button" onClick={() => setWorkspaceMode('studio')} className={`h-[30px] px-3 rounded-lg text-[11px] cursor-pointer ${ui.btnActive}`}>도안 스튜디오 열기</button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden">
              <BlossomNaverBlogStudio
                project={activeProject}
                categoryLabel={catMeta.label}
                isDark={isDark}
                onNotify={notify}
              />
            </div>
          </>
        )}

        {/* =====================================================================
            모드 4: 인스타그램 릴스 · 스토리 · 피드 원터치 컷팅 스튜디오
        ===================================================================== */}
        {workspaceMode === 'social' && (
          <>
            <header className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[30px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Home className="w-3.5 h-3.5" /> 홈</button>
                <span className="text-[12.5px] font-extrabold">블라썸토퍼 브랜드 홍보물 디자인 스튜디오</span>
              </div>
              <button type="button" onClick={() => setWorkspaceMode('studio')} className={`h-[30px] px-3 rounded-xl text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>도안 수정하러 가기</button>
            </header>
            <div className="flex-1 min-h-0 overflow-hidden">
              <BlossomSocialStudio
                project={activeProject}
                categoryId={activeCategory}
                categoryLabel={catMeta.label}
                workflow={workflow}
                logoDataUrl={logoDataUrl}
                onUpdateLogo={(dataUrl) => {
                  setLogoDataUrl(dataUrl);
                  try {
                    if (dataUrl) localStorage.setItem(LOGO_KEY, dataUrl);
                    else localStorage.removeItem(LOGO_KEY);
                  } catch (_) {}
                }}
                onOpenBlog={() => setWorkspaceMode('blog')}
                isDark={isDark}
                onNotify={notify}
              />
            </div>
          </>
        )}

        {/* =====================================================================
            모드 3: 블라썸 공방 단독 영상·송출 콘솔
        ===================================================================== */}
        {workspaceMode === 'media' && (
          <>
            <div className={`shrink-0 h-9 px-3 border-b flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[30px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><ArrowLeft className="w-3.5 h-3.5" /> 홈으로</button>
              <span className={`text-[11px] truncate ${ui.muted}`}>교회 데이터와 100% 분리된 블라썸 공방 단독 영상·송출 콘솔</span>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-sm text-slate-400">공방 송출 콘솔 로딩 중...</div>}>
                <HaesungWorshipLive viewMode="console" workspaceNamespace="blossom" isDarkMode={isDark} setIsSidebarOpen={setIsSidebarOpen} onBack={() => setWorkspaceMode('home')} />
              </Suspense>
            </div>
          </>
        )}

        {/* =====================================================================
            모드 2: 원데이 클래스 실제 플레이 (PT 슬라이드 발표 + 영상 시네마 + 실습 타이머 + 화면 위 판서)
        ===================================================================== */}
        {workspaceMode === 'present' && (
          <>
            <header className={`shrink-0 min-h-12 px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
              <div className="flex items-center gap-2 min-w-0">
                <button type="button" onClick={() => setWorkspaceMode('home')} className={`h-[30px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Home className="w-3.5 h-3.5" /> 홈</button>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#C47B6A]/10 text-[#C47B6A] dark:text-[#E0A494]">{catMeta.label}</span>
                <h1 className="text-[13.5px] font-extrabold truncate max-w-[180px] sm:max-w-[260px]">{activeProject?.title}</h1>
              </div>

              {/* PT 발표 vs 영상 시네마 플레이 전환 + 실습 타이머 + 판서 */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className={`p-0.5 rounded-xl border flex items-center gap-0.5 ${ui.panel} ${ui.border}`}>
                  <button type="button" onClick={() => setPresentPlayMode('pt')} className={`h-[26px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${presentPlayMode === 'pt' ? ui.btnActive : ui.muted}`}>PT 슬라이드</button>
                  <button type="button" onClick={() => setPresentPlayMode('video')} className={`h-[26px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${presentPlayMode === 'video' ? ui.btnAccent : ui.muted}`}>영상 시네마</button>
                </div>

                {/* 원데이 클래스 실습 카운트다운 타이머 */}
                <div className={`h-[30px] px-2 rounded-xl border flex items-center gap-1.5 text-[11px] font-mono font-bold ${ui.panel} ${ui.border}`}>
                  <Clock className="w-3.5 h-3.5 text-[#C47B6A] dark:text-[#E0A494]" />
                  <span>{timerMin}:{timerSec}</span>
                  <button type="button" onClick={() => setClassTimerRunning((v) => !v)} className="px-1.5 py-0.5 rounded bg-[#C47B6A] text-white text-[9.5px] cursor-pointer">{classTimerRunning ? '멈춤' : '시작'}</button>
                  <button type="button" onClick={() => { setClassTimerRunning(false); setClassTimerSec(900); }} className={`text-[9.5px] cursor-pointer ${ui.muted}`}>15m</button>
                </div>

                <button type="button" onClick={() => setPresentPenOn((v) => !v)} className={`h-[30px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${presentPenOn ? ui.btnAccent : ui.btn}`} title="화면 위에 형광펜으로 짚어주기">
                  <Highlighter className="w-3.5 h-3.5" /> 판서
                </button>
                {presentStrokes.length > 0 && (
                  <button type="button" onClick={() => setPresentStrokes([])} className={`h-[30px] px-2 rounded-xl border text-[10.5px] cursor-pointer ${ui.btn}`}>지움</button>
                )}

                <button type="button" onClick={() => (isAutoPlaying ? setIsAutoPlaying(false) : startAssemblyPlayback())} className={`h-[30px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
                  {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />} {isAutoPlaying ? '정지' : '자동 플레이'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!activeProject || !steps.length) return notify('저장할 조립 단계가 없습니다.');
                    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
                    notify('🎬 레이어 조립 순서 영상(9:16 릴스)을 생성 중입니다...');
                    const recC = document.createElement('canvas');
                    recC.width = 720; recC.height = 1280;
                    const rctx = recC.getContext('2d');
                    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
                    const rec = new MediaRecorder(recC.captureStream(30), { mimeType: mime, videoBitsPerSecond: 4000000 });
                    const chunks = [];
                    rec.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
                    const done = new Promise((res) => {
                      rec.onstop = () => {
                        const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${(activeProject.title || 'blossom').replace(/\s+/g, '_')}_조립순서_9x16.webm`;
                        document.body.appendChild(a); a.click(); document.body.removeChild(a);
                        setTimeout(() => URL.revokeObjectURL(url), 3000);
                        res();
                      };
                    });
                    rec.start();
                    for (let sIdx = 0; sIdx < steps.length; sIdx++) {
                      const svgStr = buildIllustratorSvgString(activeProject, sIdx, showPartNumbers, { visibleLineRoles });
                      const img = await new Promise((resolve) => {
                        const im = new Image();
                        im.onload = () => resolve(im);
                        im.onerror = () => resolve(null);
                        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
                      });
                      for (let f = 0; f < 36; f++) {
                        rctx.fillStyle = '#F8F6F1'; rctx.fillRect(0, 0, 720, 1280);
                        rctx.fillStyle = '#0F172A'; rctx.fillRect(0, 0, 720, 132);
                        rctx.fillStyle = '#E0A494'; rctx.font = '900 18px ui-monospace, monospace'; rctx.textAlign = 'left';
                        rctx.fillText(`STEP ${String(sIdx + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')} · ${catMeta.label}`, 32, 48);
                        rctx.fillStyle = '#FFFFFF'; rctx.font = '900 30px Pretendard, sans-serif';
                        rctx.fillText(activeProject.title || '블라썸 도안', 32, 96);
                        rctx.fillStyle = '#FFFFFF'; rctx.beginPath(); rctx.roundRect(36, 162, 648, 860, 24); rctx.fill();
                        if (img) {
                          const sc = Math.min(580 / Math.max(1, img.width), 780 / Math.max(1, img.height));
                          const dw = img.width * sc, dh = img.height * sc;
                          rctx.drawImage(img, 360 - dw / 2, 592 - dh / 2, dw, dh);
                        }
                        rctx.fillStyle = '#1E293B'; rctx.font = '800 22px Pretendard, sans-serif'; rctx.textAlign = 'center';
                        rctx.fillText(steps[sIdx]?.title || `단계 ${sIdx + 1}`, 360, 1086);
                        rctx.fillStyle = '#0F766E'; rctx.font = '900 20px ui-monospace, monospace';
                        rctx.fillText('@blossom_topper_', 360, 1220);
                        await new Promise((r) => setTimeout(r, 33));
                      }
                    }
                    rec.stop();
                    await done;
                    notify('🎬 조립 순서 릴스 영상(9:16) 저장 완료!');
                  }}
                  className="h-[30px] px-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" /> 조립 영상 저장
                </button>
                <button type="button" onClick={() => setWorkspaceMode('social')} className={`h-[30px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                  <LayoutTemplate className="w-3.5 h-3.5 text-[#C47B6A]" /> 홍보물 제작
                </button>
              </div>
            </header>

            {presentPlayMode === 'video' ? (
              /* 영상 시네마 플레이 모드 (대형 영상 + 우측 도안 PiP & 단계별 챕터) */
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                <div className="lg:col-span-8 bg-[#09090D] flex flex-col justify-between p-4">
                  <div className="flex-1 min-h-0 flex items-center justify-center rounded-2xl overflow-hidden bg-black relative border border-white/10">
                    {hasStepVideo ? (
                      stepLocalVideoSrc ? <video key={stepLocalVideoSrc} src={stepLocalVideoSrc} controls autoPlay playsInline className="w-full h-full object-contain" />
                      : stepYoutubeEmbed ? <iframe src={stepYoutubeEmbed} title="클래스 영상" className="w-full h-full border-0" allowFullScreen />
                      : <video key={stepDirectMp4} src={stepDirectMp4} controls autoPlay playsInline className="w-full h-full object-contain" />
                    ) : (
                      <div className="text-center text-white/80 space-y-3 p-6">
                        <Video className="w-10 h-10 mx-auto text-[#7FA396]" />
                        <div className="text-[15px] font-bold">STEP {String(safeStepIdx + 1).padStart(2, '0')} 제작 영상이 아직 연결되지 않았습니다</div>
                        <p className="text-[12px] text-slate-400">영상 파일(MP4/MOV)을 지금 올리거나, PT 슬라이드 모드로 도안 조립을 플레이하세요.</p>
                        <div className="flex items-center justify-center gap-2 pt-1">
                          <button type="button" onClick={() => stepVideoInputRef.current?.click()} className="h-9 px-4 rounded-xl bg-[#C47B6A] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"><Upload className="w-4 h-4" /> 지금 제작 영상 올리기</button>
                          <button type="button" onClick={() => setPresentPlayMode('pt')} className="h-9 px-4 rounded-xl bg-white/10 text-white text-[12px] font-bold cursor-pointer">PT 도안 플레이 보기</button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="pt-3 flex items-center justify-between gap-2 text-white">
                    <button type="button" disabled={safeStepIdx === 0} onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))} className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer"><ChevronLeft className="w-4 h-4" /> 이전 챕터</button>
                    <div className="text-[12.5px] font-bold truncate">STEP {String(safeStepIdx + 1).padStart(2, '0')} · {activeStep?.title}</div>
                    <button type="button" disabled={safeStepIdx >= steps.length - 1} onClick={() => setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1))} className="h-9 px-3.5 rounded-xl bg-[#C47B6A] text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer">다음 챕터 <ChevronRight className="w-4 h-4" /></button>
                  </div>
                </div>

                {/* 우측 도안 PiP 미니 프리뷰 + 챕터 리스트 */}
                <div className={`lg:col-span-4 border-l p-4 flex flex-col gap-4 overflow-y-auto ${ui.chrome} ${ui.border}`}>
                  <div className="h-[220px] rounded-2xl overflow-hidden border border-[#E6DDD3] dark:border-white/10 shrink-0">
                    <BlossomBlueprintCanvas
                      steps={steps} activeStepIdx={safeStepIdx} workflow={workflow} viewMode="2d"
                      renderStyle={renderStyle} showPartNumbers={showPartNumbers} showDimensions={false}
                      visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                      boardW={boardW} boardH={boardH} boardBg="#FFFFFF" boardGrid={false}
                      readOnly logoDataUrl={logoDataUrl} isDark={isDark} craftMeta={cm} studioProfile={studioProfile}
                    />
                  </div>
                  <div className="space-y-2">
                    <span className={`text-[10.5px] font-mono font-bold uppercase ${ui.muted}`}>CHAPTERS · 단계별 챕터</span>
                    {steps.map((st, idx) => (
                      <button key={st.id} type="button" onClick={() => setActiveStepIdx(idx)} className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${idx === safeStepIdx ? 'border-[#C47B6A] bg-[#C47B6A]/10' : `${ui.panel} ${ui.border}`}`}>
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="font-bold text-[#C47B6A] dark:text-[#E0A494]">STEP {String(idx + 1).padStart(2, '0')}</span>
                          <span className={ui.muted}>{st.duration || '15분'}</span>
                        </div>
                        <div className="text-[12.5px] font-bold mt-0.5">{st.title}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* PT 슬라이드 발표 모드 (대형 도안 + 형광펜 판서 오버레이 + 단계 가이드) */
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                <div className="lg:col-span-7 flex flex-col justify-between overflow-hidden relative">
                  <div className="flex-1 min-h-0 relative">
                    <BlossomBlueprintCanvas
                      steps={steps} activeStepIdx={safeStepIdx} workflow={workflow} viewMode={viewMode}
                      renderStyle={renderStyle} showPartNumbers={showPartNumbers} showDimensions={showDimensions}
                      visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                      explodePct={explodePct} boardW={boardW} boardH={boardH}
                      boardBg={activeProject?.boardBg || '#FFFFFF'} boardGrid={false}
                      animTriggerKey={animTriggerKey} readOnly logoDataUrl={logoDataUrl}
                      orbitTilt={orbitTilt} orbitYaw={orbitYaw} onOrbitChange={(t, y) => { setOrbitTilt(t); setOrbitYaw(y); }}
                      isDark={isDark} craftMeta={cm}
                    />
                    {/* 라이브 형광펜 판서 오버레이 */}
                    {presentPenOn && (
                      <svg
                        viewBox="0 0 1000 1000"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full z-20 cursor-crosshair"
                        onPointerDown={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          const x = ((e.clientX - r.left) / r.width) * 1000, y = ((e.clientY - r.top) / r.height) * 1000;
                          presentDrawingRef.current = true;
                          setPresentStrokes((prev) => [...prev, [{ x, y }]]);
                        }}
                        onPointerMove={(e) => {
                          if (!presentDrawingRef.current) return;
                          const r = e.currentTarget.getBoundingClientRect();
                          const x = ((e.clientX - r.left) / r.width) * 1000, y = ((e.clientY - r.top) / r.height) * 1000;
                          setPresentStrokes((prev) => prev.map((st, idx) => (idx === prev.length - 1 ? [...st, { x, y }] : st)));
                        }}
                        onPointerUp={() => { presentDrawingRef.current = false; }}
                      >
                        {presentStrokes.map((pts, i) => (
                          <polyline key={i} points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" stroke="#E11D48" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.82" />
                        ))}
                      </svg>
                    )}
                  </div>
                  <div className={`px-4 py-2.5 border-t flex items-center justify-between gap-2 ${ui.chrome} ${ui.border}`}>
                    <button type="button" disabled={safeStepIdx === 0} onClick={() => { setIsAutoPlaying(false); setActiveStepIdx((i) => Math.max(0, i - 1)); setAnimTriggerKey((k) => k + 1); }} className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer ${ui.btn}`}><ChevronLeft className="w-4 h-4" /> 이전</button>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-sb">
                      {steps.map((st, idx) => <button key={st.id} type="button" onClick={() => { setIsAutoPlaying(false); setActiveStepIdx(idx); setAnimTriggerKey((k) => k + 1); }} className={`h-[30px] px-3 rounded-xl text-[11px] font-mono font-bold border cursor-pointer shrink-0 ${idx === safeStepIdx ? ui.btnActive : ui.btn}`}>{String(idx + 1).padStart(2, '0')}</button>)}
                    </div>
                    <button type="button" disabled={safeStepIdx >= steps.length - 1} onClick={() => { setIsAutoPlaying(false); setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1)); setAnimTriggerKey((k) => k + 1); }} className={`h-9 px-3.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer ${ui.btnActive}`}>다음 <ChevronRight className="w-4 h-4" /></button>
                  </div>
                </div>

                <div className={`lg:col-span-5 border-t lg:border-t-0 lg:border-l p-5 sm:p-7 overflow-y-auto space-y-5 ${ui.chrome} ${ui.border}`}>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className={`px-2.5 py-0.5 rounded-full font-extrabold ${ui.btnActive}`}>STEP {String(safeStepIdx + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}</span>
                      {activeStep?.duration && <span className={ui.muted}>{activeStep.duration}</span>}
                    </div>
                    <h2 className="text-[21px] font-extrabold leading-snug break-keep">{activeStep?.title}</h2>
                    {activeStep?.materials && <p className={`text-[12.5px] ${ui.muted}`}>준비 소재 · {activeStep.materials}</p>}
                  </div>
                  <div className={`pt-4 border-t space-y-2 ${ui.border}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] font-mono font-bold uppercase block ${ui.muted}`}>PROCESS · 제작 방법</span>
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspaceMode('studio');
                          setRightDrawerOpen(true);
                          setRightPanelW(292);
                          setRightSubTab('guide');
                        }}
                        className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}
                      >
                        <PenTool className="w-3 h-3" /> 이 단계 설명·영상 바로 입력
                      </button>
                    </div>
                    <p className="text-[14.5px] leading-[1.85] whitespace-pre-line break-keep">{activeStep?.description || '위 [이 단계 설명·영상 바로 입력] 버튼을 눌러 제작 방법을 적으면 이 대형 화면에 바로 표시됩니다.'}</p>
                  </div>
                  {hasStepVideo && (
                    <div className={`pt-4 border-t space-y-2 ${ui.border}`}>
                      <span className={`text-[10px] font-mono font-bold uppercase flex items-center gap-1.5 ${ui.muted}`}><Video className="w-3.5 h-3.5" /> 이 구간 제작 샘플 영상</span>
                      <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                        {stepLocalVideoSrc ? <video key={stepLocalVideoSrc} src={stepLocalVideoSrc} controls playsInline className="w-full h-full object-contain" /> : stepYoutubeEmbed ? <iframe src={stepYoutubeEmbed} title="샘플 영상" className="w-full h-full border-0" allowFullScreen /> : <video key={stepDirectMp4} src={stepDirectMp4} controls playsInline className="w-full h-full object-contain" />}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* =====================================================================
            모드 1: 도안 디자인 스튜디오 Pro v6.0 (스타일리쉬 & 스포티)
        ===================================================================== */}
        {workspaceMode === 'studio' && (
          <>
            <header className={`shrink-0 border-b ${ui.chrome} ${ui.border}`}>
              {layoutClass === 'mobile' ? (
                <div className="h-12 px-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <button type="button" onClick={() => setWorkspaceMode('home')} className={`w-[34px] h-[34px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${ui.btn}`}><Home className="w-4 h-4" /></button>
                    <select value={activeProject?.id || ''} onChange={(e) => { setActiveProjectByCat((p) => ({ ...p, [activeCategory]: e.target.value })); setActiveStepIdx(0); setSelectedElIds([]); }} className={`flex-1 min-w-0 h-[34px] px-2.5 rounded-xl border text-[12.5px] font-bold outline-none truncate ${ui.input}`}>
                      {categoryProjects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => setViewMode((v) => (v === '2d' ? '3d' : '2d'))} className={`h-[34px] px-2.5 rounded-xl border text-[12px] font-bold cursor-pointer ${viewMode !== '2d' ? ui.btnActive : ui.btn}`}>
                      {viewMode === '2d' ? '3D' : '2D'}
                    </button>
                    <button type="button" onClick={handleSaveCurrentToLocalFolder} className={`h-[34px] px-3 rounded-xl text-[12px] font-bold cursor-pointer ${ui.btnActive}`}>저장</button>
                  </div>
                </div>
              ) : (
                <>
                  {/* 1단: 상용 마스터 헤더 (여유 있는 h-9 버튼 · 현재 공방 시그니처 배지) */}
                  <div className="min-h-[54px] px-4 py-2 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button type="button" onClick={() => logoInputRef.current?.click()} className="flex items-center py-0.5 hover:opacity-80 cursor-pointer shrink-0">
                        {logoDataUrl ? <img src={logoDataUrl} alt="블라썸토퍼" className="h-[26px] max-w-[132px] object-contain" /> : <BlossomDefaultLogo dark={isDark} size="sm" />}
                      </button>
                      <div
                        style={{ backgroundColor: 'var(--craft-soft)', color: 'var(--craft-accent)' }}
                        className="hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-mono font-extrabold tracking-wide shrink-0"
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--craft-accent)' }} />
                        <span>{studioProfile.studioCode}</span>
                      </div>
                      <button type="button" onClick={toggleEasyMode} className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${easyMode ? 'bg-[#7A9480]/15 border-[#7A9480]/35 text-[#49644F] dark:text-[#A9C2AE]' : ui.btn}`}>
                        <HelpCircle className="w-3.5 h-3.5" /> <span>{easyMode ? '쉬운 모드' : '프로 모드'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button type="button" onClick={() => setCutoutModalOpen(true)} className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${ui.btn}`}>
                        <Scissors className="w-3.5 h-3.5" style={{ color: 'var(--craft-accent)' }} /> <span>사진 누끼</span>
                      </button>
                      <button type="button" onClick={() => traceUploadInputRef.current?.click()} className={`h-9 px-4 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnAccent}`}>
                        <ScanLine className="w-3.5 h-3.5" /> <span>스케치·PDF 벡터인식</span>
                      </button>
                      <button type="button" onClick={() => setWorkspaceMode('social')} className={`hidden sm:inline-flex h-9 px-3.5 rounded-xl border text-[12px] font-bold items-center gap-1.5 cursor-pointer ${ui.btn}`}>
                        <LayoutTemplate className="w-3.5 h-3.5" style={{ color: 'var(--craft-accent)' }} /> <span>홍보물</span>
                      </button>
                      <button type="button" onClick={() => setPrintModalOpen(true)} className={`h-9 px-4 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                        <Printer className="w-3.5 h-3.5" /> <span>A4 PDF·인쇄</span>
                      </button>
                      <button type="button" onClick={handleSaveCurrentToLocalFolder} className={`hidden sm:inline-flex h-9 px-3.5 rounded-xl border text-[12px] font-bold items-center gap-1.5 cursor-pointer ${ui.btn}`}><Save className="w-3.5 h-3.5" /> <span>저장</span></button>
                      <div className={`flex items-center gap-1 pl-1.5 border-l ${ui.border}`}>
                        <button
                          type="button"
                          onClick={() => {
                            if (!leftDrawerOpen) { setLeftDrawerOpen(true); setLeftPanelW(258); }
                            else if (leftPanelW > 112) setLeftPanelW(54);
                            else setLeftPanelW(258);
                          }}
                          title="좌측 패널 확장 / 축소"
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${leftDrawerOpen && leftPanelW > 112 ? ui.btnActive : ui.btn}`}
                        >
                          <PanelLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!rightDrawerOpen) { setRightDrawerOpen(true); setRightPanelW(292); }
                            else if (rightPanelW > 112) setRightPanelW(54);
                            else setRightPanelW(292);
                          }}
                          title="우측 패널 확장 / 축소"
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${rightDrawerOpen && rightPanelW > 112 ? ui.btnActive : ui.btn}`}
                        >
                          <PanelRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 2단: 7대 공방 독립 스튜디오 스위처 (품목별 고유 시그니처 컬러 점 + 활성 톤) */}
                  <div className={`min-h-[46px] px-4 py-1.5 border-t flex items-center justify-between gap-3 overflow-x-auto no-sb ${ui.border}`}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {CRAFT_CATEGORIES.map((cat) => {
                        const cnt = projects.filter((p) => p.category === cat.id).length;
                        const cp = getCraftStudioProfile(cat.id);
                        const isAct = activeCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setActiveCategory(cat.id)}
                            style={isAct ? { backgroundColor: cp.accent, borderColor: cp.accent, color: '#FFFFFF' } : undefined}
                            className={`h-[34px] px-3.5 rounded-xl text-[12px] font-bold whitespace-nowrap border inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                              isAct ? 'shadow-sm' : ui.btn
                            }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: isAct ? '#FFFFFF' : cp.accent }}
                            />
                            <span>{cat.label}</span>
                            <span className="opacity-70 font-mono text-[10.5px]">{cnt}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <select value={activeProject?.id || ''} onChange={(e) => { setActiveProjectByCat((p) => ({ ...p, [activeCategory]: e.target.value })); setActiveStepIdx(0); setSelectedElIds([]); }} className={`h-[34px] px-3 rounded-xl border text-[12px] font-bold outline-none max-w-[180px] sm:max-w-[235px] truncate ${ui.input}`}>
                        {categoryProjects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                      </select>
                      <button type="button" onClick={handleCreateBlankProject} className={`h-[34px] px-3.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${ui.btnActive}`}><Plus className="w-3.5 h-3.5" /> 새 도안</button>
                      {categoryProjects.length > 1 && <button type="button" onClick={handleDeleteCurrentProject} className={`w-[34px] h-[34px] rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><Trash2 className="w-3.5 h-3.5" /></button>}
                    </div>
                  </div>
                </>
              )}
            </header>

            <div className="flex-1 min-h-0 flex overflow-hidden relative">
              {/* 드로잉 툴 레일 */}
              {layoutClass !== 'mobile' && (
                <nav style={{ width: `${railWidthPx}px` }} className={`shrink-0 border-r flex flex-col items-center py-1.5 gap-1 overflow-y-auto no-sb ${ui.rail} ${ui.border}`}>
                  {proTools.map((tl) => {
                    const IC = tl.icon;
                    const isAct = activeTool === tl.id;
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        onClick={() => { setActiveTool(tl.id); if (viewMode !== '2d') setViewMode('2d'); if (tl.id === 'shape') setLeftSubTab('shapes'); }}
                        title={tl.label}
                        className={`${easyMode ? 'w-[50px] py-1.5 flex-col gap-0.5' : 'w-8 h-8 justify-center'} rounded-xl flex items-center relative cursor-pointer transition-all ${
                          isAct ? ui.btnActive : `hover:bg-[#C47B6A]/[0.08] ${ui.muted}`
                        }`}
                      >
                        <IC className="w-4 h-4" />
                        {easyMode ? <span className="text-[9.5px] font-bold leading-none">{tl.short}</span> : <span className="absolute bottom-0.5 right-0.5 text-[7px] font-mono opacity-60">{tl.key}</span>}
                      </button>
                    );
                  })}
                </nav>
              )}

              {/* 좌측 능동형 리사이징 디자인 패널 (좁히면 54px 아이콘 레일로 자동 전환!) */}
              {showLeftDrawer && (
                <>
                <aside
                  style={
                    layoutClass === 'mobile'
                      ? undefined
                      : layoutClass === 'tablet'
                      ? { left: `${railWidthPx}px`, width: `${leftPanelW <= 112 ? 54 : leftPanelW}px` }
                      : { width: `${leftPanelW <= 112 ? 54 : leftPanelW}px` }
                  }
                  className={`${layoutClass === 'mobile' ? 'flex w-full' : layoutClass === 'tablet' ? 'absolute top-0 bottom-0 z-30 shadow-2xl flex' : 'flex shrink-0'} border-r flex-col overflow-hidden transition-[width] duration-75 ${ui.chrome} ${ui.border}`}
                >
                  {layoutClass !== 'mobile' && leftPanelW <= 112 ? (
                    <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                      {[
                        { id: 'color', label: '색상·펜', ic: Palette },
                        { id: 'shapes', label: '도형 20', ic: Shapes },
                        { id: 'material', label: '재질·선', ic: Layers },
                        { id: 'import', label: '인식·업로드', ic: ScanLine }
                      ].map((t) => {
                        const IC = t.ic;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            title={`${t.label} 펼치기`}
                            onClick={() => { setLeftSubTab(t.id); setLeftPanelW(252); }}
                            className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer ${leftSubTab === t.id ? ui.btnActive : ui.btn}`}
                          >
                            <IC className="w-4 h-4" />
                            <span className="text-[8.5px] font-bold leading-none">{t.label.slice(0, 2)}</span>
                          </button>
                        );
                      })}
                      <button type="button" onClick={() => setLeftPanelW(252)} title="패널 펼치기" className={`mt-auto w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                  <>
                  <div className={`shrink-0 h-10 px-1.5 border-b grid grid-cols-4 gap-1 items-center ${ui.border}`}>
                    {[{ id: 'color', label: '색상·펜' }, { id: 'shapes', label: '도형·템플릿' }, { id: 'material', label: studioProfile.materialTabLabel || '재질·선' }, { id: 'import', label: '인식·자료' }].map((t) => (
                      <button key={t.id} type="button" onClick={() => setLeftSubTab(t.id)} className={`h-8 rounded-xl text-[11px] font-bold cursor-pointer truncate px-1 ${leftSubTab === t.id ? ui.btnActive : ui.muted}`}>{t.label}</button>
                    ))}
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3.5">
                    {layoutClass === 'mobile' && (
                      <div className="grid grid-cols-5 gap-1 pb-2 border-b border-[#E6DDD3] dark:border-white/10">
                        {proTools.slice(0, 10).map((tl) => {
                          const IC = tl.icon;
                          return <button key={tl.id} type="button" onClick={() => { setActiveTool(tl.id); setViewMode('2d'); setMobileTab('canvas'); }} className={`h-11 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold cursor-pointer ${activeTool === tl.id ? ui.btnActive : ui.btn}`}><IC className="w-3.5 h-3.5" /><span>{tl.short}</span></button>;
                        })}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px] font-mono">
                        <span className={ui.muted}>{catMeta.label} · {boardW}×{boardH}mm</span>
                        <button type="button" onClick={() => { setCustomBoardW(String(boardW)); setCustomBoardH(String(boardH)); setResizeTargetW(String(materialSummary.artW || '')); setResizeModalOpen(true); }} className="text-[#C47B6A] dark:text-[#E0A494] font-bold inline-flex items-center gap-0.5 cursor-pointer hover:underline"><Maximize2 className="w-2.5 h-2.5" /> 리사이징</button>
                      </div>
                      <input type="text" value={activeProject?.title || ''} onChange={(e) => commitProject({ title: e.target.value }, false)} className={`w-full h-8 px-2.5 rounded-xl border text-[12px] font-bold outline-none ${ui.input}`} />
                      <div className="grid grid-cols-2 gap-1">
                        <select value={`${boardW}x${boardH}`} onChange={(e) => { const f = BOARD_SIZE_PRESETS.find((b) => `${b.w}x${b.h}` === e.target.value); if (f) commitProject({ boardW: f.w, boardH: f.h }, false); }} className={`h-7 px-1.5 rounded-lg border text-[10px] font-mono outline-none ${ui.input}`}>{BOARD_SIZE_PRESETS.map((b) => <option key={b.id} value={`${b.w}x${b.h}`}>{b.label}</option>)}</select>
                        <select value={snapMm} onChange={(e) => setSnapMm(Number(e.target.value))} className={`h-7 px-1.5 rounded-lg border text-[10px] font-mono outline-none ${ui.input}`}><option value={0}>자유 이동</option><option value={0.5}>0.5mm</option><option value={1}>1.0mm</option><option value={2.5}>2.5mm</option></select>
                      </div>
                    </div>

                    {leftSubTab === 'color' && (
                      <div className={`pt-2.5 border-t space-y-3 ${ui.border}`}>
                        <BlossomColorStudio
                          color={activeColor}
                          onChange={(hex) => { setActiveColor(hex); if (selectedElIds.length > 0) handleApplyColorToSelectedMulti(hex); }}
                          gradientEnabled={activeGradient.enabled} gradientColor2={activeGradient.color2} gradientAngle={activeGradient.angle}
                          onGradientChange={(g) => setActiveGradient(g)}
                          presetSwatches={MATERIAL_PALETTES[activeMaterial] || MATERIAL_PALETTES.solid}
                          isDark={isDark}
                        />
                        <div className={`pt-2.5 border-t space-y-2 ${ui.border}`}>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="space-y-1"><span className={`text-[10px] font-mono flex justify-between ${ui.muted}`}><span>{studioProfile.strokeLabel}</span><span>{activeStrokeWidth}mm</span></span><input type="range" min={0.3} max={8.0} step={0.1} value={activeStrokeWidth} onChange={(e) => setActiveStrokeWidth(Number(e.target.value))} className="w-full" /></label>
                            <label className="space-y-1"><span className={`text-[10px] font-mono flex justify-between ${ui.muted}`}><span>투명도</span><span>{Math.round(activeOpacity * 100)}%</span></span><input type="range" min={15} max={100} value={Math.round(activeOpacity * 100)} onChange={(e) => setActiveOpacity(Number(e.target.value) / 100)} className="w-full" /></label>
                          </div>
                          <label className={`h-[34px] px-3 rounded-xl border flex items-center justify-between text-[11px] font-semibold cursor-pointer ${ui.btn}`}><span>{studioProfile.strokeColorLabel}</span><input type="color" value={activeStrokeColor} onChange={(e) => setActiveStrokeColor(e.target.value)} className="w-5 h-5 bg-transparent border-0 cursor-pointer" /></label>
                        </div>
                      </div>
                    )}

                    {leftSubTab === 'shapes' && (
                      <div className={`pt-2.5 border-t space-y-3 ${ui.border}`}>
                        <div className="space-y-1.5">
                          <span className={`text-[10px] font-mono font-bold uppercase block ${ui.muted}`}>{catMeta.label} 실전 1클릭 도안</span>
                          <div className="space-y-1.5">
                            {(studioProfile.starters || []).filter((st) => st.id !== 'trace' && st.id !== 'shape').map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => handleLoadStarterPreset(st.id)}
                                className={`w-full px-3 py-2 rounded-xl border text-left cursor-pointer transition-all ${ui.panel} ${ui.border} hover:border-[var(--craft-accent)]`}
                              >
                                <div className="text-[11.5px] font-extrabold" style={{ color: 'var(--craft-accent)' }}>{st.label}</div>
                                {st.sub && <div className={`text-[10px] mt-0.5 ${ui.muted}`}>{st.sub}</div>}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
                          <span className={`text-[10px] font-mono font-bold uppercase block ${ui.muted}`}>순수 벡터 도형</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {CRAFT_SHAPES.filter((s) => s.groups.includes(workflow)).map((sh) => (
                              <button key={sh.id} type="button" onClick={() => { setActiveShapeId(sh.id); setActiveTool('shape'); if (viewMode !== '2d') setViewMode('2d'); }} className={`h-[34px] px-2.5 rounded-xl border text-[11px] font-bold text-left truncate cursor-pointer ${activeTool === 'shape' && activeShapeId === sh.id ? ui.btnActive : ui.btn}`}>{sh.label}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {leftSubTab === 'material' && (
                      <div className={`pt-2.5 border-t space-y-3 ${ui.border}`}>
                        <div className="space-y-1">
                          <span className={`text-[10px] font-bold block ${ui.muted}`}>{catMeta.label} 선 역할</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {activeLineRoles.map((rm) => (
                              <button key={rm.id} type="button" onClick={() => setActiveLineRole(rm.id)} className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${activeLineRole === rm.id ? ui.btnActive : ui.btn}`}>{rm.label}</button>
                            ))}
                          </div>
                        </div>
                        <div className={`pt-2.5 border-t space-y-2 ${ui.border}`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[10px] font-bold ${ui.muted}`}>{catMeta.label} 재질표</span>
                            <button type="button" onClick={() => customTexInputRef.current?.click()} className="text-[10.5px] font-extrabold text-[#C47B6A] dark:text-[#E0A494] inline-flex items-center gap-1 cursor-pointer hover:underline"><Camera className="w-3 h-3" /> 내 종이 사진</button>
                          </div>
                          <select value={activeMaterial} onChange={(e) => { const mId = e.target.value; setActiveMaterial(mId); const meta = ALL_MATERIALS.find((m) => m.id === mId); if (meta) setActiveOpacity(meta.defaultOpacity); }} className={`w-full h-[34px] px-2.5 rounded-xl border text-[11px] font-bold outline-none ${ui.input}`}>
                            {workflowMaterials.map((m) => <option key={m.id} value={m.id}>[{m.group}] {m.label} ({m.gsm})</option>)}
                            {customTextures.length > 0 && <optgroup label="내 촬영 재질">{customTextures.map((ct) => <option key={ct.id} value={`custom_${ct.id}`}>[내 사진] {ct.name}</option>)}</optgroup>}
                          </select>
                          {customTextures.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {customTextures.map((ct) => {
                                const mId = `custom_${ct.id}`;
                                return (
                                  <div key={ct.id} className="relative group">
                                    <button type="button" onClick={() => { setActiveMaterial(mId); if (primarySelId) handleUpdateElement(primarySelId, { material: mId, fillMaterial: mId, partSpec: `내 재질: ${ct.name}` }, true); }} className={`w-8 h-8 rounded-lg border overflow-hidden cursor-pointer ${activeMaterial === mId ? 'ring-2 ring-[#C47B6A]' : ui.border}`}><img src={ct.src} alt={ct.name} className="w-full h-full object-cover" /></button>
                                    <button type="button" onClick={() => setCustomTextures((p) => p.filter((x) => x.id !== ct.id))} className="absolute -top-1 -right-1 hidden group-hover:flex w-3.5 h-3.5 rounded-full bg-slate-900 text-white items-center justify-center cursor-pointer"><X className="w-2.5 h-2.5" /></button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {leftSubTab === 'import' && (
                      <div className={`pt-2.5 border-t space-y-2.5 ${ui.border}`}>
                        <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel} ${ui.border}`}>
                          <div className="text-[11.5px] font-extrabold flex items-center gap-1.5 text-[#C47B6A] dark:text-[#E0A494]"><Scissors className="w-4 h-4" /> 포토샵급 누끼 따기 & 실측 배치</div>
                          <p className={`text-[10.5px] leading-relaxed ${ui.muted}`}>사진 배경 제거·마술봉·지우개·모양마스크 후 실측 mm 배치와 커팅 오프셋선까지 자동 생성합니다.</p>
                          <button type="button" onClick={() => setCutoutModalOpen(true)} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAccent}`}><Scissors className="w-3.5 h-3.5" /> 사진 누끼 스튜디오 열기</button>
                        </div>
                        <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel} ${ui.border}`}>
                          <div className="text-[11.5px] font-extrabold flex items-center gap-1.5 text-[#C47B6A] dark:text-[#E0A494]"><ScanLine className="w-4 h-4" /> v6.0 99% 고정밀 벡터 인식</div>
                          <p className={`text-[10.5px] leading-relaxed ${ui.muted}`}>선화·스케치·PDF를 올리면 원본 선 그대로 복원하고, 채색 파트까지 자동 분리합니다.</p>
                          <button type="button" onClick={() => traceUploadInputRef.current?.click()} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><ScanLine className="w-3.5 h-3.5" /> 스케치·도안·PDF 올리기</button>
                        </div>
                        <button type="button" onClick={() => svgImportInputRef.current?.click()} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><FileCode2 className="w-3.5 h-3.5" /> Illustrator SVG 불러오기</button>
                        <button type="button" onClick={() => underlayInputRef.current?.click()} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><ImagePlus className="w-3.5 h-3.5" /> 따라 그리기 밑그림</button>
                        {activeProject?.underlayImage && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]"><span className={ui.muted}>밑그림 {Math.round((activeProject.underlayOpacity ?? 0.35) * 100)}%</span><button type="button" onClick={() => commitProject({ underlayImage: '' }, false)} className="underline cursor-pointer">제거</button></div>
                            <input type="range" min={10} max={85} value={Math.round((activeProject.underlayOpacity ?? 0.35) * 100)} onChange={(e) => commitProject({ underlayOpacity: Number(e.target.value) / 100 }, false)} className="w-full accent-[#C47B6A]" />
                          </div>
                        )}
                        <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
                          <div className="flex items-center justify-between text-[10px]"><span className={ui.muted}>사진 2.5D/3D 자동 분리</span><div className="flex gap-1">{[2, 3, 4, 5].map((cnt) => <button key={cnt} type="button" onClick={() => setSampleSplitCount(cnt)} className={`w-[22px] h-[22px] rounded-lg text-[9.5px] font-mono font-bold border cursor-pointer ${sampleSplitCount === cnt ? ui.btnActive : ui.btn}`}>{cnt}</button>)}</div></div>
                          <button type="button" disabled={isSplittingSample} onClick={() => sampleSplitInputRef.current?.click()} className={`w-full h-8 rounded-xl text-[10.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${ui.btnAccent}`}><Layers className="w-3.5 h-3.5" /> {isSplittingSample ? '분리 중...' : '완성 사진 3D 층 분리'}</button>
                        </div>
                        <div className={`pt-2.5 border-t space-y-1.5 ${ui.border}`}>
                          <div className="flex items-center justify-between text-[10px]"><span className={ui.muted}>악세사리 PNG ({accessories.length})</span><button type="button" onClick={() => accessoryInputRef.current?.click()} className="text-[#C47B6A] dark:text-[#E0A494] font-bold cursor-pointer">+ 올리기</button></div>
                          {accessories.length > 0 && (
                            <div className="grid grid-cols-3 gap-1">
                              {accessories.map((acc) => (
                                <div key={acc.id} className={`relative group rounded-lg border p-1 aspect-square flex items-center justify-center ${ui.panel} ${ui.border}`}>
                                  <button type="button" onClick={() => { handleAddElements([{ id: mkBlossomId('png'), type: 'png', lineRole: 'print', name: acc.name, partNo: '', partSpec: '악세사리 PNG', src: acc.src, x: Number((boardW * 0.36).toFixed(1)), y: Number((boardH * 0.3).toFixed(1)), w: 42, h: 42, opacity: 1, rotate: 0, flipX: false, tintHue: 0, tintSat: 100, tintBright: 100 }]); setActiveTool('select'); }} className="w-full h-full flex items-center justify-center cursor-pointer"><img src={acc.src} alt={acc.name} className="max-w-full max-h-full object-contain" /></button>
                                  <button type="button" onClick={() => setAccessories((p) => p.filter((x) => x.id !== acc.id))} className="absolute -top-1 -right-1 hidden group-hover:flex w-4 h-4 rounded-full bg-slate-900 text-white items-center justify-center cursor-pointer"><X className="w-2.5 h-2.5" /></button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  </>
                  )}
                </aside>
                {layoutClass !== 'mobile' && (
                  <div
                    role="separator"
                    title="좌우로 드래그해 캔버스/패널 폭 조절 (더블클릭: 아이콘 축소/복원)"
                    onDoubleClick={() => setLeftPanelW((w) => (w <= 112 ? 252 : 54))}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      panelResizeRef.current = { side: 'left', startX: e.clientX, startW: leftPanelW };
                      document.body.style.cursor = 'col-resize';
                    }}
                    className={`w-1.5 shrink-0 cursor-col-resize hover:bg-[#C47B6A]/45 active:bg-[#C47B6A]/70 transition-colors z-20 ${isDark ? 'bg-white/[0.03]' : 'bg-[#E6DDD3]/60'}`}
                  />
                )}
                </>
              )}

              {/* 중앙 캔버스 영역 */}
              {showCanvas && (
                <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
                  {/* 3단: 상용 캔버스 컨트롤 리본 (단일 행 · 여유 있는 h-[34px] 버튼) */}
                  <div className={`shrink-0 min-h-[44px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.chrome} ${ui.border}`}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" disabled={!undoStack.length} onClick={handleUndo} className={`w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`} title="되돌리기"><RotateCcw className="w-3.5 h-3.5" /></button>
                      <button type="button" disabled={!redoStack.length} onClick={handleRedo} className={`w-8 h-8 rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer ${ui.btn}`} title="다시실행"><RotateCw className="w-3.5 h-3.5" /></button>
                      {layoutClass !== 'mobile' && (
                        <>
                          <span className={`w-px h-[18px] mx-0.5 ${isDark ? 'bg-white/10' : 'bg-[#E2D9CE]'}`} />
                          <div className={`flex items-center p-0.5 rounded-xl border ${ui.panel} ${ui.border}`}>
                            {['2d', '2.5d', '3d'].map((vm) => (
                              <button key={vm} type="button" onClick={() => setViewMode(vm)} className={`h-7 px-2.5 rounded-lg text-[11.5px] font-bold uppercase cursor-pointer transition-colors ${viewMode === vm ? ui.btnActive : ui.muted}`}>{vm}</button>
                            ))}
                          </div>
                        </>
                      )}
                      <span className={`w-px h-[18px] mx-0.5 ${isDark ? 'bg-white/10' : 'bg-[#E2D9CE]'}`} />
                      <div className="flex items-center gap-1">
                        {renderStyleOptions.map((rs) => (
                          <button key={rs.id} type="button" onClick={() => { setRenderStyle(rs.id); if (viewMode !== '2d') setViewMode('2d'); }} className={`h-8 px-3 rounded-xl border text-[12px] font-bold whitespace-nowrap cursor-pointer ${renderStyle === rs.id ? ui.btnAccent : ui.btn}`}>{rs.label}</button>
                        ))}
                      </div>
                    </div>

                    {layoutClass !== 'mobile' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {viewMode === '2d' ? (
                          <>
                            <select value={mirrorMode} onChange={(e) => setMirrorMode(e.target.value)} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none cursor-pointer ${mirrorMode !== 'none' ? ui.btnActive : ui.input}`}>
                              {MIRROR_MODES.map((mm) => <option key={mm.id} value={mm.id}>{mm.label}</option>)}
                            </select>
                            <div className={`flex items-center rounded-xl border overflow-hidden ${ui.border}`}>
                              <button type="button" onClick={() => setZoom((z) => Number(Math.max(0.35, z - 0.15).toFixed(2)))} className={`w-[30px] h-8 flex items-center justify-center cursor-pointer ${ui.btn} border-0 rounded-none`}><ZoomOut className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className={`h-8 px-2 text-[11px] font-mono font-bold cursor-pointer ${ui.btn} border-0 border-x ${ui.border} rounded-none`}>{Math.round(zoom * 100)}%</button>
                              <button type="button" onClick={() => setZoom((z) => Number(Math.min(4, z + 0.15).toFixed(2)))} className={`w-[30px] h-8 flex items-center justify-center cursor-pointer ${ui.btn} border-0 rounded-none`}><ZoomIn className="w-3.5 h-3.5" /></button>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11.5px]">
                            <button type="button" onClick={() => setExplodePct(0)} className={`h-8 px-2.5 rounded-xl border font-bold cursor-pointer ${explodePct === 0 ? ui.btnActive : ui.btn}`}>합치기</button>
                            <input type="range" min={0} max={100} value={explodePct} onChange={(e) => setExplodePct(Number(e.target.value))} className="w-24" />
                            <button type="button" onClick={() => setExplodePct(100)} className={`h-8 px-2.5 rounded-xl border font-bold cursor-pointer ${explodePct === 100 ? ui.btnActive : ui.btn}`}>분리</button>
                          </div>
                        )}
                        <button type="button" onClick={() => setShowDimensions((v) => !v)} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${showDimensions ? ui.btnActive : ui.btn}`}><Ruler className="w-3.5 h-3.5" /> 치수</button>
                        <button type="button" onClick={() => setShowPartNumbers((v) => !v)} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${showPartNumbers ? ui.btnActive : ui.btn}`}><Hash className="w-3.5 h-3.5" /> 번호</button>
                        <button type="button" onClick={() => commitProject({ boardGrid: !activeProject?.boardGrid }, false)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${activeProject?.boardGrid !== false ? ui.btnActive : ui.btn}`} title="모눈 격자"><Grid className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>

                  {/* 4단: 도구·공방별 스마트 컨텍스트 리본 (한 줄로 깔끔하게 전환) */}
                  {viewMode === '2d' && layoutClass !== 'mobile' && (
                    selectedElIds.length > 1 ? (
                      <div className={`shrink-0 min-h-[42px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11.5px] ${ui.panel} ${ui.border}`}>
                        <span className="font-extrabold shrink-0" style={{ color: 'var(--craft-accent)' }}>다중 선택 {selectedElIds.length}개</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {[
                            { m: 'left', l: '좌정렬' }, { m: 'centerH', l: '수평중앙' }, { m: 'right', l: '우정렬' },
                            { m: 'top', l: '상정렬' }, { m: 'centerV', l: '수직중앙' }, { m: 'bottom', l: '하정렬' },
                            ...(selectedElIds.length >= 3 ? [{ m: 'distH', l: '가로균등' }, { m: 'distV', l: '세로균등' }] : [])
                          ].map((al) => (
                            <button key={al.m} type="button" onClick={() => handleIllustratorAlign(al.m)} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>{al.l}</button>
                          ))}
                          <span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-white/15' : 'bg-[#D8CDC2]'}`} />
                          <button type="button" onClick={() => handleRunPathfinder('subtract')} className={`h-[30px] px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnAccent}`}>빼기(구멍)</button>
                          <button type="button" onClick={() => handleRunPathfinder('unite')} className={`h-[30px] px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>합치기</button>
                          <button type="button" onClick={() => handleApplyColorToSelectedMulti(activeColor)} className={`h-[30px] px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>색상 통일</button>
                          <button type="button" onClick={handleDeleteSelectedMulti} className="h-[30px] px-3 rounded-lg bg-[#B5525C] text-white text-[11px] font-bold cursor-pointer">삭제</button>
                          <button type="button" onClick={() => setSelectedElIds([])} className={`h-[30px] px-2.5 rounded-lg border text-[11px] cursor-pointer ${ui.btn}`}>해제</button>
                        </div>
                      </div>
                    ) : activeTool === 'node_edit' ? (
                      <div className={`shrink-0 min-h-[42px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {[
                            { id: 'move', l: '점·핸들 이동' },
                            { id: 'add', l: '점 추가 (+ 선 클릭)' },
                            { id: 'delete', l: '점 삭제 (- 점 클릭)' },
                            { id: 'smooth', l: '각 ↔ 부드러운 곡선' }
                          ].map((na) => (
                            <button key={na.id} type="button" onClick={() => setNodeEditAction(na.id)} className={`h-[30px] px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${nodeEditAction === na.id ? ui.btnActive : ui.btn}`}>{na.l}</button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {selectedEl && selectedEl.type !== 'path' && ['shape', 'line', 'curve', 'freehand'].includes(selectedEl.type) && (
                            <button type="button" onClick={() => handleConvertSelectedToPath(selectedEl.id)} className={`h-[30px] px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnAccent}`}>선택 도형 → 베지어 변환</button>
                          )}
                          {selectedEl?.type === 'path' && (
                            <button type="button" onClick={() => handleUpdateElement(selectedEl.id, { closed: !selectedEl.closed }, true)} className={`h-[30px] px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>
                              {selectedEl.closed ? '패스 열기' : '패스 닫기'}
                            </button>
                          )}
                        </div>
                      </div>
                    ) : ['line', 'curve', 'pen'].includes(activeTool) ? (
                      <div className={`shrink-0 min-h-[42px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`font-bold ${ui.muted}`}>{studioProfile.strokeLabel} 스타일</span>
                          {[{ id: 'solid', l: '실선 ───' }, { id: 'dashed', l: '파선 - - -' }, { id: 'dotted', l: '점선 ···' }].map((sd) => (
                            <button key={sd.id} type="button" onClick={() => setActiveStrokeDash(sd.id)} className={`h-[30px] px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${activeStrokeDash === sd.id ? ui.btnActive : ui.btn}`}>{sd.l}</button>
                          ))}
                        </div>
                        <span className={`text-[10.5px] font-mono shrink-0 ${ui.muted}`}>Shift 드래그: 15° 직교 스냅 · 실시간 길이/각도 표시</span>
                      </div>
                    ) : activeTool === 'sketch' ? (
                      <div className={`shrink-0 min-h-[42px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11.5px] ${ui.panel} ${ui.border}`}>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {activeBrushes.map((br) => (
                            <button key={br.id} type="button" title={br.desc} onClick={() => { setActiveBrush(br.id); setActiveStrokeWidth(br.defaultWidth); setActiveOpacity(br.opacity); }} className={`h-[30px] px-3 rounded-lg border text-[11.5px] font-bold whitespace-nowrap cursor-pointer ${activeBrush === br.id ? ui.btnActive : ui.btn}`}>{br.label}</button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1">
                            <span className={`font-bold text-[11px] ${ui.muted}`}>보정</span>
                            {[{ v: 0, l: 'OFF' }, { v: 35, l: '약' }, { v: 65, l: '중' }, { v: 90, l: '강' }].map((sp) => (
                              <button key={sp.v} type="button" onClick={() => setBrushStabilizer(sp.v)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${Math.abs(brushStabilizer - sp.v) <= 10 ? ui.btnActive : ui.btn}`}>{sp.l}</button>
                            ))}
                            <span className="font-mono text-[11px] font-bold w-8 text-right">{brushStabilizer}%</span>
                          </div>
                          <span className={`w-px h-4 ${isDark ? 'bg-white/10' : 'bg-[#D8CDC2]'}`} />
                          <label className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${autoVectorPath ? ui.btnAccent : ui.btn}`} title="그리자마자 베지어 앵커 패스로 자동 변환">
                            <input type="checkbox" checked={autoVectorPath} onChange={(e) => setAutoVectorPath(e.target.checked)} />
                            <span>베지어</span>
                          </label>
                          <label className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${quickShapeEnabled ? ui.btnActive : ui.btn}`} title="끝에서 0.45초 멈추면 완벽한 직선·정원 자동 보정">
                            <input type="checkbox" checked={quickShapeEnabled} onChange={(e) => setQuickShapeEnabled(e.target.checked)} />
                            <span>직선·원</span>
                          </label>
                          <label className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${penOnlyDraw ? ui.btnActive : ui.btn}`} title="아이패드 애플펜슬 전용 모드">
                            <input type="checkbox" checked={penOnlyDraw} onChange={(e) => setPenOnlyDraw(e.target.checked)} />
                            <span>펜전용</span>
                          </label>
                        </div>
                      </div>
                    ) : null
                  )}

                  {/* 품목별 전용 제조 파라미터 라이브 워크벤치 바 (각 재료마다 완전 차별화된 컨트롤!) */}
                  {viewMode === '2d' && (
                    activeCategory === 'glass_art' ? (
                      <div className={`shrink-0 min-h-[40px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.chrome} ${ui.border}`}>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-extrabold" style={{ color: 'var(--craft-accent)' }}>납선 규격</span>
                          {[2.0, 3.0, 4.5, 6.0].map((mm) => (
                            <button key={mm} type="button" onClick={() => { commitProject({ craftMeta: { ...cm, leadlineMm: mm } }, false); setActiveStrokeWidth(mm); }} className={`h-7 px-2.5 rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${(Number(cm.leadlineMm) || 3) === mm ? ui.btnActive : ui.btn}`}>{mm}mm</button>
                          ))}
                          <span className={`font-mono text-[11px] ml-1 ${ui.muted}`}>예상 납선 <b className="text-[#1E6B60] dark:text-[#6EE7B7]">{materialSummary.leadlineCm}cm</b></span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {[{ id: 'window', l: '창가 자연광' }, { id: 'wood', l: '우드 테이블' }, { id: 'gallery', l: '다크 갤러리' }].map((env) => (
                            <button key={env.id} type="button" onClick={() => { commitProject({ craftMeta: { ...cm, glassEnv: env.id } }, false); setRenderStyle('realistic'); }} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${(cm.glassEnv || 'window') === env.id && renderStyle === 'realistic' ? ui.btnActive : ui.btn}`}>{env.l}</button>
                          ))}
                          <label className="hidden xl:flex items-center gap-1.5 font-mono text-[10.5px]"><span className={ui.muted}>빛 {cm.lightAngle ?? 32}°</span><input type="range" min={0} max={360} value={cm.lightAngle ?? 32} onChange={(e) => commitProject({ craftMeta: { ...cm, lightAngle: Number(e.target.value) } }, false)} className="w-16" /></label>
                          <button type="button" onClick={() => setWorkspaceMode('glass_pro')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>글라스아트 Pro 열기</button>
                        </div>
                      </div>
                    ) : workflow === 'topper' ? (
                      <div className={`shrink-0 min-h-[40px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.chrome} ${ui.border}`}>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-extrabold" style={{ color: 'var(--craft-accent)' }}>
                            {activeCategory === 'birthday_topper' ? '생일토퍼 · 케이크 1~2호' : activeCategory === 'anniversary_topper' ? '기념일 · 펄·벨럼' : '페이퍼크래프트'}
                          </span>
                          <label className="inline-flex items-center gap-1 text-[11px]">
                            <span className={ui.muted}>폼단차</span>
                            <select value={cm.foamTapeMm || 1.5} onChange={(e) => commitProject({ craftMeta: { ...cm, foamTapeMm: Number(e.target.value) } }, false)} className={`h-7 px-1.5 rounded-lg border font-mono text-[11px] font-bold outline-none ${ui.input}`}>
                              {[1.0, 1.5, 2.0, 3.0].map((v) => <option key={v} value={v}>{v}mm</option>)}
                            </select>
                          </label>
                          <label className="inline-flex items-center gap-1 text-[11px]">
                            <span className={ui.muted}>막대</span>
                            <select value={cm.stickLengthMm || 120} onChange={(e) => commitProject({ craftMeta: { ...cm, stickLengthMm: Number(e.target.value) } }, false)} className={`h-7 px-1.5 rounded-lg border font-mono text-[11px] font-bold outline-none ${ui.input}`}>
                              {[100, 120, 150, 180].map((v) => <option key={v} value={v}>{v}mm</option>)}
                            </select>
                          </label>
                          <span className={`hidden xl:inline font-mono text-[10.5px] ${ui.muted}`}>실측 {materialSummary.artW}×{materialSummary.artH}mm</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={handleCreateTripleTopperOffset} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 1·2·3차 받침</button>
                          <button type="button" onClick={handleAttachTopperStick} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 막대 부착</button>
                          <button type="button" onClick={() => setWorkspaceMode('topper_pro')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>토퍼 Pro 스튜디오</button>
                          {activeCategory === 'birthday_topper' && (
                            <button type="button" onClick={() => handleCraftSpecificAction('add_crown_accent')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>+ 왕관 장식</button>
                          )}
                          {activeCategory === 'anniversary_topper' && (
                            <button type="button" onClick={() => handleCraftSpecificAction('add_leaf_accent')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>+ 보태니컬 잎</button>
                          )}
                        </div>
                      </div>
                    ) : workflow === 'shrinkles' ? (
                      <div className={`shrink-0 min-h-[40px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.chrome} ${ui.border}`}>
                        <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                          <span className="font-sans font-extrabold" style={{ color: 'var(--craft-accent)' }}>열수축 시뮬레이터</span>
                          <span className="font-bold">원판 {materialSummary.artW}×{materialSummary.artH}mm → 완성 {materialSummary.artPostW}×{materialSummary.artPostH}mm</span>
                          {materialSummary.punchWarnings.length > 0 && <span className="px-2 py-0.5 rounded-md bg-[#BE123C] text-white font-sans font-bold text-[10px]">{materialSummary.punchWarnings[0]}</span>}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] shrink-0">
                          <div className="flex items-center gap-1">
                            <span className={ui.muted}>타공</span>
                            {[4, 6, 8].map((pm) => (
                              <button key={pm} type="button" onClick={() => commitProject({ craftMeta: { ...cm, punchMm: pm } }, false)} className={`h-7 px-2 rounded-lg border font-mono text-[10.5px] font-bold cursor-pointer ${(cm.punchMm || 6) === pm ? ui.btnActive : ui.btn}`}>Ø{pm}</button>
                            ))}
                          </div>
                          <button type="button" onClick={() => handleCraftSpecificAction('add_punch_hole')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 타공 배치</button>
                          <label className="hidden xl:flex items-center gap-1.5 font-mono"><span className={ui.muted}>수축 {cm.shrinkPct || 42}%</span><input type="range" min={35} max={50} value={cm.shrinkPct || 42} onChange={(e) => commitProject({ craftMeta: { ...cm, shrinkPct: Number(e.target.value) } }, false)} className="w-16" /></label>
                          <label className="inline-flex items-center gap-1 font-bold cursor-pointer"><input type="checkbox" checked={cm.uvResin !== false} onChange={(e) => commitProject({ craftMeta: { ...cm, uvResin: e.target.checked } }, false)} /><span>UV레진</span></label>
                          <button type="button" onClick={() => setWorkspaceMode('shrink_pro')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnAccent}`}>슈링클스 Pro 열기</button>
                        </div>
                      </div>
                    ) : activeCategory === 'jesmonite' ? (
                      <div className={`shrink-0 min-h-[40px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.chrome} ${ui.border}`}>
                        <div className="flex items-center gap-2.5 font-mono text-[11px] shrink-0">
                          <span className="font-sans font-extrabold" style={{ color: 'var(--craft-accent)' }}>AC100 (2.5:1)</span>
                          <span>파우더 <b>{acBaseG}g</b> : 리퀴드 <b>{acLiquidG}g</b></span>
                          <span className={ui.muted}>안료 {pigmentMaxG}g · 칩 {chipG}g</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="inline-flex items-center gap-1 text-[11px]">
                            <span className={ui.muted}>벽</span>
                            <input type="number" min={5} max={25} value={cm.wallMm || 9} onChange={(e) => commitProject({ craftMeta: { ...cm, wallMm: Number(e.target.value) } }, false)} className={`w-12 h-7 px-1.5 rounded-lg border font-mono text-center outline-none ${ui.input}`} />
                            <span className={ui.muted}>mm</span>
                          </label>
                          <button type="button" onClick={() => handleCraftSpecificAction('inner_wall_9')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 내벽 오프셋</button>
                          <button type="button" onClick={() => handleCraftSpecificAction('terrazzo_scatter')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>+ 테라조 칩</button>
                          <button type="button" onClick={() => setWorkspaceMode('jesmo_pro')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnAccent}`}>제스모 Pro 스튜디오</button>
                        </div>
                      </div>
                    ) : (
                      <div className={`shrink-0 min-h-[40px] px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.chrome} ${ui.border}`}>
                        <div className="flex items-center gap-2.5 font-mono text-[11px] shrink-0">
                          <span className="font-sans font-extrabold" style={{ color: 'var(--craft-accent)' }}>발포세라믹 (100:38)</span>
                          <span>파우더 <b>{ceramicPowderG}g</b> : 물 <b>{ceramicWaterG}g</b></span>
                          <span className={ui.muted}>팽창 +{foamExpandPct}% · 몰드 최대 {ceramicFillLimitPct}% 충전</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="hidden xl:flex items-center gap-1.5 font-mono text-[10.5px]"><span className={ui.muted}>팽창</span><input type="range" min={10} max={30} value={foamExpandPct} onChange={(e) => commitProject({ craftMeta: { ...cm, foamExpandPct: Number(e.target.value) } }, false)} className="w-16" /></label>
                          <button type="button" onClick={() => handleCraftSpecificAction('inner_wall_8')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 안전 내벽 8mm</button>
                          <button type="button" onClick={() => handleCraftSpecificAction('ceramic_carve_dots')} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>+ 부조 음각선</button>
                          <button type="button" onClick={() => setWorkspaceMode('foam_pro')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnAccent}`}>발포세라믹 Pro 열기</button>
                        </div>
                      </div>
                    )
                  )}

                  <div className="flex-1 min-h-0 overflow-hidden relative">
                    <BlossomBlueprintCanvas
                      steps={steps} activeStepIdx={safeStepIdx} workflow={workflow}
                      viewMode={viewMode} renderStyle={renderStyle}
                      showPartNumbers={showPartNumbers} showDimensions={showDimensions}
                      visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                      explodePct={explodePct} focusCurrentOnly={focusCurrentOnly}
                      boardW={boardW} boardH={boardH} boardBg={activeProject?.boardBg || '#FFFFFF'}
                      boardGrid={activeProject?.boardGrid !== false} snapMm={snapMm}
                      zoom={zoom} pan={pan} onZoomChange={setZoom} onPanChange={setPan}
                      underlayImage={activeProject?.underlayImage || ''} underlayOpacity={activeProject?.underlayOpacity ?? 0.35}
                      activeTool={activeTool} nodeEditAction={nodeEditAction} activeStrokeDash={activeStrokeDash} activeShapeId={activeShapeId}
                      activeBrush={activeBrush} brushStabilizer={brushStabilizer} autoVectorPath={autoVectorPath} quickShapeEnabled={quickShapeEnabled} penOnlyDraw={penOnlyDraw} mirrorMode={mirrorMode}
                      activeMaterial={activeMaterial} activeLineRole={activeLineRole}
                      activeColor={activeColor} activeGradient={activeGradient}
                      activeStrokeColor={activeStrokeColor} activeStrokeWidth={activeStrokeWidth} activeOpacity={activeOpacity}
                      selectedElIds={selectedElIds}
                      onSelectElements={(ids) => { setSelectedElIds(ids); if (ids.length === 1 && layoutClass !== 'mobile') setRightSubTab('props'); }}
                      onAddElements={handleAddElements} onUpdateElement={handleUpdateElement}
                      onUpdateElementsBulk={handleUpdateElementsBulk} onDeleteElement={handleDeleteElement}
                      onEyedropElement={(el) => {
                        const c = el.type === 'text' ? el.color : (el.fill && el.fill !== 'none' ? el.fill : el.stroke);
                        if (c) setActiveColor(c);
                        if (el.material) setActiveMaterial(el.material);
                        setActiveTool('bucket'); notify(`색상 추출됨(${c || ''}) → 페인트 통으로 칠하세요.`);
                      }}
                      onQuickStartAction={handleLoadStarterPreset}
                      animTriggerKey={animTriggerKey} svgExportRef={svgExportRef} logoDataUrl={logoDataUrl}
                      orbitTilt={orbitTilt} orbitYaw={orbitYaw} onOrbitChange={(t, y) => { setOrbitTilt(t); setOrbitYaw(y); }}
                      isDark={isDark} craftMeta={cm} studioProfile={studioProfile}
                    />
                    {easyMode && viewMode === '2d' && layoutClass !== 'mobile' && (
                      <div className={`pointer-events-none absolute bottom-3 left-3 max-w-[78%] px-3 py-1.5 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 shadow-sm backdrop-blur-md truncate ${isDark ? 'bg-[#1C1917]/88 text-[#F4EFEA] border-white/10' : 'bg-white/90 text-[#3F3732] border-[#E2D9CE]'}`}>
                        <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--craft-accent)' }} />
                        <span className="truncate">{TOOL_GUIDES[activeTool] || TOOL_GUIDES.select}</span>
                      </div>
                    )}
                  </div>


                  <div className={`${layoutClass === 'mobile' ? 'hidden' : 'flex'} shrink-0 border-t px-3 py-2 items-center gap-2 overflow-x-auto no-sb ${ui.chrome} ${ui.border}`}>
                    {steps.map((st, idx) => {
                      const isCur = idx === safeStepIdx;
                      return (
                        <div
                          key={st.id}
                          onClick={() => { setIsAutoPlaying(false); setActiveStepIdx(idx); setSelectedElIds([]); setAnimTriggerKey((k) => k + 1); }}
                          style={isCur ? { borderColor: 'var(--craft-accent)', backgroundColor: 'var(--craft-soft)' } : undefined}
                          className={`group shrink-0 w-40 px-3 py-1.5 rounded-xl border cursor-pointer transition-all ${isCur ? '' : `${ui.panel} ${ui.border} opacity-70 hover:opacity-100`}`}
                        >
                          <div className="flex items-center justify-between text-[9.5px] font-mono">
                            <span className="font-extrabold" style={isCur ? { color: 'var(--craft-accent)' } : undefined}>L{String(idx + 1).padStart(2, '0')} · {st.thicknessMm || 2}mm</span>
                            <div className="flex items-center gap-1">{Boolean(st.videoBlobKey || st.videoUrl) && <Film className="w-2.5 h-2.5 text-[#7A9480] dark:text-[#B6CAB9]" />}<span className={ui.muted}>{(st.elements || []).length}</span></div>
                          </div>
                          <div className="text-[11px] font-bold truncate mt-0.5">{st.title?.replace(/^\d+\s*·?\s*/, '') || `${studioProfile.layerUnitLabel} ${idx + 1}`}</div>
                          <div className="hidden group-hover:flex items-center justify-end gap-0.5 mt-0.5" onClick={(e) => e.stopPropagation()}>
                            <button type="button" onClick={() => handleMoveStep(idx, -1)} className="p-0.5 rounded hover:bg-black/10 cursor-pointer"><ChevronLeft className="w-3 h-3" /></button>
                            <button type="button" onClick={() => handleMoveStep(idx, 1)} className="p-0.5 rounded hover:bg-black/10 cursor-pointer"><ChevronRight className="w-3 h-3" /></button>
                            <button type="button" onClick={() => handleDuplicateStep(idx)} title="레이어 복제" className="p-0.5 rounded hover:bg-black/10 cursor-pointer"><Copy className="w-3 h-3" /></button>
                            {steps.length > 1 && <button type="button" onClick={() => handleDeleteStep(idx)} className="p-0.5 rounded hover:bg-black/10 cursor-pointer"><Trash2 className="w-3 h-3" /></button>}
                          </div>
                        </div>
                      );
                    })}
                    <button type="button" onClick={handleAddStep} className={`shrink-0 h-[48px] px-3 rounded-xl border border-dashed text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}><Plus className="w-3.5 h-3.5" /> {studioProfile.addLayerLabel}</button>
                    <button type="button" onClick={() => setFocusCurrentOnly((v) => !v)} className={`shrink-0 h-[48px] px-2.5 rounded-xl border text-[10px] font-bold cursor-pointer ${focusCurrentOnly ? ui.btnAccent : ui.btn}`}>현재층<br />강조</button>
                    <div className={`shrink-0 pl-2.5 ml-1 border-l flex items-center gap-1.5 ${ui.border}`}>
                      {activeLineRoles.map((rm) => (
                        <button key={rm.id} type="button" onClick={() => setVisibleLineRoles((prev) => ({ ...prev, [rm.id]: !prev[rm.id] }))} className={`h-[30px] px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${visibleLineRoles[rm.id] ? ui.btnActive : `${ui.btn} opacity-40`}`}>{rm.label}</button>
                      ))}
                    </div>
                  </div>
                </main>
              )}

              {/* 우측 능동형 리사이징 프로 인스펙터 (좁히면 54px 아이콘 레일로 자동 전환!) */}
              {showRightDrawer && (
                <>
                {layoutClass !== 'mobile' && (
                  <div
                    role="separator"
                    title="좌우로 드래그해 캔버스/우측 패널 폭 조절 (더블클릭: 아이콘 축소/복원)"
                    onDoubleClick={() => setRightPanelW((w) => (w <= 112 ? 286 : 54))}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      panelResizeRef.current = { side: 'right', startX: e.clientX, startW: rightPanelW };
                      document.body.style.cursor = 'col-resize';
                    }}
                    className={`w-1.5 shrink-0 cursor-col-resize hover:bg-[#C47B6A]/45 active:bg-[#C47B6A]/70 transition-colors z-20 ${isDark ? 'bg-white/[0.03]' : 'bg-[#E6DDD3]/60'}`}
                  />
                )}
                <aside
                  style={
                    layoutClass === 'mobile'
                      ? undefined
                      : { width: `${rightPanelW <= 112 ? 54 : rightPanelW}px` }
                  }
                  className={`${layoutClass === 'mobile' ? 'flex w-full' : layoutClass !== 'wide' ? 'absolute right-0 top-0 bottom-0 z-30 shadow-2xl flex' : 'flex shrink-0'} border-l flex-col overflow-hidden transition-[width] duration-75 ${ui.chrome} ${ui.border}`}
                >
                  {layoutClass !== 'mobile' && rightPanelW <= 112 ? (
                    <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                      {[
                        { id: 'props', label: '속성', ic: SlidersHorizontal },
                        { id: 'bom', label: '치수', ic: Ruler },
                        { id: 'guide', label: '설명', ic: FileText },
                        { id: 'files', label: '저장', ic: Save }
                      ].map((tb) => {
                        const IC = tb.ic;
                        return (
                          <button
                            key={tb.id}
                            type="button"
                            title={`${tb.label} 패널 펼치기`}
                            onClick={() => { setRightSubTab(tb.id); setRightPanelW(286); }}
                            className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer ${rightSubTab === tb.id ? ui.btnActive : ui.btn}`}
                          >
                            <IC className="w-4 h-4" />
                            <span className="text-[8.5px] font-bold leading-none">{tb.label}</span>
                          </button>
                        );
                      })}
                      <button type="button" onClick={() => setRightPanelW(286)} title="패널 펼치기" className={`mt-auto w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                  <>
                  <div className={`shrink-0 h-10 px-1.5 border-b grid grid-cols-4 gap-1 items-center ${ui.border}`}>
                    {[{ id: 'props', label: '속성' }, { id: 'bom', label: studioProfile.bomTabLabel || '치수·원가' }, { id: 'guide', label: '제작·SNS' }, { id: 'files', label: '저장·호환' }].map((tb) => (
                      <button key={tb.id} type="button" onClick={() => setRightSubTab(tb.id)} className={`h-8 rounded-xl text-[11px] font-bold cursor-pointer truncate px-1 ${rightSubTab === tb.id ? ui.btnActive : ui.muted}`}>{tb.label}</button>
                    ))}
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
                    {rightSubTab === 'props' && (
                      <div className="space-y-3.5">
                        {selectedEl ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-1">
                              <input type="text" value={selectedEl.name || ''} onChange={(e) => handleUpdateElement(selectedEl.id, { name: e.target.value }, false)} className={`flex-1 min-w-0 h-[30px] px-2 rounded-xl border text-[11.5px] font-bold outline-none ${ui.input}`} />
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button type="button" onClick={() => handleAlignSelected('h')} className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="수평 중앙"><AlignCenterHorizontal className="w-3 h-3" /></button>
                                <button type="button" onClick={() => handleAlignSelected('v')} className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="수직 중앙"><AlignCenterVertical className="w-3 h-3" /></button>
                                <button type="button" onClick={() => handleDuplicateElement(selectedEl.id, true)} className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="좌우 대칭 복제"><FlipHorizontal2 className="w-3 h-3" /></button>
                                <button type="button" onClick={() => handleDuplicateElement(selectedEl.id, false)} className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="복제"><Copy className="w-3 h-3" /></button>
                                <button type="button" onClick={() => handleDeleteElement(selectedEl.id)} className={`w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="삭제"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {activeLineRoles.map((rm) => <button key={rm.id} type="button" onClick={() => handleUpdateElement(selectedEl.id, { lineRole: rm.id })} className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${(selectedEl.lineRole || 'print') === rm.id ? ui.btnActive : ui.btn}`}>{rm.label}</button>)}
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                              <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>파트 번호</span><input type="text" value={selectedEl.partNo || ''} onChange={(e) => handleUpdateElement(selectedEl.id, { partNo: e.target.value }, false)} placeholder="1" className={`w-full h-7 px-2 rounded-lg border text-[11.5px] font-mono font-bold text-center outline-none ${ui.input}`} /></label>
                              <label className="col-span-3 space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>소재 · 종이 · 시트지명</span><input type="text" value={selectedEl.partSpec || ''} onChange={(e) => handleUpdateElement(selectedEl.id, { partSpec: e.target.value }, false)} className={`w-full h-7 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} /></label>
                            </div>
                            {['shape', 'png', 'text', 'raw_path', 'compound_path'].includes(selectedEl.type) && (
                              <div className="grid grid-cols-4 gap-1 text-[9.5px] font-mono">
                                {[{ k: 'x', l: 'X' }, { k: 'y', l: 'Y' }, { k: 'w', l: 'W' }, { k: 'h', l: 'H' }].map((f) => (
                                  <label key={f.k} className="space-y-0.5"><span className={ui.muted}>{f.l}</span><input type="number" step={0.5} value={Number((selectedEl[f.k] ?? 0).toFixed(1))} onChange={(e) => handleUpdateElement(selectedEl.id, { [f.k]: Number(e.target.value) }, false)} className={`w-full h-7 px-1.5 rounded-lg border text-[10.5px] outline-none ${ui.input}`} /></label>
                                ))}
                              </div>
                            )}
                            {/* v8.0 벡터 점 변환 · 선 스타일 · Z순서 · 레이어 이동 */}
                            <div className={`pt-2 border-t space-y-2 ${ui.border}`}>
                              <div className="flex items-center justify-between gap-1">
                                {['shape', 'line', 'curve', 'freehand'].includes(selectedEl.type) ? (
                                  <button type="button" onClick={() => handleConvertSelectedToPath(selectedEl.id)} className={`flex-1 h-7 rounded-lg text-[10.5px] font-bold cursor-pointer ${ui.btnAccent}`}>
                                    베지어 점 편집 변환
                                  </button>
                                ) : selectedEl.type === 'path' ? (
                                  <button type="button" onClick={() => setActiveTool('node_edit')} className={`flex-1 h-7 rounded-lg text-[10.5px] font-bold cursor-pointer ${ui.btnActive}`}>
                                    점 추가·삭제 편집 (A)
                                  </button>
                                ) : <span className={`text-[10px] ${ui.muted}`}>정렬 · 레이어 이동</span>}
                                <button type="button" onClick={() => handleShiftElementZ(selectedEl.id, 1)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="앞으로 보내기"><ArrowUp className="w-3.5 h-3.5" /></button>
                                <button type="button" onClick={() => handleShiftElementZ(selectedEl.id, -1)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${ui.btn}`} title="뒤로 보내기"><ArrowDown className="w-3.5 h-3.5" /></button>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5 pt-1">
                                {(studioProfile.inspectorActions || []).map((actId) => {
                                  if (actId === 'optimize_nodes' && !(selectedEl.type === 'path' || selectedEl.type === 'freehand')) return null;
                                  const labelMap = {
                                    glass_lead_border: `납선 외곽 (${cm.leadlineMm || 3}mm)`,
                                    triple_offset: '1·2·3차 받침 오프셋',
                                    attach_stick: activeCategory === 'birthday_topper' ? '케이크 픽 부착' : '토퍼 막대 부착',
                                    add_crown_accent: '생일 왕관 장식',
                                    add_leaf_accent: '보태니컬 잎 추가',
                                    add_punch_hole: `Ø${cm.punchMm || 6}mm 키링 타공`,
                                    inner_wall_9: `내벽 -${cm.wallMm || 9}mm 오프셋`,
                                    inner_wall_8: `안전 내벽 -${Math.max(8, cm.wallMm || 10)}mm`,
                                    terrazzo_scatter: '테라조 칩 자동 산포',
                                    ceramic_carve_dots: '부조 음각 리브선',
                                    optimize_nodes: '앵커점 최적화',
                                    step_repeat: '2×2 대량 배열'
                                  };
                                  return (
                                    <button key={actId} type="button" onClick={() => handleCraftSpecificAction(actId)} className={`h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer truncate ${ui.btn}`}>
                                      {labelMap[actId] || actId}
                                    </button>
                                  );
                                })}
                              </div>
                              {selectedEl.type !== 'png' && selectedEl.type !== 'text' && (
                                <div className="grid grid-cols-3 gap-1">
                                  {[{ id: 'solid', l: '실선' }, { id: 'dashed', l: '파선' }, { id: 'dotted', l: '점선' }].map((sd) => (
                                    <button key={sd.id} type="button" onClick={() => handleUpdateElement(selectedEl.id, { strokeDash: sd.id })} className={`h-[26px] rounded-lg border text-[10px] font-bold cursor-pointer ${(selectedEl.strokeDash || 'solid') === sd.id ? ui.btnActive : ui.btn}`}>{sd.l}</button>
                                  ))}
                                </div>
                              )}
                              {steps.length > 1 && (
                                <label className="flex items-center justify-between gap-2 text-[10px]">
                                  <span className={ui.muted}>레이어 이동</span>
                                  <select value={safeStepIdx} onChange={(e) => handleMoveElementToStep(selectedEl.id, Number(e.target.value))} className={`flex-1 h-[26px] px-1.5 rounded-lg border text-[10px] font-bold outline-none ${ui.input}`}>
                                    {steps.map((st, idx) => <option key={st.id} value={idx}>L{String(idx + 1).padStart(2, '0')} · {st.title?.replace(/^\d+\s*·?\s*/, '')}</option>)}
                                  </select>
                                </label>
                              )}
                            </div>

                            {['shape', 'path', 'freehand', 'text'].includes(selectedEl.type) && (
                              <div className={`pt-2 border-t space-y-1.5 ${ui.border}`}>
                                <div className="flex justify-between text-[10px]"><span className="font-bold">실루엣 오프셋</span><span className="font-mono font-bold text-[#C47B6A] dark:text-[#E0A494]">{offsetMm > 0 ? `+${offsetMm}` : offsetMm}mm</span></div>
                                <input type="range" min={-8} max={12} step={0.5} value={offsetMm} onChange={(e) => setOffsetMm(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                                <div className="grid grid-cols-2 gap-1">
                                  <button type="button" onClick={() => handleRunOffset('current')} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>현재 층에 추가</button>
                                  <button type="button" onClick={() => handleRunOffset('new_below')} className={`h-7 rounded-lg text-[10px] font-bold cursor-pointer ${ui.btnActive}`}>아래 받침층 생성</button>
                                </div>
                              </div>
                            )}
                            {selectedEl.type === 'text' && (
                              <div className={`pt-2 border-t space-y-1.5 ${ui.border}`}>
                                <input type="text" value={selectedEl.text || ''} onChange={(e) => handleUpdateElement(selectedEl.id, { text: e.target.value }, false)} className={`w-full h-[30px] px-2 rounded-lg border text-[12px] font-bold outline-none ${ui.input}`} />
                                <div className="grid grid-cols-3 gap-1">
                                  <select value={selectedEl.fontId || 'display_serif'} onChange={(e) => handleUpdateElement(selectedEl.id, { fontId: e.target.value })} className={`col-span-2 h-7 px-1 rounded-lg border text-[10px] outline-none ${ui.input}`}>{BLOSSOM_FONT_LIST.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
                                  <input type="number" min={3} max={40} step={0.5} value={selectedEl.fontSize || 10} onChange={(e) => handleUpdateElement(selectedEl.id, { fontSize: Number(e.target.value) }, false)} className={`h-7 px-1.5 rounded-lg border text-[10.5px] font-mono outline-none ${ui.input}`} />
                                </div>
                              </div>
                            )}
                            <div className={`pt-2 border-t space-y-2 ${ui.border}`}>
                              {selectedEl.type !== 'png' && (
                                <select value={selectedEl.fillMaterial || selectedEl.material || 'solid'} onChange={(e) => handleUpdateElement(selectedEl.id, { material: e.target.value, fillMaterial: e.target.value })} className={`w-full h-[30px] px-2 rounded-lg border text-[10.5px] font-semibold outline-none ${ui.input}`}>
                                  {workflowMaterials.map((m) => <option key={m.id} value={m.id}>[{m.group}] {m.label}</option>)}
                                  {customTextures.map((ct) => <option key={ct.id} value={`custom_${ct.id}`}>[내 사진] {ct.name}</option>)}
                                </select>
                              )}
                              <div className="grid grid-cols-2 gap-2">
                                <label className="space-y-0.5"><span className={`text-[9.5px] font-mono flex justify-between ${ui.muted}`}><span>투명도</span><span>{Math.round((selectedEl.opacity ?? 1) * 100)}%</span></span><input type="range" min={10} max={100} value={Math.round((selectedEl.opacity ?? 1) * 100)} onChange={(e) => handleUpdateElement(selectedEl.id, { opacity: Number(e.target.value) / 100 }, false)} className="w-full accent-[#C47B6A]" /></label>
                                <label className="space-y-0.5"><span className={`text-[9.5px] font-mono flex justify-between ${ui.muted}`}><span>회전</span><span>{selectedEl.rotate || 0}°</span></span><input type="range" min={-180} max={180} value={selectedEl.rotate || 0} onChange={(e) => handleUpdateElement(selectedEl.id, { rotate: Number(e.target.value) }, false)} className="w-full accent-[#C47B6A]" /></label>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className={`py-4 text-center text-[11px] leading-relaxed ${ui.muted}`}>선택(V) 도구로 오브제를 클릭하면 정밀 수치·파트번호·오프셋·재질을 편집할 수 있습니다.</div>
                        )}

                        <div className={`pt-3 border-t space-y-1 ${ui.border}`}>
                          <span className={`text-[9.5px] font-mono uppercase block ${ui.muted}`}>LAYER {String(safeStepIdx + 1).padStart(2, '0')} OBJECTS ({(activeStep?.elements || []).length})</span>
                          {[...(activeStep?.elements || [])].reverse().map((el, idx) => (
                            <div key={el.id} onClick={() => setSelectedElIds([el.id])} className={`px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[11px] cursor-pointer ${selectedElIds.includes(el.id) ? ui.btnActive : 'hover:bg-[#C47B6A]/[0.06]'}`}>
                              <div className="min-w-0 flex items-center gap-1.5">
                                {el.partNo && <span className="px-1 rounded text-[9px] font-mono font-bold border border-current opacity-80">#{el.partNo}</span>}
                                <span className="truncate font-semibold">{el.name || el.text || el.shapeId || `요소 ${idx + 1}`}</span>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                <button type="button" onClick={() => handleUpdateElement(el.id, { hidden: !el.hidden })} className="p-0.5 opacity-65 hover:opacity-100 cursor-pointer">{el.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}</button>
                                <button type="button" onClick={() => handleUpdateElement(el.id, { locked: !el.locked })} className="p-0.5 opacity-65 hover:opacity-100 cursor-pointer">{el.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}</button>
                                <button type="button" onClick={() => handleDeleteElement(el.id)} className="p-0.5 opacity-65 hover:opacity-100 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {rightSubTab === 'bom' && (
                      <div className="space-y-4">
                        <div className={`p-3 rounded-xl border space-y-1.5 text-[10.5px] font-mono ${ui.panel} ${ui.border}`}>
                          <div className="flex justify-between"><span className={ui.muted}>용지 규격</span><span className="font-bold">{boardW} × {boardH} mm</span></div>
                          <div className="flex justify-between"><span className={ui.muted}>도안 실측</span><span className="font-bold">{materialSummary.artW} × {materialSummary.artH} mm</span></div>
                          {workflow === 'shrinkles' && <div className="flex justify-between"><span className={ui.muted}>구운 후 실측</span><span className="font-bold text-[#C47B6A] dark:text-[#E0A494]">{materialSummary.artPostW} × {materialSummary.artPostH} mm</span></div>}
                          {workflow === 'glass' && <div className="flex justify-between"><span className={ui.muted}>예상 납선 길이</span><span className="font-bold">약 {materialSummary.leadlineCm} cm</span></div>}
                          <div className="flex justify-between"><span className={ui.muted}>총 재료 면적</span><span className="font-bold">{materialSummary.totalAreaCm2} cm²</span></div>
                        </div>

                        {/* v8.0 딥리서치 5대 공방 실전 설계·제조 엔지니어링 스펙 카드 */}
                        {engineeringReport && (
                          <div className={`p-3 rounded-xl border space-y-2.5 ${ui.panel} ${ui.border}`}>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-extrabold text-[#C47B6A] dark:text-[#E0A494]">{engineeringReport.title}</span>
                            </div>
                            <div className={`text-[9.5px] font-mono px-2 py-0.5 rounded bg-black/[0.04] dark:bg-white/[0.06] inline-block ${ui.muted}`}>{engineeringReport.badge}</div>

                            {/* 품목별 핵심 제조 파라미터 조절 */}
                            {activeCategory === 'glass_art' && (
                              <label className="block space-y-0.5 text-[10px]">
                                <span className={ui.muted}>납선 폭 규격 선택</span>
                                <select value={cm.leadlineMm || 3} onChange={(e) => commitProject({ craftMeta: { ...cm, leadlineMm: Number(e.target.value) } }, false)} className={`w-full h-7 px-2 rounded-lg border text-[10.5px] font-semibold outline-none ${ui.input}`}>
                                  {GLASS_LEADLINE_SPECS.map((g) => <option key={g.mm} value={g.mm}>{g.label}</option>)}
                                </select>
                              </label>
                            )}
                            {workflow === 'topper' && (
                              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                                <label className="space-y-0.5"><span className={ui.muted}>폼테이프 단차(mm)</span><select value={cm.foamTapeMm || 1.5} onChange={(e) => commitProject({ craftMeta: { ...cm, foamTapeMm: Number(e.target.value) } }, false)} className={`w-full h-7 px-1.5 rounded-lg border font-mono outline-none ${ui.input}`}>{[1.0, 1.5, 2.0, 3.0].map((v) => <option key={v} value={v}>{v}mm</option>)}</select></label>
                                <label className="space-y-0.5"><span className={ui.muted}>막대 길이(mm)</span><select value={cm.stickLengthMm || 120} onChange={(e) => commitProject({ craftMeta: { ...cm, stickLengthMm: Number(e.target.value) } }, false)} className={`w-full h-7 px-1.5 rounded-lg border font-mono outline-none ${ui.input}`}>{[100, 120, 150, 180].map((v) => <option key={v} value={v}>{v}mm</option>)}</select></label>
                              </div>
                            )}
                            {activeCategory === 'shrinkles' && (
                              <label className="block space-y-0.5 text-[10px]">
                                <span className={ui.muted}>타공 펀치 지름 (구운 후 오링 통과 검증)</span>
                                <div className="grid grid-cols-4 gap-1">
                                  {[3, 4, 6, 8].map((pm) => (
                                    <button key={pm} type="button" onClick={() => commitProject({ craftMeta: { ...cm, punchMm: pm } }, false)} className={`h-[26px] rounded-lg border font-mono font-bold cursor-pointer ${(cm.punchMm || 6) === pm ? ui.btnActive : ui.btn}`}>Ø{pm}</button>
                                  ))}
                                </div>
                              </label>
                            )}
                            {activeCategory === 'jesmonite' && engineeringReport.autoCalcG > 0 && (
                              <button type="button" onClick={() => { commitProject({ craftMeta: { ...cm, totalWeightG: engineeringReport.autoCalcG } }, false); notify(`도면 실측 추정 중량 ${engineeringReport.autoCalcG}g이 배합기에 적용되었습니다.`); }} className={`w-full h-7 rounded-lg text-[10.5px] font-bold cursor-pointer ${ui.btnActive}`}>
                                도면 실측 부피({engineeringReport.autoCalcG}g) 배합기에 자동 적용
                              </button>
                            )}
                            {activeCategory === 'foaming_ceramic' && (
                              <label className="block space-y-0.5 text-[10px]">
                                <span className={`flex justify-between ${ui.muted}`}><span>발포 팽창률 예측</span><span className="font-mono font-bold">+{cm.foamExpandPct || 18}%</span></span>
                                <input type="range" min={10} max={30} value={cm.foamExpandPct || 18} onChange={(e) => commitProject({ craftMeta: { ...cm, foamExpandPct: Number(e.target.value) } }, false)} className="w-full accent-[#C47B6A]" />
                              </label>
                            )}

                            <div className="space-y-1 text-[10.5px]">
                              {engineeringReport.metrics.map((m) => (
                                <div key={m.label} className="flex justify-between gap-2">
                                  <span className={ui.muted}>{m.label}</span>
                                  <span className="font-mono font-bold text-right">{m.value}</span>
                                </div>
                              ))}
                            </div>

                            {engineeringReport.warnings.length > 0 && (
                              <div className="p-2 rounded-lg bg-[#F8EFEF] dark:bg-[#BE123C]/20 text-[#8E4742] dark:text-[#E2A9A4] text-[10px] font-semibold leading-snug space-y-0.5">
                                {engineeringReport.warnings.map((w, i) => <div key={i}>• {w}</div>)}
                              </div>
                            )}

                            <div className={`pt-2 border-t space-y-1 text-[10px] leading-relaxed ${ui.border} ${ui.muted}`}>
                              {engineeringReport.checklist.map((ck, i) => <div key={i}>{i + 1}. {ck}</div>)}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.muted}`}>PARTS BOM · 번호별 재료 치수</span>
                          {partsBomList.length === 0 ? <p className={`text-[11px] py-3 text-center ${ui.muted}`}>도안을 그리거나 스케치를 인식하면 재료 치수가 자동 계산됩니다.</p> : partsBomList.map(({ stepIdx, stepLabel, el, colorVal, metrics }) => (
                            <div key={el.id} onClick={() => { setActiveStepIdx(stepIdx); setSelectedElIds([el.id]); }} className={`p-2 rounded-xl border flex items-center gap-2 cursor-pointer ${selectedElIds.includes(el.id) ? ui.btnActive : `${ui.panel} ${ui.border}`}`}>
                              <input type="text" value={el.partNo || ''} onClick={(e) => e.stopPropagation()} onChange={(e) => handleUpdateElementInAnyStep(stepIdx, el.id, { partNo: e.target.value })} placeholder="-" className={`w-7 h-6 rounded-lg border text-center text-[10.5px] font-mono font-bold outline-none shrink-0 ${ui.input}`} />
                              <input type="color" value={String(colorVal || '#48635B').slice(0, 7)} onClick={(e) => e.stopPropagation()} onChange={(e) => { const c = e.target.value; if (['shape', 'path', 'raw_path', 'compound_path'].includes(el.type)) handleUpdateElementInAnyStep(stepIdx, el.id, { fill: c }); else if (el.type === 'text') handleUpdateElementInAnyStep(stepIdx, el.id, { color: c }); else handleUpdateElementInAnyStep(stepIdx, el.id, { stroke: c }); }} className="w-[18px] h-[18px] rounded-full bg-transparent border-0 cursor-pointer shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="flex justify-between gap-1 text-[10.5px]"><span className="font-bold truncate">{el.name || el.shapeId}</span><span className="font-mono text-[9.5px] shrink-0">{metrics.w}×{metrics.h}mm</span></div>
                                <div className="flex justify-between text-[9.5px] opacity-75"><span className="truncate">{el.partSpec}</span><span className="font-mono">{stepLabel}</span></div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {workflow === 'object' && (
                          <div className={`pt-3 border-t space-y-2 ${ui.border}`}>
                            <span className={`text-[10px] font-mono font-bold uppercase block`} style={{ color: 'var(--craft-accent)' }}>
                              {activeCategory === 'jesmonite' ? '제스모나이트 AC100 (2.5:1) 배합기' : '발포세라믹 (100:38 · 발포팽창) 배합기'}
                            </span>
                            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                              <label className="space-y-0.5"><span className={ui.muted}>{activeCategory === 'jesmonite' ? '총중량(g)' : '파우더(g)'}</span><input type="number" min={20} step={10} value={activeCategory === 'jesmonite' ? totalG : ceramicPowderG} onChange={(e) => commitProject({ craftMeta: { ...cm, totalWeightG: Number(e.target.value) } }, false)} className={`w-full h-[30px] px-1.5 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                              <label className="space-y-0.5"><span className={ui.muted}>벽두께(mm)</span><input type="number" min={3} value={cm.wallMm || (activeCategory === 'jesmonite' ? 9 : 10)} onChange={(e) => commitProject({ craftMeta: { ...cm, wallMm: Number(e.target.value) } }, false)} className={`w-full h-[30px] px-1.5 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                              <label className="space-y-0.5"><span className={ui.muted}>높이(mm)</span><input type="number" min={5} value={cm.heightMm || (activeCategory === 'jesmonite' ? 18 : 24)} onChange={(e) => commitProject({ craftMeta: { ...cm, heightMm: Number(e.target.value) } }, false)} className={`w-full h-[30px] px-1.5 rounded-lg border font-mono outline-none ${ui.input}`} /></label>
                            </div>
                            {activeCategory === 'jesmonite' ? (
                              <div className={`p-2.5 rounded-xl border grid grid-cols-2 gap-y-1 text-[10.5px] font-mono ${ui.panel} ${ui.border}`}>
                                <span className={ui.muted}>AC100 베이스</span><span className="text-right font-bold">{acBaseG} g</span>
                                <span className={ui.muted}>AC100 리퀴드</span><span className="text-right font-bold">{acLiquidG} g</span>
                                <span className={ui.muted}>피그먼트 (≤2%)</span><span className="text-right font-bold">{pigmentMaxG} g</span>
                                <span className={ui.muted}>테라조 칩</span><span className="text-right font-bold">{chipG} g</span>
                              </div>
                            ) : (
                              <>
                                {engineeringReport?.autoCalcG > 0 && (
                                  <button type="button" onClick={() => { commitProject({ craftMeta: { ...cm, totalWeightG: engineeringReport.autoCalcG } }, false); notify(`도면 실측 발포세라믹 파우더 ${engineeringReport.autoCalcG}g이 적용되었습니다.`); }} className={`w-full h-[30px] rounded-lg text-[10.5px] font-bold cursor-pointer ${ui.btnActive}`}>
                                    도면 실측 파우더({engineeringReport.autoCalcG}g) 자동 적용
                                  </button>
                                )}
                                <div className={`p-2.5 rounded-xl border grid grid-cols-2 gap-y-1 text-[10.5px] font-mono ${ui.panel} ${ui.border}`}>
                                  <span className={ui.muted}>세라믹 파우더</span><span className="text-right font-bold">{ceramicPowderG} g</span>
                                  <span className={ui.muted}>배합 물 (38%)</span><span className="text-right font-bold">{ceramicWaterG} g</span>
                                  <span className={ui.muted}>발포 팽창률</span><span className="text-right font-bold">+{foamExpandPct}%</span>
                                  <span className={ui.muted}>몰드 최대 충전</span><span className="text-right font-bold">{ceramicFillLimitPct}% 이하</span>
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        <div className={`pt-3 border-t space-y-1.5 ${ui.border}`}>
                          <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.muted}`}>1인 자동 원가 · 권장 가격</span>
                          <div className={`p-3 rounded-xl border space-y-1 text-[11px] font-mono ${ui.panel} ${ui.border}`}>
                            <div className="flex justify-between"><span className={ui.muted}>추정 재료비</span><span className="font-bold">{materialSummary.estimatedMaterialCost.toLocaleString()}원</span></div>
                            <div className="flex justify-between"><span className={ui.muted}>권장 판매가</span><span className="font-bold">{materialSummary.suggestedSalePrice.toLocaleString()}원</span></div>
                            <div className="flex justify-between"><span className={ui.muted}>권장 수강료</span><span className="font-extrabold text-[#C47B6A] dark:text-[#E0A494]">{materialSummary.suggestedClassPrice.toLocaleString()}원</span></div>
                          </div>
                        </div>
                      </div>
                    )}

                    {rightSubTab === 'guide' && activeStep && (
                      <div className="space-y-3">
                        <label className="block space-y-1"><span className={`text-[10px] ${ui.muted}`}>구간 제목</span><input type="text" value={activeStep.title || ''} onChange={(e) => updateActiveStep({ title: e.target.value }, false)} className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.input}`} /></label>
                        <div className="grid grid-cols-3 gap-1">
                          <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>시간</span><input type="text" value={activeStep.duration || ''} onChange={(e) => updateActiveStep({ duration: e.target.value }, false)} className={`w-full h-7 px-1.5 rounded-lg border text-[10.5px] outline-none ${ui.input}`} /></label>
                          <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>두께(mm)</span><input type="number" step={0.5} min={0.5} max={20} value={activeStep.thicknessMm ?? 2} onChange={(e) => updateActiveStep({ thicknessMm: Number(e.target.value) }, false)} className={`w-full h-7 px-1.5 rounded-lg border text-[10.5px] font-mono outline-none ${ui.input}`} /></label>
                          <label className="space-y-0.5"><span className={`text-[9.5px] ${ui.muted}`}>모션</span><select value={activeStep.animation || 'stack_drop'} onChange={(e) => { updateActiveStep({ animation: e.target.value }); setAnimTriggerKey((k) => k + 1); }} className={`w-full h-7 px-1 rounded-lg border text-[10px] outline-none ${ui.input}`}>{STEP_ANIMATIONS.map((an) => <option key={an.id} value={an.id}>{an.label}</option>)}</select></label>
                        </div>
                        <label className="block space-y-1"><span className={`text-[10px] ${ui.muted}`}>재료 · 규격</span><input type="text" value={activeStep.materials || ''} onChange={(e) => updateActiveStep({ materials: e.target.value }, false)} className={`w-full h-8 px-2.5 rounded-xl border text-[11px] outline-none ${ui.input}`} /></label>
                        <label className="block space-y-1"><span className={`text-[10px] font-bold ${ui.muted}`}>어떻게 만든다 (제작 방법)</span><textarea rows={4} value={activeStep.description || ''} onChange={(e) => updateActiveStep({ description: e.target.value }, false)} className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${ui.input}`} /></label>
                        <label className="block space-y-1"><span className={`text-[10px] font-bold ${ui.muted}`}>어떻게 이어진다 (결합 포인트)</span><textarea rows={2} value={activeStep.connectionNote || ''} onChange={(e) => updateActiveStep({ connectionNote: e.target.value }, false)} className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${ui.input}`} /></label>
                        <div className={`pt-3 border-t space-y-2 ${ui.border}`}>
                          <div className="flex items-center justify-between text-[10px] font-mono"><span className="font-bold inline-flex items-center gap-1"><Video className="w-3.5 h-3.5 text-[#C47B6A] dark:text-[#E0A494]" /> 이 구간 제작 샘플 영상</span>{hasStepVideo && <button type="button" onClick={() => { if (activeStep.videoBlobKey) deleteMediaBlobIdb(activeStep.videoBlobKey); updateActiveStep({ videoBlobKey: '', videoName: '', videoUrl: '' }, false); }} className="underline cursor-pointer">삭제</button>}</div>
                          {hasStepVideo && <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">{stepLocalVideoSrc ? <video key={stepLocalVideoSrc} src={stepLocalVideoSrc} controls playsInline className="w-full h-full object-contain" /> : stepYoutubeEmbed ? <iframe src={stepYoutubeEmbed} title="구간 영상" className="w-full h-full border-0" allowFullScreen /> : <video key={stepDirectMp4} src={stepDirectMp4} controls playsInline className="w-full h-full object-contain" />}</div>}
                          <button type="button" onClick={() => stepVideoInputRef.current?.click()} className={`w-full h-[34px] rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><Upload className="w-3.5 h-3.5" /> {activeStep.videoName ? `교체: ${activeStep.videoName}` : '영상 파일(MP4/MOV) 올리기'}</button>
                          <input type="url" value={activeStep.videoUrl || ''} onChange={(e) => updateActiveStep({ videoUrl: e.target.value }, false)} placeholder="또는 유튜브 / 쇼츠 URL" className={`w-full h-[30px] px-2.5 rounded-xl border text-[10.5px] font-mono outline-none ${ui.input}`} />
                        </div>

                        {/* v13.0 공방 품목별 실전 제작 공정 + 인스타/네이버 블로그 촬영·릴스·해시태그 가이드 */}
                        {studioProfile.snsGuide && (
                          <div className={`pt-3 border-t space-y-2.5 ${ui.border}`}>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[11px] font-extrabold" style={{ color: 'var(--craft-accent)' }}>
                                {catMeta.label} 실전 공정 · SNS 촬영 가이드
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  updateActiveStep({ description: studioProfile.snsGuide.processSteps.join('\n') }, false);
                                  notify(`${catMeta.label} 표준 제작 공정이 제작 방법에 입력되었습니다.`);
                                }}
                                className={`h-[26px] px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}
                              >
                                공정 자동채움
                              </button>
                            </div>
                            <div className={`p-2.5 rounded-xl border space-y-1.5 text-[10.5px] leading-relaxed ${ui.panel} ${ui.border}`}>
                              <div className="font-bold">표준 제작 포인트</div>
                              {studioProfile.snsGuide.processSteps.map((ps, pi) => (
                                <p key={pi} className={ui.muted}>{ps}</p>
                              ))}
                            </div>
                            <div className={`p-2.5 rounded-xl border space-y-1.5 text-[10.5px] leading-relaxed ${ui.panel} ${ui.border}`}>
                              <div><b style={{ color: 'var(--craft-accent)' }}>블로그·인스타 컷:</b> <span className={ui.muted}>{studioProfile.snsGuide.channelTip}</span></div>
                              <div><b style={{ color: 'var(--craft-accent)' }}>릴스 후킹:</b> <span className={ui.muted}>{studioProfile.snsGuide.reelsHook}</span></div>
                              <div className={`pt-1.5 border-t flex items-center justify-between gap-2 ${ui.border}`}>
                                <span className="text-[10px] font-mono truncate opacity-80">{studioProfile.snsGuide.hashtags}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText?.(studioProfile.snsGuide.hashtags);
                                    notify(`${catMeta.label} 추천 해시태그가 복사되었습니다.`);
                                  }}
                                  className={`shrink-0 h-[26px] px-2 rounded-lg text-[10px] font-bold cursor-pointer ${ui.btnActive}`}
                                >
                                  태그 복사
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {rightSubTab === 'files' && (
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.muted}`}>원터치 전문 호환 내보내기</span>
                          <button type="button" onClick={handleDirectOneClickPdf} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><FileDown className="w-3.5 h-3.5" /> A4 1:1 벡터 PDF 바로 저장</button>
                          <button type="button" onClick={() => setPrintModalOpen(true)} className={`w-full h-8 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAccent}`}><Printer className="w-3.5 h-3.5" /> 한글 설명서 포함 A4 인쇄</button>
                          <div className="grid grid-cols-2 gap-1.5 pt-1">
                            <button type="button" onClick={handleExportIllustratorSvg} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}><FileCode2 className="w-3.5 h-3.5" /> 일러스트 SVG</button>
                            <button type="button" onClick={handleExportSilhouetteDxf} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}><FileCode2 className="w-3.5 h-3.5" /> 실루엣 DXF</button>
                            <button type="button" onClick={handleExportPhotoshopLayers} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}><Layers className="w-3.5 h-3.5" /> 포토샵 레이어</button>
                            <button type="button" onClick={handleExportPng} className={`h-8 rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}><Download className="w-3.5 h-3.5" /> 고화질 PNG</button>
                          </div>
                        </div>

                        <div className={`pt-3 border-t space-y-2 ${ui.border}`}>
                          <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.muted}`}>PC 로컬 폴더 · 도안 보관함</span>
                          <div className={`p-2.5 rounded-xl border space-y-2 ${ui.panel} ${ui.border}`}>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold truncate">{localDirHandle ? `연결됨: ${localDirHandle.name}` : savedDirHandle ? `재연결: ${savedDirHandle.name}` : 'PC 폴더 미연결'}</span>
                              {localDirHandle && <button type="button" onClick={() => scanLocalWorkspaceFiles(localDirHandle).then(setLocalFiles)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer"><RefreshCw className="w-3 h-3" /></button>}
                            </div>
                            {isLocalFolderApiSupported() && (
                              <button type="button" onClick={handleConnectLocalFolder} className={`w-full h-8 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><FolderOpen className="w-3.5 h-3.5" /> {localDirHandle ? 'PC 폴더 변경' : 'PC 로컬 폴더 지정'}</button>
                            )}
                            <button type="button" onClick={downloadWindowsCDriveSetupBat} className={`w-full h-[30px] rounded-xl border text-[10px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><FolderPlus className="w-3.5 h-3.5" /> C:\BlossomAtelier 원클릭 생성(.bat)</button>
                            {localDirHandle && (
                              <div className="pt-1 space-y-0.5 text-[10px] font-mono opacity-80">
                                <div>{WORKSPACE_SUBFOLDERS.blueprints} ({localFiles.blueprints.length})</div>
                                <div>{WORKSPACE_SUBFOLDERS.videos} ({localFiles.videos.length})</div>
                                <button type="button" onClick={async () => { await clearSavedDirectoryHandle(); setLocalDirHandle(null); setSavedDirHandle(null); notify('폴더 연결 해제됨'); }} className="underline pt-1 cursor-pointer">연결 해제</button>
                              </div>
                            )}
                          </div>
                          <button type="button" onClick={handleSaveCurrentToLocalFolder} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><Save className="w-3.5 h-3.5" /> 작업 도안 저장 (.blossom.json)</button>
                          <button type="button" onClick={() => jsonImportInputRef.current?.click()} className={`w-full h-[30px] rounded-xl border text-[10.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><Upload className="w-3.5 h-3.5" /> 저장한 도안 다시 열기</button>
                        </div>

                        {localFiles.blueprints.length > 0 && (
                          <div className={`pt-3 border-t space-y-1 ${ui.border}`}>
                            <span className={`text-[9.5px] font-mono font-bold uppercase block ${ui.muted}`}>PC 폴더 저장 도안</span>
                            {localFiles.blueprints.filter((f) => f.name.endsWith('.json')).map((f) => (
                              <button key={f.name} type="button" onClick={() => handleOpenBlueprintFromLocalHandle(f)} className={`w-full px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold truncate cursor-pointer ${ui.panel} ${ui.border}`}>{f.name.replace(/\.blossom\.json$/, '')}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  </>
                  )}
                </aside>
                </>
              )}
            </div>

            {/* 모바일 전용 라이브 바텀시트 (캔버스를 가리지 않고 하단에서 유려하게 열림!) */}
            {layoutClass === 'mobile' && mobileSheet && (
              <div className={`shrink-0 max-h-[46dvh] border-t flex flex-col shadow-[0_-8px_28px_rgba(44,38,35,0.12)] z-30 ${ui.chrome} ${ui.border}`}>
                <div className={`shrink-0 px-4 py-2 border-b flex items-center justify-between ${ui.border}`}>
                  <span className="text-[13px] font-extrabold">
                    {mobileSheet === 'draw' ? '드로잉 도구 · 손떨림 보정' : mobileSheet === 'color' ? '색상 · 선 굵기 · 투명도' : mobileSheet === 'shapes' ? '도형 20종 · 대칭 · 품목' : '도안 관리 · 내보내기'}
                  </span>
                  <button type="button" onClick={() => setMobileSheet('')} className={`h-8 px-3 rounded-xl border text-[12px] font-bold cursor-pointer ${ui.btn}`}>닫기</button>
                </div>
                <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3.5 space-y-3.5">
                  {mobileSheet === 'draw' && (
                    <>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'select', l: '선택', ic: MousePointer2 },
                          { id: 'sketch', l: '벡터펜', ic: Brush },
                          { id: 'pen', l: '베지어', ic: PenTool },
                          { id: 'node_edit', l: '점편집', ic: Waypoints },
                          { id: 'line', l: '직선', ic: Minus },
                          { id: 'curve', l: '곡선', ic: Spline },
                          { id: 'text', l: '글자', ic: Type },
                          { id: 'eraser', l: '지우개', ic: Eraser }
                        ].map((tl) => {
                          const IC = tl.ic;
                          return (
                            <button key={tl.id} type="button" onClick={() => { setActiveTool(tl.id); setViewMode('2d'); }} className={`h-12 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer ${activeTool === tl.id ? ui.btnActive : ui.btn}`}>
                              <IC className="w-[18px] h-[18px]" /><span>{tl.l}</span>
                            </button>
                          );
                        })}
                      </div>
                      <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel} ${ui.border}`}>
                        <div className="flex items-center justify-between text-[12px] font-bold">
                          <span>손떨림 보정 강도 (풀드-스트링)</span>
                          <span className="font-mono text-[#C47B6A]">{brushStabilizer}%</span>
                        </div>
                        <input type="range" min={0} max={100} value={brushStabilizer} onChange={(e) => setBrushStabilizer(Number(e.target.value))} className="w-full" />
                        <div className="grid grid-cols-4 gap-1.5">
                          {[{ v: 0, l: '꺼짐' }, { v: 35, l: '약 35%' }, { v: 65, l: '중 65%' }, { v: 90, l: '강 90%' }].map((sp) => (
                            <button key={sp.v} type="button" onClick={() => setBrushStabilizer(sp.v)} className={`h-9 rounded-xl border text-[11.5px] font-bold cursor-pointer ${Math.abs(brushStabilizer - sp.v) <= 10 ? ui.btnActive : ui.btn}`}>{sp.l}</button>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <button type="button" onClick={() => setAutoVectorPath((v) => !v)} className={`h-9 rounded-xl border text-[11px] font-bold cursor-pointer ${autoVectorPath ? ui.btnAccent : ui.btn}`}>자동 베지어</button>
                          <button type="button" onClick={() => setQuickShapeEnabled((v) => !v)} className={`h-9 rounded-xl border text-[11px] font-bold cursor-pointer ${quickShapeEnabled ? ui.btnActive : ui.btn}`}>자동 직선·원</button>
                          <button type="button" onClick={() => setPenOnlyDraw((v) => !v)} className={`h-9 rounded-xl border text-[11px] font-bold cursor-pointer ${penOnlyDraw ? ui.btnActive : ui.btn}`}>펜 전용</button>
                        </div>
                      </div>
                    </>
                  )}

                  {mobileSheet === 'color' && (
                    <div className="space-y-3">
                      <BlossomColorStudio
                        color={activeColor}
                        onChange={(hex) => { setActiveColor(hex); if (selectedElIds.length > 0) handleApplyColorToSelectedMulti(hex); }}
                        gradientEnabled={activeGradient.enabled} gradientColor2={activeGradient.color2} gradientAngle={activeGradient.angle}
                        onGradientChange={(g) => setActiveGradient(g)}
                        presetSwatches={MATERIAL_PALETTES[activeMaterial] || MATERIAL_PALETTES.solid}
                        isDark={isDark}
                        compact
                      />
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <label className="space-y-1"><span className={`text-[11.5px] font-bold flex justify-between ${ui.muted}`}><span>선 굵기</span><span className="font-mono">{activeStrokeWidth}mm</span></span><input type="range" min={0.3} max={8.0} step={0.1} value={activeStrokeWidth} onChange={(e) => setActiveStrokeWidth(Number(e.target.value))} className="w-full" /></label>
                        <label className="space-y-1"><span className={`text-[11.5px] font-bold flex justify-between ${ui.muted}`}><span>투명도</span><span className="font-mono">{Math.round(activeOpacity * 100)}%</span></span><input type="range" min={15} max={100} value={Math.round(activeOpacity * 100)} onChange={(e) => setActiveOpacity(Number(e.target.value) / 100)} className="w-full" /></label>
                      </div>
                    </div>
                  )}

                  {mobileSheet === 'shapes' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-1.5 overflow-x-auto no-sb pb-1">
                        {CRAFT_CATEGORIES.map((cat) => (
                          <button key={cat.id} type="button" onClick={() => setActiveCategory(cat.id)} className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${activeCategory === cat.id ? ui.btnActive : ui.btn}`}>{cat.label}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {MIRROR_MODES.map((mm) => (
                          <button key={mm.id} type="button" onClick={() => setMirrorMode(mm.id)} className={`h-9 rounded-xl border text-[11.5px] font-bold cursor-pointer ${mirrorMode === mm.id ? ui.btnActive : ui.btn}`}>{mm.label}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {CRAFT_SHAPES.filter((s) => s.groups.includes(workflow)).map((sh) => (
                          <button key={sh.id} type="button" onClick={() => { setActiveShapeId(sh.id); setActiveTool('shape'); setViewMode('2d'); setMobileSheet(''); }} className={`h-10 px-2.5 rounded-xl border text-[12px] font-bold truncate cursor-pointer ${activeTool === 'shape' && activeShapeId === sh.id ? ui.btnActive : ui.btn}`}>{sh.label}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  {mobileSheet === 'more' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => { setMobileSheet(''); traceUploadInputRef.current?.click(); }} className={`h-11 rounded-xl text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAccent}`}><ScanLine className="w-4 h-4" /> 스케치·PDF 인식</button>
                        <button type="button" onClick={() => { setMobileSheet(''); setCutoutModalOpen(true); }} className={`h-11 rounded-xl border text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><Scissors className="w-4 h-4 text-[#C47B6A]" /> 사진 누끼·배치</button>
                        <button type="button" onClick={() => { setMobileSheet(''); setPrintModalOpen(true); }} className={`h-11 rounded-xl text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><Printer className="w-4 h-4" /> A4 PDF·인쇄</button>
                        <button type="button" onClick={handleCreateBlankProject} className={`h-11 rounded-xl border text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}><Plus className="w-4 h-4" /> 새 빈 도안</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={handleExportIllustratorSvg} className={`h-10 rounded-xl border text-[12px] font-bold cursor-pointer ${ui.btn}`}>일러스트 SVG 저장</button>
                        <button type="button" onClick={handleExportPng} className={`h-10 rounded-xl border text-[12px] font-bold cursor-pointer ${ui.btn}`}>고화질 PNG 저장</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 모바일 하단 스튜디오 5탭 독 (44px+ 터치 타깃) */}
            {layoutClass === 'mobile' && (
              <nav className={`shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1.5 z-40 ${ui.chrome} ${ui.border}`}>
                {[
                  { id: 'home', label: '홈', icon: Home },
                  { id: 'draw', label: '도구·보정', icon: Brush },
                  { id: 'color', label: '색상·선', icon: Palette },
                  { id: 'shapes', label: '도형·품목', icon: Shapes },
                  { id: 'more', label: '인식·출력', icon: SlidersHorizontal }
                ].map((tb) => {
                  const IC = tb.icon;
                  const act = tb.id !== 'home' && mobileSheet === tb.id;
                  return (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => {
                        if (tb.id === 'home') { setMobileSheet(''); setWorkspaceMode('home'); }
                        else setMobileSheet((cur) => (cur === tb.id ? '' : tb.id));
                      }}
                      className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-bold cursor-pointer ${act ? ui.btnActive : ui.muted}`}
                    >
                      <IC className="w-[18px] h-[18px]" />
                      <span>{tb.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </>
        )}

        {/* 모바일 전역 하단 네비게이션 탭바 (홈 · 도안 · 경영 · 블로그 · 릴스 1탭 이동!) */}
        {layoutClass === 'mobile' && !['simple', 'studio', 'topper_pro', 'glass_pro', 'jesmo_pro', 'foam_pro', 'shrink_pro'].includes(workspaceMode) && (
          <nav className={`shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 z-40 ${ui.chrome} ${ui.border}`}>
            {[
              { id: 'home', label: '홈', icon: Home },
              { id: 'topper_pro', label: '토퍼Pro', icon: Scissors },
              { id: 'glass_pro', label: '글라스', icon: Sparkles },
              { id: 'jesmo_pro', label: '제스모', icon: Box },
              { id: 'business', label: '경영', icon: BarChart3 }
            ].map((nav) => {
              const IC = nav.icon;
              const isAct = workspaceMode === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => { setMobileSheet(''); setWorkspaceMode(nav.id); }}
                  className={`h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${isAct ? ui.btnActive : ui.muted}`}
                >
                  <IC className="w-[18px] h-[18px]" />
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* =====================================================================
          모달 1: v6.0 99% 고정밀 Marching Squares 스케치·PDF 자동 벡터 인식 스튜디오
      ===================================================================== */}
      {traceModalOpen && (
        <div className="fixed inset-0 z-[520] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setTraceModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-3xl rounded-3xl border p-5 space-y-4 shadow-2xl ${ui.chrome} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-extrabold flex items-center gap-2 text-[#C47B6A] dark:text-[#E0A494]"><ScanLine className="w-[18px] h-[18px]" /> v6.0 고정밀 일러스트 자동 벡터 인식</h3>
                <p className={`text-[11.5px] mt-0.5 ${ui.muted}`}>{traceSourceName || '이미지'} · 서브픽셀 Marching Squares 엔진이 눈·머리카락·손 디테일까지 99% 정밀 복원합니다.</p>
              </div>
              <button type="button" onClick={() => setTraceModalOpen(false)} className="p-1.5 rounded-xl hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`rounded-2xl border p-3 flex flex-col items-center justify-center min-h-[240px] ${ui.panel} ${ui.border}`}>
                <span className={`text-[10.5px] font-bold mb-2 ${ui.muted}`}>원본 도안 / 스케치 / PDF</span>
                {traceSourceImg ? <img src={traceSourceImg} alt="원본" className="max-h-[250px] object-contain rounded-xl bg-white p-1" /> : <span className="text-xs opacity-50">불러오는 중...</span>}
              </div>
              <div className={`rounded-2xl border p-3 flex flex-col items-center justify-center min-h-[240px] ${ui.panel} ${ui.border}`}>
                <span className="text-[10.5px] font-bold mb-2 text-[#C47B6A] dark:text-[#E0A494]">
                  {traceBusy ? '560px 고정밀 벡터 추출 중...' : `벡터 변환 미리보기 (선 루프 ${tracePreview.count}개${tracePreview.regionCount ? ` · 채색 파트 ${tracePreview.regionCount}개` : ''})`}
                </span>
                {tracePreview.url ? <img src={tracePreview.url} alt="벡터 미리보기" className="max-h-[250px] object-contain rounded-xl bg-white p-1" /> : <span className="text-xs opacity-50">분석 대기</span>}
              </div>
            </div>

            {/* 3가지 전문 벡터화 모드 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'lineart_parts', title: '선화 + 채색 파트 자동분할', desc: '원본 선 99% 복원 + 파트별 색칠·시트지 적용 (강력추천)' },
                { id: 'crisp_ink', title: '고정밀 원본 선화만 복원', desc: '눈·머리카락·손 디테일 100% 유지 일러스트 벡터' },
                { id: 'outline_cut', title: activeCategory === 'glass_art' ? '납선·유리 외곽선' : '실루엣 커팅 외곽선', desc: activeCategory === 'glass_art' ? '납선 작업용 깔끔한 외곽선 루프 추출' : '실루엣 커팅기·몰드 성형용 깔끔한 외곽선 루프 추출' }
              ].map((m) => (
                <button key={m.id} type="button" onClick={() => setTraceMode(m.id)} className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer ${traceMode === m.id ? 'border-[#C47B6A] bg-[#C47B6A]/10 ring-2 ring-[#C47B6A]/20' : `${ui.panel} ${ui.border}`}`}>
                  <div className={`text-[11.5px] font-extrabold ${traceMode === m.id ? 'text-[#C47B6A] dark:text-[#E0A494]' : ''}`}>{m.title}</div>
                  <div className={`text-[10px] mt-0.5 leading-snug ${ui.muted}`}>{m.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px]">
              <label className="space-y-1">
                <span className={`text-[10.5px] flex justify-between font-bold ${ui.muted}`}><span>선 인식 감도 (연한 연필선 ↑)</span><span className="font-mono text-[#C47B6A] dark:text-[#E0A494]">{traceThreshold}</span></span>
                <input type="range" min={80} max={235} value={traceThreshold} onChange={(e) => setTraceThreshold(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
              </label>
              <label className="space-y-1">
                <span className={`text-[10.5px] flex justify-between font-bold ${ui.muted}`}><span>디테일 정밀도 (낮을수록 초정밀)</span><span className="font-mono text-[#C47B6A] dark:text-[#E0A494]">{traceSmoothness}</span></span>
                <input type="range" min={0.5} max={3.0} step={0.1} value={traceSmoothness} onChange={(e) => setTraceSmoothness(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                <input type="checkbox" checked={traceKeepUnderlay} onChange={(e) => setTraceKeepUnderlay(e.target.checked)} className="accent-[#C47B6A]" />
                <span>원본 이미지를 밑그림으로도 함께 깔아두기</span>
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setTraceModalOpen(false)} className={`h-[38px] px-4 rounded-xl border text-[12px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
                <button type="button" disabled={traceBusy || tracePreview.elements.length === 0} onClick={handleCommitTracedVectors} className={`h-[38px] px-5 rounded-xl text-[12px] font-extrabold cursor-pointer disabled:opacity-40 ${ui.btnActive}`}>
                  캔버스에 고정밀 벡터로 적용하기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 모달 2: 원터치 A4 1:1 PDF · 인쇄 */}
      {printModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setPrintModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl ${ui.chrome} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div><h3 className="text-[15px] font-extrabold">원터치 A4 1:1 실측 PDF · 인쇄</h3><p className={`text-[11px] mt-0.5 ${ui.muted}`}>파이썬 없이 버튼 한 번으로 바로 출력·저장됩니다.</p></div>
              <button type="button" onClick={() => setPrintModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3 text-[11.5px]">
              <div className="grid grid-cols-3 gap-1.5">
                {[{ id: 'combined', l: '도안+설명서 1장' }, { id: 'blueprint_only', l: '실측 도안만' }, { id: 'manual_only', l: '조립설명서만' }].map((m) => (
                  <button key={m.id} type="button" onClick={() => setPrintMode(m.id)} className={`h-[34px] rounded-xl border font-bold cursor-pointer ${printMode === m.id ? ui.btnActive : ui.btn}`}>{m.l}</button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><span className={`text-[10px] font-mono ${ui.muted}`}>A4 용지 방향</span><div className="grid grid-cols-2 gap-1">{[{ id: 'portrait', l: '세로' }, { id: 'landscape', l: '가로' }].map((o) => <button key={o.id} type="button" onClick={() => setPrintOrient(o.id)} className={`h-[30px] rounded-lg border font-bold cursor-pointer ${printOrient === o.id ? ui.btnActive : ui.btn}`}>{o.l}</button>)}</div></div>
                {printMode === 'blueprint_only' && (
                  <div className="space-y-1"><span className={`text-[10px] font-mono ${ui.muted}`}>다면 배열</span><div className="grid grid-cols-4 gap-1">{[1, 4, 6, 8].map((n) => <button key={n} type="button" onClick={() => setPrintCopies(n)} className={`h-[30px] rounded-lg border font-mono font-bold cursor-pointer ${printCopies === n ? ui.btnActive : ui.btn}`}>{n}</button>)}</div></div>
                )}
              </div>
              <label className="flex items-center justify-between pt-1 cursor-pointer"><span>도안을 인쇄용 흑백 선도안으로 출력</span><input type="checkbox" checked={printBlueprintLinesOnly} onChange={(e) => setPrintBlueprintLinesOnly(e.target.checked)} className="accent-[#C47B6A]" /></label>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button type="button" onClick={handleDirectOneClickPdf} className={`h-[38px] px-4 rounded-xl text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnAccent}`}><FileDown className="w-3.5 h-3.5" /> 1:1 벡터 PDF 바로 저장</button>
              <button type="button" onClick={handleLaunchA4PrintSheet} className={`h-[38px] px-4 rounded-xl text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}><Printer className="w-3.5 h-3.5" /> 한글 설명서 포함 인쇄</button>
            </div>
          </div>
        </div>
      )}

      {/* 모달 3: 정밀 리사이징 */}
      {resizeModalOpen && (
        <div className="fixed inset-0 z-[500] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setResizeModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-3xl border p-5 space-y-4 shadow-2xl ${ui.chrome} ${ui.border}`}>
            <div className="flex items-center justify-between"><h3 className="text-[14.5px] font-extrabold">도안 정밀 리사이징 · 용지 규격</h3><button type="button" onClick={() => setResizeModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button></div>
            <div className="space-y-3 text-[11.5px]">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1"><span className={`text-[10px] ${ui.muted}`}>작업판 가로 (mm)</span><input type="number" value={customBoardW} onChange={(e) => setCustomBoardW(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-mono outline-none ${ui.input}`} /></label>
                <label className="space-y-1"><span className={`text-[10px] ${ui.muted}`}>작업판 세로 (mm)</span><input type="number" value={customBoardH} onChange={(e) => setCustomBoardH(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-mono outline-none ${ui.input}`} /></label>
              </div>
              <label className="block space-y-1"><span className={`text-[10px] flex justify-between ${ui.muted}`}><span>도안 전체 비율 스케일</span><span className="font-mono font-bold text-[#C47B6A] dark:text-[#E0A494]">{resizeScalePct}%</span></span><input type="range" min={50} max={200} step={5} value={resizeScalePct} onChange={(e) => { setResizeScalePct(Number(e.target.value)); setResizeTargetW(''); }} className="w-full accent-[#C47B6A]" /></label>
              <label className="block space-y-1"><span className={`text-[10px] ${ui.muted}`}>또는 원하는 완성 가로 치수(mm) 직접 입력</span><input type="number" placeholder="예: 140" value={resizeTargetW} onChange={(e) => setResizeTargetW(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-mono outline-none ${ui.input}`} /></label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResizeModalOpen(false)} className={`h-[34px] px-3.5 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" onClick={handleApplyBlueprintResize} className={`h-[34px] px-4 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>리사이징 적용</button>
            </div>
          </div>
        </div>
      )}

      {/* 모달 4: v8.0 포토샵급 누끼 따기 & 실측 배치 스튜디오 */}
      <BlossomPhotoCutout
        isOpen={cutoutModalOpen}
        onClose={() => setCutoutModalOpen(false)}
        onCommitCutout={handleCommitPhotoCutout}
        workflow={workflow}
        boardW={boardW}
        boardH={boardH}
        isDark={isDark}
      />

      {workspaceMode === 'studio' && (
        <div className="fixed bottom-16 lg:bottom-4 right-4 z-[90] hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white border border-white/15 shadow-xl backdrop-blur-md text-[11px] font-bold">
          <button type="button" onClick={() => setCutoutModalOpen(true)} className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black cursor-pointer">퀵 누끼</button>
          <button type="button" onClick={() => setWorkspaceMode('glass_pro')} className="px-2 py-0.5 rounded-full bg-[#0F766E] text-white font-black cursor-pointer">글라스 Pro</button>
          <button type="button" onClick={() => setPrintModalOpen(true)} className="px-2 py-0.5 rounded-full bg-white/15 text-white font-bold cursor-pointer">A4 PDF</button>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 z-[999] px-4 py-2 rounded-full bg-[#3A322E] text-white text-[12px] font-bold shadow-2xl whitespace-nowrap max-w-[92vw] truncate border border-[#C47B6A]/40">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function BlossomWorkshop(props) {
  return (
    <CommercialProvider>
      <BlossomWorkshopInner {...props} />
    </CommercialProvider>
  );
}
