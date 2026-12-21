// src/components/BlossomSocialStudio.js
// 블라썸토퍼 브랜드 홍보물 디자인 스튜디오 Pro v12.0
// - 8대 채널 규격 (인스타 4:5·1:1·스토리 9:16 · 포스터 3:4 · 블로그 4:3·16:9 · 스토어 띠배너 3:1 · 모바일 쿠폰 16:10)
// - 8종 상용 레이아웃 (에디토리얼 · 매거진 · 클래스 모집 포스터 · 할인 쿠폰 티켓 · 아치 윈도우 · 2분할 비교 · 마켓/블로그 배너 · 공지/가격표/후기)
// - 공방 로고·배너 배경·누끼 투명 PNG·도안 스텝·경영OS 일정·네이버 블로그 스튜디오 4방향 유기적 연동
// - 인스타 3열 피드 그리드 미리보기 · 클립보드 이미지 복사 · 고화질 PNG 단일/일괄 저장 · 3채널 카피 자동 생성 · 홍보물 아카이브
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  Clipboard,
  Copy,
  Download,
  Eye,
  FolderOpen,
  Grid,
  Hash,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Scissors,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Type,
  Unlock,
  Upload
} from 'lucide-react';
import { buildIllustratorSvgString } from './BlossomCraftEngine';
import BlossomPhotoCutout from './BlossomPhotoCutout';
import { BUS_EVENTS_KEY } from './BlossomBusinessOS';

const BRAND_KIT_KEY = 'blossom_promo_brand_kit_v12';
const PROMO_ARCHIVE_KEY = 'blossom_promo_archive_v12';
const BLOG_DRAFT_KEY = 'blossom_naver_blog_draft_v9';

// =====================================================================
// 1. 8대 채널 규격 프리셋
// =====================================================================
const PROMO_FORMATS = [
  { id: 'ig_45', label: '인스타 피드', ratio: '4:5', w: 1080, h: 1350, channel: '인스타 카드뉴스 최적' },
  { id: 'ig_11', label: '정사각 · 마켓', ratio: '1:1', w: 1080, h: 1080, channel: '인스타·아이디어스·쿠팡' },
  { id: 'ig_story', label: '스토리 · 모바일', ratio: '9:16', w: 1080, h: 1920, channel: '스토리·카톡 안내장' },
  { id: 'poster_34', label: '모집 포스터', ratio: '3:4', w: 1080, h: 1440, channel: '당근·맘카페·공방 안내' },
  { id: 'blog_43', label: '블로그 썸네일', ratio: '4:3', w: 1200, h: 900, channel: '네이버 블로그 대표컷' },
  { id: 'blog_banner', label: '가로 배너', ratio: '16:9', w: 1600, h: 900, channel: '블로그·스토어 상단' },
  { id: 'store_wide', label: '마켓 띠배너', ratio: '3:1', w: 1500, h: 500, channel: '아이디어스·스토어 공지' },
  { id: 'coupon_card', label: '할인 쿠폰', ratio: '16:10', w: 1200, h: 750, channel: '카톡·문자 발송 티켓' }
];

// =====================================================================
// 2. 8종 상용 에디토리얼 · 커머스 레이아웃
// =====================================================================
const LAYOUT_PRESETS = [
  { id: 'editorial', label: '에디토리얼 프레임', desc: '감성 여백 + 라운드 작품 카드' },
  { id: 'magazine', label: '풀블리드 매거진', desc: '전면 사진 + 잡지 표지 타이포' },
  { id: 'class_poster', label: '클래스 모집 포스터', desc: '사진 + 일시·장소·정원·수강료 표' },
  { id: 'coupon_ticket', label: '할인 쿠폰 티켓', desc: '펀칭 절취선 + 할인율·쿠폰코드' },
  { id: 'arch_window', label: '아치 윈도우', desc: '공방 시그니처 아치 프레임' },
  { id: 'split_duo', label: '2분할 비교 (B/A)', desc: '도안 vs 완성작 2장 동시 배치' },
  { id: 'market_banner', label: '블로그·스토어 배너', desc: '좌측 카피 + 우측 작품/누끼' },
  { id: 'notice_menu', label: '가격표 · 공지 · 후기', desc: '메뉴판 가격표 / 별점 5점 후기' }
];

// =====================================================================
// 3. 6종 블라썸 아틀리에 파스텔 · 에디토리얼 컬러 팔레트
// =====================================================================
const BRAND_THEMES = [
  { id: 'warm_linen', label: '웜 리넨', bg1: '#FAF5EE', bg2: '#EFE4D6', card: '#FFFDF9', text: '#2C2623', muted: '#7A6E66', badge: '#C47B6A', line: '#DFD2C3', isDarkCanvas: false },
  { id: 'dusty_rose', label: '더스티 로즈', bg1: '#F9EFEF', bg2: '#EEDCE0', card: '#FFFDFD', text: '#352529', muted: '#856A71', badge: '#B86674', line: '#DFC5CB', isDarkCanvas: false },
  { id: 'sage_atelier', label: '세이지 그린', bg1: '#EFF4F0', bg2: '#DCE6DE', card: '#FFFFFF', text: '#243028', muted: '#64766A', badge: '#66826C', line: '#C7D6CA', isDarkCanvas: false },
  { id: 'milk_peach', label: '밀크 피치', bg1: '#FDF4EC', bg2: '#F5E1D2', card: '#FFFDFB', text: '#382922', muted: '#8A7164', badge: '#D2835F', line: '#E7CBB8', isDarkCanvas: false },
  { id: 'lavender_mist', label: '라벤더 크림', bg1: '#F4F1F8', bg2: '#E6DFF0', card: '#FFFFFF', text: '#2B2635', muted: '#756C86', badge: '#8A75A8', line: '#D2C8E2', isDarkCanvas: false },
  { id: 'espresso_dark', label: '에스프레소', bg1: '#1E1A18', bg2: '#2C2521', card: '#28221F', text: '#F6EFE8', muted: '#B8ABA2', badge: '#D08B7A', line: '#443A34', isDarkCanvas: true }
];

const FILM_FILTERS = [
  { id: 'none', label: '원본', brightness: 100, contrast: 100, saturate: 100, warmth: 0 },
  { id: 'warm_cream', label: '웜 크림', brightness: 106, contrast: 96, saturate: 95, warmth: 14 },
  { id: 'soft_pastel', label: '파스텔 소프트', brightness: 109, contrast: 92, saturate: 88, warmth: 6 },
  { id: 'crisp_craft', label: '선명한 공방컷', brightness: 103, contrast: 109, saturate: 112, warmth: 4 }
];

const STICKER_PRESETS = [
  { id: 'none', label: '없음', text: '' },
  { id: 'off20', label: '20% OFF', text: '20% OFF' },
  { id: 'earlybird', label: '얼리버드', text: '얼리버드\n특가' },
  { id: 'new', label: 'NEW', text: 'NEW\n신상' },
  { id: 'closing', label: '마감임박', text: '잔여석\n마감임박' },
  { id: 'best', label: 'BEST', text: '인기\nBEST' },
  { id: 'gimpo', label: '김포공방', text: '김포\n원데이' },
  { id: 'free_ship', label: '무료배송', text: '무료\n배송' }
];

const BADGE_QUICK_TAGS = [
  'ONE-DAY CLASS',
  'COUPON EVENT',
  'NEW ARRIVAL',
  '김포 감성 공방',
  '외부 출강 · 단체',
  'ORDER MADE',
  'REAL REVIEW',
  'NOTICE · 안내'
];

// 공방 연간 대목 자동 추천 프리셋
const SEASON_PEAK_PRESETS = [
  { id: 'parents', label: '어버이날 (5/8)', badge: 'PARENTS DAY', headline: '감사함을 담은 카네이션 토퍼 · 오브제', subcopy: '부모님께 전하는 단 하나의 수제 선물 · 예약 할인 진행중', discount: '15% OFF', code: 'THANKS15', themeId: 'dusty_rose' },
  { id: 'teachers', label: '스승의날 (5/15)', badge: 'TEACHERS DAY', headline: '선생님께 전하는 따뜻한 핸드메이드 선물', subcopy: '이름 각인 · 문구 맞춤 제작 · 선물 포장 무료 제공', discount: '3,000원', code: 'TEACHER3', themeId: 'milk_peach' },
  { id: 'kids', label: '어린이날 · 키즈', badge: 'KIDS CLASS', headline: '아이와 함께 만드는 특별한 공예 체험', subcopy: '슈링클스 키링 · 글라스아트 썬캐처 · 5세 이상 참여 가능', discount: '동반 10%', code: 'KIDS10', themeId: 'sage_atelier' },
  { id: 'christmas', label: '크리스마스 · 연말', badge: 'WINTER EDITION', headline: '겨울 감성 가득, 크리스마스 원데이 클래스', subcopy: '트리 썬캐처 · 제스모나이트 트레이 · 연말 모임 단체 환영', discount: '20% OFF', code: 'WINTER20', themeId: 'espresso_dark' },
  { id: 'grad', label: '졸업 · 입학', badge: 'NEW START', headline: '새로운 출발을 축하하는 맞춤 케이크 토퍼', subcopy: '원하는 문구·컬러 1:1 제작 · 당일 픽업 & 전국 택배', discount: '무료배송', code: 'STARTFREE', themeId: 'lavender_mist' },
  { id: 'chuseok', label: '추석 · 용돈토퍼', badge: 'HOLIDAY GIFT', headline: '센스 있는 명절 선물, 프리미엄 용돈 토퍼', subcopy: '얼리버드 사전 예약 시 고급 봉투 패키지 증정', discount: '10% OFF', code: 'CHUSEOK10', themeId: 'warm_linen' }
];

const CATEGORY_HASHTAGS = {
  glass_art: '#블라썸토퍼 #글라스아트 #김포글라스아트 #김포원데이클래스 #김포공방 #썬캐처만들기 #김포출강 #핸드메이드공방',
  jesmonite: '#블라썸토퍼 #제스모나이트 #김포제스모나이트 #테라조트레이 #김포원데이클래스 #김포공방 #답례품추천 #인테리어소품',
  ceramic_foam: '#블라썸토퍼 #발포세라믹 #발포세라믹원데이 #김포공방 #감성오브제 #김포원데이클래스 #공예자격증 #핸드메이드',
  topper: '#블라썸토퍼 #케이크토퍼 #김포토퍼 #기념일토퍼 #용돈토퍼 #환갑토퍼 #생일토퍼 #아이디어스토퍼',
  shrinkles: '#블라썸토퍼 #슈링클스 #슈링클스키링 #김포키즈클래스 #어린이체험 #외부출강 #단체체험 #김포공방',
  sublimation: '#블라썸토퍼 #승화전사 #커스텀굿즈 #포토머그컵 #답례품제작 #기업굿즈 #단체선물 #김포공방',
  clay_craft: '#블라썸토퍼 #클레이공예 #콜드포셀린 #김포공방 #감성소품 #원데이클래스 #핸드메이드선물'
};

const DEFAULT_BRAND_KIT = {
  workshopName: '블라썸토퍼',
  tagline: '손으로 전하는 감성 공방',
  handle: '@blossom_topper_',
  location: '경기도 김포시',
  blogId: 'blog.naver.com/naya9027',
  contactLine: '예약 · 출강 · 주문제작 DM / 네이버 톡톡',
  fontFamily: 'pretendard', // 'pretendard' | 'maruburi'
  accentOverride: '',
  logoPos: 'top_right', // 'top_right' | 'top_left' | 'top_center' | 'bottom_right' | 'off'
  logoScale: 100,
  logoOpacity: 95,
  logoCircle: false,
  locked: false
};

function mkSlideId() {
  return `ps_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function loadImgAsync(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// 한글·영문 혼합 자동 줄바꿈 엔진 (캔버스 텍스트 잘림·겹침 0%)
function wrapCanvasText(ctx, text, maxWidth, maxLines = 4) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    let current = '';
    const chars = Array.from(para);
    for (let i = 0; i < chars.length; i++) {
      const test = current + chars[i];
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current.trimEnd());
        current = chars[i] === ' ' ? '' : chars[i];
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length < maxLines && current) lines.push(current.trimEnd());
    if (lines.length >= maxLines) break;
  }
  return lines.slice(0, maxLines);
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawArchPath(ctx, x, y, w, h, bottomRadius = 18) {
  const rTop = w / 2;
  const br = Math.min(bottomRadius, w / 2, h / 4);
  ctx.beginPath();
  ctx.arc(x + rTop, y + rTop, rTop, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + br, y + h);
  ctx.arcTo(x, y + h, x, y + h - br, br);
  ctx.closePath();
}

function createBaseSlide(overrides = {}) {
  return {
    id: mkSlideId(),
    layout: 'editorial',
    mediaKind: 'blueprint', // 'blueprint' | 'photo' | 'cutout' | 'none'
    stepIdx: 0,
    photoSrc: '',
    photo2Src: '',
    photo2Kind: 'blueprint',
    cutoutShadow: true,
    splitLabel1: 'DRAFT · 도안',
    splitLabel2: 'FINAL · 완성작',
    badge: 'ONE-DAY CLASS',
    headline: '손으로 전하는 감성 공방',
    subcopy: '김포 블라썸토퍼 · 초보자도 100% 완성하는 원데이 클래스',
    footerNote: '',
    align: 'left', // 'left' | 'center' | 'right'
    fontScale: 100,
    stickerId: 'none',
    stickerCustom: '',
    // 클래스 모집 포스터 전용 필드
    classDate: '매주 화~토 상시 모집 (협의)',
    classPlace: '김포시 블라썸토퍼 공방',
    classQuota: '1:1 ~ 최대 4인 · 약 90분',
    classPrice: '45,000원 (재료비 포함)',
    // 할인 쿠폰 전용 필드
    couponTag: 'SPECIAL GIFT COUPON',
    couponValue: '15% OFF',
    couponUnit: '원데이 클래스 · 주문제작 할인',
    couponCode: 'BLOSSOM15',
    couponExpire: '2026.12.31 까지',
    couponTerms: '인스타 팔로우 · 재방문 고객 적용 (중복 할인 불가)',
    // 가격표 · 공지 · 후기 전용 필드
    noticeMode: 'menu', // 'menu' | 'review'
    menuRows: [
      { k: '글라스아트 썬캐처 원데이', v: '45,000원' },
      { k: '제스모나이트 트레이 원데이', v: '50,000원' },
      { k: '발포세라믹 오브제 클래스', v: '55,000원' },
      { k: '외부 출강 · 단체 체험 (10인~)', v: '별도 견적 문의' }
    ],
    reviewQuote: '처음 도전해 봤는데 선생님께서 도안부터 색 조합까지 꼼꼼하게 봐주셔서 정말 예쁜 작품을 완성했어요! 선물용으로도 최고예요.',
    reviewAuthor: '김포 원데이 클래스 수강생 후기 ★★★★★',
    // 사진 크롭 & 톤
    zoom: 100,
    offX: 0,
    offY: 0,
    ...overrides
  };
}

function buildTemplateDeck(deckId, categoryLabel = '글라스아트', projectTitle = '') {
  const name = projectTitle || `${categoryLabel} 원데이 클래스`;
  if (deckId === 'coupon_event') {
    return {
      formatId: 'coupon_card',
      slides: [
        createBaseSlide({
          layout: 'coupon_ticket',
          badge: 'COUPON EVENT',
          headline: `${categoryLabel} 감사 할인 쿠폰`,
          subcopy: '블라썸토퍼 공방 재방문 · 인스타 팔로우 특별 혜택',
          couponTag: 'BLOSSOM ATELIER VOUCHER',
          couponValue: '15% OFF',
          couponUnit: '원데이 클래스 · 맞춤 주문제작',
          couponCode: 'BLOSSOM15',
          couponExpire: '이번 달 말일까지 사용 가능',
          couponTerms: '예약 시 본 쿠폰 이미지를 DM 또는 카톡으로 제시해 주세요'
        }),
        createBaseSlide({
          layout: 'class_poster',
          badge: 'EARLY BIRD',
          headline: `${name} 얼리버드 모집`,
          subcopy: '2인 동반 예약 시 추가 할인 혜택이 적용됩니다',
          stickerId: 'earlybird',
          classPrice: '45,000원 → 38,000원'
        })
      ]
    };
  }
  if (deckId === 'new_product') {
    return {
      formatId: 'ig_45',
      slides: [
        createBaseSlide({
          layout: 'magazine',
          badge: 'NEW ARRIVAL',
          headline: `${name}`,
          subcopy: '하나뿐인 수제 감성 · 아이디어스 & 인스타 주문 오픈',
          stickerId: 'new'
        }),
        createBaseSlide({
          layout: 'arch_window',
          badge: 'HANDMADE DETAIL',
          headline: '빛과 결이 살아있는 디테일',
          subcopy: '원하시는 문구 · 컬러 조합 1:1 커스텀 제작 가능',
          align: 'center'
        }),
        createBaseSlide({
          layout: 'split_duo',
          badge: 'DRAFT TO REAL',
          headline: '자체 설계 도안에서 완성까지',
          subcopy: '블라썸토퍼 공방만의 오리지널 도안으로 정성껏 제작합니다',
          splitLabel1: 'ATELIER DRAFT',
          splitLabel2: 'COMPLETED'
        }),
        createBaseSlide({
          layout: 'notice_menu',
          badge: 'ORDER GUIDE',
          headline: '주문 · 배송 · 제작 안내',
          subcopy: '아이디어스 · 스마트스토어 · 쿠팡 · 인스타 DM',
          noticeMode: 'menu',
          menuRows: [
            { k: '제작 기간', v: '주문 확인 후 2~4일 (주말 제외)' },
            { k: '문구 · 컬러 변경', v: '1:1 맞춤 무료 상담 가능' },
            { k: '포장 안내', v: '선물용 크라프트 박스 기본 포장' },
            { k: '문의 채널', v: '@blossom_topper_ DM / 톡톡' }
          ]
        })
      ]
    };
  }
  if (deckId === 'outreach') {
    return {
      formatId: 'poster_34',
      slides: [
        createBaseSlide({
          layout: 'class_poster',
          badge: '외부 출강 · 단체',
          headline: `${categoryLabel} 기업·학교 외부 출강`,
          subcopy: '모든 재료 키트·도안·공구 전량 지참 · 맞춤형 단체 체험',
          classDate: '평일·주말 원하시는 일정 협의',
          classPlace: '김포 · 수도권 학교·기업·기관 방문',
          classQuota: '10명 ~ 100명+ 단체 맞춤 진행',
          classPrice: '인원·품목별 맞춤 견적 (세금계산서)'
        }),
        createBaseSlide({
          layout: 'notice_menu',
          badge: 'CURRICULUM',
          headline: '출강 인기 프로그램 안내',
          subcopy: '연령대와 예산에 맞춰 최적의 공예 키트를 제안해 드립니다',
          noticeMode: 'menu',
          menuRows: [
            { k: '글라스아트 썬캐처 · 무드등', v: '초등~성인 · 60~90분' },
            { k: '제스모나이트 테라조 트레이', v: '기업 워크숍 · 90분' },
            { k: '슈링클스 키링 · 지비츠', v: '유치원·초등 · 50분' },
            { k: '증빙 서류', v: '견적서 · 전자세금계산서 완비' }
          ]
        }),
        createBaseSlide({
          layout: 'notice_menu',
          badge: 'REAL REVIEW',
          headline: '출강 기관 담당자님 실제 후기',
          subcopy: '재요청률 높은 블라썸토퍼 공방 단체 체험',
          noticeMode: 'review',
          reviewQuote: '참여 인원이 많아 걱정했는데 개인별 도안과 재료가 완벽하게 세팅되어 있어 시간 안에 모두가 만족스러운 작품을 완성했습니다.',
          reviewAuthor: '기관 워크숍 · 학교 출강 담당자 후기 ★★★★★'
        })
      ]
    };
  }
  if (deckId === 'blog_thumb') {
    return {
      formatId: 'blog_43',
      slides: [
        createBaseSlide({
          layout: 'market_banner',
          badge: '김포 감성 공방',
          headline: `김포 ${categoryLabel}\n원데이 클래스 후기`,
          subcopy: '초보자도 예쁘게 완성하는 힐링 공예 · 주차 가능',
          stickerId: 'gimpo'
        })
      ]
    };
  }
  if (deckId === 'store_banner') {
    return {
      formatId: 'store_wide',
      slides: [
        createBaseSlide({
          layout: 'market_banner',
          badge: 'BLOSSOM EVENT',
          headline: '스토어 알림받기 · 첫 구매 즉시 할인',
          subcopy: '정성 담은 핸드메이드 토퍼 & 공예 소품 · 안전한 꼼꼼 포장 발송',
          stickerId: 'free_ship'
        })
      ]
    };
  }
  if (deckId === 'review_card') {
    return {
      formatId: 'ig_45',
      slides: [
        createBaseSlide({
          layout: 'notice_menu',
          badge: 'REAL REVIEW',
          headline: '수강생님의 소중한 후기',
          subcopy: '김포 블라썸토퍼 공방 · 원데이 클래스',
          noticeMode: 'review'
        })
      ]
    };
  }
  // default: oneday_class 3-card set
  return {
    formatId: 'ig_45',
    slides: [
      createBaseSlide({
        layout: 'editorial',
        badge: 'ONE-DAY CLASS',
        headline: `${name}`,
        subcopy: '나만의 색감으로 완성하는 힐링 공예 · 초보자 100% 가능',
        stickerId: 'gimpo'
      }),
      createBaseSlide({
        layout: 'arch_window',
        badge: 'WORKSHOP POINT',
        headline: '세상에 하나뿐인 내 작품',
        subcopy: '공방 자체 도안 + 프리미엄 재료 제공 · 당일 바로 픽업',
        align: 'center'
      }),
      createBaseSlide({
        layout: 'class_poster',
        badge: 'BOOKING OPEN',
        headline: '클래스 일정 및 수강 안내',
        subcopy: '편하신 날짜로 1:1 ~ 소수정예 예약 가능합니다',
        classDate: '매주 화~토 오전/오후 (협의)',
        classPlace: '김포시 블라썸토퍼 공방',
        classQuota: '1:1 ~ 최대 4인 · 약 90분',
        classPrice: '45,000원 (모든 재료 포함)'
      })
    ]
  };
}

export default function BlossomSocialStudio({
  project,
  categoryId = 'glass_art',
  categoryLabel = '글라스아트',
  workflow = 'glass',
  logoDataUrl = '',
  onUpdateLogo,
  onOpenBlog,
  isDark = false,
  onNotify
}) {
  const steps = project?.steps || [];

  // 1. 브랜드 키트 (localStorage 영구 저장 + 마스터 잠금)
  const [brandKit, setBrandKit] = useState(() => ({
    ...DEFAULT_BRAND_KIT,
    ...loadJson(BRAND_KIT_KEY, {})
  }));
  useEffect(() => {
    try { localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(brandKit)); } catch (_) {}
  }, [brandKit]);

  // 2. 규격 · 테마 · 배경 배너 · 사진 필터
  const [formatId, setFormatId] = useState('ig_45');
  const [themeId, setThemeId] = useState('warm_linen');
  const [bannerBgSrc, setBannerBgSrc] = useState('');
  const [bannerBgName, setBannerBgName] = useState('');
  const [bannerTintOpacity, setBannerTintOpacity] = useState(55);
  const [bannerBlurPx, setBannerBlurPx] = useState(0);

  const [photoFilter, setPhotoFilter] = useState({ brightness: 100, contrast: 100, saturate: 100, warmth: 0 });
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [gridPreviewMode, setGridPreviewMode] = useState(false);

  // 3. 멀티 슬라이드 카드 덱
  const [slides, setSlides] = useState(() => buildTemplateDeck('oneday_class', categoryLabel, project?.title).slides);
  const [activeIdx, setActiveIdx] = useState(0);

  // 4. 좌측 편집 탭 & 모바일 뷰
  const [leftTab, setLeftTab] = useState('design'); // 'design' | 'media' | 'brand' | 'copy'
  const [mobilePanel, setMobilePanel] = useState('edit'); // 'edit' | 'preview'
  const [copyChannel, setCopyChannel] = useState('insta'); // 'insta' | 'blog' | 'kakao'
  const [copiedFlag, setCopiedFlag] = useState('');

  // 5. 누끼 모달 · 경영OS 일정 연동 · 아카이브 보관함
  const [cutoutOpen, setCutoutOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveName, setArchiveName] = useState('');
  const [savedDecks, setSavedDecks] = useState(() => {
    const arr = loadJson(PROMO_ARCHIVE_KEY, []);
    return Array.isArray(arr) ? arr : [];
  });
  const [gridThumbs, setGridThumbs] = useState([]);

  // File refs
  const mainPhotoRef = useRef(null);
  const splitPhoto2Ref = useRef(null);
  const logoInputRef = useRef(null);
  const bannerBgInputRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const imgCacheRef = useRef(new Map());

  const fmt = PROMO_FORMATS.find((f) => f.id === formatId) || PROMO_FORMATS[0];
  const baseThm = BRAND_THEMES.find((t) => t.id === themeId) || BRAND_THEMES[0];
  const thm = useMemo(() => ({
    ...baseThm,
    badge: brandKit.accentOverride || baseThm.badge
  }), [baseThm, brandKit.accentOverride]);

  const safeIdx = Math.min(activeIdx, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeIdx] || slides[0];

  // 경영 OS 등록 일정 불러오기
  const businessEvents = useMemo(() => {
    const arr = loadJson(BUS_EVENTS_KEY, []);
    return Array.isArray(arr) ? arr.slice(0, 12) : [];
  }, [leftTab]);

  const updateSlide = useCallback((patch) => {
    setSlides((prev) => prev.map((sl, i) => (i === safeIdx ? { ...sl, ...patch } : sl)));
  }, [safeIdx]);

  const updateBrand = (patch) => {
    if (brandKit.locked && !('locked' in patch)) {
      return onNotify?.('브랜드 키트가 잠금 상태입니다. 자물쇠를 풀어 수정해 주세요.');
    }
    setBrandKit((prev) => ({ ...prev, ...patch }));
  };

  const applyTemplateDeck = (deckId) => {
    const built = buildTemplateDeck(deckId, categoryLabel, project?.title);
    setFormatId(built.formatId);
    setSlides(built.slides);
    setActiveIdx(0);
    onNotify?.('홍보물 세트 템플릿을 불러왔습니다.');
  };

  const applySeasonPeak = (sp) => {
    setThemeId(sp.themeId);
    updateSlide({
      badge: sp.badge,
      headline: sp.headline,
      subcopy: sp.subcopy,
      couponValue: sp.discount,
      couponCode: sp.code
    });
    onNotify?.(`[${sp.label}] 시즌 대목 카피·팔레트를 적용했습니다.`);
  };

  const applyBusinessEventToSlide = (ev) => {
    if (!ev) return;
    const dateTxt = `${ev.date || ''}${ev.time ? ` ${ev.time}` : ''}`.trim() || '일정 협의';
    const priceTxt = ev.price ? `${Number(ev.price).toLocaleString()}원` : '재료비 포함 (문의)';
    const quotaTxt = ev.headcount ? `정원 ${ev.headcount}명 · 소수정예` : '1:1 ~ 최대 4인';
    updateSlide({
      layout: 'class_poster',
      badge: ev.type === 'outreach' ? '외부 출강 · 단체' : ev.type === 'cert' ? '자격증반 모집' : 'ONE-DAY CLASS',
      headline: ev.title || `${categoryLabel} 원데이 클래스`,
      subcopy: ev.memo || `${brandKit.location} ${brandKit.workshopName} · 사전 예약 모집`,
      classDate: dateTxt,
      classPlace: ev.location || `${brandKit.location} ${brandKit.workshopName}`,
      classQuota: quotaTxt,
      classPrice: priceTxt
    });
    onNotify?.(`경영OS 일정 [${ev.title}] 정보를 모집 포스터에 자동 채웠습니다!`);
  };

  const addSlide = (overrides = {}) => {
    const next = createBaseSlide({
      layout: activeSlide?.layout || 'editorial',
      stepIdx: Math.min(Math.max(0, steps.length - 1), slides.length),
      badge: `SLIDE ${String(slides.length + 1).padStart(2, '0')}`,
      headline: project?.title || `${categoryLabel} 홍보 카드`,
      subcopy: `${brandKit.location} ${brandKit.workshopName}`,
      ...overrides
    });
    setSlides((prev) => [...prev, next]);
    setActiveIdx(slides.length);
  };

  const duplicateSlide = (idx) => {
    const src = slides[idx];
    if (!src) return;
    const copy = { ...src, id: mkSlideId() };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setActiveIdx(idx + 1);
  };

  const moveSlide = (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [m] = next.splice(idx, 1);
      next.splice(target, 0, m);
      return next;
    });
    setActiveIdx(target);
  };

  const deleteSlide = (idx) => {
    if (slides.length <= 1) return onNotify?.('최소 1장의 카드는 유지되어야 합니다.');
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx(Math.max(0, idx - 1));
  };

  // 미디어 이미지 로더 (사진 · 누끼 · 도안 SVG · 배너 · 로고 캐싱)
  const loadCachedImg = useCallback(async (key, src) => {
    if (!src) return null;
    if (imgCacheRef.current.has(key)) return imgCacheRef.current.get(key);
    const im = await loadImgAsync(src);
    if (im) imgCacheRef.current.set(key, im);
    return im;
  }, []);

  const getBlueprintImg = useCallback(async (stepIdx = 0) => {
    if (!project) return null;
    const sIdx = Math.max(0, Math.min(Math.max(0, steps.length - 1), stepIdx));
    const cacheKey = `bp_${project.id}_${sIdx}_${project.updatedAt || ''}`;
    if (imgCacheRef.current.has(cacheKey)) return imgCacheRef.current.get(cacheKey);
    const svgStr = buildIllustratorSvgString({
      project,
      stepIdx: sIdx,
      logoDataUrl: '',
      mirrorMode: 'none',
      includeGrid: false,
      includeDims: false,
      includePartNumbers: false
    });
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
    const im = await loadImgAsync(url);
    if (im) imgCacheRef.current.set(cacheKey, im);
    return im;
  }, [project, steps.length]);

  const getMediaForSlot = useCallback(async (kind, photoSrc, stepIdx) => {
    if (kind === 'none') return null;
    if ((kind === 'photo' || kind === 'cutout') && photoSrc) {
      return loadCachedImg(photoSrc.slice(0, 80) + photoSrc.length, photoSrc);
    }
    return getBlueprintImg(stepIdx);
  }, [loadCachedImg, getBlueprintImg]);

  // =====================================================================
  // 고해상도 2D Canvas 상용 홍보물 렌더링 엔진 (8종 레이아웃 · 전 규격 완벽 대응)
  // =====================================================================
  const renderSlideToCanvas = useCallback(async (canvasEl, sl, { includeGuide = false } = {}) => {
    if (!canvasEl || !sl) return;
    const W = fmt.w;
    const H = fmt.h;
    if (canvasEl.width !== W || canvasEl.height !== H) {
      canvasEl.width = W;
      canvasEl.height = H;
    }
    const ctx = canvasEl.getContext('2d');
    const S = Math.min(W, H);
    const isWide = W / H >= 1.45;
    const isUltraWide = W / H >= 2.2;
    const fontCss = brandKit.fontFamily === 'maruburi'
      ? "'MaruBuri', 'Noto Serif KR', Georgia, serif"
      : "'Pretendard', 'Malgun Gothic', sans-serif";
    const fontScale = (Number(sl.fontScale) || 100) / 100;
    const filterStr = `brightness(${photoFilter.brightness}%) contrast(${photoFilter.contrast}%) saturate(${photoFilter.saturate}%) sepia(${photoFilter.warmth}%)`;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. 베이스 파스텔 그라데이션
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, thm.bg1);
    bgGrad.addColorStop(1, thm.bg2);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 1-b. 업로드된 공방 배너 배경 이미지 합성
    if (bannerBgSrc) {
      const bgIm = await loadCachedImg(`bg_${bannerBgSrc.length}`, bannerBgSrc);
      if (bgIm) {
        ctx.save();
        if (bannerBlurPx > 0) ctx.filter = `blur(${bannerBlurPx}px)`;
        const fit = Math.max(W / bgIm.width, H / bgIm.height) * 1.06;
        const dw = bgIm.width * fit;
        const dh = bgIm.height * fit;
        ctx.drawImage(bgIm, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();

        // 가독성 틴트 오버레이
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.95, bannerTintOpacity / 100));
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    } else {
      // 미세 감성 오가닉 오브 글로우
      ctx.save();
      const rad1 = ctx.createRadialGradient(W * 0.85, H * 0.14, 0, W * 0.85, H * 0.14, S * 0.52);
      rad1.addColorStop(0, `${thm.badge}1A`);
      rad1.addColorStop(1, 'transparent');
      ctx.fillStyle = rad1;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 공통 이미지 드로잉 헬퍼 (커버/누끼 자동 처리 + 톤 보정 + 소프트 드롭 섀도우)
    const drawFittedMedia = (im, x, y, w, h, kind, clipFn = null, zoomPct = 100, ox = 0, oy = 0, cutoutShadow = true) => {
      if (!im) {
        // 빈 플레이스홀더 안내
        ctx.save();
        if (clipFn) clipFn();
        else drawRoundedRectPath(ctx, x, y, w, h, 24);
        ctx.clip();
        ctx.fillStyle = thm.isDarkCanvas ? 'rgba(255,255,255,0.04)' : 'rgba(44,38,35,0.04)';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = thm.muted;
        ctx.font = `600 ${Math.round(S * 0.026)}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('사진 · 누끼 · 도안을 올려주세요', x + w / 2, y + h / 2);
        ctx.restore();
        return;
      }
      ctx.save();
      if (clipFn) clipFn();
      else drawRoundedRectPath(ctx, x, y, w, h, 24);
      ctx.clip();

      const z = (Number(zoomPct) || 100) / 100;
      const isContain = kind === 'cutout' || kind === 'blueprint';
      const scFit = (isContain
        ? Math.min((w * 0.86) / im.width, (h * 0.86) / im.height)
        : Math.max(w / im.width, h / im.height)) * z;
      const dw = im.width * scFit;
      const dh = im.height * scFit;
      const dx = x + (w - dw) / 2 + (Number(ox) || 0) * (w / 100);
      const dy = y + (h - dh) / 2 + (Number(oy) || 0) * (h / 100);

      if (kind === 'cutout' && cutoutShadow) {
        ctx.shadowColor = 'rgba(30, 22, 18, 0.24)';
        ctx.shadowBlur = Math.round(S * 0.032);
        ctx.shadowOffsetY = Math.round(S * 0.014);
      }
      ctx.filter = filterStr;
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    };

    // 공통 배지 알약 드로잉
    const drawBadgePill = (txt, x, y, alignMode = 'left', customBg = thm.badge) => {
      if (!txt) return { w: 0, h: 0 };
      const fs = Math.round(S * (isUltraWide ? 0.044 : 0.024));
      ctx.save();
      ctx.font = `700 ${fs}px ${fontCss}`;
      const padX = Math.round(fs * 0.95);
      const bh = Math.round(fs * 2.05);
      const bw = ctx.measureText(txt).width + padX * 2;
      const bx = alignMode === 'center' ? x - bw / 2 : alignMode === 'right' ? x - bw : x;
      ctx.fillStyle = customBg;
      drawRoundedRectPath(ctx, bx, y, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + bw / 2, y + bh / 2 + 1);
      ctx.restore();
      return { w: bw, h: bh };
    };

    // 공통 스티커 스탬프 (20% OFF, 얼리버드, NEW 등)
    const drawPromoSticker = (cx, cy) => {
      const stObj = STICKER_PRESETS.find((s) => s.id === sl.stickerId);
      const labelTxt = sl.stickerCustom?.trim() || stObj?.text || '';
      if (!labelTxt) return;
      const r = Math.round(S * (isUltraWide ? 0.13 : 0.082));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.14);
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = thm.badge;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(2, Math.round(r * 0.04));
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const lines = labelTxt.split('\n').slice(0, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const fs = Math.round(r * (lines.length > 1 ? 0.34 : 0.38));
      ctx.font = `800 ${fs}px ${fontCss}`;
      if (lines.length === 1) {
        ctx.fillText(lines[0], 0, 1);
      } else {
        ctx.fillText(lines[0], 0, -fs * 0.58);
        ctx.fillText(lines[1], 0, fs * 0.62);
      }
      ctx.restore();
    };

    // 공통 업로드 로고 오버레이
    const drawBrandLogoOverlay = async (padX, padY) => {
      if (brandKit.logoPos === 'off') return;
      const logoIm = logoDataUrl ? await loadCachedImg(`logo_${logoDataUrl.length}`, logoDataUrl) : null;
      const scaleMul = (Number(brandKit.logoScale) || 100) / 100;
      const alpha = Math.max(0.15, Math.min(1, (Number(brandKit.logoOpacity) || 95) / 100));

      ctx.save();
      ctx.globalAlpha = alpha;
      if (logoIm) {
        const targetH = Math.round(S * (isUltraWide ? 0.11 : 0.062) * scaleMul);
        const targetW = Math.min(W * 0.32, Math.round((logoIm.width / Math.max(1, logoIm.height)) * targetH));
        let lx = W - padX - targetW;
        let ly = padY;
        if (brandKit.logoPos === 'top_left') { lx = padX; ly = padY; }
        else if (brandKit.logoPos === 'top_center') { lx = (W - targetW) / 2; ly = padY; }
        else if (brandKit.logoPos === 'bottom_right') { lx = W - padX - targetW; ly = H - padY - targetH; }

        if (brandKit.logoCircle) {
          const diam = Math.max(targetW, targetH) * 1.12;
          const cx = lx + targetW / 2;
          const cy = ly + targetH / 2;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx, cy, diam / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, diam / 2 - 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(logoIm, cx - targetW / 2, cy - targetH / 2, targetW, targetH);
          ctx.restore();
        } else {
          ctx.drawImage(logoIm, lx, ly, targetW, targetH);
        }
      } else {
        // 로고 미업로드 시 정갈한 텍스트 브랜드 워터마크
        const fs = Math.round(S * (isUltraWide ? 0.04 : 0.024) * scaleMul);
        ctx.font = `700 ${fs}px ${fontCss}`;
        ctx.fillStyle = sl.layout === 'magazine' ? '#FFFFFF' : thm.text;
        ctx.textBaseline = 'middle';
        const txt = brandKit.handle || '@blossom_topper_';
        if (brandKit.logoPos === 'top_left') { ctx.textAlign = 'left'; ctx.fillText(txt, padX, padY + fs); }
        else if (brandKit.logoPos === 'top_center') { ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, padY + fs); }
        else if (brandKit.logoPos === 'bottom_right') { ctx.textAlign = 'right'; ctx.fillText(txt, W - padX, H - padY - fs * 0.6); }
        else { ctx.textAlign = 'right'; ctx.fillText(txt, W - padX, padY + fs); }
      }
      ctx.restore();
    };

    const mainImg = await getMediaForSlot(sl.mediaKind, sl.photoSrc, sl.stepIdx);
    const padX = Math.round(W * (isUltraWide ? 0.045 : 0.072));
    const padY = Math.round(H * (isUltraWide ? 0.09 : 0.055));

    // =================================================================
    // LAYOUT 1: 풀블리드 매거진 (magazine)
    // =================================================================
    if (sl.layout === 'magazine') {
      drawFittedMedia(mainImg, 0, 0, W, H, sl.mediaKind, () => { ctx.beginPath(); ctx.rect(0, 0, W, H); }, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);

      // 상/하단 가독성 시네마틱 스크림
      const topScrim = ctx.createLinearGradient(0, 0, 0, H * 0.28);
      topScrim.addColorStop(0, 'rgba(20,16,14,0.48)');
      topScrim.addColorStop(1, 'transparent');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, W, H * 0.28);

      const botScrim = ctx.createLinearGradient(0, H * 0.42, 0, H);
      botScrim.addColorStop(0, 'transparent');
      botScrim.addColorStop(0.55, 'rgba(20,16,14,0.58)');
      botScrim.addColorStop(1, 'rgba(18,14,12,0.88)');
      ctx.fillStyle = botScrim;
      ctx.fillRect(0, H * 0.42, W, H * 0.58);

      // 매거진 마스트헤드 라인
      drawBadgePill(sl.badge, padX, padY, 'left');
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, padY + Math.round(S * 0.08));
      ctx.lineTo(W - padX, padY + Math.round(S * 0.08));
      ctx.stroke();

      // 하단 매거진 헤드라인 & 서브카피
      const hSize = Math.round(S * 0.058 * fontScale);
      const sSize = Math.round(S * 0.029 * fontScale);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${hSize}px ${fontCss}`;
      const hLines = wrapCanvasText(ctx, sl.headline, W - padX * 2, 3);
      ctx.font = `500 ${sSize}px ${fontCss}`;
      const sLines = wrapCanvasText(ctx, sl.subcopy, W - padX * 2, 2);

      const totalBlockH = hLines.length * (hSize * 1.24) + sLines.length * (sSize * 1.45) + Math.round(S * 0.07);
      let cy = H - padY - totalBlockH;
      const tx = sl.align === 'center' ? W / 2 : sl.align === 'right' ? W - padX : padX;
      ctx.textAlign = sl.align;
      ctx.textBaseline = 'top';

      ctx.font = `800 ${hSize}px ${fontCss}`;
      ctx.fillStyle = '#FFFFFF';
      hLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += hSize * 1.24; });
      cy += Math.round(S * 0.014);

      ctx.font = `500 ${sSize}px ${fontCss}`;
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      sLines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += sSize * 1.45; });

      // 하단 공방 푸터
      ctx.font = `600 ${Math.round(S * 0.022)}px ${fontCss}`;
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.fillText(sl.footerNote || `${brandKit.location} ${brandKit.workshopName} · ${brandKit.handle}`, tx, H - padY - Math.round(S * 0.026));

      drawPromoSticker(W - padX - Math.round(S * 0.08), padY + Math.round(S * 0.19));
      await drawBrandLogoOverlay(padX, padY);
    }

    // =================================================================
    // LAYOUT 2: 할인 쿠폰 · 이벤트 티켓 (coupon_ticket)
    // =================================================================
    else if (sl.layout === 'coupon_ticket') {
      const mX = Math.round(W * 0.065);
      const mY = Math.round(H * (isWide ? 0.1 : 0.14));
      const tW = W - mX * 2;
      const tH = H - mY * 2;
      const notchR = Math.round(S * 0.042);

      // 티켓 카드 + 좌우 반원 펀칭 노치
      ctx.save();
      ctx.shadowColor = 'rgba(44, 38, 35, 0.15)';
      ctx.shadowBlur = 34;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = thm.card;
      drawRoundedRectPath(ctx, mX, mY, tW, tH, 32);
      ctx.fill();
      ctx.restore();

      // 내부 헤어라인 보더
      ctx.save();
      ctx.strokeStyle = `${thm.badge}55`;
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, mX + 16, mY + 16, tW - 32, tH - 32, 22);
      ctx.stroke();
      ctx.restore();

      if (isWide) {
        // 가로 티켓: 좌측(66%) 할인 혜택 / 점선 절취선 / 우측(34%) 쿠폰코드·바코드
        const splitX = mX + Math.round(tW * 0.65);

        // 상/하단 반원 노치 (배경색으로 깔끔하게 펀칭)
        ctx.fillStyle = thm.bg1;
        ctx.beginPath(); ctx.arc(splitX, mY, notchR, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = thm.bg2;
        ctx.beginPath(); ctx.arc(splitX, mY + tH, notchR, 0, Math.PI * 2); ctx.fill();

        // 세로 점선 절취선
        ctx.save();
        ctx.strokeStyle = thm.line;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(splitX, mY + notchR + 12);
        ctx.lineTo(splitX, mY + tH - notchR - 12);
        ctx.stroke();
        ctx.restore();

        // 좌측 할인 정보
        const lx = mX + Math.round(tW * 0.055);
        drawBadgePill(sl.couponTag || 'SPECIAL COUPON', lx, mY + Math.round(tH * 0.11), 'left');

        const valSize = Math.round(tH * 0.22 * fontScale);
        ctx.fillStyle = thm.badge;
        ctx.font = `900 ${valSize}px ${fontCss}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(sl.couponValue || '15% OFF', lx, mY + Math.round(tH * 0.25));

        const hSize = Math.round(tH * 0.072 * fontScale);
        ctx.fillStyle = thm.text;
        ctx.font = `800 ${hSize}px ${fontCss}`;
        const hLines = wrapCanvasText(ctx, sl.headline, splitX - lx - 36, 2);
        let ty = mY + Math.round(tH * 0.54);
        hLines.forEach((ln) => { ctx.fillText(ln, lx, ty); ty += hSize * 1.25; });

        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${Math.round(tH * 0.042)}px ${fontCss}`;
        const tLines = wrapCanvasText(ctx, sl.couponTerms || sl.subcopy, splitX - lx - 36, 2);
        tLines.forEach((ln) => { ctx.fillText(ln, lx, ty + 6); ty += Math.round(tH * 0.058); });

        // 우측 스텁: 쿠폰 코드 · 유효기간 · 바코드 장식
        const rx = splitX + (mX + tW - splitX) / 2;
        const rInnerW = (mX + tW - splitX) - 56;
        ctx.textAlign = 'center';
        ctx.fillStyle = thm.muted;
        ctx.font = `700 ${Math.round(tH * 0.036)}px ${fontCss}`;
        ctx.fillText(brandKit.workshopName, rx, mY + Math.round(tH * 0.15));

        // 쿠폰 코드 박스
        const cbY = mY + Math.round(tH * 0.28);
        const cbH = Math.round(tH * 0.18);
        ctx.fillStyle = `${thm.badge}18`;
        drawRoundedRectPath(ctx, rx - rInnerW / 2, cbY, rInnerW, cbH, 14);
        ctx.fill();
        ctx.strokeStyle = thm.badge;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = thm.badge;
        ctx.font = `800 ${Math.round(tH * 0.068)}px monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillText(sl.couponCode || 'BLOSSOM15', rx, cbY + cbH / 2 + 1);

        ctx.textBaseline = 'top';
        ctx.fillStyle = thm.text;
        ctx.font = `700 ${Math.round(tH * 0.038)}px ${fontCss}`;
        ctx.fillText(sl.couponExpire || '2026.12.31 까지', rx, cbY + cbH + Math.round(tH * 0.06));

        // 심미적 바코드 장식
        const barY = mY + Math.round(tH * 0.68);
        const barH = Math.round(tH * 0.16);
        const barW = Math.round(rInnerW * 0.84);
        const barX0 = rx - barW / 2;
        ctx.fillStyle = thm.text;
        ctx.globalAlpha = 0.72;
        const pat = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 1, 4, 1, 2, 3];
        const sumU = pat.reduce((a, b) => a + b, 0);
        let bx = barX0;
        pat.forEach((u, idx) => {
          const wBar = (u / sumU) * barW;
          if (idx % 2 === 0) ctx.fillRect(bx, barY, Math.max(2, wBar * 0.85), barH);
          bx += wBar;
        });
        ctx.globalAlpha = 1;
      } else {
        // 세로/정사각 티켓: 상단(62%) 할인 혜택 / 가로 점선 절취선 / 하단(38%) 코드·조건·바코드
        const splitY = mY + Math.round(tH * 0.61);

        ctx.fillStyle = thm.bg1;
        ctx.beginPath(); ctx.arc(mX, splitY, notchR, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = thm.bg2;
        ctx.beginPath(); ctx.arc(mX + tW, splitY, notchR, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.strokeStyle = thm.line;
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(mX + notchR + 14, splitY);
        ctx.lineTo(mX + tW - notchR - 14, splitY);
        ctx.stroke();
        ctx.restore();

        const cx = W / 2;
        drawBadgePill(sl.couponTag || 'SPECIAL COUPON', cx, mY + Math.round(tH * 0.08), 'center');

        const valSize = Math.round(S * 0.145 * fontScale);
        ctx.fillStyle = thm.badge;
        ctx.font = `900 ${valSize}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(sl.couponValue || '15% OFF', cx, mY + Math.round(tH * 0.18));

        ctx.fillStyle = thm.muted;
        ctx.font = `700 ${Math.round(S * 0.03)}px ${fontCss}`;
        ctx.fillText(sl.couponUnit || '원데이 클래스 · 주문제작 할인', cx, mY + Math.round(tH * 0.35));

        const hSize = Math.round(S * 0.046 * fontScale);
        ctx.fillStyle = thm.text;
        ctx.font = `800 ${hSize}px ${fontCss}`;
        const hLines = wrapCanvasText(ctx, sl.headline, tW - 96, 2);
        let ty = mY + Math.round(tH * 0.43);
        hLines.forEach((ln) => { ctx.fillText(ln, cx, ty); ty += hSize * 1.24; });

        // 하단 스텁
        const codeBoxW = Math.round(tW * 0.62);
        const codeBoxH = Math.round(tH * 0.095);
        const codeBoxY = splitY + Math.round(tH * 0.055);
        ctx.fillStyle = `${thm.badge}18`;
        drawRoundedRectPath(ctx, cx - codeBoxW / 2, codeBoxY, codeBoxW, codeBoxH, 16);
        ctx.fill();
        ctx.strokeStyle = thm.badge;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = thm.badge;
        ctx.font = `800 ${Math.round(S * 0.042)}px monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillText(`CODE : ${sl.couponCode || 'BLOSSOM15'}`, cx, codeBoxY + codeBoxH / 2 + 1);

        ctx.textBaseline = 'top';
        ctx.fillStyle = thm.text;
        ctx.font = `700 ${Math.round(S * 0.028)}px ${fontCss}`;
        ctx.fillText(`유효기간 · ${sl.couponExpire || '이번 달 말일까지'}`, cx, codeBoxY + codeBoxH + Math.round(tH * 0.032));

        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${Math.round(S * 0.024)}px ${fontCss}`;
        const termLines = wrapCanvasText(ctx, sl.couponTerms || brandKit.contactLine, tW - 96, 2);
        let termY = codeBoxY + codeBoxH + Math.round(tH * 0.082);
        termLines.forEach((ln) => { ctx.fillText(ln, cx, termY); termY += Math.round(S * 0.034); });

        ctx.font = `700 ${Math.round(S * 0.024)}px ${fontCss}`;
        ctx.fillStyle = thm.muted;
        ctx.fillText(`${brandKit.location} ${brandKit.workshopName} · ${brandKit.handle}`, cx, mY + tH - Math.round(tH * 0.055));
      }
      await drawBrandLogoOverlay(padX, Math.round(mY * 0.35));
    }

    // =================================================================
    // LAYOUT 3: 원데이 · 출강 모집 포스터 (class_poster)
    // =================================================================
    else if (sl.layout === 'class_poster') {
      drawBadgePill(sl.badge || 'ONE-DAY CLASS', padX, padY, 'left');
      await drawBrandLogoOverlay(padX, padY);

      const topY = padY + Math.round(S * 0.075);
      const hSize = Math.round(S * (isWide ? 0.054 : 0.05) * fontScale);
      const sSize = Math.round(S * (isWide ? 0.028 : 0.027) * fontScale);

      if (isWide) {
        // 가로 포스터: 좌측 사진 / 우측 타이틀 + 4칸 정보표 + CTA 바
        const imgW = Math.round((W - padX * 2) * 0.44);
        const imgH = H - topY - padY;
        ctx.save();
        ctx.shadowColor = 'rgba(44,38,35,0.12)';
        ctx.shadowBlur = 24;
        ctx.fillStyle = thm.card;
        drawRoundedRectPath(ctx, padX, topY, imgW, imgH, 26);
        ctx.fill();
        ctx.restore();
        drawFittedMedia(mainImg, padX, topY, imgW, imgH, sl.mediaKind, null, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);

        const rx = padX + imgW + Math.round(W * 0.035);
        const rw = W - padX - rx;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = thm.text;
        ctx.font = `800 ${hSize}px ${fontCss}`;
        let cy = topY + 6;
        wrapCanvasText(ctx, sl.headline, rw, 2).forEach((ln) => { ctx.fillText(ln, rx, cy); cy += hSize * 1.2; });
        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${sSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.subcopy, rw, 2).forEach((ln) => { ctx.fillText(ln, rx, cy + 4); cy += sSize * 1.38; });

        const gridY = cy + Math.round(H * 0.035);
        const ctaH = Math.round(H * 0.095);
        const gridH = H - padY - ctaH - gridY - 14;
        const infoRows = [
          { k: '일시', v: sl.classDate },
          { k: '장소', v: sl.classPlace },
          { k: '인원 · 시간', v: sl.classQuota },
          { k: '수강료', v: sl.classPrice }
        ];
        const cellW = (rw - 12) / 2;
        const cellH = Math.max(60, (gridH - 12) / 2);
        infoRows.forEach((ir, idx) => {
          const cx0 = rx + (idx % 2) * (cellW + 12);
          const cy0 = gridY + Math.floor(idx / 2) * (cellH + 12);
          ctx.fillStyle = thm.card;
          drawRoundedRectPath(ctx, cx0, cy0, cellW, cellH, 16);
          ctx.fill();
          ctx.strokeStyle = thm.line;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = thm.badge;
          ctx.font = `800 ${Math.round(S * 0.024)}px ${fontCss}`;
          ctx.fillText(ir.k, cx0 + 18, cy0 + 14);
          ctx.fillStyle = thm.text;
          ctx.font = `700 ${Math.round(S * 0.026)}px ${fontCss}`;
          wrapCanvasText(ctx, ir.v, cellW - 36, 2).forEach((ln, li) => {
            ctx.fillText(ln, cx0 + 18, cy0 + 14 + Math.round(S * 0.038) + li * Math.round(S * 0.032));
          });
        });

        const ctaY = H - padY - ctaH;
        ctx.fillStyle = thm.badge;
        drawRoundedRectPath(ctx, rx, ctaY, rw, ctaH, 16);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${Math.round(S * 0.028)}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sl.footerNote || `${brandKit.contactLine} · ${brandKit.handle}`, rx + rw / 2, ctaY + ctaH / 2 + 1);
      } else {
        // 세로/정사각 모집 포스터
        const fw = W - padX * 2;
        let cy = topY;
        ctx.textAlign = sl.align;
        ctx.textBaseline = 'top';
        const tx = sl.align === 'center' ? W / 2 : sl.align === 'right' ? W - padX : padX;

        ctx.fillStyle = thm.text;
        ctx.font = `800 ${hSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.headline, fw, 2).forEach((ln) => { ctx.fillText(ln, tx, cy); cy += hSize * 1.22; });
        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${sSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.subcopy, fw, 2).forEach((ln) => { ctx.fillText(ln, tx, cy + 4); cy += sSize * 1.38; });

        const imgY = cy + Math.round(H * 0.02);
        const infoCardH = Math.round(H * 0.22);
        const ctaH = Math.round(H * 0.062);
        const imgH = Math.max(Math.round(H * 0.28), H - padY - ctaH - infoCardH - imgY - Math.round(H * 0.036));

        ctx.save();
        ctx.shadowColor = 'rgba(44,38,35,0.12)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = thm.card;
        drawRoundedRectPath(ctx, padX, imgY, fw, imgH, 28);
        ctx.fill();
        ctx.restore();
        drawFittedMedia(mainImg, padX, imgY, fw, imgH, sl.mediaKind, null, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
        drawPromoSticker(padX + fw - Math.round(S * 0.085), imgY + Math.round(S * 0.085));

        // 4칸 클래스 정보 카드
        const infoY = imgY + imgH + Math.round(H * 0.02);
        const gap = 14;
        const cw = (fw - gap) / 2;
        const ch = (infoCardH - gap) / 2;
        const infoRows = [
          { k: 'DATE · 일시', v: sl.classDate },
          { k: 'PLACE · 장소', v: sl.classPlace },
          { k: 'CLASS · 인원/시간', v: sl.classQuota },
          { k: 'PRICE · 수강료', v: sl.classPrice }
        ];
        ctx.textAlign = 'left';
        infoRows.forEach((ir, idx) => {
          const x0 = padX + (idx % 2) * (cw + gap);
          const y0 = infoY + Math.floor(idx / 2) * (ch + gap);
          ctx.fillStyle = thm.card;
          drawRoundedRectPath(ctx, x0, y0, cw, ch, 18);
          ctx.fill();
          ctx.strokeStyle = thm.line;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = thm.badge;
          ctx.font = `800 ${Math.round(S * 0.02)}px ${fontCss}`;
          ctx.fillText(ir.k, x0 + 22, y0 + 18);
          ctx.fillStyle = thm.text;
          ctx.font = `700 ${Math.round(S * 0.026)}px ${fontCss}`;
          wrapCanvasText(ctx, ir.v, cw - 44, 2).forEach((ln, li) => {
            ctx.fillText(ln, x0 + 22, y0 + 18 + Math.round(S * 0.032) + li * Math.round(S * 0.031));
          });
        });

        // 하단 예약 CTA 바
        const ctaY = infoY + infoCardH + Math.round(H * 0.018);
        ctx.fillStyle = thm.badge;
        drawRoundedRectPath(ctx, padX, ctaY, fw, ctaH, 18);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `800 ${Math.round(S * 0.027)}px ${fontCss}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sl.footerNote || `${brandKit.contactLine}  |  ${brandKit.handle}`, W / 2, ctaY + ctaH / 2 + 1);
      }
    }

    // =================================================================
    // LAYOUT 4: 아치 윈도우 (arch_window)
    // =================================================================
    else if (sl.layout === 'arch_window') {
      drawBadgePill(sl.badge || 'BLOSSOM ATELIER', W / 2, padY, 'center');
      await drawBrandLogoOverlay(padX, padY);

      const archW = Math.round(Math.min(W * 0.68, H * 0.56));
      const archH = Math.round(H * (isWide ? 0.54 : 0.55));
      const archX = Math.round((W - archW) / 2);
      const archY = padY + Math.round(S * 0.09);

      // 외곽 헤어라인 장식 아치
      ctx.save();
      ctx.strokeStyle = `${thm.badge}66`;
      ctx.lineWidth = 2.5;
      drawArchPath(ctx, archX - 14, archY - 14, archW + 28, archH + 28, 26);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(44,38,35,0.14)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = thm.card;
      drawArchPath(ctx, archX, archY, archW, archH, 20);
      ctx.fill();
      ctx.restore();

      drawFittedMedia(mainImg, archX, archY, archW, archH, sl.mediaKind, () => drawArchPath(ctx, archX, archY, archW, archH, 20), sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
      drawPromoSticker(archX + archW - Math.round(S * 0.03), archY + Math.round(archH * 0.18));

      // 하단 중앙 타이포
      const ty0 = archY + archH + Math.round(H * 0.045);
      const hSize = Math.round(S * 0.05 * fontScale);
      const sSize = Math.round(S * 0.028 * fontScale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = thm.text;
      ctx.font = `800 ${hSize}px ${fontCss}`;
      let cy = ty0;
      wrapCanvasText(ctx, sl.headline, W - padX * 2, 2).forEach((ln) => { ctx.fillText(ln, W / 2, cy); cy += hSize * 1.25; });
      ctx.fillStyle = thm.muted;
      ctx.font = `500 ${sSize}px ${fontCss}`;
      wrapCanvasText(ctx, sl.subcopy, W - padX * 2, 2).forEach((ln) => { ctx.fillText(ln, W / 2, cy + 8); cy += sSize * 1.4; });

      ctx.font = `700 ${Math.round(S * 0.022)}px ${fontCss}`;
      ctx.fillStyle = thm.badge;
      ctx.fillText(sl.footerNote || `${brandKit.workshopName} · ${brandKit.handle}`, W / 2, H - padY - Math.round(S * 0.024));
    }

    // =================================================================
    // LAYOUT 5: 2분할 비교 (split_duo — 도안 vs 완성 / Before & After)
    // =================================================================
    else if (sl.layout === 'split_duo') {
      const img2 = await getMediaForSlot(sl.photo2Kind, sl.photo2Src, Math.min(Math.max(0, steps.length - 1), (sl.stepIdx || 0) + 1));
      drawBadgePill(sl.badge || 'BEFORE & AFTER', padX, padY, 'left');
      await drawBrandLogoOverlay(padX, padY);

      const frameY = padY + Math.round(S * 0.09);
      const fw = W - padX * 2;
      const frameH = Math.round(H * (isWide ? 0.56 : 0.56));
      const gap = Math.round(S * 0.026);
      const isVerticalSplit = H / W > 1.45;

      const box1 = isVerticalSplit
        ? { x: padX, y: frameY, w: fw, h: (frameH - gap) / 2 }
        : { x: padX, y: frameY, w: (fw - gap) / 2, h: frameH };
      const box2 = isVerticalSplit
        ? { x: padX, y: frameY + (frameH - gap) / 2 + gap, w: fw, h: (frameH - gap) / 2 }
        : { x: padX + (fw - gap) / 2 + gap, y: frameY, w: (fw - gap) / 2, h: frameH };

      [
        { box: box1, im: mainImg, kind: sl.mediaKind, lbl: sl.splitLabel1 || 'BEFORE' },
        { box: box2, im: img2, kind: sl.photo2Kind, lbl: sl.splitLabel2 || 'AFTER' }
      ].forEach((part, idx) => {
        ctx.save();
        ctx.shadowColor = 'rgba(44,38,35,0.12)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = thm.card;
        drawRoundedRectPath(ctx, part.box.x, part.box.y, part.box.w, part.box.h, 24);
        ctx.fill();
        ctx.restore();
        drawFittedMedia(part.im, part.box.x, part.box.y, part.box.w, part.box.h, part.kind, null, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
        drawBadgePill(part.lbl, part.box.x + 18, part.box.y + 18, 'left', idx === 0 ? 'rgba(44,38,35,0.78)' : thm.badge);
      });

      // 중앙 연결 원형 화살표
      const midX = isVerticalSplit ? W / 2 : box1.x + box1.w + gap / 2;
      const midY = isVerticalSplit ? box1.y + box1.h + gap / 2 : frameY + frameH / 2;
      const cr = Math.round(S * 0.036);
      ctx.save();
      ctx.fillStyle = thm.badge;
      ctx.beginPath();
      ctx.arc(midX, midY, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(cr * 1.1)}px ${fontCss}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isVerticalSplit ? '↓' : '→', midX, midY + 1);
      ctx.restore();

      // 하단 타이틀
      const ty0 = frameY + frameH + Math.round(H * 0.04);
      const hSize = Math.round(S * 0.048 * fontScale);
      const sSize = Math.round(S * 0.028 * fontScale);
      const tx = sl.align === 'center' ? W / 2 : sl.align === 'right' ? W - padX : padX;
      ctx.textAlign = sl.align;
      ctx.textBaseline = 'top';
      ctx.fillStyle = thm.text;
      ctx.font = `800 ${hSize}px ${fontCss}`;
      let cy = ty0;
      wrapCanvasText(ctx, sl.headline, fw, 2).forEach((ln) => { ctx.fillText(ln, tx, cy); cy += hSize * 1.24; });
      ctx.fillStyle = thm.muted;
      ctx.font = `500 ${sSize}px ${fontCss}`;
      wrapCanvasText(ctx, sl.subcopy, fw, 2).forEach((ln) => { ctx.fillText(ln, tx, cy + 6); cy += sSize * 1.4; });
    }

    // =================================================================
    // LAYOUT 6: 블로그 · 아이디어스 · 스토어 배너 (market_banner)
    // =================================================================
    else if (sl.layout === 'market_banner') {
      const innerX = padX;
      const innerY = padY;
      const innerW = W - padX * 2;
      const innerH = H - padY * 2;

      // 깔끔한 카드 배경 패널
      ctx.save();
      ctx.shadowColor = 'rgba(44,38,35,0.10)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = thm.card;
      drawRoundedRectPath(ctx, innerX, innerY, innerW, innerH, 30);
      ctx.fill();
      ctx.restore();

      const cpX = innerX + Math.round(innerW * 0.055);
      const cpY = innerY + Math.round(innerH * (isUltraWide ? 0.14 : 0.12));

      if (W >= H) {
        // 가로 배너: 좌측 56% 텍스트 / 우측 40% 작품 비주얼
        const textW = Math.round(innerW * 0.54);
        const visW = Math.round(innerW * 0.37);
        const visH = innerH - Math.round(innerH * 0.18);
        const visX = innerX + innerW - visW - Math.round(innerW * 0.04);
        const visY = innerY + Math.round(innerH * 0.09);

        drawBadgePill(sl.badge || 'BLOSSOM TOPPER', cpX, cpY, 'left');
        const hSize = Math.round(S * (isUltraWide ? 0.095 : 0.068) * fontScale);
        const sSize = Math.round(S * (isUltraWide ? 0.048 : 0.032) * fontScale);
        let cy = cpY + Math.round(S * (isUltraWide ? 0.13 : 0.09));

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = thm.text;
        ctx.font = `900 ${hSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.headline, textW, 2).forEach((ln) => { ctx.fillText(ln, cpX, cy); cy += hSize * 1.22; });

        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${sSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.subcopy, textW, 2).forEach((ln) => { ctx.fillText(ln, cpX, cy + 8); cy += sSize * 1.4; });

        ctx.fillStyle = thm.badge;
        ctx.font = `700 ${Math.round(S * (isUltraWide ? 0.042 : 0.026))}px ${fontCss}`;
        ctx.fillText(sl.footerNote || `${brandKit.location} ${brandKit.workshopName} · ${brandKit.handle}`, cpX, innerY + innerH - Math.round(innerH * (isUltraWide ? 0.14 : 0.1)));

        drawFittedMedia(mainImg, visX, visY, visW, visH, sl.mediaKind, null, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
        drawPromoSticker(visX + visW - Math.round(S * 0.05), visY + Math.round(S * 0.05));
      } else {
        // 세로 포맷에서 market_banner 선택 시 상단 텍스트 + 하단 작품 비주얼
        drawBadgePill(sl.badge || 'BLOSSOM TOPPER', cpX, cpY, 'left');
        const hSize = Math.round(S * 0.056 * fontScale);
        const sSize = Math.round(S * 0.029 * fontScale);
        let cy = cpY + Math.round(S * 0.085);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = thm.text;
        ctx.font = `900 ${hSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.headline, innerW - Math.round(innerW * 0.11), 2).forEach((ln) => { ctx.fillText(ln, cpX, cy); cy += hSize * 1.22; });
        ctx.fillStyle = thm.muted;
        ctx.font = `500 ${sSize}px ${fontCss}`;
        wrapCanvasText(ctx, sl.subcopy, innerW - Math.round(innerW * 0.11), 2).forEach((ln) => { ctx.fillText(ln, cpX, cy + 6); cy += sSize * 1.38; });

        const visY = cy + Math.round(innerH * 0.035);
        const visH = innerY + innerH - visY - Math.round(innerH * 0.06);
        drawFittedMedia(mainImg, cpX, visY, innerW - Math.round(innerW * 0.11), visH, sl.mediaKind, null, sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
        drawPromoSticker(innerX + innerW - Math.round(S * 0.12), visY + Math.round(S * 0.07));
      }
      await drawBrandLogoOverlay(innerX + Math.round(innerW * 0.045), innerY + Math.round(innerH * 0.055));
    }

    // =================================================================
    // LAYOUT 7: 가격표 · 공지 · 수강 후기 카드 (notice_menu)
    // =================================================================
    else if (sl.layout === 'notice_menu') {
      const mX = padX;
      const mY = Math.round(H * 0.07);
      const cw = W - mX * 2;
      const ch = H - mY * 2;

      ctx.save();
      ctx.shadowColor = 'rgba(44,38,35,0.12)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = thm.card;
      drawRoundedRectPath(ctx, mX, mY, cw, ch, 32);
      ctx.fill();
      ctx.restore();

      // 스테이셔너리 내부 이중 테두리
      ctx.strokeStyle = thm.line;
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, mX + 20, mY + 20, cw - 40, ch - 40, 22);
      ctx.stroke();

      const cx = W / 2;
      drawBadgePill(sl.badge || (sl.noticeMode === 'review' ? 'REAL REVIEW' : 'PRICE & NOTICE'), cx, mY + Math.round(ch * 0.075), 'center');

      const hSize = Math.round(S * 0.05 * fontScale);
      const sSize = Math.round(S * 0.027 * fontScale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = thm.text;
      ctx.font = `800 ${hSize}px ${fontCss}`;
      let cy = mY + Math.round(ch * 0.165);
      wrapCanvasText(ctx, sl.headline, cw - 120, 2).forEach((ln) => { ctx.fillText(ln, cx, cy); cy += hSize * 1.24; });

      ctx.fillStyle = thm.muted;
      ctx.font = `500 ${sSize}px ${fontCss}`;
      wrapCanvasText(ctx, sl.subcopy, cw - 120, 2).forEach((ln) => { ctx.fillText(ln, cx, cy + 6); cy += sSize * 1.4; });

      // 구분선
      const divY = cy + Math.round(ch * 0.03);
      ctx.strokeStyle = thm.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mX + 64, divY);
      ctx.lineTo(mX + cw - 64, divY);
      ctx.stroke();

      if (sl.noticeMode === 'review') {
        // 별점 5점 + 인용구 후기 카드
        const starY = divY + Math.round(ch * 0.055);
        ctx.fillStyle = '#E09F3E';
        ctx.font = `700 ${Math.round(S * 0.044)}px sans-serif`;
        ctx.fillText('★ ★ ★ ★ ★', cx, starY);

        const qSize = Math.round(S * 0.036 * fontScale);
        ctx.fillStyle = thm.text;
        ctx.font = `600 ${qSize}px ${fontCss}`;
        const qLines = wrapCanvasText(ctx, `“${sl.reviewQuote || ''}”`, cw - 140, 6);
        let qy = starY + Math.round(ch * 0.09);
        qLines.forEach((ln) => { ctx.fillText(ln, cx, qy); qy += qSize * 1.52; });

        ctx.fillStyle = thm.badge;
        ctx.font = `700 ${Math.round(S * 0.026)}px ${fontCss}`;
        ctx.fillText(sl.reviewAuthor || '수강생 리얼 후기', cx, qy + Math.round(ch * 0.035));
      } else {
        // 항목별 가격표 · 공지 메뉴판
        const rows = (sl.menuRows || []).filter((r) => r.k || r.v);
        const startY = divY + Math.round(ch * 0.055);
        const availH = mY + ch - Math.round(ch * 0.14) - startY;
        const rowH = Math.min(Math.round(S * 0.115), Math.max(54, Math.floor(availH / Math.max(1, rows.length))));
        const rowX1 = mX + 68;
        const rowX2 = mX + cw - 68;

        rows.forEach((row, idx) => {
          const ry = startY + idx * rowH;
          ctx.fillStyle = thm.text;
          ctx.font = `700 ${Math.round(S * 0.03)}px ${fontCss}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(row.k || '', rowX1, ry + rowH * 0.45);

          ctx.fillStyle = thm.badge;
          ctx.font = `800 ${Math.round(S * 0.03)}px ${fontCss}`;
          ctx.textAlign = 'right';
          ctx.fillText(row.v || '', rowX2, ry + rowH * 0.45);

          if (idx < rows.length - 1) {
            ctx.strokeStyle = thm.line;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(rowX1, ry + rowH * 0.88);
            ctx.lineTo(rowX2, ry + rowH * 0.88);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        });
      }

      // 하단 공방 푸터
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = thm.muted;
      ctx.font = `700 ${Math.round(S * 0.024)}px ${fontCss}`;
      ctx.fillText(sl.footerNote || `${brandKit.location} ${brandKit.workshopName}  ·  ${brandKit.handle}`, cx, mY + ch - Math.round(ch * 0.06));
      await drawBrandLogoOverlay(mX + 38, mY + 34);
    }

    // =================================================================
    // LAYOUT 8 (Default): 에디토리얼 프레임 (editorial)
    // =================================================================
    else {
      drawBadgePill(sl.badge || 'BLOSSOM TOPPER', padX, padY, 'left');
      await drawBrandLogoOverlay(padX, padY);

      const frameY = padY + Math.round(S * 0.088);
      const frameW = W - padX * 2;
      const frameH = Math.round(H * (isWide ? 0.56 : 0.57));

      ctx.save();
      ctx.shadowColor = 'rgba(44, 38, 35, 0.13)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = thm.card;
      drawRoundedRectPath(ctx, padX, frameY, frameW, frameH, 32);
      ctx.fill();
      ctx.restore();

      drawFittedMedia(mainImg, padX, frameY, frameW, frameH, sl.mediaKind, () => drawRoundedRectPath(ctx, padX, frameY, frameW, frameH, 32), sl.zoom, sl.offX, sl.offY, sl.cutoutShadow);
      drawPromoSticker(padX + frameW - Math.round(S * 0.075), frameY + Math.round(S * 0.075));

      const ty0 = frameY + frameH + Math.round(H * 0.042);
      const hSize = Math.round(S * 0.049 * fontScale);
      const sSize = Math.round(S * 0.028 * fontScale);
      const tx = sl.align === 'center' ? W / 2 : sl.align === 'right' ? W - padX : padX;

      ctx.textAlign = sl.align;
      ctx.textBaseline = 'top';
      ctx.fillStyle = thm.text;
      ctx.font = `800 ${hSize}px ${fontCss}`;
      let cy = ty0;
      wrapCanvasText(ctx, sl.headline, frameW, 2).forEach((ln) => { ctx.fillText(ln, tx, cy); cy += hSize * 1.24; });

      ctx.fillStyle = thm.muted;
      ctx.font = `500 ${sSize}px ${fontCss}`;
      wrapCanvasText(ctx, sl.subcopy, frameW, 2).forEach((ln) => { ctx.fillText(ln, tx, cy + 6); cy += sSize * 1.42; });

      // 하단 브랜드 시그니처 & 페이지 인디케이터
      const botY = H - padY - Math.round(S * 0.02);
      ctx.fillStyle = thm.muted;
      ctx.font = `700 ${Math.round(S * 0.022)}px ${fontCss}`;
      ctx.textAlign = 'left';
      ctx.fillText(sl.footerNote || `${brandKit.location} ${brandKit.workshopName} · ${brandKit.tagline}`, padX, botY);

      if (slides.length > 1) {
        const sIdx = slides.findIndex((x) => x.id === sl.id);
        ctx.textAlign = 'right';
        ctx.fillStyle = thm.badge;
        ctx.font = `800 ${Math.round(S * 0.022)}px monospace`;
        ctx.fillText(`${String((sIdx >= 0 ? sIdx : safeIdx) + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`, W - padX, botY);
      }
    }

    // 세이프존 가이드 (프리뷰 전용 — 저장 파일에는 미포함)
    if (includeGuide && showSafeZone) {
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 76, 62, 0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      if (fmt.id === 'ig_story') {
        ctx.strokeRect(48, 250, W - 96, H - 560);
      } else {
        ctx.strokeRect(Math.round(W * 0.05), Math.round(H * 0.05), Math.round(W * 0.9), Math.round(H * 0.9));
      }
      ctx.restore();
    }
    ctx.restore();
  }, [fmt, thm, brandKit, logoDataUrl, bannerBgSrc, bannerTintOpacity, bannerBlurPx, photoFilter, getMediaForSlot, loadCachedImg, showSafeZone, slides, safeIdx]);

  // 실시간 캔버스 프리뷰 갱신
  useEffect(() => {
    if (previewCanvasRef.current && activeSlide) {
      renderSlideToCanvas(previewCanvasRef.current, activeSlide, { includeGuide: true });
    }
  }, [renderSlideToCanvas, activeSlide]);

  // 인스타 3열 프로필 그리드 시뮬레이터 썸네일 생성
  useEffect(() => {
    if (!gridPreviewMode) return;
    let alive = true;
    (async () => {
      const off = document.createElement('canvas');
      const out = [];
      for (let i = 0; i < Math.min(9, slides.length); i++) {
        await renderSlideToCanvas(off, slides[i], { includeGuide: false });
        out.push(off.toDataURL('image/jpeg', 0.72));
      }
      if (alive) setGridThumbs(out);
    })();
    return () => { alive = false; };
  }, [gridPreviewMode, slides, renderSlideToCanvas]);

  // =====================================================================
  // 출력 · 클립보드 이미지 복사 · 블로그 직결 전송 · 아카이브 저장
  // =====================================================================
  const handleDownloadCurrentPng = async () => {
    const off = document.createElement('canvas');
    await renderSlideToCanvas(off, activeSlide, { includeGuide: false });
    const a = document.createElement('a');
    a.href = off.toDataURL('image/png');
    a.download = `Blossom_${fmt.id}_${String(safeIdx + 1).padStart(2, '0')}.png`;
    a.click();
    onNotify?.(`고화질 PNG (${fmt.w}×${fmt.h}px) 저장 완료!`);
  };

  const handleBatchDownloadAll = async () => {
    const off = document.createElement('canvas');
    for (let i = 0; i < slides.length; i++) {
      await renderSlideToCanvas(off, slides[i], { includeGuide: false });
      const a = document.createElement('a');
      a.href = off.toDataURL('image/png');
      a.download = `Blossom_${fmt.id}_${String(i + 1).padStart(2, '0')}of${slides.length}.png`;
      a.click();
      await new Promise((r) => setTimeout(r, 240));
    }
    onNotify?.(`홍보 카드 총 ${slides.length}장 고화질 일괄 저장 완료!`);
  };

  const handleCopyImageToClipboard = async () => {
    try {
      const off = document.createElement('canvas');
      await renderSlideToCanvas(off, activeSlide, { includeGuide: false });
      const blob = await new Promise((res) => off.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
        setCopiedFlag('img');
        setTimeout(() => setCopiedFlag(''), 1800);
        onNotify?.('이미지가 클립보드에 복사되었습니다! 카톡·블로그에 바로 Ctrl+V 하세요.');
      } else {
        handleDownloadCurrentPng();
      }
    } catch (_) {
      handleDownloadCurrentPng();
    }
  };

  // 네이버 블로그 스튜디오 원고에 대표 썸네일/배너 직결 삽입!
  const handleSendToNaverBlog = async () => {
    try {
      const off = document.createElement('canvas');
      await renderSlideToCanvas(off, activeSlide, { includeGuide: false });
      // localStorage 용량 안전하게 JPEG 0.86 경량화 저장
      const dataUrl = off.toDataURL('image/jpeg', 0.86);
      const rawDraft = loadJson(BLOG_DRAFT_KEY, []);
      const draftArr = Array.isArray(rawDraft) ? [...rawDraft] : [];
      const newPhotoBlock = {
        id: `nb_promo_${Date.now()}`,
        type: 'photo',
        lockedForm: false,
        layout: 'single',
        images: [dataUrl],
        caption: `${activeSlide.headline || brandKit.workshopName} — ${brandKit.location} ${brandKit.workshopName}`
      };
      // hero_header 바로 아래에 삽입
      const heroIdx = draftArr.findIndex((b) => b.type === 'hero_header');
      if (heroIdx >= 0) draftArr.splice(heroIdx + 1, 0, newPhotoBlock);
      else draftArr.unshift(newPhotoBlock);
      localStorage.setItem(BLOG_DRAFT_KEY, JSON.stringify(draftArr));
      onNotify?.('완성된 홍보 이미지를 네이버 블로그 스튜디오에 자동 첨부했습니다!');
      onOpenBlog?.();
    } catch (_) {
      onNotify?.('블로그 전송 중 용량 제한이 발생했습니다. PNG 저장 후 직접 첨부해 주세요.');
    }
  };

  const handleSaveArchive = () => {
    const title = archiveName.trim() || activeSlide?.headline?.slice(0, 20) || `${categoryLabel} 홍보물`;
    const item = {
      id: `arc_${Date.now()}`,
      title,
      formatId,
      themeId,
      slides: slides.map((s) => ({ ...s })),
      savedAt: new Date().toLocaleDateString('ko-KR')
    };
    const next = [item, ...savedDecks].slice(0, 20);
    setSavedDecks(next);
    try { localStorage.setItem(PROMO_ARCHIVE_KEY, JSON.stringify(next)); } catch (_) {}
    setArchiveName('');
    onNotify?.(`[${title}] 홍보물 아카이브에 저장되었습니다.`);
  };

  // 3채널 홍보 카피 자동 생성
  const hashtags = useMemo(() => CATEGORY_HASHTAGS[categoryId] || CATEGORY_HASHTAGS.glass_art, [categoryId]);
  const channelCopy = useMemo(() => {
    const s0 = slides[0] || activeSlide || {};
    const couponSl = slides.find((x) => x.layout === 'coupon_ticket');
    const posterSl = slides.find((x) => x.layout === 'class_poster');

    if (copyChannel === 'blog') {
      return `[${brandKit.location} ${brandKit.workshopName}] ${s0.headline || categoryLabel}\n\n안녕하세요, ${brandKit.tagline} ${brandKit.workshopName}입니다.\n${s0.subcopy || ''}\n\n` +
        (posterSl ? `■ 클래스 일정 : ${posterSl.classDate}\n■ 진행 장소 : ${posterSl.classPlace}\n■ 정원 / 소요 : ${posterSl.classQuota}\n■ 수강 안내 : ${posterSl.classPrice}\n\n` : '') +
        (couponSl ? `★ 특별 혜택 : ${couponSl.couponValue} (코드: ${couponSl.couponCode} / ${couponSl.couponExpire})\n\n` : '') +
        `문의 및 예약 : ${brandKit.contactLine} (${brandKit.handle})\n${hashtags}`;
    }
    if (copyChannel === 'kakao') {
      return `[${brandKit.workshopName} 안내]\n${s0.headline || categoryLabel}\n\n` +
        (posterSl ? `• 일시: ${posterSl.classDate}\n• 장소: ${posterSl.classPlace}\n• 인원: ${posterSl.classQuota}\n• 비용: ${posterSl.classPrice}\n` : `${s0.subcopy || ''}\n`) +
        (couponSl ? `\n[할인 쿠폰 혜택]\n• 혜택: ${couponSl.couponValue} (${couponSl.couponUnit})\n• 코드: ${couponSl.couponCode}\n• 기한: ${couponSl.couponExpire}\n` : '') +
        `\n예약 및 문의는 편하게 답장 주세요! (${brandKit.handle})`;
    }
    // default: instagram
    return `${s0.headline || `${categoryLabel} 원데이클래스`}\n${s0.subcopy || ''}\n\n` +
      (couponSl ? `쿠폰 혜택 · ${couponSl.couponValue} (코드: ${couponSl.couponCode} · ${couponSl.couponExpire})\n` : '') +
      (posterSl ? `일시 · ${posterSl.classDate}\n장소 · ${posterSl.classPlace}\n\n` : '\n') +
      `${brandKit.contactLine}\n${brandKit.handle} | ${brandKit.blogId}\n\n${hashtags}`;
  }, [slides, activeSlide, copyChannel, brandKit, categoryLabel, hashtags]);

  const handleCopyChannelText = () => {
    navigator.clipboard?.writeText(channelCopy);
    setCopiedFlag('text');
    setTimeout(() => setCopiedFlag(''), 1800);
    onNotify?.('홍보 문구가 클립보드에 복사되었습니다.');
  };

  // UI 토큰 (블라썸 아틀리에 시그니처 웜 페이퍼 & 다크 톤)
  const ui = isDark
    ? {
        bg: 'bg-[#141210] text-[#F4EFEA]',
        card: 'bg-[#1C1917] border-white/[0.08]',
        panel: 'bg-[#24201D] border-white/[0.09]',
        muted: 'text-[#A3978F]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#EFEAE4]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#F4EFEA] text-[#2C2623] font-bold',
        input: 'bg-[#161311] border-white/[0.12] text-[#F4EFEA] placeholder:text-[#786C65]'
      }
    : {
        bg: 'bg-[#F8F4EE] text-[#2C2623]',
        card: 'bg-[#FFFDF9] border-[#E6DDD3]',
        panel: 'bg-[#F2ECE4] border-[#E6DDD3]',
        muted: 'text-[#786C65]',
        btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#4E443E]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#3A322E] hover:bg-[#4A403B] text-white font-bold',
        input: 'bg-[#FFFFFF] border-[#D8CDC2] text-[#2C2623] placeholder:text-[#A3978F]'
      };

  return (
    <div className={`h-full w-full flex flex-col lg:grid lg:grid-cols-12 overflow-hidden ${ui.bg}`}>
      {/* Hidden File Inputs */}
      <input
        ref={mainPhotoRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          list.forEach((f, idx) => {
            const r = new FileReader();
            r.onload = () => {
              const src = String(r.result || '');
              if (idx === 0) updateSlide({ mediaKind: 'photo', photoSrc: src });
              else addSlide({ mediaKind: 'photo', photoSrc: src, badge: `SLIDE ${String(slides.length + idx).padStart(2, '0')}` });
            };
            r.readAsDataURL(f);
          });
          e.target.value = '';
        }}
      />
      <input
        ref={splitPhoto2Ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => updateSlide({ photo2Kind: 'photo', photo2Src: String(r.result || ''), layout: 'split_duo' });
          r.readAsDataURL(f);
          e.target.value = '';
        }}
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            const src = String(r.result || '');
            onUpdateLogo?.(src);
            onNotify?.('공방 로고가 업로드되어 모든 홍보물에 자동 적용됩니다.');
          };
          r.readAsDataURL(f);
          e.target.value = '';
        }}
      />
      <input
        ref={bannerBgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            setBannerBgSrc(String(r.result || ''));
            setBannerBgName(f.name);
            onNotify?.(`[${f.name}] 배너 배경 이미지가 적용되었습니다.`);
          };
          r.readAsDataURL(f);
          e.target.value = '';
        }}
      />

      {/* 모바일 전용 편집 / 미리보기 전환 바 */}
      <div className={`lg:hidden shrink-0 px-3 py-2 border-b flex items-center gap-1.5 ${ui.card}`}>
        <button type="button" onClick={() => setMobilePanel('edit')} className={`flex-1 h-9 rounded-xl border text-[12px] font-bold cursor-pointer ${mobilePanel === 'edit' ? ui.btnPri : ui.btn}`}>
          홍보물 · 문구 편집
        </button>
        <button type="button" onClick={() => setMobilePanel('preview')} className={`flex-1 h-9 rounded-xl border text-[12px] font-bold cursor-pointer ${mobilePanel === 'preview' ? ui.btnPri : ui.btn}`}>
          미리보기 · 저장 ({slides.length}장)
        </button>
      </div>

      {/* ================================================================= */}
      {/* 좌측 5칸: 디자인 컨트롤 패널 (디자인 · 사진/배너 · 브랜드/로고 · 카피/저장) */}
      {/* ================================================================= */}
      <aside
        style={{ WebkitOverflowScrolling: 'touch' }}
        className={`${mobilePanel === 'preview' ? 'hidden lg:flex' : 'flex-1 min-h-0 flex'} lg:col-span-5 lg:border-r flex-col overflow-hidden ${ui.card}`}
      >
        {/* 좌측 4탭 스위처 */}
        <div className={`shrink-0 px-3 py-2 border-b grid grid-cols-4 gap-1 ${ui.card}`}>
          {[
            { id: 'design', label: '디자인·문구', icon: LayoutTemplate },
            { id: 'media', label: '사진·배너', icon: ImageIcon },
            { id: 'brand', label: '로고·브랜드', icon: Palette },
            { id: 'copy', label: '카피·보관함', icon: Hash }
          ].map((tb) => {
            const IC = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setLeftTab(tb.id)}
                className={`h-8.5 px-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  leftTab === tb.id ? ui.btnPri : ui.btn
                }`}
              >
                <IC className="w-3.5 h-3.5 shrink-0" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </div>

        {/* 슬라이드 멀티카드 스트립 (상시 고정 노출로 빠른 카드 이동) */}
        <div className={`shrink-0 px-3 py-2 border-b space-y-1.5 ${ui.panel}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#C47B6A]" /> 카드 덱 ({slides.length}장)
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => addSlide({ layout: 'coupon_ticket', badge: 'COUPON EVENT', headline: `${categoryLabel} 할인 쿠폰` })} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.btn}`}>
                <Ticket className="w-3 h-3 text-[#C47B6A]" /> +쿠폰
              </button>
              <button type="button" onClick={() => addSlide()} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.btnPri}`}>
                <Plus className="w-3 h-3" /> +카드
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-sb pb-0.5">
            {slides.map((sl, idx) => (
              <div
                key={sl.id}
                onClick={() => setActiveIdx(idx)}
                className={`shrink-0 flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg border text-[10.5px] cursor-pointer transition-colors ${
                  idx === safeIdx ? 'border-[#C47B6A] bg-[#C47B6A]/12 font-extrabold' : ui.btn
                }`}
              >
                <span className="font-mono text-[#C47B6A]">{idx + 1}</span>
                <span className="max-w-[78px] truncate">{sl.headline || sl.badge}</span>
                {idx === safeIdx && (
                  <div className="flex items-center gap-0.5 pl-1 border-l border-current/15">
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveSlide(idx, -1); }} className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"><ArrowUp className="w-2.5 h-2.5 -rotate-90" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveSlide(idx, 1); }} className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer"><ArrowDown className="w-2.5 h-2.5 -rotate-90" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); duplicateSlide(idx); }} className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer" title="복제"><Copy className="w-2.5 h-2.5" /></button>
                    {slides.length > 1 && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); deleteSlide(idx); }} className="p-0.5 opacity-60 hover:text-rose-500 cursor-pointer"><Trash2 className="w-2.5 h-2.5" /></button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 스크롤 본문 */}
        <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3.5 pb-24 lg:pb-8 space-y-4">
          {/* ==================== TAB 1: 디자인 · 문구 ==================== */}
          {leftTab === 'design' && (
            <>
              {/* 1-1. 원클릭 공방 홍보 세트 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">원클릭 공방 홍보 세트</span>
                  <span className={`text-[10px] ${ui.muted}`}>클릭 시 최적 비율·슬라이드 자동 생성</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {[
                    { id: 'oneday_class', label: '원데이 모집 (3장)' },
                    { id: 'coupon_event', label: '할인 쿠폰 이벤트' },
                    { id: 'new_product', label: '신상·마켓 (4장)' },
                    { id: 'outreach', label: '외부 출강 (3장)' },
                    { id: 'blog_thumb', label: '블로그 대표 썸네일' },
                    { id: 'store_banner', label: '마켓 가로 띠배너' }
                  ].map((dk) => (
                    <button key={dk.id} type="button" onClick={() => applyTemplateDeck(dk.id)} className={`h-8 px-2 rounded-xl border text-[11px] font-bold truncate cursor-pointer ${ui.btn}`}>
                      {dk.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-2. 8대 채널 규격 */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">채널 규격</span>
                  <span className={`text-[10px] font-mono ${ui.muted}`}>{fmt.w} × {fmt.h}px ({fmt.channel})</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {PROMO_FORMATS.map((f) => (
                    <button key={f.id} type="button" onClick={() => setFormatId(f.id)} className={`p-1.5 rounded-xl border text-left cursor-pointer ${formatId === f.id ? ui.btnPri : ui.btn}`}>
                      <div className="text-[10.5px] font-bold truncate">{f.label}</div>
                      <div className="text-[9.5px] opacity-80 font-mono">{f.ratio}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-3. 8종 상용 레이아웃 */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-extrabold block">현재 카드 레이아웃</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {LAYOUT_PRESETS.map((ly) => (
                    <button key={ly.id} type="button" onClick={() => updateSlide({ layout: ly.id })} className={`px-2.5 py-2 rounded-xl border text-left cursor-pointer ${activeSlide.layout === ly.id ? ui.btnPri : ui.btn}`}>
                      <div className="text-[11px] font-bold truncate">{ly.label}</div>
                      <div className="text-[9.5px] opacity-75 truncate">{ly.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-4. 시즌 대목 원클릭 카피 추천 */}
              <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.panel}`}>
                <span className="text-[10.5px] font-extrabold inline-flex items-center gap-1 text-[#C47B6A]">
                  <Sparkles className="w-3.5 h-3.5" /> 공방 시즌 대목 카피 · 할인 자동 채우기
                </span>
                <div className="flex items-center gap-1 overflow-x-auto no-sb">
                  {SEASON_PEAK_PRESETS.map((sp) => (
                    <button key={sp.id} type="button" onClick={() => applySeasonPeak(sp)} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1-5. 문구 & 배지 & 스티커 편집 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-extrabold">문구 · 배지 · 스탬프</span>
                  <div className="flex items-center gap-1">
                    {[{ id: 'left', ic: AlignLeft }, { id: 'center', ic: AlignCenter }, { id: 'right', ic: AlignRight }].map((al) => {
                      const AIC = al.ic;
                      return (
                        <button key={al.id} type="button" onClick={() => updateSlide({ align: al.id })} className={`w-6.5 h-6.5 rounded-lg border flex items-center justify-center cursor-pointer ${activeSlide.align === al.id ? ui.btnPri : ui.btn}`}>
                          <AIC className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-sb">
                  {BADGE_QUICK_TAGS.map((bg) => (
                    <button key={bg} type="button" onClick={() => updateSlide({ badge: bg })} className={`h-6 px-2 rounded-md border text-[9.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${activeSlide.badge === bg ? ui.btnPri : ui.btn}`}>
                      {bg}
                    </button>
                  ))}
                </div>

                <input type="text" value={activeSlide.badge || ''} onChange={(e) => updateSlide({ badge: e.target.value })} placeholder="상단 배지 (예: ONE-DAY CLASS)" className={`w-full h-8 px-2.5 rounded-xl border text-[12px] font-bold outline-none ${ui.input}`} />
                <textarea rows={2} value={activeSlide.headline || ''} onChange={(e) => updateSlide({ headline: e.target.value })} placeholder="메인 헤드라인 (줄바꿈 Enter 지원)" className={`w-full p-2.5 rounded-xl border text-[12.5px] font-extrabold outline-none resize-none ${ui.input}`} />
                <textarea rows={2} value={activeSlide.subcopy || ''} onChange={(e) => updateSlide({ subcopy: e.target.value })} placeholder="서브 카피 / 혜택 안내" className={`w-full p-2.5 rounded-xl border text-[11.5px] outline-none resize-none ${ui.input}`} />

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-0.5">
                    <span className={`text-[10px] font-bold flex justify-between ${ui.muted}`}><span>글자 크기</span><span>{activeSlide.fontScale || 100}%</span></span>
                    <input type="range" min={75} max={135} value={activeSlide.fontScale || 100} onChange={(e) => updateSlide({ fontScale: Number(e.target.value) })} className="w-full accent-[#C47B6A]" />
                  </label>
                  <label className="space-y-0.5">
                    <span className={`text-[10px] font-bold block ${ui.muted}`}>하단 푸터 문구 (선택)</span>
                    <input type="text" value={activeSlide.footerNote || ''} onChange={(e) => updateSlide({ footerNote: e.target.value })} placeholder="비우면 브랜드 키트 자동" className={`w-full h-7 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                  </label>
                </div>

                {/* 원형 홍보 스탬프 스티커 */}
                <div className="space-y-1 pt-1 border-t border-current/10">
                  <span className="text-[10.5px] font-bold inline-flex items-center gap-1"><Tag className="w-3 h-3 text-[#C47B6A]" /> 원형 스탬프 스티커</span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {STICKER_PRESETS.map((st) => (
                      <button key={st.id} type="button" onClick={() => updateSlide({ stickerId: st.id, stickerCustom: '' })} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${activeSlide.stickerId === st.id && !activeSlide.stickerCustom ? ui.btnPri : ui.btn}`}>
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <input type="text" value={activeSlide.stickerCustom || ''} onChange={(e) => updateSlide({ stickerCustom: e.target.value })} placeholder="스탬프 문구 직접 입력 (예: 5월 한정)" className={`w-full h-7.5 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                </div>
              </div>

              {/* 1-6. 레이아웃 전용 상세 필드: 할인 쿠폰 티켓 */}
              {activeSlide.layout === 'coupon_ticket' && (
                <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
                  <div className="text-[11.5px] font-extrabold text-[#C47B6A] inline-flex items-center gap-1.5">
                    <Ticket className="w-4 h-4" /> 할인 쿠폰 · 이벤트 상세 설정
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={activeSlide.couponValue || ''} onChange={(e) => updateSlide({ couponValue: e.target.value })} placeholder="할인율 (예: 20% OFF)" className={`h-8 px-2.5 rounded-xl border text-[12px] font-extrabold outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.couponCode || ''} onChange={(e) => updateSlide({ couponCode: e.target.value })} placeholder="쿠폰 코드 (예: BLOSSOM20)" className={`h-8 px-2.5 rounded-xl border font-mono text-[12px] font-bold outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.couponTag || ''} onChange={(e) => updateSlide({ couponTag: e.target.value })} placeholder="상단 티켓 라벨" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.couponExpire || ''} onChange={(e) => updateSlide({ couponExpire: e.target.value })} placeholder="유효기간" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                  </div>
                  <input type="text" value={activeSlide.couponUnit || ''} onChange={(e) => updateSlide({ couponUnit: e.target.value })} placeholder="적용 대상 (예: 원데이 클래스 · 맞춤 주문제작)" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                  <input type="text" value={activeSlide.couponTerms || ''} onChange={(e) => updateSlide({ couponTerms: e.target.value })} placeholder="사용 조건 안내" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                </div>
              )}

              {/* 1-7. 레이아웃 전용 상세 필드: 클래스 모집 포스터 + 경영OS 일정 자동 불러오기 */}
              {activeSlide.layout === 'class_poster' && (
                <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-extrabold text-[#C47B6A] inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> 클래스 · 출강 모집 정보
                    </span>
                    <span className={`text-[10px] ${ui.muted}`}>경영OS 연동</span>
                  </div>

                  {businessEvents.length > 0 && (
                    <div className="space-y-1">
                      <span className={`text-[10px] font-bold block ${ui.muted}`}>경영 OS 등록 일정 1클릭 채우기:</span>
                      <div className="flex items-center gap-1 overflow-x-auto no-sb">
                        {businessEvents.map((ev) => (
                          <button key={ev.id} type="button" onClick={() => applyBusinessEventToSlide(ev)} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${ui.btn}`}>
                            {ev.date?.slice(5)} · {ev.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={activeSlide.classDate || ''} onChange={(e) => updateSlide({ classDate: e.target.value })} placeholder="일시" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.classPlace || ''} onChange={(e) => updateSlide({ classPlace: e.target.value })} placeholder="장소" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.classQuota || ''} onChange={(e) => updateSlide({ classQuota: e.target.value })} placeholder="인원 · 소요시간" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                    <input type="text" value={activeSlide.classPrice || ''} onChange={(e) => updateSlide({ classPrice: e.target.value })} placeholder="수강료" className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.input}`} />
                  </div>
                </div>
              )}

              {/* 1-8. 레이아웃 전용 상세 필드: 가격표 · 공지 · 후기 */}
              {activeSlide.layout === 'notice_menu' && (
                <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => updateSlide({ noticeMode: 'menu' })} className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${activeSlide.noticeMode !== 'review' ? ui.btnPri : ui.btn}`}>가격표 · 안내 메뉴판</button>
                    <button type="button" onClick={() => updateSlide({ noticeMode: 'review' })} className={`h-8 rounded-xl border text-[11px] font-bold cursor-pointer ${activeSlide.noticeMode === 'review' ? ui.btnPri : ui.btn}`}>별점 5점 수강 후기</button>
                  </div>
                  {activeSlide.noticeMode === 'review' ? (
                    <div className="space-y-2">
                      <textarea rows={3} value={activeSlide.reviewQuote || ''} onChange={(e) => updateSlide({ reviewQuote: e.target.value })} placeholder="수강생·구매자 실제 후기 문구" className={`w-full p-2.5 rounded-xl border text-[12px] outline-none resize-none ${ui.input}`} />
                      <input type="text" value={activeSlide.reviewAuthor || ''} onChange={(e) => updateSlide({ reviewAuthor: e.target.value })} placeholder="작성자 표기 (예: 김포 원데이 수강생 ★★★★★)" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {(activeSlide.menuRows || []).map((row, rIdx) => (
                        <div key={rIdx} className="flex items-center gap-1.5">
                          <input type="text" value={row.k} onChange={(e) => { const next = [...(activeSlide.menuRows || [])]; next[rIdx] = { ...next[rIdx], k: e.target.value }; updateSlide({ menuRows: next }); }} placeholder="항목명" className={`flex-1 min-w-0 h-8 px-2 rounded-lg border text-[11.5px] outline-none ${ui.input}`} />
                          <input type="text" value={row.v} onChange={(e) => { const next = [...(activeSlide.menuRows || [])]; next[rIdx] = { ...next[rIdx], v: e.target.value }; updateSlide({ menuRows: next }); }} placeholder="가격·안내" className={`w-32 h-8 px-2 rounded-lg border text-[11.5px] font-bold outline-none ${ui.input}`} />
                          <button type="button" onClick={() => updateSlide({ menuRows: (activeSlide.menuRows || []).filter((_, i) => i !== rIdx) })} className="p-1 opacity-55 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => updateSlide({ menuRows: [...(activeSlide.menuRows || []), { k: '새 항목', v: '문의' }] })} className={`w-full h-7.5 rounded-lg border text-[11px] font-bold cursor-pointer ${ui.btn}`}>+ 항목 추가</button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ==================== TAB 2: 사진 · 누끼 · 배너 업로드 ==================== */}
          {leftTab === 'media' && (
            <>
              {/* 2-1. 메인 비주얼 소스 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <span className="text-[11.5px] font-extrabold block">1. 작품 사진 · 누끼 · 도안 업로드</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => mainPhotoRef.current?.click()} className={`h-9 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnPri}`}>
                    <Upload className="w-3.5 h-3.5" /> 작품 사진 올리기
                  </button>
                  <button type="button" onClick={() => setCutoutOpen(true)} className={`h-9 px-2.5 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnDark}`}>
                    <Scissors className="w-3.5 h-3.5" /> 누끼 따서 올리기
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => updateSlide({ mediaKind: 'blueprint' })} className={`h-8 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${activeSlide.mediaKind === 'blueprint' ? 'border-[#C47B6A] text-[#C47B6A]' : ''} ${ui.btn}`}>
                    현재 도안 스튜디오 연동
                  </button>
                  <button type="button" onClick={() => updateSlide({ cutoutShadow: !activeSlide.cutoutShadow })} className={`h-8 px-2 rounded-xl border text-[11px] font-bold cursor-pointer ${activeSlide.cutoutShadow ? 'border-[#C47B6A] text-[#C47B6A]' : ''} ${ui.btn}`}>
                    누끼 그림자 {activeSlide.cutoutShadow ? 'ON' : 'OFF'}
                  </button>
                </div>

                {activeSlide.mediaKind === 'blueprint' && steps.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto no-sb">
                    {steps.map((st, sIdx) => (
                      <button key={st.id || sIdx} type="button" onClick={() => updateSlide({ stepIdx: sIdx })} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold shrink-0 cursor-pointer ${activeSlide.stepIdx === sIdx ? ui.btnPri : ui.btn}`}>
                        Step {sIdx + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* 2분할 비교(Split Duo) 2번째 사진 업로드 */}
                {activeSlide.layout === 'split_duo' && (
                  <div className="pt-2 border-t border-current/10 space-y-1.5">
                    <span className="text-[11px] font-extrabold text-[#C47B6A] block">2분할 비교 (Before / After) 설정</span>
                    <button type="button" onClick={() => splitPhoto2Ref.current?.click()} className={`w-full h-8.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                      <Upload className="w-3.5 h-3.5" /> 오른쪽(완성작) 사진 업로드
                    </button>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input type="text" value={activeSlide.splitLabel1 || ''} onChange={(e) => updateSlide({ splitLabel1: e.target.value })} placeholder="좌측 라벨" className={`h-7.5 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                      <input type="text" value={activeSlide.splitLabel2 || ''} onChange={(e) => updateSlide({ splitLabel2: e.target.value })} placeholder="우측 라벨" className={`h-7.5 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                    </div>
                  </div>
                )}
              </div>

              {/* 2-2. 전체 배너 배경 이미지 업로드 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">2. 공방 배너 배경 이미지 업로드</span>
                  {bannerBgSrc && (
                    <button type="button" onClick={() => { setBannerBgSrc(''); setBannerBgName(''); }} className="text-[10.5px] font-bold text-rose-500 hover:underline cursor-pointer">배경 해제</button>
                  )}
                </div>
                <button type="button" onClick={() => bannerBgInputRef.current?.click()} className={`w-full h-9 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                  <Upload className="w-3.5 h-3.5 text-[#C47B6A]" /> {bannerBgName ? `교체: ${bannerBgName}` : '배너 배경 사진 / 텍스처 업로드'}
                </button>
                {bannerBgSrc && (
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5">
                      <span className="flex justify-between"><span>파스텔 틴트 덮기</span><span>{bannerTintOpacity}%</span></span>
                      <input type="range" min={0} max={92} value={bannerTintOpacity} onChange={(e) => setBannerTintOpacity(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="flex justify-between"><span>배경 블러</span><span>{bannerBlurPx}px</span></span>
                      <input type="range" min={0} max={16} value={bannerBlurPx} onChange={(e) => setBannerBlurPx(Number(e.target.value))} className="w-full accent-[#C47B6A]" />
                    </label>
                  </div>
                )}
              </div>

              {/* 2-3. 사진 크롭 & 라이트룸 미니 톤 보정 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold inline-flex items-center gap-1"><SlidersHorizontal className="w-3.5 h-3.5 text-[#C47B6A]" /> 사진 구도 · 감성 톤 보정</span>
                  <button type="button" onClick={() => { updateSlide({ zoom: 100, offX: 0, offY: 0 }); setPhotoFilter({ brightness: 100, contrast: 100, saturate: 100, warmth: 0 }); }} className="text-[10px] font-bold opacity-70 hover:opacity-100 inline-flex items-center gap-0.5 cursor-pointer">
                    <RotateCcw className="w-3 h-3" /> 초기화
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {FILM_FILTERS.map((fl) => (
                    <button key={fl.id} type="button" onClick={() => setPhotoFilter({ brightness: fl.brightness, contrast: fl.contrast, saturate: fl.saturate, warmth: fl.warmth })} className={`h-7 px-1 rounded-lg border text-[10px] font-bold truncate cursor-pointer ${ui.btn}`}>
                      {fl.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <label className="space-y-0.5"><span className="flex justify-between"><span>확대</span><span>{activeSlide.zoom || 100}%</span></span><input type="range" min={60} max={180} value={activeSlide.zoom || 100} onChange={(e) => updateSlide({ zoom: Number(e.target.value) })} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>좌우</span><span>{activeSlide.offX || 0}</span></span><input type="range" min={-45} max={45} value={activeSlide.offX || 0} onChange={(e) => updateSlide({ offX: Number(e.target.value) })} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>상하</span><span>{activeSlide.offY || 0}</span></span><input type="range" min={-45} max={45} value={activeSlide.offY || 0} onChange={(e) => updateSlide({ offY: Number(e.target.value) })} className="w-full accent-[#C47B6A]" /></label>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-current/10">
                  <label className="space-y-0.5"><span className="flex justify-between"><span>밝기</span><span>{photoFilter.brightness}%</span></span><input type="range" min={75} max={135} value={photoFilter.brightness} onChange={(e) => setPhotoFilter((p) => ({ ...p, brightness: Number(e.target.value) }))} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>대비</span><span>{photoFilter.contrast}%</span></span><input type="range" min={75} max={135} value={photoFilter.contrast} onChange={(e) => setPhotoFilter((p) => ({ ...p, contrast: Number(e.target.value) }))} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>채도</span><span>{photoFilter.saturate}%</span></span><input type="range" min={60} max={140} value={photoFilter.saturate} onChange={(e) => setPhotoFilter((p) => ({ ...p, saturate: Number(e.target.value) }))} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>따스함</span><span>{photoFilter.warmth}%</span></span><input type="range" min={0} max={35} value={photoFilter.warmth} onChange={(e) => setPhotoFilter((p) => ({ ...p, warmth: Number(e.target.value) }))} className="w-full accent-[#C47B6A]" /></label>
                </div>
              </div>
            </>
          )}

          {/* ==================== TAB 3: 로고 · 브랜드 키트 잠금 ==================== */}
          {leftTab === 'brand' && (
            <>
              {/* 3-1. 공방 로고 업로드 & 배치 제어 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">공방 로고 업로드 · 워터마크</span>
                  {logoDataUrl && (
                    <button type="button" onClick={() => onUpdateLogo?.('')} className="text-[10.5px] font-bold text-rose-500 hover:underline cursor-pointer">로고 삭제</button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className={`w-14 h-14 rounded-xl border flex items-center justify-center overflow-hidden shrink-0 ${ui.card}`}>
                    {logoDataUrl ? <img src={logoDataUrl} alt="공방 로고" className="max-w-full max-h-full object-contain p-1" /> : <span className={`text-[10px] ${ui.muted}`}>미등록</span>}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <button type="button" onClick={() => logoInputRef.current?.click()} className={`w-full h-8.5 px-3 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btnPri}`}>
                      <Upload className="w-3.5 h-3.5" /> {logoDataUrl ? '공방 로고 교체 (PNG/JPG)' : '공방 로고 업로드'}
                    </button>
                    <p className={`text-[10px] ${ui.muted}`}>투명 배경 PNG 로고를 올리면 모든 홍보물에 깔끔하게 올라갑니다.</p>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {[
                    { id: 'top_right', l: '우상단' },
                    { id: 'top_left', l: '좌상단' },
                    { id: 'top_center', l: '상중앙' },
                    { id: 'bottom_right', l: '우하단' },
                    { id: 'off', l: '숨김' }
                  ].map((pos) => (
                    <button key={pos.id} type="button" onClick={() => updateBrand({ logoPos: pos.id })} className={`h-7 rounded-lg border text-[10px] font-bold cursor-pointer ${brandKit.logoPos === pos.id ? ui.btnPri : ui.btn}`}>
                      {pos.l}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <label className="space-y-0.5"><span className="flex justify-between"><span>로고 크기</span><span>{brandKit.logoScale}%</span></span><input type="range" min={50} max={165} value={brandKit.logoScale} onChange={(e) => updateBrand({ logoScale: Number(e.target.value) })} className="w-full accent-[#C47B6A]" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>투명도</span><span>{brandKit.logoOpacity}%</span></span><input type="range" min={25} max={100} value={brandKit.logoOpacity} onChange={(e) => updateBrand({ logoOpacity: Number(e.target.value) })} className="w-full accent-[#C47B6A]" /></label>
                </div>

                <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                  <input type="checkbox" checked={Boolean(brandKit.logoCircle)} onChange={(e) => updateBrand({ logoCircle: e.target.checked })} className="accent-[#C47B6A]" />
                  <span>로고 뒤에 화이트 원형 배지 깔기 (어두운 사진 위 가독성↑)</span>
                </label>
              </div>

              {/* 3-2. 브랜드 컬러 팔레트 & 폰트 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <span className="text-[11.5px] font-extrabold block">시그니처 팔레트 · 서체</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {BRAND_THEMES.map((t) => (
                    <button key={t.id} type="button" onClick={() => setThemeId(t.id)} className={`h-8.5 px-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${themeId === t.id ? 'border-[#C47B6A] ring-1 ring-[#C47B6A]/40' : ''} ${ui.btn}`}>
                      <span className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0" style={{ background: `linear-gradient(135deg, ${t.bg1}, ${t.badge})` }} />
                      <span className="truncate">{t.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <Type className="w-3.5 h-3.5 text-[#C47B6A]" />
                    <button type="button" onClick={() => updateBrand({ fontFamily: 'pretendard' })} className={`h-7 px-2.5 rounded-lg border text-[10.5px] cursor-pointer ${brandKit.fontFamily !== 'maruburi' ? ui.btnPri : ui.btn}`}>고딕 (프리텐다드)</button>
                    <button type="button" onClick={() => updateBrand({ fontFamily: 'maruburi' })} className={`h-7 px-2.5 rounded-lg border text-[10.5px] cursor-pointer ${brandKit.fontFamily === 'maruburi' ? ui.btnPri : ui.btn}`}>명조 (마루부리)</button>
                  </div>
                  <label className="inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer" title="포인트 컬러 직접 지정">
                    <span>포인트</span>
                    <input type="color" value={brandKit.accentOverride || baseThm.badge} onChange={(e) => updateBrand({ accentOverride: e.target.value })} className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer" />
                    {brandKit.accentOverride && <button type="button" onClick={() => updateBrand({ accentOverride: '' })} className="text-[9.5px] underline">기본</button>}
                  </label>
                </div>
              </div>

              {/* 3-3. 브랜드 키트 정보 & 잠금 */}
              <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold">블라썸토퍼 브랜드 키트 정보</span>
                  <button type="button" onClick={() => setBrandKit((p) => ({ ...p, locked: !p.locked }))} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${brandKit.locked ? ui.btnPri : ui.btn}`}>
                    {brandKit.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    <span>{brandKit.locked ? '잠금 ON' : '수정 가능'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="text" value={brandKit.workshopName} onChange={(e) => updateBrand({ workshopName: e.target.value })} placeholder="공방명" className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.input}`} />
                  <input type="text" value={brandKit.handle} onChange={(e) => updateBrand({ handle: e.target.value })} placeholder="인스타 계정" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                  <input type="text" value={brandKit.location} onChange={(e) => updateBrand({ location: e.target.value })} placeholder="지역" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                  <input type="text" value={brandKit.blogId} onChange={(e) => updateBrand({ blogId: e.target.value })} placeholder="블로그 주소" className={`h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                </div>
                <input type="text" value={brandKit.tagline} onChange={(e) => updateBrand({ tagline: e.target.value })} placeholder="공방 슬로건" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                <input type="text" value={brandKit.contactLine} onChange={(e) => updateBrand({ contactLine: e.target.value })} placeholder="하단 예약/문의 CTA 문구" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
              </div>
            </>
          )}

          {/* ==================== TAB 4: 3채널 카피 · 홍보물 아카이브 ==================== */}
          {leftTab === 'copy' && (
            <>
              <div className={`p-3 rounded-2xl border space-y-2 ${ui.panel}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-extrabold">3채널 홍보 본문 자동 생성</span>
                  <button type="button" onClick={handleCopyChannelText} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
                    {copiedFlag === 'text' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedFlag === 'text' ? '복사됨' : '문구 복사'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'insta', l: '인스타 캡션' },
                    { id: 'blog', l: '블로그 도입문' },
                    { id: 'kakao', l: '카톡 · 문자' }
                  ].map((ch) => (
                    <button key={ch.id} type="button" onClick={() => setCopyChannel(ch.id)} className={`h-7 rounded-lg border text-[10.5px] font-bold cursor-pointer ${copyChannel === ch.id ? ui.btnDark : ui.btn}`}>
                      {ch.l}
                    </button>
                  ))}
                </div>
                <textarea readOnly rows={8} value={channelCopy} className={`w-full p-2.5 rounded-xl border text-[11.5px] leading-relaxed outline-none resize-none ${ui.input}`} />
              </div>

              {/* 홍보물 아카이브 저장 / 재사용 */}
              <div className={`p-3 rounded-2xl border space-y-2.5 ${ui.panel}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold inline-flex items-center gap-1"><FolderOpen className="w-3.5 h-3.5 text-[#C47B6A]" /> 홍보물 보관함 ({savedDecks.length})</span>
                  <button type="button" onClick={() => setArchiveOpen((v) => !v)} className="text-[10.5px] font-bold text-[#C47B6A] cursor-pointer">{archiveOpen ? '접기' : '목록 열기'}</button>
                </div>
                <div className="flex gap-1.5">
                  <input type="text" value={archiveName} onChange={(e) => setArchiveName(e.target.value)} placeholder="예: 5월 어버이날 쿠폰 세트" className={`flex-1 min-w-0 h-8.5 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.input}`} />
                  <button type="button" onClick={handleSaveArchive} className={`h-8.5 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${ui.btnPri}`}>
                    <Save className="w-3.5 h-3.5" /> 저장
                  </button>
                </div>

                {(archiveOpen || savedDecks.length > 0) && (
                  <div className="space-y-1.5 max-h-[220px] overflow-y-auto">
                    {savedDecks.map((dk) => (
                      <div key={dk.id} className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${ui.card}`}>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold truncate">{dk.title}</div>
                          <div className={`text-[10px] ${ui.muted}`}>{dk.slides?.length || 1}장 · {dk.savedAt}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => { setFormatId(dk.formatId || 'ig_45'); setThemeId(dk.themeId || 'warm_linen'); setSlides(dk.slides || []); setActiveIdx(0); onNotify?.(`[${dk.title}] 홍보물을 불러왔습니다.`); }} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btnPri}`}>불러오기</button>
                          <button type="button" onClick={() => { const next = savedDecks.filter((x) => x.id !== dk.id); setSavedDecks(next); try { localStorage.setItem(PROMO_ARCHIVE_KEY, JSON.stringify(next)); } catch (_) {} }} className="p-1 opacity-55 hover:text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>

      {/* ================================================================= */}
      {/* 우측 7칸: 실시간 고해상도 캔버스 미리보기 + 3열 피드 시뮬레이터 + 원터치 출력 */}
      {/* ================================================================= */}
      <main className={`${mobilePanel === 'edit' ? 'hidden lg:flex' : 'flex-1 min-h-0 flex'} lg:col-span-7 flex-col overflow-hidden p-3 sm:p-4 gap-3`}>
        {/* 상단 미리보기 툴바 */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold font-mono ${ui.card}`}>
              {fmt.label} · {fmt.w}×{fmt.h}
            </span>
            <button type="button" onClick={() => setShowSafeZone((v) => !v)} className={`h-7.5 px-2.5 rounded-xl border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${showSafeZone ? ui.btnPri : ui.btn}`}>
              <Shield className="w-3 h-3" /> 세이프존
            </button>
            <button type="button" onClick={() => setGridPreviewMode((v) => !v)} className={`h-7.5 px-2.5 rounded-xl border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${gridPreviewMode ? ui.btnDark : ui.btn}`}>
              <Grid className="w-3 h-3" /> {gridPreviewMode ? '단일 캔버스' : '인스타 3열 미리보기'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={handleCopyImageToClipboard} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              {copiedFlag === 'img' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Clipboard className="w-3.5 h-3.5 text-[#C47B6A]" />}
              <span>이미지 복사</span>
            </button>
            <button type="button" onClick={handleSendToNaverBlog} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              <BookOpen className="w-3.5 h-3.5 text-[#6E8974]" /> 블로그 첨부
            </button>
            <button type="button" onClick={handleDownloadCurrentPng} className={`h-8 px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
              <Download className="w-3.5 h-3.5" /> PNG 저장
            </button>
            {slides.length > 1 && (
              <button type="button" onClick={handleBatchDownloadAll} className={`h-8 px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btnDark}`}>
                <Layers className="w-3.5 h-3.5" /> 전체 {slides.length}장 저장
              </button>
            )}
          </div>
        </div>

        {/* 중앙 프리뷰 영역: 단일 고해상도 캔버스 OR 인스타 3열 피드 프로필 시뮬레이터 */}
        <div className={`flex-1 min-h-0 rounded-2xl border flex items-center justify-center p-3 sm:p-5 overflow-auto ${ui.panel}`}>
          {gridPreviewMode ? (
            <div className={`w-full max-w-[440px] rounded-2xl border shadow-xl overflow-hidden ${ui.card}`}>
              <div className="px-4 py-3 border-b border-current/10 flex items-center gap-3">
                <div className="w-11 h-11 rounded-full border border-[#C47B6A]/40 bg-[#FAF5EE] flex items-center justify-center overflow-hidden shrink-0">
                  {logoDataUrl ? <img src={logoDataUrl} alt="logo" className="w-full h-full object-contain p-1" /> : <span className="text-[11px] font-black text-[#C47B6A]">BT</span>}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-extrabold truncate">{brandKit.handle}</div>
                  <div className={`text-[11px] truncate ${ui.muted}`}>{brandKit.workshopName} · {brandKit.tagline}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-black/5">
                {Array.from({ length: 9 }, (_, i) => {
                  const thumb = gridThumbs[i];
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => { if (i < slides.length) { setActiveIdx(i); setGridPreviewMode(false); } }}
                      className="aspect-[4/5] relative overflow-hidden bg-black/[0.04] cursor-pointer"
                    >
                      {thumb ? (
                        <img src={thumb} alt={`slide ${i + 1}`} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] opacity-35">피드 슬롯</div>
                      )}
                      {i === safeIdx && <span className="absolute inset-0 ring-2 ring-inset ring-[#C47B6A]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <canvas
                ref={previewCanvasRef}
                style={{
                  aspectRatio: `${fmt.w} / ${fmt.h}`,
                  maxHeight: '100%',
                  maxWidth: '100%'
                }}
                className="rounded-xl shadow-2xl border border-black/10 object-contain"
              />
            </div>
          )}
        </div>

        {/* 하단 빠른 가이드 바 */}
        <div className={`shrink-0 px-3 py-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[10.5px] ${ui.card} ${ui.muted}`}>
          <span className="inline-flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#C47B6A]" />
            <span>현재 카드 #{safeIdx + 1} · {LAYOUT_PRESETS.find((l) => l.id === activeSlide.layout)?.label} · {thm.label}</span>
          </span>
          <span>로고·브랜드 키트는 자동 저장되며 다음 홍보물 제작 시 그대로 유지됩니다.</span>
        </div>
      </main>

      {/* 누끼 스튜디오 내장 모달 (배경 딴 투명 PNG 바로 카드에 적용!) */}
      <BlossomPhotoCutout
        isOpen={cutoutOpen}
        onClose={() => setCutoutOpen(false)}
        onCommitCutout={({ src }) => {
          updateSlide({ mediaKind: 'cutout', photoSrc: src, cutoutShadow: true });
          onNotify?.('누끼 투명 PNG가 홍보물 카드에 바로 올라갔습니다!');
        }}
        workflow={workflow}
        boardW={180}
        boardH={180}
        isDark={isDark}
      />
    </div>
  );
}
