// src/utils/BlossomFontRegistry.js
// 블라썸토퍼 46종 상업용 무료 폰트 전역 레지스트리
// - 1순위: 파이썬으로 받은 로컬 /fonts/blossom-fonts.css 자동 로드 (오프라인 OK)
// - 2순위: 파이썬 실행 전에도 즉시 보이도록 Google Fonts CDN 자동 병행 로드
// - 앱 전체 구간(--blossom-app-font) 실시간 폰트 동기화

export const BLOSSOM_FONT_CATEGORIES = [
  { id: 'all', label: '전체 46종' },
  { id: 'ko_calli', label: '한글 캘리' },
  { id: 'ko_bold', label: '한글 볼드·토퍼' },
  { id: 'en_calli', label: '영문 캘리' },
  { id: 'en_fx', label: '영문 그래픽·3D' }
];

export const BLOSSOM_FONT_CATALOG = [
  // 한글 캘리그라피 (12)
  { family: 'East Sea Dokdo', ko: '동해독도 (힘있는 붓캘리)', cat: 'ko_calli', topper: 5, sample: '생일 축하해' },
  { family: 'Yeon Sung', ko: '연성체 (부드러운 붓펜)', cat: 'ko_calli', topper: 5, sample: '사랑하는 엄마' },
  { family: 'Nanum Brush Script', ko: '나눔손글씨 붓', cat: 'ko_calli', topper: 4, sample: '꽃길만 걸어요' },
  { family: 'Nanum Pen Script', ko: '나눔손글씨 펜', cat: 'ko_calli', topper: 3, sample: '오늘도 빛나는 너' },
  { family: 'Dokdo', ko: '독도체 (거친 붓터치)', cat: 'ko_calli', topper: 4, sample: '블라썸토퍼' },
  { family: 'Hi Melody', ko: '하이멜로디 (둥근 손글씨)', cat: 'ko_calli', topper: 4, sample: '우리 아기 백일' },
  { family: 'Gamja Flower', ko: '감자꽃 (아기자기 손글씨)', cat: 'ko_calli', topper: 4, sample: '행복한 하루' },
  { family: 'Poor Story', ko: '서툰이야기 (동화 감성)', cat: 'ko_calli', topper: 4, sample: '첫 돌 축하해' },
  { family: 'Single Day', ko: '싱글데이 (깔끔한 캘리)', cat: 'ko_calli', topper: 4, sample: '함께해서 행복해' },
  { family: 'Gaegu', ko: '개구 (발랄한 키즈 토퍼)', cat: 'ko_calli', topper: 4, sample: '신나는 여행' },
  { family: 'Cute Font', ko: '큐트폰트 (케이크 토퍼)', cat: 'ko_calli', topper: 4, sample: '해피 버스데이' },
  { family: 'Dongle', ko: '동글 (몽글몽글 굵은체)', cat: 'ko_calli', topper: 5, sample: '사랑해요 아빠' },

  // 한글 볼드 · 토퍼 · 에디토리얼 (10)
  { family: 'Black Han Sans', ko: '검은고딕 (볼드 토퍼 1티어)', cat: 'ko_bold', topper: 5, sample: '환갑 축하드려요' },
  { family: 'Jua', ko: '주아체 (안 끊기는 컷팅체)', cat: 'ko_bold', topper: 5, sample: '용돈 여기있어요' },
  { family: 'Do Hyeon', ko: '도현체 (레트로 볼드)', cat: 'ko_bold', topper: 5, sample: '퇴사 축하해' },
  { family: 'Gasoek One', ko: '가석원 (초극굵기 그래픽)', cat: 'ko_bold', topper: 5, sample: '대박 기원' },
  { family: 'Bagel Fat One', ko: '베이글팻원 (통통 버블팝)', cat: 'ko_bold', topper: 5, sample: '파티 타임' },
  { family: 'Moirai One', ko: '모이라이원 (아트 그래픽)', cat: 'ko_bold', topper: 4, sample: '블라썸 아틀리에' },
  { family: 'Diphylleia', ko: '디필레이아 (우아한 감성)', cat: 'ko_bold', topper: 4, sample: '감사와 축복' },
  { family: 'Hahmlet', ko: '함렛 (에디토리얼 세리프)', cat: 'ko_bold', topper: 4, sample: '결혼 기념일' },
  { family: 'Gowun Batang', ko: '고운바탕 (고급 청첩장)', cat: 'ko_bold', topper: 4, sample: '소중한 당신께' },
  { family: 'Gowun Dodum', ko: '고운돋움 (모던 깔끔체)', cat: 'ko_bold', topper: 4, sample: '블라썸토퍼 공방' },

  // 영문 캘리그라피 (12)
  { family: 'Great Vibes', ko: 'Great Vibes (웨딩·생일 1위)', cat: 'en_calli', topper: 5, sample: 'Happy Birthday' },
  { family: 'Dancing Script', ko: 'Dancing Script (경쾌한 캘리)', cat: 'en_calli', topper: 5, sample: 'Love You Forever' },
  { family: 'Pacifico', ko: 'Pacifico (두꺼운 컷팅 필기체)', cat: 'en_calli', topper: 5, sample: 'Sweet Memories' },
  { family: 'Sacramento', ko: 'Sacramento (모던 캘리)', cat: 'en_calli', topper: 4, sample: 'Blossom Atelier' },
  { family: 'Alex Brush', ko: 'Alex Brush (우아한 붓캘리)', cat: 'en_calli', topper: 5, sample: 'Happy Anniversary' },
  { family: 'Allura', ko: 'Allura (고급 기념일)', cat: 'en_calli', topper: 4, sample: 'Thank You' },
  { family: 'Parisienne', ko: 'Parisienne (프렌치 감성)', cat: 'en_calli', topper: 4, sample: 'Bonjour Paris' },
  { family: 'Satisfy', ko: 'Satisfy (빈티지 브러시)', cat: 'en_calli', topper: 5, sample: 'Best Day Ever' },
  { family: 'Caveat', ko: 'Caveat (내추럴 손글씨)', cat: 'en_calli', topper: 4, sample: 'Handmade With Love' },
  { family: 'Kaushan Script', ko: 'Kaushan (힘있는 브러시)', cat: 'en_calli', topper: 5, sample: 'Congratulations' },
  { family: 'Yellowtail', ko: 'Yellowtail (레트로 네온)', cat: 'en_calli', topper: 5, sample: 'Good Vibes Only' },
  { family: 'Lobster', ko: 'Lobster (볼드 레트로 1티어)', cat: 'en_calli', topper: 5, sample: 'Happy New Year' },

  // 영문 그래픽 · 3D · 아웃라인 이펙트 (12)
  { family: 'Bungee Shade', ko: 'Bungee Shade (3D 그림자 내장)', cat: 'en_fx', topper: 5, sample: 'PARTY TIME' },
  { family: 'Bungee Inline', ko: 'Bungee Inline (이중선 그래픽)', cat: 'en_fx', topper: 5, sample: 'HAPPY DAY' },
  { family: 'Monoton', ko: 'Monoton (다중선 네온 레트로)', cat: 'en_fx', topper: 4, sample: 'BLOSSOM' },
  { family: 'Rubik Moonrocks', ko: 'Rubik Moonrocks (아트 텍스처)', cat: 'en_fx', topper: 4, sample: 'SPARKLE' },
  { family: 'Rubik Vinyl', ko: 'Rubik Vinyl (아웃라인 그래픽)', cat: 'en_fx', topper: 5, sample: 'CELEBRATE' },
  { family: 'Rampart One', ko: 'Rampart One (3D 블록 외곽선)', cat: 'en_fx', topper: 5, sample: 'CONGRATS' },
  { family: 'Abril Fatface', ko: 'Abril Fatface (매거진 볼드)', cat: 'en_fx', topper: 5, sample: 'Atelier' },
  { family: 'Playfair Display', ko: 'Playfair Display (명품 세리프)', cat: 'en_fx', topper: 5, sample: 'Luxury Craft' },
  { family: 'Cinzel Decorative', ko: 'Cinzel Decorative (왕실 장식)', cat: 'en_fx', topper: 4, sample: 'ROYAL DAY' },
  { family: 'Fredoka', ko: 'Fredoka (통통 둥근 볼드)', cat: 'en_fx', topper: 5, sample: 'Happy 100 Days' },
  { family: 'Shrikhand', ko: 'Shrikhand (빈티지 이탤릭 볼드)', cat: 'en_fx', topper: 5, sample: 'Cheers!' },
  { family: 'Nabla', ko: 'Nabla (3D 아이소메트릭)', cat: 'en_fx', topper: 4, sample: 'SUPER STAR' }
];

const GLOBAL_FONT_STORAGE_KEY = 'blossom_global_ui_font_v1';
let fontsBooted = false;

export function ensureBlossomFontsLoaded() {
  if (typeof document === 'undefined' || fontsBooted) return;
  fontsBooted = true;

  // 1) 파이썬으로 다운로드한 로컬 폰트 CSS 자동 주입 (/fonts/blossom-fonts.css)
  if (!document.getElementById('blossom-local-fonts-css')) {
    const localLink = document.createElement('link');
    localLink.id = 'blossom-local-fonts-css';
    localLink.rel = 'stylesheet';
    localLink.href = '/fonts/blossom-fonts.css';
    document.head.appendChild(localLink);
  }

  // 2) 파이썬 실행 전에도 바로 보이도록 Google Fonts CDN 자동 백업 주입 (2개 청크 분할)
  const chunk1 = BLOSSOM_FONT_CATALOG.slice(0, 23);
  const chunk2 = BLOSSOM_FONT_CATALOG.slice(23);
  [chunk1, chunk2].forEach((chunk, idx) => {
    const id = `blossom-cdn-fonts-${idx}`;
    if (document.getElementById(id)) return;
    const params = chunk.map((f) => `family=${encodeURIComponent(f.family)}`).join('&');
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${params}&display=swap`;
    document.head.appendChild(link);
  });

  // 앱 전역 body 폰트는 건드리지 않고 블라썸 공방 내부에서만 안전하게 사용
}

export function applyGlobalAppFont(fontFamily) {
  if (typeof document === 'undefined') return;
  const clean = String(fontFamily || '').trim();
  const stack = clean ? `'${clean}', 'Gowun Dodum', -apple-system, sans-serif` : '';
  if (stack) {
    document.documentElement.style.setProperty('--blossom-app-font', stack);
    document.body.style.fontFamily = stack;
    try { localStorage.setItem(GLOBAL_FONT_STORAGE_KEY, clean); } catch (_) {}
  } else {
    document.documentElement.style.removeProperty('--blossom-app-font');
    document.body.style.fontFamily = '';
    try { localStorage.removeItem(GLOBAL_FONT_STORAGE_KEY); } catch (_) {}
  }
  window.dispatchEvent(new CustomEvent('blossom-global-font-changed', { detail: { fontFamily: clean } }));
}

export function getSavedGlobalAppFont() {
  try { return localStorage.getItem(GLOBAL_FONT_STORAGE_KEY) || ''; } catch (_) { return ''; }
}
