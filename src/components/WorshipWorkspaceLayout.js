// src/components/WorshipWorkspaceLayout.js
// 해성교회 예배 자막·송출 스튜디오 Pro v9 — 능동형 모듈화 워크스페이스 & 자유 배치(상·하·좌·우) 엔진
// - 모든 메뉴/패널을 7개 독립 모듈로 분리: 드래그 앤 드롭 또는 1클릭으로 좌/중/우/하단 및 위/아래 자유 배치
// - 컨테이너 실측 폭(ResizeObserver) 기반 PC 전 해상도 능동형 반응 (줄바꿈·찌그러짐 0%)
// - 1스텝 도구 허브 팝오버 (Ctrl+K / 클릭): 복잡한 고급 기능을 깔끔하게 정리해 한 번에 검색·실행
import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  GitBranch,
  GripHorizontal,
  HardDrive,
  LayoutGrid,
  Maximize2,
  Monitor,
  Palette,
  Play,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Tv,
  Wand2,
  X
} from 'lucide-react';

export const WORKSPACE_STORAGE_KEY = 'haesung_worship_workspace_v9';

export const WORKSPACE_MODULES = {
  bible_add: { id: 'bible_add', label: '말씀 · 콘텐츠 추가', shortLabel: '말씀추가', accent: 'text-amber-300', dot: 'bg-amber-400' },
  order_list: { id: 'order_list', label: '예배 순서 (큐시트)', shortLabel: '예배순서', accent: 'text-sky-300', dot: 'bg-sky-400' },
  slides_grid: { id: 'slides_grid', label: '슬라이드 월', shortLabel: '슬라이드', accent: 'text-white', dot: 'bg-white' },
  media_dock: { id: 'media_dock', label: '미디어 · PC폴더 · 칸쪼개기', shortLabel: '미디어독', accent: 'text-emerald-300', dot: 'bg-emerald-400' },
  program_monitor: { id: 'program_monitor', label: '송출 모니터 · 제어', shortLabel: '송출모니터', accent: 'text-rose-300', dot: 'bg-red-500' },
  focus_audio_macro: { id: 'focus_audio_macro', label: '포커스 · 음향 · 매크로', shortLabel: '포커스·음향', accent: 'text-violet-300', dot: 'bg-violet-400' },
  inspector: { id: 'inspector', label: '테마 · 폰트 · OBS 튜닝', shortLabel: '튜닝인스펙터', accent: 'text-amber-200', dot: 'bg-amber-300' }
};

export const WORKSPACE_PRESETS = {
  standard: {
    id: 'standard',
    label: '방송국 표준 3단',
    desc: '좌(순서) · 중(슬라이드) · 우(송출/튜닝)',
    zones: {
      left: ['bible_add', 'order_list'],
      center: ['slides_grid', 'media_dock'],
      right: ['program_monitor', 'focus_audio_macro', 'inspector'],
      bottom: []
    },
    collapsed: { focus_audio_macro: true },
    hidden: [],
    leftWidth: 268,
    rightWidth: 360
  },
  wide_slides: {
    id: 'wide_slides',
    label: '슬라이드 와이드 집중',
    desc: '넓은 슬라이드 + 하단 미디어·음향 바',
    zones: {
      left: ['order_list', 'bible_add'],
      center: ['slides_grid'],
      right: ['program_monitor', 'inspector'],
      bottom: ['media_dock', 'focus_audio_macro']
    },
    collapsed: { bible_add: true },
    hidden: [],
    leftWidth: 244,
    rightWidth: 344
  },
  mirrored: {
    id: 'mirrored',
    label: '좌·우 반전 (송출 좌측)',
    desc: '좌(송출/튜닝) · 중(슬라이드) · 우(순서)',
    zones: {
      left: ['program_monitor', 'inspector'],
      center: ['slides_grid', 'media_dock'],
      right: ['bible_add', 'order_list', 'focus_audio_macro'],
      bottom: []
    },
    collapsed: { focus_audio_macro: true },
    hidden: [],
    leftWidth: 356,
    rightWidth: 268
  },
  clean_live: {
    id: 'clean_live',
    label: '예배 진행 미니멀',
    desc: '예배 중 필수 3개 모듈만 깔끔하게 집중',
    zones: {
      left: ['order_list'],
      center: ['slides_grid'],
      right: ['program_monitor'],
      bottom: []
    },
    collapsed: {},
    hidden: ['bible_add', 'media_dock', 'focus_audio_macro', 'inspector'],
    leftWidth: 256,
    rightWidth: 376
  }
};

export function createDefaultWorkspaceConfig() {
  const p = WORKSPACE_PRESETS.standard;
  return {
    zones: {
      left: [...p.zones.left],
      center: [...p.zones.center],
      right: [...p.zones.right],
      bottom: [...p.zones.bottom]
    },
    collapsed: { ...p.collapsed },
    hidden: [...p.hidden],
    leftWidth: p.leftWidth,
    rightWidth: p.rightWidth
  };
}

export function loadWorkspaceConfig() {
  const fallback = createDefaultWorkspaceConfig();
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.zones) return fallback;

    const allKnown = Object.keys(WORKSPACE_MODULES);
    const seen = new Set();
    const cleanZone = (arr) =>
      (Array.isArray(arr) ? arr : []).filter((id) => {
        if (!WORKSPACE_MODULES[id] || seen.has(id)) return false;
        seen.add(id);
        return true;
      });

    const zones = {
      left: cleanZone(parsed.zones.left),
      center: cleanZone(parsed.zones.center),
      right: cleanZone(parsed.zones.right),
      bottom: cleanZone(parsed.zones.bottom)
    };
    // 누락된 신규 모듈이 있으면 기본 영역에 안전하게 복원
    allKnown.forEach((id) => {
      if (!seen.has(id)) zones.center.push(id);
    });

    return {
      zones,
      collapsed: parsed.collapsed && typeof parsed.collapsed === 'object' ? parsed.collapsed : {},
      hidden: Array.isArray(parsed.hidden) ? parsed.hidden.filter((id) => Boolean(WORKSPACE_MODULES[id])) : [],
      leftWidth: Math.max(210, Math.min(440, Number(parsed.leftWidth) || 268)),
      rightWidth: Math.max(280, Math.min(480, Number(parsed.rightWidth) || 360))
    };
  } catch (_) {
    return fallback;
  }
}

export function saveWorkspaceConfig(cfg) {
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(cfg));
  } catch (_) {}
}

export function moveWorkspaceModule(cfg, moduleId, targetZone, targetIndex = -1) {
  const nextZones = {
    left: cfg.zones.left.filter((id) => id !== moduleId),
    center: cfg.zones.center.filter((id) => id !== moduleId),
    right: cfg.zones.right.filter((id) => id !== moduleId),
    bottom: cfg.zones.bottom.filter((id) => id !== moduleId)
  };
  const dest = nextZones[targetZone] || nextZones.center;
  if (targetIndex >= 0 && targetIndex <= dest.length) {
    dest.splice(targetIndex, 0, moduleId);
  } else {
    dest.push(moduleId);
  }
  return {
    ...cfg,
    zones: nextZones,
    hidden: (cfg.hidden || []).filter((id) => id !== moduleId)
  };
}

export function stepWorkspaceModule(cfg, moduleId, zoneKey, delta) {
  const arr = [...(cfg.zones[zoneKey] || [])];
  const idx = arr.indexOf(moduleId);
  if (idx < 0) return cfg;
  const target = idx + delta;
  if (target < 0 || target >= arr.length) return cfg;
  const [moved] = arr.splice(idx, 1);
  arr.splice(target, 0, moved);
  return { ...cfg, zones: { ...cfg.zones, [zoneKey]: arr } };
}

// =====================================================================
// 1. 모듈화 카드 래퍼 (드래그 앤 드롭 상·하·좌·우 이동 + 접기/펼치기 + 1클릭 배치)
// =====================================================================
const ZONE_BADGES = [
  { id: 'left', label: '좌' },
  { id: 'center', label: '중' },
  { id: 'right', label: '우' },
  { id: 'bottom', label: '하' }
];

export function DockableModuleCard({
  moduleId,
  zoneKey,
  indexInZone,
  totalInZone,
  collapsed = false,
  editMode = false,
  fillHeight = false,
  headerExtra = null,
  onToggleCollapse,
  onHide,
  onStep,
  onMoveZone,
  onDragModuleStart,
  onDropOnModule,
  draggingModuleId,
  children
}) {
  const meta = WORKSPACE_MODULES[moduleId] || { label: moduleId, accent: 'text-slate-200', dot: 'bg-slate-400' };
  const [dragOverSelf, setDragOverSelf] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        if (!draggingModuleId || draggingModuleId === moduleId) return;
        e.preventDefault();
        e.stopPropagation();
        if (!dragOverSelf) setDragOverSelf(true);
      }}
      onDragLeave={() => {
        if (dragOverSelf) setDragOverSelf(false);
      }}
      onDrop={(e) => {
        if (!draggingModuleId || draggingModuleId === moduleId) return;
        e.preventDefault();
        e.stopPropagation();
        setDragOverSelf(false);
        onDropOnModule?.(draggingModuleId, zoneKey, indexInZone);
      }}
      className={`rounded-xl border flex flex-col overflow-hidden transition-all ${
        fillHeight && !collapsed ? 'flex-1 min-h-[260px]' : 'shrink-0'
      } ${
        dragOverSelf
          ? 'border-amber-400 ring-2 ring-amber-400/45 bg-[#131926]'
          : editMode
          ? 'border-sky-400/50 bg-[#0F1420] shadow-lg'
          : 'border-[#1E2536] bg-[#0E121B]'
      }`}
    >
      {/* 초슬림 모듈 헤더 (드래그 손잡이 + 접기 + 레이아웃 편집 컨트롤) */}
      <div
        draggable
        onDragStart={(e) => {
          e.stopPropagation();
          try {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', moduleId);
          } catch (_) {}
          onDragModuleStart?.(moduleId);
        }}
        onDragEnd={() => onDragModuleStart?.('')}
        className={`h-8 px-2.5 flex items-center justify-between gap-1.5 select-none shrink-0 border-b ${
          collapsed ? 'border-b-0' : 'border-[#1B2232]'
        } ${editMode ? 'bg-[#141C2E] cursor-grab active:cursor-grabbing' : 'bg-[#111622]/90 cursor-grab active:cursor-grabbing'}`}
        title="헤더를 드래그해서 좌·중·우·하단 어디든 원하는 위치로 이동할 수 있습니다"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`} />
          <span className={`text-[11px] font-black truncate whitespace-nowrap ${meta.accent}`}>{meta.label}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {!editMode && headerExtra}

          {editMode && (
            <>
              <button
                type="button"
                disabled={indexInZone === 0}
                onClick={() => onStep?.(moduleId, zoneKey, -1)}
                className="w-5 h-5 rounded bg-white/10 hover:bg-sky-400 hover:text-black text-slate-200 flex items-center justify-center disabled:opacity-25 cursor-pointer"
                title="위로 이동"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={indexInZone >= totalInZone - 1}
                onClick={() => onStep?.(moduleId, zoneKey, 1)}
                className="w-5 h-5 rounded bg-white/10 hover:bg-sky-400 hover:text-black text-slate-200 flex items-center justify-center disabled:opacity-25 cursor-pointer"
                title="아래로 이동"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
              <div className="inline-flex items-center rounded bg-black/45 p-0.5 gap-0.5 ml-0.5">
                {ZONE_BADGES.map((zb) => (
                  <button
                    key={zb.id}
                    type="button"
                    onClick={() => onMoveZone?.(moduleId, zb.id)}
                    className={`px-1.5 h-4 rounded text-[9px] font-black cursor-pointer whitespace-nowrap ${
                      zoneKey === zb.id ? 'bg-amber-400 text-black' : 'text-slate-400 hover:text-white'
                    }`}
                    title={`${zb.label} 영역으로 이동`}
                  >
                    {zb.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onHide?.(moduleId)}
                className="w-5 h-5 rounded bg-white/10 hover:bg-rose-500 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer ml-0.5"
                title="이 모듈 숨기기"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onToggleCollapse?.(moduleId)}
            className="w-5 h-5 rounded hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            title={collapsed ? '모듈 펼치기' : '모듈 접기'}
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className={fillHeight ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'p-2.5 space-y-2.5'}>
          {children}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 2. 드롭 가능한 영역 컨테이너 (좌 / 중 / 우 / 하단)
// =====================================================================
export function AdaptiveZoneContainer({
  zoneKey,
  zoneLabel,
  draggingModuleId,
  editMode,
  onDropInZone,
  horizontal = false,
  className = '',
  style = undefined,
  children
}) {
  const [over, setOver] = useState(false);

  return (
    <div
      style={style}
      onDragOver={(e) => {
        if (!draggingModuleId) return;
        e.preventDefault();
        if (!over) setOver(true);
      }}
      onDragLeave={() => {
        if (over) setOver(false);
      }}
      onDrop={(e) => {
        if (!draggingModuleId) return;
        e.preventDefault();
        setOver(false);
        onDropInZone?.(draggingModuleId, zoneKey);
      }}
      className={`${className} transition-colors ${
        over ? 'ring-2 ring-inset ring-amber-400/70 bg-amber-400/[0.04]' : ''
      }`}
    >
      {children}
      {(editMode || draggingModuleId) && (
        <div
          className={`shrink-0 rounded-xl border border-dashed px-3 py-2 text-center text-[10.5px] font-bold transition-colors whitespace-nowrap ${
            horizontal ? 'flex items-center justify-center min-w-[150px]' : ''
          } ${
            over
              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
              : 'border-[#273147] bg-[#0B0E17]/60 text-slate-500'
          }`}
        >
          + {zoneLabel} 영역에 모듈 놓기
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 3. PC 열 너비 자유 조절 스플리터 (좌↔중 / 중↔우)
// =====================================================================
export function VerticalResizeHandle({ onResizeDelta }) {
  const startXRef = useRef(0);
  const activeRef = useRef(false);

  useEffect(() => {
    const onMove = (e) => {
      if (!activeRef.current) return;
      const dx = e.clientX - startXRef.current;
      startXRef.current = e.clientX;
      if (dx !== 0) onResizeDelta?.(dx);
    };
    const onUp = () => {
      if (!activeRef.current) return;
      activeRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [onResizeDelta]);

  return (
    <div
      onPointerDown={(e) => {
        e.preventDefault();
        activeRef.current = true;
        startXRef.current = e.clientX;
        document.body.style.cursor = 'col-resize';
      }}
      className="w-1.5 shrink-0 cursor-col-resize bg-[#161B28] hover:bg-sky-400/80 active:bg-amber-400 transition-colors relative group"
      title="좌우로 드래그해 패널 너비를 자유롭게 조절하세요"
    >
      <div className="absolute inset-y-0 -left-1 -right-1" />
    </div>
  );
}

// =====================================================================
// 4. 레이아웃 편집 마스터 바 (프리셋 4종 + 모듈 ON/OFF 토글 + 초기화)
// =====================================================================
export function WorkspaceLayoutToolbar({
  config,
  onApplyPreset,
  onToggleHidden,
  onResetDefault,
  onClose
}) {
  return (
    <div className="shrink-0 px-3 py-2 border-b border-sky-500/35 bg-[#0E1626] flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300 font-black inline-flex items-center gap-1 whitespace-nowrap">
          <LayoutGrid className="w-3 h-3" /> 모듈 배치 편집 중
        </span>
        <span className="text-[10.5px] text-slate-400 hidden xl:inline whitespace-nowrap">
          각 모듈 상단 바를 끌거나 [좌·중·우·하 / ↑↓] 버튼으로 원하는 곳에 배치하세요
        </span>
        <div className="flex items-center gap-1 pl-1">
          {Object.values(WORKSPACE_PRESETS).map((pr) => (
            <button
              key={pr.id}
              type="button"
              onClick={() => onApplyPreset(pr)}
              title={pr.desc}
              className="h-6 px-2 rounded-md bg-[#162136] hover:bg-amber-400 hover:text-black border border-[#2A3A59] text-slate-200 text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors"
            >
              {pr.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1 flex-wrap">
        {Object.values(WORKSPACE_MODULES).map((m) => {
          const isHidden = (config.hidden || []).includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggleHidden(m.id)}
              className={`h-6 px-2 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                isHidden
                  ? 'bg-[#0B0E17] border-[#252D3F] text-slate-500 line-through'
                  : 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
              }`}
            >
              {isHidden ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
              <span>{m.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onResetDefault}
          className="h-6 px-2 rounded-md bg-white/10 hover:bg-white/20 text-amber-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ml-1"
        >
          <RotateCcw className="w-3 h-3" /> 초기화
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-6 px-2.5 rounded-md bg-amber-400 hover:bg-amber-300 text-black text-[10.5px] font-black cursor-pointer whitespace-nowrap"
        >
          배치 완료
        </button>
      </div>
    </div>
  );
}

// =====================================================================
// 5. 1-Step 원클릭 도구 허브 팝오버 (복잡한 고급 기능을 카테고리별로 한눈에!)
// =====================================================================
export function QuickToolHubPopover({
  isOpen,
  onClose,
  activeService,
  profilesCount = 0,
  localFolderName = '',
  pptStreamActive = false,
  onOpenPresets,
  onOpenQuickFill,
  onOpenScoreSlicer,
  onOpenNodeGraph,
  onConnectLocalFolder,
  onOpenHanaBible,
  onStartPptLive,
  onApplyServicePreset,
  onOpenStageWindow,
  onOpenObsWindow,
  onStartSoloFullscreen,
  onOpenSimpleMode
}) {
  if (!isOpen) return null;

  const groups = [
    {
      title: '예배 준비 · 자동화 (1-STEP)',
      items: [
        {
          icon: Wand2,
          color: 'text-emerald-300',
          bg: 'bg-emerald-500/15 border-emerald-500/35',
          title: '주간 10초 채우기',
          desc: '설교·성경·기도자·찬양만 한 번에 교체',
          action: onOpenQuickFill
        },
        {
          icon: BookmarkPlus,
          color: 'text-amber-300',
          bg: 'bg-amber-500/15 border-amber-500/35',
          title: `예배 프로필 프리셋 (${profilesCount})`,
          desc: '부서·절기별 전체 세팅 저장 및 1클릭 복원',
          action: onOpenPresets
        },
        {
          icon: Scissors,
          color: 'text-violet-300',
          bg: 'bg-violet-500/15 border-violet-500/35',
          title: '악보 자동 자르기',
          desc: 'A4 찬양 악보를 오선 단별로 자동 분할',
          action: onOpenScoreSlicer
        },
        {
          icon: Sparkles,
          color: 'text-teal-300',
          bg: 'bg-teal-500/15 border-teal-500/35',
          title: '하나바이블 공과 연동',
          desc: '공과 영상·말씀·준비물 패키지 일괄 가져오기',
          action: onOpenHanaBible
        }
      ]
    },
    {
      title: '노드 리뷰 · 로컬 미디어 · 외부 연동',
      items: [
        {
          icon: GitBranch,
          color: 'text-sky-300',
          bg: 'bg-sky-500/15 border-sky-500/35',
          title: '순서·영상·음악 노드 리뷰',
          desc: '다빈치 스타일 노드로 전체 예배 흐름 연결',
          action: onOpenNodeGraph
        },
        {
          icon: HardDrive,
          color: localFolderName ? 'text-emerald-300' : 'text-slate-300',
          bg: localFolderName ? 'bg-emerald-500/15 border-emerald-500/45' : 'bg-white/5 border-white/15',
          title: localFolderName ? `PC 폴더 연결됨 (${localFolderName})` : 'PC 로컬 미디어 폴더 연결',
          desc: '영상·사진·BGM을 0B 용량으로 즉시 연결',
          action: onConnectLocalFolder
        },
        {
          icon: Monitor,
          color: pptStreamActive ? 'text-sky-200' : 'text-sky-300',
          bg: pptStreamActive ? 'bg-sky-500/25 border-sky-400' : 'bg-white/5 border-white/15',
          title: pptStreamActive ? '외부 PPT 라이브 연결 중' : '외부 PowerPoint 창 라이브 연결',
          desc: 'PPT 원본 애니메이션·내장 영상 그대로 송출',
          action: onStartPptLive
        },
        {
          icon: BookOpen,
          color: 'text-amber-300',
          bg: 'bg-white/5 border-white/15',
          title: `[${activeService}] 기본 순서 세팅`,
          desc: '선택한 예배의 표준 큐시트로 깔끔하게 초기화',
          action: onApplyServicePreset
        }
      ]
    },
    {
      title: '송출 출력 창 · 1인 진행 모드',
      items: [
        {
          icon: Maximize2,
          color: 'text-slate-200',
          bg: 'bg-white/5 border-white/15',
          title: '무대 프롬프터 창 열기',
          desc: '강단 인도자용 현재/다음 자막 + 시계 모니터',
          action: onOpenStageWindow
        },
        {
          icon: Tv,
          color: 'text-emerald-300',
          bg: 'bg-emerald-500/15 border-emerald-500/35',
          title: '유튜브·OBS 하단 자막 창',
          desc: '그린/마젠타 크로마키 생방송 자막 전용 출력',
          action: onOpenObsWindow
        },
        {
          icon: Play,
          color: 'text-amber-300',
          bg: 'bg-amber-400/15 border-amber-400/40',
          title: '단독 전체화면 송출 (1인 진행)',
          desc: '모니터 1대로 송출 + 폰 리모컨 즉시 제어',
          action: onStartSoloFullscreen
        },
        {
          icon: Sliders,
          color: 'text-sky-300',
          bg: 'bg-white/5 border-white/15',
          title: '새벽·어르신 초간편 3단계 모드',
          desc: '복잡한 버튼 없이 큰 버튼 3단계로 바로 예배',
          action: onOpenSimpleMode
        }
      ]
    }
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[940] bg-black/55 backdrop-blur-sm flex items-start justify-center pt-14 px-3 pb-6 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] rounded-2xl bg-[#0F1420] border border-[#28334D] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-[#1F273B] flex items-center justify-between gap-2 bg-[#121828]">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-amber-400" />
            <span className="text-[13px] font-black text-white">예배 스튜디오 도구 허브</span>
            <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono text-slate-300">1-STEP LAUNCHER</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[75dvh] overflow-y-auto">
          {groups.map((grp) => (
            <div key={grp.title} className="space-y-2">
              <div className="text-[10.5px] font-mono font-black text-slate-400 tracking-wider">{grp.title}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {grp.items.map((item) => {
                  const Ic = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                        onClose();
                        item.action?.();
                      }}
                      className="p-3 rounded-xl bg-[#141A29] hover:bg-[#1B2438] border border-[#242E45] hover:border-sky-400/60 text-left flex items-start gap-3 cursor-pointer transition-all group"
                    >
                      <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.bg}`}>
                        <Ic className={`w-4 h-4 ${item.color}`} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12px] font-black text-white group-hover:text-amber-300 transition-colors truncate">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug break-keep">
                          {item.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

