// src/components/BlossomGlassArtEngine.js
// Blossom Atelier — 리얼 글라스아트 올인원 핵심 엔진 (가짜 3D·어설픈 목업 100% 제거)
import {
  GLASS_DEFAULT_FILMS,
  GLASS_LEADLINE_COLORS,
  GLASS_LEADLINE_SPECS
} from './BlossomCraftSpecs';
import { computePolygonOffset } from './BlossomPrecisionVectorKernel';
import {
  analyzeGlassCraftQC,
  mirrorPoly,
  paintMetallicLeadline,
  paintRealisticGlassCell,
  pointInPoly,
  polyAreaMm2,
  polyBounds,
  polyCentroid,
  polyPerimeterMm,
  splitPolygonWithLine
} from './BlossomGlassVectorEngine';
import {
  buildGlassMasterOrderDxf as buildDxfCore,
  buildGlassMasterOrderSvg as buildSvgCore
} from './BlossomGlassExportEngine';

export {
  analyzeGlassCraftQC,
  pointInPoly,
  polyAreaMm2,
  polyBounds,
  polyCentroid,
  polyPerimeterMm,
  splitPolygonWithLine
};

export const GLASS_FORM_PRESETS = [
  { id: 'blank_a4', label: 'A4 백지(210×297)', panels: 1, w: 210, h: 297, desc: '자유 백지 A4 (210×297mm)' },
  { id: 'diecut', label: '도안 누끼 컷', panels: 1, w: 160, h: 166, desc: '그린 도안 실루엣 그대로 아크릴 커팅 (+여유)' },
  { id: 'circle_150', label: '원형 Ø150', panels: 1, w: 150, h: 150, desc: '썬캐처 표준 Ø150mm 원형 투명 아크릴' },
  { id: 'arch_140', label: '아치 135×175', panels: 1, w: 135, h: 175, desc: '아치형 썬캐처 · 테이블 오브제' },
  { id: 'mirror_arch', label: '아치 거울', panels: 1, w: 144, h: 186, isMirror: true, desc: '중앙 은경 거울 + 테두리 스테인드글라스' },
  { id: 'lamp_6', label: '6각 등갓(6면)', panels: 6, w: 112, h: 152, topW: 48, botW: 102, desc: '6각 펜던트 등갓 (1면 설계 → 6면 자동 전개도)' },
  { id: 'lantern_4', label: '4면 무드등', panels: 4, w: 108, h: 150, desc: '사각 4면 LED 우드 무드등 (4면 전개도)' },
  { id: 'tissue_5', label: '티슈케이스(5면)', panels: 5, w: 136, h: 136, desc: '정사각 아크릴 5면 티슈케이스 + 인출구' }
];

export const LIGHTBOX_KELVIN_PRESETS = [
  { id: 'k2700', label: '2700K 전구색', tint: '#FFE4A3', bgHex: '#181410' },
  { id: 'k4000', label: '4000K 중백색', tint: '#FFF5DB', bgHex: '#14161A' },
  { id: 'k5500', label: '5500K 자연광', tint: '#FFFFFF', bgHex: '#12151B' },
  { id: 'k6500', label: '6500K 검수광', tint: '#E6F4FF', bgHex: '#0D131D' }
];

export function buildFrameOutlinePoly(formId, w, h, topW = 48, botW = 102) {
  const cx = w / 2;
  const cy = h / 2;
  if (formId === 'circle_150') {
    const r = Math.min(w, h) / 2 - 4;
    return Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return { x: Number((cx + Math.cos(a) * r).toFixed(2)), y: Number((cy + Math.sin(a) * r).toFixed(2)) };
    });
  }
  if (formId === 'arch_140' || formId === 'mirror_arch') {
    const m = 6;
    const rx = (w - m * 2) / 2;
    const archCy = m + rx;
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + (i / 24) * Math.PI;
      pts.push({ x: Number((cx + Math.cos(a) * rx).toFixed(2)), y: Number((archCy + Math.sin(a) * rx).toFixed(2)) });
    }
    pts.push({ x: Number((w - m).toFixed(2)), y: Number((h - m).toFixed(2)) });
    pts.push({ x: Number(m.toFixed(2)), y: Number((h - m).toFixed(2)) });
    return pts;
  }
  if (formId === 'lamp_6') {
    const mY = 8;
    const tw = Math.min(w - 16, topW || 48);
    const bw = Math.min(w - 10, botW || 102);
    return [
      { x: Number((cx - tw / 2).toFixed(2)), y: mY },
      { x: Number((cx + tw / 2).toFixed(2)), y: mY },
      { x: Number((cx + bw / 2).toFixed(2)), y: h - mY },
      { x: Number((cx - bw / 2).toFixed(2)), y: h - mY }
    ];
  }
  if (formId === 'lantern_4' || formId === 'tissue_5') {
    const m = 8;
    return [{ x: m, y: m }, { x: w - m, y: m }, { x: w - m, y: h - m }, { x: m, y: h - m }];
  }
  return [];
}

export function computeAcrylicCutOutline(doc) {
  const formId = doc.formId || 'diecut';
  const w = doc.boardW || 210;
  const h = doc.boardH || 297;
  const offsetMm = Math.max(0, Math.min(8, Number(doc.acrylicMarginMm ?? 3.5)));

  if (formId !== 'diecut' && formId !== 'blank_a4') {
    return buildFrameOutlinePoly(formId, w, h, doc.topW, doc.botW);
  }

  const polys = (doc.cells || [])
    .filter((c) => !c.hidden && Array.isArray(c.points) && c.points.length >= 3)
    .map((c) => c.points);

  if (polys.length === 0) {
    if (formId === 'blank_a4') return [];
    return [{ x: 12, y: 12 }, { x: w - 12, y: 12 }, { x: w - 12, y: h - 12 }, { x: 12, y: h - 12 }];
  }

  const loops = computePolygonOffset(polys, offsetMm);
  if (loops && loops.length > 0 && loops[0].length >= 3) return loops[0];
  const bb = polyBounds(polys.flat());
  return [
    { x: Math.max(2, bb.minX - offsetMm), y: Math.max(2, bb.minY - offsetMm) },
    { x: Math.min(w - 2, bb.maxX + offsetMm), y: Math.max(2, bb.minY - offsetMm) },
    { x: Math.min(w - 2, bb.maxX + offsetMm), y: Math.min(h - 2, bb.maxY + offsetMm) },
    { x: Math.max(2, bb.minX - offsetMm), y: Math.min(h - 2, bb.maxY + offsetMm) }
  ];
}

function makeCell(idx, name, filmId, points, extra = {}) {
  return {
    id: `cell_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    num: idx,
    name,
    filmId,
    points: points.map((p) => ({ x: Number(p[0].toFixed(2)), y: Number(p[1].toFixed(2)) })),
    isMirror: Boolean(extra.isMirror),
    locked: false,
    hidden: false
  };
}

function mirrorPtsX(pts, axisX) {
  return pts.map(([x, y]) => [axisX * 2 - x, y]).reverse();
}

export const GLASS_MASTER_DESIGNS = [
  {
    id: 'master_butterfly_diecut',
    label: '모르포 나비 (누끼컷)',
    category: '누끼 썬캐처',
    desc: '날개 외곽 그대로 아크릴 누끼 커팅 · 18분할 대칭 스테인드글라스',
    buildDoc: () => {
      const cx = 80;
      const rightCells = [
        ['상단 날개 팁', 'gf_cobalt_blue', [[102, 22], [134, 18], [146, 36], [138, 56], [116, 52]]],
        ['상단 날개 코어', 'gf_sky_clear', [[85, 48], [102, 22], [116, 52], [106, 74], [85, 68]]],
        ['상단 외측 포인트', 'gf_mint_water', [[116, 52], [138, 56], [132, 78], [106, 74]]],
        ['날개 앰버 보석', 'gf_amber_honey', [[85, 68], [106, 74], [100, 90], [85, 84]]],
        ['하단 날개 상부', 'gf_lavender_opal', [[85, 84], [100, 90], [126, 94], [120, 118], [96, 110], [85, 102]]],
        ['하단 날개 끝단', 'gf_rose_pink', [[96, 110], [120, 118], [112, 138], [94, 132]]],
        ['하단 날개 안쪽', 'gf_sky_clear', [[85, 102], [96, 110], [94, 132], [85, 122]]],
        ['윗날개 테두리', 'gf_frost_clear', [[85, 48], [92, 32], [102, 22]]]
      ];
      const cells = [];
      let n = 1;
      cells.push(makeCell(n++, '나비 상체', 'gf_midnight_navy', [[76, 40], [80, 34], [84, 40], [85, 68], [75, 68]]));
      cells.push(makeCell(n++, '나비 하체', 'gf_cocoa_brown', [[75, 68], [85, 68], [85, 118], [80, 126], [75, 118]]));
      rightCells.forEach(([nm, fid, pts]) => {
        cells.push(makeCell(n++, `우측 ${nm}`, fid, pts));
        cells.push(makeCell(n++, `좌측 ${nm}`, fid, mirrorPtsX(pts, cx)));
      });
      return {
        title: '모르포 나비 누끼 썬캐처',
        formId: 'diecut',
        boardW: 160,
        boardH: 156,
        acrylicMarginMm: 3.5,
        leadMm: 3.0,
        leadColorId: 'bright_gold',
        cells,
        extraLines: [
          { id: 'ant_l', points: [{ x: 78, y: 36 }, { x: 70, y: 22 }, { x: 64, y: 18 }] },
          { id: 'ant_r', points: [{ x: 82, y: 36 }, { x: 90, y: 22 }, { x: 96, y: 18 }] }
        ],
        holes: [{ id: 'h1', x: 80, y: 24, diaMm: 3.5 }]
      };
    }
  },
  {
    id: 'master_tulip_arch',
    label: '보태니컬 튤립 아치',
    category: '아치 썬캐처',
    desc: '아치 135×175mm 전면 17분할 · 튤립 겹꽃잎 + 곡선 잎맥 + 하늘 스테인드',
    buildDoc: () => ({
      title: '보태니컬 튤립 아치 썬캐처',
      formId: 'arch_140',
      boardW: 135,
      boardH: 175,
      acrylicMarginMm: 0,
      leadMm: 3.0,
      leadColorId: 'satin_brass',
      cells: [
        makeCell(1, '아치 상단 좌', 'gf_sky_clear', [[12, 68], [16, 42], [32, 22], [54, 12], [67.5, 10], [67.5, 36], [42, 48], [26, 68]]),
        makeCell(2, '아치 상단 우', 'gf_sky_clear', [[67.5, 10], [81, 12], [103, 22], [119, 42], [123, 68], [109, 68], [93, 48], [67.5, 36]]),
        makeCell(3, '하늘 햇살 좌', 'gf_butter_yellow', [[26, 68], [42, 48], [67.5, 36], [56, 56], [44, 72]]),
        makeCell(4, '하늘 햇살 우', 'gf_butter_yellow', [[67.5, 36], [93, 48], [109, 68], [91, 72], [79, 56]]),
        makeCell(5, '튤립 중앙 꽃잎', 'gf_crimson_red', [[56, 56], [67.5, 36], [79, 56], [76, 86], [67.5, 92], [59, 86]]),
        makeCell(6, '튤립 좌측 겉잎', 'gf_rose_pink', [[44, 72], [50, 50], [56, 56], [59, 86], [52, 92], [44, 84]]),
        makeCell(7, '튤립 우측 겉잎', 'gf_rose_pink', [[79, 56], [85, 50], [91, 72], [91, 84], [83, 92], [76, 86]]),
        makeCell(8, '튤립 꽃받침 좌', 'gf_coral_cheek', [[52, 92], [59, 86], [67.5, 92], [67.5, 104], [56, 100]]),
        makeCell(9, '튤립 꽃받침 우', 'gf_coral_cheek', [[67.5, 92], [76, 86], [83, 92], [79, 100], [67.5, 104]]),
        makeCell(10, '측면 배경 좌', 'gf_frost_clear', [[12, 68], [26, 68], [44, 72], [44, 84], [52, 92], [38, 118], [12, 118]]),
        makeCell(11, '측면 배경 우', 'gf_frost_clear', [[109, 68], [123, 68], [123, 118], [97, 118], [83, 92], [91, 84], [91, 72]]),
        makeCell(12, '큰 잎사귀 좌', 'gf_sage_marble', [[20, 165], [26, 134], [38, 118], [56, 100], [63, 128], [52, 165]]),
        makeCell(13, '큰 잎사귀 우', 'gf_sage_marble', [[72, 128], [79, 100], [97, 118], [109, 134], [115, 165], [83, 165]]),
        makeCell(14, '줄기 중앙', 'gf_mint_water', [[63, 104], [72, 104], [73, 165], [62, 165]]),
        makeCell(15, '하단 여백 좌', 'gf_frost_clear', [[12, 118], [38, 118], [26, 134], [20, 165], [12, 165]]),
        makeCell(16, '하단 여백 우', 'gf_frost_clear', [[97, 118], [123, 118], [123, 165], [115, 165], [109, 134]]),
        makeCell(17, '줄기 옆 포인트', 'gf_mint_water', [[52, 165], [63, 128], [62, 165]])
      ],
      extraLines: [],
      holes: [{ id: 'h1', x: 67.5, y: 18, diaMm: 3.5 }]
    })
  },
  {
    id: 'master_monstera_diecut',
    label: '몬스테라 리프 (누끼컷)',
    category: '누끼 모빌',
    desc: '몬스테라 잎 외곽 그대로 아크릴 재단 · 12분할 엽맥 스테인드글라스',
    buildDoc: () => ({
      title: '티파니 몬스테라 누끼 모빌',
      formId: 'diecut',
      boardW: 150,
      boardH: 166,
      acrylicMarginMm: 3.5,
      leadMm: 3.0,
      leadColorId: 'bright_gold',
      cells: [
        makeCell(1, '상단 좌 잎맥', 'gf_sage_marble', [[75, 16], [52, 26], [34, 44], [52, 54], [75, 48]]),
        makeCell(2, '상단 우 잎맥', 'gf_mint_water', [[75, 16], [98, 26], [116, 44], [98, 54], [75, 48]]),
        makeCell(3, '중상 좌 잎갈래', 'gf_mint_water', [[75, 48], [52, 54], [24, 58], [22, 78], [54, 78], [75, 74]]),
        makeCell(4, '중상 우 잎갈래', 'gf_sage_marble', [[75, 48], [98, 54], [126, 58], [128, 78], [96, 78], [75, 74]]),
        makeCell(5, '중하 좌 잎갈래', 'gf_sage_marble', [[75, 74], [54, 78], [24, 92], [30, 112], [58, 106], [75, 102]]),
        makeCell(6, '중하 우 잎갈래', 'gf_mint_water', [[75, 74], [96, 78], [126, 92], [120, 112], [92, 106], [75, 102]]),
        makeCell(7, '하단 좌 잎볼', 'gf_mint_water', [[75, 102], [58, 106], [38, 122], [50, 138], [75, 128]]),
        makeCell(8, '하단 우 잎볼', 'gf_sage_marble', [[75, 102], [92, 106], [112, 122], [100, 138], [75, 128]]),
        makeCell(9, '중앙 잎줄기 상', 'gf_butter_yellow', [[72, 26], [78, 26], [78, 74], [72, 74]]),
        makeCell(10, '중앙 잎줄기 하', 'gf_butter_yellow', [[72, 74], [78, 74], [79, 128], [71, 128]]),
        makeCell(11, '하단 잎자루', 'gf_cocoa_brown', [[71, 128], [79, 128], [80, 152], [70, 152]]),
        makeCell(12, '골드 햇살 포인트', 'gf_amber_honey', [[54, 78], [72, 74], [72, 102], [58, 106]])
      ],
      extraLines: [],
      holes: [{ id: 'h1', x: 75, y: 22, diaMm: 3.5 }]
    })
  },
  {
    id: 'master_sunflower_round',
    label: '해바라기 원형 Ø150',
    category: '원형 썬캐처',
    desc: 'Ø150mm 28분할 방사형 꽃잎 + 앰버 격자 씨앗부 · 원데이 클래스 베스트',
    buildDoc: () => {
      const cx = 75;
      const cy = 75;
      const cells = [];
      let n = 1;
      const petals = 12;
      const rIn = 26;
      const rMid = 52;
      const rOut = 70;
      for (let q = 0; q < 4; q++) {
        const a0 = (q / 4) * Math.PI * 2;
        const a1 = ((q + 1) / 4) * Math.PI * 2;
        const pts = [[cx, cy]];
        for (let s = 0; s <= 5; s++) {
          const a = a0 + ((a1 - a0) * s) / 5;
          pts.push([cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]);
        }
        cells.push(makeCell(n++, `씨앗부 ${q + 1}`, q % 2 === 0 ? 'gf_cocoa_brown' : 'gf_amber_honey', pts));
      }
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = ((i + 0.5) / petals) * Math.PI * 2 - Math.PI / 2;
        const a1 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        cells.push(makeCell(n++, `꽃잎 ${i + 1}`, i % 2 === 0 ? 'gf_butter_yellow' : 'gf_amber_honey', [
          [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn],
          [cx + Math.cos(a0 + 0.08) * rMid, cy + Math.sin(a0 + 0.08) * rMid],
          [cx + Math.cos(aMid) * (rOut - 4), cy + Math.sin(aMid) * (rOut - 4)],
          [cx + Math.cos(a1 - 0.08) * rMid, cy + Math.sin(a1 - 0.08) * rMid],
          [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn]
        ]));
        cells.push(makeCell(n++, `배경 ${i + 1}`, i % 3 === 0 ? 'gf_sky_clear' : 'gf_frost_clear', [
          [cx + Math.cos(aMid) * (rOut - 4), cy + Math.sin(aMid) * (rOut - 4)],
          [cx + Math.cos(aMid) * rOut, cy + Math.sin(aMid) * rOut],
          [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut],
          [cx + Math.cos(a1 - 0.08) * rMid, cy + Math.sin(a1 - 0.08) * rMid]
        ]));
      }
      return {
        title: '해바라기 원형 썬캐처 Ø150',
        formId: 'circle_150',
        boardW: 150,
        boardH: 150,
        acrylicMarginMm: 0,
        leadMm: 3.0,
        leadColorId: 'antique',
        cells,
        extraLines: [],
        holes: [{ id: 'h1', x: 75, y: 12, diaMm: 3.5 }]
      };
    }
  },
  {
    id: 'master_cathedral_mirror',
    label: '성당 로즈 아치 거울',
    category: '거울 프레임',
    desc: '중앙 실버 거울면 보호 + 상단 아치·테두리 14분할 스테인드글라스',
    buildDoc: () => {
      const cx = 72;
      const cells = [];
      let n = 1;
      const mirPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI + (i / 16) * Math.PI;
        mirPts.push([cx + Math.cos(a) * 42, 74 + Math.sin(a) * 42]);
      }
      mirPts.push([114, 166], [30, 166]);
      cells.push(makeCell(n++, '중앙 거울 영역', 'gf_frost_clear', mirPts, { isMirror: true }));

      const archFilms = ['gf_rose_pink', 'gf_butter_yellow', 'gf_lavender_opal', 'gf_lavender_opal', 'gf_butter_yellow', 'gf_rose_pink'];
      for (let k = 0; k < 6; k++) {
        const a0 = Math.PI + (k / 6) * Math.PI;
        const a1 = Math.PI + ((k + 1) / 6) * Math.PI;
        const pts = [];
        for (let s = 0; s <= 4; s++) {
          const a = a0 + ((a1 - a0) * s) / 4;
          pts.push([cx + Math.cos(a) * 66, 74 + Math.sin(a) * 66]);
        }
        for (let s = 4; s >= 0; s--) {
          const a = a0 + ((a1 - a0) * s) / 4;
          pts.push([cx + Math.cos(a) * 42, 74 + Math.sin(a) * 42]);
        }
        cells.push(makeCell(n++, `아치 테두리 ${k + 1}`, archFilms[k], pts));
      }
      const ys = [74, 106, 136, 166];
      const sideF = ['gf_mint_water', 'gf_sage_marble', 'gf_sky_clear'];
      for (let i = 0; i < 3; i++) {
        cells.push(makeCell(n++, `좌측 기둥 ${i + 1}`, sideF[i], [[6, ys[i]], [30, ys[i]], [30, ys[i + 1]], [6, ys[i + 1]]]));
        cells.push(makeCell(n++, `우측 기둥 ${i + 1}`, sideF[i], [[114, ys[i]], [138, ys[i]], [138, ys[i + 1]], [114, ys[i + 1]]]));
      }
      cells.push(makeCell(n++, '하단 베이스', 'gf_amber_honey', [[6, 166], [138, 166], [138, 180], [6, 180]]));
      return {
        title: '성당 로즈 아치 거울',
        formId: 'mirror_arch',
        boardW: 144,
        boardH: 186,
        acrylicMarginMm: 0,
        leadMm: 4.5,
        leadColorId: 'satin_brass',
        cells,
        extraLines: [],
        holes: []
      };
    }
  },
  {
    id: 'master_moroccan_lamp6',
    label: '티파니 6각 등갓 램프',
    category: '6면 입체 등갓',
    desc: '1면 사다리꼴 14분할 설계 → 6면 전개도 · 실루엣 컷팅 시트 자동 산출',
    buildDoc: () => {
      const cx = 56;
      const xAt = (y, frac) => {
        const t = (y - 8) / (144 - 8);
        const half = (48 + (102 - 48) * t) / 2;
        return cx + half * frac;
      };
      return {
        title: '티파니 모로칸 6각 등갓',
        formId: 'lamp_6',
        boardW: 112,
        boardH: 152,
        topW: 48,
        botW: 102,
        acrylicMarginMm: 0,
        leadMm: 3.0,
        leadColorId: 'bright_gold',
        cells: [
          makeCell(1, '상단 좌', 'gf_amber_honey', [[xAt(8, -1), 8], [cx, 8], [cx, 30], [xAt(30, -1), 30]]),
          makeCell(2, '상단 우', 'gf_amber_honey', [[cx, 8], [xAt(8, 1), 8], [xAt(30, 1), 30], [cx, 30]]),
          makeCell(3, '중앙 주얼 상좌', 'gf_rose_pink', [[cx, 30], [cx, 66], [xAt(66, -0.58), 66], [xAt(44, -0.42), 44]]),
          makeCell(4, '중앙 주얼 상우', 'gf_rose_pink', [[cx, 30], [xAt(44, 0.42), 44], [xAt(66, 0.58), 66], [cx, 66]]),
          makeCell(5, '중앙 주얼 하좌', 'gf_butter_yellow', [[cx, 66], [cx, 108], [xAt(96, -0.45), 96], [xAt(66, -0.58), 66]]),
          makeCell(6, '중앙 주얼 하우', 'gf_butter_yellow', [[cx, 66], [xAt(66, 0.58), 66], [xAt(96, 0.45), 96], [cx, 108]]),
          makeCell(7, '측면 상좌', 'gf_mint_water', [[xAt(30, -1), 30], [cx, 30], [xAt(44, -0.42), 44], [xAt(66, -0.58), 66], [xAt(66, -1), 66]]),
          makeCell(8, '측면 상우', 'gf_mint_water', [[cx, 30], [xAt(30, 1), 30], [xAt(66, 1), 66], [xAt(66, 0.58), 66], [xAt(44, 0.42), 44]]),
          makeCell(9, '측면 하좌', 'gf_sky_clear', [[xAt(66, -1), 66], [xAt(66, -0.58), 66], [xAt(96, -0.45), 96], [cx, 108], [xAt(118, -1), 118]]),
          makeCell(10, '측면 하우', 'gf_sky_clear', [[xAt(66, 0.58), 66], [xAt(66, 1), 66], [xAt(118, 1), 118], [cx, 108], [xAt(96, 0.45), 96]]),
          makeCell(11, '스커트 1', 'gf_sage_marble', [[xAt(118, -1), 118], [xAt(118, -0.45), 118], [xAt(144, -0.48), 144], [xAt(144, -1), 144]]),
          makeCell(12, '스커트 2', 'gf_amber_honey', [[xAt(118, -0.45), 118], [cx, 108], [cx, 144], [xAt(144, -0.48), 144]]),
          makeCell(13, '스커트 3', 'gf_amber_honey', [[cx, 108], [xAt(118, 0.45), 118], [xAt(144, 0.48), 144], [cx, 144]]),
          makeCell(14, '스커트 4', 'gf_sage_marble', [[xAt(118, 0.45), 118], [xAt(118, 1), 118], [xAt(144, 1), 144], [xAt(144, 0.48), 144]])
        ],
        extraLines: [],
        holes: []
      };
    }
  },
  {
    id: 'master_artdeco_lantern',
    label: '아르데코 선버스트 4면등',
    category: '4면 무드등',
    desc: '직선 위주 초보자 입문 최적 · 12분할 아르데코 방사형 태양 무드등',
    buildDoc: () => ({
      title: '아르데코 선버스트 4면 무드등',
      formId: 'lantern_4',
      boardW: 108,
      boardH: 150,
      acrylicMarginMm: 0,
      leadMm: 3.0,
      leadColorId: 'ebony_black',
      cells: [
        makeCell(1, '태양 반원 코어', 'gf_amber_honey', [[36, 108], [41, 93], [54, 88], [67, 93], [72, 108]]),
        makeCell(2, '광선 1 (좌하)', 'gf_butter_yellow', [[8, 108], [8, 72], [41, 93], [36, 108]]),
        makeCell(3, '광선 2 (좌상)', 'gf_peach_skin', [[8, 72], [8, 28], [48, 89], [41, 93]]),
        makeCell(4, '광선 3 (상좌)', 'gf_sky_clear', [[8, 28], [54, 8], [54, 88], [48, 89]]),
        makeCell(5, '광선 4 (상우)', 'gf_sky_clear', [[54, 8], [100, 28], [60, 89], [54, 88]]),
        makeCell(6, '광선 5 (우상)', 'gf_peach_skin', [[100, 28], [100, 72], [67, 93], [60, 89]]),
        makeCell(7, '광선 6 (우하)', 'gf_butter_yellow', [[100, 72], [100, 108], [72, 108], [67, 93]]),
        makeCell(8, '상단 코너 좌', 'gf_midnight_navy', [[8, 8], [54, 8], [8, 28]]),
        makeCell(9, '상단 코너 우', 'gf_midnight_navy', [[54, 8], [100, 8], [100, 28]]),
        makeCell(10, '하단 지평 좌', 'gf_sage_marble', [[8, 108], [36, 108], [36, 142], [8, 142]]),
        makeCell(11, '하단 지평 중앙', 'gf_mint_water', [[36, 108], [72, 108], [72, 142], [36, 142]]),
        makeCell(12, '하단 지평 우', 'gf_sage_marble', [[72, 108], [100, 108], [100, 142], [72, 142]])
      ],
      extraLines: [],
      holes: []
    })
  },
  {
    id: 'master_rose_mandala',
    label: '로즈 스테인드 만다라 Ø150',
    category: '원형 만다라',
    desc: '8방 완벽 대칭 24분할 · 고딕 성당 로즈윈도우 컬러 하모니',
    buildDoc: () => {
      const cx = 75;
      const cy = 75;
      const cells = [];
      let n = 1;
      const segs = 8;
      const r1 = 22;
      const r2 = 46;
      const r3 = 70;
      const innerCols = ['gf_crimson_red', 'gf_amber_honey'];
      const midCols = ['gf_lavender_opal', 'gf_rose_pink'];
      const outerCols = ['gf_cobalt_blue', 'gf_mint_water'];

      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2 - Math.PI / 2;
        const aMid = ((i + 0.5) / segs) * Math.PI * 2 - Math.PI / 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2 - Math.PI / 2;

        cells.push(makeCell(n++, `중심 로즈 ${i + 1}`, innerCols[i % 2], [
          [cx, cy],
          [cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1],
          [cx + Math.cos(aMid) * (r1 + 4), cy + Math.sin(aMid) * (r1 + 4)],
          [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1]
        ]));
        cells.push(makeCell(n++, `중간 꽃잎 ${i + 1}`, midCols[i % 2], [
          [cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1],
          [cx + Math.cos(a0) * r2, cy + Math.sin(a0) * r2],
          [cx + Math.cos(aMid) * (r2 + 5), cy + Math.sin(aMid) * (r2 + 5)],
          [cx + Math.cos(a1) * r2, cy + Math.sin(a1) * r2],
          [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1],
          [cx + Math.cos(aMid) * (r1 + 4), cy + Math.sin(aMid) * (r1 + 4)]
        ]));
        cells.push(makeCell(n++, `외곽 아치 ${i + 1}`, outerCols[i % 2], [
          [cx + Math.cos(a0) * r2, cy + Math.sin(a0) * r2],
          [cx + Math.cos(a0) * r3, cy + Math.sin(a0) * r3],
          [cx + Math.cos(aMid) * r3, cy + Math.sin(aMid) * r3],
          [cx + Math.cos(a1) * r3, cy + Math.sin(a1) * r3],
          [cx + Math.cos(a1) * r2, cy + Math.sin(a1) * r2],
          [cx + Math.cos(aMid) * (r2 + 5), cy + Math.sin(aMid) * (r2 + 5)]
        ]));
      }
      return {
        title: '고딕 로즈 만다라 Ø150',
        formId: 'circle_150',
        boardW: 150,
        boardH: 150,
        acrylicMarginMm: 0,
        leadMm: 3.0,
        leadColorId: 'ebony_black',
        cells,
        extraLines: [],
        holes: [{ id: 'h1', x: 75, y: 12, diaMm: 3.5 }]
      };
    }
  }
];

export function createBlankGlassDocV30(formId = 'blank_a4') {
  const preset = GLASS_FORM_PRESETS.find((f) => f.id === formId) || GLASS_FORM_PRESETS[0];
  const baseCells = [];
  if (formId !== 'diecut' && formId !== 'blank_a4') {
    const outline = buildFrameOutlinePoly(formId, preset.w, preset.h, preset.topW, preset.botW);
    if (outline.length >= 3) {
      baseCells.push({
        id: `cell_base_${Date.now()}`,
        num: 1,
        name: formId === 'mirror_arch' ? '거울 기본 판' : '투명 아크릴 기본면',
        filmId: 'gf_frost_clear',
        points: outline,
        isMirror: Boolean(preset.isMirror),
        locked: false,
        hidden: false
      });
    }
  }
  return {
    title: `새 글라스아트 (${preset.label})`,
    formId: preset.id,
    boardW: preset.w,
    boardH: preset.h,
    topW: preset.topW || 48,
    botW: preset.botW || 102,
    acrylicMarginMm: formId === 'diecut' ? 3.5 : 0,
    leadMm: 3.0,
    leadColorId: 'satin_brass',
    cells: baseCells,
    extraLines: [],
    holes: preset.panels === 1 && !preset.isMirror && formId !== 'blank_a4'
      ? [{ id: 'h1', x: Number((preset.w / 2).toFixed(1)), y: 14, diaMm: 3.5 }]
      : []
  };
}

export function computeLeadlineFabricationOrder(doc) {
  const cx = (doc.boardW || 210) / 2;
  const cy = (doc.boardH || 297) / 2;
  const items = (doc.cells || []).filter((c) => !c.hidden).map((cell, idx) => {
    const c = polyCentroid(cell.points);
    const area = polyAreaMm2(cell.points);
    return {
      cellId: cell.id,
      num: cell.num || idx + 1,
      name: cell.name,
      filmId: cell.filmId,
      distFromCenter: Math.hypot(c.x - cx, c.y - cy),
      area
    };
  });
  return items.sort((a, b) => (a.distFromCenter + a.area * 0.015) - (b.distFromCenter + b.area * 0.015));
}

export function renderGlassArtworkToCanvas(ctx, doc, filmsMap, opts = {}) {
  const {
    offX = 0,
    offY = 0,
    scale = 1,
    lightboxOn = false,
    kelvinTint = '#FFF8E7',
    lightboxPower = 0.85,
    mirrorBackside = false,
    showNumbers = false,
    showAcrylicCut = false,
    showQcOverlay = false,
    qcData = null,
    selectedCellIds = [],
    highlightFilmId = null,
    activeLeadLimit = null,
    lineArtOnly = false,
    acrylicOutline = null,
    clearBg = false,
    renderAcrylicBody = true,
    appearanceMode = 'preview',
    substrate = 'glass',
    layerVis = null,
    safeMarginMm = 5,
    showSafeGuide = false,
    showWorkSymbols = false,
    showScaleBar = false
  } = opts;

  const bw = doc.boardW || 210;
  const bh = doc.boardH || 297;
  const rawOutline = acrylicOutline || computeAcrylicCutOutline(doc);
  const mapPts = (pts) => (mirrorBackside ? mirrorPoly(pts, 'x', bw, bh) : pts);
  const outline = mapPts(rawOutline);

  const leadColor = GLASS_LEADLINE_COLORS.find((c) => c.id === doc.leadColorId) || GLASS_LEADLINE_COLORS[2];
  const leadPx = Math.max(1.8, (Number(doc.leadMm) || 3.0) * scale * 0.72);
  const selSet = new Set(selectedCellIds || []);

  if (clearBg) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  if (renderAcrylicBody && outline.length >= 3) {
    ctx.save();
    ctx.beginPath();
    outline.forEach((p, i) => {
      const px = offX + p.x * scale;
      const py = offY + p.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    if (lineArtOnly) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      const bb = polyBounds(outline);
      const ag = ctx.createLinearGradient(offX + bb.minX * scale, offY + bb.minY * scale, offX + bb.maxX * scale, offY + bb.maxY * scale);
      ag.addColorStop(0, lightboxOn ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.44)');
      ag.addColorStop(0.5, lightboxOn ? 'rgba(255,250,235,0.12)' : 'rgba(226,240,248,0.18)');
      ag.addColorStop(1, lightboxOn ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.34)');
      ctx.fillStyle = ag;
      ctx.fill();
      ctx.strokeStyle = lightboxOn ? 'rgba(255,255,255,0.52)' : 'rgba(100,130,150,0.45)';
      ctx.lineWidth = Math.max(1.2, scale * 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }

  const visGuide = layerVis ? layerVis.guide !== false : true;
  const visFilm = layerVis ? layerVis.film !== false : true;
  const visLead = layerVis ? layerVis.lead !== false : true;
  const visInfo = layerVis ? layerVis.info !== false : true;
  const isWireframe = appearanceMode === 'wireframe';
  const isCenterline = appearanceMode === 'centerline';

  // 01_Guide: 실측 외곽 + -5mm 액자 턱 안전 여백선 + 중심 십자선
  if (visGuide && (showSafeGuide || isWireframe || isCenterline)) {
    ctx.save();
    ctx.strokeStyle = 'rgba(6,182,212,0.55)';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(offX, offY, bw * scale, bh * scale);
    const sm = Math.max(2, Number(safeMarginMm) || 5);
    ctx.strokeStyle = 'rgba(236,72,153,0.62)';
    ctx.strokeRect(offX + sm * scale, offY + sm * scale, Math.max(4, (bw - sm * 2) * scale), Math.max(4, (bh - sm * 2) * scale));
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(offX + (bw * scale) / 2, offY);
    ctx.lineTo(offX + (bw * scale) / 2, offY + bh * scale);
    ctx.moveTo(offX, offY + (bh * scale) / 2);
    ctx.lineTo(offX + bw * scale, offY + (bh * scale) / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (visFilm && !isWireframe && !isCenterline) (doc.cells || []).forEach((cell, idx) => {
    if (cell.hidden || !cell.points || cell.points.length < 3) return;
    const pts = mapPts(cell.points);
    const film = filmsMap[cell.filmId] || GLASS_DEFAULT_FILMS[0];
    const isDimmed = Boolean(highlightFilmId && cell.filmId !== highlightFilmId);
    const isHi = Boolean(highlightFilmId && cell.filmId === highlightFilmId);

    paintRealisticGlassCell(ctx, pts, film, {
      isMirror: cell.isMirror,
      lightboxOn,
      kelvinTint,
      lightboxPower,
      scale,
      offX,
      offY,
      seed: idx + 1,
      dimmed: isDimmed,
      highlighted: isHi,
      lineArtOnly,
      substrate,
      overlayFilm: cell.overlayFilmId ? filmsMap[cell.overlayFilmId] : null
    });

    if (mirrorBackside && !cell.isMirror && (!highlightFilmId || isHi)) {
      ctx.save();
      ctx.strokeStyle = isHi ? '#0F766E' : 'rgba(15,118,110,0.42)';
      ctx.lineWidth = isHi ? 1.4 : 0.85;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  });

  const leadOrder = activeLeadLimit !== null ? computeLeadlineFabricationOrder(doc) : null;
  const activeLeadIds = leadOrder ? new Set(leadOrder.slice(0, activeLeadLimit).map((x) => x.cellId)) : null;
  const newestLeadId = leadOrder && activeLeadLimit > 0 ? leadOrder[Math.min(leadOrder.length - 1, activeLeadLimit - 1)]?.cellId : null;

  if (visLead) (doc.cells || []).forEach((cell) => {
    if (cell.hidden || !cell.points || cell.points.length < 3) return;
    if (activeLeadIds && !activeLeadIds.has(cell.id)) return;
    const pts = mapPts(cell.points);
    if (isWireframe) {
      ctx.save();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      pts.forEach((p) => {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(offX + p.x * scale - 1.5, offY + p.y * scale - 1.5, 3, 3);
      });
      ctx.restore();
    } else if (isCenterline) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(148,163,184,0.34)';
      ctx.lineWidth = leadPx;
      ctx.stroke();
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.restore();
    } else if (mirrorBackside) {
      ctx.save();
      ctx.strokeStyle = 'rgba(30,41,59,0.28)';
      ctx.lineWidth = Math.max(1.0, leadPx * 0.42);
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else {
      paintMetallicLeadline(ctx, pts, leadColor, leadPx, true, scale, offX, offY, {
        lineArtOnly,
        backlit: lightboxOn,
        highlightStep: newestLeadId === cell.id
      });
    }
  });

  if (!mirrorBackside && (!activeLeadIds || activeLeadLimit >= (doc.cells || []).length)) {
    (doc.extraLines || []).forEach((ln) => {
      paintMetallicLeadline(ctx, mapPts(ln.points), leadColor, leadPx * 0.88, false, scale, offX, offY, {
        lineArtOnly,
        backlit: lightboxOn
      });
    });
  }

  (doc.holes || []).forEach((h) => {
    const hxMm = mirrorBackside ? bw - h.x : h.x;
    const hx = offX + hxMm * scale;
    const hy = offY + h.y * scale;
    const hr = Math.max(2.6, ((h.diaMm || 3.5) / 2) * scale);
    ctx.save();
    ctx.fillStyle = lightboxOn ? '#0F172A' : '#FFFFFF';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (showAcrylicCut) {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(hx - hr - 4, hy); ctx.lineTo(hx + hr + 4, hy);
      ctx.moveTo(hx, hy - hr - 4); ctx.lineTo(hx, hy + hr + 4);
      ctx.stroke();
    }
    ctx.restore();
  });

  if (showAcrylicCut && outline.length >= 3) {
    ctx.save();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    outline.forEach((p, i) => {
      const px = offX + p.x * scale;
      const py = offY + p.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  if (showQcOverlay && qcData && !mirrorBackside) {
    ctx.save();
    (qcData.miterJoints || []).forEach((mj) => {
      const mx = offX + mj.x * scale;
      const my = offY + mj.y * scale;
      ctx.fillStyle = 'rgba(20,184,166,0.22)';
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(mx, my, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    (qcData.tightCorners || []).forEach((tc) => {
      const tx = offX + tc.x * scale;
      const ty = offY + tc.y * scale;
      ctx.fillStyle = 'rgba(225,29,72,0.24)';
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx, ty, 6.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    (qcData.xJunctions || []).forEach((xj) => {
      const xx = offX + xj.x * scale;
      const xy = offY + xj.y * scale;
      ctx.fillStyle = 'rgba(245,158,11,0.32)';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(xx, xy, 8.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.font = '900 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', xx, xy + 0.5);
    });
    ctx.restore();
  }

  // 작업 지시 기호 표준화 (● 직각/사선 맞대기 교차점 · ↕/↔ 텍스처 결 방향)
  if (visInfo && showWorkSymbols && !mirrorBackside) {
    ctx.save();
    (qcData?.miterJoints || []).forEach((mj) => {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(offX + mj.x * scale, offY + mj.y * scale, 2.8, 0, Math.PI * 2); ctx.fill();
    });
    (doc.cells || []).forEach((cell) => {
      if (cell.hidden || cell.isMirror || !cell.points?.length) return;
      const c = polyCentroid(cell.points);
      const arrow = cell.grainDir === 'h' ? '↔' : '↕';
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.font = '800 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(arrow, offX + c.x * scale, offY + c.y * scale + 13);
    });
    ctx.restore();
  }

  if (selSet.size > 0) {
    (doc.cells || []).forEach((sel) => {
      if (!selSet.has(sel.id) || !sel.points?.length) return;
      const pts = mapPts(sel.points);
      ctx.save();
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      if (selSet.size === 1) {
        pts.forEach((p) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#0EA5E9';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(offX + p.x * scale, offY + p.y * scale, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        const sbb = polyBounds(pts);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.roundRect(offX + ((sbb.minX + sbb.maxX) / 2) * scale - 44, offY + sbb.maxY * scale + 6, 88, 17, 4);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 9.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${sbb.w.toFixed(1)}×${sbb.h.toFixed(1)}mm`, offX + ((sbb.minX + sbb.maxX) / 2) * scale, offY + sbb.maxY * scale + 17.5);
      }
      ctx.restore();
    });
  }

  if (showNumbers) {
    (doc.cells || []).forEach((cell, idx) => {
      if (cell.hidden || cell.isMirror) return;
      const pts = mapPts(cell.points);
      const area = polyAreaMm2(pts);
      if (area < 26) return;
      const c = polyCentroid(pts);
      const cx = offX + c.x * scale;
      const cy = offY + c.y * scale;
      const isHi = Boolean(highlightFilmId && cell.filmId === highlightFilmId);
      const r = Math.max(7.2, Math.min(10.5, Math.sqrt(area) * scale * 0.21));
      ctx.save();
      ctx.fillStyle = isHi ? '#0F766E' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = isHi ? '#FFFFFF' : '#1E293B';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = isHi ? '#FFFFFF' : '#0F172A';
      ctx.font = `800 ${Math.round(r * 1.1)}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cell.num || idx + 1), cx, cy + 0.5);
      ctx.restore();
    });
  }

  // 05_Info_Scale: 뒷면 방향 강제 워터마크 (읽히게 표시!) + L자 50mm×50mm 검수 바
  if (visInfo && mirrorBackside) {
    ctx.save();
    ctx.fillStyle = 'rgba(100,116,139,0.52)';
    ctx.font = '800 10.5px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('[뒷면 작업용 - 좌우 반전됨]  ▲ 위쪽 (TOP)', offX + (bw * scale) / 2, offY + 14);
    ctx.restore();
  }
  if (visInfo && showScaleBar) {
    const barPx = 50 * scale;
    const sx = offX + 8;
    const sy = offY + bh * scale - 8;
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy - barPx);
    ctx.lineTo(sx, sy);
    ctx.lineTo(sx + barPx, sy);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.font = '700 8.5px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('50×50mm (100% 검수)', sx + 4, sy - 4);
    ctx.restore();
  }
}

export function computeGlassBillOfMaterials(doc, filmsMap) {
  const formMeta = GLASS_FORM_PRESETS.find((f) => f.id === doc.formId) || GLASS_FORM_PRESETS[0];
  const panels = formMeta.panels || 1;
  const byFilm = new Map();
  let singleAreaMm2 = 0;
  let singleLeadMm = 0;

  (doc.cells || []).forEach((cell, idx) => {
    if (cell.hidden || cell.isMirror) return;
    const area = polyAreaMm2(cell.points);
    const perim = polyPerimeterMm(cell.points, true);
    singleAreaMm2 += area;
    singleLeadMm += perim * 0.65;

    const fid = cell.filmId || GLASS_DEFAULT_FILMS[0].id;
    const film = filmsMap[fid] || GLASS_DEFAULT_FILMS[0];
    if (!byFilm.has(fid)) {
      byFilm.set(fid, { film, count: 0, areaCm2: 0, cutAreaCm2: 0, cellNums: [] });
    }
    const row = byFilm.get(fid);
    row.count += 1;
    row.areaCm2 += area / 100;
    row.cutAreaCm2 += (area + perim * 1.5) / 100;
    row.cellNums.push(cell.num || idx + 1);

    // 필름 이중 적층(Double Layering): 상단 2차 필름(-1.0mm 계단식 축소)도 물량에 자동 합산!
    if (cell.overlayFilmId && filmsMap[cell.overlayFilmId]) {
      const ofid = cell.overlayFilmId;
      const ofilm = filmsMap[ofid];
      if (!byFilm.has(ofid)) {
        byFilm.set(ofid, { film: ofilm, count: 0, areaCm2: 0, cutAreaCm2: 0, cellNums: [] });
      }
      const orow = byFilm.get(ofid);
      orow.count += 1;
      orow.areaCm2 += (area * 0.92) / 100;
      orow.cutAreaCm2 += (area * 0.94) / 100;
      orow.cellNums.push(`${cell.num || idx + 1}(2차)`);
    }
  });

  (doc.extraLines || []).forEach((ln) => {
    singleLeadMm += polyPerimeterMm(ln.points, false);
  });

  const outline = computeAcrylicCutOutline(doc);
  const outerPerimMm = polyPerimeterMm(outline, true);
  const cornerLeadMm = panels > 1 ? (doc.boardH || 140) * panels : 0;
  const totalLeadMm = (singleLeadMm + outerPerimMm) * panels + cornerLeadMm;
  const totalLeadWithLossM = Number(((totalLeadMm * 1.15) / 1000).toFixed(2));
  const leadSpec = GLASS_LEADLINE_SPECS.find((s) => s.mm === doc.leadMm) || GLASS_LEADLINE_SPECS[1];

  const filmRows = Array.from(byFilm.values()).map((r) => ({
    ...r,
    areaCm2: Number((r.areaCm2 * panels).toFixed(1)),
    cutAreaCm2: Number((r.cutAreaCm2 * panels).toFixed(1))
  }));

  const totalFilmCm2 = Number(filmRows.reduce((s, r) => s + r.cutAreaCm2, 0).toFixed(1));
  const leadCost = Math.round(totalLeadWithLossM * (leadSpec?.costPerM || 720));
  const filmCost = Math.round(totalFilmCm2 * 18);
  const acrylicCost = Math.round(((doc.boardW * doc.boardH) / 100) * panels * 14);

  return {
    panels,
    cellCount: (doc.cells || []).filter((c) => !c.hidden).length,
    totalCellsAllPanels: (doc.cells || []).filter((c) => !c.hidden).length * panels,
    singleAreaCm2: Number((singleAreaMm2 / 100).toFixed(1)),
    totalFilmCm2,
    totalLeadWithLossM,
    filmRows,
    estimatedCostKRW: leadCost + filmCost + acrylicCost,
    leadCost,
    filmCost,
    acrylicCost
  };
}

export function renderGlassEngineeringNetCanvas(canvas, doc, filmsMap, opts = {}) {
  if (!canvas || !doc) return;
  const { isDark = false } = opts;
  const W = 860;
  const H = 640;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = isDark ? '#0E131B' : '#FBFBF9';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,118,110,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  const formMeta = GLASS_FORM_PRESETS.find((f) => f.id === doc.formId) || GLASS_FORM_PRESETS[0];
  const panels = formMeta.panels || 1;
  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);

  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.font = '800 15px Pretendard, sans-serif';
  ctx.fillText(`ACRYLIC LASER CUT & PANEL NET — ${doc.title}`, 28, 34);
  ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
  ctx.font = '600 11.5px ui-monospace, monospace';
  ctx.fillText(
    `FORM: ${formMeta.label} (${panels} PANELS)  |  REAL SIZE: ${bb.w.toFixed(1)} × ${bb.h.toFixed(1)} mm  |  ACRYLIC 3.0T CLEAR  |  RED = LASER CUT`,
    28,
    54
  );

  const drawOnePanel = (px, py, boxW, boxH, label) => {
    const sc = Math.min((boxW - 36) / Math.max(20, bb.w), (boxH - 46) / Math.max(20, bb.h));
    const ox = px + (boxW - bb.w * sc) / 2 - bb.minX * sc;
    const oy = py + (boxH - 22 - bb.h * sc) / 2 - bb.minY * sc + 8;

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#DCE3E8';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, boxW, boxH);

    renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
      offX: ox,
      offY: oy,
      scale: sc,
      showNumbers: panels === 1,
      showAcrylicCut: true,
      acrylicOutline: outline,
      renderAcrylicBody: true
    });

    const lx0 = ox + bb.minX * sc;
    const lx1 = ox + bb.maxX * sc;
    const ly1 = oy + bb.maxY * sc;
    ctx.strokeStyle = '#0F766E';
    ctx.fillStyle = '#0F766E';
    ctx.lineWidth = 1;
    const dimY = ly1 + 12;
    ctx.beginPath(); ctx.moveTo(lx0, dimY); ctx.lineTo(lx1, dimY); ctx.stroke();
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`W ${bb.w.toFixed(1)}mm`, (lx0 + lx1) / 2, dimY + 11);

    ctx.textAlign = 'left';
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.fillText(label, px + 8, py + 16);
    ctx.fillStyle = '#0F766E';
    ctx.textAlign = 'right';
    ctx.fillText(`H ${bb.h.toFixed(1)}mm`, px + boxW - 8, py + 16);
    ctx.textAlign = 'left';
  };

  if (panels === 1) {
    drawOnePanel(28, 74, 520, 536, `PANEL #1 (${formMeta.id === 'diecut' ? 'DIE-CUT 누끼' : formMeta.label})`);
    const sx = 568;
    const sy = 74;
    const sw = 264;
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF';
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#DCE3E8';
    ctx.beginPath(); ctx.roundRect(sx, sy, sw, 536, 12); ctx.fill(); ctx.stroke();

    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = '800 13px Pretendard, sans-serif';
    ctx.fillText('아크릴 레이저 발주 스펙', sx + 16, sy + 28);

    const rows = [
      ['재단 방식', formMeta.id === 'diecut' ? `도안 실루엣 누끼 (+${doc.acrylicMarginMm}mm)` : formMeta.label],
      ['외곽 가로(W)', `${bb.w.toFixed(1)} mm`],
      ['외곽 세로(H)', `${bb.h.toFixed(1)} mm`],
      ['권장 두께', '투명 아크릴 3.0T (3mm)'],
      ['유리 분할 수', `${(doc.cells || []).length} 조각`],
      ['타공 홀 수', `${(doc.holes || []).length} 개 (Ø3.5mm)`],
      ['납선 규격', `${doc.leadMm} mm`]
    ];
    let ry = sy + 62;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
      ctx.font = '600 11px Pretendard, sans-serif';
      ctx.fillText(k, sx + 16, ry);
      ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
      ctx.font = '700 11.5px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v, sx + sw - 16, ry);
      ctx.textAlign = 'left';
      ry += 28;
    });

    ctx.fillStyle = '#0F766E';
    ctx.font = '800 11.5px Pretendard, sans-serif';
    ctx.fillText('타공 좌표 · 파손 안전 검수', sx + 16, ry + 18);
    (doc.holes || []).forEach((h, i) => {
      const distEdge = Math.min(h.x - bb.minX, bb.maxX - h.x, h.y - bb.minY, bb.maxY - h.y);
      const safe = distEdge >= 5;
      ctx.fillStyle = safe ? '#059669' : '#E11D48';
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.fillText(`#${i + 1} (${h.x.toFixed(1)}, ${h.y.toFixed(1)}) Ø${h.diaMm}mm · ${safe ? '안전' : '파손주의!'}`, sx + 16, ry + 40 + i * 20);
    });
  } else {
    const cols = panels <= 4 ? 2 : 3;
    const rows = Math.ceil(panels / cols);
    const gap = 14;
    const cellW = (W - 56 - gap * (cols - 1)) / cols;
    const cellH = (H - 100 - gap * (rows - 1)) / rows;
    for (let i = 0; i < panels; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const px = 28 + col * (cellW + gap);
      const py = 74 + row * (cellH + gap);
      const label =
        doc.formId === 'tissue_5' && i === 4
          ? 'PANEL #5 상판 (티슈 인출구 120×35)'
          : `PANEL #${i + 1} / ${panels} (${doc.formId === 'lamp_6' ? '베벨 30°' : '직각 90°'})`;
      drawOnePanel(px, py, cellW, cellH, label);
    }
  }
  ctx.restore();
}

export function renderGlassDiyKitA4Canvas(canvas, doc, filmsMap, bom, brandTag = '@blossom_topper_', opts = {}) {
  if (!canvas || !doc) return;
  const { mirrorBackside = false, lineArtOnly = false, showQcOverlay = false } = opts;
  const W = 840;
  const H = 1188;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const qc = analyzeGlassCraftQC(doc);

  ctx.fillStyle = mirrorBackside ? '#0F766E' : '#0F172A';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    mirrorBackside
      ? 'BACKSIDE MIRRORED FILM SHEET (뒷면 좌우반전 필름 재단·부착용 1:1 도안)'
      : 'FRONT LEADLINE PATTERN SHEET (앞면 납선 시공용 1:1 정방향 도안)',
    W / 2,
    30
  );

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 22px Pretendard, sans-serif';
  ctx.fillText(doc.title || '블라썸 글라스아트 1:1 도안', W / 2, 58);

  ctx.fillStyle = '#64748B';
  ctx.font = '600 11.5px ui-monospace, monospace';
  ctx.fillText(
    `REAL SIZE ${bb.w.toFixed(1)}×${bb.h.toFixed(1)}mm · ${bom.panels} PANELS · LEAD ${doc.leadMm}mm (${bom.totalLeadWithLossM}m) · ${brandTag}`,
    W / 2,
    80
  );

  const boxX = 40;
  const boxY = 98;
  const boxW = W - 80;
  const boxH = 668;
  ctx.strokeStyle = mirrorBackside ? '#0F766E' : '#CBD5E1';
  ctx.lineWidth = mirrorBackside ? 1.8 : 1.2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  const pxPerMm = Math.min(4.0, (boxW - 36) / Math.max(40, bb.w), (boxH - 54) / Math.max(40, bb.h));
  const effOutline = mirrorBackside ? mirrorPoly(outline, 'x', doc.boardW || 210, doc.boardH || 297) : outline;
  const effBb = polyBounds(effOutline.length >= 3 ? effOutline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const ox = boxX + (boxW - effBb.w * pxPerMm) / 2 - effBb.minX * pxPerMm;
  const oy = boxY + (boxH - 26 - effBb.h * pxPerMm) / 2 - effBb.minY * pxPerMm;

  renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
    offX: ox,
    offY: oy,
    scale: pxPerMm,
    mirrorBackside,
    lineArtOnly,
    showNumbers: true,
    showAcrylicCut: true,
    showQcOverlay: showQcOverlay && !mirrorBackside,
    qcData: qc,
    acrylicOutline: outline,
    renderAcrylicBody: true
  });

  const rX = boxX + 20;
  const rY = boxY + boxH - 20;
  const rLen = 50 * pxPerMm;
  ctx.strokeStyle = '#0F766E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rX, rY); ctx.lineTo(rX + rLen, rY);
  for (let cm = 0; cm <= 5; cm++) {
    const tx = rX + cm * 10 * pxPerMm;
    ctx.moveTo(tx, rY - 6); ctx.lineTo(tx, rY);
  }
  ctx.stroke();
  ctx.fillStyle = '#0F766E';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SCALE CHECK 50mm (${pxPerMm >= 3.95 ? '1:1 실측 일치' : '용지 맞춤 축소'})`, rX, rY - 10);

  if (mirrorBackside) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F766E';
    ctx.font = '800 10.5px Pretendard, sans-serif';
    ctx.fillText('※ 뒷면 부착용 좌우반전 도안 · 사방 +1.5mm 크게 재단하세요', boxX + boxW - 18, rY - 6);
    ctx.textAlign = 'left';
  }

  const botY = 792;
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 13.5px Pretendard, sans-serif';
  ctx.fillText(`시트지(유리 필름) 색상별 재단 내역 (${bom.filmRows.length}색 · 총 ${bom.totalFilmCm2}cm²)`, 40, botY);

  bom.filmRows.slice(0, 10).forEach((row, idx) => {
    const col = idx % 2;
    const rIdx = Math.floor(idx / 2);
    const rx = 40 + col * 388;
    const ry = botY + 14 + rIdx * 48;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.beginPath(); ctx.roundRect(rx, ry, 372, 40, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = row.film.color;
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath(); ctx.roundRect(rx + 8, ry + 8, 24, 24, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 11.5px Pretendard, sans-serif';
    ctx.fillText(`${row.film.name} (${row.film.code || ''})`, rx + 42, ry + 18);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText(`셀 #${row.cellNums.join(',')} · 재단 ${row.cutAreaCm2}cm² (+1.5mm)`, rx + 42, ry + 33);
  });

  const gY = 1072;
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath(); ctx.roundRect(40, gY, W - 80, 82, 10); ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 11.5px Pretendard, sans-serif';
  ctx.fillText(mirrorBackside ? '뒷면 필름 재단·부착 요령' : '앞면 납선 시공 & 45° 마이터 마감 요령', 56, gY + 22);
  ctx.fillStyle = '#334155';
  ctx.font = '600 10.5px Pretendard, sans-serif';
  if (mirrorBackside) {
    ctx.fillText('1. 아크릴 보호필름 제거 → 알코올 탈지 후 이 [좌우반전 도안] 위에 뒷면이 위로 오도록 고정합니다.', 56, gY + 42);
    ctx.fillText('2. 각 번호 시트지를 경계선보다 +1.5mm 크게 잘라 붙이고 헤라로 중앙→바깥쪽으로 기포를 밀어냅니다.', 56, gY + 60);
  } else {
    ctx.fillText('1. 필름 부착이 끝난 아크릴을 뒤집어 이 [정방향 도안] 위에 맞춘 뒤 내부 짧은 곡선 → 긴 직선 → 외곽 순으로 납선을 붙입니다.', 56, gY + 42);
    ctx.fillText(`2. 마이터 교차점 ${qc.miterJoints.length}곳은 45° 사선 맞대기 커팅 후 본폴더 압착 · 총 납선 ${doc.leadMm}mm × ${bom.totalLeadWithLossM}m (+15% 포함)`, 56, gY + 60);
  }
}

export function buildGlassMasterOrderSvg(doc, filmsMap, opts = {}) {
  const outline = computeAcrylicCutOutline(doc);
  return buildSvgCore(doc, filmsMap, outline, opts);
}

export function buildGlassMasterOrderDxf(doc) {
  const outline = computeAcrylicCutOutline(doc);
  return buildDxfCore(doc, outline);
}
