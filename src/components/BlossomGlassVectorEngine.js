// src/components/BlossomGlassVectorEngine.js
// Blossom Atelier — 실루엣 스튜디오급 벡터 커널 · 리얼 글라스아트 광학 PBR · 45° 마이터/곡률 검수 · 자동 트레이스 엔진
import {
  GLASS_DEFAULT_FILMS,
  GLASS_FILM_TYPES,
  GLASS_LEADLINE_COLORS,
  GLASS_LEADLINE_SPECS
} from './BlossomCraftSpecs';
import {
  computeBooleanPolygons,
  computePolygonOffset,
  rdpSimplify
} from './BlossomPrecisionVectorKernel';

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
  let cx = 0;
  let cy = 0;
  let a2 = 0;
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
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

export function pointInPoly(pt, poly = []) {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return { dist: Math.hypot(p.x - a.x, p.y - a.y), t: 0, proj: { x: a.x, y: a.y } };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { dist: Math.hypot(p.x - proj.x, p.y - proj.y), t, proj };
}

export function sampleNodesToPoly(nodes = [], closed = true, steps = 10) {
  if (!nodes || nodes.length < 2) return nodes || [];
  const out = [];
  const segCount = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    const hasCurve = a.hx2 !== undefined || b.hx1 !== undefined;
    if (!hasCurve) {
      out.push({ x: Number(a.x.toFixed(2)), y: Number(a.y.toFixed(2)) });
    } else {
      const p0 = a;
      const p1 = { x: a.hx2 ?? a.x, y: a.hy2 ?? a.y };
      const p2 = { x: b.hx1 ?? b.x, y: b.hy1 ?? b.y };
      const p3 = b;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        const x = mt * mt * mt * p0.x + 3 * mt * mt * t * p1.x + 3 * mt * t * t * p2.x + t * t * t * p3.x;
        const y = mt * mt * mt * p0.y + 3 * mt * mt * t * p1.y + 3 * mt * t * t * p2.y + t * t * t * p3.y;
        out.push({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
      }
    }
  }
  if (!closed) {
    const last = nodes[nodes.length - 1];
    out.push({ x: Number(last.x.toFixed(2)), y: Number(last.y.toFixed(2)) });
  }
  return out;
}

export function smoothPolygonChaikin(pts = [], passes = 1, closed = true) {
  let cur = (pts || []).map((p) => ({ x: Number(p.x), y: Number(p.y) }));
  for (let pass = 0; pass < passes; pass++) {
    if (cur.length < 3) break;
    const next = [];
    const n = cur.length;
    const limit = closed ? n : n - 1;
    if (!closed) next.push(cur[0]);
    for (let i = 0; i < limit; i++) {
      const a = cur[i];
      const b = cur[(i + 1) % n];
      next.push({ x: Number((a.x * 0.75 + b.x * 0.25).toFixed(2)), y: Number((a.y * 0.75 + b.y * 0.25).toFixed(2)) });
      next.push({ x: Number((a.x * 0.25 + b.x * 0.75).toFixed(2)), y: Number((a.y * 0.25 + b.y * 0.75).toFixed(2)) });
    }
    if (!closed) next.push(cur[n - 1]);
    cur = next;
  }
  return cur;
}

export function insertVertexOnPoly(pts = [], segIdx, projPt) {
  if (!pts || pts.length < 2 || segIdx < 0 || segIdx >= pts.length) return pts;
  const copy = pts.map((p) => ({ ...p }));
  copy.splice(segIdx + 1, 0, { x: Number(projPt.x.toFixed(2)), y: Number(projPt.y.toFixed(2)) });
  return copy;
}

export function deleteVertexFromPoly(pts = [], vIdx) {
  if (!pts || pts.length <= 3 || vIdx < 0 || vIdx >= pts.length) return pts;
  return pts.filter((_, i) => i !== vIdx);
}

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

  const bb = polyBounds(poly);
  const segMinX = Math.min(a.x, b.x) - 2;
  const segMaxX = Math.max(a.x, b.x) + 2;
  const segMinY = Math.min(a.y, b.y) - 2;
  const segMaxY = Math.max(a.y, b.y) + 2;
  if (segMaxX < bb.minX || segMinX > bb.maxX || segMaxY < bb.minY || segMinY > bb.maxY) return null;

  const p1 = clipHalf(1);
  const p2 = clipHalf(-1);
  if (p1.length < 3 || p2.length < 3 || polyAreaMm2(p1) < 12 || polyAreaMm2(p2) < 12) return null;
  return [p1, p2];
}

export function runGlassBooleanOp(cells = [], selectedIds = [], op = 'union') {
  const picked = cells.filter((c) => selectedIds.includes(c.id));
  if (picked.length < 2) return null;
  const base = picked[0];
  let accum = [base.points];
  for (let i = 1; i < picked.length; i++) {
    const res = computeBooleanPolygons(accum, [picked[i].points], op, 0);
    if (!res || res.length === 0) return null;
    accum = res;
  }
  return accum.filter((p) => p.length >= 3 && polyAreaMm2(p) >= 12);
}

export function offsetGlassPolygon(pts = [], offsetMm = 2.0) {
  if (!pts || pts.length < 3) return null;
  const loops = computePolygonOffset([pts], offsetMm);
  if (!loops || !loops.length || loops[0].length < 3) return null;
  return loops[0];
}

export function transformPoly(pts = [], { dx = 0, dy = 0, scaleX = 1, scaleY = 1, rotDeg = 0, pivot = null } = {}) {
  if (!pts || !pts.length) return [];
  const pv = pivot || polyCentroid(pts);
  const rad = (rotDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return pts.map((p) => {
    const sx = (p.x - pv.x) * scaleX;
    const sy = (p.y - pv.y) * scaleY;
    const rx = sx * cos - sy * sin + pv.x + dx;
    const ry = sx * sin + sy * cos + pv.y + dy;
    return { x: Number(rx.toFixed(2)), y: Number(ry.toFixed(2)) };
  });
}

export function mirrorPoly(pts = [], axis = 'x', boardW = 210, boardH = 297) {
  if (!pts || !pts.length) return [];
  if (axis === 'x') {
    return pts.map((p) => ({ x: Number((boardW - p.x).toFixed(2)), y: p.y })).reverse();
  }
  if (axis === 'y') {
    return pts.map((p) => ({ x: p.x, y: Number((boardH - p.y).toFixed(2)) })).reverse();
  }
  return pts.map((p) => ({ x: Number((boardW - p.x).toFixed(2)), y: Number((boardH - p.y).toFixed(2)) }));
}

export function expandWithSymmetry(pts = [], mirrorMode = 'none', boardW = 210, boardH = 297) {
  if (mirrorMode === 'none') return [pts];
  if (mirrorMode === 'vertical') return [pts, mirrorPoly(pts, 'x', boardW, boardH)];
  if (mirrorMode === 'horizontal') return [pts, mirrorPoly(pts, 'y', boardW, boardH)];
  if (mirrorMode === 'quad') {
    return [
      pts,
      mirrorPoly(pts, 'x', boardW, boardH),
      mirrorPoly(pts, 'y', boardW, boardH),
      mirrorPoly(pts, 'xy', boardW, boardH)
    ];
  }
  return [pts];
}

export function alignGlassCells(cells = [], selectedIds = [], alignMode = 'centerH', boardW = 210, boardH = 297) {
  const targets = cells.filter((c) => selectedIds.includes(c.id));
  if (!targets.length) return cells;

  const boundsMap = new Map();
  targets.forEach((c) => boundsMap.set(c.id, polyBounds(c.points)));

  let refMinX = 0;
  let refMaxX = boardW;
  let refMinY = 0;
  let refMaxY = boardH;
  if (targets.length > 1) {
    refMinX = Math.min(...targets.map((c) => boundsMap.get(c.id).minX));
    refMaxX = Math.max(...targets.map((c) => boundsMap.get(c.id).maxX));
    refMinY = Math.min(...targets.map((c) => boundsMap.get(c.id).minY));
    refMaxY = Math.max(...targets.map((c) => boundsMap.get(c.id).maxY));
  }
  const refCx = (refMinX + refMaxX) / 2;
  const refCy = (refMinY + refMaxY) / 2;

  const deltaMap = new Map();
  if (alignMode === 'distH' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => {
      const ba = boundsMap.get(a.id);
      const bb = boundsMap.get(b.id);
      return (ba.minX + ba.maxX) / 2 - (bb.minX + bb.maxX) / 2;
    });
    const c0 = (boundsMap.get(sorted[0].id).minX + boundsMap.get(sorted[0].id).maxX) / 2;
    const cN = (boundsMap.get(sorted[sorted.length - 1].id).minX + boundsMap.get(sorted[sorted.length - 1].id).maxX) / 2;
    const step = (cN - c0) / (sorted.length - 1);
    sorted.forEach((c, idx) => {
      const b = boundsMap.get(c.id);
      deltaMap.set(c.id, { dx: c0 + step * idx - (b.minX + b.maxX) / 2, dy: 0 });
    });
  } else if (alignMode === 'distV' && targets.length >= 3) {
    const sorted = [...targets].sort((a, b) => {
      const ba = boundsMap.get(a.id);
      const bb = boundsMap.get(b.id);
      return (ba.minY + ba.maxY) / 2 - (bb.minY + bb.maxY) / 2;
    });
    const c0 = (boundsMap.get(sorted[0].id).minY + boundsMap.get(sorted[0].id).maxY) / 2;
    const cN = (boundsMap.get(sorted[sorted.length - 1].id).minY + boundsMap.get(sorted[sorted.length - 1].id).maxY) / 2;
    const step = (cN - c0) / (sorted.length - 1);
    sorted.forEach((c, idx) => {
      const b = boundsMap.get(c.id);
      deltaMap.set(c.id, { dx: 0, dy: c0 + step * idx - (b.minY + b.maxY) / 2 });
    });
  } else {
    targets.forEach((c) => {
      const b = boundsMap.get(c.id);
      let dx = 0;
      let dy = 0;
      if (alignMode === 'left') dx = refMinX - b.minX;
      else if (alignMode === 'right') dx = refMaxX - b.maxX;
      else if (alignMode === 'centerH') dx = refCx - (b.minX + b.maxX) / 2;
      else if (alignMode === 'top') dy = refMinY - b.minY;
      else if (alignMode === 'bottom') dy = refMaxY - b.maxY;
      else if (alignMode === 'centerV') dy = refCy - (b.minY + b.maxY) / 2;
      deltaMap.set(c.id, { dx, dy });
    });
  }

  return cells.map((c) => {
    const d = deltaMap.get(c.id);
    if (!d) return c;
    return { ...c, points: transformPoly(c.points, { dx: d.dx, dy: d.dy }) };
  });
}

export function snapBoardPoint(pt, doc, opts = {}) {
  const { snapGridMm = 1, snapEnabled = true, excludeCellIds = [], snapThresholdMm = 3.2 } = opts;
  if (!snapEnabled) return { x: Number(pt.x.toFixed(2)), y: Number(pt.y.toFixed(2)), type: 'free', guideX: null, guideY: null };

  const exSet = new Set(excludeCellIds);
  let best = null;
  let bestD = snapThresholdMm;

  (doc.cells || []).forEach((cell) => {
    if (exSet.has(cell.id) || cell.hidden || !cell.points?.length) return;
    const pts = cell.points;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dV = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (dV < bestD) {
        bestD = dV;
        best = { x: p.x, y: p.y, type: 'vertex', guideX: p.x, guideY: p.y };
      }
      const next = pts[(i + 1) % pts.length];
      const mx = (p.x + next.x) / 2;
      const my = (p.y + next.y) / 2;
      const dM = Math.hypot(pt.x - mx, pt.y - my);
      if (dM < bestD * 0.85) {
        bestD = dM;
        best = { x: Number(mx.toFixed(2)), y: Number(my.toFixed(2)), type: 'midpoint', guideX: mx, guideY: my };
      }
    }
  });
  if (best) return best;

  const cx = (doc.boardW || 210) / 2;
  const cy = (doc.boardH || 297) / 2;
  let sx = pt.x;
  let sy = pt.y;
  let guideX = null;
  let guideY = null;
  if (Math.abs(pt.x - cx) < 2.2) { sx = cx; guideX = cx; }
  if (Math.abs(pt.y - cy) < 2.2) { sy = cy; guideY = cy; }

  const g = Math.max(0.5, Number(snapGridMm) || 1);
  if (guideX === null) sx = Math.round(sx / g) * g;
  if (guideY === null) sy = Math.round(sy / g) * g;
  return {
    x: Number(sx.toFixed(2)),
    y: Number(sy.toFixed(2)),
    type: guideX !== null || guideY !== null ? 'center' : 'grid',
    guideX,
    guideY
  };
}

export function analyzeGlassCraftQC(doc) {
  const leadMm = Number(doc.leadMm) || 3.0;
  const leadSpec = GLASS_LEADLINE_SPECS.find((s) => s.mm === leadMm) || GLASS_LEADLINE_SPECS[1];
  const minR = leadSpec?.minRadiusMm || 8;

  const tightCorners = [];
  const tinyCells = [];
  const vertexBuckets = new Map();

  (doc.cells || []).forEach((cell, cIdx) => {
    if (cell.hidden) return;
    const pts = cell.points || [];
    if (pts.length < 3) return;
    const areaCm2 = polyAreaMm2(pts) / 100;
    if (!cell.isMirror && areaCm2 < 1.2) {
      tinyCells.push({
        cellId: cell.id,
        num: cell.num || cIdx + 1,
        name: cell.name,
        areaCm2: Number(areaCm2.toFixed(2)),
        center: polyCentroid(pts)
      });
    }

    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const cur = pts[i];
      const next = pts[(i + 1) % pts.length];

      const bk = `${Math.round(cur.x * 0.5)},${Math.round(cur.y * 0.5)}`;
      if (!vertexBuckets.has(bk)) vertexBuckets.set(bk, { x: cur.x, y: cur.y, count: 0 });
      vertexBuckets.get(bk).count += 1;

      const v1x = prev.x - cur.x;
      const v1y = prev.y - cur.y;
      const v2x = next.x - cur.x;
      const v2y = next.y - cur.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      if (l1 > 1.5 && l2 > 1.5) {
        const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
        const angleDeg = (Math.acos(dot) * 180) / Math.PI;
        if (angleDeg < 48 && Math.min(l1, l2) < minR * 1.4) {
          tightCorners.push({
            x: cur.x,
            y: cur.y,
            angleDeg: Math.round(angleDeg),
            cellNum: cell.num || cIdx + 1
          });
        }
      }
    }
  });

  const miterJoints = Array.from(vertexBuckets.values()).filter((v) => v.count >= 3);
  const score = Math.max(40, 100 - tinyCells.length * 8 - Math.min(30, tightCorners.length * 4));

  return {
    leadMm,
    minRadiusMm: minR,
    miterJoints,
    tightCorners,
    tinyCells,
    score
  };
}

export function autoTraceImageToGlassCells(imgEl, docW = 160, docH = 160, filmsList = GLASS_DEFAULT_FILMS, opts = {}) {
  const { threshold = 135, minCellAreaMm2 = 45, simplifyEps = 1.4 } = opts;
  const GW = 160;
  const GH = Math.max(80, Math.round((docH / Math.max(40, docW)) * GW));

  const c = document.createElement('canvas');
  c.width = GW;
  c.height = GH;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, GW, GH);

  const fit = Math.min((GW - 12) / Math.max(1, imgEl.width), (GH - 12) / Math.max(1, imgEl.height));
  const dw = imgEl.width * fit;
  const dh = imgEl.height * fit;
  ctx.drawImage(imgEl, (GW - dw) / 2, (GH - dh) / 2, dw, dh);
  const rgbaData = ctx.getImageData(0, 0, GW, GH).data;

  const lum = new Float32Array(GW * GH);
  for (let i = 0; i < GW * GH; i++) {
    lum[i] = rgbaData[i * 4] * 0.299 + rgbaData[i * 4 + 1] * 0.587 + rgbaData[i * 4 + 2] * 0.114;
  }
  const wall = new Uint8Array(GW * GH);
  for (let y = 1; y < GH - 1; y++) {
    for (let x = 1; x < GW - 1; x++) {
      const idx = y * GW + x;
      const gx = -lum[idx - GW - 1] - 2 * lum[idx - 1] - lum[idx + GW - 1] + lum[idx - GW + 1] + 2 * lum[idx + 1] + lum[idx + GW + 1];
      const gy = -lum[idx - GW - 1] - 2 * lum[idx - GW] - lum[idx - GW + 1] + lum[idx + GW - 1] + 2 * lum[idx + GW] + lum[idx + GW + 1];
      const edgeMag = Math.hypot(gx, gy);
      if (lum[idx] < threshold || edgeMag > 125) wall[idx] = 1;
    }
  }
  for (let x = 0; x < GW; x++) { wall[x] = 0; wall[(GH - 1) * GW + x] = 0; }
  for (let y = 0; y < GH; y++) { wall[y * GW] = 0; wall[y * GW + GW - 1] = 0; }

  const labels = new Int32Array(GW * GH).fill(-1);
  const queue = new Int32Array(GW * GH);
  let labelSeq = 0;
  const regions = [];

  for (let y = 0; y < GH; y++) {
    for (let x = 0; x < GW; x++) {
      const start = y * GW + x;
      if (wall[start] || labels[start] !== -1) continue;
      const curLabel = labelSeq++;
      let head = 0;
      let tail = 0;
      queue[tail++] = start;
      labels[start] = curLabel;

      let touchesBorder = false;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let count = 0;
      let minX = GW;
      let maxX = 0;
      let minY = GH;
      let maxY = 0;
      const borderPts = [];

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % GW;
        const cy = (cur - cx) / GW;
        count++;
        sumR += rgbaData[cur * 4];
        sumG += rgbaData[cur * 4 + 1];
        sumB += rgbaData[cur * 4 + 2];
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cx === 0 || cy === 0 || cx === GW - 1 || cy === GH - 1) touchesBorder = true;

        let isEdgePx = false;
        const nbs = [cur - 1, cur + 1, cur - GW, cur + GW];
        for (let k = 0; k < 4; k++) {
          const nb = nbs[k];
          if (nb < 0 || nb >= GW * GH) { isEdgePx = true; continue; }
          if (wall[nb]) isEdgePx = true;
          else if (labels[nb] === -1) { labels[nb] = curLabel; queue[tail++] = nb; }
        }
        if (isEdgePx) borderPts.push({ x: cx, y: cy });
      }

      if (!touchesBorder && count >= 22 && borderPts.length >= 8) {
        regions.push({
          count,
          avgRgb: [sumR / count, sumG / count, sumB / count],
          cx: (minX + maxX) / 2,
          cy: (minY + maxY) / 2,
          borderPts
        });
      }
    }
  }

  const hex2rgb = (hx) => {
    const s = String(hx || '#888888').replace('#', '');
    return [parseInt(s.slice(0, 2), 16) || 120, parseInt(s.slice(2, 4), 16) || 120, parseInt(s.slice(4, 6), 16) || 120];
  };
  const nearestFilm = (rgb) => {
    let bestF = filmsList[0];
    let bestD = Infinity;
    filmsList.forEach((f) => {
      const fr = hex2rgb(f.color);
      const d = (rgb[0] - fr[0]) ** 2 + (rgb[1] - fr[1]) ** 2 + (rgb[2] - fr[2]) ** 2;
      if (d < bestD) { bestD = d; bestF = f; }
    });
    return bestF;
  };

  const sx = docW / GW;
  const sy = docH / GH;
  const cells = [];
  regions
    .sort((a, b) => b.count - a.count)
    .slice(0, 36)
    .forEach((reg, idx) => {
      const sectors = 36;
      const bucket = Array.from({ length: sectors }, () => null);
      reg.borderPts.forEach((bp) => {
        const ang = Math.atan2(bp.y - reg.cy, bp.x - reg.cx);
        const sIdx = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * sectors) % sectors;
        const d = Math.hypot(bp.x - reg.cx, bp.y - reg.cy);
        if (!bucket[sIdx] || d > bucket[sIdx].d) {
          bucket[sIdx] = { x: bp.x * sx, y: bp.y * sy, d };
        }
      });
      const rawLoop = bucket.filter(Boolean).map((p) => ({ x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)) }));
      if (rawLoop.length < 3) return;
      const simp = rdpSimplify(rawLoop, simplifyEps);
      if (simp.length < 3 || polyAreaMm2(simp) < minCellAreaMm2) return;

      const isNearWhite = reg.avgRgb[0] > 235 && reg.avgRgb[1] > 235 && reg.avgRgb[2] > 235;
      const matched = isNearWhite
        ? filmsList[(idx + 2) % Math.min(10, filmsList.length)]
        : nearestFilm(reg.avgRgb);

      cells.push({
        id: `trace_${Date.now().toString(36)}_${idx}`,
        num: cells.length + 1,
        name: `트레이스 셀 ${cells.length + 1}`,
        filmId: matched.id,
        points: simp,
        isMirror: false,
        locked: false,
        hidden: false
      });
    });

  return cells;
}

function parseHexRgb(hex = '#888888') {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '8');
  return [parseInt(full.slice(0, 2), 16) || 120, parseInt(full.slice(2, 4), 16) || 120, parseInt(full.slice(4, 6), 16) || 120];
}

function rgbaStr(hex, a) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function paintRealisticGlassCell(ctx, pts, film, opts = {}) {
  if (!pts || pts.length < 3) return;
  const {
    isMirror = false,
    lightboxOn = false,
    kelvinTint = '#FFF8E7',
    lightboxPower = 0.85,
    scale = 1,
    offX = 0,
    offY = 0,
    seed = 1,
    dimmed = false,
    highlighted = false,
    lineArtOnly = false
  } = opts;

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = offX + p.x * scale;
    const py = offY + p.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();

  if (lineArtOnly) {
    ctx.fillStyle = highlighted ? 'rgba(15,118,110,0.16)' : '#FFFFFF';
    ctx.fill();
    ctx.restore();
    return;
  }

  const bb = polyBounds(pts);
  const x0 = offX + bb.minX * scale;
  const y0 = offY + bb.minY * scale;
  const bw = Math.max(8, bb.w * scale);
  const bh = Math.max(8, bb.h * scale);

  if (dimmed) ctx.globalAlpha = 0.16;

  if (isMirror) {
    const gm = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
    gm.addColorStop(0, '#E2E8F0');
    gm.addColorStop(0.28, '#FFFFFF');
    gm.addColorStop(0.55, '#CBD5E1');
    gm.addColorStop(0.76, '#F8FAFC');
    gm.addColorStop(1, '#94A3B8');
    ctx.fillStyle = gm;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(x0 + bw * 0.16, y0);
    ctx.lineTo(x0 + bw * 0.34, y0);
    ctx.lineTo(x0 + bw * 0.04, y0 + bh);
    ctx.lineTo(x0 - bw * 0.14, y0 + bh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  const f = film || GLASS_DEFAULT_FILMS[0];
  const typeMeta = GLASS_FILM_TYPES.find((t) => t.id === f.type) || GLASS_FILM_TYPES[0];
  const baseAlpha = lightboxOn
    ? Math.min(0.96, typeMeta.opacity + 0.25)
    : Math.min(0.92, typeMeta.opacity + 0.14);

  const gr = ctx.createLinearGradient(x0, y0, x0 + bw, y0 + bh);
  gr.addColorStop(0, rgbaStr(f.color2 || f.color, baseAlpha));
  gr.addColorStop(0.45, rgbaStr(f.color, baseAlpha));
  gr.addColorStop(1, rgbaStr(f.color, Math.min(0.98, baseAlpha + 0.14)));
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.clip();

  if (f.type === 'waterglass') {
    for (let k = -2; k < 11; k++) {
      const yy = y0 + (k / 9) * bh;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.38)' : rgbaStr(f.color, 0.24);
      ctx.lineWidth = Math.max(1.2, bw * 0.026);
      ctx.beginPath();
      ctx.moveTo(x0 - 8, yy);
      ctx.bezierCurveTo(x0 + bw * 0.32, yy - 6.5, x0 + bw * 0.68, yy + 6.5, x0 + bw + 8, yy);
      ctx.stroke();
    }
  } else if (f.type === 'marble') {
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.4) / 6;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,255,255,0.44)' : rgbaStr(f.color2 || '#FFFFFF', 0.36);
      ctx.lineWidth = Math.max(2.0, bw * (0.042 + (k % 3) * 0.02));
      ctx.beginPath();
      ctx.moveTo(x0 - 8, y0 + bh * t);
      ctx.bezierCurveTo(x0 + bw * 0.35, y0 + bh * (t - 0.18), x0 + bw * 0.68, y0 + bh * (t + 0.16), x0 + bw + 8, y0 + bh * (t - 0.06));
      ctx.stroke();
    }
  } else if (f.type === 'gluechip') {
    for (let k = 0; k < 16; k++) {
      const rx = x0 + (Math.sin(k * 71.3 + seed) * 0.5 + 0.5) * bw;
      const ry = y0 + (Math.cos(k * 43.7 + seed) * 0.5 + 0.5) * bh;
      const rr = Math.max(3, Math.min(bw, bh) * 0.18);
      const cg = ctx.createRadialGradient(rx, ry, 0.4, rx, ry, rr);
      cg.addColorStop(0, 'rgba(255,255,255,0.52)');
      cg.addColorStop(0.6, 'rgba(255,255,255,0.14)');
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.type === 'transparent') {
    const sheen = ctx.createLinearGradient(x0, y0, x0 + bw * 0.85, y0 + bh * 0.85);
    sheen.addColorStop(0, 'rgba(255,255,255,0.46)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.05)');
    sheen.addColorStop(0.70, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.24)');
    ctx.fillStyle = sheen;
    ctx.fillRect(x0, y0, bw, bh);
    for (let b = 0; b < 7; b++) {
      const bx = x0 + (Math.sin(b * 91.1 + seed * 3) * 0.5 + 0.5) * bw;
      const by = y0 + (Math.cos(b * 57.7 + seed * 5) * 0.5 + 0.5) * bh;
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.arc(bx, by, 1.3 + (b % 2) * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }

  if (lightboxOn && f.type !== 'opaque') {
    const cx = x0 + bw * 0.5;
    const cy = y0 + bh * 0.5;
    const pass = (typeMeta.lightPass || 60) / 100;
    const gl = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(bw, bh) * 0.78);
    gl.addColorStop(0, rgbaStr(kelvinTint, Math.min(0.68, 0.58 * pass * lightboxPower)));
    gl.addColorStop(0.55, rgbaStr(f.color2 || f.color, 0.28 * pass * lightboxPower));
    gl.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = gl;
    ctx.fillRect(x0, y0, bw, bh);
  }

  ctx.strokeStyle = highlighted ? '#F59E0B' : 'rgba(255,255,255,0.34)';
  ctx.lineWidth = highlighted ? 2.4 : Math.max(1.1, scale * 0.65);
  ctx.stroke();
  ctx.restore();
}

export function paintMetallicLeadline(ctx, pts, leadColor, widthPx, closed = true, scale = 1, offX = 0, offY = 0, opts = {}) {
  if (!pts || pts.length < 2) return;
  const { lineArtOnly = false, backlit = false, highlightStep = false } = opts;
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

  if (lineArtOnly) {
    ctx.strokeStyle = highlightStep ? '#0F766E' : '#0F172A';
    ctx.lineWidth = highlightStep ? Math.max(2.2, widthPx * 0.85) : Math.max(1.1, widthPx * 0.42);
    trace();
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.shadowColor = backlit ? 'rgba(0,0,0,0.68)' : 'rgba(0,0,0,0.36)';
  ctx.shadowBlur = Math.max(1.8, widthPx * 0.55);
  ctx.shadowOffsetX = widthPx * 0.14;
  ctx.shadowOffsetY = widthPx * 0.22;
  ctx.strokeStyle = backlit ? '#0B0C0E' : (lc.lo || '#27272A');
  ctx.lineWidth = widthPx;
  trace();
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = highlightStep ? '#F59E0B' : backlit ? '#181A1F' : (lc.hex || '#B89552');
  ctx.lineWidth = Math.max(1, widthPx * 0.78);
  trace();
  ctx.stroke();

  ctx.strokeStyle = highlightStep ? '#FEF3C7' : (lc.hi || '#FEF3C7');
  ctx.globalAlpha = backlit ? 0.34 : 0.78;
  ctx.lineWidth = Math.max(0.65, widthPx * 0.26);
  trace();
  ctx.stroke();

  ctx.restore();
}
