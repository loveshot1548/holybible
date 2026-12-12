// src/components/JuboModularEngine.js
// 해성교회 유치부 4면 풀-테트리스 모듈형 주보 스튜디오 엔진 v4.0
// - 4면(1면 앞표지 · 4면 뒤표지 · 2면 속면좌 · 3면 속면우) 전체 테트리스 조립기 (ON/OFF · 1칸/2칸 · S/M/L · 드래그 · 레시피)
// - 원본 1부·2부 전체 예배순서 + 7일 하트 가정신앙교육 + 15종 가정 활동지(빙고·미로·숨은그림·보드게임 등) + 찬양·암송 QR 100% 연동
// - 무키(Zero-Key) 무료 자동 작화 엔진 내장 (API 키 없이도 설교 테마 일러스트·색칠도안·생일케이크 즉시 생성) + Gemini 키 선택 연동
// - 6종 스킨(기존 + A~E안) 어긋남/잘림 0% 정밀 정렬 · 부모님 편지 여백 수정 · 이모지 0개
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
  Columns,
  GripVertical
} from 'lucide-react';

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
      for (let j = 1; j < poly.length; j++) {
        rem[i + j] ^= gfMul(poly[j], c);
      }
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

  const remBits = dataCap * 8 - bits.length;
  pushBits(0, Math.min(4, remBits));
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
    for (let b = 0; b < dataBlocks.length; b++) {
      if (i < dataBlocks[b].length) interleaved.push(dataBlocks[b][i]);
    }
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

  const maskId = 0;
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
          const inv = (r + c) % 2 === 0 ? 1 : 0;
          mat[r][c] = bit ^ inv;
        }
      }
    }
    upward = !upward;
    col -= 2;
  }

  const fb = QR_FMT_M[maskId];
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
        if (matrix[r][c]) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return { pathD: d, total: n + quiet * 2 };
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="block shrink-0"
      role="img"
      aria-label={`QR Code: ${value}`}
    >
      <rect width={total} height={total} fill={bgColor} />
      <path d={pathD} fill={fgColor} />
    </svg>
  );
}

// =====================================================================
// 2. 고화질 작화 IndexedDB 영구 저장소
// =====================================================================
const ART_DB_NAME = 'haesung_jubo_modular_art_db_v1';
const ART_STORE = 'artworks';

function openArtDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(ART_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(ART_STORE)) {
        req.result.createObjectStore(ART_STORE);
      }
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


// =====================================================================
// 2-B. 무키(Zero-Key) 무료 내장 작화 엔진 + Gemini 나노바나나 하이브리드
// =====================================================================
function renderSvgStringToPngDataUrl(svgMarkup, width = 960, height = 640) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('SVG 렌더링 실패'));
    };
    img.src = url;
  });
}

function buildBuiltinStorybookSvg(slot, themeKey = 'creation') {
  if (slot === 'birthday_cake_art') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <radialGradient id="bgG" cx="50%" cy="48%" r="50%"><stop offset="0%" stop-color="#FFFDF7"/><stop offset="100%" stop-color="#FFF6E5"/></radialGradient>
        <radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FEF08A" stop-opacity="0.95"/><stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>
        <linearGradient id="ck" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFF9F7"/><stop offset="45%" stop-color="#FBD5D5"/><stop offset="100%" stop-color="#F3B3B3"/></linearGradient>
        <linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F8F0E5"/><stop offset="100%" stop-color="#DFCDBC"/></linearGradient>
      </defs>
      <rect width="400" height="400" rx="48" fill="url(#bgG)"/>
      <circle cx="145" cy="96" r="38" fill="url(#gl)"/><circle cx="200" cy="82" r="44" fill="url(#gl)"/><circle cx="255" cy="96" r="38" fill="url(#gl)"/>
      <rect x="136" y="108" width="18" height="68" rx="9" fill="#F4A9B8"/><rect x="191" y="96" width="18" height="80" rx="9" fill="#F7D26C"/><rect x="246" y="108" width="18" height="68" rx="9" fill="#92D3BC"/>
      <path d="M145 70 C157 90 155 104 145 108 C135 104 133 90 145 70 Z" fill="#F59E0B"/><path d="M200 54 C213 76 211 92 200 96 C189 92 187 76 200 54 Z" fill="#F59E0B"/><path d="M255 70 C267 90 265 104 255 108 C245 104 243 90 255 70 Z" fill="#F59E0B"/>
      <ellipse cx="145" cy="96" rx="4.5" ry="9" fill="#FEF9C3"/><ellipse cx="200" cy="82" rx="5" ry="10" fill="#FEF9C3"/><ellipse cx="255" cy="96" rx="4.5" ry="9" fill="#FEF9C3"/>
      <ellipse cx="200" cy="350" rx="88" ry="16" fill="#000" opacity="0.06"/>
      <path d="M168 300 L232 300 L248 346 Q200 358 152 346 Z" fill="url(#st)"/>
      <ellipse cx="200" cy="300" rx="142" ry="26" fill="#FBF6F0" stroke="#E4D4C3" stroke-width="4"/>
      <path d="M96 184 L304 184 L304 274 Q304 300 200 300 Q96 300 96 274 Z" fill="url(#ck)" stroke="#E6B2B2" stroke-width="3"/>
      <path d="M96 238 Q148 254 200 238 Q252 254 304 238" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" opacity="0.88"/>
      <ellipse cx="200" cy="184" rx="108" ry="30" fill="#FFFDF9" stroke="#EFE2D3" stroke-width="3"/>
      <path d="M92 188 Q116 214 140 190 Q168 218 196 190 Q224 218 252 190 Q278 214 308 188" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round"/>
      <g transform="translate(128,170)"><ellipse rx="20" ry="18" fill="#E35656"/><ellipse cx="-5" cy="-5" rx="5" ry="3.5" fill="#FCA5A5" opacity="0.7"/><path d="M-13 -14 Q0 -25 13 -14 Q0 -10 -13 -14 Z" fill="#4D9A63"/></g>
      <g transform="translate(200,178)"><ellipse rx="21" ry="19" fill="#E35656"/><ellipse cx="-5" cy="-5" rx="5" ry="3.5" fill="#FCA5A5" opacity="0.7"/><path d="M-14 -15 Q0 -26 14 -15 Q0 -10 -14 -15 Z" fill="#4D9A63"/></g>
      <g transform="translate(272,170)"><ellipse rx="20" ry="18" fill="#E35656"/><ellipse cx="-5" cy="-5" rx="5" ry="3.5" fill="#FCA5A5" opacity="0.7"/><path d="M-13 -14 Q0 -25 13 -14 Q0 -10 -13 -14 Z" fill="#4D9A63"/></g>
      <circle cx="164" cy="184" r="5" fill="#F7D26C"/><circle cx="236" cy="184" r="5" fill="#93C5FD"/><circle cx="144" cy="264" r="5" fill="#F472B6"/><circle cx="256" cy="264" r="5" fill="#FBBF24"/>
    </svg>`;
  }

  if (slot === 'coloring_art') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="#FFFFFF"/>
      <circle cx="130" cy="115" r="46" fill="none" stroke="#1E293B" stroke-width="7"/>
      <g stroke="#1E293B" stroke-width="6.5" stroke-linecap="round">
        <line x1="130" y1="40" x2="130" y2="58"/><line x1="130" y1="172" x2="130" y2="190"/>
        <line x1="55" y1="115" x2="73" y2="115"/><line x1="187" y1="115" x2="205" y2="115"/>
        <line x1="78" y1="63" x2="91" y2="76"/><line x1="169" y1="154" x2="182" y2="167"/>
        <line x1="182" y1="63" x2="169" y2="76"/><line x1="91" y1="154" x2="78" y2="167"/>
      </g>
      <path d="M510 120 C510 86 558 78 580 102 C600 78 656 84 662 116 C694 120 698 168 662 172 L520 172 C484 172 484 126 510 120 Z" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <path d="M180 280 A220 190 0 0 1 620 280" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <path d="M215 280 A185 155 0 0 1 585 280" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <path d="M275 340 L400 225 L525 340 Z" fill="none" stroke="#1E293B" stroke-width="7.5" stroke-linejoin="round"/>
      <rect x="305" y="340" width="190" height="165" fill="none" stroke="#1E293B" stroke-width="7.5"/>
      <path d="M368 505 V415 C368 390 432 390 432 415 V505" fill="none" stroke="#1E293B" stroke-width="7"/>
      <path d="M400 162 V222 M374 188 H426" stroke="#1E293B" stroke-width="8.5" stroke-linecap="round"/>
      <circle cx="155" cy="430" r="34" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <path d="M122 505 C122 470 188 470 188 505" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <circle cx="143" cy="426" r="4" fill="#1E293B"/><circle cx="167" cy="426" r="4" fill="#1E293B"/>
      <path d="M144 440 Q155 450 166 440" fill="none" stroke="#1E293B" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="645" cy="430" r="34" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <path d="M612 505 C612 470 678 470 678 505" fill="none" stroke="#1E293B" stroke-width="6.5"/>
      <circle cx="633" cy="426" r="4" fill="#1E293B"/><circle cx="657" cy="426" r="4" fill="#1E293B"/>
      <path d="M634 440 Q645 450 656 440" fill="none" stroke="#1E293B" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M40 515 Q400 475 760 515" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
    </svg>`;
  }

  // 표지 메인 일러스트: 설교 테마별 따뜻한 그림책 벡터 작화 (API 키 없이 0원 생성)
  const palettes = {
    storm: ['#D8EEFF', '#93C5FD', '#3B82F6', '#FDE68A', '#1E3A8A'],
    christmas: ['#FFF3E0', '#FDE68A', '#D95D4F', '#F59E0B', '#3D2E27'],
    easter: ['#F5F0FF', '#DDD6FE', '#8B5CF6', '#FCD34D', '#3B285C'],
    ark: ['#E6F7FF', '#BAE6FD', '#0284C7', '#F59E0B', '#1E3A5F'],
    love: ['#FFF4EC', '#FED7AA', '#EA580C', '#F472B6', '#431407'],
    shepherd: ['#EEF9F0', '#BBF7D0', '#2E7D32', '#FBBF24', '#1B4332'],
    creation: ['#FFF9EE', '#FDE68A', '#4C9173', '#D95D4F', '#2A211C']
  };
  const [sky1, sky2, hill, accent, ink] = palettes[themeKey] || palettes.creation;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${sky1}"/><stop offset="100%" stop-color="${sky2}"/></linearGradient>
      <radialGradient id="sunG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FFFBEB"/><stop offset="65%" stop-color="#FDE047" stop-opacity="0.7"/><stop offset="100%" stop-color="#FDE047" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="960" height="600" fill="url(#sky)"/>
    <circle cx="195" cy="145" r="118" fill="url(#sunG)"/>
    <circle cx="195" cy="145" r="46" fill="#FDE047" opacity="0.92"/>
    <path d="M180 410 A300 240 0 0 1 780 410" fill="none" stroke="#F87171" stroke-width="18" opacity="0.32"/>
    <path d="M202 410 A278 220 0 0 1 758 410" fill="none" stroke="#FBBF24" stroke-width="18" opacity="0.35"/>
    <path d="M224 410 A256 200 0 0 1 736 410" fill="none" stroke="#60A5FA" stroke-width="18" opacity="0.32"/>
    <path d="M610 140 C610 105 660 95 685 120 C705 95 765 102 772 135 C805 140 808 188 770 192 L620 192 C585 192 585 148 610 140 Z" fill="#FFFFFF" opacity="0.92"/>
    <path d="M0 420 Q230 330 480 400 T960 385 L960 600 L0 600 Z" fill="${hill}" opacity="0.32"/>
    <path d="M0 475 Q290 405 560 465 T960 450 L960 600 L0 600 Z" fill="${hill}" opacity="0.62"/>
    <path d="M375 385 L480 282 L585 385 Z" fill="${accent}" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/>
    <rect x="405" y="385" width="150" height="118" rx="8" fill="#FFFDF9" stroke="${ink}" stroke-width="4"/>
    <path d="M454 503 V438 C454 418 506 418 506 438 V503" fill="${accent}" opacity="0.28" stroke="${ink}" stroke-width="4"/>
    <path d="M480 228 V278 M460 248 H500" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
    <g transform="translate(265,455)">
      <ellipse cx="0" cy="26" rx="46" ry="30" fill="#FFFDF9" stroke="${ink}" stroke-width="3.5"/>
      <circle cx="-30" cy="14" r="20" fill="#FDE6D4" stroke="${ink}" stroke-width="3.5"/>
      <circle cx="-35" cy="12" r="3" fill="${ink}"/><circle cx="-24" cy="12" r="3" fill="${ink}"/>
      <path d="M-33 20 Q-29 24 -25 20" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    <g transform="translate(690,462)">
      <ellipse cx="0" cy="22" rx="42" ry="27" fill="#FFFDF9" stroke="${ink}" stroke-width="3.5"/>
      <circle cx="-26" cy="12" r="18" fill="#FDE6D4" stroke="${ink}" stroke-width="3.5"/>
      <circle cx="-31" cy="10" r="2.8" fill="${ink}"/><circle cx="-21" cy="10" r="2.8" fill="${ink}"/>
    </g>
    <circle cx="120" cy="525" r="12" fill="#FFFFFF" opacity="0.85"/><circle cx="120" cy="525" r="5" fill="#FBBF24"/>
    <circle cx="835" cy="518" r="13" fill="#FFFFFF" opacity="0.85"/><circle cx="835" cy="518" r="5.5" fill="#F472B6"/>
  </svg>`;
}

async function generateArtworkSmart(apiKey, prompt, slot, themeKey = 'creation') {
  if (apiKey && apiKey.trim()) {
    const models = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
    for (const model of models) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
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
        if (imgPart) {
          return {
            dataUrl: `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`,
            mode: 'ai'
          };
        }
      } catch (_) {}
    }

    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: { sampleCount: 1, aspectRatio: slot === 'birthday_cake_art' ? '1:1' : '16:9' }
          })
        }
      );
      if (resp.ok) {
        const json = await resp.json();
        const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
        if (b64) return { dataUrl: `data:image/png;base64,${b64}`, mode: 'ai' };
      }
    } catch (_) {}
  }

  // API 키가 없거나 외부 호출이 안 되어도 0원 무키 내장 그림책 엔진으로 즉시 고화질 생성!
  const svgStr = buildBuiltinStorybookSvg(slot, themeKey);
  const size = slot === 'birthday_cake_art' ? [480, 480] : [960, 600];
  const dataUrl = await renderSvgStringToPngDataUrl(svgStr, size[0], size[1]);
  return { dataUrl, mode: 'builtin' };
}


// =====================================================================
// 3. 6종 스킨 · 컬러/프레임/패턴 · 4면 풀-테트리스 기본 블록
// =====================================================================
export const JUBO_SKIN_LIST = [
  {
    id: 'original',
    code: '기존',
    name: '해성 오리지널',
    desc: '기존 4면 반접지 원형 100% 유지',
    accent: '#3F6B22',
    badgeBg: '#EEF6E8'
  },
  {
    id: 'storybook',
    code: 'A안',
    name: '동화 아치',
    desc: '크림 페이퍼 · 가랜드 · 아치 일러스트 · 생일 파티존',
    accent: '#D95D4F',
    badgeBg: '#FFF0EC'
  },
  {
    id: 'magazine',
    code: 'B안',
    name: '키즈 벤토',
    desc: '포레스트 민트 · 버터 옐로우 · 2단 매거진 분할',
    accent: '#236B43',
    badgeBg: '#E8F7EE'
  },
  {
    id: 'minimal',
    code: 'C안',
    name: '스칸디 모던',
    desc: '웜 스톤 · 딥 슬레이트 · 폴라로이드 프레임',
    accent: '#1E344B',
    badgeBg: '#EBF1F7'
  },
  {
    id: 'pastelBento',
    code: 'D안',
    name: '파스텔 스티커',
    desc: '라벤더 크림 · 구름 스캘럽 · 마스킹 테이프',
    accent: '#C94B7C',
    badgeBg: '#FDECF4'
  },
  {
    id: 'forestPicnic',
    code: 'E안',
    name: '숲속 소풍',
    desc: '에크루 리넨 · 올리브 그린 · 자연주의 그림책',
    accent: '#3D6B35',
    badgeBg: '#EDF5E9'
  }
];

const SKIN_STYLE_TOKENS = {
  storybook: {
    pageBg: '#FDF8F0',
    cardBg: '#FFFFFF',
    cardAltBg: '#FFF5EB',
    cardAccentBg: '#FFF0EB',
    birthdayBg: '#FFF5E1',
    accent: '#D95D4F',
    secondary: '#F2A93B',
    mint: '#4C9173',
    ink: '#2A211C',
    subInk: '#78665B',
    border: '#ECDCCF',
    footerBg: '#3D2E27',
    defaultFrame: 'arch',
    defaultPattern: 'dots',
    garlandColors: ['#D95D4F', '#F2A93B', '#589D7E', '#F3C5BA', '#E88A6E']
  },
  magazine: {
    pageBg: '#F6FBF7',
    cardBg: '#FFFFFF',
    cardAltBg: '#EDF7F0',
    cardAccentBg: '#FFF8DF',
    birthdayBg: '#FFF6D8',
    accent: '#236B43',
    secondary: '#EFA92E',
    mint: '#4EA877',
    ink: '#16241C',
    subInk: '#556B5D',
    border: '#D3E5D8',
    footerBg: '#193C28',
    defaultFrame: 'rounded',
    defaultPattern: 'grid',
    garlandColors: ['#236B43', '#F4C44E', '#62B382', '#F29D7E', '#97D4AE']
  },
  minimal: {
    pageBg: '#F7F5F0',
    cardBg: '#FFFFFF',
    cardAltBg: '#F0F4F8',
    cardAccentBg: '#FBF3E0',
    birthdayBg: '#FBF2DC',
    accent: '#1E344B',
    secondary: '#D99B2B',
    mint: '#52799B',
    ink: '#172330',
    subInk: '#5F6E7E',
    border: '#DDE3EA',
    footerBg: '#1A2D42',
    defaultFrame: 'polaroid',
    defaultPattern: 'clean',
    garlandColors: ['#1E344B', '#D99B2B', '#6B8EAD', '#C9D8E6', '#E8C67D']
  },
  pastelBento: {
    pageBg: '#FAF6FF',
    cardBg: '#FFFFFF',
    cardAltBg: '#F3ECFF',
    cardAccentBg: '#FFF0F5',
    birthdayBg: '#FFF5D6',
    accent: '#C94B7C',
    secondary: '#7B66CC',
    mint: '#45A287',
    ink: '#291E33',
    subInk: '#6F617D',
    border: '#E8DCF5',
    footerBg: '#3A284C',
    defaultFrame: 'scallop',
    defaultPattern: 'dots',
    garlandColors: ['#E66A97', '#F6C958', '#6BC4A6', '#8E7CE0', '#79BCE8']
  },
  forestPicnic: {
    pageBg: '#F8F5EC',
    cardBg: '#FFFFFF',
    cardAltBg: '#EFF5EA',
    cardAccentBg: '#FBF0E6',
    birthdayBg: '#FDF3D7',
    accent: '#3D6B35',
    secondary: '#D4744A',
    mint: '#719E5F',
    ink: '#222D1F',
    subInk: '#61705C',
    border: '#DCE4D3',
    footerBg: '#2A4024',
    defaultFrame: 'arch',
    defaultPattern: 'stripe',
    garlandColors: ['#3D6B35', '#D4744A', '#E3A93B', '#87B072', '#E5B799']
  }
};

export const COLOR_PALETTE_OVERRIDES = [
  { id: 'auto', label: '스킨 기본', accent: null, secondary: null, birthdayBg: null },
  { id: 'coral', label: '피치 코랄', accent: '#D95D4F', secondary: '#F2A93B', birthdayBg: '#FFF4E0' },
  { id: 'mint', label: '민트 포레스트', accent: '#236B43', secondary: '#EFA92E', birthdayBg: '#FFF7DB' },
  { id: 'berry', label: '베리 라벤더', accent: '#C94B7C', secondary: '#7B66CC', birthdayBg: '#FFF3D9' },
  { id: 'butter', label: '허니 머스타드', accent: '#B87414', secondary: '#4A8C64', birthdayBg: '#FFF8DF' },
  { id: 'navy', label: '스칸디 네이비', accent: '#1E344B', secondary: '#D99B2B', birthdayBg: '#FBF2DC' }
];

export const HERO_FRAME_MODES = [
  { id: 'auto', label: '스킨 기본' },
  { id: 'arch', label: '아치형' },
  { id: 'scallop', label: '구름 물결' },
  { id: 'polaroid', label: '폴라로이드' },
  { id: 'rounded', label: '라운드' }
];

export const PAPER_PATTERN_MODES = [
  { id: 'auto', label: '스킨 기본' },
  { id: 'dots', label: '파스텔 도트' },
  { id: 'grid', label: '모눈 노트' },
  { id: 'stripe', label: '크림 스트라이프' },
  { id: 'clean', label: '클린 페이퍼' }
];

// 1면 앞표지 블록
export const DEFAULT_FRONT_BLOCKS = [
  { id: 'sermonBanner', label: '오늘의 말씀 제목', enabled: true, span: 2, size: 'M' },
  { id: 'heroArt', label: '표지 메인 일러스트', enabled: true, span: 2, size: 'L' },
  { id: 'worshipOrder', label: '예배 5대 순서', enabled: true, span: 2, size: 'M' },
  { id: 'coverBirthday', label: '표지 생일 축하 배너', enabled: false, span: 2, size: 'S' },
  { id: 'qrHub', label: 'QR 스캔 허브', enabled: true, span: 2, size: 'M' }
];

// 4면 뒤표지 블록
export const DEFAULT_BACK_BLOCKS = [
  { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true, span: 1, size: 'M' },
  { id: 'chant', label: '이달의 암송 말씀', enabled: true, span: 1, size: 'M' },
  { id: 'news', label: '유치부 소식 · 알림', enabled: true, span: 2, size: 'L' },
  { id: 'roster', label: '이번 달 섬김 당번표', enabled: true, span: 1, size: 'M' },
  { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true, span: 1, size: 'M' },
  { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true, span: 2, size: 'S' },
  { id: 'weeklyStamp', label: '주중 실천 도장판', enabled: false, span: 2, size: 'S' },
  { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
];

// 2면 속면(좌) 블록 — 원본 1부·2부 전체 예배순서 + 7일 하트 가정신앙교육 기본 탑재 + 원어/따라쓰기 자유 선택!
export const DEFAULT_INNER_LEFT_BLOCKS = [
  { id: 'fullWorshipOrder', label: '1부·2부 전체 예배 순서', enabled: true, span: 2, size: 'L' },
  { id: 'homeFaithCheck', label: '가정신앙교육 7일 하트', enabled: true, span: 2, size: 'M' },
  { id: 'originalWords', label: '원어성경 보물 단어 4개', enabled: false, span: 2, size: 'M' },
  { id: 'oneLineTrace', label: '오늘 말씀 한 줄 따라쓰기', enabled: false, span: 2, size: 'S' },
  { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
];

// 3면 속면(우) 블록 — 15종 활동지 100% 연동 + 이달의 주제 찬양(QR) & 암송 말씀(QR) 기본 탑재!
export const DEFAULT_INNER_RIGHT_BLOCKS = [
  { id: 'activitySheet', label: '가정 활동지 (15종 연동)', enabled: true, span: 2, size: 'L' },
  { id: 'songAndVerseQr', label: '주제 찬양 · 암송 말씀 QR', enabled: true, span: 2, size: 'M' },
  { id: 'homeQuestionInner', label: '가정 대화 · 잠자리 기도', enabled: false, span: 2, size: 'S' }
];

const SKIN_SIGNATURE_LAYOUTS = {
  storybook: {
    front: DEFAULT_FRONT_BLOCKS,
    back: DEFAULT_BACK_BLOCKS,
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  magazine: {
    front: [
      { id: 'sermonBanner', label: '오늘의 말씀 제목', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', label: '표지 메인 일러스트', enabled: true, span: 1, size: 'L' },
      { id: 'worshipOrder', label: '예배 5대 순서', enabled: true, span: 1, size: 'L' },
      { id: 'coverBirthday', label: '표지 생일 축하 배너', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', label: 'QR 스캔 허브', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'news', label: '유치부 소식 · 알림', enabled: true, span: 2, size: 'L' },
      { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true, span: 1, size: 'M' },
      { id: 'chant', label: '이달의 암송 말씀', enabled: true, span: 1, size: 'M' },
      { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true, span: 1, size: 'M' },
      { id: 'roster', label: '이번 달 섬김 당번표', enabled: true, span: 2, size: 'S' },
      { id: 'weeklyStamp', label: '주중 실천 도장판', enabled: false, span: 2, size: 'S' },
      { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
    ],
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  minimal: {
    front: [
      { id: 'heroArt', label: '표지 메인 일러스트', enabled: true, span: 2, size: 'L' },
      { id: 'sermonBanner', label: '오늘의 말씀 제목', enabled: true, span: 2, size: 'M' },
      { id: 'worshipOrder', label: '예배 5대 순서', enabled: true, span: 2, size: 'M' },
      { id: 'coverBirthday', label: '표지 생일 축하 배너', enabled: false, span: 2, size: 'S' },
      { id: 'qrHub', label: 'QR 스캔 허브', enabled: true, span: 2, size: 'M' }
    ],
    back: [
      { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true, span: 2, size: 'M' },
      { id: 'chant', label: '이달의 암송 말씀', enabled: true, span: 1, size: 'M' },
      { id: 'roster', label: '이번 달 섬김 당번표', enabled: true, span: 1, size: 'M' },
      { id: 'news', label: '유치부 소식 · 알림', enabled: true, span: 2, size: 'L' },
      { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true, span: 1, size: 'M' },
      { id: 'weeklyStamp', label: '주중 실천 도장판', enabled: false, span: 2, size: 'S' },
      { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
    ],
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  pastelBento: {
    front: [
      { id: 'sermonBanner', label: '오늘의 말씀 제목', enabled: true, span: 2, size: 'M' },
      { id: 'heroArt', label: '표지 메인 일러스트', enabled: true, span: 2, size: 'M' },
      { id: 'coverBirthday', label: '표지 생일 축하 배너', enabled: true, span: 2, size: 'S' },
      { id: 'worshipOrder', label: '예배 5대 순서', enabled: true, span: 2, size: 'M' },
      { id: 'qrHub', label: 'QR 스캔 허브', enabled: true, span: 2, size: 'S' }
    ],
    back: [
      { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true, span: 1, size: 'M' },
      { id: 'chant', label: '이달의 암송 말씀', enabled: true, span: 1, size: 'M' },
      { id: 'news', label: '유치부 소식 · 알림', enabled: true, span: 2, size: 'L' },
      { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true, span: 1, size: 'M' },
      { id: 'roster', label: '이번 달 섬김 당번표', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true, span: 2, size: 'S' },
      { id: 'weeklyStamp', label: '주중 실천 도장판', enabled: false, span: 2, size: 'S' },
      { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
    ],
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  forestPicnic: {
    front: DEFAULT_FRONT_BLOCKS,
    back: [
      { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true, span: 1, size: 'M' },
      { id: 'chant', label: '이달의 암송 말씀', enabled: true, span: 1, size: 'M' },
      { id: 'news', label: '유치부 소식 · 알림', enabled: true, span: 2, size: 'M' },
      { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true, span: 1, size: 'M' },
      { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true, span: 1, size: 'M' },
      { id: 'weeklyStamp', label: '주중 실천 도장판', enabled: true, span: 2, size: 'S' },
      { id: 'roster', label: '이번 달 섬김 당번표', enabled: false, span: 2, size: 'S' },
      { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
    ],
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  }
};

function getEffectiveBlocks(skin, modular, side) {
  const keyMap = {
    front: 'frontBlocks',
    back: 'backBlocks',
    innerLeft: 'innerLeftBlocks',
    innerRight: 'innerRightBlocks'
  };
  const key = keyMap[side] || 'frontBlocks';
  if (modular.tetrisCustom && Array.isArray(modular[key]) && modular[key].length) {
    return modular[key];
  }
  const sig = SKIN_SIGNATURE_LAYOUTS[skin] || SKIN_SIGNATURE_LAYOUTS.storybook;
  return sig[side] || DEFAULT_FRONT_BLOCKS;
}

export const DEFAULT_PORTLETS = [
  { id: 'birthday', label: '이달의 생일 축하 파티', enabled: true },
  { id: 'chant', label: '이달의 암송 말씀', enabled: true },
  { id: 'news', label: '유치부 소식 · 알림', enabled: true },
  { id: 'roster', label: '이번 달 섬김 당번표', enabled: true },
  { id: 'parentLetter', label: '부모님께 드리는 편지', enabled: true },
  { id: 'homeQuestion', label: '가정 대화 · 잠자리 기도', enabled: true }
];

export const TETRIS_RECIPES = [
  {
    id: 'classicComplete',
    label: '원본 충실형 (추천)',
    desc: '2면 1·2부 순서+7일하트 · 3면 15종활동지+찬양QR',
    front: DEFAULT_FRONT_BLOCKS,
    back: DEFAULT_BACK_BLOCKS,
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  {
    id: 'originalWordLab',
    label: '원어 키즈 강화형',
    desc: '2면에 원어 4단어+따라쓰기 추가 · 3면 활동지+QR',
    front: DEFAULT_FRONT_BLOCKS,
    back: DEFAULT_BACK_BLOCKS,
    innerLeft: [
      { id: 'fullWorshipOrder', label: '1부·2부 전체 예배 순서', enabled: true, span: 2, size: 'M' },
      { id: 'originalWords', label: '원어성경 보물 단어 4개', enabled: true, span: 2, size: 'M' },
      { id: 'oneLineTrace', label: '오늘 말씀 한 줄 따라쓰기', enabled: true, span: 2, size: 'S' },
      { id: 'homeFaithCheck', label: '가정신앙교육 7일 하트', enabled: true, span: 2, size: 'S' },
      { id: 'customMemo', label: '자유 메모 박스', enabled: false, span: 2, size: 'S' }
    ],
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  {
    id: 'birthdayStar',
    label: '생일파티 강조형',
    desc: '앞면·뒷면 생일 파티존 강조 + 속면 15종 활동지',
    front: SKIN_SIGNATURE_LAYOUTS.pastelBento.front,
    back: SKIN_SIGNATURE_LAYOUTS.minimal.back,
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  },
  {
    id: 'magazineSplit',
    label: '매거진 2단형',
    desc: '앞표지 2단 분할 + 속면 원본 순서·활동지·QR',
    front: SKIN_SIGNATURE_LAYOUTS.magazine.front,
    back: SKIN_SIGNATURE_LAYOUTS.magazine.back,
    innerLeft: DEFAULT_INNER_LEFT_BLOCKS,
    innerRight: DEFAULT_INNER_RIGHT_BLOCKS
  }
];

export const MODULAR_ACTIVITY_MODES = [
  { id: 'studioSync', label: '활동지 탭 15종 연동 (추천)', badge: '자동연동' },
  { id: 'kidsColoring', label: 'AI 색칠하기 도안', badge: '도안' },
  { id: 'kidsWordMatch', label: '원어 짝맞추기', badge: '원어키즈' },
  { id: 'kidsPictographLab', label: '원어 그림문자 암호', badge: '원어키즈' },
  { id: 'kidsMaze', label: '심플 주제 미로', badge: '미로' }
];

export const DEFAULT_MODULAR_CONFIG = {
  skin: 'original',
  printLayout: 'spread',
  volNumber: 'VOL.32',
  themeKey: 'creation',
  colorPalette: 'auto',
  heroFrame: 'auto',
  paperPattern: 'auto',
  density: 'cozy',
  showGarland: true,
  parentLetter:
    '오늘 아이들은 모든 시간과 생명의 주인이신 하나님을 배웠습니다.\n가정에서 "하나님이 만드신 것 중 내가 제일 좋아하는 선물은 무엇일까?"를 나누어 보세요.\n잠들기 전 두 손을 잡고 축복 기도를 해주세요.',
  familyQuestion: '하나님이 나에게 주신 가장 멋진 선물은 무엇일까요?',
  homePrayer: '생명의 주인이신 하나님, 오늘도 나를 사랑하시고 지켜주셔서 감사해요. 아멘!',
  customMemoTitle: '선생님 메모 · 기도제목',
  customMemoBody: '이번 주 가정에서 함께 나눌 기도제목이나 특별 안내를 자유롭게 적어주세요.',
  modularActivityMode: 'studioSync',
  activitySeed: 2026,
  showAnswerKey: false,
  sermonQrUrl: '',
  homeActivityQrUrl: '',
  churchNewsQrUrl: '',
  showQrHub: true,
  frontBlocks: DEFAULT_FRONT_BLOCKS,
  backBlocks: DEFAULT_BACK_BLOCKS,
  innerLeftBlocks: DEFAULT_INNER_LEFT_BLOCKS,
  innerRightBlocks: DEFAULT_INNER_RIGHT_BLOCKS,
  portlets: DEFAULT_PORTLETS,
  customOriginalWords: [],
  artPrompts: null,
  artRevision: 0
};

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
    palette: { accent: '#2B6E3F', soft: '#F3F8F4', warm: '#FAF6EE' },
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
    palette: { accent: '#1D4ED8', soft: '#F0F6FF', warm: '#FFF8F4' },
    mazeStart: '갈릴리 배',
    mazeGoal: '평안',
    parentLetter:
      '오늘 아이들은 예수님께서 거센 풍랑도 말씀 한마디로 잠잠하게 하신다는 말씀을 배웠습니다.\n가정에서 "무서울 때 누구를 의지해야 할까요?"를 함께 이야기하고 기도해 주세요.',
    familyQuestion: '무섭거나 걱정될 때 누구의 이름을 부르며 기도할까요?',
    homePrayer: '바람과 바다도 다스리시는 예수님, 언제나 제 손을 잡아주세요. 아멘!',
    words: [
      { orig: 'שָׁלוֹם', sound: '샬롬', kor: '평안·평화', lang: '히브리어' },
      { orig: 'מַיִם', sound: '마임', kor: '바다·물결', lang: '히브리어' },
      { orig: 'πίστις', sound: '피스티스', kor: '흔들리지 않는 믿음', lang: '헬라어' },
      { orig: 'Ἰησοῦς', sound: '예수스', kor: '구원자 예수님', lang: '헬라어' }
    ],
    recipeId: 'el'
  },
  shepherd: {
    key: 'shepherd',
    name: '선한 목자 되신 예수님',
    keywords: ['목자', '어린양', '시편 23', '초장', '인도', '요한복음 10', '돌보심'],
    palette: { accent: '#2B6E3F', soft: '#F2F9F3', warm: '#FAFBF7' },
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
    palette: { accent: '#0369A1', soft: '#F0F9FF', warm: '#F8FAFC' },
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
    palette: { accent: '#B91C1C', soft: '#FEF2F2', warm: '#FFFBF7' },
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
    palette: { accent: '#6D28D9', soft: '#F5F3FF', warm: '#FAF8FF' },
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
    palette: { accent: '#C2410C', soft: '#FFF7ED', warm: '#FFFBF5' },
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
    storybook: `Warm Korean children's picture book watercolor and gouache illustration for a preschool Sunday school bulletin: "${title}" (${verse}), gentle smiling Jesus and joyful young Korean kindergarten children in a sunlit warm pastel scene, editorial storybook brushwork, harmonious warm cream and soft pastel palette, full-bleed composition, NO text, NO letters.`,
    magazine: `High-craft editorial 3D clay and soft storybook vertical illustration for a children's church magazine: "${title}" (${verse}), expressive gentle Jesus and cute biblical characters, rich warm lighting, tactile handcrafted clay texture, vibrant harmonious pastel colors, vertical 3:4 portrait composition, NO text, NO letters.`,
    coloring: `Professional Korean preschool children's coloring book page line art: "${title}" (${verse}), gentle smiling Jesus with happy little children and cute nature elements, crisp smooth bold black ink outlines only on a pure white background, large simple shapes easy for 5-year-old kids to color with crayons, NO shading, NO grayscale, NO color fill, NO text.`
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


// =====================================================================
// 5. 유치부 감성 고품질 벡터 소품 (3D 클레이 느낌 케이크 · 가랜드 · 새싹)
// =====================================================================
function resolveSkinTheme(skin, modular) {
  const base = SKIN_STYLE_TOKENS[skin] || SKIN_STYLE_TOKENS.storybook;
  const pal = COLOR_PALETTE_OVERRIDES.find((p) => p.id === (modular?.colorPalette || 'auto'));
  const accent = pal?.accent || base.accent;
  const secondary = pal?.secondary || base.secondary;
  const birthdayBg = pal?.birthdayBg || base.birthdayBg;
  const frame = modular?.heroFrame && modular.heroFrame !== 'auto' ? modular.heroFrame : base.defaultFrame;
  const pattern = modular?.paperPattern && modular.paperPattern !== 'auto' ? modular.paperPattern : base.defaultPattern;
  return { ...base, accent, secondary, birthdayBg, frame, pattern };
}

function getPaperPatternStyle(pattern, bg, border) {
  if (pattern === 'dots') {
    return {
      backgroundColor: bg,
      backgroundImage: `radial-gradient(${border} 1.15px, transparent 1.15px)`,
      backgroundSize: '14px 14px'
    };
  }
  if (pattern === 'grid') {
    return {
      backgroundColor: bg,
      backgroundImage: `linear-gradient(to right, ${border}66 1px, transparent 1px), linear-gradient(to bottom, ${border}66 1px, transparent 1px)`,
      backgroundSize: '18px 18px'
    };
  }
  if (pattern === 'stripe') {
    return {
      backgroundColor: bg,
      backgroundImage: `repeating-linear-gradient(90deg, ${bg} 0px, ${bg} 18px, ${border}33 18px, ${border}33 36px)`
    };
  }
  return { backgroundColor: bg };
}

function BuntingGarlandSvg({ colors }) {
  const cols = colors || ['#D95D4F', '#F2A93B', '#589D7E', '#F3C5BA', '#E88A6E'];
  const flags = Array.from({ length: 11 }, (_, i) => {
    const x1 = 12 + i * 44;
    const x2 = x1 + 32;
    const xm = (x1 + x2) / 2;
    const sag = Math.sin(((i + 0.5) / 11) * Math.PI) * 10;
    return { x1, x2, xm, y: 4 + sag, fill: cols[i % cols.length] };
  });
  return (
    <svg viewBox="0 0 512 28" className="w-full h-[20px] block shrink-0" aria-hidden="true">
      <path d="M0 4 Q256 22 512 4" fill="none" stroke="#B8A99A" strokeWidth="1.3" strokeDasharray="3 2" />
      {flags.map((f, idx) => (
        <polygon key={idx} points={`${f.x1},${f.y} ${f.x2},${f.y} ${f.xm},${f.y + 15}`} fill={f.fill} opacity="0.92" />
      ))}
    </svg>
  );
}

function BirthdayCakeVector({ accent = '#D95D4F', secondary = '#F2A93B', compact = false, imageSrc = '' }) {
  if (imageSrc) {
    return (
      <div
        className={`${compact ? 'w-11 h-11 rounded-xl' : 'w-16 h-16 rounded-2xl'} bg-white p-0.5 border shadow-xs shrink-0 overflow-hidden flex items-center justify-center`}
        style={{ borderColor: `${secondary}55` }}
      >
        <img src={imageSrc} alt="생일 케이크" className="w-full h-full object-contain block" />
      </div>
    );
  }
  const uid = compact ? 'bcS' : 'bcL';
  return (
    <svg viewBox="0 0 96 92" className={compact ? 'w-11 h-11 shrink-0' : 'w-16 h-14 shrink-0'} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}_glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}_cake`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="45%" stopColor="#FCE4E1" />
          <stop offset="100%" stopColor="#F6C8C4" />
        </linearGradient>
        <linearGradient id={`${uid}_cream`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F9EFE4" />
        </linearGradient>
        <linearGradient id={`${uid}_stand`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5ECE1" />
          <stop offset="100%" stopColor="#DFCFC0" />
        </linearGradient>
      </defs>
      {[34, 48, 62].map((cx, i) => (
        <g key={i}>
          <circle cx={cx} cy={i === 1 ? 15 : 18} r="10" fill={`url(#${uid}_glow)`} />
          <rect x={cx - 2.4} y={i === 1 ? 21 : 24} width="4.8" height={i === 1 ? 19 : 16} rx="2.4" fill={i === 0 ? '#F4A9B8' : i === 1 ? '#F7D26C' : '#96D5C0'} />
          <path d={`M${cx} ${i === 1 ? 10 : 13} C${cx + 3.2} ${i === 1 ? 15 : 18} ${cx + 2.8} ${i === 1 ? 19.5 : 22.5} ${cx} ${i === 1 ? 20.5 : 23.5} C${cx - 2.8} ${i === 1 ? 19.5 : 22.5} ${cx - 3.2} ${i === 1 ? 15 : 18} ${cx} ${i === 1 ? 10 : 13} Z`} fill="#F59E0B" />
          <ellipse cx={cx} cy={i === 1 ? 17.5 : 20.5} rx="1.2" ry="2.2" fill="#FEF9C3" />
        </g>
      ))}
      <ellipse cx="48" cy="84" rx="22" ry="4" fill="#000000" opacity="0.06" />
      <path d="M40 72 L56 72 L60 83 Q48 86 36 83 Z" fill={`url(#${uid}_stand)`} />
      <ellipse cx="48" cy="72" rx="37" ry="6.5" fill="#FBF6F0" stroke="#E4D6C8" strokeWidth="1.2" />
      <path d="M21 44 L75 44 L75 66 Q75 72 48 72 Q21 72 21 66 Z" fill={`url(#${uid}_cake)`} stroke="#E9BDB8" strokeWidth="1" />
      <path d="M21 57 Q34 61 48 57 Q62 61 75 57" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="48" cy="44" rx="28" ry="8" fill={`url(#${uid}_cream)`} stroke="#EFE3D6" strokeWidth="1" />
      <path d="M20 45 Q26 52 32 46 Q38 53 45 46 Q51 53 58 46 Q64 52 70 46 Q74 50 76 45" fill="none" stroke="#FFFDF9" strokeWidth="4.5" strokeLinecap="round" />
      {[29, 48, 67].map((sx, idx) => (
        <g key={idx} transform={`translate(${sx}, ${idx === 1 ? 42 : 40})`}>
          <ellipse cx="0" cy="0" rx="5.2" ry="4.6" fill="#E35656" />
          <ellipse cx="-1.5" cy="-1.2" rx="1.5" ry="1" fill="#FCA5A5" opacity="0.65" />
          <path d="M-3.5 -3.6 Q0 -6.2 3.5 -3.6 Q0 -2.6 -3.5 -3.6 Z" fill="#4D9A63" />
        </g>
      ))}
      <circle cx="38" cy="44" r="1.4" fill={secondary} />
      <circle cx="57" cy="44" r="1.4" fill="#93C5FD" />
      <circle cx="33" cy="64" r="1.5" fill={accent} opacity="0.7" />
      <circle cx="62" cy="64" r="1.5" fill={secondary} opacity="0.8" />
    </svg>
  );
}

function SproutVector({ color = '#4C9173' }) {
  return (
    <svg viewBox="0 0 28 24" className="w-4 h-3.5 shrink-0" aria-hidden="true">
      <path d="M14 22 V10" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14 12 C8 12 4 8 5 3 C10 3 14 6 14 12 Z" fill={color} opacity="0.85" />
      <path d="M14 10 C19 10 23 7 23 2 C18 2 14 5 14 10 Z" fill={color} />
    </svg>
  );
}

function MaskingTapeStrip({ color = '#F2A93B' }) {
  return <div className="w-12 h-2.5 rounded-[2px] opacity-65 pointer-events-none" style={{ background: color, transform: 'rotate(-2deg)' }} />;
}

function parseBirthdayChips(rawBirthdays) {
  const s = String(rawBirthdays || '').trim();
  if (!s) return [];
  return s.split(/[,/·\n]+/).map((x) => x.trim()).filter(Boolean);
}

function FramedHeroArt({ imageSrc, sermonTitle, sermonVerse, theme, compact = false }) {
  const frameType = theme.frame;
  const content = imageSrc ? (
    <img src={imageSrc} alt={sermonTitle || '주보 일러스트'} className="w-full h-full object-cover block" />
  ) : (
    <div
      className="w-full h-full flex flex-col items-center justify-center p-4 text-center relative overflow-hidden"
      style={{ background: `linear-gradient(150deg, ${theme.cardAltBg} 0%, #FFFFFF 60%, ${theme.birthdayBg} 100%)` }}
    >
      <svg viewBox="0 0 280 140" className="w-[200px] h-auto mb-1 opacity-90" aria-hidden="true">
        <circle cx="62" cy="40" r="22" fill={theme.secondary} opacity="0.25" />
        <circle cx="62" cy="40" r="12" fill={theme.secondary} opacity="0.7" />
        <path d="M16 116 Q72 64 140 94 T266 106 L266 140 L16 140 Z" fill={theme.mint} opacity="0.22" />
        <path d="M114 96 L140 62 L166 96 Z" fill="#FFFFFF" stroke={theme.accent} strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="122" y="96" width="36" height="24" fill="#FFFFFF" stroke={theme.accent} strokeWidth="2.5" />
        <path d="M140 44 V60 M133 51 H147" stroke={theme.accent} strokeWidth="2.8" strokeLinecap="round" />
      </svg>
      <div className="text-[11px] font-black tracking-tight" style={{ color: theme.accent }}>{sermonVerse || '오늘의 말씀 일러스트'}</div>
      <div className="text-[9.5px] font-semibold text-slate-500 mt-0.5">좌측 [모듈] → 무료 작화 생성 또는 이미지 업로드</div>
    </div>
  );

  if (frameType === 'arch') {
    return (
      <div className="w-full h-full p-1.5 bg-white shadow-xs border" style={{ borderColor: theme.border, borderRadius: compact ? '70px 70px 18px 18px' : '115px 115px 22px 22px' }}>
        <div className="w-full h-full overflow-hidden relative" style={{ borderRadius: compact ? '64px 64px 14px 14px' : '108px 108px 16px 16px' }}>{content}</div>
      </div>
    );
  }
  if (frameType === 'scallop') {
    return (
      <div className="w-full h-full p-2 bg-white relative shadow-xs" style={{ borderRadius: '24px', border: `2.5px dashed ${theme.accent}55` }}>
        <div className="w-full h-full rounded-[17px] overflow-hidden relative">{content}</div>
      </div>
    );
  }
  if (frameType === 'polaroid') {
    return (
      <div className="w-full h-full p-2 pb-4 bg-white rounded-2xl border shadow-xs flex flex-col" style={{ borderColor: theme.border }}>
        <div className="flex-1 rounded-xl overflow-hidden min-h-0">{content}</div>
        <div className="pt-1 flex items-center justify-between text-[9px] font-bold px-1 shrink-0" style={{ color: theme.subInk }}>
          <span className="truncate">{sermonTitle}</span>
          <span className="font-mono shrink-0 ml-2">{sermonVerse}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="w-full h-full p-1.5 bg-white rounded-[20px] border shadow-xs" style={{ borderColor: theme.border }}>
      <div className="w-full h-full rounded-[14px] overflow-hidden">{content}</div>
    </div>
  );
}

// =====================================================================
// 6. 공용 데이터 정규화 & 테트리스 2열 패킹 엔진
// =====================================================================
function getWorshipOrderCards(data) {
  return [
    { id: 'praise', label: '찬양과 경배', value: data.praiseLeader || '찬양 선생님', icon: Music },
    { id: 'prayer', label: '대표 기도', value: data.prayerPerson || '담당 교사', icon: Heart },
    { id: 'word', label: '성경 봉독', value: data.sermonVerse || '오늘의 본문', icon: BookOpen },
    { id: 'sermon', label: '말씀 선포', value: data.preacher || '전도사님', icon: Sparkles },
    { id: 'offer', label: '봉헌 · 헌금', value: data.offeringKid || '헌금 어린이', icon: Coins }
  ];
}

function getActiveQrItems(data, modular) {
  const items = [
    { id: 'song', label: '찬양 율동', url: data.songQrUrl },
    { id: 'chant', label: '말씀 챈트', url: data.verseQrUrl },
    { id: 'sermon', label: '말씀 영상', url: modular.sermonQrUrl },
    { id: 'home', label: '가정 활동', url: modular.homeActivityQrUrl },
    { id: 'church', label: '교회 소식', url: modular.churchNewsQrUrl }
  ].filter((q) => String(q.url || '').trim().length > 0);
  return items.slice(0, 5);
}

function getStaffPairs(data) {
  const out = [];
  (data.fixed?.staffLines || []).forEach((line) => {
    String(line || '').split(/\s{2,}/).forEach((p) => {
      const m = p.trim().match(/^(\S+)\s+(.+)$/);
      if (m) out.push({ role: m[1], name: m[2] });
    });
  });
  return out.slice(0, 4);
}

function packTetrisRows(blocks) {
  const enabled = (blocks || []).filter((b) => b.enabled);
  const rows = [];
  let pendingHalf = null;
  enabled.forEach((blk) => {
    const span = blk.span === 1 ? 1 : 2;
    if (span === 2) {
      if (pendingHalf) {
        rows.push([pendingHalf]);
        pendingHalf = null;
      }
      rows.push([blk]);
    } else if (!pendingHalf) {
      pendingHalf = blk;
    } else {
      rows.push([pendingHalf, blk]);
      pendingHalf = null;
    }
  });
  if (pendingHalf) rows.push([pendingHalf]);
  return rows;
}

function getRowFlexWeight(row) {
  const sizeScore = { S: 0.76, M: 1.04, L: 1.5 };
  return Math.max(...row.map((b) => sizeScore[b.size] || 1));
}

function isFrontFlexRow(row) {
  return row.some((b) => b.id === 'heroArt');
}

// =====================================================================
// 7. 1면 앞표지 (CoverFrontPanel — 5종 컨셉 정밀 정렬 · 잘림 0%)
// =====================================================================
function CoverFrontPanel({ skin, data, modular, logoSrc, heroSrc, cakeSrc = '' }) {
  const theme = resolveSkinTheme(skin, modular);
  const orderCards = getWorshipOrderCards(data);
  const qrs = getActiveQrItems(data, modular);
  const dateLabel = `${String(data.dateStr || '').replace(/\.$/, '')} (주일)`;
  const birthdayChips = parseBirthdayChips(data.birthdays);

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
          <div className={`w-full rounded-[18px] px-4 ${isDenseFront ? 'py-2' : 'py-2.5'} flex flex-col justify-center items-center text-center border overflow-hidden`} style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-extrabold" style={{ background: `${theme.accent}18`, color: theme.accent }}>{data.sermonVerse || '오늘의 말씀'}</span>
              {data.preacher && <span className="text-[9.5px] font-bold" style={{ color: theme.subInk }}>{data.preacher}</span>}
            </div>
            <h1 className={`${isHalf ? 'text-[16px]' : isDenseFront ? 'text-[19.5px]' : 'text-[21px]'} font-black tracking-tight leading-[1.2] mt-1 break-keep line-clamp-2`} style={{ color: theme.ink }}>{data.sermonTitle}</h1>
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
                      <div className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0 shadow-2xs" style={{ color: theme.accent }}>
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
                    <div className="text-[8.5px] font-semibold leading-tight line-clamp-1 w-full" style={{ color: theme.subInk }}>{c.value}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'coverBirthday':
        return (
          <div className="w-full h-[58px] rounded-[16px] px-3 py-1.5 border flex items-center gap-2.5 overflow-hidden" style={{ background: theme.birthdayBg, borderColor: `${theme.secondary}66` }}>
            <BirthdayCakeVector accent={theme.accent} secondary={theme.secondary} compact imageSrc={cakeSrc} />
            <div className="min-w-0 flex-1">
              <div className="text-[9.5px] font-black leading-none" style={{ color: theme.accent }}>{data.month}월 생일을 축하해요!</div>
              <div className="flex items-center gap-1 mt-1 overflow-hidden">
                {birthdayChips.length > 0 ? (
                  birthdayChips.slice(0, 5).map((name, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-full bg-white text-[9px] font-black shadow-2xs shrink-0" style={{ color: theme.ink }}>{name}</span>
                  ))
                ) : (
                  <span className="text-[9.5px] font-bold truncate" style={{ color: theme.subInk }}>이달의 생일 친구를 축복해요</span>
                )}
              </div>
            </div>
          </div>
        );

      case 'qrHub':
      default: {
        const qrSize = isHalf ? 46 : isDenseFront ? 50 : qrs.length >= 5 ? 54 : qrs.length === 4 ? 58 : 62;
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
          {modular.volNumber && <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-black text-white" style={{ background: theme.accent }}>{modular.volNumber}</span>}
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
// 8. 4면 뒤표지 (CoverBackPanel — 여백·정렬 완벽 보정)
// =====================================================================
function CoverBackPanel({ skin, data, modular, cakeSrc = '' }) {
  const theme = resolveSkinTheme(skin, modular);
  const staff = getStaffPairs(data);
  const birthdayChips = parseBirthdayChips(data.birthdays);
  const rosterRows = Array.isArray(data.rosterRows) ? data.rosterRows.slice(0, 4) : [];

  const backBlocks = getEffectiveBlocks(skin, modular, 'back');
  const rows = packTetrisRows(backBlocks);
  const gapPx = modular.density === 'airy' ? 10 : modular.density === 'balanced' ? 8 : 7;
  const isStickerSkin = skin === 'pastelBento';

  const renderBackBlock = (blk, isHalf) => {
    switch (blk.id) {
      case 'birthday':
        return (
          <div className={`w-full h-full rounded-[18px] px-3.5 ${isStickerSkin ? 'pt-3.5 pb-2.5' : 'py-2.5'} border flex flex-col justify-between relative overflow-hidden`} style={{ background: theme.birthdayBg, borderColor: `${theme.secondary}70` }}>
            {isStickerSkin && <div className="absolute top-0 left-1/2 -translate-x-1/2"><MaskingTapeStrip color="#F4C44E" /></div>}
            <div className="flex items-center justify-between gap-1 shrink-0">
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white" style={{ background: theme.accent }}>{data.month}월 생일 축하해요</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>축복 파티</span>
            </div>
            <div className="flex-1 flex items-center gap-2.5 my-1 min-h-0">
              <BirthdayCakeVector accent={theme.accent} secondary={theme.secondary} compact={isHalf} imageSrc={cakeSrc} />
              <div className="flex-1 min-w-0">
                {birthdayChips.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {birthdayChips.map((nm, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-full bg-white text-[10px] font-black border shadow-2xs" style={{ color: theme.ink, borderColor: `${theme.accent}35` }}>{nm}</span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[10px] font-bold leading-snug" style={{ color: theme.subInk }}>{data.month}월에 태어난 귀한 친구들을 축복해요</div>
                )}
              </div>
            </div>
            <div className="text-[9px] font-bold leading-snug truncate shrink-0" style={{ color: theme.subInk }}>{data.birthdayBlessing || '하나님의 사랑을 듬뿍 받으며 건강하게 자라길 축복해요!'}</div>
          </div>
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
              <p className={`${isHalf ? 'text-[10.5px]' : 'text-[12px]'} font-black leading-[1.45] whitespace-pre-line break-keep line-clamp-4`} style={{ color: theme.ink }}>{data.verseText}</p>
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
                  <span className="w-3.5 h-3.5 rounded-full text-[8px] font-mono font-black flex items-center justify-center shrink-0 mt-0.5 text-white" style={{ background: i % 2 === 0 ? theme.accent : theme.mint }}>{i + 1}</span>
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
                <div className="text-[9.5px] font-semibold text-center py-2" style={{ color: theme.subInk }}>대표기도 {data.prayerPerson || '-'} · 헌금 {data.offeringKid || '-'}</div>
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
            <p className="text-[9.5px] font-medium leading-[1.52] whitespace-pre-line break-keep overflow-hidden" style={{ color: theme.ink }}>{modular.parentLetter}</p>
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
                <div key={d} className={`${isHalf ? 'w-6 h-6 text-[8.5px]' : 'w-7 h-7 text-[9px]'} rounded-full border-[1.5px] border-dashed flex items-center justify-center font-black bg-white mx-auto`} style={{ borderColor: theme.accent, color: theme.accent }}>{d}</div>
              ))}
            </div>
          </div>
        );

      case 'customMemo':
        return (
          <div className="w-full h-full rounded-[18px] px-3.5 py-2.5 border flex flex-col justify-start gap-1.5 overflow-hidden" style={{ background: theme.cardBg, borderColor: theme.border }}>
            <div className="text-[10px] font-black pb-1 border-b border-dashed shrink-0" style={{ color: theme.accent, borderColor: theme.border }}>{modular.customMemoTitle || '선생님 메모'}</div>
            <p className="text-[9.5px] font-medium leading-[1.48] whitespace-pre-line break-keep overflow-hidden" style={{ color: theme.ink }}>{modular.customMemoBody}</p>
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
              <div key={rIdx} className={isTwoCol ? 'grid grid-cols-2 min-h-0' : isSlimFullRow ? 'flex shrink-0 h-[58px]' : 'flex min-h-0'} style={isSlimFullRow ? { gap: `${gapPx}px` } : { flex: `${weight} 1 0%`, gap: `${gapPx}px` }}>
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
              <span key={idx} className="text-[9.5px] font-semibold"><span className="opacity-70 mr-1">{st.role}</span>{st.name}</span>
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
// 9. 원어키즈 4종 내장 워크시트 (선택 사용)
// =====================================================================
function PremiumActivityWorksheet({ data, modular, coloringSrc, theme }) {
  const actTheme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : actTheme.words).slice(0, 4);
  const seed = Number(modular.activitySeed) || 2026;
  const showAns = Boolean(modular.showAnswerKey);

  if (modular.modularActivityMode === 'kidsColoring') {
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10px] font-bold leading-snug" style={{ color: theme.subInk }}>
          오늘 배운 <b style={{ color: theme.accent }}>"{data.sermonTitle}"</b> 그림을 크레파스로 예쁘게 색칠해 보세요.
        </div>
        <div className="flex-1 rounded-xl border-2 border-dashed bg-white overflow-hidden flex items-center justify-center p-2 min-h-0" style={{ borderColor: `${theme.accent}55` }}>
          {coloringSrc ? (
            <img src={coloringSrc} alt="색칠 도안" className="w-full h-full object-contain block" />
          ) : (
            <div className="text-[11px] font-bold text-slate-400">좌측 [모듈] → [색칠 도안 무료 생성]을 눌러 도안을 채워보세요</div>
          )}
        </div>
      </div>
    );
  }

  if (modular.modularActivityMode === 'kidsWordMatch') {
    const rightItems = seededShuffle(words.map((w, i) => ({ ...w, origIdx: i })), seed + 17);
    const ansColors = ['#E11D48', '#2563EB', '#059669', '#D97706'];
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10px] font-bold" style={{ color: theme.subInk }}>왼쪽 <b style={{ color: theme.accent }}>성경 원어</b>와 오른쪽 <b>한글 뜻</b>을 연필로 이어 보세요.</div>
        <div className="flex-1 relative rounded-xl border bg-white p-3 flex flex-col justify-between min-h-0" style={{ borderColor: theme.border }}>
          {showAns && (
            <svg viewBox="0 0 400 300" className="absolute inset-0 w-full h-full pointer-events-none">
              {words.map((_, leftIdx) => {
                const rightPos = rightItems.findIndex((r) => r.origIdx === leftIdx);
                return <line key={leftIdx} x1="172" y1={38 + leftIdx * 72} x2="228" y2={38 + rightPos * 72} stroke={ansColors[leftIdx % 4]} strokeWidth="3" strokeDasharray="5 3" />;
              })}
            </svg>
          )}
          {words.map((lw, idx) => {
            const rw = rightItems[idx];
            return (
              <div key={idx} className="grid grid-cols-12 items-center gap-2 relative z-10">
                <div className="col-span-5 px-2.5 py-2 rounded-xl border flex items-center justify-between" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
                  <div>
                    <div className="text-[17px] font-black leading-none" style={{ color: theme.accent }}>{lw.orig || lw.word}</div>
                    <div className="text-[9px] font-bold mt-0.5" style={{ color: theme.subInk }}>[{lw.sound}] · {lw.lang}</div>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full border-2 bg-white" style={{ borderColor: theme.accent }} />
                </div>
                <div className="col-span-2" />
                <div className="col-span-5 px-2.5 py-2 rounded-xl border bg-white flex items-center gap-2" style={{ borderColor: theme.border }}>
                  <span className="w-2.5 h-2.5 rounded-full border-2 bg-white shrink-0" style={{ borderColor: theme.secondary }} />
                  <div className="text-[11px] font-black break-keep" style={{ color: theme.ink }}>{rw.kor}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (modular.modularActivityMode === 'kidsPictographLab') {
    const recipe = KIDS_PICTOGRAPH_RECIPES[seed % KIDS_PICTOGRAPH_RECIPES.length];
    return (
      <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
        <div className="text-[10px] font-bold" style={{ color: theme.subInk }}>고대 히브리어 그림문자 카드를 합치면 <b style={{ color: theme.accent }}>성경 보물 단어</b>가 완성돼요!</div>
        <div className="flex-1 rounded-xl border bg-white p-3 flex flex-col justify-between min-h-0" style={{ borderColor: theme.border }}>
          <div className="grid grid-cols-3 gap-2">
            {recipe.letters.map((lt, idx) => (
              <div key={idx} className="rounded-xl border p-2 text-center" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
                <div className="text-[28px] font-black leading-none" style={{ color: theme.accent }}>{lt.ch}</div>
                <div className="text-[10.5px] font-black mt-1.5" style={{ color: theme.ink }}>{lt.name}</div>
                <div className="text-[9px] font-bold" style={{ color: theme.subInk }}>{lt.symbol}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border-2 border-dashed p-3 text-center" style={{ borderColor: theme.accent, background: theme.cardAccentBg }}>
            <div className="text-[9.5px] font-extrabold mb-1" style={{ color: theme.subInk }}>그림문자를 합쳐서 빈칸에 써 보세요</div>
            {showAns ? (
              <div>
                <div className="text-[24px] font-black leading-tight" style={{ color: theme.accent }}>{recipe.word}</div>
                <div className="text-[12px] font-black" style={{ color: theme.ink }}>[{recipe.sound}] — {recipe.kor}</div>
              </div>
            ) : (
              <div className="h-11 flex items-center justify-center gap-2.5">
                <div className="w-20 h-9 rounded-lg border-2 border-dashed bg-white" style={{ borderColor: theme.border }} />
                <div className="w-32 h-9 rounded-lg border-2 border-dashed bg-white flex items-center justify-center text-[9.5px] font-bold" style={{ borderColor: theme.border, color: theme.subInk }}>뜻 적어보기</div>
              </div>
            )}
          </div>
          <div className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold leading-snug" style={{ background: theme.birthdayBg, color: theme.ink }}>{recipe.story}</div>
        </div>
      </div>
    );
  }

  // 심플 주제 미로 (solution & top/right/bottom/left 정확 매핑)
  const cols = 7;
  const rowsCount = 5;
  const { grid, solution = [] } = buildCleanMaze(cols, rowsCount, seed);
  const cellW = 48;
  const pad = 16;
  const svgW = cols * cellW + pad * 2;
  const svgH = rowsCount * cellW + pad * 2;
  const pathPoints = solution.map(([r, c]) => `${pad + c * cellW + cellW / 2},${pad + r * cellW + cellW / 2}`).join(' ');

  return (
    <div className="flex-1 flex flex-col justify-between gap-1.5 min-h-0">
      <div className="text-[10px] font-bold" style={{ color: theme.subInk }}>
        <b style={{ color: theme.accent }}>[{actTheme.mazeStart}]</b>에서 출발해 <b style={{ color: theme.mint }}>[{actTheme.mazeGoal}]</b>까지 길을 찾아 보세요.
      </div>
      <div className="flex-1 rounded-xl border bg-white p-2 flex items-center justify-center min-h-0" style={{ borderColor: theme.border }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full max-h-[290px]">
          {showAns && <polyline points={pathPoints} fill="none" stroke={theme.accent} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.38" />}
          {grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const x = pad + c * cellW;
              const y = pad + r * cellW;
              return (
                <g key={`${r}_${c}`}>
                  {cell.top && <line x1={x} y1={y} x2={x + cellW} y2={y} stroke={theme.ink} strokeWidth="3.2" strokeLinecap="round" />}
                  {cell.right && <line x1={x + cellW} y1={y} x2={x + cellW} y2={y + cellW} stroke={theme.ink} strokeWidth="3.2" strokeLinecap="round" />}
                  {cell.bottom && <line x1={x} y1={y + cellW} x2={x + cellW} y2={y + cellW} stroke={theme.ink} strokeWidth="3.2" strokeLinecap="round" />}
                  {cell.left && <line x1={x} y1={y} x2={x} y2={y + cellW} stroke={theme.ink} strokeWidth="3.2" strokeLinecap="round" />}
                </g>
              );
            })
          )}
          <rect x={pad + 4} y={pad + 4} width={cellW - 8} height={cellW - 8} rx="9" fill={theme.accent} />
          <text x={pad + cellW / 2} y={pad + cellW / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">출발</text>
          <rect x={pad + (cols - 1) * cellW + 4} y={pad + (rowsCount - 1) * cellW + 4} width={cellW - 8} height={cellW - 8} rx="9" fill={theme.mint} />
          <text x={pad + (cols - 1) * cellW + cellW / 2} y={pad + (rowsCount - 1) * cellW + cellW / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">도착</text>
        </svg>
      </div>
    </div>
  );
}

// =====================================================================
// 10. 2·3면 속면 풀-테트리스 캔버스 (InnerWorkbookSpread — 원본 순서 + 15종 활동지 + 찬양·암송 QR 완벽 연동!)
// =====================================================================
function InnerWorkbookSpread({ skin, data, modular, coloringSrc, activitySlot }) {
  const theme = resolveSkinTheme(skin, modular);
  const actTheme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : actTheme.words).slice(0, 4);
  const fx = data.fixed || {};
  const ol = fx.orderLabels || {};

  const leftBlocks = getEffectiveBlocks(skin, modular, 'innerLeft');
  const rightBlocks = getEffectiveBlocks(skin, modular, 'innerRight');
  const leftRows = packTetrisRows(leftBlocks);
  const rightRows = packTetrisRows(rightBlocks);
  const gapPx = modular.density === 'airy' ? 10 : 7;

  const part1FullRows = [
    { label: ol.praise || '찬양과 경배', mid: '', who: data.praiseLeader || '찬양 선생님' },
    { label: ol.call || '예배선언', mid: data.callToWorship || '요한복음 4장 24절', who: data.callToWorshipWho || '다 같이' },
    { label: ol.worship || '예배해요', mid: '', who: ol.together || '다 같이' },
    { label: ol.creed || '신앙을 고백해요', mid: ol.creedMid || '사도신경', who: ol.together || '다 같이' },
    { label: ol.themeSong || '찬송을 드려요', mid: data.themeSongTitle || '주제 찬양', who: ol.together || '다 같이' },
    { label: ol.prayer || '기도를 드려요', mid: '', who: data.prayerPerson || '담당 교사' },
    { label: ol.sermon || '오늘의 말씀', mid: data.sermonVerse || '', who: data.preacher || '전도사님', bold: true },
    { label: ol.title || '제목', mid: data.sermonTitle || '', who: '', bold: true },
    { label: ol.offering || '헌금을 드려요', mid: '', who: data.offeringKid || '헌금 어린이' },
    { label: ol.lordsPrayer || '주기도문', mid: '', who: ol.together || '다 같이' }
  ];

  const part2FullRows = [
    { label: ol.motto || '표어를 외쳐요', mid: '', who: ol.mottoWho || '큰 소리로' },
    { label: `${data.month}월 암송 챈트`, mid: data.chantVerse || '', who: data.part2Teacher || '선생님' },
    { label: ol.notice || '알려 드려요', mid: '', who: data.part2Teacher || '선생님' }
  ];

  const stampBgColors = [theme.cardAccentBg, theme.birthdayBg, theme.cardAltBg, '#F2EEFF', '#EBF7F4', '#FFF2E8', '#FEF3C7'];

  const renderInnerLeftBlock = (blk) => {
    switch (blk.id) {
      case 'fullWorshipOrder': {
        const dense = leftRows.length >= 3;
        return (
          <section className="w-full h-full rounded-[18px] px-3.5 py-2.5 bg-white border flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between pb-1 mb-1 border-b-2 shrink-0" style={{ borderColor: theme.accent }}>
              <span className="text-[11.5px] font-black" style={{ color: theme.accent }}>{fx.part1Header || '<1부 순서>'} · 주일 예배</span>
              <span className="text-[9.5px] font-bold" style={{ color: theme.subInk }}>사회 · {data.worshipPresider || '부감 선생님'}</span>
            </div>
            <div className={`flex-1 flex flex-col justify-between ${dense ? 'text-[8.8px]' : 'text-[9.8px]'} divide-y min-h-0`} style={{ borderColor: `${theme.border}88` }}>
              {part1FullRows.map((r, i) => (
                <div key={i} className="flex-1 grid grid-cols-12 items-center gap-1 min-h-0">
                  <span className="col-span-4 font-black truncate" style={{ color: theme.ink }}>{r.label}</span>
                  <span className={`col-span-5 truncate text-center ${r.bold ? 'font-black' : 'font-semibold'}`} style={{ color: r.bold ? theme.accent : theme.subInk }}>{r.mid || '· · · · · · · ·'}</span>
                  <span className="col-span-3 font-bold text-right truncate" style={{ color: theme.ink }}>{r.who}</span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 pt-1 border-t-2 shrink-0" style={{ borderColor: theme.border }}>
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-[10px] font-black" style={{ color: theme.mint }}>{fx.part2Header || '<2부 순서>'}</span>
                <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>공과 · 암송 · 알림</span>
              </div>
              <div className={`space-y-0.5 ${dense ? 'text-[8.5px]' : 'text-[9.3px]'}`}>
                {part2FullRows.map((r, i) => (
                  <div key={i} className="grid grid-cols-12 items-center gap-1">
                    <span className="col-span-4 font-black truncate" style={{ color: theme.ink }}>{r.label}</span>
                    <span className="col-span-5 font-semibold text-center truncate" style={{ color: theme.subInk }}>{r.mid || '· · · · · · · ·'}</span>
                    <span className="col-span-3 font-bold text-right truncate" style={{ color: theme.ink }}>{r.who}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'homeFaithCheck':
        return (
          <section className="w-full h-full rounded-[18px] px-3.5 py-2.5 bg-white border flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white" style={{ background: theme.accent }}>말씀과 행함! 가정신앙교육</span>
                <div className="text-[8.8px] font-semibold mt-1 truncate" style={{ color: theme.subInk }}>
                  하루 한 번 "{data.month}월 주제 찬양 · 암송 말씀 · 성경읽기" 실천 후 색칠해요!
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black shrink-0" style={{ background: theme.birthdayBg, color: theme.accent }}>+5 달란트</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center my-1">
              {['주일', '월', '화', '수', '목', '금', '토'].map((day, idx) => (
                <div key={day} className="flex flex-col items-center gap-0.5">
                  <span className="text-[8.5px] font-black" style={{ color: idx === 0 ? theme.accent : theme.subInk }}>{day}</span>
                  <div className="w-9 h-9 rounded-xl border-[1.5px] border-dashed flex items-center justify-center" style={{ borderColor: theme.accent, background: stampBgColors[idx % stampBgColors.length] }}>
                    <Heart className="w-4 h-4" style={{ color: `${theme.accent}99` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-1 border-t flex items-center justify-between text-[8.8px] font-bold shrink-0" style={{ borderColor: theme.border, color: theme.subInk }}>
              <span>어린이 이름: _________________</span>
              <span>부모님 확인: ____________ (인)</span>
            </div>
          </section>
        );

      case 'originalWords':
        return (
          <section className="w-full h-full rounded-[18px] px-3.5 py-2.5 bg-white border flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between mb-1 shrink-0">
              <span className="text-[10.5px] font-black" style={{ color: theme.accent }}>오늘의 보물 원어 단어</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>히브리어 · 헬라어</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0">
              {words.map((w, idx) => (
                <div key={idx} className="rounded-xl px-2.5 py-1.5 border flex flex-col justify-center" style={{ background: stampBgColors[idx % stampBgColors.length], borderColor: theme.border }}>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-[15px] font-black leading-none" style={{ color: theme.accent }}>{w.orig || w.word}</span>
                    <span className="text-[8px] font-bold" style={{ color: theme.subInk }}>{w.lang}</span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-[9.5px] font-black truncate" style={{ color: theme.ink }}>{w.kor}</span>
                    <span className="text-[8.5px] font-bold shrink-0" style={{ color: theme.subInk }}>[{w.sound}]</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'oneLineTrace':
        return (
          <section className="w-full h-full rounded-[18px] px-3.5 py-2 bg-white border flex flex-col justify-center gap-1 overflow-hidden" style={{ borderColor: theme.border }}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black" style={{ color: theme.accent }}>오늘의 말씀 한 줄 따라쓰기</span>
              <span className="text-[8.5px] font-bold" style={{ color: theme.subInk }}>{data.sermonVerse}</span>
            </div>
            <div className="rounded-xl px-3 py-1.5 border-2 border-dashed text-center" style={{ borderColor: `${theme.accent}45`, background: theme.pageBg }}>
              <div className="text-[12.5px] font-black tracking-wide opacity-30 select-none truncate" style={{ color: theme.ink }}>{data.sermonTitle}</div>
            </div>
          </section>
        );

      case 'customMemo':
      default:
        return (
          <section className="w-full h-full rounded-[18px] px-3.5 py-2 bg-white border flex flex-col justify-start gap-1 overflow-hidden" style={{ borderColor: theme.border }}>
            <span className="text-[10px] font-black" style={{ color: theme.accent }}>{modular.customMemoTitle || '선생님 메모'}</span>
            <p className="text-[9.5px] font-medium leading-snug whitespace-pre-line break-keep" style={{ color: theme.ink }}>{modular.customMemoBody}</p>
          </section>
        );
    }
  };

  const useStudioActivity = (!modular.modularActivityMode || modular.modularActivityMode === 'studioSync') && Boolean(activitySlot);

  const renderInnerRightBlock = (blk) => {
    switch (blk.id) {
      case 'activitySheet':
        return (
          <section className="w-full h-full rounded-[18px] p-2.5 bg-white border flex flex-col overflow-hidden" style={{ borderColor: theme.border }}>
            {useStudioActivity ? (
              <div className="flex-1 w-full min-h-0 flex items-center justify-center overflow-hidden">
                <div className="w-[465px] h-[416px] flex items-center justify-center origin-center" style={{ transform: rightRows.length >= 2 ? 'scale(0.955)' : 'scale(1)' }}>
                  {activitySlot}
                </div>
              </div>
            ) : (
              <PremiumActivityWorksheet data={data} modular={modular} coloringSrc={coloringSrc} theme={theme} />
            )}
          </section>
        );

      case 'songAndVerseQr':
        return (
          <section className="w-full h-[186px] rounded-[18px] border overflow-hidden grid grid-cols-2 bg-white" style={{ borderColor: theme.border }}>
            {/* 좌: 이달의 주제 찬양 + QR */}
            <div className="p-2.5 border-r flex flex-col justify-between overflow-hidden" style={{ borderColor: theme.border, background: theme.cardAltBg }}>
              <div className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white text-center shrink-0" style={{ background: theme.mint }}>
                {data.month}월 주제 찬양
              </div>
              <div className="flex-1 flex items-center gap-2 mt-1.5 min-h-0">
                <div className="flex-1 min-w-0 text-center overflow-hidden">
                  <div className="text-[8.3px] font-bold leading-[1.34] whitespace-pre-line line-clamp-8" style={{ color: theme.ink }}>{data.songLyrics}</div>
                  {data.songFooter && <div className="text-[8.8px] font-black mt-1 truncate" style={{ color: theme.accent }}>{data.songFooter}</div>}
                </div>
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-1 rounded-lg bg-white border" style={{ borderColor: theme.border }}>
                    <RealScannableQr value={data.songQrUrl} size={50} fgColor={theme.ink} />
                  </div>
                  <span className="text-[8px] font-extrabold mt-0.5" style={{ color: theme.subInk }}>찬양 듣기</span>
                </div>
              </div>
            </div>

            {/* 우: 이달의 암송 말씀 + QR */}
            <div className="p-2.5 flex flex-col justify-between overflow-hidden" style={{ background: theme.cardAccentBg }}>
              <div className="px-2 py-0.5 rounded-full text-[9.5px] font-black text-white text-center shrink-0" style={{ background: theme.accent }}>
                {data.month}월 암송 말씀
              </div>
              <div className="flex-1 flex items-center gap-2 mt-1.5 min-h-0">
                <div className="flex-1 min-w-0 text-center overflow-hidden">
                  <div className="text-[9.5px] font-black leading-[1.44] whitespace-pre-line break-keep line-clamp-6" style={{ color: theme.ink }}>{data.verseText}</div>
                  <div className="text-[9px] font-black mt-1.5 truncate" style={{ color: theme.accent }}>{data.verseRef || data.chantVerse}</div>
                </div>
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-1 rounded-lg bg-white border" style={{ borderColor: theme.border }}>
                    <RealScannableQr value={data.verseQrUrl} size={50} fgColor={theme.ink} />
                  </div>
                  <span className="text-[8px] font-extrabold mt-0.5" style={{ color: theme.subInk }}>챈트 듣기</span>
                </div>
              </div>
            </div>
          </section>
        );

      case 'homeQuestionInner':
      default:
        return (
          <section className="w-full rounded-[16px] px-3.5 py-2 border flex flex-col justify-start gap-1" style={{ background: theme.cardAltBg, borderColor: theme.border }}>
            <span className="text-[9.5px] font-black" style={{ color: theme.accent }}>가정 대화 · 잠자리 기도</span>
            <div className="text-[9.5px] font-black truncate" style={{ color: theme.ink }}>질문 · {modular.familyQuestion}</div>
            <div className="text-[9px] font-semibold truncate" style={{ color: theme.subInk }}>기도 · {modular.homePrayer}</div>
          </section>
        );
    }
  };

  return (
    <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden box-border">
      {/* 좌측 2면: 하나님께 예배해요! (풀 테트리스 조립) */}
      <div className="w-[512px] h-[724px] px-4 py-3.5 flex flex-col border-r border-dashed overflow-hidden" style={{ ...getPaperPatternStyle(theme.pattern, theme.pageBg, theme.border), borderColor: theme.border, gap: `${gapPx}px` }}>
        <div className="rounded-2xl px-4 py-2 text-white flex items-center justify-between shrink-0" style={{ background: theme.accent }}>
          <span className="text-[13.5px] font-black tracking-tight">{fx.innerLeftBanner || '하나님께 예배해요!'}</span>
          <span className="text-[9.5px] font-mono font-bold opacity-90">{data.dateStr}</span>
        </div>

        <div className="flex-1 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
          {leftRows.map((row, rIdx) => {
            const isTwoCol = row.length === 2;
            const isFixedSlim = !isTwoCol && row[0]?.id === 'oneLineTrace';
            const isFaithRow = !isTwoCol && row[0]?.id === 'homeFaithCheck';
            const weight = getRowFlexWeight(row);
            return (
              <div
                key={rIdx}
                className={isTwoCol ? 'grid grid-cols-2 min-h-0' : isFixedSlim ? 'flex shrink-0 h-[66px]' : isFaithRow ? 'flex shrink-0 h-[142px]' : 'flex min-h-0'}
                style={isFixedSlim || isFaithRow ? { gap: `${gapPx}px` } : { flex: `${weight} 1 0%`, gap: `${gapPx}px` }}
              >
                {row.map((blk) => (
                  <div key={blk.id} className="w-full h-full min-h-0 min-w-0 overflow-hidden">{renderInnerLeftBlock(blk)}</div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* 우측 3면: 가정에서 함께 해봐요! (15종 활동지 + 찬양·암송 QR 풀 테트리스 조립) */}
      <div className="w-[512px] h-[724px] px-4 py-3.5 flex flex-col overflow-hidden" style={{ ...getPaperPatternStyle(theme.pattern, theme.pageBg, theme.border), gap: `${gapPx}px` }}>
        <div className="rounded-2xl px-4 py-2 text-white flex items-center justify-between shrink-0" style={{ background: theme.mint }}>
          <span className="text-[13.5px] font-black tracking-tight">가정에서 함께 해봐요!</span>
          <span className="text-[9.5px] font-bold opacity-95">{data.fixed?.churchName || '해성교회'} 유치부</span>
        </div>

        <div className="flex-1 flex flex-col min-h-0" style={{ gap: `${gapPx}px` }}>
          {rightRows.map((row, rIdx) => {
            const isTwoCol = row.length === 2;
            const isActivityRow = row.some((b) => b.id === 'activitySheet');
            return (
              <div key={rIdx} className={`${isTwoCol ? 'grid grid-cols-2' : 'flex'} ${isActivityRow ? 'flex-1 min-h-0' : 'shrink-0'}`} style={{ gap: `${gapPx}px` }}>
                {row.map((blk) => (
                  <div key={blk.id} className={`w-full ${isActivityRow ? 'h-full min-h-0' : ''} min-w-0 overflow-hidden`}>{renderInnerRightBlock(blk)}</div>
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
// 11. 외부 Export: ModularBulletinPage
// =====================================================================
export function ModularBulletinPage({ side = 'front', data, modular, logoSrc, activitySlot = null }) {
  const skin = modular.skin === 'original' ? 'storybook' : modular.skin;
  const isTwoUp = modular.printLayout === 'twoUp';
  const [heroSrc, setHeroSrc] = useState('');
  const [coloringSrc, setColoringSrc] = useState('');
  const [cakeSrc, setCakeSrc] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([loadArtFromDb('hero_art'), loadArtFromDb('coloring_art'), loadArtFromDb('birthday_cake_art')]).then(
      ([h, c, bk]) => {
        if (!alive) return;
        setHeroSrc(h || '');
        setColoringSrc(c || '');
        setCakeSrc(bk || '');
      }
    );
    return () => { alive = false; };
  }, [modular.artRevision]);

  if (isTwoUp) {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-300 overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} />
          )}
        </div>
        <div className="overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} />
          )}
        </div>
      </div>
    );
  }

  if (side === 'front') {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-200 overflow-hidden">
          <CoverBackPanel skin={skin} data={data} modular={modular} cakeSrc={cakeSrc} />
        </div>
        <div className="overflow-hidden">
          <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} cakeSrc={cakeSrc} />
        </div>
      </div>
    );
  }

  return <InnerWorkbookSpread skin={skin} data={data} modular={modular} coloringSrc={coloringSrc} activitySlot={activitySlot} />;
}

// =====================================================================
// 12. 4면 전체 테트리스 블록 조립기 + 무키 무료 작화 + 디자인 튜닝 컨트롤 패널
// =====================================================================
const TETRIS_FACE_TABS = [
  { id: 'front', label: '1면 앞표지', key: 'frontBlocks' },
  { id: 'back', label: '4면 뒤표지', key: 'backBlocks' },
  { id: 'innerLeft', label: '2면 속면(좌)', key: 'innerLeftBlocks' },
  { id: 'innerRight', label: '3면 속면(우)', key: 'innerRightBlocks' }
];

export function ModularStudioControlPanel({ data, modular, setModular, geminiApiKey, onToast }) {
  const [genTarget, setGenTarget] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [heroThumb, setHeroThumb] = useState('');
  const [colorThumb, setColorThumb] = useState('');
  const [cakeThumb, setCakeThumb] = useState('');
  const [tetrisSide, setTetrisSide] = useState('innerLeft');
  const [dragIdx, setDragIdx] = useState(null);
  const heroInputRef = useRef(null);
  const colorInputRef = useRef(null);
  const cakeInputRef = useRef(null);

  useEffect(() => {
    Promise.all([loadArtFromDb('hero_art'), loadArtFromDb('coloring_art'), loadArtFromDb('birthday_cake_art')]).then(
      ([h, c, bk]) => {
        setHeroThumb(h || '');
        setColorThumb(c || '');
        setCakeThumb(bk || '');
      }
    );
  }, [modular.artRevision]);

  const updateModular = (patch) => setModular((prev) => ({ ...prev, ...patch }));
  const bumpArtRev = () => setModular((prev) => ({ ...prev, artRevision: (prev.artRevision || 0) + 1 }));

  const currentPrompts = useMemo(() => {
    const th = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
    return modular.artPrompts || buildArtPromptsForTheme(data.sermonTitle, data.sermonVerse, th);
  }, [modular.artPrompts, modular.themeKey, data.sermonTitle, data.sermonVerse]);

  const activeSkinKey = modular.skin === 'original' ? 'storybook' : modular.skin;
  const activeBlockList = useMemo(
    () => getEffectiveBlocks(activeSkinKey, modular, tetrisSide),
    [activeSkinKey, modular, tetrisSide]
  );
  const minimapRows = useMemo(() => packTetrisRows(activeBlockList), [activeBlockList]);

  const mutateBlockList = (updater) => {
    const patch = { tetrisCustom: true };
    TETRIS_FACE_TABS.forEach((ft) => {
      const cur = getEffectiveBlocks(activeSkinKey, modular, ft.id).map((b) => ({ ...b }));
      patch[ft.key] = ft.id === tetrisSide ? updater(cur) : cur;
    });
    updateModular(patch);
  };

  const handleToggleBlock = (id) => mutateBlockList((list) => list.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b)));
  const handleToggleSpan = (id) => mutateBlockList((list) => list.map((b) => (b.id === id ? { ...b, span: b.span === 1 ? 2 : 1 } : b)));
  const handleCycleSize = (id) => mutateBlockList((list) => list.map((b) => (b.id === id ? { ...b, size: b.size === 'S' ? 'M' : b.size === 'M' ? 'L' : 'S' } : b)));
  const handleMoveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= activeBlockList.length) return;
    mutateBlockList((list) => {
      [list[idx], list[target]] = [list[target], list[idx]];
      return list;
    });
  };
  const handleDropBlock = (dropIdx) => {
    if (dragIdx === null || dragIdx === dropIdx) return;
    mutateBlockList((list) => {
      const [moved] = list.splice(dragIdx, 1);
      list.splice(dropIdx, 0, moved);
      return list;
    });
    setDragIdx(null);
  };

  const handleApplyRecipe = (recipe) => {
    updateModular({
      skin: modular.skin === 'original' ? 'storybook' : modular.skin,
      tetrisCustom: true,
      frontBlocks: recipe.front.map((b) => ({ ...b })),
      backBlocks: recipe.back.map((b) => ({ ...b })),
      innerLeftBlocks: recipe.innerLeft.map((b) => ({ ...b })),
      innerRightBlocks: recipe.innerRight.map((b) => ({ ...b }))
    });
    onToast(`[${recipe.label}] 4면 전체 테트리스 배치 적용 완료`);
  };

  const handleUploadArt = (slot, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await saveArtToDb(slot, String(reader.result || ''));
      bumpArtRev();
      onToast(
        slot === 'hero_art'
          ? '고화질 메인 일러스트 적용 완료'
          : slot === 'birthday_cake_art'
          ? '고화질 생일 케이크 일러스트 적용 완료'
          : '고화질 색칠 도안 적용 완료'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateSmartArt = async (slot) => {
    const cakePrompt =
      "Adorable Korean children's storybook watercolor and soft 3D clay pastel birthday cake with whipped cream, fresh red strawberries, three glowing golden candles on a ceramic stand, pure white background, editorial picture book style, no text, no letters.";
    const styleKey = slot === 'coloring_art' ? 'coloring' : modular.skin === 'magazine' ? 'magazine' : 'storybook';
    const promptText = slot === 'birthday_cake_art' ? cakePrompt : currentPrompts[styleKey];
    setGenTarget(slot);
    try {
      const { dataUrl, mode } = await generateArtworkSmart(geminiApiKey, promptText, slot, modular.themeKey);
      await saveArtToDb(slot, dataUrl);
      if (slot === 'coloring_art') updateModular({ modularActivityMode: 'kidsColoring' });
      bumpArtRev();
      onToast(
        mode === 'ai'
          ? 'AI 고화질 일러스트 생성 완료!'
          : 'API 키 없이 내장 무료 그림책 엔진으로 즉시 생성했습니다!'
      );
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

  const inputCls = 'w-full px-2.5 py-1.5 rounded-lg text-[12px] bg-white border border-slate-200 text-slate-800 outline-none focus:border-slate-900';
  const labelCls = 'block text-[10.5px] font-bold text-slate-500 mb-1';

  return (
    <div className="space-y-3">
      {/* 1. 6종 스킨 */}
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900">
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>유치부 트렌디 스킨 (6종)</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">A4 양면 300DPI</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {JUBO_SKIN_LIST.map((sk) => {
            const active = modular.skin === sk.id;
            return (
              <button key={sk.id} type="button" onClick={() => updateModular({ skin: sk.id, tetrisCustom: false })} className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${active ? 'bg-white border-slate-900 ring-1 ring-slate-900' : 'bg-white/80 border-slate-200 hover:bg-white'}`}>
                <div className="flex items-center justify-between">
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black" style={{ background: sk.badgeBg, color: sk.accent }}>{sk.code}</span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 text-slate-900" />}
                </div>
                <div className="text-[11.5px] font-black text-slate-900 mt-1">{sk.name}</div>
                <div className="text-[9.5px] text-slate-500 mt-0.5 line-clamp-2 leading-snug">{sk.desc}</div>
              </button>
            );
          })}
        </div>

        {modular.skin !== 'original' && (
          <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-600">인쇄 판형</span>
            <div className="inline-flex rounded-lg bg-slate-200/75 p-0.5">
              {[
                { id: 'spread', label: 'A4 양면 펼침' },
                { id: 'twoUp', label: 'A4 2부 절약' }
              ].map((pl) => (
                <button key={pl.id} type="button" onClick={() => updateModular({ printLayout: pl.id })} className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer ${modular.printLayout === pl.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'}`}>
                  {pl.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. 4면 풀-테트리스 모듈 조립기 (1면 · 4면 · 2면 · 3면 전부 자유 편집!) */}
      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900">
            <Columns className="w-3.5 h-3.5 text-emerald-700" />
            <span>4면 전체 테트리스 모듈 조립기</span>
          </div>
          {modular.tetrisCustom && (
            <button type="button" onClick={() => { updateModular({ tetrisCustom: false }); onToast('스킨 기본 배치로 복원되었습니다.'); }} className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer">
              기본 복원
            </button>
          )}
        </div>

        {/* 4개 면 선택 탭 */}
        <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-slate-100">
          {TETRIS_FACE_TABS.map((s) => (
            <button key={s.id} type="button" onClick={() => setTetrisSide(s.id)} className={`py-1 rounded-md text-[10px] font-bold cursor-pointer truncate ${tetrisSide === s.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'}`}>
              {s.label}
            </button>
          ))}
        </div>

        {/* 1클릭 4면 추천 레시피 */}
        <div className="grid grid-cols-2 gap-1">
          {TETRIS_RECIPES.map((rc) => (
            <button key={rc.id} type="button" onClick={() => handleApplyRecipe(rc)} className="px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left cursor-pointer">
              <div className="text-[10.5px] font-black text-slate-800">{rc.label}</div>
              <div className="text-[9px] text-slate-500 truncate">{rc.desc}</div>
            </button>
          ))}
        </div>

        {/* 실시간 테트리스 미니맵 */}
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-500">
            <span>{TETRIS_FACE_TABS.find((t) => t.id === tetrisSide)?.label} 실시간 배치도</span>
            <span>체크 · 1칸/2칸 · S/M/L · 드래그</span>
          </div>
          <div className="space-y-1">
            {minimapRows.map((row, idx) => (
              <div key={idx} className={row.length === 2 ? 'grid grid-cols-2 gap-1' : 'flex'}>
                {row.map((b) => (
                  <div key={b.id} className="w-full px-2 py-1 rounded-md bg-white border border-slate-300/80 text-[9.5px] font-extrabold text-slate-700 flex items-center justify-between">
                    <span className="truncate">{b.label}</span>
                    <span className="font-mono text-[8.5px] text-slate-400 shrink-0 ml-1">{b.span}칸·{b.size}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* 개별 블록 조절 */}
        <div className="space-y-1">
          {activeBlockList.map((blk, idx, arr) => (
            <div key={blk.id} draggable onDragStart={() => setDragIdx(idx)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleDropBlock(idx)} className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-1.5 ${blk.enabled ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                <GripVertical className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0" />
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 cursor-pointer min-w-0">
                  <input type="checkbox" checked={blk.enabled} onChange={() => handleToggleBlock(blk.id)} className="rounded accent-slate-900 shrink-0" />
                  <span className="truncate">{blk.label}</span>
                </label>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => handleToggleSpan(blk.id)} className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-black border cursor-pointer ${blk.span === 1 ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                  {blk.span === 1 ? '1칸' : '2칸'}
                </button>
                <button type="button" onClick={() => handleCycleSize(blk.id)} className="w-6 py-0.5 rounded text-[9.5px] font-mono font-black bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
                  {blk.size || 'M'}
                </button>
                <button type="button" disabled={idx === 0} onClick={() => handleMoveBlock(idx, -1)} className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-25 cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
                <button type="button" disabled={idx === arr.length - 1} onClick={() => handleMoveBlock(idx, 1)} className="p-0.5 rounded hover:bg-slate-100 disabled:opacity-25 cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. 속면 3면 활동지 소스 선택 (15종 활동지 탭 자동연동 vs 원어키즈 4종) */}
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-black text-slate-900">속면 3면 활동지 연결 모드</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => updateModular({ activitySeed: Math.floor(Math.random() * 9000) + 1000 })} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-600 flex items-center gap-1 cursor-pointer"><Dices className="w-3 h-3" /> 섞기</button>
            <button type="button" onClick={() => updateModular({ showAnswerKey: !modular.showAnswerKey })} className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${modular.showAnswerKey ? 'bg-rose-50 border-rose-300 text-rose-600' : 'bg-white border-slate-200 text-slate-600'}`}><Eye className="w-3 h-3" /> 정답</button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1">
          {MODULAR_ACTIVITY_MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => updateModular({ modularActivityMode: m.id })} className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between cursor-pointer ${(modular.modularActivityMode || 'studioSync') === m.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}>
              <span className="text-[11px] font-bold truncate">{m.label}</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${(modular.modularActivityMode || 'studioSync') === m.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{m.badge}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 4. 디자인 미세 튜닝 */}
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900"><Sliders className="w-3.5 h-3.5" /><span>디자인 직접 튜닝</span></div>
          <label className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-600 cursor-pointer">
            <input type="checkbox" checked={modular.showGarland !== false} onChange={(e) => updateModular({ showGarland: e.target.checked })} className="rounded accent-slate-900" />
            상단 가랜드
          </label>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {COLOR_PALETTE_OVERRIDES.map((cp) => (
            <button key={cp.id} type="button" onClick={() => updateModular({ colorPalette: cp.id })} className={`px-2 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer ${(modular.colorPalette || 'auto') === cp.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700'}`}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10" style={{ background: cp.accent || '#94A3B8' }} />
              <span className="truncate">{cp.label}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>일러스트 프레임</label>
            <select value={modular.heroFrame || 'auto'} onChange={(e) => updateModular({ heroFrame: e.target.value })} className={inputCls}>
              {HERO_FRAME_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>종이 배경 패턴</label>
            <select value={modular.paperPattern || 'auto'} onChange={(e) => updateModular({ paperPattern: e.target.value })} className={inputCls}>
              {PAPER_PATTERN_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
        </div>
      </section>

      {/* 5. 무키 무료 작화 & 이미지 업로드 (표지 · 색칠도안 · 생일케이크 3종) */}
      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>일러스트 · 케이크 ({geminiApiKey ? 'AI 연결됨' : '무료 자동모드'})</span>
          </div>
          <button type="button" onClick={handleRunDeepResearch} className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer">
            <Compass className="w-3 h-3" /> 설교 분석
          </button>
        </div>

        {/* 1. 표지 메인 일러스트 */}
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-800">1. 표지 메인 일러스트</span>
            {heroThumb && <button type="button" onClick={async () => { await deleteArtFromDb('hero_art'); bumpArtRev(); onToast('메인 일러스트 비우기 완료'); }} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"><RotateCcw className="w-3 h-3" /> 비우기</button>}
          </div>
          {heroThumb && <img src={heroThumb} alt="메인 미리보기" className="w-full h-24 object-cover rounded-lg border border-slate-200" />}
          <input ref={heroInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadArt('hero_art', e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={genTarget === 'hero_art'} onClick={() => handleGenerateSmartArt('hero_art')} className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              {genTarget === 'hero_art' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />} {geminiApiKey ? 'AI 작화 생성' : '무료 자동 생성'}
            </button>
            <button type="button" onClick={() => heroInputRef.current?.click()} className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 이미지 업로드
            </button>
          </div>
        </div>

        {/* 2. 속면 색칠 도안 */}
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-800">2. 속면 색칠하기 도안</span>
            {colorThumb && <button type="button" onClick={async () => { await deleteArtFromDb('coloring_art'); bumpArtRev(); onToast('색칠 도안 제거'); }} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"><RotateCcw className="w-3 h-3" /> 비우기</button>}
          </div>
          {colorThumb && <img src={colorThumb} alt="색칠 미리보기" className="w-full h-24 object-contain bg-white rounded-lg border border-slate-200" />}
          <input ref={colorInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadArt('coloring_art', e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={genTarget === 'coloring_art'} onClick={() => handleGenerateSmartArt('coloring_art')} className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              {genTarget === 'coloring_art' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Palette className="w-3.5 h-3.5" />} {geminiApiKey ? 'AI 도안 생성' : '무료 도안 생성'}
            </button>
            <button type="button" onClick={() => colorInputRef.current?.click()} className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 도안 업로드
            </button>
          </div>
        </div>

        {/* 3. 생일 축하 케이크 일러스트 */}
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-800">3. 생일 축하 케이크 일러스트</span>
            {cakeThumb && <button type="button" onClick={async () => { await deleteArtFromDb('birthday_cake_art'); bumpArtRev(); onToast('기본 케이크로 복원'); }} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer"><RotateCcw className="w-3 h-3" /> 기본복원</button>}
          </div>
          {cakeThumb && <img src={cakeThumb} alt="케이크 미리보기" className="w-full h-20 object-contain bg-white rounded-lg border border-slate-200" />}
          <input ref={cakeInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadArt('birthday_cake_art', e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={genTarget === 'birthday_cake_art'} onClick={() => handleGenerateSmartArt('birthday_cake_art')} className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              {genTarget === 'birthday_cake_art' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />} {geminiApiKey ? 'AI 케이크 생성' : '무료 케이크 생성'}
            </button>
            <button type="button" onClick={() => cakeInputRef.current?.click()} className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 케이크 업로드
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {[
            { k: 'storybook', label: 'A안 프롬프트' },
            { k: 'magazine', label: 'B안 프롬프트' },
            { k: 'coloring', label: '색칠 프롬프트' }
          ].map((item) => (
            <button key={item.k} type="button" onClick={async () => { try { await navigator.clipboard.writeText(currentPrompts[item.k]); setCopiedKey(item.k); onToast(`${item.label} 복사 완료`); setTimeout(() => setCopiedKey(''), 1600); } catch (_) {} }} className="py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 flex items-center justify-center gap-1 cursor-pointer">
              {copiedKey === item.k ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 6. QR 링크 · 가정 가이드 · 자유 메모 문구 */}
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-black text-slate-900">QR 링크 · 가정 가이드 · 자유 메모</span>
          <label className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-600 cursor-pointer">
            <input type="checkbox" checked={modular.showQrHub !== false} onChange={(e) => updateModular({ showQrHub: e.target.checked })} className="rounded accent-slate-900" />
            표지 QR
          </label>
        </div>
        {[
          { key: 'sermonQrUrl', label: '오늘 말씀 영상 링크' },
          { key: 'homeActivityQrUrl', label: '가정 활동 영상 링크' },
          { key: 'churchNewsQrUrl', label: '교회 소식 링크' }
        ].map((item) => (
          <div key={item.key} className="flex items-center gap-1.5">
            <input type="url" value={modular[item.key] || ''} onChange={(e) => updateModular({ [item.key]: e.target.value })} placeholder={`${item.label} (https://...)`} className={inputCls} />
            {modular[item.key] && <a href={modular[item.key]} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shrink-0"><ExternalLink className="w-3.5 h-3.5" /></a>}
          </div>
        ))}
        <div className="grid grid-cols-12 gap-1.5 pt-1">
          <div className="col-span-4">
            <label className={labelCls}>주보 호수</label>
            <input type="text" value={modular.volNumber} onChange={(e) => updateModular({ volNumber: e.target.value })} className={`${inputCls} font-mono font-bold`} />
          </div>
          <div className="col-span-8">
            <label className={labelCls}>가정 대화 질문</label>
            <input type="text" value={modular.familyQuestion} onChange={(e) => updateModular({ familyQuestion: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className={labelCls}>부모님께 드리는 편지</label>
          <textarea rows={3} value={modular.parentLetter} onChange={(e) => updateModular({ parentLetter: e.target.value })} className={`${inputCls} resize-none leading-relaxed`} />
        </div>
        <div>
          <label className={labelCls}>잠자리 기도</label>
          <input type="text" value={modular.homePrayer} onChange={(e) => updateModular({ homePrayer: e.target.value })} className={inputCls} />
        </div>
        <div className="pt-1 border-t border-slate-200/80 space-y-1.5">
          <label className={labelCls}>자유 메모 블록 (테트리스에서 [자유 메모 박스] 켜면 표시)</label>
          <input type="text" value={modular.customMemoTitle || ''} onChange={(e) => updateModular({ customMemoTitle: e.target.value })} placeholder="메모 제목" className={inputCls} />
          <textarea rows={2} value={modular.customMemoBody || ''} onChange={(e) => updateModular({ customMemoBody: e.target.value })} placeholder="자유 메모 내용" className={`${inputCls} resize-none`} />
        </div>
      </section>
    </div>
  );
}