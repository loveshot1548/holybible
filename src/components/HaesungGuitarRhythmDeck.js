// src/components/HaesungGuitarRhythmDeck.js
// Haesung Guitar Mania Pro — Organic 6-String Continuous Slice/Strum Pad · 16-Step Rhythmic Strum Sequencer
// Scrolling 6-String TAB · Floating Chord Diagram · Interactive Rosewood Fretboard (Wired to WorshipAudioEngine HD Samples)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Play, Pause, Plus, Trash2, RotateCcw } from 'lucide-react';
import { NOTE_NAMES } from '../audio/WorshipAudioEngine';

const STRING_OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // 6th(E2) .. 1st(E4)
const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'];

export const GUITAR_CHORD_SHAPES = {
  C:     { name: 'C',     deg: 'I',    frets: [-1, 3, 2, 0, 1, 0] },
  Cadd9: { name: 'Cadd9', deg: 'IV',   frets: [-1, 3, 2, 0, 3, 3] },
  D:     { name: 'D',     deg: 'V',    frets: [-1, -1, 0, 2, 3, 2] },
  Dsus4: { name: 'Dsus4', deg: 'V',    frets: [-1, -1, 0, 2, 3, 3] },
  Dm:    { name: 'Dm',    deg: 'ii',   frets: [-1, -1, 0, 2, 3, 1] },
  E:     { name: 'E',     deg: 'I',    frets: [0, 2, 2, 1, 0, 0] },
  Em:    { name: 'Em',    deg: 'vi',   frets: [0, 2, 2, 0, 0, 0] },
  Em7:   { name: 'Em7',   deg: 'vi',   frets: [0, 2, 2, 0, 3, 3] },
  F:     { name: 'F',     deg: 'IV',   frets: [1, 3, 3, 2, 1, 1] },
  Fmaj7: { name: 'Fmaj7', deg: 'IV',   frets: [-1, -1, 3, 2, 1, 0] },
  G:     { name: 'G',     deg: 'I',    frets: [3, 2, 0, 0, 0, 3] },
  'G/B': { name: 'G/B',   deg: 'V',    frets: [-1, 2, 0, 0, 3, 3] },
  A:     { name: 'A',     deg: 'V',    frets: [-1, 0, 2, 2, 2, 0] },
  Am:    { name: 'Am',    deg: 'vi',   frets: [-1, 0, 2, 2, 1, 0] },
  Am7:   { name: 'Am7',   deg: 'vi',   frets: [-1, 0, 2, 0, 1, 0] },
  Bm:    { name: 'Bm',    deg: 'vi',   frets: [-1, 2, 4, 4, 3, 2] },
  'F#m': { name: 'F#m',   deg: 'vi',   frets: [2, 4, 4, 2, 2, 2] },
  Bb:    { name: 'Bb',    deg: 'IV',   frets: [-1, 1, 3, 3, 3, 1] }
};

const QUICK_PROGRESSIONS = [
  { id: 'g_wor', label: 'Key G 정석', chords: ['G', 'D', 'Em7', 'Cadd9'] },
  { id: 'c_bal', label: 'Key C 발라드', chords: ['C', 'G/B', 'Am7', 'Fmaj7'] },
  { id: 'd_drv', label: 'Key D 찬양', chords: ['D', 'A', 'Bm', 'G'] },
  { id: 'e_mod', label: 'Key E 모던', chords: ['E', 'A', 'F#m', 'E'] }
];

// 16-Step Rhythmic Strum Patterns: D=Down, U=Up, X=Palm-Mute Chuck, A=Arp, -=Rest
const STRUM_PATTERNS = [
  { id: 'calypso', label: '칼립소 8비트', steps: ['D','-','-','-', 'D','-','U','-', '-','-','U','-', 'D','-','U','-'] },
  { id: 'modern16', label: '모던워십 16비트', steps: ['D','-','U','-', 'X','-','U','D', '-','U','D','-', 'X','-','U','U'] },
  { id: 'ballad_arp', label: '발라드 아르페지오', steps: ['D','-','A','-', 'A','-','A','-', 'U','-','A','-', 'A','-','A','-'] },
  { id: 'funk_chuck', label: '펑키 리듬 척킹', steps: ['D','X','U','X', 'D','-','U','X', 'X','U','D','X', 'U','-','D','U'] },
  { id: 'praise_drive', label: '찬양 풀드라이브', steps: ['D','-','D','U', 'D','-','D','U', 'D','-','D','U', 'D','U','D','U'] }
];

const STEP_CYCLE = ['-', 'D', 'U', 'X', 'A'];

function FloatingChordBox({ chordName, capo = 0 }) {
  const def = GUITAR_CHORD_SHAPES[chordName] || GUITAR_CHORD_SHAPES.C;
  const frets = def.frets;
  const pos = frets.filter((f) => f > 0);
  const minF = pos.length ? Math.min(...pos) : 1;
  const baseFret = minF > 3 ? minF : 1;

  return (
    <div className="px-3 py-2 rounded-2xl bg-[#101218]/95 border border-amber-300/35 shadow-2xl flex items-center gap-3 select-none">
      <div>
        <div className="text-[9px] font-mono uppercase tracking-widest text-amber-300/80">CHORD</div>
        <div className="text-[22px] font-black text-white leading-none mt-0.5">{def.name}</div>
        {capo > 0 && <div className="text-[9px] font-mono text-emerald-300 mt-1">CAPO +{capo}</div>}
      </div>
      <svg viewBox="0 0 74 68" className="w-[64px] h-[58px] shrink-0">
        <line x1="12" y1="14" x2="62" y2="14" stroke={baseFret === 1 ? '#FDE68A' : '#64748B'} strokeWidth={baseFret === 1 ? '3' : '1.4'} />
        {baseFret > 1 && <text x="3" y="24" fill="#94A3B8" fontSize="8" fontFamily="monospace">{baseFret}</text>}
        {[1, 2, 3, 4].map((r) => (
          <line key={r} x1="12" y1={14 + r * 12} x2="62" y2={14 + r * 12} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        ))}
        {[0, 1, 2, 3, 4, 5].map((s) => {
          const sx = 12 + s * 10;
          const fr = frets[s];
          return (
            <g key={s}>
              <line x1={sx} y1="14" x2={sx} y2="62" stroke="rgba(255,255,255,0.38)" strokeWidth={1.6 - s * 0.14} />
              {fr === -1 && <text x={sx} y="9" textAnchor="middle" fill="#F43F5E" fontSize="8.5" fontWeight="900">×</text>}
              {fr === 0 && <circle cx={sx} cy="6.5" r="3" fill="none" stroke="#E2E8F0" strokeWidth="1.2" />}
              {fr > 0 && (
                <circle cx={sx} cy={14 + (fr - baseFret + 0.5) * 12} r="4.2" fill="#F59E0B" stroke="#FFFBEB" strokeWidth="1.2" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function HaesungGuitarRhythmDeck({
  instId = 'acoustic',
  bpm = 74,
  isGlobalPlaying = false,
  theme,
  onPlayNote,
  onStrumChord,
  onUserInstrumentActivity,
  onSyncProgressionToStudio
}) {
  const [playMode, setPlayMode] = useState('slice'); // 'slice' (Guitar Mania) | 'pattern' | 'rhythm'
  const [capo, setCapo] = useState(0);
  const [chords, setChords] = useState(['G', 'D', 'Em7', 'Cadd9']);
  const [activeIdx, setActiveIdx] = useState(0);
  const [deckPlaying, setDeckPlaying] = useState(false);
  const [beatPhase, setBeatPhase] = useState(0);
  const [curStep16, setCurStep16] = useState(-1);
  const [activePatternId, setActivePatternId] = useState(STRUM_PATTERNS[0].id);
  const [strumSteps, setStrumSteps] = useState([...STRUM_PATTERNS[0].steps]);
  const [palmMuteOn, setPalmMuteOn] = useState(false);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState('');
  const [flashFret, setFlashFret] = useState(null);
  const [vibratingStrings, setVibratingStrings] = useState({});
  const [pickChord, setPickChord] = useState('C');

  const strumPadRef = useRef(null);
  const activeSlicePointersRef = useRef(new Map());
  const lastStep16Ref = useRef(-1);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);

  const curChordName = chords[activeIdx % Math.max(1, chords.length)] || 'G';
  const curChordDef = GUITAR_CHORD_SHAPES[curChordName] || GUITAR_CHORD_SHAPES.G;
  const guitarInst = instId === 'electric' ? 'electric' : 'acoustic';

  const getChordMidis = useCallback((name = curChordName) => {
    const def = GUITAR_CHORD_SHAPES[name] || GUITAR_CHORD_SHAPES.G;
    const arr = [];
    def.frets.forEach((f, sIdx) => {
      if (f >= 0) arr.push({ sIdx, fret: f, midi: STRING_OPEN_MIDI[sIdx] + f + capo });
    });
    return arr;
  }, [curChordName, capo]);

  const pluckSingleString = useCallback((sIdx, velocity = 0.86) => {
    const def = GUITAR_CHORD_SHAPES[curChordName] || GUITAR_CHORD_SHAPES.G;
    const fret = def.frets[sIdx];
    if (fret < 0) return;
    const midi = STRING_OPEN_MIDI[sIdx] + fret + capo;
    const vel = palmMuteOn ? velocity * 0.42 : velocity;
    onPlayNote?.(midi, vel, guitarInst);
    onUserInstrumentActivity?.();
    const ts = Date.now();
    setVibratingStrings((prev) => ({ ...prev, [sIdx]: ts }));
    setTimeout(() => {
      setVibratingStrings((prev) => (prev[sIdx] === ts ? { ...prev, [sIdx]: 0 } : prev));
    }, 260);
  }, [curChordName, capo, palmMuteOn, onPlayNote, guitarInst, onUserInstrumentActivity]);

  const strumNamed = useCallback((name = curChordName, dir = 'down', isChuck = false) => {
    const items = getChordMidis(name);
    if (!items.length) return;
    if (isChuck || palmMuteOn) {
      items.slice(0, 3).forEach((it) => onPlayNote?.(it.midi, 0.36, guitarInst));
    } else if (typeof onStrumChord === 'function') {
      onStrumChord(guitarInst, items.map((x) => x.midi), dir);
    }
    const ts = Date.now();
    const vib = {};
    items.forEach((it) => { vib[it.sIdx] = ts; });
    setVibratingStrings(vib);
    setTimeout(() => setVibratingStrings({}), 240);
    onUserInstrumentActivity?.();
  }, [curChordName, getChordMidis, palmMuteOn, onPlayNote, onStrumChord, guitarInst, onUserInstrumentActivity]);

  const pluckPropsRef = useRef({ pluckSingleString });
  pluckPropsRef.current = { pluckSingleString };

  const resolveStringFromY = useCallback((clientY) => {
    const box = strumPadRef.current?.getBoundingClientRect();
    if (!box || box.height <= 0) return -1;
    const relY = Math.max(0, Math.min(0.999, (clientY - box.top) / box.height));
    return Math.min(5, Math.floor(relY * 6));
  }, []);

  const handleSliceStart = useCallback((id, clientY) => {
    const sIdx = resolveStringFromY(clientY);
    if (sIdx < 0) return;
    activeSlicePointersRef.current.set(id, sIdx);
    pluckPropsRef.current.pluckSingleString(sIdx, 0.9);
  }, [resolveStringFromY]);

  const handleSliceMove = useCallback((id, clientY) => {
    const prevS = activeSlicePointersRef.current.get(id);
    if (prevS === undefined) return;
    const curS = resolveStringFromY(clientY);
    if (curS < 0 || curS === prevS) return;
    activeSlicePointersRef.current.set(id, curS);
    const dir = curS > prevS ? 1 : -1;
    let step = 0;
    for (let s = prevS + dir; dir > 0 ? s <= curS : s >= curS; s += dir) {
      const targetS = s;
      const delay = step * 14;
      if (delay === 0) pluckPropsRef.current.pluckSingleString(targetS, 0.88);
      else setTimeout(() => pluckPropsRef.current.pluckSingleString(targetS, 0.85), delay);
      step++;
    }
  }, [resolveStringFromY]);

  const handleSliceEnd = useCallback((id) => {
    activeSlicePointersRef.current.delete(id);
  }, []);

  useEffect(() => {
    const el = strumPadRef.current;
    if (!el) return undefined;
    const onTS = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) handleSliceStart(`t_${e.changedTouches[i].identifier}`, e.changedTouches[i].clientY);
    };
    const onTM = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) handleSliceMove(`t_${e.changedTouches[i].identifier}`, e.changedTouches[i].clientY);
    };
    const onTE = (e) => {
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) handleSliceEnd(`t_${e.changedTouches[i].identifier}`);
    };
    el.addEventListener('touchstart', onTS, { passive: false });
    el.addEventListener('touchmove', onTM, { passive: false });
    el.addEventListener('touchend', onTE, { passive: false });
    el.addEventListener('touchcancel', onTE, { passive: false });
    return () => {
      el.removeEventListener('touchstart', onTS);
      el.removeEventListener('touchmove', onTM);
      el.removeEventListener('touchend', onTE);
      el.removeEventListener('touchcancel', onTE);
    };
  }, [handleSliceStart, handleSliceMove, handleSliceEnd]);

  useEffect(() => {
    if (!deckPlaying && !isGlobalPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastStep16Ref.current = -1;
      setCurStep16(-1);
      return undefined;
    }
    lastTsRef.current = performance.now();
    const totalBeats = Math.max(4, chords.length * 4);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTsRef.current) / 1000);
      lastTsRef.current = now;
      setBeatPhase((prev) => {
        const next = (prev + dt * (bpm / 60)) % totalBeats;
        const step16Total = Math.floor(next * 4);
        const stepInBar = step16Total % 16;
        const cIdx = Math.floor(next / 4) % Math.max(1, chords.length);
        setActiveIdx(cIdx);
        setCurStep16(stepInBar);

        if (step16Total !== lastStep16Ref.current) {
          lastStep16Ref.current = step16Total;
          if (playMode === 'pattern') {
            const sym = strumSteps[stepInBar] || '-';
            const chName = chords[cIdx] || 'G';
            if (sym === 'D') strumNamed(chName, 'down', false);
            else if (sym === 'U') strumNamed(chName, 'up', false);
            else if (sym === 'X') strumNamed(chName, 'down', true);
            else if (sym === 'A') {
              const items = getChordMidis(chName);
              if (items.length) {
                const pick = items[stepInBar % items.length];
                onPlayNote?.(pick.midi, 0.82, guitarInst);
              }
            }
          }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [deckPlaying, isGlobalPlaying, bpm, chords, playMode, strumSteps, strumNamed, getChordMidis, onPlayNote, guitarInst]);

  const handleRhythmStrum = (dir = 'down') => {
    strumNamed(curChordName, dir, false);
    if (!deckPlaying && !isGlobalPlaying) return;
    const dist = Math.min(beatPhase % 1, 1 - (beatPhase % 1));
    if (dist <= 0.24) {
      setScore((s) => s + 100 + combo * 10);
      setCombo((c) => c + 1);
      setJudge('PERFECT');
    } else if (dist <= 0.4) {
      setScore((s) => s + 50);
      setCombo((c) => c + 1);
      setJudge('GOOD');
    } else {
      setCombo(0);
      setJudge('MISS');
    }
    setTimeout(() => setJudge(''), 420);
  };

  const tabNotes = useMemo(() => {
    const arr = [];
    chords.forEach((ch, bIdx) => {
      const def = GUITAR_CHORD_SHAPES[ch] || GUITAR_CHORD_SHAPES.G;
      def.frets.forEach((f, sIdx) => {
        if (f >= 0) {
          arr.push({ id: `${bIdx}_${sIdx}_0`, beat: bIdx * 4 + sIdx * 0.11, sIdx, fret: f });
          arr.push({ id: `${bIdx}_${sIdx}_2`, beat: bIdx * 4 + 2 + (5 - sIdx) * 0.09, sIdx, fret: f });
        }
      });
    });
    return arr;
  }, [chords]);

  const fretNums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const inlays = new Set([3, 5, 7, 9, 12]);
  const totalBeats = Math.max(4, chords.length * 4);

  return (
    <div className="space-y-2.5 w-full select-none">
      {/* 1. 상단 컨트롤 & 모드 스위처 */}
      <div className={`p-2.5 rounded-xl border space-y-2 ${theme.subPanelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setDeckPlaying((v) => !v)}
              className={`h-7 px-3 rounded-lg font-black text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                deckPlaying ? 'bg-red-600 text-white' : 'bg-[#22C55E] text-black'
              }`}
            >
              {deckPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{deckPlaying ? '정지' : '리듬 플레이'}</span>
            </button>
            <div className={`inline-flex p-0.5 rounded-lg border text-[10px] font-bold ${theme.panelBg}`}>
              {[
                { id: 'slice', label: '자유 슬라이스(매니아)' },
                { id: 'pattern', label: '16스텝 리듬자동' },
                { id: 'rhythm', label: '리듬게임' }
              ].map((m) => (
                <button key={m.id} type="button" onClick={() => setPlayMode(m.id)} className={`px-2 py-0.5 rounded cursor-pointer ${playMode === m.id ? theme.btnAccent : theme.textMuted}`}>
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPalmMuteOn((v) => !v)}
              className={`h-7 px-2 rounded-lg border text-[10px] font-black cursor-pointer ${palmMuteOn ? 'bg-rose-500 text-white border-rose-400' : theme.btnNeutral}`}
            >
              팜뮤트 {palmMuteOn ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-mono">
            <select value={capo} onChange={(e) => setCapo(Number(e.target.value))} className={`h-7 px-1.5 rounded-lg border font-bold outline-none ${theme.inputBg}`}>
              {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => <option key={c} value={c}>{c === 0 ? 'CAPO OFF' : `CAPO +${c} (${NOTE_NAMES[c]})`}</option>)}
            </select>
            <span className={`px-2 py-1 rounded-lg border font-black ${theme.oledBg}`}>
              {score}pt · {combo}x
            </span>
          </div>
        </div>

        {/* 코드 프리셋 + 커스텀 코드 추가 */}
        <div className="flex flex-wrap items-center gap-1">
          {QUICK_PROGRESSIONS.map((qp) => (
            <button
              key={qp.id}
              type="button"
              onClick={() => { setChords(qp.chords); setActiveIdx(0); setBeatPhase(0); }}
              className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
            >
              {qp.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <select value={pickChord} onChange={(e) => setPickChord(e.target.value)} className={`h-6 px-1.5 rounded-md border text-[10.5px] font-bold outline-none ${theme.inputBg}`}>
              {Object.keys(GUITAR_CHORD_SHAPES).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <button type="button" onClick={() => setChords((p) => [...p, pickChord])} className={`h-6 px-2 rounded-md border text-[10px] font-black inline-flex items-center gap-0.5 cursor-pointer ${theme.btnAccent}`}>
              <Plus className="w-3 h-3" /> 코드
            </button>
            {typeof onSyncProgressionToStudio === 'function' && (
              <button
                type="button"
                onClick={() => onSyncProgressionToStudio(chords.slice(0, 4).map((c) => GUITAR_CHORD_SHAPES[c]?.deg || 'I'))}
                className={`h-6 px-2 rounded-md border text-[10px] font-bold cursor-pointer ${theme.btnNeutral}`}
              >
                믹서반영
              </button>
            )}
            <button type="button" onClick={() => { setScore(0); setCombo(0); setBeatPhase(0); }} className={`h-6 w-6 rounded-md border flex items-center justify-center cursor-pointer ${theme.btnNeutral}`} title="점수 초기화">
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. GUITAR MANIA 핵심: 좌측 원탭 코드 매트릭스 + 우측 6줄 연속 슬라이스 스트럼 패드 */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
        <div className={`md:col-span-5 p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${theme.subPanelBg}`}>
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-mono font-black text-amber-400">LEFT HAND · 1-TAP CHORDS</span>
            <span className="text-[9.5px] font-mono opacity-65">코드 선택 후 우측 줄 슬라이스</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 flex-1">
            {chords.map((ch, i) => {
              const isCur = i === activeIdx;
              return (
                <div
                  key={`${ch}_${i}`}
                  className={`rounded-xl border flex items-center justify-between px-2.5 py-2 transition-all ${isCur ? theme.btnAccent : theme.btnNeutral}`}
                >
                  <button
                    type="button"
                    style={{ touchAction: 'none' }}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setActiveIdx(i);
                      setBeatPhase(i * 4);
                      strumNamed(ch, 'down', false);
                    }}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <div className="text-[15px] font-mono font-black leading-none">{ch}</div>
                    <div className="text-[9px] font-mono opacity-75 mt-0.5">BAR {i + 1}</div>
                  </button>
                  {chords.length > 1 && (
                    <button type="button" onClick={() => setChords((p) => p.filter((_, x) => x !== i))} className="opacity-60 hover:opacity-100 p-1 cursor-pointer">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div
          ref={strumPadRef}
          style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            handleSliceStart(`p_${e.pointerId}`, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'touch') return;
            handleSliceMove(`p_${e.pointerId}`, e.clientY);
          }}
          onPointerUp={(e) => { if (e.pointerType !== 'touch') handleSliceEnd(`p_${e.pointerId}`); }}
          onPointerCancel={(e) => { if (e.pointerType !== 'touch') handleSliceEnd(`p_${e.pointerId}`); }}
          className="md:col-span-7 relative rounded-xl border-2 border-amber-400/45 bg-gradient-to-b from-[#161210] via-[#211813] to-[#120E0C] p-3 min-h-[168px] flex flex-col justify-between cursor-ns-resize overflow-hidden shadow-xl"
        >
          <div className="flex items-center justify-between pointer-events-none z-10">
            <span className="text-[10px] font-mono font-black text-amber-300 tracking-wider">
              RIGHT HAND · 6-STRING CONTINUOUS SLICE PAD (위↕아래 드래그)
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-400 text-black font-mono text-[10px] font-black">
              {curChordName}
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-around py-1.5 relative z-10 pointer-events-none">
            {[0, 1, 2, 3, 4, 5].map((sIdx) => {
              const fret = curChordDef.frets[sIdx];
              const isMuted = fret < 0;
              const isVib = Boolean(vibratingStrings[sIdx]);
              return (
                <div key={sIdx} className="flex items-center gap-2.5">
                  <span className={`w-5 text-center font-mono text-[10px] font-black ${isMuted ? 'text-rose-500/70' : isVib ? 'text-emerald-400 scale-125' : 'text-amber-300'}`}>
                    {isMuted ? '×' : STRING_LABELS[sIdx]}
                  </span>
                  <div className="flex-1 relative flex items-center">
                    <div
                      style={{
                        height: `${isVib ? 3.5 : 2.6 - sIdx * 0.25}px`,
                        boxShadow: isVib ? '0 0 14px #34D399' : 'none'
                      }}
                      className={`w-full rounded-full transition-all duration-75 ${
                        isMuted
                          ? 'bg-white/10 border-t border-dashed border-white/20'
                          : isVib
                          ? 'bg-emerald-300 scale-y-125'
                          : 'bg-gradient-to-r from-amber-200/75 via-white/90 to-amber-200/75'
                      }`}
                    />
                  </div>
                  <span className="w-7 text-right font-mono text-[9.5px] text-slate-400">
                    {isMuted ? 'MUTE' : `F${fret}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. 16-STEP RHYTHMIC STRUM SEQUENCER */}
      <div className={`p-2.5 rounded-xl border space-y-2 ${theme.subPanelBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[10.5px] font-mono font-black text-amber-400">16-STEP STRUM PATTERN (클릭: - / D / U / X / A)</span>
          <div className="flex items-center gap-1 overflow-x-auto no-sb">
            {STRUM_PATTERNS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setActivePatternId(sp.id);
                  setStrumSteps([...sp.steps]);
                  setPlayMode('pattern');
                }}
                className={`h-6 px-2 rounded-md border text-[9.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  activePatternId === sp.id ? theme.btnAccent : theme.btnNeutral
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}>
          {strumSteps.map((sym, idx) => {
            const isCur = curStep16 === idx;
            const col =
              sym === 'D' ? 'bg-amber-400 text-black border-amber-300' :
              sym === 'U' ? 'bg-sky-400 text-black border-sky-300' :
              sym === 'X' ? 'bg-rose-500 text-white border-rose-400' :
              sym === 'A' ? 'bg-emerald-400 text-black border-emerald-300' :
              'bg-black/40 text-slate-500 border-white/10';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const nextSym = STEP_CYCLE[(STEP_CYCLE.indexOf(sym) + 1) % STEP_CYCLE.length];
                  setStrumSteps((prev) => prev.map((v, i) => (i === idx ? nextSym : v)));
                }}
                className={`h-7 rounded-md border font-mono text-[10px] font-black cursor-pointer transition-all ${col} ${isCur ? 'ring-2 ring-white scale-105' : ''}`}
              >
                {sym}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 상단 6줄 스크롤링 TAB 하이웨이 */}
      <div className="relative rounded-xl bg-[#0D0F14] border border-white/15 overflow-hidden h-[88px]">
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-[#07090D] border-r border-white/10 z-20 flex flex-col justify-around py-1.5 items-center font-mono text-[9.5px] font-black text-amber-300">
          {[5, 4, 3, 2, 1, 0].map((s) => <span key={s}>{STRING_LABELS[s]}</span>)}
        </div>
        <div className="absolute inset-y-1.5 left-6 right-0 flex flex-col justify-around pointer-events-none">
          {[5, 4, 3, 2, 1, 0].map((s) => <div key={s} className="w-full bg-white/20" style={{ height: `${1 + (5 - s) * 0.2}px` }} />)}
        </div>
        <div className="absolute top-0 bottom-0 left-[22%] w-[2px] bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)] z-20 pointer-events-none" />
        <div className="absolute inset-y-1.5 left-6 right-0 overflow-hidden pointer-events-none">
          {tabNotes.map((ev) => {
            let delta = ev.beat - beatPhase;
            if (delta < -2) delta += totalBeats;
            if (delta < -1.6 || delta > 8.5) return null;
            const leftPct = 20 + delta * 11;
            const topPct = ((5 - ev.sIdx) / 5) * 84 + 8;
            const hot = Math.abs(delta) < 0.28;
            return (
              <span
                key={ev.id}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-1 rounded font-mono text-[10px] font-black ${
                  hot ? 'bg-amber-400 text-black scale-125' : 'bg-[#0D0F14] text-white'
                }`}
              >
                {ev.fret}
              </span>
            );
          })}
        </div>
      </div>

      {/* 5. 로즈우드 12프렛 넥 + 플로팅 코드 박스 + 퀵 스트럼 버튼 */}
      <div className="rounded-xl border border-amber-500/30 bg-gradient-to-b from-[#1E1410] via-[#2A1B14] to-[#170F0C] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FloatingChordBox chordName={curChordName} capo={capo} />
          <div className="flex items-center gap-1.5">
            {judge && (
              <span className={`px-2.5 py-1 rounded-full font-black text-[11px] ${
                judge === 'PERFECT' ? 'bg-emerald-400 text-black' : judge === 'GOOD' ? 'bg-amber-400 text-black' : 'bg-rose-500 text-white'
              }`}>
                {judge}!
              </span>
            )}
            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => { e.preventDefault(); handleRhythmStrum('down'); }}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-[12px] shadow-lg active:scale-95 cursor-pointer"
            >
              ▼ DOWN
            </button>
            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => { e.preventDefault(); handleRhythmStrum('up'); }}
              className="h-10 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black text-[11.5px] active:scale-95 cursor-pointer"
            >
              ▲ UP
            </button>
          </div>
        </div>

        <div className="overflow-x-auto no-sb">
          <div className="min-w-[600px] relative rounded-lg bg-gradient-to-r from-[#241610] via-[#2F1D15] to-[#20130E] border-y-2 border-[#C99B6B]/60">
            <div className="grid grid-cols-[38px_repeat(12,minmax(0,1fr))] border-b border-white/10 bg-black/35 text-center font-mono text-[9.5px] font-bold text-amber-200/80 py-1">
              <span>0</span>
              {fretNums.map((f) => <span key={f}>{f}</span>)}
            </div>
            <div className="relative py-1.5">
              <div className="absolute inset-0 grid grid-cols-[38px_repeat(12,minmax(0,1fr))] pointer-events-none">
                <div className="border-r-[3px] border-[#FDE68A]/85 bg-black/25" />
                {fretNums.map((f) => (
                  <div key={f} className="border-r border-slate-300/35 flex items-center justify-center">
                    {inlays.has(f) && (
                      f === 12 ? (
                        <div className="flex flex-col gap-8">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#F5F3EE]/65" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#F5F3EE]/65" />
                        </div>
                      ) : (
                        <span className="w-3 h-3 rounded-full bg-[#F5F3EE]/60" />
                      )
                    )}
                  </div>
                ))}
              </div>

              {[5, 4, 3, 2, 1, 0].map((sIdx) => {
                const targetF = curChordDef.frets[sIdx];
                return (
                  <div key={sIdx} className="relative h-7 grid grid-cols-[38px_repeat(12,minmax(0,1fr))] items-center">
                    <div style={{ height: `${1.1 + (5 - sIdx) * 0.38}px` }} className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-gradient-to-b from-slate-100 via-amber-100/75 to-slate-400/70 pointer-events-none" />
                    {[0, ...fretNums].map((f) => {
                      const isPos = targetF === f;
                      const isFl = flashFret?.sIdx === sIdx && flashFret?.f === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onPointerDown={(e) => {
                            e.preventDefault();
                            const midi = STRING_OPEN_MIDI[sIdx] + f + capo;
                            onPlayNote?.(midi, 0.88, guitarInst);
                            onUserInstrumentActivity?.();
                            setFlashFret({ sIdx, f });
                            setTimeout(() => setFlashFret(null), 220);
                          }}
                          className="relative z-10 h-full flex items-center justify-center cursor-pointer group"
                        >
                          {(isPos || isFl) ? (
                            <span className={`w-5 h-5 rounded-full font-mono text-[9.5px] font-black flex items-center justify-center ${
                              isFl ? 'bg-emerald-400 text-black scale-125' : 'bg-amber-400 text-black ring-2 ring-white shadow'
                            }`}>
                              {f === 0 ? 'O' : f}
                            </span>
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full bg-white/0 group-hover:bg-white/25" />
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
