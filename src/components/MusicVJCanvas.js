// src/components/MusicVJCanvas.js
// 해성교회 뮤직 스튜디오 Pro v2.0 — 시네마틱 워십 & 에디토리얼 스테이지 VJ 캔버스
// - 구식 네온·무지개·사이버 그리드 전면 폐기 -> 실제 대형 예배당·영화 색보정 감성의 5대 시네마틱 룩:
//   1) light_leak: 아나모픽 텅스텐 필름 라이트 리크 + 35mm 미세 필름 그레인
//   2) cathedral_dust: 건축적 성전 볼류메트릭 빛줄기 + 미세 부유 먼지 입자
//   3) studio_horizon: 디터 람스 / Teenage Engineering 스타일 정밀 오실로스코프 지평선
//   4) amber_bokeh: 아웃포커싱 얕은 심도 시네마 광학 보케
//   5) liquid_ink: 저채도 안개·수묵 호흡 텍스처 (라이트/다크 콘셉트 자동 대응)
import React, { useEffect, useRef } from 'react';
import { Maximize2, Minimize2, Zap } from 'lucide-react';

export const VJ_SCENES = [
  { id: 'light_leak', label: '아나모픽 빛 번짐' },
  { id: 'cathedral_dust', label: '성전 볼류메트릭' },
  { id: 'studio_horizon', label: '미니멀 스튜디오 파형' },
  { id: 'amber_bokeh', label: '광학 필름 보케' },
  { id: 'liquid_ink', label: '모노크롬 수묵' }
];

export const VJ_PALETTES = {
  tungsten: { label: '텅스텐 골드', bg: ['#090807', '#18130D'], primary: '#E89B3C', secondary: '#C25E28', accent: '#F7E7CE' },
  slate: { label: '스튜디오 슬레이트', bg: ['#0A0C10', '#161A22'], primary: '#94A3B8', secondary: '#475569', accent: '#F1F5F9' },
  sage: { label: '웜 세이지', bg: ['#090D0B', '#141D18'], primary: '#84A98C', secondary: '#52796F', accent: '#EAEFE9' },
  terracotta: { label: '테라코타 필드', bg: ['#120B09', '#241510'], primary: '#E07A5F', secondary: '#F2CC8F', accent: '#FAF3E8' },
  monochrome: { label: '필름 모노크롬', bg: ['#080809', '#141518'], primary: '#D4D4D8', secondary: '#71717A', accent: '#FAFAFA' }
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
    img.data[i + 3] = 14; // 아주 은은한 35mm 필름 그레인
  }
  gctx.putImageData(img, 0, 0);
  return c;
}

export default function MusicVJCanvas({
  engineRef,
  scene = 'light_leak',
  paletteId = 'tungsten',
  reactivity = 1.0,
  flashNonce = 0,
  overlayTitle = '',
  overlaySubtitle = '',
  activeChordLabel = '',
  bpm = 74,
  isPlaying = false,
  isFullscreen = false,
  onToggleFullscreen,
  onTriggerFlash,
  onChangeScene,
  onChangePalette,
  compact = false
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const grainRef = useRef(null);
  const pulseRef = useRef(0);
  const bokehRef = useRef([]);
  const dustRef = useRef([]);

  useEffect(() => {
    if (flashNonce > 0) pulseRef.current = 1.0;
  }, [flashNonce]);

  useEffect(() => {
    if (typeof document !== 'undefined' && !grainRef.current) {
      grainRef.current = createGrainPatternCanvas();
    }
    bokehRef.current = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.045 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.00055,
      vy: -(0.0002 + Math.random() * 0.00075),
      phase: i * 0.7 + Math.random() * 2,
      layer: i % 3
    }));
    dustRef.current = Array.from({ length: 44 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.0,
      vx: (Math.random() - 0.5) * 0.0006,
      vy: -(0.00025 + Math.random() * 0.0009),
      phase: Math.random() * Math.PI * 2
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
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(160, Math.round(rect.height * dpr));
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
      const pal = VJ_PALETTES[paletteId] || VJ_PALETTES.tungsten;
      const audio = engineRef?.current?.getAnalyserData?.() || { freq: null, time: null, bass: 0, mid: 0, treble: 0, rms: 0 };

      const mult = Math.max(0.4, Math.min(2.0, reactivity));
      smoothBass += (Math.min(1, audio.bass * mult) - smoothBass) * 0.14;
      smoothMid += (Math.min(1, audio.mid * mult) - smoothMid) * 0.14;
      smoothRms += (Math.min(1, audio.rms * mult) - smoothRms) * 0.16;
      tick += 0.009 + smoothBass * 0.012;

      // 1) 깊은 시네마틱 베이스 그라데이션
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, pal.bg[0]);
      bg.addColorStop(1, pal.bg[1]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2) 5대 고급 시네마틱 / 에디토리얼 씬
      if (scene === 'light_leak') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        const blobs = [
          { cx: W * (0.22 + Math.sin(tick * 0.55) * 0.14), cy: H * (0.32 + Math.cos(tick * 0.42) * 0.12), r: Math.max(W, H) * (0.48 + smoothBass * 0.18), col: pal.primary, a: 0.24 + smoothBass * 0.18 },
          { cx: W * (0.78 + Math.cos(tick * 0.48) * 0.12), cy: H * (0.64 + Math.sin(tick * 0.38) * 0.14), r: Math.max(W, H) * (0.52 + smoothMid * 0.14), col: pal.secondary, a: 0.22 + smoothMid * 0.16 },
          { cx: W * (0.5 + Math.sin(tick * 0.3) * 0.18), cy: H * 0.18, r: Math.max(W, H) * (0.36 + smoothRms * 0.15), col: pal.accent, a: 0.12 + smoothRms * 0.12 }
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

        // 아나모픽 수평 렌즈 플레어 스트릭
        const flareY = H * (0.48 + Math.sin(tick * 0.35) * 0.06);
        const fGrad = ctx.createLinearGradient(0, flareY, W, flareY);
        fGrad.addColorStop(0, 'transparent');
        fGrad.addColorStop(0.32, pal.primary + '55');
        fGrad.addColorStop(0.5, pal.accent + 'BB');
        fGrad.addColorStop(0.68, pal.primary + '55');
        fGrad.addColorStop(1, 'transparent');
        ctx.globalAlpha = 0.28 + smoothBass * 0.35;
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, flareY - (1 + smoothBass * 2.5), W, 2 + smoothBass * 5);
        ctx.restore();
      } else if (scene === 'cathedral_dust') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const rayCount = 7;
        for (let i = 0; i < rayCount; i++) {
          const ratio = i / (rayCount - 1) - 0.5;
          const sway = Math.sin(tick * 0.32 + i * 1.1) * W * 0.04;
          const topX = W * 0.5 + ratio * W * 0.42;
          const botX = W * 0.5 + ratio * W * 1.18 + sway;
          const rw = W * (0.045 + smoothMid * 0.03) * (i % 2 === 0 ? 1.2 : 0.8);

          const grad = ctx.createLinearGradient(topX, 0, botX, H);
          grad.addColorStop(0, pal.accent);
          grad.addColorStop(0.45, pal.primary + '66');
          grad.addColorStop(1, 'transparent');

          ctx.globalAlpha = 0.065 + smoothBass * 0.095;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(topX - rw * 0.3, 0);
          ctx.lineTo(topX + rw * 0.3, 0);
          ctx.lineTo(botX + rw, H);
          ctx.lineTo(botX - rw, H);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (scene === 'studio_horizon') {
        // 정밀 하드웨어 오실로스코프 & 미니멀 지평선 그리드 (Dieter Rams / TE 감성)
        ctx.strokeStyle = pal.secondary;
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1;
        for (let y = H * 0.2; y < H; y += H * 0.15) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        for (let x = W * 0.125; x < W; x += W * 0.125) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
          ctx.stroke();
        }

        // 미세 다층 웨이브 라인 3겹
        [0, 1, 2].forEach((layer) => {
          ctx.beginPath();
          const midY = H * (0.5 + (layer - 1) * 0.08);
          const pts = 96;
          for (let i = 0; i <= pts; i++) {
            const x = (i / pts) * W;
            const tSample = audio.time ? (audio.time[Math.floor((i / pts) * audio.time.length)] - 128) / 128 : 0;
            const env = Math.sin((i / pts) * Math.PI);
            const y =
              midY +
              tSample * H * (0.28 - layer * 0.06) * mult * env +
              Math.sin(i * 0.09 + tick * (1.1 + layer * 0.3)) * (5 + smoothBass * 12) * env;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.globalAlpha = layer === 1 ? 0.85 : 0.28;
          ctx.strokeStyle = layer === 1 ? pal.primary : pal.accent;
          ctx.lineWidth = layer === 1 ? 1.8 : 1;
          ctx.stroke();
        });

        // 하단 절제된 48-바 스펙트럼 눈금
        const bars = 48;
        const barW = (W * 0.72) / bars;
        const startX = W * 0.14;
        for (let i = 0; i < bars; i++) {
          const val = audio.freq ? audio.freq[Math.floor((i / bars) * 110)] / 255 : 0.04;
          const bh = Math.max(2, val * H * 0.14 * mult);
          ctx.globalAlpha = 0.22 + val * 0.55;
          ctx.fillStyle = i % 8 === 0 ? pal.primary : pal.accent;
          ctx.fillRect(startX + i * barW + 1, H - 22 - bh, Math.max(1.5, barW - 3), bh);
        }
        ctx.globalAlpha = 1;
      } else if (scene === 'amber_bokeh') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        bokehRef.current.forEach((bk) => {
          bk.x += bk.vx * (1 + smoothMid * 1.4);
          bk.y += bk.vy * (1 + smoothBass * 2.2);
          if (bk.y < -0.2) { bk.y = 1.2; bk.x = Math.random(); }
          if (bk.x < -0.2) bk.x = 1.2;
          if (bk.x > 1.2) bk.x = -0.2;

          const px = bk.x * W;
          const py = bk.y * H;
          const rad = Math.min(W, H) * bk.r * (0.9 + smoothBass * 0.28);
          const col = bk.layer === 0 ? pal.primary : bk.layer === 1 ? pal.secondary : pal.accent;
          const g = ctx.createRadialGradient(px, py, rad * 0.12, px, py, rad);
          g.addColorStop(0, col + '22');
          g.addColorStop(0.75, col + '3A');
          g.addColorStop(0.92, col + '18');
          g.addColorStop(1, 'transparent');

          ctx.globalAlpha = 0.25 + Math.abs(Math.sin(tick * 0.6 + bk.phase)) * 0.35 + smoothMid * 0.15;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (scene === 'liquid_ink') {
        // 깊은 수묵·안개 등고선 호흡
        for (let r = 0; r < 6; r++) {
          ctx.beginPath();
          const cx = W * (0.5 + Math.sin(tick * 0.25 + r) * 0.08);
          const cy = H * (0.5 + Math.cos(tick * 0.22 + r * 1.3) * 0.06);
          const baseR = Math.min(W, H) * (0.14 + r * 0.11 + smoothBass * 0.07);
          const segs = 64;
          for (let i = 0; i <= segs; i++) {
            const ang = (i / segs) * Math.PI * 2;
            const deform =
              Math.sin(ang * 3 + tick * 0.7 + r) * (12 + smoothMid * 26) +
              Math.cos(ang * 5 - tick * 0.5) * (6 + smoothBass * 16);
            const x = cx + Math.cos(ang) * (baseR + deform);
            const y = cy + Math.sin(ang) * (baseR * 0.68 + deform * 0.7);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.globalAlpha = 0.08 + (5 - r) * 0.025 + smoothRms * 0.06;
          ctx.fillStyle = r % 2 === 0 ? pal.primary : pal.secondary;
          ctx.fill();
          ctx.globalAlpha = 0.24;
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // 3) 아주 미세한 부유 대기 입자 (light_leak, cathedral_dust, liquid_ink)
      if (scene !== 'studio_horizon') {
        dustRef.current.forEach((d) => {
          d.x += d.vx * (1 + smoothMid * 1.6);
          d.y += d.vy * (1 + smoothBass * 2.6);
          if (d.y < -0.05) { d.y = 1.05; d.x = Math.random(); }
          if (d.x < -0.05) d.x = 1.05;
          if (d.x > 1.05) d.x = -0.05;
          ctx.globalAlpha = 0.12 + Math.abs(Math.sin(tick * 1.2 + d.phase)) * 0.28;
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 4) 시네마틱 비네팅 + 35mm 필름 그레인 텍스처
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vig.addColorStop(0, 'transparent');
      vig.addColorStop(1, 'rgba(0,0,0,0.58)');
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

      // 5) 절제된 시네마틱 브레스 플래시 (눈부신 원색 번쩍임 대신 따뜻한 텅스텐 글로우)
      if (pulseRef.current > 0.01) {
        ctx.globalAlpha = pulseRef.current * 0.22;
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
  }, [engineRef, scene, paletteId, reactivity]);

  return (
    <div ref={wrapRef} className="relative w-full h-full min-h-[190px] rounded-xl overflow-hidden border border-black/25 bg-[#09090B] select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* 상단 절제된 스튜디오 텔레메트리 오버레이 */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="px-2 py-0.5 rounded bg-black/55 border border-white/10 text-[10px] font-mono tracking-wider text-zinc-200 inline-flex items-center gap-1.5 backdrop-blur-md">
            <span className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
            STAGE · {bpm} BPM
          </span>
          {activeChordLabel && (
            <span className="px-2 py-0.5 rounded bg-black/55 border border-white/10 text-[10.5px] font-mono font-bold text-amber-300 backdrop-blur-md">
              {activeChordLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {typeof onTriggerFlash === 'function' && (
            <button
              type="button"
              onClick={onTriggerFlash}
              className="h-6 px-2 rounded bg-black/55 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md"
              title="은은한 빛 번짐 펄스"
            >
              <Zap className="w-3 h-3 text-amber-300" /> PULSE
            </button>
          )}
          {typeof onToggleFullscreen === 'function' && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="h-6 px-2 rounded bg-black/55 hover:bg-white/15 border border-white/15 text-[10px] font-mono font-bold text-zinc-200 inline-flex items-center gap-1 cursor-pointer backdrop-blur-md"
              title="전체화면 송출"
            >
              {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              <span className="hidden sm:inline">{isFullscreen ? 'EXIT' : 'FULL'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 중앙 에디토리얼 타이틀 / 말씀 오버레이 */}
      {(overlayTitle || overlaySubtitle) && (
        <div className="absolute inset-0 z-[5] pointer-events-none flex flex-col items-center justify-center text-center px-6">
          {overlayTitle && (
            <div className={`${compact ? 'text-[16px] sm:text-[20px]' : 'text-[26px] sm:text-[42px]'} font-bold text-white/95 tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] whitespace-pre-line break-keep`}>
              {overlayTitle}
            </div>
          )}
          {overlaySubtitle && (
            <div className={`${compact ? 'text-[10.5px]' : 'text-[14px] sm:text-[18px]'} mt-2 font-medium text-white/75 tracking-wide drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] max-w-[740px] break-keep`}>
              {overlaySubtitle}
            </div>
          )}
        </div>
      )}

      {/* 하단 미니멀 씬/팔레트 전환 바 */}
      {!compact && typeof onChangeScene === 'function' && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-sb bg-black/55 backdrop-blur-md p-1 rounded-lg border border-white/10">
            {VJ_SCENES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => onChangeScene(sc.id)}
                className={`h-6 px-2.5 rounded text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  scene === sc.id ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:bg-white/10'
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
                    paletteId === pid ? 'ring-2 ring-white scale-110' : 'opacity-65 hover:opacity-100'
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
