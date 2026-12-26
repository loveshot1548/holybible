// src/components/BlossomTopperPaperEngine.js
// Blossom Atelier — 사용자 도안 업로드(SVG·PNG·JPG) · 순수 자유 드로잉(열린 선/닫힌 면 분리) · 리얼 종이 PBR · 종이별 실루엣 분리 엔진
import { SILHOUETTE_CUT_PRESETS } from './BlossomCraftSpecs';
import { BLOSSOM_FONT_CATALOG, ensureBlossomFontsLoaded } from '../utils/BlossomFontRegistry';
import { applyCanvasGradientFill } from './BlossomVectorSuperEngine';
import {
  buildSilhouetteRegMarksSvg,
  buildTrueSilhouetteDxfR12,
  computeBooleanPolygons,
  computePolygonOffset,
  drawSilhouetteRegMarksCanvas
} from './BlossomPrecisionVectorKernel';
import { buildCurvedTextLayout } from './BlossomSilhouetteKernel';
import { renderSdfSmoothWeldCanvas, extractSdfContourPolygons } from './BlossomThreeCore';
import {
  makeDragShapePolygon,
  mirrorPoly,
  polyAreaMm2,
  polyBounds,
  sampleNodesToPoly
} from './BlossomGlassVectorEngine';

export const TOPPER_FONT_CATALOG = [
  // 한국어 토퍼 인기 서체 (16종)
  { id: 'bold_sans', label: '프리텐다드 블랙 (깔끔·모던)', css: '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', weight: 900, lang: 'ko' },
  { id: 'soft_round', label: '주아체 (생일·백일·귀여움)', css: '"Jua", "Gowun Dodum", sans-serif', weight: 400, lang: 'ko' },
  { id: 'do_hyeon', label: '도현체 (또렷한 두꺼운 컷팅)', css: '"Do Hyeon", "Pretendard", sans-serif', weight: 400, lang: 'ko' },
  { id: 'black_han', label: '검은고딕 (강렬·대형 토퍼)', css: '"Black Han Sans", "Pretendard", sans-serif', weight: 400, lang: 'ko' },
  { id: 'bagel_fat', label: '베이글팻원 (통통·풍선 느낌)', css: '"Bagel Fat One", "Jua", cursive', weight: 400, lang: 'ko' },
  { id: 'gasoek_one', label: '가석원 (울트라 볼드·튼튼)', css: '"Gasoek One", "Black Han Sans", sans-serif', weight: 400, lang: 'ko' },
  { id: 'dongle', label: '동글체 (부드러운 손글씨)', css: '"Dongle", "Jua", sans-serif', weight: 700, lang: 'ko' },
  { id: 'hanja_myeongjo', label: '마루부리 명조 (백일·환갑)', css: '"MaruBuri", "Gowun Batang", Georgia, serif', weight: 800, lang: 'ko' },
  { id: 'gowun_batang', label: '고운바탕 (우아한 한글 명조)', css: '"Gowun Batang", Georgia, serif', weight: 700, lang: 'ko' },
  { id: 'gowun_dodum', label: '고운돋움 (단정한 감성 고딕)', css: '"Gowun Dodum", sans-serif', weight: 400, lang: 'ko' },
  { id: 'hahmlet', label: '함렛 볼드 (클래식 세리프)', css: '"Hahmlet", serif', weight: 800, lang: 'ko' },
  { id: 'song_myung', label: '송명체 (전통·부모님·칠순)', css: '"Song Myung", serif', weight: 400, lang: 'ko' },
  { id: 'gamja_flower', label: '감자꽃 (아기자기 손글씨)', css: '"Gamja Flower", cursive', weight: 400, lang: 'ko' },
  { id: 'yeon_sung', label: '연성체 (붓펜 캘리 감성)', css: '"Yeon Sung", cursive', weight: 400, lang: 'ko' },
  { id: 'hi_melody', label: '하이멜로디 (발랄한 어린이)', css: '"Hi Melody", cursive', weight: 400, lang: 'ko' },
  { id: 'nanum_brush', label: '나눔손글씨 붓 (캘리그라피)', css: '"Nanum Brush Script", cursive', weight: 400, lang: 'ko' },
  // 영문 · 숫자 럭셔리 토퍼 서체 (10종)
  { id: 'serif_lux', label: 'Playfair Display (웨딩·기념일)', css: '"Playfair Display", "Gowun Batang", Georgia, serif', weight: 800, lang: 'en' },
  { id: 'great_vibes', label: 'Great Vibes (웨딩 필기체)', css: '"Great Vibes", cursive', weight: 400, lang: 'en' },
  { id: 'dancing_script', label: 'Dancing Script (생일 캘리)', css: '"Dancing Script", cursive', weight: 700, lang: 'en' },
  { id: 'pacifico', label: 'Pacifico (두꺼운 영문 스크립트)', css: '"Pacifico", cursive', weight: 400, lang: 'en' },
  { id: 'sacramento', label: 'Sacramento (슬림 럭셔리)', css: '"Sacramento", cursive', weight: 400, lang: 'en' },
  { id: 'script_calli', label: 'Satisfy (감성 브러시)', css: '"Satisfy", "Brush Script MT", cursive', weight: 400, lang: 'en' },
  { id: 'cinzel', label: 'Cinzel (로만 하이엔드)', css: '"Cinzel", Georgia, serif', weight: 800, lang: 'en' },
  { id: 'lobster', label: 'Lobster (레트로 파티 볼드)', css: '"Lobster", cursive', weight: 400, lang: 'en' },
  { id: 'abril', label: 'Abril Fatface (매거진 임팩트)', css: '"Abril Fatface", serif', weight: 400, lang: 'en' },
  { id: 'montserrat', label: 'Montserrat Black (모던 영문)', css: '"Montserrat", sans-serif', weight: 900, lang: 'en' }
];

export function resolveTopperFontMeta(fontId) {
  const found = TOPPER_FONT_CATALOG.find((f) => f.id === fontId);
  if (found) return found;
  const from46 = BLOSSOM_FONT_CATALOG.find(
    (f) => f.family === fontId || `bf_${f.family.toLowerCase().replace(/[^a-z0-9]+/g, '_')}` === fontId
  );
  if (from46) {
    const isBoldLike = from46.cat === 'ko_bold' || from46.cat === 'en_fx';
    return {
      id: from46.family,
      label: from46.ko,
      css: `"${from46.family}", "Pretendard", sans-serif`,
      weight: isBoldLike ? 700 : 400,
      lang: from46.cat.startsWith('ko') ? 'ko' : 'en'
    };
  }
  if (fontId && typeof fontId === 'string') {
    return { id: fontId, label: fontId, css: `"${fontId}", "Pretendard", sans-serif`, weight: 400, lang: 'ko' };
  }
  return TOPPER_FONT_CATALOG[0];
}

const TOPPER_GFONTS_URL =
  'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Bagel+Fat+One&family=Black+Han+Sans&family=Cinzel:wght@700;800&family=Dancing+Script:wght@700&family=Do+Hyeon&family=Dongle:wght@700&family=Gamja+Flower&family=Gasoek+One&family=Gowun+Batang:wght@700&family=Gowun+Dodum&family=Great+Vibes&family=Hahmlet:wght@700;800&family=Hi+Melody&family=Jua&family=Lobster&family=Montserrat:wght@800;900&family=Nanum+Brush+Script&family=Pacifico&family=Playfair+Display:wght@700;800&family=Sacramento&family=Satisfy&family=Song+Myung&family=Yeon+Sung&display=swap';

export function ensureTopperGoogleFontsLoaded() {
  ensureBlossomFontsLoaded();
  if (typeof document === 'undefined') return;
  if (document.getElementById('blossom-topper-gfonts')) return;
  const link = document.createElement('link');
  link.id = 'blossom-topper-gfonts';
  link.rel = 'stylesheet';
  link.href = TOPPER_GFONTS_URL;
  document.head.appendChild(link);
}

export const TOPPER_STUDIO_BG_PRESETS = [
  { id: 'cream_linen', label: '크림 린넨', c1: '#FAF7F2', c2: '#E7E0D5', dark: false },
  { id: 'cake_pastel', label: '생크림 케이크', c1: '#FFF5F7', c2: '#FDE8E8', dark: false },
  { id: 'marble_white', label: '화이트 대리석', c1: '#FFFFFF', c2: '#E2E8F0', dark: false },
  { id: 'peach_blossom', label: '블라썸 파스텔', c1: '#FFF0EA', c2: '#F8D7CE', dark: false },
  { id: 'warm_wood', label: '우드 카페', c1: '#EDE0D4', c2: '#C8B09A', dark: false },
  { id: 'dark_luxury', label: '다크 럭셔리', c1: '#262320', c2: '#11100E', dark: true }
];

// =====================================================================
// 1. 이미지 요소 캐시 (업로드 PNG/JPG 파츠 고속 렌더링)
// =====================================================================
const _topperImgCache = new Map();

export function getCachedTopperImage(dataUrl, onLoadCb) {
  if (!dataUrl) return null;
  const cached = _topperImgCache.get(dataUrl);
  if (cached) return cached.complete ? cached : null;
  const img = new Image();
  img.onload = () => {
    if (typeof onLoadCb === 'function') onLoadCb();
  };
  img.src = dataUrl;
  _topperImgCache.set(dataUrl, img);
  return img.complete ? img : null;
}

// =====================================================================
// 2. 사용자 SVG 파일 → 편집 가능한 토퍼 벡터 파츠 변환기 (일러스트/실루엣/캔바 호환)
// =====================================================================
export function parseUploadedSvgToTopperParts(svgText, boardW = 210, boardH = 297, defaultPaperId = 'paper_black_350') {
  if (!svgText || typeof DOMParser === 'undefined') return [];
  try {
    const parser = new DOMParser();
    const xml = parser.parseFromString(svgText, 'image/svg+xml');
    const svgEl = xml.querySelector('svg');
    if (!svgEl) return [];

    // 임시 숨김 DOM에 부착해 브라우저 네이티브 getTotalLength / getPointAtLength로 모든 SVG 경로를 초정밀 샘플링
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-99999px;top:-99999px;visibility:hidden;pointer-events:none;';
    const clone = document.importNode(svgEl, true);
    host.appendChild(clone);
    document.body.appendChild(host);

    const vb = clone.viewBox?.baseVal;
    const srcW = (vb && vb.width > 0) ? vb.width : (parseFloat(clone.getAttribute('width')) || 200);
    const srcH = (vb && vb.height > 0) ? vb.height : (parseFloat(clone.getAttribute('height')) || 200);
    const srcX = (vb && vb.width > 0) ? vb.x : 0;
    const srcY = (vb && vb.height > 0) ? vb.y : 0;

    const targetMaxW = boardW * 0.72;
    const targetMaxH = boardH * 0.68;
    const fitScale = Math.min(targetMaxW / Math.max(1, srcW), targetMaxH / Math.max(1, srcH));
    const offX = (boardW - srcW * fitScale) / 2 - srcX * fitScale;
    const offY = (boardH - srcH * fitScale) / 2 - srcY * fitScale;

    const shapes = clone.querySelectorAll('path, polygon, polyline, rect, circle, ellipse');
    const out = [];

    shapes.forEach((el, idx) => {
      if (typeof el.getTotalLength !== 'function') return;
      const totalLen = el.getTotalLength();
      if (!Number.isFinite(totalLen) || totalLen < 1) return;

      const tag = el.tagName.toLowerCase();
      const fillAttr = (el.getAttribute('fill') || '').trim().toLowerCase();
      const strokeAttr = (el.getAttribute('stroke') || '').trim().toLowerCase();
      const isOpen = tag === 'polyline' || (tag === 'path' && !/[zZ]\s*$/.test(el.getAttribute('d') || '') && (fillAttr === 'none' || (!fillAttr && strokeAttr && strokeAttr !== 'none')));

      const steps = Math.max(16, Math.min(120, Math.round(totalLen / 3)));
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const p = el.getPointAtLength((i / steps) * totalLen);
        const mx = Number((p.x * fitScale + offX).toFixed(2));
        const my = Number((p.y * fitScale + offY).toFixed(2));
        if (!pts.length || Math.hypot(mx - pts[pts.length - 1].x, my - pts[pts.length - 1].y) >= 0.4) {
          pts.push({ x: mx, y: my });
        }
      }
      if (pts.length < 2) return;

      const resolvedColor = (fillAttr && fillAttr !== 'none' && fillAttr.startsWith('#'))
        ? fillAttr
        : (strokeAttr && strokeAttr !== 'none' && strokeAttr.startsWith('#'))
          ? strokeAttr
          : '#1B1A19';

      if (isOpen) {
        out.push({
          id: `svg_st_${Date.now().toString(36)}_${idx}`,
          kind: 'stroke',
          name: `SVG 선 ${idx + 1}`,
          layerIdx: 2,
          paperId: defaultPaperId,
          color: resolvedColor,
          strokeWidth: 1.8,
          points: pts,
          locked: false,
          hidden: false
        });
      } else if (pts.length >= 3) {
        out.push({
          id: `svg_py_${Date.now().toString(36)}_${idx}`,
          kind: 'poly',
          name: `SVG 파츠 ${idx + 1}`,
          layerIdx: 2,
          paperId: defaultPaperId,
          color: resolvedColor,
          fillEnabled: fillAttr !== 'none',
          strokeWidth: fillAttr === 'none' ? 1.5 : 0,
          points: pts,
          locked: false,
          hidden: false
        });
      }
    });

    document.body.removeChild(host);
    return out;
  } catch (_) {
    return [];
  }
}

// =====================================================================
// 3. 리얼 종이(Cardstock) 프로시저럴 PBR 텍스처 캐시
// =====================================================================
const _paperPatternCache = new Map();

function hexToRgb(hex = '#888888') {
  const s = String(hex || '#888888').replace('#', '');
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s.padEnd(6, '8');
  return [parseInt(full.slice(0, 2), 16) || 120, parseInt(full.slice(2, 4), 16) || 120, parseInt(full.slice(4, 6), 16) || 120];
}

function shadeRgb(rgb, factor) {
  const cl = (v) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${cl(rgb[0])},${cl(rgb[1])},${cl(rgb[2])})`;
}

export function getCardstockPattern(ctx, paperSpec, colorOverride, lightAngleDeg = 35) {
  const col = (colorOverride || paperSpec?.color || '#1B1A19').toUpperCase();
  const fin = paperSpec?.finish || 'matte';
  const angBucket = fin === 'foil' || fin === 'glitter' || fin === 'hologram' || fin === 'pearl' ? Math.round(lightAngleDeg / 10) * 10 : 0;
  const key = `${fin}_${col}_${angBucket}`;
  if (_paperPatternCache.has(key)) {
    return ctx.createPattern(_paperPatternCache.get(key), 'repeat');
  }

  const c = document.createElement('canvas');
  const S = 128;
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const rgb = hexToRgb(col);

  g.fillStyle = col;
  g.fillRect(0, 0, S, S);

  if (fin === 'matte') {
    for (let y = 0; y < S; y += 3) {
      for (let x = 0; x < S; x += 3) {
        const n = Math.sin(x * 0.45 + y * 0.18) * Math.cos(y * 0.42 - x * 0.14);
        if (n > 0.25) { g.fillStyle = 'rgba(255,255,255,0.065)'; g.fillRect(x, y, 2, 2); }
        else if (n < -0.25) { g.fillStyle = 'rgba(0,0,0,0.065)'; g.fillRect(x, y, 2, 2); }
      }
    }
  } else if (fin === 'kraft') {
    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % S;
      const y = (i * 97 + (i >> 2) * 13) % S;
      g.fillStyle = i % 3 === 0 ? 'rgba(65,42,20,0.16)' : 'rgba(255,245,230,0.12)';
      g.fillRect(x, y, 1 + (i % 3), 1);
    }
  } else if (fin === 'foil') {
    const rad = (angBucket * Math.PI) / 180;
    const dx = Math.cos(rad) * S * 0.7;
    const dy = Math.sin(rad) * S * 0.7;
    const grad = g.createLinearGradient(S / 2 - dx, S / 2 - dy, S / 2 + dx, S / 2 + dy);
    grad.addColorStop(0, shadeRgb(rgb, 0.72));
    grad.addColorStop(0.28, col);
    grad.addColorStop(0.46, '#FFFDF5');
    grad.addColorStop(0.54, col);
    grad.addColorStop(0.82, shadeRgb(rgb, 0.80));
    grad.addColorStop(1, shadeRgb(rgb, 1.15));
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  } else if (fin === 'glitter') {
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, shadeRgb(rgb, 0.84));
    grad.addColorStop(0.5, col);
    grad.addColorStop(1, shadeRgb(rgb, 0.78));
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 360; i++) {
      const gx = ((i * 73 + angBucket * 3) % S);
      const gy = ((i * 41 + angBucket * 2) % S);
      const sz = i % 9 === 0 ? 2.2 : 1.1;
      g.fillStyle = i % 5 === 0 ? 'rgba(255,255,255,0.88)' : i % 3 === 0 ? 'rgba(255,248,210,0.62)' : 'rgba(0,0,0,0.16)';
      g.fillRect(gx, gy, sz, sz);
    }
  } else if (fin === 'pearl') {
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, shadeRgb(rgb, 0.94));
    grad.addColorStop(0.48, '#FFFDF9');
    grad.addColorStop(1, shadeRgb(rgb, 0.90));
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  } else if (fin === 'hologram') {
    const rad = (angBucket * Math.PI) / 180;
    const dx = Math.cos(rad) * S * 0.7;
    const dy = Math.sin(rad) * S * 0.7;
    const grad = g.createLinearGradient(S / 2 - dx, S / 2 - dy, S / 2 + dx, S / 2 + dy);
    grad.addColorStop(0, '#BAE6FD');
    grad.addColorStop(0.28, '#F5D0FE');
    grad.addColorStop(0.52, '#FEF08A');
    grad.addColorStop(0.76, '#A7F3D0');
    grad.addColorStop(1, '#C7D2FE');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  } else if (fin === 'vellum' || fin === 'ohp') {
    g.clearRect(0, 0, S, S);
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.5, 'rgba(232,244,252,0.34)');
    grad.addColorStop(1, 'rgba(255,255,255,0.52)');
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  }

  _paperPatternCache.set(key, c);
  return ctx.createPattern(c, 'repeat');
}

// =====================================================================
// 4. 순수 백지 문서 생성 (샘플 도안 0% · 자동 통합 받침 기본 OFF로 깔끔한 드로잉 보장)
// =====================================================================
export function createBlankTopperDocV33(genreId = 'cake', boardW = 210, boardH = 297) {
  return {
    id: `tp_${Date.now().toString(36)}`,
    title: '새 토퍼 도안 (A4 백지)',
    genre: genreId,
    boardW,
    boardH,
    baseEnabled: false,
    fillInternalHoles: true,
    basePaperId: 'paper_mermaid_350',
    baseColor: '#F5F0E6',
    baseOffsetMm: 4.5,
    midHaloEnabled: false,
    midHaloPaperId: 'paper_foil_champagne',
    midHaloOffsetMm: 2.2,
    foamMm: 1.5,
    cakeCm: 15,
    stickMode: 'single',
    backCoverEnabled: true,
    moneyHoleCount: 5,
    moneyHoleDiaMm: 16,
    parts: []
  };
}

// =====================================================================
// 5. 바운딩 · 용돈 홀 · 파츠 렌더링 (열린 선 stroke · 닫힌 poly · 업로드 image · 곡선 text)
// =====================================================================
export function getTopperPartBounds(p) {
  if (!p) return { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 };
  if ((p.kind === 'poly' || p.kind === 'stroke') && p.points?.length) {
    return polyBounds(p.points);
  }
  if (p.kind === 'image') {
    const w = Number(p.w) || 80;
    const h = Number(p.h) || 80;
    const x = Number(p.x) || 105;
    const y = Number(p.y) || 110;
    return { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, w, h };
  }
  const fs = Number(p.fontSize) || 15;
  const lines = String(p.text || 'TEXT').split(/\r?\n/);
  const maxChars = Math.max(1, ...lines.map((l) => l.length));
  const lsp = Number(p.letterSpacing) || 0;
  const lh = Number(p.lineHeight) || 1.05;
  const approxW = Math.max(20, maxChars * Math.max(fs * 0.45, fs * 0.82 + lsp));
  const approxH = Math.max(fs * 1.15, lines.length * fs * lh + Math.abs(Number(p.curveDeg) || 0) * 0.14);
  return {
    minX: (p.x || 80) - approxW / 2,
    maxX: (p.x || 80) + approxW / 2,
    minY: (p.y || 70) - approxH / 2,
    maxY: (p.y || 70) + approxH / 2,
    w: approxW,
    h: approxH
  };
}

export function computeMoneyHoles(doc) {
  if (doc.genre !== 'money') return [];
  const cnt = Math.max(1, Math.min(10, Number(doc.moneyHoleCount) || 5));
  const dia = Math.max(12, Math.min(20, Number(doc.moneyHoleDiaMm) || 16));
  const r = dia / 2;
  const gap = 6.5;
  const totalW = cnt * dia + (cnt - 1) * gap;
  const startX = (doc.boardW - totalW) / 2 + r;
  const cy = doc.boardH - 22;
  return Array.from({ length: cnt }, (_, i) => ({
    cx: Number((startX + i * (dia + gap)).toFixed(2)),
    cy: Number(cy.toFixed(2)),
    r
  }));
}

export function drawTopperPartOnCtx(ctx, p, scale, fillStyle, strokeStyle = null, strokeW = 0, onImgLoad = null, forceSilhouette = false) {
  ctx.save();
  if (p.kind === 'stroke' && p.points?.length >= 2) {
    // 순수 열린 선: 절대 closePath()나 fill()을 호출하지 않음!
    ctx.beginPath();
    ctx.moveTo(p.points[0].x * scale, p.points[0].y * scale);
    for (let i = 1; i < p.points.length - 1; i++) {
      const mx = ((p.points[i].x + p.points[i + 1].x) / 2) * scale;
      const my = ((p.points[i].y + p.points[i + 1].y) / 2) * scale;
      ctx.quadraticCurveTo(p.points[i].x * scale, p.points[i].y * scale, mx, my);
    }
    const last = p.points[p.points.length - 1];
    ctx.lineTo(last.x * scale, last.y * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeStyle || fillStyle || p.color || '#1B1A19';
    ctx.lineWidth = Math.max(1.2, (strokeW > 0 ? strokeW : (Number(p.strokeWidth) || 2.0) * scale));
    ctx.stroke();
  } else if (p.kind === 'poly' && p.points?.length >= 3) {
    ctx.beginPath();
    p.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x * scale, pt.y * scale);
      else ctx.lineTo(pt.x * scale, pt.y * scale);
    });
    ctx.closePath();
    const shouldFill = forceSilhouette || p.fillEnabled !== false;
    if (shouldFill && fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    const sw = strokeW > 0 ? strokeW : (p.fillEnabled === false ? Math.max(1.5, (Number(p.strokeWidth) || 1.8) * scale) : 0);
    if ((strokeStyle || p.color) && sw > 0) {
      ctx.strokeStyle = strokeStyle || p.color || '#1B1A19';
      ctx.lineWidth = sw;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  } else if (p.kind === 'image' && p.dataUrl) {
    const img = getCachedTopperImage(p.dataUrl, onImgLoad);
    const w = (Number(p.w) || 80) * scale;
    const h = (Number(p.h) || 80) * scale;
    const cx = (Number(p.x) || 105) * scale;
    const cy = (Number(p.y) || 110) * scale;
    ctx.translate(cx, cy);
    if (p.rotate) ctx.rotate((p.rotate * Math.PI) / 180);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      if (strokeStyle && strokeW > 0 && !forceSilhouette) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = strokeW;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
      }
    }
  } else if (p.kind === 'text') {
    const fMeta = resolveTopperFontMeta(p.fontId);
    const fontSizeMm = Number(p.fontSize) || 15;
    const fs = fontSizeMm * scale;
    ctx.font = `${fMeta.weight} ${fs}px ${fMeta.css}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const curveDeg = Number(p.curveDeg) || 0;
    const lsp = Number(p.letterSpacing) || 0;
    const lh = Number(p.lineHeight) || 1.05;
    const lines = String(p.text || '').split(/\r?\n/);
    const totalH = (lines.length - 1) * fontSizeMm * lh;

    ctx.translate((p.x || 80) * scale, (p.y || 70) * scale);
    if (p.rotate) ctx.rotate((p.rotate * Math.PI) / 180);

    lines.forEach((lineStr, lIdx) => {
      const lyMm = -totalH / 2 + lIdx * fontSizeMm * lh;
      if (lines.length === 1 && Math.abs(curveDeg) >= 3) {
        const glyphs = buildCurvedTextLayout(lineStr, 0, lyMm, curveDeg, fontSizeMm, lsp);
        glyphs.forEach((g) => {
          ctx.save();
          ctx.translate(g.x * scale, g.y * scale);
          ctx.rotate((g.rotDeg * Math.PI) / 180);
          if (strokeStyle && strokeW > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle; ctx.strokeText(g.ch, 0, 0); }
          if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fillText(g.ch, 0, 0); }
          ctx.restore();
        });
      } else if (Math.abs(lsp) >= 0.15) {
        const chars = Array.from(lineStr);
        const widths = chars.map((ch) => ctx.measureText(ch).width);
        const lspPx = lsp * scale;
        const totW = widths.reduce((s, w) => s + w, 0) + Math.max(0, chars.length - 1) * lspPx;
        let curX = -totW / 2;
        chars.forEach((ch, ci) => {
          const cx = curX + widths[ci] / 2;
          if (strokeStyle && strokeW > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle; ctx.strokeText(ch, cx, lyMm * scale); }
          if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fillText(ch, cx, lyMm * scale); }
          curX += widths[ci] + lspPx;
        });
      } else {
        if (strokeStyle && strokeW > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = strokeStyle; ctx.strokeText(lineStr, 0, lyMm * scale); }
        if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fillText(lineStr, 0, lyMm * scale); }
      }
    });
  }
  ctx.restore();
}

export function buildWeldedBaseCanvas(doc, W, H, offX, offY, scale, offsetMm, fillHex) {
  const srcC = document.createElement('canvas');
  srcC.width = W;
  srcC.height = H;
  const sctx = srcC.getContext('2d');
  sctx.save();
  sctx.translate(offX, offY);
  (doc.parts || []).filter((p) => !p.hidden).forEach((p) => {
    if (p.kind === 'stroke') {
      drawTopperPartOnCtx(sctx, p, scale, '#000000', '#000000', Math.max(2.5, (Number(p.strokeWidth) || 2.0) * scale), null, true);
    } else {
      drawTopperPartOnCtx(sctx, p, scale, '#000000', '#000000', Math.max(2, scale * 1.2), null, true);
    }
  });
  const moneyHoles = computeMoneyHoles(doc);
  if (moneyHoles.length > 0) {
    const minHx = Math.min(...moneyHoles.map((h) => h.cx)) * scale;
    const maxHx = Math.max(...moneyHoles.map((h) => h.cx)) * scale;
    const hr = moneyHoles[0].r * scale + 5;
    const barY = moneyHoles[0].cy * scale;
    sctx.fillStyle = '#000000';
    sctx.beginPath();
    sctx.roundRect(minHx - hr, barY - hr - 4, maxHx - minHx + hr * 2, hr * 2 + 8, hr);
    sctx.fill();
  }
  sctx.restore();

  const padPx = Math.max(4, offsetMm * scale);
  const sdfC = renderSdfSmoothWeldCanvas(srcC, padPx, fillHex, true);

  // 속구멍 자동 메꾸기 (외부 공기만 Flood-Fill 판별 → 내부 미세 빈틈은 베이스 색으로 깔끔하게 채워 커팅 시 찢어짐 0%!)
  if (doc.fillInternalHoles !== false) {
    try {
      const fctx = sdfC.getContext('2d');
      const idata = fctx.getImageData(0, 0, W, H);
      const d = idata.data;
      const outside = new Uint8Array(W * H);
      const q = new Int32Array(W * H);
      let head = 0;
      let tail = 0;
      const pushIfEmpty = (idx) => {
        if (!outside[idx] && d[idx * 4 + 3] < 40) {
          outside[idx] = 1;
          q[tail++] = idx;
        }
      };
      for (let x = 0; x < W; x++) { pushIfEmpty(x); pushIfEmpty((H - 1) * W + x); }
      for (let y = 0; y < H; y++) { pushIfEmpty(y * W); pushIfEmpty(y * W + (W - 1)); }
      while (head < tail) {
        const cur = q[head++];
        const cx = cur % W;
        const cy = (cur - cx) / W;
        if (cx > 0) pushIfEmpty(cur - 1);
        if (cx < W - 1) pushIfEmpty(cur + 1);
        if (cy > 0) pushIfEmpty(cur - W);
        if (cy < H - 1) pushIfEmpty(cur + W);
      }
      const [fr, fg, fb] = hexToRgb(fillHex || '#1B1A19');
      for (let i = 0; i < W * H; i++) {
        if (!outside[i] && d[i * 4 + 3] < 40) {
          d[i * 4] = fr;
          d[i * 4 + 1] = fg;
          d[i * 4 + 2] = fb;
          d[i * 4 + 3] = 255;
        }
      }
      fctx.putImageData(idata, 0, 0);
    } catch (_) {}
  }

  if (moneyHoles.length > 0) {
    const octx = sdfC.getContext('2d');
    octx.globalCompositeOperation = 'destination-out';
    moneyHoles.forEach((h) => {
      octx.beginPath();
      octx.arc(offX + h.cx * scale, offY + h.cy * scale, h.r * scale, 0, Math.PI * 2);
      octx.fill();
    });
    octx.globalCompositeOperation = 'source-over';
  }
  return sdfC;
}

// =====================================================================
// 6. 리얼 페이퍼크래프트 2D CAD & 실물 광원 검수 렌더러
// =====================================================================
export function renderTopperArtisticCanvas(canvas, doc, papersMap, opts = {}) {
  if (!canvas || !doc) return;
  const {
    W = 800,
    H = 600,
    isDark = false,
    lightAngleDeg = 35,
    selectedPartIds = [],
    showCakeGuide = true,
    showStick = true,
    showCutOnly = false,
    studioBg = false,
    underlayImg = null,
    underlayOpacity = 0.35,
    knifeDraft = null,
    freehandDraft = null,
    freehandColor = '#1B1A19',
    freehandWidthMm = 2.0,
    bezierNodes = [],
    bezierCursor = null,
    dragShapeDraft = null,
    smartGuides = [],
    activeTool = 'select',
    studioBgPreset = 'cream_linen',
    assemblyPhase = null,
    sbTrail = null,
    shapeBuilderMode = null,
    onImgLoad = null
  } = opts;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  const bw = Math.max(60, doc.boardW || 210);
  const bh = Math.max(60, doc.boardH || 297);
  const padL = studioBg ? 36 : 38;
  const padT = studioBg ? 28 : 32;
  const padR = 20;
  const padB = studioBg ? 54 : 26;
  const scale = Math.min((W - padL - padR) / bw, (H - padT - padB) / bh);
  const offX = padL + (W - padL - padR - bw * scale) / 2;
  const offY = padT + (H - padT - padB - bh * scale) / 2;

  if (studioBg) {
    const bgPreset = TOPPER_STUDIO_BG_PRESETS.find((b) => b.id === studioBgPreset) || TOPPER_STUDIO_BG_PRESETS[0];
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.34, 24, W * 0.5, H * 0.52, W * 0.78);
    bg.addColorStop(0, bgPreset.c1);
    bg.addColorStop(1, bgPreset.c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 완성 배경 무드별 은은한 디테일 (보케 / 대리석 결 / 테이블 호라이즌)
    ctx.save();
    if (studioBgPreset === 'marble_white') {
      ctx.strokeStyle = 'rgba(148,163,184,0.16)';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, H * (0.12 + i * 0.16));
        ctx.bezierCurveTo(W * 0.3, H * (0.06 + i * 0.16), W * 0.65, H * (0.22 + i * 0.14), W, H * (0.10 + i * 0.16));
        ctx.stroke();
      }
    } else if (studioBgPreset === 'peach_blossom' || studioBgPreset === 'cake_pastel') {
      for (let i = 0; i < 14; i++) {
        const bx = ((i * 89.3) % W);
        const by = ((i * 61.7) % (H * 0.7));
        const br = 18 + (i % 4) * 14;
        const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
        g.addColorStop(0, 'rgba(255,255,255,0.48)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      }
    } else if (studioBgPreset === 'dark_luxury') {
      const spot = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.42, W * 0.46);
      spot.addColorStop(0, 'rgba(251,191,36,0.14)');
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = showCutOnly ? '#0D131F' : (isDark ? '#151311' : '#EFECE6');
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = showCutOnly ? '#111827' : (isDark ? '#1D1B18' : '#FFFFFF');
    ctx.fillRect(offX, offY, bw * scale, bh * scale);

    for (let x = 0; x <= bw; x += 10) {
      const px = offX + x * scale;
      ctx.strokeStyle = x % 50 === 0
        ? (isDark || showCutOnly ? 'rgba(255,255,255,0.10)' : 'rgba(196,123,106,0.16)')
        : (isDark || showCutOnly ? 'rgba(255,255,255,0.035)' : 'rgba(196,123,106,0.06)');
      ctx.lineWidth = x % 50 === 0 ? 1 : 0.7;
      ctx.beginPath(); ctx.moveTo(px, offY); ctx.lineTo(px, offY + bh * scale); ctx.stroke();
    }
    for (let y = 0; y <= bh; y += 10) {
      const py = offY + y * scale;
      ctx.strokeStyle = y % 50 === 0
        ? (isDark || showCutOnly ? 'rgba(255,255,255,0.10)' : 'rgba(196,123,106,0.16)')
        : (isDark || showCutOnly ? 'rgba(255,255,255,0.035)' : 'rgba(196,123,106,0.06)');
      ctx.lineWidth = y % 50 === 0 ? 1 : 0.7;
      ctx.beginPath(); ctx.moveTo(offX, py); ctx.lineTo(offX + bw * scale, py); ctx.stroke();
    }
    ctx.fillStyle = isDark || showCutOnly ? '#94A3B8' : '#78716C';
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let x = 0; x <= bw; x += 20) ctx.fillText(String(x), offX + x * scale, offY - 8);
    ctx.textAlign = 'right';
    for (let y = 0; y <= bh; y += 20) ctx.fillText(String(y), offX - 6, offY + y * scale + 3);
    ctx.textAlign = 'left';

    // 트레이싱 밑그림
    if (underlayImg && !showCutOnly) {
      ctx.save();
      ctx.globalAlpha = underlayOpacity;
      const r = Math.min((bw * scale) / Math.max(1, underlayImg.width), (bh * scale) / Math.max(1, underlayImg.height));
      const uw = underlayImg.width * r;
      const uh = underlayImg.height * r;
      ctx.drawImage(underlayImg, offX + (bw * scale - uw) / 2, offY + (bh * scale - uh) / 2, uw, uh);
      ctx.restore();
    }
  }

  const visibleParts = (doc.parts || []).filter((p) => !p.hidden);
  const rad = (lightAngleDeg * Math.PI) / 180;
  const foamPx = Math.max(1.5, (Number(doc.foamMm) || 1.5) * scale * 0.55);
  const shDx = Math.cos(rad) * foamPx;
  const shDy = Math.sin(rad) * foamPx + 1.5;

  // 투명 아크릴 막대
  if (showStick && doc.stickMode !== 'none' && visibleParts.length > 0 && !showCutOnly) {
    const xs = doc.stickMode === 'double' ? [bw * 0.34, bw * 0.66] : [bw * 0.5];
    xs.forEach((sxMm) => {
      const sx = offX + sxMm * scale;
      const topY = offY + bh * 0.62 * scale;
      const botY = Math.min(H - 12, offY + (bh + 28) * scale);
      ctx.save();
      const sg = ctx.createLinearGradient(sx - 4, 0, sx + 4, 0);
      sg.addColorStop(0, 'rgba(200,225,240,0.45)');
      sg.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      sg.addColorStop(1, 'rgba(160,185,205,0.42)');
      ctx.fillStyle = sg;
      ctx.strokeStyle = 'rgba(148,163,184,0.65)';
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.roundRect(sx - 3.2, topY, 6.4, Math.max(24, botY - topY), 3); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  }

  // 1) 통합 베이스 레이어 (doc.baseEnabled === true 일 때만 생성!)
  const showBaseLayer = assemblyPhase !== null ? (assemblyPhase >= 1) : Boolean(doc.baseEnabled);
  const showMidLayer = assemblyPhase !== null ? (assemblyPhase >= 3) : Boolean(doc.midHaloEnabled);
  if (showBaseLayer && visibleParts.length > 0) {
    const baseSpec = papersMap[doc.basePaperId] || SILHOUETTE_CUT_PRESETS[1];
    const baseColor = doc.baseColor || baseSpec.color;
    const baseMask = buildWeldedBaseCanvas(doc, W, H, offX, offY, scale, Number(doc.baseOffsetMm) || 4.5, baseColor);

    if (showCutOnly) {
      const contours = extractSdfContourPolygons(baseMask, 4);
      ctx.save();
      ctx.strokeStyle = '#FF3B5C';
      ctx.lineWidth = 1.6;
      contours.forEach((loop) => {
        ctx.beginPath();
        loop.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
        ctx.closePath();
        ctx.stroke();
      });
      ctx.restore();
    } else {
      const texC = document.createElement('canvas');
      texC.width = W;
      texC.height = H;
      const tctx = texC.getContext('2d');
      tctx.drawImage(baseMask, 0, 0);
      tctx.globalCompositeOperation = 'source-in';
      tctx.fillStyle = getCardstockPattern(tctx, baseSpec, baseColor, lightAngleDeg);
      tctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.shadowColor = 'rgba(20,14,10,0.26)';
      ctx.shadowBlur = studioBg ? 22 : 12;
      ctx.shadowOffsetX = shDx * 1.4;
      ctx.shadowOffsetY = shDy * 1.6;
      ctx.drawImage(texC, 0, 0);
      ctx.restore();
    }

    if (showMidLayer && !showCutOnly) {
      const midSpec = papersMap[doc.midHaloPaperId] || SILHOUETTE_CUT_PRESETS[6];
      const midMask = buildWeldedBaseCanvas(doc, W, H, offX, offY, scale, Number(doc.midHaloOffsetMm) || 2.0, midSpec.color);
      const mTex = document.createElement('canvas');
      mTex.width = W;
      mTex.height = H;
      const mctx = mTex.getContext('2d');
      mctx.drawImage(midMask, 0, 0);
      mctx.globalCompositeOperation = 'source-in';
      mctx.fillStyle = getCardstockPattern(mctx, midSpec, midSpec.color, lightAngleDeg);
      mctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.shadowColor = 'rgba(20,14,10,0.20)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = shDx * 0.8;
      ctx.shadowOffsetY = shDy * 0.8;
      ctx.drawImage(mTex, 0, 0);
      ctx.restore();
    }
  }

  // 2) 파츠 레이어 렌더링 (열린 선은 깔끔한 선으로, 닫힌 면/이미지/문구는 실제 지류 PBR로!)
  [1, 2, 3].forEach((zLayer) => {
    if (assemblyPhase !== null) {
      if (assemblyPhase < 4) return;
      if (assemblyPhase === 4 && zLayer >= 3) return;
    }
    const layerParts = visibleParts.filter((p) => (Number(p.layerIdx) || 2) === zLayer);
    layerParts.forEach((p) => {
      const pSpec = papersMap[p.paperId] || SILHOUETTE_CUT_PRESETS[0];
      ctx.save();
      ctx.translate(offX, offY);
      if (showCutOnly) {
        drawTopperPartOnCtx(ctx, p, scale, null, zLayer === 3 ? '#38BDF8' : zLayer === 2 ? '#F59E0B' : '#A855F7', 1.4, onImgLoad);
      } else if (p.kind === 'stroke') {
        drawTopperPartOnCtx(ctx, p, scale, null, p.color || pSpec.color || '#1B1A19', (Number(p.strokeWidth) || 2.0) * scale, onImgLoad);
      } else {
        if (doc.baseEnabled || studioBg) {
          ctx.shadowColor = 'rgba(18,12,8,0.24)';
          ctx.shadowBlur = 2 + zLayer * 2.0;
          ctx.shadowOffsetX = shDx * (0.4 + zLayer * 0.22);
          ctx.shadowOffsetY = shDy * (0.4 + zLayer * 0.22);
        }
        if (pSpec.finish === 'vellum' || pSpec.finish === 'ohp') {
          ctx.globalAlpha = pSpec.opacity || 0.45;
        }
        const pBb = p.gradient ? getTopperPartBounds(p) : null;
        const pat = p.gradient && pBb
          ? (applyCanvasGradientFill(ctx, { x: pBb.minX * scale, y: pBb.minY * scale, w: pBb.w * scale, h: pBb.h * scale }, p.gradient) || getCardstockPattern(ctx, pSpec, p.color, lightAngleDeg))
          : getCardstockPattern(ctx, pSpec, p.color, lightAngleDeg);
        drawTopperPartOnCtx(ctx, p, scale, pat, p.fillEnabled === false ? (p.color || '#1B1A19') : 'rgba(255,255,255,0.22)', p.fillEnabled === false ? (Number(p.strokeWidth) || 1.8) * scale : 0.6, onImgLoad);
      }
      ctx.restore();
    });
  });

  // 용돈 홀
  const moneyHoles = computeMoneyHoles(doc);
  if (moneyHoles.length > 0) {
    ctx.save();
    moneyHoles.forEach((h) => {
      ctx.strokeStyle = showCutOnly ? '#FF3B5C' : 'rgba(180,140,80,0.65)';
      ctx.lineWidth = showCutOnly ? 1.5 : 1.0;
      ctx.beginPath(); ctx.arc(offX + h.cx * scale, offY + h.cy * scale, h.r * scale, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.restore();
  }

  // 케이크 기준폭 가이드
  if (showCakeGuide) {
    const cakeMm = (Number(doc.cakeCm) || 15) * 10;
    const cw = cakeMm * scale;
    const cx = offX + (bw * scale) / 2;
    const cy = Math.min(H - 14, offY + bh * scale + (studioBg ? 22 : 14));
    ctx.save();
    ctx.strokeStyle = '#C47B6A';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 3]);
    ctx.beginPath(); ctx.moveTo(cx - cw / 2, cy); ctx.lineTo(cx + cw / 2, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#C47B6A';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`케이크 기준폭 ${doc.cakeCm || 15}cm (${cakeMm}mm)`, cx, cy + 12);
    ctx.restore();
  }

  // 실루엣 스튜디오 스타일 스마트 스냅핑 정렬선
  if (!studioBg && smartGuides && smartGuides.length > 0) {
    ctx.save();
    smartGuides.forEach((gd) => {
      ctx.strokeStyle = gd.kind.startsWith('board') ? '#EC4899' : '#06B6D4';
      ctx.lineWidth = 1.15;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      if (gd.axis === 'x') {
        const sx = offX + gd.pos * scale;
        ctx.moveTo(sx, offY); ctx.lineTo(sx, offY + bh * scale);
      } else {
        const sy = offY + gd.pos * scale;
        ctx.moveTo(offX, sy); ctx.lineTo(offX + bw * scale, sy);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 선택 바운딩 + 4코너 리사이즈 & 상단 회전 핸들 (선택 V) / 정점 핸들 (정점 A)
  const selSet = new Set(selectedPartIds || []);
  if (!studioBg && selSet.size > 0) {
    visibleParts.forEach((p) => {
      if (!selSet.has(p.id)) return;
      const bb = getTopperPartBounds(p);
      const x0 = offX + bb.minX * scale - 4;
      const y0 = offY + bb.minY * scale - 4;
      const rw = bb.w * scale + 8;
      const rh = bb.h * scale + 8;
      ctx.save();
      ctx.strokeStyle = '#C47B6A';
      ctx.lineWidth = 1.5;
      ctx.setLineDash(activeTool === 'select' ? [] : [4, 3]);
      ctx.strokeRect(x0, y0, rw, rh);
      ctx.setLineDash([]);

      if (selSet.size === 1 && !p.locked) {
        if (activeTool === 'select') {
          // 상단 회전 핸들
          const cxH = x0 + rw / 2;
          ctx.beginPath(); ctx.moveTo(cxH, y0); ctx.lineTo(cxH, y0 - 18); ctx.stroke();
          ctx.fillStyle = '#C47B6A';
          ctx.beginPath(); ctx.arc(cxH, y0 - 18, 4.5, 0, Math.PI * 2); ctx.fill();
          // 4코너 리사이즈 핸들
          [[x0, y0], [x0 + rw, y0], [x0 + rw, y0 + rh], [x0, y0 + rh]].forEach(([hx, hy]) => {
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#C47B6A';
            ctx.lineWidth = 1.6;
            ctx.fillRect(hx - 4, hy - 4, 8, 8);
            ctx.strokeRect(hx - 4, hy - 4, 8, 8);
          });
          // 실시간 W×H mm 치수 배지
          ctx.fillStyle = '#1C1917';
          ctx.beginPath(); ctx.roundRect(cxH - 42, y0 + rh + 6, 84, 17, 4); ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 9.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${bb.w.toFixed(1)}×${bb.h.toFixed(1)}mm`, cxH, y0 + rh + 17.5);
        } else if (activeTool === 'node' && (p.kind === 'poly' || p.kind === 'stroke') && p.points?.length) {
          p.points.forEach((pt) => {
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#C47B6A';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(offX + pt.x * scale, offY + pt.y * scale, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
        }
      }
      ctx.restore();
    });
  }

  // 드래그 도형 그리기 실시간 미리보기 + W×H mm HUD
  if (!studioBg && dragShapeDraft) {
    const res = makeDragShapePolygon(dragShapeDraft.kind, dragShapeDraft.a, dragShapeDraft.b, dragShapeDraft.shift);
    ctx.save();
    ctx.strokeStyle = '#C47B6A';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    res.points.forEach((pt, i) => {
      const px = offX + pt.x * scale;
      const py = offY + pt.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    if (!res.isLine) ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    if (!res.isLine && dragShapeDraft.fill) {
      ctx.fillStyle = 'rgba(196,123,106,0.16)';
      ctx.fill();
    }
    const dbb = polyBounds(res.points);
    const bx = offX + dragShapeDraft.b.x * scale;
    const by = offY + dragShapeDraft.b.y * scale;
    ctx.fillStyle = '#1C1917';
    ctx.beginPath(); ctx.roundRect(bx + 8, by - 22, 86, 19, 5); ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText(`${dbb.w.toFixed(1)} × ${dbb.h.toFixed(1)} mm`, bx + 14, by - 9);
    ctx.restore();
  }

  // 베지어 곡선 펜 실시간 드래프트 (진짜 3차 베지어 곡선 + 핸들 표시!)
  if (bezierNodes && bezierNodes.length > 0) {
    const previewNodes = bezierCursor ? [...bezierNodes, bezierCursor] : bezierNodes;
    const sampled = sampleNodesToPoly(previewNodes, false, 10);
    ctx.save();
    ctx.strokeStyle = '#C47B6A';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    sampled.forEach((nd, i) => {
      const px = offX + nd.x * scale;
      const py = offY + nd.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    bezierNodes.forEach((nd, i) => {
      if (nd.hx1 !== undefined && nd.hx2 !== undefined) {
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(offX + nd.hx1 * scale, offY + nd.hy1 * scale);
        ctx.lineTo(offX + nd.hx2 * scale, offY + nd.hy2 * scale);
        ctx.stroke();
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath(); ctx.arc(offX + nd.hx1 * scale, offY + nd.hy1 * scale, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(offX + nd.hx2 * scale, offY + nd.hy2 * scale, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = i === 0 ? '#0F766E' : '#FFFFFF';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      ctx.fillRect(offX + nd.x * scale - 3.5, offY + nd.y * scale - 3.5, 7, 7);
      ctx.strokeRect(offX + nd.x * scale - 3.5, offY + nd.y * scale - 3.5, 7, 7);
    });
    ctx.restore();
  }
  if (knifeDraft) {
    ctx.save();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(offX + knifeDraft.a.x * scale, offY + knifeDraft.a.y * scale);
    ctx.lineTo(offX + knifeDraft.b.x * scale, offY + knifeDraft.b.y * scale);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (sbTrail && sbTrail.length >= 2) {
    ctx.save();
    ctx.strokeStyle = shapeBuilderMode === 'erase' ? '#F43F5E' : '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 3]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    sbTrail.forEach((pt, i) => {
      const px = offX + pt.x * scale;
      const py = offY + pt.y * scale;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }
  if (freehandDraft && freehandDraft.length >= 2) {
    ctx.save();
    ctx.strokeStyle = freehandColor || '#1B1A19';
    ctx.lineWidth = Math.max(1.5, freehandWidthMm * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    freehandDraft.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(offX + pt.x * scale, offY + pt.y * scale);
      else ctx.lineTo(offX + pt.x * scale, offY + pt.y * scale);
    });
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// =====================================================================
// 7. 종이별 완전 분리 (Paper-by-Paper Silhouette 300×300mm Cut Sheets)
// =====================================================================
export function buildPaperSeparatedSheets(doc, papersMap) {
  const sheets = [];
  const visibleParts = (doc.parts || []).filter((p) => !p.hidden);
  if (!visibleParts.length) return sheets;

  const tmpW = 420;
  const tmpH = Math.round((doc.boardH / Math.max(40, doc.boardW)) * tmpW);
  const tmpScale = tmpW / Math.max(40, doc.boardW);

  if (doc.baseEnabled) {
    const baseSpec = papersMap[doc.basePaperId] || SILHOUETTE_CUT_PRESETS[1];
    const baseColor = doc.baseColor || baseSpec.color;
    const baseMask = buildWeldedBaseCanvas(doc, tmpW, tmpH, 0, 0, tmpScale, Number(doc.baseOffsetMm) || 4.5, baseColor);
    const baseContoursMm = extractSdfContourPolygons(baseMask, 3).map((loop) =>
      loop.map((p) => ({ x: Number((p.x / tmpScale).toFixed(2)), y: Number((p.y / tmpScale).toFixed(2)) }))
    );
    const baseItems = [];
    if (baseContoursMm.length > 0) {
      baseItems.push({
        id: 'base_front',
        label: `통합 베이스 (+${doc.baseOffsetMm}mm Weld)`,
        kind: 'contours',
        contours: baseContoursMm,
        bounds: polyBounds(baseContoursMm.flat())
      });
      if (doc.backCoverEnabled) {
        const mirrored = baseContoursMm.map((lp) => mirrorPoly(lp, 'x', doc.boardW, doc.boardH));
        baseItems.push({
          id: 'base_back_mirror',
          label: '뒷면 막대 마감지 (좌우반전)',
          kind: 'contours',
          contours: mirrored,
          bounds: polyBounds(mirrored.flat())
        });
      }
    }
    sheets.push({
      id: 'sheet_base',
      sheetIndex: 1,
      role: '베이스 받침지 (Z=0)',
      paper: { ...baseSpec, color: baseColor },
      items: baseItems,
      mirrorRecommended: Boolean(baseSpec.mirrorCut),
      matW: 300,
      matH: 300
    });

    if (doc.midHaloEnabled) {
      const midSpec = papersMap[doc.midHaloPaperId] || SILHOUETTE_CUT_PRESETS[6];
      const midMask = buildWeldedBaseCanvas(doc, tmpW, tmpH, 0, 0, tmpScale, Number(doc.midHaloOffsetMm) || 2.0, midSpec.color);
      const midLoopsMm = extractSdfContourPolygons(midMask, 3).map((loop) =>
        loop.map((p) => ({ x: Number((p.x / tmpScale).toFixed(2)), y: Number((p.y / tmpScale).toFixed(2)) }))
      );
      sheets.push({
        id: 'sheet_mid_halo',
        sheetIndex: sheets.length + 1,
        role: `중간 오프셋 할로 (+${doc.midHaloOffsetMm}mm)`,
        paper: midSpec,
        items: midLoopsMm.length > 0 ? [{ id: 'mid_halo', label: `중간 할로 (+${doc.midHaloOffsetMm}mm)`, kind: 'contours', contours: midLoopsMm, bounds: polyBounds(midLoopsMm.flat()) }] : [],
        mirrorRecommended: Boolean(midSpec.mirrorCut),
        matW: 300,
        matH: 300
      });
    }
  }

  const byPaper = new Map();
  visibleParts.forEach((p) => {
    const pSpec = papersMap[p.paperId] || SILHOUETTE_CUT_PRESETS[0];
    const col = (p.color || pSpec.color || '#1B1A19').toUpperCase();
    const key = p.kind === 'image' ? `img_${p.id}` : `${pSpec.id}__${col}`;
    if (!byPaper.has(key)) {
      byPaper.set(key, {
        paper: p.kind === 'image' ? { ...pSpec, name: `인쇄 커팅 (${p.name || '이미지'})`, color: '#FFFFFF' } : { ...pSpec, color: col },
        parts: []
      });
    }
    byPaper.get(key).parts.push(p);
  });

  byPaper.forEach(({ paper, parts }, key) => {
    const items = parts.map((p, idx) => ({
      id: p.id || `item_${idx}`,
      label: p.name || (p.kind === 'text' ? p.text : `파츠 ${idx + 1}`),
      kind: 'part',
      part: p,
      bounds: getTopperPartBounds(p)
    }));
    sheets.push({
      id: `sheet_${key}`,
      sheetIndex: sheets.length + 1,
      role: `${paper.name} (${parts.length}개 조각)`,
      paper,
      items,
      mirrorRecommended: Boolean(paper.mirrorCut),
      matW: 300,
      matH: 300
    });
  });

  return sheets;
}

export function renderTopperPaperMatCanvas(canvas, sheet, opts = {}) {
  if (!canvas || !sheet) return;
  const { isDark = false, showRegMarks = false, showWeeding = true, mirrorCut = false } = opts;
  const W = 760;
  const H = 760;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = isDark ? '#11141A' : '#F3F2EE';
  ctx.fillRect(0, 0, W, H);

  const pad = 44;
  const matW = sheet.matW || 300;
  const matH = sheet.matH || 300;
  const scale = (W - pad * 2) / matW;
  const offX = pad;
  const offY = pad;

  ctx.fillStyle = isDark ? '#1A1E26' : '#FFFFFF';
  ctx.fillRect(offX, offY, matW * scale, matH * scale);

  for (let m = 0; m <= matW; m += 10) {
    const px = offX + m * scale;
    const py = offY + m * scale;
    const maj = m % 50 === 0;
    ctx.strokeStyle = maj
      ? (isDark ? 'rgba(255,255,255,0.18)' : 'rgba(196,123,106,0.22)')
      : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(196,123,106,0.08)');
    ctx.lineWidth = maj ? 1.0 : 0.6;
    ctx.beginPath();
    ctx.moveTo(px, offY); ctx.lineTo(px, offY + matH * scale);
    ctx.moveTo(offX, py); ctx.lineTo(offX + matW * scale, py);
    ctx.stroke();
  }

  ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let m = 0; m <= matW; m += 50) ctx.fillText(String(m), offX + m * scale, offY - 10);
  ctx.textAlign = 'right';
  for (let m = 0; m <= matH; m += 50) ctx.fillText(String(m), offX - 8, offY + m * scale + 3);
  ctx.textAlign = 'left';

  if (showRegMarks) drawSilhouetteRegMarksCanvas(ctx, offX, offY, matW, matH, scale, 10);

  let curX = 14;
  let curY = 14;
  let rowH = 0;
  const gap = 8;
  const pat = getCardstockPattern(ctx, sheet.paper, sheet.paper.color, 35);

  sheet.items.forEach((it, idx) => {
    const b = it.bounds || { minX: 0, minY: 0, w: 60, h: 40 };
    const iw = Math.max(12, b.w);
    const ih = Math.max(12, b.h);
    if (curX + iw > matW - 14 && curX > 14) { curX = 14; curY += rowH + gap; rowH = 0; }

    ctx.save();
    ctx.translate(offX + curX * scale, offY + curY * scale);
    if (mirrorCut) { ctx.translate(iw * scale, 0); ctx.scale(-1, 1); }
    ctx.translate(-b.minX * scale, -b.minY * scale);

    if (it.kind === 'contours') {
      it.contours.forEach((loop) => {
        ctx.beginPath();
        loop.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x * scale, p.y * scale); else ctx.lineTo(p.x * scale, p.y * scale); });
        ctx.closePath();
        ctx.fillStyle = pat; ctx.fill();
        ctx.strokeStyle = '#FF2A4B'; ctx.lineWidth = 1.4; ctx.stroke();
      });
    } else if (it.kind === 'part' && it.part) {
      drawTopperPartOnCtx(ctx, it.part, scale, pat, '#FF2A4B', 1.3);
    }
    ctx.restore();

    if (showWeeding) {
      ctx.save();
      ctx.strokeStyle = '#16A34A';
      ctx.lineWidth = 0.9;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(offX + (curX - 2.5) * scale, offY + (curY - 2.5) * scale, (iw + 5) * scale, (ih + 5) * scale);
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.fillText(`#${idx + 1} ${it.label.slice(0, 14)} (${iw.toFixed(0)}×${ih.toFixed(0)}mm)`, offX + curX * scale, offY + (curY + ih + 5) * scale);

    curX += iw + gap;
    if (ih + 8 > rowH) rowH = ih + 8;
  });

  const p = sheet.paper;
  ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
  ctx.font = '800 11.5px ui-monospace, monospace';
  ctx.fillText(
    `SHEET ${sheet.sheetIndex} · ${p.name} | 날 ${p.blade || 5} · 강도 ${p.force || 30} · 속도 ${p.speed || 3} · ${p.passes || 2}패스 ${mirrorCut ? '· 좌우반전 컷팅' : ''}`,
    offX,
    H - 14
  );
  ctx.restore();
}

export function buildTopperSingleSheetSvg(sheet, opts = {}) {
  const { showRegMarks = false, mirrorCut = false } = opts;
  const matW = sheet.matW || 300;
  const matH = sheet.matH || 300;
  let curX = 14;
  let curY = 14;
  let rowH = 0;
  const gap = 8;
  const body = [];

  sheet.items.forEach((it, idx) => {
    const b = it.bounds || { minX: 0, minY: 0, w: 60, h: 40 };
    const iw = Math.max(12, b.w);
    const ih = Math.max(12, b.h);
    if (curX + iw > matW - 14 && curX > 14) { curX = 14; curY += rowH + gap; rowH = 0; }
    const tf = mirrorCut
      ? `translate(${(curX + iw).toFixed(2)} ${curY.toFixed(2)}) scale(-1 1) translate(${(-b.minX).toFixed(2)} ${(-b.minY).toFixed(2)})`
      : `translate(${(curX - b.minX).toFixed(2)} ${(curY - b.minY).toFixed(2)})`;

    if (it.kind === 'contours') {
      const polys = it.contours
        .map((lp) => `<polygon points="${lp.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="${sheet.paper.color}" fill-opacity="0.2" stroke="#FF0000" stroke-width="0.1" />`)
        .join('');
      body.push(`  <g id="ITEM_${idx + 1}" transform="${tf}">${polys}</g>`);
    } else if (it.kind === 'part' && it.part) {
      const p = it.part;
      if (p.kind === 'stroke' && p.points?.length >= 2) {
        const ptsStr = p.points.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ');
        body.push(`  <g id="ITEM_${idx + 1}" transform="${tf}"><polyline points="${ptsStr}" fill="none" stroke="#FF0000" stroke-width="${p.strokeWidth || 1.5}" stroke-linecap="round" stroke-linejoin="round" /></g>`);
      } else if (p.kind === 'poly' && p.points?.length >= 3) {
        const ptsStr = p.points.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ');
        body.push(`  <g id="ITEM_${idx + 1}" transform="${tf}"><polygon points="${ptsStr}" fill="${p.fillEnabled === false ? 'none' : sheet.paper.color}" fill-opacity="0.2" stroke="#FF0000" stroke-width="0.1" /></g>`);
      } else if (p.kind === 'image' && p.dataUrl) {
        body.push(`  <g id="ITEM_${idx + 1}" transform="${tf}"><image href="${p.dataUrl}" x="${(p.x - p.w / 2).toFixed(2)}" y="${(p.y - p.h / 2).toFixed(2)}" width="${p.w}" height="${p.h}" /><rect x="${(p.x - p.w / 2).toFixed(2)}" y="${(p.y - p.h / 2).toFixed(2)}" width="${p.w}" height="${p.h}" fill="none" stroke="#FF0000" stroke-width="0.1" /></g>`);
      } else if (p.kind === 'text') {
        const fMeta = resolveTopperFontMeta(p.fontId);
        body.push(`  <g id="ITEM_${idx + 1}" transform="${tf}"><text x="${p.x}" y="${p.y}" text-anchor="middle" dominant-baseline="central" font-family="${fMeta.css.replace(/"/g, "'")}" font-weight="${fMeta.weight}" font-size="${p.fontSize}" fill="${sheet.paper.color}" fill-opacity="0.25" stroke="#FF0000" stroke-width="0.15">${String(p.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`);
      }
    }
    curX += iw + gap;
    if (ih + 8 > rowH) rowH = ih + 8;
  });

  const reg = showRegMarks ? buildSilhouetteRegMarksSvg(matW, matH, 10) : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${matW}mm" height="${matH}mm" viewBox="0 0 ${matW} ${matH}">
${body.join('\n')}
  ${reg}
</svg>`;
}

export function buildTopperSingleSheetDxf(sheet, mirrorCut = false) {
  const matW = sheet.matW || 300;
  const matH = sheet.matH || 300;
  let curX = 14;
  let curY = 14;
  let rowH = 0;
  const gap = 8;
  const polylines = [];

  sheet.items.forEach((it) => {
    const b = it.bounds || { minX: 0, minY: 0, w: 60, h: 40 };
    const iw = Math.max(12, b.w);
    const ih = Math.max(12, b.h);
    if (curX + iw > matW - 14 && curX > 14) { curX = 14; curY += rowH + gap; rowH = 0; }
    const mapPt = (pt) => ({
      x: Number((mirrorCut ? curX + iw - (pt.x - b.minX) : curX + (pt.x - b.minX)).toFixed(2)),
      y: Number((curY + (pt.y - b.minY)).toFixed(2))
    });
    if (it.kind === 'contours') {
      it.contours.forEach((lp) => polylines.push({ layer: 'CUT_OUTER', closed: true, points: lp.map(mapPt) }));
    } else if (it.kind === 'part' && it.part?.kind === 'stroke' && it.part.points?.length >= 2) {
      polylines.push({ layer: 'CUT_LINE', closed: false, points: it.part.points.map(mapPt) });
    } else if (it.kind === 'part' && it.part?.kind === 'poly' && it.part.points?.length >= 3) {
      polylines.push({ layer: 'CUT_OUTER', closed: true, points: it.part.points.map(mapPt) });
    } else {
      polylines.push({
        layer: 'GUIDE_BOX',
        closed: true,
        points: [{ x: curX, y: curY }, { x: curX + iw, y: curY }, { x: curX + iw, y: curY + ih }, { x: curX, y: curY + ih }]
      });
    }
    curX += iw + gap;
    if (ih + 8 > rowH) rowH = ih + 8;
  });

  return buildTrueSilhouetteDxfR12(polylines, matH);
}

export function renderTopperAssemblyBlueprintCanvas(canvas, doc, sheets, papersMap, opts = {}) {
  if (!canvas || !doc) return;
  const { isDark = false } = opts;
  const W = 920;
  const H = 680;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = isDark ? '#0F1319' : '#FAF9F6';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(196,123,106,0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  ctx.fillStyle = isDark ? '#F1F5F9' : '#1C1917';
  ctx.font = '900 16px Pretendard, sans-serif';
  ctx.fillText(`PAPER-BY-PAPER ASSEMBLY BLUEPRINT — ${doc.title}`, 24, 32);
  ctx.fillStyle = isDark ? '#94A3B8' : '#57534E';
  ctx.font = '600 11px ui-monospace, monospace';
  ctx.fillText(`SHEETS: ${sheets.length}종 | FOAM: ${doc.foamMm || 1.5}mm | STICK: ${doc.stickMode} | CAKE: ${doc.cakeCm || 15}cm`, 24, 50);

  const showSheets = sheets.slice(0, 6);
  const cols = Math.min(3, Math.max(1, showSheets.length));
  const rows = Math.ceil(showSheets.length / cols);
  const gap = 14;
  const areaH = 445;
  const cardW = (W - 48 - gap * (cols - 1)) / cols;
  const cardH = (areaH - gap * (rows - 1)) / Math.max(1, rows);

  showSheets.forEach((sh, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = 24 + col * (cardW + gap);
    const cy = 66 + row * (cardH + gap);

    ctx.fillStyle = isDark ? '#181D25' : '#FFFFFF';
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#E2DBD2';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 10); ctx.fill(); ctx.stroke();

    ctx.fillStyle = sh.paper.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.roundRect(cx + 10, cy + 10, 16, 16, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isDark ? '#F8FAFC' : '#1C1917';
    ctx.font = '800 11.5px Pretendard, sans-serif';
    ctx.fillText(`SHEET ${sh.sheetIndex} · ${sh.paper.name.slice(0, 16)}`, cx + 32, cy + 22);
    ctx.fillStyle = '#C47B6A';
    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.fillText(`날${sh.paper.blade} · 강도${sh.paper.force} · ${sh.paper.passes}패스${sh.mirrorRecommended ? ' · 반전컷' : ''}`, cx + 10, cy + 38);

    const sc = Math.min((cardW - 28) / Math.max(60, doc.boardW), (cardH - 58) / Math.max(60, doc.boardH));
    const ox = cx + (cardW - doc.boardW * sc) / 2;
    const oy = cy + 46 + (cardH - 54 - doc.boardH * sc) / 2;
    const pat = getCardstockPattern(ctx, sh.paper, sh.paper.color, 35);

    ctx.save();
    ctx.translate(ox, oy);
    sh.items.forEach((it) => {
      if (it.id === 'base_back_mirror') return;
      if (it.kind === 'contours') {
        it.contours.forEach((lp) => {
          ctx.beginPath();
          lp.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x * sc, p.y * sc); else ctx.lineTo(p.x * sc, p.y * sc); });
          ctx.closePath();
          ctx.fillStyle = pat; ctx.fill();
          ctx.strokeStyle = '#C47B6A'; ctx.lineWidth = 1.0; ctx.stroke();
        });
      } else if (it.kind === 'part' && it.part) {
        drawTopperPartOnCtx(ctx, it.part, sc, pat, '#C47B6A', 1.1);
      }
    });
    ctx.restore();
  });

  const secY = 530;
  ctx.fillStyle = isDark ? '#181D25' : '#FFFFFF';
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : '#E2DBD2';
  ctx.beginPath(); ctx.roundRect(24, secY, W - 48, 128, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = isDark ? '#F1F5F9' : '#1C1917';
  ctx.font = '800 12.5px Pretendard, sans-serif';
  ctx.fillText('Z-AXIS 단면 적층 구조도 (실측 조립 단차)', 40, secY + 24);

  const stackLayers = [
    { label: '뒷면 막대 마감지 (좌우반전)', thick: '0.45mm', col: '#64748B', w: 320 },
    { label: `아크릴 막대 (${doc.stickMode}) + 글루건`, thick: 'Ø4.0mm', col: '#BAE6FD', w: 96 },
    { label: `베이스 (${(papersMap[doc.basePaperId] || {}).name || '350g'})`, thick: '0.45mm', col: doc.baseColor || '#1B1A19', w: 420 },
    { label: '양면 폼테이프 (입체 단차)', thick: `${doc.foamMm || 1.5}mm`, col: '#0F766E', w: 280 },
    { label: '업로드 도안 · 문구 · 포인트 레이어', thick: '0.35mm', col: '#D4B475', w: 360 }
  ];
  let ly = secY + 106;
  stackLayers.forEach((sl) => {
    const lx = 40 + (440 - sl.w) / 2;
    ctx.fillStyle = sl.col;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(lx, ly, sl.w, 12);
    ctx.strokeRect(lx, ly, sl.w, 12);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(lx + sl.w + 6, ly + 6); ctx.lineTo(500, ly + 6); ctx.stroke();
    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.font = '700 10.5px Pretendard, sans-serif';
    ctx.fillText(`${sl.label} (${sl.thick})`, 508, ly + 10);
    ly -= 18;
  });
  ctx.restore();
}

export function runTopperBooleanOp(parts = [], selectedIds = [], op = 'union') {
  const picked = parts.filter((p) => selectedIds.includes(p.id) && p.kind === 'poly' && p.points?.length >= 3);
  if (picked.length < 2) return null;
  let accum = [picked[0].points];
  for (let i = 1; i < picked.length; i++) {
    const res = computeBooleanPolygons(accum, [picked[i].points], op, 0);
    if (!res || !res.length) return null;
    accum = res;
  }
  return accum.filter((pts) => pts.length >= 3 && polyAreaMm2(pts) >= 10);
}

export function offsetTopperPolygon(pts = [], offsetMm = 2.5) {
  const loops = computePolygonOffset([pts], offsetMm);
  return loops && loops.length > 0 && loops[0].length >= 3 ? loops[0] : null;
}
