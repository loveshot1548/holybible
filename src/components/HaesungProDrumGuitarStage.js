// src/components/HaesungProDrumGuitarStage.js
// 해성VJ 초고퀄리티 리얼 어쿠스틱 드럼 킷 · 리듬 가이드 레인 · 워십 기타 코드/크레센도 · 실악기 콜라보 · WAV 녹음 통합 스테이지
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Disc3,
  Download,
  Guitar,
  Mic,
  MicOff,
  Music,
  Pause,
  Play,
  Sparkles,
  Upload,
  Volume2,
  Zap
} from 'lucide-react';
import { haesungVjAudio, getWorshipGuitarChords } from './HaesungVjAudioEngine';
import { InteractiveDrumNotationStaff } from './HaesungRealAcousticDrumEngine';

const DRUM_PADS = [
  { id: 'crash', label: 'CRASH L', ko: '크래쉬 심벌', color: '#EAB308', x: 15, y: 23, r: 12, kind: 'cymbal' },
  { id: 'tom_h', label: 'TOM 1', ko: '하이탐탐1', color: '#E2E8F0', x: 37, y: 24, r: 10.5, kind: 'drum' },
  { id: 'tom_m', label: 'TOM 2', ko: '미들탐탐2', color: '#E2E8F0', x: 56, y: 24, r: 11, kind: 'drum' },
  { id: 'ride', label: 'RIDE', ko: '라이드 심벌', color: '#D97706', x: 76, y: 24, r: 12.5, kind: 'cymbal' },
  { id: 'crash_r', label: 'CRASH R', ko: '크래쉬 R', color: '#CA8A04', x: 91, y: 46, r: 9.5, kind: 'cymbal' },
  { id: 'hihat', label: 'HI-HAT', ko: '하이햇', color: '#F59E0B', x: 12, y: 56, r: 10, kind: 'cymbal' },
  { id: 'hhp', label: 'HH PEDAL', ko: '하이햇페달', color: '#B45309', x: 13, y: 84, r: 7.5, kind: 'cymbal' },
  { id: 'snare', label: 'SNARE', ko: '스네어', color: '#F8FAFC', x: 30, y: 70, r: 12, kind: 'drum' },
  { id: 'kick', label: 'KICK', ko: '킥·베이스', color: '#38BDF8', x: 48, y: 60, r: 12.5, kind: 'kick' },
  { id: 'tom_l', label: 'TOM 3', ko: '로우탐탐3', color: '#E2E8F0', x: 69, y: 70, r: 12.5, kind: 'drum' }
];

const SEQ_TRACKS = [
  { id: 'crash', label: 'CRASH', color: 'bg-amber-400' },
  { id: 'ride', label: 'RIDE', color: 'bg-yellow-300' },
  { id: 'openhat', label: 'HH-O', color: 'bg-amber-500' },
  { id: 'hihat', label: 'HH-C', color: 'bg-yellow-400' },
  { id: 'hhp', label: 'HH-PDL', color: 'bg-orange-400' },
  { id: 'tom_h', label: 'TOM 1', color: 'bg-orange-500' },
  { id: 'tom_m', label: 'TOM 2', color: 'bg-orange-600' },
  { id: 'tom_l', label: 'TOM 3', color: 'bg-red-500' },
  { id: 'snare', label: 'SNARE', color: 'bg-rose-400' },
  { id: 'kick', label: 'KICK', color: 'bg-sky-400' }
];

function mkGrid32(def) {
  const g = {};
  SEQ_TRACKS.forEach((tr) => {
    const arr = Array(32).fill(0);
    (def[tr.id] || []).forEach((idx) => { if (idx >= 0 && idx < 32) arr[idx] = 1; });
    g[tr.id] = arr;
  });
  return g;
}

const PRESET_PATTERNS = {
  ballad72: {
    name: '발라드 8비트 (72)',
    bpm: 72,
    grid: mkGrid32({
      crash: [0],
      hihat: [0,2,4,6,8,10,12,14, 16,18,20,22,24,26,28],
      openhat: [30],
      hhp: [4,12,20,28],
      tom_h: [29], tom_m: [30], tom_l: [31],
      snare: [4,12,20,28],
      kick: [0,6,8,16,22,24]
    })
  },
  modern120: {
    name: '모던 4/4 워십 (120)',
    bpm: 120,
    grid: mkGrid32({
      crash: [0,16],
      ride: [0,2,4,6,8,10,12,14, 16,18,20,22,24,26,28,30],
      hhp: [4,12,20,28],
      tom_l: [2,10,18,26,31],
      snare: [4,12,20,28,30],
      kick: [0,4,8,12,16,20,24,28]
    })
  },
  gospel94: {
    name: '가스펠 그루브 (94)',
    bpm: 94,
    grid: mkGrid32({
      crash: [0],
      hihat: [0,2,3,4,6,8,10,11,12,14, 16,18,19,20,22,24,26,27,28],
      openhat: [15,31],
      hhp: [4,12,20,28],
      snare: [4,7,9,12, 20,23,25,28],
      kick: [0,6,10,13, 16,22,26,29]
    })
  }
};

export default function HaesungProDrumGuitarStage({ onNotify = null }) {
  const [bpm, setBpm] = useState(72);
  const [musicKey, setMusicKey] = useState('G');
  const [punchPct, setPunchPct] = useState(72);
  const [isPlaying, setIsPlaying] = useState(false);
  const [curStep, setCurStep] = useState(-1);
  const [seqSteps, setSeqSteps] = useState(32);
  const [pattern, setPattern] = useState(() => PRESET_PATTERNS.ballad72.grid);

  const [guitarMode, setGuitarMode] = useState('strum'); // 'strum' | 'arpeggio' | 'fingerpick' | 'crescendo'
  const [autoGuitarProg, setAutoGuitarProg] = useState(false);
  const [activePad, setActivePad] = useState('');
  const [sampleInfo, setSampleInfo] = useState({ drums: 0, guitar: 0 });
  const [micOn, setMicOn] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const [recSec, setRecSec] = useState(0);

  const sampleInputRef = useRef(null);
  const stepRef = useRef(0);
  const chords = useMemo(() => getWorshipGuitarChords(musicKey), [musicKey]);

  // 마운트 시 public/samples/haesung/ 고퀄리티 WAV 자동 로드
  useEffect(() => {
    haesungVjAudio.loadLocalStudioPack().then((info) => {
      setSampleInfo(info);
    });
  }, []);

  // 녹음 타이머
  useEffect(() => {
    if (!isRec) return undefined;
    const iv = setInterval(() => setRecSec((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [isRec]);

  // 16-Step 드럼 + 자동 워십 기타 코드 진행 엔진
  useEffect(() => {
    if (!isPlaying) {
      setCurStep(-1);
      return undefined;
    }
    const stepMs = (60 / Math.max(40, bpm) / 4) * 1000;
    const iv = setInterval(() => {
      const s = stepRef.current % seqSteps;
      setCurStep(s);
      SEQ_TRACKS.forEach((tr) => {
        if (pattern[tr.id]?.[s]) {
          haesungVjAudio.playDrum(tr.id, s % 4 === 0 ? 0.95 : 0.72, punchPct);
        }
      });
      if (autoGuitarProg && s % 4 === 0) {
        const chordIdx = Math.floor(s / 4) % 4; // I -> V -> vi -> IV
        haesungVjAudio.playGuitarChord(chords[chordIdx], guitarMode, 0.78);
      }
      stepRef.current = (s + 1) % seqSteps;
    }, stepMs);
    return () => clearInterval(iv);
  }, [isPlaying, bpm, seqSteps, pattern, punchPct, autoGuitarProg, chords, guitarMode]);

  const hitPad = (id) => {
    setActivePad(id);
    haesungVjAudio.playDrum(id, 0.96, punchPct);
    setTimeout(() => setActivePad((p) => (p === id ? '' : p)), 130);
  };

  const handleToggleRec = () => {
    if (!isRec) {
      haesungVjAudio.startWavRecord();
      setRecSec(0);
      setIsRec(true);
      onNotify?.('● 스테레오 WAV 녹음 시작 (드럼 + 기타 + 실악기 마이크)');
    } else {
      const blob = haesungVjAudio.stopWavRecord();
      setIsRec(false);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `HaesungVJ_${musicKey}_${bpm}bpm_${Date.now()}.wav`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        onNotify?.('🎵 고음질 스테레오 WAV 파일이 저장되었습니다!');
      }
    }
  };

  return (
    <div className="w-full rounded-3xl bg-[#0D1017] text-slate-100 border border-white/10 p-3.5 sm:p-5 space-y-4 select-none">
      <input
        ref={sampleInputRef}
        type="file"
        accept="audio/*,.wav,.mp3"
        multiple
        className="hidden"
        onChange={async (e) => {
          const cnt = await haesungVjAudio.loadSampleFiles(e.target.files);
          e.target.value = '';
          setSampleInfo((p) => ({ ...p, drums: p.drums + cnt }));
          onNotify?.(`커스텀 HD 샘플 ${cnt}개 로드 완료!`);
        }}
      />

      {/* 상단 마스터 컨트롤 바 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => { stepRef.current = 0; setIsPlaying((v) => !v); }}
            className={`h-9 px-4 rounded-xl font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer ${
              isPlaying ? 'bg-rose-600 text-white' : 'bg-emerald-500 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'STOP' : 'PLAY'}
          </button>

          <div className="h-9 px-2.5 rounded-xl bg-white/5 border border-white/10 inline-flex items-center gap-2 font-mono text-[12px]">
            <button type="button" onClick={() => setBpm((b) => Math.max(48, b - 2))} className="px-1 text-slate-400 hover:text-white cursor-pointer">-</button>
            <span className="font-black text-amber-300">{bpm} BPM</span>
            <button type="button" onClick={() => setBpm((b) => Math.min(180, b + 2))} className="px-1 text-slate-400 hover:text-white cursor-pointer">+</button>
          </div>

          <select
            value={musicKey}
            onChange={(e) => setMusicKey(e.target.value)}
            className="h-9 px-2.5 rounded-xl bg-white/5 border border-white/10 font-mono text-[12px] font-black text-amber-300 outline-none cursor-pointer"
          >
            {['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((k) => <option key={k} value={k} className="bg-slate-900">KEY {k}</option>)}
          </select>

          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-mono text-[10.5px] font-bold">
            HD WAV: 드럼 {sampleInfo.drums} · 기타 {sampleInfo.guitar}
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => sampleInputRef.current?.click()}
            className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-300" /> HD 샘플 로드
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await haesungVjAudio.toggleLiveMicCollab(!micOn);
              setMicOn(ok);
              onNotify?.(ok ? '🎙️ 실악기 마이크 콜라보 ON (드럼+기타와 동시 녹음 가능)' : '마이크 콜라보 OFF');
            }}
            className={`h-9 px-3 rounded-xl border text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer ${
              micOn ? 'bg-sky-500 text-slate-950 border-sky-300' : 'bg-white/5 border-white/15 text-slate-200'
            }`}
          >
            {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            실악기 콜라보 {micOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={handleToggleRec}
            className={`h-9 px-3.5 rounded-xl font-black text-[11.5px] inline-flex items-center gap-1.5 cursor-pointer ${
              isRec ? 'bg-red-600 text-white animate-pulse' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {isRec ? <Download className="w-3.5 h-3.5" /> : <Disc3 className="w-3.5 h-3.5" />}
            {isRec ? `녹음 저장 (${recSec}s)` : 'WAV 녹음'}
          </button>
        </div>
      </div>

      {/* 1. REAL ACOUSTIC DRUM KIT + 리듬 가이드 레인 */}
      <div className="p-4 rounded-2xl bg-[#131822] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[13px] font-black text-amber-300 tracking-wide">REAL ACOUSTIC DRUM KIT · STUDIO STAGE</div>
            <div className="text-[11px] text-slate-400">실제 어쿠스틱 드럼 배치 · 멀티터치 &amp; 리듬 가이드 싱크</div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={() => haesungVjAudio.playDrumFill('tom_roll', bpm, punchPct)} className="h-8 px-3 rounded-xl bg-amber-600/30 hover:bg-amber-600/50 border border-amber-400/50 text-amber-200 text-[11px] font-black cursor-pointer">
              RLR 16비트 탐 롤
            </button>
            <button type="button" onClick={() => haesungVjAudio.playDrumFill('crescendo', bpm, punchPct)} className="h-8 px-3 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/50 text-emerald-200 text-[11px] font-black cursor-pointer">
              워십 크레센도 빌드업
            </button>
            <button type="button" onClick={() => { setIsPlaying(false); haesungVjAudio.playDrumFill('crash_stop', bpm, punchPct); }} className="h-8 px-3 rounded-xl bg-rose-600/35 hover:bg-rose-600/55 border border-rose-400/50 text-rose-200 text-[11px] font-black cursor-pointer">
              크래시 스톱!
            </button>
          </div>
        </div>

        {/* 떨어지는 리듬 가이드 스트립 (현재 비트 실시간 하이라이트) */}
        <div className="p-2 rounded-xl bg-black/50 border border-white/5 flex items-center gap-1">
          {Array.from({ length: 16 }).map((_, idx) => {
            const hasHit = SEQ_TRACKS.some((t) => pattern[t.id]?.[idx]);
            const isNow = curStep === idx;
            return (
              <div
                key={idx}
                className={`flex-1 h-5 rounded-md flex items-center justify-center font-mono text-[9.5px] font-black transition-all ${
                  isNow
                    ? 'bg-emerald-400 text-slate-950 scale-105 shadow-[0_0_12px_rgba(52,211,153,0.85)]'
                    : hasHit
                    ? 'bg-amber-500/35 text-amber-200 border border-amber-400/30'
                    : 'bg-white/5 text-slate-600'
                }`}
              >
                {idx % 4 === 0 ? Math.floor(idx / 4) + 1 : '·'}
              </div>
            );
          })}
        </div>

        {/* 어쿠스틱 드럼 킷 비주얼 스테이지 */}
        <div className="relative w-full aspect-[16/9] max-h-[340px] rounded-2xl bg-gradient-to-b from-[#0A0D13] via-[#121722] to-[#0A0D13] border border-white/10 overflow-hidden">
          {DRUM_PADS.map((pad) => {
            const isAct = activePad === pad.id || (curStep >= 0 && pattern[pad.id]?.[curStep]);
            const isCym = pad.kind === 'cymbal';
            return (
              <button
                key={pad.id}
                type="button"
                onPointerDown={() => hitPad(pad.id)}
                style={{
                  left: `${pad.x}%`,
                  top: `${pad.y}%`,
                  width: `${pad.r * 2}%`,
                  aspectRatio: '1 / 1',
                  background: isCym
                    ? 'radial-gradient(circle, #FEF08A 0%, #CA8A04 45%, #713F12 100%)'
                    : pad.kind === 'kick'
                    ? 'radial-gradient(circle, #38BDF8 0%, #0369A1 65%, #082F49 100%)'
                    : 'radial-gradient(circle, #FFFFFF 0%, #E2E8F0 72%, #64748B 100%)'
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] flex flex-col items-center justify-center cursor-pointer transition-transform touch-none ${
                  isAct
                    ? 'scale-95 border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.9)]'
                    : 'border-slate-500/80 shadow-[0_8px_22px_rgba(0,0,0,0.65)] hover:scale-[1.03]'
                }`}
              >
                <span className={`text-[9.5px] sm:text-[11px] font-black leading-none ${isCym || pad.kind === 'kick' ? 'text-white drop-shadow' : 'text-slate-900'}`}>
                  {pad.label}
                </span>
                <span className={`text-[8.5px] sm:text-[9.5px] font-bold mt-0.5 ${isCym || pad.kind === 'kick' ? 'text-white/85' : 'text-slate-600'}`}>
                  {pad.ko}
                </span>
              </button>
            );
          })}
        </div>

        {/* 보조 주법 5패드 + 실시간 5선 드럼 악보 */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button type="button" onPointerDown={() => hitPad('openhat')} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-black cursor-pointer active:scale-95">OPEN HAT (오픈햇)</button>
          <button type="button" onPointerDown={() => hitPad('hhp')} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-black cursor-pointer active:scale-95">HH PEDAL (페달)</button>
          <button type="button" onPointerDown={() => hitPad('ride_bell')} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-black cursor-pointer active:scale-95">RIDE BELL (벨)</button>
          <button type="button" onPointerDown={() => hitPad('rim')} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-black cursor-pointer active:scale-95">CROSS STICK (림샷)</button>
          <button type="button" onPointerDown={() => hitPad('clap')} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10.5px] font-black cursor-pointer active:scale-95">CLAP (클랩)</button>
        </div>

        <InteractiveDrumNotationStaff
          hitFlash={activePad ? { [activePad]: true } : {}}
          onHitPiece={(pid) => hitPad(pid)}
          compact
        />

        <label className="flex items-center justify-between gap-3 text-[11px] font-bold text-slate-300">
          <span className="inline-flex items-center gap-1"><Volume2 className="w-3.5 h-3.5 text-amber-400" /> 어택 펀치 (Punch)</span>
          <input type="range" min={30} max={100} value={punchPct} onChange={(e) => setPunchPct(Number(e.target.value))} className="flex-1 accent-amber-400" />
          <span className="font-mono text-amber-300 w-9 text-right">{punchPct}%</span>
        </label>
      </div>

      {/* 2. 고퀄리티 워십 기타 코드 · 아르페지오 · 크레센도 스웰 컨트롤러 */}
      <div className="p-4 rounded-2xl bg-[#131822] border border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Guitar className="w-4 h-4 text-emerald-400" />
            <span className="text-[13px] font-black text-white">WORSHIP GUITAR · 코드 · 아르페지오 · 크레센도 스웰</span>
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {[
              { id: 'strum', label: '풀 스트럼' },
              { id: 'arpeggio', label: '아르페지오' },
              { id: 'fingerpick', label: '핑거피킹' },
              { id: 'crescendo', label: '🔥 크레센도 스웰' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setGuitarMode(m.id)}
                className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                  guitarMode === m.id ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAutoGuitarProg((v) => !v)}
              className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                autoGuitarProg ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              자동 코드진행 {autoGuitarProg ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {chords.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onPointerDown={() => haesungVjAudio.playGuitarChord(ch, guitarMode, 0.85)}
              className="p-3 rounded-xl bg-gradient-to-b from-white/10 to-white/5 hover:from-emerald-500/25 hover:to-emerald-900/20 border border-white/15 hover:border-emerald-400/60 text-center cursor-pointer active:scale-95 transition-all"
            >
              <div className="text-[10px] font-mono text-emerald-300 font-bold">{ch.degree}</div>
              <div className="text-[17px] font-black text-white mt-0.5">{ch.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* 3. 10-TRACK × 16 / 32-STEP DRUM SEQUENCER */}
      <div className="p-4 rounded-2xl bg-[#131822] border border-white/10 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-black text-slate-200">{seqSteps}-STEP FULL DRUM SEQUENCER (10트랙)</span>
            <div className="inline-flex p-0.5 rounded-lg bg-black/50 border border-white/10 text-[10px] font-mono font-black">
              {[16, 32].map((n) => (
                <button key={n} type="button" onClick={() => setSeqSteps(n)} className={`h-6 px-2 rounded cursor-pointer ${seqSteps === n ? 'bg-amber-400 text-slate-950' : 'text-slate-400'}`}>
                  {n}칸
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {Object.entries(PRESET_PATTERNS).map(([pid, p]) => (
              <button
                key={pid}
                type="button"
                onClick={() => { setPattern(p.grid); setBpm(p.bpm); }}
                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10.5px] font-bold cursor-pointer"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 overflow-x-auto pb-1">
          {SEQ_TRACKS.map((tr) => (
            <div key={tr.id} style={{ minWidth: seqSteps === 32 ? '820px' : '500px' }} className="flex items-center gap-1">
              <button type="button" onPointerDown={() => hitPad(tr.id)} className="w-16 text-left text-[10px] font-mono font-black text-slate-300 hover:text-amber-300 shrink-0 cursor-pointer">{tr.label}</button>
              {Array.from({ length: seqSteps }).map((_, s) => {
                const on = Boolean(pattern[tr.id]?.[s]);
                const now = curStep === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPattern((prev) => ({
                      ...prev,
                      [tr.id]: (prev[tr.id] || Array(32).fill(0)).map((v, i) => (i === s ? (v ? 0 : 1) : v))
                    }))}
                    className={`flex-1 h-6 rounded-md border transition-all cursor-pointer ${
                      on ? `${tr.color} border-white/40` : s % 16 === 0 ? 'bg-white/15 border-white/20' : s % 4 === 0 ? 'bg-white/10 border-white/10' : 'bg-white/5 border-white/5'
                    } ${now ? 'ring-2 ring-white scale-105' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
