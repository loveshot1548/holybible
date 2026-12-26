// src/components/HaesungGuitarRhythmDeck.js
// 해성교회 리얼 3-Way 스트링 엔진 (4현 일렉 베이스 · 6현 어쿠스틱 통기타 · 6현 일렉 기타 완전 음색 분리 + 120종 풀 코드 뱅크)
import React, { useState, useRef, useMemo, useCallback } from 'react';
import { Play, Pause, Sparkles, Zap, Music, Sliders } from 'lucide-react';

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const CHORD_QUALITIES = [
  { id: '', label: 'Maj', intervals: [0, 4, 7] },
  { id: 'm', label: 'm', intervals: [0, 3, 7] },
  { id: '7', label: '7', intervals: [0, 4, 7, 10] },
  { id: 'm7', label: 'm7', intervals: [0, 3, 7, 10] },
  { id: 'maj7', label: 'maj7', intervals: [0, 4, 7, 11] },
  { id: 'sus4', label: 'sus4', intervals: [0, 5, 7] },
  { id: 'add9', label: 'add9', intervals: [0, 2, 4, 7] },
  { id: '6', label: '6', intervals: [0, 4, 7, 9] },
  { id: 'dim', label: 'dim', intervals: [0, 3, 6] },
  { id: '5', label: '5(Power)', intervals: [0, 7, 12] }
];

// 12키 어디서든 즉시 나오는 12개 풀 워십 코드 그리드 (다이아토닉 + 슬래시 + 텐션)
const WORSHIP_12_GRID = [
  { deg: 'I', semi: 0, q: '', bassSemi: 0 },
  { deg: 'V/7', semi: 7, q: '', bassSemi: 11 },
  { deg: 'vi7', semi: 9, q: 'm7', bassSemi: 9 },
  { deg: 'iii7', semi: 4, q: 'm7', bassSemi: 4 },
  { deg: 'IV', semi: 5, q: '', bassSemi: 5 },
  { deg: 'I/3', semi: 0, q: '', bassSemi: 4 },
  { deg: 'ii7', semi: 2, q: 'm7', bassSemi: 2 },
  { deg: 'V7', semi: 7, q: '7', bassSemi: 7 },
  { deg: 'IVmaj7', semi: 5, q: 'maj7', bassSemi: 5 },
  { deg: 'Vsus4', semi: 7, q: 'sus4', bassSemi: 7 },
  { deg: 'IV/5', semi: 5, q: '', bassSemi: 7 },
  { deg: 'bVII', semi: 10, q: '', bassSemi: 10 }
];

function buildChordVoicing(rootPc, qualId = '', bassPc = null) {
  const r = ((rootPc % 12) + 12) % 12;
  const b = bassPc === null ? r : ((bassPc % 12) + 12) % 12;
  const qObj = CHORD_QUALITIES.find((x) => x.id === qualId) || CHORD_QUALITIES[0];
  const label = `${NOTE_NAMES[r]}${qObj.id}${b !== r ? `/${NOTE_NAMES[b]}` : ''}`;

  // 4현 일렉 베이스 전용 음역대 (E1=28, A1=33, D2=38, G2=43)
  const bassRoot = 28 + ((b - 4 + 12) % 12); // E1~D#2
  const bassNotes = [bassRoot, bassRoot + 7, bassRoot + 12]; // 루트, 5도, 옥타브

  // 6현 기타 표준 튜닝 (E2=40, A2=45, D3=50, G3=55, B3=59, E4=64)
  const open6 = [40, 45, 50, 55, 59, 64];
  const targetPcs = new Set(qObj.intervals.map((iv) => (r + iv) % 12));
  const frets6 = open6.map((openMidi, sIdx) => {
    if (sIdx === 0) {
      const d = (b - (openMidi % 12) + 12) % 12;
      return d <= 5 ? d : -1;
    }
    for (let f = 0; f <= 5; f++) {
      if (targetPcs.has((openMidi + f) % 12)) return f;
    }
    return -1;
  });
  const guitarNotes = open6.map((m, i) => (frets6[i] >= 0 ? m + frets6[i] : null)).filter((x) => x !== null);

  return { label, rootPc: r, bassPc: b, bassRoot, bassNotes, frets6, guitarNotes };
}

// ============================================================================
// 완전 분리된 3-Way 전용 DSP 신스 (베이스 vs 통기타 vs 일렉기타 100% 변별력!)
// ============================================================================
class DedicatedStringDspEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.88;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  // 1) 진짜 4현 일렉 베이스 (초저음 Sub-Sine + 펀치 Lowpass Saw, 통기타 소리 0%!)
  playElectricBass(midi, style = 'finger', vol = 0.9) {
    const ctx = this.ensure();
    const t = ctx.currentTime;
    const freq = midiToFreq(midi);

    const sub = ctx.createOscillator();
    const body = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, t);

    body.type = style === 'slap' ? 'sawtooth' : 'triangle';
    body.frequency.setValueAtTime(freq, t);

    lp.type = 'lowpass';
    const cutStart = style === 'slap' ? 1850 : style === 'pick' ? 1100 : 580;
    const cutEnd = style === 'slap' ? 320 : 210;
    lp.frequency.setValueAtTime(cutStart, t);
    lp.frequency.exponentialRampToValueAtTime(cutEnd, t + 0.32);
    lp.Q.value = style === 'slap' ? 3.5 : 1.4;

    const dur = style === 'slap' ? 0.65 : 1.35;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.72, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    sub.connect(g);
    body.connect(lp);
    lp.connect(g);
    g.connect(this.master);

    sub.start(t); body.start(t);
    sub.stop(t + dur + 0.05); body.stop(t + dur + 0.05);
  }

  // 2) 어쿠스틱 통기타 (맑고 찰랑거리는 스틸 스트링 + 우드 바디 공명)
  playAcousticStrum(notes, dir = 'down', vol = 0.8) {
    const ctx = this.ensure();
    const t0 = ctx.currentTime;
    const ordered = dir === 'up' ? [...notes].reverse() : [...notes];
    const gap = dir === 'arp' ? 0.11 : 0.024;

    ordered.forEach((midi, i) => {
      const t = t0 + i * gap;
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const hp = ctx.createBiquadFilter();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      harm.frequency.setValueAtTime(freq * 2, t);

      hp.type = 'highpass';
      hp.frequency.value = 140;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4800, t);
      lp.frequency.exponentialRampToValueAtTime(1200, t + 1.2);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.22, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);

      osc.connect(hp); harm.connect(hp);
      hp.connect(lp); lp.connect(g); g.connect(this.master);
      osc.start(t); harm.start(t);
      osc.stop(t + 1.5); harm.stop(t + 1.5);
    });
  }

  // 3) 일렉 기타 (튜브 오버드라이브 웨이브쉐이퍼 + 워십 딜레이/스웰 톤!)
  playElectricGuitar(notes, mode = 'crunch', vol = 0.8) {
    const ctx = this.ensure();
    const t0 = ctx.currentTime;
    const isSwell = mode === 'swell';
    const gap = isSwell ? 0.045 : 0.018;

    // 튜브 오버드라이브 커브 생성
    const curve = new Float32Array(256);
    const k = mode === 'drive' ? 42 : mode === 'crunch' ? 18 : 6;
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }

    notes.forEach((midi, i) => {
      const t = t0 + i * gap;
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const shaper = ctx.createWaveShaper();
      const cab = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      shaper.curve = curve;
      shaper.oversample = '2x';

      cab.type = 'bandpass';
      cab.frequency.setValueAtTime(isSwell ? 950 : 1850, t);
      if (isSwell) cab.frequency.exponentialRampToValueAtTime(3200, t + 1.2);
      cab.Q.value = 0.85;

      const dur = isSwell ? 2.2 : 1.3;
      g.gain.setValueAtTime(0.0001, t);
      if (isSwell) {
        g.gain.linearRampToValueAtTime(vol * 0.16, t + 0.95);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      } else {
        g.gain.linearRampToValueAtTime(vol * 0.15, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      }

      osc.connect(shaper);
      shaper.connect(cab);
      cab.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }
}

export default function HaesungGuitarRhythmDeck({
  instId = 'acoustic', // 'bass' | 'acoustic' | 'electric'
  bpm = 72,
  theme,
  onSyncProgressionToStudio
}) {
  const dspRef = useRef(null);
  const getDsp = () => {
    if (!dspRef.current) dspRef.current = new DedicatedStringDspEngine();
    return dspRef.current;
  };

  const isBass = instId === 'bass';
  const isElectric = instId === 'electric';

  const [keyRootPc, setKeyRootPc] = useState(0); // 0=C .. 11=B
  const [customQual, setCustomQual] = useState('');
  const [activeChordLabel, setActiveChordLabel] = useState('C');
  const [activeVoicing, setActiveVoicing] = useState(() => buildChordVoicing(0, ''));
  const [playStyle, setPlayStyle] = useState(isBass ? 'finger' : isElectric ? 'crunch' : 'down');
  const [vibString, setVibString] = useState({});
  const strumPadRef = useRef(null);
  const strummingRef = useRef(false);
  const lastStrumIdxRef = useRef(-1);

  const pluckSingleString = useCallback((stObj, idx) => {
    if (isBass) getDsp().playElectricBass(stObj.midi, playStyle, 0.92);
    else if (isElectric) getDsp().playElectricGuitar([stObj.midi], playStyle, 0.82);
    else getDsp().playAcousticStrum([stObj.midi], 'down', 0.82);
    setVibString((prev) => ({ ...prev, [idx]: Date.now() }));
    setTimeout(() => {
      setVibString((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
    }, 220);
  }, [isBass, isElectric, playStyle]);

  // 현재 KEY 기준 12개 워십 코드 패드 자동 생성!
  const worship12Pads = useMemo(() => {
    return WORSHIP_12_GRID.map((item) => {
      const v = buildChordVoicing(keyRootPc + item.semi, item.q, keyRootPc + item.bassSemi);
      return { ...v, deg: item.deg };
    });
  }, [keyRootPc]);

  const fireInstrument = useCallback((voicing, overrideStyle = null) => {
    const dsp = getDsp();
    const st = overrideStyle || playStyle;
    setActiveVoicing(voicing);
    setActiveChordLabel(voicing.label);

    if (isBass) {
      dsp.playElectricBass(voicing.bassRoot, st === 'slap' || st === 'pick' ? st : 'finger', 0.92);
    } else if (isElectric) {
      dsp.playElectricGuitar(voicing.guitarNotes, ['crunch', 'drive', 'swell'].includes(st) ? st : 'crunch', 0.84);
    } else {
      dsp.playAcousticStrum(voicing.guitarNotes, ['down', 'up', 'arp'].includes(st) ? st : 'down', 0.85);
    }
  }, [isBass, isElectric, playStyle]);

  const th = theme || {
    subPanelBg: 'bg-[#141822] border-white/10',
    btnAccent: 'bg-amber-400 text-slate-950',
    btnNeutral: 'bg-white/[0.06] border-white/10 text-slate-200 hover:bg-white/10',
    textMuted: 'text-slate-400'
  };

  return (
    <div className="space-y-3 select-none">
      {/* 1. 악기별 전용 엔진 배지 + 주법 선택 (베이스 / 통기타 / 일렉 100% 분리!) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-2.5 py-1 rounded-lg font-mono text-[10.5px] font-black ${
            isBass ? 'bg-indigo-500 text-white' : isElectric ? 'bg-purple-500 text-white' : 'bg-emerald-500 text-slate-950'
          }`}>
            {isBass ? '4-STRING REAL BASS DSP' : isElectric ? '6-STRING ELECTRIC AMP DSP' : '6-STRING ACOUSTIC STEEL DSP'}
          </span>

          {isBass ? (
            [
              { id: 'finger', l: '핑거 딥 베이스' },
              { id: 'pick', l: '픽 어택 베이스' },
              { id: 'slap', l: '슬랩 펑크 베이스' }
            ].map((s) => (
              <button key={s.id} type="button" onClick={() => setPlayStyle(s.id)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${playStyle === s.id ? th.btnAccent : th.btnNeutral}`}>
                {s.l}
              </button>
            ))
          ) : isElectric ? (
            [
              { id: 'crunch', l: '워십 크런치' },
              { id: 'drive', l: '풀 드라이브' },
              { id: 'swell', l: '크레센도 스웰' }
            ].map((s) => (
              <button key={s.id} type="button" onClick={() => setPlayStyle(s.id)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${playStyle === s.id ? th.btnAccent : th.btnNeutral}`}>
                {s.l}
              </button>
            ))
          ) : (
            [
              { id: 'down', l: '다운 스트럼' },
              { id: 'up', l: '업 스트럼' },
              { id: 'arp', l: '핑거 아르페지오' }
            ].map((s) => (
              <button key={s.id} type="button" onClick={() => setPlayStyle(s.id)} className={`h-7 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${playStyle === s.id ? th.btnAccent : th.btnNeutral}`}>
                {s.l}
              </button>
            ))
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/40 font-mono text-[13px] font-black text-amber-300">
            NOW: {activeChordLabel}
          </span>
        </div>
      </div>

      {/* 2. 12키 전체 원터치 전환 바 + 10종 코드 퀄리티 빌더 (120+ 코드 즉시 연주!) */}
      <div className={`p-2.5 rounded-xl border space-y-2 ${th.subPanelBg}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[10.5px] font-mono font-bold text-amber-300">12-KEY INSTANT TRANSPOSE (120+ CHORD BANK)</span>
          <div className="flex items-center gap-1 overflow-x-auto">
            {NOTE_NAMES.map((kn, idx) => (
              <button
                key={kn}
                type="button"
                onClick={() => {
                  setKeyRootPc(idx);
                  const v = buildChordVoicing(idx, customQual);
                  fireInstrument(v);
                }}
                className={`w-7 h-7 rounded-md font-mono text-[11px] font-black cursor-pointer shrink-0 ${
                  keyRootPc === idx ? 'bg-amber-400 text-slate-950' : 'bg-white/[0.06] text-slate-300 hover:bg-white/15'
                }`}
              >
                {kn}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          <span className={`text-[10px] font-mono shrink-0 mr-1 ${th.textMuted}`}>퀄리티:</span>
          {CHORD_QUALITIES.map((q) => (
            <button
              key={q.id || 'maj'}
              type="button"
              onClick={() => {
                setCustomQual(q.id);
                const v = buildChordVoicing(keyRootPc, q.id);
                fireInstrument(v);
              }}
              className={`h-6 px-2 rounded-md font-mono text-[10.5px] font-bold shrink-0 cursor-pointer ${
                customQual === q.id ? 'bg-sky-400 text-slate-950' : 'bg-white/[0.06] text-slate-300 hover:bg-white/15'
              }`}
            >
              {NOTE_NAMES[keyRootPc]}{q.id}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 12개 풀 워십 코드 패드 그리드 (기존 4개 -> 12개 한눈에 꽉 차게 배치!) */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {worship12Pads.map((pad) => {
          const isAct = activeChordLabel === pad.label;
          return (
            <button
              key={`${pad.deg}_${pad.label}`}
              type="button"
              onPointerDown={() => fireInstrument(pad)}
              className={`h-14 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-all active:scale-95 ${
                isAct
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                  : 'bg-white/[0.06] border-white/10 text-white hover:bg-white/15'
              }`}
            >
              <span className="font-mono text-[15px] font-black leading-tight">{pad.label}</span>
              <span className={`text-[9.5px] font-mono font-bold ${isAct ? 'text-slate-800' : 'text-slate-400'}`}>
                {pad.deg} · {isBass ? 'BASS' : isElectric ? 'ELEC' : 'STRUM'}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. 연속 위/아래 긁기(Continuous Swipe Strum) 인터랙티브 현 패드 */}
      {(() => {
        const stringList = isBass
          ? [
              { name: 'G2', midi: activeVoicing.bassRoot + 12, thick: 2.4 },
              { name: 'D2', midi: activeVoicing.bassRoot + 7, thick: 3.2 },
              { name: 'A1', midi: activeVoicing.bassRoot + 5, thick: 4.0 },
              { name: 'E1', midi: activeVoicing.bassRoot, thick: 5.0 }
            ]
          : [
              { name: 'e', midi: activeVoicing.guitarNotes[5] || 64, thick: 1.4 },
              { name: 'B', midi: activeVoicing.guitarNotes[4] || 59, thick: 1.8 },
              { name: 'G', midi: activeVoicing.guitarNotes[3] || 55, thick: 2.2 },
              { name: 'D', midi: activeVoicing.guitarNotes[2] || 50, thick: 2.8 },
              { name: 'A', midi: activeVoicing.guitarNotes[1] || 45, thick: 3.4 },
              { name: 'E', midi: activeVoicing.guitarNotes[0] || 40, thick: 4.2 }
            ];
        const handleStrumPointer = (e, isDown = false) => {
          const el = strumPadRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
          const idx = Math.max(0, Math.min(stringList.length - 1, Math.floor(relY * stringList.length)));
          if (isDown || idx !== lastStrumIdxRef.current) {
            lastStrumIdxRef.current = idx;
            pluckSingleString(stringList[idx], idx);
          }
        };
        return (
          <div className="rounded-xl bg-gradient-to-b from-[#231914] to-[#110C09] border border-amber-500/25 p-3 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-amber-200/80">
              <span>{isBass ? '4-STRING BASS NECK (터치 또는 위아래 드래그 연주)' : '6-STRING CONTINUOUS STRUM PAD (위↔아래로 긁으면 리얼 스트럼 · 천천히 훑으면 아르페지오!)'}</span>
              <span>BPM {bpm}</span>
            </div>
            <div
              ref={strumPadRef}
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                strummingRef.current = true;
                handleStrumPointer(e, true);
              }}
              onPointerMove={(e) => {
                if (!strummingRef.current) return;
                handleStrumPointer(e, false);
              }}
              onPointerUp={() => { strummingRef.current = false; lastStrumIdxRef.current = -1; }}
              onPointerCancel={() => { strummingRef.current = false; lastStrumIdxRef.current = -1; }}
              className="space-y-2.5 py-1.5 cursor-ns-resize"
            >
              {stringList.map((st, idx) => {
                const isVib = Boolean(vibString[idx]);
                return (
                  <div key={st.name} className="w-full h-5 flex items-center gap-2.5 pointer-events-none">
                    <span className="w-6 font-mono text-[10.5px] font-bold text-amber-300 text-right">{st.name}</span>
                    <div
                      className="flex-1 rounded-full transition-all duration-75"
                      style={{
                        height: `${isVib ? st.thick + 2.5 : st.thick}px`,
                        boxShadow: isVib ? '0 0 14px rgba(251,191,36,0.9)' : 'none',
                        background: isBass
                          ? 'linear-gradient(90deg, #818CF8, #C7D2FE, #6366F1)'
                          : isElectric
                          ? 'linear-gradient(90deg, #C084FC, #F5D0FE, #A855F7)'
                          : 'linear-gradient(90deg, #F59E0B, #FEF3C7, #D97706)'
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
