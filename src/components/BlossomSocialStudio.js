// src/components/BlossomSocialStudio.js
// 블라썸토퍼 아틀리에 4K UHD 하이엔드 화보 · 시네마틱 릴스 스튜디오 v2.0
// - 가짜 일러스트·조잡한 스트라이프 0% · 실제 4K UHD(2160×3840) 출력 · 물리 기반 PBR 스튜디오 배경 6종 + 커스텀 4K 배경 사진 업로드
// - 누끼 작품 실물 그림자(Ambient Occlusion + Cast Shadow) 스튜디오 합성 · 멀티컷 릴스(BGM 믹싱) · 원클릭 카드뉴스
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Maximize2,
  PanelLeft,
  PanelRight,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Upload,
  Video,
  Wand2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

// ============================================================================
// [1] 4K UHD / FHD 출력 포맷 · 에디토리얼 템플릿 · 컬러 LUT · 광학 조명 메타
// ============================================================================
const ASPECT_FORMATS = [
  { id: 'reels', label: '릴스·스토리 9:16', w: 1080, h: 1920, w4k: 2160, h4k: 3840, tag: '9:16 릴스' },
  { id: 'feed45', label: '인스타 피드 4:5', w: 1080, h: 1350, w4k: 2160, h4k: 2700, tag: '4:5 피드' },
  { id: 'square', label: '정사각 1:1', w: 1080, h: 1080, w4k: 2160, h4k: 2160, tag: '1:1' },
  { id: 'youtube', label: '가로 시네마 16:9', w: 1920, h: 1080, w4k: 3840, h4k: 2160, tag: '16:9' }
];

const EDITORIAL_TEMPLATES = [
  { id: 'editorial_magazine', name: '에디토리얼 매거진', sub: '킨포크·디올 화보 조판', badge: 'BEST', defaultPad: 52 },
  { id: 'glass_atelier', name: '글라스모피즘 룩북', sub: '프로스티드 글라스 카드', badge: 'HOT', defaultPad: 36 },
  { id: 'cinema_35mm', name: '35mm 시네마 릴스', sub: '필름 레터박스 · 영화 자막', badge: 'REELS', defaultPad: 0 },
  { id: 'class_poster', name: '원데이 모집 포스터', sub: '일정·가격·예약 CTA', badge: 'CLASS', defaultPad: 56 },
  { id: 'luxury_polaroid', name: '아틀리에 폴라로이드', sub: '린넨 위 인화지 프레임', badge: 'WARM', defaultPad: 64 },
  { id: 'process_triptych', name: '3컷 공정 필름스트립', sub: '제작과정 3분할 화보', badge: '3-CUT', defaultPad: 48 },
  { id: 'split_compare', name: 'Before · After 스플릿', sub: '도안 ↔ 완성 실사 비교', badge: 'B/A', defaultPad: 32 },
  { id: 'dark_gallery', name: '다크 갤러리 전시', sub: '미술관 스포트라이트 · 골드', badge: 'LUXE', defaultPad: 68 }
];

const COLOR_LUTS = [
  { id: 'natural', name: '원본 선명 (무보정)', br: 100, ct: 100, sat: 100, warm: 0, glow: 0, grain: 0, vig: 0 },
  { id: 'seongsu_morning', name: '성수 모닝 자연광', br: 104, ct: 103, sat: 102, warm: 4, glow: 10, grain: 0, vig: 6 },
  { id: 'portra400', name: '코닥 포트라 400', br: 103, ct: 105, sat: 106, warm: 12, glow: 8, grain: 8, vig: 12 },
  { id: 'fuji_cream', name: '후지 크림 파스텔', br: 106, ct: 97, sat: 95, warm: 9, glow: 14, grain: 5, vig: 6 },
  { id: 'golden_hour', name: '골든 아워 노을', br: 102, ct: 107, sat: 112, warm: 20, glow: 16, grain: 6, vig: 16 },
  { id: 'mood_espresso', name: '무드 에스프레소', br: 95, ct: 114, sat: 90, warm: 8, glow: 4, grain: 10, vig: 26 },
  { id: 'airy_white', name: '에어리 스튜디오', br: 108, ct: 102, sat: 97, warm: -3, glow: 8, grain: 0, vig: 0 }
];

const LIGHTING_OVERLAYS = [
  { id: 'none', name: '조명 효과 없음 (권장)' },
  { id: 'soft_sunbeam', name: '은은한 창가 햇살' },
  { id: 'window_blinds', name: '부드러운 커튼 채광' },
  { id: 'dappled_leaves', name: '보태니컬 나뭇잎 그림자' },
  { id: 'glass_prism', name: '미세 프리즘 광채' },
  { id: 'warm_bokeh', name: '따뜻한 촛불 보케' }
];

const PBR_BACKDROPS = [
  { id: 'limewash_ivory', name: '라임워시 아이보리', kind: 'plaster', c1: '#F6F2EB', c2: '#E9E1D4', accent: '#C47B6A', dark: false },
  { id: 'travertine_stone', name: '트래버틴 대리석', kind: 'marble', c1: '#F1EBE1', c2: '#DFD4C3', accent: '#8C6D53', dark: false },
  { id: 'washed_linen', name: '워시드 린넨 천', kind: 'linen', c1: '#F4EFE6', c2: '#E5DCCD', accent: '#B46958', dark: false },
  { id: 'warm_oak', name: '화이트 오크 우드', kind: 'wood', c1: '#EADBC8', c2: '#D8C2A6', accent: '#7C5338', dark: false },
  { id: 'sage_plaster', name: '세이지 미장 벽면', kind: 'plaster', c1: '#ECF2ED', c2: '#D8E3DA', accent: '#0F766E', dark: false },
  { id: 'blossom_silk', name: '블라썸 크림 실크', kind: 'plaster', c1: '#FAF2EE', c2: '#EEDFD8', accent: '#C47B6A', dark: false },
  { id: 'obsidian_gallery', name: '다크 갤러리 흑석', kind: 'slate', c1: '#232429', c2: '#101114', accent: '#D4AF37', dark: true },
  { id: 'espresso_velvet', name: '에스프레소 스톤', kind: 'slate', c1: '#2A211D', c2: '#140F0D', accent: '#DF9AA4', dark: true }
];

const CAMERA_MOTIONS = [
  { id: 'zoom_in', label: '서서히 줌인' },
  { id: 'zoom_out', label: '우아한 줌아웃' },
  { id: 'pan_right', label: '좌→우 패닝' },
  { id: 'pan_up', label: '아래→위 틸트' },
  { id: 'float', label: '감성 부유' },
  { id: 'static', label: '고정 컷' }
];

const TRANSITIONS = [
  { id: 'crossfade', label: '크로스 페이드' },
  { id: 'film_flash', label: '소프트 빛 전환' },
  { id: 'slide_up', label: '위로 슬라이드' },
  { id: 'zoom_burst', label: '시네마 줌 전환' }
];

const KINETIC_STYLES = [
  { id: 'slide_up', label: '부드럽게 올라오기' },
  { id: 'fade_elegant', label: '에디토리얼 페이드' },
  { id: 'typewriter', label: '타자기 타이핑' },
  { id: 'static', label: '고정 자막' }
];

const FONT_PRESETS = [
  { id: 'pretendard', label: '모던 고딕 (Pretendard)', family: "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif", serif: "'Georgia', 'Times New Roman', serif" },
  { id: 'editorial_serif', label: '매거진 명조 (Noto Serif)', family: "'Noto Serif KR', 'Batang', 'Georgia', serif", serif: "'Georgia', 'Playfair Display', serif" },
  { id: 'round_craft', label: '부드러운 공방체 (Gowun Dodum)', family: "'Gowun Dodum', 'Pretendard', 'Malgun Gothic', sans-serif", serif: "'Georgia', serif" },
  { id: 'hand_letter', label: '감성 바탕체 (Nanum Myeongjo)', family: "'Nanum Myeongjo', 'Gowun Batang', 'Batang', serif", serif: "'Georgia', serif" },
  { id: 'poster_bold', label: '포스터 임팩트 (Black Han)', family: "'Black Han Sans', 'Pretendard', 'Malgun Gothic', sans-serif", serif: "'Impact', 'Georgia', serif" },
  { id: 'cute_jua', label: '귀여운 손글씨 (Jua/Dongle)', family: "'Jua', 'Gowun Dodum', 'Malgun Gothic', sans-serif", serif: "'Georgia', serif" },
  { id: 'pen_script', label: '캘리 펜글씨 (Nanum Pen)', family: "'Nanum Pen Script', 'Gowun Batang', cursive, serif", serif: "'Georgia', italic, serif" },
  { id: 'minimal_mono', label: '아키텍트 모노 (Mono)', family: "ui-monospace, 'SFMono-Regular', 'Pretendard', monospace", serif: "ui-monospace, monospace" }
];

const PHOTO_FRAME_SHAPES = [
  { id: 'default', label: '기본 프레임' },
  { id: 'rect', label: '직각 사각' },
  { id: 'rounded', label: '소프트 라운드' },
  { id: 'arch', label: '아치형 창문' },
  { id: 'circle', label: '정원형' },
  { id: 'oval', label: '타원형 카메오' }
];

const BGM_MOODS = [
  { id: 'piano_warm', label: '🎹 따뜻한 아틀리에 피아노' },
  { id: 'guitar_spring', label: '🎸 봄날 어쿠스틱 기타' },
  { id: 'lofi_cafe', label: '☕ 감성 공방 로파이' },
  { id: 'none', label: '🔇 무음 (인스타 앱 음원용)' }
];

const CRAFT_COPY_PRESETS = {
  glass_art: {
    eyebrow: 'GIMPO ATELIER · STAINED GLASS ART',
    headline: '햇살이 머무는 유리 위의 작은 정원',
    subline: '불 없이 안전하게, 초보자도 2시간 만에 완성하는 글라스아트 원데이',
    badge: '1:1 맞춤 · 김포 예약제',
    price: '수강료 45,000원~',
    schedule: '매주 화~토 · 11:00 / 14:00 / 19:00',
    cta: '프로필 링크 · DM 예약',
    tags: '#김포글라스아트 #글라스아트원데이 #김포공방 #블라썸토퍼 #선캐처만들기 #김포이색데이트 #감성공방 #스테인드글라스 #취미클래스 #김포원데이클래스 #핸드메이드선물 #집들이선물 #유리공예 #원데이클래스추천 #릴스추천'
  },
  topper: {
    eyebrow: 'BLOSSOM TOPPER · PAPER ART STUDIO',
    headline: '기념일을 가장 빛나게, 맞춤 페이퍼 토퍼',
    subline: '한 층 한 층 정성껏 쌓아 올린 입체 색지 페이퍼 아트',
    badge: '당일 시안 · 전국 택배',
    price: '맞춤 제작 12,000원~',
    schedule: '상시 주문제작 · 원데이·창업반 운영',
    cta: '카카오채널 · DM 주문',
    tags: '#케이크토퍼 #생일토퍼 #김포토퍼 #블라썸토퍼 #환갑토퍼 #칠순토퍼 #여행토퍼 #페이퍼아트 #토퍼원데이클래스 #토퍼창업반 #기념일토퍼 #주문제작토퍼 #김포공방 #핸드메이드 #릴스'
  },
  foaming_ceramic: {
    eyebrow: 'BLOSSOM ATELIER · FOAMING CERAMIC',
    headline: '손끝에서 피어나는 오브제, 발포세라믹',
    subline: '가마 없이 완성하는 몽글몽글 감성 도자기 오브제 클래스',
    badge: '키즈·커플·출강 가능',
    price: '원데이 40,000원~',
    schedule: '김포 아틀리에 · 소수 정예 예약제',
    cta: 'DM · 네이버 예약',
    tags: '#발포세라믹 #발포세라믹원데이 #김포공방 #블라썸토퍼 #도자기오브제 #감성인테리어 #김포원데이클래스 #커플데이트 #주말취미 #오브제만들기 #핸드메이드소품 #공방창업'
  },
  jesmonite: {
    eyebrow: 'BLOSSOM ATELIER · JESMONITE OBJECT',
    headline: '테라조 감성 그대로, 제스모나이트 트레이',
    subline: '친환경 수성 레진으로 만드는 나만의 인테리어 오브제',
    badge: '당일 완성 · 포장 포함',
    price: '원데이 45,000원~',
    schedule: '화~토 상시 예약 · 기업 출강',
    cta: '네이버 예약 · DM',
    tags: '#제스모나이트 #제스모나이트원데이 #테라조트레이 #김포공방 #블라썸토퍼 #친환경공예 #인테리어오브제 #집들이선물 #김포데이트 #원데이클래스'
  },
  shrinkles: {
    eyebrow: 'BLOSSOM ATELIER · SHRINKLES CRAFT',
    headline: '구우면 마법처럼, 감성 슈링클스 키링',
    subline: 'UV 레진 코팅으로 영롱하게 완성하는 나만의 굿즈',
    badge: '키즈·학교·복지관 출강',
    price: '체험 키트 · 단체 출강',
    schedule: '단체 출강 · 원데이 상시 문의',
    cta: '출강·클래스 DM 문의',
    tags: '#슈링클스 #슈링클스키링 #김포공방 #블라썸토퍼 #어린이체험 #학교출강 #레진키링 #핸드메이드키링 #원데이클래스 #공방체험'
  }
};

// ============================================================================
// [2] 물리 기반 PBR 고해상도 스튜디오 배경 텍스처 캐시 (단색/줄무늬 0%!)
// ============================================================================
const pbrTextureCache = new Map();

function hexToRgbTuple(hex) {
  const h = String(hex || '#F4F0E8').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function getPbrBackdropCanvas(bd) {
  if (!bd || bd.url) return null;
  if (pbrTextureCache.has(bd.id)) return pbrTextureCache.get(bd.id);

  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  // 기본 2톤 라이팅 베이스
  const baseG = ctx.createLinearGradient(0, 0, S, S);
  baseG.addColorStop(0, bd.c1);
  baseG.addColorStop(1, bd.c2);
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, S, S);

  const [r1, g1, b1] = hexToRgbTuple(bd.c1);
  const [r2, g2, b2] = hexToRgbTuple(bd.c2);
  let seed = bd.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17) & 0x7fffffff;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (bd.kind === 'plaster' || bd.kind === 'slate') {
    // 성수동 라임워시 / 다크 갤러리 흑석 미장 구름 텍스처
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const cx = rand() * S;
      const cy = rand() * S;
      const rad = 110 + rand() * 290;
      const isLight = i % 2 === 0;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const col = isLight
        ? (bd.dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.22)')
        : (bd.dark ? 'rgba(0,0,0,0.18)' : `rgba(${Math.max(0, r2 - 28)},${Math.max(0, g2 - 28)},${Math.max(0, b2 - 28)},0.12)`);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // 미세 스톤/미장 입자
    const imgD = ctx.getImageData(0, 0, S, S);
    const d = imgD.data;
    const amp = bd.dark ? 11 : 7;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rand() - 0.5) * amp;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(imgD, 0, 0);
    // 갤러리 상단 스포트라이트 원뿔광
    if (bd.dark) {
      const sp = ctx.createRadialGradient(S * 0.5, S * 0.18, 20, S * 0.5, S * 0.32, S * 0.72);
      sp.addColorStop(0, 'rgba(255,244,218,0.14)');
      sp.addColorStop(0.5, 'rgba(255,244,218,0.04)');
      sp.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = sp;
      ctx.fillRect(0, 0, S, S);
    }
    ctx.restore();
  } else if (bd.kind === 'marble') {
    // 이탈리안 트래버틴 대리석 수평 석재 결 + 천연 기공
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const y = rand() * S;
      const thick = 4 + rand() * 34;
      const g = ctx.createLinearGradient(0, y - thick, 0, y + thick);
      const darkTone = i % 3 === 0;
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, darkTone ? `rgba(${r2 - 36},${g2 - 38},${b2 - 42},0.16)` : 'rgba(255,253,248,0.22)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.008 + i) * 14 + (rand() - 0.5) * 8);
      }
      ctx.lineTo(S, y + thick);
      ctx.lineTo(0, y + thick);
      ctx.closePath();
      ctx.fill();
    }
    // 천연 트래버틴 미세 기공
    for (let i = 0; i < 180; i++) {
      const px = rand() * S;
      const py = rand() * S;
      const rw = 3 + rand() * 20;
      const rh = 1 + rand() * 3.2;
      ctx.fillStyle = `rgba(${r2 - 52},${g2 - 54},${b2 - 56},${0.06 + rand() * 0.09})`;
      ctx.beginPath();
      ctx.ellipse(px, py, rw, rh, (rand() - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (bd.kind === 'linen') {
    // 내추럴 워시드 린넨 패브릭 직조(Weave) + 은은한 천 주름
    ctx.save();
    for (let x = 0; x < S; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? `rgba(${r2 - 32},${g2 - 32},${b2 - 34},0.08)` : 'rgba(255,255,255,0.09)';
      ctx.fillRect(x, 0, 1.4, S);
    }
    for (let y = 0; y < S; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? `rgba(${r2 - 36},${g2 - 36},${b2 - 38},0.085)` : 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, S, 1.4);
    }
    // 자연스러운 천 주름 음영 3줄
    for (let f = 0; f < 4; f++) {
      const fx = S * (0.18 + f * 0.24);
      const fg = ctx.createLinearGradient(fx - 90, 0, fx + 90, 0);
      fg.addColorStop(0, 'rgba(0,0,0,0)');
      fg.addColorStop(0.42, 'rgba(70,55,40,0.055)');
      fg.addColorStop(0.58, 'rgba(255,255,255,0.14)');
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(fx - 90, 0, 180, S);
    }
    ctx.restore();
  } else if (bd.kind === 'wood') {
    // 화이트 오크 원목 테이블 나뭇결
    ctx.save();
    for (let y = 0; y < S; y += 2) {
      const wave = Math.sin(y * 0.025) * 0.5 + Math.sin(y * 0.09 + 1.3) * 0.3 + Math.sin(y * 0.007) * 0.2;
      const a = 0.04 + Math.abs(wave) * 0.085;
      ctx.fillStyle = wave > 0 ? `rgba(${r2 - 48},${g2 - 54},${b2 - 58},${a})` : `rgba(255,250,242,${a * 0.9})`;
      ctx.fillRect(0, y, S, 2);
    }
    // 원목 판재 이음선
    [S * 0.33, S * 0.67].forEach((py) => {
      ctx.fillStyle = `rgba(${r2 - 64},${g2 - 68},${b2 - 72},0.16)`;
      ctx.fillRect(0, py, S, 1.5);
    });
    ctx.restore();
  }

  // 은은한 스튜디오 상단 자연광 낙하
  const topLight = ctx.createRadialGradient(S * 0.25, S * 0.12, 10, S * 0.35, S * 0.25, S * 0.95);
  topLight.addColorStop(0, bd.dark ? 'rgba(255,248,232,0.07)' : 'rgba(255,253,248,0.28)');
  topLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topLight;
  ctx.fillRect(0, 0, S, S);

  void r1; void g1; void b1;
  pbrTextureCache.set(bd.id, c);
  return c;
}

// ============================================================================
// [3] 프로시저럴 35mm 필름 그레인 & 진짜 광학 가우시안 블러 조명 오버레이
// ============================================================================
let cachedGrainCanvas = null;
function getFilmGrainCanvas() {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const g = document.createElement('canvas');
  g.width = 180;
  g.height = 180;
  const gctx = g.getContext('2d');
  const img = gctx.createImageData(180, 180);
  const d = img.data;
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed & 255;
    d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
  }
  gctx.putImageData(img, 0, 0);
  cachedGrainCanvas = g;
  return g;
}

function drawOpticalLightingOverlay(ctx, W, H, lightId, intensityPct = 35, timePhase = 0) {
  if (!lightId || lightId === 'none' || intensityPct <= 0) return;
  const alpha = Math.max(0, Math.min(1, intensityPct / 100));
  const s = Math.min(W, H) / 1080;
  const drift = Math.sin(timePhase * Math.PI * 2) * 14 * s;

  ctx.save();
  if (lightId === 'window_blinds') {
    // ★ 진짜 44px 가우시안 블러 커튼/블라인드 채광 (딱딱한 얼룩말 줄무늬 0%!)
    ctx.filter = `blur(${Math.round(38 * s)}px)`;
    ctx.translate(W * 0.5 + drift, H * 0.5);
    ctx.rotate(-0.36);
    const span = Math.hypot(W, H) * 1.15;
    const band = span / 6.5;
    ctx.globalCompositeOperation = 'multiply';
    for (let y = -span * 0.55; y < span * 0.55; y += band) {
      const grad = ctx.createLinearGradient(0, y, 0, y + band * 0.45);
      grad.addColorStop(0, 'rgba(42,32,24,0)');
      grad.addColorStop(0.5, `rgba(42,32,24,${0.14 * alpha})`);
      grad.addColorStop(1, 'rgba(42,32,24,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-span * 0.6, y, span * 1.2, band * 0.45);
    }
    ctx.globalCompositeOperation = 'screen';
    for (let y = -span * 0.55; y < span * 0.55; y += band) {
      const grad = ctx.createLinearGradient(0, y + band * 0.45, 0, y + band);
      grad.addColorStop(0, 'rgba(255,246,225,0)');
      grad.addColorStop(0.5, `rgba(255,246,225,${0.12 * alpha})`);
      grad.addColorStop(1, 'rgba(255,246,225,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-span * 0.6, y + band * 0.45, span * 1.2, band * 0.55);
    }
    ctx.filter = 'none';
  } else if (lightId === 'dappled_leaves') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = `blur(${Math.round(34 * s)}px)`;
    ctx.fillStyle = `rgba(38, 42, 34, ${0.18 * alpha})`;
    const leaves = [
      [0.08, 0.12, 220, 74, 0.45], [0.22, 0.04, 180, 62, 0.72],
      [0.92, 0.16, 230, 76, -0.52], [0.84, 0.88, 250, 82, -0.6],
      [0.14, 0.90, 210, 68, 0.48]
    ];
    leaves.forEach(([fx, fy, rx, ry, rot], idx) => {
      ctx.save();
      ctx.translate(W * fx + drift * (idx % 2 === 0 ? 1 : -0.7), H * fy);
      ctx.rotate(rot + Math.sin(timePhase * Math.PI * 2 + idx) * 0.03);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * s, ry * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.filter = 'none';
  } else if (lightId === 'soft_sunbeam') {
    ctx.globalCompositeOperation = 'screen';
    const g = ctx.createRadialGradient(W * 0.12 + drift, H * 0.06, 20 * s, W * 0.28 + drift, H * 0.24, Math.max(W, H) * 0.82);
    g.addColorStop(0, `rgba(255, 246, 224, ${0.42 * alpha})`);
    g.addColorStop(0.45, `rgba(255, 235, 202, ${0.14 * alpha})`);
    g.addColorStop(1, 'rgba(255, 235, 202, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else if (lightId === 'glass_prism') {
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = `blur(${Math.round(32 * s)}px)`;
    const px = W * 0.76 + drift;
    const py = H * 0.22;
    [
      ['rgba(255,110,130,0.28)', -32],
      ['rgba(255,215,95,0.28)', -10],
      ['rgba(95,235,195,0.28)', 12],
      ['rgba(120,175,255,0.28)', 34]
    ].forEach(([col, off]) => {
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.72 * alpha;
      ctx.beginPath();
      ctx.ellipse(px + off * s, py + off * 0.7 * s, 130 * s, 36 * s, -0.52, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.filter = 'none';
  } else if (lightId === 'warm_bokeh') {
    ctx.globalCompositeOperation = 'screen';
    [
      [0.14, 0.16, 110], [0.86, 0.14, 140], [0.80, 0.44, 76],
      [0.18, 0.78, 120], [0.88, 0.82, 130]
    ].forEach(([fx, fy, rad], idx) => {
      const x = W * fx + Math.sin(timePhase * Math.PI * 2 + idx) * 12 * s;
      const y = H * fy + Math.cos(timePhase * Math.PI * 2 + idx) * 10 * s;
      const r = rad * s;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(255, 242, 208, ${0.32 * alpha})`);
      rg.addColorStop(0.6, `rgba(251, 191, 120, ${0.12 * alpha})`);
      rg.addColorStop(1, 'rgba(251, 191, 120, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

// ============================================================================
// [4] WebAudio 감성 BGM 신디사이저 (릴스 녹화 스트림에 직접 믹싱)
// ============================================================================
function startSynthBgmForReels(moodId, durationSec) {
  if (!moodId || moodId === 'none' || typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const dest = ctx.createMediaStreamDestination();
  const master = ctx.createGain();
  master.gain.value = 0.25;
  master.connect(dest);

  const chords = moodId === 'guitar_spring'
    ? [[261.63, 329.63, 392.00, 493.88], [220.00, 261.63, 329.63, 392.00], [174.61, 261.63, 329.63, 349.23], [196.00, 246.94, 293.66, 392.00]]
    : moodId === 'lofi_cafe'
    ? [[220.00, 261.63, 329.63, 392.00], [196.00, 246.94, 293.66, 349.23], [174.61, 220.00, 261.63, 329.63], [164.81, 196.00, 246.94, 293.66]]
    : [[261.63, 329.63, 392.00, 493.88], [220.00, 261.63, 329.63, 440.00], [174.61, 220.00, 261.63, 329.63], [196.00, 246.94, 293.66, 440.00]];

  const stepSec = moodId === 'lofi_cafe' ? 2.2 : 1.9;
  const now = ctx.currentTime + 0.05;
  const totalBars = Math.ceil((durationSec + 1.5) / stepSec);

  for (let b = 0; b < totalBars; b++) {
    const ch = chords[b % chords.length];
    const barT = now + b * stepSec;
    ch.forEach((freq, ni) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = moodId === 'guitar_spring' ? 'triangle' : 'sine';
      const nT = barT + ni * (moodId === 'piano_warm' ? 0.14 : 0.09);
      osc.frequency.setValueAtTime(freq, nT);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(moodId === 'lofi_cafe' ? 1200 : 2100, nT);
      g.gain.setValueAtTime(0.001, nT);
      g.gain.linearRampToValueAtTime(0.24, nT + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, nT + stepSec * 0.96);
      osc.connect(lp); lp.connect(g); g.connect(master);
      osc.start(nT); osc.stop(nT + stepSec + 0.05);
    });
  }
  return { stream: dest.stream, stop: () => { try { ctx.close(); } catch (_) {} } };
}

// ============================================================================
// [5] 텍스트 래핑 & 실사 사진/누끼 피사체 스튜디오 합성 렌더러
// ============================================================================
function wrapTextLines(ctx, text, maxW, maxLines = 3) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const paragraphs = raw.split('\n');
  const lines = [];
  paragraphs.forEach((para) => {
    let cur = '';
    for (let i = 0; i < para.length; i++) {
      const test = cur + para[i];
      if (ctx.measureText(test).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = para[i];
        if (lines.length >= maxLines) return;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
  });
  return lines.slice(0, maxLines);
}

// 사진이 없을 때 가짜 그림 대신 고급 매거진 스튜디오 드롭존 표시!
function drawCleanPhotoPlaceholder(ctx, rect, s, slotLabel = '작품 실사 사진 업로드', isDarkBg = false) {
  ctx.save();
  ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.05)' : 'rgba(255,253,249,0.58)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  // 정밀 건축 가이드 십자 & 점선
  const m = 24 * s;
  ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.22)' : 'rgba(120,104,88,0.28)';
  ctx.lineWidth = 1.5 * s;
  ctx.setLineDash([8 * s, 8 * s]);
  ctx.strokeRect(rect.x + m, rect.y + m, Math.max(10, rect.w - m * 2), Math.max(10, rect.h - m * 2));
  ctx.setLineDash([]);

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;

  // 미니멀 카메라 뷰파인더 마크
  const br = 34 * s;
  ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.45)' : 'rgba(92,78,64,0.45)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(cx, cy - 26 * s, br, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 12 * s, cy - 26 * s); ctx.lineTo(cx + 12 * s, cy - 26 * s);
  ctx.moveTo(cx, cy - 38 * s); ctx.lineTo(cx, cy - 14 * s);
  ctx.stroke();

  ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.82)' : '#44403C';
  ctx.font = `800 ${Math.round(24 * s)}px Pretendard, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(slotLabel, cx, cy + 38 * s);

  ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.48)' : '#78716C';
  ctx.font = `500 ${Math.round(17 * s)}px Pretendard, sans-serif`;
  ctx.fillText('클릭하거나 상단 [실사 사진 올리기]로 4K 사진을 넣으세요', cx, cy + 70 * s);
  ctx.restore();
}

function drawGradedPhotoInRect(ctx, img, rect, opts = {}) {
  const {
    panX = 0, panY = 0, zoom = 1.0,
    motion = 'static', prog = 0,
    grade = COLOR_LUTS[0],
    radius = 0,
    fitMode = 'cover', // 'cover' (일반 사진) | 'contain_stage' (누끼 피사체 실물 그림자 합성!)
    frameShape = 'default',
    photoAngleDeg = 0,
    slotLabel = '작품 실사 사진 업로드',
    isDarkBg = false,
    s = 1
  } = opts;

  ctx.save();
  if (photoAngleDeg && Math.abs(photoAngleDeg) > 0.1) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate((photoAngleDeg * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  ctx.beginPath();
  if (frameShape === 'arch') {
    const rArch = Math.min(rect.w / 2, rect.h * 0.48);
    ctx.moveTo(rect.x, rect.y + rect.h);
    ctx.lineTo(rect.x, rect.y + rArch);
    ctx.arc(rect.x + rect.w / 2, rect.y + rArch, rect.w / 2, Math.PI, 0, false);
    ctx.lineTo(rect.x + rect.w, rect.y + rect.h);
    ctx.closePath();
  } else if (frameShape === 'circle') {
    const rad = Math.min(rect.w, rect.h) / 2;
    ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, rad, 0, Math.PI * 2);
  } else if (frameShape === 'oval') {
    ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w * 0.48, rect.h * 0.48, 0, 0, Math.PI * 2);
  } else if (frameShape === 'rect') {
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
  } else if (frameShape === 'rounded') {
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, Math.max(36 * s, radius));
  } else if (radius > 0) {
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius);
  } else {
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
  }
  ctx.clip();

  if (!img || !img.complete || !img.naturalWidth) {
    drawCleanPhotoPlaceholder(ctx, rect, s, slotLabel, isDarkBg);
    ctx.restore();
    return;
  }

  let mScale = 1.0;
  let mDx = 0;
  let mDy = 0;
  const p = Math.max(0, Math.min(1, prog));
  if (motion === 'zoom_in') mScale = 1.0 + p * 0.10;
  else if (motion === 'zoom_out') mScale = 1.11 - p * 0.10;
  else if (motion === 'pan_right') { mScale = 1.10; mDx = (p - 0.5) * rect.w * 0.07; }
  else if (motion === 'pan_up') { mScale = 1.10; mDy = (0.5 - p) * rect.h * 0.07; }
  else if (motion === 'float') { mScale = 1.04 + Math.sin(p * Math.PI) * 0.025; mDy = Math.sin(p * Math.PI * 2) * rect.h * 0.012; }

  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const baseSc = fitMode === 'contain_stage'
    ? Math.min((rect.w * 0.84) / iw, (rect.h * 0.84) / ih)
    : Math.max(rect.w / iw, rect.h / ih);
  const drawSc = baseSc * zoom * mScale;
  const dw = iw * drawSc;
  const dh = ih * drawSc;
  const dx = rect.x + (rect.w - dw) / 2 + panX * (rect.w * 0.01) + mDx;
  const dy = rect.y + (rect.h - dh) / 2 + panY * (rect.h * 0.01) + mDy;

  const br = grade.br ?? 100;
  const ct = grade.ct ?? 100;
  const sat = grade.sat ?? 100;

  if (fitMode === 'contain_stage') {
    // ★ 누끼 피사체 스튜디오 실물 합성 (자연광 방향성 낙하 그림자 + 접촉 AO 그림자!)
    ctx.save();
    ctx.shadowColor = isDarkBg ? 'rgba(0,0,0,0.68)' : 'rgba(34,26,20,0.34)';
    ctx.shadowBlur = 36 * s;
    ctx.shadowOffsetX = 16 * s;
    ctx.shadowOffsetY = 26 * s;
    ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();

    // 근접 접촉 그림자 2차 패스
    ctx.save();
    ctx.shadowColor = isDarkBg ? 'rgba(0,0,0,0.5)' : 'rgba(28,22,18,0.22)';
    ctx.shadowBlur = 10 * s;
    ctx.shadowOffsetX = 3 * s;
    ctx.shadowOffsetY = 7 * s;
    ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  } else {
    ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${sat}%)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
  }

  // 색온도
  const warm = grade.warm ?? 0;
  if (Math.abs(warm) > 1 && fitMode !== 'contain_stage') {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = warm > 0
      ? `rgba(255, 196, 128, ${Math.min(0.38, warm / 78)})`
      : `rgba(147, 197, 253, ${Math.min(0.38, Math.abs(warm) / 78)})`;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.globalCompositeOperation = 'source-over';
  }

  // 소프트 글로우 (Halation)
  const glow = grade.glow ?? 0;
  if (glow > 2 && fitMode !== 'contain_stage') {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(0.24, glow / 140);
    ctx.filter = `blur(${Math.round(16 * s)}px) brightness(118%)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// [6] 4K 실사 스튜디오 마스터 렌더러 (배경 100% 반영 + 정교한 매거진 조판!)
// ============================================================================
function renderMasterPromoFrame(ctx, W, H, state) {
  const {
    templateId,
    backdrop,
    customBgImg,
    customBgBlur,
    bgImageCache,
    framePadPx,
    fitMode,
    frameShape = 'default',
    photoAngleDeg = 0,
    textLayout = null,
    accentColor,
    fontPreset,
    scenes,
    imgCache,
    logoImg,
    showLogo,
    grade,
    lightingId,
    lightingIntensity,
    copy,
    showInstaSafeZone,
    activeSceneIdx = 0,
    sceneProg = 1,
    isVideoMode = false,
    kineticStyle = 'slide_up',
    transitionId = 'crossfade'
  } = state;

  const isVert = H > W * 1.4;
  const isWide = W > H * 1.3;
  const s = Math.min(W, H) / 1080;
  const curScene = scenes[activeSceneIdx] || scenes[0];
  const prevScene = activeSceneIdx > 0 ? scenes[activeSceneIdx - 1] : null;
  const curImg = curScene?.src ? imgCache[curScene.src] : null;
  const prevImg = prevScene?.src ? imgCache[prevScene.src] : null;

  // 키네틱 타이포 진입 이징
  const kT = isVideoMode ? Math.min(1, sceneProg / 0.34) : 1;
  const kEase = 1 - Math.pow(1 - kT, 3);
  const textAlpha = kineticStyle === 'static' ? 1 : kEase;
  const textSlideY = kineticStyle === 'slide_up' ? (1 - kEase) * 34 * s : 0;
  const textFor = (txt) => {
    if (!isVideoMode || kineticStyle !== 'typewriter') return txt;
    const str = String(txt || '');
    return str.slice(0, Math.max(1, Math.round(str.length * Math.min(1, sceneProg / 0.45))));
  };

  // 1) ★ 4K 실사 배경 렌더링 (커스텀 배경 사진 > 4K 다운로드 배경 > PBR 물리 텍스처!)
  const drawCoverImg = (im, blurPx = 0) => {
    const iw = im.naturalWidth || im.width || 1;
    const ih = im.naturalHeight || im.height || 1;
    const sc = Math.max(W / iw, H / ih) * (blurPx > 0 ? 1.06 : 1);
    const dw = iw * sc, dh = ih * sc;
    ctx.save();
    if (blurPx > 0) ctx.filter = `blur(${Math.round(blurPx * s)}px)`;
    ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  };

  if (customBgImg && customBgImg.complete && customBgImg.naturalWidth > 0) {
    drawCoverImg(customBgImg, customBgBlur);
  } else if (backdrop.url && bgImageCache[backdrop.url]?.complete && bgImageCache[backdrop.url]?.naturalWidth > 0) {
    drawCoverImg(bgImageCache[backdrop.url], customBgBlur);
  } else {
    const pbrC = getPbrBackdropCanvas(backdrop);
    if (pbrC) {
      drawCoverImg(pbrC, 0);
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, backdrop.c1 || '#F5F0E8');
      g.addColorStop(1, backdrop.c2 || '#E6DDD0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  const isDarkSurface = Boolean(backdrop.dark) || templateId === 'dark_gallery' || templateId === 'cinema_35mm';
  const ink = isDarkSurface ? '#F8F5EF' : '#1C1917';
  const subInk = isDarkSurface ? 'rgba(248,245,239,0.74)' : 'rgba(28,25,23,0.68)';

  const sceneHeadline = curScene?.caption?.trim() || copy.headline;
  const sceneSub = curScene?.subCaption?.trim() || copy.subline;

  const inTrans = isVideoMode && prevImg && curImg && sceneProg < 0.16;
  const trP = inTrans ? sceneProg / 0.16 : 1;

  const drawMainPhoto = (rect, radius = 0, label = '작품 실사 사진 업로드') => {
    // 갤러리 매트 위 사진 입체 그림자 (배경과 피사체를 고급스럽게 분리!)
    if (framePadPx > 0 && curImg && fitMode !== 'contain_stage') {
      ctx.save();
      ctx.shadowColor = isDarkSurface ? 'rgba(0,0,0,0.58)' : 'rgba(32,24,18,0.18)';
      ctx.shadowBlur = 34 * s;
      ctx.shadowOffsetY = 14 * s;
      ctx.fillStyle = isDarkSurface ? '#0D0E12' : '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius); ctx.fill();
      ctx.restore();
    }

    if (inTrans && transitionId === 'slide_up') {
      drawGradedPhotoInRect(ctx, prevImg, rect, { panX: prevScene.panX, panY: prevScene.panY, zoom: prevScene.zoom, motion: prevScene.motion, prog: 1, grade, radius, fitMode, frameShape, photoAngleDeg, isDarkBg: isDarkSurface, s });
      ctx.save();
      ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius); ctx.clip();
      drawGradedPhotoInRect(ctx, curImg, { ...rect, y: rect.y + (1 - trP) * rect.h }, { panX: curScene.panX, panY: curScene.panY, zoom: curScene.zoom, motion: curScene.motion, prog: sceneProg, grade, radius: 0, fitMode, frameShape, photoAngleDeg, isDarkBg: isDarkSurface, s });
      ctx.restore();
    } else if (inTrans && transitionId === 'crossfade') {
      drawGradedPhotoInRect(ctx, prevImg, rect, { panX: prevScene.panX, panY: prevScene.panY, zoom: prevScene.zoom, motion: prevScene.motion, prog: 1, grade, radius, fitMode, frameShape, photoAngleDeg, isDarkBg: isDarkSurface, s });
      ctx.save();
      ctx.globalAlpha = trP;
      drawGradedPhotoInRect(ctx, curImg, rect, { panX: curScene.panX, panY: curScene.panY, zoom: curScene.zoom, motion: curScene.motion, prog: sceneProg, grade, radius, fitMode, frameShape, photoAngleDeg, isDarkBg: isDarkSurface, s });
      ctx.restore();
    } else {
      const zBoost = inTrans && transitionId === 'zoom_burst' ? 1 + (1 - trP) * 0.18 : 1;
      drawGradedPhotoInRect(ctx, curImg, rect, {
        panX: curScene?.panX || 0,
        panY: curScene?.panY || 0,
        zoom: (curScene?.zoom || 1) * zBoost,
        motion: isVideoMode ? (curScene?.motion || 'zoom_in') : 'static',
        prog: isVideoMode ? sceneProg : 0,
        grade,
        radius,
        fitMode,
        frameShape,
        photoAngleDeg,
        slotLabel: label,
        isDarkBg: isDarkSurface,
        s
      });
      if (inTrans && transitionId === 'film_flash') {
        ctx.save();
        ctx.fillStyle = `rgba(255,250,240,${(1 - trP) * 0.72})`;
        ctx.beginPath(); ctx.roundRect(rect.x, rect.y, rect.w, rect.h, radius); ctx.fill();
        ctx.restore();
      }
    }
  };

  // ==========================================================================
  // 템플릿별 하이엔드 에디토리얼 조판 (모든 템플릿에서 PBR/4K 배경 살아남!)
  // ==========================================================================
  const pad = Math.max(0, framePadPx) * s;

  if (templateId === 'editorial_magazine') {
    // [1] 킨포크 · 디올 매거진 커버 (배경 매트 위에 작품 사진 + 정교한 세리프 마스트헤드)
    const headerSpace = pad > 8 ? (isVert ? 156 : 128) * s : 0;
    const footerSpace = pad > 8 ? (isVert ? 270 : 210) * s : 0;
    const pRect = pad > 8
      ? { x: pad, y: headerSpace, w: W - pad * 2, h: Math.max(240 * s, H - headerSpace - footerSpace) }
      : { x: 0, y: 0, w: W, h: H };

    drawMainPhoto(pRect, pad > 8 ? 10 * s : 0);

    // 풀블리드일 때만 상·하단 가독성 스크림 추가
    if (pad <= 8) {
      const topScrim = ctx.createLinearGradient(0, 0, 0, H * 0.24);
      topScrim.addColorStop(0, 'rgba(14,12,10,0.52)');
      topScrim.addColorStop(1, 'rgba(14,12,10,0)');
      ctx.fillStyle = topScrim; ctx.fillRect(0, 0, W, H * 0.24);

      const botScrim = ctx.createLinearGradient(0, H * 0.58, 0, H);
      botScrim.addColorStop(0, 'rgba(14,12,10,0)');
      botScrim.addColorStop(0.55, 'rgba(14,12,10,0.50)');
      botScrim.addColorStop(1, 'rgba(14,12,10,0.84)');
      ctx.fillStyle = botScrim; ctx.fillRect(0, H * 0.58, W, H * 0.42);
    }

    const txtCol = pad > 8 ? ink : '#FFFFFF';
    const subCol = pad > 8 ? subInk : 'rgba(255,250,242,0.84)';

    // 상단 마스트헤드
    ctx.save();
    ctx.fillStyle = txtCol;
    ctx.font = `700 ${Math.round((isVert ? 54 : 46) * s)}px ${fontPreset.serif}`;
    ctx.textAlign = 'center';
    ctx.fillText('BLOSSOM ATELIER', W / 2, (pad > 8 ? 78 : 96) * s);

    ctx.fillStyle = accentColor;
    ctx.font = `700 ${Math.round(16 * s)}px ui-monospace, monospace`;
    ctx.fillText(copy.eyebrow, W / 2, (pad > 8 ? 114 : 130) * s);

    // 하단 타이틀 블록
    ctx.globalAlpha = textAlpha;
    const xL = Math.max(pad, 48 * s);
    const yBase = (pad > 8 ? pRect.y + pRect.h + 58 * s : H - (isVert ? 250 : 148) * s) + textSlideY;

    ctx.fillStyle = accentColor;
    ctx.fillRect(xL, yBase - 32 * s, 56 * s, 3.5 * s);

    ctx.fillStyle = txtCol;
    ctx.textAlign = 'left';
    const hSize = Math.round((isVert ? 52 : 44) * s);
    ctx.font = `900 ${hSize}px ${fontPreset.family}`;
    const hLines = wrapTextLines(ctx, textFor(sceneHeadline), W - xL * 2, 2);
    hLines.forEach((ln, idx) => ctx.fillText(ln, xL, yBase + (24 + idx * (hSize * 1.18)) * s));

    ctx.fillStyle = subCol;
    ctx.font = `500 ${Math.round(23 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub.slice(0, 38), xL, yBase + (hLines.length > 1 ? 130 : 78) * s);

    // 푸터 바
    const fy = H - (pad > 8 ? 36 : 44) * s;
    ctx.fillStyle = subCol;
    ctx.font = `700 ${Math.round(18 * s)}px ui-monospace, monospace`;
    ctx.fillText(copy.handle, xL, fy);
    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor;
    ctx.fillText(copy.badge, W - xL, fy);
    ctx.restore();
  } else if (templateId === 'glass_atelier') {
    // [2] 글라스모피즘 룩북
    const pRect = { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 };
    drawMainPhoto(pRect, pad > 0 ? 28 * s : 0);

    ctx.save();
    const pillW = Math.min(W * 0.7, 450 * s);
    ctx.fillStyle = 'rgba(20,18,16,0.42)';
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.roundRect((W - pillW) / 2, pad + 38 * s, pillW, 44 * s, 22 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(17 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(copy.eyebrow, W / 2, pad + 60 * s);
    ctx.textBaseline = 'alphabetic';

    // 하단 프로스티드 글라스 카드
    const cardM = pad + 36 * s;
    const cardH = (isVert ? 310 : 256) * s;
    const cardW = W - cardM * 2;
    const cardY = H - pad - cardH - (isVert ? 120 : 34) * s + textSlideY;

    ctx.globalAlpha = textAlpha;
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.22)';
    ctx.shadowBlur = 36 * s;
    ctx.shadowOffsetY = 14 * s;
    ctx.fillStyle = 'rgba(255,253,249,0.86)';
    ctx.beginPath(); ctx.roundRect(cardM, cardY, cardW, cardH, 28 * s); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.roundRect(cardM, cardY, cardW, cardH, 28 * s); ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath(); ctx.roundRect(cardM + 36 * s, cardY + 32 * s, 174 * s, 32 * s, 16 * s); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(16 * s)}px ${fontPreset.family}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(copy.badge.slice(0, 14), cardM + 123 * s, cardY + 48 * s);
    ctx.textBaseline = 'alphabetic';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1C1917';
    const hSize = Math.round(42 * s);
    ctx.font = `900 ${hSize}px ${fontPreset.family}`;
    const hLines = wrapTextLines(ctx, textFor(sceneHeadline), cardW - 72 * s, 2);
    hLines.forEach((ln, idx) => ctx.fillText(ln, cardM + 36 * s, cardY + (116 + idx * 50) * s));

    ctx.fillStyle = '#57534E';
    ctx.font = `500 ${Math.round(22 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub.slice(0, 34), cardM + 36 * s, cardY + cardH - 66 * s);

    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round(18 * s)}px ui-monospace, monospace`;
    ctx.fillText(copy.handle, cardM + 36 * s, cardY + cardH - 26 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#44403C';
    ctx.fillText(copy.cta, cardM + cardW - 36 * s, cardY + cardH - 26 * s);
    ctx.restore();
  } else if (templateId === 'cinema_35mm') {
    // [3] 35mm 시네마틱 필름 릴스
    ctx.fillStyle = '#0A0B0E';
    ctx.fillRect(0, 0, W, H);
    const barH = isVert ? H * 0.13 : H * 0.11;
    const frameR = { x: pad * 0.5, y: barH, w: W - pad, h: H - barH * 2 };
    drawMainPhoto(frameR, pad > 0 ? 8 * s : 0);

    const subGrad = ctx.createLinearGradient(0, frameR.y + frameR.h * 0.68, 0, frameR.y + frameR.h);
    subGrad.addColorStop(0, 'rgba(0,0,0,0)');
    subGrad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = subGrad;
    ctx.fillRect(frameR.x, frameR.y + frameR.h * 0.68, frameR.w, frameR.h * 0.32);

    ctx.save();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(54 * s, barH * 0.56, 7 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `700 ${Math.round(18 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const secCode = String(activeSceneIdx * 3 + Math.floor(sceneProg * 3)).padStart(2, '0');
    ctx.fillText(`REC  00:00:${secCode}  ·  4K 24FPS  ·  BLOSSOM FILM`, 74 * s, barH * 0.56);
    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor;
    ctx.fillText(`CUT ${String(activeSceneIdx + 1).padStart(2, '0')} / ${String(scenes.length).padStart(2, '0')}`, W - 50 * s, barH * 0.56);

    ctx.globalAlpha = textAlpha;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFFDF5';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 16 * s;
    const hSize = Math.round(42 * s);
    ctx.font = `800 ${hSize}px ${fontPreset.family}`;
    const hLines = wrapTextLines(ctx, textFor(sceneHeadline), W - 120 * s, 2);
    hLines.forEach((ln, idx) => ctx.fillText(ln, W / 2, frameR.y + frameR.h - (90 - idx * 50) * s + textSlideY));

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,245,220,0.78)';
    ctx.font = `500 ${Math.round(23 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub, W / 2, H - barH * 0.56);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = `700 ${Math.round(17 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${copy.handle}  ·  ${copy.eyebrow}`, W / 2, H - barH * 0.24);
    ctx.restore();
  } else if (templateId === 'class_poster') {
    // [4] 원데이 클래스 모집 포스터
    const m = Math.max(44 * s, pad);
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round(19 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(copy.eyebrow, m, 84 * s);

    ctx.fillStyle = ink;
    const hSize = Math.round((isVert ? 54 : 46) * s);
    ctx.font = `900 ${hSize}px ${fontPreset.family}`;
    const hLines = wrapTextLines(ctx, textFor(sceneHeadline), W - m * 2 - 140 * s, 2);
    hLines.forEach((ln, idx) => ctx.fillText(ln, m, (144 + idx * (hSize * 1.18)) * s));

    // 원형 모집 스탬프
    const stR = 58 * s;
    const stX = W - m - stR;
    const stY = 116 * s;
    ctx.fillStyle = accentColor;
    ctx.beginPath(); ctx.arc(stX, stY, stR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath(); ctx.arc(stX, stY, stR - 7 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.round(15 * s)}px ui-monospace, monospace`;
    ctx.fillText('ONE-DAY', stX, stY - 7 * s);
    ctx.font = `900 ${Math.round(20 * s)}px ${fontPreset.family}`;
    ctx.fillText('모집중', stX, stY + 18 * s);

    const topEnd = (hLines.length > 1 ? 275 : 220) * s;
    const botArea = (isVert ? 345 : 260) * s;
    const pRect = { x: m, y: topEnd, w: W - m * 2, h: Math.max(240 * s, H - topEnd - botArea) };
    drawMainPhoto(pRect, 24 * s);

    const infoY = pRect.y + pRect.h + 42 * s;
    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = subInk;
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.round(23 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub, m, infoY);

    const boxY = infoY + 26 * s;
    const boxW = (W - m * 2 - 18 * s) / 2;
    const boxH = 78 * s;
    [
      { t: 'CLASS SCHEDULE', v: copy.schedule },
      { t: 'TUITION & BENEFIT', v: `${copy.price} · ${copy.badge}` }
    ].forEach((bx, bi) => {
      const bxX = m + bi * (boxW + 18 * s);
      ctx.fillStyle = isDarkSurface ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.82)';
      ctx.strokeStyle = isDarkSurface ? 'rgba(255,255,255,0.16)' : 'rgba(28,25,23,0.12)';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.roundRect(bxX, boxY, boxW, boxH, 16 * s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.font = `800 ${Math.round(13 * s)}px ui-monospace, monospace`;
      ctx.fillText(bx.t, bxX + 18 * s, boxY + 26 * s);
      ctx.fillStyle = ink;
      ctx.font = `800 ${Math.round(19 * s)}px ${fontPreset.family}`;
      ctx.fillText(bx.v.slice(0, 22), bxX + 18 * s, boxY + 56 * s);
    });

    const ctaY = boxY + boxH + 20 * s;
    ctx.fillStyle = isDarkSurface ? accentColor : '#1C1917';
    ctx.beginPath(); ctx.roundRect(m, ctaY, W - m * 2, 64 * s, 32 * s); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(22 * s)}px ${fontPreset.family}`;
    ctx.fillText(`${copy.cta}   ·   ${copy.handle}`, W / 2, ctaY + 32 * s);
    ctx.restore();
  } else if (templateId === 'luxury_polaroid') {
    // [5] 아틀리에 폴라로이드 (PBR 대리석/린넨 배경 위에 입체 인화지!)
    const cardW = W * (isWide ? 0.44 : 0.78);
    const cardH = Math.min(H * 0.76, cardW * 1.24);
    ctx.save();
    ctx.translate(W / 2, H * (isVert ? 0.47 : 0.50));
    ctx.rotate(-0.022);

    ctx.save();
    ctx.shadowColor = isDarkSurface ? 'rgba(0,0,0,0.65)' : 'rgba(28,22,18,0.26)';
    ctx.shadowBlur = 46 * s;
    ctx.shadowOffsetX = 12 * s;
    ctx.shadowOffsetY = 22 * s;
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
    ctx.restore();

    const pPad = cardW * 0.065;
    const pRect = { x: -cardW / 2 + pPad, y: -cardH / 2 + pPad, w: cardW - pPad * 2, h: cardH * 0.74 };
    drawGradedPhotoInRect(ctx, curImg, pRect, {
      panX: curScene?.panX || 0, panY: curScene?.panY || 0, zoom: curScene?.zoom || 1,
      motion: isVideoMode ? (curScene?.motion || 'zoom_in') : 'static', prog: isVideoMode ? sceneProg : 0,
      grade, radius: 3 * s, fitMode, isDarkBg: false, s
    });

    // 상단 반투명 와시 테이프
    ctx.save();
    ctx.translate(0, -cardH / 2 + 4 * s);
    ctx.rotate(0.05);
    ctx.fillStyle = 'rgba(229, 214, 195, 0.74)';
    ctx.fillRect(-86 * s, -20 * s, 172 * s, 40 * s);
    ctx.restore();

    ctx.globalAlpha = textAlpha;
    ctx.fillStyle = '#292524';
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(34 * s)}px ${fontPreset.family}`;
    ctx.fillText(textFor(sceneHeadline).slice(0, 22), -cardW / 2 + pPad, pRect.y + pRect.h + 58 * s);
    ctx.fillStyle = '#78716C';
    ctx.font = `500 ${Math.round(21 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub.slice(0, 32), -cardW / 2 + pPad, pRect.y + pRect.h + 96 * s);
    ctx.fillStyle = accentColor;
    ctx.font = `700 ${Math.round(17 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${copy.handle}  ·  ${copy.badge}`, -cardW / 2 + pPad, cardH / 2 - 22 * s);
    ctx.restore();
  } else if (templateId === 'process_triptych') {
    // [6] 3컷 공정 필름스트립 (각 슬롯에 실제 업로드된 컷 표시 — 같은 가짜 그림 복제 0%!)
    const m = Math.max(42 * s, pad);
    const gap = 18 * s;
    const topH = 148 * s;
    const botH = (isVert ? 220 : 156) * s;
    const areaH = H - topH - botH;

    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round(18 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(copy.eyebrow, W / 2, 66 * s);
    ctx.fillStyle = ink;
    ctx.font = `900 ${Math.round(42 * s)}px ${fontPreset.family}`;
    ctx.fillText(textFor(sceneHeadline).slice(0, 24), W / 2, 118 * s);

    const labels = ['01 · DESIGN', '02 · CRAFTING', '03 · COMPLETE'];
    const rects = isWide
      ? [
          { x: m, y: topH, w: (W - m * 2 - gap * 2) / 3, h: areaH },
          { x: m + (W - m * 2 - gap * 2) / 3 + gap, y: topH, w: (W - m * 2 - gap * 2) / 3, h: areaH },
          { x: m + ((W - m * 2 - gap * 2) / 3 + gap) * 2, y: topH, w: (W - m * 2 - gap * 2) / 3, h: areaH }
        ]
      : [
          { x: m, y: topH, w: W - m * 2, h: areaH * 0.50 },
          { x: m, y: topH + areaH * 0.50 + gap, w: (W - m * 2 - gap) / 2, h: areaH * 0.50 - gap },
          { x: m + (W - m * 2 - gap) / 2 + gap, y: topH + areaH * 0.50 + gap, w: (W - m * 2 - gap) / 2, h: areaH * 0.50 - gap }
        ];

    rects.forEach((r, idx) => {
      const scObj = scenes[idx] || null;
      const im = scObj?.src ? imgCache[scObj.src] : null;
      if (im && fitMode !== 'contain_stage') {
        ctx.save();
        ctx.shadowColor = isDarkSurface ? 'rgba(0,0,0,0.45)' : 'rgba(28,24,20,0.14)';
        ctx.shadowBlur = 24 * s;
        ctx.shadowOffsetY = 10 * s;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 18 * s); ctx.fill();
        ctx.restore();
      }
      drawGradedPhotoInRect(ctx, im, r, {
        panX: scObj?.panX || 0, panY: scObj?.panY || 0, zoom: scObj?.zoom || 1,
        motion: isVideoMode ? (scObj?.motion || 'zoom_in') : 'static', prog: isVideoMode ? sceneProg : 0,
        grade, radius: 18 * s, fitMode,
        slotLabel: `CUT 0${idx + 1} 사진 추가`,
        isDarkBg: isDarkSurface,
        s
      });
      ctx.fillStyle = 'rgba(15,15,18,0.74)';
      ctx.beginPath(); ctx.roundRect(r.x + 14 * s, r.y + 14 * s, 140 * s, 30 * s, 15 * s); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(14 * s)}px ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labels[idx], r.x + 84 * s, r.y + 29 * s);
      ctx.textBaseline = 'alphabetic';
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = subInk;
    ctx.font = `600 ${Math.round(24 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub, W / 2, H - botH + 54 * s);
    ctx.fillStyle = accentColor;
    ctx.font = `800 ${Math.round(19 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${copy.handle}  ·  ${copy.badge}`, W / 2, H - botH + 96 * s);
    ctx.restore();
  } else if (templateId === 'split_compare') {
    // [7] Before & After 정밀 스플릿 비교
    const m = pad;
    const inW = W - m * 2;
    const inH = H - m * 2;
    const imgA = scenes[0]?.src ? imgCache[scenes[0].src] : null;
    const imgB = scenes[1]?.src ? imgCache[scenes[1].src] : null;
    const rA = isVert ? { x: m, y: m, w: inW, h: inH / 2 - 4 * s } : { x: m, y: m, w: inW / 2 - 4 * s, h: inH };
    const rB = isVert ? { x: m, y: m + inH / 2 + 4 * s, w: inW, h: inH / 2 - 4 * s } : { x: m + inW / 2 + 4 * s, y: m, w: inW / 2 - 4 * s, h: inH };

    drawGradedPhotoInRect(ctx, imgA, rA, { panX: scenes[0]?.panX || 0, panY: scenes[0]?.panY || 0, zoom: scenes[0]?.zoom || 1, grade: { ...grade, sat: Math.max(55, (grade.sat || 100) - 18) }, radius: m > 0 ? 16 * s : 0, fitMode, slotLabel: 'BEFORE (도안·원재료)', isDarkBg: isDarkSurface, s });
    drawGradedPhotoInRect(ctx, imgB, rB, { panX: scenes[1]?.panX || 0, panY: scenes[1]?.panY || 0, zoom: scenes[1]?.zoom || 1, motion: isVideoMode ? 'zoom_in' : 'static', prog: sceneProg, grade, radius: m > 0 ? 16 * s : 0, fitMode, slotLabel: 'AFTER (완성 실사)', isDarkBg: isDarkSurface, s });

    ctx.save();
    const drawTag = (txt, x, y, bgCol) => {
      ctx.fillStyle = bgCol;
      ctx.beginPath(); ctx.roundRect(x, y, 136 * s, 38 * s, 19 * s); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(16 * s)}px ui-monospace, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, x + 68 * s, y + 19 * s);
      ctx.textBaseline = 'alphabetic';
    };
    drawTag('BEFORE', rA.x + 26 * s, rA.y + 26 * s, 'rgba(20,20,24,0.74)');
    drawTag('AFTER ✨', rB.x + 26 * s, rB.y + 26 * s, accentColor);

    const botG = ctx.createLinearGradient(0, H * 0.74, 0, H);
    botG.addColorStop(0, 'rgba(12,12,14,0)');
    botG.addColorStop(1, 'rgba(12,12,14,0.82)');
    ctx.fillStyle = botG; ctx.fillRect(0, H * 0.74, W, H * 0.26);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(44 * s)}px ${fontPreset.family}`;
    ctx.fillText(textFor(sceneHeadline), W / 2, H - (isVert ? 150 : 84) * s);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 ${Math.round(20 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${copy.handle}  ·  ${copy.badge}`, W / 2, H - (isVert ? 106 : 40) * s);
    ctx.restore();
  } else {
    // [8] 다크 갤러리 전시 (선택한 다크 슬레이트/커스텀 배경 위 골드 액자!)
    if (!backdrop.dark && !customBgImg && !backdrop.url) {
      const darkBg = ctx.createRadialGradient(W / 2, H * 0.42, 40 * s, W / 2, H * 0.42, Math.max(W, H) * 0.75);
      darkBg.addColorStop(0, '#2B2623');
      darkBg.addColorStop(0.55, '#151417');
      darkBg.addColorStop(1, '#09090B');
      ctx.fillStyle = darkBg;
      ctx.fillRect(0, 0, W, H);
    }
    const m = Math.max(58 * s, pad);
    const pRect = { x: m, y: 112 * s, w: W - m * 2, h: H * (isVert ? 0.54 : 0.56) };
    ctx.save();
    ctx.strokeStyle = 'rgba(212,175,55,0.68)';
    ctx.lineWidth = 1.8 * s;
    ctx.strokeRect(pRect.x - 14 * s, pRect.y - 14 * s, pRect.w + 28 * s, pRect.h + 28 * s);
    ctx.restore();
    drawMainPhoto(pRect, 0);

    ctx.save();
    ctx.globalAlpha = textAlpha;
    const ty = pRect.y + pRect.h + 74 * s + textSlideY;
    ctx.fillStyle = '#D4AF37';
    ctx.font = `700 ${Math.round(18 * s)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`COLLECTION NO. 0${activeSceneIdx + 1}  ·  ${copy.eyebrow}`, W / 2, ty);

    ctx.fillStyle = '#F8F5EF';
    ctx.font = `900 ${Math.round(48 * s)}px ${fontPreset.serif}`;
    const hLines = wrapTextLines(ctx, textFor(sceneHeadline), W - m * 2, 2);
    hLines.forEach((ln, idx) => ctx.fillText(ln, W / 2, ty + (64 + idx * 58) * s));

    ctx.fillStyle = 'rgba(248,245,239,0.74)';
    ctx.font = `500 ${Math.round(23 * s)}px ${fontPreset.family}`;
    ctx.fillText(sceneSub, W / 2, ty + (136 + (hLines.length > 1 ? 52 : 0)) * s);

    ctx.fillStyle = 'rgba(212,175,55,0.88)';
    ctx.font = `700 ${Math.round(19 * s)}px ui-monospace, monospace`;
    ctx.fillText(`${copy.handle}  |  ${copy.badge}`, W / 2, H - (isVert ? 104 : 44) * s);
    ctx.restore();
  }

  // 2) 부드러운 가우시안 광학 조명 오버레이 (기본 OFF)
  drawOpticalLightingOverlay(ctx, W, H, lightingId, lightingIntensity, isVideoMode ? sceneProg : 0.25);

  // 3) 미세 35mm 필름 그레인
  if ((grade.grain || 0) > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = Math.min(0.22, (grade.grain || 0) / 160);
    const pat = ctx.createPattern(getFilmGrainCanvas(), 'repeat');
    if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  // 4) 은은한 광학 비네팅
  if ((grade.vig || 0) > 2) {
    ctx.save();
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(12,10,8,${Math.min(0.55, (grade.vig || 0) / 120)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // 4.5) ★ 자유 위치·각도·크기 커스텀 문구 스티커 (임의 구성 모드 ON 시!)
  if (textLayout?.enabled && (textLayout.text || '').trim()) {
    ctx.save();
    const tx = W * ((textLayout.xPct ?? 50) / 100);
    const ty = H * ((textLayout.yPct ?? 24) / 100);
    const fpx = Math.round((textLayout.sizePx || 52) * s);
    ctx.translate(tx, ty);
    ctx.rotate(((textLayout.angleDeg || 0) * Math.PI) / 180);
    ctx.font = `900 ${fpx}px ${fontPreset.family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = String(textLayout.text).split('\n');
    const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width), 80 * s);
    const boxH = lines.length * fpx * 1.28 + 26 * s;
    const boxW = maxW + 48 * s;
    if (textLayout.badgeStyle !== 'none') {
      ctx.fillStyle = textLayout.badgeStyle === 'solid' ? accentColor : 'rgba(255,253,249,0.86)';
      ctx.strokeStyle = textLayout.badgeStyle === 'solid' ? 'rgba(255,255,255,0.45)' : accentColor;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, textLayout.badgeStyle === 'pill' ? boxH / 2 : 16 * s);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = textLayout.badgeStyle === 'solid' ? '#FFFFFF' : (textLayout.color || '#1C1917');
    if (textLayout.badgeStyle === 'none') {
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 12 * s;
    }
    lines.forEach((ln, idx) => {
      const ly = (idx - (lines.length - 1) / 2) * fpx * 1.24;
      ctx.fillText(ln, 0, ly);
    });
    ctx.restore();
  }

  // 5) 브랜드 로고 워터마크
  if (showLogo && logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.save();
    const lw = 104 * s;
    const lh = lw * (logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth));
    ctx.globalAlpha = 0.88;
    ctx.drawImage(logoImg, W - lw - 40 * s, 40 * s, lw, lh);
    ctx.restore();
  }

  // 6) 릴스 세이프존 (프리뷰 전용 — 저장 시 제외!)
  if (showInstaSafeZone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(244,63,94,0.72)';
    ctx.lineWidth = 2 * s;
    ctx.setLineDash([10 * s, 8 * s]);
    if (isVert) {
      ctx.fillStyle = 'rgba(244,63,94,0.10)';
      ctx.fillRect(0, 0, W, 200 * s);
      ctx.fillRect(W - 145 * s, H * 0.52, 145 * s, H * 0.32);
      ctx.fillRect(0, H - 300 * s, W, 300 * s);
      ctx.strokeRect(44 * s, 200 * s, W - 190 * s, H - 500 * s);
    } else {
      ctx.strokeRect(44 * s, 44 * s, W - 88 * s, H - 88 * s);
    }
    ctx.restore();
  }
}

export default function BlossomSocialStudio({
  project = null,
  categoryId = 'glass_art',
  categoryLabel = '글라스아트',
  logoDataUrl = '',
  onUpdateLogo = null,
  onOpenBlog = null,
  isDark = false,
  onNotify = null
}) {
  const rootRef = useRef(null);
  const stageBoxRef = useRef(null);
  const canvasRef = useRef(null);
  const multiPhotoInputRef = useRef(null);
  const customBgInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const [rootW, setRootW] = useState(1280);
  const [boxPx, setBoxPx] = useState({ w: 680, h: 620 });

  // 좌·우 슬라이드 리사이징 폭
  const [leftW, setLeftW] = useState(258);
  const [rightW, setRightW] = useState(336);
  const [layoutBarOpen, setLayoutBarOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState('');
  const resizeDragRef = useRef(null);

  // 포맷 · 출력 화질(4K UHD vs 1080p) · 스튜디오 모드 · 우측 인스펙터 탭
  const [formatId, setFormatId] = useState('feed45');
  const [exportQuality, setExportQuality] = useState('4k'); // '4k' | '1080p'
  const [studioMode, setStudioMode] = useState('photo'); // 'photo' | 'reels'
  const [rightTab, setRightTab] = useState('design'); // 'design' | 'optics' | 'copy' | 'export'

  // 템플릿 · PBR/4K 실사 배경 · 프레임 여백 · 누끼 스튜디오 합성 · 컬러 · 폰트
  const [templateId, setTemplateId] = useState('editorial_magazine');
  const [remote4kBackdrops, setRemote4kBackdrops] = useState([]);
  const [backdropId, setBackdropId] = useState('limewash_ivory');
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [customBgBlur, setCustomBgBlur] = useState(0);
  const [framePadPx, setFramePadPx] = useState(52);
  const [fitMode, setFitMode] = useState('cover'); // 'cover' | 'contain_stage' (누끼 실물 그림자 합성!)
  const [accentColor, setAccentColor] = useState('#C47B6A');
  const [fontId, setFontId] = useState('pretendard');
  const [frameShape, setFrameShape] = useState('default');
  const [photoAngleDeg, setPhotoAngleDeg] = useState(0);
  const [textLayout, setTextLayout] = useState({
    enabled: false,
    text: '블라썸토퍼 원데이',
    xPct: 50,
    yPct: 26,
    sizePx: 50,
    angleDeg: -6,
    color: '#FFFFFF',
    badgeStyle: 'solid' // 'none' | 'solid' | 'pill' | 'card'
  });
  const [copiedImgOk, setCopiedImgOk] = useState(false);
  const [showLogo, setShowLogo] = useState(true);
  const [showSafeZone, setShowSafeZone] = useState(false);

  // 광학 색보정 & 자연광 조명 (★ 기본값 'none' — 조잡한 줄무늬 없음!)
  const [lutId, setLutId] = useState('natural');
  const [grade, setGrade] = useState(() => ({ ...COLOR_LUTS[0] }));
  const [lightingId, setLightingId] = useState('none');
  const [lightingIntensity, setLightingIntensity] = useState(32);

  // ★ 컷 리스트 (가짜 그림 0%! 실사 사진을 바로 올리는 클린 슬롯 1개로 시작)
  const [scenes, setScenes] = useState([
    { id: 'sc_empty_1', src: '', name: '메인 작품 사진 (업로드 대기)', durationSec: 3.0, motion: 'zoom_in', panX: 0, panY: 0, zoom: 1.0, caption: '', subCaption: '' }
  ]);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);

  // 카피라이팅
  const presetCopy = CRAFT_COPY_PRESETS[categoryId] || CRAFT_COPY_PRESETS.glass_art;
  const [copy, setCopy] = useState(() => ({
    eyebrow: presetCopy.eyebrow,
    headline: project?.title && !project.title.startsWith('새 ') ? project.title : presetCopy.headline,
    subline: presetCopy.subline,
    badge: presetCopy.badge,
    price: presetCopy.price,
    schedule: presetCopy.schedule,
    cta: presetCopy.cta,
    handle: '@blossom_topper_',
    tags: presetCopy.tags
  }));
  const [captionPurpose, setCaptionPurpose] = useState('class');
  const [copiedCaption, setCopiedCaption] = useState(false);

  // 릴스 재생 & 녹화
  const [transitionId, setTransitionId] = useState('crossfade');
  const [kineticStyle, setKineticStyle] = useState('slide_up');
  const [bgmMood, setBgmMood] = useState('piano_warm');
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopPlay, setLoopPlay] = useState(true);
  const [playTimeSec, setPlayTimeSec] = useState(0);
  const playTimeRef = useRef(0);
  const [recording, setRecording] = useState(false);
  const [recordPct, setRecordPct] = useState(0);
  const rafRef = useRef(null);
  const lastTsRef = useRef(0);

  // 이미지 캐시
  const imgCacheRef = useRef({});
  const bgImgCacheRef = useRef({});
  const customBgImgRef = useRef(null);
  const logoImgRef = useRef(null);
  const [, setImgTick] = useState(0);
  const panDragRef = useRef(null);
  const dragMovedRef = useRef(false);

  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);
  const isDesktop = rootW >= 960;
  const allBackdrops = useMemo(() => [...remote4kBackdrops, ...PBR_BACKDROPS], [remote4kBackdrops]);
  const activeFormat = useMemo(() => ASPECT_FORMATS.find((f) => f.id === formatId) || ASPECT_FORMATS[0], [formatId]);
  const activeBackdrop = useMemo(() => allBackdrops.find((b) => b.id === backdropId) || PBR_BACKDROPS[0], [allBackdrops, backdropId]);
  const activeFont = useMemo(() => FONT_PRESETS.find((f) => f.id === fontId) || FONT_PRESETS[0], [fontId]);
  const safeSelIdx = Math.max(0, Math.min(selectedSceneIdx, Math.max(0, scenes.length - 1)));
  const activeScene = scenes[safeSelIdx] || scenes[0];

  // 마운트 시 블로그 / 원데이 PT에서 보낸 홍보 데이터(blossom_promo_bridge_v1) 자동 연동!
  useEffect(() => {
    try {
      const raw = localStorage.getItem('blossom_promo_bridge_v1');
      if (!raw) return;
      const payload = JSON.parse(raw);
      if (payload && Date.now() - (payload.ts || 0) < 10 * 60 * 1000) {
        setCopy((prev) => ({
          ...prev,
          headline: payload.headline || prev.headline,
          subline: payload.subline || prev.subline,
          price: payload.price || prev.price,
          schedule: payload.schedule || prev.schedule,
          tags: payload.tags || prev.tags
        }));
        if (Array.isArray(payload.images) && payload.images.length > 0) {
          setScenes(payload.images.map((src, idx) => ({
            id: `bridge_${Date.now().toString(36)}_${idx}`,
            src,
            name: `연동 실사 컷 ${idx + 1}`,
            durationSec: 2.8,
            motion: CAMERA_MOTIONS[idx % CAMERA_MOTIONS.length].id,
            panX: 0, panY: 0, zoom: 1.0, caption: '', subCaption: ''
          })));
          setSelectedSceneIdx(0);
        }
        localStorage.removeItem('blossom_promo_bridge_v1');
        notify('✨ 블로그/PT에서 전달된 제목·일정·사진이 4K 홍보물 스튜디오에 자동 세팅되었습니다!');
      }
    } catch (_) {}
  }, [notify]);

  // 마운트 시 /assets/blossom-studio/manifest.json (4K 다운로드 실사 배경) 자동 감지!
  useEffect(() => {
    fetch('/assets/blossom-studio/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((man) => {
        if (man?.backdrops?.length) {
          setRemote4kBackdrops(man.backdrops);
          man.backdrops.forEach((b) => {
            const im = new Image();
            im.onload = () => setImgTick((t) => t + 1);
            im.src = b.url;
            bgImgCacheRef.current[b.url] = im;
          });
        }
      })
      .catch(() => {});
  }, []);

  // 업로드 사진 & 커스텀 배경 & 로고 이미지 프리로드
  useEffect(() => {
    scenes.forEach((sc) => {
      if (sc.src && !imgCacheRef.current[sc.src]) {
        const im = new Image();
        im.onload = () => setImgTick((t) => t + 1);
        im.src = sc.src;
        imgCacheRef.current[sc.src] = im;
      }
    });
  }, [scenes]);

  useEffect(() => {
    if (!customBgUrl) { customBgImgRef.current = null; setImgTick((t) => t + 1); return; }
    const im = new Image();
    im.onload = () => { customBgImgRef.current = im; setImgTick((t) => t + 1); };
    im.src = customBgUrl;
  }, [customBgUrl]);

  useEffect(() => {
    if (!logoDataUrl) { logoImgRef.current = null; return; }
    const im = new Image();
    im.onload = () => { logoImgRef.current = im; setImgTick((t) => t + 1); };
    im.src = logoDataUrl;
  }, [logoDataUrl]);

  // ResizeObserver 2종
  useEffect(() => {
    const r = rootRef.current;
    if (!r || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w > 0) setRootW(Math.round(w));
    });
    ro.observe(r);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = stageBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const upd = () => setBoxPx({ w: Math.max(240, Math.floor(el.clientWidth)), h: Math.max(240, Math.floor(el.clientHeight)) });
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, [leftW, rightW, isDesktop]);

  // 좌우 드래그 스플리터
  useEffect(() => {
    const onMove = (e) => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      const dx = e.clientX - rz.sx;
      if (rz.side === 'left') setLeftW(Math.max(44, Math.min(400, rz.sw + dx)));
      else setRightW(Math.max(44, Math.min(460, rz.sw - dx)));
    };
    const onUp = () => {
      const rz = resizeDragRef.current;
      if (!rz) return;
      resizeDragRef.current = null;
      document.body.style.cursor = '';
      if (rz.side === 'left') setLeftW((w) => (w <= 96 ? 44 : Math.max(188, w)));
      else setRightW((w) => (w <= 108 ? 44 : Math.max(250, w)));
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  // 릴스 타임라인
  const reelsTimeline = useMemo(() => {
    const items = [];
    let cursor = 0;
    scenes.forEach((sc, idx) => {
      const dur = Math.max(1.2, Number(sc.durationSec) || 2.8);
      items.push({ idx, sc, startSec: cursor, endSec: cursor + dur, dur });
      cursor += dur;
    });
    return { items, totalSec: Math.max(0.5, cursor) };
  }, [scenes]);

  const activePlayback = useMemo(() => {
    if (studioMode !== 'reels') return { sceneIdx: safeSelIdx, prog: 1 };
    const t = Math.max(0, Math.min(reelsTimeline.totalSec, playTimeSec));
    for (let i = 0; i < reelsTimeline.items.length; i++) {
      const it = reelsTimeline.items[i];
      if (t < it.endSec || i === reelsTimeline.items.length - 1) {
        return { sceneIdx: i, prog: Math.max(0, Math.min(1, (t - it.startSec) / Math.max(0.1, it.dur))) };
      }
    }
    return { sceneIdx: 0, prog: 0 };
  }, [studioMode, safeSelIdx, reelsTimeline, playTimeSec]);

  const setPlayTimeClamped = useCallback((nextT) => {
    const c = Math.max(0, Math.min(reelsTimeline.totalSec, nextT));
    playTimeRef.current = c;
    setPlayTimeSec(c);
  }, [reelsTimeline.totalSec]);

  // 60fps 릴스 재생 루프
  useEffect(() => {
    if (!isPlaying || recording || studioMode !== 'reels') return undefined;
    lastTsRef.current = performance.now();
    let alive = true;
    const tick = (now) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;
      let nxt = playTimeRef.current + dt;
      if (nxt >= reelsTimeline.totalSec) {
        if (loopPlay) nxt = 0;
        else {
          nxt = reelsTimeline.totalSec;
          playTimeRef.current = nxt;
          setPlayTimeSec(nxt);
          setIsPlaying(false);
          return;
        }
      }
      playTimeRef.current = nxt;
      setPlayTimeSec(nxt);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { alive = false; if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [isPlaying, recording, studioMode, loopPlay, reelsTimeline.totalSec]);

  // 프리뷰 박스 내 표시 크기
  const displayDim = useMemo(() => {
    const availW = Math.max(180, boxPx.w - 36);
    const availH = Math.max(200, boxPx.h - 40);
    const sc = Math.min(availW / activeFormat.w, availH / activeFormat.h);
    return { w: Math.round(activeFormat.w * sc), h: Math.round(activeFormat.h * sc) };
  }, [boxPx, activeFormat]);

  // ★ 레티나(DPR 2x) 초선명 프리뷰 캔버스 렌더링
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.max(320, Math.round(displayDim.w * dpr));
    const ph = Math.max(320, Math.round(displayDim.h * dpr));
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    renderMasterPromoFrame(ctx, pw, ph, {
      templateId,
      backdrop: activeBackdrop,
      customBgImg: customBgImgRef.current,
      customBgBlur,
      bgImageCache: bgImgCacheRef.current,
      framePadPx,
      fitMode,
      frameShape,
      photoAngleDeg,
      textLayout,
      accentColor,
      fontPreset: activeFont,
      scenes,
      imgCache: imgCacheRef.current,
      logoImg: logoImgRef.current,
      showLogo,
      grade,
      lightingId,
      lightingIntensity,
      copy,
      showInstaSafeZone: showSafeZone,
      activeSceneIdx: activePlayback.sceneIdx,
      sceneProg: activePlayback.prog,
      isVideoMode: studioMode === 'reels',
      kineticStyle,
      transitionId
    });
  }, [
    displayDim, templateId, activeBackdrop, customBgBlur, framePadPx, fitMode, frameShape, photoAngleDeg, textLayout,
    accentColor, activeFont, scenes, showLogo, grade, lightingId, lightingIntensity,
    copy, showSafeZone, activePlayback, studioMode, kineticStyle, transitionId
  ]);

  // 작품 실사 사진 다중 업로드 (드래그&드롭 포함!)
  const handleUploadPhotos = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const loaded = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const src = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.readAsDataURL(f);
      });
      loaded.push({
        id: `sc_${Date.now().toString(36)}_${i}`,
        src,
        name: f.name.replace(/\.[^.]+$/, ''),
        durationSec: 2.8,
        motion: CAMERA_MOTIONS[i % CAMERA_MOTIONS.length].id,
        panX: 0, panY: 0, zoom: 1.0,
        caption: '', subCaption: ''
      });
    }
    if (!loaded.length) return;
    const hasOnlyEmpty = scenes.every((s) => !s.src);
    if (hasOnlyEmpty) {
      setScenes(loaded);
      setSelectedSceneIdx(0);
      setPlayTimeClamped(0);
      notify(`📸 고해상도 작품 사진 ${loaded.length}장이 세팅되었습니다!`);
    } else {
      setScenes((prev) => [...prev.filter((x) => x.src), ...loaded]);
      setSelectedSceneIdx(scenes.filter((x) => x.src).length);
      notify(`📸 ${loaded.length}컷이 추가되었습니다.`);
    }
  };

  // ★ 완성 홍보물 100% 그대로 클립보드 복사 (인스타/블로그/카톡 Ctrl+V 즉시 붙여넣기!)
  const handleCopyImageToClipboard = async () => {
    const W = activeFormat.w;
    const H = activeFormat.h;
    const outC = document.createElement('canvas');
    outC.width = W;
    outC.height = H;
    const octx = outC.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    renderMasterPromoFrame(octx, W, H, {
      templateId,
      backdrop: activeBackdrop,
      customBgImg: customBgImgRef.current,
      customBgBlur,
      bgImageCache: bgImgCacheRef.current,
      framePadPx,
      fitMode,
      frameShape,
      photoAngleDeg,
      textLayout,
      accentColor,
      fontPreset: activeFont,
      scenes,
      imgCache: imgCacheRef.current,
      logoImg: logoImgRef.current,
      showLogo,
      grade,
      lightingId,
      lightingIntensity,
      copy,
      showInstaSafeZone: false,
      activeSceneIdx: activePlayback.sceneIdx,
      sceneProg: 1,
      isVideoMode: false,
      kineticStyle: 'static',
      transitionId: 'crossfade'
    });
    try {
      const blob = await new Promise((resolve) => outC.toBlob(resolve, 'image/png', 1.0));
      if (blob && navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        setCopiedImgOk(true);
        setTimeout(() => setCopiedImgOk(false), 2000);
        notify('📋 완성 이미지가 클립보드에 100% 그대로 복사되었습니다! 블로그/인스타/카톡에 Ctrl+V로 붙여넣으세요.');
        return;
      }
    } catch (_) {}
    handleExportPng(false);
  };

  // ★ 진짜 4K UHD (최대 3840px) 또는 FHD 1080p PNG 저장!
  const handleExportPng = (exportAll = false) => {
    const validIndices = scenes.map((s, i) => (s.src ? i : -1)).filter((i) => i >= 0);
    const targets = exportAll && validIndices.length > 0 ? validIndices : [activePlayback.sceneIdx];
    const W = exportQuality === '4k' ? activeFormat.w4k : activeFormat.w;
    const H = exportQuality === '4k' ? activeFormat.h4k : activeFormat.h;
    const outC = document.createElement('canvas');
    outC.width = W;
    outC.height = H;
    const octx = outC.getContext('2d');
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';

    targets.forEach((idx, k) => {
      setTimeout(() => {
        renderMasterPromoFrame(octx, W, H, {
          templateId,
          backdrop: activeBackdrop,
          customBgImg: customBgImgRef.current,
          customBgBlur,
          bgImageCache: bgImgCacheRef.current,
          framePadPx,
          fitMode,
          accentColor,
          fontPreset: activeFont,
          scenes,
          imgCache: imgCacheRef.current,
          logoImg: logoImgRef.current,
          showLogo,
          grade,
          lightingId,
          lightingIntensity,
          copy,
          showInstaSafeZone: false,
          activeSceneIdx: idx,
          sceneProg: 1,
          isVideoMode: false,
          kineticStyle: 'static',
          transitionId: 'crossfade'
        });
        const a = document.createElement('a');
        a.href = outC.toDataURL('image/png', 1.0);
        a.download = `Blossom_${exportQuality.toUpperCase()}_${formatId}_${templateId}_cut${idx + 1}_${W}x${H}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
      }, k * 280);
    });
    notify(exportAll ? `🖼️ ${exportQuality.toUpperCase()} (${W}×${H}px) 화보 ${targets.length}장 일괄 저장!` : `🖼️ 초선명 ${exportQuality.toUpperCase()} (${W}×${H}px) PNG 저장 완료!`);
  };

  // ★ 고비트레이트(14Mbps) 시네마틱 릴스 영상 녹화 (BGM 포함)
  const handleExportReelsVideo = async () => {
    if (!scenes.some((s) => s.src)) return notify('먼저 작품 실사 사진을 1장 이상 올려주세요.');
    if (typeof MediaRecorder === 'undefined') return notify('이 브라우저는 영상 녹화를 지원하지 않습니다.');
    setIsPlaying(false);
    setStudioMode('reels');
    setRecording(true);
    setRecordPct(0);

    const W = activeFormat.w;
    const H = activeFormat.h;
    const recC = document.createElement('canvas');
    recC.width = W;
    recC.height = H;
    const rctx = recC.getContext('2d');
    rctx.imageSmoothingEnabled = true;
    rctx.imageSmoothingQuality = 'high';

    const videoStream = recC.captureStream(30);
    const bgmHandle = startSynthBgmForReels(bgmMood, reelsTimeline.totalSec);
    const tracks = [...videoStream.getVideoTracks()];
    if (bgmHandle?.stream) bgmHandle.stream.getAudioTracks().forEach((t) => tracks.push(t));
    const combinedStream = new MediaStream(tracks);

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : 'video/mp4';

    const rec = new MediaRecorder(combinedStream, { mimeType: mime, videoBitsPerSecond: 14000000 });
    const chunks = [];
    rec.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    const done = new Promise((resolve) => {
      rec.onstop = () => {
        bgmHandle?.stop();
        const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
        const a = document.createElement('a');
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        a.href = url;
        a.download = `Blossom_Reels_${formatId}_${templateId}_${W}x${H}.${ext}`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3500);
        resolve();
      };
    });

    rec.start();
    const fps = 30;
    const totalFrames = Math.max(30, Math.ceil(reelsTimeline.totalSec * fps));
    let f = 0;

    await new Promise((resolve) => {
      const next = () => {
        const t = Math.min(reelsTimeline.totalSec, f / fps);
        let sIdx = 0, sProg = 0;
        for (let i = 0; i < reelsTimeline.items.length; i++) {
          const it = reelsTimeline.items[i];
          if (t < it.endSec || i === reelsTimeline.items.length - 1) {
            sIdx = i;
            sProg = Math.max(0, Math.min(1, (t - it.startSec) / Math.max(0.1, it.dur)));
            break;
          }
        }
        renderMasterPromoFrame(rctx, W, H, {
          templateId,
          backdrop: activeBackdrop,
          customBgImg: customBgImgRef.current,
          customBgBlur,
          bgImageCache: bgImgCacheRef.current,
          framePadPx,
          fitMode,
          accentColor,
          fontPreset: activeFont,
          scenes,
          imgCache: imgCacheRef.current,
          logoImg: logoImgRef.current,
          showLogo,
          grade,
          lightingId,
          lightingIntensity,
          copy,
          showInstaSafeZone: false,
          activeSceneIdx: sIdx,
          sceneProg: sProg,
          isVideoMode: true,
          kineticStyle,
          transitionId
        });
        playTimeRef.current = t;
        setPlayTimeSec(t);
        f++;
        setRecordPct(Math.min(100, Math.round((f / totalFrames) * 100)));
        if (f <= totalFrames) setTimeout(next, 33);
        else resolve();
      };
      next();
    });

    rec.stop();
    await done;
    setRecording(false);
    notify(`🎬 14Mbps 초고화질 릴스 영상 (${W}×${H}px) 저장 완료!`);
  };

  // 목적별 감성 인스타 캡션 자동 생성
  const generatedCaption = useMemo(() => {
    if (captionPurpose === 'work') {
      return `✨ ${copy.headline}\n\n${copy.subline}\n빛과 색감이 어우러지는 순간을 담아 완성했어요.\n하나하나 수작업으로 정성껏 제작하는 블라썸 아틀리에만의 감성 🤍\n\n📍 김포 아틀리에 (${copy.badge})\n💌 작품 문의 · 클래스 예약은 프로필 링크 또는 DM 주세요!\n\n${copy.handle}\n${copy.tags}`;
    }
    if (captionPurpose === 'order') {
      return `🎁 ${copy.headline}\n\n소중한 날을 더 특별하게 만들어 줄 1:1 맞춤 제작 ✨\n• 구성·문구·컬러 모두 원하시는 무드로 커스텀 가능\n• ${copy.price} / ${copy.badge}\n\n📦 전국 안전 포장 택배 · 김포 공방 픽업 가능\n💌 주문 문의: ${copy.cta}\n\n${copy.handle}\n${copy.tags}`;
    }
    return `🌿 ${copy.headline}\n\n${copy.subline}\n초보자도 걱정 NO! 도안 준비부터 마감까지 1:1로 꼼꼼히 알려드려요.\n\n🗓 일정: ${copy.schedule}\n💳 수강료: ${copy.price}\n📍 위치: 김포 블라썸 아틀리에 (${copy.badge})\n\n💌 예약·문의: ${copy.cta}\n\n${copy.handle}\n${copy.tags}`;
  }, [copy, captionPurpose]);

  const updateActiveScene = (patch) => {
    setScenes((prev) => prev.map((sc, i) => (i === safeSelIdx ? { ...sc, ...patch } : sc)));
  };

  const moveScene = (idx, dir) => {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= scenes.length) return;
    setScenes((prev) => {
      const arr = [...prev];
      const [it] = arr.splice(idx, 1);
      arr.splice(nxt, 0, it);
      return arr;
    });
    setSelectedSceneIdx(nxt);
  };

  const selectBackdrop = (bd) => {
    setCustomBgUrl('');
    setBackdropId(bd.id);
    if (bd.accent) setAccentColor(bd.accent);
    // 배경을 선택했는데 여백이 0이면 바로 배경이 보이도록 갤러리 매트 여백 활성화!
    if (framePadPx < 24 && templateId !== 'luxury_polaroid' && templateId !== 'class_poster' && templateId !== 'process_triptych') {
      setFramePadPx(48);
    }
  };

  const ui = {
    bg: isDark ? 'bg-[#101318] text-[#F2EFEA]' : 'bg-[#F2EFE9] text-[#1C1917]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E4DFD6]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF8F4] border-[#E6E1D8]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3F0EA] border-[#DDD7CC] text-[#1C1917]',
    act: 'bg-[#1C1917] dark:bg-white text-white dark:text-[#1C1917] border-[#1C1917] dark:border-white',
    accent: 'bg-[#C47B6A] text-white border-[#C47B6A]',
    teal: 'bg-[#0F766E] text-white border-[#0F766E]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  const leftCollapsed = leftW <= 56;
  const rightCollapsed = rightW <= 56;

  return (
    <div ref={rootRef} className={`h-full w-full flex flex-col overflow-hidden relative ${ui.bg}`}>
      <input ref={multiPhotoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) handleUploadPhotos(e.target.files); e.target.value = ''; }} />
      <input
        ref={customBgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            setCustomBgUrl(String(r.result || ''));
            if (framePadPx < 24) setFramePadPx(48);
            notify(`🖼️ 4K 커스텀 배경 [${f.name}] 적용 완료!`);
          };
          r.readAsDataURL(f);
        }}
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const r = new FileReader();
          r.onload = () => { onUpdateLogo?.(String(r.result || '')); setShowLogo(true); notify('브랜드 로고 워터마크 등록 완료'); };
          r.readAsDataURL(f);
        }}
      />

      {/* 상단 프로 스튜디오 툴바 */}
      <div className={`shrink-0 px-2.5 sm:px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className={`flex items-center p-0.5 rounded-xl border ${ui.sub}`}>
            <button type="button" onClick={() => { setStudioMode('photo'); setIsPlaying(false); }} className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${studioMode === 'photo' ? ui.act : ui.muted}`}>
              <Camera className="w-3.5 h-3.5" /> 4K 화보·카드
            </button>
            <button type="button" onClick={() => setStudioMode('reels')} className={`h-7 px-2.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${studioMode === 'reels' ? ui.accent : ui.muted}`}>
              <Film className="w-3.5 h-3.5" /> 시네마틱 릴스
            </button>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {ASPECT_FORMATS.map((f) => (
              <button key={f.id} type="button" onClick={() => setFormatId(f.id)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${formatId === f.id ? ui.act : ui.btn}`}>
                {f.tag}
              </button>
            ))}
          </div>

          <button type="button" onClick={() => multiPhotoInputRef.current?.click()} className="h-8 px-3 rounded-xl bg-[#0F766E] hover:brightness-110 text-white text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm">
            <ImagePlus className="w-3.5 h-3.5" /> 작품 실사 올리기
          </button>

          <button
            type="button"
            onClick={() => setFitMode((m) => (m === 'cover' ? 'contain_stage' : 'cover'))}
            className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${fitMode === 'contain_stage' ? ui.accent : ui.btn}`}
            title="누끼 딴 작품 PNG에 실제 바닥 그림자를 넣어 4K 배경 위에 실사 촬영처럼 합성합니다"
          >
            <Sparkles className="w-3.5 h-3.5" /> {fitMode === 'contain_stage' ? '누끼 실물합성 ON' : '일반 사진 채움'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className={`flex items-center p-0.5 rounded-xl border ${ui.sub}`}>
            <button type="button" onClick={() => setExportQuality('4k')} className={`h-7 px-2 rounded-lg font-mono text-[10.5px] font-black cursor-pointer ${exportQuality === '4k' ? 'bg-amber-600 text-white' : ui.muted}`}>4K UHD</button>
            <button type="button" onClick={() => setExportQuality('1080p')} className={`h-7 px-2 rounded-lg font-mono text-[10.5px] font-black cursor-pointer ${exportQuality === '1080p' ? ui.act : ui.muted}`}>1080p</button>
          </div>
          <button type="button" onClick={() => setShowSafeZone((v) => !v)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${showSafeZone ? 'bg-rose-600 text-white border-rose-500' : ui.btn}`}>
            {showSafeZone ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />} 세이프존
          </button>
          {isDesktop && (
            <>
              <button type="button" onClick={() => setLayoutBarOpen((v) => !v)} className={`h-8 px-2 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${layoutBarOpen ? ui.accent : ui.btn}`}><SlidersHorizontal className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setLeftW((w) => (w <= 56 ? 258 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!leftCollapsed ? ui.act : ui.btn}`}><PanelLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setRightW((w) => (w <= 56 ? 336 : 44))} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${!rightCollapsed ? ui.act : ui.btn}`}><PanelRight className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { const m = leftCollapsed && rightCollapsed; setLeftW(m ? 258 : 44); setRightW(m ? 336 : 44); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${leftCollapsed && rightCollapsed ? ui.accent : ui.btn}`}><Maximize2 className="w-3.5 h-3.5" /></button>
            </>
          )}
          <button type="button" disabled={recording} onClick={handleExportReelsVideo} className="h-8 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-45">
            <Video className="w-3.5 h-3.5" /> {recording ? `녹화 ${recordPct}%` : '릴스 저장'}
          </button>
          <button type="button" onClick={handleCopyImageToClipboard} className={`h-8 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${copiedImgOk ? ui.teal : ui.btn}`} title="만든 홍보물 이미지를 클립보드에 100% 그대로 복사">
            {copiedImgOk ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copiedImgOk ? '복사됨!' : '이미지 복사'}
          </button>
          <button type="button" onClick={() => handleExportPng(false)} className={`h-8 px-2.5 rounded-xl border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer ${ui.act}`}>
            <Download className="w-3.5 h-3.5" /> {exportQuality.toUpperCase()} PNG
          </button>
        </div>
      </div>

      {/* 좌우 슬라이드 폭 조절 바 */}
      {isDesktop && layoutBarOpen && (
        <div className={`shrink-0 px-4 py-2 border-b flex flex-wrap items-center justify-between gap-4 text-[11px] ${ui.sub}`}>
          <div className="flex items-center gap-5 flex-wrap">
            <label className="inline-flex items-center gap-2 font-bold">
              <span>좌측 컷 폭</span>
              <input type="range" min={44} max={400} value={leftW} onChange={(e) => setLeftW(Number(e.target.value))} className="w-32 accent-[#C47B6A]" />
              <span className="font-mono text-[#C47B6A] w-11">{leftCollapsed ? '접힘' : `${leftW}px`}</span>
            </label>
            <label className="inline-flex items-center gap-2 font-bold">
              <span>우측 스튜디오 폭</span>
              <input type="range" min={44} max={460} value={rightW} onChange={(e) => setRightW(Number(e.target.value))} className="w-32 accent-[#C47B6A]" />
              <span className="font-mono text-[#C47B6A] w-11">{rightCollapsed ? '접힘' : `${rightW}px`}</span>
            </label>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { setLeftW(258); setRightW(336); }} className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${ui.btn}`}>기본 비율</button>
            <button type="button" onClick={() => { setLeftW(44); setRightW(44); }} className="h-7 px-2.5 rounded-lg bg-[#C47B6A] text-white font-bold cursor-pointer">프리뷰 최대화</button>
            <button type="button" onClick={() => setLayoutBarOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      )}

      {/* 본문 3단 능동형 스튜디오 */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* [좌측] 멀티 컷 타임라인 */}
        {isDesktop && (
          <>
            <aside style={{ width: `${leftW}px` }} className={`shrink-0 border-r flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {leftCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  <button type="button" onClick={() => setLeftW(258)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><Layers className="w-4 h-4 text-[#C47B6A]" /></button>
                  <span className="font-mono text-[10px] font-black text-[#C47B6A]">{scenes.length}</span>
                </div>
              ) : (
                <>
                  <div className={`shrink-0 px-2.5 py-2 border-b flex items-center justify-between gap-1 ${ui.sub}`}>
                    <span className="text-[11px] font-black inline-flex items-center gap-1"><Film className="w-3.5 h-3.5 text-[#C47B6A]" /> 컷 리스트 ({scenes.length}컷)</span>
                    <button type="button" onClick={() => multiPhotoInputRef.current?.click()} className={`h-6 px-2 rounded-md border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer ${ui.btn}`}><Plus className="w-3 h-3" /> 사진 추가</button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {scenes.map((sc, idx) => {
                      const isSel = idx === safeSelIdx;
                      return (
                        <div
                          key={sc.id}
                          onClick={() => {
                            setSelectedSceneIdx(idx);
                            if (studioMode === 'reels') {
                              setIsPlaying(false);
                              setPlayTimeClamped(reelsTimeline.items[idx]?.startSec || 0);
                            }
                          }}
                          className={`p-2 rounded-xl border cursor-pointer transition-all space-y-1.5 ${isSel ? 'border-[#C47B6A] bg-[#C47B6A]/10' : ui.sub}`}
                        >
                          <div className="flex items-center gap-2">
                            {sc.src ? (
                              <img src={sc.src} alt={sc.name} className="w-11 h-14 rounded-lg object-cover border border-black/15 shrink-0 bg-stone-200" />
                            ) : (
                              <div className="w-11 h-14 rounded-lg border border-dashed border-stone-400 flex items-center justify-center shrink-0 text-stone-400"><ImagePlus className="w-4 h-4" /></div>
                            )}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[9.5px] font-black px-1.5 py-0.5 rounded bg-slate-900 text-white">CUT {String(idx + 1).padStart(2, '0')}</span>
                                <span className="font-mono text-[10px] font-bold text-[#0F766E]">{sc.durationSec}s</span>
                              </div>
                              <div className="text-[11px] font-bold truncate">{sc.name}</div>
                              <div className={`text-[9.5px] truncate ${ui.muted}`}>{CAMERA_MOTIONS.find((m) => m.id === sc.motion)?.label}</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-0.5">
                            <div className="flex items-center gap-0.5">
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveScene(idx, -1); }} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                              <button type="button" onClick={(e) => { e.stopPropagation(); moveScene(idx, 1); }} disabled={idx === scenes.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                            </div>
                            <button
                              type="button"
                              disabled={scenes.length <= 1}
                              onClick={(e) => {
                                e.stopPropagation();
                                setScenes((p) => p.filter((_, i) => i !== idx));
                                setSelectedSceneIdx((s) => Math.max(0, s - 1));
                              }}
                              className="p-1 rounded hover:bg-rose-500/15 text-rose-500 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {activeScene && (
                    <div className={`shrink-0 p-2.5 border-t space-y-2 text-[10.5px] ${ui.sub}`}>
                      <div className="font-black text-[#C47B6A] flex items-center justify-between">
                        <span>CUT {String(safeSelIdx + 1).padStart(2, '0')} 프레이밍 · 모션</span>
                        <button type="button" onClick={() => updateActiveScene({ panX: 0, panY: 0, zoom: 1.0 })} className="text-[9.5px] underline cursor-pointer">초기화</button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-0.5">
                          <span className={ui.muted}>카메라 모션</span>
                          <select value={activeScene.motion} onChange={(e) => updateActiveScene({ motion: e.target.value })} className={`w-full h-7 px-1.5 rounded-lg border text-[10px] font-bold outline-none ${ui.card}`}>
                            {CAMERA_MOTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                          </select>
                        </label>
                        <label className="space-y-0.5">
                          <span className={ui.muted}>시간 ({activeScene.durationSec}s)</span>
                          <input type="range" min={1.2} max={6.0} step={0.2} value={activeScene.durationSec} onChange={(e) => updateActiveScene({ durationSec: Number(e.target.value) })} className="w-full accent-[#C47B6A] mt-1.5" />
                        </label>
                      </div>
                      <label className="block space-y-0.5">
                        <span className={ui.muted}>사진 확대 ({Math.round((activeScene.zoom || 1) * 100)}%)</span>
                        <input type="range" min={0.6} max={2.5} step={0.05} value={activeScene.zoom || 1} onChange={(e) => updateActiveScene({ zoom: Number(e.target.value) })} className="w-full accent-[#0F766E]" />
                      </label>
                      <input type="text" value={activeScene.caption || ''} onChange={(e) => updateActiveScene({ caption: e.target.value })} placeholder="이 컷 전용 헤드라인 (선택)" className={`w-full h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none ${ui.card}`} />
                      <input type="text" value={activeScene.subCaption || ''} onChange={(e) => updateActiveScene({ subCaption: e.target.value })} placeholder="이 컷 전용 서브 자막 (선택)" className={`w-full h-7 px-2 rounded-lg border text-[10px] outline-none ${ui.card}`} />
                    </div>
                  )}
                </>
              )}
            </aside>

            <div role="separator" onDoubleClick={() => setLeftW((w) => (w <= 56 ? 258 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'left', sx: e.clientX, sw: leftW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#C47B6A]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#C47B6A]" />
            </div>
          </>
        )}

        {/* [중앙] 대형 4K 레티나 프리뷰 스테이지 (드래그&드롭 업로드 + 드래그 프레이밍!) */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden p-2 gap-2">
          <div
            ref={stageBoxRef}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer?.files?.length) handleUploadPhotos(e.dataTransfer.files);
            }}
            onWheel={(e) => {
              if (!activeScene?.src) return;
              e.preventDefault();
              const nz = Math.max(0.6, Math.min(2.6, Number(((activeScene?.zoom || 1) * (e.deltaY < 0 ? 1.07 : 0.93)).toFixed(2))));
              updateActiveScene({ zoom: nz });
            }}
            className={`flex-1 min-h-[260px] rounded-2xl border flex items-center justify-center relative overflow-hidden ${isDark ? 'bg-[#0B0D11] border-white/10' : 'bg-[#E5E0D7] border-black/10'}`}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                dragMovedRef.current = false;
                if (!activeScene?.src) return;
                try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
                panDragRef.current = { sx: e.clientX, sy: e.clientY, ox: activeScene?.panX || 0, oy: activeScene?.panY || 0 };
              }}
              onPointerMove={(e) => {
                if (!panDragRef.current) return;
                const d = panDragRef.current;
                if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 4) dragMovedRef.current = true;
                const nx = Math.max(-65, Math.min(65, Math.round(d.ox + (e.clientX - d.sx) * 0.25)));
                const ny = Math.max(-65, Math.min(65, Math.round(d.oy + (e.clientY - d.sy) * 0.25)));
                updateActiveScene({ panX: nx, panY: ny });
              }}
              onPointerUp={() => {
                const wasEmpty = !activeScene?.src;
                panDragRef.current = null;
                if (wasEmpty && !dragMovedRef.current) {
                  multiPhotoInputRef.current?.click();
                }
              }}
              onPointerCancel={() => { panDragRef.current = null; }}
              style={{ width: `${displayDim.w}px`, height: `${displayDim.h}px` }}
              className={`rounded-xl shadow-[0_24px_64px_rgba(15,15,20,0.32)] touch-none block ${activeScene?.src ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
            />

            <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/78 text-white text-[10px] font-mono font-bold backdrop-blur-md">
              {exportQuality === '4k' ? `${activeFormat.w4k}×${activeFormat.h4k} 4K UHD` : `${activeFormat.w}×${activeFormat.h} FHD`} · {customBgUrl ? '커스텀 4K 배경' : activeBackdrop.name}
            </div>

            {activeScene?.src && (
              <div className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${ui.card}`}>
                <button type="button" onClick={() => updateActiveScene({ zoom: Math.max(0.6, Number(((activeScene?.zoom || 1) - 0.1).toFixed(2))) })} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => updateActiveScene({ panX: 0, panY: 0, zoom: 1.0 })} className="h-7 px-1.5 rounded-lg hover:bg-black/10 font-mono text-[10px] font-black cursor-pointer">{Math.round((activeScene?.zoom || 1) * 100)}%</button>
                <button type="button" onClick={() => updateActiveScene({ zoom: Math.min(2.6, Number(((activeScene?.zoom || 1) + 0.1).toFixed(2))) })} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
              </div>
            )}
          </div>

          {/* 하단 릴스 재생 타임라인 바 */}
          <div className={`shrink-0 px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${ui.card}`}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={recording}
                onClick={() => {
                  setStudioMode('reels');
                  if (!isPlaying && playTimeRef.current >= reelsTimeline.totalSec - 0.05) setPlayTimeClamped(0);
                  setIsPlaying((v) => !v);
                }}
                className="h-8 px-3.5 rounded-xl bg-[#C47B6A] text-white font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? '정지' : '릴스 재생'}
              </button>
              <button type="button" onClick={() => { setIsPlaying(false); const p = Math.max(0, activePlayback.sceneIdx - 1); setSelectedSceneIdx(p); setPlayTimeClamped(reelsTimeline.items[p]?.startSec || 0); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><SkipBack className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { setIsPlaying(false); const n = Math.min(scenes.length - 1, activePlayback.sceneIdx + 1); setSelectedSceneIdx(n); setPlayTimeClamped(reelsTimeline.items[n]?.startSec || 0); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${ui.btn}`}><SkipForward className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setLoopPlay((v) => !v)} className={`h-8 px-2.5 rounded-xl border font-bold inline-flex items-center gap-1 cursor-pointer ${loopPlay ? ui.teal : ui.btn}`}><Repeat className="w-3.5 h-3.5" /> 반복</button>
            </div>

            <div className="flex-1 min-w-[160px] flex items-center gap-2">
              <span className="font-mono text-[10.5px] font-bold w-10 text-right">{playTimeSec.toFixed(1)}s</span>
              <input
                type="range" min={0} max={1000}
                value={Math.round((playTimeSec / Math.max(0.1, reelsTimeline.totalSec)) * 1000)}
                onChange={(e) => { setStudioMode('reels'); setIsPlaying(false); setPlayTimeClamped((Number(e.target.value) / 1000) * reelsTimeline.totalSec); }}
                className="flex-1 accent-[#C47B6A]"
              />
              <span className={`font-mono text-[10.5px] w-10 ${ui.muted}`}>{reelsTimeline.totalSec.toFixed(1)}s</span>
            </div>

            <span className="font-mono text-[10.5px] font-black text-[#0F766E]">
              CUT {String(activePlayback.sceneIdx + 1).padStart(2, '0')}/{String(scenes.length).padStart(2, '0')}
            </span>
          </div>
        </main>

        {/* [우측] 4K 실사 스튜디오 인스펙터 */}
        {isDesktop && (
          <>
            <div role="separator" onDoubleClick={() => setRightW((w) => (w <= 56 ? 336 : 44))} onPointerDown={(e) => { e.preventDefault(); resizeDragRef.current = { side: 'right', sx: e.clientX, sw: rightW }; document.body.style.cursor = 'col-resize'; }} className="w-[7px] shrink-0 cursor-col-resize flex items-center justify-center group hover:bg-[#C47B6A]/25 z-10">
              <div className="w-[3px] h-10 rounded-full bg-slate-400/50 group-hover:bg-[#C47B6A]" />
            </div>

            <aside style={{ width: `${rightW}px` }} className={`shrink-0 border-l flex flex-col overflow-hidden transition-[width] duration-75 ${ui.card}`}>
              {rightCollapsed ? (
                <div className="flex-1 flex flex-col items-center py-2.5 gap-2">
                  {[
                    { id: 'design', ic: LayoutTemplate, l: '배경·화보' },
                    { id: 'optics', ic: Sun, l: '광학·조명' },
                    { id: 'copy', ic: Type, l: '카피·로고' },
                    { id: 'export', ic: Video, l: '4K·캡션' }
                  ].map((tb) => {
                    const IC = tb.ic;
                    return (
                      <button key={tb.id} type="button" title={tb.l} onClick={() => { setRightTab(tb.id); setRightW(336); }} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightTab === tb.id ? ui.accent : ui.btn}`}><IC className="w-4 h-4" /></button>
                    );
                  })}
                </div>
              ) : (
                <>
                  <div className={`p-1.5 border-b grid grid-cols-4 gap-1 ${ui.sub}`}>
                    {[
                      { id: 'design', label: '배경·화보', ic: LayoutTemplate },
                      { id: 'optics', label: '광학·조명', ic: Sun },
                      { id: 'copy', label: '카피·로고', ic: Type },
                      { id: 'export', label: '4K·캡션', ic: Video }
                    ].map((tb) => {
                      const IC = tb.ic;
                      return (
                        <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-8 rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${rightTab === tb.id ? ui.accent : ui.muted}`}>
                          <IC className="w-3.5 h-3.5" /> {tb.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-3.5">
                    {/* TAB 1: 화보 템플릿 · 4K PBR 실사 배경 · 커스텀 배경 사진 · 매트 여백 */}
                    {rightTab === 'design' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-black text-[#C47B6A]">에디토리얼 템플릿 (8종)</div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {EDITORIAL_TEMPLATES.map((tpl) => (
                              <button
                                key={tpl.id}
                                type="button"
                                onClick={() => { setTemplateId(tpl.id); setFramePadPx(tpl.defaultPad); }}
                                className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${templateId === tpl.id ? 'border-[#C47B6A] bg-[#C47B6A]/12' : ui.sub}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-extrabold truncate">{tpl.name}</span>
                                  <span className="px-1 py-0.5 rounded bg-slate-900 text-white font-mono text-[8.5px] font-black shrink-0">{tpl.badge}</span>
                                </div>
                                <div className={`text-[9.5px] truncate mt-0.5 ${ui.muted}`}>{tpl.sub}</div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* ★ 실사 PBR 스튜디오 배경 + 커스텀 4K 배경 사진 업로드 */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-black text-[#0F766E]">실사 스튜디오 배경 ({allBackdrops.length}종)</span>
                            <button type="button" onClick={() => customBgInputRef.current?.click()} className={`h-6 px-2 rounded-lg border text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                              <Upload className="w-3 h-3" /> 4K 배경 올리기
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5">
                            {allBackdrops.map((bd) => {
                              const act = !customBgUrl && backdropId === bd.id;
                              return (
                                <button
                                  key={bd.id}
                                  type="button"
                                  onClick={() => selectBackdrop(bd)}
                                  className={`p-1.5 rounded-xl border flex items-center gap-2 text-[10.5px] font-bold cursor-pointer text-left ${act ? 'border-[#0F766E] ring-1 ring-[#0F766E] bg-[#0F766E]/10' : ui.sub}`}
                                >
                                  {bd.url ? (
                                    <img src={bd.url} alt={bd.name} className="w-6 h-6 rounded-md object-cover border border-black/15 shrink-0" />
                                  ) : (
                                    <span className="w-6 h-6 rounded-md border border-black/15 shrink-0" style={{ background: `linear-gradient(135deg, ${bd.c1}, ${bd.c2})` }} />
                                  )}
                                  <span className="truncate">{bd.name}</span>
                                </button>
                              );
                            })}
                          </div>

                          {/* 프레임 매트 여백 조절 (0px 풀블리드 ↔ 100px 갤러리 매트) */}
                          <div className={`p-2.5 rounded-xl border space-y-2 text-[10.5px] font-mono ${ui.sub}`}>
                            <label className="flex items-center justify-between gap-2">
                              <span className="font-sans font-bold">배경 여백(매트)</span>
                              <input type="range" min={0} max={110} step={2} value={framePadPx} onChange={(e) => setFramePadPx(Number(e.target.value))} className="flex-1 accent-[#0F766E]" />
                              <span className="w-10 text-right">{framePadPx === 0 ? '꽉참' : `${framePadPx}px`}</span>
                            </label>
                            {(customBgUrl || activeBackdrop.url) && (
                              <label className="flex items-center justify-between gap-2">
                                <span className="font-sans font-bold">배경 아웃포커싱</span>
                                <input type="range" min={0} max={24} value={customBgBlur} onChange={(e) => setCustomBgBlur(Number(e.target.value))} className="flex-1 accent-[#C47B6A]" />
                                <span className="w-10 text-right">{customBgBlur}px</span>
                              </label>
                            )}
                            {customBgUrl && (
                              <button type="button" onClick={() => setCustomBgUrl('')} className="text-[10px] font-sans font-bold text-rose-500 underline cursor-pointer">커스텀 배경 지우기</button>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="font-bold">브랜드 포인트 색</span>
                            <div className="flex items-center gap-1.5">
                              {['#C47B6A', '#0F766E', '#D4AF37', '#1C1917', '#8C6D53'].map((hex) => (
                                <button key={hex} type="button" onClick={() => setAccentColor(hex)} style={{ backgroundColor: hex }} className={`w-5 h-5 rounded-md border cursor-pointer ${accentColor === hex ? 'ring-2 ring-offset-1 ring-[#C47B6A]' : 'border-black/15'}`} />
                              ))}
                              <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-6 h-6 bg-transparent border-0 cursor-pointer" />
                            </div>
                          </div>
                        </div>

                        {/* ★ 사진 모양 · 회전 각도 · 자유 문구 위치/각도 커스텀 */}
                        <div className={`p-2.5 rounded-2xl border space-y-2 text-[10.5px] ${ui.sub}`}>
                          <div className="font-black text-[#C47B6A]">사진 프레임 모양 &amp; 회전 각도</div>
                          <div className="grid grid-cols-3 gap-1">
                            {PHOTO_FRAME_SHAPES.map((sh) => (
                              <button key={sh.id} type="button" onClick={() => setFrameShape(sh.id)} className={`h-7 px-1.5 rounded-lg border text-[10px] font-bold cursor-pointer ${frameShape === sh.id ? ui.accent : ui.card}`}>
                                {sh.label}
                              </button>
                            ))}
                          </div>
                          <label className="flex items-center justify-between gap-2 font-mono">
                            <span className="font-sans font-bold">사진 각도</span>
                            <input type="range" min={-35} max={35} value={photoAngleDeg} onChange={(e) => setPhotoAngleDeg(Number(e.target.value))} className="flex-1 accent-[#C47B6A]" />
                            <span className="w-9 text-right">{photoAngleDeg}°</span>
                          </label>
                        </div>

                        <div className={`p-2.5 rounded-2xl border space-y-2 text-[10.5px] ${ui.sub}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-black text-[#0F766E]">자유 문구 스티커 (임의 위치·각도)</span>
                            <label className="inline-flex items-center gap-1 font-bold cursor-pointer">
                              <input type="checkbox" checked={textLayout.enabled} onChange={(e) => setTextLayout((p) => ({ ...p, enabled: e.target.checked }))} className="accent-[#0F766E]" /> 사용
                            </label>
                          </div>
                          {textLayout.enabled && (
                            <div className="space-y-1.5">
                              <input type="text" value={textLayout.text} onChange={(e) => setTextLayout((p) => ({ ...p, text: e.target.value }))} className={`w-full h-7 px-2 rounded-lg border font-bold outline-none ${ui.card}`} placeholder="자유 문구 입력" />
                              <div className="grid grid-cols-4 gap-1">
                                {[
                                  { id: 'solid', l: '배지' },
                                  { id: 'pill', l: '캡슐' },
                                  { id: 'card', l: '카드' },
                                  { id: 'none', l: '글자만' }
                                ].map((bs) => (
                                  <button key={bs.id} type="button" onClick={() => setTextLayout((p) => ({ ...p, badgeStyle: bs.id }))} className={`h-6 rounded-md border text-[9.5px] font-bold cursor-pointer ${textLayout.badgeStyle === bs.id ? ui.teal : ui.card}`}>{bs.l}</button>
                                ))}
                              </div>
                              <label className="flex items-center justify-between gap-2 font-mono"><span className="font-sans font-bold w-12">가로 X</span><input type="range" min={10} max={90} value={textLayout.xPct} onChange={(e) => setTextLayout((p) => ({ ...p, xPct: Number(e.target.value) }))} className="flex-1 accent-[#0F766E]" /><span className="w-8 text-right">{textLayout.xPct}%</span></label>
                              <label className="flex items-center justify-between gap-2 font-mono"><span className="font-sans font-bold w-12">세로 Y</span><input type="range" min={8} max={92} value={textLayout.yPct} onChange={(e) => setTextLayout((p) => ({ ...p, yPct: Number(e.target.value) }))} className="flex-1 accent-[#0F766E]" /><span className="w-8 text-right">{textLayout.yPct}%</span></label>
                              <label className="flex items-center justify-between gap-2 font-mono"><span className="font-sans font-bold w-12">크기</span><input type="range" min={26} max={96} value={textLayout.sizePx} onChange={(e) => setTextLayout((p) => ({ ...p, sizePx: Number(e.target.value) }))} className="flex-1 accent-[#0F766E]" /><span className="w-8 text-right">{textLayout.sizePx}</span></label>
                              <label className="flex items-center justify-between gap-2 font-mono"><span className="font-sans font-bold w-12">각도</span><input type="range" min={-30} max={30} value={textLayout.angleDeg} onChange={(e) => setTextLayout((p) => ({ ...p, angleDeg: Number(e.target.value) }))} className="flex-1 accent-[#0F766E]" /><span className="w-8 text-right">{textLayout.angleDeg}°</span></label>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2 text-[11px]">
                          <label className="block space-y-1">
                            <span className="font-bold">타이포그래피 무드 (8종 폰트)</span>
                            <select value={fontId} onChange={(e) => setFontId(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-bold outline-none ${ui.sub}`}>
                              {FONT_PRESETS.map((fp) => <option key={fp.id} value={fp.id}>{fp.label}</option>)}
                            </select>
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="space-y-1">
                              <span className="font-bold">컷 전환</span>
                              <select value={transitionId} onChange={(e) => setTransitionId(e.target.value)} className={`w-full h-8 px-2 rounded-xl border text-[10.5px] font-bold outline-none ${ui.sub}`}>
                                {TRANSITIONS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                              </select>
                            </label>
                            <label className="space-y-1">
                              <span className="font-bold">자막 모션</span>
                              <select value={kineticStyle} onChange={(e) => setKineticStyle(e.target.value)} className={`w-full h-8 px-2 rounded-xl border text-[10.5px] font-bold outline-none ${ui.sub}`}>
                                {KINETIC_STYLES.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                              </select>
                            </label>
                          </div>
                        </div>
                      </>
                    )}

                    {/* TAB 2: 광학 색보정 LUT & 가우시안 자연광 조명 */}
                    {rightTab === 'optics' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-[#C47B6A]">필름 · 스튜디오 LUT (7종)</span>
                            <button type="button" onClick={() => { setLutId('natural'); setGrade({ ...COLOR_LUTS[0] }); setLightingId('none'); }} className="text-[10px] font-bold underline cursor-pointer inline-flex items-center gap-0.5"><RotateCcw className="w-3 h-3" /> 원본 복귀</button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {COLOR_LUTS.map((lut) => (
                              <button key={lut.id} type="button" onClick={() => { setLutId(lut.id); setGrade({ ...lut }); }} className={`h-8 px-2.5 rounded-xl border text-[10.5px] font-extrabold text-left truncate cursor-pointer ${lutId === lut.id ? ui.accent : ui.sub}`}>
                                {lut.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-[11px] font-black text-[#0F766E]">부드러운 자연광 · 광학 오버레이 (선택)</div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {LIGHTING_OVERLAYS.map((lt) => (
                              <button key={lt.id} type="button" onClick={() => setLightingId(lt.id)} className={`h-8 px-2.5 rounded-xl border text-[10.5px] font-bold text-left truncate cursor-pointer ${lightingId === lt.id ? ui.teal : ui.sub}`}>
                                {lt.name}
                              </button>
                            ))}
                          </div>
                          {lightingId !== 'none' && (
                            <label className="flex items-center justify-between gap-2 text-[10.5px] font-mono pt-1">
                              <span className="font-sans font-bold">조명 강도</span>
                              <input type="range" min={5} max={85} value={lightingIntensity} onChange={(e) => setLightingIntensity(Number(e.target.value))} className="flex-1 accent-[#0F766E]" />
                              <span className="w-9 text-right">{lightingIntensity}%</span>
                            </label>
                          )}
                        </div>

                        <div className={`p-3 rounded-2xl border space-y-2 text-[10.5px] font-mono ${ui.sub}`}>
                          <div className="font-sans font-black text-[11px]">정밀 광학 보정</div>
                          {[
                            { k: 'br', l: '노출 밝기', min: 70, max: 135, u: '%' },
                            { k: 'ct', l: '대비', min: 70, max: 140, u: '%' },
                            { k: 'sat', l: '채도', min: 40, max: 150, u: '%' },
                            { k: 'warm', l: '색온도', min: -30, max: 40, u: '' },
                            { k: 'glow', l: '소프트 글로우', min: 0, max: 50, u: '' },
                            { k: 'grain', l: '35mm 그레인', min: 0, max: 35, u: '' },
                            { k: 'vig', l: '비네팅', min: 0, max: 50, u: '' }
                          ].map((sl) => (
                            <label key={sl.k} className="flex items-center justify-between gap-2">
                              <span className="font-sans font-bold w-20">{sl.l}</span>
                              <input type="range" min={sl.min} max={sl.max} value={grade[sl.k] ?? 0} onChange={(e) => setGrade((g) => ({ ...g, [sl.k]: Number(e.target.value) }))} className="flex-1 accent-[#C47B6A]" />
                              <span className="w-10 text-right">{grade[sl.k] ?? 0}{sl.u}</span>
                            </label>
                          ))}
                        </div>
                      </>
                    )}

                    {/* TAB 3: 카피 & 로고 */}
                    {rightTab === 'copy' && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black text-[#C47B6A]">{categoryLabel} 브랜드 카피</span>
                          <button type="button" onClick={() => { const p = CRAFT_COPY_PRESETS[categoryId] || CRAFT_COPY_PRESETS.glass_art; setCopy((prev) => ({ ...prev, ...p })); notify(`${categoryLabel} 추천 카피 적용!`); }} className={`h-6 px-2 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                            <Wand2 className="w-3 h-3" /> 추천 카피
                          </button>
                        </div>

                        <div className="space-y-2 text-[11px]">
                          <label className="block space-y-0.5"><span className="font-bold">상단 영문 무드</span><input type="text" value={copy.eyebrow} onChange={(e) => setCopy((c) => ({ ...c, eyebrow: e.target.value }))} className={`w-full h-8 px-2.5 rounded-xl border font-mono text-[10.5px] outline-none ${ui.sub}`} /></label>
                          <label className="block space-y-0.5"><span className="font-bold">메인 헤드라인</span><textarea rows={2} value={copy.headline} onChange={(e) => setCopy((c) => ({ ...c, headline: e.target.value }))} className={`w-full p-2 rounded-xl border font-bold outline-none resize-none ${ui.sub}`} /></label>
                          <label className="block space-y-0.5"><span className="font-bold">서브 설명</span><input type="text" value={copy.subline} onChange={(e) => setCopy((c) => ({ ...c, subline: e.target.value }))} className={`w-full h-8 px-2.5 rounded-xl border outline-none ${ui.sub}`} /></label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="space-y-0.5"><span className="font-bold">핵심 배지</span><input type="text" value={copy.badge} onChange={(e) => setCopy((c) => ({ ...c, badge: e.target.value }))} className={`w-full h-8 px-2 rounded-xl border outline-none ${ui.sub}`} /></label>
                            <label className="space-y-0.5"><span className="font-bold">가격 · 혜택</span><input type="text" value={copy.price} onChange={(e) => setCopy((c) => ({ ...c, price: e.target.value }))} className={`w-full h-8 px-2 rounded-xl border outline-none ${ui.sub}`} /></label>
                          </div>
                          <label className="block space-y-0.5"><span className="font-bold">클래스 일정</span><input type="text" value={copy.schedule} onChange={(e) => setCopy((c) => ({ ...c, schedule: e.target.value }))} className={`w-full h-8 px-2.5 rounded-xl border outline-none ${ui.sub}`} /></label>
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="space-y-0.5"><span className="font-bold">CTA 예약 문구</span><input type="text" value={copy.cta} onChange={(e) => setCopy((c) => ({ ...c, cta: e.target.value }))} className={`w-full h-8 px-2 rounded-xl border outline-none ${ui.sub}`} /></label>
                            <label className="space-y-0.5"><span className="font-bold">계정 워터마크</span><input type="text" value={copy.handle} onChange={(e) => setCopy((c) => ({ ...c, handle: e.target.value }))} className={`w-full h-8 px-2 rounded-xl border font-mono outline-none ${ui.sub}`} /></label>
                          </div>
                        </div>

                        <div className={`p-2.5 rounded-xl border space-y-2 text-[11px] ${ui.sub}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-black">공방 로고 워터마크</span>
                            <label className="inline-flex items-center gap-1 text-[10.5px] font-bold cursor-pointer"><input type="checkbox" checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)} className="accent-[#0F766E]" /> 표시</label>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => logoInputRef.current?.click()} className={`flex-1 h-8 rounded-lg border text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}><Upload className="w-3.5 h-3.5" /> {logoDataUrl ? '로고 교체' : '로고 PNG 올리기'}</button>
                            {logoDataUrl && <button type="button" onClick={() => onUpdateLogo?.('')} className="h-8 px-2.5 rounded-lg border border-rose-300 text-rose-500 text-[10.5px] font-bold cursor-pointer">제거</button>}
                          </div>
                        </div>
                      </>
                    )}

                    {/* TAB 4: 4K 출력 · 릴스 녹화 · 인스타 캡션 */}
                    {rightTab === 'export' && (
                      <>
                        <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.sub}`}>
                          <div className="text-[11px] font-black text-[#C47B6A]">🎬 4K 화보 &amp; 시네마틱 릴스 출력</div>
                          <label className="block space-y-1 text-[10.5px]">
                            <span className="font-bold">릴스 내장 감성 BGM</span>
                            <select value={bgmMood} onChange={(e) => setBgmMood(e.target.value)} className={`w-full h-8 px-2.5 rounded-xl border font-bold outline-none ${ui.card}`}>
                              {BGM_MOODS.map((bm) => <option key={bm.id} value={bm.id}>{bm.label}</option>)}
                            </select>
                          </label>
                          <button type="button" disabled={recording} onClick={handleExportReelsVideo} className="w-full h-10 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md disabled:opacity-45">
                            <Video className="w-4 h-4" /> {recording ? `14Mbps 릴스 렌더링 ${recordPct}%` : `${activeFormat.tag} 고화질 릴스 저장`}
                          </button>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={() => handleExportPng(false)} className={`h-9 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.act}`}>
                              <Download className="w-3.5 h-3.5" /> {exportQuality.toUpperCase()} PNG
                            </button>
                            <button type="button" onClick={() => handleExportPng(true)} className={`h-9 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${ui.btn}`}>
                              <Layers className="w-3.5 h-3.5 text-[#0F766E]" /> 전체 카드 저장
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-[#0F766E]">인스타 · 스레드 맞춤 캡션</span>
                            <div className="flex items-center gap-1">
                              {[
                                { id: 'class', l: '원데이' },
                                { id: 'work', l: '작품소개' },
                                { id: 'order', l: '주문제작' }
                              ].map((cp) => (
                                <button key={cp.id} type="button" onClick={() => setCaptionPurpose(cp.id)} className={`h-6 px-2 rounded-md border text-[9.5px] font-bold cursor-pointer ${captionPurpose === cp.id ? ui.teal : ui.btn}`}>{cp.l}</button>
                              ))}
                            </div>
                          </div>
                          <textarea rows={7} readOnly value={generatedCaption} className={`w-full p-2.5 rounded-xl border text-[10.5px] leading-relaxed outline-none resize-none ${ui.sub}`} />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText?.(generatedCaption);
                              setCopiedCaption(true);
                              setTimeout(() => setCopiedCaption(false), 1800);
                              notify('캡션 + 해시태그가 복사되었습니다!');
                            }}
                            className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {copiedCaption ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            {copiedCaption ? '복사 완료!' : '캡션 · 해시태그 1클릭 복사'}
                          </button>
                          {typeof onOpenBlog === 'function' && (
                            <button type="button" onClick={onOpenBlog} className={`w-full h-9 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                              <BookOpen className="w-3.5 h-3.5 text-[#0F766E]" /> 네이버 블로그 스튜디오로 이어쓰기
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </aside>
          </>
        )}
      </div>

      {/* 모바일/태블릿 하단 바 */}
      {!isDesktop && (
        <div className={`shrink-0 border-t ${ui.card}`}>
          {mobilePanel && (
            <div className="max-h-[38dvh] overflow-y-auto p-3 border-b border-black/10 space-y-2">
              {mobilePanel === 'templates' ? (
                <div className="grid grid-cols-2 gap-1.5">
                  {EDITORIAL_TEMPLATES.map((tpl) => (
                    <button key={tpl.id} type="button" onClick={() => { setTemplateId(tpl.id); setFramePadPx(tpl.defaultPad); }} className={`p-2 rounded-xl border text-left text-[11px] font-bold ${templateId === tpl.id ? 'border-[#C47B6A] bg-[#C47B6A]/10' : ui.sub}`}>
                      {tpl.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {allBackdrops.map((bd) => (
                    <button key={bd.id} type="button" onClick={() => selectBackdrop(bd)} className={`h-8 px-2 rounded-xl border text-[10.5px] font-bold truncate ${backdropId === bd.id ? ui.teal : ui.sub}`}>{bd.name}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="grid grid-cols-3 gap-1 p-1.5">
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'templates' ? '' : 'templates'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'templates' ? ui.accent : ui.btn}`}>템플릿</button>
            <button type="button" onClick={() => setMobilePanel((m) => (m === 'backdrops' ? '' : 'backdrops'))} className={`h-9 rounded-xl border text-[11.5px] font-bold ${mobilePanel === 'backdrops' ? ui.teal : ui.btn}`}>4K 배경</button>
            <button type="button" onClick={() => handleExportPng(false)} className="h-9 rounded-xl bg-slate-900 text-white text-[11.5px] font-black">{exportQuality.toUpperCase()} 저장</button>
          </div>
        </div>
      )}
    </div>
  );
}
