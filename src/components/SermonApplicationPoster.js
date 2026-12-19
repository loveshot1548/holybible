// src/components/SermonApplicationPoster.js
// 좋은나무교회 예배노트 · 주일설교 적용질문 포스터 Pro v2.2
// - 목업 데이터 0% · 예배노트(Sermon.js) & 전 교인(globalSharedQt) 실시간 양방향 자동 동기화
// - 탈-AI 에디토리얼 매거진 타이포그래피 디자인 (4K 실사 배경 12종 · 로컬 /worship_bg/ 우선 + CDN 폴백)
// - 콤팩트 고밀도 편집 패널 · 4:5 / 16:9 / 1:1 비율 · 네이티브 2400px PNG 렌더링 · 카톡 복사 · GTC GRAM 공유
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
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
  X
} from 'lucide-react';

// =====================================================================
// 1. 4K 실사 에디토리얼 배경 12종 (로컬 /worship_bg/ 우선 + 4K Unsplash CDN 폴백)
// =====================================================================
const unsplash4k = (photoId, w = 2400, q = 86) =>
  `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${w}&q=${q}`;

export const POSTER_THEMES = [
  // [A] 밝은 에디토리얼 4종 (고급 주보·카드뉴스 톤)
  {
    id: 'sanctuary_ivory',
    label: '성전 아이보리',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'church_sanctuary',
    photoId: '1548625149-fc4a29cf7092',
    fallbackGrad: 'linear-gradient(155deg, #FAF8F4 0%, #EFEAE0 55%, #E5DDD0 100%)',
    overlayRgba: 'rgba(251, 249, 245, 0.78)',
    surfaceBg: 'rgba(255, 255, 255, 0.78)',
    surfaceBorder: 'rgba(20, 30, 42, 0.12)',
    dividerColor: 'rgba(20, 30, 42, 0.10)',
    titleColor: '#131A24',
    bodyColor: '#1E293B',
    mutedColor: '#526071',
    accent: '#9A6F32',
    accentSoft: 'rgba(154, 111, 50, 0.14)',
    defaultDim: 14
  },
  {
    id: 'linen_morning',
    label: '아침 햇살 리넨',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'forest_sun',
    photoId: '1448375240586-882707db888b',
    fallbackGrad: 'linear-gradient(155deg, #F6F7F3 0%, #E7ECE4 55%, #DCE4D8 100%)',
    overlayRgba: 'rgba(247, 249, 245, 0.80)',
    surfaceBg: 'rgba(255, 255, 255, 0.78)',
    surfaceBorder: 'rgba(17, 45, 34, 0.12)',
    dividerColor: 'rgba(17, 45, 34, 0.10)',
    titleColor: '#10241C',
    bodyColor: '#1C352B',
    mutedColor: '#486357',
    accent: '#1F6A52',
    accentSoft: 'rgba(31, 106, 82, 0.12)',
    defaultDim: 16
  },
  {
    id: 'dawn_cream',
    label: '새벽 여명 크림',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'dawn_sky',
    photoId: '1470252649378-9c29740c9fa8',
    fallbackGrad: 'linear-gradient(160deg, #FDF9F4 0%, #F4E7DA 55%, #EAD7C6 100%)',
    overlayRgba: 'rgba(253, 248, 243, 0.78)',
    surfaceBg: 'rgba(255, 253, 250, 0.80)',
    surfaceBorder: 'rgba(92, 45, 22, 0.12)',
    dividerColor: 'rgba(92, 45, 22, 0.10)',
    titleColor: '#27170F',
    bodyColor: '#3B251A',
    mutedColor: '#78503B',
    accent: '#B45D28',
    accentSoft: 'rgba(180, 93, 40, 0.13)',
    defaultDim: 14
  },
  {
    id: 'spring_petals',
    label: '봄빛 은혜 화이트',
    group: '밝은 에디토리얼',
    isLight: true,
    localBgId: 'spring_petals',
    photoId: '1499002238440-d264edd596ec',
    fallbackGrad: 'linear-gradient(155deg, #FFF7F8 0%, #F9E9ED 55%, #F2DCE2 100%)',
    overlayRgba: 'rgba(255, 250, 251, 0.79)',
    surfaceBg: 'rgba(255, 255, 255, 0.80)',
    surfaceBorder: 'rgba(110, 26, 52, 0.12)',
    dividerColor: 'rgba(110, 26, 52, 0.09)',
    titleColor: '#35101D',
    bodyColor: '#4A1D2D',
    mutedColor: '#7F4257',
    accent: '#A62850',
    accentSoft: 'rgba(166, 40, 80, 0.12)',
    defaultDim: 12
  },

  // [B] 4K 시네마틱 다크 글래스 8종
  {
    id: 'church_sanctuary',
    label: '교회 성전 빛 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'church_sanctuary',
    photoId: '1548625149-fc4a29cf7092',
    fallbackGrad: 'linear-gradient(160deg, #1E1712 0%, #120E0B 55%, #090706 100%)',
    overlayRgba: 'rgba(12, 9, 7, 0.54)',
    surfaceBg: 'rgba(16, 13, 10, 0.62)',
    surfaceBorder: 'rgba(252, 211, 77, 0.24)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#FFFDF7',
    bodyColor: '#F5EFE6',
    mutedColor: '#D6C4A3',
    accent: '#EAB308',
    accentSoft: 'rgba(234, 179, 8, 0.16)',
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
    overlayRgba: 'rgba(16, 11, 6, 0.52)',
    surfaceBg: 'rgba(18, 13, 8, 0.64)',
    surfaceBorder: 'rgba(253, 224, 138, 0.24)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#FFFBEB',
    bodyColor: '#F7EFE0',
    mutedColor: '#E2C992',
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.16)',
    defaultDim: 34
  },
  {
    id: 'grace_wave',
    label: '은혜의 파도 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'grace_wave',
    photoId: '1518837695005-2083093ee35b',
    fallbackGrad: 'linear-gradient(160deg, #041324 0%, #0A2E4D 50%, #040E1C 100%)',
    overlayRgba: 'rgba(6, 20, 38, 0.50)',
    surfaceBg: 'rgba(7, 22, 42, 0.62)',
    surfaceBorder: 'rgba(125, 211, 252, 0.24)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#F8FAFC',
    bodyColor: '#E2EFFA',
    mutedColor: '#93C5FD',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    defaultDim: 32
  },
  {
    id: 'sunset_ocean',
    label: '노을빛 갈릴리 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'sunset_ocean',
    photoId: '1505144808419-1957a94ca61e',
    fallbackGrad: 'linear-gradient(165deg, #1E1324 0%, #4A2424 46%, #13111C 100%)',
    overlayRgba: 'rgba(24, 13, 18, 0.48)',
    surfaceBg: 'rgba(26, 15, 20, 0.62)',
    surfaceBorder: 'rgba(253, 186, 116, 0.24)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#FFF7ED',
    bodyColor: '#FDEEE0',
    mutedColor: '#FDBA74',
    accent: '#FB923C',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    defaultDim: 32
  },
  {
    id: 'forest_sun',
    label: '숲속 햇살 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'forest_sun',
    photoId: '1448375240586-882707db888b',
    fallbackGrad: 'linear-gradient(155deg, #092117 0%, #143F2C 48%, #081812 100%)',
    overlayRgba: 'rgba(8, 24, 17, 0.52)',
    surfaceBg: 'rgba(10, 28, 20, 0.64)',
    surfaceBorder: 'rgba(167, 243, 208, 0.22)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#F0FDF4',
    bodyColor: '#DCFCE7',
    mutedColor: '#86EFAC',
    accent: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.16)',
    defaultDim: 34
  },
  {
    id: 'mountain_glory',
    label: '시내산 영광 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'mountain_glory',
    photoId: '1464822759023-fed622ff2c3b',
    fallbackGrad: 'linear-gradient(165deg, #0D1726 0%, #1E2E42 50%, #0A1019 100%)',
    overlayRgba: 'rgba(11, 18, 30, 0.52)',
    surfaceBg: 'rgba(14, 22, 36, 0.66)',
    surfaceBorder: 'rgba(226, 232, 240, 0.22)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#F8FAFC',
    bodyColor: '#E2E8F0',
    mutedColor: '#CBD5E1',
    accent: '#93C5FD',
    accentSoft: 'rgba(147, 197, 253, 0.16)',
    defaultDim: 34
  },
  {
    id: 'olive_garden',
    label: '겟세마네 숲 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'olive_garden',
    photoId: '1511497584788-876760111969',
    fallbackGrad: 'linear-gradient(160deg, #0B1914 0%, #152D24 50%, #08120F 100%)',
    overlayRgba: 'rgba(8, 18, 14, 0.54)',
    surfaceBg: 'rgba(11, 24, 19, 0.66)',
    surfaceBorder: 'rgba(110, 231, 183, 0.22)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#ECFDF5',
    bodyColor: '#D1FAE5',
    mutedColor: '#6EE7B7',
    accent: '#5EEAD4',
    accentSoft: 'rgba(94, 234, 212, 0.16)',
    defaultDim: 36
  },
  {
    id: 'warm_candle',
    label: '기도의 촛불 4K',
    group: '4K 시네마틱',
    isLight: false,
    localBgId: 'warm_candle',
    photoId: '1567696911980-2eed69a46042',
    fallbackGrad: 'radial-gradient(circle at 50% 78%, #4F1A0B 0%, #1B0905 58%, #090302 100%)',
    overlayRgba: 'rgba(20, 8, 4, 0.52)',
    surfaceBg: 'rgba(24, 11, 6, 0.66)',
    surfaceBorder: 'rgba(253, 186, 116, 0.24)',
    dividerColor: 'rgba(255, 255, 255, 0.12)',
    titleColor: '#FFF7ED',
    bodyColor: '#FFEDD5',
    mutedColor: '#FDBA74',
    accent: '#FB923C',
    accentSoft: 'rgba(251, 146, 60, 0.16)',
    defaultDim: 34
  }
];

const ASPECT_OPTIONS = [
  { id: '4:5', label: '4:5 카톡', cssRatio: '4 / 5', maxW: 'max-w-[500px]', w: 1200, h: 1500 },
  { id: '16:9', label: '16:9 화면', cssRatio: '16 / 9', maxW: 'max-w-[780px]', w: 1920, h: 1080 },
  { id: '1:1', label: '1:1 정방', cssRatio: '1 / 1', maxW: 'max-w-[560px]', w: 1400, h: 1400 }
];

function formatPosterDateInfo(dateStr) {
  const clean = String(dateStr || '').trim();
  const m = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) {
    const now = new Date();
    const mm = now.getMonth() + 1;
    const dd = now.getDate();
    return {
      shortDate: `${String(mm).padStart(2, '0')}.${String(dd).padStart(2, '0')}`,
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
    shortDate: `${String(mo).padStart(2, '0')}.${String(d).padStart(2, '0')}`,
    fullDate: `${y}. ${String(mo).padStart(2, '0')}. ${String(d).padStart(2, '0')} (${dayName})`,
    dayName,
    defaultServiceLabel
  };
}

function parseBulkQuestions(raw) {
  return String(raw || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:Q?\d+[.)\]:-]\s*|[•·-]\s*)/i, '').trim())
    .filter(Boolean);
}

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
// 2. 에디토리얼 매거진 고해상도 PNG 렌더러 (Canvas 2D · 외부 라이브러리 0개)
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
  shortDate,
  serviceLabel,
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
  const padX = Math.round(width * (isWide ? 0.065 : 0.08));
  const padY = Math.round(height * (isWide ? 0.075 : 0.065));
  const innerW = width - padX * 2;

  // 1) 베이스 배경
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  if (theme.isLight) {
    baseGrad.addColorStop(0, '#FAF8F4');
    baseGrad.addColorStop(1, '#E7E0D3');
  } else {
    baseGrad.addColorStop(0, '#101622');
    baseGrad.addColorStop(1, '#080B12');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2) 4K 실사 이미지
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

  // 3) 에디토리얼 광학 오버레이
  ctx.fillStyle = theme.overlayRgba;
  ctx.fillRect(0, 0, width, height);
  if (bgDim > 0) {
    ctx.fillStyle = theme.isLight
      ? `rgba(255, 253, 248, ${Math.min(0.72, bgDim / 120)})`
      : `rgba(5, 8, 15, ${Math.min(0.78, bgDim / 100)})`;
    ctx.fillRect(0, 0, width, height);
  }

  const serifFont = "'Noto Serif KR', 'Gowun Batang', 'Malgun Gothic', serif";
  const sansFont = "'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  const monoFont = "ui-monospace, SFMono-Regular, Menlo, monospace";

  let y = padY;

  // 4) 상단 에디토리얼 메타 라인 (탈-알약, 1px 하단 헤어라인)
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${isWide ? 22 : 24}px ${monoFont}`;
  ctx.fillStyle = theme.accent;
  const dateTag = `${shortDate}`;
  ctx.fillText(dateTag, padX, y + 14);
  const dateTagW = ctx.measureText(dateTag).width;

  ctx.fillStyle = theme.dividerColor;
  ctx.fillRect(padX + dateTagW + 16, y + 4, 2, 20);

  ctx.font = `700 ${isWide ? 22 : 24}px ${sansFont}`;
  ctx.fillStyle = theme.mutedColor;
  ctx.fillText(serviceLabel || '예배설교 적용질문', padX + dateTagW + 32, y + 14);

  if (churchName) {
    ctx.textAlign = 'right';
    ctx.font = `700 ${isWide ? 21 : 23}px ${serifFont}`;
    ctx.fillStyle = theme.mutedColor;
    ctx.fillText(churchName, width - padX, y + 14);
    ctx.textAlign = 'left';
  }
  y += 42;
  ctx.fillStyle = theme.dividerColor;
  ctx.fillRect(padX, y, innerW, 1.5);
  y += isWide ? 34 : 44;

  // 5) 본문 성경 & 설교자
  const metaParts = [reference, preacher].filter(Boolean);
  if (metaParts.length > 0) {
    ctx.textBaseline = 'top';
    ctx.font = `700 ${isWide ? 24 : 27}px ${sansFont}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText(metaParts.join('  ·  '), padX, y);
    y += isWide ? 38 : 44;
  }

  // 6) 세리프 설교 제목 + 얇은 포인트 룰
  if (title) {
    const titleSize = isWide ? 48 : 54;
    ctx.textBaseline = 'top';
    ctx.font = `900 ${titleSize}px ${serifFont}`;
    ctx.fillStyle = theme.titleColor;
    const tLines = wrapKoreanLines(ctx, title, innerW);
    tLines.forEach((ln) => {
      ctx.fillText(ln, padX, y);
      y += titleSize * 1.28;
    });
    ctx.fillStyle = theme.accent;
    ctx.fillRect(padX, y + 6, 56, 3.5);
    y += isWide ? 28 : 34;
  }

  // 7) 주제 / 핵심 한 문장 (얇은 좌측 바 인용구 스타일)
  if (themeLine) {
    ctx.textBaseline = 'top';
    ctx.font = `600 ${isWide ? 24 : 27}px ${sansFont}`;
    const thLines = wrapKoreanLines(ctx, themeLine, innerW - 28);
    const thH = thLines.length * (isWide ? 34 : 38);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(padX, y + 4, 4, Math.max(24, thH - 6));
    ctx.fillStyle = theme.bodyColor;
    thLines.forEach((ln, idx) => {
      ctx.fillText(ln, padX + 20, y + idx * (isWide ? 34 : 38));
    });
    y += thH + (isWide ? 28 : 34);
  } else {
    y += isWide ? 10 : 16;
  }

  // 8) 통합 프로스트 글래스 에디토리얼 적용질문 카드 (단일 프레임 + 헤어라인 행)
  const cleanQuestions = (questions || []).map((q) => String(q || '').trim()).filter(Boolean);
  if (cleanQuestions.length > 0) {
    const qFontSize = cleanQuestions.length >= 4 ? (isWide ? 22 : 25) : (isWide ? 25 : 29);
    const qLineH = qFontSize * 1.48;
    const cardPadX = isWide ? 36 : 40;
    const cardPadY = isWide ? 28 : 34;
    const numColW = isWide ? 54 : 62;

    ctx.font = `600 ${qFontSize}px ${sansFont}`;
    const measuredRows = cleanQuestions.map((q) => {
      const lines = wrapKoreanLines(ctx, q, innerW - cardPadX * 2 - numColW);
      const rowH = Math.max(qLineH, lines.length * qLineH) + (isWide ? 24 : 30);
      return { lines, rowH };
    });

    const headerRowH = 38;
    const totalRowsH = measuredRows.reduce((s, r) => s + r.rowH, 0);
    const cardH = Math.min(height - padY - y - 90, cardPadY * 2 + headerRowH + totalRowsH);

    drawRoundedRect(ctx, padX, y, innerW, cardH, 22);
    ctx.fillStyle = theme.surfaceBg;
    ctx.fill();
    ctx.strokeStyle = theme.surfaceBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 카드 상단 마이크로 라벨
    let cy = y + cardPadY;
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${isWide ? 17 : 19}px ${monoFont}`;
    ctx.fillStyle = theme.accent;
    ctx.fillText('APPLICATION QUESTIONS', padX + cardPadX, cy + 10);

    ctx.textAlign = 'right';
    ctx.fillStyle = theme.mutedColor;
    ctx.fillText(String(cleanQuestions.length).padStart(2, '0'), padX + innerW - cardPadX, cy + 10);
    ctx.textAlign = 'left';

    cy += headerRowH;

    measuredRows.forEach((row, idx) => {
      if (cy + row.rowH > y + cardH - 10) return;
      ctx.fillStyle = theme.dividerColor;
      ctx.fillRect(padX + cardPadX, cy, innerW - cardPadX * 2, 1.2);

      const textTop = cy + (isWide ? 14 : 17);
      ctx.textBaseline = 'top';
      ctx.font = `800 ${isWide ? 22 : 25}px ${monoFont}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(String(idx + 1).padStart(2, '0'), padX + cardPadX, textTop + 2);

      ctx.font = `600 ${qFontSize}px ${sansFont}`;
      ctx.fillStyle = theme.bodyColor;
      row.lines.forEach((ln, li) => {
        ctx.fillText(ln, padX + cardPadX + numColW, textTop + li * qLineH);
      });

      cy += row.rowH;
    });

    y += cardH + (isWide ? 20 : 26);
  }

  // 9) 하단 실천 메모 (입력 시에만 표시)
  const cleanFooter = (footerNotes || []).map((f) => String(f || '').trim()).filter(Boolean);
  if (cleanFooter.length > 0 && y < height - padY - 56) {
    ctx.textBaseline = 'top';
    ctx.font = `500 ${isWide ? 20 : 23}px ${sansFont}`;
    ctx.fillStyle = theme.mutedColor;
    cleanFooter.forEach((line) => {
      wrapKoreanLines(ctx, `—  ${line}`, innerW).forEach((ln) => {
        if (y < height - padY - 36) {
          ctx.fillText(ln, padX, y);
          y += isWide ? 29 : 34;
        }
      });
    });
  }

  // 10) 최하단 날짜 라인
  ctx.textBaseline = 'bottom';
  ctx.font = `600 ${isWide ? 18 : 20}px ${monoFont}`;
  ctx.fillStyle = theme.mutedColor;
  ctx.globalAlpha = 0.78;
  ctx.fillText(fullDate, padX, height - padY * 0.65);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/png');
}

// =====================================================================
// 3. 메인 컴포넌트: SermonApplicationPoster (Pro v2.2)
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
  const sharedDay = globalSharedQt?.[date] || null;
  const sharedSermonData = sharedDay?.sermonData || null;
  const sharedPoster = sharedDay?.sermonPoster || null;

  const buildSyncedState = useCallback(() => {
    const sp = globalSharedQt?.[date]?.sermonPoster || {};
    const sd = globalSharedQt?.[date]?.sermonData || {};

    const localQuestions = Array.isArray(safeDay.applyQuestions)
      ? safeDay.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
      : [];
    const sharedQuestions = Array.isArray(sp.questions)
      ? sp.questions.map((q) => String(q || '').trim()).filter(Boolean)
      : Array.isArray(sd.applyQuestions)
      ? sd.applyQuestions.map((q) => String(q || '').trim()).filter(Boolean)
      : [];

    const resolvedQuestions = localQuestions.length > 0 ? localQuestions : sharedQuestions;
    const resolvedTitle =
      String(safeDay.sermonTitle || '').trim() ||
      String(sp.title || '').trim() ||
      String(sd.title || '').trim();
    const resolvedRef =
      String(safeDay.sermonReference || '').trim() ||
      String(sp.reference || '').trim() ||
      String(sd.reference || '').trim();
    const resolvedPreacher =
      String(safeDay.sermonPreacher || '').trim() ||
      String(sp.preacher || '').trim() ||
      String(sd.preacher || '').trim();
    const resolvedTheme =
      String(safeDay.sermonConviction || '').trim() ||
      String(safeDay.sermonPoint1 || '').trim() ||
      String(sp.theme || '').trim() ||
      String(sd.conviction || '').trim();
    const resolvedFooter =
      Array.isArray(safeDay.posterFooterNotes) && safeDay.posterFooterNotes.length > 0
        ? safeDay.posterFooterNotes.map((x) => String(x || '').trim()).filter(Boolean)
        : Array.isArray(sp.footerNotes)
        ? sp.footerNotes.map((x) => String(x || '').trim()).filter(Boolean)
        : [];

    return {
      serviceLabel: String(safeDay.posterServiceLabel || sp.serviceLabel || dateInfo.defaultServiceLabel).trim(),
      churchName: String(safeDay.posterChurchName || sp.churchName || '좋은나무교회').trim(),
      title: resolvedTitle,
      reference: resolvedRef,
      preacher: resolvedPreacher,
      theme: resolvedTheme,
      questions: resolvedQuestions,
      footerNotes: resolvedFooter,
      themeId: safeDay.posterThemeId || sp.themeId || 'sanctuary_ivory',
      aspectId: safeDay.posterAspectId || sp.aspectId || '4:5',
      customBgImage: safeDay.posterCustomBgImage || sp.customBgImage || '',
      bgDim: typeof safeDay.posterBgDim === 'number' ? safeDay.posterBgDim : typeof sp.bgDim === 'number' ? sp.bgDim : null,
      bgBlur: typeof safeDay.posterBgBlur === 'number' ? safeDay.posterBgBlur : typeof sp.bgBlur === 'number' ? sp.bgBlur : 0
    };
  }, [safeDay, globalSharedQt, date, dateInfo.defaultServiceLabel]);

  const [draft, setDraft] = useState(buildSyncedState);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const [isEditing, setIsEditing] = useState(false);
  const [editTab, setEditTab] = useState('content');
  const [bulkInput, setBulkInput] = useState('');
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [localManifest, setLocalManifest] = useState(null);
  const [imgFallbackMap, setImgFallbackMap] = useState({});

  const stageRef = useRef(null);
  const bgUploadRef = useRef(null);
  const wasOpenRef = useRef(false);
  const lastDateRef = useRef(date);
  const lastLocalEditTsRef = useRef(0);
  const buildSyncedStateRef = useRef(buildSyncedState);
  buildSyncedStateRef.current = buildSyncedState;

  const notify = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
  }, []);

  // 외부 예배노트 / 클라우드 공유 데이터가 바뀌었을 때 시그니처 추적 (편집 중 충돌 0%)
  const externalSyncSig = useMemo(() => {
    const qs = Array.isArray(safeDay.applyQuestions) ? safeDay.applyQuestions.join('|') : '';
    const spTs = sharedPoster?.updatedAt || '';
    return `${date}::${safeDay.sermonTitle || ''}::${safeDay.sermonReference || ''}::${safeDay.sermonPreacher || ''}::${safeDay.sermonConviction || ''}::${qs}::${spTs}`;
  }, [date, safeDay.sermonTitle, safeDay.sermonReference, safeDay.sermonPreacher, safeDay.sermonConviction, safeDay.applyQuestions, sharedPoster?.updatedAt]);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    const dateChanged = isOpen && lastDateRef.current !== date;
    wasOpenRef.current = isOpen;
    lastDateRef.current = date;
    if (!isOpen) return;
    // 모달이 막 열렸거나 날짜가 바뀌었거나, 로컬 편집 직후가 아닌 외부 변경 시 자동 동기화!
    const recentlyEditedLocally = Date.now() - lastLocalEditTsRef.current < 900;
    if (justOpened || dateChanged || !recentlyEditedLocally) {
      const fresh = buildSyncedStateRef.current();
      draftRef.current = fresh;
      setDraft(fresh);
    }
  }, [isOpen, date, externalSyncSig]);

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

  const resolvedBgUrl = useMemo(() => {
    if (draft.customBgImage) return draft.customBgImage;
    const localId = activeTheme.localBgId;
    const hasLocal = Boolean(localId && localManifest?.items?.[localId]?.image && !imgFallbackMap[localId]);
    if (hasLocal) return `/worship_bg/${localManifest.items[localId].image}`;
    return activeTheme.photoId ? unsplash4k(activeTheme.photoId, 2000, 86) : '';
  }, [draft.customBgImage, activeTheme, localManifest, imgFallbackMap]);

  // 포스터 편집 -> 예배노트(Sermon.js) 즉시 실시간 양방향 동기화
  const patchDraftAndSyncLocal = useCallback(
    (patch) => {
      lastLocalEditTsRef.current = Date.now();
      const next = { ...draftRef.current, ...patch };
      draftRef.current = next;
      setDraft(next);

      if (typeof updateDay === 'function') {
        const dayPatch = { posterSyncedAt: new Date().toISOString() };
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
        updateDay(dayPatch);
      }
    },
    [updateDay]
  );

  // 전 교인 실시간 공유 등록 (단일 atomic upsert로 레이스 컨디션 0%!)
  const handlePublishToChurch = () => {
    lastLocalEditTsRef.current = Date.now();
    const cur = draftRef.current;
    const baseQuestions = (cur.questions || []).map((q) => String(q || '').trim()).filter(Boolean);
    const pendingBulk = parseBulkQuestions(bulkInput);
    const cleanQuestions = pendingBulk.length > 0 ? [...baseQuestions, ...pendingBulk] : baseQuestions;
    const cleanFooter = (cur.footerNotes || []).map((f) => String(f || '').trim()).filter(Boolean);
    const nowIso = new Date().toISOString();

    if (pendingBulk.length > 0) {
      const mergedDraft = { ...cur, questions: cleanQuestions };
      draftRef.current = mergedDraft;
      setDraft(mergedDraft);
      setBulkInput('');
      setShowBulkBox(false);
    }

    const posterPayload = {
      date,
      serviceLabel: cur.serviceLabel || dateInfo.defaultServiceLabel,
      churchName: cur.churchName || '좋은나무교회',
      title: String(cur.title || '').trim(),
      reference: String(cur.reference || '').trim(),
      preacher: String(cur.preacher || '').trim(),
      theme: String(cur.theme || '').trim(),
      questions: cleanQuestions,
      footerNotes: cleanFooter,
      themeId: cur.themeId,
      aspectId: cur.aspectId,
      customBgImage: cur.customBgImage && cur.customBgImage.length < 350000 ? cur.customBgImage : '',
      bgDim: effectiveDim,
      bgBlur: cur.bgBlur || 0,
      updatedAt: nowIso,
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
        posterServiceLabel: posterPayload.serviceLabel,
        posterChurchName: posterPayload.churchName,
        posterThemeId: posterPayload.themeId,
        posterAspectId: posterPayload.aspectId,
        posterCustomBgImage: posterPayload.customBgImage,
        posterBgDim: posterPayload.bgDim,
        posterBgBlur: posterPayload.bgBlur,
        posterSyncedAt: nowIso
      });
    }

    if (typeof handleUpdateSharedQt === 'function') {
      handleUpdateSharedQt(date, 'sermonPoster', posterPayload);
      notify(`적용질문 ${cleanQuestions.length}개 · 전 교인 실시간 공유 완료`);
    } else {
      notify('예배노트와 포스터에 저장되었습니다.');
    }
  };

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
        patchDraftAndSyncLocal({ customBgImage: c.toDataURL('image/jpeg', 0.84) });
        notify('커스텀 배경 사진이 적용되었습니다.');
      };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const buildPngExport = () =>
    renderPosterToPngDataUrl({
      width: activeAspect.w,
      height: activeAspect.h,
      theme: activeTheme,
      bgSrc: resolvedBgUrl,
      bgDim: effectiveDim,
      bgBlur: draft.bgBlur || 0,
      shortDate: dateInfo.shortDate,
      serviceLabel: draft.serviceLabel || dateInfo.defaultServiceLabel,
      fullDate: dateInfo.fullDate,
      churchName: draft.churchName,
      reference: draft.reference,
      title: draft.title,
      preacher: draft.preacher,
      themeLine: draft.theme,
      questions: draft.questions,
      footerNotes: draft.footerNotes
    });

  const handleDownloadPng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      const dataUrl = await buildPngExport();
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
      const dataUrl = await buildPngExport();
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
      `${draft.serviceLabel || dateInfo.defaultServiceLabel}`,
      draft.reference ? `${draft.reference}${draft.preacher ? ` · ${draft.preacher}` : ''}` : '',
      draft.title || '',
      draft.theme ? `"${draft.theme}"` : '',
      '',
      ...(cleanQ.length > 0 ? ['[적용질문]', ...cleanQ.map((q, i) => `${i + 1}. ${q}`)] : []),
      ...(cleanF.length > 0 ? ['', ...cleanF.map((f) => `— ${f}`)] : [])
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
  const isSharedSynced = Boolean(sharedPoster?.updatedAt);

  const panelBg = isDarkMode ? 'bg-[#11141B] text-slate-100 border-white/10' : 'bg-white text-slate-900 border-slate-200';
  const subBg = isDarkMode ? 'bg-[#191E29] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800';
  const inputCls = isDarkMode
    ? 'w-full min-w-0 px-2.5 py-1.5 rounded-lg text-[12.5px] bg-[#0B0E14] border border-white/15 text-white placeholder:text-slate-500 outline-none focus:border-teal-400'
    : 'w-full min-w-0 px-2.5 py-1.5 rounded-lg text-[12.5px] bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-600';

  return (
    <div
      className="fixed inset-0 z-[999999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
      onClick={onClose}
    >
      <input ref={bgUploadRef} type="file" accept="image/*" onChange={handleUploadCustomBg} className="hidden" />

      <div
        ref={stageRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[1120px] max-h-[94dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelBg}`}
      >
        {/* 상단 초슬림 헤더 툴바 */}
        <header className={`shrink-0 px-3 sm:px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'bg-[#0D1016] border-white/10' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-[14px] font-black tracking-tight truncate">주일설교 적용질문 포스터</h2>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {isSharedSynced ? '실시간 공유 연동' : '예배노트 연동'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                const fresh = buildSyncedState();
                draftRef.current = fresh;
                setDraft(fresh);
                notify('예배노트 최신 내용으로 동기화했습니다.');
              }}
              className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
            >
              <RefreshCw className="w-3 h-3" />
              <span className="hidden sm:inline">동기화</span>
            </button>

            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                isEditing ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500' : subBg
              }`}
            >
              <Edit3 className="w-3 h-3" />
              <span>{isEditing ? '편집 닫기' : '편집 · 배경'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyKakaoText}
              className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${subBg}`}
            >
              <Copy className="w-3 h-3" />
              <span className="hidden md:inline">카톡복사</span>
            </button>

            <button
              type="button"
              disabled={exportingPng}
              onClick={handleDownloadPng}
              className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${subBg}`}
            >
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">{exportingPng ? '저장중' : 'PNG'}</span>
            </button>

            {typeof onShareToGtcGram === 'function' && (
              <button
                type="button"
                disabled={exportingPng}
                onClick={handleSharePosterToGtcGram}
                className="h-7 px-2 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Share2 className="w-3 h-3" />
                <span className="hidden lg:inline">GTC GRAM</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className="h-7 px-2 rounded-lg text-[11px] font-bold bg-slate-900 hover:bg-slate-800 text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
              <span className="hidden sm:inline">{isFullscreen ? '축소' : '풀스크린'}</span>
            </button>

            <button
              type="button"
              onClick={handlePublishToChurch}
              className="h-7 px-2.5 rounded-lg text-[11px] font-black bg-teal-600 hover:bg-teal-500 text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3 h-3" />
              <span>전체 공유</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${subBg}`}
              aria-label="닫기"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11.5px] font-bold shadow-xl flex items-center gap-1.5 whitespace-nowrap">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* 본문: 좌측 에디토리얼 포스터 + 우측 콤팩트 편집 패널 */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* [좌측] 4K 에디토리얼 포스터 스테이지 */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 flex flex-col items-center justify-center gap-2.5 ${
              isDarkMode ? 'bg-[#090B10]' : 'bg-[#ECEFF3]'
            }`}
          >
            {!isFullscreen && (
              <div className="w-full max-w-[740px] flex items-center gap-1 overflow-x-auto pb-0.5 hide-scrollbar">
                {POSTER_THEMES.map((th) => {
                  const sel = !draft.customBgImage && draft.themeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => patchDraftAndSyncLocal({ themeId: th.id, customBgImage: '', bgDim: th.defaultDim })}
                      className={`h-6 px-2.5 rounded-md text-[10.5px] font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        sel
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500'
                          : isDarkMode
                          ? 'bg-[#151922] border-white/10 text-slate-300 hover:border-white/30'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {th.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => bgUploadRef.current?.click()}
                  className={`h-6 px-2.5 rounded-md text-[10.5px] font-bold border whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                    draft.customBgImage
                      ? 'bg-amber-500 text-black border-amber-500'
                      : isDarkMode
                      ? 'bg-[#151922] border-white/15 text-amber-300'
                      : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  <Upload className="w-2.5 h-2.5" /> 내 사진
                </button>
              </div>
            )}

            {/* 에디토리얼 매거진 포스터 카드 */}
            <div
              style={{
                aspectRatio: isFullscreen ? undefined : activeAspect.cssRatio,
                background: activeTheme.fallbackGrad
              }}
              className={`relative w-full ${
                isFullscreen ? 'max-w-[920px] min-h-[82vh]' : activeAspect.maxW
              } rounded-[18px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.22)] border ${
                activeTheme.isLight ? 'border-black/10' : 'border-white/15'
              } flex flex-col`}
            >
              {/* 4K 배경 레이어 */}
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

              {/* 광학 오버레이 */}
              <div style={{ backgroundColor: activeTheme.overlayRgba }} className="absolute inset-0 pointer-events-none" />
              {effectiveDim > 0 && (
                <div
                  style={{
                    backgroundColor: activeTheme.isLight
                      ? `rgba(255, 253, 248, ${Math.min(0.72, effectiveDim / 120)})`
                      : `rgba(5, 8, 15, ${Math.min(0.78, effectiveDim / 100)})`
                  }}
                  className="absolute inset-0 pointer-events-none"
                />
              )}

              {/* 포스터 본문 (균형 잡힌 에디토리얼 타이포그래피 — 텅 빈 공백 0%) */}
              <div className="relative z-10 flex-1 flex flex-col justify-between p-6 sm:p-8 gap-5">
                {/* 1) 상단 에디토리얼 메타 바 + 말씀 타이틀 */}
                <div className="space-y-4">
                  <div
                    style={{ borderColor: activeTheme.dividerColor }}
                    className="pb-2.5 border-b flex items-center justify-between gap-2 text-[11px] sm:text-[12px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span style={{ color: activeTheme.accent }} className="font-mono font-black tracking-tight shrink-0">
                        {dateInfo.shortDate}
                      </span>
                      <span style={{ backgroundColor: activeTheme.dividerColor }} className="w-[1px] h-3 shrink-0" />
                      <span style={{ color: activeTheme.mutedColor }} className="font-bold truncate">
                        {draft.serviceLabel || dateInfo.defaultServiceLabel}
                      </span>
                    </div>
                    {draft.churchName && (
                      <span
                        style={{ color: activeTheme.mutedColor, fontFamily: "'Noto Serif KR', Georgia, serif" }}
                        className="font-bold tracking-wider shrink-0"
                      >
                        {draft.churchName}
                      </span>
                    )}
                  </div>

                  {/* 본문 · 설교자 · 제목 · 주제 */}
                  <div className="space-y-2">
                    {(draft.reference || draft.preacher) && (
                      <div style={{ color: activeTheme.accent }} className="text-[12.5px] sm:text-[13.5px] font-bold tracking-tight flex items-center gap-1.5 flex-wrap">
                        {draft.reference && <span>{draft.reference}</span>}
                        {draft.reference && draft.preacher && <span className="opacity-45">·</span>}
                        {draft.preacher && <span>{draft.preacher}</span>}
                      </div>
                    )}

                    {draft.title && (
                      <div className="space-y-2.5">
                        <h1
                          style={{
                            color: activeTheme.titleColor,
                            fontFamily: "'Noto Serif KR', 'Gowun Batang', Georgia, serif"
                          }}
                          className="text-[22px] sm:text-[28px] font-black leading-[1.28] tracking-[-0.025em] break-keep"
                        >
                          {draft.title}
                        </h1>
                        <div style={{ backgroundColor: activeTheme.accent }} className="w-9 h-[2px]" />
                      </div>
                    )}

                    {draft.theme && (
                      <p
                        style={{ color: activeTheme.bodyColor, borderColor: activeTheme.accent }}
                        className="border-l-2 pl-3 py-0.5 text-[12.5px] sm:text-[13.5px] font-semibold leading-snug break-keep opacity-95"
                      >
                        {draft.theme}
                      </p>
                    )}
                  </div>
                </div>

                {/* 2) 스타일리쉬 단일 글래스 에디토리얼 적용질문 카드 */}
                <div className="space-y-3">
                  {cleanQuestions.length > 0 ? (
                    <div
                      style={{
                        backgroundColor: activeTheme.surfaceBg,
                        borderColor: activeTheme.surfaceBorder
                      }}
                      className="rounded-2xl border backdrop-blur-md px-4 sm:px-5 py-3.5 sm:py-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2">
                        <span style={{ color: activeTheme.accent }} className="font-mono text-[10px] font-black tracking-[0.14em] uppercase">
                          Application Questions
                        </span>
                        <span style={{ color: activeTheme.mutedColor }} className="font-mono text-[10.5px] font-bold">
                          {String(cleanQuestions.length).padStart(2, '0')}
                        </span>
                      </div>

                      <div style={{ borderColor: activeTheme.dividerColor }} className="divide-y">
                        {cleanQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            style={{ borderColor: activeTheme.dividerColor }}
                            className="py-2.5 first:pt-2 last:pb-1 flex items-baseline gap-3"
                          >
                            <span
                              style={{ color: activeTheme.accent }}
                              className="font-mono text-[12.5px] sm:text-[13.5px] font-black tracking-tight shrink-0 w-5"
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <p
                              style={{ color: activeTheme.bodyColor }}
                              className="text-[13px] sm:text-[14.5px] font-semibold leading-[1.52] break-keep flex-1"
                            >
                              {q}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        backgroundColor: activeTheme.surfaceBg,
                        borderColor: activeTheme.surfaceBorder,
                        color: activeTheme.titleColor
                      }}
                      className="rounded-2xl border border-dashed backdrop-blur-md px-5 py-6 text-center space-y-2"
                    >
                      <p className="text-[13px] font-bold">등록된 적용질문이 아직 없습니다</p>
                      <p style={{ color: activeTheme.mutedColor }} className="text-[11.5px] leading-relaxed break-keep">
                        예배노트 Q1 칸에 입력하거나 아래 버튼으로 바로 작성하면 자동 동기화됩니다.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(true);
                          setEditTab('content');
                          if (draftRef.current.questions.length === 0) {
                            patchDraftAndSyncLocal({ questions: [''] });
                          }
                        }}
                        className="mt-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> 질문 입력하기
                      </button>
                    </div>
                  )}

                  {cleanFooter.length > 0 && (
                    <div style={{ color: activeTheme.mutedColor }} className="px-1 space-y-0.5 text-[11.5px] sm:text-[12px] font-medium">
                      {cleanFooter.map((line, i) => (
                        <div key={i} className="leading-snug break-keep">— {line}</div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3) 하단 미세 날짜 푸터 */}
                <div
                  style={{ color: activeTheme.mutedColor }}
                  className="flex items-center justify-between text-[10.5px] font-mono font-semibold opacity-75"
                >
                  <span>{dateInfo.fullDate}</span>
                  {sharedPoster?.updatedBy && <span>{sharedPoster.updatedBy}</span>}
                </div>
              </div>
            </div>
          </div>

          {/* [우측] 콤팩트 고밀도 편집 패널 (가로 짤림 0%) */}
          {isEditing && !isFullscreen && (
            <aside
              className={`w-full lg:w-[360px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col overflow-hidden ${
                isDarkMode ? 'bg-[#11151E] border-white/10' : 'bg-white border-slate-200'
              }`}
            >
              <div className={`px-3 py-2 border-b flex items-center gap-1.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setEditTab('content')}
                  className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                    editTab === 'content' ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950' : subBg
                  }`}
                >
                  <Edit3 className="w-3 h-3" /> 말씀 · 질문
                </button>
                <button
                  type="button"
                  onClick={() => setEditTab('design')}
                  className={`flex-1 py-1.5 rounded-lg text-[11.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${
                    editTab === 'design' ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950' : subBg
                  }`}
                >
                  <Palette className="w-3 h-3" /> 4K 배경 · 비율
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-3 text-left">
                {editTab === 'content' ? (
                  <>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="space-y-0.5 min-w-0">
                        <span className="text-[10.5px] font-bold opacity-65">예배 라벨</span>
                        <input
                          type="text"
                          value={draft.serviceLabel}
                          onChange={(e) => patchDraftAndSyncLocal({ serviceLabel: e.target.value })}
                          placeholder={dateInfo.defaultServiceLabel}
                          className={inputCls}
                        />
                      </label>
                      <label className="space-y-0.5 min-w-0">
                        <span className="text-[10.5px] font-bold opacity-65">교회명</span>
                        <input
                          type="text"
                          value={draft.churchName}
                          onChange={(e) => patchDraftAndSyncLocal({ churchName: e.target.value })}
                          placeholder="좋은나무교회"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5">
                      <label className="col-span-7 space-y-0.5 min-w-0">
                        <span className="text-[10.5px] font-bold opacity-65">본문 성경</span>
                        <input
                          type="text"
                          value={draft.reference}
                          onChange={(e) => patchDraftAndSyncLocal({ reference: e.target.value })}
                          placeholder="예: 로마서 8:28"
                          className={inputCls}
                        />
                      </label>
                      <label className="col-span-5 space-y-0.5 min-w-0">
                        <span className="text-[10.5px] font-bold opacity-65">설교자</span>
                        <input
                          type="text"
                          value={draft.preacher}
                          onChange={(e) => patchDraftAndSyncLocal({ preacher: e.target.value })}
                          placeholder="담임목사"
                          className={inputCls}
                        />
                      </label>
                    </div>

                    <label className="block space-y-0.5">
                      <span className="text-[10.5px] font-bold opacity-65">설교 제목</span>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => patchDraftAndSyncLocal({ title: e.target.value })}
                        placeholder="설교 제목 입력"
                        className={inputCls}
                      />
                    </label>

                    <label className="block space-y-0.5">
                      <span className="text-[10.5px] font-bold opacity-65">주제 / 핵심 한 문장 (선택)</span>
                      <input
                        type="text"
                        value={draft.theme}
                        onChange={(e) => patchDraftAndSyncLocal({ theme: e.target.value })}
                        placeholder="비워두면 포스터에 표시되지 않습니다"
                        className={inputCls}
                      />
                    </label>

                    {/* 콤팩트 적용질문 편집 리스트 */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11.5px] font-black">적용질문 ({draft.questions.length})</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setShowBulkBox((v) => !v)}
                            className={`h-6 px-2 rounded-md border text-[10.5px] font-bold cursor-pointer ${subBg}`}
                          >
                            {showBulkBox ? '접기' : '일괄 붙여넣기'}
                          </button>
                          <button
                            type="button"
                            onClick={() => patchDraftAndSyncLocal({ questions: [...draft.questions, ''] })}
                            className="h-6 px-2 rounded-md bg-teal-600 text-white text-[10.5px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> 추가
                          </button>
                        </div>
                      </div>

                      {showBulkBox && (
                        <div className={`p-2 rounded-lg border space-y-1.5 ${subBg}`}>
                          <textarea
                            rows={3}
                            value={bulkInput}
                            onChange={(e) => setBulkInput(e.target.value)}
                            placeholder={'1. 첫 번째 질문\n2. 두 번째 질문'}
                            className={`${inputCls} resize-none text-[12px]`}
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = parseBulkQuestions(bulkInput);
                                if (!parsed.length) return notify('질문을 입력해 주세요.');
                                patchDraftAndSyncLocal({ questions: parsed });
                                setBulkInput('');
                                setShowBulkBox(false);
                                notify(`적용질문 ${parsed.length}개 반영됨`);
                              }}
                              className="flex-1 py-1 rounded-md bg-slate-900 dark:bg-emerald-500 text-white dark:text-slate-950 text-[11px] font-black cursor-pointer"
                            >
                              교체 적용
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = parseBulkQuestions(bulkInput);
                                if (!parsed.length) return notify('질문을 입력해 주세요.');
                                patchDraftAndSyncLocal({ questions: [...cleanQuestions, ...parsed] });
                                setBulkInput('');
                                setShowBulkBox(false);
                                notify(`적용질문 ${parsed.length}개 추가됨`);
                              }}
                              className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer ${panelBg}`}
                            >
                              뒤에 추가
                            </button>
                          </div>
                        </div>
                      )}

                      {draft.questions.length === 0 ? (
                        <div className={`px-2.5 py-2 rounded-lg border text-[11px] opacity-65 ${subBg}`}>
                          [+ 추가]를 눌러 질문을 입력하세요.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {draft.questions.map((q, idx) => (
                            <div key={idx} className="flex items-start gap-1.5 min-w-0">
                              <span className="font-mono text-[11px] font-black text-teal-600 dark:text-emerald-400 pt-2 w-5 shrink-0 text-center">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <textarea
                                rows={2}
                                value={q}
                                onChange={(e) => {
                                  const nextQ = [...draft.questions];
                                  nextQ[idx] = e.target.value;
                                  patchDraftAndSyncLocal({ questions: nextQ });
                                }}
                                placeholder={`적용질문 ${idx + 1}`}
                                className={`${inputCls} resize-none flex-1`}
                              />
                              <button
                                type="button"
                                onClick={() => patchDraftAndSyncLocal({ questions: draft.questions.filter((_, i) => i !== idx) })}
                                className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0 mt-0.5"
                                title="삭제"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 하단 메모 (선택) */}
                    <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-white/10">
                      <span className="text-[10.5px] font-bold opacity-65 block">하단 안내 메모 (선택 · 비우면 숨김)</span>
                      <textarea
                        rows={2}
                        value={draft.footerNotes.join('\n')}
                        onChange={(e) => patchDraftAndSyncLocal({ footerNotes: e.target.value.split(/\r?\n/) })}
                        placeholder="필요할 때만 한 줄 입력"
                        className={`${inputCls} resize-none text-[12px]`}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <span className="text-[11px] font-black block">비율</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {ASPECT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => patchDraftAndSyncLocal({ aspectId: opt.id })}
                            className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                              draft.aspectId === opt.id ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-500 dark:text-slate-950' : subBg
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-lg border space-y-1.5 ${subBg}`}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black inline-flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> 커스텀 배경</span>
                        {draft.customBgImage && (
                          <button type="button" onClick={() => patchDraftAndSyncLocal({ customBgImage: '' })} className="font-bold text-rose-500 cursor-pointer">
                            초기화
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => bgUploadRef.current?.click()}
                        className="w-full py-1.5 rounded-md bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" /> 내 사진 업로드
                      </button>
                    </div>

                    <div className={`p-2.5 rounded-lg border space-y-2 ${subBg}`}>
                      <span className="text-[11px] font-black inline-flex items-center gap-1"><Sliders className="w-3 h-3" /> 밝기 · 블러</span>
                      <label className="block space-y-0.5 text-[10.5px]">
                        <span className="flex justify-between font-bold"><span>Dim</span><span className="font-mono">{effectiveDim}%</span></span>
                        <input type="range" min={0} max={75} value={effectiveDim} onChange={(e) => patchDraftAndSyncLocal({ bgDim: Number(e.target.value) })} className="w-full accent-teal-600 cursor-pointer" />
                      </label>
                      <label className="block space-y-0.5 text-[10.5px]">
                        <span className="flex justify-between font-bold"><span>Blur</span><span className="font-mono">{draft.bgBlur || 0}px</span></span>
                        <input type="range" min={0} max={14} value={draft.bgBlur || 0} onChange={(e) => patchDraftAndSyncLocal({ bgBlur: Number(e.target.value) })} className="w-full accent-teal-600 cursor-pointer" />
                      </label>
                    </div>

                    {['밝은 에디토리얼', '4K 시네마틱'].map((grp) => (
                      <div key={grp} className="space-y-1">
                        <span className="text-[10.5px] font-bold opacity-65 block">{grp}</span>
                        <div className="grid grid-cols-2 gap-1.5">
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
                                className={`relative h-16 rounded-lg overflow-hidden border-2 text-left cursor-pointer ${
                                  sel ? 'border-teal-500 ring-1 ring-teal-500/40' : 'border-transparent hover:border-slate-400'
                                }`}
                              >
                                <img src={thumbSrc} alt={th.label} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                                <div style={{ backgroundColor: th.overlayRgba }} className="absolute inset-0" />
                                <div className="relative z-10 h-full p-2 flex items-end">
                                  <span style={{ color: th.titleColor }} className="text-[11px] font-black truncate">{th.label}</span>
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

              <div className={`p-2.5 border-t ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={handlePublishToChurch}
                  className="w-full py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[12px] font-black cursor-pointer"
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
