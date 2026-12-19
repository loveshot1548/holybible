// src/components/SermonApplicationPoster.js
// 좋은나무교회 예배노트 · 주일설교 적용질문 포스터 Pro v2.0
// - 목업 데이터 0%: 예배노트(Sermon.js)의 날짜·설교제목·본문성경·설교자·주제(핵심요약/대지)·적용질문·결단과 실시간 양방향 자동 동기화
// - Supabase shared_qt(globalSharedQt[date].sermonPoster & sermonData) 연동으로 전 교인 자동 동기화
// - 해성교회 4K 실사 시네마틱 배경 12종 (로컬 /worship_bg/ 우선 + 4K Unsplash CDN 폴백 + 직접 사진 업로드 + Dim/Blur 조절)
// - 4:5 / 16:9 / 1:1 비율 전환 · 줄바꿈 일괄 질문 등록 · 2400px 고해상도 PNG 직접 렌더링(0-의존성) · 카톡 텍스트 복사 · GTC GRAM 공유
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Copy,
  Download,
  Edit3,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Palette,
  Plus,
  RefreshCw,
  Share2,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  User,
  X
} from 'lucide-react';

// =====================================================================
// 1. 해성교회 4K 실사 배경 라이브러리 연동 (로컬 /worship_bg/ 우선 + 4K CDN 자동 폴백)
// =====================================================================
const unsplash4k = (photoId, w = 2400, q = 86) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${w}&q=${q}`;

export const POSTER_THEMES = [
  // [A] 밝은 에디토리얼 리넨·성전 스타일 (카톡·인쇄·주보 최상 가독성)
  {
    id: 'linen_morning',
    label: '아침 햇살 리넨',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'forest_sun',
    photoId: '1448375240586-882707db888b',
    fallbackGrad: 'linear-gradient(155deg, #F8F6F0 0%, #ECE7DC 52%, #E2DACB 100%)',
    overlayRgba: 'rgba(250, 248, 243, 0.80)',
    cardBg: 'rgba(255, 255, 255, 0.86)',
    cardBorder: 'rgba(21, 52, 42, 0.14)',
    titleColor: '#11221C',
    subColor: '#365246',
    badgeBg: '#16382C',
    badgeText: '#F8F6F0',
    themeBarBg: '#1D4638',
    themeBarText: '#FAF7F0',
    qCardBg: 'rgba(22, 66, 54, 0.92)',
    qCardText: '#FFFFFF',
    qNumBg: '#E6B85C',
    qNumText: '#11221C',
    accent: '#C49A45',
    defaultDim: 18
  },
  {
    id: 'sanctuary_ivory',
    label: '성전 아이보리',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'church_sanctuary',
    photoId: '1548625149-fc4a29cf7092',
    fallbackGrad: 'linear-gradient(155deg, #FBF9F5 0%, #F1ECE3 55%, #E7DFD1 100%)',
    overlayRgba: 'rgba(252, 250, 246, 0.82)',
    cardBg: 'rgba(255, 255, 255, 0.88)',
    cardBorder: 'rgba(30, 41, 59, 0.12)',
    titleColor: '#141B29',
    subColor: '#475569',
    badgeBg: '#18263D',
    badgeText: '#F8FAFC',
    themeBarBg: '#1E314D',
    themeBarText: '#FFFFFF',
    qCardBg: 'rgba(15, 118, 110, 0.92)',
    qCardText: '#FFFFFF',
    qNumBg: '#FDE68A',
    qNumText: '#141B29',
    accent: '#B4833E',
    defaultDim: 16
  },
  {
    id: 'dawn_cream',
    label: '새벽 여명 크림',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'dawn_sky',
    photoId: '1470252649378-9c29740c9fa8',
    fallbackGrad: 'linear-gradient(160deg, #FDF8F3 0%, #F5E6D8 55%, #EBD7C5 100%)',
    overlayRgba: 'rgba(253, 248, 242, 0.79)',
    cardBg: 'rgba(255, 255, 255, 0.86)',
    cardBorder: 'rgba(120, 53, 15, 0.14)',
    titleColor: '#291810',
    subColor: '#6B422C',
    badgeBg: '#4A2515',
    badgeText: '#FFF8F1',
    themeBarBg: '#6B341E',
    themeBarText: '#FFF8F1',
    qCardBg: 'rgba(74, 37, 21, 0.90)',
    qCardText: '#FFFDF9',
    qNumBg: '#FBBF24',
    qNumText: '#291810',
    accent: '#C26D2D',
    defaultDim: 16
  },
  {
    id: 'spring_petals',
    label: '봄빛 은혜 화이트',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'spring_petals',
    photoId: '1499002238440-d264edd596ec',
    fallbackGrad: 'linear-gradient(155deg, #FFF5F6 0%, #FCE8EC 55%, #F7DDE3 100%)',
    overlayRgba: 'rgba(255, 249, 250, 0.80)',
    cardBg: 'rgba(255, 255, 255, 0.88)',
    cardBorder: 'rgba(136, 19, 55, 0.12)',
    titleColor: '#3B0F1E',
    subColor: '#7A3048',
    badgeBg: '#6B1D37',
    badgeText: '#FFF5F7',
    themeBarBg: '#832544',
    themeBarText: '#FFFFFF',
    qCardBg: 'rgba(92, 26, 48, 0.90)',
    qCardText: '#FFFFFF',
    qNumBg: '#FDE68A',
    qNumText: '#3B0F1E',
    accent: '#BE123C',
    defaultDim: 14
  },

  // [B] 해성교회 4K 시네마틱 다크 글래스 스타일 (8종)
  {
    id: 'church_sanctuary',
    label: '교회 성전 빛 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'church_sanctuary',
    photoId: '1548625149-fc4a29cf7092',
    fallbackGrad: 'linear-gradient(160deg, #1E1712 0%, #120E0B 55%, #090706 100%)',
    overlayRgba: 'rgba(12, 9, 7, 0.56)',
    cardBg: 'rgba(20, 16, 13, 0.66)',
    cardBorder: 'rgba(252, 211, 77, 0.28)',
    titleColor: '#FFFDF7',
    subColor: '#FDE68A',
    badgeBg: 'rgba(251, 191, 36, 0.18)',
    badgeText: '#FDE68A',
    themeBarBg: 'rgba(251, 191, 36, 0.16)',
    themeBarText: '#FFFBEB',
    qCardBg: 'rgba(18, 14, 11, 0.74)',
    qCardText: '#FFFDF7',
    qNumBg: '#F59E0B',
    qNumText: '#120E0B',
    accent: '#FBBF24',
    defaultDim: 38
  },
  {
    id: 'grace_wave',
    label: '은혜의 파도 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'grace_wave',
    photoId: '1518837695005-2083093ee35b',
    fallbackGrad: 'linear-gradient(160deg, #041324 0%, #0A2E4D 50%, #040E1C 100%)',
    overlayRgba: 'rgba(6, 20, 38, 0.52)',
    cardBg: 'rgba(7, 24, 46, 0.64)',
    cardBorder: 'rgba(125, 211, 252, 0.28)',
    titleColor: '#F8FAFC',
    subColor: '#7DD3FC',
    badgeBg: 'rgba(56, 189, 248, 0.20)',
    badgeText: '#BAE6FD',
    themeBarBg: 'rgba(14, 116, 144, 0.55)',
    themeBarText: '#F0F9FF',
    qCardBg: 'rgba(8, 30, 56, 0.74)',
    qCardText: '#F8FAFC',
    qNumBg: '#38BDF8',
    qNumText: '#041324',
    accent: '#7DD3FC',
    defaultDim: 34
  },
  {
    id: 'cross_glow',
    label: '십자가 골드 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'cross_glow',
    photoId: '1438232992991-995b7058bbb3',
    fallbackGrad: 'radial-gradient(circle at 50% 35%, #342414 0%, #150F0A 58%, #070504 100%)',
    overlayRgba: 'rgba(16, 11, 6, 0.54)',
    cardBg: 'rgba(22, 16, 10, 0.68)',
    cardBorder: 'rgba(253, 224, 138, 0.28)',
    titleColor: '#FFFBEB',
    subColor: '#FCD34D',
    badgeBg: 'rgba(245, 158, 11, 0.22)',
    badgeText: '#FEF3C7',
    themeBarBg: 'rgba(146, 64, 14, 0.48)',
    themeBarText: '#FFFBEB',
    qCardBg: 'rgba(20, 14, 9, 0.76)',
    qCardText: '#FFFBEB',
    qNumBg: '#FBBF24',
    qNumText: '#170F07',
    accent: '#F59E0B',
    defaultDim: 36
  },
  {
    id: 'sunset_ocean',
    label: '노을빛 갈릴리 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'sunset_ocean',
    photoId: '1505144808419-1957a94ca61e',
    fallbackGrad: 'linear-gradient(165deg, #1E1324 0%, #4A2424 46%, #13111C 100%)',
    overlayRgba: 'rgba(24, 13, 18, 0.50)',
    cardBg: 'rgba(28, 16, 22, 0.64)',
    cardBorder: 'rgba(253, 186, 116, 0.28)',
    titleColor: '#FFF7ED',
    subColor: '#FDBA74',
    badgeBg: 'rgba(251, 146, 60, 0.22)',
    badgeText: '#FFEDD5',
    themeBarBg: 'rgba(154, 52, 18, 0.52)',
    themeBarText: '#FFF7ED',
    qCardBg: 'rgba(30, 17, 23, 0.74)',
    qCardText: '#FFF7ED',
    qNumBg: '#FB923C',
    qNumText: '#1E1015',
    accent: '#FDBA74',
    defaultDim: 34
  },
  {
    id: 'forest_sun',
    label: '숲속 햇살 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'forest_sun',
    photoId: '1448375240586-882707db888b',
    fallbackGrad: 'linear-gradient(155deg, #092117 0%, #143F2C 48%, #081812 100%)',
    overlayRgba: 'rgba(8, 24, 17, 0.54)',
    cardBg: 'rgba(10, 30, 22, 0.68)',
    cardBorder: 'rgba(167, 243, 208, 0.25)',
    titleColor: '#F0FDF4',
    subColor: '#A7F3D0',
    badgeBg: 'rgba(16, 185, 129, 0.22)',
    badgeText: '#D1FAE5',
    themeBarBg: 'rgba(6, 95, 70, 0.62)',
    themeBarText: '#ECFDF5',
    qCardBg: 'rgba(10, 32, 23, 0.76)',
    qCardText: '#F0FDF4',
    qNumBg: '#34D399',
    qNumText: '#062016',
    accent: '#6EE7B7',
    defaultDim: 36
  },
  {
    id: 'mountain_glory',
    label: '시내산 영광 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'mountain_glory',
    photoId: '1464822759023-fed622ff2c3b',
    fallbackGrad: 'linear-gradient(165deg, #0D1726 0%, #1E2E42 50%, #0A1019 100%)',
    overlayRgba: 'rgba(11, 18, 30, 0.54)',
    cardBg: 'rgba(15, 24, 38, 0.68)',
    cardBorder: 'rgba(226, 232, 240, 0.24)',
    titleColor: '#F8FAFC',
    subColor: '#CBD5E1',
    badgeBg: 'rgba(148, 163, 184, 0.24)',
    badgeText: '#F1F5F9',
    themeBarBg: 'rgba(30, 58, 95, 0.68)',
    themeBarText: '#F8FAFC',
    qCardBg: 'rgba(15, 24, 38, 0.78)',
    qCardText: '#F8FAFC',
    qNumBg: '#93C5FD',
    qNumText: '#0D1726',
    accent: '#93C5FD',
    defaultDim: 38
  },
  {
    id: 'olive_garden',
    label: '겟세마네 숲 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'olive_garden',
    photoId: '1511497584788-876760111969',
    fallbackGrad: 'linear-gradient(160deg, #0B1914 0%, #152D24 50%, #08120F 100%)',
    overlayRgba: 'rgba(8, 18, 14, 0.56)',
    cardBg: 'rgba(12, 26, 21, 0.70)',
    cardBorder: 'rgba(110, 231, 183, 0.24)',
    titleColor: '#ECFDF5',
    subColor: '#6EE7B7',
    badgeBg: 'rgba(16, 185, 129, 0.20)',
    badgeText: '#A7F3D0',
    themeBarBg: 'rgba(17, 94, 89, 0.64)',
    themeBarText: '#F0FDFA',
    qCardBg: 'rgba(12, 28, 22, 0.78)',
    qCardText: '#ECFDF5',
    qNumBg: '#5EEAD4',
    qNumText: '#081C15',
    accent: '#5EEAD4',
    defaultDim: 38
  },
  {
    id: 'warm_candle',
    label: '기도의 촛불 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'warm_candle',
    photoId: '1567696911980-2eed69a46042',
    fallbackGrad: 'radial-gradient(circle at 50% 78%, #4F1A0B 0%, #1B0905 58%, #090302 100%)',
    overlayRgba: 'rgba(20, 8, 4, 0.54)',
    cardBg: 'rgba(26, 12, 7, 0.70)',
    cardBorder: 'rgba(253, 186, 116, 0.28)',
    titleColor: '#FFF7ED',
    subColor: '#FDBA74',
    badgeBg: 'rgba(234, 88, 12, 0.24)',
    badgeText: '#FED7AA',
    themeBarBg: 'rgba(154, 52, 18, 0.54)',
    themeBarText: '#FFF7ED',
    qCardBg: 'rgba(28, 12, 7, 0.78)',
    qCardText: '#FFF7ED',
    qNumBg: '#FDBA74',
    qNumText: '#1C0904',
    accent: '#FB923C',
    defaultDim: 36
  }
];

const ASPECT_OPTIONS = [
  { id: '4:5', label: '4:5 카톡·인스타', cssRatio: '4 / 5', maxW: 'max-w-[540px]', w: 1200, h: 1500 },
  { id: '16:9', label: '16:9 예배·화면', cssRatio: '16 / 9', maxW: 'max-w-[820px]', w: 1920, h: 1080 },
  { id: '1:1', label: '1:1 정방형', cssRatio: '1 / 1', maxW: 'max-w-[600px]', w: 1400, h: 1400 }
];

// 날짜 포맷 & 예배 유형 자동 매핑 (목업 문자열 0%)
function formatPosterDateInfo(dateStr) {
  const clean = String(dateStr || '').trim();
  const m = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) {
    const now = new Date();
    const mm = now.getMonth() + 1;
    const dd = now.getDate();
    return {
      shortDate: `${mm}/${dd}`,
      fullDate: `${now.getFullYear()}. ${String(mm).padStart(2, '0')}. ${String(dd).padStart(2, '0')}`,
      dayName: ['일', '월', '화', '수', '목', '금', '토'][now.getDay()],
      defaultServiceLabel: now.getDay() === 0 ? '주일설교 적용질문' : '예배설교 적용질문'
    };
  }
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  const dow = dt.getDay();
  const dayName = ['주일', '월', '화', '수', '목', '금', '토'][dow];
  const defaultServiceLabel =
    dow === 0
      ? '주일설교 적용질문'
      : dow === 3
      ? '수요예배 적용질문'
      : dow === 5
      ? '금요기도회 적용질문'
      : '예배설교 적용질문';

  return {
    shortDate: `${mo}/${d}`,
    fullDate: `${y}. ${String(mo).padStart(2, '0')}. ${String(d).padStart(2, '0')} (${dayName})`,
    dayName,
    defaultServiceLabel
  };
}

// 줄바꿈 일괄 붙여넣기 파서 (앞번호 1. / Q1. / • 자동 정리)
function parseBulkQuestions(raw) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:Q?\d+[.)\]:-]\s*|[•·-]\s*)/i, '').trim())
    .filter(Boolean);
}

// 로컬 4K /worship_bg/ 매니페스트 캐시 (해성교회와 동일 자산 공유)
let cachedManifestPromise = null;
function loadWorshipBgManifest() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (!cachedManifestPromise) {
    cachedManifestPromise = fetch('/worship_bg/manifest.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return cachedManifestPromise;
}

// =====================================================================
// 2. 네이티브 HTML5 Canvas 고해상도 PNG 포스터 렌더러 (외부 라이브러리 0개)
// =====================================================================
function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapKoreanLines(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines = [];
  paragraphs.forEach((para) => {
    const trimmed = para.trim();
    if (!trimmed) return;
    let cur = '';
    for (let i = 0; i < trimmed.length; i++) {
      const ch = trimmed[i];
      const test = cur + ch;
      if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
        lines.push(cur.trim());
        cur = ch === ' ' ? '' : ch;
      } else {
        cur = test;
      }
    }
    if (cur.trim()) lines.push(cur.trim());
  });
  return lines;
}

async function renderPosterToPngDataUrl({
  width,
  height,
  theme,
  bgSrc,
  bgDim,
  bgBlur,
  dateBadge,
  fullDate,
  churchName,
  reference,
  title,
  preacher,
  themeLine,
  questions,
  footerNotes
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 미지원');

  const isWide = width > height;
  const padX = Math.round(width * (isWide ? 0.065 : 0.075));
  const padY = Math.round(height * (isWide ? 0.075 : 0.06));
  const innerW = width - padX * 2;

  // 1) 베이스 그라디언트 배경
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  if (theme.isLight) {
    baseGrad.addColorStop(0, '#FAF8F3');
    baseGrad.addColorStop(1, '#E9E2D4');
  } else {
    baseGrad.addColorStop(0, '#0F172A');
    baseGrad.addColorStop(1, '#090D16');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2) 4K 실사 / 업로드 배경 이미지 cover-fit
  if (bgSrc) {
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = bgSrc;
      });
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.max(width / iw, height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.save();
      if (bgBlur > 0) ctx.filter = `blur(${Math.round(bgBlur * 1.4)}px)`;
      ctx.drawImage(img, (width - dw) * 0.5, (height - dh) * 0.5, dw, dh);
      ctx.restore();
    } catch (_) {}
  }

  // 3) 에디토리얼 틴트 + Dim 오버레이
  ctx.fillStyle = theme.overlayRgba;
  ctx.fillRect(0, 0, width, height);
  if (bgDim > 0) {
    ctx.fillStyle = theme.isLight
      ? `rgba(255, 253, 248, ${Math.min(0.75, bgDim / 120)})`
      : `rgba(4, 7, 14, ${Math.min(0.8, bgDim / 100)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 4) 미세 에디토리얼 프레임 라인
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(20, 35, 30, 0.14)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, padX * 0.45, padY * 0.45, width - padX * 0.9, height - padY * 0.9, 28);
  ctx.stroke();
  ctx.restore();

  const serifFont = "'Noto Serif KR', 'Gowun Batang', 'Malgun Gothic', serif";
  const sansFont = "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

  let cursorY = padY;

  // 5) 상단 배지 + 교회명/날짜
  ctx.font = `700 ${isWide ? 24 : 26}px ${sansFont}`;
  const badgeText = dateBadge || fullDate;
  const badgeTextW = ctx.measureText(badgeText).width;
  const badgeH = isWide ? 48 : 52;
  const badgeW = badgeTextW + 48;
  drawRoundedRect(ctx, padX, cursorY, badgeW, badgeH, 999);
  ctx.fillStyle = theme.badgeBg;
  ctx.fill();
  ctx.fillStyle = theme.badgeText;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, padX + 24, cursorY + badgeH / 2 + 1);

  if (churchName) {
    ctx.font = `700 ${isWide ? 22 : 24}px ${sansFont}`;
    ctx.fillStyle = theme.subColor;
    ctx.textAlign = 'right';
    ctx.fillText(churchName, width - padX, cursorY + badgeH / 2 + 1);
    ctx.textAlign = 'left';
  }
  cursorY += badgeH + (isWide ? 24 : 34);

  // 6) 본문 성경 & 설교자
  const metaParts = [reference, preacher ? `${preacher}` : ''].filter(Boolean);
  if (metaParts.length > 0) {
    ctx.font = `700 ${isWide ? 26 : 30}px ${sansFont}`;
    ctx.fillStyle = theme.subColor;
    ctx.textBaseline = 'top';
    ctx.fillText(metaParts.join('  ·  '), padX, cursorY);
    cursorY += isWide ? 40 : 48;
  }

  // 7) 설교 제목
  if (title) {
    const titleSize = isWide ? 48 : 56;
    ctx.font = `900 ${titleSize}px ${serifFont}`;
    ctx.fillStyle = theme.titleColor;
    ctx.textBaseline = 'top';
    const titleLines = wrapKoreanLines(ctx, title, innerW);
    titleLines.forEach((ln) => {
      ctx.fillText(ln, padX, cursorY);
      cursorY += titleSize * 1.28;
    });
    // 골드 포인트 언더라인
    ctx.fillStyle = theme.accent;
    ctx.fillRect(padX, cursorY + 4, 88, 5);
    cursorY += isWide ? 26 : 36;
  }

  // 8) 주제 / 핵심 한 문장 배너 (입력된 경우에만 렌더링)
  if (themeLine) {
    ctx.font = `700 ${isWide ? 26 : 29}px ${sansFont}`;
    const themeLines = wrapKoreanLines(ctx, themeLine, innerW - 56);
    const barH = Math.max(66, themeLines.length * (isWide ? 36 : 42) + 32);
    drawRoundedRect(ctx, padX, cursorY, innerW, barH, 18);
    ctx.fillStyle = theme.themeBarBg;
    ctx.fill();
    ctx.fillStyle = theme.themeBarText;
    ctx.textBaseline = 'top';
    themeLines.forEach((ln, idx) => {
      ctx.fillText(ln, padX + 28, cursorY + 18 + idx * (isWide ? 36 : 42));
    });
    cursorY += barH + (isWide ? 22 : 30);
  }

  // 9) 적용질문 라벨 & 질문 카드
  const cleanQuestions = (questions || []).map((q) => String(q || '').trim()).filter(Boolean);
  if (cleanQuestions.length > 0) {
    ctx.font = `800 ${isWide ? 20 : 22}px ${sansFont}`;
    const qTagW = ctx.measureText('적용질문').width + 32;
    drawRoundedRect(ctx, padX, cursorY, qTagW, 38, 999);
    ctx.fillStyle = theme.badgeBg;
    ctx.fill();
    ctx.fillStyle = theme.badgeText;
    ctx.textBaseline = 'middle';
    ctx.fillText('적용질문', padX + 16, cursorY + 20);
    cursorY += 54;

    const qFontSize = cleanQuestions.length >= 4 ? (isWide ? 23 : 26) : (isWide ? 27 : 31);
    const qLineH = qFontSize * 1.44;
    ctx.font = `700 ${qFontSize}px ${sansFont}`;

    cleanQuestions.forEach((q, idx) => {
      const qLines = wrapKoreanLines(ctx, q, innerW - 110);
      const boxH = Math.max(76, qLines.length * qLineH + 34);
      if (cursorY + boxH > height - padY - 30) return;

      drawRoundedRect(ctx, padX, cursorY, innerW, boxH, 20);
      ctx.fillStyle = theme.qCardBg;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 번호 배지
      const numSize = isWide ? 38 : 44;
      drawRoundedRect(ctx, padX + 22, cursorY + 18, numSize, numSize, 12);
      ctx.fillStyle = theme.qNumBg;
      ctx.fill();
      ctx.fillStyle = theme.qNumText;
      ctx.font = `900 ${isWide ? 22 : 25}px ${sansFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${idx + 1}`, padX + 22 + numSize / 2, cursorY + 18 + numSize / 2 + 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.qCardText;
      ctx.font = `700 ${qFontSize}px ${sansFont}`;
      qLines.forEach((ln, li) => {
        ctx.fillText(ln, padX + 22 + numSize + 20, cursorY + 20 + li * qLineH);
      });

      cursorY += boxH + (isWide ? 14 : 20);
    });
  }

  // 10) 하단 실천·목장 안내 (직접 입력한 경우에만 표시)
  const cleanFooter = (footerNotes || []).map((f) => String(f || '').trim()).filter(Boolean);
  if (cleanFooter.length > 0 && cursorY < height - padY - 60) {
    ctx.font = `600 ${isWide ? 21 : 24}px ${sansFont}`;
    const fLines = [];
    cleanFooter.forEach((item) => {
      wrapKoreanLines(ctx, `• ${item}`, innerW - 56).forEach((ln) => fLines.push(ln));
    });
    const fLineH = isWide ? 31 : 36;
    const fBoxH = Math.min(height - padY - cursorY - 24, fLines.length * fLineH + 34);
    if (fBoxH > 54) {
      drawRoundedRect(ctx, padX, cursorY + 6, innerW, fBoxH, 18);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = theme.titleColor;
      ctx.textBaseline = 'top';
      fLines.forEach((ln, li) => {
        const yPos = cursorY + 24 + li * fLineH;
        if (yPos + fLineH <= cursorY + 6 + fBoxH) {
          ctx.fillText(ln, padX + 28, yPos);
        }
      });
    }
  }

  // 11) 최하단 미세 날짜 워터마크
  ctx.font = `600 ${isWide ? 18 : 20}px ${sansFont}`;
  ctx.fillStyle = theme.subColor;
  ctx.globalAlpha = 0.72;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(fullDate, width - padX, height - padY * 0.55);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/png');
}

// =====================================================================
// 3. 메인 컴포넌트: SermonApplicationPoster (Zero-Mock · 실시간 자동 동기화 · 4K 배경)
// =====================================================================
export default function SermonApplicationPoster({
  isOpen,
  onClose,
  date,
  safeDay = {},
  updateDay,
  globalSharedQt = {},
  handleUpdateSharedQt,
  onShareToGtcGram,
  authUser,
  isDarkMode = false
}) {
  const dateInfo = useMemo(() => formatPosterDateInfo(date), [date]);
  const sharedDay = globalSharedQt?.[date] || {};
  const sharedSermonData = sharedDay.sermonData || {};
  const sharedPoster = sharedDay.sermonPoster || {};

  // 예배노트(safeDay) 최우선 + 전체 공유 데이터(sharedPoster / sharedSermonData) 자동 매핑 — 목업 0%!
  const buildSyncedState = useCallback(() => {
    const localQuestions = Array.isArray(safeDay.applyQuestions)
      ? safeDay.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
      : [];
    const sharedQuestions = Array.isArray(sharedPoster.questions)
      ? sharedPoster.questions.map((q) => String(q || '').trim()).filter(Boolean)
      : Array.isArray(sharedSermonData.applyQuestions)
      ? sharedSermonData.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
      : [];

    const resolvedQuestions = localQuestions.length > 0 ? localQuestions : sharedQuestions;
    const resolvedTitle =
      String(safeDay.sermonTitle || '').trim() ||
      String(sharedPoster.title || '').trim() ||
      String(sharedSermonData.title || '').trim();
    const resolvedRef =
      String(safeDay.sermonReference || '').trim() ||
      String(sharedPoster.reference || '').trim() ||
      String(sharedSermonData.reference || '').trim();
    const resolvedPreacher =
      String(safeDay.sermonPreacher || '').trim() ||
      String(sharedPoster.preacher || '').trim() ||
      String(sharedSermonData.preacher || '').trim();
    const resolvedTheme =
      String(safeDay.sermonConviction || '').trim() ||
      String(safeDay.sermonPoint1 || '').trim() ||
      String(sharedPoster.theme || '').trim() ||
      String(sharedSermonData.conviction || '').trim();
    const resolvedFooter = Array.isArray(sharedPoster.footerNotes)
      ? sharedPoster.footerNotes.map((x) => String(x || '').trim()).filter(Boolean)
      : Array.isArray(safeDay.posterFooterNotes)
      ? safeDay.posterFooterNotes.map((x) => String(x || '').trim()).filter(Boolean)
      : [];

    return {
      serviceLabel: String(sharedPoster.serviceLabel || safeDay.posterServiceLabel || dateInfo.defaultServiceLabel).trim(),
      churchName: String(sharedPoster.churchName || safeDay.posterChurchName || '좋은나무교회').trim(),
      title: resolvedTitle,
      reference: resolvedRef,
      preacher: resolvedPreacher,
      theme: resolvedTheme,
      questions: resolvedQuestions,
      footerNotes: resolvedFooter,
      themeId: sharedPoster.themeId || safeDay.posterThemeId || 'church_sanctuary',
      aspectId: sharedPoster.aspectId || safeDay.posterAspectId || '4:5',
      customBgImage: sharedPoster.customBgImage || safeDay.posterCustomBgImage || '',
      bgDim: typeof sharedPoster.bgDim === 'number' ? sharedPoster.bgDim : typeof safeDay.posterBgDim === 'number' ? safeDay.posterBgDim : null,
      bgBlur: typeof sharedPoster.bgBlur === 'number' ? sharedPoster.bgBlur : typeof safeDay.posterBgBlur === 'number' ? safeDay.posterBgBlur : 0
    };
  }, [safeDay, sharedPoster, sharedSermonData, dateInfo.defaultServiceLabel]);

  const [draft, setDraft] = useState(buildSyncedState);
  const [isEditing, setIsEditing] = useState(false);
  const [editTab, setEditTab] = useState('content'); // 'content' | 'design'
  const [bulkInput, setBulkInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [localManifest, setLocalManifest] = useState(null);
  const [imgFallbackMap, setImgFallbackMap] = useState({});

  const stageRef = useRef(null);
  const bgUploadRef = useRef(null);

  const notify = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
  }, []);

  // 모달 열릴 때 & 예배노트/공유데이터가 바뀔 때 실시간 자동 동기화!
  useEffect(() => {
    if (!isOpen) return;
    setDraft(buildSyncedState());
  }, [isOpen, buildSyncedState]);

  useEffect(() => {
    if (!isOpen) return;
    loadWorshipBgManifest().then((m) => { if (m) setLocalManifest(m); });
  }, [isOpen]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activeTheme = useMemo(
    () => POSTER_THEMES.find((t) => t.id === draft.themeId) || POSTER_THEMES[0],
    [draft.themeId]
  );

  const activeAspect = useMemo(
    () => ASPECT_OPTIONS.find((a) => a.id === draft.aspectId) || ASPECT_OPTIONS[0],
    [draft.aspectId]
  );

  const effectiveDim = draft.bgDim !== null && draft.bgDim !== undefined ? draft.bgDim : activeTheme.defaultDim;

  // 4K 배경 URL 결정: 1) 직접 업로드 이미지 -> 2) 로컬 /worship_bg/{id}.jpg -> 3) 검증된 4K Unsplash CDN
  const resolvedBgUrl = useMemo(() => {
    if (draft.customBgImage) return draft.customBgImage;
    const localId = activeTheme.localBgId;
    const hasLocal = Boolean(localId && localManifest?.items?.[localId]?.image && !imgFallbackMap[localId]);
    if (hasLocal) return `/worship_bg/${localManifest.items[localId].image}`;
    return activeTheme.photoId ? unsplash4k(activeTheme.photoId, 2000, 86) : '';
  }, [draft.customBgImage, activeTheme, localManifest, imgFallbackMap]);

  // 포스터에서 수정하면 즉시 예배노트(Sermon.js)에도 실시간 양방향 동기화!
  const patchDraftAndSyncLocal = useCallback(
    (patch) => {
      setDraft((prev) => {
        const next = { ...prev, ...patch };
        if (typeof updateDay === 'function') {
          const dayPatch = {};
          if ('title' in patch) dayPatch.sermonTitle = next.title;
          if ('reference' in patch) dayPatch.sermonReference = next.reference;
          if ('preacher' in patch) dayPatch.sermonPreacher = next.preacher;
          if ('theme' in patch) dayPatch.sermonConviction = next.theme;
          if ('questions' in patch) dayPatch.applyQuestions = next.questions.length > 0 ? next.questions : [''];
          if ('footerNotes' in patch) dayPatch.posterFooterNotes = next.footerNotes;
          if ('serviceLabel' in patch) dayPatch.posterServiceLabel = next.serviceLabel;
          if ('churchName' in patch) dayPatch.posterChurchName = next.churchName;
          if ('themeId' in patch) dayPatch.posterThemeId = next.themeId;
          if ('aspectId' in patch) dayPatch.posterAspectId = next.aspectId;
          if ('customBgImage' in patch) dayPatch.posterCustomBgImage = next.customBgImage;
          if ('bgDim' in patch) dayPatch.posterBgDim = next.bgDim;
          if ('bgBlur' in patch) dayPatch.posterBgBlur = next.bgBlur;
          if (Object.keys(dayPatch).length > 0) updateDay(dayPatch);
        }
        return next;
      });
    },
    [updateDay]
  );

  // 전 교인 실시간 공유 등록 (Supabase shared_qt -> 모든 성도 예배노트 & 포스터 자동 동기화!)
  const handlePublishToChurch = () => {
    const cleanQuestions = draft.questions.map((q) => String(q || '').trim()).filter(Boolean);
    const cleanFooter = draft.footerNotes.map((f) => String(f || '').trim()).filter(Boolean);

    const posterPayload = {
      date,
      serviceLabel: draft.serviceLabel || dateInfo.defaultServiceLabel,
      churchName: draft.churchName || '좋은나무교회',
      title: draft.title.trim(),
      reference: draft.reference.trim(),
      preacher: draft.preacher.trim(),
      theme: draft.theme.trim(),
      questions: cleanQuestions,
      footerNotes: cleanFooter,
      themeId: draft.themeId,
      aspectId: draft.aspectId,
      customBgImage: draft.customBgImage && draft.customBgImage.length < 350000 ? draft.customBgImage : '',
      bgDim: effectiveDim,
      bgBlur: draft.bgBlur || 0,
      updatedAt: new Date().toISOString(),
      updatedBy: authUser?.name || '관리자'
    };

    if (typeof updateDay === 'function') {
      updateDay({
        sermonTitle: posterPayload.title,
        sermonReference: posterPayload.reference,
        sermonPreacher: posterPayload.preacher,
        sermonConviction: posterPayload.theme,
        applyQuestions: cleanQuestions.length > 0 ? cleanQuestions : [''],
        posterFooterNotes: cleanFooter,
        posterThemeId: posterPayload.themeId,
        posterAspectId: posterPayload.aspectId,
        posterBgDim: posterPayload.bgDim,
        posterBgBlur: posterPayload.bgBlur
      });
    }

    if (typeof handleUpdateSharedQt === 'function') {
      handleUpdateSharedQt(date, 'sermonPoster', posterPayload);
      handleUpdateSharedQt(date, 'sermonData', {
        ...sharedSermonData,
        title: posterPayload.title || sharedSermonData.title || '',
        reference: posterPayload.reference || sharedSermonData.reference || '',
        preacher: posterPayload.preacher || sharedSermonData.preacher || '',
        conviction: posterPayload.theme || sharedSermonData.conviction || '',
        applyQuestions: cleanQuestions
      });
      notify('전 교인 예배노트와 적용질문 포스터에 실시간 동기화되었습니다.');
    } else {
      notify('내 예배노트에 저장되었습니다.');
    }
  };

  // 커스텀 배경 이미지 업로드 (리사이즈 압축 -> 공유 용량 안전)
  const handleUploadCustomBg = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(im.width || 1, im.height || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(100, Math.round(im.width * scale));
        c.height = Math.max(100, Math.round(im.height * scale));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const compressed = c.toDataURL('image/jpeg', 0.84);
        patchDraftAndSyncLocal({ customBgImage: compressed });
        notify('커스텀 고화질 배경 사진이 적용되었습니다.');
      };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      const dataUrl = await renderPosterToPngDataUrl({
        width: activeAspect.w,
        height: activeAspect.h,
        theme: activeTheme,
        bgSrc: resolvedBgUrl,
        bgDim: effectiveDim,
        bgBlur: draft.bgBlur || 0,
        dateBadge: `(${dateInfo.shortDate}) ${draft.serviceLabel || dateInfo.defaultServiceLabel}`,
        fullDate: dateInfo.fullDate,
        churchName: draft.churchName,
        reference: draft.reference,
        title: draft.title,
        preacher: draft.preacher,
        themeLine: draft.theme,
        questions: draft.questions,
        footerNotes: draft.footerNotes
      });
      const a = document.createElement('a');
      const safeName = (draft.title || `적용질문_${date}`).replace(/[^\w가-힣\s-]/g, '').trim();
      a.href = dataUrl;
      a.download = `${safeName || '적용질문포스터'}_${date}.png`;
      a.click();
      notify('고해상도 PNG 포스터가 저장되었습니다.');
    } catch (_) {
      notify('PNG 생성 중 오류가 발생했습니다.');
    } finally {
      setExportingPng(false);
    }
  };

  const handleSharePosterToGtcGram = async () => {
    if (typeof onShareToGtcGram !== 'function') return;
    setExportingPng(true);
    try {
      const dataUrl = await renderPosterToPngDataUrl({
        width: activeAspect.w,
        height: activeAspect.h,
        theme: activeTheme,
        bgSrc: resolvedBgUrl,
        bgDim: effectiveDim,
        bgBlur: draft.bgBlur || 0,
        dateBadge: `(${dateInfo.shortDate}) ${draft.serviceLabel || dateInfo.defaultServiceLabel}`,
        fullDate: dateInfo.fullDate,
        churchName: draft.churchName,
        reference: draft.reference,
        title: draft.title,
        preacher: draft.preacher,
        themeLine: draft.theme,
        questions: draft.questions,
        footerNotes: draft.footerNotes
      });
      onShareToGtcGram(dataUrl, draft.title || `${dateInfo.shortDate} 설교 적용질문`);
    } catch (_) {
      onShareToGtcGram(null, draft.title || `${dateInfo.shortDate} 설교 적용질문`);
    } finally {
      setExportingPng(false);
    }
  };

  const handleCopyKakaoText = async () => {
    const cleanQ = draft.questions.map((q) => q.trim()).filter(Boolean);
    const cleanF = draft.footerNotes.map((f) => f.trim()).filter(Boolean);
    const lines = [
      `[${draft.churchName || '좋은나무교회'} · ${dateInfo.fullDate}]`,
      `(${dateInfo.shortDate}) ${draft.serviceLabel || dateInfo.defaultServiceLabel}`,
      draft.reference ? `본문: ${draft.reference}${draft.preacher ? ` (${draft.preacher})` : ''}` : '',
      draft.title ? `제목: ${draft.title}` : '',
      draft.theme ? `주제: ${draft.theme}` : '',
      '',
      ...(cleanQ.length > 0 ? ['[적용질문]', ...cleanQ.map((q, i) => `${i + 1}. ${q}`)] : []),
      ...(cleanF.length > 0 ? ['', ...cleanF.map((f) => `• ${f}`)] : [])
    ].filter((ln, idx, arr) => ln !== '' || (idx > 0 && arr[idx - 1] !== ''));

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      notify('카톡·목장방 공유용 텍스트가 복사되었습니다.');
    } catch (_) {
      notify('클립보드 복사를 지원하지 않는 환경입니다.');
    }
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  if (!isOpen) return null;

  const cleanQuestions = draft.questions.map((q) => String(q || '').trim()).filter(Boolean);
  const cleanFooter = draft.footerNotes.map((f) => String(f || '').trim()).filter(Boolean);
  const hasAnyRealData = Boolean(draft.title || draft.reference || draft.theme || cleanQuestions.length > 0);
  const isSharedSynced = Boolean(sharedPoster?.updatedAt);

  const panelBg = isDarkMode ? 'bg-[#12151C] text-slate-100 border-white/10' : 'bg-white text-slate-900 border-slate-200';
  const subBg = isDarkMode ? 'bg-[#1A1F2B] border-white/10 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900';
  const inputCls = isDarkMode
    ? 'w-full px-3 py-2 rounded-lg text-[13px] bg-[#0D1017] border border-white/15 text-white placeholder:text-slate-500 outline-none focus:border-emerald-400'
    : 'w-full px-3 py-2 rounded-lg text-[13px] bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600';

  return (
    <div
      className="fixed inset-0 z-[999999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
      onClick={onClose}
    >
      <input ref={bgUploadRef} type="file" accept="image/*" onChange={handleUploadCustomBg} className="hidden" />

      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[1160px] max-h-[94dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelBg}`}
      >
        {/* 상단 헤더 툴바 */}
        <header className={`shrink-0 px-3.5 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'bg-[#0F1218] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-[14.5px] sm:text-[15.5px] font-black tracking-tight truncate">
              주일설교 적용질문 포스터
            </h2>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              {isSharedSynced ? '예배노트 · 전체공유 실시간 연동' : '예배노트 실시간 연동'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setDraft(buildSyncedState());
                notify('예배노트 최신 입력 내용으로 동기화했습니다.');
              }}
              className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
              title="예배노트 최신 입력 다시 가져오기"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">동기화</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className={`h-8 px-3 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                isEditing ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500' : subBg
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditing ? '편집 닫기' : '포스터 편집 · 배경'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyKakaoText}
              className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden md:inline">카톡 복사</span>
            </button>

            <button
              type="button"
              disabled={exportingPng}
              onClick={handleDownloadPng}
              className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${subBg}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{exportingPng ? '저장중...' : 'PNG 저장'}</span>
            </button>

            {typeof onShareToGtcGram === 'function' && (
              <button
                type="button"
                disabled={exportingPng}
                onClick={handleSharePosterToGtcGram}
                className="h-8 px-2.5 rounded-lg text-[11.5px] font-bold bg-rose-600 hover:bg-rose-500 text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">GTC GRAM</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="h-8 px-2.5 rounded-lg text-[11.5px] font-bold bg-[#0F172A] hover:bg-slate-800 text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? '축소' : '풀스크린'}</span>
            </button>

            <button
              type="button"
              onClick={handlePublishToChurch}
              className="h-8 px-3 rounded-lg text-[11.5px] font-black bg-teal-600 hover:bg-teal-500 text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>전체 공유 등록</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${subBg}`}
              aria-label="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 토스트 알림 */}
        {toastMsg && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 text-white text-[12px] font-bold shadow-xl flex items-center gap-1.5 whitespace-nowrap">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* 본문: 좌측 고퀄리티 포스터 캔버스 + 우측 실시간 편집·배경 패널 */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* [좌측] 실시간 4K 포스터 프리뷰 스테이지 */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-center gap-3 ${
              isDarkMode ? 'bg-[#090B10]' : 'bg-[#EEF1F5]'
            }`}
          >
            {/* 빠른 배경 스위처 바 (편집 안 열어도 바로 4K 배경 전환!) */}
            {!isFullscreen && (
              <div className="w-full max-w-[780px] flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
                <span className={`text-[10.5px] font-bold shrink-0 px-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  4K 배경
                </span>
                {POSTER_THEMES.map((th) => {
                  const sel = !draft.customBgImage && draft.themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => patchDraftAndSyncLocal({ themeId: th.id, customBgImage: '', bgDim: th.defaultDim })}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                        sel
                          ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                          : isDarkMode
                          ? 'bg-[#171B24] border-white/10 text-slate-300 hover:border-emerald-400'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-teal-500'
                      }`}
                    >
                      {th.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => bgUploadRef.current?.click()}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                    draft.customBgImage
                      ? 'bg-amber-500 text-black border-amber-500'
                      : isDarkMode
                      ? 'bg-[#171B24] border-white/15 text-amber-300'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  <Upload className="w-3 h-3" /> 내 사진
                </button>
              </div>
            )}

            {/* 실제 포스터 카드 */}
            <div
              style={{
                aspectRatio: isFullscreen ? undefined : activeAspect.cssRatio,
                background: activeTheme.fallbackGrad
              }}
              className={`relative w-full ${
                isFullscreen ? 'max-w-[960px] min-h-[82vh]' : activeAspect.maxW
              } rounded-[24px] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.28)] border ${
                activeTheme.isLight ? 'border-black/10' : 'border-white/15'
              } flex flex-col justify-between`}
            >
              {/* LAYER 1: 4K 실사 / 커스텀 배경 이미지 */}
              {resolvedBgUrl && (
                <img
                  src={resolvedBgUrl}
                  alt={activeTheme.label}
                  crossOrigin="anonymous"
                  onError={() => {
                    if (activeTheme.localBgId && !imgFallbackMap[activeTheme.localBgId]) {
                      setImgFallbackMap((prev) => ({ ...prev, [activeTheme.localBgId]: true }));
                    }
                  }}
                  style={{
                    filter: draft.bgBlur > 0 ? `blur(${draft.bgBlur}px)` : undefined,
                    transform: draft.bgBlur > 0 ? 'scale(1.06)' : 'scale(1.01)'
                  }}
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                />
              )}

              {/* LAYER 2: 에디토리얼 광학 오버레이 & 비네팅 */}
              <div
                style={{ backgroundColor: activeTheme.overlayRgba }}
                className="absolute inset-0 pointer-events-none"
              />
              {effectiveDim > 0 && (
                <div
                  style={{
                    backgroundColor: activeTheme.isLight
                      ? `rgba(255, 253, 248, ${Math.min(0.75, effectiveDim / 120)})`
                      : `rgba(4, 7, 14, ${Math.min(0.8, effectiveDim / 100)})`
                  }}
                  className="absolute inset-0 pointer-events-none"
                />
              )}
              {!activeTheme.isLight && (
                <div
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 20%, rgba(255,255,255,0.08) 0%, transparent 55%, rgba(0,0,0,0.45) 100%)'
                  }}
                  className="absolute inset-0 pointer-events-none"
                />
              )}

              {/* 미세 골드/에디토리얼 안쪽 테두리 */}
              <div
                style={{
                  borderColor: activeTheme.isLight ? 'rgba(20, 35, 30, 0.14)' : 'rgba(255, 255, 255, 0.16)'
                }}
                className="absolute inset-3 sm:inset-4 rounded-[18px] border pointer-events-none"
              />

              {/* LAYER 3: 포스터 콘텐츠 (목업 텍스트 0% — 실제 입력 데이터만 렌더링!) */}
              <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-9 gap-4">
                {/* 상단: 날짜·예배 배지 + 교회명 + 본문 + 설교제목 + 주제 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      style={{ backgroundColor: activeTheme.badgeBg, color: activeTheme.badgeText }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] sm:text-[13px] font-black tracking-tight shadow-sm backdrop-blur-md"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>({dateInfo.shortDate}) {draft.serviceLabel || dateInfo.defaultServiceLabel}</span>
                    </span>
                    {draft.churchName && (
                      <span
                        style={{ color: activeTheme.subColor }}
                        className="text-[11.5px] sm:text-[12.5px] font-bold tracking-wider uppercase opacity-90"
                      >
                        {draft.churchName}
                      </span>
                    )}
                  </div>

                  {/* 본문 성경 & 설교자 (실제 입력 시에만 표시) */}
                  {(draft.reference || draft.preacher) && (
                    <div
                      style={{ color: activeTheme.subColor }}
                      className="flex items-center gap-2 flex-wrap text-[13px] sm:text-[14.5px] font-bold"
                    >
                      {draft.reference && <span>{draft.reference}</span>}
                      {draft.reference && draft.preacher && <span className="opacity-50">·</span>}
                      {draft.preacher && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5 opacity-75" />
                          {draft.preacher}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 설교 제목 */}
                  {draft.title && (
                    <div className="space-y-2">
                      <h1
                        style={{
                          color: activeTheme.titleColor,
                          fontFamily: "'Noto Serif KR', 'Gowun Batang', Georgia, serif"
                        }}
                        className="text-[22px] sm:text-[30px] font-black leading-[1.28] tracking-tight break-keep"
                      >
                        {draft.title}
                      </h1>
                      <div style={{ backgroundColor: activeTheme.accent }} className="w-12 h-[3px] rounded-full opacity-90" />
                    </div>
                  )}

                  {/* 주제 / 핵심 한 문장 배너 (실제 입력 시에만 표시) */}
                  {draft.theme && (
                    <div
                      style={{
                        backgroundColor: activeTheme.themeBarBg,
                        color: activeTheme.themeBarText,
                        borderColor: activeTheme.cardBorder
                      }}
                      className="px-4 py-2.5 rounded-xl border backdrop-blur-md text-[13px] sm:text-[14.5px] font-bold leading-snug break-keep shadow-sm"
                    >
                      {draft.theme}
                    </div>
                  )}
                </div>

                {/* 중앙: 적용질문 카드 목록 (목업 0% — 비어 있으면 정직한 입력 안내 표시) */}
                <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                  {cleanQuestions.length > 0 ? (
                    <>
                      <div>
                        <span
                          style={{ backgroundColor: activeTheme.badgeBg, color: activeTheme.badgeText }}
                          className="inline-block px-3 py-1 rounded-full text-[11px] font-black tracking-wide"
                        >
                          적용질문 ({cleanQuestions.length})
                        </span>
                      </div>
                      <div className="space-y-2">
                        {cleanQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            style={{
                              backgroundColor: activeTheme.qCardBg,
                              color: activeTheme.qCardText,
                              borderColor: activeTheme.cardBorder
                            }}
                            className="p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md flex items-start gap-3 shadow-sm"
                          >
                            <span
                              style={{ backgroundColor: activeTheme.qNumBg, color: activeTheme.qNumText }}
                              className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg font-mono font-black text-[12.5px] sm:text-[13.5px] flex items-center justify-center shrink-0 mt-0.5"
                            >
                              {idx + 1}
                            </span>
                            <p className="text-[13.5px] sm:text-[15.5px] font-bold leading-[1.52] break-keep flex-1">
                              {q}
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        backgroundColor: activeTheme.cardBg,
                        borderColor: activeTheme.cardBorder,
                        color: activeTheme.titleColor
                      }}
                      className="p-5 sm:p-6 rounded-2xl border border-dashed backdrop-blur-md text-center space-y-2.5"
                    >
                      <p className="text-[14px] font-black">
                        {hasAnyRealData
                          ? '아직 등록된 적용질문이 없습니다.'
                          : '예배노트에 설교 제목·본문·적용질문을 입력하면 포스터가 자동 완성됩니다.'}
                      </p>
                      <p style={{ color: activeTheme.subColor }} className="text-[12px] leading-relaxed break-keep">
                        예배노트 본문에서 직접 입력하거나 우측 [포스터 편집 · 배경]에서 질문을 올리면 즉시 양방향 동기화됩니다.
                      </p>
                      <button
                        type="button"
                        onClick={() => { setIsEditing(true); setEditTab('content'); }}
                        className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> 지금 적용질문 바로 입력하기
                      </button>
                    </div>
                  )}
                </div>

                {/* 하단: 실천 메모 (직접 입력한 항목이 있을 때만 표시) + 날짜 푸터 */}
                <div className="space-y-2">
                  {cleanFooter.length > 0 && (
                    <div
                      style={{
                        backgroundColor: activeTheme.cardBg,
                        borderColor: activeTheme.cardBorder,
                        color: activeTheme.titleColor
                      }}
                      className="px-4 py-3 rounded-2xl border backdrop-blur-md space-y-1 text-[12.5px] sm:text-[13px] font-semibold"
                    >
                      {cleanFooter.map((line, i) => (
                        <div key={i} className="leading-snug break-keep">• {line}</div>
                      ))}
                    </div>
                  )}

                  <div
                    style={{ color: activeTheme.subColor }}
                    className="flex items-center justify-between text-[11px] font-mono font-bold opacity-80 pt-0.5"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {dateInfo.fullDate}
                    </span>
                    {sharedPoster?.updatedBy && (
                      <span>공유: {sharedPoster.updatedBy}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* [우측] 포스터 실시간 편집 · 일괄 등록 · 4K 배경 커스터마이저 */}
          {isEditing && !isFullscreen && (
            <aside
              className={`w-full lg:w-[400px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
                isDarkMode ? 'bg-[#121620] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <div className={`px-3.5 py-2.5 border-b flex items-center gap-1.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setEditTab('content')}
                  className={`flex-1 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                    editTab === 'content' ? 'bg-teal-600 text-white' : subBg
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" /> 말씀 · 질문 편집
                </button>
                <button
                  type="button"
                  onClick={() => setEditTab('design')}
                  className={`flex-1 py-1.5 rounded-lg text-[12px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                    editTab === 'design' ? 'bg-teal-600 text-white' : subBg
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" /> 4K 배경 · 비율
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-left">
                {editTab === 'content' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[11px] font-bold opacity-75">상단 예배 라벨</span>
                        <input
                          type="text"
                          value={draft.serviceLabel}
                          onChange={(e) => patchDraftAndSyncLocal({ serviceLabel: e.target.value })}
                          placeholder={dateInfo.defaultServiceLabel}
                          className={inputCls}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-bold opacity-75">교회명</span>
                        <input
                          type="text"
                          value={draft.churchName}
                          onChange={(e) => patchDraftAndSyncLocal({ churchName: e.target.value })}
                          placeholder="좋은나무교회"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <label className="col-span-7 space-y-1">
                        <span className="text-[11px] font-bold opacity-75">본문 성경 (자동 매핑)</span>
                        <input
                          type="text"
                          value={draft.reference}
                          onChange={(e) => patchDraftAndSyncLocal({ reference: e.target.value })}
                          placeholder="예: 로마서 8:28"
                          className={inputCls}
                        />
                      </label>
                      <label className="col-span-5 space-y-1">
                        <span className="text-[11px] font-bold opacity-75">설교자</span>
                        <input
                          type="text"
                          value={draft.preacher}
                          onChange={(e) => patchDraftAndSyncLocal({ preacher: e.target.value })}
                          placeholder="담임목사"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold opacity-75">설교 제목 (예배노트 자동 동기화)</span>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => patchDraftAndSyncLocal({ title: e.target.value })}
                        placeholder="설교 제목 입력"
                        className={inputCls}
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-bold opacity-75">주제 / 핵심 한 문장 (비우면 숨김)</span>
                      <input
                        type="text"
                        value={draft.theme}
                        onChange={(e) => patchDraftAndSyncLocal({ theme: e.target.value })}
                        placeholder="예배노트 핵심 요약·1대지와 자동 연동"
                        className={inputCls}
                      />
                    </label>

                    {/* 적용질문 개별 편집 */}
                    <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-white/10">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-black">적용질문 목록 ({draft.questions.length})</span>
                        <button
                          type="button"
                          onClick={() => patchDraftAndSyncLocal({ questions: [...draft.questions, ''] })}
                          className="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> 질문 추가
                        </button>
                      </div>

                      {draft.questions.length === 0 && (
                        <div className={`p-3 rounded-lg border text-[11.5px] opacity-75 ${subBg}`}>
                          질문이 없습니다. [+ 질문 추가] 또는 아래 일괄 붙여넣기를 이용해 주세요.
                        </div>
                      )}

                      {draft.questions.map((q, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <span className="w-6 h-8 rounded-lg bg-teal-600/15 text-teal-700 dark:text-emerald-300 font-mono text-[11.5px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <textarea
                            rows={2}
                            value={q}
                            onChange={(e) => {
                              const nextQ = [...draft.questions];
                              nextQ[idx] = e.target.value;
                              patchDraftAndSyncLocal({ questions: nextQ });
                            }}
                            placeholder={`적용질문 ${idx + 1} 입력`}
                            className={`${inputCls} resize-none flex-1`}
                          />
                          <button
                            type="button"
                            onClick={() => patchDraftAndSyncLocal({ questions: draft.questions.filter((_, i) => i !== idx) })}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer hover:text-rose-500 ${subBg}`}
                            title="질문 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {/* 카톡·한글에서 통째로 붙여넣어 1초 분리 등록 */}
                      <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                        <span className="text-[11px] font-black block">카톡·문서 적용질문 한 번에 붙여넣기</span>
                        <textarea
                          rows={3}
                          value={bulkInput}
                          onChange={(e) => setBulkInput(e.target.value)}
                          placeholder={'1. 첫 번째 적용질문...\n2. 두 번째 적용질문...'}
                          className={`${inputCls} resize-none text-[12px]`}
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = parseBulkQuestions(bulkInput);
                              if (!parsed.length) return notify('붙여넣을 질문 텍스트를 입력해 주세요.');
                              patchDraftAndSyncLocal({ questions: parsed });
                              setBulkInput('');
                              notify(`적용질문 ${parsed.length}개가 예배노트와 포스터에 일괄 반영되었습니다.`);
                            }}
                            className="flex-1 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-[11.5px] font-black cursor-pointer"
                          >
                            교체 등록
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = parseBulkQuestions(bulkInput);
                              if (!parsed.length) return notify('붙여넣을 질문 텍스트를 입력해 주세요.');
                              patchDraftAndSyncLocal({ questions: [...cleanQuestions, ...parsed] });
                              setBulkInput('');
                              notify(`적용질문 ${parsed.length}개가 추가되었습니다.`);
                            }}
                            className={`px-3 py-1.5 rounded-lg border text-[11.5px] font-bold cursor-pointer ${panelBg}`}
                          >
                            뒤에 추가
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 하단 실천 메모 (선택 항목 — 비우면 포스터에 표시되지 않음) */}
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-black">하단 목장·실천 안내 (선택 · 비우면 숨김)</span>
                        {(safeDay.sermonGraceLine || safeDay.sermonActionItem) && (
                          <button
                            type="button"
                            onClick={() => {
                              const pulled = [safeDay.sermonGraceLine, safeDay.sermonActionItem]
                                .map((s) => String(s || '').trim())
                                .filter(Boolean);
                              if (pulled.length) {
                                patchDraftAndSyncLocal({ footerNotes: pulled });
                                notify('예배노트 한 줄 은혜·실천 결단을 가져왔습니다.');
                              }
                            }}
                            className="text-[10.5px] font-bold text-teal-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            내 은혜고백 불러오기
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={draft.footerNotes.join('\n')}
                        onChange={(e) =>
                          patchDraftAndSyncLocal({
                            footerNotes: e.target.value.split(/\r?\n/)
                          })
                        }
                        placeholder="필요한 경우에만 한 줄씩 입력하세요 (예: 이번 주 목장 모임에서 함께 나눕니다)"
                        className={`${inputCls} resize-none text-[12px]`}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {/* 비율 선택 */}
                    <div className="space-y-1.5">
                      <span className="text-[11.5px] font-black block">포스터 비율</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ASPECT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => patchDraftAndSyncLocal({ aspectId: opt.id })}
                            className={`py-2 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                              draft.aspectId === opt.id ? 'bg-teal-600 text-white border-teal-600' : subBg
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 커스텀 사진 업로드 */}
                    <div className={`p-3 rounded-xl border space-y-2 ${subBg}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[11.5px] font-black inline-flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-teal-600 dark:text-emerald-400" /> 커스텀 배경 사진
                        </span>
                        {draft.customBgImage && (
                          <button
                            type="button"
                            onClick={() => patchDraftAndSyncLocal({ customBgImage: '' })}
                            className="text-[11px] font-bold text-rose-500 cursor-pointer"
                          >
                            기본 4K로 복원
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => bgUploadRef.current?.click()}
                        className="w-full py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" /> PC · 휴대폰 사진 업로드
                      </button>
                    </div>

                    {/* 배경 어둡기 / 블러 정밀 조절 */}
                    <div className={`p-3 rounded-xl border space-y-2.5 ${subBg}`}>
                      <div className="text-[11.5px] font-black inline-flex items-center gap-1">
                        <Sliders className="w-3.5 h-3.5 text-teal-600 dark:text-emerald-400" /> 가독성 미세 보정
                      </div>
                      <label className="block space-y-1 text-[11px]">
                        <span className="flex justify-between font-bold">
                          <span>배경 어둡기/투명도 (Dim)</span>
                          <span className="font-mono">{effectiveDim}%</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={75}
                          value={effectiveDim}
                          onChange={(e) => patchDraftAndSyncLocal({ bgDim: Number(e.target.value) })}
                          className="w-full accent-teal-600 cursor-pointer"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px]">
                        <span className="flex justify-between font-bold">
                          <span>배경 블러 (Blur)</span>
                          <span className="font-mono">{draft.bgBlur || 0}px</span>
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={14}
                          value={draft.bgBlur || 0}
                          onChange={(e) => patchDraftAndSyncLocal({ bgBlur: Number(e.target.value) })}
                          className="w-full accent-teal-600 cursor-pointer"
                        />
                      </label>
                    </div>

                    {/* 12종 4K 테마 갤러리 (밝은 에디토리얼 4종 + 4K 시네마틱 8종) */}
                    {['밝은 에디토리얼', '4K 시네마틱'].map((grp) => (
                      <div key={grp} className="space-y-1.5">
                        <span className="text-[11px] font-black opacity-75 block">{grp}</span>
                        <div className="grid grid-cols-2 gap-2">
                          {POSTER_THEMES.filter((t) => t.group === grp).map((th) => {
                            const sel = !draft.customBgImage && draft.themeId === th.id;
                            const thumbSrc =
                              localManifest?.items?.[th.localBgId]?.thumb
                                ? `/worship_bg/${localManifest.items[th.localBgId].thumb}`
                                : unsplash4k(th.photoId, 480, 72);
                            return (
                              <button
                                key={th.id}
                                type="button"
                                onClick={() => patchDraftAndSyncLocal({ themeId: th.id, customBgImage: '', bgDim: th.defaultDim })}
                                style={{ background: th.fallbackGrad }}
                                className={`relative h-20 rounded-xl overflow-hidden border-2 text-left cursor-pointer transition-all ${
                                  sel ? 'border-teal-500 ring-2 ring-teal-500/40' : 'border-transparent hover:border-slate-400'
                                }`}
                              >
                                <img
                                  src={thumbSrc}
                                  alt={th.label}
                                  loading="lazy"
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                                <div style={{ backgroundColor: th.overlayRgba }} className="absolute inset-0" />
                                <div className="relative z-10 h-full p-2 flex flex-col justify-between">
                                  <span
                                    style={{ backgroundColor: th.badgeBg, color: th.badgeText }}
                                    className="self-start px-1.5 py-0.5 rounded text-[9px] font-black"
                                  >
                                    {th.isLight ? 'LIGHT' : '4K DARK'}
                                  </span>
                                  <span
                                    style={{ color: th.titleColor }}
                                    className="text-[11.5px] font-black drop-shadow-xs truncate"
                                  >
                                    {th.label}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>

              <div className={`p-3 border-t flex items-center gap-2 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={handlePublishToChurch}
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-[12.5px] font-black cursor-pointer"
                >
                  저장 · 전 교인 실시간 동기화
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
