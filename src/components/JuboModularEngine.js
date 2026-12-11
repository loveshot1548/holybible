// src/components/JuboModularEngine.js
// 해성교회 유치부 상용 모듈형 주보 엔진 v2.0
// - ISO/IEC 18004 정식 QR 코드 인코더 내장 (Reed-Solomon ECC M · Version 1~10 · 외부 패키지 0개 · 스마트폰 즉시 스캔)
// - 나노바나나(Gemini Image API) 실시간 고화질 표지·색칠도안 생성 + IndexedDB 영구 보관
// - A안 그림책 / B안 키즈 매거진 / C안 미니멀 출판 그리드 + 원어성경 키즈(InterlinearKids) 워크북 완결판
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
  Palette
} from 'lucide-react';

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

async function generateNanoBananaArtwork(apiKey, prompt) {
  if (!apiKey) throw new Error('상단 [AI 연결] 버튼에서 Gemini API 키를 먼저 등록해 주세요.');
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
      const parts = json?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (imgPart) {
        const mime = imgPart.inlineData.mimeType || 'image/png';
        return `data:${mime};base64,${imgPart.inlineData.data}`;
      }
    } catch (_) {}
  }

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '16:9' }
        })
      }
    );
    if (resp.ok) {
      const json = await resp.json();
      const b64 = json?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) return `data:image/png;base64,${b64}`;
    }
  } catch (_) {}

  throw new Error('이미지 생성 모델 응답을 받지 못했습니다. API 키 권한을 확인하거나 [이미지 업로드]로 이미지를 적용해 주세요.');
}

// =====================================================================
// 3. 스킨 · 포틀렛 · 성경 테마 딥 리서치 데이터
// =====================================================================
export const JUBO_SKIN_LIST = [
  {
    id: 'original',
    code: '기존',
    name: '해성 오리지널',
    desc: '기존 4면 반접지 · 섬김표 · 생일 캘리 원형 100% 유지',
    accent: '#3F6B22',
    badgeBg: '#EEF6E8'
  },
  {
    id: 'storybook',
    code: 'A안',
    name: '그림책 스타일',
    desc: '따뜻한 크림 페이퍼 · 대형 수채화 일러스트 · 5종 예배 카드',
    accent: '#C9564F',
    badgeBg: '#FFF0EE'
  },
  {
    id: 'magazine',
    code: 'B안',
    name: '키즈 매거진',
    desc: 'VOL 넘버링 · 3:4 클레이 일러스트 · 모던 에디토리얼',
    accent: '#2B6E3F',
    badgeBg: '#ECF7EE'
  },
  {
    id: 'minimal',
    code: 'C안',
    name: '미니멀 교회',
    desc: '딥 네이비 아키텍처 그리드 · 학부모 최고 가독성',
    accent: '#14243B',
    badgeBg: '#EDF2F8'
  }
];

export const DEFAULT_PORTLETS = [
  { id: 'chant', label: '암송 챈트', enabled: true },
  { id: 'news', label: '광고 · 출석부 생일자', enabled: true },
  { id: 'parentLetter', label: '부모님께 드리는 글', enabled: true },
  { id: 'homeQuestion', label: '가정 대화 & 기도', enabled: true }
];

export const MODULAR_ACTIVITY_MODES = [
  { id: 'kidsColoring', label: '고화질 색칠하기', badge: '출판도안' },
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
  modularActivityMode: 'kidsColoring',
  activitySeed: 2026,
  showAnswerKey: false,
  sermonQrUrl: '',
  homeActivityQrUrl: '',
  churchNewsQrUrl: '',
  showQrHub: true,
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

function EditorialHeroFrame({ imageSrc, sermonTitle, sermonVerse, accent, softBg, vertical = false }) {
  if (imageSrc) {
    return (
      <div className="w-full h-full relative overflow-hidden bg-slate-100">
        <img src={imageSrc} alt={sermonTitle || '주보 메인 일러스트'} className="w-full h-full object-cover block" />
      </div>
    );
  }
  return (
    <div
      className="w-full h-full relative overflow-hidden flex flex-col items-center justify-center p-5 text-center"
      style={{ background: `radial-gradient(circle at 20% 20%, #FFFFFF 0%, ${softBg} 65%, #F1F5F9 100%)` }}
    >
      <div className="absolute inset-3 rounded-[16px] border pointer-events-none" style={{ borderColor: `${accent}30` }} />
      <div className="w-11 h-11 rounded-full flex items-center justify-center mb-2.5 border bg-white/90" style={{ borderColor: `${accent}35`, color: accent }}>
        <ImageIcon className="w-5 h-5" />
      </div>
      <div className="text-[11px] font-mono font-bold tracking-widest uppercase" style={{ color: accent }}>ILLUSTRATION SLOT</div>
      <div className={`${vertical ? 'text-[14px]' : 'text-[15px]'} font-black text-slate-800 mt-1 break-keep max-w-[85%] leading-snug`}>{sermonTitle}</div>
      <div className="text-[10.5px] font-semibold text-slate-500 mt-1">{sermonVerse}</div>
      <div className="mt-3 px-2.5 py-1 rounded-full bg-white/90 border border-slate-200 text-[9.5px] font-bold text-slate-500">
        [모듈·스킨] 탭에서 나노바나나 AI 작화 생성 또는 이미지 업로드
      </div>
    </div>
  );
}

function PremiumActivityWorksheet({ data, modular, coloringSrc, accent }) {
  const theme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const mode = modular.modularActivityMode || 'kidsColoring';
  const seed = Number(modular.activitySeed || data.activitySeed || 2026);
  const showAns = Boolean(modular.showAnswerKey);

  if (mode === 'kidsColoring') {
    return (
      <div className="w-full h-full flex flex-col justify-between gap-3">
        <div className="text-[11px] font-semibold text-slate-600">오늘 들은 말씀을 떠올리며 크레파스나 색연필로 정성껏 색칠해 보세요.</div>
        <div className="flex-1 rounded-2xl border-[1.5px] border-slate-300 bg-white overflow-hidden flex items-center justify-center relative min-h-0">
          {coloringSrc ? (
            <img src={coloringSrc} alt="색칠하기 도안" className="w-full h-full object-contain p-2 block" />
          ) : (
            <div className="text-center px-6 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 mx-auto flex items-center justify-center text-slate-400">
                <Palette className="w-6 h-6" />
              </div>
              <div className="text-[13px] font-black text-slate-700">고화질 색칠 도안 슬롯</div>
              <p className="text-[10.5px] text-slate-500 leading-relaxed break-keep">
                좌측 <b>[모듈·스킨]</b> 탭에서 <b>[색칠 도안 AI 생성]</b> 또는 <b>[도안 업로드]</b>를 선택하세요.
              </p>
            </div>
          )}
        </div>
        <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[9.5px] font-bold text-slate-400">오늘의 암송 한 줄</div>
            <div className="text-[11.5px] font-black text-slate-800 truncate">{String(data.verseText || '').replace(/\n/g, ' ')}</div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-extrabold shrink-0" style={{ color: accent }}>
            {data.verseRef || data.sermonVerse}
          </span>
        </div>
      </div>
    );
  }

  if (mode === 'kidsWordMatch') {
    const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : theme.words).slice(0, 4);
    const shuffledRight = seededShuffle(words.map((w, i) => ({ ...w, origIdx: i })), seed + 19);
    return (
      <div className="w-full h-full flex flex-col justify-between gap-3">
        <div className="text-[11px] font-semibold text-slate-600">왼쪽 히브리어·헬라어 단어를 소리 내어 읽고, 오른쪽 뜻과 연필로 이어 보세요.</div>
        <div className="relative flex-1 grid grid-cols-12 items-center gap-2 py-2">
          {showAns && (
            <svg viewBox="0 0 120 100" className="absolute inset-0 w-full h-full pointer-events-none z-10" preserveAspectRatio="none">
              {words.map((_, lIdx) => {
                const rIdx = shuffledRight.findIndex((x) => x.origIdx === lIdx);
                return <line key={lIdx} x1="46" y1={12.5 + lIdx * 25} x2="74" y2={12.5 + rIdx * 25} stroke="#DC2626" strokeWidth="1.6" strokeDasharray="3 2" />;
              })}
            </svg>
          )}
          <div className="col-span-5 h-full flex flex-col justify-between py-2">
            {words.map((w, idx) => (
              <div key={idx} className="px-3.5 py-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between shadow-2xs">
                <div>
                  <div className="text-[18px] font-black leading-none" style={{ color: accent }}>{w.orig}</div>
                  <div className="text-[10.5px] font-bold text-slate-500 mt-1">[{w.sound}] · {w.lang}</div>
                </div>
                <span className="w-3.5 h-3.5 rounded-full border-2 bg-white shrink-0" style={{ borderColor: accent }} />
              </div>
            ))}
          </div>
          <div className="col-span-2" />
          <div className="col-span-5 h-full flex flex-col justify-between py-2">
            {shuffledRight.map((w, idx) => (
              <div key={idx} className="px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2.5">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-slate-400 bg-white shrink-0" />
                <span className="text-[12.5px] font-extrabold text-slate-800 break-keep leading-tight">{w.kor}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[10.5px] font-semibold text-slate-600">
          다 맞춘 친구는 부모님께 큰 소리로 원어 단어 4개를 읽어드리고 칭찬 도장을 받아보세요!
        </div>
      </div>
    );
  }

  if (mode === 'kidsPictographLab') {
    const recipe = KIDS_PICTOGRAPH_RECIPES.find((r) => r.id === theme.recipeId) || KIDS_PICTOGRAPH_RECIPES[seed % KIDS_PICTOGRAPH_RECIPES.length];
    return (
      <div className="w-full h-full flex flex-col justify-between gap-4">
        <div className="text-[11px] font-semibold text-slate-600">성경 속 히브리어 그림문자 암호를 합쳐 오늘의 보물 단어를 완성하고 따라 써 보세요.</div>
        <div className="flex items-center justify-center gap-2.5 py-3">
          {recipe.letters.map((lt, idx) => (
            <React.Fragment key={idx}>
              <div className="flex-1 max-w-[120px] py-4 px-2 rounded-2xl border border-slate-200 bg-slate-50 text-center">
                <div className="text-[32px] font-black leading-none" style={{ color: accent }}>{lt.ch}</div>
                <div className="text-[11.5px] font-extrabold text-slate-800 mt-2">{lt.name}</div>
                <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{lt.symbol}</div>
              </div>
              {idx < recipe.letters.length - 1 && <span className="text-[18px] font-black text-slate-400">+</span>}
            </React.Fragment>
          ))}
        </div>
        <div className="p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-white text-center space-y-2">
          <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">합체된 성경 보물 단어</div>
          <div className="text-[28px] font-black leading-none" style={{ color: accent }}>
            {recipe.word} <span className="text-[16px] text-slate-600 font-extrabold">[{recipe.sound}]</span>
          </div>
          <p className="text-[11.5px] font-bold text-slate-700 pt-1">{recipe.story}</p>
        </div>
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-bold text-slate-500">천천히 소리 내며 따라 써 봐요</div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((box) => (
              <div key={box} className="h-[64px] rounded-xl border border-dashed border-slate-300 bg-slate-50/40 flex items-center justify-center">
                <span className="text-[20px] font-black tracking-widest text-slate-300">{recipe.kor}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const cols = 11;
  const rows = 8;
  const { grid, solution } = buildCleanMaze(cols, rows, seed);
  const cell = 34;
  const pad = 16;
  const W = cols * cell + pad * 2;
  const H = rows * cell + pad * 2;
  return (
    <div className="w-full h-full flex flex-col justify-between gap-2.5">
      <div className="text-[11px] font-semibold text-slate-600">
        <b>[{theme.mazeStart}]</b>에서 출발해 <b>[{theme.mazeGoal}]</b>까지 연필로 길을 찾아가 보세요.
      </div>
      <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-2 flex items-center justify-center min-h-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full max-h-[380px] block">
          <rect x={pad} y={pad} width={cols * cell} height={rows * cell} rx="6" fill="#F8FAFC" />
          <rect x={pad + 3} y={pad + 3} width={cell - 6} height={cell - 6} rx="5" fill="#DBEAFE" />
          <text x={pad + cell / 2} y={pad + cell / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E40AF">출발</text>
          <rect x={pad + (cols - 1) * cell + 3} y={pad + (rows - 1) * cell + 3} width={cell - 6} height={cell - 6} rx="5" fill="#DCFCE7" />
          <text x={pad + (cols - 0.5) * cell} y={pad + (rows - 0.5) * cell + 4} textAnchor="middle" fontSize="10" fontWeight="900" fill="#166534">도착</text>
          {grid.map((row, r) =>
            row.map((cObj, c) => {
              const x = pad + c * cell;
              const y = pad + r * cell;
              return (
                <g key={`${r}_${c}`} stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round">
                  {cObj.top && !(r === 0 && c === 0) && <line x1={x} y1={y} x2={x + cell} y2={y} />}
                  {cObj.right && <line x1={x + cell} y1={y} x2={x + cell} y2={y + cell} />}
                  {cObj.bottom && !(r === rows - 1 && c === cols - 1) && <line x1={x} y1={y + cell} x2={x + cell} y2={y + cell} />}
                  {cObj.left && <line x1={x} y1={y} x2={x} y2={y + cell} />}
                </g>
              );
            })
          )}
          {showAns && solution.length > 1 && (
            <polyline
              points={solution.map(([r, c]) => `${pad + (c + 0.5) * cell},${pad + (r + 0.5) * cell}`).join(' ')}
              fill="none"
              stroke="#DC2626"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="5 4"
            />
          )}
        </svg>
      </div>
      <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[10.5px] font-semibold text-slate-600">
        길을 다 찾은 뒤 가족과 함께 오늘의 암송 말씀을 큰 소리로 외워 보세요!
      </div>
    </div>
  );
}

function getWorshipOrderCards(data) {
  return [
    { id: 'praise', label: '찬양과 경배', value: data.praiseLeader || '다 같이', icon: Music },
    { id: 'prayer', label: '대표 기도', value: data.prayerPerson || '담당 교사', icon: Heart },
    { id: 'verse', label: '오늘의 말씀', value: data.sermonVerse || '성경 본문', icon: BookOpen },
    { id: 'sermon', label: '말씀 선포', value: data.preacher || '담당 교역자', icon: Sparkles },
    { id: 'offering', label: '봉헌 · 헌금', value: data.offeringKid || '헌금 위원', icon: Coins }
  ];
}

function getActiveQrItems(data, modular) {
  return [
    { id: 'song', label: '찬양 율동', url: data.songQrUrl },
    { id: 'chant', label: '말씀 챈트', url: data.verseQrUrl },
    { id: 'sermon', label: '오늘 말씀 영상', url: modular.sermonQrUrl },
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

function CoverFrontPanel({ skin, data, modular, logoSrc, heroSrc }) {
  const orderCards = getWorshipOrderCards(data);
  const qrs = getActiveQrItems(data, modular);
  const dateLabel = `${String(data.dateStr || '').replace(/\.$/, '')} (주일)`;
  const qrSize = qrs.length >= 5 ? 58 : qrs.length === 4 ? 64 : 72;

  if (skin === 'storybook') {
    return (
      <div className="w-[512px] h-[724px] flex flex-col justify-between px-6 py-5 bg-[#FCF9F4] text-[#241E1A] overflow-hidden box-border">
        <div className="h-[46px] shrink-0 flex items-center justify-between border-b border-[#E8DED2] pb-2">
          <div className="flex items-center gap-2">
            {logoSrc && <img src={logoSrc} alt="해성교회" className="h-7 w-auto object-contain" />}
            <div>
              <div className="text-[9.5px] font-bold text-[#8A7568] leading-none">{data.fixed?.churchName || '해성교회'}</div>
              <div className="text-[13.5px] font-black text-[#C9564F] leading-tight mt-0.5">유치부 주보</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-mono font-bold text-[#3F352E]">{dateLabel}</div>
            <div className="text-[9.5px] font-mono font-extrabold text-[#C9564F]">{modular.volNumber || 'VOL.32'}</div>
          </div>
        </div>

        <div className="shrink-0 text-center py-2">
          <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#FCECE8] text-[#C9564F] text-[10px] font-extrabold mb-1">{data.sermonVerse}</div>
          <h1 className="text-[22px] font-black tracking-tight leading-snug text-[#241E1A] break-keep line-clamp-2">{data.sermonTitle}</h1>
        </div>

        <div className="h-[256px] shrink-0 rounded-[20px] overflow-hidden border-[3px] border-white shadow-sm bg-white">
          <EditorialHeroFrame imageSrc={heroSrc} sermonTitle={data.sermonTitle} sermonVerse={data.sermonVerse} accent="#C9564F" softBg="#FFF3EC" />
        </div>

        <div className="grid grid-cols-5 gap-1.5 shrink-0 mt-3">
          {orderCards.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.id} className="rounded-xl px-1.5 py-2.5 bg-white border border-[#EDE3D8] flex flex-col items-center text-center justify-between h-[96px]">
                <div className="w-7 h-7 rounded-full bg-[#FDF3F1] text-[#C9564F] flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="text-[9.5px] font-black text-[#241E1A] leading-tight">{c.label}</div>
                <div className="text-[8.5px] font-semibold text-[#7A6B60] leading-tight line-clamp-2 break-keep">{c.value}</div>
              </div>
            );
          })}
        </div>

        {modular.showQrHub && qrs.length > 0 && (
          <div className="shrink-0 mt-2.5 pt-2.5 border-t border-dashed border-[#DFD2C3]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black text-[#C9564F]">스마트폰 카메라로 스캔하세요</span>
              <span className="text-[9px] font-mono text-[#8A7568]">QR MEDIA HUB</span>
            </div>
            <div className="flex items-start justify-around gap-2">
              {qrs.map((q) => (
                <div key={q.id} className="flex flex-col items-center text-center">
                  <div className="p-1 rounded-lg bg-white border border-[#E5DDD3]">
                    <RealScannableQr value={q.url} size={qrSize} fgColor="#1F1915" />
                  </div>
                  <span className="text-[9px] font-bold text-[#4A3F38] mt-1 leading-tight">{q.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (skin === 'magazine') {
    return (
      <div className="w-[512px] h-[724px] flex flex-col justify-between px-6 py-5 bg-white text-[#111827] overflow-hidden box-border">
        <div className="shrink-0 pb-2 border-b-[2px] border-[#111827] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {logoSrc && <img src={logoSrc} alt="해성교회" className="h-6 w-auto object-contain" />}
            <span className="text-[12.5px] font-black tracking-tight text-[#111827]">해성유치부 매거진</span>
          </div>
          <div className="flex items-center gap-2 text-[10.5px] font-mono font-bold">
            <span className="text-slate-600">{dateLabel}</span>
            <span className="px-1.5 py-0.5 rounded bg-[#111827] text-white text-[9.5px]">{modular.volNumber || 'VOL.32'}</span>
          </div>
        </div>

        <div className="shrink-0 py-2.5 flex items-end justify-between gap-3 border-b border-slate-200">
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-black text-[#2B6E3F] tracking-wider uppercase">SUNDAY WORSHIP ISSUE</div>
            <h1 className="text-[23px] font-black tracking-tight leading-[1.18] text-[#0F172A] mt-0.5 break-keep">{data.sermonTitle}</h1>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] font-extrabold text-[#2B6E3F]">{data.sermonVerse}</div>
            <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{data.preacher}</div>
          </div>
        </div>

        <div className="h-[318px] shrink-0 grid grid-cols-12 gap-3.5 my-2.5">
          <div className="col-span-7 h-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
            <EditorialHeroFrame imageSrc={heroSrc} sermonTitle={data.sermonTitle} sermonVerse={data.sermonVerse} accent="#2B6E3F" softBg="#ECF7EE" vertical />
          </div>
          <div className="col-span-5 h-full flex flex-col justify-between gap-1.5">
            {orderCards.map((c, idx) => {
              const Icon = c.icon;
              return (
                <div key={c.id} className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#F8FAF8] border border-[#DCE8DD] flex items-center gap-2 min-h-0">
                  <div className="w-6 h-6 rounded-lg bg-[#2B6E3F] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[9px] font-mono font-bold text-[#2B6E3F] leading-none">0{idx + 1} {c.label}</div>
                    <div className="text-[10.5px] font-extrabold text-slate-800 truncate mt-0.5">{c.value}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {modular.showQrHub && qrs.length > 0 && (
          <div className="shrink-0 p-3 rounded-2xl bg-[#F3F7F4] border border-[#CFE2D2]">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded bg-[#2B6E3F] text-white text-[9.5px] font-black">QR코드로 함께해요</span>
              <span className="text-[9.5px] font-semibold text-slate-500">카메라로 비추면 바로 연결됩니다</span>
            </div>
            <div className="flex items-start justify-around gap-2">
              {qrs.map((q) => (
                <div key={q.id} className="flex flex-col items-center text-center">
                  <div className="p-1 rounded-lg bg-white border border-slate-200">
                    <RealScannableQr value={q.url} size={qrSize} fgColor="#111827" />
                  </div>
                  <span className="text-[9px] font-extrabold text-slate-700 mt-1 leading-tight">{q.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-[512px] h-[724px] flex flex-col justify-between px-7 py-6 bg-white text-[#14243B] overflow-hidden box-border">
      <div className="shrink-0 pb-3 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {logoSrc && <img src={logoSrc} alt="해성교회" className="h-7 w-auto object-contain" />}
          <div>
            <div className="text-[9px] font-semibold text-slate-400 leading-none">{data.fixed?.churchDenom || '대한예수교장로회'}</div>
            <div className="text-[13px] font-black text-[#14243B] mt-0.5">{data.fixed?.churchName || '해성교회'} 유치부</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-mono font-bold text-[#14243B]">{dateLabel}</div>
          <div className="text-[9.5px] font-mono text-slate-400">{modular.volNumber || 'VOL.32'}</div>
        </div>
      </div>

      <div className="h-[235px] shrink-0 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 my-2.5">
        <EditorialHeroFrame imageSrc={heroSrc} sermonTitle={data.sermonTitle} sermonVerse={data.sermonVerse} accent="#14243B" softBg="#F1F5F9" />
      </div>

      <div className="shrink-0 text-center py-1">
        <h1 className="text-[22px] font-black tracking-tight text-[#14243B] leading-snug break-keep">{data.sermonTitle}</h1>
        <div className="text-[11.5px] font-bold text-slate-500 mt-1">{data.sermonVerse} · {data.preacher}</div>
      </div>

      <div className="shrink-0 grid grid-cols-5 gap-2 py-3 border-y border-slate-100">
        {orderCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.id} className="flex flex-col items-center text-center">
              <div className="w-8 h-8 rounded-full border border-slate-300 text-[#14243B] flex items-center justify-center mb-1.5">
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="text-[9.5px] font-extrabold text-[#14243B] leading-tight">{c.label}</div>
              <div className="text-[8.5px] font-medium text-slate-500 mt-0.5 line-clamp-2 leading-tight">{c.value}</div>
            </div>
          );
        })}
      </div>

      {modular.showQrHub && qrs.length > 0 && (
        <div className="shrink-0 pt-1">
          <div className="flex items-start justify-around gap-2">
            {qrs.map((q) => (
              <div key={q.id} className="flex flex-col items-center text-center">
                <div className="p-1 rounded-lg border border-slate-200 bg-white">
                  <RealScannableQr value={q.url} size={qrSize} fgColor="#14243B" />
                </div>
                <span className="text-[9px] font-bold text-slate-600 mt-1 leading-tight">{q.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CoverBackPanel({ skin, data, modular }) {
  const theme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const activePortlets = (modular.portlets || DEFAULT_PORTLETS).filter((p) => p.enabled);
  const staff = getStaffPairs(data);

  const accent = skin === 'storybook' ? '#C9564F' : skin === 'magazine' ? '#2B6E3F' : '#14243B';
  const pageBg = skin === 'storybook' ? '#FCF9F4' : '#FFFFFF';
  const cardBg = skin === 'storybook' ? '#FFFFFF' : skin === 'magazine' ? '#F8FAF8' : '#F8FAFC';
  const borderCol = skin === 'storybook' ? '#EAE0D5' : skin === 'magazine' ? '#DCE8DD' : '#E2E8F0';
  const footerBg = skin === 'storybook' ? '#3B2D26' : skin === 'magazine' ? '#1E3A2A' : '#14243B';

  const renderCard = (id) => {
    switch (id) {
      case 'chant':
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-black tracking-wide" style={{ color: accent }}>이달의 암송 말씀</span>
              <span className="text-[9.5px] font-bold text-slate-500">{data.verseRef || data.chantVerse}</span>
            </div>
            <p className="text-[13px] font-black leading-relaxed text-slate-800 whitespace-pre-line break-keep my-1">{data.verseText}</p>
          </div>
        );
      case 'news':
        return (
          <div className="h-full flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10.5px] font-black" style={{ color: accent }}>유치부 소식 · 광고</span>
              {data.birthdays && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[9.5px] font-extrabold truncate max-w-[260px]">
                  {data.month}월 생일: {data.birthdays}
                </span>
              )}
            </div>
            <ul className="space-y-1 text-[10.5px] font-medium text-slate-700 leading-snug">
              {(data.news || []).slice(0, 5).map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 break-keep">
                  <span className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: accent }} />
                  <span className="line-clamp-2">{stripColorTags(item)}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'parentLetter':
        return (
          <div className="h-full flex flex-col justify-between">
            <span className="text-[10.5px] font-black mb-1" style={{ color: accent }}>부모님께 드리는 글</span>
            <p className="text-[10.5px] font-medium text-slate-700 leading-relaxed whitespace-pre-line break-keep">{modular.parentLetter || theme.parentLetter}</p>
          </div>
        );
      case 'homeQuestion':
      default:
        return (
          <div className="h-full flex flex-col justify-between gap-1.5">
            <span className="text-[10.5px] font-black" style={{ color: accent }}>가정 대화 & 잠자리 기도</span>
            <div className="text-[11px] font-extrabold text-slate-800 break-keep">Q. {modular.familyQuestion || theme.familyQuestion}</div>
            <div className="text-[10px] font-semibold text-slate-600 leading-snug break-keep">기도: {modular.homePrayer || theme.homePrayer}</div>
          </div>
        );
    }
  };

  return (
    <div className="w-[512px] h-[724px] flex flex-col justify-between overflow-hidden box-border" style={{ background: pageBg }}>
      <div className="flex-1 px-6 pt-5 pb-4 flex flex-col gap-2.5 min-h-0">
        <div className="flex items-center justify-between pb-2 border-b" style={{ borderColor: borderCol }}>
          <span className="text-[11.5px] font-black" style={{ color: accent }}>가정 신앙 가이드</span>
          <span className="text-[10px] font-mono text-slate-400">{data.fixed?.churchName || '해성교회'} 유치부</span>
        </div>
        <div className="flex-1 flex flex-col gap-2.5 min-h-0">
          {activePortlets.map((p) => (
            <div key={p.id} className="flex-1 rounded-2xl px-4 py-3 border overflow-hidden min-h-0" style={{ background: cardBg, borderColor: borderCol }}>
              {renderCard(p.id)}
            </div>
          ))}
        </div>
      </div>

      <footer className="shrink-0 px-6 py-3.5 text-white space-y-1.5" style={{ background: footerBg }}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10px] font-mono font-bold tracking-wider uppercase opacity-75">MINISTRY TEAM</span>
          <div className="flex items-center gap-2.5 flex-wrap">
            {staff.map((st, idx) => (
              <span key={idx} className="text-[10px] font-semibold opacity-95">
                <span className="opacity-70 mr-1">{st.role}</span>
                {st.name}
              </span>
            ))}
          </div>
        </div>
        <div className="pt-1.5 border-t border-white/15 flex items-center justify-between text-[9.5px] opacity-80">
          <span>{data.fixed?.churchAddress || '서울특별시 중랑구 공릉로 50-1'}</span>
          <span>{data.fixed?.worshipTimeInfo || '주일 오전 10시 50분 유치부실'}</span>
        </div>
      </footer>
    </div>
  );
}

function InnerWorkbookSpread({ skin, data, modular, coloringSrc }) {
  const theme = BIBLICAL_THEMES[modular.themeKey] || BIBLICAL_THEMES.creation;
  const accent = skin === 'storybook' ? '#C9564F' : skin === 'magazine' ? '#2B6E3F' : '#14243B';
  const softBg = skin === 'storybook' ? '#FCF9F4' : '#F8FAFC';
  const words = (modular.customOriginalWords?.length ? modular.customOriginalWords : theme.words).slice(0, 4);

  const part1Rows = [
    { item: '찬양과 경배', detail: data.themeSongTitle || '주제 찬양', lead: data.praiseLeader || '다 같이' },
    { item: '신앙고백', detail: '사도신경', lead: '다 같이' },
    { item: '대표기도', detail: '마음을 모아 기도해요', lead: data.prayerPerson || '담당 교사' },
    { item: '성경봉독', detail: data.sermonVerse, lead: '다 같이' },
    { item: '말씀선포', detail: data.sermonTitle, lead: data.preacher },
    { item: '봉헌 · 축복', detail: '정성껏 헌금해요', lead: data.offeringKid || '헌금 위원' }
  ];

  return (
    <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden box-border">
      <div className="w-[512px] h-[724px] px-6 py-5 border-r border-dashed border-slate-300 flex flex-col justify-between box-border" style={{ background: softBg }}>
        <section className="space-y-2">
          <div className="flex items-center justify-between pb-1.5 border-b-2" style={{ borderColor: accent }}>
            <span className="text-[13px] font-black" style={{ color: accent }}>주일 예배 순서</span>
            <span className="text-[10px] font-mono font-bold text-slate-500">사회: {data.worshipPresider || '선생님'}</span>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
            <table className="w-full border-collapse text-[10.5px]">
              <tbody>
                {part1Rows.map((r, i) => (
                  <tr key={i} className={i > 0 ? 'border-t border-slate-100' : ''}>
                    <td className="py-1.5 px-3 font-black text-slate-800 w-[92px] whitespace-nowrap">{r.item}</td>
                    <td className="py-1.5 px-2 font-medium text-slate-600 truncate max-w-[220px]">{r.detail}</td>
                    <td className="py-1.5 px-3 font-bold text-right text-slate-700 whitespace-nowrap w-[108px]">{r.lead}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-black" style={{ color: accent }}>원어성경 키즈 · 오늘의 보물 단어</span>
            <span className="text-[9.5px] font-mono text-slate-400">HEBREW & GREEK</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {words.map((w, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[17px] font-black leading-none" style={{ color: accent }}>{w.orig}</span>
                  <span className="text-[9px] font-bold text-slate-400">{w.lang}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-slate-800">{w.kor}</span>
                  <span className="text-[10px] font-bold text-slate-500">[{w.sound}]</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[12px] font-black text-slate-900">주중 가정신앙 실천 6일 체크</div>
              <div className="text-[9.5px] font-medium text-slate-500">찬양·암송·기도를 실천하고 색칠해 오면 달란트 +5T</div>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black text-white" style={{ background: accent }}>+5 달란트</span>
          </div>
          <div className="grid grid-cols-6 gap-2 pt-0.5">
            {['월', '화', '수', '목', '금', '토'].map((day) => (
              <div key={day} className="flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-full border-[1.5px] border-dashed border-slate-300 flex items-center justify-center text-[11px] font-black text-slate-400">{day}</div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500">
            <span>어린이 이름: ________________</span>
            <span>부모님 확인: __________ (인)</span>
          </div>
        </section>
      </div>

      <div className="w-[512px] h-[724px] px-6 py-5 bg-white flex flex-col justify-between box-border">
        <div className="shrink-0 flex items-center justify-between pb-2 border-b-2 mb-3" style={{ borderColor: accent }}>
          <div>
            <span className="text-[13.5px] font-black" style={{ color: accent }}>가정에서 함께해봐요!</span>
            <span className="text-[10.5px] font-bold text-slate-500 ml-2">
              {MODULAR_ACTIVITY_MODES.find((m) => m.id === modular.modularActivityMode)?.label || '활동지'}
            </span>
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-400">{data.dateStr}</span>
        </div>
        <div className="flex-1 min-h-0">
          <PremiumActivityWorksheet data={data} modular={modular} coloringSrc={coloringSrc} accent={accent} />
        </div>
      </div>
    </div>
  );
}

export function ModularBulletinPage({ side = 'front', data, modular, logoSrc }) {
  const skin = modular.skin === 'original' ? 'storybook' : modular.skin;
  const isTwoUp = modular.printLayout === 'twoUp';
  const [heroSrc, setHeroSrc] = useState('');
  const [coloringSrc, setColoringSrc] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([loadArtFromDb('hero_art'), loadArtFromDb('coloring_art')]).then(([h, c]) => {
      if (!alive) return;
      setHeroSrc(h || '');
      setColoringSrc(c || '');
    });
    return () => { alive = false; };
  }, [modular.artRevision]);

  if (isTwoUp) {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-300 overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} />
          )}
        </div>
        <div className="overflow-hidden">
          {side === 'front' ? (
            <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} />
          ) : (
            <CoverBackPanel skin={skin} data={data} modular={modular} />
          )}
        </div>
      </div>
    );
  }

  if (side === 'front') {
    return (
      <div className="w-[1024px] h-[724px] grid grid-cols-2 bg-white overflow-hidden">
        <div className="border-r border-dashed border-slate-200 overflow-hidden">
          <CoverBackPanel skin={skin} data={data} modular={modular} />
        </div>
        <div className="overflow-hidden">
          <CoverFrontPanel skin={skin} data={data} modular={modular} logoSrc={logoSrc} heroSrc={heroSrc} />
        </div>
      </div>
    );
  }

  return <InnerWorkbookSpread skin={skin} data={data} modular={modular} coloringSrc={coloringSrc} />;
}

export function ModularStudioControlPanel({ data, modular, setModular, geminiApiKey, onToast }) {
  const [genTarget, setGenTarget] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [heroThumb, setHeroThumb] = useState('');
  const [colorThumb, setColorThumb] = useState('');
  const heroInputRef = useRef(null);
  const colorInputRef = useRef(null);

  useEffect(() => {
    Promise.all([loadArtFromDb('hero_art'), loadArtFromDb('coloring_art')]).then(([h, c]) => {
      setHeroThumb(h || '');
      setColorThumb(c || '');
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
      onToast(slot === 'hero_art' ? '고화질 메인 작화가 주보에 적용되었습니다.' : '고화질 색칠 도안이 속면에 적용되었습니다.');
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiArt = async (slot) => {
    const styleKey = slot === 'coloring_art' ? 'coloring' : modular.skin === 'magazine' ? 'magazine' : 'storybook';
    setGenTarget(slot);
    try {
      const dataUrl = await generateNanoBananaArtwork(geminiApiKey, currentPrompts[styleKey]);
      await saveArtToDb(slot, dataUrl);
      if (slot === 'coloring_art') updateModular({ modularActivityMode: 'kidsColoring' });
      bumpArtRev();
      onToast(slot === 'hero_art' ? '나노바나나 고화질 메인 일러스트 생성 완료!' : '나노바나나 색칠 도안 생성 완료!');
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
    onToast(`[${res.themeName}] 설교 맞춤 텍스트·원어 4단어·작화 프롬프트 세팅 완료`);
  };

  const handleMovePortlet = (idx, dir) => {
    const list = [...(modular.portlets || DEFAULT_PORTLETS)];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    updateModular({ portlets: list });
  };

  const handleTogglePortlet = (id) => {
    updateModular({
      portlets: (modular.portlets || DEFAULT_PORTLETS).map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    });
  };

  const inputCls = 'w-full px-2.5 py-1.5 rounded-lg text-[12px] bg-white border border-slate-200 text-slate-800 outline-none focus:border-slate-900';
  const labelCls = 'block text-[10.5px] font-bold text-slate-500 mb-1';

  return (
    <div className="space-y-3">
      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900">
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>주보 컨셉 스킨</span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">A4 300DPI</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {JUBO_SKIN_LIST.map((sk) => {
            const active = modular.skin === sk.id;
            return (
              <button
                key={sk.id}
                type="button"
                onClick={() => updateModular({ skin: sk.id })}
                className={`p-2 rounded-xl border text-left cursor-pointer transition-all ${
                  active ? 'bg-white border-slate-900 ring-1 ring-slate-900' : 'bg-white/75 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black" style={{ background: sk.badgeBg, color: sk.accent }}>{sk.code}</span>
                  {active && <CheckCircle2 className="w-3.5 h-3.5 text-slate-900" />}
                </div>
                <div className="text-[12px] font-black text-slate-900 mt-1">{sk.name}</div>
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
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => updateModular({ printLayout: pl.id })}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold cursor-pointer ${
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

      <section className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-black text-slate-900">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>고화질 일러스트 & 색칠 도안</span>
          </div>
          <button type="button" onClick={handleRunDeepResearch} className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer">
            <Compass className="w-3 h-3" /> 설교 자동 분석
          </button>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-800">1. 표지 메인 일러스트</span>
            {heroThumb && (
              <button type="button" onClick={async () => { await deleteArtFromDb('hero_art'); bumpArtRev(); onToast('메인 일러스트 제거'); }} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer">
                <RotateCcw className="w-3 h-3" /> 비우기
              </button>
            )}
          </div>
          {heroThumb && <img src={heroThumb} alt="메인 미리보기" className="w-full h-24 object-cover rounded-lg border border-slate-200" />}
          <input ref={heroInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadArt('hero_art', e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={genTarget === 'hero_art'} onClick={() => handleGenerateAiArt('hero_art')} className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              {genTarget === 'hero_art' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />} AI 작화 생성
            </button>
            <button type="button" onClick={() => heroInputRef.current?.click()} className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 이미지 업로드
            </button>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black text-slate-800">2. 속면 색칠하기 라인아트 도안</span>
            {colorThumb && (
              <button type="button" onClick={async () => { await deleteArtFromDb('coloring_art'); bumpArtRev(); onToast('색칠 도안 제거'); }} className="text-[10px] font-bold text-rose-600 flex items-center gap-0.5 cursor-pointer">
                <RotateCcw className="w-3 h-3" /> 비우기
              </button>
            )}
          </div>
          {colorThumb && <img src={colorThumb} alt="색칠 미리보기" className="w-full h-24 object-contain bg-white rounded-lg border border-slate-200" />}
          <input ref={colorInputRef} type="file" accept="image/*" onChange={(e) => { handleUploadArt('coloring_art', e.target.files?.[0]); e.target.value = ''; }} className="hidden" />
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" disabled={genTarget === 'coloring_art'} onClick={() => handleGenerateAiArt('coloring_art')} className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-black text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              {genTarget === 'coloring_art' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Palette className="w-3.5 h-3.5" />} 색칠 도안 AI 생성
            </button>
            <button type="button" onClick={() => colorInputRef.current?.click()} className="py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> 도안 업로드
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {[
            { k: 'storybook', label: 'A안 프롬프트' },
            { k: 'magazine', label: 'B안 프롬프트' },
            { k: 'coloring', label: '색칠 프롬프트' }
          ].map((item) => (
            <button
              key={item.k}
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(currentPrompts[item.k]);
                  setCopiedKey(item.k);
                  onToast(`${item.label} 복사 완료`);
                  setTimeout(() => setCopiedKey(''), 1600);
                } catch (_) {}
              }}
              className="py-1 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
            >
              {copiedKey === item.k ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-black text-slate-900">속면 활동지 모듈</span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => updateModular({ activitySeed: Math.floor(Math.random() * 9000) + 1000 })} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-600 flex items-center gap-1 cursor-pointer">
              <Dices className="w-3 h-3" /> 섞기
            </button>
            <button type="button" onClick={() => updateModular({ showAnswerKey: !modular.showAnswerKey })} className={`px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1 cursor-pointer ${modular.showAnswerKey ? 'bg-rose-50 border-rose-300 text-rose-600' : 'bg-white border-slate-200 text-slate-600'}`}>
              <Eye className="w-3 h-3" /> 정답
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {MODULAR_ACTIVITY_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateModular({ modularActivityMode: m.id })}
              className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                modular.modularActivityMode === m.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="text-[11px] font-bold truncate">{m.label}</span>
              <span className={`text-[9px] font-bold px-1 py-0.5 rounded ${modular.modularActivityMode === m.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>{m.badge}</span>
            </button>
          ))}
        </div>

        <div>
          <label className={labelCls}>원어성경 키즈 단어 테마</label>
          <select
            value={modular.themeKey}
            onChange={(e) => {
              const tk = e.target.value;
              const th = BIBLICAL_THEMES[tk];
              updateModular({
                themeKey: tk,
                customOriginalWords: th.words,
                artPrompts: buildArtPromptsForTheme(data.sermonTitle, data.sermonVerse, th)
              });
            }}
            className={inputCls}
          >
            {Object.values(BIBLICAL_THEMES).map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
          </select>
        </div>
      </section>

      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-black text-slate-900">진짜 스캔 QR 링크 허브</span>
          <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-600 cursor-pointer">
            <input type="checkbox" checked={modular.showQrHub} onChange={(e) => updateModular({ showQrHub: e.target.checked })} className="rounded accent-slate-900" />
            표지 QR 표시
          </label>
        </div>
        {[
          { key: 'sermonQrUrl', label: '오늘 말씀 영상 링크' },
          { key: 'homeActivityQrUrl', label: '가정 활동 영상 링크' },
          { key: 'churchNewsQrUrl', label: '교회 소식 / 원어키즈 링크' }
        ].map((item) => (
          <div key={item.key} className="flex items-center gap-1.5">
            <input type="url" value={modular[item.key] || ''} onChange={(e) => updateModular({ [item.key]: e.target.value })} placeholder={`${item.label} (https://...)`} className={inputCls} />
            {modular[item.key] && (
              <a href={modular[item.key]} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shrink-0" title="링크 열기">
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ))}
      </section>

      <section className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
        <span className="text-[12px] font-black text-slate-900">뒤표지 포틀렛 & 가정 가이드</span>
        <div className="space-y-1">
          {(modular.portlets || DEFAULT_PORTLETS).map((p, idx, arr) => (
            <div key={p.id} className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[11.5px] font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={p.enabled} onChange={() => handleTogglePortlet(p.id)} className="rounded accent-slate-900" />
                <span>{p.label}</span>
              </label>
              <div className="flex items-center gap-0.5">
                <button type="button" disabled={idx === 0} onClick={() => handleMovePortlet(idx, -1)} className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
                <button type="button" disabled={idx === arr.length - 1} onClick={() => handleMovePortlet(idx, 1)} className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>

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
          <label className={labelCls}>부모님께 드리는 글</label>
          <textarea rows={3} value={modular.parentLetter} onChange={(e) => updateModular({ parentLetter: e.target.value })} className={`${inputCls} resize-none leading-relaxed`} />
        </div>
        <div>
          <label className={labelCls}>잠자리 기도</label>
          <input type="text" value={modular.homePrayer} onChange={(e) => updateModular({ homePrayer: e.target.value })} className={inputCls} />
        </div>
      </section>
    </div>
  );
}