// src/components/HaesungGuitarRhythmDeck.js
// Guitar Rhythm Highway + Scrolling 6-String TAB + Floating Chord Diagram + Custom Chord Progression Builder
// Wired directly to WorshipAudioEngine (uses real HD acoustic/electric/bass samples & studio FX!)
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Play, Pause, Plus, Trash2, RotateCcw } from 'lucide-react';
import { NOTE_NAMES } from '../audio/WorshipAudioEngine';

const STRING_OPEN_MIDI = [40, 45, 50, 55, 59, 64];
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
  const [playMode, setPlayMode] = useState('strum');
  const [capo, setCapo] = useState(0);
  const [chords, setChords] = useState(['G', 'D', 'Em7', 'Cadd9']);
  const [activeIdx, setActiveIdx] = useState(0);
  const [deckPlaying, setDeckPlaying] = useState(false);
  const [beatPhase, setBeatPhase] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [judge, setJudge] = useState('');
  const [flashFret, setFlashFret] = useState(null);
  const [pickChord, setPickChord] = useState('C');

  const lastBeatRef = useRef(-1);
  const rafRef = useRef(0);
  const lastTsRef = useRef(0);

  const curChordName = chords[activeIdx % Math.max(1, chords.length)] || 'G';
  const curChordDef = GUITAR_CHORD_SHAPES[curChordName] || GUITAR_CHORD_SHAPES.G;
  const guitarInst = instId === 'electric' ? 'electric' : 'acoustic';

  const getChordMidis = useCallback((name) => {
    const def = GUITAR_CHORD_SHAPES[name] || GUITAR_CHORD_SHAPES.G;
    const arr = [];
    def.frets.forEach((f, sIdx) => {
      if (f >= 0) arr.push(STRING_OPEN_MIDI[sIdx] + f + capo);
    });
    return arr;
  }, [capo]);

  const strumNamed = useCallback((name = curChordName, dir = 'down') => {
    const midis = getChordMidis(name);
    if (midis.length && typeof onStrumChord === 'function') {
      onStrumChord(guitarInst, midis, dir);
    }
    if (typeof onUserInstrumentActivity === 'function') onUserInstrumentActivity();
  }, [curChordName, getChordMidis, onStrumChord, guitarInst, onUserInstrumentActivity]);

  useEffect(() => {
    if (!deckPlaying && !isGlobalPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastBeatRef.current = -1;
      return undefined;
    }
    lastTsRef.current = performance.now();
    const totalBeats = Math.max(4, chords.length * 4);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTsRef.current) / 1000);
      lastTsRef.current = now;
      setBeatPhase((prev) => {
        const next = (prev + dt * (bpm / 60)) % totalBeats;
        const beatInt = Math.floor(next);
        const cIdx = Math.floor(beatInt / 4) % Math.max(1, chords.length);
        setActiveIdx(cIdx);

        if (beatInt !== lastBeatRef.current) {
          lastBeatRef.current = beatInt;
          const chName = chords[cIdx] || 'G';
          const inBar = beatInt % 4;
          if (playMode === 'strum') {
            if (inBar === 0) strumNamed(chName, 'down');
            else if (inBar === 2) strumNamed(chName, 'up');
          } else if (playMode === 'arp') {
            const midis = getChordMidis(chName);
            if (midis.length && typeof onPlayNote === 'function') {
              onPlayNote(midis[inBar % midis.length], 0.84, guitarInst);
            }
          }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [deckPlaying, isGlobalPlaying, bpm, chords, playMode, strumNamed, getChordMidis, onPlayNote, guitarInst]);

  const handleRhythmStrum = (dir = 'down') => {
    strumNamed(curChordName, dir);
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
                { id: 'strum', label: '오토 스트럼' },
                { id: 'arp', label: '아르페지오' },
                { id: 'rhythm', label: '리듬게임(직접치기)' }
              ].map((m) => (
                <button key={m.id} type="button" onClick={() => setPlayMode(m.id)} className={`px-2 py-0.5 rounded cursor-pointer ${playMode === m.id ? theme.btnAccent : theme.textMuted}`}>
                  {m.label}
                </button>
              ))}
            </div>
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

        <div className="flex items-center gap-1 overflow-x-auto no-sb">
          {chords.map((ch, i) => {
            const isCur = i === activeIdx;
            return (
              <div key={`${ch}_${i}`} className={`px-2 py-1 rounded-lg border flex items-center gap-1 shrink-0 ${isCur ? theme.btnAccent : theme.btnNeutral}`}>
                <button type="button" onClick={() => { setActiveIdx(i); setBeatPhase(i * 4); strumNamed(ch, 'down'); }} className="text-[11.5px] font-mono font-black cursor-pointer">
                  {i + 1}.{ch}
                </button>
                {chords.length > 1 && (
                  <button type="button" onClick={() => setChords((p) => p.filter((_, x) => x !== i))} className="opacity-65 hover:opacity-100 cursor-pointer">
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative rounded-xl bg-[#0D0F14] border border-white/15 overflow-hidden h-[96px]">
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

      <div className="rounded-xl border border-amber-500/30 bg-gradient-to-b from-[#1E1410] via-[#2A1B14] to-[#170F0C] p-2.5 space-y-2.5">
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
              className="h-11 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-[12px] shadow-lg active:scale-95 cursor-pointer"
            >
              ▼ DOWN STRUM
            </button>
            <button
              type="button"
              style={{ touchAction: 'none' }}
              onPointerDown={(e) => { e.preventDefault(); handleRhythmStrum('up'); }}
              className="h-11 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black text-[11.5px] active:scale-95 cursor-pointer"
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
