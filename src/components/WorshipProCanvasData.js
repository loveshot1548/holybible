// src/components/WorshipProCanvasData.js
// 해성교회 예배 자막·송출 Pro Studio 그래픽 엔진 · 벡터 일러스트 · 12종 에디토리얼 템플릿 · 자동 카피 조판
import React, { useMemo } from 'react';
import { qrMatrixToSvgMarkup } from '../lib/haesungCore';
import { FONT_OPTIONS_V5 } from './WorshipSlideDesigner';

// =====================================================================
// 1. 10종 미니멀 벡터 일러스트 팩 (이모지 0% · 상용 에디토리얼 SVG)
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
  }
];

// =====================================================================
// 2. Readability 1클릭 가독성 스크림 프리셋 5단계
// =====================================================================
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
  }
];

// =====================================================================
// 4. 스마트 광고 카피 / 설교 원고 -> 프로 시리즈 슬라이드 자동 조판기
// =====================================================================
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
  snapGuides = null
}) {
  if (!proCanvas) return null;

  const scaleFactor = isMini ? 0.24 : 1;
  const bgStyle =
    proCanvas.bgType === 'image' && proCanvas.bgImage
      ? { backgroundImage: `url(${proCanvas.bgImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : proCanvas.bgType === 'solid'
      ? { background: proCanvas.bgColor || '#0B0F17' }
      : { background: proCanvas.bgGradient || 'linear-gradient(135deg, #0B0F17 0%, #192436 100%)' };

  const scrimStyle = computeReadabilityOverlay(proCanvas.readability, proCanvas.readabilityStrength);
  const layers = Array.isArray(proCanvas.layers) ? proCanvas.layers : [];
  const interactive = Boolean(onSelectLayer && !isMini);

  return (
    <div
      style={bgStyle}
      onPointerDown={(e) => {
        if (interactive && e.target === e.currentTarget) onSelectLayer('');
      }}
      className="w-full h-full relative overflow-hidden select-none"
    >
      {/* Readability 스크림 레이어 */}
      {scrimStyle && <div style={scrimStyle} className="absolute inset-0 pointer-events-none z-[1]" />}

      {/* 레이어 스택 렌더링 */}
      {layers.map((layer) => {
        if (layer.hidden) return null;
        const isSel = interactive && selectedLayerId === layer.id;
        const isEditing = interactive && editingLayerId === layer.id;
        const fontObj = FONT_OPTIONS_V5.find((f) => f.id === layer.fontId) || FONT_OPTIONS_V5[0];
        const fSize = Math.max(7, Math.round((Number(layer.fontSize) || 32) * scaleFactor));
        const shadowCss = layer.shadow ? '0 6px 28px rgba(0,0,0,0.68)' : 'none';

        return (
          <div
            key={layer.id}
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
              zIndex: isSel ? 30 : 10,
              cursor: interactive ? (layer.locked ? 'default' : isEditing ? 'text' : 'move') : 'default'
            }}
            className={`absolute ${isSel ? 'ring-2 ring-sky-400' : ''}`}
          >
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
                    lineHeight: layer.lineHeight || 1.25,
                    letterSpacing: `${layer.letterSpacing || 0}em`,
                    color: layer.color || '#FFFFFF',
                    textAlign: layer.align || 'left',
                    textShadow: shadowCss
                  }}
                  className="w-full h-full whitespace-pre-line break-keep overflow-hidden"
                >
                  {layer.text}
                </div>
              )
            )}

            {/* (2) 알약형 CTA 배지 (Pill) */}
            {layer.type === 'pill' && (
              <div
                style={{
                  backgroundColor: layer.fill || '#0EA5E9',
                  borderRadius: `${Math.round((layer.radius ?? 999) * scaleFactor)}px`,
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
                  backgroundColor: layer.fill || 'rgba(255,255,255,0.06)',
                  borderColor: layer.borderColor || 'rgba(255,255,255,0.16)',
                  borderWidth: `${Math.max(1, Math.round(1.5 * scaleFactor))}px`,
                  borderRadius: `${Math.round((layer.radius ?? 22) * scaleFactor)}px`,
                  backdropFilter: layer.blur ? `blur(${Math.round(layer.blur * scaleFactor)}px)` : 'none'
                }}
                className="w-full h-full border"
              />
            )}

            {/* (4) 구분선 / 강조 바 */}
            {layer.type === 'divider' && (
              <div
                style={{ backgroundColor: layer.fill || '#38BDF8', borderRadius: '999px' }}
                className="w-full h-full"
              />
            )}

            {/* (5) 벡터 일러스트 */}
            {layer.type === 'vector' && (() => {
              const vec = PRO_VECTORS.find((v) => v.id === layer.vectorId) || PRO_VECTORS[0];
              return (
                <svg viewBox={vec.viewBox} preserveAspectRatio="xMidYMid meet" className="w-full h-full">
                  {vec.render(layer.color || '#FFFFFF', layer.strokeWidth || 2.5)}
                </svg>
              );
            })()}

            {/* (6) 오프라인 ISO QR 코드 */}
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

            {/* (7) 공식 로고 */}
            {layer.type === 'logo' && wordmarkSrc && (
              <img
                src={wordmarkSrc}
                alt="해성교회"
                draggable={false}
                className={`w-full h-full object-contain pointer-events-none ${layer.invert ? 'brightness-0 invert' : ''}`}
              />
            )}

            {/* (8) 커스텀 이미지 */}
            {layer.type === 'image' && layer.src && (
              <img
                src={layer.src}
                alt=""
                draggable={false}
                style={{ borderRadius: `${Math.round((layer.radius || 0) * scaleFactor)}px` }}
                className="w-full h-full object-cover pointer-events-none"
              />
            )}

            {/* 선택 시 Figma 스타일 코너 리사이즈 핸들 */}
            {isSel && !layer.locked && !isEditing && (
              <>
                <span className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500 pointer-events-none" />
                <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500 pointer-events-none" />
                <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-xs bg-white border-2 border-sky-500 pointer-events-none" />
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onStartResizeLayer?.(e, layer);
                  }}
                  aria-label="크기 조절"
                  className="absolute -bottom-2 -right-2 w-4 h-4 rounded-xs bg-sky-400 border-2 border-white cursor-nwse-resize shadow"
                />
              </>
            )}
          </div>
        );
      })}

      {/* Figma 스타일 마그네틱 스냅 가이드라인 */}
      {interactive && snapGuides?.v !== null && snapGuides?.v !== undefined && (
        <div
          style={{ left: `${snapGuides.v}%` }}
          className="absolute inset-y-0 w-[2px] bg-sky-400/85 pointer-events-none z-40"
        />
      )}
      {interactive && snapGuides?.h !== null && snapGuides?.h !== undefined && (
        <div
          style={{ top: `${snapGuides.h}%` }}
          className="absolute inset-x-0 h-[2px] bg-sky-400/85 pointer-events-none z-40"
        />
      )}
    </div>
  );
}
