// src/components/Sidebar.js
// 초경량 공용 내비게이션 사이드바 (서버 검증 완료 세션에만 비공개 엔진 React.lazy 동적 로드)
import React, { useState, useEffect, useRef, Suspense } from 'react';
import ChurchSketchIcon from './ChurchSketchIcon';
import { usePrivateVault } from '../lib/privateVault';
import {
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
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
    items: [
      { id: 'home', sketch: 'home', icon: Home, label: 'Home' },
      { id: 'fiveSetMenu', sketch: 'star', icon: Sparkles, label: '영적 5종 세트' },
      { id: 'dailyRoutine', sketch: 'clock', icon: Clock, label: '하루 신앙 루틴' }
    ]
  },
  {
    title: 'WORSHIP',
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
    items: [
      { id: 'generalNote', sketch: 'note', icon: PenLine, label: '자유 노트' },
      { id: 'board', sketch: 'board', icon: MessageCircle, label: '공동체 감사/기도' },
      { id: 'diary', sketch: 'diary', icon: Heart, label: '나의 감사/간증' },
      { id: 'prayer', sketch: 'prayer', icon: HandHeart, label: '기도 보관함' },
      { id: 'jericho', sketch: 'jericho', icon: Globe, label: '여리고 땅밟기' }
    ]
  },
 {
    title: 'MEDIA & DIGITAL',
    items: [
      { id: 'reelsStudio', sketch: 'microphone', icon: Layers, label: 'Reels Studio (Pro)' },
      { id: 'juboStudio', sketch: 'sermon', icon: FileText, label: '유치부 주보 스튜디오' }
    ]
  }
];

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
  const [expandedGroup, setExpandedGroup] = useState('HOME');
  const [logoStatus, setLogoStatus] = useState({
    sparkle: false,
    bothOnline: false,
    primaryOnline: false,
    secondaryOnline: false
  });
  const logoTriggerRef = useRef(null);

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

const canAccessAdminChat = vault.role === 'owner' || currentUserName === '\uAE40\uC218\uC5F0';
const canAccessJubo = vault.role === 'owner' || currentUserName === '\uAE40\uC218\uC5F0';
  useEffect(() => {
    if (!vault.authorized) {
      setLogoStatus({ sparkle: false, bothOnline: false, primaryOnline: false, secondaryOnline: false });
    }
  }, [vault.authorized]);

  useEffect(() => {
    const group = MENU_GROUPS.find((g) => g.items.some((i) => i.id === activeScreen));
    if (group) setExpandedGroup(group.title);
  }, [activeScreen]);

  const handleLogoClick = () => {
    if (vault.authorized && typeof logoTriggerRef.current === 'function') {
      logoTriggerRef.current();
    }
  };

  const ui = {
    bg: isDark ? 'bg-[#0F1115]' : 'bg-[#F4F5F7]',
    border: isDark ? 'border-white/10' : 'border-slate-200/60',
    textPrimary: isDark ? 'text-white' : 'text-slate-900',
    textSecondary: isDark ? 'text-slate-400' : 'text-slate-500',
    hoverBg: isDark ? 'hover:bg-white/5' : 'hover:bg-black/5',
    activeBg: isDark ? 'bg-white/10' : 'bg-slate-200/50',
    activeText: isDark ? 'text-rose-400' : 'text-rose-600',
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
        } ${isSlim ? 'w-[72px]' : 'w-[220px] md:w-[260px]'}`}
      >
        <button
          onClick={() => setIsSlim(!isSlim)}
          className={`hidden md:flex absolute top-5 -right-3 w-6 h-6 rounded-full border shadow-sm items-center justify-center z-[160] transition-transform cursor-pointer ${
            isDark ? 'bg-[#1C1C1E] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${!isSlim ? 'rotate-180' : ''}`} />
        </button>

        <div
          onClick={handleLogoClick}
          className={`shrink-0 h-[64px] flex items-center gap-3 px-4 border-b ${ui.border} cursor-pointer transition-colors ${ui.hoverBg} select-none`}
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

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-4 hide-scrollbar">
          {MENU_GROUPS.map((group, idx) => {
            const isGroupExpanded = expandedGroup === group.title;
            return (
              <div key={idx} className="space-y-1">
                <button
                  onClick={() => {
                    setExpandedGroup(expandedGroup === group.title ? null : group.title);
                    if (isSlim) setIsSlim(false);
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 mb-1 transition-colors rounded-md focus:outline-none cursor-pointer ${
                    !isSlim ? ui.hoverBg : ''
                  }`}
                >
                  {!isSlim ? (
                    <span className={`text-[12px] font-bold tracking-widest ${ui.textSecondary}`}>{group.title}</span>
                  ) : (
                    <span className="w-full text-center text-[10px] font-bold text-transparent select-none">-</span>
                  )}
                </button>

                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isSlim || isGroupExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <nav className="overflow-hidden space-y-0.5">
                    {group.items
                     .filter((item) => item.id !== 'juboStudio' || canAccessJubo)
                     .map((item) => {
                      const isActive = activeScreen === item.id;
                      const FallbackIcon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveScreen(item.id);
                            if (window.innerWidth < 768) setIsSidebarOpen(false);
                          }}
                          title={isSlim ? item.label : undefined}
                          className={`w-full flex items-center gap-3 rounded-xl text-[14px] font-medium transition-colors duration-200 focus:outline-none cursor-pointer ${
                            isSlim ? 'justify-center p-3' : 'px-3 py-2.5'
                          } ${isActive ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
                        >
                          <div className={`shrink-0 w-6 h-6 rounded-lg flex items-center justify-center ${isActive ? 'bg-[#3182F6]/15' : ''}`}>
                            <ChurchSketchIcon
                              name={item.sketch}
                              fallback={FallbackIcon}
                              className="w-[18px] h-[18px]"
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

        <div className={`shrink-0 p-4 border-t ${ui.border} flex flex-col gap-2.5`}>
          {canAccessAdminChat && (
            <button
              onClick={() => {
                setIsAdminChatOpen(true);
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              title={isSlim ? '관리자 호출' : undefined}
              className={`w-full flex items-center gap-2.5 rounded-xl text-[14px] font-medium transition-colors duration-200 cursor-pointer ${
                isSlim ? 'justify-center p-3' : 'px-3 py-2.5'
              } ${isAdminChatOpen ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
            >
              <MessageCircle className="shrink-0 w-[18px] h-[18px] text-[#F472B6]" />
              {!isSlim && <span className="font-bold">관리자 호출</span>}
            </button>
          )}

          {canAccessAdmin && (
            <button
              onClick={() => {
                setActiveScreen('adminConsole');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 rounded-xl text-[14px] font-medium transition-colors duration-200 cursor-pointer ${
                isSlim ? 'justify-center p-3' : 'px-3 py-2.5'
              } ${activeScreen === 'adminConsole' ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
            >
              <ChurchSketchIcon name="shield" fallback={Shield} className="shrink-0 w-[18px] h-[18px]" isDarkMode={isDark} />
              {!isSlim && <span className="font-bold">관리자 페이지</span>}
            </button>
          )}

          <button
            onClick={() => {
              setActiveScreen('guidebook');
              if (window.innerWidth < 768) setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl text-[14px] font-medium transition-colors duration-200 cursor-pointer ${
              isSlim ? 'justify-center p-3' : 'px-3 py-2.5'
            } ${activeScreen === 'guidebook' ? `${ui.activeBg} ${ui.activeText} shadow-xs font-bold` : `${ui.textPrimary} ${ui.hoverBg}`}`}
          >
            <ChurchSketchIcon name="workbook" fallback={BookOpen} className="shrink-0 w-[18px] h-[18px]" isDarkMode={isDark} />
            {!isSlim && <span>가이드북</span>}
          </button>

          {setIsDarkMode && (
            <div className="flex justify-center mb-1">
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                title="다크 모드 변경"
                className={`relative w-16 h-8 rounded-full shadow-inner flex items-center cursor-pointer transition-colors duration-300 ${
                  isDark ? 'bg-black/30 border border-white/10' : 'bg-slate-200/70 border border-slate-300'
                }`}
              >
                <div
                  className={`absolute w-6 h-6 rounded-full flex items-center justify-center shadow-sm transition-transform duration-300 ${
                    isDark ? 'translate-x-9 bg-[#2A3441]' : 'translate-x-1 bg-white'
                  }`}
                >
                  {isDark ? <Moon className="w-3.5 h-3.5 text-[#818CF8]" /> : <Sun className="w-3.5 h-3.5 text-[#EAB308]" />}
                </div>
              </button>
            </div>
          )}

          <button
            onClick={() => {
              if (window.confirm('로그아웃 하시겠습니까?')) {
                if (handleLogout) handleLogout();
                setActiveScreen('login');
                setIsSidebarOpen(false);
              }
            }}
            title={isSlim ? '로그아웃' : undefined}
            className={`w-full flex items-center gap-2.5 rounded-xl text-[13.5px] font-bold transition-colors cursor-pointer ${
              isSlim ? 'justify-center p-3' : 'px-3 py-2.5'
            } ${isDark ? 'text-rose-400 hover:bg-rose-500/10' : 'text-rose-500 hover:bg-rose-50'}`}
          >
            <LogOut className="shrink-0 w-[16px] h-[16px]" />
            {!isSlim && <span>로그아웃</span>}
          </button>
        </div>
      </aside>
    </>
  );
}