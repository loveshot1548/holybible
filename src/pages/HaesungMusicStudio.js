// src/pages/HaesungMusicStudio.js
// 해성교회 뮤직 & VJ 스튜디오 Pro v4.0 — 초고도화 상용 DAW 콘솔 & 능동형 반응 UI
// - 디바이스 최적화 · 능동형 UI (글자 겹침 · 박스 늘어남 전면 배제 · 커스텀 .hms-slider 적용 · 데스크톱 좌/우 독립 스크롤)
// - 7채널 하드웨어 믹서 콘솔 (6대 악기 채널 + 7번째 MASTER BUS 스트립: 스테레오 L/R 12단 LED + LUFS + Glue/Warmth/Air)
// - Sunday Keys 스타일 무한 지속 Tonic Ambient Drone Pad (12키 자동 추종 · 1.8초 스무스 크로스페이드)
// - 크로스페이드 코드 패드 (chokeChordPadVoices -> 연타해도 탁함·클리핑 0%)
// - 0-크래시 알고리즘 패턴 랩 (Chord-Safe 화음 퀀타이저) + Moises/콘티곰급 송폼 분석 & A4 악보 오선 단 자동 분리
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CloudDownload,
  Disc,
  Download,
  FolderOpen,
  Headphones,
  Keyboard,
  Loader2,
  Maximize2,
  Menu,
  Minimize2,
  Monitor,
  Moon,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  ScanLine,
  Send,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Waves,
  X,
  Zap
} from 'lucide-react';
import {
  WorshipAudioEngine,
  NOTE_NAMES,
  INSTRUMENT_META,
  DRUM_LANES,
  CHORD_LIBRARY,
  BAND_COMBO_PRESETS,
  WORSHIP_SECTIONS,
  mapMidiToDiatonicDegree,
  STUDIO_PRESETS,
  CUSTOM_BGM_LIBRARY_KEY,
  formatChordName,
  getChordMidiNotes,
  createDefaultTracksConfig,
  createEmptyDrumGrid,
  saveRenderedTrackToLibrary,
  loadRenderedTrackBlob
} from '../audio/WorshipAudioEngine';
import MusicVJCanvas from '../components/MusicVJCanvas';
import GuitarFretboard from '../components/GuitarFretboard';
import AlgorithmicPatternLab from '../components/AlgorithmicPatternLab';
import WorshipContiAnalyzer from '../components/WorshipContiAnalyzer';
import WorshipTunerAndPracticeRack from '../components/WorshipTunerAndPracticeRack';
import MusicMediaSheetDeck from '../components/MusicMediaSheetDeck';
import MusicBroadcastSyncPanel from '../components/MusicBroadcastSyncPanel';
import HaesungNeonVjCanvas, { NEON_WORSHIP_SCENES, getNeonVjThumbUrl } from '../components/HaesungNeonVjEngine';
import HaesungCinemaWorshipVjEngine, { CINEMA_WORSHIP_SCENES } from '../components/HaesungCinemaWorshipVjEngine';
import HaesungGuitarRhythmDeck from '../components/HaesungGuitarRhythmDeck';
import HaesungOpticalScoreModal from '../components/HaesungOpticalScoreModal';
import HaesungOrchestraArrangerStudio from '../components/HaesungOrchestraArrangerStudio';
import HaesungProWorshipDawStudio from '../components/HaesungProWorshipDawStudio';
import HaesungRealDrumOrchestraDeck from '../components/HaesungRealDrumOrchestraDeck';
import {
  ACOUSTIC_DRUM_PIECES,
  SEQUENCER_DRUM_LANES,
  WORSHIP_DRUM_GROOVES_32,
  createEmptyAcousticGrid,
  haesungRealDrums,
  InteractiveDrumNotationStaff
} from '../components/HaesungRealAcousticDrumEngine';

const CUSTOM_PRESETS_KEY = 'haesung_music_studio_custom_presets_v2';
const STUDIO_THEME_KEY = 'haesung_music_studio_theme_v2';
const WORSHIP_LIVE_BC = 'haesung_worship_live_bc_v4';
const INVITE_DATA_KEY = 'haesung_mobile_invite_cfg_v1_christmas';
const CURRICULUM_KEY = 'haesung_curriculum_lessons_v3';

const PC_KEY_TO_SEMITONE = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11,
  k: 12, o: 13, l: 14, p: 15, ';': 16
};

const PATTERN_OPTIONS = {
  piano: [
    { id: 'arp', label: '서정 발라드 아르프' },
    { id: 'pulse', label: '모던 워십 펄스' },
    { id: 'whole', label: '딥 서스테인' },
    { id: 'bounce', label: '어쿠스틱 컴핑' }
  ],
  bass: [
    { id: 'whole', label: '딥 루트 서스테인' },
    { id: 'pulse', label: '8비트 루트 드라이브' },
    { id: 'bounce', label: '어쿠스틱 그루브' }
  ],
  acoustic: [
    { id: 'strum', label: '워십 6현 스트럼' },
    { id: 'arp', label: '나일론 핑거피킹' }
  ],
  electric: [
    { id: 'swell', label: '앰비언트 스웰' },
    { id: 'arp', label: '힐송 점8분 리프' }
  ],
  synth: [
    { id: 'whole', label: '워십 아날로그 패드' },
    { id: 'arp', label: '앰비언트 벨' }
  ],
  drums: [{ id: 'seq', label: '16스텝 시퀀서' }]
};

const QUICK_DRUM_GROOVES = [
  { id: 'ballad', label: '발라드 8비트', bpm: 72, kick: [0, 8, 10], snare: [4, 12], hh: [0, 2, 4, 6, 8, 10, 12, 14] },
  { id: 'modern', label: '모던 4/4', bpm: 120, kick: [0, 4, 8, 12], snare: [4, 12], hh: [0, 2, 4, 6, 8, 10, 12, 14] },
  { id: 'cajon', label: '어쿠스틱 카혼', bpm: 84, kick: [0, 3, 6, 8, 14], snare: [4, 12], hh: [0, 1, 3, 4, 6, 7, 8, 9, 11, 12, 14, 15] },
  { id: 'gospel', label: '가스펠 그루브', bpm: 94, kick: [0, 3, 7, 10, 13], snare: [4, 9, 12, 15], hh: [0, 2, 4, 6, 8, 10, 12, 14] },
  { id: 'prayer', label: '기도회 펄스', bpm: 66, kick: [0, 8], snare: [12], hh: [0, 4, 8, 12] }
];

const TONE_MACROS = [
  {
    id: 'calm',
    label: '잔잔하게',
    apply: (tr) => ({
      ...tr,
      drums: { ...tr.drums, enabled: false },
      piano: { ...tr.piano, enabled: true, variant: 'felt', reverbSend: 0.48, cutoff: 3000 },
      synth: { ...tr.synth, enabled: true, variant: 'shimmer', volume: 0.64, cutoff: 1450, reverbSend: 0.68 },
      electric: { ...tr.electric, enabled: true, variant: 'swell', reverbSend: 0.62, delaySend: 0.6 }
    })
  },
  {
    id: 'warm',
    label: '따뜻하게',
    apply: (tr) => ({
      ...tr,
      piano: { ...tr.piano, enabled: true, variant: 'rhodes', cutoff: 3400, reverbSend: 0.4 },
      drums: { ...tr.drums, variant: 'lofi', volume: 0.56, cutoff: 4800 },
      acoustic: { ...tr.acoustic, enabled: true, variant: 'nylon', cutoff: 3600 },
      synth: { ...tr.synth, cutoff: 1250, volume: 0.48 }
    })
  },
  {
    id: 'epic',
    label: '웅장하게',
    apply: (tr) => ({
      ...tr,
      piano: { ...tr.piano, enabled: true, variant: 'grand', volume: 0.82, cutoff: 7600 },
      drums: { ...tr.drums, enabled: true, variant: 'worship', volume: 0.82 },
      bass: { ...tr.bass, enabled: true, volume: 0.82 },
      acoustic: { ...tr.acoustic, enabled: true, variant: 'steel', volume: 0.68 },
      electric: { ...tr.electric, enabled: true, variant: 'swell', volume: 0.66, drive: 28, delaySend: 0.6 },
      synth: { ...tr.synth, enabled: true, variant: 'shimmer', volume: 0.62, cutoff: 1850 }
    })
  },
  {
    id: 'bright',
    label: '밝게',
    apply: (tr) => ({
      ...tr,
      piano: { ...tr.piano, enabled: true, variant: 'grand', pattern: 'bounce', cutoff: 8200 },
      drums: { ...tr.drums, enabled: true, variant: 'tight', volume: 0.72 },
      acoustic: { ...tr.acoustic, enabled: true, variant: 'bright', volume: 0.76 },
      synth: { ...tr.synth, enabled: true, variant: 'pluck', pattern: 'arp', cutoff: 3800 },
      electric: { ...tr.electric, enabled: false }
    })
  }
];

function loadJsonSafe(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function mergePresetTracks(baseTracks, override) {
  const next = { ...baseTracks };
  Object.keys(override || {}).forEach((k) => {
    if (next[k]) next[k] = { ...next[k], ...override[k] };
  });
  return next;
}

function getHardwareTheme(mode) {
  const isField = mode === 'field';
  if (isField) {
    return {
      id: 'field',
      rootBg: 'bg-[#E6E6E0] text-[#18191C]',
      headerBg: 'bg-[#DFDFD8] border-[#C6C6BD]',
      panelBg: 'bg-[#F3F3EE] border-[#CECEC6] shadow-[0_1px_0_rgba(255,255,255,0.8)_inset]',
      subPanelBg: 'bg-[#EAEAE4] border-[#CFCFC7]',
      oledBg: 'bg-[#141518] text-[#F4F4F0] border-[#26282E]',
      stripBg: 'bg-[#EFEFEA] border-[#CECEC6]',
      stripMasterBg: 'bg-[#E6E4DC] border-[#BDBBB0]',
      stripMutedBg: 'bg-[#E2E2DC] border-[#D0D0C8]',
      faderTrack: 'bg-[#202227]',
      faderCap: 'bg-[#F6F6F2] border-[#1E2025] shadow-[0_2px_4px_rgba(0,0,0,0.35)]',
      faderCapLine: 'bg-[#FF5500]',
      textPrimary: 'text-[#16171A]',
      textMuted: 'text-[#62646B]',
      textFaint: 'text-[#868890]',
      border: 'border-[#CBCBC3]',
      inputBg: 'bg-[#FFFFFF] border-[#C5C5BC] text-[#16171A] focus:border-[#FF5500]',
      btnNeutral: 'bg-[#E5E5DF] hover:bg-[#D9D9D1] border-[#C5C5BC] text-[#1D1E22]',
      btnAccent: 'bg-[#FF5500] hover:bg-[#E64D00] text-white border-[#D94800]',
      btnActiveTab: 'bg-[#17181C] text-[#F4F4F0]',
      btnInactiveTab: 'text-[#5A5C63] hover:text-[#16171A]',
      accentText: 'text-[#E04B00]',
      accentHex: '#FF5500',
      sliderTrackHex: '#C4C4BC',
      meterOff: 'bg-[#D6D6CE]'
    };
  }
  return {
    id: 'dark',
    rootBg: 'bg-[#0E0F12] text-[#E6E8EC]',
    headerBg: 'bg-[#131519] border-[#23262F]',
    panelBg: 'bg-[#16181D] border-[#252932]',
    subPanelBg: 'bg-[#101216] border-[#232730]',
    oledBg: 'bg-[#090A0C] text-[#F2F4F8] border-[#242832]',
    stripBg: 'bg-[#13151A] border-[#242832]',
    stripMasterBg: 'bg-[#171A21] border-[#333846]',
    stripMutedBg: 'bg-[#0F1014] border-[#1D2028]',
    faderTrack: 'bg-[#07080A]',
    faderCap: 'bg-gradient-to-b from-[#3A3F4B] via-[#262A33] to-[#1D2028] border-[#4A505E] shadow-[0_3px_8px_rgba(0,0,0,0.75)]',
    faderCapLine: 'bg-[#E89B3C]',
    textPrimary: 'text-[#F0F2F5]',
    textMuted: 'text-[#8E94A0]',
    textFaint: 'text-[#5D636F]',
    border: 'border-[#252932]',
    inputBg: 'bg-[#0B0C0F] border-[#2A2F3A] text-[#F0F2F5] focus:border-[#E89B3C]',
    btnNeutral: 'bg-[#1D2028] hover:bg-[#272B36] border-[#2F3441] text-[#D8DCE3]',
    btnAccent: 'bg-[#E89B3C] hover:bg-[#F2AA4C] text-[#111214] border-[#D68B2E]',
    btnActiveTab: 'bg-[#E89B3C] text-[#111214]',
    btnInactiveTab: 'text-[#8E94A0] hover:text-white',
    accentText: 'text-[#E89B3C]',
    accentHex: '#E89B3C',
    sliderTrackHex: '#272C37',
    meterOff: 'bg-[#1E2129]'
  };
}

// =====================================================================
// 커스텀 하드웨어 페이더 & 스테레오/모노 LED 피크 미터
// =====================================================================
function HardwareVerticalFader({ value, onChange, theme, height = 128 }) {
  const railRef = useRef(null);
  const draggingRef = useRef(false);

  const updateFromClientY = useCallback(
    (clientY) => {
      const rect = railRef.current?.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;
      const ratio = 1 - (clientY - rect.top) / rect.height;
      onChange(Math.round(Math.max(0, Math.min(1, ratio)) * 100) / 100);
    },
    [onChange]
  );

  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));

  return (
    <div
      ref={railRef}
      style={{ height: `${height}px` }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        draggingRef.current = true;
        updateFromClientY(e.clientY);
      }}
      onPointerMove={(e) => { if (draggingRef.current) updateFromClientY(e.clientY); }}
      onPointerUp={() => { draggingRef.current = false; }}
      onPointerCancel={() => { draggingRef.current = false; }}
      className="relative w-7 flex items-center justify-center cursor-ns-resize touch-none select-none shrink-0"
      title="위·아래로 드래그해 음량(Fader) 조절"
    >
      <div className={`w-1.5 h-full rounded-full ${theme.faderTrack} relative overflow-hidden`}>
        <div style={{ height: `${pct}%`, backgroundColor: theme.accentHex }} className="absolute bottom-0 inset-x-0 opacity-80" />
      </div>
      <div
        style={{ bottom: `calc(${pct}% - 9px)` }}
        className={`absolute left-0 right-0 h-[18px] rounded-[4px] border flex items-center justify-center pointer-events-none ${theme.faderCap}`}
      >
        <span className={`w-3.5 h-[2px] rounded-full ${theme.faderCapLine}`} />
      </div>
    </div>
  );
}

function HardwareLedMeter({ level = 0, theme, height = 128, narrow = false }) {
  const segs = 12;
  const lit = Math.round(Math.max(0, Math.min(1, level)) * segs);
  return (
    <div style={{ height: `${height}px` }} className={`flex flex-col-reverse gap-[2.5px] ${narrow ? 'w-1.5' : 'w-2'} justify-between py-0.5 shrink-0`}>
      {Array.from({ length: segs }, (_, idx) => {
        const active = idx < lit;
        let colorCls = theme.meterOff;
        if (active) {
          if (idx >= 10) colorCls = 'bg-[#EF4444]';
          else if (idx >= 8) colorCls = 'bg-[#F59E0B]';
          else colorCls = 'bg-[#22C55E]';
        }
        return <span key={idx} className={`w-full flex-1 rounded-[1px] transition-colors duration-75 ${colorCls}`} />;
      })}
    </div>
  );
}

// 악기 채널 스트립 (글자 겹침 0% · 고정 최소폭 · 커스텀 정밀 슬라이더)
function VerticalChannelStrip({ inst, track, level, sourceBadge, theme, onUpdate, onOpenProEdit }) {
  const pats = PATTERN_OPTIONS[inst.id] || [];
  const dbLabel = track.volume <= 0.01 ? '-∞' : `${Math.round(20 * Math.log10(track.volume))}dB`;
  const panStr = Math.abs(track.pan || 0) < 0.05 ? 'C' : track.pan < 0 ? `L${Math.abs(Math.round(track.pan * 100))}` : `R${Math.round(track.pan * 100)}`;

  return (
    <div
      className={`min-w-[126px] rounded-xl border p-2 flex flex-col justify-between gap-2 transition-opacity ${
        track.enabled ? theme.stripBg : `${theme.stripMutedBg} opacity-60`
      }`}
    >
      {/* 헤더: 겹침 방어(min-w-0 truncate + 초슬림 배지) */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span className={`text-[10px] font-mono font-black tracking-wide truncate ${theme.textPrimary}`}>
            {inst.short}
          </span>
          <span
            className={`px-1 py-[1px] rounded text-[8px] font-mono font-bold border shrink-0 leading-none ${
              sourceBadge === 'HD'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                : sourceBadge === 'ANALOG'
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                : `${theme.subPanelBg} ${theme.textMuted}`
            }`}
          >
            {sourceBadge}
          </span>
        </div>
        <div className={`text-[10px] font-bold truncate ${theme.textMuted}`}>{inst.koShort}</div>

        <select
          value={track.variant}
          onChange={(e) => onUpdate({ variant: e.target.value })}
          className={`w-full h-6 px-1 rounded border text-[9.5px] font-bold outline-none truncate ${theme.inputBg}`}
        >
          {inst.variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
        </select>
        <select
          value={track.pattern}
          onChange={(e) => onUpdate({ pattern: e.target.value })}
          className={`w-full h-6 px-1 rounded border text-[9.5px] font-bold outline-none truncate ${theme.inputBg}`}
        >
          {pats.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </div>

      {/* 센드 & 팬 (커스텀 .hms-slider -> 기본 파란 슬라이더 완전 제거!) */}
      <div className={`py-1.5 border-y ${theme.border} space-y-1.5 text-[9px] font-mono`}>
        <label className="flex items-center gap-1.5">
          <span className={`w-5 font-bold shrink-0 ${theme.textMuted}`}>REV</span>
          <input
            type="range" min={0} max={100}
            value={Math.round((track.reverbSend ?? 0.25) * 100)}
            onChange={(e) => onUpdate({ reverbSend: Number(e.target.value) / 100 })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
        <label className="flex items-center gap-1.5">
          <span className={`w-5 font-bold shrink-0 ${theme.textMuted}`}>DLY</span>
          <input
            type="range" min={0} max={100}
            value={Math.round((track.delaySend ?? 0) * 100)}
            onChange={(e) => onUpdate({ delaySend: Number(e.target.value) / 100 })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
        <label className="flex items-center gap-1.5" title={`좌우 밸런스: ${panStr}`}>
          <span className={`w-5 font-bold shrink-0 ${theme.textFaint}`}>PAN</span>
          <input
            type="range" min={-100} max={100}
            value={Math.round((track.pan || 0) * 100)}
            onChange={(e) => onUpdate({ pan: Number(e.target.value) / 100 })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
      </div>

      {/* 세로 페이더 + dB 눈금 + 12단 피크 미터 */}
      <div className="flex items-center justify-center gap-1.5 py-0.5">
        <div className={`flex flex-col justify-between h-[128px] text-[8px] font-mono text-right select-none shrink-0 ${theme.textFaint}`}>
          <span>0</span><span>-6</span><span>-12</span><span>-24</span><span>-∞</span>
        </div>
        <HardwareVerticalFader value={track.volume} onChange={(v) => onUpdate({ volume: v })} theme={theme} height={128} />
        <HardwareLedMeter level={track.enabled ? level : 0} theme={theme} height={128} />
      </div>

      {/* 하단: dB + [M][S][EQ] */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[9px] font-mono px-0.5">
          <span className={theme.textFaint}>{panStr}</span>
          <span className={`font-bold ${theme.textMuted}`}>{dbLabel}</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => onUpdate({ enabled: !track.enabled })}
            className={`h-6 rounded border text-[9.5px] font-mono font-black cursor-pointer ${
              !track.enabled ? 'bg-[#DC2626] border-[#B91C1C] text-white' : theme.btnNeutral
            }`}
          >
            M
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ solo: !track.solo })}
            className={`h-6 rounded border text-[9.5px] font-mono font-black cursor-pointer ${
              track.solo ? 'bg-[#F59E0B] border-[#D97706] text-black' : theme.btnNeutral
            }`}
          >
            S
          </button>
          <button
            type="button"
            onClick={onOpenProEdit}
            className={`h-6 rounded border text-[9px] font-mono font-bold cursor-pointer ${theme.btnNeutral}`}
          >
            EQ
          </button>
        </div>
      </div>
    </div>
  );
}

// 7번째 채널: 상용 SSL/방송국 스타일 MASTER BUS 스트립 (스테레오 L/R LED + LUFS + Glue/Warmth/Air)
function MasterBusStrip({ masterCfg, onUpdateMaster, isMuted, onToggleMute, levelL, levelR, lufs, theme }) {
  const dbLabel = masterCfg.volume <= 0.01 ? '-∞' : `${Math.round(20 * Math.log10(masterCfg.volume))}dB`;
  return (
    <div className={`min-w-[148px] rounded-xl border p-2 flex flex-col justify-between gap-2 ${theme.stripMasterBg}`}>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className={`text-[10px] font-mono font-black tracking-wider ${theme.accentText}`}>MASTER</span>
          <span className="px-1 py-[1px] rounded text-[8px] font-mono font-black bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 leading-none">
            LIMIT
          </span>
        </div>
        <div className={`text-[10px] font-bold ${theme.textMuted}`}>마스터 버스</div>
        <div className={`px-1.5 py-1 rounded border text-center font-mono text-[9.5px] font-bold ${theme.oledBg}`}>
          <span className={lufs > -9 ? 'text-red-400' : lufs > -16 ? 'text-emerald-400' : 'text-zinc-400'}>
            {lufs <= -55 ? '-∞' : `${lufs}`} LUFS
          </span>
        </div>
      </div>

      {/* Master Bus Glue / Warmth / Air */}
      <div className={`py-1.5 border-y ${theme.border} space-y-1.5 text-[9px] font-mono`}>
        <label className="flex items-center gap-1.5" title="SSL 마스터 버스 글루 컴프레서">
          <span className={`w-9 font-bold shrink-0 whitespace-nowrap ${theme.textMuted}`}>GLUE</span>
          <input
            type="range" min={0} max={100}
            value={Math.round((masterCfg.glue ?? 0.45) * 100)}
            onChange={(e) => onUpdateMaster({ glue: Number(e.target.value) / 100 })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
        <label className="flex items-center gap-1.5" title="마스터 저음 따뜻함 (Warmth)">
          <span className={`w-9 font-bold shrink-0 whitespace-nowrap ${theme.textMuted}`}>WARM</span>
          <input
            type="range" min={-6} max={6}
            value={masterCfg.warmth || 0}
            onChange={(e) => onUpdateMaster({ warmth: Number(e.target.value) })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
        <label className="flex items-center gap-1.5" title="마스터 고음 개방감 (Air)">
          <span className={`w-9 font-bold shrink-0 whitespace-nowrap ${theme.textMuted}`}>AIR</span>
          <input
            type="range" min={-6} max={6}
            value={masterCfg.air || 0}
            onChange={(e) => onUpdateMaster({ air: Number(e.target.value) })}
            className="hms-slider flex-1 min-w-0"
          />
        </label>
      </div>

      {/* 마스터 페이더 + 스테레오 L/R 2열 LED 미터 */}
      <div className="flex items-center justify-center gap-1.5 py-0.5">
        <HardwareVerticalFader
          value={masterCfg.volume}
          onChange={(v) => onUpdateMaster({ volume: v })}
          theme={theme}
          height={128}
        />
        <div className="flex items-center gap-[3px]">
          <HardwareLedMeter level={isMuted ? 0 : levelL} theme={theme} height={128} narrow />
          <HardwareLedMeter level={isMuted ? 0 : levelR} theme={theme} height={128} narrow />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className={`text-center font-mono text-[9.5px] font-bold ${theme.accentText}`}>{dbLabel}</div>
        <button
          type="button"
          onClick={onToggleMute}
          className={`w-full h-6 rounded border text-[9.5px] font-mono font-black cursor-pointer ${
            isMuted ? 'bg-[#DC2626] border-[#B91C1C] text-white' : theme.btnNeutral
          }`}
        >
          {isMuted ? 'MUTED' : 'MUTE ALL'}
        </button>
      </div>
    </div>
  );
}

// =====================================================================
// 메인 컴포넌트: HaesungMusicStudio (Pro v4.0)
// =====================================================================

// =====================================================================
// 10손가락 멀티터치 + 글리산도(드르르릉) + Y축 벨로시티 + 풀스크린 겸용 프로 건반
// =====================================================================
const PIANO_QUICK_VOICES = [
  { id: 'basic', label: '기본 피아노' },
  { id: 'grand', label: '그랜드' },
  { id: 'felt', label: '펠트' },
  { id: 'rhodes', label: '로즈 EP' },
  { id: 'pipe_organ', label: '오르간' }
];

function ProTouchPianoKeyboard({
  startOctave = 4,
  octaveCount = 2,
  selectedInst = 'piano',
  pressedMidis = {},
  smartArrangerOn = false,
  playInCMode = false,
  keyOffset = 0,
  glissandoOn = true,
  heightClass = 'h-44 sm:h-48',
  theme,
  onNoteOn,
  onNoteOff
}) {
  const containerRef = useRef(null);
  const activePointersRef = useRef(new Map());
  const glissTimersRef = useRef([]);
  const propsRef = useRef({ glissandoOn, onNoteOn, onNoteOff });
  propsRef.current = { glissandoOn, onNoteOn, onNoteOff };

  const keys = useMemo(() => {
    const base = 12 * (startOctave + 1);
    const blacks = new Set([1, 3, 6, 8, 10]);
    const total = Math.max(1, octaveCount) * 12;
    const list = [];
    for (let i = 0; i < total; i++) {
      const semi = i % 12;
      const pcKey = Object.entries(PC_KEY_TO_SEMITONE).find(([, v]) => v === i)?.[0]?.toUpperCase() || '';
      list.push({
        midi: base + i,
        name: NOTE_NAMES[semi],
        octave: startOctave + Math.floor(i / 12),
        isBlack: blacks.has(semi),
        pcKey
      });
    }
    return list;
  }, [startOctave, octaveCount]);

  const whiteKeys = useMemo(() => keys.filter((k) => !k.isBlack), [keys]);
  const whiteKeysRef = useRef(whiteKeys);
  whiteKeysRef.current = whiteKeys;
  const keysRef = useRef(keys);
  keysRef.current = keys;

  const releaseAllPointers = useCallback(() => {
    glissTimersRef.current.forEach((id) => clearTimeout(id));
    glissTimersRef.current = [];
    const entries = Array.from(activePointersRef.current.entries());
    activePointersRef.current.clear();
    entries.forEach(([, rec]) => {
      if (rec && typeof rec.midi === 'number') propsRef.current.onNoteOff?.(rec.midi);
    });
  }, []);

  useEffect(() => {
    window.addEventListener('blur', releaseAllPointers);
    return () => {
      window.removeEventListener('blur', releaseAllPointers);
      releaseAllPointers();
    };
  }, [releaseAllPointers, startOctave, octaveCount, selectedInst]);

  const resolveKeyGeometric = useCallback((clientX, clientY) => {
    const box = containerRef.current?.getBoundingClientRect();
    const wList = whiteKeysRef.current;
    if (!box || box.width <= 0 || box.height <= 0 || wList.length === 0) return null;
    if (clientX < box.left - 8 || clientX > box.right + 8 || clientY < box.top - 8 || clientY > box.bottom + 8) {
      return null;
    }
    const relX = Math.max(0, Math.min(0.9999, (clientX - box.left) / box.width));
    const relY = Math.max(0, Math.min(1, (clientY - box.top) / box.height));
    const exactW = relX * wList.length;
    const wIdx = Math.min(wList.length - 1, Math.floor(exactW));
    const fracInW = exactW - wIdx;
    const velocity = +(0.54 + relY * 0.44).toFixed(2);

    if (relY <= 0.58) {
      const kAll = keysRef.current;
      if (fracInW >= 0.66) {
        const curWhite = wList[wIdx];
        const bk = kAll.find((k) => k.isBlack && k.midi === curWhite.midi + 1);
        if (bk) return { midi: bk.midi, isWhite: false, velocity };
      }
      if (fracInW <= 0.34 && wIdx > 0) {
        const prevWhite = wList[wIdx - 1];
        const bk = kAll.find((k) => k.isBlack && k.midi === prevWhite.midi + 1);
        if (bk) return { midi: bk.midi, isWhite: false, velocity };
      }
    }
    return { midi: wList[wIdx].midi, isWhite: true, velocity };
  }, []);

  const stepGlissandoBetween = useCallback((fromMidi, toMidi, isWhiteSweep, vel) => {
    const dir = toMidi > fromMidi ? 1 : -1;
    const wSet = new Set(whiteKeysRef.current.map((k) => k.midi));
    const seq = [];
    for (let m = fromMidi + dir; dir > 0 ? m <= toMidi : m >= toMidi; m += dir) {
      if (isWhiteSweep && !wSet.has(m) && m !== toMidi) continue;
      seq.push(m);
    }
    if (seq.length === 0) return;
    if (seq.length === 1) {
      propsRef.current.onNoteOn?.(seq[0], Math.max(0.48, +(vel * 0.94).toFixed(2)));
      return;
    }
    const maxNotes = seq.slice(0, 14);
    maxNotes.forEach((m, idx) => {
      const isLast = idx === maxNotes.length - 1;
      const tOn = setTimeout(() => {
        propsRef.current.onNoteOn?.(m, Math.max(0.46, +(vel * (0.86 + idx * 0.01)).toFixed(2)));
        if (!isLast) {
          const tOff = setTimeout(() => propsRef.current.onNoteOff?.(m), 95);
          glissTimersRef.current.push(tOff);
        }
      }, idx * 16);
      glissTimersRef.current.push(tOn);
    });
  }, []);

  const handleInputDown = useCallback((id, clientX, clientY) => {
    const hit = resolveKeyGeometric(clientX, clientY);
    if (!hit) return;
    activePointersRef.current.set(id, hit);
    propsRef.current.onNoteOn?.(hit.midi, hit.velocity);
  }, [resolveKeyGeometric]);

  const handleInputMove = useCallback((id, clientX, clientY) => {
    if (!propsRef.current.glissandoOn) return;
    const prev = activePointersRef.current.get(id);
    if (!prev) return;
    const hit = resolveKeyGeometric(clientX, clientY);
    if (!hit || hit.midi === prev.midi) return;
    activePointersRef.current.set(id, hit);
    const prevStillHeld = Array.from(activePointersRef.current.values()).some((r) => r.midi === prev.midi);
    if (!prevStillHeld) propsRef.current.onNoteOff?.(prev.midi);
    stepGlissandoBetween(prev.midi, hit.midi, prev.isWhite && hit.isWhite, hit.velocity);
  }, [resolveKeyGeometric, stepGlissandoBetween]);

  const handleInputUp = useCallback((id) => {
    const prev = activePointersRef.current.get(id);
    if (!prev) return;
    activePointersRef.current.delete(id);
    const stillHeld = Array.from(activePointersRef.current.values()).some((r) => r.midi === prev.midi);
    if (!stillHeld) propsRef.current.onNoteOff?.(prev.midi);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const onTouchStart = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const tc = e.changedTouches[i];
        handleInputDown(`t_${tc.identifier}`, tc.clientX, tc.clientY);
      }
    };
    const onTouchMove = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const tc = e.changedTouches[i];
        handleInputMove(`t_${tc.identifier}`, tc.clientX, tc.clientY);
      }
    };
    const onTouchEnd = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const tc = e.changedTouches[i];
        handleInputUp(`t_${tc.identifier}`);
      }
    };
    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: false });
    el.addEventListener('touchcancel', onTouchEnd, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [handleInputDown, handleInputMove, handleInputUp]);

  const handleMousePointerDown = (e) => {
    if (e.pointerType === 'touch') return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    handleInputDown(`p_${e.pointerId}`, e.clientX, e.clientY);
  };
  const handleMousePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    handleInputMove(`p_${e.pointerId}`, e.clientX, e.clientY);
  };
  const handleMousePointerUp = (e) => {
    if (e.pointerType === 'touch') return;
    handleInputUp(`p_${e.pointerId}`);
  };

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      onPointerDown={handleMousePointerDown}
      onPointerMove={handleMousePointerMove}
      onPointerUp={handleMousePointerUp}
      onPointerCancel={handleMousePointerUp}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex w-full ${heightClass} select-none rounded-xl overflow-hidden border border-black/45 shadow-inner`}
    >
      {whiteKeys.map((wk) => {
        const pressed = Boolean(pressedMidis[wk.midi]);
        return (
          <div
            key={wk.midi}
            data-piano-midi={wk.midi}
            style={
              pressed
                ? {
                    background: `linear-gradient(180deg, ${theme.accentHex}dd 0%, ${theme.accentHex} 100%)`,
                    color: '#FFFFFF',
                    transform: 'translateY(2px)'
                  }
                : undefined
            }
            className={`flex-1 h-full border-r border-zinc-300/90 last:border-r-0 flex flex-col justify-end items-center pb-2 cursor-pointer transition-transform duration-75 ${
              pressed ? 'shadow-inner' : 'bg-gradient-to-b from-[#FFFFFF] via-[#F9F9F6] to-[#EFEFEA] text-zinc-700'
            }`}
          >
            {smartArrangerOn && selectedInst === 'piano' && (
              <span className={`text-[9px] sm:text-[9.5px] font-mono font-black mb-0.5 pointer-events-none ${pressed ? 'text-white' : 'text-amber-600'}`}>
                {formatChordName(mapMidiToDiatonicDegree(wk.midi, keyOffset, playInCMode), keyOffset)}
              </span>
            )}
            {wk.pcKey && octaveCount <= 2 && (
              <span className="hidden sm:inline text-[8.5px] font-mono opacity-50 pointer-events-none">{wk.pcKey}</span>
            )}
            <span className={`text-[9.5px] sm:text-[10.5px] font-mono font-bold pointer-events-none ${wk.name === 'C' ? 'font-black' : 'opacity-80'}`}>
              {wk.name}{wk.name === 'C' ? wk.octave : ''}
            </span>
          </div>
        );
      })}

      <div className="absolute inset-x-0 top-0 h-[58%] pointer-events-none flex">
        {whiteKeys.map((wk, wIdx) => {
          const nextKey = keys.find((k) => k.midi === wk.midi + 1 && k.isBlack);
          return (
            <div key={`slot_${wIdx}`} className="flex-1 relative">
              {nextKey && (
                <div
                  data-piano-midi={nextKey.midi}
                  style={
                    pressedMidis[nextKey.midi]
                      ? {
                          background: `linear-gradient(180deg, ${theme.accentHex} 0%, #B45309 100%)`,
                          transform: 'translateY(2px)'
                        }
                      : undefined
                  }
                  className={`pointer-events-auto absolute right-[-34%] top-0 w-[68%] h-full rounded-b-[6px] border border-black z-10 flex flex-col justify-end items-center pb-1.5 cursor-pointer shadow-lg transition-transform duration-75 ${
                    pressedMidis[nextKey.midi]
                      ? 'text-white'
                      : 'bg-gradient-to-b from-[#2A2D36] via-[#17191E] to-[#0D0E12] text-zinc-400'
                  }`}
                >
                  {nextKey.pcKey && octaveCount <= 2 && (
                    <span className="hidden sm:inline text-[8px] font-mono pointer-events-none">{nextKey.pcKey}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function HaesungMusicStudio({ onBack, setIsSidebarOpen }) {
  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new WorshipAudioEngine();
  }

  const [themePref, setThemePref] = useState(() => {
    try { return localStorage.getItem(STUDIO_THEME_KEY) || 'system'; } catch (_) { return 'system'; }
  });
  const [sysDark, setSysDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onC = (e) => setSysDark(e.matches);
    mq.addEventListener?.('change', onC);
    return () => mq.removeEventListener?.('change', onC);
  }, []);
  const themeMode = themePref === 'dark' ? 'dark' : themePref === 'field' ? 'field' : (sysDark ? 'dark' : 'field');
  const th = useMemo(() => getHardwareTheme(themeMode), [themeMode]);

  useEffect(() => {
    try { localStorage.setItem(STUDIO_THEME_KEY, themePref); } catch (_) {}
  }, [themePref]);

  const [studioMode, setStudioMode] = useState('easy'); // 'easy' | 'pro' | 'pattern' | 'conti' | 'vj'
  const [activePresetId, setActivePresetId] = useState(STUDIO_PRESETS[0].id);
  const [customPresets, setCustomPresets] = useState(() => loadJsonSafe(CUSTOM_PRESETS_KEY, []));

  // 음악 & 7채널 마스터 상태
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(STUDIO_PRESETS[0].bpm);
  const [keyOffset, setKeyOffset] = useState(STUDIO_PRESETS[0].keyOffset);
  const [progression, setProgression] = useState([...STUDIO_PRESETS[0].progression]);
  const [drumGrid, setDrumGrid] = useState(() => STUDIO_PRESETS[0].drumGrid);
  const [tracks, setTracks] = useState(() => mergePresetTracks(createDefaultTracksConfig(), STUDIO_PRESETS[0].tracksOverride));
  const [masterCfg, setMasterCfg] = useState({ volume: 0.85, warmth: 0, air: 1, glue: 0.45 });
  const [isMuted, setIsMuted] = useState(false);

  // Sunday Keys 스타일 무한 지속 Tonic Drone Pad 상태
  const [droneCfg, setDroneCfg] = useState({ enabled: false, volume: 0.42, brightness: 1300, shimmer: 0.35 });

  // 멀티샘플 상태
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleProgress, setSampleProgress] = useState({ done: 0, total: 0, loadedOk: 0 });
  const [sampleSummary, setSampleSummary] = useState(() => engineRef.current.getSampleBankSummary());

  // 실시간 텔레메트리
  const [playStep, setPlayStep] = useState(-1);
  const [playBar, setPlayBar] = useState(0);
  const [liveChordOverride, setLiveChordOverride] = useState('');
  const [meterState, setMeterState] = useState({ rms: 0, rmsL: 0, rmsR: 0, lufs: -60, channels: {} });

  // PRO 상태
  const [selectedInst, setSelectedInst] = useState('piano');
  const [proControllerView, setProControllerView] = useState('auto');
  const [keyboardOctave, setKeyboardOctave] = useState(4);
  const [pressedMidis, setPressedMidis] = useState({});
  const [hitDrums, setHitDrums] = useState({});
  const [midiStatus, setMidiStatus] = useState('');
  // v7.0 프로 터치 피아노 & 스마트 어레인저 (자유 다중화음 피아노 기본 · 글리산도 · 서스테인 페달 · 풀스크린 양손 연주)
  const [smartArrangerOn, setSmartArrangerOn] = useState(false);
  const [playInCMode, setPlayInCMode] = useState(false);
  const [sustainPedalOn, setSustainPedalOn] = useState(true);
  const [momentHoldPedal, setMomentHoldPedal] = useState(false);
  const [glissandoOn, setGlissandoOn] = useState(true);
  const [autoDrumsOnPlay, setAutoDrumsOnPlay] = useState(false);
  const [drumLoopPlaying, setDrumLoopPlaying] = useState(false);
  const [drumOnlyStep, setDrumOnlyStep] = useState(-1);
  const [drumSeqSteps, setDrumSeqSteps] = useState(32); // 16 | 32칸 (2마디) 확장!
  const [acousticDrumGrid, setAcousticDrumGrid] = useState(() => WORSHIP_DRUM_GROOVES_32[0].grid);
  const [realDrumSoundOn, setRealDrumSoundOn] = useState(true);
  const [showProDrumNotation, setShowProDrumNotation] = useState(true);
  const [realDrumSampleInfo, setRealDrumSampleInfo] = useState(() => haesungRealDrums.getSampleSummary());
  const proDrumFileRef = useRef(null);
  const acousticDrumGridRef = useRef(acousticDrumGrid);
  acousticDrumGridRef.current = acousticDrumGrid;
  const drumSeqStepsRef = useRef(drumSeqSteps);
  drumSeqStepsRef.current = drumSeqSteps;
  const realDrumSoundOnRef = useRef(realDrumSoundOn);
  realDrumSoundOnRef.current = realDrumSoundOn;
  const [arpAssistOn, setArpAssistOn] = useState(false);
  const [opticalScoreOpen, setOpticalScoreOpen] = useState(false);
  const [vjEngineMode, setVjEngineMode] = useState('cinema4k');
  const [cinemaSceneId, setCinemaSceneId] = useState('sanctuary_dust');
  const [cinemaAspectMode, setCinemaAspectMode] = useState('16:9');
  const [cinemaCustomMedia, setCinemaCustomMedia] = useState(null);
  const [cinemaDimmer, setCinemaDimmer] = useState(0.28);
  const cinemaMediaInputRef = useRef(null);
  const [neonSceneId, setNeonSceneId] = useState('neon_aurora');
  const [neonCatFilter, setNeonCatFilter] = useState('전체');
  const [pianoFullscreen, setPianoFullscreen] = useState(false);
  const [pianoFsOctaves, setPianoFsOctaves] = useState(() => (typeof window !== 'undefined' && window.innerWidth >= 740 ? 3 : 2));
  const [pianoOsFs, setPianoOsFs] = useState(false);
  const pianoFsWrapRef = useRef(null);
  const [activeComboId, setActiveComboId] = useState('modern_band');
  const [activeSectionId, setActiveSectionId] = useState('chorus');
  const [guideCueOn, setGuideCueOn] = useState(false);
  // v6.0 프로 예배 메트로놈 상태
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [metronomeBeat, setMetronomeBeat] = useState(-1);
  const [metronomeCfg, setMetronomeCfg] = useState({ timeSig: '4/4', sound: 'woodblock', subdivision: 1, volume: 0.65 });

  // VJ 상태
  const [vjScene, setVjScene] = useState(STUDIO_PRESETS[0].vjScene || 'light_leak');
  const [vjPalette, setVjPalette] = useState(STUDIO_PRESETS[0].vjPalette || 'tungsten');
  const [vjReactivity, setVjReactivity] = useState(1.0);
  const [vjFlashNonce, setVjFlashNonce] = useState(0);
  const [vjAutoFlashKick, setVjAutoFlashKick] = useState(false);
  const [vjOverlayTitle, setVjOverlayTitle] = useState('HAESUNG WORSHIP');
  const [vjOverlaySub, setVjOverlaySub] = useState('여호와께 감사하라 그는 선하시며 그 인자하심이 영원함이로다');
  const [vjFullscreen, setVjFullscreen] = useState(false);
  const [followBroadcast, setFollowBroadcast] = useState(false);
  const [vjTuningOpen, setVjTuningOpen] = useState(true);
  const [vjTuning, setVjTuning] = useState({
    speed: 1.0,
    glow: 1.05,
    blur: 0,
    vignette: 0.45,
    hue: 0,
    dimmer: 1.0,
    customColors: false,
    color1: '#E8A54B',
    color2: '#B85D27',
    bgMediaType: 'none',
    bgMediaSrc: '',
    bgMediaOpacity: 0.65,
    posY: 'center',
    fontSize: 40,
    subFontSize: 18,
    subtitleBar: false,
    cleanTextOff: false,
    logoOnly: false,
    blackout: false,
    whiteFlash: false,
    kidsMode: false,
    starBurstSeed: 0
  });
  const vjLedWinRef = useRef(null);

  // WAV 내보내기 모달
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTitle, setExportTitle] = useState('주일 예배 워십 반주');
  const [exportLoops, setExportLoops] = useState(4);
  const [renderingWav, setRenderingWav] = useState(false);
  const [bgmLibrary, setBgmLibrary] = useState(() => loadJsonSafe(CUSTOM_BGM_LIBRARY_KEY, []));
  const [hanaLessons, setHanaLessons] = useState(() => loadJsonSafe(CURRICULUM_KEY, []));
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [presetSaveName, setPresetSaveName] = useState('');
  const [playingLibId, setPlayingLibId] = useState('');
  const [toast, setToast] = useState('');

  const vjStageWrapRef = useRef(null);
  const libAudioRef = useRef(null);
  const tapTimesRef = useRef([]);
  const liveStateRef = useRef({});
  const autoLoadTriedRef = useRef(false);

  useEffect(() => {
    liveStateRef.current = { bpm, keyOffset, progression, drumGrid, tracks, liveChordOverride, vjAutoFlashKick };
  }, [bpm, keyOffset, progression, drumGrid, tracks, liveChordOverride, vjAutoFlashKick]);

  useEffect(() => {
    engineRef.current?.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);
    engineRef.current?.syncMasterBus({ ...masterCfg, volume: isMuted ? 0 : masterCfg.volume });
    const dVol = isMuted ? 0 : (masterCfg.volume || 0.85) * (tracks.drums?.volume ?? 0.85);
    haesungRealDrums.setMasterVolume(dVol);
    haesungRealDrums.setReverbLevel(tracks.drums?.reverbSend ?? 0.30);
  }, [tracks, masterCfg, isMuted, bpm]);

  useEffect(() => {
    const unsub = haesungRealDrums.subscribe((info) => setRealDrumSampleInfo(info));
    haesungRealDrums.loadStudioSamples(false).then((info) => setRealDrumSampleInfo(info));
    return unsub;
  }, []);

  // 키가 바뀌면 드론 패드도 1.8초 스무스 크로스페이드로 자동 이조!
  useEffect(() => {
    if (droneCfg.enabled) {
      engineRef.current?.setDronePad({ ...droneCfg, keyOffset });
    }
  }, [keyOffset, droneCfg]);

  // 컴포넌트 언마운트 시 드론 패드 깔끔히 종료
  useEffect(() => {
    const eng = engineRef.current;
    return () => { eng?.setDronePad({ enabled: false }); };
  }, []);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  const handleLoadHdSamples = useCallback(
    async (silent = false) => {
      if (sampleLoading) return;
      setSampleLoading(true);
      try {
        const sum = await engineRef.current.loadStudioSamplePacks((p) => setSampleProgress(p));
        setSampleSummary(sum);
        if (!silent) {
          notify(sum.loadedBuffers > 0 ? `[${sum.sourceLabel}] 실제 멀티샘플 ${sum.loadedBuffers}개 로드 완료!` : '내장 물리 모델링 DSP로 동작합니다.');
        }
      } finally {
        setSampleLoading(false);
      }
    },
    [sampleLoading, notify]
  );

  const handleConnectLocalSampleFolder = async () => {
    if (typeof window === 'undefined' || typeof window.showDirectoryPicker !== 'function') {
      return notify('PC Chrome/Edge 브라우저에서 로컬 샘플 폴더 연결을 지원합니다.');
    }
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
      setSampleLoading(true);
      const res = await engineRef.current.loadFromLocalDirectoryHandle(dirHandle);
      if (res.summary) setSampleSummary(res.summary);
      notify(res.count > 0 ? `PC 폴더에서 샘플 ${res.count}개 장착 완료!` : '인식 가능한 음정/드럼 파일이 없습니다.');
    } catch (err) {
      if (err?.name !== 'AbortError') notify('폴더 연결이 취소되었습니다.');
    } finally {
      setSampleLoading(false);
    }
  };

  const ensureSamplesBooted = useCallback(() => {
    if (autoLoadTriedRef.current) return;
    autoLoadTriedRef.current = true;
    handleLoadHdSamples(true);
  }, [handleLoadHdSamples]);

  // 25ms Lookahead 정밀 시퀀서
  useEffect(() => {
    if (!isPlaying) {
      setPlayStep(-1);
      return undefined;
    }
    ensureSamplesBooted();
    const engine = engineRef.current;
    const g = engine.ensureContext();
    engine.syncMixerConfig(liveStateRef.current.tracks, isMuted ? 0 : masterCfg.volume, liveStateRef.current.bpm);

    let nextNoteTime = g.ctx.currentTime + 0.05;
    let totalStepCounter = 0;

    const timer = setInterval(() => {
      const st = liveStateRef.current;
      const stepDur = 60 / Math.max(40, st.bpm) / 4;
      while (nextNoteTime < g.ctx.currentTime + 0.11) {
        const barIdx = Math.floor(totalStepCounter / 16) % Math.max(1, st.progression.length);
        const stepInBar = totalStepCounter % 16;
        const activeDeg = st.liveChordOverride || st.progression[barIdx] || 'I';

        engine.scheduleStep({
          stepInBar,
          barIdx,
          totalBars: Math.max(1, st.progression.length),
          degree: activeDeg,
          keyOffset: st.keyOffset,
          bpm: st.bpm,
          drumGrid: st.drumGrid,
          tracksConfig: st.tracks,
          time: nextNoteTime
        });

        const delayMs = Math.max(0, (nextNoteTime - g.ctx.currentTime) * 1000);
        const kickHit = st.tracks.drums?.enabled && st.drumGrid?.kick?.[stepInBar];
        setTimeout(() => {
          setPlayStep(stepInBar);
          setPlayBar(barIdx);
          if (kickHit && liveStateRef.current.vjAutoFlashKick) setVjFlashNonce((n) => n + 1);
        }, delayMs);

        nextNoteTime += stepDur;
        totalStepCounter += 1;
      }
    }, 25);

    return () => clearInterval(timer);
  }, [isPlaying, isMuted, masterCfg.volume, ensureSamplesBooted]);

  // 독립 드럼 전용 16-Step 루프 (상단 PLAY 전체 반주와 완전 분리 — 연주시 자동드럼 ON일 때 드럼만 깔끔하게 동반)
  useEffect(() => {
    if (!drumLoopPlaying || isPlaying) {
      setDrumOnlyStep(-1);
      return undefined;
    }
    ensureSamplesBooted();
    const engine = engineRef.current;
    const g = engine.ensureContext();
    engine.syncMixerConfig(liveStateRef.current.tracks, isMuted ? 0 : masterCfg.volume, liveStateRef.current.bpm);

    let nextDrumTime = g.ctx.currentTime + 0.04;
    let stepCounter = 0;

    const timer = setInterval(() => {
      const st = liveStateRef.current;
      const stepDur = 60 / Math.max(40, st.bpm) / 4;
      const totalSteps = drumSeqStepsRef.current || 32;
      while (nextDrumTime < g.ctx.currentTime + 0.11) {
        const sIdx = stepCounter % totalSteps;
        const hitIds = [];
        if (st.tracks.drums?.enabled) {
          if (realDrumSoundOnRef.current) {
            const acGrid = acousticDrumGridRef.current;
            const rCtx = haesungRealDrums.ensure();
            const rDelay = Math.max(0, nextDrumTime - g.ctx.currentTime);
            const rWhen = rCtx ? rCtx.currentTime + rDelay : 0;
            SEQUENCER_DRUM_LANES.forEach((lane) => {
              if (acGrid?.[lane.id]?.[sIdx]) {
                const vel = sIdx % 4 === 0 ? 0.94 : sIdx % 2 === 0 ? 0.78 : 0.66;
                haesungRealDrums.hit(lane.id, { vol: vel, punch: 0.72, when: rWhen });
                hitIds.push(lane.id);
              }
            });
          } else {
            DRUM_LANES.forEach((lane) => {
              if (st.drumGrid?.[lane.id]?.[sIdx % 16]) {
                const vel = sIdx % 4 === 0 ? 0.9 : 0.72;
                engine.triggerDrum(lane.id, nextDrumTime, vel, null, true);
                hitIds.push(lane.id);
              }
            });
          }
        }
        const delayMs = Math.max(0, (nextDrumTime - g.ctx.currentTime) * 1000);
        const kickHit = st.tracks.drums?.enabled && (realDrumSoundOnRef.current ? acousticDrumGridRef.current?.kick?.[sIdx] : st.drumGrid?.kick?.[sIdx % 16]);
        setTimeout(() => {
          setDrumOnlyStep(sIdx);
          if (hitIds.length > 0) {
            setHitDrums((prev) => {
              const next = { ...prev };
              hitIds.forEach((id) => { next[id] = true; });
              return next;
            });
            setTimeout(() => {
              setHitDrums((prev) => {
                const next = { ...prev };
                hitIds.forEach((id) => { next[id] = false; });
                return next;
              });
            }, 130);
          }
          if (kickHit && liveStateRef.current.vjAutoFlashKick) setVjFlashNonce((n) => n + 1);
        }, delayMs);

        nextDrumTime += stepDur;
        stepCounter += 1;
      }
    }, 25);

    return () => clearInterval(timer);
  }, [drumLoopPlaying, isPlaying, isMuted, masterCfg.volume, ensureSamplesBooted]);

  // 20fps 마스터 스테레오 L/R + LUFS + 퍼채널 LED 피크 미터
  useEffect(() => {
    const iv = setInterval(() => {
      const d = engineRef.current?.getAnalyserData?.();
      if (d) {
        setMeterState({ rms: d.rms, rmsL: d.rmsL, rmsR: d.rmsR, lufs: d.lufs, channels: d.channelLevels || {} });
      }
    }, 50);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const onFs = () => {
      const el = document.fullscreenElement;
      setVjFullscreen(Boolean(el && el === vjStageWrapRef.current));
      setPianoOsFs(Boolean(el && el === pianoFsWrapRef.current));
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    engineRef.current?.setSustainPedal?.(sustainPedalOn || momentHoldPedal);
  }, [sustainPedalOn, momentHoldPedal]);

  // 독립 정밀 메트로놈 엔진 (재생 중이 아닐 때도 단독 연습 · 합주 클릭으로 100% 동작)
  const metroCfgRef = useRef({ bpm, metronomeCfg, isPlaying });
  metroCfgRef.current = { bpm, metronomeCfg, isPlaying };

  useEffect(() => {
    if (!metronomeOn) {
      setMetronomeBeat(-1);
      return undefined;
    }
    const engine = engineRef.current;
    const g = engine.ensureContext();
    let nextTickTime = g.ctx.currentTime + 0.04;
    let subCounter = 0;

    const iv = setInterval(() => {
      const { bpm: curBpm, metronomeCfg: mc } = metroCfgRef.current;
      const beatsPerBar = mc.timeSig === '3/4' ? 3 : mc.timeSig === '6/8' ? 6 : mc.timeSig === '2/4' ? 2 : 4;
      const subDiv = Math.max(1, Number(mc.subdivision) || 1);
      const beatSec = mc.timeSig === '6/8' ? (60 / Math.max(40, curBpm)) / 2 : 60 / Math.max(40, curBpm);
      const tickSec = beatSec / subDiv;

      while (nextTickTime < g.ctx.currentTime + 0.1) {
        const beatIdx = Math.floor(subCounter / subDiv) % beatsPerBar;
        const isSub = subCounter % subDiv !== 0;
        const isAccent = !isSub && beatIdx === 0;

        engine.playMetronomeClick({
          isAccent,
          isSubdivision: isSub,
          sound: mc.sound,
          volume: mc.volume,
          time: nextTickTime
        });

        if (!isSub) {
          const delayMs = Math.max(0, (nextTickTime - g.ctx.currentTime) * 1000);
          setTimeout(() => setMetronomeBeat(beatIdx), delayMs);
        }

        nextTickTime += tickSec;
        subCounter += 1;
      }
    }, 25);

    return () => clearInterval(iv);
  }, [metronomeOn]);

  const applyBandCombo = useCallback(
    (combo) => {
      setActiveComboId(combo.id);
      setTracks((prev) => combo.apply(prev));
      notify(`[${combo.label}] 악기 조합 즉시 전환`);
    },
    [notify]
  );

  const applyWorshipSection = useCallback(
    (sec) => {
      setActiveSectionId(sec.id);
      if (guideCueOn) engineRef.current?.speakGuideCue(sec.cueText);
      if (sec.id === 'chorus' || sec.id === 'bridge') {
        engineRef.current?.triggerDrumFill(bpm);
        setVjFlashNonce((n) => n + 1);
      }
      setTracks((prev) => ({
        ...prev,
        drums: { ...prev.drums, enabled: sec.enableDrums, volume: Math.min(0.95, 0.55 + sec.energy * 0.28) },
        bass: { ...prev.bass, enabled: sec.enableBass },
        acoustic: { ...prev.acoustic, enabled: sec.enableAcoustic },
        electric: { ...prev.electric, enabled: sec.enableElectric },
        synth: { ...prev.synth, enabled: true, cutoff: sec.padCutoff, volume: Math.min(0.85, 0.45 + sec.energy * 0.3) }
      }));
      if (droneCfg.enabled) {
        setDroneCfg((p) => ({ ...p, brightness: sec.padCutoff }));
      }
      notify(`라이브 섹션: ${sec.label} (${sec.ko})`);
    },
    [guideCueOn, bpm, droneCfg.enabled, notify]
  );

  const handleStartPreCountAndPlay = useCallback(() => {
    const engine = engineRef.current;
    const g = engine.ensureContext();
    const beatSec = 60 / Math.max(48, bpm);
    const t0 = g.ctx.currentTime + 0.05;
    if (guideCueOn) engine.speakGuideCue('하나, 둘, 셋, 넷');
    for (let i = 0; i < 4; i++) {
      engine.playMetronomeClick({
        isAccent: i === 0,
        sound: metronomeCfg.sound,
        volume: metronomeCfg.volume,
        time: t0 + i * beatSec
      });
      setTimeout(() => setMetronomeBeat(i), Math.round(i * beatSec * 1000));
    }
    setTimeout(() => {
      setIsPlaying(true);
      setMetronomeBeat(-1);
    }, Math.round(4 * beatSec * 1000));
    notify('4카운트 예비박 후 풀밴드 반주를 시작합니다.');
  }, [bpm, guideCueOn, metronomeCfg, notify]);

  // 진짜 피아노 실시간 Note-On (멀티터치 다중 화음 · 글리산도 · 서스테인 · 벨로시티)
  const noteOnLive = useCallback(
    (midi, velocity = 0.84, instOverride = null) => {
      ensureSamplesBooted();
      const targetInst = instOverride || selectedInst;
      const engine = engineRef.current;
      engine.ensureContext();
      engine.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);

      if (autoDrumsOnPlay && targetInst !== 'drums' && !isPlaying && !drumLoopPlaying) {
        setTracks((prev) => (prev.drums?.enabled ? prev : { ...prev, drums: { ...prev.drums, enabled: true } }));
        setDrumLoopPlaying(true);
      }
      if (arpAssistOn && targetInst !== 'drums' && !instOverride) {
        const stepSec = 60 / Math.max(48, bpm) / 2;
        [0, 4, 7, 12].forEach((semi, idx) => {
          if (idx > 0) {
            setTimeout(() => {
              engineRef.current?.noteOn(targetInst, midi + semi, velocity * 0.62, true);
              setTimeout(() => engineRef.current?.noteOff(targetInst, midi + semi), Math.round(stepSec * 700));
            }, Math.round(idx * stepSec * 1000));
          }
        });
      }

      if (targetInst === 'drums') {
        const laneId = DRUM_LANES[Math.abs(midi) % DRUM_LANES.length].id;
        engine.triggerDrum(laneId, null, velocity, null, true);
        setHitDrums((p) => ({ ...p, [laneId]: true }));
        setTimeout(() => setHitDrums((p) => ({ ...p, [laneId]: false })), 120);
        return;
      }

      if (smartArrangerOn && !instOverride && targetInst === 'piano') {
        const deg = mapMidiToDiatonicDegree(midi, keyOffset, playInCMode);
        engine.triggerSmartArrangerChord({
          degree: deg,
          keyOffset,
          bpm,
          tracksConfig: tracks,
          withDrumAccent: !isPlaying
        });
        if (isPlaying) {
          setLiveChordOverride(deg);
          setTimeout(() => setLiveChordOverride((cur) => (cur === deg ? '' : cur)), (60 / bpm) * 4000);
        }
        setPressedMidis((p) => ({ ...p, [midi]: true }));
        return;
      }

      const transposeShift = playInCMode && !instOverride && targetInst === 'piano' ? keyOffset : 0;
      const playMidi = (targetInst === 'bass' && midi >= 48 ? midi - 12 : midi) + transposeShift;
      engine.noteOn(targetInst, playMidi, velocity, true);
      setPressedMidis((p) => ({ ...p, [midi]: true }));
    },
    [ensureSamplesBooted, selectedInst, tracks, isMuted, masterCfg.volume, bpm, smartArrangerOn, keyOffset, playInCMode, isPlaying, autoDrumsOnPlay, drumLoopPlaying, arpAssistOn]
  );

  // 건반에서 손 뗄 때 (Note-Off)
  const noteOffLive = useCallback(
    (midi, instOverride = null) => {
      const targetInst = instOverride || selectedInst;
      const transposeShift = playInCMode && !instOverride && targetInst === 'piano' ? keyOffset : 0;
      const playMidi = (targetInst === 'bass' && midi >= 48 ? midi - 12 : midi) + transposeShift;
      if (!smartArrangerOn || targetInst !== 'piano' || instOverride) {
        engineRef.current?.noteOff(targetInst, playMidi);
      }
      setPressedMidis((p) => {
        if (!p[midi]) return p;
        const next = { ...p };
        delete next[midi];
        return next;
      });
    },
    [selectedInst, playInCMode, keyOffset, smartArrangerOn]
  );

  // 기타 지판·단발성 호환 래퍼
  const playLiveNote = useCallback(
    (midi, velocity = 0.84, instOverride = null) => {
      noteOnLive(midi, velocity, instOverride);
      setTimeout(() => noteOffLive(midi, instOverride), 360);
    },
    [noteOnLive, noteOffLive]
  );

  const playLiveDrumPad = useCallback(
    (laneId, velocity = 0.92) => {
      ensureSamplesBooted();
      if (realDrumSoundOn) {
        haesungRealDrums.loadStudioSamples(false);
        haesungRealDrums.hit(laneId, { vol: velocity, punch: 0.72 });
      } else {
        const engine = engineRef.current;
        engine.ensureContext();
        engine.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);
        engine.triggerDrum(laneId, null, velocity, null, true);
      }
      setHitDrums((p) => ({ ...p, [laneId]: true }));
      setTimeout(() => setHitDrums((p) => ({ ...p, [laneId]: false })), 130);
      if (laneId === 'kick' && vjAutoFlashKick) setVjFlashNonce((n) => n + 1);
    },
    [ensureSamplesBooted, realDrumSoundOn, tracks, isMuted, masterCfg.volume, bpm, vjAutoFlashKick]
  );

  // 크로스페이드 초크 적용 코드 퍼포먼스 패드 (연타해도 깨끗하고 풍성함!)
  const triggerOneTapChord = useCallback(
    (degree) => {
      ensureSamplesBooted();
      const engine = engineRef.current;
      engine.ensureContext();
      engine.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);
      engine.chokeChordPadVoices(0.16);
      const { bassMidi, notes } = getChordMidiNotes(degree, keyOffset, 4);

      if (tracks.piano?.enabled) {
        notes.forEach((m, i) => engine.triggerInstrumentNote('piano', m, engine.ctx.currentTime + i * 0.014, 1.35, 0.78, null, false, 'chordPad'));
      }
      if (tracks.bass?.enabled) {
        engine.triggerInstrumentNote('bass', bassMidi, null, 1.4, 0.84, null, false, 'chordPad');
      }
      if (tracks.acoustic?.enabled) {
        engine.triggerGuitarStrum('acoustic', [bassMidi + 12, ...notes.slice(0, 3)], null, 1.45, 0.76, 'down', null, false, 'chordPad');
      }
      if (tracks.electric?.enabled) {
        engine.triggerInstrumentNote('electric', notes[2] + 12, null, 1.6, 0.72, null, false, 'chordPad');
      }
      if (tracks.synth?.enabled) {
        [bassMidi + 12, notes[0], notes[2]].forEach((m) => engine.triggerInstrumentNote('synth', m, null, 1.5, 0.66, null, false, 'chordPad'));
      }
      if (isPlaying) {
        setLiveChordOverride(degree);
        setTimeout(() => setLiveChordOverride((cur) => (cur === degree ? '' : cur)), (60 / bpm) * 4000);
      }
    },
    [ensureSamplesBooted, tracks, isMuted, masterCfg.volume, bpm, keyOffset, isPlaying]
  );

  // PC 키보드 실시간 Note-On / Note-Off + Shift 순간 서스테인 페달
  const pcHeldMidisRef = useRef(new Map());
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.repeat) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Shift') {
        setMomentHoldPedal(true);
        return;
      }
      if (e.key === 'Escape' && pianoFullscreen) {
        setPianoFullscreen(false);
        return;
      }
      if (e.key === ' ') { e.preventDefault(); setIsPlaying((v) => !v); return; }
      if (studioMode !== 'pro' && !pianoFullscreen) return;
      if (!pianoFullscreen) {
        const kLow = e.key.toLowerCase();
        const hitAc = ACOUSTIC_DRUM_PIECES.find((p) => p.key.toLowerCase() === kLow || (selectedInst === 'drums' && p.altKey === kLow));
        if (hitAc) {
          playLiveDrumPad(hitAc.id, 0.94);
          return;
        }
      }
      const k = e.key.toLowerCase();
      const semi = PC_KEY_TO_SEMITONE[k];
      if (typeof semi === 'number') {
        const baseOct = pianoFullscreen && pianoFsOctaves === 3 ? Math.max(2, keyboardOctave - 1) : keyboardOctave;
        const midi = 12 * (baseOct + 1) + semi;
        pcHeldMidisRef.current.set(k, midi);
        noteOnLive(midi, 0.86);
      }
    };
    const onKeyUp = (e) => {
      if (e.key === 'Shift') {
        setMomentHoldPedal(false);
        return;
      }
      const k = e.key.toLowerCase();
      const heldMidi = pcHeldMidisRef.current.get(k);
      if (typeof heldMidi === 'number') {
        pcHeldMidisRef.current.delete(k);
        noteOffLive(heldMidi);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [studioMode, selectedInst, pianoFullscreen, pianoFsOctaves, keyboardOctave, noteOnLive, noteOffLive, playLiveDrumPad]);

  // Web MIDI (하드웨어 건반 Note-On / Note-Off / CC64 서스테인 페달 완벽 지원)
  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') return undefined;
    let accessObj = null;
    navigator.requestMIDIAccess().then((access) => {
      accessObj = access;
      const bindInputs = () => {
        const names = [];
        access.inputs.forEach((inp) => {
          names.push(inp.name || 'MIDI');
          inp.onmidimessage = (msg) => {
            const [status, data1, data2] = msg.data || [];
            const cmd = status & 0xf0;
            if (cmd === 0x90 && data2 > 0) {
              noteOnLive(data1, Math.max(0.2, data2 / 127));
            } else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) {
              noteOffLive(data1);
            } else if (cmd === 0xb0 && data1 === 64) {
              setMomentHoldPedal(data2 >= 64);
            }
          };
        });
        setMidiStatus(names[0] || '');
      };
      bindInputs();
      access.onstatechange = bindInputs;
    }).catch(() => {});
    return () => { if (accessObj) accessObj.onstatechange = null; };
  }, [noteOnLive, noteOffLive]);

  const applyPreset = (preset) => {
    setActivePresetId(preset.id);
    setBpm(preset.bpm || 74);
    setKeyOffset(preset.keyOffset ?? 0);
    setProgression([...(preset.progression || ['I', 'V', 'vi', 'IV'])]);
    setDrumGrid(preset.drumGrid || createEmptyDrumGrid());
    setTracks(mergePresetTracks(createDefaultTracksConfig(), preset.tracksOverride || preset.tracks));
    if (preset.vjScene) setVjScene(preset.vjScene);
    if (preset.vjPalette) setVjPalette(preset.vjPalette);
    setExportTitle(preset.label || '해성교회 커스텀 반주');
    notify(`[${preset.label}] 로드 완료`);
  };

  const handleSaveCustomPreset = () => {
    const clean = presetSaveName.trim();
    if (!clean) return notify('저장할 템플릿 이름을 입력해 주세요.');
    const item = {
      id: `custom_${Date.now()}`,
      label: clean,
      target: 'custom',
      desc: `${bpm} BPM · Key ${NOTE_NAMES[keyOffset]} · 프로 튜닝`,
      bpm, keyOffset, progression: [...progression], drumGrid, tracks, vjScene, vjPalette
    };
    const next = [item, ...customPresets].slice(0, 16);
    setCustomPresets(next);
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
    setActivePresetId(item.id);
    setPresetSaveName('');
    notify(`[${clean}] 템플릿 저장 완료`);
  };

  const updateTrack = (instId, patch) => {
    setTracks((prev) => ({ ...prev, [instId]: { ...prev[instId], ...patch } }));
  };

  const toggleDrumCell = (laneId, stepIdx) => {
    setDrumGrid((prev) => {
      const row = [...(prev[laneId] || Array(16).fill(false))];
      row[stepIdx] = !row[stepIdx];
      return { ...prev, [laneId]: row };
    });
  };

  const handleTapTempo = () => {
    const now = Date.now();
    const list = [...tapTimesRef.current.filter((t) => now - t < 2500), now].slice(-5);
    tapTimesRef.current = list;
    if (list.length >= 2) {
      let sum = 0;
      for (let i = 1; i < list.length; i++) sum += list[i] - list[i - 1];
      setBpm(Math.max(50, Math.min(160, Math.round(60000 / (sum / (list.length - 1))))));
    }
  };

  const estimatedRenderSec = Math.round(((60 / Math.max(40, bpm)) * 4 * progression.length * exportLoops) + 2.6);

  const handleRenderAndDispatch = async (destination) => {
    if (renderingWav) return;
    setRenderingWav(true);
    try {
      const blob = await engineRef.current.renderArrangementToWavBlob({
        progression, keyOffset, bpm, drumGrid, tracksConfig: tracks, loops: exportLoops
      });
      const titleClean = exportTitle.trim() || `해성_워십_${NOTE_NAMES[keyOffset]}_${bpm}BPM`;
      const trackId = `bgm_${Date.now()}`;

      if (destination === 'download') {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `${titleClean.replace(/[^\w가-힣\s-]/g, '')}.wav`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        notify(`44.1kHz WAV (${(blob.size / (1024 * 1024)).toFixed(1)}MB) 다운로드 완료`);
      } else {
        await saveRenderedTrackToLibrary({ id: trackId, title: titleClean, target: destination, bpm, keyLabel: NOTE_NAMES[keyOffset], blob });
        setBgmLibrary(loadJsonSafe(CUSTOM_BGM_LIBRARY_KEY, []));
        if (destination === 'worship_live' && typeof BroadcastChannel !== 'undefined') {
          try {
            const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
            bc.postMessage({ type: 'APPLY_STUDIO_BGM', trackId, title: titleClean, blob });
            setTimeout(() => bc.close(), 300);
          } catch (_) {}
          notify(`[${titleClean}] 예배 자막 스튜디오 BGM 전송 완료`);
        } else if (destination === 'invite') {
          try {
            const curInv = loadJsonSafe(INVITE_DATA_KEY, {}) || {};
            localStorage.setItem(INVITE_DATA_KEY, JSON.stringify({ ...curInv, customBgmTrackId: trackId, customBgmTitle: titleClean }));
          } catch (_) {}
          notify(`[${titleClean}] 모바일 초청장 BGM 연결 완료`);
        } else if (destination === 'curriculum') {
          try {
            const list = loadJsonSafe(CURRICULUM_KEY, []);
            if (Array.isArray(list) && selectedLessonId) {
              const updated = list.map((l) => (l.id === selectedLessonId ? { ...l, customBgmTrackId: trackId, customBgmTitle: titleClean } : l));
              localStorage.setItem(CURRICULUM_KEY, JSON.stringify(updated));
              setHanaLessons(updated);
            }
          } catch (_) {}
          notify(`[${titleClean}] 하나바이블 공과 BGM 보관함 저장 완료`);
        }
      }
    } catch (err) {
      notify(`렌더링 실패: ${err?.message || '다시 시도해 주세요.'}`);
    } finally {
      setRenderingWav(false);
    }
  };

  const handleTogglePlayLibTrack = async (item) => {
    const aEl = libAudioRef.current;
    if (!aEl) return;
    if (playingLibId === item.id) { aEl.pause(); setPlayingLibId(''); return; }
    const blob = await loadRenderedTrackBlob(item.id);
    if (!blob) return notify('오디오 데이터를 찾을 수 없습니다.');
    aEl.src = URL.createObjectURL(blob);
    aEl.play().catch(() => {});
    setPlayingLibId(item.id);
  };

  const activeBarDegree = liveChordOverride || progression[playBar % Math.max(1, progression.length)] || 'I';
  const activeChordLabel = formatChordName(activeBarDegree, keyOffset);
  const activeInstMeta = INSTRUMENT_META.find((m) => m.id === selectedInst) || INSTRUMENT_META[0];
  const activeTrackCfg = tracks[selectedInst] || tracks.piano;



  const toggleVjFullscreen = () => {
    const el = vjStageWrapRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  // 방송방(HaesungWorshipLive) 자막 실시간 자동 추종
  useEffect(() => {
    if (!followBroadcast || typeof BroadcastChannel === 'undefined') return undefined;
    const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
    bc.onmessage = (ev) => {
      const msg = ev.data || {};
      if (msg.type === 'SYNC_STATE' && msg.payload?.slide) {
        const sl = msg.payload.slide;
        setVjOverlayTitle(sl.header || msg.payload.cueTitle || 'HAESUNG WORSHIP');
        setVjOverlaySub(sl.text || sl.sub || '');
      }
    };
    return () => { try { bc.close(); } catch (_) {} };
  }, [followBroadcast]);

  // 2번 모니터 클린 LED 출력창 (별도 라우트 없이 즉시 독립 팝업 + 실시간 동기화)
  const syncLedPopup = useCallback(() => {
    const w = vjLedWinRef.current;
    if (!w || w.closed) return;
    try {
      w.postMessage({
        type: 'VJ_LED_SYNC',
        title: vjTuning.logoOnly ? 'HAESUNG WORSHIP' : (vjTuning.cleanTextOff ? '' : vjOverlayTitle),
        sub: vjTuning.logoOnly ? 'LIVE BROADCAST & WORSHIP STUDIO' : (vjTuning.cleanTextOff ? '' : vjOverlaySub),
        palette: vjPalette,
        tuning: vjTuning,
        bpm,
        chord: activeChordLabel
      }, '*');
    } catch (_) {}
  }, [vjOverlayTitle, vjOverlaySub, vjPalette, vjTuning, bpm, activeChordLabel]);

  useEffect(() => {
    syncLedPopup();
  }, [syncLedPopup]);

  const openCleanLedWindow = useCallback(() => {
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>HAESUNG LED OUTPUT</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#08080a;font-family:-apple-system,BlinkMacSystemFont,'Malgun Gothic',sans-serif;color:#fff;}
#wrap{position:relative;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;transition:filter .2s;}
#bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#241b0f,#080705);animation:breathe 9s ease-in-out infinite;}
@keyframes breathe{0%,100%{transform:scale(1);}50%{transform:scale(1.06);}}
#box{position:relative;z-index:2;max-width:88%;padding:24px 36px;border-radius:20px;}
#t{font-size:48px;font-weight:900;line-height:1.25;text-shadow:0 6px 28px rgba(0,0,0,.8);white-space:pre-line;}
#s{font-size:22px;font-weight:600;margin-top:14px;opacity:.88;text-shadow:0 3px 16px rgba(0,0,0,.85);white-space:pre-line;}
#blk{position:fixed;inset:0;background:#000;z-index:10;opacity:0;pointer-events:none;transition:opacity .2s;}
#fls{position:fixed;inset:0;background:#fff;z-index:11;opacity:0;pointer-events:none;transition:opacity .12s;}
</style></head><body><div id="wrap"><div id="bg"></div><div id="box"><div id="t">HAESUNG WORSHIP</div><div id="s"></div></div></div><div id="blk"></div><div id="fls"></div>
<script>
const PALS={tungsten:['#080705','#261b0e'],ivory_dawn:['#12100E','#30261b'],royal_cobalt:['#060A14','#14294f'],cedar_rose:['#120A0D','#331922'],sage_olive:['#080E0B','#193024'],monochrome:['#08080A','#1e2026'],kids_pastel:['#FFF7DC','#FDE68A']};
window.addEventListener('message',(e)=>{const d=e.data||{};if(d.type!=='VJ_LED_SYNC')return;
const pal=PALS[d.palette]||PALS.tungsten;const isL=d.palette==='kids_pastel'||d.tuning?.kidsMode;
document.getElementById('bg').style.background='radial-gradient(circle at 50% 30%,'+pal[1]+','+pal[0]+')';
const w=document.getElementById('wrap');w.style.color=isL?'#2D1E14':'#FFFFFF';
w.style.alignItems=d.tuning?.posY==='top'?'flex-start':d.tuning?.posY==='bottom'?'flex-end':'center';
w.style.padding=d.tuning?.posY==='center'?'0':'8vh 0';
w.style.filter='hue-rotate('+(d.tuning?.hue||0)+'deg) brightness('+(d.tuning?.dimmer||1)+') saturate('+(d.tuning?.glow||1)+')';
const bx=document.getElementById('box');bx.style.background=d.tuning?.subtitleBar?(isL?'rgba(255,255,255,.8)':'rgba(8,10,16,.62)'):'transparent';
const t=document.getElementById('t');const s=document.getElementById('s');
t.textContent=d.title||'';s.textContent=d.sub||'';
if(d.tuning?.fontSize)t.style.fontSize=d.tuning.fontSize+'px';
if(d.tuning?.subFontSize)s.style.fontSize=d.tuning.subFontSize+'px';
document.getElementById('blk').style.opacity=d.tuning?.blackout?'1':'0';
document.getElementById('fls').style.opacity=d.tuning?.whiteFlash?'0.9':'0';
});
document.body.addEventListener('dblclick',()=>{document.documentElement.requestFullscreen?.();});
</script></body></html>`;
    const popup = window.open('', 'haesung_vj_led_out', 'width=1280,height=720');
    if (!popup) return notify('팝업 차단을 해제해 주세요.');
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    vjLedWinRef.current = popup;
    setTimeout(syncLedPopup, 250);
    notify('2번 모니터 클린 LED 출력창이 열렸습니다 (더블클릭 전체화면)');
  }, [notify, syncLedPopup]);

  const handlePushCurrentVjToBroadcast = useCallback(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
        bc.postMessage({
          type: 'PASTOR_LIVE_SLIDE',
          payload: {
            slide: {
              id: `vj_push_${Date.now()}`,
              header: vjOverlayTitle || 'HAESUNG WORSHIP',
              text: vjOverlaySub || vjOverlayTitle || '',
              sub: `${bpm} BPM · Key ${NOTE_NAMES[keyOffset]}`
            },
            nextSlide: null,
            cueTitle: `뮤직·VJ 연동 · ${vjOverlayTitle || '예배'}`
          }
        });
        setTimeout(() => bc.close(), 250);
        notify('현재 VJ 자막을 예배 방송 자막(HaesungWorshipLive)으로 즉시 송출했습니다!');
      } catch (_) {}
    }
  }, [vjOverlayTitle, vjOverlaySub, bpm, keyOffset, notify]);

  const handlePushNeonVjToBroadcast = useCallback((sceneIdToSend = neonSceneId) => {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
        bc.postMessage({
          type: 'APPLY_NEON_VJ_BG',
          neonSceneId: sceneIdToSend,
          vjSpeed: vjTuning.speed || 1.0,
          vjGlow: vjTuning.glow || 1.1
        });
        setTimeout(() => bc.close(), 250);
        notify('4K 네온 워십 VJ 배경을 예배 자막 송출창에 실시간 적용했습니다!');
      } catch (_) {}
    }
  }, [neonSceneId, vjTuning.speed, vjTuning.glow, notify]);

  const handleSendOpticalScoreToWorship = useCallback((titleStr, slices) => {
    if (!slices?.length) return;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
        bc.postMessage({
          type: 'ADD_ART_CUE',
          cue: {
            id: `cue_opt_${Date.now()}`,
            type: 'image',
            title: `악보 · ${titleStr} (${slices.length}장)`,
            slides: slices
          }
        });
        setTimeout(() => bc.close(), 250);
        notify(`[${titleStr}] 고밀도 광학 분리 악보 ${slices.length}장을 예배 자막 콘솔로 전송 완료!`);
      } catch (_) {}
    }
  }, [notify]);

  const handleTriggerWorshipBuildup = useCallback(() => {
    engineRef.current?.triggerDrumFill(bpm);
    setVjFlashNonce((n) => n + 1);
    setTracks((prev) => ({
      ...prev,
      drums: { ...prev.drums, enabled: true, volume: Math.min(0.92, (prev.drums?.volume || 0.7) + 0.14) },
      synth: { ...prev.synth, enabled: true, cutoff: 3400, volume: Math.min(0.85, (prev.synth?.volume || 0.55) + 0.14) },
      electric: { ...prev.electric, enabled: true, delaySend: 0.62 }
    }));
    if (!isPlaying) setIsPlaying(true);
    notify('워십 코러스 빌드업 발동 (드럼 필인 + 패드 필터 오픈 + VJ 플래시)');
  }, [bpm, isPlaying, notify]);

  const handleActivateKidsWorship = useCallback(() => {
    const kidsPreset = STUDIO_PRESETS.find((p) => p.id === 'hana_kids');
    if (kidsPreset) {
      setActivePresetId(kidsPreset.id);
      setProgression([...kidsPreset.progression]);
      setDrumGrid(kidsPreset.drumGrid);
      setTracks(mergePresetTracks(createDefaultTracksConfig(), kidsPreset.tracksOverride));
    }
    setBpm(120);
    setKeyOffset(5); // Key F
    setVjScene('amber_bokeh');
    setVjPalette('kids_pastel');
    setVjTuning((p) => ({
      ...p,
      kidsMode: true,
      vignette: 0.08,
      speed: 1.35,
      starBurstSeed: Date.now()
    }));
    setStudioMode('vj');
    notify('유치부 예배 원터치 ON! (파스텔 햇살 VJ · 120 BPM · 별빛 폭죽 FX)');
  }, [notify]);

  return (
    <div className={`h-full w-full max-w-full flex flex-col overflow-hidden font-sans antialiased transition-colors duration-200 ${th.rootBg}`}>
      {/* 커스텀 하드웨어 정밀 슬라이더 CSS (기본 파란 브라우저 슬라이더 100% 제거!) */}
      <style>{`
        .no-sb::-webkit-scrollbar{display:none;}
        .no-sb{-ms-overflow-style:none;scrollbar-width:none;}
        .hms-slider{
          -webkit-appearance:none;appearance:none;height:3px;border-radius:999px;
          background:${th.sliderTrackHex};outline:none;cursor:pointer;
        }
        .hms-slider::-webkit-slider-thumb{
          -webkit-appearance:none;appearance:none;width:11px;height:11px;border-radius:50%;
          background:${th.accentHex};border:1.5px solid #0E0F12;cursor:pointer;
          box-shadow:0 1px 3px rgba(0,0,0,0.5);
        }
        .hms-slider::-moz-range-thumb{
          width:11px;height:11px;border-radius:50%;background:${th.accentHex};
          border:1.5px solid #0E0F12;cursor:pointer;
        }
      `}</style>
      <audio ref={libAudioRef} onEnded={() => setPlayingLibId('')} />

      {/* ===================================================================== */}
      {/* 1. 상단 능동형 마스터 트랜스포트 & 리세스드 OLED 바 */}
      {/* ===================================================================== */}
      <header className={`shrink-0 border-b pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 px-2.5 sm:px-3 ${th.headerBg}`}>
        <div className="max-w-[1560px] mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* 좌측: 네비 + 5대 탭 + 듀얼 콘셉트 스위치 */}
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {typeof setIsSidebarOpen === 'function' && (
              <button type="button" onClick={() => setIsSidebarOpen(true)} className={`md:hidden w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${th.btnNeutral}`}>
                <Menu className="w-4 h-4" />
              </button>
            )}
            {onBack && (
              <button type="button" onClick={onBack} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${th.btnNeutral}`}>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}

            <div className={`inline-flex p-0.5 rounded-lg border text-[11px] font-bold overflow-x-auto no-sb max-w-full ${th.subPanelBg}`}>
              {[
                { id: 'easy', label: 'MIX 콘솔' },
                { id: 'pro', label: 'PRO 연주' },
                { id: 'pattern', label: '패턴 랩' },
                { id: 'tuner', label: '튜닝 · 검증' },
                { id: 'conti', label: '콘티 · 악보' },
                { id: 'media_sheet', label: '미디어 · 악보연주' },
                { id: 'vj', label: 'VJ 스테이지' },
                { id: 'pro_daw', label: '프로 DAW · 악보자동연주' },
                  { id: 'real_drum_orch', label: '리얼드럼 · 메트로놈 · 오케스트라' },
                  { id: 'orchestra', label: '오케스트라 · 악보편곡' },
                { id: 'sync', label: '방송 · 유치부 연동' }
              ].map((md) => (
                <button
                  key={md.id}
                  type="button"
                  onClick={() => setStudioMode(md.id)}
                  className={`h-7 px-2.5 rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    studioMode === md.id ? th.btnActiveTab : th.btnInactiveTab
                  }`}
                >
                  {md.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setThemePref((p) => (p === 'system' ? 'dark' : p === 'dark' ? 'field' : 'system'))}
              className={`h-8 px-2.5 rounded-lg border text-[10px] font-mono font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
              title="테마 전환: AUTO(iPhone 다크모드 자동) / DARK / LIGHT"
            >
              {themeMode === 'dark' ? <Moon className="w-3.5 h-3.5 text-[#E89B3C]" /> : <Sun className="w-3.5 h-3.5 text-[#FF5500]" />}
              <span className="hidden sm:inline">{themePref === 'system' ? 'AUTO' : themePref === 'dark' ? 'DARK' : 'LIGHT'}</span>
            </button>
          </div>

          {/* 중앙: 리세스드 OLED 트랜스포트 */}
          <div className={`h-8 px-2 rounded-lg border inline-flex items-center gap-2 font-mono text-[11px] shrink-0 ${th.oledBg}`}>
            <button
              type="button"
              onClick={() => { setDrumLoopPlaying(false); setIsPlaying((v) => !v); }}
              className={`h-6 px-2.5 rounded font-black inline-flex items-center gap-1 cursor-pointer ${
                isPlaying ? 'bg-[#EF4444] text-white' : 'bg-[#22C55E] text-black'
              }`}
            >
              {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{isPlaying ? 'STOP' : 'PLAY'}</span>
            </button>

            <div className="inline-flex items-center gap-0.5">
              <button type="button" onClick={() => setBpm((b) => Math.max(50, b - 2))} className="w-4 h-5 rounded hover:bg-white/10 cursor-pointer">-</button>
              <span className="text-[#F59E0B] font-bold w-8 text-center">{bpm}</span>
              <button type="button" onClick={() => setBpm((b) => Math.min(160, b + 2))} className="w-4 h-5 rounded hover:bg-white/10 cursor-pointer">+</button>
              <button type="button" onClick={handleTapTempo} className="px-1 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[9px] text-zinc-300 cursor-pointer">TAP</button>
              <button
                type="button"
                onClick={() => setMetronomeOn((v) => !v)}
                className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer whitespace-nowrap ${
                  metronomeOn ? 'bg-rose-500 text-white' : 'bg-white/10 hover:bg-white/20 text-zinc-300'
                }`}
                title="예배 메트로놈 클릭 ON/OFF"
              >
                CLICK
              </button>
            </div>

            <select
              value={keyOffset}
              onChange={(e) => setKeyOffset(Number(e.target.value))}
              className="bg-transparent text-zinc-200 font-bold outline-none cursor-pointer"
            >
              {NOTE_NAMES.map((kn, idx) => <option key={kn} value={idx} className="bg-[#141518] text-white">KEY {kn}</option>)}
            </select>

            <span className="hidden md:inline-block px-1.5 py-0.5 rounded bg-white/10 text-amber-300 font-bold min-w-[42px] text-center">
              {activeChordLabel}
            </span>

            <div className="hidden lg:flex items-center gap-1.5 pl-1 border-l border-white/10">
              <button type="button" onClick={() => setIsMuted((m) => !m)} className="cursor-pointer">
                {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
              </button>
              <div className="w-12 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, Math.round(meterState.rms * 100))}%` }}
                  className={`h-full transition-all duration-75 ${meterState.rms > 0.85 ? 'bg-red-500' : meterState.rms > 0.55 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                />
              </div>
            </div>
          </div>

          {/* 우측: HD 멀티샘플 · 폴더 · WAV 연동 */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={sampleLoading}
              onClick={() => handleLoadHdSamples(false)}
              className={`h-8 px-2.5 rounded-lg border text-[10px] font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                sampleSummary.ready ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500' : th.btnNeutral
              }`}
            >
              {sampleLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudDownload className="w-3.5 h-3.5" />}
              <span>
                {sampleLoading ? (sampleProgress.total > 0 ? `${sampleProgress.done}/${sampleProgress.total}` : '샘플 준비') : sampleSummary.ready ? `${sampleSummary.sourceLabel} (${sampleSummary.loadedBuffers})` : 'HD 로드'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleConnectLocalSampleFolder}
              className={`hidden 2xl:inline-flex h-8 px-2.5 rounded-lg border text-[10.5px] font-bold items-center gap-1 cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
            >
              <FolderOpen className="w-3.5 h-3.5" /> 폴더
            </button>
            <button
              type="button"
              onClick={() => setOpticalScoreOpen(true)}
              className={`h-8 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
              title="고밀도 광학 오선/여백 스캔 악보 분리"
            >
              <ScanLine className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">광학 악보분리</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHanaLessons(loadJsonSafe(CURRICULUM_KEY, []));
                setBgmLibrary(loadJsonSafe(CUSTOM_BGM_LIBRARY_KEY, []));
                setExportOpen(true);
              }}
              className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${th.btnAccent}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>연동 · WAV</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. 모드 A: 프로 7채널 MIX 콘솔 (6악기 + MASTER BUS + Tonic Drone Pad) */}
      {/* ===================================================================== */}
      {studioMode === 'easy' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto xl:overflow-hidden p-3 sm:p-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] xl:pb-3.5">
          <div className="h-full max-w-[1560px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-3.5">
            {/* 좌측 8열 (데스크톱 독립 스크롤) */}
            <div className="xl:col-span-8 xl:h-full xl:overflow-y-auto overscroll-contain space-y-3 pr-0.5">
              {/* [1] 7-CHANNEL PRO MIXER CONSOLE (가로 넘침 방어: 좁은 화면 자동 수평 스냅) */}
              <section className={`p-3 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Disc className={`w-4 h-4 shrink-0 ${th.accentText} ${isPlaying ? 'animate-spin' : ''}`} />
                    <span className={`text-[11.5px] font-mono font-black tracking-wider truncate ${th.textPrimary}`}>
                      7-CHANNEL STUDIO CONSOLE (6 TRACKS + MASTER BUS)
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {TONE_MACROS.map((tm) => (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() => { setTracks((prev) => tm.apply(prev)); notify(`[${tm.label}] 마스터 톤 적용`); }}
                        className={`h-6 px-2.5 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
                      >
                        {tm.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 7채널 수평 스크롤 세이프 그리드 (절대 글자 겹침 없음!) */}
                <div className="overflow-x-auto pb-1">
                  <div className="grid grid-cols-7 gap-2 min-w-[980px]">
                    {INSTRUMENT_META.map((inst) => (
                      <VerticalChannelStrip
                        key={inst.id}
                        inst={inst}
                        track={tracks[inst.id]}
                        level={meterState.channels[inst.id] || 0}
                        sourceBadge={engineRef.current.getInstrumentSourceBadge(inst.id, tracks[inst.id]?.variant)}
                        theme={th}
                        onUpdate={(patch) => updateTrack(inst.id, patch)}
                        onOpenProEdit={() => { setSelectedInst(inst.id); setStudioMode('pro'); }}
                      />
                    ))}
                    <MasterBusStrip
                      masterCfg={masterCfg}
                      onUpdateMaster={(p) => setMasterCfg((prev) => ({ ...prev, ...p }))}
                      isMuted={isMuted}
                      onToggleMute={() => setIsMuted((m) => !m)}
                      levelL={meterState.rmsL}
                      levelR={meterState.rmsR}
                      lufs={meterState.lufs}
                      theme={th}
                    />
                  </div>
                </div>
              </section>

              {/* [2] SUNDAY KEYS 스타일 TONIC AMBIENT DRONE PAD + 1탭 코드 패드 */}
              <section className={`p-3 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
                {/* Tonic Drone Pad 컨트롤 바 */}
                <div className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2.5 ${th.subPanelBg}`}>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nextOn = !droneCfg.enabled;
                        const next = { ...droneCfg, enabled: nextOn };
                        setDroneCfg(next);
                        engineRef.current?.setDronePad({ ...next, keyOffset });
                        notify(nextOn ? `[KEY ${NOTE_NAMES[keyOffset]}] 무한 지속 Tonic 워십 패드 ON (키 변경 시 자동 크로스페이드)` : 'Tonic 워십 패드 OFF');
                      }}
                      className={`h-7 px-3 rounded-lg border text-[10.5px] font-mono font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        droneCfg.enabled ? th.btnAccent : th.btnNeutral
                      }`}
                    >
                      <Waves className="w-3.5 h-3.5" />
                      <span>TONIC DRONE PAD {droneCfg.enabled ? 'ON' : 'OFF'}</span>
                    </button>
                    <span className={`text-[10.5px] font-bold hidden sm:inline ${th.textMuted}`}>
                      기도·멘트 배경 무한 지속 패드 (KEY {NOTE_NAMES[keyOffset]} 자동 추종)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[9.5px] font-mono flex-wrap">
                    <label className="flex items-center gap-1.5 w-24">
                      <span className={th.textMuted}>VOL</span>
                      <input
                        type="range" min={10} max={90}
                        value={Math.round(droneCfg.volume * 100)}
                        onChange={(e) => setDroneCfg((p) => ({ ...p, volume: Number(e.target.value) / 100 }))}
                        className="hms-slider flex-1 min-w-0"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 w-24">
                      <span className={th.textMuted}>TONE</span>
                      <input
                        type="range" min={500} max={3200} step={50}
                        value={droneCfg.brightness}
                        onChange={(e) => setDroneCfg((p) => ({ ...p, brightness: Number(e.target.value) }))}
                        className="hms-slider flex-1 min-w-0"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 w-24">
                      <span className={th.textMuted}>SHIM</span>
                      <input
                        type="range" min={0} max={100}
                        value={Math.round(droneCfg.shimmer * 100)}
                        onChange={(e) => setDroneCfg((p) => ({ ...p, shimmer: Number(e.target.value) / 100 }))}
                        className="hms-slider flex-1 min-w-0"
                      />
                    </label>
                  </div>
                </div>

                {/* 1탭 코드 퍼포먼스 패드 */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-[11px] font-mono font-black tracking-wider ${th.textPrimary}`}>
                    CHORD PERFORMANCE PAD · 크로스페이드 1탭 합주
                  </span>
                  <div className="flex items-center gap-1 text-[10px] font-mono flex-wrap">
                    {progression.map((deg, idx) => (
                      <span
                        key={idx}
                        className={`px-2 py-0.5 rounded border font-bold ${
                          isPlaying && playBar === idx ? th.btnAccent : `${th.subPanelBg} ${th.textMuted}`
                        }`}
                      >
                        {idx + 1}: {formatChordName(deg, keyOffset)}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {Object.keys(CHORD_LIBRARY).slice(0, 8).map((deg) => {
                    const isCur = activeBarDegree === deg && (isPlaying || liveChordOverride === deg);
                    return (
                      <button
                        key={deg}
                        type="button"
                        style={{ touchAction: 'none' }}
                        onPointerDown={(e) => { e.preventDefault(); triggerOneTapChord(deg); }}
                        className={`h-13 py-2 rounded-xl border flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all select-none ${
                          isCur ? th.btnAccent : th.btnNeutral
                        }`}
                      >
                        <span className="text-[13.5px] font-mono font-black leading-none">{formatChordName(deg, keyOffset)}</span>
                        <span className="text-[8.5px] font-mono mt-1 opacity-70">{deg}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* [3] PURPOSE PRESET BANK */}
              <section className={`p-3 rounded-2xl border space-y-2 ${th.panelBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-mono font-black tracking-wider ${th.textPrimary}`}>
                    WORSHIP & STUDIO PRESET BANK
                  </span>
                  <button type="button" onClick={() => setStudioMode('pro')} className={`h-6 px-2.5 rounded-md border text-[10px] font-bold cursor-pointer ${th.btnNeutral}`}>
                    PRO 지판 · 건반 연주 →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {[...STUDIO_PRESETS, ...customPresets].map((pr) => {
                    const active = activePresetId === pr.id;
                    return (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => applyPreset(pr)}
                        style={active ? { borderColor: th.accentHex } : undefined}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 min-w-0 ${th.subPanelBg} ${active ? 'ring-1' : 'hover:opacity-90'}`}
                      >
                        <div className="flex items-center justify-between gap-1.5 min-w-0">
                          <span className={`text-[11px] font-black truncate ${active ? th.accentText : th.textPrimary}`}>{pr.label}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${th.oledBg}`}>{pr.bpm}</span>
                        </div>
                        <p className={`text-[10px] leading-snug line-clamp-1 break-keep ${th.textMuted}`}>{pr.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 우측 4열 (데스크톱 독립 스크롤) */}
            <div className="xl:col-span-4 xl:h-full xl:overflow-y-auto overscroll-contain space-y-3 pr-0.5">
              <div className={`p-2.5 rounded-2xl border space-y-2 ${th.panelBg}`}>
                <div className="flex items-center justify-between px-1">
                  <span className={`text-[10px] font-mono font-black tracking-wider ${th.textMuted}`}>STAGE VISUAL MONITOR</span>
                  <button type="button" onClick={() => setStudioMode('vj')} className={`text-[10px] font-bold cursor-pointer hover:underline ${th.accentText}`}>
                    VJ 풀스테이지 →
                  </button>
                </div>
                <div className="aspect-video w-full">
                  <MusicVJCanvas
                    engineRef={engineRef}
                    scene={vjScene}
                    paletteId={vjPalette}
                    reactivity={vjReactivity}
                    flashNonce={vjFlashNonce}
                    overlayTitle={vjOverlayTitle}
                    overlaySubtitle={vjOverlaySub}
                    activeChordLabel={activeChordLabel}
                    bpm={bpm}
                    isPlaying={isPlaying}
                    onTriggerFlash={() => setVjFlashNonce((n) => n + 1)}
                    onToggleFullscreen={() => setStudioMode('vj')}
                    vjTuning={vjTuning}
                    compact
                  />
                </div>
              </div>

              <div className={`p-3 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-mono font-black tracking-wider ${th.textPrimary}`}>CHURCH STUDIO ROUTING</span>
                  <span className={`text-[9.5px] font-mono font-bold ${th.textMuted}`}>44.1kHz WAV</span>
                </div>
                <p className={`text-[10.5px] leading-relaxed break-keep ${th.textMuted}`}>
                  실제 멀티샘플 + 마스터 버스 컴프레서를 거친 스테레오 WAV를 각 예배 모듈로 바로 전송합니다.
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('worship_live')} className={`h-9 px-3 rounded-xl border text-[11px] font-black inline-flex items-center justify-between cursor-pointer disabled:opacity-60 ${th.btnAccent}`}>
                    <span className="inline-flex items-center gap-2 truncate"><Monitor className="w-4 h-4 shrink-0" /> 예배 자막 스튜디오 BGM 전송</span>
                    <span className="font-mono text-[10px] shrink-0">{renderingWav ? 'RENDER...' : 'SEND →'}</span>
                  </button>
                  <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('invite')} className={`h-9 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center justify-between cursor-pointer disabled:opacity-60 ${th.btnNeutral}`}>
                    <span className="inline-flex items-center gap-2 truncate"><Sparkles className="w-4 h-4 shrink-0" /> 모바일 초청장 전용 BGM 연결</span>
                    <span className="font-mono text-[10px] shrink-0">LINK →</span>
                  </button>
                  <button type="button" disabled={renderingWav} onClick={() => { setHanaLessons(loadJsonSafe(CURRICULUM_KEY, [])); setExportOpen(true); }} className={`h-9 px-3 rounded-xl border text-[11px] font-bold inline-flex items-center justify-between cursor-pointer disabled:opacity-60 ${th.btnNeutral}`}>
                    <span className="inline-flex items-center gap-2 truncate"><BookOpen className="w-4 h-4 shrink-0" /> 하나바이블 공과 · WAV 저장</span>
                    <span className="font-mono text-[10px] shrink-0">OPEN →</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3. 모드 B: PRO 연주 · 6현 기타 지판 · 시퀀서 · 정밀 DSP 튜닝 */}
      {/* ===================================================================== */}
      {studioMode === 'pro' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-3.5">
          <div className="max-w-[1560px] mx-auto space-y-3">
            {/* v6.0 SMART ARRANGER & BAND COMBO DECK (피아노 1건반 풀밴드 자동반주 · 6종 조합 · 라이브 섹션 · FILL-IN) */}
            <section className={`p-3 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[11px] font-mono font-black tracking-wider ${th.textPrimary}`}>
                    SMART ARRANGER · 원클릭 악기 조합 & 라이브 섹션
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSmartArrangerOn((v) => !v);
                      notify(!smartArrangerOn ? '스마트 자동반주 ON: 피아노 건반 1개만 눌러도 밴드 전체가 화음 합주!' : '스마트 자동반주 OFF: 일반 단음 피아노 연주 모드');
                    }}
                    className={`h-6 px-2.5 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                      smartArrangerOn ? th.btnAccent : th.btnNeutral
                    }`}
                  >
                    1-FINGER 자동합주 {smartArrangerOn ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayInCMode((v) => !v)}
                    className={`h-6 px-2.5 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                      playInCMode ? 'bg-sky-500/20 border-sky-400/50 text-sky-400' : th.btnNeutral
                    }`}
                    title="흰 건반(C키)만 쳐도 현재 예배 Key로 자동 이조되어 울립니다"
                  >
                    C키 쉬움이조 {playInCMode ? `ON (→Key ${NOTE_NAMES[keyOffset]})` : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setGuideCueOn((v) => !v)}
                    className={`h-6 px-2.5 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                      guideCueOn ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400' : th.btnNeutral
                    }`}
                    title="MultiTracks 스타일 음성 가이드 큐 ('코러스, 둘, 셋, 넷')"
                  >
                    음성 큐 {guideCueOn ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.triggerDrumFill(bpm);
                      setVjFlashNonce((n) => n + 1);
                      notify('드럼 빌드업 FILL-IN → 크래시 진입!');
                    }}
                    className={`h-6 px-2.5 rounded-md border text-[10px] font-mono font-black cursor-pointer whitespace-nowrap ${th.btnAccent}`}
                  >
                    DRUM FILL-IN
                  </button>
                  <button
                    type="button"
                    onClick={handleStartPreCountAndPlay}
                    className={`h-6 px-2.5 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
                  >
                    4카운트 시작
                  </button>
                </div>
              </div>

              {/* 6종 원클릭 악기 조합 스위처 */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                {BAND_COMBO_PRESETS.map((cb) => (
                  <button
                    key={cb.id}
                    type="button"
                    onClick={() => applyBandCombo(cb)}
                    className={`px-2.5 py-2 rounded-xl border text-left cursor-pointer transition-all ${
                      activeComboId === cb.id ? th.btnAccent : th.btnNeutral
                    }`}
                    title={cb.desc}
                  >
                    <div className="text-[9.5px] font-mono font-black opacity-80">{cb.short}</div>
                    <div className="text-[11px] font-bold truncate mt-0.5">{cb.label}</div>
                  </button>
                ))}
              </div>

              {/* 6단계 라이브 섹션 스냅샷 (Sunday Keys / Playback 스타일) */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-0.5">
                {WORSHIP_SECTIONS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => applyWorshipSection(sec)}
                    className={`h-7 px-2 rounded-lg border text-[10.5px] font-mono font-bold flex items-center justify-between gap-1 cursor-pointer whitespace-nowrap ${
                      activeSectionId === sec.id ? th.btnAccent : th.subPanelBg
                    }`}
                  >
                    <span>{sec.label}</span>
                    <span className="text-[9.5px] opacity-75 font-sans">{sec.ko}</span>
                  </button>
                ))}
              </div>
            </section>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className={`lg:col-span-7 p-3 rounded-2xl border space-y-2 ${th.panelBg}`}>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={`font-mono font-black inline-flex items-center gap-1.5 ${th.textPrimary}`}>
                    <Keyboard className={`w-3.5 h-3.5 ${th.accentText}`} /> TRACK SELECT · DIRECT PLAY
                  </span>
                  <span className={`px-2 py-0.5 rounded font-mono text-[9.5px] border ${th.oledBg}`}>
                    {midiStatus ? `MIDI: ${midiStatus}` : 'KEYS A-K · DRUMS 1-8'}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {INSTRUMENT_META.map((inst) => {
                    const sel = selectedInst === inst.id;
                    const tr = tracks[inst.id];
                    const badge = engineRef.current.getInstrumentSourceBadge(inst.id, tr.variant);
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => setSelectedInst(inst.id)}
                        style={sel ? { borderColor: th.accentHex } : undefined}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-all min-w-0 ${sel ? `${th.subPanelBg} ring-1` : th.btnNeutral}`}
                      >
                        <div className="flex items-center justify-between text-[8.5px] font-mono">
                          <span className={badge === 'DSP' ? th.textMuted : 'text-emerald-500 font-bold'}>{badge}</span>
                          <span className={tr.enabled ? 'text-emerald-500 font-bold' : 'text-red-500 font-bold'}>{tr.enabled ? 'ON' : 'M'}</span>
                        </div>
                        <div className={`text-[11px] font-mono font-black mt-1 truncate ${sel ? th.accentText : th.textPrimary}`}>{inst.short}</div>
                        <div className={`text-[9.5px] font-bold truncate ${th.textMuted}`}>{inst.koShort}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`lg:col-span-5 p-3 rounded-2xl border space-y-2 ${th.panelBg}`}>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={`font-black ${th.textPrimary}`}>4-BAR PROGRESSION</span>
                  <span className={`font-black ${th.accentText}`}>NOW {activeChordLabel}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {progression.map((deg, idx) => (
                    <div key={idx} style={isPlaying && playBar === idx ? { borderColor: th.accentHex } : undefined} className={`p-1.5 rounded-xl border space-y-1 ${th.subPanelBg}`}>
                      <div className="flex justify-between text-[9px] font-mono">
                        <span className={th.textFaint}>B{idx + 1}</span>
                        <span className={`font-black ${th.accentText}`}>{formatChordName(deg, keyOffset)}</span>
                      </div>
                      <select
                        value={deg}
                        onChange={(e) => { const next = [...progression]; next[idx] = e.target.value; setProgression(next); }}
                        className={`w-full h-7 px-1 rounded-lg border text-[10.5px] font-bold outline-none ${th.inputBg}`}
                      >
                        {Object.entries(CHORD_LIBRARY).map(([k]) => <option key={k} value={k}>{k} ({formatChordName(k, keyOffset)})</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
              <div className="xl:col-span-7 space-y-3.5">
                <section className={`p-3.5 rounded-2xl border space-y-3 ${th.panelBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11.5px] font-mono font-black ${th.textPrimary}`}>
                        {activeInstMeta.short} · {activeInstMeta.label} LIVE CONTROLLER
                      </span>
                      <span
                        className={`h-5 px-2 rounded-md font-mono text-[10px] font-black inline-flex items-center transition-opacity ${
                          Object.keys(pressedMidis).length > 0
                            ? `${th.accentText} bg-amber-400/15 border border-amber-400/35 opacity-100`
                            : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        {Object.keys(pressedMidis).length > 0
                          ? Object.keys(pressedMidis).map((m) => `${NOTE_NAMES[Number(m) % 12]}${Math.floor(Number(m) / 12) - 1}`).join(' · ')
                          : '—'}
                      </span>
                      {!activeTrackCfg.enabled && (
                        <button
                          type="button"
                          onClick={() => { updateTrack(selectedInst, { enabled: true }); notify(`[${activeInstMeta.label}] 반주 음소거 해제`); }}
                          className="h-6 px-2.5 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[10px] font-black cursor-pointer"
                        >
                          반주 음소거(M) 중 · 켜기
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] font-mono">
                      <div className={`inline-flex p-0.5 rounded-md border font-bold ${th.subPanelBg}`}>
                        <button type="button" onClick={() => setProControllerView('keys')} className={`h-5 px-2 rounded cursor-pointer ${proControllerView === 'keys' || (proControllerView === 'auto' && !['acoustic', 'electric', 'bass'].includes(selectedInst)) ? th.btnAccent : th.textMuted}`}>건반</button>
                        <button type="button" onClick={() => { if (!['acoustic', 'electric', 'bass'].includes(selectedInst)) setSelectedInst('acoustic'); setProControllerView('rhythm'); }} className={`h-5 px-2 rounded cursor-pointer ${proControllerView === 'rhythm' ? th.btnAccent : th.textMuted}`}>기타 리듬·TAB</button>
                        {['acoustic', 'electric', 'bass'].includes(selectedInst) && (
                          <button type="button" onClick={() => setProControllerView('auto')} className={`h-5 px-2 rounded cursor-pointer ${proControllerView === 'auto' ? th.btnAccent : th.textMuted}`}>지판</button>
                        )}
                      </div>
                      {selectedInst !== 'drums' && (!['acoustic', 'electric', 'bass'].includes(selectedInst) || proControllerView === 'keys') && (
                        <>
                          <button type="button" onClick={() => setKeyboardOctave((o) => Math.max(2, o - 1))} className={`h-6 px-2 rounded border font-bold cursor-pointer ${th.btnNeutral}`}>OCT -</button>
                          <span className={`font-black ${th.accentText}`}>C{keyboardOctave}–B{keyboardOctave + 1}</span>
                          <button type="button" onClick={() => setKeyboardOctave((o) => Math.min(6, o + 1))} className={`h-6 px-2 rounded border font-bold cursor-pointer ${th.btnNeutral}`}>OCT +</button>
                          <button
                            type="button"
                            onClick={() => setPianoFullscreen(true)}
                            className={`h-6 px-2.5 rounded border font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${th.btnAccent}`}
                            title="태블릿·폰 가로모드 양손 3옥타브 풀스크린 피아노 열기"
                          >
                            <Maximize2 className="w-3 h-3" /> 풀스크린 건반
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {selectedInst === 'drums' ? (
                    <div className="space-y-2.5">
                      <input
                        ref={proDrumFileRef}
                        type="file"
                        accept="audio/*,.wav,.mp3,.ogg"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const cnt = await haesungRealDrums.loadCustomFiles(e.target.files);
                          e.target.value = '';
                          if (cnt > 0) notify(`실사 HD 드럼 샘플 ${cnt}개 장착 완료!`);
                        }}
                      />

                      {/* 실사 HD 음질 상태 · 5선 악보 토글 · 내 WAV 로드 · 리얼드럼 스테이지 바로가기 */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setRealDrumSoundOn((v) => !v)}
                            className={`h-6 px-2.5 rounded-md border font-mono font-black cursor-pointer ${realDrumSoundOn ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400' : th.btnNeutral}`}
                          >
                            {realDrumSoundOn
                              ? `HD 리얼 어쿠스틱 (${realDrumSampleInfo.totalLoaded}/${realDrumSampleInfo.totalPieces})`
                              : '기본 엔진'}
                          </button>
                          <button
                            type="button"
                            onClick={() => proDrumFileRef.current?.click()}
                            className={`h-6 px-2 rounded-md border font-bold cursor-pointer ${th.btnNeutral}`}
                            title="실사 WAV/MP3 드럼 샘플 직접 불러오기"
                          >
                            + 내 WAV 로드
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowProDrumNotation((v) => !v)}
                            className={`h-6 px-2 rounded-md border font-bold cursor-pointer ${showProDrumNotation ? th.btnAccent : th.btnNeutral}`}
                          >
                            5선 드럼악보 {showProDrumNotation ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStudioMode('real_drum_orch')}
                          className={`h-6 px-2.5 rounded-md border font-black cursor-pointer ${th.btnAccent}`}
                        >
                          실사 탑다운 드럼킷 크게 보기 →
                        </button>
                      </div>

                      {/* 14칸 풀 어쿠스틱 드럼 패드 (7×2: 킥·스네어·림샷·하이햇/오픈/페달·탐1/2/3·크래쉬L/R·라이드/벨·클랩) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                        {ACOUSTIC_DRUM_PIECES.map((piece) => {
                          const activeHit = Boolean(hitDrums[piece.id]);
                          const hasHd = Boolean(realDrumSampleInfo.loadedIds?.includes(piece.id));
                          return (
                            <button
                              key={piece.id}
                              type="button"
                              style={{ touchAction: 'none' }}
                              onPointerDown={(e) => { e.preventDefault(); playLiveDrumPad(piece.id, 0.94); }}
                              className={`h-20 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-all select-none relative px-1 ${activeHit ? th.btnAccent : th.btnNeutral}`}
                            >
                              <span
                                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${hasHd ? 'bg-emerald-400' : 'bg-slate-500'}`}
                                title={hasHd ? 'HD 샘플 적용' : '물리 어쿠스틱 DSP'}
                              />
                              <span className="text-[11px] font-mono font-black leading-none">{piece.label}</span>
                              <span className="text-[10px] font-bold opacity-85">{piece.ko}</span>
                              <span className="text-[8.5px] font-mono opacity-60">KEY {piece.key}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* 워십 퀵 필인 4종 바 */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[10px] font-black">
                        {[
                          { id: 'rlr_roll', l: 'RLR 16비트 탐롤' },
                          { id: 'worship_buildup', l: '워십 크레센도 빌드업' },
                          { id: 'ballad_rim_break', l: '발라드 림샷 브레이크' },
                          { id: 'crash_stop', l: '크래시 스톱!' }
                        ].map((fl) => (
                          <button
                            key={fl.id}
                            type="button"
                            onClick={() => {
                              haesungRealDrums.playQuickFill(fl.id, bpm, { punch: 0.72 }, (pid) => {
                                setHitDrums((p) => ({ ...p, [pid]: true }));
                                setTimeout(() => setHitDrums((p) => ({ ...p, [pid]: false })), 130);
                              });
                              notify(`[${fl.l}] 실행!`);
                            }}
                            className={`h-7 rounded-lg border cursor-pointer ${th.btnNeutral}`}
                          >
                            ⚡ {fl.l}
                          </button>
                        ))}
                      </div>

                      {/* 실시간 인터랙티브 5선 드럼 악보 */}
                      {showProDrumNotation && (
                        <InteractiveDrumNotationStaff
                          hitFlash={hitDrums}
                          onHitPiece={(pid) => playLiveDrumPad(pid, 0.94)}
                          compact
                        />
                      )}
                    </div>
                  ) : proControllerView === 'rhythm' ? (
                    <HaesungGuitarRhythmDeck
                      instId={selectedInst}
                      bpm={bpm}
                      isGlobalPlaying={isPlaying}
                      theme={th}
                      onPlayNote={(midi, vel, inst) => playLiveNote(midi, vel, inst)}
                      onStrumChord={(inst, midiList, dir) => {
                        ensureSamplesBooted();
                        engineRef.current.ensureContext();
                        engineRef.current.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);
                        engineRef.current.triggerGuitarStrum(inst, midiList, null, 1.8, 0.84, dir, null, true);
                      }}
                      onUserInstrumentActivity={() => {
                        if (autoDrumsOnPlay && !isPlaying && !drumLoopPlaying) {
                          setTracks((prev) => (prev.drums?.enabled ? prev : { ...prev, drums: { ...prev.drums, enabled: true } }));
                          setDrumLoopPlaying(true);
                        }
                      }}
                      onSyncProgressionToStudio={(degs) => {
                        if (Array.isArray(degs) && degs.length > 0) {
                          const padded = [...degs, 'I', 'V', 'vi', 'IV'].slice(0, 4);
                          setProgression(padded);
                          notify('기타 코드 진행이 믹서 4마디 프로그레션에 반영되었습니다!');
                        }
                      }}
                    />
                  ) : ['acoustic', 'electric', 'bass'].includes(selectedInst) && proControllerView === 'auto' ? (
                    <GuitarFretboard
                      instId={selectedInst}
                      activeDegree={activeBarDegree}
                      keyOffset={keyOffset}
                      activeChordLabel={activeChordLabel}
                      theme={th}
                      onPlayNote={(midi, vel, inst) => playLiveNote(midi, vel, inst)}
                      onStrumChord={(inst, midiList, dir) => {
                        ensureSamplesBooted();
                        engineRef.current.ensureContext();
                        engineRef.current.syncMixerConfig(tracks, isMuted ? 0 : masterCfg.volume, bpm);
                        engineRef.current.triggerGuitarStrum(inst, midiList, null, 1.8, 0.84, dir, null, true);
                      }}
                    />
                  ) : (
                    <div className="space-y-2">
                      {/* 기본 피아노 즉시 선택 · 글리산도 · 서스테인 페달 퀵 바 */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        {selectedInst === 'piano' ? (
                          <div className="flex items-center gap-1 flex-wrap">
                            {PIANO_QUICK_VOICES.map((pv) => (
                              <button
                                key={pv.id}
                                type="button"
                                onClick={() => updateTrack('piano', { variant: pv.id })}
                                className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                                  tracks.piano?.variant === pv.id ? th.btnAccent : th.btnNeutral
                                }`}
                              >
                                {pv.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => setArpAssistOn((v) => !v)} className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer ${arpAssistOn ? 'bg-purple-500/20 border-purple-400 text-purple-300' : th.btnNeutral}`}>
                              ARP {arpAssistOn ? 'ON' : 'OFF'}
                            </button>
                            <button type="button" onClick={handleTriggerWorshipBuildup} className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer ${th.btnAccent}`}>
                              빌드업
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap ml-auto">
                          <button
                            type="button"
                            onClick={() => setGlissandoOn((v) => !v)}
                            className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                              glissandoOn ? 'bg-sky-500/20 border-sky-400/50 text-sky-400' : th.btnNeutral
                            }`}
                            title="손가락을 건반 위로 밀어서 드르르릉 연주"
                          >
                            글리산도 {glissandoOn ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSustainPedalOn((v) => !v)}
                            className={`h-6 px-2 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                              sustainPedalOn ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400' : th.btnNeutral
                            }`}
                            title="피아노 댐퍼(서스테인) 페달 유지"
                          >
                            서스테인 {sustainPedalOn ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            style={{ touchAction: 'none' }}
                            onPointerDown={(e) => { e.preventDefault(); setMomentHoldPedal(true); }}
                            onPointerUp={() => setMomentHoldPedal(false)}
                            onPointerLeave={() => setMomentHoldPedal(false)}
                            onPointerCancel={() => setMomentHoldPedal(false)}
                            className={`h-6 px-2 rounded-md border text-[10px] font-mono font-black cursor-pointer select-none whitespace-nowrap ${
                              momentHoldPedal ? th.btnAccent : th.btnNeutral
                            }`}
                            title="누르는 동안만 서스테인 페달 작동 (PC: Shift)"
                          >
                            HOLD 페달
                          </button>
                        </div>
                      </div>

                      <ProTouchPianoKeyboard
                        startOctave={keyboardOctave}
                        octaveCount={2}
                        selectedInst={selectedInst}
                        pressedMidis={pressedMidis}
                        smartArrangerOn={smartArrangerOn}
                        playInCMode={playInCMode}
                        keyOffset={keyOffset}
                        glissandoOn={glissandoOn}
                        heightClass="h-44 sm:h-48"
                        theme={th}
                        onNoteOn={(m, vel) => noteOnLive(m, vel)}
                        onNoteOff={(m) => noteOffLive(m)}
                      />
                    </div>
                  )}
                </section>

                {/* 16 / 32-STEP FULL ACOUSTIC DRUM SEQUENCER (12트랙 · 1~2마디 칸 확장!) */}
                <section className={`p-3.5 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-mono font-black inline-flex items-center gap-1.5 ${th.textPrimary}`}>
                        <Radio className={`w-3.5 h-3.5 ${th.accentText}`} /> {drumSeqSteps}-STEP FULL DRUM SEQUENCER
                      </span>
                      <div className={`inline-flex p-0.5 rounded-md border text-[9.5px] font-mono font-black ${th.subPanelBg}`}>
                        {[16, 32].map((stCnt) => (
                          <button
                            key={stCnt}
                            type="button"
                            onClick={() => setDrumSeqSteps(stCnt)}
                            className={`h-5 px-2 rounded cursor-pointer ${drumSeqSteps === stCnt ? th.btnAccent : th.textMuted}`}
                          >
                            {stCnt}칸
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          if (drumLoopPlaying) {
                            setDrumLoopPlaying(false);
                          } else {
                            setTracks((prev) => (prev.drums?.enabled ? prev : { ...prev, drums: { ...prev.drums, enabled: true } }));
                            setDrumLoopPlaying(true);
                          }
                        }}
                        className={`h-6 px-2.5 rounded border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                          drumLoopPlaying && !isPlaying ? 'bg-[#EF4444] border-[#DC2626] text-white' : th.btnNeutral
                        }`}
                        title="상단 PLAY 전체 반주 없이 12트랙 리얼 어쿠스틱 드럼만 단독 재생/정지"
                      >
                        {drumLoopPlaying && !isPlaying ? '■ 드럼 정지' : '▶ 리얼드럼 재생'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoDrumsOnPlay((v) => {
                            if (v) setDrumLoopPlaying(false);
                            return !v;
                          });
                        }}
                        className={`h-6 px-2 rounded border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                          autoDrumsOnPlay ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400' : th.btnNeutral
                        }`}
                      >
                        연주시 드럼만 {autoDrumsOnPlay ? 'ON' : 'OFF'}
                      </button>
                      <button type="button" onClick={handleTriggerWorshipBuildup} className={`h-6 px-2 rounded border text-[10px] font-black cursor-pointer whitespace-nowrap ${th.btnNeutral}`}>
                        빌드업
                      </button>
                      <button type="button" onClick={() => updateTrack('drums', { enabled: !tracks.drums.enabled })} className={`h-6 px-2.5 rounded border text-[10px] font-mono font-black cursor-pointer ${tracks.drums.enabled ? th.btnAccent : th.btnNeutral}`}>
                        DRUMS {tracks.drums.enabled ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDrumGrid(createEmptyDrumGrid());
                          setAcousticDrumGrid(createEmptyAcousticGrid(32));
                        }}
                        className={`h-6 px-2 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}
                      >
                        <RotateCcw className="w-3 h-3" /> CLEAR
                      </button>
                    </div>
                  </div>

                  {/* 6종 32칸 풀 워십 드럼 그루브 프리셋 (기본 16스텝 믹서 drumGrid도 자동 동기화!) */}
                  <div className="flex items-center gap-1 overflow-x-auto no-sb">
                    {WORSHIP_DRUM_GROOVES_32.map((gr) => (
                      <button
                        key={gr.id}
                        type="button"
                        onClick={() => {
                          setAcousticDrumGrid(gr.grid);
                          const base = createEmptyDrumGrid();
                          const copy16 = (srcArr) => Array.from({ length: 16 }, (_, i) => Boolean(srcArr?.[i]));
                          if (base.kick) base.kick = copy16(gr.grid.kick);
                          if (base.snare) base.snare = copy16(gr.grid.snare);
                          const hhKey = base.hihat ? 'hihat' : base.hhc ? 'hhc' : Object.keys(base)[2];
                          if (hhKey) base[hhKey] = copy16(gr.grid.hhc?.some(Boolean) ? gr.grid.hhc : gr.grid.ride);
                          if (base.hho) base.hho = copy16(gr.grid.hho);
                          if (base.clap) base.clap = copy16(gr.grid.clap?.some(Boolean) ? gr.grid.clap : gr.grid.rim);
                          if (base.crash) base.crash = copy16(gr.grid.crashL);
                          setDrumGrid(base);
                          setBpm(gr.bpm);
                          notify(`[${gr.label}] 12트랙 × 32칸 그루브 적용 (${gr.bpm} BPM)`);
                        }}
                        className={`h-6 px-2 rounded-md border text-[9.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${th.btnNeutral}`}
                      >
                        {gr.label} ({gr.bpm})
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto">
                    <div style={{ minWidth: drumSeqSteps === 32 ? '820px' : '540px' }} className="space-y-1">
                      {SEQUENCER_DRUM_LANES.map((lane) => (
                        <div key={lane.id} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            style={{ touchAction: 'none' }}
                            onPointerDown={(e) => { e.preventDefault(); playLiveDrumPad(lane.id); }}
                            className={`w-20 h-6 px-1.5 rounded border text-[9.5px] font-mono font-bold text-left truncate shrink-0 cursor-pointer select-none ${th.btnNeutral}`}
                            title={`${lane.label} (${lane.ko})`}
                          >
                            {lane.ko}
                          </button>
                          <div className="flex-1 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${drumSeqSteps}, minmax(0, 1fr))` }}>
                            {Array.from({ length: drumSeqSteps }).map((_, sIdx) => {
                              const on = Boolean(acousticDrumGrid[lane.id]?.[sIdx]);
                              const isCur = (isPlaying && playStep === sIdx % 16) || (drumLoopPlaying && !isPlaying && drumOnlyStep === sIdx);
                              return (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => {
                                    setAcousticDrumGrid((prev) => {
                                      const row = [...(prev[lane.id] || Array(32).fill(false))];
                                      row[sIdx] = !row[sIdx];
                                      return { ...prev, [lane.id]: row };
                                    });
                                    if (sIdx < 16) {
                                      const legacyMap = { kick: 'kick', snare: 'snare', hhc: 'hhc', hho: 'hho', clap: 'clap', tomH: 'tomH', tomF: 'tomL', crashL: 'crash' };
                                      const legId = legacyMap[lane.id];
                                      if (legId && drumGrid[legId]) toggleDrumCell(legId, sIdx);
                                    }
                                  }}
                                  style={on ? { backgroundColor: lane.color, borderColor: lane.color } : undefined}
                                  className={`h-6 rounded-[4px] cursor-pointer transition-all border ${isCur ? 'ring-2 ring-emerald-400 z-10' : ''} ${
                                    !on ? (sIdx % 16 === 0 ? `${th.btnNeutral} opacity-100` : sIdx % 4 === 0 ? `${th.btnNeutral} opacity-85` : `${th.subPanelBg} opacity-70`) : ''
                                  }`}
                                />
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              {/* 우측 5열: 정밀 DSP 튜닝 랙 (커스텀 .hms-slider 통일) */}
              <div className="xl:col-span-5">
                <section className={`p-3.5 rounded-2xl border space-y-3 text-[11px] ${th.panelBg}`}>
                  <div className={`flex items-center justify-between gap-2 pb-2 border-b ${th.border}`}>
                    <span className={`font-mono font-black inline-flex items-center gap-1.5 ${th.textPrimary}`}>
                      <Sliders className={`w-4 h-4 ${th.accentText}`} /> {activeInstMeta.short} DSP CHANNEL STRIP
                    </span>
                    <button type="button" onClick={() => updateTrack(selectedInst, createDefaultTracksConfig()[selectedInst])} className={`text-[10px] font-bold hover:underline cursor-pointer ${th.textMuted}`}>
                      RESET
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className={`text-[9.5px] font-mono font-bold ${th.textMuted}`}>MODEL / SAMPLE</span>
                      <select value={activeTrackCfg.variant} onChange={(e) => updateTrack(selectedInst, { variant: e.target.value })} className={`w-full h-8 px-2 rounded-lg border font-bold outline-none ${th.inputBg}`}>
                        {activeInstMeta.variants.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className={`text-[9.5px] font-mono font-bold ${th.textMuted}`}>AUTO PATTERN</span>
                      <select value={activeTrackCfg.pattern} onChange={(e) => updateTrack(selectedInst, { pattern: e.target.value })} className={`w-full h-8 px-2 rounded-lg border font-bold outline-none ${th.inputBg}`}>
                        {(PATTERN_OPTIONS[selectedInst] || []).map((pt) => <option key={pt.id} value={pt.id}>{pt.label}</option>)}
                      </select>
                    </label>
                  </div>

                  <div className={`p-2.5 rounded-xl border space-y-2 ${th.subPanelBg}`}>
                    <div className={`text-[9.5px] font-mono font-black tracking-wider ${th.accentText}`}>ADSR ENVELOPE</div>
                    <div className="grid grid-cols-2 gap-2.5 text-[10px]">
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Attack</span><span className="font-mono font-bold">{Math.round((activeTrackCfg.attack || 0.01) * 1000)}ms</span></span><input type="range" min={2} max={1000} value={Math.round((activeTrackCfg.attack || 0.01) * 1000)} onChange={(e) => updateTrack(selectedInst, { attack: Number(e.target.value) / 1000 })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Decay</span><span className="font-mono font-bold">{Math.round((activeTrackCfg.decay || 0.3) * 1000)}ms</span></span><input type="range" min={50} max={1500} value={Math.round((activeTrackCfg.decay || 0.3) * 1000)} onChange={(e) => updateTrack(selectedInst, { decay: Number(e.target.value) / 1000 })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Sustain</span><span className="font-mono font-bold">{Math.round((activeTrackCfg.sustain ?? 0.5) * 100)}%</span></span><input type="range" min={5} max={100} value={Math.round((activeTrackCfg.sustain ?? 0.5) * 100)} onChange={(e) => updateTrack(selectedInst, { sustain: Number(e.target.value) / 100 })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Release</span><span className="font-mono font-bold">{(activeTrackCfg.release ?? 1.0).toFixed(2)}s</span></span><input type="range" min={10} max={260} value={Math.round((activeTrackCfg.release ?? 1.0) * 100)} onChange={(e) => updateTrack(selectedInst, { release: Number(e.target.value) / 100 })} className="hms-slider w-full" /></label>
                    </div>
                  </div>

                  <div className={`p-2.5 rounded-xl border space-y-2 text-[10px] ${th.subPanelBg}`}>
                    <div className={`text-[9.5px] font-mono font-black tracking-wider ${th.accentText}`}>FILTER · TUBE DRIVE · BUS SEND</div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Cutoff</span><span className="font-mono font-bold">{activeTrackCfg.cutoff}Hz</span></span><input type="range" min={300} max={12000} step={50} value={activeTrackCfg.cutoff} onChange={(e) => updateTrack(selectedInst, { cutoff: Number(e.target.value) })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Tube Drive</span><span className="font-mono font-bold">{activeTrackCfg.drive || 0}%</span></span><input type="range" min={0} max={80} value={activeTrackCfg.drive || 0} onChange={(e) => updateTrack(selectedInst, { drive: Number(e.target.value) })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Hall Reverb</span><span className="font-mono font-bold">{Math.round((activeTrackCfg.reverbSend ?? 0.25) * 100)}%</span></span><input type="range" min={0} max={100} value={Math.round((activeTrackCfg.reverbSend ?? 0.25) * 100)} onChange={(e) => updateTrack(selectedInst, { reverbSend: Number(e.target.value) / 100 })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>Dotted-8 Delay</span><span className="font-mono font-bold">{Math.round((activeTrackCfg.delaySend ?? 0) * 100)}%</span></span><input type="range" min={0} max={100} value={Math.round((activeTrackCfg.delaySend ?? 0) * 100)} onChange={(e) => updateTrack(selectedInst, { delaySend: Number(e.target.value) / 100 })} className="hms-slider w-full" /></label>
                    </div>
                  </div>

                  <div className={`p-2.5 rounded-xl border space-y-2 text-[10px] ${th.subPanelBg}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[9.5px] font-mono font-black tracking-wider ${th.accentText}`}>3-BAND EQ & STEREO PAN</span>
                      <span className={`font-mono ${th.textMuted}`}>{activeTrackCfg.pan === 0 ? 'CENTER' : activeTrackCfg.pan < 0 ? `L ${Math.abs(Math.round(activeTrackCfg.pan * 100))}` : `R ${Math.round(activeTrackCfg.pan * 100)}`}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>LOW</span><span className="font-mono font-bold">{activeTrackCfg.eqLow || 0}dB</span></span><input type="range" min={-12} max={12} value={activeTrackCfg.eqLow || 0} onChange={(e) => updateTrack(selectedInst, { eqLow: Number(e.target.value) })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>MID</span><span className="font-mono font-bold">{activeTrackCfg.eqMid || 0}dB</span></span><input type="range" min={-12} max={12} value={activeTrackCfg.eqMid || 0} onChange={(e) => updateTrack(selectedInst, { eqMid: Number(e.target.value) })} className="hms-slider w-full" /></label>
                      <label className="space-y-1"><span className="flex justify-between"><span className={th.textMuted}>HIGH</span><span className="font-mono font-bold">{activeTrackCfg.eqHigh || 0}dB</span></span><input type="range" min={-12} max={12} value={activeTrackCfg.eqHigh || 0} onChange={(e) => updateTrack(selectedInst, { eqHigh: Number(e.target.value) })} className="hms-slider w-full" /></label>
                    </div>
                    <input type="range" min={-100} max={100} value={Math.round((activeTrackCfg.pan || 0) * 100)} onChange={(e) => updateTrack(selectedInst, { pan: Number(e.target.value) / 100 })} className="hms-slider w-full" />
                  </div>

                  <div className={`pt-2 border-t flex items-center gap-1.5 ${th.border}`}>
                    <input type="text" value={presetSaveName} onChange={(e) => setPresetSaveName(e.target.value)} placeholder="새 템플릿 이름" className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg border outline-none ${th.inputBg}`} />
                    <button type="button" onClick={handleSaveCustomPreset} className={`h-8 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap ${th.btnAccent}`}>
                      <Save className="w-3.5 h-3.5" /> 저장
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3-B. 모드 D: 0-크래시 알고리즘 패턴 랩 (Star · Number · Tree) */}
      {/* ===================================================================== */}
      {studioMode === 'pattern' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-3.5">
          <AlgorithmicPatternLab
            engineRef={engineRef}
            bpm={bpm}
            keyOffset={keyOffset}
            activeDegree={activeBarDegree}
            theme={th}
            onApplyDrumPattern={(nextGrid) => {
              setDrumGrid(nextGrid);
              updateTrack('drums', { enabled: true });
            }}
            notify={notify}
          />
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3-C. 모드 E: 콘티 · 송폼 분석 & A4 악보 오선 단 분리 스튜디오 */}
      {/* ===================================================================== */}
      {studioMode === 'tuner' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <WorshipTunerAndPracticeRack
            engineRef={engineRef}
            bpm={bpm}
            setBpm={setBpm}
            keyOffset={keyOffset}
            setKeyOffset={setKeyOffset}
            activeDegree={activeBarDegree}
            activeChordLabel={activeChordLabel}
            metronomeOn={metronomeOn}
            onToggleMetronome={() => setMetronomeOn((v) => !v)}
            metronomeCfg={metronomeCfg}
            onChangeMetronomeCfg={(patch) => setMetronomeCfg((prev) => ({ ...prev, ...patch }))}
            metronomeBeat={metronomeBeat}
            onStartPreCountAndPlay={handleStartPreCountAndPlay}
            theme={th}
            notify={notify}
          />
        </main>
      )}

      {studioMode === 'conti' && (
        <main className="flex-1 min-h-0 overflow-hidden p-3 sm:p-3.5">
          <WorshipContiAnalyzer
            theme={th}
            onApplySectionToMixer={({ bpm: nextBpm, teamKey, section }) => {
              const kIdx = NOTE_NAMES.indexOf(String(teamKey || 'C').replace('m', ''));
              if (nextBpm) setBpm(nextBpm);
              if (kIdx >= 0) setKeyOffset(kIdx);
              const dyn = section?.dynamics || 3;
              setTracks((prev) => ({
                ...prev,
                piano: { ...prev.piano, enabled: true, volume: dyn <= 2 ? 0.84 : 0.78, variant: dyn <= 2 ? 'felt' : 'grand', pattern: dyn <= 2 ? 'arp' : 'pulse' },
                drums: { ...prev.drums, enabled: dyn >= 3, volume: dyn >= 4 ? 0.84 : 0.62, variant: dyn >= 4 ? 'worship' : 'lofi' },
                bass: { ...prev.bass, enabled: dyn >= 2, volume: dyn >= 4 ? 0.82 : 0.66, pattern: dyn >= 4 ? 'pulse' : 'whole' },
                acoustic: { ...prev.acoustic, enabled: dyn >= 2, volume: dyn >= 4 ? 0.7 : 0.56, pattern: dyn >= 3 ? 'strum' : 'arp' },
                electric: { ...prev.electric, enabled: dyn >= 3, volume: dyn >= 4 ? 0.74 : 0.54, variant: dyn >= 4 ? 'crunch' : 'swell', delaySend: 0.6 },
                synth: { ...prev.synth, enabled: true, volume: dyn <= 2 ? 0.64 : 0.56, variant: dyn >= 4 ? 'shimmer' : 'pad' }
              }));
              setStudioMode('easy');
              setIsPlaying(true);
              notify(`[${section?.code}] 강약 ${dyn}/5 (${nextBpm} BPM · Key ${teamKey})으로 믹서 연동 & 재생!`);
            }}
            notify={notify}
          />
        </main>
      )}

      {/* ===================================================================== */}
      {/* 3-D. 모드 F: 유튜브 · 로컬 음원 DSP 데크 · 악보 704샘플 밴드 연주 */}
      {/* ===================================================================== */}
      {studioMode === 'media_sheet' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <MusicMediaSheetDeck
            engineRef={engineRef}
            onStopGlobalPlay={() => setIsPlaying(false)}
            bpm={bpm}
            setBpm={setBpm}
            keyOffset={keyOffset}
            setKeyOffset={setKeyOffset}
            tracks={tracks}
            drumGrid={drumGrid}
            onApplyProgressionToMixer={({ progression: nextProg, bpm: nextBpm, keyOffset: nextKey, title }) => {
              if (Array.isArray(nextProg) && nextProg.length >= 4) setProgression(nextProg.slice(0, 4));
              if (nextBpm) setBpm(nextBpm);
              if (typeof nextKey === 'number') setKeyOffset(nextKey);
              if (title) setExportTitle(title);
              setStudioMode('easy');
              setIsPlaying(true);
              notify(`[${title || '악보'}] 코드 진행(${nextBpm} BPM · Key ${NOTE_NAMES[nextKey]})을 MIX 콘솔에 반영하고 재생합니다!`);
            }}
            onSendYoutubeToVj={(url) => {
              setVjTuning((p) => ({ ...p, bgMediaType: 'youtube', bgMediaSrc: url }));
              setStudioMode('vj');
              notify('유튜브 영상을 VJ 스테이지 배경 레이어에 합성했습니다!');
            }}
            onPushToBroadcast={(item) => {
              if (typeof BroadcastChannel !== 'undefined') {
                try {
                  const bc = new BroadcastChannel(WORSHIP_LIVE_BC);
                  bc.postMessage({
                    type: 'UPSERT_SERMON_DECK',
                    cue: {
                      id: `cue_music_yt_${Date.now()}`,
                      type: 'video',
                      title: `영상 · ${item.title || '유튜브 찬양'}`,
                      slides: [{ id: `s_yt_${Date.now()}`, header: item.title || '유튜브 찬양', text: '', sub: '', videoType: 'youtube', videoUrl: item.url }]
                    }
                  });
                  setTimeout(() => bc.close(), 250);
                  notify(`[${item.title}] 예배 자막 콘솔 영상 큐로 전송 완료!`);
                } catch (_) {}
              }
            }}
            theme={th}
            notify={notify}
          />
        </main>
      )}

      {/* ===================================================================== */}
      {/* 4. 모드 C: 시네마틱 VJ 스테이지 (원본 8씬 + 능동형 8대 튜닝 + 배경합성 + FX) */}
      {/* ===================================================================== */}
      {studioMode === 'vj' && (
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden p-3 gap-2.5">
          <div ref={vjStageWrapRef} className="flex-1 min-h-0 w-full relative rounded-2xl overflow-hidden border border-white/10">
            {vjEngineMode === 'cinema4k' ? (
              <HaesungCinemaWorshipVjEngine
                sceneId={cinemaSceneId}
                engineRef={engineRef}
                reactivity={vjReactivity}
                flashNonce={vjFlashNonce}
                overlayTitle={vjOverlayTitle}
                overlaySubtitle={vjOverlaySub}
                activeChordLabel={activeChordLabel}
                bpm={bpm}
                aspectMode={cinemaAspectMode}
                customMedia={cinemaCustomMedia}
                dimmer={cinemaDimmer}
              />
            ) : vjEngineMode === 'neon4k' ? (
              <HaesungNeonVjCanvas
                sceneId={neonSceneId}
                animate={true}
                reactivity={vjReactivity}
                flashNonce={vjFlashNonce}
                engineRef={engineRef}
                overlayTitle={vjOverlayTitle}
                overlaySubtitle={vjOverlaySub}
                activeChordLabel={activeChordLabel}
                bpm={bpm}
                vjTuning={vjTuning}
                quality="4k"
              />
            ) : (
              <MusicVJCanvas
                engineRef={engineRef}
                scene={vjScene}
                paletteId={vjPalette}
                reactivity={vjReactivity}
                flashNonce={vjFlashNonce}
                overlayTitle={vjOverlayTitle}
                overlaySubtitle={vjOverlaySub}
                activeChordLabel={activeChordLabel}
                bpm={bpm}
                isPlaying={isPlaying}
                isFullscreen={vjFullscreen}
                onToggleFullscreen={toggleVjFullscreen}
                onTriggerFlash={() => setVjFlashNonce((n) => n + 1)}
                onChangeScene={setVjScene}
                onChangePalette={setVjPalette}
                vjTuning={vjTuning}
              />
            )}
            <div className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1.5">
              <div className="inline-flex p-0.5 rounded-lg bg-black/70 border border-white/15 text-[10px] font-black backdrop-blur-md">
                <button type="button" onClick={() => setVjEngineMode('cinema4k')} className={`px-2 py-1 rounded cursor-pointer ${vjEngineMode === 'cinema4k' ? 'bg-amber-400 text-black' : 'text-slate-300'}`}>예배 4K 모션 (8)</button>
                <button type="button" onClick={() => setVjEngineMode('neon4k')} className={`px-2 py-1 rounded cursor-pointer ${vjEngineMode === 'neon4k' ? 'bg-amber-400 text-black' : 'text-slate-300'}`}>네온 4K (16)</button>
                <button type="button" onClick={() => setVjEngineMode('classic')} className={`px-2 py-1 rounded cursor-pointer ${vjEngineMode === 'classic' ? 'bg-amber-400 text-black' : 'text-slate-300'}`}>시네마틱 (8)</button>
              </div>
              <button
                type="button"
                onClick={() => handlePushNeonVjToBroadcast(neonSceneId)}
                className="h-7 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black text-[10.5px] font-black cursor-pointer shadow-lg"
              >
                예배자막 배경 송출
              </button>
              <button
                type="button"
                onClick={toggleVjFullscreen}
                className="h-7 px-2 rounded-lg bg-black/75 border border-white/20 text-white text-[10.5px] font-bold cursor-pointer"
              >
                {vjFullscreen ? '축소' : '전체화면'}
              </button>
            </div>
          </div>

          {vjEngineMode === 'cinema4k' && (
            <div className={`shrink-0 p-2.5 rounded-xl border space-y-2 ${th.panelBg}`}>
              <input
                ref={cinemaMediaInputRef}
                type="file"
                accept="video/mp4,video/webm,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  const url = URL.createObjectURL(f);
                  const type = f.type.startsWith('video/') ? 'video' : 'image';
                  setCinemaCustomMedia({ type, url, name: f.name });
                  notify(`4K 커스텀 ${type === 'video' ? '루프 영상' : '사진(시네마 모션)'} 적용됨!`);
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-black text-amber-300">4K 예배 모션 배경 (AI 느낌 0%)</span>
                  <button
                    type="button"
                    onClick={() => setCinemaAspectMode((m) => (m === '16:9' ? 'fill' : '16:9'))}
                    className={`h-6 px-2 rounded-md border font-mono font-bold cursor-pointer ${th.btnNeutral}`}
                  >
                    화면비: {cinemaAspectMode === '16:9' ? '16:9 방송표준' : '전체 채움'}
                  </button>
                  <button
                    type="button"
                    onClick={() => cinemaMediaInputRef.current?.click()}
                    className="h-6 px-2.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-black cursor-pointer"
                  >
                    + 내 4K 영상/사진 올리기
                  </button>
                  {cinemaCustomMedia && (
                    <button
                      type="button"
                      onClick={() => setCinemaCustomMedia(null)}
                      className="h-6 px-2 rounded-md bg-rose-500/20 text-rose-300 font-bold cursor-pointer"
                    >
                      커스텀 해제
                    </button>
                  )}
                </div>
                <label className="flex items-center gap-1.5 font-mono text-[10px]">
                  <span className={th.textMuted}>자막 대비(어둡기)</span>
                  <input type="range" min={0} max={0.65} step={0.05} value={cinemaDimmer} onChange={(e) => setCinemaDimmer(Number(e.target.value))} className="w-20 accent-amber-400" />
                </label>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-sb pb-0.5">
                {CINEMA_WORSHIP_SCENES.map((sc) => {
                  const active = !cinemaCustomMedia && cinemaSceneId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setCinemaCustomMedia(null);
                        setCinemaSceneId(sc.id);
                      }}
                      className={`w-[126px] shrink-0 rounded-lg overflow-hidden border text-left cursor-pointer transition-all ${
                        active ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/10 hover:border-white/35'
                      }`}
                    >
                      <div className="aspect-video relative" style={{ background: sc.preview }}>
                        <span className="absolute top-1 left-1 px-1 rounded bg-black/60 text-[8px] font-bold text-white/85">{sc.cat}</span>
                        <span className="absolute top-1 right-1 px-1 rounded bg-black/70 text-[8px] font-mono font-black text-amber-300">4K 60fps</span>
                      </div>
                      <div className="px-1.5 py-1 bg-[#0C0E14] text-[9.5px] font-bold text-slate-200 truncate">{sc.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {vjEngineMode === 'neon4k' && (
            <div className={`shrink-0 p-2 rounded-xl border space-y-1.5 ${th.panelBg}`}>
              <div className="flex items-center gap-1 overflow-x-auto no-sb text-[10px] font-black">
                {['전체', '네온', '주일', '찬양', '설교', '묵상', '블라썸'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNeonCatFilter(cat)}
                    className={`h-6 px-2.5 rounded-md cursor-pointer shrink-0 ${neonCatFilter === cat ? th.btnAccent : th.btnNeutral}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-sb pb-0.5">
                {NEON_WORSHIP_SCENES.filter((s) => neonCatFilter === '전체' || s.cat === neonCatFilter).map((sc) => {
                  const thumb = getNeonVjThumbUrl(sc.id);
                  const active = neonSceneId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => {
                        setNeonSceneId(sc.id);
                        handlePushNeonVjToBroadcast(sc.id);
                      }}
                      className={`w-[116px] shrink-0 rounded-lg overflow-hidden border text-left cursor-pointer transition-all ${
                        active ? 'border-amber-400 ring-2 ring-amber-400/50' : 'border-white/10 hover:border-white/35'
                      }`}
                    >
                      <div className="aspect-video bg-black relative">
                        {thumb && <img src={thumb} alt={sc.label} className="w-full h-full object-cover" />}
                        <span className="absolute top-1 right-1 px-1 rounded bg-black/75 text-[8px] font-mono font-black text-amber-300">4K</span>
                      </div>
                      <div className="px-1.5 py-1 bg-[#0C0E14] text-[9.5px] font-bold text-slate-200 truncate">{sc.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`shrink-0 p-3 rounded-2xl border space-y-2.5 ${th.panelBg}`}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
              <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <input type="text" value={vjOverlayTitle} onChange={(e) => setVjOverlayTitle(e.target.value)} placeholder="무대 중앙 타이틀" className={`h-8 px-2.5 rounded-lg border text-[11.5px] font-bold outline-none ${th.inputBg}`} />
                <input type="text" value={vjOverlaySub} onChange={(e) => setVjOverlaySub(e.target.value)} placeholder="하단 성경 말씀 · 가사" className={`h-8 px-2.5 rounded-lg border text-[11.5px] outline-none ${th.inputBg}`} />
              </div>

              <div className="lg:col-span-4 flex items-center gap-1.5 flex-wrap text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setVjTuning((p) => ({ ...p, blackout: !p.blackout }))}
                  className={`h-7 px-2.5 rounded-lg border font-black cursor-pointer ${vjTuning.blackout ? 'bg-red-600 border-red-500 text-white' : th.btnNeutral}`}
                >
                  암전
                </button>
                <button
                  type="button"
                  onPointerDown={() => setVjTuning((p) => ({ ...p, whiteFlash: true }))}
                  onPointerUp={() => setVjTuning((p) => ({ ...p, whiteFlash: false }))}
                  onPointerLeave={() => setVjTuning((p) => ({ ...p, whiteFlash: false }))}
                  className={`h-7 px-2.5 rounded-lg border font-black cursor-pointer ${th.btnNeutral}`}
                >
                  빛 FLASH
                </button>
                <button
                  type="button"
                  onClick={() => setVjTuning((p) => ({ ...p, starBurstSeed: Date.now() }))}
                  className={`h-7 px-2.5 rounded-lg border font-black cursor-pointer ${th.btnAccent}`}
                >
                  별빛폭죽
                </button>
                <button
                  type="button"
                  onClick={openCleanLedWindow}
                  className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${th.btnNeutral}`}
                >
                  LED 출력창
                </button>
                <button
                  type="button"
                  onClick={() => setVjTuningOpen((v) => !v)}
                  className={`h-7 px-2.5 rounded-lg border font-bold cursor-pointer ${vjTuningOpen ? th.btnActiveTab : th.btnNeutral}`}
                >
                  세부 튜닝 {vjTuningOpen ? '▲' : '▼'}
                </button>
              </div>

              <div className="lg:col-span-4 flex items-center gap-1.5 overflow-x-auto no-sb">
                {INSTRUMENT_META.map((inst) => {
                  const on = tracks[inst.id]?.enabled;
                  return (
                    <button key={inst.id} type="button" onClick={() => updateTrack(inst.id, { enabled: !on })} className={`h-7 px-2 rounded-lg border text-[10px] font-mono font-black whitespace-nowrap shrink-0 cursor-pointer ${on ? th.btnAccent : th.btnNeutral}`}>
                      {inst.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {vjTuningOpen && (
              <div className={`pt-2.5 border-t grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-center text-[10px] font-mono ${th.border}`}>
                <div className="xl:col-span-6 grid grid-cols-3 sm:grid-cols-6 gap-2">
                  <label className="space-y-0.5"><span className="flex justify-between"><span>REACT</span><span>{Math.round(vjReactivity * 100)}%</span></span><input type="range" min={40} max={200} value={Math.round(vjReactivity * 100)} onChange={(e) => setVjReactivity(Number(e.target.value) / 100)} className="hms-slider w-full" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>SPEED</span><span>{vjTuning.speed.toFixed(1)}x</span></span><input type="range" min={20} max={250} value={Math.round(vjTuning.speed * 100)} onChange={(e) => setVjTuning((p) => ({ ...p, speed: Number(e.target.value) / 100 }))} className="hms-slider w-full" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>GLOW</span><span>{Math.round(vjTuning.glow * 100)}%</span></span><input type="range" min={40} max={200} value={Math.round(vjTuning.glow * 100)} onChange={(e) => setVjTuning((p) => ({ ...p, glow: Number(e.target.value) / 100 }))} className="hms-slider w-full" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>BLUR</span><span>{vjTuning.blur}px</span></span><input type="range" min={0} max={14} value={vjTuning.blur} onChange={(e) => setVjTuning((p) => ({ ...p, blur: Number(e.target.value) }))} className="hms-slider w-full" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>HUE</span><span>{vjTuning.hue}°</span></span><input type="range" min={-180} max={180} value={vjTuning.hue} onChange={(e) => setVjTuning((p) => ({ ...p, hue: Number(e.target.value) }))} className="hms-slider w-full" /></label>
                  <label className="space-y-0.5"><span className="flex justify-between"><span>DIM</span><span>{Math.round(vjTuning.dimmer * 100)}%</span></span><input type="range" min={25} max={150} value={Math.round(vjTuning.dimmer * 100)} onChange={(e) => setVjTuning((p) => ({ ...p, dimmer: Number(e.target.value) / 100 }))} className="hms-slider w-full" /></label>
                </div>

                <div className="xl:col-span-6 flex items-center gap-1.5 flex-wrap">
                  <label className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}>
                    <input type="checkbox" checked={vjAutoFlashKick} onChange={(e) => setVjAutoFlashKick(e.target.checked)} className="accent-[#E89B3C]" />
                    <Zap className="w-3 h-3" /> 킥펄스
                  </label>
                  <label className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}>
                    <input type="checkbox" checked={vjTuning.subtitleBar} onChange={(e) => setVjTuning((p) => ({ ...p, subtitleBar: e.target.checked }))} className="accent-[#E89B3C]" />
                    자막바
                  </label>
                  <button type="button" onClick={() => setVjTuning((p) => ({ ...p, posY: p.posY === 'center' ? 'bottom' : p.posY === 'bottom' ? 'top' : 'center' }))} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${th.btnNeutral}`}>
                    위치:{vjTuning.posY === 'top' ? '상' : vjTuning.posY === 'bottom' ? '하' : '중'}
                  </button>
                  <button type="button" onClick={() => setVjTuning((p) => ({ ...p, cleanTextOff: !p.cleanTextOff }))} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${vjTuning.cleanTextOff ? th.btnAccent : th.btnNeutral}`}>
                    {vjTuning.cleanTextOff ? '글자숨김' : '글자표시'}
                  </button>
                  <button type="button" onClick={() => setVjTuning((p) => ({ ...p, logoOnly: !p.logoOnly }))} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${vjTuning.logoOnly ? th.btnAccent : th.btnNeutral}`}>
                    로고
                  </button>
                  <label className={`h-7 px-2 rounded-lg border inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}>
                    사진/MP4 배경
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const isVid = f.type.startsWith('video/');
                        setVjTuning((p) => ({ ...p, bgMediaType: isVid ? 'video' : 'image', bgMediaSrc: URL.createObjectURL(f) }));
                        notify(`[${f.name}] VJ 배경 레이어에 합성 완료`);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {vjTuning.bgMediaType !== 'none' && (
                    <button type="button" onClick={() => setVjTuning((p) => ({ ...p, bgMediaType: 'none', bgMediaSrc: '' }))} className={`h-7 px-2 rounded-lg border font-bold cursor-pointer ${th.btnNeutral}`}>
                      배경해제
                    </button>
                  )}
                  <label className="inline-flex items-center gap-1 cursor-pointer" title="커스텀 듀얼 색상">
                    <input type="checkbox" checked={vjTuning.customColors} onChange={(e) => setVjTuning((p) => ({ ...p, customColors: e.target.checked }))} className="accent-[#E89B3C]" />
                    <input type="color" value={vjTuning.color1} onChange={(e) => setVjTuning((p) => ({ ...p, customColors: true, color1: e.target.value }))} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                    <input type="color" value={vjTuning.color2} onChange={(e) => setVjTuning((p) => ({ ...p, customColors: true, color2: e.target.value }))} className="w-5 h-5 bg-transparent border-0 cursor-pointer" />
                  </label>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* 4-B. 모드 G: 예배 방송 자막 콘솔 & 유치부 플랫폼 실시간 연동 */}
      {/* ===================================================================== */}
      {studioMode === 'real_drum_orch' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <HaesungRealDrumOrchestraDeck
            bpm={bpm}
            setBpm={setBpm}
            keyOffset={keyOffset}
            notify={notify}
          />
        </main>
      )}

      {studioMode === 'pro_daw' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <HaesungProWorshipDawStudio
            bpm={bpm}
            setBpm={setBpm}
            keyOffset={keyOffset}
            setKeyOffset={setKeyOffset}
            notify={notify}
          />
        </main>
      )}

      {studioMode === 'orchestra' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <HaesungOrchestraArrangerStudio
            bpm={bpm}
            setBpm={setBpm}
            keyOffset={keyOffset}
            setKeyOffset={setKeyOffset}
            theme={th}
            onApplyToMixer={({ bpm: nextBpm, keyOffset: nextKey }) => {
              if (nextBpm) setBpm(nextBpm);
              if (typeof nextKey === 'number') setKeyOffset(nextKey);
              setStudioMode('easy');
              notify('오케스트라 템포와 키를 MIX 콘솔에 반영했습니다!');
            }}
            notify={notify}
          />
        </main>
      )}

      {studioMode === 'sync' && (
        <main style={{ WebkitOverflowScrolling: 'touch' }} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-4">
          <MusicBroadcastSyncPanel
            vjOverlayTitle={vjOverlayTitle}
            vjOverlaySub={vjOverlaySub}
            onSetVjText={(t, s) => {
              setVjOverlayTitle(t);
              setVjOverlaySub(s);
            }}
            followBroadcast={followBroadcast}
            onToggleFollowBroadcast={() => {
              setFollowBroadcast((v) => {
                notify(!v ? '방송방 자막 자동 추종 ON (예배 자막이 바뀔 때마다 VJ가 자동 동기화됩니다)' : '방송방 자막 자동 추종 OFF');
                return !v;
              });
            }}
            onActivateKidsWorship={handleActivateKidsWorship}
            onOpenCleanLedWindow={openCleanLedWindow}
            onPushCurrentToBroadcast={handlePushCurrentVjToBroadcast}
            theme={th}
            notify={notify}
          />
        </main>
      )}

      {/* ===================================================================== */}
      {/* 5. WAV 렌더링 & 앱 연동 모달 */}
      {/* ===================================================================== */}
      {exportOpen && (
        <div onClick={() => setExportOpen(false)} className="fixed inset-0 z-[950] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-[640px] rounded-2xl border shadow-2xl overflow-hidden ${th.panelBg}`}>
            <div className={`px-4 py-3 border-b flex items-center justify-between ${th.headerBg}`}>
              <div className="flex items-center gap-2">
                <Headphones className={`w-4 h-4 ${th.accentText}`} />
                <span className={`text-[13px] font-black ${th.textPrimary}`}>44.1kHz 마스터 WAV 렌더링 & 앱 연동</span>
              </div>
              <button type="button" onClick={() => setExportOpen(false)} className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${th.btnNeutral}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[78dvh] overflow-y-auto text-[12px]">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <label className="sm:col-span-8 space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.textMuted}`}>음원 트랙 제목</span>
                  <input type="text" value={exportTitle} onChange={(e) => setExportTitle(e.target.value)} className={`w-full h-9 px-3 rounded-xl border font-bold outline-none ${th.inputBg}`} />
                </label>
                <label className="sm:col-span-4 space-y-1">
                  <span className={`text-[10.5px] font-bold ${th.textMuted}`}>길이 (약 {estimatedRenderSec}초)</span>
                  <select value={exportLoops} onChange={(e) => setExportLoops(Number(e.target.value))} className={`w-full h-9 px-2.5 rounded-xl border font-bold outline-none ${th.inputBg}`}>
                    <option value={2}>2회전 (인트로)</option>
                    <option value={4}>4회전 (표준 루프)</option>
                    <option value={8}>8회전 (기도·공과 롱버전)</option>
                  </select>
                </label>
              </div>

              {hanaLessons.length > 0 && (
                <label className="space-y-1 block">
                  <span className={`text-[10.5px] font-bold ${th.textMuted}`}>하나바이블 공과 연결 대상 (선택)</span>
                  <select value={selectedLessonId} onChange={(e) => setSelectedLessonId(e.target.value)} className={`w-full h-9 px-2.5 rounded-xl border outline-none ${th.inputBg}`}>
                    <option value="">유치부 공용 공과 BGM 보관함에 저장</option>
                    {hanaLessons.map((l) => <option key={l.id} value={l.id}>{l.unit_label || ''} {l.title}</option>)}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('worship_live')} className={`p-3 rounded-xl border font-black text-left flex items-center gap-2.5 cursor-pointer disabled:opacity-60 ${th.btnAccent}`}>
                  {renderingWav ? <Loader2 className="w-5 h-5 animate-spin shrink-0" /> : <Monitor className="w-5 h-5 shrink-0" />}
                  <div><div className="text-[12px]">예배 자막 BGM 전송</div><div className="text-[10px] opacity-80">자막 스튜디오 오디오 믹서 장착</div></div>
                </button>
                <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('invite')} className={`p-3 rounded-xl border font-bold text-left flex items-center gap-2.5 cursor-pointer disabled:opacity-60 ${th.btnNeutral}`}>
                  <Sparkles className={`w-5 h-5 shrink-0 ${th.accentText}`} />
                  <div><div className="text-[12px]">모바일 초청장 BGM 연결</div><div className={`text-[10px] ${th.textMuted}`}>초청장 배경음 자동 연동 저장</div></div>
                </button>
                <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('curriculum')} className={`p-3 rounded-xl border font-bold text-left flex items-center gap-2.5 cursor-pointer disabled:opacity-60 ${th.btnNeutral}`}>
                  <BookOpen className="w-5 h-5 text-emerald-500 shrink-0" />
                  <div><div className="text-[12px]">하나바이블 공과 BGM 저장</div><div className={`text-[10px] ${th.textMuted}`}>유치부 공과·율동 전용 보관함</div></div>
                </button>
                <button type="button" disabled={renderingWav} onClick={() => handleRenderAndDispatch('download')} className={`p-3 rounded-xl border font-bold text-left flex items-center gap-2.5 cursor-pointer disabled:opacity-60 ${th.btnNeutral}`}>
                  <Download className="w-5 h-5 shrink-0" />
                  <div><div className="text-[12px]">44.1kHz WAV 파일 저장</div><div className={`text-[10px] ${th.textMuted}`}>다빈치 리졸브·PC 로컬 보관용</div></div>
                </button>
              </div>

              <div className={`pt-3 border-t space-y-2 ${th.border}`}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-mono font-black ${th.textPrimary}`}>RENDERED BGM LIBRARY ({bgmLibrary.length})</span>
                  <span className={`text-[10px] ${th.textMuted}`}>IndexedDB 영구 보관</span>
                </div>
                {bgmLibrary.length === 0 ? (
                  <div className={`p-4 rounded-xl border text-center text-[11px] ${th.subPanelBg} ${th.textMuted}`}>저장된 음원이 없습니다.</div>
                ) : (
                  <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
                    {bgmLibrary.map((item) => (
                      <div key={item.id} className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${th.subPanelBg}`}>
                        <div className="min-w-0">
                          <div className={`text-[11.5px] font-black truncate ${th.textPrimary}`}>{item.title}</div>
                          <div className={`text-[10px] font-mono ${th.textMuted}`}>{item.bpm} BPM · Key {item.keyLabel} · {(item.sizeBytes / (1024 * 1024)).toFixed(1)}MB</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => handleTogglePlayLibTrack(item)} className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer ${th.btnAccent}`}>
                            {playingLibId === item.id ? '정지' : '듣기'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const blob = await loadRenderedTrackBlob(item.id);
                              if (!blob) return;
                              const u = URL.createObjectURL(blob);
                              const a = document.createElement('a'); a.href = u; a.download = `${item.title}.wav`; a.click();
                              setTimeout(() => URL.revokeObjectURL(u), 1500);
                            }}
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${th.btnNeutral}`}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = bgmLibrary.filter((x) => x.id !== item.id);
                              setBgmLibrary(next); localStorage.setItem(CUSTOM_BGM_LIBRARY_KEY, JSON.stringify(next));
                            }}
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer ${th.btnNeutral}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ===================================================================== */}
      {/* 5. 태블릿 · 폰 가로모드 양손 3옥타브 풀스크린 프로 피아노 스테이지 */}
      {/* ===================================================================== */}
      {pianoFullscreen && (
        <div
          ref={pianoFsWrapRef}
          style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
          className={`fixed inset-0 z-[360] flex flex-col overflow-hidden select-none ${th.rootBg}`}
        >
          {/* 상단 라이브 연주 툴바 */}
          <header className={`shrink-0 border-b px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${th.headerBg}`}>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.releaseAllLiveVoices?.();
                  setPianoFullscreen(false);
                  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
                }}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${th.btnNeutral}`}
              >
                <Minimize2 className="w-3.5 h-3.5" /> 닫기
              </button>

              {/* 음색 원터치 스위처 */}
              <div className="flex items-center gap-1 overflow-x-auto no-sb">
                {PIANO_QUICK_VOICES.map((pv) => (
                  <button
                    key={pv.id}
                    type="button"
                    onClick={() => {
                      setSelectedInst('piano');
                      updateTrack('piano', { variant: pv.id });
                    }}
                    className={`h-7 px-2.5 rounded-md border text-[10.5px] font-black cursor-pointer whitespace-nowrap ${
                      selectedInst === 'piano' && tracks.piano?.variant === pv.id ? th.btnAccent : th.btnNeutral
                    }`}
                  >
                    {pv.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedInst('synth')}
                  className={`h-7 px-2.5 rounded-md border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                    selectedInst === 'synth' ? th.btnAccent : th.btnNeutral
                  }`}
                >
                  워십패드
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* 2옥타브 / 3옥타브(양손) 전환 */}
              <div className={`inline-flex p-0.5 rounded-lg border text-[10px] font-mono font-bold ${th.subPanelBg}`}>
                <button
                  type="button"
                  onClick={() => setPianoFsOctaves(2)}
                  className={`h-6 px-2 rounded cursor-pointer ${pianoFsOctaves === 2 ? th.btnAccent : th.textMuted}`}
                >
                  2옥타브
                </button>
                <button
                  type="button"
                  onClick={() => setPianoFsOctaves(3)}
                  className={`h-6 px-2 rounded cursor-pointer ${pianoFsOctaves === 3 ? th.btnAccent : th.textMuted}`}
                >
                  3옥타브(양손)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setKeyboardOctave((o) => Math.max(2, o - 1))}
                className={`h-7 px-2 rounded-md border text-[10.5px] font-mono font-bold cursor-pointer ${th.btnNeutral}`}
              >
                OCT -
              </button>
              <span className={`text-[10.5px] font-mono font-black ${th.accentText}`}>
                C{pianoFsOctaves === 3 ? Math.max(2, keyboardOctave - 1) : keyboardOctave}–B{(pianoFsOctaves === 3 ? Math.max(2, keyboardOctave - 1) : keyboardOctave) + pianoFsOctaves - 1}
              </span>
              <button
                type="button"
                onClick={() => setKeyboardOctave((o) => Math.min(5, o + 1))}
                className={`h-7 px-2 rounded-md border text-[10.5px] font-mono font-bold cursor-pointer ${th.btnNeutral}`}
              >
                OCT +
              </button>

              <button
                type="button"
                onClick={() => setGlissandoOn((v) => !v)}
                className={`h-7 px-2 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                  glissandoOn ? 'bg-sky-500/20 border-sky-400/50 text-sky-400' : th.btnNeutral
                }`}
              >
                글리산도 {glissandoOn ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setSustainPedalOn((v) => !v)}
                className={`h-7 px-2 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                  sustainPedalOn ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-400' : th.btnNeutral
                }`}
              >
                서스테인 {sustainPedalOn ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setSmartArrangerOn((v) => !v)}
                className={`h-7 px-2 rounded-md border text-[10px] font-black cursor-pointer whitespace-nowrap ${
                  smartArrangerOn ? th.btnAccent : th.btnNeutral
                }`}
              >
                1-FINGER {smartArrangerOn ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => { setDrumLoopPlaying(false); setIsPlaying((v) => !v); }}
                className={`h-7 px-2.5 rounded-md border text-[10.5px] font-mono font-black inline-flex items-center gap-1 cursor-pointer ${
                  isPlaying ? 'bg-[#EF4444] border-[#DC2626] text-white' : 'bg-[#22C55E] border-[#16A34A] text-black'
                }`}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlaying ? 'STOP' : 'PLAY'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = pianoFsWrapRef.current;
                  if (!el) return;
                  if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
                  else document.exitFullscreen?.().catch(() => {});
                }}
                className={`h-7 px-2 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${th.btnNeutral}`}
              >
                <Maximize2 className="w-3 h-3" />
                <span className="hidden sm:inline">{pianoOsFs ? '축소' : 'OS 전체화면'}</span>
              </button>
            </div>
          </header>

          {/* 풀스크린 건반 메인 영역 */}
          <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col gap-2">
            <div className="flex-1 min-h-0">
              <ProTouchPianoKeyboard
                startOctave={pianoFsOctaves === 3 ? Math.max(2, keyboardOctave - 1) : keyboardOctave}
                octaveCount={pianoFsOctaves}
                selectedInst={selectedInst}
                pressedMidis={pressedMidis}
                smartArrangerOn={smartArrangerOn}
                playInCMode={playInCMode}
                keyOffset={keyOffset}
                glissandoOn={glissandoOn}
                heightClass="h-full"
                theme={th}
                onNoteOn={(m, vel) => noteOnLive(m, vel)}
                onNoteOff={(m) => noteOffLive(m)}
              />
            </div>

            {/* 하단 서스테인 댐퍼 페달 & 실시간 화음 텔레메트리 */}
            <div className="shrink-0 flex items-center justify-between gap-2 pb-[env(safe-area-inset-bottom)]">
              <div className={`px-3 h-11 rounded-xl border flex items-center gap-2 min-w-0 flex-1 ${th.oledBg}`}>
                <span className={`text-[10px] font-mono font-black shrink-0 ${th.accentText}`}>LIVE</span>
                <span className="text-[12px] font-mono font-bold truncate">
                  {Object.keys(pressedMidis).length > 0
                    ? Object.keys(pressedMidis).map((m) => `${NOTE_NAMES[Number(m) % 12]}${Math.floor(Number(m) / 12) - 1}`).join(' · ')
                    : `Key ${NOTE_NAMES[keyOffset]}`}
                </span>
              </div>

              <button
                type="button"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => { e.preventDefault(); setMomentHoldPedal(true); }}
                onPointerUp={() => setMomentHoldPedal(false)}
                onPointerLeave={() => setMomentHoldPedal(false)}
                onPointerCancel={() => setMomentHoldPedal(false)}
                className={`h-11 px-5 sm:px-8 rounded-xl border text-[12px] font-mono font-black cursor-pointer select-none shrink-0 transition-all ${
                  momentHoldPedal || sustainPedalOn
                    ? 'bg-emerald-500 border-emerald-400 text-black shadow-lg'
                    : th.btnNeutral
                }`}
              >
                SUSTAIN PEDAL {momentHoldPedal ? '(HOLDING)' : sustainPedalOn ? '(ON)' : '(누르고 유지)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 모바일 전용 하단 퀵 컨트롤 & 5모드 전환 바 (PC 무영향) */}
      {!pianoFullscreen && (
        <nav className={`md:hidden shrink-0 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center gap-1 ${th.headerBg}`}>
          <button
            type="button"
            onClick={() => { setDrumLoopPlaying(false); setIsPlaying((v) => !v); }}
            className={`h-10 w-12 rounded-xl flex flex-col items-center justify-center shrink-0 cursor-pointer font-mono text-[9px] font-black ${
              isPlaying ? 'bg-[#EF4444] text-white' : 'bg-[#22C55E] text-black'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? 'STOP' : 'PLAY'}</span>
          </button>
          <div className="flex-1 grid grid-cols-5 gap-1">
            {[
              { id: 'easy', label: '믹스', icon: Sliders },
              { id: 'pro', label: '연주', icon: Keyboard },
              { id: 'pattern', label: '패턴', icon: Zap },
              { id: 'conti', label: '콘티', icon: BookOpen },
              { id: 'vj', label: 'VJ', icon: Monitor }
            ].map((tb) => {
              const IconC = tb.icon;
              const act = studioMode === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setStudioMode(tb.id)}
                  className={`py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                    act ? th.btnActiveTab : th.btnInactiveTab
                  }`}
                >
                  <IconC className="w-4 h-4" />
                  <span className="leading-tight whitespace-nowrap">{tb.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <HaesungOpticalScoreModal
        isOpen={opticalScoreOpen}
        onClose={() => setOpticalScoreOpen(false)}
        onConfirmSlices={handleSendOpticalScoreToWorship}
        confirmLabel="예배자막 콘솔로 전송"
      />

      {toast && (
        <div className={`fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-[999] px-4 py-2 rounded-xl border text-[11.5px] font-bold shadow-2xl whitespace-nowrap max-w-[92vw] truncate ${th.oledBg}`}>
          {toast}
        </div>
      )}
    </div>
  );
}
