// src/components/HaesungWorshipDirectorModal.js
// Worship Scenario Director (주일·수요·새벽·청년·블라썸 별도 호출) · Concept Vault · Custom Individual Stages · Live Signal Node Rack
import React, { useState, useEffect } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Layers,
  Monitor,
  Palette,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Waypoints,
  X
} from 'lucide-react';

export const SCENARIO_TAG_OPTIONS = ['주일 대예배', '수요예배', '새벽기도회', '금요집회', '청년워십', '유치부예배', '블라썸 공방', '특별행사'];

export const CUSTOM_STAGE_LAYOUTS = [
  { id: 'audience', label: '회중석 메인 (풀 4K 자막)' },
  { id: 'stage', label: '강대상 프롬프터 (다음줄·시계)' },
  { id: 'obs_lower', label: 'OBS·유튜브 하단 자막 (크로마키)' },
  { id: 'center_led', label: '센터 LED (배경·무드 전용)' },
  { id: 'blossom_tv', label: '블라썸·로비 사이니지 (로고+안내)' }
];

export function WorshipSignalNodeRack({
  style,
  propsCfg,
  routing,
  customStages = [],
  activeCueTitle = '',
  onUpdateStyle,
  onUpdateProps,
  onOpenNodeGraph,
  onOpenStageManager
}) {
  const [selectedNode, setSelectedNode] = useState('bg');

  const nodes = [
    {
      id: 'source',
      title: '1. 자막 · 노래방 가사 소스 노드',
      sub: `${activeCueTitle || '활성 순서'} · 전환 ${style.transition || 'fade'}`,
      active: routing?.audience?.text !== false,
      color: 'border-amber-400/60 text-amber-200'
    },
    {
      id: 'bg',
      title: '2. 4K 네온VJ · 모션 배경 노드',
      sub: style.bgType === 'neon_vj'
        ? `4K 네온VJ: ${style.bgNeonId || 'neon_aurora'} (${style.bgMotionSpeed || 1}x)`
        : style.bgType === 'motion'
        ? `모션 배경: ${style.bgMotionId || '기본'}`
        : `배경 타입: ${style.bgType || 'gradient'}`,
      active: routing?.audience?.bg !== false,
      color: 'border-sky-400/60 text-sky-200'
    },
    {
      id: 'fx',
      title: '3. 포커스 · 블러 · 비네팅 FX 노드',
      sub: `포커스 ${style.focusMode || 'normal'} · 블러 ${style.focusBlur || 0}px · 어둡기 ${style.bgDim || 0}%`,
      active: Boolean(style.focusBlur || style.focusVignette || style.bgDim || (style.focusMode && style.focusMode !== 'normal')),
      color: 'border-purple-400/60 text-purple-200'
    },
    {
      id: 'overlay',
      title: '4. 소품 · 시계 · 로고 오버레이 노드',
      sub: `로고 ${propsCfg?.logoBugEnabled ? 'ON' : 'OFF'} · 시계 ${propsCfg?.cornerClockEnabled ? 'ON' : 'OFF'} · 반짝임 ${style.bgEffect || 'none'}`,
      active: Boolean(propsCfg?.logoBugEnabled || propsCfg?.cornerClockEnabled || (style.bgEffect && style.bgEffect !== 'none')),
      color: 'border-pink-400/60 text-pink-200'
    },
    {
      id: 'outputs',
      title: '5. 멀티 스테이지 출력 버스',
      sub: `기본 4대 + 커스텀 스테이지 ${customStages.length}대 송출 대기`,
      active: true,
      color: 'border-emerald-400/60 text-emerald-200'
    }
  ];

  return (
    <div className="p-3 rounded-lg bg-[#141822] border border-[#222631] space-y-3 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-black text-sky-300 inline-flex items-center gap-1">
          <Waypoints className="w-3.5 h-3.5" /> 라이브 시그널 노드 체인
        </span>
        <button
          type="button"
          onClick={onOpenNodeGraph}
          className="h-6 px-2 rounded bg-sky-500/20 hover:bg-sky-400 hover:text-black border border-sky-400/45 text-sky-200 text-[10px] font-black cursor-pointer"
        >
          전체 노드 그래프 →
        </button>
      </div>

      <div className="p-2.5 rounded-xl bg-[#080B12] border border-white/10 space-y-1.5">
        {nodes.map((nd, idx) => (
          <React.Fragment key={nd.id}>
            <div
              onClick={() => setSelectedNode(nd.id)}
              className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition-all ${
                selectedNode === nd.id ? `${nd.color} bg-white/10` : 'border-white/10 bg-white/[0.02] text-slate-300'
              }`}
            >
              <div className="min-w-0">
                <div className="font-black truncate text-[11px]">{nd.title}</div>
                <div className="font-mono text-[9.5px] text-slate-400 truncate">{nd.sub}</div>
              </div>
              <span className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-black shrink-0 ${nd.active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-500'}`}>
                {nd.active ? 'ACTIVE' : 'BYPASS'}
              </span>
            </div>
            {idx < nodes.length - 1 && (
              <div className="w-0.5 h-2.5 bg-gradient-to-b from-sky-400/70 to-amber-400/70 mx-auto" />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="p-2.5 rounded-xl bg-[#0B0E16] border border-white/10 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-black text-amber-300 text-[10.5px]">선택 노드 실시간 튜닝 ({selectedNode.toUpperCase()})</span>
          {selectedNode === 'outputs' && (
            <button type="button" onClick={onOpenStageManager} className="text-[10px] font-black text-emerald-300 underline cursor-pointer">
              커스텀 스테이지 관리
            </button>
          )}
        </div>

        <label className="block space-y-0.5 text-[10.5px]">
          <div className="flex justify-between"><span>모션 · 네온VJ 속도</span><span className="font-mono text-sky-300">{(style.bgMotionSpeed ?? 1).toFixed(1)}x</span></div>
          <input type="range" min={0.2} max={2.5} step={0.1} value={style.bgMotionSpeed ?? 1} onChange={(e) => onUpdateStyle({ bgMotionSpeed: Number(e.target.value) })} className="w-full accent-sky-400" />
        </label>
        <label className="block space-y-0.5 text-[10.5px]">
          <div className="flex justify-between"><span>네온 글로우 강도</span><span className="font-mono text-amber-300">{Math.round((style.bgNeonGlow ?? 1.05) * 100)}%</span></div>
          <input type="range" min={40} max={200} value={Math.round((style.bgNeonGlow ?? 1.05) * 100)} onChange={(e) => onUpdateStyle({ bgNeonGlow: Number(e.target.value) / 100 })} className="w-full accent-amber-400" />
        </label>
        <label className="block space-y-0.5 text-[10.5px]">
          <div className="flex justify-between"><span>배경 블러 / 어둡기</span><span className="font-mono text-purple-300">{style.focusBlur || 0}px / {style.bgDim || 0}%</span></div>
          <div className="grid grid-cols-2 gap-1.5">
            <input type="range" min={0} max={20} value={style.focusBlur || 0} onChange={(e) => onUpdateStyle({ focusBlur: Number(e.target.value) })} className="w-full accent-purple-400" />
            <input type="range" min={0} max={85} value={style.bgDim || 0} onChange={(e) => onUpdateStyle({ bgDim: Number(e.target.value) })} className="w-full accent-emerald-400" />
          </div>
        </label>
        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10.5px]">
          <label className="px-2 py-1.5 rounded bg-white/5 flex items-center justify-between cursor-pointer font-bold">
            <span>로고 워터마크</span>
            <input type="checkbox" checked={Boolean(propsCfg?.logoBugEnabled)} onChange={(e) => onUpdateProps({ logoBugEnabled: e.target.checked })} className="accent-amber-400" />
          </label>
          <label className="px-2 py-1.5 rounded bg-white/5 flex items-center justify-between cursor-pointer font-bold">
            <span>실시간 시계</span>
            <input type="checkbox" checked={Boolean(propsCfg?.cornerClockEnabled)} onChange={(e) => onUpdateProps({ cornerClockEnabled: e.target.checked })} className="accent-amber-400" />
          </label>
        </div>
      </div>
    </div>
  );
}

export default function HaesungWorshipDirectorModal({
  isOpen = false,
  initialTab = 'scenarios',
  onClose,
  workspaceNs = 'haesung',
  activeService = '',
  scenarios = [],
  activeScenarioId = '',
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
  onCopyScenarioUrl,
  concepts = [],
  onSaveConcept,
  onApplyConcept,
  onDeleteConcept,
  customStages = [],
  onCreateStage,
  onDeleteStage,
  onOpenStage,
  onCopyStageUrl
}) {
  const [tab, setTab] = useState(initialTab);
  const [scenName, setScenName] = useState('');
  const [scenTag, setScenTag] = useState(workspaceNs === 'blossom' ? '블라썸 공방' : '주일 대예배');
  const [conceptName, setConceptName] = useState('');
  const [stageName, setStageName] = useState('');
  const [stageLayout, setStageLayout] = useState(workspaceNs === 'blossom' ? 'blossom_tv' : 'audience');
  const [stageRatio, setStageRatio] = useState('16:9');
  const [stageClock, setStageClock] = useState(true);
  const [stageLogo, setStageLogo] = useState(workspaceNs === 'blossom');
  const [stageScale, setStageScale] = useState(1.0);

  useEffect(() => {
    if (isOpen && initialTab) setTab(initialTab);
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div onClick={onClose} className="fixed inset-0 z-[960] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl max-h-[88dvh] rounded-2xl bg-[#101420] border border-white/15 text-white shadow-2xl flex flex-col overflow-hidden">
        <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-[#141928] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-[14px] font-black">
              {workspaceNs === 'blossom' ? '블라썸 공방' : '해성교회'} 시나리오 · 컨셉 · 나만의 스테이지 디렉터
            </span>
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="shrink-0 px-4 py-2.5 border-b border-white/10 bg-black/30 grid grid-cols-3 gap-1.5 text-[12px] font-black">
          {[
            { id: 'scenarios', label: `예배별 시나리오 (${scenarios.length})`, icon: Layers },
            { id: 'concepts', label: `컨셉 저장소 (${concepts.length})`, icon: Palette },
            { id: 'stages', label: `나만의 스테이지 (${customStages.length})`, icon: Monitor }
          ].map((tb) => {
            const IC = tb.icon;
            return (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={`h-9 rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  tab === tb.id ? 'bg-amber-400 text-black shadow' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <IC className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tb.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-[12px]">
          {tab === 'scenarios' && (
            <>
              <div className="p-3.5 rounded-xl bg-black/45 border border-amber-400/35 space-y-2.5">
                <div className="text-[12.5px] font-black text-amber-300">
                  + 현재 예배 구성({activeService})을 테마별 시나리오로 저장
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select value={scenTag} onChange={(e) => setScenTag(e.target.value)} className="sm:col-span-4 h-9 px-2.5 rounded-xl bg-[#0B0E16] border border-white/15 font-bold text-white outline-none">
                    {SCENARIO_TAG_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input
                    type="text"
                    value={scenName}
                    onChange={(e) => setScenName(e.target.value)}
                    placeholder="시나리오 이름 (예: 주일 2부 대예배, 수요말씀, 새벽기도)"
                    className="sm:col-span-5 h-9 px-3 rounded-xl bg-[#0B0E16] border border-white/15 font-bold text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = scenName.trim() || `${scenTag} 시나리오`;
                      onSaveScenario?.(clean, scenTag);
                      setScenName('');
                    }}
                    className="sm:col-span-3 h-9 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" /> 시나리오 저장
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {scenarios.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 rounded-xl border border-dashed border-white/15">
                    아직 저장된 시나리오가 없습니다. 주일 대예배·수요예배·새벽기도회 시나리오를 저장해 두면 1클릭 및 전용 URL로 별도 호출할 수 있습니다.
                  </div>
                ) : (
                  scenarios.map((sc) => {
                    const isAct = sc.id === activeScenarioId;
                    return (
                      <div key={sc.id} className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isAct ? 'bg-amber-400/15 border-amber-400' : 'bg-white/[0.03] border-white/10'}`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-black">{sc.tag}</span>
                            <span className="text-[13px] font-black truncate">{sc.name}</span>
                            {isAct && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[10.5px] font-mono text-slate-400 mt-0.5">
                            순서 {sc.cues?.length || 0}개 · 저장 {sc.updatedAt ? new Date(sc.updatedAt).toLocaleDateString('ko-KR') : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button type="button" onClick={() => onLoadScenario?.(sc)} className="h-8 px-3 rounded-lg bg-amber-400 text-black font-black text-[11px] cursor-pointer">
                            즉시 호출
                          </button>
                          <button type="button" onClick={() => onCopyScenarioUrl?.(sc)} className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer" title="이 시나리오를 바로 여는 전용 URL 복사">
                            <Copy className="w-3 h-3" /> 전용URL
                          </button>
                          <button type="button" onClick={() => onDeleteScenario?.(sc.id)} className="h-8 w-8 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white flex items-center justify-center cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {tab === 'concepts' && (
            <>
              <div className="p-3.5 rounded-xl bg-black/45 border border-sky-400/35 space-y-2.5">
                <div className="text-[12.5px] font-black text-sky-300">+ 현재 화면 디자인(배경·4K네온VJ·폰트·색상·포커스)을 컨셉으로 저장</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={conceptName}
                    onChange={(e) => setConceptName(e.target.value)}
                    placeholder="컨셉 이름 (예: 주일 네온 찬양, 새벽 고요 묵상, 블라썸 클래스)"
                    className="flex-1 h-9 px-3 rounded-xl bg-[#0B0E16] border border-white/15 font-bold text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!conceptName.trim()) return;
                      onSaveConcept?.(conceptName.trim());
                      setConceptName('');
                    }}
                    className="h-9 px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-black font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" /> 컨셉 저장
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {concepts.length === 0 ? (
                  <div className="sm:col-span-2 py-10 text-center text-slate-400 rounded-xl border border-dashed border-white/15">
                    저장된 커스텀 컨셉이 없습니다. 원하는 배경과 폰트 세팅을 컨셉별로 저장해 보세요.
                  </div>
                ) : (
                  concepts.map((cp) => (
                    <div key={cp.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/12 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 h-4 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: cp.style?.accentColor || '#FACC15' }} />
                          <span className="font-black text-[13px] truncate">{cp.name}</span>
                        </div>
                        <button type="button" onClick={() => onDeleteConcept?.(cp.id)} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-400">
                        배경: {cp.style?.bgType === 'neon_vj' ? `4K네온(${cp.style?.bgNeonId})` : cp.style?.bgType} · 크기 {cp.style?.fontSize || 52}px
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button type="button" onClick={() => onApplyConcept?.(cp, 'cue')} className="h-8 rounded-lg bg-amber-400 text-black font-black text-[11px] cursor-pointer">
                          선택 순서에 적용
                        </button>
                        <button type="button" onClick={() => onApplyConcept?.(cp, 'global')} className="h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] cursor-pointer">
                          전체 예배에 적용
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'stages' && (
            <>
              <div className="p-3.5 rounded-xl bg-black/45 border border-emerald-400/35 space-y-2.5">
                <div className="text-[12.5px] font-black text-emerald-300">+ 나만의 개별 출력 스테이지 생성 (독립 송출창 &amp; 전용 URL)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={stageName}
                    onChange={(e) => setStageName(e.target.value)}
                    placeholder="스테이지 이름 (예: 블라썸 공방 TV, 유치부 보조화면)"
                    className="h-9 px-3 rounded-xl bg-[#0B0E16] border border-white/15 font-bold text-white outline-none"
                  />
                  <select value={stageLayout} onChange={(e) => setStageLayout(e.target.value)} className="h-9 px-2.5 rounded-xl bg-[#0B0E16] border border-white/15 font-bold text-white outline-none">
                    {CUSTOM_STAGE_LAYOUTS.map((ly) => <option key={ly.id} value={ly.id}>{ly.label}</option>)}
                  </select>
                  <select value={stageRatio} onChange={(e) => setStageRatio(e.target.value)} className="h-9 px-2.5 rounded-xl bg-[#0B0E16] border border-white/15 font-mono font-bold text-white outline-none">
                    <option value="16:9">16:9 (표준 HD / 4K TV)</option>
                    <option value="4:3">4:3 (프로젝터)</option>
                    <option value="fill">화면 꽉 채움 (와이드 LED / 세로형)</option>
                  </select>
                  <label className="h-9 px-3 rounded-xl bg-[#0B0E16] border border-white/15 flex items-center justify-between text-[11px] font-bold">
                    <span>글자 배율</span>
                    <input type="range" min={0.6} max={1.5} step={0.05} value={stageScale} onChange={(e) => setStageScale(Number(e.target.value))} className="w-24 accent-emerald-400" />
                    <span className="font-mono text-emerald-300">{Math.round(stageScale * 100)}%</span>
                  </label>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-3 text-[11px] font-bold">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={stageClock} onChange={(e) => setStageClock(e.target.checked)} className="accent-emerald-400" /> 시계 표시</label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={stageLogo} onChange={(e) => setStageLogo(e.target.checked)} className="accent-emerald-400" /> 브랜드 로고 고정</label>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!stageName.trim()) return;
                      onCreateStage?.({
                        id: `cstg_${Date.now().toString(36)}`,
                        name: stageName.trim(),
                        layout: stageLayout,
                        aspect: stageRatio,
                        showClock: stageClock,
                        showLogo: stageLogo,
                        fontScale: stageScale
                      });
                      setStageName('');
                    }}
                    className="h-9 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> 나만의 스테이지 만들기
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {customStages.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 rounded-xl border border-dashed border-white/15">
                    생성된 커스텀 스테이지가 없습니다. 기본 4대 송출창 외에 공방·보조실·로비 전용 스테이지를 자유롭게 만들어 보세요.
                  </div>
                ) : (
                  customStages.map((st) => (
                    <div key={st.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/12 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-black truncate">{st.name}</div>
                        <div className="text-[10.5px] font-mono text-slate-400">
                          {st.aspect} · {CUSTOM_STAGE_LAYOUTS.find((l) => l.id === st.layout)?.label || st.layout} · 글자 {Math.round((st.fontScale || 1) * 100)}%
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => onOpenStage?.(st)} className="h-8 px-3 rounded-lg bg-amber-400 text-black font-black text-[11px] inline-flex items-center gap-1 cursor-pointer">
                          <ExternalLink className="w-3.5 h-3.5" /> 송출창 열기
                        </button>
                        <button type="button" onClick={() => onCopyStageUrl?.(st)} className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                          <Copy className="w-3 h-3" /> URL
                        </button>
                        <button type="button" onClick={() => onDeleteStage?.(st.id)} className="h-8 w-8 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white flex items-center justify-center cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
