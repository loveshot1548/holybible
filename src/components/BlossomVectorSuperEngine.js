// src/components/BlossomVectorSuperEngine.js
// Blossom Atelier Global SaaS Vector Super Engine
// 1. Drag-to-Merge & Drag-to-Erase Shape Builder (Vector Ink signature workflow)
// 2. Live Linear & Radial Gradient Engine (Canvas 2D + SVG <defs> export)
// 3. Precision Path Sculpting: Live Corner Rounding (Fillet), RDP Simplify, Chaikin Smooth, Local Flip & Rotate

export const PRO_GRADIENT_PRESETS = [
  { id: 'ocean_whale', label: '오션 고래', type: 'linear', c1: '#0284C7', c2: '#38BDF8', angle: 135 },
  { id: 'blossom_peach', label: '블라썸 피치', type: 'linear', c1: '#F4A29E', c2: '#FDE2D2', angle: 120 },
  { id: 'sunset_gold', label: '선셋 골드', type: 'linear', c1: '#F59E0B', c2: '#F43F5E', angle: 45 },
  { id: 'stained_emerald', label: '에메랄드 유리', type: 'linear', c1: '#0F766E', c2: '#34D399', angle: 135 },
  { id: 'royal_violet', label: '로열 바이올렛', type: 'linear', c1: '#6D28D9', c2: '#E879F9', angle: 135 },
  { id: 'hologram_prism', label: '홀로그램 프리즘', type: 'linear', c1: '#38BDF8', c2: '#F472B6', angle: 30 },
  { id: 'luxury_gold', label: '럭셔리 골드', type: 'radial', c1: '#FEF08A', c2: '#B45309', angle: 0 },
  { id: 'midnight_neon', label: '미드나잇 네온', type: 'radial', c1: '#22D3EE', c2: '#1E1B4B', angle: 0 }
];

export function createGradientSpec(type = 'linear', c1 = '#0284C7', c2 = '#38BDF8', angle = 135) {
  return { type, c1, c2, angle: Number(angle) || 0 };
}

export function applyCanvasGradientFill(ctx, bounds, grad) {
  if (!ctx || !bounds || !grad) return null;
  const { x, y, w, h } = bounds;
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (grad.type === 'radial') {
    const r = Math.max(4, Math.hypot(w, h) * 0.52);
    const rg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    rg.addColorStop(0, grad.c1 || '#38BDF8');
    rg.addColorStop(1, grad.c2 || '#0284C7');
    return rg;
  }
  const rad = ((Number(grad.angle) || 0) * Math.PI) / 180;
  const dx = Math.cos(rad) * (w * 0.55);
  const dy = Math.sin(rad) * (h * 0.55);
  const lg = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  lg.addColorStop(0, grad.c1 || '#38BDF8');
  lg.addColorStop(1, grad.c2 || '#0284C7');
  return lg;
}

export function buildSvgGradientDef(gradId, grad) {
  if (!grad) return '';
  if (grad.type === 'radial') {
    return `<radialGradient id="${gradId}" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="${grad.c1}" /><stop offset="100%" stop-color="${grad.c2}" /></radialGradient>`;
  }
  const rad = ((Number(grad.angle) || 0) * Math.PI) / 180;
  const x1 = Math.round(50 - Math.cos(rad) * 50);
  const y1 = Math.round(50 - Math.sin(rad) * 50);
  const x2 = Math.round(50 + Math.cos(rad) * 50);
  const y2 = Math.round(50 + Math.sin(rad) * 50);
  return `<linearGradient id="${gradId}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"><stop offset="0%" stop-color="${grad.c1}" /><stop offset="100%" stop-color="${grad.c2}" /></linearGradient>`;
}

// =====================================================================
// Geometry Helpers for Drag Shape Builder & Path Sculpting
// =====================================================================
export function getPolyBBox(pts = []) {
  if (!pts || !pts.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0, cx: 0, cy: 0, w: 0, h: 0 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].x < minX) minX = pts[i].x;
    if (pts[i].y < minY) minY = pts[i].y;
    if (pts[i].x > maxX) maxX = pts[i].x;
    if (pts[i].y > maxY) maxY = pts[i].y;
  }
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
}

function pointInPolygon(pt, poly) {
  if (!poly || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const hit = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function segIntersects(a, b, c, d) {
  const ccw = (p1, p2, p3) => (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return (ccw(a, c, d) !== ccw(b, c, d)) && (ccw(a, b, c) !== ccw(a, b, d));
}

export function strokeHitsPolygon(strokePts = [], poly = []) {
  if (!strokePts.length || !poly || poly.length < 3) return false;
  for (let i = 0; i < strokePts.length; i++) {
    if (pointInPolygon(strokePts[i], poly)) return true;
  }
  for (let i = 0; i < strokePts.length - 1; i++) {
    const a = strokePts[i], b = strokePts[i + 1];
    for (let j = 0; j < poly.length; j++) {
      const c = poly[j], d = poly[(j + 1) % poly.length];
      if (segIntersects(a, b, c, d)) return true;
    }
  }
  return false;
}

/**
 * Drag Shape Builder Hit Detector:
 * Returns ordered array of item IDs crossed by the user's drag-builder stroke.
 */
export function findShapeBuilderHits(strokePts = [], items = [], extractPolyFn) {
  const hits = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.hidden || it.locked) continue;
    const poly = extractPolyFn(it);
    if (poly && poly.length >= 3 && strokeHitsPolygon(strokePts, poly)) {
      hits.push(it.id);
    }
  }
  return hits;
}

// =====================================================================
// Live Corner Rounding (Fillet) for any closed polygon
// =====================================================================
export function roundPolygonCorners(pts = [], radiusMm = 4.0, arcSteps = 4) {
  if (!pts || pts.length < 3 || radiusMm <= 0.1) return pts;
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev.x - cur.x, v1y = prev.y - cur.y;
    const v2x = next.x - cur.x, v2y = next.y - cur.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 1.0 || l2 < 1.0) {
      out.push({ x: cur.x, y: cur.y });
      continue;
    }
    const r = Math.min(radiusMm, l1 * 0.42, l2 * 0.42);
    const pStart = { x: cur.x + (v1x / l1) * r, y: cur.y + (v1y / l1) * r };
    const pEnd = { x: cur.x + (v2x / l2) * r, y: cur.y + (v2y / l2) * r };
    for (let s = 0; s <= arcSteps; s++) {
      const t = s / arcSteps;
      const mt = 1 - t;
      const x = mt * mt * pStart.x + 2 * mt * t * cur.x + t * t * pEnd.x;
      const y = mt * mt * pStart.y + 2 * mt * t * cur.y + t * t * pEnd.y;
      out.push({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
    }
  }
  return out;
}

export function simplifyPolygonRdp(pts = [], eps = 1.2) {
  if (!pts || pts.length <= 4) return pts;
  const perpDist = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };
  const rdp = (arr) => {
    if (arr.length <= 2) return arr;
    let maxD = 0, idx = 0;
    for (let i = 1; i < arr.length - 1; i++) {
      const d = perpDist(arr[i], arr[0], arr[arr.length - 1]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps) {
      const l = rdp(arr.slice(0, idx + 1));
      const r = rdp(arr.slice(idx));
      return [...l.slice(0, -1), ...r];
    }
    return [arr[0], arr[arr.length - 1]];
  };
  const res = rdp([...pts, pts[0]]).slice(0, -1);
  return res.length >= 3 ? res : pts;
}

export function flipPolygonLocal(pts = [], axis = 'h') {
  const bb = getPolyBBox(pts);
  return pts.map((p) => ({
    x: Number((axis === 'h' ? bb.cx * 2 - p.x : p.x).toFixed(2)),
    y: Number((axis === 'v' ? bb.cy * 2 - p.y : p.y).toFixed(2))
  }));
}

export function rotatePolygonLocal(pts = [], deg = 45) {
  const bb = getPolyBBox(pts);
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  return pts.map((p) => {
    const dx = p.x - bb.cx, dy = p.y - bb.cy;
    return {
      x: Number((bb.cx + dx * c - dy * s).toFixed(2)),
      y: Number((bb.cy + dx * s + dy * c).toFixed(2))
    };
  });
}
