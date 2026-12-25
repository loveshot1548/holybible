// src/components/BlossomGlassProductionKit.js
// Blossom Glass Art Master Production Engine (5-Layer CAD · Optical/Physics Diagnostics · Sheet-Fit Cost · Poka-Yoke · Ai .jsx & 4-Artboard SVG)
import { polyAreaMm2, polyBounds, polyCentroid, offsetGlassPolygon } from './BlossomGlassVectorEngine';

export const GLASS_5_LAYERS = [
  { id: 'info', code: '05_Info_Scale', label: '번호 · 결 · 50mm 바', desc: '조각 번호, 필름 코드, ↕/↔ 결 방향, ●/↻ 기호, L자 50mm 검수 바' },
  { id: 'lead', code: '04_Lead_Master', label: '리드선 원본 패스', desc: '3 / 4.5 / 6mm 리드선 (외곽 안쪽정렬 · 내부 중앙정렬 · 둥근모퉁이)' },
  { id: 'film', code: '03_Film_Color', label: '필름 배색 · 재단면', desc: '투과 배색 · 이중 적층(-0.4/-1.0mm) · 커팅기 오프셋 추출' },
  { id: 'sketch', code: '02_Sketch', label: '밑그림 템플릿', desc: '아이패드·손그림 트레이싱 밑그림 (불투명도 30~50%)' },
  { id: 'guide', code: '01_Guide', label: '실측 외곽 · -5mm 안전선', desc: '기물 외경, 액자 턱 -5mm 안전 여백, 중심 십자선' }
];

export const APPEARANCE_VIEW_MODES = [
  { id: 'preview', label: '실물시안', desc: '유리 투과율·리드선 폭·광원 시뮬레이션' },
  { id: 'centerline', label: '중심선', desc: '출력용 0.5pt 마젠타 중심선 + 리드선 폭 음영(K18%)' },
  { id: 'wireframe', label: '윤곽선(Y)', desc: 'Ctrl+Y 와이어프레임 0.1pt 레드 틈새·이중선 검수' }
];

export const SUBSTRATE_SPECS = [
  { id: 'glass', label: '유리 (Soda-Lime)', maxPieceMm: 180, wetInstall: true, desc: '습식 부착 가능 · 대형 조각 기포 제어 우수' },
  { id: 'acrylic', label: '아크릴 (PMMA)', maxPieceMm: 65, wetInstall: false, desc: '정전기·가스방출 주의 — 단일 조각 폭 65mm 이하 권장 (건식 부착)' },
  { id: 'mirror', label: '거울 (은경 2×)', maxPieceMm: 150, wetInstall: true, desc: '광경로 2배 감쇠 — 파스텔·오팔·마블 필름 중심 배색 권장' }
];

export const COATED_LEAD_IDS = new Set(['gold', 'silver', 'white', 'brass', 'antique_brass', 'copper']);

export const WORKFLOW_6_STAGES = [
  { step: 1, title: '실측 · -5mm 안전여백 · 5단 레이어', keyHint: 'Ctrl+K(mm) · Ctrl+5' },
  { step: 2, title: '베지어 앵커 최소화 · 연속선 설계', keyHint: 'P(펜) · Ctrl+U(스냅)' },
  { step: 3, title: '면 분할 · 4선십자/30°예각 QC 검수', keyHint: 'Ctrl+Y · Shift+M' },
  { step: 4, title: '리드선 규격(외곽 안쪽/내부 중앙) 매칭', keyHint: '3 / 4.5 / 6mm · Round' },
  { step: 5, title: '필름 배색 · 이중적층(-0.4/-1.0) · Sheet-Fit', keyHint: 'K(채우기) · 390cm²/A4' },
  { step: 6, title: '뒷면 좌우반전 · L자 50mm 1:1 출력', keyHint: 'O(반전) · 100% PDF' }
];

function parseHexRgbLocal(hex = '#888888') {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '8');
  return [
    parseInt(full.slice(0, 2), 16) || 120,
    parseInt(full.slice(2, 4), 16) || 120,
    parseInt(full.slice(4, 6), 16) || 120
  ];
}

function rgbLuminance(hex) {
  const [r, g, b] = parseHexRgbLocal(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function isCoolBlueViolet(hex) {
  const [r, g, b] = parseHexRgbLocal(hex);
  return b > 120 && b >= r * 1.12 && b >= g * 1.04;
}

// =====================================================================
// 1. 재료 물리 · 광학(Kelvin / Mirror 2x) · 도금 리드선 · 아크릴 진단기
// =====================================================================
export function analyzeOpticalAndPhysicsWarnings(doc, filmsMap, opts = {}) {
  const { substrate = 'glass', kelvinId = 'k4000', lightboxOn = false } = opts;
  const warnings = [];
  const cells = (doc?.cells || []).filter((c) => !c.hidden && c.points?.length >= 3);
  const leadId = String(doc?.leadColorId || '').toLowerCase();
  const isCoatedLead = COATED_LEAD_IDS.has(leadId) || /gold|silver|white|brass/i.test(leadId);

  // 1) 도금/유색 리드선 경도 경고
  if (isCoatedLead) {
    const baseR = (doc.leadMm || 3) >= 4.5 ? 10 : 7;
    warnings.push({
      level: 'info',
      code: 'COATED_LEAD',
      title: `도금·유색 리드선 곡률 1.5× 보정 (R ≥ ${baseR}mm)`,
      detail: '코팅 리드선은 내추럴 납선보다 뻣뻣하므로 급커브에서 코팅 주름을 막기 위해 최소 곡률을 1.5배 넓게 유지하세요.'
    });
  }

  // 2) 아크릴 기판 최대 폭(65mm) 초과 검사
  if (substrate === 'acrylic') {
    const oversized = cells.filter((c) => {
      const bb = polyBounds(c.points);
      return Math.max(bb.w, bb.h) > 65;
    });
    if (oversized.length > 0) {
      warnings.push({
        level: 'warn',
        code: 'ACRYLIC_OUTGAS',
        title: `아크릴 대형 조각 ${oversized.length}개 (폭 65mm 초과)`,
        detail: `셀 #${oversized.map((c) => c.num).slice(0, 6).join(', #')} — 아크릴은 가스 방출·정전기 기포 위험이 있어 60~65mm 이하로 분할하고 건식 부착을 권장합니다.`
      });
    }
  }

  // 3) 거울(은경) 2배 광경로 감쇠 경고
  if (substrate === 'mirror') {
    const darkOnMirror = cells.filter((c) => {
      if (c.isMirror) return false;
      const f = filmsMap[c.filmId];
      return f && rgbLuminance(f.color) < 0.36 && f.type !== 'opal';
    });
    if (darkOnMirror.length > 0) {
      warnings.push({
        level: 'warn',
        code: 'MIRROR_2X_DARK',
        title: `거울 이중 반사 흑화 주의 (${darkOnMirror.length}셀)`,
        detail: `셀 #${darkOnMirror.map((c) => c.num).slice(0, 6).join(', #')} — 짙은 투명 원색은 거울에서 빛이 2회 통과해 검게 죽습니다. 라이트 파스텔·오팔·마블 필름으로 교체하세요.`
      });
    }
  }

  // 4) 3000K 전구색 LED + 블루/바이올렛 탁화 경고
  if (lightboxOn && kelvinId === 'k3000') {
    const muddyCells = cells.filter((c) => {
      const f = filmsMap[c.filmId];
      return f && isCoolBlueViolet(f.color);
    });
    if (muddyCells.length > 0) {
      warnings.push({
        level: 'warn',
        code: 'LED_3000K_SHIFT',
        title: `3000K 전구색 LED 색왜곡 주의 (${muddyCells.length}셀)`,
        detail: `블루·보라 계열 셀(#${muddyCells.map((c) => c.num).slice(0, 5).join(', #')})이 노란 광원에서 탁한 카키색으로 변합니다. 4000K/6500K LED를 쓰거나 고채도 아쿠아·시안으로 밝히세요.`
      });
    }
  }

  // 5) 필름 이중 적층(Double Layering) 셀 계단식 오프셋 안내
  const doubleCells = cells.filter((c) => Boolean(c.overlayFilmId));
  if (doubleCells.length > 0) {
    warnings.push({
      level: 'ok',
      code: 'DOUBLE_LAYER_STEP',
      title: `이중 적층(Double Layering) ${doubleCells.length}셀 활성`,
      detail: '리드선 들뜸 방지를 위해 하단 베이스 -0.4mm / 상단 겹침 -1.0mm 계단식 축소 공차가 자동 적용됩니다.'
    });
  }

  return { isCoatedLead, warnings, doubleLayerCount: doubleCells.length };
}

// =====================================================================
// 2. Sheet-Fit 원가 최적화 & 키트 규격(1/4장·1/8장) 분석 (A4 유효 390cm²)
// =====================================================================
export function computeSheetFitOptimization(bom) {
  const A4_USABLE = 390.0;
  const A4_QUARTER = 90.0;
  const A4_EIGHTH = 45.0;

  const rows = (bom?.filmRows || []).map((r) => {
    const area = Number(r.cutAreaCm2) || 0;
    const sheetsExact = area / A4_USABLE;
    const sheetsNeeded = Math.max(1, Math.ceil(sheetsExact));
    const overflowFrac = sheetsExact - Math.floor(sheetsExact);
    const isWasteAlert = sheetsExact > 1.0 && overflowFrac <= 0.22; // 1.01 ~ 1.22장 최악 원가 구간!
    const kitFit = area <= A4_EIGHTH ? '1/8장 핏' : area <= A4_QUARTER ? '1/4장 핏' : area <= A4_USABLE ? 'A4 1장 내' : `${sheetsNeeded}장 필요`;
    const slackCm2 = Number((sheetsNeeded * A4_USABLE - area).toFixed(1));
    return {
      ...r,
      sheetsExact: Number(sheetsExact.toFixed(2)),
      sheetsNeeded,
      isWasteAlert,
      kitFit,
      slackCm2
    };
  });

  const wasteAlerts = rows.filter((r) => r.isWasteAlert);
  const totalSheets = rows.reduce((s, r) => s + r.sheetsNeeded, 0);
  const allQuarterFit = rows.length > 0 && rows.every((r) => (Number(r.cutAreaCm2) || 0) <= A4_QUARTER);

  return {
    usableA4Cm2: A4_USABLE,
    rows,
    wasteAlerts,
    totalSheets,
    allQuarterFit
  };
}

// =====================================================================
// 3. Poka-Yoke 유사 비대칭 오조립 감지기
// =====================================================================
export function detectPokaYokeRisks(doc) {
  const cells = (doc?.cells || []).filter((c) => !c.hidden && c.points?.length >= 3);
  const pairs = [];
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    const ba = polyBounds(a.points);
    const aa = polyAreaMm2(a.points);
    if (aa < 60) continue;
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      if (a.filmId !== b.filmId) continue;
      const bb = polyBounds(b.points);
      const ab = polyAreaMm2(b.points);
      const areaDiff = Math.abs(aa - ab) / Math.max(aa, ab);
      const wDiff = Math.abs(ba.w - bb.w) / Math.max(1, Math.max(ba.w, bb.w));
      const hDiff = Math.abs(ba.h - bb.h) / Math.max(1, Math.max(ba.h, bb.h));
      // 눈으로 비슷해 보이나 실제로 4~14% 어긋난 유사 비대칭 조각 탐지!
      if (areaDiff >= 0.03 && areaDiff <= 0.13 && wDiff >= 0.03 && wDiff <= 0.14 && hDiff <= 0.14) {
        pairs.push({
          aNum: a.num || i + 1,
          bNum: b.num || j + 1,
          diffPct: Math.round(Math.max(areaDiff, wDiff) * 100)
        });
      }
    }
  }
  return pairs.slice(0, 8);
}

// =====================================================================
// 4. BOM CSV 생성 (UTF-8 BOM — 엑셀/구글시트 한글 깨짐 0%)
// =====================================================================
export function buildGlassBomCsv(doc, bom, sheetFit) {
  const header = '\uFEFF필름명,필름코드,셀번호,조각수,재단면적(cm2),A4유효장수(390cm2기준),키트규격핏,이중적층여부\n';
  const lines = (sheetFit?.rows || []).map((r) => {
    const hasDouble = (doc.cells || []).some((c) => c.filmId === r.film.id && c.overlayFilmId);
    return `"${r.film.name}","${r.film.code || ''}","#${r.cellNums.join(' #')}",${r.cellNums.length},${r.cutAreaCm2},${r.sheetsExact},"${r.kitFit}","${hasDouble ? '이중(-0.4/-1.0mm)' : '단층'}"`;
  });
  return header + lines.join('\n') + `\n"합계","-","총 ${bom.totalCellsAllPanels}셀",${bom.totalCellsAllPanels},${bom.totalFilmCm2},${sheetFit?.totalSheets || 0}장,"납선 ${bom.totalLeadWithLossM}m (${doc.leadMm}mm)","추정원가 ${bom.estimatedCostKRW}원"\n`;
}

// =====================================================================
// 5. 4-대지 일러스트레이터(Ai) 표준 5단 레이어 마스터 SVG 생성기
//    (1: 정면 시안 / 2: 뒷면 좌우반전 + 방향워터마크 / 3: 앞면 중심선 가이드 / 4: 색상별 커팅 분리)
// =====================================================================
export function buildIllustrator4ArtboardSvg(doc, filmsMap, opts = {}) {
  const { safeMarginMm = 5, filmOffsetMm = -0.35 } = opts;
  const w = Math.max(100, Number(doc.boardW) || 150);
  const h = Math.max(100, Number(doc.boardH) || 200);
  const abW = Math.max(210, w + 40);
  const abH = Math.max(297, h + 40);
  const gap = 25;
  const totalW = abW * 4 + gap * 3;
  const leadW = Number(doc.leadMm) || 3;
  const cells = (doc.cells || []).filter((c) => !c.hidden && c.points?.length >= 3);

  const fmtPts = (pts, ox, oy, mirrorX = false) =>
    pts.map((p) => `${(ox + (mirrorX ? w - p.x : p.x)).toFixed(2)},${(oy + p.y).toFixed(2)}`).join(' ');

  const padX = (abW - w) / 2;
  const padY = (abH - h) / 2;

  const scaleBarSvg = (bx, by, label) => `
    <g>
      <polyline points="${bx + 12},${by + abH - 62} ${bx + 12},${by + abH - 12} ${bx + 62},${by + abH - 12}" fill="none" stroke="#1E293B" stroke-width="0.6" />
      <text x="${bx + 16}" y="${by + abH - 16}" font-size="3.2" font-family="sans-serif" fill="#334155">50mm × 50mm 검수 바 (실제 크기 100% 인쇄 필수 · 자로 5.0cm 확인)</text>
      <text x="${bx + 12}" y="${by + 11}" font-size="4.2" font-weight="bold" font-family="sans-serif" fill="#0F172A">${label} | ${w}×${h}mm | 리드선 ${leadW}mm | 여백 -${safeMarginMm}mm</text>
    </g>`;

  const guideRectsSvg = (ox, oy) => `
    <rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="none" stroke="#06B6D4" stroke-width="0.35" stroke-dasharray="2,2" />
    <rect x="${ox + safeMarginMm}" y="${oy + safeMarginMm}" width="${Math.max(10, w - safeMarginMm * 2)}" height="${Math.max(10, h - safeMarginMm * 2)}" fill="none" stroke="#EC4899" stroke-width="0.35" stroke-dasharray="2,2" />
    <line x1="${ox + w / 2}" y1="${oy}" x2="${ox + w / 2}" y2="${oy + h}" stroke="#94A3B8" stroke-width="0.25" stroke-dasharray="3,3" />
    <line x1="${ox}" y1="${oy + h / 2}" x2="${ox + w}" y2="${oy + h / 2}" stroke="#94A3B8" stroke-width="0.25" stroke-dasharray="3,3" />`;

  // AB1: 정면 컬러 시안
  const ab1X = 0;
  const ab1Films = cells.map((c) => {
    const f = filmsMap[c.filmId] || { color: '#94A3B8' };
    return `<polygon points="${fmtPts(c.points, ab1X + padX, padY, false)}" fill="${f.color}" fill-opacity="0.72" stroke="none" />`;
  }).join('\n      ');
  const ab1Leads = cells.map((c) => `<polygon points="${fmtPts(c.points, ab1X + padX, padY, false)}" fill="none" stroke="#1E293B" stroke-width="${leadW}" stroke-linejoin="round" />`).join('\n      ');

  // AB2: 뒷면 작업용 좌우 반전 (읽히는 방향 워터마크 포함!)
  const ab2X = abW + gap;
  const ab2Leads = cells.map((c) => `<polygon points="${fmtPts(c.points, ab2X + padX, padY, true)}" fill="none" stroke="#1E293B" stroke-width="0.6" stroke-linejoin="round" />`).join('\n      ');
  const ab2Nums = cells.map((c, idx) => {
    const ctr = polyCentroid(c.points);
    const nx = ab2X + padX + (w - ctr.x);
    const ny = padY + ctr.y;
    const f = filmsMap[c.filmId];
    return `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" font-size="3.4" text-anchor="middle" font-family="monospace" fill="#0F172A">${c.num || idx + 1}${f?.code ? `(${f.code})` : ''}</text>`;
  }).join('\n      ');

  // AB3: 앞면 중심선 가이드 (마젠타 0.5pt + K18% 리드선 폭 음영)
  const ab3X = (abW + gap) * 2;
  const ab3Shade = cells.map((c) => `<polygon points="${fmtPts(c.points, ab3X + padX, padY, false)}" fill="none" stroke="#CBD5E1" stroke-width="${leadW}" stroke-linejoin="round" />`).join('\n      ');
  const ab3Center = cells.map((c) => `<polygon points="${fmtPts(c.points, ab3X + padX, padY, false)}" fill="none" stroke="#EC4899" stroke-width="0.25" stroke-linejoin="round" />`).join('\n      ');

  // AB4: 색상별 커팅기 분리 배치 (결 방향 보존 · 자동 오프셋 적용)
  const ab4X = (abW + gap) * 3;
  const byFilm = {};
  cells.forEach((c) => {
    if (!byFilm[c.filmId]) byFilm[c.filmId] = [];
    byFilm[c.filmId].push(c);
  });
  let curY = 22;
  const cutSvgParts = [];
  Object.entries(byFilm).forEach(([fId, list]) => {
    const film = filmsMap[fId] || { name: fId, color: '#94A3B8', code: '' };
    cutSvgParts.push(`<text x="${ab4X + 12}" y="${curY}" font-size="3.8" font-weight="bold" font-family="sans-serif" fill="#0F172A">[${film.name} ${film.code || ''}] (${list.length}pcs · Offset ${filmOffsetMm}mm)</text>`);
    curY += 6;
    let curX = ab4X + 12;
    let rowMaxH = 0;
    list.forEach((c) => {
      const offPts = filmOffsetMm !== 0 ? (offsetGlassPolygon(c.points, filmOffsetMm) || c.points) : c.points;
      const bb = polyBounds(offPts);
      if (curX > ab4X + 12 && (curX - ab4X + bb.w) > abW - 14) {
        curX = ab4X + 12;
        curY += rowMaxH + 4;
        rowMaxH = 0;
      }
      const shifted = offPts.map((p) => ({ x: p.x - bb.minX, y: p.y - bb.minY }));
      cutSvgParts.push(`<polygon points="${fmtPts(shifted, curX, curY, true)}" fill="${film.color}" fill-opacity="0.22" stroke="#0284C7" stroke-width="0.2" />`);
      curX += bb.w + 4;
      if (bb.h > rowMaxH) rowMaxH = bb.h;
    });
    curY += rowMaxH + 14;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}mm" height="${abH}mm" viewBox="0 0 ${totalW} ${abH}">
  <g id="01_Guide">
    <rect x="${ab1X}" y="0" width="${abW}" height="${abH}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.4" />
    <rect x="${ab2X}" y="0" width="${abW}" height="${abH}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.4" />
    <rect x="${ab3X}" y="0" width="${abW}" height="${abH}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.4" />
    <rect x="${ab4X}" y="0" width="${abW}" height="${abH}" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="0.4" />
    ${guideRectsSvg(ab1X + padX, padY)}
    ${guideRectsSvg(ab2X + padX, padY)}
    ${guideRectsSvg(ab3X + padX, padY)}
  </g>
  <g id="03_Film_Color">
      ${ab1Films}
      ${cutSvgParts.join('\n      ')}
  </g>
  <g id="04_Lead_Master">
      ${ab1Leads}
      ${ab2Leads}
      ${ab3Shade}
      ${ab3Center}
  </g>
  <g id="05_Info_Scale">
    ${scaleBarSvg(ab1X, 0, '01_정면_컬러시안')}
    ${scaleBarSvg(ab2X, 0, '02_뒷면_좌우반전작업')}
    <text x="${ab2X + abW / 2}" y="${padY - 5}" font-size="4.5" font-weight="bold" text-anchor="middle" fill="#94A3B8">[뒷면 작업용 - 좌우 반전됨] ▲ 위쪽(TOP)</text>
    ${ab2Nums}
    ${scaleBarSvg(ab3X, 0, '03_앞면_중심선가이드')}
    <text x="${ab4X + 12}" y="11" font-size="4.2" font-weight="bold" font-family="sans-serif" fill="#0F172A">04_색상별_커팅분리 (결 방향 100% 보존 · 반전)</text>
  </g>
</svg>`;
}

// =====================================================================
// 6. Adobe Illustrator 실무용 .jsx 스크립트 2종 자동 생성기
//    (현재 작업 중인 기물 치수·여백·리드선 규격이 기본값으로 자동 삽입됨!)
// =====================================================================
export function buildIllustratorTemplateJsx(doc = {}) {
  const defW = Math.round(doc.boardW || 150);
  const defH = Math.round(doc.boardH || 200);
  const defLeadIdx = (doc.leadMm || 4.5) <= 3.2 ? 0 : (doc.leadMm || 4.5) <= 5.0 ? 1 : 2;
  return `#target illustrator

// GA_01_Template_Generator.jsx — Blossom Glass Art 4-Artboard & 5-Layer Template Generator
(function () {
    var dlg = new Window("dialog", "글라스 아트 4-대지 템플릿 생성기");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];

    var grpSize = dlg.add("panel", undefined, "기물 규격 (mm)");
    grpSize.orientation = "column";
    grpSize.alignChildren = ["left", "center"];

    var r1 = grpSize.add("group");
    r1.add("statictext", undefined, "가로 (W):");
    var inpW = r1.add("edittext", undefined, "${defW}");
    inpW.characters = 6;
    r1.add("statictext", undefined, "mm   세로 (H):");
    var inpH = r1.add("edittext", undefined, "${defH}");
    inpH.characters = 6;
    r1.add("statictext", undefined, "mm");

    var r2 = grpSize.add("group");
    r2.add("statictext", undefined, "안전 여백:");
    var inpMargin = r2.add("edittext", undefined, "5");
    inpMargin.characters = 5;
    r2.add("statictext", undefined, "mm   형태:");
    var ddShape = r2.add("dropdownlist", undefined, ["사각형 (액자/무드등)", "원형/타원 (거울/선캐처)"]);
    ddShape.selection = 0;

    var grpLead = dlg.add("panel", undefined, "리드선 규격");
    grpLead.orientation = "row";
    grpLead.add("statictext", undefined, "기본 납선 폭:");
    var ddLead = grpLead.add("dropdownlist", undefined, ["3.0mm", "4.5mm", "6.0mm"]);
    ddLead.selection = ${defLeadIdx};

    var btns = dlg.add("group");
    btns.alignment = "right";
    btns.add("button", undefined, "취소", { name: "cancel" });
    btns.add("button", undefined, "템플릿 생성", { name: "ok" });

    if (dlg.show() !== 1) return;

    var MM = 72.0 / 25.4;
    var W_mm = parseFloat(inpW.text) || ${defW};
    var H_mm = parseFloat(inpH.text) || ${defH};
    var M_mm = parseFloat(inpMargin.text) || 5;
    var isCircle = (ddShape.selection.index === 1);
    var leadStr = ddLead.selection.text;

    var abW = Math.max(210, W_mm + 60) * MM;
    var abH = Math.max(297, H_mm + 60) * MM;
    var abGap = 25 * MM;

    var preset = new DocumentPreset();
    preset.units = RulerUnits.Millimeters;
    preset.colorMode = DocumentColorSpace.CMYK;
    preset.width = abW;
    preset.height = abH;
    preset.numArtboards = 4;
    preset.artboardLayout = DocumentArtboardLayout.Row;
    preset.artboardSpacing = abGap;

    var doc = app.documents.addDocument(DocumentColorSpace.CMYK, preset);
    var abNames = ["01_Front_Color_시안", "02_Back_Mirror_뒷면작업", "03_Front_Guide_앞면마감", "04_Cut_By_Color_커팅기용"];
    for (var i = 0; i < 4; i++) doc.artboards[i].name = abNames[i];

    var l1 = doc.layers[0]; l1.name = "01_Guide";
    var l2 = doc.layers.add(); l2.name = "02_Sketch";
    var l3 = doc.layers.add(); l3.name = "03_Film_Color";
    var l4 = doc.layers.add(); l4.name = "04_Lead_Master";
    var l5 = doc.layers.add(); l5.name = "05_Info_Scale";

    function cmyk(c, m, y, k) {
        var col = new CMYKColor();
        col.cyan = c; col.magenta = m; col.yellow = y; col.black = k;
        return col;
    }

    doc.activeLayer = l1;
    var W = W_mm * MM, H = H_mm * MM, M = M_mm * MM;
    for (var a = 0; a < 3; a++) {
        var r = doc.artboards[a].artboardRect;
        var cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
        var outer = isCircle ? l1.pathItems.ellipse(cy + H / 2, cx - W / 2, W, H) : l1.pathItems.rectangle(cy + H / 2, cx - W / 2, W, H);
        outer.filled = false; outer.stroked = true; outer.strokeColor = cmyk(100, 0, 0, 0); outer.strokeWidth = 0.5; outer.guides = true;
        var inner = isCircle ? l1.pathItems.ellipse(cy + (H / 2 - M), cx - (W / 2 - M), W - 2 * M, H - 2 * M) : l1.pathItems.rectangle(cy + (H / 2 - M), cx - (W / 2 - M), W - 2 * M, H - 2 * M);
        inner.filled = false; inner.stroked = true; inner.strokeColor = cmyk(0, 100, 0, 0); inner.strokeWidth = 0.5; inner.guides = true;

        var sx = r[0] + (12 * MM), sy = r[3] + (12 * MM), barLen = 50 * MM;
        var lBar = l5.pathItems.add();
        lBar.setEntirePath([[sx, sy + barLen], [sx, sy], [sx + barLen, sy]]);
        lBar.filled = false; lBar.stroked = true; lBar.strokeColor = cmyk(0, 0, 0, 80); lBar.strokeWidth = 0.7;

        var scaleTxt = l5.textFrames.add();
        scaleTxt.contents = "50mm x 50mm 출력 검수 바 (실제 크기 100% 인쇄 필수)";
        scaleTxt.textRange.characterAttributes.size = 7;
        scaleTxt.textRange.characterAttributes.fillColor = cmyk(0, 0, 0, 70);
        scaleTxt.position = [sx + (3 * MM), sy + (5 * MM)];

        var headerTxt = l5.textFrames.add();
        headerTxt.contents = abNames[a] + " | 규격: " + W_mm + "x" + H_mm + "mm (여백 " + M_mm + "mm) | 리드선: " + leadStr;
        headerTxt.textRange.characterAttributes.size = 8.5;
        headerTxt.textRange.characterAttributes.fillColor = cmyk(0, 0, 0, 85);
        headerTxt.position = [r[0] + (12 * MM), r[1] - (8 * MM)];
    }

    l1.locked = true;
    doc.activeLayer = l4;
    alert("템플릿 세팅 완료!\\n02_Sketch에 밑그림을 넣고 04_Lead_Master에서 선 작업을 시작하세요.");
})();
`;
}

export function buildIllustratorProductionJsx(doc = {}) {
  const defLeadIdx = (doc.leadMm || 4.5) <= 3.2 ? 0 : (doc.leadMm || 4.5) <= 5.0 ? 1 : 2;
  return `#target illustrator

// GA_02_Master_Production.jsx — Auto-Numbering + Color-Separated Cut Layout + Offset Path + Mirror + BOM CSV
(function () {
    if (app.documents.length === 0 || app.activeDocument.selection.length === 0) {
        alert("03_Film_Color 레이어에서 필름 조각(면 오브젝트)을 먼저 선택해 주세요.");
        return;
    }

    var dlg = new Window("dialog", "글라스 아트 통합 마스터 생산 스크립트");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];

    var p1 = dlg.add("panel", undefined, "1. 리드선 폭 & 필름 축소 공차 (Offset Path)");
    p1.orientation = "row";
    p1.add("statictext", undefined, "리드선 폭:");
    var ddLead = p1.add("dropdownlist", undefined, [
        "3.0mm  (필름 -0.35mm 축소)",
        "4.5mm  (필름 -0.55mm 축소)",
        "6.0mm  (필름 -0.75mm 축소)",
        "축소 안 함 (0mm)"
    ]);
    ddLead.selection = ${defLeadIdx};

    var p2 = dlg.add("panel", undefined, "2. 실행 항목");
    p2.orientation = "column";
    p2.alignChildren = ["left", "center"];
    var chkNum = p2.add("checkbox", undefined, "원본 도안에 읽기 순서 번호 자동 배치 (05_Auto_Numbers)");
    chkNum.value = true;
    var chkMirror = p2.add("checkbox", undefined, "커팅용 조각 좌우 반전 (유리 뒷면 부착용 — 거울은 체크 해제)");
    chkMirror.value = true;
    var chkCSV = p2.add("checkbox", undefined, "색상별 면적 & A4 필름 장수 BOM CSV 저장");
    chkCSV.value = true;

    var btns = dlg.add("group");
    btns.alignment = "right";
    btns.add("button", undefined, "취소", { name: "cancel" });
    btns.add("button", undefined, "일괄 실행", { name: "ok" });

    if (dlg.show() !== 1) return;

    var offsetTable = [-0.35, -0.55, -0.75, 0.0];
    var offsetMM = offsetTable[ddLead.selection.index];
    var doc = app.activeDocument;
    var sel = doc.selection;
    var MM = 72.0 / 25.4, PT_TO_MM = 25.4 / 72.0, A4_USABLE_CM2 = 390.0;
    var GAP_ITEM = 4.0 * MM, GAP_ROW = 18.0 * MM, MAX_ROW_W = 190.0 * MM;

    var pieces = [];
    function collect(list) {
        for (var i = 0; i < list.length; i++) {
            var it = list[i];
            if (it.typename === "GroupItem") collect(it.pageItems);
            else if (it.typename === "PathItem" || it.typename === "CompoundPathItem") pieces.push(it);
        }
    }
    collect(sel);
    if (pieces.length === 0) { alert("선택 항목 중 유효한 패스 조각이 없습니다."); return; }

    function getColorKey(item) {
        var target = (item.typename === "CompoundPathItem" && item.pathItems.length > 0) ? item.pathItems[0] : item;
        if (!target.filled) return "NO_FILL";
        var c = target.fillColor;
        if (c.typename === "SpotColor") return c.spot.name;
        if (c.typename === "CMYKColor") return "CMYK_" + Math.round(c.cyan) + "_" + Math.round(c.magenta) + "_" + Math.round(c.yellow) + "_" + Math.round(c.black);
        if (c.typename === "RGBColor") return "RGB_" + Math.round(c.red) + "_" + Math.round(c.green) + "_" + Math.round(c.blue);
        return c.typename;
    }

    function getAreaCm2(item) {
        var areaPt2 = 0;
        if (item.typename === "PathItem") areaPt2 = Math.abs(item.area);
        else if (item.typename === "CompoundPathItem") {
            var s = 0;
            for (var i = 0; i < item.pathItems.length; i++) s += item.pathItems[i].area;
            areaPt2 = Math.abs(s);
        }
        return areaPt2 * PT_TO_MM * PT_TO_MM * 0.01;
    }

    var ROW_TOL = 5.0 * MM;
    pieces.sort(function (a, b) {
        var ba = a.geometricBounds, bb = b.geometricBounds;
        var cyA = (ba[1] + ba[3]) / 2, cyB = (bb[1] + bb[3]) / 2;
        if (Math.abs(cyA - cyB) > ROW_TOL) return cyB - cyA;
        return ((ba[0] + ba[2]) / 2) - ((bb[0] + bb[2]) / 2);
    });

    var numLayer = null;
    if (chkNum.value) {
        try { numLayer = doc.layers.getByName("05_Auto_Numbers"); numLayer.locked = false; numLayer.visible = true; }
        catch (e) { numLayer = doc.layers.add(); numLayer.name = "05_Auto_Numbers"; }
    }

    var buckets = {}, stats = {}, keys = [], totalArea = 0;
    for (var i = 0; i < pieces.length; i++) {
        var p = pieces[i], b = p.geometricBounds;
        if (chkNum.value) {
            var tf = numLayer.textFrames.add();
            tf.contents = String(i + 1);
            var minDim = Math.min((b[2] - b[0]) * PT_TO_MM, (b[1] - b[3]) * PT_TO_MM);
            var fs = Math.max(6, Math.min(11, Math.round(minDim * 0.45)));
            tf.textRange.characterAttributes.size = fs;
            tf.textRange.paragraphAttributes.justification = Justification.CENTER;
            tf.position = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + (fs * 0.35)];
        }
        var k = getColorKey(p), area = getAreaCm2(p);
        totalArea += area;
        if (!buckets[k]) { buckets[k] = []; stats[k] = { count: 0, area: 0 }; keys.push(k); }
        buckets[k].push(p); stats[k].count += 1; stats[k].area += area;
    }

    var cutLayer;
    try { cutLayer = doc.layers.getByName("06_Cut_By_Color"); cutLayer.locked = false; cutLayer.visible = true; }
    catch (e) { cutLayer = doc.layers.add(); cutLayer.name = "06_Cut_By_Color"; }

    var targetRect = (doc.artboards.length >= 4) ? doc.artboards[3].artboardRect : doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var startX = (doc.artboards.length >= 4) ? (targetRect[0] + 10 * MM) : (targetRect[2] + 30 * MM);
    var cursorY = targetRect[1] - (10 * MM);
    var offsetPt = offsetMM * MM;
    var xmlEffect = '<LiveEffect name="Adobe Offset Path"><Dict data="I jntp 2 R mlim 4 R ofst ' + offsetPt.toFixed(4) + ' "/></LiveEffect>';
    var mirrorMatrix = app.getScaleMatrix(-100, 100);
    var allCutItems = [];

    for (var ki = 0; ki < keys.length; ki++) {
        var cname = keys[ki], list = buckets[cname];
        list.sort(function (a, b) { return (b.geometricBounds[1] - b.geometricBounds[3]) - (a.geometricBounds[1] - a.geometricBounds[3]); });
        var lbl = cutLayer.textFrames.add();
        lbl.contents = "[" + cname + "] " + list.length + " pcs | Offset: " + offsetMM + "mm" + (chkMirror.value ? " (반전됨)" : "");
        lbl.textRange.characterAttributes.size = 9;
        lbl.position = [startX, cursorY];
        cursorY -= (7 * MM);

        var grp = cutLayer.groupItems.add();
        grp.name = cname;
        var cursorX = startX, rowMaxH = 0;
        for (var pi = 0; pi < list.length; pi++) {
            var dup = list[pi].duplicate(grp, ElementPlacement.PLACEATEND);
            if (chkMirror.value) dup.transform(mirrorMatrix, true, false, false, false, 0, Transformation.CENTER);
            if (offsetMM !== 0.0) dup.applyEffect(xmlEffect);
            var db = dup.geometricBounds, w = db[2] - db[0], h = db[1] - db[3];
            if (cursorX > startX && (cursorX - startX + w) > MAX_ROW_W) { cursorX = startX; cursorY -= (rowMaxH + GAP_ITEM); rowMaxH = 0; }
            dup.translate(cursorX - db[0], cursorY - db[1]);
            cursorX += (w + GAP_ITEM);
            if (h > rowMaxH) rowMaxH = h;
            allCutItems.push(dup);
        }
        cursorY -= (rowMaxH + GAP_ROW);
    }

    if (offsetMM !== 0.0 && allCutItems.length > 0) {
        doc.selection = null;
        for (var ci = 0; ci < allCutItems.length; ci++) allCutItems[ci].selected = true;
        app.executeMenuCommand("expandStyle");
        doc.selection = null;
    }

    var summary = "=== 글라스 아트 생산 처리 완료 ===\\n총 조각: " + pieces.length + "개 / 총 면적: " + totalArea.toFixed(1) + " cm²\\n";
    var csv = "\\uFEFF색상(필름코드),조각수,총면적(cm2),예상_A4필름장수(여유포함)\\n";
    for (var j = 0; j < keys.length; j++) {
        var key = keys[j], st = stats[key], sheets = (st.area / A4_USABLE_CM2).toFixed(2);
        summary += "• " + key + " : " + st.count + "조각 / " + st.area.toFixed(1) + " cm² (약 " + sheets + "장)\\n";
        csv += '"' + key + '",' + st.count + "," + st.area.toFixed(2) + "," + sheets + "\\n";
    }
    if (chkCSV.value) {
        var outFolder = (doc.saved && doc.path) ? doc.path : Folder.desktop;
        var baseName = doc.name.replace(/\\.[^\\.]+$/, "");
        var csvFile = new File(outFolder + "/" + baseName + "_film_BOM.csv");
        csvFile.encoding = "UTF-8";
        if (csvFile.open("w")) { csvFile.write(csv); csvFile.close(); summary += "\\n[BOM 저장] " + csvFile.fsName; }
    }
    alert(summary);
})();
`;
}
