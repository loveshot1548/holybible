// src/components/GeneralNoteBrushEngine.js
// Procreate/Fresco-Grade Procedural HTML5 Canvas Brush, Pattern & Artistic Stamp Engine
// - Zero external dependencies · Deterministic seeded PRNG (no redraw flicker) · Apple Pencil pressure + velocity dynamics

export const BRUSH_CATEGORIES = [
  { id: 'watercolor', label: '수채 · 번짐' },
  { id: 'bristle', label: '붓터치 · 아크릴' },
  { id: 'pattern', label: '패턴 · 데코선' },
  { id: 'writing', label: '필기 · 스탬프' }
];

export const ART_BRUSH_CATALOG = [
  // 1. 수채화 · 번짐
  { id: 'wcHard', cat: 'watercolor', label: '수채 하드엣지', desc: '가장자리 안료가 모이는 선명한 수채화', defaultSize: 7, defaultOpacity: 0.78, defaultColor: '#2B6CC4' },
  { id: 'wcWash', cat: 'watercolor', label: '수채 투명워시', desc: '부드럽게 겹쳐지는 파스텔 수채 마커', defaultSize: 10, defaultOpacity: 0.56, defaultColor: '#38BDF8' },
  { id: 'wcBloom', cat: 'watercolor', label: '물번짐 · 스플래시', desc: '젖은 종이 물번짐 + 물방울 튐 효과', defaultSize: 12, defaultOpacity: 0.72, defaultColor: '#1D4ED8' },
  { id: 'wcGranulate', cat: 'watercolor', label: '거친 수채 입자', desc: '수채화지 요철에 안료가 마르는 텍스처', defaultSize: 10, defaultOpacity: 0.84, defaultColor: '#E11D48' },
  { id: 'blender', cat: 'watercolor', label: '물블렌더', desc: '칠해진 물감을 부드럽게 문질러 혼합', defaultSize: 9, defaultOpacity: 0.85, defaultColor: '#38BDF8' },

  // 2. 붓터치 · 아크릴 · 갈필
  { id: 'dryAcrylic', cat: 'bristle', label: '드라이 아크릴 평붓', desc: '붓모가 자연스럽게 갈라지는 넓적 붓터치', defaultSize: 11, defaultOpacity: 0.92, defaultColor: '#1E4E5F' },
  { id: 'oilCanvas', cat: 'bristle', label: '캔버스 유화 · 과슈', desc: '캔버스 직조 질감이 살아있는 두터운 붓', defaultSize: 11, defaultOpacity: 0.88, defaultColor: '#2563EB' },
  { id: 'inkDry', cat: 'bristle', label: '거친 갈필 먹붓', desc: '강약과 갈필이 살아있는 손그림 먹붓', defaultSize: 8, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'spongeDab', cat: 'bristle', label: '스펀지 · 잎사귀', desc: '구름·나뭇잎·배경을 톡톡 찍는 스펀지', defaultSize: 12, defaultOpacity: 0.75, defaultColor: '#4338CA' },
  { id: 'splatter', cat: 'bristle', label: '잉크 · 물감 튀김', desc: '붓을 튕긴 듯 유기적 물방울 분산', defaultSize: 9, defaultOpacity: 0.85, defaultColor: '#1D4ED8' },

  // 3. 손그림 패턴 · 데코 라인 (경로를 따라 자동 패턴 드로잉!)
  { id: 'patLoop', cat: 'pattern', label: '루프 캘리선', desc: '경로를 따라 그려지는 손그림 루프 장식', defaultSize: 4.5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patWaveDot', cat: 'pattern', label: '물결 · 도트선', desc: '물결 곡선 사이 점이 찍히는 감성 라인', defaultSize: 4.5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patZigzag', cat: 'pattern', label: '지그재그선', desc: '손그림 느낌의 경쾌한 지그재그 패턴', defaultSize: 4.5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patCircles', cat: 'pattern', label: '손그림 링체인', desc: '동글동글 이어지는 손그림 원형 체인', defaultSize: 5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patDashBead', cat: 'pattern', label: '비즈 · 점선', desc: '선과 점이 번갈아 이어지는 다이어리선', defaultSize: 4.5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patArrow', cat: 'pattern', label: '손그림 화살표', desc: '그린 방향을 따라 연속 그려지는 화살표', defaultSize: 5, defaultOpacity: 0.95, defaultColor: '#1E293B' },
  { id: 'patHatch', cat: 'pattern', label: '해칭 빗금', desc: '스케치 음영·패턴용 손그림 빗금 브러시', defaultSize: 7, defaultOpacity: 0.88, defaultColor: '#1E293B' },
  { id: 'patScribble', cat: 'pattern', label: '스크리블 낙서', desc: '펜으로 겹쳐 그린 듯한 감성 스크리블', defaultSize: 7, defaultOpacity: 0.90, defaultColor: '#1E293B' },

  // 4. 필기 · 스탬프 · 도구
  { id: 'fountain', cat: 'writing', label: '만년필', desc: '각도와 속도에 따라 굵기가 변하는 펜', defaultSize: 3.5, defaultOpacity: 1.0, defaultColor: '#1E293B' },
  { id: 'pencil', cat: 'writing', label: '미술연필', desc: '연필심 흑연 입자가 살아있는 스케치 연필', defaultSize: 3.5, defaultOpacity: 0.92, defaultColor: '#475569' },
  { id: 'highlighter', cat: 'writing', label: '형광펜', desc: '글씨를 가리지 않는 투명 형광 마커', defaultSize: 5, defaultOpacity: 0.45, defaultColor: '#FACC15' },
  { id: 'pen', cat: 'writing', label: '볼펜', desc: '깔끔하고 일정한 두께의 필기 볼펜', defaultSize: 3, defaultOpacity: 1.0, defaultColor: '#0284C7' },
  { id: 'charcoal', cat: 'writing', label: '크레용 · 목탄', desc: '부드럽게 번지는 오일파스텔/목탄', defaultSize: 6, defaultOpacity: 0.90, defaultColor: '#EF4444' },
  { id: 'eraser', cat: 'writing', label: '지우개', desc: '원하는 영역을 부드럽게 지움', defaultSize: 6, defaultOpacity: 1.0, defaultColor: '#F472B6' },
  // 1-Tap & Drag Artistic Stamps
  { id: 'stampWcBlob', cat: 'writing', label: '스탬프: 수채원', desc: '드래그로 크기 조절하는 수채 번짐 원형', isStamp: true, defaultSize: 10, defaultOpacity: 0.78, defaultColor: '#2563EB' },
  { id: 'stampDryRing', cat: 'writing', label: '스탬프: 드라이링', desc: '거친 붓으로 그린 손그림 원형 테두리', isStamp: true, defaultSize: 10, defaultOpacity: 0.92, defaultColor: '#1E293B' },
  { id: 'stampBrushBar', cat: 'writing', label: '스탬프: 붓배너', desc: '제목 밑에 깔기 좋은 드라이 아크릴 띠', isStamp: true, defaultSize: 10, defaultOpacity: 0.88, defaultColor: '#1E4E5F' },
  { id: 'stampScribbleOrb', cat: 'writing', label: '스탬프: 스크리블원', desc: '손으로 빙글빙글 그린 스케치 원형', isStamp: true, defaultSize: 10, defaultOpacity: 0.90, defaultColor: '#1E293B' },
  { id: 'stampLabelFrame', cat: 'writing', label: '스탬프: 손그림프레임', desc: '텍스트를 넣기 좋은 빈티지 손그림 테두리', isStamp: true, defaultSize: 10, defaultOpacity: 0.94, defaultColor: '#1E293B' },
  { id: 'stampDotsCluster', cat: 'writing', label: '스탬프: 도트패턴', desc: '감성 일러스트 배경용 손그림 점/씨앗 무리', isStamp: true, defaultSize: 10, defaultOpacity: 0.90, defaultColor: '#1E293B' }
];

export const ART_BRUSH_MAP = ART_BRUSH_CATALOG.reduce((acc, b) => {
  acc[b.id] = b;
  return acc;
}, {});

export const CURATED_COLOR_PALETTES = [
  {
    name: '수채화 · 인디고',
    colors: ['#1E293B', '#1B365D', '#2B6CC4', '#5B9BD5', '#8AB4CE', '#1E4E5F', '#2E7D7B', '#7FB3B0']
  },
  {
    name: '감성 · 플로럴',
    colors: ['#BE123C', '#E11D48', '#F472B6', '#F59E0B', '#D97706', '#8B5CF6', '#10B981', '#65A30D']
  },
  {
    name: '파스텔 · 저널',
    colors: ['#60A5FA', '#F9A8D4', '#FDE047', '#6EE7B7', '#FDBA74', '#C4B5FD', '#94A3B8', '#78350F']
  }
];

// Deterministic fast hash PRNG (0..1) so strokes NEVER flicker across redraws
function hash01(seed, idx = 0) {
  const x = Math.sin(seed * 12.9898 + idx * 78.233 + 43.17) * 43758.5453123;
  return x - Math.floor(x);
}

export function resolveAdaptiveColor(color, isDark) {
  if (!color) return isDark ? '#F8FAFC' : '#1E293B';
  const upper = String(color).toUpperCase();
  if (isDark && (upper === '#1E293B' || upper === '#111827' || upper === '#000000')) return '#F8FAFC';
  if (!isDark && (upper === '#F8FAFC' || upper === '#FFFFFF')) return '#1E293B';
  return color;
}

export function traceSmoothPath(ctx, points) {
  if (!points || points.length === 0) return;
  ctx.beginPath();
  if (points.length === 1) {
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
    return;
  }
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    ctx.quadraticCurveTo(
      points[i].x,
      points[i].y,
      (points[i].x + points[i + 1].x) / 2,
      (points[i].y + points[i + 1].y) / 2
    );
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
}

// Arc-length uniform resampling along a polyline (essential for realistic bristle & pattern brushes!)
function resamplePointsByStep(points, stepPx = 3) {
  if (!points || points.length === 0) return [];
  if (points.length === 1) return [{ x: points[0].x, y: points[0].y, p: points[0].p ?? 0.5, ang: 0, dist: 0, t: 0 }];

  const out = [];
  let accumDist = 0;
  let totalLen = 0;
  for (let i = 1; i < points.length; i++) {
    totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  totalLen = Math.max(0.001, totalLen);

  let prev = points[0];
  let carry = 0;
  const firstAng = Math.atan2(points[1].y - points[0].y, points[1].x - points[0].x);
  out.push({ x: prev.x, y: prev.y, p: prev.p ?? 0.5, ang: firstAng, dist: 0, t: 0 });

  for (let i = 1; i < points.length; i++) {
    const cur = points[i];
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 0.01) continue;
    const ang = Math.atan2(dy, dx);
    let d = stepPx - carry;
    while (d <= segLen) {
      const frac = d / segLen;
      const nx = prev.x + dx * frac;
      const ny = prev.y + dy * frac;
      const np = (prev.p ?? 0.5) + ((cur.p ?? 0.5) - (prev.p ?? 0.5)) * frac;
      accumDist += stepPx;
      out.push({ x: nx, y: ny, p: np, ang, dist: accumDist, t: Math.min(1, accumDist / totalLen) });
      d += stepPx;
    }
    carry = segLen - (d - stepPx);
    prev = cur;
  }
  const last = points[points.length - 1];
  const lastAng = out.length > 0 ? out[out.length - 1].ang : 0;
  out.push({ x: last.x, y: last.y, p: last.p ?? 0.5, ang: lastAng, dist: totalLen, t: 1 });
  return out;
}

// =====================================================================
// Procedural Grain & Canvas Weave Textures (Cached Singletons)
// =====================================================================
let _wcGrainCanvas = null;
function getWatercolorGrainCanvas() {
  if (_wcGrainCanvas) return _wcGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const gctx = c.getContext('2d');
  const img = gctx.createImageData(96, 96);
  const data = img.data;
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      const idx = (y * 96 + x) * 4;
      const r1 = hash01(x * 1.13, y * 1.71);
      const r2 = hash01((x >> 1) * 2.3, (y >> 1) * 3.1);
      const val = r1 * 0.55 + r2 * 0.45;
      data[idx + 3] = val > 0.48 ? Math.round((val - 0.48) * 270) : 0;
    }
  }
  gctx.putImageData(img, 0, 0);
  _wcGrainCanvas = c;
  return c;
}

let _canvasWeaveTex = null;
function getCanvasWeaveTexture() {
  if (_canvasWeaveTex) return _canvasWeaveTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const gctx = c.getContext('2d');
  const img = gctx.createImageData(64, 64);
  const data = img.data;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const idx = (y * 64 + x) * 4;
      const weave = Math.sin(x * 1.25) * 0.5 + Math.cos(y * 1.25) * 0.5;
      const noise = hash01(x, y) * 0.35;
      const v = (weave * 0.5 + 0.5) * 0.65 + noise;
      data[idx + 3] = v > 0.56 ? Math.round((v - 0.56) * 290) : 0;
    }
  }
  gctx.putImageData(img, 0, 0);
  _canvasWeaveTex = c;
  return c;
}

// =====================================================================
// 1. WATERCOLOR FAMILY RENDERERS (Hard Edge, Soft Wash, Wet Bloom, Granulated)
// =====================================================================
function renderWetOnDryWatercolor(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { color, size = 7, opacity = 0.78, points } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');
  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const strokeW = Math.max(8, size * 3.5);

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';

  sCtx.globalCompositeOperation = 'source-over';
  sCtx.strokeStyle = resolvedColor;
  sCtx.globalAlpha = 1.0;
  sCtx.lineWidth = strokeW;
  traceSmoothPath(sCtx, points);
  sCtx.stroke();

  if (strokeW > 5) {
    const rim = Math.max(2.0, Math.min(4.6, strokeW * 0.14));
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.lineWidth = Math.max(1.5, strokeW - rim * 2);
    sCtx.globalAlpha = 0.54;
    traceSmoothPath(sCtx, points);
    sCtx.stroke();
  }

  const pattern = sCtx.createPattern(getWatercolorGrainCanvas(), 'repeat');
  if (pattern) {
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.globalAlpha = 0.24;
    sCtx.fillStyle = pattern;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = Math.max(0.22, Math.min(0.95, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

function renderSoftWatercolorWash(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { color, size = 10, opacity = 0.56, points, seed = 101 } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');
  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const baseW = Math.max(12, size * 3.8);

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  sCtx.strokeStyle = resolvedColor;

  // 3-layer translucent ribbon build-up (matches image_107d33 & image_107d0f!)
  const layers = [
    { w: baseW * 1.16, a: 0.30, ox: 0, oy: 0 },
    { w: baseW * 0.88, a: 0.42, ox: (hash01(seed, 1) - 0.5) * 3.2, oy: (hash01(seed, 2) - 0.5) * 3.2 },
    { w: baseW * 0.56, a: 0.35, ox: (hash01(seed, 3) - 0.5) * 2.4, oy: (hash01(seed, 4) - 0.5) * 2.4 }
  ];
  layers.forEach((ly) => {
    sCtx.save();
    sCtx.translate(ly.ox, ly.oy);
    sCtx.globalAlpha = ly.a;
    sCtx.lineWidth = ly.w;
    traceSmoothPath(sCtx, points);
    sCtx.stroke();
    sCtx.restore();
  });

  // Delicate pigment rim & paper tooth
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.globalAlpha = 0.18;
  const pat = sCtx.createPattern(getWatercolorGrainCanvas(), 'repeat');
  if (pat) {
    sCtx.fillStyle = pat;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = Math.max(0.18, Math.min(0.95, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

function renderWatercolorBloomSplash(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { color, size = 12, opacity = 0.72, points, seed = 202 } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');
  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const radBase = Math.max(12, size * 2.5);
  const samples = resamplePointsByStep(points, Math.max(6, radBase * 0.42));

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);

  // Organic blooming cauliflower lobes along the path (matches image_107cd2 & image_107d0f!)
  samples.forEach((pt, idx) => {
    const r = radBase * (0.75 + hash01(seed + idx, 1) * 0.55) * (0.7 + (pt.p ?? 0.5) * 0.55);
    const lobes = 7;
    sCtx.beginPath();
    for (let k = 0; k <= lobes * 3; k++) {
      const a = (k / (lobes * 3)) * Math.PI * 2;
      const wobble = 0.78 + 0.28 * Math.sin(a * 3 + hash01(seed, idx) * 6) + 0.16 * hash01(seed + idx * 13, k);
      const px = pt.x + Math.cos(a) * r * wobble;
      const py = pt.y + Math.sin(a) * r * wobble;
      if (k === 0) sCtx.moveTo(px, py);
      else sCtx.lineTo(px, py);
    }
    sCtx.closePath();
    sCtx.fillStyle = resolvedColor;
    sCtx.globalAlpha = 0.24;
    sCtx.fill();
    // Dark backrun water edge
    sCtx.strokeStyle = resolvedColor;
    sCtx.lineWidth = Math.max(1.2, r * 0.08);
    sCtx.globalAlpha = 0.34;
    sCtx.stroke();

    // Organic satellite water-drop splatters around the bloom
    if (idx % 2 === 0) {
      const drops = 2 + Math.floor(hash01(seed, idx + 7) * 3);
      for (let d = 0; d < drops; d++) {
        const da = hash01(seed + d * 19, idx) * Math.PI * 2;
        const dd = r * (1.1 + hash01(seed + d * 31, idx) * 1.15);
        const dr = Math.max(1.1, size * (0.12 + hash01(seed + d * 47, idx) * 0.26));
        sCtx.beginPath();
        sCtx.arc(pt.x + Math.cos(da) * dd, pt.y + Math.sin(da) * dd, dr, 0, Math.PI * 2);
        sCtx.globalAlpha = 0.45 + hash01(seed + d, idx) * 0.35;
        sCtx.fill();
      }
    }
  });

  // Soft interior bleach + watercolor paper texture
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.globalAlpha = 0.28;
  const pat = sCtx.createPattern(getWatercolorGrainCanvas(), 'repeat');
  if (pat) {
    sCtx.fillStyle = pat;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = Math.max(0.24, Math.min(0.96, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

function renderGranulatedWatercolor(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { color, size = 10, opacity = 0.84, points, seed = 303, roughness = 0.65 } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');
  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const w = Math.max(10, size * 3.4);
  const samples = resamplePointsByStep(points, 3);

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);

  // Rich wet core + dry sparkling granulated trail on one side (matches image_107d52!)
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  sCtx.strokeStyle = resolvedColor;
  sCtx.globalAlpha = 0.72;
  sCtx.lineWidth = w * 0.78;
  traceSmoothPath(sCtx, points);
  sCtx.stroke();

  sCtx.fillStyle = resolvedColor;
  samples.forEach((pt, idx) => {
    const nx = -Math.sin(pt.ang);
    const ny = Math.cos(pt.ang);
    const grains = 9;
    for (let g = 0; g < grains; g++) {
      const r1 = hash01(seed + g * 17, idx);
      const r2 = hash01(seed + g * 29, idx);
      const side = (r1 - 0.35) * w * 1.12;
      const dryFade = Math.max(0.08, 1 - Math.abs(side) / (w * 0.85));
      if (r2 > dryFade * (1.25 - roughness * 0.45)) continue;
      const gx = pt.x + nx * side + (r2 - 0.5) * 3;
      const gy = pt.y + ny * side + (r1 - 0.5) * 3;
      sCtx.globalAlpha = 0.25 + dryFade * 0.55;
      sCtx.beginPath();
      sCtx.arc(gx, gy, Math.max(1.0, size * (0.14 + r2 * 0.24)), 0, Math.PI * 2);
      sCtx.fill();
    }
  });

  // Heavy granulation punch-out
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.globalAlpha = 0.35 + roughness * 0.22;
  const pat = sCtx.createPattern(getWatercolorGrainCanvas(), 'repeat');
  if (pat) {
    sCtx.fillStyle = pat;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = Math.max(0.24, Math.min(0.96, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

export function renderMovingBlenderStroke(ctx, sourceCanvas, stroke, dpr, stampCanvas) {
  const { points, size = 8 } = stroke;
  if (!points || points.length < 2 || !sourceCanvas || !stampCanvas) return;

  const rPhys = Math.max(8, Math.round(size * 2.4 * dpr));
  const diam = rPhys * 2;
  if (stampCanvas.width !== diam || stampCanvas.height !== diam) {
    stampCanvas.width = diam;
    stampCanvas.height = diam;
  }
  const sCtx = stampCanvas.getContext('2d');

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  for (let i = 1; i < points.length; i++) {
    const x0 = points[i - 1].x * dpr;
    const y0 = points[i - 1].y * dpr;
    const x1 = points[i].x * dpr;
    const y1 = points[i].y * dpr;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (dist < 0.5) continue;

    const steps = Math.max(1, Math.ceil(dist / Math.max(2, rPhys * 0.3)));
    let prevX = x0;
    let prevY = y0;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const currX = x0 + (x1 - x0) * t;
      const currY = y0 + (y1 - y0) * t;

      sCtx.globalCompositeOperation = 'source-over';
      sCtx.clearRect(0, 0, diam, diam);
      sCtx.drawImage(sourceCanvas, prevX - rPhys, prevY - rPhys, diam, diam, 0, 0, diam, diam);

      sCtx.globalCompositeOperation = 'destination-in';
      const grad = sCtx.createRadialGradient(rPhys, rPhys, rPhys * 0.08, rPhys, rPhys, rPhys);
      grad.addColorStop(0, 'rgba(0,0,0,0.68)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, diam, diam);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.86;
      ctx.drawImage(stampCanvas, currX - rPhys, currY - rPhys);
      prevX = currX;
      prevY = currY;
    }
  }
  ctx.restore();
}

// =====================================================================
// 2. BRISTLE · DRY ACRYLIC · OIL CANVAS · DRY INK · SPONGE · SPLATTER
// =====================================================================
function renderDryBristleBrush(ctx, stroke, isDark, variant = 'dryAcrylic') {
  const { color, size = 10, opacity = 0.92, points, seed = 404, roughness = 0.65 } = stroke;
  if (!points || points.length === 0) return;

  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const brushW = variant === 'inkDry' ? Math.max(6, size * 2.6) : Math.max(12, size * 3.6);
  const bristleCount = variant === 'inkDry' ? 16 : 26;
  const samples = resamplePointsByStep(points, 3.2);
  if (samples.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = resolvedColor;

  if (samples.length === 1) {
    ctx.fillStyle = resolvedColor;
    ctx.globalAlpha = opacity * 0.85;
    ctx.beginPath();
    ctx.ellipse(samples[0].x, samples[0].y, brushW * 0.45, brushW * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Simulate individual hairs of a real flat bristle brush (matches image_107dac & image_108078!)
  for (let b = 0; b < bristleCount; b++) {
    const u = (b / Math.max(1, bristleCount - 1)) - 0.5; // -0.5 .. +0.5 across brush width
    const edgeFactor = Math.abs(u) * 2; // 0 center .. 1 edge
    const hairThick = Math.max(0.7, (brushW / bristleCount) * (1.15 + hash01(seed, b * 3) * 0.85));
    const hairDryStart = hash01(seed, b * 7) * 0.14 * roughness;
    const hairDryEnd = 1.0 - (hash01(seed, b * 11) * (0.18 + edgeFactor * 0.24) * (0.6 + roughness * 0.7));
    const skipProb = variant === 'inkDry'
      ? (0.12 + edgeFactor * 0.35) * roughness
      : (0.06 + edgeFactor * 0.28) * roughness;

    ctx.lineWidth = hairThick;
    ctx.globalAlpha = Math.max(0.18, opacity * (0.95 - edgeFactor * 0.32 * roughness));

    let penDown = false;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const t = s.t;
      const inRange = t >= hairDryStart && t <= hairDryEnd;
      // Dry streak gaps increase toward the tail of the stroke (classic dry-acrylic tail!)
      const tailDry = t > 0.72 ? (t - 0.72) * 1.4 * roughness : 0;
      const drop = hash01(seed + b * 31, Math.floor(i / 2)) < (skipProb + tailDry);

      if (!inRange || drop) {
        if (penDown) {
          ctx.stroke();
          ctx.beginPath();
          penDown = false;
        }
        continue;
      }

      const pressMul = 0.72 + (s.p ?? 0.5) * 0.56;
      const taper = variant === 'inkDry' ? (0.45 + 0.65 * Math.sin(t * Math.PI)) : 1.0;
      const nx = -Math.sin(s.ang);
      const ny = Math.cos(s.ang);
      const jitter = (hash01(seed + b * 13, i) - 0.5) * 1.6;
      const off = u * brushW * pressMul * taper + jitter;
      const hx = s.x + nx * off;
      const hy = s.y + ny * off;

      if (!penDown) {
        ctx.moveTo(hx, hy);
        penDown = true;
      } else {
        ctx.lineTo(hx, hy);
      }
    }
    if (penDown) ctx.stroke();
  }
  ctx.restore();
}

function renderOilCanvasBrush(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { opacity = 0.88, points } = stroke;
  if (!points || points.length === 0 || !scratchCanvas) return;

  const logicalW = scratchCanvas.width / dpr;
  const logicalH = scratchCanvas.height / dpr;
  const sCtx = scratchCanvas.getContext('2d');

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);

  renderDryBristleBrush(sCtx, { ...stroke, opacity: 1.0, roughness: 0.52 }, isDark, 'dryAcrylic');

  // Stamp real woven canvas tooth onto the gouache/oil stroke (matches image_107d91!)
  const pat = sCtx.createPattern(getCanvasWeaveTexture(), 'repeat');
  if (pat) {
    sCtx.globalCompositeOperation = 'destination-out';
    sCtx.globalAlpha = 0.34;
    sCtx.fillStyle = pat;
    sCtx.fillRect(0, 0, logicalW, logicalH);
  }
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.max(0.25, Math.min(1, opacity));
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

function renderSpongeDabBrush(ctx, stroke, isDark) {
  const { color, size = 12, opacity = 0.75, points, seed = 505 } = stroke;
  if (!points || points.length === 0) return;

  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const spread = Math.max(10, size * 2.4);
  const samples = resamplePointsByStep(points, Math.max(5, spread * 0.35));

  ctx.save();
  ctx.fillStyle = resolvedColor;
  samples.forEach((pt, idx) => {
    const dabs = 10;
    for (let d = 0; d < dabs; d++) {
      const a = hash01(seed + d * 17, idx) * Math.PI * 2;
      const dist = Math.sqrt(hash01(seed + d * 29, idx)) * spread;
      const rx = Math.max(1.5, size * (0.22 + hash01(seed + d * 43, idx) * 0.42));
      const ry = rx * (0.55 + hash01(seed + d * 61, idx) * 0.45);
      const rot = hash01(seed + d * 71, idx) * Math.PI;
      ctx.globalAlpha = opacity * (0.22 + hash01(seed + d * 83, idx) * 0.48);
      ctx.beginPath();
      ctx.ellipse(pt.x + Math.cos(a) * dist, pt.y + Math.sin(a) * dist, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function renderSplatterBrush(ctx, stroke, isDark) {
  const { color, size = 9, opacity = 0.85, points, seed = 606 } = stroke;
  if (!points || points.length === 0) return;

  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const spread = Math.max(14, size * 3.4);
  const samples = resamplePointsByStep(points, Math.max(8, size * 1.4));

  ctx.save();
  ctx.fillStyle = resolvedColor;
  samples.forEach((pt, idx) => {
    const drops = 9;
    for (let d = 0; d < drops; d++) {
      const a = hash01(seed + d * 19, idx) * Math.PI * 2;
      const dist = Math.pow(hash01(seed + d * 37, idx), 0.72) * spread;
      const r = Math.max(0.8, Math.pow(hash01(seed + d * 53, idx), 2.2) * size * 0.78 + 0.7);
      ctx.globalAlpha = opacity * (0.45 + hash01(seed + d * 67, idx) * 0.52);
      ctx.beginPath();
      ctx.arc(pt.x + Math.cos(a) * dist, pt.y + Math.sin(a) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

// =====================================================================
// 3. HAND-DRAWN PATTERN BRUSHES ALONG PATH (matching image_108078 & image_107dcf!)
// =====================================================================
function renderHandDrawnPatternBrush(ctx, stroke, isDark) {
  const { tool, color, size = 4.5, opacity = 0.95, points, seed = 707 } = stroke;
  if (!points || points.length < 2) return;

  const resolvedColor = resolveAdaptiveColor(color, isDark);
  const lineW = Math.max(1.2, size * 0.44);
  const amp = Math.max(5.5, size * 1.85);

  ctx.save();
  ctx.strokeStyle = resolvedColor;
  ctx.fillStyle = resolvedColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = opacity;

  if (tool === 'patLoop') {
    // Hand-drawn loopy curl border (image_108078 bottom right!)
    const samples = resamplePointsByStep(points, 2.0);
    const freq = Math.max(0.14, 0.34 - size * 0.012);
    const loopR = amp * 0.72;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const phase = s.dist * freq;
      const nx = -Math.sin(s.ang);
      const ny = Math.cos(s.ang);
      const tx = Math.cos(s.ang);
      const ty = Math.sin(s.ang);
      const ox = -Math.sin(phase) * loopR * 0.65;
      const oy = Math.cos(phase) * loopR;
      const px = s.x + tx * ox + nx * oy;
      const py = s.y + ty * ox + ny * oy;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'patWaveDot') {
    // Hand-drawn wave + nestled dots (image_108078 bottom right!)
    const samples = resamplePointsByStep(points, 2.2);
    const waveLen = Math.max(16, size * 4.4);
    ctx.lineWidth = lineW;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const phase = (s.dist / waveLen) * Math.PI * 2;
      const nx = -Math.sin(s.ang);
      const ny = Math.cos(s.ang);
      const off = Math.sin(phase) * amp * 0.62;
      const px = s.x + nx * off;
      const py = s.y + ny * off;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    // Dots inside alternating crests
    const dotSamples = resamplePointsByStep(points, waveLen * 0.5);
    dotSamples.forEach((s, idx) => {
      if (idx === 0) return;
      const nx = -Math.sin(s.ang);
      const ny = Math.cos(s.ang);
      const side = idx % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.arc(s.x + nx * side * amp * 0.14, s.y + ny * side * amp * 0.14, Math.max(1.3, lineW * 0.72), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    return;
  }

  if (tool === 'patZigzag') {
    // Hand-drawn jagged zigzag line
    const step = Math.max(7, size * 1.9);
    const samples = resamplePointsByStep(points, step);
    ctx.lineWidth = lineW;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const nx = -Math.sin(s.ang);
      const ny = Math.cos(s.ang);
      const side = idx % 2 === 0 ? 1 : -1;
      const wob = 0.85 + hash01(seed, idx) * 0.3;
      const px = s.x + nx * side * amp * 0.62 * wob;
      const py = s.y + ny * side * amp * 0.62 * wob;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'patCircles') {
    // Hand-drawn chain of organic circles (image_108078 bottom right!)
    const r = Math.max(4.5, size * 1.15);
    const samples = resamplePointsByStep(points, r * 2.55);
    ctx.lineWidth = lineW;
    samples.forEach((s, idx) => {
      const rr = r * (0.86 + hash01(seed, idx) * 0.24);
      const rx = rr * (0.9 + hash01(seed + 11, idx) * 0.2);
      const ry = rr * (0.9 + hash01(seed + 23, idx) * 0.2);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, rx, ry, s.ang + hash01(seed, idx) * 0.4, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  if (tool === 'patDashBead') {
    // Hand-drawn dot-dash-dot bead border (image_108078 bottom left!)
    const step = Math.max(12, size * 2.8);
    const samples = resamplePointsByStep(points, step);
    ctx.lineWidth = lineW;
    samples.forEach((s, idx) => {
      if (idx % 2 === 0) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(1.6, lineW * 0.9), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const hl = step * 0.34;
        ctx.beginPath();
        ctx.moveTo(s.x - Math.cos(s.ang) * hl, s.y - Math.sin(s.ang) * hl);
        ctx.lineTo(s.x + Math.cos(s.ang) * hl, s.y + Math.sin(s.ang) * hl);
        ctx.stroke();
      }
    });
    ctx.restore();
    return;
  }

  if (tool === 'patArrow') {
    // Relay of hand-drawn arrows pointing along stroke direction (image_108078 & image_107dcf!)
    const step = Math.max(24, size * 5.2);
    const samples = resamplePointsByStep(points, step);
    const len = step * 0.66;
    const head = Math.max(4.5, size * 1.1);
    ctx.lineWidth = lineW;
    samples.forEach((s, idx) => {
      if (idx === 0 && samples.length > 1) return;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.ang + (hash01(seed, idx) - 0.5) * 0.12);
      ctx.beginPath();
      ctx.moveTo(-len * 0.55, 0);
      ctx.lineTo(len * 0.45, 0);
      ctx.moveTo(len * 0.45 - head, -head * 0.65);
      ctx.lineTo(len * 0.45, 0);
      ctx.lineTo(len * 0.45 - head, head * 0.65);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
    return;
  }

  if (tool === 'patHatch') {
    // Sketchy parallel hatching strokes perpendicular/angled across path (image_107dcf top left!)
    const step = Math.max(4.5, size * 0.72);
    const samples = resamplePointsByStep(points, step);
    const len = Math.max(10, size * 2.5);
    ctx.lineWidth = Math.max(1.0, size * 0.24);
    samples.forEach((s, idx) => {
      const hAng = s.ang + Math.PI / 2 + (hash01(seed, idx) - 0.5) * 0.25;
      const half = len * (0.42 + hash01(seed + 7, idx) * 0.2);
      const midOff = (hash01(seed + 19, idx) - 0.5) * 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x - Math.cos(hAng) * half, s.y - Math.sin(hAng) * half);
      ctx.quadraticCurveTo(s.x + midOff, s.y - midOff, s.x + Math.cos(hAng) * half, s.y + Math.sin(hAng) * half);
      ctx.stroke();
    });
    ctx.restore();
    return;
  }

  // patScribble — messy organic tangled sketch ribbon (image_108078 & image_107dcf!)
  const samples = resamplePointsByStep(points, 3.0);
  ctx.lineWidth = Math.max(1.0, size * 0.26);
  for (let pass = 0; pass < 3; pass++) {
    ctx.globalAlpha = opacity * (0.55 + pass * 0.15);
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const a = idx * (0.85 + pass * 0.35) + seed;
      const r = amp * (0.45 + hash01(seed + pass * 41, idx) * 0.55);
      const px = s.x + Math.cos(a) * r;
      const py = s.y + Math.sin(a) * r;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  ctx.restore();
}

// =====================================================================
// 4. ARTISTIC HAND-DRAWN & WATERCOLOR STAMPS (Drag to size!)
// =====================================================================
function renderArtisticStamp(ctx, stroke, isDark, dpr, scratchCanvas) {
  const { tool, color, size = 10, opacity = 0.85, points, seed = 808 } = stroke;
  if (!points || points.length === 0) return;

  const p0 = points[0];
  const p1 = points[points.length - 1];
  const dragDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const cx = dragDist > 8 ? (p0.x + p1.x) / 2 : p0.x;
  const cy = dragDist > 8 ? (p0.y + p1.y) / 2 : p0.y;
  const radius = dragDist > 8 ? Math.max(22, dragDist * 0.55) : Math.max(28, size * 4.2);
  const ang = dragDist > 12 ? Math.atan2(p1.y - p0.y, p1.x - p0.x) : 0;
  const resolvedColor = resolveAdaptiveColor(color, isDark);

  if (tool === 'stampWcBlob') {
    // Round watercolor bloom circle (image_107d0f & image_107cd2!)
    const ringPts = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ringPts.push({ x: cx + Math.cos(a) * radius * 0.46, y: cy + Math.sin(a) * radius * 0.46, p: 0.7 });
    }
    ringPts.push({ x: cx, y: cy, p: 0.9 });
    renderWatercolorBloomSplash(
      ctx,
      { ...stroke, points: ringPts, size: Math.max(8, radius * 0.28), opacity, seed },
      isDark,
      dpr,
      scratchCanvas
    );
    return;
  }

  if (tool === 'stampDryRing') {
    // Hand-drawn rough dry brush circle (image_108078 bottom row!)
    const ringPts = [];
    for (let i = 0; i <= 38; i++) {
      const a = (i / 36) * Math.PI * 2;
      const wob = 1 + (hash01(seed, i) - 0.5) * 0.08;
      ringPts.push({ x: cx + Math.cos(a) * radius * wob, y: cy + Math.sin(a) * radius * wob, p: 0.65 });
    }
    renderDryBristleBrush(
      ctx,
      { ...stroke, points: ringPts, size: Math.max(4, radius * 0.12), opacity, roughness: 0.72, seed },
      isDark,
      'inkDry'
    );
    return;
  }

  if (tool === 'stampBrushBar') {
    // Flat dry acrylic banner swipe (image_107dac!)
    const halfL = Math.max(36, radius * 1.35);
    const barPts = [];
    for (let i = 0; i <= 16; i++) {
      const f = (i / 16) * 2 - 1;
      barPts.push({ x: cx + Math.cos(ang) * f * halfL, y: cy + Math.sin(ang) * f * halfL, p: 0.8 });
    }
    renderDryBristleBrush(
      ctx,
      { ...stroke, points: barPts, size: Math.max(8, radius * 0.34), opacity, roughness: 0.68, seed },
      isDark,
      'dryAcrylic'
    );
    return;
  }

  if (tool === 'stampScribbleOrb') {
    // Tangled hand-drawn scribble orb (image_107dcf top!)
    ctx.save();
    ctx.strokeStyle = resolvedColor;
    ctx.globalAlpha = opacity;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, radius * 0.045);
    ctx.beginPath();
    const turns = 7.5;
    const steps = 110;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = t * turns * Math.PI * 2 + seed;
      const r = radius * (0.28 + 0.72 * Math.sin(t * Math.PI * 0.85) + (hash01(seed, i) - 0.5) * 0.24);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r * (0.88 + hash01(seed + 9, i) * 0.22);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'stampLabelFrame') {
    // Hand-drawn vintage bracket badge frame (image_108078 center!)
    const rw = Math.max(54, radius * 1.45);
    const rh = Math.max(36, radius * 0.92);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.strokeStyle = resolvedColor;
    ctx.globalAlpha = opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.lineWidth = pass === 0 ? Math.max(2.0, radius * 0.055) : Math.max(1.0, radius * 0.025);
      const pad = pass === 0 ? 0 : 4.5;
      const w = rw - pad;
      const h = rh - pad;
      const c = Math.min(18, h * 0.34);
      ctx.beginPath();
      ctx.moveTo(-w + c, -h);
      ctx.lineTo(w - c, -h);
      ctx.quadraticCurveTo(w - c * 0.8, -h + c * 0.8, w, -h + c);
      ctx.lineTo(w, h - c);
      ctx.quadraticCurveTo(w - c * 0.8, h - c * 0.8, w - c, h);
      ctx.lineTo(-w + c, h);
      ctx.quadraticCurveTo(-w + c * 0.8, h - c * 0.8, -w, h - c);
      ctx.lineTo(-w, -h + c);
      ctx.quadraticCurveTo(-w + c * 0.8, -h + c * 0.8, -w + c, -h);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // stampDotsCluster — hand-drawn organic seed/polka cluster (image_107dcf top right!)
  ctx.save();
  ctx.fillStyle = resolvedColor;
  ctx.globalAlpha = opacity;
  const cnt = 24;
  for (let i = 0; i < cnt; i++) {
    const a = hash01(seed + 3, i) * Math.PI * 2;
    const dist = Math.sqrt(hash01(seed + 17, i)) * radius;
    const rx = Math.max(1.8, radius * (0.055 + hash01(seed + 29, i) * 0.055));
    const ry = rx * (1.15 + hash01(seed + 41, i) * 0.55);
    const rot = (hash01(seed + 53, i) - 0.5) * 0.8;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// =====================================================================
// 5. CLASSIC WRITING & HIGHLIGHTER RENDERERS (100% Backwards-Compatible Exports!)
// =====================================================================
export function renderRealTextureStroke(ctx, stroke, isDark) {
  const { tool, color, size = 3.5, opacity = 1, points, isRulerLine } = stroke;
  if (!points || points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const resolvedColor = resolveAdaptiveColor(color, isDark);

  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = Math.max(12, size * 5.2);
    traceSmoothPath(ctx, points);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (isRulerLine && points.length >= 2) {
    ctx.strokeStyle = resolvedColor;
    ctx.lineWidth = size;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (tool === 'fountain') {
    ctx.strokeStyle = resolvedColor;
    ctx.fillStyle = resolvedColor;
    ctx.globalAlpha = opacity;
    const baseW = Math.max(1.4, size * 1.15);
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, baseW / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const dist = Math.hypot(dx, dy);
      const nib = 0.42 + 0.78 * Math.abs(Math.sin(Math.atan2(dy, dx) - Math.PI / 4));
      const spd = Math.max(0.55, Math.min(1.35, 1.28 - dist * 0.025));
      const pres = 0.72 + (p1.p ?? 0.5) * 0.56;
      ctx.beginPath();
      ctx.lineWidth = baseW * nib * spd * pres;
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (tool === 'pencil') {
    ctx.fillStyle = resolvedColor;
    ctx.strokeStyle = resolvedColor;
    const baseR = Math.max(1.2, size * 0.75);
    ctx.globalAlpha = 0.35 * opacity;
    ctx.lineWidth = baseR * 0.85;
    traceSmoothPath(ctx, points);
    ctx.stroke();
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 1.6));
      for (let s = 0; s < steps; s++) {
        const cx = p0.x + ((p1.x - p0.x) * s) / steps;
        const cy = p0.y + ((p1.y - p0.y) * s) / steps;
        for (let g = 0; g < 3; g++) {
          const r1 = hash01(cx + s, cy + g * 17);
          const r2 = hash01(cx * 1.7 + g, cy + s * 11);
          ctx.globalAlpha = (0.18 + r1 * 0.38) * opacity;
          ctx.fillRect(cx + (r1 - 0.5) * baseR * 2.2, cy + (r2 - 0.5) * baseR * 2.2, 1.3, 1.3);
        }
      }
    }
    ctx.restore();
    return;
  }

  if (tool === 'charcoal' || tool === 'marker') {
    ctx.fillStyle = resolvedColor;
    const spreadW = Math.max(4, size * 2.1);
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2.2));
      for (let s = 0; s < steps; s++) {
        const cx = p0.x + ((p1.x - p0.x) * s) / steps;
        const cy = p0.y + ((p1.y - p0.y) * s) / steps;
        for (let b = 0; b < 5; b++) {
          const r1 = hash01(cx + b * 11, cy - b * 7);
          const r2 = hash01(cx * 1.4 - b, cy * 1.3 + b);
          ctx.globalAlpha = (0.15 + r1 * 0.28) * opacity;
          ctx.beginPath();
          ctx.arc(cx + (r1 - 0.5) * spreadW, cy + (r2 - 0.5) * spreadW, Math.max(1.1, size * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  if (tool === 'brush') {
    ctx.strokeStyle = resolvedColor;
    ctx.shadowColor = resolvedColor;
    ctx.shadowBlur = size * 0.5;
    ctx.globalAlpha = opacity;
    const maxW = Math.max(2.5, size * 1.85);
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, maxW / 2, 0, Math.PI * 2);
      ctx.fillStyle = resolvedColor;
      ctx.fill();
      ctx.restore();
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const taper = Math.sin((i / points.length) * Math.PI);
      ctx.lineWidth = Math.max(1.1, maxW * (0.3 + 0.85 * taper));
      ctx.beginPath();
      ctx.moveTo(points[i - 1].x, points[i - 1].y);
      ctx.lineTo(points[i].x, points[i].y);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.strokeStyle = resolvedColor;
  ctx.lineWidth = size;
  ctx.globalAlpha = opacity;
  if (points.length === 1) {
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = resolvedColor;
    ctx.fill();
    ctx.restore();
    return;
  }
  traceSmoothPath(ctx, points);
  ctx.stroke();
  ctx.restore();
}

export function renderHighlighterPath(ctx, stroke) {
  const { color, size = 4, points } = stroke;
  if (!points || points.length === 0) return;
  const hlColor = !color || color === '#1E293B' || color === '#111827' ? '#FACC15' : color;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1.0;
  ctx.strokeStyle = hlColor;
  ctx.fillStyle = hlColor;
  ctx.lineWidth = Math.max(14, size * 4.5);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  if (points.length === 1) {
    ctx.fillRect(points[0].x - 3, points[0].y - ctx.lineWidth / 2, 6, ctx.lineWidth);
    ctx.restore();
    return;
  }
  traceSmoothPath(ctx, points);
  ctx.stroke();
  ctx.restore();
}

function renderHighlighterIsolated(ctx, stroke, isDark, dpr, scratchCanvas) {
  if (!scratchCanvas) return;
  const sCtx = scratchCanvas.getContext('2d');
  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, scratchCanvas.width, scratchCanvas.height);
  sCtx.scale(dpr, dpr);
  renderHighlighterPath(sCtx, stroke);
  sCtx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = isDark ? 'screen' : 'multiply';
  ctx.globalAlpha = isDark ? 0.45 : 0.34;
  ctx.drawImage(scratchCanvas, 0, 0);
  ctx.restore();
}

// =====================================================================
// 6. UNIFIED MASTER DISPATCHER (All 29 Brushes, Patterns & Stamps!)
// =====================================================================
export function renderAnyDrawingStroke(ctx, targetCanvas, stroke, isDark, dpr, scratchCanvas, stampCanvas) {
  if (!stroke || !stroke.points || stroke.points.length === 0) return;
  const tool = stroke.tool || 'pen';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (tool === 'wcHard') return renderWetOnDryWatercolor(ctx, stroke, isDark, dpr, scratchCanvas);
  if (tool === 'wcWash') return renderSoftWatercolorWash(ctx, stroke, isDark, dpr, scratchCanvas);
  if (tool === 'wcBloom') return renderWatercolorBloomSplash(ctx, stroke, isDark, dpr, scratchCanvas);
  if (tool === 'wcGranulate') return renderGranulatedWatercolor(ctx, stroke, isDark, dpr, scratchCanvas);
  if (tool === 'blender') return renderMovingBlenderStroke(ctx, targetCanvas, stroke, dpr, stampCanvas);
  if (tool === 'highlighter') return renderHighlighterIsolated(ctx, stroke, isDark, dpr, scratchCanvas);

  if (tool === 'dryAcrylic') return renderDryBristleBrush(ctx, stroke, isDark, 'dryAcrylic');
  if (tool === 'inkDry') return renderDryBristleBrush(ctx, stroke, isDark, 'inkDry');
  if (tool === 'oilCanvas') return renderOilCanvasBrush(ctx, stroke, isDark, dpr, scratchCanvas);
  if (tool === 'spongeDab') return renderSpongeDabBrush(ctx, stroke, isDark);
  if (tool === 'splatter') return renderSplatterBrush(ctx, stroke, isDark);

  if (tool.startsWith('pat')) return renderHandDrawnPatternBrush(ctx, stroke, isDark);
  if (tool.startsWith('stamp')) return renderArtisticStamp(ctx, stroke, isDark, dpr, scratchCanvas);

  return renderRealTextureStroke(ctx, stroke, isDark);
}

// =====================================================================
// 7. LIVE REAL-TEXTURE BRUSH PREVIEW GENERATOR (For Brush Library UI!)
// =====================================================================
const _previewDataUrlCache = new Map();

export function getBrushPreviewDataUrl(brushId, color = '#1E293B', isDark = false) {
  const key = `${brushId}_${color}_${isDark ? 1 : 0}`;
  if (_previewDataUrlCache.has(key)) return _previewDataUrlCache.get(key);
  if (typeof document === 'undefined') return '';

  const W = 136;
  const H = 38;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const scratch = document.createElement('canvas');
  scratch.width = W;
  scratch.height = H;
  const stamp = document.createElement('canvas');
  stamp.width = 48;
  stamp.height = 48;
  const ctx = c.getContext('2d');

  const meta = ART_BRUSH_MAP[brushId] || { defaultSize: 6, defaultOpacity: 0.9 };
  const samplePts = [];
  if (meta.isStamp) {
    samplePts.push({ x: W * 0.34, y: H * 0.5, p: 0.7 }, { x: W * 0.66, y: H * 0.5, p: 0.7 });
  } else {
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const x = 14 + f * (W - 28);
      const y = H / 2 + Math.sin(f * Math.PI * 2) * (brushId.startsWith('pat') ? 4.5 : 7.5);
      samplePts.push({ x, y, p: 0.4 + Math.sin(f * Math.PI) * 0.55 });
    }
  }

  if (brushId === 'blender') {
    ctx.fillStyle = '#38BDF8';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(16, 10, W - 32, 18);
    ctx.globalAlpha = 1;
  }

  renderAnyDrawingStroke(
    ctx,
    c,
    {
      tool: brushId === 'eraser' ? 'pen' : brushId,
      color: brushId === 'eraser' ? '#F472B6' : color,
      size: Math.min(7.5, Math.max(3, (meta.defaultSize || 6) * 0.62)),
      opacity: meta.defaultOpacity || 0.88,
      roughness: 0.68,
      seed: 1234,
      points: samplePts
    },
    isDark,
    1,
    scratch,
    stamp
  );

  const url = c.toDataURL('image/png');
  _previewDataUrlCache.set(key, url);
  return url;
}
