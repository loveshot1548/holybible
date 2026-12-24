// src/components/BlossomStudioShell.js
// 블라썸토퍼 아틀리에 Pro v33 — 풀사이즈 능동형 캔버스 · 엣지 호버/드래그 자동 팝업 독 · 해상도별 반응형 쉘 + 장애 격리 커널
import React, { Component, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Hand,
  Maximize2,
  PanelLeft,
  PanelRight,
  RefreshCw,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

export const safeStorage = {
  load(key, fallback) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return fallback;
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_) {
      return fallback;
    }
  },
  save(key, value) {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      const serialized = JSON.stringify(value);
      if (serialized.length > 1800000) return false;
      window.localStorage.setItem(key, serialized);
      return true;
    } catch (_) {
      return false;
    }
  }
};

export function triggerFileDownload(content, filename, mime = 'text/plain;charset=utf-8') {
  try {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    return true;
  } catch (_) {
    return false;
  }
}

export class StudioErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errMsg: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errMsg: String(error?.message || '렌더링 연산 오류') };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined' && console.error) {
      console.error(`[BlossomStudioError:${this.props.studioName || 'Pro'}]`, error);
    }
  }

  handleRecover = () => {
    this.setState({ hasError: false, errMsg: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-[#F7F4EF] dark:bg-[#141210] text-[#231F1D] dark:text-[#F4EFEA]">
          <div className="max-w-sm w-full rounded-2xl border border-[#E5DDD4] dark:border-white/10 bg-white dark:bg-[#1E1B18] p-5 shadow-lg space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-[14px] font-extrabold">{this.props.studioName || '스튜디오'} 안전 복구 모드</div>
            <p className="text-[11.5px] opacity-75 leading-relaxed break-keep">
              일시적인 연산 오류가 감지되어 앱 전체 종료를 차단했습니다. 작업 데이터는 안전하게 보관됩니다.
            </p>
            <div className="text-[10px] font-mono opacity-60 bg-black/5 dark:bg-white/5 rounded-lg p-2 truncate">
              {this.state.errMsg}
            </div>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full h-9 rounded-xl bg-[#2A2421] dark:bg-[#C47B6A] text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> 스튜디오 즉시 복구
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function useAdaptiveStudioLayout() {
  const containerRef = useRef(null);
  const [size, setSize] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800
  }));

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r && r.width > 0) {
        setSize((prev) =>
          Math.abs(prev.w - r.width) >= 6 || Math.abs(prev.h - r.height) >= 6
            ? { w: Math.round(r.width), h: Math.round(r.height) }
            : prev
        );
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mode = size.w >= 1120 ? 'desktop' : size.w >= 760 ? 'tablet' : 'mobile';
  const isWide = size.w >= 1460;
  return {
    containerRef,
    width: size.w,
    height: size.h,
    mode,
    isWide,
    isDesktop: mode === 'desktop',
    isTablet: mode === 'tablet',
    isMobile: mode === 'mobile'
  };
}

export function dispatchFullCanvasEvent(active) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('blossom:fullscreen-canvas', { detail: { active: Boolean(active) } }));
}

export function AdaptiveStudioFrame({
  containerRef,
  mode,
  accentColor = '#0F766E',
  bgClass,
  panelClass,
  borderClass,
  btnClass,
  btnActiveClass,
  headerContent,
  subBarContent,
  leftTitle = '소재 · 라이브러리',
  rightTitle = '속성 · 출력',
  leftPanel,
  rightPanel,
  children,
  mobileSheetActions = []
}) {
  const [desktopLeftOpen, setDesktopLeftOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1520 : false));
  const [desktopRightOpen, setDesktopRightOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1520 : false));
  const [fullCanvas, setFullCanvas] = useState(false);
  const [hoverZone, setHoverZone] = useState('');
  const [overlayDrawer, setOverlayDrawer] = useState('');
  const [subBarExpanded, setSubBarExpanded] = useState(false);
  const [mobileSheetTall, setMobileSheetTall] = useState(false);
  const pointerDrawingRef = useRef(false);
  const hoverCloseTimerRef = useRef(null);
  const swipeEdgeRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (e.target && e.target.tagName === 'CANVAS') pointerDrawingRef.current = true;
    };
    const onUp = () => {
      pointerDrawingRef.current = false;
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, []);

  useEffect(() => {
    const onExternalToggle = (e) => {
      if (typeof e?.detail?.active === 'boolean') {
        setFullCanvas(e.detail.active);
        if (e.detail.active) {
          setOverlayDrawer('');
          setHoverZone('');
        }
      }
    };
    window.addEventListener('blossom:fullscreen-canvas', onExternalToggle);
    return () => window.removeEventListener('blossom:fullscreen-canvas', onExternalToggle);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setFullCanvas((prev) => {
          const next = !prev;
          dispatchFullCanvasEvent(next);
          if (next) {
            setOverlayDrawer('');
            setHoverZone('');
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => { if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current); }, []);

  const openHoverZone = (zone) => {
    if (pointerDrawingRef.current) return;
    if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
    setHoverZone(zone);
  };

  const scheduleCloseHoverZone = () => {
    if (hoverCloseTimerRef.current) clearTimeout(hoverCloseTimerRef.current);
    hoverCloseTimerRef.current = setTimeout(() => setHoverZone(''), 260);
  };

  const toggleFullCanvas = () => {
    const next = !fullCanvas;
    setFullCanvas(next);
    setHoverZone('');
    setOverlayDrawer('');
    dispatchFullCanvasEvent(next);
  };

  const handleTouchEdgeStart = (edge, e) => {
    const t = e.touches?.[0];
    if (!t) return;
    swipeEdgeRef.current = { edge, x: t.clientX, y: t.clientY };
  };
  const handleTouchEdgeMove = (e) => {
    if (!swipeEdgeRef.current) return;
    const t = e.touches?.[0];
    if (!t) return;
    const dx = t.clientX - swipeEdgeRef.current.x;
    const dy = t.clientY - swipeEdgeRef.current.y;
    const { edge } = swipeEdgeRef.current;
    if (edge === 'left' && dx > 20) {
      setOverlayDrawer('left');
      swipeEdgeRef.current = null;
    } else if (edge === 'right' && dx < -20) {
      setOverlayDrawer('right');
      swipeEdgeRef.current = null;
    } else if (edge === 'top' && dy > 20) {
      setHoverZone('top');
      swipeEdgeRef.current = null;
    }
  };
  const handleTouchEdgeEnd = () => { swipeEdgeRef.current = null; };

  const showDockedLeft = mode === 'desktop' && !fullCanvas && desktopLeftOpen;
  const showDockedRight = mode === 'desktop' && !fullCanvas && desktopRightOpen;
  const showFloatingLeft = (fullCanvas || !showDockedLeft) && (hoverZone === 'left' || overlayDrawer === 'left') && mode !== 'mobile';
  const showFloatingRight = (fullCanvas || !showDockedRight) && (hoverZone === 'right' || overlayDrawer === 'right') && mode !== 'mobile';
  const showFloatingTop = fullCanvas && hoverZone === 'top';

  return (
    <div ref={containerRef} className={`h-full w-full min-w-0 flex flex-col overflow-hidden relative ${bgClass}`}>
      {!fullCanvas && (
        <div className={`shrink-0 border-b z-30 ${panelClass} ${borderClass}`}>
          <div className={mode === 'mobile' ? 'px-2 py-1 flex items-center justify-between gap-1' : 'h-[40px] px-2.5 flex items-center justify-between gap-1.5 flex-nowrap'}>
            {mode !== 'mobile' && (
              <button
                type="button"
                onClick={() => (mode === 'desktop' ? setDesktopLeftOpen((v) => !v) : setOverlayDrawer((d) => (d === 'left' ? '' : 'left')))}
                title={`${leftTitle} 고정/접기`}
                className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${(mode === 'desktop' ? desktopLeftOpen : overlayDrawer === 'left') ? btnActiveClass : btnClass}`}
              >
                <PanelLeft className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">{leftTitle.split('·')[0].trim()}</span>
              </button>
            )}

            <div className={mode === 'mobile' ? 'flex-1 min-w-0' : 'flex-1 min-w-0 overflow-x-auto no-sb flex items-center flex-nowrap'}>
              {headerContent}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {subBarContent && (
                <button
                  type="button"
                  onClick={() => setSubBarExpanded((v) => !v)}
                  title="판재·용지 규격 바 펼치기/접기"
                  className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-0.5 shrink-0 cursor-pointer ${subBarExpanded ? btnActiveClass : btnClass}`}
                >
                  <span>규격</span>
                  {subBarExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullCanvas}
                title="풀사이즈 캔버스 집중 모드 (Tab)"
                className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${btnClass}`}
              >
                <Maximize2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span className="hidden xl:inline">풀화면</span>
              </button>

              {mode !== 'mobile' && (
                <button
                  type="button"
                  onClick={() => (mode === 'desktop' ? setDesktopRightOpen((v) => !v) : setOverlayDrawer((d) => (d === 'right' ? '' : 'right')))}
                  title={`${rightTitle} 고정/접기`}
                  className={`h-[28px] px-2 rounded-lg border text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${(mode === 'desktop' ? desktopRightOpen : overlayDrawer === 'right') ? btnActiveClass : btnClass}`}
                >
                  <span className="hidden 2xl:inline">{rightTitle.split('·')[0].trim()}</span>
                  <PanelRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {subBarContent && subBarExpanded && (
            <div className={`border-t overflow-x-auto no-sb ${borderClass}`}>
              {subBarContent}
            </div>
          )}
        </div>
      )}

      {fullCanvas && (
        <>
          <div
            onMouseEnter={() => openHoverZone('top')}
            onTouchStart={(e) => handleTouchEdgeStart('top', e)}
            onTouchMove={handleTouchEdgeMove}
            onTouchEnd={handleTouchEdgeEnd}
            className="absolute top-0 left-16 right-16 h-[12px] z-[60] flex justify-center items-start"
          >
            <button
              type="button"
              onClick={() => setHoverZone((z) => (z === 'top' ? '' : 'top'))}
              title="상단 도구 펼치기 (마우스 호버 또는 터치)"
              className={`mt-1 px-3 py-0.5 rounded-full border text-[9.5px] font-extrabold shadow-md backdrop-blur-md opacity-70 hover:opacity-100 transition-opacity cursor-pointer inline-flex items-center gap-1 ${panelClass} ${borderClass}`}
            >
              <ChevronDown className="w-3 h-3" /> 메뉴 · 규격
            </button>
          </div>

          {showFloatingTop && (
            <div
              onMouseEnter={() => openHoverZone('top')}
              onMouseLeave={scheduleCloseHoverZone}
              className={`absolute top-2 left-3 right-3 z-[65] rounded-2xl border shadow-2xl backdrop-blur-xl overflow-hidden ${panelClass} ${borderClass}`}
            >
              <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0 overflow-x-auto no-sb flex items-center">{headerContent}</div>
                <button
                  type="button"
                  onClick={toggleFullCanvas}
                  className={`h-[28px] px-2.5 rounded-lg text-[10.5px] font-black shrink-0 cursor-pointer ${btnActiveClass}`}
                >
                  풀화면 종료 (Tab)
                </button>
              </div>
              {subBarContent && (
                <div className={`border-t overflow-x-auto no-sb ${borderClass}`}>
                  {subBarContent}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {showDockedLeft && (
          <aside className={`w-[244px] xl:w-[260px] shrink-0 border-r flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
            {leftPanel}
          </aside>
        )}

        <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
          {children}

          {mode !== 'mobile' && !showDockedLeft && !showFloatingLeft && (
            <div
              onMouseEnter={() => openHoverZone('left')}
              onTouchStart={(e) => handleTouchEdgeStart('left', e)}
              onTouchMove={handleTouchEdgeMove}
              onTouchEnd={handleTouchEdgeEnd}
              className="absolute left-0 top-12 bottom-12 w-[14px] z-[55] flex items-center"
            >
              <button
                type="button"
                onClick={() => setOverlayDrawer('left')}
                title={`${leftTitle} 팝업 열기 (마우스 호버)`}
                className={`ml-0.5 py-3 px-1 rounded-r-xl border border-l-0 shadow-lg backdrop-blur-md opacity-75 hover:opacity-100 cursor-pointer flex flex-col items-center gap-1 ${panelClass} ${borderClass}`}
              >
                <ChevronRight className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span className="text-[9px] font-extrabold [writing-mode:vertical-rl] tracking-tight">
                  {leftTitle.split('·')[0].trim()}
                </span>
              </button>
            </div>
          )}

          {mode !== 'mobile' && !showDockedRight && !showFloatingRight && (
            <div
              onMouseEnter={() => openHoverZone('right')}
              onTouchStart={(e) => handleTouchEdgeStart('right', e)}
              onTouchMove={handleTouchEdgeMove}
              onTouchEnd={handleTouchEdgeEnd}
              className="absolute right-0 top-12 bottom-12 w-[14px] z-[55] flex items-center justify-end"
            >
              <button
                type="button"
                onClick={() => setOverlayDrawer('right')}
                title={`${rightTitle} 팝업 열기 (마우스 호버)`}
                className={`mr-0.5 py-3 px-1 rounded-l-xl border border-r-0 shadow-lg backdrop-blur-md opacity-75 hover:opacity-100 cursor-pointer flex flex-col items-center gap-1 ${panelClass} ${borderClass}`}
              >
                <ChevronLeft className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span className="text-[9px] font-extrabold [writing-mode:vertical-rl] tracking-tight">
                  {rightTitle.split('·')[0].trim()}
                </span>
              </button>
            </div>
          )}

          {showFloatingLeft && (
            <aside
              onMouseEnter={() => openHoverZone('left')}
              onMouseLeave={() => { if (overlayDrawer !== 'left') scheduleCloseHoverZone(); }}
              className={`absolute top-2 left-2 bottom-2 w-[274px] max-w-[82vw] z-[62] rounded-2xl border shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden ${panelClass} ${borderClass}`}
            >
              <div className={`shrink-0 h-[36px] px-3 border-b flex items-center justify-between text-[11.5px] font-extrabold ${borderClass}`}>
                <span className="truncate" style={{ color: accentColor }}>{leftTitle}</span>
                <div className="flex items-center gap-1">
                  {mode === 'desktop' && !fullCanvas && (
                    <button type="button" onClick={() => { setDesktopLeftOpen(true); setOverlayDrawer(''); setHoverZone(''); }} className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border cursor-pointer ${btnClass}`}>고정</button>
                  )}
                  <button type="button" onClick={() => { setOverlayDrawer(''); setHoverZone(''); }} className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{leftPanel}</div>
            </aside>
          )}

          {showFloatingRight && (
            <aside
              onMouseEnter={() => openHoverZone('right')}
              onMouseLeave={() => { if (overlayDrawer !== 'right') scheduleCloseHoverZone(); }}
              className={`absolute top-2 right-2 bottom-2 w-[280px] max-w-[84vw] z-[62] rounded-2xl border shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden ${panelClass} ${borderClass}`}
            >
              <div className={`shrink-0 h-[36px] px-3 border-b flex items-center justify-between text-[11.5px] font-extrabold ${borderClass}`}>
                <span className="truncate" style={{ color: accentColor }}>{rightTitle}</span>
                <div className="flex items-center gap-1">
                  {mode === 'desktop' && !fullCanvas && (
                    <button type="button" onClick={() => { setDesktopRightOpen(true); setOverlayDrawer(''); setHoverZone(''); }} className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border cursor-pointer ${btnClass}`}>고정</button>
                  )}
                  <button type="button" onClick={() => { setOverlayDrawer(''); setHoverZone(''); }} className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{rightPanel}</div>
            </aside>
          )}
        </main>

        {showDockedRight && (
          <aside className={`w-[252px] xl:w-[272px] shrink-0 border-l flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
            {rightPanel}
          </aside>
        )}
      </div>

      {mode === 'mobile' && overlayDrawer && (
        <div className={`shrink-0 ${mobileSheetTall ? 'h-[70dvh] max-h-[620px]' : 'h-[46dvh] max-h-[410px]'} transition-[height] duration-150 border-t shadow-[0_-10px_28px_rgba(0,0,0,0.20)] flex flex-col z-40 overscroll-contain ${panelClass} ${borderClass}`}>
          <div className="shrink-0 pt-1.5 flex justify-center">
            <button type="button" aria-label="시트 높이 전환" onClick={() => setMobileSheetTall((v) => !v)} className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25 cursor-pointer" />
          </div>
          <div className={`shrink-0 h-[36px] px-3.5 border-b flex items-center justify-between gap-2 ${borderClass}`}>
            <span className="text-[12px] font-extrabold whitespace-nowrap truncate" style={{ color: accentColor }}>
              {overlayDrawer === 'left' ? leftTitle : rightTitle}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => setMobileSheetTall((v) => !v)} className={`h-[26px] px-2 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${btnClass}`}>
                {mobileSheetTall ? '반화면' : '크게보기'}
              </button>
              <button type="button" onClick={() => setOverlayDrawer('')} className={`h-[26px] px-2 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer ${btnClass}`}>
                닫기
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {overlayDrawer === 'left' ? leftPanel : rightPanel}
          </div>
        </div>
      )}

      {mode === 'mobile' && !fullCanvas && (
        <nav className={`shrink-0 border-t px-2 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] flex items-center gap-1.5 overflow-x-auto no-sb z-40 ${panelClass} ${borderClass}`}>
          <button
            type="button"
            onClick={() => setOverlayDrawer((d) => (d === 'left' ? '' : 'left'))}
            className={`flex-1 min-w-[60px] h-[42px] px-1.5 rounded-xl border text-[10px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${overlayDrawer === 'left' ? btnActiveClass : btnClass}`}
          >
            <PanelLeft className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{leftTitle.split('·')[0].trim()}</span>
          </button>
          <button
            type="button"
            onClick={() => setOverlayDrawer((d) => (d === 'right' ? '' : 'right'))}
            className={`flex-1 min-w-[60px] h-[42px] px-1.5 rounded-xl border text-[10px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${overlayDrawer === 'right' ? btnActiveClass : btnClass}`}
          >
            <PanelRight className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{rightTitle.split('·')[0].trim()}</span>
          </button>
          {mobileSheetActions.map((act) => {
            const IC = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={act.onClick}
                className={`flex-1 min-w-[62px] h-[42px] px-1.5 rounded-xl border text-[10px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${act.active ? btnActiveClass : btnClass}`}
              >
                {IC && <IC className="w-4 h-4 shrink-0" />}
                <span className="whitespace-nowrap">{act.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function ZoomableCanvasViewport({
  isDark = false,
  accentColor = '#0F766E',
  minZoom = 0.35,
  maxZoom = 4.5,
  className = '',
  children
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const [spacePan, setSpacePan] = useState(false);
  const panDragRef = useRef(null);
  const pinchRef = useRef(null);

  const clampZoom = (z) => Math.max(minZoom, Math.min(maxZoom, Number(z.toFixed(2))));

  useEffect(() => {
    const onDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.code === 'Space' && !e.repeat) setSpacePan(true);
    };
    const onUp = (e) => { if (e.code === 'Space') setSpacePan(false); };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.9;
      setZoom((z) => clampZoom(z * factor));
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      pinchRef.current = { dist: Math.hypot(dx, dy), z0: zoom, mx, my, px0: pan.x, py0: pan.y };
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchRef.current) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const dist = Math.hypot(dx, dy);
      const nextZ = clampZoom(pinchRef.current.z0 * (dist / Math.max(12, pinchRef.current.dist)));
      setZoom(nextZ);
      setPan({
        x: Math.round(pinchRef.current.px0 + (mx - pinchRef.current.mx)),
        y: Math.round(pinchRef.current.py0 + (my - pinchRef.current.my))
      });
    }
  };

  const handleTouchEnd = (e) => { if (e.touches.length < 2) pinchRef.current = null; };

  const activePan = panMode || spacePan;

  const handlePanPointerDown = (e) => {
    if (!activePan) return;
    e.stopPropagation();
    panDragRef.current = { sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
  };

  const handlePanPointerMove = (e) => {
    if (!panDragRef.current) return;
    e.stopPropagation();
    setPan({
      x: Math.round(panDragRef.current.ox + (e.clientX - panDragRef.current.sx)),
      y: Math.round(panDragRef.current.oy + (e.clientY - panDragRef.current.sy))
    });
  };

  const handlePanPointerUp = () => { panDragRef.current = null; };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setPanMode(false);
  };

  return (
    <div
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative flex-1 w-full h-full min-h-0 overflow-hidden flex items-center justify-center select-none ${className}`}
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: pinchRef.current || panDragRef.current ? 'none' : 'transform 90ms ease-out'
        }}
        className="w-full h-full flex items-center justify-center relative p-1 sm:p-2"
      >
        {children}
        {activePan && (
          <div
            onPointerDown={handlePanPointerDown}
            onPointerMove={handlePanPointerMove}
            onPointerUp={handlePanPointerUp}
            onPointerCancel={handlePanPointerUp}
            className="absolute inset-0 z-20 cursor-grab active:cursor-grabbing touch-none"
          />
        )}
      </div>

      <div
        className={`absolute bottom-2.5 right-2.5 z-30 inline-flex items-center gap-0.5 p-1 rounded-xl border shadow-lg backdrop-blur-md ${
          isDark ? 'bg-[#1A1D20]/90 border-white/15 text-[#F4EFEA]' : 'bg-white/95 border-[#DED6CA] text-[#1F1C1A]'
        }`}
      >
        <button type="button" onClick={() => setZoom((z) => clampZoom(z - 0.25))} title="축소" className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer">
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={resetView} title="화면 맞춤 (100%)" className="h-7 px-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 font-mono text-[10.5px] font-black cursor-pointer min-w-[44px]">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" onClick={() => setZoom((z) => clampZoom(z + 0.25))} title="확대" className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer">
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-black/10 dark:bg-white/15 mx-0.5" />
        <button type="button" onClick={() => setPanMode((v) => !v)} title="화면 이동 (또는 Space 누른 채 드래그)" style={activePan ? { backgroundColor: accentColor, color: '#FFFFFF' } : undefined} className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer">
          <Hand className="w-3.5 h-3.5" />
        </button>
        {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
          <button type="button" onClick={resetView} title="원래 위치로 맞춤" className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer">
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
