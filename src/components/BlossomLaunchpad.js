// src/components/BlossomLaunchpad.js
// 블라썸토퍼 아틀리에 OS v14.0 — 2030 성인 여성 공방 대표님을 위한 에디토리얼 프로스티드 글래스 홈 런치패드
// - 캔디 파스텔·유치한 컬러 100% 제거 · 웜 스톤/샴페인/스모크드 글래스/세이지 에디토리얼 톤
// - 좌측 미니멀 플로팅 프로스티드 글래스 사이드바 (접기/펼치기)
// - 중앙 5대 공방 아코디언 글래스 쇼케이스 (고대비 딥 톤 소재 배경 + 화이트 타이포그래피)
// - 하단 3단 건축적 글래스 Bento 위젯 (일정·최근도안 / 원데이 PT·시네마 / 원터치 세팅)
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  Hash,
  HelpCircle,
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
  Ruler,
  ScanLine,
  Scissors,
  Star,
  Sun,
  Tv,
  Upload,
  Wallet
} from 'lucide-react';
import { CRAFT_CATEGORIES } from './BlossomCraftEngine';
import { calcDDayInfo } from './BlossomBusinessOS';
import { PlanLockPill } from './BlossomCommercialCore';

// 2030 성인 감성 3종 에디토리얼 글래스 무드 (저채도·고급 아틀리에 톤)
const EDITORIAL_MOODS = [
  {
    id: 'warm_stone',
    label: '웜 스톤',
    dot: '#C8BEB2',
    lightBg:
      'radial-gradient(ellipse 70% 55% at 12% 8%, rgba(214, 203, 189, 0.42) 0%, transparent 58%), ' +
      'radial-gradient(ellipse 65% 50% at 88% 12%, rgba(203, 210, 206, 0.35) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #F5F3EF 0%, #ECE9E2 55%, #E7E3DB 100%)',
    darkBg:
      'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(168, 148, 124, 0.14) 0%, transparent 55%), ' +
      'radial-gradient(ellipse 65% 50% at 85% 85%, rgba(100, 116, 139, 0.12) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #121213 0%, #171719 55%, #111112 100%)'
  },
  {
    id: 'sage_linen',
    label: '세이지 리넨',
    dot: '#9BA89E',
    lightBg:
      'radial-gradient(ellipse 70% 55% at 14% 10%, rgba(188, 200, 191, 0.42) 0%, transparent 58%), ' +
      'radial-gradient(ellipse 65% 50% at 86% 16%, rgba(218, 211, 198, 0.36) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #F2F4F2 0%, #E9EDE9 55%, #E5E8E4 100%)',
    darkBg:
      'radial-gradient(ellipse 70% 55% at 14% 10%, rgba(82, 110, 96, 0.18) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #101413 0%, #151A18 55%, #0F1312 100%)'
  },
  {
    id: 'smoked_slate',
    label: '스모크드 슬레이트',
    dot: '#4A515C',
    lightBg:
      'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(196, 203, 212, 0.40) 0%, transparent 58%), ' +
      'radial-gradient(ellipse 65% 50% at 85% 85%, rgba(212, 206, 198, 0.32) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #F1F2F4 0%, #E7E9ED 55%, #E2E5EA 100%)',
    darkBg:
      'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(100, 116, 139, 0.18) 0%, transparent 55%), ' +
      'linear-gradient(165deg, #0E1014 0%, #14171D 55%, #0D0F13 100%)'
  }
];

// 5대 공방 아코디언 쇼케이스 (딥 톤 건축·소재 배경 + 선명한 화이트 타이포그래피)
const CRAFT_SHOWCASE = [
  {
    id: 'glass_art',
    title: '글라스아트',
    en: 'STAINED GLASS',
    tag: '납선 · 시트지 · 1:1 SVG',
    desc: '투명 아크릴과 유리 위에 빛을 설계하는 스테인드글라스 도안',
    bg: 'radial-gradient(circle at 78% 22%, rgba(148, 197, 204, 0.28) 0%, transparent 52%), linear-gradient(155deg, #1F3338 0%, #152327 58%, #0E181B 100%)'
  },
  {
    id: 'topper',
    title: '페이퍼 토퍼',
    en: 'PAPER TOPPER',
    tag: '실루엣 · 3단 오프셋 · 3D',
    desc: '케이크·용돈·쉐이커 토퍼 설계부터 실루엣 컷팅 파일까지',
    bg: 'radial-gradient(circle at 78% 22%, rgba(214, 186, 152, 0.26) 0%, transparent 52%), linear-gradient(155deg, #332924 0%, #241C18 58%, #181310 100%)'
  },
  {
    id: 'shrinkles',
    title: '슈링클스',
    en: 'SHRINKLES LAB',
    tag: '42% 열수축 · UV레진',
    desc: '키링·그립톡·지비츠 수축 전/후 실측 계산과 A4 DIY 키트',
    bg: 'radial-gradient(circle at 78% 22%, rgba(168, 178, 204, 0.24) 0%, transparent 52%), linear-gradient(155deg, #252A36 0%, #1B1F29 58%, #13161D 100%)'
  },
  {
    id: 'jesmonite',
    title: '제스모나이트',
    en: 'JESMONITE AC100',
    tag: '2.5:1 배합 · 테라조 · 3D',
    desc: '테라조·마블 트레이 자동 계량 및 3D 실리콘 몰드 역설계',
    bg: 'radial-gradient(circle at 78% 22%, rgba(196, 190, 174, 0.24) 0%, transparent 52%), linear-gradient(155deg, #35332E 0%, #262420 58%, #1A1916 100%)'
  },
  {
    id: 'foaming_ceramic',
    title: '발포세라믹',
    en: 'FOAMING CERAMIC',
    tag: '100:38 · 누끼파츠 · 출강',
    desc: '화산석 질감 미니정원·스칸디아모스 배치 및 단체 출강 견적',
    bg: 'radial-gradient(circle at 78% 22%, rgba(198, 154, 134, 0.24) 0%, transparent 52%), linear-gradient(155deg, #3B2D27 0%, #2A1F1B 58%, #1C1512 100%)'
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
  const [moodId, setMoodId] = useState(() => {
    try { return localStorage.getItem('blossom_home_editorial_mood_v14') || 'warm_stone'; } catch (_) { return 'warm_stone'; }
  });

  const activeMood = EDITORIAL_MOODS.find((m) => m.id === moodId) || EDITORIAL_MOODS[0];
  const handleSelectMood = (id) => {
    setMoodId(id);
    try { localStorage.setItem('blossom_home_editorial_mood_v14', id); } catch (_) {}
  };

  const activeShowcaseId = CRAFT_SHOWCASE.some((c) => c.id === activeCategory)
    ? activeCategory
    : 'glass_art';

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
    .slice(0, 4);

  const railNavItems = [
    { id: 'studio', label: '도안 · CAD 설계', icon: PenTool, primary: true, onClick: () => onLaunchStudio?.() },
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
    if (startSource === 'photo_3d') return onUploadUnderlay?.();
    if (startSource === 'video') {
      onLaunchStudio?.();
      setTimeout(() => onUploadStepVideo?.(), 80);
      return;
    }
    onLaunchStudio?.();
  };

  // Architectural Frosted Glass Tokens (Neutral, Crisp, Editorial)
  const glassCard = isDark
    ? 'bg-white/[0.05] backdrop-blur-2xl border border-white/[0.10] shadow-[0_16px_44px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.10)]'
    : 'bg-white/68 backdrop-blur-2xl border border-white/85 shadow-[0_12px_36px_rgba(28,25,23,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-black/[0.04]';
  const glassItem = isDark
    ? 'bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-stone-100'
    : 'bg-white/75 hover:bg-white border border-black/[0.06] text-[#1C1917]';
  const primaryBtn = isDark
    ? 'bg-[#F5F3EF] hover:bg-white text-[#141414] border-transparent font-bold shadow-sm'
    : 'bg-[#1C1917] hover:bg-[#2E2A27] text-white border-transparent font-bold shadow-sm';
  const muted = isDark ? 'text-stone-400' : 'text-[#706B66]';
  const divider = isDark ? 'border-white/[0.08]' : 'border-black/[0.06]';

  return (
    <div
      className={`h-full w-full overflow-y-auto overscroll-y-contain relative ${isDark ? 'text-[#F5F3EF]' : 'text-[#1C1917]'}`}
      style={{
        WebkitOverflowScrolling: 'touch',
        backgroundImage: isDark ? activeMood.darkBg : activeMood.lightBg
      }}
    >
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-5 pb-24 md:pb-10 flex flex-col lg:flex-row gap-4 items-stretch">

        {/* [좌측] 미니멀 프로스티드 글래스 사이드바 */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 rounded-[24px] p-3 transition-all duration-300 ${glassCard} ${
            railExpanded ? 'w-[224px]' : 'w-[72px] items-center'
          }`}
        >
          <div className={`flex items-center ${railExpanded ? 'justify-between px-1.5' : 'justify-center'} pb-3 mb-2.5 border-b ${divider}`}>
            {railExpanded && (
              <span className={`text-[10.5px] font-mono font-bold tracking-[0.18em] uppercase ${muted}`}>WORKSPACE</span>
            )}
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              title={railExpanded ? '사이드바 접기' : '사이드바 펼치기'}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${isDark ? 'hover:bg-white/10 text-stone-300' : 'hover:bg-black/[0.05] text-stone-600'}`}
            >
              {railExpanded ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-1 w-full">
            {railNavItems.map((item) => {
              const IC = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  title={item.label}
                  className={`w-full h-10 rounded-xl flex items-center gap-2.5 transition-all cursor-pointer ${
                    railExpanded ? 'px-3 justify-between' : 'justify-center px-0'
                  } ${
                    item.primary
                      ? primaryBtn
                      : isDark
                      ? 'hover:bg-white/[0.08] text-stone-200'
                      : 'hover:bg-black/[0.045] text-[#2B2724]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <IC className="w-[17px] h-[17px] shrink-0" />
                    {railExpanded && <span className="text-[12.5px] font-semibold truncate">{item.label}</span>}
                  </span>
                  {railExpanded && (
                    <span className="shrink-0 flex items-center">
                      {item.badge ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#B5525C] text-white text-[10px] font-mono font-bold leading-none">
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

          <div className={`pt-2.5 mt-2.5 border-t space-y-1 w-full ${divider}`}>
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
                  className={`w-full h-9 rounded-xl flex items-center gap-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    railExpanded ? 'px-3' : 'justify-center'
                  } ${isDark ? 'hover:bg-white/[0.08] text-stone-300' : 'hover:bg-black/[0.04] text-[#4A4540]'}`}
                >
                  <IC className="w-4 h-4 shrink-0 opacity-75" />
                  {railExpanded && <span className="truncate">{u.label}</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* [우측 메인 스테이지] */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* 상단 에디토리얼 글래스 헤더 + 핵심 지표 3종 */}
          <section className={`rounded-[24px] px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 ${glassCard}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={`text-[10.5px] font-mono font-bold tracking-[0.18em] uppercase ${muted}`}>
                  BLOSSOM ATELIER OS
                </span>
                <span className={`w-px h-3 ${isDark ? 'bg-white/15' : 'bg-black/15'}`} />
                <div className="inline-flex items-center gap-1.5">
                  {EDITORIAL_MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      title={`배경 톤: ${m.label}`}
                      onClick={() => handleSelectMood(m.id)}
                      className={`w-3.5 h-3.5 rounded-full border border-black/15 cursor-pointer transition-transform ${
                        moodId === m.id ? 'scale-125 ring-2 ring-[#1C1917] dark:ring-white ring-offset-1' : 'opacity-65 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: m.dot }}
                    />
                  ))}
                </div>
              </div>
              <h1 className="text-[20px] sm:text-[23px] font-bold tracking-tight leading-snug">
                오늘의 아틀리에 워크스페이스
              </h1>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-sb pb-0.5 shrink-0">
              <button type="button" onClick={() => onLaunchBusiness?.('ledger')} className={`shrink-0 h-12 px-4 rounded-2xl text-left flex items-center gap-3 cursor-pointer transition-colors ${glassItem}`}>
                <Wallet className={`w-4 h-4 shrink-0 ${muted}`} />
                <div>
                  <div className={`text-[10px] font-medium leading-none ${muted}`}>이달 순수익</div>
                  <div className="font-mono text-[13.5px] font-bold mt-1">{Number(snap.monthNet || 0).toLocaleString()}원</div>
                </div>
              </button>

              <button type="button" onClick={() => onLaunchBusiness?.('quote')} className={`shrink-0 h-12 px-4 rounded-2xl text-left flex items-center gap-3 cursor-pointer transition-colors ${glassItem}`}>
                <Calendar className={`w-4 h-4 shrink-0 ${muted}`} />
                <div>
                  <div className={`text-[10px] font-medium leading-none ${muted}`}>클래스 · 출강</div>
                  <div className="font-mono text-[13.5px] font-bold mt-1">{snap.monthClassCount}회</div>
                </div>
              </button>

              <button type="button" onClick={() => onLaunchBusiness?.('inventory')} className={`shrink-0 h-12 px-4 rounded-2xl text-left flex items-center gap-3 cursor-pointer transition-colors ${snap.lowStockCount > 0 ? 'bg-[#B5525C]/10 border border-[#B5525C]/30 text-[#993B45] dark:text-rose-300' : glassItem}`}>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-[10px] font-medium leading-none opacity-80">부족 재고</div>
                  <div className="font-mono text-[13.5px] font-bold mt-1">{snap.lowStockCount}건</div>
                </div>
              </button>
            </div>
          </section>

          {/* [중앙 시그니처] 5대 공방 아코디언 글래스 쇼케이스 (고대비 딥 톤 + 화이트 타이포) */}
          <section className={`rounded-[24px] p-4 sm:p-5 space-y-3.5 ${glassCard}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-[14px] font-bold tracking-tight">5대 공방 스튜디오</h2>
                <span className={`text-[11.5px] ${muted}`}>품목을 선택하면 즉시 작업 모드로 확장됩니다</span>
              </div>
              <button
                type="button"
                onClick={() => onImportJson?.()}
                className={`h-8 px-3 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${glassItem}`}
              >
                <Upload className="w-3.5 h-3.5" /> 파일 열기
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:h-[264px]">
              {CRAFT_SHOWCASE.map((item) => {
                const isAct = activeShowcaseId === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectCategory?.(item.id)}
                    onKeyDown={(e) => { if (e.key === 'Enter') onSelectCategory?.(item.id); }}
                    style={{ background: item.bg }}
                    className={`relative rounded-[22px] overflow-hidden border border-white/15 cursor-pointer transition-all duration-500 ease-out flex flex-col justify-between text-white ${
                      isAct
                        ? 'sm:flex-[3.5] min-h-[216px] p-5 shadow-[0_18px_42px_rgba(0,0,0,0.22)]'
                        : 'sm:flex-[0.65] min-h-[52px] p-3.5 opacity-80 hover:opacity-100 hover:sm:flex-[0.82]'
                    }`}
                  >
                    {/* 미세한 상단 유리 반사광 */}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.10] via-transparent to-black/30" />

                    {/* 상단 태그 & 시작 방식 */}
                    <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                      {isAct ? (
                        <span className="px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-[10.5px] font-medium text-white/90">
                          {item.tag}
                        </span>
                      ) : (
                        <span className="sm:hidden text-[13px] font-bold">{item.title}</span>
                      )}
                      {isAct && (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {[
                            { id: 'blank', l: '새 백지' },
                            { id: 'trace', l: '스케치·PDF' },
                            { id: 'cutout', l: '사진 누끼' }
                          ].map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setStartSource(s.id)}
                              className={`h-7 px-2.5 rounded-full text-[10.5px] font-semibold backdrop-blur-md border cursor-pointer transition-all ${
                                startSource === s.id
                                  ? 'bg-white text-[#1C1917] border-white'
                                  : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/20'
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
                          className="text-[12.5px] font-semibold tracking-[0.12em] text-white/85 whitespace-nowrap"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          {item.title}
                        </span>
                      </div>
                    )}

                    {/* 하단 타이틀 + 원형 '+' 글래스 버튼 */}
                    <div className="relative z-10 flex items-end justify-between gap-3">
                      {isAct ? (
                        <div className="space-y-1 min-w-0">
                          <div className="text-[10px] font-mono tracking-[0.2em] uppercase text-white/60">
                            {item.en}
                          </div>
                          <div className="text-[22px] sm:text-[26px] font-bold tracking-tight leading-none">
                            {item.title}
                          </div>
                          <p className="text-[12px] text-white/75 line-clamp-1 pt-0.5 font-normal">
                            {item.desc}
                          </p>
                        </div>
                      ) : (
                        <span className="sm:hidden text-[11px] text-white/65 truncate">{item.tag}</span>
                      )}

                      {isAct && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrimaryGo();
                          }}
                          title="선택한 공방 작업 시작하기"
                          className="shrink-0 w-11 h-11 rounded-full bg-white/15 hover:bg-white hover:text-[#1C1917] backdrop-blur-xl border border-white/30 flex items-center justify-center text-white transition-all cursor-pointer"
                        >
                          <Plus className="w-5 h-5 stroke-[2]" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 모바일 전용 6대 워크스페이스 빠른 버튼 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 lg:hidden">
            {railNavItems.slice(0, 6).map((item) => {
              const IC = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`h-11 px-3 rounded-xl flex items-center gap-2 text-left cursor-pointer ${glassItem}`}
                >
                  <IC className="w-4 h-4 shrink-0 opacity-75" />
                  <span className="text-[12px] font-semibold truncate flex-1">{item.label}</span>
                  {item.featureKey && <PlanLockPill featureKey={item.featureKey} />}
                </button>
              );
            })}
          </div>

          {/* 하단 3단 건축적 글래스 Bento 위젯 */}
          <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            {/* 위젯 1 (5칸): 다가오는 공방 일정 & 최근 작업 도안 */}
            <div className={`md:col-span-5 rounded-[24px] p-5 space-y-4 ${glassCard}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-bold inline-flex items-center gap-1.5">
                  <Calendar className={`w-4 h-4 ${muted}`} /> 다가오는 공방 일정
                </h2>
                <button type="button" onClick={() => onLaunchBusiness?.('quote')} className={`text-[11.5px] font-semibold hover:underline cursor-pointer ${muted}`}>
                  견적 · 일정 →
                </button>
              </div>

              {snap.upcomingTop.length === 0 ? (
                <button type="button" onClick={() => onLaunchBusiness?.('quote')} className={`w-full py-4 px-3.5 rounded-2xl border-dashed text-center text-[12px] leading-relaxed cursor-pointer ${glassItem}`}>
                  예정된 출강·원데이 일정이 없습니다.
                  <span className={`block font-semibold mt-0.5 ${muted}`}>출강 견적서 작성하기 →</span>
                </button>
              ) : (
                <div className="space-y-2">
                  {snap.upcomingTop.map((ev) => {
                    const dd = calcDDayInfo(ev.date);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onLaunchBusiness?.('quote')}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 text-[12px] cursor-pointer ${glassItem}`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate flex items-center gap-1">
                            {ev.isMajor && <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-600 shrink-0" />}
                            <span className="truncate">{ev.title}</span>
                          </div>
                          <div className={`text-[10.5px] font-mono mt-0.5 ${muted}`}>{ev.date} · {ev.craft}</div>
                        </div>
                        <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-md bg-black/[0.06] dark:bg-white/10 shrink-0">
                          {dd.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className={`pt-3 border-t space-y-2 ${divider}`}>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className={`font-semibold ${muted}`}>최근 작업 도안</span>
                  <div className={`flex items-center gap-2.5 font-semibold ${muted}`}>
                    <button type="button" onClick={() => onLaunchBlog?.()} className="hover:underline cursor-pointer">블로그 →</button>
                    <button type="button" onClick={() => onLaunchBusiness?.('ledger')} className="hover:underline cursor-pointer">가계부 →</button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {recentProjects.map((p) => {
                    const cat = CRAFT_CATEGORIES.find((c) => c.id === p.category);
                    const elCnt = (p.steps || []).reduce((s, st) => s + (st.elements || []).length, 0);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onOpenProject?.(p)}
                        className={`w-full h-10 px-3 rounded-xl text-left flex items-center justify-between gap-2 text-[12px] cursor-pointer transition-colors ${glassItem}`}
                      >
                        <span className="font-semibold truncate">{p.title} <span className={`font-normal text-[11px] ml-1 ${muted}`}>{cat?.label} · {elCnt}개</span></span>
                        <Layers className="w-3.5 h-3.5 shrink-0 opacity-50" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 위젯 2 (4칸): 원데이 클래스 PT & 시네마 플레이 */}
            <div className={`md:col-span-4 rounded-[24px] p-5 flex flex-col justify-between gap-4 ${glassCard}`}>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold inline-flex items-center gap-1.5">
                    <Presentation className={`w-4 h-4 ${muted}`} /> 원데이 클래스 플레이
                  </h2>
                  <PlanLockPill featureKey="class_console" />
                </div>
                <p className={`text-[12px] leading-relaxed ${muted}`}>
                  수업 화면에 도안 슬라이드와 제작 영상을 대형 화면으로 띄워 수강생과 함께 진행하세요.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setClassPlayStyle('pt')}
                    className={`h-10 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      classPlayStyle === 'pt' ? primaryBtn : glassItem
                    }`}
                  >
                    <Presentation className="w-3.5 h-3.5" /> PT 발표
                  </button>
                  <button
                    type="button"
                    onClick={() => setClassPlayStyle('video')}
                    className={`h-10 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      classPlayStyle === 'video' ? primaryBtn : glassItem
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> 시네마
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.())}
                  className={`w-full h-10 rounded-xl text-[12.5px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${primaryBtn}`}
                >
                  <span>{classPlayStyle === 'video' ? '영상 시네마 바로 띄우기' : 'PT 슬라이드 바로 띄우기'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchSocial?.()}
                  className={`w-full h-10 rounded-xl text-[12px] font-semibold inline-flex items-center justify-between px-3.5 cursor-pointer transition-colors ${glassItem}`}
                >
                  <span className="inline-flex items-center gap-2"><LayoutTemplate className="w-3.5 h-3.5 opacity-70" /> 인스타 · 릴스 홍보물 만들기</span>
                  <ChevronRight className="w-4 h-4 opacity-50" />
                </button>
              </div>
            </div>

            {/* 위젯 3 (3칸): 간편 작업 세팅 */}
            <div className={`md:col-span-3 rounded-[24px] p-5 flex flex-col justify-between gap-4 ${glassCard}`}>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13.5px] font-bold">작업 환경 세팅</h2>
                  <span className={`text-[9.5px] font-mono ${muted}`}>QUICK</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {quickToggles.map((tg) => {
                    const IC = tg.icon;
                    return (
                      <button key={tg.id} type="button" onClick={tg.onClick} className="flex flex-col items-center gap-1.5 py-0.5 group cursor-pointer">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                            tg.active ? primaryBtn : glassItem
                          }`}
                        >
                          <IC className="w-4 h-4" />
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
                className={`w-full h-10 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${glassItem}`}
              >
                <span>선택한 공방 바로 열기</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
