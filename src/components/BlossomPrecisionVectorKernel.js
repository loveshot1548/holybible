// src/components/BlossomPrecisionVectorKernel.js
// Blossom Atelier v30 — One-Euro 자동 손떨림 방지 · 베지어 커브 피팅 · 패스파인더 Boolean/Offset · 실루엣 R12 DXF/마크 커널

export class OneEuroStabilizer {
  constructor(strengthPct = 70) {
    this.strength = Math.max(0, Math.min(100, Number(strengthPct) || 0));
    this.prevX = null;
    this.prevY = null;
    this.prevDx = 0;
    this.prevDy = 0;
    this.prevT = null;
  }

  _alpha(dt, cutoff) {
    const tau = 1 / (2 * Math.PI * Math.max(0.05, cutoff));
    return 1 / (1 + tau / Math.max(0.001, dt));
  }

  filter(x, y, tMs = Date.now()) {
    if (this.strength <= 1 || this.prevX === null) {
      this.prevX = x;
      this.prevY = y;
      this.prevT = tMs;
      return { x, y };
    }
    const dt = Math.max(0.004, Math.min(0.1, (tMs - this.prevT) / 1000));
    this.prevT = tMs;

    const k = this.strength / 100;
    const minCutoff = 14 - k * 12.6;
    const beta = 0.008 + (1 - k) * 0.06;
    const dCutoff = 1.8;

    const rawDx = (x - this.prevX) / dt;
    const rawDy = (y - this.prevY) / dt;
    const aD = this._alpha(dt, dCutoff);
    const dx = aD * rawDx + (1 - aD) * this.prevDx;
    const dy = aD * rawDy + (1 - aD) * this.prevDy;
    this.prevDx = dx;
    this.prevDy = dy;

    const speed = Math.hypot(dx, dy);
    const cutoff = minCutoff + beta * speed;
    const a = this._alpha(dt, cutoff);

    const fx = a * x + (1 - a) * this.prevX;
    const fy = a * y + (1 - a) * this.prevY;
    this.prevX = fx;
    this.prevY = fy;
    return { x: Number(fx.toFixed(2)), y: Number(fy.toFixed(2)) };
  }
}

export function rdpSimplify(pts = [], eps = 1.0) {
  if (!pts || pts.length <= 2) return pts || [];
  let maxDist = 0;
  let maxIdx = 0;
  const p0 = pts[0];
  const p1 = pts[pts.length - 1];
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < pts.length - 1; i++) {
    let dist;
    if (lenSq < 1e-6) {
      dist = Math.hypot(pts[i].x - p0.x, pts[i].y - p0.y);
    } else {
      const t = Math.max(0, Math.min(1, ((pts[i].x - p0.x) * dx + (pts[i].y - p0.y) * dy) / lenSq));
      dist = Math.hypot(pts[i].x - (p0.x + t * dx), pts[i].y - (p0.y + t * dy));
    }
    if (dist > maxDist) {
      maxDist = dist;
      maxIdx = i;
    }
  }
  if (maxDist > eps) {
    const left = rdpSimplify(pts.slice(0, maxIdx + 1), eps);
    const right = rdpSimplify(pts.slice(maxIdx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [p0, p1];
}

export function fitStrokeToBezierNodes(rawPts = [], strengthPct = 65, closed = false) {
  if (!rawPts || rawPts.length < 2) return [];
  const k = Math.max(0, Math.min(1, Number(strengthPct) / 100));
  const eps = 0.65 + k * 2.2;
  const simple = rdpSimplify(rawPts, eps);
  if (simple.length < 2) return [];

  const n = simple.length;
  const tension = 0.22 + k * 0.14;
  return simple.map((pt, i) => {
    const prev = i > 0 ? simple[i - 1] : closed ? simple[n - 1] : pt;
    const next = i < n - 1 ? simple[i + 1] : closed ? simple[0] : pt;
    const tx = (next.x - prev.x) * tension;
    const ty = (next.y - prev.y) * tension;
    let isCorner = false;
    if (i > 0 && i < n - 1) {
      const v1x = pt.x - prev.x, v1y = pt.y - prev.y;
      const v2x = next.x - pt.x, v2y = next.y - pt.y;
      const m1 = Math.hypot(v1x, v1y), m2 = Math.hypot(v2x, v2y);
      if (m1 > 0.5 && m2 > 0.5) {
        const dot = (v1x * v2x + v1y * v2y) / (m1 * m2);
        if (dot < -0.15) isCorner = true;
      }
    }
    return {
      x: Number(pt.x.toFixed(2)),
      y: Number(pt.y.toFixed(2)),
      inX: Number((isCorner ? pt.x : pt.x - tx).toFixed(2)),
      inY: Number((isCorner ? pt.y : pt.y - ty).toFixed(2)),
      outX: Number((isCorner ? pt.x : pt.x + tx).toFixed(2)),
      outY: Number((isCorner ? pt.y : pt.y + ty).toFixed(2)),
      smooth: !isCorner
    };
  });
}

export function sampleBezierNodesToPolygon(nodes = [], closed = false, stepsPerSeg = 10) {
  if (!nodes || nodes.length < 2) return [];
  const out = [];
  const segCount = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < segCount; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    const c1x = a.outX ?? a.x, c1y = a.outY ?? a.y;
    const c2x = b.inX ?? b.x, c2y = b.inY ?? b.y;
    for (let s = 0; s < stepsPerSeg; s++) {
      const t = s / stepsPerSeg;
      const mt = 1 - t;
      const x = mt * mt * mt * a.x + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * b.x;
      const y = mt * mt * mt * a.y + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * b.y;
      out.push({ x, y });
    }
  }
  if (!closed) out.push({ x: nodes[nodes.length - 1].x, y: nodes[nodes.length - 1].y });
  return out;
}

function traceBinaryMaskContours(mask, w, h) {
  const segs = [];
  const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? mask[y * w + x] : 0);

  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const tl = get(x, y);
      const tr = get(x + 1, y);
      const br = get(x + 1, y + 1);
      const bl = get(x, y + 1);
      const code = (tl << 3) | (tr << 2) | (br << 1) | bl;
      if (code === 0 || code === 15) continue;

      const top = [x + 0.5, y];
      const right = [x + 1, y + 0.5];
      const bottom = [x + 0.5, y + 1];
      const left = [x, y + 0.5];

      switch (code) {
        case 1: segs.push([left, bottom]); break;
        case 2: segs.push([bottom, right]); break;
        case 3: segs.push([left, right]); break;
        case 4: segs.push([top, right]); break;
        case 5: segs.push([left, top], [bottom, right]); break;
        case 6: segs.push([top, bottom]); break;
        case 7: segs.push([left, top]); break;
        case 8: segs.push([top, left]); break;
        case 9: segs.push([top, bottom]); break;
        case 10: segs.push([top, right], [left, bottom]); break;
        case 11: segs.push([top, right]); break;
        case 12: segs.push([right, left]); break;
        case 13: segs.push([bottom, right]); break;
        case 14: segs.push([left, bottom]); break;
        default: break;
      }
    }
  }

  const keyOf = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const adj = new Map();
  segs.forEach((s, idx) => {
    const k1 = keyOf(s[0]);
    const k2 = keyOf(s[1]);
    if (!adj.has(k1)) adj.set(k1, []);
    if (!adj.has(k2)) adj.set(k2, []);
    adj.get(k1).push({ idx, other: s[1], otherKey: k2 });
    adj.get(k2).push({ idx, other: s[0], otherKey: k1 });
  });

  const used = new Uint8Array(segs.length);
  const loops = [];

  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const loop = [{ x: segs[i][0][0], y: segs[i][0][1] }, { x: segs[i][1][0], y: segs[i][1][1] }];
    let curKey = keyOf(segs[i][1]);
    let guard = 0;
    while (guard++ < 15000) {
      const list = adj.get(curKey) || [];
      const nxt = list.find((e) => !used[e.idx]);
      if (!nxt) break;
      used[nxt.idx] = 1;
      loop.push({ x: nxt.other[0], y: nxt.other[1] });
      curKey = nxt.otherKey;
    }
    if (loop.length >= 6) loops.push(loop);
  }
  return loops;
}

function rasterizePolygonsToMask(polygonsList, minX, minY, w, h, scale, offsetPx = 0) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  polygonsList.forEach((poly) => {
    if (!poly || poly.length < 3) return;
    ctx.beginPath();
    poly.forEach((pt, idx) => {
      const px = (pt.x - minX) * scale;
      const py = (pt.y - minY) * scale;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    if (offsetPx > 0) {
      ctx.lineWidth = offsetPx * 2;
      ctx.stroke();
    }
  });

  if (offsetPx < 0) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = Math.abs(offsetPx) * 2;
    polygonsList.forEach((poly) => {
      if (!poly || poly.length < 3) return;
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const px = (pt.x - minX) * scale;
        const py = (pt.y - minY) * scale;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  const img = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = img[i * 4 + 3] > 120 ? 1 : 0;
  return mask;
}

export function computeBooleanPolygons(polysA = [], polysB = [], op = 'union', offsetMm = 0) {
  if (typeof document === 'undefined') return [];
  const allPts = [...polysA.flat(), ...polysB.flat()];
  if (allPts.length < 3) return [];

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  allPts.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });

  const padMm = Math.max(4, Math.abs(offsetMm) + 4);
  minX -= padMm; minY -= padMm; maxX += padMm; maxY += padMm;
  const span = Math.max(10, maxX - minX, maxY - minY);
  const scale = Math.min(4.2, Math.max(1.5, 460 / span));
  const w = Math.max(32, Math.min(640, Math.ceil((maxX - minX) * scale)));
  const h = Math.max(32, Math.min(640, Math.ceil((maxY - minY) * scale)));

  const maskA = rasterizePolygonsToMask(polysA, minX, minY, w, h, scale, offsetMm * scale);
  const maskB = polysB.length > 0 ? rasterizePolygonsToMask(polysB, minX, minY, w, h, scale, 0) : new Uint8Array(w * h);
  const outMask = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const a = maskA[i], b = maskB[i];
    if (op === 'subtract') outMask[i] = a && !b ? 1 : 0;
    else if (op === 'intersect') outMask[i] = a && b ? 1 : 0;
    else if (op === 'xor') outMask[i] = a ^ b ? 1 : 0;
    else outMask[i] = a || b ? 1 : 0;
  }

  const rawLoops = traceBinaryMaskContours(outMask, w, h);
  return rawLoops
    .map((lp) => {
      const mmPts = lp.map((p) => ({ x: minX + p.x / scale, y: minY + p.y / scale }));
      return rdpSimplify(mmPts, Math.max(0.45, 1.0 / scale));
    })
    .filter((lp) => lp.length >= 3)
    .sort((a, b) => b.length - a.length);
}

export function computePolygonOffset(polys = [], offsetMm = 3.0) {
  return computeBooleanPolygons(polys, [], 'union', offsetMm);
}

export function drawSilhouetteRegMarksCanvas(ctx, offX, offY, bw, bh, scale, insetMm = 10) {
  const ins = insetMm * scale;
  const sq = 5 * scale;
  const arm = 12 * scale;
  const lw = Math.max(1, 0.65 * scale);

  ctx.save();
  ctx.fillStyle = '#0A0A0A';
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = lw;

  ctx.fillRect(offX + ins, offY + ins, sq, sq);

  const rx = offX + bw * scale - ins;
  const ty = offY + ins;
  ctx.beginPath();
  ctx.moveTo(rx - arm, ty);
  ctx.lineTo(rx, ty);
  ctx.lineTo(rx, ty + arm);
  ctx.stroke();

  const lx = offX + ins;
  const by = offY + bh * scale - ins;
  ctx.beginPath();
  ctx.moveTo(lx, by - arm);
  ctx.lineTo(lx, by);
  ctx.lineTo(lx + arm, by);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(220,38,38,0.22)';
  ctx.lineWidth = 0.7;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(offX + ins, offY + ins, bw * scale - ins * 2, bh * scale - ins * 2);
  ctx.setLineDash([]);
  ctx.restore();
}

export function buildSilhouetteRegMarksSvg(bw, bh, insetMm = 10) {
  const ins = insetMm;
  const sq = 5;
  const arm = 12;
  return `
  <g id="SILHOUETTE_REG_MARKS" stroke="#000000" stroke-width="0.65" fill="none">
    <rect x="${ins}" y="${ins}" width="${sq}" height="${sq}" fill="#000000" stroke="none" />
    <path d="M${(bw - ins - arm).toFixed(2)},${ins} L${(bw - ins).toFixed(2)},${ins} L${(bw - ins).toFixed(2)},${ins + arm}" />
    <path d="M${ins},${(bh - ins - arm).toFixed(2)} L${ins},${(bh - ins).toFixed(2)} L${ins + arm},${(bh - ins).toFixed(2)}" />
  </g>`;
}

export function buildTrueSilhouetteDxfR12(polylines = [], boardH = 297) {
  const out = [
    '0', 'SECTION', '2', 'HEADER',
    '9', '$INSUNITS', '70', '4',
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES'
  ];

  polylines.forEach((pl) => {
    const pts = pl?.points || [];
    if (pts.length < 2) return;
    const layer = pl.layer || 'CUT_OUTER';
    const closed = pl.closed !== false;
    const color = layer === 'CUT_OUTER' ? 1 : layer === 'SCORE' ? 5 : layer === 'WEED_BOX' ? 3 : 7;

    out.push('0', 'POLYLINE', '8', layer, '62', String(color), '66', '1', '70', closed ? '1' : '0');
    pts.forEach((pt) => {
      out.push(
        '0', 'VERTEX', '8', layer,
        '10', Number(pt.x).toFixed(3),
        '20', Number(boardH - pt.y).toFixed(3),
        '30', '0.0'
      );
    });
    out.push('0', 'SEQEND');
  });

  out.push('0', 'ENDSEC', '0', 'EOF');
  return out.join('\n');
}
