// src/components/Sidebar.js
// 상용 SaaS급 계층형 내비게이션 사이드바 (대메뉴 삼각형 토글 + 중메뉴 트리 가이드라인 + 주보 스튜디오 공용 공개 + 모바일 네비게이션 브릿지)
import React, { useState, useEffect, useRef, Suspense } from 'react';
import ChurchSketchIcon from './ChurchSketchIcon';
import { usePrivateVault } from '../lib/privateVault';
import {
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  Clock,
  Compass,
  FileText,
  Flame,
  Globe,
  HandHeart,
  Heart,
  Home,
  Layers,
  LogOut,
  MessageCircle,
  Moon,
  PenLine,
  PieChart,
  Shield,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';

// 서버 세션 검증 통과 시에만 브라우저가 청크를 동적 다운로드 (일반 성도 0바이트)
const SyncConsole = React.lazy(() => import('./sys/SyncConsole'));
const SpringAdminChat = React.lazy(() => import('./SpringAdminChat'));

export const MENU_GROUPS = [
  {
    title: 'HOME',
    subtitle: '홈',
    items: [
      { id: 'home', sketch: 'home', icon: Home, label: 'Home' },
      { id: 'fiveSetMenu', sketch: 'star', icon: Sparkles, label: '영적 5종 세트' },
      { id: 'dailyRoutine', sketch: 'clock', icon: Clock, label: '하루 신앙 루틴' }
    ]
  },
  {
    title: 'WORSHIP',
    subtitle: '예배·묵상',
    items: [
      { id: 'meditationPilgrimage', sketch: 'compass', icon: Compass, label: '오늘의 묵상 여정' },
      { id: 'qt', sketch: 'qt', icon: Flame, label: '매일 QT' },
      { id: 'mcheyne', sketch: 'mcheyne', icon: BookOpen, label: '맥체인 읽기' },
      { id: 'sermon', sketch: 'sermon', icon: FileText, label: '예배 노트' },
      { id: 'cell', sketch: 'cell', icon: Users, label: '목장 나눔' },
      { id: 'familySelect', sketch: 'family', icon: Home, label: '가정 예배' }
    ]
  },
  {
    title: 'BIBLE / STUDY',
    subtitle: '성경·양육',
    items: [
      { id: 'bible', sketch: 'bible', icon: BookOpen, label: '365 성경통독' },
      { id: 'interlinear', sketch: 'interlinear', icon: FileText, label: '원어성경' },
      { id: 'galaxy', sketch: 'galaxy', icon: Globe, label: '성경 지식 은하계' },
      { id: 'bibleWikiAdvanced', sketch: 'wiki', icon: Compass, label: '성경 위키' },
      { id: 'qtArchiveDetail', sketch: 'qtAnalytics', icon: PieChart, label: 'QT 심층 분석' },
      { id: 'sermonAnalysis', sketch: 'sermonAnalytics', icon: TrendingUp, label: '설교 분석' },
      { id: 'sermonArchiveAdvanced', sketch: 'practice', icon: Layers, label: '삶의 적용과 실천' },
      { id: 'applyTracker', sketch: 'tracker', icon: Target, label: '적용 질문 트래커' },
      { id: 'trainingCurriculum', sketch: 'curriculum', icon: Layers, label: '양육 커리큘럼' },
      { id: 'trainingSubPages', sketch: 'workbook', icon: BookOpen, label: '4주 심화 워크북' }
    ]
  },
  {
    title: 'COMMUNITY',
    subtitle: '공동체',
    items: [
      { id: 'generalNote', sketch: 'note', icon: PenLine, label: '자유 노트' },
      { id: 'board', sketch: 'board', icon: MessageCircle, label: '공동체 감사/기도' },
      { id: 'diary', sketch: 'diary', icon: Heart, label: '나의 감사/간증' },
      { id: 'prayer', sketch: 'prayer', icon: HandHeart, label: '기도 보관함' },
      { id: 'jericho', sketch: 'jericho', icon: Globe, label: '여리고 땅밟기' }
    ]
  },
  {
    title: 'MEDIA & HAESUNG',
    subtitle: '미디어·해성',
    items: [
      { id: 'reelsStudio', sketch: 'microphone', icon: Layers, label: 'Reels Studio (Pro)' },
      { id: 'haesungPlatform', sketch: 'compass', icon: Sparkles, label: '해성유치부 포탈' },
      { id: 'juboStudio', sketch: 'workbook', icon: BookOpen, label: '주보 스튜디오' },
      { id: 'kindergartenAttendance', sketch: 'tracker', icon: ClipboardList, label: '유치부 출석부' },
      { id: 'haesungCurriculum', sketch: 'curriculum', icon: BookOpen, label: '하나바이블 공과' },
      { id: 'haesungComms', sketch: 'board', icon: MessageCircle, label: '교사STT·부모·QR' },
      { id: 'haesungArt', sketch: 'note', icon: PenLine, label: '시각자료·작화' },
      { id: 'haesungOps', sketch: 'cell', icon: Users, label: '교사·달란트·행사' }
    ]
  }
];

// 대메뉴 펼침/접힘 표기용 초선명 벡터 삼각형
function CategoryTriangle({ expanded, isActiveGroup, isDark }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ease-out ${
        expanded ? 'rotate-90' : 'rotate-0'
      } ${
        isActiveGroup
          ? isDark
            ? 'text-rose-400'
            : 'text-rose-500'
          : isDark
          ? 'text-slate-500 group-hover:text-slate-300'
          : 'text-slate-400 group-hover:text-slate-600'
      }`}
    >
      <path d="M2.2 1.4 L8.4 5 L2.2 8.6 Z" fill="currentColor" />
    </svg>
  );
}

export default function Sidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  activeScreen,
  setActiveScreen,
  authUser,
  handleLogout,
  isDarkMode,
  setIsDarkMode,
  logUserAction
}) {
  const vault = usePrivateVault();
  const isDark = isDarkMode;

  const [isSlim, setIsSlim] = useState(false);
  const [isAdminChatOpen, setIsAdminChatOpen] = useState(false);
  // 대메뉴 멀티 펼침 상태 (기본 HOME + MEDIA & HAESUNG 열림)
  const [expandedGroups, setExpandedGroups] = useState(() => ({
    HOME: true,
    'MEDIA & HAESUNG': true
  }));
  const [logoStatus, setLogoStatus] = useState({
    sparkle: false,
    bothOnline: false,
    primaryOnline: false,
    secondaryOnline: false
  });
  const logoTriggerRef = useRef(null);
  const prevScreenRef = useRef('home');
  const currentScreenRef = useRef(activeScreen || 'home');

  const currentUserName =
    typeof authUser === 'string'
      ? authUser.trim()
      : String(authUser?.name || authUser?.user_name || '').trim();

  const currentUserRole = typeof authUser === 'object' ? (authUser?.role || '') : '';
  const isExplicitAdmin = typeof authUser === 'object' ? Boolean(authUser?.is_admin || authUser?.isAdmin) : false;
  const canAccessAdmin =
    vault.role === 'owner' ||
    isExplicitAdmin ||
    ['관리자', '운영자', '목자', '전도사', '목사'].includes(currentUserRole);

  // 관리자 호출 채널 접근 권한
  const canAccessAdminChat = vault.role === 'owner' || currentUserName === '\uAE40\uC218\uC5F0';

  useEffect(() => {
    if (!vault.authorized) {
      setLogoStatus({ sparkle: false, bothOnline: false, primaryOnline: false, secondaryOnline: false });
    }
  }, [vault.authorized]);

  // 활성 화면이 속한 대메뉴 자동 펼침 + 직전 화면 기록 (뒤로가기 복귀용)
  useEffect(() => {
    if (activeScreen && activeScreen !== currentScreenRef.current) {
      prevScreenRef.current = currentScreenRef.current || 'home';
      currentScreenRef.current = activeScreen;
    }
    const group = MENU_GROUPS.find((g) => g.items.some((i) => i.id === activeScreen));
    if (group) {
      setExpandedGroups((prev) => (prev[group.title] ? prev : { ...prev, [group.title]: true }));
    }
  }, [activeScreen]);

  // 주보 스튜디오 등 하위 전체화면 페이지에서 App.js 수정 없이도 뒤로가기/사이드바 열기 지원
  useEffect(() => {
    const onNavigate = (e) => {
      const target = e?.detail?.screen;
      if (!target || typeof setActiveScreen !== 'function') return;
      if (target === '__back__') {
        const fallback = prevScreenRef.current && prevScreenRef.current !== currentScreenRef.current ? prevScreenRef.current : 'home';
        setActiveScreen(fallback);
      } else {
        setActiveScreen(target);
      }
    };
    const onOpenSidebar = () => {
      if (typeof setIsSidebarOpen === 'function') setIsSidebarOpen(true);
    };
    window.addEventListener('app:navigate', onNavigate);
    window.addEventListener('app:open-sidebar', onOpenSidebar);
    return () => {
      window.removeEventListener('app:navigate', onNavigate);
      window.removeEventListener('app:open-sidebar', onOpenSidebar);
    };
  }, [setActiveScreen, setIsSidebarOpen]);

  const toggleGroup = (title) => {
    if (isSlim) {
      setIsSlim(false);
      setExpandedGroups((prev) => ({ ...prev, [title]: true }));
      return;
    }
    setExpandedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const allExpanded = MENU_GROUPS.every((g) => Boolean(expandedGroups[g.title]));
  const toggleAllGroups = () => {
    if (allExpanded) {
      const activeGroup = MENU_GROUPS.find((g) => g.items.some((i) => i.id === activeScreen));
      setExpandedGroups(activeGroup ? { [activeGroup.title]: true } : { HOME: true });
    } else {
      const next = {};
      MENU_GROUPS.forEach((g) => {
        next[g.title] = true;
      });
      setExpandedGroups(next);
    }
  };

  const handleLogoClick = () => {
    if (vault.authorized && typeof logoTriggerRef.current === 'function') {
      logoTriggerRef.current();
    }
  };

  const ui = {
    bg: isDark ? 'bg-[#0F1115]' : 'bg-[#F4F5F7]',
    border: isDark ? 'border-white/10' : 'border-slate-200/70',
    textPrimary: isDark ? 'text-white' : 'text-slate-900',
    textSecondary: isDark ? 'text-slate-400' : 'text-slate-500',
    hoverBg: isDark ? 'hover:bg-white/5' : 'hover:bg-slate-200/55',
    groupBg: isDark ? 'bg-white/[0.03] hover:bg-white/[0.07]' : 'bg-white/65 hover:bg-white',
    groupActiveBg: isDark ? 'bg-rose-500/10 border-rose-400/25' : 'bg-white border-rose-200/80 shadow-2xs',
    activeBg: isDark ? 'bg-rose-500/15' : 'bg-white shadow-xs ring-1 ring-slate-200/80',
    activeText: isDark ? 'text-rose-400' : 'text-rose-600',
    treeRail: isDark ? 'border-white/10' : 'border-slate-300/75',
    iconBase: isDark ? 'text-slate-400' : 'text-slate-400'
  };

  const isAnyWatchOnline = logoStatus.primaryOnline || logoStatus.secondaryOnline;

  return (
    <>
      {canAccessAdminChat && isAdminChatOpen && (
        <Suspense fallback={null}>
          <SpringAdminChat
            isOpen={isAdminChatOpen}
            onClose={() => setIsAdminChatOpen(false)}
            currentUserName={currentUserName || '관리자'}
            isDarkMode={isDarkMode}
          />
        </Suspense>
      )}

      {vault.authorized && (
        <Suspense fallback={null}>
          <SyncConsole
            isDarkMode={isDarkMode}
            setIsSidebarOpen={setIsSidebarOpen}
            setActiveScreen={setActiveScreen}
            logUserAction={logUserAction}
            menuGroups={MENU_GROUPS}
            logoTriggerRef={logoTriggerRef}
            onStatusChange={setLogoStatus}
          />
        </Suspense>
      )}

      <div
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[140] md:hidden transition-opacity duration-300 ${
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-[150] h-full flex flex-col transition-all duration-300 ease-in-out border-r md:relative ${ui.bg} ${ui.border} ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${isSlim ? 'w-[72px]' : 'w-[242px] md:w-[262px]'}`}
      >
        <button
          onClick={() => setIsSlim(!isSlim)}
          className={`hidden md:flex absolute top-5 -right-3 w-6 h-6 rounded-full border shadow-sm items-center justify-center z-[160] transition-transform cursor-pointer ${
            isDark ? 'bg-[#1C1C1E] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-700'
          }`}
          title={isSlim ? '사이드바 펼치기' : '사이드바 접기'}
        >
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${!isSlim ? 'rotate-180' : ''}`} />
        </button>

        {/* 상단 교회 로고 & 사용자 헤더 */}
        <div
          onClick={handleLogoClick}
          className={`shrink-0 h-[62px] flex items-center gap-3 px-4 border-b ${ui.border} cursor-pointer transition-colors ${ui.hoverBg} select-none`}
        >
          <div
            style={
              !logoStatus.sparkle && logoStatus.bothOnline
                ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                : undefined
            }
            className={`w-8 h-8 rounded-lg flex shrink-0 items-center justify-center font-bold text-[13px] shadow-sm transition-all ${
              logoStatus.sparkle
                ? 'bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.9)]'
                : logoStatus.bothOnline
                ? 'text-white shadow-[0_0_18px_rgba(244,63,94,0.75)]'
                : logoStatus.primaryOnline
                ? 'bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.85)]'
                : logoStatus.secondaryOnline
                ? 'bg-sky-500 text-white shadow-[0_0_15px_rgba(56,189,248,0.85)]'
                : isDark
                ? 'bg-black/30 border border-white/10 text-white'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <ChurchSketchIcon
              name="church"
              fallback={Home}
              className="w-4 h-4"
              isDarkMode={isDark}
              invertOnActive={logoStatus.sparkle || isAnyWatchOnline}
            />
          </div>

          {!isSlim && (
            <>
              <div className="flex flex-col flex-1 overflow-hidden justify-center">
                <span className={`text-[14.5px] font-black leading-tight truncate ${logoStatus.sparkle ? 'text-rose-400' : ui.textPrimary}`}>
                  좋은나무교회
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[12px] font-bold leading-tight truncate ${ui.textSecondary}`}>
                    {currentUserName || '사용자'}
                  </span>
                  <span
                    style={
                      !logoStatus.sparkle && logoStatus.bothOnline
                        ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                        : undefined
                    }
                    className={`w-1.5 h-1.5 rounded-full ${
                      logoStatus.sparkle
                        ? 'bg-rose-500 animate-pulse'
                        : logoStatus.bothOnline
                        ? 'animate-pulse'
                        : logoStatus.primaryOnline
                        ? 'bg-rose-500 animate-pulse'
                        : logoStatus.secondaryOnline
                        ? 'bg-sky-400 animate-pulse'
                        : 'bg-emerald-500'
                    }`}
                  />
                </div>
              </div>
              <ChevronsUpDown className={`w-4 h-4 shrink-0 ${ui.iconBase}`} />
            </>
          )}
        </div>

        {/* 대메뉴 / 중메뉴 계층형 내비게이션 */}
        <div className="flex-1 overflow-y-auto py-2.5 px-2.5 space-y-1.5 hide-scrollbar">
          {!isSlim && (
            <div className="flex items-center justify-between px-2 pb-1">
              <span className={`text-[10px] font-extrabold tracking-widest uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                NAVIGATION
              </span>
              <button
                type="button"
                onClick={toggleAllGroups}
                className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
                }`}
              >
                {allExpanded ? '모두 접기' : '모두 펼치기'}
              </button>
            </div>
          )}

          {MENU_GROUPS.map((group, idx) => {
            const isGroupExpanded = Boolean(expandedGroups[group.title]);
            const hasActiveChild = group.items.some((i) => i.id === activeScreen);

            return (
              <div key={group.title} className="space-y-1">
                {/* 대메뉴 (Parent Category) 헤더: 채워진 삼각형 회전 + 대메뉴명 + 보조 한글명 + 하위 개수 배지 */}
                {!isSlim ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.title)}
                    aria-expanded={isGroupExpanded}
                    className={`group w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border transition-all duration-150 focus:outline-none cursor-pointer ${
                      hasActiveChild
                        ? ui.groupActiveBg
                        : `${ui.groupBg} ${isDark ? 'border-white/5' : 'border-slate-200/60'}`
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CategoryTriangle expanded={isGroupExpanded} isActiveGroup={hasActiveChild} isDark={isDark} />
                      <span
                        className={`text-[11.5px] font-black tracking-wider truncate ${
                          hasActiveChild
                            ? isDark
                              ? 'text-rose-300'
                              : 'text-slate-900'
                            : isDark
                            ? 'text-slate-300 group-hover:text-white'
                            : 'text-slate-700 group-hover:text-slate-900'
                        }`}
                      >
                        {group.title}
                      </span>
                      {group.subtitle && (
                        <span
                          className={`text-[10px] font-semibold truncate ${
                            isDark ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {group.subtitle}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasActiveChild && !isGroupExpanded && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                      )}
                      <span
                        className={`min-w-[18px] h-[18px] px-1 rounded-md text-[10px] font-extrabold flex items-center justify-center ${
                          hasActiveChild
                            ? isDark
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-rose-50 text-rose-600'
                            : isDark
                            ? 'bg-white/5 text-slate-400'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {group.items.length}
                      </span>
                    </div>
                  </button>
                ) : (
                  idx > 0 && <div className={`mx-2 my-1.5 border-t ${ui.border}`} />
                )}

                {/* 중메뉴 (Sub-menu Items): 좌측 세로 트리 연결선 + 활성 인디케이터 */}
                <div
                  className={`grid transition-all duration-200 ease-in-out ${
                    isSlim || isGroupExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <nav
                    className={`overflow-hidden ${
                      !isSlim ? `ml-3.5 pl-2.5 py-0.5 border-l ${ui.treeRail} space-y-0.5` : 'space-y-1'
                    }`}
                  >
                    {group.items.map((item) => {
                      const isActive = activeScreen === item.id;
                      const FallbackIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveScreen(item.id);
                            if (window.innerWidth < 768) setIsSidebarOpen(false);
                          }}
                          title={isSlim ? `${group.title} · ${item.label}` : undefined}
                          className={`relative w-full flex items-center gap-2.5 rounded-lg text-[13px] transition-all duration-150 focus:outline-none cursor-pointer ${
                            isSlim ? 'justify-center p-2.5' : 'px-2.5 py-2'
                          } ${
                            isActive
                              ? `${ui.activeBg} ${ui.activeText} font-bold`
                              : `${isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'} font-medium ${ui.hoverBg}`
                          }`}
                        >
                          {/* 중메뉴 활성 세로 액센트 바 */}
                          {!isSlim && isActive && (
                            <span className="absolute -left-[11.5px] top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-rose-500" />
                          )}

                          <div
                            className={`shrink-0 w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                              isActive
                                ? isDark
                                  ? 'bg-rose-500/20'
                                  : 'bg-rose-50'
                                : ''
                            }`}
                          >
                            <ChurchSketchIcon
                              name={item.sketch}
                              fallback={FallbackIcon}
                              className="w-[16px] h-[16px]"
                              isDarkMode={isDark}
                            />
                          </div>
                          {!isSlim && <span className="truncate">{item.label}</span>}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>
            );
          })}
        </div>

        {/* 하단 유틸리티 & 권한 메뉴 */}
        <div className={`shrink-0 p-3 border-t ${ui.border} flex flex-col gap-1.5`}>
          {canAccessAdminChat && (
            <button
              type="button"
              onClick={() => {
                setIsAdminChatOpen(true);
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              title={isSlim ? '관리자 호출' : undefined}
              className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
                isSlim ? 'justify-center p-2.5' : 'px-3 py-2'
              } ${isAdminChatOpen ? `${ui.activeBg} ${ui.activeText} font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
            >
              <MessageCircle className="shrink-0 w-[17px] h-[17px] text-[#F472B6]" />
              {!isSlim && <span className="font-bold">관리자 호출</span>}
            </button>
          )}

          {canAccessAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveScreen('adminConsole');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
                isSlim ? 'justify-center p-2.5' : 'px-3 py-2'
              } ${activeScreen === 'adminConsole' ? `${ui.activeBg} ${ui.activeText} font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
            >
              <ChurchSketchIcon name="shield" fallback={Shield} className="shrink-0 w-[17px] h-[17px]" isDarkMode={isDark} />
              {!isSlim && <span className="font-bold">관리자 페이지</span>}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveScreen('guidebook');
              if (window.innerWidth < 768) setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] font-medium transition-colors duration-200 cursor-pointer ${
              isSlim ? 'justify-center p-2.5' : 'px-3 py-2'
            } ${activeScreen === 'guidebook' ? `${ui.activeBg} ${ui.activeText} font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
          >
            <ChurchSketchIcon name="workbook" fallback={BookOpen} className="shrink-0 w-[17px] h-[17px]" isDarkMode={isDark} />
            {!isSlim && <span>가이드북</span>}
          </button>

          {setIsDarkMode && (
            <div className="flex justify-center my-0.5">
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                title="다크 모드 변경"
                className={`relative w-14 h-7 rounded-full shadow-inner flex items-center cursor-pointer transition-colors duration-300 ${
                  isDark ? 'bg-black/30 border border-white/10' : 'bg-slate-200/70 border border-slate-300'
                }`}
              >
                <div
                  className={`absolute w-5 h-5 rounded-full flex items-center justify-center shadow-sm transition-transform duration-300 ${
                    isDark ? 'translate-x-8 bg-[#2A3441]' : 'translate-x-1 bg-white'
                  }`}
                >
                  {isDark ? <Moon className="w-3 h-3 text-[#818CF8]" /> : <Sun className="w-3 h-3 text-[#EAB308]" />}
                </div>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (window.confirm('로그아웃 하시겠습니까?')) {
                if (handleLogout) handleLogout();
                setActiveScreen('login');
                setIsSidebarOpen(false);
              }
            }}
            title={isSlim ? '로그아웃' : undefined}
            className={`w-full flex items-center gap-2.5 rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
              isSlim ? 'justify-center p-2.5' : 'px-3 py-2'
            } ${isDark ? 'text-rose-400 hover:bg-rose-500/10' : 'text-rose-500 hover:bg-rose-50'}`}
          >
            <LogOut className="shrink-0 w-[15px] h-[15px]" />
            {!isSlim && <span>로그아웃</span>}
          </button>
        </div>
      </aside>
    </>
  );
}