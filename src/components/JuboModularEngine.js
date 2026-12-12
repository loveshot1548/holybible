// src/components/JuboModularEngine.js
// 해성교회 유치부 글로벌 상용급 SaaS 모듈형 주보 엔진 v5.0
// - ISO/IEC 18004 정식 스캔 QR (Reed-Solomon ECC M, V1~V10, 4모듈 Quiet Zone)
// - 6종 스킨(기존 오리지널 + A 동화아치 / B 키즈벤토 / C 스칸디모던 / D 파스텔스티커 / E 숲속소풍)
// - 4면 풀-테트리스 모듈 조립기 (1면·4면·2면·3면 자유 구성 + 15종 활동지 studioSync 실시간 연동)
// - 탈-AI · 탈-이모지 한국 그림책 수채화 생일 엽서 (인원수 적응형: 1명 스포트라이트 / 2~3명 티켓 / 4명+ 가랜드 + 케이크·풍선·가랜드 투명 소품)
// - Zero-Touch 주보 완전 자동화 파이프라인 (JuboAutomationPanel 내장 연동 · 52주 CSV · 30초 STT · Supabase 클라우드)
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Wand2,
  Sparkles,
  BookOpen,
  Music,
  Heart,
  Coins,
  Eye,
  Copy,
  Check,
  Image as ImageIcon,
  Dices,
  ChevronUp,
  ChevronDown,
  Upload,
  RotateCcw,
  Loader2,
  CheckCircle2,
  LayoutGrid,
  Compass,
  ExternalLink,
  Palette,
  Sliders,
  GripVertical,
  Columns2,
  Maximize2,
  Cake,
  Zap
} from 'lucide-react';
import { JuboAutomationPanel } from './JuboAutomationEngine';

// =====================================================================
// 1. ISO/IEC 18004 정식 QR 코드 인코더 (Reed-Solomon ECC Level M, V1~V10)
// =====================================================================
const QR_M_TABLE = {
  1: [26, 10, 1, 16, 0, 0],
  2: [44, 16, 1, 28, 0, 0],
  3: [70, 26, 1, 44, 0, 0],
  4: [100, 18, 2, 32, 0, 0],
  5: [134, 24, 2, 43, 0, 0],
  6: [172, 16, 4, 27, 0, 0],
  7: [196, 18, 4, 31, 0, 0],
  8: [242, 22, 2, 38, 2, 39],
  9: [292, 22, 3, 36, 2, 37],
  10: [346, 26, 4, 43, 1, 44]
};

const QR_ALIGN_COORDS = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50]
};

const QR_FMT_M = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
const QR_VER_BITS = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsEncodeBlock(data, ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const f = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], f);
    }
    poly = next;
  }
  const rem = [...data, ...new Array(ecLen).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const c = rem[i];
    if (c !== 0) {
      for (let j = 1; j < poly.length; j++) rem[i + j] ^= gfMul(poly[j], c);
    }
  }
  return rem.slice(data.length);
}

function encodeQrMatrix(rawText) {
  const text = String(rawText || '').trim() || 'https://haesung.or.kr';
  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  let bytes = encoder ? Array.from(encoder.encode(text)) : Array.from(text).map((ch) => ch.charCodeAt(0) & 0xff);

  let ver = 0;
  for (let v = 1; v <= 10; v++) {
    const [, , nb1, dc1, nb2, dc2] = QR_M_TABLE[v];
    const dataCap = nb1 * dc1 + nb2 * dc2;
    const countBits = v <= 9 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= dataCap * 8) {
      ver = v;
      break;
    }
  }
  if (!ver) {
    bytes = bytes.slice(0, 210);
    ver = 10;
  }

  const [, ecLen, nb1, dc1, nb2, dc2] = QR_M_TABLE[ver];
  const dataCap = nb1 * dc1 + nb2 * dc2;

  const bits = [];
  const pushBits = (val, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }
  const padBytes = [0xec, 0x11];
  for (let p = 0; codewords.length < dataCap; p++) codewords.push(padBytes[p & 1]);

  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < nb1; i++) {
    const d = codewords.slice(offset, offset + dc1);
    offset += dc1;
    dataBlocks.push(d);
    ecBlocks.push(rsEncodeBlock(d, ecLen));
  }
  for (let i = 0; i < nb2; i++) {
    const d = codewords.slice(offset, offset + dc2);
    offset += dc2;
    dataBlocks.push(d);
    ecBlocks.push(rsEncodeBlock(d, ecLen));
  }

  const interleaved = [];
  const maxD = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) {
    for (let b = 0; b < dataBlocks.length; b++) if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecLen; i++) {
    for (let b = 0; b < ecBlocks.length; b++) interleaved.push(ecBlocks[b][i]);
  }

  const finalBits = [];
  for (let i = 0; i < interleaved.length; i++) {
    const cw = interleaved[i];
    for (let b = 7; b >= 0; b--) finalBits.push((cw >> b) & 1);
  }

  const size = 17 + 4 * ver;
  const mat = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const setFn = (r, c, v) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mat[r][c] = v;
      isFunc[r][c] = 1;
    }
  };
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const outer = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(r, c, outer || inner ? 1 : 0);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0 ? 1 : 0);
    setFn(i, 6, i % 2 === 0 ? 1 : 0);
  }
  const align = QR_ALIGN_COORDS[ver];
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      const r0 = align[i];
      const c0 = align[j];
      if (isFunc[r0][c0]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(r0 + dr, c0 + dc, dist === 2 || dist === 0 ? 1 : 0);
        }
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunc[8][size - 1 - i] = 1;
    isFunc[size - 1 - i][8] = 1;
  }
  setFn(size - 8, 8, 1);

  if (ver >= 7) {
    const vb = QR_VER_BITS[ver];
    for (let i = 0; i < 18; i++) {
      const bit = (vb >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  let bi = 0;
  let col = size - 1;
  let upward = true;
  while (col > 0) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc >= -1; dc--) {
        const c = col + dc;
        if (!isFunc[r][c]) {
          const bit = bi < finalBits.length ? finalBits[bi++] : 0;
          mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
        }
      }
    }
    upward = !upward;
    col -= 2;
  }

  const fb = QR_FMT_M[0];
  for (let i = 0; i < 6; i++) mat[8][i] = (fb >> (14 - i)) & 1;
  mat[8][7] = (fb >> 8) & 1;
  mat[8][8] = (fb >> 7) & 1;
  mat[7][8] = (fb >> 6) & 1;
  for (let i = 0; i < 6; i++) mat[5 - i][8] = (fb >> (5 - i)) & 1;
  for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = (fb >> (14 - i)) & 1;
  for (let i = 0; i < 8; i++) mat[8][size - 8 + i] = (fb >> (7 - i)) & 1;
  return mat;
}

export function RealScannableQr({ value, size = 64, fgColor = '#111827', bgColor = '#FFFFFF' }) {
  const { pathD, total } = useMemo(() => {
    const matrix = encodeQrMatrix(value);
    const n = matrix.length;
    const quiet = 4;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) d += `M${c + quiet},${r + quiet}h1v1h-1z`;
      }
    }
    return { pathD: d, total: n + quiet * 2 };
  }, [value]);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${total} ${total}`} shapeRendering="crispEdges" className="block shrink-0" role="img" aria-label={`QR: ${value}`}>
      <rect width={total} height={total} fill={bgColor} />
      <path d={pathD} fill={fgColor} />
    </svg>
  );
}

// =====================================================================
// 2. IndexedDB 고화질 작화 · 생일 수채화 소품 영구 저장소
// =====================================================================
const ART_DB_NAME = 'haesung_jubo_modular_art_db_v1';
const ART_STORE = 'artworks';

function openArtDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(ART_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(ART_STORE)) req.result.createObjectStore(ART_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveArtToDb(key, dataUrl) {
  try {
    const db = await openArtDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(ART_STORE, 'readwrite');
      tx.objectStore(ART_STORE).put(dataUrl, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

async function loadArtFromDb(key) {
  try {
    const db = await openArtDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(ART_STORE, 'readonly');
      const req = tx.objectStore(ART_STORE).get(key);
      req.onsuccess = () => resolve(req.result || '');
      req.onerror = () => resolve('');
    });
  } catch (_) {
    return '';
  }
}

async function deleteArtFromDb(key) {
  try {
    const db = await openArtDb();
    await new Promise((resolve) => {
      const tx = db.transaction(ART_STORE, 'readwrite');
      tx.objectStore(ART_STORE).delete(key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch (_) {}
}

// 나노바나나 AI 생성기 + API 키 없는 사용자를 위한 Zero-Key 0원 폴백 캔버스 일러스트
function buildZeroKeyFallbackArtwork(slot, sermonTitle = '', themeAccent = '#D95D4F') {
  const c = document.createElement('canvas');
  c.width = slot === 'birthday_garland_art' ? 1200 : 960;
  c.height = slot === 'birthday_garland_art' ? 300 : slot === 'coloring_art' ? 720 : 640;
  const ctx = c.getContext('2d');
  const W = c.width;
  const H = c.height;

  if (slot === 'coloring_art') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    // 깔끔한 성경 말씀 색칠용 무지개·언덕·태양·별 라인아트
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.72, 240, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.72, 200, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.72, 160, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.22, H * 0.24, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, H * 0.74);
    ctx.quadraticCurveTo(W * 0.3, H * 0.62, W * 0.55, H * 0.74);
    ctx.quadraticCurveTo(W * 0.78, H * 0.82, W - 24, H * 0.7);
    ctx.stroke();
    return c.toDataURL('image/png');
  }

  // 따뜻한 에디토리얼 수채화 워시 배경 (키 없을 때)
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#FFFDF8');
  g.addColorStop(0.55, '#FDF3E7');
  g.addColorStop(1, '#F3F7F0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = themeAccent + '40';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, W - 52, H - 52);
  ctx.fillStyle = '#3B3028';
  ctx.font = '800 34px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(sermonTitle || '해성교회 유치부', W / 2, H / 2);
  return c.toDataURL('image/png');
}

async function generateNanoBananaArtwork(apiKey, prompt, fallbackSlot = 'hero_art', sermonTitle = '', accent = '#D95D4F') {
  if (!apiKey) {
    return buildZeroKeyFallbackArtwork(fallbackSlot, sermonTitle, accent);
  }
  const models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
  for (const model of models) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
          })
        }
      );
      if (!resp.ok) continue;
      const json = await resp.json();
      const imgPart = (json?.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
      if (imgPart) return `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`;
    } catch (_) {}
  }
  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: '16:9' } })
      }
    );
    if (resp.ok) {
      const json = await resp.json();
      const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) return `data:image/png;base64,${b64}`;
    }
  } catch (_) {}
  return buildZeroKeyFallbackArtwork(fallbackSlot, sermonTitle, accent);
}

// =====================================================================
// 3. 6종 스킨 · 팔레트 · 테트리스 기본 블록 카탈로그
// =====================================================================
export const JUBO_SKIN_LIST = [
  { id: 'original', code: '기존', name: '해성 오리지널', desc: '기존 4면 반접지 원형 100% 보존', accent: '#3F6B22', badgeBg: '#EEF6E8' },
  { id: 'storybook', code: 'A안', name: '동화 아치', desc: '크림 페이퍼 · 파스텔 가랜드 · 아치 일러스트', accent: '#D95D4F', badgeBg: '#FFF0EE' },
  { id: 'magazine', code: 'B안', name: '키즈 벤토', desc: '포레스트 민트 · 모눈 노트 · 2단 분할 표지', accent: '#2D6A4F', badgeBg: '#EAF6EF' },
  { id: 'minimal', code: 'C안', name: '스칸디 모던', desc: '웜 스톤 · 딥 슬레이트 · 폴라로이드 액자', accent: '#1F3A5F', badgeBg: '#EDF2F8' },
  { id: 'pastelBento', code: 'D안', name: '파스텔 스티커', desc: '라벤더 크림 · 구름 프레임 · 마스킹 테이프', accent: '#C84B7A', badgeBg: '#FDF0F6' },
  { id: 'forestPicnic', code: 'E안', name: '숲속 소풍', desc: '에크루 리넨 · 올리브 & 테라코타 그림책', accent: '#4C6B3C', badgeBg: '#EFF5EC' }
];

const SKIN_THEMES = {
  storybook: {
    pageBg: '#FFFBF5',
    cardBg: '#FFFFFF',
    cardAltBg: '#F9F6EF',
    cardAccentBg: '#FFF3EE',
    birthdayBg: '#FFFBF2',
    ink: '#2C221E',
    subInk: '#78685E',
    accent: '#D95D4F',
    secondary: '#EAB308',
    mint: '#4C9A70',
    border: '#EAE0D3',
    footerBg: '#3D2E27',
    pattern: 'dots',
    frame: 'arch',
    garlandColors: ['#E8998D', '#F3D27A', '#92C7A3', '#96BCE0', '#F2B8A2']
  },
  magazine: {
    pageBg: '#F7FBF8',
    cardBg: '#FFFFFF',
    cardAltBg: '#EFF7F1',
    cardAccentBg: '#FEF9E7',
    birthdayBg: '#FFFDF5',
    ink: '#172821',
    subInk: '#557063',
    accent: '#2D6A4F',
    secondary: '#E5A93B',
    mint: '#52B788',
    border: '#D5E6DA',
    footerBg: '#1C3B2D',
    pattern: 'grid',
    frame: 'rounded',
    garlandColors: ['#74C69D', '#F4D35E', '#8ECAE6', '#F2A68D', '#B7E4C7']
  },
  minimal: {
    pageBg: '#F8F7F4',
    cardBg: '#FFFFFF',
    cardAltBg: '#F2F4F7',
    cardAccentBg: '#F4F6FA',
    birthdayBg: '#FFFDF8',
    ink: '#162436',
    subInk: '#5E6D80',
    accent: '#1F3A5F',
    secondary: '#D4A359',
    mint: '#4F7CAC',
    border: '#DDE3EB',
    footerBg: '#162436',
    pattern: 'clean',
    frame: 'polaroid',
    garlandColors: ['#8BA8C7', '#DFC08A', '#9EB6A4', '#C8A6A1', '#A5B8CE']
  },
  pastelBento: {
    pageBg: '#FDF9FC',
    cardBg: '#FFFFFF',
    cardAltBg: '#F6F3FC',
    cardAccentBg: '#FDF1F7',
    birthdayBg: '#FFFBF4',
    ink: '#2E1E2B',
    subInk: '#7A6374',
    accent: '#C84B7A',
    secondary: '#E6A856',
    mint: '#6CB89D',
    border: '#EBDCE8',
    footerBg: '#4A253A',
    pattern: 'dots',
    frame: 'cloud',
    garlandColors: ['#EC9BB6', '#F5D287', '#9AD3BC', '#B5A8E0', '#F4B09B']
  },
  forestPicnic: {
    pageBg: '#FAF7F0',
    cardBg: '#FFFFFF',
    cardAltBg: '#F2F5EC',
    cardAccentBg: '#FBF2EA',
    birthdayBg: '#FFFBF2',
    ink: '#262B22',
    subInk: '#646E5C',
    accent: '#4C6B3C',
    secondary: '#D48A49',
    mint: '#7A9E65',
    border: '#E0E3D5',
    footerBg: '#2F4026',
    pattern: 'stripe',
    frame: 'arch',
    garlandColors: ['#95B47A', '#E2A374', '#EBD07E', '#97B8C4', '#C9977E']
  }
};

const PALETTE_OVERRIDES = {
  auto: { label: '스킨 기본' },
  coral: { label: '피치 코랄', accent: '#D95D4F', secondary: '#EAB308', mint: '#52A47E', footerBg: '#3F2A25' },
  mint: { label: '민트 포레스트', accent: '#2D6A4F', secondary: '#E5A93B', mint: '#52B788', footerBg: '#1C3B2D' },
  berry: { label: '베리 라벤더', accent: '#C84B7A', secondary: '#E6A856', mint: '#7E8CE0', footerBg: '#462339' },
  honey: { label: '허니 머스타드', accent: '#B87624', secondary: '#D98E32', mint: '#5C946E', footerBg: '#3D2F1C' },
  navy: { label: '스칸디 네이비', accent: '#1F3A5F', secondary: '#D4A359', mint: '#4F7CAC', footerBg: '#162436' }
};

const FRONT_BLOCK_META = {
  sermonBanner: { label: '설교 제목 · 본문 배너' },
  heroArt: { label: '메인 표지 일러스트' },
  worshipOrder: { label: '5대 예배 순서 요약' },
  coverBirthday: { label: '표지 이달 생일 미니 배너' },
  qrHub: { label: '스캔 QR 허브' }
};

const BACK_BLOCK_META = {
  birthday: { label: '이달 생일 축복 엽서 (전용)' },
  chant: { label: '이달의 암송 말씀' },
  news: { label: '유치부 소식 · 알림' },
  roster: { label: '이달 섬김 당번표' },
  parentLetter: { label: '부모님께 드리는 편지' },
  homeQuestion: { label: '가정 대화 · 잠자리 기도' },
  weeklyStamp: { label: '주중 6일 실천 도장판' }
};

const INNER_LEFT_BLOCK_META = {
  worshipFull: { label: '1부·2부 전체 예배 순서표' },
  homeFaith7: { label: '가정신앙교육 7일 하트 체크' },
  originalWords: { label: '원어성경 보물 단어 4개' },
  verseTrace: { label: '오늘 말씀 한 줄 따라쓰기' },
  freeMemo: { label: '자유 메모 · 설교 노트' }
};

const INNER_RIGHT_BLOCK_META = {
  activityBox: { label: '가정 활동지 (15종 실시간 연동)' },
  songChantQr: { label: '이달의 찬양·암송 가사 + QR' },
  homeQuestionInner: { label: '가정 대화 · 잠자리 기도' }
};

const DEFAULT_BLOCKS_BY_SKIN = {
  storybook: {
    front: [
      { id: 'sermonBanner', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', enabled: true, span: 2, size: 'L' },
      { id: 'worshipOrder', enabled: true, span: 2, size: 'M' },
      { id: 'coverBirthday', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'birthday', enabled: true, span: 2, size: 'M' },
      { id: 'chant', enabled: true, span: 1, size: 'M' },
      { id: 'roster', enabled: true, span: 1, size: 'M' },
      { id: 'news', enabled: true, span: 2, size: 'M' },
      { id: 'parentLetter', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', enabled: true, span: 1, size: 'M' },
      { id: 'weeklyStamp', enabled: false, span: 2, size: 'S' }
    ]
  },
  magazine: {
    front: [
      { id: 'sermonBanner', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', enabled: true, span: 1, size: 'L' },
      { id: 'worshipOrder', enabled: true, span: 1, size: 'L' },
      { id: 'coverBirthday', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'chant', enabled: true, span: 1, size: 'M' },
      { id: 'birthday', enabled: true, span: 1, size: 'M' },
      { id: 'news', enabled: true, span: 2, size: 'M' },
      { id: 'roster', enabled: true, span: 1, size: 'M' },
      { id: 'parentLetter', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', enabled: false, span: 2, size: 'S' },
      { id: 'weeklyStamp', enabled: true, span: 2, size: 'S' }
    ]
  },
  minimal: {
    front: [
      { id: 'heroArt', enabled: true, span: 2, size: 'L' },
      { id: 'sermonBanner', enabled: true, span: 2, size: 'M' },
      { id: 'worshipOrder', enabled: true, span: 2, size: 'M' },
      { id: 'coverBirthday', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'birthday', enabled: true, span: 2, size: 'M' },
      { id: 'news', enabled: true, span: 2, size: 'M' },
      { id: 'chant', enabled: true, span: 1, size: 'M' },
      { id: 'parentLetter', enabled: true, span: 1, size: 'M' },
      { id: 'roster', enabled: true, span: 2, size: 'S' },
      { id: 'homeQuestion', enabled: false, span: 2, size: 'S' },
      { id: 'weeklyStamp', enabled: false, span: 2, size: 'S' }
    ]
  },
  pastelBento: {
    front: [
      { id: 'sermonBanner', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', enabled: true, span: 2, size: 'L' },
      { id: 'coverBirthday', enabled: true, span: 2, size: 'S' },
      { id: 'worshipOrder', enabled: true, span: 2, size: 'M' },
      { id: 'qrHub', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'birthday', enabled: true, span: 2, size: 'M' },
      { id: 'chant', enabled: true, span: 1, size: 'M' },
      { id: 'parentLetter', enabled: true, span: 1, size: 'M' },
      { id: 'news', enabled: true, span: 2, size: 'M' },
      { id: 'homeQuestion', enabled: true, span: 1, size: 'M' },
      { id: 'roster', enabled: true, span: 1, size: 'M' },
      { id: 'weeklyStamp', enabled: false, span: 2, size: 'S' }
    ]
  },
  forestPicnic: {
    front: [
      { id: 'sermonBanner', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', enabled: true, span: 2, size: 'L' },
      { id: 'worshipOrder', enabled: true, span: 2, size: 'M' },
      { id: 'coverBirthday', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'birthday', enabled: true, span: 2, size: 'M' },
      { id: 'news', enabled: true, span: 2, size: 'M' },
      { id: 'parentLetter', enabled: true, span: 1, size: 'M' },
      { id: 'chant', enabled: true, span: 1, size: 'M' },
      { id: 'weeklyStamp', enabled: true, span: 2, size: 'S' },
      { id: 'roster', enabled: false, span: 1, size: 'S' },
      { id: 'homeQuestion', enabled: false, span: 1, size: 'S' }
    ]
  }
};

const DEFAULT_INNER_LEFT_BLOCKS = [
  { id: 'worshipFull', enabled: true, span: 2, size: 'L' },
  { id: 'homeFaith7', enabled: true, span: 2, size: 'M' },
  { id: 'originalWords', enabled: false, span: 2, size: 'M' },
  { id: 'verseTrace', enabled: false, span: 2, size: 'S' },
  { id: 'freeMemo', enabled: false, span: 2, size: 'S' }
];

const DEFAULT_INNER_RIGHT_BLOCKS = [
  { id: 'activityBox', enabled: true, span: 2, size: 'L' },
  { id: 'songChantQr', enabled: true, span: 2, size: 'M' },
  { id: 'homeQuestionInner', enabled: false, span: 2, size: 'S' }
];

export const DEFAULT_PORTLETS = [
  { id: 'birthday', label: '이달 생일 축복 엽서', enabled: true },
  { id: 'chant', label: '암송 챈트', enabled: true },
  { id: 'news', label: '광고 · 소식', enabled: true },
  { id: 'parentLetter', label: '부모님께 드리는 글', enabled: true }
];

export const MODULAR_ACTIVITY_MODES = [
  { id: 'studioSync', label: '활동지 탭 연동 (15종)', badge: '실시간' },
  { id: 'kidsColoring', label: '고화질 색칠 도안', badge: '출판도안' },
  { id: 'kidsWordMatch', label: '원어 짝맞추기', badge: '원어키즈' },
  { id: 'kidsPictographLab', label: '원어 그림문자 암호', badge: '원어키즈' },
  { id: 'kidsMaze', label: '주제 미로 찾기', badge: '두뇌놀이' }
];

export const DEFAULT_MODULAR_CONFIG = {
  skin: 'original',
  printLayout: 'spread',
  volNumber: 'VOL.32',
  themeKey: 'creation',
  parentLetter:
    '오늘 아이들은 모든 시간과 생명의 주인이신 하나님을 배웠습니다.\n가정에서 "하나님이 만드신 것 중 내가 제일 좋아하는 선물은 무엇일까?"를 나누어 보세요.\n잠들기 전 두 손을 잡고 축복 기도를 해주세요.',
  familyQuestion: '하나님이 나에게 주신 가장 멋진 선물은 무엇일까요?',
  homePrayer: '생명의 주인이신 하나님, 오늘도 나를 사랑하시고 지켜주셔서 감사해요. 아멘!',
  modularActivityMode: 'studioSync',
  activitySeed: 2026,
  showAnswerKey: false,
  sermonQrUrl: '',
  homeActivityQrUrl: '',
  churchNewsQrUrl: '',
  showQrHub: true,
  portlets: DEFAULT_PORTLETS,
  customOriginalWords: [],
  artPrompts: null,
  artRevision: 0,
  paletteOverride: 'auto',
  frameStyle: 'auto',
  paperPattern: 'auto',
  density: 'compact',
  showGarland: true,
  birthdayPostcardStyle: 'auto', // 'auto' | 'spotlight' | 'ticket' | 'garland'
  frontBlocks: null,
  backBlocks: null,
  innerLeftBlocks: null,
  innerRightBlocks: null,
  migratedV4: true
};

// =====================================================================
// 4. 성경 테마 딥 리서치 & 원어성경 키즈 데이터
// =====================================================================
const KIDS_PICTOGRAPH_RECIPES = [
  {
    id: 'or',
    letters: [
      { ch: 'א', name: '알레프', symbol: '하나님' },
      { ch: 'ו', name: '와우', symbol: '하늘 연결' },
      { ch: 'ר', name: '레쉬', symbol: '빛나는 머리' }
    ],
    word: 'אוֹר',
    sound: '오르',
    kor: '창조의 빛',
    story: '"빛이 있으라!" 어둠을 물리치신 하나님의 첫 번째 선물이에요.'
  },
  {
    id: 'el',
    letters: [
      { ch: 'א', name: '알레프', symbol: '가장 힘센 분' },
      { ch: 'ל', name: '라메드', symbol: '목자 지팡이' }
    ],
    word: 'אֵל',
    sound: '엘',
    kor: '하나님',
    story: '전능하신 힘으로 우리를 푸른 초장으로 인도하시는 하나님이에요.'
  },
  {
    id: 'ab',
    letters: [
      { ch: 'א', name: '알레프', symbol: '황소 대장' },
      { ch: 'ב', name: '베트', symbol: '따뜻한 집' }
    ],
    word: 'אָב',
    sound: '아브',
    kor: '아버지',
    story: '우리 집을 든든히 지켜주시는 사랑의 하나님 아버지예요.'
  },
  {
    id: 'lev',
    letters: [
      { ch: 'ל', name: '라메드', symbol: '인도 지팡이' },
      { ch: 'ב', name: '베트', symbol: '내 안의 집' }
    ],
    word: 'לֵב',
    sound: '레브',
    kor: '마음',
    story: '예수님을 사랑하고 말씀을 품는 보물 같은 마음이에요.'
  }
];

export const BIBLICAL_THEMES = {
  creation: {
    key: 'creation',
    name: '창조 · 시간과 생명의 주인',
    keywords: ['창조', '시간', '생명', '주인', '빛', '전도서', '예레미야 29', '창세기 1', '지으신'],
    mazeStart: '씨앗',
    mazeGoal: '빛',
    parentLetter:
      '오늘 아이들은 모든 시간과 생명의 주인이신 하나님을 배웠습니다.\n가정에서 아이를 꼭 안아주며 "하나님이 너를 최고로 멋지게 지으셨어!"라고 축복해 주세요.',
    familyQuestion: '하나님이 만드신 것 중 내가 제일 좋아하는 선물은 무엇인가요?',
    homePrayer: '나를 멋지게 지으신 하나님, 오늘도 생명을 주셔서 감사해요. 아멘!',
    words: [
      { orig: 'אוֹר', sound: '오르', kor: '반짝이는 빛', lang: '히브리어' },
      { orig: 'בָּרָא', sound: '바라', kor: '창조하시다', lang: '히브리어' },
      { orig: 'אֵל', sound: '엘', kor: '전능한 하나님', lang: '히브리어' },
      { orig: 'ζωή', sound: '조에', kor: '살아있는 생명', lang: '헬라어' }
    ],
    recipeId: 'or'
  },
  storm: {
    key: 'storm',
    name: '풍랑을 잠잠케 하신 예수님',
    keywords: ['풍랑', '바다', '파도', '잠잠', '배', '갈릴리', '마가복음 4', '두려움', '평안'],
    mazeStart: '갈릴리 배',
    mazeGoal: '평안',
    parentLetter:
      '오늘 아이들은 예수님께서 거센 풍랑도 말씀 한마디로 잠잠하게 하신다는 말씀을 배웠습니다.\n가정에서 "무서울 때 누구를 의지해야 할까요?"를 함께 이야기하고 기도해 주세요.',
    familyQuestion: '무섭거나 걱정될 때 누구의 이름을 부르며 기도할까요?',
    homePrayer: '바람과 바다도 다스리시는 예수님, 언제나 제 손을 잡아주세요. 아멘!',
    words: [
      { orig: 'שָׁלוֹם', sound: '샬롬', kor: '평안·평화', lang: '히브리어' },
      { orig: 'מַיִם', sound: '마임', kor: '바다·물결', lang: '히브리어' },
      { orig: 'πίστις', sound: '피스티스', kor: '믿음', lang: '헬라어' },
      { orig: 'Ἰησοῦς', sound: '예수스', kor: '구원자 예수님', lang: '헬라어' }
    ],
    recipeId: 'el'
  },
  shepherd: {
    key: 'shepherd',
    name: '선한 목자 되신 예수님',
    keywords: ['목자', '어린양', '시편 23', '초장', '인도', '요한복음 10', '돌보심'],
    mazeStart: '아기양',
    mazeGoal: '목자',
    parentLetter:
      '오늘 아이들은 길 잃은 어린양 한 마리까지 찾아와 안아주시는 선한 목자 예수님을 만났습니다.\n가정에서 시편 23편 1절을 함께 외우며 감사 기도를 올려보세요.',
    familyQuestion: '아기양이 목자님의 목소리를 잘 들으려면 어떻게 해야 할까요?',
    homePrayer: '선한 목자 예수님, 우리 가족을 푸른 초장으로 인도해 주세요. 아멘!',
    words: [
      { orig: 'רֹעֶה', sound: '로에', kor: '선한 목자', lang: '히브리어' },
      { orig: 'לֵב', sound: '레브', kor: '따뜻한 마음', lang: '히브리어' },
      { orig: 'חֶסֶד', sound: '헤세드', kor: '변함없는 사랑', lang: '히브리어' },
      { orig: 'εἰρήνη', sound: '에이레네', kor: '평안한 쉼', lang: '헬라어' }
    ],
    recipeId: 'lev'
  },
  ark: {
    key: 'ark',
    name: '노아의 방주와 무지개 언약',
    keywords: ['노아', '방주', '무지개', '홍수', '순종', '언약', '창세기 6', '창세기 9'],
    mazeStart: '동물친구',
    mazeGoal: '방주',
    parentLetter:
      '오늘 아이들은 끝까지 하나님 말씀에 순종해 방주를 지은 노아와 무지개 약속을 배웠습니다.\n가정에서 "하나님은 약속을 꼭 지키시는 분!"이라고 함께 고백해 주세요.',
    familyQuestion: '오늘 집에서 기쁘게 순종할 수 있는 작은 일은 무엇일까요?',
    homePrayer: '약속을 꼭 지키시는 하나님, 노아처럼 기쁘게 순종할래요. 아멘!',
    words: [
      { orig: 'בְּרִית', sound: '베리트', kor: '무지개 약속', lang: '히브리어' },
      { orig: 'נֹחַ', sound: '노아흐', kor: '안식과 위로', lang: '히브리어' },
      { orig: 'שָׁמַע', sound: '샤마', kor: '잘 듣고 순종', lang: '히브리어' },
      { orig: 'אָמֵן', sound: '아멘', kor: '정말 그래요', lang: '히브리어' }
    ],
    recipeId: 'ab'
  },
  christmas: {
    key: 'christmas',
    name: '아기 예수님 탄생 · 성탄절',
    keywords: ['성탄', '탄생', '아기 예수', '베들레헴', '마구간', '임마누엘', '누가복음 2'],
    mazeStart: '동방박사',
    mazeGoal: '베들레헴',
    parentLetter:
      '오늘 아이들은 우리를 구원하시기 위해 가장 낮은 구유에 오신 아기 예수님 이야기를 들었습니다.\n가정에서 예수님께 드리고 싶은 마음의 선물을 함께 나누어 보세요.',
    familyQuestion: '아기 예수님께 내가 드리고 싶은 가장 멋진 생일 선물은 무엇인가요?',
    homePrayer: '임마누엘 예수님, 우리 곁에 와 주셔서 정말 감사해요. 아멘!',
    words: [
      { orig: 'עִמָּנוּאֵל', sound: '임마누엘', kor: '함께하시는 하나님', lang: '히브리어' },
      { orig: 'שִׂמְחָה', sound: '심하', kor: '큰 기쁨', lang: '히브리어' },
      { orig: 'χαρά', sound: '카라', kor: '기쁜 소식', lang: '헬라어' },
      { orig: 'Χριστός', sound: '크리스토스', kor: '구원자 왕', lang: '헬라어' }
    ],
    recipeId: 'ab'
  },
  easter: {
    key: 'easter',
    name: '다시 사신 예수님 · 부활절',
    keywords: ['부활', '십자가', '빈 무덤', '다시 사', '구원', '마태복음 28', '요한복음 3'],
    mazeStart: '새벽길',
    mazeGoal: '부활생명',
    parentLetter:
      '오늘 아이들은 십자가 사랑과 죽음을 이기신 부활의 예수님을 만났습니다.\n가정에서 "예수님이 다시 사셨어요!"라고 기쁘게 선포해 보세요.',
    familyQuestion: '다시 살아나신 예수님께 지금 제일 하고 싶은 말은 무엇인가요?',
    homePrayer: '다시 살아나신 예수님, 영원한 생명을 주셔서 감사해요. 아멘!',
    words: [
      { orig: 'ἀγάπη', sound: '아가페', kor: '끝없는 사랑', lang: '헬라어' },
      { orig: 'ζωή', sound: '조에', kor: '부활의 생명', lang: '헬라어' },
      { orig: 'νίκη', sound: '니케', kor: '빛나는 승리', lang: '헬라어' },
      { orig: 'σταυρός', sound: '스타우로스', kor: '사랑의 십자가', lang: '헬라어' }
    ],
    recipeId: 'lev'
  },
  love: {
    key: 'love',
    name: '사랑과 나눔 · 오병이어 · 감사',
    keywords: ['오병이어', '나눔', '도시락', '감사', '추수', '열매', '친구', '이웃', '사랑'],
    mazeStart: '도시락',
    mazeGoal: '나눔기적',
    parentLetter:
      '오늘 아이들은 작은 것도 기쁘게 나눌 때 놀라운 기적을 베푸시는 예수님을 배웠습니다.\n가정에서 이번 주 이웃이나 친구에게 나눌 작은 사랑을 실천해 보세요.',
    familyQuestion: '친구와 나누면 기쁨이 두 배가 되는 것은 무엇일까요?',
    homePrayer: '기적을 베푸시는 예수님, 기쁘게 나누는 따뜻한 마음을 주세요. 아멘!',
    words: [
      { orig: 'ἀγάπη', sound: '아가페', kor: '하나님 사랑', lang: '헬라어' },
      { orig: 'תּוֹדָה', sound: '토다', kor: '감사와 찬양', lang: '히브리어' },
      { orig: 'לֶחֶם', sound: '레헴', kor: '생명의 떡', lang: '히브리어' },
      { orig: 'אָב', sound: '아브', kor: '하늘 아버지', lang: '히브리어' }
    ],
    recipeId: 'ab'
  }
};

export function buildArtPromptsForTheme(sermonTitle, sermonVerse, themeObj) {
  const title = sermonTitle || themeObj.name;
  const verse = sermonVerse || '';
  return {
    storybook: `Warm Korean children's picture book watercolor and gouache illustration for a preschool Sunday school bulletin: "${title}" (${verse}), gentle smiling Jesus and joyful Korean kindergarten children in a sunlit warm pastel scene, editorial storybook brushwork, full-bleed composition, NO text, NO letters.`,
    magazine: `High-craft editorial 3D clay and soft storybook vertical illustration for a children's church magazine: "${title}" (${verse}), expressive gentle Jesus and cute biblical characters, rich warm lighting, tactile handcrafted clay texture, vertical 3:4 portrait composition, NO text, NO letters.`,
    coloring: `Professional Korean preschool children's coloring book page line art: "${title}" (${verse}), crisp smooth bold black ink outlines only on pure white background, large simple shapes easy for 5-year-old kids to color with crayons, NO shading, NO grayscale, NO color fill, NO text.`
  };
}

export function runDeepSermonResearch(sermonTitle = '', sermonVerse = '', chantVerse = '') {
  const combined = `${sermonTitle} ${sermonVerse} ${chantVerse}`.toLowerCase();
  let bestTheme = BIBLICAL_THEMES.creation;
  let bestScore = -1;
  Object.values(BIBLICAL_THEMES).forEach((t) => {
    let score = 0;
    t.keywords.forEach((kw) => {
      if (combined.includes(kw.toLowerCase())) score += 2;
    });
    if (score > bestScore) {
      bestScore = score;
      bestTheme = t;
    }
  });
  const personalizedLetter = sermonTitle
    ? `오늘 아이들은 "${sermonTitle}" (${sermonVerse || '오늘의 말씀'}) 말씀을 배웠습니다.\n가정에서 "${bestTheme.familyQuestion}"를 아이와 함께 나누어 보세요.\n그리고 두 손을 잡고 축복하며 기도해 주세요.`
    : bestTheme.parentLetter;

  return {
    themeKey: bestTheme.key,
    themeName: bestTheme.name,
    parentLetter: personalizedLetter,
    familyQuestion: bestTheme.familyQuestion,
    homePrayer: bestTheme.homePrayer,
    matchedOriginalWords: bestTheme.words,
    artPrompts: buildArtPromptsForTheme(sermonTitle, sermonVerse, bestTheme)
  };
}

// =====================================================================
// 5. 공통 유틸리티 (태그 제거 · 생일자 상세 파싱 · 미로 · 테마 해석)
// =====================================================================
function stripColorTags(text) {
  return String(text || '').replace(/\[[a-z]:([^\]]+)\]/g, '$1');
}

function seededRng(seed) {
  let a = Number(seed) || 2026;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(arr, seed) {
  const rng = seededRng(seed);
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildCleanMaze(cols, rows, seed) {
  const rng = seededRng(seed);
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ top: true, right: true, bottom: true, left: true, v: false }))
  );
  const dirs = [
    { dr: -1, dc: 0, w: 'top', o: 'bottom' },
    { dr: 0, dc: 1, w: 'right', o: 'left' },
    { dr: 1, dc: 0, w: 'bottom', o: 'top' },
    { dr: 0, dc: -1, w: 'left', o: 'right' }
  ];
  const stack = [[0, 0]];
  grid[0][0].v = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const nexts = dirs
      .map((d) => ({ ...d, nr: r + d.dr, nc: c + d.dc }))
      .filter((d) => d.nr >= 0 && d.nr < rows && d.nc >= 0 && d.nc < cols && !grid[d.nr][d.nc].v);
    if (!nexts.length) stack.pop();
    else {
      const pick = nexts[Math.floor(rng() * nexts.length)];
      grid[r][c][pick.w] = false;
      grid[pick.nr][pick.nc][pick.o] = false;
      grid[pick.nr][pick.nc].v = true;
      stack.push([pick.nr, pick.nc]);
    }
  }
  const q = [[[0, 0]]];
  const seen = new Set(['0,0']);
  let solution = [];
  while (q.length) {
    const path = q.shift();
    const [r, c] = path[path.length - 1];
    if (r === rows - 1 && c === cols - 1) {
      solution = path;
      break;
    }
    dirs.forEach((d) => {
      if (!grid[r][c][d.w]) {
        const nr = r + d.dr;
        const nc = c + d.dc;
        const k = `${nr},${nc}`;
        if (!seen.has(k)) {
          seen.add(k);
          q.push([...path, [nr, nc]]);
        }
      }
    });
  }
  return { grid, solution };
}

// 생일자 문자열("강선우(12월 14일), 김하은") + 출석부 공유 생일 DB 자동 보강
function parseRichBirthdayEntries(rawBirthdays, monthNum) {
  const sharedMap = new Map();
  try {
    const att = JSON.parse(localStorage.getItem('haesung_kindergarten_attendance_v2') || 'null');
    const shared = JSON.parse(localStorage.getItem('haesung_shared_birthdays_v1') || '[]');
    const source = Array.isArray(att?.students) && att.students.length ? att.students : Array.isArray(shared) ? shared : [];
    source.forEach((s) => {
      if (!s?.name) return;
      const nm = String(s.name).trim();
      const b = String(s.birthday || '').trim();
      const m = b.match(/(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/);
      if (m) {
        sharedMap.set(nm, {
          dateDot: `${Number(m[1])}.${String(Number(m[2])).padStart(2, '0')}`,
          className: s.className || ''
        });
      }
    });
  } catch (_) {}

  const raw = String(rawBirthdays || '').trim();
  if (!raw) return [];
  return raw
    .split(/[,/·\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((token) => {
      const m = token.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
      const name = (m ? m[1] : token).trim();
      let dateDot = '';
      if (m && m[2]) {
        const dm = m[2].match(/(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/);
        dateDot = dm ? `${Number(dm[1])}.${String(Number(dm[2])).padStart(2, '0')}` : m[2].trim();
      }
      const lookup = sharedMap.get(name);
      if (!dateDot && lookup?.dateDot) dateDot = lookup.dateDot;
      return {
        name,
        dateDot,
        className: lookup?.className || '',
        monthLabel: monthNum ? `${monthNum}월` : ''
      };
    });
}

function resolveSkinTheme(skin, modular) {
  const base = SKIN_THEMES[skin] || SKIN_THEMES.storybook;
  const ov = PALETTE_OVERRIDES[modular.paletteOverride || 'auto'] || {};
  return {
    ...base,
    accent: ov.accent || base.accent,
    secondary: ov.secondary || base.secondary,
    mint: ov.mint || base.mint,
    footerBg: ov.footerBg || base.footerBg,
    frame: modular.frameStyle && modular.frameStyle !== 'auto' ? modular.frameStyle : base.frame,
    pattern: modular.paperPattern && modular.paperPattern !== 'auto' ? modular.paperPattern : base.pattern
  };
}

function getPaperPatternStyle(pattern, bgColor, borderColor) {
  if (pattern === 'dots') {
    return {
      backgroundColor: bgColor,
      backgroundImage: `radial-gradient(${borderColor} 1px, transparent 1px)`,
      backgroundSize: '14px 14px'
    };
  }
  if (pattern === 'grid') {
    return {
      backgroundColor: bgColor,
      backgroundImage: `linear-gradient(to right, ${borderColor}55 1px, transparent 1px), linear-gradient(to bottom, ${borderColor}55 1px, transparent 1px)`,
      backgroundSize: '18px 18px'
    };
  }
  if (pattern === 'stripe') {
    return {
      backgroundColor: bgColor,
      backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 18px, ${borderColor}35 18px, ${borderColor}35 19px)`
    };
  }
  return { backgroundColor: bgColor };
}

const LEGACY_BLOCK_ID_MAP = {
  fullWorshipOrder: 'worshipFull',
  homeFaithCheck: 'homeFaith7',
  oneLineTrace: 'verseTrace',
  customMemo: 'freeMemo',
  activitySheet: 'activityBox',
  songAndVerseQr: 'songChantQr'
};

function sanitizeBlockList(rawList, fallbackList, validIds) {
  if (!Array.isArray(rawList) || !rawList.length) return fallbackList;
  const seen = new Set();
  const normalized = [];
  rawList.forEach((b) => {
    if (!b || !b.id) return;
    const mappedId = LEGACY_BLOCK_ID_MAP[b.id] || b.id;
    if (!validIds.has(mappedId) || seen.has(mappedId)) return;
    seen.add(mappedId);
    normalized.push({ ...b, id: mappedId });
  });
  fallbackList.forEach((fb) => {
    if (!seen.has(fb.id)) normalized.push({ ...fb });
  });
  return normalized.length ? normalized : fallbackList;
}

function getEffectiveBlocks(skin, modular, sideKey) {
  const sk = DEFAULT_BLOCKS_BY_SKIN[skin] || DEFAULT_BLOCKS_BY_SKIN.storybook;
  if (sideKey === 'front') {
    return sanitizeBlockList(modular.frontBlocks, sk.front, new Set(Object.keys(FRONT_BLOCK_META)));
  }
  if (sideKey === 'back') {
    return sanitizeBlockList(modular.backBlocks, sk.back, new Set(Object.keys(BACK_BLOCK_META)));
  }
  if (sideKey === 'innerLeft') {
    return sanitizeBlockList(modular.innerLeftBlocks, DEFAULT_INNER_LEFT_BLOCKS, new Set(Object.keys(INNER_LEFT_BLOCK_META)));
  }
  return sanitizeBlockList(modular.innerRightBlocks, DEFAULT_INNER_RIGHT_BLOCKS, new Set(Object.keys(INNER_RIGHT_BLOCK_META)));
}

function packTetrisRows(blocks) {
  const active = (blocks || []).filter((b) => b.enabled);
  const rows = [];
  let pending = null;
  active.forEach((b) => {
    if (b.span === 2) {
      if (pending) {
        rows.push([pending]);
        pending = null;
      }
      rows.push([b]);
    } else if (!pending) {
      pending = b;
    } else {
      rows.push([pending, b]);
      pending = null;
    }
  });
  if (pending) rows.push([pending]);
  return rows;
}

function getRowFlexWeight(row) {
  const sizeScore = { S: 0.74, M: 1.05, L: 1.52 };
  return Math.max(...row.map((b) => sizeScore[b.size] || 1));
}

function isFrontFlexRow(row) {
  return row.some((b) => b.id === 'heroArt');
}

function getWorshipOrderCards(data) {
  return [
    { id: 'praise', label: '찬양', value: data.praiseLeader || '다 같이', icon: Music },
    { id: 'prayer', label: '기도', value: data.prayerPerson || '담당 교사', icon: Heart },
    { id: 'verse', label: '말씀', value: data.sermonVerse || '성경 본문', icon: BookOpen },
    { id: 'sermon', label: '설교', value: data.preacher || '전도사님', icon: Sparkles },
    { id: 'offering', label: '헌금', value: data.offeringKid || '헌금 위원', icon: Coins }
  ];
}

function getActiveQrItems(data, modular) {
  return [
    { id: 'song', label: '찬양 율동', url: data.songQrUrl },
    { id: 'chant', label: '말씀 챈트', url: data.verseQrUrl },
    { id: 'sermon', label: '오늘 말씀', url: modular.sermonQrUrl },
    { id: 'home', label: '가정 활동', url: modular.homeActivityQrUrl },
    { id: 'church', label: '교회 소식', url: modular.churchNewsQrUrl }
  ].filter((c) => String(c.url || '').trim().length > 3);
}

function getStaffPairs(data) {
  const out = [];
  (data.fixed?.staffLines || []).forEach((line) => {
    String(line || '').split('/').forEach((seg) => {
      const m = seg.trim().match(/^([^:]+):(.+)$/);
      if (m) out.push({ role: m[1].trim(), name: m[2].trim() });
    });
  });
  return out.slice(0, 4);
}

// =====================================================================
// 6. 에디토리얼 그림책 소품 (가랜드 · 캘리그라피 밑줄 · 수채화 케이크 · 풍선/하트/반짝이)
//    - 이모지 0%, 굵은 검정 테두리 0%, 투명 PNG 업로드 최우선 + 저채도 수채화 벡터 폴백
// =====================================================================
function BuntingGarlandSvg({ colors = ['#E8998D', '#F3D27A', '#92C7A3', '#96BCE0'] }) {
  return (
    <svg viewBox="0 0 512 24" className="w-full h-[18px] block shrink-0" aria-hidden="true">
      <path d="M0 4 Q128 14 256 6 Q384 14 512 4" fill="none" stroke="#C5B39A" strokeWidth="1.2" />
      {Array.from({ length: 11 }, (_, i) => {
        const x = 24 + i * 44;
        const y = i % 2 === 0 ? 8 : 10;
        return (
          <polygon
            key={i}
            points={`${x},${y} ${x + 22},${y + 1} ${x + 11},${y + 13}`}
            fill={colors[i % colors.length]}
            opacity="0.88"
          />
        );
      })}
    </svg>
  );
}

function MiniStationeryGarland({ imageSrc = '', colors = ['#92C7A3', '#E8998D', '#F3D27A', '#96BCE0'] }) {
  if (imageSrc) {
    return (
      <div className="w-full h-[22px] overflow-hidden flex items-center justify-center pointer-events-none select-none shrink-0">
        <img src={imageSrc} alt="" className="w-[96%] h-full object-contain block" />
      </div>
    );
  }
  return (
    <svg viewBox="0 0 360 24" className="w-full h-[16px] block shrink-0 pointer-events-none" aria-hidden="true">
      <path d="M12 4 Q180 18 348 4" fill="none" stroke="#BFA88B" strokeWidth="1.15" strokeLinecap="round" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 32 + i * 33;
        const archY = 7 + Math.sin(((i + 0.5) / 9) * Math.PI) * 5.5;
        return (
          <polygon
            key={i}
            points={`${x},${archY} ${x + 20},${archY + 0.5} ${x + 10},${archY + 11}`}
            fill={colors[i % colors.length]}
            opacity="0.82"
          />
        );
      })}
    </svg>
  );
}

function MaskingTapeStrip({ color = '#F4C44E' }) {
  return (
    <div
      className="w-14 h-3 rounded-[2px] opacity-75 pointer-events-none"
      style={{ background: color, transform: 'rotate(-1.5deg)' }}
    />
  );
}

function SproutVector({ color = '#52A47E' }) {
  return (
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" className="shrink-0" aria-hidden="true">
      <path d="M10 17V9M10 11c0-4 2.8-6.5 6.5-6.5 0 3.8-2.8 6.5-6.5 6.5zM10 13c0-3.2-2.4-5.5-5.8-5.5 0 3.2 2.4 5.5 5.8 5.5z" fill={color} opacity="0.28" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

// 코너 앵커용 수채화 생일 케이크 소품 (투명 PNG 최우선 + 저채도 수채화 폴백)
function WatercolorCakeProp({ imageSrc = '', sizeClass = 'w-[62px] h-[62px]' }) {
  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt="생일 케이크"
        className={`${sizeClass} object-contain block pointer-events-none select-none shrink-0`}
        style={{ mixBlendMode: 'multiply' }}
      />
    );
  }
  return (
    <svg viewBox="0 0 96 92" className={`${sizeClass} block pointer-events-none shrink-0`} aria-hidden="true">
      <defs>
        <linearGradient id="wcCakeBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="55%" stopColor="#FBE9E1" />
          <stop offset="100%" stopColor="#F2D4C8" />
        </linearGradient>
        <linearGradient id="wcStand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5ECE1" />
          <stop offset="100%" stopColor="#DFD0BE" />
        </linearGradient>
      </defs>
      {[36, 48, 60].map((cx, i) => (
        <g key={i}>
          <rect x={cx - 2} y={i === 1 ? 18 : 22} width="4" height={i === 1 ? 20 : 16} rx="2" fill={i === 1 ? '#E6C16C' : '#E7A9A1'} />
          <path d={`M${cx} ${i === 1 ? 9 : 13} Q${cx + 3} ${i === 1 ? 14 : 18} ${cx} ${i === 1 ? 18 : 21.5} Q${cx - 3} ${i === 1 ? 14 : 18} ${cx} ${i === 1 ? 9 : 13} Z`} fill="#F2AE4B" />
        </g>
      ))}
      <path d="M40 72 L56 72 L59 83 Q48 86 37 83 Z" fill="url(#wcStand)" />
      <ellipse cx="48" cy="72" rx="35" ry="6" fill="#FAF4EC" stroke="#E1D2C0" strokeWidth="1" />
      <path d="M23 44 L73 44 L73 66 Q73 72 48 72 Q23 72 23 66 Z" fill="url(#wcCakeBody)" stroke="#E4C6BA" strokeWidth="0.9" />
      <ellipse cx="48" cy="44" rx="26" ry="7.5" fill="#FFFDF9" stroke="#EBE0D2" strokeWidth="0.9" />
      {[31, 48, 65].map((sx, idx) => (
        <g key={idx} transform={`translate(${sx}, ${idx === 1 ? 42 : 40})`}>
          <ellipse cx="0" cy="0" rx="4.6" ry="4" fill="#D9605B" />
          <path d="M-3 -3.2 Q0 -5.5 3 -3.2 Q0 -2.2 -3 -3.2 Z" fill="#6F9F74" />
        </g>
      ))}
    </svg>
  );
}

// 코너 앵커용 수채화 파스텔 풍선 + 하트 + 골드 반짝이 소품
function WatercolorBalloonProp({ imageSrc = '', sizeClass = 'w-[60px] h-[64px]', colors = ['#F1B7B3', '#A8CBB7', '#F2D68B'] }) {
  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt="축하 풍선"
        className={`${sizeClass} object-contain block pointer-events-none select-none shrink-0`}
        style={{ mixBlendMode: 'multiply' }}
      />
    );
  }
  return (
    <svg viewBox="0 0 88 96" className={`${sizeClass} block pointer-events-none shrink-0`} aria-hidden="true">
      {/* 마끈 리본 & 줄 */}
      <path d="M28 52 Q36 68 44 82 M46 44 Q46 66 44 82 M62 54 Q52 68 44 82" fill="none" stroke="#BFA88B" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M38 82 Q44 79 50 82 Q44 86 38 82 Z" fill="none" stroke="#BFA88B" strokeWidth="1.2" />
      {/* 파스텔 수채화 풍선 3개 */}
      <ellipse cx="27" cy="38" rx="13" ry="15.5" fill={colors[0]} opacity="0.88" />
      <ellipse cx="22.5" cy="33" rx="3" ry="5" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 22.5 33)" />
      <ellipse cx="46" cy="27" rx="14" ry="16.5" fill={colors[1]} opacity="0.88" />
      <ellipse cx="41" cy="21" rx="3.2" ry="5.5" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 41 21)" />
      <ellipse cx="62" cy="40" rx="12.5" ry="15" fill={colors[2]} opacity="0.9" />
      <ellipse cx="58" cy="35" rx="2.8" ry="4.5" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 58 35)" />
      {/* 손그림 하트 1개 */}
      <path d="M18 17 C16 14 11 15 12 19 C13 22 18 25 18 25 C18 25 23 22 24 19 C25 15 20 14 18 17 Z" fill="#E68A7E" opacity="0.85" />
      {/* 골드 4각 반짝이 2개 */}
      <path d="M72 15 L73.8 19.2 L78 21 L73.8 22.8 L72 27 L70.2 22.8 L66 21 L70.2 19.2 Z" fill="#E5BE67" />
      <path d="M16 64 L17.1 66.9 L20 68 L17.1 69.1 L16 72 L14.9 69.1 L12 68 L14.9 66.9 Z" fill="#E5BE67" opacity="0.9" />
    </svg>
  );
}

// =====================================================================
// 7. 생일자 전용 그림책 축복 엽서 모듈 (인원수 적응형 · 탈-AI · 탈-이모지)
//    - 1명: 스포트라이트 캘리그라피 축복 엽서형
//    - 2~3명: 날짜 배지 파티 티켓형
//    - 4명+: 가랜드 2열 명단형
// =====================================================================
function BirthdayPostcardCard({
  entries,
  month,
  blessing,
  theme,
  isHalf = false,
  isStickerSkin = false,
  stylePref = 'auto',
  cakeSrc = '',
  balloonSrc = '',
  garlandSrc = ''
}) {
  const count = entries.length;
  const resolvedLayout =
    stylePref && stylePref !== 'auto'
      ? stylePref
      : count <= 1
      ? 'spotlight'
      : count <= 3
      ? 'ticket'
      : 'garland';

  const serifFamily = "'Nanum Myeongjo', 'Gowun Batang', Georgia, serif";

  return (
    <div
      className="w-full h-full rounded-[18px] relative overflow-hidden flex flex-col justify-between box-border"
      style={{
        background: theme.birthdayBg || '#FFFBF2',
        border: '1px solid #E5D4B3',
        padding: isStickerSkin ? '12px 10px 8px' : '7px 10px 8px'
      }}
    >
      {/* 안쪽 4px 간격 골드 점선 스티치 엽서 테두리 */}
      <div
        className="absolute inset-[4px] rounded-[14px] pointer-events-none"
        style={{ border: '1px dashed #DFC89B' }}
      />

      {isStickerSkin && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
          <MaskingTapeStrip color="#F4C44E" />
        </div>
      )}

      {/* 상단 파스텔 종이 가랜드 */}
      <div className="relative z-10 -mx-1">
        <MiniStationeryGarland imageSrc={garlandSrc} colors={theme.garlandColors} />
      </div>

      {/* 중앙 메인 영역: 코너 앵커 케이크(좌하) & 풍선·하트·반짝이(우하) 프레이밍 */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-2 min-h-0">
        {/* 좌측 하단 코너 앵커 케이크 */}
        {!isHalf && (
          <div className="absolute -left-1 -bottom-1.5 z-0 opacity-95">
            <WatercolorCakeProp imageSrc={cakeSrc} sizeClass={count <= 1 ? 'w-[66px] h-[66px]' : 'w-[54px] h-[54px]'} />
          </div>
        )}
        {/* 우측 하단 코너 앵커 풍선·하트·반짝이 */}
        {!isHalf && (
          <div className="absolute -right-1 -bottom-1.5 z-0 opacity-95">
            <WatercolorBalloonProp
              imageSrc={balloonSrc}
              sizeClass={count <= 1 ? 'w-[64px] h-[68px]' : 'w-[52px] h-[56px]'}
              colors={[theme.garlandColors[0], theme.garlandColors[2], theme.garlandColors[1]]}
            />
          </div>
        )}

        {/* 캘리그라피 타이틀 헤더 */}
        <div className="relative z-10 text-center leading-none mb-1">
          <span
            className="text-[8.5px] font-bold tracking-[0.14em] uppercase"
            style={{ color: theme.subInk }}
          >
            {month}월의 주인공
          </span>
          <div
            className={`${isHalf ? 'text-[13px]' : 'text-[15.5px]'} font-black tracking-tight mt-0.5`}
            style={{ color: theme.accent, fontFamily: serifFamily }}
          >
            생일 축하해요!
          </div>
        </div>

        {/* 인원수 적응형 콘텐츠 본문 */}
        <div className={`relative z-10 w-full flex flex-col items-center justify-center ${isHalf ? '' : 'px-[54px]'}`}>
          {count === 0 ? (
            <div className="text-center py-1">
              <div className="text-[11px] font-bold" style={{ color: theme.ink }}>
                {month}월에 태어난 귀한 친구들을 축복해요
              </div>
            </div>
          ) : resolvedLayout === 'spotlight' ? (
            // 1명: 스포트라이트 축복 엽서형
            <div className="flex flex-col items-center text-center">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {entries[0].dateDot && (
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[8.5px] font-mono font-bold border"
                    style={{ background: '#FFFFFF', borderColor: '#DFC89B', color: theme.accent }}
                  >
                    {entries[0].dateDot}
                  </span>
                )}
                <span
                  className={`${isHalf ? 'text-[16px]' : 'text-[20px]'} font-black tracking-tight leading-none`}
                  style={{ color: theme.ink, fontFamily: serifFamily }}
                >
                  {entries[0].name}
                </span>
                <span className="text-[10px] font-bold" style={{ color: theme.subInk }}>
                  어린이
                </span>
              </div>
              {/* 손그림 수채화 붓터치 밑줄 */}
              <svg viewBox="0 0 130 8" className="w-[108px] h-[7px] mt-0.5 block" aria-hidden="true">
                <path d="M4 5 Q65 1 126 5" fill="none" stroke={theme.accent} strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
              </svg>
            </div>
          ) : resolvedLayout === 'ticket' ? (
            // 2~3명: 크림 파티 티켓형
            <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
              {entries.slice(0, 4).map((e, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-white/95 border flex items-center gap-1.5 shadow-2xs"
                  style={{ borderColor: '#E4D2AF' }}
                >
                  {e.dateDot && (
                    <span className="text-[8.5px] font-mono font-black" style={{ color: theme.accent }}>
                      {e.dateDot}
                    </span>
                  )}
                  <span className="text-[11px] font-black" style={{ color: theme.ink, fontFamily: serifFamily }}>
                    {e.name}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            // 4명 이상: 가랜드 2열 명단형
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 w-full max-w-[290px]">
              {entries.slice(0, 8).map((e, idx) => (
                <div key={idx} className="flex items-center justify-between gap-1 text-[9.5px] border-b border-dashed pb-0.5" style={{ borderColor: '#E8D9BC' }}>
                  <span className="flex items-center gap-1 font-black truncate" style={{ color: theme.ink }}>
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: theme.accent }} />
                    <span className="truncate">{e.name}</span>
                  </span>
                  {e.dateDot && <span className="text-[8.5px] font-mono font-bold shrink-0" style={{ color: theme.subInk }}>{e.dateDot}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 하단 축복 한 줄 (1칸 모드에서는 초미니 케이크·풍선 인라인 보조) */}
      <div className="relative z-10 flex items-center justify-center gap-1.5 pt-0.5 shrink-0">
        {isHalf && <WatercolorCakeProp imageSrc={cakeSrc} sizeClass="w-5 h-5" />}
        <div className="text-[8.5px] font-semibold text-center truncate max-w-[85%]" style={{ color: theme.subInk }}>
          {blessing || '하나님의 사랑을 듬뿍 받으며 건강하게 자라길 축복해요'}
        </div>
        {isHalf && <WatercolorBalloonProp imageSrc={balloonSrc} sizeClass="w-5 h-5" colors={[theme.garlandColors[0], theme.garlandColors[2], theme.garlandColors[1]]} />}
      </div>
    </div>
  );
}

// =====================================================================
// 8. 표지 일러스트 액자 프레임 (아치 / 구름 / 폴라로이드 / 라운드)
// =====================================================================
function FramedHeroArt({ imageSrc, sermonTitle, sermonVerse, theme, compact = false }) {
  const frameRadius =
    theme.frame === 'arch'
      ? '999px 999px 18px 18px'
      : theme.frame === 'cloud'
      ? '26px'
      : theme.frame === 'polaroid'
      ? '6px'
      : '20px';

  const innerContent = imageSrc ? (
    <img src={imageSrc} alt={sermonTitle || '주보 일러스트'} className="w-full h-full object-cover block" />
  ) : (
    <div
      className="w-full h-full flex flex-col items-center justify-center p-4 text-center"
      style={{ background: `radial-gradient(circle at 30% 20%, #FFFFFF 0%, ${theme.cardAccentBg} 70%, ${theme.cardAltBg} 100%)` }}
    >
      <div className="w-10 h-10 rounded-full bg-white/90 border flex items-center justify-center mb-2" style={{ borderColor: `${theme.accent}35`, color: theme.accent }}>
        <ImageIcon className="w-5 h-5" />
      </div>
      <div className={`${compact ? 'text-[12.5px]' : 'text-[14.5px]'} font-black break-keep leading-snug max-w-[88%]`} style={{ color: theme.ink }}>
        {sermonTitle}
      </div>
      <div className="text-[10px] font-bold mt-1" style={{ color: theme.subInk }}>{sermonVerse}</div>
      <div className="mt-2 px-2.5 py-0.5 rounded-full bg-white/90 border text-[8.5px] font-bold" style={{ borderColor: theme.border, color: theme.subInk }}>
        [모듈] 탭에서 일러스트 업로드 · 생성
      </div>
    </div>
  );

  if (theme.frame === 'polaroid') {
    return (
      <div className="w-full h-full bg-white p-2 pb-4 rounded-xl border shadow-xs flex flex-col" style={{ borderColor: theme.border }}>
        <div className="flex-1 overflow-hidden rounded-[6px] min-h-0">{innerContent}</div>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full overflow-hidden border-[3px] border-white shadow-sm relative"
      style={{
        borderRadius: frameRadius,
        outline: theme.frame === 'cloud' ? `2px dashed ${theme.accent}45` : `1px solid ${theme.border}`
      }}
    >
      {innerContent}
    </div>
  );
}

// =====================================================================
// 9. 앞면(1면 표지) 테트리스 캔버스 (CoverFrontPanel)
// =====================================================================
function CoverFrontPanel({ skin, data, modular, logoSrc, heroSrc, cakeSrc = '', balloonSrc = '' }) {
  const theme = resolveSkinTheme(skin, modular);
  const orderCards = getWorshipOrderCards(data);
  const qrs = getActiveQrItems(data, modular);
  const dateLabel = `${String(data.dateStr || '').replace(/\.$/, '')} (주일)`;
  const birthdayEntries = useMemo(() => parseRichBirthdayEntries(data.birthdays, data.month), [data.birthdays, data.month]);

  const frontBlocks = getEffectiveBlocks(skin, modular, 'front');
  const effectiveBlocks = frontBlocks.map((b) =>
    b.id === 'qrHub' ? { ...b, enabled: b.enabled && modular.showQrHub !== false && qrs.length > 0 } : b
  );
  const rows = packTetrisRows(effectiveBlocks);
  const isDenseFront = rows.length >= 5;
  const gapPx = isDenseFront ? 6 : modular.density === 'airy' ? 10 : modular.density === 'balanced' ? 8 : 7;
  const padBottom = isDenseFront ? 12 : 14;

  const renderFrontBlock = (blk, isHalf) => {
    switch (blk.id) {
      case 'sermonBanner':
        return (
          <div
            className={`w-full rounded-[18px] px-4 ${isDenseFront ? 'py-2' : 'py-2.5'} flex flex-col justify-center items-center text-center border relative overflow-hidden`}
            style={{ background: theme.cardBg, borderColor: theme.border }}
          >
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold" style={{ background: `${theme.accent}18`, color: theme.accent }}>
                {data.sermonVerse || '오늘의 말씀'}
              </span>
              {data.preacher && <span className="text-[9.5px] font-bold" style={{ color: theme.subInk }}>{data.preacher}</span>}
            </div>
            <h1 className={`${isHalf ? 'text-[16px]' : isDenseFront ? 'text-[19.5px]' : 'text-[21px]'} font-black tracking-tight leading-[1.2] mt-1 break-keep line-clamp-2`} style={{ color: theme.ink }}>
              {data.sermonTitle}
            </h1>
          </div>
        );

      case 'heroArt':
        return (
          <div className="w-full h-full min-h-0">
            <FramedHeroArt imageSrc={heroSrc} sermonTitle={data.sermonTitle} sermonVerse={data.sermonVerse} theme={theme} compact={isHalf} />
          </div>
        );

      case 'worshipOrder': {
        const chipBgs = [theme.cardAccentBg, theme.birthdayBg, theme.cardAltBg, '#F2EEFF', '#EBF7F4'];
        if (isHalf) {
          return (
            <div className="w-full h-full rounded-[18px] p-2.5 border flex flex-col justify-between gap-1.5" style={{ background: theme.cardBg, borderColor: theme.border }}>
              <div className="flex items-center justify-between px-1 shrink-0">
                <span className="text-[10px] font-black" style={{ color: theme.accent }}>오늘의 예배 순서</span>
                <SproutVector color={theme.mint} />
              </div>
              <div className="flex-1 flex flex-col justify-between gap-1.5 min-h-0">
                {orderCards.map((c, idx) => {
                  const Icon = c.icon;
                  return (
                    <div key={c.id} className="flex-1 px-2.5 py-1 rounded-xl flex items-center gap-2 min-h-0" style={{ background: chipBgs[idx % chipBgs.length] }}>
                      <div className="w-5.5 h-5.5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs" style={{ color: theme.accent }}>
                        <Icon className="w-3 h-3" />
                      </div>
                      <div className="min-w-0 leading-tight">
                        <div className="text-[8.5px] font-extrabold opacity-75" style={{ color: theme.ink }}>{c.label}</div>
                        <div className="text-[10px] font-black truncate" style={{ color: theme.ink }}>{c.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }
        return (
          <div className={`w-full rounded-[18px] px-2.5 py-2 border ${isDenseFront ? 'h-[86px]' : 'h-[94px]'}`} style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="grid grid-cols-5 gap-1.5 h-full">
              {orderCards.map((c, idx) => {
                const Icon = c.icon;
                return (
                  <div key={c.id} className="rounded-xl px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 text-center min-w-0" style={{ background: chipBgs[idx % chipBgs.length] }}>
                    <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs" style={{ color: theme.accent }}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-[9px] font-black leading-tight mt-0.5" style={{ color: theme.ink }}>{c.label}</div>
                    <div className="text-[8.5px] font-semibold leading-tight line-clamp-1 break-keep w-full" style={{ color: theme.subInk }}>{c.value}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'coverBirthday':
        return (
          <div
            className="w-full h-[60px] rounded-[16px] px-3 py-1.5 flex items-center justify-between gap-2 overflow-hidden relative"
            style={{ background: '#FFFBF2', border: '1px solid #E5D4B3' }}
          >
            <div className="absolute inset-[3px] rounded-[13px] pointer-events-none" style={{ border: '1px dashed #DFC89B' }} />
            <WatercolorCakeProp imageSrc={cakeSrc} sizeClass="w-11 h-11 relative z-10" />
            <div className="min-w-0 flex-1 text-center relative z-10">
              <div className="text-[9px] font-black leading-none" style={{ color: theme.accent, fontFamily: "'Nanum Myeongjo', Georgia, serif" }}>
                {data.month}월 생일 축하해요!
              </div>
              <div className="flex items-center justify-center gap-1.5 mt-1 overflow-hidden">
                {birthdayEntries.length > 0 ? (
                  birthdayEntries.slice(0, 4).map((e, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-white text-[9.5px] font-black border shrink-0" style={{ color: theme.ink, borderColor: '#E6D6B7' }}>
                      {e.dateDot ? `${e.dateDot} ` : ''}{e.name}
                    </span>
                  ))
                ) : (
                  <span className="text-[9.5px] font-bold truncate" style={{ color: theme.subInk }}>이달의 생일 친구를 축복해요</span>
                )}
              </div>
            </div>
            <WatercolorBalloonProp
              imageSrc={balloonSrc}
              sizeClass="w-10 h-11 relative z-10"
              colors={[theme.garlandColors[0], theme.garlandColors[2], theme.garlandColors[1]]}
            />
          </div>
        );

      case 'qrHub':
      default: {
        const qrSize = isHalf ? 46 : isDenseFront ? 52 : qrs.length >= 5 ? 54 : qrs.length === 4 ? 58 : 62;
        return (
          <div className={`w-full rounded-[18px] px-3.5 py-2 border flex flex-col justify-center ${isDenseFront ? 'h-[98px]' : 'h-[112px]'}`} style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[9.5px] font-black" style={{ color: theme.accent }}>카메라로 찍어보세요</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>찬양 · 챈트 · 영상</span>
            </div>
            <div className="flex items-center justify-around gap-1.5">
              {qrs.map((q) => (
                <div key={q.id} className="flex flex-col items-center text-center min-w-0">
                  <div className="p-1 rounded-lg bg-white border" style={{ borderColor: theme.border }}>
                    <RealScannableQr value={q.url} size={qrSize} fgColor={theme.ink} />
                  </div>
                  <span className="text-[8.5px] font-extrabold mt-0.5 leading-tight truncate max-w-[72px]" style={{ color: theme.ink }}>{q.label}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="w-[512px] h-[724px] flex flex-col overflow-hidden box-border relative" style={{ ...getPaperPatternStyle(theme.pattern, theme.pageBg, theme.border), color: theme.ink }}>
      {modular.showGarland !== false && <BuntingGarlandSvg colors={theme.garlandColors} />}

      <div className="px-5 pt-1 pb-2 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {logoSrc && <img src={logoSrc} alt="교회 로고" className="h-7 w-auto object-contain shrink-0" />}
          <div className="text-[14px] font-black tracking-tight leading-none truncate" style={{ color: theme.ink }}>
            {data.fixed?.churchName || '해성교회'} <span style={{ color: theme.accent }}>유치부</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10.5px] font-mono font-bold" style={{ color: theme.subInk }}>{dateLabel}</span>
          {modular.volNumber && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black text-white" style={{ background: theme.accent }}>
              {modular.volNumber}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 px-5 flex flex-col min-h-0" style={{ paddingBottom: `${padBottom}px`, gap: `${gapPx}px` }}>
        {rows.map((row, rIdx) => {
          const isTwoCol = row.length === 2;
          const isHeroRow = isFrontFlexRow(row);
          return (
            <div key={rIdx} className={`${isTwoCol ? 'grid grid-cols-2' : 'flex'} ${isHeroRow ? 'flex-1 min-h-[168px]' : 'shrink-0'}`} style={{ gap: `${gapPx}px` }}>
              {row.map((blk) => (
                <div key={blk.id} className={`w-full ${isHeroRow ? 'h-full min-h-0' : ''} min-w-0 overflow-hidden`}>
                  {renderFrontBlock(blk, isTwoCol || blk.span === 1)}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =====================================================================
// 10. 뒷면(4면 소식지) 테트리스 캔버스 — 생일 엽서 고도화 반영
// =====================================================================
function CoverBackPanel({ skin, data, modular, cakeSrc = '', balloonSrc = '', garlandSrc = '' }) {
  const theme = resolveSkinTheme(skin, modular);
  const staff = getStaffPairs(data);
  const birthdayEntries = useMemo(() => parseRichBirthdayEntries(data.birthdays, data.month), [data.birthdays, data.month]);
  const rosterRows = Array.isArray(data.rosterRows) ? data.rosterRows.slice(0, 4) : [];

  const backBlocks = getEffectiveBlocks(skin, modular, 'back');
  const rows = packTetrisRows(backBlocks);
  const gapPx = modular.density === 'airy' ? 10 : modular.density === 'balanced' ? 8 : 7;
  const isStickerSkin = skin === 'pastelBento';

  const renderBackBlock = (blk, isHalf) => {
    switch (blk.id) {
      case 'birthday':
        return (
          <BirthdayPostcardCard
            entries={birthdayEntries}
            month={data.month}
            blessing={data.birthdayBlessing}
            theme={theme}
            isHalf={isHalf}
            isStickerSkin={isStickerSkin}
            stylePref={modular.birthdayPostcardStyle || 'auto'}
            cakeSrc={cakeSrc}
            balloonSrc={balloonSrc}
            garlandSrc={garlandSrc}
          />
        );

      case 'chant':
        return (
          <div className={`w-full h-full rounded-[18px] px-3.5 ${isStickerSkin ? 'pt-3.5 pb-2.5' : 'py-2.5'} border flex flex-col justify-start gap-1.5 relative overflow-hidden`} style={{ background: theme.cardAccentBg, borderColor: theme.border }}>
            {isStickerSkin && <div className="absolute top-0 left-1/2 -translate-x-1/2"><MaskingTapeStrip color="#E66A97" /></div>}
            <div className="flex items-center justify-between gap-1 shrink-0">
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>이달의 암송 말씀</span>
              <span className="px-1.5 py-0.5 rounded bg-white text-[8.5px] font-extrabold shrink-0" style={{ color: theme.subInk }}>{data.verseRef || data.chantVerse}</span>
            </div>
            <div className="flex-1 flex items-center min-h-0">
              <p className={`${isHalf ? 'text-[10.5px]' : 'text-[12px]'} font-black leading-[1.45] whitespace-pre-line break-keep line-clamp-4`} style={{ color: theme.ink }}>
                {data.verseText}
              </p>
            </div>
            {data.themeSongTitle && (
              <div className="text-[8.5px] font-bold truncate pt-1 border-t border-dashed shrink-0" style={{ borderColor: theme.border, color: theme.subInk }}>
                함께 부르는 찬양 · {String(data.themeSongTitle).replace(/^주제곡\s*[:：]\s*/, '')}
              </div>
            )}
          </div>
        );

      case 'news':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2.5 border flex flex-col justify-start gap-1.5 relative overflow-hidden" style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-dashed shrink-0" style={{ borderColor: theme.border }}>
              <div className="flex items-center gap-1.5">
                <SproutVector color={theme.mint} />
                <span className="text-[10.5px] font-black" style={{ color: theme.accent }}>유치부 소식 · 알림</span>
              </div>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>꼭 읽어주세요</span>
            </div>
            <ul className="flex-1 flex flex-col justify-start gap-1.5 text-[9.5px] font-semibold leading-[1.35] overflow-hidden" style={{ color: theme.ink }}>
              {(data.news || []).slice(0, isHalf ? 3 : 4).map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 break-keep">
                  <span className="w-3.5 h-3.5 rounded-full text-[8px] font-mono font-black flex items-center justify-center shrink-0 mt-0.5 text-white" style={{ background: i % 2 === 0 ? theme.accent : theme.mint }}>
                    {i + 1}
                  </span>
                  <span className="line-clamp-2">{stripColorTags(item)}</span>
                </li>
              ))}
            </ul>
          </div>
        );

      case 'roster':
        return (
          <div className="w-full h-full rounded-[18px] px-3 py-2.5 border flex flex-col justify-start gap-1.5 relative overflow-hidden" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
            <div className="flex items-center justify-between pb-1 border-b border-dashed shrink-0" style={{ borderColor: theme.border }}>
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>{data.month}월 섬김 당번</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>기도 · 헌금</span>
            </div>
            <div className="flex-1 flex flex-col justify-start gap-1 overflow-hidden">
              {rosterRows.length > 0 ? (
                rosterRows.map((r, idx) => (
                  <div key={idx} className="px-2 py-0.5 rounded-lg bg-white/90 flex items-center justify-between gap-1 text-[8.5px] border" style={{ borderColor: theme.border }}>
                    <span className="font-mono font-black shrink-0" style={{ color: theme.accent }}>{r.week || `${idx + 1}주`}</span>
                    <span className="font-bold truncate" style={{ color: theme.ink }}>기도 {r.prayer || '-'}</span>
                    <span className="font-semibold truncate" style={{ color: theme.subInk }}>헌금 {r.offering || r.clean || '-'}</span>
                  </div>
                ))
              ) : (
                <div className="text-[9.5px] font-semibold text-center py-2" style={{ color: theme.subInk }}>
                  대표기도 {data.prayerPerson || '-'} · 헌금 {data.offeringKid || '-'}
                </div>
              )}
            </div>
          </div>
        );

      case 'parentLetter':
        return (
          <div className={`w-full h-full rounded-[18px] px-3.5 ${isStickerSkin ? 'pt-3.5 pb-2.5' : 'py-2.5'} border flex flex-col justify-start gap-1.5 relative overflow-hidden`} style={{ background: theme.cardBg, borderColor: theme.border }}>
            {isStickerSkin && <div className="absolute top-0 left-1/2 -translate-x-1/2"><MaskingTapeStrip color="#6BC4A6" /></div>}
            <div className="flex items-center justify-between pb-1 border-b border-dashed shrink-0" style={{ borderColor: theme.border }}>
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>부모님께 드리는 편지</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>가정 예배</span>
            </div>
            <p className="text-[9.5px] font-medium leading-[1.52] whitespace-pre-line break-keep overflow-hidden" style={{ color: theme.ink }}>
              {modular.parentLetter}
            </p>
          </div>
        );

      case 'weeklyStamp':
        return (
          <div className={`w-full h-full rounded-[18px] px-3.5 py-2 border flex ${isHalf ? 'flex-col justify-center gap-1.5' : 'items-center justify-between gap-2'}`} style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="min-w-0">
              <div className="text-[10px] font-black leading-tight" style={{ color: theme.accent }}>주중 말씀·기도 도장판</div>
              <div className="text-[8.5px] font-semibold mt-0.5" style={{ color: theme.subInk }}>색칠해 오면 +5 달란트</div>
            </div>
            <div className={`${isHalf ? 'grid grid-cols-6 gap-1 w-full' : 'flex items-center gap-1 shrink-0'}`}>
              {['월', '화', '수', '목', '금', '토'].map((d) => (
                <div key={d} className={`${isHalf ? 'w-6 h-6 text-[8.5px]' : 'w-7 h-7 text-[9px]'} rounded-full border-[1.5px] border-dashed flex items-center justify-center font-black bg-white mx-auto`} style={{ borderColor: theme.accent, color: theme.accent }}>
                  {d}
                </div>
              ))}
            </div>
          </div>
        );

      case 'homeQuestion':
      default:
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2.5 border flex flex-col justify-start gap-1.5 overflow-hidden" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
            <div className="flex items-center justify-between pb-1 border-b border-dashed shrink-0" style={{ borderColor: theme.border }}>
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>가정 대화 · 잠자리 기도</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>가족과 나눠요</span>
            </div>
            <div className="text-[10px] font-black leading-snug break-keep" style={{ color: theme.ink }}>질문 · {modular.familyQuestion}</div>
            <div className="text-[9.5px] font-semibold leading-snug break-keep" style={{ color: theme.subInk }}>기도 · {modular.homePrayer}</div>
          </div>
        );
    }
  };

  return (
    <div className="w-[512px] h-[724px] flex flex-col justify-between overflow-hidden box-border" style={{ ...getPaperPatternStyle(theme.pattern, theme.pageBg, theme.border), color: theme.ink }}>
      <div className="flex-1 px-5 pt-4 pb-3 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
        <div className="flex items-center justify-between pb-1.5 border-b shrink-0" style={{ borderColor: theme.border }}>
          <span className="text-[11.5px] font-black" style={{ color: theme.accent }}>유치부 가정 소식지</span>
          <span className="text-[9.5px] font-bold" style={{ color: theme.subInk }}>{data.fixed?.churchName || '해성교회'} 유치부 · {data.month}월</span>
        </div>

        <div className="flex-1 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
          {rows.map((row, rIdx) => {
            const isTwoCol = row.length === 2;
            const isSlimFullRow = !isTwoCol && row[0]?.id === 'weeklyStamp';
            const weight = getRowFlexWeight(row);
            return (
              <div
                key={rIdx}
                className={isTwoCol ? 'grid grid-cols-2 min-h-0' : isSlimFullRow ? 'flex shrink-0 h-[58px]' : 'flex min-h-0'}
                style={isSlimFullRow ? { gap: `${gapPx}px` } : { flex: `${weight} 1 0%`, gap: `${gapPx}px` }}
              >
                {row.map((blk) => (
                  <div key={blk.id} className="w-full h-full min-h-0 min-w-0 overflow-hidden">
                    {renderBackBlock(blk, isTwoCol || blk.span === 1)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <footer className="shrink-0 px-5 py-2.5 text-white space-y-1" style={{ background: theme.footerBg }}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[9.5px] font-black opacity-85">섬기는 분들</span>
          <div className="flex items-center gap-2.5 flex-wrap">
            {staff.map((st, idx) => (
              <span key={idx} className="text-[9.5px] font-semibold">
                <span className="opacity-70 mr-1">{st.role}</span>
                {st.name}
              </span>
            ))}
          </div>
        </div>
        <div className="pt-1 border-t border-white/15 flex items-center justify-between text-[9px] opacity-85">
          <span>{data.fixed?.churchAddress || '서울특별시 중랑구 공릉로 50-1'}</span>
          <span>{data.fixed?.worshipTimeInfo || '주일 오전 10시 50분 유치부실'}</span>
        </div>
      </footer>
    </div>
  );
}

// =====================================================================
// 11. 속면 활동지 렌더러 (15종 studioSync 실시간 연동 + 내장 4종)
// =====================================================================
function PremiumActivityWorksheet({ data, modular, coloringSrc, theme, renderStudioActivity }) {
  const actTheme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const mode = modular.modularActivityMode || 'studioSync';
  const seed = Number(modular.activitySeed || data.activitySeed || 2026);
  const showAns = Boolean(modular.showAnswerKey);

  // 0) 좌측 [활동지] 탭 15종 실시간 직결
  if (mode === 'studioSync' && typeof renderStudioActivity === 'function') {
    return (
      <div className="flex-1 min-h-0 w-full h-full overflow-hidden flex flex-col">
        {renderStudioActivity()}
      </div>
    );
  }

  // 1) 고화질 색칠 도안
  if (mode === 'kidsColoring') {
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10.5px] font-bold" style={{ color: theme.subInk }}>
          오늘 들은 말씀을 떠올리며 크레파스나 색연필로 정성껏 색칠해 보세요.
        </div>
        <div className="flex-1 rounded-2xl border bg-white overflow-hidden flex items-center justify-center min-h-0" style={{ borderColor: theme.border }}>
          {coloringSrc ? (
            <img src={coloringSrc} alt="색칠 도안" className="w-full h-full object-contain p-2 block" />
          ) : (
            <div className="text-center px-5 space-y-1.5">
              <Palette className="w-7 h-7 mx-auto opacity-35" style={{ color: theme.accent }} />
              <div className="text-[12px] font-black" style={{ color: theme.ink }}>고화질 색칠 도안 슬롯</div>
              <div className="text-[10px]" style={{ color: theme.subInk }}>[모듈] 탭에서 색칠 도안을 생성하거나 업로드하세요</div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2) 원어 짝맞추기
  if (mode === 'kidsWordMatch') {
    const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : actTheme.words).slice(0, 4);
    const shuffledRight = seededShuffle(words.map((w, i) => ({ ...w, origIdx: i })), seed + 19);
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10.5px] font-bold" style={{ color: theme.subInk }}>
          왼쪽 히브리어·헬라어 단어를 읽고 오른쪽 뜻과 연필로 선을 이어 보세요.
        </div>
        <div className="relative flex-1 grid grid-cols-12 items-center gap-2">
          {showAns && (
            <svg viewBox="0 0 120 100" className="absolute inset-0 w-full h-full pointer-events-none z-10" preserveAspectRatio="none">
              {words.map((_, lIdx) => {
                const rIdx = shuffledRight.findIndex((x) => x.origIdx === lIdx);
                return <line key={lIdx} x1="46" y1={12.5 + lIdx * 25} x2="74" y2={12.5 + rIdx * 25} stroke="#DC2626" strokeWidth="1.6" strokeDasharray="3 2" />;
              })}
            </svg>
          )}
          <div className="col-span-5 h-full flex flex-col justify-between py-1">
            {words.map((lw, idx) => (
              <div key={idx} className="px-3 py-2 rounded-xl border bg-white flex items-center justify-between" style={{ borderColor: theme.border }}>
                <div>
                  <div className="text-[17px] font-black leading-none" style={{ color: theme.accent }}>{lw.orig || lw.word}</div>
                  <div className="text-[9.5px] font-bold mt-0.5" style={{ color: theme.subInk }}>[{lw.sound}]</div>
                </div>
                <span className="w-3 h-3 rounded-full border-2 bg-white shrink-0" style={{ borderColor: theme.accent }} />
              </div>
            ))}
          </div>
          <div className="col-span-2" />
          <div className="col-span-5 h-full flex flex-col justify-between py-1">
            {shuffledRight.map((rw, idx) => (
              <div key={idx} className="px-3 py-2 rounded-xl border flex items-center gap-2" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
                <span className="w-3 h-3 rounded-full border-2 border-slate-400 bg-white shrink-0" />
                <span className="text-[11px] font-extrabold break-keep" style={{ color: theme.ink }}>{rw.kor}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 3) 원어 그림문자 암호
  if (mode === 'kidsPictographLab') {
    const recipe = KIDS_PICTOGRAPH_RECIPES.find((r) => r.id === actTheme.recipeId) || KIDS_PICTOGRAPH_RECIPES[seed % KIDS_PICTOGRAPH_RECIPES.length];
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10.5px] font-bold" style={{ color: theme.subInk }}>그림문자 암호를 합쳐 보물 단어를 완성해 보세요.</div>
        <div className="flex items-center justify-center gap-2">
          {recipe.letters.map((lt, idx) => (
            <React.Fragment key={idx}>
              <div className="flex-1 max-w-[105px] py-2.5 px-2 rounded-xl border bg-white text-center" style={{ borderColor: theme.border }}>
                <div className="text-[26px] font-black leading-none" style={{ color: theme.accent }}>{lt.ch}</div>
                <div className="text-[10px] font-extrabold mt-1" style={{ color: theme.ink }}>{lt.name}</div>
                <div className="text-[8.5px] font-semibold" style={{ color: theme.subInk }}>{lt.symbol}</div>
              </div>
              {idx < recipe.letters.length - 1 && <span className="text-[16px] font-black text-slate-400">+</span>}
            </React.Fragment>
          ))}
        </div>
        <div className="p-3 rounded-xl border-2 border-dashed bg-white text-center" style={{ borderColor: theme.border }}>
          <div className="text-[22px] font-black leading-none" style={{ color: theme.accent }}>
            {recipe.word} <span className="text-[13px] font-extrabold" style={{ color: theme.subInk }}>[{recipe.sound}] · {recipe.kor}</span>
          </div>
          <p className="text-[10px] font-bold mt-1" style={{ color: theme.ink }}>{recipe.story}</p>
        </div>
      </div>
    );
  }

  // 4) 주제 미로 찾기 (solution / top-right-bottom-left 정밀 연동)
  const cols = 10;
  const rowsCount = 7;
  const { grid, solution = [] } = buildCleanMaze(cols, rowsCount, seed);
  const cellW = 46;
  const pad = 16;
  const svgW = cols * cellW + pad * 2;
  const svgH = rowsCount * cellW + pad * 2;
  const pathPoints = solution.map(([r, c]) => `${pad + c * cellW + cellW / 2},${pad + r * cellW + cellW / 2}`).join(' ');

  return (
    <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
      <div className="text-[10.5px] font-bold" style={{ color: theme.subInk }}>
        <b style={{ color: theme.accent }}>[{actTheme.mazeStart}]</b>에서 출발해 <b style={{ color: theme.mint }}>[{actTheme.mazeGoal}]</b>까지 길을 찾아 보세요.
      </div>
      <div className="flex-1 rounded-2xl border bg-white p-2 flex items-center justify-center min-h-0" style={{ borderColor: theme.border }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full max-h-[340px]">
          <rect x={pad + 3} y={pad + 3} width={cellW - 6} height={cellW - 6} rx="6" fill={`${theme.accent}20`} />
          <text x={pad + cellW / 2} y={pad + cellW / 2 + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill={theme.accent}>출발</text>
          <rect x={pad + (cols - 1) * cellW + 3} y={pad + (rowsCount - 1) * cellW + 3} width={cellW - 6} height={cellW - 6} rx="6" fill={`${theme.mint}24`} />
          <text x={pad + (cols - 0.5) * cellW} y={pad + (rowsCount - 0.5) * cellW + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill={theme.mint}>도착</text>
          {showAns && <polyline points={pathPoints} fill="none" stroke={theme.accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.38" />}
          {grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const x = pad + c * cellW;
              const y = pad + r * cellW;
              return (
                <g key={`${r}_${c}`}>
                  {cell.top && !(r === 0 && c === 0) && <line x1={x} y1={y} x2={x + cellW} y2={y} stroke={theme.ink} strokeWidth="3" strokeLinecap="round" />}
                  {cell.right && <line x1={x + cellW} y1={y} x2={x + cellW} y2={y + cellW} stroke={theme.ink} strokeWidth="3" strokeLinecap="round" />}
                  {cell.bottom && !(r === rowsCount - 1 && c === cols - 1) && <line x1={x} y1={y + cellW} x2={x + cellW} y2={y + cellW} stroke={theme.ink} strokeWidth="3" strokeLinecap="round" />}
                  {cell.left && <line x1={x} y1={y} x2={x} y2={y + cellW} stroke={theme.ink} strokeWidth="3" strokeLinecap="round" />}
                </g>
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
}

// =====================================================================
// 12. 속면(2·3면) 풀-테트리스 워크북 (원본 1·2부 순서 + 7일 하트 + 15종 활동지 + 찬양/암송 QR)
// =====================================================================
function InnerWorkbookSpread({ skin, data, modular, coloringSrc, renderStudioActivity }) {
  const theme = resolveSkinTheme(skin, modular);
  const actTheme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : actTheme.words).slice(0, 4);
  const fx = data.fixed || {};
  const ol = fx.orderLabels || {};
  const gapPx = modular.density === 'airy' ? 9 : 7;

  const leftRows = packTetrisRows(getEffectiveBlocks(skin, modular, 'innerLeft'));
  const rightRows = packTetrisRows(getEffectiveBlocks(skin, modular, 'innerRight'));
  const hasLeftMulti = leftRows.length >= 3;
  const hasRightMulti = rightRows.length >= 2;

  // 원본 2면 1부(10항목) · 2부(3항목) 정밀 1:1 매핑
  const part1Rows = [
    { item: ol.praise || '찬양과 경배', content: '', lead: data.praiseLeader || '찬양 선생님' },
    { item: ol.call || '예배선언', content: data.callToWorship || '요한복음 4장 24절', lead: data.callToWorshipWho || '다 같이' },
    { item: ol.worship || '예배해요', content: '', lead: ol.together || '다 같이' },
    { item: ol.creed || '신앙을 고백해요', content: ol.creedMid || '사도신경', lead: ol.together || '다 같이' },
    { item: ol.themeSong || '찬송을 드려요', content: data.themeSongTitle || '주제 찬양', lead: ol.together || '다 같이' },
    { item: ol.prayer || '기도를 드려요', content: '', lead: data.prayerPerson || '담당 교사' },
    { item: ol.sermon || '오늘의 말씀', content: data.sermonVerse || '', lead: data.preacher || '전도사님', strong: true },
    { item: ol.title || '제목', content: data.sermonTitle || '', lead: '', strong: true },
    { item: ol.offering || '헌금을 드려요', content: '', lead: data.offeringKid || '헌금 어린이' },
    { item: ol.lordsPrayer || '주기도문', content: '', lead: ol.together || '다 같이' }
  ];

  const part2Rows = [
    { item: ol.motto || '표어를 외쳐요', content: '', lead: ol.mottoWho || '큰 소리로' },
    { item: `${data.month}월 암송 챈트`, content: data.chantVerse || data.verseRef || '', lead: data.part2Teacher || '담당 선생님' },
    { item: ol.notice || '알려 드려요', content: '', lead: data.part2Teacher || '담당 선생님' }
  ];

  const renderLeftBlock = (blk) => {
    switch (blk.id) {
      case 'worshipFull':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2.5 border bg-white flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between pb-1 border-b-2 shrink-0" style={{ borderColor: theme.accent }}>
              <span className="text-[11px] font-black" style={{ color: theme.accent }}>{fx.part1Header || '<1부 순서>'}</span>
              <span className="text-[9.5px] font-bold" style={{ color: theme.subInk }}>사회: {data.worshipPresider || '부감선생님'}</span>
            </div>

            <div className={`flex-1 flex flex-col justify-between min-h-0 divide-y ${hasLeftMulti ? 'text-[8.6px]' : 'text-[9.7px]'}`} style={{ borderColor: `${theme.border}70` }}>
              {part1Rows.map((r, i) => (
                <div key={i} className="flex-1 grid grid-cols-12 items-center gap-1 min-h-0">
                  <span className="col-span-4 font-black truncate" style={{ color: theme.ink }}>{r.item}</span>
                  <span
                    className={`col-span-5 text-center truncate ${r.strong ? 'font-black' : 'font-semibold'}`}
                    style={{ color: r.strong ? theme.accent : theme.subInk }}
                  >
                    {r.content || '· · · · · · · · ·'}
                  </span>
                  <span className="col-span-3 font-bold text-right truncate" style={{ color: theme.ink }}>{r.lead}</span>
                </div>
              ))}
            </div>

            <div className="mt-1.5 pt-1.5 border-t-2 shrink-0" style={{ borderColor: theme.border }}>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] font-black" style={{ color: theme.mint }}>{fx.part2Header || '<2부 순서>'}</span>
                <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>공과 · 암송 · 알림</span>
              </div>
              <div className={`space-y-[2px] ${hasLeftMulti ? 'text-[8.5px]' : 'text-[9.3px]'}`}>
                {part2Rows.map((r, i) => (
                  <div key={i} className="grid grid-cols-12 items-center gap-1">
                    <span className="col-span-4 font-black truncate" style={{ color: theme.ink }}>{r.item}</span>
                    <span className="col-span-5 text-center font-semibold truncate" style={{ color: theme.subInk }}>{r.content || '· · · · · · · · ·'}</span>
                    <span className="col-span-3 font-bold text-right truncate" style={{ color: theme.ink }}>{r.lead}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'homeFaith7':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2.5 border bg-white flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white" style={{ background: theme.accent }}>
                  말씀과 행함!! 가정신앙교육
                </span>
                <div className="text-[8.6px] font-semibold mt-1 truncate" style={{ color: theme.subInk }}>
                  하루 한 번 "{data.month}월 주제 찬양 · 암송 말씀 · 성경읽기" 실천 후 하트에 색칠해요!
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black shrink-0" style={{ background: theme.cardAccentBg, color: theme.accent }}>
                +5 달란트
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center my-0.5">
              {['주일', '월', '화', '수', '목', '금', '토'].map((d, idx) => (
                <div key={d} className="flex flex-col items-center gap-0.5">
                  <span className="text-[8.5px] font-black" style={{ color: idx === 0 ? theme.accent : theme.subInk }}>{d}</span>
                  <div
                    className="w-9 h-9 rounded-xl border border-dashed flex items-center justify-center"
                    style={{ borderColor: `${theme.accent}60`, background: idx === 0 ? theme.cardAccentBg : theme.pageBg }}
                  >
                    <Heart className="w-4 h-4" style={{ color: `${theme.accent}95` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 border-t border-dashed flex items-center justify-between text-[8.8px] font-bold shrink-0" style={{ borderColor: theme.border, color: theme.subInk }}>
              <span>어린이 이름: ________________</span>
              <span>부모님 확인: ___________ (인)</span>
            </div>
          </div>
        );

      case 'originalWords':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2 border bg-white flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-1 shrink-0">
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>원어성경 보물 단어</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>히브리어 · 헬라어</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0">
              {words.map((w, idx) => (
                <div key={idx} className="px-2.5 py-1 rounded-xl border flex items-center justify-between gap-1" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
                  <span className="text-[14.5px] font-black leading-none" style={{ color: theme.accent }}>{w.orig || w.word}</span>
                  <div className="text-right min-w-0">
                    <div className="text-[9.2px] font-extrabold truncate" style={{ color: theme.ink }}>{w.kor}</div>
                    <div className="text-[8px] font-bold" style={{ color: theme.subInk }}>[{w.sound}]</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'verseTrace':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2 border bg-white flex flex-col justify-center gap-1 overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="text-[9.5px] font-black" style={{ color: theme.accent }}>오늘 말씀 한 줄 따라쓰기</div>
            <div className="px-3 py-1 rounded-xl border border-dashed text-[11.5px] font-black tracking-wide truncate" style={{ borderColor: `${theme.accent}55`, color: `${theme.ink}38` }}>
              {String(data.sermonTitle || data.verseText || '').replace(/\n/g, ' ')}
            </div>
          </div>
        );

      case 'freeMemo':
      default:
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2 border bg-white flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="text-[9.5px] font-black" style={{ color: theme.accent }}>우리 가족 예배 메모</div>
            <div className="flex-1 flex flex-col justify-around py-1">
              <div className="border-b border-dashed" style={{ borderColor: theme.border }} />
              <div className="border-b border-dashed" style={{ borderColor: theme.border }} />
            </div>
          </div>
        );
    }
  };

  const renderRightBlock = (blk) => {
    if (blk.id === 'songChantQr') {
      return (
        <div className="w-full h-full rounded-[18px] border bg-white grid grid-cols-2 overflow-hidden" style={{ borderColor: theme.border }}>
          {/* 좌: 이달의 주제 찬양 + QR */}
          <div className="p-2.5 border-r flex flex-col justify-between overflow-hidden min-w-0" style={{ borderColor: theme.border, background: theme.cardAltBg }}>
            <div className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white text-center shrink-0" style={{ background: theme.mint }}>
              {data.month}월 주제 찬양
            </div>
            <div className="flex-1 flex items-center gap-2 mt-1 min-h-0">
              <div className="min-w-0 flex-1 text-center overflow-hidden">
                <div className="text-[8.1px] font-bold leading-[1.32] whitespace-pre-line line-clamp-7" style={{ color: theme.ink }}>
                  {data.songLyrics || 'QR코드를 스캔해 가정에서 함께 찬양해요'}
                </div>
                {data.songFooter && <div className="text-[8.6px] font-black truncate mt-0.5" style={{ color: theme.accent }}>{data.songFooter}</div>}
              </div>
              {data.songQrUrl && (
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-1 rounded-lg bg-white border" style={{ borderColor: theme.border }}>
                    <RealScannableQr value={data.songQrUrl} size={48} fgColor={theme.ink} />
                  </div>
                  <span className="text-[7.8px] font-extrabold mt-0.5" style={{ color: theme.subInk }}>찬양 듣기</span>
                </div>
              )}
            </div>
          </div>

          {/* 우: 이달의 암송 말씀 + QR */}
          <div className="p-2.5 flex flex-col justify-between overflow-hidden min-w-0" style={{ background: theme.cardAccentBg }}>
            <div className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white text-center shrink-0" style={{ background: theme.accent }}>
              {data.month}월 암송 말씀
            </div>
            <div className="flex-1 flex items-center gap-2 mt-1 min-h-0">
              <div className="min-w-0 flex-1 text-center overflow-hidden">
                <div className="text-[9.2px] font-black leading-[1.42] whitespace-pre-line break-keep line-clamp-6" style={{ color: theme.ink }}>
                  {data.verseText}
                </div>
                <div className="text-[8.8px] font-black truncate mt-1" style={{ color: theme.accent }}>
                  {data.verseRef || data.chantVerse}
                </div>
              </div>
              {data.verseQrUrl && (
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-1 rounded-lg bg-white border" style={{ borderColor: theme.border }}>
                    <RealScannableQr value={data.verseQrUrl} size={48} fgColor={theme.ink} />
                  </div>
                  <span className="text-[7.8px] font-extrabold mt-0.5" style={{ color: theme.subInk }}>챈트 듣기</span>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (blk.id === 'homeQuestionInner') {
      return (
        <div className="w-full h-full rounded-[16px] px-3.5 py-2 border flex flex-col justify-center gap-0.5 overflow-hidden" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
          <span className="text-[9.5px] font-black" style={{ color: theme.accent }}>가정 대화 · 잠자리 기도</span>
          <div className="text-[9.3px] font-black truncate" style={{ color: theme.ink }}>질문 · {modular.familyQuestion}</div>
          <div className="text-[8.8px] font-semibold truncate" style={{ color: theme.subInk }}>기도 · {modular.homePrayer}</div>
        </div>
      );
    }

    // activityBox: 465×416 원본 활동지가 우측 잘림 0%로 정확히 중앙 축소 맞춤되도록 스케일 래핑
    const isStudioSync = (modular.modularActivityMode || 'studioSync') === 'studioSync' && typeof renderStudioActivity === 'function';
    const fitScale = rightRows.length >= 3 ? 0.84 : hasRightMulti ? 0.94 : 0.98;
    return (
      <div className="w-full h-full rounded-[18px] p-2 border bg-white flex flex-col overflow-hidden" style={{ borderColor: theme.border }}>
        {isStudioSync ? (
          <div className="flex-1 w-full min-h-0 flex items-center justify-center overflow-hidden">
            <div
              className="w-[465px] h-[416px] shrink-0 flex items-center justify-center origin-center"
              style={{ transform: `scale(${fitScale})` }}
            >
              {renderStudioActivity()}
            </div>
          </div>
        ) : (
          <PremiumActivityWorksheet
            data={data}
            modular={modular}
            coloringSrc={coloringSrc}
            theme={theme}
            renderStudioActivity={renderStudioActivity}
          />
        )}
      </div>
    );
  };

  return (
    <div className="w-[1024px] h-[724px] grid grid-cols-2 overflow-hidden box-border" style={{ ...getPaperPatternStyle(theme.pattern, theme.pageBg, theme.border), color: theme.ink }}>
      {/* 좌측 2면: 하나님께 예배해요! */}
      <div className="w-[512px] h-[724px] px-4 py-3.5 border-r border-dashed flex flex-col min-h-0 box-border" style={{ borderColor: theme.border, gap: `${gapPx}px` }}>
        <div className="rounded-2xl px-4 py-2 text-white flex items-center justify-between shrink-0" style={{ background: theme.accent }}>
          <span className="text-[13px] font-black tracking-tight">{fx.innerLeftBanner || '하나님께 예배해요!'}</span>
          <span className="text-[9.5px] font-mono font-bold opacity-90">{data.dateStr}</span>
        </div>

        <div className="flex-1 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
          {leftRows.map((row, rIdx) => {
            const isFaithRow = row.length === 1 && row[0]?.id === 'homeFaith7';
            const isTraceRow = row.length === 1 && row[0]?.id === 'verseTrace';
            return (
              <div
                key={rIdx}
                className={isFaithRow ? 'flex shrink-0 h-[146px]' : isTraceRow ? 'flex shrink-0 h-[66px]' : 'flex min-h-0'}
                style={isFaithRow || isTraceRow ? { gap: `${gapPx}px` } : { flex: `${getRowFlexWeight(row)} 1 0%`, gap: `${gapPx}px` }}
              >
                {row.map((blk) => (
                  <div key={blk.id} className="w-full h-full min-h-0 overflow-hidden">{renderLeftBlock(blk)}</div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* 우측 3면: 가정에서 함께 해봐요! */}
      <div className="w-[512px] h-[724px] px-4 py-3.5 flex flex-col min-h-0 box-border" style={{ gap: `${gapPx}px` }}>
        <div className="rounded-2xl px-4 py-2 text-white flex items-center justify-between shrink-0" style={{ background: theme.mint }}>
          <span className="text-[13px] font-black tracking-tight">가정에서 함께 해봐요!</span>
          <span className="text-[9.5px] font-bold opacity-95 truncate max-w-[200px]">{data.sermonTitle}</span>
        </div>

        <div className="flex-1 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
          {rightRows.map((row, rIdx) => {
            const isQrRow = row.length === 1 && row[0]?.id === 'songChantQr';
            const isQuestionRow = row.length === 1 && row[0]?.id === 'homeQuestionInner';
            return (
              <div
                key={rIdx}
                className={isQrRow ? 'flex shrink-0 h-[174px]' : isQuestionRow ? 'flex shrink-0 h-[66px]' : 'flex min-h-0'}
                style={isQrRow || isQuestionRow ? { gap: `${gapPx}px` } : { flex: `${getRowFlexWeight(row)} 1 0%`, gap: `${gapPx}px` }}
              >
                {row.map((blk) => (
                  <div key={blk.id} className="w-full h-full min-h-0 overflow-hidden">{renderRightBlock(blk)}</div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =====================================================================
// 13. 최종 A4 시트 통합 엔트리 (IndexedDB 5종 에셋 자동 로드)
// =====================================================================
export function ModularBulletinPage({ side = 'front', data, modular, logoSrc, renderStudioActivity }) {
  const skin = modular.skin === 'original' ? 'storybook' : modular.skin;
  const isTwoUp = modular.printLayout === 'twoUp';
  const [heroSrc, setHeroSrc] = useState('');
  const [coloringSrc, setColoringSrc] = useState('');
  const [cakeSrc, setCakeSrc] = useState('');
  const [balloonSrc, setBalloonSrc] = useState('');
  const [garlandSrc, setGarlandSrc] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadArtFromDb('hero_art'),
      loadArtFromDb('coloring_art'),
      loadArtFromDb('birthday_cake_art'),
      loadArtFromDb('birthday_balloon_art'),
      loadArtFromDb('birthday_garland_art')
    ]).then(([h, c, bk, bl, gd]) => {
      if (!alive) return;
      setHeroSrc(h || '');
      setColoringSrc(c || '');
      setCakeSrc(bk || '');
      setBalloonSrc(bl || '');
      setGarlandSrc(gd || '');
    });
    return () => { alive = false; };
  }, [modular.artRevision]);

  if (isTwoUp) {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-300 overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} balloonSrc={balloonSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} balloonSrc={balloonSrc} garlandSrc={garlandSrc} />
          )}
        </div>
        <div className="overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} balloonSrc={balloonSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} balloonSrc={balloonSrc} garlandSrc={garlandSrc} />
          )}
        </div>
      </div>
    );
  }

  if (side === 'front') {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-200 overflow-hidden">
          <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} balloonSrc={balloonSrc} garlandSrc={garlandSrc} />
        </div>
        <div className="overflow-hidden">
          <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} balloonSrc={balloonSrc} />
        </div>
      </div>
    );
  }

  return (
    <InnerWorkbookSpread
      skin={skin}
      data={data}
      modular={modular}
      coloringSrc={coloringSrc}
      renderStudioActivity={renderStudioActivity}
    />
  );
}

// =====================================================================
// 14. 좌측 스튜디오 통합 컨트롤 패널
//     - 상단 2탭 전환: [디자인 · 테트리스] <-> [완전자동화 · STT · 클라우드]
// =====================================================================
export function ModularStudioControlPanel({ data, setData, modular, setModular, geminiApiKey, onToast }) {
  const [studioMode, setStudioMode] = useState('design'); // 'design' | 'automation'
  const [genTarget, setGenTarget] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [thumbs, setThumbs] = useState({ hero: '', color: '', cake: '', balloon: '', garland: '' });
  const [tetrisSide, setTetrisSide] = useState('back'); // 'front' | 'back' | 'innerLeft' | 'innerRight'
  const [dragIdx, setDragIdx] = useState(null);

  const fileRefs = {
    hero_art: useRef(null),
    coloring_art: useRef(null),
    birthday_cake_art: useRef(null),
    birthday_balloon_art: useRef(null),
    birthday_garland_art: useRef(null)
  };

  useEffect(() => {
    Promise.all([
      loadArtFromDb('hero_art'),
      loadArtFromDb('coloring_art'),
      loadArtFromDb('birthday_cake_art'),
      loadArtFromDb('birthday_balloon_art'),
      loadArtFromDb('birthday_garland_art')
    ]).then(([hero, color, cake, balloon, garland]) => {
      setThumbs({ hero: hero || '', color: color || '', cake: cake || '', balloon: balloon || '', garland: garland || '' });
    });
  }, [modular.artRevision]);

  const updateModular = (patch) => setModular((prev) => ({ ...prev, ...patch }));
  const bumpArtRev = () => setModular((prev) => ({ ...prev, artRevision: (prev.artRevision || 0) + 1 }));

  const currentPrompts = useMemo(() => {
    const th = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
    return modular.artPrompts || buildArtPromptsForTheme(data.sermonTitle, data.sermonVerse, th);
  }, [modular.artPrompts, modular.themeKey, data.sermonTitle, data.sermonVerse]);

  const handleUploadArt = (slot, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await saveArtToDb(slot, String(reader.result || ''));
      bumpArtRev();
      onToast('고화질 일러스트·소품 적용 완료');
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiArt = async (slot) => {
    const promptMap = {
      hero_art: modular.skin === 'magazine' ? currentPrompts.magazine : currentPrompts.storybook,
      coloring_art: currentPrompts.coloring,
      birthday_cake_art:
        "Delicate Korean children's picture book watercolor two-tier cream birthday cake with fresh red strawberries and three slender golden candles on vintage ceramic stand, soft painterly brushwork, isolated on pure white background, no text.",
      birthday_balloon_art:
        "Delicate Korean children's picture book watercolor bouquet of three pastel balloons in blush pink, sage mint, butter yellow tied with twine, two tiny coral watercolor hearts and golden four-point sparkles, isolated on pure white background, no text.",
      birthday_garland_art:
        "Delicate Korean children's picture book watercolor horizontal pastel paper bunting garland on thin twine in sage mint, coral peach, butter yellow, dusty sky blue, isolated on pure white background, no text."
    };
    setGenTarget(slot);
    try {
      const themeObj = resolveSkinTheme(modular.skin === 'original' ? 'storybook' : modular.skin, modular);
      const dataUrl = await generateNanoBananaArtwork(geminiApiKey, promptMap[slot], slot, data.sermonTitle, themeObj.accent);
      await saveArtToDb(slot, dataUrl);
      if (slot === 'coloring_art') updateModular({ modularActivityMode: 'kidsColoring' });
      bumpArtRev();
      onToast(geminiApiKey ? '나노바나나 AI 일러스트 생성 완료' : '무료 로컬 일러스트 생성 완료');
    } catch (err) {
      onToast(err.message || '이미지 생성 실패');
    } finally {
      setGenTarget('');
    }
  };

  const handleRunDeepResearch = () => {
    const res = runDeepSermonResearch(data.sermonTitle, data.sermonVerse, data.chantVerse);
    updateModular({
      themeKey: res.themeKey,
      skin: modular.skin === 'original' ? 'storybook' : modular.skin,
      parentLetter: res.parentLetter,
      familyQuestion: res.familyQuestion,
      homePrayer: res.homePrayer,
      customOriginalWords: res.matchedOriginalWords,
      artPrompts: res.artPrompts
    });
    onToast(`[${res.themeName}] 설교 맞춤 문구·원어 4단어·프롬프트 세팅 완료`);
  };

  // 테트리스 블록 편집 핸들러
  const skinKey = modular.skin === 'original' ? 'storybook' : modular.skin;
  const sideFieldKey =
    tetrisSide === 'front'
      ? 'frontBlocks'
      : tetrisSide === 'back'
      ? 'backBlocks'
      : tetrisSide === 'innerLeft'
      ? 'innerLeftBlocks'
      : 'innerRightBlocks';
  const sideMetaMap =
    tetrisSide === 'front'
      ? FRONT_BLOCK_META
      : tetrisSide === 'back'
      ? BACK_BLOCK_META
      : tetrisSide === 'innerLeft'
      ? INNER_LEFT_BLOCK_META
      : INNER_RIGHT_BLOCK_META;
  const currentBlocks = getEffectiveBlocks(skinKey, modular, tetrisSide);

  const commitBlocks = (nextList) => updateModular({ [sideFieldKey]: nextList });
  const toggleBlock = (id) => commitBlocks(currentBlocks.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));
  const toggleSpan = (id) => commitBlocks(currentBlocks.map((b) => (b.id === id ? { ...b, span: b.span === 2 ? 1 : 2 } : b)));
  const cycleSize = (id) => {
    const order = ['S', 'M', 'L'];
    commitBlocks(currentBlocks.map((b) => (b.id === id ? { ...b, size: order[(order.indexOf(b.size || 'M') + 1) % 3] } : b)));
  };
  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= currentBlocks.length) return;
    const copy = [...currentBlocks];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    commitBlocks(copy);
  };

  const inputCls = 'w-full px-2.5 py-1.5 rounded-lg text-[12px] bg-white border border-slate-200 text-slate-800 outline-none focus:border-slate-900';
  const labelCls = 'block text-[10.5px] font-bold text-slate-500 mb-1';

  return (
    <div className="space-y-3">
      {/* 상단 최상위 2모드 전환 바: 디자인·테트리스 <-> 완전자동화·STT·클라우드 */}
      <div className="p-1 rounded-xl bg-slate-200/75 grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setStudioMode('design')}
          className={`py-1.5 px-2 rounded-lg text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            studioMode === 'design' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" /> 디자인 · 테트리스
        </button>
        <button
          type="button"
          onClick={() => setStudioMode('automation')}
          className={`py-1.5 px-2 rounded-lg text-[11.5px] font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            studioMode === 'automation' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Zap className="w-3.5 h-3.5" /> 완전자동화 · STT
        </button>
      </div>

      {studioMode === 'automation' ? (
        <JuboAutomationPanel
          data={data}
          setData={setData}
          modular={modular}
          setModular={setModular}
          geminiApiKey={geminiApiKey}
          hasHeroArt={Boolean(thumbs.hero)}
          onToast={onToast}
        />
      ) : (
        <>
          {/* 1. 6종 컨셉 스킨 스위처 */}
          <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-black text-slate-900">주보 컨셉 스킨 (6종)</span>
              <span className="text-[10px] font-mono text-slate-400">A4 300DPI</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {JUBO_SKIN_LIST.map((sk) => {
                const active = modular.skin === sk.id;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => updateModular({ skin: sk.id, frontBlocks: null, backBlocks: null })}
                    className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                      active ? 'bg-white border-slate-900 ring-1 ring-slate-900' : 'bg-white/75 border-slate-200 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black" style={{ background: sk.badgeBg, color: sk.accent }}>{sk.code}</span>
                      {active && <CheckCircle2 className="w-3.5 h-3.5 text-slate-900" />}
                    </div>
                    <div className="text-[11.5px] font-black text-slate-900 mt-1">{sk.name}</div>
                    <div className="text-[9px] text-slate-500 mt-0.5 line-clamp-1">{sk.desc}</div>
                  </button>
                );
              })}
            </div>

            {modular.skin !== 'original' && (
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600">인쇄 판형</span>
                <div className="inline-flex rounded-lg bg-slate-200/75 p-0.5">
                  {[
                    { id: 'spread', label: 'A4 양면 반접지' },
                    { id: 'twoUp', label: 'A4 2부 절약' }
                  ].map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => updateModular({ printLayout: pl.id })}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-bold cursor-pointer ${
                        modular.printLayout === pl.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                      }`}
                    >
                      {pl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 2. 생일 축복 엽서 스타일 & 3종 수채화 투명 소품 슬롯 */}
          <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-black text-slate-900 flex items-center gap-1.5">
                <Cake className="w-3.5 h-3.5 text-rose-500" /> 생일 축복 엽서 & 수채화 소품
              </span>
              <span className="text-[9.5px] font-bold text-slate-400">인원수 적응형</span>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'auto', label: '자동 맞춤' },
                { id: 'spotlight', label: '1명 엽서' },
                { id: 'ticket', label: '티켓형' },
                { id: 'garland', label: '2열 명단' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => updateModular({ birthdayPostcardStyle: st.id })}
                  className={`py-1 px-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                    (modular.birthdayPostcardStyle || 'auto') === st.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {[
              { slot: 'birthday_cake_art', thumbKey: 'cake', label: '생일 케이크 소품 (좌하단)' },
              { slot: 'birthday_balloon_art', thumbKey: 'balloon', label: '풍선·하트·반짝이 소품 (우하단)' },
              { slot: 'birthday_garland_art', thumbKey: 'garland', label: '상단 종이 가랜드 소품' }
            ].map((item) => (
              <div key={item.slot} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black text-slate-800">{item.label}</span>
                  {thumbs[item.thumbKey] && (
                    <button
                      type="button"
                      onClick={async () => { await deleteArtFromDb(item.slot); bumpArtRev(); onToast('기본 수채화 소품으로 복원'); }}
                      className="text-[9.5px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> 복원
                    </button>
                  )}
                </div>
                {thumbs[item.thumbKey] && (
                  <img src={thumbs[item.thumbKey]} alt={item.label} className="w-full h-14 object-contain bg-white rounded border border-slate-200" />
                )}
                <input
                  ref={fileRefs[item.slot]}
                  type="file"
                  accept="image/*"
                  onChange={(e) => { handleUploadArt(item.slot, e.target.files?.[0]); e.target.value = ''; }}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    disabled={genTarget === item.slot}
                    onClick={() => handleGenerateAiArt(item.slot)}
                    className="py-1 px-2 rounded-md bg-slate-900 hover:bg-black text-white text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {genTarget === item.slot ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />} AI 생성
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRefs[item.slot].current?.click()}
                    className="py-1 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> PNG 업로드
                  </button>
                </div>
              </div>
            ))}
          </section>

          {/* 3. 표지 메인 일러스트 & 색칠 도안 */}
          <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-black text-slate-900">표지 일러스트 · 색칠 도안</span>
              <button
                type="button"
                onClick={handleRunDeepResearch}
                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Compass className="w-3 h-3" /> 설교 자동 분석
              </button>
            </div>

            {[
              { slot: 'hero_art', thumbKey: 'hero', label: '1. 표지 메인 일러스트' },
              { slot: 'coloring_art', thumbKey: 'color', label: '2. 속면 색칠하기 라인아트' }
            ].map((item) => (
              <div key={item.slot} className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-800">{item.label}</span>
                  {thumbs[item.thumbKey] && (
                    <button
                      type="button"
                      onClick={async () => { await deleteArtFromDb(item.slot); bumpArtRev(); onToast('이미지 제거 완료'); }}
                      className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> 비우기
                    </button>
                  )}
                </div>
                {thumbs[item.thumbKey] && (
                  <img src={thumbs[item.thumbKey]} alt={item.label} className="w-full h-20 object-cover rounded-lg border border-slate-200 bg-white" />
                )}
                <input
                  ref={fileRefs[item.slot]}
                  type="file"
                  accept="image/*"
                  onChange={(e) => { handleUploadArt(item.slot, e.target.files?.[0]); e.target.value = ''; }}
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={genTarget === item.slot}
                    onClick={() => handleGenerateAiArt(item.slot)}
                    className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    {genTarget === item.slot ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} AI 생성
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRefs[item.slot].current?.click()}
                    className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> 업로드
                  </button>
                </div>
              </div>
            ))}
          </section>

          {/* 4. 4면 풀-테트리스 모듈 조립기 */}
          <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-black text-slate-900">4면 테트리스 모듈 조립기</span>
              <button
                type="button"
                onClick={() => updateModular({ frontBlocks: null, backBlocks: null, innerLeftBlocks: null, innerRightBlocks: null })}
                className="text-[10px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-0.5 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> 초기화
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'front', label: '1면 표지' },
                { id: 'back', label: '4면 소식' },
                { id: 'innerLeft', label: '2면 순서' },
                { id: 'innerRight', label: '3면 활동' }
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setTetrisSide(s.id)}
                  className={`py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    tetrisSide === s.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              {currentBlocks.map((blk, idx) => (
                <div
                  key={blk.id}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx === null || dragIdx === idx) return;
                    const copy = [...currentBlocks];
                    const [moved] = copy.splice(dragIdx, 1);
                    copy.splice(idx, 0, moved);
                    commitBlocks(copy);
                    setDragIdx(null);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-1.5"
                >
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 cursor-pointer min-w-0">
                    <GripVertical className="w-3 h-3 text-slate-400 shrink-0" />
                    <input type="checkbox" checked={blk.enabled} onChange={() => toggleBlock(blk.id)} className="rounded accent-slate-900" />
                    <span className="truncate">{sideMetaMap[blk.id]?.label || blk.id}</span>
                  </label>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {(tetrisSide === 'front' || tetrisSide === 'back') && (
                      <button
                        type="button"
                        onClick={() => toggleSpan(blk.id)}
                        className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[9.5px] font-mono font-bold text-slate-700 cursor-pointer"
                        title="1칸/2칸 폭 전환"
                      >
                        {blk.span === 2 ? '2칸' : '1칸'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => cycleSize(blk.id)}
                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[9.5px] font-mono font-bold text-slate-700 cursor-pointer"
                      title="높이 비중 S/M/L"
                    >
                      {blk.size || 'M'}
                    </button>
                    <button type="button" disabled={idx === 0} onClick={() => moveBlock(idx, -1)} className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={idx === currentBlocks.length - 1} onClick={() => moveBlock(idx, 1)} className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. 직접 디자인 튜닝 & 속면 활동지 모드 */}
          <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="text-[12px] font-black text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" /> 세부 디자인 튜닝 · 활동지
            </span>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>컬러 팔레트</label>
                <select value={modular.paletteOverride || 'auto'} onChange={(e) => updateModular({ paletteOverride: e.target.value })} className={inputCls}>
                  {Object.entries(PALETTE_OVERRIDES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>일러스트 액자</label>
                <select value={modular.frameStyle || 'auto'} onChange={(e) => updateModular({ frameStyle: e.target.value })} className={inputCls}>
                  <option value="auto">스킨 기본</option>
                  <option value="arch">아치형 창문</option>
                  <option value="cloud">구름 점선</option>
                  <option value="polaroid">폴라로이드</option>
                  <option value="rounded">라운드</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className={labelCls}>종이 배경 패턴</label>
                <select value={modular.paperPattern || 'auto'} onChange={(e) => updateModular({ paperPattern: e.target.value })} className={inputCls}>
                  <option value="auto">스킨 기본</option>
                  <option value="dots">파스텔 도트</option>
                  <option value="grid">모눈 노트</option>
                  <option value="stripe">크림 스트라이프</option>
                  <option value="clean">클린 페이퍼</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>속면 활동지 모드</label>
                <select value={modular.modularActivityMode || 'studioSync'} onChange={(e) => updateModular({ modularActivityMode: e.target.value })} className={inputCls}>
                  {MODULAR_ACTIVITY_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={modular.showGarland !== false} onChange={(e) => updateModular({ showGarland: e.target.checked })} className="rounded accent-slate-900" />
                상단 가랜드 표시
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={modular.showQrHub !== false} onChange={(e) => updateModular({ showQrHub: e.target.checked })} className="rounded accent-slate-900" />
                표지 QR 허브
              </label>
            </div>
          </section>

          {/* 6. 부모님 편지 · 가정 질문 · 확장 QR 3종 */}
          <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="grid grid-cols-12 gap-1.5">
              <div className="col-span-4">
                <label className={labelCls}>주보 호수</label>
                <input type="text" value={modular.volNumber || ''} onChange={(e) => updateModular({ volNumber: e.target.value })} className={`${inputCls} font-mono font-bold`} />
              </div>
              <div className="col-span-8">
                <label className={labelCls}>가정 대화 질문</label>
                <input type="text" value={modular.familyQuestion || ''} onChange={(e) => updateModular({ familyQuestion: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>부모님께 드리는 편지</label>
              <textarea rows={3} value={modular.parentLetter || ''} onChange={(e) => updateModular({ parentLetter: e.target.value })} className={`${inputCls} resize-none leading-relaxed`} />
            </div>
            <div>
              <label className={labelCls}>잠자리 기도</label>
              <input type="text" value={modular.homePrayer || ''} onChange={(e) => updateModular({ homePrayer: e.target.value })} className={inputCls} />
            </div>

            <div className="pt-1 border-t border-slate-200 space-y-1.5">
              <div className="text-[10.5px] font-black text-slate-700">추가 스캔 QR 링크 (비우면 자동 숨김)</div>
              {[
                { key: 'sermonQrUrl', label: '오늘 말씀 영상 URL' },
                { key: 'homeActivityQrUrl', label: '가정 활동 영상 URL' },
                { key: 'churchNewsQrUrl', label: '교회 소식 / 원어키즈 URL' }
              ].map((item) => (
                <div key={item.key} className="flex items-center gap-1">
                  <input
                    type="url"
                    value={modular[item.key] || ''}
                    onChange={(e) => updateModular({ [item.key]: e.target.value })}
                    placeholder={item.label}
                    className={inputCls}
                  />
                  {modular[item.key] && (
                    <a href={modular[item.key]} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shrink-0">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}