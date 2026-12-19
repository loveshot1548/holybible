// src/components/GuitarFretboard.js
// 리얼 6현 기타(통기타 · 일렉기타) & 4현 일렉 베이스 인터랙티브 지판 (Fretboard) 컨트롤러
// - 현재 선택 코드(Key + Degree)의 지판 포지션 자동 하이라이트 (근음=포인트 컬러, 코드톤=하이라이트)
// - 프렛 개별 클릭/터치 연주 + 스트럼 바(현 드래그)로 실제 기타처럼 다운/업 스트럼 연주
// - SSL DARK ↔ FIELD LIGHT 듀얼 하드웨어 테마 100% 대응
import React, { useState, useRef, useMemo } from 'react';
import { ArrowDown, ArrowUp, Music } from 'lucide-react';
import { NOTE_NAMES, getChordMidiNotes } from '../audio/WorshipAudioEngine';

// 표준 튜닝 (위에서 아래로 1번줄 고음 E4 -> 6번줄 저음 E2, 실제 기타 타브/지판 시점)
const GUITAR_STRINGS = [
  { num: 1, name: 'E4', openMidi: 64, gauge: 1.3 },
  { num: 2, name: 'B3', openMidi: 59, gauge: 1.6 },
  { num: 3, name: 'G3', openMidi: 55, gauge: 2.0 },
  { num: 4, name: 'D3', openMidi: 50, gauge: 2.4 },
  { num: 5, name: 'A2', openMidi: 45, gauge: 2.9 },
  { num: 6, name: 'E2', openMidi: 40, gauge: 3.4 }
];

const BASS_STRINGS = [
  { num: 1, name: 'G2', openMidi: 43, gauge: 2.2 },
  { num: 2, name: 'D2', openMidi: 38, gauge: 2.8 },
  { num: 3, name: 'A1', openMidi: 33, gauge: 3.5 },
  { num: 4, name: 'E1', openMidi: 28, gauge: 4.3 }
];

const FRET_INLAYS = new Set([3, 5, 7, 9, 12]);
const FRET_COUNT = 12;

export default function GuitarFretboard({
  instId = 'acoustic', // 'acoustic' | 'electric' | 'bass'
  activeDegree = 'I',
  keyOffset = 0,
  activeChordLabel = 'G',
  theme,
  onPlayNote,
  onStrumChord
}) {
  const isBass = instId === 'bass';
  const strings = isBass ? BASS_STRINGS : GUITAR_STRINGS;

  const [activeCells, setActiveCells] = useState({});
  const [vibratingStrings, setVibratingStrings] = useState({});
  const strummingRef = useRef(false);
  const strummedSetRef = useRef(new Set());

  // 현재 코드의 구성음(Pitch Class Set) 및 근음(Root PC) 계산
  const chordToneInfo = useMemo(() => {
    const { bassMidi, notes } = getChordMidiNotes(activeDegree, keyOffset, 4);
    const rootPc = ((bassMidi % 12) + 12) % 12;
    const tonePcs = new Set(notes.map((m) => ((m % 12) + 12) % 12));
    tonePcs.add(rootPc);
    return { rootPc, tonePcs, bassMidi, notes };
  }, [activeDegree, keyOffset]);

  // 각 현에서 현재 코드에 가장 가까운 포지션(0~5프렛 우선) 1개씩 자동 추천 (스트럼용)
  const suggestedVoicing = useMemo(() => {
    const map = {};
    strings.forEach((st) => {
      let bestFret = 0;
      for (let f = 0; f <= 5; f++) {
        const pc = (st.openMidi + f) % 12;
        if (chordToneInfo.tonePcs.has(pc)) {
          bestFret = f;
          break;
        }
      }
      map[st.num] = st.openMidi + bestFret;
    });
    return map;
  }, [strings, chordToneInfo]);

  const fireCell = (stringNum, fret, midi) => {
    const cellKey = `${stringNum}_${fret}`;
    onPlayNote?.(midi, 0.88, instId);
    setActiveCells((prev) => ({ ...prev, [cellKey]: true }));
    setVibratingStrings((prev) => ({ ...prev, [stringNum]: true }));
    setTimeout(() => {
      setActiveCells((prev) => ({ ...prev, [cellKey]: false }));
      setVibratingStrings((prev) => ({ ...prev, [stringNum]: false }));
    }, 260);
  };

  const handleStrumAll = (direction = 'down') => {
    // 다운 스트럼: 6번줄(저음) -> 1번줄(고음)
    const orderedStrings = direction === 'down' ? [...strings].reverse() : [...strings];
    const midiList = orderedStrings.map((st) => suggestedVoicing[st.num]);
    if (isBass) {
      // 베이스는 근음(4번/3번줄) 단음 그루브 발음
      const bassNote = orderedStrings[0] ? suggestedVoicing[orderedStrings[0].num] : chordToneInfo.bassMidi;
      fireCell(orderedStrings[0].num, bassNote - orderedStrings[0].openMidi, bassNote);
      return;
    }
    onStrumChord?.(instId, midiList, direction);
    orderedStrings.forEach((st, idx) => {
      setTimeout(() => {
        setVibratingStrings((prev) => ({ ...prev, [st.num]: true }));
        setTimeout(() => setVibratingStrings((prev) => ({ ...prev, [st.num]: false })), 240);
      }, idx * 20);
    });
  };

  const isField = theme?.id === 'field';
  const boardBg = isField
    ? 'bg-gradient-to-b from-[#2B241E] via-[#231D18] to-[#1D1814] border-[#B8B8AF]'
    : instId === 'electric'
    ? 'bg-gradient-to-b from-[#17191F] via-[#12141A] to-[#0E1015] border-[#2C313D]'
    : 'bg-gradient-to-b from-[#261E18] via-[#1F1813] to-[#18120E] border-[#332A22]';

  return (
    <div className="space-y-2.5 select-none">
      {/* 상단 기타 툴바: 현재 코드 포지션 안내 + 다운/업 스트럼 + 아르페지오 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px]">
          <span className={`px-2 py-0.5 rounded font-mono font-black border ${theme.oledBg}`}>
            {isBass ? '4-STRING BASS (E-A-D-G)' : instId === 'electric' ? '6-STRING ELECTRIC' : '6-STRING ACOUSTIC'}
          </span>
          <span className={`font-bold ${theme.textMuted}`}>
            코드 <strong className={theme.accentText}>{activeChordLabel}</strong> 포지션 표시 중
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isBass && (
            <>
              <button
                type="button"
                onMouseDown={() => handleStrumAll('down')}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer active:scale-95 ${theme.btnAccent}`}
              >
                <ArrowDown className="w-3.5 h-3.5" /> 다운 스트럼
              </button>
              <button
                type="button"
                onMouseDown={() => handleStrumAll('up')}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 ${theme.btnNeutral}`}
              >
                <ArrowUp className="w-3.5 h-3.5" /> 업 스트럼
              </button>
            </>
          )}
          <button
            type="button"
            onMouseDown={() => {
              const ordered = [...strings].reverse();
              ordered.forEach((st, idx) => {
                setTimeout(() => {
                  const m = suggestedVoicing[st.num];
                  fireCell(st.num, m - st.openMidi, m);
                }, idx * 110);
              });
            }}
            className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 ${theme.btnNeutral}`}
          >
            <Music className="w-3.5 h-3.5" /> 아르페지오
          </button>
        </div>
      </div>

      {/* 본체: 리얼 기타 넥 + 0~12 프렛 + 우측 드래그 스트럼 존 */}
      <div className="overflow-x-auto pb-1">
        <div className={`min-w-[640px] rounded-xl border p-2.5 ${boardBg} shadow-inner`}>
          {/* 프렛 번호 헤더 */}
          <div className="grid items-center mb-1.5" style={{ gridTemplateColumns: '48px repeat(12, minmax(0, 1fr)) 54px' }}>
            <div className="text-center text-[9.5px] font-mono font-black text-amber-300/80">OPEN</div>
            {Array.from({ length: FRET_COUNT }, (_, i) => i + 1).map((f) => (
              <div
                key={f}
                className={`text-center text-[9.5px] font-mono font-bold ${
                  FRET_INLAYS.has(f) ? 'text-amber-300' : 'text-zinc-500'
                }`}
              >
                {f}
              </div>
            ))}
            <div className="text-center text-[9px] font-mono font-bold text-zinc-400">STRUM</div>
          </div>

          {/* 현(Strings) & 프렛(Frets) 영역 */}
          <div className="relative flex">
            {/* 0~12 프렛 매트릭스 */}
            <div className="flex-1 space-y-0">
              {strings.map((st, sIdx) => {
                const isVib = Boolean(vibratingStrings[st.num]);
                const suggestedFret = suggestedVoicing[st.num] - st.openMidi;
                const stringColor =
                  instId === 'electric'
                    ? 'linear-gradient(180deg, #E2E8F0, #94A3B8)'
                    : 'linear-gradient(180deg, #F5D0A9, #B87333)';

                return (
                  <div
                    key={st.num}
                    className="grid items-center relative h-8"
                    style={{ gridTemplateColumns: '48px repeat(12, minmax(0, 1fr))' }}
                  >
                    {/* 가로 기타 줄(String) */}
                    <div
                      style={{
                        height: `${st.gauge}px`,
                        background: stringColor,
                        boxShadow: isVib ? `0 0 10px ${theme.accentHex}` : '0 1px 2px rgba(0,0,0,0.7)',
                        transform: isVib ? 'translateY(-1px) scaleY(1.35)' : 'none'
                      }}
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-75 z-[2]"
                    />

                    {/* 개방현(0프렛) + 너트(Nut) */}
                    <button
                      type="button"
                      onMouseDown={() => fireCell(st.num, 0, st.openMidi)}
                      className="relative h-full border-r-[4px] border-[#EAE4D3] flex items-center justify-center cursor-pointer z-10 group"
                      title={`${st.num}번줄 개방현 (${st.name})`}
                    >
                      <span
                        style={
                          activeCells[`${st.num}_0`]
                            ? { backgroundColor: theme.accentHex, color: '#FFFFFF' }
                            : suggestedFret === 0
                            ? { borderColor: theme.accentHex, color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.75)' }
                            : undefined
                        }
                        className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-mono font-black border transition-transform group-hover:scale-110 ${
                          suggestedFret === 0 ? 'border-2' : 'bg-black/65 border-white/15 text-zinc-300'
                        }`}
                      >
                        {st.name}
                      </span>
                    </button>

                    {/* 1~12 프렛 셀 */}
                    {Array.from({ length: FRET_COUNT }, (_, idx) => {
                      const fret = idx + 1;
                      const midi = st.openMidi + fret;
                      const pc = midi % 12;
                      const isRoot = pc === chordToneInfo.rootPc;
                      const isChordTone = chordToneInfo.tonePcs.has(pc);
                      const isSuggested = fret === suggestedFret;
                      const isLit = Boolean(activeCells[`${st.num}_${fret}`]);
                      const showInlay = FRET_INLAYS.has(fret) && sIdx === Math.floor(strings.length / 2) - 1;

                      return (
                        <button
                          key={fret}
                          type="button"
                          onMouseDown={() => fireCell(st.num, fret, midi)}
                          className="relative h-full border-r border-[#6C6A64]/65 hover:bg-white/[0.06] flex items-center justify-center cursor-pointer z-10 group"
                          title={`${st.num}번줄 ${fret}프렛 (${NOTE_NAMES[pc]})`}
                        >
                          {/* 자개 인레이 마커 */}
                          {showInlay && (
                            <span
                              className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#D8D3C5]/35 pointer-events-none ${
                                fret === 12 ? 'w-2.5 h-2.5 ring-2 ring-[#D8D3C5]/25' : 'w-2 h-2'
                              }`}
                            />
                          )}

                          {/* 코드 포지션 / 클릭 피드백 도트 */}
                          {(isLit || isSuggested || (isChordTone && fret <= 7)) && (
                            <span
                              style={
                                isLit || isRoot
                                  ? { backgroundColor: theme.accentHex, color: '#FFFFFF' }
                                  : isSuggested
                                  ? { backgroundColor: '#F4F4F0', color: '#111214' }
                                  : undefined
                              }
                              className={`w-5 h-5 rounded-full text-[9px] font-mono font-black flex items-center justify-center shadow transition-transform ${
                                isLit
                                  ? 'scale-125 ring-2 ring-white'
                                  : isRoot
                                  ? 'scale-105'
                                  : isSuggested
                                  ? 'scale-100'
                                  : 'bg-black/65 border border-white/25 text-zinc-300 opacity-55 group-hover:opacity-100'
                              }`}
                            >
                              {NOTE_NAMES[pc]}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* 우측 실시간 현 드래그 스트럼 패드 (마우스/터치로 쓸어내리면 6현 순차 스트럼!) */}
            <div
              onPointerDown={(e) => {
                strummingRef.current = true;
                strummedSetRef.current = new Set();
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerUp={() => {
                strummingRef.current = false;
                strummedSetRef.current.clear();
              }}
              onPointerCancel={() => {
                strummingRef.current = false;
                strummedSetRef.current.clear();
              }}
              onPointerMove={(e) => {
                if (!strummingRef.current) return;
                const el = document.elementFromPoint(e.clientX, e.clientY);
                const sAttr = el?.getAttribute?.('data-strum-string');
                if (sAttr && !strummedSetRef.current.has(sAttr)) {
                  strummedSetRef.current.add(sAttr);
                  const num = Number(sAttr);
                  const stObj = strings.find((x) => x.num === num);
                  if (stObj) {
                    const m = suggestedVoicing[num];
                    fireCell(num, m - stObj.openMidi, m);
                  }
                }
              }}
              className="w-[54px] ml-1.5 rounded-lg bg-black/45 border border-white/15 flex flex-col justify-between py-0.5 touch-none cursor-ns-resize"
              title="위아래로 드래그해서 실제 기타처럼 줄을 튕겨보세요!"
            >
              {strings.map((st) => (
                <div
                  key={st.num}
                  data-strum-string={st.num}
                  onMouseDown={() => {
                    const m = suggestedVoicing[st.num];
                    fireCell(st.num, m - st.openMidi, m);
                  }}
                  className="flex-1 flex items-center justify-center hover:bg-white/10 transition-colors"
                >
                  <span className="text-[8.5px] font-mono font-bold text-zinc-400 pointer-events-none">
                    #{st.num}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
