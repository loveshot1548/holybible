// src/components/BlossomOneDayPTStudio.js
// 블라썸토퍼 아틀리에 — 스타일리쉬 원데이 클래스 · 출강 홍보 PT 자료 스튜디오 Pro v3.0
// - 표지 · 커리큘럼/안내 · 단계별 도안/실사 실습(인라인 즉시편집 · 4색 판서 · 레이저 포인터 · 진행 체크) · 엔딩/리뷰 이벤트 풀 슬라이드 덱
// - 4종 프로 발표 테마 · 전체화면 발표 · A4 가로 PT 제안서 PDF 출력 · 9:16 릴스 영상 저장 · 인스타/블로그 1클릭 연동
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Film,
  Highlighter,
  Home,
  ImagePlus,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  PenTool,
  Printer,
  Sparkles,
  Upload,
  Video
} from 'lucide-react';
import { BlossomBlueprintCanvas, buildIllustratorSvgString } from './BlossomCraftEngine';

const PROMO_BRIDGE_KEY = 'blossom_promo_bridge_v1';

const PT_THEMES = [
  {
    id: 'atelier_cream',
    name: '에디토리얼 크림',
    bg: 'bg-[#F6F2EB] text-[#1C1917]',
    card: 'bg-white border-[#E4DDD3]',
    sub: 'bg-[#FAF7F2] border-[#EAE3D8]',
    accent: '#C47B6A',
    accentBg: 'bg-[#C47B6A] text-white',
    muted: 'text-stone-500',
    dark: false
  },
  {
    id: 'dark_cinema',
    name: '다크 갤러리',
    bg: 'bg-[#111318] text-[#F5F2EB]',
    card: 'bg-[#191D24] border-white/10',
    sub: 'bg-[#13161C] border-white/10',
    accent: '#D4AF37',
    accentBg: 'bg-[#D4AF37] text-slate-950',
    muted: 'text-slate-400',
    dark: true
  },
  {
    id: 'botanical_sage',
    name: '모던 세이지',
    bg: 'bg-[#EEF3EF] text-[#15221E]',
    card: 'bg-white border-[#D6E3DA]',
    sub: 'bg-[#F5F9F6] border-[#DCE8DF]',
    accent: '#0F766E',
    accentBg: 'bg-[#0F766E] text-white',
    muted: 'text-emerald-900/60',
    dark: false
  },
  {
    id: 'clean_classroom',
    name: '강의실 고대비',
    bg: 'bg-white text-[#0F172A]',
    card: 'bg-slate-50 border-slate-200',
    sub: 'bg-white border-slate-200',
    accent: '#0F172A',
    accentBg: 'bg-[#0F172A] text-white',
    muted: 'text-slate-500',
    dark: false
  }
];

const PEN_COLORS = [
  { id: 'rose', hex: '#E11D48', label: '로즈' },
  { id: 'amber', hex: '#F59E0B', label: '형광 옐로우' },
  { id: 'teal', hex: '#0F766E', label: '딥틸' },
  { id: 'blue', hex: '#2563EB', label: '블루' }
];

const CRAFT_PT_PACKS = {
  topper: {
    subtitle: '한 층 한 층 색지를 쌓아 완성하는 프리미엄 페이퍼 아트 원데이 클래스',
    duration: '총 90분 ~ 120분',
    level: '입문 · 초보자 환영',
    capacity: '1:1 ~ 최대 4인 (단체 출강 가능)',
    tuition: '원데이 45,000원 (재료·포장 포함)',
    curriculum: [
      { t: '01 · 컬러 & 소재 셀렉', d: '흑지 350g 베이스와 머메이드·글리터·미러호일 배색 조합 선택 (15분)' },
      { t: '02 · 정밀 칼선 컷팅', d: '실루엣 커팅 및 칼선 분리, 잔여 파츠 핀셋 정리 (25분)' },
      { t: '03 · 2.5D 입체 적층', d: '목공풀·양면테이프·1.5~3mm 폼테이프로 층별 입체 조립 (45분)' },
      { t: '04 · 막대 고정 & 포토존', d: '무게중심 정렬 후 아크릴 막대·뒷면 마감지 부착 및 선물 포장 (15분)' }
    ],
    defaultStepGuide: {
      materials: '흑지 350g · 머메이드 210g · 글리터 색지 · 폼테이프 1.5mm · 목공풀 · 핀셋',
      description: '1. 작업대 중앙에 350g 검은색 뒷대를 놓고 모든 파츠의 외곽 기준을 맞춥니다.\n2. 바탕 색지를 사방 테두리가 고르게 보이도록 양면테이프로 먼저 밀착합니다.\n3. 메인 문구와 포인트 글리터 파츠는 1.5mm 폼테이프로 입체감을 살려 부착합니다.',
      tip: '자음·모음이 떨어진 문구는 전사지나 마스킹 테이프로 간격을 고정한 채 옮기면 1초 만에 수평이 맞습니다.',
      caution: '목공풀은 면봉이나 이쑤시개로 소량만 발라야 종이 울음과 번짐 없이 깔끔하게 마감됩니다.'
    },
    careTips: [
      '습기가 적은 서늘한 곳에 보관하면 1년 이상 변형 없이 재사용할 수 있습니다.',
      '케이크에 꽂기 전 아크릴 막대 아랫부분을 알코올 스왑이나 랩으로 감싸면 더욱 위생적입니다.',
      '강한 직사광선을 피하면 글리터와 호일 광택이 오래 유지됩니다.'
    ]
  },
  glass_art: {
    subtitle: '불 없이 안전하게, 햇살을 머금는 스테인드글라스 선캐처·트레이 원데이',
    duration: '총 120분',
    level: '입문 · 똥손 대환영',
    capacity: '1:1 ~ 최대 4인 (출강 가능)',
    tuition: '원데이 45,000원~ (부자재·포장 포함)',
    curriculum: [
      { t: '01 · 도안 고정 & 탈지', d: '아크릴/유리판 알코올 탈지 후 뒷면에 실측 도안 고정 (15분)' },
      { t: '02 · 컬러 필름 재단', d: '납선 중심선까지 +1.5mm 여유 있게 필름 재단 및 기포 밀착 (40분)' },
      { t: '03 · 납선 순서 시공', d: '안쪽 짧은 곡선부터 외곽 순서로 납선 부착 & 45° 교차 마감 (45분)' },
      { t: '04 · 본폴더 압착 & 완성', d: '본폴더 마감 압착, O링·체인 체결 및 자연광 포토존 촬영 (20분)' }
    ],
    defaultStepGuide: {
      materials: '투명 아크릴/유리판 · 컬러 필름지 · 3mm 골드/실버 납선 · 헤라 · 본폴더',
      description: '1. 보호필름을 떼어낸 판을 알코올 스왑으로 닦아 유분과 먼지를 완전히 제거합니다.\n2. 컬러 필름을 도안 선보다 1~2mm 크게 재단해 헤라로 중앙에서 바깥으로 밀며 기포 없이 붙입니다.\n3. 번호 순서대로 앞면에 납선 테이프를 붙이고, 시작점과 끝점을 다음 선으로 덮어 깔끔하게 마감합니다.',
      tip: '손톱으로 누르면 납선에 자국이 남으므로 반드시 손가락 안쪽 살과 본폴더 끝부분으로 부드럽게 문질러 주세요.',
      caution: '필름지 재단 시 납선 폭(3mm) 안쪽으로 너무 짧게 자르면 햇빛이 새는 빛샘이 생길 수 있습니다.'
    },
    careTips: [
      '부드러운 극세사 천으로 가볍게 닦아주세요 (거친 수세미·알코올 과다 사용 주의).',
      '창가 자연광이 드는 곳에 걸면 시간에 따라 변하는 영롱한 빛 그림자를 감상할 수 있습니다.',
      '고온(60°C 이상)의 직열 기구 가까이 두지 마세요.'
    ]
  },
  jesmonite: {
    subtitle: '친환경 수성 레진 AC100으로 완성하는 감성 테라조 트레이·오브제 클래스',
    duration: '총 90분',
    level: '입문 · 커플/기업 출강 인기',
    capacity: '1:1 ~ 최대 6인 (출강 가능)',
    tuition: '원데이 45,000원 (실러 마감·포장 포함)',
    curriculum: [
      { t: '01 · 2.5:1 정밀 계량', d: 'AC100 베이스 파우더와 리퀴드 2.5:1 계량 및 컬러 조색 (15분)' },
      { t: '02 · 테라조 칩 배합', d: '기포를 최소화하며 테라조 칩 믹싱 후 실리콘 몰드 주입·탈기 (15분)' },
      { t: '03 · 발열 경화 & 탈형', d: '상온 30분 발열 경화 대기(티타임) 후 몰드 조심스레 탈형 (30분)' },
      { t: '04 · 습식 샌딩 & 실러', d: '#120~#1200 습식 연마로 칩 단면 살리기 + 발수 실러 2회 마감 (30분)' }
    ],
    defaultStepGuide: {
      materials: '제스모나이트 AC100 (파우더·리퀴드) · 피그먼트 · 테라조 칩 · 실리콘 몰드 · 사포 · 실러',
      description: '1. 파우더와 액체를 2.5:1 비율로 정확히 계량해 덩어리 없이 천천히 교반합니다.\n2. 몰드에 얇게 흘려 부은 뒤 바닥을 2분간 톡톡 쳐 내부 기포를 제거합니다.\n3. 30분 경화 후 탈형하여 습식 샌딩으로 숨은 테라조 칩 패턴을 선명하게 드러냅니다.',
      tip: '피그먼트는 전체 중량의 2% 이하로 넣어야 단단하게 경화되며 파스텔 톤이 가장 고급스럽게 나옵니다.',
      caution: '가사시간(약 8분)이 지나면 점도가 급격히 올라가므로 조색 후 지체 없이 몰드에 부어주세요.'
    },
    careTips: [
      '생활 방수 실러가 도포되어 있으나, 물이 오래 고여 있지 않게 마른 천으로 닦아주세요.',
      '실러 완전 양생(24시간) 이후부터 화장품·캔들 트레이로 사용하시면 오염에 강합니다.'
    ]
  },
  foaming_ceramic: {
    subtitle: '가마 없이 완성하는 몽글몽글 도자기 질감, 발포세라믹 오브제 원데이',
    duration: '총 90분',
    level: '입문 · 키즈/커플 추천',
    capacity: '1:1 ~ 최대 6인',
    tuition: '원데이 40,000원 (방수 코팅·포장 포함)',
    curriculum: [
      { t: '01 · 세라믹 파우더 계량', d: '전용 세라믹 파우더와 발포액 비율 계량 및 조색 (15분)' },
      { t: '02 · 발포 교반 & 주입', d: '기공 밀도 조절 후 몰드 높이 75%까지만 주입 (15분)' },
      { t: '03 · 발포 팽창 & 경화', d: '자연 발포 팽창 관찰 및 상온 단단한 경화 후 탈형 (35분)' },
      { t: '04 · 엣지 정리 & 코팅', d: '바닥 수평 다듬기, 매트 방수 실러 코팅 및 완성 촬영 (25분)' }
    ],
    defaultStepGuide: {
      materials: '발포세라믹 파우더 · 전용 발포경화액 · 피그먼트 · 실리콘 몰드 · 고운 사포 · 매트 실러',
      description: '1. 세라믹 파우더와 발포액을 정밀 계량해 균일한 질감이 될 때까지 교반합니다.\n2. 발포 팽창률을 감안해 몰드의 75~80%만 채워 넘침을 방지합니다.\n3. 상온 경화 후 조심스럽게 탈형하고 바닥 수평과 모서리를 부드럽게 정리합니다.',
      tip: '발포가 시작되면 몰드를 흔들지 말고 그대로 두어야 몽글몽글한 천연 세라믹 기공이 예쁘게 형성됩니다.',
      caution: '도자기 특유의 경량 소재이므로 낙하 충격에 주의하고 방수 실러로 2회 마감해 주세요.'
    },
    careTips: [
      '가벼운 먼지는 부드러운 브러시나 마른 천으로 털어내 주세요.',
      '향수·디퓨저 스톤 또는 액세서리 오브제로 활용하기 좋습니다.'
    ]
  },
  shrinkles: {
    subtitle: '직접 채색하고 160°C 오븐에 구워 45%로 줄어드는 마법의 슈링클스 악세사리',
    duration: '총 75분 ~ 90분',
    level: '전 연령 · 키즈/학교 출강 인기',
    capacity: '1:1 ~ 단체 출강 가능',
    tuition: '원데이 25,000원~ (UV레진·부자재 포함)',
    curriculum: [
      { t: '01 · 1:1 도안 트레이싱', d: '수축률(45%) 계산된 도안을 슈링클스 시트에 옮겨 그리기 (15분)' },
      { t: '02 · 채색 & 검정 테두리', d: '밝은 바탕색부터 색칠 후 ★맨 마지막에 검은색 유성펜으로 테두리 마감 (25분)' },
      { t: '03 · 6mm 펀칭 & 열수축', d: '구멍 타공 후 160°C 오븐에서 45% 크기 · 7배 두께로 마법 수축 (15분)' },
      { t: '04 · UV 레진 & 악세사리', d: '유리광택 UV 레진 돔 코팅 후 키링/지비츠/헤어핀 완성 (25분)' }
    ],
    defaultStepGuide: {
      materials: '슈링클스 시트지 · 색연필/아크릴마카 · 검정 유성펜 · 6mm 펀치 · 히팅건/오븐 · UV레진 · 키링 부자재',
      description: '1. 거친 사포면에 밝은 색부터 결을 살려 연하게 색칠합니다 (구우면 발색이 2배 진해집니다).\n2. 모든 색칠이 끝난 맨 마지막에 검은색 유성펜으로 테두리를 선명하게 따서 번짐을 방지합니다.\n3. 6mm 펀치로 구멍을 뚫고 160°C 오븐에 구워 수축시킨 뒤 UV 레진과 키링을 결합합니다.',
      tip: '오븐에서 처음엔 종이처럼 말렸다가 다시 쫙 펴집니다! 완전히 평평해질 때 꺼내 아크릴 판으로 5초 눌러주세요.',
      caution: '굽기 직후 매우 뜨거우므로 핀셋으로 꺼내고, 반드시 굽기 전에 펀치 구멍을 먼저 뚫어야 합니다.'
    },
    careTips: [
      'UV 레진 코팅으로 생활 방수와 스크래치 방지가 되어 가방·에어팟 키링으로 오래 사용할 수 있습니다.',
      '고온의 차량 대시보드 등 직사광선 고열 환경만 피해 보관해 주세요.'
    ]
  }
};

function detectPtCraftKey(categoryId = '', categoryLabel = '') {
  const s = `${categoryId} ${categoryLabel}`.toLowerCase();
  if (s.includes('glass') || s.includes('글라스')) return 'glass_art';
  if (s.includes('jesmo') || s.includes('제스모')) return 'jesmonite';
  if (s.includes('foam') || s.includes('발포')) return 'foaming_ceramic';
  if (s.includes('shrink') || s.includes('슈링')) return 'shrinkles';
  return 'topper';
}

export default function BlossomOneDayPTStudio({
  activeProject,
  steps = [],
  safeStepIdx = 0,
  setActiveStepIdx,
  activeStep,
  workflow,
  viewMode = '2d',
  setViewMode,
  renderStyle,
  showPartNumbers,
  showDimensions,
  visibleLineRoles,
  customTextures,
  explodePct,
  boardW,
  boardH,
  animTriggerKey,
  setAnimTriggerKey,
  logoDataUrl,
  orbitTilt,
  orbitYaw,
  setOrbitTilt,
  setOrbitYaw,
  isDark = false,
  craftMeta,
  studioProfile,
  catMeta,
  activeCategory,
  hasStepVideo,
  stepLocalVideoSrc,
  stepYoutubeEmbed,
  stepDirectMp4,
  stepVideoInputRef,
  classTimerSec,
  setClassTimerSec,
  classTimerRunning,
  setClassTimerRunning,
  isAutoPlaying,
  setIsAutoPlaying,
  startAssemblyPlayback,
  onExportAssemblyVideo,
  onUpdateStep,
  onGoHome,
  onOpenSocial,
  onOpenBlog,
  onOpenStudioGuide,
  onNotify
}) {
  const deckRootRef = useRef(null);
  const coverPhotoInputRef = useRef(null);
  const stepPhotoInputRef = useRef(null);

  const craftKey = useMemo(() => detectPtCraftKey(activeCategory, catMeta?.label), [activeCategory, catMeta?.label]);
  const ptPack = CRAFT_PT_PACKS[craftKey] || CRAFT_PT_PACKS.topper;

  // 발표 테마 · 슬라이드 종류('cover' | 'overview' | 'step' | 'closing') · 시네마 비디오 토글
  const [themeId, setThemeId] = useState(isDark ? 'dark_cinema' : 'atelier_cream');
  const [slideKind, setSlideKind] = useState('step'); // 진입 시 바로 작업 도안 슬라이드 + 좌측 덱으로 표지/안내/엔딩 1클릭!
  const [presentPlayMode, setPresentPlayMode] = useState('pt'); // 'pt' | 'video'
  const [inlineEdit, setInlineEdit] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 표지/안내/엔딩 편집 가능 메타
  const [deckMeta, setDeckMeta] = useState(() => ({
    title: activeProject?.title && !activeProject.title.startsWith('새 ') ? activeProject.title : `${catMeta?.label || '공방'} 감성 원데이 클래스`,
    subtitle: ptPack.subtitle,
    duration: ptPack.duration,
    level: ptPack.level,
    capacity: ptPack.capacity,
    tuition: ptPack.tuition,
    location: '김포한강신도시 블라썸토퍼 아틀리에',
    handle: '@blossom_topper_',
    reviewBenefit: '인스타 스토리 태그 · 네이버 영수증 리뷰 작성 시 미니 굿즈 증정!',
    coverPhotoUrl: '',
    curriculum: ptPack.curriculum,
    careTips: ptPack.careTips
  }));

  // 단계별 실사 과정 사진 & 현장 완료 체크 & 강사 꿀팁(로컬 오버레이)
  const [stepRealPhotos, setStepRealPhotos] = useState({});
  const [checkedBullets, setCheckedBullets] = useState({});

  // 4색 형광펜 판서 + 레이저 포인터
  const [penMode, setPenMode] = useState('off'); // 'off' | 'pen' | 'laser'
  const [penColor, setPenColor] = useState(PEN_COLORS[0].hex);
  const [strokes, setStrokes] = useState([]); // [{ color, pts: [{x,y}] }]
  const [laserPos, setLaserPos] = useState(null);
  const drawingRef = useRef(false);

  const theme = useMemo(() => PT_THEMES.find((t) => t.id === themeId) || PT_THEMES[0], [themeId]);
  const notify = useCallback((m) => { if (typeof onNotify === 'function') onNotify(m); }, [onNotify]);

  // 전체 슬라이드 목록 통합 (표지 -> 커리큘럼 -> STEP 01..N -> 엔딩)
  const allSlides = useMemo(() => [
    { key: 'cover', kind: 'cover', tag: 'COVER', label: '클래스 표지' },
    { key: 'overview', kind: 'overview', tag: 'INFO', label: '커리큘럼 · 안내' },
    ...steps.map((st, idx) => ({
      key: `step_${st.id}`,
      kind: 'step',
      stepIdx: idx,
      tag: `S${String(idx + 1).padStart(2, '0')}`,
      label: st.title || `단계 ${idx + 1}`
    })),
    { key: 'closing', kind: 'closing', tag: 'END', label: '관리법 · 리뷰 이벤트' }
  ], [steps]);

  const currentSlideIdx = useMemo(() => {
    if (slideKind === 'cover') return 0;
    if (slideKind === 'overview') return 1;
    if (slideKind === 'closing') return allSlides.length - 1;
    return 2 + safeStepIdx;
  }, [slideKind, safeStepIdx, allSlides.length]);

  const goToSlide = useCallback((idx) => {
    const clamped = Math.max(0, Math.min(allSlides.length - 1, idx));
    const target = allSlides[clamped];
    if (!target) return;
    setIsAutoPlaying?.(false);
    setSlideKind(target.kind);
    if (target.kind === 'step' && typeof target.stepIdx === 'number') {
      setActiveStepIdx?.(target.stepIdx);
      setAnimTriggerKey?.((k) => k + 1);
    }
  }, [allSlides, setIsAutoPlaying, setActiveStepIdx, setAnimTriggerKey]);

  // 전체화면 감지
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      deckRootRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // ★ 1클릭 원데이 PT 고밀도 자동 채움 (비어있는 단계 설명·준비물·팁을 해당 공예에 맞춰 즉시 완성!)
  const handleAutoFillPTContent = () => {
    const g = ptPack.defaultStepGuide;
    onUpdateStep?.({
      materials: activeStep?.materials || g.materials,
      description: g.description,
      connectionNote: `💡 강사 꿀팁: ${g.tip}\n⚠️ 주의사항: ${g.caution}`
    }, false);
    setDeckMeta((prev) => ({
      ...prev,
      subtitle: ptPack.subtitle,
      duration: ptPack.duration,
      level: ptPack.level,
      capacity: ptPack.capacity,
      tuition: ptPack.tuition,
      curriculum: ptPack.curriculum,
      careTips: ptPack.careTips
    }));
    notify(`✨ [${catMeta?.label || '공방'}] 원데이 클래스 고밀도 PT 내용과 꿀팁이 자동 완성되었습니다!`);
  };

  // ★ PT 자료 -> 4K 인스타/릴스 홍보물 스튜디오 1클릭 연동!
  const handlePushToSocial = () => {
    const imgs = [deckMeta.coverPhotoUrl, ...Object.values(stepRealPhotos)].filter(Boolean);
    const payload = {
      ts: Date.now(),
      categoryId: craftKey,
      headline: deckMeta.title,
      subline: deckMeta.subtitle,
      price: deckMeta.tuition,
      schedule: `${deckMeta.duration} · ${deckMeta.capacity}`,
      images: imgs.slice(0, 5)
    };
    try { localStorage.setItem(PROMO_BRIDGE_KEY, JSON.stringify(payload)); } catch (_) {}
    notify('✨ 원데이 PT 제목·일정·사진이 4K 인스타 홍보물 스튜디오로 연동되었습니다!');
    onOpenSocial?.();
  };

  // ★ 실제 벡터 조립도 SVG를 PNG DataURL로 변환 (조립도 + 상세 해설 출력물 100% 선명!)
  const renderStepSvgToDataUrl = (stepIndex) => {
    try {
      if (!activeProject) return '';
      const svgStr = buildIllustratorSvgString(activeProject, stepIndex, showPartNumbers, { visibleLineRoles });
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
    } catch (_) {
      return '';
    }
  };

  // ★ 3종 정밀 출력물 엔진: 'workbook' (A4 세로 수강생 조립해설 워크북) | 'pt_land' (A4 가로 출강 PT 제안서) | 'scale_1to1' (1:1 실측 도안+해설)
  const handlePrintPTDeckPdf = (printKind = 'workbook') => {
    const curHtml = deckMeta.curriculum.map((c) => `<div class="cur-card"><b>${c.t}</b><p>${c.d}</p></div>`).join('');

    const stepBlocksHtml = steps.map((st, idx) => {
      const visualSrc = stepRealPhotos[st.id] || renderStepSvgToDataUrl(idx);
      const descLines = (st.description || ptPack.defaultStepGuide.description).split('\n').filter(Boolean);
      const checkHtml = descLines.map((ln, li) => `<div class="chk-row"><span class="box">□</span><span><b>${li + 1}.</b> ${ln.replace(/^\d+\.\s*/, '')}</span></div>`).join('');
      const noteHtml = (st.connectionNote || `💡 강사 꿀팁: ${ptPack.defaultStepGuide.tip}\n⚠️ 자주 하는 실수 & 복구법: ${ptPack.defaultStepGuide.caution}`).replace(/\n/g, '<br/>');

      if (printKind === 'workbook') {
        return `
          <div class="wb-card">
            <div class="wb-hd">
              <span class="pill">STEP ${String(idx + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}</span>
              <h3>${st.title || `단계 ${idx + 1}`}</h3>
              <span class="dur">${st.duration || '15분'}</span>
            </div>
            <div class="wb-visual">${visualSrc ? `<img src="${visualSrc}" />` : `<div class="placeholder">도안 STEP ${idx + 1}</div>`}</div>
            <div class="wb-meta"><b>준비 소재 · 결합 포인트:</b> ${st.materials || ptPack.defaultStepGuide.materials}</div>
            <div class="wb-desc">${checkHtml}</div>
            <div class="tip">${noteHtml}</div>
          </div>`;
      }

      return `
        <div class="slide">
          <div class="hd"><span>BLOSSOM ATELIER · ONE-DAY CLASS PT</span><span>STEP ${String(idx + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}</span></div>
          <div class="step-grid">
            <div class="step-visual">${visualSrc ? `<img src="${visualSrc}" />` : `<div class="placeholder">도안 STEP ${idx + 1}<br/>${boardW}×${boardH}mm</div>`}</div>
            <div class="step-info">
              <div class="pill">STEP ${String(idx + 1).padStart(2, '0')} · ${st.duration || '15분'}</div>
              <h2>${st.title || `단계 ${idx + 1}`}</h2>
              <div class="mat">준비 소재: ${st.materials || ptPack.defaultStepGuide.materials}</div>
              <div class="desc">${checkHtml}</div>
              <div class="tip">${noteHtml}</div>
            </div>
          </div>
          <div class="ft"><span>${deckMeta.location}</span><span>${deckMeta.handle}</span></div>
        </div>`;
    }).join('');

    const isWorkbook = printKind === 'workbook';
    const is1to1 = printKind === 'scale_1to1';
    const fullSvgUrl = renderStepSvgToDataUrl(Math.max(0, steps.length - 1));

    const win = window.open('', '_blank', 'width=1100,height=860');
    if (!win) return notify('팝업 차단을 해제해 주세요.');

    if (is1to1) {
      win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${deckMeta.title} — 1:1 실측 도안 & 조립해설</title>
        <style>
          @page { size: A4 portrait; margin: 0; }
          body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#e7e5e4; color:#1c1917; }
          .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
          .bar button { padding:8px 16px; border:0; border-radius:8px; background:#0f766e; color:#fff; font-weight:900; cursor:pointer; }
          .sheet { width:210mm; min-height:297mm; margin:10px auto; padding:12mm; background:#fff; box-sizing:border-box; page-break-after:always; }
          .hd { display:flex; justify-content:space-between; border-bottom:2px solid ${theme.accent}; padding-bottom:5px; margin-bottom:8mm; font-size:11.5px; }
          .exact-wrap { display:flex; align-items:center; justify-content:center; padding:8mm; border:1px dashed #cbd5e1; border-radius:10px; }
          .exact-box { width:${boardW}mm; height:${boardH}mm; display:flex; align-items:center; justify-content:center; }
          .exact-box img { width:100%; height:100%; object-fit:contain; }
          .wb-card { border:1px solid #e2e8f0; border-radius:10px; padding:10px; margin-bottom:5mm; break-inside:avoid; }
          .wb-hd { display:flex; align-items:center; gap:8px; margin-bottom:6px; }
          .wb-hd h3 { margin:0; font-size:13px; }
          .pill { background:${theme.accent}; color:#fff; padding:2px 8px; border-radius:99px; font-size:9.5px; font-weight:900; }
          .dur { margin-left:auto; font-size:10px; color:#64748b; }
          .wb-meta { font-size:10.5px; color:#57534e; margin-bottom:5px; }
          .chk-row { display:flex; gap:6px; font-size:11px; line-height:1.55; margin:2px 0; }
          .tip { margin-top:6px; padding:7px 10px; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; font-size:10.5px; color:#92400e; }
          @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
        </style></head><body>
        <div class="bar"><span>배율 100% (실제 크기)로 인쇄하세요 — ${boardW}×${boardH}mm 실측 도안 + 조립해설</span><button onclick="window.print()">1:1 실측 PDF 저장 / 인쇄</button></div>
        <div class="sheet">
          <div class="hd"><b>${deckMeta.title} — 1P 1:1 실측 도안 (${boardW}×${boardH}mm)</b><span>${deckMeta.handle}</span></div>
          <div class="exact-wrap"><div class="exact-box"><img src="${fullSvgUrl}" /></div></div>
          <div style="margin-top:8mm;font-size:11px;color:#57534e;text-align:center;">※ 위 도안은 인쇄 배율 100% 기준 정확히 <b>${boardW}mm × ${boardH}mm</b> 실측입니다.</div>
        </div>
        <div class="sheet">
          <div class="hd"><b>${deckMeta.title} — 2P 단계별 조립 해설 &amp; 체크리스트</b><span>${deckMeta.location}</span></div>
          ${steps.map((st, idx) => {
            const descLines = (st.description || ptPack.defaultStepGuide.description).split('\n').filter(Boolean);
            return `<div class="wb-card"><div class="wb-hd"><span class="pill">STEP ${String(idx + 1).padStart(2, '0')}</span><h3>${st.title}</h3><span class="dur">${st.duration || '15분'}</span></div><div class="wb-meta"><b>소재:</b> ${st.materials || ptPack.defaultStepGuide.materials}</div>${descLines.map((ln, li) => `<div class="chk-row"><span>□</span><span><b>${li + 1}.</b> ${ln.replace(/^\d+\.\s*/, '')}</span></div>`).join('')}<div class="tip">${(st.connectionNote || `💡 ${ptPack.defaultStepGuide.tip}`).replace(/\n/g, '<br/>')}</div></div>`;
          }).join('')}
        </div></body></html>`);
      win.document.close();
      return;
    }

    if (isWorkbook) {
      win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${deckMeta.title} — 수강생 조립해설 워크북</title>
        <style>
          @page { size: A4 portrait; margin: 10mm; }
          body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#e7e5e4; color:#1c1917; }
          .bar { padding:10px 16px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
          .bar button { padding:8px 16px; border:0; border-radius:8px; background:#c47b6a; color:#fff; font-weight:900; cursor:pointer; }
          .sheet { width:210mm; min-height:297mm; margin:10px auto; padding:11mm; background:#fff; box-sizing:border-box; }
          .hd { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid ${theme.accent}; padding-bottom:6px; margin-bottom:6mm; }
          .wb-card { border:1px solid #e2e8f0; border-radius:12px; padding:10px 12px; margin-bottom:6mm; break-inside:avoid; background:#fafaf9; }
          .wb-hd { display:flex; align-items:center; gap:8px; margin-bottom:6px; }
          .wb-hd h3 { margin:0; font-size:14px; font-weight:900; }
          .pill { background:${theme.accent}; color:#fff; padding:2px 9px; border-radius:99px; font-size:10px; font-weight:900; font-family:monospace; }
          .dur { margin-left:auto; font-size:10.5px; color:#64748b; font-weight:700; }
          .wb-visual { height:56mm; background:#fff; border:1px solid #e2e8f0; border-radius:10px; display:flex; align-items:center; justify-content:center; overflow:hidden; margin-bottom:6px; }
          .wb-visual img { max-width:96%; max-height:94%; object-fit:contain; }
          .wb-meta { font-size:10.5px; color:#57534e; margin-bottom:6px; }
          .wb-desc { background:#fff; border:1px solid #ece7df; border-radius:8px; padding:7px 10px; }
          .chk-row { display:flex; gap:6px; font-size:11.5px; line-height:1.6; margin:2px 0; }
          .box { font-weight:900; color:${theme.accent}; }
          .tip { margin-top:6px; padding:7px 10px; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; font-size:10.5px; color:#92400e; line-height:1.5; }
          @media print { body{background:#fff;} .bar{display:none;} .sheet{margin:0;} }
        </style></head><body>
        <div class="bar"><span>수강생용 A4 조립도 &amp; 상세 해설 워크북 (${deckMeta.title})</span><button onclick="window.print()">워크북 PDF 저장 / 인쇄</button></div>
        <div class="sheet">
          <div class="hd">
            <div><div style="font-size:9.5px;color:${theme.accent};font-weight:900;letter-spacing:1px;">BLOSSOM ATELIER · STUDENT WORKBOOK</div><div style="font-size:18px;font-weight:900;">${deckMeta.title}</div></div>
            <div style="font-size:10.5px;color:#57534e;">${deckMeta.duration} · ${deckMeta.handle}</div>
          </div>
          ${stepBlocksHtml}
          <div style="margin-top:6mm;padding:10px 14px;border-radius:10px;border:1px dashed #cbd5e1;font-size:10.5px;color:#475569;">
            <b>✨ 완성품 보관법 &amp; 리뷰 이벤트:</b> ${deckMeta.careTips.join(' / ')} · <b>${deckMeta.reviewBenefit}</b>
          </div>
        </div></body></html>`);
      win.document.close();
      return;
    }

    win.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${deckMeta.title} — 원데이 PT 자료</title>
      <style>
        @page { size: A4 landscape; margin: 0; }
        body { margin:0; font-family:'Pretendard','Malgun Gothic',sans-serif; background:#e7e5e4; color:#1c1917; }
        .bar { padding:10px 18px; background:#0f172a; color:#fff; display:flex; justify-content:space-between; align-items:center; }
        .bar button { padding:8px 18px; border:0; border-radius:8px; background:#c47b6a; color:#fff; font-weight:900; cursor:pointer; }
        .slide { width:297mm; height:210mm; margin:10px auto; padding:14mm 18mm; background:#faf7f2; box-sizing:border-box; page-break-after:always; display:flex; flex-direction:column; justify-content:space-between; }
        .hd { display:flex; justify-content:space-between; font-size:11px; font-weight:800; color:${theme.accent}; border-bottom:1.5px solid #d6d3cd; padding-bottom:6px; letter-spacing:0.8px; }
        .ft { display:flex; justify-content:space-between; font-size:10.5px; color:#78716c; border-top:1px solid #e7e5e4; padding-top:6px; }
        .cover-body { flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:12px; }
        .cover-body h1 { font-size:38px; font-weight:900; margin:0; }
        .cover-body p { font-size:16px; color:#57534e; margin:0; }
        .meta-row { display:flex; gap:12px; margin-top:14px; }
        .meta-pill { padding:8px 16px; border-radius:99px; background:#fff; border:1px solid #d6d3cd; font-size:12px; font-weight:800; }
        .cur-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10mm; margin:8mm 0; }
        .cur-card { background:#fff; border:1px solid #e7e5e4; border-radius:14px; padding:14px 18px; }
        .cur-card b { font-size:15px; color:${theme.accent}; display:block; margin-bottom:6px; }
        .cur-card p { font-size:13px; color:#44403c; margin:0; line-height:1.6; }
        .step-grid { flex:1; display:grid; grid-template-columns:1.05fr 1fr; gap:12mm; align-items:center; margin:6mm 0; }
        .step-visual { height:138mm; background:#fff; border-radius:16px; border:1px solid #e7e5e4; display:flex; align-items:center; justify-content:center; overflow:hidden; }
        .step-visual img { max-width:96%; max-height:96%; object-fit:contain; }
        .pill { display:inline-block; padding:4px 12px; border-radius:99px; background:${theme.accent}; color:#fff; font-size:11px; font-weight:900; margin-bottom:8px; }
        .step-info h2 { font-size:24px; font-weight:900; margin:0 0 8px 0; }
        .mat { font-size:12px; color:#78716c; font-weight:700; margin-bottom:10px; }
        .chk-row { display:flex; gap:6px; font-size:13.5px; line-height:1.7; margin:4px 0; }
        .box { font-weight:900; color:${theme.accent}; }
        .tip { margin-top:12px; padding:10px 14px; background:#fffbeb; border:1px solid #fde68a; border-radius:10px; font-size:12px; color:#92400e; line-height:1.6; }
        @media print { body{background:#fff;} .bar{display:none;} .slide{margin:0;} }
      </style></head><body>
      <div class="bar"><span>원데이 클래스 · 출강 홍보 PT 제안서 (A4 가로 PDF 저장)</span><button onclick="window.print()">PT 슬라이드 PDF 저장 / 인쇄</button></div>
      <div class="slide">
        <div class="hd"><span>BLOSSOM TOPPER · CRAFT ATELIER</span><span>ONE-DAY CLASS &amp; LECTURE DECK</span></div>
        <div class="cover-body">
          <div class="pill">${catMeta?.label || '공방 클래스'} · ${deckMeta.level}</div>
          <h1>${deckMeta.title}</h1>
          <p>${deckMeta.subtitle}</p>
          <div class="meta-row"><div class="meta-pill">⏱ ${deckMeta.duration}</div><div class="meta-pill">👥 ${deckMeta.capacity}</div><div class="meta-pill">💳 ${deckMeta.tuition}</div></div>
        </div>
        <div class="ft"><span>${deckMeta.location}</span><span>${deckMeta.handle}</span></div>
      </div>
      <div class="slide">
        <div class="hd"><span>CURRICULUM &amp; CLASS GUIDE</span><span>SLIDE 02</span></div>
        <div><h2 style="font-size:26px;font-weight:900;margin:8px 0 4px;">원데이 클래스 진행 커리큘럼</h2><div class="cur-grid">${curHtml}</div></div>
        <div class="ft"><span>${deckMeta.location}</span><span>${deckMeta.handle}</span></div>
      </div>
      ${stepBlocksHtml}
      <div class="slide">
        <div class="hd"><span>CARE GUIDE &amp; REVIEW EVENT</span><span>CLOSING</span></div>
        <div class="cover-body">
          <div class="pill">THANK YOU · ${deckMeta.handle}</div>
          <h1>오늘의 작품이 오래 빛나길 바랍니다</h1>
          <div style="text-align:left;max-width:190mm;background:#fff;padding:16px 22px;border-radius:16px;border:1px solid #e7e5e4;font-size:13.5px;line-height:1.8;">${deckMeta.careTips.map((c) => `<div>✔ ${c}</div>`).join('')}</div>
          <div class="meta-pill" style="background:${theme.accent};color:#fff;border:0;">🎁 ${deckMeta.reviewBenefit}</div>
        </div>
        <div class="ft"><span>${deckMeta.location}</span><span>${deckMeta.handle}</span></div>
      </div></body></html>`);
    win.document.close();
  };

  const timerMin = String(Math.floor(classTimerSec / 60)).padStart(2, '0');
  const timerSec = String(classTimerSec % 60).padStart(2, '0');
  const parsedLines = useMemo(() => {
    const raw = (activeStep?.description || '').trim();
    if (!raw) return [];
    return raw.split('\n').map((s) => s.trim()).filter(Boolean);
  }, [activeStep?.description]);

  return (
    <div ref={deckRootRef} className={`h-full w-full flex flex-col overflow-hidden transition-colors ${theme.bg}`}>
      <input
        ref={coverPhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (!f) return;
          const r = new FileReader();
          r.onload = () => setDeckMeta((p) => ({ ...p, coverPhotoUrl: String(r.result || '') }));
          r.readAsDataURL(f);
        }}
      />
      <input
        ref={stepPhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (!f || !activeStep) return;
          const r = new FileReader();
          r.onload = () => setStepRealPhotos((p) => ({ ...p, [activeStep.id]: String(r.result || '') }));
          r.readAsDataURL(f);
        }}
      />

      {/* 상단 프로 프레젠터 툴바 */}
      <header className={`shrink-0 px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 ${theme.card}`}>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button type="button" onClick={onGoHome} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.sub}`}>
            <Home className="w-3.5 h-3.5" /> 홈
          </button>
          <span className="px-2.5 py-1 rounded-full text-[10.5px] font-black text-white" style={{ backgroundColor: theme.accent }}>{catMeta?.label}</span>
          <span className="text-[13px] font-black truncate max-w-[180px] sm:max-w-[240px]">{deckMeta.title}</span>

          {/* 4종 발표 테마 스위처 */}
          <div className={`hidden xl:flex items-center gap-1 p-0.5 rounded-xl border ${theme.sub}`}>
            {PT_THEMES.map((tm) => (
              <button
                key={tm.id}
                type="button"
                onClick={() => setThemeId(tm.id)}
                className={`h-6 px-2 rounded-lg text-[10px] font-bold cursor-pointer ${themeId === tm.id ? 'bg-slate-900 text-white' : theme.muted}`}
              >
                {tm.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* PT 덱 vs 영상 시네마 */}
          <div className={`p-0.5 rounded-xl border flex items-center gap-0.5 ${theme.sub}`}>
            <button type="button" onClick={() => setPresentPlayMode('pt')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${presentPlayMode === 'pt' ? theme.accentBg : theme.muted}`}>PT 덱</button>
            <button type="button" onClick={() => setPresentPlayMode('video')} className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer ${presentPlayMode === 'video' ? theme.accentBg : theme.muted}`}>영상 시네마</button>
          </div>

          {/* 실습 카운트다운 타이머 (5m/15m/30m 원클릭!) */}
          <div className={`h-8 px-2 rounded-xl border flex items-center gap-1.5 text-[11px] font-mono font-bold ${theme.sub}`}>
            <Clock className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            <span className={classTimerSec <= 60 && classTimerRunning ? 'text-rose-500 animate-pulse' : ''}>{timerMin}:{timerSec}</span>
            <button type="button" onClick={() => setClassTimerRunning((v) => !v)} className="px-1.5 py-0.5 rounded text-white text-[9.5px] font-black cursor-pointer" style={{ backgroundColor: theme.accent }}>{classTimerRunning ? '멈춤' : '시작'}</button>
            {[300, 900, 1800].map((sec) => (
              <button key={sec} type="button" onClick={() => { setClassTimerRunning(false); setClassTimerSec(sec); }} className={`text-[9.5px] hover:underline cursor-pointer ${theme.muted}`}>{sec / 60}m</button>
            ))}
          </div>

          {/* 4색 형광펜 + 레이저 포인터 */}
          <div className={`h-8 px-1.5 rounded-xl border flex items-center gap-1 ${theme.sub}`}>
            <button type="button" onClick={() => setPenMode((m) => (m === 'pen' ? 'off' : 'pen'))} className={`h-6 px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${penMode === 'pen' ? theme.accentBg : ''}`} title="형광펜 판서">
              <Highlighter className="w-3.5 h-3.5" /> 판서
            </button>
            {penMode === 'pen' && PEN_COLORS.map((pc) => (
              <button key={pc.id} type="button" onClick={() => setPenColor(pc.hex)} style={{ backgroundColor: pc.hex }} className={`w-4 h-4 rounded-full cursor-pointer ${penColor === pc.hex ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : ''}`} />
            ))}
            <button type="button" onClick={() => setPenMode((m) => (m === 'laser' ? 'off' : 'laser'))} className={`h-6 px-2 rounded-lg text-[10.5px] font-bold cursor-pointer ${penMode === 'laser' ? 'bg-rose-600 text-white' : theme.muted}`} title="빨간 레이저 포인터">레이저</button>
            {strokes.length > 0 && <button type="button" onClick={() => setStrokes([])} className="text-[10px] text-rose-500 font-bold px-1 cursor-pointer">지움</button>}
          </div>

          <button type="button" onClick={handleAutoFillPTContent} className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-[#0F766E] to-emerald-600 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shadow-xs" title="현재 품목에 맞는 고밀도 원데이 PT 내용·꿀팁·주의사항 자동 채움">
            <Sparkles className="w-3.5 h-3.5" /> PT 자동채움
          </button>
          <button type="button" onClick={() => handlePrintPTDeckPdf('workbook')} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${theme.sub}`} title="조립도 바로 아래 상세 해설이 붙은 A4 세로 수강생 워크북">
            <Printer className="w-3.5 h-3.5 text-[#0F766E]" /> 워크북
          </button>
          <button type="button" onClick={() => handlePrintPTDeckPdf('pt_land')} className={`h-8 px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${theme.sub}`} title="A4 가로 출강·원데이 PT 제안서 PDF">
            <Printer className="w-3.5 h-3.5" /> PT PDF
          </button>
          <button type="button" onClick={() => handlePrintPTDeckPdf('scale_1to1')} className={`hidden sm:inline-flex h-8 px-2.5 rounded-xl border text-[11px] font-extrabold items-center gap-1 cursor-pointer ${theme.sub}`} title="100% 실측 도안 + 단계별 조립 해설 통합지">
            1:1 도안
          </button>
          <button type="button" onClick={onExportAssemblyVideo} className="h-8 px-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer">
            <Film className="w-3.5 h-3.5" /> 릴스 저장
          </button>
          <button type="button" onClick={handlePushToSocial} className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${theme.sub}`}>
            <LayoutTemplate className="w-3.5 h-3.5 text-[#C47B6A]" /> 인스타
          </button>
          {typeof onOpenBlog === 'function' && (
            <button type="button" onClick={onOpenBlog} className={`hidden sm:inline-flex h-8 px-2.5 rounded-xl border text-[11px] font-bold items-center gap-1 cursor-pointer ${theme.sub}`}>
              <BookOpen className="w-3.5 h-3.5 text-[#03C75A]" /> 블로그
            </button>
          )}
          <button type="button" onClick={toggleFullscreen} className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${theme.sub}`} title="전체화면 발표">
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* 메인 콘텐츠 영역 */}
      {presentPlayMode === 'video' ? (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-8 bg-[#09090D] flex flex-col justify-between p-4">
            <div className="flex-1 min-h-0 flex items-center justify-center rounded-2xl overflow-hidden bg-black relative border border-white/10">
              {hasStepVideo ? (
                stepLocalVideoSrc ? <video key={stepLocalVideoSrc} src={stepLocalVideoSrc} controls autoPlay playsInline className="w-full h-full object-contain" />
                : stepYoutubeEmbed ? <iframe src={stepYoutubeEmbed} title="클래스 영상" className="w-full h-full border-0" allowFullScreen />
                : <video key={stepDirectMp4} src={stepDirectMp4} controls autoPlay playsInline className="w-full h-full object-contain" />
              ) : (
                <div className="text-center text-white/80 space-y-3 p-6">
                  <Video className="w-10 h-10 mx-auto text-[#7FA396]" />
                  <div className="text-[15px] font-bold">STEP {String(safeStepIdx + 1).padStart(2, '0')} 제작 영상이 아직 연결되지 않았습니다</div>
                  <p className="text-[12px] text-slate-400">MP4/MOV 실습 영상을 바로 올리거나 PT 덱으로 돌아가세요.</p>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button type="button" onClick={() => stepVideoInputRef?.current?.click()} className="h-9 px-4 rounded-xl bg-[#C47B6A] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"><Upload className="w-4 h-4" /> 지금 제작 영상 올리기</button>
                    <button type="button" onClick={() => setPresentPlayMode('pt')} className="h-9 px-4 rounded-xl bg-white/10 text-white text-[12px] font-bold cursor-pointer">PT 덱 보기</button>
                  </div>
                </div>
              )}
            </div>
            <div className="pt-3 flex items-center justify-between gap-2 text-white">
              <button type="button" disabled={safeStepIdx === 0} onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))} className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer"><ChevronLeft className="w-4 h-4" /> 이전 챕터</button>
              <div className="text-[12.5px] font-bold truncate">STEP {String(safeStepIdx + 1).padStart(2, '0')} · {activeStep?.title}</div>
              <button type="button" disabled={safeStepIdx >= steps.length - 1} onClick={() => setActiveStepIdx((i) => Math.min(steps.length - 1, i + 1))} className="h-9 px-3.5 rounded-xl bg-[#C47B6A] text-white text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer">다음 챕터 <ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
          <div className={`lg:col-span-4 border-l p-4 flex flex-col gap-3 overflow-y-auto ${theme.card}`}>
            <div className="h-[220px] rounded-2xl overflow-hidden border border-black/10 shrink-0 bg-white">
              <BlossomBlueprintCanvas
                steps={steps} activeStepIdx={safeStepIdx} workflow={workflow} viewMode="2d"
                renderStyle={renderStyle} showPartNumbers={showPartNumbers} showDimensions={false}
                visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                boardW={boardW} boardH={boardH} boardBg="#FFFFFF" boardGrid={false}
                readOnly logoDataUrl={logoDataUrl} isDark={theme.dark} craftMeta={craftMeta} studioProfile={studioProfile}
              />
            </div>
            <span className={`text-[10.5px] font-mono font-bold uppercase ${theme.muted}`}>CHAPTERS · 단계별 챕터</span>
            {steps.map((st, idx) => (
              <button key={st.id} type="button" onClick={() => setActiveStepIdx(idx)} className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${idx === safeStepIdx ? 'border-[#C47B6A] bg-[#C47B6A]/10' : theme.sub}`}>
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="font-bold" style={{ color: theme.accent }}>STEP {String(idx + 1).padStart(2, '0')}</span>
                  <span className={theme.muted}>{st.duration || '15분'}</span>
                </div>
                <div className="text-[12.5px] font-bold mt-0.5">{st.title}</div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* 좌측 슬라이드 네비게이터 (표지 → 커리큘럼 → STEP 01..N → 엔딩) */}
          <aside className={`hidden md:flex w-[196px] shrink-0 border-r flex-col overflow-hidden ${theme.card}`}>
            <div className={`px-3 py-2 border-b text-[10.5px] font-mono font-black uppercase flex items-center justify-between ${theme.sub}`}>
              <span>PT SLIDES ({allSlides.length})</span>
              <button type="button" onClick={() => (isAutoPlaying ? setIsAutoPlaying(false) : startAssemblyPlayback?.())} className="px-1.5 py-0.5 rounded text-[9.5px] font-bold text-white cursor-pointer" style={{ backgroundColor: theme.accent }}>
                {isAutoPlaying ? '정지' : '▶ 자동'}
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {allSlides.map((sl, idx) => {
                const isAct = idx === currentSlideIdx;
                return (
                  <button
                    key={sl.key}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer ${isAct ? 'ring-2 shadow-sm' : theme.sub}`}
                    style={isAct ? { borderColor: theme.accent, backgroundColor: `${theme.accent}18` } : undefined}
                  >
                    <div className="flex items-center justify-between text-[9.5px] font-mono font-black">
                      <span style={{ color: theme.accent }}>{sl.tag}</span>
                      <span className={theme.muted}>{String(idx + 1).padStart(2, '0')}</span>
                    </div>
                    <div className="text-[11.5px] font-extrabold truncate mt-0.5">{sl.label}</div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* 중앙 + 우측 슬라이드 본문 */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
            {/* [SLIDE A] 표지 (Cover) */}
            {slideKind === 'cover' && (
              <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center">
                <div className={`w-full max-w-5xl rounded-[32px] border p-8 sm:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${theme.card}`}>
                  <div className="lg:col-span-7 space-y-5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-3 py-1 rounded-full text-[11px] font-mono font-black text-white" style={{ backgroundColor: theme.accent }}>ONE-DAY CLASS &amp; LECTURE DECK</span>
                      <span className={`px-3 py-1 rounded-full border text-[11px] font-bold ${theme.sub}`}>{deckMeta.level}</span>
                    </div>
                    <input
                      type="text"
                      value={deckMeta.title}
                      onChange={(e) => setDeckMeta((p) => ({ ...p, title: e.target.value }))}
                      className="w-full bg-transparent text-[28px] sm:text-[38px] font-black leading-tight outline-none border-b border-transparent focus:border-current"
                    />
                    <textarea
                      rows={2}
                      value={deckMeta.subtitle}
                      onChange={(e) => setDeckMeta((p) => ({ ...p, subtitle: e.target.value }))}
                      className={`w-full bg-transparent text-[15px] leading-relaxed outline-none resize-none ${theme.muted}`}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                      {[
                        { l: '소요 시간', v: deckMeta.duration, k: 'duration' },
                        { l: '수강 인원', v: deckMeta.capacity, k: 'capacity' },
                        { l: '수강 안내', v: deckMeta.tuition, k: 'tuition' }
                      ].map((m) => (
                        <div key={m.k} className={`p-3 rounded-2xl border ${theme.sub}`}>
                          <div className={`text-[10px] font-mono font-bold ${theme.muted}`}>{m.l}</div>
                          <input type="text" value={m.v} onChange={(e) => setDeckMeta((p) => ({ ...p, [m.k]: e.target.value }))} className="w-full bg-transparent text-[12px] font-extrabold mt-0.5 outline-none" />
                        </div>
                      ))}
                    </div>
                    <div className={`pt-2 text-[12px] font-mono font-bold ${theme.muted}`}>{deckMeta.location} · {deckMeta.handle}</div>
                  </div>
                  <div className="lg:col-span-5 flex flex-col gap-2">
                    <div onClick={() => coverPhotoInputRef.current?.click()} className={`aspect-[4/5] rounded-3xl border overflow-hidden flex items-center justify-center cursor-pointer relative group ${theme.sub}`}>
                      {deckMeta.coverPhotoUrl ? (
                        <img src={deckMeta.coverPhotoUrl} alt="표지 작품" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full p-4 bg-white">
                          <BlossomBlueprintCanvas
                            steps={steps} activeStepIdx={steps.length - 1} workflow={workflow} viewMode="2d"
                            renderStyle={renderStyle} showPartNumbers={false} showDimensions={false}
                            visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                            boardW={boardW} boardH={boardH} boardBg="#FFFFFF" boardGrid={false}
                            readOnly logoDataUrl={logoDataUrl} isDark={false} craftMeta={craftMeta}
                          />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[12px] font-black gap-1.5">
                        <ImagePlus className="w-4 h-4" /> 실사 대표 사진으로 교체
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* [SLIDE B] 커리큘럼 · 수강 안내 (Overview) */}
            {slideKind === 'overview' && (
              <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center">
                <div className={`w-full max-w-5xl rounded-[32px] border p-8 sm:p-10 shadow-xl space-y-6 ${theme.card}`}>
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
                    <div>
                      <div className="text-[11px] font-mono font-black uppercase tracking-widest" style={{ color: theme.accent }}>CLASS CURRICULUM · 원데이 진행 순서</div>
                      <h2 className="text-[26px] sm:text-[32px] font-black mt-1">{deckMeta.title}</h2>
                    </div>
                    <span className={`px-3.5 py-1.5 rounded-full border text-[12px] font-extrabold ${theme.sub}`}>{deckMeta.duration} · {deckMeta.tuition}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {deckMeta.curriculum.map((cur, ci) => (
                      <div key={ci} className={`p-5 rounded-2xl border space-y-2 ${theme.sub}`}>
                        <input
                          type="text"
                          value={cur.t}
                          onChange={(e) => setDeckMeta((p) => ({ ...p, curriculum: p.curriculum.map((x, k) => (k === ci ? { ...x, t: e.target.value } : x)) }))}
                          className="w-full bg-transparent text-[16px] font-black outline-none"
                          style={{ color: theme.accent }}
                        />
                        <textarea
                          rows={2}
                          value={cur.d}
                          onChange={(e) => setDeckMeta((p) => ({ ...p, curriculum: p.curriculum.map((x, k) => (k === ci ? { ...x, d: e.target.value } : x)) }))}
                          className={`w-full bg-transparent text-[13.5px] leading-relaxed outline-none resize-none ${theme.muted}`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl text-white flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-bold" style={{ backgroundColor: theme.accent }}>
                    <span>✨ 모든 재료·도구·선물 포장 포함 · 1:1 눈높이 맞춤 지도</span>
                    <span className="font-mono">{deckMeta.location}</span>
                  </div>
                </div>
              </div>
            )}

            {/* [SLIDE C] 단계별 도안 + 고밀도 제작 가이드 (Step Slide) */}
            {slideKind === 'step' && (
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
                {/* 좌측 대형 도안 / 실사 사진 + 4색 판서 & 레이저 오버레이 */}
                <div className="lg:col-span-7 flex flex-col overflow-hidden relative p-3 sm:p-4">
                  <div className={`flex-1 min-h-0 rounded-3xl border overflow-hidden relative shadow-lg ${theme.card}`}>
                    {stepRealPhotos[activeStep?.id] ? (
                      <img src={stepRealPhotos[activeStep.id]} alt={activeStep.title} className="w-full h-full object-contain bg-white" />
                    ) : (
                      <BlossomBlueprintCanvas
                        steps={steps} activeStepIdx={safeStepIdx} workflow={workflow} viewMode={viewMode}
                        renderStyle={renderStyle} showPartNumbers={showPartNumbers} showDimensions={showDimensions}
                        visibleLineRoles={visibleLineRoles} customTextures={customTextures}
                        explodePct={explodePct} boardW={boardW} boardH={boardH}
                        boardBg={activeProject?.boardBg || '#FFFFFF'} boardGrid={false}
                        animTriggerKey={animTriggerKey} readOnly logoDataUrl={logoDataUrl}
                        orbitTilt={orbitTilt} orbitYaw={orbitYaw} onOrbitChange={(t, y) => { setOrbitTilt(t); setOrbitYaw(y); }}
                        isDark={theme.dark} craftMeta={craftMeta}
                      />
                    )}

                    {/* 좌상단 2D / 3D / 실사사진 전환 칩 */}
                    <div className="absolute top-3 left-3 z-10 flex items-center gap-1 p-1 rounded-xl bg-slate-900/78 text-white backdrop-blur-md text-[10.5px] font-bold">
                      {['2d', '3d', 'explode'].map((vm) => (
                        <button key={vm} type="button" onClick={() => { if (stepRealPhotos[activeStep?.id]) setStepRealPhotos((p) => { const n = { ...p }; delete n[activeStep.id]; return n; }); setViewMode?.(vm); }} className={`px-2 py-0.5 rounded-lg uppercase cursor-pointer ${!stepRealPhotos[activeStep?.id] && viewMode === vm ? 'bg-white text-slate-950 font-black' : 'text-white/75'}`}>
                          {vm === 'explode' ? '분해' : vm}
                        </button>
                      ))}
                      <button type="button" onClick={() => stepPhotoInputRef.current?.click()} className="px-2 py-0.5 rounded-lg bg-[#C47B6A] text-white inline-flex items-center gap-1 cursor-pointer">
                        <ImagePlus className="w-3 h-3" /> 실사
                      </button>
                    </div>

                    {/* 4색 형광펜 & 레이저 포인터 오버레이 */}
                    {(penMode !== 'off' || strokes.length > 0) && (
                      <svg
                        viewBox="0 0 1000 1000"
                        preserveAspectRatio="none"
                        className={`absolute inset-0 w-full h-full z-20 ${penMode === 'off' ? 'pointer-events-none' : 'cursor-crosshair'}`}
                        onPointerDown={(e) => {
                          if (penMode !== 'pen') return;
                          const r = e.currentTarget.getBoundingClientRect();
                          const x = ((e.clientX - r.left) / r.width) * 1000, y = ((e.clientY - r.top) / r.height) * 1000;
                          drawingRef.current = true;
                          setStrokes((prev) => [...prev, { color: penColor, pts: [{ x, y }] }]);
                        }}
                        onPointerMove={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          const x = ((e.clientX - r.left) / r.width) * 1000, y = ((e.clientY - r.top) / r.height) * 1000;
                          if (penMode === 'laser') { setLaserPos({ x, y }); return; }
                          if (!drawingRef.current) return;
                          setStrokes((prev) => prev.map((st, idx) => (idx === prev.length - 1 ? { ...st, pts: [...st.pts, { x, y }] } : st)));
                        }}
                        onPointerUp={() => { drawingRef.current = false; }}
                        onPointerLeave={() => { drawingRef.current = false; setLaserPos(null); }}
                      >
                        {strokes.map((st, i) => (
                          <polyline key={i} points={st.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" stroke={st.color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.82" />
                        ))}
                        {penMode === 'laser' && laserPos && (
                          <g>
                            <circle cx={laserPos.x} cy={laserPos.y} r="18" fill="#EF4444" opacity="0.28" />
                            <circle cx={laserPos.x} cy={laserPos.y} r="7" fill="#EF4444" />
                          </g>
                        )}
                      </svg>
                    )}
                  </div>
                </div>

                {/* 우측 고밀도 스타일리쉬 단계 가이드 + 인라인 즉시 편집! */}
                <div className={`lg:col-span-5 border-t lg:border-t-0 lg:border-l p-5 sm:p-6 overflow-y-auto space-y-4 ${theme.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="px-2.5 py-1 rounded-full font-black text-white" style={{ backgroundColor: theme.accent }}>
                        STEP {String(safeStepIdx + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full border font-bold ${theme.sub}`}>{activeStep?.duration || '15분'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => setInlineEdit((v) => !v)} className={`h-7 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${inlineEdit ? theme.accentBg : theme.sub}`}>
                        <Edit3 className="w-3 h-3" /> {inlineEdit ? '편집 완료' : '여기서 바로 편집'}
                      </button>
                      <button type="button" onClick={onOpenStudioGuide} className={`h-7 px-2 rounded-lg border text-[10.5px] font-bold cursor-pointer ${theme.sub}`} title="도안 스튜디오 우측 패널로 이동">
                        <PenTool className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {inlineEdit ? (
                    <div className="space-y-3 text-[12px]">
                      <label className="block space-y-1">
                        <span className={`text-[10.5px] font-bold ${theme.muted}`}>단계 제목</span>
                        <input type="text" value={activeStep?.title || ''} onChange={(e) => onUpdateStep?.({ title: e.target.value }, false)} className={`w-full h-9 px-3 rounded-xl border font-extrabold outline-none ${theme.sub}`} />
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1"><span className={`text-[10.5px] font-bold ${theme.muted}`}>소요 시간</span><input type="text" value={activeStep?.duration || ''} onChange={(e) => onUpdateStep?.({ duration: e.target.value }, false)} className={`w-full h-8 px-2.5 rounded-xl border outline-none ${theme.sub}`} /></label>
                        <label className="space-y-1"><span className={`text-[10.5px] font-bold ${theme.muted}`}>준비 소재</span><input type="text" value={activeStep?.materials || ''} onChange={(e) => onUpdateStep?.({ materials: e.target.value }, false)} className={`w-full h-8 px-2.5 rounded-xl border outline-none ${theme.sub}`} /></label>
                      </div>
                      <label className="block space-y-1">
                        <span className={`text-[10.5px] font-bold ${theme.muted}`}>제작 순서 (한 줄씩 입력하면 인터랙티브 체크 카드로 표시!)</span>
                        <textarea rows={5} value={activeStep?.description || ''} onChange={(e) => onUpdateStep?.({ description: e.target.value }, false)} className={`w-full p-2.5 rounded-xl border leading-relaxed outline-none ${theme.sub}`} />
                      </label>
                      <label className="block space-y-1">
                        <span className={`text-[10.5px] font-bold ${theme.muted}`}>강사 꿀팁 · 주의사항</span>
                        <textarea rows={3} value={activeStep?.connectionNote || ''} onChange={(e) => onUpdateStep?.({ connectionNote: e.target.value }, false)} className={`w-full p-2.5 rounded-xl border leading-relaxed outline-none ${theme.sub}`} />
                      </label>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <h2 className="text-[24px] sm:text-[26px] font-black leading-tight break-keep">{activeStep?.title || '01 · 기본 레이어'}</h2>
                        <div className={`p-3 rounded-2xl border text-[12px] flex items-start gap-2 ${theme.sub}`}>
                          <Box className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.accent }} />
                          <div>
                            <span className="font-extrabold mr-1.5">준비 소재:</span>
                            <span className={theme.muted}>{activeStep?.materials || ptPack.defaultStepGuide.materials}</span>
                          </div>
                        </div>
                      </div>

                      {/* 인터랙티브 제작 프로세스 카드 */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10.5px] font-mono font-black uppercase ${theme.muted}`}>PROCESS · 단계별 실습 체크</span>
                          {!parsedLines.length && (
                            <button type="button" onClick={handleAutoFillPTContent} className="text-[11px] font-black underline cursor-pointer" style={{ color: theme.accent }}>✨ 추천 내용 자동 채우기</button>
                          )}
                        </div>
                        <div className="space-y-2">
                          {(parsedLines.length ? parsedLines : ptPack.defaultStepGuide.description.split('\n')).map((line, li) => {
                            const key = `${activeStep?.id}_${li}`;
                            const done = Boolean(checkedBullets[key]);
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setCheckedBullets((p) => ({ ...p, [key]: !p[key] }))}
                                className={`w-full p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${done ? 'opacity-60' : ''} ${theme.sub}`}
                              >
                                <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-black ${done ? 'bg-emerald-500 text-white' : 'text-white'}`} style={!done ? { backgroundColor: theme.accent } : undefined}>
                                  {done ? <Check className="w-3 h-3" /> : li + 1}
                                </span>
                                <span className={`text-[14px] leading-relaxed font-semibold break-keep ${done ? 'line-through' : ''}`}>{line.replace(/^\d+\.\s*/, '')}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 강사 꿀팁 & 주의사항 하이라이트 카드 */}
                      <div className="p-4 rounded-2xl border border-amber-400/40 bg-amber-500/10 space-y-1.5 text-[12.5px] leading-relaxed">
                        <div className="font-black text-amber-700 dark:text-amber-300 text-[11px] font-mono uppercase">PRO TIP &amp; CAUTION</div>
                        <p className="whitespace-pre-line break-keep font-medium">
                          {activeStep?.connectionNote || `💡 강사 꿀팁: ${ptPack.defaultStepGuide.tip}\n⚠️ 주의사항: ${ptPack.defaultStepGuide.caution}`}
                        </p>
                      </div>
                    </>
                  )}

                  {/* 구간 샘플 영상 영역 */}
                  {hasStepVideo ? (
                    <div className="space-y-1.5 pt-2 border-t border-black/10 dark:border-white/10">
                      <span className={`text-[10.5px] font-mono font-bold uppercase flex items-center gap-1.5 ${theme.muted}`}><Video className="w-3.5 h-3.5" /> 이 구간 제작 샘플 영상</span>
                      <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black">
                        {stepLocalVideoSrc ? <video key={stepLocalVideoSrc} src={stepLocalVideoSrc} controls playsInline className="w-full h-full object-contain" /> : stepYoutubeEmbed ? <iframe src={stepYoutubeEmbed} title="샘플 영상" className="w-full h-full border-0" allowFullScreen /> : <video key={stepDirectMp4} src={stepDirectMp4} controls playsInline className="w-full h-full object-contain" />}
                      </div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => stepVideoInputRef?.current?.click()} className={`w-full h-9 rounded-xl border border-dashed text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${theme.sub}`}>
                      <Upload className="w-3.5 h-3.5" /> 이 단계 실습 시연 영상(MP4/MOV) 연결하기
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* [SLIDE D] 엔딩 · 보관법 · 포토존 & 리뷰 이벤트 */}
            {slideKind === 'closing' && (
              <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center">
                <div className={`w-full max-w-4xl rounded-[32px] border p-8 sm:p-12 shadow-xl text-center space-y-6 ${theme.card}`}>
                  <span className="inline-block px-4 py-1 rounded-full text-[11px] font-mono font-black text-white" style={{ backgroundColor: theme.accent }}>WORKSHOP COMPLETE · {deckMeta.handle}</span>
                  <h2 className="text-[28px] sm:text-[36px] font-black leading-tight">오늘의 작품이 오래도록 빛나길 바랍니다 ✨</h2>

                  <div className={`p-6 rounded-2xl border text-left space-y-2.5 ${theme.sub}`}>
                    <div className="text-[12px] font-mono font-black uppercase" style={{ color: theme.accent }}>CARE GUIDE · 완성품 관리 및 보관법</div>
                    {deckMeta.careTips.map((tip, ti) => (
                      <div key={ti} className="flex items-start gap-2.5 text-[14px] font-semibold">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-1" style={{ color: theme.accent }} />
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-5 rounded-2xl text-white space-y-1.5" style={{ backgroundColor: theme.accent }}>
                    <div className="text-[11px] font-mono font-bold tracking-widest opacity-85">PHOTO ZONE &amp; REVIEW EVENT</div>
                    <input type="text" value={deckMeta.reviewBenefit} onChange={(e) => setDeckMeta((p) => ({ ...p, reviewBenefit: e.target.value }))} className="w-full bg-transparent text-center text-[17px] font-black outline-none" />
                    <div className="text-[12px] opacity-90">{deckMeta.location} · 인스타그램 {deckMeta.handle}</div>
                  </div>
                </div>
              </div>
            )}

            {/* 하단 통합 슬라이드 내비게이션 바 */}
            <footer className={`shrink-0 px-4 py-2 border-t flex items-center justify-between gap-2 ${theme.card}`}>
              <button type="button" disabled={currentSlideIdx === 0} onClick={() => goToSlide(currentSlideIdx - 1)} className={`h-9 px-3.5 rounded-xl border text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer ${theme.sub}`}>
                <ChevronLeft className="w-4 h-4" /> 이전 슬라이드
              </button>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {allSlides.map((sl, idx) => (
                  <button
                    key={sl.key}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    className={`h-7 px-2.5 rounded-lg text-[10.5px] font-mono font-black border cursor-pointer shrink-0 ${idx === currentSlideIdx ? 'text-white border-transparent' : theme.sub}`}
                    style={idx === currentSlideIdx ? { backgroundColor: theme.accent } : undefined}
                  >
                    {sl.tag}
                  </button>
                ))}
              </div>
              <button type="button" disabled={currentSlideIdx >= allSlides.length - 1} onClick={() => goToSlide(currentSlideIdx + 1)} className="h-9 px-3.5 rounded-xl text-white text-[12px] font-black inline-flex items-center gap-1 disabled:opacity-30 cursor-pointer" style={{ backgroundColor: theme.accent }}>
                다음 슬라이드 <ChevronRight className="w-4 h-4" />
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
