// src/components/Sidebar.js
// 트랜디 미니멀 계층형 내비게이션 사이드바 v4 (탈-박스 에디토리얼 스타일 · 100% 한글 통일 · 공동체/해성교회 분리)
import React, { useState, useEffect, useRef, Suspense } from 'react';
import ChurchSketchIcon from './ChurchSketchIcon';
import { usePrivateVault } from '../lib/privateVault';
import {
  BookOpen,
  Calendar,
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
  Lock,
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
    id: 'home_group',
    title: '홈',
    items: [
      { id: 'home', sketch: 'home', icon: Home, label: '홈' },
      { id: 'fiveSetMenu', sketch: 'star', icon: Sparkles, label: '영적 5종 세트' },
      { id: 'dailyRoutine', sketch: 'clock', icon: Clock, label: '하루 신앙 루틴' }
    ]
  },
  {
    id: 'worship_group',
    title: '예배 · 묵상',
    items: [
      { id: 'meditationPilgrimage', sketch: 'compass', icon: Compass, label: '오늘의 묵상 여정' },
      { id: 'qt', sketch: 'qt', icon: Flame, label: '매일 큐티' },
      { id: 'mcheyne', sketch: 'mcheyne', icon: BookOpen, label: '맥체인 읽기' },
      { id: 'sermon', sketch: 'sermon', icon: FileText, label: '예배 노트' },
      { id: 'cell', sketch: 'cell', icon: Users, label: '목장 나눔' },
      { id: 'familySelect', sketch: 'family', icon: Home, label: '가정 예배' }
    ]
  },
  {
    id: 'bible_group',
    title: '성경 · 양육',
    items: [
      { id: 'bible', sketch: 'bible', icon: BookOpen, label: '365 성경통독' },
      { id: 'interlinear', sketch: 'interlinear', icon: FileText, label: '원어성경' },
      { id: 'galaxy', sketch: 'galaxy', icon: Globe, label: '성경 지식 은하계' },
      { id: 'bibleWikiAdvanced', sketch: 'wiki', icon: Compass, label: '성경 위키' },
      { id: 'qtArchiveDetail', sketch: 'qtAnalytics', icon: PieChart, label: '큐티 심층 분석' },
      { id: 'sermonAnalysis', sketch: 'sermonAnalytics', icon: TrendingUp, label: '설교 분석' },
      { id: 'sermonArchiveAdvanced', sketch: 'practice', icon: Layers, label: '삶의 적용과 실천' },
      { id: 'applyTracker', sketch: 'tracker', icon: Target, label: '적용 질문 트래커' },
      { id: 'trainingCurriculum', sketch: 'curriculum', icon: Layers, label: '양육 커리큘럼' },
      { id: 'trainingSubPages', sketch: 'workbook', icon: BookOpen, label: '4주 심화 워크북' }
    ]
  },
  {
    id: 'community_group',
    title: '커뮤니케이션',
    items: [
      { id: 'generalNote', sketch: 'note', icon: PenLine, label: '자유 노트' },
      { id: 'board', sketch: 'board', icon: MessageCircle, label: '공동체 감사/기도' },
      { id: 'diary', sketch: 'diary', icon: Heart, label: '나의 감사/간증' },
      { id: 'prayer', sketch: 'prayer', icon: HandHeart, label: '기도 보관함' },
      { id: 'jericho', sketch: 'jericho', icon: Globe, label: '여리고 땅밟기' },
      { id: 'reelsStudio', sketch: 'microphone', icon: Layers, label: '릴스 스튜디오' }
    ]
  },
  {
    id: 'haesung_group',
    title: '해성교회',
    items: [
      { id: 'pastorSermonVault', sketch: 'sermon', icon: Lock, label: '목회자 설교 서재' },
      { id: 'haesungSchedule', sketch: 'calendar', icon: Calendar, label: '사역·일정 허브' },
      { id: 'haesungNextGen', sketch: 'family', icon: Users, label: '교회학교 통합 허브' },
      { id: 'haesungPlatform', sketch: 'compass', icon: Sparkles, label: '해성유치부 포탈' },
      { id: 'juboStudio', sketch: 'workbook', icon: BookOpen, label: '주보 스튜디오' },
      { id: 'haesungCurriculum', sketch: 'curriculum', icon: BookOpen, label: '하나바이블 공과' },
      { id: 'haesungParentReport', sketch: 'note', icon: PenLine, label: '학부모 알림장' },
      { id: 'kindergartenAttendance', sketch: 'tracker', icon: ClipboardList, label: '유치부 출석부' },
      { id: 'christmasInvite', sketch: 'star', icon: Sparkles, label: '모바일 초청장' },
      { id: 'haesungWorshipLive', sketch: 'microphone', icon: Layers, label: '예배 자막·송출' },
      { id: 'haesungMusicStudio', sketch: 'practice', icon: Sparkles, label: '뮤직·VJ 스튜디오' },
      { id: 'haesungAdminHub', sketch: 'sermon', icon: FileText, label: '회의록·일정·보고선' },
      { id: 'haesungLounge', sketch: 'board', icon: Users, label: '학생·청년 라운지' }
    ]
  }
];


// 2026년 12월 31일 23:59:59 (KST)까지 사이드바 전체에 내리는 터치 무간섭 눈꽃 레이어
const SNOW_DEADLINE_MS = new Date('2026-12-31T23:59:59+09:00').getTime();

const SIDEBAR_SNOWFLAKES = Array.from({ length: 28 }, (_, i) => {
  const s1 = Math.sin((i + 1) * 17.31) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin((i + 5) * 63.17) * 24634.6345;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin((i + 11) * 41.89) * 19283.7465;
  const r3 = s3 - Math.floor(s3);
  const size = +(3 + r1 * 4).toFixed(1); // 3px ~ 7px
  const dur = +(7.5 + r2 * 7.5).toFixed(2); // 7.5s ~ 15s
  const drift = Math.round((r3 > 0.5 ? 1 : -1) * (10 + r1 * 18));
  const lightPalette = ['#7DD3FC', '#93C5FD', '#60A5FA', '#A5B4FC', '#38BDF8'];
  const darkPalette = ['#FFFFFF', '#E0F2FE', '#BAE6FD', '#C7D2FE', '#F8FAFC'];
  return {
    id: i,
    left: +(r1 * 94 + 3).toFixed(1),
    size,
    dur,
    delay: +(-(r2 * dur)).toFixed(2),
    opacity: +(0.45 + r3 * 0.4).toFixed(2),
    drift,
    lightColor: lightPalette[i % lightPalette.length],
    darkColor: darkPalette[i % darkPalette.length]
  };
});

function SidebarSnowOverlay({ isDark }) {
  const [active, setActive] = useState(() => Date.now() <= SNOW_DEADLINE_MS);

  useEffect(() => {
    const remain = SNOW_DEADLINE_MS - Date.now();
    if (remain <= 0) {
      setActive(false);
      return undefined;
    }
    if (remain < 2147483647) {
      const t = setTimeout(() => setActive(false), remain);
      return () => clearTimeout(t);
    }
    return undefined;
  }, []);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden z-[5]"
    >
      <style>{`
        @keyframes sidebarSnowFall {
          0% { transform: translate3d(0, -12px, 0); }
          50% { transform: translate3d(var(--sf-drift, 12px), 50vh, 0); }
          100% { transform: translate3d(0, 105vh, 0); }
        }
      `}</style>
      {SIDEBAR_SNOWFLAKES.map((sf) => (
        <span
          key={sf.id}
          className="pointer-events-none select-none absolute rounded-full will-change-transform"
          style={{
            left: `${sf.left}%`,
            top: '-10px',
            width: `${sf.size}px`,
            height: `${sf.size}px`,
            opacity: sf.opacity,
            background: isDark ? sf.darkColor : sf.lightColor,
            boxShadow: isDark
              ? `0 0 ${Math.round(sf.size * 1.4)}px rgba(224,242,254,0.65)`
              : `0 0 ${Math.round(sf.size * 1.2)}px rgba(56,189,248,0.45)`,
            '--sf-drift': `${sf.drift}px`,
            animation: `sidebarSnowFall ${sf.dur}s linear ${sf.delay}s infinite`
          }}
        />
      ))}
    </div>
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
  const [expandedGroups, setExpandedGroups] = useState(() => ({}));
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

  const currentUserRole = typeof authUser === 'object' ? authUser?.role || '' : '';
  const currentUserOffice = typeof authUser === 'object' ? authUser?.office || '' : '';
  const currentUserGroup = typeof authUser === 'object' ? authUser?.group || authUser?.shepherdName || '' : '';
  const isHaesungMember =
    (typeof authUser === 'object' && authUser?.church === '해성교회') ||
    String(currentUserOffice).includes('해성') ||
    String(currentUserRole).includes('해성') ||
    String(currentUserGroup).includes('해성');
  const workspaceChurchName = isHaesungMember ? '해성교회' : '좋은나무교회';
  const isExplicitAdmin = typeof authUser === 'object' ? Boolean(authUser?.is_admin || authUser?.isAdmin) : false;
  const canAccessAdmin =
    vault.role === 'owner' ||
    isExplicitAdmin ||
    ['관리자', '운영자', '목자', '전도사', '목사'].includes(currentUserRole);

  // 블라썸 공방 전용 접근 권한 (오영화 · 정신동 · 모하나 전용)
  const canAccessBlossomWorkshop = ['오영화', '정신동', '모하나'].includes(currentUserName);

  // 관리자 호출 채널 접근 권한
  const canAccessAdminChat = vault.role === 'owner' || currentUserName === '\uAE40\uC218\uC5F0';

  useEffect(() => {
    if (!vault.authorized) {
      setLogoStatus({ sparkle: false, bothOnline: false, primaryOnline: false, secondaryOnline: false });
    }
  }, [vault.authorized]);

  // 활성 화면이 속한 대메뉴 자동 펼침 + 직전 화면 기록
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

  // 주보 스튜디오 등 전체화면 페이지용 뒤로가기 / 사이드바 열기 이벤트 브릿지
  useEffect(() => {
    const onNavigate = (e) => {
      const target = e?.detail?.screen;
      if (!target || typeof setActiveScreen !== 'function') return;
      if (target === '__back__') {
        const fallback =
          prevScreenRef.current && prevScreenRef.current !== currentScreenRef.current ? prevScreenRef.current : 'home';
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
      setExpandedGroups(activeGroup ? { [activeGroup.title]: true } : { 홈: true });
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

  // 탈-박스 에디토리얼 미니멀 토큰 (Linear / Arc / Toss 스타일)
  const ui = {
    surface: isDark ? 'bg-[#0C0E12]' : 'bg-[#FAFAFB]',
    divider: isDark ? 'border-white/[0.07]' : 'border-slate-200/70',
    sectionDivider: isDark ? 'border-white/[0.06]' : 'border-slate-200/60',
    textPrimary: isDark ? 'text-slate-100' : 'text-slate-900',
    textSecondary: isDark ? 'text-slate-400' : 'text-slate-500',
    itemText: isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-950',
    itemHover: isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-slate-900/[0.035]',
    itemActive: isDark ? 'bg-white/[0.08] text-white font-bold' : 'bg-slate-900/[0.055] text-slate-950 font-bold',
    rail: isDark ? 'border-white/[0.08]' : 'border-slate-200/80',
    accentBar: isDark ? 'bg-rose-400' : 'bg-slate-900'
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

      {/* 모바일 오버레이 백드롭 */}
      <div
        className={`fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] z-[140] md:hidden transition-opacity duration-300 ${
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-[150] h-full flex flex-col transition-all duration-300 ease-out border-r md:relative ${ui.surface} ${ui.divider} ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${isSlim ? 'w-[68px]' : 'w-[192px] sm:w-[218px] md:w-[252px]'}`}
      >
        {/* 2026년 12월 31일 자정까지 내리는 터치 무간섭 눈 애니메이션 */}
        <SidebarSnowOverlay isDark={isDark} />
        {/* 데스크탑 접기/펼치기 미니 핸들 */}
        <button
          type="button"
          onClick={() => setIsSlim(!isSlim)}
          className={`hidden md:flex absolute top-[22px] -right-3 w-6 h-6 rounded-full border items-center justify-center z-[160] transition-all cursor-pointer shadow-sm ${
            isDark
              ? 'bg-[#161920] border-white/10 text-slate-300 hover:text-white'
              : 'bg-white border-slate-200/90 text-slate-500 hover:text-slate-900'
          }`}
          title={isSlim ? '사이드바 펼치기' : '사이드바 접기'}
        >
          <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${!isSlim ? 'rotate-180' : ''}`} />
        </button>

        {/* 상단 워크스페이스 헤더 (탈-박스 플랫 디자인) */}
        <div
          onClick={handleLogoClick}
          className={`shrink-0 h-[56px] sm:h-[64px] flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 border-b ${ui.divider} cursor-pointer transition-colors ${ui.itemHover} select-none`}
        >
          <div
            style={
              !logoStatus.sparkle && logoStatus.bothOnline
                ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                : undefined
            }
            className={`w-9 h-9 rounded-xl flex shrink-0 items-center justify-center transition-all ${
              logoStatus.sparkle
                ? 'bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.85)]'
                : logoStatus.bothOnline
                ? 'text-white shadow-[0_0_18px_rgba(244,63,94,0.7)]'
                : logoStatus.primaryOnline
                ? 'bg-rose-500 text-white shadow-[0_0_14px_rgba(244,63,94,0.8)]'
                : logoStatus.secondaryOnline
                ? 'bg-sky-500 text-white shadow-[0_0_14px_rgba(56,189,248,0.8)]'
                : isDark
                ? 'bg-white/[0.07] text-white'
                : 'bg-slate-900/[0.06] text-slate-900'
            }`}
          >
            <ChurchSketchIcon
              name="church"
              fallback={Home}
              className="w-[18px] h-[18px]"
              isDarkMode={isDark}
              invertOnActive={logoStatus.sparkle || isAnyWatchOnline}
            />
          </div>

          {!isSlim && (
            <>
              <div className="flex flex-col flex-1 min-w-0 justify-center">
                <span
                  className={`text-[15px] font-black tracking-[-0.02em] leading-tight truncate ${
                    logoStatus.sparkle ? 'text-rose-400' : ui.textPrimary
                  }`}
                >
                  {workspaceChurchName}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    style={
                      !logoStatus.sparkle && logoStatus.bothOnline
                        ? { background: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' }
                        : undefined
                    }
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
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
                  <span className={`text-[12px] font-semibold leading-tight truncate ${ui.textSecondary}`}>
                    {currentUserName || '사용자'}
                  </span>
                </div>
              </div>
              <ChevronsUpDown className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
            </>
          )}
        </div>

        {/* 메인 내비게이션 영역 (박스 없는 유려한 섹션 리스트) */}
        <div className="flex-1 overflow-y-auto py-2.5 px-2 sm:px-3 hide-scrollbar">
          {!isSlim && (
            <div className="flex items-center justify-between px-2 pb-2">
              <span className={`text-[11px] font-bold tracking-[-0.01em] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                전체 메뉴
              </span>
              <button
                type="button"
                onClick={toggleAllGroups}
                className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.06]'
                    : 'text-slate-400 hover:text-slate-800 hover:bg-slate-900/[0.04]'
                }`}
              >
                {allExpanded ? '모두 접기' : '모두 펼치기'}
              </button>
            </div>
          )}

          {/* 오영화 · 정신동 · 모하나 전용: 최상단 블라썸 공방 아틀리에 바로가기 */}
          {canAccessBlossomWorkshop && (
            <div className={`pb-2.5 mb-2.5 border-b ${ui.sectionDivider}`}>
              <button
                type="button"
                onClick={() => {
                  setActiveScreen('blossomWorkshop');
                  if (typeof setIsSidebarOpen === 'function') setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center ${isSlim ? 'justify-center px-0 py-2' : 'justify-between px-2.5 py-2'} rounded-lg transition-all cursor-pointer border ${
                  activeScreen === 'blossomWorkshop'
                    ? isDark
                      ? 'bg-[#C4A47C]/15 border-[#C4A47C]/50 text-[#F4F1EC]'
                      : 'bg-[#1C1917] border-[#1C1917] text-[#F6F4F0]'
                    : isDark
                    ? 'bg-white/[0.03] hover:bg-white/[0.07] border-white/[0.08] text-[#E6E1D8]'
                    : 'bg-[#F6F4F0] hover:bg-[#ECE8E0] border-[#1C1917]/[0.10] text-[#1C1917]'
                }`}
                title="블라썸 공방 아틀리에"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                    activeScreen === 'blossomWorkshop'
                      ? isDark ? 'bg-[#C4A47C] text-[#141311]' : 'bg-[#9A7B56] text-white'
                      : isDark ? 'bg-white/[0.08] text-[#C4A47C]' : 'bg-[#1C1917] text-[#F6F4F0]'
                  }`}>
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                  {!isSlim && (
                    <div className="text-left min-w-0">
                      <div className="text-[12.5px] font-bold leading-tight truncate">블라썸 공방</div>
                      <div className={`text-[9.5px] truncate ${
                        activeScreen === 'blossomWorkshop'
                          ? isDark ? 'text-[#C4A47C]' : 'text-[#D6D0C4]'
                          : isDark ? 'text-stone-400' : 'text-stone-500'
                      }`}>
                        도안 · 3D 레이어 · 송출
                      </div>
                    </div>
                  )}
                </div>
                {!isSlim && (
                  <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-mono font-semibold tracking-wider shrink-0 border ${
                    activeScreen === 'blossomWorkshop'
                      ? isDark ? 'border-[#C4A47C]/50 text-[#C4A47C]' : 'border-white/25 text-[#F6F4F0]'
                      : isDark ? 'border-white/10 text-stone-400' : 'border-stone-900/15 text-stone-600'
                  }`}>
                    ATELIER
                  </span>
                )}
              </button>
            </div>
          )}

          <div className="space-y-1">
            {MENU_GROUPS.map((group, idx) => {
              const isGroupExpanded = Boolean(expandedGroups[group.title]);
              const hasActiveChild = group.items.some((i) => i.id === activeScreen);

              return (
                <div
                  key={group.id}
                  className={idx > 0 ? `pt-2.5 mt-2 border-t ${ui.sectionDivider}` : ''}
                >
                  {/* 대메뉴 헤더: 박스·테두리 완전 제거 · 동일 굵은 한글 폰트 통일 */}
                  {!isSlim && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.title)}
                      aria-expanded={isGroupExpanded}
                      className={`group w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg transition-colors duration-150 focus:outline-none cursor-pointer ${ui.itemHover}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                            isGroupExpanded ? 'rotate-90' : 'rotate-0'
                          } ${
                            hasActiveChild
                              ? isDark
                                ? 'text-rose-400'
                                : 'text-slate-900'
                              : isDark
                              ? 'text-slate-500 group-hover:text-slate-300'
                              : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                        />
                        <span
                          className={`text-[13px] font-extrabold tracking-[-0.02em] truncate ${
                            isDark ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          {group.title}
                        </span>
                        {hasActiveChild && !isGroupExpanded && (
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                        )}
                      </div>

                      <span
                        className={`text-[11px] font-semibold tabular-nums shrink-0 transition-colors ${
                          hasActiveChild
                            ? isDark
                              ? 'text-rose-300'
                              : 'text-slate-700'
                            : isDark
                            ? 'text-slate-500'
                            : 'text-slate-400'
                        }`}
                      >
                        {group.items.length}
                      </span>
                    </button>
                  )}

                  {/* 중메뉴 목록: 슬림 가이드라인 + 소프트 필 액티브 */}
                  <div
                    className={`grid transition-all duration-200 ease-out ${
                      isSlim || isGroupExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <nav
                      className={`overflow-hidden ${
                        !isSlim ? `ml-[11px] sm:ml-[14px] pl-2 sm:pl-3 mt-1 border-l ${ui.rail} space-y-0.5` : 'space-y-1'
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
                            className={`group relative w-full flex items-center gap-2.5 rounded-lg text-[12.5px] sm:text-[13.5px] tracking-[-0.015em] transition-all duration-150 focus:outline-none cursor-pointer ${
                              isSlim ? 'justify-center p-2.5' : 'px-2 sm:px-2.5 py-[6.5px]'
                            } ${
                              isActive
                                ? ui.itemActive
                                : `${ui.itemText} font-medium ${ui.itemHover}`
                            }`}
                          >
                            {/* 슬림 활성 세로 인디케이터 */}
                            {!isSlim && isActive && (
                              <span
                                className={`absolute -left-[9px] sm:-left-[13px] top-1/2 -translate-y-1/2 w-[2.5px] h-4 rounded-full ${ui.accentBar}`}
                              />
                            )}

                            <span
                              className={`shrink-0 flex items-center justify-center transition-transform duration-150 ${
                                isActive ? 'scale-105 opacity-100' : 'opacity-75 group-hover:opacity-100'
                              }`}
                            >
                              <ChurchSketchIcon
                                name={item.sketch}
                                fallback={FallbackIcon}
                                className="w-[16px] h-[16px]"
                                isDarkMode={isDark}
                              />
                            </span>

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
        </div>

        {/* 하단 유틸리티 & 테마 & 로그아웃 (컴팩트 에디토리얼 푸터) */}
        <div className={`shrink-0 px-2 sm:px-3 py-2 border-t ${ui.divider} space-y-0.5`}>
          {canAccessAdminChat && (
            <button
              type="button"
              onClick={() => {
                setIsAdminChatOpen(true);
                if (typeof logUserAction === 'function' && currentUserName) {
                  logUserAction(currentUserName, 'directChannel', 'view', '관리자 호출 (다이렉트 채널) 열람');
                }
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              title={isSlim ? '관리자 호출' : undefined}
              className={`w-full flex items-center gap-2.5 rounded-lg text-[13px] tracking-[-0.015em] transition-colors cursor-pointer ${
                isSlim ? 'justify-center p-2.5' : 'px-2.5 py-2'
              } ${isAdminChatOpen ? ui.itemActive : `${ui.textPrimary} font-semibold ${ui.itemHover}`}`}
            >
              <MessageCircle className="shrink-0 w-[16px] h-[16px] text-rose-400" />
              {!isSlim && <span>관리자 호출</span>}
            </button>
          )}

          {canAccessAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveScreen('adminConsole');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              title={isSlim ? '관리자 페이지' : undefined}
              className={`w-full flex items-center gap-2.5 rounded-lg text-[13px] tracking-[-0.015em] transition-colors cursor-pointer ${
                isSlim ? 'justify-center p-2.5' : 'px-2.5 py-2'
              } ${activeScreen === 'adminConsole' ? ui.itemActive : `${ui.textPrimary} font-semibold ${ui.itemHover}`}`}
            >
              <ChurchSketchIcon
                name="shield"
                fallback={Shield}
                className="shrink-0 w-[16px] h-[16px]"
                isDarkMode={isDark}
              />
              {!isSlim && <span>관리자 페이지</span>}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveScreen('guidebook');
              if (window.innerWidth < 768) setIsSidebarOpen(false);
            }}
            title={isSlim ? '가이드북' : undefined}
            className={`w-full flex items-center gap-2.5 rounded-lg text-[13px] tracking-[-0.015em] transition-colors cursor-pointer ${
              isSlim ? 'justify-center p-2.5' : 'px-2.5 py-2'
            } ${activeScreen === 'guidebook' ? ui.itemActive : `${ui.itemText} font-medium ${ui.itemHover}`}`}
          >
            <ChurchSketchIcon
              name="workbook"
              fallback={BookOpen}
              className="shrink-0 w-[16px] h-[16px]"
              isDarkMode={isDark}
            />
            {!isSlim && <span>가이드북</span>}
          </button>

          {/* 하단 액션 행: 로그아웃 + 세련된 미니 테마 스위치 */}
          <div
            className={`pt-2 mt-1.5 border-t ${ui.sectionDivider} flex items-center ${
              isSlim ? 'flex-col gap-2' : 'justify-between gap-2'
            }`}
          >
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
              className={`flex items-center gap-2 rounded-lg text-[12.5px] font-bold transition-colors cursor-pointer ${
                isSlim ? 'justify-center p-2' : 'px-2.5 py-1.5'
              } ${isDark ? 'text-rose-400 hover:bg-rose-500/10' : 'text-rose-500 hover:bg-rose-50'}`}
            >
              <LogOut className="shrink-0 w-[15px] h-[15px]" />
              {!isSlim && <span>로그아웃</span>}
            </button>

            {setIsDarkMode && (
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
                className={`relative flex items-center p-0.5 rounded-full transition-colors cursor-pointer ${
                  isDark ? 'bg-white/[0.08] text-slate-300' : 'bg-slate-900/[0.06] text-slate-500'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    !isDark ? 'bg-white text-amber-500 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                    isDark ? 'bg-slate-800 text-indigo-300 shadow-sm' : 'text-slate-400'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                </span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
