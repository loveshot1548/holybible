// src/components/WorshipProCanvasData.js
// 해성교회 예배 자막·송출 Pro Studio Ultra v2.0 그래픽 · 키네틱 모션 · 방송 위젯 엔진
// - 20종 에디토리얼 벡터 + 14종 프로 도형 + 4종 방송국 스마트 위젯(로어서드/티커/타이머/이중언어 성경)
// - 3-페이즈 키네틱 타이포그래피 (글자 하나씩 타이핑·순차 페이드·나왔다 들어가기·단어 리듬·블러 리빌·마스크 와이프·퇴장 모션)
// - 21종 에이전시 템플릿 + 20종 큐레이션 배경 + 6종 실시간 앰비언트 FX + 6종 슬라이드 전환 + 방송 안전영역 가이드
import React, { useMemo, useState, useEffect } from 'react';
import { qrMatrixToSvgMarkup } from '../lib/haesungCore';
import { FONT_OPTIONS_V5 } from './WorshipSlideDesigner';

// =====================================================================
// 1. 20종 에디토리얼 벡터 일러스트 팩 (기존 10종 + 신규 10종)
// =====================================================================
export const PRO_VECTORS = [
  {
    id: 'cross_minimal',
    label: '모던 십자가',
    viewBox: '0 0 120 120',
    render: (color, sw) => (
      <>
        <line x1="60" y1="12" x2="60" y2="108" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <line x1="28" y1="42" x2="92" y2="42" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </>
    )
  },
  {
    id: 'sunburst',
    label: '영광의 빛줄기',
    viewBox: '0 0 120 120',
    render: (color, sw) => (
      <>
        <circle cx="60" cy="60" r="14" fill="none" stroke={color} strokeWidth={sw} />
        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const r1 = 24;
          const r2 = deg % 60 === 0 ? 52 : 38;
          return (
            <line
              key={deg}
              x1={60 + Math.cos(rad) * r1}
              y1={60 + Math.sin(rad) * r1}
              x2={60 + Math.cos(rad) * r2}
              y2={60 + Math.sin(rad) * r2}
              stroke={color}
              strokeWidth={Math.max(1.5, sw * 0.7)}
              strokeLinecap="round"
            />
          );
        })}
      </>
    )
  },
  {
    id: 'arch_frame',
    label: '성전 아치',
    viewBox: '0 0 120 140',
    render: (color, sw) => (
      <>
        <path d="M16 130 V58 A44 44 0 0 1 104 58 V130 Z" fill="none" stroke={color} strokeWidth={sw} />
        <path d="M26 130 V60 A34 34 0 0 1 94 60 V130" fill="none" stroke={color} strokeWidth={Math.max(1, sw * 0.5)} opacity="0.55" />
      </>
    )
  },
  {
    id: 'star_bethlehem',
    label: '베들레헴 별',
    viewBox: '0 0 120 120',
    render: (color, sw) => (
      <>
        <path d="M60 8 L66 52 L110 60 L66 68 L60 112 L54 68 L10 60 L54 52 Z" fill={color} opacity="0.92" />
        <line x1="34" y1="34" x2="86" y2="86" stroke={color} strokeWidth={Math.max(1.5, sw * 0.5)} opacity="0.55" />
        <line x1="86" y1="34" x2="34" y2="86" stroke={color} strokeWidth={Math.max(1.5, sw * 0.5)} opacity="0.55" />
      </>
    )
  },
  {
    id: 'olive_branch',
    label: '평화의 가지',
    viewBox: '0 0 160 80',
    render: (color, sw) => (
      <>
        <path d="M14 62 Q78 52 146 20" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <path d="M46 54 Q38 34 58 34 Q58 50 46 54 Z" fill={color} opacity="0.85" />
        <path d="M78 46 Q72 24 94 26 Q92 42 78 46 Z" fill={color} opacity="0.85" />
        <path d="M110 34 Q106 14 126 16 Q124 32 110 34 Z" fill={color} opacity="0.85" />
        <path d="M66 52 Q80 66 92 54 Q78 46 66 52 Z" fill={color} opacity="0.7" />
        <path d="M98 40 Q114 54 126 42 Q112 34 98 40 Z" fill={color} opacity="0.7" />
      </>
    )
  },
  {
    id: 'dove_line',
    label: '비둘기 라인아트',
    viewBox: '0 0 140 100',
    render: (color, sw) => (
      <path
        d="M20 70 C42 68 58 54 66 36 C72 22 86 16 102 22 C94 28 96 36 114 38 C98 46 92 60 76 70 C58 80 38 78 20 70 Z M48 56 C40 36 28 24 14 22 C28 36 32 48 40 60"
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )
  },
  {
    id: 'wave_grace',
    label: '은혜의 물결',
    viewBox: '0 0 240 60',
    render: (color, sw) => (
      <>
        <path d="M6 26 Q42 6 78 26 T150 26 T234 26" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <path d="M6 42 Q42 22 78 42 T150 42 T234 42" fill="none" stroke={color} strokeWidth={Math.max(1.5, sw * 0.6)} opacity="0.45" strokeLinecap="round" />
      </>
    )
  },
  {
    id: 'corner_brackets',
    label: '에디토리얼 프레임',
    viewBox: '0 0 240 140',
    render: (color, sw) => (
      <>
        <path d="M10 34 V10 H34" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="square" />
        <path d="M206 10 H230 V34" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="square" />
        <path d="M10 106 V130 H34" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="square" />
        <path d="M206 130 H230 V106" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="square" />
      </>
    )
  },
  {
    id: 'kids_arch',
    label: '모던 무지개 아치',
    viewBox: '0 0 180 100',
    render: (color, sw) => (
      <>
        <path d="M16 90 A74 74 0 0 1 164 90" fill="none" stroke={color} strokeWidth={sw * 1.4} strokeLinecap="round" />
        <path d="M36 90 A54 54 0 0 1 144 90" fill="none" stroke={color} strokeWidth={sw * 1.4} opacity="0.65" strokeLinecap="round" />
        <path d="M56 90 A34 34 0 0 1 124 90" fill="none" stroke={color} strokeWidth={sw * 1.4} opacity="0.35" strokeLinecap="round" />
      </>
    )
  },
  {
    id: 'ribbon_badge',
    label: '에디토리얼 실선 링',
    viewBox: '0 0 120 120',
    render: (color, sw) => (
      <>
        <circle cx="60" cy="60" r="48" fill="none" stroke={color} strokeWidth={sw} />
        <circle cx="60" cy="60" r="38" fill="none" stroke={color} strokeWidth={Math.max(1, sw * 0.45)} strokeDasharray="6 6" opacity="0.6" />
      </>
    )
  },
  {
    id: 'open_bible',
    label: '펼친 성경 말씀',
    viewBox: '0 0 160 100',
    render: (color, sw) => (
      <>
        <path d="M16 24 Q48 16 80 30 Q112 16 144 24 V80 Q112 72 80 86 Q48 72 16 80 Z" fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        <line x1="80" y1="30" x2="80" y2="86" stroke={color} strokeWidth={sw} />
        <path d="M28 40 Q52 36 68 44 M28 54 Q52 50 68 58 M132 40 Q108 36 92 44 M132 54 Q108 50 92 58" fill="none" stroke={color} strokeWidth={Math.max(1.2, sw * 0.6)} opacity="0.65" strokeLinecap="round" />
      </>
    )
  },
  {
    id: 'crown_glory',
    label: '영광의 면류관',
    viewBox: '0 0 140 100',
    render: (color, sw) => (
      <>
        <path d="M20 76 L14 34 L46 54 L70 22 L94 54 L126 34 L120 76 Z" fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        <line x1="20" y1="84" x2="120" y2="84" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <circle cx="70" cy="16" r="4" fill={color} />
        <circle cx="14" cy="28" r="3" fill={color} opacity="0.8" />
        <circle cx="126" cy="28" r="3" fill={color} opacity="0.8" />
      </>
    )
  },
  {
    id: 'chalice_bread',
    label: '성찬 잔과 빛',
    viewBox: '0 0 120 140',
    render: (color, sw) => (
      <>
        <path d="M32 28 H88 V46 C88 68 74 80 60 80 C46 80 32 68 32 46 Z" fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        <line x1="60" y1="80" x2="60" y2="116" stroke={color} strokeWidth={sw} />
        <path d="M36 120 H84" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <line x1="60" y1="42" x2="60" y2="62" stroke={color} strokeWidth={Math.max(1.5, sw * 0.7)} strokeLinecap="round" opacity="0.75" />
        <line x1="52" y1="50" x2="68" y2="50" stroke={color} strokeWidth={Math.max(1.5, sw * 0.7)} strokeLinecap="round" opacity="0.75" />
      </>
    )
  },
  {
    id: 'worship_hands',
    label: '찬양의 빛과 손',
    viewBox: '0 0 140 120',
    render: (color, sw) => (
      <>
        <path d="M46 106 L34 64 C32 56 38 48 44 54 L54 74" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M94 106 L106 64 C108 56 102 48 96 54 L86 74" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M70 16 L70 42 M46 24 L56 44 M94 24 L84 44" stroke={color} strokeWidth={Math.max(1.5, sw * 0.7)} strokeLinecap="round" opacity="0.75" />
        <circle cx="70" cy="68" r="10" fill="none" stroke={color} strokeWidth={Math.max(1.5, sw * 0.65)} opacity="0.6" />
      </>
    )
  },
  {
    id: 'heart_ribbon',
    label: '사랑 하트 라인',
    viewBox: '0 0 120 110',
    render: (color, sw) => (
      <path d="M60 96 C26 72 14 52 14 36 C14 22 25 14 38 14 C48 14 56 20 60 28 C64 20 72 14 82 14 C95 14 106 22 106 36 C106 52 94 72 60 96 Z" fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
    )
  },
  {
    id: 'music_clef',
    label: '찬양 음표 리듬',
    viewBox: '0 0 120 120',
    render: (color, sw) => (
      <>
        <path d="M44 86 V28 L92 18 V76" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        <line x1="44" y1="42" x2="92" y2="32" stroke={color} strokeWidth={Math.max(1.5, sw * 0.7)} opacity="0.65" />
        <ellipse cx="36" cy="88" rx="12" ry="9" fill={color} />
        <ellipse cx="84" cy="78" rx="12" ry="9" fill={color} />
      </>
    )
  },
  {
    id: 'wheat_harvest',
    label: '추수감사 밀이삭',
    viewBox: '0 0 120 140',
    render: (color, sw) => (
      <>
        <path d="M60 128 Q62 76 60 20" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        {[34, 52, 70, 88].map((y) => (
          <g key={y}>
            <path d={`M60 ${y} Q40 ${y - 8} 44 ${y - 20} Q56 ${y - 12} 60 ${y} Z`} fill={color} opacity="0.82" />
            <path d={`M60 ${y} Q80 ${y - 8} 76 ${y - 20} Q64 ${y - 12} 60 ${y} Z`} fill={color} opacity="0.82" />
          </g>
        ))}
      </>
    )
  },
  {
    id: 'anchor_hope',
    label: '소망의 닻',
    viewBox: '0 0 120 130',
    render: (color, sw) => (
      <>
        <circle cx="60" cy="24" r="10" fill="none" stroke={color} strokeWidth={sw} />
        <line x1="60" y1="34" x2="60" y2="112" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <line x1="36" y1="50" x2="84" y2="50" stroke={color} strokeWidth={sw} strokeLinecap="round" />
        <path d="M24 84 C24 106 42 114 60 114 C78 114 96 106 96 84" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </>
    )
  },
  {
    id: 'flame_spirit',
    label: '성령의 불꽃',
    viewBox: '0 0 120 140',
    render: (color, sw) => (
      <>
        <path d="M60 12 C84 44 96 66 96 90 C96 112 80 126 60 126 C40 126 24 112 24 90 C24 66 36 44 60 12 Z" fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        <path d="M60 56 C72 74 76 86 76 96 C76 108 69 116 60 116 C51 116 44 108 44 96 C44 86 48 74 60 56 Z" fill={color} opacity="0.35" />
      </>
    )
  },
  {
    id: 'broadcast_grid',
    label: '스위스 도트 그리드',
    viewBox: '0 0 160 100',
    render: (color) => (
      <>
        {[16, 40, 64, 88, 112, 136].map((x) =>
          [16, 38, 60, 82].map((y) => (
            <circle key={`${x}_${y}`} cx={x} cy={y} r="3" fill={color} opacity="0.72" />
          ))
        )}
      </>
    )
  }
];

// =====================================================================
// 1-B. 14종 프로 도형(Shapes) 라이브러리 (SVG + 그라데이션/글로우/점선 테두리)
// =====================================================================
export const PRO_SHAPES = [
  { id: 'rect', label: '사각형', viewBox: '0 0 120 120' },
  { id: 'rounded', label: '둥근 박스', viewBox: '0 0 120 120' },
  { id: 'pill', label: '캡슐 알약', viewBox: '0 0 160 80' },
  { id: 'circle', label: '원 · 타원', viewBox: '0 0 120 120' },
  { id: 'arch', label: '성전 아치', viewBox: '0 0 120 140' },
  { id: 'triangle', label: '삼각형', viewBox: '0 0 120 110' },
  { id: 'diamond', label: '다이아몬드', viewBox: '0 0 120 120' },
  { id: 'hexagon', label: '육각형', viewBox: '0 0 120 120' },
  { id: 'star4', label: '4각 별빛', viewBox: '0 0 120 120' },
  { id: 'star5', label: '5각 별', viewBox: '0 0 120 120' },
  { id: 'heart', label: '하트', viewBox: '0 0 120 110' },
  { id: 'bubble', label: '말풍선', viewBox: '0 0 160 110' },
  { id: 'ribbon', label: '리본 배너', viewBox: '0 0 200 80' },
  { id: 'arrow', label: '우측 화살표', viewBox: '0 0 160 80' }
];

function renderProShapeSvg(shapeId, { fill, fillGradId, stroke, strokeWidth, dashArray }) {
  const f = fillGradId ? `url(#${fillGradId})` : (fill || 'rgba(56,189,248,0.22)');
  const s = stroke || 'none';
  const sw = stroke && stroke !== 'none' ? (strokeWidth ?? 2.5) : 0;
  const da = dashArray || undefined;
  const common = { fill: f, stroke: s, strokeWidth: sw, strokeDasharray: da, strokeLinejoin: 'round' };

  switch (shapeId) {
    case 'rect':
      return <rect x="4" y="4" width="112" height="112" rx="2" {...common} />;
    case 'rounded':
      return <rect x="4" y="4" width="112" height="112" rx="22" {...common} />;
    case 'pill':
      return <rect x="4" y="8" width="152" height="64" rx="32" {...common} />;
    case 'circle':
      return <ellipse cx="60" cy="60" rx="55" ry="55" {...common} />;
    case 'arch':
      return <path d="M8 134 V58 A52 52 0 0 1 112 58 V134 Z" {...common} />;
    case 'triangle':
      return <polygon points="60,8 114,102 6,102" {...common} />;
    case 'diamond':
      return <polygon points="60,6 114,60 60,114 6,60" {...common} />;
    case 'hexagon':
      return <polygon points="60,6 108,33 108,87 60,114 12,87 12,33" {...common} />;
    case 'star4':
      return <path d="M60 4 L72 48 L116 60 L72 72 L60 116 L48 72 L4 60 L48 48 Z" {...common} />;
    case 'star5':
      return <polygon points="60,6 75,42 114,45 84,70 94,108 60,88 26,108 36,70 6,45 45,42" {...common} />;
    case 'heart':
      return <path d="M60 98 C24 72 10 52 10 34 C10 18 22 8 36 8 C47 8 55 15 60 24 C65 15 73 8 84 8 C98 8 110 18 110 34 C110 52 96 72 60 98 Z" {...common} />;
    case 'bubble':
      return <path d="M16 10 H144 A10 10 0 0 1 154 20 V74 A10 10 0 0 1 144 84 H56 L30 104 L36 84 H16 A10 10 0 0 1 6 74 V20 A10 10 0 0 1 16 10 Z" {...common} />;
    case 'ribbon':
      return <path d="M8 14 H192 L176 40 L192 66 H8 L24 40 Z" {...common} />;
    case 'arrow':
      return <path d="M8 26 H104 V10 L152 40 L104 70 V54 H8 Z" {...common} />;
    default:
      return <rect x="4" y="4" width="112" height="112" rx="18" {...common} />;
  }
}

// =====================================================================
// 1-C. 3-페이즈 키네틱 모션 · 텍스트 스타일 · 그라데이션 · 배경 FX 프리셋
// =====================================================================
export const TEXT_ANIM_IN_PRESETS = [
  { id: 'none', label: '없음 (즉시 표시)', group: '기본' },
  { id: 'fade_in', label: '소프트 페이드 인', group: '기본' },
  { id: 'rise_up', label: '시네마 라이즈 업', group: '슬라이드' },
  { id: 'drop_down', label: '드롭 다운', group: '슬라이드' },
  { id: 'slide_left', label: '우→좌 슬라이드', group: '슬라이드' },
  { id: 'slide_right', label: '좌→우 슬라이드', group: '슬라이드' },
  { id: 'zoom_in', label: '시네마 줌 인', group: '임팩트' },
  { id: 'blur_reveal', label: '렌즈 포커스 블러 리빌', group: '임팩트' },
  { id: 'mask_wipe', label: '방송국 마스크 와이프', group: '임팩트' },
  { id: 'elastic_pop', label: '탄성 바운스 팝', group: '임팩트' },
  { id: 'flip_3d', label: '3D 플립 리빌', group: '임팩트' },
  { id: 'tracking_expand', label: 'A24 자간 확장', group: '키네틱' },
  { id: 'char_typewriter', label: '글자 하나씩 타자기 타이핑', group: '글자 모션' },
  { id: 'char_fade_stagger', label: '글자 하나씩 순차 페이드·라이즈', group: '글자 모션' },
  { id: 'char_in_out', label: '글자 하나씩 나왔다 들어가기 (순환)', group: '글자 모션' },
  { id: 'word_pop_stagger', label: '단어별 리듬 등장', group: '글자 모션' }
];

export const TEXT_ANIM_LOOP_PRESETS = [
  { id: 'none', label: '정지 (없음)' },
  { id: 'float', label: '부드러운 부유 (Float)' },
  { id: 'breathe', label: '숨쉬기 스케일 (Breathe)' },
  { id: 'glow_pulse', label: '빛나는 글로우 펄스' },
  { id: 'shimmer', label: '빛줄기 쉬머 스윕' },
  { id: 'gentle_sway', label: '살랑 흔들림 (유치부)' },
  { id: 'heartbeat', label: '두근두근 하트비트' },
  { id: 'marquee', label: '무한 흐르는 전광판 글자' }
];

export const TEXT_ANIM_OUT_PRESETS = [
  { id: 'none', label: '퇴장 없음' },
  { id: 'fade_out', label: '소프트 페이드 아웃' },
  { id: 'sink_down', label: '아래로 사라지기' },
  { id: 'zoom_out', label: '축소 페이드 아웃' },
  { id: 'blur_out', label: '포커스 블러 아웃' },
  { id: 'wipe_out', label: '마스크 와이프 퇴장' },
  { id: 'char_out', label: '글자 하나씩 역순 들어가기' }
];

export const ANIM_EASING_PRESETS = [
  { id: 'cinema', label: '시네마 엑스포 (추천)', css: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { id: 'smooth', label: '부드러운 감속', css: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)' },
  { id: 'spring', label: '통통 탄성 스프링', css: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { id: 'linear', label: '일정 속도 (Linear)', css: 'linear' }
];

export const MOTION_COMBO_PRESETS = [
  {
    id: 'cinema_focus',
    label: '시네마 포커스',
    desc: '렌즈 블러 리빌 + 부드러운 부유',
    patch: { animIn: 'blur_reveal', animLoop: 'none', animOut: 'blur_out', animDuration: 0.95, animDelay: 0, animStagger: 45, animEasing: 'cinema' }
  },
  {
    id: 'char_type',
    label: '글자 타자기',
    desc: '한 글자씩 또박또박 타이핑 + 커서',
    patch: { animIn: 'char_typewriter', animLoop: 'none', animOut: 'char_out', animDuration: 0.35, animDelay: 0, animStagger: 65, animEasing: 'smooth' }
  },
  {
    id: 'char_wave_cycle',
    label: '글자 나왔다 들어가기',
    desc: '글자 하나씩 나왔다 들어가는 순환 연출',
    patch: { animIn: 'char_in_out', animLoop: 'none', animOut: 'char_out', animDuration: 2.8, animDelay: 0, animStagger: 70, animEasing: 'cinema' }
  },
  {
    id: 'char_stagger_rise',
    label: '글자 순차 라이즈',
    desc: '한 글자씩 아래에서 부드럽게 솟아오름',
    patch: { animIn: 'char_fade_stagger', animLoop: 'none', animOut: 'fade_out', animDuration: 0.6, animDelay: 0, animStagger: 42, animEasing: 'cinema' }
  },
  {
    id: 'kids_bounce',
    label: '유치부 통통 팝',
    desc: '탄성 바운스 등장 + 살랑 흔들림',
    patch: { animIn: 'elastic_pop', animLoop: 'gentle_sway', animOut: 'zoom_out', animDuration: 0.75, animDelay: 0, animStagger: 50, animEasing: 'spring' }
  },
  {
    id: 'broadcast_wipe',
    label: '방송국 와이프',
    desc: '마스크 와이프 등장 + 와이프 퇴장',
    patch: { animIn: 'mask_wipe', animLoop: 'none', animOut: 'wipe_out', animDuration: 0.7, animDelay: 0, animStagger: 40, animEasing: 'cinema' }
  }
];

export const TEXT_GRADIENT_PRESETS = [
  { id: 'none', label: '단색', css: '' },
  { id: 'gold', label: '로열 골드', css: 'linear-gradient(135deg, #FFF7D6 0%, #F59E0B 52%, #B45309 100%)' },
  { id: 'sky', label: '스카이 오로라', css: 'linear-gradient(135deg, #E0F2FE 0%, #38BDF8 50%, #6366F1 100%)' },
  { id: 'rose', label: '로즈 골드', css: 'linear-gradient(135deg, #FFE4E6 0%, #FB7185 52%, #F59E0B 100%)' },
  { id: 'emerald', label: '에메랄드 빛', css: 'linear-gradient(135deg, #D1FAE5 0%, #34D399 52%, #0EA5E9 100%)' },
  { id: 'sunset', label: '선셋 코랄', css: 'linear-gradient(135deg, #FEF08A 0%, #FB923C 50%, #EC4899 100%)' },
  { id: 'lavender', label: '라벤더 드림', css: 'linear-gradient(135deg, #F3E8FF 0%, #C084FC 50%, #60A5FA 100%)' },
  { id: 'silver', label: '크롬 실버', css: 'linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 58%, #64748B 100%)' }
];

export const TEXT_STYLE_PRESETS = [
  { id: 'cinema_title', label: '영화 타이틀', patch: { color: '#FFFFFF', textGradient: '', strokeWidth: 0, shadowMode: 'deep', glowSize: 0, letterSpacing: 0.04, fontWeight: 800, bgHighlight: '' } },
  { id: 'royal_gold', label: '골드 럭셔리', patch: { color: '#FDE68A', textGradient: 'gold', strokeWidth: 0, shadowMode: 'deep', glowColor: '#F59E0B', glowSize: 18, fontWeight: 900, bgHighlight: '' } },
  { id: 'neon_worship', label: '네온 워십', patch: { color: '#E0F2FE', textGradient: 'sky', strokeWidth: 0, shadowMode: 'none', glowColor: '#38BDF8', glowSize: 28, fontWeight: 900, bgHighlight: '' } },
  { id: 'broadcast_sub', label: '방송국 자막', patch: { color: '#FFFFFF', textGradient: '', strokeWidth: 3.5, strokeColor: '#000000', shadowMode: 'deep', glowSize: 0, fontWeight: 800, bgHighlight: '' } },
  { id: 'kids_sticker', label: '유치부 스티커', patch: { color: '#FFFDF5', textGradient: '', strokeWidth: 6, strokeColor: '#D97706', shadowMode: 'soft', glowSize: 0, fontWeight: 900, bgHighlight: '' } },
  { id: 'highlighter', label: '형광펜 강조', patch: { color: '#0F172A', textGradient: '', strokeWidth: 0, shadowMode: 'none', glowSize: 0, fontWeight: 900, bgHighlight: '#FDE047', bgHighlightPad: 14, bgHighlightRadius: 12 } },
  { id: 'glass_badge', label: '글래스 바', patch: { color: '#FFFFFF', textGradient: '', strokeWidth: 0, shadowMode: 'soft', glowSize: 0, fontWeight: 700, bgHighlight: 'rgba(15,23,42,0.62)', bgHighlightPad: 18, bgHighlightRadius: 16 } },
  { id: 'swiss_clean', label: '스위스 미니멀', patch: { color: '#0F172A', textGradient: '', strokeWidth: 0, shadowMode: 'none', glowSize: 0, letterSpacing: -0.03, fontWeight: 900, bgHighlight: '' } }
];

export const SLIDE_TRANSITION_PRESETS = [
  { id: 'none', label: '없음 (즉시 전환)' },
  { id: 'fade', label: '크로스 페이드' },
  { id: 'blur', label: '시네마 블러 인' },
  { id: 'slide_left', label: '우→좌 푸시' },
  { id: 'zoom', label: '아이리스 줌' },
  { id: 'curtain', label: '와이프 커튼 리빌' }
];

export const AMBIENT_FX_PRESETS = [
  { id: 'none', label: '없음' },
  { id: 'gold_dust', label: '골드 더스트 부유' },
  { id: 'snow', label: '성탄 눈송이' },
  { id: 'bokeh', label: '예배당 빛망울 보케' },
  { id: 'light_rays', label: '성전 빛줄기' },
  { id: 'aurora', label: '무빙 오로라 웨이브' }
];

export const LOWER_THIRD_STYLES = [
  { id: 'broadcast', label: '방송국 뉴스 바' },
  { id: 'glass', label: '글래스 모던 캡션' },
  { id: 'editorial', label: '에디토리얼 세로선' },
  { id: 'minimal', label: '미니멀 하단 라인' }
];

export const PRO_BG_PRESETS = [
  { id: 'midnight_studio', label: '미드나잇 스튜디오', css: 'linear-gradient(135deg, #070B14 0%, #0F1D32 52%, #06101E 100%)' },
  { id: 'warm_sanctuary', label: '성전 웜 골드', css: 'radial-gradient(circle at 75% 25%, #2D2316 0%, #14100B 62%, #0A0806 100%)' },
  { id: 'churchfront_teal', label: '처치프론트 딥 틸', css: 'linear-gradient(135deg, #04151B 0%, #0A2E3A 55%, #071923 100%)' },
  { id: 'aurora_worship', label: '워십 오로라', css: 'radial-gradient(circle at 20% 20%, #1E1B4B 0%, #0F172A 48%, #042F2E 100%)' },
  { id: 'royal_burgundy', label: '성탄 로열 버건디', css: 'linear-gradient(145deg, #1E080C 0%, #450A14 52%, #130406 100%)' },
  { id: 'forest_grace', label: '해성 포레스트', css: 'linear-gradient(140deg, #081C13 0%, #133A27 55%, #07140E 100%)' },
  { id: 'obsidian_mono', label: '옵시디언 블랙', css: 'linear-gradient(160deg, #121216 0%, #070709 100%)' },
  { id: 'indigo_neon', label: '유스 인디고 네온', css: 'linear-gradient(135deg, #0C0A24 0%, #1E1B4B 48%, #312E81 100%)' },
  { id: 'sunset_prayer', label: '저녁 기도 선셋', css: 'linear-gradient(135deg, #1F1024 0%, #4C1D3D 52%, #7C2D12 100%)' },
  { id: 'swiss_paper', label: '스위스 화이트', css: 'linear-gradient(160deg, #FFFFFF 0%, #F3F4F6 100%)' },
  { id: 'ivory_editorial', label: '아이보리 매거진', css: 'linear-gradient(145deg, #FFFDF8 0%, #F5EFE3 100%)' },
  { id: 'kids_sunshine', label: '유치부 햇살 크림', css: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 55%, #FDE68A 100%)' },
  { id: 'kids_sky', label: '유치부 하늘 솜사탕', css: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 55%, #FEF9C3 100%)' },
  { id: 'kids_mint', label: '유치부 새싹 민트', css: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 55%, #FEF3C7 100%)' },
  { id: 'spring_blossom', label: '부활절 봄꽃 핑크', css: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 55%, #FEF3C7 100%)' },
  { id: 'autumn_harvest', label: '추수감사 어텀', css: 'linear-gradient(135deg, #271508 0%, #5A2E0E 55%, #1F1107 100%)' }
];

export const READABILITY_PRESETS = [
  { id: 'none', label: '없음', short: 'OFF' },
  { id: 'left_scrim', label: '좌측 스크림 (광고/포스터)', short: 'LEFT' },
  { id: 'bottom_scrim', label: '하단 스크림 (자막/매거진)', short: 'BOTTOM' },
  { id: 'radial_vignette', label: '중앙 비네팅 (설교/말씀)', short: 'VIGNETTE' },
  { id: 'frost_dim', label: '전체 딤 + 소프트 블러', short: 'DIM' }
];

export function computeReadabilityOverlay(mode = 'none', strength = 72) {
  const s = Math.max(0, Math.min(100, Number(strength) || 0)) / 100;
  if (!mode || mode === 'none' || s <= 0) return null;
  if (mode === 'left_scrim') {
    return {
      background: `linear-gradient(90deg, rgba(7,9,14,${(s * 0.96).toFixed(2)}) 0%, rgba(7,9,14,${(s * 0.84).toFixed(2)}) 44%, rgba(7,9,14,${(s * 0.25).toFixed(2)}) 76%, rgba(7,9,14,0.06) 100%)`
    };
  }
  if (mode === 'bottom_scrim') {
    return {
      background: `linear-gradient(180deg, rgba(7,9,14,0.06) 0%, rgba(7,9,14,${(s * 0.28).toFixed(2)}) 48%, rgba(7,9,14,${(s * 0.92).toFixed(2)}) 100%)`
    };
  }
  if (mode === 'radial_vignette') {
    return {
      background: `radial-gradient(ellipse at center, rgba(7,9,14,${(s * 0.22).toFixed(2)}) 15%, rgba(7,9,14,${(s * 0.88).toFixed(2)}) 100%)`
    };
  }
  if (mode === 'frost_dim') {
    return {
      backgroundColor: `rgba(7,9,14,${(s * 0.62).toFixed(2)})`,
      backdropFilter: `blur(${Math.round(s * 8)}px)`
    };
  }
  return null;
}

// =====================================================================
// 3. 12종 상용 에이전시 · Churchfront Screens 급 슬라이드 템플릿
//    (모든 좌표는 1920x1080 기준 % 단위 — 4K·TV·아이폰 비율 100% 유지)
// =====================================================================
function mkId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export const PRO_TEMPLATES = [
  {
    id: 'outreach_hero',
    category: '광고·행사',
    name: '아웃리치 히어로 (Churchfront 스타일)',
    desc: '좌측 정렬 타이포 · 알약 CTA · 좌→우 스크림 · 우하단 로고',
    accent: '#22D3EE',
    previewBg: 'linear-gradient(115deg, #0C1018 0%, #1B2836 55%, #2D3E48 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#0B0F17',
      bgGradient: 'linear-gradient(118deg, #0A0E16 0%, #162230 52%, #293A42 100%)',
      bgImage: '',
      readability: 'left_scrim',
      readabilityStrength: 78,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '배경 빛줄기', vectorId: 'sunburst',
          x: 68, y: 12, w: 30, h: 48, color: '#38BDF8', strokeWidth: 2, opacity: 0.14, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'divider', name: '상단 강조선',
          x: 7, y: 20, w: 5, h: 0.5, fill: '#38BDF8', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '아이브로우',
          text: 'HAESUNG CHRISTMAS OUTREACH',
          x: 7, y: 23, w: 56, h: 5, fontSize: 22, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.18, color: '#7DD3FC', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '메인 헤드라인',
          text: '마음을 담은 선물\n성탄 나눔 프로젝트',
          x: 7, y: 30, w: 62, h: 25, fontSize: 82, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.03, lineHeight: 1.12, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, shadow: true, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: 'CTA 알약 버튼',
          text: '새 선물 1개 · 주일 로비 나눔 부스 접수',
          x: 7, y: 59, w: 46, h: 7.5, fontSize: 24, fontId: 'pretendard', fontWeight: 800,
          fill: '#0EA5E9', color: '#FFFFFF', radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '서브 설명',
          text: '지역 아동과 다음세대를 위한 따뜻한 성탄 선물을 함께 준비합니다.\n자세한 참여 안내와 품목 리스트는 주보 및 모바일 초청장을 확인해 주세요.',
          x: 7, y: 71, w: 58, h: 14, fontSize: 24, fontId: 'pretendard', fontWeight: 500,
          lineHeight: 1.5, color: 'rgba(255,255,255,0.82)', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'logo', name: '해성교회 로고',
          x: 77, y: 82, w: 16, h: 9, invert: true, opacity: 0.85, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'welcome_qr',
    category: '환영·QR',
    name: '환영 · QR 스캔 안내 (Tap or Scan)',
    desc: '새가족·모바일 주보 QR 스캔 카드 + 2단 균형 레이아웃',
    accent: '#F59E0B',
    previewBg: 'linear-gradient(135deg, #111319 0%, #1F2430 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#0E1015',
      bgGradient: 'linear-gradient(135deg, #0D1017 0%, #181E2B 55%, #12151E 100%)',
      bgImage: '',
      readability: 'radial_vignette',
      readabilityStrength: 45,
      layers: [
        {
          id: mkId('l'), type: 'eyebrow', name: '상단 라벨',
          text: 'WELCOME TO HAESUNG CHURCH',
          x: 8, y: 20, w: 50, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.2, color: '#FBBF24', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '환영 타이틀',
          text: '해성교회에 오신\n모든 분을 환영합니다',
          x: 8, y: 28, w: 54, h: 26, fontSize: 74, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.03, lineHeight: 1.18, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, shadow: true, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '안내 문구',
          text: '스마트폰 카메라로 오른쪽 QR을 스캔하시면\n오늘의 모바일 주보와 새가족 안내를 바로 확인하실 수 있습니다.',
          x: 8, y: 58, w: 50, h: 15, fontSize: 24, fontId: 'pretendard', fontWeight: 500,
          lineHeight: 1.55, color: 'rgba(255,255,255,0.78)', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: 'QR 글래스 카드',
          x: 66, y: 20, w: 26, h: 60, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', radius: 28, blur: 16, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'qr', name: '모바일 주보 QR',
          qrValue: typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?invite=christmas` : 'https://haesung.church',
          caption: '카메라로 스캔하세요',
          x: 69, y: 26, w: 20, h: 38, fg: '#0F172A', bg: '#FFFFFF', captionColor: '#FDE68A', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'logo', name: '해성교회 로고',
          x: 8, y: 81, w: 15, h: 8, invert: true, opacity: 0.75, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'sermon_series_editorial',
    category: '설교·말씀',
    name: '설교 시리즈 타이틀 (A24 에디토리얼)',
    desc: '명조체 대형 타이틀 · 얇은 가로선 · 시네마틱 여백',
    accent: '#E2C285',
    previewBg: 'linear-gradient(145deg, #100E0C 0%, #241E18 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#110F0D',
      bgGradient: 'linear-gradient(145deg, #0D0B09 0%, #1F1914 55%, #120F0C 100%)',
      bgImage: '',
      readability: 'radial_vignette',
      readabilityStrength: 55,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '에디토리얼 코너', vectorId: 'corner_brackets',
          x: 10, y: 12, w: 80, h: 76, color: '#D4B47C', strokeWidth: 2, opacity: 0.3, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '시리즈 라벨',
          text: 'SUNDAY WORSHIP SERIES · 2026',
          x: 15, y: 26, w: 70, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 700,
          letterSpacing: 0.26, color: '#D4B47C', align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '설교 제목',
          text: '내 생명의 주인은\n하나님이세요',
          x: 14, y: 35, w: 72, h: 28, fontSize: 84, fontId: 'maruburi', fontWeight: 700,
          letterSpacing: -0.02, lineHeight: 1.2, color: '#FFFDF8', align: 'center', opacity: 1, rotate: 0, shadow: true, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'divider', name: '중앙 구분선',
          x: 45, y: 67, w: 10, h: 0.4, fill: '#D4B47C', opacity: 0.85, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '본문 및 설교자',
          text: '예레미야 29장 11절  |  담임목사 말씀 선포',
          x: 18, y: 72, w: 64, h: 7, fontSize: 26, fontId: 'maruburi', fontWeight: 600,
          color: 'rgba(255,253,248,0.78)', align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'sermon_3points',
    category: '설교·말씀',
    name: '설교 3대지 구조 카드 (강해·특강)',
    desc: '번호가 정리된 3컬럼 에디토리얼 설교 요약',
    accent: '#60A5FA',
    previewBg: 'linear-gradient(135deg, #0A0E17 0%, #162033 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#0B0F19',
      bgGradient: 'linear-gradient(135deg, #090D16 0%, #141D2E 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'eyebrow', name: '본문',
          text: 'SERMON OUTLINE · 로마서 8:28',
          x: 7, y: 12, w: 60, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.16, color: '#60A5FA', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '주제',
          text: '모든 것이 합력하여 선을 이루는 삶',
          x: 7, y: 18, w: 86, h: 12, fontSize: 54, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.025, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '1대지 카드',
          x: 7, y: 36, w: 27, h: 48, fill: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.12)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '1대지 내용',
          text: '01\n\n하나님의 시선으로\n오늘의 자리를 바라보라',
          x: 9.5, y: 42, w: 22, h: 36, fontSize: 28, fontId: 'pretendard', fontWeight: 700,
          lineHeight: 1.4, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '2대지 카드',
          x: 36.5, y: 36, w: 27, h: 48, fill: 'rgba(59,130,246,0.10)', borderColor: 'rgba(96,165,250,0.45)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '2대지 내용',
          text: '02\n\n흔들리는 상황 속에서도\n약속의 말씀을 붙들라',
          x: 39, y: 42, w: 22, h: 36, fontSize: 28, fontId: 'pretendard', fontWeight: 700,
          lineHeight: 1.4, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '3대지 카드',
          x: 66, y: 36, w: 27, h: 48, fill: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.12)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '3대지 내용',
          text: '03\n\n공동체와 함께\n감사와 순종으로 나아가라',
          x: 68.5, y: 42, w: 22, h: 36, fontSize: 28, fontId: 'pretendard', fontWeight: 700,
          lineHeight: 1.4, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'ways_to_give',
    category: '헌금·소식',
    name: '헌금 · 온라인 봉헌 안내 (Ways to Give)',
    desc: '정돈된 봉헌 계좌 카드 · QR 연계 · 미니멀 타이포',
    accent: '#10B981',
    previewBg: 'linear-gradient(135deg, #081512 0%, #102A24 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#081412',
      bgGradient: 'linear-gradient(135deg, #071210 0%, #0E2621 60%, #091714 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '올리브 가지', vectorId: 'olive_branch',
          x: 70, y: 10, w: 24, h: 16, color: '#34D399', strokeWidth: 3, opacity: 0.35, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '라벨',
          text: 'GENEROSITY · WAYS TO GIVE',
          x: 8, y: 18, w: 50, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.2, color: '#34D399', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '제목',
          text: '기쁨으로 드리는 예물',
          x: 8, y: 25, w: 60, h: 14, fontSize: 68, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.03, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '계좌 정보 패널',
          x: 8, y: 45, w: 54, h: 32, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(52,211,153,0.35)', radius: 22, blur: 12, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '계좌 텍스트',
          text: '십일조 · 감사 · 선교 헌금\n\n예금주 : 해성교회\n온라인 계좌번호를 이곳에 입력해 주세요',
          x: 11, y: 50, w: 48, h: 24, fontSize: 26, fontId: 'pretendard', fontWeight: 700,
          lineHeight: 1.5, color: '#ECFDF5', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'qr', name: '온라인 헌금 안내 QR',
          qrValue: 'https://haesung.church/give',
          caption: '온라인 헌금 안내',
          x: 69, y: 36, w: 20, h: 38, fg: '#064E3B', bg: '#FFFFFF', captionColor: '#A7F3D0', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '성경 구절',
          text: '각각 그 마음에 정한 대로 할 것이요 인색함으로나 억지로 하지 말지니 (고후 9:7)',
          x: 8, y: 84, w: 84, h: 6, fontSize: 20, fontId: 'pretendard', fontWeight: 500,
          color: 'rgba(236,253,245,0.6)', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'scripture_magazine',
    category: '설교·말씀',
    name: '성경 본문 매거진 카드 (라이트 크림)',
    desc: '밝은 인쇄 매거진 톤 · 세로 포인트 바 · 고가독성 명조',
    accent: '#B45309',
    previewBg: 'linear-gradient(135deg, #FAF8F3 0%, #EFECE3 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#FAF8F4',
      bgGradient: 'linear-gradient(145deg, #FBF9F5 0%, #F1EDE4 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'divider', name: '세로 강조 바',
          x: 10, y: 24, w: 0.45, h: 50, fill: '#B45309', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '말씀 위치',
          text: 'SCRIPTURE READING  ·  시편 23편 1-3절',
          x: 13.5, y: 24, w: 72, h: 5, fontSize: 21, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.14, color: '#B45309', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '성경 본문',
          text: '여호와는 나의 목자시니\n내게 부족함이 없으리로다\n그가 나를 푸른 풀밭에 누이시며\n쉴 만한 물 가로 인도하시는도다',
          x: 13.5, y: 33, w: 76, h: 40, fontSize: 54, fontId: 'maruburi', fontWeight: 700,
          letterSpacing: -0.02, lineHeight: 1.42, color: '#1C1917', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'logo', name: '해성교회 로고',
          x: 78, y: 83, w: 14, h: 8, invert: false, opacity: 0.72, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'event_promo_poster',
    category: '광고·행사',
    name: '절기 · 수련회 포스터 (스위스 그리드)',
    desc: '강렬한 포스터 구도 · 날짜/장소 배지 · 신청 CTA',
    accent: '#F43F5E',
    previewBg: 'linear-gradient(135deg, #180A10 0%, #3A1022 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#160910',
      bgGradient: 'linear-gradient(135deg, #12080E 0%, #2D0F1D 52%, #180A12 100%)',
      bgImage: '',
      readability: 'left_scrim',
      readabilityStrength: 55,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '베들레헴 별', vectorId: 'star_bethlehem',
          x: 74, y: 14, w: 18, h: 30, color: '#FDA4AF', strokeWidth: 2, opacity: 0.25, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: '일정 배지',
          text: '2026. 12. 25 (금) 오전 11:00 · 해성교회 본당',
          x: 8, y: 19, w: 48, h: 6.5, fontSize: 21, fontId: 'pretendard', fontWeight: 800,
          fill: 'rgba(244,63,94,0.22)', color: '#FDA4AF', radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '행사 타이틀',
          text: '성탄 감사\n온가족 축하예배',
          x: 8, y: 29, w: 68, h: 28, fontSize: 88, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.035, lineHeight: 1.12, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, shadow: true, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '행사 카피',
          text: '유아부 · 유치부 · 유초등부 · 장년 전 세대가 함께\n이 땅에 오신 예수님을 찬양하고 기쁨을 나눕니다.',
          x: 8, y: 61, w: 58, h: 14, fontSize: 26, fontId: 'pretendard', fontWeight: 500,
          lineHeight: 1.5, color: 'rgba(255,241,242,0.84)', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: 'CTA 버튼',
          text: '모바일 초청장으로 가족·이웃 초대하기',
          x: 8, y: 78, w: 42, h: 7.5, fontSize: 23, fontId: 'pretendard', fontWeight: 800,
          fill: '#F43F5E', color: '#FFFFFF', radius: 14, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'kids_editorial_clean',
    category: '유치부·다음세대',
    name: '유치부 모던 스토리북 (클린 파스텔)',
    desc: '촌스럽지 않은 북유럽 크림 파스텔 · 기하학 아치 · 둥근 배지',
    accent: '#EA580C',
    previewBg: 'linear-gradient(135deg, #FFFBF0 0%, #FDE6C4 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#FFFBF2',
      bgGradient: 'linear-gradient(140deg, #FFFDF7 0%, #FEF3D9 55%, #FDE4C8 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '모던 아치', vectorId: 'kids_arch',
          x: 64, y: 12, w: 30, h: 32, color: '#EA580C', strokeWidth: 4, opacity: 0.22, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: '부서 배지',
          text: 'HAESUNG KIDS · 유치부 주일예배',
          x: 8, y: 18, w: 38, h: 6.5, fontSize: 20, fontId: 'pretendard', fontWeight: 800,
          fill: '#EA580C', color: '#FFFFFF', radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '유치부 말씀 제목',
          text: '하나님이 만드신\n가장 소중한 나!',
          x: 8, y: 29, w: 66, h: 28, fontSize: 84, fontId: 'jua', fontWeight: 400,
          letterSpacing: -0.01, lineHeight: 1.18, color: '#291D14', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '암송 카드',
          x: 8, y: 63, w: 84, h: 20, fill: 'rgba(255,255,255,0.78)', borderColor: 'rgba(234,88,12,0.22)', radius: 24, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '암송 구절',
          text: '이달의 암송 말씀  |  창세기 1장 27절\n하나님이 자기 형상 곧 하나님의 형상대로 사람을 창조하시되',
          x: 11, y: 67.5, w: 78, h: 12, fontSize: 26, fontId: 'pretendard', fontWeight: 700,
          lineHeight: 1.45, color: '#432818', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'youth_swiss_poster',
    category: '유치부·다음세대',
    name: '유초등·청년 스위스 볼드 포스터',
    desc: '하이 콘트라스트 블랙+라임/화이트 타이포 · 세련된 행사 카드',
    accent: '#A3E635',
    previewBg: 'linear-gradient(135deg, #09090B 0%, #18181B 100%)',
    build: () => ({
      bgType: 'solid',
      bgColor: '#0A0A0C',
      bgGradient: 'linear-gradient(135deg, #09090B 0%, #141418 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '물결 그래픽', vectorId: 'wave_grace',
          x: 6, y: 74, w: 46, h: 14, color: '#A3E635', strokeWidth: 3.5, opacity: 0.4, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '캠프 태그',
          text: '2027 NEXTGEN SUMMER RETREAT',
          x: 8, y: 16, w: 60, h: 5, fontSize: 21, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.22, color: '#A3E635', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '메인 포스터 타이포',
          text: 'LIGHT UP\nTHE WORLD',
          x: 8, y: 24, w: 60, h: 32, fontSize: 96, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.04, lineHeight: 1.02, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: '참가 신청 배지',
          text: '7월 24일–26일 · 유초등부 여름성경학교',
          x: 8, y: 60, w: 46, h: 7.5, fontSize: 24, fontId: 'pretendard', fontWeight: 900,
          fill: '#A3E635', color: '#09090B', radius: 12, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '우측 정보 카드',
          x: 64, y: 18, w: 28, h: 64, fill: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.12)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '세부 일정',
          text: '장소\n해성교회 전 교육관\n\n대상\n유초등부 초1–6학년\n\n문의\n각 반 담임 선생님',
          x: 67.5, y: 24, w: 21, h: 52, fontSize: 23, fontId: 'pretendard', fontWeight: 600,
          lineHeight: 1.48, color: '#E4E4E7', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'announcements_grid',
    category: '헌금·소식',
    name: '주간 교회 소식 2단 보드',
    desc: '깔끔한 2컬럼 주간 광고 · 핵심 일정 분리 표시',
    accent: '#38BDF8',
    previewBg: 'linear-gradient(135deg, #0D111A 0%, #172033 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#0D111A',
      bgGradient: 'linear-gradient(135deg, #0B0F17 0%, #151E30 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'eyebrow', name: '주간 소식 헤더',
          text: 'HAESUNG WEEKLY ANNOUNCEMENTS',
          x: 7, y: 11, w: 60, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: 0.2, color: '#38BDF8', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '제목',
          text: '이번 주 해성교회 소식',
          x: 7, y: 17, w: 64, h: 11, fontSize: 56, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.03, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '소식 카드 1',
          x: 7, y: 33, w: 41, h: 52, fill: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.10)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '소식 1 텍스트',
          text: '01  성탄 축하 발표회 준비\n\n유치부·유초등부 예배 후 20분간\n교육관에서 찬양 율동 연습이 있습니다.\n\n일시 : 매주 주일 예배 직후',
          x: 10, y: 39, w: 35, h: 40, fontSize: 25, fontId: 'pretendard', fontWeight: 600,
          lineHeight: 1.5, color: '#F1F5F9', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'card', name: '소식 카드 2',
          x: 52, y: 33, w: 41, h: 52, fill: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.10)', radius: 22, blur: 8, opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'body', name: '소식 2 텍스트',
          text: '02  주중 가정 연계 미션\n\n학부모 카톡방 링크로 암송 체크와\n가정 활동 사진 1장을 올려주세요.\n\n혜택 : 확인 후 달란트 +10 자동 적립',
          x: 55, y: 39, w: 35, h: 40, fontSize: 25, fontId: 'pretendard', fontWeight: 600,
          lineHeight: 1.5, color: '#F1F5F9', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'worship_lyric_cinema',
    category: '찬양·경배',
    name: '찬양 가사 시네마 미니멀',
    desc: '하단 스크림 · 중앙 절제 타이포 · 방송실 표쥰 가독성',
    accent: '#E2E8F0',
    previewBg: 'linear-gradient(180deg, #161C2C 0%, #07090E 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#0A0D14',
      bgGradient: 'linear-gradient(160deg, #162033 0%, #0B101B 60%, #06080E 100%)',
      bgImage: '',
      readability: 'bottom_scrim',
      readabilityStrength: 70,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '십자가 워터마크', vectorId: 'cross_minimal',
          x: 45, y: 12, w: 10, h: 18, color: '#FFFFFF', strokeWidth: 2, opacity: 0.14, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '찬양 제목',
          text: 'WORSHIP · 주의 은혜라',
          x: 15, y: 31, w: 70, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 700,
          letterSpacing: 0.2, color: 'rgba(255,255,255,0.6)', align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '찬양 가사',
          text: '내 평생 살아온 길\n주의 은혜라',
          x: 10, y: 39, w: 80, h: 26, fontSize: 78, fontId: 'pretendard', fontWeight: 800,
          letterSpacing: -0.025, lineHeight: 1.28, color: '#FFFFFF', align: 'center', opacity: 1, rotate: 0, shadow: true, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'swiss_light_poster',
    category: '광고·행사',
    name: '스위스 화이트 에디토리얼 (라이트)',
    desc: '화이트 스튜디오 배경 · 잉크 블랙 타이포 · 미니멀 라인',
    accent: '#0F172A',
    previewBg: 'linear-gradient(135deg, #FFFFFF 0%, #F1F5F9 100%)',
    build: () => ({
      bgType: 'solid',
      bgColor: '#F8F8F6',
      bgGradient: 'linear-gradient(135deg, #FFFFFF 0%, #F2F2EE 100%)',
      bgImage: '',
      readability: 'none',
      readabilityStrength: 0,
      layers: [
        {
          id: mkId('l'), type: 'divider', name: '상단 헤어라인',
          x: 7, y: 14, w: 86, h: 0.3, fill: '#0F172A', opacity: 0.18, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '발행 정보',
          text: 'HAESUNG CHURCH  /  SPECIAL INVITATION',
          x: 7, y: 17, w: 60, h: 5, fontSize: 19, fontId: 'pretendard', fontWeight: 700,
          letterSpacing: 0.16, color: '#475569', align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'headline', name: '대형 타이틀',
          text: '새 생명 초청 주일\n함께 걷는 믿음의 여정',
          x: 7, y: 28, w: 78, h: 28, fontSize: 78, fontId: 'pretendard', fontWeight: 900,
          letterSpacing: -0.035, lineHeight: 1.18, color: '#0F172A', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'pill', name: '블랙 CTA',
          text: '주일 오전 11:00 · 해성교회 대예배실',
          x: 7, y: 62, w: 42, h: 7.5, fontSize: 23, fontId: 'pretendard', fontWeight: 800,
          fill: '#0F172A', color: '#FFFFFF', radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'divider', name: '하단 헤어라인',
          x: 7, y: 80, w: 86, h: 0.3, fill: '#0F172A', opacity: 0.18, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'logo', name: '해성교회 로고',
          x: 78, y: 83, w: 15, h: 8, invert: false, opacity: 0.85, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'center_led_ambient',
    category: '찬양·경배',
    name: '중앙 LED 앰비언트 무드 (배경 전용)',
    desc: '사이드 스크린에 자막이 나갈 때 중앙 LED를 채우는 감성 아트워크',
    accent: '#F59E0B',
    previewBg: 'linear-gradient(125deg, #1E140B 0%, #5B3318 50%, #121728 100%)',
    build: () => ({
      bgType: 'gradient',
      bgColor: '#120E0A',
      bgGradient: 'linear-gradient(128deg, #17100B 0%, #4A2914 45%, #1D253B 100%)',
      bgImage: '',
      readability: 'radial_vignette',
      readabilityStrength: 40,
      layers: [
        {
          id: mkId('l'), type: 'vector', name: '성전 아치', vectorId: 'arch_frame',
          x: 38, y: 12, w: 24, h: 76, color: '#FDE68A', strokeWidth: 2, opacity: 0.22, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'vector', name: '비둘기 라인', vectorId: 'dove_line',
          x: 43, y: 34, w: 14, h: 20, color: '#FEF3C7', strokeWidth: 2.2, opacity: 0.55, rotate: 0, locked: false, hidden: false
        },
        {
          id: mkId('l'), type: 'eyebrow', name: '하단 앰비언트 문구',
          text: 'HAESUNG WORSHIP · SOLI DEO GLORIA',
          x: 20, y: 82, w: 60, h: 5, fontSize: 18, fontId: 'pretendard', fontWeight: 700,
          letterSpacing: 0.34, color: 'rgba(254,243,199,0.55)', align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
        }
      ]
    })
  },
  {
    id: 'countdown_worship_hero',
    category: '모션·방송',
    name: '예배 5분 전 카운트다운 히어로',
    desc: '실시간 5분 카운트다운 + 골드 더스트 FX + 하단 흐르는 공지 티커',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'radial-gradient(circle at 50% 35%, #16243D 0%, #090E1A 65%, #05070D 100%)',
      readability: 'radial_vignette',
      readabilityStrength: 45,
      ambientFx: 'gold_dust',
      ambientStrength: 75,
      slideTransition: 'blur',
      layers: [
        { id: mkId('l'), type: 'vector', name: '배경 빛줄기', vectorId: 'sunburst', x: 35, y: 12, w: 30, h: 48, color: '#FDE68A', strokeWidth: 1.8, opacity: 0.14, rotate: 0, locked: false, hidden: false, animIn: 'zoom_in', animLoop: 'breathe', animDuration: 1.4, animDelay: 0 },
        { id: mkId('l'), type: 'eyebrow', name: '예배 대기 라벨', text: 'HAESUNG SUNDAY WORSHIP · STARTING SOON', x: 15, y: 17, w: 70, h: 5, fontSize: 22, fontId: 'pretendard', fontWeight: 800, letterSpacing: 0.22, color: '#FDE68A', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'tracking_expand', animDuration: 0.9, animDelay: 0.1 },
        { id: mkId('l'), type: 'timer', name: '5분 카운트다운', timerMode: 'countdown', timerMinutes: 5, timerLabel: '잠시 후 주일 예배가 시작됩니다', showProgress: true, x: 20, y: 27, w: 60, h: 36, fontSize: 128, fontId: 'pretendard', color: '#FFFFFF', accentColor: '#F59E0B', opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'blur_reveal', animDuration: 0.9, animDelay: 0.2 },
        { id: mkId('l'), type: 'body', name: '기도 준비 문구', text: '휴대폰은 무음으로 전환하고 기도로 예배를 준비해 주세요', x: 18, y: 69, w: 64, h: 7, fontSize: 25, fontId: 'pretendard', fontWeight: 500, lineHeight: 1.4, color: 'rgba(255,255,255,0.78)', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.8, animDelay: 0.45 },
        { id: mkId('l'), type: 'ticker', name: '하단 공지 티커', badgeText: 'WELCOME', text: '해성교회 주일예배에 오신 모든 성도님과 새가족을 진심으로 환영합니다   ·   본당 앞 주차장 및 인근 공영주차장을 이용해 주세요   ·   예배 후 1층 카페에서 따뜻한 교제가 준비되어 있습니다', speedSec: 22, fill: 'rgba(9,13,22,0.88)', badgeFill: '#F59E0B', badgeColor: '#0F172A', color: '#F8FAFC', fontSize: 24, x: 0, y: 89, w: 100, h: 8, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.7, animDelay: 0.5 }
      ]
    })
  },
  {
    id: 'kinetic_char_reveal',
    category: '모션·방송',
    name: '키네틱 글자 순차 리빌 (시네마 타이틀)',
    desc: '글자 하나씩 순차 라이즈·페이드 등장 + 골드 그라데이션 + 성전 빛줄기 FX',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'radial-gradient(circle at 50% 30%, #241C13 0%, #0F0C08 65%, #070604 100%)',
      readability: 'none',
      readabilityStrength: 0,
      ambientFx: 'light_rays',
      ambientStrength: 70,
      slideTransition: 'fade',
      layers: [
        { id: mkId('l'), type: 'shape', name: '성전 아치 라인', shapeId: 'arch', x: 30, y: 10, w: 40, h: 78, fill: 'transparent', stroke: 'rgba(253,230,138,0.22)', strokeWidth: 2, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'zoom_in', animDuration: 1.1, animDelay: 0 },
        { id: mkId('l'), type: 'eyebrow', name: '시리즈 라벨', text: '2026 HAESUNG SPECIAL SERIES', x: 15, y: 24, w: 70, h: 5, fontSize: 22, fontId: 'pretendard', fontWeight: 800, letterSpacing: 0.24, color: '#FDE68A', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'char_typewriter', animDuration: 0.4, animDelay: 0.1, animStagger: 45 },
        { id: mkId('l'), type: 'headline', name: '키네틱 메인 타이틀', text: '빛으로 오신 예수\n우리의 소망이 되시네', x: 10, y: 34, w: 80, h: 30, fontSize: 82, fontId: 'maruburi', fontWeight: 900, letterSpacing: -0.02, lineHeight: 1.24, color: '#FFFBEB', textGradient: 'gold', glowColor: '#F59E0B', glowSize: 22, align: 'center', opacity: 1, rotate: 0, shadowMode: 'deep', locked: false, hidden: false, animIn: 'char_fade_stagger', animOut: 'char_out', animDuration: 0.65, animDelay: 0.35, animStagger: 48 },
        { id: mkId('l'), type: 'divider', name: '골드 강조선', x: 43, y: 67, w: 14, h: 0.45, fill: '#F59E0B', opacity: 0.9, rotate: 0, locked: false, hidden: false, animIn: 'mask_wipe', animDuration: 0.7, animDelay: 0.85 },
        { id: mkId('l'), type: 'body', name: '본문 표기', text: '요한복음 8장 12절 · 해성교회 주일예배', x: 18, y: 72, w: 64, h: 7, fontSize: 26, fontId: 'gowun', fontWeight: 600, lineHeight: 1.4, color: 'rgba(255,251,235,0.8)', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.8, animDelay: 1.0 }
      ]
    })
  },
  {
    id: 'kinetic_in_out_loop',
    category: '모션·방송',
    name: '글자 하나씩 나왔다 들어가기 (순환 대기)',
    desc: '글자가 한 글자씩 순차 등장했다가 사라지는 무한 루프 앰비언트 슬라이드',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'radial-gradient(circle at 22% 24%, #1E1B4B 0%, #0F172A 50%, #042F2E 100%)',
      readability: 'none',
      readabilityStrength: 0,
      ambientFx: 'aurora',
      ambientStrength: 75,
      slideTransition: 'blur',
      layers: [
        { id: mkId('l'), type: 'eyebrow', name: '상단 라벨', text: 'LIVE WORSHIP ATMOSPHERE', x: 15, y: 26, w: 70, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800, letterSpacing: 0.28, color: '#38BDF8', align: 'center', opacity: 0.9, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animLoop: 'glow_pulse', animDuration: 0.8, animDelay: 0 },
        { id: mkId('l'), type: 'headline', name: '순환 키네틱 문구', text: '하나님은 당신을 사랑하십니다', x: 8, y: 40, w: 84, h: 20, fontSize: 78, fontId: 'pretendard', fontWeight: 900, letterSpacing: 0.02, lineHeight: 1.2, color: '#FFFFFF', textGradient: 'sky', glowColor: '#38BDF8', glowSize: 24, align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'char_in_out', animDuration: 3.4, animDelay: 0, animStagger: 75 },
        { id: mkId('l'), type: 'body', name: '하단 영문', text: 'GOD LOVES YOU · WELCOME TO HAESUNG CHURCH', x: 18, y: 64, w: 64, h: 6, fontSize: 22, fontId: 'pretendard', fontWeight: 600, letterSpacing: 0.16, color: 'rgba(224,242,254,0.72)', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animLoop: 'breathe', animDuration: 1.0, animDelay: 0.3 },
        { id: mkId('l'), type: 'logo', name: '해성교회 로고', x: 43, y: 82, w: 14, h: 7, invert: true, opacity: 0.72, rotate: 0, locked: false, hidden: false }
      ]
    })
  },
  {
    id: 'broadcast_lower_third',
    category: '모션·방송',
    name: '방송국 로어서드 캡션 (설교자 · 찬양팀)',
    desc: 'OBS·생방송·강단 송출용 프리미엄 로어서드 캡션 바 & 자동 와이프 모션',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'linear-gradient(145deg, #07131B 0%, #0E2433 60%, #071118 100%)',
      readability: 'bottom_scrim',
      readabilityStrength: 50,
      ambientFx: 'bokeh',
      ambientStrength: 45,
      slideTransition: 'fade',
      layers: [
        { id: mkId('l'), type: 'eyebrow', name: '방송 상태 배지', text: 'ON AIR · SUNDAY WORSHIP LIVE', x: 6, y: 8, w: 40, h: 5, fontSize: 19, fontId: 'pretendard', fontWeight: 800, letterSpacing: 0.18, color: '#38BDF8', align: 'left', opacity: 0.85, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.6, animDelay: 0 },
        { id: mkId('l'), type: 'lowerThird', name: '설교자 로어서드', ltStyle: 'broadcast', title: '담임목사 말씀 선포', subtitle: '창세기 1장 1-5절 · 태초에 하나님이 천지를 창조하시니라', accentColor: '#38BDF8', fill: 'rgba(9,13,22,0.88)', color: '#FFFFFF', x: 6, y: 74, w: 62, h: 16, fontSize: 38, fontId: 'pretendard', opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'mask_wipe', animOut: 'wipe_out', animDuration: 0.75, animDelay: 0.15 },
        { id: mkId('l'), type: 'logo', name: '우상단 워터마크', x: 80, y: 7, w: 14, h: 7, invert: true, opacity: 0.78, rotate: 0, locked: false, hidden: false }
      ]
    })
  },
  {
    id: 'bilingual_scripture_pro',
    category: '설교·말씀',
    name: '이중언어 성경 본문 (한글 + ESV/NIV)',
    desc: '개역개정과 영어 성경(또는 쉬운성경)을 품격 있게 동시 병기하는 성경 카드',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'linear-gradient(155deg, #FFFDF8 0%, #F4EEE2 100%)',
      readability: 'none',
      readabilityStrength: 0,
      ambientFx: 'none',
      ambientStrength: 0,
      slideTransition: 'fade',
      layers: [
        { id: mkId('l'), type: 'vector', name: '펼친 성경', vectorId: 'open_bible', x: 78, y: 10, w: 15, h: 18, color: '#B45309', strokeWidth: 2, opacity: 0.18, rotate: 0, locked: false, hidden: false },
        { id: mkId('l'), type: 'scripture', name: '이중언어 성경 블록', reference: '시편 23편 1절 · PSALM 23:1', primaryText: '여호와는 나의 목자시니\n내게 부족함이 없으리로다', secondaryText: 'The LORD is my shepherd; I shall not want. (ESV)', fill: 'rgba(255,255,255,0.86)', borderColor: '#E2D4BC', accentColor: '#B45309', color: '#1C1917', secondaryColor: '#57534E', fontSize: 52, fontId: 'maruburi', x: 8, y: 16, w: 84, h: 66, radius: 28, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.8, animDelay: 0.1 },
        { id: mkId('l'), type: 'logo', name: '해성교회 로고', x: 43, y: 86, w: 14, h: 7, invert: false, opacity: 0.65, rotate: 0, locked: false, hidden: false }
      ]
    })
  },
  {
    id: 'communion_meditation',
    category: '찬양·경배',
    name: '성찬식 · 기도회 딥 묵상 (보케 FX)',
    desc: '성찬 잔 라인아트 + 부드러운 블러 리빌 + 따뜻한 예배당 빛망울 보케',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'radial-gradient(circle at 50% 42%, #2B1016 0%, #14070A 60%, #090304 100%)',
      readability: 'radial_vignette',
      readabilityStrength: 55,
      ambientFx: 'bokeh',
      ambientStrength: 65,
      slideTransition: 'fade',
      layers: [
        { id: mkId('l'), type: 'vector', name: '성찬 잔', vectorId: 'chalice_bread', x: 44, y: 14, w: 12, h: 24, color: '#FDE68A', strokeWidth: 2.2, opacity: 0.85, rotate: 0, locked: false, hidden: false, animIn: 'fade_in', animLoop: 'float', animDuration: 1.1, animDelay: 0.1 },
        { id: mkId('l'), type: 'eyebrow', name: '예식 라벨', text: 'HOLY COMMUNION · 성찬예식', x: 18, y: 41, w: 64, h: 5, fontSize: 21, fontId: 'maruburi', fontWeight: 700, letterSpacing: 0.24, color: '#F59E0B', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'tracking_expand', animDuration: 0.9, animDelay: 0.25 },
        { id: mkId('l'), type: 'headline', name: '성찬 말씀', text: '이것을 행하여 나를 기념하라', x: 10, y: 49, w: 80, h: 18, fontSize: 70, fontId: 'maruburi', fontWeight: 800, letterSpacing: -0.01, lineHeight: 1.25, color: '#FFFBEB', align: 'center', opacity: 1, rotate: 0, shadowMode: 'deep', locked: false, hidden: false, animIn: 'blur_reveal', animDuration: 1.1, animDelay: 0.45 },
        { id: mkId('l'), type: 'body', name: '성경 출처', text: '고린도전서 11장 24-25절 · 조용히 묵상하며 참여합니다', x: 16, y: 72, w: 68, h: 7, fontSize: 24, fontId: 'gowun', fontWeight: 500, lineHeight: 1.5, color: 'rgba(254,243,199,0.72)', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.9, animDelay: 0.8 }
      ]
    })
  },
  {
    id: 'kids_bounce_party',
    category: '유치부·다음세대',
    name: '유치부 율동·환영 통통 바운스 타이틀',
    desc: '글자 하나씩 통통 튀는 바운스 + 외곽선 스티커 글씨 + 말풍선 도형',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'linear-gradient(135deg, #FFFBEB 0%, #FEF08A 52%, #FED7AA 100%)',
      readability: 'none',
      readabilityStrength: 0,
      ambientFx: 'none',
      ambientStrength: 0,
      slideTransition: 'zoom',
      layers: [
        { id: mkId('l'), type: 'shape', name: '장식 4각 별 좌', shapeId: 'star4', x: 8, y: 12, w: 7, h: 12, fill: '#F59E0B', stroke: 'none', opacity: 0.85, rotate: -10, locked: false, hidden: false, animIn: 'elastic_pop', animLoop: 'gentle_sway', animDuration: 0.7, animDelay: 0.1 },
        { id: mkId('l'), type: 'shape', name: '장식 하트 우', shapeId: 'heart', x: 84, y: 14, w: 8, h: 13, fill: '#FB7185', stroke: 'none', opacity: 0.85, rotate: 12, locked: false, hidden: false, animIn: 'elastic_pop', animLoop: 'heartbeat', animDuration: 0.7, animDelay: 0.2 },
        { id: mkId('l'), type: 'shape', name: '말풍선 배지', shapeId: 'bubble', x: 35, y: 14, w: 30, h: 14, fill: '#FFFFFF', stroke: '#F59E0B', strokeWidth: 4, opacity: 0.96, rotate: 0, locked: false, hidden: false, animIn: 'elastic_pop', animDuration: 0.65, animDelay: 0 },
        { id: mkId('l'), type: 'eyebrow', name: '말풍선 문구', text: '해성교회 유치부 주일예배', x: 36, y: 17.5, w: 28, h: 6, fontSize: 24, fontId: 'jua', fontWeight: 800, letterSpacing: 0.02, color: '#B45309', align: 'center', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.5, animDelay: 0.2 },
        { id: mkId('l'), type: 'headline', name: '유치부 바운스 타이틀', text: '신나게 찬양하고\n기쁘게 예배드려요!', x: 8, y: 34, w: 84, h: 32, fontSize: 82, fontId: 'jua', fontWeight: 900, letterSpacing: -0.01, lineHeight: 1.22, color: '#FFFFFF', strokeWidth: 7, strokeColor: '#D97706', shadowMode: 'soft', align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'char_fade_stagger', animDuration: 0.55, animDelay: 0.25, animStagger: 45, animEasing: 'spring' },
        { id: mkId('l'), type: 'pill', name: '하단 안내 배지', text: '두 손 꼭 모으고 선생님과 함께 시작해요', x: 24, y: 74, w: 52, h: 9, fontSize: 26, fontId: 'jua', fontWeight: 700, fill: '#166534', color: '#FFFFFF', radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animLoop: 'float', animDuration: 0.7, animDelay: 0.65 }
      ]
    })
  },
  {
    id: 'newsroom_3col_ticker',
    category: '헌금·소식',
    name: '뉴스룸 3단 주간 광고 & 흐르는 티커',
    desc: '3단 핵심 소식 카드 + 하단 무한 크롤링 공지 티커 바 (예배 전·후 광고 최적화)',
    build: () => ({
      bgType: 'gradient',
      bgGradient: 'linear-gradient(145deg, #090E1A 0%, #132038 55%, #090D16 100%)',
      readability: 'none',
      readabilityStrength: 0,
      ambientFx: 'none',
      ambientStrength: 0,
      slideTransition: 'slide_left',
      layers: [
        { id: mkId('l'), type: 'eyebrow', name: '상단 라벨', text: 'WEEKLY CHURCH NEWS · 이번 주 교회 소식', x: 6, y: 8, w: 60, h: 5, fontSize: 20, fontId: 'pretendard', fontWeight: 800, letterSpacing: 0.16, color: '#38BDF8', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'slide_right', animDuration: 0.6, animDelay: 0 },
        { id: mkId('l'), type: 'headline', name: '뉴스 제목', text: '함께 나누는 해성 소식', x: 6, y: 14, w: 65, h: 11, fontSize: 54, fontId: 'pretendard', fontWeight: 900, letterSpacing: -0.03, color: '#FFFFFF', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.65, animDelay: 0.1 },
        { id: mkId('l'), type: 'card', name: '카드 1', x: 6, y: 29, w: 28, h: 52, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(56,189,248,0.32)', radius: 22, blur: 12, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.65, animDelay: 0.18 },
        { id: mkId('l'), type: 'body', name: '소식 1', text: '01  새가족 환영\n\n예배 후 1층 새가족실에서\n따뜻한 다과와 교제가\n준비되어 있습니다.', x: 8.5, y: 34, w: 23, h: 42, fontSize: 24, fontId: 'pretendard', fontWeight: 600, lineHeight: 1.55, color: '#F1F5F9', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.6, animDelay: 0.32 },
        { id: mkId('l'), type: 'card', name: '카드 2', x: 36, y: 29, w: 28, h: 52, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(245,158,11,0.32)', radius: 22, blur: 12, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.65, animDelay: 0.28 },
        { id: mkId('l'), type: 'body', name: '소식 2', text: '02  성탄 감사 예배\n\n12월 25일(금) 오전 11시\n해성교회 본당에서\n온가족 예배로 드립니다.', x: 38.5, y: 34, w: 23, h: 42, fontSize: 24, fontId: 'pretendard', fontWeight: 600, lineHeight: 1.55, color: '#F1F5F9', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.6, animDelay: 0.42 },
        { id: mkId('l'), type: 'card', name: '카드 3', x: 66, y: 29, w: 28, h: 52, fill: 'rgba(255,255,255,0.06)', borderColor: 'rgba(52,211,153,0.32)', radius: 22, blur: 12, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.65, animDelay: 0.38 },
        { id: mkId('l'), type: 'body', name: '소식 3', text: '03  교사 · 봉사자 모집\n\n다음세대와 찬양팀을\n함께 섬길 귀한 동역자를\n기다립니다.', x: 68.5, y: 34, w: 23, h: 42, fontSize: 24, fontId: 'pretendard', fontWeight: 600, lineHeight: 1.55, color: '#F1F5F9', align: 'left', opacity: 1, rotate: 0, shadow: false, locked: false, hidden: false, animIn: 'fade_in', animDuration: 0.6, animDelay: 0.52 },
        { id: mkId('l'), type: 'ticker', name: '뉴스 티커 바', badgeText: 'NOTICE', text: '수요예배 매주 수요일 오후 7:30   ·   금요기도회 매주 금요일 오후 8:30   ·   유치부 성탄 발표회 연습은 예배 후 2층 유치부실에서 진행됩니다', speedSec: 20, fill: 'rgba(6,10,18,0.92)', badgeFill: '#0EA5E9', badgeColor: '#FFFFFF', color: '#E2E8F0', fontSize: 23, x: 0, y: 89, w: 100, h: 8, opacity: 1, rotate: 0, locked: false, hidden: false, animIn: 'rise_up', animDuration: 0.6, animDelay: 0.5 }
      ]
    })
  }
];

export const AUTO_DECK_THEMES = {
  editorial_dark: {
    label: '에디토리얼 다크',
    bgGradient: 'linear-gradient(122deg, #0A0D14 0%, #151E2E 58%, #0E131D 100%)',
    accent: '#38BDF8',
    textColor: '#FFFFFF',
    subColor: 'rgba(255,255,255,0.78)',
    pillBg: '#0EA5E9',
    pillText: '#FFFFFF',
    cardBg: 'rgba(255,255,255,0.05)',
    cardBorder: 'rgba(255,255,255,0.14)',
    invertLogo: true
  },
  warm_sanctuary: {
    label: '웜 생츄어리',
    bgGradient: 'linear-gradient(135deg, #110E0B 0%, #271E16 55%, #120F0C 100%)',
    accent: '#E2C285',
    textColor: '#FFFDF8',
    subColor: 'rgba(255,253,248,0.78)',
    pillBg: '#D4A853',
    pillText: '#14100B',
    cardBg: 'rgba(255,253,248,0.06)',
    cardBorder: 'rgba(226,194,133,0.28)',
    invertLogo: true
  },
  swiss_light: {
    label: '스위스 라이트',
    bgGradient: 'linear-gradient(145deg, #FAFAF8 0%, #EFEFEA 100%)',
    accent: '#0F172A',
    textColor: '#0F172A',
    subColor: '#475569',
    pillBg: '#0F172A',
    pillText: '#FFFFFF',
    cardBg: 'rgba(255,255,255,0.85)',
    cardBorder: 'rgba(15,23,42,0.12)',
    invertLogo: false
  },
  kids_pastel: {
    label: '유치부 클린 파스텔',
    bgGradient: 'linear-gradient(140deg, #FFFDF7 0%, #FEF3D9 55%, #FDE5C8 100%)',
    accent: '#EA580C',
    textColor: '#291D14',
    subColor: '#5C4030',
    pillBg: '#EA580C',
    pillText: '#FFFFFF',
    cardBg: 'rgba(255,255,255,0.82)',
    cardBorder: 'rgba(234,88,12,0.22)',
    invertLogo: false
  }
};

export function composeAutoProDeck({
  mode = 'event', // 'event' | 'sermon'
  themeId = 'editorial_dark',
  eyebrow = '',
  headline = '',
  subcopy = '',
  cta = '',
  qrUrl = '',
  pointsRaw = ''
}) {
  const th = AUTO_DECK_THEMES[themeId] || AUTO_DECK_THEMES.editorial_dark;
  const ts = Date.now();
  const slides = [];
  const cleanTitle = headline.trim() || (mode === 'event' ? '해성교회 특별 초청 예배' : '오늘의 주일 말씀');

  // Slide 1: 메인 히어로 카드
  const heroLayers = [
    {
      id: mkId('l'), type: 'divider', name: '포인트 선',
      x: 7, y: 20, w: 5.5, h: 0.5, fill: th.accent, opacity: 1, rotate: 0, locked: false, hidden: false
    },
    {
      id: mkId('l'), type: 'eyebrow', name: '아이브로우',
      text: (eyebrow.trim() || (mode === 'event' ? 'HAESUNG CHURCH EVENT' : 'SUNDAY WORSHIP MESSAGE')).toUpperCase(),
      x: 7, y: 23, w: 62, h: 5, fontSize: 21, fontId: 'pretendard', fontWeight: 800,
      letterSpacing: 0.18, color: th.accent, align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
    },
    {
      id: mkId('l'), type: 'headline', name: '메인 헤드라인',
      text: cleanTitle,
      x: 7, y: 30, w: qrUrl.trim() ? 56 : 74, h: 26, fontSize: 78, fontId: themeId === 'warm_sanctuary' ? 'maruburi' : 'pretendard', fontWeight: 900,
      letterSpacing: -0.03, lineHeight: 1.15, color: th.textColor, align: 'left', opacity: 1, rotate: 0, shadow: th.invertLogo, locked: false, hidden: false
    }
  ];

  if (cta.trim()) {
    heroLayers.push({
      id: mkId('l'), type: 'pill', name: '핵심 CTA',
      text: cta.trim(),
      x: 7, y: 60, w: 46, h: 7.5, fontSize: 23, fontId: 'pretendard', fontWeight: 800,
      fill: th.pillBg, color: th.pillText, radius: 999, align: 'center', opacity: 1, rotate: 0, locked: false, hidden: false
    });
  }

  if (subcopy.trim()) {
    heroLayers.push({
      id: mkId('l'), type: 'body', name: '상세 안내',
      text: subcopy.trim(),
      x: 7, y: cta.trim() ? 71 : 60, w: qrUrl.trim() ? 54 : 74, h: 15, fontSize: 25, fontId: 'pretendard', fontWeight: 500,
      lineHeight: 1.5, color: th.subColor, align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
    });
  }

  if (qrUrl.trim()) {
    heroLayers.push(
      {
        id: mkId('l'), type: 'card', name: 'QR 카드',
        x: 68, y: 22, w: 24, h: 56, fill: th.cardBg, borderColor: th.cardBorder, radius: 24, blur: 12, opacity: 1, rotate: 0, locked: false, hidden: false
      },
      {
        id: mkId('l'), type: 'qr', name: '안내 QR',
        qrValue: qrUrl.trim(),
        caption: '카메라로 스캔하세요',
        x: 70.5, y: 27, w: 19, h: 38, fg: '#0F172A', bg: '#FFFFFF', captionColor: th.accent, opacity: 1, rotate: 0, locked: false, hidden: false
      }
    );
  } else {
    heroLayers.push({
      id: mkId('l'), type: 'logo', name: '해성교회 로고',
      x: 77, y: 82, w: 16, h: 9, invert: th.invertLogo, opacity: 0.8, rotate: 0, locked: false, hidden: false
    });
  }

  slides.push({
    id: `pro_auto_${ts}_0`,
    header: eyebrow.trim() || cleanTitle,
    text: cleanTitle,
    sub: subcopy.trim(),
    captionText: `${cleanTitle}${cta.trim() ? `\n${cta.trim()}` : ''}`,
    hideDefaultText: true,
    proCanvas: {
      bgType: 'gradient',
      bgColor: '#0A0D14',
      bgGradient: th.bgGradient,
      bgImage: '',
      readability: th.invertLogo ? 'left_scrim' : 'none',
      readabilityStrength: th.invertLogo ? 45 : 0,
      layers: heroLayers
    }
  });

  // 추가 대지/안내 항목들 (줄바꿈 기준 각 슬라이드 자동 생성)
  const extraLines = String(pointsRaw || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  extraLines.forEach((line, idx) => {
    const numStr = String(idx + 1).padStart(2, '0');
    slides.push({
      id: `pro_auto_${ts}_${idx + 1}`,
      header: `${cleanTitle} (${numStr})`,
      text: line,
      sub: eyebrow.trim(),
      captionText: `${numStr}. ${line}`,
      hideDefaultText: true,
      proCanvas: {
        bgType: 'gradient',
        bgColor: '#0A0D14',
        bgGradient: th.bgGradient,
        bgImage: '',
        readability: 'none',
        readabilityStrength: 0,
        layers: [
          {
            id: mkId('l'), type: 'eyebrow', name: '단계 번호',
            text: `${mode === 'event' ? 'DETAIL' : 'POINT'} ${numStr}  ·  ${cleanTitle.split('\n')[0]}`,
            x: 9, y: 24, w: 80, h: 5, fontSize: 22, fontId: 'pretendard', fontWeight: 800,
            letterSpacing: 0.16, color: th.accent, align: 'left', opacity: 1, rotate: 0, locked: false, hidden: false
          },
          {
            id: mkId('l'), type: 'divider', name: '가로선',
            x: 9, y: 31, w: 12, h: 0.45, fill: th.accent, opacity: 0.8, rotate: 0, locked: false, hidden: false
          },
          {
            id: mkId('l'), type: 'headline', name: '핵심 내용',
            text: line,
            x: 9, y: 36, w: 82, h: 36, fontSize: 64, fontId: themeId === 'warm_sanctuary' ? 'maruburi' : 'pretendard', fontWeight: 800,
            letterSpacing: -0.025, lineHeight: 1.32, color: th.textColor, align: 'left', opacity: 1, rotate: 0, shadow: th.invertLogo, locked: false, hidden: false
          },
          {
            id: mkId('l'), type: 'logo', name: '해성교회 로고',
            x: 78, y: 83, w: 15, h: 8, invert: th.invertLogo, opacity: 0.72, rotate: 0, locked: false, hidden: false
          }
        ]
      }
    });
  });

  return slides;
}

// =====================================================================
// 5. 공유 1920x1080 Pro Canvas 렌더러 (Pro Studio · 송출창 · 썸네일 100% 동일 출력)
// =====================================================================
function ProQrSvgBlock({ value, fg = '#0F172A', bg = '#FFFFFF', caption = '', captionColor = '#FDE68A', scaleFactor = 1 }) {
  const svgHtml = useMemo(() => qrMatrixToSvgMarkup(value || 'https://haesung.church', 240, fg, bg), [value, fg, bg]);
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
      <div
        className="w-full flex-1 min-h-0 rounded-2xl overflow-hidden shadow-xl flex items-center justify-center p-2"
        style={{ backgroundColor: bg }}
      >
        <div
          className="w-full h-full [&>svg]:w-full [&>svg]:h-full [&>svg]:object-contain"
          dangerouslySetInnerHTML={{ __html: svgHtml }}
        />
      </div>
      {caption && (
        <div
          style={{ color: captionColor, fontSize: `${Math.max(9, Math.round(20 * scaleFactor))}px` }}
          className="font-bold tracking-tight text-center leading-tight truncate max-w-full"
        >
          {caption}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 실시간 카운트다운 / 예배 시계 위젯 (1초 틱 자동 갱신)
// =====================================================================
function ProLiveTimerBlock({ layer, fontObj, fSize, scaleFactor, isMini }) {
  const mode = layer.timerMode || 'countdown';
  const totalSec = Math.max(10, Math.round((Number(layer.timerMinutes) || 5) * 60));
  const [remainSec, setRemainSec] = useState(totalSec);
  const [nowClock, setNowClock] = useState(() => new Date());

  useEffect(() => {
    setRemainSec(totalSec);
  }, [totalSec, mode]);

  useEffect(() => {
    if (isMini) return undefined;
    const t = setInterval(() => {
      if (mode === 'clock') setNowClock(new Date());
      else setRemainSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [mode, isMini]);

  const mm = String(Math.floor(remainSec / 60)).padStart(2, '0');
  const ss = String(remainSec % 60).padStart(2, '0');
  const pct = totalSec > 0 ? Math.max(0, Math.min(100, (remainSec / totalSec) * 100)) : 0;

  const hh24 = nowClock.getHours();
  const ampm = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = String(hh24 % 12 || 12).padStart(2, '0');
  const cMin = String(nowClock.getMinutes()).padStart(2, '0');
  const cSec = String(nowClock.getSeconds()).padStart(2, '0');

  const accent = layer.accentColor || '#F59E0B';
  const displayStr = mode === 'clock' ? `${hh12}:${cMin}:${cSec}` : `${mm}:${ss}`;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-center gap-2">
      <div className="flex items-baseline justify-center gap-3">
        {mode === 'clock' && (
          <span
            style={{ fontSize: `${Math.max(9, Math.round(fSize * 0.28))}px`, color: accent }}
            className="font-mono font-black tracking-widest"
          >
            {ampm}
          </span>
        )}
        <span
          style={{
            fontFamily: fontObj.family,
            fontSize: `${fSize}px`,
            color: layer.color || '#FFFFFF',
            fontVariantNumeric: 'tabular-nums',
            textShadow: `0 8px 36px rgba(0,0,0,0.55), 0 0 ${Math.round(28 * scaleFactor)}px ${accent}55`
          }}
          className="font-black tracking-tight leading-none"
        >
          {displayStr}
        </span>
      </div>

      {mode === 'countdown' && layer.showProgress !== false && (
        <div
          style={{ height: `${Math.max(2, Math.round(7 * scaleFactor))}px`, borderRadius: '999px' }}
          className="w-[72%] bg-white/15 overflow-hidden mt-1"
        >
          <div
            style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${accent}, #FEF08A)` }}
            className="h-full transition-all duration-1000 ease-linear"
          />
        </div>
      )}

      {layer.timerLabel && (
        <div
          style={{ fontSize: `${Math.max(8, Math.round(26 * scaleFactor))}px`, color: 'rgba(255,255,255,0.82)' }}
          className="font-semibold tracking-wide mt-1 truncate max-w-full"
        >
          {layer.timerLabel}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 실시간 앰비언트 배경 파티클 FX (CSS GPU 가속 · 60fps)
// =====================================================================
const FX_SEEDS = Array.from({ length: 24 }, (_, i) => {
  const r1 = Math.abs(Math.sin((i + 1) * 19.13) * 10000) % 1;
  const r2 = Math.abs(Math.sin((i + 5) * 43.71) * 10000) % 1;
  const r3 = Math.abs(Math.sin((i + 11) * 71.37) * 10000) % 1;
  return { id: i, x: +(r1 * 96 + 2).toFixed(1), y: +(r2 * 94 + 2).toFixed(1), s: +(r3 * 1 + 0.4).toFixed(2), dur: +(5 + r2 * 8).toFixed(1), delay: +(-(r1 * 8)).toFixed(1) };
});

function ProAmbientFxOverlay({ fx = 'none', strength = 65, isMini = false }) {
  if (!fx || fx === 'none' || isMini) return null;
  const op = Math.max(0.1, Math.min(1, (Number(strength) || 65) / 100));

  if (fx === 'aurora') {
    return (
      <div style={{ opacity: op }} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
        <div
          style={{
            background: 'radial-gradient(ellipse 65% 45% at 30% 25%, rgba(56,189,248,0.34), transparent 70%), radial-gradient(ellipse 60% 45% at 75% 70%, rgba(168,85,247,0.30), transparent 70%)',
            animation: 'proAuroraShift 12s ease-in-out infinite alternate'
          }}
          className="absolute -inset-[18%] blur-3xl"
        />
      </div>
    );
  }

  if (fx === 'light_rays') {
    return (
      <div style={{ opacity: op }} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
        <div
          style={{
            background: 'conic-gradient(from 195deg at 50% -15%, transparent 0deg, rgba(253,230,138,0.22) 14deg, transparent 28deg, rgba(255,255,255,0.16) 42deg, transparent 60deg, rgba(253,230,138,0.18) 76deg, transparent 92deg)',
            animation: 'proRaySway 9s ease-in-out infinite alternate'
          }}
          className="absolute inset-0"
        />
      </div>
    );
  }

  if (fx === 'bokeh') {
    return (
      <div style={{ opacity: op }} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
        {FX_SEEDS.slice(0, 12).map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${Math.round(48 + p.s * 95)}px`,
              height: `${Math.round(48 + p.s * 95)}px`,
              background: p.id % 2 === 0 ? 'radial-gradient(circle, rgba(253,230,138,0.26) 0%, transparent 72%)' : 'radial-gradient(circle, rgba(125,211,252,0.22) 0%, transparent 72%)',
              animation: `proFloatLoop ${p.dur + 2}s ease-in-out ${p.delay}s infinite alternate`
            }}
            className="absolute rounded-full blur-md"
          />
        ))}
      </div>
    );
  }

  if (fx === 'snow') {
    return (
      <div style={{ opacity: op }} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
        {FX_SEEDS.map((p) => (
          <span
            key={p.id}
            style={{
              left: `${p.x}%`,
              top: '-24px',
              width: `${Math.round(4 + p.s * 7)}px`,
              height: `${Math.round(4 + p.s * 7)}px`,
              background: 'radial-gradient(circle, #FFFFFF 0%, rgba(255,255,255,0) 75%)',
              animation: `proSnowDrop ${p.dur + 3}s linear ${p.delay}s infinite`
            }}
            className="absolute rounded-full"
          />
        ))}
      </div>
    );
  }

  // gold_dust
  return (
    <div style={{ opacity: op }} className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
      {FX_SEEDS.map((p) => (
        <span
          key={p.id}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${Math.round(3 + p.s * 6)}px`,
            height: `${Math.round(3 + p.s * 6)}px`,
            background: '#FEF08A',
            boxShadow: '0 0 12px rgba(245,158,11,0.85)',
            animation: `proDustRise ${p.dur + 2}s ease-in-out ${p.delay}s infinite`
          }}
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
}

// =====================================================================
// 키네틱 글자 / 단어 단위 모션 렌더러 (글자 하나씩 타이핑·순차·나왔다 들어가기·역순 퇴장)
// =====================================================================
function resolveEasingCss(easingId) {
  const found = ANIM_EASING_PRESETS.find((e) => e.id === easingId);
  return found ? found.css : 'cubic-bezier(0.16, 1, 0.3, 1)';
}

function KineticTextRenderer({ text, layer, isOutPhase, isMini, textStyleObj }) {
  const raw = String(text || '');
  const animIn = layer.animIn || 'none';
  const animOut = layer.animOut || 'none';
  const animLoop = layer.animLoop || 'none';
  const dur = Math.max(0.15, Number(layer.animDuration) || 0.7);
  const delayBase = Math.max(0, Number(layer.animDelay) || 0);
  const staggerMs = Math.max(15, Math.min(250, Number(layer.animStagger) || 50));
  const easeCss = resolveEasingCss(layer.animEasing);

  const isCharOut = isOutPhase && animOut === 'char_out';
  const isCharMode = !isMini && (isCharOut || ['char_typewriter', 'char_fade_stagger', 'char_in_out'].includes(animIn));
  const isWordMode = !isMini && !isCharOut && animIn === 'word_pop_stagger';

  // 무한 흐르는 전광판 글자 (Marquee)
  if (!isMini && animLoop === 'marquee' && !isOutPhase) {
    const speedSec = Math.max(4, Math.round(dur * 14));
    return (
      <div className="w-full h-full overflow-hidden flex items-center">
        <div
          style={{ animation: `proTickerScroll ${speedSec}s linear infinite` }}
          className="inline-flex whitespace-nowrap gap-16 shrink-0"
        >
          <span style={textStyleObj}>{raw}</span>
          <span style={textStyleObj}>{raw}</span>
        </div>
      </div>
    );
  }

  // 글자 하나씩 애니메이션 (타이핑 / 순차 페이드·라이즈 / 나왔다 들어가기 순환 / 역순 퇴장)
  if (isCharMode) {
    const lines = raw.split('\n');
    const totalChars = raw.replace(/\n/g, '').length;
    let runningIdx = 0;

    return (
      <span style={textStyleObj} className="inline">
        {lines.map((line, li) => {
          const chars = Array.from(line);
          return (
            <React.Fragment key={li}>
              {li > 0 && <br />}
              {chars.map((ch, ci) => {
                const idx = runningIdx++;
                if (ch === ' ') return <span key={ci}> </span>;

                let animCss = 'none';
                if (isCharOut) {
                  const revDelay = (Math.max(0, totalChars - 1 - idx) * staggerMs) / 1000;
                  animCss = `proCharExit ${Math.min(0.55, dur)}s ${easeCss} ${revDelay.toFixed(3)}s both`;
                } else if (animIn === 'char_typewriter') {
                  const d = delayBase + (idx * staggerMs) / 1000;
                  animCss = `proCharType 0.06s steps(1, end) ${d.toFixed(3)}s both`;
                } else if (animIn === 'char_in_out') {
                  const cycleDur = Math.max(2.2, dur);
                  const d = delayBase + (idx * staggerMs) / 1000;
                  animCss = `proCharInOut ${cycleDur}s ${easeCss} ${d.toFixed(3)}s infinite both`;
                } else {
                  const d = delayBase + (idx * staggerMs) / 1000;
                  animCss = `proCharRise ${dur}s ${easeCss} ${d.toFixed(3)}s both`;
                }

                return (
                  <span
                    key={ci}
                    style={{
                      display: 'inline-block',
                      animation: animCss
                    }}
                  >
                    {ch}
                  </span>
                );
              })}
            </React.Fragment>
          );
        })}
        {!isCharOut && animIn === 'char_typewriter' && (
          <span
            style={{
              display: 'inline-block',
              width: '0.09em',
              height: '0.88em',
              marginLeft: '0.08em',
              verticalAlign: '-0.08em',
              backgroundColor: layer.color || '#38BDF8',
              animation: 'proCursorBlink 0.85s step-end infinite'
            }}
          />
        )}
      </span>
    );
  }

  // 단어별 리듬 등장
  if (isWordMode) {
    const lines = raw.split('\n');
    let wordIdx = 0;
    return (
      <span style={textStyleObj} className="inline">
        {lines.map((line, li) => {
          const words = line.split(/(\s+)/);
          return (
            <React.Fragment key={li}>
              {li > 0 && <br />}
              {words.map((w, wi) => {
                if (!w.trim()) return <span key={wi}>{w}</span>;
                const d = delayBase + (wordIdx++ * (staggerMs * 1.9)) / 1000;
                return (
                  <span
                    key={wi}
                    style={{
                      display: 'inline-block',
                      animation: `proWordPop ${dur}s ${easeCss} ${d.toFixed(3)}s both`
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </React.Fragment>
          );
        })}
      </span>
    );
  }

  return <span style={textStyleObj}>{raw}</span>;
}

// =====================================================================
// 5. ProSlideRenderer — 16:9 고화질 캔버스 · 모션 · 도형 · 방송 위젯 통합 렌더러
// =====================================================================
const PRO_STUDIO_KEYFRAMES_CSS = `
@keyframes proFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes proFadeOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes proRiseUp { from { opacity: 0; transform: translate3d(0, 44px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes proDropDown { from { opacity: 0; transform: translate3d(0, -44px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes proSlideLeft { from { opacity: 0; transform: translate3d(72px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes proSlideRight { from { opacity: 0; transform: translate3d(-72px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
@keyframes proZoomIn { from { opacity: 0; transform: scale(0.82); } to { opacity: 1; transform: scale(1); } }
@keyframes proZoomOut { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.84); } }
@keyframes proBlurReveal { from { opacity: 0; filter: blur(18px); transform: scale(1.06); } to { opacity: 1; filter: blur(0px); transform: scale(1); } }
@keyframes proBlurOut { from { opacity: 1; filter: blur(0px); transform: scale(1); } to { opacity: 0; filter: blur(16px); transform: scale(0.95); } }
@keyframes proMaskWipe { from { clip-path: inset(0 100% 0 0); opacity: 0.2; } to { clip-path: inset(0 0 0 0); opacity: 1; } }
@keyframes proWipeOut { from { clip-path: inset(0 0 0 0); opacity: 1; } to { clip-path: inset(0 0 0 100%); opacity: 0; } }
@keyframes proElasticPop { 0% { opacity: 0; transform: scale(0.55); } 65% { opacity: 1; transform: scale(1.07); } 84% { transform: scale(0.97); } 100% { opacity: 1; transform: scale(1); } }
@keyframes proFlip3d { from { opacity: 0; transform: perspective(900px) rotateX(-68deg); } to { opacity: 1; transform: perspective(900px) rotateX(0deg); } }
@keyframes proTrackingExpand { from { opacity: 0; letter-spacing: -0.06em; filter: blur(6px); } to { opacity: 1; filter: blur(0px); } }
@keyframes proSinkDown { from { opacity: 1; transform: translate3d(0, 0, 0); } to { opacity: 0; transform: translate3d(0, 44px, 0); } }
@keyframes proCharType { from { opacity: 0; } to { opacity: 1; } }
@keyframes proCharRise { from { opacity: 0; transform: translate3d(0, 26px, 0) scale(0.92); filter: blur(4px); } to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0px); } }
@keyframes proCharExit { from { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0px); } to { opacity: 0; transform: translate3d(0, -20px, 0) scale(0.88); filter: blur(5px); } }
@keyframes proCharInOut {
  0% { opacity: 0; transform: translate3d(0, 24px, 0); filter: blur(4px); }
  18% { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0px); }
  66% { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0px); }
  84% { opacity: 0; transform: translate3d(0, -22px, 0); filter: blur(4px); }
  100% { opacity: 0; transform: translate3d(0, -22px, 0); filter: blur(4px); }
}
@keyframes proWordPop { from { opacity: 0; transform: translate3d(0, 22px, 0) scale(0.88); } to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); } }
@keyframes proCursorBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
@keyframes proFloatLoop { 0%, 100% { transform: translate3d(0, 0, 0); } 50% { transform: translate3d(0, -10px, 0); } }
@keyframes proBreatheLoop { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
@keyframes proGlowPulse { 0%, 100% { filter: drop-shadow(0 0 6px rgba(253,230,138,0.35)); } 50% { filter: drop-shadow(0 0 22px rgba(56,189,248,0.85)); } }
@keyframes proShimmerSweep { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.32); } }
@keyframes proGentleSway { 0%, 100% { transform: rotate(-2.2deg); } 50% { transform: rotate(2.2deg); } }
@keyframes proHeartbeat { 0%, 100% { transform: scale(1); } 16% { transform: scale(1.08); } 32% { transform: scale(0.99); } 48% { transform: scale(1.06); } 68% { transform: scale(1); } }
@keyframes proTickerScroll { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(-50%, 0, 0); } }
@keyframes proSnowDrop { from { transform: translate3d(0, -24px, 0); } to { transform: translate3d(28px, 1120px, 0); } }
@keyframes proDustRise { 0% { opacity: 0; transform: translate3d(0, 40px, 0); } 35% { opacity: 0.9; } 100% { opacity: 0; transform: translate3d(22px, -90px, 0); } }
@keyframes proAuroraShift { 0% { transform: translate3d(-4%, -3%, 0) rotate(-3deg); } 100% { transform: translate3d(4%, 3%, 0) rotate(3deg); } }
@keyframes proRaySway { 0% { transform: rotate(-4deg) scale(1.04); opacity: 0.7; } 100% { transform: rotate(4deg) scale(1.08); opacity: 1; } }
@keyframes proSlideCurtain { from { clip-path: inset(0 50% 0 50%); opacity: 0.2; } to { clip-path: inset(0 0 0 0); opacity: 1; } }
`;

function computeLayerAnimCss(layer, isOutPhase, isMini) {
  if (isMini) return 'none';
  const ease = resolveEasingCss(layer.animEasing);
  const dur = Math.max(0.15, Number(layer.animDuration) || 0.7);
  const delay = Math.max(0, Number(layer.animDelay) || 0);

  if (isOutPhase) {
    const outMap = {
      fade_out: `proFadeOut ${dur}s ${ease} both`,
      sink_down: `proSinkDown ${dur}s ${ease} both`,
      zoom_out: `proZoomOut ${dur}s ${ease} both`,
      blur_out: `proBlurOut ${dur}s ${ease} both`,
      wipe_out: `proWipeOut ${dur}s ${ease} both`
    };
    return outMap[layer.animOut] || 'none';
  }

  const parts = [];
  const inMap = {
    fade_in: `proFadeIn ${dur}s ${ease} ${delay}s both`,
    rise_up: `proRiseUp ${dur}s ${ease} ${delay}s both`,
    drop_down: `proDropDown ${dur}s ${ease} ${delay}s both`,
    slide_left: `proSlideLeft ${dur}s ${ease} ${delay}s both`,
    slide_right: `proSlideRight ${dur}s ${ease} ${delay}s both`,
    zoom_in: `proZoomIn ${dur}s ${ease} ${delay}s both`,
    blur_reveal: `proBlurReveal ${dur}s ${ease} ${delay}s both`,
    mask_wipe: `proMaskWipe ${dur}s ${ease} ${delay}s both`,
    elastic_pop: `proElasticPop ${dur}s ${ease} ${delay}s both`,
    flip_3d: `proFlip3d ${dur}s ${ease} ${delay}s both`,
    tracking_expand: `proTrackingExpand ${dur}s ${ease} ${delay}s both`
  };
  if (inMap[layer.animIn]) parts.push(inMap[layer.animIn]);

  // 자동 퇴장 예약 (outAfterSec > 0이고 char_out이 아닐 때)
  const outAfter = Number(layer.animOutAfterSec) || 0;
  if (outAfter > 0 && layer.animOut && layer.animOut !== 'none' && layer.animOut !== 'char_out') {
    const outDelay = delay + dur + outAfter;
    const outKey = {
      fade_out: 'proFadeOut',
      sink_down: 'proSinkDown',
      zoom_out: 'proZoomOut',
      blur_out: 'proBlurOut',
      wipe_out: 'proWipeOut'
    }[layer.animOut];
    if (outKey) parts.push(`${outKey} ${dur}s ${ease} ${outDelay}s forwards`);
  }

  const loopDelay = delay + dur;
  const loopMap = {
    float: `proFloatLoop 3.6s ease-in-out ${loopDelay}s infinite`,
    breathe: `proBreatheLoop 4.2s ease-in-out ${loopDelay}s infinite`,
    glow_pulse: `proGlowPulse 2.8s ease-in-out ${loopDelay}s infinite`,
    shimmer: `proShimmerSweep 2.6s ease-in-out ${loopDelay}s infinite`,
    gentle_sway: `proGentleSway 3.0s ease-in-out ${loopDelay}s infinite`,
    heartbeat: `proHeartbeat 2.2s ease-in-out ${loopDelay}s infinite`
  };
  if (loopMap[layer.animLoop]) parts.push(loopMap[layer.animLoop]);

  return parts.length ? parts.join(', ') : 'none';
}

export function ProSlideRenderer({
  proCanvas,
  wordmarkSrc,
  isMini = false,
  selectedLayerId = '',
  editingLayerId = '',
  onSelectLayer,
  onStartDragLayer,
  onStartResizeLayer,
  onStartInlineEdit,
  onInlineTextChange,
  onEndInlineEdit,
  snapGuides = null,
  showSafeArea = false,
  animReplayKey = 0,
  animPhase = 'in'
}) {
  if (!proCanvas) return null;

  const scaleFactor = isMini ? 0.24 : 1;
  const isImageBg = proCanvas.bgType === 'image' && Boolean(proCanvas.bgImage);
  const bgStyle = isImageBg
    ? { background: '#0B0F17' }
    : proCanvas.bgType === 'solid'
    ? { background: proCanvas.bgColor || '#0B0F17' }
    : { background: proCanvas.bgGradient || 'linear-gradient(135deg, #0B0F17 0%, #192436 100%)' };

  const slideTransMap = {
    fade: 'proFadeIn 0.55s ease-out both',
    blur: 'proBlurReveal 0.65s cubic-bezier(0.16,1,0.3,1) both',
    slide_left: 'proSlideLeft 0.55s cubic-bezier(0.16,1,0.3,1) both',
    zoom: 'proZoomIn 0.55s cubic-bezier(0.16,1,0.3,1) both',
    curtain: 'proSlideCurtain 0.65s cubic-bezier(0.16,1,0.3,1) both'
  };
  const slideAnimCss = !isMini && proCanvas.slideTransition && slideTransMap[proCanvas.slideTransition]
    ? slideTransMap[proCanvas.slideTransition]
    : 'none';

  const scrimStyle = computeReadabilityOverlay(proCanvas.readability, proCanvas.readabilityStrength);
  const layers = Array.isArray(proCanvas.layers) ? proCanvas.layers : [];
  const interactive = Boolean(onSelectLayer && !isMini);
  const isOutPhase = !isMini && animPhase === 'out';

  return (
    <div
      key={`stage_${animReplayKey}`}
      style={{ ...bgStyle, animation: slideAnimCss }}
      onPointerDown={(e) => {
        if (interactive && e.target === e.currentTarget) onSelectLayer('');
      }}
      className="w-full h-full relative overflow-hidden select-none"
    >
      <style>{PRO_STUDIO_KEYFRAMES_CSS}</style>

      {/* 배경 이미지 + 실시간 필터(블러/밝기/채도) */}
      {isImageBg && (
        <div
          style={{
            backgroundImage: `url(${proCanvas.bgImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: `blur(${Math.round((Number(proCanvas.bgBlur) || 0) * scaleFactor)}px) brightness(${proCanvas.bgBrightness ?? 100}%) saturate(${proCanvas.bgSaturate ?? 100}%)`,
            transform: (Number(proCanvas.bgBlur) || 0) > 0 ? 'scale(1.06)' : 'none'
          }}
          className="absolute inset-0 pointer-events-none z-0"
        />
      )}

      {/* Readability 스크림 레이어 */}
      {scrimStyle && <div style={scrimStyle} className="absolute inset-0 pointer-events-none z-[1]" />}

      {/* 실시간 앰비언트 배경 파티클 FX */}
      <ProAmbientFxOverlay fx={proCanvas.ambientFx} strength={proCanvas.ambientStrength} isMini={isMini} />

      {/* 레이어 스택 렌더링 */}
      {layers.map((layer) => {
        if (layer.hidden) return null;
        const isSel = interactive && selectedLayerId === layer.id;
        const isEditing = interactive && editingLayerId === layer.id;
        const fontObj = FONT_OPTIONS_V5.find((f) => f.id === layer.fontId) || FONT_OPTIONS_V5[0];
        const fSize = Math.max(7, Math.round((Number(layer.fontSize) || 32) * scaleFactor));

        // 4종 그림자 + 네온 글로우 조합
        const shadowParts = [];
        const sm = layer.shadowMode || (layer.shadow ? 'deep' : 'none');
        if (sm === 'soft') shadowParts.push(`0 ${Math.round(4 * scaleFactor)}px ${Math.round(14 * scaleFactor)}px rgba(0,0,0,0.42)`);
        else if (sm === 'deep') shadowParts.push(`0 ${Math.round(8 * scaleFactor)}px ${Math.round(30 * scaleFactor)}px rgba(0,0,0,0.72)`);
        else if (sm === 'long') shadowParts.push(`${Math.round(5 * scaleFactor)}px ${Math.round(6 * scaleFactor)}px 0px rgba(0,0,0,0.45)`);
        if ((Number(layer.glowSize) || 0) > 0) {
          const gs = Math.round((Number(layer.glowSize) || 0) * scaleFactor);
          shadowParts.push(`0 0 ${gs}px ${layer.glowColor || '#38BDF8'}`);
        }
        const combinedTextShadow = shadowParts.length ? shadowParts.join(', ') : 'none';

        const gradPreset = TEXT_GRADIENT_PRESETS.find((g) => g.id === layer.textGradient);
        const hasTextGrad = Boolean(gradPreset && gradPreset.css);
        const strokeW = (Number(layer.strokeWidth) || 0) * scaleFactor;
        const vAlignCls = layer.vAlign === 'center' ? 'flex flex-col justify-center' : layer.vAlign === 'bottom' ? 'flex flex-col justify-end' : '';

        const textVisualStyle = {
          ...(hasTextGrad
            ? {
                backgroundImage: gradPreset.css,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }
            : { color: layer.color || '#FFFFFF' }),
          ...(strokeW > 0 ? { WebkitTextStroke: `${strokeW.toFixed(1)}px ${layer.strokeColor || '#000000'}`, paintOrder: 'stroke fill' } : {}),
          ...(layer.bgHighlight
            ? {
                backgroundColor: layer.bgHighlight,
                padding: `${Math.round((Number(layer.bgHighlightPad) || 10) * scaleFactor)}px ${Math.round(((Number(layer.bgHighlightPad) || 10) * 1.4) * scaleFactor)}px`,
                borderRadius: `${Math.round((Number(layer.bgHighlightRadius) || 10) * scaleFactor)}px`,
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone'
              }
            : {})
        };

        const wrapperAnimCss = computeLayerAnimCss(layer, isOutPhase, isMini);

        return (
          <div
            key={`${layer.id}_${animReplayKey}_${animPhase}`}
            onPointerDown={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectLayer(layer.id);
              if (!layer.locked && !isEditing && onStartDragLayer) {
                onStartDragLayer(e, layer);
              }
            }}
            onDoubleClick={(e) => {
              if (!interactive || layer.locked) return;
              if (['eyebrow', 'headline', 'body', 'pill'].includes(layer.type)) {
                e.stopPropagation();
                onStartInlineEdit?.(layer.id);
              }
            }}
            style={{
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              width: `${layer.w}%`,
              height: `${layer.h}%`,
              opacity: layer.opacity ?? 1,
              transform: layer.rotate ? `rotate(${layer.rotate}deg)` : 'none',
              mixBlendMode: layer.blendMode || 'normal',
              zIndex: isSel ? 30 : 10,
              cursor: interactive ? (layer.locked ? 'default' : isEditing ? 'text' : 'move') : 'default'
            }}
            className={`absolute ${isSel ? 'ring-2 ring-sky-400' : ''}`}
          >
            {/* 내부 모션 래퍼 (회전/좌표 transform과 애니메이션 transform 충돌 원천 차단!) */}
            <div style={{ animation: wrapperAnimCss }} className="w-full h-full">
              {/* (1) 텍스트 계열: eyebrow / headline / body */}
              {['eyebrow', 'headline', 'body'].includes(layer.type) && (
                isEditing ? (
                  <textarea
                    autoFocus
                    value={layer.text || ''}
                    onChange={(e) => onInlineTextChange?.(layer.id, e.target.value)}
                    onBlur={() => onEndInlineEdit?.()}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') onEndInlineEdit?.();
                    }}
                    style={{
                      fontFamily: fontObj.family,
                      fontSize: `${fSize}px`,
                      fontWeight: layer.fontWeight || 700,
                      fontStyle: layer.italic ? 'italic' : 'normal',
                      textDecoration: layer.underline ? 'underline' : 'none',
                      textTransform: layer.uppercase ? 'uppercase' : 'none',
                      lineHeight: layer.lineHeight || 1.25,
                      letterSpacing: `${layer.letterSpacing || 0}em`,
                      color: layer.color || '#FFFFFF',
                      textAlign: layer.align || 'left'
                    }}
                    className="w-full h-full bg-black/45 outline-none resize-none p-1 rounded border border-sky-400"
                  />
                ) : (
                  <div
                    style={{
                      fontFamily: fontObj.family,
                      fontSize: `${fSize}px`,
                      fontWeight: layer.fontWeight || 700,
                      fontStyle: layer.italic ? 'italic' : 'normal',
                      textDecoration: layer.underline ? 'underline' : 'none',
                      textTransform: layer.uppercase ? 'uppercase' : 'none',
                      lineHeight: layer.lineHeight || 1.25,
                      letterSpacing: `${layer.letterSpacing || 0}em`,
                      textAlign: layer.align || 'left',
                      textShadow: combinedTextShadow
                    }}
                    className={`w-full h-full whitespace-pre-line break-keep overflow-hidden ${vAlignCls}`}
                  >
                    <KineticTextRenderer
                      text={layer.text}
                      layer={layer}
                      isOutPhase={isOutPhase}
                      isMini={isMini}
                      textStyleObj={textVisualStyle}
                    />
                  </div>
                )
              )}

              {/* (2) 알약형 CTA 배지 (Pill) */}
              {layer.type === 'pill' && (
                <div
                  style={{
                    background: layer.fillGradient || layer.fill || '#0EA5E9',
                    borderRadius: `${Math.round((layer.radius ?? 999) * scaleFactor)}px`,
                    borderColor: layer.borderColor || 'transparent',
                    borderWidth: layer.borderColor ? `${Math.max(1, Math.round(2 * scaleFactor))}px` : 0,
                    fontFamily: fontObj.family,
                    fontSize: `${fSize}px`,
                    fontWeight: layer.fontWeight || 800,
                    color: layer.color || '#FFFFFF',
                    paddingLeft: `${Math.round(24 * scaleFactor)}px`,
                    paddingRight: `${Math.round(24 * scaleFactor)}px`
                  }}
                  className="w-full h-full flex items-center justify-center shadow-lg overflow-hidden"
                >
                  {isEditing ? (
                    <input
                      autoFocus
                      type="text"
                      value={layer.text || ''}
                      onChange={(e) => onInlineTextChange?.(layer.id, e.target.value)}
                      onBlur={() => onEndInlineEdit?.()}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') onEndInlineEdit?.(); }}
                      className="w-full bg-transparent text-center outline-none"
                      style={{ color: layer.color || '#FFFFFF' }}
                    />
                  ) : (
                    <span className="truncate whitespace-nowrap">{layer.text}</span>
                  )}
                </div>
              )}

              {/* (3) 글래스 / 솔리드 카드 패널 */}
              {layer.type === 'card' && (
                <div
                  style={{
                    background: layer.fillGradient || layer.fill || 'rgba(255,255,255,0.06)',
                    borderColor: layer.borderColor || 'rgba(255,255,255,0.16)',
                    borderWidth: `${Math.max(1, Math.round((layer.borderWidth ?? 1.5) * scaleFactor))}px`,
                    borderStyle: layer.borderStyle || 'solid',
                    borderRadius: `${Math.round((layer.radius ?? 22) * scaleFactor)}px`,
                    backdropFilter: layer.blur ? `blur(${Math.round(layer.blur * scaleFactor)}px)` : 'none',
                    boxShadow: (Number(layer.glowSize) || 0) > 0 ? `0 0 ${Math.round(layer.glowSize * scaleFactor)}px ${layer.glowColor || '#38BDF8'}` : 'none'
                  }}
                  className="w-full h-full"
                />
              )}

              {/* (4) 프로 도형 (Shape — 14종 SVG) */}
              {layer.type === 'shape' && (() => {
                const sh = PRO_SHAPES.find((s) => s.id === layer.shapeId) || PRO_SHAPES[0];
                const gradId = layer.fillGrad2 ? `shg_${layer.id}` : '';
                const dash = layer.borderStyle === 'dashed' ? '8 5' : layer.borderStyle === 'dotted' ? '2 5' : '';
                return (
                  <svg
                    viewBox={sh.viewBox}
                    preserveAspectRatio="none"
                    style={{
                      filter: (Number(layer.glowSize) || 0) > 0
                        ? `drop-shadow(0 0 ${Math.round(layer.glowSize * scaleFactor)}px ${layer.glowColor || layer.fill || '#38BDF8'})`
                        : layer.shadow
                        ? `drop-shadow(0 ${Math.round(8 * scaleFactor)}px ${Math.round(20 * scaleFactor)}px rgba(0,0,0,0.45))`
                        : 'none'
                    }}
                    className="w-full h-full overflow-visible"
                  >
                    {gradId && (
                      <defs>
                        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={layer.fill || '#38BDF8'} />
                          <stop offset="100%" stopColor={layer.fillGrad2} />
                        </linearGradient>
                      </defs>
                    )}
                    {renderProShapeSvg(sh.id, {
                      fill: layer.fill || 'rgba(56,189,248,0.28)',
                      fillGradId: gradId,
                      stroke: layer.stroke || 'none',
                      strokeWidth: layer.strokeWidth ?? 2.5,
                      dashArray: dash
                    })}
                  </svg>
                );
              })()}

              {/* (5) 구분선 / 강조 바 */}
              {layer.type === 'divider' && (
                <div
                  style={{ background: layer.fillGradient || layer.fill || '#38BDF8', borderRadius: '999px' }}
                  className="w-full h-full"
                />
              )}

              {/* (6) 벡터 일러스트 (20종) */}
              {layer.type === 'vector' && (() => {
                const vec = PRO_VECTORS.find((v) => v.id === layer.vectorId) || PRO_VECTORS[0];
                return (
                  <svg viewBox={vec.viewBox} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
                    {vec.render(layer.color || '#FFFFFF', layer.strokeWidth || 2.5)}
                  </svg>
                );
              })()}

              {/* (7) 방송국 로어서드 캡션 바 (Lower Third) */}
              {layer.type === 'lowerThird' && (() => {
                const st = layer.ltStyle || 'broadcast';
                const accent = layer.accentColor || '#38BDF8';
                const fill = layer.fill || 'rgba(9,13,22,0.88)';
                const titleSz = Math.max(8, Math.round((Number(layer.fontSize) || 38) * scaleFactor));
                const subSz = Math.max(7, Math.round(titleSz * 0.56));
                return (
                  <div
                    style={{
                      backgroundColor: st === 'minimal' ? 'transparent' : fill,
                      borderLeft: st === 'broadcast' || st === 'editorial' ? `${Math.max(2, Math.round(8 * scaleFactor))}px solid ${accent}` : 'none',
                      borderBottom: st === 'minimal' ? `${Math.max(1.5, Math.round(4 * scaleFactor))}px solid ${accent}` : 'none',
                      borderRadius: st === 'glass' ? `${Math.round(22 * scaleFactor)}px` : `${Math.round(8 * scaleFactor)}px`,
                      backdropFilter: st === 'glass' ? `blur(${Math.round(16 * scaleFactor)}px)` : 'none',
                      padding: `${Math.round(18 * scaleFactor)}px ${Math.round(28 * scaleFactor)}px`,
                      fontFamily: fontObj.family
                    }}
                    className="w-full h-full flex flex-col justify-center shadow-2xl overflow-hidden"
                  >
                    <div style={{ fontSize: `${titleSz}px`, color: layer.color || '#FFFFFF' }} className="font-black leading-tight truncate">
                      {layer.title || '설교자 / 찬양팀 이름'}
                    </div>
                    {layer.subtitle && (
                      <div style={{ fontSize: `${subSz}px`, color: st === 'editorial' ? accent : 'rgba(255,255,255,0.78)' }} className="font-semibold mt-1 truncate">
                        {layer.subtitle}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* (8) 무한 흐르는 하단 공지 티커 바 (Broadcast Ticker) */}
              {layer.type === 'ticker' && (() => {
                const tickSz = Math.max(7, Math.round((Number(layer.fontSize) || 24) * scaleFactor));
                const speedSec = Math.max(6, Number(layer.speedSec) || 22);
                return (
                  <div
                    style={{
                      backgroundColor: layer.fill || 'rgba(9,13,22,0.9)',
                      fontFamily: fontObj.family
                    }}
                    className="w-full h-full flex items-center overflow-hidden border-t border-white/15"
                  >
                    {layer.badgeText && (
                      <div
                        style={{
                          backgroundColor: layer.badgeFill || '#0EA5E9',
                          color: layer.badgeColor || '#FFFFFF',
                          fontSize: `${Math.max(7, Math.round(tickSz * 0.85))}px`,
                          paddingLeft: `${Math.round(22 * scaleFactor)}px`,
                          paddingRight: `${Math.round(22 * scaleFactor)}px`
                        }}
                        className="h-full flex items-center font-mono font-black tracking-widest uppercase shrink-0 z-10"
                      >
                        {layer.badgeText}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 overflow-hidden h-full flex items-center">
                      <div
                        style={{
                          animation: isMini ? 'none' : `proTickerScroll ${speedSec}s linear infinite`,
                          fontSize: `${tickSz}px`,
                          color: layer.color || '#F8FAFC'
                        }}
                        className="inline-flex whitespace-nowrap gap-20 font-bold shrink-0 pl-8"
                      >
                        <span>{layer.text}</span>
                        {!isMini && <span>{layer.text}</span>}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* (9) 실시간 카운트다운 / 예배 시계 위젯 */}
              {layer.type === 'timer' && (
                <ProLiveTimerBlock
                  layer={layer}
                  fontObj={fontObj}
                  fSize={fSize}
                  scaleFactor={scaleFactor}
                  isMini={isMini}
                />
              )}

              {/* (10) 이중언어 성경 구절 하이라이트 블록 */}
              {layer.type === 'scripture' && (() => {
                const mainSz = Math.max(8, Math.round((Number(layer.fontSize) || 48) * scaleFactor));
                const refSz = Math.max(7, Math.round(mainSz * 0.42));
                const subSz = Math.max(7, Math.round(mainSz * 0.52));
                const accent = layer.accentColor || '#B45309';
                return (
                  <div
                    style={{
                      backgroundColor: layer.fill || 'rgba(255,255,255,0.88)',
                      borderColor: layer.borderColor || 'rgba(180,83,9,0.22)',
                      borderRadius: `${Math.round((layer.radius ?? 26) * scaleFactor)}px`,
                      padding: `${Math.round(44 * scaleFactor)}px ${Math.round(54 * scaleFactor)}px`,
                      fontFamily: fontObj.family
                    }}
                    className="w-full h-full border flex flex-col justify-between shadow-xl overflow-hidden"
                  >
                    <div className="flex items-center gap-3">
                      <span style={{ width: `${Math.max(2, Math.round(6 * scaleFactor))}px`, height: `${Math.round(28 * scaleFactor)}px`, backgroundColor: accent }} className="rounded-full shrink-0" />
                      <span style={{ fontSize: `${refSz}px`, color: accent }} className="font-mono font-black tracking-widest uppercase truncate">
                        {layer.reference || '성경 장절'}
                      </span>
                    </div>
                    <div
                      style={{ fontSize: `${mainSz}px`, color: layer.color || '#1C1917', lineHeight: 1.38 }}
                      className="font-extrabold whitespace-pre-line break-keep my-auto py-2"
                    >
                      “{layer.primaryText || ''}”
                    </div>
                    {layer.secondaryText && (
                      <div
                        style={{ fontSize: `${subSz}px`, color: layer.secondaryColor || '#57534E', borderTopColor: `${accent}33` }}
                        className="pt-3 border-t font-medium leading-relaxed break-keep"
                      >
                        {layer.secondaryText}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* (11) 오프라인 ISO QR 코드 */}
              {layer.type === 'qr' && (
                <ProQrSvgBlock
                  value={layer.qrValue}
                  fg={layer.fg}
                  bg={layer.bg}
                  caption={layer.caption}
                  captionColor={layer.captionColor}
                  scaleFactor={scaleFactor}
                />
              )}

              {/* (12) 공식 로고 */}
              {layer.type === 'logo' && wordmarkSrc && (
                <img
                  src={wordmarkSrc}
                  alt="해성교회"
                  draggable={false}
                  className={`w-full h-full object-contain pointer-events-none ${layer.invert ? 'brightness-0 invert' : ''}`}
                />
              )}

              {/* (13) 커스텀 이미지 */}
              {layer.type === 'image' && layer.src && (
                <img
                  src={layer.src}
                  alt=""
                  draggable={false}
                  style={{ borderRadius: `${Math.round((layer.radius || 0) * scaleFactor)}px` }}
                  className="w-full h-full object-cover pointer-events-none"
                />
              )}
            </div>

            {/* 선택 시 Figma 스타일 8방향 리사이즈 핸들 */}
            {isSel && !layer.locked && !isEditing && (
              <>
                {[
                  { dir: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                  { dir: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                  { dir: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                  { dir: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2 cursor-ew-resize' },
                  { dir: 'se', cls: '-bottom-2 -right-2 w-4 h-4 bg-sky-400 cursor-nwse-resize' },
                  { dir: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
                  { dir: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                  { dir: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2 cursor-ew-resize' }
                ].map((hd) => (
                  <button
                    key={hd.dir}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onStartResizeLayer?.(e, layer, hd.dir);
                    }}
                    aria-label={`크기 조절 ${hd.dir}`}
                    className={`absolute w-3 h-3 rounded-xs bg-white border-2 border-sky-500 shadow ${hd.cls}`}
                  />
                ))}
              </>
            )}
          </div>
        );
      })}

      {/* 방송국 안전영역 (Title Safe 90% / Action Safe 95% / 3x3 황금비율 그리드) */}
      {interactive && showSafeArea && (
        <div className="absolute inset-0 pointer-events-none z-[35]">
          <div style={{ inset: '2.5% 2.5%' }} className="absolute border border-dashed border-amber-400/50" />
          <div style={{ inset: '5% 5%' }} className="absolute border border-dashed border-sky-400/70">
            <span className="absolute top-1 left-2 text-[14px] font-mono font-bold text-sky-400/90">TITLE SAFE 90%</span>
          </div>
          <div style={{ left: '33.33%' }} className="absolute inset-y-0 w-px bg-white/15" />
          <div style={{ left: '66.66%' }} className="absolute inset-y-0 w-px bg-white/15" />
          <div style={{ top: '33.33%' }} className="absolute inset-x-0 h-px bg-white/15" />
          <div style={{ top: '66.66%' }} className="absolute inset-x-0 h-px bg-white/15" />
        </div>
      )}

      {/* Figma 스타일 마그네틱 스냅 가이드라인 */}
      {interactive && snapGuides?.v !== null && snapGuides?.v !== undefined && (
        <div
          style={{ left: `${snapGuides.v}%` }}
          className="absolute inset-y-0 w-[2px] bg-sky-400/90 pointer-events-none z-40"
        />
      )}
      {interactive && snapGuides?.h !== null && snapGuides?.h !== undefined && (
        <div
          style={{ top: `${snapGuides.h}%` }}
          className="absolute inset-x-0 h-[2px] bg-sky-400/90 pointer-events-none z-40"
        />
      )}
    </div>
  );
}
