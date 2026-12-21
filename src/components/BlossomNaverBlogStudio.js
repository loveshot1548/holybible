// src/components/BlossomNaverBlogStudio.js
// 블라썸토퍼 아틀리에 Pro v9.0 — 네이버 블로그 스마트에디터 ONE 원터치 복사 & 기본 폼 잠금(Lock) 스튜디오
// - 블록 드래그 앤 드롭(Confluence/Notion 스타일) + 사진·도안 원클릭 삽입 + 영상 썸네일/링크 카드 + 글자색/배경강조/구분선/표/인용구/해시태그
// - 기본 폼(마스터 템플릿) 저장 & 구조 잠금(Lock)으로 헤더/푸터/라인이 실수로 바뀌지 않게 보호
// - 네이버 블로그 스마트에디터 ONE에 Ctrl+V 시 색상·라인·표·사진·서식 그대로 붙여넣기 되는 인라인 HTML 클립보드 엔진
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Film,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Table2,
  Trash2,
  Type,
  Unlock,
  Upload
} from 'lucide-react';
import { buildIllustratorSvgString } from './BlossomCraftEngine';

const BLOG_MASTER_FORM_KEY = 'blossom_naver_blog_master_form_v9';
const BLOG_FORM_LOCKED_KEY = 'blossom_naver_blog_form_locked_v9';
const BLOG_DRAFT_KEY = 'blossom_naver_blog_draft_v9';

const BLOG_ARCHIVE_KEY = 'blossom_naver_blog_archive_v10';

const BLOG_COLOR_THEMES = [
  { id: 'warm_oat', label: '웜 테라코타', primary: '#C47B6A', softBg: '#FAF2EE', border: '#E9D3CA', line: '#D69180', text: '#2C2623', muted: '#786C65' },
  { id: 'sage_calm', label: '세이지 그린', primary: '#6E8974', softBg: '#F2F6F2', border: '#D3E0D5', line: '#8AA490', text: '#242B26', muted: '#68736B' },
  { id: 'warm_sand', label: '웜 샌드', primary: '#9A7456', softBg: '#FAF5F0', border: '#E6D6C7', line: '#B68E6F', text: '#2C2623', muted: '#7A6F67' },
  { id: 'rose_blush', label: '소프트 로즈', primary: '#B86A7D', softBg: '#FDF3F5', border: '#F0D3DA', line: '#D48A9C', text: '#2B2225', muted: '#7A6B70' },
  { id: 'espresso', label: '에스프레소', primary: '#3A322E', softBg: '#F4F0EB', border: '#DDD5CC', line: '#5E534D', text: '#2C2623', muted: '#786C65' }
];

const TEXT_SWATCHES = ['#2C2623', '#574C46', '#C47B6A', '#6E8974', '#B86A7D', '#9A7456', '#7A6F67', '#A66F42'];
const HIGHLIGHT_SWATCHES = ['transparent', '#FDF5DF', '#FAF2EE', '#F2F6F2', '#FDF3F5', '#F4F0EB', '#F9EFE6'];

const DIVIDER_STYLES = [
  { id: 'solid', label: '미니멀 실선' },
  { id: 'dashed', label: '소프트 점선' },
  { id: 'accent_bar', label: '센터 포인트 바' },
  { id: 'double', label: '이중 에디토리얼 라인' },
  { id: 'diamond', label: '다이아 장식 라인' }
];

const HEADING_STYLES = [
  { id: 'left_bar', label: '좌측 포인트 바' },
  { id: 'underline', label: '하단 컬러 라인' },
  { id: 'pill', label: '소프트 배지형' },
  { id: 'center_clean', label: '중앙 에디토리얼' }
];

function mkBlockId() {
  return `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function createPresetBlocks(presetId = 'oneday', categoryLabel = '글라스아트') {
  const commonHeader = {
    id: mkBlockId(),
    type: 'hero_header',
    lockedForm: true,
    badge: 'BLOSSOM TOPPER ATELIER · 김포 공방',
    title: presetId === 'outreach'
      ? `[김포 외부 출강] 단체 ${categoryLabel} 체험 후기`
      : presetId === 'custom_order'
      ? `[주문제작] 나만의 감성 ${categoryLabel} 신상 소개`
      : presetId === 'schedule'
      ? `[블라썸토퍼] 이달의 원데이 클래스 & 공방 일정 안내`
      : `[김포 원데이클래스] 힐링 ${categoryLabel} 만들기 후기`,
    subtitle: '손끝에서 완성되는 나만의 작은 작품 · 블라썸토퍼 공방',
    align: 'center'
  };

  const commonFooter = {
    id: mkBlockId(),
    type: 'cta_footer',
    lockedForm: true,
    title: '블라썸토퍼 공방 예약 및 출강 · 주문제작 문의',
    lines: [
      '위치 : 경기도 김포시 블라썸토퍼 공방 (주차 가능)',
      '인스타그램 : @blossom_topper_ (DM 상시 문의)',
      '온라인 스토어 : 아이디어스 / 네이버 스마트스토어 / 쿠팡 [블라썸토퍼] 검색',
      '학교 · 기업 · 기관 단체 출강 및 자격증반 맞춤 견적 가능'
    ],
    align: 'center'
  };

  const commonTags = {
    id: mkBlockId(),
    type: 'hashtags',
    lockedForm: true,
    tags: `#블라썸토퍼 #김포공방 #${categoryLabel.replace(/\s+/g, '')} #김포원데이클래스 #김포출강 #핸드메이드공방 #공방체험 #기념일선물`
  };

  if (presetId === 'outreach') {
    return [
      commonHeader,
      { id: mkBlockId(), type: 'divider', lockedForm: true, style: 'accent_bar' },
      { id: mkBlockId(), type: 'paragraph', lockedForm: false, text: '안녕하세요, 김포 감성 공방 블라썸토퍼입니다.\n오늘은 학교·기관 단체 출강으로 진행한 특별한 공예 체험 현장을 생생하게 담아왔습니다.', align: 'center', color: '#27272A', highlight: 'transparent', fontSize: 15, bold: false },
      { id: mkBlockId(), type: 'photo', lockedForm: false, layout: 'single', images: [], caption: '출강 현장 세팅 및 완성 작품 모음' },
      { id: mkBlockId(), type: 'heading', lockedForm: false, style: 'left_bar', text: '출강 프로그램 구성 및 진행 과정', align: 'left', color: '' },
      { id: mkBlockId(), type: 'info_table', lockedForm: false, rows: [
        { k: '진행 품목', v: `${categoryLabel} 단체 체험` },
        { k: '소요 시간', v: '약 90분 (세팅·마무리 포함)' },
        { k: '준비 사항', v: '개인별 도안 키트 및 모든 공구 공방 전량 지참' },
        { k: '증빙 서류', v: '전자세금계산서 · 견적서 · 거래명세서 발행 가능' }
      ] },
      { id: mkBlockId(), type: 'video', lockedForm: false, title: '현장 스케치 릴스 / 쇼츠 영상', url: '', thumbSrc: '', note: '네이버 블로그 붙여넣기 후 아래 영상 파일을 드래그해 바로 삽입하세요.' },
      { id: mkBlockId(), type: 'quote', lockedForm: false, text: '처음 접하시는 분들도 1:1 맞춤형 도안과 가이드 덕분에 100% 만족스러운 작품을 완성해 가셨습니다.' },
      { id: mkBlockId(), type: 'divider', lockedForm: true, style: 'diamond' },
      commonFooter,
      commonTags
    ];
  }

  return [
    commonHeader,
    { id: mkBlockId(), type: 'divider', lockedForm: true, style: 'accent_bar' },
    { id: mkBlockId(), type: 'paragraph', lockedForm: false, text: '안녕하세요, 손으로 전하는 따뜻한 감성 공방 블라썸토퍼입니다.\n바쁜 일상 속에서 오롯이 나에게 집중할 수 있는 원데이 클래스 이야기를 들려드릴게요.', align: 'center', color: '#27272A', highlight: 'transparent', fontSize: 15, bold: false },
    { id: mkBlockId(), type: 'heading', lockedForm: false, style: 'left_bar', text: '01. 오늘의 작품 디자인 & 도안 포인트', align: 'left', color: '' },
    { id: mkBlockId(), type: 'photo', lockedForm: false, layout: 'single', images: [], caption: '블라썸 공방 자체 설계 도안과 완성 컷' },
    { id: mkBlockId(), type: 'quote', lockedForm: false, text: '똥손이어도 걱정하지 마세요! 기초 선 작업부터 컬러 배색, 마감 코팅까지 꼼꼼하게 도와드립니다.' },
    { id: mkBlockId(), type: 'heading', lockedForm: false, style: 'underline', text: '02. 클래스 안내 및 수강 정보', align: 'left', color: '' },
    { id: mkBlockId(), type: 'info_table', lockedForm: false, rows: [
      { k: '클래스명', v: `${categoryLabel} 원데이 클래스` },
      { k: '소요 시간', v: '약 1시간 30분 ~ 2시간' },
      { k: '수강 인원', v: '1:1 프라이빗 ~ 최대 4인 소수정예' },
      { k: '예약 방법', v: '인스타그램 DM 또는 네이버 톡톡 / 블로그 댓글' }
    ] },
    { id: mkBlockId(), type: 'divider', lockedForm: true, style: 'diamond' },
    commonFooter,
    commonTags
  ];
}

// =====================================================================
// 네이버 블로그 스마트에디터 ONE 100% 인라인 스타일 HTML 생성기
// =====================================================================
function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildNaverSmartEditorHtml(blocks, theme) {
  const th = theme || BLOG_COLOR_THEMES[0];
  const parts = [];

  blocks.forEach((b) => {
    if (b.type === 'hero_header') {
      parts.push(`
        <div style="text-align:${b.align || 'center'};padding:28px 22px;margin:0 0 24px 0;background-color:${th.softBg};border:1px solid ${th.border};border-radius:14px;">
          ${b.badge ? `<p style="margin:0 0 10px 0;font-size:12px;font-weight:700;letter-spacing:1.4px;color:${th.primary};">${escHtml(b.badge)}</p>` : ''}
          <p style="margin:0 0 8px 0;font-size:22px;font-weight:800;line-height:1.45;color:${th.text};">${escHtml(b.title)}</p>
          ${b.subtitle ? `<p style="margin:0;font-size:14px;line-height:1.6;color:${th.muted};">${escHtml(b.subtitle)}</p>` : ''}
        </div>
      `);
    } else if (b.type === 'heading') {
      const col = b.color || th.primary;
      if (b.style === 'underline') {
        parts.push(`<div style="margin:28px 0 14px 0;padding-bottom:8px;border-bottom:2px solid ${col};text-align:${b.align || 'left'};"><span style="font-size:18px;font-weight:800;color:${th.text};">${escHtml(b.text)}</span></div>`);
      } else if (b.style === 'pill') {
        parts.push(`<div style="margin:28px 0 14px 0;text-align:${b.align || 'left'};"><span style="display:inline-block;padding:6px 16px;border-radius:20px;background-color:${th.softBg};border:1px solid ${th.border};font-size:16px;font-weight:800;color:${col};">${escHtml(b.text)}</span></div>`);
      } else if (b.style === 'center_clean') {
        parts.push(`<div style="margin:30px 0 14px 0;text-align:center;"><p style="margin:0;font-size:19px;font-weight:800;color:${col};">${escHtml(b.text)}</p><div style="width:36px;height:2px;background-color:${col};margin:8px auto 0 auto;"></div></div>`);
      } else {
        parts.push(`<div style="margin:28px 0 14px 0;padding:4px 0 4px 14px;border-left:4px solid ${col};text-align:${b.align || 'left'};"><span style="font-size:18px;font-weight:800;color:${th.text};">${escHtml(b.text)}</span></div>`);
      }
    } else if (b.type === 'paragraph') {
      const lines = escHtml(b.text || '').replace(/\n/g, '<br/>');
      const bgStyle = b.highlight && b.highlight !== 'transparent' ? `background-color:${b.highlight};padding:2px 6px;border-radius:4px;` : '';
      parts.push(`<p style="margin:0 0 16px 0;text-align:${b.align || 'left'};font-size:${b.fontSize || 15}px;line-height:1.9;color:${b.color || th.text};font-weight:${b.bold ? '700' : '400'};"><span style="${bgStyle}">${lines}</span></p>`);
    } else if (b.type === 'divider') {
      const col = b.color || th.line;
      if (b.style === 'dashed') {
        parts.push(`<div style="margin:26px 0;border-top:1.5px dashed ${col};opacity:0.65;"></div>`);
      } else if (b.style === 'double') {
        parts.push(`<div style="margin:26px 0;border-top:3px double ${col};opacity:0.75;"></div>`);
      } else if (b.style === 'accent_bar') {
        parts.push(`<div style="margin:26px auto;width:54px;height:3px;border-radius:3px;background-color:${col};"></div>`);
      } else if (b.style === 'diamond') {
        parts.push(`<div style="margin:26px 0;text-align:center;color:${col};font-size:12px;letter-spacing:10px;">─── ◆ ───</div>`);
      } else {
        parts.push(`<div style="margin:26px 0;border-top:1px solid ${col};opacity:0.45;"></div>`);
      }
    } else if (b.type === 'quote') {
      const lines = escHtml(b.text || '').replace(/\n/g, '<br/>');
      parts.push(`
        <blockquote style="margin:20px 0;padding:16px 20px;background-color:${th.softBg};border-left:4px solid ${th.primary};border-radius:0 10px 10px 0;font-size:15px;line-height:1.8;color:${th.text};font-weight:600;">
          ${lines}
        </blockquote>
      `);
    } else if (b.type === 'photo') {
      const imgs = b.images || [];
      if (imgs.length === 0) {
        parts.push(`<div style="margin:18px 0;padding:24px;text-align:center;border:1px dashed ${th.border};border-radius:10px;color:${th.muted};font-size:13px;">[ 사진 삽입 위치 : ${escHtml(b.caption || '여기에 공방 사진을 넣어주세요')} ]</div>`);
      } else if (b.layout === 'grid2' && imgs.length >= 2) {
        parts.push(`
          <table style="width:100%;border-collapse:separate;border-spacing:8px 0;margin:18px 0;">
            <tr>
              ${imgs.slice(0, 2).map((im) => `<td style="width:50%;vertical-align:top;padding:0;"><img src="${im.src}" alt="${escHtml(im.name || '공방 사진')}" style="width:100%;border-radius:10px;display:block;" /></td>`).join('')}
            </tr>
          </table>
          ${b.caption ? `<p style="margin:4px 0 18px 0;text-align:center;font-size:13px;color:${th.muted};">${escHtml(b.caption)}</p>` : ''}
        `);
      } else {
        const imgHtml = imgs.map((im) => `<p style="margin:0 0 10px 0;text-align:center;"><img src="${im.src}" alt="${escHtml(im.name || '공방 사진')}" style="max-width:100%;border-radius:12px;display:inline-block;" /></p>`).join('');
        parts.push(`<div style="margin:18px 0;">${imgHtml}${b.caption ? `<p style="margin:6px 0 0 0;text-align:center;font-size:13px;color:${th.muted};">${escHtml(b.caption)}</p>` : ''}</div>`);
      }
    } else if (b.type === 'video') {
      parts.push(`
        <div style="margin:20px 0;padding:16px;border:1px solid ${th.border};border-radius:12px;background-color:${th.softBg};text-align:center;">
          ${b.thumbSrc ? `<p style="margin:0 0 10px 0;"><img src="${b.thumbSrc}" alt="영상 썸네일" style="max-width:100%;border-radius:10px;display:inline-block;" /></p>` : ''}
          <p style="margin:0 0 6px 0;font-size:15px;font-weight:700;color:${th.primary};">▶ ${escHtml(b.title || '공방 제작 영상')}</p>
          ${b.url ? `<p style="margin:0 0 4px 0;font-size:13px;"><a href="${escHtml(b.url)}" style="color:${th.primary};text-decoration:underline;">${escHtml(b.url)}</a></p>` : ''}
          ${b.note ? `<p style="margin:0;font-size:12px;color:${th.muted};">${escHtml(b.note)}</p>` : ''}
        </div>
      `);
    } else if (b.type === 'info_table') {
      const rowsHtml = (b.rows || []).map((r) => `
        <tr>
          <td style="width:28%;padding:10px 14px;background-color:${th.softBg};border:1px solid ${th.border};font-weight:700;font-size:14px;color:${th.primary};">${escHtml(r.k)}</td>
          <td style="padding:10px 14px;background-color:#FFFFFF;border:1px solid ${th.border};font-size:14px;color:${th.text};">${escHtml(r.v)}</td>
        </tr>
      `).join('');
      parts.push(`<table style="width:100%;border-collapse:collapse;margin:18px 0;"><tbody>${rowsHtml}</tbody></table>`);
    } else if (b.type === 'cta_footer') {
      const linesHtml = (b.lines || []).map((ln) => `<p style="margin:4px 0;font-size:14px;line-height:1.7;color:${th.text};">${escHtml(ln)}</p>`).join('');
      parts.push(`
        <div style="margin:24px 0 18px 0;padding:22px 20px;background-color:${th.softBg};border:1.5px solid ${th.border};border-radius:14px;text-align:${b.align || 'center'};">
          <p style="margin:0 0 10px 0;font-size:16px;font-weight:800;color:${th.primary};">${escHtml(b.title)}</p>
          ${linesHtml}
        </div>
      `);
    } else if (b.type === 'hashtags') {
      parts.push(`<p style="margin:18px 0 6px 0;font-size:13.5px;line-height:1.8;color:${th.primary};font-weight:600;">${escHtml(b.tags)}</p>`);
    }
  });

  return `<div style="max-width:740px;margin:0 auto;font-family:'Pretendard','Nanum Gothic','Malgun Gothic',sans-serif;color:${th.text};">${parts.join('\n')}</div>`;
}

// =====================================================================
// 메인 컴포넌트: BlossomNaverBlogStudio
// =====================================================================
export default function BlossomNaverBlogStudio({
  project,
  categoryLabel = '글라스아트',
  isDark = false,
  onNotify
}) {
  const [themeId, setThemeId] = useState('warm_oat');
  const [seoKeyword, setSeoKeyword] = useState(() => `김포 ${categoryLabel} 원데이클래스`);
  const [watermarkOn, setWatermarkOn] = useState(true);
  const [savedPosts, setSavedPosts] = useState(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(BLOG_ARCHIVE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  });
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [formLocked, setFormLocked] = useState(() => {
    try { return localStorage.getItem(BLOG_FORM_LOCKED_KEY) !== '0'; } catch (_) { return true; }
  });
  const [blocks, setBlocks] = useState(() => {
    try {
      const draft = localStorage.getItem(BLOG_DRAFT_KEY);
      if (draft) { const p = JSON.parse(draft); if (Array.isArray(p) && p.length) return p; }
      const master = localStorage.getItem(BLOG_MASTER_FORM_KEY);
      if (master) { const p = JSON.parse(master); if (Array.isArray(p) && p.length) return p; }
    } catch (_) {}
    return createPresetBlocks('oneday', categoryLabel);
  });

  const [mobileView, setMobileView] = useState('edit'); // 'edit' | 'preview'
  const [dragIdx, setDragIdx] = useState(-1);
  const [dragOverIdx, setDragOverIdx] = useState(-1);
  const [copiedRich, setCopiedRich] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  const photoUploadBlockIdRef = useRef('');
  const videoUploadBlockIdRef = useRef('');
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const theme = BLOG_COLOR_THEMES.find((t) => t.id === themeId) || BLOG_COLOR_THEMES[0];

  useEffect(() => {
    try { localStorage.setItem(BLOG_DRAFT_KEY, JSON.stringify(blocks)); } catch (_) {}
  }, [blocks]);

  useEffect(() => {
    try { localStorage.setItem(BLOG_FORM_LOCKED_KEY, formLocked ? '1' : '0'); } catch (_) {}
  }, [formLocked]);

  const richHtml = useMemo(() => buildNaverSmartEditorHtml(blocks, theme), [blocks, theme]);

  // 실시간 네이버 블로그 SEO · 키워드 밀도 분석 엔진
  const seoReport = useMemo(() => {
    const kw = seoKeyword.trim();
    let titleText = '';
    let bodyText = '';
    let photoCount = 0;
    let headingCount = 0;
    let tagCount = 0;
    blocks.forEach((b) => {
      if (b.type === 'hero_header') titleText += ` ${b.title || ''} ${b.subtitle || ''}`;
      if (b.type === 'heading') { headingCount += 1; bodyText += ` ${b.text || ''}`; }
      if (b.type === 'paragraph' || b.type === 'quote') bodyText += ` ${b.text || ''}`;
      if (b.type === 'info_table') (b.rows || []).forEach((r) => { bodyText += ` ${r.k || ''} ${r.v || ''}`; });
      if (b.type === 'photo') photoCount += (b.images || []).length;
      if (b.type === 'hashtags') tagCount += (String(b.tags || '').match(/#[^\s#]+/g) || []).length;
    });
    const cleanBody = bodyText.replace(/\s+/g, ' ').trim();
    const charCount = cleanBody.length;
    const titleHasKw = kw ? titleText.includes(kw) || kw.split(/\s+/).every((tk) => titleText.includes(tk)) : false;
    const kwTokens = kw ? kw.split(/\s+/).filter(Boolean) : [];
    const mainToken = kwTokens[0] || kw;
    const kwHits = kw
      ? (cleanBody.split(kw).length - 1) || (mainToken ? cleanBody.split(mainToken).length - 1 : 0)
      : 0;
    const kwStatus = kwHits >= 3 && kwHits <= 8 ? '적정' : kwHits > 8 ? '과다 주의' : '보강 필요';
    let score = 0;
    if (titleHasKw) score += 25;
    if (charCount >= 400) score += 25;
    else if (charCount >= 180) score += 15;
    if (photoCount >= 3) score += 20;
    else if (photoCount >= 1) score += 10;
    if (kwHits >= 3 && kwHits <= 8) score += 15;
    if (headingCount >= 2 && tagCount >= 5) score += 15;
    else if (tagCount >= 3) score += 8;
    return { charCount, photoCount, headingCount, tagCount, titleHasKw, kwHits, kwStatus, score: Math.min(100, score) };
  }, [blocks, seoKeyword]);

  const stampWatermarkOnCanvas = (ctx, w, h) => {
    if (!watermarkOn) return;
    ctx.save();
    ctx.font = `700 ${Math.max(14, Math.round(w * 0.022))}px sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(44, 38, 35, 0.38)';
    ctx.fillText('BLOSSOM TOPPER · @blossom_topper_', w - 18, h - 14);
    ctx.restore();
  };

  const handleSavePostToArchive = () => {
    const hero = blocks.find((b) => b.type === 'hero_header');
    const title = (hero?.title || `${categoryLabel} 블로그 포스팅`).trim();
    const lightBlocks = blocks.map((b) => (b.type === 'photo' ? { ...b, images: (b.images || []).slice(0, 4) } : b));
    const entry = {
      id: `post_${Date.now()}`,
      title,
      categoryLabel,
      themeId,
      seoKeyword,
      updatedAt: new Date().toLocaleDateString('ko-KR'),
      blocks: lightBlocks
    };
    const next = [entry, ...savedPosts.filter((p) => p.title !== title)].slice(0, 15);
    try {
      localStorage.setItem(BLOG_ARCHIVE_KEY, JSON.stringify(next));
      setSavedPosts(next);
      onNotify?.(`[${title}] 블로그 글 보관함에 저장되었습니다.`);
    } catch (_) {
      onNotify?.('사진 용량이 커서 보관함 저장에 실패했습니다. 사진 수를 줄이거나 HTML로 백업해 주세요.');
    }
  };

  const handleInsertProjectSpecTable = () => {
    const bw = project?.boardW || 180;
    const bh = project?.boardH || 180;
    const stepCnt = (project?.steps || []).length || 1;
    const specBlk = {
      id: mkBlockId(),
      type: 'info_table',
      lockedForm: false,
      rows: [
        { k: '작품명', v: project?.title || `${categoryLabel} 도안` },
        { k: '공방 품목', v: `${categoryLabel} 원데이 · 주문제작` },
        { k: '실측 규격', v: `${bw} × ${bh} mm (총 ${stepCnt}레이어 구성)` },
        { k: '소요 시간', v: '약 90분 ~ 120분 (초보자 가능)' },
        { k: '문의 · 예약', v: '인스타그램 @blossom_topper_ DM / 네이버 톡톡' }
      ]
    };
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.type === 'cta_footer');
      if (idx > 0) return [...prev.slice(0, idx), specBlk, ...prev.slice(idx)];
      return [...prev, specBlk];
    });
    onNotify?.('현재 도안의 실측 규격·레이어 스펙 표를 자동 삽입했습니다.');
  };

  // 기본 폼 저장 & 불러오기
  const handleSaveAsMasterForm = () => {
    try {
      localStorage.setItem(BLOG_MASTER_FORM_KEY, JSON.stringify(blocks));
      setFormLocked(true);
      onNotify?.('현재 구성을 [기본 폼]으로 저장하고 잠금(Lock)을 켰습니다! 다음 글에서도 그대로 유지됩니다.');
    } catch (_) {
      onNotify?.('사진 용량이 너무 크면 기본 폼 저장이 제한될 수 있습니다. 사진은 비우고 틀만 저장해 보세요.');
    }
  };

  const handleLoadMasterForm = () => {
    try {
      const raw = localStorage.getItem(BLOG_MASTER_FORM_KEY);
      if (!raw) return onNotify?.('저장된 내 기본 폼이 없습니다. 먼저 [내 기본 폼 저장]을 눌러주세요.');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        setBlocks(parsed);
        onNotify?.('저장해 둔 내 기본 폼을 불러왔습니다.');
      }
    } catch (_) {}
  };

  const handleLoadPreset = (presetId) => {
    if (formLocked && !window.confirm('기본 폼이 잠겨 있습니다. 새 추천 템플릿으로 교체하시겠습니까?')) return;
    setBlocks(createPresetBlocks(presetId, categoryLabel));
    onNotify?.('네이버 블로그 추천 템플릿이 적용되었습니다.');
  };

  // 블록 조작 (잠긴 기본 폼 블록 보호!)
  const updateBlock = (id, patch) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const toggleBlockLock = (id) => {
    if (formLocked) return onNotify?.('상단 [기본 폼 잠금]을 해제한 뒤 개별 블록 고정을 바꿀 수 있습니다.');
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, lockedForm: !b.lockedForm } : b)));
  };

  const deleteBlock = (id) => {
    const target = blocks.find((b) => b.id === id);
    if (target?.lockedForm && formLocked) {
      return onNotify?.('기본 폼에 고정된 블록입니다. 상단 [폼 잠금 해제] 후 삭제할 수 있습니다.');
    }
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const moveBlock = (idx, delta) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    if (formLocked && (blocks[idx]?.lockedForm || blocks[targetIdx]?.lockedForm)) {
      return onNotify?.('기본 폼 고정 영역은 잠금 상태에서 위치가 변경되지 않습니다.');
    }
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleDropReorder = (toIdx) => {
    if (dragIdx < 0 || dragIdx === toIdx) { setDragIdx(-1); setDragOverIdx(-1); return; }
    if (formLocked && (blocks[dragIdx]?.lockedForm || blocks[toIdx]?.lockedForm)) {
      setDragIdx(-1); setDragOverIdx(-1);
      return onNotify?.('기본 폼 고정 블록은 잠금 상태에서 이동할 수 없습니다.');
    }
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDragIdx(-1); setDragOverIdx(-1);
  };

  const addNewBlock = (type) => {
    const templates = {
      heading: { type: 'heading', style: 'left_bar', text: '새 소제목을 입력하세요', align: 'left', color: '' },
      paragraph: { type: 'paragraph', text: '여기에 공방 이야기를 편하게 작성해 보세요.', align: 'left', color: '#27272A', highlight: 'transparent', fontSize: 15, bold: false },
      photo: { type: 'photo', layout: 'single', images: [], caption: '' },
      video: { type: 'video', title: '제작 과정 릴스 영상', url: '', thumbSrc: '', note: '영상 파일을 드래그해 블로그에 올려주세요.' },
      divider: { type: 'divider', style: 'accent_bar', color: '' },
      quote: { type: 'quote', text: '핵심 포인트나 수강생 후기 한 줄을 강조해 보세요.' },
      info_table: { type: 'info_table', rows: [{ k: '항목', v: '내용 입력' }, { k: '소요 시간', v: '약 90분' }] }
    };
    const item = { id: mkBlockId(), lockedForm: false, ...(templates[type] || templates.paragraph) };
    // 하단 고정 푸터 바로 위에 스마트 삽입!
    setBlocks((prev) => {
      const footerIdx = prev.findIndex((b) => b.type === 'cta_footer' || b.type === 'hashtags');
      if (footerIdx > 0) {
        const next = [...prev];
        next.splice(footerIdx, 0, item);
        return next;
      }
      return [...prev, item];
    });
  };

  // 현재 작업중인 도안을 고화질 PNG로 캡처해 사진 블록에 원클릭 삽입!
  const insertCurrentBlueprintIntoBlock = (blockId) => {
    if (!project) return onNotify?.('현재 열려 있는 도안이 없습니다.');
    const svgStr = buildIllustratorSvgString(project, -1, false, { blueprintOnly: false });
    const img = new Image();
    img.onload = () => {
      const bw = project.boardW || 200, bh = project.boardH || 150;
      const c = document.createElement('canvas');
      c.width = 920; c.height = Math.round(920 * (bh / bw));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/png');
      setBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, images: [...(b.images || []), { id: mkBlockId(), name: project.title || '공방 도안', src: dataUrl }] } : b)));
      onNotify?.('현재 작업중인 도안이 블로그 사진 블록에 바로 들어갔습니다!');
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
  };

  const handlePhotoFiles = (files) => {
    const bid = photoUploadBlockIdRef.current;
    if (!bid || !files?.length) return;
    Array.from(files).slice(0, 4).forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => {
          const maxW = 920;
          const sc = Math.min(1, maxW / Math.max(1, im.width));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const jpg = c.toDataURL('image/jpeg', 0.86);
          setBlocks((prev) => prev.map((b) => (b.id === bid ? { ...b, images: [...(b.images || []), { id: mkBlockId(), name: f.name, src: jpg }] } : b)));
        };
        im.src = String(reader.result || '');
      };
      reader.readAsDataURL(f);
    });
  };

  // 로컬 영상 업로드 -> 첫 프레임 자동 썸네일 캡처!
  const handleVideoFile = (file) => {
    const bid = videoUploadBlockIdRef.current;
    if (!bid || !file) return;
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.src = url;
    v.onloadeddata = () => { v.currentTime = Math.min(0.4, (v.duration || 1) * 0.1); };
    v.onseeked = () => {
      const c = document.createElement('canvas');
      c.width = Math.min(720, v.videoWidth || 640);
      c.height = Math.round(c.width * ((v.videoHeight || 360) / Math.max(1, v.videoWidth || 640)));
      const ctx = c.getContext('2d');
      ctx.drawImage(v, 0, 0, c.width, c.height);
      // 중앙 재생 버튼 아이콘 오버레이
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath(); ctx.arc(c.width / 2, c.height / 2, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.moveTo(c.width / 2 - 10, c.height / 2 - 14); ctx.lineTo(c.width / 2 + 16, c.height / 2); ctx.lineTo(c.width / 2 - 10, c.height / 2 + 14); ctx.closePath(); ctx.fill();
      const thumb = c.toDataURL('image/jpeg', 0.86);
      updateBlock(bid, { thumbSrc: thumb, title: file.name.replace(/\.[^.]+$/, ''), note: `첨부 영상 파일: ${file.name} (블로그에 붙여넣기 후 영상 파일을 드래그해 올리세요)` });
      URL.revokeObjectURL(url);
      onNotify?.('영상 대표 썸네일이 자동 추출되었습니다!');
    };
  };

  // =====================================================================
  // 핵심: 네이버 블로그 스마트에디터 ONE 그대로 붙여넣기 (Rich HTML Clipboard!)
  // =====================================================================
  const handleCopyRichForNaverBlog = async () => {
    const plainText = blocks.map((b) => b.title || b.text || b.tags || (b.rows ? b.rows.map((r) => `${r.k}: ${r.v}`).join('\n') : '')).filter(Boolean).join('\n\n');
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const htmlBlob = new Blob([richHtml], { type: 'text/html' });
        const textBlob = new Blob([plainText], { type: 'text/plain' });
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': textBlob })]);
      } else {
        throw new Error('fallback');
      }
      setCopiedRich(true);
      setTimeout(() => setCopiedRich(false), 2200);
      onNotify?.('복사 완료! 네이버 블로그 글쓰기 화면에 Ctrl+V로 그대로 붙여넣으세요!');
    } catch (_) {
      // execCommand 폴백 (권한 제한 환경 100% 대응)
      const temp = document.createElement('div');
      temp.contentEditable = 'true';
      temp.style.position = 'fixed';
      temp.style.left = '-9999px';
      temp.innerHTML = richHtml;
      document.body.appendChild(temp);
      const range = document.createRange();
      range.selectNodeContents(temp);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('copy');
      sel.removeAllRanges();
      document.body.removeChild(temp);
      setCopiedRich(true);
      setTimeout(() => setCopiedRich(false), 2200);
      onNotify?.('복사 완료! 네이버 블로그에 Ctrl+V로 바로 붙여넣으세요!');
    }
  };

  const handleCopyRawHtml = () => {
    navigator.clipboard?.writeText(richHtml);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 1800);
    onNotify?.('HTML 소스 코드가 복사되었습니다.');
  };

  const handleDownloadAllPhotos = () => {
    let cnt = 0;
    blocks.forEach((b) => {
      if (b.type === 'photo') {
        (b.images || []).forEach((im, idx) => {
          const a = document.createElement('a');
          a.href = im.src; a.download = `Blossom_Blog_Photo_${cnt + 1}_${idx + 1}.jpg`; a.click();
          cnt += 1;
        });
      }
    });
    if (cnt === 0) onNotify?.('저장할 사진이 아직 없습니다.');
    else onNotify?.(`블로그 첨부 사진 ${cnt}장이 저장되었습니다.`);
  };

  const ui = isDark
    ? {
        bg: 'bg-[#141210] text-[#F4EFEA]',
        card: 'bg-[#1C1917] border-white/[0.08]',
        panel: 'bg-[#24201D] border-white/[0.08]',
        border: 'border-white/[0.08]',
        muted: 'text-[#A3978F]',
        btn: 'bg-white/[0.05] hover:bg-white/[0.10] border-white/[0.09] text-[#EFEAE4]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#F4EFEA] text-[#2C2623] font-bold',
        input: 'bg-[#24201D] border-white/[0.12] text-[#F4EFEA] placeholder:text-[#786C65] focus:border-[#D69180]'
      }
    : {
        bg: 'bg-[#F8F4EE] text-[#2C2623]',
        card: 'bg-[#FFFDF9] border-[#E6DDD3] shadow-[0_1px_4px_rgba(44,38,35,0.04)]',
        panel: 'bg-[#F2ECE4] border-[#E6DDD3]',
        border: 'border-[#E6DDD3]',
        muted: 'text-[#786C65]',
        btn: 'bg-[#FAF6F0] hover:bg-[#F2ECE4] border-[#E6DDD3] text-[#4E443E]',
        btnPri: 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold',
        btnDark: 'bg-[#3A322E] hover:bg-[#4A403B] text-white font-bold',
        input: 'bg-[#FFFFFF] border-[#D8CDC2] text-[#2C2623] placeholder:text-[#A3978F] focus:border-[#C47B6A]'
      };

  return (
    <div className={`h-full w-full flex flex-col overflow-hidden ${ui.bg}`}>
      <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { handlePhotoFiles(e.target.files); e.target.value = ''; }} />
      <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={(e) => { handleVideoFile(e.target.files?.[0]); e.target.value = ''; }} />

      {/* 상단 프로 툴바 */}
      <div className={`shrink-0 px-3.5 py-2 border-b flex items-center justify-between gap-2 overflow-x-auto no-sb ${ui.card}`}>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setFormLocked((v) => !v)}
            className={`h-8 px-3 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${formLocked ? 'bg-[#3A322E] text-white border-transparent dark:bg-[#F4F4F5] dark:text-[#2C2623]' : ui.btn}`}
            title="켜두면 헤더/푸터/구분선 등 기본 폼 틀이 실수로 바뀌지 않습니다"
          >
            {formLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{formLocked ? '기본 폼 잠금 ON' : '기본 폼 잠금 해제'}</span>
          </button>
          <button type="button" onClick={handleSaveAsMasterForm} className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Save className="w-3.5 h-3.5" /> 내 기본 폼 저장
          </button>
          <button type="button" onClick={handleLoadMasterForm} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <RotateCcw className="w-3.5 h-3.5" /> 기본 폼 열기
          </button>
          <button type="button" onClick={handleSavePostToArchive} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Layers className="w-3.5 h-3.5" /> 글 보관
          </button>
          <button type="button" onClick={() => setArchiveOpen((v) => !v)} className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${archiveOpen ? ui.btnPri : ui.btn}`}>
            보관함 ({savedPosts.length})
          </button>
          <select
            defaultValue=""
            onChange={(e) => { if (e.target.value) { handleLoadPreset(e.target.value); e.target.value = ''; } }}
            className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold outline-none ${ui.input}`}
          >
            <option value="" disabled>추천 템플릿 선택...</option>
            <option value="oneday">원데이 클래스 후기 폼</option>
            <option value="outreach">학교·기관 외부 출강 폼</option>
            <option value="custom_order">주문제작 · 신상 소개 폼</option>
            <option value="schedule">이달의 일정·공지 폼</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* 모바일 편집/미리보기 전환 */}
          <div className={`lg:hidden p-0.5 rounded-lg border flex items-center ${ui.panel}`}>
            <button type="button" onClick={() => setMobileView('edit')} className={`h-7 px-2.5 rounded text-[11px] font-bold cursor-pointer ${mobileView === 'edit' ? ui.btnPri : ui.muted}`}>편집</button>
            <button type="button" onClick={() => setMobileView('preview')} className={`h-7 px-2.5 rounded text-[11px] font-bold cursor-pointer ${mobileView === 'preview' ? ui.btnPri : ui.muted}`}>미리보기</button>
          </div>
          <button type="button" onClick={handleDownloadAllPhotos} className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg border text-[11px] font-semibold items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Download className="w-3.5 h-3.5" /> 사진 저장
          </button>
          <button type="button" onClick={handleCopyRawHtml} className={`hidden sm:inline-flex h-8 px-2.5 rounded-lg border text-[11px] font-semibold items-center gap-1 cursor-pointer ${ui.btn}`}>
            <Code2 className="w-3.5 h-3.5" /> {copiedHtml ? '복사됨' : 'HTML'}
          </button>
          <button type="button" onClick={handleCopyRichForNaverBlog} className={`h-8.5 px-4 rounded-lg text-[11.5px] inline-flex items-center gap-1.5 shadow-sm cursor-pointer ${ui.btnPri}`}>
            {copiedRich ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedRich ? '복사 완료! 블로그에 Ctrl+V' : '네이버 블로그 그대로 복사'}</span>
          </button>
        </div>
      </div>

      {/* 본문 2단: 좌측 블록 빌더(드래그 앤 드롭) + 우측 실시간 네이버 블로그 미리보기 */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* 좌측 6칸: 드래그 앤 드롭 블록 에디터 */}
        <section className={`lg:col-span-6 border-r flex flex-col overflow-hidden ${mobileView === 'preview' ? 'hidden lg:flex' : 'flex'} ${ui.border}`}>
          {/* 테마 색상 + 블록 추가 퀵 바 */}
          <div className={`shrink-0 px-3.5 py-2.5 border-b space-y-2 ${ui.card}`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={`text-[10.5px] font-bold ${ui.muted}`}>블로그 포인트 컬러</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {BLOG_COLOR_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`h-6.5 px-2.5 rounded-full border text-[10.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${themeId === t.id ? 'border-[#C47B6A] ring-1 ring-[#C47B6A]/30' : ''} ${ui.btn}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.primary }} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 블록 추가 버튼 모음 */}
            <div className="flex items-center gap-1 flex-wrap">
              {[
                { id: 'heading', l: '소제목', ic: Heading2 },
                { id: 'paragraph', l: '본문 글', ic: Type },
                { id: 'photo', l: '사진·도안', ic: ImageIcon },
                { id: 'video', l: '영상', ic: Film },
                { id: 'divider', l: '구분선', ic: Minus },
                { id: 'quote', l: '인용구', ic: Quote },
                { id: 'info_table', l: '안내 표', ic: Table2 }
              ].map((ab) => {
                const IC = ab.ic;
                return (
                  <button key={ab.id} type="button" onClick={() => addNewBlock(ab.id)} className={`h-7.5 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                    <Plus className="w-3 h-3 opacity-60" /><IC className="w-3 h-3" /><span>{ab.l}</span>
                  </button>
                );
              })}
              <button type="button" onClick={handleInsertProjectSpecTable} className={`h-7.5 px-2.5 rounded-lg border text-[11.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
                <Table2 className="w-3 h-3" /> 도안 스펙표 자동삽입
              </button>
              <label className={`h-7.5 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${ui.btn}`}>
                <input type="checkbox" checked={watermarkOn} onChange={(e) => setWatermarkOn(e.target.checked)} className="accent-[#C47B6A]" />
                <span>사진 워터마크</span>
              </label>
            </div>

            {/* 실시간 네이버 SEO · 키워드 밀도 진단 바 */}
            <div className={`p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${ui.panel}`}>
              <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                <span className={`font-bold shrink-0 ${ui.muted}`}>타겟 키워드</span>
                <input
                  type="text"
                  value={seoKeyword}
                  onChange={(e) => setSeoKeyword(e.target.value)}
                  placeholder="예: 김포 글라스아트 원데이클래스"
                  className={`flex-1 min-w-0 h-7 px-2 rounded-lg border text-[11.5px] font-semibold outline-none ${ui.input}`}
                />
              </div>
              <div className="flex items-center gap-2 font-mono text-[10.5px] flex-wrap">
                <span className={`px-2 py-0.5 rounded font-bold ${seoReport.score >= 75 ? 'bg-[#6E8974]/18 text-[#55705B]' : 'bg-[#C47B6A]/18 text-[#A65B4A]'}`}>
                  SEO {seoReport.score}점
                </span>
                <span>제목 {seoReport.titleHasKw ? '일치' : '미포함'}</span>
                <span>본문 {seoReport.charCount}자</span>
                <span>키워드 {seoReport.kwHits}회({seoReport.kwStatus})</span>
                <span>사진 {seoReport.photoCount}장</span>
              </div>
            </div>

            {archiveOpen && (
              <div className={`p-2.5 rounded-xl border space-y-1.5 ${ui.panel}`}>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>저장된 블로그 글 보관함 ({savedPosts.length})</span>
                  <button type="button" onClick={() => setArchiveOpen(false)} className={`text-[10.5px] underline cursor-pointer ${ui.muted}`}>닫기</button>
                </div>
                {savedPosts.length === 0 ? (
                  <p className={`text-[11px] py-1 ${ui.muted}`}>아직 보관된 글이 없습니다. 상단 [글 보관] 버튼으로 초안을 저장하세요.</p>
                ) : (
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {savedPosts.map((sp) => (
                      <div key={sp.id} className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px] ${ui.card}`}>
                        <button type="button" onClick={() => { setBlocks(sp.blocks); setThemeId(sp.themeId || 'warm_oat'); if (sp.seoKeyword) setSeoKeyword(sp.seoKeyword); setArchiveOpen(false); onNotify?.(`[${sp.title}] 불러옴`); }} className="text-left font-bold truncate flex-1 cursor-pointer">
                          {sp.title} <span className={`font-normal text-[10px] ml-1 ${ui.muted}`}>({sp.updatedAt})</span>
                        </button>
                        <button type="button" onClick={() => { const next = savedPosts.filter((x) => x.id !== sp.id); setSavedPosts(next); localStorage.setItem(BLOG_ARCHIVE_KEY, JSON.stringify(next)); }} className="opacity-55 hover:opacity-100 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 드래그 앤 드롭 블록 리스트 */}
          <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-3.5 pb-24 lg:pb-6 space-y-3">
            {blocks.map((blk, idx) => {
              const isLockedItem = Boolean(blk.lockedForm && formLocked);
              return (
                <div
                  key={blk.id}
                  draggable={!isLockedItem}
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => { e.preventDefault(); setDragOverIdx(idx); }}
                  onDragLeave={() => { if (dragOverIdx === idx) setDragOverIdx(-1); }}
                  onDrop={() => handleDropReorder(idx)}
                  className={`rounded-xl border p-3 space-y-2 transition-all ${ui.card} ${
                    dragOverIdx === idx ? 'ring-2 ring-[#C47B6A] border-[#C47B6A]' : ''
                  } ${isLockedItem ? 'opacity-95' : ''}`}
                >
                  {/* 블록 상단 컨트롤 헤더 */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                      <span className={`${isLockedItem ? 'opacity-25 cursor-not-allowed' : 'cursor-grab opacity-60 hover:opacity-100'}`}>
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] font-mono text-[10px]">
                        {blk.type === 'hero_header' ? '기본 헤더' : blk.type === 'heading' ? '소제목' : blk.type === 'paragraph' ? '본문' : blk.type === 'photo' ? '사진' : blk.type === 'video' ? '영상' : blk.type === 'divider' ? '구분선' : blk.type === 'quote' ? '인용구' : blk.type === 'info_table' ? '정보 표' : blk.type === 'cta_footer' ? '예약 푸터' : '해시태그'}
                      </span>
                      {blk.lockedForm && (
                        <span className="inline-flex items-center gap-0.5 text-[9.5px] px-1.5 py-0.5 rounded bg-[#C47B6A]/10 text-[#C47B6A] dark:text-[#6E95F5]">
                          <Lock className="w-2.5 h-2.5" /> 기본 폼 고정
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => toggleBlockLock(blk.id)} title="기본 폼 고정 토글" className={`p-1 rounded hover:bg-black/5 cursor-pointer ${blk.lockedForm ? 'text-[#C47B6A]' : ui.muted}`}>
                        {blk.lockedForm ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                      <button type="button" disabled={idx === 0 || isLockedItem} onClick={() => moveBlock(idx, -1)} className="p-1 rounded hover:bg-black/5 disabled:opacity-25 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" disabled={idx === blocks.length - 1 || isLockedItem} onClick={() => moveBlock(idx, 1)} className="p-1 rounded hover:bg-black/5 disabled:opacity-25 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                      <button type="button" disabled={isLockedItem} onClick={() => deleteBlock(blk.id)} className="p-1 rounded hover:bg-black/5 disabled:opacity-25 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>

                  {/* 블록 타입별 에디터 UI */}
                  {blk.type === 'hero_header' && (
                    <div className="space-y-1.5">
                      <input type="text" disabled={isLockedItem} value={blk.badge || ''} onChange={(e) => updateBlock(blk.id, { badge: e.target.value })} placeholder="상단 브랜드 뱃지" className={`w-full h-7.5 px-2.5 rounded-lg border text-[11px] font-mono outline-none disabled:opacity-60 ${ui.input}`} />
                      <input type="text" value={blk.title || ''} onChange={(e) => updateBlock(blk.id, { title: e.target.value })} placeholder="블로그 글 대제목 (잠금 상태에서도 제목은 수정 가능)" className={`w-full h-8.5 px-2.5 rounded-lg border text-[12.5px] font-bold outline-none ${ui.input}`} />
                      <input type="text" disabled={isLockedItem} value={blk.subtitle || ''} onChange={(e) => updateBlock(blk.id, { subtitle: e.target.value })} placeholder="서브 인사말" className={`w-full h-7.5 px-2.5 rounded-lg border text-[11px] outline-none disabled:opacity-60 ${ui.input}`} />
                    </div>
                  )}

                  {blk.type === 'heading' && (
                    <div className="space-y-1.5">
                      <input type="text" value={blk.text || ''} onChange={(e) => updateBlock(blk.id, { text: e.target.value })} className={`w-full h-8 px-2.5 rounded-lg border text-[12px] font-bold outline-none ${ui.input}`} />
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex gap-1">
                          {HEADING_STYLES.map((hs) => (
                            <button key={hs.id} type="button" onClick={() => updateBlock(blk.id, { style: hs.id })} className={`h-6 px-2 rounded text-[10px] font-bold border cursor-pointer ${blk.style === hs.id ? ui.btnPri : ui.btn}`}>{hs.label}</button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          {TEXT_SWATCHES.slice(0, 6).map((c) => (
                            <button key={c} type="button" onClick={() => updateBlock(blk.id, { color: c })} className={`w-4 h-4 rounded-full border cursor-pointer ${blk.color === c ? 'ring-2 ring-[#C47B6A]' : 'border-black/15'}`} style={{ backgroundColor: c }} />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {blk.type === 'paragraph' && (
                    <div className="space-y-1.5">
                      <textarea rows={3} value={blk.text || ''} onChange={(e) => updateBlock(blk.id, { text: e.target.value })} className={`w-full p-2.5 rounded-lg border text-[12px] leading-relaxed outline-none resize-y ${ui.input}`} />
                      <div className="flex items-center justify-between gap-2 flex-wrap text-[10px]">
                        <div className="flex items-center gap-1">
                          {[{ id: 'left', ic: AlignLeft }, { id: 'center', ic: AlignCenter }, { id: 'right', ic: AlignRight }].map((al) => {
                            const IC = al.ic;
                            return <button key={al.id} type="button" onClick={() => updateBlock(blk.id, { align: al.id })} className={`w-6.5 h-6 rounded border flex items-center justify-center cursor-pointer ${blk.align === al.id ? ui.btnPri : ui.btn}`}><IC className="w-3 h-3" /></button>;
                          })}
                          <button type="button" onClick={() => updateBlock(blk.id, { bold: !blk.bold })} className={`h-6 px-2 rounded border font-extrabold cursor-pointer ${blk.bold ? ui.btnPri : ui.btn}`}>B</button>
                          <select value={blk.fontSize || 15} onChange={(e) => updateBlock(blk.id, { fontSize: Number(e.target.value) })} className={`h-6 px-1.5 rounded border font-mono outline-none ${ui.input}`}>
                            {[13, 14, 15, 16, 18].map((sz) => <option key={sz} value={sz}>{sz}px</option>)}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5" title="글자색">
                            {TEXT_SWATCHES.slice(0, 6).map((c) => <button key={c} type="button" onClick={() => updateBlock(blk.id, { color: c })} className="w-3.5 h-3.5 rounded-full border border-black/15 cursor-pointer" style={{ backgroundColor: c }} />)}
                          </div>
                          <div className="flex items-center gap-0.5 pl-1.5 border-l border-black/10" title="배경 형광펜">
                            {HIGHLIGHT_SWATCHES.map((hc) => <button key={hc} type="button" onClick={() => updateBlock(blk.id, { highlight: hc })} className="w-3.5 h-3.5 rounded border border-black/15 cursor-pointer" style={{ backgroundColor: hc === 'transparent' ? '#fff' : hc }} />)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {blk.type === 'photo' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => { photoUploadBlockIdRef.current = blk.id; photoInputRef.current?.click(); }} className={`h-7.5 px-3 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
                          <Upload className="w-3.5 h-3.5" /> 사진 올리기
                        </button>
                        <button type="button" onClick={() => insertCurrentBlueprintIntoBlock(blk.id)} className={`h-7.5 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${ui.btn}`}>
                          <Layers className="w-3.5 h-3.5" /> 현재 도안 바로 넣기
                        </button>
                        <div className="ml-auto flex gap-1">
                          {[{ id: 'single', l: '1단 크게' }, { id: 'grid2', l: '2단 나란히' }].map((ly) => (
                            <button key={ly.id} type="button" onClick={() => updateBlock(blk.id, { layout: ly.id })} className={`h-7 px-2 rounded-lg border text-[10px] font-bold cursor-pointer ${blk.layout === ly.id ? ui.btnDark : ui.btn}`}>{ly.l}</button>
                          ))}
                        </div>
                      </div>
                      {(blk.images || []).length > 0 && (
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {blk.images.map((im) => (
                            <div key={im.id} className="relative shrink-0 w-20 h-20 rounded-lg border overflow-hidden group">
                              <img src={im.src} alt={im.name} className="w-full h-full object-cover" />
                              <button type="button" onClick={() => updateBlock(blk.id, { images: blk.images.filter((x) => x.id !== im.id) })} className="absolute top-0.5 right-0.5 w-4.5 h-4.5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"><Trash2 className="w-2.5 h-2.5" /></button>
                            </div>
                          ))}
                        </div>
                      )}
                      <input type="text" value={blk.caption || ''} onChange={(e) => updateBlock(blk.id, { caption: e.target.value })} placeholder="사진 설명 캡션 입력" className={`w-full h-7.5 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                    </div>
                  )}

                  {blk.type === 'video' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => { videoUploadBlockIdRef.current = blk.id; videoInputRef.current?.click(); }} className={`h-7.5 px-3 rounded-lg text-[11px] inline-flex items-center gap-1 cursor-pointer ${ui.btnPri}`}>
                          <Film className="w-3.5 h-3.5" /> 영상 파일 썸네일 추출
                        </button>
                        <input type="text" value={blk.title || ''} onChange={(e) => updateBlock(blk.id, { title: e.target.value })} placeholder="영상 제목" className={`flex-1 h-7.5 px-2.5 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                      </div>
                      <input type="url" value={blk.url || ''} onChange={(e) => updateBlock(blk.id, { url: e.target.value })} placeholder="유튜브 · 인스타 릴스 · 네이버TV 링크 URL" className={`w-full h-7.5 px-2.5 rounded-lg border text-[11px] font-mono outline-none ${ui.input}`} />
                    </div>
                  )}

                  {blk.type === 'divider' && (
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex gap-1 flex-wrap">
                        {DIVIDER_STYLES.map((ds) => (
                          <button key={ds.id} type="button" disabled={isLockedItem} onClick={() => updateBlock(blk.id, { style: ds.id })} className={`h-6.5 px-2 rounded-lg border text-[10px] font-bold cursor-pointer disabled:opacity-50 ${blk.style === ds.id ? ui.btnPri : ui.btn}`}>{ds.label}</button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        {TEXT_SWATCHES.slice(0, 5).map((c) => <button key={c} type="button" disabled={isLockedItem} onClick={() => updateBlock(blk.id, { color: c })} className="w-4 h-4 rounded-full border border-black/15 cursor-pointer disabled:opacity-50" style={{ backgroundColor: c }} />)}
                      </div>
                    </div>
                  )}

                  {blk.type === 'quote' && (
                    <textarea rows={2} value={blk.text || ''} onChange={(e) => updateBlock(blk.id, { text: e.target.value })} className={`w-full p-2.5 rounded-lg border text-[12px] outline-none resize-none ${ui.input}`} />
                  )}

                  {blk.type === 'info_table' && (
                    <div className="space-y-1.5">
                      {(blk.rows || []).map((r, rIdx) => (
                        <div key={rIdx} className="grid grid-cols-12 gap-1.5">
                          <input type="text" value={r.k} onChange={(e) => updateBlock(blk.id, { rows: blk.rows.map((x, i) => (i === rIdx ? { ...x, k: e.target.value } : x)) })} className={`col-span-4 h-7.5 px-2 rounded-lg border text-[11px] font-bold outline-none ${ui.input}`} />
                          <input type="text" value={r.v} onChange={(e) => updateBlock(blk.id, { rows: blk.rows.map((x, i) => (i === rIdx ? { ...x, v: e.target.value } : x)) })} className={`col-span-7 h-7.5 px-2 rounded-lg border text-[11px] outline-none ${ui.input}`} />
                          <button type="button" onClick={() => updateBlock(blk.id, { rows: blk.rows.filter((_, i) => i !== rIdx) })} className="col-span-1 flex items-center justify-center opacity-50 hover:opacity-100 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => updateBlock(blk.id, { rows: [...(blk.rows || []), { k: '새 항목', v: '' }] })} className={`h-6.5 px-2.5 rounded-lg border text-[10px] font-bold cursor-pointer ${ui.btn}`}>+ 행 추가</button>
                    </div>
                  )}

                  {blk.type === 'cta_footer' && (
                    <div className="space-y-1.5">
                      <input type="text" disabled={isLockedItem} value={blk.title || ''} onChange={(e) => updateBlock(blk.id, { title: e.target.value })} className={`w-full h-7.5 px-2.5 rounded-lg border text-[11.5px] font-bold outline-none disabled:opacity-60 ${ui.input}`} />
                      <textarea rows={3} disabled={isLockedItem} value={(blk.lines || []).join('\n')} onChange={(e) => updateBlock(blk.id, { lines: e.target.value.split('\n') })} className={`w-full p-2 rounded-lg border text-[11px] leading-relaxed outline-none disabled:opacity-60 ${ui.input}`} />
                    </div>
                  )}

                  {blk.type === 'hashtags' && (
                    <textarea rows={2} disabled={isLockedItem} value={blk.tags || ''} onChange={(e) => updateBlock(blk.id, { tags: e.target.value })} className={`w-full p-2 rounded-lg border text-[11.5px] font-semibold outline-none disabled:opacity-60 ${ui.input}`} />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 우측 6칸: 실시간 네이버 블로그 스마트에디터 ONE 미리보기 */}
        <section className={`lg:col-span-6 flex flex-col overflow-hidden ${mobileView === 'edit' ? 'hidden lg:flex' : 'flex'} ${isDark ? 'bg-[#101216]' : 'bg-[#F1F3F6]'}`}>
          <div className={`shrink-0 px-4 py-2 border-b flex items-center justify-between text-[11px] ${ui.card}`}>
            <span className="font-bold inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-[#C47B6A]" /> 네이버 블로그 스마트에디터 ONE 실시간 미리보기</span>
            <span className={ui.muted}>복사 후 블로그에 Ctrl+V 하면 아래 서식 그대로 붙습니다</span>
          </div>
          <div style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 pb-24 lg:pb-6 sm:p-6">
            <div className="max-w-[740px] mx-auto bg-white rounded-2xl shadow-sm border border-[#E5E7EB] p-5 sm:p-8 text-[#2C2623]">
              <div dangerouslySetInnerHTML={{ __html: richHtml }} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
