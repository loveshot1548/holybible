// src/components/BlossomStudioShell.js
// 블라썸토퍼 아틀리에 Pro v28.1 — PC·태블릿·모바일 완전 최적화 능동형 레이아웃 쉘 + 장애 격리 커널
import React, { Component, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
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
      window.localStorage.setItem(key, JSON.stringify(value));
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
        setSize((prev) => (Math.abs(prev.w - r.width) >= 6 || Math.abs(prev.h - r.height) >= 6 ? { w: Math.round(r.width), h: Math.round(r.height) } : prev));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mode = size.w >= 1120 ? 'desktop' : size.w >= 760 ? 'tablet' : 'mobile';
  return { containerRef, width: size.w, height: size.h, mode, isDesktop: mode === 'desktop', isTablet: mode === 'tablet', isMobile: mode === 'mobile' };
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
  const [desktopLeftOpen, setDesktopLeftOpen] = useState(true);
  const [desktopRightOpen, setDesktopRightOpen] = useState(true);
  const [overlayDrawer, setOverlayDrawer] = useState('');
  const [mobileSheetTall, setMobileSheetTall] = useState(false);
  const [mobileSubBarOpen, setMobileSubBarOpen] = useState(false);

  useEffect(() => {
    if (mode === 'desktop') setOverlayDrawer('');
  }, [mode]);

  const showDesktopLeft = mode === 'desktop' && desktopLeftOpen;
  const showDesktopRight = mode === 'desktop' && desktopRightOpen;

  return (
    <div ref={containerRef} className={`h-full w-full min-w-0 flex flex-col overflow-hidden relative ${bgClass}`}>
      {/* 반응형 스튜디오 헤더 (PC 1단 고정 · 모바일 자연 2단 배치로 상단 버튼·커팅탭 100% 원클릭 노출) */}
      <div className={`shrink-0 border-b ${panelClass} ${borderClass}`}>
        <div className={mode === 'mobile' ? 'px-2.5 py-1.5 flex items-center justify-between gap-1.5' : 'h-[46px] px-3 flex items-center justify-between gap-2 flex-nowrap'}>
          {mode !== 'mobile' && (
            <button
              type="button"
              onClick={() => (mode === 'desktop' ? setDesktopLeftOpen((v) => !v) : setOverlayDrawer((d) => (d === 'left' ? '' : 'left')))}
              title={`${leftTitle} 열기/닫기`}
              className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${(mode === 'desktop' ? desktopLeftOpen : overlayDrawer === 'left') ? btnActiveClass : btnClass}`}
            >
              <PanelLeft className="w-3.5 h-3.5" />
            </button>
          )}

          <div className={mode === 'mobile' ? 'flex-1 min-w-0' : 'flex-1 min-w-0 overflow-x-auto no-sb flex items-center flex-nowrap'}>
            {headerContent}
          </div>

          {mode !== 'mobile' && (
            <button
              type="button"
              onClick={() => (mode === 'desktop' ? setDesktopRightOpen((v) => !v) : setOverlayDrawer((d) => (d === 'right' ? '' : 'right')))}
              title={`${rightTitle} 열기/닫기`}
              className={`w-[30px] h-[30px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${(mode === 'desktop' ? desktopRightOpen : overlayDrawer === 'right') ? btnActiveClass : btnClass}`}
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {subBarContent && (
          mode === 'mobile' ? (
            <div className={`border-t ${borderClass}`}>
              <button
                type="button"
                onClick={() => setMobileSubBarOpen((v) => !v)}
                className="w-full h-[26px] px-3 flex items-center justify-between text-[10.5px] font-extrabold opacity-80 cursor-pointer"
              >
                <span>규격 · 세부 도구 {mobileSubBarOpen ? '접기' : '펼치기'}</span>
                {mobileSubBarOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {mobileSubBarOpen && (
                <div className={`border-t overflow-x-auto no-sb ${borderClass}`}>
                  {subBarContent}
                </div>
              )}
            </div>
          ) : (
            <div className={`border-t overflow-x-auto no-sb ${borderClass}`}>
              {subBarContent}
            </div>
          )
        )}
      </div>

      {/* 메인 3단 작업 영역 (고정폭 사이드바 + 풀블리드 중앙 캔버스) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {showDesktopLeft && (
          <aside className={`w-[256px] xl:w-[272px] shrink-0 border-r flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
            {leftPanel}
          </aside>
        )}

        <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
          {children}
        </main>

        {showDesktopRight && (
          <aside className={`w-[264px] xl:w-[284px] shrink-0 border-l flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
            {rightPanel}
          </aside>
        )}

        {/* 태블릿 오버레이 드로어 */}
        {mode === 'tablet' && overlayDrawer && (
          <div className="absolute inset-0 z-40 flex bg-black/35 backdrop-blur-[1px]" onClick={() => setOverlayDrawer('')}>
            {overlayDrawer === 'left' && (
              <aside onClick={(e) => e.stopPropagation()} className={`w-[296px] max-w-[82vw] h-full border-r shadow-2xl flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
                <div className={`shrink-0 h-[42px] px-3.5 border-b flex items-center justify-between text-[12px] font-extrabold ${borderClass}`}>
                  <span className="whitespace-nowrap">{leftTitle}</span>
                  <button type="button" onClick={() => setOverlayDrawer('')} className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{leftPanel}</div>
              </aside>
            )}
            <div className="flex-1" />
            {overlayDrawer === 'right' && (
              <aside onClick={(e) => e.stopPropagation()} className={`w-[304px] max-w-[84vw] h-full border-l shadow-2xl flex flex-col overflow-hidden ${panelClass} ${borderClass}`}>
                <div className={`shrink-0 h-[42px] px-3.5 border-b flex items-center justify-between text-[12px] font-extrabold ${borderClass}`}>
                  <span className="whitespace-nowrap">{rightTitle}</span>
                  <button type="button" onClick={() => setOverlayDrawer('')} className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"><X className="w-4 h-4" /></button>
                </div>
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{rightPanel}</div>
              </aside>
            )}
          </div>
        )}
      </div>

      {/* 모바일 전용 하단 바텀시트 (높이 전환 지원: 반화면 ↔ 크게 보기) */}
      {mode === 'mobile' && overlayDrawer && (
        <div className={`shrink-0 ${mobileSheetTall ? 'h-[70dvh] max-h-[620px]' : 'h-[46dvh] max-h-[410px]'} transition-[height] duration-150 border-t shadow-[0_-10px_28px_rgba(0,0,0,0.20)] flex flex-col z-40 overscroll-contain ${panelClass} ${borderClass}`}>
          <div className="shrink-0 pt-1.5 flex justify-center">
            <button type="button" aria-label="시트 높이 전환" onClick={() => setMobileSheetTall((v) => !v)} className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25 cursor-pointer" />
          </div>
          <div className={`shrink-0 h-[38px] px-3.5 border-b flex items-center justify-between gap-2 ${borderClass}`}>
            <span className="text-[12px] font-extrabold whitespace-nowrap truncate" style={{ color: accentColor }}>
              {overlayDrawer === 'left' ? leftTitle : rightTitle}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => setMobileSheetTall((v) => !v)} className={`h-[28px] px-2.5 rounded-lg border text-[10.5px] font-bold whitespace-nowrap cursor-pointer ${btnClass}`}>
                {mobileSheetTall ? '반화면' : '크게보기'}
              </button>
              <button type="button" onClick={() => setOverlayDrawer('')} className={`h-[28px] px-2.5 rounded-lg border text-[11px] font-bold whitespace-nowrap cursor-pointer ${btnClass}`}>
                닫기
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {overlayDrawer === 'left' ? leftPanel : rightPanel}
          </div>
        </div>
      )}

      {/* 모바일 터치 최적화 하단 도크 (메뉴 축약 없이 전체 원클릭 접근) */}
      {mode === 'mobile' && (
        <nav className={`shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center gap-1.5 overflow-x-auto no-sb z-40 ${panelClass} ${borderClass}`}>
          <button
            type="button"
            onClick={() => setOverlayDrawer((d) => (d === 'left' ? '' : 'left'))}
            className={`flex-1 min-w-[64px] h-[46px] px-1.5 rounded-xl border text-[10.5px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${overlayDrawer === 'left' ? btnActiveClass : btnClass}`}
          >
            <PanelLeft className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{leftTitle.split('·')[0].trim()}</span>
          </button>
          <button
            type="button"
            onClick={() => setOverlayDrawer((d) => (d === 'right' ? '' : 'right'))}
            className={`flex-1 min-w-[64px] h-[46px] px-1.5 rounded-xl border text-[10.5px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${overlayDrawer === 'right' ? btnActiveClass : btnClass}`}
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
                className={`flex-1 min-w-[66px] h-[46px] px-1.5 rounded-xl border text-[10.5px] font-extrabold flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0 ${act.active ? btnActiveClass : btnClass}`}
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
  minZoom = 0.5,
  maxZoom = 3.5,
  className = '',
  children
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);
  const panDragRef = useRef(null);
  const pinchRef = useRef(null);

  const clampZoom = (z) => Math.max(minZoom, Math.min(maxZoom, Number(z.toFixed(2))));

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

  const handleTouchEnd = (e) => {
    if (e.touches.length < 2) pinchRef.current = null;
  };

  const handlePanPointerDown = (e) => {
    if (!panMode) return;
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

  const handlePanPointerUp = () => {
    panDragRef.current = null;
  };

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
      className={`relative flex-1 w-full min-h-0 overflow-hidden flex items-center justify-center select-none ${className}`}
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
          transition: pinchRef.current || panDragRef.current ? 'none' : 'transform 90ms ease-out'
        }}
        className="w-full h-full flex items-center justify-center relative"
      >
        {children}
        {panMode && (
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
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z - 0.2))}
          title="축소"
          className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title="100% 화면 맞춤"
          className="h-7 px-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 font-mono text-[10.5px] font-black cursor-pointer min-w-[44px]"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z + 0.2))}
          title="확대"
          className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-black/10 dark:bg-white/15 mx-0.5" />
        <button
          type="button"
          onClick={() => setPanMode((v) => !v)}
          title="화면 이동(손바닥)"
          style={panMode ? { backgroundColor: accentColor, color: '#FFFFFF' } : undefined}
          className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <Hand className="w-3.5 h-3.5" />
        </button>
        {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
          <button
            type="button"
            onClick={resetView}
            title="원래 위치"
            className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
