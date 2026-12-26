// src/components/HaesungCinemaWorshipVjEngine.js
// 해성교회 4K 16:9 시네마 예배 모션 VJ 엔진 (AI 느낌 0% · 프로프리젠터/CMG급 무빙 배경 + 로컬 4K 영상/사진 업로드)
import React, { useEffect, useRef } from 'react';

export const CINEMA_WORSHIP_SCENES = [
  {
    id: 'sanctuary_dust',
    label: '성전 텅스텐 빛줄기',
    cat: '주일',
    desc: '따뜻한 창가 빛줄기와 천천히 떠다니는 금빛 먼지',
    preview: 'linear-gradient(135deg, #0D0B09 0%, #2C2117 45%, #5C4024 72%, #120E0B 100%)'
  },
  {
    id: 'candle_bokeh',
    label: '85mm 웜 보케',
    cat: '기도',
    desc: '시네마 렌즈 아웃포커싱 촛불 보케 · 기도회/묵상 최적화',
    preview: 'radial-gradient(circle at 30% 40%, #B87B3A 0%, #2B1B10 48%, #0A0807 100%)'
  },
  {
    id: 'velvet_aurora',
    label: '미드나잇 실크 웨이브',
    cat: '찬양',
    desc: '깊은 네이비·딥틸 벨벳 빛결이 찬양 호흡에 맞춰 유영',
    preview: 'linear-gradient(145deg, #070B12 0%, #102538 45%, #163C4A 75%, #080C14 100%)'
  },
  {
    id: 'ocean_horizon',
    label: '새벽 바다 수면광',
    cat: '묵상',
    desc: '잔잔한 새벽 수면 위 은은한 윤슬과 수평선 호흡',
    preview: 'linear-gradient(180deg, #0B1320 0%, #1B2C42 48%, #2F4858 62%, #0A1018 100%)'
  },
  {
    id: 'ember_rise',
    label: '은혜의 불씨 (Embers)',
    cat: '찬양',
    desc: '어두운 숯빛 안개 속 천천히 피어오르는 구리빛 불씨',
    preview: 'radial-gradient(circle at 50% 85%, #8F3E1B 0%, #28140E 48%, #0B0909 100%)'
  },
  {
    id: 'cloud_drift',
    label: '새벽 구름 · 안개',
    cat: '설교',
    desc: '자막 가독성 최우선 · 저채도 모노크롬 새벽 구름 흐름',
    preview: 'linear-gradient(155deg, #0E1218 0%, #1E2733 50%, #2E3A47 78%, #0C1015 100%)'
  },
  {
    id: 'rain_glass',
    label: '비 오는 창가 묵상',
    cat: '기도',
    desc: '어두운 창유리 위로 스치는 빗물 빛줄기와 부드러운 보케',
    preview: 'linear-gradient(165deg, #090D12 0%, #17212B 52%, #24313D 82%, #080B0F 100%)'
  },
  {
    id: 'arch_light',
    label: '성전 건축 자연광',
    cat: '주일',
    desc: '미니멀한 대각선 창문 그림자와 따뜻한 석회질 텍스처',
    preview: 'linear-gradient(125deg, #161412 0%, #2E2924 46%, #4A4036 62%, #13110F 100%)'
  }
];

function createParticles(count, seed = 1) {
  const arr = [];
  let s = seed * 9301 + 49297;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < count; i++) {
    arr.push({
      x: rnd(),
      y: rnd(),
      r: 0.4 + rnd() * 2.4,
      vx: (rnd() - 0.5) * 0.00018,
      vy: -0.00008 - rnd() * 0.00032,
      phase: rnd() * Math.PI * 2,
      alpha: 0.15 + rnd() * 0.55,
      hueShift: rnd()
    });
  }
  return arr;
}

export default function HaesungCinemaWorshipVjEngine({
  sceneId = 'sanctuary_dust',
  engineRef,
  reactivity = 0.65,
  flashNonce = 0,
  overlayTitle = '',
  overlaySubtitle = '',
  activeChordLabel = '',
  bpm = 72,
  aspectMode = '16:9', // '16:9' | 'fill'
  customMedia = null, // { type: 'video' | 'image', url: string, name: string }
  dimmer = 0.28, // 자막 가독성용 다크 비네팅 강도 (0..0.7)
  speed = 1.0 // 모션 속도 (0.3..2.0)
}) {
  const canvasRef = useRef(null);
  const particlesRef = useRef(createParticles(72, 42));
  const bokehRef = useRef(createParticles(26, 99));
  const flashRef = useRef(0);
  const prevFlashNonceRef = useRef(flashNonce);

  useEffect(() => {
    if (flashNonce !== prevFlashNonceRef.current) {
      prevFlashNonceRef.current = flashNonce;
      flashRef.current = 0.45;
    }
  }, [flashNonce]);

  useEffect(() => {
    if (customMedia?.url) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return undefined;

    let rafId = 0;
    let startTs = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      // 4K 모니터에서도 선명하되 GPU 과부하 없이 60fps 유지 (최대 내부폭 2560px)
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.min(2560, Math.max(640, Math.round(rect.width * dpr)));
      const targetH = Math.min(1440, Math.max(360, Math.round(rect.height * dpr)));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const draw = (now) => {
      const elapsed = ((now - startTs) / 1000) * Math.max(0.2, speed);
      const W = canvas.width;
      const H = canvas.height;

      // 오디오 엔진 실시간 에너지 연동 (과하지 않고 우아하게 호흡)
      let audioBass = 0;
      let audioRms = 0;
      try {
        const eng = engineRef?.current;
        if (eng && typeof eng.getAnalyserData === 'function') {
          const ad = eng.getAnalyserData();
          audioBass = (ad?.bass || 0) * reactivity;
          audioRms = (ad?.rms || 0) * reactivity;
        }
      } catch (_) {}

      const pulse = 1 + audioBass * 0.22 + audioRms * 0.12;
      flashRef.current *= 0.91;

      // 1) 씬별 시네마 베이스 & 무빙 볼류메트릭 레이어
      if (sceneId === 'sanctuary_dust') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#090706');
        bg.addColorStop(0.5, '#17110C');
        bg.addColorStop(1, '#0A0806');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // 대각선 성전 텅스텐 빛줄기 4줄 (천천히 숨쉬듯 이동)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 4; i++) {
          const sway = Math.sin(elapsed * 0.22 + i * 1.4) * W * 0.06;
          const xTop = W * (0.14 + i * 0.23) + sway;
          const beamW = W * (0.11 + (i % 2) * 0.05) * pulse;
          const g = ctx.createLinearGradient(xTop, 0, xTop + W * 0.24, H);
          g.addColorStop(0, `rgba(244, 192, 122, ${(0.18 + audioBass * 0.08).toFixed(3)})`);
          g.addColorStop(0.55, `rgba(214, 148, 82, ${(0.08 + audioRms * 0.05).toFixed(3)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(xTop - beamW * 0.4, 0);
          ctx.lineTo(xTop + beamW * 0.4, 0);
          ctx.lineTo(xTop + W * 0.28 + beamW, H);
          ctx.lineTo(xTop + W * 0.28 - beamW * 0.6, H);
          ctx.closePath();
          ctx.fill();
        }
        // 미세 먼지(Dust Motes)
        particlesRef.current.forEach((p) => {
          p.x = (p.x + p.vx * speed + 1) % 1;
          p.y = (p.y + p.vy * 0.6 * speed + 1) % 1;
          const tw = 0.45 + 0.55 * Math.sin(elapsed * 0.9 + p.phase);
          const rad = p.r * (W / 1280) * (1 + audioRms * 0.4);
          ctx.fillStyle = `rgba(255, 224, 178, ${(p.alpha * tw * 0.55).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, rad, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (sceneId === 'candle_bokeh') {
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.55, W * 0.05, W * 0.5, H * 0.5, W * 0.78);
        bg.addColorStop(0, '#22150C');
        bg.addColorStop(0.55, '#110B07');
        bg.addColorStop(1, '#070504');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        bokehRef.current.forEach((b, idx) => {
          b.x = (b.x + b.vx * 0.7 * speed + 1) % 1;
          b.y = (b.y + b.vy * 0.35 * speed + 1) % 1;
          const bx = b.x * W;
          const by = b.y * H;
          const br = (22 + b.r * 28) * (W / 1440) * pulse;
          const breathe = 0.55 + 0.45 * Math.sin(elapsed * 0.65 + b.phase);
          const warmCol = idx % 3 === 0 ? '255, 198, 120' : idx % 3 === 1 ? '234, 146, 78' : '252, 224, 176';
          const rg = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
          rg.addColorStop(0, `rgba(${warmCol}, ${(b.alpha * breathe * 0.24).toFixed(3)})`);
          rg.addColorStop(0.76, `rgba(${warmCol}, ${(b.alpha * breathe * 0.16).toFixed(3)})`);
          rg.addColorStop(0.92, `rgba(${warmCol}, ${(b.alpha * breathe * 0.26).toFixed(3)})`);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (sceneId === 'velvet_aurora') {
        ctx.fillStyle = '#060A11';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const ribbons = [
          { col: '26, 98, 132', yBase: 0.36, amp: 0.12, freq: 0.35 },
          { col: '44, 128, 134', yBase: 0.54, amp: 0.14, freq: 0.28 },
          { col: '84, 72, 132', yBase: 0.68, amp: 0.10, freq: 0.22 }
        ];
        ribbons.forEach((rb, ri) => {
          const cx = W * (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(elapsed * rb.freq + ri * 2.1)));
          const cy = H * (rb.yBase + Math.cos(elapsed * rb.freq * 0.8 + ri) * rb.amp);
          const rad = W * (0.48 + ri * 0.08) * pulse;
          const rg = ctx.createRadialGradient(cx, cy, rad * 0.05, cx, cy, rad);
          rg.addColorStop(0, `rgba(${rb.col}, ${(0.28 + audioRms * 0.12).toFixed(3)})`);
          rg.addColorStop(0.55, `rgba(${rb.col}, 0.08)`);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, W, H);
        });
        ctx.restore();
      } else if (sceneId === 'ocean_horizon') {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#070C16');
        sky.addColorStop(0.48, '#17283D');
        sky.addColorStop(0.52, '#2B445C');
        sky.addColorStop(0.58, '#101C2C');
        sky.addColorStop(1, '#060A11');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // 수평선 여명 빛
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.50, 10, W * 0.5, H * 0.50, W * 0.45 * pulse);
        glow.addColorStop(0, 'rgba(214, 228, 240, 0.22)');
        glow.addColorStop(0.5, 'rgba(118, 168, 198, 0.09)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // 잔잔한 수면 윤슬(Caustics shimmer)
        for (let i = 0; i < 36; i++) {
          const t = i / 36;
          const y = H * (0.52 + t * t * 0.46);
          const sw = W * (0.08 + t * 0.28) * (0.85 + 0.15 * Math.sin(elapsed * 1.1 + i));
          const sx = W * 0.5 + Math.sin(elapsed * 0.7 + i * 1.7) * W * 0.07 * t;
          ctx.fillStyle = `rgba(218, 234, 248, ${(0.045 + (1 - t) * 0.075).toFixed(3)})`;
          ctx.fillRect(sx - sw * 0.5, y, sw, Math.max(1.2, (H / 720) * (1.2 + t * 2.2)));
        }
        ctx.restore();
      } else if (sceneId === 'ember_rise') {
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.95, 20, W * 0.5, H * 0.7, W * 0.75);
        bg.addColorStop(0, '#3D1A0E');
        bg.addColorStop(0.45, '#190D0A');
        bg.addColorStop(1, '#080708');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        particlesRef.current.forEach((p) => {
          p.y = (p.y + p.vy * 1.35 * speed + 1) % 1;
          p.x = (p.x + Math.sin(elapsed * 0.8 + p.phase) * 0.00025 + 1) % 1;
          const rad = p.r * (W / 1150) * (0.8 + audioBass * 0.6);
          const glow = ctx.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, rad * 4.5);
          glow.addColorStop(0, `rgba(255, 214, 150, ${(p.alpha * 0.9).toFixed(3)})`);
          glow.addColorStop(0.35, `rgba(234, 118, 52, ${(p.alpha * 0.45).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x * W, p.y * H, rad * 4.5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else if (sceneId === 'rain_glass') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#090D14');
        bg.addColorStop(0.55, '#151E28');
        bg.addColorStop(1, '#0A0E14');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        // 뒤쪽 은은한 실내 보케
        bokehRef.current.slice(0, 10).forEach((b) => {
          const br = (40 + b.r * 38) * (W / 1440);
          const rg = ctx.createRadialGradient(b.x * W, b.y * H, 4, b.x * W, b.y * H, br);
          rg.addColorStop(0, 'rgba(218, 186, 146, 0.11)');
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(b.x * W, b.y * H, br, 0, Math.PI * 2);
          ctx.fill();
        });
        // 창문 위 천천히 흐르는 빗방울 빛줄기
        ctx.strokeStyle = 'rgba(196, 216, 232, 0.16)';
        ctx.lineWidth = Math.max(1, W / 1280);
        particlesRef.current.forEach((p) => {
          p.y = (p.y - p.vy * 2.1 * speed + 1) % 1;
          const x = p.x * W;
          const y = p.y * H;
          const len = (14 + p.r * 18) * (H / 720);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - len * 0.08, y + len);
          ctx.stroke();
        });
        ctx.restore();
      } else if (sceneId === 'arch_light') {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#141210');
        bg.addColorStop(0.5, '#221E1A');
        bg.addColorStop(1, '#100E0C');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // 미니멀한 성전 아치형 창문 그림자 빛
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const shift = Math.sin(elapsed * 0.15) * W * 0.03;
        const g = ctx.createLinearGradient(W * 0.15 + shift, H * 0.05, W * 0.78 + shift, H * 0.95);
        g.addColorStop(0, `rgba(248, 228, 196, ${(0.22 + audioRms * 0.06).toFixed(3)})`);
        g.addColorStop(0.55, 'rgba(208, 178, 142, 0.09)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(W * 0.22 + shift, 0);
        ctx.lineTo(W * 0.56 + shift, 0);
        ctx.lineTo(W * 0.88 + shift, H);
        ctx.lineTo(W * 0.42 + shift, H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // cloud_drift (자막 가독성 최우선 모노크롬 새벽 구름)
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0B0F16');
        bg.addColorStop(0.5, '#171F2B');
        bg.addColorStop(1, '#0D1118');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < 6; i++) {
          const cx = ((elapsed * (0.018 + i * 0.004) + i * 0.21) % 1.4 - 0.2) * W;
          const cy = H * (0.22 + (i % 3) * 0.26);
          const rx = W * (0.34 + (i % 2) * 0.12);
          const rg = ctx.createRadialGradient(cx, cy, 10, cx, cy, rx);
          rg.addColorStop(0, 'rgba(182, 198, 218, 0.11)');
          rg.addColorStop(0.6, 'rgba(130, 148, 172, 0.04)');
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
      }

      // 2) 플래시 임팩트 & 예배 자막 가독성 보장 시네마 비네팅
      if (flashRef.current > 0.01) {
        ctx.fillStyle = `rgba(255, 240, 215, ${(flashRef.current * 0.25).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }

      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.22, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, `rgba(0, 0, 0, ${(dimmer * 0.25).toFixed(3)})`);
      vig.addColorStop(1, `rgba(0, 0, 0, ${(Math.min(0.82, dimmer + 0.36)).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [sceneId, engineRef, reactivity, dimmer, speed, customMedia]);

  return (
    <div className="w-full h-full bg-[#050608] flex items-center justify-center overflow-hidden relative select-none">
      {/* 16:9 능동형 방송 비율 락 또는 전체 채움 */}
      <div
        className={`relative overflow-hidden bg-black ${
          aspectMode === '16:9'
            ? 'w-full max-h-full aspect-video shadow-[0_0_60px_rgba(0,0,0,0.9)]'
            : 'w-full h-full'
        }`}
      >
        {customMedia?.url ? (
          customMedia.type === 'video' ? (
            <video
              src={customMedia.url}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={customMedia.url}
              alt={customMedia.name || '커스텀 4K 배경'}
              className="w-full h-full object-cover animate-[kenBurnsSlow_26s_ease-in-out_infinite_alternate]"
            />
          )
        ) : (
          <canvas ref={canvasRef} className="w-full h-full block" />
        )}

        {/* 커스텀 미디어 위 자막 가독성용 시네마 비네팅 */}
        {customMedia?.url && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at center, rgba(0,0,0,${(dimmer * 0.4).toFixed(2)}) 0%, rgba(0,0,0,${Math.min(0.8, dimmer + 0.35).toFixed(2)}) 100%)`
            }}
          />
        )}

        {/* 35mm 미세 필름 그레인 텍스처 (AI 플라스틱 느낌 제거) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-overlay"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 0 0, rgba(255,255,255,0.25) 0, rgba(0,0,0,0.25) 2px)'
          }}
        />

        {/* 무대 중앙 예배 타이틀 / 가사 오버레이 */}
        {(overlayTitle || overlaySubtitle) && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
            {overlayTitle && (
              <h2 className="text-white text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] break-keep">
                {overlayTitle}
              </h2>
            )}
            {overlaySubtitle && (
              <p className="mt-2 sm:mt-3 text-white/85 text-sm sm:text-lg lg:text-xl font-medium tracking-wide drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] break-keep">
                {overlaySubtitle}
              </p>
            )}
          </div>
        )}

        {/* 좌측 하단 미세 4K 방송 모니터 배지 */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-2 text-[10px] font-mono text-white/55">
          <span className="px-1.5 py-0.5 rounded bg-black/45 border border-white/15">4K · {aspectMode}</span>
          {activeChordLabel && <span className="px-1.5 py-0.5 rounded bg-black/45 border border-white/15 text-amber-300/90">{activeChordLabel} · {bpm} BPM</span>}
        </div>
      </div>

      <style>{`
        @keyframes kenBurnsSlow {
          0% { transform: scale(1.0) translate(0%, 0%); }
          100% { transform: scale(1.10) translate(-1.5%, -1%); }
        }
      `}</style>
    </div>
  );
}
