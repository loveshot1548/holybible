// src/components/BlossomVectorDesignerKit.js
// Blossom Atelier Shared Vector Designer Kit (Inspired by Vector Ink / Vector Logo Designer)
// Shared by Glass Art · Paper Topper · Shrinkles Studios
// - Shape Builder (Merge / Carve / Split) · 20 Editable Vector Icons & Badges · Keyword Vector Generator
// - Curated Color Palette Strip · Linear/Radial Gradient Presets · Floating Selection Context Bar
import React, { useState } from 'react';
import {
  PRO_GRADIENT_PRESETS,
  createGradientSpec
} from './BlossomVectorSuperEngine';
import {
  Combine,
  Palette,
  RotateCw,
  Copy,
  FlipHorizontal2,
  FlipVertical2,
  Scissors,
  Shapes,
  Sparkles,
  Trash2,
  Wand2
} from 'lucide-react';

// =====================================================================
// 1. 20종 편집 가능 벡터 아이콘 & 배지 라이브러리 (Badge / Shapes / Nature / Animal / Craft)
//    Normalized to [-1..1] -> scaled to (cx, cy, r) on canvas as pure editable polygons!
// =====================================================================
function mkCirclePts(n = 28, rx = 1, ry = 1, rot = 0, ox = 0, oy = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rot;
    return { x: ox + Math.cos(a) * rx, y: oy + Math.sin(a) * ry };
  });
}

function mkStarPts(spikes = 5, outerR = 1, innerR = 0.45, rot = -Math.PI / 2) {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? outerR : innerR;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
}

export const VECTOR_ICON_CATEGORIES = [
  { id: 'badge', label: '배지·프레임' },
  { id: 'nature', label: '자연·꽃' },
  { id: 'animal', label: '동물·캐릭터' },
  { id: 'craft', label: '파티·공방' }
];

export const VECTOR_ICON_LIBRARY = [
  // Badge / Frame
  {
    id: 'shield',
    cat: 'badge',
    label: '방패 배지',
    build: () => [[
      { x: 0, y: -1 }, { x: 0.85, y: -0.72 }, { x: 0.82, y: 0.12 },
      { x: 0.52, y: 0.65 }, { x: 0, y: 1 }, { x: -0.52, y: 0.65 },
      { x: -0.82, y: 0.12 }, { x: -0.85, y: -0.72 }
    ]]
  },
  {
    id: 'seal_scallop',
    cat: 'badge',
    label: '스캘럽 씰',
    build: () => [mkStarPts(12, 1.0, 0.84)]
  },
  {
    id: 'arch_frame',
    cat: 'badge',
    label: '아치 프레임',
    build: () => {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI + (i / 16) * Math.PI;
        pts.push({ x: Math.cos(a) * 0.82, y: -0.22 + Math.sin(a) * 0.78 });
      }
      pts.push({ x: 0.82, y: 1 }, { x: -0.82, y: 1 });
      return [pts];
    }
  },
  {
    id: 'ribbon_banner',
    cat: 'badge',
    label: '리본 배너',
    build: () => [[
      { x: -1, y: -0.36 }, { x: 1, y: -0.36 }, { x: 0.82, y: 0 },
      { x: 1, y: 0.36 }, { x: -1, y: 0.36 }, { x: -0.82, y: 0 }
    ]]
  },
  {
    id: 'hex_emblem',
    cat: 'badge',
    label: '육각 엠블럼',
    build: () => [mkCirclePts(6, 0.96, 0.96, -Math.PI / 2)]
  },
  // Nature / Floral
  {
    id: 'tulip',
    cat: 'nature',
    label: '튤립 꽃',
    build: () => [
      // Flower cup
      [
        { x: 0, y: 0.25 }, { x: 0.52, y: 0.08 }, { x: 0.62, y: -0.58 },
        { x: 0.25, y: -0.32 }, { x: 0, y: -0.85 }, { x: -0.25, y: -0.32 },
        { x: -0.62, y: -0.58 }, { x: -0.52, y: 0.08 }
      ],
      // Left leaf
      [
        { x: -0.05, y: 0.92 }, { x: -0.68, y: 0.45 }, { x: -0.55, y: 0.15 }, { x: -0.05, y: 0.55 }
      ],
      // Right leaf
      [
        { x: 0.05, y: 0.92 }, { x: 0.68, y: 0.45 }, { x: 0.55, y: 0.15 }, { x: 0.05, y: 0.55 }
      ]
    ]
  },
  {
    id: 'lotus',
    cat: 'nature',
    label: '연꽃 로고',
    build: () => [
      [{ x: 0, y: -0.95 }, { x: 0.34, y: -0.2 }, { x: 0.22, y: 0.55 }, { x: -0.22, y: 0.55 }, { x: -0.34, y: -0.2 }],
      [{ x: -0.25, y: 0.55 }, { x: -0.92, y: -0.15 }, { x: -0.52, y: -0.45 }, { x: -0.18, y: 0.1 }],
      [{ x: 0.25, y: 0.55 }, { x: 0.92, y: -0.15 }, { x: 0.52, y: -0.45 }, { x: 0.18, y: 0.1 }]
    ]
  },
  {
    id: 'leaf_drop',
    cat: 'nature',
    label: '나뭇잎',
    build: () => [[
      { x: 0, y: -1 }, { x: 0.55, y: -0.38 }, { x: 0.62, y: 0.32 },
      { x: 0, y: 1 }, { x: -0.62, y: 0.32 }, { x: -0.55, y: -0.38 }
    ]]
  },
  {
    id: 'cloud',
    cat: 'nature',
    label: '구름',
    build: () => [[
      { x: -0.78, y: 0.42 }, { x: -0.95, y: 0.14 }, { x: -0.75, y: -0.18 },
      { x: -0.42, y: -0.24 }, { x: -0.22, y: -0.62 }, { x: 0.25, y: -0.62 },
      { x: 0.48, y: -0.24 }, { x: 0.84, y: -0.12 }, { x: 0.96, y: 0.18 }, { x: 0.78, y: 0.42 }
    ]]
  },
  {
    id: 'crescent',
    cat: 'nature',
    label: '초승달',
    build: () => {
      const pts = [];
      for (let i = 0; i <= 14; i++) {
        const a = -Math.PI * 0.65 + (i / 14) * Math.PI * 1.3;
        pts.push({ x: Math.cos(a) * 0.92, y: Math.sin(a) * 0.92 });
      }
      for (let i = 14; i >= 0; i--) {
        const a = -Math.PI * 0.55 + (i / 14) * Math.PI * 1.1;
        pts.push({ x: 0.32 + Math.cos(a) * 0.68, y: Math.sin(a) * 0.68 });
      }
      return [pts];
    }
  },
  // Animal / Character
  {
    id: 'whale',
    cat: 'animal',
    label: '고래 실루엣',
    build: () => [[
      { x: -0.92, y: 0.18 }, { x: -0.72, y: -0.35 }, { x: -0.22, y: -0.52 },
      { x: 0.35, y: -0.32 }, { x: 0.65, y: -0.05 }, { x: 0.95, y: -0.42 },
      { x: 0.88, y: 0.05 }, { x: 0.98, y: 0.35 }, { x: 0.58, y: 0.22 },
      { x: 0.15, y: 0.46 }, { x: -0.55, y: 0.46 }
    ]]
  },
  {
    id: 'butterfly',
    cat: 'animal',
    label: '나비',
    build: () => [
      [{ x: -0.06, y: 0.1 }, { x: -0.88, y: -0.72 }, { x: -0.96, y: -0.15 }, { x: -0.52, y: 0.18 }],
      [{ x: 0.06, y: 0.1 }, { x: 0.88, y: -0.72 }, { x: 0.96, y: -0.15 }, { x: 0.52, y: 0.18 }],
      [{ x: -0.06, y: 0.15 }, { x: -0.72, y: 0.32 }, { x: -0.56, y: 0.82 }, { x: -0.12, y: 0.55 }],
      [{ x: 0.06, y: 0.15 }, { x: 0.72, y: 0.32 }, { x: 0.56, y: 0.82 }, { x: 0.12, y: 0.55 }]
    ]
  },
  {
    id: 'toucan_bird',
    cat: 'animal',
    label: '투칸 새 (도형조합)',
    build: () => [
      mkCirclePts(20, 0.52, 0.78, 0, -0.18, 0.1),
      [{ x: 0.22, y: -0.58 }, { x: 0.96, y: -0.42 }, { x: 0.92, y: -0.08 }, { x: 0.24, y: -0.15 }]
    ]
  },
  {
    id: 'cat_head',
    cat: 'animal',
    label: '고양이 얼굴',
    build: () => [[
      { x: -0.72, y: -0.92 }, { x: -0.28, y: -0.52 }, { x: 0.28, y: -0.52 }, { x: 0.72, y: -0.92 },
      { x: 0.84, y: -0.12 }, { x: 0.72, y: 0.55 }, { x: 0.26, y: 0.86 },
      { x: -0.26, y: 0.86 }, { x: -0.72, y: 0.55 }, { x: -0.84, y: -0.12 }
    ]]
  },
  {
    id: 'bear_head',
    cat: 'animal',
    label: '곰돌이',
    build: () => [
      mkCirclePts(24, 0.76, 0.72, 0, 0, 0.12),
      mkCirclePts(14, 0.28, 0.28, 0, -0.56, -0.54),
      mkCirclePts(14, 0.28, 0.28, 0, 0.56, -0.54)
    ]
  },
  // Craft / Party
  {
    id: 'crown',
    cat: 'craft',
    label: '왕관',
    build: () => [[
      { x: -0.92, y: 0.62 }, { x: -0.98, y: -0.35 }, { x: -0.45, y: 0.08 },
      { x: 0, y: -0.72 }, { x: 0.45, y: 0.08 }, { x: 0.98, y: -0.35 }, { x: 0.92, y: 0.62 }
    ]]
  },
  {
    id: 'heart',
    cat: 'craft',
    label: '하트',
    build: () => [Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      const hx = (16 * Math.pow(Math.sin(t), 3)) / 16;
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      return { x: hx, y: hy };
    })]
  },
  {
    id: 'sparkle4',
    cat: 'craft',
    label: '반짝 별',
    build: () => [mkStarPts(4, 1.0, 0.32)]
  },
  {
    id: 'cross_grace',
    cat: 'craft',
    label: '십자가',
    build: () => [[
      { x: -0.22, y: -1 }, { x: 0.22, y: -1 }, { x: 0.22, y: -0.35 },
      { x: 0.76, y: -0.35 }, { x: 0.76, y: 0.06 }, { x: 0.22, y: 0.06 },
      { x: 0.22, y: 1 }, { x: -0.22, y: 1 }, { x: -0.22, y: 0.06 },
      { x: -0.76, y: 0.06 }, { x: -0.76, y: -0.35 }, { x: -0.22, y: -0.35 }
    ]]
  },
  {
    id: 'diamond_gem',
    cat: 'craft',
    label: '다이아몬드',
    build: () => [[
      { x: -0.58, y: -0.68 }, { x: 0.58, y: -0.68 }, { x: 0.96, y: -0.14 },
      { x: 0, y: 0.92 }, { x: -0.96, y: -0.14 }
    ]]
  }
];

export function instantiateVectorIconPolys(iconId, cx, cy, radiusMm = 28) {
  const icon = VECTOR_ICON_LIBRARY.find((x) => x.id === iconId) || VECTOR_ICON_LIBRARY[0];
  const rawPolys = icon.build();
  return rawPolys.map((poly) =>
    poly.map((p) => ({
      x: Number((cx + p.x * radiusMm).toFixed(2)),
      y: Number((cy + p.y * radiusMm).toFixed(2))
    }))
  );
}

// =====================================================================
// 2. 키워드 기반 편집 가능 벡터 실루엣 생성기 (Vector Ink AI Icon 스타일)
// =====================================================================
const KEYWORD_TO_ICON = [
  [/튤립|tulip|꽃/i, 'tulip', '튤립'],
  [/연꽃|lotus|스파/i, 'lotus', '연꽃'],
  [/고래|whale|바다/i, 'whale', '고래'],
  [/나비|butterfly/i, 'butterfly', '나비'],
  [/새|투칸|bird|toucan/i, 'toucan_bird', '투칸 새'],
  [/고양이|cat|냥/i, 'cat_head', '고양이'],
  [/곰|bear|테디/i, 'bear_head', '곰돌이'],
  [/왕관|crown|공주|생일/i, 'crown', '왕관'],
  [/하트|사랑|heart|love/i, 'heart', '하트'],
  [/별|반짝|star|sparkle/i, 'sparkle4', '반짝 별'],
  [/달|초승달|moon/i, 'crescent', '초승달'],
  [/구름|cloud/i, 'cloud', '구름'],
  [/잎|나뭇잎|leaf/i, 'leaf_drop', '나뭇잎'],
  [/십자가|교회|cross/i, 'cross_grace', '십자가'],
  [/방패|배지|shield|badge/i, 'shield', '방패 배지'],
  [/리본|배너|ribbon|banner/i, 'ribbon_banner', '리본 배너'],
  [/아치|창문|arch/i, 'arch_frame', '아치 프레임'],
  [/다이아|보석|diamond|gem/i, 'diamond_gem', '다이아몬드'],
  [/육각|hex/i, 'hex_emblem', '육각 엠블럼']
];

export function generateVectorFromKeyword(keyword, cx, cy, radiusMm = 30) {
  const q = String(keyword || '').trim();
  for (let i = 0; i < KEYWORD_TO_ICON.length; i++) {
    const [rx, iconId, label] = KEYWORD_TO_ICON[i];
    if (rx.test(q)) {
      return {
        label,
        iconId,
        polys: instantiateVectorIconPolys(iconId, cx, cy, radiusMm)
      };
    }
  }
  // Fallback: Scallop Emblem
  return {
    label: q || '스캘럽 엠블럼',
    iconId: 'seal_scallop',
    polys: instantiateVectorIconPolys('seal_scallop', cx, cy, radiusMm)
  };
}

// =====================================================================
// 3. 큐레이션 공방 컬러 팔레트 스트립 (하단 1-탭 채색용)
// =====================================================================
export const VECTOR_COLOR_PALETTES = [
  { id: 'blossom', label: '블라썸 파스텔', colors: ['#F4A29E', '#FDE2D2', '#B8E0D2', '#95B8D1', '#EAC4D5', '#3D312E'] },
  { id: 'stained', label: '스테인드글라스', colors: ['#0284C7', '#10B981', '#F59E0B', '#E11D48', '#8B5CF6', '#1E293B'] },
  { id: 'luxury',  label: '럭셔리 골드',   colors: ['#D4AF37', '#F3E5AB', '#1C1917', '#78350F', '#FAF7F2', '#B45309'] },
  { id: 'ocean',   label: '오션 그라데이션', colors: ['#0369A1', '#0EA5E9', '#38BDF8', '#7DD3FC', '#E0F2FE', '#0F172A'] },
  { id: 'botanic', label: '보태니컬 숲',   colors: ['#166534', '#22C55E', '#86EFAC', '#FDE047', '#D97706', '#292524'] }
];

// =====================================================================
// 4. 공용 <BlossomVectorQuickDock /> 컴포넌트
//    (글라스아트 · 토퍼 · 슈링클스 어디든 자연스럽게 녹아드는 컴팩트 벡터 툴바)
// =====================================================================
export default function BlossomVectorQuickDock({
  accentColor = '#0F766E',
  isDark = false,
  selectedCount = 0,
  shapeBuilderMode = null,   // null | 'merge' | 'erase'
  onToggleShapeBuilder,      // ('merge' | 'erase' | null) => void
  onApplyGradient,           // (gradSpec) => void
  onInsertVectorPolys,       // (polys, label) => void
  onBooleanOp,               // ('union' | 'subtract' | 'intersect') => void
  onQuickAction,             // ('duplicate' | 'flipH' | 'flipV' | 'smooth' | 'round' | 'simplify' | 'rotate45' | 'delete') => void
  onPickPaletteColor         // (hex) => void
}) {
  const [openDrawer, setOpenDrawer] = useState(null); // null | 'icons' | 'ai' | 'gradient'
  const [iconCat, setIconCat] = useState('badge');
  const [kwInput, setKwInput] = useState('');
  const [paletteIdx, setPaletteIdx] = useState(0);
  const [gradType, setGradType] = useState('linear');
  const [gradC1, setGradC1] = useState('#0284C7');
  const [gradC2, setGradC2] = useState('#38BDF8');
  const [gradAngle, setGradAngle] = useState(135);

  const curPalette = VECTOR_COLOR_PALETTES[paletteIdx] || VECTOR_COLOR_PALETTES[0];
  const panelCls = isDark ? 'bg-[#181C22] border-white/10 text-[#F2EFEA]' : 'bg-white border-[#E2DED6] text-[#1C2120]';
  const btnCls = isDark ? 'bg-white/[0.06] hover:bg-white/12 border-white/10 text-[#F2EFEA]' : 'bg-[#FAF9F6] hover:bg-[#F0ECE4] border-[#DFDAD0] text-[#1C2120]';

  const handleRunKeyword = () => {
    if (!kwInput.trim()) return;
    const res = generateVectorFromKeyword(kwInput, 105, 130, 32);
    onInsertVectorPolys?.(res.polys, res.label);
    setKwInput('');
    setOpenDrawer(null);
  };

  return (
    <div className={`shrink-0 rounded-xl border p-1.5 space-y-1.5 text-[10.5px] ${panelCls}`}>
      <div className="flex flex-wrap items-center gap-1">
        {/* 셰이프 빌더 (Vector Ink 핵심: 합치기 / 깎기 / 교차) */}
        <span className="px-1.5 py-0.5 rounded font-mono text-[9.5px] font-black text-white shrink-0" style={{ backgroundColor: accentColor }}>
          VECTOR PRO
        </span>
        <button
          type="button"
          onClick={() => onBooleanOp?.('union')}
          disabled={selectedCount < 2}
          className={`h-7 px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 ${btnCls}`}
          title="셰이프 빌더: 선택한 2개 이상 도형을 하나로 합치기"
        >
          <Combine className="w-3 h-3" /> 합치기
        </button>
        <button
          type="button"
          onClick={() => onBooleanOp?.('subtract')}
          disabled={selectedCount < 2}
          className={`h-7 px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-35 ${btnCls}`}
          title="셰이프 빌더: 앞 도형으로 뒤 도형 깎아내기"
        >
          <Scissors className="w-3 h-3" /> 깎기
        </button>
        {typeof onToggleShapeBuilder === 'function' && (
          <>
            <button
              type="button"
              onClick={() => onToggleShapeBuilder(shapeBuilderMode === 'merge' ? null : 'merge')}
              className={`h-7 px-2 rounded-lg border font-black inline-flex items-center gap-1 cursor-pointer ${
                shapeBuilderMode === 'merge' ? 'bg-amber-400 text-black border-amber-300 shadow' : btnCls
              }`}
              title="드래그 셰이프 빌더: 겹친 도형 위를 쓱 그어 하나로 합치기"
            >
              <Sparkles className="w-3 h-3" /> 드래그 합치기
            </button>
            <button
              type="button"
              onClick={() => onToggleShapeBuilder(shapeBuilderMode === 'erase' ? null : 'erase')}
              className={`h-7 px-2 rounded-lg border font-black inline-flex items-center gap-1 cursor-pointer ${
                shapeBuilderMode === 'erase' ? 'bg-rose-500 text-white border-rose-400 shadow' : btnCls
              }`}
              title="드래그 셰이프 지우개: 쓱 그은 영역/도형을 즉시 깎아 삭제"
            >
              <Scissors className="w-3 h-3" /> 드래그 삭제
            </button>
          </>
        )}
        {typeof onApplyGradient === 'function' && (
          <button
            type="button"
            onClick={() => setOpenDrawer((d) => (d === 'gradient' ? null : 'gradient'))}
            className={`h-7 px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 cursor-pointer ${openDrawer === 'gradient' ? 'text-white border-transparent' : btnCls}`}
            style={openDrawer === 'gradient' ? { backgroundColor: accentColor } : undefined}
            title="실시간 선형/원형 그라데이션 채색"
          >
            <Palette className="w-3 h-3" /> 그라데이션
          </button>
        )}

        {/* 맞춤형 벡터 아이콘 & 키워드 실루엣 */}
        <button
          type="button"
          onClick={() => setOpenDrawer((d) => (d === 'icons' ? null : 'icons'))}
          className={`h-7 px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 cursor-pointer ${openDrawer === 'icons' ? 'text-white border-transparent' : btnCls}`}
          style={openDrawer === 'icons' ? { backgroundColor: accentColor } : undefined}
        >
          <Shapes className="w-3 h-3" /> 벡터 아이콘(20)
        </button>
        <button
          type="button"
          onClick={() => setOpenDrawer((d) => (d === 'ai' ? null : 'ai'))}
          className={`h-7 px-2 rounded-lg border font-extrabold inline-flex items-center gap-1 cursor-pointer ${openDrawer === 'ai' ? 'text-white border-transparent' : btnCls}`}
          style={openDrawer === 'ai' ? { backgroundColor: accentColor } : undefined}
        >
          <Wand2 className="w-3 h-3" /> 키워드 벡터
        </button>

        {/* 선택 오브젝트 컨텍스트 퀵 액션 */}
        {selectedCount > 0 && (
          <div className="flex items-center gap-1 pl-1 border-l border-black/10 dark:border-white/10">
            <button type="button" onClick={() => onQuickAction?.('duplicate')} title="복제" className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${btnCls}`}><Copy className="w-3 h-3" /></button>
            <button type="button" onClick={() => onQuickAction?.('flipH')} title="좌우 반전" className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${btnCls}`}><FlipHorizontal2 className="w-3 h-3" /></button>
            <button type="button" onClick={() => onQuickAction?.('flipV')} title="상하 반전" className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${btnCls}`}><FlipVertical2 className="w-3 h-3" /></button>
            <button type="button" onClick={() => onQuickAction?.('smooth')} title="곡선 매끄럽게" className={`h-7 px-1.5 rounded-lg border font-bold inline-flex items-center gap-0.5 cursor-pointer ${btnCls}`}><Sparkles className="w-3 h-3" /> 스무딩</button>
            <button type="button" onClick={() => onQuickAction?.('round')} title="모서리 둥글게 (코너 필렛)" className={`h-7 px-1.5 rounded-lg border font-bold cursor-pointer ${btnCls}`}>모서리둥글게</button>
            <button type="button" onClick={() => onQuickAction?.('simplify')} title="불필요한 앵커 점 단순화" className={`h-7 px-1.5 rounded-lg border font-bold cursor-pointer ${btnCls}`}>점단순화</button>
            <button type="button" onClick={() => onQuickAction?.('rotate45')} title="45° 회전" className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${btnCls}`}><RotateCw className="w-3 h-3" /></button>
            <button type="button" onClick={() => onQuickAction?.('delete')} title="삭제" className="h-7 w-7 rounded-lg border border-rose-500/40 text-rose-500 flex items-center justify-center cursor-pointer"><Trash2 className="w-3 h-3" /></button>
          </div>
        )}

        {/* 1-탭 퀵 컬러 팔레트 스트립 */}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPaletteIdx((i) => (i + 1) % VECTOR_COLOR_PALETTES.length)}
            className={`h-6 px-1.5 rounded border text-[9.5px] font-bold cursor-pointer ${btnCls}`}
            title="컬러 팔레트 전환"
          >
            {curPalette.label}
          </button>
          <div className="flex items-center gap-0.5">
            {curPalette.colors.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onPickPaletteColor?.(hex)}
                title={`${hex} 즉시 적용`}
                className="w-5 h-5 rounded-md border border-black/20 cursor-pointer hover:scale-110 transition-transform"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 펼쳐지는 맞춤형 벡터 아이콘/배지 서랍 */}
      {openDrawer === 'icons' && (
        <div className={`p-2 rounded-lg border space-y-1.5 ${isDark ? 'bg-[#12151A] border-white/10' : 'bg-[#FAF9F6] border-[#E2DED6]'}`}>
          <div className="flex items-center gap-1">
            {VECTOR_ICON_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setIconCat(c.id)}
                className={`h-6 px-2 rounded-md text-[10px] font-extrabold cursor-pointer ${iconCat === c.id ? 'text-white' : btnCls}`}
                style={iconCat === c.id ? { backgroundColor: accentColor } : undefined}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
            {VECTOR_ICON_LIBRARY.filter((x) => x.cat === iconCat).map((ic) => (
              <button
                key={ic.id}
                type="button"
                onClick={() => {
                  const polys = instantiateVectorIconPolys(ic.id, 105, 130, 30);
                  onInsertVectorPolys?.(polys, ic.label);
                  setOpenDrawer(null);
                }}
                className={`h-7 px-2 rounded-lg border text-[10px] font-bold truncate cursor-pointer ${btnCls}`}
              >
                + {ic.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 펼쳐지는 키워드 벡터 실루엣 생성기 */}
      {openDrawer === 'ai' && (
        <div className={`p-2 rounded-lg border flex items-center gap-1.5 ${isDark ? 'bg-[#12151A] border-white/10' : 'bg-[#FAF9F6] border-[#E2DED6]'}`}>
          <input
            type="text"
            value={kwInput}
            onChange={(e) => setKwInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRunKeyword()}
            placeholder="원하는 도안 입력 (예: 튤립, 고래, 나비, 왕관, 연꽃, 십자가, 고양이)"
            className={`flex-1 h-7 px-2 rounded-md border text-[11px] outline-none ${isDark ? 'bg-black/40 border-white/15 text-white' : 'bg-white border-stone-300 text-stone-900'}`}
          />
          <button
            type="button"
            onClick={handleRunKeyword}
            className="h-7 px-3 rounded-md text-white text-[10.5px] font-black cursor-pointer shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            벡터 생성
          </button>
        </div>
      )}

      {/* 펼쳐지는 실시간 그라데이션 스튜디오 (Linear / Radial / Angle / 8종 프로 프리셋) */}
      {openDrawer === 'gradient' && (
        <div className={`p-2 rounded-lg border space-y-2 ${isDark ? 'bg-[#12151A] border-white/10' : 'bg-[#FAF9F6] border-[#E2DED6]'}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setGradType('linear')} className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer ${gradType === 'linear' ? 'text-white border-transparent' : btnCls}`} style={gradType === 'linear' ? { backgroundColor: accentColor } : undefined}>선형(Linear)</button>
            <button type="button" onClick={() => setGradType('radial')} className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer ${gradType === 'radial' ? 'text-white border-transparent' : btnCls}`} style={gradType === 'radial' ? { backgroundColor: accentColor } : undefined}>원형(Radial)</button>
            <input type="color" value={gradC1} onChange={(e) => setGradC1(e.target.value)} className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer" title="시작 색" />
            <input type="color" value={gradC2} onChange={(e) => setGradC2(e.target.value)} className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer" title="끝 색" />
            {gradType === 'linear' && (
              <label className="inline-flex items-center gap-1 font-mono text-[10px]">
                <span>각도 {gradAngle}°</span>
                <input type="range" min={0} max={360} step={15} value={gradAngle} onChange={(e) => setGradAngle(Number(e.target.value))} className="w-16" />
              </label>
            )}
            <button
              type="button"
              onClick={() => onApplyGradient?.(createGradientSpec(gradType, gradC1, gradC2, gradAngle))}
              className="ml-auto h-6 px-2.5 rounded-md text-white text-[10px] font-black cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              선택 도형에 적용
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
            {PRO_GRADIENT_PRESETS.map((gp) => (
              <button
                key={gp.id}
                type="button"
                onClick={() => {
                  setGradType(gp.type);
                  setGradC1(gp.c1);
                  setGradC2(gp.c2);
                  setGradAngle(gp.angle);
                  onApplyGradient?.(createGradientSpec(gp.type, gp.c1, gp.c2, gp.angle));
                }}
                className="h-7 rounded-lg border border-black/15 text-[9px] font-black text-white shadow-sm cursor-pointer truncate px-1"
                style={{
                  background: gp.type === 'radial'
                    ? `radial-gradient(circle, ${gp.c1}, ${gp.c2})`
                    : `linear-gradient(${gp.angle}deg, ${gp.c1}, ${gp.c2})`
                }}
              >
                {gp.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
