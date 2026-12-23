// src/components/BlossomProCreativeEngine.js
// 블라썸토퍼 아틀리에 Pro v21.0 MASTER — 상용급 크리에이티브 엔진
// 1. 스마트 배경 제거 (발포세라믹·제스모나이트 실사 기본 폼 / 커스텀 파츠 / 토퍼 사진 공용)
// 2. 사진·그림 -> 다층 색지 토퍼 자동 레이어 분리 (K-Means 컬러 양자화 + 무톱니 SDF 베이스)
// 3. 기존 슈링클스 도안 정밀화 (적응형 노이즈 제거 · 선화 샤프닝 · 깔끔한 1:1 도안 변환)
// 4. 프로 드로잉 엔진: 손떨림 방지(Pulled-String) + QuickShape 스마트 도형 보정(원/타원/사각/삼각/직선/아치)
// 5. POSCA 아크릴마카 펜촉 세분화 물리 렌더링 (PC-1MR 0.7mm ~ PC-8K 8mm 납작 끌촉 · 프리즈마 색연필 결 · 오일파스텔)

function hash2(x, y, seed = 1) {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return h - Math.floor(h);
}

function hexToRgb(hex = '#222222') {
  const c = String(hex).replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '2').slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

// =====================================================================
// 1. 스마트 배경 제거 엔진 (Border Flood-Fill + Color Distance + Anti-Halo + Tight Crop)
// =====================================================================
export function smartRemoveBackground(imgEl, opts = {}) {
  const { tolerance = 38, feather = 2, maxSide = 640, tightenCrop = true } = opts;
  const ratio = Math.min(1, maxSide / Math.max(imgEl.width || 1, imgEl.height || 1));
  const w = Math.max(2, Math.round((imgEl.width || 200) * ratio));
  const h = Math.max(2, Math.round((imgEl.height || 200) * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 테두리 16개 지점 샘플링 -> 다수결 기반 배경 대표색 클러스터 4개 확보
  const sampleCoords = [
    [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
    [Math.floor(w * 0.25), 0], [Math.floor(w * 0.5), 0], [Math.floor(w * 0.75), 0],
    [Math.floor(w * 0.25), h - 1], [Math.floor(w * 0.5), h - 1], [Math.floor(w * 0.75), h - 1],
    [0, Math.floor(h * 0.33)], [0, Math.floor(h * 0.66)],
    [w - 1, Math.floor(h * 0.33)], [w - 1, Math.floor(h * 0.66)]
  ];
  const samples = [];
  sampleCoords.forEach(([sx, sy]) => {
    const o = (sy * w + sx) * 4;
    if (d[o + 3] < 20) return;
    const rgb = [d[o], d[o + 1], d[o + 2]];
    const near = samples.find((s) => (s[0] - rgb[0]) ** 2 + (s[1] - rgb[1]) ** 2 + (s[2] - rgb[2]) ** 2 < 900);
    if (!near) samples.push(rgb);
  });
  if (samples.length === 0) samples.push([255, 255, 255]);

  const tolSq = (tolerance * 2.6) ** 2;
  const softSq = ((tolerance + feather * 9) * 2.6) ** 2;
  const visited = new Uint8Array(w * h);

  const minColorDistSq = (o) => {
    const r = d[o], g = d[o + 1], b = d[o + 2];
    let best = 1e9;
    for (let i = 0; i < samples.length; i++) {
      // 인지 가중 유클리드 색차 (배경/피사체 분리 정확도 향상)
      const dr = r - samples[i][0];
      const dg = g - samples[i][1];
      const db = b - samples[i][2];
      const dist = dr * dr * 0.95 + dg * dg * 1.15 + db * db * 0.90;
      if (dist < best) best = dist;
    }
    return best;
  };

  const queue = new Int32Array(w * h);
  let qHead = 0;
  let qTail = 0;
  const push = (idx) => {
    if (!visited[idx]) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    const top = x;
    const bot = (h - 1) * w + x;
    if (d[top * 4 + 3] < 20 || minColorDistSq(top * 4) <= tolSq) push(top);
    if (d[bot * 4 + 3] < 20 || minColorDistSq(bot * 4) <= tolSq) push(bot);
  }
  for (let y = 1; y < h - 1; y++) {
    const lft = y * w;
    const rgt = y * w + (w - 1);
    if (d[lft * 4 + 3] < 20 || minColorDistSq(lft * 4) <= tolSq) push(lft);
    if (d[rgt * 4 + 3] < 20 || minColorDistSq(rgt * 4) <= tolSq) push(rgt);
  }

  // 외곽 Flood-Fill (내부 흰색 도자기·하이라이트는 100% 보호!)
  while (qHead < qTail) {
    const p = queue[qHead++];
    d[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p - x) / w;
    const nbs = [];
    if (x > 0) nbs.push(p - 1);
    if (x < w - 1) nbs.push(p + 1);
    if (y > 0) nbs.push(p - w);
    if (y < h - 1) nbs.push(p + w);
    for (let k = 0; k < nbs.length; k++) {
      const np = nbs[k];
      if (!visited[np]) {
        const o = np * 4;
        if (d[o + 3] < 20 || minColorDistSq(o) <= tolSq) push(np);
      }
    }
  }

  // 경계 Anti-Halo 부드러운 페더링 (하얀 테두리 잔상 제거)
  if (feather > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (visited[p]) continue;
        const touchingBg = visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
        if (touchingBg) {
          const o = p * 4;
          const dist = minColorDistSq(o);
          if (dist <= softSq) {
            const factor = Math.max(0.15, Math.min(0.85, (dist - tolSq * 0.5) / Math.max(1, softSq - tolSq * 0.5)));
            d[o + 3] = Math.round(d[o + 3] * factor);
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (!tightenCrop) {
    return { dataUrl: c.toDataURL('image/png'), width: w, height: h };
  }

  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) {
    return { dataUrl: c.toDataURL('image/png'), width: w, height: h };
  }
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d').drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
  return { dataUrl: out.toDataURL('image/png'), width: cw, height: ch };
}

// =====================================================================
// 2. 토퍼화 엔진: 사진/그림 -> 스마트 누끼 -> K-Means 컬러 색지 레이어 자동 분리!
// =====================================================================
export function vectorizePhotoToTopperLayers(imgEl, opts = {}) {
  const { layerCount = 3, tolerance = 38, boardW = 165, boardH = 135 } = opts;
  const cutout = smartRemoveBackground(imgEl, { tolerance, feather: 1, maxSide: 280, tightenCrop: true });

  return new Promise((resolve) => {
    const cleanImg = new Image();
    cleanImg.onload = () => {
      const w = cleanImg.width;
      const h = cleanImg.height;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(cleanImg, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;

      // 불투명 픽셀 샘플 수집
      const pixels = [];
      for (let i = 0; i < w * h; i += 2) {
        const o = i * 4;
        if (data[o + 3] > 90) pixels.push([data[o], data[o + 1], data[o + 2]]);
      }

      const K = Math.max(2, Math.min(5, Number(layerCount) || 3));
      if (pixels.length < K * 4) {
        resolve({ cutoutUrl: cutout.dataUrl, layers: [] });
        return;
      }

      // 결정론적 K-Means++ 스타일 초기 시드 선택
      const centroids = [];
      for (let k = 0; k < K; k++) {
        const idx = Math.floor(((k + 0.5) / K) * pixels.length);
        centroids.push([...pixels[idx]]);
      }

      // 8회 K-Means 수렴
      for (let iter = 0; iter < 8; iter++) {
        const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          let bestK = 0, bestD = 1e12;
          for (let k = 0; k < K; k++) {
            const dist = (p[0] - centroids[k][0]) ** 2 + (p[1] - centroids[k][1]) ** 2 + (p[2] - centroids[k][2]) ** 2;
            if (dist < bestD) { bestD = dist; bestK = k; }
          }
          sums[bestK][0] += p[0];
          sums[bestK][1] += p[1];
          sums[bestK][2] += p[2];
          sums[bestK][3] += 1;
        }
        for (let k = 0; k < K; k++) {
          if (sums[k][3] > 0) {
            centroids[k] = [sums[k][0] / sums[k][3], sums[k][1] / sums[k][3], sums[k][2] / sums[k][3]];
          }
        }
      }

      // 각 색지 레이어별 투명 PNG 마스크 생성 (넓은 면적 = 1층 바탕, 작은 디테일 = 2~3층 포인트!)
      const layerCanvases = Array.from({ length: K }, () => {
        const lc = document.createElement('canvas');
        lc.width = w; lc.height = h;
        const lctx = lc.getContext('2d');
        return { lc, lctx, img: lctx.createImageData(w, h), count: 0 };
      });

      for (let i = 0; i < w * h; i++) {
        const o = i * 4;
        if (data[o + 3] <= 75) continue;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        let bestK = 0, bestD = 1e12;
        for (let k = 0; k < K; k++) {
          const dist = (r - centroids[k][0]) ** 2 + (g - centroids[k][1]) ** 2 + (b - centroids[k][2]) ** 2;
          if (dist < bestD) { bestD = dist; bestK = k; }
        }
        const target = layerCanvases[bestK];
        const ld = target.img.data;
        ld[o] = Math.round(centroids[bestK][0]);
        ld[o + 1] = Math.round(centroids[bestK][1]);
        ld[o + 2] = Math.round(centroids[bestK][2]);
        ld[o + 3] = 255;
        target.count += 1;
      }

      // 면적 내림차순 정렬 (가장 넓은 색지가 1층, 작은 포인트가 2~3층으로 올라감)
      const aspect = w / Math.max(1, h);
      const targetH = Math.min(boardH * 0.72, 92);
      const targetW = Math.min(boardW * 0.72, targetH * aspect);
      const bx = Math.round((boardW - targetW) / 2);
      const by = Math.round((boardH - targetH) / 2 - 4);

      const paperPresets = ['paper_mermaid_210', 'paper_foil_champagne', 'paper_glitter_red', 'paper_snow_white', 'paper_glitter_gold'];

      const layers = layerCanvases
        .map((item, idx) => {
          item.lctx.putImageData(item.img, 0, 0);
          const hex = rgbToHex(centroids[idx][0], centroids[idx][1], centroids[idx][2]);
          return {
            hex,
            count: item.count,
            imageUrl: item.lc.toDataURL('image/png')
          };
        })
        .filter((x) => x.count > 25)
        .sort((a, b) => b.count - a.count)
        .map((item, idx) => ({
          id: `tlayer_${Date.now().toString(36)}_${idx}`,
          kind: 'image',
          name: `색지 레이어 ${idx + 1} (${item.hex})`,
          imageUrl: item.imageUrl,
          x: bx,
          y: by,
          w: Math.round(targetW),
          h: Math.round(targetH),
          rot: 0,
          layerIdx: Math.min(3, idx + 1),
          paperId: paperPresets[idx % paperPresets.length],
          color: item.hex,
          applyMode: idx === 0 ? 'manual' : 'tweezer',
          pixelCount: item.count
        }));

      resolve({ cutoutUrl: cutout.dataUrl, layers });
    };
    cleanImg.src = cutout.dataUrl;
  });
}

// =====================================================================
// 3. 기존 슈링클스 도안 정밀화 엔진 (배경 노이즈 제거 + 선화 샤프닝 + 깔끔한 외곽 정리)
// =====================================================================
export function refineShrinklesBlueprint(imgEl, opts = {}) {
  const { threshold = 175, lineDarken = 1.35, removePaperBg = true } = opts;
  const S = 512;
  const ratio = Math.min(1, S / Math.max(imgEl.width || 1, imgEl.height || 1));
  const w = Math.max(8, Math.round((imgEl.width || 300) * ratio));
  const h = Math.max(8, Math.round((imgEl.height || 300) * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 적응형 그레이스케일 + 노이즈 제거 + 선화 대비 강화
  const luma = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    luma[i] = Math.round(d[o] * 0.299 + d[o + 1] * 0.587 + d[o + 2] * 0.114);
  }

  // 3x3 미디언 근사 노이즈 제거 후 선명한 잉크 선화 추출
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const o = idx * 4;
      const avg = (
        luma[idx - w - 1] + luma[idx - w] + luma[idx - w + 1] +
        luma[idx - 1] + luma[idx] * 2 + luma[idx + 1] +
        luma[idx + w - 1] + luma[idx + w] + luma[idx + w + 1]
      ) / 10;

      if (avg < threshold) {
        // 선화 픽셀: 잉크처럼 선명하게 정밀화!
        const inkStrength = Math.min(1, Math.max(0.25, ((threshold - avg) / Math.max(20, threshold)) * lineDarken));
        d[o] = Math.round(22 * (1 - inkStrength) + 18 * inkStrength);
        d[o + 1] = Math.round(22 * (1 - inkStrength) + 18 * inkStrength);
        d[o + 2] = Math.round(24 * (1 - inkStrength) + 22 * inkStrength);
        d[o + 3] = Math.min(255, Math.round(inkStrength * 255));
      } else if (removePaperBg) {
        // 종이 배경은 완전 투명 처리 -> 아래 슈링클지 질감 & 채색이 그대로 비침!
        d[o + 3] = 0;
      } else {
        d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = 255;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return { refinedUrl: c.toDataURL('image/png'), width: w, height: h };
}

// =====================================================================
// 4. 프로 드로잉 엔진: 손떨림 방지(Pulled-String) + QuickShape 스마트 도형 자동 보정
// =====================================================================
export function stabilizeStrokePoint(prevPt, rawPt, strengthPct = 60) {
  if (!prevPt || strengthPct <= 0) return rawPt;
  const alpha = Math.max(0.12, 1 - (strengthPct / 100) * 0.84);
  const lagRadius = (strengthPct / 100) * 3.8;
  const dist = Math.hypot(rawPt.x - prevPt.x, rawPt.y - prevPt.y);
  if (dist < lagRadius) return prevPt;
  return {
    x: Number((prevPt.x + (rawPt.x - prevPt.x) * alpha).toFixed(2)),
    y: Number((prevPt.y + (rawPt.y - prevPt.y) * alpha).toFixed(2)),
    t: rawPt.t || Date.now()
  };
}

function rdpSimplify(pts, eps = 3.0) {
  if (!pts || pts.length <= 2) return pts || [];
  let maxD = 0, idx = 0;
  const a = pts[0], b = pts[pts.length - 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const t = Math.max(0, Math.min(1, ((pts[i].x - a.x) * dx + (pts[i].y - a.y) * dy) / lenSq));
    const px = a.x + t * dx, py = a.y + t * dy;
    const d = Math.hypot(pts[i].x - px, pts[i].y - py);
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD > eps) {
    const left = rdpSimplify(pts.slice(0, idx + 1), eps);
    const right = rdpSimplify(pts.slice(idx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [a, b];
}

/**
 * 어설프게 그린 손그림을 분석해 완벽한 원/타원 · 사각형 · 삼각형 · 직선 · 아치 베지어 곡선으로 스마트 보정!
 */
export function recognizeQuickShape(pts) {
  if (!pts || pts.length < 4) return null;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let totalLen = 0;
  for (let i = 0; i < pts.length; i++) {
    if (pts[i].x < minX) minX = pts[i].x;
    if (pts[i].x > maxX) maxX = pts[i].x;
    if (pts[i].y < minY) minY = pts[i].y;
    if (pts[i].y > maxY) maxY = pts[i].y;
    if (i > 0) totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);
  if (diag < 8 || totalLen < 10) return null;

  const first = pts[0];
  const last = pts[pts.length - 1];
  const endDist = Math.hypot(last.x - first.x, last.y - first.y);
  const isClosed = endDist < Math.max(16, diag * 0.34);

  // 1) 직선 판별 (시작~끝 거리와 총 이동 거리가 거의 같으면 완벽한 직선!)
  if (!isClosed && endDist / totalLen > 0.91) {
    let x2 = last.x, y2 = last.y;
    const ang = Math.atan2(y2 - first.y, x2 - first.x) * (180 / Math.PI);
    const snapAng = Math.round(ang / 15) * 15;
    if (Math.abs(ang - snapAng) <= 6) {
      const r = (snapAng * Math.PI) / 180;
      x2 = first.x + Math.cos(r) * endDist;
      y2 = first.y + Math.sin(r) * endDist;
    }
    return {
      shapeType: 'line',
      label: '스마트 직선 보정',
      x1: Number(first.x.toFixed(1)),
      y1: Number(first.y.toFixed(1)),
      x2: Number(x2.toFixed(1)),
      y2: Number(y2.toFixed(1)),
      svgD: `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`
    };
  }

  // 2) 닫힌 도형 판별: 원/타원 vs 사각형 vs 삼각형
  if (isClosed && w > 8 && h > 8) {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = w / 2;
    const ry = h / 2;

    // 원/타원 적합도 검사: 각 점이 정규화 반지름 1.0에 얼마나 가까운지 측정
    let radErrSum = 0;
    for (let i = 0; i < pts.length; i++) {
      const nx = (pts[i].x - cx) / Math.max(1, rx);
      const ny = (pts[i].y - cy) / Math.max(1, ry);
      radErrSum += Math.abs(Math.hypot(nx, ny) - 1);
    }
    const meanRadErr = radErrSum / pts.length;

    // 사각형 적합도 검사: 각 점이 바운딩 박스 4변에 얼마나 가까운지 측정
    let boxErrSum = 0;
    for (let i = 0; i < pts.length; i++) {
      const dEdge = Math.min(
        Math.abs(pts[i].x - minX),
        Math.abs(pts[i].x - maxX),
        Math.abs(pts[i].y - minY),
        Math.abs(pts[i].y - maxY)
      );
      boxErrSum += dEdge / Math.max(1, Math.min(rx, ry));
    }
    const meanBoxErr = boxErrSum / pts.length;

    // RDP 단순화로 꼭짓점 개수 확인
    const simp = rdpSimplify([...pts, pts[0]], Math.max(4, diag * 0.08));
    const uniqueVerts = simp.slice(0, -1);

    // 삼각형 (3꼭짓점)
    if (uniqueVerts.length === 3 && meanRadErr > 0.14) {
      const [v0, v1, v2] = uniqueVerts;
      return {
        shapeType: 'triangle',
        label: '스마트 삼각형 보정',
        cx, cy,
        verts: uniqueVerts,
        svgD: `M ${v0.x.toFixed(1)} ${v0.y.toFixed(1)} L ${v1.x.toFixed(1)} ${v1.y.toFixed(1)} L ${v2.x.toFixed(1)} ${v2.y.toFixed(1)} Z`
      };
    }

    // 사각형 / 정사각형
    if (meanBoxErr < meanRadErr * 0.92 && meanBoxErr < 0.24) {
      const isSq = Math.abs(w - h) / Math.max(w, h) < 0.18;
      const fw = isSq ? (w + h) / 2 : w;
      const fh = isSq ? fw : h;
      const fx = cx - fw / 2;
      const fy = cy - fh / 2;
      return {
        shapeType: 'rect',
        label: isSq ? '스마트 정사각형 보정' : '스마트 사각형 보정',
        x: Number(fx.toFixed(1)),
        y: Number(fy.toFixed(1)),
        w: Number(fw.toFixed(1)),
        h: Number(fh.toFixed(1)),
        cx, cy,
        svgD: `M ${fx.toFixed(1)} ${fy.toFixed(1)} L ${(fx + fw).toFixed(1)} ${fy.toFixed(1)} L ${(fx + fw).toFixed(1)} ${(fy + fh).toFixed(1)} L ${fx.toFixed(1)} ${(fy + fh).toFixed(1)} Z`
      };
    }

    // 원 / 타원
    if (meanRadErr < 0.28) {
      const isCircle = Math.abs(rx - ry) / Math.max(rx, ry) < 0.22;
      const frx = isCircle ? (rx + ry) / 2 : rx;
      const fry = isCircle ? frx : ry;
      const ptsCircle = [];
      for (let k = 0; k <= 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        ptsCircle.push({ x: cx + Math.cos(a) * frx, y: cy + Math.sin(a) * fry });
      }
      return {
        shapeType: isCircle ? 'circle' : 'ellipse',
        label: isCircle ? '스마트 정원 보정' : '스마트 타원 보정',
        cx: Number(cx.toFixed(1)),
        cy: Number(cy.toFixed(1)),
        rx: Number(frx.toFixed(1)),
        ry: Number(fry.toFixed(1)),
        points: ptsCircle,
        svgD: `M ${(cx - frx).toFixed(1)} ${cy.toFixed(1)} A ${frx.toFixed(1)} ${fry.toFixed(1)} 0 1 0 ${(cx + frx).toFixed(1)} ${cy.toFixed(1)} A ${frx.toFixed(1)} ${fry.toFixed(1)} 0 1 0 ${(cx - frx).toFixed(1)} ${cy.toFixed(1)} Z`
      };
    }
  }

  // 3) 열린 곡선 -> 매끄러운 2차 베지어 아치 보정
  const mid = pts[Math.floor(pts.length / 2)];
  const cpx = 2 * mid.x - 0.5 * (first.x + last.x);
  const cpy = 2 * mid.y - 0.5 * (first.y + last.y);
  return {
    shapeType: 'quad',
    label: '스마트 아치 곡선 보정',
    x1: Number(first.x.toFixed(1)),
    y1: Number(first.y.toFixed(1)),
    cx: Number(cpx.toFixed(1)),
    cy: Number(cpy.toFixed(1)),
    x2: Number(last.x.toFixed(1)),
    y2: Number(last.y.toFixed(1)),
    svgD: `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${last.x.toFixed(1)} ${last.y.toFixed(1)}`
  };
}

// =====================================================================
// 5. POSCA 아크릴마카 펜촉 세분화 물리 스펙 & 프로 드로잉 렌더러
// =====================================================================
export const POSCA_PRO_NIBS = [
  { id: 'pc_1mr', mediaId: 'posca_acrylic', code: 'PC-1MR', name: 'POSCA 0.7mm 극세사 핀촉', width: 1.5, nibShape: 'pin', opacity: 0.98, desc: '눈·속눈썹·초정밀 캐릭터 외곽선 전용 금속 핀촉' },
  { id: 'pc_1m', mediaId: 'posca_acrylic', code: 'PC-1M', name: 'POSCA 1.0mm 세필 둥근촉', width: 2.4, nibShape: 'round', opacity: 0.96, desc: '캘리 문구·세밀 디테일·하이라이트 점찍기' },
  { id: 'pc_3m', mediaId: 'posca_acrylic', code: 'PC-3M', name: 'POSCA 1.5mm 만능 둥근촉', width: 4.2, nibShape: 'round', opacity: 0.95, desc: '가장 많이 쓰는 만능 윤곽·소면적 채색 촉' },
  { id: 'pc_5m', mediaId: 'posca_acrylic', code: 'PC-5M', name: 'POSCA 2.5mm 중형 둥근촉', width: 7.4, nibShape: 'round_thick', opacity: 0.96, desc: '볼터치·넓은 면적 불투명 크리미 채색' },
  { id: 'pc_8k', mediaId: 'posca_acrylic', code: 'PC-8K', name: 'POSCA 8.0mm 납작 끌촉', width: 12.5, nibShape: 'chisel', opacity: 0.94, desc: '35° 납작 끌촉 — 획 방향에 따라 굵기가 변하는 캘리/배경 채색' },
  { id: 'prismacolor', mediaId: 'colored_pencil', code: 'PENCIL', name: '프리즈마 유성 색연필', width: 5.5, nibShape: 'pencil_grain', opacity: 0.62, desc: '사포면 질감이 살아나는 텍스처 결 · 구우면 2.2배 진해짐' },
  { id: 'oil_pastel', mediaId: 'oil_pastel', code: 'PASTEL', name: '몽환 오일파스텔 블렌딩', width: 10.5, nibShape: 'pastel_soft', opacity: 0.74, desc: '부드럽게 번지는 유화 크레용 터치 (UV레진 필수)' },
  { id: 'brush_pen', mediaId: 'perm_marker', code: 'BRUSH', name: '필압 캘리 붓펜 (유성)', width: 4.0, nibShape: 'taper_brush', opacity: 0.92, desc: '그리는 속도에 따라 필압이 강약 조절되는 붓펜' }
];

export function renderProMarkerStroke(ctx, stroke, bakeT = 0) {
  const pts = stroke.points || [];
  if (pts.length === 0) return;

  const nib = POSCA_PRO_NIBS.find((n) => n.id === stroke.nibId) || POSCA_PRO_NIBS[2];
  const baseOp = nib.opacity;
  const dynOp = Math.min(1, baseOp + (1 - baseOp) * 0.92 * bakeT);
  const [r, g, b] = hexToRgb(stroke.color || '#1F1D1B');
  const w = Number(stroke.width) || nib.width;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1) 납작 끌촉 (POSCA PC-8K Chisel Nib): 35° 각도 납작 리본 스트로크!
  if (nib.nibShape === 'chisel') {
    const chAngle = (35 * Math.PI) / 180;
    const dx = Math.cos(chAngle) * (w * 0.55);
    const dy = Math.sin(chAngle) * (w * 0.55);
    ctx.fillStyle = `rgba(${r},${g},${b},${dynOp})`;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x - dx, pts[0].y - dy);
      ctx.lineTo(pts[0].x + dx, pts[0].y + dy);
      ctx.lineWidth = Math.max(2.2, w * 0.28);
      ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp})`;
      ctx.stroke();
    } else {
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1], p1 = pts[i];
        ctx.beginPath();
        ctx.moveTo(p0.x - dx, p0.y - dy);
        ctx.lineTo(p0.x + dx, p0.y + dy);
        ctx.lineTo(p1.x + dx, p1.y + dy);
        ctx.lineTo(p1.x - dx, p1.y - dy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // 2) 프리즈마 유성 색연필 (사포면 입자결 다중 가닥 질감!)
  if (nib.nibShape === 'pencil_grain') {
    ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp * 0.55})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // 사포면 결 스캐터 (실제 색연필 그레인 느낌)
    ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, dynOp * 0.85)})`;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      for (let k = 0; k < 7; k++) {
        const ox = (hash2(i, k, 11) - 0.5) * w * 1.1;
        const oy = (hash2(i, k, 23) - 0.5) * w * 1.1;
        ctx.fillRect(p.x + ox, p.y + oy, 1.1, 1.1);
      }
    }
    ctx.restore();
    return;
  }

  // 3) 오일파스텔 몽환 소프트 블렌딩
  if (nib.nibShape === 'pastel_soft') {
    ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp * 0.28})`;
    ctx.lineWidth = w * 1.48;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp * 0.72})`;
    ctx.lineWidth = w * 0.88;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 4) 필압 캘리 붓펜 (이동 거리=속도 기반 가변 굵기!)
  if (nib.nibShape === 'taper_brush' && pts.length >= 2) {
    ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp})`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1], p1 = pts[i];
      const segDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const pressure = Math.max(0.35, Math.min(1.45, 1.35 - segDist * 0.08));
      const endTaper = i < 3 ? i / 3 : i > pts.length - 4 ? Math.max(0.3, (pts.length - i) / 4) : 1;
      ctx.lineWidth = Math.max(0.8, w * pressure * endTaper);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 5) POSCA PC-1MR / 1M / 3M / 5M: 불투명 크리미 아크릴 페인트 + 미세한 잉크 테두리 밀도!
  ctx.strokeStyle = `rgba(${r},${g},${b},${dynOp})`;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) {
    ctx.lineTo(pts[0].x + 0.15, pts[0].y + 0.15);
  } else if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
  ctx.stroke();

  // 중형/만능 POSCA 아크릴 물감의 미세한 촉촉한 광택 하이라이트(PC-3M/5M)
  if ((nib.nibShape === 'round_thick' || nib.nibShape === 'round') && w >= 4.0 && (r + g + b) < 690) {
    ctx.strokeStyle = `rgba(255,255,255,${0.14 * dynOp})`;
    ctx.lineWidth = Math.max(0.7, w * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}


// =====================================================================
// 6. 글라스아트 스케치/사진 -> 스마트 누끼 -> 자동 라인따기 & 번호 파츠 벡터 추출기
// =====================================================================
export function extractGlassAutoVectorParts(imgEl, opts = {}) {
  const { widthMm = 140, heightMm = 160, tolerance = 36, edgeThreshold = 135, partCount = 5 } = opts;
  const cutout = smartRemoveBackground(imgEl, { tolerance, feather: 1, maxSide: 320, tightenCrop: true });
  return new Promise((resolve) => {
    const cleanImg = new Image();
    cleanImg.onload = () => {
      const S = 140;
      const ar = cleanImg.width / Math.max(1, cleanImg.height);
      const gw = ar >= 1 ? S : Math.max(48, Math.round(S * ar));
      const gh = ar >= 1 ? Math.max(48, Math.round(S / ar)) : S;
      const c = document.createElement('canvas');
      c.width = gw; c.height = gh;
      const ctx = c.getContext('2d');
      ctx.drawImage(cleanImg, 0, 0, gw, gh);
      const { data } = ctx.getImageData(0, 0, gw, gh);
      const padMm = 12;
      const availW = Math.max(20, widthMm - padMm * 2);
      const availH = Math.max(20, heightMm - padMm * 2);
      const fitS = Math.min(availW / gw, availH / gh);
      const offX = (widthMm - gw * fitS) / 2;
      const offY = (heightMm - gh * fitS) / 2;

      const luma = (x, y) => {
        const i = (y * gw + x) * 4;
        return data[i + 3] < 45 ? 255 : data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      };
      const segments = [];
      for (let y = 3; y < gh - 3; y += 6) {
        let startX = null;
        for (let x = 2; x < gw - 2; x += 2) {
          const g = Math.abs(luma(x + 1, y) - luma(x - 1, y)) + Math.abs(luma(x, y + 1) - luma(x, y - 1));
          const hit = g > edgeThreshold && data[(y * gw + x) * 4 + 3] > 60;
          if (hit && startX === null) startX = x;
          if ((!hit || x >= gw - 4) && startX !== null) {
            if (x - startX >= 8) {
              segments.push({
                id: `autoln_h_${y}_${startX}_${Date.now().toString(36)}`,
                kind: 'line',
                x1: Number((offX + startX * fitS).toFixed(1)),
                y1: Number((offY + y * fitS).toFixed(1)),
                x2: Number((offX + x * fitS).toFixed(1)),
                y2: Number((offY + y * fitS).toFixed(1)),
                cx: Number((offX + ((startX + x) / 2) * fitS).toFixed(1)),
                cy: Number((offY + y * fitS).toFixed(1)),
                widthMm: 3.0,
                colorId: 'antique'
              });
            }
            startX = null;
          }
        }
      }
      for (let x = 3; x < gw - 3; x += 8) {
        let startY = null;
        for (let y = 2; y < gh - 2; y += 2) {
          const g = Math.abs(luma(x + 1, y) - luma(x - 1, y)) + Math.abs(luma(x, y + 1) - luma(x, y - 1));
          const hit = g > edgeThreshold && data[(y * gw + x) * 4 + 3] > 60;
          if (hit && startY === null) startY = y;
          if ((!hit || y >= gh - 4) && startY !== null) {
            if (y - startY >= 8) {
              segments.push({
                id: `autoln_v_${x}_${startY}_${Date.now().toString(36)}`,
                kind: 'line',
                x1: Number((offX + x * fitS).toFixed(1)),
                y1: Number((offY + startY * fitS).toFixed(1)),
                x2: Number((offX + x * fitS).toFixed(1)),
                y2: Number((offY + y * fitS).toFixed(1)),
                cx: Number((offX + x * fitS).toFixed(1)),
                cy: Number((offY + ((startY + y) / 2) * fitS).toFixed(1)),
                widthMm: 3.0,
                colorId: 'antique'
              });
            }
            startY = null;
          }
        }
      }

      const pixels = [];
      for (let y = 0; y < gh; y += 2) {
        for (let x = 0; x < gw; x += 2) {
          const o = (y * gw + x) * 4;
          if (data[o + 3] > 80) pixels.push([data[o], data[o + 1], data[o + 2], x, y]);
        }
      }
      const K = Math.max(2, Math.min(8, Number(partCount) || 5));
      const shapes = [];
      if (pixels.length >= K * 6) {
        const cents = [];
        for (let k = 0; k < K; k++) {
          const p = pixels[Math.floor(((k + 0.5) / K) * pixels.length)];
          cents.push([p[0], p[1], p[2]]);
        }
        for (let it = 0; it < 6; it++) {
          const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
          for (let i = 0; i < pixels.length; i++) {
            const p = pixels[i];
            let bk = 0, bd = 1e12;
            for (let k = 0; k < K; k++) {
              const d2 = (p[0] - cents[k][0]) ** 2 + (p[1] - cents[k][1]) ** 2 + (p[2] - cents[k][2]) ** 2;
              if (d2 < bd) { bd = d2; bk = k; }
            }
            sums[bk][0] += p[0]; sums[bk][1] += p[1]; sums[bk][2] += p[2]; sums[bk][3] += 1;
          }
          for (let k = 0; k < K; k++) {
            if (sums[k][3] > 0) cents[k] = [sums[k][0] / sums[k][3], sums[k][1] / sums[k][3], sums[k][2] / sums[k][3]];
          }
        }
        const boxes = Array.from({ length: K }, () => ({ minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, cnt: 0 }));
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          let bk = 0, bd = 1e12;
          for (let k = 0; k < K; k++) {
            const d2 = (p[0] - cents[k][0]) ** 2 + (p[1] - cents[k][1]) ** 2 + (p[2] - cents[k][2]) ** 2;
            if (d2 < bd) { bd = d2; bk = k; }
          }
          const bx = boxes[bk];
          if (p[3] < bx.minX) bx.minX = p[3];
          if (p[3] > bx.maxX) bx.maxX = p[3];
          if (p[4] < bx.minY) bx.minY = p[4];
          if (p[4] > bx.maxY) bx.maxY = p[4];
          bx.cnt += 1;
        }
        let num = 1;
        boxes.forEach((bx, k) => {
          if (bx.cnt < 8) return;
          const x1 = Number((offX + bx.minX * fitS).toFixed(1));
          const y1 = Number((offY + bx.minY * fitS).toFixed(1));
          const x2 = Number((offX + bx.maxX * fitS).toFixed(1));
          const y2 = Number((offY + bx.maxY * fitS).toFixed(1));
          const w = Math.max(8, x2 - x1);
          const h = Math.max(8, y2 - y1);
          const cx = Number((x1 + w / 2).toFixed(1));
          const cy = Number((y1 + h / 2).toFixed(1));
          const r = Number((Math.min(w, h) * 0.22).toFixed(1));
          const svgD = `M ${(x1 + r).toFixed(1)} ${y1} L ${(x1 + w - r).toFixed(1)} ${y1} Q ${x1 + w} ${y1} ${x1 + w} ${(y1 + r).toFixed(1)} L ${x1 + w} ${(y1 + h - r).toFixed(1)} Q ${x1 + w} ${y1 + h} ${(x1 + w - r).toFixed(1)} ${y1 + h} L ${(x1 + r).toFixed(1)} ${y1 + h} Q ${x1} ${y1 + h} ${x1} ${(y1 + h - r).toFixed(1)} L ${x1} ${(y1 + r).toFixed(1)} Q ${x1} ${y1} ${(x1 + r).toFixed(1)} ${y1} Z`;
          const hex = rgbToHex(cents[k][0], cents[k][1], cents[k][2]);
          shapes.push({
            id: `autopart_${k}_${Date.now().toString(36)}`,
            shapeType: 'rect',
            label: `자동누끼 파츠 ${num}`,
            x: x1, y: y1, w: Number(w.toFixed(1)), h: Number(h.toFixed(1)),
            cx, cy,
            r: Number((Math.min(w, h) / 2).toFixed(1)),
            svgD,
            fillHex: hex,
            widthMm: 3.0,
            colorId: 'antique',
            numberTag: num
          });
          num += 1;
        });
      }
      resolve({ cutoutUrl: cutout.dataUrl, segments: segments.slice(0, 36), shapes });
    };
    cleanImg.src = cutout.dataUrl;
  });
}
