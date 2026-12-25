// src/pages/HaesungWorshipLive.js
// Haesung & Blossom Pro Worship Subtitle · 4K Motion VJ · Visual Node Router · Custom Stages · Service Scenarios
// - Zero-overlap Mobile/Tablet/PC Pro Studio UI + Standalone Multi-Stage Output (audience / stage / obs_lower / center_led / remote / custom stage_id)
// - Built-in & Custom Service Scenarios (주일 대예배 · 수요예배 · 새벽기도회 · 금요집회 · 청년워십 · 블라썸 클래스)
// - Concept Preset Save/Load · Individual Custom Stage Creator · Interactive Visual Signal Node Graph · Music Studio Two-Way Sync
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  Copy,
  Grid,
  Layers,
  Menu,
  Monitor,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Tv,
  Waypoints,
  X
} from 'lucide-react';
import HaesungVjCanvas, {
  WORSHIP_VJ_SCENES,
  getVjSceneThumbUrl,
  publishMusicWorshipSync,
  subscribeMusicWorshipSync
} from '../components/HaesungVjCanvas';

function uid(prefix = 'wl') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
}

// =====================================================================
// 기본 컨셉 프리셋 & 예배별 시나리오 빌더 (해성교회 / 블라썸 공방 네임스페이스 완벽 분리)
// =====================================================================
const DEFAULT_CONCEPTS = [
  {
    id: 'concept_sunday_wave',
    name: '주일 대예배 · 은혜의 파도',
    bgSceneId: 'grace_ocean',
    customBgUrl: '',
    textColor: '#FFFFFF',
    accentColor: '#FACC15',
    fontSizePx: 54,
    lineHeight: 1.42,
    textAlign: 'center',
    textGlow: 0.7,
    textOutline: 1.5,
    bgBlur: 0,
    bgDim: 0.34,
    vignette: true,
    showHeaderTag: true,
    lowerThirdBg: 'rgba(6, 15, 28, 0.84)'
  },
  {
    id: 'concept_youth_neon',
    name: '청년·찬양 · 네온 오로라',
    bgSceneId: 'neon_aurora',
    customBgUrl: '',
    textColor: '#F8FAFC',
    accentColor: '#00F5D4',
    fontSizePx: 58,
    lineHeight: 1.38,
    textAlign: 'center',
    textGlow: 0.95,
    textOutline: 2.0,
    bgBlur: 0,
    bgDim: 0.28,
    vignette: true,
    showHeaderTag: true,
    lowerThirdBg: 'rgba(10, 8, 28, 0.88)'
  },
  {
    id: 'concept_dawn_mist',
    name: '새벽기도 · 고요한 여명',
    bgSceneId: 'dawn_mist',
    customBgUrl: '',
    textColor: '#FEF9C3',
    accentColor: '#93C5FD',
    fontSizePx: 50,
    lineHeight: 1.5,
    textAlign: 'center',
    textGlow: 0.45,
    textOutline: 1.0,
    bgBlur: 2,
    bgDim: 0.42,
    vignette: true,
    showHeaderTag: true,
    lowerThirdBg: 'rgba(11, 19, 43, 0.86)'
  },
  {
    id: 'concept_wednesday_gold',
    name: '수요예배 · 십자가 빛줄기',
    bgSceneId: 'cross_rays',
    customBgUrl: '',
    textColor: '#FFFBEB',
    accentColor: '#F59E0B',
    fontSizePx: 52,
    lineHeight: 1.45,
    textAlign: 'center',
    textGlow: 0.65,
    textOutline: 1.5,
    bgBlur: 0,
    bgDim: 0.35,
    vignette: true,
    showHeaderTag: true,
    lowerThirdBg: 'rgba(24, 15, 8, 0.86)'
  },
  {
    id: 'concept_blossom_atelier',
    name: '블라썸 공방 · 감성 클래스',
    bgSceneId: 'blossom_pastel',
    customBgUrl: '',
    textColor: '#FFF7F5',
    accentColor: '#F4A29E',
    fontSizePx: 50,
    lineHeight: 1.46,
    textAlign: 'center',
    textGlow: 0.5,
    textOutline: 1.0,
    bgBlur: 1,
    bgDim: 0.26,
    vignette: true,
    showHeaderTag: true,
    lowerThirdBg: 'rgba(38, 24, 28, 0.84)'
  }
];

function createDefaultScenarios(ns = 'haesung') {
  const isBlossom = ns === 'blossom';
  const base = [
    {
      id: 'scen_sunday',
      name: '주일 대예배',
      tag: '주일',
      conceptId: 'concept_sunday_wave',
      items: [
        {
          id: 'it_sun_1',
          type: '순서',
          title: '예배로의 부름 · 오프닝',
          conceptOverrideId: '',
          slides: [
            { id: 'sl_s1', tag: 'HAESUNG SUNDAY WORSHIP', text: '주일 대예배에 오신\n모든 성도님들을 축복합니다' }
          ]
        },
        {
          id: 'it_sun_2',
          type: '찬양',
          title: '경배와 찬양',
          conceptOverrideId: 'concept_youth_neon',
          slides: [
            { id: 'sl_s2', tag: '찬양과 경배', text: '내 영혼 거룩한 은혜를 향하여\n내 마음 완전한 하나님 향하여' },
            { id: 'sl_s3', tag: '찬양과 경배', text: '주님의 이름이 온 땅에 높임을\n영원히 받으시옵소서' }
          ]
        },
        {
          id: 'it_sun_3',
          type: '말씀',
          title: '성경 봉독 & 설교',
          conceptOverrideId: 'concept_wednesday_gold',
          slides: [
            { id: 'sl_s4', tag: '오늘의 말씀', text: '여호와는 나의 목자시니\n내게 부족함이 없으리로다 (시 23:1)' }
          ]
        }
      ]
    },
    {
      id: 'scen_wednesday',
      name: '수요예배',
      tag: '수요',
      conceptId: 'concept_wednesday_gold',
      items: [
        {
          id: 'it_wed_1',
          type: '순서',
          title: '수요 말씀 예배 오프닝',
          conceptOverrideId: '',
          slides: [{ id: 'sl_w1', tag: 'WEDNESDAY WORSHIP', text: '한 주간의 중심에서\n말씀과 기도로 새 힘을 얻는 밤' }]
        },
        {
          id: 'it_wed_2',
          type: '기도',
          title: '합심 기도 제목',
          conceptOverrideId: '',
          slides: [{ id: 'sl_w2', tag: '합심 기도', text: '교회와 가정, 다음 세대를 위해\n함께 마음을 모아 기도합니다' }]
        }
      ]
    },
    {
      id: 'scen_dawn',
      name: '새벽기도회',
      tag: '새벽',
      conceptId: 'concept_dawn_mist',
      items: [
        {
          id: 'it_dw_1',
          type: '묵상',
          title: '새벽 묵상 · 시편',
          conceptOverrideId: '',
          slides: [{ id: 'sl_d1', tag: 'DAWN PRAYER', text: '새벽에 하나님이 도우시리로다\n고요히 주님의 음성을 듣습니다' }]
        }
      ]
    },
    {
      id: 'scen_youth',
      name: '학생·청년 워십',
      tag: '청년',
      conceptId: 'concept_youth_neon',
      items: [
        {
          id: 'it_yt_1',
          type: '순서',
          title: 'YOUTH WORSHIP 오프닝',
          conceptOverrideId: '',
          slides: [{ id: 'sl_y1', tag: 'HAESUNG YOUTH WORSHIP', text: '세상을 깨우는 예배자\n학생·청년 예배에 오신 여러분을 환영합니다' }]
        },
        {
          id: 'it_yt_2',
          type: '찬양',
          title: '찬양과 경배 (라이브)',
          conceptOverrideId: '',
          slides: [
            { id: 'sl_y2', tag: '찬양과 경배', text: '내 영혼 거룩한 은혜를 향하여\n내 마음 완전한 하나님 향하여' },
            { id: 'sl_y3', tag: '찬양과 경배', text: '주의 영광 이 곳에 가득해\n모든 열방 주를 찬양해' }
          ]
        }
      ]
    }
  ];

  if (isBlossom) {
    base.unshift({
      id: 'scen_blossom_class',
      name: '블라썸 원데이 클래스 PT',
      tag: '공방',
      conceptId: 'concept_blossom_atelier',
      items: [
        {
          id: 'it_bl_1',
          type: '안내',
          title: '블라썸 공방 환영 슬라이드',
          conceptOverrideId: '',
          slides: [
            { id: 'sl_b1', tag: 'BLOSSOM CRAFT ATELIER', text: '블라썸 공방 원데이 클래스에\n오신 여러분을 진심으로 환영합니다' },
            { id: 'sl_b2', tag: 'STEP 1 · 도안 안내', text: '원하는 도안과 컬러를 고른 뒤\n천천히 나만의 작품을 완성해 보세요' }
          ]
        }
      ]
    });
  }
  return base;
}

function createDefaultStages(ns = 'haesung') {
  return [
    { id: 'audience', name: '회중석 메인', mode: 'audience', ratio: '16:9', layout: 'center', showClock: false, showNext: false, fontScale: 1.0, active: true, builtin: true },
    { id: 'stage', name: '강대상 프롬프터', mode: 'stage', ratio: '16:9', layout: 'prompter', showClock: true, showNext: true, fontScale: 1.05, active: true, builtin: true },
    { id: 'obs_lower', name: 'OBS 하단 자막', mode: 'obs_lower', ratio: '16:9', layout: 'lower_third', showClock: false, showNext: false, fontScale: 0.72, active: true, builtin: true },
    { id: 'center_led', name: '센터 LED 와이드', mode: 'center_led', ratio: '21:9', layout: 'center', showClock: false, showNext: false, fontScale: 1.15, active: true, builtin: true },
    ...(ns === 'blossom'
      ? [{ id: 'blossom_tv', name: '블라썸 공방 TV', mode: 'stage', ratio: '16:9', layout: 'blossom_brand', showClock: true, showNext: false, fontScale: 0.95, active: true, builtin: false }]
      : [])
  ];
}

// =====================================================================
// 독립 송출 스테이지 / 라이브 프리뷰 공통 렌더러
// =====================================================================
function WorshipStageViewport({
  slide,
  nextSlide,
  concept,
  stageCfg,
  karaokeLineIdx = 0,
  blackout = false,
  clearText = false,
  logoMode = false,
  brandTitle = 'HAESUNG CHURCH',
  nodeFx = { showBg: true, showText: true, showClock: false, showLogo: false, vjSpeed: 1.0, vjGlow: 1.0 },
  compact = false
}) {
  const [clockStr, setClockStr] = useState(() => new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
  useEffect(() => {
    if (!stageCfg?.showClock && !nodeFx?.showClock) return undefined;
    const iv = setInterval(() => setClockStr(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })), 15000);
    return () => clearInterval(iv);
  }, [stageCfg?.showClock, nodeFx?.showClock]);

  const lines = String(slide?.text || '').split('\n').filter((l) => l.trim().length > 0);
  const layout = stageCfg?.layout || 'center';
  const isObs = layout === 'lower_third';
  const isPrompter = layout === 'prompter';
  const isBgOnly = layout === 'bg_only';
  const scaleMul = (stageCfg?.fontScale || 1.0) * (compact ? 0.36 : 1.0);
  const fontSize = Math.max(12, Math.round((concept?.fontSizePx || 52) * scaleMul));

  if (blackout) {
    return <div className="w-full h-full bg-black flex items-center justify-center" />;
  }

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${isObs ? 'bg-[#00FF00]' : isPrompter ? 'bg-[#07090F]' : 'bg-black'}`}>
      {/* 1. 4K 모션/VJ 배경 또는 업로드 이미지 배경 (OBS 하단자막·프롬프터 제외) */}
      {!isObs && !isPrompter && nodeFx?.showBg !== false && (
        <div
          style={{ filter: concept?.bgBlur ? `blur(${concept.bgBlur}px)` : undefined }}
          className="absolute inset-0"
        >
          {concept?.customBgUrl ? (
            <img src={concept.customBgUrl} alt="bg" className="w-full h-full object-cover" />
          ) : (
            <HaesungVjCanvas
              sceneId={concept?.bgSceneId || 'grace_ocean'}
              animate={true}
              speed={nodeFx?.vjSpeed || 1.0}
              glow={nodeFx?.vjGlow || 1.0}
              vignette={concept?.vignette !== false}
              className="w-full h-full block"
            />
          )}
          <div style={{ opacity: concept?.bgDim ?? 0.34 }} className="absolute inset-0 bg-black pointer-events-none" />
        </div>
      )}

      {/* 2. 악보 이미지 슬라이드일 경우 고화질 표시 */}
      {!logoMode && !clearText && !isBgOnly && slide?.imageUrl && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-3 sm:p-6">
          <img src={slide.imageUrl} alt={slide.tag || '악보'} className="max-w-full max-h-full object-contain rounded-xl shadow-2xl bg-white" />
        </div>
      )}

      {/* 3. 로고 대기 화면 */}
      {logoMode && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6">
          <div className="px-4 py-1 rounded-full border border-white/25 bg-black/40 backdrop-blur-md text-[11px] font-mono tracking-[0.25em] text-amber-300 mb-3">
            LIVE BROADCAST
          </div>
          <div style={{ fontSize: `${Math.round(fontSize * 0.95)}px` }} className="font-black tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
            {brandTitle}
          </div>
        </div>
      )}

      {/* 4. 자막 / 프롬프터 / OBS 하단 1/3 렌더링 */}
      {!logoMode && !clearText && !isBgOnly && !slide?.imageUrl && nodeFx?.showText !== false && (
        isObs ? (
          <div className="absolute inset-x-0 bottom-0 z-20 p-3 sm:p-6">
            <div
              style={{ backgroundColor: concept?.lowerThirdBg || 'rgba(6,15,28,0.88)' }}
              className="mx-auto max-w-5xl rounded-2xl border border-white/20 px-5 py-3.5 text-center shadow-2xl backdrop-blur-md"
            >
              {lines.map((ln, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: `${fontSize}px`,
                    color: idx === karaokeLineIdx ? concept?.accentColor || '#FACC15' : concept?.textColor || '#FFFFFF'
                  }}
                  className="font-black leading-snug break-keep"
                >
                  {ln}
                </div>
              ))}
            </div>
          </div>
        ) : isPrompter ? (
          <div className="relative z-20 w-full h-full p-5 sm:p-10 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-white/15 pb-3 font-mono text-amber-300">
              <span className="text-xs sm:text-base font-black">{slide?.tag || 'STAGE PROMPTER'}</span>
              <span className="text-sm sm:text-xl font-black">{clockStr}</span>
            </div>
            <div className="my-auto space-y-2 text-center">
              {lines.map((ln, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: `${fontSize}px`,
                    color: idx === karaokeLineIdx ? '#FACC15' : '#FFFFFF'
                  }}
                  className="font-black leading-snug break-keep"
                >
                  {ln}
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-white/15">
              <div className="text-[10px] sm:text-xs font-mono text-emerald-400 font-bold mb-1">NEXT SLIDE ▸</div>
              <div className="text-sm sm:text-2xl font-bold text-slate-400 truncate">
                {nextSlide ? String(nextSlide.text || '').replace(/\n/g, ' / ') : '마지막 슬라이드'}
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-20 w-full h-full px-6 sm:px-14 flex flex-col items-center justify-center text-center">
            {concept?.showHeaderTag !== false && slide?.tag && (
              <div
                style={{ color: concept?.accentColor || '#FACC15', fontSize: `${Math.max(10, Math.round(fontSize * 0.34))}px` }}
                className="font-black tracking-[0.18em] uppercase mb-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
              >
                {slide.tag}
              </div>
            )}
            <div style={{ textAlign: concept?.textAlign || 'center' }} className="space-y-1.5 max-w-[92%]">
              {lines.map((ln, idx) => {
                const isKaraokeActive = lines.length > 1 && idx === karaokeLineIdx;
                return (
                  <div
                    key={idx}
                    style={{
                      fontSize: `${fontSize}px`,
                      lineHeight: concept?.lineHeight || 1.42,
                      color: isKaraokeActive ? concept?.accentColor || '#FACC15' : concept?.textColor || '#FFFFFF',
                      textShadow: `0 4px ${Math.round(14 + (concept?.textGlow || 0.6) * 20)}px rgba(0,0,0,0.85), 0 0 ${Math.round((concept?.textGlow || 0.6) * 18)}px ${isKaraokeActive ? `${concept?.accentColor || '#FACC15'}88` : 'rgba(255,255,255,0.22)'}`,
                      WebkitTextStroke: concept?.textOutline ? `${Math.max(0.4, concept.textOutline * (compact ? 0.45 : 0.7))}px rgba(0,0,0,0.45)` : undefined
                    }}
                    className="font-black break-keep transition-colors duration-200"
                  >
                    {ln}
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 5. 시계 / 브랜드 워터마크 오버레이 */}
      {!isPrompter && (stageCfg?.showClock || nodeFx?.showClock) && (
        <div className="absolute top-3 right-4 z-30 px-2.5 py-1 rounded-full bg-black/55 border border-white/15 font-mono text-[11px] font-black text-white">
          {clockStr}
        </div>
      )}
      {(nodeFx?.showLogo || layout === 'blossom_brand') && (
        <div className="absolute bottom-3 left-4 z-30 px-2.5 py-1 rounded-full bg-black/50 border border-white/15 text-[10px] font-black tracking-wider text-amber-200">
          {brandTitle}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// 메인 HaesungWorshipLive 컴포넌트 (Console + Standalone Stages + Remote)
// =====================================================================
export default function HaesungWorshipLive({
  viewMode = 'console',
  workspaceNamespace = '',
  isDarkMode = true,
  setIsSidebarOpen = null,
  onBack = null
}) {
  const ns = workspaceNamespace === 'blossom' ? 'blossom' : 'haesung';
  const STORAGE_KEY = `worship_live_pro_v4_${ns}`;
  const LIVE_STATE_KEY = `worship_live_state_v4_${ns}`;
  const SYNC_CHAN = `worship_live_chan_v4_${ns}`;

  const urlParams = useMemo(() => (typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()), []);
  const urlStageId = urlParams.get('stage_id') || '';
  const urlScenarioParam = urlParams.get('scenario') || '';

  // 영속 워크스페이스 (시나리오들 + 컨셉 프리셋들 + 개별 커스텀 스테이지들 + 비주얼 노드 FX)
  const [store, setStore] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0) {
          return {
            scenarios: parsed.scenarios,
            activeScenarioId: urlScenarioParam || parsed.activeScenarioId || parsed.scenarios[0].id,
            concepts: Array.isArray(parsed.concepts) && parsed.concepts.length > 0 ? parsed.concepts : DEFAULT_CONCEPTS,
            stages: Array.isArray(parsed.stages) && parsed.stages.length > 0 ? parsed.stages : createDefaultStages(ns),
            nodeFx: { showBg: true, showText: true, showClock: false, showLogo: ns === 'blossom', vjSpeed: 1.0, vjGlow: 1.0, ...(parsed.nodeFx || {}) }
          };
        }
      }
    } catch (_) {}
    const defScen = createDefaultScenarios(ns);
    return {
      scenarios: defScen,
      activeScenarioId: urlScenarioParam || defScen[0].id,
      concepts: DEFAULT_CONCEPTS,
      stages: createDefaultStages(ns),
      nodeFx: { showBg: true, showText: true, showClock: false, showLogo: ns === 'blossom', vjSpeed: 1.0, vjGlow: 1.0 }
    };
  });

  // 실시간 라이브 송출 상태
  const [liveState, setLiveState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LIVE_STATE_KEY) || 'null');
      if (saved && typeof saved === 'object') return saved;
    } catch (_) {}
    return {
      itemIdx: 0,
      slideIdx: 0,
      karaokeLineIdx: 0,
      blackout: false,
      clearText: false,
      logoMode: false
    };
  });

  // 콘솔 UI 상태
  const [mobileTab, setMobileTab] = useState('slides'); // 'order' | 'slides' | 'studio'
  const [studioSubTab, setStudioSubTab] = useState('concept'); // 'concept' | 'nodes' | 'stages' | 'scenarios'
  const [slideFilterAll, setSlideFilterAll] = useState(true);
  const [gridCols, setGridCols] = useState(3);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [bgCatFilter, setBgCatFilter] = useState('전체');
  const [autoKaraoke, setAutoKaraoke] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState('bg'); // 'source' | 'bg' | 'fx' | 'overlay' | 'outputs'
  const [toastMsg, setToastMsg] = useState('');

  // 생성 폼 상태
  const [newScenarioName, setNewScenarioName] = useState('');
  const [newScenarioTag, setNewScenarioTag] = useState('특별');
  const [newConceptName, setNewConceptName] = useState('');
  const [newStageForm, setNewStageForm] = useState({ name: '', ratio: '16:9', layout: 'center', showClock: false, showNext: false });
  const [editingSlide, setEditingSlide] = useState(null); // { itemId, slideId, tag, text }
  const bgUploadRef = useRef(null);
  const bcRef = useRef(null);

  const showToast = useCallback((m) => {
    setToastMsg(m);
    setTimeout(() => setToastMsg((prev) => (prev === m ? '' : prev)), 2500);
  }, []);

  // 로컬 영속 저장 + 송출창 즉시 브로드캐스트
  const broadcastLiveSnapshot = useCallback((nextStore, nextLive) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
      localStorage.setItem(LIVE_STATE_KEY, JSON.stringify(nextLive));
    } catch (_) {}
    if (bcRef.current) {
      try { bcRef.current.postMessage({ type: 'full_sync', store: nextStore, liveState: nextLive }); } catch (_) {}
    }
  }, [STORAGE_KEY, LIVE_STATE_KEY]);

  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(SYNC_CHAN);
      bcRef.current = bc;
      bc.onmessage = (e) => {
        const d = e.data;
        if (!d) return;
        if (d.type === 'full_sync') {
          if (d.store) setStore(d.store);
          if (d.liveState) setLiveState(d.liveState);
        } else if (d.type === 'remote_cmd' && viewMode === 'console') {
          if (d.cmd === 'next') handleNextStepRef.current?.();
          else if (d.cmd === 'prev') handlePrevSlideRef.current?.();
          else if (d.cmd === 'blackout') setLiveState((p) => ({ ...p, blackout: !p.blackout }));
          else if (d.cmd === 'clear') setLiveState((p) => ({ ...p, clearText: !p.clearText }));
        }
      };
      return () => { bc.close(); bcRef.current = null; };
    }
    return undefined;
  }, [SYNC_CHAN, viewMode]);

  // localStorage storage 이벤트 폴백 동기화 (다른 탭/창 간 100% 보장)
  useEffect(() => {
    const onSt = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try { setStore(JSON.parse(e.newValue)); } catch (_) {}
      } else if (e.key === LIVE_STATE_KEY && e.newValue) {
        try { setLiveState(JSON.parse(e.newValue)); } catch (_) {}
      }
    };
    window.addEventListener('storage', onSt);
    return () => window.removeEventListener('storage', onSt);
  }, [STORAGE_KEY, LIVE_STATE_KEY]);

  useEffect(() => {
    if (viewMode === 'console') {
      broadcastLiveSnapshot(store, liveState);
    }
  }, [store, liveState, viewMode, broadcastLiveSnapshot]);

  // 활성 시나리오 · 순서 · 슬라이드 · 컨셉 계산
  const activeScenario = useMemo(
    () => store.scenarios.find((s) => s.id === store.activeScenarioId) || store.scenarios[0],
    [store.scenarios, store.activeScenarioId]
  );
  const activeItems = activeScenario?.items || [];
  const safeItemIdx = Math.min(Math.max(0, liveState.itemIdx), Math.max(0, activeItems.length - 1));
  const activeItem = activeItems[safeItemIdx] || null;
  const activeSlides = activeItem?.slides || [];
  const safeSlideIdx = Math.min(Math.max(0, liveState.slideIdx), Math.max(0, activeSlides.length - 1));
  const activeSlide = activeSlides[safeSlideIdx] || null;

  const nextSlideObj = useMemo(() => {
    if (safeSlideIdx + 1 < activeSlides.length) return activeSlides[safeSlideIdx + 1];
    if (safeItemIdx + 1 < activeItems.length) return activeItems[safeItemIdx + 1]?.slides?.[0] || null;
    return null;
  }, [activeSlides, safeSlideIdx, activeItems, safeItemIdx]);

  const activeConcept = useMemo(() => {
    const cId = activeItem?.conceptOverrideId || activeScenario?.conceptId || store.concepts[0]?.id;
    return store.concepts.find((c) => c.id === cId) || store.concepts[0] || DEFAULT_CONCEPTS[0];
  }, [activeItem, activeScenario, store.concepts]);

  // 뮤직·VJ 스튜디오(HaesungMusicStudio)와 실시간 양방향 연동 수신!
  useEffect(() => {
    if (viewMode !== 'console') return undefined;
    return subscribeMusicWorshipSync((ev) => {
      if (!ev || ev.source !== 'music_studio') return;
      if (ev.type === 'vj_scene_sync' && ev.vjSceneId) {
        setStore((prev) => ({
          ...prev,
          concepts: prev.concepts.map((c) => (c.id === activeConcept.id ? { ...c, bgSceneId: ev.vjSceneId, customBgUrl: '' } : c)),
          nodeFx: {
            ...prev.nodeFx,
            vjSpeed: ev.vjSpeed ?? prev.nodeFx.vjSpeed,
            vjGlow: ev.vjGlow ?? prev.nodeFx.vjGlow
          }
        }));
        showToast('뮤직·VJ 스튜디오의 네온 배경이 송출창에 실시간 반영되었습니다!');
      } else if (ev.type === 'import_score_slides' && Array.isArray(ev.slices) && ev.slices.length > 0) {
        const newItem = {
          id: uid('score_it'),
          type: '악보',
          title: `${ev.title || '광학 스캔 악보'} (${ev.keyName || 'G'} · ${ev.bpm || 72}BPM)`,
          conceptOverrideId: '',
          slides: ev.slices.map((s) => ({
            id: uid('sl'),
            tag: `${ev.title || '악보'} #${s.index}`,
            text: `${ev.title || '악보'} - 단 ${s.index}`,
            imageUrl: s.dataUrl
          }))
        };
        setStore((prev) => ({
          ...prev,
          scenarios: prev.scenarios.map((sc) =>
            sc.id === activeScenario.id ? { ...sc, items: [...sc.items, newItem] } : sc
          )
        }));
        showToast(`광학 분리 악보 ${ev.slices.length}컷이 예배 순서에 자동 추가되었습니다!`);
      }
    });
  }, [viewMode, activeConcept.id, activeScenario?.id, showToast]);

  // 슬라이드 이동 (노래방 가사 줄 단위 -> 다음 슬라이드 -> 다음 순서)
  const handleNextStep = useCallback(() => {
    const lines = String(activeSlide?.text || '').split('\n').filter((l) => l.trim().length > 0);
    if (lines.length > 1 && liveState.karaokeLineIdx < lines.length - 1) {
      setLiveState((p) => ({ ...p, karaokeLineIdx: p.karaokeLineIdx + 1 }));
      return;
    }
    if (safeSlideIdx + 1 < activeSlides.length) {
      setLiveState((p) => ({ ...p, slideIdx: safeSlideIdx + 1, karaokeLineIdx: 0 }));
    } else if (safeItemIdx + 1 < activeItems.length) {
      setLiveState((p) => ({ ...p, itemIdx: safeItemIdx + 1, slideIdx: 0, karaokeLineIdx: 0 }));
    }
  }, [activeSlide, liveState.karaokeLineIdx, safeSlideIdx, activeSlides.length, safeItemIdx, activeItems.length]);

  const handlePrevSlide = useCallback(() => {
    if (liveState.karaokeLineIdx > 0) {
      setLiveState((p) => ({ ...p, karaokeLineIdx: p.karaokeLineIdx - 1 }));
      return;
    }
    if (safeSlideIdx > 0) {
      setLiveState((p) => ({ ...p, slideIdx: safeSlideIdx - 1, karaokeLineIdx: 0 }));
    } else if (safeItemIdx > 0) {
      const prevLen = Math.max(1, (activeItems[safeItemIdx - 1]?.slides || []).length);
      setLiveState((p) => ({ ...p, itemIdx: safeItemIdx - 1, slideIdx: prevLen - 1, karaokeLineIdx: 0 }));
    }
  }, [liveState.karaokeLineIdx, safeSlideIdx, safeItemIdx, activeItems]);

  const handleNextStepRef = useRef(handleNextStep);
  const handlePrevSlideRef = useRef(handlePrevSlide);
  useEffect(() => { handleNextStepRef.current = handleNextStep; handlePrevSlideRef.current = handlePrevSlide; }, [handleNextStep, handlePrevSlide]);

  // 자동 노래방 가사 진행
  useEffect(() => {
    if (!autoKaraoke || viewMode !== 'console') return undefined;
    const iv = setInterval(() => handleNextStepRef.current?.(), 4200);
    return () => clearInterval(iv);
  }, [autoKaraoke, viewMode]);

  // 콘솔 단축키 (Space / ← / → / B 블랙아웃 / C 자막숨김 / L 로고)
  useEffect(() => {
    if (viewMode !== 'console') return undefined;
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); handleNextStepRef.current?.(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); handleNextStepRef.current?.(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); handlePrevSlideRef.current?.(); }
      else if (e.key.toLowerCase() === 'b') setLiveState((p) => ({ ...p, blackout: !p.blackout }));
      else if (e.key.toLowerCase() === 'c') setLiveState((p) => ({ ...p, clearText: !p.clearText }));
      else if (e.key.toLowerCase() === 'l') setLiveState((p) => ({ ...p, logoMode: !p.logoMode }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewMode]);

  // =====================================================================
  // 독립 출력창 & 리모컨 뷰 (viewMode !== 'console')
  // =====================================================================
  const brandTitle = ns === 'blossom' ? 'BLOSSOM CRAFT ATELIER' : '해성교회 HAESUNG CHURCH';

  if (viewMode === 'remote') {
    const sendRemote = (cmd) => {
      if (bcRef.current) bcRef.current.postMessage({ type: 'remote_cmd', cmd });
    };
    return (
      <div className="min-h-[100dvh] bg-[#0B0E17] text-white p-4 flex flex-col justify-between gap-4 select-none">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <div className="text-[10.5px] font-mono text-amber-400 font-black">MOBILE REMOTE</div>
            <div className="text-[16px] font-black">{activeScenario?.name}</div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-black">
            LIVE {safeItemIdx + 1}-{safeSlideIdx + 1}
          </span>
        </div>

        <div className="rounded-2xl overflow-hidden border border-white/15 aspect-video">
          <WorshipStageViewport
            slide={activeSlide}
            nextSlide={nextSlideObj}
            concept={activeConcept}
            stageCfg={store.stages[0]}
            karaokeLineIdx={liveState.karaokeLineIdx}
            blackout={liveState.blackout}
            clearText={liveState.clearText}
            logoMode={liveState.logoMode}
            brandTitle={brandTitle}
            nodeFx={store.nodeFx}
            compact={true}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => sendRemote('prev')} className="h-20 rounded-2xl bg-white/10 active:bg-white/20 text-[16px] font-black cursor-pointer">
            ◀ 이전
          </button>
          <button type="button" onClick={() => sendRemote('next')} className="h-20 rounded-2xl bg-amber-400 active:bg-amber-300 text-slate-950 text-[16px] font-black cursor-pointer">
            다음 줄 / 슬라이드 ▶
          </button>
          <button type="button" onClick={() => sendRemote('clear')} className="h-12 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-200 font-black text-[13px] cursor-pointer">
            자막 숨김 (배경만)
          </button>
          <button type="button" onClick={() => sendRemote('blackout')} className="h-12 rounded-xl bg-rose-600/80 text-white font-black text-[13px] cursor-pointer">
            블랙아웃
          </button>
        </div>
      </div>
    );
  }

  if (viewMode !== 'console') {
    const resolvedStage =
      (urlStageId && store.stages.find((s) => s.id === urlStageId)) ||
      store.stages.find((s) => s.mode === viewMode || s.id === viewMode) ||
      store.stages[0];

    return (
      <div className="w-screen h-[100dvh] bg-black overflow-hidden">
        <WorshipStageViewport
          slide={activeSlide}
          nextSlide={nextSlideObj}
          concept={activeConcept}
          stageCfg={resolvedStage}
          karaokeLineIdx={liveState.karaokeLineIdx}
          blackout={liveState.blackout}
          clearText={liveState.clearText}
          logoMode={liveState.logoMode}
          brandTitle={brandTitle}
          nodeFx={store.nodeFx}
        />
      </div>
    );
  }

  // =====================================================================
  // 콘솔 CRUD & 시나리오/컨셉/커스텀 스테이지 액션
  // =====================================================================
  const openStagePopup = (st) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const modeParam = ['audience', 'stage', 'obs_lower', 'center_led', 'remote'].includes(st.mode) ? st.mode : 'stage';
    const url = `${origin}/?worship_live=${modeParam}&stage_id=${encodeURIComponent(st.id)}&ws=${encodeURIComponent(ns)}`;
    window.open(url, `worship_${ns}_${st.id}`, 'width=1280,height=720');
    showToast(`[${st.name}] 전용 송출창을 열었습니다.`);
  };

  const copyStageUrl = (st) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const modeParam = ['audience', 'stage', 'obs_lower', 'center_led', 'remote'].includes(st.mode) ? st.mode : 'stage';
    const url = `${origin}/?worship_live=${modeParam}&stage_id=${encodeURIComponent(st.id)}&ws=${encodeURIComponent(ns)}`;
    navigator.clipboard?.writeText(url);
    showToast(`[${st.name}] 전용 스테이지 주소 복사 완료`);
  };

  const handleUpdateActiveConcept = (patch) => {
    setStore((prev) => ({
      ...prev,
      concepts: prev.concepts.map((c) => (c.id === activeConcept.id ? { ...c, ...patch } : c))
    }));
  };

  const handleSaveAsNewConcept = () => {
    if (!newConceptName.trim()) return showToast('새 컨셉 이름을 입력해 주세요.');
    const created = { ...activeConcept, id: uid('cpt'), name: newConceptName.trim() };
    setStore((prev) => ({
      ...prev,
      concepts: [created, ...prev.concepts],
      scenarios: prev.scenarios.map((sc) => (sc.id === activeScenario.id ? { ...sc, conceptId: created.id } : sc))
    }));
    setNewConceptName('');
    showToast(`컨셉 [${created.name}] 저장 완료`);
  };

  const handleCreateScenario = () => {
    if (!newScenarioName.trim()) return showToast('시나리오 이름을 입력해 주세요.');
    const created = {
      id: uid('scen'),
      name: newScenarioName.trim(),
      tag: newScenarioTag || '특별',
      conceptId: activeConcept.id,
      items: [
        {
          id: uid('it'),
          type: '순서',
          title: `${newScenarioName.trim()} 오프닝`,
          conceptOverrideId: '',
          slides: [{ id: uid('sl'), tag: newScenarioName.trim().toUpperCase(), text: `${newScenarioName.trim()}에 오신\n모든 분들을 환영합니다` }]
        }
      ]
    };
    setStore((prev) => ({ ...prev, scenarios: [...prev.scenarios, created], activeScenarioId: created.id }));
    setLiveState((p) => ({ ...p, itemIdx: 0, slideIdx: 0, karaokeLineIdx: 0 }));
    setNewScenarioName('');
    showToast(`시나리오 [${created.name}] 생성 및 전환 완료`);
  };

  const handleCreateCustomStage = () => {
    if (!newStageForm.name.trim()) return showToast('나만의 스테이지 이름을 입력해 주세요.');
    const st = {
      id: uid('stg'),
      name: newStageForm.name.trim(),
      mode: 'stage',
      ratio: newStageForm.ratio || '16:9',
      layout: newStageForm.layout || 'center',
      showClock: Boolean(newStageForm.showClock),
      showNext: Boolean(newStageForm.showNext),
      fontScale: 1.0,
      active: true,
      builtin: false
    };
    setStore((prev) => ({ ...prev, stages: [...prev.stages, st] }));
    setNewStageForm({ name: '', ratio: '16:9', layout: 'center', showClock: false, showNext: false });
    showToast(`커스텀 스테이지 [${st.name}] 생성 완료!`);
  };

  const handleAddOrderItem = () => {
    const newIt = {
      id: uid('it'),
      type: '찬양',
      title: `새 예배 순서 ${activeItems.length + 1}`,
      conceptOverrideId: '',
      slides: [{ id: uid('sl'), tag: '예배 자막', text: '첫 번째 가사 줄\n두 번째 가사 줄' }]
    };
    setStore((prev) => ({
      ...prev,
      scenarios: prev.scenarios.map((sc) => (sc.id === activeScenario.id ? { ...sc, items: [...sc.items, newIt] } : sc))
    }));
  };

  const handleAddSlideToItem = (itemId) => {
    const newSl = { id: uid('sl'), tag: activeScenario?.name || '자막', text: '새 슬라이드 1줄\n새 슬라이드 2줄' };
    setStore((prev) => ({
      ...prev,
      scenarios: prev.scenarios.map((sc) =>
        sc.id === activeScenario.id
          ? { ...sc, items: sc.items.map((it) => (it.id === itemId ? { ...it, slides: [...it.slides, newSl] } : it)) }
          : sc
      )
    }));
  };

  const handleUploadCustomBg = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleUpdateActiveConcept({ customBgUrl: String(reader.result || '') });
      showToast('커스텀 고화질 배경 이미지 적용 완료');
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const activeLines = String(activeSlide?.text || '').split('\n').filter((l) => l.trim().length > 0);
  const bgCats = ['전체', '네온', '주일', '찬양', '설교', '묵상', '블라썸'];
  const filteredBgs = bgCatFilter === '전체' ? WORSHIP_VJ_SCENES : WORSHIP_VJ_SCENES.filter((s) => s.cat === bgCatFilter);

  return (
    <div className={`h-[100dvh] w-full flex flex-col overflow-hidden select-none font-sans ${isDarkMode ? 'bg-[#0B0E17] text-slate-100' : 'bg-[#F5F4F0] text-slate-900'}`}>
      <input ref={bgUploadRef} type="file" accept="image/*" className="hidden" onChange={handleUploadCustomBg} />

      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[180] px-4 py-2 rounded-full bg-amber-400 text-slate-950 text-[12px] font-black shadow-2xl whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* 1. 겹침 0% 초정밀 상단 PRO STUDIO 헤더 + 예배 시나리오 빠른 호출 바 */}
      <header className="shrink-0 px-3 sm:px-5 py-2 bg-[#111521] border-b border-white/10 text-white space-y-2 z-30">
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="flex items-center gap-1.5 min-w-0">
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer">
                <Menu className="w-4 h-4" />
              </button>
            )}
            {typeof onBack === 'function' && (
              <button type="button" onClick={onBack} className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center shrink-0 cursor-pointer">
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="h-8 px-3 rounded-full bg-white text-slate-950 font-black text-[11.5px] inline-flex items-center gap-1.5 shrink-0">
              <Layers className="w-3.5 h-3.5" />
              <span className="whitespace-nowrap">{ns === 'blossom' ? 'BLOSSOM LIVE' : 'PRO STUDIO'}</span>
            </div>

            {/* 시나리오 빠른 선택 드롭다운 (주일 대예배 / 수요예배 / 새벽기도회 등 1클릭 호출!) */}
            <select
              value={activeScenario?.id || ''}
              onChange={(e) => {
                setStore((p) => ({ ...p, activeScenarioId: e.target.value }));
                setLiveState((p) => ({ ...p, itemIdx: 0, slideIdx: 0, karaokeLineIdx: 0 }));
                const target = store.scenarios.find((s) => s.id === e.target.value);
                if (target) {
                  publishMusicWorshipSync({ source: 'worship_live', type: 'worship_song_change', title: target.name });
                  showToast(`시나리오 [${target.name}] 호출 완료`);
                }
              }}
              className="h-8 max-w-[150px] sm:max-w-[200px] px-2.5 rounded-xl bg-white/10 border border-white/15 text-[11.5px] font-black text-amber-300 outline-none cursor-pointer truncate"
            >
              {store.scenarios.map((sc) => (
                <option key={sc.id} value={sc.id} className="bg-slate-900 text-white">
                  [{sc.tag}] {sc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openStagePopup(store.stages[0])}
              className="h-8 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11.5px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" /> 송출창
            </button>
            <button
              type="button"
              onClick={() => openStagePopup({ id: 'remote', name: '모바일 리모컨', mode: 'remote' })}
              className="h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-[11.5px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Tv className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">리모컨</span>
            </button>
          </div>
        </div>

        {/* 모바일 3탭 전환 바 (데스크톱은 3열 풀 레이아웃) */}
        <div className="grid grid-cols-3 gap-1.5 lg:hidden">
          {[
            { id: 'order', label: `예배 순서 (${activeItems.length})` },
            { id: 'slides', label: '슬라이드' },
            { id: 'studio', label: '노드·스테이지' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileTab(t.id)}
              className={`h-9 rounded-xl text-[12px] font-black cursor-pointer ${
                mobileTab === t.id ? 'bg-amber-400 text-slate-950 shadow' : 'bg-white/5 text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* 2. 메인 3열 Pro Studio 워크스페이스 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* [좌측] 예배 순서 + 시나리오 빠른 전환 */}
        <aside className={`${mobileTab === 'order' ? 'flex' : 'hidden'} lg:flex w-full lg:w-[250px] shrink-0 bg-[#101420] border-r border-white/10 flex-col overflow-hidden text-white`}>
          <div className="p-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-[12px] font-black text-amber-300">예배 순서 ({activeItems.length})</span>
            <button type="button" onClick={handleAddOrderItem} className="h-7 px-2 rounded-lg bg-amber-400 text-slate-950 font-black text-[10.5px] inline-flex items-center gap-0.5 cursor-pointer">
              <Plus className="w-3 h-3" /> 순서
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {activeItems.map((it, idx) => {
              const isAct = idx === safeItemIdx;
              return (
                <div
                  key={it.id}
                  onClick={() => setLiveState((p) => ({ ...p, itemIdx: idx, slideIdx: 0, karaokeLineIdx: 0 }))}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all space-y-1 ${
                    isAct ? 'bg-amber-400/15 border-amber-400/60' : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9.5px] font-black text-sky-300">{it.type}</span>
                    <span className="font-mono text-[10px] text-slate-400">{it.slides.length}장</span>
                  </div>
                  <div className="text-[12.5px] font-extrabold truncate">{idx + 1}. {it.title}</div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* [중앙] 노래방 가사 하이라이트 + 슬라이드 그리드 + 하단 4K 모션 배경 서랍 */}
        <main className={`${mobileTab === 'slides' ? 'flex' : 'hidden'} lg:flex flex-1 min-w-0 flex-col overflow-hidden bg-[#0B0E17] text-white`}>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3.5">
            {/* 뷰 필터 + 열 개수 (2~6열) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSlideFilterAll(true)}
                  className={`h-8 px-3 rounded-xl text-[11.5px] font-black inline-flex items-center gap-1 cursor-pointer ${slideFilterAll ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'}`}
                >
                  <Grid className="w-3.5 h-3.5" /> 전체 펼쳐보기
                </button>
                <button
                  type="button"
                  onClick={() => setSlideFilterAll(false)}
                  className={`h-8 px-3 rounded-xl text-[11.5px] font-black cursor-pointer ${!slideFilterAll ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'}`}
                >
                  선택 순서만
                </button>
              </div>
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 font-mono text-[11px]">
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setGridCols(n)}
                    className={`w-7 h-7 rounded-lg font-black cursor-pointer ${gridCols === n ? 'bg-white text-slate-950' : 'text-slate-400 hover:text-white'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* 노래방 가사 하이라이트 박스 (Space / 자동 / 다음 줄) */}
            <div className="p-3 rounded-2xl bg-[#131826] border border-amber-400/35 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-black text-amber-300">노래방 가사 하이라이트 (Space)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAutoKaraoke((v) => !v)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${autoKaraoke ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-300'}`}
                  >
                    자동 {autoKaraoke ? 'ON' : 'OFF'}
                  </button>
                  <button type="button" onClick={handleNextStep} className="h-7 px-3 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer">
                    다음 줄
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                {activeLines.map((ln, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLiveState((p) => ({ ...p, karaokeLineIdx: idx }))}
                    className={`w-full px-3 py-2 rounded-xl border text-left text-[12.5px] font-bold cursor-pointer transition-all ${
                      idx === liveState.karaokeLineIdx
                        ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                        : 'bg-black/35 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {idx + 1}. {ln}
                  </button>
                ))}
              </div>
            </div>

            {/* 슬라이드 섹션들 */}
            {(slideFilterAll ? activeItems : activeItem ? [activeItem] : []).map((it) => {
              const realItemIdx = activeItems.findIndex((x) => x.id === it.id);
              const itemConcept = store.concepts.find((c) => c.id === (it.conceptOverrideId || activeScenario?.conceptId)) || activeConcept;
              return (
                <div key={it.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10.5px] font-black">{it.type}</span>
                      <span className="text-[13px] font-black truncate">{realItemIdx + 1}. {it.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSlideToItem(it.id)}
                      className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-slate-200 cursor-pointer shrink-0"
                    >
                      + 슬라이드 ({it.slides.length})
                    </button>
                  </div>

                  <div
                    className="grid gap-2.5"
                    style={{ gridTemplateColumns: `repeat(${Math.min(gridCols, 5)}, minmax(0, 1fr))` }}
                  >
                    {it.slides.map((sl, sIdx) => {
                      const isLive = realItemIdx === safeItemIdx && sIdx === safeSlideIdx;
                      return (
                        <div
                          key={sl.id}
                          onClick={() => setLiveState((p) => ({ ...p, itemIdx: realItemIdx, slideIdx: sIdx, karaokeLineIdx: 0, blackout: false, logoMode: false }))}
                          className={`group relative rounded-xl overflow-hidden border cursor-pointer transition-all ${
                            isLive ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-xl' : 'border-white/10 hover:border-white/30'
                          }`}
                        >
                          <div className="aspect-video relative">
                            <WorshipStageViewport
                              slide={sl}
                              concept={itemConcept}
                              stageCfg={store.stages[0]}
                              karaokeLineIdx={isLive ? liveState.karaokeLineIdx : 0}
                              nodeFx={{ ...store.nodeFx, vjSpeed: 0.4 }}
                              compact={true}
                            />
                            {isLive && (
                              <span className="absolute top-1.5 left-1.5 z-30 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black">
                                LIVE
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingSlide({ itemId: it.id, slideId: sl.id, tag: sl.tag || '', text: sl.text || '' });
                              }}
                              className="absolute top-1.5 right-1.5 z-30 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9.5px] font-bold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            >
                              편집
                            </button>
                          </div>
                          <div className="px-2.5 py-1.5 bg-[#121622] text-[11px] font-bold text-slate-200 truncate">
                            {String(sl.text || '').split('\n')[0]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 하단 접이식 4K 모션 & 네온 VJ 배경 서랍 */}
          <div className="shrink-0 border-t border-white/10 bg-[#101420]">
            <div className="px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto hide-scrollbar">
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="text-[11.5px] font-black text-amber-300 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>4K 모션 · 네온 VJ 배경 서랍 ({WORSHIP_VJ_SCENES.length})</span>
                <span>{drawerOpen ? '▾' : '▴'}</span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {bgCats.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => { setBgCatFilter(cat); setDrawerOpen(true); }}
                    className={`h-6 px-2 rounded-lg text-[10.5px] font-black cursor-pointer ${
                      bgCatFilter === cat ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => bgUploadRef.current?.click()}
                  className="h-6 px-2 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10.5px] font-black cursor-pointer"
                >
                  + 내 배경
                </button>
              </div>
            </div>

            {drawerOpen && (
              <div className="px-3 pb-2.5 flex items-center gap-2 overflow-x-auto hide-scrollbar">
                {filteredBgs.map((sc) => {
                  const thumb = getVjSceneThumbUrl(sc.id);
                  const act = !activeConcept.customBgUrl && activeConcept.bgSceneId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        handleUpdateActiveConcept({ bgSceneId: sc.id, customBgUrl: '' });
                        publishMusicWorshipSync({ source: 'worship_live', type: 'worship_song_change', vjSceneId: sc.id, title: activeItem?.title });
                      }}
                      className={`w-[122px] shrink-0 rounded-xl overflow-hidden border text-left cursor-pointer transition-all ${
                        act ? 'border-amber-400 ring-2 ring-amber-400/40' : 'border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="aspect-video relative bg-black">
                        {thumb && <img src={thumb} alt={sc.label} className="w-full h-full object-cover" />}
                        <span className="absolute top-1 right-1 px-1 rounded bg-black/75 text-[8.5px] font-mono font-black text-amber-300">4K</span>
                      </div>
                      <div className="px-2 py-1 bg-[#0B0E17] text-[10px] font-bold text-slate-200 truncate">{sc.label}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </main>

        {/* [우측] 라이브 프리뷰 + 4대 고급 스튜디오 (컨셉 저장 · 비주얼 노드 라우터 · 나만의 스테이지 · 예배별 시나리오) */}
        <aside className={`${mobileTab === 'studio' ? 'flex' : 'hidden'} lg:flex w-full lg:w-[340px] xl:w-[370px] shrink-0 bg-[#101420] border-l border-white/10 flex-col overflow-hidden text-white`}>
          {/* LIVE 출력 미니 모니터 */}
          <div className="p-3 border-b border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-black">
              <span className="text-rose-400 inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" /> LIVE PROGRAM OUT
              </span>
              <span className="font-mono text-slate-400">{activeConcept.name}</span>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/15 aspect-video bg-black">
              <WorshipStageViewport
                slide={activeSlide}
                nextSlide={nextSlideObj}
                concept={activeConcept}
                stageCfg={store.stages[0]}
                karaokeLineIdx={liveState.karaokeLineIdx}
                blackout={liveState.blackout}
                clearText={liveState.clearText}
                logoMode={liveState.logoMode}
                brandTitle={brandTitle}
                nodeFx={store.nodeFx}
                compact={true}
              />
            </div>

            {/* 우측 4대 고급 컨트롤 서브탭 */}
            <div className="grid grid-cols-4 gap-1 bg-black/40 p-1 rounded-xl border border-white/10 text-[10.5px] font-black">
              {[
                { id: 'concept', label: '컨셉저장' },
                { id: 'nodes', label: '노드FX' },
                { id: 'stages', label: '스테이지' },
                { id: 'scenarios', label: '시나리오' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStudioSubTab(st.id)}
                  className={`py-1.5 rounded-lg cursor-pointer ${studioSubTab === st.id ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-[11.5px]">
            {/* SUB 1: 컨셉 테마 저장 & 타이포 정밀 조절 */}
            {studioSubTab === 'concept' && (
              <>
                <div className="space-y-2">
                  <div className="text-[11px] font-black text-amber-300">저장된 컨셉 프리셋 ({store.concepts.length})</div>
                  <div className="space-y-1.5">
                    {store.concepts.map((c) => {
                      const act = c.id === activeConcept.id;
                      return (
                        <div
                          key={c.id}
                          onClick={() => setStore((p) => ({
                            ...p,
                            scenarios: p.scenarios.map((sc) => (sc.id === activeScenario.id ? { ...sc, conceptId: c.id } : sc))
                          }))}
                          className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                            act ? 'bg-amber-400/15 border-amber-400 text-white' : 'bg-black/35 border-white/10 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: c.accentColor }} />
                            <span className="font-bold truncate">{c.name}</span>
                          </div>
                          {act && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
                  <div className="text-[11px] font-black text-slate-200">현재 컨셉 디테일 미세조정</div>
                  <label className="block space-y-1">
                    <div className="flex justify-between"><span>글자 크기</span><b className="font-mono text-amber-300">{activeConcept.fontSizePx}px</b></div>
                    <input type="range" min={30} max={84} value={activeConcept.fontSizePx} onChange={(e) => handleUpdateActiveConcept({ fontSizePx: Number(e.target.value) })} className="w-full accent-amber-400" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between"><span>네온 글로우 강도</span><b className="font-mono text-sky-300">{Math.round((activeConcept.textGlow || 0) * 100)}%</b></div>
                    <input type="range" min={0} max={100} value={Math.round((activeConcept.textGlow || 0) * 100)} onChange={(e) => handleUpdateActiveConcept({ textGlow: Number(e.target.value) / 100 })} className="w-full accent-sky-400" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between"><span>배경 어둡기(가독성)</span><b className="font-mono text-slate-300">{Math.round((activeConcept.bgDim || 0) * 100)}%</b></div>
                    <input type="range" min={0} max={80} value={Math.round((activeConcept.bgDim || 0) * 100)} onChange={(e) => handleUpdateActiveConcept({ bgDim: Number(e.target.value) / 100 })} className="w-full accent-emerald-400" />
                  </label>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 font-bold">
                      <span>본문</span>
                      <input type="color" value={activeConcept.textColor} onChange={(e) => handleUpdateActiveConcept({ textColor: e.target.value })} className="w-6 h-6 rounded cursor-pointer" />
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-bold">
                      <span>하이라이트</span>
                      <input type="color" value={activeConcept.accentColor} onChange={(e) => handleUpdateActiveConcept({ accentColor: e.target.value })} className="w-6 h-6 rounded cursor-pointer" />
                    </label>
                  </div>
                </div>

                {/* 새 컨셉으로 저장 */}
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newConceptName}
                    onChange={(e) => setNewConceptName(e.target.value)}
                    placeholder="새 컨셉 이름..."
                    className="flex-1 h-8 px-2.5 rounded-xl bg-black/50 border border-white/15 text-white outline-none"
                  />
                  <button type="button" onClick={handleSaveAsNewConcept} className="h-8 px-3 rounded-xl bg-amber-400 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer shrink-0">
                    <Save className="w-3.5 h-3.5" /> 저장
                  </button>
                </div>
              </>
            )}

            {/* SUB 2: 고도화 비주얼 시그널 노드 라우터 (Visual Node FX Graph!) */}
            {studioSubTab === 'nodes' && (
              <div className="space-y-3">
                <div className="text-[11px] font-black text-sky-300 flex items-center gap-1">
                  <Waypoints className="w-3.5 h-3.5" /> 라이브 송출 시그널 노드 그래프
                </div>

                {/* 인터랙티브 노드 토폴로지 */}
                <div className="p-3 rounded-2xl bg-[#070A12] border border-white/10 space-y-2 relative">
                  {[
                    { id: 'bg', title: '1. 4K 모션·VJ 배경 노드', sub: `${activeConcept.bgSceneId} · 속도 ${store.nodeFx.vjSpeed}x`, on: store.nodeFx.showBg, toggleKey: 'showBg', col: 'border-sky-400/60 text-sky-200' },
                    { id: 'source', title: '2. 자막 · 노래방 가사 소스', sub: `${activeScenario?.name} · ${activeSlides.length}슬라이드`, on: store.nodeFx.showText, toggleKey: 'showText', col: 'border-amber-400/60 text-amber-200' },
                    { id: 'overlay', title: '3. 시계 · 브랜드 로고 오버레이', sub: `시계 ${store.nodeFx.showClock ? 'ON' : 'OFF'} · 로고 ${store.nodeFx.showLogo ? 'ON' : 'OFF'}`, on: store.nodeFx.showClock || store.nodeFx.showLogo, col: 'border-purple-400/60 text-purple-200' },
                    { id: 'outputs', title: '4. 멀티 스테이지 출력 버스', sub: `${store.stages.filter((s) => s.active).length}/${store.stages.length} 스테이지 송출 중`, on: true, col: 'border-emerald-400/60 text-emerald-200' }
                  ].map((nd, i) => (
                    <React.Fragment key={nd.id}>
                      <div
                        onClick={() => setSelectedNodeId(nd.id)}
                        className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between gap-2 transition-all ${
                          selectedNodeId === nd.id ? `${nd.col} bg-white/10` : 'border-white/10 bg-white/[0.03] text-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-black truncate">{nd.title}</div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">{nd.sub}</div>
                        </div>
                        {nd.toggleKey && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setStore((p) => ({ ...p, nodeFx: { ...p.nodeFx, [nd.toggleKey]: !p.nodeFx[nd.toggleKey] } }));
                            }}
                            className={`px-2 py-0.5 rounded font-mono text-[9.5px] font-black cursor-pointer shrink-0 ${
                              nd.on ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-400'
                            }`}
                          >
                            {nd.on ? 'ON' : 'BYPASS'}
                          </button>
                        )}
                      </div>
                      {i < 3 && <div className="w-0.5 h-3 bg-gradient-to-b from-sky-400/70 to-amber-400/70 mx-auto" />}
                    </React.Fragment>
                  ))}
                </div>

                {/* 선택 노드 세부 파라미터 인스펙터 */}
                <div className="p-3 rounded-xl bg-black/45 border border-white/10 space-y-2.5">
                  <div className="text-[11px] font-black text-amber-300">노드 파라미터 조절 ({selectedNodeId.toUpperCase()})</div>
                  <label className="block space-y-1">
                    <div className="flex justify-between"><span>모션 재생 속도</span><b className="font-mono">{store.nodeFx.vjSpeed}x</b></div>
                    <input type="range" min={0.2} max={2.5} step={0.1} value={store.nodeFx.vjSpeed} onChange={(e) => setStore((p) => ({ ...p, nodeFx: { ...p.nodeFx, vjSpeed: Number(e.target.value) } }))} className="w-full accent-sky-400" />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between"><span>배경 블러(Blur)</span><b className="font-mono">{activeConcept.bgBlur || 0}px</b></div>
                    <input type="range" min={0} max={12} step={1} value={activeConcept.bgBlur || 0} onChange={(e) => handleUpdateActiveConcept({ bgBlur: Number(e.target.value) })} className="w-full accent-purple-400" />
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <label className="flex items-center justify-between p-2 rounded-lg bg-white/5 cursor-pointer">
                      <span className="font-bold">실시간 시계</span>
                      <input type="checkbox" checked={Boolean(store.nodeFx.showClock)} onChange={(e) => setStore((p) => ({ ...p, nodeFx: { ...p.nodeFx, showClock: e.target.checked } }))} className="accent-amber-400" />
                    </label>
                    <label className="flex items-center justify-between p-2 rounded-lg bg-white/5 cursor-pointer">
                      <span className="font-bold">브랜드 로고</span>
                      <input type="checkbox" checked={Boolean(store.nodeFx.showLogo)} onChange={(e) => setStore((p) => ({ ...p, nodeFx: { ...p.nodeFx, showLogo: e.target.checked } }))} className="accent-amber-400" />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* SUB 3: 개별 커스텀 스테이지 생성 ("나만의 스테이지" + 블라썸 연동!) */}
            {studioSubTab === 'stages' && (
              <div className="space-y-3">
                <div className="text-[11px] font-black text-emerald-300">개별 출력 스테이지 ({store.stages.length}개)</div>
                <div className="space-y-2">
                  {store.stages.map((st) => (
                    <div key={st.id} className="p-2.5 rounded-xl bg-black/40 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="text-[12px] font-black truncate">{st.name}</div>
                          <div className="text-[10px] font-mono text-slate-400">{st.ratio} · {st.layout}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => copyStageUrl(st)} className="h-7 px-2 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold cursor-pointer" title="전용 URL 복사">
                            <Copy className="w-3 h-3" />
                          </button>
                          <button type="button" onClick={() => openStagePopup(st)} className="h-7 px-2.5 rounded-lg bg-amber-400 text-slate-950 text-[10.5px] font-black cursor-pointer">
                            열기
                          </button>
                          {!st.builtin && (
                            <button
                              type="button"
                              onClick={() => setStore((p) => ({ ...p, stages: p.stages.filter((x) => x.id !== st.id) }))}
                              className="h-7 px-1.5 rounded-lg bg-rose-500/20 text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* + 나만의 커스텀 스테이지 만들기 */}
                <div className="p-3 rounded-xl bg-black/45 border border-emerald-400/35 space-y-2">
                  <div className="text-[11.5px] font-black text-emerald-300">+ 나만의 커스텀 스테이지 생성</div>
                  <input
                    type="text"
                    value={newStageForm.name}
                    onChange={(e) => setNewStageForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="예: 유치부 보조TV, 블라썸 안내화면"
                    className="w-full h-8 px-2.5 rounded-lg bg-slate-900 border border-white/15 text-white outline-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select value={newStageForm.layout} onChange={(e) => setNewStageForm((p) => ({ ...p, layout: e.target.value }))} className="h-8 px-2 rounded-lg bg-slate-900 border border-white/15 text-white font-bold">
                      <option value="center">중앙 대형 자막</option>
                      <option value="lower_third">OBS 하단 자막</option>
                      <option value="prompter">강대상 프롬프터</option>
                      <option value="blossom_brand">블라썸 브랜드뷰</option>
                      <option value="bg_only">4K 배경 전용</option>
                    </select>
                    <select value={newStageForm.ratio} onChange={(e) => setNewStageForm((p) => ({ ...p, ratio: e.target.value }))} className="h-8 px-2 rounded-lg bg-slate-900 border border-white/15 text-white font-mono">
                      <option value="16:9">16:9 (HD/4K)</option>
                      <option value="21:9">21:9 (와이드 LED)</option>
                      <option value="9:16">9:16 (세로형)</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-3 text-[10.5px]">
                    <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={newStageForm.showClock} onChange={(e) => setNewStageForm((p) => ({ ...p, showClock: e.target.checked }))} className="accent-emerald-400" /> 시계 표시</label>
                    <label className="inline-flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={newStageForm.showNext} onChange={(e) => setNewStageForm((p) => ({ ...p, showNext: e.target.checked }))} className="accent-emerald-400" /> 다음줄 미리보기</label>
                  </div>
                  <button type="button" onClick={handleCreateCustomStage} className="w-full h-8 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer">
                    스테이지 생성
                  </button>
                </div>
              </div>
            )}

            {/* SUB 4: 예배별 시나리오(주일·수요·새벽·청년·특별) 생성 & 별도 호출 */}
            {studioSubTab === 'scenarios' && (
              <div className="space-y-3">
                <div className="text-[11px] font-black text-amber-300">예배 · 행사별 시나리오 ({store.scenarios.length}개)</div>
                <div className="space-y-2">
                  {store.scenarios.map((sc) => {
                    const isCur = sc.id === activeScenario?.id;
                    return (
                      <div key={sc.id} className={`p-2.5 rounded-xl border space-y-2 ${isCur ? 'bg-amber-400/15 border-amber-400' : 'bg-black/35 border-white/10'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9.5px] font-black text-amber-300">{sc.tag}</span>
                              <span className="text-[12px] font-black truncate">{sc.name}</span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">순서 {sc.items.length}개</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setStore((p) => ({ ...p, activeScenarioId: sc.id }));
                                setLiveState((p) => ({ ...p, itemIdx: 0, slideIdx: 0, karaokeLineIdx: 0 }));
                                showToast(`[${sc.name}] 시나리오 호출 완료`);
                              }}
                              className="h-7 px-2.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10.5px] cursor-pointer"
                            >
                              {isCur ? '사용중' : '호출'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const url = `${window.location.origin}/?worship_live=audience&scenario=${encodeURIComponent(sc.id)}&ws=${encodeURIComponent(ns)}`;
                                navigator.clipboard?.writeText(url);
                                showToast(`[${sc.name}] 전용 호출 링크 복사됨`);
                              }}
                              className="h-7 px-2 rounded-lg bg-white/10 text-slate-200 cursor-pointer"
                              title="시나리오 전용 URL 복사"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 새 시나리오 생성 */}
                <div className="p-3 rounded-xl bg-black/45 border border-amber-400/35 space-y-2">
                  <div className="text-[11.5px] font-black text-amber-300">+ 새 예배·행사 시나리오 만들기</div>
                  <div className="flex gap-1.5">
                    <select value={newScenarioTag} onChange={(e) => setNewScenarioTag(e.target.value)} className="w-20 h-8 px-1.5 rounded-lg bg-slate-900 border border-white/15 text-white font-bold">
                      <option value="주일">주일</option>
                      <option value="수요">수요</option>
                      <option value="새벽">새벽</option>
                      <option value="금요">금요</option>
                      <option value="청년">청년</option>
                      <option value="공방">공방</option>
                      <option value="특별">특별</option>
                    </select>
                    <input
                      type="text"
                      value={newScenarioName}
                      onChange={(e) => setNewScenarioName(e.target.value)}
                      placeholder="시나리오명 (예: 성탄 전야제)"
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-slate-900 border border-white/15 text-white outline-none"
                    />
                  </div>
                  <button type="button" onClick={handleCreateScenario} className="w-full h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer">
                    시나리오 생성 및 전환
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 3. 하단 라이브 진행 컨트롤 바 (이전 / 가사·다음줄 / 다음 / 자막숨김 / 로고 / 블랙) */}
      <footer className="shrink-0 px-3 sm:px-5 py-2.5 bg-[#111521] border-t border-white/10 text-white flex items-center justify-between gap-2 z-30">
        <button type="button" onClick={handlePrevSlide} className="h-11 px-4 rounded-2xl bg-white/10 hover:bg-white/15 font-black text-[13px] inline-flex items-center gap-1 cursor-pointer shrink-0">
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleNextStep}
          className="flex-1 max-w-md h-11 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[13.5px] shadow-lg cursor-pointer active:scale-[0.99] transition-all"
        >
          가사 · 다음줄 (Space)
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLiveState((p) => ({ ...p, clearText: !p.clearText, blackout: false, logoMode: false }))}
            className={`hidden sm:inline-flex h-11 px-3 rounded-2xl border text-[12px] font-black items-center cursor-pointer ${
              liveState.clearText ? 'bg-sky-500 text-slate-950 border-sky-300' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            자막숨김
          </button>
          <button
            type="button"
            onClick={() => setLiveState((p) => ({ ...p, logoMode: !p.logoMode, blackout: false }))}
            className={`hidden sm:inline-flex h-11 px-3 rounded-2xl border text-[12px] font-black items-center cursor-pointer ${
              liveState.logoMode ? 'bg-purple-500 text-white border-purple-300' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            로고
          </button>
          <button
            type="button"
            onClick={() => setLiveState((p) => ({ ...p, blackout: !p.blackout }))}
            className={`h-11 px-3.5 rounded-2xl border text-[12px] font-black cursor-pointer ${
              liveState.blackout ? 'bg-rose-600 text-white border-rose-400' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            블랙
          </button>
        </div>
      </footer>

      {/* 슬라이드 편집 모달 */}
      {editingSlide && (
        <div className="fixed inset-0 z-[170] bg-black/70 flex items-center justify-center p-4" onClick={() => setEditingSlide(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[#131826] border border-white/15 p-5 text-white space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-black">슬라이드 가사 · 태그 편집</span>
              <button type="button" onClick={() => setEditingSlide(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input
              type="text"
              value={editingSlide.tag}
              onChange={(e) => setEditingSlide((p) => ({ ...p, tag: e.target.value }))}
              placeholder="상단 태그 (예: 찬양과 경배)"
              className="w-full h-9 px-3 rounded-xl bg-black/50 border border-white/15 text-[12px] font-bold outline-none"
            />
            <textarea
              rows={5}
              value={editingSlide.text}
              onChange={(e) => setEditingSlide((p) => ({ ...p, text: e.target.value }))}
              placeholder="Enter로 줄바꿈하면 노래방 하이라이트가 줄별로 동작합니다"
              className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-[13px] font-bold outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSlide(null)} className="h-9 px-4 rounded-xl bg-white/10 font-bold text-[12px] cursor-pointer">취소</button>
              <button
                type="button"
                onClick={() => {
                  setStore((prev) => ({
                    ...prev,
                    scenarios: prev.scenarios.map((sc) =>
                      sc.id === activeScenario.id
                        ? {
                            ...sc,
                            items: sc.items.map((it) =>
                              it.id === editingSlide.itemId
                                ? {
                                    ...it,
                                    slides: it.slides.map((sl) =>
                                      sl.id === editingSlide.slideId ? { ...sl, tag: editingSlide.tag, text: editingSlide.text } : sl
                                    )
                                  }
                                : it
                            )
                          }
                        : sc
                    )
                  }));
                  setEditingSlide(null);
                  showToast('슬라이드가 수정되었습니다.');
                }}
                className="h-9 px-5 rounded-xl bg-amber-400 text-slate-950 font-black text-[12px] cursor-pointer"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
