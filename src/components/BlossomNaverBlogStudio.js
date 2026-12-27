// src/components/BlossomNaverBlogStudio.js
// 블라썸토퍼 아틀리에 — 네이버 블로그 고밀도 SEO · 스마트에디터 ONE 리치 HTML 복사 · 실시간 모바일/PC 미리보기 · 대표 썸네일 자동 생성 · 인스타/PT 원클릭 연동 스튜디오 v3.0
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  Copy,
  Download,
  Eye,
  Film,
  Hash,
  ImagePlus,
  LayoutTemplate,
  Palette,
  PanelRight,
  Plus,
  Presentation,
  Sparkles,
  Trash2,
  Upload,
  X
} from 'lucide-react';

const DRAFT_STORAGE_KEY = 'blossom_naver_blog_draft_v3';
const PROMO_BRIDGE_KEY = 'blossom_promo_bridge_v1';

// ============================================================================
// [1] 5대 공방 품목 × 4종 목적별 고밀도 네이버 SEO 프리셋 (C-Rank / D.I.A.+ 최적화)
// ============================================================================
const POST_ARCHETYPES = [
  { id: 'oneday', label: '원데이 클래스 모집·후기', badge: '전환율 1위' },
  { id: 'group', label: '단체 출강 · 학교/기업', badge: '출강 제안' },
  { id: 'order', label: '맞춤 주문제작 · 스토어', badge: '구매 전환' },
  { id: 'cert', label: '창업반 · 자격증 커리큘럼', badge: '고단가' }
];

const BLOG_FONTS = [
  { id: 'pretendard', label: '모던 고딕 (Pretendard)', family: "'Pretendard','Malgun Gothic',sans-serif" },
  { id: 'nanum_gothic', label: '나눔고딕 (네이버 기본)', family: "'Nanum Gothic','Malgun Gothic',sans-serif" },
  { id: 'noto_serif', label: '매거진 명조 (Serif)', family: "'Noto Serif KR','Batang',Georgia,serif" },
  { id: 'gowun_dodum', label: '감성 라운드 (고운돋움)', family: "'Gowun Dodum','Pretendard',sans-serif" },
  { id: 'maruburi', label: '마루부리 세리프', family: "'MaruBuri','Nanum Myeongjo',serif" },
  { id: 'hand', label: '손글씨 무드', family: "'Nanum Pen Script','Gowun Batang',cursive,serif" }
];

// 네이버 스마트에디터 ONE은 CSS transform/clip-path를 제거하므로, 모양·각도·오버레이 문구가 설정된 사진은 고해상도 PNG로 베이킹해 100% 그대로 붙여넣기 보장!
async function bakeStyledPhotoForNaver(imObj, opts = {}) {
  const { shape = 'rounded', angle = 0, overlayText = '', overlayPos = 'bottom', accent = '#0F766E', fontFamily = "'Pretendard',sans-serif" } = opts;
  const needsBake = (shape && shape !== 'rect' && shape !== 'rounded') || Math.abs(Number(angle) || 0) > 0.5 || Boolean((overlayText || '').trim());
  if (!needsBake || !imObj?.src) return imObj?.src || '';

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const W = 900;
      const ar = img.naturalWidth / Math.max(1, img.naturalHeight);
      const H = Math.max(420, Math.min(1100, Math.round(W / Math.max(0.65, Math.min(1.8, ar)))));
      const pad = Math.abs(angle) > 0 ? 54 : 12;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      const rx = pad, ry = pad, rw = W - pad * 2, rh = H - pad * 2;
      ctx.save();
      if (Math.abs(angle) > 0) {
        ctx.translate(W / 2, H / 2);
        ctx.rotate((angle * Math.PI) / 180);
        ctx.translate(-W / 2, -H / 2);
      }
      ctx.beginPath();
      if (shape === 'arch') {
        const ra = Math.min(rw / 2, rh * 0.48);
        ctx.moveTo(rx, ry + rh); ctx.lineTo(rx, ry + ra);
        ctx.arc(rx + rw / 2, ry + ra, rw / 2, Math.PI, 0, false);
        ctx.lineTo(rx + rw, ry + rh); ctx.closePath();
      } else if (shape === 'circle') {
        const rad = Math.min(rw, rh) / 2;
        ctx.arc(rx + rw / 2, ry + rh / 2, rad, 0, Math.PI * 2);
      } else {
        ctx.roundRect(rx, ry, rw, rh, 22);
      }
      ctx.clip();
      const sc = Math.max(rw / img.naturalWidth, rh / img.naturalHeight);
      ctx.drawImage(img, rx + (rw - img.naturalWidth * sc) / 2, ry + (rh - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);

      if ((overlayText || '').trim()) {
        const ty = overlayPos === 'top' ? ry + 64 : overlayPos === 'center' ? ry + rh / 2 : ry + rh - 56;
        ctx.fillStyle = 'rgba(15,15,18,0.68)';
        ctx.font = `900 32px ${fontFamily}`;
        const tw = Math.min(rw - 48, ctx.measureText(overlayText).width + 44);
        ctx.beginPath(); ctx.roundRect(rx + (rw - tw) / 2, ty - 28, tw, 56, 28); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(overlayText, rx + rw / 2, ty + 1);
      }
      ctx.restore();
      void accent;
      resolve(c.toDataURL('image/png', 0.94));
    };
    img.onerror = () => resolve(imObj.src);
    img.src = imObj.src;
  });
}

const BLOG_THEMES = [
  { id: 'atelier_teal', name: '아틀리에 딥틸', primary: '#0F766E', soft: '#F0FDFA', border: '#99F6E4', text: '#134E4A' },
  { id: 'blossom_rose', name: '블라썸 테라코타', primary: '#C47B6A', soft: '#FDF6F3', border: '#EED2C7', text: '#6D3528' },
  { id: 'editorial_ink', name: '매거진 차콜', primary: '#1C1917', soft: '#F5F4F0', border: '#D6D3CD', text: '#1C1917' },
  { id: 'warm_amber', name: '골드 선캐처', primary: '#B45309', soft: '#FFFBEB', border: '#FDE68A', text: '#78350F' },
  { id: 'botanical_olive', name: '보태니컬 세이지', primary: '#3F6212', soft: '#F7FEE7', border: '#D9F99D', text: '#365314' }
];

const CRAFT_SEO_PACKS = {
  topper: {
    key: 'topper',
    name: '토퍼',
    defaultKeywords: ['김포 공방', '김포 원데이클래스', '케이크 토퍼', '블라썸토퍼'],
    goldenChips: ['김포한강신도시 공방', '김포 토퍼 제작', '페이퍼아트 원데이', '생일 토퍼 주문제작', '토퍼 창업반', '김포 이색데이트', '기념일 토퍼', '여행 토퍼'],
    price: '원데이 45,000원 / 맞춤 제작 12,000원~',
    duration: '약 90분~120분 (포장 포함)',
    tags: '#김포공방 #김포원데이클래스 #케이크토퍼 #블라썸토퍼 #김포토퍼 #생일토퍼 #페이퍼아트 #토퍼원데이 #김포한강신도시공방 #김포데이트 #기념일토퍼 #환갑토퍼 #주문제작토퍼 #핸드메이드공방 #공방창업'
  },
  glass_art: {
    key: 'glass_art',
    name: '글라스아트',
    defaultKeywords: ['김포 공방', '김포 원데이클래스', '글라스아트', '블라썸토퍼'],
    goldenChips: ['김포 글라스아트', '스테인드글라스 원데이', '선캐처 만들기', '김포한강신도시 원데이', '불없는 스테인드글라스', '집들이 선물 추천', '김포 커플데이트', '글라스아트 자격증'],
    price: '원데이 45,000원~ (선캐처/트레이/무드등)',
    duration: '약 120분 (당일 완성·포장)',
    tags: '#김포공방 #김포원데이클래스 #글라스아트 #블라썸토퍼 #김포글라스아트 #스테인드글라스 #선캐처만들기 #김포이색데이트 #감성공방 #유리공예 #집들이선물 #취미클래스 #김포한강신도시 #핸드메이드선물 #원데이클래스추천'
  },
  jesmonite: {
    key: 'jesmonite',
    name: '제스모나이트',
    defaultKeywords: ['김포 공방', '김포 원데이클래스', '제스모나이트', '블라썸토퍼'],
    goldenChips: ['테라조 트레이', '친환경 수성레진', '김포 제스모나이트', '인테리어 오브제', '김포 커플체험', '기업 출강 원데이', '제스모나이트 자격증', '집들이 오브제'],
    price: '원데이 45,000원~ (오벌 트레이·코스터)',
    duration: '약 90분 (샌딩·방수 실러 마감 포함)',
    tags: '#김포공방 #김포원데이클래스 #제스모나이트 #블라썸토퍼 #테라조트레이 #친환경공예 #인테리어오브제 #김포데이트 #집들이선물 #수성레진 #트레이만들기 #김포한강신도시 #취미생활 #기업출강 #오브제클래스'
  },
  foaming_ceramic: {
    key: 'foaming_ceramic',
    name: '발포세라믹',
    defaultKeywords: ['김포 공방', '김포 원데이클래스', '발포세라믹', '블라썸토퍼'],
    goldenChips: ['가마없는 도자기', '발포세라믹 오브제', '김포 발포세라믹', '감성 인테리어 소품', '키즈 공예 체험', '주말 취미 클래스', '발포세라믹 자격증', '핸드메이드 트레이'],
    price: '원데이 40,000원~ (오브제·트레이)',
    duration: '약 90분 (당일 경화·방수 마감)',
    tags: '#김포공방 #김포원데이클래스 #발포세라믹 #블라썸토퍼 #도자기오브제 #가마없는도자기 #감성인테리어 #김포한강신도시 #주말데이트 #오브제만들기 #핸드메이드소품 #공방체험 #키즈원데이 #취미클래스'
  },
  shrinkles: {
    key: 'shrinkles',
    name: '슈링클스',
    defaultKeywords: ['김포 공방', '김포 원데이클래스', '슈링클스', '블라썸토퍼'],
    goldenChips: ['슈링클스 키링', '지비츠 만들기', '어린이 공예 체험', '학교 단체 출강', 'UV레진 코팅', '나만의 굿즈', '김포 키즈클래스', '방과후 출강'],
    price: '원데이 25,000원~ / 단체 출강 별도 견적',
    duration: '약 60분~90분 (열수축 + UV레진 코팅)',
    tags: '#김포공방 #김포원데이클래스 #슈링클스 #블라썸토퍼 #슈링클스키링 #지비츠만들기 #어린이체험 #학교출강 #레진키링 #핸드메이드키링 #키즈클래스 #김포한강신도시 #단체출강 #공예체험'
  }
};

function detectCraftKey(categoryId = '', categoryLabel = '') {
  const s = `${categoryId} ${categoryLabel}`.toLowerCase();
  if (s.includes('glass') || s.includes('글라스')) return 'glass_art';
  if (s.includes('jesmo') || s.includes('제스모')) return 'jesmonite';
  if (s.includes('foam') || s.includes('발포')) return 'foaming_ceramic';
  if (s.includes('shrink') || s.includes('슈링')) return 'shrinkles';
  return 'topper';
}

function mkBlockId(prefix = 'blk') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// 95점+ 고밀도 네이버 SEO 풀 패키지 자동 빌더!
function buildHighDensityBlogPreset(craftKey, archetypeId, projectTitle = '') {
  const pack = CRAFT_SEO_PACKS[craftKey] || CRAFT_SEO_PACKS.topper;
  const craftName = pack.name;
  const cleanProj = projectTitle && !projectTitle.startsWith('새 ') ? projectTitle : `감성 ${craftName} 작품`;

  const titles = {
    oneday: `김포 공방 ${craftName} 원데이클래스 후기 | 초보자도 2시간 완성 블라썸토퍼`,
    group: `김포 공방 ${craftName} 단체 출강 · 학교 기업 원데이클래스 후기 | 블라썸토퍼`,
    order: `김포 ${craftName} 맞춤 주문제작 | 기념일 선물 추천 블라썸토퍼 제작기`,
    cert: `김포 ${craftName} 자격증·창업반 커리큘럼 안내 | 실전 공방 운영 블라썸토퍼`
  };

  const leadQuotes = {
    oneday: `손재주가 없어도 괜찮아요!\n김포 한강신도시 블라썸토퍼에서 1:1 맞춤으로 완성하는 감성 ${craftName} 원데이클래스 생생 후기입니다.`,
    group: `기업 워크숍 · 학교 · 기관 맞춤형 ${craftName} 단체 출강!\n모든 재료 키트와 체계적인 PT 자료로 인원이 많아도 완성도 높게 진행합니다.`,
    order: `세상에 하나뿐인 맞춤 디자인으로 소중한 날을 특별하게.\n김포 블라썸토퍼에서 1:1 시안 상담부터 꼼꼼한 마감까지 직접 제작해 드립니다.`,
    cert: `취미를 넘어 나만의 공방 창업까지!\n실제 판매와 출강 현장에서 바로 쓰이는 블라썸토퍼만의 ${craftName} 실전 커리큘럼을 공개합니다.`
  };

  const blocks = [
    {
      id: mkBlockId('qt'),
      type: 'quote',
      style: 'bar',
      text: leadQuotes[archetypeId] || leadQuotes.oneday
    },
    {
      id: mkBlockId('hd'),
      type: 'heading',
      badge: '01',
      text: `김포 공방 블라썸토퍼에서 만나는 ${craftName} 매력 포인트`
    },
    {
      id: mkBlockId('bd'),
      type: 'body',
      text: `안녕하세요, 김포한강신도시에서 따뜻한 수공예 클래스를 운영하고 있는 블라썸토퍼입니다.\n\n요즘 김포 원데이클래스나 주말 이색 데이트로 ${craftName} 클래스를 찾아주시는 분들이 정말 많으세요. 오늘 소개해 드릴 [${cleanProj}] 작업은 처음 방문하시는 초보자분들도 컬러 선택부터 마감까지 즐겁게 몰입해 완성할 수 있도록 1:1 맞춤 커리큘럼으로 구성되어 있습니다.\n\n시중 기성품에서는 느낄 수 없는 손끝의 디테일과 색감 조화가 살아 있어, 직접 완성해 보시면 만족도가 훨씬 높습니다.`
    },
    {
      id: mkBlockId('chk'),
      type: 'checklist',
      title: `블라썸토퍼 ${craftName} 클래스만의 4가지 차별점`,
      items: [
        '도안 설계부터 재료 세팅까지 완벽 준비 — 몸만 가볍게 오셔도 됩니다.',
        '초보자·똥손도 실패 없는 1:1 단계별 대형 PT 가이드 & 시연 제공',
        '다양한 컬러 팔레트·특수 소재를 직접 보고 취향대로 커스텀 가능',
        '완성 직후 감성 포토존 촬영 + 선물용 안전 포장까지 원스톱 제공'
      ]
    },
    {
      id: mkBlockId('hd'),
      type: 'heading',
      badge: '02',
      text: `${craftName} 제작 과정 한눈에 보기 (초보자 2시간 완성)`
    },
    {
      id: mkBlockId('bd'),
      type: 'body',
      text: `김포 공방 블라썸토퍼 수업은 무조건 어렵게 설명하기보다, 눈으로 바로 이해되는 순서별 PT 자료와 함께 차근차근 진행합니다.\n\n1단계에서는 완성 이미지를 먼저 확인하고 내가 원하는 무드의 색감과 소재를 고릅니다. 2단계에서는 핵심 포인트를 짚어드리며 천천히 손에 익히는 시간을 갖고, 마지막 3단계에서는 디테일 마감과 내구성 코팅까지 꼼꼼히 검수해 당일 바로 가져가실 수 있도록 마무리합니다.\n\n수강생분들이 가장 많이 하시는 말씀이 "시간 가는 줄 모르고 힐링했어요", "제가 만든 게 맞나 싶을 정도로 퀄리티가 좋아요!"입니다.`
    },
    {
      id: mkBlockId('div'),
      type: 'divider',
      style: 'brand'
    },
    {
      id: mkBlockId('hd'),
      type: 'heading',
      badge: '03',
      text: `김포 원데이클래스 커리큘럼 · 소요시간 · 수강 안내`
    },
    {
      id: mkBlockId('tbl'),
      type: 'table',
      title: `블라썸토퍼 ${craftName} 클래스 상세 안내표`,
      headers: ['구분', '상세 내용', '비고'],
      rows: [
        ['클래스 종목', `${craftName} 원데이 / 맞춤 클래스`, '초보자 가능'],
        ['소요 시간', pack.duration, '개인차 ±15분'],
        ['수강 인원', '1:1 ~ 최대 4인 소수 정예 예약제', '단체 출강 별도'],
        ['수강 혜택', `${pack.price}`, '재료·포장 포함'],
        ['운영 위치', '김포한강신도시 블라썸토퍼 아틀리에', '주차 가능']
      ]
    },
    {
      id: mkBlockId('hd'),
      type: 'heading',
      badge: '04',
      text: `수강 전 자주 묻는 질문 (Q&A)`
    },
    {
      id: mkBlockId('faq'),
      type: 'faq',
      items: [
        { q: '미술이나 공예를 한 번도 해본 적 없는데 따라갈 수 있을까요?', a: '물론입니다! 김포 원데이클래스 방문객의 90% 이상이 완전 처음이시며, 1:1 눈높이 맞춤 지도와 정밀 도안으로 누구나 퀄리티 높게 완성하실 수 있습니다.' },
        { q: '완성한 작품은 당일에 바로 가져갈 수 있나요?', a: `네, ${craftName} 원데이클래스는 수업 당일 깔끔하게 포장해 바로 픽업해 가실 수 있습니다.` },
        { q: '혼자 신청하거나 아이와 함께 방문해도 되나요?', a: '1인 수강도 대환영이며, 커플 데이트·친구 모임·키즈 동반 클래스 모두 프라이빗하게 예약 가능합니다.' }
      ]
    },
    {
      id: mkBlockId('info'),
      type: 'info_card',
      title: '📍 김포 블라썸토퍼 아틀리에 오시는 길 & 예약 안내',
      lines: [
        '• 위치: 경기도 김포시 김포한강신도시 블라썸토퍼 공방 (예약 확정 시 상세 주소 안내)',
        '• 운영: 화~토 11:00 / 14:00 / 19:00 (일·월 및 저녁 시간 사전 조율 가능)',
        '• 주차: 건물 내 편리한 주차 가능 · 프라이빗 소수 정예 수업',
        '• 출강/주문: 학교·기업·관공서 단체 출강 및 스마트스토어/아이디어스 맞춤 주문 가능'
      ]
    },
    {
      id: mkBlockId('cta'),
      type: 'cta',
      eyebrow: 'RESERVATION & INQUIRY',
      headline: `김포 공방 ${craftName} 원데이클래스 · 맞춤 주문 문의`,
      subline: '네이버 톡톡 · 카카오톡 채널 · 인스타그램 @blossom_topper_ DM으로 편하게 문의해 주세요!',
      buttonText: '실시간 예약 · 일정 문의하기 →'
    }
  ];

  return {
    title: titles[archetypeId] || titles.oneday,
    keywordsText: pack.defaultKeywords.join(', '),
    hashtags: pack.tags,
    blocks
  };
}

// ============================================================================
// [2] 대표 블로그 썸네일 (1200×1200 / 1200×630) 캔버스 렌더러
// ============================================================================
function renderBlogThumbnail(canvas, opts) {
  if (!canvas) return;
  const { W = 1200, H = 1200, heroImg, title, eyebrow, badge, theme, style = 'editorial' } = opts;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  const s = Math.min(W, H) / 1200;

  ctx.save();
  // 배경
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.soft);
  bg.addColorStop(1, '#EFEAE2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
    const iw = heroImg.naturalWidth, ih = heroImg.naturalHeight;
    if (style === 'split') {
      const rx = 56 * s, ry = 56 * s, rw = W - 112 * s, rh = H * 0.58;
      ctx.save();
      ctx.shadowColor = 'rgba(20,18,16,0.16)';
      ctx.shadowBlur = 32 * s;
      ctx.shadowOffsetY = 12 * s;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 28 * s); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 28 * s); ctx.clip();
      const sc = Math.max(rw / iw, rh / ih);
      ctx.drawImage(heroImg, rx + (rw - iw * sc) / 2, ry + (rh - ih * sc) / 2, iw * sc, ih * sc);
      ctx.restore();
    } else {
      const sc = Math.max(W / iw, H / ih);
      ctx.drawImage(heroImg, (W - iw * sc) / 2, (H - ih * sc) / 2, iw * sc, ih * sc);
      const scrim = ctx.createLinearGradient(0, H * 0.35, 0, H);
      scrim.addColorStop(0, 'rgba(15,15,18,0.05)');
      scrim.addColorStop(0.55, 'rgba(15,15,18,0.48)');
      scrim.addColorStop(1, 'rgba(15,15,18,0.88)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, W, H);
    }
  } else {
    // 깔끔한 매거진 커버 패턴
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(48 * s, 48 * s, W - 96 * s, H - 96 * s);
  }

  const isOverlay = heroImg && style !== 'split';
  const ink = isOverlay ? '#FFFFFF' : '#1C1917';
  const subCol = isOverlay ? 'rgba(255,255,255,0.84)' : theme.primary;

  // 상단 배지
  ctx.fillStyle = theme.primary;
  ctx.beginPath(); ctx.roundRect(68 * s, 72 * s, 260 * s, 48 * s, 24 * s); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(22 * s)}px Pretendard, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(badge || '김포 원데이클래스', 198 * s, 96 * s);
  ctx.textBaseline = 'alphabetic';

  // 하단 타이포그래피
  const tx = 68 * s;
  const maxW = W - 136 * s;
  const yStart = style === 'split' ? H * 0.72 : H * 0.68;

  ctx.textAlign = 'left';
  ctx.fillStyle = subCol;
  ctx.font = `800 ${Math.round(24 * s)}px ui-monospace, monospace`;
  ctx.fillText(eyebrow || 'GIMPO ATELIER · BLOSSOM TOPPER', tx, yStart);

  ctx.fillStyle = ink;
  const fSize = Math.round((W > H ? 54 : 64) * s);
  ctx.font = `900 ${fSize}px Pretendard, 'Malgun Gothic', sans-serif`;
  const cleanTitle = String(title || '블라썸토퍼 공방 원데이클래스').replace(/\|.*$/, '').trim();
  const lines = [];
  let cur = '';
  for (let i = 0; i < cleanTitle.length; i++) {
    const nxt = cur + cleanTitle[i];
    if (ctx.measureText(nxt).width > maxW && cur) {
      lines.push(cur);
      cur = cleanTitle[i];
      if (lines.length >= 2) break;
    } else cur = nxt;
  }
  if (cur && lines.length < 2) lines.push(cur);
  lines.forEach((ln, idx) => ctx.fillText(ln, tx, yStart + (72 + idx * (fSize * 1.22)) * s));

  ctx.fillStyle = isOverlay ? 'rgba(255,255,255,0.75)' : '#78716C';
  ctx.font = `700 ${Math.round(24 * s)}px ui-monospace, monospace`;
  ctx.fillText('@blossom_topper_  ·  김포한강신도시 공방', tx, H - 56 * s);
  ctx.restore();
}

// ============================================================================
// [3] 네이버 스마트에디터 ONE 전용 리치 HTML 직렬화 (Ctrl+V 그대로 복붙!)
// ============================================================================
function buildNaverRichHtml(title, blocks, hashtags, theme, typoOpts = {}) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br/>');
  const fam = typoOpts.fontFamily || "'Pretendard','Malgun Gothic',sans-serif";
  const basePx = typoOpts.fontSizePx || 15;
  const parts = [];

  parts.push(`<div style="font-family:${fam};color:#222;line-height:1.88;font-size:${basePx}px;max-width:740px;">`);
  parts.push(`<h2 style="font-size:22px;font-weight:800;color:#111;margin:0 0 20px 0;">${esc(title)}</h2>`);

  blocks.forEach((b) => {
    if (b.type === 'quote') {
      parts.push(`<blockquote style="margin:20px 0;padding:16px 20px;border-left:4px solid ${theme.primary};background:${theme.soft};color:${theme.text};font-size:15px;font-weight:600;border-radius:0 10px 10px 0;">${esc(b.text)}</blockquote>`);
    } else if (b.type === 'heading') {
      parts.push(`<h3 style="margin:30px 0 12px 0;padding-left:12px;border-left:5px solid ${theme.primary};font-size:${basePx + 3}px;font-weight:800;color:#111;text-align:${b.align || 'left'};">${b.badge ? `<span style="color:${theme.primary};margin-right:6px;">${esc(b.badge)}</span>` : ''}${esc(b.text)}</h3>`);
    } else if (b.type === 'body') {
      parts.push(`<p style="margin:12px 0;font-size:${basePx}px;color:#333;line-height:1.9;text-align:${b.align || 'left'};">${esc(b.text)}</p>`);
    } else if (b.type === 'photo') {
      const imgs = b.images || (b.src ? [{ src: b.src, alt: b.alt || '' }] : []);
      if (imgs.length > 0) {
        const cols = imgs.length >= 3 ? 3 : imgs.length === 2 ? 2 : 1;
        parts.push(`<div style="margin:18px 0;text-align:center;">`);
        if (cols > 1) {
          parts.push(`<table style="width:100%;border-collapse:separate;border-spacing:6px;"><tr>${imgs.map((im) => `<td style="width:${Math.floor(100 / cols)}%;vertical-align:top;"><img src="${im.src}" alt="${esc(im.alt || b.caption || title)}" style="width:100%;border-radius:10px;display:block;"/></td>`).join('')}</tr></table>`);
        } else {
          parts.push(`<img src="${imgs[0].src}" alt="${esc(imgs[0].alt || b.caption || title)}" style="max-width:100%;border-radius:12px;display:block;margin:0 auto;"/>`);
        }
        if (b.caption) parts.push(`<div style="font-size:12.5px;color:#78716c;margin-top:8px;">▲ ${esc(b.caption)}</div>`);
        parts.push(`</div>`);
      }
    } else if (b.type === 'checklist') {
      const li = (b.items || []).filter(Boolean).map((it) => `<li style="margin:6px 0;">✔ ${esc(it)}</li>`).join('');
      parts.push(`<div style="margin:20px 0;padding:16px 20px;background:${theme.soft};border:1px solid ${theme.border};border-radius:12px;"><div style="font-weight:800;color:${theme.primary};margin-bottom:8px;">${esc(b.title)}</div><ul style="list-style:none;padding:0;margin:0;color:#333;">${li}</ul></div>`);
    } else if (b.type === 'table') {
      const ths = (b.headers || []).map((h) => `<th style="background:${theme.primary};color:#fff;padding:10px 12px;text-align:left;font-size:13.5px;">${esc(h)}</th>`).join('');
      const trs = (b.rows || []).map((row, ri) => `<tr style="background:${ri % 2 === 0 ? '#ffffff' : theme.soft};">${row.map((cell, ci) => `<td style="padding:10px 12px;border-bottom:1px solid #e7e5e4;font-size:13.5px;font-weight:${ci === 0 ? '700' : '400'};color:#292524;">${esc(cell)}</td>`).join('')}</tr>`).join('');
      parts.push(`<div style="margin:22px 0;">${b.title ? `<div style="font-size:13.5px;font-weight:800;color:${theme.primary};margin-bottom:8px;">■ ${esc(b.title)}</div>` : ''}<table style="width:100%;border-collapse:collapse;border:1px solid #e7e5e4;"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
    } else if (b.type === 'faq') {
      const qas = (b.items || []).map((it) => `<div style="margin:10px 0;padding:12px 16px;background:#fafaf9;border:1px solid #e7e5e4;border-radius:10px;"><div style="font-weight:800;color:${theme.primary};margin-bottom:4px;">Q. ${esc(it.q)}</div><div style="color:#44403c;font-size:14px;">A. ${esc(it.a)}</div></div>`).join('');
      parts.push(`<div style="margin:20px 0;">${qas}</div>`);
    } else if (b.type === 'info_card') {
      const lns = (b.lines || []).filter(Boolean).map((ln) => `<div style="margin:4px 0;font-size:14px;color:#333;">${esc(ln)}</div>`).join('');
      parts.push(`<div style="margin:22px 0;padding:16px 20px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;"><div style="font-weight:800;color:#0f172a;margin-bottom:8px;">${esc(b.title)}</div>${lns}</div>`);
    } else if (b.type === 'cta') {
      parts.push(`<div style="margin:26px 0;padding:22px;background:${theme.primary};color:#ffffff;border-radius:14px;text-align:center;"><div style="font-size:11px;letter-spacing:1.5px;opacity:0.85;margin-bottom:6px;">${esc(b.eyebrow)}</div><div style="font-size:18px;font-weight:900;margin-bottom:6px;">${esc(b.headline)}</div><div style="font-size:13.5px;opacity:0.92;margin-bottom:14px;">${esc(b.subline)}</div><div style="display:inline-block;padding:10px 22px;background:#ffffff;color:${theme.primary};font-weight:900;border-radius:99px;font-size:14px;">${esc(b.buttonText)}</div></div>`);
    } else if (b.type === 'divider') {
      parts.push(`<hr style="border:0;border-top:1px dashed ${theme.border};margin:24px 0;"/>`);
    }
  });

  if (hashtags?.trim()) {
    parts.push(`<p style="margin:24px 0 0 0;color:${theme.primary};font-size:13.5px;font-weight:700;">${esc(hashtags)}</p>`);
  }
  parts.push(`</div>`);
  return parts.join('\n');
}

function buildPlainText(title, blocks, hashtags) {
  const out = [`[${title}]`, ''];
  blocks.forEach((b) => {
    if (b.type === 'quote') out.push(`"${b.text}"`, '');
    else if (b.type === 'heading') out.push(`■ ${b.badge ? `${b.badge}. ` : ''}${b.text}`, '');
    else if (b.type === 'body') out.push(b.text, '');
    else if (b.type === 'photo' && b.caption) out.push(`[사진] ${b.caption}`, '');
    else if (b.type === 'checklist') out.push(`[${b.title}]`, ...(b.items || []).map((x) => `✔ ${x}`), '');
    else if (b.type === 'table') out.push(`[${b.title || '안내표'}]`, ...(b.rows || []).map((r) => `• ${r.join(' : ')}`), '');
    else if (b.type === 'faq') out.push(...(b.items || []).flatMap((it) => [`Q. ${it.q}`, `A. ${it.a}`, '']));
    else if (b.type === 'info_card') out.push(b.title, ...(b.lines || []), '');
    else if (b.type === 'cta') out.push(`▶ ${b.headline}`, b.subline, '');
    else if (b.type === 'divider') out.push('────────────────────', '');
  });
  if (hashtags?.trim()) out.push(hashtags);
  return out.join('\n');
}

export default function BlossomNaverBlogStudio({
  project = null,
  categoryId = '',
  categoryLabel = '토퍼',
  isDark = false,
  onNotify = null,
  onOpenSocial = null,
  onOpenPT = null
}) {
  const craftKey = useMemo(() => detectCraftKey(categoryId, categoryLabel), [categoryId, categoryLabel]);
  const craftPack = CRAFT_SEO_PACKS[craftKey] || CRAFT_SEO_PACKS.topper;

  const [archetypeId, setArchetypeId] = useState('oneday');
  const [themeId, setThemeId] = useState(craftKey === 'glass_art' || craftKey === 'jesmonite' ? 'atelier_teal' : 'blossom_rose');
  const [blogFontId, setBlogFontId] = useState('pretendard');
  const [blogFontSizePx, setBlogFontSizePx] = useState(15);
  const activeBlogFont = useMemo(() => BLOG_FONTS.find((f) => f.id === blogFontId) || BLOG_FONTS[0], [blogFontId]);
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'edit' | 'preview'
  const [previewDevice, setPreviewDevice] = useState('mobile'); // 'mobile' | 'pc'
  const [rightTab, setRightTab] = useState('seo'); // 'seo' | 'thumb' | 'sns'
  const [rightOpen, setRightOpen] = useState(true);

  const initialPreset = useMemo(() => buildHighDensityBlogPreset(craftKey, 'oneday', project?.title || ''), [craftKey, project?.title]);

  const [title, setTitle] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${DRAFT_STORAGE_KEY}_${craftKey}`) || 'null');
      if (saved?.title) return saved.title;
    } catch (_) {}
    return initialPreset.title;
  });
  const [keywordsText, setKeywordsText] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${DRAFT_STORAGE_KEY}_${craftKey}`) || 'null');
      if (saved?.keywordsText) return saved.keywordsText;
    } catch (_) {}
    return initialPreset.keywordsText;
  });
  const [hashtags, setHashtags] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${DRAFT_STORAGE_KEY}_${craftKey}`) || 'null');
      if (saved?.hashtags) return saved.hashtags;
    } catch (_) {}
    return initialPreset.hashtags;
  });
  const [blocks, setBlocks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`${DRAFT_STORAGE_KEY}_${craftKey}`) || 'null');
      if (Array.isArray(saved?.blocks) && saved.blocks.length) return saved.blocks;
    } catch (_) {}
    return initialPreset.blocks;
  });

  // 대표 썸네일 스튜디오 상태
  const [thumbStyle, setThumbStyle] = useState('editorial'); // 'editorial' | 'split'
  const [thumbRatio, setThumbRatio] = useState('1:1'); // '1:1' | '16:9'
  const [thumbHeroSrc, setThumbHeroSrc] = useState('');
  const thumbCanvasRef = useRef(null);
  const thumbHeroImgRef = useRef(null);
  const photoAddInputRef = useRef(null);
  const thumbUploadInputRef = useRef(null);
  const [copiedMode, setCopiedMode] = useState('');

  const theme = useMemo(() => BLOG_THEMES.find((t) => t.id === themeId) || BLOG_THEMES[0], [themeId]);
  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);

  // 자동 임시저장
  useEffect(() => {
    try {
      localStorage.setItem(`${DRAFT_STORAGE_KEY}_${craftKey}`, JSON.stringify({ title, keywordsText, hashtags, blocks: blocks.map((b) => (b.type === 'photo' ? { ...b, images: (b.images || []).slice(0, 3) } : b)) }));
    } catch (_) {}
  }, [craftKey, title, keywordsText, hashtags, blocks]);

  // 첫 번째 업로드 사진을 썸네일 히어로로 자동 연결
  const firstPhotoSrc = useMemo(() => {
    for (const b of blocks) {
      if (b.type === 'photo' && b.images?.length && b.images[0]?.src) return b.images[0].src;
    }
    return '';
  }, [blocks]);

  const effectiveThumbSrc = thumbHeroSrc || firstPhotoSrc;

  useEffect(() => {
    if (!effectiveThumbSrc) {
      thumbHeroImgRef.current = null;
      renderBlogThumbnail(thumbCanvasRef.current, {
        W: thumbRatio === '16:9' ? 1200 : 1200,
        H: thumbRatio === '16:9' ? 630 : 1200,
        heroImg: null,
        title,
        eyebrow: `GIMPO ATELIER · ${craftPack.name.toUpperCase()}`,
        badge: POST_ARCHETYPES.find((a) => a.id === archetypeId)?.label.split(' ')[0] || '원데이클래스',
        theme,
        style: thumbStyle
      });
      return;
    }
    const im = new Image();
    im.onload = () => {
      thumbHeroImgRef.current = im;
      renderBlogThumbnail(thumbCanvasRef.current, {
        W: 1200,
        H: thumbRatio === '16:9' ? 630 : 1200,
        heroImg: im,
        title,
        eyebrow: `GIMPO ATELIER · ${craftPack.name.toUpperCase()}`,
        badge: POST_ARCHETYPES.find((a) => a.id === archetypeId)?.label.split(' ')[0] || '원데이클래스',
        theme,
        style: thumbStyle
      });
    };
    im.src = effectiveThumbSrc;
  }, [effectiveThumbSrc, title, theme, thumbStyle, thumbRatio, archetypeId, craftPack.name, rightTab]);

  // ==========================================================================
  // 실시간 네이버 C-Rank / D.I.A.+ 고밀도 SEO 100점 정밀 진단
  // ==========================================================================
  const seoReport = useMemo(() => {
    const keywords = keywordsText.split(',').map((k) => k.trim()).filter(Boolean);
    const titleLen = title.trim().length;
    const allText = buildPlainText(title, blocks, '');
    const charsNoSpace = allText.replace(/\s+/g, '').length;
    const headingCount = blocks.filter((b) => b.type === 'heading').length;
    const photoCount = blocks.reduce((acc, b) => acc + (b.type === 'photo' ? (b.images?.length || (b.src ? 1 : 0)) : 0), 0);
    const hasTable = blocks.some((b) => b.type === 'table');
    const hasFaq = blocks.some((b) => b.type === 'faq');
    const hasCta = blocks.some((b) => b.type === 'cta' || b.type === 'info_card');
    const hasChecklist = blocks.some((b) => b.type === 'checklist');

    const fullStr = `${title} ${allText}`;
    const kwStats = keywords.map((kw) => {
      const escKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const m = fullStr.match(new RegExp(escKw, 'gi'));
      const count = m ? m.length : 0;
      const inTitle = title.toLowerCase().includes(kw.toLowerCase());
      const status = count >= 2 && count <= 7 ? 'good' : count > 7 ? 'over' : 'low';
      return { kw, count, inTitle, status };
    });

    let score = 0;
    // 1) 제목 길이 (18점)
    if (titleLen >= 22 && titleLen <= 46) score += 18;
    else if (titleLen >= 14) score += 10;
    // 2) 본문 고밀도 분량 (24점)
    if (charsNoSpace >= 1000) score += 24;
    else if (charsNoSpace >= 650) score += 17;
    else if (charsNoSpace >= 350) score += 10;
    else score += 4;
    // 3) 소제목 구조 (14점)
    score += Math.min(14, headingCount * 3.5);
    // 4) 사진·콜라주 (16점)
    score += Math.min(16, photoCount * 4);
    // 5) 키워드 밸런스 (16점)
    if (kwStats.length > 0) {
      const goodCnt = kwStats.filter((k) => k.status === 'good').length;
      score += Math.round((goodCnt / kwStats.length) * 16);
    }
    // 6) 전환 구조 요소: 표/FAQ/CTA/체크리스트 (12점)
    score += (hasTable ? 3 : 0) + (hasFaq ? 3 : 0) + (hasCta ? 3 : 0) + (hasChecklist ? 3 : 0);

    return {
      score: Math.min(100, Math.round(score)),
      titleLen,
      charsNoSpace,
      headingCount,
      photoCount,
      hasTable,
      hasFaq,
      hasCta,
      kwStats
    };
  }, [title, keywordsText, blocks]);

  // 1클릭 95점+ 고밀도 SEO 원클릭 세팅
  const handleApplyArchetype = (nextArch = archetypeId) => {
    setArchetypeId(nextArch);
    const p = buildHighDensityBlogPreset(craftKey, nextArch, project?.title || '');
    // 기존에 올린 사진 블록은 보존!
    const existingPhotos = blocks.filter((b) => b.type === 'photo');
    setTitle(p.title);
    setKeywordsText(p.keywordsText);
    setHashtags(p.hashtags);
    if (existingPhotos.length > 0) {
      const merged = [...p.blocks];
      merged.splice(2, 0, existingPhotos[0]);
      if (existingPhotos[1]) merged.splice(6, 0, existingPhotos[1]);
      setBlocks(merged);
    } else {
      setBlocks(p.blocks);
    }
    notify(`✨ [${POST_ARCHETYPES.find((a) => a.id === nextArch)?.label}] 고밀도 SEO 포스트가 완성되었습니다!`);
  };

  // 블록 CRUD
  const addBlock = (type) => {
    let item;
    if (type === 'quote') item = { id: mkBlockId('qt'), type: 'quote', style: 'bar', text: '핵심 포인트를 한 줄로 강조하는 감성 인용구입니다.' };
    else if (type === 'heading') item = { id: mkBlockId('hd'), type: 'heading', badge: String(blocks.filter((b) => b.type === 'heading').length + 1).padStart(2, '0'), text: `${craftPack.name} 핵심 포인트 안내` };
    else if (type === 'body') item = { id: mkBlockId('bd'), type: 'body', text: '수강생분들이 직접 체험하며 느낀 생생한 디테일을 적어주세요.' };
    else if (type === 'checklist') item = { id: mkBlockId('chk'), type: 'checklist', title: '수강 포인트 & 준비물 체크', items: ['초보자 1:1 밀착 지도', '모든 재료 및 선물 포장 포함', '당일 완성 · 포토존 촬영'] };
    else if (type === 'table') item = { id: mkBlockId('tbl'), type: 'table', title: '클래스 일정 · 수강료 안내표', headers: ['항목', '내용', '비고'], rows: [['소요 시간', craftPack.duration, '1:1 맞춤'], ['수강료', craftPack.price, '재료 포함']] };
    else if (type === 'faq') item = { id: mkBlockId('faq'), type: 'faq', items: [{ q: '처음인데 어렵지 않을까요?', a: '도안과 순서를 1:1로 꼼꼼히 안내해 드려 초보자도 예쁘게 완성할 수 있습니다.' }] };
    else if (type === 'info_card') item = { id: mkBlockId('info'), type: 'info_card', title: '📍 김포 블라썸토퍼 공방 안내', lines: ['• 위치: 김포한강신도시 블라썸토퍼', '• 주차: 건물 내 무료 주차 가능', '• 문의: 네이버 톡톡 / @blossom_topper_'] };
    else if (type === 'cta') item = { id: mkBlockId('cta'), type: 'cta', eyebrow: 'BLOSSOM ATELIER', headline: `${craftPack.name} 원데이클래스 예약하기`, subline: '원하시는 날짜와 인원을 남겨주시면 빠르게 안내해 드립니다.', buttonText: '실시간 예약 문의 →' };
    else item = { id: mkBlockId('div'), type: 'divider', style: 'brand' };
    setBlocks((prev) => [...prev, item]);
  };

  const updateBlock = (id, patch) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (idx, dir) => {
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= blocks.length) return;
    setBlocks((prev) => {
      const arr = [...prev];
      const [it] = arr.splice(idx, 1);
      arr.splice(nxt, 0, it);
      return arr;
    });
  };

  // 다중 사진 업로드 -> 1장(단독) / 2~3장(자동 콜라주!) 블록 삽입
  const handleAddPhotos = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const imgs = [];
    for (let i = 0; i < Math.min(3, files.length); i++) {
      const src = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.readAsDataURL(files[i]); });
      imgs.push({ src, alt: `${craftPack.defaultKeywords[0]} ${craftPack.name} 완성 작품 ${i + 1}` });
    }
    const photoBlk = {
      id: mkBlockId('ph'),
      type: 'photo',
      images: imgs,
      caption: `김포 블라썸토퍼 ${craftPack.name} 클래스 실사 컷 (${imgs.length > 1 ? `${imgs.length}분할 콜라주` : '단독 화보'})`
    };
    setBlocks((prev) => [...prev, photoBlk]);
    notify(`📸 사진 ${imgs.length}장이 SEO ALT 태그와 함께 삽입되었습니다!`);
  };

  // ★ 네이버 스마트에디터 ONE 리치 HTML 클립보드 복사 (모양·각도·오버레이 문구 PNG 자동 베이킹으로 100% 그대로 붙여넣기!)
  const handleCopySmartEditor = async () => {
    const bakedBlocks = await Promise.all(blocks.map(async (b) => {
      if (b.type !== 'photo' || !b.images?.length) return b;
      const bakedImgs = await Promise.all(b.images.map(async (im) => ({
        ...im,
        src: await bakeStyledPhotoForNaver(im, {
          shape: b.photoShape || 'rounded',
          angle: b.photoAngle || 0,
          overlayText: b.overlayText || '',
          overlayPos: b.overlayPos || 'bottom',
          accent: theme.primary,
          fontFamily: activeBlogFont.family
        })
      })));
      return { ...b, images: bakedImgs };
    }));
    const html = buildNaverRichHtml(title, bakedBlocks, hashtags, theme, { fontFamily: activeBlogFont.family, fontSizePx: blogFontSizePx });
    const plain = buildPlainText(title, bakedBlocks, hashtags);
    try {
      if (navigator.clipboard && typeof window.ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new window.ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' })
          })
        ]);
      } else {
        await navigator.clipboard?.writeText?.(plain);
      }
      setCopiedMode('naver');
      setTimeout(() => setCopiedMode(''), 2200);
      notify('✅ 네이버 스마트에디터 ONE 서식 그대로 복사 완료! 에디터에 Ctrl+V로 붙여넣으세요.');
    } catch (_) {
      navigator.clipboard?.writeText?.(plain);
      setCopiedMode('naver');
      setTimeout(() => setCopiedMode(''), 2200);
      notify('✅ 텍스트 형식으로 복사되었습니다.');
    }
  };

  // ★ 블로그 -> 인스타 4K 홍보물 / 릴스 스튜디오 1클릭 데이터 연동!
  const handleSendToInstagramStudio = () => {
    const firstQuote = blocks.find((b) => b.type === 'quote')?.text || '';
    const allImgs = blocks.filter((b) => b.type === 'photo').flatMap((b) => (b.images || []).map((im) => im.src)).filter(Boolean);
    const payload = {
      ts: Date.now(),
      categoryId: craftKey,
      headline: title.replace(/\|.*$/, '').trim(),
      subline: firstQuote.split('\n')[0] || `초보자도 완성하는 김포 블라썸토퍼 ${craftPack.name}`,
      price: craftPack.price,
      schedule: craftPack.duration,
      tags: hashtags,
      images: allImgs.slice(0, 5)
    };
    try {
      localStorage.setItem(PROMO_BRIDGE_KEY, JSON.stringify(payload));
    } catch (_) {}
    notify('✨ 블로그 제목·사진·해시태그가 4K 인스타 홍보물 스튜디오로 연동되었습니다!');
    onOpenSocial?.();
  };

  // 블로그 내용 -> 인스타 릴스/피드 캡션 자동 변환
  const instaCaptionFromBlog = useMemo(() => {
    const heads = blocks.filter((b) => b.type === 'heading').map((b) => `✨ ${b.text}`).slice(0, 3);
    const chks = blocks.find((b) => b.type === 'checklist')?.items?.slice(0, 3) || [];
    return [
      `🌿 ${title.replace(/\|.*$/, '').trim()}`,
      '',
      ...heads,
      ...(chks.length ? ['', ...chks.map((c) => `✔ ${c}`)] : []),
      '',
      `📍 김포한강신도시 블라썸토퍼 아틀리에`,
      `💌 예약·출강·주문 문의: 프로필 링크 또는 DM (@blossom_topper_)`,
      '',
      hashtags
    ].join('\n');
  }, [title, blocks, hashtags]);

  const ui = {
    bg: isDark ? 'bg-[#101318] text-[#F2EFEA]' : 'bg-[#F4F1EB] text-[#1C1917]',
    card: isDark ? 'bg-[#181C23] border-white/10' : 'bg-white border-[#E5E0D7]',
    sub: isDark ? 'bg-[#12161C] border-white/10' : 'bg-[#FAF8F4] border-[#E7E2D9]',
    btn: isDark ? 'bg-white/[0.06] hover:bg-white/10 border-white/10 text-[#F2EFEA]' : 'bg-white hover:bg-[#F3EFE8] border-[#DFD9CE] text-[#1C1917]',
    muted: isDark ? 'text-slate-400' : 'text-stone-500'
  };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      <input ref={photoAddInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) handleAddPhotos(e.target.files); e.target.value = ''; }} />
      <input ref={thumbUploadInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const r = new FileReader(); r.onload = () => setThumbHeroSrc(String(r.result || '')); r.readAsDataURL(f); }} />

      {/* 상단 하이엔드 커맨드 바 */}
      <div className={`shrink-0 px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${ui.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className={`flex items-center p-0.5 rounded-xl border ${ui.sub}`}>
            {POST_ARCHETYPES.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => handleApplyArchetype(a.id)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${archetypeId === a.id ? 'bg-[#03C75A] text-white shadow-xs' : ui.muted}`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleApplyArchetype(archetypeId)}
            className="h-8 px-3 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#03C75A] text-white text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" /> 95점+ 고밀도 SEO 원클릭 완성
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* 보기 모드: 분할 / 편집 / 실시간 미리보기 */}
          <div className={`hidden md:flex items-center p-0.5 rounded-xl border ${ui.sub}`}>
            {[
              { id: 'split', l: '편집+미리보기' },
              { id: 'edit', l: '집중 편집' },
              { id: 'preview', l: '네이버 뷰' }
            ].map((vm) => (
              <button key={vm.id} type="button" onClick={() => setViewMode(vm.id)} className={`h-7 px-2.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${viewMode === vm.id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' : ui.muted}`}>
                {vm.l}
              </button>
            ))}
          </div>

          <button type="button" onClick={handleSendToInstagramStudio} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <LayoutTemplate className="w-3.5 h-3.5 text-[#C47B6A]" /> 4K 인스타 연동
          </button>
          {typeof onOpenPT === 'function' && (
            <button type="button" onClick={onOpenPT} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
              <Presentation className="w-3.5 h-3.5 text-[#0F766E]" /> 원데이 PT
            </button>
          )}
          <button
            type="button"
            onClick={handleCopySmartEditor}
            className="h-8 px-3.5 rounded-xl bg-[#03C75A] hover:brightness-105 text-white text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            {copiedMode === 'naver' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedMode === 'naver' ? '스마트에디터 복사됨!' : '스마트에디터 ONE 복사'}
          </button>
          <button type="button" onClick={() => setRightOpen((v) => !v)} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${rightOpen ? 'bg-slate-900 text-white border-slate-900' : ui.btn}`} title="SEO · 썸네일 패널 토글">
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 본문: 좌측 에디터 + 중앙 실시간 스마트에디터 미리보기 + 우측 SEO/썸네일/SNS 인스펙터 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* [ZONE 1] 블록 에디터 */}
        {(viewMode === 'split' || viewMode === 'edit') && (
          <section className={`flex-1 min-w-0 overflow-y-auto p-3 sm:p-4 space-y-3 ${viewMode === 'split' ? 'border-r border-black/10 dark:border-white/10' : ''}`}>
            {/* 제목 & 타깃 키워드 & 브랜드 컬러 테마 카드 */}
            <div className={`p-4 rounded-2xl border space-y-3 ${ui.card}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] font-black">블로그 제목</span>
                  <span className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-full ${seoReport.titleLen >= 22 && seoReport.titleLen <= 46 ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-700'}`}>
                    {seoReport.titleLen}자 (권장 22~46자)
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <select value={blogFontId} onChange={(e) => setBlogFontId(e.target.value)} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold outline-none ${ui.sub}`}>
                    {BLOG_FONTS.map((bf) => <option key={bf.id} value={bf.id}>{bf.label}</option>)}
                  </select>
                  <select value={blogFontSizePx} onChange={(e) => setBlogFontSizePx(Number(e.target.value))} className={`h-7 px-1.5 rounded-lg border font-mono text-[10.5px] font-bold outline-none ${ui.sub}`}>
                    {[13, 14, 15, 16, 18].map((sz) => <option key={sz} value={sz}>{sz}px</option>)}
                  </select>
                  {BLOG_THEMES.map((tm) => (
                    <button
                      key={tm.id}
                      type="button"
                      onClick={() => setThemeId(tm.id)}
                      title={tm.name}
                      style={{ backgroundColor: tm.primary }}
                      className={`w-5 h-5 rounded-md border cursor-pointer transition-transform ${themeId === tm.id ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'border-black/15'}`}
                    />
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="핵심 지역 키워드를 앞단에 배치한 클릭률 높은 제목"
                className={`w-full h-10 px-3 rounded-xl border text-[14px] font-extrabold outline-none ${ui.sub}`}
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={`font-bold ${ui.muted}`}>핵심 SEO 타깃 키워드 (쉼표 구분)</span>
                  <span className={`font-mono ${ui.muted}`}>황금 키워드 클릭 추가 ↓</span>
                </div>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  className={`w-full h-8 px-3 rounded-xl border text-[11.5px] outline-none ${ui.sub}`}
                />
                <div className="flex items-center gap-1 flex-wrap pt-0.5">
                  {craftPack.goldenChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        if (!keywordsText.includes(chip)) {
                          setKeywordsText((prev) => (prev.trim() ? `${prev.trim()}, ${chip}` : chip));
                        }
                      }}
                      className={`h-6 px-2 rounded-full border text-[10px] font-bold cursor-pointer hover:border-[#03C75A] ${ui.sub}`}
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 10종 상용 블록 원클릭 추가 툴바 */}
            <div className={`p-2 rounded-2xl border flex items-center gap-1.5 flex-wrap ${ui.card}`}>
              <button type="button" onClick={() => photoAddInputRef.current?.click()} className="h-8 px-3 rounded-xl bg-[#0F766E] text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" /> 사진·콜라주 추가
              </button>
              {[
                { t: 'heading', l: '+ 소제목' },
                { t: 'body', l: '+ 본문' },
                { t: 'quote', l: '+ 인용구' },
                { t: 'checklist', l: '+ 체크리스트' },
                { t: 'table', l: '+ 일정·가격표' },
                { t: 'faq', l: '+ Q&A' },
                { t: 'info_card', l: '+ 오시는길' },
                { t: 'cta', l: '+ 예약 CTA' },
                { t: 'divider', l: '+ 구분선' }
              ].map((b) => (
                <button key={b.t} type="button" onClick={() => addBlock(b.t)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${ui.btn}`}>
                  {b.l}
                </button>
              ))}
            </div>

            {/* 블록 리스트 */}
            <div className="space-y-2.5 pb-6">
              {blocks.map((b, idx) => (
                <div key={b.id} className={`p-3 rounded-2xl border space-y-2 ${ui.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md font-mono text-[9.5px] font-black uppercase text-white" style={{ backgroundColor: theme.primary }}>
                      {String(idx + 1).padStart(2, '0')} · {b.type}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {['heading', 'body', 'quote'].includes(b.type) && (
                        <div className="flex items-center gap-0.5 mr-1">
                          {[
                            { a: 'left', l: '좌' },
                            { a: 'center', l: '중' },
                            { a: 'right', l: '우' }
                          ].map((al) => (
                            <button key={al.a} type="button" onClick={() => updateBlock(b.id, { align: al.a })} className={`h-5 px-1.5 rounded text-[9.5px] font-bold cursor-pointer ${(b.align || 'left') === al.a ? 'bg-slate-900 text-white' : ui.sub}`}>{al.l}</button>
                          ))}
                        </div>
                      )}
                      <button type="button" onClick={() => moveBlock(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1} className="p-1 rounded hover:bg-black/10 disabled:opacity-30 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setBlocks((p) => p.filter((x) => x.id !== b.id))} className="p-1 rounded hover:bg-rose-500/15 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>

                  {b.type === 'quote' && (
                    <textarea rows={2} value={b.text} onChange={(e) => updateBlock(b.id, { text: e.target.value })} className={`w-full p-2.5 rounded-xl border-l-4 text-[12px] font-bold outline-none resize-none ${ui.sub}`} style={{ borderLeftColor: theme.primary }} />
                  )}

                  {b.type === 'heading' && (
                    <div className="flex items-center gap-2">
                      <input type="text" value={b.badge || ''} onChange={(e) => updateBlock(b.id, { badge: e.target.value })} className={`w-12 h-9 px-2 rounded-xl border font-mono text-center text-[12px] font-black outline-none ${ui.sub}`} placeholder="01" />
                      <input type="text" value={b.text} onChange={(e) => updateBlock(b.id, { text: e.target.value })} className={`flex-1 h-9 px-3 rounded-xl border text-[13px] font-extrabold outline-none ${ui.sub}`} />
                    </div>
                  )}

                  {b.type === 'body' && (
                    <textarea rows={4} value={b.text} onChange={(e) => updateBlock(b.id, { text: e.target.value })} className={`w-full p-2.5 rounded-xl border text-[12px] leading-relaxed outline-none resize-y ${ui.sub}`} />
                  )}

                  {b.type === 'photo' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        {(b.images || []).map((im, ii) => (
                          <div key={ii} className="relative rounded-xl overflow-hidden border border-black/10 aspect-[4/3] bg-stone-100">
                            <img src={im.src} alt={im.alt} className="w-full h-full object-cover" />
                            <button type="button" onClick={() => updateBlock(b.id, { images: b.images.filter((_, k) => k !== ii) })} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10.5px]">
                        <select value={b.photoShape || 'rounded'} onChange={(e) => updateBlock(b.id, { photoShape: e.target.value })} className={`h-7 px-1.5 rounded-lg border font-bold ${ui.sub}`}>
                          <option value="rounded">라운드</option>
                          <option value="rect">직각 사각</option>
                          <option value="arch">아치형</option>
                          <option value="circle">원형</option>
                        </select>
                        <label className={`h-7 px-2 rounded-lg border flex items-center gap-1 font-mono ${ui.sub}`}>
                          <span>각도</span>
                          <input type="range" min={-15} max={15} value={b.photoAngle || 0} onChange={(e) => updateBlock(b.id, { photoAngle: Number(e.target.value) })} className="w-12 accent-[#03C75A]" />
                          <span>{b.photoAngle || 0}°</span>
                        </label>
                        <input type="text" value={b.overlayText || ''} onChange={(e) => updateBlock(b.id, { overlayText: e.target.value })} placeholder="사진 위 문구" className={`h-7 px-2 rounded-lg border outline-none ${ui.sub}`} />
                        <select value={b.overlayPos || 'bottom'} onChange={(e) => updateBlock(b.id, { overlayPos: e.target.value })} className={`h-7 px-1.5 rounded-lg border font-bold ${ui.sub}`}>
                          <option value="top">문구: 상단</option>
                          <option value="center">문구: 중앙</option>
                          <option value="bottom">문구: 하단</option>
                        </select>
                      </div>
                      <input type="text" value={b.caption || ''} onChange={(e) => updateBlock(b.id, { caption: e.target.value })} placeholder="사진 아래 SEO 캡션 · ALT 설명" className={`w-full h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.sub}`} />
                    </div>
                  )}

                  {b.type === 'checklist' && (
                    <div className="space-y-1.5">
                      <input type="text" value={b.title} onChange={(e) => updateBlock(b.id, { title: e.target.value })} className={`w-full h-8 px-2.5 rounded-xl border text-[12px] font-extrabold outline-none ${ui.sub}`} />
                      <textarea rows={4} value={(b.items || []).join('\n')} onChange={(e) => updateBlock(b.id, { items: e.target.value.split('\n') })} className={`w-full p-2 rounded-xl border text-[11.5px] leading-relaxed outline-none ${ui.sub}`} placeholder="한 줄에 하나씩 입력" />
                    </div>
                  )}

                  {b.type === 'table' && (
                    <div className="space-y-2">
                      <input type="text" value={b.title || ''} onChange={(e) => updateBlock(b.id, { title: e.target.value })} className={`w-full h-8 px-2.5 rounded-xl border text-[12px] font-extrabold outline-none ${ui.sub}`} placeholder="표 제목" />
                      <div className="space-y-1">
                        {(b.rows || []).map((row, ri) => (
                          <div key={ri} className="grid grid-cols-3 gap-1">
                            {row.map((cell, ci) => (
                              <input
                                key={ci}
                                type="text"
                                value={cell}
                                onChange={(e) => updateBlock(b.id, { rows: b.rows.map((r, rIdx) => (rIdx === ri ? r.map((c, cIdx) => (cIdx === ci ? e.target.value : c)) : r)) })}
                                className={`h-7 px-2 rounded-lg border text-[11px] outline-none ${ci === 0 ? 'font-bold' : ''} ${ui.sub}`}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                      <button type="button" onClick={() => updateBlock(b.id, { rows: [...(b.rows || []), ['항목', '상세 내용', '비고']] })} className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${ui.btn}`}>+ 행 추가</button>
                    </div>
                  )}

                  {b.type === 'faq' && (
                    <div className="space-y-2">
                      {(b.items || []).map((qa, qi) => (
                        <div key={qi} className={`p-2 rounded-xl border space-y-1 ${ui.sub}`}>
                          <input type="text" value={qa.q} onChange={(e) => updateBlock(b.id, { items: b.items.map((x, k) => (k === qi ? { ...x, q: e.target.value } : x)) })} placeholder="질문 Q" className="w-full bg-transparent text-[11.5px] font-extrabold outline-none" />
                          <textarea rows={2} value={qa.a} onChange={(e) => updateBlock(b.id, { items: b.items.map((x, k) => (k === qi ? { ...x, a: e.target.value } : x)) })} placeholder="답변 A" className="w-full bg-transparent text-[11px] leading-relaxed outline-none resize-none" />
                        </div>
                      ))}
                      <button type="button" onClick={() => updateBlock(b.id, { items: [...(b.items || []), { q: '새 질문', a: '답변 내용' }] })} className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${ui.btn}`}>+ Q&A 추가</button>
                    </div>
                  )}

                  {b.type === 'info_card' && (
                    <div className="space-y-1.5">
                      <input type="text" value={b.title} onChange={(e) => updateBlock(b.id, { title: e.target.value })} className={`w-full h-8 px-2.5 rounded-xl border text-[12px] font-extrabold outline-none ${ui.sub}`} />
                      <textarea rows={4} value={(b.lines || []).join('\n')} onChange={(e) => updateBlock(b.id, { lines: e.target.value.split('\n') })} className={`w-full p-2 rounded-xl border text-[11.5px] leading-relaxed outline-none ${ui.sub}`} />
                    </div>
                  )}

                  {b.type === 'cta' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <input type="text" value={b.headline} onChange={(e) => updateBlock(b.id, { headline: e.target.value })} className={`h-8 px-2.5 rounded-xl border text-[12px] font-extrabold outline-none ${ui.sub}`} placeholder="배너 제목" />
                      <input type="text" value={b.buttonText} onChange={(e) => updateBlock(b.id, { buttonText: e.target.value })} className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-bold outline-none ${ui.sub}`} placeholder="버튼 문구" />
                      <input type="text" value={b.subline} onChange={(e) => updateBlock(b.id, { subline: e.target.value })} className={`sm:col-span-2 h-8 px-2.5 rounded-xl border text-[11.5px] outline-none ${ui.sub}`} placeholder="안내 문구" />
                    </div>
                  )}

                  {b.type === 'divider' && (
                    <div className="py-1 flex items-center gap-2 text-[10px] text-stone-400">
                      <div className="flex-1 border-t border-dashed" style={{ borderColor: theme.border }} />
                      <span>블라썸 구분선</span>
                      <div className="flex-1 border-t border-dashed" style={{ borderColor: theme.border }} />
                    </div>
                  )}
                </div>
              ))}

              {/* 하단 해시태그 블록 */}
              <div className={`p-3 rounded-2xl border space-y-1.5 ${ui.card}`}>
                <div className="flex items-center justify-between text-[11px] font-black">
                  <span className="inline-flex items-center gap-1"><Hash className="w-3.5 h-3.5 text-[#03C75A]" /> 네이버 블로그 · 검색 태그</span>
                  <button type="button" onClick={() => setHashtags(craftPack.tags)} className="text-[10px] underline cursor-pointer">추천 15태그 복원</button>
                </div>
                <textarea rows={2} value={hashtags} onChange={(e) => setHashtags(e.target.value)} className={`w-full p-2 rounded-xl border text-[11.5px] font-bold outline-none resize-none ${ui.sub}`} style={{ color: theme.primary }} />
              </div>
            </div>
          </section>
        )}

        {/* [ZONE 2] 실시간 네이버 스마트에디터 ONE 모바일/PC 미리보기! */}
        {(viewMode === 'split' || viewMode === 'preview') && (
          <section className={`flex-1 min-w-0 flex flex-col overflow-hidden ${isDark ? 'bg-[#0C0F14]' : 'bg-[#EAE6DF]'}`}>
            <div className={`shrink-0 px-3 py-1.5 border-b flex items-center justify-between text-[11px] ${ui.card}`}>
              <span className="font-black inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-[#03C75A]" /> 실시간 네이버 블로그 뷰</span>
              <div className={`flex items-center p-0.5 rounded-lg border ${ui.sub}`}>
                <button type="button" onClick={() => setPreviewDevice('mobile')} className={`h-6 px-2 rounded text-[10px] font-bold cursor-pointer ${previewDevice === 'mobile' ? 'bg-[#03C75A] text-white' : ui.muted}`}>모바일 390px</button>
                <button type="button" onClick={() => setPreviewDevice('pc')} className={`h-6 px-2 rounded text-[10px] font-bold cursor-pointer ${previewDevice === 'pc' ? 'bg-[#03C75A] text-white' : ui.muted}`}>PC 와이드</button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex justify-center">
              <article
                style={{ fontFamily: activeBlogFont.family, fontSize: `${blogFontSizePx}px` }}
                className={`bg-white text-[#222] shadow-xl border border-black/10 transition-all h-fit ${
                  previewDevice === 'mobile' ? 'w-full max-w-[392px] rounded-[28px] p-5' : 'w-full max-w-[740px] rounded-2xl p-8'
                }`}
              >
                {/* 네이버 블로그 헤더 목업 */}
                <div className="pb-4 mb-5 border-b border-stone-200 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span className="font-bold" style={{ color: theme.primary }}>블라썸토퍼 공방 · {craftPack.name}</span>
                    <span>방금 전</span>
                  </div>
                  <h1 className="text-[20px] font-black leading-snug text-[#111] break-keep">{title}</h1>
                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <span className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-black" style={{ backgroundColor: theme.primary }}>B</span>
                    <span className="font-bold text-stone-800">블라썸토퍼 아틀리에</span>
                    <span>· 김포한강신도시</span>
                  </div>
                </div>

                {/* 리치 블록 실시간 렌더링 */}
                <div className="space-y-5 text-[14px] leading-[1.85]">
                  {blocks.map((b) => {
                    if (b.type === 'quote') {
                      return (
                        <blockquote key={b.id} className="p-4 rounded-r-xl border-l-4 font-semibold whitespace-pre-line break-keep" style={{ borderLeftColor: theme.primary, backgroundColor: theme.soft, color: theme.text }}>
                          {b.text}
                        </blockquote>
                      );
                    }
                    if (b.type === 'heading') {
                      return (
                        <h3 key={b.id} className="pt-2 pl-3 border-l-4 text-[16.5px] font-black text-[#111] break-keep" style={{ borderLeftColor: theme.primary }}>
                          {b.badge && <span className="mr-1.5 font-mono" style={{ color: theme.primary }}>{b.badge}</span>}
                          {b.text}
                        </h3>
                      );
                    }
                    if (b.type === 'body') {
                      return <p key={b.id} style={{ textAlign: b.align || 'left' }} className="whitespace-pre-line break-keep text-[#333]">{b.text}</p>;
                    }
                    if (b.type === 'photo') {
                      const imgs = b.images || [];
                      if (!imgs.length) return null;
                      return (
                        <figure key={b.id} className="space-y-1.5">
                          <div className={`grid gap-1.5 ${imgs.length >= 3 ? 'grid-cols-3' : imgs.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {imgs.map((im, ii) => (
                              <div
                                key={ii}
                                style={{
                                  transform: b.photoAngle ? `rotate(${b.photoAngle}deg)` : undefined,
                                  borderRadius: b.photoShape === 'circle' ? '9999px' : b.photoShape === 'arch' ? '9999px 9999px 12px 12px' : b.photoShape === 'rect' ? '0px' : '12px'
                                }}
                                className={`relative overflow-hidden border border-black/5 ${b.photoShape === 'circle' ? 'aspect-square' : ''}`}
                              >
                                <img src={im.src} alt={im.alt} className="w-full h-full object-cover block" />
                                {(b.overlayText || '').trim() && (
                                  <span
                                    className={`absolute left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-white text-[11px] font-black whitespace-nowrap ${
                                      b.overlayPos === 'top' ? 'top-2.5' : b.overlayPos === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-2.5'
                                    }`}
                                  >
                                    {b.overlayText}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                          {b.caption && <figcaption className="text-center text-[11.5px] text-stone-500">▲ {b.caption}</figcaption>}
                        </figure>
                      );
                    }
                    if (b.type === 'checklist') {
                      return (
                        <div key={b.id} className="p-4 rounded-2xl border space-y-2" style={{ backgroundColor: theme.soft, borderColor: theme.border }}>
                          <div className="font-black text-[13.5px]" style={{ color: theme.primary }}>{b.title}</div>
                          <ul className="space-y-1 text-[13px] text-stone-800">
                            {(b.items || []).filter(Boolean).map((it, ii) => <li key={ii}>✔ {it}</li>)}
                          </ul>
                        </div>
                      );
                    }
                    if (b.type === 'table') {
                      return (
                        <div key={b.id} className="space-y-1.5 overflow-x-auto">
                          {b.title && <div className="text-[12.5px] font-black" style={{ color: theme.primary }}>■ {b.title}</div>}
                          <table className="w-full border-collapse text-[12.5px] border border-stone-200">
                            <thead>
                              <tr>
                                {(b.headers || []).map((h, hi) => (
                                  <th key={hi} className="p-2 text-left text-white font-bold" style={{ backgroundColor: theme.primary }}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {(b.rows || []).map((row, ri) => (
                                <tr key={ri} style={{ backgroundColor: ri % 2 === 0 ? '#FFFFFF' : theme.soft }}>
                                  {row.map((cell, ci) => (
                                    <td key={ci} className={`p-2 border-t border-stone-200 ${ci === 0 ? 'font-bold text-stone-900' : 'text-stone-700'}`}>{cell}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    }
                    if (b.type === 'faq') {
                      return (
                        <div key={b.id} className="space-y-2">
                          {(b.items || []).map((qa, qi) => (
                            <div key={qi} className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
                              <div className="font-extrabold text-[13px]" style={{ color: theme.primary }}>Q. {qa.q}</div>
                              <div className="text-[12.5px] text-stone-700">A. {qa.a}</div>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    if (b.type === 'info_card') {
                      return (
                        <div key={b.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                          <div className="font-black text-[13.5px] text-slate-900">{b.title}</div>
                          {(b.lines || []).filter(Boolean).map((ln, li) => <div key={li} className="text-[12.5px] text-slate-700">{ln}</div>)}
                        </div>
                      );
                    }
                    if (b.type === 'cta') {
                      return (
                        <div key={b.id} className="p-5 rounded-2xl text-white text-center space-y-2" style={{ backgroundColor: theme.primary }}>
                          <div className="text-[10px] font-mono tracking-widest opacity-80">{b.eyebrow}</div>
                          <div className="text-[17px] font-black">{b.headline}</div>
                          <div className="text-[12.5px] opacity-90">{b.subline}</div>
                          <div className="inline-block mt-1 px-5 py-2 rounded-full bg-white text-[12.5px] font-black" style={{ color: theme.primary }}>{b.buttonText}</div>
                        </div>
                      );
                    }
                    if (b.type === 'divider') {
                      return <hr key={b.id} className="border-t border-dashed" style={{ borderColor: theme.border }} />;
                    }
                    return null;
                  })}

                  {hashtags?.trim() && (
                    <div className="pt-4 border-t border-stone-200 text-[12.5px] font-bold leading-relaxed" style={{ color: theme.primary }}>
                      {hashtags}
                    </div>
                  )}
                </div>
              </article>
            </div>
          </section>
        )}

        {/* [ZONE 3] 우측 고밀도 SEO 진단 · 대표 썸네일 스튜디오 · 인스타 크로스 변환 */}
        {rightOpen && (
          <aside className={`w-[300px] lg:w-[324px] shrink-0 border-l flex flex-col overflow-hidden ${ui.card}`}>
            <div className={`p-1.5 border-b grid grid-cols-3 gap-1 ${ui.sub}`}>
              {[
                { id: 'seo', label: `SEO ${seoReport.score}점`, ic: BarChart3 },
                { id: 'thumb', label: '대표 썸네일', ic: Palette },
                { id: 'sns', label: '인스타 변환', ic: Film }
              ].map((tb) => {
                const IC = tb.ic;
                return (
                  <button key={tb.id} type="button" onClick={() => setRightTab(tb.id)} className={`h-8 rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${rightTab === tb.id ? 'bg-[#03C75A] text-white' : ui.muted}`}>
                    <IC className="w-3.5 h-3.5" /> {tb.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {rightTab === 'seo' && (
                <>
                  {/* 100점 고밀도 SEO 스코어 카드 */}
                  <div className="p-4 rounded-2xl text-white space-y-2" style={{ background: seoReport.score >= 85 ? 'linear-gradient(135deg,#0F766E,#03C75A)' : 'linear-gradient(135deg,#B45309,#D97706)' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold opacity-90">네이버 C-Rank · D.I.A.+ 적합도</span>
                      <span className="font-mono text-[26px] font-black leading-none">{seoReport.score}점</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/25 overflow-hidden">
                      <div className="h-full bg-white rounded-full transition-all" style={{ width: `${seoReport.score}%` }} />
                    </div>
                    <div className="text-[10.5px] opacity-90">
                      {seoReport.score >= 85 ? '상위노출 최적화 완성! 사진만 4장 이상 넣으면 완벽합니다.' : '본문 분량(1,000자+)과 사진·표를 추가해 점수를 높여보세요.'}
                    </div>
                  </div>

                  {/* 핵심 지표 6항목 */}
                  <div className={`p-3 rounded-2xl border space-y-1.5 text-[11.5px] ${ui.sub}`}>
                    <div className="flex justify-between"><span>제목 길이 (권장 22~46자)</span><b className={seoReport.titleLen >= 22 && seoReport.titleLen <= 46 ? 'text-emerald-600' : 'text-amber-600'}>{seoReport.titleLen}자</b></div>
                    <div className="flex justify-between"><span>공백 제외 본문 밀도 (1,000자+)</span><b className={seoReport.charsNoSpace >= 1000 ? 'text-emerald-600' : 'text-amber-600'}>{seoReport.charsNoSpace.toLocaleString()}자</b></div>
                    <div className="flex justify-between"><span>소제목 구조 (권장 4개+)</span><b className={seoReport.headingCount >= 4 ? 'text-emerald-600' : 'text-amber-600'}>{seoReport.headingCount}개</b></div>
                    <div className="flex justify-between"><span>삽입 실사 사진 (권장 4장+)</span><b className={seoReport.photoCount >= 4 ? 'text-emerald-600' : 'text-amber-600'}>{seoReport.photoCount}장</b></div>
                    <div className="flex justify-between"><span>전환 요소 (표 · FAQ · CTA)</span><b className="text-emerald-600">{[seoReport.hasTable && '표', seoReport.hasFaq && 'FAQ', seoReport.hasCta && 'CTA'].filter(Boolean).join(' · ') || '없음'}</b></div>
                  </div>

                  {/* 키워드 반복 빈도 진단 */}
                  <div className={`p-3 rounded-2xl border space-y-1.5 text-[11.5px] ${ui.sub}`}>
                    <div className="font-black text-[11px] mb-1">키워드 반복 밸런스 (권장 2~7회 · 어뷰징 방지)</div>
                    {seoReport.kwStats.map((k) => (
                      <div key={k.kw} className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold">{k.kw} {k.inTitle && <span className="text-[9.5px] text-[#03C75A]">[제목]</span>}</span>
                        <span className={`font-mono text-[11px] font-black ${k.status === 'good' ? 'text-emerald-600' : k.status === 'over' ? 'text-rose-500' : 'text-amber-600'}`}>
                          {k.status === 'good' ? '✓ ' : k.status === 'over' ? '과다 ' : ''}{k.count}회
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {rightTab === 'thumb' && (
                <>
                  <div className="text-[11px] font-black text-[#0F766E]">블로그 대표 썸네일 자동 생성기</div>
                  <div className="rounded-xl border border-black/10 overflow-hidden bg-stone-200 flex items-center justify-center p-2">
                    <canvas ref={thumbCanvasRef} className={`rounded-lg shadow max-w-full ${thumbRatio === '16:9' ? 'aspect-[1200/630] w-full' : 'aspect-square w-full max-w-[260px]'}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                    <button type="button" onClick={() => setThumbRatio('1:1')} className={`h-8 rounded-xl border font-bold cursor-pointer ${thumbRatio === '1:1' ? 'bg-slate-900 text-white' : ui.btn}`}>정사각 1:1</button>
                    <button type="button" onClick={() => setThumbRatio('16:9')} className={`h-8 rounded-xl border font-bold cursor-pointer ${thumbRatio === '16:9' ? 'bg-slate-900 text-white' : ui.btn}`}>와이드 배너</button>
                    <button type="button" onClick={() => setThumbStyle('editorial')} className={`h-8 rounded-xl border font-bold cursor-pointer ${thumbStyle === 'editorial' ? 'bg-[#0F766E] text-white' : ui.btn}`}>풀블리드 화보</button>
                    <button type="button" onClick={() => setThumbStyle('split')} className={`h-8 rounded-xl border font-bold cursor-pointer ${thumbStyle === 'split' ? 'bg-[#0F766E] text-white' : ui.btn}`}>매거진 카드형</button>
                  </div>
                  <button type="button" onClick={() => thumbUploadInputRef.current?.click()} className={`w-full h-9 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${ui.btn}`}>
                    <Upload className="w-3.5 h-3.5" /> 썸네일용 실사 사진 올리기
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const c = thumbCanvasRef.current;
                        if (!c) return;
                        const a = document.createElement('a');
                        a.href = c.toDataURL('image/png', 1.0);
                        a.download = `Blossom_Blog_Thumb_${Date.now().toString(36)}.png`;
                        document.body.appendChild(a); a.click(); document.body.removeChild(a);
                        notify('🖼️ 고해상도 블로그 대표 썸네일 저장 완료!');
                      }}
                      className="h-9 rounded-xl bg-slate-900 text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG 저장
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const c = thumbCanvasRef.current;
                        if (!c) return;
                        const url = c.toDataURL('image/png', 1.0);
                        setBlocks((prev) => [{ id: mkBlockId('ph'), type: 'photo', images: [{ src: url, alt: title }], caption: `${title} 대표 배너` }, ...prev]);
                        notify('✨ 대표 썸네일이 블로그 맨 위 블록에 삽입되었습니다!');
                      }}
                      className="h-9 rounded-xl bg-[#03C75A] text-white text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> 본문 맨위 삽입
                    </button>
                  </div>
                </>
              )}

              {rightTab === 'sns' && (
                <>
                  <div className="text-[11px] font-black text-[#C47B6A]">블로그 → 인스타그램 자동 변환 캡션</div>
                  <textarea rows={11} readOnly value={instaCaptionFromBlog} className={`w-full p-2.5 rounded-xl border text-[11px] leading-relaxed outline-none resize-none ${ui.sub}`} />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText?.(instaCaptionFromBlog);
                      setCopiedMode('insta');
                      setTimeout(() => setCopiedMode(''), 1800);
                      notify('인스타그램 캡션 + 해시태그가 복사되었습니다!');
                    }}
                    className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-[11.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedMode === 'insta' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedMode === 'insta' ? '복사 완료!' : '인스타 캡션 1클릭 복사'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSendToInstagramStudio}
                    className="w-full h-10 rounded-xl bg-gradient-to-r from-[#C47B6A] to-rose-600 text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <LayoutTemplate className="w-4 h-4" /> 4K 인스타·릴스 스튜디오로 보내기 →
                  </button>
                </>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
