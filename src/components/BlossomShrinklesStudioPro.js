// src/components/BlossomShrinklesStudioPro.js
// 블라썸토퍼 아틀리에 Pro v17.0 — 초고도화 슈링클스 전문 설계·드로잉·열수축 시뮬레이션·UV레진·출력 스튜디오
// - 8대 실전 품목(키링·그립톡·지비츠·머리핀·책갈피·말씀/이름태그·자석·도어벨) 실측 부자재 공차 자동 검증
// - 실제 드로잉 캔버스(아크릴마카 POSCA·유성 색연필·몽환 오일파스텔·유성 네임펜) + 좌우대칭 + 밑그림 따라그리기 + Undo/Redo
// - 용지별 이방성 X/Y 수축률 실측 등록 + 자동 역보정(구운 뒤 완벽한 정원/정비율 유지) + 두께 팽창/타공 오링 통과 검증
// - 실시간 오븐/열풍기 열수축 굽기 애니메이션(원판 100% -> 말림 -> 아크릴 압착 -> 완성 수축 + 채도 심화 + UV레진 도밍 광택)
// - A4 1:1 실측 따라그리기 도안지 PDF(1/2/4/6-up + 10cm 검정자 + 타공 십자) · 실루엣 카메오 SVG · 굽기 전/후 고객시안 PNG · 단체 출강 발주표
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Brush,
  CheckCircle2,
  Clock,
  Eraser,
  FileCode2,
  Flame,
  FlipHorizontal2,
  ImagePlus,
  Move,
  PaintBucket,
  Pause,
  Play,
  Printer,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Shapes,
  ShieldCheck,
  Trash2,
  Type,
  Users,
  Sparkles,
  Wand2,
  X
} from 'lucide-react';
import {
  SHRINKLES_ITEMS,
  SHRINKLES_MEDIA_TOOLS,
  SHRINKLES_SHEET_TYPES,
  PAPER_SIZE_PRESETS
} from './BlossomCraftSpecs';
import { useThreeViewport } from './BlossomThreeCore';
import { buildShrinkles3DScene, renderShrinklesPrecision2DCad } from './BlossomCraft3DBuilders';
import { OneEuroStabilizer } from './BlossomPrecisionVectorKernel';
import { SHRINK_BOUTIQUE_STAMPS, getShrinkBoutiqueStampDataUrl } from './BlossomPhotorealAssets';
import { renderShrinklesDiyKitSheetHtml } from './BlossomDiyKitRenderer';
import {
  POSCA_PRO_NIBS,
  refineShrinklesBlueprint,
  stabilizeStrokePoint,
  recognizeQuickShape
} from './BlossomProCreativeEngine';
import { useCommercial, applyCommercialWatermarkToCanvas, buildPrintWatermarkHtml, buildSvgWatermarkGroup } from './BlossomCommercialCore';
import BlossomVectorQuickDock from './BlossomVectorDesignerKit';
import { sendStudioToBusinessOS } from './BlossomAtelierBridge';
import {
  AdaptiveStudioFrame,
  ZoomableCanvasViewport,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';

const CUSTOM_SHEETS_KEY = 'blossom_shrinkles_custom_sheets_v17';
const SAVED_SHRINKLES_KEY = 'blossom_shrinkles_saved_projects_v17';

function uid(prefix = 'sh') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// 아이템별 외곽 재단선 SVG 패스 생성 (viewBox 0 0 240 240 기준)
function getCutContourPath(itemId, marginMm = 5) {
  const m = Math.max(2, Math.min(10, Number(marginMm) || 5));
  if (itemId === 'bookmark') {
    return `M ${74 - m} ${212 + m * 0.5} L ${74 - m} ${68 - m * 0.5} A ${46 + m} ${46 + m} 0 0 1 ${166 + m} ${68 - m * 0.5} L ${166 + m} ${212 + m * 0.5} Q 120 ${222 + m * 0.5} ${74 - m} ${212 + m * 0.5} Z`;
  }
  if (itemId === 'name_tag') {
    return `M ${86 - m} ${28 - m * 0.4} L ${154 + m} ${28 - m * 0.4} Q ${164 + m} ${28 - m * 0.4} ${164 + m} ${40} L ${164 + m} ${204 + m * 0.4} Q ${164 + m} ${216 + m * 0.4} ${154 + m} ${216 + m * 0.4} L ${86 - m} ${216 + m * 0.4} Q ${76 - m} ${216 + m * 0.4} ${76 - m} ${204 + m * 0.4} L ${76 - m} ${40} Q ${76 - m} ${28 - m * 0.4} ${86 - m} ${28 - m * 0.4} Z`;
  }
  if (itemId === 'hairpin') {
    return `M ${42 - m} ${82 - m} L ${198 + m} ${82 - m} Q ${214 + m} ${82 - m} ${214 + m} 120 Q ${214 + m} ${158 + m} ${198 + m} ${158 + m} L ${42 - m} ${158 + m} Q ${26 - m} ${158 + m} ${26 - m} 120 Q ${26 - m} ${82 - m} ${42 - m} ${82 - m} Z`;
  }
  if (itemId === 'doorbell') {
    return `M 120 ${26 - m} C ${158 + m} ${26 - m} ${192 + m} ${52 - m} ${192 + m} 102 C ${192 + m} ${154 + m} ${176 + m} ${202 + m} 120 ${210 + m} C ${64 - m} ${202 + m} ${48 - m} ${154 + m} ${48 - m} 102 C ${48 - m} ${52 - m} ${82 - m} ${26 - m} 120 ${26 - m} Z`;
  }
  if (itemId === 'griptok') {
    // 구름형 비숑 윤곽
    return `M 120 ${38 - m} C ${154 + m} ${36 - m} ${182 + m} ${58} ${184 + m} 94 C ${204 + m} ${108} ${206 + m} ${148 + m} ${182 + m} ${164 + m} C ${164 + m} ${186 + m} ${142} ${192 + m} 120 ${192 + m} C ${98} ${192 + m} ${76 - m} ${186 + m} ${58 - m} ${164 + m} C ${34 - m} ${148 + m} ${36 - m} ${108} ${56 - m} 94 C ${58 - m} ${58} ${86 - m} ${36 - m} 120 ${38 - m} Z`;
  }
  // keyring / jibbitz / magnet 라운드 윤곽
  const r = 82 + m;
  return `M ${120 - r} 120 A ${r} ${r} 0 1 0 ${120 + r} 120 A ${r} ${r} 0 1 0 ${120 - r} 120 Z`;
}


function buildShrinkStampPath(kind, cx, cy, r) {
  if (kind === 'circle') return `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx + 0.01} ${cy - r} Z`;
  if (kind === 'rect') {
    const x0 = cx - r, y0 = cy - r * 0.8, w = r * 2, h = r * 1.6, cr = 5;
    return `M ${x0 + cr} ${y0} L ${x0 + w - cr} ${y0} Q ${x0 + w} ${y0} ${x0 + w} ${y0 + cr} L ${x0 + w} ${y0 + h - cr} Q ${x0 + w} ${y0 + h} ${x0 + w - cr} ${y0 + h} L ${x0 + cr} ${y0 + h} Q ${x0} ${y0 + h} ${x0} ${y0 + h - cr} L ${x0} ${y0 + cr} Q ${x0} ${y0} ${x0 + cr} ${y0} Z`;
  }
  if (kind === 'heart') {
    return `M ${cx} ${cy + r * 0.9} C ${cx - r * 0.95} ${cy + r * 0.35} ${cx - r * 1.05} ${cy - r * 0.22} ${cx - r * 0.6} ${cy - r * 0.68} C ${cx - r * 0.3} ${cy - r * 0.95} ${cx - r * 0.06} ${cy - r * 0.68} ${cx} ${cy - r * 0.42} C ${cx + r * 0.06} ${cy - r * 0.68} ${cx + r * 0.3} ${cy - r * 0.95} ${cx + r * 0.6} ${cy - r * 0.68} C ${cx + r * 1.05} ${cy - r * 0.22} ${cx + r * 0.95} ${cy + r * 0.35} ${cx} ${cy + r * 0.9} Z`;
  }
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  if (kind === 'flower') {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const a1 = a0 + Math.PI / 5;
      const a2 = a0 + (2 * Math.PI) / 5;
      const x1 = cx + Math.cos(a0) * r * 0.42, y1 = cy + Math.sin(a0) * r * 0.42;
      const c1x = cx + Math.cos(a0 + 0.12) * r * 1.16, c1y = cy + Math.sin(a0 + 0.12) * r * 1.16;
      const c2x = cx + Math.cos(a1 + 0.18) * r * 1.16, c2y = cy + Math.sin(a1 + 0.18) * r * 1.16;
      const x2 = cx + Math.cos(a2) * r * 0.42, y2 = cy + Math.sin(a2) * r * 0.42;
      if (i === 0) pts.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)}`);
      pts.push(`C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  return `M ${cx - r * 0.65} ${cy + r * 0.42} L ${cx + r * 0.65} ${cy + r * 0.42} C ${cx + r * 0.98} ${cy + r * 0.42} ${cx + r} ${cy - r * 0.05} ${cx + r * 0.65} ${cy - r * 0.12} C ${cx + r * 0.58} ${cy - r * 0.6} ${cx + r * 0.06} ${cy - r * 0.7} ${cx - r * 0.14} ${cy - r * 0.44} C ${cx - r * 0.48} ${cy - r * 0.56} ${cx - r * 0.88} ${cy - r * 0.28} ${cx - r * 0.8} ${cy + r * 0.04} C ${cx - r * 1.02} ${cy + r * 0.12} ${cx - r * 0.94} ${cy + r * 0.42} ${cx - r * 0.65} ${cy + r * 0.42} Z`;
}

function pointsToSvgPolyline(pts) {
  if (!pts || pts.length === 0) return '';
  if (pts.length === 1) return `${pts[0].x},${pts[0].y} ${pts[0].x + 0.2},${pts[0].y + 0.2}`;
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

// 실루엣 카메오 커팅용 1:1 mm 원판 외곽선 + 타공 원 SVG 생성
function buildShrinklesCutSvg(rawW, rawH, itemSpec, cutMarginMm, holePoints, commercialState = null) {
  const contourD = getCutContourPath(itemSpec.id, cutMarginMm);
  const holesXml = holePoints
    .map((hp, i) => `  <circle id="punch_hole_${i + 1}" cx="${hp.cx}" cy="${hp.cy}" r="${hp.rSvg.toFixed(2)}" fill="none" stroke="#2563EB" stroke-width="0.6" />`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${rawW}mm" height="${rawH}mm" viewBox="0 0 240 240">
  <g id="01_SHRINKLES_OUTER_CUT">
    <path d="${contourD}" fill="none" stroke="#DC2626" stroke-width="0.7" />
  </g>
  <g id="02_PUNCH_HOLES">
${holesXml}
  </g>${buildSvgWatermarkGroup(240, 240, commercialState)}
</svg>`;
}

export default function BlossomShrinklesStudioPro({ isDark = false, onNotify }) {
  const { containerRef, mode } = useAdaptiveStudioLayout();
  const commercial = useCommercial();

  // 1. 아이템 & 용지(이방성 X/Y 수축률 커스텀 등록) 상태
  const [paperSpec, setPaperSpec] = useState(() => ({ ...PAPER_SIZE_PRESETS[0] }));
  const [contourMode, setContourMode] = useState('blank'); // 'blank' (순수 백지 기본!) | 'item'
  const [itemId, setItemId] = useState(SHRINKLES_ITEMS[0].id);
  const [itemSpec, setItemSpec] = useState(() => ({ ...SHRINKLES_ITEMS[0] }));
  const [customSheets, setCustomSheets] = useState(() => safeStorage.load(CUSTOM_SHEETS_KEY, []));
  const allSheets = useMemo(() => [...SHRINKLES_SHEET_TYPES, ...customSheets], [customSheets]);
  const [sheetId, setSheetId] = useState(SHRINKLES_SHEET_TYPES[0].id);
  const activeSheet = useMemo(() => allSheets.find((s) => s.id === sheetId) || SHRINKLES_SHEET_TYPES[0], [allSheets, sheetId]);

  // 공방 슈링클지 실측 캘리브레이션 폼 (100×100mm 테스트 시편 구운 뒤 실측값 입력)
  const [calName, setCalName] = useState('');
  const [calShrinkX, setCalShrinkX] = useState(42);
  const [calShrinkY, setCalShrinkY] = useState(40);
  const [calThick, setCalThick] = useState(0.30);
  const [anisotropicComp, setAnisotropicComp] = useState(true);

  // 2. 100% 빈 화면 시작 — 드로잉 · 도형 스탬프 · 채색 · 밑그림 · 텍스트 상태
  const [title, setTitle] = useState('새 슈링클스 도안');
  const [strokes, setStrokes] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [stickers, setStickers] = useState([]);
  const stickerImgCacheRef = useRef({});
  const [stickerTick, setStickerTick] = useState(0);
  const [textItems, setTextItems] = useState([]);
  const [selectedObjId, setSelectedObjId] = useState(null);
  const dragObjRef = useRef(null);
  const shrinkStabRef = useRef(null);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [savedProjects, setSavedProjects] = useState(() => safeStorage.load(SAVED_SHRINKLES_KEY, []));

  const [drawTool, setDrawTool] = useState('draw'); // 'draw' | 'eraser'
  const [nibId, setNibId] = useState('pc_3m');
  const [mediaId, setMediaId] = useState('posca_acrylic');
  const [penColor, setPenColor] = useState('#1F1D1B');
  const [penWidth, setPenWidth] = useState(4.2);
  const [stabilizerPct, setStabilizerPct] = useState(65);
  const [quickShapeOn, setQuickShapeOn] = useState(true);
  const [refineOpen, setRefineOpen] = useState(false);
  const [refineRawImg, setRefineRawImg] = useState(null);
  const [refineThreshold, setRefineThreshold] = useState(175);
  const [refineDarken, setRefineDarken] = useState(1.4);
  const [refinePreviewUrl, setRefinePreviewUrl] = useState('');
  const [refinedBlueprintImg, setRefinedBlueprintImg] = useState(null);
  const refineFileRef = useRef(null);
  const [mirrorDraw, setMirrorDraw] = useState(false);
  const [underlayUrl, setUnderlayUrl] = useState('');
  const [underlayOpacity, setUnderlayOpacity] = useState(35);
  const [showUnderlay, setShowUnderlay] = useState(true);
  const [newTextInput, setNewTextInput] = useState('');

  // 3. 재단 · 타공 · 열수축 굽기 애니메이션 · UV레진 도밍 · 부자재 프리뷰
  const [viewMode, setViewMode] = useState('sketch'); // 'sketch' | 'bake' | 'class_order'
  const [leftTab, setLeftTab] = useState('draw'); // 'draw' | 'sheet' | 'vault'
  const [rightTab, setRightTab] = useState('physics'); // 'physics' | 'resin' | 'export'

  const [cutMarginMm, setCutMarginMm] = useState(5);
  const [punchMm, setPunchMm] = useState(6.0);
  const [holeMode, setHoleMode] = useState('none'); // 기본 백지: 타공 없음 ('none' | 'top' | 'dual_tb')
  const [autoRotate3D, setAutoRotate3D] = useState(false);
  const threeHostRef = useRef(null);
  const [oringMm] = useState(6);
  const [uvResinOn, setUvResinOn] = useState(true);
  const [showHardwareMockup, setShowHardwareMockup] = useState(true);

  // 열수축 실시간 애니메이션 (0% 원판 -> 100% 완성 수축)
  const [bakeProgress, setBakeProgress] = useState(100);
  const [bakePlaying, setBakePlaying] = useState(false);

  // UV 램프 경화 타이머 & 단체 출강 계산
  const [uvTimerSec, setUvTimerSec] = useState(60);
  const [uvTimerRunning, setUvTimerRunning] = useState(false);
  const [studentCount, setStudentCount] = useState(20);
  const [printUpCount, setPrintUpCount] = useState(4);
  const [printableBrightBoost, setPrintableBrightBoost] = useState(false);
  const [mirrorForRoughSide, setMirrorForRoughSide] = useState(false);

  const canvasRef = useRef(null);
  const [underlayImgObj, setUnderlayImgObj] = useState(null);
  const underlayFileRef = useRef(null);
  const isDrawingRef = useRef(false);
  const activeStrokeIdRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  // 열수축 애니메이션 프레임 루프
  useEffect(() => {
    if (!bakePlaying) return undefined;
    const id = setInterval(() => {
      setBakeProgress((p) => {
        if (p >= 100) {
          setBakePlaying(false);
          return 100;
        }
        return Math.min(100, p + 2);
      });
    }, 55);
    return () => clearInterval(id);
  }, [bakePlaying]);

  // UV 경화 타이머
  useEffect(() => {
    if (!uvTimerRunning) return undefined;
    const id = setInterval(() => {
      setUvTimerSec((s) => (s <= 1 ? (setUvTimerRunning(false), 0) : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [uvTimerRunning]);

  const activeMedia = useMemo(
    () => SHRINKLES_MEDIA_TOOLS.find((m) => m.id === mediaId) || SHRINKLES_MEDIA_TOOLS[0],
    [mediaId]
  );

  // 핵심 열수축 · 이방성 역산 · 타공 · UV레진 · 부자재 물리 계산 엔진
  const physics = useMemo(() => {
    const rx = Math.max(0.25, Math.min(0.65, (Number(activeSheet.shrinkX) || 42) / 100));
    const ry = Math.max(0.25, Math.min(0.65, (Number(activeSheet.shrinkY) || 40) / 100));
    const targetW = Math.max(15, Number(itemSpec.targetW) || 45);
    const targetH = Math.max(15, Number(itemSpec.targetH) || 45);

    // 원판 따라그리기 실측 크기 (이방성 보정 ON 시 X/Y 각각 역산!)
    const rawW = Number((targetW / rx).toFixed(1));
    const rawH = Number((targetH / (anisotropicComp ? ry : rx)).toFixed(1));

    // 두께 팽창 (부피 보존: T_post = T_pre / (rx * ry))
    const preThick = Number(activeSheet.thicknessMm) || 0.30;
    const postThick = Number((preThick / (rx * ry)).toFixed(2));

    // 타공 수축 계산
    const effPunch = holeMode === 'none' ? 0 : Number(punchMm) || 6.0;
    const postHoleX = Number((effPunch * rx).toFixed(2));
    const postHoleY = Number((effPunch * ry).toFixed(2));
    const minPostHole = Math.min(postHoleX, postHoleY);

    // UV 레진 도밍량 (완성 면적 cm² × 0.145g, 도밍 높이 1.2mm 기준)
    const shapeFill = ['bookmark', 'name_tag'].includes(itemSpec.id) ? 0.88 : 0.76;
    const postAreaCm2 = Number(((targetW * targetH * shapeFill) / 100).toFixed(1));
    const uvResinG = uvResinOn ? Number((postAreaCm2 * 0.145).toFixed(2)) : 0;

    // A4(210×297mm) 1장당 원판 최대 배치 개수
    const perRow = Math.max(1, Math.floor(194 / Math.max(20, rawW + 6)));
    const perCol = Math.max(1, Math.floor(280 / Math.max(20, rawH + 6)));
    const piecesPerA4 = Math.max(1, perRow * perCol);

    // 실전 안전 진단 경고 리스트
    const warnings = [];
    if (holeMode !== 'none' && minPostHole < (oringMm >= 8 ? 2.8 : 2.3)) {
      warnings.push({ level: 'error', text: `[오링 통과 불가] Ø${effPunch}mm 타공 -> 구운 후 Ø${minPostHole}mm: ${oringMm}mm 오링이 안 들어갑니다. 원판 Ø6mm 이상 펀치를 사용하세요.` });
    }
    if (holeMode !== 'none' && cutMarginMm < 4) {
      warnings.push({ level: 'warn', text: `[타공 찢어짐 주의] 재단 여백(${cutMarginMm}mm)이 좁아 열수축 시 구멍 주변이 끊어질 수 있습니다 (5mm 이상 권장).` });
    }
    if (itemSpec.mountW > 0 && (targetW < itemSpec.mountW + 4 || targetH < itemSpec.mountH + 4)) {
      warnings.push({ level: 'error', text: `[부자재 노출 경고] 완성(${targetW}×${targetH}mm)이 뒷면 부자재(${itemSpec.mountW}×${itemSpec.mountH}mm)보다 작거나 딱 맞습니다. 목표 크기를 +6mm 이상 키우세요.` });
    }
    if (activeSheet.id === 'clear_crystal' && !activeMedia.allowedOnClear) {
      warnings.push({ level: 'error', text: `[채색 불량 경고] 투명 클리어 용지는 ${activeMedia.name}가 묻지 않습니다. 아크릴마카(POSCA)를 쓰거나 사포(#600)로 문지른 반투명 용지를 선택하세요.` });
    }
    if (!uvResinOn && (mediaId === 'colored_pencil' || mediaId === 'oil_pastel')) {
      warnings.push({ level: 'warn', text: `[번짐 주의] ${activeMedia.name}은 굽고 난 뒤에도 손에 묻어날 수 있습니다. UV레진 도밍 마감을 권장합니다.` });
    }

    const sheetCostPerPiece = Math.round((activeSheet.costPerA4 || 1100) / piecesPerA4);
    const resinCostPerPiece = uvResinOn ? Math.round(uvResinG * 140) : 0;
    const unitCost = sheetCostPerPiece + resinCostPerPiece + (itemSpec.hardwareCost || 700) + 250;
    const recPrice = Math.ceil((unitCost * 4.0 + 4000) / 1000) * 1000;

    return {
      rx, ry, targetW, targetH, rawW, rawH, preThick, postThick,
      effPunch, postHoleX, postHoleY, minPostHole,
      postAreaCm2, uvResinG, piecesPerA4, warnings, unitCost, recPrice
    };
  }, [activeSheet, itemSpec, anisotropicComp, holeMode, punchMm, oringMm, cutMarginMm, uvResinOn, activeMedia, mediaId]);

  // 타공 좌표 계산 (SVG 240×240 좌표계 — 외곽선 내부 안전 여백 준수!)
  const holePoints = useMemo(() => {
    if (holeMode === 'none') return [];
    const rSvg = Math.max(3.2, (physics.effPunch / Math.max(30, physics.rawW)) * 164 * 0.5);
    const topByItem = {
      name_tag: 42,
      bookmark: 46,
      doorbell: 44,
      griptok: 56,
      hairpin: 94,
      keyring: 52,
      jibbitz: 52,
      magnet: 52
    };
    const topY = topByItem[itemSpec.id] || 52;
    if (holeMode === 'dual_tb') {
      const botY = itemSpec.id === 'doorbell' ? 194 : 188;
      return [
        { cx: 120, cy: topY, rSvg },
        { cx: 120, cy: botY, rSvg }
      ];
    }
    return [{ cx: 120, cy: topY, rSvg }];
  }, [holeMode, physics.effPunch, physics.rawW, itemSpec.id]);

  // 단체 출강 발주표 계산
  const classOrder = useMemo(() => {
    const n = Math.max(1, Number(studentCount) || 1);
    const a4SheetsNeeded = Math.max(1, Math.ceil((n * 1.15) / physics.piecesPerA4));
    const totalResinG = Number((physics.uvResinG * n * 1.15).toFixed(1));
    const resinBottles25g = totalResinG > 0 ? Math.max(1, Math.ceil(totalResinG / 25)) : 0;
    const totalCost = physics.unitCost * n;
    return { n, a4SheetsNeeded, totalResinG, resinBottles25g, totalCost };
  }, [studentCount, physics]);

  const handleSelectItem = (id) => {
    if (id === 'blank') {
      setContourMode('blank');
      setHoleMode('none');
      notify('순수 백지 원판으로 전환되었습니다.');
      return;
    }
    const found = SHRINKLES_ITEMS.find((x) => x.id === id);
    if (!found) return;
    setContourMode('item');
    setItemId(id);
    setItemSpec({ ...found });
    setHoleMode(found.holeMode);
    if (found.punchMm > 0) setPunchMm(found.punchMm);
    notify(`[${found.name}] 외곽 재단선 (${found.targetW}×${found.targetH}mm) 적용 완료`);
  };

  const handleAddShapeStamp = (kind) => {
    pushUndo();
    const r = 28;
    const cx = 120 + Math.round((Math.random() - 0.5) * 20);
    const cy = 120 + Math.round((Math.random() - 0.5) * 20);
    const ns = {
      id: uid('shv'),
      kind,
      cx,
      cy,
      r,
      fill: penColor,
      stroke: '#1F1D1B',
      strokeWidth: 2.2,
      d: buildShrinkStampPath(kind, cx, cy, r)
    };
    setShapes((prev) => [...prev, ns]);
    setSelectedObjId(ns.id);
    setDrawTool('move');
    setViewMode('sketch');
    notify('도형 스탬프 추가됨 — 드래그로 위치를 옮기거나 색칠해 보세요.');
  };

  useEffect(() => {
    stickers.forEach((sk) => {
      if (sk.src && !stickerImgCacheRef.current[sk.src]) {
        const im = new Image();
        im.onload = () => {
          stickerImgCacheRef.current[sk.src] = im;
          setStickerTick((t) => t + 1);
        };
        im.src = sk.src;
      }
    });
  }, [stickers]);

  const handleAddBoutiqueStamp = (st) => {
    const src = getShrinkBoutiqueStampDataUrl(st.id);
    if (!src) return;
    pushUndo();
    const ns = {
      id: uid('shst'),
      stampId: st.id,
      name: st.name,
      src,
      x: 72 + Math.round((Math.random() - 0.5) * 16),
      y: 72 + Math.round((Math.random() - 0.5) * 16),
      w: 96,
      h: 96
    };
    setStickers((prev) => [...prev, ns]);
    setSelectedObjId(ns.id);
    setDrawTool('move');
    setViewMode('sketch');
    notify(`부티크 일러스트 [${st.name}] 추가됨 — 드래그로 위치를 조절하세요.`);
  };

  const pushUndo = useCallback(() => {
    setUndoStack((u) => [{ strokes, shapes, stickers, textItems }, ...u.slice(0, 24)]);
    setRedoStack([]);
  }, [strokes, shapes, stickers, textItems]);

  const handleUndo = () => {
    if (!undoStack.length) return;
    const [prev, ...rest] = undoStack;
    setRedoStack((r) => [{ strokes, shapes, stickers, textItems }, ...r.slice(0, 24)]);
    setUndoStack(rest);
    setStrokes(prev.strokes || []);
    setShapes(prev.shapes || []);
    setStickers(prev.stickers || []);
    setTextItems(prev.textItems || []);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const [next, ...rest] = redoStack;
    setUndoStack((u) => [{ strokes, shapes, stickers, textItems }, ...u.slice(0, 24)]);
    setRedoStack(rest);
    setStrokes(next.strokes || []);
    setShapes(next.shapes || []);
    setStickers(next.stickers || []);
    setTextItems(next.textItems || []);
  };

  // 캔버스 실제 프리핸드 드로잉 / 지우개 포인터 핸들러
  const getSvgCoords = (e) => {
    const c = canvasRef.current;
    if (!c) return { x: 120, y: 120 };
    const rect = c.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 560;
    const boardW = contourMode === 'blank' ? paperSpec.w : Math.max(60, Math.round(physics.rawW + 24));
    const boardH = contourMode === 'blank' ? paperSpec.h : Math.max(60, Math.round(physics.rawH + 24));
    const padL = 42, padT = 36, padR = 24, padB = 34;
    const scale = Math.min((720 - padL - padR) / boardW, (560 - padT - padB) / boardH);
    const offX = padL + (720 - padL - padR - boardW * scale) / 2;
    const offY = padT + (560 - padT - padB - boardH * scale) / 2;
    const artS = Math.min((boardW * scale) / 240, (boardH * scale) / 240);
    const artOx = offX + (boardW * scale - 240 * artS) / 2;
    const artOy = offY + (boardH * scale - 240 * artS) / 2;
    return {
      x: Math.max(0, Math.min(240, (cx - artOx) / artS)),
      y: Math.max(0, Math.min(240, (cy - artOy) / artS))
    };
  };

  const handleCanvasPointerDown = (e) => {
    if (viewMode !== 'sketch') return;
    const pt = getSvgCoords(e);
    const ctx = canvasRef.current?.getContext('2d');
    if (drawTool === 'fill') {
      if (ctx) {
        for (let i = shapes.length - 1; i >= 0; i--) {
          if (ctx.isPointInPath(new Path2D(shapes[i].d), pt.x, pt.y)) {
            pushUndo();
            setShapes((prev) => prev.map((s) => (s.id === shapes[i].id ? { ...s, fill: penColor } : s)));
            setSelectedObjId(shapes[i].id);
            return;
          }
        }
      }
      for (let i = textItems.length - 1; i >= 0; i--) {
        const tx = textItems[i];
        if (Math.abs(pt.x - tx.x) < 42 && Math.abs(pt.y - tx.y) < 14) {
          pushUndo();
          setTextItems((prev) => prev.map((t) => (t.id === tx.id ? { ...t, color: penColor } : t)));
          setSelectedObjId(tx.id);
          return;
        }
      }
      return;
    }
    if (drawTool === 'move') {
      for (let i = stickers.length - 1; i >= 0; i--) {
        const sk = stickers[i];
        if (pt.x >= sk.x && pt.x <= sk.x + sk.w && pt.y >= sk.y && pt.y <= sk.y + sk.h) {
          pushUndo();
          setSelectedObjId(sk.id);
          dragObjRef.current = { type: 'sticker', id: sk.id, sx: pt.x, sy: pt.y, ox: sk.x, oy: sk.y };
          return;
        }
      }
      for (let i = textItems.length - 1; i >= 0; i--) {
        const tx = textItems[i];
        if (Math.abs(pt.x - tx.x) < 42 && Math.abs(pt.y - tx.y) < 14) {
          pushUndo();
          setSelectedObjId(tx.id);
          dragObjRef.current = { type: 'text', id: tx.id, sx: pt.x, sy: pt.y, ox: tx.x, oy: tx.y };
          return;
        }
      }
      if (ctx) {
        for (let i = shapes.length - 1; i >= 0; i--) {
          const s = shapes[i];
          if (ctx.isPointInPath(new Path2D(s.d), pt.x, pt.y)) {
            pushUndo();
            setSelectedObjId(s.id);
            dragObjRef.current = { type: 'shape', id: s.id, sx: pt.x, sy: pt.y, ox: s.cx, oy: s.cy };
            return;
          }
        }
      }
      setSelectedObjId(null);
      return;
    }
    if (drawTool === 'eraser') {
      pushUndo();
      setStrokes((prev) =>
        prev.filter((st) => !st.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 10))
      );
      if (ctx) {
        setShapes((prev) => prev.filter((s) => !ctx.isPointInPath(new Path2D(s.d), pt.x, pt.y)));
      }
      setStickers((prev) => prev.filter((sk) => !(pt.x >= sk.x && pt.x <= sk.x + sk.w && pt.y >= sk.y && pt.y <= sk.y + sk.h)));
      setTextItems((prev) => prev.filter((tx) => Math.hypot(tx.x - pt.x, tx.y - pt.y) > 18));
      return;
    }
    pushUndo();
    shrinkStabRef.current = new OneEuroStabilizer(stabilizerPct);
    shrinkStabRef.current.filter(pt.x, pt.y, Date.now());
    isDrawingRef.current = true;
    const newId = uid('st');
    activeStrokeIdRef.current = newId;
    const baseStroke = {
      id: newId,
      nibId,
      mediaId,
      color: penColor,
      width: penWidth,
      points: [pt]
    };
    if (mirrorDraw) {
      const mId = uid('stm');
      baseStroke.mirrorPairId = mId;
      setStrokes((prev) => [
        ...prev,
        baseStroke,
        { id: mId, nibId, mediaId, color: penColor, width: penWidth, points: [{ x: 240 - pt.x, y: pt.y }] }
      ]);
    } else {
      setStrokes((prev) => [...prev, baseStroke]);
    }
  };

  const handleCanvasPointerMove = (e) => {
    if (viewMode !== 'sketch') return;
    const pt = getSvgCoords(e);
    if (dragObjRef.current) {
      const d = dragObjRef.current;
      const dx = pt.x - d.sx;
      const dy = pt.y - d.sy;
      if (d.type === 'sticker') {
        setStickers((prev) => prev.map((sk) => (sk.id === d.id ? { ...sk, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) } : sk)));
      } else if (d.type === 'text') {
        setTextItems((prev) => prev.map((t) => (t.id === d.id ? { ...t, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) } : t)));
      } else if (d.type === 'shape') {
        setShapes((prev) => prev.map((s) => (s.id === d.id ? { ...s, cx: Math.round(d.ox + dx), cy: Math.round(d.oy + dy), d: buildShrinkStampPath(s.kind, Math.round(d.ox + dx), Math.round(d.oy + dy), s.r) } : s)));
      }
      return;
    }
    if (!isDrawingRef.current) return;
    const sid = activeStrokeIdRef.current;
    setStrokes((prev) => {
      const target = prev.find((s) => s.id === sid);
      if (!target) return prev;
      const last = target.points[target.points.length - 1];
      const stPt = shrinkStabRef.current ? shrinkStabRef.current.filter(pt.x, pt.y, Date.now()) : stabilizeStrokePoint(last, pt, stabilizerPct);
      if (last && Math.hypot(last.x - stPt.x, last.y - stPt.y) < 1.3) return prev;
      const mId = target.mirrorPairId;
      return prev.map((s) => {
        if (s.id === sid) return { ...s, points: [...s.points, stPt] };
        if (mId && s.id === mId) return { ...s, points: [...s.points, { x: 240 - stPt.x, y: stPt.y }] };
        return s;
      });
    });
  };

  const handleCanvasPointerUp = () => {
    dragObjRef.current = null;
    const sid = activeStrokeIdRef.current;
    isDrawingRef.current = false;
    activeStrokeIdRef.current = null;
    if (!sid || !quickShapeOn) return;
    setStrokes((prev) => {
      const target = prev.find((s) => s.id === sid);
      if (!target || (target.points?.length || 0) < 8) return prev;
      const rec = recognizeQuickShape(target.points);
      if (!rec) return prev;
      let cleanPts = null;
      if (rec.shapeType === 'line') {
        cleanPts = [{ x: rec.x1, y: rec.y1 }, { x: rec.x2, y: rec.y2 }];
      } else if (rec.shapeType === 'circle' || rec.shapeType === 'ellipse') {
        cleanPts = rec.points;
      } else if (rec.shapeType === 'rect') {
        cleanPts = [
          { x: rec.x, y: rec.y }, { x: rec.x + rec.w, y: rec.y },
          { x: rec.x + rec.w, y: rec.y + rec.h }, { x: rec.x, y: rec.y + rec.h }, { x: rec.x, y: rec.y }
        ];
      } else if (rec.shapeType === 'triangle' && rec.verts) {
        cleanPts = [...rec.verts, rec.verts[0]];
      }
      if (!cleanPts) return prev;
      notify(rec.label);
      return prev.map((s) => {
        if (s.id === sid) return { ...s, points: cleanPts };
        if (target.mirrorPairId && s.id === target.mirrorPairId) {
          return { ...s, points: cleanPts.map((p) => ({ x: 240 - p.x, y: p.y })) };
        }
        return s;
      });
    });
  };

  const handleAddTextLayer = () => {
    const txt = newTextInput.trim();
    if (!txt) return;
    pushUndo();
    setTextItems((prev) => [
      ...prev,
      { id: uid('tx'), text: txt, x: 120, y: 105 + prev.length * 20, size: 13, color: penColor, weight: 800 }
    ]);
    setNewTextInput('');
    notify(`레터링 "${txt}" 추가됨`);
  };

  useEffect(() => {
    if (!refineOpen || !refineRawImg) return;
    const res = refineShrinklesBlueprint(refineRawImg, { threshold: refineThreshold, lineDarken: refineDarken, removePaperBg: true });
    setRefinePreviewUrl(res.refinedUrl);
  }, [refineOpen, refineRawImg, refineThreshold, refineDarken]);

  const handleRefineFileSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setRefineRawImg(im);
        setRefineThreshold(175);
        setRefineDarken(1.4);
        setRefineOpen(true);
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleApplyRefinedBlueprint = () => {
    if (!refinePreviewUrl) return;
    const im = new Image();
    im.onload = () => {
      setRefinedBlueprintImg(im);
      setRefineOpen(false);
      setViewMode('sketch');
      notify('기존 도안을 선명한 잉크 선화로 정밀화했습니다! 아래로 POSCA/색연필 채색하세요.');
    };
    im.src = refinePreviewUrl;
  };

  useEffect(() => {
    if (!underlayUrl) { setUnderlayImgObj(null); return; }
    const im = new Image();
    im.onload = () => setUnderlayImgObj(im);
    im.src = underlayUrl;
  }, [underlayUrl]);

  const handleUploadUnderlay = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setUnderlayUrl(String(reader.result || ''));
      setShowUnderlay(true);
      notify('따라그리기 밑그림 로드 완료 — 투명도를 조절해 위에서 바로 그리세요.');
    };
    reader.readAsDataURL(file);
  };

  // 공방 실측 슈링클지 캘리브레이션 저장
  const handleSaveCustomSheet = () => {
    if (!calName.trim()) return notify('슈링클지 브랜드명을 입력해 주세요.');
    const item = {
      id: uid('csheet'),
      name: `${calName.trim()} (X:${calShrinkX}% Y:${calShrinkY}%)`,
      shrinkX: Number(calShrinkX) || 42,
      shrinkY: Number(calShrinkY) || 40,
      thicknessMm: Number(calThick) || 0.30,
      bgHex: '#F7F5F2',
      opacity: 0.90,
      bakeTempC: 155,
      costPerA4: 1100,
      custom: true
    };
    const next = [item, ...customSheets].slice(0, 16);
    setCustomSheets(next);
    safeStorage.save(CUSTOM_SHEETS_KEY, next);
    setSheetId(item.id);
    setCalName('');
    notify(`실측 슈링클지 [${item.name}] 저장 완료!`);
  };

  const handleSaveProjectVault = () => {
    const proj = {
      id: uid('shproj'),
      title,
      itemId,
      itemSpec,
      sheetId,
      strokes,
      textItems,
      holeMode,
      punchMm,
      cutMarginMm,
      uvResinOn,
      savedAt: new Date().toISOString()
    };
    const next = [proj, ...savedProjects.filter((x) => x.title !== title)].slice(0, 20);
    setSavedProjects(next);
    safeStorage.save(SAVED_SHRINKLES_KEY, next);
    notify(`[${title}] 슈링클스 보관함에 저장 완료`);
  };

  // A4 1:1 실측 따라그리기 도안지 PDF 인쇄 (자동 원판 확대 + 이방성 보정 + 10cm 검정자 + 타공 십자)
  const handlePrintTracingSheetPdf = () => {
    const win = window.open('', '_blank', 'width=980,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const contourD = contourMode === 'blank' ? '' : getCutContourPath(itemSpec.id, cutMarginMm);
    const shapesXml = shapes.map((s) => `<path d="${s.d}" fill="${s.fill || 'none'}" stroke="${s.stroke || '#1F1D1B'}" stroke-width="${s.strokeWidth || 2}" />`).join('');
    const strokesXml = shapesXml + strokes
      .map((st) => {
        const m = SHRINKLES_MEDIA_TOOLS.find((x) => x.id === st.mediaId) || SHRINKLES_MEDIA_TOOLS[0];
        return `<polyline points="${pointsToSvgPolyline(st.points)}" fill="none" stroke="${st.color}" stroke-width="${st.width}" stroke-linecap="round" stroke-linejoin="round" opacity="${Math.min(1, m.preAlpha + 0.15)}" />`;
      })
      .join('');
    const textsXml = textItems
      .map((t) => `<text x="${t.x}" y="${t.y}" text-anchor="middle" font-size="${t.size}" font-weight="${t.weight}" fill="${t.color}">${t.text}</text>`)
      .join('');
    const holesXml = holePoints
      .map((hp) => `<circle cx="${hp.cx}" cy="${hp.cy}" r="${hp.rSvg.toFixed(2)}" fill="none" stroke="#DC2626" stroke-width="0.9" /><line x1="${hp.cx - 5}" y1="${hp.cy}" x2="${hp.cx + 5}" y2="${hp.cy}" stroke="#DC2626" stroke-width="0.6" /><line x1="${hp.cx}" y1="${hp.cy - 5}" x2="${hp.cx}" y2="${hp.cy + 5}" stroke="#DC2626" stroke-width="0.6" />`)
      .join('');

    const html = renderShrinklesDiyKitSheetHtml({
      title, itemSpec, activeSheet, physics, contourD, strokesXml, textsXml, holesXml, holeMode, activeMedia, uvResinOn,
      printUpCount,
      printableBrightBoost: printableBrightBoost || activeSheet.id === 'inkjet_matte',
      refinedUrl: refinePreviewUrl && refinedBlueprintImg ? refinePreviewUrl : '',
      mirrorForRoughSide,
      watermarkHtml: buildPrintWatermarkHtml(commercial)
    });
    win.document.write(html);
    win.document.close();
  };

  // 고객 시안 & 굽기 전/후 비교 PNG 저장
  const handleExportProofPng = () => {
    const srcC = viewMode === 'bake' ? threeHostRef.current?.querySelector('canvas') : canvasRef.current;
    if (!srcC) return notify('캔버스 또는 열수축 화면에서 저장해 주세요.');
    {
      const c = document.createElement('canvas');
      c.width = 1080; c.height = 1080;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, 1080, 1080);
      ctx.drawImage(srcC, 60, 60, 960, 746);
      ctx.fillStyle = '#2C2623';
      ctx.font = '900 32px Pretendard, sans-serif';
      ctx.fillText(`BLOSSOM SHRINKLES — ${title}`, 76, 900);
      ctx.font = '600 22px Pretendard, sans-serif';
      ctx.fillStyle = '#6B5E57';
      ctx.fillText(`품목: ${itemSpec.name} | 원판 ${physics.rawW}×${physics.rawH}mm -> 완성 ${physics.targetW}×${physics.targetH}mm (두께 ${physics.postThick}mm)`, 76, 946);
      ctx.fillText(`용지: ${activeSheet.name} | 마감: ${uvResinOn ? `UV레진 도밍 (${physics.uvResinG}g)` : '무광 마감'} | @blossom_topper_`, 76, 988);
      applyCommercialWatermarkToCanvas(ctx, 1080, 1080, commercial);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = `${title.replace(/\s+/g, '_')}_슈링클스시안.png`;
      a.click();
      notify('슈링클스 실측 시안 PNG가 저장되었습니다.');
    }
  };

  const bakeStageText =
    bakeProgress < 10
      ? '원판 상태 (100% · 가위 재단 & 타공 완료)'
      : bakeProgress < 45
      ? `오븐/열풍기 가열 중 (${activeSheet.bakeTempC}°C · 수축 및 말림 시작)`
      : bakeProgress < 80
      ? '최대 수축 진행 중 (말렸다가 서서히 펴지는 구간)'
      : bakeProgress < 98
      ? '꺼낸 직후 아크릴판 10초 수직 압착 평탄화'
      : `완성 (${physics.targetW}×${physics.targetH}mm · 두께 ${physics.postThick}mm${uvResinOn ? ' · UV레진 도밍' : ''})`;

  const ui = {
    bg: isDark ? 'bg-[#151316] text-[#F5F0F4]' : 'bg-[#F8F5F7] text-[#2A2229]',
    panel: isDark ? 'bg-[#1E1A20]' : 'bg-white',
    subPanel: isDark ? 'bg-[#262129] border-white/10' : 'bg-[#FAF6F9] border-[#E8DFE6]',
    border: isDark ? 'border-white/10' : 'border-[#E6DCE4]',
    muted: isDark ? 'text-[#A89AA5]' : 'text-[#756672]',
    btn: isDark ? 'bg-[#2B252E] hover:bg-[#352E38] border-white/10 text-[#F5F0F4]' : 'bg-white hover:bg-[#F3EBF1] border-[#DFD4DC] text-[#2A2229]',
    btnActive: 'bg-[#6E4E65] text-white border-[#6E4E65]',
    input: isDark ? 'bg-[#151217] border-white/15 text-white' : 'bg-white border-[#D9CCD6] text-[#2A2229]'
  };

  const contourPath = contourMode === 'blank' ? '' : getCutContourPath(itemSpec.id, cutMarginMm);

  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === 'bake',
    isDark,
    bgHex: bakeProgress > 12 && bakeProgress < 84 ? '#35221A' : (isDark ? '#18141A' : '#F3EDF2'),
    autoRotate: autoRotate3D,
    initialYaw: 0.35,
    initialPitch: 0.22,
    initialDist: 4.8,
    onSceneBuild: (THREE, root, bundle) => {
      buildShrinkles3DScene(THREE, root, bundle, itemSpec, activeSheet, contourPath, strokes, textItems, holePoints, {
        bakeProgress,
        physics,
        uvResinOn,
        showHardwareMockup,
        refinedBlueprintImg,
        shapes,
        stickers,
        imgCache: stickerImgCacheRef.current
      });
    },
    deps: [itemSpec, activeSheet, contourPath, strokes, shapes, stickers, textItems, holePoints, bakeProgress, physics, uvResinOn, showHardwareMockup, refinedBlueprintImg, stickerTick]
  });

  useEffect(() => {
    if ((viewMode !== 'sketch' && viewMode !== 'cut_xray') || !canvasRef.current) return;
    renderShrinklesPrecision2DCad(canvasRef.current, itemSpec, activeSheet, contourPath, strokes, textItems, holePoints, {
      physics,
      mirrorDraw,
      underlayImg: underlayImgObj,
      underlayOpacity,
      showUnderlay,
      refinedBlueprintImg,
      shapes,
      stickers,
      imgCache: stickerImgCacheRef.current,
      selectedObjId,
      paperW: contourMode === 'blank' ? paperSpec.w : null,
      paperH: contourMode === 'blank' ? paperSpec.h : null,
      cutPreviewMode: viewMode === 'cut_xray',
      isDark
    });
  }, [viewMode, itemSpec, activeSheet, contourPath, contourMode, paperSpec, strokes, shapes, stickers, textItems, selectedObjId, holePoints, physics, mirrorDraw, underlayImgObj, underlayOpacity, showUnderlay, refinedBlueprintImg, isDark, stickerTick]);
  const uvTimerStr = `${String(Math.floor(uvTimerSec / 60)).padStart(2, '0')}:${String(uvTimerSec % 60).padStart(2, '0')}`;
  const quickSwatches = ['#1F1D1B', '#FFFFFF', '#DC2626', '#F472B6', '#FB923C', '#FACC15', '#4ADE80', '#38BDF8', '#818CF8', '#A78BFA', '#FDE2C8', '#9A6B4F'];

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 w-full">
      <div className="flex items-center justify-between gap-1.5 flex-nowrap min-w-0">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-[#6E4E65] text-white font-mono text-[10px] font-black tracking-wider shrink-0">SHRINKLES PRO</span>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={`h-[30px] px-2 rounded-lg border text-[12px] font-extrabold outline-none w-24 xl:w-36 min-w-0 ${ui.input}`} />
          <button type="button" disabled={!undoStack.length} onClick={handleUndo} className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}><RotateCcw className="w-3.5 h-3.5" /></button>
          <button type="button" disabled={!redoStack.length} onClick={handleRedo} className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0 ${ui.btn}`}><RotateCw className="w-3.5 h-3.5" /></button>
        </div>
        <div className="flex sm:hidden items-center gap-1 flex-nowrap shrink-0">
          <button type="button" onClick={handleSaveProjectVault} className={`h-[30px] px-2 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Save className="w-3.5 h-3.5" /> 저장
          </button>
          <button type="button" onClick={handlePrintTracingSheetPdf} className={`h-[30px] px-2 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
            <Printer className="w-3.5 h-3.5" /> 1:1 PDF
          </button>
        </div>
      </div>

      <div className={`flex items-center p-0.5 rounded-xl border overflow-x-auto no-sb ${ui.subPanel}`}>
        {[
          { id: 'sketch', label: '1. 2D원판' },
          { id: 'cut_xray', label: '커팅선' },
          { id: 'bake', label: '2. 열수축' },
          { id: 'class_order', label: `3. 출강(${studentCount}명)` }
        ].map((vm) => (
          <button
            key={vm.id}
            type="button"
            onClick={() => {
              setViewMode(vm.id);
              if (vm.id === 'bake' && bakeProgress === 0) {
                setBakePlaying(true);
              }
            }}
            className={`flex-1 sm:flex-none h-[28px] sm:h-[26px] px-2 sm:px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer whitespace-nowrap ${viewMode === vm.id ? ui.btnActive : ui.muted}`}
          >
            {vm.label}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1.5 flex-nowrap shrink-0">
        <button type="button" onClick={handleSaveProjectVault} className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
          <Save className="w-3.5 h-3.5" /> 저장
        </button>
        <button
          type="button"
          onClick={() => { triggerFileDownload(buildShrinklesCutSvg(physics.rawW, physics.rawH, itemSpec, cutMarginMm, holePoints, commercial), `${title.replace(/\s+/g, '_')}_SilhouetteCut.svg`, 'image/svg+xml'); }}
          className={`h-[30px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
        >
          <FileCode2 className="w-3.5 h-3.5 text-[#6E4E65]" /> 커팅SVG
        </button>
        <button type="button" onClick={handlePrintTracingSheetPdf} className={`h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
          <Printer className="w-3.5 h-3.5" /> 1:1 도안PDF
        </button>
      </div>
    </div>
  );

  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-sb ${ui.subPanel}`}>
      <select
        value={paperSpec.id}
        onChange={(e) => {
          const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
          if (ps) { setPaperSpec({ ...ps }); notify(`원판 용지 → ${ps.label} (${ps.w}×${ps.h}mm)`); }
        }}
        className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold outline-none cursor-pointer shrink-0 ${ui.input}`}
      >
        {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
      </select>
      <span className={`text-[10px] font-mono font-black uppercase shrink-0 mx-1 ${ui.muted}`}>외곽</span>
      <button type="button" onClick={() => handleSelectItem('blank')} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${contourMode === 'blank' ? ui.btnActive : ui.btn}`}>
        백지(자유)
      </button>
      {SHRINKLES_ITEMS.map((it) => (
        <button key={it.id} type="button" onClick={() => handleSelectItem(it.id)} title={it.desc} className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer ${contourMode === 'item' && itemId === it.id ? ui.btnActive : ui.btn}`}>
          {it.short}
        </button>
      ))}
    </div>
  );

  const leftPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'draw', label: '채색·밑그림' },
          { id: 'sheet', label: '용지·수축률' },
          { id: 'vault', label: `보관(${savedProjects.length})` }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setLeftTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${leftTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {leftTab === 'draw' && (
          <>
            {/* 기존 보유 도안 정밀화 버튼 */}
            <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#6E4E65] dark:text-[#DFB8D3] flex items-center gap-1">
                <Wand2 className="w-3.5 h-3.5" /> 기존 도안 선화 정밀화
              </div>
              <p className={`text-[10px] leading-snug ${ui.muted}`}>
                가지고 있는 스케치·컬러링 도안을 올리면 노이즈를 제거하고 선명한 잉크 선화로 정밀화합니다.
              </p>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => refineFileRef.current?.click()} className={`flex-1 h-[30px] rounded-lg text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnActive}`}>
                  <Sparkles className="w-3 h-3" /> 기존 도안 정밀화
                </button>
                {refinedBlueprintImg && (
                  <button type="button" onClick={() => setRefinedBlueprintImg(null)} className="px-2 h-[30px] rounded-lg border border-rose-500/30 text-rose-500 text-[10px] font-bold cursor-pointer">제거</button>
                )}
              </div>
            </div>

            {/* POSCA 아크릴마카 펜촉 세분화 8종 (PC-1MR 0.7mm ~ PC-8K 8mm 납작 끌촉 · 색연필 · 오일파스텔 · 붓펜) */}
            <div className="space-y-1">
              <span className={`text-[10px] font-mono font-bold uppercase ${ui.muted}`}>POSCA 펜촉 · 프로 드로잉 8종</span>
              <div className="grid grid-cols-1 gap-1">
                {POSCA_PRO_NIBS.map((nb) => (
                  <button
                    key={nb.id}
                    type="button"
                    onClick={() => { setNibId(nb.id); setMediaId(nb.mediaId); setPenWidth(nb.width); setDrawTool('draw'); setViewMode('sketch'); }}
                    className={`w-full px-2 py-1.5 rounded-xl border text-left cursor-pointer ${nibId === nb.id && drawTool === 'draw' ? ui.btnActive : ui.btn}`}
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-extrabold">
                      <span className="truncate">{nb.name}</span>
                      <span className="font-mono text-[9px] opacity-85 shrink-0 ml-1">{nb.code}</span>
                    </div>
                    <div className="text-[9px] opacity-75 truncate">{nb.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 드로잉 조작 (지우개 · 좌우대칭 · 굵기 · 컬러 팔레트) */}
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="grid grid-cols-2 gap-1">
                <button type="button" onClick={() => { setDrawTool('draw'); setViewMode('sketch'); }} className={`h-[30px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${drawTool === 'draw' ? ui.btnActive : ui.btn}`}><Brush className="w-3 h-3" /> 그리기</button>
                <button type="button" onClick={() => { setDrawTool('move'); setViewMode('sketch'); }} className={`h-[30px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${drawTool === 'move' ? ui.btnActive : ui.btn}`}><Move className="w-3 h-3" /> 이동</button>
                <button type="button" onClick={() => { setDrawTool('fill'); setViewMode('sketch'); }} className={`h-[30px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${drawTool === 'fill' ? ui.btnActive : ui.btn}`}><PaintBucket className="w-3 h-3" /> 색칠</button>
                <button type="button" onClick={() => { setDrawTool('eraser'); setViewMode('sketch'); }} className={`h-[30px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${drawTool === 'eraser' ? 'bg-rose-600 text-white border-rose-600' : ui.btn}`}><Eraser className="w-3 h-3" /> 지우개</button>
              </div>
              <button type="button" onClick={() => setMirrorDraw((v) => !v)} className={`w-full h-[28px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${mirrorDraw ? ui.btnActive : ui.btn}`}><FlipHorizontal2 className="w-3 h-3" /> 좌우 대칭 그리기 {mirrorDraw ? 'ON' : 'OFF'}</button>
              <div className="space-y-1.5 pt-1">
                <span className={`text-[10px] font-extrabold inline-flex items-center gap-1 text-[#6E4E65] dark:text-[#DFB8D3]`}><Sparkles className="w-3 h-3" /> 부티크 일러스트 스탬프 10종</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {SHRINK_BOUTIQUE_STAMPS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleAddBoutiqueStamp(st)}
                      className={`p-1.5 rounded-xl border flex flex-col items-center gap-0.5 cursor-pointer hover:border-[#6E4E65] ${ui.btn}`}
                    >
                      <img src={getShrinkBoutiqueStampDataUrl(st.id)} alt={st.name} className="w-11 h-11 object-contain drop-shadow-sm" />
                      <span className="text-[9.5px] font-extrabold truncate w-full text-center">{st.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1 pt-1">
                <span className={`text-[10px] font-bold inline-flex items-center gap-1 ${ui.muted}`}><Shapes className="w-3 h-3" /> 기본 도형 스탬프 추가</span>
                <div className="grid grid-cols-3 gap-1">
                  {[{ id: 'circle', l: '원' }, { id: 'rect', l: '네모' }, { id: 'heart', l: '하트' }, { id: 'star', l: '별' }, { id: 'flower', l: '꽃' }, { id: 'cloud', l: '구름' }].map((sp) => (
                    <button key={sp.id} type="button" onClick={() => handleAddShapeStamp(sp.id)} className={`h-[26px] rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>+ {sp.l}</button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 items-center">
                {quickSwatches.map((hex) => (
                  <button key={hex} type="button" onClick={() => { setPenColor(hex); setDrawTool('draw'); }} className={`w-6 h-6 rounded-full border cursor-pointer ${penColor === hex ? 'ring-2 ring-[#6E4E65] scale-110' : 'border-black/20'}`} style={{ backgroundColor: hex }} />
                ))}
                <input type="color" value={penColor} onChange={(e) => setPenColor(e.target.value)} className="w-6 h-6 rounded border cursor-pointer" />
              </div>
              <label className="block space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>펜/브러시 굵기</span><b className="font-mono">{penWidth}px</b></div>
                <input type="range" min={1.2} max={18} step={0.4} value={penWidth} onChange={(e) => setPenWidth(Number(e.target.value))} className="w-full" />
              </label>
              <label className="block space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>손떨림 방지 (Stabilizer)</span><b className="font-mono">{stabilizerPct}%</b></div>
                <input type="range" min={0} max={95} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-full" />
              </label>
              <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer">
                <input type="checkbox" checked={quickShapeOn} onChange={(e) => setQuickShapeOn(e.target.checked)} />
                <span>스마트 도형 보정 (원·사각·직선 자동)</span>
              </label>
              <div>
                <button type="button" onClick={() => { pushUndo(); setStrokes([]); setShapes([]); setStickers([]); setTextItems([]); setRefinedBlueprintImg(null); setSelectedObjId(null); }} className="text-[10px] text-rose-500 font-bold underline cursor-pointer">캔버스 전체 지우기</button>
              </div>
            </div>

            {/* 따라그리기 밑그림 & 레터링 */}
            <div className={`p-2.5 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <span className="font-extrabold block">따라그리기 밑그림 · 문구</span>
              <button type="button" onClick={() => underlayFileRef.current?.click()} className={`w-full h-[30px] rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                <ImagePlus className="w-3.5 h-3.5" /> 도안/캐릭터 밑그림 올리기
              </button>
              {underlayUrl && (
                <div className="space-y-1 text-[10px]">
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={showUnderlay} onChange={(e) => setShowUnderlay(e.target.checked)} /><span>밑그림 표시</span></label>
                    <button type="button" onClick={() => setUnderlayUrl('')} className="text-rose-500 underline cursor-pointer">제거</button>
                  </div>
                  <input type="range" min={10} max={80} value={underlayOpacity} onChange={(e) => setUnderlayOpacity(Number(e.target.value))} className="w-full" />
                </div>
              )}
              <div className="flex gap-1 pt-1">
                <input type="text" value={newTextInput} onChange={(e) => setNewTextInput(e.target.value)} placeholder="이름·말씀·필사 문구..." className={`flex-1 h-[30px] px-2 rounded-lg border text-[10.5px] outline-none ${ui.input}`} />
                <button type="button" onClick={handleAddTextLayer} className={`px-2.5 h-[30px] rounded-lg text-[10.5px] font-extrabold cursor-pointer ${ui.btnActive}`}><Type className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </>
        )}

        {leftTab === 'sheet' && (
          <>
            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase ${ui.muted}`}>슈링클지 용지 프로파일</span>
              {allSheets.map((sh) => (
                <button key={sh.id} type="button" onClick={() => setSheetId(sh.id)} className={`w-full p-2 rounded-xl border text-left cursor-pointer ${sheetId === sh.id ? ui.btnActive : ui.btn}`}>
                  <div className="flex items-center justify-between text-[11px] font-extrabold">
                    <span className="truncate">{sh.name}</span>
                    <span className="font-mono text-[9.5px] shrink-0">{sh.shrinkX}/{sh.shrinkY}%</span>
                  </div>
                  <div className="text-[9.5px] opacity-80 truncate">{sh.note || `두께 ${sh.thicknessMm}mm · ${sh.bakeTempC}°C`}</div>
                </button>
              ))}
            </div>

            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#6E4E65] dark:text-[#DFB8D3]">+ 내 슈링클지 실측 수축률 등록</div>
              <p className={`text-[10px] leading-snug ${ui.muted}`}>100×100mm 정사각 시편을 구운 뒤 가로·세로 mm를 재어 입력하면 이방성 비대칭 수축을 완벽 보정합니다.</p>
              <input type="text" value={calName} onChange={(e) => setCalName(e.target.value)} placeholder="브랜드명 (예: A사 반투명 0.3T)" className={`w-full h-[30px] px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <label className="space-y-0.5"><span className={ui.muted}>가로 수축(%)</span><input type="number" min={30} max={55} value={calShrinkX} onChange={(e) => setCalShrinkX(Number(e.target.value))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>세로 수축(%)</span><input type="number" min={30} max={55} value={calShrinkY} onChange={(e) => setCalShrinkY(Number(e.target.value))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>원판두께</span><input type="number" step={0.02} value={calThick} onChange={(e) => setCalThick(Number(e.target.value))} className={`w-full h-7 px-1.5 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
              <button type="button" onClick={handleSaveCustomSheet} className={`w-full h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${ui.btnActive}`}>실측 수축률 저장</button>
            </div>
          </>
        )}

        {leftTab === 'vault' && (
          <div className="space-y-2">
            <button type="button" onClick={handleSaveProjectVault} className={`w-full h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
              <Save className="w-3.5 h-3.5" /> 현재 슈링클스 도안 저장
            </button>
            {savedProjects.length === 0 ? (
              <p className={`text-[11px] text-center py-6 ${ui.muted}`}>저장된 도안이 없습니다.</p>
            ) : (
              savedProjects.map((sp) => (
                <div key={sp.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${ui.subPanel}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(sp.title);
                      setItemId(sp.itemId);
                      setItemSpec(sp.itemSpec);
                      setSheetId(sp.sheetId);
                      setStrokes(sp.strokes || []);
                      setTextItems(sp.textItems || []);
                      setHoleMode(sp.holeMode || 'none');
                      setPunchMm(sp.punchMm || 6);
                      setCutMarginMm(sp.cutMarginMm || 5);
                      setUvResinOn(sp.uvResinOn !== false);
                      notify(`[${sp.title}] 불러오기 완료`);
                    }}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-extrabold truncate">{sp.title}</div>
                    <div className={`text-[9.5px] font-mono ${ui.muted}`}>{sp.itemSpec?.targetW}×{sp.itemSpec?.targetH}mm</div>
                  </button>
                  <button type="button" onClick={() => { const n = savedProjects.filter((x) => x.id !== sp.id); setSavedProjects(n); safeStorage.save(SAVED_SHRINKLES_KEY, n); }} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </>
  );

  const rightPanel = (
    <>
      <div className={`shrink-0 p-2 border-b grid grid-cols-3 gap-1 ${ui.border}`}>
        {[
          { id: 'physics', label: `실측·타공` },
          { id: 'resin', label: 'UV레진·굽기' },
          { id: 'export', label: '도안·출력' }
        ].map((tb) => (
          <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-[30px] rounded-lg text-[11px] font-extrabold cursor-pointer ${rightTab === tb.id ? ui.btnActive : ui.btn}`}>
            {tb.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 no-sb text-[11.5px]">
        {rightTab === 'physics' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#6E4E65] dark:text-[#DFB8D3]">목표 완성 크기 -> 원판 자동 역산</div>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <label className="space-y-0.5"><span className={ui.muted}>완성 가로(mm)</span><input type="number" min={18} max={120} value={itemSpec.targetW} onChange={(e) => setItemSpec((p) => ({ ...p, targetW: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>완성 세로(mm)</span><input type="number" min={18} max={140} value={itemSpec.targetH} onChange={(e) => setItemSpec((p) => ({ ...p, targetH: Number(e.target.value) }))} className={`w-full h-[30px] px-2 rounded-lg border font-mono ${ui.input}`} /></label>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer">
                <input type="checkbox" checked={anisotropicComp} onChange={(e) => setAnisotropicComp(e.target.checked)} />
                <span>X/Y 비대칭 수축 자동 역보정 (원형 찌그러짐 방지)</span>
              </label>
              <div className={`pt-2 border-t space-y-1 font-mono text-[10.5px] ${ui.border}`}>
                <div className="flex justify-between"><span>따라그릴 원판 크기</span><b className="text-[#6E4E65] dark:text-[#DFB8D3]">{physics.rawW} × {physics.rawH} mm</b></div>
                <div className="flex justify-between"><span>구운 후 완성 크기</span><b>{physics.targetW} × {physics.targetH} mm</b></div>
                <div className="flex justify-between"><span>두께 팽창 예측</span><b>{physics.preThick}mm → {physics.postThick}mm</b></div>
                <div className="flex justify-between"><span>A4 1장 최대 배치</span><b>{physics.piecesPerA4}개</b></div>
              </div>
            </div>

            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold">타공 펀치 &amp; 가위 재단 여백</div>
              <div className="grid grid-cols-3 gap-1 text-[10.5px]">
                {[{ id: 'none', l: '타공없음' }, { id: 'top', l: '상단 1구' }, { id: 'dual_tb', l: '상하 2구' }].map((hm) => (
                  <button key={hm.id} type="button" onClick={() => setHoleMode(hm.id)} className={`h-7 rounded-lg border font-bold cursor-pointer ${holeMode === hm.id ? ui.btnActive : ui.btn}`}>{hm.l}</button>
                ))}
              </div>
              {holeMode !== 'none' && (
                <>
                  <div className="grid grid-cols-4 gap-1 text-[10px]">
                    {[3, 4, 6, 8].map((pm) => (
                      <button key={pm} type="button" onClick={() => setPunchMm(pm)} className={`h-7 rounded-lg border font-mono font-bold cursor-pointer ${punchMm === pm ? ui.btnActive : ui.btn}`}>Ø{pm}mm</button>
                    ))}
                  </div>
                  <div className="flex justify-between font-mono text-[10.5px]">
                    <span>수축 후 구멍 지름</span>
                    <b className={physics.minPostHole < 2.3 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>Ø{physics.postHoleX} × {physics.postHoleY}mm</b>
                  </div>
                </>
              )}
              <label className="block space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>외곽 가위 재단 여백</span><b className="font-mono">+{cutMarginMm}mm</b></div>
                <input type="range" min={2} max={10} value={cutMarginMm} onChange={(e) => setCutMarginMm(Number(e.target.value))} className="w-full" />
              </label>
            </div>

            {physics.warnings.length === 0 ? (
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[10.5px] text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> 타공 오링 · 부자재 덮임 · 채색 용지 호환 안전 통과
              </div>
            ) : (
              physics.warnings.map((w, i) => (
                <div key={i} className={`p-2.5 rounded-xl border text-[10.5px] font-bold leading-snug ${w.level === 'error' ? 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-300' : 'bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300'}`}>
                  {w.text}
                </div>
              ))
            )}
          </>
        )}

        {rightTab === 'resin' && (
          <>
            <div className={`p-3 rounded-xl border space-y-2.5 ${ui.subPanel}`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#6E4E65] dark:text-[#DFB8D3]">UV / LED 레진 도밍 마감</span>
                <input type="checkbox" checked={uvResinOn} onChange={(e) => setUvResinOn(e.target.checked)} />
              </div>
              <div className="space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span>완성 표면적</span><b>{physics.postAreaCm2} cm²</b></div>
                <div className="flex justify-between text-[#6E4E65] dark:text-[#DFB8D3]"><span>UV레진 1.2mm 도밍량</span><b>{uvResinOn ? `${physics.uvResinG} g` : '미사용'}</b></div>
                <div className="flex justify-between"><span>권장 경화(365/405nm)</span><b>앞 60초 + 뒤 60초</b></div>
                <div className="flex justify-between"><span>오븐/열풍기 적정온도</span><b>{activeSheet.bakeTempC}°C (압착 10초)</b></div>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input type="checkbox" checked={showHardwareMockup} onChange={(e) => setShowHardwareMockup(e.target.checked)} />
                <span>실물 부자재(아이폰·D링·도어벨) 합체 프리뷰</span>
              </label>
            </div>

            {/* UV 램프 경화 카운트다운 타이머 */}
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#6E4E65]" /> UV 램프 경화 · 건조 타이머</div>
              <div className="text-center font-mono text-[24px] font-black">{uvTimerStr}</div>
              <div className="grid grid-cols-3 gap-1">
                {[{ s: 60, l: 'UV 60초' }, { s: 120, l: '양면 2분' }, { s: 180, l: '마카건조 3분' }].map((t) => (
                  <button key={t.l} type="button" onClick={() => { setUvTimerRunning(false); setUvTimerSec(t.s); }} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>{t.l}</button>
                ))}
              </div>
              <button type="button" onClick={() => setUvTimerRunning((v) => !v)} className={`w-full h-8 rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btnActive}`}>
                {uvTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {uvTimerRunning ? '일시정지' : '타이머 시작'}
              </button>
            </div>

            <div className={`p-3 rounded-xl border space-y-1 text-[10.5px] ${ui.subPanel}`}>
              <div className="font-extrabold">소재별 번짐 방지 핵심 가이드</div>
              <p className={ui.muted}>• 아크릴마카(POSCA)는 굽기 전 3분 완전 건조하면 UV레진 도포 시에도 전혀 번지지 않습니다.</p>
              <p className={ui.muted}>• 유성 네임펜은 레진 용제에 살짝 녹을 수 있으므로 1차 얇게 코팅 경화 후 2차 도밍하세요.</p>
            </div>
          </>
        )}

        {rightTab === 'export' && (
          <div className="space-y-2.5">
            <div className={`p-3 rounded-xl border space-y-2 ${ui.subPanel}`}>
              <div className="font-extrabold text-[#6E4E65] dark:text-[#DFB8D3]">A4 1:1 실측 따라그리기 도안 출력</div>
              <div className="grid grid-cols-4 gap-1 text-[10.5px]">
                {[1, 2, 4, 6].map((n) => (
                  <button key={n} type="button" onClick={() => setPrintUpCount(n)} className={`h-7 rounded-lg border font-mono font-bold cursor-pointer ${printUpCount === n ? ui.btnActive : ui.btn}`}>{n}up</button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-[10.5px] font-bold cursor-pointer">
                <input type="checkbox" checked={printableBrightBoost || activeSheet.id === 'inkjet_matte'} onChange={(e) => setPrintableBrightBoost(e.target.checked)} />
                <span>프린터블 슈링클지 밝기 +35% 사전 보정</span>
              </label>
              <button type="button" onClick={handlePrintTracingSheetPdf} className={`w-full h-[34px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <Printer className="w-3.5 h-3.5" /> A4 {printUpCount}-up 실측 도안 PDF
              </button>
              <button
                type="button"
                onClick={() => { triggerFileDownload(buildShrinklesCutSvg(physics.rawW, physics.rawH, itemSpec, cutMarginMm, holePoints, commercial), `${title.replace(/\s+/g, '_')}_SilhouetteCut.svg`, 'image/svg+xml'); }}
                className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}
              >
                <FileCode2 className="w-3.5 h-3.5" /> 실루엣 카메오 외곽·타공 SVG
              </button>
              <button type="button" onClick={handleExportProofPng} className={`w-full h-8 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <ShieldCheck className="w-3.5 h-3.5" /> 실측 고객 시안 PNG 저장
              </button>
              <button
                type="button"
                onClick={() => {
                  sendStudioToBusinessOS({
                    craftKey: 'shrinkles',
                    craftLabel: '슈링클스',
                    title,
                    widthMm: physics.targetW,
                    heightMm: physics.targetH,
                    materialCost: physics.unitCost,
                    sellPrice: physics.recPrice,
                    bomSummary: `원판 ${physics.rawW}×${physics.rawH}mm → 완성 ${physics.targetW}×${physics.targetH}mm · UV레진 ${physics.uvResinG}g`
                  });
                  notify('경영OS(원가·견적·CRM·인스타/블로그)로 슈링클스 스펙을 전송했습니다!');
                }}
                className="w-full h-8 rounded-xl bg-[#0F766E] text-white text-[11px] font-black cursor-pointer"
              >
                경영OS · 인스타/블로그/견적 연동
              </button>
            </div>
            <div className={`p-3 rounded-xl border space-y-1 text-[11px] ${ui.subPanel}`}>
              <div className="flex justify-between"><span>1개 예상 재료 원가</span><b className="font-mono">{physics.unitCost.toLocaleString()}원</b></div>
              <div className="flex justify-between text-[#6E4E65] dark:text-[#DFB8D3]"><span>권장 판매가</span><b className="font-mono">{physics.recPrice.toLocaleString()}원</b></div>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      <input ref={refineFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleRefineFileSelect(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={underlayFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadUnderlay(e.target.files?.[0]); e.target.value = ''; }} />

      <AdaptiveStudioFrame
        containerRef={containerRef}
        mode={mode}
        isDark={isDark}
        accentColor="#6E4E65"
        bgClass={ui.bg}
        panelClass={ui.panel}
        borderClass={ui.border}
        btnClass={ui.btn}
        btnActiveClass={ui.btnActive}
        headerContent={headerContent}
        subBarContent={subBarContent}
        leftTitle="채색 · 용지 · 보관"
        rightTitle="실측 · UV레진 · 출력"
        leftPanel={leftPanel}
        rightPanel={rightPanel}
        mobileSheetActions={[
          { id: 'cut_xray', label: '커팅확인', icon: Scissors, active: viewMode === 'cut_xray', onClick: () => setViewMode((v) => (v === 'cut_xray' ? 'sketch' : 'cut_xray')) },
          { id: 'bake', label: viewMode === 'bake' ? '스케치' : '열수축굽기', icon: Flame, active: viewMode === 'bake', onClick: () => setViewMode((v) => (v === 'bake' ? 'sketch' : 'bake')) },
          { id: 'pdf', label: '1:1도안', icon: Printer, onClick: handlePrintTracingSheetPdf }
        ]}
      >
        {/* 뷰포트 보조 컨트롤 바 */}
        <div className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb text-[11px] ${ui.panel} ${ui.border}`}>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono font-bold text-[#6E4E65] dark:text-[#DFB8D3]">
              원판 {physics.rawW}×{physics.rawH}mm → 완성 {physics.targetW}×{physics.targetH}mm
            </span>
            <span className={`font-mono text-[10px] ${ui.muted}`}>두께 {physics.postThick}mm</span>
          </div>

          {viewMode === 'bake' ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (bakePlaying) setBakePlaying(false);
                  else {
                    if (bakeProgress >= 100) setBakeProgress(0);
                    setBakePlaying(true);
                  }
                }}
                className={`h-[26px] px-2.5 rounded-lg text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}
              >
                {bakePlaying ? <Pause className="w-3 h-3" /> : <Flame className="w-3 h-3" />} {bakePlaying ? '일시정지' : '오븐 굽기 재생'}
              </button>
              <input type="range" min={0} max={100} value={bakeProgress} onChange={(e) => { setBakePlaying(false); setBakeProgress(Number(e.target.value)); }} className="w-24" />
              <span className="font-mono text-[10.5px] w-8">{bakeProgress}%</span>
              <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`h-6 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${autoRotate3D ? ui.btnActive : ui.btn}`}>360°</button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => setMirrorForRoughSide((v) => !v)} className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${mirrorForRoughSide ? ui.btnActive : ui.btn}`}>
                거친면 좌우반전 {mirrorForRoughSide ? 'ON' : 'OFF'}
              </button>
              <button type="button" onClick={() => refineFileRef.current?.click()} className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                선화 정밀화
              </button>
              <span className={`hidden md:inline text-[10.5px] font-bold ${ui.muted}`}>손그림 도안 우선 · {activeMedia.name}</span>
            </div>
          )}
        </div>

        {/* 중앙 메인 뷰포트 */}
        <div className="flex-1 min-h-0 overflow-auto p-1.5 sm:p-4 flex items-center justify-center">
          {viewMode === 'bake' ? (
            <div className="w-full h-full relative rounded-2xl border overflow-hidden shadow-sm" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DCE4' }}>
              <div ref={threeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">
                  WebGL 3D 오븐 열수축 시뮬레이터 로딩 중...
                </div>
              )}
              <div className="absolute top-2.5 left-2.5 pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  WebGL 3D · {bakeStageText}
                </span>
              </div>
            </div>
          ) : (viewMode === 'sketch' || viewMode === 'cut_xray') ? (
            <div className="w-full h-full flex flex-col items-center justify-center relative gap-2">
              {viewMode === 'cut_xray' && (
                <div className="w-full max-w-[1240px] px-2.5 py-1.5 rounded-xl bg-[#0D131F] text-white border border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                  <span className="font-bold text-rose-300">
                    X-Ray 커팅 확인 · 빨강=외곽재단(+{cutMarginMm}mm) · 노랑=타공(Ø{physics.effPunch || 0}→Ø{physics.minPostHole}mm) · 하늘=부자재공차
                  </span>
                  <button
                    type="button"
                    onClick={() => { triggerFileDownload(buildShrinklesCutSvg(physics.rawW, physics.rawH, itemSpec, cutMarginMm, holePoints, commercial), `${title.replace(/\s+/g, '_')}_SilhouetteCut.svg`, 'image/svg+xml'); }}
                    className="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <FileCode2 className="w-3.5 h-3.5" /> 외곽·타공 SVG 즉시 저장
                  </button>
                </div>
              )}
              {viewMode === 'sketch' && (
                <div className="w-full max-w-[1240px]">
                  <BlossomVectorQuickDock
                    accentColor="#6E4E65"
                    isDark={isDark}
                    selectedCount={selectedObjId ? 1 : 0}
                    onInsertVectorPolys={(polys, label) => {
                      pushUndo();
                      const created = polys.map((pts, i) => {
                        const mapped = pts.map((p) => ({
                          x: Number((120 + (p.x - 105) * 1.15).toFixed(1)),
                          y: Number((120 + (p.y - 130) * 1.15).toFixed(1))
                        }));
                        const d = mapped.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
                        const xs = mapped.map((p) => p.x);
                        const ys = mapped.map((p) => p.y);
                        const cx = Number(((Math.min(...xs) + Math.max(...xs)) / 2).toFixed(1));
                        const cy = Number(((Math.min(...ys) + Math.max(...ys)) / 2).toFixed(1));
                        const r = Number((Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2).toFixed(1));
                        return {
                          id: uid('shvec'),
                          kind: 'custom_vec',
                          name: polys.length > 1 ? `${label} ${i + 1}` : label,
                          cx,
                          cy,
                          r,
                          fill: penColor,
                          stroke: '#1F1D1B',
                          strokeWidth: 2.2,
                          d
                        };
                      });
                      setShapes((prev) => [...prev, ...created]);
                      if (created[0]) setSelectedObjId(created[0].id);
                      setDrawTool('move');
                      notify(`[${label}] 슈링클스 벡터 도안 ${created.length}개 삽입 완료`);
                    }}
                    onBooleanOp={() => notify('슈링클스 2D 원판에서는 도형을 겹쳐 배치한 뒤 [1:1 도안 PDF]로 바로 출력할 수 있습니다.')}
                    onQuickAction={(act) => {
                      if (!selectedObjId) return;
                      if (act === 'delete') {
                        pushUndo();
                        setShapes((prev) => prev.filter((s) => s.id !== selectedObjId));
                        setStickers((prev) => prev.filter((s) => s.id !== selectedObjId));
                        setTextItems((prev) => prev.filter((t) => t.id !== selectedObjId));
                        setSelectedObjId(null);
                      } else if (act === 'duplicate') {
                        const target = shapes.find((s) => s.id === selectedObjId);
                        if (target) {
                          pushUndo();
                          const dup = { ...target, id: uid('shdup'), cx: target.cx + 10, cy: target.cy + 10 };
                          setShapes((prev) => [...prev, dup]);
                          setSelectedObjId(dup.id);
                        }
                      } else if (act === 'flipH' || act === 'flipV') {
                        setMirrorDraw((v) => !v);
                        notify('좌우 대칭 드로잉 모드를 전환했습니다.');
                      }
                    }}
                    onPickPaletteColor={(hex) => {
                      setPenColor(hex);
                      if (selectedObjId) {
                        pushUndo();
                        setShapes((prev) => prev.map((s) => (s.id === selectedObjId ? { ...s, fill: hex } : s)));
                        setTextItems((prev) => prev.map((t) => (t.id === selectedObjId ? { ...t, color: hex } : t)));
                      }
                    }}
                  />
                </div>
              )}
              <ZoomableCanvasViewport isDark={isDark} accentColor="#6E4E65">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  onPointerLeave={handleCanvasPointerUp}
                  className="w-full max-w-[1240px] max-h-full aspect-[720/560] rounded-2xl border shadow-sm touch-none cursor-crosshair"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E6DCE4' }}
                />
              </ZoomableCanvasViewport>
              <div className="absolute top-2.5 right-2.5 pointer-events-none">
                <span className={`px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold backdrop-blur-sm ${ui.panel} ${ui.border}`}>
                  {viewMode === 'cut_xray' ? `커팅선 X-Ray · 원판 ${physics.rawW}×${physics.rawH}mm` : `원판 100% (${physics.rawW}×${physics.rawH}mm) · 스무스 곡선`}
                </span>
              </div>
            </div>
          ) : (
            /* 단체 출강 발주표 (1~60인) */
            <div className="w-full max-w-[680px] space-y-3">
              <div className={`p-4 rounded-2xl border space-y-3 ${ui.panel} ${ui.border}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[14px] font-extrabold flex items-center gap-1.5"><Users className="w-4 h-4 text-[#6E4E65]" /> 슈링클스 단체 출강 재료 발주표</div>
                  <span className="font-mono text-[12px] font-extrabold text-[#6E4E65] dark:text-[#DFB8D3]">{classOrder.n}명 기준</span>
                </div>
                <label className="block space-y-1 text-[11px]">
                  <div className="flex justify-between font-bold"><span>수강 인원 조절</span><b className="font-mono">{studentCount}명</b></div>
                  <input type="range" min={1} max={60} value={studentCount} onChange={(e) => setStudentCount(Number(e.target.value))} className="w-full" />
                </label>
                <div className={`p-3.5 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono ${ui.subPanel}`}>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>A4 슈링클지 (+15%)</div><b className="text-[14px]">{classOrder.a4SheetsNeeded}장</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>UV레진 (25g병)</div><b className="text-[14px]">{classOrder.totalResinG}g ({classOrder.resinBottles25g}병)</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>부자재 세트</div><b className="text-[14px]">{classOrder.n}세트</b></div>
                  <div><div className={`text-[10px] font-sans ${ui.muted}`}>총 재료 원가</div><b className="text-[14px] text-[#6E4E65] dark:text-[#DFB8D3]">{classOrder.totalCost.toLocaleString()}원</b></div>
                </div>
                <div className={`text-[11px] space-y-1 ${ui.muted}`}>
                  <div>• A4 1장당 원판({physics.rawW}×{physics.rawH}mm) 최대 <b>{physics.piecesPerA4}개</b> 배치 가능</div>
                  <div>• 필수 준비: 아크릴마카(POSCA) 세트, Ø{physics.effPunch || 6}mm 펀치, 오븐({activeSheet.bakeTempC}°C)/열풍기, 아크릴 압착판, 365/405nm UV램프</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </AdaptiveStudioFrame>
      {refineOpen && (
        <div className="fixed inset-0 z-[550] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setRefineOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg rounded-3xl border p-5 space-y-3.5 shadow-2xl ${ui.panel} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div className="text-[14.5px] font-extrabold text-[#6E4E65] dark:text-[#DFB8D3] flex items-center gap-1.5">
                <Wand2 className="w-4 h-4" /> 기존 슈링클스 도안 선화 정밀화
              </div>
              <button type="button" onClick={() => setRefineOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="flex items-center justify-center p-3 rounded-2xl border bg-white">
              {refinePreviewUrl && <img src={refinePreviewUrl} alt="정밀화 미리보기" className="max-h-[240px] object-contain" />}
            </div>
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>선 추출 감도</span><b className="font-mono">{refineThreshold}</b></div>
                <input type="range" min={80} max={235} value={refineThreshold} onChange={(e) => setRefineThreshold(Number(e.target.value))} className="w-full" />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-bold"><span>선명도 강화</span><b className="font-mono">×{refineDarken.toFixed(1)}</b></div>
                <input type="range" min={0.8} max={2.4} step={0.1} value={refineDarken} onChange={(e) => setRefineDarken(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRefineOpen(false)} className={`h-9 px-4 rounded-xl border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" onClick={handleApplyRefinedBlueprint} className={`h-9 px-5 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>정밀 도안 캔버스에 적용</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
