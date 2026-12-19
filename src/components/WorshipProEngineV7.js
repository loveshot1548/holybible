// src/components/WorshipProEngineV7.js
// 해성교회 예배 자막·송출 스튜디오 Pro v7 핵심 엔진 모듈
// 1. PC 방송실 전용 오프라인 로컬 미디어 폴더 마운트 (File System Access API + IndexedDB 핸들 저장 · localStorage 0B)
// 2. 스마트 찬양 악보 자동 분할기 (Canvas 휘도 투영 알고리즘 + 절단선 드래그 + 고대비/다크반전 + 가사 OCR)
// 3. 예배 프로필 프리셋 완전 저장 & 주간 변수 10초 빠른 채우기 (기도자·설교·본문·찬양·광고 일괄 치환)
// 4. 레이어 칸 쪼개기 프로 (단일 / 좌우 / 상하 / L자 방송형 3분할 / 2x2 4분할 / PIP + 칸별 독립 소스)
// 5. 슬라이드 포커스 인·아웃 (Spotlight / Focus In / Focus Out / Cinema / Ken Burns)
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  BookOpen,
  BookmarkPlus,
  Check,
  Clock,
  Copy,
  Film,
  Focus,
  FolderOpen,
  HardDrive,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Music,
  Play,
  RefreshCw,
  Save,
  Scissors,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  Wifi,
  WifiOff,
  X
} from 'lucide-react';

// =====================================================================
// 1. PC 로컬 미디어 폴더 마운트 엔진 (File System Access API + IDB)
// =====================================================================
const FOLDER_IDB_NAME = 'haesung_worship_local_folder_v7';
const FOLDER_IDB_STORE = 'handles';
const FOLDER_HANDLE_KEY = 'pc_media_root';

export const WORSHIP_PROFILES_V7_KEY = 'haesung_worship_profiles_v7';

function openFolderHandleDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB 미지원'));
    const req = indexedDB.open(FOLDER_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FOLDER_IDB_STORE)) {
        db.createObjectStore(FOLDER_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDirectoryHandleToIdb(handle) {
  if (!handle) return false;
  try {
    const db = await openFolderHandleDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(FOLDER_IDB_STORE, 'readwrite');
      tx.objectStore(FOLDER_IDB_STORE).put(handle, FOLDER_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch (_) {
    return false;
  }
}

export async function loadSavedDirectoryHandle() {
  try {
    const db = await openFolderHandleDb();
    const handle = await new Promise((resolve) => {
      const tx = db.transaction(FOLDER_IDB_STORE, 'readonly');
      const req = tx.objectStore(FOLDER_IDB_STORE).get(FOLDER_HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return handle || null;
  } catch (_) {
    return null;
  }
}

export async function clearSavedDirectoryHandle() {
  try {
    const db = await openFolderHandleDb();
    await new Promise((resolve) => {
      const tx = db.transaction(FOLDER_IDB_STORE, 'readwrite');
      tx.objectStore(FOLDER_IDB_STORE).delete(FOLDER_HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch (_) {}
}

export function isLocalFolderApiSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export async function verifyDirectoryPermission(handle, writeAccess = false) {
  if (!handle) return false;
  try {
    const opts = { mode: writeAccess ? 'readwrite' : 'read' };
    if ((await handle.queryPermission(opts)) === 'granted') return true;
    if ((await handle.requestPermission(opts)) === 'granted') return true;
    return false;
  } catch (_) {
    return false;
  }
}

export async function pickLocalMediaDirectory() {
  if (!isLocalFolderApiSupported()) {
    throw new Error('PC Chrome 또는 Edge 브라우저에서만 로컬 폴더 직접 연결을 지원합니다.');
  }
  let dirHandle = null;
  try {
    dirHandle = await window.showDirectoryPicker({ id: 'haesung_worship_media', mode: 'readwrite' });
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    dirHandle = await window.showDirectoryPicker({ id: 'haesung_worship_media', mode: 'read' });
  }
  if (dirHandle) {
    await saveDirectoryHandleToIdb(dirHandle);
  }
  return dirHandle;
}

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv)$/i;
const IMAGE_EXT_RE = /\.(jpg|jpeg|png|webp|gif|bmp)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|m4a|ogg|aac|flac)$/i;
const DOC_EXT_RE = /\.(pptx|pdf)$/i;
const SCORE_DIR_RE = /(악보|score|sheet|찬양)/i;

export async function scanLocalMediaDirectory(dirHandle) {
  const catalog = {
    folderName: dirHandle?.name || '로컬 폴더',
    videos: [],
    images: [],
    audio: [],
    scores: [],
    docs: [],
    presets: [],
    byPath: {},
    scannedAt: Date.now()
  };
  if (!dirHandle) return catalog;

  async function walk(handle, prefix = '', depth = 0) {
    if (depth > 2) return;
    for await (const [name, entry] of handle.entries()) {
      if (name.startsWith('.') || name === 'Thumbs.db') continue;
      const relPath = prefix ? `${prefix}/${name}` : name;
      if (entry.kind === 'directory') {
        await walk(entry, relPath, depth + 1);
      } else if (entry.kind === 'file') {
        try {
          const file = await entry.getFile();
          const baseItem = {
            id: `lm_${relPath}`,
            name,
            label: name.replace(/\.[^.]+$/, ''),
            relPath,
            folder: prefix || '루트',
            size: file.size || 0,
            lastModified: file.lastModified || 0
          };
          if (VIDEO_EXT_RE.test(name)) {
            const url = URL.createObjectURL(file);
            const item = { ...baseItem, kind: 'video', url };
            catalog.videos.push(item);
            catalog.byPath[relPath] = item;
          } else if (IMAGE_EXT_RE.test(name)) {
            const url = URL.createObjectURL(file);
            const isScore = SCORE_DIR_RE.test(prefix) || SCORE_DIR_RE.test(name);
            const item = { ...baseItem, kind: isScore ? 'score' : 'image', url };
            catalog.images.push(item);
            if (isScore) catalog.scores.push(item);
            catalog.byPath[relPath] = item;
          } else if (AUDIO_EXT_RE.test(name)) {
            const url = URL.createObjectURL(file);
            const item = { ...baseItem, kind: 'audio', url };
            catalog.audio.push(item);
            catalog.byPath[relPath] = item;
          } else if (DOC_EXT_RE.test(name)) {
            const ext = name.split('.').pop().toLowerCase();
            const item = { ...baseItem, kind: ext, fileObj: file };
            catalog.docs.push(item);
            if (SCORE_DIR_RE.test(prefix) || SCORE_DIR_RE.test(name)) {
              catalog.scores.push(item);
            }
            catalog.byPath[relPath] = item;
          } else if (/\.json$/i.test(name)) {
            try {
              const text = await file.text();
              const parsed = JSON.parse(text);
              if (parsed && Array.isArray(parsed.cues)) {
                catalog.presets.push({ ...baseItem, kind: 'preset', preset: parsed });
              }
            } catch (_) {}
          }
        } catch (_) {}
      }
    }
  }

  await walk(dirHandle, '', 0);
  const sortKo = (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true });
  catalog.videos.sort(sortKo);
  catalog.images.sort(sortKo);
  catalog.audio.sort(sortKo);
  catalog.scores.sort(sortKo);
  catalog.docs.sort(sortKo);
  catalog.presets.sort(sortKo);
  return catalog;
}

export function revokeLocalCatalogUrls(catalog) {
  if (!catalog || !catalog.byPath) return;
  Object.values(catalog.byPath).forEach((item) => {
    if (item?.url && String(item.url).startsWith('blob:')) {
      try { URL.revokeObjectURL(item.url); } catch (_) {}
    }
  });
}

export async function savePresetJsonToLocalFolder(dirHandle, presetObj) {
  if (!dirHandle || !presetObj) return false;
  try {
    const ok = await verifyDirectoryPermission(dirHandle, true);
    if (!ok) return false;
    const subDir = await dirHandle.getDirectoryHandle('presets', { create: true });
    const safeName = String(presetObj.name || 'worship_preset')
      .replace(/[\\/:*?"<>|]/g, '_')
      .trim();
    const fileHandle = await subDir.getFileHandle(`${safeName}.json`, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(presetObj, null, 2));
    await writable.close();
    return true;
  } catch (_) {
    return false;
  }
}

export function rebindStyleLocalMedia(styleObj, catalog) {
  if (!styleObj || !catalog?.byPath) return styleObj;
  let next = styleObj;
  if (styleObj.bgLocalPath && catalog.byPath[styleObj.bgLocalPath]) {
    const found = catalog.byPath[styleObj.bgLocalPath];
    if (found.kind === 'video') {
      next = { ...next, bgType: 'video', bgVideo: found.url };
    } else {
      next = { ...next, bgType: 'image', bgImage: found.url };
    }
  }
  return next;
}

export function rebindCuesLocalMedia(cuesList, catalog) {
  if (!Array.isArray(cuesList) || !catalog?.byPath) return cuesList;
  return cuesList.map((cue) => {
    const nextCueStyle = cue.style ? rebindStyleLocalMedia(cue.style, catalog) : cue.style;
    const nextSlides = (cue.slides || []).map((sl) => {
      let s = sl;
      if (s.slideStyle) {
        s = { ...s, slideStyle: rebindStyleLocalMedia(s.slideStyle, catalog) };
      }
      if (s.videoLocalPath && catalog.byPath[s.videoLocalPath]) {
        s = { ...s, videoType: 'mp4', videoUrl: catalog.byPath[s.videoLocalPath].url };
      }
      if (s.imageLocalPath && catalog.byPath[s.imageLocalPath]) {
        s = { ...s, image: catalog.byPath[s.imageLocalPath].url, thumb: catalog.byPath[s.imageLocalPath].url };
      }
      return s;
    });
    return { ...cue, style: nextCueStyle, slides: nextSlides };
  });
}

export function formatFileBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n}B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)}KB`;
  return `${(n / (1024 * 1024)).toFixed(1)}MB`;
}

// =====================================================================
// 2. 슬라이드 포커스 인/아웃 & 레이어 칸 쪼개기 확장 기본값/유틸
// =====================================================================
export const FOCUS_MODES = [
  { id: 'normal', label: '기본 균형', desc: '배경과 자막을 자연스럽게 균형 표시' },
  { id: 'focus_in', label: '포커스 IN', desc: '배경 블러·어둡기 강화 + 자막 줌인 강조' },
  { id: 'focus_out', label: '포커스 OUT', desc: '자막 부드럽게 숨김 + 배경·모션 100% 개방' },
  { id: 'cinema', label: '시네마', desc: '상하단 레터박스 + 영화관 자막 몰입 구도' }
];

export const MULTI_ZONE_LAYOUTS = [
  { id: 'single', label: '단일(1)', zones: 1 },
  { id: 'lr', label: '좌우(2)', zones: 2 },
  { id: 'tb', label: '상하(2)', zones: 2 },
  { id: 'l_frame', label: 'L자방송(3)', zones: 3 },
  { id: 'cross', label: '4분할(4)', zones: 4 },
  { id: 'pip', label: 'PIP창(2)', zones: 2 }
];

export const ZONE_SOURCE_OPTIONS = [
  { id: 'jubo', label: '주보 프리뷰' },
  { id: 'notice', label: '공지 · 카운트다운' },
  { id: 'clock', label: '대형 시계 · 타이머' },
  { id: 'verse_card', label: '오늘의 말씀 카드' },
  { id: 'invite', label: '모바일 초청장' },
  { id: 'promo', label: '대기 · 홍보영상' },
  { id: 'logo', label: '해성교회 로고' }
];

export function computeFocusOverlayParams(st = {}) {
  const mode = st.focusMode || 'normal';
  const durMs = Math.max(200, Math.min(2400, Number(st.focusDurationMs) || 650));
  const baseDim = Number(st.bgDim) || 0;
  const baseBlur = Number(st.focusBlur) || 0;
  const baseVig = Number(st.focusVignette) || 0;

  if (mode === 'focus_in') {
    return {
      mode,
      durMs,
      bgBlurPx: Math.max(6, baseBlur || 8),
      bgDimPct: Math.min(82, baseDim + 26),
      vignettePct: Math.max(52, baseVig || 58),
      textOpacity: 1,
      textScale: 1.055,
      bgScale: 1.04,
      letterbox: false
    };
  }
  if (mode === 'focus_out') {
    return {
      mode,
      durMs,
      bgBlurPx: 0,
      bgDimPct: Math.max(0, baseDim - 18),
      vignettePct: 0,
      textOpacity: 0,
      textScale: 0.94,
      bgScale: 1.0,
      letterbox: false
    };
  }
  if (mode === 'cinema') {
    return {
      mode,
      durMs,
      bgBlurPx: Math.max(2, baseBlur),
      bgDimPct: Math.min(72, baseDim + 16),
      vignettePct: Math.max(40, baseVig || 45),
      textOpacity: 1,
      textScale: 0.98,
      bgScale: 1.02,
      letterbox: true
    };
  }
  return {
    mode: 'normal',
    durMs,
    bgBlurPx: baseBlur,
    bgDimPct: baseDim,
    vignettePct: baseVig,
    textOpacity: 1,
    textScale: 1,
    bgScale: 1,
    letterbox: false
  };
}

// =====================================================================
// 3. 주간 변수 빠른 치환 엔진 (Weekly Quick-Fill)
// =====================================================================
export const DEFAULT_WEEKLY_VARS = {
  dateLabel: '',
  sermonTitle: '',
  sermonRef: '',
  preacher: '',
  prayerName: '',
  offeringName: '',
  noticeText: ''
};

function replaceVarTokens(text, vars) {
  if (!text) return text;
  let out = String(text);
  const map = {
    '{{날짜}}': vars.dateLabel,
    '{{설교제목}}': vars.sermonTitle,
    '{{설교본문}}': vars.sermonRef,
    '{{설교자}}': vars.preacher,
    '{{대표기도}}': vars.prayerName,
    '{{기도자}}': vars.prayerName,
    '{{헌금위원}}': vars.offeringName,
    '{{주간광고}}': vars.noticeText
  };
  Object.entries(map).forEach(([token, val]) => {
    if (val && String(val).trim()) {
      out = out.split(token).join(String(val).trim());
    }
  });
  return out;
}

export function applyWeeklyVariablesToCues(cuesList, vars, bibleSearchFn) {
  if (!Array.isArray(cuesList)) return cuesList;
  const v = { ...DEFAULT_WEEKLY_VARS, ...(vars || {}) };

  return cuesList.map((cue) => {
    const titleStr = String(cue.title || '');
    const isPrayerCue = /기도/.test(titleStr) && !/주기도문/.test(titleStr) && !/헌금/.test(titleStr);
    const isOfferingCue = /헌금|봉헌/.test(titleStr);
    const isBibleCue = cue.type === 'bible' || /성경봉독|오늘의 말씀|말씀\s*·\s*성경/.test(titleStr);
    const isSermonTitleCue = !isBibleCue && /설교|말씀 선포/.test(titleStr);
    const isNoticeCue = /광고|소식/.test(titleStr);

    // 성경 구절이 입력되었고 성경봉독 순서라면 실제 성경 본문 슬라이드로 자동 치환 (배경/테마 100% 보존!)
    if (isBibleCue && v.sermonRef && typeof bibleSearchFn === 'function') {
      const found = bibleSearchFn(v.sermonRef);
      if (found && found.slides?.length > 0) {
        const firstSlideStyle = cue.slides?.[0]?.slideStyle;
        const firstAction = cue.slides?.[0]?.action;
        const rebuiltSlides = found.slides.map((bs, idx) => ({
          ...bs,
          header: v.sermonTitle ? `${v.sermonTitle} · ${bs.header}` : bs.header,
          sub: v.preacher ? `${bs.sub} · ${v.preacher}` : bs.sub,
          ...(idx === 0 && firstSlideStyle ? { slideStyle: firstSlideStyle } : {}),
          ...(idx === 0 && firstAction ? { action: firstAction } : {})
        }));
        return {
          ...cue,
          title: v.sermonTitle ? `말씀 · ${v.sermonTitle} (${found.refLabel || v.sermonRef})` : found.title,
          slides: rebuiltSlides
        };
      }
    }

    const tokenCleanupRe = new RegExp('\\{\\{[^}]+\\}\\}', 'g');
    const nextSlides = (cue.slides || []).map((sl, idx) => {
      let header = replaceVarTokens(sl.header || '', v);
      let text = replaceVarTokens(sl.text || '', v);
      let sub = replaceVarTokens(sl.sub || '', v);

      if (isPrayerCue && v.prayerName) {
        sub = `기도: ${v.prayerName}`;
      }
      if (isOfferingCue && v.offeringName) {
        sub = `헌금 위원 · 봉헌 기도: ${v.offeringName}`;
      }
      if (isSermonTitleCue && idx === 0) {
        if (v.sermonTitle) text = v.sermonTitle;
        else if (text.includes('{{설교제목}}')) text = '오늘의 말씀';
        const metaParts = [v.sermonRef, v.preacher].filter(Boolean);
        if (metaParts.length > 0) sub = metaParts.join(' · ');
        else if (sub.includes('{{')) sub = '';
      } else if (isBibleCue && idx === 0) {
        if (v.sermonTitle) header = v.sermonTitle;
        if (v.preacher) sub = `${v.sermonRef || sub || ''} · ${v.preacher}`.replace(/^ · /, '');
      }
      header = header.replace(tokenCleanupRe, '').replace(/^\s*·\s*|\s*·\s*$/g, '').trim();
      text = text.replace(tokenCleanupRe, '').trim();
      sub = sub.replace(tokenCleanupRe, '').replace(/^\s*·\s*|\s*·\s*$/g, '').trim();
      if (isNoticeCue && idx === 0 && v.noticeText) {
        text = v.noticeText;
      }
      if (idx === 0 && v.dateLabel && /환영|부름|주일영광|오프닝/.test(titleStr)) {
        sub = v.dateLabel;
      }

      return { ...sl, header, text, sub };
    });

    return { ...cue, slides: nextSlides };
  });
}

// =====================================================================
// 4. 스마트 찬양 악보 자동 분할기 (Canvas 수평 여백 분석 + 드래그 절단 + 다크 반전 + OCR)
// =====================================================================
function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('악보 이미지를 불러올 수 없습니다.'));
    img.src = src;
  });
}

export function detectScoreCutLines(img, systemsPerSlide = 2) {
  const w = Math.min(600, img.naturalWidth || img.width || 600);
  const h = Math.round(((img.naturalHeight || img.height || 800) / Math.max(1, img.naturalWidth || img.width || 600)) * w);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h).data;
  const rowDensity = new Float32Array(h);
  const marginX = Math.floor(w * 0.05);
  const sampleW = Math.max(1, w - marginX * 2);

  for (let y = 0; y < h; y++) {
    let dark = 0;
    const rowOff = y * w * 4;
    for (let x = marginX; x < w - marginX; x++) {
      const idx = rowOff + x * 4;
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      if (lum < 215) dark++;
    }
    rowDensity[y] = dark / sampleW;
  }

  // 스무딩 후 잉크가 있는 수평 밴드(제목 / 오선+가사 단) 추출
  const bands = [];
  let inBand = false;
  let bStart = 0;
  const threshold = 0.012;
  const minGap = Math.max(8, Math.floor(h * 0.014));

  for (let y = 0; y < h; y++) {
    const hasInk = rowDensity[y] > threshold;
    if (hasInk && !inBand) {
      inBand = true;
      bStart = y;
    } else if (!hasInk && inBand) {
      let gapEnd = y;
      while (gapEnd < h && rowDensity[gapEnd] <= threshold) gapEnd++;
      if (gapEnd - y >= minGap || gapEnd >= h) {
        if (y - bStart >= Math.max(10, Math.floor(h * 0.018))) {
          bands.push({ start: bStart, end: y });
        }
        inBand = false;
        y = gapEnd - 1;
      }
    }
  }
  if (inBand && h - bStart >= 12) bands.push({ start: bStart, end: h });

  // 제목(최상단 얇은 밴드)은 첫 번째 단에 붙이고, 실제 악보 단만 그룹화
  const mergedSystems = [];
  bands.forEach((b, idx) => {
    const bh = b.end - b.start;
    if (idx === 0 && bh < h * 0.08 && bands.length > 1) {
      // 제목 영역은 다음 단과 합치기 위해 보류
      return;
    }
    // 가사가 오선 바로 아래 분리된 작은 밴드면 직전 단에 병합
    if (mergedSystems.length > 0 && bh < h * 0.055 && b.start - mergedSystems[mergedSystems.length - 1].end < h * 0.045) {
      mergedSystems[mergedSystems.length - 1].end = b.end;
    } else {
      mergedSystems.push({ ...b });
    }
  });

  if (mergedSystems.length <= systemsPerSlide) {
    // 여백 검출이 부족하면 화면 비율 기반 균등 분할 제안
    const aspect = h / Math.max(1, w);
    const estSlices = Math.max(2, Math.min(5, Math.round(aspect * (systemsPerSlide === 1 ? 2.4 : 1.5))));
    return Array.from({ length: estSlices - 1 }, (_, i) => +((i + 1) / estSlices).toFixed(4));
  }

  const cuts = [];
  for (let i = systemsPerSlide; i < mergedSystems.length; i += systemsPerSlide) {
    const prevEnd = mergedSystems[i - 1].end;
    const nextStart = mergedSystems[i].start;
    const midY = (prevEnd + nextStart) / 2;
    cuts.push(+(midY / h).toFixed(4));
  }
  canvas.width = 0;
  canvas.height = 0;
  return cuts.filter((c) => c > 0.06 && c < 0.94);
}

async function renderSlicedScoreImages(img, cutRatios, enhanceMode = 'enhance') {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const sortedCuts = [0, ...[...cutRatios].filter((c) => c > 0.02 && c < 0.98).sort((a, b) => a - b), 1];
  const results = [];

  for (let i = 0; i < sortedCuts.length - 1; i++) {
    const y0 = Math.round(sortedCuts[i] * srcH);
    const y1 = Math.round(sortedCuts[i + 1] * srcH);
    const sliceH = Math.max(20, y1 - y0);

    // 16:9 고화질(1600x900) 캔버스에 여백 정중앙 맞춤 배치
    const outW = 1600;
    const outH = 900;
    const padX = 48;
    const padY = 36;
    const fitScale = Math.min((outW - padX * 2) / srcW, (outH - padY * 2) / sliceH);
    const drawW = Math.round(srcW * fitScale);
    const drawH = Math.round(sliceH * fitScale);
    const dx = Math.round((outW - drawW) / 2);
    const dy = Math.round((outH - drawH) / 2);

    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    ctx.fillStyle = enhanceMode === 'dark_invert' ? '#0A0D14' : '#FFFFFF';
    ctx.fillRect(0, 0, outW, outH);

    // 임시 캔버스에 조각 추출 후 대비/다크반전 픽셀 처리
    const tmp = document.createElement('canvas');
    tmp.width = drawW;
    tmp.height = drawH;
    const tctx = tmp.getContext('2d');
    tctx.fillStyle = '#FFFFFF';
    tctx.fillRect(0, 0, drawW, drawH);
    tctx.drawImage(img, 0, y0, srcW, sliceH, 0, 0, drawW, drawH);

    // OCR 전용 고대비(흰배경+검은글자) 원본 스냅샷 확보 (다크 반전 시에도 한글 OCR 정확도 유지)
    const ocrUrl = tmp.toDataURL('image/jpeg', 0.85);

    if (enhanceMode === 'enhance' || enhanceMode === 'dark_invert') {
      const imgData = tctx.getImageData(0, 0, drawW, drawH);
      const px = imgData.data;
      for (let p = 0; p < px.length; p += 4) {
        const lum = 0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2];
        if (enhanceMode === 'enhance') {
          if (lum > 218) {
            px[p] = 255; px[p + 1] = 255; px[p + 2] = 255;
          } else {
            const v = Math.max(0, Math.min(255, Math.round((lum - 128) * 1.45 + 110)));
            px[p] = v; px[p + 1] = v; px[p + 2] = v;
          }
        } else {
          if (lum > 215) {
            px[p] = 10; px[p + 1] = 13; px[p + 2] = 20;
          } else {
            const inv = Math.max(10, Math.min(250, Math.round(255 - lum * 0.92)));
            px[p] = inv; px[p + 1] = Math.min(252, inv + 2); px[p + 2] = Math.min(255, inv + 6);
          }
        }
      }
      tctx.putImageData(imgData, 0, 0);
    }

    ctx.drawImage(tmp, dx, dy);
    const fullUrl = c.toDataURL('image/jpeg', 0.88);

    const th = document.createElement('canvas');
    th.width = 320;
    th.height = 180;
    th.getContext('2d').drawImage(c, 0, 0, 320, 180);
    const thumbUrl = th.toDataURL('image/jpeg', 0.65);

    tmp.width = 0;
    c.width = 0;
    th.width = 0;
    results.push({ fullUrl, thumbUrl, ocrUrl, idx: i });
  }
  return results;
}

export function SmartScoreSlicerModal({ isOpen, onClose, onConfirmSlices, runOcrFn, initialScoreUrl = '', initialTitle = '' }) {
  const [scoreSrc, setScoreSrc] = useState(initialScoreUrl);
  const [songName, setSongName] = useState(initialTitle || '찬양 악보');
  const [cutLines, setCutLines] = useState([]);
  const [systemsPerSlide, setSystemsPerSlide] = useState(2);
  const [enhanceMode, setEnhanceMode] = useState('enhance'); // 'original' | 'enhance' | 'dark_invert'
  const [runAutoOcr, setRunAutoOcr] = useState(true);
  const [busyMsg, setBusyMsg] = useState('');
  const [draggingCutIdx, setDraggingCutIdx] = useState(-1);

  const imgObjRef = useRef(null);
  const stageRef = useRef(null);
  const fileInputRef = useRef(null);

  const analyzeImageSrc = useCallback(async (srcUrl, perSlide) => {
    if (!srcUrl) return;
    try {
      const img = await loadImageElement(srcUrl);
      imgObjRef.current = img;
      const autoCuts = detectScoreCutLines(img, perSlide);
      setCutLines(autoCuts);
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    if (initialScoreUrl) {
      setScoreSrc(initialScoreUrl);
      if (initialTitle) setSongName(initialTitle);
      analyzeImageSrc(initialScoreUrl, systemsPerSlide);
    } else {
      setScoreSrc('');
      setSongName(initialTitle || '찬양 악보');
      setCutLines([]);
      imgObjRef.current = null;
    }
  }, [isOpen, initialScoreUrl, initialTitle, systemsPerSlide, analyzeImageSrc]);

  if (!isOpen) return null;

  const handleFilePick = (file) => {
    if (!file) return;
    setSongName(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      setScoreSrc(url);
      analyzeImageSrc(url, systemsPerSlide);
    };
    reader.readAsDataURL(file);
  };

  const applyEvenSplit = (nSlices) => {
    const cuts = Array.from({ length: nSlices - 1 }, (_, i) => +((i + 1) / nSlices).toFixed(4));
    setCutLines(cuts);
  };

  const handleStagePointerMove = (e) => {
    if (draggingCutIdx < 0 || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const ratio = Math.max(0.04, Math.min(0.96, (e.clientY - rect.top) / Math.max(1, rect.height)));
    setCutLines((prev) => prev.map((v, idx) => (idx === draggingCutIdx ? +ratio.toFixed(4) : v)));
  };

  const handleStageClickAddCut = (e) => {
    if (draggingCutIdx >= 0 || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const ratio = +Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / Math.max(1, rect.height))).toFixed(4);
    if (cutLines.some((c) => Math.abs(c - ratio) < 0.03)) return;
    setCutLines((prev) => [...prev, ratio].sort((a, b) => a - b));
  };

  const handleExecuteSlice = async () => {
    if (!imgObjRef.current) return;
    setBusyMsg('16:9 고화질 악보 조각 생성 중...');
    try {
      const pieces = await renderSlicedScoreImages(imgObjRef.current, cutLines, enhanceMode);
      const slides = [];
      for (let i = 0; i < pieces.length; i++) {
        let captionText = '';
        if (runAutoOcr && typeof runOcrFn === 'function') {
          setBusyMsg(`방송용 한글 가사 OCR 추출 중 (${i + 1}/${pieces.length})...`);
          // 다크 반전일 경우 OCR 정확도를 위해 원본 조각 기준 또는 그대로 인식
          captionText = await runOcrFn(pieces[i].ocrUrl || pieces[i].fullUrl);
        }
        slides.push({
          id: `score_${Date.now()}_${i}`,
          header: '',
          text: '',
          sub: '',
          image: pieces[i].fullUrl,
          thumb: pieces[i].thumbUrl,
          captionText
        });
      }
      onConfirmSlices(songName.trim() || '찬양 악보', slides);
      onClose();
    } finally {
      setBusyMsg('');
    }
  };

  const sortedCuts = [...cutLines].sort((a, b) => a - b);
  const totalSlices = sortedCuts.length + 1;

  return (
    <div
      className="fixed inset-0 z-[950] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onPointerMove={handleStagePointerMove}
      onPointerUp={() => setDraggingCutIdx(-1)}
    >
      <div className="w-full max-w-[1040px] max-h-[92dvh] rounded-2xl bg-[#10141D] border border-[#2B3345] shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* 모달 헤더 */}
        <div className="h-12 px-4 border-b border-[#242B3A] bg-[#141925] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[13.5px] font-black text-white truncate">스마트 찬양 악보 자동 분할기 (Pro v7)</span>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black">
              여백 자동 감지 · 16:9 최적화 · 다크 반전
            </span>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문: 좌측 악보 절단 캔버스 + 우측 제어 패널 */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-8 bg-[#090B10] overflow-y-auto p-4 flex flex-col items-center justify-start border-b lg:border-b-0 lg:border-r border-[#242B3A]">
            {!scoreSrc ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-w-[520px] my-auto py-16 px-6 rounded-2xl border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-[#111622] flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-colors"
              >
                <Upload className="w-10 h-10 text-emerald-400" />
                <div className="text-[14px] font-black text-white">A4 세로 찬양 악보 이미지를 올려주세요</div>
                <p className="text-[12px] text-slate-400 leading-relaxed">
                  오선지 단 사이의 흰 여백을 자동 분석해 16:9 본당 TV에 딱 맞는<br />
                  슬라이드로 자동 분할하고, 유튜브/OBS용 가사 자막까지 한 번에 추출합니다.
                </p>
                <span className="px-4 py-2 rounded-lg bg-emerald-500 text-black text-[12px] font-black">
                  악보 이미지 선택 (JPG · PNG · WebP)
                </span>
              </div>
            ) : (
              <div className="w-full max-w-[620px] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>악보 위를 클릭하면 절단선 추가 · 빨간 핸들을 위아래로 드래그해 미세 조정</span>
                  <span className="font-mono font-black text-emerald-300">총 {totalSlices}장 생성 예정</span>
                </div>
                <div
                  ref={stageRef}
                  onClick={handleStageClickAddCut}
                  className="relative w-full rounded-xl overflow-hidden border border-[#2D3548] bg-white select-none cursor-crosshair shadow-xl"
                >
                  <img
                    src={scoreSrc}
                    alt="악보 미리보기"
                    draggable={false}
                    style={{
                      filter:
                        enhanceMode === 'dark_invert'
                          ? 'invert(0.93) contrast(1.25)'
                          : enhanceMode === 'enhance'
                          ? 'contrast(1.35) brightness(1.04)'
                          : 'none'
                    }}
                    className="w-full h-auto block pointer-events-none"
                  />

                  {/* 슬라이드 영역 번호 뱃지 */}
                  {[0, ...sortedCuts].map((startRatio, sIdx) => {
                    const endRatio = sortedCuts[sIdx] ?? 1;
                    const midRatio = (startRatio + endRatio) / 2;
                    return (
                      <div
                        key={`zone_${sIdx}`}
                        style={{
                          top: `${startRatio * 100}%`,
                          height: `${(endRatio - startRatio) * 100}%`,
                          backgroundColor: sIdx % 2 === 0 ? 'rgba(16, 185, 129, 0.06)' : 'rgba(59, 130, 246, 0.06)'
                        }}
                        className="absolute inset-x-0 pointer-events-none"
                      >
                        <span
                          style={{ top: `${((midRatio - startRatio) / Math.max(0.01, endRatio - startRatio)) * 100}%` }}
                          className="absolute left-2 -translate-y-1/2 px-2 py-0.5 rounded bg-black/80 text-amber-300 text-[10.5px] font-black shadow"
                        >
                          슬라이드 {sIdx + 1}
                        </span>
                      </div>
                    );
                  })}

                  {/* 드래그 가능한 빨간 절단선 */}
                  {cutLines.map((ratio, idx) => (
                    <div
                      key={`cut_${idx}`}
                      style={{ top: `${ratio * 100}%` }}
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setDraggingCutIdx(idx);
                      }}
                      className="absolute inset-x-0 -translate-y-1/2 h-6 flex items-center cursor-ns-resize z-20 group"
                    >
                      <div className="w-full border-t-2 border-dashed border-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
                      <div className="absolute right-2 flex items-center gap-1 bg-rose-600 text-white px-2 py-0.5 rounded-full text-[10px] font-black shadow-lg">
                        <span>절단 {idx + 1}</span>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setCutLines((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="hover:text-amber-300 cursor-pointer"
                          title="절단선 삭제"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 우측 설정 패널 */}
          <div className="lg:col-span-4 p-4 bg-[#121622] overflow-y-auto space-y-4 text-[12px]">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleFilePick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 block">찬양 곡명 (순서 이름)</label>
              <input
                type="text"
                value={songName}
                onChange={(e) => setSongName(e.target.value)}
                placeholder="예: 주 품에 품으소서"
                className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white font-bold outline-none focus:border-emerald-400"
              />
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-9 rounded-lg bg-[#1A2233] hover:bg-[#232E45] border border-[#323E57] text-sky-300 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> {scoreSrc ? '다른 악보 이미지 불러오기' : '악보 이미지 불러오기'}
            </button>

            {/* 자동 분할 프리셋 */}
            <div className="space-y-2 pt-2 border-t border-[#242B3A]">
              <span className="text-[11px] font-black text-amber-300 block">자동 단(System) 자르기 기준</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSystemsPerSlide(2);
                    if (scoreSrc) analyzeImageSrc(scoreSrc, 2);
                  }}
                  className={`h-8 rounded-lg text-[11px] font-black cursor-pointer border ${
                    systemsPerSlide === 2 ? 'bg-amber-400 text-black border-amber-400' : 'bg-[#0B0E15] border-[#2B3345] text-slate-300'
                  }`}
                >
                  자동 2단씩 (16:9 추천)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSystemsPerSlide(1);
                    if (scoreSrc) analyzeImageSrc(scoreSrc, 1);
                  }}
                  className={`h-8 rounded-lg text-[11px] font-black cursor-pointer border ${
                    systemsPerSlide === 1 ? 'bg-amber-400 text-black border-amber-400' : 'bg-[#0B0E15] border-[#2B3345] text-slate-300'
                  }`}
                >
                  자동 1단씩 (초대형 악보)
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1 text-[10.5px]">
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => applyEvenSplit(n)}
                    className="h-7 rounded bg-[#1A2030] hover:bg-[#262F45] text-slate-200 font-bold cursor-pointer"
                  >
                    균등 {n}장
                  </button>
                ))}
              </div>
            </div>

            {/* 악보 시인성 보정 */}
            <div className="space-y-2 pt-2 border-t border-[#242B3A]">
              <span className="text-[11px] font-black text-emerald-300 block">예배당 TV · LED 시인성 보정</span>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { id: 'enhance', label: '고대비 선명화 (추천)', desc: '회색 스캔 노이즈 제거 · 음표와 가사 또렷하게' },
                  { id: 'dark_invert', label: '다크 모드 반전 (눈부심 0%)', desc: '검은 배경에 흰 악보 — 어두운 본당 LED 최적' },
                  { id: 'original', label: '원본 색감 유지', desc: '컬러 일러스트 악보에 적합' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEnhanceMode(opt.id)}
                    className={`p-2 rounded-lg border text-left cursor-pointer ${
                      enhanceMode === opt.id
                        ? 'bg-emerald-500/15 border-emerald-400 text-white'
                        : 'bg-[#0B0E15] border-[#252C3D] text-slate-300'
                    }`}
                  >
                    <div className="text-[11px] font-black">{opt.label}</div>
                    <div className="text-[10px] text-slate-400">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <label className="p-2.5 rounded-lg bg-[#0B0E15] border border-emerald-500/30 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={runAutoOcr}
                onChange={(e) => setRunAutoOcr(e.target.checked)}
                className="accent-emerald-400"
              />
              <div>
                <div className="text-[11px] font-black text-emerald-300">조각별 방송용 가사 자동 OCR 추출</div>
                <div className="text-[10px] text-slate-400">본당=잘린 악보 / OBS 유튜브=하단 가사 동시 송출</div>
              </div>
            </label>

            <div className="pt-2">
              <button
                type="button"
                disabled={!scoreSrc || Boolean(busyMsg)}
                onClick={handleExecuteSlice}
                className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black text-[13px] font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                {busyMsg ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{busyMsg}</span>
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4" />
                    <span>{totalSlices}장 슬라이드로 잘라서 예배 순서에 추가</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 5. 예배 프로필 프리셋 매니저 & 주간 빠른 채우기 통합 모달 (Pro v7)
// =====================================================================
export function WorshipProfileAndQuickFillModal({
  isOpen,
  initialTab = 'presets', // 'presets' | 'quickfill'
  onClose,
  activeService,
  profiles = [],
  activeProfileId = '',
  cues = [],
  onSaveProfile,
  onOverwriteProfile,
  onLoadProfile,
  onDeleteProfile,
  onApplyQuickFill,
  onQuickReplaceSong,
  localDirHandle = null,
  localCatalog = null,
  onSaveProfileToPcFolder
}) {
  const [tab, setTab] = useState(initialTab);
  const [profileName, setProfileName] = useState('');
  const [vars, setVars] = useState(() => ({
    ...DEFAULT_WEEKLY_VARS,
    dateLabel: `${new Date().getFullYear()}년 ${new Date().getMonth() + 1}월 ${new Date().getDate()}일 주일`
  }));
  const [targetSongCueId, setTargetSongCueId] = useState('');
  const [quickSongTitle, setQuickSongTitle] = useState('');
  const [quickSongLyrics, setQuickSongLyrics] = useState('');
  const [quickSplitMode, setQuickSplitMode] = useState('2lines');

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      const firstSong = cues.find((c) => c.type === 'song');
      if (firstSong) setTargetSongCueId(firstSong.id);
    }
  }, [isOpen, initialTab, cues]);

  if (!isOpen) return null;

  const songCues = cues.filter((c) => c.type === 'song' || /찬양/.test(String(c.title || '')));

  return (
    <div className="fixed inset-0 z-[940] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-[820px] max-h-[90dvh] rounded-2xl bg-[#10141D] border border-[#2B3345] shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* 헤더 */}
        <div className="h-12 px-4 border-b border-[#242B3A] bg-[#141925] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('presets')}
              className={`h-8 px-3 rounded-lg text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'presets' ? 'bg-amber-400 text-black' : 'bg-[#1A2030] text-slate-300 hover:text-white'
              }`}
            >
              <BookmarkPlus className="w-3.5 h-3.5" /> 예배 프로필 프리셋 ({profiles.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('quickfill')}
              className={`h-8 px-3 rounded-lg text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'quickfill' ? 'bg-emerald-400 text-black' : 'bg-[#1A2030] text-slate-300 hover:text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" /> 주간 10초 빠른 채우기 (기도자·설교·찬양)
            </button>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[12px]">
          {tab === 'presets' && (
            <>
              <div className="p-3.5 rounded-xl bg-[#151B28] border border-amber-400/35 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[12.5px] font-black text-amber-300">현재 예배 환경 통째로 프리셋 저장</div>
                    <div className="text-[10.5px] text-slate-400">
                      순서별 커스텀 배경·로컬 폴더 영상 경로·폰트·칸 쪼개기·장면구성·소품까지 100% 묶어서 저장합니다.
                    </div>
                  </div>
                  {localDirHandle && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black shrink-0">
                      PC 폴더 동시 백업 가능
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && profileName.trim()) {
                        onSaveProfile(profileName.trim());
                        setProfileName('');
                      }
                    }}
                    placeholder={`예: ${activeService} 고정 세팅 (배경+폰트+구도)`}
                    className="flex-1 h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white font-bold outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const nm = profileName.trim() || `${activeService} (${new Date().toISOString().slice(5, 10)})`;
                      onSaveProfile(nm);
                      setProfileName('');
                    }}
                    className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" /> 새 프리셋 저장
                  </button>
                </div>
              </div>

              {/* 저장된 프리셋 목록 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span>저장된 예배 프로필 목록</span>
                  <span>클릭 시 배경·폰트·구도·순서 즉시 복원</span>
                </div>
                {profiles.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#0D1018] border border-dashed border-[#2B3345] text-center text-slate-400">
                    아직 저장된 커스텀 예배 프로필이 없습니다.<br />
                    위에서 현재 세팅을 저장해 두면 매주 1클릭으로 불러와 찬양·말씀·기도자 이름만 바꿀 수 있습니다.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {profiles.map((pr) => {
                      const isCurrent = pr.id === activeProfileId;
                      return (
                        <div
                          key={pr.id}
                          className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                            isCurrent ? 'bg-[#192233] border-amber-400' : 'bg-[#131824] border-[#252D3F]'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-black text-white truncate">{pr.name}</span>
                              {isCurrent && <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black text-[9px] font-black shrink-0">사용중</span>}
                            </div>
                            <div className="text-[10.5px] text-slate-400 font-mono">
                              {pr.service || '예배'} · 순서 {pr.cues?.length || 0}개 · {String(pr.updatedAt || pr.createdAt || '').slice(0, 10)}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => {
                                onLoadProfile(pr);
                                onClose();
                              }}
                              className="flex-1 h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-black cursor-pointer"
                            >
                              불러오기
                            </button>
                            <button
                              type="button"
                              onClick={() => onOverwriteProfile(pr.id)}
                              className="h-7 px-2.5 rounded-lg bg-[#1F273B] hover:bg-[#2A3550] text-amber-300 text-[10.5px] font-bold cursor-pointer"
                              title="현재 작업 내용으로 이 프리셋 덮어쓰기"
                            >
                              덮어쓰기
                            </button>
                            {localDirHandle && (
                              <button
                                type="button"
                                onClick={() => onSaveProfileToPcFolder(pr)}
                                className="h-7 px-2 rounded-lg bg-[#182924] text-emerald-300 text-[10.5px] font-bold cursor-pointer"
                                title="연결된 PC 로컬 폴더의 presets/ 안에 .json 저장"
                              >
                                PC저장
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteProfile(pr.id)}
                              className="h-7 px-2 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-300 cursor-pointer"
                              title="삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* PC 로컬 폴더에서 발견된 프리셋 JSON */}
                {localCatalog?.presets?.length > 0 && (
                  <div className="pt-3 border-t border-[#242B3A] space-y-2">
                    <div className="text-[11px] font-black text-emerald-300 flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5" /> PC 로컬 폴더(`{localCatalog.folderName}`) 프리셋 파일 ({localCatalog.presets.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {localCatalog.presets.map((lp) => (
                        <button
                          key={lp.id}
                          type="button"
                          onClick={() => {
                            onLoadProfile(lp.preset);
                            onClose();
                          }}
                          className="px-3 py-2 rounded-lg bg-[#111D1A] hover:bg-[#172B25] border border-emerald-500/35 text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="font-bold text-emerald-200 truncate">{lp.preset?.name || lp.label}</span>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">{lp.preset?.cues?.length || 0}순서</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'quickfill' && (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11.5px] text-emerald-200 leading-relaxed">
                <strong>고정된 배경·폰트·칸 쪼개기는 100% 그대로 유지</strong>하면서, 이번 주 바뀌는 <strong>설교 제목·성경 본문·대표기도자·헌금위원·광고</strong>만 입력해 한 방에 치환합니다.
                <span className="block text-[10.5px] text-slate-400 mt-0.5">
                  팁: 슬라이드 텍스트에 {'{{대표기도}}'}, {'{{설교제목}}'}, {'{{설교본문}}'}, {'{{설교자}}'}, {'{{날짜}}'}를 넣어두면 원하는 위치에 정확히 들어갑니다.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-300">예배 날짜 표기</span>
                  <input type="text" value={vars.dateLabel} onChange={(e) => setVars((p) => ({ ...p, dateLabel: e.target.value }))} placeholder="예: 2026년 12월 20일 주일" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none focus:border-emerald-400" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-300">설교자</span>
                  <input type="text" value={vars.preacher} onChange={(e) => setVars((p) => ({ ...p, preacher: e.target.value }))} placeholder="예: 홍길동 담임목사 / 김선생 전도사" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none focus:border-emerald-400" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-300">이번 주 설교 제목</span>
                  <input type="text" value={vars.sermonTitle} onChange={(e) => setVars((p) => ({ ...p, sermonTitle: e.target.value }))} placeholder="예: 임마누엘, 우리와 함께 계신 하나님" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none focus:border-emerald-400" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-amber-300">성경 봉독 본문 (입력 시 절별 자동 생성!)</span>
                  <input type="text" value={vars.sermonRef} onChange={(e) => setVars((p) => ({ ...p, sermonRef: e.target.value }))} placeholder="예: 마 1:21-23 또는 시 23:1-6" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-amber-400/40 text-white outline-none focus:border-amber-400" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-300">대표기도자 이름</span>
                  <input type="text" value={vars.prayerName} onChange={(e) => setVars((p) => ({ ...p, prayerName: e.target.value }))} placeholder="예: 박믿음 장로 / 이사랑 선생님" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none focus:border-emerald-400" />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-300">헌금위원 · 봉헌기도</span>
                  <input type="text" value={vars.offeringName} onChange={(e) => setVars((p) => ({ ...p, offeringName: e.target.value }))} placeholder="예: 김소망 집사 / 믿음반 어린이" className="w-full h-9 px-3 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none focus:border-emerald-400" />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-300">주간 교회 소식 · 광고 (비워두면 기존 유지)</span>
                <textarea rows={2} value={vars.noticeText} onChange={(e) => setVars((p) => ({ ...p, noticeText: e.target.value }))} placeholder="1. 성탄절 감사예배 안내&#10;2. 다음 주 구역 모임" className="w-full p-2.5 rounded-lg bg-[#090B10] border border-[#2B3345] text-white outline-none resize-none focus:border-emerald-400" />
              </label>

              <button
                type="button"
                onClick={() => {
                  onApplyQuickFill(vars);
                  onClose();
                }}
                className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-[13px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Check className="w-4 h-4" /> 이번 주 예배 정보 전체 일괄 치환 적용
              </button>

              {/* 찬양 곡 가사만 배경 유지 채로 즉시 교체 */}
              {songCues.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#151A28] border border-violet-500/35 space-y-2.5">
                  <div className="text-[12px] font-black text-violet-300 flex items-center gap-1.5">
                    <Music className="w-3.5 h-3.5" /> 기존 찬양 순서 배경·폰트 유지하고 가사만 빠른 교체
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={targetSongCueId}
                      onChange={(e) => setTargetSongCueId(e.target.value)}
                      className="h-8 px-2.5 rounded-lg bg-[#090B10] border border-[#2B3345] text-white text-[11.5px] outline-none"
                    >
                      {songCues.map((sc) => (
                        <option key={sc.id} value={sc.id}>{sc.title}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={quickSongTitle}
                      onChange={(e) => setQuickSongTitle(e.target.value)}
                      placeholder="새 찬양 제목"
                      className="h-8 px-2.5 rounded-lg bg-[#090B10] border border-[#2B3345] text-white text-[11.5px] outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    {[
                      { id: '2lines', l: '2줄 자동분할' },
                      { id: '4lines', l: '4줄 자동분할' },
                      { id: 'blank', l: '빈 줄 기준' }
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setQuickSplitMode(m.id)}
                        className={`h-6 px-2.5 rounded font-bold cursor-pointer ${
                          quickSplitMode === m.id ? 'bg-violet-400 text-black font-black' : 'bg-[#090B10] text-slate-400'
                        }`}
                      >
                        {m.l}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={quickSongLyrics}
                    onChange={(e) => setQuickSongLyrics(e.target.value)}
                    placeholder="이번 주 찬양 가사를 붙여넣으세요..."
                    className="w-full p-2 rounded-lg bg-[#090B10] border border-[#2B3345] text-[11.5px] text-white outline-none resize-none"
                  />
                  <button
                    type="button"
                    disabled={!targetSongCueId || !quickSongLyrics.trim()}
                    onClick={() => {
                      onQuickReplaceSong(targetSongCueId, quickSongTitle.trim(), quickSongLyrics, quickSplitMode);
                      setQuickSongTitle('');
                      setQuickSongLyrics('');
                    }}
                    className="w-full h-8 rounded-lg bg-violet-400 hover:bg-violet-300 disabled:opacity-40 text-black text-[11.5px] font-black cursor-pointer"
                  >
                    배경·스타일 유지하고 이 찬양 가사로 즉시 교체
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 6. PC-First 하단 통합 미디어 · 로컬 폴더 · 칸 쪼개기 프로 서랍 (ProMediaAndZoneDock)
// =====================================================================
export function ProMediaAndZoneDock({
  isOpen,
  onToggle,
  motionList = [],
  editorialList = [],
  kidsThemes = [],
  MotionBgComponent,
  localCatalog = null,
  localFolderName = '',
  hasSavedFolderHandle = false,
  onConnectLocalFolder,
  onRescanLocalFolder,
  onDisconnectLocalFolder,
  onDragStartMedia,
  onApplyStylePatch,
  onPickLocalAudio,
  onOpenScoreSlicerWithFile,
  onImportLocalDocFile,
  layout,
  onUpdateLayout,
  profiles = [],
  onOpenPresetModal,
  onLoadProfile
}) {
  const [dockTab, setDockTab] = useState(localCatalog ? 'local' : 'motion'); // 'local' | 'motion' | 'themes' | 'zones' | 'profiles'
  const [localSubTab, setLocalSubTab] = useState('videos'); // 'videos' | 'images' | 'audio' | 'scores'

  useEffect(() => {
    if (localCatalog && dockTab !== 'local') {
      // 사용자가 로컬 폴더 방금 마운트하면 바로 보이게 하지 않고 뱃지로 표시
    }
  }, [localCatalog, dockTab]);

  const localTotal =
    (localCatalog?.videos?.length || 0) +
    (localCatalog?.images?.length || 0) +
    (localCatalog?.audio?.length || 0) +
    (localCatalog?.docs?.length || 0);

  return (
    <div className="shrink-0 border-t border-[#262D3F] bg-[#0B0E15]">
      {/* 서랍 헤더 탭 바 */}
      <div className="h-9 px-3 flex items-center justify-between gap-2 border-b border-white/[0.04]">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-300 cursor-pointer shrink-0"
        >
          <Film className="w-3.5 h-3.5" />
          <span>미디어 · PC 폴더 · 레이어 칸 서랍</span>
          <span className="text-[10px] text-slate-400">{isOpen ? '▼' : '▲'}</span>
        </button>

        {isOpen && (
          <div className="flex items-center gap-1 text-[10px] font-bold overflow-x-auto no-sb">
            {[
              { id: 'local', label: localCatalog ? `PC폴더 (${localTotal})` : 'PC폴더 연결' },
              { id: 'motion', label: `COMM 모션 (${motionList.length})` },
              { id: 'themes', label: `감성·유치부 (${editorialList.length + kidsThemes.length})` },
              { id: 'zones', label: '레이어 칸 쪼개기' },
              { id: 'profiles', label: `예배 프로필 (${profiles.length})` }
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setDockTab(tb.id)}
                className={`h-6 px-2.5 rounded cursor-pointer whitespace-nowrap transition-colors ${
                  dockTab === tb.id
                    ? tb.id === 'local'
                      ? 'bg-emerald-400 text-black font-black'
                      : 'bg-amber-400 text-black font-black'
                    : 'bg-[#161B28] text-slate-300 hover:text-white'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {isOpen && (
        <div className="px-3 py-2 max-h-[188px] overflow-y-auto overscroll-contain">
          {/* [탭 1] PC 전용 로컬 미디어 폴더 (오프라인 0바이트 localStorage 스토리지!) */}
          {dockTab === 'local' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10.5px]">
                  <HardDrive className={`w-3.5 h-3.5 ${localCatalog ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {localCatalog ? (
                    <span className="font-black text-emerald-300">
                      연결됨: {localFolderName} (영상 {localCatalog.videos.length} · 사진 {localCatalog.images.length} · 음악 {localCatalog.audio.length})
                    </span>
                  ) : (
                    <span className="text-slate-300 font-bold">
                      방송실 PC의 예배 미디어 폴더를 지정하면 localStorage 부담 0%로 4K 영상·사진·음악을 즉시 송출합니다.
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {localCatalog && (
                    <>
                      <button type="button" onClick={onRescanLocalFolder} className="h-6 px-2 rounded bg-[#1A2233] hover:bg-[#243047] text-[10px] font-bold text-sky-300 inline-flex items-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3 h-3" /> 새로고침
                      </button>
                      <button type="button" onClick={onDisconnectLocalFolder} className="h-6 px-2 rounded bg-red-600/20 text-[10px] font-bold text-red-300 cursor-pointer">
                        해제
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onConnectLocalFolder}
                    className="h-6 px-2.5 rounded bg-emerald-500 hover:bg-emerald-400 text-black text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FolderOpen className="w-3 h-3" /> {localCatalog ? '폴더 변경' : hasSavedFolderHandle ? '기존 PC 폴더 재연결' : 'PC 폴더 지정'}
                  </button>
                </div>
              </div>

              {localCatalog && (
                <>
                  <div className="flex items-center gap-1 text-[10px]">
                    {[
                      { id: 'videos', label: `배경·본편 영상 (${localCatalog.videos.length})` },
                      { id: 'images', label: `배경 사진 (${localCatalog.images.length})` },
                      { id: 'audio', label: `배경음악 BGM (${localCatalog.audio.length})` },
                      { id: 'scores', label: `악보 폴더 (${localCatalog.scores.length})` },
                      { id: 'docs', label: `PPTX · PDF (${localCatalog.docs?.length || 0})` }
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setLocalSubTab(st.id)}
                        className={`h-6 px-2 rounded font-bold cursor-pointer ${
                          localSubTab === st.id ? 'bg-sky-400 text-black font-black' : 'bg-[#141925] text-slate-400 hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {localSubTab === 'videos' && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-6 gap-1.5">
                      {localCatalog.videos.map((vf) => {
                        const patch = {
                          presetId: `local_vid_${vf.relPath}`,
                          bgType: 'video',
                          bgVideo: vf.url,
                          bgLocalPath: vf.relPath,
                          isLight: false,
                          kidsFrame: false,
                          textColor: '#FFFFFF',
                          bgDim: 25
                        };
                        return (
                          <div
                            key={vf.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(patch));
                              onDragStartMedia?.(patch);
                            }}
                            onClick={() => onApplyStylePatch(patch, `[PC영상] ${vf.label}`)}
                            className="rounded-lg overflow-hidden border border-[#2B3345] hover:border-emerald-400 bg-black aspect-video relative cursor-grab group"
                            title={`${vf.relPath} (${formatFileBytes(vf.size)}) — 클릭 또는 슬라이드로 드래그`}
                          >
                            <video src={vf.url} muted playsInline preload="metadata" className="w-full h-full object-cover opacity-80 group-hover:opacity-100" />
                            <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/75 text-[9.5px] font-bold text-white truncate">
                              {vf.label}
                            </div>
                            <span className="absolute top-1 right-1 px-1 rounded bg-emerald-500/90 text-black text-[8px] font-black">MP4</span>
                          </div>
                        );
                      })}
                      {localCatalog.videos.length === 0 && (
                        <div className="col-span-full py-4 text-center text-[11px] text-slate-400">폴더 내 MP4/WebM 영상 파일이 없습니다.</div>
                      )}
                    </div>
                  )}

                  {localSubTab === 'images' && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-8 gap-1.5">
                      {localCatalog.images.map((im) => {
                        const patch = {
                          presetId: `local_img_${im.relPath}`,
                          bgType: 'image',
                          bgImage: im.url,
                          bgLocalPath: im.relPath,
                          isLight: false,
                          kidsFrame: false,
                          textColor: '#FFFFFF',
                          bgDim: 30
                        };
                        return (
                          <div
                            key={im.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(patch));
                              onDragStartMedia?.(patch);
                            }}
                            onClick={() => onApplyStylePatch(patch, `[PC사진] ${im.label}`)}
                            className="rounded-lg overflow-hidden border border-[#2B3345] hover:border-emerald-400 bg-black aspect-video relative cursor-grab"
                            title={`${im.relPath} — 클릭 또는 슬라이드로 드래그`}
                          >
                            <img src={im.url} alt={im.label} loading="lazy" className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 px-1 py-0.5 bg-black/75 text-[9px] font-bold text-white truncate">
                              {im.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {localSubTab === 'audio' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-1.5">
                      {localCatalog.audio.map((af) => (
                        <button
                          key={af.id}
                          type="button"
                          onClick={() => onPickLocalAudio(af)}
                          className="px-2.5 py-2 rounded-lg bg-[#141A29] hover:bg-[#1E273D] border border-[#2B3345] hover:border-amber-400 text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="text-[11px] font-bold text-white truncate">{af.label}</span>
                          </span>
                          <span className="text-[9px] font-mono text-slate-400 shrink-0">{formatFileBytes(af.size)}</span>
                        </button>
                      ))}
                      {localCatalog.audio.length === 0 && (
                        <div className="col-span-full py-4 text-center text-[11px] text-slate-400">폴더 내 MP3/WAV 음악 파일이 없습니다.</div>
                      )}
                    </div>
                  )}

                  {localSubTab === 'scores' && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-6 gap-1.5">
                      {localCatalog.scores.map((sc) => {
                        const isDoc = sc.kind === 'pdf' || sc.kind === 'pptx';
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              if (isDoc) onImportLocalDocFile?.(sc.fileObj);
                              else onOpenScoreSlicerWithFile(sc.url, sc.label);
                            }}
                            className={`rounded-lg overflow-hidden border border-[#2B3345] hover:border-emerald-400 aspect-video relative cursor-pointer text-left ${
                              isDoc ? 'bg-[#131A29] flex flex-col items-center justify-center p-2' : 'bg-white'
                            }`}
                            title={isDoc ? '클릭 시 PPTX/PDF 악보를 슬라이드로 즉시 변환 추가' : '클릭 시 스마트 악보 자동 분할기에서 열기'}
                          >
                            {isDoc ? (
                              <span className={`px-2 py-0.5 rounded text-[9.5px] font-black uppercase ${sc.kind === 'pptx' ? 'bg-orange-500 text-black' : 'bg-rose-500 text-white'}`}>
                                {sc.kind} 악보
                              </span>
                            ) : (
                              <img src={sc.url} alt={sc.label} loading="lazy" className="w-full h-full object-cover object-top" />
                            )}
                            <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/80 text-[9.5px] font-black text-emerald-300 flex items-center gap-1">
                              <Scissors className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">{sc.label}</span>
                            </div>
                          </button>
                        );
                      })}
                      {localCatalog.scores.length === 0 && (
                        <div className="col-span-full py-4 text-center text-[11px] text-slate-400">
                          PC 연결 폴더 안에 <strong className="text-emerald-300">악보</strong> 하위 폴더를 만들고 JPG · PNG · PDF · PPTX 악보를 넣으면 자동 분류됩니다.
                        </div>
                      )}
                    </div>
                  )}

                  {localSubTab === 'docs' && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-1.5">
                      {(localCatalog.docs || []).map((df) => (
                        <button
                          key={df.id}
                          type="button"
                          onClick={() => onImportLocalDocFile?.(df.fileObj)}
                          className="px-2.5 py-2 rounded-lg bg-[#141A29] hover:bg-[#1E273D] border border-[#2B3345] hover:border-amber-400 text-left flex items-center justify-between gap-2 cursor-pointer"
                          title="클릭 시 PPTX/PDF 슬라이드를 예배 순서로 즉시 변환"
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase shrink-0 ${df.kind === 'pptx' ? 'bg-orange-500 text-black' : 'bg-rose-500 text-white'}`}>
                              {df.kind}
                            </span>
                            <span className="text-[11px] font-bold text-white truncate">{df.label}</span>
                          </span>
                          <span className="text-[9px] font-mono text-slate-400 shrink-0">{formatFileBytes(df.size)}</span>
                        </button>
                      ))}
                      {(localCatalog.docs || []).length === 0 && (
                        <div className="col-span-full py-4 text-center text-[11px] text-slate-400">
                          PC 폴더에 `.pptx` 또는 `.pdf` 파일을 넣어두면 여기서 클릭 한 번으로 바로 불러옵니다.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* [탭 2] COMM 내장 시네마틱 모션 12종 */}
          {dockTab === 'motion' && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-6 gap-1.5">
              {motionList.map((mb) => {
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
                    className="rounded-lg overflow-hidden border border-[#2B3140] hover:border-amber-400 cursor-grab relative aspect-video bg-black"
                  >
                    {MotionBgComponent && <MotionBgComponent motionId={mb.id} isMini />}
                    <span className="absolute top-1 right-1 px-1 py-[1px] rounded bg-black/70 border border-white/15 text-[7.5px] font-mono font-black text-amber-300 z-10">4K</span>
                    <div className="absolute inset-x-0 bottom-0 px-1.5 py-0.5 bg-black/75 text-[9.5px] font-bold text-white flex items-center justify-between gap-1 z-10">
                      <span className="truncate">{mb.label}</span>
                      <span className="text-[8px] text-amber-300 shrink-0">{mb.category}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* [탭 3] 감성 주일예배 + 유치부 동화 테마 통합 */}
          {dockTab === 'themes' && (
            <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-7 gap-1.5">
              {[...editorialList, ...kidsThemes].map((th) => (
                <div
                  key={th.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-worship-bg', JSON.stringify(th));
                    onDragStartMedia?.(th);
                  }}
                  onClick={() => onApplyStylePatch(th, `[테마] ${th.label}`)}
                  className="rounded-lg overflow-hidden border border-[#2B3140] hover:border-amber-400 cursor-grab relative aspect-video flex items-end p-1 bg-black"
                  style={{ background: `linear-gradient(145deg, ${(th.bgGradStops || []).join(', ')})` }}
                >
                  {th.bgType === 'motion' && th.bgMotionId && MotionBgComponent && (
                    <MotionBgComponent motionId={th.bgMotionId} isMini />
                  )}
                  <span className="relative z-10 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white truncate w-full text-center">
                    {th.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* [탭 4] 레이어 칸 쪼개기 퀵 빌더 */}
          {dockTab === 'zones' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-[11px] items-center">
              <div className="md:col-span-5 space-y-1.5">
                <div className="text-[10px] font-black text-amber-300">화면 칸 분할 구조 (선택 순서 또는 전체 적용)</div>
                <div className="grid grid-cols-3 gap-1">
                  {MULTI_ZONE_LAYOUTS.map((zl) => (
                    <button
                      key={zl.id}
                      type="button"
                      onClick={() => onUpdateLayout({ splitMode: zl.id })}
                      className={`h-7 rounded text-[10.5px] font-bold cursor-pointer border ${
                        layout.splitMode === zl.id
                          ? 'bg-amber-400 text-black border-amber-400 font-black'
                          : 'bg-[#141925] border-[#2B3345] text-slate-300'
                      }`}
                    >
                      {zl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400 block">보조 칸 1 (우측/하단/PIP)</span>
                  <select
                    value={layout.auxSource || 'jubo'}
                    onChange={(e) => onUpdateLayout({ auxSource: e.target.value })}
                    className="w-full h-7 px-2 rounded bg-[#141925] border border-[#2B3345] text-[10.5px] text-white outline-none"
                  >
                    {ZONE_SOURCE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400 block">보조 칸 2 (L자 하단 / 4분할 좌하)</span>
                  <select
                    value={layout.crossBottomLeft || 'notice'}
                    onChange={(e) => onUpdateLayout({ crossBottomLeft: e.target.value })}
                    className="w-full h-7 px-2 rounded bg-[#141925] border border-[#2B3345] text-[10.5px] text-white outline-none"
                  >
                    {ZONE_SOURCE_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9.5px] text-slate-400 block">가로 비율 ({layout.splitRatio || 50}%)</span>
                  <input
                    type="range"
                    min={25}
                    max={75}
                    value={layout.splitRatio || 50}
                    onChange={(e) => onUpdateLayout({ splitRatio: Number(e.target.value) })}
                    className="w-full accent-amber-400 mt-1"
                  />
                </label>
              </div>
            </div>
          )}

          {/* [탭 5] 저장된 예배 프로필 빠른 전환 */}
          {dockTab === 'profiles' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenPresetModal('presets')}
                className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" /> 프로필 저장·관리
              </button>
              <button
                type="button"
                onClick={() => onOpenPresetModal('quickfill')}
                className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" /> 주간 10초 채우기
              </button>
              {profiles.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => onLoadProfile(pr)}
                  className="h-8 px-3 rounded-lg bg-[#161D2D] hover:bg-[#222D45] border border-[#2E3952] text-[11px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{pr.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 7. 우측 콘솔용 슬라이드 포커스 인/아웃 퀵 컨트롤 바 (FocusControlStrip)
// =====================================================================
export function FocusControlStrip({ focusMode = 'normal', onChangeFocus, kenBurns = false, onToggleKenBurns }) {
  return (
    <div className="p-2 rounded-lg bg-[#131824] border border-[#262E42] space-y-1.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className="font-black text-sky-300 inline-flex items-center gap-1">
          <Focus className="w-3 h-3" /> 슬라이드 포커스 인·아웃
        </span>
        <label className="inline-flex items-center gap-1 text-[10px] text-slate-300 font-bold cursor-pointer">
          <input type="checkbox" checked={Boolean(kenBurns)} onChange={(e) => onToggleKenBurns(e.target.checked)} className="accent-sky-400" />
          <span>배경 줌(KenBurns)</span>
        </label>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {FOCUS_MODES.map((fm) => (
          <button
            key={fm.id}
            type="button"
            onClick={() => onChangeFocus(fm.id)}
            title={fm.desc}
            className={`h-7 rounded text-[10px] font-black cursor-pointer border transition-colors ${
              focusMode === fm.id
                ? fm.id === 'focus_in'
                  ? 'bg-sky-400 border-sky-400 text-black'
                  : fm.id === 'focus_out'
                  ? 'bg-violet-400 border-violet-400 text-black'
                  : 'bg-amber-400 border-amber-400 text-black'
                : 'bg-[#0B0E15] border-[#252D3F] text-slate-300 hover:text-white'
            }`}
          >
            {fm.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// =====================================================================
// 8. 추가 보조 패널 컴포넌트 (대형 시계/타이머 · 오늘의 말씀 카드)
// =====================================================================
export function ExtraAuxZonePane({ source, clockStr = '', countdownRemain = 0, slide = null, isMini = false, isLight = false }) {
  if (source === 'clock') {
    const mm = String(Math.floor(Math.max(0, countdownRemain) / 60)).padStart(2, '0');
    const ss = String(Math.max(0, countdownRemain) % 60).padStart(2, '0');
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center p-4 select-none ${isLight ? 'bg-[#FFFDF5] text-[#1E293B]' : 'bg-[#0C101A] text-white'}`}>
        <div className={`${isMini ? 'text-[7px]' : 'text-[13px]'} font-mono font-black tracking-widest text-amber-500 uppercase flex items-center gap-1`}>
          <Clock className={isMini ? 'w-2.5 h-2.5' : 'w-4 h-4'} /> CURRENT TIME
        </div>
        <div className={`${isMini ? 'text-[16px]' : 'text-[48px] sm:text-[64px]'} font-mono font-black tabular-nums leading-none mt-1`}>
          {clockStr || '00:00:00'}
        </div>
        {countdownRemain > 0 && (
          <div className={`${isMini ? 'text-[8px] mt-0.5' : 'text-[22px] mt-3'} font-mono font-black text-emerald-400`}>
            예배 시작 -{mm}:{ss}
          </div>
        )}
      </div>
    );
  }
  if (source === 'verse_card') {
    return (
      <div className={`w-full h-full p-4 sm:p-7 flex flex-col justify-center gap-2 overflow-hidden ${isLight ? 'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] text-[#2D1E14]' : 'bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white'}`}>
        <span className={`${isMini ? 'text-[7.5px]' : 'text-[13px]'} font-black text-amber-400 tracking-wider uppercase`}>
          {slide?.header || 'TODAY SCRIPTURE'}
        </span>
        <p className={`${isMini ? 'text-[9.5px] line-clamp-3' : 'text-[22px] sm:text-[26px]'} font-black leading-snug whitespace-pre-line break-keep`}>
          {slide?.text || '오늘의 말씀 본문이 여기에 표시됩니다.'}
        </p>
        {slide?.sub && <span className={`${isMini ? 'text-[7.5px]' : 'text-[14px]'} opacity-70 font-bold`}>{slide.sub}</span>}
      </div>
    );
  }
  return null;
}

// =====================================================================
// 9. 순서(Cue) 유형별 컬러 스트립 헬퍼 (PC 슬라이드 매트릭스 가시성 극대화)
// =====================================================================
export function getCueAccentColor(cue) {
  const t = cue?.type || '';
  const title = String(cue?.title || '');
  if (t === 'song' || /찬양/.test(title)) return { bar: 'bg-violet-400', badge: 'bg-violet-500/20 text-violet-300', label: '찬양' };
  if (t === 'bible' || /말씀|설교|성경/.test(title)) return { bar: 'bg-sky-400', badge: 'bg-sky-500/20 text-sky-300', label: '말씀' };
  if (t === 'image' || /악보|PDF|PPT/.test(title)) return { bar: 'bg-emerald-400', badge: 'bg-emerald-500/20 text-emerald-300', label: '악보·PPT' };
  if (t === 'video' || t === 'ppt_live' || /영상/.test(title)) return { bar: 'bg-rose-400', badge: 'bg-rose-500/20 text-rose-300', label: '영상' };
  if (t === 'creed' || t === 'lords_prayer' || /기도|사도신경/.test(title)) return { bar: 'bg-amber-400', badge: 'bg-amber-500/20 text-amber-300', label: '기도·고백' };
  return { bar: 'bg-slate-400', badge: 'bg-slate-500/20 text-slate-300', label: '순서' };
}


// =====================================================================
// 10. 한국어 음성 성경 구절 인식 훅 (Web Speech API · 추가 비용 0원)
// =====================================================================
export function useVoiceBibleInput(onRecognized) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  const supported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch (_) {}
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (!supported) return;
    if (listening) {
      stop();
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.onresult = (ev) => {
        const transcript = String(ev?.results?.[0]?.[0]?.transcript || '').trim();
        if (transcript && typeof onRecognized === 'function') {
          onRecognized(transcript);
        }
      };
      recRef.current = rec;
      rec.start();
    } catch (_) {
      setListening(false);
    }
  }, [supported, listening, onRecognized, stop]);

  useEffect(() => {
    return () => {
      try { recRef.current?.stop(); } catch (_) {}
    };
  }, []);

  return { supported, listening, toggle, stop };
}

// =====================================================================
// 11. 새벽기도회 · 긴급 1인 · 어르신용 초간편 3단계 예배 송출 콘솔 (SimpleWorshipModeView)
// =====================================================================
export function SimpleWorshipModeView({
  activeService,
  serviceList = [],
  profiles = [],
  activeProfileId = '',
  onSelectServicePreset,
  onSelectProfile,
  searchBibleFn,
  onApplySimpleSetup,
  onStartSoloFullscreen,
  onOpenExternalAudience,
  onSwitchToProMode,
  onCopyRemoteUrl,
  remoteConnected = false,
  liveState,
  cuesCount = 0,
  onBack
}) {
  const [bibleInput, setBibleInput] = useState('');
  const [sermonTitle, setSermonTitle] = useState('');
  const [speakerName, setSpeakerName] = useState('');

  const voice = useVoiceBibleInput((spoken) => {
    setBibleInput(spoken);
  });

  const parsedPreview = bibleInput.trim() && typeof searchBibleFn === 'function'
    ? searchBibleFn(bibleInput.trim())
    : null;

  const commitIfTyped = () => {
    if (bibleInput.trim() || sermonTitle.trim() || speakerName.trim()) {
      onApplySimpleSetup({
        sermonRef: bibleInput.trim(),
        sermonTitle: sermonTitle.trim(),
        preacher: speakerName.trim(),
        prayerName: speakerName.trim(),
        dateLabel: `${new Date().getFullYear()}년 ${new Date().getMonth() + 1}월 ${new Date().getDate()}일`
      });
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0A0D14] text-slate-100 overflow-hidden select-none">
      {/* 상단 고정 능동형 헤더 (모바일 · 태블릿 · 데스크톱 완벽 대응) */}
      <header className="shrink-0 min-h-14 px-3 sm:px-6 py-2 border-b border-[#1F2737] bg-[#101521] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#1A2130] hover:bg-[#242D42] border border-[#2C364D] text-[12.5px] sm:text-[13px] font-bold text-slate-200 cursor-pointer shrink-0"
            >
              뒤로
            </button>
          )}
          <span className="px-2 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-black tracking-wide shrink-0 whitespace-nowrap">
            간편 모드
          </span>
          <h1 className="hidden md:block text-[17px] font-black text-white truncate">
            새벽 · 1인 예배 빠른 송출
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span
            className={`hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-[12px] font-black ${
              remoteConnected
                ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                : 'bg-[#161C2B] border-[#293347] text-slate-400'
            }`}
          >
            {remoteConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {remoteConnected ? '폰 리모컨 연결됨' : '폰 리모컨 대기'}
          </span>
          <button
            type="button"
            onClick={onCopyRemoteUrl}
            className="h-9 px-2.5 sm:px-3 rounded-lg bg-[#1A2233] hover:bg-[#243047] border border-[#2F3B54] text-slate-200 text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">리모컨 주소 복사</span>
            <span className="sm:hidden">리모컨</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToProMode}
            className="h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#1C2333] hover:bg-[#273147] border border-amber-400/45 text-amber-300 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">방송실 전문가 모드</span>
            <span className="sm:hidden">전문가</span>
          </button>
        </div>
      </header>

      {/* 중앙 3단계 대형 카드 워크스페이스 */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
        <div className="max-w-[1040px] mx-auto space-y-5">
          {/* STEP 01: 예배 선택 */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#121722] border border-[#242D40] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-amber-400 text-black text-[13px] font-black flex items-center justify-center shrink-0">1</span>
                <h2 className="text-[15.5px] sm:text-[17px] font-black text-white leading-snug break-keep">어떤 예배를 시작하시겠습니까?</h2>
              </div>
              <span className="shrink-0 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono font-bold text-amber-300 whitespace-nowrap">
                {cuesCount}개 준비
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {serviceList.map((sv) => {
                const isAct = activeService === sv && !activeProfileId;
                return (
                  <button
                    key={sv}
                    type="button"
                    onClick={() => onSelectServicePreset(sv)}
                    className={`h-14 px-3 rounded-xl border-2 text-[14px] font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      isAct
                        ? 'bg-amber-400 border-amber-300 text-black shadow-lg'
                        : 'bg-[#181F2E] border-[#2A344B] text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    {isAct && <Check className="w-4 h-4 shrink-0" />}
                    <span className="truncate">{sv}</span>
                  </button>
                );
              })}
            </div>

            {profiles.length > 0 && (
              <div className="pt-2 border-t border-[#212A3C] space-y-2">
                <div className="text-[12px] font-bold text-emerald-300">저장된 우리 교회 전용 프리셋</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {profiles.map((pr) => {
                    const isAct = activeProfileId === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => onSelectProfile(pr)}
                        className={`h-12 px-4 rounded-xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          isAct
                            ? 'bg-emerald-500 border-emerald-400 text-black font-black'
                            : 'bg-[#171E2D] border-[#2B354B] text-white hover:border-emerald-400/60 font-bold'
                        }`}
                      >
                        <span className="text-[14px] truncate">{pr.name}</span>
                        <span className={`text-[11px] font-mono shrink-0 ${isAct ? 'text-black/75' : 'text-slate-400'}`}>
                          {pr.cues?.length || 0}순서
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* STEP 02: 오늘 말씀 · 설교 입력 */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#121722] border border-[#242D40] space-y-3.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-400 text-black text-[13px] font-black flex items-center justify-center shrink-0">2</span>
                <h2 className="text-[15.5px] sm:text-[17px] font-black text-white leading-snug break-keep">오늘 읽을 성경 말씀만 입력하세요 (생략 가능)</h2>
              </div>
              <p className="text-[12px] text-slate-400 pl-9 break-keep">특수문자 없이 편하게 입력하거나 마이크로 말씀하세요</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <BookOpen className="w-5 h-5 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={bibleInput}
                  onChange={(e) => setBibleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitIfTyped();
                  }}
                  placeholder="예: 시편 23편 1절부터 6절 / 요한복음 3장 16절"
                  className="w-full h-[52px] sm:h-14 pl-11 pr-4 rounded-xl bg-[#090C12] border-2 border-[#2B354B] focus:border-emerald-400 text-[16px] sm:text-[17px] font-bold text-white outline-none"
                />
              </div>

              <div className={`grid gap-2 shrink-0 ${voice.supported ? 'grid-cols-2 sm:flex' : 'grid-cols-1 sm:flex'}`}>
                {voice.supported && (
                  <button
                    type="button"
                    onClick={voice.toggle}
                    className={`h-12 sm:h-14 px-4 sm:px-5 rounded-xl border-2 text-[14px] font-black inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 ${
                      voice.listening
                        ? 'bg-red-600 border-red-400 text-white animate-pulse'
                        : 'bg-[#182235] border-sky-400/50 text-sky-300 hover:bg-[#21304A]'
                    }`}
                  >
                    {voice.listening ? <MicOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5" />}
                    <span>{voice.listening ? '듣는 중...' : '말로 입력'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={commitIfTyped}
                  className="h-12 sm:h-14 px-5 sm:px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-[14.5px] sm:text-[15px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Check className="w-4 h-4 sm:w-5 sm:h-5" /> 말씀 적용
                </button>
              </div>
            </div>

            {bibleInput.trim() && (
              <div
                className={`px-4 py-2.5 rounded-xl border text-[13px] font-bold ${
                  parsedPreview
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                }`}
              >
                {parsedPreview
                  ? `인식 완료: [${parsedPreview.title}] 총 ${parsedPreview.slides.length}장 준비됨 — "${parsedPreview.slides[0]?.text?.slice(0, 42)}..."`
                  : '성경 책 이름과 장·절을 확인해 주세요 (예: 시편 23편 1절부터 6절 또는 마 5:1-12)'}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={sermonTitle}
                onChange={(e) => setSermonTitle(e.target.value)}
                placeholder="설교 제목 (선택 입력)"
                className="h-12 px-4 rounded-xl bg-[#090C12] border border-[#2A344B] focus:border-amber-400 text-[15px] font-semibold text-white outline-none"
              />
              <input
                type="text"
                value={speakerName}
                onChange={(e) => setSpeakerName(e.target.value)}
                placeholder="인도자 · 기도자 이름 (선택 입력)"
                className="h-12 px-4 rounded-xl bg-[#090C12] border border-[#2A344B] focus:border-amber-400 text-[15px] font-semibold text-white outline-none"
              />
            </div>
          </section>

          {/* STEP 03: 초대형 원클릭 송출 */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#121722] border border-amber-400/45 space-y-3.5 pb-6">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-sky-400 text-black text-[13px] font-black flex items-center justify-center shrink-0">3</span>
              <h2 className="text-[15.5px] sm:text-[17px] font-black text-white leading-snug break-keep">아래 버튼 하나만 누르면 예배 자막이 바로 켜집니다</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  commitIfTyped();
                  onStartSoloFullscreen();
                }}
                className="h-20 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black flex items-center justify-center gap-3 cursor-pointer shadow-xl transition-transform active:scale-[0.99]"
              >
                <Play className="w-7 h-7 fill-current shrink-0" />
                <div className="text-left">
                  <div className="text-[18px] font-black leading-tight">이 화면 그대로 전체화면 송출</div>
                  <div className="text-[12px] font-bold text-black/75 mt-0.5">새벽예배 · 1인 진행 추천 (폰 리모컨으로 바로 넘김 · ESC 종료)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  commitIfTyped();
                  onOpenExternalAudience();
                }}
                className="h-20 px-5 rounded-2xl bg-[#192338] hover:bg-[#233250] border-2 border-sky-400/55 text-white flex items-center justify-center gap-3 cursor-pointer transition-transform active:scale-[0.99]"
              >
                <Monitor className="w-7 h-7 text-sky-300 shrink-0" />
                <div className="text-left">
                  <div className="text-[17px] font-black leading-tight">외부 TV · 프로젝터 창 열기</div>
                  <div className="text-[12px] font-semibold text-slate-300 mt-0.5">듀얼 모니터 연결 시 2번 화면(TV)에 자동 배치</div>
                </div>
              </button>
            </div>

            <div className="px-4 py-3 rounded-xl bg-[#0B0E16] border border-[#212A3C] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded bg-red-600/90 text-white text-[10.5px] font-black shrink-0">현재 대기 화면</span>
                <span className="font-bold text-slate-200 truncate">
                  {liveState?.cueTitle || '예배 준비 완료'} — {(liveState?.slide?.text || '').split('\n')[0] || '시작 버튼을 눌러주세요'}
                </span>
              </div>
              <button
                type="button"
                onClick={onCopyRemoteUrl}
                className="text-amber-300 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" /> 강단 휴대폰 리모컨 링크 복사
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
