// src/components/BlossomGlassArtStudioPro.js
// 블라썸토퍼 아틀리에 Pro v22.0 — 빈 화면(백지) 직접 설계 + 에디토리얼 고도화 샘플 + DIY 키트 A4 · 실사 Caustics 룩북 · WebGL 3D 스튜디오
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  FileCode2,
  FilePlus2,
  Hash,
  ImagePlus,
  Lamp,
  Moon,
  MousePointer2,
  PaintBucket,
  PenTool,
  Printer,
  RotateCcw,
  RotateCw,
  Scissors,
  Spline,
  Sun,
  Trash2,
  Users,
  Wand2,
  X
} from 'lucide-react';
import {
  GLASS_DEFAULT_FILMS,
  GLASS_FILM_TYPES,
  GLASS_LEADLINE_COLORS,
  GLASS_LEADLINE_SPECS,
  GLASS_LIFESTYLE_ITEMS,
  GLASS_LIGHT_SOURCES,
  PAPER_SIZE_PRESETS,
  getSafePunchHolePos
} from './BlossomCraftSpecs';
import {
  useThreeViewport,
  findMagneticSnap,
  splitQuadBezier,
  measureSegmentLengthMm,
  estimateQuadMinRadiusMm,
  lineSegIntersection,
  snapStep
} from './BlossomThreeCore';
import {
  stabilizeStrokePoint,
  recognizeQuickShape,
  extractGlassAutoVectorParts
} from './BlossomProCreativeEngine';
import {
  GLASS_10_STEPS,
  ACRYLIC_THICKNESS_SPECS,
  ACRYLIC_HOLE_PRESETS,
  GLASS_3D_PARAMETRIC_MODELS,
  validateAcrylicHoles,
  extractAcrylicOuterContourFromImage,
  computeGlass3DBlueprint,
  computeGlassMultiSizeMatrix,
  buildAcrylicCuttingOrderSvg,
  buildAcrylicCuttingOrderDxf,
  renderGlassFilmColorChartCanvas,
  buildBlossomClassWorksheetHtml
} from './BlossomSilhouetteKernel';
import {
  useCommercial,
  applyCommercialWatermarkToCanvas,
  buildSvgWatermarkGroup,
  buildPrintWatermarkHtml
} from './BlossomCommercialCore';
import {
  renderGlassDiyKitSheetCanvas,
  renderGlassPromoShowcaseCanvas
} from './BlossomDiyKitRenderer';
import {
  buildGlassArt3DScene,
  renderGlassArtPrecision2DCad,
  convertPhotoToGlassArtwork,
  animateFlickerLights
} from './BlossomCraft3DBuilders';
import {
  renderGlass3DParametricPreview,
  buildGlassSolidPanelList,
  buildGlassSolidFullNetSvg
} from './BlossomPhotorealAssets';
import {
  AdaptiveStudioFrame,
  safeStorage,
  triggerFileDownload,
  useAdaptiveStudioLayout
} from './BlossomStudioShell';

const CUSTOM_FILM_STORAGE_KEY = 'blossom_glass_custom_films_v15';

function uid(prefix = 'gl') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function estimatePathLength(d, scale = 1) {
  if (!d) return 0;
  const nums = d.match(/-?\d*\.?\d+/g)?.map(Number) || [];
  if (nums.length < 4) return 0;
  let total = 0;
  for (let i = 2; i < nums.length - 1; i += 2) {
    const step = Math.hypot(nums[i] - nums[i - 2], nums[i + 1] - nums[i - 1]);
    if (step < 180) total += step;
  }
  return Number((total * scale).toFixed(1));
}

// 빈 화면(백지) 아크릴 판 외곽 패스 생성기
function buildPlateBoundaryPath(plateShape, w, h) {
  if (plateShape === 'blank') return '';
  const m = 8;
  if (plateShape === 'circle') {
    const r = Math.min(w, h) / 2 - m;
    const cx = w / 2;
    const cy = h / 2;
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx + 0.01} ${cy - r} Z`;
  }
  if (plateShape === 'arch') {
    const rx = (w - m * 2) / 2;
    const ay = m + rx;
    return `M ${m} ${h - m} L ${m} ${ay} A ${rx} ${rx} 0 0 1 ${w - m} ${ay} L ${w - m} ${h - m} Z`;
  }
  if (plateShape === 'heart') {
    const cx = w / 2;
    return `M ${cx} ${h - m - 2} C ${w * 0.20} ${h * 0.72} ${m} ${h * 0.52} ${m} ${h * 0.34} C ${m} ${h * 0.18} ${w * 0.20} ${m} ${w * 0.34} ${m} C ${w * 0.43} ${m} ${w * 0.48} ${h * 0.18} ${cx} ${h * 0.26} C ${w * 0.52} ${h * 0.18} ${w * 0.57} ${m} ${w * 0.66} ${m} C ${w * 0.80} ${m} ${w - m} ${h * 0.18} ${w - m} ${h * 0.34} C ${w - m} ${h * 0.52} ${w * 0.80} ${h * 0.72} ${cx} ${h - m - 2} Z`;
  }
  if (plateShape === 'cloud') {
    return `M ${w * 0.24} ${h * 0.82} L ${w * 0.76} ${h * 0.82} C ${w * 0.88} ${h * 0.82} ${w * 0.94} ${h * 0.72} ${w * 0.92} ${h * 0.62} C ${w * 0.90} ${h * 0.52} ${w * 0.82} ${h * 0.46} ${w * 0.74} ${h * 0.46} C ${w * 0.72} ${h * 0.30} ${w * 0.60} ${h * 0.22} ${w * 0.48} ${h * 0.24} C ${w * 0.36} ${h * 0.26} ${w * 0.28} ${h * 0.36} ${w * 0.26} ${h * 0.46} C ${w * 0.14} ${h * 0.46} ${w * 0.08} ${h * 0.54} ${w * 0.08} ${h * 0.64} C ${w * 0.08} ${h * 0.74} ${w * 0.14} ${h * 0.82} ${w * 0.24} ${h * 0.82} Z`;
  }
  if (plateShape === 'trapezoid') {
    const topInset = Math.round(w * 0.16);
    return `M ${m + topInset} ${m} L ${w - m - topInset} ${m} L ${w - m} ${h - m} L ${m} ${h - m} Z`;
  }
  // rounded rect / square
  const r = 8;
  return `M ${m + r} ${m} L ${w - m - r} ${m} Q ${w - m} ${m} ${w - m} ${m + r} L ${w - m} ${h - m - r} Q ${w - m} ${h - m} ${w - m - r} ${h - m} L ${m + r} ${h - m} Q ${m} ${h - m} ${m} ${h - m - r} L ${m} ${m + r} Q ${m} ${m} ${m + r} ${m} Z`;
}

const BLANK_PLATE_PRESETS = [
  { id: 'blank_free', label: 'A4 백지(210×297)', plateShape: 'blank', lifestyleId: 'flat_suncatcher', baseW: 210, baseH: 297, faces: 1, hardware: '자유 설계' },
  { id: 'circle_140', label: '원형 Ø140', plateShape: 'circle', lifestyleId: 'flat_suncatcher', baseW: 140, baseH: 140, faces: 1, hardware: '실버 체인 15cm + 흡착고리' },
  { id: 'arch_132', label: '아치 132×172', plateShape: 'arch', lifestyleId: 'flat_suncatcher', baseW: 132, baseH: 172, faces: 1, hardware: '황동 체인 + 원목 받침대' },
  { id: 'heart_145', label: '하트 145×145', plateShape: 'heart', lifestyleId: 'flat_suncatcher', baseW: 145, baseH: 145, faces: 1, hardware: '실버 체인 + 흡착고리' },
  { id: 'cloud_150', label: '구름 150×130', plateShape: 'cloud', lifestyleId: 'flat_suncatcher', baseW: 150, baseH: 130, faces: 1, hardware: '실버 체인 + 우드 받침' },
  { id: 'rect_140', label: '직사각 140×184', plateShape: 'rect', lifestyleId: 'flat_suncatcher', baseW: 140, baseH: 184, faces: 1, hardware: '우드 스탠드 / 벽걸이 고리' },
  { id: 'lamp_6', label: '6각 등갓', plateShape: 'trapezoid', lifestyleId: 'lamp_shade', baseW: 116, baseH: 148, faces: 6, hardware: 'E26 소켓 링(Ø42mm) + 패브릭 전선' },
  { id: 'cube_4', label: '4면 무드등', plateShape: 'rect', lifestyleId: 'mood_lantern', baseW: 114, baseH: 144, faces: 4, hardware: 'LED 우드 베이스 + USB 디머' },
  { id: 'mirror_arch', label: '아치 거울', plateShape: 'arch', lifestyleId: 'mirror_frame', baseW: 144, baseH: 186, faces: 1, isMirror: true, hardware: '아크릴 거울판 + 원목 스탠드' }
];

function buildGlassStampD(kind, cx, cy, r) {
  if (kind === 'circle') return `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx + 0.01} ${cy - r} Z`;
  if (kind === 'rect') return `M ${cx - r} ${cy - r * 0.8} L ${cx + r} ${cy - r * 0.8} L ${cx + r} ${cy + r * 0.8} L ${cx - r} ${cy + r * 0.8} Z`;
  if (kind === 'diamond') return `M ${cx} ${cy - r} L ${cx + r * 0.78} ${cy} L ${cx} ${cy + r} L ${cx - r * 0.78} ${cy} Z`;
  if (kind === 'heart') return `M ${cx} ${cy + r * 0.9} C ${cx - r * 0.95} ${cy + r * 0.35} ${cx - r * 1.05} ${cy - r * 0.22} ${cx - r * 0.6} ${cy - r * 0.68} C ${cx - r * 0.3} ${cy - r * 0.95} ${cx - r * 0.06} ${cy - r * 0.68} ${cx} ${cy - r * 0.42} C ${cx + r * 0.06} ${cy - r * 0.68} ${cx + r * 0.3} ${cy - r * 0.95} ${cx + r * 0.6} ${cy - r * 0.68} C ${cx + r * 1.05} ${cy - r * 0.22} ${cx + r * 0.95} ${cy + r * 0.35} ${cx} ${cy + r * 0.9} Z`;
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`);
    }
    return `${pts.join(' ')} Z`;
  }
  // leaf
  return `M ${cx - r * 0.75} ${cy + r * 0.65} C ${cx - r * 0.65} ${cy - r * 0.45} ${cx + r * 0.15} ${cy - r * 0.85} ${cx + r * 0.82} ${cy - r * 0.72} C ${cx + r * 0.72} ${cy + r * 0.15} ${cx + r * 0.15} ${cy + r * 0.75} ${cx - r * 0.75} ${cy + r * 0.65} Z`;
}

function createBlankGlassDoc(preset = BLANK_PLATE_PRESETS[0], customName = '') {
  const bw = preset.baseW || 140;
  const bh = preset.baseH || 140;
  const boundaryD = buildPlateBoundaryPath(preset.plateShape || 'circle', bw, bh);
  return {
    id: 'blank_canvas',
    isBlank: true,
    plateShape: preset.plateShape || 'circle',
    plateBoundaryD: boundaryD,
    lifestyleId: preset.lifestyleId || 'flat_suncatcher',
    name: customName || `새 백지 도안 (${preset.label})`,
    category: '백지 직접 제작',
    baseW: bw,
    baseH: bh,
    acrylicShape: preset.plateShape || 'circle',
    hole: preset.plateShape !== 'blank' && preset.lifestyleId === 'flat_suncatcher' ? getSafePunchHolePos(preset.plateShape, bw, bh, 11) : null,
    hardware: preset.hardware || '전용 부자재',
    defaultLeadMm: 3.0,
    defaultLeadColor: 'antique',
    instructions: [
      '1. 2D CAD에서 스마트 펜·직선·곡선 도구로 자유롭게 납선과 유리 영역을 설계하세요.',
      '2. 밑그림 사진(트레이싱)을 깔고 외곽을 따라 그리면 초보자도 정교한 커스텀 도안을 완성할 수 있습니다.',
      '3. 채우기(페인트통) 도구로 각 영역에 유리 시트지를 입히면 3D 실물·DIY 키트 A4·홍보물에 즉시 반영됩니다.'
    ],
    cells: [],
    leads: []
  };
}

function buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, options = {}) {
  const { cutOnly = false, mirror = false, showNumbers = false, customSegments = [], customShapes = [], commercialState = null } = options;
  const s = scalePct / 100;
  const rw = Number((doc.baseW * s).toFixed(1));
  const rh = Number((doc.baseH * s).toFixed(1));
  let body = '';

  if (doc.plateBoundaryD) {
    body += `  <path d="${doc.plateBoundaryD}" fill="none" stroke="#94A3B8" stroke-width="0.6" stroke-dasharray="3 2" />\n`;
  }
  (doc.cells || []).forEach((c) => {
    const fm = filmsMap[c.filmId] || { color: '#CBD5E1', type: 'translucent' };
    body += `  <path id="cell_${c.order}" d="${c.d}" fill="${cutOnly ? 'none' : fm.color}" fill-opacity="${cutOnly ? 0 : 0.72}" stroke="${cutOnly ? '#2563EB' : '#1E293B'}" stroke-width="${cutOnly ? 0.3 : 0.5}" />\n`;
    if (showNumbers && c.labelPos) {
      body += `  <text x="${c.labelPos[0]}" y="${c.labelPos[1]}" text-anchor="middle" font-size="6.5" font-weight="800" fill="#0F172A">${c.order}</text>\n`;
    }
  });
  customShapes.forEach((sh, i) => {
    const fm = sh.filmId ? filmsMap[sh.filmId] : null;
    const fillHex = fm?.color || sh.fillHex || 'none';
    body += `  <path id="custom_shape_${i + 1}" d="${sh.svgD}" fill="${cutOnly || fillHex === 'none' ? 'none' : fillHex}" fill-opacity="${cutOnly ? 0 : 0.72}" stroke="${cutOnly ? '#2563EB' : '#1E293B'}" stroke-width="${cutOnly ? 0.35 : (sh.widthMm || 3) * 0.65}" />\n`;
    if (showNumbers && sh.numberTag != null && sh.cx != null) {
      body += `  <text x="${sh.cx}" y="${sh.cy}" text-anchor="middle" font-size="6.5" font-weight="800" fill="#0F766E">${sh.numberTag}</text>\n`;
    }
  });
  if (!cutOnly) {
    (doc.leads || []).forEach((l) => {
      const col = leadColorMap[l.colorId] || GLASS_LEADLINE_COLORS[0];
      body += `  <path id="lead_${l.order}" d="${l.d}" fill="none" stroke="${col.hex}" stroke-width="${l.widthMm * 0.75}" stroke-linecap="round" stroke-linejoin="round" />\n`;
    });
    customSegments.forEach((seg, i) => {
      const d = seg.kind === 'quad' ? `M ${seg.x1} ${seg.y1} Q ${seg.cx} ${seg.cy} ${seg.x2} ${seg.y2}` : `M ${seg.x1} ${seg.y1} L ${seg.x2} ${seg.y2}`;
      const col = leadColorMap[seg.colorId] || GLASS_LEADLINE_COLORS[0];
      body += `  <path id="custom_lead_${i + 1}" d="${d}" fill="none" stroke="${col.hex}" stroke-width="${(seg.widthMm || 3) * 0.75}" stroke-linecap="round" />\n`;
    });
  }
  const openT = mirror ? `<g transform="translate(${doc.baseW} 0) scale(-1 1)">\n` : '';
  const closeT = mirror ? `</g>\n` : '';
  const wmXml = buildSvgWatermarkGroup(doc.baseW, doc.baseH, commercialState);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${rw}mm" height="${rh}mm" viewBox="0 0 ${doc.baseW} ${doc.baseH}">\n${openT}${body}${closeT}${wmXml}</svg>`;
}


function buildIllustratorAcrylicExportSvg(doc, filmsMap, leadColorMap, scalePct, options = {}) {
  const { customSegments = [], customShapes = [], commercialState = null } = options;
  const s = scalePct / 100;
  const rw = Number((doc.baseW * s).toFixed(1));
  const rh = Number((doc.baseH * s).toFixed(1));
  const outerD = doc.plateBoundaryD || `M 8 8 L ${doc.baseW - 8} 8 L ${doc.baseW - 8} ${doc.baseH - 8} L 8 ${doc.baseH - 8} Z`;

  let partsXml = '';
  let labelsXml = '';
  (doc.cells || []).forEach((c) => {
    const fm = filmsMap[c.filmId] || { color: '#CBD5E1' };
    partsXml += `    <path id="cell_${c.order}" d="${c.d}" fill="${fm.color}" fill-opacity="0.72" stroke="none" />\n`;
    if (c.labelPos && !c.hideNumber) {
      labelsXml += `    <g id="lbl_cell_${c.order}"><circle cx="${c.labelPos[0]}" cy="${c.labelPos[1]}" r="4.2" fill="#FFFFFF" stroke="#111827" stroke-width="0.4" /><text x="${c.labelPos[0]}" y="${(c.labelPos[1] + 1.5).toFixed(1)}" text-anchor="middle" font-size="4.4" font-weight="800" fill="#111827">${c.order}</text></g>\n`;
    }
  });
  customShapes.forEach((sh, i) => {
    const fm = sh.filmId ? filmsMap[sh.filmId] : null;
    const fillHex = fm?.color || sh.fillHex || 'none';
    partsXml += `    <path id="part_${i + 1}" d="${sh.svgD}" fill="${fillHex}" fill-opacity="${fillHex === 'none' ? 0 : 0.72}" stroke="none" />\n`;
    if (!sh.hideNumber && sh.numberTag != null && sh.numberTag !== '' && sh.cx != null) {
      labelsXml += `    <g id="lbl_part_${i + 1}"><circle cx="${sh.cx}" cy="${sh.cy}" r="4.2" fill="#FFFFFF" stroke="#0F766E" stroke-width="0.4" /><text x="${sh.cx}" y="${(sh.cy + 1.5).toFixed(1)}" text-anchor="middle" font-size="4.4" font-weight="800" fill="#0F766E">${sh.numberTag}</text></g>\n`;
    }
  });

  let leadsXml = '';
  (doc.leads || []).forEach((l) => {
    const col = leadColorMap[l.colorId] || GLASS_LEADLINE_COLORS[0];
    leadsXml += `    <path id="lead_${l.order}" d="${l.d}" fill="none" stroke="${col.hex}" stroke-width="${l.widthMm}" stroke-linecap="round" stroke-linejoin="round" />\n`;
  });
  customShapes.forEach((sh, i) => {
    const col = leadColorMap[sh.colorId || doc.defaultLeadColor] || GLASS_LEADLINE_COLORS[0];
    leadsXml += `    <path id="part_lead_${i + 1}" d="${sh.svgD}" fill="none" stroke="${col.hex}" stroke-width="${sh.widthMm || doc.defaultLeadMm || 3}" stroke-linecap="round" stroke-linejoin="round" />\n`;
  });
  customSegments.forEach((seg, i) => {
    const d = seg.kind === 'quad' ? `M ${seg.x1} ${seg.y1} Q ${seg.cx} ${seg.cy} ${seg.x2} ${seg.y2}` : `M ${seg.x1} ${seg.y1} L ${seg.x2} ${seg.y2}`;
    const col = leadColorMap[seg.colorId || doc.defaultLeadColor] || GLASS_LEADLINE_COLORS[0];
    leadsXml += `    <path id="seg_lead_${i + 1}" d="${d}" fill="none" stroke="${col.hex}" stroke-width="${seg.widthMm || doc.defaultLeadMm || 3}" stroke-linecap="round" />\n`;
  });

  const holeCutXml = doc.hole
    ? `    <circle id="acrylic_punch_hole" cx="${doc.hole.cx}" cy="${doc.hole.cy}" r="${doc.hole.r || 2.0}" fill="none" stroke="#FF0000" stroke-width="0.025" />\n`
    : '';
  const wmXml = buildSvgWatermarkGroup(doc.baseW, doc.baseH, commercialState);

  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Blossom Atelier v27 — Adobe Illustrator & Acrylic Laser Cutter 1:1 mm Vector -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${rw}mm" height="${rh}mm" viewBox="0 0 ${doc.baseW} ${doc.baseH}">
  <g id="02_COLOR_PARTS" inkscape:groupmode="layer" inkscape:label="COLOR_PARTS">
${partsXml}  </g>
  <g id="03_LEAD_LINES" inkscape:groupmode="layer" inkscape:label="LEAD_LINES">
${leadsXml}  </g>
  <g id="04_PART_LABELS" inkscape:groupmode="layer" inkscape:label="PART_LABELS">
${labelsXml}  </g>
  <g id="01_CUT_OUTLINE" inkscape:groupmode="layer" inkscape:label="CUT_OUTLINE_ACRYLIC_RED">
    <path id="acrylic_outer_cut" d="${outerD}" fill="none" stroke="#FF0000" stroke-width="0.025" stroke-linejoin="round" />
${holeCutXml}  </g>${wmXml}
</svg>`;
}

export default function BlossomGlassArtStudioPro({ isDark = false, onNotify }) {
  const { containerRef, mode } = useAdaptiveStudioLayout();
  const commercial = useCommercial();

  // 기본 시작: 100% 빈 화면(백지 아크릴 판)에서 2D CAD로 바로 직접 설계!
  const [activePlatePresetId, setActivePlatePresetId] = useState(BLANK_PLATE_PRESETS[0].id);
  const [doc, setDoc] = useState(() => createBlankGlassDoc(BLANK_PLATE_PRESETS[0], '새 글라스아트 도안'));
  const [scalePct, setScalePct] = useState(100);
  const [viewMode, setViewMode] = useState('cad'); // 첫 화면: 'cad' (2D 백지 직접 설계) | '3d' | 'diy_kit' | 'promo' | 'net_3d' | 'film_kit'
  const [autoRotate3D, setAutoRotate3D] = useState(true);

  // 빈 화면(백지) 직접 제작 · 2D CAD 정밀 도구 상태
  const [glassStep, setGlassStep] = useState('sketch');
  const [acrylicThickId, setAcrylicThickId] = useState('3T');
  const [acrylicOffsetMm, setAcrylicOffsetMm] = useState(3.5);
  const [acrylicOutlineD, setAcrylicOutlineD] = useState('');
  const [acrylicOutlineLoop, setAcrylicOutlineLoop] = useState([]);
  const [acrylicHoles, setAcrylicHoles] = useState(() => ACRYLIC_HOLE_PRESETS[0].holes(210, 297));
  const [newHoleDiaMm, setNewHoleDiaMm] = useState(3.5);
  const [solidModelId, setSolidModelId] = useState('pyramid_lamp');
  const [solidParams, setSolidParams] = useState({ w: 120, h: 145, topW: 48, faces: 6 });
  const [flowchartSteps, setFlowchartSteps] = useState([
    '1. 아크릴 앞면의 보호 시트지를 떼어내세요.',
    '2. 글라스아트 시트지를 아크릴 뒤면에 번호 순서대로 붙여주세요. (공기가 들어가지 않도록 헤라로 밀어주세요)',
    '3. 본인이 원하는 색상의 납선을 내부 짧은 선 → 곡선 → 외곽선 순서로 붙여주세요.',
    '4. 납선 교차점은 45° 사선 컷팅 후 본폴더로 단단히 압착해 주세요.',
    '5. 모든 작업을 완료한 뒤 타공 위치에 고리·체인·부자재를 걸어 완성하세요!'
  ]);
  const [cadTool, setCadTool] = useState('smart_pen'); // 'smart_pen' | 'draw_line' | 'draw_curve' | 'paint_fill' | 'select' | 'number'
  const [activeFilmId, setActiveFilmId] = useState(GLASS_DEFAULT_FILMS[0].id);
  const [customSegments, setCustomSegments] = useState([]);
  const [customShapes, setCustomShapes] = useState([]);
  const [cadHistory, setCadHistory] = useState([]);
  const [cadFuture, setCadFuture] = useState([]);
  const [freehandDraft, setFreehandDraft] = useState(null);
  const [stabilizerPct, setStabilizerPct] = useState(65);
  const [showNumbersOnCad, setShowNumbersOnCad] = useState(true);
  const [nextNumberTag, setNextNumberTag] = useState(1);
  const [selectedSegId, setSelectedSegId] = useState(null);
  const [selectedShapeId, setSelectedShapeId] = useState(null);
  const [draftSeg, setDraftSeg] = useState(null);
  const [snapIndicator, setSnapIndicator] = useState(null);
  const [photoOverlay, setPhotoOverlay] = useState(null);

  // 밑그림 트레이싱 (빈 화면 위에서 도안 따기)
  const [underlayImg, setUnderlayImg] = useState(null);
  const [underlayOpacity, setUnderlayOpacity] = useState(0.35);

  // 새 백지 캔버스 설정 모달
  const [blankModalOpen, setBlankModalOpen] = useState(false);
  const [blankForm, setBlankForm] = useState({
    name: '나만의 글라스아트 도안',
    presetId: BLANK_PLATE_PRESETS[0].id,
    plateShape: 'circle',
    lifestyleId: 'flat_suncatcher',
    baseW: 210,
    baseH: 297,
    faces: 1
  });

  // 조명 · 각도 · 룩북 · DIY 키트 상태
  const [lightOn, setLightOn] = useState(true);
  const [lightSourceId, setLightSourceId] = useState('k2700');
  const [dimmerPct, setDimmerPct] = useState(86);
  const [lightAngleDeg, setLightAngleDeg] = useState(38);
  const [lightElevDeg, setLightElevDeg] = useState(42);
  const [lampFaces, setLampFaces] = useState(6);
  const [signText, setSignText] = useState('OPEN');
  const [signSubText, setSignSubText] = useState('BLOSSOM ATELIER');

  // DIY 키트 A4 & 실사 홍보물 옵션
  const [posterTheme, setPosterTheme] = useState('linen_atelier');
  const [kitLineArtMode, setKitLineArtMode] = useState(false);
  const [chainLengthCm, setChainLengthCm] = useState(15);
  const [promoSceneId, setPromoSceneId] = useState('window_table');
  const [promoAspect, setPromoAspect] = useState('4:5');
  const [promoHeadline, setPromoHeadline] = useState('');
  const [promoSubline, setPromoSubline] = useState('원데이 클래스 · DIY 키트 주문 제작 (@blossom_topper_)');

  // 패널 선택 상태
  const [selectedCellId, setSelectedCellId] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState(null);
  const [leftTab, setLeftTab] = useState('films'); // 'films' | 'leads' | 'class'
  const [rightTab, setRightTab] = useState('light'); // 'light' | 'specs' | 'print'
  const [printLayout, setPrintLayout] = useState('1up');
  const [printMirror, setPrintMirror] = useState(false);
  const [classStudentCount, setClassStudentCount] = useState(20);

  // 커스텀 시트지 사진 업로드함
  const [customFilms, setCustomFilms] = useState(() => safeStorage.load(CUSTOM_FILM_STORAGE_KEY, []));
  const [newFilmName, setNewFilmName] = useState('');
  const [newFilmType, setNewFilmType] = useState('translucent');
  const [newFilmPhoto, setNewFilmPhoto] = useState('');
  const [newFilmColor, setNewFilmColor] = useState('#7DD3FC');

  const filmFileRef = useRef(null);
  const photoTo3DRef = useRef(null);
  const underlayFileRef = useRef(null);
  const autoTraceFileRef = useRef(null);
  const acrylicNukkiFileRef = useRef(null);
  const threeHostRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const diyKitCanvasRef = useRef(null);
  const promoCanvasRef = useRef(null);
  const solidPreviewCanvasRef = useRef(null);
  const cadDragRef = useRef(null);

  const notify = useCallback((msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  }, [onNotify]);

  // Undo/Redo 스냅샷 기록
  const pushCadSnapshot = useCallback((nextShapes, nextSegs) => {
    setCadHistory((h) => [{ shapes: customShapes, segs: customSegments }, ...h.slice(0, 24)]);
    setCadFuture([]);
    if (nextShapes !== undefined) setCustomShapes(nextShapes);
    if (nextSegs !== undefined) setCustomSegments(nextSegs);
  }, [customShapes, customSegments]);

  const handleCadUndo = () => {
    if (!cadHistory.length) return;
    const [prev, ...rest] = cadHistory;
    setCadFuture((f) => [{ shapes: customShapes, segs: customSegments }, ...f.slice(0, 24)]);
    setCadHistory(rest);
    setCustomShapes(prev.shapes);
    setCustomSegments(prev.segs);
  };

  const handleCadRedo = () => {
    if (!cadFuture.length) return;
    const [next, ...rest] = cadFuture;
    setCadHistory((h) => [{ shapes: customShapes, segs: customSegments }, ...h.slice(0, 24)]);
    setCadFuture(rest);
    setCustomShapes(next.shapes);
    setCustomSegments(next.segs);
  };

  const allFilms = useMemo(() => [...GLASS_DEFAULT_FILMS, ...customFilms], [customFilms]);
  const filmsMap = useMemo(() => {
    const m = {};
    allFilms.forEach((f) => { m[f.id] = f; });
    return m;
  }, [allFilms]);

  const leadColorMap = useMemo(() => {
    const m = {};
    GLASS_LEADLINE_COLORS.forEach((c) => { m[c.id] = c; });
    return m;
  }, []);

  const activeLight = useMemo(
    () => GLASS_LIGHT_SOURCES.find((ls) => ls.id === lightSourceId) || GLASS_LIGHT_SOURCES[0],
    [lightSourceId]
  );

  const lifestyleMeta = useMemo(
    () => GLASS_LIFESTYLE_ITEMS.find((it) => it.id === doc.lifestyleId) || GLASS_LIFESTYLE_ITEMS[0],
    [doc.lifestyleId]
  );

  const panelCount = doc.lifestyleId === 'lamp_shade' ? lampFaces : lifestyleMeta.panels;

  const selectedCell = useMemo(
    () => (doc.cells || []).find((c) => c.id === selectedCellId) || null,
    [doc.cells, selectedCellId]
  );
  const selectedLead = useMemo(
    () => (doc.leads || []).find((l) => l.id === selectedLeadId) || doc.leads?.[0] || null,
    [doc.leads, selectedLeadId]
  );
  const selectedCustomShape = useMemo(
    () => customShapes.find((sh) => sh.id === selectedShapeId) || null,
    [customShapes, selectedShapeId]
  );
  const selectedSeg = useMemo(
    () => customSegments.find((s) => s.id === selectedSegId) || null,
    [customSegments, selectedSegId]
  );

  const handleSelectBlankPlate = (presetId) => {
    const pr = BLANK_PLATE_PRESETS.find((p) => p.id === presetId);
    if (!pr) return;
    setActivePlatePresetId(pr.id);
    const nextBlank = createBlankGlassDoc(pr, doc.name || `새 글라스아트 도안`);
    if (pr.isMirror) nextBlank.isMirror = true;
    setDoc(nextBlank);
    if (pr.faces > 1) setLampFaces(pr.faces);
    setSelectedCellId(null);
    setSelectedLeadId(null);
    notify(`[${pr.label}] 빈 아크릴 판으로 변경되었습니다.`);
  };

  const handleAddGlassStamp = (kind, label) => {
    const fm = filmsMap[activeFilmId] || GLASS_DEFAULT_FILMS[0];
    const r = Math.round(Math.min(doc.baseW, doc.baseH) * 0.16);
    const cx = Math.round(doc.baseW / 2 + (Math.random() - 0.5) * 16);
    const cy = Math.round(doc.baseH / 2 + (Math.random() - 0.5) * 16);
    const newSh = {
      id: uid('gsh'),
      shapeType: kind,
      label,
      cx,
      cy,
      r,
      svgD: buildGlassStampD(kind, cx, cy, r),
      widthMm: doc.defaultLeadMm || 3.0,
      colorId: doc.defaultLeadColor || 'antique',
      filmId: fm.id,
      fillHex: fm.color,
      numberTag: nextNumberTag
    };
    pushCadSnapshot([...customShapes, newSh], undefined);
    setNextNumberTag((n) => n + 1);
    setSelectedShapeId(newSh.id);
    setCadTool('select');
    setViewMode('cad');
    notify(`${label} 유리 셀(#${nextNumberTag}) 추가됨 — 드래그해 옮기거나 시트지를 바꿔보세요.`);
  };

  const handleStartBlankFromModal = () => {
    const preset = BLANK_PLATE_PRESETS.find((p) => p.id === blankForm.presetId) || BLANK_PLATE_PRESETS[0];
    const customPreset = {
      ...preset,
      plateShape: blankForm.plateShape,
      lifestyleId: blankForm.lifestyleId,
      baseW: Math.max(50, Number(blankForm.baseW) || 140),
      baseH: Math.max(50, Number(blankForm.baseH) || 140)
    };
    const blankDoc = createBlankGlassDoc(customPreset, blankForm.name.trim() || '새 백지 도안');
    setDoc(blankDoc);
    setLampFaces(blankForm.faces || 6);
    setCustomSegments([]);
    setCustomShapes([]);
    setCadHistory([]);
    setCadFuture([]);
    setSelectedCellId(null);
    setSelectedLeadId(null);
    setSelectedSegId(null);
    setSelectedShapeId(null);
    setPhotoOverlay(null);
    setNextNumberTag(1);
    setBlankModalOpen(false);
    setViewMode('cad');
    setCadTool('smart_pen');
    notify(`새 백지 도안(${blankDoc.baseW}×${blankDoc.baseH}mm) 생성 완료!`);
  };

  const realW = Math.round(doc.baseW * (scalePct / 100));
  const realH = Math.round(doc.baseH * (scalePct / 100));

  // 납선 실측 & 시트지 그룹 (템플릿 + 백지 커스텀 모두 자동 합산!)
  const leadAnalytics = useMemo(() => {
    const s = scalePct / 100;
    const perLead = (doc.leads || []).map((l) => ({ ...l, lenMm: estimatePathLength(l.d, s) }));
    const customSegMm = customSegments.reduce((acc, seg) => acc + measureSegmentLengthMm(seg) * s, 0);
    const customShapeMm = customShapes.reduce((acc, sh) => acc + estimatePathLength(sh.svgD, s), 0);
    const singlePanelMm = perLead.reduce((acc, l) => acc + l.lenMm, 0) + customSegMm + customShapeMm;
    const cornerSeamMm = lifestyleMeta.cornerLeadMm > 0 ? realH * panelCount : 0;
    const totalRawMm = singlePanelMm * panelCount + cornerSeamMm;
    const totalWithMarginCm = Number(((totalRawMm * 1.15) / 10).toFixed(1));
    const totalMeters = Number((totalWithMarginCm / 100).toFixed(2));
    const leadCost = Math.round(totalMeters * 780);
    const filmCost = Math.round(((realW * realH) / 100) * 14 * panelCount);
    const unitCost = leadCost + filmCost + lifestyleMeta.hardwareCost;
    const recClassPrice = Math.ceil((unitCost * 3.4 + 14000) / 1000) * 1000;
    return { perLead, totalWithMarginCm, totalMeters, leadCost, filmCost, unitCost, recClassPrice };
  }, [doc.leads, customSegments, customShapes, scalePct, panelCount, realW, realH, lifestyleMeta]);

  const filmGroups = useMemo(() => {
    const map = {};
    (doc.cells || []).forEach((c) => {
      if (!map[c.filmId]) map[c.filmId] = { film: filmsMap[c.filmId] || GLASS_DEFAULT_FILMS[0], cells: [] };
      map[c.filmId].cells.push({ id: c.id, order: c.order, name: c.name });
    });
    customShapes.forEach((sh, i) => {
      if (sh.fillHex === 'none') return;
      const fid = sh.filmId || 'custom_shape_film';
      const fm = filmsMap[fid] || { id: fid, code: 'CUSTOM', name: '직접 지정 컬러', color: sh.fillHex || '#7DD3FC', type: 'translucent' };
      if (!map[fid]) map[fid] = { film: fm, cells: [] };
      map[fid].cells.push({ id: sh.id, order: sh.numberTag || i + 1, name: sh.label || '직접 그린 셀' });
    });
    return Object.values(map);
  }, [doc.cells, customShapes, filmsMap]);

  const acrylicThickMeta = useMemo(
    () => ACRYLIC_THICKNESS_SPECS.find((t) => t.id === acrylicThickId) || ACRYLIC_THICKNESS_SPECS[1],
    [acrylicThickId]
  );

  const holeWarnings = useMemo(
    () => validateAcrylicHoles(acrylicHoles, realW, realH, acrylicThickMeta.mm),
    [acrylicHoles, realW, realH, acrylicThickMeta.mm]
  );

  const solidBlueprint = useMemo(
    () => computeGlass3DBlueprint(solidModelId, solidParams),
    [solidModelId, solidParams]
  );

  const solidPanelCards = useMemo(
    () => buildGlassSolidPanelList(solidBlueprint),
    [solidBlueprint]
  );

  useEffect(() => {
    if (viewMode !== 'net_3d' || !solidPreviewCanvasRef.current) return;
    renderGlass3DParametricPreview(solidPreviewCanvasRef.current, solidBlueprint, {
      isDark,
      lightOn,
      leadHex: leadColorMap[doc.defaultLeadColor]?.hex || '#2C2A27'
    });
  }, [viewMode, solidBlueprint, isDark, lightOn, doc.defaultLeadColor, leadColorMap]);

  const multiSizeMatrix = useMemo(() => {
    const singleMm = Math.max(120, (leadAnalytics.totalWithMarginCm * 10) / Math.max(1, panelCount * 1.15));
    return computeGlassMultiSizeMatrix({
      baseW: doc.baseW,
      baseH: doc.baseH,
      singlePanelLeadMm: singleMm,
      panelCount,
      leadWidthMm: doc.defaultLeadMm || 3.0,
      hardwareCost: lifestyleMeta.hardwareCost || 1100,
      studentCount: classStudentCount
    });
  }, [doc.baseW, doc.baseH, doc.defaultLeadMm, leadAnalytics.totalWithMarginCm, panelCount, lifestyleMeta.hardwareCost, classStudentCount]);

  // 아크릴 커팅 외곽선 자동 누끼 추출 (사진/스케치 -> +offsetMm 레이저 커팅 실루엣!)
  const handleExtractAcrylicNukki = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        setUnderlayOpacity(0.32);
        extractAcrylicOuterContourFromImage(im, {
          boardW: doc.baseW,
          heightMm: doc.baseH,
          boardH: doc.baseH,
          offsetMm: acrylicOffsetMm,
          tolerance: 36
        }).then((res) => {
          setAcrylicOutlineD(res.outlineSvgD);
          setAcrylicOutlineLoop(res.outlineLoop);
          setViewMode('cad');
          setRightTab('print');
          notify(`누끼 아크릴 커팅 외곽선(+${acrylicOffsetMm}mm · 둘레 ${res.perimeterMm}mm) 자동 추출 완료!`);
        });
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // 9단계: 도형 외곽선 -> 납선 세그먼트 자동 추출 (1클릭 납선 붙이기!)
  const handleAutoGenerateLeadsFromParts = () => {
    if (customShapes.length === 0) return notify('먼저 2단계 [선정밀화] 또는 도형을 추가해 주세요.');
    const added = [];
    customShapes.forEach((sh) => {
      if (sh.x != null && sh.w != null && sh.h != null) {
        const x1 = sh.x, y1 = sh.y, x2 = sh.x + sh.w, y2 = sh.y + sh.h;
        added.push(
          { id: uid('aln'), kind: 'line', x1, y1, x2, y2: y1, cx: (x1 + x2) / 2, cy: y1, widthMm: doc.defaultLeadMm || 3, colorId: doc.defaultLeadColor || 'antique' },
          { id: uid('aln'), kind: 'line', x1: x2, y1, x2, y2, cx: x2, cy: (y1 + y2) / 2, widthMm: doc.defaultLeadMm || 3, colorId: doc.defaultLeadColor || 'antique' },
          { id: uid('aln'), kind: 'line', x1: x2, y1: y2, x2: x1, y2, cx: (x1 + x2) / 2, cy: y2, widthMm: doc.defaultLeadMm || 3, colorId: doc.defaultLeadColor || 'antique' },
          { id: uid('aln'), kind: 'line', x1, y1: y2, x2: x1, y2: y1, cx: x1, cy: (y1 + y2) / 2, widthMm: doc.defaultLeadMm || 3, colorId: doc.defaultLeadColor || 'antique' }
        );
      }
    });
    if (!added.length) return notify('추출할 사각/파츠 경계가 없습니다.');
    pushCadSnapshot(undefined, [...customSegments, ...added]);
    setGlassStep('leadline');
    notify(`파츠 경계에서 납선 ${added.length}개 자동 배치 완료!`);
  };

  // 필름지 컬러차트 고해상도 PNG 다운로드 (IMG_4992 스타일)
  const handleDownloadFilmColorChartPng = () => {
    const c = document.createElement('canvas');
    renderGlassFilmColorChartCanvas(c, allFilms, commercial?.license?.brandTag || '@blossom_topper_', commercial);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `Blossom_글라스아트_필름컬러차트_${allFilms.length}종.png`;
    a.click();
    notify('공방용 글라스아트 필름지 컬러차트 PNG 저장 완료!');
  };

  // @blossom_topper_ 실전 워크시트 A4 PDF 인쇄 (IMG_5002 레이아웃 그대로!)
  const handlePrintBlossomWorksheet = (copies = 2) => {
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const svgArt = buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, {
      cutOnly: false,
      mirror: false,
      showNumbers: true,
      customSegments,
      customShapes
    });
    const html = buildBlossomClassWorksheetHtml({
      title: doc.name,
      realW,
      realH,
      acrylicThickMm: acrylicThickMeta.mm,
      leadMm: doc.defaultLeadMm || 3.0,
      leadTotalCm: leadAnalytics.totalWithMarginCm,
      svgArtwork: svgArt,
      flowchartSteps,
      filmLegend: filmGroups.map((fg) => ({
        name: fg.film.name,
        color: fg.film.color,
        nums: fg.cells.map((c) => c.order).join(',')
      })),
      copies,
      brandName: 'blossom',
      commercialState: commercial
    });
    win.document.write(html);
    win.document.close();
  };

  // 아크릴 발주용 1:1 SVG / DXF 내보내기
  const handleExportAcrylicOrderSvg = () => {
    const allParts = [
      ...(doc.cells || []).map((c) => ({ ...c, fillHex: filmsMap[c.filmId]?.color || '#CBD5E1' })),
      ...customShapes.map((sh) => ({ ...sh, fillHex: (sh.filmId && filmsMap[sh.filmId]?.color) || sh.fillHex }))
    ];
    const allLeads = [
      ...(doc.leads || []),
      ...customSegments
    ];
    const xml = buildAcrylicCuttingOrderSvg({
      title: doc.name,
      widthMm: realW,
      heightMm: realH,
      acrylicThickMm: acrylicThickMeta.mm,
      kerfMm: acrylicThickMeta.kerfMm,
      outerCutPathD: acrylicOutlineD || doc.plateBoundaryD,
      holes: acrylicHoles,
      parts: allParts,
      leadSegments: allLeads,
      leadWidthMm: doc.defaultLeadMm || 3.0,
      leadHex: leadColorMap[doc.defaultLeadColor]?.hex || '#1C1917',
      includeFilmMirror: true,
      commercialState: commercial
    });
    triggerFileDownload(xml, `${doc.name}_아크릴발주_${acrylicThickMeta.id}_1to1.svg`, 'image/svg+xml');
    notify(`아크릴 발주용 일러스트 SVG(${acrylicThickMeta.id} · 타공 ${acrylicHoles.length}구 · 시트지 반전컷 포함) 저장 완료!`);
  };

  const handleExportAcrylicOrderDxf = () => {
    const dxf = buildAcrylicCuttingOrderDxf({
      widthMm: realW,
      heightMm: realH,
      outlineLoop: acrylicOutlineLoop,
      holes: acrylicHoles
    });
    triggerFileDownload(dxf, `${doc.name}_아크릴발주_${acrylicThickMeta.id}.dxf`, 'application/dxf');
    notify(`아크릴 레이저/CAD용 1:1 DXF(${acrylicThickMeta.id}) 저장 완료!`);
  };

  // 필름 선택 시: 선택된 셀 또는 선택된 커스텀 도형에 즉시 적용!
  const handleSelectFilm = (filmId) => {
    setActiveFilmId(filmId);
    const fm = filmsMap[filmId];
    if (!fm) return;
    if (selectedShapeId) {
      const nextShapes = customShapes.map((sh) => (sh.id === selectedShapeId ? { ...sh, filmId, fillHex: fm.color } : sh));
      pushCadSnapshot(nextShapes, undefined);
      notify(`선택 도형 → [${fm.name}] 적용됨`);
      return;
    }
    if (selectedCellId) {
      setDoc((prev) => ({
        ...prev,
        cells: (prev.cells || []).map((c) => (c.id === selectedCellId ? { ...c, filmId } : c))
      }));
      notify(`셀 #${selectedCell?.order || ''} → [${fm.name}] 적용됨`);
    }
  };

  const handleApplyLeadColorAll = (colorId) => {
    setDoc((prev) => ({ ...prev, defaultLeadColor: colorId, leads: (prev.leads || []).map((l) => ({ ...l, colorId })) }));
    setCustomSegments((prev) => prev.map((s) => ({ ...s, colorId })));
    setCustomShapes((prev) => prev.map((sh) => ({ ...sh, colorId })));
    notify(`전체 납선 색상 → ${leadColorMap[colorId]?.name}`);
  };

  const handleApplyLeadWidthAll = (mm) => {
    setDoc((prev) => ({ ...prev, defaultLeadMm: mm, leads: (prev.leads || []).map((l) => ({ ...l, widthMm: mm })) }));
    setCustomSegments((prev) => prev.map((s) => ({ ...s, widthMm: mm })));
    setCustomShapes((prev) => prev.map((sh) => ({ ...sh, widthMm: mm })));
    notify(`전체 납선 폭 → ${mm}mm`);
  };

  const handleUploadFilmPhoto = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        const side = Math.min(img.width, img.height) * 0.85;
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
        const px = ctx.getImageData(64, 64, 128, 128).data;
        let r = 0, g = 0, b = 0, cnt = 0;
        for (let i = 0; i < px.length; i += 16) { r += px[i]; g += px[i + 1]; b += px[i + 2]; cnt++; }
        const hex = '#' + [r, g, b].map((v) => Math.round(v / Math.max(1, cnt)).toString(16).padStart(2, '0')).join('').toUpperCase();
        setNewFilmPhoto(c.toDataURL('image/jpeg', 0.85));
        setNewFilmColor(hex);
        if (!newFilmName) setNewFilmName(file.name.replace(/\.[^.]+$/, '').slice(0, 14));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCustomFilm = () => {
    if (!newFilmPhoto) return notify('시트지 사진을 먼저 선택해 주세요.');
    const item = {
      id: uid('cfilm'),
      code: `MY-${String(customFilms.length + 1).padStart(2, '0')}`,
      name: newFilmName.trim() || '내 글라스 시트지',
      type: newFilmType,
      color: newFilmColor,
      color2: '#FFFFFF',
      textureUrl: newFilmPhoto
    };
    const next = [item, ...customFilms].slice(0, 24);
    setCustomFilms(next);
    safeStorage.save(CUSTOM_FILM_STORAGE_KEY, next);
    handleSelectFilm(item.id);
    setNewFilmName('');
    setNewFilmPhoto('');
    notify(`내 시트지 [${item.name}] 저장 완료`);
  };

  const handleAutoNukkiLineTrace = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        setUnderlayOpacity(0.28);
        extractGlassAutoVectorParts(im, {
          widthMm: doc.baseW,
          heightMm: doc.baseH,
          tolerance: 36,
          edgeThreshold: 130,
          partCount: 5
        }).then((res) => {
          const baseNum = nextNumberTag;
          const mappedShapes = res.shapes.map((sh, i) => ({
            ...sh,
            numberTag: baseNum + i,
            widthMm: doc.defaultLeadMm || 3.0,
            colorId: doc.defaultLeadColor || 'antique'
          }));
          const mappedSegs = res.segments.map((sg) => ({
            ...sg,
            widthMm: doc.defaultLeadMm || 3.0,
            colorId: doc.defaultLeadColor || 'antique'
          }));
          pushCadSnapshot([...customShapes, ...mappedShapes], [...customSegments, ...mappedSegs]);
          setNextNumberTag(baseNum + mappedShapes.length);
          setGlassStep('parts');
          setViewMode('cad');
          setRightTab('specs');
          notify(`자동 누끼 라인따기 완료! 파츠 ${mappedShapes.length}개 · 납선 ${mappedSegs.length}개 생성됨 (색상·번호 편집 가능)`);
        });
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateCustomShapeNumber = (id, rawVal) => {
    pushCadSnapshot(
      customShapes.map((sh) => (sh.id === id ? { ...sh, numberTag: rawVal, hideNumber: rawVal === '' } : sh)),
      undefined
    );
  };
  const handleDeleteCustomShape = (id) => {
    pushCadSnapshot(customShapes.filter((sh) => sh.id !== id), undefined);
    if (selectedShapeId === id) setSelectedShapeId(null);
    notify('선택 파츠가 삭제되었습니다.');
  };
  const handleRenumberAllShapes = () => {
    let idx = 1;
    pushCadSnapshot(
      customShapes.map((sh) => ({ ...sh, numberTag: sh.hideNumber ? '' : idx++ })),
      undefined
    );
    setNextNumberTag(idx);
    notify('파츠 번호가 1번부터 자동 재정렬되었습니다.');
  };

  const handleUploadUnderlay = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        setUnderlayImg(im);
        setViewMode('cad');
        notify('밑그림이 깔렸습니다. 투명도를 조절하며 위에서 납선을 따라 그려보세요.');
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoTo3DConvert = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const conv = convertPhotoToGlassArtwork(im, doc.baseW, doc.baseH);
        const albImg = new Image();
        const edgImg = new Image();
        let done = 0;
        const onReady = () => {
          done += 1;
          if (done === 2) {
            setPhotoOverlay({ albedoImg: albImg, edgeImg: edgImg, name: file.name });
            setViewMode('3d');
            notify(`[${file.name}] 스테인드글라스 자동 변환 완료`);
          }
        };
        albImg.onload = onReady;
        edgImg.onload = onReady;
        albImg.src = conv.photoAlbedoUrl || conv.albedoUrl;
        edgImg.src = conv.photoEdgeUrl || conv.edgeUrl;
      };
      im.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // A4 DIY 키트 고해상도 PNG 저장
  const handleDownloadDiyKitPng = () => {
    const c = document.createElement('canvas');
    renderGlassDiyKitSheetCanvas(c, doc, filmsMap, leadColorMap, leadAnalytics, {
      posterTheme, realW, realH, panelCount, lifestyleName: lifestyleMeta.name,
      chainLengthCm, customSegments, customShapes, photoOverlay, signText, signSubText,
      lineArtMode: kitLineArtMode, hiRes: true
    });
    applyCommercialWatermarkToCanvas(c.getContext('2d'), c.width, c.height, commercial);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${doc.name.replace(/\s+/g, '_')}_A4_DIY키트도안.png`;
    a.click();
    notify('300DPI급 A4 DIY 키트 도안지 PNG 저장 완료');
  };

  // 실사 확인용 · 홍보물 룩북 고해상도 PNG 저장
  const handleDownloadPromoPng = () => {
    const c = document.createElement('canvas');
    renderGlassPromoShowcaseCanvas(c, doc, filmsMap, leadColorMap, leadAnalytics, {
      sceneId: promoSceneId, aspect: promoAspect, lightAngleDeg, lightElevDeg, dimmerPct, activeLight,
      realW, realH, panelCount, lifestyleName: lifestyleMeta.name, promoHeadline, promoSubline,
      customSegments, customShapes, photoOverlay, signText, signSubText, hiRes: true
    });
    applyCommercialWatermarkToCanvas(c.getContext('2d'), c.width, c.height, commercial);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${doc.name.replace(/\s+/g, '_')}_${promoSceneId}_홍보물.png`;
    a.click();
    notify('실사 확인용 · 홍보물 PNG 저장 완료');
  };

  // A4 1:1 실측 인쇄용 출강 도안지 PDF
  const handlePrintClassWorksheet = () => {
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) return notify('팝업 차단을 해제해 주세요.');
    const svgArt = buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, {
      cutOnly: false, mirror: printMirror, showNumbers: true, customSegments, customShapes
    });
    if (printLayout === 'tile_2x2') {
      const tilesHtml = [
        { idx: 1, label: '좌상단 (1/4)', tx: 0, ty: 0 },
        { idx: 2, label: '우상단 (2/4)', tx: -realW / 2, ty: 0 },
        { idx: 3, label: '좌하단 (3/4)', tx: 0, ty: -realH / 2 },
        { idx: 4, label: '우하단 (4/4)', tx: -realW / 2, ty: -realH / 2 }
      ].map((t) => `<div style="page-break-after:always;padding:8mm;">
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;margin-bottom:4mm;border-bottom:1px solid #cbd5e1;padding-bottom:2mm;">
          <span>${doc.name} — A4 2×2 대형 패널 분할 타일 ${t.label}</span>
          <span style="font-family:monospace;color:#0F766E;">십자 정렬선 맞춰 이어붙이기 · 총 ${realW}×${realH}mm</span>
        </div>
        <div style="width:180mm;height:245mm;overflow:hidden;border:1px dashed #0F766E;position:relative;">
          <div style="transform:translate(${t.tx}mm, ${t.ty}mm);transform-origin:top left;">${svgArt}</div>
        </div>
      </div>`).join('');
      win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${doc.name} — A4 2×2 분할 타일</title><style>@page{size:A4;margin:6mm;}body{margin:0;font-family:'Pretendard','Malgun Gothic',sans-serif;}@media print{.no-print{display:none;}}</style></head><body><div class="no-print" style="padding:10px 14px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;"><span style="font-size:12px;font-weight:800;">대형 패널 2×2 분할 타일 — 배율 100%로 4장 출력 후 이어붙이세요.</span><button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">4장 분할 인쇄 / PDF</button></div>${tilesHtml}</body></html>`);
      win.document.close();
      return;
    }
    const copies = printLayout === '4up' ? 4 : printLayout === '2up' ? 2 : 1;
    const gridCols = printLayout === '4up' ? '1fr 1fr' : '1fr';
    const filmLegend = filmGroups
      .map((fg) => `<div style="display:flex;align-items:center;gap:6px;font-size:10.5px;"><span style="width:12px;height:12px;border-radius:3px;background:${fg.film.color};border:1px solid #888;display:inline-block;"></span><b>${fg.film.name}</b> (${fg.cells.map((c) => `#${c.order}`).join(',')})</div>`)
      .join('');

    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${doc.name} — A4 실측 도안</title>
      <style>
        @page{size:A4;margin:10mm;} body{font-family:'Pretendard','Malgun Gothic',sans-serif;margin:0;color:#18181B;}
        .hdr{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1.5px solid #18181B;padding-bottom:6px;margin-bottom:10px;}
        .grid{display:grid;grid-template-columns:${gridCols};gap:8mm;justify-items:center;}
        .slot{border:1px dashed #CBD5E1;padding:4mm;border-radius:6px;text-align:center;}
        .legend{margin-top:10px;border:1px solid #E2E8F0;border-radius:8px;padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:4px;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="no-print" style="padding:10px 14px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;font-weight:800;">인쇄 시 반드시 [배율 100% / 실제 크기]로 출력하세요.</span>
        <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 실측 인쇄 / PDF 저장</button>
      </div>
      <div style="padding:6mm;">
        <div class="hdr">
          <div><div style="font-size:16px;font-weight:900;">${doc.name} (${lifestyleMeta.short} · ${panelCount}면)</div><div style="font-size:11px;color:#64748B;">실측 ${realW}×${realH}mm | 총 납선 ${leadAnalytics.totalWithMarginCm}cm (+15% 여유)</div></div>
          <div style="font-size:10px;font-family:monospace;color:#0F766E;">@blossom_topper_</div>
        </div>
        <div class="grid">${Array.from({ length: copies }).map((_, idx) => `<div class="slot">${svgArt}<div style="font-size:9px;color:#64748B;margin-top:3px;">#${idx + 1} (${realW}×${realH}mm)</div></div>`).join('')}</div>
        <div class="legend">${filmLegend}</div>
      </div>${buildPrintWatermarkHtml(commercial)}</body></html>`);
    win.document.close();
  };

  // =====================================================================
  // WebGL 3D 실시간 PBR 뷰포트 (조명 각도/고도 Caustics 실시간 연동!)
  // =====================================================================
  const { status: threeStatus } = useThreeViewport({
    containerRef: threeHostRef,
    active: viewMode === '3d',
    isDark: lightOn ? true : isDark,
    bgHex: lightOn ? '#0D1117' : (isDark ? '#121514' : '#ECEBE7'),
    autoRotate: autoRotate3D,
    initialYaw: 0.42,
    initialPitch: 0.24,
    initialDist: 5.2,
    onSceneBuild: (THREE, root, bundle) => {
      buildGlassArt3DScene(THREE, root, bundle, doc, filmsMap, leadColorMap, {
        lightOn,
        activeLight,
        dimmerPct,
        lightAngleDeg,
        lightElevDeg,
        lampFaces,
        customSegments,
        customShapes,
        signText,
        signSubText,
        photoOverlay
      });
    },
    onAnimate: (t, dt, bundle) => {
      if (activeLight.flicker) animateFlickerLights(t, dt, bundle);
    },
    deps: [doc, filmsMap, leadColorMap, lightOn, activeLight, dimmerPct, lightAngleDeg, lightElevDeg, lampFaces, customSegments, customShapes, signText, signSubText, photoOverlay]
  });

  // 2D CAD 교차점 (45° 사선 컷팅 Miter 표시)
  const cadMiterPoints = useMemo(() => {
    const pts = [];
    for (let i = 0; i < customSegments.length; i++) {
      for (let j = i + 1; j < customSegments.length; j++) {
        const ix = lineSegIntersection(customSegments[i], customSegments[j]);
        if (ix) pts.push(ix);
      }
    }
    return pts;
  }, [customSegments]);

  // 2D CAD 캔버스 실시간 렌더링
  useEffect(() => {
    if (viewMode !== 'cad' || !previewCanvasRef.current) return;
    renderGlassArtPrecision2DCad(previewCanvasRef.current, doc, filmsMap, leadColorMap, {
      viewMode: 'cad',
      customSegments,
      customShapes,
      freehandDraft,
      showNumbers: showNumbersOnCad,
      selectedCellId,
      selectedShapeId,
      selectedSegId,
      draftSeg,
      snapIndicator,
      miterPoints: cadMiterPoints,
      photoOverlay,
      underlayImg,
      underlayOpacity,
      acrylicOutlineD,
      acrylicHoles,
      holeWarningIds: holeWarnings.map((w) => w.holeId),
      isDark
    });
  }, [viewMode, doc, filmsMap, leadColorMap, customSegments, customShapes, freehandDraft, showNumbersOnCad, selectedCellId, selectedShapeId, selectedSegId, draftSeg, snapIndicator, cadMiterPoints, photoOverlay, underlayImg, underlayOpacity, acrylicOutlineD, acrylicHoles, holeWarnings, isDark]);

  // DIY 키트 A4 도안지 실시간 렌더링
  useEffect(() => {
    if (viewMode !== 'diy_kit' || !diyKitCanvasRef.current) return;
    renderGlassDiyKitSheetCanvas(diyKitCanvasRef.current, doc, filmsMap, leadColorMap, leadAnalytics, {
      posterTheme, realW, realH, panelCount, lifestyleName: lifestyleMeta.name,
      chainLengthCm, customSegments, customShapes, photoOverlay, signText, signSubText,
      lineArtMode: kitLineArtMode
    });
  }, [viewMode, doc, filmsMap, leadColorMap, leadAnalytics, posterTheme, realW, realH, panelCount, lifestyleMeta, chainLengthCm, customSegments, customShapes, photoOverlay, signText, signSubText, kitLineArtMode]);

  // 실사 확인용 · 홍보물 룩북 실시간 렌더링
  useEffect(() => {
    if (viewMode !== 'promo' || !promoCanvasRef.current) return;
    renderGlassPromoShowcaseCanvas(promoCanvasRef.current, doc, filmsMap, leadColorMap, leadAnalytics, {
      sceneId: promoSceneId, aspect: promoAspect, lightAngleDeg, lightElevDeg, dimmerPct, activeLight,
      realW, realH, panelCount, lifestyleName: lifestyleMeta.name, promoHeadline, promoSubline,
      customSegments, customShapes, photoOverlay, signText, signSubText
    });
  }, [viewMode, doc, filmsMap, leadColorMap, leadAnalytics, promoSceneId, promoAspect, lightAngleDeg, lightElevDeg, dimmerPct, activeLight, realW, realH, panelCount, lifestyleMeta, promoHeadline, promoSubline, customSegments, customShapes, photoOverlay, signText, signSubText]);

  // 2D CAD 좌표 변환
  const getCadBoardPt = (e) => {
    const c = previewCanvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const rect = c.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 720;
    const cy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 560;
    const padL = 42, padT = 36, padR = 24, padB = 34;
    const scale = Math.min((720 - padL - padR) / doc.baseW, (560 - padT - padB) / doc.baseH);
    const offX = padL + (720 - padL - padR - doc.baseW * scale) / 2;
    const offY = padT + (560 - padT - padB - doc.baseH * scale) / 2;
    return { x: (cx - offX) / scale, y: (cy - offY) / scale };
  };

  // 2D CAD 인터랙션 (스마트 펜 / 직선 / 곡선 / 페인트통 채우기 / 선택 / 번호)
  const handleCadPointerDown = (e) => {
    const raw = getCadBoardPt(e);
    const ctx = previewCanvasRef.current?.getContext('2d');

    // 0. 아크릴 타공 배치 모드: 클릭한 좌표에 실측 Ø 타공 즉시 추가!
    if (cadTool === 'add_hole') {
      const nh = {
        id: uid('ahole'),
        label: `타공 ${acrylicHoles.length + 1}`,
        cx: Number(raw.x.toFixed(1)),
        cy: Number(raw.y.toFixed(1)),
        diaMm: Number(newHoleDiaMm) || 3.5
      };
      setAcrylicHoles((prev) => [...prev, nh]);
      notify(`아크릴 타공 Ø${nh.diaMm}mm 배치됨 (${nh.cx}, ${nh.cy}mm)`);
      return;
    }

    // 1. 시트지 채우기 (페인트통): 클릭한 커스텀 도형 또는 템플릿 셀에 현재 선택 필름 입히기!
    if (cadTool === 'paint_fill') {
      const fm = filmsMap[activeFilmId] || GLASS_DEFAULT_FILMS[0];
      if (ctx) {
        for (let i = customShapes.length - 1; i >= 0; i--) {
          const sh = customShapes[i];
          if (ctx.isPointInPath(new Path2D(sh.svgD), raw.x, raw.y)) {
            const next = customShapes.map((item) => (item.id === sh.id ? { ...item, filmId: fm.id, fillHex: fm.color } : item));
            pushCadSnapshot(next, undefined);
            setSelectedShapeId(sh.id);
            notify(`셀 #${sh.numberTag || i + 1} → [${fm.name}] 채우기 완료`);
            return;
          }
        }
        for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
          const c = doc.cells[i];
          if (ctx.isPointInPath(new Path2D(c.d), raw.x, raw.y)) {
            setDoc((prev) => ({ ...prev, cells: prev.cells.map((it) => (it.id === c.id ? { ...it, filmId: fm.id } : it)) }));
            setSelectedCellId(c.id);
            notify(`셀 #${c.order} (${c.name}) → [${fm.name}] 채우기 완료`);
            return;
          }
        }
      }
      return;
    }

    // 2. 번호 태깅
    if (cadTool === 'number') {
      if (ctx) {
        for (let i = customShapes.length - 1; i >= 0; i--) {
          const sh = customShapes[i];
          if (ctx.isPointInPath(new Path2D(sh.svgD), raw.x, raw.y)) {
            const next = customShapes.map((item) => (item.id === sh.id ? { ...item, numberTag: nextNumberTag } : item));
            pushCadSnapshot(next, undefined);
            setNextNumberTag((n) => n + 1);
            notify(`도형 번호 #${nextNumberTag} 지정됨`);
            return;
          }
        }
      }
      const nearCell = (doc.cells || []).find((c) => c.labelPos && Math.hypot(c.labelPos[0] - raw.x, c.labelPos[1] - raw.y) < 12);
      if (nearCell) {
        setDoc((prev) => ({ ...prev, cells: prev.cells.map((c) => (c.id === nearCell.id ? { ...c, order: nextNumberTag } : c)) }));
        setNextNumberTag((n) => n + 1);
        notify(`셀 번호 #${nextNumberTag} 변경됨`);
      }
      return;
    }

    // 3. 스마트 펜 (자유 손그림 -> 원/타원/사각/삼각/직선/아치 자동 보정 + 시트지 자동 채움!)
    if (cadTool === 'smart_pen') {
      setFreehandDraft([{ x: Number(raw.x.toFixed(1)), y: Number(raw.y.toFixed(1)), t: Date.now() }]);
      return;
    }

    // 4. 정밀 직선 / 베지어 곡선 납선
    if (cadTool === 'draw_line' || cadTool === 'draw_curve') {
      const snapped = findMagneticSnap(raw.x, raw.y, customSegments, 0.5, 5.0);
      setSnapIndicator(snapped);
      setDraftSeg({
        id: uid('cseg'),
        kind: cadTool === 'draw_curve' ? 'quad' : 'line',
        x1: snapped.x, y1: snapped.y,
        x2: snapped.x, y2: snapped.y,
        cx: snapped.x, cy: snapped.y,
        widthMm: doc.defaultLeadMm || 3.0,
        colorId: doc.defaultLeadColor || 'antique'
      });
      return;
    }

    // 5. 선택 · 제어점 편집
    for (let i = customSegments.length - 1; i >= 0; i--) {
      const s = customSegments[i];
      const handles = [
        { k: 'p1', x: s.x1, y: s.y1 },
        { k: 'p2', x: s.x2, y: s.y2 },
        ...(s.kind === 'quad' ? [{ k: 'cp', x: s.cx, y: s.cy }] : [])
      ];
      for (const hd of handles) {
        if (Math.hypot(hd.x - raw.x, hd.y - raw.y) < 6.5) {
          setSelectedSegId(s.id);
          setSelectedShapeId(null);
          cadDragRef.current = { segId: s.id, handle: hd.k };
          return;
        }
      }
    }
    if (ctx) {
      for (let i = customShapes.length - 1; i >= 0; i--) {
        const sh = customShapes[i];
        if (ctx.isPointInPath(new Path2D(sh.svgD), raw.x, raw.y)) {
          setSelectedShapeId(sh.id);
          setSelectedSegId(null);
          setSelectedCellId(null);
          if (sh.shapeType && sh.r) {
            cadDragRef.current = { kind: 'shape', shapeId: sh.id, sx: raw.x, sy: raw.y, ox: sh.cx, oy: sh.cy };
          }
          return;
        }
      }
      for (let i = (doc.cells || []).length - 1; i >= 0; i--) {
        const c = doc.cells[i];
        if (ctx.isPointInPath(new Path2D(c.d), raw.x, raw.y)) {
          setSelectedCellId(c.id);
          setSelectedShapeId(null);
          setSelectedSegId(null);
          return;
        }
      }
    }
    setSelectedSegId(null);
    setSelectedShapeId(null);
  };

  const handleCadPointerMove = (e) => {
    const raw = getCadBoardPt(e);
    if (freehandDraft) {
      const prev = freehandDraft[freehandDraft.length - 1];
      const st = stabilizeStrokePoint(prev, { x: raw.x, y: raw.y, t: Date.now() }, stabilizerPct);
      if (Math.hypot(st.x - prev.x, st.y - prev.y) >= 0.8) {
        setFreehandDraft((p) => (p ? [...p, st] : null));
      }
      return;
    }
    const snapped = findMagneticSnap(raw.x, raw.y, customSegments, 0.5, 5.0, cadDragRef.current?.segId || null);
    setSnapIndicator(snapped.type !== 'grid' ? snapped : null);

    if (draftSeg) {
      const mx = (draftSeg.x1 + snapped.x) / 2;
      const my = (draftSeg.y1 + snapped.y) / 2;
      const dx = snapped.x - draftSeg.x1;
      const dy = snapped.y - draftSeg.y1;
      const len = Math.hypot(dx, dy) || 1;
      const lift = draftSeg.kind === 'quad' ? Math.min(22, len * 0.25) : 0;
      setDraftSeg((p) => (p ? { ...p, x2: snapped.x, y2: snapped.y, cx: snapStep(mx - (dy / len) * lift, 0.5), cy: snapStep(my + (dx / len) * lift, 0.5) } : null));
      return;
    }
    if (cadDragRef.current) {
      if (cadDragRef.current.kind === 'shape') {
        const { shapeId, sx, sy, ox, oy } = cadDragRef.current;
        const ncx = Math.round(ox + (raw.x - sx));
        const ncy = Math.round(oy + (raw.y - sy));
        setCustomShapes((prev) => prev.map((sh) => (sh.id === shapeId ? { ...sh, cx: ncx, cy: ncy, svgD: buildGlassStampD(sh.shapeType, ncx, ncy, sh.r) } : sh)));
        return;
      }
      const { segId, handle } = cadDragRef.current;
      setCustomSegments((prev) => prev.map((s) => {
        if (s.id !== segId) return s;
        if (handle === 'p1') return { ...s, x1: snapped.x, y1: snapped.y };
        if (handle === 'p2') return { ...s, x2: snapped.x, y2: snapped.y };
        return { ...s, cx: snapped.x, cy: snapped.y };
      }));
    }
  };

  const handleCadPointerUp = () => {
    if (freehandDraft) {
      const rec = recognizeQuickShape(freehandDraft);
      if (rec) {
        if (rec.shapeType === 'line' || rec.shapeType === 'quad') {
          const newSeg = {
            id: uid('cseg'),
            kind: rec.shapeType === 'quad' ? 'quad' : 'line',
            x1: rec.x1, y1: rec.y1, x2: rec.x2, y2: rec.y2,
            cx: rec.cx ?? (rec.x1 + rec.x2) / 2,
            cy: rec.cy ?? (rec.y1 + rec.y2) / 2,
            widthMm: doc.defaultLeadMm || 3.0,
            colorId: doc.defaultLeadColor || 'antique'
          };
          pushCadSnapshot(undefined, [...customSegments, newSeg]);
          setSelectedSegId(newSeg.id);
          notify(`${rec.label} (납선 반영)`);
        } else {
          const fm = filmsMap[activeFilmId] || GLASS_DEFAULT_FILMS[0];
          const newSh = {
            id: uid('qsh'),
            ...rec,
            widthMm: doc.defaultLeadMm || 3.0,
            colorId: doc.defaultLeadColor || 'antique',
            filmId: fm.id,
            fillHex: fm.color,
            numberTag: nextNumberTag
          };
          pushCadSnapshot([...customShapes, newSh], undefined);
          setNextNumberTag((n) => n + 1);
          setSelectedShapeId(newSh.id);
          notify(`${rec.label} (#${nextNumberTag} · ${fm.name})`);
        }
      }
      setFreehandDraft(null);
      return;
    }
    if (draftSeg) {
      if (Math.hypot(draftSeg.x2 - draftSeg.x1, draftSeg.y2 - draftSeg.y1) >= 4) {
        pushCadSnapshot(undefined, [...customSegments, draftSeg]);
        setSelectedSegId(draftSeg.id);
        notify(`납선 추가됨 (${measureSegmentLengthMm(draftSeg)}mm)`);
      }
      setDraftSeg(null);
    }
    cadDragRef.current = null;
  };

  // =====================================================================
  // 에디토리얼 프로 UI 토큰 (박스박스한 중첩 테두리 완전 제거 · 얇은 헤어라인 계층!)
  // =====================================================================
  const ui = {
    bg: isDark ? 'bg-[#0F1213] text-[#F1F5F4]' : 'bg-[#F5F4F0] text-[#1C2120]',
    panel: isDark ? 'bg-[#161A1B]' : 'bg-[#FFFFFF]',
    subtle: isDark ? 'bg-white/[0.04]' : 'bg-[#F7F6F3]',
    border: isDark ? 'border-white/[0.08]' : 'border-[#E7E4DD]',
    muted: isDark ? 'text-[#8E9B97]' : 'text-[#6C7572]',
    btn: isDark ? 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#E6EEEC]' : 'bg-white hover:bg-[#F3F2EE] border-[#E2DFD7] text-[#1C2120]',
    btnActive: 'bg-[#0F766E] text-white border-[#0F766E]',
    input: isDark ? 'bg-[#101415] border-white/[0.12] text-white' : 'bg-[#FAF9F6] border-[#DDD9D0] text-[#1C2120]'
  };

  const segPill = (active) =>
    `h-[26px] px-2.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
      active
        ? isDark ? 'bg-[#0F766E] text-white' : 'bg-white text-[#0F766E] shadow-sm'
        : `${ui.muted} hover:text-current`
    }`;

  const headerContent = (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2.5 w-full">
      <div className="flex items-center justify-between gap-1.5 flex-nowrap min-w-0">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <span className="text-[11px] font-mono font-black tracking-widest text-[#0F766E] dark:text-[#5EEAD4] uppercase shrink-0">
            GLASS PRO
          </span>
          <input
            type="text"
            value={doc.name}
            onChange={(e) => setDoc((p) => ({ ...p, name: e.target.value }))}
            className={`h-7 px-2 rounded-md border text-[12px] font-bold outline-none w-28 sm:w-48 min-w-0 ${ui.input}`}
          />
          <button
            type="button"
            onClick={() => setBlankModalOpen(true)}
            className="h-7 px-2 rounded-md bg-[#0F766E] hover:bg-[#0D655E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> 새 백지
          </button>
        </div>

        <div className="flex sm:hidden items-center gap-1 flex-nowrap shrink-0">
          <button
            type="button"
            onClick={() => setLightOn((v) => !v)}
            className={`h-7 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${lightOn ? 'bg-amber-400 text-slate-950 border-amber-400' : ui.btn}`}
          >
            {lightOn ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />} {lightOn ? '점등' : '자연광'}
          </button>
          <button type="button" onClick={handleExportAcrylicOrderSvg} className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
            <FileCode2 className="w-3.5 h-3.5" /> 아크릴SVG
          </button>
        </div>
      </div>

      <div className={`flex items-center p-0.5 rounded-lg overflow-x-auto no-sb ${isDark ? 'bg-white/[0.06]' : 'bg-[#ECEAE4]'}`}>
        {[
          { id: 'cad', label: '2D 백지·CAD' },
          { id: '3d', label: '3D 실물' },
          { id: 'diy_kit', label: 'DIY키트 A4' },
          { id: 'promo', label: '실사·홍보물' },
          { id: 'net_3d', label: `전개도(${panelCount})` },
          { id: 'film_kit', label: `시트지(${filmGroups.length})` }
        ].map((vm) => (
          <button key={vm.id} type="button" onClick={() => setViewMode(vm.id)} className={segPill(viewMode === vm.id)}>
            {vm.label}
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1.5 flex-nowrap shrink-0">
        <button
          type="button"
          onClick={() => setLightOn((v) => !v)}
          className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${lightOn ? 'bg-amber-400 text-slate-950 border-amber-400' : ui.btn}`}
        >
          {lightOn ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />} {lightOn ? '점등' : '자연광'}
        </button>
        <button type="button" onClick={handleDownloadDiyKitPng} className={`h-7 px-2.5 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
          <Download className="w-3.5 h-3.5" /> 키트 A4
        </button>
      </div>
    </div>
  );

  // 빈 아크릴 판 규격 선택 + 빠른 유리 도형 스탬프 스트립 (디폴트 컨셉 그림 0%)
  const subBarContent = (
    <div className={`px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.panel}`}>
      <div className="flex items-center gap-1 shrink-0">
        <select
          value={PAPER_SIZE_PRESETS.find((ps) => ps.w === doc.baseW && ps.h === doc.baseH)?.id || 'custom'}
          onChange={(e) => {
            const ps = PAPER_SIZE_PRESETS.find((x) => x.id === e.target.value);
            if (!ps) return;
            setDoc((prev) => ({
              ...prev,
              baseW: ps.w,
              baseH: ps.h,
              plateBoundaryD: buildPlateBoundaryPath(prev.plateShape || 'blank', ps.w, ps.h),
              hole: prev.plateShape && prev.plateShape !== 'blank' && prev.lifestyleId === 'flat_suncatcher'
                ? getSafePunchHolePos(prev.plateShape, ps.w, ps.h, 11)
                : null
            }));
            notify(`용지 규격 → ${ps.label} (${ps.w}×${ps.h}mm)`);
          }}
          className={`h-[26px] px-2 rounded-md border text-[10.5px] font-mono font-bold outline-none shrink-0 cursor-pointer ${ui.input}`}
        >
          {PAPER_SIZE_PRESETS.map((ps) => <option key={ps.id} value={ps.id}>{ps.label} ({ps.w}×{ps.h})</option>)}
          <option value="custom">사용자 ({doc.baseW}×{doc.baseH})</option>
        </select>
        <span className={`text-[10px] font-mono font-bold mx-1 shrink-0 ${ui.muted}`}>틀</span>
        {BLANK_PLATE_PRESETS.map((pr) => {
          const active = activePlatePresetId === pr.id;
          return (
            <button
              key={pr.id}
              type="button"
              onClick={() => handleSelectBlankPlate(pr.id)}
              className={`h-[26px] px-2.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0F766E] text-white'
                  : isDark ? 'text-[#A0ADA9] hover:bg-white/[0.06]' : 'text-[#545E5B] hover:bg-[#EFECE6]'
              }`}
            >
              {pr.label}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-black/10 dark:border-white/10">
        <span className={`text-[10px] font-bold mr-0.5 shrink-0 ${ui.muted}`}>유리 도형</span>
        {[{ k: 'circle', l: '원' }, { k: 'rect', l: '사각' }, { k: 'diamond', l: '마름모' }, { k: 'heart', l: '하트' }, { k: 'star', l: '별' }, { k: 'leaf', l: '잎' }].map((st) => (
          <button key={st.k} type="button" onClick={() => handleAddGlassStamp(st.k, st.l)} className={`h-[24px] px-2 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${ui.btn}`}>
            + {st.l}
          </button>
        ))}
      </div>
    </div>
  );

  // =====================================================================
  // 좌측 플랫 에디토리얼 인스펙터 (중첩 카드 박스 제거 · 헤어라인 섹션 분할)
  // =====================================================================
  const leftPanel = (
    <>
      <div className={`shrink-0 px-3 py-2 border-b ${ui.border}`}>
        <div className={`grid grid-cols-3 p-0.5 rounded-lg ${isDark ? 'bg-white/[0.06]' : 'bg-[#EFECE6]'}`}>
          {[
            { id: 'films', label: `시트지(${allFilms.length})` },
            { id: 'leads', label: '납선·부자재' },
            { id: 'class', label: '출강·발주' }
          ].map((tb) => (
            <button key={tb.id} type="button" onClick={() => setLeftTab(tb.id)} className={segPill(leftTab === tb.id)}>
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-sb text-[11.5px] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
        {leftTab === 'films' && (
          <>
            {/* 현재 선택 대상 + 내 시트지 업로드 */}
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${ui.muted}`}>
                  {selectedShapeId
                    ? `선택 도형 #${selectedCustomShape?.numberTag || ''}`
                    : selectedCell
                    ? `셀 #${selectedCell.order} · ${selectedCell.name}`
                    : '활성 브러시 시트지'}
                </span>
                <button type="button" onClick={() => filmFileRef.current?.click()} className="text-[10.5px] font-bold text-[#0F766E] dark:text-[#5EEAD4] inline-flex items-center gap-1 cursor-pointer hover:underline">
                  <ImagePlus className="w-3 h-3" /> 내 시트지
                </button>
              </div>
              {newFilmPhoto && (
                <div className={`p-2 rounded-lg space-y-2 ${ui.subtle}`}>
                  <div className="flex items-center gap-2">
                    <img src={newFilmPhoto} alt="시트지" className="w-9 h-9 rounded-md object-cover shrink-0" />
                    <input type="text" value={newFilmName} onChange={(e) => setNewFilmName(e.target.value)} placeholder="시트지 이름" className={`flex-1 h-7 px-2 rounded-md border text-[11px] outline-none ${ui.input}`} />
                  </div>
                  <div className="flex items-center justify-between gap-1.5">
                    <select value={newFilmType} onChange={(e) => setNewFilmType(e.target.value)} className={`flex-1 h-7 px-1.5 rounded-md border text-[10.5px] ${ui.input}`}>
                      {GLASS_FILM_TYPES.map((ft) => <option key={ft.id} value={ft.id}>{ft.name}</option>)}
                    </select>
                    <button type="button" onClick={handleSaveCustomFilm} className={`h-7 px-3 rounded-md text-[10.5px] font-bold cursor-pointer ${ui.btnActive}`}>저장</button>
                  </div>
                </div>
              )}
            </div>

            {/* 시트지 컬러 스와치 리스트 (깔끔한 플랫 로우) */}
            <div className="p-3 space-y-1">
              {allFilms.map((fm) => {
                const isCur = activeFilmId === fm.id || selectedCell?.filmId === fm.id || selectedCustomShape?.filmId === fm.id;
                const ftMeta = GLASS_FILM_TYPES.find((t) => t.id === fm.type);
                return (
                  <button
                    key={fm.id}
                    type="button"
                    onClick={() => handleSelectFilm(fm.id)}
                    className={`w-full px-2 py-1.5 rounded-lg flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      isCur
                        ? isDark ? 'bg-[#0F766E]/25 text-white' : 'bg-[#E6F4F1] text-[#0F766E]'
                        : isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-[#F5F4F0]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-md shrink-0 border border-black/10"
                      style={fm.textureUrl ? { backgroundImage: `url(${fm.textureUrl})`, backgroundSize: 'cover' } : { backgroundColor: fm.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11.5px] font-bold truncate">{fm.name}</div>
                      <div className={`text-[9.5px] font-mono truncate ${ui.muted}`}>{fm.code} · {ftMeta?.name?.split(' ')[0]}</div>
                    </div>
                    {isCur && <span className="w-1.5 h-1.5 rounded-full bg-[#0F766E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {leftTab === 'leads' && (
          <>
            <div className="p-3.5 space-y-2.5">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>RegaLead 납선 8색</span>
              <div className="grid grid-cols-2 gap-1.5">
                {GLASS_LEADLINE_COLORS.map((lc) => (
                  <button
                    key={lc.id}
                    type="button"
                    onClick={() => handleApplyLeadColorAll(lc.id)}
                    className={`px-2 py-1.5 rounded-lg flex items-center gap-2 text-left cursor-pointer transition-colors ${
                      (selectedLead?.colorId || doc.defaultLeadColor) === lc.id
                        ? isDark ? 'bg-[#0F766E]/25 text-white' : 'bg-[#E6F4F1] text-[#0F766E]'
                        : isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-[#F5F4F0]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border border-black/20 shrink-0" style={{ background: `linear-gradient(135deg,${lc.hi},${lc.hex},${lc.lo})` }} />
                    <span className="text-[10.5px] font-bold truncate">{lc.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 space-y-2">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>납선 굵기 (mm)</span>
              <div className="grid grid-cols-5 gap-1">
                {GLASS_LEADLINE_SPECS.map((sp) => (
                  <button
                    key={sp.mm}
                    type="button"
                    onClick={() => handleApplyLeadWidthAll(sp.mm)}
                    className={`h-[30px] rounded-md border font-mono text-[10.5px] font-bold cursor-pointer ${(doc.defaultLeadMm || 3) === sp.mm ? ui.btnActive : ui.btn}`}
                  >
                    {sp.mm}
                  </button>
                ))}
              </div>
            </div>

            {doc.lifestyleId === 'store_sign' && (
              <div className="p-3.5 space-y-2">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>안내판 문구</span>
                <input type="text" value={signText} onChange={(e) => setSignText(e.target.value)} className={`w-full h-8 px-2.5 rounded-md border text-[12px] font-extrabold outline-none ${ui.input}`} />
                <input type="text" value={signSubText} onChange={(e) => setSignSubText(e.target.value)} className={`w-full h-[30px] px-2.5 rounded-md border text-[11px] outline-none ${ui.input}`} />
              </div>
            )}

            {doc.lifestyleId === 'lamp_shade' && (
              <div className="p-3.5 space-y-2">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>등갓 각수</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[4, 6, 8].map((n) => (
                    <button key={n} type="button" onClick={() => setLampFaces(n)} className={`h-[30px] rounded-md border font-mono text-[11px] font-bold cursor-pointer ${lampFaces === n ? ui.btnActive : ui.btn}`}>{n}각</button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {leftTab === 'class' && (
          <>
            <div className="p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-[#0F766E]" /> 출강 수강 인원</span>
                <b className="font-mono text-[#0F766E] dark:text-[#5EEAD4]">{classStudentCount}명</b>
              </div>
              <input type="range" min={1} max={50} value={classStudentCount} onChange={(e) => setClassStudentCount(Number(e.target.value))} className="w-full" />
              <div className="space-y-1.5 text-[11px] pt-1">
                <div className="flex justify-between"><span className={ui.muted}>아크릴 패널 ({realW}×{realH})</span><b className="font-mono">{classStudentCount * panelCount}장</b></div>
                <div className="flex justify-between"><span className={ui.muted}>납선 총 발주 (+15%)</span><b className="font-mono">{(leadAnalytics.totalMeters * classStudentCount).toFixed(1)} m</b></div>
                <div className="flex justify-between"><span className={ui.muted}>1인 재료 원가</span><b className="font-mono">{leadAnalytics.unitCost.toLocaleString()}원</b></div>
                <div className="flex justify-between"><span className={ui.muted}>총 재료 예산</span><b className="font-mono text-[#0F766E] dark:text-[#5EEAD4]">{(leadAnalytics.unitCost * classStudentCount).toLocaleString()}원</b></div>
                <div className="flex justify-between"><span className={ui.muted}>권장 수강료 (1인)</span><b className="font-mono">{leadAnalytics.recClassPrice.toLocaleString()}원</b></div>
              </div>
            </div>
            <div className="p-3.5 space-y-2">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>DIY 키트 포함 시트지 ({filmGroups.length}색)</span>
              {filmGroups.map((fg) => (
                <div key={fg.film.id} className="flex items-center justify-between text-[11px] py-0.5">
                  <div className="flex items-center gap-2 flex-nowrap shrink-0">
                    <span className="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15" style={{ backgroundColor: fg.film.color }} />
                    <span className="truncate font-semibold">{fg.film.name}</span>
                  </div>
                  <span className={`font-mono text-[10px] ${ui.muted}`}>{fg.cells.length}조각</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );

  // =====================================================================
  // 우측 플랫 에디토리얼 인스펙터 (조명각도 · 규격 · 키트/홍보물 출력)
  // =====================================================================
  const rightPanel = (
    <>
      <div className={`shrink-0 px-3 py-2 border-b ${ui.border}`}>
        <div className={`grid grid-cols-3 p-0.5 rounded-lg ${isDark ? 'bg-white/[0.06]' : 'bg-[#EFECE6]'}`}>
          {[
            { id: 'light', label: '조명·각도' },
            { id: 'specs', label: '구조·규격' },
            { id: 'print', label: '키트·출력' }
          ].map((tb) => (
            <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={segPill(rightTab === tb.id)}>
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-sb text-[11.5px] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
        {rightTab === 'light' && (
          <>
            <div className="p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5"><Lamp className="w-3.5 h-3.5 text-amber-500" /> 광원 및 Caustics</span>
                <button type="button" onClick={() => setLightOn((v) => !v)} className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${lightOn ? 'bg-amber-400 text-slate-950' : ui.btn}`}>
                  {lightOn ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="space-y-1">
                {GLASS_LIGHT_SOURCES.map((ls) => (
                  <button
                    key={ls.id}
                    type="button"
                    onClick={() => { setLightSourceId(ls.id); setLightOn(true); }}
                    className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-semibold cursor-pointer transition-colors ${
                      lightSourceId === ls.id
                        ? isDark ? 'bg-[#0F766E]/25 text-white' : 'bg-[#E6F4F1] text-[#0F766E]'
                        : isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-[#F5F4F0]'
                    }`}
                  >
                    <span className="truncate">{ls.name}</span>
                    <span className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: ls.glow }} />
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 space-y-3">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>3D &amp; 룩북 실시간 빛 각도</span>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]"><span>광원 밝기</span><b className="font-mono">{dimmerPct}%</b></div>
                <input type="range" min={20} max={100} value={dimmerPct} onChange={(e) => setDimmerPct(Number(e.target.value))} className="w-full" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]"><span>빛 방위각 (좌↔우 투사)</span><b className="font-mono text-[#0F766E] dark:text-[#5EEAD4]">{lightAngleDeg}°</b></div>
                <input type="range" min={0} max={360} value={lightAngleDeg} onChange={(e) => setLightAngleDeg(Number(e.target.value))} className="w-full" />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]"><span>태양/조명 고도 (길이)</span><b className="font-mono text-[#0F766E] dark:text-[#5EEAD4]">{lightElevDeg}°</b></div>
                <input type="range" min={15} max={85} value={lightElevDeg} onChange={(e) => setLightElevDeg(Number(e.target.value))} className="w-full" />
              </label>
            </div>

            <div className="p-3.5 space-y-2">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>사진 → 스테인드글라스 변환</span>
              <button type="button" onClick={() => photoTo3DRef.current?.click()} className={`w-full h-8 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <ImagePlus className="w-3.5 h-3.5 text-[#0F766E]" /> 사진으로 자동 3D/도안 생성
              </button>
              {photoOverlay && (
                <button type="button" onClick={() => setPhotoOverlay(null)} className="text-[10.5px] text-rose-500 font-bold underline cursor-pointer">
                  사진 오버레이 해제 ({photoOverlay.name})
                </button>
              )}
            </div>
          </>
        )}

        {rightTab === 'specs' && (
          <>
            <div className="p-3.5 space-y-3">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>실측 크기 &amp; 구조</span>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]"><span>도안 스케일</span><b className="font-mono">{scalePct}% ({realW}×{realH}mm)</b></div>
                <input type="range" min={60} max={180} step={5} value={scalePct} onChange={(e) => setScalePct(Number(e.target.value))} className="w-full" />
              </label>
              <div className="space-y-1.5 text-[11px] pt-1">
                <div className="flex justify-between"><span className={ui.muted}>라이프스타일 구조</span><b className="font-bold">{lifestyleMeta.short} ({panelCount}면)</b></div>
                <div className="flex justify-between"><span className={ui.muted}>총 납선 (+15% 여유)</span><b className="font-mono text-[#0F766E] dark:text-[#5EEAD4]">{leadAnalytics.totalWithMarginCm} cm</b></div>
                <div className="flex justify-between"><span className={ui.muted}>사용 시트지 종류</span><b className="font-mono">{filmGroups.length}색</b></div>
                <div className="flex justify-between"><span className={ui.muted}>필수 부자재</span><b className="text-right text-[10.5px] max-w-[140px] truncate">{doc.hardware}</b></div>
              </div>
            </div>

            {selectedCustomShape && (
              <div className="p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F766E] dark:text-[#5EEAD4]">선택 유리 셀 #{selectedCustomShape.numberTag}</span>
                  <button
                    type="button"
                    onClick={() => {
                      pushCadSnapshot(customShapes.filter((x) => x.id !== selectedCustomShape.id), undefined);
                      setSelectedShapeId(null);
                    }}
                    className="text-rose-500 text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> 삭제
                  </button>
                </div>
                {selectedCustomShape.shapeType && selectedCustomShape.r && (
                  <label className="block space-y-1 text-[10.5px]">
                    <div className="flex justify-between"><span>도형 크기</span><b className="font-mono">{selectedCustomShape.r * 2} mm</b></div>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      value={selectedCustomShape.r}
                      onChange={(e) => {
                        const nr = Number(e.target.value);
                        setCustomShapes((prev) => prev.map((sh) => (sh.id === selectedCustomShape.id ? { ...sh, r: nr, svgD: buildGlassStampD(sh.shapeType, sh.cx, sh.cy, nr) } : sh)));
                      }}
                      className="w-full"
                    />
                  </label>
                )}
                <p className={`text-[10.5px] ${ui.muted}`}>좌측 시트지 탭에서 원하는 유리 필름을 클릭하면 이 도형 색상이 즉시 바뀝니다.</p>
              </div>
            )}

            <div className="p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${ui.muted}`}>파츠 색상·번호 관리 ({customShapes.length})</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={handleRenumberAllShapes} className={`h-6 px-2 rounded border text-[9.5px] font-bold cursor-pointer ${ui.btn}`}>번호 재정렬</button>
                  <button type="button" onClick={() => handleAddGlassStamp('circle', '새 파츠')} className={`h-6 px-2 rounded text-[9.5px] font-bold cursor-pointer ${ui.btnActive}`}>+ 파츠</button>
                </div>
              </div>
              {customShapes.length === 0 ? (
                <p className={`text-[10.5px] ${ui.muted}`}>2단계 [라인따기(누끼)] 또는 상단 유리 도형으로 파츠를 추가하면 번호와 색상을 편집할 수 있습니다.</p>
              ) : (
                <div className="space-y-1 max-h-[180px] overflow-y-auto pr-0.5">
                  {customShapes.map((sh) => {
                    const col = (sh.filmId && filmsMap[sh.filmId]?.color) || sh.fillHex || '#7DD3FC';
                    return (
                      <div key={sh.id} onClick={() => setSelectedShapeId(sh.id)} className={`px-2 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer ${selectedShapeId === sh.id ? 'border-[#0F766E] bg-[#0F766E]/10' : ui.border}`}>
                        <input
                          type="text"
                          value={sh.hideNumber ? '' : String(sh.numberTag ?? '')}
                          placeholder="-"
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleUpdateCustomShapeNumber(sh.id, e.target.value)}
                          title="번호 직접 수정 (비우면 번호 삭제)"
                          className={`w-8 h-6 rounded border text-center font-mono text-[10px] font-bold ${ui.input}`}
                        />
                        <input
                          type="color"
                          value={col.startsWith('#') ? col : '#7DD3FC'}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => pushCadSnapshot(customShapes.map((x) => (x.id === sh.id ? { ...x, filmId: '', fillHex: e.target.value } : x)), undefined)}
                          className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                        />
                        <span className="text-[10.5px] font-bold truncate flex-1">{sh.label || '유리 파츠'}</span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteCustomShape(sh.id); }} className="p-0.5 text-rose-500 cursor-pointer" title="파츠 삭제">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className={`pt-2 border-t text-[10.5px] font-mono space-y-0.5 ${ui.border}`}>
                <div className="flex justify-between"><span className={ui.muted}>총 납선 길이 (+15%)</span><b className="text-[#0F766E] dark:text-[#5EEAD4]">{leadAnalytics.totalWithMarginCm} cm ({leadAnalytics.totalMeters}m)</b></div>
                <div className="flex justify-between"><span className={ui.muted}>10m 롤 환산</span><b>{Math.max(1, Math.ceil(leadAnalytics.totalMeters / 10))}롤 ({doc.defaultLeadMm || 3}mm)</b></div>
              </div>
            </div>

            <div className="p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${ui.muted}`}>작업 순서도 (워크시트 자동 반영)</span>
                <button type="button" onClick={() => setFlowchartSteps((prev) => [...prev, `${prev.length + 1}. 새 작업 단계를 입력하세요.`])} className={`h-5 px-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${ui.btn}`}>+ 단계</button>
              </div>
              {flowchartSteps.map((stepTxt, i) => (
                <div key={i} className="flex items-start gap-1">
                  <textarea
                    rows={2}
                    value={stepTxt}
                    onChange={(e) => setFlowchartSteps((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))}
                    className={`flex-1 p-1.5 rounded-md border text-[10px] leading-snug resize-none ${ui.input}`}
                  />
                  {flowchartSteps.length > 1 && (
                    <button type="button" onClick={() => setFlowchartSteps((prev) => prev.filter((_, idx) => idx !== i))} className="p-1 text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {rightTab === 'print' && (
          <>
            <div className="p-3.5 space-y-2">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>DIY 키트 · 홍보물 고화질 저장</span>
              <button type="button" onClick={handleDownloadDiyKitPng} className={`w-full h-[34px] rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <BookOpen className="w-3.5 h-3.5" /> A4 DIY 키트 도안지 PNG (300DPI)
              </button>
              <button type="button" onClick={handleDownloadPromoPng} className={`w-full h-8 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Camera className="w-3.5 h-3.5 text-[#0F766E]" /> 실사 룩북 · 홍보물 PNG 저장
              </button>
            </div>

            <div className="p-3.5 space-y-2.5">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>A4 1:1 실측 출강 PDF</span>
              <div className="grid grid-cols-4 gap-1">
                {[{ id: '1up', l: '1-up' }, { id: '2up', l: '2-up' }, { id: '4up', l: '4-up' }, { id: 'tile_2x2', l: '2×2분할' }].map((ly) => (
                  <button key={ly.id} type="button" onClick={() => setPrintLayout(ly.id)} className={`h-7 rounded-md border font-mono text-[10.5px] font-bold cursor-pointer ${printLayout === ly.id ? ui.btnActive : ui.btn}`}>{ly.l}</button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                <input type="checkbox" checked={printMirror} onChange={(e) => setPrintMirror(e.target.checked)} />
                <span>뒷면 시트지용 좌우 반전</span>
              </label>
              <button type="button" onClick={handlePrintClassWorksheet} className={`w-full h-8 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Printer className="w-3.5 h-3.5" /> A4 실측 도안 인쇄 / PDF
              </button>
            </div>

            {/* 아크릴 레이저 발주 · 타공 CAD & 실측 사이즈 매트릭스 */}
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${ui.muted}`}>아크릴 커팅 · 타공 도면화</span>
                <span className="font-mono text-[9.5px] text-[#0F766E] dark:text-[#5EEAD4]">Kerf {acrylicThickMeta.kerfMm}mm</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {ACRYLIC_THICKNESS_SPECS.map((ts) => (
                  <button key={ts.id} type="button" onClick={() => setAcrylicThickId(ts.id)} className={`h-7 rounded-md border font-mono text-[10.5px] font-bold cursor-pointer ${acrylicThickId === ts.id ? ui.btnActive : ui.btn}`}>{ts.id}</button>
                ))}
              </div>
              <label className="block space-y-0.5 text-[10px]">
                <div className="flex justify-between"><span>누끼 외곽 아크릴 여백</span><b className="font-mono">+{acrylicOffsetMm}mm</b></div>
                <input type="range" min={1.5} max={8.0} step={0.5} value={acrylicOffsetMm} onChange={(e) => setAcrylicOffsetMm(Number(e.target.value))} className="w-full" />
              </label>
              <button type="button" onClick={() => acrylicNukkiFileRef.current?.click()} className={`w-full h-8 rounded-lg border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <Scissors className="w-3.5 h-3.5 text-[#0F766E]" /> 사진 누끼 → 아크릴 커팅선 추출
              </button>
              <div className="space-y-1">
                <span className={`text-[10px] font-bold block ${ui.muted}`}>타공 프리셋 · 캔버스 [타공찍기]로 자유 추가</span>
                <select
                  onChange={(e) => {
                    const pr = ACRYLIC_HOLE_PRESETS.find((x) => x.id === e.target.value);
                    if (pr) setAcrylicHoles(pr.holes(realW, realH));
                  }}
                  className={`w-full h-7 px-2 rounded-md border text-[10.5px] font-semibold ${ui.input}`}
                >
                  {ACRYLIC_HOLE_PRESETS.map((pr) => <option key={pr.id} value={pr.id}>{pr.label}</option>)}
                </select>
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className={ui.muted}>새 타공 Ø</span>
                  {[3.0, 3.5, 4.0, 8.5].map((d) => (
                    <button key={d} type="button" onClick={() => { setNewHoleDiaMm(d); setCadTool('add_hole'); setViewMode('cad'); }} className={`h-6 px-1.5 rounded border font-mono font-bold cursor-pointer ${newHoleDiaMm === d ? ui.btnActive : ui.btn}`}>Ø{d}</button>
                  ))}
                </div>
                {acrylicHoles.map((hl) => (
                  <div key={hl.id} className={`px-2 py-1 rounded-md border flex items-center justify-between gap-1 text-[10px] font-mono ${ui.border}`}>
                    <span className="truncate">{hl.label} ({hl.cx},{hl.cy})</span>
                    <input type="number" step={0.5} min={2} max={20} value={hl.diaMm} onChange={(e) => setAcrylicHoles((prev) => prev.map((x) => (x.id === hl.id ? { ...x, diaMm: Number(e.target.value) } : x)))} className={`w-11 h-5 px-1 rounded border text-center ${ui.input}`} />
                    <button type="button" onClick={() => setAcrylicHoles((prev) => prev.filter((x) => x.id !== hl.id))} className="text-rose-500 cursor-pointer"><X className="w-3 h-3" /></button>
                  </div>
                ))}
                {holeWarnings.map((hw, i) => (
                  <div key={i} className="p-1.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[10px] font-bold leading-snug">{hw.text}</div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={handleExportAcrylicOrderSvg} className={`h-8 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${ui.btnActive}`}>아크릴 발주 SVG</button>
                <button type="button" onClick={handleExportAcrylicOrderDxf} className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>레이저 CAD DXF</button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => handlePrintBlossomWorksheet(2)} className={`h-8 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${ui.btn}`}>블라썸 워크시트 2up</button>
                <button type="button" onClick={handleDownloadFilmColorChartPng} className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>필름 컬러차트 PNG</button>
              </div>
            </div>

            {/* 10단계: 실측 사이즈별(S/M/L/XL) 필요 납선 길이 자동 산정표 */}
            <div className="p-3.5 space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>실측 사이즈별 납선·원가 산정 ({classStudentCount}명)</span>
              <div className="space-y-1 text-[10px] font-mono">
                {multiSizeMatrix.map((row) => (
                  <div key={row.id} onClick={() => setScalePct(row.pct)} className={`px-2 py-1 rounded-md border flex items-center justify-between cursor-pointer ${scalePct === row.pct ? 'border-[#0F766E] bg-[#0F766E]/10 font-extrabold' : ui.border}`}>
                    <span>{row.id} {row.wMm}×{row.hMm}</span>
                    <span className="text-[#0F766E] dark:text-[#5EEAD4]">{row.leadCm}cm ({row.rolls10m}롤)</span>
                    <span>{row.unitCost.toLocaleString()}원</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${ui.muted}`}>아크릴 커팅 · 일러스트레이터 1:1 호환</span>
              <button
                type="button"
                onClick={() => {
                  const xml = buildIllustratorAcrylicExportSvg(doc, filmsMap, leadColorMap, scalePct, { customSegments, customShapes, commercialState: commercial });
                  triggerFileDownload(xml, `${doc.name}_아크릴커팅_일러스트1to1.svg`, 'image/svg+xml');
                  notify('아크릴 레이저 커팅용 일러스트 호환 SVG(CUT_OUTLINE #FF0000 0.025mm + 파츠/납선/번호 분리) 저장 완료!');
                }}
                className={`w-full h-[34px] rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnActive}`}
              >
                <FileCode2 className="w-3.5 h-3.5" /> 아크릴 커팅용 일러스트 SVG (1:1 mm)
              </button>
              <button type="button" onClick={() => triggerFileDownload(buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, { cutOnly: true, mirror: true, customSegments, customShapes, commercialState: commercial }), `${doc.name}_시트지컷_반전.svg`, 'image/svg+xml')} className={`w-full h-8 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <FileCode2 className="w-3.5 h-3.5" /> 시트지 재단 SVG (좌우반전)
              </button>
              <button type="button" onClick={() => triggerFileDownload(buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, { cutOnly: false, mirror: false, showNumbers: true, customSegments, customShapes, commercialState: commercial }), `${doc.name}_완성벡터.svg`, 'image/svg+xml')} className={`w-full h-8 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <FileCode2 className="w-3.5 h-3.5" /> 완성 벡터 도안 SVG
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );

  return (
    <>
      <input ref={filmFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadFilmPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={photoTo3DRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handlePhotoTo3DConvert(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={underlayFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadUnderlay(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={autoTraceFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleAutoNukkiLineTrace(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={acrylicNukkiFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleExtractAcrylicNukki(e.target.files?.[0]); e.target.value = ''; }} />

      <AdaptiveStudioFrame
        containerRef={containerRef}
        mode={mode}
        isDark={isDark}
        accentColor="#0F766E"
        bgClass={ui.bg}
        panelClass={ui.panel}
        borderClass={ui.border}
        btnClass={ui.btn}
        btnActiveClass={ui.btnActive}
        headerContent={headerContent}
        subBarContent={subBarContent}
        leftTitle="시트지 · 납선"
        rightTitle="조명 · 키트 · 출력"
        leftPanel={leftPanel}
        rightPanel={rightPanel}
        mobileSheetActions={[
          { id: 'acrylic', label: '아크릴컷', icon: Scissors, onClick: handleExportAcrylicOrderSvg },
          { id: 'blank', label: '새백지', icon: FilePlus2, onClick: () => setBlankModalOpen(true) },
          { id: 'kit', label: '키트A4', icon: BookOpen, active: viewMode === 'diy_kit', onClick: () => setViewMode('diy_kit') }
        ]}
      >
        {/* 중앙 메인 캔버스 뷰포트 (풀블리드 · 플로팅 프로 툴바) */}
        <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex items-center justify-center relative">
          {/* [VIEW 1] 2D 백지 제작 & 정밀 CAD (플로팅 Procreate/Figma 스타일 툴 독!) */}
          {viewMode === 'cad' && (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2.5 relative">
              {/* 10단계 글라스아트 실전 신규 도안 마스터 파이프라인 바 (전 단계 실동작!) */}
              <div className={`w-full max-w-[780px] px-2 py-1.5 rounded-xl border flex items-center justify-between gap-1 overflow-x-auto no-sb text-[10px] ${isDark ? 'bg-[#14191A] border-white/10' : 'bg-[#F8FAF9] border-[#DDE6E3]'}`}>
                <div className="flex items-center gap-1 shrink-0">
                  {GLASS_10_STEPS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      title={st.desc}
                      onClick={() => {
                        setGlassStep(st.id);
                        if (st.id === 'sketch') { setViewMode('cad'); setCadTool('smart_pen'); }
                        else if (st.id === 'refine') { autoTraceFileRef.current?.click(); }
                        else if (st.id === 'structure') { setViewMode('cad'); setRightTab('specs'); }
                        else if (st.id === 'flowchart') { setViewMode('cad'); setRightTab('specs'); }
                        else if (st.id === 'solid3d') { setViewMode('net_3d'); }
                        else if (st.id === 'film') { setViewMode('promo'); setLeftTab('films'); }
                        else if (st.id === 'number') { setViewMode('cad'); setCadTool('number'); setShowNumbersOnCad(true); setRightTab('specs'); }
                        else if (st.id === 'layers') { setViewMode('cad'); setRightTab('specs'); }
                        else if (st.id === 'leadline') { setViewMode('cad'); setLeftTab('leads'); setCadTool('draw_line'); }
                        else if (st.id === 'sizing') { setRightTab('print'); setLeftTab('class'); }
                      }}
                      className={`h-[24px] px-2 rounded-md font-extrabold whitespace-nowrap cursor-pointer transition-colors ${glassStep === st.id ? 'bg-[#0F766E] text-white' : `${ui.muted} hover:bg-black/5 dark:hover:bg-white/10`}`}
                    >
                      {st.num}.{st.short}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[10px] font-bold text-[#0F766E] dark:text-[#5EEAD4] shrink-0 px-1">
                  {realW}×{realH}mm · {leadAnalytics.totalMeters}m
                </span>
              </div>

              {/* 상단 슬림 플로팅 툴바 */}
              <div className={`w-full max-w-[740px] px-2.5 py-1.5 rounded-xl border backdrop-blur-md flex flex-wrap items-center justify-between gap-1.5 shadow-sm ${isDark ? 'bg-[#181D1E]/90 border-white/10' : 'bg-white/92 border-[#E2DFD7]'}`}>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { id: 'smart_pen', label: '스마트펜', icon: Wand2 },
                    { id: 'draw_line', label: '직선', icon: PenTool },
                    { id: 'draw_curve', label: '곡선', icon: Spline },
                    { id: 'paint_fill', label: '채우기', icon: PaintBucket },
                    { id: 'select', label: '선택', icon: MousePointer2 },
                    { id: 'number', label: '번호', icon: Hash },
                    { id: 'add_hole', label: '타공찍기', icon: CheckCircle2 }
                  ].map((tl) => {
                    const IC = tl.icon;
                    return (
                      <button
                        key={tl.id}
                        type="button"
                        onClick={() => setCadTool(tl.id)}
                        className={`h-7 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${cadTool === tl.id ? 'bg-[#0F766E] text-white' : isDark ? 'hover:bg-white/[0.08] text-[#CBD5D2]' : 'hover:bg-[#F3F2EE] text-[#333B39]'}`}
                      >
                        <IC className="w-3.5 h-3.5" /> {tl.label}
                      </button>
                    );
                  })}
                  <span className="w-px h-4 bg-black/10 dark:bg-white/10 mx-0.5" />
                  <button type="button" disabled={!cadHistory.length} onClick={handleCadUndo} title="되돌리기" className={`w-7 h-7 rounded-md flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F2EE]'}`}><RotateCcw className="w-3.5 h-3.5" /></button>
                  <button type="button" disabled={!cadFuture.length} onClick={handleCadRedo} title="다시실행" className={`w-7 h-7 rounded-md flex items-center justify-center disabled:opacity-30 cursor-pointer ${isDark ? 'hover:bg-white/10' : 'hover:bg-[#F3F2EE]'}`}><RotateCw className="w-3.5 h-3.5" /></button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {cadTool === 'smart_pen' && (
                    <label className="inline-flex items-center gap-1 text-[10px] font-mono">
                      <span className={ui.muted}>보정</span>
                      <input type="range" min={0} max={90} value={stabilizerPct} onChange={(e) => setStabilizerPct(Number(e.target.value))} className="w-12" />
                    </label>
                  )}
                  <button type="button" onClick={() => underlayFileRef.current?.click()} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                    <ImagePlus className="w-3.5 h-3.5 text-[#0F766E]" /> 밑그림
                  </button>
                  {underlayImg && (
                    <>
                      <input type="range" min={10} max={80} value={Math.round(underlayOpacity * 100)} onChange={(e) => setUnderlayOpacity(Number(e.target.value) / 100)} className="w-14" title="밑그림 투명도" />
                      <button type="button" onClick={() => setUnderlayImg(null)} className="text-[10px] text-rose-500 font-bold cursor-pointer">제거</button>
                    </>
                  )}
                  <button type="button" onClick={() => setShowNumbersOnCad((v) => !v)} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${showNumbersOnCad ? ui.btnActive : ui.btn}`}>
                    번호
                  </button>
                  <button type="button" onClick={handleAutoGenerateLeadsFromParts} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                    납선자동
                  </button>
                  <button type="button" onClick={() => acrylicNukkiFileRef.current?.click()} className={`h-7 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                    아크릴누끼
                  </button>
                  {selectedSeg && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const [a, b] = splitQuadBezier(selectedSeg);
                          pushCadSnapshot(undefined, customSegments.flatMap((s) => (s.id === selectedSeg.id ? [{ ...a, id: uid('cseg') }, { ...b, id: uid('cseg') }] : [s])));
                          setSelectedSegId(null);
                          notify('곡선 2분할 완료');
                        }}
                        className={`h-7 px-2 rounded-md border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}
                      >
                        <Scissors className="w-3 h-3" /> 분할
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pushCadSnapshot(undefined, customSegments.filter((s) => s.id !== selectedSeg.id));
                          setSelectedSegId(null);
                        }}
                        className="h-7 px-2 rounded-md text-rose-500 hover:bg-rose-500/10 text-[10.5px] font-bold cursor-pointer"
                      >
                        삭제
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 메인 2D 정밀 CAD 캔버스 */}
              <div className="relative w-full max-w-[740px] flex-1 min-h-[340px] flex items-center justify-center">
                <canvas
                  ref={previewCanvasRef}
                  onPointerDown={handleCadPointerDown}
                  onPointerMove={handleCadPointerMove}
                  onPointerUp={handleCadPointerUp}
                  onPointerCancel={handleCadPointerUp}
                  className="w-full max-h-full aspect-[720/560] rounded-xl shadow-sm touch-none cursor-crosshair"
                />

                {selectedSeg && selectedSeg.kind === 'quad' && estimateQuadMinRadiusMm(selectedSeg) < 8 && (
                  <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold">
                    급커브 경고 R {estimateQuadMinRadiusMm(selectedSeg)}mm (2mm 납선 권장)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* [VIEW 2] WebGL 3D 실물 뷰포트 */}
          {viewMode === '3d' && (
            <div className="w-full h-full relative rounded-xl overflow-hidden shadow-sm">
              <div ref={threeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
              {threeStatus === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-white text-[12px] font-bold">
                  WebGL 3D 스테인드글라스 엔진 초기화 중...
                </div>
              )}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
                <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-[10.5px] font-semibold">
                  {lifestyleMeta.short} · {panelCount}면 · 빛각도 {lightAngleDeg}° / 고도 {lightElevDeg}°
                </span>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                <button type="button" onClick={() => setViewMode('cad')} className="h-7 px-2.5 rounded-full bg-black/55 hover:bg-black/75 text-white text-[10.5px] font-bold backdrop-blur-md cursor-pointer">
                  2D 편집
                </button>
                <button type="button" onClick={() => setAutoRotate3D((v) => !v)} className={`h-7 px-2.5 rounded-full text-[10.5px] font-bold backdrop-blur-md cursor-pointer ${autoRotate3D ? 'bg-[#0F766E] text-white' : 'bg-black/55 text-white'}`}>
                  360°
                </button>
              </div>
            </div>
          )}

          {/* [VIEW 3] 에디토리얼 DIY 키트 A4 도안지 */}
          {viewMode === 'diy_kit' && (
            <div className="w-full h-full flex flex-col items-center gap-3 overflow-y-auto py-1">
              <div className={`w-full max-w-[760px] px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${ui.panel} ${ui.border}`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className={`flex items-center p-0.5 rounded-lg ${isDark ? 'bg-white/[0.06]' : 'bg-[#EFECE6]'}`}>
                    {[
                      { id: 'linen_atelier', l: '린넨 에디토리얼' },
                      { id: 'ocean_pastel', l: '파스텔 포스터' },
                      { id: 'clean_print', l: '인쇄용 화이트' }
                    ].map((th) => (
                      <button key={th.id} type="button" onClick={() => setPosterTheme(th.id)} className={segPill(posterTheme === th.id)}>{th.l}</button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ml-1">
                    <input type="checkbox" checked={kitLineArtMode} onChange={(e) => setKitLineArtMode(e.target.checked)} />
                    <span>흑백 선화</span>
                  </label>
                  <label className="inline-flex items-center gap-1 text-[10.5px] font-mono">
                    <span className={ui.muted}>체인</span>
                    <input type="number" min={8} max={40} value={chainLengthCm} onChange={(e) => setChainLengthCm(Number(e.target.value))} className={`w-11 h-[26px] px-1 rounded border text-center ${ui.input}`} />
                    <span>cm</span>
                  </label>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={handleDownloadDiyKitPng} className={`h-7 px-3 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
                    <Download className="w-3.5 h-3.5" /> 300DPI PNG
                  </button>
                  <button type="button" onClick={handlePrintClassWorksheet} className={`h-7 px-2.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                    <Printer className="w-3.5 h-3.5" /> 1:1 인쇄
                  </button>
                </div>
              </div>
              <canvas ref={diyKitCanvasRef} className="w-full max-w-[600px] aspect-[840/1188] rounded-lg shadow-lg bg-white shrink-0" />
            </div>
          )}

          {/* [VIEW 4] 실사 확인용 · 홍보물 룩북 (조명 각도 Caustics 실시간 연동!) */}
          {viewMode === 'promo' && (
            <div className="w-full h-full flex flex-col items-center gap-3 overflow-y-auto py-1">
              <div className={`w-full max-w-[760px] px-3 py-2.5 rounded-xl border space-y-2 text-[11px] ${ui.panel} ${ui.border}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className={`flex items-center p-0.5 rounded-lg flex-wrap ${isDark ? 'bg-white/[0.06]' : 'bg-[#EFECE6]'}`}>
                    {[
                      { id: 'window_table', l: '창가 원목테이블' },
                      { id: 'acrylic_tissue', l: '아크릴 티슈케이스' },
                      { id: 'suncatcher_sunlight', l: '햇살 선캐처' },
                      { id: 'day_night_split', l: '낮↔밤 비교' },
                      { id: 'diy_kit_flatlay', l: '키트 구성표' }
                    ].map((sc) => (
                      <button key={sc.id} type="button" onClick={() => setPromoSceneId(sc.id)} className={segPill(promoSceneId === sc.id)}>{sc.l}</button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    {['1:1', '4:5', '9:16'].map((ar) => (
                      <button key={ar} type="button" onClick={() => setPromoAspect(ar)} className={`h-[26px] px-2 rounded-md border font-mono text-[10px] font-bold cursor-pointer ${promoAspect === ar ? ui.btnActive : ui.btn}`}>{ar}</button>
                    ))}
                    <button type="button" onClick={handleDownloadPromoPng} className={`h-7 px-3 rounded-md text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}>
                      <Download className="w-3.5 h-3.5" /> PNG 저장
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                  <input type="text" value={promoHeadline} onChange={(e) => setPromoHeadline(e.target.value)} placeholder={`제목 (기본: ${doc.name})`} className={`h-7 px-2 rounded-md border text-[11px] font-semibold outline-none ${ui.input}`} />
                  <input type="text" value={promoSubline} onChange={(e) => setPromoSubline(e.target.value)} placeholder="서브 문구 · 계정" className={`h-7 px-2 rounded-md border text-[11px] outline-none ${ui.input}`} />
                  <label className="flex items-center gap-1.5 text-[10.5px] font-mono">
                    <span className="shrink-0">각도 {lightAngleDeg}°</span>
                    <input type="range" min={0} max={360} value={lightAngleDeg} onChange={(e) => setLightAngleDeg(Number(e.target.value))} className="w-full" />
                  </label>
                  <label className="flex items-center gap-1.5 text-[10.5px] font-mono">
                    <span className="shrink-0">고도 {lightElevDeg}°</span>
                    <input type="range" min={15} max={85} value={lightElevDeg} onChange={(e) => setLightElevDeg(Number(e.target.value))} className="w-full" />
                  </label>
                </div>
              </div>
              <canvas
                ref={promoCanvasRef}
                className="max-w-full max-h-[640px] rounded-xl shadow-lg shrink-0"
                style={{
                  width: promoAspect === '9:16' ? '360px' : promoAspect === '1:1' ? '500px' : '460px',
                  aspectRatio: promoAspect === '1:1' ? '1 / 1' : promoAspect === '9:16' ? '720 / 1120' : '720 / 900'
                }}
              />
            </div>
          )}

          {/* [VIEW 5] 5단계 · 입체 다면 파라메트릭 도면 (3D 등각투상 투광 + 정밀 CAD 치수 + 전체 다면 전개도) */}
          {viewMode === 'net_3d' && (
            <div className={`w-full max-w-[820px] rounded-xl border p-4 space-y-4 ${ui.panel} ${ui.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div>
                  <div className="text-[14px] font-extrabold">5단계 · 입체 맞춤 파라메트릭 도면 &amp; 1:1 mm 전개도</div>
                  <div className={`text-[11px] ${ui.muted}`}>선택 구조: {solidBlueprint.meta.name} · 경사높이 {solidBlueprint.slantH}mm · 베벨 {solidBlueprint.bevelDeg}° · 총 납선 {solidBlueprint.totalLeadCm}cm</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const fullSvg = buildGlassSolidFullNetSvg(solidBlueprint);
                      const win = window.open('', '_blank', 'width=960,height=1100');
                      if (!win) return notify('팝업 차단을 해제해 주세요.');
                      win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${solidBlueprint.meta.name} 1:1 전개도</title><style>@page{size:A4;margin:8mm;}body{margin:0;font-family:Pretendard,sans-serif;text-align:center;}@media print{.no-print{display:none;}}</style></head><body><div class="no-print" style="padding:10px;background:#f5f4f0;display:flex;justify-content:space-between;align-items:center;"><span style="font-size:12px;font-weight:800;">인쇄 배율 100% (실제 크기)로 출력하세요.</span><button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 실측 인쇄 / PDF</button></div><div style="padding:6mm;">${fullSvg}</div></body></html>`);
                      win.document.close();
                    }}
                    className={`h-8 px-3 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnActive}`}
                  >
                    <Printer className="w-3.5 h-3.5" /> 전개도 A4 출력
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const svg = buildGlassSolidFullNetSvg(solidBlueprint);
                      triggerFileDownload(svg, `${solidBlueprint.meta.id}_전체입체전개도_1to1.svg`, 'image/svg+xml');
                      notify(`입체 ${solidPanelCards.length}개 패널 1:1 mm 전체 전개도 SVG 저장 완료!`);
                    }}
                    className={`h-8 px-3 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}
                  >
                    전체 전개도 SVG
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {GLASS_3D_PARAMETRIC_MODELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSolidModelId(m.id);
                      setSolidParams({ w: m.defaultW, h: m.defaultH, topW: m.defaultTopW, faces: m.faces });
                      if (m.hasClockHole) setAcrylicHoles(ACRYLIC_HOLE_PRESETS.find((x) => x.id === 'clock_center').holes(m.defaultW, m.defaultH));
                    }}
                    className={`p-2 rounded-lg border text-left cursor-pointer ${solidModelId === m.id ? ui.btnActive : ui.btn}`}
                  >
                    <div className="text-[11px] font-extrabold truncate">{m.name}</div>
                    <div className="text-[9.5px] opacity-75 truncate">{m.desc}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2 text-[10.5px] font-mono">
                <label className="space-y-0.5"><span className={ui.muted}>밑폭 W(mm)</span><input type="number" value={solidParams.w} onChange={(e) => setSolidParams((p) => ({ ...p, w: Number(e.target.value) }))} className={`w-full h-7 px-2 rounded border ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>윗폭 Top(mm)</span><input type="number" value={solidParams.topW} onChange={(e) => setSolidParams((p) => ({ ...p, topW: Number(e.target.value) }))} className={`w-full h-7 px-2 rounded border ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>높이 H(mm)</span><input type="number" value={solidParams.h} onChange={(e) => setSolidParams((p) => ({ ...p, h: Number(e.target.value) }))} className={`w-full h-7 px-2 rounded border ${ui.input}`} /></label>
                <label className="space-y-0.5"><span className={ui.muted}>다면 수(면)</span><input type="number" min={1} max={12} value={solidParams.faces} onChange={(e) => setSolidParams((p) => ({ ...p, faces: Number(e.target.value) }))} className={`w-full h-7 px-2 rounded border ${ui.input}`} /></label>
              </div>

              <div className="space-y-2.5">
                <canvas
                  ref={solidPreviewCanvasRef}
                  className="w-full aspect-[740/310] rounded-xl border shadow-sm"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2DFD7' }}
                />
                <div className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${ui.subtle}`}>
                  <div className="flex flex-wrap gap-1.5">
                    {solidBlueprint.dimCallouts.map((dc, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-[#0F766E]/15 text-[#0F766E] dark:text-[#5EEAD4] font-bold">{dc.label}</span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <span>단일 면적 <b>{solidBlueprint.singleAreaCm2}cm²</b></span>
                    <span>전체 필름 <b>{solidBlueprint.totalAreaCm2}cm²</b></span>
                    <span>총 납선(+15%) <b className="text-[#0F766E] dark:text-[#5EEAD4]">{solidBlueprint.totalLeadCm}cm ({solidBlueprint.totalLeadM}m)</b></span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {solidPanelCards.map((pn, idx) => (
                  <div key={`${pn.code}_${idx}`} className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 ${ui.subtle} ${ui.border}`}>
                    <div className="w-full flex items-center justify-between text-[9.5px] font-mono">
                      <span className="font-extrabold text-[#0F766E] dark:text-[#5EEAD4]">{pn.code}</span>
                      <span className={ui.muted}>{pn.role}</span>
                    </div>
                    <div
                      className="w-24 h-28 bg-white rounded-lg border border-black/5 p-1.5 flex items-center justify-center"
                      dangerouslySetInnerHTML={{ __html: pn.svgHtml }}
                    />
                    <span className={`text-[9.5px] font-mono font-bold ${ui.muted}`}>{pn.dimLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* [VIEW 6] 시트지 색상별 재단 내역 */}
          {viewMode === 'film_kit' && (
            <div className={`w-full max-w-[760px] rounded-xl border p-4 space-y-3 ${ui.panel} ${ui.border}`}>
              <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div>
                  <div className="text-[14px] font-extrabold">시트지 색상별 재단 내역 ({filmGroups.length}색)</div>
                  <div className={`text-[11px] ${ui.muted}`}>백지 도안에서 그린 셀과 템플릿 셀이 모두 자동 집계됩니다.</div>
                </div>
                <button type="button" onClick={() => triggerFileDownload(buildGlassExportSvg(doc, filmsMap, leadColorMap, scalePct, { cutOnly: true, mirror: true, customSegments, customShapes }), `${doc.name}_시트지컷.svg`, 'image/svg+xml')} className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer ${ui.btnActive}`}>
                  시트지 컷 SVG
                </button>
              </div>
              {filmGroups.length === 0 ? (
                <div className={`py-10 text-center text-[12px] ${ui.muted}`}>아직 시트지가 채워진 셀이 없습니다. 2D CAD에서 스마트 펜으로 도형을 그려보세요.</div>
              ) : (
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {filmGroups.map((fg) => {
                    const ft = GLASS_FILM_TYPES.find((x) => x.id === fg.film.type);
                    return (
                      <div key={fg.film.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-lg border border-black/15 shrink-0" style={{ backgroundColor: fg.film.color }} />
                          <div className="min-w-0">
                            <div className="text-[12px] font-bold truncate">{fg.film.name} <span className={`font-mono text-[10px] ${ui.muted}`}>({fg.film.code})</span></div>
                            <div className={`text-[10.5px] ${ui.muted}`}>{ft?.name || '반투명 오팔'} · {fg.cells.map((c) => `#${c.order} ${c.name}`).join(', ')}</div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#0F766E]/10 text-[#0F766E] dark:text-[#5EEAD4] font-mono text-[10.5px] font-bold shrink-0">
                          {fg.cells.length}조각 × {panelCount}면
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </AdaptiveStudioFrame>

      {/* 새 백지 도안 생성 모달 (빈 화면에서 처음부터 시작!) */}
      {blankModalOpen && (
        <div className="fixed inset-0 z-[560] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setBlankModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl ${ui.panel} ${ui.border}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-extrabold">새 백지 글라스아트 도안 시작</h3>
                <p className={`text-[11px] mt-0.5 ${ui.muted}`}>아크릴 판 형태와 실측 치수(mm)를 정하고 빈 화면에서 바로 설계하세요.</p>
              </div>
              <button type="button" onClick={() => setBlankModalOpen(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-3 text-[11.5px]">
              <label className="block space-y-1">
                <span className={`text-[10.5px] font-bold ${ui.muted}`}>도안 이름</span>
                <input type="text" value={blankForm.name} onChange={(e) => setBlankForm((p) => ({ ...p, name: e.target.value }))} className={`w-full h-[34px] px-3 rounded-lg border font-bold outline-none ${ui.input}`} />
              </label>

              <div className="space-y-1.5">
                <span className={`text-[10.5px] font-bold block ${ui.muted}`}>기본 아크릴 판 프리셋</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {BLANK_PLATE_PRESETS.map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() => setBlankForm((p) => ({ ...p, presetId: pr.id, plateShape: pr.plateShape, lifestyleId: pr.lifestyleId, baseW: pr.baseW, baseH: pr.baseH, faces: pr.faces }))}
                      className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-bold cursor-pointer ${blankForm.presetId === pr.id ? ui.btnActive : ui.btn}`}
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className={`text-[10.5px] ${ui.muted}`}>실측 가로 (mm)</span>
                  <input type="number" min={50} max={300} value={blankForm.baseW} onChange={(e) => setBlankForm((p) => ({ ...p, baseW: Number(e.target.value) }))} className={`w-full h-8 px-2.5 rounded-lg border font-mono ${ui.input}`} />
                </label>
                <label className="space-y-1">
                  <span className={`text-[10.5px] ${ui.muted}`}>실측 세로 (mm)</span>
                  <input type="number" min={50} max={300} value={blankForm.baseH} onChange={(e) => setBlankForm((p) => ({ ...p, baseH: Number(e.target.value) }))} className={`w-full h-8 px-2.5 rounded-lg border font-mono ${ui.input}`} />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setBlankModalOpen(false)} className={`h-[34px] px-4 rounded-lg border text-[11.5px] font-bold cursor-pointer ${ui.btn}`}>취소</button>
              <button type="button" onClick={handleStartBlankFromModal} className={`h-[34px] px-5 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${ui.btnActive}`}>
                <CheckCircle2 className="w-3.5 h-3.5" /> 빈 캔버스 열기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
