// src/components/BlossomGlassArtEngine.js
// Blossom Atelier — 글라스아트(스테인드글라스 필름 공예) 전용 정밀 CAD · PBR 질감 · 누끼 커팅 · Caustics 실사 · 전개도 엔진
import { GLASS_DEFAULT_FILMS, GLASS_FILM_TYPES, GLASS_LEADLINE_COLORS, GLASS_LEADLINE_SPECS } from './BlossomCraftSpecs';
import { computePolygonOffset, buildTrueSilhouetteDxfR12 } from './BlossomPrecisionVectorKernel';

// =====================================================================
// 1. 공용 기하 유틸리티 (폴리곤 면적, 무게중심, 둘레, 점-다각형 판정, 선분 면분할)
// =====================================================================
export function polyAreaMm2(pts = []) {
  if (!pts || pts.length < 3) return 0;
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    a += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(a) / 2;
}

export function polyCentroid(pts = []) {
  if (!pts || pts.length === 0) return { x: 0, y: 0 };
  if (pts.length < 3) {
    return {
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length
    };
  }
  let cx = 0, cy = 0, a2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const cross = p1.x * p2.y - p2.x * p1.y;
    a2 += cross;
    cx += (p1.x + p2.x) * cross;
    cy += (p1.y + p2.y) * cross;
  }
  if (Math.abs(a2) < 1e-4) {
    return {
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length
    };
  }
  return { x: cx / (3 * a2), y: cy / (3 * a2) };
}

export function polyPerimeterMm(pts = [], closed = true) {
  if (!pts || pts.length < 2) return 0;
  let len = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    len += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return len;
}

export function polyBounds(pts = []) {
  if (!pts || !pts.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  pts.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

export function pointInPoly(pt, poly = []) {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// 진짜 폴리곤 선분 분할기 (글라스아트 납선을 그으면 유리 조각이 실제로 2조각으로 나뉨!)
export function splitPolygonWithLine(poly = [], a, b) {
  if (!poly || poly.length < 3) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.hypot(dx, dy) < 2) return null;

  const side = (p) => dx * (p.y - a.y) - dy * (p.x - a.x);
  const clipHalf = (sign) => {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const curr = poly[i];
      const next = poly[(i + 1) % poly.length];
      const sc = side(curr) * sign;
      const sn = side(next) * sign;
      if (sc >= -1e-4) out.push(curr);
      if ((sc > 1e-4 && sn < -1e-4) || (sc < -1e-4 && sn > 1e-4)) {
        const t = sc / (sc - sn);
        out.push({
          x: Number((curr.x + (next.x - curr.x) * t).toFixed(2)),
          y: Number((curr.y + (next.y - curr.y) * t).toFixed(2))
        });
      }
    }
    return out;
  };

  // 직선 세그먼트가 폴리곤의 경계 박스와 겹치는지 먼저 검증
  const bb = polyBounds(poly);
  const segMinX = Math.min(a.x, b.x) - 2, segMaxX = Math.max(a.x, b.x) + 2;
  const segMinY = Math.min(a.y, b.y) - 2, segMaxY = Math.max(a.y, b.y) + 2;
  if (segMaxX < bb.minX || segMinX > bb.maxX || segMaxY < bb.minY || segMinY > bb.maxY) return null;

  const p1 = clipHalf(1);
  const p2 = clipHalf(-1);
  const a1 = polyAreaMm2(p1);
  const a2 = polyAreaMm2(p2);
  if (p1.length < 3 || p2.length < 3 || a1 < 18 || a2 < 18) return null;
  return [p1, p2];
}

// =====================================================================
// 2. 아크릴 판재 / 입체 구조 규격 & 외곽선 빌더
// =====================================================================
export const GLASS_FORM_PRESETS = [
  { id: 'blank_a4', label: 'A4 백지(210×297)', panels: 1, w: 210, h: 297, desc: '자유 백지 A4 (210×297mm)' },
  { id: 'diecut', label: '도안 누끼 컷', panels: 1, w: 150, h: 170, desc: '그린 도안 실루엣 그대로 아크릴 커팅 (+여유)' },
  { id: 'circle_150', label: '원형 Ø150', panels: 1, w: 150, h: 150, desc: '썬캐처 표준 Ø150mm 원형 투명 아크릴' },
  { id: 'arch_140', label: '아치 135×175', panels: 1, w: 135, h: 175, desc: '감성 아치형 썬캐처 · 우드스탠드 오브제' },
  { id: 'mirror_arch', label: '아치 거울', panels: 1, w: 144, h: 186, isMirror: true, desc: '중앙 거울 보호 + 테두리 스테인드글라스' },
  { id: 'lamp_6', label: '6각 등갓(6면)', panels: 6, w: 112, h: 152, topW: 48, botW: 102, desc: '6각 펜던트 등갓 (1면 설계 → 6면 자동전개·3D)' },
  { id: 'lantern_4', label: '4면 무드등', panels: 4, w: 108, h: 150, desc: '사각 4면 LED 우드 무드등 (4면 전개도·3D)' },
  { id: 'tissue_5', label: '티슈케이스(5면)', panels: 5, w: 136, h: 136, desc: '정사각 아크릴 5면 티슈케이스 + 인출구' }
];

export function buildFrameOutlinePoly(formId, w, h, topW = 48, botW = 102) {
  const cx = w / 2, cy = h / 2;
  if (formId === 'circle_150') {
    const r = Math.min(w, h) / 2 - 4;
    return Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return { x: Number((cx + Math.cos(a) * r).toFixed(2)), y: Number((cy + Math.sin(a) * r).toFixed(2)) };
    });
  }
  if (formId === 'arch_140' || formId === 'mirror_arch') {
    const m = 6;
    const rw = w - m * 2;
    const rx = rw / 2;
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
    return [
      { x: m, y: m }, { x: w - m, y: m }, { x: w - m, y: h - m }, { x: m, y: h - m }
    ];
  }
  return [];
}

// 핵심: 그린 도안의 실제 외곽선 그대로 아크릴 누끼 커팅선(+offsetMm) 자동 추출!
export function computeAcrylicCutOutline(doc) {
  const formId = doc.formId || 'diecut';
  const w = doc.boardW || 150;
  const h = doc.boardH || 170;
  const offsetMm = Math.max(0, Math.min(8, Number(doc.acrylicMarginMm ?? 3.5)));

  if (formId !== 'diecut' && formId !== 'blank_a4') {
    return buildFrameOutlinePoly(formId, w, h, doc.topW, doc.botW);
  }

  const polys = (doc.cells || [])
    .filter((c) => Array.isArray(c.points) && c.points.length >= 3)
    .map((c) => c.points);

  if (polys.length === 0) {
    if (formId === 'blank_a4') return [];
    return [
      { x: 12, y: 12 }, { x: w - 12, y: 12 }, { x: w - 12, y: h - 12 }, { x: 12, y: h - 12 }
    ];
  }

  const loops = computePolygonOffset(polys, offsetMm);
  if (loops && loops.length > 0 && loops[0].length >= 3) {
    return loops[0];
  }
  const bb = polyBounds(polys.flat());
  return [
    { x: Math.max(2, bb.minX - offsetMm), y: Math.max(2, bb.minY - offsetMm) },
    { x: Math.min(w - 2, bb.maxX + offsetMm), y: Math.max(2, bb.minY - offsetMm) },
    { x: Math.min(w - 2, bb.maxX + offsetMm), y: Math.min(h - 2, bb.maxY + offsetMm) },
    { x: Math.max(2, bb.minX - offsetMm), y: Math.min(h - 2, bb.maxY + offsetMm) }
  ];
}

// =====================================================================
// 3. 실제 공방 판매·원데이 베스트셀러급 고정밀 글라스아트 마스터 도안 6종
//    (단순 스티커/박스 0% — 모든 셀이 서로 빈틈없이 맞물리는 진짜 스테인드글라스 분할!)
// =====================================================================
function makeCell(idx, name, filmId, points, extra = {}) {
  return {
    id: `cell_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    num: idx,
    name,
    filmId,
    points: points.map((p) => ({ x: Number(p[0].toFixed(2)), y: Number(p[1].toFixed(2)) })),
    isMirror: Boolean(extra.isMirror)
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
        // 상단 날개 외곽 팁
        ['상단 날개 팁', 'gf_cobalt_blue', [[102, 22], [134, 18], [146, 36], [138, 56], [116, 52]]],
        // 상단 날개 중앙 오로라
        ['상단 날개 코어', 'gf_sky_clear', [[85, 48], [102, 22], [116, 52], [106, 74], [85, 68]]],
        // 상단 날개 외측 리플
        ['상단 외측 포인트', 'gf_mint_water', [[116, 52], [138, 56], [132, 78], [106, 74]]],
        // 상단 날개 내측 앰버 포인트
        ['날개 앰버 보석', 'gf_amber_honey', [[85, 68], [106, 74], [100, 90], [85, 84]]],
        // 하단 날개 상부
        ['하단 날개 상부', 'gf_lavender_opal', [[85, 84], [100, 90], [126, 94], [120, 118], [96, 110], [85, 102]]],
        // 하단 날개 끝단 포인트
        ['하단 날개 끝단', 'gf_rose_pink', [[96, 110], [120, 118], [112, 138], [94, 132]]],
        // 하단 날개 내측
        ['하단 날개 안쪽', 'gf_sky_clear', [[85, 102], [96, 110], [94, 132], [85, 122]]],
        // 상단 윗깃털 장식
        ['윗날개 테두리', 'gf_frost_clear', [[85, 48], [92, 32], [102, 22]]]
      ];
      const cells = [];
      let n = 1;
      // 중앙 몸통 (2분할)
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
    buildDoc: () => {
      const cells = [
        // 상단 아치 하늘 4분할
        makeCell(1, '아치 상단 좌', 'gf_sky_clear', [[12, 68], [16, 42], [32, 22], [54, 12], [67.5, 10], [67.5, 36], [42, 48], [26, 68]]),
        makeCell(2, '아치 상단 우', 'gf_sky_clear', [[67.5, 10], [81, 12], [103, 22], [119, 42], [123, 68], [109, 68], [93, 48], [67.5, 36]]),
        makeCell(3, '하늘 햇살 좌', 'gf_butter_yellow', [[26, 68], [42, 48], [67.5, 36], [56, 56], [44, 72]]),
        makeCell(4, '하늘 햇살 우', 'gf_butter_yellow', [[67.5, 36], [93, 48], [109, 68], [91, 72], [79, 56]]),
        // 튤립 꽃봉오리 5분할 (입체 겹꽃잎)
        makeCell(5, '튤립 중앙 꽃잎', 'gf_crimson_red', [[56, 56], [67.5, 36], [79, 56], [76, 86], [67.5, 92], [59, 86]]),
        makeCell(6, '튤립 좌측 겉잎', 'gf_rose_pink', [[44, 72], [50, 50], [56, 56], [59, 86], [52, 92], [44, 84]]),
        makeCell(7, '튤립 우측 겉잎', 'gf_rose_pink', [[79, 56], [85, 50], [91, 72], [91, 84], [83, 92], [76, 86]]),
        makeCell(8, '튤립 꽃받침 좌', 'gf_coral_cheek', [[52, 92], [59, 86], [67.5, 92], [67.5, 104], [56, 100]]),
        makeCell(9, '튤립 꽃받침 우', 'gf_coral_cheek', [[67.5, 92], [76, 86], [83, 92], [79, 100], [67.5, 104]]),
        // 배경 측면 워터글라스
        makeCell(10, '측면 배경 좌', 'gf_frost_clear', [[12, 68], [26, 68], [44, 72], [44, 84], [52, 92], [38, 118], [12, 118]]),
        makeCell(11, '측면 배경 우', 'gf_frost_clear', [[109, 68], [123, 68], [123, 118], [97, 118], [83, 92], [91, 84], [91, 72]]),
        // 튤립 잎사귀 & 줄기
        makeCell(12, '큰 잎사귀 좌', 'gf_sage_marble', [[20, 165], [26, 134], [38, 118], [56, 100], [63, 128], [52, 165]]),
        makeCell(13, '큰 잎사귀 우', 'gf_sage_marble', [[72, 128], [79, 100], [97, 118], [109, 134], [115, 165], [83, 165]]),
        makeCell(14, '줄기 중앙', 'gf_mint_water', [[63, 104], [72, 104], [73, 165], [62, 165]]),
        makeCell(15, '하단 여백 좌', 'gf_frost_clear', [[12, 118], [38, 118], [26, 134], [20, 165], [12, 165]]),
        makeCell(16, '하단 여백 우', 'gf_frost_clear', [[97, 118], [123, 118], [123, 165], [115, 165], [109, 134]]),
        makeCell(17, '줄기 옆 포인트', 'gf_mint_water', [[52, 165], [63, 128], [62, 165]])
      ];
      return {
        title: '보태니컬 튤립 아치 썬캐처',
        formId: 'arch_140',
        boardW: 135,
        boardH: 175,
        acrylicMarginMm: 3.0,
        leadMm: 3.0,
        leadColorId: 'satin_brass',
        cells,
        extraLines: [],
        holes: [{ id: 'h1', x: 67.5, y: 18, diaMm: 3.5 }]
      };
    }
  },
  {
    id: 'master_monstera_diecut',
    label: '몬스테라 리프 (누끼컷)',
    category: '누끼 모빌',
    desc: '몬스테라 잎 외곽 그대로 아크릴 재단 · 12분할 엽맥 스테인드글라스',
    buildDoc: () => {
      const cells = [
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
      ];
      return {
        title: '티파니 몬스테라 누끼 모빌',
        formId: 'diecut',
        boardW: 150,
        boardH: 166,
        acrylicMarginMm: 3.5,
        leadMm: 3.0,
        leadColorId: 'bright_gold',
        cells,
        extraLines: [],
        holes: [{ id: 'h1', x: 75, y: 22, diaMm: 3.5 }]
      };
    }
  },
  {
    id: 'master_sunflower_round',
    label: '해바라기 원형 Ø150',
    category: '원형 썬캐처',
    desc: 'Ø150mm 24분할 방사형 꽃잎 + 앰버 격자 씨앗부 · 창가 투광 베스트',
    buildDoc: () => {
      const cx = 75, cy = 75;
      const cells = [];
      let n = 1;
      const petals = 12;
      const rIn = 26, rMid = 52, rOut = 70;
      // 중앙 씨앗부 4분할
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
      // 12개 꽃잎 + 12개 배경 하늘 셀
      for (let i = 0; i < petals; i++) {
        const a0 = (i / petals) * Math.PI * 2 - Math.PI / 2;
        const aMid = ((i + 0.5) / petals) * Math.PI * 2 - Math.PI / 2;
        const a1 = ((i + 1) / petals) * Math.PI * 2 - Math.PI / 2;
        // 꽃잎
        cells.push(makeCell(n++, `꽃잎 ${i + 1}`, i % 2 === 0 ? 'gf_butter_yellow' : 'gf_amber_honey', [
          [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn],
          [cx + Math.cos(a0 + 0.08) * rMid, cy + Math.sin(a0 + 0.08) * rMid],
          [cx + Math.cos(aMid) * (rOut - 4), cy + Math.sin(aMid) * (rOut - 4)],
          [cx + Math.cos(a1 - 0.08) * rMid, cy + Math.sin(a1 - 0.08) * rMid],
          [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn]
        ]));
        // 꽃잎 사이 배경 클리어/스카이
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
      // 중앙 거울면 (실버 반사)
      const mirPts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI + (i / 16) * Math.PI;
        mirPts.push([cx + Math.cos(a) * 42, 74 + Math.sin(a) * 42]);
      }
      mirPts.push([114, 166], [30, 166]);
      cells.push(makeCell(n++, '중앙 거울 영역', 'gf_frost_clear', mirPts, { isMirror: true }));

      // 상단 아치 6분할 부채꼴 스테인드글라스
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
      // 좌/우측 기둥 3단 분할
      const ys = [74, 106, 136, 166];
      const sideF = ['gf_mint_water', 'gf_sage_marble', 'gf_sky_clear'];
      for (let i = 0; i < 3; i++) {
        cells.push(makeCell(n++, `좌측 기둥 ${i + 1}`, sideF[i], [[6, ys[i]], [30, ys[i]], [30, ys[i + 1]], [6, ys[i + 1]]]));
        cells.push(makeCell(n++, `우측 기둥 ${i + 1}`, sideF[i], [[114, ys[i]], [138, ys[i]], [138, ys[i + 1]], [114, ys[i + 1]]]));
      }
      // 하단 베이스 프레임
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
    desc: '1면 사다리꼴 14분할 설계 → 6면 전개도 · 3D 점등 램프 실시간 연동',
    buildDoc: () => {
      // 사다리꼴 (topW=48 @ y=8 -> x=32..80, botW=102 @ y=144 -> x=5..107)
      const cx = 56;
      const xAt = (y, frac) => {
        const t = (y - 8) / (144 - 8);
        const half = (48 + (102 - 48) * t) / 2;
        return cx + half * frac;
      };
      const cells = [
        // 상단 갓 테두리 2분할
        makeCell(1, '상단 좌', 'gf_amber_honey', [[xAt(8, -1), 8], [cx, 8], [cx, 30], [xAt(30, -1), 30]]),
        makeCell(2, '상단 우', 'gf_amber_honey', [[cx, 8], [xAt(8, 1), 8], [xAt(30, 1), 30], [cx, 30]]),
        // 모로칸 아치 중앙 주얼 (다이아 4분할)
        makeCell(3, '중앙 주얼 상좌', 'gf_rose_pink', [[cx, 30], [cx, 66], [xAt(66, -0.58), 66], [xAt(44, -0.42), 44]]),
        makeCell(4, '중앙 주얼 상우', 'gf_rose_pink', [[cx, 30], [xAt(44, 0.42), 44], [xAt(66, 0.58), 66], [cx, 66]]),
        makeCell(5, '중앙 주얼 하좌', 'gf_butter_yellow', [[cx, 66], [cx, 108], [xAt(96, -0.45), 96], [xAt(66, -0.58), 66]]),
        makeCell(6, '중앙 주얼 하우', 'gf_butter_yellow', [[cx, 66], [xAt(66, 0.58), 66], [xAt(96, 0.45), 96], [cx, 108]]),
        // 좌/우 상단 배경
        makeCell(7, '측면 상좌', 'gf_mint_water', [[xAt(30, -1), 30], [cx, 30], [xAt(44, -0.42), 44], [xAt(66, -0.58), 66], [xAt(66, -1), 66]]),
        makeCell(8, '측면 상우', 'gf_mint_water', [[cx, 30], [xAt(30, 1), 30], [xAt(66, 1), 66], [xAt(66, 0.58), 66], [xAt(44, 0.42), 44]]),
        // 좌/우 하단 배경
        makeCell(9, '측면 하좌', 'gf_sky_clear', [[xAt(66, -1), 66], [xAt(66, -0.58), 66], [xAt(96, -0.45), 96], [cx, 108], [xAt(118, -1), 118]]),
        makeCell(10, '측면 하우', 'gf_sky_clear', [[xAt(66, 0.58), 66], [xAt(66, 1), 66], [xAt(118, 1), 118], [cx, 108], [xAt(96, 0.45), 96]]),
        // 하단 스커트 4분할
        makeCell(11, '스커트 1', 'gf_sage_marble', [[xAt(118, -1), 118], [xAt(118, -0.45), 118], [xAt(144, -0.48), 144], [xAt(144, -1), 144]]),
        makeCell(12, '스커트 2', 'gf_amber_honey', [[xAt(118, -0.45), 118], [cx, 108], [cx, 144], [xAt(144, -0.48), 144]]),
        makeCell(13, '스커트 3', 'gf_amber_honey', [[cx, 108], [xAt(118, 0.45), 118], [xAt(144, 0.48), 144], [cx, 144]]),
        makeCell(14, '스커트 4', 'gf_sage_marble', [[xAt(118, 0.45), 118], [xAt(118, 1), 118], [xAt(144, 1), 144], [xAt(144, 0.48), 144]])
      ];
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
        cells,
        extraLines: [],
        holes: []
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
        isMirror: Boolean(preset.isMirror)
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

// =====================================================================
// 4. 진짜 스테인드글라스 PBR 필름 질감 & 메탈릭 납선 입체 베벨 렌더러
// =====================================================================
function hexToRgb(hex = '#888888') {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '8');
  return [parseInt(full.slice(0, 2), 16) || 120, parseInt(full.slice(2, 4), 16) || 120, parseInt(full.slice(4, 6), 16) || 120];
}

function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function paintGlassFilmCellPBR(ctx, pts, film, opts = {}) {
  if (!pts || pts.length < 3) return;
  const { isMirror = false, backlit = false, lightAngleDeg = 35, scale = 1, offX = 0, offY = 0, seed = 1 } = opts;

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = offX + p.x * scale;
    const py = offY + p.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();

  const bb = polyBounds(pts);
  const x0 = offX + bb.minX * scale;
  const y0 = offY + bb.minY * scale;
  const bw = Math.max(8, bb.w * scale);
  const bh = Math.max(8, bb.h * scale);

  if (isMirror) {
    const gm = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
    gm.addColorStop(0, '#E8EEF5');
    gm.addColorStop(0.28, '#FFFFFF');
    gm.addColorStop(0.52, '#CBD5E1');
    gm.addColorStop(0.72, '#F1F5F9');
    gm.addColorStop(1, '#94A3B8');
    ctx.fillStyle = gm;
    ctx.fill();
    ctx.clip();
    // 사선 거울 반사광 스트립
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.moveTo(x0 + bw * 0.15, y0);
    ctx.lineTo(x0 + bw * 0.36, y0);
    ctx.lineTo(x0 + bw * 0.05, y0 + bh);
    ctx.lineTo(x0 - bw * 0.16, y0 + bh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  const f = film || GLASS_DEFAULT_FILMS[0];
  const typeMeta = GLASS_FILM_TYPES.find((t) => t.id === f.type) || GLASS_FILM_TYPES[0];
  const baseAlpha = backlit ? Math.min(0.95, typeMeta.opacity + 0.24) : Math.min(0.92, typeMeta.opacity + 0.14);

  // 1) 베이스 유리 색감 그라데이션 (광원 방향 반영)
  const rad = (lightAngleDeg * Math.PI) / 180;
  const gx0 = x0 + bw * 0.5 - Math.cos(rad) * bw * 0.65;
  const gy0 = y0 + bh * 0.5 - Math.sin(rad) * bh * 0.65;
  const gx1 = x0 + bw * 0.5 + Math.cos(rad) * bw * 0.65;
  const gy1 = y0 + bh * 0.5 + Math.sin(rad) * bh * 0.65;

  const gr = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
  gr.addColorStop(0, rgba(f.color2 || f.color, baseAlpha));
  gr.addColorStop(0.45, rgba(f.color, baseAlpha));
  gr.addColorStop(1, rgba(f.color, Math.min(0.98, baseAlpha + 0.14)));
  ctx.fillStyle = gr;
  ctx.fill();

  ctx.clip();

  // 2) 필름 재질별 프로시저럴 유리 텍스처
  if (f.type === 'waterglass') {
    // 물결 굴절 파동 하이라이트
    for (let k = -2; k < 10; k++) {
      const yy = y0 + (k / 8) * bh;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.34)' : rgba(f.color, 0.22);
      ctx.lineWidth = Math.max(1.2, bw * 0.025);
      ctx.beginPath();
      ctx.moveTo(x0 - 8, yy);
      ctx.bezierCurveTo(x0 + bw * 0.33, yy - 6, x0 + bw * 0.66, yy + 6, x0 + bw + 8, yy);
      ctx.stroke();
    }
  } else if (f.type === 'marble') {
    // 천연 스테인드글라스 성당 마블 스트릭
    for (let k = 0; k < 5; k++) {
      const t = (k + 0.5) / 5;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.38)' : rgba(f.color2 || '#FFFFFF', 0.32);
      ctx.lineWidth = Math.max(2, bw * (0.04 + (k % 3) * 0.02));
      ctx.beginPath();
      ctx.moveTo(x0 - 6, y0 + bh * t);
      ctx.quadraticCurveTo(x0 + bw * 0.45, y0 + bh * (t - 0.16), x0 + bw + 6, y0 + bh * (t + 0.12));
      ctx.stroke();
    }
  } else if (f.type === 'gluechip') {
    // 서리 글루칩 크리스탈 난반사
    for (let k = 0; k < 14; k++) {
      const rx = x0 + ((Math.sin(k * 71.3 + seed) * 0.5 + 0.5) * bw);
      const ry = y0 + ((Math.cos(k * 43.7 + seed) * 0.5 + 0.5) * bh);
      const rr = Math.max(3, Math.min(bw, bh) * 0.16);
      const cg = ctx.createRadialGradient(rx, ry, 0.5, rx, ry, rr);
      cg.addColorStop(0, 'rgba(255,255,255,0.46)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.type === 'transparent') {
    // 클리어 썬캐처 유리 광택
    const sheen = ctx.createLinearGradient(x0, y0, x0 + bw * 0.85, y0 + bh * 0.85);
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.06)');
    sheen.addColorStop(0.68, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x0, y0, bw, bh);
  }

  // 3) 점등 / 역광 내부 투과 발광 (Backlit Glow)
  if (backlit && f.type !== 'opaque') {
    const cx = x0 + bw * 0.5, cy = y0 + bh * 0.5;
    const gl = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(bw, bh) * 0.72);
    gl.addColorStop(0, 'rgba(255,250,220,0.45)');
    gl.addColorStop(0.55, rgba(f.color2 || f.color, 0.22));
    gl.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = gl;
    ctx.fillRect(x0, y0, bw, bh);
  }

  // 4) 유리 내부 미세 베벨 엣지 음영 (납선 아래 입체감)
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1.2, scale * 0.8);
  ctx.stroke();

  ctx.restore();
}

// 메탈릭 리드선(납선) 3층 입체 베벨 스트로크
export function paintMetallicLeadPath(ctx, pts, leadColor, widthPx, closed = true, scale = 1, offX = 0, offY = 0) {
  if (!pts || pts.length < 2) return;
  const lc = leadColor || GLASS_LEADLINE_COLORS[2];
  const trace = () => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = offX + p.x * scale;
      const py = offY + p.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    if (closed) ctx.closePath();
  };

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 층 1: 양각 납선 하단 소프트 섀도우
  ctx.shadowColor = 'rgba(0,0,0,0.34)';
  ctx.shadowBlur = Math.max(2, widthPx * 0.65);
  ctx.shadowOffsetX = widthPx * 0.16;
  ctx.shadowOffsetY = widthPx * 0.24;
  ctx.strokeStyle = lc.lo || '#27272A';
  ctx.lineWidth = widthPx;
  trace();
  ctx.stroke();

  // 층 2: 메인 메탈 바디
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = lc.hex || '#B89552';
  ctx.lineWidth = Math.max(1, widthPx * 0.78);
  trace();
  ctx.stroke();

  // 층 3: 상단 중앙 30% 메탈릭 하이라이트 능선
  ctx.strokeStyle = lc.hi || '#FEF3C7';
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(0.7, widthPx * 0.28);
  trace();
  ctx.stroke();

  ctx.restore();
}

// =====================================================================
// 5. 도안 전체 고해상도 텍스처(투명 알파 누끼 포함) 합성 — 3D · 룩북 · 전개도 공용!
// =====================================================================
export function renderGlassArtworkToCanvas(ctx, doc, filmsMap, opts = {}) {
  const {
    offX = 0,
    offY = 0,
    scale = 1,
    backlit = false,
    lightAngleDeg = 35,
    showNumbers = false,
    showAcrylicCut = false,
    showOrderSteps = false,
    selectedCellId = null,
    acrylicOutline = null,
    clearBg = false,
    renderAcrylicBody = true
  } = opts;

  const outline = acrylicOutline || computeAcrylicCutOutline(doc);
  const leadColor = GLASS_LEADLINE_COLORS.find((c) => c.id === doc.leadColorId) || GLASS_LEADLINE_COLORS[2];
  const leadPx = Math.max(1.8, (Number(doc.leadMm) || 3.0) * scale * 0.72);

  if (clearBg) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }

  // 1) 투명 아크릴 판재 본체 (정확히 도안 누끼 또는 프레임 모양 그대로 커팅!)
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

    // 3mm 투명 아크릴 미세 유광 틴트
    const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
    const ag = ctx.createLinearGradient(offX + bb.minX * scale, offY + bb.minY * scale, offX + bb.maxX * scale, offY + bb.maxY * scale);
    ag.addColorStop(0, 'rgba(255,255,255,0.42)');
    ag.addColorStop(0.5, 'rgba(226,240,248,0.16)');
    ag.addColorStop(1, 'rgba(255,255,255,0.34)');
    ctx.fillStyle = ag;
    ctx.fill();

    // 3mm 아크릴 레이저 커팅 단면 광택 엣지
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = Math.max(1.4, scale * 0.9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(100,130,150,0.35)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // 2) 모든 유리 필름 셀 렌더링 (PBR 질감 + 투과광)
  (doc.cells || []).forEach((cell, idx) => {
    const film = filmsMap[cell.filmId] || GLASS_DEFAULT_FILMS[0];
    paintGlassFilmCellPBR(ctx, cell.points, film, {
      isMirror: cell.isMirror,
      backlit,
      lightAngleDeg,
      scale,
      offX,
      offY,
      seed: idx + 1
    });
  });

  // 3) 메탈릭 입체 납선 렌더링 (모든 셀 경계 + 추가 장식 납선)
  (doc.cells || []).forEach((cell) => {
    paintMetallicLeadPath(ctx, cell.points, leadColor, leadPx, true, scale, offX, offY);
  });
  (doc.extraLines || []).forEach((ln) => {
    paintMetallicLeadPath(ctx, ln.points, leadColor, leadPx * 0.85, false, scale, offX, offY);
  });

  // 4) 아크릴 타공 홀 (실제 뚫린 구멍 + 금속 O링/안전거리 표시)
  (doc.holes || []).forEach((h) => {
    const hx = offX + h.x * scale;
    const hy = offY + h.y * scale;
    const hr = Math.max(2.5, ((h.diaMm || 3.5) / 2) * scale);
    ctx.save();
    ctx.fillStyle = 'rgba(245,248,252,0.92)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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

  // 5) 아크릴 레이저 커팅선 (빨간 실선 0.1mm 표시)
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

  // 6) 선택된 셀 강조 + 정점 핸들
  if (selectedCellId) {
    const sel = (doc.cells || []).find((c) => c.id === selectedCellId);
    if (sel && sel.points?.length >= 3) {
      ctx.save();
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      sel.points.forEach((p, i) => {
        const px = offX + p.x * scale;
        const py = offY + p.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      sel.points.forEach((p) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(offX + p.x * scale, offY + p.y * scale, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  // 7) 셀 번호(#1~N) 또는 납선 작업 순서 배지
  if (showNumbers || showOrderSteps) {
    (doc.cells || []).forEach((cell, idx) => {
      if (cell.isMirror) return;
      const c = polyCentroid(cell.points);
      const area = polyAreaMm2(cell.points);
      if (area < 28) return;
      const cx = offX + c.x * scale;
      const cy = offY + c.y * scale;
      const r = Math.max(7.5, Math.min(11, Math.sqrt(area) * scale * 0.22));
      ctx.save();
      ctx.fillStyle = showOrderSteps ? '#0F766E' : 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = showOrderSteps ? '#FFFFFF' : '#1E293B';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = showOrderSteps ? '#FFFFFF' : '#0F172A';
      ctx.font = `800 ${Math.round(r * 1.12)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cell.num || idx + 1), cx, cy + 0.5);
      ctx.restore();
    });
  }
}

// =====================================================================
// 6. 글라스아트 물량 & 원가 정밀 엔지니어링 계산 (필름지 +1.5mm 여유 / 납선 +15% 로스)
// =====================================================================
export function computeGlassBillOfMaterials(doc, filmsMap) {
  const formMeta = GLASS_FORM_PRESETS.find((f) => f.id === doc.formId) || GLASS_FORM_PRESETS[0];
  const panels = formMeta.panels || 1;
  const byFilm = new Map();
  let singleAreaMm2 = 0;
  let singleLeadMm = 0;

  (doc.cells || []).forEach((cell, idx) => {
    if (cell.isMirror) return;
    const area = polyAreaMm2(cell.points);
    const perim = polyPerimeterMm(cell.points, true);
    // 인접 셀 공유 경계 보정 (공유선은 1회 부착하므로 0.62 계수 + 외곽선)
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
    // 실제 뒷면 필름 재단 시 사방 +1.5mm 여유 적용 면적
    row.cutAreaCm2 += (area + perim * 1.5) / 100;
    row.cellNums.push(cell.num || idx + 1);
  });

  (doc.extraLines || []).forEach((ln) => {
    singleLeadMm += polyPerimeterMm(ln.points, false);
  });

  const outline = computeAcrylicCutOutline(doc);
  const outerPerimMm = polyPerimeterMm(outline, true);
  // 외곽 테두리 마감 납선 + 입체물 코너 접합 납선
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
  const filmCost = Math.round(totalFilmCm2 * 18); // 1cm² 약 18원
  const acrylicCost = Math.round(((doc.boardW * doc.boardH) / 100) * panels * 14);

  return {
    panels,
    cellCount: (doc.cells || []).length,
    totalCellsAllPanels: (doc.cells || []).length * panels,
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

// =====================================================================
// 7. 실사 창가 투광 & Caustics(스테인드글라스 빛그림자) 룩북 렌더러 (유치원 그림 0%!)
// =====================================================================
export function renderGlassPhotorealLookbook(canvas, doc, filmsMap, opts = {}) {
  if (!canvas || !doc) return;
  const {
    scene = 'window_sun', // 'window_sun' | 'day_night' | 'wood_stand'
    lightAzimuth = 32,    // 빛 각도 (-60 ~ 60)
    lightElevation = 35,  // 빛 고도 (15 ~ 70)
    ratio = '4:5',        // '1:1' | '4:5' | '9:16'
    brandTag = '@blossom_topper_',
    subtitle = '원데이 클래스 · 맞춤 주문제작'
  } = opts;

  const W = 900;
  const H = ratio === '1:1' ? 900 : ratio === '9:16' ? 1440 : 1125;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();

  // 먼저 실제 도안만 투명 오프스크린 캔버스에 고해상도 렌더링 (도안 누끼 100% 반영!)
  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW, y: doc.boardH }]);
  const artW = Math.max(40, bb.w);
  const artH = Math.max(40, bb.h);

  const spriteScale = 4.2;
  const spW = Math.ceil((artW + 16) * spriteScale);
  const spH = Math.ceil((artH + 16) * spriteScale);
  const artDay = document.createElement('canvas');
  artDay.width = spW; artDay.height = spH;
  renderGlassArtworkToCanvas(artDay.getContext('2d'), doc, filmsMap, {
    offX: (-bb.minX + 8) * spriteScale,
    offY: (-bb.minY + 8) * spriteScale,
    scale: spriteScale,
    backlit: false,
    lightAngleDeg: lightAzimuth,
    acrylicOutline: outline,
    clearBg: true
  });

  const artNight = document.createElement('canvas');
  artNight.width = spW; artNight.height = spH;
  renderGlassArtworkToCanvas(artNight.getContext('2d'), doc, filmsMap, {
    offX: (-bb.minX + 8) * spriteScale,
    offY: (-bb.minY + 8) * spriteScale,
    scale: spriteScale,
    backlit: true,
    lightAngleDeg: lightAzimuth,
    acrylicOutline: outline,
    clearBg: true
  });

  // 실제 도안의 스테인드글라스 투과광(Caustics) 맵 생성 — 회벽에 비치는 진짜 컬러 빛그림자!
  const causticsCanvas = document.createElement('canvas');
  causticsCanvas.width = spW; causticsCanvas.height = spH;
  const cctx = causticsCanvas.getContext('2d');
  (doc.cells || []).forEach((cell) => {
    if (cell.isMirror) return;
    const film = filmsMap[cell.filmId] || GLASS_DEFAULT_FILMS[0];
    const tm = GLASS_FILM_TYPES.find((t) => t.id === film.type) || GLASS_FILM_TYPES[0];
    if (tm.lightPass < 15) return;
    cctx.beginPath();
    cell.points.forEach((p, i) => {
      const px = (p.x - bb.minX + 8) * spriteScale;
      const py = (p.y - bb.minY + 8) * spriteScale;
      if (i === 0) cctx.moveTo(px, py);
      else cctx.lineTo(px, py);
    });
    cctx.closePath();
    cctx.fillStyle = rgba(film.color, (tm.lightPass / 100) * 0.68);
    cctx.fill();
  });

  // 작품 화면 배치 치수
  const maxDrawW = W * 0.54;
  const maxDrawH = H * 0.50;
  const fitR = Math.min(maxDrawW / spW, maxDrawH / spH);
  const dw = spW * fitR;
  const dh = spH * fitR;
  const dx = (W - dw) / 2;
  const dy = scene === 'wood_stand' ? H * 0.22 : H * 0.20;

  if (scene === 'window_sun') {
    // 1) 감성 유로피안 석고/회벽 + 창틀 자연광 그라데이션
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#F6F1E9');
    bg.addColorStop(0.55, '#EBE3D6');
    bg.addColorStop(1, '#DCD1C0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 창살 대각선 자연광(Window Blinds Shaft)
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#FFFDF7';
    for (let i = -1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W * (0.1 + i * 0.28), 0);
      ctx.lineTo(W * (0.24 + i * 0.28), 0);
      ctx.lineTo(W * (0.04 + i * 0.28) + lightAzimuth * 4, H * 0.85);
      ctx.lineTo(W * (-0.10 + i * 0.28) + lightAzimuth * 4, H * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 하단 원목 창가 선반
    const shelfY = H * 0.82;
    const wg = ctx.createLinearGradient(0, shelfY, 0, H);
    wg.addColorStop(0, '#C7A683');
    wg.addColorStop(0.18, '#B28E6B');
    wg.addColorStop(1, '#8D6B4A');
    ctx.fillStyle = wg;
    ctx.fillRect(0, shelfY, W, H - shelfY);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, shelfY, W, 3);

    // 2) 뒤쪽 회벽에 투사되는 진짜 스테인드글라스 컬러 Caustics 빛그림자 (각도·고도 실시간!)
    const castDx = lightAzimuth * 2.4;
    const castDy = (75 - lightElevation) * 2.2;
    ctx.save();
    ctx.filter = 'blur(11px)';
    ctx.globalAlpha = 0.72;
    ctx.drawImage(causticsCanvas, dx + castDx, dy + castDy, dw * 1.06, dh * 1.06);
    ctx.filter = 'blur(4px)';
    ctx.globalAlpha = 0.36;
    ctx.drawImage(causticsCanvas, dx + castDx * 0.85, dy + castDy * 0.85, dw * 1.03, dh * 1.03);
    ctx.restore();

    // 3) 황동 썬캐처 체인 & O링 (실제 타공 위치와 정확히 연결!)
    const hole = (doc.holes || [])[0];
    const hangX = hole ? dx + ((hole.x - bb.minX + 8) * spriteScale) * fitR : W / 2;
    const hangY = hole ? dy + ((hole.y - bb.minY + 8) * spriteScale) * fitR : dy + 16;
    ctx.save();
    ctx.strokeStyle = '#B89552';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(hangX, 0);
    ctx.lineTo(hangX, hangY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(hangX, hangY - 4, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4) 실제 도안 누끼 커팅된 아크릴 작품 본체 (소프트 섀도우 + 투명 광택)
    ctx.save();
    ctx.shadowColor = 'rgba(42,32,20,0.24)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = castDx * 0.18;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(artDay, dx, dy, dw, dh);
    ctx.restore();
  } else if (scene === 'day_night') {
    const midX = W / 2;
    // 좌측: 밝은 창가 자연광
    const dayBg = ctx.createLinearGradient(0, 0, midX, H);
    dayBg.addColorStop(0, '#FAF7F2');
    dayBg.addColorStop(1, '#E9E1D4');
    ctx.fillStyle = dayBg;
    ctx.fillRect(0, 0, midX, H);

    // 우측: 어두운 밤 2700K 무드등 점등
    const nightBg = ctx.createRadialGradient(midX + 60, dy + dh * 0.5, 20, midX + 60, dy + dh * 0.5, W * 0.72);
    nightBg.addColorStop(0, '#2C2115');
    nightBg.addColorStop(0.55, '#131620');
    nightBg.addColorStop(1, '#080A0F');
    ctx.fillStyle = nightBg;
    ctx.fillRect(midX, 0, midX, H);

    // 좌측 주간 렌더링
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, midX, H); ctx.clip();
    ctx.save();
    ctx.filter = 'blur(10px)';
    ctx.globalAlpha = 0.52;
    ctx.drawImage(causticsCanvas, dx + 38, dy + 46, dw * 1.04, dh * 1.04);
    ctx.restore();
    ctx.shadowColor = 'rgba(30,24,18,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(artDay, dx, dy, dw, dh);
    ctx.restore();

    // 우측 야간 2700K 스테인드글라스 발광 렌더링
    ctx.save();
    ctx.beginPath(); ctx.rect(midX, 0, midX, H); ctx.clip();
    ctx.save();
    ctx.filter = 'blur(34px)';
    ctx.globalAlpha = 0.92;
    ctx.drawImage(causticsCanvas, dx - 18, dy - 18, dw + 36, dh + 36);
    ctx.restore();
    ctx.drawImage(artNight, dx, dy, dw, dh);
    ctx.restore();

    // 중앙 분할 골드 라인 + 배지
    ctx.strokeStyle = '#EAB308';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(midX, 0); ctx.lineTo(midX, H); ctx.stroke();

    const drawTag = (tx, ty, txt, dark) => {
      ctx.fillStyle = dark ? '#F59E0B' : '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(tx, ty, 196, 40, 20); ctx.fill();
      ctx.fillStyle = dark ? '#0F172A' : '#1E293B';
      ctx.font = '800 18px Pretendard, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(txt, tx + 98, ty + 26);
    };
    drawTag(36, 36, 'DAY · 자연광 투과', false);
    drawTag(W - 232, 36, 'NIGHT · 2700K 점등', true);
  } else {
    // wood_stand: 원목 스탠드 테이블 룩북
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.35, 40, W * 0.5, H * 0.5, W * 0.8);
    bg.addColorStop(0, '#FDFBF8');
    bg.addColorStop(1, '#E6DDD0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const tableY = dy + dh + 14;
    const tg = ctx.createLinearGradient(0, tableY, 0, H);
    tg.addColorStop(0, '#DFD3C3');
    tg.addColorStop(1, '#C5B49D');
    ctx.fillStyle = tg;
    ctx.fillRect(0, tableY, W, H - tableY);

    // 테이블 위 색유리 반사광
    ctx.save();
    ctx.filter = 'blur(14px)';
    ctx.globalAlpha = 0.55;
    ctx.drawImage(causticsCanvas, dx + lightAzimuth * 1.4, tableY + 6, dw, dh * 0.28);
    ctx.restore();

    // 원목 스탠드 받침대 (홈 가공)
    const stW = Math.min(W * 0.58, dw * 0.92);
    const stX = (W - stW) / 2;
    const stY = dy + dh - 14;
    ctx.save();
    ctx.shadowColor = 'rgba(20,14,8,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 10;
    const wd = ctx.createLinearGradient(stX, stY, stX, stY + 46);
    wd.addColorStop(0, '#A97850');
    wd.addColorStop(0.5, '#8B5D38');
    wd.addColorStop(1, '#5D3C22');
    ctx.fillStyle = wd;
    ctx.beginPath();
    ctx.roundRect(stX, stY, stW, 44, 10);
    ctx.fill();
    ctx.restore();

    // 작품 본체 (원목 홈에 꽂힌 형태)
    ctx.save();
    ctx.shadowColor = 'rgba(30,22,14,0.22)';
    ctx.shadowBlur = 20;
    ctx.drawImage(artDay, dx, dy, dw, dh);
    ctx.restore();
  }

  // 하단 미니멀 부티크 캡션
  ctx.fillStyle = scene === 'day_night' ? 'rgba(255,255,255,0.85)' : '#2B241E';
  ctx.font = '800 28px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(doc.title || '블라썸 글라스아트', W / 2, H - 72);
  ctx.fillStyle = scene === 'day_night' ? 'rgba(255,255,255,0.62)' : 'rgba(43,36,30,0.62)';
  ctx.font = '600 18px Pretendard, sans-serif';
  ctx.fillText(`실측 ${Math.round(bb.w)}×${Math.round(bb.h)}mm · ${subtitle} · ${brandTag}`, W / 2, H - 38);

  ctx.restore();
}

// =====================================================================
// 8. 내 도안 실시간 반영 — 아크릴 재단 전개도 & 공학 치수 CAD 렌더러
// =====================================================================
export function renderGlassEngineeringNetCanvas(canvas, doc, filmsMap, opts = {}) {
  if (!canvas || !doc) return;
  const { isDark = false } = opts;
  const W = 860, H = 640;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  // 건축 청사진/CAD 배경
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

  // 상단 CAD 타이틀 블록
  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.font = '800 15px Pretendard, sans-serif';
  ctx.fillText(`ACRYLIC LASER CUT & PANEL NET — ${doc.title}`, 28, 34);
  ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
  ctx.font = '600 11.5px monospace';
  ctx.fillText(
    `FORM: ${formMeta.label} (${panels} PANELS)  |  REAL SIZE: ${bb.w.toFixed(1)} × ${bb.h.toFixed(1)} mm  |  ACRYLIC 3.0T CLEAR  |  RED = LASER CUT`,
    28,
    54
  );

  // 도안 + 아크릴 커팅선 패널 렌더러
  const drawOnePanel = (px, py, boxW, boxH, label) => {
    const sc = Math.min((boxW - 36) / Math.max(20, bb.w), (boxH - 46) / Math.max(20, bb.h));
    const ox = px + (boxW - bb.w * sc) / 2 - bb.minX * sc;
    const oy = py + (boxH - 22 - bb.h * sc) / 2 - bb.minY * sc + 8;

    // 패널 박스 프레임
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#DCE3E8';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, boxW, boxH);

    // 실제 도안 + 빨간 레이저 컷팅선 + 타공 십자선
    renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
      offX: ox,
      offY: oy,
      scale: sc,
      backlit: false,
      showNumbers: panels === 1,
      showAcrylicCut: true,
      acrylicOutline: outline,
      renderAcrylicBody: true
    });

    // 가로/세로 정밀 치수 보조선
    const lx0 = ox + bb.minX * sc, lx1 = ox + bb.maxX * sc;
    const ly0 = oy + bb.minY * sc, ly1 = oy + bb.maxY * sc;
    ctx.strokeStyle = '#0F766E';
    ctx.fillStyle = '#0F766E';
    ctx.lineWidth = 1;
    // 하단 가로 치수
    const dimY = ly1 + 12;
    ctx.beginPath(); ctx.moveTo(lx0, dimY); ctx.lineTo(lx1, dimY); ctx.stroke();
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`W ${bb.w.toFixed(1)}mm`, (lx0 + lx1) / 2, dimY + 11);
    // 좌측 세로 치수
    ctx.textAlign = 'left';
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.fillText(label, px + 8, py + 16);
    ctx.fillStyle = '#0F766E';
    ctx.textAlign = 'right';
    ctx.fillText(`H ${bb.h.toFixed(1)}mm`, px + boxW - 8, py + 16);
    ctx.textAlign = 'left';
  };

  if (panels === 1) {
    // 단일 아크릴 판: 좌측 대형 정밀 커팅 도면 + 우측 타공/스펙 카드
    drawOnePanel(28, 74, 520, 536, `PANEL #1 (${formMeta.id === 'diecut' ? 'DIE-CUT 누끼' : formMeta.label})`);

    const sx = 568, sy = 74, sw = 264;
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
      ctx.font = '700 11.5px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v, sx + sw - 16, ry);
      ctx.textAlign = 'left';
      ry += 28;
    });

    // 타공 안전검수
    ctx.fillStyle = '#0F766E';
    ctx.font = '800 11.5px Pretendard, sans-serif';
    ctx.fillText('타공 좌표 · 파손 안전 검수', sx + 16, ry + 18);
    (doc.holes || []).forEach((h, i) => {
      const distEdge = Math.min(h.x - bb.minX, bb.maxX - h.x, h.y - bb.minY, bb.maxY - h.y);
      const safe = distEdge >= 5;
      ctx.fillStyle = safe ? '#059669' : '#E11D48';
      ctx.font = '700 10.5px monospace';
      ctx.fillText(`#${i + 1} (${h.x.toFixed(1)}, ${h.y.toFixed(1)}) Ø${h.diaMm}mm · ${safe ? '안전' : '파손주의!'}`, sx + 16, ry + 40 + i * 20);
    });
  } else {
    // 다면 입체 전개도 (6각 등갓 / 4면 무드등 / 5면 티슈케이스) — 내가 그린 도안이 전 면에 실시간 배치!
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

// =====================================================================
// 9. A4 1:1 DIY 키트 · 시트지 재단표 · 납선 물량표 렌더링
// =====================================================================
export function renderGlassDiyKitA4Canvas(canvas, doc, filmsMap, bom, brandTag = '@blossom_topper_') {
  if (!canvas || !doc) return;
  const W = 840, H = 1188; // A4 비율 (1:1.414)
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // 상단 헤더
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 22px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(doc.title || '블라썸 글라스아트 원데이 도안', W / 2, 54);

  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 12px monospace';
  ctx.fillText(
    `REAL SIZE ${bb.w.toFixed(1)}×${bb.h.toFixed(1)}mm · ${bom.panels} PANELS · LEAD ${doc.leadMm}mm (${bom.totalLeadWithLossM}m) · ${brandTag}`,
    W / 2,
    78
  );

  // 메인 도안 박스 (실측 비율 정확히 유지)
  const boxX = 44, boxY = 98, boxW = W - 88, boxH = 660;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // A4 210mm 폭 기준 1:1 픽셀 스케일 (4px = 1mm -> 840px = 210mm!)
  const pxPerMm = Math.min(4.0, (boxW - 40) / Math.max(40, bb.w), (boxH - 48) / Math.max(40, bb.h));
  const ox = boxX + (boxW - bb.w * pxPerMm) / 2 - bb.minX * pxPerMm;
  const oy = boxY + (boxH - bb.h * pxPerMm) / 2 - bb.minY * pxPerMm;

  renderGlassArtworkToCanvas(ctx, doc, filmsMap, {
    offX: ox,
    offY: oy,
    scale: pxPerMm,
    backlit: false,
    showNumbers: true,
    showAcrylicCut: true,
    acrylicOutline: outline,
    renderAcrylicBody: true
  });

  // 50mm(5cm) 실측 검수 눈금자
  const rX = boxX + 20, rY = boxY + boxH - 22;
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
  ctx.font = '700 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SCALE CHECK 50mm (${pxPerMm >= 3.95 ? '1:1 실측' : '축소 맞춤'})`, rX, rY - 10);

  // 하단 좌측: 사용 필름지 색상 키 & 재단 면적(+1.5mm 여유)
  const botY = 782;
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 14px Pretendard, sans-serif';
  ctx.fillText(`시트지(유리 필름) 색상별 재단 내역 (${bom.filmRows.length}색 · 총 ${bom.totalFilmCm2}cm²)`, 44, botY);

  const cols = 2;
  bom.filmRows.slice(0, 10).forEach((row, idx) => {
    const col = idx % cols;
    const rIdx = Math.floor(idx / cols);
    const rx = 44 + col * 384;
    const ry = botY + 16 + rIdx * 48;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.beginPath(); ctx.roundRect(rx, ry, 368, 40, 8); ctx.fill(); ctx.stroke();

    ctx.fillStyle = row.film.color;
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath(); ctx.roundRect(rx + 8, ry + 8, 24, 24, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 12px Pretendard, sans-serif';
    ctx.fillText(`${row.film.name} (${row.film.code || ''})`, rx + 42, ry + 18);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 10.5px monospace';
    ctx.fillText(`셀 #${row.cellNums.join(',')} · 재단 ${row.cutAreaCm2}cm² (+1.5mm)`, rx + 42, ry + 33);
  });

  // 하단 제작 순서 안내
  const gY = 1068;
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath(); ctx.roundRect(44, gY, W - 88, 86, 10); ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 12px Pretendard, sans-serif';
  ctx.fillText('글라스아트 제작 표준 공정 (블라썸토퍼)', 60, gY + 22);
  ctx.fillStyle = '#334155';
  ctx.font = '600 11px Pretendard, sans-serif';
  ctx.fillText('1. 아크릴 보호필름 제거 후 도안 위에 고정 → [뒷면]에 번호별 시트지를 +1.5mm 여유로 잘라 기포 없이 부착', 60, gY + 42);
  ctx.fillText('2. 아크릴을 뒤집어 [앞면] 작업: ① 짧은 내부 곡선 납선 → ② 교차부 겹침 컷팅 → ③ 긴 직선 → ④ 외곽 테두리 마감', 60, gY + 60);
  ctx.fillText(`3. 총 납선 예상 소요: ${doc.leadMm}mm × ${bom.totalLeadWithLossM}m (+15% 로스 포함) · 추정 재료원가 ${bom.estimatedCostKRW.toLocaleString()}원`, 60, gY + 76);
}

// =====================================================================
// 10. 아크릴 레이저 공장 발주 1:1 SVG & AutoCAD R12 DXF 생성기
// =====================================================================
export function buildGlassMasterOrderSvg(doc, filmsMap, opts = {}) {
  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const pad = 6;
  const w = Number((bb.w + pad * 2).toFixed(2));
  const h = Number((bb.h + pad * 2).toFixed(2));
  const ox = -bb.minX + pad;
  const oy = -bb.minY + pad;
  const toPts = (pts) => pts.map((p) => `${(p.x + ox).toFixed(2)},${(p.y + oy).toFixed(2)}`).join(' ');
  const leadCol = (GLASS_LEADLINE_COLORS.find((c) => c.id === doc.leadColorId) || GLASS_LEADLINE_COLORS[2]).hex;

  const cutSvg = outline.length >= 3
    ? `<polygon points="${toPts(outline)}" fill="none" stroke="#FF0000" stroke-width="0.1" />`
    : '';
  const holesSvg = (doc.holes || [])
    .map((hl) => `<circle cx="${(hl.x + ox).toFixed(2)}" cy="${(hl.y + oy).toFixed(2)}" r="${((hl.diaMm || 3.5) / 2).toFixed(2)}" fill="none" stroke="#FF0000" stroke-width="0.1" />`)
    .join('\n    ');
  const cellsSvg = (doc.cells || [])
    .map((c) => {
      const f = filmsMap[c.filmId] || GLASS_DEFAULT_FILMS[0];
      return `<polygon id="CELL_${c.num}" points="${toPts(c.points)}" fill="${c.isMirror ? '#E2E8F0' : f.color}" fill-opacity="0.72" stroke="none" />`;
    })
    .join('\n    ');
  const leadSvg = [
    ...(doc.cells || []).map((c) => `<polygon points="${toPts(c.points)}" fill="none" stroke="${leadCol}" stroke-width="${doc.leadMm || 3}" stroke-linejoin="round" />`),
    ...(doc.extraLines || []).map((l) => `<polyline points="${toPts(l.points)}" fill="none" stroke="${leadCol}" stroke-width="${doc.leadMm || 3}" stroke-linecap="round" />`)
  ].join('\n    ');

  const wm = opts.watermarkXml || '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  <g id="01_FILM_CELLS">
    ${cellsSvg}
  </g>
  <g id="02_LEAD_LINES">
    ${leadSvg}
  </g>
  <g id="03_ACRYLIC_LASER_CUT_RED">
    ${cutSvg}
    ${holesSvg}
  </g>${wm}
</svg>`;
}

export function buildGlassMasterOrderDxf(doc) {
  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW || 210, y: doc.boardH || 297 }]);
  const polylines = [];
  if (outline.length >= 3) {
    polylines.push({ layer: 'CUT_OUTER', closed: true, points: outline });
  }
  (doc.holes || []).forEach((h) => {
    const r = (h.diaMm || 3.5) / 2;
    const pts = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r };
    });
    polylines.push({ layer: 'CUT_OUTER', closed: true, points: pts });
  });
  (doc.cells || []).forEach((c) => {
    polylines.push({ layer: 'SCORE', closed: true, points: c.points });
  });
  return buildTrueSilhouetteDxfR12(polylines, Math.max(doc.boardH || 180, bb.maxY + 10));
}

// =====================================================================
// 11. WebGL 3D 실물 씬 빌더 — 내가 그린 실제 도안(누끼 투명 알파 포함!)을 3D 아크릴/등갓/무드등에 직접 매핑!
// =====================================================================
export function buildGlassReal3DScene(THREE, root, bundle, doc, filmsMap, opts = {}) {
  const { backlit = false, lightColor = '#FBBF24' } = opts;
  const outline = computeAcrylicCutOutline(doc);
  const bb = polyBounds(outline.length >= 3 ? outline : [{ x: 0, y: 0 }, { x: doc.boardW, y: doc.boardH }]);
  const artW = Math.max(40, bb.w);
  const artH = Math.max(40, bb.h);

  // 고해상도 1024px 텍스처 + 알파 누끼 캔버스 생성
  const texCanvas = document.createElement('canvas');
  const texSize = 1024;
  texCanvas.width = texSize;
  texCanvas.height = texSize;
  const sc = Math.min((texSize - 40) / artW, (texSize - 40) / artH);
  const ox = (texSize - artW * sc) / 2 - bb.minX * sc;
  const oy = (texSize - artH * sc) / 2 - bb.minY * sc;
  renderGlassArtworkToCanvas(texCanvas.getContext('2d'), doc, filmsMap, {
    offX: ox,
    offY: oy,
    scale: sc,
    backlit,
    acrylicOutline: outline,
    clearBg: true
  });

  const tex = new THREE.CanvasTexture(texCanvas);
  tex.needsUpdate = true;
  if (bundle?.textures) bundle.textures.push(tex);

  const glassMat = new THREE.MeshPhysicalMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(backlit ? lightColor : '#000000'),
    emissiveMap: backlit ? tex : null,
    emissiveIntensity: backlit ? 0.85 : 0
  });
  if (bundle?.materials) bundle.materials.push(glassMat);

  if (doc.formId === 'lamp_6') {
    // 실제 6각 등갓 3D (6개 사다리꼴 패널에 내 도안 텍스처 실시간 매핑!)
    const h3 = 2.6;
    const rTop = 0.72;
    const rBot = 1.52;
    const tilt = Math.atan2(rBot - rTop, h3);
    const panelW = (2 * Math.PI * ((rTop + rBot) / 2)) / 6 * 1.06;
    const geo = new THREE.PlaneGeometry(panelW, Math.hypot(h3, rBot - rTop));
    if (bundle?.geometries) bundle.geometries.push(geo);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rMid = (rTop + rBot) / 2;
      const mesh = new THREE.Mesh(geo, glassMat);
      mesh.position.set(Math.sin(ang) * rMid, 0.2, Math.cos(ang) * rMid);
      mesh.rotation.y = ang;
      mesh.rotateX(-tilt);
      root.add(mesh);
    }
    // 황동 소켓 캡 & 코드
    const capGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.28, 24);
    const brassMat = new THREE.MeshStandardMaterial({ color: '#C59B48', metalness: 0.85, roughness: 0.25 });
    const cap = new THREE.Mesh(capGeo, brassMat);
    cap.position.y = h3 / 2 + 0.3;
    root.add(cap);
    if (bundle?.geometries) bundle.geometries.push(capGeo);
    if (bundle?.materials) bundle.materials.push(brassMat);

    if (backlit) {
      const bulb = new THREE.PointLight(lightColor, 3.2, 8);
      bulb.position.set(0, 0.15, 0);
      root.add(bulb);
    }
  } else if (doc.formId === 'lantern_4' || doc.formId === 'tissue_5') {
    const size = doc.formId === 'tissue_5' ? 2.1 : 1.85;
    const h3 = doc.formId === 'tissue_5' ? 2.1 : 2.55;
    const geo = new THREE.PlaneGeometry(size, h3);
    if (bundle?.geometries) bundle.geometries.push(geo);
    const dirs = [
      [0, 0, size / 2, 0],
      [size / 2, 0, 0, Math.PI / 2],
      [0, 0, -size / 2, Math.PI],
      [-size / 2, 0, 0, -Math.PI / 2]
    ];
    dirs.forEach(([x, y, z, ry]) => {
      const m = new THREE.Mesh(geo, glassMat);
      m.position.set(x, y + 0.1, z);
      m.rotation.y = ry;
      root.add(m);
    });
    // 원목 베이스 받침
    const baseGeo = new THREE.BoxGeometry(size + 0.24, 0.22, size + 0.24);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#8C623D', roughness: 0.7 });
    const base = new THREE.Mesh(baseGeo, woodMat);
    base.position.y = -h3 / 2 - 0.02;
    root.add(base);
    if (bundle?.geometries) bundle.geometries.push(baseGeo);
    if (bundle?.materials) bundle.materials.push(woodMat);
    if (backlit) {
      const pl = new THREE.PointLight(lightColor, 2.8, 7);
      pl.position.set(0, 0, 0);
      root.add(pl);
    }
  } else {
    // 단일 누끼 커팅 / 원형 / 아치 / 거울 — 실제 누끼 알파 모양 그대로 떠있는 3D 아크릴 패널!
    const normMax = Math.max(artW, artH);
    const pw = (artW / normMax) * 3.1;
    const ph = (artH / normMax) * 3.1;
    const geo = new THREE.PlaneGeometry(pw, ph);
    if (bundle?.geometries) bundle.geometries.push(geo);
    const front = new THREE.Mesh(geo, glassMat);
    front.position.set(0, 0.2, 0.02);
    const back = new THREE.Mesh(geo, glassMat);
    back.position.set(0, 0.2, -0.02);
    root.add(front, back);

    // 원목 스탠드 받침 (거울/아치) 또는 상단 황동 체인 (누끼/원형)
    if (doc.formId === 'arch_140' || doc.formId === 'mirror_arch') {
      const stGeo = new THREE.BoxGeometry(pw * 0.85, 0.22, 0.56);
      const woodMat = new THREE.MeshStandardMaterial({ color: '#9C6F49', roughness: 0.65 });
      const st = new THREE.Mesh(stGeo, woodMat);
      st.position.set(0, 0.2 - ph / 2 - 0.06, 0);
      root.add(st);
      if (bundle?.geometries) bundle.geometries.push(stGeo);
      if (bundle?.materials) bundle.materials.push(woodMat);
    } else {
      const ringGeo = new THREE.TorusGeometry(0.11, 0.022, 10, 24);
      const brassMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', metalness: 0.9, roughness: 0.2 });
      const ring = new THREE.Mesh(ringGeo, brassMat);
      ring.position.set(0, 0.2 + ph / 2 + 0.05, 0);
      root.add(ring);
      if (bundle?.geometries) bundle.geometries.push(ringGeo);
      if (bundle?.materials) bundle.materials.push(brassMat);
    }
    if (backlit) {
      const bl = new THREE.PointLight(lightColor, 2.5, 8);
      bl.position.set(0, 0.3, -1.6);
      root.add(bl);
    }
  }
}
