// src/components/WorshipVjCanvas.js
// 해성 프로 VJ 60fps 실시간 튜닝 셰이더 캔버스 v8.0
// - 8종 프로시저럴 60fps 비주얼 + 오디오 FFT(킥/저음/고음) 실시간 반응
// - 속도·밀도·반응민감도·광량·블러·비네팅·휴시프트·밝기 실시간 튜닝
// - 업로드 영상/이미지/유튜브 배경 레이어 블렌딩 + 암전/화이트플래시/유치부 별빛폭죽 FX + 자막 타이포그래피
import React, { useEffect, useRef } from 'react';

export const VJ_SCENES = [
  { id: 'rays', label: '성전 빛줄기', desc: '예배당 천창에서 쏟아지는 따뜻한 광선' },
  { id: 'aurora', label: '실크 오로라', desc: '부드럽게 흐르는 다중 실크 웨이브' },
  { id: 'stained', label: '스테인드글라스', desc: '프리즘 다이아몬드 유리 굴절 패턴' },
  { id: 'nebula', label: '성운·3D별빛', desc: '우주 공간 3D 워프 스타필드 & 성운' },
  { id: 'water', label: '수면 굴절광', desc: '잔잔한 물결 위 반짝이는 코스틱 라이트' },
  { id: 'halo', label: '헤일로 링', desc: '비트 반응형 동심원 빛의 파동' },
  { id: 'flare', label: '아나모픽 플레어', desc: '시네마틱 수평 렌즈 플레어 & 광원' },
  { id: 'bokeh', label: '광학 보케', desc: '깊이감 있는 감성 보케 & 빛망울' }
];

export const VJ_PALETTES = [
  { id: 'gold', label: '성전 골드', c1: '#D97706', c2: '#FDE68A', bg: '#0E0B07' },
  { id: 'royal', label: '로열 블루', c1: '#2563EB', c2: '#7DD3FC', bg: '#070B16' },
  { id: 'rose', label: '은혜 로즈', c1: '#E11D48', c2: '#FBCFE8', bg: '#14080E' },
  { id: 'emerald', label: '새벽 에메랄드', c1: '#0D9488', c2: '#99F6E4', bg: '#061312' },
  { id: 'violet', label: '임재 바이올렛', c1: '#7C3AED', c2: '#DDD6FE', bg: '#0D0817' },
  { id: 'kids', label: '유치부 햇살', c1: '#F59E0B', c2: '#38BDF8', bg: '#FFFBF0', isLight: true }
];

export const DEFAULT_VJ_CONFIG = {
  sceneId: 'rays',
  paletteId: 'gold',
  customColors: false,
  color1: '#D97706',
  color2: '#FDE68A',
  speed: 1.0,       // 0.1 ~ 3.0
  density: 1.0,     // 0.3 ~ 2.2
  react: 0.85,      // 0 ~ 1.8
  glow: 0.75,       // 0 ~ 1.5
  blur: 0,          // 0 ~ 16 px
  vignette: 0.45,   // 0 ~ 0.9
  hue: 0,           // -180 ~ 180
  dimmer: 1.0,      // 0.1 ~ 1.0
  kickPulse: true,
  // FX & 송출 상태
  blackout: false,
  whiteFlash: false,
  logoOnly: false,
  cleanBgOnly: false,
  starBurstSeed: 0,
  // 배경 미디어 레이어
  bgMediaType: 'none', // 'none' | 'image' | 'video' | 'youtube'
  bgMediaSrc: '',
  bgMediaOpacity: 0.55,
  // 자막 / 타이포그래피
  title: 'HAESUNG WORSHIP',
  subtitle: '여호와께 감사하라 그는 선하시며 그 인자하심이 영원함이로다',
  fontSize: 44,
  subFontSize: 22,
  posY: 'center', // 'top' | 'center' | 'bottom'
  subtitleBar: false,
  subtitleBarOpacity: 55,
  kidsMode: false,
  showHud: true
};

function hexToRgb(hex) {
  const h = String(hex || '#D97706').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export default function WorshipVjCanvas({
  config = DEFAULT_VJ_CONFIG,
  getAudioMetrics,
  bpm = 72,
  currentKey = 'G',
  currentChord = '',
  isCleanOutput = false,
  className = ''
}) {
  const canvasRef = useRef(null);
  const cfgRef = useRef(config);
  cfgRef.current = { ...DEFAULT_VJ_CONFIG, ...config };
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const burstRef = useRef([]);
  const lastBurstSeedRef = useRef(config.starBurstSeed || 0);

  // 유치부 별빛 폭죽 FX 트리거
  useEffect(() => {
    const seed = config.starBurstSeed || 0;
    if (seed > 0 && seed !== lastBurstSeedRef.current) {
      lastBurstSeedRef.current = seed;
      const parts = [];
      for (let i = 0; i < 42; i++) {
        const ang = (Math.PI * 2 * i) / 42 + Math.random() * 0.2;
        const spd = 2.2 + Math.random() * 6.5;
        parts.push({
          x: 0.5,
          y: 0.5,
          vx: Math.cos(ang) * spd * 0.004,
          vy: Math.sin(ang) * spd * 0.004 - 0.003,
          size: 4 + Math.random() * 8,
          life: 1.0,
          hue: Math.floor(Math.random() * 360)
        });
      }
      burstRef.current = [...burstRef.current.slice(-40), ...parts];
    }
  }, [config.starBurstSeed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let t = 0;
    let lastTs = performance.now();

    // 고정 별빛 시드
    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: ((i * 73.13) % 100) / 100 - 0.5,
      y: ((i * 41.79) % 100) / 100 - 0.5,
      z: ((i * 19.37) % 100) / 100 + 0.05,
      r: 0.7 + (i % 5) * 0.45
    }));

    const render = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const c = cfgRef.current;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.min(1280, Math.round(rect.width)));
      const targetH = Math.max(180, Math.min(720, Math.round(rect.height)));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const W = canvas.width;
      const H = canvas.height;

      const audio = typeof getAudioMetrics === 'function'
        ? getAudioMetrics()
        : { rms: 0, bass: 0, mid: 0, high: 0, kick: 0 };

      const beatPhase = ((now / 1000) * (bpmRef.current / 60)) % 1;
      const synthPulse = Math.pow(1 - beatPhase, 3) * 0.25;
      const reactAmt = Number(c.react) || 0;
      const kick = (c.kickPulse ? Math.max(audio.kick, audio.bass) : audio.rms) * reactAmt + synthPulse * reactAmt * 0.4;
      const energy = Math.min(1.6, audio.rms * reactAmt + 0.15);

      t += dt * (Number(c.speed) || 1) * (1 + kick * 0.45);

      const pal = VJ_PALETTES.find((p) => p.id === c.paletteId) || VJ_PALETTES[0];
      const col1Hex = c.customColors ? c.color1 : pal.c1;
      const col2Hex = c.customColors ? c.color2 : pal.c2;
      const [r1, g1, b1] = hexToRgb(col1Hex);
      const [r2, g2, b2] = hexToRgb(col2Hex);
      const density = Math.max(0.3, Math.min(2.2, Number(c.density) || 1));
      const glow = Math.max(0, Math.min(1.5, Number(c.glow) || 0.75));

      // 배경 클리어 (미디어 레이어가 있으면 반투명)
      ctx.globalCompositeOperation = 'source-over';
      if (c.bgMediaType !== 'none' && c.bgMediaSrc) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = pal.isLight ? 'rgba(255,251,240,0.32)' : 'rgba(8,9,13,0.42)';
        ctx.fillRect(0, 0, W, H);
      } else {
        const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.25, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
        if (pal.isLight || c.kidsMode) {
          bgGrad.addColorStop(0, '#FFFDF5');
          bgGrad.addColorStop(0.55, `rgba(${r2}, ${g2}, ${b2}, 0.28)`);
          bgGrad.addColorStop(1, `rgba(${r1}, ${g1}, ${b1}, 0.16)`);
        } else {
          bgGrad.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${0.22 + kick * 0.16})`);
          bgGrad.addColorStop(0.6, pal.bg || '#0B0C10');
          bgGrad.addColorStop(1, '#040507');
        }
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.save();
      ctx.globalCompositeOperation = pal.isLight || c.kidsMode ? 'source-over' : 'lighter';

      // 8종 프로시저럴 VJ 셰이더
      if (c.sceneId === 'rays') {
        const rayCount = Math.round(11 * density);
        for (let i = 0; i < rayCount; i++) {
          const frac = (i + 0.5) / rayCount;
          const sway = Math.sin(t * 0.6 + i * 0.9) * 0.08;
          const topX = W * (0.15 + frac * 0.7 + sway * 0.4);
          const botX = W * (-0.15 + frac * 1.3 + sway * 1.4);
          const spread = (W / rayCount) * (0.48 + kick * 0.35);
          const g = ctx.createLinearGradient(topX, 0, botX, H);
          const alpha = (0.07 + Math.sin(t * 1.1 + i) * 0.03 + kick * 0.09) * glow;
          g.addColorStop(0, `rgba(${r2}, ${g2}, ${b2}, ${Math.min(0.55, alpha * 1.8)})`);
          g.addColorStop(0.55, `rgba(${r1}, ${g1}, ${b1}, ${Math.min(0.42, alpha)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(topX - spread * 0.28, -10);
          ctx.lineTo(topX + spread * 0.28, -10);
          ctx.lineTo(botX + spread, H + 10);
          ctx.lineTo(botX - spread, H + 10);
          ctx.closePath();
          ctx.fill();
        }
      } else if (c.sceneId === 'aurora') {
        const layers = Math.max(3, Math.round(5 * density));
        for (let l = 0; l < layers; l++) {
          ctx.beginPath();
          const baseY = H * (0.28 + (l / layers) * 0.48);
          ctx.moveTo(0, H);
          for (let x = 0; x <= W; x += 24) {
            const nx = x / W;
            const wave =
              Math.sin(nx * 4.5 + t * (0.7 + l * 0.14) + l) * (36 + kick * 42) +
              Math.cos(nx * 9.0 - t * 0.5 + l * 2) * (16 + audio.mid * 35);
            ctx.lineTo(x, baseY + wave);
          }
          ctx.lineTo(W, H);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, baseY - 80, 0, H);
          const alpha = (0.12 + kick * 0.1) * glow;
          g.addColorStop(0, `rgba(${l % 2 === 0 ? r1 : r2}, ${l % 2 === 0 ? g1 : g2}, ${l % 2 === 0 ? b1 : b2}, ${Math.min(0.5, alpha)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fill();
        }
      } else if (c.sceneId === 'stained') {
        const cols = Math.max(4, Math.round(8 * density));
        const rows = Math.max(3, Math.round(5 * density));
        const cw = W / cols;
        const ch = H / rows;
        for (let r = 0; r <= rows; r++) {
          for (let col = 0; col <= cols; col++) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 1.2 + col * 0.8 + r * 1.1);
            const alpha = (0.06 + pulse * 0.14 + kick * 0.12) * glow;
            const use2 = (r + col) % 2 === 0;
            ctx.fillStyle = `rgba(${use2 ? r2 : r1}, ${use2 ? g2 : g1}, ${use2 ? b2 : b1}, ${Math.min(0.45, alpha)})`;
            const cx = col * cw;
            const cy = r * ch;
            ctx.beginPath();
            ctx.moveTo(cx, cy - ch * 0.52);
            ctx.lineTo(cx + cw * 0.52, cy);
            ctx.lineTo(cx, cy + ch * 0.52);
            ctx.lineTo(cx - cw * 0.52, cy);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else if (c.sceneId === 'nebula') {
        const count = Math.min(stars.length, Math.round(90 * density));
        for (let i = 0; i < count; i++) {
          const st = stars[i];
          st.z -= dt * (0.22 + kick * 0.45) * (Number(c.speed) || 1);
          if (st.z <= 0.02) st.z = 1.0;
          const px = W * 0.5 + (st.x / st.z) * W * 0.45;
          const py = H * 0.5 + (st.y / st.z) * H * 0.45;
          const rad = Math.max(0.8, (1 - st.z) * st.r * (2.6 + kick * 2.2));
          ctx.fillStyle = `rgba(${i % 3 === 0 ? r2 : 255}, ${i % 3 === 0 ? g2 : 255}, ${i % 3 === 0 ? b2 : 255}, ${Math.min(0.95, (1 - st.z) * glow)})`;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        const neb = ctx.createRadialGradient(W * (0.5 + Math.sin(t * 0.3) * 0.15), H * 0.5, 20, W * 0.5, H * 0.5, W * 0.5);
        neb.addColorStop(0, `rgba(${r1}, ${g1}, ${b1}, ${0.26 * glow})`);
        neb.addColorStop(0.5, `rgba(${r2}, ${g2}, ${b2}, ${0.1 * glow})`);
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, W, H);
      } else if (c.sceneId === 'water') {
        const lines = Math.max(8, Math.round(16 * density));
        for (let i = 0; i < lines; i++) {
          const y0 = (i / lines) * H;
          ctx.strokeStyle = `rgba(${i % 2 === 0 ? r2 : r1}, ${i % 2 === 0 ? g2 : g1}, ${i % 2 === 0 ? b2 : b1}, ${Math.min(0.55, (0.14 + kick * 0.14) * glow)})`;
          ctx.lineWidth = 1.5 + (i % 3) + kick * 2.2;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 20) {
            const dy = Math.sin(x * 0.015 + t * 1.4 + i * 0.7) * (10 + kick * 18) + Math.cos(x * 0.03 - t + i) * 6;
            if (x === 0) ctx.moveTo(x, y0 + dy);
            else ctx.lineTo(x, y0 + dy);
          }
          ctx.stroke();
        }
      } else if (c.sceneId === 'halo') {
        const rings = Math.max(4, Math.round(7 * density));
        const maxR = Math.min(W, H) * 0.62;
        for (let i = 0; i < rings; i++) {
          const phase = ((t * 0.28 + i / rings) % 1);
          const rad = phase * maxR * (1 + kick * 0.25);
          const alpha = Math.sin(phase * Math.PI) * (0.34 + kick * 0.22) * glow;
          ctx.strokeStyle = `rgba(${i % 2 === 0 ? r2 : r1}, ${i % 2 === 0 ? g2 : g1}, ${i % 2 === 0 ? b2 : b1}, ${Math.min(0.75, alpha)})`;
          ctx.lineWidth = 2 + (1 - phase) * 8 * (1 + kick * 0.6);
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.5, Math.max(4, rad), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (c.sceneId === 'flare') {
        const cy = H * (0.48 + Math.sin(t * 0.5) * 0.06);
        const cx = W * (0.5 + Math.cos(t * 0.35) * 0.22);
        const streak = ctx.createLinearGradient(0, cy, W, cy);
        streak.addColorStop(0, 'rgba(0,0,0,0)');
        streak.addColorStop(0.5, `rgba(${r2}, ${g2}, ${b2}, ${Math.min(0.85, (0.42 + kick * 0.35) * glow)})`);
        streak.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = streak;
        ctx.fillRect(0, cy - (6 + kick * 12), W, 12 + kick * 24);

        const orbs = Math.max(4, Math.round(7 * density));
        for (let i = 0; i < orbs; i++) {
          const f = (i - orbs / 2) * 0.24;
          const ox = cx + (W * 0.5 - cx) * f * 2.2;
          const oy = cy + (H * 0.5 - cy) * f * 2.2;
          const rad = (18 + (i % 3) * 26) * (1 + kick * 0.3);
          const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, rad);
          og.addColorStop(0, `rgba(${r2}, ${g2}, ${b2}, ${0.35 * glow})`);
          og.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(ox, oy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 광학 보케
        const count = Math.max(12, Math.round(28 * density));
        for (let i = 0; i < count; i++) {
          const px = ((Math.sin(t * 0.25 + i * 1.7) * 0.5 + 0.5) * 1.15 - 0.075) * W;
          const py = ((Math.cos(t * 0.22 + i * 2.3) * 0.5 + 0.5) * 1.15 - 0.075) * H;
          const rad = (14 + (i % 6) * 12) * (1 + kick * 0.32);
          const use2 = i % 2 === 0;
          const g = ctx.createRadialGradient(px, py, rad * 0.1, px, py, rad);
          g.addColorStop(0, `rgba(${use2 ? r2 : r1}, ${use2 ? g2 : g1}, ${use2 ? b2 : b1}, ${Math.min(0.6, (0.24 + energy * 0.16) * glow)})`);
          g.addColorStop(0.75, `rgba(${use2 ? r2 : r1}, ${use2 ? g2 : g1}, ${use2 ? b2 : b1}, ${0.08 * glow})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 유치부 별빛 폭죽 파티클 렌더링
      if (burstRef.current.length > 0) {
        burstRef.current = burstRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.00018;
          p.life -= dt * 0.65;
          if (p.life <= 0) return false;
          ctx.fillStyle = `hsla(${p.hue}, 95%, 68%, ${p.life})`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, p.size * p.life, 0, Math.PI * 2);
          ctx.fill();
          return true;
        });
      }

      ctx.restore();

      // 비네팅 오버레이
      if (c.vignette > 0.02 && !pal.isLight && !c.kidsMode) {
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, Number(c.vignette))})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [getAudioMetrics]);

  const c = { ...DEFAULT_VJ_CONFIG, ...config };
  const isLightTheme = c.kidsMode || c.paletteId === 'kids';
  const posCls = c.posY === 'top' ? 'justify-start pt-[9%]' : c.posY === 'bottom' ? 'justify-end pb-[10%]' : 'justify-center';

  const ytEmbedId = (() => {
    if (c.bgMediaType !== 'youtube' || !c.bgMediaSrc) return '';
    const m = String(c.bgMediaSrc).match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  })();

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${isLightTheme ? 'bg-[#FFFBF0]' : 'bg-black'} ${className}`}
      style={{
        filter: `hue-rotate(${c.hue || 0}deg) brightness(${Math.max(0.1, Number(c.dimmer) || 1)})`
      }}
    >
      {/* 배경 미디어 레이어 (업로드 영상 / 사진 / 유튜브 영상 배경) */}
      {c.bgMediaType === 'image' && c.bgMediaSrc && (
        <img
          src={c.bgMediaSrc}
          alt="VJ Background"
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: c.bgMediaOpacity ?? 0.65, filter: c.blur ? `blur(${c.blur}px)` : undefined }}
        />
      )}
      {c.bgMediaType === 'video' && c.bgMediaSrc && (
        <video
          src={c.bgMediaSrc}
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{ opacity: c.bgMediaOpacity ?? 0.65, filter: c.blur ? `blur(${c.blur}px)` : undefined }}
        />
      )}
      {c.bgMediaType === 'youtube' && ytEmbedId && (
        <iframe
          title="VJ YouTube BG"
          src={`https://www.youtube-nocookie.com/embed/${ytEmbedId}?autoplay=1&mute=1&loop=1&playlist=${ytEmbedId}&controls=0&modestbranding=1&rel=0`}
          className="absolute inset-0 w-full h-full pointer-events-none scale-[1.18]"
          style={{ opacity: c.bgMediaOpacity ?? 0.6 }}
          allow="autoplay; encrypted-media"
        />
      )}

      {/* 60fps 프로시저럴 VJ 셰이더 캔버스 */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ filter: c.blur ? `blur(${c.blur}px)` : undefined }}
      />

      {/* 좌측 상단 LED 상태 HUD (클린 송출 시 자동 숨김) */}
      {!isCleanOutput && c.showHud && (
        <div className="absolute top-3 left-3 z-20 flex items-center gap-2 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-[10.5px] font-mono text-white/90">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>LED WALL · {bpm} BPM · KEY {currentKey}</span>
          {currentChord && <span className="px-1.5 py-0.2 rounded bg-amber-500/25 text-amber-300 font-bold">{currentChord}</span>}
        </div>
      )}

      {/* 자막 / 가사 타이포그래피 오버레이 */}
      {!c.cleanBgOnly && (
        <div className={`absolute inset-0 z-10 flex flex-col items-center px-[7%] text-center pointer-events-none ${posCls}`}>
          {c.logoOnly ? (
            <div className="space-y-2">
              <div className={`font-black tracking-[0.2em] ${isLightTheme ? 'text-[#2D1E14]' : 'text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.75)]'}`} style={{ fontSize: `${Math.round((c.fontSize || 44) * 1.15)}px` }}>
                HAESUNG WORSHIP
              </div>
              <div className={`text-[13px] font-mono tracking-[0.35em] uppercase ${isLightTheme ? 'text-amber-700' : 'text-amber-300/90'}`}>
                LIVE BROADCAST &amp; WORSHIP STUDIO
              </div>
            </div>
          ) : (
            <div
              className="max-w-[92%] rounded-2xl transition-all duration-300"
              style={{
                padding: c.subtitleBar ? '18px 30px' : '0px',
                backgroundColor: c.subtitleBar
                  ? isLightTheme
                    ? `rgba(255,255,255,${(c.subtitleBarOpacity ?? 75) / 100})`
                    : `rgba(8,10,16,${(c.subtitleBarOpacity ?? 62) / 100})`
                  : 'transparent',
                backdropFilter: c.subtitleBar ? 'blur(10px)' : undefined
              }}
            >
              {c.title && (
                <div
                  className={`font-black tracking-tight leading-tight break-keep ${
                    isLightTheme ? 'text-[#2D1E14]' : 'text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)]'
                  }`}
                  style={{ fontSize: isCleanOutput ? `${(c.fontSize || 44) * 1.35}px` : `${c.fontSize || 44}px` }}
                >
                  {c.title}
                </div>
              )}
              {c.subtitle && (
                <div
                  className={`mt-2.5 font-semibold leading-relaxed whitespace-pre-line break-keep ${
                    isLightTheme ? 'text-[#573A26]' : 'text-white/92 drop-shadow-[0_3px_18px_rgba(0,0,0,0.85)]'
                  }`}
                  style={{ fontSize: isCleanOutput ? `${(c.subFontSize || 22) * 1.3}px` : `${c.subFontSize || 22}px` }}
                >
                  {c.subtitle}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 암전(BLACKOUT) / 화이트 플래시 FX */}
      {c.blackout && <div className="absolute inset-0 z-30 bg-black transition-opacity duration-300" />}
      {c.whiteFlash && <div className="absolute inset-0 z-30 bg-white/90 transition-opacity duration-150 pointer-events-none" />}
    </div>
  );
}
