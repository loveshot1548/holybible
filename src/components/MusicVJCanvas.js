// src/components/MusicVJCanvas.js
// 해성교회 뮤직 스튜디오 Grand Worship v6.0 — 4K 시네마틱 대형 예배당 LED 월 VJ 엔진
// - 8대 대예배·방송 전용 시네마틱 씬:
//   1) cathedral_rays  : 성전 천창 볼류메트릭 빛줄기 + 금빛 부유 입자 + 소프트 헤이즈
//   2) silk_aurora     : 3D 실크 오로라 베일 (오디오 반응 다층 반투명 커튼 리본)
//   3) stained_prism   : 성전 스테인드글라스 건축적 프리즘 굴절광
//   4) celestial_nebula: 깊은 우주 성운 + 3D 패럴랙스 별빛
//   5) water_caustics  : 은혜의 수면 굴절광 (유기적 물결 카우스틱스)
//   6) halo_horizon    : 시네마틱 헤일로 링 + 초정밀 하모닉 오실로스코프
//   7) light_leak      : 35mm 아나모픽 렌즈 플레어 & 텅스텐 빛 번짐
//   8) amber_bokeh     : 얕은 심도 프라임 렌즈 광학 보케
import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Maximize2, Minimize2, Zap } from 'lucide-react';

export const VJ_SCENES = [
  { id: 'cathedral_rays', label: '성전 빛줄기' },
  { id: 'silk_aurora', label: '실크 오로라' },
  { id: 'stained_prism', label: '스테인드글라스' },
  { id: 'celestial_nebula', label: '성운 · 3D별빛' },
  { id: 'water_caustics', label: '수면 굴절광' },
  { id: 'halo_horizon', label: '헤일로 링' },
  { id: 'light_leak', label: '아나모픽 플레어' },
  { id: 'amber_bokeh', label: '광학 보케' }
];

export const VJ_PALETTES = {
  tungsten: {
    label: '텅스텐 골드',
    bg: ['#080705', '#1B140C'],
    primary: '#E8A54B',
    secondary: '#B85D27',
    accent: '#FAF0DC'
  },
  ivory_dawn: {
    label: '새벽 아이보리',
    bg: ['#12100E', '#2A221A'],
    primary: '#F3D299',
    secondary: '#C68B59',
    accent: '#FFFDF7'
  },
  royal_cobalt: {
    label: '로열 사파이어',
    bg: ['#060A14', '#101F3B'],
    primary: '#5DA9F6',
    secondary: '#2B4C8C',
    accent: '#E8F2FF'
  },
  cedar_rose: {
    label: '시더 로즈',
    bg: ['#120A0D', '#28151C'],
    primary: '#E07A8B',
    secondary: '#8F3E52',
    accent: '#FDECEF'
  },
  sage_olive: {
    label: '세이지 올리브',
    bg: ['#080E0B', '#14241C'],
    primary: '#7FB292',
    secondary: '#3E6E58',
    accent: '#EAF4EE'
  },
  monochrome: {
    label: '필름 모노크롬',
    bg: ['#08080A', '#17181C'],
    primary: '#D4D4D8',
    secondary: '#71717A',
    accent: '#FAFAFA'
  },
  kids_pastel: {
    label: '유치부 햇살',
    bg: ['#FFF9E6', '#FDE68A'],
    primary: '#F59E0B',
    secondary: '#38BDF8',
    accent: '#FFFFFF',
    isLight: true
  }
};

// 구버전 씬/팔레트 ID 호환 매핑
const LEGACY_SCENE_MAP = {
  cathedral_dust: 'cathedral_rays',
  studio_horizon: 'halo_horizon',
  liquid_ink: 'silk_aurora'
};
const LEGACY_PALETTE_MAP = {
  slate: 'royal_cobalt',
  sage: 'sage_olive',
  terracotta: 'cedar_rose'
};

function createGrainPatternCanvas() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext('2d');
  if (!gctx) return c;
  const img = gctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 11;
  }
  gctx.putImageData(img, 0, 0);
  return c;
}

export default function MusicVJCanvas({
  engineRef,
  scene = 'cathedral_rays',
  paletteId = 'tungsten',
  reactivity = 1.0,
  flashNonce = 0,
  overlayTitle = '',
  overlaySubtitle = '',
  activeChordLabel = '',
  bpm = 72,
  isPlaying = false,
  isFullscreen = false,
  onToggleFullscreen,
  onTriggerFlash,
  onChangeScene,
  onChangePalette,
  compact = false,
  vjTuning = null
}) {
  const resolvedScene = LEGACY_SCENE_MAP[scene] || scene;
  const resolvedPalette = LEGACY_PALETTE_MAP[paletteId] || paletteId;

  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const grainRef = useRef(null);
  const pulseRef = useRef(0);
  const bokehRef = useRef([]);
  const dustRef = useRef([]);
  const starsRef = useRef([]);
  const [cleanProjection, setCleanProjection] = useState(false);
  const tuningRef = useRef(vjTuning || {});
  tuningRef.current = vjTuning || {};
  const burstRef = useRef([]);
  const lastBurstRef = useRef(0);

  useEffect(() => {
    const seed = vjTuning?.starBurstSeed || 0;
    if (seed > 0 && seed !== lastBurstRef.current) {
      lastBurstRef.current = seed;
      const parts = Array.from({ length: 48 }, (_, i) => {
        const ang = (Math.PI * 2 * i) / 48 + Math.random() * 0.25;
        const spd = 0.004 + Math.random() * 0.015;
        return {
          x: 0.5, y: 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.003,
          size: 4 + Math.random() * 8,
          life: 1.0,
          hue: Math.floor(Math.random() * 360)
        };
      });
      burstRef.current = [...burstRef.current.slice(-48), ...parts];
    }
  }, [vjTuning?.starBurstSeed]);

  useEffect(() => {
    if (flashNonce > 0) pulseRef.current = 1.0;
  }, [flashNonce]);

  useEffect(() => {
    if (typeof document !== 'undefined' && !grainRef.current) {
      grainRef.current = createGrainPatternCanvas();
    }
    bokehRef.current = Array.from({ length: 22 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.04 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.00045,
      vy: -(0.00018 + Math.random() * 0.00065),
      phase: i * 0.8 + Math.random() * 2,
      layer: i % 3
    }));
    dustRef.current = Array.from({ length: 64 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.7 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.00045,
      vy: -(0.0002 + Math.random() * 0.0008),
      phase: Math.random() * Math.PI * 2
    }));
    starsRef.current = Array.from({ length: 130 }, (_, i) => ({
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: 0.12 + Math.random() * 0.95,
      phase: i * 0.37,
      warm: i % 4 === 0
    }));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    let tick = 0;
    let smoothBass = 0;
    let smoothMid = 0;
    let smoothRms = 0;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(180, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(wrap);
    }
    window.addEventListener('resize', resize);

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const rect = wrap.getBoundingClientRect();
      const W = rect.width || 640;
      const H = rect.height || 360;
      const tn = tuningRef.current || {};
      const basePal = VJ_PALETTES[resolvedPalette] || VJ_PALETTES.tungsten;
      const pal = tn.customColors
        ? { ...basePal, primary: tn.color1 || basePal.primary, secondary: tn.color2 || basePal.secondary }
        : basePal;
      const audio = engineRef?.current?.getAnalyserData?.() || { freq: null, time: null, bass: 0, mid: 0, treble: 0, rms: 0 };

      const mult = Math.max(0.2, Math.min(2.4, reactivity));
      const speedMult = Math.max(0.1, Math.min(3.0, Number(tn.speed) || 1.0));
      smoothBass += (Math.min(1, audio.bass * mult) - smoothBass) * 0.12;
      smoothMid += (Math.min(1, audio.mid * mult) - smoothMid) * 0.12;
      smoothRms += (Math.min(1, audio.rms * mult) - smoothRms) * 0.14;
      tick += (0.0075 + smoothBass * 0.01) * speedMult;

      // 1) 깊은 성전 시네마틱 베이스 그라데이션 (배경 미디어 합성 시 반투명 블렌딩)
      if (tn.bgMediaType && tn.bgMediaType !== 'none' && tn.bgMediaSrc) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = pal.isLight ? 'rgba(255,250,235,0.24)' : 'rgba(8,9,13,0.34)';
        ctx.fillRect(0, 0, W, H);
      } else {
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.25, 0, W * 0.5, H * 0.55, Math.max(W, H) * 0.85);
        bg.addColorStop(0, pal.bg[1]);
        bg.addColorStop(1, pal.bg[0]);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }

      // 2) 8종 하이엔드 예배당 LED 월 씬
      if (resolvedScene === 'cathedral_rays') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // 상단 천창 아치 글로우
        const crown = ctx.createRadialGradient(W * 0.5, -H * 0.08, 0, W * 0.5, H * 0.1, W * 0.62);
        crown.addColorStop(0, pal.accent);
        crown.addColorStop(0.35, pal.primary + '55');
        crown.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.28 + smoothBass * 0.22;
        ctx.fillStyle = crown;
        ctx.fillRect(0, 0, W, H);

        // 11개 볼류메트릭 빛줄기 (성전 스테인드글라스 천창 투과)
        const rayCount = 11;
        for (let i = 0; i < rayCount; i++) {
          const ratio = i / (rayCount - 1) - 0.5;
          const sway = Math.sin(tick * 0.28 + i * 0.9) * W * 0.045;
          const topX = W * 0.5 + ratio * W * 0.34;
          const botX = W * 0.5 + ratio * W * 1.28 + sway;
          const rw = W * (0.032 + smoothMid * 0.025) * (i % 2 === 0 ? 1.3 : 0.75);

          const grad = ctx.createLinearGradient(topX, 0, botX, H);
          grad.addColorStop(0, pal.accent);
          grad.addColorStop(0.4, pal.primary + '66');
          grad.addColorStop(0.85, pal.secondary + '1A');
          grad.addColorStop(1, 'transparent');

          ctx.globalAlpha = (0.045 + Math.abs(Math.sin(tick * 0.35 + i)) * 0.045) + smoothBass * 0.08;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(topX - rw * 0.28, 0);
          ctx.lineTo(topX + rw * 0.28, 0);
          ctx.lineTo(botX + rw * 1.15, H);
          ctx.lineTo(botX - rw * 1.15, H);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (resolvedScene === 'silk_aurora') {
        // 3D 실크 오로라 베일 (5겹의 유연한 성전 빛 커튼)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let r = 0; r < 5; r++) {
          const baseY = H * (0.24 + r * 0.13);
          const ribbonH = H * (0.22 + smoothBass * 0.14);
          const g = ctx.createLinearGradient(0, baseY - ribbonH, 0, baseY + ribbonH);
          g.addColorStop(0, 'transparent');
          g.addColorStop(0.45, (r % 2 === 0 ? pal.primary : pal.secondary) + 'AA');
          g.addColorStop(0.55, pal.accent + '88');
          g.addColorStop(1, 'transparent');

          ctx.beginPath();
          const pts = 48;
          for (let i = 0; i <= pts; i++) {
            const x = (i / pts) * W;
            const wave =
              Math.sin(i * 0.14 + tick * (0.55 + r * 0.12) + r * 1.7) * (H * (0.065 + smoothMid * 0.07)) +
              Math.cos(i * 0.08 - tick * 0.38 + r) * (H * 0.035);
            const y = baseY + wave;
            if (i === 0) ctx.moveTo(x, y - ribbonH * 0.45);
            else ctx.lineTo(x, y - ribbonH * 0.45);
          }
          for (let i = pts; i >= 0; i--) {
            const x = (i / pts) * W;
            const wave =
              Math.sin(i * 0.14 + tick * (0.55 + r * 0.12) + r * 1.7) * (H * (0.065 + smoothMid * 0.07)) +
              Math.cos(i * 0.08 - tick * 0.38 + r) * (H * 0.035);
            const y = baseY + wave;
            ctx.lineTo(x, y + ribbonH * 0.55);
          }
          ctx.closePath();
          ctx.globalAlpha = 0.16 + smoothRms * 0.14;
          ctx.fillStyle = g;
          ctx.fill();
        }
        ctx.restore();
      } else if (resolvedScene === 'stained_prism') {
        // 건축적 스테인드글라스 프리즘 파셋 (성전 유리창 빛 투과)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const cols = 8;
        const rows = 5;
        const cw = W / cols;
        const ch = H / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const phase = (c * 0.65 + r * 0.95) + tick * 0.45;
            const lum = (Math.sin(phase) * 0.5 + 0.5);
            const x0 = c * cw;
            const y0 = r * ch;
            const skew = Math.sin(tick * 0.25 + r) * 16;

            const grad = ctx.createLinearGradient(x0, y0, x0 + cw, y0 + ch);
            grad.addColorStop(0, (c + r) % 2 === 0 ? pal.primary : pal.secondary);
            grad.addColorStop(1, pal.accent + '22');

            ctx.globalAlpha = 0.03 + lum * (0.11 + smoothMid * 0.12);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(x0 + skew, y0);
            ctx.lineTo(x0 + cw + skew, y0);
            ctx.lineTo(x0 + cw - skew, y0 + ch);
            ctx.lineTo(x0 - skew, y0 + ch);
            ctx.closePath();
            ctx.fill();

            ctx.globalAlpha = 0.08 + smoothBass * 0.08;
            ctx.strokeStyle = pal.accent;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
        ctx.restore();
      } else if (resolvedScene === 'celestial_nebula') {
        // 깊은 성운 구름 + 3D 패럴랙스 별빛
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const clouds = [
          { x: W * (0.28 + Math.sin(tick * 0.22) * 0.09), y: H * 0.36, r: Math.max(W, H) * 0.52, col: pal.primary, a: 0.22 + smoothBass * 0.14 },
          { x: W * (0.72 + Math.cos(tick * 0.19) * 0.08), y: H * 0.64, r: Math.max(W, H) * 0.48, col: pal.secondary, a: 0.24 + smoothMid * 0.14 },
          { x: W * 0.5, y: H * 0.48, r: Math.max(W, H) * 0.34, col: pal.accent, a: 0.09 + smoothRms * 0.1 }
        ];
        clouds.forEach((cl) => {
          const g = ctx.createRadialGradient(cl.x, cl.y, 0, cl.x, cl.y, cl.r);
          g.addColorStop(0, cl.col);
          g.addColorStop(0.5, cl.col + '33');
          g.addColorStop(1, 'transparent');
          ctx.globalAlpha = cl.a;
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        });

        starsRef.current.forEach((st) => {
          st.z -= 0.0012 + smoothBass * 0.0038;
          if (st.z <= 0.08) {
            st.z = 1.05;
            st.x = (Math.random() - 0.5) * 2.2;
            st.y = (Math.random() - 0.5) * 2.2;
          }
          const sx = W * 0.5 + (st.x / st.z) * W * 0.34;
          const sy = H * 0.5 + (st.y / st.z) * H * 0.34;
          if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) return;
          const rad = Math.max(0.6, (1 - st.z) * 2.6);
          const tw = 0.45 + 0.55 * Math.sin(tick * 2.2 + st.phase);
          ctx.globalAlpha = (1 - st.z) * tw * 0.9;
          ctx.fillStyle = st.warm ? pal.primary : pal.accent;
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (resolvedScene === 'water_caustics') {
        // 은혜의 수면 굴절광 (유기적 간섭 리플)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 9; i++) {
          const cx = W * (0.15 + ((i * 0.11 + Math.sin(tick * 0.25 + i) * 0.06) % 0.78));
          const cy = H * (0.2 + ((i * 0.19 + Math.cos(tick * 0.22 + i * 1.4) * 0.08) % 0.65));
          const rad = Math.min(W, H) * (0.12 + (i % 3) * 0.07 + smoothBass * 0.08);
          const g = ctx.createRadialGradient(cx, cy, rad * 0.45, cx, cy, rad);
          g.addColorStop(0, 'transparent');
          g.addColorStop(0.75, pal.primary + '44');
          g.addColorStop(0.92, pal.accent + '66');
          g.addColorStop(1, 'transparent');
          ctx.globalAlpha = 0.22 + smoothMid * 0.16;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rad * 1.55, rad * 0.72, Math.sin(tick * 0.2 + i) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (resolvedScene === 'halo_horizon') {
        // 시네마틱 헤일로 링 + 초정밀 하모닉 웨이브
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const cx = W * 0.5;
        const cy = H * 0.48;
        const baseR = Math.min(W, H) * (0.27 + smoothBass * 0.045);

        const haloGlow = ctx.createRadialGradient(cx, cy, baseR * 0.78, cx, cy, baseR * 1.38);
        haloGlow.addColorStop(0, 'transparent');
        haloGlow.addColorStop(0.48, pal.primary + '55');
        haloGlow.addColorStop(0.6, pal.accent + '99');
        haloGlow.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.55 + smoothBass * 0.3;
        ctx.fillStyle = haloGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.38, 0, Math.PI * 2);
        ctx.fill();

        // 정밀 하모닉 웨이브
        [0, 1, 2].forEach((layer) => {
          ctx.beginPath();
          const pts = 96;
          for (let i = 0; i <= pts; i++) {
            const x = (i / pts) * W;
            const tSample = audio.time ? (audio.time[Math.floor((i / pts) * audio.time.length)] - 128) / 128 : 0;
            const env = Math.sin((i / pts) * Math.PI);
            const y =
              H * (0.5 + (layer - 1) * 0.05) +
              tSample * H * (0.24 - layer * 0.05) * mult * env +
              Math.sin(i * 0.09 + tick * (1.0 + layer * 0.25)) * (4 + smoothBass * 10) * env;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.globalAlpha = layer === 1 ? 0.82 : 0.25;
          ctx.strokeStyle = layer === 1 ? pal.accent : pal.primary;
          ctx.lineWidth = layer === 1 ? 1.6 : 0.9;
          ctx.stroke();
        });
        ctx.restore();
      } else if (resolvedScene === 'light_leak') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const blobs = [
          { cx: W * (0.22 + Math.sin(tick * 0.52) * 0.14), cy: H * (0.32 + Math.cos(tick * 0.38) * 0.12), r: Math.max(W, H) * (0.48 + smoothBass * 0.18), col: pal.primary, a: 0.26 + smoothBass * 0.18 },
          { cx: W * (0.78 + Math.cos(tick * 0.45) * 0.12), cy: H * (0.64 + Math.sin(tick * 0.35) * 0.14), r: Math.max(W, H) * (0.52 + smoothMid * 0.14), col: pal.secondary, a: 0.22 + smoothMid * 0.16 },
          { cx: W * (0.5 + Math.sin(tick * 0.28) * 0.18), cy: H * 0.18, r: Math.max(W, H) * (0.36 + smoothRms * 0.15), col: pal.accent, a: 0.14 + smoothRms * 0.12 }
        ];
        blobs.forEach((b) => {
          const g = ctx.createRadialGradient(b.cx, b.cy, 0, b.cx, b.cy, b.r);
          g.addColorStop(0, b.col);
          g.addColorStop(0.55, b.col + '33');
          g.addColorStop(1, 'transparent');
          ctx.globalAlpha = b.a;
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        });

        const flareY = H * (0.48 + Math.sin(tick * 0.32) * 0.05);
        const fGrad = ctx.createLinearGradient(0, flareY, W, flareY);
        fGrad.addColorStop(0, 'transparent');
        fGrad.addColorStop(0.32, pal.primary + '55');
        fGrad.addColorStop(0.5, pal.accent + 'CC');
        fGrad.addColorStop(0.68, pal.primary + '55');
        fGrad.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.32 + smoothBass * 0.35;
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, flareY - (1 + smoothBass * 2.5), W, 2 + smoothBass * 5);
        ctx.restore();
      } else if (resolvedScene === 'amber_bokeh') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        bokehRef.current.forEach((bk) => {
          bk.x += bk.vx * (1 + smoothMid * 1.4);
          bk.y += bk.vy * (1 + smoothBass * 2.0);
          if (bk.y < -0.2) { bk.y = 1.2; bk.x = Math.random(); }
          if (bk.x < -0.2) bk.x = 1.2;
          if (bk.x > 1.2) bk.x = -0.2;

          const px = bk.x * W;
          const py = bk.y * H;
          const rad = Math.min(W, H) * bk.r * (0.9 + smoothBass * 0.25);
          const col = bk.layer === 0 ? pal.primary : bk.layer === 1 ? pal.secondary : pal.accent;
          const g = ctx.createRadialGradient(px, py, rad * 0.12, px, py, rad);
          g.addColorStop(0, col + '22');
          g.addColorStop(0.75, col + '44');
          g.addColorStop(0.92, col + '18');
          g.addColorStop(1, 'transparent');

          ctx.globalAlpha = 0.26 + Math.abs(Math.sin(tick * 0.55 + bk.phase)) * 0.34 + smoothMid * 0.15;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      // 3) 미세 성전 부유 빛 입자 (먼지 모트)
      if (!['celestial_nebula', 'halo_horizon'].includes(resolvedScene)) {
        dustRef.current.forEach((d) => {
          d.x += d.vx * (1 + smoothMid * 1.4);
          d.y += d.vy * (1 + smoothBass * 2.2);
          if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); }
          if (d.x < -0.05) d.x = 1.05;
          if (d.x > 1.05) d.x = -0.05;
          ctx.globalAlpha = 0.1 + Math.abs(Math.sin(tick * 1.1 + d.phase)) * 0.32;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 3.5) 유치부 별빛 폭죽 FX 파티클
      if (burstRef.current.length > 0) {
        ctx.save();
        burstRef.current = burstRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00024;
          p.life -= 0.015;
          if (p.life <= 0) return false;
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = `hsl(${p.hue}, 95%, 64%)`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, Math.max(1, p.size * p.life), 0, Math.PI * 2);
          ctx.fill();
          return true;
        });
        ctx.restore();
      }

      // 4) 시네마틱 비네팅 (튜닝 슬라이더 실시간 연동) + 35mm 미세 필름 그레인
      const vigStrength = tn.vignette !== undefined ? Math.max(0, Math.min(0.92, Number(tn.vignette))) : (pal.isLight ? 0.12 : 0.56);
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.26, W * 0.5, H * 0.5, Math.max(W, H) * 0.74);
      vig.addColorStop(0, 'transparent');
      vig.addColorStop(1, `rgba(0,0,0,${vigStrength})`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      if (grainRef.current) {
        const pat = ctx.createPattern(grainRef.current, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, W, H);
        }
      }

      if (pulseRef.current > 0.01) {
        ctx.globalAlpha = pulseRef.current * 0.2;
        ctx.fillStyle = pal.accent;
        ctx.fillRect(0, 0, W, H);
        pulseRef.current *= 0.88;
      }
      ctx.globalAlpha = 1;
    };

    draw();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (ro) ro.disconnect();
    };
  }, [engineRef, resolvedScene, resolvedPalette, reactivity]);

  const tn = vjTuning || {};
  const isLightPal = resolvedPalette === 'kids_pastel' || Boolean(tn.kidsMode);
  const ytBgId = (() => {
    if (tn.bgMediaType !== 'youtube' || !tn.bgMediaSrc) return '';
    const m = String(tn.bgMediaSrc).match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  })();
  const posJustify = tn.posY === 'top' ? 'justify-start pt-[9%]' : tn.posY === 'bottom' ? 'justify-end pb-[11%]' : 'justify-center';

  return (
    <div
      ref={wrapRef}
      style={{
        filter: `hue-rotate(${tn.hue || 0}deg) brightness(${Math.max(0.15, Number(tn.dimmer) || 1)}) saturate(${Math.max(0.2, Number(tn.glow) || 1)})`
      }}
      className={`relative w-full h-full min-h-[200px] rounded-xl overflow-hidden border border-black/25 ${isLightPal ? 'bg-[#FFF9E6]' : 'bg-[#08080A]'} select-none`}
    >
      {/* 배경 미디어 합성 레이어 (사진 · MP4 영상 · 유튜브) */}
      {tn.bgMediaType === 'image' && tn.bgMediaSrc && (
        <img
          src={tn.bgMediaSrc}
          alt="VJ Background"
          style={{ opacity: tn.bgMediaOpacity ?? 0.65, filter: tn.blur ? `blur(${tn.blur}px)` : undefined }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}
      {tn.bgMediaType === 'video' && tn.bgMediaSrc && (
        <video
          src={tn.bgMediaSrc}
          autoPlay
          loop
          muted
          playsInline
          style={{ opacity: tn.bgMediaOpacity ?? 0.65, filter: tn.blur ? `blur(${tn.blur}px)` : undefined }}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
      )}
      {tn.bgMediaType === 'youtube' && ytBgId && (
        <iframe
          title="VJ YouTube BG"
          src={`https://www.youtube-nocookie.com/embed/${ytBgId}?autoplay=1&mute=1&loop=1&playlist=${ytBgId}&controls=0&modestbranding=1&rel=0`}
          style={{ opacity: tn.bgMediaOpacity ?? 0.6 }}
          className="absolute inset-0 w-full h-full pointer-events-none scale-[1.18]"
          allow="autoplay; encrypted-media"
        />
      )}
      <canvas
        ref={canvasRef}
        style={{ filter: tn.blur ? `blur(${tn.blur}px)` : undefined }}
        className="relative z-[1] w-full h-full block"
      />

      {/* 상단 절제된 스튜디오 텔레메트리 오버레이 */}
      {!cleanProjection && (
        <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-black/55 border border-white/10 text-[10px] font-mono tracking-wider text-zinc-200 inline-flex items-center gap-1.5 backdrop-blur-md whitespace-nowrap">
              <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
              LED WALL · {bpm} BPM
            </span>
            {activeChordLabel && (
              <span className="px-2 py-0.5 rounded bg-black/55 border border-white/10 text-[10.5px] font-mono font-bold text-amber-300 backdrop-blur-md whitespace-nowrap">
                {activeChordLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            {!compact && (
              <button
                type="button"
                onClick={() => setCleanProjection(true)}
                className="h-6 px-2 rounded bg-black/55 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md whitespace-nowrap"
                title="송출용 클린 뷰 (HUD 숨기기)"
              >
                <EyeOff className="w-3 h-3" /> CLEAN
              </button>
            )}
            {typeof onTriggerFlash === 'function' && (
              <button
                type="button"
                onClick={onTriggerFlash}
                className="h-6 px-2 rounded bg-black/55 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md whitespace-nowrap"
                title="은은한 빛 번짐 펄스"
              >
                <Zap className="w-3 h-3 text-amber-300" /> PULSE
              </button>
            )}
            {typeof onToggleFullscreen === 'function' && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="h-6 px-2 rounded bg-black/55 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md whitespace-nowrap"
                title="전체화면 송출"
              >
                {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                <span className="hidden sm:inline">{isFullscreen ? 'EXIT' : 'FULL'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {cleanProjection && (
        <button
          type="button"
          onClick={() => setCleanProjection(false)}
          className="absolute top-2.5 right-2.5 z-10 h-6 px-2 rounded bg-black/45 hover:bg-black/75 border border-white/15 text-[10px] font-mono font-bold text-white/75 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md"
        >
          <Eye className="w-3 h-3" /> HUD
        </button>
      )}

      {/* 중앙 에디토리얼 타이틀 / 말씀 오버레이 (위치·크기·자막바·로고모드 실시간 튜닝) */}
      {!tn.cleanTextOff && (tn.logoOnly || overlayTitle || overlaySubtitle) && (
        <div className={`absolute inset-0 z-[5] pointer-events-none flex flex-col items-center text-center px-6 ${posJustify}`}>
          <div
            style={
              tn.subtitleBar
                ? {
                    padding: compact ? '8px 14px' : '16px 28px',
                    borderRadius: '18px',
                    backgroundColor: isLightPal ? 'rgba(255,255,255,0.8)' : 'rgba(8,10,16,0.62)',
                    backdropFilter: 'blur(8px)'
                  }
                : undefined
            }
            className="max-w-[90%]"
          >
            {(tn.logoOnly ? 'HAESUNG WORSHIP' : overlayTitle) && (
              <div
                style={!compact && tn.fontSize ? { fontSize: `${tn.fontSize}px` } : undefined}
                className={`${compact ? 'text-[16px] sm:text-[20px]' : tn.fontSize ? '' : 'text-[26px] sm:text-[42px]'} font-bold tracking-tight whitespace-pre-line break-keep ${
                  isLightPal ? 'text-[#2D1E14]' : 'text-white/95 drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]'
                }`}
              >
                {tn.logoOnly ? 'HAESUNG WORSHIP' : overlayTitle}
              </div>
            )}
            {(tn.logoOnly ? 'LIVE BROADCAST & WORSHIP STUDIO' : overlaySubtitle) && (
              <div
                style={!compact && tn.subFontSize ? { fontSize: `${tn.subFontSize}px` } : undefined}
                className={`${compact ? 'text-[10.5px]' : tn.subFontSize ? '' : 'text-[14px] sm:text-[18px]'} mt-2 font-medium tracking-wide max-w-[760px] whitespace-pre-line break-keep ${
                  isLightPal ? 'text-[#573A26]' : 'text-white/82 drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]'
                }`}
              >
                {tn.logoOnly ? 'LIVE BROADCAST & WORSHIP STUDIO' : overlaySubtitle}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 암전(BLACKOUT) / 빛 FLASH 긴급 송출 FX */}
      {tn.blackout && <div className="absolute inset-0 z-[25] bg-black transition-opacity duration-200 pointer-events-none" />}
      {tn.whiteFlash && <div className="absolute inset-0 z-[26] bg-white/90 transition-opacity duration-100 pointer-events-none" />}

      {/* 하단 미니멀 씬/팔레트 전환 바 */}
      {!compact && !cleanProjection && typeof onChangeScene === 'function' && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-sb bg-black/55 backdrop-blur-md p-1 rounded-lg border border-white/10">
            {VJ_SCENES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onChangeScene(sc.id)}
                className={`h-6 px-2.5 rounded text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  resolvedScene === sc.id ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          {typeof onChangePalette === 'function' && (
            <div className="flex items-center gap-1.5 bg-black/55 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10">
              {Object.entries(VJ_PALETTES).map(([pid, info]) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onChangePalette(pid)}
                  title={info.label}
                  style={{ background: `linear-gradient(135deg, ${info.primary}, ${info.secondary})` }}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                    resolvedPalette === pid ? 'ring-2 ring-white scale-110' : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
