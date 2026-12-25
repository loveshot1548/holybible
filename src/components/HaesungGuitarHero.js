// src/components/HaesungGuitarHero.js
// Interactive Guitar Rhythm Highway + Scrolling 6-String TAB + Floating Chord Diagram + Custom Chord Progression Builder
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Play, Pause, Plus, Trash2, RotateCcw } from 'lucide-react';
import { audioEngine, SHARP_NAMES } from './HaesungAudioEngine';

// Standard Guitar Tuning MIDI: E2(40), A2(45), D3(50), G3(55), B3(59), E4(64)
const STRING_OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // index 0 = Low E (6th), index 5 = High e (1st)
const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'];

// Official Worship Guitar Chord Library (frets: [6th(E), 5th(A), 4th(D), 3rd(G), 2nd(B), 1st(e)], -1 = mute)
export const GUITAR_CHORD_LIB = {
  C:     { name: 'C',     frets: [-1, 3, 2, 0, 1, 0] },
  Cadd9: { name: 'Cadd9', frets: [-1, 3, 2, 0, 3, 3] },
  D:     { name: 'D',     frets: [-1, -1, 0, 2, 3, 2] },
  Dsus4: { name: 'Dsus4', frets: [-1, -1, 0, 2, 3, 3] },
  Dm:    { name: 'Dm',    frets: [-1, -1, 0, 2, 3, 1] },
  E:     { name: 'E',     frets: [0, 2, 2, 1, 0, 0] },
  Em:    { name: 'Em',    frets: [0, 2, 2, 0, 0, 0] },
  Em7:   { name: 'Em7',   frets: [0, 2, 2, 0, 3, 3] },
  F:     { name: 'F',     frets: [1, 3, 3, 2, 1, 1] },
  Fmaj7: { name: 'Fmaj7', frets: [-1, -1, 3, 2, 1, 0] },
  G:     { name: 'G',     frets: [3, 2, 0, 0, 0, 3] },
  'G/B': { name: 'G/B',   frets: [-1, 2, 0, 0, 3, 3] },
  A:     { name: 'A',     frets: [-1, 0, 2, 2, 2, 0] },
  Am:    { name: 'Am',    frets: [-1, 0, 2, 2, 1, 0] },
  Am7:   { name: 'Am7',   frets: [-1, 0, 2, 0, 1, 0] },
  Bm:    { name: 'Bm',    frets: [-1, 2, 4, 4, 3, 2] },
  'F#m': { name: 'F#m',   frets: [2, 4, 4, 2, 2, 2] },
  Bb:    { name: 'Bb',    frets: [-1, 1, 3, 3, 3, 1] }
};

export const WORSHIP_PROGRESSIONS = [
  { id: 'g_worship', label: 'Key G 워십 정석', chords: ['G', 'D', 'Em7', 'Cadd9'] },
  { id: 'c_grace', label: 'Key C 은혜 발라드', chords: ['C', 'G/B', 'Am7', 'Fmaj7'] },
  { id: 'd_praise', label: 'Key D 찬양 드라이브', chords: ['D', 'A', 'Bm', 'G'] },
  { id: 'e_modern', label: 'Key E 모던 워십', chords: ['E', 'A', 'F#m', 'E'] }
];

// Floating Mini Chord Diagram (Matching Screenshot 1's clean dark chord card!)
function ChordDiagramCard({ chordName, capo = 0 }) {
  const def = GUITAR_CHORD_LIB[chordName] || GUITAR_CHORD_LIB.C;
  const frets = def.frets;
  const played = frets.filter((f) => f > 0);
  const minFret = played.length > 0 ? Math.min(...played) : 1;
  const baseFret = minFret > 3 ? minFret : 1;

  return (
    <div className="px-3 py-2 rounded-2xl bg-[#101218]/92 border border-amber-300/35 backdrop-blur-md shadow-2xl flex items-center gap-3 select-none">
      <div>
        <div className="text-[9.5px] font-mono uppercase tracking-widest text-amber-300/80">CHORD</div>
        <div className="text-[24px] font-black text-white leading-none mt-0.5">{def.name}</div>
        {capo > 0 && <div className="text-[9.5px] font-mono text-emerald-300 mt-1">CAPO {capo}</div>}
      </div>
      <svg viewBox="0 0 74 68" className="w-[68px] h-[62px] shrink-0">
        {/* Top Nut or Base Fret Indicator */}
        <line x1="12" y1="14" x2="62" y2="14" stroke={baseFret === 1 ? '#FDE68A' : '#64748B'} strokeWidth={baseFret === 1 ? '3' : '1.4'} />
        {baseFret > 1 && <text x="3" y="24" fill="#94A3B8" fontSize="8" fontFamily="monospace">{baseFret}</text>}
        {/* 4 Fret Rows */}
        {[1, 2, 3, 4].map((r) => (
          <line key={r} x1="12" y1={14 + r * 12} x2="62" y2={14 + r * 12} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        ))}
        {/* 6 Strings */}
        {[0, 1, 2, 3, 4, 5].map((s) => {
          const sx = 12 + s * 10;
          const fr = frets[s];
          return (
            <g key={s}>
              <line x1={sx} y1="14" x2={sx} y2="62" stroke="rgba(255,255,255,0.38)" strokeWidth={1.6 - s * 0.14} />
              {fr === -1 && (
                <text x={sx} y="9" textAnchor="middle" fill="#F43F5E" fontSize="8.5" fontWeight="900">×</text>
              )}
              {fr === 0 && (
                <circle cx={sx} cy="6.5" r="3" fill="none" stroke="#E2E8F0" strokeWidth="1.2" />
              )}
              {fr > 0 && (
                <circle
                  cx={sx}
                  cy={14 + (fr - baseFret + 0.5) * 12}
                  r="4.2"
                  fill="#F59E0B"
                  stroke="#FFFBEB"
                  strokeWidth="1.2"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function HaesungGuitarHero({
  bpm = 76,
  isGlobalPlaying = false,
  onUserPlayTrigger = null
}) {
  const [tone, setTone] = useState('acoustic'); // 'acoustic' | 'electric' | 'nylon'
  const [playStyle, setPlayStyle] = useState('strum'); // 'strum' | 'arp' | 'rhythm'
  const [capo, setCapo] = useState(0);
  const [progression, setProgression] = useState(['G', 'D', 'Em7', 'Cadd9']);
  const [activeChordIdx, setActiveChordIdx] = useState(0);
  const [heroPlaying, setHeroPlaying] = useState(false);
  const [beatPhase, setBeatPhase] = useState(0); // continuous beat counter (0 .. progression.length * 4)
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hitFlash, setHitFlash] = useState('');
  const [activeFretFlash, setActiveFretFlash] = useState(null); // { sIdx, fret }
  const [addChordPick, setAddChordPick] = useState('C');

  const lastAutoBeatRef = useRef(-1);
  const rafRef = useRef(0);
  const lastFrameTsRef = useRef(0);

  const activeChordName = progression[activeChordIdx % Math.max(1, progression.length)] || 'G';
  const activeChordDef = GUITAR_CHORD_LIB[activeChordName] || GUITAR_CHORD_LIB.G;

  const getChordMidis = useCallback((chordName) => {
    const def = GUITAR_CHORD_LIB[chordName] || GUITAR_CHORD_LIB.G;
    const out = [];
    def.frets.forEach((f, sIdx) => {
      if (f >= 0) out.push(STRING_OPEN_MIDI[sIdx] + f + capo);
    });
    return out;
  }, [capo]);

  const strumCurrentChord = useCallback((chordName = activeChordName, dir = 'down') => {
    const midis = getChordMidis(chordName);
    audioEngine.strumGuitarChord(midis, dir, tone, 0.88);
    if (typeof onUserPlayTrigger === 'function') onUserPlayTrigger();
  }, [activeChordName, getChordMidis, tone, onUserPlayTrigger]);

  // Continuous Rhythm Highway & Scrolling TAB Animation Loop
  useEffect(() => {
    if (!heroPlaying && !isGlobalPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastAutoBeatRef.current = -1;
      return undefined;
    }

    lastFrameTsRef.current = performance.now();
    const totalBeats = Math.max(4, progression.length * 4);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;
      const beatsPerSec = bpm / 60;

      setBeatPhase((prev) => {
        const next = (prev + dt * beatsPerSec) % totalBeats;
        const curBeatInt = Math.floor(next);
        const cIdx = Math.floor(curBeatInt / 4) % Math.max(1, progression.length);
        setActiveChordIdx(cIdx);

        if (curBeatInt !== lastAutoBeatRef.current) {
          lastAutoBeatRef.current = curBeatInt;
          const chordNm = progression[cIdx] || 'G';
          const beatInBar = curBeatInt % 4;
          if (playStyle === 'strum') {
            if (beatInBar === 0) strumCurrentChord(chordNm, 'down');
            else if (beatInBar === 2) strumCurrentChord(chordNm, 'up');
          } else if (playStyle === 'arp') {
            const midis = getChordMidis(chordNm);
            if (midis.length > 0) {
              const note = midis[beatInBar % midis.length];
              audioEngine.playGuitarString(note, 0.82, tone, 0);
              const hi = midis[(beatInBar + 2) % midis.length];
              audioEngine.playGuitarString(hi, 0.72, tone, (60 / bpm) * 0.5);
            }
          }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [heroPlaying, isGlobalPlaying, bpm, progression, playStyle, strumCurrentChord, getChordMidis, tone]);

  // Rhythm Game Hit Judge (when user hits STRUM / Spacebar on beat!)
  const handleRhythmHit = useCallback((dir = 'down') => {
    strumCurrentChord(activeChordName, dir);
    if (!heroPlaying && !isGlobalPlaying) return;
    const distToBeat = Math.min(beatPhase % 1, 1 - (beatPhase % 1));
    if (distToBeat <= 0.22) {
      setScore((s) => s + 100 + combo * 10);
      setCombo((c) => c + 1);
      setHitFlash('PERFECT');
    } else if (distToBeat <= 0.38) {
      setScore((s) => s + 50);
      setCombo((c) => c + 1);
      setHitFlash('GOOD');
    } else {
      setCombo(0);
      setHitFlash('EARLY/LATE');
    }
    setTimeout(() => setHitFlash(''), 420);
  }, [strumCurrentChord, activeChordName, heroPlaying, isGlobalPlaying, beatPhase, combo]);

  // Direct fret tap on realistic rosewood neck
  const handleTapFret = (sIdx, fret) => {
    const midi = STRING_OPEN_MIDI[sIdx] + fret + capo;
    audioEngine.playGuitarString(midi, 0.9, tone, 0);
    setActiveFretFlash({ sIdx, fret });
    setTimeout(() => setActiveFretFlash(null), 260);
    if (typeof onUserPlayTrigger === 'function') onUserPlayTrigger();
  };

  // Build upcoming notes for Scrolling TAB strip
  const tabEvents = useMemo(() => {
    const list = [];
    progression.forEach((ch, barIdx) => {
      const def = GUITAR_CHORD_LIB[ch] || GUITAR_CHORD_LIB.G;
      def.frets.forEach((f, sIdx) => {
        if (f >= 0) {
          list.push({ id: `${barIdx}_${sIdx}_0`, beat: barIdx * 4 + (sIdx * 0.12), sIdx, fret: f, chord: ch });
          list.push({ id: `${barIdx}_${sIdx}_2`, beat: barIdx * 4 + 2 + ((5 - sIdx) * 0.1), sIdx, fret: f, chord: ch });
        }
      });
    });
    return list;
  }, [progression]);

  const fretNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const inlayFrets = new Set([3, 5, 7, 9, 12]);
  const totalBeats = Math.max(4, progression.length * 4);

  return (
    <div className="space-y-3 w-full select-none">
      {/* 1. 상단 기타 컨트롤 & 코드 진행 편집기 */}
      <div className="p-3 rounded-2xl bg-[#141720] border border-white/10 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setHeroPlaying((v) => !v)}
              className={`h-8 px-3.5 rounded-xl font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer ${
                heroPlaying ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {heroPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{heroPlaying ? '정지' : '리듬 플레이'}</span>
            </button>

            <div className="inline-flex p-0.5 rounded-xl bg-black/50 border border-white/10 text-[11px] font-bold">
              {[
                { id: 'acoustic', label: '어쿠스틱' },
                { id: 'electric', label: '워십 일렉' },
                { id: 'nylon', label: '나일론' }
              ].map((tn) => (
                <button
                  key={tn.id}
                  type="button"
                  onClick={() => setTone(tn.id)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${tone === tn.id ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  {tn.label}
                </button>
              ))}
            </div>

            <div className="inline-flex p-0.5 rounded-xl bg-black/50 border border-white/10 text-[11px] font-bold">
              {[
                { id: 'strum', label: '오토 스트럼' },
                { id: 'arp', label: '아르페지오' },
                { id: 'rhythm', label: '리듬게임(직접치기)' }
              ].map((md) => (
                <button
                  key={md.id}
                  type="button"
                  onClick={() => setPlayStyle(md.id)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${playStyle === md.id ? 'bg-sky-400 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  {md.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono">
            <label className="inline-flex items-center gap-1.5 text-slate-300 font-bold">
              <span>CAPO</span>
              <select
                value={capo}
                onChange={(e) => setCapo(Number(e.target.value))}
                className="h-7 px-2 rounded-lg bg-black/60 border border-white/15 text-amber-300 font-black outline-none"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => <option key={c} value={c}>{c === 0 ? 'OFF' : `+${c} (${SHARP_NAMES[c]})`}</option>)}
              </select>
            </label>
            <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-amber-300 font-black">
              SCORE {score} · {combo}x
            </span>
          </div>
        </div>

        {/* 코드 진행 프리셋 & 커스텀 코드 추가 바 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {WORSHIP_PROGRESSIONS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => { setProgression(wp.chords); setActiveChordIdx(0); setBeatPhase(0); }}
              className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10.5px] font-bold text-slate-200 cursor-pointer"
            >
              {wp.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <select
              value={addChordPick}
              onChange={(e) => setAddChordPick(e.target.value)}
              className="h-7 px-2 rounded-lg bg-black/60 border border-white/15 text-[11px] font-black text-white outline-none"
            >
              {Object.keys(GUITAR_CHORD_LIB).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setProgression((p) => [...p, addChordPick])}
              className="h-7 px-2.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> 코드 추가
            </button>
            <button
              type="button"
              onClick={() => { setScore(0); setCombo(0); setBeatPhase(0); }}
              className="h-7 w-7 rounded-lg bg-white/5 border border-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
              title="점수 초기화"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 현재 곡의 코드 진행 칩 (클릭 즉시 스트럼 / 삭제 가능) */}
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pt-0.5">
          {progression.map((ch, idx) => {
            const isCur = idx === activeChordIdx;
            return (
              <div
                key={`${ch}_${idx}`}
                className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 shrink-0 transition-all ${
                  isCur
                    ? 'bg-amber-400 text-slate-950 border-white font-black shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                    : 'bg-black/45 border-white/10 text-slate-200 font-bold'
                }`}
              >
                <button
                  type="button"
                  onClick={() => { setActiveChordIdx(idx); setBeatPhase(idx * 4); strumCurrentChord(ch, 'down'); }}
                  className="text-[12.5px] cursor-pointer"
                >
                  {idx + 1}. {ch}
                </button>
                {progression.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setProgression((prev) => prev.filter((_, i) => i !== idx))}
                    className={`opacity-60 hover:opacity-100 cursor-pointer ${isCur ? 'text-slate-900' : 'text-rose-400'}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 상단 6줄 스크롤링 TAB 악보 레인 (IMG_4884 스타일!) */}
      <div className="relative rounded-2xl bg-[#101218] border border-white/12 overflow-hidden h-[112px]">
        {/* 왼쪽 현 이름 e B G D A E */}
        <div className="absolute left-0 top-0 bottom-0 w-7 bg-[#0A0C10] border-r border-white/10 z-20 flex flex-col justify-around py-2 items-center font-mono text-[10px] font-black text-amber-300">
          {[5, 4, 3, 2, 1, 0].map((sIdx) => <span key={sIdx}>{STRING_LABELS[sIdx]}</span>)}
        </div>

        {/* 6줄 수평 기타 현 */}
        <div className="absolute inset-y-2 left-7 right-0 flex flex-col justify-around pointer-events-none">
          {[5, 4, 3, 2, 1, 0].map((sIdx) => (
            <div key={sIdx} className="w-full bg-white/20" style={{ height: `${1 + (5 - sIdx) * 0.22}px` }} />
          ))}
        </div>

        {/* 골드 플레이헤드 바 */}
        <div className="absolute top-0 bottom-0 left-[24%] w-[2px] bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)] z-20 pointer-events-none">
          <span className="block w-3 h-1.5 rounded-full bg-amber-300 -ml-[5px] mt-0.5" />
        </div>

        {/* 스크롤되는 TAB 프렛 넘버 */}
        <div className="absolute inset-y-2 left-7 right-0 overflow-hidden pointer-events-none">
          {tabEvents.map((ev) => {
            let delta = ev.beat - beatPhase;
            if (delta < -2) delta += totalBeats;
            if (delta < -1.8 || delta > 8.5) return null;
            const leftPct = 22 + delta * 11;
            const topPct = ((5 - ev.sIdx) / 5) * 84 + 8;
            const nearHit = Math.abs(delta) < 0.28;
            return (
              <span
                key={ev.id}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-1 rounded font-mono text-[10.5px] font-black transition-transform ${
                  nearHit ? 'bg-amber-400 text-slate-950 scale-125 shadow' : 'bg-[#101218] text-white'
                }`}
              >
                {ev.fret}
              </span>
            );
          })}
        </div>
      </div>

      {/* 3. 로즈우드 6줄 인터랙티브 프렛보드 + 플로팅 코드 다이어그램 + 리듬 스트럼 패드 */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/25 bg-gradient-to-b from-[#1E1410] via-[#2A1B14] to-[#170F0C] p-3 sm:p-4 shadow-2xl">
        {/* 우상단 플로팅 코드 박스 (IMG_4884 스타일) */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <ChordDiagramCard chordName={activeChordName} capo={capo} />

          <div className="flex items-center gap-2">
            {hitFlash && (
              <span className={`px-3 py-1 rounded-full font-black text-[12px] tracking-wider animate-bounce ${
                hitFlash === 'PERFECT' ? 'bg-emerald-400 text-slate-950' : hitFlash === 'GOOD' ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white'
              }`}>
                {hitFlash}!
              </span>
            )}
            <button
              type="button"
              onPointerDown={() => handleRhythmHit('down')}
              className="h-12 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-[13px] shadow-[0_0_24px_rgba(245,158,11,0.45)] active:scale-95 transition-all cursor-pointer"
            >
              ▼ DOWN STRUM
            </button>
            <button
              type="button"
              onPointerDown={() => handleRhythmHit('up')}
              className="h-12 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black text-[12.5px] active:scale-95 transition-all cursor-pointer"
            >
              ▲ UP
            </button>
          </div>
        </div>

        {/* 가로 로즈우드 지판 (1~12 프렛, 모든 기기에서 직관적 터치/연주!) */}
        <div className="overflow-x-auto hide-scrollbar">
          <div className="min-w-[680px] relative rounded-xl bg-gradient-to-r from-[#241610] via-[#2F1D15] to-[#20130E] border-y-[3px] border-[#C99B6B]/60 shadow-inner">
            {/* 상단 프렛 번호 */}
            <div className="grid grid-cols-[44px_repeat(12,minmax(0,1fr))] border-b border-white/10 bg-black/35 text-center font-mono text-[10px] font-bold text-amber-200/75 py-1">
              <span>OPEN</span>
              {fretNumbers.map((f) => <span key={f}>{f}</span>)}
            </div>

            {/* 6개 기타 현 + 12개 메탈릭 프렛 */}
            <div className="relative py-2">
              {/* 메탈릭 프렛 바 & 진주 포지션 인레이 */}
              <div className="absolute inset-0 grid grid-cols-[44px_repeat(12,minmax(0,1fr))] pointer-events-none">
                <div className="border-r-[3px] border-[#FDE68A]/85 bg-black/25" />
                {fretNumbers.map((f) => (
                  <div key={f} className="border-r border-slate-300/40 relative flex items-center justify-center">
                    {inlayFrets.has(f) && (
                      f === 12 ? (
                        <div className="flex flex-col gap-10">
                          <span className="w-3 h-3 rounded-full bg-[#F5F3EE]/70 shadow" />
                          <span className="w-3 h-3 rounded-full bg-[#F5F3EE]/70 shadow" />
                        </div>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full bg-[#F5F3EE]/65 shadow" />
                      )
                    )}
                  </div>
                ))}
              </div>

              {/* 6개 현 행 (위=High e, 아래=Low E) */}
              {[5, 4, 3, 2, 1, 0].map((sIdx) => {
                const chordFret = activeChordDef.frets[sIdx];
                return (
                  <div key={sIdx} className="relative h-8 grid grid-cols-[44px_repeat(12,minmax(0,1fr))] items-center">
                    {/* 메탈 기타 줄 */}
                    <div
                      style={{ height: `${1.2 + (5 - sIdx) * 0.42}px` }}
                      className="absolute left-0 right-0 top-1/2 -translate-y-1/2 bg-gradient-to-b from-slate-100 via-amber-100/80 to-slate-400/70 shadow-xs pointer-events-none"
                    />
                    {[0, ...fretNumbers].map((f) => {
                      const isChordPos = chordFret === f;
                      const isFlashing = activeFretFlash?.sIdx === sIdx && activeFretFlash?.fret === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onPointerDown={() => handleTapFret(sIdx, f)}
                          className="relative z-10 h-full flex items-center justify-center cursor-pointer group"
                          title={`${STRING_LABELS[sIdx]}현 ${f}프렛`}
                        >
                          {(isChordPos || isFlashing) ? (
                            <span
                              className={`w-6 h-6 rounded-full font-mono text-[10.5px] font-black flex items-center justify-center transition-transform ${
                                isFlashing
                                  ? 'bg-emerald-400 text-slate-950 scale-125 shadow-[0_0_16px_#34D399]'
                                  : 'bg-amber-400/95 text-slate-950 ring-2 ring-white shadow-[0_0_14px_rgba(251,191,36,0.85)]'
                              }`}
                            >
                              {f === 0 ? 'O' : f}
                            </span>
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-white/0 group-hover:bg-white/25 transition-colors" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
