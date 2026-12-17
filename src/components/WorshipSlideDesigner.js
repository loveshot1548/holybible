// src/components/WorshipSlideDesigner.js
// 해성교회 예배 자막·송출 스튜디오 Pro v5 — WYSIWYG 자유 슬라이드 디자이너 & 레이어/소품 렌더링 엔진
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Magnet,
  Maximize2,
  Palette,
  Redo2,
  RotateCcw,
  Smile,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Video,
  X
} from 'lucide-react';

// =====================================================================
// 1. 상용급 확장 한글 서체 11종 + 전환 효과 + 이모티콘 팩 + 소품 기본값
// =====================================================================
export const FONT_OPTIONS_V5 = [
  { id: 'jua', label: '주아체 (유치부 깜찍)', family: "'Jua', sans-serif" },
  { id: 'gaegu', label: '개구쟁이 (동화 손글씨)', family: "'Gaegu', cursive" },
  { id: 'do_hyeon', label: '도현체 (유튜브·굵은 고딕)', family: "'Do Hyeon', sans-serif" },
  { id: 'gowun_dodum', label: '고운돋움 (동글·깔끔)', family: "'Gowun Dodum', sans-serif" },
  { id: 'pretendard', label: '프리텐다드 (표준 고딕)', family: "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" },
  { id: 'nanum_gothic', label: '나눔고딕 (가독성 본문)', family: "'Nanum Gothic', sans-serif" },
  { id: 'nanum_pen', label: '나눔손글씨 펜 (감성 묵상)', family: "'Nanum Pen Script', cursive" },
  { id: 'gowun_batang', label: '고운바탕 (성경 명조)', family: "'Gowun Batang', 'NanumMyeongjo', serif" },
  { id: 'noto_serif', label: '노토 세리프 (설교 격식)', family: "'Noto Serif KR', serif" },
  { id: 'song_myung', label: '송명체 (클래식 타이틀)', family: "'Song Myung', serif" },
  { id: 'black_han', label: '검은고딕 (초굵은 타이틀)', family: "'Black Han Sans', sans-serif" }
];

export const V5_FONTS_AND_ANIM_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Do+Hyeon&family=Gaegu:wght@700&family=Gowun+Batang:wght@700&family=Gowun+Dodum&family=Jua&family=Nanum+Gothic:wght@700;800&family=Nanum+Pen+Script&family=Noto+Serif+KR:wght@700;900&family=Song+Myung&display=swap');
  @keyframes hwlSlideFadeIn {
    0% { opacity: 0; }
    100% { opacity: 1; }
  }
  @keyframes hwlSlideUpIn {
    0% { opacity: 0; transform: translateY(36px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  @keyframes hwlSlideZoomIn {
    0% { opacity: 0; transform: scale(0.92); }
    100% { opacity: 1; transform: scale(1); }
  }
  @keyframes hwlSlideBlurIn {
    0% { opacity: 0; filter: blur(12px); }
    100% { opacity: 1; filter: blur(0); }
  }
  @keyframes hwlElFloat {
    0%, 100% { transform: translate(-50%, -50%) translateY(0px); }
    50% { transform: translate(-50%, -50%) translateY(-10px); }
  }
  @keyframes hwlElBounce {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.12); }
  }
  @keyframes hwlElSpinSlow {
    0% { transform: translate(-50%, -50%) rotate(0deg); }
    100% { transform: translate(-50%, -50%) rotate(360deg); }
  }
`;

export const TRANSITION_OPTIONS = [
  { id: 'none', label: '즉시' },
  { id: 'fade', label: '페이드' },
  { id: 'slide-up', label: '슬라이드업' },
  { id: 'zoom', label: '줌인' },
  { id: 'blur', label: '블러' }
];

export const CHURCH_EMOJI_GROUPS = [
  { label: '은혜·예배', items: ['🙏', '✝️', '⛪', '📖', '🕊️', '🎵', '🎶', '🙌', '✨', '🌟', '💛', '👑'] },
  { label: '유치부·동화', items: ['🌈', '☁️', '☀️', '🌸', '🌼', '🌱', '🍀', '🎈', '🎉', '🎁', '💖', '😊'] },
  { label: '환영·축하', items: ['👋', '🤗', '👏', '🎂', '🕯️', '🥳', '❤️', '🧡', '💫', '🦋', '🐑', '🍇'] }
];

export const DEFAULT_PROPS = {
  logoBugEnabled: false,
  logoBugPos: 'top-right',
  logoBugSize: 110,
  logoBugOpacity: 85,
  cornerClockEnabled: false,
  cornerBadgeEnabled: false,
  cornerBadgeText: '해성교회 유치부 주일예배',
  stickerText: '',
  stickerPos: 'top-left',
  chromaBg: 'none'
};

export const IDB_EL_PREFIX = '__idb__:';

export function parseYoutubeIdSafe(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : '';
}

export function getTransitionAnimationCss(transition = 'fade', durationMs = 350) {
  const ms = Math.max(120, Math.min(1500, Number(durationMs) || 350));
  if (transition === 'fade') return `hwlSlideFadeIn ${ms}ms ease-out both`;
  if (transition === 'slide-up') return `hwlSlideUpIn ${ms}ms cubic-bezier(0.22, 1, 0.36, 1) both`;
  if (transition === 'zoom') return `hwlSlideZoomIn ${ms}ms cubic-bezier(0.22, 1, 0.36, 1) both`;
  if (transition === 'blur') return `hwlSlideBlurIn ${ms}ms ease-out both`;
  return 'none';
}

export function createFreeElement(type, patch = {}) {
  const id = `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const base = {
    id,
    type,
    x: 50,
    y: 50,
    w: 58,
    h: 0,
    rotate: 0,
    opacity: 100,
    locked: false,
    hidden: false,
    anim: 'none',
    z: 10
  };
  if (type === 'text') {
    return {
      ...base,
      text: '새 자막을 입력하세요',
      fontId: 'jua',
      fontSize: 56,
      fontWeight: 900,
      color: '#FFFFFF',
      textAlign: 'center',
      letterSpacing: 0,
      lineHeight: 1.32,
      strokeWidth: 0,
      strokeColor: '#000000',
      shadowBlur: 14,
      shadowColor: 'rgba(0,0,0,0.72)',
      bgColor: '',
      bgOpacity: 0,
      radius: 18,
      padX: 28,
      padY: 16,
      ...patch
    };
  }
  if (type === 'emoji') {
    return { ...base, w: 12, h: 0, emoji: '✨', fontSize: 112, anim: 'float', ...patch };
  }
  if (type === 'image') {
    return {
      ...base,
      w: 34,
      h: 38,
      src: '',
      thumb: '',
      fit: 'contain',
      radius: 22,
      borderWidth: 0,
      borderColor: '#FFFFFF',
      shadow: true,
      ...patch
    };
  }
  if (type === 'video') {
    return {
      ...base,
      w: 48,
      h: 48,
      videoType: 'mp4',
      videoUrl: '',
      muted: true,
      loop: true,
      radius: 20,
      ...patch
    };
  }
  return {
    ...base,
    type: 'shape',
    shape: 'card',
    w: 56,
    h: 34,
    fillColor: '#FFFFFF',
    bgOpacity: 82,
    borderWidth: 3,
    borderColor: '#FDE68A',
    radius: 32,
    blur: 8,
    z: 5,
    ...patch
  };
}

function hexToRgba(hex, opacityPct) {
  const clean = String(hex || '').replace('#', '').trim();
  const alpha = Math.max(0, Math.min(1, (Number(opacityPct) || 0) / 100));
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  return `rgba(0,0,0,${alpha})`;
}

// =====================================================================
// 2. 공용 자유 레이어 렌더러 (회중 송출창 · 썸네일 · 디자이너 100% 동일 렌더링)
// =====================================================================
export function FreeformElementsLayer({
  elements = [],
  isMini = false,
  disableMediaAutoplay = false,
  editable = false,
  selectedId = '',
  onPointerDownEl,
  onResizeStartEl,
  onDoubleClickEl
}) {
  if (!Array.isArray(elements) || elements.length === 0) return null;
  const scaleFactor = isMini ? 0.16 : 1;

  const sorted = [...elements].sort((a, b) => (a.z || 0) - (b.z || 0));

  return sorted.map((el) => {
    if (el.hidden) return null;
    const fontObj = FONT_OPTIONS_V5.find((f) => f.id === el.fontId) || FONT_OPTIONS_V5[0];
    const isSelected = editable && el.id === selectedId;

    const animStyle =
      !isMini && !editable && el.anim === 'float'
        ? 'hwlElFloat 3.6s ease-in-out infinite'
        : !isMini && !editable && el.anim === 'bounce'
        ? 'hwlElBounce 2.2s ease-in-out infinite'
        : !isMini && !editable && el.anim === 'spin'
        ? 'hwlElSpinSlow 10s linear infinite'
        : undefined;

    const wrapStyle = {
      position: 'absolute',
      left: `${el.x ?? 50}%`,
      top: `${el.y ?? 50}%`,
      width: el.w ? `${el.w}%` : 'auto',
      height: el.h ? `${el.h}%` : 'auto',
      transform: `translate(-50%, -50%) rotate(${Number(el.rotate) || 0}deg)`,
      opacity: (el.opacity ?? 100) / 100,
      zIndex: 15 + (Number(el.z) || 0),
      pointerEvents: editable ? 'auto' : 'none',
      cursor: editable ? (el.locked ? 'not-allowed' : 'move') : 'default',
      animation: animStyle
    };

    const pulseCls = !isMini && !editable && el.anim === 'pulse' ? 'animate-pulse' : '';
    const resolvedImgSrc =
      el.type === 'image'
        ? el.src && !String(el.src).startsWith(IDB_EL_PREFIX)
          ? el.src
          : el.thumb || ''
        : '';

    return (
      <div
        key={el.id}
        style={wrapStyle}
        onPointerDown={(e) => {
          if (!editable) return;
          e.stopPropagation();
          onPointerDownEl?.(e, el);
        }}
        onDoubleClick={(e) => {
          if (!editable) return;
          e.stopPropagation();
          onDoubleClickEl?.(el);
        }}
        className={`select-none ${pulseCls} ${
          isSelected
            ? 'ring-[4px] ring-amber-400 shadow-[0_0_0_2px_rgba(0,0,0,0.8)]'
            : editable
            ? 'hover:ring-2 hover:ring-sky-400/70'
            : ''
        }`}
      >
        {el.type === 'shape' && (
          <div
            className="w-full h-full"
            style={{
              backgroundColor: hexToRgba(el.fillColor || '#FFFFFF', el.bgOpacity ?? 80),
              borderRadius:
                el.shape === 'circle'
                  ? '9999px'
                  : el.shape === 'pill'
                  ? '9999px'
                  : `${Math.round((el.radius ?? 24) * scaleFactor)}px`,
              border: el.borderWidth
                ? `${Math.max(1, Math.round(el.borderWidth * scaleFactor))}px solid ${el.borderColor || '#FFFFFF'}`
                : 'none',
              backdropFilter: el.blur ? `blur(${Math.round(el.blur * scaleFactor)}px)` : undefined
            }}
          />
        )}

        {el.type === 'text' && (
          <div
            className="w-full whitespace-pre-line break-keep"
            style={{
              fontFamily: fontObj.family,
              fontSize: `${Math.max(6, Math.round((Number(el.fontSize) || 56) * scaleFactor))}px`,
              fontWeight: el.fontWeight || 900,
              color: el.color || '#FFFFFF',
              textAlign: el.textAlign || 'center',
              letterSpacing: `${(Number(el.letterSpacing) || 0) * scaleFactor}px`,
              lineHeight: el.lineHeight || 1.32,
              WebkitTextStroke: el.strokeWidth
                ? `${Math.max(0.5, Number(el.strokeWidth) * scaleFactor)}px ${el.strokeColor || '#000000'}`
                : undefined,
              paintOrder: 'stroke fill',
              textShadow: el.shadowBlur
                ? `0 ${Math.max(1, Math.round(4 * scaleFactor))}px ${Math.max(2, Math.round(el.shadowBlur * scaleFactor))}px ${el.shadowColor || 'rgba(0,0,0,0.72)'}`
                : 'none',
              backgroundColor:
                el.bgColor && (el.bgOpacity ?? 0) > 0 ? hexToRgba(el.bgColor, el.bgOpacity) : 'transparent',
              borderRadius: `${Math.round((el.radius ?? 18) * scaleFactor)}px`,
              padding: `${Math.round((el.padY ?? 14) * scaleFactor)}px ${Math.round((el.padX ?? 24) * scaleFactor)}px`
            }}
          >
            {el.text || '텍스트'}
          </div>
        )}

        {el.type === 'emoji' && (
          <div
            className="text-center leading-none"
            style={{
              fontSize: `${Math.max(10, Math.round((Number(el.fontSize) || 112) * scaleFactor))}px`,
              filter: isMini ? 'none' : 'drop-shadow(0 8px 18px rgba(0,0,0,0.28))'
            }}
          >
            {el.emoji || '✨'}
          </div>
        )}

        {el.type === 'image' && (
          resolvedImgSrc ? (
            <img
              src={resolvedImgSrc}
              alt=""
              draggable={false}
              className="w-full h-full block"
              style={{
                objectFit: el.fit === 'cover' || el.fit === 'circle' ? 'cover' : 'contain',
                borderRadius: el.fit === 'circle' ? '9999px' : `${Math.round((el.radius ?? 22) * scaleFactor)}px`,
                border: el.borderWidth
                  ? `${Math.max(1, Math.round(el.borderWidth * scaleFactor))}px solid ${el.borderColor || '#FFFFFF'}`
                  : 'none',
                boxShadow: el.shadow && !isMini ? '0 18px 42px rgba(0,0,0,0.38)' : 'none'
              }}
            />
          ) : (
            <div className="w-full h-full min-h-[80px] rounded-2xl border-2 border-dashed border-amber-400/70 bg-black/40 flex items-center justify-center text-amber-200 font-bold text-[18px]">
              사진을 선택하세요
            </div>
          )
        )}

        {el.type === 'video' && (
          el.videoUrl ? (
            isMini || disableMediaAutoplay ? (
              <div
                className="w-full h-full bg-[#090D16] border border-emerald-400/60 flex flex-col items-center justify-center p-1 text-center overflow-hidden"
                style={{ borderRadius: `${Math.round((el.radius ?? 20) * scaleFactor)}px` }}
              >
                <span className={`${isMini ? 'text-[6px] px-1' : 'text-[22px] px-3 py-1'} rounded bg-emerald-500 text-black font-black`}>
                  {el.videoType === 'youtube' ? 'YOUTUBE PiP' : 'VIDEO PiP'}
                </span>
              </div>
            ) : el.videoType === 'youtube' ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${parseYoutubeIdSafe(el.videoUrl)}?autoplay=1&mute=${el.muted !== false ? 1 : 0}&loop=${el.loop !== false ? 1 : 0}&playlist=${parseYoutubeIdSafe(el.videoUrl)}&playsinline=1&controls=0`}
                title="pip-youtube"
                className="w-full h-full border-0"
                style={{ borderRadius: `${el.radius ?? 20}px` }}
                allow="autoplay; encrypted-media"
              />
            ) : (
              <video
                src={el.videoUrl}
                autoPlay
                loop={el.loop !== false}
                muted={el.muted !== false}
                playsInline
                className="w-full h-full object-cover block"
                style={{ borderRadius: `${el.radius ?? 20}px` }}
              />
            )
          ) : (
            <div className="w-full h-full min-h-[100px] rounded-2xl border-2 border-dashed border-emerald-400/70 bg-black/50 flex items-center justify-center text-emerald-200 font-bold text-[20px]">
              영상을 연결하세요
            </div>
          )
        )}

        {/* 선택 핸들 (디자이너 편집 모드 전용) */}
        {isSelected && !el.locked && (
          <>
            <div className="absolute -top-9 left-0 px-2.5 py-0.5 rounded bg-amber-400 text-black text-[18px] font-black whitespace-nowrap shadow">
              {el.type === 'text' ? '텍스트' : el.type === 'emoji' ? '이모티콘' : el.type === 'image' ? '사진' : el.type === 'video' ? '영상' : '도형'} · X:{Math.round(el.x)}% Y:{Math.round(el.y)}%
            </div>
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                onResizeStartEl?.(e, el);
              }}
              className="absolute -right-4 -bottom-4 w-8 h-8 rounded-full bg-amber-400 border-4 border-black shadow-lg cursor-nwse-resize flex items-center justify-center"
              title="드래그하여 크기 조절"
            >
              <Maximize2 className="w-3.5 h-3.5 text-black" />
            </div>
          </>
        )}
      </div>
    );
  });
}

// =====================================================================
// 3. Layer 2: 상시 소품 (Props) 오버레이 — 교회 로고 워터마크 · 시계 · 예배 배지 · 스티커
// =====================================================================
export function PropsOverlayLayer({ propsCfg, wordmarkSrc, clockStr, isLight = false, isMini = false }) {
  const p = { ...DEFAULT_PROPS, ...(propsCfg || {}) };
  if (isMini) return null;

  const posMap = {
    'top-left': 'top-7 left-9',
    'top-right': 'top-7 right-9',
    'bottom-left': 'bottom-8 left-9',
    'bottom-right': 'bottom-8 right-9'
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
      {p.logoBugEnabled && wordmarkSrc && (
        <div
          className={`absolute ${posMap[p.logoBugPos] || posMap['top-right']} transition-all`}
          style={{ opacity: Math.max(10, Math.min(100, Number(p.logoBugOpacity) ?? 85)) / 100 }}
        >
          <img
            src={wordmarkSrc}
            alt="교회 로고 워터마크"
            style={{ height: `${Math.max(36, Math.min(220, Number(p.logoBugSize) || 110))}px` }}
            className={`object-contain ${isLight ? 'drop-shadow-sm' : 'brightness-0 invert drop-shadow-xl'}`}
          />
        </div>
      )}

      {p.cornerBadgeEnabled && String(p.cornerBadgeText || '').trim() && (
        <div className="absolute top-7 left-9">
          <span
            className="px-5 py-2 rounded-full text-[22px] font-black tracking-wide shadow-lg backdrop-blur-md inline-block"
            style={{
              backgroundColor: isLight ? 'rgba(255,255,255,0.86)' : 'rgba(10,14,24,0.72)',
              color: isLight ? '#78350F' : '#FDE047',
              border: `2px solid ${isLight ? 'rgba(245,158,11,0.45)' : 'rgba(253,224,71,0.35)'}`
            }}
          >
            {p.cornerBadgeText}
          </span>
        </div>
      )}

      {p.cornerClockEnabled && clockStr && (
        <div className="absolute bottom-8 right-9">
          <span
            className="px-4 py-1.5 rounded-xl font-mono text-[26px] font-black tabular-nums shadow-lg backdrop-blur-md inline-block"
            style={{
              backgroundColor: isLight ? 'rgba(255,255,255,0.85)' : 'rgba(10,14,24,0.75)',
              color: isLight ? '#1E293B' : '#FFFFFF',
              border: `1px solid ${isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.2)'}`
            }}
          >
            {clockStr}
          </span>
        </div>
      )}

      {String(p.stickerText || '').trim() && (
        <div className={`absolute ${posMap[p.stickerPos] || posMap['bottom-left']}`}>
          <span
            className="px-5 py-2 rounded-2xl text-[26px] font-black shadow-xl backdrop-blur-md inline-block"
            style={{
              backgroundColor: isLight ? 'rgba(254,243,199,0.92)' : 'rgba(251,191,36,0.2)',
              color: isLight ? '#92400E' : '#FEF08A',
              border: `2px solid ${isLight ? '#F59E0B' : 'rgba(251,191,36,0.6)'}`
            }}
          >
            {p.stickerText}
          </span>
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 4. WYSIWYG 자유 슬라이드 디자이너 모달 (ProPresenter / Canva 스타일)
// =====================================================================
function makeThumbnailDataUrl(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const tw = 320;
        const th = Math.max(160, Math.round((img.height / Math.max(1, img.width)) * tw));
        const tc = document.createElement('canvas');
        tc.width = tw;
        tc.height = th;
        tc.getContext('2d').drawImage(img, 0, 0, tw, th);
        const out = tc.toDataURL('image/jpeg', 0.65);
        tc.width = 0;
        tc.height = 0;
        resolve(out);
      } catch (_) {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

export default function WorshipSlideDesigner({
  slide,
  cueTitle,
  baseStyle,
  computeBgCss,
  SparkleEffectOverlay,
  KidsFairyFrame,
  onSave,
  onClose,
  onLivePreview
}) {
  const [draft, setDraft] = useState(() => ({
    ...slide,
    header: slide?.header || '',
    text: slide?.text || '',
    sub: slide?.sub || '',
    notes: slide?.notes || '',
    hideDefaultText: Boolean(slide?.hideDefaultText),
    slideStyle: slide?.slideStyle ? { ...slide.slideStyle } : {},
    elements: Array.isArray(slide?.elements) ? slide.elements.map((e) => ({ ...e })) : []
  }));

  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [selectedId, setSelectedId] = useState(() => draft.elements[0]?.id || '');
  const [leftTab, setLeftTab] = useState('layers'); // 'layers' | 'text' | 'bg' | 'notes'
  const [showGuides, setShowGuides] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [liveSyncOn, setLiveSyncOn] = useState(true);
  const [snapGuide, setSnapGuide] = useState({ v: false, h: false });

  const stageWrapRef = useRef(null);
  const [stageScale, setStageScale] = useState(0.45);
  const imgInputRef = useRef(null);
  const bgImgInputRef = useRef(null);
  const vidInputRef = useRef(null);
  const textEditorRef = useRef(null);
  const dragInfoRef = useRef(null);

  const effStyle = { ...baseStyle, ...(draft.slideStyle || {}) };
  const baseW = effStyle.screenAspect === '4:3' ? 1440 : 1920;
  const baseH = 1080;
  const fontObj = FONT_OPTIONS_V5.find((f) => f.id === effStyle.fontId) || FONT_OPTIONS_V5[0];
  const hasMediaBg =
    (effStyle.bgType === 'image' && Boolean(effStyle.bgImage)) ||
    (effStyle.bgType === 'video' && Boolean(effStyle.bgVideo)) ||
    (effStyle.bgType === 'youtube' && Boolean(parseYoutubeIdSafe(effStyle.bgYoutube)));
  const isLightTheme = Boolean(effStyle.isLight) && !hasMediaBg;

  const commitDraft = useCallback(
    (updater, recordHistory = true) => {
      setDraft((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (recordHistory) {
          setHistory((h) => [...h.slice(-24), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    if (liveSyncOn && typeof onLivePreview === 'function') {
      onLivePreview(draft);
    }
  }, [draft, liveSyncOn, onLivePreview]);

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return undefined;
    const recalc = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      setStageScale(Math.min((r.width - 24) / baseW, (r.height - 24) / baseH));
    };
    recalc();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(recalc);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', recalc);
    return () => window.removeEventListener('resize', recalc);
  }, [baseW, baseH]);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const last = h[h.length - 1];
      setFuture((f) => [draft, ...f.slice(0, 24)]);
      setDraft(last);
      return h.slice(0, -1);
    });
  }, [draft]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const nxt = f[0];
      setHistory((h) => [...h.slice(-24), draft]);
      setDraft(nxt);
      return f.slice(1);
    });
  }, [draft]);

  const selectedEl = draft.elements.find((e) => e.id === selectedId) || null;

  const updateSelectedEl = useCallback(
    (patch, record = false) => {
      if (!selectedId) return;
      commitDraft(
        (prev) => ({
          ...prev,
          elements: prev.elements.map((el) => (el.id === selectedId ? { ...el, ...patch } : el))
        }),
        record
      );
    },
    [selectedId, commitDraft]
  );

  const addElement = (type, patch = {}) => {
    const maxZ = draft.elements.reduce((m, e) => Math.max(m, Number(e.z) || 0), 10);
    const defaultTextColor = isLightTheme ? effStyle.textColor || '#2D1E14' : '#FFFFFF';
    const el = createFreeElement(type, {
      z: maxZ + 1,
      ...(type === 'text' ? { fontId: effStyle.fontId || 'jua', color: defaultTextColor } : {}),
      ...patch
    });
    commitDraft((prev) => ({ ...prev, elements: [...prev.elements, el] }), true);
    setSelectedId(el.id);
  };

  const duplicateSelected = () => {
    if (!selectedEl) return;
    const maxZ = draft.elements.reduce((m, e) => Math.max(m, Number(e.z) || 0), 10);
    const copy = {
      ...selectedEl,
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x: Math.min(92, (selectedEl.x || 50) + 4),
      y: Math.min(92, (selectedEl.y || 50) + 4),
      z: maxZ + 1,
      locked: false
    };
    commitDraft((prev) => ({ ...prev, elements: [...prev.elements, copy] }), true);
    setSelectedId(copy.id);
  };

  const deleteElement = (id) => {
    commitDraft((prev) => ({ ...prev, elements: prev.elements.filter((e) => e.id !== id) }), true);
    if (selectedId === id) setSelectedId('');
  };

  const shiftZOrder = (id, delta) => {
    commitDraft((prev) => {
      const sorted = [...prev.elements].sort((a, b) => (a.z || 0) - (b.z || 0));
      const idx = sorted.findIndex((e) => e.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= sorted.length) return prev;
      const [moved] = sorted.splice(idx, 1);
      sorted.splice(target, 0, moved);
      const reassigned = sorted.map((e, i) => ({ ...e, z: (i + 1) * 2 }));
      return { ...prev, elements: reassigned };
    }, true);
  };

  // 기존 기본 자막(header/text/sub)을 개별 드래그 가능한 자유 요소로 즉시 변환
  const convertDefaultToFreeElements = () => {
    const newEls = [];
    const txtColor = isLightTheme ? effStyle.textColor || '#2D1E14' : '#FFFFFF';
    if (draft.header?.trim()) {
      newEls.push(
        createFreeElement('text', {
          text: draft.header,
          x: 50,
          y: 22,
          w: 50,
          fontId: effStyle.fontId || 'jua',
          fontSize: 30,
          color: effStyle.accentColor || '#D97706',
          bgColor: isLightTheme ? '#FFFFFF' : '#000000',
          bgOpacity: isLightTheme ? 82 : 45,
          radius: 999,
          padX: 30,
          padY: 10,
          shadowBlur: 0,
          z: 12
        })
      );
    }
    if (draft.text?.trim()) {
      newEls.push(
        createFreeElement('text', {
          text: draft.text,
          x: 50,
          y: 52,
          w: effStyle.textMaxWidth || 80,
          fontId: effStyle.fontId || 'jua',
          fontSize: effStyle.fontSize || 56,
          color: txtColor,
          textAlign: effStyle.textAlign || 'center',
          shadowBlur: isLightTheme ? 4 : 18,
          shadowColor: isLightTheme ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.88)',
          z: 14
        })
      );
    }
    if (draft.sub?.trim()) {
      newEls.push(
        createFreeElement('text', {
          text: draft.sub,
          x: 50,
          y: 80,
          w: 70,
          fontId: effStyle.fontId || 'jua',
          fontSize: 28,
          color: isLightTheme ? '#574233' : '#CBD5E1',
          shadowBlur: 4,
          z: 16
        })
      );
    }
    if (newEls.length === 0) {
      newEls.push(createFreeElement('text', { text: '새 자막을 입력하세요', color: txtColor, z: 14 }));
    }
    commitDraft(
      (prev) => ({ ...prev, hideDefaultText: true, elements: [...prev.elements, ...newEls] }),
      true
    );
    setSelectedId(newEls[Math.min(1, newEls.length - 1)].id);
  };

  // 상용 교회 레이아웃 템플릿 원클릭 적용
  const applyLayoutTemplate = (tplId) => {
    const mainTxt = draft.text || '하나님 사랑해요!\n기쁜 마음으로 예배드려요';
    const headTxt = draft.header || cueTitle || '해성교회 예배';
    const subTxt = draft.sub || '';
    const txtCol = isLightTheme ? effStyle.textColor || '#2D1E14' : '#FFFFFF';
    let els = [];

    if (tplId === 'lower_third') {
      els = [
        createFreeElement('shape', { shape: 'card', x: 50, y: 82, w: 88, h: 24, fillColor: '#0B101D', bgOpacity: 78, borderWidth: 2, borderColor: '#FBBF24', radius: 24, blur: 10, z: 4 }),
        createFreeElement('text', { text: headTxt, x: 50, y: 74, w: 80, fontId: 'do_hyeon', fontSize: 26, color: '#FCD34D', shadowBlur: 0, z: 10 }),
        createFreeElement('text', { text: mainTxt, x: 50, y: 84, w: 82, fontId: 'pretendard', fontSize: 44, color: '#FFFFFF', shadowBlur: 6, z: 12 })
      ];
    } else if (tplId === 'kids_card') {
      els = [
        createFreeElement('shape', { shape: 'card', x: 50, y: 52, w: 78, h: 66, fillColor: '#FFFFFF', bgOpacity: 88, borderWidth: 6, borderColor: '#FDE047', radius: 44, blur: 6, z: 4 }),
        createFreeElement('emoji', { emoji: '🌈', x: 18, y: 24, fontSize: 110, anim: 'float', z: 14 }),
        createFreeElement('emoji', { emoji: '✨', x: 82, y: 24, fontSize: 96, anim: 'pulse', z: 15 }),
        createFreeElement('text', { text: headTxt, x: 50, y: 30, w: 56, fontId: 'jua', fontSize: 32, color: '#D97706', bgColor: '#FEF3C7', bgOpacity: 95, radius: 999, padX: 28, padY: 10, shadowBlur: 0, z: 16 }),
        createFreeElement('text', { text: mainTxt, x: 50, y: 56, w: 68, fontId: 'jua', fontSize: 56, color: '#2D1E14', shadowBlur: 0, z: 18 }),
        ...(subTxt ? [createFreeElement('text', { text: subTxt, x: 50, y: 76, w: 64, fontId: 'gowun_dodum', fontSize: 28, color: '#78350F', shadowBlur: 0, z: 20 })] : [])
      ];
    } else if (tplId === 'photo_split') {
      els = [
        createFreeElement('image', { x: 27, y: 50, w: 40, h: 70, fit: 'cover', radius: 28, borderWidth: 4, borderColor: '#FFFFFF', shadow: true, z: 8 }),
        createFreeElement('text', { text: headTxt, x: 72, y: 28, w: 42, fontId: 'do_hyeon', fontSize: 30, color: '#FBBF24', textAlign: 'left', z: 12 }),
        createFreeElement('text', { text: mainTxt, x: 72, y: 54, w: 42, fontId: effStyle.fontId || 'jua', fontSize: 48, color: txtCol, textAlign: 'left', z: 14 })
      ];
    } else if (tplId === 'scripture_poster') {
      els = [
        createFreeElement('text', { text: '“', x: 18, y: 26, w: 12, fontId: 'gowun_batang', fontSize: 150, color: effStyle.accentColor || '#F59E0B', opacity: 45, shadowBlur: 0, z: 6 }),
        createFreeElement('text', { text: mainTxt, x: 50, y: 48, w: 76, fontId: 'noto_serif', fontSize: 52, color: txtCol, lineHeight: 1.48, z: 12 }),
        createFreeElement('shape', { shape: 'line', x: 50, y: 72, w: 18, h: 0.6, fillColor: effStyle.accentColor || '#F59E0B', bgOpacity: 90, borderWidth: 0, radius: 99, blur: 0, z: 10 }),
        createFreeElement('text', { text: headTxt, x: 50, y: 79, w: 50, fontId: 'gowun_batang', fontSize: 32, color: effStyle.accentColor || '#F59E0B', shadowBlur: 0, z: 14 })
      ];
    } else if (tplId === 'video_pip') {
      els = [
        createFreeElement('video', { x: 50, y: 42, w: 66, h: 58, videoType: 'mp4', radius: 24, z: 8 }),
        createFreeElement('text', { text: mainTxt, x: 50, y: 84, w: 84, fontId: 'jua', fontSize: 42, color: '#FFFFFF', bgColor: '#000000', bgOpacity: 68, radius: 18, padX: 28, padY: 12, z: 14 })
      ];
    } else {
      // 기본 복원
      commitDraft((prev) => ({ ...prev, hideDefaultText: false, elements: [] }), true);
      setSelectedId('');
      setShowTemplatePicker(false);
      return;
    }

    commitDraft((prev) => ({ ...prev, hideDefaultText: true, elements: els }), true);
    setSelectedId(els[els.length - 1]?.id || '');
    setShowTemplatePicker(false);
  };

  // 포인터 드래그 / 리사이즈 핸들러
  const handleElPointerDown = (e, el) => {
    setSelectedId(el.id);
    if (el.locked) return;
    setHistory((h) => [...h.slice(-24), draft]);
    setFuture([]);
    dragInfoRef.current = {
      mode: 'move',
      id: el.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: el.x ?? 50,
      startY: el.y ?? 50
    };
  };

  const handleElResizeStart = (e, el) => {
    setSelectedId(el.id);
    if (el.locked) return;
    setHistory((h) => [...h.slice(-24), draft]);
    setFuture([]);
    dragInfoRef.current = {
      mode: 'resize',
      id: el.id,
      type: el.type,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startW: el.w || 40,
      startH: el.h || 30,
      startFont: el.fontSize || 56
    };
  };

  useEffect(() => {
    const onMove = (e) => {
      const info = dragInfoRef.current;
      if (!info) return;
      const dxPct = ((e.clientX - info.startClientX) / (baseW * stageScale)) * 100;
      const dyPct = ((e.clientY - info.startClientY) / (baseH * stageScale)) * 100;

      if (info.mode === 'move') {
        let nx = Math.max(2, Math.min(98, info.startX + dxPct));
        let ny = Math.max(2, Math.min(98, info.startY + dyPct));
        let snapV = false;
        let snapH = false;
        if (showGuides) {
          if (Math.abs(nx - 50) < 1.6) { nx = 50; snapV = true; }
          if (Math.abs(ny - 50) < 1.6) { ny = 50; snapH = true; }
        }
        setSnapGuide({ v: snapV, h: snapH });
        setDraft((prev) => ({
          ...prev,
          elements: prev.elements.map((el) => (el.id === info.id ? { ...el, x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) } : el))
        }));
      } else if (info.mode === 'resize') {
        setDraft((prev) => ({
          ...prev,
          elements: prev.elements.map((el) => {
            if (el.id !== info.id) return el;
            if (info.type === 'emoji') {
              const nf = Math.max(24, Math.min(280, Math.round(info.startFont + (dxPct + dyPct) * 3.5)));
              return { ...el, fontSize: nf };
            }
            if (info.type === 'text') {
              const nw = Math.max(12, Math.min(96, Math.round(info.startW + dxPct * 2)));
              const nf = Math.max(18, Math.min(150, Math.round(info.startFont + dyPct * 2.2)));
              return { ...el, w: nw, fontSize: nf };
            }
            const nw = Math.max(6, Math.min(100, Math.round(info.startW + dxPct * 2)));
            const nh = Math.max(4, Math.min(100, Math.round(info.startH + dyPct * 2)));
            return { ...el, w: nw, h: nh };
          })
        }));
      }
    };
    const onUp = () => {
      if (dragInfoRef.current) {
        dragInfoRef.current = null;
        setSnapGuide({ v: false, h: false });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [baseW, baseH, stageScale, showGuides]);

  // 키보드 단축키 (Ctrl+Z / Ctrl+Y / Delete / 방향키 미세이동)
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteElement(selectedId);
      } else if (selectedEl && !selectedEl.locked && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 2 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateSelectedEl({
          x: Math.max(0, Math.min(100, Number(((selectedEl.x || 50) + dx).toFixed(1)))),
          y: Math.max(0, Math.min(100, Number(((selectedEl.y || 50) + dy).toFixed(1))))
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, selectedId, selectedEl, updateSelectedEl]);

  const handleUploadImageEl = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const thumb = await makeThumbnailDataUrl(dataUrl);
      if (selectedEl && selectedEl.type === 'image') {
        updateSelectedEl({ src: dataUrl, thumb }, true);
      } else {
        addElement('image', { src: dataUrl, thumb });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadVideoEl = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (selectedEl && selectedEl.type === 'video') {
      updateSelectedEl({ videoType: 'mp4', videoUrl: url }, true);
    } else {
      addElement('video', { videoType: 'mp4', videoUrl: url });
    }
  };

  const handleUploadSlideBgImg = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      commitDraft(
        (prev) => ({
          ...prev,
          slideStyle: { ...(prev.slideStyle || {}), bgType: 'image', bgImage: dataUrl, bgDim: 30, isLight: false }
        }),
        true
      );
    };
    reader.readAsDataURL(file);
  };

  const updateSlideStylePatch = (patch) => {
    commitDraft((prev) => ({ ...prev, slideStyle: { ...(prev.slideStyle || {}), ...patch } }), false);
  };

  const resolvedFullBgSlideImg =
    draft.image && !String(draft.image).startsWith(IDB_EL_PREFIX) ? draft.image : draft.thumb || '';

  return (
    <div className="fixed inset-0 z-[950] bg-black/85 backdrop-blur-sm flex flex-col text-[#E5E7EB] font-sans antialiased">
      {/* 상단 Pro 툴바 */}
      <header className="shrink-0 h-12 px-3 bg-[#10131C] border-b border-[#242938] flex items-center justify-between gap-2 overflow-x-auto no-sb">
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[10.5px] font-black tracking-wide">PRO DESIGNER</span>
          <span className="text-[12px] font-bold text-white truncate max-w-[160px] hidden sm:inline">{cueTitle || '슬라이드 편집'}</span>
          <div className="flex items-center gap-1 pl-2 border-l border-white/10">
            <button type="button" disabled={!history.length} onClick={handleUndo} className="w-7 h-7 rounded bg-[#1A1F2E] hover:bg-[#262E42] disabled:opacity-30 flex items-center justify-center cursor-pointer" title="실행 취소 (Ctrl+Z)">
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button type="button" disabled={!future.length} onClick={handleRedo} className="w-7 h-7 rounded bg-[#1A1F2E] hover:bg-[#262E42] disabled:opacity-30 flex items-center justify-center cursor-pointer" title="다시 실행 (Ctrl+Y)">
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 중앙 요소 추가 툴바 */}
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={() => addElement('text')} className="h-8 px-2.5 rounded bg-[#1B2233] hover:bg-amber-400 hover:text-black border border-white/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Type className="w-3.5 h-3.5" /> + 텍스트
          </button>
          <div className="relative">
            <button type="button" onClick={() => { setShowEmojiPicker((v) => !v); setShowTemplatePicker(false); }} className={`h-8 px-2.5 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${showEmojiPicker ? 'bg-amber-400 text-black border-amber-400' : 'bg-[#1B2233] hover:bg-[#263047] border-white/10'}`}>
              <Smile className="w-3.5 h-3.5" /> + 이모티콘
            </button>
          </div>
          <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadImageEl(e.target.files?.[0]); e.target.value = ''; }} />
          <button type="button" onClick={() => imgInputRef.current?.click()} className="h-8 px-2.5 rounded bg-[#1B2233] hover:bg-emerald-400 hover:text-black border border-white/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <ImageIcon className="w-3.5 h-3.5" /> + 사진
          </button>
          <input ref={vidInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { handleUploadVideoEl(e.target.files?.[0]); e.target.value = ''; }} />
          <button type="button" onClick={() => addElement('video')} className="h-8 px-2.5 rounded bg-[#1B2233] hover:bg-sky-400 hover:text-black border border-white/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Video className="w-3.5 h-3.5" /> + 영상
          </button>
          <button type="button" onClick={() => addElement('shape')} className="h-8 px-2.5 rounded bg-[#1B2233] hover:bg-purple-400 hover:text-black border border-white/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <Square className="w-3.5 h-3.5" /> + 카드/도형
          </button>
          <button type="button" onClick={() => { setShowTemplatePicker((v) => !v); setShowEmojiPicker(false); }} className={`h-8 px-2.5 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${showTemplatePicker ? 'bg-amber-400 text-black border-amber-400' : 'bg-[#1B2233] hover:bg-[#263047] border-amber-400/35 text-amber-300'}`}>
            <LayoutTemplate className="w-3.5 h-3.5" /> 구성 템플릿
          </button>
          <button type="button" onClick={() => setShowGuides((g) => !g)} className={`h-8 px-2 rounded border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${showGuides ? 'bg-sky-500/20 border-sky-400/50 text-sky-300' : 'bg-[#141824] border-white/10 text-slate-400'}`} title="중앙선 스냅 및 TV 안전 영역 가이드">
            <Magnet className="w-3.5 h-3.5" /> 가이드
          </button>
        </div>

        {/* 우측 저장 / 닫기 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <label className="hidden md:inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-300 cursor-pointer mr-1">
            <input type="checkbox" checked={liveSyncOn} onChange={(e) => setLiveSyncOn(e.target.checked)} />
            <span>실시간 송출 연동</span>
          </label>
          <button type="button" onClick={() => onSave(draft)} className="h-8 px-3.5 rounded bg-amber-400 hover:bg-amber-300 text-black text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Check className="w-3.5 h-3.5" /> 적용·저장
          </button>
          <button type="button" onClick={onClose} className="h-8 px-2.5 rounded bg-[#1E2434] hover:bg-[#2B3347] text-slate-200 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer">
            <X className="w-3.5 h-3.5" /> 닫기
          </button>
        </div>
      </header>

      {/* 이모티콘 빠른 선택 팝오버 */}
      {showEmojiPicker && (
        <div className="shrink-0 px-3 py-2.5 bg-[#151A27] border-b border-amber-400/40 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
            <span>이모티콘 클릭 시 캔버스 중앙에 즉시 추가됩니다 (드래그·크기·애니메이션 자유 조절)</span>
            <button type="button" onClick={() => setShowEmojiPicker(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {CHURCH_EMOJI_GROUPS.map((grp) => (
              <div key={grp.label} className="p-2 rounded-lg bg-[#0D1018] border border-white/10 space-y-1">
                <div className="text-[10px] font-bold text-slate-400">{grp.label}</div>
                <div className="flex flex-wrap gap-1">
                  {grp.items.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        addElement('emoji', { emoji: em });
                        setShowEmojiPicker(false);
                      }}
                      className="w-8 h-8 rounded bg-white/5 hover:bg-amber-400/25 text-[18px] flex items-center justify-center cursor-pointer transition-transform hover:scale-110"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 상용 레이아웃 구성 템플릿 팝오버 */}
      {showTemplatePicker && (
        <div className="shrink-0 px-3 py-2.5 bg-[#151A27] border-b border-amber-400/40 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
            <span>원클릭 상용 레이아웃 구성 프리셋 (적용 후 모든 요소 드래그·수정 가능)</span>
            <button type="button" onClick={() => setShowTemplatePicker(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 text-[11px]">
            {[
              { id: 'kids_card', label: '유치부 동화 카드', desc: '크림카드+무지개+별' },
              { id: 'lower_third', label: '하단 영화 자막', desc: '방송형 Lower-Third' },
              { id: 'photo_split', label: '좌측 사진+우측 자막', desc: '설교·광고 2단 구성' },
              { id: 'scripture_poster', label: '성구 포스터', desc: '명조체 말씀 강조' },
              { id: 'video_pip', label: '영상 PiP+자막', desc: '영상창+하단 자막' },
              { id: 'reset_default', label: '기본 중앙 복원', desc: '자유 요소 비우기' }
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => applyLayoutTemplate(tp.id)}
                className="p-2 rounded-lg bg-[#0D1018] hover:bg-[#1E2638] border border-white/10 hover:border-amber-400/60 text-left cursor-pointer"
              >
                <div className="font-black text-white">{tp.label}</div>
                <div className="text-[10px] text-slate-400">{tp.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3단 본문 워크스페이스 */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* [좌측 3열] 레이어 · 기본자막 · 개별배경 · 인도자 메모 */}
        <aside className="lg:col-span-3 h-full min-h-0 overflow-y-auto bg-[#0E1118] border-r border-[#222631] p-2.5 space-y-2.5">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#141824] border border-white/10 text-[10.5px] font-bold">
            {[
              { id: 'layers', label: `레이어(${draft.elements.length})` },
              { id: 'text', label: '기본글' },
              { id: 'bg', label: '개별배경' },
              { id: 'notes', label: '강단메모' }
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setLeftTab(tb.id)}
                className={`py-1.5 rounded cursor-pointer ${leftTab === tb.id ? 'bg-amber-400 text-black font-black' : 'text-slate-400 hover:text-white'}`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          {leftTab === 'layers' && (
            <div className="space-y-2">
              {!draft.hideDefaultText && (draft.header || draft.text || draft.sub) && (
                <button
                  type="button"
                  onClick={convertDefaultToFreeElements}
                  className="w-full py-2 px-2.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-200 text-[11px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> 기존 자막을 자유 드래그 요소로 분리
                </button>
              )}

              <label className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#141824] border border-white/10 text-[11px] font-bold cursor-pointer">
                <span>기본 자동 자막 숨기기</span>
                <input
                  type="checkbox"
                  checked={Boolean(draft.hideDefaultText)}
                  onChange={(e) => commitDraft((p) => ({ ...p, hideDefaultText: e.target.checked }), true)}
                />
              </label>

              {draft.elements.length === 0 ? (
                <div className="p-4 rounded-lg bg-[#121622] border border-dashed border-white/15 text-center space-y-1.5">
                  <Layers className="w-5 h-5 text-slate-500 mx-auto" />
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    상단에서 텍스트·이모티콘·사진·영상·도형을 추가하거나 [기존 자막 분리]를 눌러 자유롭게 배치하세요.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {[...draft.elements]
                    .sort((a, b) => (b.z || 0) - (a.z || 0))
                    .map((el) => {
                      const isSel = el.id === selectedId;
                      const label =
                        el.type === 'text'
                          ? el.text?.split('\n')[0] || '텍스트'
                          : el.type === 'emoji'
                          ? `${el.emoji} 이모티콘`
                          : el.type === 'image'
                          ? '사진 레이어'
                          : el.type === 'video'
                          ? `영상 (${el.videoType || 'mp4'})`
                          : `도형 (${el.shape || 'card'})`;
                      return (
                        <div
                          key={el.id}
                          onClick={() => setSelectedId(el.id)}
                          className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1 cursor-pointer text-[11px] ${
                            isSel ? 'bg-[#1D2436] border-amber-400 text-white' : 'bg-[#121622] border-white/10 text-slate-300'
                          }`}
                        >
                          <span className="truncate flex-1 font-bold">{label}</span>
                          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button type="button" onClick={() => shiftZOrder(el.id, 1)} className="p-1 text-slate-400 hover:text-white cursor-pointer" title="앞으로"><ArrowUp className="w-3 h-3" /></button>
                            <button type="button" onClick={() => shiftZOrder(el.id, -1)} className="p-1 text-slate-400 hover:text-white cursor-pointer" title="뒤로"><ArrowDown className="w-3 h-3" /></button>
                            <button
                              type="button"
                              onClick={() => commitDraft((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, hidden: !x.hidden } : x)) }), true)}
                              className="p-1 text-slate-400 hover:text-amber-300 cursor-pointer"
                              title="숨김/표시"
                            >
                              {el.hidden ? <EyeOff className="w-3 h-3 text-red-400" /> : <Eye className="w-3 h-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => commitDraft((p) => ({ ...p, elements: p.elements.map((x) => (x.id === el.id ? { ...x, locked: !x.locked } : x)) }), true)}
                              className="p-1 text-slate-400 hover:text-sky-300 cursor-pointer"
                              title="잠금"
                            >
                              {el.locked ? <Lock className="w-3 h-3 text-sky-400" /> : <Unlock className="w-3 h-3" />}
                            </button>
                            <button type="button" onClick={() => deleteElement(el.id)} className="p-1 text-slate-500 hover:text-red-400 cursor-pointer" title="삭제">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {leftTab === 'text' && (
            <div className="space-y-2 text-[11.5px]">
              <label className="block space-y-1">
                <span className="text-slate-400 font-bold">상단 소제목</span>
                <input
                  type="text"
                  value={draft.header}
                  onChange={(e) => commitDraft((p) => ({ ...p, header: e.target.value }), false)}
                  className="w-full h-8 px-2.5 rounded bg-[#080A0F] border border-white/15 text-white outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-bold">메인 자막 (프롬프터·미리보기 연동)</span>
                <textarea
                  rows={5}
                  value={draft.text}
                  onChange={(e) => commitDraft((p) => ({ ...p, text: e.target.value }), false)}
                  className="w-full p-2 rounded bg-[#080A0F] border border-white/15 text-white outline-none resize-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-400 font-bold">하단 부제</span>
                <input
                  type="text"
                  value={draft.sub}
                  onChange={(e) => commitDraft((p) => ({ ...p, sub: e.target.value }), false)}
                  className="w-full h-8 px-2.5 rounded bg-[#080A0F] border border-white/15 text-white outline-none"
                />
              </label>
            </div>
          )}

          {leftTab === 'bg' && (
            <div className="space-y-2.5 text-[11.5px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 inline-flex items-center gap-1"><Palette className="w-3.5 h-3.5" /> 이 슬라이드만 개별 배경</span>
                <button
                  type="button"
                  onClick={() => commitDraft((p) => ({ ...p, slideStyle: {} }), true)}
                  className="text-[10px] text-slate-400 hover:text-white underline cursor-pointer inline-flex items-center gap-0.5"
                >
                  <RotateCcw className="w-3 h-3" /> 초기화
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'solid', label: '단색' },
                  { id: 'gradient', label: '그라데' },
                  { id: 'image', label: '사진' }
                ].map((bt) => (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => updateSlideStylePatch({ bgType: bt.id })}
                    className={`h-7 rounded text-[10.5px] font-bold cursor-pointer ${effStyle.bgType === bt.id ? 'bg-amber-400 text-black' : 'bg-[#0A0C12] text-slate-400'}`}
                  >
                    {bt.label}
                  </button>
                ))}
              </div>
              {effStyle.bgType === 'solid' && (
                <label className="h-8 px-2.5 rounded bg-[#0A0C12] border border-white/15 flex items-center justify-between cursor-pointer">
                  <span>단색</span>
                  <input type="color" value={effStyle.bgSolid || '#FFFDF0'} onChange={(e) => updateSlideStylePatch({ bgSolid: e.target.value })} className="w-6 h-6 bg-transparent border-0 cursor-pointer" />
                </label>
              )}
              {effStyle.bgType === 'gradient' && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {(effStyle.bgGradStops || ['#FFFDF0', '#FEF08A']).map((hex, idx) => (
                      <input
                        key={idx}
                        type="color"
                        value={hex}
                        onChange={(e) => {
                          const next = [...(effStyle.bgGradStops || ['#FFFDF0', '#FEF08A'])];
                          next[idx] = e.target.value;
                          updateSlideStylePatch({ bgGradStops: next });
                        }}
                        className="w-8 h-7 rounded bg-[#0A0C12] border border-white/15 cursor-pointer"
                      />
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-[10.5px]">
                    <span>각도</span>
                    <input type="range" min={0} max={360} value={effStyle.bgGradAngle ?? 145} onChange={(e) => updateSlideStylePatch({ bgGradAngle: Number(e.target.value) })} className="flex-1" />
                    <span className="font-mono w-8 text-right">{effStyle.bgGradAngle ?? 145}°</span>
                  </label>
                </div>
              )}
              {effStyle.bgType === 'image' && (
                <div>
                  <input ref={bgImgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { handleUploadSlideBgImg(e.target.files?.[0]); e.target.value = ''; }} />
                  <button type="button" onClick={() => bgImgInputRef.current?.click()} className="w-full h-8 rounded bg-[#1D2436] border border-white/15 font-bold cursor-pointer">
                    이 슬라이드 전용 배경 사진 선택
                  </button>
                </div>
              )}
              <label className="flex items-center gap-2 text-[11px]">
                <span>어둡기</span>
                <input type="range" min={0} max={85} value={effStyle.bgDim ?? 0} onChange={(e) => updateSlideStylePatch({ bgDim: Number(e.target.value) })} className="flex-1" />
                <span className="font-mono w-8 text-right">{effStyle.bgDim ?? 0}%</span>
              </label>
              <label className="flex items-center justify-between text-[11px] font-bold cursor-pointer">
                <span>구름·별 유치부 프레임</span>
                <input type="checkbox" checked={Boolean(effStyle.kidsFrame)} onChange={(e) => updateSlideStylePatch({ kidsFrame: e.target.checked })} />
              </label>
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <span className="text-slate-300 font-bold block">이 슬라이드 전환 효과</span>
                <div className="grid grid-cols-3 gap-1">
                  {TRANSITION_OPTIONS.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => updateSlideStylePatch({ transition: tr.id })}
                      className={`h-7 rounded text-[10px] font-bold cursor-pointer ${(effStyle.transition || 'fade') === tr.id ? 'bg-amber-400 text-black' : 'bg-[#0A0C12] text-slate-400'}`}
                    >
                      {tr.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {leftTab === 'notes' && (
            <div className="space-y-2 text-[11.5px]">
              <div className="text-amber-300 font-bold">인도자·설교자 전용 무대 메모</div>
              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                회중 화면에는 보이지 않으며, 강단 프롬프터(?worship_live=stage)에만 크게 표시됩니다.
              </p>
              <textarea
                rows={6}
                value={draft.notes || ''}
                onChange={(e) => commitDraft((p) => ({ ...p, notes: e.target.value }), false)}
                placeholder="예: 여기서 아이들과 함께 두 손 높이 들고 인사 / 찬양 2절 후 반주만 유지"
                className="w-full p-2.5 rounded-lg bg-[#080A0F] border border-amber-400/40 text-white outline-none resize-none"
              />
            </div>
          )}
        </aside>

        {/* [중앙 6열] 인터랙티브 16:9 / 4:3 WYSIWYG 캔버스 */}
        <section
          ref={stageWrapRef}
          onPointerDown={() => setSelectedId('')}
          className="lg:col-span-6 h-full min-h-[260px] bg-[#07090E] relative flex items-center justify-center overflow-hidden p-3"
        >
          <div
            style={{
              width: `${baseW}px`,
              height: `${baseH}px`,
              transform: `scale(${stageScale})`,
              transformOrigin: 'center center'
            }}
            className="shrink-0 relative overflow-hidden shadow-[0_0_0_2px_rgba(255,255,255,0.22)] rounded-sm"
          >
            {/* 배경 */}
            <div
              style={{ ...computeBgCss(effStyle), fontFamily: fontObj.family }}
              className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden"
            >
              {resolvedFullBgSlideImg && (
                <img src={resolvedFullBgSlideImg} alt="" className="absolute inset-0 w-full h-full object-contain pointer-events-none" />
              )}
              {(effStyle.bgDim ?? 0) > 0 && (
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: `rgba(5, 7, 12, ${(effStyle.bgDim ?? 0) / 100})` }} />
              )}
              {SparkleEffectOverlay && (
                <SparkleEffectOverlay effect={effStyle.bgEffect} color={effStyle.bgEffectColor} intensity={effStyle.bgEffectIntensity} />
              )}
              {KidsFairyFrame && effStyle.kidsFrame && !resolvedFullBgSlideImg && (
                <KidsFairyFrame accentColor={effStyle.accentColor} isLight={isLightTheme} />
              )}

              {/* 기본 자막 미리보기 (hideDefaultText가 꺼져 있을 때) */}
              {!draft.hideDefaultText && !resolvedFullBgSlideImg && (
                <div
                  className="relative z-10 w-full px-8 space-y-4 pointer-events-none"
                  style={{
                    maxWidth: `${effStyle.textMaxWidth || 80}%`,
                    textAlign: effStyle.textAlign || 'center',
                    transform: `translate(${Number(effStyle.offsetX) || 0}%, ${Number(effStyle.offsetY) || 0}%)`
                  }}
                >
                  {draft.header && (
                    <div>
                      <span
                        className="px-5 py-1.5 text-[22px] rounded-full font-black inline-block"
                        style={{
                          backgroundColor: isLightTheme ? 'rgba(255,255,255,0.82)' : 'rgba(0,0,0,0.35)',
                          color: effStyle.accentColor || '#D97706'
                        }}
                      >
                        {draft.header}
                      </span>
                    </div>
                  )}
                  <p
                    className="font-black whitespace-pre-line break-keep"
                    style={{
                      fontSize: `${effStyle.fontSize || 52}px`,
                      lineHeight: 1.38,
                      color: isLightTheme ? effStyle.textColor : '#FFFFFF'
                    }}
                  >
                    {draft.text}
                  </p>
                  {draft.sub && (
                    <div className="text-[20px] font-bold opacity-75" style={{ color: isLightTheme ? '#2D1E14' : '#FFFFFF' }}>
                      {draft.sub}
                    </div>
                  )}
                </div>
              )}

              {/* 자유 레이어 오브젝트 */}
              <FreeformElementsLayer
                elements={draft.elements}
                editable
                disableMediaAutoplay
                selectedId={selectedId}
                onPointerDownEl={handleElPointerDown}
                onResizeStartEl={handleElResizeStart}
                onDoubleClickEl={(el) => {
                  if (el.type === 'text') textEditorRef.current?.focus();
                }}
              />

              {/* 안전영역 + 스냅 가이드 */}
              {showGuides && (
                <div className="absolute inset-0 pointer-events-none z-50">
                  <div className="absolute inset-[4%] border-2 border-dashed border-sky-400/35 rounded" />
                  <div className={`absolute top-0 bottom-0 left-1/2 -translate-x-1/2 ${snapGuide.v ? 'w-[3px] bg-amber-400' : 'w-[1px] bg-white/15'}`} />
                  <div className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 ${snapGuide.h ? 'h-[3px] bg-amber-400' : 'h-[1px] bg-white/15'}`} />
                </div>
              )}
            </div>
          </div>

          <div className="absolute bottom-2 left-3 text-[10.5px] font-mono text-slate-400 bg-black/65 px-2.5 py-1 rounded-full border border-white/10">
            요소 클릭·드래그 이동 · 우하단 원형 핸들 크기조절 · 방향키 미세이동 · Del 삭제
          </div>
        </section>

        {/* [우측 3열] 선택 요소 정밀 속성 인스펙터 */}
        <aside className="lg:col-span-3 h-full min-h-0 overflow-y-auto bg-[#0E1118] border-l border-[#222631] p-3 space-y-3 text-[11.5px]">
          {!selectedEl ? (
            <div className="p-4 rounded-xl bg-[#141824] border border-white/10 text-center space-y-2 mt-4">
              <Sparkles className="w-6 h-6 text-amber-400 mx-auto" />
              <div className="font-black text-white text-[12.5px]">자유 요소 디자이너 준비 완료</div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                캔버스에서 요소를 선택하거나 상단에서 <b>+ 텍스트 / + 이모티콘 / + 사진 / + 영상 / + 카드</b>를 눌러 추가하세요.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <span className="font-black text-amber-300">
                  {selectedEl.type === 'text' ? '텍스트 속성' : selectedEl.type === 'emoji' ? '이모티콘 속성' : selectedEl.type === 'image' ? '사진 속성' : selectedEl.type === 'video' ? '영상 속성' : '도형/카드 속성'}
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={duplicateSelected} className="h-6 px-2 rounded bg-[#1B2233] hover:bg-[#263047] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Copy className="w-3 h-3" /> 복제
                  </button>
                  <button type="button" onClick={() => deleteElement(selectedEl.id)} className="h-6 px-2 rounded bg-red-600/20 hover:bg-red-600/40 text-red-300 text-[10px] font-bold cursor-pointer">
                    삭제
                  </button>
                </div>
              </div>

              {/* [A] 텍스트 전용 속성 */}
              {selectedEl.type === 'text' && (
                <div className="space-y-2.5">
                  <textarea
                    ref={textEditorRef}
                    rows={3}
                    value={selectedEl.text || ''}
                    onChange={(e) => updateSelectedEl({ text: e.target.value })}
                    className="w-full p-2 rounded-lg bg-[#080A0F] border border-amber-400/40 text-white text-[12px] outline-none resize-none"
                    placeholder="자막 내용 입력"
                  />
                  <select
                    value={selectedEl.fontId || 'jua'}
                    onChange={(e) => updateSelectedEl({ fontId: e.target.value }, true)}
                    className="w-full h-8 px-2 rounded bg-[#080A0F] border border-white/15 text-white font-bold outline-none"
                  >
                    {FONT_OPTIONS_V5.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>크기</span><span className="font-mono">{selectedEl.fontSize}px</span></span>
                      <input type="range" min={18} max={140} value={selectedEl.fontSize || 56} onChange={(e) => updateSelectedEl({ fontSize: Number(e.target.value) })} className="w-full" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>행간</span><span className="font-mono">{selectedEl.lineHeight || 1.32}</span></span>
                      <input type="range" min={10} max={22} value={Math.round((selectedEl.lineHeight || 1.32) * 10)} onChange={(e) => updateSelectedEl({ lineHeight: Number(e.target.value) / 10 })} className="w-full" />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 flex items-center justify-between cursor-pointer">
                      <span>글자색</span>
                      <input type="color" value={selectedEl.color || '#FFFFFF'} onChange={(e) => updateSelectedEl({ color: e.target.value })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'left', Icon: AlignLeft },
                        { id: 'center', Icon: AlignCenter },
                        { id: 'right', Icon: AlignRight }
                      ].map(({ id, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateSelectedEl({ textAlign: id }, true)}
                          className={`h-8 rounded flex items-center justify-center cursor-pointer ${selectedEl.textAlign === id ? 'bg-amber-400 text-black' : 'bg-[#080A0F] text-slate-400'}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>외곽선</span><span className="font-mono">{selectedEl.strokeWidth || 0}px</span></span>
                      <input type="range" min={0} max={10} value={selectedEl.strokeWidth || 0} onChange={(e) => updateSelectedEl({ strokeWidth: Number(e.target.value) })} className="w-full" />
                    </label>
                    <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 flex items-center justify-between cursor-pointer self-end">
                      <span>테두리색</span>
                      <input type="color" value={selectedEl.strokeColor || '#000000'} onChange={(e) => updateSelectedEl({ strokeColor: e.target.value })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>자간</span><span className="font-mono">{selectedEl.letterSpacing || 0}px</span></span>
                      <input type="range" min={-4} max={24} value={selectedEl.letterSpacing || 0} onChange={(e) => updateSelectedEl({ letterSpacing: Number(e.target.value) })} className="w-full" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>그림자</span><span className="font-mono">{selectedEl.shadowBlur || 0}</span></span>
                      <input type="range" min={0} max={32} value={selectedEl.shadowBlur || 0} onChange={(e) => updateSelectedEl({ shadowBlur: Number(e.target.value) })} className="w-full" />
                    </label>
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 flex items-center justify-between cursor-pointer">
                        <span>배경 박스</span>
                        <input type="color" value={selectedEl.bgColor || '#000000'} onChange={(e) => updateSelectedEl({ bgColor: e.target.value, bgOpacity: selectedEl.bgOpacity || 55 })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                      </label>
                      <label className="space-y-0.5">
                        <span className="flex justify-between text-[10px]"><span>박스 투명도</span><span className="font-mono">{selectedEl.bgOpacity || 0}%</span></span>
                        <input type="range" min={0} max={100} value={selectedEl.bgOpacity || 0} onChange={(e) => updateSelectedEl({ bgOpacity: Number(e.target.value) })} className="w-full" />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* [B] 이모티콘 전용 속성 */}
              {selectedEl.type === 'emoji' && (
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <span className="text-slate-400 font-bold">이모티콘 직접 입력</span>
                    <input
                      type="text"
                      value={selectedEl.emoji || ''}
                      onChange={(e) => updateSelectedEl({ emoji: e.target.value })}
                      className="w-full h-9 px-3 rounded bg-[#080A0F] border border-white/15 text-[20px] text-center outline-none"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <span className="flex justify-between text-[10.5px]"><span>크기</span><span className="font-mono">{selectedEl.fontSize || 112}px</span></span>
                    <input type="range" min={24} max={280} value={selectedEl.fontSize || 112} onChange={(e) => updateSelectedEl({ fontSize: Number(e.target.value) })} className="w-full" />
                  </label>
                  <div className="space-y-1">
                    <span className="text-slate-400 font-bold block">움직임 애니메이션</span>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { id: 'none', label: '정지' },
                        { id: 'float', label: '둥실' },
                        { id: 'pulse', label: '반짝' },
                        { id: 'bounce', label: '통통' },
                        { id: 'spin', label: '회전' }
                      ].map((an) => (
                        <button
                          key={an.id}
                          type="button"
                          onClick={() => updateSelectedEl({ anim: an.id }, true)}
                          className={`h-7 rounded text-[10px] font-bold cursor-pointer ${(selectedEl.anim || 'none') === an.id ? 'bg-amber-400 text-black' : 'bg-[#080A0F] text-slate-400'}`}
                        >
                          {an.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* [C] 사진 전용 속성 */}
              {selectedEl.type === 'image' && (
                <div className="space-y-2.5">
                  <button type="button" onClick={() => imgInputRef.current?.click()} className="w-full h-8 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-bold cursor-pointer">
                    사진 파일 업로드 / 변경
                  </button>
                  <input
                    type="url"
                    value={String(selectedEl.src || '').startsWith('data:') ? '' : selectedEl.src || ''}
                    onChange={(e) => updateSelectedEl({ src: e.target.value, thumb: e.target.value })}
                    placeholder="또는 이미지 URL 붙여넣기"
                    className="w-full h-8 px-2.5 rounded bg-[#080A0F] border border-white/15 text-[11px] outline-none"
                  />
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'contain', label: '원본비율' },
                      { id: 'cover', label: '꽉 채움' },
                      { id: 'circle', label: '원형 프레임' }
                    ].map((ft) => (
                      <button
                        key={ft.id}
                        type="button"
                        onClick={() => updateSelectedEl({ fit: ft.id }, true)}
                        className={`h-7 rounded text-[10.5px] font-bold cursor-pointer ${(selectedEl.fit || 'contain') === ft.id ? 'bg-amber-400 text-black' : 'bg-[#080A0F] text-slate-400'}`}
                      >
                        {ft.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>모서리 둥글기</span><span className="font-mono">{selectedEl.radius ?? 22}px</span></span>
                      <input type="range" min={0} max={120} value={selectedEl.radius ?? 22} onChange={(e) => updateSelectedEl({ radius: Number(e.target.value) })} className="w-full" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>테두리 두께</span><span className="font-mono">{selectedEl.borderWidth || 0}px</span></span>
                      <input type="range" min={0} max={20} value={selectedEl.borderWidth || 0} onChange={(e) => updateSelectedEl({ borderWidth: Number(e.target.value) })} className="w-full" />
                    </label>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 inline-flex items-center gap-2 cursor-pointer">
                      <span>테두리색</span>
                      <input type="color" value={selectedEl.borderColor || '#FFFFFF'} onChange={(e) => updateSelectedEl({ borderColor: e.target.value })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={selectedEl.shadow !== false} onChange={(e) => updateSelectedEl({ shadow: e.target.checked })} />
                      <span>그림자</span>
                    </label>
                  </div>
                </div>
              )}

              {/* [D] 영상 PiP 전용 속성 */}
              {selectedEl.type === 'video' && (
                <div className="space-y-2.5">
                  <button type="button" onClick={() => vidInputRef.current?.click()} className="w-full h-8 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300 font-bold cursor-pointer">
                    로컬 MP4 / WebM 영상 올리기
                  </button>
                  <input
                    type="url"
                    value={selectedEl.videoType === 'youtube' ? selectedEl.videoUrl || '' : ''}
                    onChange={(e) => updateSelectedEl({ videoType: 'youtube', videoUrl: e.target.value })}
                    placeholder="또는 유튜브 영상 링크 (https://youtu.be/...)"
                    className="w-full h-8 px-2.5 rounded bg-[#080A0F] border border-white/15 text-[11px] outline-none"
                  />
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={selectedEl.muted !== false} onChange={(e) => updateSelectedEl({ muted: e.target.checked })} />
                      <span>음소거</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input type="checkbox" checked={selectedEl.loop !== false} onChange={(e) => updateSelectedEl({ loop: e.target.checked })} />
                      <span>반복 재생</span>
                    </label>
                  </div>
                  <label className="block space-y-0.5">
                    <span className="flex justify-between text-[10.5px]"><span>모서리 둥글기</span><span className="font-mono">{selectedEl.radius ?? 20}px</span></span>
                    <input type="range" min={0} max={80} value={selectedEl.radius ?? 20} onChange={(e) => updateSelectedEl({ radius: Number(e.target.value) })} className="w-full" />
                  </label>
                </div>
              )}

              {/* [E] 도형 / 카드 전용 속성 */}
              {selectedEl.type === 'shape' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { id: 'card', label: '카드' },
                      { id: 'pill', label: '캡슐' },
                      { id: 'circle', label: '원형' },
                      { id: 'line', label: '구분선' }
                    ].map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => updateSelectedEl({ shape: sh.id, ...(sh.id === 'line' ? { h: 0.8 } : {}) }, true)}
                        className={`h-7 rounded text-[10.5px] font-bold cursor-pointer ${(selectedEl.shape || 'card') === sh.id ? 'bg-amber-400 text-black' : 'bg-[#080A0F] text-slate-400'}`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 flex items-center justify-between cursor-pointer">
                      <span>채우기</span>
                      <input type="color" value={selectedEl.fillColor || '#FFFFFF'} onChange={(e) => updateSelectedEl({ fillColor: e.target.value })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                    <label className="h-8 px-2 rounded bg-[#080A0F] border border-white/15 flex items-center justify-between cursor-pointer">
                      <span>테두리</span>
                      <input type="color" value={selectedEl.borderColor || '#FDE68A'} onChange={(e) => updateSelectedEl({ borderColor: e.target.value })} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>채움 불투명도</span><span className="font-mono">{selectedEl.bgOpacity ?? 80}%</span></span>
                      <input type="range" min={0} max={100} value={selectedEl.bgOpacity ?? 80} onChange={(e) => updateSelectedEl({ bgOpacity: Number(e.target.value) })} className="w-full" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="flex justify-between text-[10.5px]"><span>유리 블러</span><span className="font-mono">{selectedEl.blur ?? 8}px</span></span>
                      <input type="range" min={0} max={24} value={selectedEl.blur ?? 8} onChange={(e) => updateSelectedEl({ blur: Number(e.target.value) })} className="w-full" />
                    </label>
                  </div>
                </div>
              )}

              {/* 공통 위치 · 크기 · 회전 · 정렬 컨트롤 */}
              <div className="pt-2.5 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300">위치 · 크기 · 회전</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => updateSelectedEl({ x: 50 }, true)} className="px-1.5 py-0.5 rounded bg-[#1B2233] text-[9.5px] font-bold cursor-pointer">가로중앙</button>
                    <button type="button" onClick={() => updateSelectedEl({ y: 50 }, true)} className="px-1.5 py-0.5 rounded bg-[#1B2233] text-[9.5px] font-bold cursor-pointer">세로중앙</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <label className="space-y-0.5">
                    <span className="flex justify-between"><span>X 위치</span><span className="font-mono">{Math.round(selectedEl.x ?? 50)}%</span></span>
                    <input type="range" min={0} max={100} value={selectedEl.x ?? 50} onChange={(e) => updateSelectedEl({ x: Number(e.target.value) })} className="w-full" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="flex justify-between"><span>Y 위치</span><span className="font-mono">{Math.round(selectedEl.y ?? 50)}%</span></span>
                    <input type="range" min={0} max={100} value={selectedEl.y ?? 50} onChange={(e) => updateSelectedEl({ y: Number(e.target.value) })} className="w-full" />
                  </label>
                </div>
                {selectedEl.type !== 'emoji' && (
                  <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                    <label className="space-y-0.5">
                      <span className="flex justify-between"><span>가로 폭(W)</span><span className="font-mono">{Math.round(selectedEl.w || 50)}%</span></span>
                      <input type="range" min={6} max={100} value={selectedEl.w || 50} onChange={(e) => updateSelectedEl({ w: Number(e.target.value) })} className="w-full" />
                    </label>
                    {selectedEl.type !== 'text' && (
                      <label className="space-y-0.5">
                        <span className="flex justify-between"><span>세로 높이(H)</span><span className="font-mono">{Math.round(selectedEl.h || 30)}%</span></span>
                        <input type="range" min={1} max={100} value={selectedEl.h || 30} onChange={(e) => updateSelectedEl({ h: Number(e.target.value) })} className="w-full" />
                      </label>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                  <label className="space-y-0.5">
                    <span className="flex justify-between"><span>회전</span><span className="font-mono">{selectedEl.rotate || 0}°</span></span>
                    <input type="range" min={-180} max={180} value={selectedEl.rotate || 0} onChange={(e) => updateSelectedEl({ rotate: Number(e.target.value) })} className="w-full" />
                  </label>
                  <label className="space-y-0.5">
                    <span className="flex justify-between"><span>불투명도</span><span className="font-mono">{selectedEl.opacity ?? 100}%</span></span>
                    <input type="range" min={5} max={100} value={selectedEl.opacity ?? 100} onChange={(e) => updateSelectedEl({ opacity: Number(e.target.value) })} className="w-full" />
                  </label>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
