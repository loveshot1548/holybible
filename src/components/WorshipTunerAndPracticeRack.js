// src/components/WorshipTunerAndPracticeRack.js
// 해성교회 뮤직 스튜디오 Grand Worship v6.0 — 크로매틱 마이크 튜너 · 실제 악기 대조 검증 · 음 잡기 · 프로 메트로놈
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Activity,
  Check,
  Mic,
  MicOff,
  Music,
  Play,
  Square,
  Volume2
} from 'lucide-react';
import {
  NOTE_NAMES,
  formatChordName,
  getChordMidiNotes
} from '../audio/WorshipAudioEngine';

const MAJOR_SCALE_INTERVALS = [0, 2, 4, 5, 7, 9, 11];

const GUITAR_STRINGS = [
  { label: '6현 E2', midi: 40 },
  { label: '5현 A2', midi: 45 },
  { label: '4현 D3', midi: 50 },
  { label: '3현 G3', midi: 55 },
  { label: '2현 B3', midi: 59 },
  { label: '1현 E4', midi: 64 }
];

const BASS_STRINGS = [
  { label: '4현 E1', midi: 28 },
  { label: '3현 A1', midi: 33 },
  { label: '2현 D2', midi: 38 },
  { label: '1현 G2', midi: 43 }
];

// 고정밀 Autocorrelation + 포물선 보간 기반 실시간 음정(Hz) 검출기
function detectPitchAutocorrelation(buf, sampleRate) {
  const SIZE = buf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.012) return { freq: -1, rms };

  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) { r1 = i; break; }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
  }
  const sliced = buf.slice(r1, r2);
  const len = sliced.length;
  if (len < 32) return { freq: -1, rms };

  const c = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0;
    for (let j = 0; j < len - i; j++) {
      sum += sliced[j] * sliced[j + i];
    }
    c[i] = sum;
  }

  let d = 0;
  while (d + 1 < len && c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < len; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  if (maxpos <= 0 || maxval < c[0] * 0.35) return { freq: -1, rms };

  let T0 = maxpos;
  if (T0 > 0 && T0 < len - 1) {
    const x1 = c[T0 - 1];
    const x2 = c[T0];
    const x3 = c[T0 + 1];
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);
  }
  const freq = sampleRate / T0;
  if (!Number.isFinite(freq) || freq < 32 || freq > 2200) return { freq: -1, rms };
  return { freq, rms };
}

function freqToNoteInfo(freq, a4Hz = 440) {
  const midiFloat = 69 + 12 * Math.log2(freq / a4Hz);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return {
    midi,
    pc,
    noteName: NOTE_NAMES[pc],
    fullLabel: `${NOTE_NAMES[pc]}${octave}`,
    cents,
    freq
  };
}

export default function WorshipTunerAndPracticeRack({
  engineRef,
  bpm,
  setBpm,
  keyOffset,
  setKeyOffset,
  activeDegree = 'I',
  activeChordLabel = '',
  metronomeOn,
  onToggleMetronome,
  metronomeCfg,
  onChangeMetronomeCfg,
  metronomeBeat = -1,
  onStartPreCountAndPlay,
  theme,
  notify
}) {
  const [a4Hz, setA4Hz] = useState(440);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState('');
  const [detected, setDetected] = useState(null);
  const [spectrumBars, setSpectrumBars] = useState(() => Array(24).fill(0));
  const [peakHz, setPeakHz] = useState(0);
  const [activeRefId, setActiveRefId] = useState('');

  const micStreamRef = useRef(null);
  const micCtxRef = useRef(null);
  const rafRef = useRef(0);
  const smoothFreqRef = useRef(0);

  // 현재 곡 Key + 활성 코드 구성음 집합 (실제 악기 대조 검증용)
  const chordToneInfo = useMemo(() => {
    const { bassMidi, notes } = getChordMidiNotes(activeDegree, keyOffset, 4);
    const rootPc = ((bassMidi % 12) + 12) % 12;
    const chordPcs = new Set([rootPc, ...notes.map((m) => ((m % 12) + 12) % 12)]);
    const scalePcs = new Set(MAJOR_SCALE_INTERVALS.map((iv) => (keyOffset + iv) % 12));
    return {
      rootPc,
      chordPcs,
      scalePcs,
      chordNoteNames: Array.from(chordPcs).map((pc) => NOTE_NAMES[pc]),
      scaleNoteNames: MAJOR_SCALE_INTERVALS.map((iv) => NOTE_NAMES[(keyOffset + iv) % 12])
    };
  }, [activeDegree, keyOffset]);

  const stopMicTuner = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => { try { tr.stop(); } catch (_) {} });
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      try { micCtxRef.current.close(); } catch (_) {}
      micCtxRef.current = null;
    }
    setMicActive(false);
    setDetected(null);
    setSpectrumBars(Array(24).fill(0));
    setPeakHz(0);
  };

  useEffect(() => () => stopMicTuner(), []);

  const startMicTuner = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('이 브라우저에서는 마이크 입력을 지원하지 않습니다.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);

      micStreamRef.current = stream;
      micCtxRef.current = ctx;
      setMicActive(true);

      const timeBuf = new Float32Array(analyser.fftSize);
      const freqBuf = new Uint8Array(analyser.frequencyBinCount);
      let frameCount = 0;

      const loop = () => {
        rafRef.current = requestAnimationFrame(loop);
        frameCount += 1;
        if (frameCount % 2 !== 0) return; // 30fps 쾌적 갱신

        analyser.getFloatTimeDomainData(timeBuf);
        analyser.getByteFrequencyData(freqBuf);

        const { freq } = detectPitchAutocorrelation(timeBuf, ctx.sampleRate);
        if (freq > 0) {
          smoothFreqRef.current =
            smoothFreqRef.current > 0 && Math.abs(freq - smoothFreqRef.current) < freq * 0.08
              ? smoothFreqRef.current * 0.65 + freq * 0.35
              : freq;
          setDetected(freqToNoteInfo(smoothFreqRef.current, a4Hz));
        } else {
          smoothFreqRef.current = 0;
        }

        // 24밴드 로그 스케일 스펙트럼 + 피크 주파수 추출 (하울링/피드백 검증)
        const bars = [];
        let maxBin = 0;
        let maxVal = 0;
        const binHz = ctx.sampleRate / analyser.fftSize;
        for (let b = 2; b < Math.min(freqBuf.length, 320); b++) {
          if (freqBuf[b] > maxVal) {
            maxVal = freqBuf[b];
            maxBin = b;
          }
        }
        setPeakHz(maxVal > 110 ? Math.round(maxBin * binHz) : 0);

        for (let i = 0; i < 24; i++) {
          const startBin = Math.floor(Math.pow(1.22, i));
          const endBin = Math.max(startBin + 1, Math.floor(Math.pow(1.22, i + 1)));
          let sum = 0;
          let cnt = 0;
          for (let j = startBin; j < Math.min(endBin, freqBuf.length); j++) {
            sum += freqBuf[j];
            cnt += 1;
          }
          bars.push(cnt > 0 ? Math.round((sum / cnt / 255) * 100) : 0);
        }
        setSpectrumBars(bars);
      };
      loop();
    } catch (err) {
      setMicError('마이크 권한을 허용해 주세요. (실제 기타 · 피아노 · 보컬 음정 검증용)');
    }
  };

  // 기준음 재생 (A4 보정 반영)
  const playCalibratedMidi = (midi, idKey, dur = 1.8) => {
    const freq = a4Hz * Math.pow(2, (midi - 69) / 12);
    engineRef.current?.playReferenceTone(freq, dur, 'rich');
    setActiveRefId(idKey);
    setTimeout(() => setActiveRefId((cur) => (cur === idKey ? '' : cur)), Math.round(dur * 650));
  };

  // 보컬 / 찬양팀 음 잡기: 현재 Key 1-3-5-8 아르페지오 재생
  const playVocalKeyArpeggio = () => {
    const baseMidi = 60 + keyOffset;
    const seq = [baseMidi, baseMidi + 4, baseMidi + 7, baseMidi + 12];
    seq.forEach((m, idx) => {
      setTimeout(() => {
        const freq = a4Hz * Math.pow(2, (m - 69) / 12);
        engineRef.current?.playReferenceTone(freq, idx === 3 ? 1.5 : 0.65, 'rich');
      }, idx * 320);
    });
    notify?.(`Key ${NOTE_NAMES[keyOffset]} 보컬 음 잡기 아르페지오 (도-미-솔-도) 재생`);
  };

  // 보컬 / 악기 현재 Key 전체 메이저 스케일 재생
  const playKeyScale = () => {
    const baseMidi = 60 + keyOffset;
    [...MAJOR_SCALE_INTERVALS, 12].forEach((iv, idx) => {
      setTimeout(() => {
        const freq = a4Hz * Math.pow(2, (baseMidi + iv - 69) / 12);
        engineRef.current?.playReferenceTone(freq, 0.48, 'rich');
      }, idx * 240);
    });
    notify?.(`Key ${NOTE_NAMES[keyOffset]} 스케일 가이드 재생`);
  };

  // 실제 악기 대조 검증 판정
  const verificationStatus = useMemo(() => {
    if (!detected) return null;
    const inTune = Math.abs(detected.cents) <= 7;
    const isRoot = detected.pc === chordToneInfo.rootPc;
    const inChord = chordToneInfo.chordPcs.has(detected.pc);
    const inScale = chordToneInfo.scalePcs.has(detected.pc);

    if (inChord && inTune) {
      return {
        level: 'perfect',
        title: isRoot ? '코드 근음(Root) · 정음 일치' : '현재 코드 구성음 · 정음 일치',
        detail: `${activeChordLabel || formatChordName(activeDegree, keyOffset)} 화음에 정확히 맞는 음정입니다.`
      };
    }
    if (inScale && inTune) {
      return {
        level: 'scale',
        title: `Key ${NOTE_NAMES[keyOffset]} 스케일 멜로디음 일치`,
        detail: '현재 곡의 조표 안에서 자연스럽게 어울리는 멜로디 음입니다.'
      };
    }
    if (inScale && !inTune) {
      return {
        level: 'tune',
        title: detected.cents > 0 ? `음정이 높음 (+${detected.cents}¢)` : `음정이 낮음 (${detected.cents}¢)`,
        detail: detected.cents > 0 ? '줄을 살짝 풀거나 호흡을 안정시켜 낮춰주세요.' : '줄을 살짝 조이거나 음정을 반음 가까이 올려주세요.'
      };
    }
    return {
      level: 'off',
      title: `Key ${NOTE_NAMES[keyOffset]} 조표 외 음 (${detected.noteName})`,
      detail: `권장 구성음: ${chordToneInfo.scaleNoteNames.join(' · ')}`
    };
  }, [detected, chordToneInfo, activeChordLabel, activeDegree, keyOffset]);

  const centsClamped = detected ? Math.max(-50, Math.min(50, detected.cents)) : 0;
  const isLockedInTune = Boolean(detected && Math.abs(detected.cents) <= 5);
  const beatsPerBar = metronomeCfg.timeSig === '3/4' ? 3 : metronomeCfg.timeSig === '6/8' ? 6 : metronomeCfg.timeSig === '2/4' ? 2 : 4;

  return (
    <div className="max-w-[1520px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* 좌측 7컬럼: 실시간 마이크 크로매틱 튜너 + 실제 악기 대조 검증 + FFT 스펙트럼 */}
      <section className={`xl:col-span-7 rounded-2xl border overflow-hidden flex flex-col ${theme.panelBg}`}>
        <div className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${theme.subPanelBg}`}>
          <div className="flex items-center gap-2">
            <Activity className={`w-4 h-4 ${theme.accentText}`} />
            <span className={`text-[12px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
              CHROMATIC TUNER & LIVE INSTRUMENT VERIFY
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className={`inline-flex p-0.5 rounded-lg border text-[10px] font-mono font-bold ${theme.panelBg}`}>
              {[440, 442, 432].map((hz) => (
                <button
                  key={hz}
                  type="button"
                  onClick={() => setA4Hz(hz)}
                  className={`h-6 px-2 rounded cursor-pointer whitespace-nowrap ${a4Hz === hz ? theme.btnAccent : theme.textMuted}`}
                >
                  A={hz}Hz
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={micActive ? stopMicTuner : startMicTuner}
              className={`h-7 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                micActive ? 'bg-rose-600 border-rose-500 text-white' : theme.btnAccent
              }`}
            >
              {micActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micActive ? '마이크 중지' : '실제 악기 마이크 시작'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {micError && (
            <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-400 text-[11.5px] font-semibold">
              {micError}
            </div>
          )}

          {/* 대형 크로매틱 OLED 튜너 게이지 */}
          <div className={`p-5 rounded-xl border space-y-4 ${theme.oledBg}`}>
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block">DETECTED PITCH</span>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className={`text-[48px] sm:text-[58px] font-mono font-black leading-none tracking-tight ${
                    isLockedInTune ? 'text-emerald-400' : detected ? 'text-white' : 'text-zinc-600'
                  }`}>
                    {detected ? detected.fullLabel : '--'}
                  </span>
                  <span className="text-[14px] font-mono font-bold text-amber-300">
                    {detected ? `${detected.freq.toFixed(1)} Hz` : '악기를 연주하거나 노래하세요'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-mono text-[11px] font-black ${
                  isLockedInTune
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : detected
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                    : 'bg-white/5 text-zinc-500 border border-white/10'
                }`}>
                  {isLockedInTune && <Check className="w-3.5 h-3.5" />}
                  {detected ? `${detected.cents > 0 ? '+' : ''}${detected.cents} ¢` : 'STANDBY'}
                </span>
                <div className="text-[10px] font-mono text-zinc-400 mt-1.5">
                  현재 곡 기준: KEY {NOTE_NAMES[keyOffset]} · {activeChordLabel || formatChordName(activeDegree, keyOffset)}
                </div>
              </div>
            </div>

            {/* 센트 정밀 바늘 게이지 (-50¢ ~ 0¢ ~ +50¢) */}
            <div className="space-y-1.5">
              <div className="relative h-6 rounded-md bg-zinc-900 border border-white/10 overflow-hidden flex items-center">
                {/* 중앙 정음 존 (±5¢) */}
                <div className="absolute left-[45%] width-[10%] w-[10%] inset-y-0 bg-emerald-500/25 border-x border-emerald-400/50" />
                <div className="absolute left-1/2 inset-y-0 w-[2px] bg-emerald-400" />
                {/* 실시간 바늘 */}
                {detected && (
                  <div
                    style={{ left: `${50 + centsClamped}%` }}
                    className={`absolute top-0.5 bottom-0.5 w-1.5 -ml-[3px] rounded-full transition-all duration-75 ${
                      isLockedInTune ? 'bg-emerald-400 shadow-[0_0_12px_#34D399]' : 'bg-amber-400 shadow-[0_0_10px_#FBBF24]'
                    }`}
                  />
                )}
              </div>
              <div className="flex justify-between text-[9.5px] font-mono text-zinc-500">
                <span>-50¢ (낮음 b)</span>
                <span>-25¢</span>
                <span className="text-emerald-400 font-bold">0¢ 정음</span>
                <span>+25¢</span>
                <span>+50¢ (높음 #)</span>
              </div>
            </div>

            {/* 실제 악기 vs 현재 곡 Key/코드 대조 검증 배너 */}
            <div className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-3 ${
              verificationStatus?.level === 'perfect'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : verificationStatus?.level === 'scale'
                ? 'bg-sky-500/15 border-sky-500/35 text-sky-200'
                : verificationStatus?.level === 'off'
                ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                : 'bg-white/[0.04] border-white/10 text-zinc-300'
            }`}>
              <div className="min-w-0">
                <div className="text-[12px] font-bold">
                  {verificationStatus ? verificationStatus.title : '실제 악기 대조 검증 대기 중'}
                </div>
                <div className="text-[11px] opacity-80 truncate mt-0.5">
                  {verificationStatus
                    ? verificationStatus.detail
                    : `코드 구성음: ${chordToneInfo.chordNoteNames.join(' · ')}  |  Key ${NOTE_NAMES[keyOffset]} 스케일: ${chordToneInfo.scaleNoteNames.join(' ')}`}
                </div>
              </div>
              {peakHz > 0 && (
                <span className="px-2 py-1 rounded bg-black/50 border border-white/10 font-mono text-[10px] text-amber-300 shrink-0 whitespace-nowrap">
                  PEAK {peakHz}Hz
                </span>
              )}
            </div>
          </div>

          {/* 실시간 24밴드 마이크 FFT 스펙트럼 (음향 믹싱 · 하울링 체크) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className={`font-bold uppercase tracking-wider ${theme.textMuted}`}>REALTIME MIC SPECTRUM (저음 60Hz → 고음 8kHz)</span>
              <span className={theme.textMuted}>{micActive ? 'LIVE INPUT ANALYZING' : 'MIC OFF'}</span>
            </div>
            <div className={`h-24 px-2.5 py-2 rounded-xl border flex items-end gap-1 ${theme.subPanelBg}`}>
              {spectrumBars.map((val, idx) => (
                <div key={idx} className="flex-1 h-full flex items-end">
                  <div
                    style={{
                      height: `${Math.max(4, val)}%`,
                      backgroundColor: val > 82 ? '#EF4444' : val > 55 ? theme.accentHex : '#38BDF8'
                    }}
                    className="w-full rounded-t-xs transition-all duration-75 opacity-85"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 기타 6현 · 베이스 4현 · 보컬 12키 음 잡기 기준음 데크 */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] font-mono font-black tracking-wider uppercase ${theme.textPrimary}`}>
                PITCH REFERENCE · 기타 / 베이스 / 보컬 음 잡기
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => playCalibratedMidi(69, 'a4', 2.0)}
                  className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                    activeRefId === 'a4' ? theme.btnAccent : theme.btnNeutral
                  }`}
                >
                  A4 기준음 ({a4Hz}Hz)
                </button>
                <button
                  type="button"
                  onClick={playVocalKeyArpeggio}
                  className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${theme.btnAccent}`}
                >
                  <Volume2 className="w-3.5 h-3.5" /> Key {NOTE_NAMES[keyOffset]} 첫음·화음
                </button>
                <button
                  type="button"
                  onClick={playKeyScale}
                  className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${theme.btnNeutral}`}
                >
                  스케일 전체
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className={`text-[10px] font-mono font-bold uppercase ${theme.textMuted}`}>ACOUSTIC / ELECTRIC GUITAR (STANDARD EADGBE)</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {GUITAR_STRINGS.map((st) => (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => playCalibratedMidi(st.midi, st.label, 2.2)}
                      className={`h-9 rounded-lg border text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                        activeRefId === st.label ? theme.btnAccent : theme.btnNeutral
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className={`text-[10px] font-mono font-bold uppercase ${theme.textMuted}`}>4-STRING BASS (EADG)</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {BASS_STRINGS.map((st) => (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => playCalibratedMidi(st.midi, st.label, 2.2)}
                      className={`h-9 rounded-lg border text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap ${
                        activeRefId === st.label ? theme.btnAccent : theme.btnNeutral
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 우측 5컬럼: 프로 예배 메트로놈 (CLICK) + 4카운트 예비박 + 12키 빠른 음정 변환 */}
      <section className={`xl:col-span-5 rounded-2xl border overflow-hidden flex flex-col ${theme.panelBg}`}>
        <div className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${theme.subPanelBg}`}>
          <div className="flex items-center gap-2">
            <Music className={`w-4 h-4 ${theme.accentText}`} />
            <span className={`text-[12px] font-mono font-black tracking-wider ${theme.textPrimary}`}>
              PRO WORSHIP METRONOME (IN-EAR CLICK)
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleMetronome}
            className={`h-7 px-3 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              metronomeOn ? 'bg-rose-600 border-rose-500 text-white' : theme.btnAccent
            }`}
          >
            {metronomeOn ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{metronomeOn ? 'CLICK STOP' : 'CLICK START'}</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          {/* 대형 BPM 표시 + 시각적 비트 LED */}
          <div className={`p-4 rounded-xl border space-y-4 ${theme.oledBg}`}>
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">TEMPO · {metronomeCfg.timeSig}</span>
                <div className="text-[42px] font-mono font-black text-amber-300 leading-none mt-1 tabular-nums">
                  {bpm} <span className="text-[13px] text-zinc-400">BPM</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setBpm((b) => Math.max(48, b - 1))} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 font-mono font-black text-white cursor-pointer">-1</button>
                <button type="button" onClick={() => setBpm((b) => Math.min(180, b + 1))} className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 font-mono font-black text-white cursor-pointer">+1</button>
              </div>
            </div>

            <input
              type="range"
              min={48}
              max={168}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-amber-400"
            />

            {/* 박자 LED 인디케이터 */}
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${beatsPerBar}, minmax(0, 1fr))` }}>
              {Array.from({ length: beatsPerBar }, (_, idx) => {
                const lit = metronomeOn && metronomeBeat === idx;
                return (
                  <div
                    key={idx}
                    className={`h-8 rounded-lg border flex items-center justify-center font-mono text-[12px] font-black transition-all ${
                      lit
                        ? idx === 0
                          ? 'bg-emerald-400 border-emerald-300 text-black shadow-[0_0_16px_rgba(52,211,153,0.7)]'
                          : 'bg-amber-400 border-amber-300 text-black shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                        : 'bg-white/[0.04] border-white/10 text-zinc-500'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 박자표 · 클릭 음색 · 분할 음표 설정 */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase ${theme.textMuted}`}>TIME SIGNATURE (박자표)</span>
              <div className="grid grid-cols-4 gap-1.5">
                {['4/4', '3/4', '6/8', '2/4'].map((ts) => (
                  <button
                    key={ts}
                    type="button"
                    onClick={() => onChangeMetronomeCfg({ timeSig: ts })}
                    className={`h-8 rounded-lg border text-[11.5px] font-mono font-bold cursor-pointer ${
                      metronomeCfg.timeSig === ts ? theme.btnAccent : theme.btnNeutral
                    }`}
                  >
                    {ts}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase ${theme.textMuted}`}>CLICK SOUND (찬양팀 인이어 클릭 톤)</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'woodblock', label: '우드블록(표준)' },
                  { id: 'digital', label: '디지털 핑' },
                  { id: 'rimshot', label: '드럼 림샷' }
                ].map((snd) => (
                  <button
                    key={snd.id}
                    type="button"
                    onClick={() => {
                      onChangeMetronomeCfg({ sound: snd.id });
                      engineRef.current?.playMetronomeClick({ isAccent: true, sound: snd.id, volume: metronomeCfg.volume });
                    }}
                    className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      metronomeCfg.sound === snd.id ? theme.btnAccent : theme.btnNeutral
                    }`}
                  >
                    {snd.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase ${theme.textMuted}`}>SUBDIVISION (세부 쪼개기)</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 1, label: '4분음표 (정박)' },
                  { id: 2, label: '8분음표 (8비트)' },
                  { id: 4, label: '16분음표 (16비트)' }
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => onChangeMetronomeCfg({ subdivision: sub.id })}
                    className={`h-8 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap ${
                      metronomeCfg.subdivision === sub.id ? theme.btnAccent : theme.btnNeutral
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className={`text-[10px] font-mono font-bold flex justify-between uppercase ${theme.textMuted}`}>
                <span>CLICK VOLUME</span>
                <span>{Math.round((metronomeCfg.volume ?? 0.65) * 100)}%</span>
              </span>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round((metronomeCfg.volume ?? 0.65) * 100)}
                onChange={(e) => onChangeMetronomeCfg({ volume: Number(e.target.value) / 100 })}
                className="w-full accent-amber-400"
              />
            </label>

            <button
              type="button"
              onClick={onStartPreCountAndPlay}
              className={`w-full h-10 rounded-xl border text-[12px] font-black cursor-pointer ${theme.btnAccent}`}
            >
              4카운트 예비박 ("하나, 둘, 셋, 넷") 후 밴드 합주 시작
            </button>
          </div>

          {/* 12키 빠른 음정 선택 그리드 */}
          <div className={`pt-3 border-t space-y-2 ${theme.divider}`}>
            <span className={`text-[10px] font-mono font-bold uppercase block ${theme.textMuted}`}>
              12-KEY INSTANT TRANSPOSE (보컬 음역대 바로 찾기)
            </span>
            <div className="grid grid-cols-6 gap-1">
              {NOTE_NAMES.map((kn, idx) => (
                <button
                  key={kn}
                  type="button"
                  onClick={() => {
                    setKeyOffset(idx);
                    playCalibratedMidi(60 + idx, `k_${kn}`, 1.2);
                  }}
                  className={`h-8 rounded-lg border text-[11px] font-mono font-black cursor-pointer ${
                    keyOffset === idx ? theme.btnAccent : theme.btnNeutral
                  }`}
                >
                  {kn}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
