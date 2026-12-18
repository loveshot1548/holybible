// src/components/WorshipMotionAndRouting.js
// 해성교회 예배 자막·송출 스튜디오 Pro v6
// - 내장 시네마틱 모션 배경 12종 (COMM 스타일 · 실시간 무용량 렌더링)
// - 출력별 장면구성(Scene Routing) 매트릭스 (본당=악보 / 유튜브·OBS=하단 가사 자막 동시 송출)
// - 악보 PPT/PDF/이미지 한글 가사 자동 OCR 추출기 (Tesseract.js CDN 지연 로드 · 설치/비용 0원)
// - 찬양 가사 2줄/4줄 스마트 분할 & 첫 장 배경 체인 상속 엔진
// - 감성 주일예배 에디토리얼 테마 6종 + 5대 예배별 표준 순서 & 사용자 커스텀 순서 프리셋 관리
// - 드래그 앤 드롭 배경 미디어 서랍 (MediaDrawerDock) & 슬라이드 자동 액션 바인딩
import React, { useState } from 'react';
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
// 1. 내장 시네마틱 모션 배경 12종 (무용량 실시간 CSS/SVG 모션)
// =====================================================================
export const MOTION_BACKGROUNDS = [
  {
    id: 'purple_rays',
    label: '보라 빛줄기',
    category: '찬양',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#E9D5FF',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'radial-gradient(ellipse at 50% 0%, #6D28D9 0%, #1E1038 55%, #090612 100%)',
    rayColor: 'rgba(192, 132, 252, 0.34)',
    accentGlow: '#C084FC',
    kind: 'rays'
  },
  {
    id: 'grace_wave',
    label: '은혜의 파도',
    category: '주일',
    isLight: false,
    textColor: '#F8FAFC',
    accentColor: '#7DD3FC',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'linear-gradient(160deg, #071A2F 0%, #0E3A5D 48%, #071322 100%)',
    rayColor: 'rgba(56, 189, 248, 0.28)',
    accentGlow: '#38BDF8',
    kind: 'waves'
  },
  {
    id: 'forest_sun',
    label: '숲속 햇살',
    category: '묵상',
    isLight: false,
    textColor: '#F7FEE7',
    accentColor: '#BEF264',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'linear-gradient(155deg, #0B261B 0%, #184E37 46%, #0C1F17 100%)',
    rayColor: 'rgba(253, 224, 71, 0.24)',
    accentGlow: '#86EFAC',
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
    baseBg: 'linear-gradient(165deg, #050B18 0%, #0D223C 52%, #071224 100%)',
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
    baseBg: 'radial-gradient(circle at 50% 65%, #422006 0%, #1C0F04 58%, #0A0602 100%)',
    rayColor: 'rgba(251, 191, 36, 0.32)',
    accentGlow: '#FBBF24',
    kind: 'embers'
  },
  {
    id: 'cross_glow',
    label: '십자가 빛',
    category: '설교',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#FDE68A',
    karaokeHighlightColor: '#FBBF24',
    baseBg: 'radial-gradient(circle at 50% 42%, #31251A 0%, #15110E 55%, #070606 100%)',
    rayColor: 'rgba(253, 230, 138, 0.36)',
    accentGlow: '#F59E0B',
    kind: 'cross'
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
    baseBg: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 55%, #FEF9C3 100%)',
    rayColor: 'rgba(255, 255, 255, 0.85)',
    accentGlow: '#FDE047',
    kind: 'clouds'
  },
  {
    id: 'warm_candle',
    label: '따뜻한 촛불',
    category: '기도',
    isLight: false,
    textColor: '#FFF7ED',
    accentColor: '#FDBA74',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'radial-gradient(circle at 50% 78%, #581C0C 0%, #1F0B07 58%, #0B0403 100%)',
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
    accentColor: '#FBCFE8',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'linear-gradient(180deg, #1E1B4B 0%, #6D28D9 42%, #BE185D 74%, #F59E0B 100%)',
    rayColor: 'rgba(254, 240, 138, 0.28)',
    accentGlow: '#F472B6',
    kind: 'aurora'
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
    baseBg: 'linear-gradient(155deg, #FFF1F2 0%, #FFE4E6 52%, #FEF3C7 100%)',
    rayColor: 'rgba(251, 113, 133, 0.42)',
    accentGlow: '#FB7185',
    kind: 'petals'
  },
  {
    id: 'stained_glass',
    label: '스테인드글라스',
    category: '절기',
    isLight: false,
    textColor: '#FFFFFF',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    baseBg: 'linear-gradient(135deg, #1E1B4B 0%, #3B0764 35%, #0F4C5C 72%, #1E293B 100%)',
    rayColor: 'rgba(251, 191, 36, 0.26)',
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
    baseBg: 'linear-gradient(180deg, #071429 0%, #0F294A 58%, #1B3A5C 100%)',
    rayColor: 'rgba(255, 255, 255, 0.78)',
    accentGlow: '#BAE6FD',
    kind: 'snow'
  }
];

export const MOTION_KEYFRAMES_CSS = `
  @keyframes hwlMotionRaySweep {
    0%, 100% { transform: translateX(-8%) rotate(-12deg) scaleY(1); opacity: 0.45; }
    50% { transform: translateX(8%) rotate(10deg) scaleY(1.12); opacity: 0.85; }
  }
  @keyframes hwlMotionWaveDrift {
    0% { transform: translateX(0%) translateY(0px); }
    50% { transform: translateX(-6%) translateY(-10px); }
    100% { transform: translateX(0%) translateY(0px); }
  }
  @keyframes hwlMotionAuroraFlow {
    0%, 100% { transform: translate(-6%, -4%) rotate(-4deg) scale(1.04); opacity: 0.52; }
    50% { transform: translate(6%, 5%) rotate(4deg) scale(1.14); opacity: 0.88; }
  }
  @keyframes hwlMotionEmberRise {
    0% { transform: translateY(40px) scale(0.6); opacity: 0; }
    25% { opacity: 0.9; }
    85% { opacity: 0.55; }
    100% { transform: translateY(-160px) scale(1.15); opacity: 0; }
  }
  @keyframes hwlMotionSnowFall {
    0% { transform: translateY(-40px) translateX(0px); opacity: 0; }
    15% { opacity: 0.9; }
    85% { opacity: 0.7; }
    100% { transform: translateY(180px) translateX(22px); opacity: 0; }
  }
  @keyframes hwlMotionCloudSlide {
    0%, 100% { transform: translateX(-4%); }
    50% { transform: translateX(5%); }
  }
  @keyframes hwlMotionCrossPulse {
    0%, 100% { opacity: 0.45; transform: scale(0.96); }
    50% { opacity: 0.92; transform: scale(1.06); }
  }
`;

const MOTION_DOTS = Array.from({ length: 20 }, (_, i) => {
  const s1 = Math.sin((i + 3) * 29.17) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin((i + 11) * 47.83) * 19345.217;
  const r2 = s2 - Math.floor(s2);
  return {
    id: i,
    left: +(5 + r1 * 90).toFixed(1),
    top: +(10 + r2 * 82).toFixed(1),
    size: +(6 + (i % 5) * 3.5).toFixed(1),
    dur: +(4.2 + r1 * 5.2).toFixed(2),
    delay: +(-(r2 * 5.5)).toFixed(2)
  };
});

export function MotionBackgroundLayer({ motionId = '', speed = 1, isMini = false }) {
  const m = MOTION_BACKGROUNDS.find((x) => x.id === motionId);
  if (!m) return null;
  const spd = Math.max(0.35, Math.min(2.2, Number(speed) || 1));
  const durMul = 1 / spd;

  return (
    <div
      style={{ background: m.baseBg }}
      className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-[1]"
    >
      {/* 1. 빛줄기 (Rays) */}
      {m.kind === 'rays' && (
        <>
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              style={{
                background: `conic-gradient(from ${155 + idx * 14}deg at 50% -10%, transparent 0deg, ${m.rayColor} 18deg, transparent 38deg)`,
                animation: isMini ? 'none' : `hwlMotionRaySweep ${(9 + idx * 3) * durMul}s ease-in-out ${-idx * 2}s infinite`
              }}
              className="absolute -inset-x-[20%] -top-[10%] bottom-0"
            />
          ))}
          <div
            style={{ background: `radial-gradient(circle at 50% 8%, ${m.accentGlow}55 0%, transparent 55%)` }}
            className="absolute inset-0"
          />
        </>
      )}

      {/* 2. 파도 (Waves) */}
      {m.kind === 'waves' && (
        <svg viewBox="0 0 1200 675" preserveAspectRatio="none" className="absolute inset-0 w-full h-full opacity-65">
          <path
            d="M0,440 Q300,370 600,440 T1200,430 L1200,675 L0,675 Z"
            fill={m.rayColor}
            style={{ animation: isMini ? 'none' : `hwlMotionWaveDrift ${9 * durMul}s ease-in-out infinite` }}
          />
          <path
            d="M0,510 Q320,455 640,515 T1200,505 L1200,675 L0,675 Z"
            fill="rgba(125,211,252,0.22)"
            style={{ animation: isMini ? 'none' : `hwlMotionWaveDrift ${13 * durMul}s ease-in-out -3s infinite` }}
          />
        </svg>
      )}

      {/* 3. 오로라 / 스테인드글라스 / 여명 */}
      {m.kind === 'aurora' && (
        <>
          <div
            style={{
              background: `radial-gradient(ellipse at 25% 32%, ${m.rayColor} 0%, transparent 58%), radial-gradient(ellipse at 76% 62%, ${m.accentGlow}44 0%, transparent 58%)`,
              filter: isMini ? 'none' : 'blur(26px)',
              animation: isMini ? 'none' : `hwlMotionAuroraFlow ${11 * durMul}s ease-in-out infinite`
            }}
            className="absolute -inset-[12%]"
          />
        </>
      )}

      {/* 4. 십자가 빛 */}
      {m.kind === 'cross' && (
        <div
          style={{ animation: isMini ? 'none' : `hwlMotionCrossPulse ${6.5 * durMul}s ease-in-out infinite` }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <div style={{ background: `radial-gradient(circle, ${m.rayColor} 0%, transparent 62%)` }} className="w-[62%] h-[62%] rounded-full" />
          <div style={{ background: `linear-gradient(180deg, transparent 0%, ${m.rayColor} 45%, transparent 100%)` }} className="absolute w-[3.5%] h-[78%] rounded-full blur-[2px]" />
          <div style={{ background: `linear-gradient(90deg, transparent 0%, ${m.rayColor} 50%, transparent 100%)` }} className="absolute top-[36%] w-[42%] h-[4.5%] rounded-full blur-[2px]" />
        </div>
      )}

      {/* 5. 촛불 */}
      {m.kind === 'candle' && (
        <div
          style={{
            background: `radial-gradient(circle at 50% 80%, ${m.rayColor} 0%, rgba(251,146,60,0.12) 40%, transparent 68%)`,
            animation: isMini ? 'none' : `hwlMotionCrossPulse ${4.2 * durMul}s ease-in-out infinite`
          }}
          className="absolute inset-0"
        />
      )}

      {/* 6. 유치부 뭉게구름 */}
      {m.kind === 'clouds' && (
        <svg
          viewBox="0 0 1200 675"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-85"
          style={{ animation: isMini ? 'none' : `hwlMotionCloudSlide ${14 * durMul}s ease-in-out infinite` }}
        >
          <g fill="rgba(255,255,255,0.85)">
            <circle cx="170" cy="140" r="52" />
            <circle cx="230" cy="128" r="64" />
            <circle cx="295" cy="142" r="46" />
            <circle cx="910" cy="170" r="48" />
            <circle cx="970" cy="156" r="60" />
            <circle cx="1030" cy="172" r="44" />
            <circle cx="140" cy="620" r="78" />
            <circle cx="250" cy="640" r="88" />
            <circle cx="960" cy="640" r="86" />
            <circle cx="1080" cy="625" r="74" />
          </g>
        </svg>
      )}

      {/* 7. 입자형 (금빛 먼지 / 눈송이 / 꽃잎) */}
      {(m.kind === 'embers' || m.kind === 'snow' || m.kind === 'petals') && !isMini && (
        <div className="absolute inset-0">
          {MOTION_DOTS.map((d) => (
            <span
              key={d.id}
              style={{
                left: `${d.left}%`,
                top: `${d.top}%`,
                width: `${m.kind === 'petals' ? d.size * 1.3 : d.size}px`,
                height: `${m.kind === 'petals' ? d.size * 0.85 : d.size}px`,
                backgroundColor: m.accentGlow,
                boxShadow: m.kind === 'petals' ? 'none' : `0 0 ${Math.round(d.size * 1.4)}px ${m.accentGlow}`,
                borderRadius: m.kind === 'petals' ? '60% 40% 70% 30%' : '9999px',
                animation: `${m.kind === 'embers' ? 'hwlMotionEmberRise' : 'hwlMotionSnowFall'} ${d.dur * durMul}s linear ${d.delay}s infinite`
              }}
              className="absolute opacity-75"
            />
          ))}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 2. 감성 주일예배 에디토리얼 테마 6종 (@am.5.30_ 무드)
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
    bgMotionSpeed: 0.8,
    bgGradType: 'linear',
    bgGradAngle: 145,
    bgGradStops: ['#2E2115', '#1B140E', '#0D0906'],
    textColor: '#FFFBEB',
    accentColor: '#FCD34D',
    karaokeHighlightColor: '#FDE047',
    fontId: 'gowun_batang',
    bgDim: 14,
    bgEffect: 'gold',
    bgEffectColor: '#FDE047',
    bgEffectIntensity: 45
  },
  {
    id: 'ed_responsive_brown',
    label: '성시교독 브라운',
    isLight: false,
    kidsFrame: false,
    bgType: 'gradient',
    bgGradType: 'linear',
    bgGradAngle: 145,
    bgGradStops: ['#3D3024', '#261D15', '#17110C'],
    textColor: '#FEF3C7',
    accentColor: '#F59E0B',
    karaokeHighlightColor: '#FDE047',
    fontId: 'gowun_batang',
    bgDim: 8,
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
    bgDim: 16,
    bgEffect: 'none'
  },
  {
    id: 'ed_notice_sage',
    label: '광고 세이지',
    isLight: false,
    kidsFrame: false,
    bgType: 'gradient',
    bgGradType: 'linear',
    bgGradAngle: 150,
    bgGradStops: ['#243E36', '#192E28', '#11201C'],
    textColor: '#ECFDF5',
    accentColor: '#6EE7B7',
    karaokeHighlightColor: '#FDE047',
    fontId: 'pretendard',
    bgDim: 6,
    bgEffect: 'none'
  },
  {
    id: 'ed_benediction_charcoal',
    label: '축도 차콜',
    isLight: false,
    kidsFrame: false,
    bgType: 'gradient',
    bgGradType: 'linear',
    bgGradAngle: 160,
    bgGradStops: ['#27272A', '#18181B', '#09090B'],
    textColor: '#FAFAFA',
    accentColor: '#D4D4D8',
    karaokeHighlightColor: '#FDE047',
    fontId: 'song_myung',
    bgDim: 10,
    bgEffect: 'starlight',
    bgEffectColor: '#FFFFFF',
    bgEffectIntensity: 35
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
