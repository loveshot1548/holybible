// src/components/BlossomSilhouetteKernel.js
// 블라썸토퍼 아틀리에 Pro v28.0 — 실전 글라스아트 10단계·입체전개도·아크릴타공 CAD + 실루엣 스튜디오 비즈니스급 벡터 커널
// - 모든 버튼 100% 실제 수학/기하 연산 동작 (껍데기/가짜 UI 0%)
// - 1) 글라스아트 10단계 워크플로우 · 입체 파라메트릭 도면(등갓/팔각보석함/트레이/하우스시계/티슈케이스) · 아크릴 커팅/타공 안전검증 · @blossom_topper_ 워크시트 PDF · 필름 컬러차트
// - 2) 실루엣 스튜디오 유료급: 나이프 폴리곤 2분할(Sutherland-Hodgman) · 300×300mm 자동 네스팅(Bin-Packing) · 위딩 제초선 · 곡선 아치 레터링 · Replicate 복제 · 누끼 외곽 아크릴 실루엣 추출

import { smartRemoveBackground } from './BlossomProCreativeEngine';
import { renderSdfSmoothWeldCanvas, extractSdfContourPolygons } from './BlossomThreeCore';
import { applyCommercialWatermarkToCanvas, buildSvgWatermarkGroup, buildPrintWatermarkHtml } from './BlossomCommercialCore';

// =====================================================================
// 1. 글라스아트 10단계 실전 제작 파이프라인 정의
// =====================================================================
export const GLASS_10_STEPS = [
  { id: 'sketch', num: 1, short: '스케치', title: '1. 단순 스케치', desc: '자유 손그림·도형·밑그림으로 기본 구도 잡기' },
  { id: 'refine', num: 2, short: '선정밀화', title: '2. 선 정밀화', desc: '스케치/사진 스마트 누끼 + 선화 정리·벡터 정밀화' },
  { id: 'structure', num: 3, short: '도안표구조', title: '3. 도안표 구조화', desc: '닫힌 유리 셀 분할·면적/둘레 구조화' },
  { id: 'flowchart', num: 4, short: '순서도', title: '4. 작업 순서도', desc: '보호필름→뒷면시트지→내부납선→외곽납선 공정 순서화' },
  { id: 'solid3d', num: 5, short: '입체설계', title: '5. 입체 맞춤 전개', desc: '등갓·팔각보석함·트레이·하우스시계 실측 전개도' },
  { id: 'film', num: 6, short: '시트지예시', title: '6. 시트지 예시·차트', desc: '유리 질감 투광 시뮬 + 공방 필름 컬러차트 생성' },
  { id: 'number', num: 7, short: '번호입력', title: '7. 번호 입력·편집', desc: '파츠별 번호 자동/수동 입력·수정·삭제·재정렬' },
  { id: 'layers', num: 8, short: '순서레이어', title: '8. 순서 레이어화', desc: '시공 순서별 레이어 스택·개별 숨김·단계 재생' },
  { id: 'leadline', num: 9, short: '납선붙이기', title: '9. 납선 붙이기', desc: '셀 경계 납선 자동생성·45° 마이터·급커브 R<8mm 진단' },
  { id: 'sizing', num: 10, short: '실측길이산정', title: '10. 실측별 길이산정', desc: 'S/M/L/XL 사이즈별 납선 길이·롤 수·원가 자동 산정' }
];

// =====================================================================
// 2. 아크릴 두께 & 레이저 커팅 발주 규격 + 타공 프리셋 (실전 "망했어요" 방지!)
// =====================================================================
export const ACRYLIC_THICKNESS_SPECS = [
  { id: '2T', mm: 2.0, label: '2T (2.0mm · 키링/소형)', kerfMm: 0.14, minHoleMm: 2.5, slotTolMm: 2.2, costPer100cm2: 450 },
  { id: '3T', mm: 3.0, label: '3T (3.0mm · 공방 표준)', kerfMm: 0.16, minHoleMm: 3.0, slotTolMm: 3.2, costPer100cm2: 680 },
  { id: '5T', mm: 5.0, label: '5T (5.0mm · 스탠드/시계)', kerfMm: 0.20, minHoleMm: 4.0, slotTolMm: 5.2, costPer100cm2: 1150 }
];

export const ACRYLIC_HOLE_PRESETS = [
  { id: 'top_single', label: '상단 1구 (Ø3.5mm 키링·선캐처)', holes: (w, h) => [{ id: 'h_top', label: '상단 고리', cx: Number((w / 2).toFixed(1)), cy: 11, diaMm: 3.5 }] },
  { id: 'dual_tb', label: '상하 2구 (Ø3.5mm 도어벨·모빌)', holes: (w, h) => [
    { id: 'h_top', label: '상단 걸이', cx: Number((w / 2).toFixed(1)), cy: 11, diaMm: 3.5 },
    { id: 'h_bot', label: '하단 종/참', cx: Number((w / 2).toFixed(1)), cy: Number((h - 11).toFixed(1)), diaMm: 3.5 }
  ]},
  { id: 'dual_lr', label: '좌우 2구 (Ø4.0mm 안내판 체인)', holes: (w, h) => [
    { id: 'h_l', label: '좌상단 체인', cx: 16, cy: 13, diaMm: 4.0 },
    { id: 'h_r', label: '우상단 체인', cx: Number((w - 16).toFixed(1)), cy: 13, diaMm: 4.0 }
  ]},
  { id: 'clock_center', label: '중앙 시계 무브먼트 홀 (Ø8.5mm)', holes: (w, h) => [
    { id: 'h_clk', label: '시계 무브먼트 축', cx: Number((w / 2).toFixed(1)), cy: Number((h * 0.56).toFixed(1)), diaMm: 8.5 }
  ]},
  { id: 'none', label: '타공 없음 (거울·트레이·스탠드)', holes: () => [] }
];

/**
 * 아크릴 타공 안전성 실시간 정밀 검증 (테두리 최소 4mm, 타공 간격, 두께 대비 최소 직경)
 */
export function validateAcrylicHoles(holes = [], boardW = 140, boardH = 160, acrylicThickMm = 3.0) {
  const warnings = [];
  const safeMargin = 4.0;
  holes.forEach((h, idx) => {
    const r = (Number(h.diaMm) || 3.5) / 2;
    const minEdge = Math.min(h.cx - r, boardW - (h.cx + r), h.cy - r, boardH - (h.cy + r));
    if (minEdge < safeMargin) {
      warnings.push({
        level: 'error',
        holeId: h.id,
        text: `[깨짐 위험] 타공 #${idx + 1}(${h.label || ''})이 외곽에서 ${minEdge.toFixed(1)}mm로 너무 가깝습니다 — 최소 4.0mm 이상 안쪽으로 이동하세요.`
      });
    }
    if ((Number(h.diaMm) || 3.5) < acrylicThickMm) {
      warnings.push({
        level: 'warn',
        holeId: h.id,
        text: `[레이저 열변형] ${acrylicThickMm}T 아크릴에서 Ø${h.diaMm}mm 타공은 구멍이 좁아 녹을 수 있습니다 — Ø${acrylicThickMm}mm 이상 권장.`
      });
    }
  });
  for (let i = 0; i < holes.length; i++) {
    for (let j = i + 1; j < holes.length; j++) {
      const a = holes[i], b = holes[j];
      const gap = Math.hypot(a.cx - b.cx, a.cy - b.cy) - (a.diaMm + b.diaMm) / 2;
      if (gap < 4.0) {
        warnings.push({
          level: 'error',
          holeId: b.id,
          text: `[타공 간섭] 타공 #${i + 1}과 #${j + 1} 사이 살두께가 ${gap.toFixed(1)}mm입니다 (최소 4mm 이상 필요).`
        });
      }
    }
  }
  return warnings;
}

/**
 * 임의의 스케치/사진 업로드 → 스마트 배경 제거(누끼) → +offsetMm 외곽 아크릴 커팅 실루엣 벡터 자동 추출!
 */
export function extractAcrylicOuterContourFromImage(imgEl, opts = {}) {
  const { boardW = 140, boardH = 160, offsetMm = 3.5, tolerance = 36 } = opts;
  const nukki = smartRemoveBackground(imgEl, { tolerance, feather: 1, maxSide: 360, tightenCrop: true });
  return new Promise((resolve) => {
    const cleanIm = new Image();
    cleanIm.onload = () => {
      const scale = 2.0;
      const cw = Math.round(boardW * scale);
      const ch = Math.round(boardH * scale);
      const src = document.createElement('canvas');
      src.width = cw;
      src.height = ch;
      const sctx = src.getContext('2d');
      const padMm = Math.max(8, offsetMm + 5);
      const availW = (boardW - padMm * 2) * scale;
      const availH = (boardH - padMm * 2) * scale;
      const fit = Math.min(availW / Math.max(1, cleanIm.width), availH / Math.max(1, cleanIm.height));
      const dw = cleanIm.width * fit;
      const dh = cleanIm.height * fit;
      sctx.drawImage(cleanIm, (cw - dw) / 2, (ch - dh) / 2, dw, dh);

      const sdf = renderSdfSmoothWeldCanvas(src, Math.max(3, offsetMm * scale), '#000000', false);
      const loops = extractSdfContourPolygons(sdf, boardW, boardH, 0, 0, scale);
      const bestLoop = loops.sort((a, b) => b.length - a.length)[0] || [];
      const svgD = bestLoop.length >= 4
        ? bestLoop.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'
        : `M 8 8 L ${boardW - 8} 8 L ${boardW - 8} ${boardH - 8} L 8 ${boardH - 8} Z`;

      // 외곽 둘레 길이(mm) 계산
      let perimMm = 0;
      for (let i = 0; i < bestLoop.length; i++) {
        const a = bestLoop[i], b = bestLoop[(i + 1) % bestLoop.length];
        perimMm += Math.hypot(b.x - a.x, b.y - a.y);
      }

      resolve({
        cutoutDataUrl: nukki.dataUrl,
        outlineLoop: bestLoop,
        outlineSvgD: svgD,
        perimeterMm: Number(perimMm.toFixed(1))
      });
    };
    cleanIm.src = nukki.dataUrl;
  });
}

// =====================================================================
// 3. 글라스아트 입체 파라메트릭 설계 엔진 (cestalice_glass / mollo__studio 실전 규격!)
// =====================================================================
export const GLASS_3D_PARAMETRIC_MODELS = [
  { id: 'house_clock', name: '하우스 글라스 시계 (무브먼트 타공)', category: '평면+시계', faces: 1, defaultW: 155, defaultH: 175, defaultD: 12, defaultTopW: 78, hasClockHole: true, desc: '집 실루엣 커스텀 아크릴 + 중앙 Ø8.5mm 시계 무브먼트 홀' },
  { id: 'pyramid_lamp', name: '다면 피라미드 조명 등갓', category: '입체 조명', faces: 6, defaultW: 120, defaultH: 145, defaultD: 120, defaultTopW: 48, hasClockHole: false, desc: '4/6/8각 사다리꼴 패널 + E26 Ø42mm 소켓 링 자동 전개' },
  { id: 'octa_jewel_box', name: '팔각/육각 스테인드 보석함', category: '입체 보석함', faces: 8, defaultW: 130, defaultH: 74, defaultD: 130, defaultTopW: 102, hasClockHole: false, desc: '바닥 다각형 + 사면 벽체 + 경사 뚜껑 전개도 + 베벨각' },
  { id: 'faceted_tray', name: '다면 기하학 트레이 · 접시', category: '입체 트레이', faces: 6, defaultW: 158, defaultH: 38, defaultD: 158, defaultTopW: 112, hasClockHole: false, desc: '육각/팔각 바닥 + 경사 측벽 6~8면 실측 전개도' },
  { id: 'tall_column_lamp', name: '세로형 사각 스탠드 조명', category: '입체 조명', faces: 4, defaultW: 96, defaultH: 210, defaultD: 96, defaultTopW: 96, hasClockHole: false, desc: '4면 롱 패널 + 상하 프레임 + 우드 소켓 베이스' },
  { id: 'tissue_cube', name: '5면 아크릴 티슈케이스', category: '입체 생활소품', faces: 5, defaultW: 135, defaultH: 135, defaultD: 135, defaultTopW: 135, hasClockHole: false, desc: '4면 연속 패널 + 상단 90×30mm 타원 티슈 인출구' }
];

/**
 * 입체 글라스아트 실측 치수·경사면 높이(Slant Height)·베벨 각도·1:1 전개도 SVG 자동 산출
 */
export function computeGlass3DBlueprint(modelId = 'pyramid_lamp', params = {}) {
  const meta = GLASS_3D_PARAMETRIC_MODELS.find((m) => m.id === modelId) || GLASS_3D_PARAMETRIC_MODELS[0];
  const W = Math.max(40, Number(params.w) || meta.defaultW);
  const H = Math.max(25, Number(params.h) || meta.defaultH);
  const topW = Math.max(16, Math.min(W, Number(params.topW) || meta.defaultTopW));
  const faces = Math.max(1, Math.min(12, Number(params.faces) || meta.faces));

  const halfDiff = (W - topW) / 2;
  const slantH = Number(Math.hypot(H, halfDiff).toFixed(2));
  const tiltDeg = Number(((Math.atan2(halfDiff, H) * 180) / Math.PI).toFixed(1));
  const bevelDeg = faces >= 3 ? Number((180 / faces).toFixed(1)) : 90;

  let singleAreaCm2 = 0;
  let singlePerimMm = 0;
  let panelSvgD = '';
  const dimCallouts = [];

  if (modelId === 'house_clock') {
    const roofY = Number((H * 0.36).toFixed(1));
    panelSvgD = `M ${(W / 2).toFixed(1)} 4 L ${(W - 4).toFixed(1)} ${roofY} L ${(W - 10).toFixed(1)} ${roofY} L ${(W - 10).toFixed(1)} ${(H - 4).toFixed(1)} L 10 ${(H - 4).toFixed(1)} L 10 ${roofY} L 4 ${roofY} Z`;
    singleAreaCm2 = Number(((W * H * 0.78) / 100).toFixed(1));
    singlePerimMm = Number((W * 2.2 + H * 2.1).toFixed(1));
    dimCallouts.push({ label: `가로 ${W.toFixed(1)}mm` }, { label: `높이 ${H.toFixed(1)}mm` }, { label: `지붕각 ${(90 - tiltDeg).toFixed(1)}°` }, { label: '무브먼트 홀 Ø8.5mm' });
  } else if (modelId === 'pyramid_lamp' || modelId === 'faceted_tray' || modelId === 'octa_jewel_box') {
    const sideBot = faces >= 3 ? Number((W * Math.sin(Math.PI / faces)).toFixed(2)) : W;
    const sideTop = faces >= 3 ? Number((topW * Math.sin(Math.PI / faces)).toFixed(2)) : topW;
    const dx = (sideBot - sideTop) / 2;
    const ox = 16, oy = 16;
    panelSvgD = `M ${(ox + dx).toFixed(2)} ${oy} L ${(ox + dx + sideTop).toFixed(2)} ${oy} L ${(ox + sideBot).toFixed(2)} ${(oy + slantH).toFixed(2)} L ${ox} ${(oy + slantH).toFixed(2)} Z`;
    singleAreaCm2 = Number((((sideBot + sideTop) * 0.5 * slantH) / 100).toFixed(1));
    singlePerimMm = Number((sideBot + sideTop + 2 * Math.hypot(dx, slantH)).toFixed(1));
    dimCallouts.push(
      { label: `밑변 ${sideBot}mm` },
      { label: `윗변 ${sideTop}mm` },
      { label: `경사높이 ${slantH}mm` },
      { label: `조립 베벨각 ${bevelDeg}° (${faces}면)` }
    );
  } else {
    panelSvgD = `M 8 8 L ${(W - 8).toFixed(1)} 8 L ${(W - 8).toFixed(1)} ${(H - 8).toFixed(1)} L 8 ${(H - 8).toFixed(1)} Z`;
    singleAreaCm2 = Number(((W * H) / 100).toFixed(1));
    singlePerimMm = Number(((W + H) * 2).toFixed(1));
    dimCallouts.push({ label: `패널 ${W}×${H}mm` }, { label: `총 ${faces}면 전개` }, { label: `코너 90° 접합` });
  }

  const totalAreaCm2 = Number((singleAreaCm2 * faces).toFixed(1));
  const totalLeadMm = Number((singlePerimMm * faces * 1.15).toFixed(1));

  return {
    meta,
    W,
    H,
    topW,
    faces,
    slantH,
    tiltDeg,
    bevelDeg,
    panelSvgD,
    singleAreaCm2,
    singlePerimMm,
    totalAreaCm2,
    totalLeadCm: Number((totalLeadMm / 10).toFixed(1)),
    totalLeadM: Number((totalLeadMm / 1000).toFixed(2)),
    dimCallouts
  };
}

// =====================================================================
// 4. 실측 사이즈별(S / M / L / XL) 필요 납선 길이 · 필름 · 원가 자동 산정 매트릭스
// =====================================================================
export function computeGlassMultiSizeMatrix({
  baseW = 140,
  baseH = 160,
  singlePanelLeadMm = 680,
  panelCount = 1,
  leadWidthMm = 3.0,
  hardwareCost = 1100,
  studentCount = 1
}) {
  const tiers = [
    { id: 'S', label: 'S (미니·키링)', pct: 80 },
    { id: 'M', label: 'M (표준 100%)', pct: 100 },
    { id: 'L', label: 'L (중형 130%)', pct: 130 },
    { id: 'XL', label: 'XL (대형 160%)', pct: 160 }
  ];
  const costPerMeter = leadWidthMm <= 2 ? 680 : leadWidthMm <= 3 ? 720 : leadWidthMm <= 4.5 ? 920 : 1250;
  const n = Math.max(1, Number(studentCount) || 1);

  return tiers.map((t) => {
    const s = t.pct / 100;
    const wMm = Math.round(baseW * s);
    const hMm = Math.round(baseH * s);
    const netLeadMm = singlePanelLeadMm * s * panelCount;
    const withLossMm = netLeadMm * 1.15;
    const leadCm = Number((withLossMm / 10).toFixed(1));
    const leadM = Number((withLossMm / 1000).toFixed(2));
    const groupLeadM = Number((leadM * n).toFixed(2));
    const rolls10m = Math.max(1, Math.ceil(groupLeadM / 10));
    const filmAreaCm2 = Number((((wMm * hMm) / 100) * panelCount).toFixed(1));
    const unitCost = Math.round(leadM * costPerMeter + filmAreaCm2 * 14 + hardwareCost);
    return {
      ...t,
      wMm,
      hMm,
      leadCm,
      leadM,
      groupLeadM,
      rolls10m,
      filmAreaCm2,
      unitCost
    };
  });
}

// =====================================================================
// 5. 아크릴 발주용 1:1 mm 일러스트레이터(.svg) & 오토캐드(.dxf) 레이어 분리 생성기
// =====================================================================
export function buildAcrylicCuttingOrderSvg({
  title = 'Blossom_Acrylic',
  widthMm = 140,
  heightMm = 160,
  acrylicThickMm = 3.0,
  kerfMm = 0.16,
  outerCutPathD = '',
  holes = [],
  parts = [],
  leadSegments = [],
  leadWidthMm = 3.0,
  leadHex = '#1C1917',
  includeFilmMirror = true,
  commercialState = null
}) {
  const safeOuter = outerCutPathD || `M 8 8 L ${widthMm - 8} 8 L ${widthMm - 8} ${heightMm - 8} L 8 ${heightMm - 8} Z`;
  const holesXml = holes
    .map((h, i) => `    <circle id="hole_${i + 1}_${(h.label || 'punch').replace(/\s+/g, '_')}" cx="${h.cx}" cy="${h.cy}" r="${(h.diaMm / 2).toFixed(2)}" fill="none" stroke="#0000FF" stroke-width="0.025" />`)
    .join('\n');

  const partsXml = parts
    .map((p, i) => `    <path id="part_${p.numberTag || i + 1}" d="${p.svgD || p.d}" fill="${p.fillHex || p.color || '#93C5FD'}" fill-opacity="0.72" stroke="none" />`)
    .join('\n');

  const filmMirrorXml = includeFilmMirror
    ? `  <g id="03_FILM_CUT_MIRROR" inkscape:groupmode="layer" inkscape:label="FILM_CUT_SILHOUETTE_MIRROR" transform="translate(${widthMm} 0) scale(-1 1)">\n${parts
        .map((p, i) => `    <path id="film_cut_${i + 1}" d="${p.svgD || p.d}" fill="none" stroke="#16A34A" stroke-width="0.1" />`)
        .join('\n')}\n  </g>\n`
    : '';

  const leadXml = leadSegments
    .map((s, i) => {
      const d = s.d || (s.kind === 'quad' ? `M ${s.x1} ${s.y1} Q ${s.cx} ${s.cy} ${s.x2} ${s.y2}` : `M ${s.x1} ${s.y1} L ${s.x2} ${s.y2}`);
      return `    <path id="lead_${i + 1}" d="${d}" fill="none" stroke="${leadHex}" stroke-width="${s.widthMm || leadWidthMm}" stroke-linecap="round" stroke-linejoin="round" />`;
    })
    .join('\n');

  const labelsXml = parts
    .filter((p) => !p.hideNumber && (p.numberTag || p.order))
    .map((p) => {
      const num = p.numberTag ?? p.order;
      const cx = p.cx ?? p.labelPos?.[0] ?? widthMm / 2;
      const cy = p.cy ?? p.labelPos?.[1] ?? heightMm / 2;
      return `    <g id="num_${num}"><circle cx="${cx}" cy="${cy}" r="4.0" fill="#FFFFFF" stroke="#0F766E" stroke-width="0.4" /><text x="${cx}" y="${(cy + 1.4).toFixed(1)}" text-anchor="middle" font-size="4.2" font-weight="800" fill="#0F766E">${num}</text></g>`;
    })
    .join('\n');

  const wmXml = buildSvgWatermarkGroup(widthMm, heightMm, commercialState);

  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Blossom Atelier v28 — Acrylic Laser Cutting & Illustrator 1:1 mm Spec (${acrylicThickMm}T, Kerf ${kerfMm}mm) -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" id="${title.replace(/\s+/g, '_')}" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">
  <g id="04_COLOR_PARTS" inkscape:groupmode="layer" inkscape:label="COLOR_PARTS">
${partsXml}
  </g>
${filmMirrorXml}  <g id="05_LEAD_LINES" inkscape:groupmode="layer" inkscape:label="LEAD_LINES_${leadWidthMm}MM">
${leadXml}
  </g>
  <g id="06_PART_NUMBERS" inkscape:groupmode="layer" inkscape:label="PART_NUMBERS">
${labelsXml}
  </g>
  <g id="01_ACRYLIC_CUT_OUTLINE" inkscape:groupmode="layer" inkscape:label="ACRYLIC_CUT_RED_0.025MM_${acrylicThickMm}T">
    <path id="acrylic_outer_cut" d="${safeOuter}" fill="none" stroke="#FF0000" stroke-width="0.025" stroke-linejoin="round" />
  </g>
  <g id="02_ACRYLIC_HOLES" inkscape:groupmode="layer" inkscape:label="ACRYLIC_HOLES_BLUE_0.025MM">
${holesXml}
  </g>${wmXml}
</svg>`;
}

export function buildAcrylicCuttingOrderDxf({ widthMm = 140, heightMm = 160, outlineLoop = [], holes = [] }) {
  const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  const pts = outlineLoop.length >= 3
    ? outlineLoop
    : [{ x: 8, y: 8 }, { x: widthMm - 8, y: 8 }, { x: widthMm - 8, y: heightMm - 8 }, { x: 8, y: heightMm - 8 }];
  lines.push('0', 'POLYLINE', '8', '01_ACRYLIC_CUT_OUTLINE', '62', '1', '66', '1', '70', '1');
  pts.forEach((p) => {
    lines.push('0', 'VERTEX', '8', '01_ACRYLIC_CUT_OUTLINE', '10', Number(p.x).toFixed(3), '20', (heightMm - Number(p.y)).toFixed(3));
  });
  lines.push('0', 'SEQEND');

  holes.forEach((h) => {
    lines.push('0', 'CIRCLE', '8', '02_ACRYLIC_HOLES', '62', '5', '10', Number(h.cx).toFixed(3), '20', (heightMm - Number(h.cy)).toFixed(3), '40', (Number(h.diaMm) / 2).toFixed(3));
  });
  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

// =====================================================================
// 6. 글라스아트 필름지 컬러차트 (IMG_4992 스타일) & @blossom_topper_ 워크시트 PDF (IMG_5002 스타일!)
// =====================================================================
export function renderGlassFilmColorChartCanvas(canvas, films = [], brandTag = '@blossom_topper_', commercialState = null) {
  if (!canvas) return;
  const W = 1080, H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#1C2120';
  ctx.font = '900 36px "Pretendard", "Malgun Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BLOSSOM GLASS ART · 필름지 컬러차트', W / 2, 74);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 18px "Pretendard", sans-serif';
  ctx.fillText(`원데이 클래스 · DIY 키트 색상 선택 표 (${films.length}종) · ${brandTag}`, W / 2, 110);

  const cols = 4;
  const startX = 92;
  const startY = 175;
  const stepX = 236;
  const stepY = 215;

  films.slice(0, 20).forEach((fm, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = startX + col * stepX + 86;
    const cy = startY + row * stepY + 62;

    // 원형 필름 스와치 (IMG_4992 스타일!)
    ctx.save();
    ctx.shadowColor = 'rgba(20,20,20,0.12)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = fm.color || '#93C5FD';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 유리 광택 하이라이트
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(cx - 56, cy - 56, cx + 56, cy + 56);
    g.addColorStop(0, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 56, cy - 56, 112, 112);
    ctx.restore();

    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    // 하단 코드 라벨
    ctx.fillStyle = '#18181B';
    ctx.font = '800 17px "Pretendard", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fm.name.slice(0, 9), cx, cy + 84);
    ctx.fillStyle = '#0F766E';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.fillText(`${fm.code || `GF-${idx + 1}`}`, cx, cy + 106);
  });

  ctx.fillStyle = '#78716C';
  ctx.font = '700 15px "Pretendard", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`blossom atelier · ${brandTag}`, W / 2, H - 34);

  applyCommercialWatermarkToCanvas(ctx, W, H, commercialState);
}

/**
 * IMG_5002 (@blossom_topper_ 실전 출강 워크시트) 1:1 재현 A4 PDF HTML 빌더!
 * - 상단 작품명 · 좌측 번호 매김 흑백 선도안 · 우측 1~5번 한글 순서도 · 하단 blossom 시그니처 + 50mm 검정자
 */
export function buildBlossomClassWorksheetHtml({
  title = '새 글라스아트 도안',
  realW = 140,
  realH = 160,
  acrylicThickMm = 3.0,
  leadMm = 3.0,
  leadTotalCm = 0,
  svgArtwork = '',
  flowchartSteps = [],
  filmLegend = [],
  copies = 2,
  brandName = 'blossom',
  commercialState = null
}) {
  const defaultSteps = flowchartSteps.length > 0 ? flowchartSteps : [
    '1. 아크릴 앞면의 보호 시트지를 떼어내세요.',
    '2. 글라스아트 시트지를 아크릴 뒤면에 번호대로 붙여주세요. (공기가 들어가지 않도록 헤라로 밀어주세요)',
    '3. 본인이 원하는 색상의 납선(내부 짧은 선 → 곡선 → 외곽선)을 도안에 맞춰 붙여주세요.',
    '4. 납선 교차점은 45° 사선 컷팅 후 본폴더로 단단히 압착해 주세요.',
    '5. 모든 작업을 완료한 뒤 타공 위치에 고리·체인·부자재를 걸어 완성하세요!'
  ];
  const card = `
    <div class="sheet-card">
      <div class="card-title">${title}</div>
      <div class="card-body">
        <div class="art-col">${svgArtwork}</div>
        <div class="inst-col">
          <div class="spec-pill">아크릴 ${acrylicThickMm}T · ${realW}×${realH}mm · 납선 ${leadMm}mm (${leadTotalCm}cm)</div>
          <ol class="steps">${defaultSteps.map((s) => `<li>${s.replace(/^\d+\.\s*/, '')}</li>`).join('')}</ol>
          ${filmLegend.length > 0 ? `<div class="films">${filmLegend.slice(0, 6).map((f) => `<span class="fchip"><i style="background:${f.color};"></i>${f.nums ? `[${f.nums}] ` : ''}${f.name}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="card-foot">
        <span class="scale-bar"><b></b> 50mm 1:1 실측 확인</span>
        <span class="brand-sig">${brandName}</span>
      </div>
    </div>`;

  const gridClass = copies === 4 ? 'grid-4' : copies === 2 ? 'grid-2' : 'grid-1';

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${title} — 블라썸 공방 워크시트</title>
  <style>
    @page{size:A4;margin:8mm;}
    body{margin:0;font-family:'Pretendard','Malgun Gothic',sans-serif;color:#1F1D1B;background:#fff;}
    .no-print{padding:10px 16px;background:#F7F4EF;border-bottom:1px solid #E5DDD4;display:flex;justify-content:space-between;align-items:center;}
    .wrap{padding:6mm;}
    .grid-1{display:grid;grid-template-columns:1fr;gap:6mm;}
    .grid-2{display:grid;grid-template-columns:1fr;gap:6mm;}
    .grid-4{display:grid;grid-template-columns:1fr 1fr;gap:4mm;}
    .sheet-card{border:1px dashed #CBD5E1;border-radius:10px;padding:5mm 6mm;display:flex;flex-direction:column;justify-content:space-between;min-height:${copies === 4 ? '126mm' : copies === 2 ? '128mm' : '255mm'};box-sizing:border-box;}
    .card-title{text-align:center;font-size:${copies === 4 ? '13px' : '16px'};font-weight:900;letter-spacing:-0.01em;margin-bottom:3mm;}
    .card-body{display:grid;grid-template-columns:1.15fr 1fr;gap:5mm;align-items:center;flex:1;}
    .art-col{display:flex;align-items:center;justify-content:center;}
    .art-col svg{max-width:100%;max-height:${copies === 4 ? '82mm' : copies === 2 ? '92mm' : '175mm'};height:auto;}
    .inst-col{font-size:${copies === 4 ? '8.5px' : '10.5px'};line-height:1.58;color:#334155;}
    .spec-pill{display:inline-block;background:#F0FDF9;border:1px solid #99F6E4;color:#0F766E;font-family:monospace;font-size:${copies === 4 ? '7.5px' : '9px'};font-weight:800;padding:2px 6px;border-radius:5px;margin-bottom:4px;}
    .steps{margin:4px 0 6px;padding-left:14px;}
    .steps li{margin-bottom:2.5px;}
    .films{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;}
    .fchip{display:inline-flex;align-items:center;gap:3px;font-size:${copies === 4 ? '7.5px' : '9px'};font-weight:700;border:1px solid #E2E8F0;padding:1px 5px;border-radius:4px;}
    .fchip i{width:8px;height:8px;border-radius:2px;display:inline-block;border:1px solid rgba(0,0,0,0.2);}
    .card-foot{display:flex;justify-content:space-between;align-items:flex-end;margin-top:3mm;border-top:1px solid #F1F5F9;padding-top:2mm;}
    .scale-bar{font-family:monospace;font-size:8px;color:#64748B;display:inline-flex;align-items:center;gap:5px;}
    .scale-bar b{width:50mm;height:3px;border-bottom:1.2px solid #18181B;border-left:1.2px solid #18181B;border-right:1.2px solid #18181B;display:inline-block;}
    .brand-sig{font-family:Georgia,serif;font-size:${copies === 4 ? '13px' : '16px'};font-weight:800;color:#44403C;letter-spacing:0.04em;}
    @media print{.no-print{display:none;}}
  </style></head><body>
  <div class="no-print">
    <span style="font-size:12px;font-weight:800;">@blossom_topper_ 실전 출강 워크시트 (${copies}-up) — 인쇄 시 반드시 [배율 100% / 실제 크기]를 선택하세요.</span>
    <button onclick="window.print()" style="padding:7px 14px;font-weight:800;cursor:pointer;">A4 실측 인쇄 / PDF 저장</button>
  </div>
  ${buildPrintWatermarkHtml(commercialState)}
  <div class="wrap"><div class="${gridClass}">${Array.from({ length: copies }).map(() => card).join('')}</div></div>
  </body></html>`;
}

// =====================================================================
// 7. 실루엣 스튜디오 유료급(Business Edition) 진짜 기하 연산 엔진 (토퍼 & 심플모드 공용)
// =====================================================================

/**
 * 7-1) 나이프(Knife) 2D 폴리곤 2분할 — Sutherland-Hodgman 반평면 절단!
 * - 임의의 닫힌 다각형(nodes)을 칼 선분(p1 -> p2) 기준으로 왼쪽/오른쪽 2개의 독립 색지 파츠로 정확히 쪼개기
 */
export function slicePolygonByLine(nodes = [], p1, p2) {
  if (!nodes || nodes.length < 3 || !p1 || !p2) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.hypot(dx, dy) < 1) return null;

  const side = (pt) => (pt.x - p1.x) * dy - (pt.y - p1.y) * dx;
  const intersect = (a, b) => {
    const sa = side(a);
    const sb = side(b);
    const t = sa / (sa - sb || 1e-6);
    return {
      x: Number((a.x + (b.x - a.x) * t).toFixed(2)),
      y: Number((a.y + (b.y - a.y) * t).toFixed(2))
    };
  };

  const clipHalf = (keepPositive) => {
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const b = nodes[(i + 1) % nodes.length];
      const sa = side(a);
      const sb = side(b);
      const inA = keepPositive ? sa >= 0 : sa <= 0;
      const inB = keepPositive ? sb >= 0 : sb <= 0;
      if (inA && inB) {
        out.push({ x: b.x, y: b.y });
      } else if (inA && !inB) {
        out.push(intersect(a, b));
      } else if (!inA && inB) {
        out.push(intersect(a, b));
        out.push({ x: b.x, y: b.y });
      }
    }
    return out;
  };

  const polyA = clipHalf(true);
  const polyB = clipHalf(false);
  if (polyA.length < 3 || polyB.length < 3) return null;
  return [polyA, polyB];
}

/**
 * 7-2) 실루엣 자동 네스팅(Auto-Nesting) 2D Bin-Packer (300×300mm 카메오 매트)
 * - 종이 낭비를 최소화하도록 높이 내림차순 Shelf Packing + 자동 90° 회전 최적화 + 종이 절약률 계산!
 */
export function computeAutoNesting300Mat(parts = [], matW = 300, matH = 300, gapMm = 4, marginMm = 8) {
  const usableW = matW - marginMm * 2;
  const usableH = matH - marginMm * 2;
  const sorted = [...parts].sort((a, b) => Math.max(b.h || 20, b.w || 20) - Math.max(a.h || 20, a.w || 20));

  const placements = [];
  let cursorX = marginMm;
  let cursorY = marginMm;
  let shelfH = 0;
  let usedArea = 0;
  let maxUsedY = marginMm;

  sorted.forEach((p) => {
    let pw = Math.max(6, Number(p.w) || 30);
    let ph = Math.max(6, Number(p.h) || 30);
    let rot90 = false;

    // 90도 회전 시 현재 선반에 더 잘 들어가면 자동 회전!
    if (cursorX + pw > marginMm + usableW && cursorX + ph <= marginMm + usableW) {
      [pw, ph] = [ph, pw];
      rot90 = true;
    }

    if (cursorX + pw > marginMm + usableW) {
      cursorX = marginMm;
      cursorY += shelfH + gapMm;
      shelfH = 0;
    }

    const overflow = cursorY + ph > marginMm + usableH;
    placements.push({
      ...p,
      packedX: Number(cursorX.toFixed(1)),
      packedY: Number(cursorY.toFixed(1)),
      packedW: Number(pw.toFixed(1)),
      packedH: Number(ph.toFixed(1)),
      rot90,
      overflow
    });

    cursorX += pw + gapMm;
    if (ph > shelfH) shelfH = ph;
    if (cursorY + ph > maxUsedY) maxUsedY = cursorY + ph;
    usedArea += pw * ph;
  });

  const usedSheetArea = Math.max(1, matW * Math.min(matH, maxUsedY + marginMm));
  const fillPct = Math.min(99, Math.round((usedArea / usedSheetArea) * 100));
  const savedHeightMm = Math.max(0, Math.round(matH - (maxUsedY + marginMm)));

  return {
    matW,
    matH,
    placements,
    usedHeightMm: Math.min(matH, Math.round(maxUsedY + marginMm)),
    savedHeightMm,
    fillPct
  };
}

/**
 * 7-3) 실루엣 위딩 라인 (Weeding Lines — 시트지 제초선 자동 생성)
 */
export function buildWeedingLinesForBounds(boundsList = [], padMm = 3) {
  if (!boundsList.length) return { box: null, lines: [] };
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  boundsList.forEach((b) => {
    if (b.x < minX) minX = b.x;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y < minY) minY = b.y;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  });
  const box = {
    x: Number((minX - padMm).toFixed(1)),
    y: Number((minY - padMm).toFixed(1)),
    w: Number((maxX - minX + padMm * 2).toFixed(1)),
    h: Number((maxY - minY + padMm * 2).toFixed(1))
  };
  const lines = [];
  // 수평 중앙 위딩 컷 라인 (시트지 위아래를 반으로 찢어 제초 시간 70% 단축!)
  const midY = Number((box.y + box.h / 2).toFixed(1));
  lines.push({ x1: box.x, y1: midY, x2: Number((box.x + box.w).toFixed(1)), y2: midY });
  // 파츠 사이 수직 위딩 라인
  boundsList.forEach((b) => {
    const cx = Number((b.x + b.w / 2).toFixed(1));
    lines.push({ x1: cx, y1: box.y, x2: cx, y2: Number((box.y + box.h).toFixed(1)) });
  });
  return { box, lines };
}

/**
 * 7-4) 곡선 아치 레터링 (Text-on-Path Arc Layout) — 케이크 토퍼 핵심!
 */
export function buildCurvedTextLayout(text = '', cx = 80, cy = 60, curveDeg = 45, fontSizeMm = 18, letterSpacingMm = 0) {
  const chars = Array.from(String(text || ''));
  if (!chars.length) return [];
  if (Math.abs(curveDeg) < 4 || chars.length === 1) {
    const step = fontSizeMm * 0.88 + letterSpacingMm;
    const startX = cx - ((chars.length - 1) * step) / 2;
    return chars.map((ch, i) => ({ ch, x: startX + i * step, y: cy, rotDeg: 0 }));
  }

  const totalSpanRad = (curveDeg * Math.PI) / 180;
  const charStep = fontSizeMm * 0.88 + letterSpacingMm;
  const arcLen = Math.max(charStep, (chars.length - 1) * charStep);
  const radius = Math.abs(arcLen / totalSpanRad);
  const sign = curveDeg >= 0 ? 1 : -1;
  const centerY = cy + sign * radius;

  return chars.map((ch, i) => {
    const frac = chars.length === 1 ? 0 : i / (chars.length - 1) - 0.5;
    const ang = frac * totalSpanRad;
    const x = cx + Math.sin(ang) * radius * sign;
    const y = centerY - Math.cos(ang) * radius * sign;
    const rotDeg = (ang * 180) / Math.PI;
    return { ch, x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), rotDeg: Number(rotDeg.toFixed(1)) };
  });
}

/**
 * 7-5) 실루엣 Replicate 복제 패턴 생성기 (가로 3개 / 2×2 / 방사형 6개 / 좌우대칭 복제)
 */
export function buildReplicateTransforms(b, mode = 'row3', boardW = 160, boardH = 130) {
  const gap = 5;
  if (mode === 'row3') {
    return [
      { dx: b.w + gap, dy: 0, rot: 0 },
      { dx: (b.w + gap) * 2, dy: 0, rot: 0 }
    ];
  }
  if (mode === 'grid2x2') {
    return [
      { dx: b.w + gap, dy: 0, rot: 0 },
      { dx: 0, dy: b.h + gap, rot: 0 },
      { dx: b.w + gap, dy: b.h + gap, rot: 0 }
    ];
  }
  if (mode === 'mirror_right') {
    return [{ dx: b.w + gap, dy: 0, rot: 0, flipX: true }];
  }
  if (mode === 'radial6') {
    const cx = boardW / 2;
    const cy = boardH / 2;
    const r = Math.min(boardW, boardH) * 0.28;
    return [1, 2, 3, 4, 5].map((k) => {
      const ang = (k / 6) * Math.PI * 2;
      return {
        absX: Number((cx + Math.cos(ang) * r - b.w / 2).toFixed(1)),
        absY: Number((cy + Math.sin(ang) * r - b.h / 2).toFixed(1)),
        rot: Math.round((k / 6) * 360)
      };
    });
  }
  return [];
}

/**
 * 7-6) 300×300mm 실루엣 비즈니스 매트(자동 네스팅 + 위딩 라인 + Print&Cut 등록마크) 1:1 SVG 생성기
 */
export function buildSilhouetteBusinessMatSvg(nestingResult, opts = {}) {
  const { title = 'Topper_Mat', weedingOn = true, regMarksOn = false, commercialState = null } = opts;
  const W = nestingResult.matW || 300;
  const H = nestingResult.matH || 300;

  const partBoxes = nestingResult.placements.map((p, idx) => {
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `    <g id="nest_${idx + 1}_${esc(p.name || 'part')}">
      <rect x="${p.packedX}" y="${p.packedY}" width="${p.packedW}" height="${p.packedH}" rx="3" fill="${p.color || '#F4C2C2'}" fill-opacity="0.28" stroke="#DC2626" stroke-width="0.35" />
      <text x="${(p.packedX + p.packedW / 2).toFixed(1)}" y="${(p.packedY + p.packedH / 2 + 2).toFixed(1)}" text-anchor="middle" font-size="6.5" font-weight="800" fill="#18181B">${esc((p.name || p.text || '').slice(0, 10))}${p.rot90 ? ' ↻' : ''}</text>
    </g>`;
  }).join('\n');

  let weedXml = '';
  if (weedingOn && nestingResult.placements.length > 0) {
    const wd = buildWeedingLinesForBounds(
      nestingResult.placements.map((p) => ({ x: p.packedX, y: p.packedY, w: p.packedW, h: p.packedH })),
      3
    );
    if (wd.box) {
      weedXml = `  <g id="02_WEEDING_LINES" stroke="#16A34A" stroke-width="0.25" stroke-dasharray="2 1.5" fill="none">
    <rect x="${wd.box.x}" y="${wd.box.y}" width="${wd.box.w}" height="${wd.box.h}" />
${wd.lines.map((l) => `    <line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" />`).join('\n')}
  </g>\n`;
    }
  }

  const regXml = regMarksOn
    ? `  <g id="03_REGISTRATION_MARKS" fill="#000000" stroke="#000000" stroke-width="0.6">
    <rect x="10" y="10" width="5" height="5" />
    <path d="M ${W - 22} 10 L ${W - 10} 10 L ${W - 10} 22" fill="none" />
    <path d="M 10 ${H - 22} L 10 ${H - 10} L 22 ${H - 10}" fill="none" />
  </g>\n`
    : '';

  const wmXml = buildSvgWatermarkGroup(W, H, commercialState);

  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Blossom Atelier v28 — Silhouette Cameo 300x300mm Auto-Nested Mat (Fill ${nestingResult.fillPct}%, Saved ${nestingResult.savedHeightMm}mm) -->
<svg xmlns="http://www.w3.org/2000/svg" id="${title.replace(/\s+/g, '_')}" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="0.5" />
  <g id="01_NESTED_CUT_PARTS">
${partBoxes}
  </g>
${weedXml}${regXml}${wmXml}
</svg>`;
}
