// src/components/BlossomLaunchpad.js
// 블라썸토퍼 아틀리에 OS v16.0 — 내 제작품 샘플 사진 업로드 & 실시간 글래스 튜닝(30% 투명도 · 블러 · 배경사진) 홈 런치패드
import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Camera,
  ChevronRight,
  Film,
  Wand2,
  Sparkles,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  Hash,
  HelpCircle,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Play,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Ruler,
  ScanLine,
  Scissors,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  Tv,
  Upload,
  Wallet,
  X
} from 'lucide-react';
import { CRAFT_CATEGORIES } from './BlossomCraftEngine';
import { calcDDayInfo } from './BlossomBusinessOS';
import { PlanLockPill } from './BlossomCommercialCore';

const CARD_PHOTOS_KEY = 'blossom_home_card_photos_v16';
const HOME_BG_PHOTO_KEY = 'blossom_home_bg_photo_v16';
const GLASS_TUNE_KEY = 'blossom_home_glass_tune_v16';
const HOME_MEDIA_IDB_DB = 'blossom_launchpad_media_v1';
const HOME_MEDIA_IDB_STORE = 'photos';

function openHomeMediaIdb() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) return resolve(null);
    try {
      const req = window.indexedDB.open(HOME_MEDIA_IDB_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(HOME_MEDIA_IDB_STORE)) {
          db.createObjectStore(HOME_MEDIA_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbSaveHomeMedia(key, value) {
  const db = await openHomeMediaIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HOME_MEDIA_IDB_STORE, 'readwrite');
      tx.objectStore(HOME_MEDIA_IDB_STORE).put(value, key);
      tx.oncomplete = () => { try { db.close(); } catch (_) {} resolve(true); };
      tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbLoadHomeMedia(key) {
  const db = await openHomeMediaIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HOME_MEDIA_IDB_STORE, 'readonly');
      const req = tx.objectStore(HOME_MEDIA_IDB_STORE).get(key);
      req.onsuccess = () => { const v = req.result ?? null; try { db.close(); } catch (_) {} resolve(v); };
      req.onerror = () => { try { db.close(); } catch (_) {} resolve(null); };
    } catch (_) {
      resolve(null);
    }
  });
}

async function idbDeleteHomeMedia(key) {
  const db = await openHomeMediaIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(HOME_MEDIA_IDB_STORE, 'readwrite');
      tx.objectStore(HOME_MEDIA_IDB_STORE).delete(key);
      tx.oncomplete = () => { try { db.close(); } catch (_) {} resolve(true); };
      tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
    } catch (_) {
      resolve(false);
    }
  });
}

// 이미지를 localStorage에 안전하게 저장할 수 있도록 자동 리사이징·압축 (최대 1280px JPEG)
function compressPhotoFile(file, maxSide = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일 읽기 실패'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 디코딩 실패'));
      img.onload = () => {
        const sc = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * sc));
        const h = Math.max(1, Math.round(img.height * sc));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

// 30% 반투명 유리가 진짜로 비쳐 보이도록 대비와 깊이가 살아있는 배경 3종
const GLASS_BACKDROPS = [
  {
    id: 'atelier_prism',
    label: '아틀리에 프리즘',
    dot: 'linear-gradient(135deg, #2C6E7F, #C99684, #4A5568)',
    lightBg:
      'radial-gradient(circle at 12% 18%, rgba(44, 122, 140, 0.52) 0%, transparent 44%), ' +
      'radial-gradient(circle at 86% 16%, rgba(196, 123, 106, 0.48) 0%, transparent 46%), ' +
      'radial-gradient(circle at 54% 88%, rgba(72, 118, 104, 0.44) 0%, transparent 48%), ' +
      'radial-gradient(circle at 22% 84%, rgba(114, 106, 152, 0.36) 0%, transparent 44%), ' +
      'linear-gradient(145deg, #D5DFE6 0%, #E2DDD8 50%, #D4DDD9 100%)',
    darkBg:
      'radial-gradient(circle at 14% 18%, rgba(36, 126, 148, 0.45) 0%, transparent 46%), ' +
      'radial-gradient(circle at 84% 20%, rgba(176, 98, 86, 0.38) 0%, transparent 46%), ' +
      'radial-gradient(circle at 50% 88%, rgba(42, 114, 98, 0.36) 0%, transparent 48%), ' +
      'linear-gradient(155deg, #0A0F16 0%, #131822 50%, #0D1219 100%)'
  },
  {
    id: 'warm_terracotta',
    label: '웜 테라코타',
    dot: 'linear-gradient(135deg, #B87B62, #D8C2A8, #5C6F68)',
    lightBg:
      'radial-gradient(circle at 16% 14%, rgba(188, 122, 96, 0.50) 0%, transparent 46%), ' +
      'radial-gradient(circle at 86% 24%, rgba(96, 124, 114, 0.46) 0%, transparent 46%), ' +
      'radial-gradient(circle at 46% 88%, rgba(196, 162, 118, 0.44) 0%, transparent 48%), ' +
      'linear-gradient(145deg, #E2D8CE 0%, #DDD5CC 52%, #D4DBD7 100%)',
    darkBg:
      'radial-gradient(circle at 16% 14%, rgba(168, 102, 76, 0.38) 0%, transparent 46%), ' +
      'radial-gradient(circle at 84% 84%, rgba(72, 108, 98, 0.34) 0%, transparent 48%), ' +
      'linear-gradient(155deg, #120F0E 0%, #1B1614 52%, #11100F 100%)'
  },
  {
    id: 'deep_ocean',
    label: '딥 스모크',
    dot: 'linear-gradient(135deg, #1E3A5F, #3B6E8C, #8E6E78)',
    lightBg:
      'radial-gradient(circle at 14% 16%, rgba(48, 96, 142, 0.50) 0%, transparent 46%), ' +
      'radial-gradient(circle at 84% 20%, rgba(142, 104, 122, 0.44) 0%, transparent 46%), ' +
      'radial-gradient(circle at 52% 90%, rgba(62, 118, 124, 0.42) 0%, transparent 48%), ' +
      'linear-gradient(145deg, #CFD9E4 0%, #DADCE3 52%, #D2DCE0 100%)',
    darkBg:
      'radial-gradient(circle at 14% 16%, rgba(38, 92, 148, 0.42) 0%, transparent 46%), ' +
      'radial-gradient(circle at 84% 84%, rgba(128, 78, 104, 0.34) 0%, transparent 48%), ' +
      'linear-gradient(155deg, #090D14 0%, #101622 52%, #0B1018 100%)'
  }
];

const CRAFT_SHOWCASE = [
  {
    id: 'glass_art',
    title: '글라스아트',
    en: 'STAINED GLASS',
    tag: '납선 · 시트지 · 1:1 SVG',
    desc: '투명 유리 위에 빛을 설계하는 스테인드글라스 도안',
    fallbackGrad: 'radial-gradient(circle at 75% 25%, rgba(94, 198, 214, 0.42) 0%, transparent 50%), linear-gradient(145deg, rgba(22, 68, 78, 0.72) 0%, rgba(14, 38, 46, 0.65) 100%)'
  },
  {
    id: 'topper',
    title: '페이퍼 토퍼',
    en: 'PAPER TOPPER',
    tag: '실루엣 · 3단 오프셋 · 3D',
    desc: '케이크·용돈·쉐이커 토퍼부터 실루엣 컷팅 파일까지',
    fallbackGrad: 'radial-gradient(circle at 75% 25%, rgba(228, 178, 138, 0.40) 0%, transparent 50%), linear-gradient(145deg, rgba(84, 58, 48, 0.72) 0%, rgba(42, 28, 22, 0.65) 100%)'
  },
  {
    id: 'shrinkles',
    title: '슈링클스',
    en: 'SHRINKLES LAB',
    tag: '42% 열수축 · UV레진',
    desc: '키링·그립톡·지비츠 수축 실측 계산과 A4 DIY 키트',
    fallbackGrad: 'radial-gradient(circle at 75% 25%, rgba(156, 172, 224, 0.38) 0%, transparent 50%), linear-gradient(145deg, rgba(46, 56, 86, 0.72) 0%, rgba(24, 30, 48, 0.65) 100%)'
  },
  {
    id: 'jesmonite',
    title: '제스모나이트',
    en: 'JESMONITE AC100',
    tag: '2.5:1 배합 · 테라조 · 3D',
    desc: '테라조·마블 트레이 자동 계량 및 3D 몰드 역설계',
    fallbackGrad: 'radial-gradient(circle at 75% 25%, rgba(176, 196, 174, 0.38) 0%, transparent 50%), linear-gradient(145deg, rgba(58, 70, 58, 0.72) 0%, rgba(30, 38, 32, 0.65) 100%)'
  },
  {
    id: 'foaming_ceramic',
    title: '발포세라믹',
    en: 'FOAMING CERAMIC',
    tag: '100:38 · 누끼파츠 · 출강',
    desc: '화산석 질감 미니정원 배치 및 단체 출강 견적',
    fallbackGrad: 'radial-gradient(circle at 75% 25%, rgba(218, 162, 136, 0.38) 0%, transparent 50%), linear-gradient(145deg, rgba(94, 64, 52, 0.72) 0%, rgba(48, 32, 26, 0.65) 100%)'
  }
];

export default function BlossomLaunchpad({
  activeCategory,
  onSelectCategory,
  projects = [],
  businessSnapshot = null,
  onOpenProject,
  onLaunchStudio,
  onLaunchTrace,
  onLaunchCutout,
  onLaunchLeadStudio,
  onLaunchTopperSeq,
  onLaunchShrinklesSeq,
  onLaunchCraftHowTo,
  onLaunchBlog,
  onLaunchPresentPT,
  onLaunchPresentVideo,
  onLaunchSocial,
  onLaunchMedia,
  onLaunchBusiness,
  onConnectPcFolder,
  onOpenA4Print,
  onImportJson,
  onUploadUnderlay,
  onUploadStepVideo,
  localFolderName = '',
  isDark = false,
  onToggleTheme,
  easyMode = true,
  onToggleEasyMode,
  mirrorMode = 'none',
  onToggleMirror,
  showDimensions = true,
  onToggleDimensions,
  showPartNumbers = true,
  onTogglePartNumbers,
  boardGrid = true,
  onToggleGrid
}) {
  const [startSource, setStartSource] = useState('blank');
  const [classPlayStyle, setClassPlayStyle] = useState('pt');
  const [railExpanded, setRailExpanded] = useState(true);
  const [tuneOpen, setTuneOpen] = useState(false);

  // 사용자 커스텀 샘플 사진 (품목별 5개 + 홈 전체 배경 1개)
  const [cardPhotos, setCardPhotos] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CARD_PHOTOS_KEY) || '{}') || {}; } catch (_) { return {}; }
  });
  const [homeBgPhoto, setHomeBgPhoto] = useState(() => {
    try { return localStorage.getItem(HOME_BG_PHOTO_KEY) || ''; } catch (_) { return ''; }
  });

  React.useEffect(() => {
    let alive = true;
    (async () => {
      const [idbCards, idbBg] = await Promise.all([
        idbLoadHomeMedia(CARD_PHOTOS_KEY),
        idbLoadHomeMedia(HOME_BG_PHOTO_KEY)
      ]);
      if (!alive) return;
      if (idbCards && typeof idbCards === 'object' && Object.keys(idbCards).length > 0) {
        setCardPhotos((prev) => ({ ...idbCards, ...prev }));
      }
      if (typeof idbBg === 'string' && idbBg) {
        setHomeBgPhoto((prev) => prev || idbBg);
      }
    })();
    return () => { alive = false; };
  }, []);

  // 실시간 글래스 튜닝 (기본 투명도 30%!)
  const [glassTune, setGlassTune] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(GLASS_TUNE_KEY) || 'null');
      return { opacityPct: 30, blurPx: 18, bgDimPct: 18, moodId: 'atelier_prism', ...(saved || {}) };
    } catch (_) {
      return { opacityPct: 30, blurPx: 18, bgDimPct: 18, moodId: 'atelier_prism' };
    }
  });

  const updateGlassTune = (patch) => {
    setGlassTune((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(GLASS_TUNE_KEY, JSON.stringify(next)); } catch (_) {}
      return next;
    });
  };

  const cardPhotoInputRef = useRef(null);
  const bgPhotoInputRef = useRef(null);
  const uploadTargetCardRef = useRef('glass_art');

  const handleUploadCardPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressPhotoFile(file, 1080, 0.84);
      const targetId = uploadTargetCardRef.current || 'glass_art';
      setCardPhotos((prev) => {
        const next = { ...prev, [targetId]: dataUrl };
        idbSaveHomeMedia(CARD_PHOTOS_KEY, next);
        try { localStorage.setItem(CARD_PHOTOS_KEY, JSON.stringify(next)); } catch (_) {}
        return next;
      });
    } catch (_) {}
  };

  const handleRemoveCardPhoto = (cardId) => {
    setCardPhotos((prev) => {
        const next = { ...prev };
        delete next[cardId];
        idbSaveHomeMedia(CARD_PHOTOS_KEY, next);
        try { localStorage.setItem(CARD_PHOTOS_KEY, JSON.stringify(next)); } catch (_) {}
        return next;
      });
  };

  const handleUploadHomeBgPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressPhotoFile(file, 1600, 0.82);
      setHomeBgPhoto(dataUrl);
      idbSaveHomeMedia(HOME_BG_PHOTO_KEY, dataUrl);
      try { localStorage.setItem(HOME_BG_PHOTO_KEY, dataUrl); } catch (_) {}
    } catch (_) {}
  };

  const handleRemoveHomeBgPhoto = () => {
    setHomeBgPhoto('');
    idbDeleteHomeMedia(HOME_BG_PHOTO_KEY);
    try { localStorage.removeItem(HOME_BG_PHOTO_KEY); } catch (_) {}
  };

  const activeMood = GLASS_BACKDROPS.find((m) => m.id === glassTune.moodId) || GLASS_BACKDROPS[0];
  const activeShowcaseId = CRAFT_SHOWCASE.some((c) => c.id === activeCategory) ? activeCategory : 'glass_art';

  const rawSnap = businessSnapshot || {};
  const snap = {
    monthIncome: Number(rawSnap.monthIncome ?? rawSnap.monthRevenue ?? 0),
    monthExpense: Number(rawSnap.monthExpense ?? 0),
    monthNet: Number(rawSnap.monthNet ?? rawSnap.monthProfit ?? 0),
    monthClassCount: Number(rawSnap.monthClassCount ?? rawSnap.upcomingCount ?? 0),
    lowStockCount: Number(rawSnap.lowStockCount ?? 0),
    upcomingCount: Number(rawSnap.upcomingCount ?? 0),
    upcomingTop: Array.isArray(rawSnap.upcomingTop) ? rawSnap.upcomingTop : [],
    majorDDays: Array.isArray(rawSnap.majorDDays) ? rawSnap.majorDDays : [],
    nextSeason: rawSnap.nextSeason || null
  };

  const recentProjects = [...projects]
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 3);

  const railNavItems = [
    { id: 'studio', label: '도안 · CAD 설계', icon: PenTool, primary: true, onClick: () => onLaunchStudio?.() },
    { id: 'lead_studio', label: '납선 시퀀스 · 영상화', icon: Film, badge: 'NEW', onClick: () => onLaunchLeadStudio?.() },
    { id: 'topper_seq', label: '토퍼 조립 · 영상화', icon: Layers, badge: 'NEW', onClick: () => onLaunchTopperSeq?.() },
    { id: 'shrinkles_seq', label: '슈링클스 수축·악세사리', icon: Sparkles, badge: 'NEW', onClick: () => onLaunchShrinklesSeq?.() },
    { id: 'craft_howto', label: '제스모·발포 How-To', icon: Wand2, badge: 'NEW', onClick: () => onLaunchCraftHowTo?.('jesmonite') },
    { id: 'business', label: '경영 · 원가 · CRM', icon: BarChart3, badge: snap.lowStockCount > 0 ? snap.lowStockCount : null, onClick: () => onLaunchBusiness?.('cost') },
    { id: 'blog', label: '네이버 블로그 SEO', featureKey: 'blog_studio', icon: BookOpen, onClick: () => onLaunchBlog?.() },
    { id: 'trace', label: '도안인식 · 누끼', featureKey: 'auto_trace', icon: ScanLine, onClick: () => onLaunchTrace?.() },
    { id: 'class_pt', label: '원데이 PT · 시네마', featureKey: 'class_console', icon: Presentation, onClick: () => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.()) },
    { id: 'social', label: '인스타 · 릴스 홍보물', featureKey: 'social_hd', icon: LayoutTemplate, onClick: () => onLaunchSocial?.() },
    { id: 'media', label: '공방 송출 콘솔', featureKey: 'class_console', icon: Tv, onClick: () => onLaunchMedia?.() }
  ];

  const quickToggles = [
    { id: 'dark', label: isDark ? '다크' : '라이트', active: isDark, icon: isDark ? Moon : Sun, onClick: onToggleTheme },
    { id: 'easy', label: easyMode ? '쉬운모드' : '프로', active: easyMode, icon: HelpCircle, onClick: onToggleEasyMode },
    { id: 'mirror', label: '좌우대칭', active: mirrorMode !== 'none', icon: FlipHorizontal2, onClick: onToggleMirror },
    { id: 'dim', label: '치수표기', active: showDimensions, icon: Ruler, onClick: onToggleDimensions },
    { id: 'num', label: '파트번호', active: showPartNumbers, icon: Hash, onClick: onTogglePartNumbers },
    { id: 'grid', label: '모눈격자', active: boardGrid, icon: Grid, onClick: onToggleGrid }
  ];

  const handlePrimaryGo = () => {
    if (startSource === 'trace') return onLaunchTrace?.();
    if (startSource === 'cutout') return onLaunchCutout?.();
    if (startSource === 'lead_studio') return onLaunchLeadStudio?.();
    if (startSource === 'topper_seq') return onLaunchTopperSeq?.();
    if (startSource === 'shrinkles_seq') return onLaunchShrinklesSeq?.();
    if (startSource === 'craft_howto_jesmo') return onLaunchCraftHowTo?.('jesmonite');
    if (startSource === 'craft_howto_foam') return onLaunchCraftHowTo?.('foaming_ceramic');
    if (startSource === 'photo_3d') return onUploadUnderlay?.();
    if (startSource === 'video') {
      onLaunchStudio?.();
      setTimeout(() => onUploadStepVideo?.(), 80);
      return;
    }
    onLaunchStudio?.();
  };

  // 진짜 실시간 투명도(기본 30%) + 블러(18px) 인라인 스타일
  const alpha = Math.max(0.10, Math.min(0.75, (Number(glassTune.opacityPct) || 30) / 100));
  const blurVal = Math.max(4, Math.min(36, Number(glassTune.blurPx) || 18));
  const panelGlassStyle = {
    backgroundColor: isDark ? `rgba(18, 22, 32, ${alpha})` : `rgba(255, 255, 255, ${alpha})`,
    backdropFilter: `blur(${blurVal}px) saturate(155%)`,
    WebkitBackdropFilter: `blur(${blurVal}px) saturate(155%)`
  };
  const chipGlassStyle = {
    backgroundColor: isDark ? `rgba(255, 255, 255, ${Math.min(0.24, alpha * 0.45)})` : `rgba(255, 255, 255, ${Math.min(0.68, alpha + 0.14)})`,
    backdropFilter: `blur(${Math.round(blurVal * 0.6)}px)`,
    WebkitBackdropFilter: `blur(${Math.round(blurVal * 0.6)}px)`
  };

  const panelBorder = isDark
    ? 'border border-white/[0.16] shadow-[0_12px_36px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.18)]'
    : 'border border-white/70 shadow-[0_10px_32px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.85)]';
  const chipBorder = isDark ? 'border border-white/[0.14] text-slate-100 hover:bg-white/[0.16]' : 'border border-white/75 text-slate-800 hover:bg-white/75';
  const primaryBtn = isDark
    ? 'bg-white/90 hover:bg-white text-slate-900 border-transparent font-semibold shadow-sm'
    : 'bg-slate-900/90 hover:bg-slate-900 text-white border-transparent font-semibold shadow-sm';
  const muted = isDark ? 'text-slate-300/80' : 'text-slate-700/80';
  const divider = isDark ? 'border-white/[0.12]' : 'border-slate-900/[0.08]';

  return (
    <div
      className={`h-full w-full overflow-y-auto lg:overflow-hidden overscroll-y-contain relative antialiased ${
        isDark ? 'text-slate-100' : 'text-slate-900'
      }`}
      style={{
        WebkitOverflowScrolling: 'touch',
        backgroundImage: homeBgPhoto
          ? `linear-gradient(rgba(15, 23, 42, ${(glassTune.bgDimPct || 18) / 100}), rgba(15, 23, 42, ${(glassTune.bgDimPct || 18) / 100})), url(${homeBgPhoto})`
          : isDark
          ? activeMood.darkBg
          : activeMood.lightBg,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      {/* 숨겨진 사진 업로더 2종 (카드별 샘플 사진 / 홈 전체 배경 사진) */}
      <input ref={cardPhotoInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadCardPhoto} />
      <input ref={bgPhotoInputRef} type="file" accept="image/*" className="hidden" onChange={handleUploadHomeBgPhoto} />

      {/* 배경 사진이 없을 때 30% 유리 투과감이 선명하게 느껴지도록 유기적 광학 오브 배치 */}
      {!homeBgPhoto && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className="absolute top-[8%] left-[18%] w-[360px] h-[360px] rounded-full blur-[70px] opacity-65 dark:opacity-35"
            style={{ background: 'radial-gradient(circle, rgba(56, 148, 168, 0.72) 0%, transparent 70%)' }}
          />
          <div
            className="absolute bottom-[6%] right-[14%] w-[400px] h-[400px] rounded-full blur-[75px] opacity-60 dark:opacity-30"
            style={{ background: 'radial-gradient(circle, rgba(196, 123, 106, 0.68) 0%, transparent 70%)' }}
          />
        </div>
      )}

      {/* 전 해상도 100% 핏 컨테이너 */}
      <div className="relative z-10 max-w-[1460px] w-full lg:h-full mx-auto px-3 sm:px-5 py-3 sm:py-3.5 pb-20 lg:pb-3.5 flex flex-col lg:flex-row gap-3 items-stretch">

        {/* [좌측] 30% 반투명 프로스티드 글래스 사이드바 */}
        <aside
          style={panelGlassStyle}
          className={`hidden lg:flex flex-col shrink-0 rounded-[22px] p-2.5 transition-all duration-300 ${panelBorder} ${
            railExpanded ? 'w-[214px]' : 'w-[66px] items-center'
          }`}
        >
          <div className={`flex items-center ${railExpanded ? 'justify-between px-2' : 'justify-center'} pb-2.5 mb-2 border-b ${divider}`}>
            {railExpanded && (
              <span className={`text-[10px] font-semibold tracking-[0.16em] uppercase ${muted}`}>Workspace</span>
            )}
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              title={railExpanded ? '사이드바 접기' : '사이드바 펼치기'}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${isDark ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-white/50 text-slate-700'}`}
            >
              {railExpanded ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 min-h-0 overflow-y-auto no-sb space-y-1 w-full">
            {railNavItems.map((item) => {
              const IC = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  title={item.label}
                  className={`w-full h-9 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer ${
                    railExpanded ? 'px-2.5 justify-between' : 'justify-center px-0'
                  } ${
                    item.primary
                      ? primaryBtn
                      : isDark
                      ? 'hover:bg-white/[0.12] text-slate-100'
                      : 'hover:bg-white/55 text-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <IC className="w-4 h-4 shrink-0" />
                    {railExpanded && <span className="text-[12.5px] font-medium tracking-[-0.01em] truncate">{item.label}</span>}
                  </span>
                  {railExpanded && (
                    <span className="shrink-0 flex items-center">
                      {item.badge ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-semibold tabular-nums leading-none">
                          {item.badge}
                        </span>
                      ) : item.featureKey ? (
                        <PlanLockPill featureKey={item.featureKey} />
                      ) : null}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className={`pt-2 mt-2 border-t space-y-1 w-full shrink-0 ${divider}`}>
            {[
              { label: '사진 누끼 · 배치', icon: Scissors, onClick: onLaunchCutout },
              { label: 'A4 1:1 실측 PDF', icon: Printer, onClick: onOpenA4Print },
              { label: localFolderName || 'PC 로컬 폴더', icon: FolderOpen, onClick: onConnectPcFolder }
            ].map((u) => {
              const IC = u.icon;
              return (
                <button
                  key={u.label}
                  type="button"
                  onClick={u.onClick}
                  title={u.label}
                  className={`w-full h-8 rounded-xl flex items-center gap-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    railExpanded ? 'px-2.5' : 'justify-center'
                  } ${isDark ? 'hover:bg-white/[0.12] text-slate-200' : 'hover:bg-white/55 text-slate-800'}`}
                >
                  <IC className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  {railExpanded && <span className="truncate">{u.label}</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* [우측 메인 스테이지] */}
        <div className="flex-1 min-w-0 lg:h-full flex flex-col gap-3 relative">

          {/* 1) 상단 글래스 헤더 + 실시간 글래스/배경 튜닝 버튼 */}
          <section style={panelGlassStyle} className={`shrink-0 rounded-[22px] px-4 py-3 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 ${panelBorder}`}>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-semibold tracking-[0.16em] uppercase ${muted}`}>
                  Blossom Atelier OS
                </span>
                <span className={`w-px h-2.5 ${isDark ? 'bg-white/25' : 'bg-slate-900/20'}`} />
                <button
                  type="button"
                  onClick={() => setTuneOpen((v) => !v)}
                  style={chipGlassStyle}
                  className={`h-6 px-2.5 rounded-full text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-all ${chipBorder}`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>홈 튜닝 · 투명도 {glassTune.opacityPct}%</span>
                </button>
                <button
                  type="button"
                  onClick={() => bgPhotoInputRef.current?.click()}
                  style={chipGlassStyle}
                  className={`h-6 px-2.5 rounded-full text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-all ${chipBorder}`}
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>{homeBgPhoto ? '배경 사진 변경' : '배경 사진 올리기'}</span>
                </button>
              </div>
              <h1 className="text-[18px] sm:text-[20px] font-semibold tracking-[-0.025em] leading-snug">
                오늘의 아틀리에 워크스페이스
              </h1>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-sb shrink-0">
              <button type="button" onClick={() => onLaunchBusiness?.('ledger')} style={chipGlassStyle} className={`shrink-0 h-10 px-3.5 rounded-xl text-left flex items-center gap-2.5 cursor-pointer transition-colors ${chipBorder}`}>
                <Wallet className={`w-3.5 h-3.5 shrink-0 ${muted}`} />
                <div className="flex items-baseline gap-2">
                  <span className={`text-[11px] font-medium ${muted}`}>이달 순수익</span>
                  <span className="text-[13px] font-semibold tabular-nums">{Number(snap.monthNet || 0).toLocaleString()}원</span>
                </div>
              </button>

              <button type="button" onClick={() => onLaunchBusiness?.('quote')} style={chipGlassStyle} className={`shrink-0 h-10 px-3.5 rounded-xl text-left flex items-center gap-2.5 cursor-pointer transition-colors ${chipBorder}`}>
                <Calendar className={`w-3.5 h-3.5 shrink-0 ${muted}`} />
                <div className="flex items-baseline gap-2">
                  <span className={`text-[11px] font-medium ${muted}`}>클래스·출강</span>
                  <span className="text-[13px] font-semibold tabular-nums">{snap.monthClassCount}회</span>
                </div>
              </button>

              <button type="button" onClick={() => onLaunchBusiness?.('inventory')} className={`shrink-0 h-10 px-3.5 rounded-xl text-left flex items-center gap-2 cursor-pointer transition-colors ${snap.lowStockCount > 0 ? 'bg-rose-500/18 backdrop-blur-md border border-rose-500/35 text-rose-800 dark:text-rose-200' : chipBorder}`}>
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[11px] font-medium opacity-85">부족 재고</span>
                  <span className="text-[13px] font-semibold tabular-nums">{snap.lowStockCount}건</span>
                </div>
              </button>
            </div>
          </section>

          {/* 실시간 홈 글래스 & 사진 튜닝 플로팅 바 */}
          {tuneOpen && (
            <div style={panelGlassStyle} className={`shrink-0 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11.5px] ${panelBorder}`}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold">배경 무드</span>
                  {GLASS_BACKDROPS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      title={m.label}
                      onClick={() => { handleRemoveHomeBgPhoto(); updateGlassTune({ moodId: m.id }); }}
                      className={`w-4 h-4 rounded-full border border-white/80 cursor-pointer transition-transform ${
                        !homeBgPhoto && glassTune.moodId === m.id ? 'scale-125 ring-2 ring-slate-900 dark:ring-white' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ background: m.dot }}
                    />
                  ))}
                </div>

                <label className="flex items-center gap-2">
                  <span className="font-semibold">유리 투명도</span>
                  <input type="range" min={12} max={68} value={glassTune.opacityPct} onChange={(e) => updateGlassTune({ opacityPct: Number(e.target.value) })} className="w-24" />
                  <span className="font-mono font-semibold w-8">{glassTune.opacityPct}%</span>
                </label>

                <label className="flex items-center gap-2">
                  <span className="font-semibold">블러 강도</span>
                  <input type="range" min={4} max={32} value={glassTune.blurPx} onChange={(e) => updateGlassTune({ blurPx: Number(e.target.value) })} className="w-20" />
                  <span className="font-mono font-semibold w-8">{glassTune.blurPx}px</span>
                </label>

                {homeBgPhoto && (
                  <button type="button" onClick={handleRemoveHomeBgPhoto} className="h-7 px-2.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 font-semibold inline-flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3 h-3" /> 배경 사진 제거
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateGlassTune({ opacityPct: 30, blurPx: 18, bgDimPct: 18 })}
                  style={chipGlassStyle}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${chipBorder}`}
                >
                  <RotateCcw className="w-3 h-3" /> 기본값(30%)
                </button>
                <button type="button" onClick={() => setTuneOpen(false)} className="w-7 h-7 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 2) 중앙 5대 공방 아코디언 쇼케이스 (각 카드에 내 제작품 샘플 사진 직접 업로드 & 튜닝!) */}
          <section style={panelGlassStyle} className={`flex-1 min-h-[210px] lg:min-h-[168px] rounded-[22px] p-3.5 sm:p-4 flex flex-col gap-2.5 ${panelBorder}`}>
            <div className="shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="text-[13.5px] font-semibold tracking-[-0.02em]">5대 공방 스튜디오</h2>
                <span className={`text-[11.5px] hidden sm:inline ${muted}`}>각 카드의 [샘플 사진] 버튼으로 내 공방 작품을 직접 올려 꾸며보세요</span>
              </div>
              <button
                type="button"
                onClick={() => onImportJson?.()}
                style={chipGlassStyle}
                className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${chipBorder}`}
              >
                <Upload className="w-3.5 h-3.5" /> 파일 열기
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-2">
              {CRAFT_SHOWCASE.map((item) => {
                const isAct = activeShowcaseId === item.id;
                const userPhoto = cardPhotos[item.id];
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectCategory?.(item.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter') onSelectCategory?.(item.id); }}
                    style={{
                      backgroundImage: userPhoto ? `url(${userPhoto})` : item.fallbackGrad,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }}
                    className={`relative rounded-[18px] overflow-hidden backdrop-blur-xl border border-white/35 cursor-pointer transition-all duration-500 ease-out flex flex-col justify-between text-white ${
                      isAct
                        ? 'sm:flex-[3.6] min-h-[172px] sm:min-h-0 p-4 shadow-[0_14px_34px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.4)]'
                        : 'sm:flex-[0.62] min-h-[44px] sm:min-h-0 p-3 opacity-88 hover:opacity-100 hover:sm:flex-[0.78]'
                    }`}
                  >
                    {/* 사진이 올라갔을 때 글자 가독성을 잡아주는 부드러운 하단 그라데이션 */}
                    <div
                      className={`pointer-events-none absolute inset-0 ${
                        userPhoto
                          ? 'bg-gradient-to-t from-black/68 via-black/15 to-black/25'
                          : 'bg-gradient-to-br from-white/[0.16] via-transparent to-black/20'
                      }`}
                    />

                    {/* 상단 태그 & 시작 방식 + 샘플 사진 업로드 버튼 */}
                    <div className="relative z-10 flex items-center justify-between gap-1.5 flex-wrap">
                      {isAct ? (
                        <div className="flex items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-black/30 backdrop-blur-md border border-white/25 text-[10.5px] font-medium text-white/95">
                            {item.tag}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              uploadTargetCardRef.current = item.id;
                              cardPhotoInputRef.current?.click();
                            }}
                            className="h-6 px-2.5 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md border border-white/30 text-[10.5px] font-semibold inline-flex items-center gap-1 text-white cursor-pointer transition-colors"
                          >
                            <Camera className="w-3 h-3" />
                            <span>{userPhoto ? '사진 변경' : '샘플 사진'}</span>
                          </button>
                          {userPhoto && (
                            <button
                              type="button"
                              title="업로드한 샘플 사진 삭제"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveCardPhoto(item.id);
                              }}
                              className="w-6 h-6 rounded-full bg-black/40 hover:bg-rose-500/80 backdrop-blur-md border border-white/25 flex items-center justify-center text-white cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="sm:hidden text-[13px] font-semibold drop-shadow">{item.title}</span>
                      )}

                      {isAct && (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {[
                            { id: 'blank', l: '새 백지' },
                            { id: 'trace', l: '스케치·PDF' },
                            { id: 'cutout', l: '사진 누끼' },
                            ...(item.id === 'glass_art' ? [{ id: 'lead_studio', l: '납선 시퀀스' }] : []),
                            ...(item.id === 'topper' ? [{ id: 'topper_seq', l: '조립 시퀀스' }] : []),
                            ...(item.id === 'shrinkles' ? [{ id: 'shrinkles_seq', l: '열수축·악세사리' }] : []),
                            ...(item.id === 'jesmonite' ? [{ id: 'craft_howto_jesmo', l: 'How-To 시퀀스' }] : []),
                            ...(item.id === 'foaming_ceramic' ? [{ id: 'craft_howto_foam', l: 'How-To 시퀀스' }] : [])
                          ].map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setStartSource(s.id)}
                              className={`h-6 px-2.5 rounded-full text-[10.5px] font-medium backdrop-blur-md border cursor-pointer transition-all ${
                                startSource === s.id
                                  ? 'bg-white text-slate-900 border-white font-semibold'
                                  : 'bg-black/25 text-white/90 border-white/25 hover:bg-white/25'
                              }`}
                            >
                              {s.l}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 접힌 카드 세로 타이틀 */}
                    {!isAct && (
                      <div className="hidden sm:flex relative z-10 flex-1 items-center justify-center">
                        <span
                          className="text-[12px] font-semibold tracking-[0.14em] text-white drop-shadow whitespace-nowrap"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          {item.title}
                        </span>
                      </div>
                    )}

                    {/* 하단 타이틀 + 원형 '+' 유리 버튼 */}
                    <div className="relative z-10 flex items-end justify-between gap-3">
                      {isAct ? (
                        <div className="space-y-0.5 min-w-0 drop-shadow-sm">
                          <div className="text-[9.5px] font-medium tracking-[0.2em] uppercase text-white/75">
                            {item.en}
                          </div>
                          <div className="text-[20px] sm:text-[23px] font-semibold tracking-[-0.025em] leading-tight">
                            {item.title}
                          </div>
                          <p className="text-[12px] text-white/85 line-clamp-1 font-normal">
                            {item.desc}
                          </p>
                        </div>
                      ) : (
                        <span className="sm:hidden text-[11px] text-white/80 truncate">{item.tag}</span>
                      )}

                      {isAct && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrimaryGo();
                          }}
                          title="선택한 공방 작업 시작하기"
                          className="shrink-0 w-10 h-10 rounded-full bg-white/22 hover:bg-white hover:text-slate-900 backdrop-blur-xl border border-white/40 flex items-center justify-center text-white transition-all cursor-pointer shadow-lg"
                        >
                          <Plus className="w-4 h-4 stroke-[2.2]" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 모바일 전용 6대 워크스페이스 빠른 버튼 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 lg:hidden shrink-0">
            {railNavItems.slice(0, 6).map((item) => {
              const IC = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  style={chipGlassStyle}
                  className={`h-10 px-3 rounded-xl flex items-center gap-2 text-left cursor-pointer ${chipBorder}`}
                >
                  <IC className="w-4 h-4 shrink-0 opacity-75" />
                  <span className="text-[12px] font-medium truncate flex-1">{item.label}</span>
                  {item.featureKey && <PlanLockPill featureKey={item.featureKey} />}
                </button>
              );
            })}
          </div>

          {/* 3) 하단 3단 컴팩트 프로스티드 글래스 Bento */}
          <section className="shrink-0 grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            {/* 위젯 1 (5칸): 다가오는 공방 일정 & 최근 작업 도안 */}
            <div style={panelGlassStyle} className={`md:col-span-5 rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${panelBorder}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold tracking-[-0.015em] inline-flex items-center gap-1.5">
                    <Calendar className={`w-3.5 h-3.5 ${muted}`} /> 다가오는 공방 일정
                  </h2>
                  <button type="button" onClick={() => onLaunchBusiness?.('quote')} className={`text-[11px] font-medium hover:underline cursor-pointer ${muted}`}>
                    견적 · 일정 →
                  </button>
                </div>

                {snap.upcomingTop.length === 0 ? (
                  <button type="button" onClick={() => onLaunchBusiness?.('quote')} style={chipGlassStyle} className={`w-full py-2.5 px-3 rounded-xl border-dashed text-center text-[11.5px] cursor-pointer ${chipBorder}`}>
                    예정된 출강·원데이 일정이 없습니다 · <span className="font-semibold underline underline-offset-2">견적서 작성</span>
                  </button>
                ) : (
                  <div className="space-y-1.5">
                    {snap.upcomingTop.slice(0, 2).map((ev) => {
                      const dd = calcDDayInfo(ev.date);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onLaunchBusiness?.('quote')}
                          style={chipGlassStyle}
                          className={`w-full px-3 py-1.5 rounded-xl text-left flex items-center justify-between gap-2 text-[11.5px] cursor-pointer ${chipBorder}`}
                        >
                          <div className="min-w-0 flex items-center gap-1.5">
                            {ev.isMajor && <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                            <span className="font-medium truncate">{ev.title}</span>
                          </div>
                          <span className="font-semibold tabular-nums text-[10.5px] px-1.5 py-0.5 rounded bg-black/[0.06] dark:bg-white/10 shrink-0">
                            {dd.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`pt-2 border-t space-y-1.5 ${divider}`}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-medium ${muted}`}>최근 작업 도안</span>
                  <div className={`flex items-center gap-2.5 font-medium ${muted}`}>
                    <button type="button" onClick={() => onLaunchBlog?.()} className="hover:underline cursor-pointer">블로그 →</button>
                    <button type="button" onClick={() => onLaunchBusiness?.('ledger')} className="hover:underline cursor-pointer">가계부 →</button>
                  </div>
                </div>
                <div className="space-y-1">
                  {recentProjects.map((p) => {
                    const cat = CRAFT_CATEGORIES.find((c) => c.id === p.category);
                    const elCnt = (p.steps || []).reduce((s, st) => s + (st.elements || []).length, 0);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onOpenProject?.(p)}
                        style={chipGlassStyle}
                        className={`w-full h-8 px-2.5 rounded-lg text-left flex items-center justify-between gap-2 text-[11.5px] cursor-pointer transition-colors ${chipBorder}`}
                      >
                        <span className="font-medium truncate">
                          {p.title} <span className={`font-normal text-[10.5px] ml-1 ${muted}`}>{cat?.label} · {elCnt}개</span>
                        </span>
                        <Layers className="w-3.5 h-3.5 shrink-0 opacity-45" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 위젯 2 (4칸): 원데이 클래스 PT & 시네마 플레이 */}
            <div style={panelGlassStyle} className={`md:col-span-4 rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${panelBorder}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold tracking-[-0.015em] inline-flex items-center gap-1.5">
                    <Presentation className={`w-3.5 h-3.5 ${muted}`} /> 원데이 클래스 플레이
                  </h2>
                  <PlanLockPill featureKey="class_console" />
                </div>
                <p className={`text-[11.5px] leading-relaxed ${muted}`}>
                  도안 슬라이드와 제작 영상을 대형 화면으로 띄워 수강생과 함께 진행하세요.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setClassPlayStyle('pt')}
                    style={classPlayStyle === 'pt' ? undefined : chipGlassStyle}
                    className={`h-8 rounded-lg text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      classPlayStyle === 'pt' ? primaryBtn : chipBorder
                    }`}
                  >
                    <Presentation className="w-3.5 h-3.5" /> PT 발표
                  </button>
                  <button
                    type="button"
                    onClick={() => setClassPlayStyle('video')}
                    style={classPlayStyle === 'video' ? undefined : chipGlassStyle}
                    className={`h-8 rounded-lg text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      classPlayStyle === 'video' ? primaryBtn : chipBorder
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> 시네마
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.())}
                  className={`w-full h-9 rounded-xl text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${primaryBtn}`}
                >
                  <span>{classPlayStyle === 'video' ? '영상 시네마 바로 띄우기' : 'PT 슬라이드 바로 띄우기'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchSocial?.()}
                  style={chipGlassStyle}
                  className={`w-full h-8 rounded-lg text-[11.5px] font-medium inline-flex items-center justify-between px-3 cursor-pointer transition-colors ${chipBorder}`}
                >
                  <span className="inline-flex items-center gap-1.5"><LayoutTemplate className="w-3.5 h-3.5 opacity-70" /> 인스타 · 릴스 홍보물</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                </button>
              </div>
            </div>

            {/* 위젯 3 (3칸): 작업 환경 세팅 */}
            <div style={panelGlassStyle} className={`md:col-span-3 rounded-[22px] p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 ${panelBorder}`}>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-semibold tracking-[-0.015em]">작업 환경 세팅</h2>
                  <span className={`text-[9.5px] font-medium tracking-wider uppercase ${muted}`}>Quick</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {quickToggles.map((tg) => {
                    const IC = tg.icon;
                    return (
                      <button key={tg.id} type="button" onClick={tg.onClick} className="flex flex-col items-center gap-1 py-0.5 cursor-pointer group">
                        <div
                          style={tg.active ? undefined : chipGlassStyle}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                            tg.active ? primaryBtn : chipBorder
                          }`}
                        >
                          <IC className="w-3.5 h-3.5" />
                        </div>
                        <span className={`text-[10.5px] font-medium leading-tight text-center ${tg.active ? '' : muted}`}>{tg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handlePrimaryGo}
                style={chipGlassStyle}
                className={`w-full h-8 rounded-xl text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${chipBorder}`}
              >
                <span>선택한 공방 열기</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
