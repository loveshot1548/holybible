// src/components/BlossomLaunchpad.js
// 블라썸토퍼 공방 아틀리에 OS v11.0 — 상용 SaaS급 반응형 에디토리얼 홈 (모바일/태블릿/데스크톱 제로 겹침 · 관성 스크롤)
import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  ChevronRight,
  Film,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  Hash,
  HelpCircle,
  Layers,
  LayoutTemplate,
  Moon,
  PenTool,
  Play,
  Presentation,
  Printer,
  Ruler,
  ScanLine,
  Scissors,
  Star,
  Sun,
  Tv,
  Upload,
  Video,
  Wallet
} from 'lucide-react';
import { CRAFT_CATEGORIES } from './BlossomCraftEngine';
import { calcDDayInfo } from './BlossomBusinessOS';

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
  onUploadCustomTexture,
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

  const snap = businessSnapshot || {
    monthIncome: 0, monthExpense: 0, monthNet: 0, monthClassCount: 0,
    lowStockCount: 0, upcomingCount: 0, upcomingTop: [], majorDDays: [], nextSeason: null
  };

  const recentProjects = [...projects]
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 4);

  const modeCards = [
    { id: 'studio', title: '도안 · CAD 설계', sub: '벡터 · 손떨림보정 · 3D', icon: PenTool, tone: isDark ? 'bg-[#C47B6A]/20 text-[#E6A99A]' : 'bg-[#FAF0EC] text-[#B86A59]', onClick: () => onLaunchStudio?.() },
    { id: 'business', title: '경영 · 달력 · 칸반', sub: '일정 · 가계부 · 재고', icon: BarChart3, tone: isDark ? 'bg-[#7A9480]/20 text-[#AEC5B3]' : 'bg-[#EFF4F0] text-[#5B7561]', onClick: () => onLaunchBusiness?.('dashboard') },
    { id: 'blog', title: '네이버 블로그', sub: 'SEO 진단 · 서식 복사', icon: BookOpen, tone: isDark ? 'bg-[#B88B58]/20 text-[#DEC098]' : 'bg-[#FAF4EA] text-[#9A7042]', onClick: () => onLaunchBlog?.() },
    { id: 'trace', title: '벡터인식 · 누끼', sub: '스케치 · PDF · 사진배치', icon: ScanLine, tone: isDark ? 'bg-[#A8767E]/20 text-[#DDB2B9]' : 'bg-[#F9EFF1] text-[#A25C68]', onClick: () => onLaunchTrace?.() },
    { id: 'class_pt', title: '원데이 클래스', sub: 'PT 발표 · 영상 시네마', icon: Presentation, tone: isDark ? 'bg-[#868B9C]/20 text-[#C3C7D4]' : 'bg-[#F1F2F6] text-[#5B6073]', onClick: () => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.()) },
    { id: 'social', title: '브랜드 홍보물', sub: '인스타·블로그·쿠폰·배너', icon: LayoutTemplate, tone: isDark ? 'bg-[#C47B6A]/20 text-[#E6A99A]' : 'bg-[#FAF0EC] text-[#B86A59]', onClick: () => onLaunchSocial?.() }
  ];

  const quickToggles = [
    { id: 'dark', label: isDark ? '다크 테마' : '라이트 테마', active: isDark, icon: isDark ? Moon : Sun, onClick: onToggleTheme },
    { id: 'easy', label: easyMode ? '쉬운 모드' : '일러스트', active: easyMode, icon: HelpCircle, onClick: onToggleEasyMode },
    { id: 'mirror', label: mirrorMode !== 'none' ? '대칭 켜짐' : '좌우 대칭', active: mirrorMode !== 'none', icon: FlipHorizontal2, onClick: onToggleMirror },
    { id: 'dim', label: '치수 표기', active: showDimensions, icon: Ruler, onClick: onToggleDimensions },
    { id: 'num', label: '파트 번호', active: showPartNumbers, icon: Hash, onClick: onTogglePartNumbers },
    { id: 'grid', label: '모눈 격자', active: boardGrid, icon: Grid, onClick: onToggleGrid }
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

  const bgMain = isDark ? 'bg-[#141210] text-[#F4EFEA]' : 'bg-[#F7F3ED] text-[#2C2623]';
  const surface = isDark ? 'bg-[#1C1917] border-white/[0.08]' : 'bg-[#FFFDF9] border-[#E6DDD3] shadow-[0_2px_10px_rgba(44,38,35,0.035)]';
  const tileCls = isDark ? 'bg-[#24201D] border-white/[0.07] hover:border-[#C47B6A]/55' : 'bg-[#FAF6F0] border-[#E9E0D6] hover:border-[#C47B6A]/50 hover:bg-[#FFFFFF]';
  const muted = isDark ? 'text-[#A3978F]' : 'text-[#786C65]';
  const activeDark = isDark ? 'bg-[#F4EFEA] text-[#2C2623] border-transparent font-bold' : 'bg-[#3A322E] text-[#FFFFFF] border-transparent font-bold';
  const activeAccent = 'bg-[#C47B6A] hover:bg-[#B26A59] text-white border-transparent font-bold';
  const idlePill = isDark ? 'bg-[#24201D] text-[#E6DFD8] border-white/[0.09] hover:bg-[#2E2925]' : 'bg-[#F3ECE4] text-[#4E443E] border-[#E6DDD3] hover:bg-[#EAE1D6]';

  return (
    <div
      className={`h-full w-full overflow-y-auto overscroll-y-contain ${bgMain}`}
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div className="max-w-[1360px] w-full mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 pb-24 md:pb-8 space-y-4">
        {/* 1. 에디토리얼 아틀리에 히어로 + 라이브 공방 지표 + 6대 핵심 워크스페이스 */}
        <section className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${surface}`}>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold tracking-[0.14em] uppercase text-[#C47B6A]">
                BLOSSOM TOPPER CRAFT ATELIER OS
              </div>
              <h1 className="text-[19px] sm:text-[22px] font-extrabold tracking-tight leading-snug break-keep">
                오늘 어떤 공방 작업을 시작할까요?
              </h1>
            </div>

            {/* 실시간 공방 브리핑 지표 (터치하기 편한 가로 스와이프 칩) */}
            <div className="flex items-center gap-2 overflow-x-auto no-sb pb-0.5">
              <button type="button" onClick={() => onLaunchBusiness?.('dashboard')} className={`shrink-0 h-10 px-3.5 rounded-xl border text-[12px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${idlePill}`}>
                <Wallet className="w-4 h-4 text-[#C47B6A]" />
                <span className={muted}>이달 순수익</span>
                <strong className="font-mono">{snap.monthNet.toLocaleString()}원</strong>
              </button>
              <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`shrink-0 h-10 px-3.5 rounded-xl border text-[12px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${idlePill}`}>
                <Calendar className="w-4 h-4 text-[#6E8974]" />
                <span className={muted}>클래스 · 출강</span>
                <strong className="font-mono">{snap.monthClassCount}회</strong>
              </button>
              <button type="button" onClick={() => onLaunchBusiness?.('inventory')} className={`shrink-0 h-10 px-3.5 rounded-xl border text-[12px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${snap.lowStockCount > 0 ? 'bg-rose-500/10 border-rose-500/30 text-[#B5525C] dark:text-rose-300' : idlePill}`}>
                <AlertTriangle className="w-4 h-4" />
                <span>부족 재고</span>
                <strong className="font-mono">{snap.lowStockCount}건</strong>
              </button>
              {snap.nextSeason && (
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`shrink-0 h-10 px-3.5 rounded-xl border text-[12px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${idlePill}`}>
                  <span className={muted}>{snap.nextSeason.label}</span>
                  <strong className="font-mono text-[#B26A59]">D-{snap.nextSeason.dday}</strong>
                </button>
              )}
            </div>
          </div>

          {/* 6대 핵심 워크스페이스 런처 (모바일 2열 / 태블릿 3열 / 데스크톱 6열, 최소 높이 68px) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {modeCards.map((mc) => {
              const IC = mc.icon;
              return (
                <button
                  key={mc.id}
                  type="button"
                  onClick={mc.onClick}
                  className={`group min-h-[68px] rounded-2xl border p-3 text-left flex items-center gap-3 transition-all duration-150 active:scale-[0.98] cursor-pointer ${tileCls}`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${mc.tone}`}>
                    <IC className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-bold leading-tight truncate">{mc.title}</div>
                    <div className={`text-[11px] leading-tight truncate mt-1 ${muted}`}>{mc.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. 하단 3단 반응형 Bento 카드 (절대 높이 강제 축소/겹침 없음!) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Column 1 (5칸): 새 도안 빠른 시작 (품목 선택 · 시작 소스 · CTA) */}
          <div className={`lg:col-span-5 rounded-2xl border p-4 sm:p-5 space-y-4 ${surface}`}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-extrabold">작업 품목 선택</h2>
                <span className={`text-[11px] font-medium ${muted}`}>7대 공방 독립 스펙</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CRAFT_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory?.(cat.id)}
                    className={`h-9 px-3.5 rounded-xl border text-[12.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${activeCategory === cat.id ? activeDark : idlePill}`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="space-y-2">
                <span className={`text-[11.5px] font-bold block ${muted}`}>시작 방식</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'blank', l: '새 백지', ic: PenTool },
                    { id: 'trace', l: '스케치·PDF', ic: ScanLine },
                    { id: 'cutout', l: '사진 누끼', ic: Scissors },
                    { id: 'video', l: '영상 연결', ic: Video }
                  ].map((s) => {
                    const IC = s.ic;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStartSource(s.id)}
                        className={`h-10 px-2.5 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${startSource === s.id ? activeAccent : idlePill}`}
                      >
                        <IC className="w-3.5 h-3.5 shrink-0" />
                        <span>{s.l}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className={`text-[11.5px] font-bold block ${muted}`}>원데이 클래스 플레이</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => setClassPlayStyle('pt')} className={`h-10 px-2.5 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${classPlayStyle === 'pt' ? activeDark : idlePill}`}>
                    <Presentation className="w-3.5 h-3.5" /> PT 발표
                  </button>
                  <button type="button" onClick={() => setClassPlayStyle('video')} className={`h-10 px-2.5 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${classPlayStyle === 'video' ? activeDark : idlePill}`}>
                    <Play className="w-3.5 h-3.5 fill-current" /> 시네마
                  </button>
                </div>
                <button type="button" onClick={() => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.())} className={`w-full h-10 rounded-xl border text-[12px] font-bold cursor-pointer ${idlePill}`}>
                  {classPlayStyle === 'video' ? '영상 시네마 바로 띄우기' : 'PT 슬라이드 바로 띄우기'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2 pt-1">
              <button type="button" onClick={handlePrimaryGo} className={`col-span-8 h-11 rounded-xl text-[13px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${activeAccent}`}>
                <span>도안 작업 시작하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => onImportJson?.()} className={`col-span-4 h-11 rounded-xl border text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${idlePill}`}>
                <Upload className="w-4 h-4" /> 파일 열기
              </button>
            </div>
          </div>

          {/* Column 2 (4칸): 다가오는 공방 일정 · D-Day & 최근 도안 */}
          <div className={`lg:col-span-4 rounded-2xl border p-4 sm:p-5 space-y-4 ${surface}`}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-extrabold inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#C47B6A]" /> 다가오는 공방 일정 · D-Day
                </h2>
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className="text-[12px] font-bold text-[#C47B6A] hover:underline cursor-pointer whitespace-nowrap">
                  달력 · 칸반 →
                </button>
              </div>

              {snap.upcomingTop.length === 0 ? (
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`w-full py-5 px-4 rounded-xl border border-dashed text-center text-[12.5px] leading-relaxed cursor-pointer ${idlePill}`}>
                  예정된 일정이 없습니다.
                  <span className="block font-bold text-[#C47B6A] mt-1">달력에서 원데이 · 출강 등록하기 →</span>
                </button>
              ) : (
                <div className="space-y-2">
                  {snap.upcomingTop.map((ev) => {
                    const dd = calcDDayInfo(ev.date);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onLaunchBusiness?.('calendar')}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-[12px] cursor-pointer ${idlePill}`}
                        style={{ borderLeft: `4px solid ${ev.color || '#C47B6A'}` }}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate flex items-center gap-1">
                            {ev.isMajor && <Star className="w-3.5 h-3.5 text-[#B45309] fill-[#B45309] shrink-0" />}
                            <span className="truncate">{ev.title}</span>
                          </div>
                          <div className={`text-[11px] font-mono mt-0.5 ${muted}`}>{ev.date} · {ev.craft} · {ev.headcount}명</div>
                        </div>
                        <span className="font-mono font-extrabold text-[11px] shrink-0 px-2 py-1 rounded-lg" style={{ color: dd.urgent ? '#B5525C' : (ev.color || '#C47B6A'), backgroundColor: `${ev.color || '#C47B6A'}18` }}>
                          {dd.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`pt-3.5 border-t space-y-2.5 ${isDark ? 'border-white/[0.08]' : 'border-[#EBE2D8]'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[12px] font-bold ${muted}`}>최근 작업 도안</span>
                <div className="flex items-center gap-3 text-[12px] font-bold">
                  <button type="button" onClick={() => onLaunchBlog?.()} className="text-[#6E8974] hover:underline cursor-pointer">블로그 →</button>
                  <button type="button" onClick={() => onLaunchBusiness?.('ledger')} className="text-[#C47B6A] hover:underline cursor-pointer">가계부 →</button>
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
                      className={`w-full h-11 px-3.5 rounded-xl border text-left flex items-center justify-between gap-2 text-[12.5px] cursor-pointer ${idlePill}`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="font-bold truncate">{p.title}</span>
                        <span className={`text-[11px] shrink-0 ${muted}`}>{cat?.label} · {elCnt}개</span>
                      </div>
                      <Layers className="w-4 h-4 text-[#C47B6A] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 3 (3칸): 간편 작업 세팅 & 공방 빠른 도구 */}
          <div className={`lg:col-span-3 rounded-2xl border p-4 sm:p-5 space-y-4 ${surface}`}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-extrabold">간편 작업 세팅</h2>
                <span className={`text-[10px] font-mono ${muted}`}>ONE-TOUCH</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {quickToggles.map((tg) => {
                  const IC = tg.icon;
                  return (
                    <button key={tg.id} type="button" onClick={tg.onClick} className="flex flex-col items-center gap-1.5 py-1 group cursor-pointer">
                      <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-all ${tg.active ? activeDark : idlePill}`}>
                        <IC className="w-4.5 h-4.5" />
                      </div>
                      <span className={`text-[11px] font-bold leading-tight text-center ${tg.active ? '' : muted}`}>{tg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`pt-3.5 border-t space-y-1.5 ${isDark ? 'border-white/[0.08]' : 'border-[#EBE2D8]'}`}>
              {[
                { label: '포토샵급 사진 누끼 · 배치', icon: Scissors, onClick: onLaunchCutout },
                { label: localFolderName ? `PC 폴더: ${localFolderName}` : 'PC 로컬 폴더 연결', icon: FolderOpen, onClick: onConnectPcFolder },
                { label: 'A4 1:1 실측 PDF 출력', icon: Printer, onClick: onOpenA4Print },
                { label: '공방 단독 송출 콘솔', icon: Tv, onClick: onLaunchMedia }
              ].map((item) => {
                const IC = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className={`w-full h-10 px-3 rounded-xl flex items-center justify-between text-[12px] font-bold transition-colors cursor-pointer ${isDark ? 'hover:bg-white/[0.06]' : 'hover:bg-[#F3ECE4]'}`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <IC className="w-4 h-4 text-[#C47B6A] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 ${muted}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
