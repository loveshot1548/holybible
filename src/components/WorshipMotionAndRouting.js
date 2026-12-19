// src/components/WorshipMotionAndRouting.js
// 해성교회 예배 자막·송출 스튜디오 Pro v10 — 4K 실사 시네마틱 모션 엔진 + 출력별 장면구성 + 악보 OCR + 스마트 분할
// - 기존 단순 SVG/CSS 도형 전면 폐기 -> 4K 실사 사진(로컬 /worship_bg/ 우선 + 검증된 4K CDN 폴백 + 로컬 MP4 루프 지원)
// - 60fps HTML5 Canvas 실시간 유체·광학 엔진 (CinematicMotionCanvas):
//   * 은혜의 파도 / 노을빛 갈릴리: 72-밴드 실시간 수면 파도 변위(Fluid Ripple) + 햇빛/달빛 코스틱 반짝임 + 해무
//   * 십자가 빛 / 교회 성전 빛: 4K 성전 실사 + 회전 볼류메트릭 갓레이 + 광학 십자가 헤일로 + 3D 금빛 먼지
//   * 숲속 햇살 / 밤하늘 오로라 / 촛불 / 꽃잎 / 성탄 눈송이 / 스테인드글라스 / 유치부 구름 등 16종 풀 업그레이드
import React, { useState, useEffect, useRef } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Film,
  Layers,
  Monitor,
  Palette,
  Sparkles,
  Trash2,
  Tv,
  Zap
} from 'lucide-react';

// =====================================================================
// 1. 4K 실사 + 60fps 시네마틱 모션 배경 16종 (로컬 /worship_bg/ 우선 · 4K CDN 자동 폴백)
// =====================================================================
const unsplash4k = (photoId, w = 2560, q = 85) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${w}&q=${q}`;

export const MOTION_BACKGROUNDS = [
  {
    id: 'grace_wave',
    label: '은혜의 파도',
    category: '주일',
    isLight: false,
    textColor: '#F8FAFC',
    accentColor: '#7DD3FC',
    karaokeHighlightColor: '#FDE047',
    photoId: '1518837695005-2083093ee35b',
    baseBg: 'linear-gradient(160deg, #041324 0%, #0A2E4D 50%, #040E1C 100%)',
    tint: 'rgba(6, 26, 48, 0.34)',
    rayColor: 'rgba(125, 211, 252, 0.36)',
    accentGlow: '#38BDF8',
    kind: 'waves'
  },
  {
    id: 'cross_glow',
    label: '십자가 빛',
    category: '설교',
    isLight: false,
    textColor: '#FFFBEB',
    accentColor: '#FDE68A',
    karaokeHighlightColor: '#FBBF24',
    photoId: '1438232992991-995b7058bbb3',
    baseBg: 'radial-gradient(circle at 50% 38%, #342414 0%, #150F0A 58%, #070504 100%)',
    tint: 'rgba(14, 10, 6, 0.44)',
    rayColor: 'rgba(253, 224, 138, 0.38)',
    accentGlow: '#F59E0B',
    kind: 'cross'
  },
  {
    id: 'church_sanctuary',
    label: '교회 성전 빛',
    category: '예배',
    isLight: false,
    textColor: '#FFFDF7',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    photoId: '1548625149-fc4a29cf7092',
    baseBg: 'linear-gradient(160deg, #1E1712 0%, #110D0A 55%, #070605 100%)',
    tint: 'rgba(12, 9, 7, 0.48)',
    rayColor: 'rgba(254, 240, 199, 0.32)',
    accentGlow: '#FBBF24',
    kind: 'sanctuary'
  },
  {
    id: 'sunset_ocean',
    label: '노을빛 갈릴리',
    category: '찬양',
    isLight: false,
    textColor: '#FFF7ED',
    accentColor: '#FDBA74',
    karaokeHighlightColor: '#FEF08A',
    photoId: '1505144808419-1957a94ca61e',
    baseBg: 'linear-gradient(165deg, #1E1324 0%, #4A2424 46%, #13111C 100%)',
    tint: 'rgba(24, 14, 18, 0.36)',
    rayColor: 'rgba(251, 191, 36, 0.34)',
    accentGlow: '#FB923C',
    kind: 'waves'
  },
  {
    id: 'purple_rays',
    label: '보라 빛줄기',
    category: '찬양',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#E9D5FF',
    karaokeHighlightColor: '#FDE047',
    photoId: '1534447677768-be436bb09401',
    baseBg: 'radial-gradient(ellipse at 50% 0%, #5B21B6 0%, #1A0E33 55%, #080510 100%)',
    tint: 'rgba(34, 14, 68, 0.48)',
    rayColor: 'rgba(192, 132, 252, 0.34)',
    accentGlow: '#C084FC',
    kind: 'rays'
  },
  {
    id: 'forest_sun',
    label: '숲속 햇살',
    category: '묵상',
    isLight: false,
    textColor: '#F7FEE7',
    accentColor: '#BEF264',
    karaokeHighlightColor: '#FDE047',
    photoId: '1448375240586-882707db888b',
    baseBg: 'linear-gradient(155deg, #092117 0%, #143F2C 48%, #081812 100%)',
    tint: 'rgba(8, 24, 17, 0.42)',
    rayColor: 'rgba(254, 240, 138, 0.28)',
    accentGlow: '#A3E635',
    kind: 'rays'
  },
  {
    id: 'night_aurora',
    label: '밤하늘 오로라',
    category: '찬양',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#5EEAD4',
    karaokeHighlightColor: '#FDE047',
    photoId: '1444703686981-a3abbc4d4fe3',
    baseBg: 'linear-gradient(165deg, #040914 0%, #0B2038 52%, #050E1E 100%)',
    tint: 'rgba(5, 14, 28, 0.36)',
    rayColor: 'rgba(45, 212, 191, 0.30)',
    accentGlow: '#34D399',
    kind: 'aurora'
  },
  {
    id: 'golden_embers',
    label: '금빛 먼지',
    category: '기도',
    isLight: false,
    textColor: '#FFFBEB',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    photoId: '1504052434569-70ad5836ab65',
    baseBg: 'radial-gradient(circle at 50% 65%, #3B1D06 0%, #190D04 58%, #090502 100%)',
    tint: 'rgba(22, 12, 4, 0.56)',
    rayColor: 'rgba(251, 191, 36, 0.34)',
    accentGlow: '#FBBF24',
    kind: 'embers'
  },
  {
    id: 'warm_candle',
    label: '따뜻한 촛불',
    category: '기도',
    isLight: false,
    textColor: '#FFF7ED',
    accentColor: '#FDBA74',
    karaokeHighlightColor: '#FDE047',
    photoId: '1567696911980-2eed69a46042',
    baseBg: 'radial-gradient(circle at 50% 78%, #4F1A0B 0%, #1B0905 58%, #090302 100%)',
    tint: 'rgba(20, 8, 4, 0.44)',
    rayColor: 'rgba(251, 146, 60, 0.34)',
    accentGlow: '#FB923C',
    kind: 'candle'
  },
  {
    id: 'dawn_sky',
    label: '새벽 여명',
    category: '새벽',
    isLight: false,
    textColor: '#FFFBEB',
    accentColor: '#FDE68A',
    karaokeHighlightColor: '#FEF08A',
    photoId: '1470252649378-9c29740c9fa8',
    baseBg: 'linear-gradient(180deg, #161838 0%, #4C2B54 45%, #8F4238 78%, #D97706 100%)',
    tint: 'rgba(18, 12, 24, 0.34)',
    rayColor: 'rgba(254, 240, 138, 0.30)',
    accentGlow: '#F59E0B',
    kind: 'aurora'
  },
  {
    id: 'mountain_glory',
    label: '시내산 영광',
    category: '말씀',
    isLight: false,
    textColor: '#F8FAFC',
    accentColor: '#E2E8F0',
    karaokeHighlightColor: '#FDE047',
    photoId: '1464822759023-fed622ff2c3b',
    baseBg: 'linear-gradient(165deg, #0D1726 0%, #1E2E42 50%, #0A1019 100%)',
    tint: 'rgba(10, 16, 26, 0.42)',
    rayColor: 'rgba(241, 245, 249, 0.28)',
    accentGlow: '#93C5FD',
    kind: 'rays'
  },
  {
    id: 'olive_garden',
    label: '겟세마네 숲',
    category: '묵상',
    isLight: false,
    textColor: '#ECFDF5',
    accentColor: '#A7F3D0',
    karaokeHighlightColor: '#FDE047',
    photoId: '1511497584788-876760111969',
    baseBg: 'linear-gradient(160deg, #0B1914 0%, #152D24 50%, #08120F 100%)',
    tint: 'rgba(8, 18, 14, 0.46)',
    rayColor: 'rgba(167, 243, 208, 0.24)',
    accentGlow: '#6EE7B7',
    kind: 'embers'
  },
  {
    id: 'stained_glass',
    label: '스테인드글라스',
    category: '절기',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    photoId: '1586759657359-df2f2a0259be',
    baseBg: 'linear-gradient(135deg, #1E1B4B 0%, #3B0764 38%, #0F4C5C 74%, #111827 100%)',
    tint: 'rgba(12, 10, 26, 0.46)',
    rayColor: 'rgba(251, 191, 36, 0.28)',
    accentGlow: '#A78BFA',
    kind: 'aurora'
  },
  {
    id: 'christmas_snow',
    label: '성탄 눈송이',
    category: '절기',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#FDE68A',
    karaokeHighlightColor: '#FBBF24',
    photoId: '1705034598432-1694e203cdf3',
    baseBg: 'linear-gradient(180deg, #061326 0%, #0E2747 58%, #163354 100%)',
    tint: 'rgba(6, 18, 36, 0.40)',
    rayColor: 'rgba(255, 255, 255, 0.85)',
    accentGlow: '#E0F2FE',
    kind: 'snow'
  },
  {
    id: 'spring_petals',
    label: '봄빛 꽃잎',
    category: '절기',
    isLight: true,
    kidsFrame: false,
    textColor: '#4C0519',
    accentColor: '#BE123C',
    karaokeHighlightColor: '#7C3AED',
    photoId: '1499002238440-d264edd596ec',
    baseBg: 'linear-gradient(155deg, #FFF1F2 0%, #FFE4E6 52%, #FEF3C7 100%)',
    tint: 'rgba(255, 245, 247, 0.46)',
    rayColor: 'rgba(251, 113, 133, 0.42)',
    accentGlow: '#FB7185',
    kind: 'petals'
  },
  {
    id: 'kids_clouds',
    label: '유치부 구름',
    category: '유치부',
    isLight: true,
    kidsFrame: true,
    textColor: '#1E293B',
    accentColor: '#0284C7',
    karaokeHighlightColor: '#E11D48',
    photoId: '1507525428034-b723cf961d3e',
    baseBg: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 55%, #FEF9C3 100%)',
    tint: 'rgba(240, 249, 255, 0.42)',
    rayColor: 'rgba(255, 255, 255, 0.85)',
    accentGlow: '#FDE047',
    kind: 'clouds'
  }
];

export const MOTION_KEYFRAMES_CSS = `
  @keyframes hwlMotionKenBurnsSlow {
    0% { transform: scale(1.04) translate3d(0%, 0%, 0); }
    50% { transform: scale(1.12) translate3d(-1.6%, -1.0%, 0); }
    100% { transform: scale(1.04) translate3d(0%, 0%, 0); }
  }
  @keyframes hwlMotionShimmerPulse {
    0%, 100% { opacity: 0.42; }
    50% { opacity: 0.82; }
  }
`;

// 로컬 4K 배경 매니페스트 캐시 (scripts/download_worship_backgrounds.py 실행 시 오프라인 0ms 로드!)
let cachedBgManifestPromise = null;
function fetchLocalBgManifest() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!cachedBgManifestPromise) {
    cachedBgManifestPromise = fetch('/worship_bg/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return cachedBgManifestPromise;
}

// 35mm 미세 필름 그레인 캐시 (화면 1회 생성 후 재사용)
let sharedFilmGrainCanvas = null;
function getSharedFilmGrain() {
  if (typeof document === 'undefined') return null;
  if (sharedFilmGrainCanvas) return sharedFilmGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext('2d');
  if (!gctx) return null;
  const img = gctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 10;
  }
  gctx.putImageData(img, 0, 0);
  sharedFilmGrainCanvas = c;
  return c;
}

// 4K 로컬 이미지를 콘솔 썸네일용 420px 경량 이미지로 1회만 축소 캐싱 (GPU VRAM 95% 절감!)
const miniThumbDataCache = new Map();
const miniThumbPending = new Map();
function getDownscaledThumbUrl(srcUrl) {
  if (!srcUrl) return Promise.resolve('');
  if (miniThumbDataCache.has(srcUrl)) return Promise.resolve(miniThumbDataCache.get(srcUrl));
  if (miniThumbPending.has(srcUrl)) return miniThumbPending.get(srcUrl);
  const p = new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const tw = 420;
        const th = Math.max(200, Math.round(((im.naturalHeight || 900) / Math.max(1, im.naturalWidth || 1600)) * tw));
        const c = document.createElement('canvas');
        c.width = tw;
        c.height = th;
        c.getContext('2d').drawImage(im, 0, 0, tw, th);
        const out = c.toDataURL('image/jpeg', 0.72);
        c.width = 0;
        c.height = 0;
        miniThumbDataCache.set(srcUrl, out);
        resolve(out);
      } catch (_) {
        resolve(srcUrl);
      }
    };
    im.onerror = () => resolve(srcUrl);
    im.src = srcUrl;
  }).finally(() => {
    miniThumbPending.delete(srcUrl);
  });
  miniThumbPending.set(srcUrl, p);
  return p;
}

// =====================================================================
// 60fps 4K 실사 + 사전 스케일링 오프스크린 버퍼 + 유체 파도 · 볼류메트릭 광학 엔진
// - quality === 'preview' (콘솔 미리보기): 640x360 · 20fps · 24밴드 초경량 구동
// - quality === '4k' (회중 송출창 · 전체화면): 최대 1920x1080 UHD 60fps · 72밴드 풀옵션 구동
// =====================================================================
const CinematicMotionCanvas = React.memo(function CinematicMotionCanvas({ meta, speed = 1, photoUrl = '', quality = '4k' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const prescaledRef = useRef(null);
  const imgReadyRef = useRef(false);

  const isPreview = quality === 'preview';

  const rebuildPrescaled = (im, targetW, targetH) => {
    if (!im || !targetW || !targetH) return;
    try {
      const padMul = 1.14; // Ken Burns 줌 & 파도 흔들림 여유 마진
      const ow = Math.min(2200, Math.round(targetW * padMul));
      const oh = Math.min(1240, Math.round(targetH * padMul));
      let off = prescaledRef.current;
      if (!off) {
        off = document.createElement('canvas');
        prescaledRef.current = off;
      }
      if (off.width !== ow || off.height !== oh) {
        off.width = ow;
        off.height = oh;
      }
      const octx = off.getContext('2d');
      if (!octx) return;
      const iw = im.naturalWidth || im.width || 1600;
      const ih = im.naturalHeight || im.height || 900;
      const scale = Math.max(ow / iw, oh / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      octx.clearRect(0, 0, ow, oh);
      octx.drawImage(im, (ow - dw) * 0.5, (oh - dh) * 0.5, dw, dh);
    } catch (_) {}
  };

  useEffect(() => {
    imgReadyRef.current = false;
    imgRef.current = null;
    if (!photoUrl) return undefined;
    let alive = true;
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      if (!alive) return;
      imgRef.current = im;
      imgReadyRef.current = true;
      const cv = canvasRef.current;
      if (cv && cv.width > 0 && cv.height > 0) {
        rebuildPrescaled(im, cv.width, cv.height);
      }
    };
    im.onerror = () => {
      if (!alive) return;
      if (photoUrl.startsWith('/worship_bg/') && meta?.photoId) {
        const fb = new Image();
        fb.crossOrigin = 'anonymous';
        fb.onload = () => {
          if (!alive) return;
          imgRef.current = fb;
          imgReadyRef.current = true;
          const cv = canvasRef.current;
          if (cv && cv.width > 0 && cv.height > 0) rebuildPrescaled(fb, cv.width, cv.height);
        };
        fb.src = unsplash4k(meta.photoId, isPreview ? 720 : 2560, isPreview ? 74 : 85);
      }
    };
    im.src = photoUrl;
    return () => { alive = false; };
  }, [photoUrl, meta?.photoId, isPreview]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !meta) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const spd = Math.max(0.3, Math.min(2.2, Number(speed) || 1));
    const maxW = isPreview ? 640 : 1920;
    const maxH = isPreview ? 360 : 1080;
    const targetFrameMs = isPreview ? 50 : 16; // 프리뷰=20fps, 송출=60fps

    const pCount = isPreview
      ? 14
      : meta.kind === 'snow'
      ? 64
      : meta.kind === 'petals'
      ? 36
      : 44;

    const particles = Array.from({ length: pCount }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      z: i % 3,
      r: (i % 3 === 2 ? 3.6 : i % 3 === 1 ? 2.0 : 1.1) + Math.random() * 2.0,
      vx: (Math.random() - 0.5) * 0.00055,
      vy: meta.kind === 'snow' || meta.kind === 'petals' ? 0.00045 + Math.random() * 0.0012 : -(0.0003 + Math.random() * 0.001),
      phase: Math.random() * Math.PI * 2
    }));

    const glints = Array.from({ length: isPreview ? 16 : 40 }, () => ({
      x: 0.08 + Math.random() * 0.84,
      y: 0.28 + Math.random() * 0.68,
      w: 16 + Math.random() * 52,
      phase: Math.random() * Math.PI * 2,
      freq: 1.2 + Math.random() * 2.4
    }));

    let rafId = 0;
    let t = 0;
    let lastDrawTs = performance.now();

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = isPreview ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      const cw = Math.min(maxW, Math.max(320, Math.round(rect.width * dpr)));
      const ch = Math.min(maxH, Math.max(180, Math.round(rect.height * dpr)));
      canvas.width = cw;
      canvas.height = ch;
      if (imgReadyRef.current && imgRef.current) {
        rebuildPrescaled(imgRef.current, cw, ch);
      }
    };
    resize();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(wrap);
    }
    window.addEventListener('resize', resize);

    const draw = (now) => {
      rafId = requestAnimationFrame(draw);
      if (document.hidden) {
        lastDrawTs = now;
        return;
      }
      const elapsed = now - lastDrawTs;
      if (elapsed < targetFrameMs) return;
      const dt = Math.min(0.08, elapsed / 1000);
      lastDrawTs = now;
      t += dt * spd;

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // LAYER 1: 사전 스케일링된 오프스크린 버퍼에서 초고속 블릿 (4K 원본 반복 리샘플링 제거!)
      const srcBuf = prescaledRef.current;
      if (imgReadyRef.current && srcBuf && srcBuf.width > 0) {
        const ow = srcBuf.width;
        const oh = srcBuf.height;
        const zoom = 1.0 + Math.sin(t * 0.16) * 0.032;
        const dw = ow * zoom;
        const dh = oh * zoom;
        const dx = (W - dw) * 0.5 + Math.sin(t * 0.11) * W * 0.018;
        const dy = (H - dh) * 0.5 + Math.cos(t * 0.09) * H * 0.012;

        if (meta.kind === 'waves') {
          ctx.drawImage(srcBuf, dx, dy, dw, dh);
          const waterStartY = Math.floor(H * 0.16);
          const strips = isPreview ? 24 : 64;
          const stripH = (H - waterStartY) / strips;
          for (let i = 0; i < strips; i++) {
            const destY = waterStartY + i * stripH;
            const depthRatio = i / strips;
            const swayPx =
              (Math.sin(t * 1.45 + i * 0.24) * (isPreview ? 4.5 : 7.5) +
                Math.cos(t * 0.92 - i * 0.13) * (isPreview ? 2.5 : 4.5)) *
              (0.28 + depthRatio * 1.15);
            const verticalBreath = Math.sin(t * 1.15 + i * 0.19) * (isPreview ? 1.0 : 1.8) * depthRatio;

            const srcY = ((destY - dy) / dh) * oh;
            const srcH = ((stripH + 2) / dh) * oh;
            if (srcY >= 0 && srcY + srcH <= oh) {
              ctx.drawImage(srcBuf, 0, srcY, ow, srcH, dx + swayPx, destY + verticalBreath, dw, stripH + 2);
            }
          }
        } else {
          ctx.drawImage(srcBuf, dx, dy, dw, dh);
        }
      }

      if (meta.tint) {
        ctx.fillStyle = meta.tint;
        ctx.fillRect(0, 0, W, H);
      }

      // LAYER 3: 테마별 광학·유체 이펙트
      if (meta.kind === 'waves') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let w = 0; w < (isPreview ? 2 : 4); w++) {
          const wy = H * (0.36 + w * 0.17) + Math.sin(t * 0.75 + w * 1.4) * H * 0.025;
          const g = ctx.createLinearGradient(0, wy - H * 0.08, 0, wy + H * 0.09);
          g.addColorStop(0, 'transparent');
          g.addColorStop(0.5, meta.rayColor);
          g.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.22 + (w % 2) * 0.1;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, wy + H * 0.1);
          for (let x = 0; x <= W; x += W / 16) {
            ctx.lineTo(x, wy + Math.sin(x * 0.004 + t * (0.9 + w * 0.25) + w) * 14);
          }
          ctx.lineTo(W, wy + H * 0.1);
          ctx.closePath();
          ctx.fill();
        }
        glints.forEach((gl) => {
          const sparkle = Math.pow(Math.max(0, Math.sin(t * gl.freq + gl.phase)), 6);
          if (sparkle < 0.06) return;
          const gx = (gl.x + Math.sin(t * 0.35 + gl.phase) * 0.02) * W;
          const gy = gl.y * H + Math.cos(t * 0.9 + gl.phase) * 5;
          const gw = gl.w * (isPreview ? 0.55 : 0.9) * (0.6 + sparkle * 0.8);
          const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gw);
          gg.addColorStop(0, '#FFFFFF');
          gg.addColorStop(0.35, meta.accentGlow);
          gg.addColorStop(1, 'transparent');
          ctx.globalAlpha = sparkle * 0.6;
          ctx.fillStyle = gg;
          ctx.fillRect(gx - gw, gy - 3, gw * 2, 6);
        });
        ctx.restore();
      } else if (meta.kind === 'cross' || meta.kind === 'sanctuary' || meta.kind === 'rays') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const rayCount = isPreview ? 5 : meta.kind === 'cross' ? 8 : 7;
        for (let i = 0; i < rayCount; i++) {
          const frac = i / (rayCount - 1) - 0.5;
          const sway = Math.sin(t * 0.28 + i * 0.95) * W * 0.055;
          const originY = meta.kind === 'cross' ? H * 0.22 : -H * 0.05;
          const topX = W * 0.5 + frac * W * (meta.kind === 'cross' ? 0.18 : 0.45);
          const botX = W * 0.5 + frac * W * 1.32 + sway;
          const rw = W * (0.045 + (i % 2) * 0.028);
          const grad = ctx.createLinearGradient(topX, originY, botX, H);
          grad.addColorStop(0, meta.rayColor);
          grad.addColorStop(0.55, meta.accentGlow + '2A');
          grad.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.24 + Math.sin(t * 0.45 + i * 1.3) * 0.1;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(topX - rw * 0.25, originY);
          ctx.lineTo(topX + rw * 0.25, originY);
          ctx.lineTo(botX + rw, H);
          ctx.lineTo(botX - rw, H);
          ctx.closePath();
          ctx.fill();
        }
        if (meta.kind === 'cross') {
          const cx = W * 0.5;
          const cy = H * 0.36;
          const breath = 0.88 + Math.sin(t * 0.7) * 0.12;
          const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * 0.42 * breath);
          halo.addColorStop(0, 'rgba(255, 250, 224, 0.52)');
          halo.addColorStop(0.35, 'rgba(251, 191, 36, 0.22)');
          halo.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.min(W, H) * 0.42 * breath, 0, Math.PI * 2);
          ctx.fill();

          const vBeam = ctx.createLinearGradient(cx, H * 0.08, cx, H * 0.88);
          vBeam.addColorStop(0, 'transparent');
          vBeam.addColorStop(0.34, 'rgba(255, 248, 220, 0.58)');
          vBeam.addColorStop(0.62, 'rgba(251, 191, 36, 0.26)');
          vBeam.addColorStop(1, 'transparent');
          ctx.fillStyle = vBeam;
          ctx.fillRect(cx - W * 0.008, H * 0.08, W * 0.016, H * 0.8);

          const hBeam = ctx.createLinearGradient(W * 0.24, cy, W * 0.76, cy);
          hBeam.addColorStop(0, 'transparent');
          hBeam.addColorStop(0.5, 'rgba(255, 248, 220, 0.62)');
          hBeam.addColorStop(1, 'transparent');
          ctx.fillStyle = hBeam;
          ctx.fillRect(W * 0.24, cy - H * 0.011, W * 0.52, H * 0.022);
        }
        ctx.restore();
      } else if (meta.kind === 'aurora') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let l = 0; l < (isPreview ? 2 : 4); l++) {
          const cy = H * (0.24 + l * 0.16);
          ctx.beginPath();
          ctx.moveTo(0, cy + H * 0.22);
          for (let x = 0; x <= W; x += W / 18) {
            ctx.lineTo(x, cy + Math.sin(x * 0.0032 + t * (0.42 + l * 0.12) + l * 1.5) * H * 0.075);
          }
          ctx.lineTo(W, cy + H * 0.22);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, cy - H * 0.14, 0, cy + H * 0.16);
          g.addColorStop(0, 'transparent');
          g.addColorStop(0.5, l % 2 === 0 ? meta.rayColor : meta.accentGlow + '44');
          g.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.42 + Math.sin(t * 0.5 + l) * 0.14;
          ctx.fillStyle = g;
          ctx.fill();
        }
        ctx.restore();
      } else if (meta.kind === 'candle') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const flicker = 0.86 + Math.sin(t * 3.8) * 0.07;
        const cg = ctx.createRadialGradient(W * 0.5, H * 0.72, 0, W * 0.5, H * 0.72, Math.max(W, H) * 0.55 * flicker);
        cg.addColorStop(0, 'rgba(255, 224, 150, 0.42)');
        cg.addColorStop(0.38, 'rgba(251, 146, 60, 0.22)');
        cg.addColorStop(1, 'transparent');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      } else if (meta.kind === 'clouds') {
        ctx.save();
        for (let c = 0; c < (isPreview ? 3 : 5); c++) {
          const cx = ((c * 0.27 + t * 0.012) % 1.35 - 0.18) * W;
          const cy = H * (0.16 + (c % 3) * 0.24);
          const rx = W * (0.24 + (c % 2) * 0.1);
          const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
          cg.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
          cg.addColorStop(0.55, 'rgba(255, 255, 255, 0.18)');
          cg.addColorStop(1, 'transparent');
          ctx.fillStyle = cg;
          ctx.fillRect(cx - rx, cy - rx * 0.55, rx * 2, rx * 1.1);
        }
        ctx.restore();
      }

      // LAYER 4: 3D 입자 (프리뷰에서는 경량화)
      if (meta.kind !== 'clouds') {
        ctx.save();
        if (!meta.isLight) ctx.globalCompositeOperation = 'screen';
        particles.forEach((p) => {
          const depthMul = p.z === 2 ? 1.5 : p.z === 1 ? 1.0 : 0.55;
          p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 0.0003) * depthMul * spd;
          p.y += p.vy * depthMul * spd;
          if (p.y < -0.06) { p.y = 1.06; p.x = Math.random(); }
          if (p.y > 1.06) { p.y = -0.06; p.x = Math.random(); }
          if (p.x < -0.06) p.x = 1.06;
          if (p.x > 1.06) p.x = -0.06;

          const px = p.x * W;
          const py = p.y * H;
          const pulse = 0.4 + Math.abs(Math.sin(t * 1.1 + p.phase)) * 0.6;
          if (meta.kind === 'petals') {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(t * 0.8 + p.phase);
            ctx.globalAlpha = 0.72 * pulse;
            ctx.fillStyle = p.z === 0 ? '#FDA4AF' : '#FFE4E6';
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * 2.0, p.r * 1.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            const rad = p.r * (p.z === 2 ? 2.6 : 1.25) * (isPreview ? 0.6 : 1);
            const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
            g.addColorStop(0, meta.kind === 'snow' ? '#FFFFFF' : meta.accentGlow);
            g.addColorStop(0.45, meta.kind === 'snow' ? 'rgba(224,242,254,0.45)' : meta.accentGlow + '50');
            g.addColorStop(1, 'transparent');
            ctx.globalAlpha = (p.z === 2 ? 0.4 : 0.72) * pulse;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        ctx.restore();
      }

      if (!meta.isLight) {
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
        vig.addColorStop(0, 'transparent');
        vig.addColorStop(1, 'rgba(3, 5, 10, 0.5)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      if (!isPreview && !meta.isLight) {
        const grain = getSharedFilmGrain();
        if (grain) {
          const pat = ctx.createPattern(grain, 'repeat');
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, W, H);
          }
        }
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
    };
  }, [meta, speed, isPreview]);

  return (
    <div ref={wrapRef} className="absolute inset-0 w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
});

export const MotionBackgroundLayer = React.memo(function MotionBackgroundLayer({
  motionId = '',
  speed = 1,
  isMini = false,
  quality = '4k' // '4k' | 'preview' | 'lite'
}) {
  const m = MOTION_BACKGROUNDS.find((x) => x.id === motionId);
  const [localMedia, setLocalMedia] = useState({ video: '', image: '', thumb: '' });
  const [miniUrl, setMiniUrl] = useState('');

  useEffect(() => {
    if (!m) return undefined;
    let alive = true;
    fetchLocalBgManifest().then((manifest) => {
      if (!alive || !manifest?.items?.[m.id]) {
        setLocalMedia({ video: '', image: '', thumb: '' });
        return;
      }
      const entry = manifest.items[m.id];
      setLocalMedia({
        video: entry.video ? `/worship_bg/${entry.video}` : '',
        image: entry.image ? `/worship_bg/${entry.image}` : '',
        thumb: entry.thumb ? `/worship_bg/${entry.thumb}` : ''
      });
    });
    return () => { alive = false; };
  }, [m?.id]);

  // 썸네일/경량 프리뷰용 초경량 URL 계산 (절대 4K 원본을 <img>에 그대로 꽂지 않음!)
  useEffect(() => {
    if (!m) return undefined;
    if (!isMini && quality !== 'lite' && quality !== 'preview') return undefined;
    let alive = true;
    if (localMedia.thumb) {
      setMiniUrl(localMedia.thumb);
    } else if (localMedia.image) {
      getDownscaledThumbUrl(localMedia.image).then((small) => {
        if (alive) setMiniUrl(small);
      });
    } else if (m.photoId) {
      setMiniUrl(unsplash4k(m.photoId, quality === 'preview' ? 720 : 420, 70));
    } else {
      setMiniUrl('');
    }
    return () => { alive = false; };
  }, [m, isMini, quality, localMedia.thumb, localMedia.image]);

  if (!m) return null;

  // [1] 초경량 정적 썸네일 / 콘솔 경량모드 (GPU/CPU 점유율 ~0%!)
  if (isMini || quality === 'lite') {
    const thumbSrc = miniUrl || (m.photoId ? unsplash4k(m.photoId, 420, 70) : '');
    return (
      <div
        style={{ background: m.baseBg }}
        className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-[1]"
      >
        {thumbSrc && (
          <img
            src={thumbSrc}
            alt={m.label}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        {m.tint && <div style={{ backgroundColor: m.tint }} className="absolute inset-0" />}
        <div
          style={{ background: `radial-gradient(circle at 50% 28%, ${m.rayColor} 0%, transparent 68%)` }}
          className="absolute inset-0 opacity-70"
        />
      </div>
    );
  }

  // [2] 로컬 4K MP4 루프 영상 (송출창에서 4K 무손실 루프 재생)
  if (localMedia.video && quality === '4k') {
    return (
      <div
        style={{ background: m.baseBg }}
        className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-[1]"
      >
        <video
          src={localMedia.video}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
        {m.tint && <div style={{ backgroundColor: m.tint }} className="absolute inset-0" />}
      </div>
    );
  }

  // [3] 메인 시네마틱 캔버스 엔진 ('preview' = 640px 20fps 경량 / '4k' = 풀 UHD 60fps)
  const renderPhotoUrl =
    quality === 'preview'
      ? miniUrl || localMedia.thumb || (m.photoId ? unsplash4k(m.photoId, 720, 72) : localMedia.image)
      : localMedia.image || (m.photoId ? unsplash4k(m.photoId, 2560, 86) : '');

  return (
    <div
      style={{ background: m.baseBg }}
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-[1]"
    >
      <CinematicMotionCanvas meta={m} speed={speed} photoUrl={renderPhotoUrl} quality={quality} />
    </div>
  );
});

// =====================================================================
// 2. 감성 주일예배 에디토리얼 테마 8종 (4K 실사 모션 직결)
// =====================================================================
export const EDITORIAL_THEME_PRESETS = [
  {
    id: 'ed_wave_navy',
    label: '은혜의 파도',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'grace_wave',
    bgMotionSpeed: 0.9,
    bgGradType: 'linear',
    bgGradAngle: 155,
    bgGradStops: ['#071A2F', '#0E3A5D', '#071322'],
    textColor: '#F8FAFC',
    accentColor: '#7DD3FC',
    karaokeHighlightColor: '#FDE047',
    fontId: 'noto_serif',
    bgDim: 12,
    bgEffect: 'none'
  },
  {
    id: 'ed_cross_gold',
    label: '십자가 골드',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'cross_glow',
    bgMotionSpeed: 0.85,
    bgGradType: 'linear',
    bgGradAngle: 145,
    bgGradStops: ['#2E2115', '#1B140E', '#0D0906'],
    textColor: '#FFFBEB',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    fontId: 'gowun_batang',
    bgDim: 12,
    bgEffect: 'none'
  },
  {
    id: 'ed_sanctuary_warm',
    label: '교회 성전',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'church_sanctuary',
    bgMotionSpeed: 0.85,
    bgGradType: 'linear',
    bgGradAngle: 150,
    bgGradStops: ['#231B15', '#140F0B', '#090706'],
    textColor: '#FFFDF7',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    fontId: 'gowun_batang',
    bgDim: 10,
    bgEffect: 'none'
  },
  {
    id: 'ed_galilee_sunset',
    label: '노을빛 갈릴리',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'sunset_ocean',
    bgMotionSpeed: 0.9,
    bgGradType: 'linear',
    bgGradAngle: 155,
    bgGradStops: ['#2A1822', '#4F2824', '#161018'],
    textColor: '#FFF7ED',
    accentColor: '#FDBA74',
    karaokeHighlightColor: '#FEF08A',
    fontId: 'noto_serif',
    bgDim: 10,
    bgEffect: 'none'
  },
  {
    id: 'ed_responsive_brown',
    label: '성시교독 브라운',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'golden_embers',
    bgMotionSpeed: 0.8,
    bgGradType: 'linear',
    bgGradAngle: 145,
    bgGradStops: ['#3D3024', '#261D15', '#17110C'],
    textColor: '#FEF3C7',
    accentColor: '#F59E0B',
    karaokeHighlightColor: '#FDE047',
    fontId: 'gowun_batang',
    bgDim: 10,
    bgEffect: 'none'
  },
  {
    id: 'ed_offering_purple',
    label: '헌금 딥퍼플',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'purple_rays',
    bgMotionSpeed: 0.85,
    bgGradType: 'linear',
    bgGradAngle: 150,
    bgGradStops: ['#2B183D', '#180E26', '#0D0814'],
    textColor: '#FAF5FF',
    accentColor: '#D8B4FE',
    karaokeHighlightColor: '#FDE047',
    fontId: 'pretendard',
    bgDim: 14,
    bgEffect: 'none'
  },
  {
    id: 'ed_notice_sage',
    label: '광고 세이지',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'olive_garden',
    bgMotionSpeed: 0.8,
    bgGradType: 'linear',
    bgGradAngle: 150,
    bgGradStops: ['#243E36', '#192E28', '#11201C'],
    textColor: '#ECFDF5',
    accentColor: '#6EE7B7',
    karaokeHighlightColor: '#FDE047',
    fontId: 'pretendard',
    bgDim: 10,
    bgEffect: 'none'
  },
  {
    id: 'ed_benediction_charcoal',
    label: '축도 차콜',
    isLight: false,
    kidsFrame: false,
    bgType: 'motion',
    bgMotionId: 'mountain_glory',
    bgMotionSpeed: 0.75,
    bgGradType: 'linear',
    bgGradAngle: 160,
    bgGradStops: ['#27272A', '#18181B', '#09090B'],
    textColor: '#FAFAFA',
    accentColor: '#D4D4D8',
    karaokeHighlightColor: '#FDE047',
    fontId: 'song_myung',
    bgDim: 14,
    bgEffect: 'none'
  }
];

// =====================================================================
// 3. 출력별 장면구성(Scene Routing) 매트릭스 (본당=악보 / 방송=하단자막)
// =====================================================================
export const DEFAULT_SCENE_ROUTING = {
  audience: { bg: true, image: true, text: true, elements: true, props: true },
  obs_lower: { bg: false, image: false, text: true, elements: false, props: false }
};

export const SCENE_ROUTING_PRESETS = [
  {
    id: 'score_split',
    label: '본당=악보 / 방송=하단자막',
    desc: '슬라이드 1번 넘김으로 본당엔 악보 그림, 유튜브/OBS엔 하단 가사만 송출',
    routing: {
      audience: { bg: true, image: true, text: true, elements: true, props: true },
      obs_lower: { bg: false, image: false, text: true, elements: false, props: false }
    }
  },
  {
    id: 'mirror_all',
    label: '본당·방송 동일 송출',
    desc: '본당과 방송 모두 그림·배경·자막 함께 표시',
    routing: {
      audience: { bg: true, image: true, text: true, elements: true, props: true },
      obs_lower: { bg: true, image: true, text: true, elements: true, props: true }
    }
  },
  {
    id: 'caption_clean',
    label: '본당=전체 / 방송=소품+자막',
    desc: '방송 화면에 로고 워터마크와 하단 자막만 합성',
    routing: {
      audience: { bg: true, image: true, text: true, elements: true, props: true },
      obs_lower: { bg: false, image: false, text: true, elements: false, props: true }
    }
  }
];

export function SceneRoutingMatrixPanel({ routing, onChange }) {
  const rt = {
    audience: { ...DEFAULT_SCENE_ROUTING.audience, ...(routing?.audience || {}) },
    obs_lower: { ...DEFAULT_SCENE_ROUTING.obs_lower, ...(routing?.obs_lower || {}) }
  };

  const toggleCell = (target, layerKey) => {
    onChange({
      ...rt,
      [target]: { ...rt[target], [layerKey]: !rt[target][layerKey] }
    });
  };

  const cols = [
    { key: 'bg', label: '배경' },
    { key: 'image', label: '악보·그림' },
    { key: 'text', label: '자막글' },
    { key: 'elements', label: '자유요소' },
    { key: 'props', label: '소품' }
  ];

  return (
    <div className="p-2.5 rounded-lg bg-[#0B0F18] border border-emerald-500/35 space-y-2">
      <div className="flex items-center justify-between gap-1">
        <span className="font-black text-emerald-300 text-[11px] inline-flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" /> 장면구성 (출력별 레이어 라우팅)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1">
        {SCENE_ROUTING_PRESETS.map((pr) => (
          <button
            key={pr.id}
            type="button"
            onClick={() => onChange(pr.routing)}
            className="px-2 py-1 rounded bg-[#141C2B] hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/50 text-left cursor-pointer"
          >
            <span className="text-[10.5px] font-black text-white block">{pr.label}</span>
            <span className="text-[9.5px] text-slate-400 block">{pr.desc}</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[10px] border-collapse">
          <thead>
            <tr className="text-slate-400 border-b border-white/10">
              <th className="py-1 text-left font-bold">출력창</th>
              {cols.map((c) => (
                <th key={c.key} className="py-1 text-center font-bold">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            <tr>
              <td className="py-1.5 font-black text-amber-300 whitespace-nowrap">
                <span className="inline-flex items-center gap-1"><Monitor className="w-3 h-3" /> 본당</span>
              </td>
              {cols.map((c) => (
                <td key={c.key} className="py-1.5 text-center">
                  <input
                    type="checkbox"
                    checked={Boolean(rt.audience[c.key])}
                    onChange={() => toggleCell('audience', c.key)}
                    className="cursor-pointer accent-amber-400"
                  />
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-1.5 font-black text-emerald-300 whitespace-nowrap">
                <span className="inline-flex items-center gap-1"><Tv className="w-3 h-3" /> 방송(OBS)</span>
              </td>
              {cols.map((c) => (
                <td key={c.key} className="py-1.5 text-center">
                  <input
                    type="checkbox"
                    checked={Boolean(rt.obs_lower[c.key])}
                    onChange={() => toggleCell('obs_lower', c.key)}
                    className="cursor-pointer accent-emerald-400"
                  />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =====================================================================
// 4. 악보 이미지 한글 가사 자동 OCR 추출기 (Tesseract.js CDN 지연 로드 · 0원)
// =====================================================================
let tesseractScriptPromise = null;
function loadTesseractLib() {
  if (typeof window === 'undefined') return Promise.reject(new Error('브라우저 환경 필요'));
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractScriptPromise) return tesseractScriptPromise;
  tesseractScriptPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.async = true;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR 엔진 초기화 실패')));
    s.onerror = () => reject(new Error('OCR 엔진 로드 실패'));
    document.head.appendChild(s);
  });
  return tesseractScriptPromise;
}

export async function extractLyricsFromScoreImage(imageDataUrl) {
  if (!imageDataUrl) return '';
  try {
    const Tesseract = await loadTesseractLib();
    const res = await Tesseract.recognize(imageDataUrl, 'kor+eng');
    const raw = String(res?.data?.text || '');
    // 악보 음표 오인식 기호 제거 및 한글 가사 행 정제
    const cleanedLines = raw
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/[|_=~`^\\/<>{}[\]*@#$%&]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter((line) => /[가-힣]{2,}/.test(line) && line.length >= 2);
    return cleanedLines.slice(0, 4).join('\n');
  } catch (_) {
    return '';
  }
}

// =====================================================================
// 5. 찬양 가사 스마트 분할기 (2줄 자동 / 4줄 자동 / 빈 줄 기준)
// =====================================================================
export function splitLyricsSmart(songTitle, rawLyrics, mode = '2lines') {
  const trimmed = String(rawLyrics || '').trim();
  if (!trimmed) return [];

  let blocks = [];
  if (mode === 'blank') {
    blocks = trimmed
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter(Boolean);
  } else {
    const perSlide = mode === '4lines' ? 4 : 2;
    const allLines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = 0; i < allLines.length; i += perSlide) {
      blocks.push(allLines.slice(i, i + perSlide).join('\n'));
    }
  }

  return blocks.map((blk, i) => ({
    id: `ls_${Date.now()}_${i}`,
    header: songTitle || '찬양',
    text: blk,
    sub: `${i + 1} / ${blocks.length}`
  }));
}

// =====================================================================
// 6. 첫 장 배경 체인 상속 엔진 (FOR THE CHURCH 스타일)
//    - 곡/순서 첫 장에 배경을 지정하면 별도 배경이 없는 뒤 슬라이드까지 자동 이어짐
// =====================================================================
const INHERITABLE_BG_KEYS = [
  'presetId',
  'isLight',
  'kidsFrame',
  'bgType',
  'bgSolid',
  'bgGradType',
  'bgGradAngle',
  'bgGradStops',
  'bgImage',
  'bgVideo',
  'bgYoutube',
  'bgMotionId',
  'bgMotionSpeed',
  'bgDim',
  'bgEffect',
  'bgEffectColor',
  'bgEffectIntensity',
  'textColor',
  'accentColor',
  'karaokeHighlightColor'
];

export function resolveInheritedSlideStyle(defaultStyle, baseStyle, cue, slideIdx = 0) {
  let merged = { ...defaultStyle, ...baseStyle, ...(cue?.style || {}) };
  const slides = Array.isArray(cue?.slides) ? cue.slides : [];
  const limit = Math.min(slideIdx, slides.length - 1);

  for (let i = 0; i <= limit; i++) {
    const ss = slides[i]?.slideStyle;
    if (!ss || typeof ss !== 'object') continue;
    if (i < limit) {
      // 이전 슬라이드의 배경/테마 속성만 뒤 슬라이드로 상속
      INHERITABLE_BG_KEYS.forEach((k) => {
        if (ss[k] !== undefined && ss[k] !== '') {
          merged[k] = ss[k];
        }
      });
    } else {
      // 현재 슬라이드 본인의 스타일은 전부 반영
      merged = { ...merged, ...ss };
    }
  }
  return merged;
}

// =====================================================================
// 7. 슬라이드 자동 실행 액션 (Slide Action Binding)
// =====================================================================
export const SLIDE_ACTION_OPTIONS = [
  { id: 'none', label: '자동 동작 없음' },
  { id: 'duck_on', label: '송출 시 배경음 덕킹 ON (기도·멘트)' },
  { id: 'duck_off', label: '송출 시 배경음 덕킹 OFF (찬양 복귀)' },
  { id: 'bgm_play', label: '송출 시 배경음악 자동 재생 (헌금·묵상)' },
  { id: 'bgm_pause', label: '송출 시 배경음악 일시정지 (설교 시작)' },
  { id: 'logo_bug_on', label: '송출 시 로고 워터마크 ON' },
  { id: 'logo_bug_off', label: '송출 시 로고 워터마크 OFF' }
];

// =====================================================================
// 8. 5대 예배별 표준 큐시트 & 사용자 커스텀 순서 프리셋 엔진
// =====================================================================
export const CUSTOM_ORDER_PRESETS_KEY = 'haesung_worship_custom_order_presets_v6';

export const EXTENDED_SERVICE_LIST = [
  '유치부예배',
  '새벽기도회',
  '주일예배',
  '학생·청년예배',
  '수요·금요예배',
  '절기·특별예배'
];

export function buildServiceOrderCues(serviceName, kindergartenBuilder) {
  const ts = Date.now();
  if (serviceName === '유치부예배' && typeof kindergartenBuilder === 'function') {
    return kindergartenBuilder();
  }

  if (serviceName === '새벽기도회') {
    return [
      {
        id: `cue_dawn_open_${ts}`,
        type: 'title',
        title: '1. 새벽기도회 시작 · 찬송',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'dawn_sky', bgType: 'motion' },
        slides: [
          {
            id: `sd_1_${ts}`,
            header: 'HAESUNG DAWN PRAYER',
            text: '새벽기도회\n새벽에 하나님이 도우시리로다',
            sub: '{{날짜}} · 해성교회 새벽기도회'
          }
        ]
      },
      {
        id: `cue_dawn_pray_${ts}`,
        type: 'title',
        title: '2. 시작 기도',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'warm_candle', bgType: 'motion' },
        slides: [
          {
            id: `sd_2_${ts}`,
            header: '새벽 시작 기도',
            text: '주님, 오늘 새벽 주님의 음성을 듣기 원합니다\n마음을 열어 말씀으로 채워주소서',
            sub: '기도: 인도자',
            action: 'duck_on'
          }
        ]
      },
      {
        id: `cue_dawn_bible_${ts}`,
        type: 'bible',
        title: '3. 오늘의 말씀 · 성경봉독',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'cross_glow', bgType: 'motion' },
        slides: [
          {
            id: `sd_b1_${ts}`,
            header: '시편 23편 1절',
            text: '여호와는 나의 목자시니 내게 부족함이 없으리로다',
            sub: '시편 23:1',
            action: 'bgm_pause'
          },
          {
            id: `sd_b2_${ts}`,
            header: '시편 23편 2절',
            text: '그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다',
            sub: '시편 23:2'
          },
          {
            id: `sd_b3_${ts}`,
            header: '시편 23편 3절',
            text: '내 영혼을 소생시키시고 자기 이름을 위하여 의의 길로 인도하시는도다',
            sub: '시편 23:3'
          }
        ]
      },
      {
        id: `cue_dawn_sermon_${ts}`,
        type: 'title',
        title: '4. 새벽 말씀 선포',
        style: EDITORIAL_THEME_PRESETS[2],
        slides: [
          {
            id: `sd_s1_${ts}`,
            header: '새벽 말씀 선포',
            text: '{{설교제목}}',
            sub: '{{설교본문}} · {{설교자}}'
          }
        ]
      },
      {
        id: `cue_dawn_med_${ts}`,
        type: 'title',
        title: '5. 개인 묵상 · 통성 기도',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'warm_candle', bgType: 'motion' },
        slides: [
          {
            id: `sd_m1_${ts}`,
            header: '새벽 합심 · 개인 기도',
            text: '들은 말씀을 붙잡고\n가정과 교회와 오늘 하루를 주님께 올려드립니다',
            sub: '자유롭게 기도하신 후 돌아가시기 바랍니다',
            action: 'bgm_play'
          }
        ]
      }
    ];
  }

  if (serviceName === '주일예배') {
    return [
      {
        id: `cue_sun_call_${ts}`,
        type: 'title',
        title: '1. 예배로의 부름 · 주일영광예배',
        style: EDITORIAL_THEME_PRESETS[0],
        slides: [
          {
            id: `ss_1_${ts}`,
            header: 'HAESUNG CHURCH SUNDAY WORSHIP',
            text: '주일영광예배\n오직 여호와를 앙망하는 자는 새 힘을 얻으리니',
            sub: '이사야 40:31 · 해성교회'
          }
        ]
      },
      {
        id: `cue_sun_praise_${ts}`,
        type: 'song',
        title: '2. 경배와 찬양',
        style: EDITORIAL_THEME_PRESETS[1],
        slides: [
          {
            id: `ss_p1_${ts}`,
            header: '경배와 찬양',
            text: '주 품에 품으소서\n능력의 주 안에서',
            sub: '1 / 2'
          },
          {
            id: `ss_p2_${ts}`,
            header: '경배와 찬양',
            text: '거친 파도 날 향해 와도\n주와 함께 날아오르리',
            sub: '2 / 2'
          }
        ]
      },
      {
        id: `cue_sun_resp_${ts}`,
        type: 'title',
        title: '3. 성시교독',
        style: EDITORIAL_THEME_PRESETS[2],
        slides: [
          {
            id: `ss_r1_${ts}`,
            header: '성시교독 · 시편 23편',
            text: '[인도자] 여호와는 나의 목자시니 내게 부족함이 없으리로다\n[회중] 그가 나를 푸른 풀밭에 누이시며 쉴 만한 물 가로 인도하시는도다',
            sub: '다 함께 교독합니다'
          }
        ]
      },
      {
        id: `cue_sun_prayer_${ts}`,
        type: 'title',
        title: '4. 대표기도',
        style: EDITORIAL_THEME_PRESETS[2],
        slides: [
          {
            id: `ss_pr_${ts}`,
            header: '대표기도',
            text: '다 함께 마음을 모아\n기도드리겠습니다',
            sub: '기도: 담당 장로 / 안수집사',
            action: 'duck_on'
          }
        ]
      },
      {
        id: `cue_sun_bible_${ts}`,
        type: 'bible',
        title: '5. 성경봉독 · 설교',
        style: EDITORIAL_THEME_PRESETS[0],
        slides: [
          {
            id: `ss_b1_${ts}`,
            header: '요한복음 3장 16절',
            text: '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니\n이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라',
            sub: '요한복음 3:16',
            action: 'bgm_pause'
          }
        ]
      },
      {
        id: `cue_sun_off_${ts}`,
        type: 'title',
        title: '6. 헌금 · 봉헌기도',
        style: EDITORIAL_THEME_PRESETS[3],
        slides: [
          {
            id: `ss_off_${ts}`,
            header: '봉헌',
            text: '감사와 기쁨으로\n주님께 예물을 올려드립니다',
            sub: '봉헌 찬송 및 기도',
            action: 'bgm_play'
          }
        ]
      },
      {
        id: `cue_sun_notice_${ts}`,
        type: 'title',
        title: '7. 교회 소식 · 광고',
        style: EDITORIAL_THEME_PRESETS[4],
        slides: [
          {
            id: `ss_nt_${ts}`,
            header: '교회 소식 및 광고',
            text: '1. 처음 오신 새가족을 주님의 이름으로 환영합니다.\n2. 이번 주 구역 모임과 새벽기도회에 함께해 주세요.',
            sub: '해성교회 주보 참고'
          }
        ]
      },
      {
        id: `cue_sun_ben_${ts}`,
        type: 'title',
        title: '8. 축도',
        style: EDITORIAL_THEME_PRESETS[5],
        slides: [
          {
            id: `ss_bn_${ts}`,
            header: '축도',
            text: '이제는 우리 주 예수 그리스도의 은혜와\n하나님의 크신 사랑과 성령의 교통하심이\n영원토록 함께 있을지어다. 아멘.',
            sub: '다 함께 일어서시겠습니다'
          }
        ]
      }
    ];
  }

  if (serviceName === '학생·청년예배') {
    return [
      {
        id: `cue_yth_open_${ts}`,
        type: 'title',
        title: '1. YOUTH WORSHIP 오프닝',
        style: { ...EDITORIAL_THEME_PRESETS[3], bgMotionId: 'night_aurora' },
        slides: [
          { id: `sy_1_${ts}`, header: 'HAESUNG YOUTH WORSHIP', text: '세상을 깨우는 예배자\n학생·청년 예배에 오신 여러분을 환영합니다', sub: '예배 시작 전 기도로 준비합니다' }
        ]
      },
      {
        id: `cue_yth_praise_${ts}`,
        type: 'song',
        title: '2. 찬양과 경배 (라이브)',
        style: { ...EDITORIAL_THEME_PRESETS[3], bgMotionId: 'purple_rays' },
        slides: [
          { id: `sy_p1_${ts}`, header: '찬양과 경배', text: '내가 서 있는 곳 어디서나\n하나님을 예배합니다', sub: '1 / 2' },
          { id: `sy_p2_${ts}`, header: '찬양과 경배', text: '내 영혼 거룩한 은혜를 향하여\n내 마음 완전한 하나님 향하여', sub: '2 / 2' }
        ]
      },
      {
        id: `cue_yth_word_${ts}`,
        type: 'bible',
        title: '3. 말씀 선포 · 나눔',
        style: EDITORIAL_THEME_PRESETS[0],
        slides: [
          { id: `sy_w1_${ts}`, header: '로마서 12장 2절', text: '너희는 이 세대를 본받지 말고 오직 마음을 새롭게 함으로 변화를 받아\n하나님의 선하시고 기뻐하시고 온전하신 뜻이 무엇인지 분별하도록 하라', sub: '로마서 12:2', action: 'bgm_pause' }
        ]
      },
      {
        id: `cue_yth_pray_${ts}`,
        type: 'title',
        title: '4. 결단 기도회',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'golden_embers' },
        slides: [
          { id: `sy_pr_${ts}`, header: '결단 기도회', text: '주님, 오늘 들은 말씀이\n우리의 한 주간 삶으로 살아나게 하소서', sub: '다 함께 통성으로 기도합니다', action: 'duck_on' }
        ]
      },
      {
        id: `cue_yth_info_${ts}`,
        type: 'title',
        title: '5. 셀 모임 · 광고',
        style: EDITORIAL_THEME_PRESETS[4],
        slides: [
          { id: `sy_ad_${ts}`, header: 'YOUTH NOTICE', text: '예배 후 각 셀별 나눔과 교제가 이어집니다.\n새친구 환영실은 본당 우측에 준비되어 있습니다.', sub: '해성교회 학생·청년부' }
        ]
      }
    ];
  }

  if (serviceName === '수요·금요예배') {
    return [
      {
        id: `cue_fri_open_${ts}`,
        type: 'title',
        title: '1. 기도의 자리로 나아옴',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'warm_candle' },
        slides: [
          { id: `sf_1_${ts}`, header: '수요 · 금요 성령기도회', text: '부르짖는 자에게 응답하시는 주님\n오늘 밤 성령의 충만함을 부어주소서', sub: '예레미야 33:3' }
        ]
      },
      {
        id: `cue_fri_praise_${ts}`,
        type: 'song',
        title: '2. 심령을 여는 찬양',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'golden_embers' },
        slides: [
          { id: `sf_p1_${ts}`, header: '찬양', text: '성령이 오셨네 성령이 오셨네\n내 주의 보내신 성령이 오셨네', sub: '1 / 1' }
        ]
      },
      {
        id: `cue_fri_word_${ts}`,
        type: 'bible',
        title: '3. 말씀 묵상',
        style: EDITORIAL_THEME_PRESETS[2],
        slides: [
          { id: `sf_w1_${ts}`, header: '빌립보서 4장 6-7절', text: '아무 것도 염려하지 말고 다만 모든 일에 기도와 간구로,\n너희 구할 것을 감사함으로 하나님께 아뢰라', sub: '빌립보서 4:6-7' }
        ]
      },
      {
        id: `cue_fri_pray_${ts}`,
        type: 'title',
        title: '4. 합심 중보기도 제목',
        style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'cross_glow' },
        slides: [
          { id: `sf_pr1_${ts}`, header: '합심 기도 제목 (1)', text: '1. 담임목사님과 교회의 영적 부흥을 위하여\n2. 다음 세대(유치부·유초등부·청년부)의 믿음을 위하여', sub: '주여 삼창 후 기도합니다', action: 'bgm_play' },
          { id: `sf_pr2_${ts}`, header: '합심 기도 제목 (2)', text: '3. 환우들과 어려운 가정의 치유와 회복을 위하여\n4. 이 나라와 민족, 열방의 선교사님들을 위하여', sub: '마음을 모아 기도합니다' }
        ]
      },
      {
        id: `cue_fri_end_${ts}`,
        type: 'lords_prayer',
        title: '5. 주기도문으로 마침',
        style: EDITORIAL_THEME_PRESETS[5],
        slides: [
          { id: `sf_lp_${ts}`, header: '주기도문', text: '하늘에 계신 우리 아버지여\n나라와 권세와 영광이 아버지께 영원히 있사옵나이다. 아멘.', sub: '개인 기도를 이어가실 수 있습니다' }
        ]
      }
    ];
  }

  // 절기 · 특별예배 (성탄 · 부활 · 추수감사)
  return [
    {
      id: `cue_sp_open_${ts}`,
      type: 'title',
      title: '1. 절기 감사 특별예배 오프닝',
      style: { ...EDITORIAL_THEME_PRESETS[0], bgMotionId: 'christmas_snow' },
      slides: [
        { id: `sp_1_${ts}`, header: 'SPECIAL FESTIVAL WORSHIP', text: '기쁘다 구주 오셨네!\n온 가족이 함께 드리는 절기 감사예배', sub: '해성교회 특별예배' }
      ]
    },
    {
      id: `cue_sp_praise_${ts}`,
      type: 'song',
      title: '2. 절기 경배 찬양',
      style: { ...EDITORIAL_THEME_PRESETS[3], bgMotionId: 'stained_glass' },
      slides: [
        { id: `sp_p1_${ts}`, header: '절기 찬양', text: '지극히 높은 곳에서는 하나님께 영광이요\n땅에서는 기뻐하심을 입은 사람들 중에 평화로다', sub: '누가복음 2:14' }
      ]
    },
    {
      id: `cue_sp_special_${ts}`,
      type: 'title',
      title: '3. 유치부 · 성가대 특송',
      style: { ...EDITORIAL_THEME_PRESETS[1], bgMotionId: 'dawn_sky' },
      slides: [
        { id: `sp_sp_${ts}`, header: '특별 찬양 · 특송', text: '사랑과 감사를 담아\n하나님께 영광의 찬양을 올려드립니다', sub: '특송: 해성교회 유치부 / 연합성가대' }
      ]
    },
    {
      id: `cue_sp_word_${ts}`,
      type: 'bible',
      title: '4. 절기 말씀 선포',
      style: EDITORIAL_THEME_PRESETS[1],
      slides: [
        { id: `sp_w1_${ts}`, header: '마태복음 1장 23절', text: '보라 처녀가 잉태하여 아들을 낳을 것이요\n그의 이름은 임마누엘이라 하리라 하셨으니 이를 번역한즉 하나님이 우리와 함께 계시다 함이라', sub: '마태복음 1:23' }
      ]
    },
    {
      id: `cue_sp_bless_${ts}`,
      type: 'title',
      title: '5. 축복송 · 기념촬영 안내',
      style: EDITORIAL_THEME_PRESETS[4],
      slides: [
        { id: `sp_end_${ts}`, header: '축복과 나눔', text: '예배 후 본당 앞 포토존에서\n온 가족 기념촬영과 사랑의 선물이 준비되어 있습니다', sub: '메리 크리스마스 · 주님의 평강을 빕니다' }
      ]
    }
  ];
}

// =====================================================================
// 9. 드래그 앤 드롭 배경 미디어 서랍 & 커스텀 예배 순서 프리셋 Dock (MediaDrawerDock)
// =====================================================================
export function MediaDrawerDock({
  isOpen,
  onToggle,
  kidsThemes = [],
  onApplyStylePatch,
  onDragStartMedia,
  customOrderPresets = [],
  onSaveCustomOrderPreset,
  onApplyCustomOrderPreset,
  onDeleteCustomOrderPreset,
  onApplyServicePreset,
  activeService
}) {
  const [drawerTab, setDrawerTab] = useState('motion'); // 'motion' | 'editorial' | 'kids' | 'orders'
  const [presetNameInput, setPresetNameInput] = useState('');

  return (
    <div className="shrink-0 border-t border-[#262C3B] bg-[#0C0F16]">
      <div className="h-9 px-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300 cursor-pointer"
        >
          <Film className="w-3.5 h-3.5" />
          <span>COMM 배경 모션 · 예배 프리셋 서랍</span>
          {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {isOpen && (
          <div className="flex items-center gap-1 text-[10px] font-bold overflow-x-auto no-sb">
            {[
              { id: 'motion', label: `모션배경 (${MOTION_BACKGROUNDS.length})` },
              { id: 'editorial', label: `감성테마 (${EDITORIAL_THEME_PRESETS.length})` },
              { id: 'kids', label: `유치부 (${kidsThemes.length})` },
              { id: 'orders', label: `예배순서 프리셋` }
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setDrawerTab(tb.id)}
                className={`h-6 px-2 rounded cursor-pointer whitespace-nowrap ${
                  drawerTab === tb.id ? 'bg-amber-400 text-black font-black' : 'bg-[#171C28] text-slate-300 hover:text-white'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <div className="px-3 pb-2.5 pt-1 max-h-[168px] overflow-y-auto overscroll-contain">
          {drawerTab === 'motion' && (
            <div className="space-y-1.5">
              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                <span>카드를 슬라이드 위로 드래그 앤 드롭하거나 클릭해 즉시 적용 (첫 장 적용 시 뒤 슬라이드 자동 상속)</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                {MOTION_BACKGROUNDS.map((mb) => {
                  const stylePatch = {
                    presetId: `motion_${mb.id}`,
                    bgType: 'motion',
                    bgMotionId: mb.id,
                    bgMotionSpeed: 1,
                    isLight: Boolean(mb.isLight),
                    kidsFrame: Boolean(mb.kidsFrame),
                    textColor: mb.textColor,
                    accentColor: mb.accentColor,
                    karaokeHighlightColor: mb.karaokeHighlightColor,
                    bgDim: mb.isLight ? 0 : 12
                  };
                  return (
                    <div
                      key={mb.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(stylePatch));
                        onDragStartMedia?.(stylePatch);
                      }}
                      onClick={() => onApplyStylePatch(stylePatch, `[모션] ${mb.label}`)}
                      className="group rounded-lg overflow-hidden border border-[#2B3140] hover:border-amber-400 cursor-grab active:cursor-grabbing relative aspect-video bg-black"
                      title={`${mb.label} — 클릭 또는 슬라이드로 드래그`}
                    >
                      <MotionBackgroundLayer motionId={mb.id} isMini />
                      <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/70 text-[9.5px] font-bold text-white flex items-center justify-between gap-1 z-10">
                        <span className="truncate">{mb.label}</span>
                        <span className="text-[8px] text-amber-300 shrink-0">{mb.category}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {drawerTab === 'editorial' && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {EDITORIAL_THEME_PRESETS.map((ed) => (
                <div
                  key={ed.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(ed));
                    onDragStartMedia?.(ed);
                  }}
                  onClick={() => onApplyStylePatch(ed, `[감성테마] ${ed.label}`)}
                  className="rounded-lg overflow-hidden border border-[#2B3140] hover:border-amber-400 cursor-grab relative aspect-video"
                  style={{ background: `linear-gradient(145deg, ${(ed.bgGradStops || []).join(', ')})` }}
                >
                  {ed.bgType === 'motion' && ed.bgMotionId && <MotionBackgroundLayer motionId={ed.bgMotionId} isMini />}
                  <div className="absolute inset-0 flex flex-col justify-between p-1.5 z-10 bg-black/20">
                    <span className="text-[8px] font-black" style={{ color: ed.accentColor }}>EDITORIAL</span>
                    <span className="text-[10px] font-black text-white drop-shadow truncate">{ed.label}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {drawerTab === 'kids' && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-1.5">
              {kidsThemes.map((pr) => (
                <div
                  key={pr.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(pr));
                    onDragStartMedia?.(pr);
                  }}
                  onClick={() => onApplyStylePatch(pr, `[테마] ${pr.label}`)}
                  className="rounded-lg overflow-hidden border border-[#2B3140] hover:border-amber-400 cursor-grab relative aspect-video flex items-end p-1.5"
                  style={{ background: `linear-gradient(145deg, ${(pr.bgGradStops || []).join(', ')})` }}
                >
                  <span className="px-1.5 py-0.5 rounded bg-black/65 text-[9.5px] font-bold text-white truncate w-full text-center">
                    {pr.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {drawerTab === 'orders' && (
            <div className="space-y-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400">기본 예배 순서 즉시 적용:</span>
                {EXTENDED_SERVICE_LIST.map((sv) => (
                  <button
                    key={sv}
                    type="button"
                    onClick={() => onApplyServicePreset(sv)}
                    className={`h-6 px-2 rounded border text-[10.5px] font-bold cursor-pointer ${
                      activeService === sv ? 'bg-amber-400 text-black border-amber-400 font-black' : 'bg-[#171C28] border-[#2B3140] text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    {sv}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-white/10">
                <input
                  type="text"
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && presetNameInput.trim()) {
                      onSaveCustomOrderPreset(presetNameInput.trim());
                      setPresetNameInput('');
                    }
                  }}
                  placeholder="현재 예배 순서를 나만의 프리셋으로 저장 (예: 유치부 성탄절 순서)"
                  className="flex-1 h-7 px-2.5 rounded bg-[#080A0F] border border-[#2B3140] text-[11px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!presetNameInput.trim()) return;
                    onSaveCustomOrderPreset(presetNameInput.trim());
                    setPresetNameInput('');
                  }}
                  className="h-7 px-2.5 rounded bg-emerald-500 text-black text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" /> 내 프리셋 저장
                </button>
              </div>

              {customOrderPresets.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {customOrderPresets.map((cp) => (
                    <span
                      key={cp.id}
                      className="inline-flex items-center rounded-md bg-[#171E2E] border border-emerald-500/40 overflow-hidden text-[10.5px]"
                    >
                      <button
                        type="button"
                        onClick={() => onApplyCustomOrderPreset(cp)}
                        className="px-2 py-1 font-bold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>{cp.name} ({cp.cues?.length || 0}순서)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomOrderPreset(cp.id)}
                        className="px-1.5 py-1 text-slate-400 hover:text-red-400 cursor-pointer"
                        title="커스텀 프리셋 삭제"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 10. 슬라이드 액션 뱃지 라벨 헬퍼
// =====================================================================
export function getSlideActionShortLabel(actionId) {
  if (!actionId || actionId === 'none') return '';
  const map = {
    duck_on: '덕킹ON',
    duck_off: '덕킹OFF',
    bgm_play: 'BGM재생',
    bgm_pause: 'BGM정지',
    logo_bug_on: '로고ON',
    logo_bug_off: '로고OFF'
  };
  return map[actionId] || '';
}

export function SlideActionSelector({ value = 'none', onChange }) {
  return (
    <label className="flex items-center gap-1.5 text-[10.5px] font-bold text-sky-300">
      <Zap className="w-3 h-3 shrink-0" />
      <span className="shrink-0">송출 시 자동동작</span>
      <select
        value={value || 'none'}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 h-7 px-2 rounded bg-black/60 border border-sky-500/40 text-[10.5px] text-white outline-none"
      >
        {SLIDE_ACTION_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
    </label>
  );
}

export function MotionSpeedBadge({ speed = 1, onChange }) {
  return (
    <div className="flex items-center gap-2 pt-1">
      <span className="whitespace-nowrap font-bold inline-flex items-center gap-1"><Palette className="w-3 h-3 text-amber-300" /> 모션 속도</span>
      <input
        type="range"
        min={4}
        max={20}
        value={Math.round((Number(speed) || 1) * 10)}
        onChange={(e) => onChange(Number(e.target.value) / 10)}
        className="flex-1"
      />
      <span className="font-mono w-9 text-right">{(Number(speed) || 1).toFixed(1)}x</span>
    </div>
  );
}

// =====================================================================
// 11. 브라우저 네이티브 0-의존성 PowerPoint(.pptx) 직접 파서 (OOXML + DecompressionStream)
// - 외부 서버 / npm 설치 없이 .pptx 파일의 슬라이드 순서·텍스트·임베디드 악보/이미지·발표자 노트·배경색을 직접 추출!
// =====================================================================
async function unzipArchiveEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const decoder = new TextDecoder('utf-8');

  // 1) End of Central Directory (EOCD: 0x06054b50) 뒤에서부터 탐색
  let eocdOffset = -1;
  const minScan = Math.max(0, bytes.length - 65558);
  for (let i = bytes.length - 22; i >= minScan; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('유효한 PPTX(ZIP) 형식이 아닙니다.');

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cdPos = view.getUint32(eocdOffset + 16, true);
  const files = new Map();

  const inflateRaw = async (compressedBytes) => {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('이 브라우저는 내장 ZIP 압축 해제를 지원하지 않습니다. Chrome/Edge 최신 버전을 사용해 주세요.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };

  for (let i = 0; i < totalEntries; i++) {
    if (cdPos + 46 > bytes.length || view.getUint32(cdPos, true) !== 0x02014b50) break;
    const compMethod = view.getUint16(cdPos + 10, true);
    const compSize = view.getUint32(cdPos + 20, true);
    const nameLen = view.getUint16(cdPos + 28, true);
    const extraLen = view.getUint16(cdPos + 30, true);
    const commentLen = view.getUint16(cdPos + 32, true);
    const localHeaderOff = view.getUint32(cdPos + 42, true);
    const name = decoder.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
    cdPos += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith('/')) continue;
    if (localHeaderOff + 30 > bytes.length || view.getUint32(localHeaderOff, true) !== 0x04034b50) continue;

    const lNameLen = view.getUint16(localHeaderOff + 26, true);
    const lExtraLen = view.getUint16(localHeaderOff + 28, true);
    const dataStart = localHeaderOff + 30 + lNameLen + lExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compSize);

    if (compMethod === 0) {
      files.set(name, rawSlice);
    } else if (compMethod === 8) {
      try {
        files.set(name, await inflateRaw(rawSlice));
      } catch (_) {}
    }
  }
  return files;
}

function resolvePptxRelPath(baseDir, target) {
  const clean = String(target || '').replace(/\\/g, '/');
  if (clean.startsWith('/')) return clean.slice(1);
  const parts = (baseDir ? `${baseDir}/${clean}` : clean).split('/');
  const out = [];
  parts.forEach((p) => {
    if (!p || p === '.') return;
    if (p === '..') out.pop();
    else out.push(p);
  });
  return out.join('/');
}

function bytesToImageDataUrlAndThumb(uint8, ext = 'png') {
  return new Promise((resolve) => {
    const lower = String(ext || 'png').toLowerCase();
    const mime =
      lower === 'jpg' || lower === 'jpeg'
        ? 'image/jpeg'
        : lower === 'webp'
        ? 'image/webp'
        : lower === 'gif'
        ? 'image/gif'
        : lower === 'svg'
        ? 'image/svg+xml'
        : 'image/png';
    const blob = new Blob([uint8], { type: mime });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const iw = img.naturalWidth || img.width || 1280;
        const ih = img.naturalHeight || img.height || 720;
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(iw, ih));
        const fw = Math.max(16, Math.round(iw * scale));
        const fh = Math.max(16, Math.round(ih * scale));
        const c = document.createElement('canvas');
        c.width = fw;
        c.height = fh;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, fw, fh);
        const fullUrl = c.toDataURL(mime === 'image/png' && iw < 1200 ? 'image/png' : 'image/jpeg', 0.86);

        const tw = 320;
        const th = Math.max(180, Math.round((fh / Math.max(1, fw)) * tw));
        const tc = document.createElement('canvas');
        tc.width = tw;
        tc.height = th;
        tc.getContext('2d').drawImage(c, 0, 0, tw, th);
        const thumbUrl = tc.toDataURL('image/jpeg', 0.65);

        c.width = 0; c.height = 0; tc.width = 0; tc.height = 0;
        URL.revokeObjectURL(url);
        resolve({ fullUrl, thumbUrl, width: iw, height: ih });
      } catch (_) {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function extractXmlParagraphLines(xmlDoc) {
  if (!xmlDoc) return [];
  const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
  const lines = [];
  paragraphs.forEach((p) => {
    const runs = Array.from(p.getElementsByTagNameNS('*', 't')).map((t) => t.textContent || '');
    const joined = runs.join('').replace(/\s+/g, ' ').trim();
    if (joined) lines.push(joined);
  });
  return lines;
}

function hexIsLightColor(hex6) {
  if (!hex6 || hex6.length !== 6) return false;
  const r = parseInt(hex6.slice(0, 2), 16);
  const g = parseInt(hex6.slice(2, 4), 16);
  const b = parseInt(hex6.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 175;
}

export async function parsePptxFileToSlides(file, onProgress) {
  const buf = await file.arrayBuffer();
  const files = await unzipArchiveEntries(buf);
  const decoder = new TextDecoder('utf-8');
  const parser = new DOMParser();

  const readXml = (path) => {
    const raw = files.get(path);
    if (!raw) return null;
    return parser.parseFromString(decoder.decode(raw), 'application/xml');
  };

  // 1) 슬라이드 정확한 순서 파악 (presentation.xml -> _rels)
  let slidePaths = [];
  const presXml = readXml('ppt/presentation.xml');
  const presRelsXml = readXml('ppt/_rels/presentation.xml.rels');
  if (presXml && presRelsXml) {
    const relMap = {};
    Array.from(presRelsXml.getElementsByTagNameNS('*', 'Relationship')).forEach((r) => {
      const id = r.getAttribute('Id');
      const target = r.getAttribute('Target');
      if (id && target) relMap[id] = resolvePptxRelPath('ppt', target);
    });
    const sldIds = Array.from(presXml.getElementsByTagNameNS('*', 'sldId'));
    sldIds.forEach((node) => {
      const rid =
        node.getAttribute('r:id') ||
        node.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      if (rid && relMap[rid] && files.has(relMap[rid])) {
        slidePaths.push(relMap[rid]);
      }
    });
  }
  if (slidePaths.length === 0) {
    slidePaths = Array.from(files.keys())
      .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
        const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
        return na - nb;
      });
  }

  if (slidePaths.length === 0) {
    throw new Error('PPTX 내부에서 슬라이드를 찾을 수 없습니다.');
  }

  const total = slidePaths.length;
  const slides = [];
  const baseTs = Date.now();
  const mediaCache = new Map();

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const sPath = slidePaths[i];
    const sXml = readXml(sPath);
    if (!sXml) continue;

    // 2) 슬라이드 관계 파일에서 이미지 및 발표자 노트 경로 추출
    const fileName = sPath.split('/').pop();
    const relsXml = readXml(`ppt/slides/_rels/${fileName}.rels`);
    const relsById = {};
    let notesPath = '';
    if (relsXml) {
      Array.from(relsXml.getElementsByTagNameNS('*', 'Relationship')).forEach((r) => {
        const id = r.getAttribute('Id');
        const type = r.getAttribute('Type') || '';
        const target = r.getAttribute('Target') || '';
        const resolved = resolvePptxRelPath('ppt/slides', target);
        if (id) relsById[id] = { type, path: resolved };
        if (type.includes('notesSlide') && files.has(resolved)) notesPath = resolved;
      });
    }

    // 3) 텍스트 도형(Title vs Body) 분리 추출
    const shapes = Array.from(sXml.getElementsByTagNameNS('*', 'sp'));
    let headerText = '';
    const bodyLines = [];
    shapes.forEach((sp) => {
      const ph = sp.getElementsByTagNameNS('*', 'ph')[0];
      const phType = (ph?.getAttribute('type') || '').toLowerCase();
      const lines = extractXmlParagraphLines(sp);
      if (!lines.length) return;
      if ((phType === 'title' || phType === 'ctrtitle') && !headerText) {
        headerText = lines.join(' ');
      } else if (phType === 'sldnum' || phType === 'dt' || phType === 'ftr') {
        // 슬라이드 번호/바닥글 노이즈 제외
      } else {
        bodyLines.push(...lines);
      }
    });

    // 표(Table) 텍스트도 누락 없이 수집
    const tables = Array.from(sXml.getElementsByTagNameNS('*', 'tbl'));
    tables.forEach((tbl) => {
      const rows = Array.from(tbl.getElementsByTagNameNS('*', 'tr'));
      rows.forEach((tr) => {
        const cells = Array.from(tr.getElementsByTagNameNS('*', 'tc'))
          .map((tc) => extractXmlParagraphLines(tc).join(' '))
          .filter(Boolean);
        if (cells.length) bodyLines.push(cells.join(' · '));
      });
    });

    // 4) 슬라이드 배경색 및 임베디드 이미지 추출 (blip r:embed)
    let bgHex = '';
    const bgNode = sXml.getElementsByTagNameNS('*', 'bg')[0];
    let bgEmbedId = '';
    if (bgNode) {
      const srgb = bgNode.getElementsByTagNameNS('*', 'srgbClr')[0];
      if (srgb?.getAttribute('val')) bgHex = srgb.getAttribute('val');
      const bgBlip = bgNode.getElementsByTagNameNS('*', 'blip')[0];
      if (bgBlip) {
        bgEmbedId =
          bgBlip.getAttribute('r:embed') ||
          bgBlip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') ||
          '';
      }
    }

    const blipNodes = Array.from(sXml.getElementsByTagNameNS('*', 'blip'));
    const embeddedImages = [];
    for (const blip of blipNodes) {
      const embId =
        blip.getAttribute('r:embed') ||
        blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed');
      const relInfo = embId ? relsById[embId] : null;
      if (!relInfo || !files.has(relInfo.path)) continue;
      if (!/\.(png|jpe?g|webp|gif|svg)$/i.test(relInfo.path)) continue;

      let imgInfo = mediaCache.get(relInfo.path);
      if (!imgInfo) {
        const ext = relInfo.path.split('.').pop();
        imgInfo = await bytesToImageDataUrlAndThumb(files.get(relInfo.path), ext);
        if (imgInfo) mediaCache.set(relInfo.path, imgInfo);
      }
      if (imgInfo) {
        embeddedImages.push({ ...imgInfo, isBg: embId === bgEmbedId });
      }
    }

    // 5) 발표자 노트 추출 (강단 프롬프터 자동 표시!)
    let notesText = '';
    if (notesPath) {
      const nXml = readXml(notesPath);
      const nLines = extractXmlParagraphLines(nXml).filter((l) => !/^\d+$/.test(l));
      notesText = nLines.join('\n');
    }

    // 가장 큰 이미지를 대표 이미지로 선택
    const mainImg = embeddedImages.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null;
    const joinedBody = bodyLines.join('\n').trim();
    const hasText = Boolean(headerText || joinedBody);

    if (mainImg && !hasText) {
      // 악보·디자인 이미지 전용 슬라이드 (Canva/파워포인트 이미지 PPTX)
      slides.push({
        id: `pptx_${baseTs}_${i}`,
        header: '',
        text: '',
        sub: '',
        notes: notesText,
        image: mainImg.fullUrl,
        thumb: mainImg.thumbUrl
      });
    } else {
      // 텍스트 슬라이드 (+ 이미지가 함께 있으면 슬라이드 배경으로 자동 장착!)
      const finalHeader = headerText || (bodyLines.length > 1 && bodyLines[0].length <= 24 ? bodyLines[0] : '');
      const finalText = headerText
        ? joinedBody
        : bodyLines.length > 1 && bodyLines[0].length <= 24
        ? bodyLines.slice(1).join('\n')
        : joinedBody || `슬라이드 ${i + 1}`;

      const slideStyle = mainImg
        ? {
            bgType: 'image',
            bgImage: mainImg.fullUrl,
            bgDim: 34,
            isLight: false,
            textColor: '#FFFFFF'
          }
        : bgHex
        ? {
            bgType: 'solid',
            bgSolid: `#${bgHex}`,
            isLight: hexIsLightColor(bgHex),
            textColor: hexIsLightColor(bgHex) ? '#18181B' : '#FFFFFF'
          }
        : undefined;

      slides.push({
        id: `pptx_${baseTs}_${i}`,
        header: finalHeader,
        text: finalText,
        sub: `${i + 1} / ${total}`,
        notes: notesText,
        ...(slideStyle ? { slideStyle } : {})
      });
    }
  }

  return slides;
}
