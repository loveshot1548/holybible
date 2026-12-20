// src/components/BlossomLaunchpad.js
// 블라썸토퍼 1인 공방 올인원 OS v9.0 — PC 제로-스크롤 1화면 Bento 대시보드 · 모던 글로벌 SaaS 뉴트럴+코발트 팔레트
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
    .slice(0, 3);

  // 글로벌 SaaS 6대 핵심 워크스페이스 카드 (세련된 멀티 소프트 컬러 — 녹색 일색 탈피!)
  const modeCards = [
    { id: 'studio', title: '도안 · CAD 설계', sub: '벡터 · 3D · 제조스펙', icon: PenTool, iconBg: isDark ? 'bg-blue-500/20 text-blue-300' : 'bg-[#EFF6FF] text-[#2563EB]', onClick: () => onLaunchStudio?.() },
    { id: 'business', title: '경영·달력·칸반', sub: '드래그일정 · 가계부 · 재고', icon: BarChart3, iconBg: isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-[#EEF2FF] text-[#4F46E5]', onClick: () => onLaunchBusiness?.('dashboard') },
    { id: 'blog', title: '네이버 블로그', sub: '기본폼잠금 · 그대로복사', icon: BookOpen, iconBg: isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#ECFDF5] text-[#059669]', onClick: () => onLaunchBlog?.() },
    { id: 'trace', title: '벡터인식 · 누끼', sub: '스케치·PDF · 사진배치', icon: ScanLine, iconBg: isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-[#FFFBEB] text-[#B45309]', onClick: () => onLaunchTrace?.() },
    { id: 'class_pt', title: '원데이 클래스', sub: 'PT 발표 · 영상 시네마', icon: Presentation, iconBg: isDark ? 'bg-violet-500/20 text-violet-300' : 'bg-[#F5F3FF] text-[#7C3AED]', onClick: () => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.()) },
    { id: 'social', title: '인스타 릴스·피드', sub: '9:16 · 4:5 원터치 컷팅', icon: Film, iconBg: isDark ? 'bg-rose-500/20 text-rose-300' : 'bg-[#FFF1F2] text-[#BE123C]', onClick: () => onLaunchSocial?.() }
  ];

  const quickToggles = [
    { id: 'dark', label: isDark ? '다크 모드' : '라이트 모드', active: isDark, icon: isDark ? Moon : Sun, onClick: onToggleTheme },
    { id: 'easy', label: easyMode ? '쉬운 모드' : '전문가 모드', active: easyMode, icon: HelpCircle, onClick: onToggleEasyMode },
    { id: 'mirror', label: mirrorMode !== 'none' ? '대칭 ON' : '좌우 대칭', active: mirrorMode !== 'none', icon: FlipHorizontal2, onClick: onToggleMirror },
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

  const bgMain = isDark ? 'bg-[#0C0D10] text-[#F4F4F5]' : 'bg-[#F8F9FB] text-[#111827]';
  const heroBg = isDark ? 'bg-[#14161B] border-white/[0.08]' : 'bg-[#FFFFFF] border-[#E5E7EB] shadow-[0_1px_8px_rgba(15,23,42,0.03)]';
  const cardCls = isDark ? 'bg-[#1A1D24] border-white/[0.07] hover:border-[#3B6CE7]/60' : 'bg-[#F9FAFB] border-[#E5E7EB] hover:border-[#2563EB]/45 hover:bg-[#FFFFFF]';
  const panelCls = isDark ? 'bg-[#14161B] border-white/[0.08]' : 'bg-[#FFFFFF] border-[#E5E7EB] shadow-[0_1px_6px_rgba(15,23,42,0.025)]';
  const muted = isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]';
  const activeDark = isDark ? 'bg-[#F4F4F5] text-[#111827] border-transparent font-bold' : 'bg-[#18181B] text-[#FFFFFF] border-transparent font-bold';
  const activeBlue = 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border-transparent font-bold';
  const idlePill = isDark ? 'bg-[#1C1F26] text-[#D4D4D8] border-white/[0.08] hover:bg-[#242832]' : 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB] hover:bg-[#E5E7EB]/70';

  return (
    <div className={`h-full w-full overflow-y-auto lg:overflow-hidden flex flex-col ${bgMain}`}>
      <div className="flex-1 min-h-0 max-w-[1380px] w-full mx-auto px-3.5 sm:px-5 py-3 sm:py-3.5 flex flex-col gap-3">
        {/* 1. 상단 워크스페이스 헤더 + 실시간 경영·D-Day 브리핑 + 6대 워크스페이스 카드 */}
        <section className={`shrink-0 rounded-2xl border p-4 sm:p-4.5 space-y-3 ${heroBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h1 className="text-[18px] sm:text-[20px] font-extrabold tracking-tight leading-snug">
                블라썸 공방 올인원 OS · 오늘 어떤 작업을 시작할까요?
              </h1>
              <p className={`text-[11.5px] mt-0.5 ${muted}`}>
                CAD 도안 설계 · 누끼·벡터화 · 네이버 블로그 · Jira 일정·가계부 · 원데이 PT · 인스타 릴스 원스톱 플랫폼
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => onLaunchBusiness?.('dashboard')} className={`px-3 py-1.5 rounded-xl border text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${idlePill}`}>
                <Wallet className="w-3.5 h-3.5 text-[#2563EB]" />
                <span className={muted}>이달 순수익</span>
                <strong className="font-mono">{snap.monthNet.toLocaleString()}원</strong>
              </button>
              <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`px-3 py-1.5 rounded-xl border text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${idlePill}`}>
                <Calendar className="w-3.5 h-3.5 text-[#4F46E5]" />
                <span className={muted}>클래스·출강</span>
                <strong className="font-mono">{snap.monthClassCount}회</strong>
              </button>
              <button type="button" onClick={() => onLaunchBusiness?.('inventory')} className={`px-3 py-1.5 rounded-xl border text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${snap.lowStockCount > 0 ? 'bg-rose-500/10 border-rose-500/25 text-[#BE123C] dark:text-rose-300' : idlePill}`}>
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>부족 재고</span>
                <strong className="font-mono">{snap.lowStockCount}건</strong>
              </button>
              {snap.nextSeason && (
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`hidden xl:inline-flex px-3 py-1.5 rounded-xl border text-[11px] items-center gap-1.5 cursor-pointer ${idlePill}`}>
                  <span className={muted}>{snap.nextSeason.label}</span>
                  <strong className="font-mono text-[#B45309] dark:text-amber-300">D-{snap.nextSeason.dday}</strong>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {modeCards.map((mc) => {
              const IC = mc.icon;
              return (
                <button key={mc.id} type="button" onClick={mc.onClick} className={`group rounded-xl border px-3 py-2.5 text-left flex items-center gap-2.5 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${cardCls}`}>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${mc.iconBg}`}>
                    <IC className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold truncate">{mc.title}</div>
                    <div className={`text-[10px] truncate mt-0.5 ${muted}`}>{mc.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. 하단 3단 제로-스크롤 Bento 대시보드 */}
        <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Column 1 (3칸): 간편 세팅 + 빠른 공방 도구 */}
          <div className={`lg:col-span-3 rounded-2xl border p-4 flex flex-col justify-between gap-2.5 overflow-hidden ${panelCls}`}>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-extrabold">간편 작업 세팅</h2>
                <span className={`text-[9.5px] font-mono ${muted}`}>ONE-TOUCH</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {quickToggles.map((tg) => {
                  const IC = tg.icon;
                  return (
                    <button key={tg.id} type="button" onClick={tg.onClick} className="flex flex-col items-center gap-1 group cursor-pointer">
                      <div className={`w-10.5 h-10.5 rounded-full flex items-center justify-center transition-all ${tg.active ? activeDark : idlePill}`}>
                        <IC className="w-4 h-4" />
                      </div>
                      <span className={`text-[10px] font-semibold truncate max-w-full ${tg.active ? '' : muted}`}>{tg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`pt-2 border-t space-y-1 ${isDark ? 'border-white/[0.07]' : 'border-[#F1F5F9]'}`}>
              {[
                { label: '포토샵급 사진 누끼 · 배치', icon: Scissors, onClick: onLaunchCutout },
                { label: localFolderName ? `PC 폴더: ${localFolderName}` : 'PC 로컬 폴더 연결', icon: FolderOpen, onClick: onConnectPcFolder },
                { label: 'A4 1:1 실측 PDF 출력', icon: Printer, onClick: onOpenA4Print },
                { label: '공방 단독 송출 콘솔', icon: Tv, onClick: onLaunchMedia }
              ].map((item) => {
                const IC = item.icon;
                return (
                  <button key={item.label} type="button" onClick={item.onClick} className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-[11.5px] font-semibold transition-colors cursor-pointer ${isDark ? 'hover:bg-white/[0.05]' : 'hover:bg-[#F3F4F6]'}`}>
                    <span className="inline-flex items-center gap-2 truncate"><IC className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#6E95F5] shrink-0" /><span className="truncate">{item.label}</span></span>
                    <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${muted}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Column 2 (5칸): 품목 선택 · 시작 소스 · 클래스 플레이 + 시작 CTA */}
          <div className={`lg:col-span-5 rounded-2xl border p-4 flex flex-col justify-between gap-2.5 overflow-hidden ${panelCls}`}>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-extrabold">작업 품목 선택</h2>
                  <span className={`text-[10px] font-semibold ${muted}`}>품목별 100% 독립 스펙</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CRAFT_CATEGORIES.map((cat) => (
                    <button key={cat.id} type="button" onClick={() => onSelectCategory?.(cat.id)} className={`h-7.5 px-3 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${activeCategory === cat.id ? activeDark : idlePill}`}>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-bold block ${muted}`}>시작은 어떻게 할까요?</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'blank', l: '깨끗한 백지', ic: PenTool },
                      { id: 'trace', l: '스케치·PDF', ic: ScanLine },
                      { id: 'cutout', l: '사진 누끼', ic: Scissors },
                      { id: 'video', l: '영상 연결', ic: Video }
                    ].map((s) => {
                      const IC = s.ic;
                      return (
                        <button key={s.id} type="button" onClick={() => setStartSource(s.id)} className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${startSource === s.id ? activeBlue : idlePill}`}>
                          <IC className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{s.l}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className={`text-[11px] font-bold block ${muted}`}>원데이 클래스 플레이</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => setClassPlayStyle('pt')} className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${classPlayStyle === 'pt' ? activeDark : idlePill}`}>
                      <Presentation className="w-3.5 h-3.5" /> PT 발표
                    </button>
                    <button type="button" onClick={() => setClassPlayStyle('video')} className={`h-8 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${classPlayStyle === 'video' ? activeDark : idlePill}`}>
                      <Play className="w-3.5 h-3.5 fill-current" /> 영상 시네마
                    </button>
                  </div>
                  <button type="button" onClick={() => (classPlayStyle === 'video' ? onLaunchPresentVideo?.() : onLaunchPresentPT?.())} className={`w-full h-8 rounded-lg border text-[11px] font-semibold cursor-pointer ${idlePill}`}>
                    {classPlayStyle === 'video' ? '영상 시네마 바로 띄우기' : '원데이 PT 슬라이드 바로 띄우기'}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <button type="button" onClick={handlePrimaryGo} className={`col-span-8 h-10 rounded-xl text-[12.5px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${activeBlue}`}>
                <span>선택한 설정으로 작업 시작</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => onImportJson?.()} className={`col-span-4 h-10 rounded-xl border text-[11.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${idlePill}`}>
                <Upload className="w-3.5 h-3.5" /> 파일 열기
              </button>
            </div>
          </div>

          {/* Column 3 (4칸): 다가오는 D-Day 일정 · 출강 + 최근 도안 + 블로그 퀵 진입 */}
          <div className={`lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between gap-2.5 overflow-hidden ${panelCls}`}>
            <div className="space-y-2 min-h-0">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-extrabold inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#2563EB]" /> 다가오는 공방 일정 · D-Day
                </h2>
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className="text-[10.5px] font-bold text-[#2563EB] dark:text-[#6E95F5] hover:underline cursor-pointer">달력 · 칸반 →</button>
              </div>
              {snap.upcomingTop.length === 0 ? (
                <button type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`w-full py-4 px-3 rounded-xl border border-dashed text-center text-[11px] cursor-pointer ${idlePill}`}>
                  예정된 일정이 없습니다.<br />
                  <span className="font-bold underline mt-1 inline-block">달력·칸반에서 원데이/출강 등록하기</span>
                </button>
              ) : (
                <div className="space-y-1.5">
                  {snap.upcomingTop.map((ev) => {
                    const dd = calcDDayInfo(ev.date);
                    return (
                      <button key={ev.id} type="button" onClick={() => onLaunchBusiness?.('calendar')} className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer ${idlePill}`} style={{ borderLeft: `3.5px solid ${ev.color || '#2563EB'}` }}>
                        <div className="min-w-0">
                          <div className="font-bold truncate flex items-center gap-1">
                            {ev.isMajor && <Star className="w-3 h-3 text-[#B45309] fill-[#B45309] shrink-0" />}
                            <span className="truncate">{ev.title}</span>
                          </div>
                          <div className={`text-[9.5px] font-mono ${muted}`}>{ev.date} · {ev.craft} · {ev.headcount}명</div>
                        </div>
                        <span className="font-mono font-extrabold text-[10.5px] shrink-0 px-1.5 py-0.5 rounded" style={{ color: dd.urgent ? '#BE123C' : (ev.color || '#2563EB'), backgroundColor: `${ev.color || '#2563EB'}15` }}>{dd.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`pt-2 border-t space-y-1.5 ${isDark ? 'border-white/[0.07]' : 'border-[#F1F5F9]'}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10.5px] font-bold ${muted}`}>최근 작업 도안</span>
                <div className="flex items-center gap-2.5 text-[10.5px] font-bold">
                  <button type="button" onClick={() => onLaunchBlog?.()} className="text-[#059669] hover:underline cursor-pointer">블로그 쓰기 →</button>
                  <button type="button" onClick={() => onLaunchBusiness?.('ledger')} className="text-[#2563EB] dark:text-[#6E95F5] hover:underline cursor-pointer">가계부 →</button>
                </div>
              </div>
              <div className="space-y-1">
                {recentProjects.map((p) => {
                  const cat = CRAFT_CATEGORIES.find((c) => c.id === p.category);
                  const elCnt = (p.steps || []).reduce((s, st) => s + (st.elements || []).length, 0);
                  return (
                    <button key={p.id} type="button" onClick={() => onOpenProject?.(p)} className={`w-full px-2.5 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer ${idlePill}`}>
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="font-bold truncate">{p.title}</span>
                        <span className={`text-[9.5px] shrink-0 ${muted}`}>{cat?.label} · {elCnt}개</span>
                      </div>
                      <Layers className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
