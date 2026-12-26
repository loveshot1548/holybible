// src/components/HaesungProWorshipDawStudio.js
// 해성교회 프로페셔널 워십 DAW · 61건반 확장 피아노 · 리얼 기타 크레센도 · 악보 업로드 자동 풀밴드 연주 엔진
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  Square,
  Upload,
  Music,
  Sliders,
  Layers,
  Sparkles,
  Volume2,
  VolumeX,
  Repeat,
  ChevronLeft,
  ChevronRight,
  FileMusic,
  Zap,
  Maximize2,
  Minimize2,
  Plus,
  Trash2
} from 'lucide-react';

// ============================================================================
// 1. 음악 이론 · 코드 Voicing · 기타 6줄 프렛 매핑 · 전조 엔진
// ============================================================================
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_TO_SHARP = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const midiToName = (m) => `${NOTE_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;

function parseChordSymbol(raw = 'C', transpose = 0) {
  const clean = String(raw || 'C').trim();
  const match = clean.match(/^([A-G][#b]?)(maj7|m7|min7|m|sus4|sus2|dim|aug|add9|7|6|9)?(?:\/([A-G][#b]?))?$/i);
  if (!match) return { root: 0, bass: 0, quality: '', label: clean, midiNotes: [48, 60, 64, 67] };

  const norm = (n) => {
    const u = n.charAt(0).toUpperCase() + (n.slice(1) || '');
    return FLAT_TO_SHARP[u] || u;
  };
  const rootPc = (NOTE_NAMES.indexOf(norm(match[1])) + transpose + 120) % 12;
  const qual = (match[2] || '').toLowerCase();
  const bassPc = match[3] ? (NOTE_NAMES.indexOf(norm(match[3])) + transpose + 120) % 12 : rootPc;

  let intervals = [0, 4, 7];
  if (qual === 'm') intervals = [0, 3, 7];
  else if (qual === 'm7' || qual === 'min7') intervals = [0, 3, 7, 10];
  else if (qual === 'maj7') intervals = [0, 4, 7, 11];
  else if (qual === '7') intervals = [0, 4, 7, 10];
  else if (qual === 'sus4') intervals = [0, 5, 7];
  else if (qual === 'sus2' || qual === 'add9') intervals = [0, 2, 4, 7];
  else if (qual === 'dim') intervals = [0, 3, 6];
  else if (qual === 'aug') intervals = [0, 4, 8];
  else if (qual === '6') intervals = [0, 4, 7, 9];
  else if (qual === '9') intervals = [0, 4, 7, 10, 14];

  const bassMidi = 36 + bassPc; // C2~B2
  const rootMidi = 60 + rootPc; // C4~B4
  const pianoNotes = [bassMidi, bassMidi + 12, ...intervals.map((iv) => rootMidi + iv)];
  const label = `${NOTE_NAMES[rootPc]}${match[2] || ''}${match[3] ? `/${NOTE_NAMES[bassPc]}` : ''}`;

  // 6줄 기타 표준 튜닝 (E2=40, A2=45, D3=50, G3=55, B3=59, E4=64) 기반 자동 프렛 포지션 계산
  const openStrings = [40, 45, 50, 55, 59, 64];
  const targetPcs = new Set(intervals.map((iv) => (rootPc + iv) % 12));
  const guitarFrets = openStrings.map((openMidi, sIdx) => {
    // 6번줄/5번줄은 가급적 베이스음 또는 루트음 우선
    if (sIdx === 0) {
      const d = (bassPc - (openMidi % 12) + 12) % 12;
      if (d <= 5) return d;
      return -1; // 뮤트
    }
    let bestFret = 0;
    let bestDist = 99;
    for (let f = 0; f <= 5; f++) {
      const pc = (openMidi + f) % 12;
      if (targetPcs.has(pc) && f < bestDist) {
        bestDist = f;
        bestFret = f;
      }
    }
    return bestDist < 99 ? bestFret : -1;
  });

  const guitarNotes = openStrings
    .map((m, i) => (guitarFrets[i] >= 0 ? m + guitarFrets[i] : null))
    .filter((x) => x !== null);

  return { root: rootPc, bass: bassPc, quality: qual, label, pianoNotes, guitarFrets, guitarNotes, bassMidi };
}

// ============================================================================
// 2. MusicXML & MIDI & 코드표 텍스트 파서 (악보 업로드 자동연주 엔진)
// ============================================================================
function parseMusicXmlToBars(xmlText) {
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const measures = Array.from(doc.querySelectorAll('measure'));
    if (!measures.length) return null;

    const bars = [];
    measures.slice(0, 32).forEach((m, idx) => {
      // 화성(harmony) 태그가 있으면 코드 추출
      const harmony = m.querySelector('harmony');
      let chord = 'C';
      if (harmony) {
        const rootStep = harmony.querySelector('root-step')?.textContent || 'C';
        const rootAlter = Number(harmony.querySelector('root-alter')?.textContent || 0);
        const kind = harmony.querySelector('kind')?.textContent || '';
        const sharp = rootAlter === 1 ? '#' : rootAlter === -1 ? 'b' : '';
        const q = kind.includes('minor-seventh') ? 'm7' : kind.includes('minor') ? 'm' : kind.includes('major-seventh') ? 'maj7' : kind.includes('dominant') ? '7' : '';
        chord = `${rootStep}${sharp}${q}`;
      }
      // 멜로디 음표 추출
      const notes = Array.from(m.querySelectorAll('note')).slice(0, 8).map((n) => {
        const step = n.querySelector('pitch > step')?.textContent;
        if (!step) return null;
        const alter = Number(n.querySelector('pitch > alter')?.textContent || 0);
        const oct = Number(n.querySelector('pitch > octave')?.textContent || 4);
        const basePc = NOTE_NAMES.indexOf(step.toUpperCase());
        if (basePc < 0) return null;
        return (oct + 1) * 12 + basePc + alter;
      }).filter(Boolean);

      // harmony가 없으면 첫 음 기준으로 추정 코드 배정
      if (!harmony && notes.length > 0) {
        const pc = notes[0] % 12;
        chord = NOTE_NAMES[pc];
      }
      bars.push({
        id: `m_${idx}`,
        chord,
        section: idx < 4 ? 'Intro' : idx < 12 ? 'Verse' : idx < 20 ? 'Chorus' : 'Bridge',
        melody: notes.length ? notes : [64, 67, 72, 71]
      });
    });
    return bars.length ? bars : null;
  } catch (_) {
    return null;
  }
}

function parseChordSheetText(text) {
  const tokens = String(text || '')
    .replace(/\|/g, ' ')
    .split(/[\s,\n]+/)
    .map((s) => s.trim())
    .filter((s) => /^[A-G][#b]?(maj7|m7|min7|m|sus4|sus2|dim|aug|add9|7|6|9)?(\/[A-G][#b]?)?$/i.test(s));
  if (!tokens.length) return null;
  return tokens.slice(0, 32).map((ch, idx) => ({
    id: `bar_${idx}_${Date.now()}`,
    chord: ch,
    section: idx < 4 ? 'Verse' : idx < 8 ? 'Pre-Chorus' : idx < 16 ? 'Chorus' : 'Bridge',
    melody: []
  }));
}

const WORSHIP_PRESET_SONGS = [
  {
    id: 'yeshua',
    title: 'Yeshua (예슈아)',
    bpm: 72,
    key: 'C',
    bars: [
      { chord: 'Fmaj7', section: 'Intro' }, { chord: 'G', section: 'Intro' }, { chord: 'Am7', section: 'Intro' }, { chord: 'Em7', section: 'Intro' },
      { chord: 'Fmaj7', section: 'Verse' }, { chord: 'G', section: 'Verse' }, { chord: 'Am7', section: 'Verse' }, { chord: 'Em7', section: 'Verse' },
      { chord: 'Fmaj7', section: 'Chorus' }, { chord: 'G', section: 'Chorus' }, { chord: 'Am7', section: 'Chorus' }, { chord: 'C/E', section: 'Chorus' },
      { chord: 'Fmaj7', section: 'Bridge' }, { chord: 'G', section: 'Bridge' }, { chord: 'Am7', section: 'Bridge' }, { chord: 'G/B', section: 'Bridge' }
    ]
  },
  {
    id: 'grace',
    title: '은혜 (내가 누려왔던 모든 것들이)',
    bpm: 68,
    key: 'C',
    bars: [
      { chord: 'C', section: 'Intro' }, { chord: 'G/B', section: 'Intro' }, { chord: 'Am7', section: 'Intro' }, { chord: 'Em7', section: 'Intro' },
      { chord: 'F', section: 'Verse' }, { chord: 'C/E', section: 'Verse' }, { chord: 'Dm7', section: 'Verse' }, { chord: 'G7', section: 'Verse' },
      { chord: 'C', section: 'Chorus' }, { chord: 'G/B', section: 'Chorus' }, { chord: 'Am7', section: 'Chorus' }, { chord: 'Em7', section: 'Chorus' },
      { chord: 'F', section: 'Chorus' }, { chord: 'G', section: 'Chorus' }, { chord: 'C', section: 'Ending' }, { chord: 'C', section: 'Ending' }
    ]
  },
  {
    id: 'always',
    title: '예수 늘 함께 하시네',
    bpm: 74,
    key: 'G',
    bars: [
      { chord: 'G', section: 'Intro' }, { chord: 'D/F#', section: 'Intro' }, { chord: 'Em7', section: 'Intro' }, { chord: 'Bm7', section: 'Intro' },
      { chord: 'C', section: 'Verse' }, { chord: 'G/B', section: 'Verse' }, { chord: 'Am7', section: 'Verse' }, { chord: 'D7', section: 'Verse' },
      { chord: 'G', section: 'Chorus' }, { chord: 'D/F#', section: 'Chorus' }, { chord: 'Em7', section: 'Chorus' }, { chord: 'C', section: 'Chorus' },
      { chord: 'G', section: 'Bridge' }, { chord: 'D', section: 'Bridge' }, { chord: 'C', section: 'Ending' }, { chord: 'G', section: 'Ending' }
    ]
  }
];

const INITIAL_TRACKS = [
  { id: 'piano', name: 'Grand Piano', short: 'AP', color: '#F59E0B', vol: 0.86, mute: false, solo: false },
  { id: 'aguitar', name: 'Acoustic Guitar', short: 'AG', color: '#10B981', vol: 0.78, mute: false, solo: false },
  { id: 'eguitar', name: 'Electric Swell', short: 'EG', color: '#A855F7', vol: 0.68, mute: false, solo: false },
  { id: 'bass', name: 'Warm Bass', short: 'BS', color: '#EAB308', vol: 0.82, mute: false, solo: false },
  { id: 'drums', name: 'Worship Drums', short: 'DR', color: '#F97316', vol: 0.74, mute: false, solo: false },
  { id: 'pad', name: 'Ambient Pad', short: 'PD', color: '#06B6D4', vol: 0.62, mute: false, solo: false },
  { id: 'strings', name: 'Strings Ensemble', short: 'ST', color: '#3B82F6', vol: 0.58, mute: false, solo: false }
];

// ============================================================================
// 3. 음반급 Web Audio API 7-Track 멀티 신디사이저 + 리버브/컴프레서 엔진
// ============================================================================
class WorshipDawAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.reverb = null;
    this.reverbGain = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.comp = this.ctx.createDynamicsCompressor();
      this.comp.threshold.value = -16;
      this.comp.knee.value = 18;
      this.comp.ratio.value = 4;
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;

      // 합성 홀 리버브 임펄스 응답 생성 (음반급 공간감)
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 2.1);
      const ir = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
        }
      }
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = ir;
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.32;

      this.master.connect(this.comp);
      this.master.connect(this.reverb);
      this.reverb.connect(this.reverbGain);
      this.reverbGain.connect(this.comp);
      this.comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  playPiano(midi, vel = 0.7, dur = 1.6, when = 0) {
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const freq = midiToFreq(midi);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(7200, freq * (4 + vel * 6)), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.8), t + dur);

    // 3배음 레이어(기본음 + 2배음 + 3배음)로 그랜드 피아노 해머 어택 구현
    [
      { mult: 1, type: 'triangle', amp: 0.65 },
      { mult: 2, type: 'sine', amp: 0.24 },
      { mult: 3, type: 'sine', amp: 0.08 }
    ].forEach((h) => {
      const osc = ctx.createOscillator();
      const hg = ctx.createGain();
      osc.type = h.type;
      osc.frequency.setValueAtTime(freq * h.mult, t);
      hg.gain.value = h.amp;
      osc.connect(hg);
      hg.connect(lp);
      osc.start(t);
      osc.stop(t + dur + 0.08);
    });

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.38, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vel * 0.14, t + Math.min(0.45, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    lp.connect(g);
    g.connect(this.master);
  }

  // 리얼 6줄 기타 스트럼 / 아르페지오 / 크레센도 스웰 엔진
  playGuitarStrum(notes, opts = {}) {
    const {
      vol = 0.7,
      direction = 'down', // 'down' | 'up' | 'arp' | 'swell'
      crescendo = 0.5, // 0..1
      electric = false,
      dur = 1.4,
      when = 0
    } = opts;
    const ctx = this.ensure();
    const t0 = Math.max(ctx.currentTime, when || ctx.currentTime);
    const ordered = direction === 'up' ? [...notes].reverse() : [...notes];
    const gap = direction === 'arp' ? 0.12 : direction === 'swell' ? 0.055 : 0.024;

    ordered.forEach((midi, idx) => {
      const t = t0 + idx * gap;
      const freq = midiToFreq(midi);
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = electric ? 'sawtooth' : 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);
      osc2.detune.value = electric ? 6 : 2;

      flt.type = 'lowpass';
      const bright = electric ? 1800 + crescendo * 3600 : 2200 + crescendo * 2800;
      flt.frequency.setValueAtTime(direction === 'swell' ? 500 : bright, t);
      if (direction === 'swell') {
        flt.frequency.exponentialRampToValueAtTime(bright, t + dur * 0.65);
      } else {
        flt.frequency.exponentialRampToValueAtTime(Math.max(450, freq * 2.2), t + dur);
      }

      const peak = vol * (0.14 + crescendo * 0.14);
      g.gain.setValueAtTime(0.0001, t);
      if (direction === 'swell') {
        g.gain.linearRampToValueAtTime(peak, t + dur * 0.58);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      } else {
        g.gain.linearRampToValueAtTime(peak, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      }

      osc.connect(flt);
      osc2.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.05);
      osc2.stop(t + dur + 0.05);
    });
  }

  playBass(midi, vol = 0.75, dur = 0.9, when = 0) {
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(520, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.42, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  playPadOrStrings(notes, vol = 0.5, dur = 2.4, isStrings = false, when = 0) {
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    notes.slice(0, 4).forEach((midi) => {
      const freq = midiToFreq(isStrings ? midi + 12 : midi);
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = isStrings ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(isStrings ? 2200 : 1100, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * (isStrings ? 0.075 : 0.11), t + Math.min(0.55, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.08);
    });
  }

  playDrum(kind, vol = 0.7, when = 0) {
    const ctx = this.ensure();
    const t = Math.max(ctx.currentTime, when || ctx.currentTime);
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(vol * 0.55, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 0.3);
    } else if (kind === 'snare' || kind === 'hat') {
      const len = Math.floor(ctx.sampleRate * (kind === 'snare' ? 0.18 : 0.06));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = kind === 'snare' ? 'bandpass' : 'highpass';
      flt.frequency.value = kind === 'snare' ? 1650 : 6800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * (kind === 'snare' ? 0.28 : 0.12), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'snare' ? 0.17 : 0.055));
      src.connect(flt); flt.connect(g); g.connect(this.master);
      src.start(t);
    }
  }
}

export default function HaesungProWorshipDawStudio({
  bpm = 72,
  setBpm,
  keyOffset = 0,
  setKeyOffset,
  notify
}) {
  const engineRef = useRef(null);
  const getEngine = () => {
    if (!engineRef.current) engineRef.current = new WorshipDawAudioEngine();
    return engineRef.current;
  };

  // 뷰 탭: 'daw' (8트랙 음반 DAW + 악보 자동연주) | 'piano' (61건반 확장 피아노) | 'guitar' (리얼 기타 크레센도)
  const [subTab, setSubTab] = useState('daw');
  const [isLandscape, setIsLandscape] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true));
  const [pianoWideMode, setPianoWideMode] = useState(true);

  useEffect(() => {
    const onResize = () => setIsLandscape(window.innerWidth >= window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // 곡 & 마디 타임라인 상태
  const [songTitle, setSongTitle] = useState(WORSHIP_PRESET_SONGS[0].title);
  const [bars, setBars] = useState(() =>
    WORSHIP_PRESET_SONGS[0].bars.map((b, i) => ({ id: `b_${i}`, ...b, melody: [] }))
  );
  const [tracks, setTracks] = useState(INITIAL_TRACKS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopOn, setLoopOn] = useState(true);
  const [currentBarIdx, setCurrentBarIdx] = useState(0);
  const [currentBeat, setCurrentBeat] = useState(0); // 0..3
  const [crescendoPct, setCrescendoPct] = useState(55); // 0..100
  const [guitarStyle, setGuitarStyle] = useState('worship16'); // 'down' | 'worship16' | 'arp' | 'swell'
  const [sustainOn, setSustainOn] = useState(true);
  const [pianoOctaveShift, setPianoOctaveShift] = useState(0);
  const [activeMidiKeys, setActiveMidiKeys] = useState(new Set());

  // 악보 업로드 상태
  const [uploadedScoreImg, setUploadedScoreImg] = useState('');
  const [chordPasteText, setChordPasteText] = useState('Fmaj7 G Am7 Em7 | Fmaj7 G Am7 C/E');
  const scoreFileRef = useRef(null);

  const toast = (msg) => { if (typeof notify === 'function') notify(msg); };

  const activeBar = bars[currentBarIdx] || bars[0] || { chord: 'C', section: 'Verse' };
  const activeChord = useMemo(() => parseChordSymbol(activeBar.chord, keyOffset), [activeBar.chord, keyOffset]);

  // 12키 다이아토닉 워십 코드 패드 (기타 & 피아노 공용 코드 연결!)
  const diatonicPads = useMemo(() => {
    const base = ['C', 'Dm7', 'Em7', 'Fmaj7', 'G', 'Am7', 'G/B', 'C/E', 'F/A', 'Gsus4'];
    return base.map((sym) => parseChordSymbol(sym, keyOffset));
  }, [keyOffset]);

  // 트랙 실효 볼륨 계산 (Mute / Solo 반영)
  const effectiveVol = useCallback((trackId) => {
    const anySolo = tracks.some((t) => t.solo);
    const tr = tracks.find((t) => t.id === trackId);
    if (!tr || tr.mute) return 0;
    if (anySolo && !tr.solo) return 0;
    return tr.vol;
  }, [tracks]);

  // ============================================================================
  // 4. 풀밴드 예배 자동 반주 스케줄러 (반주자 없이도 음반급 퀄리티 연주!)
  // ============================================================================
  const playStepRef = useRef(null);
  playStepRef.current = (barIdx, beat) => {
    const bar = bars[barIdx];
    if (!bar) return;
    const ch = parseChordSymbol(bar.chord, keyOffset);
    const eng = getEngine();
    const beatSec = 60 / Math.max(45, Math.min(160, bpm));
    const dyn = 0.55 + (crescendoPct / 100) * 0.45;
    const isSoftSection = bar.section === 'Intro' || bar.section === 'Ending';
    const isBigSection = bar.section === 'Chorus' || bar.section === 'Bridge';

    // 1) Grand Piano (왼손 옥타브 + 오른손 아르페지오/컴핑)
    const pVol = effectiveVol('piano');
    if (pVol > 0) {
      if (beat === 0) {
        ch.pianoNotes.forEach((m, i) => eng.playPiano(m, pVol * dyn * (i < 2 ? 0.85 : 0.72), beatSec * 3.6));
      } else if (beat === 2) {
        ch.pianoNotes.slice(2).forEach((m) => eng.playPiano(m, pVol * dyn * 0.55, beatSec * 1.8));
      } else if (beat === 3 && isBigSection) {
        eng.playPiano(ch.pianoNotes[ch.pianoNotes.length - 1], pVol * dyn * 0.5, beatSec * 0.9);
      }
      // MusicXML 멜로디 노트가 있으면 자동 연주!
      if (Array.isArray(bar.melody) && bar.melody[beat]) {
        eng.playPiano(bar.melody[beat] + keyOffset, pVol * 0.85, beatSec * 1.1);
      }
    }

    // 2) Acoustic Guitar (리얼 6줄 스트럼/아르페지오)
    const agVol = effectiveVol('aguitar');
    if (agVol > 0 && (!isSoftSection || beat === 0)) {
      if (guitarStyle === 'arp') {
        if (beat === 0 || beat === 2) eng.playGuitarStrum(ch.guitarNotes, { vol: agVol * dyn, direction: 'arp', crescendo: crescendoPct / 100, dur: beatSec * 2.1 });
      } else if (guitarStyle === 'swell') {
        if (beat === 0) eng.playGuitarStrum(ch.guitarNotes, { vol: agVol * dyn, direction: 'swell', crescendo: crescendoPct / 100, dur: beatSec * 3.8 });
      } else {
        if (beat === 0 || beat === 2) eng.playGuitarStrum(ch.guitarNotes, { vol: agVol * dyn, direction: 'down', crescendo: crescendoPct / 100, dur: beatSec * 1.4 });
        if (beat === 1 || beat === 3) eng.playGuitarStrum(ch.guitarNotes.slice(2), { vol: agVol * dyn * 0.65, direction: 'up', crescendo: crescendoPct / 100, dur: beatSec * 0.8 });
      }
    }

    // 3) Electric Guitar Swell (크레센도 스웰)
    const egVol = effectiveVol('eguitar');
    if (egVol > 0 && beat === 0 && (isBigSection || crescendoPct >= 65)) {
      eng.playGuitarStrum(ch.guitarNotes.map((m) => m + 12), { vol: egVol * dyn * 0.8, direction: 'swell', electric: true, crescendo: crescendoPct / 100, dur: beatSec * 3.9 });
    }

    // 4) Warm Bass
    const bVol = effectiveVol('bass');
    if (bVol > 0 && !isSoftSection) {
      if (beat === 0) eng.playBass(ch.bassMidi, bVol * dyn, beatSec * 2.2);
      else if (beat === 2) eng.playBass(ch.bassMidi, bVol * dyn * 0.85, beatSec * 1.5);
    }

    // 5) Worship Drums (발라드/워십 리듬)
    const dVol = effectiveVol('drums');
    if (dVol > 0 && !isSoftSection) {
      eng.playDrum('hat', dVol * dyn * (isBigSection ? 0.85 : 0.5));
      if (beat === 0 || (beat === 2 && isBigSection)) eng.playDrum('kick', dVol * dyn);
      if (beat === 2 || (beat === 3 && isBigSection && crescendoPct > 75)) eng.playDrum('snare', dVol * dyn * 0.85);
    }

    // 6) Ambient Pad & Strings Ensemble
    if (beat === 0) {
      const padVol = effectiveVol('pad');
      if (padVol > 0) eng.playPadOrStrings(ch.pianoNotes.slice(2), padVol * dyn, beatSec * 4.2, false);
      const strVol = effectiveVol('strings');
      if (strVol > 0 && (isBigSection || crescendoPct >= 60)) {
        eng.playPadOrStrings(ch.pianoNotes.slice(2), strVol * dyn, beatSec * 4.2, true);
      }
    }
  };

  useEffect(() => {
    if (!isPlaying) return undefined;
    let barIdx = currentBarIdx;
    let beat = currentBeat;
    playStepRef.current(barIdx, beat);

    const ms = Math.round((60 / Math.max(45, Math.min(160, bpm))) * 1000);
    const id = setInterval(() => {
      beat += 1;
      if (beat >= 4) {
        beat = 0;
        barIdx += 1;
        if (barIdx >= bars.length) {
          if (loopOn) barIdx = 0;
          else { setIsPlaying(false); return; }
        }
      }
      setCurrentBarIdx(barIdx);
      setCurrentBeat(beat);
      playStepRef.current(barIdx, beat);
    }, ms);
    return () => clearInterval(id);
  }, [isPlaying, bpm, loopOn, bars.length]);

  // 악보 파일 업로드 핸들러 (이미지 / PDF / MusicXML)
  const handleScoreUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    if (name.endsWith('.xml') || name.endsWith('.musicxml')) {
      const txt = await file.text();
      const parsed = parseMusicXmlToBars(txt);
      if (parsed) {
        setBars(parsed);
        setSongTitle(file.name.replace(/\.(music)?xml$/i, ''));
        setCurrentBarIdx(0);
        toast(`MusicXML 악보 파싱 완료! (${parsed.length}마디 풀밴드 자동 편곡됨)`);
      } else {
        toast('MusicXML 마디를 읽지 못했습니다.');
      }
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedScoreImg(String(reader.result || ''));
        setSongTitle(file.name.replace(/\.[^.]+$/, ''));
        toast('악보 이미지 로드 완료! 마디별 코드를 확인하고 바로 풀밴드 연주를 시작하세요.');
      };
      reader.readAsDataURL(file);
    } else {
      toast('악보 이미지(PNG/JPG) 또는 MusicXML(.xml/.musicxml) 파일을 올려주세요.');
    }
    e.target.value = '';
  };

  // 피아노 건반 생성 (세로 2옥타브 C3~B4 / 가로·와이드 5옥타브 61건반 C2~C7!)
  const pianoKeys = useMemo(() => {
    const startOct = (isLandscape && pianoWideMode) ? 2 : 3;
    const octCount = (isLandscape && pianoWideMode) ? 5 : 2;
    const startMidi = (startOct + 1 + pianoOctaveShift) * 12;
    const totalSemis = octCount * 12 + 1;
    const keys = [];
    for (let i = 0; i < totalSemis; i++) {
      const m = startMidi + i;
      const pc = ((m % 12) + 12) % 12;
      const isBlack = [1, 3, 6, 8, 10].includes(pc);
      keys.push({ midi: m, name: midiToName(m), isBlack, pc });
    }
    return keys;
  }, [isLandscape, pianoWideMode, pianoOctaveShift]);

  const whiteKeys = useMemo(() => pianoKeys.filter((k) => !k.isBlack), [pianoKeys]);

  const triggerPianoKey = (midi) => {
    getEngine().playPiano(midi, 0.78, sustainOn ? 2.4 : 0.7);
    setActiveMidiKeys((prev) => new Set(prev).add(midi));
    setTimeout(() => {
      setActiveMidiKeys((prev) => {
        const next = new Set(prev);
        next.delete(midi);
        return next;
      });
    }, 320);
  };

  const triggerGuitarChordPad = (chordObj, dir = 'down') => {
    getEngine().playGuitarStrum(chordObj.guitarNotes, {
      vol: 0.85,
      direction: dir,
      crescendo: crescendoPct / 100,
      electric: dir === 'swell',
      dur: dir === 'swell' ? 2.4 : 1.5
    });
    // 현재 마디 코드도 시각적으로 하이라이트
    setBars((prev) => prev.map((b, i) => (i === currentBarIdx ? { ...b, chord: chordObj.label } : b)));
  };

  return (
    <div className="w-full h-full flex flex-col gap-3 text-slate-100 select-none">
      {/* 상단 프로 DAW 트랜스포트 바 */}
      <div className="rounded-2xl bg-[#11151E] border border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xl">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-mono text-[10.5px] font-black tracking-wider">
            PRO WORSHIP DAW
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className={`h-9 px-4 rounded-xl font-black text-[12px] inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              isPlaying ? 'bg-rose-500 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? '일시정지' : '풀밴드 자동반주'}</span>
          </button>
          <button
            type="button"
            onClick={() => { setIsPlaying(false); setCurrentBarIdx(0); setCurrentBeat(0); }}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer"
            title="정지 및 처음으로"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => setLoopOn((v) => !v)}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
              loopOn ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-white/5 border-white/10 text-slate-400'
            }`}
            title="구간 반복"
          >
            <Repeat className="w-4 h-4" />
          </button>

          {/* BPM & Key 전조 */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-black/40 border border-white/10 font-mono text-[11.5px]">
            <span className="text-slate-400">BPM</span>
            <input
              type="number"
              min={48}
              max={150}
              value={bpm}
              onChange={(e) => setBpm?.(Number(e.target.value))}
              className="w-12 bg-transparent text-amber-300 font-black outline-none text-center"
            />
            <span className="text-white/20">|</span>
            <span className="text-slate-400">KEY</span>
            <button type="button" onClick={() => setKeyOffset?.((k) => Math.max(-6, k - 1))} className="px-1.5 rounded bg-white/10 cursor-pointer">-</button>
            <span className="text-sky-300 font-black w-7 text-center">{keyOffset > 0 ? `+${keyOffset}` : keyOffset}</span>
            <button type="button" onClick={() => setKeyOffset?.((k) => Math.min(6, k + 1))} className="px-1.5 rounded bg-white/10 cursor-pointer">+</button>
          </div>

          {/* 실시간 크레센도 다이내믹 마스터 */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px]">
            <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-bold text-amber-200 whitespace-nowrap">크레센도</span>
            <input
              type="range"
              min={15}
              max={100}
              value={crescendoPct}
              onChange={(e) => setCrescendoPct(Number(e.target.value))}
              className="w-20 accent-amber-400"
            />
            <span className="font-mono font-black text-amber-300 w-8">{crescendoPct}%</span>
          </div>
        </div>

        {/* 서브 뷰 스위처 + 악보 업로드 */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <input ref={scoreFileRef} type="file" accept="image/*,.xml,.musicxml" className="hidden" onChange={handleScoreUpload} />
          <button
            type="button"
            onClick={() => scoreFileRef.current?.click()}
            className="h-9 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-[11.5px] font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> 악보 업로드 (이미지·MusicXML)
          </button>

          <div className="flex p-0.5 rounded-xl bg-black/50 border border-white/10">
            {[
              { id: 'daw', label: '음반 7트랙 DAW', icon: Sliders },
              { id: 'piano', label: '61건반 피아노', icon: Music },
              { id: 'guitar', label: '리얼 기타 크레센도', icon: Sparkles }
            ].map((tb) => {
              const IC = tb.icon;
              return (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setSubTab(tb.id)}
                  className={`h-8 px-3 rounded-lg text-[11.5px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    subTab === tb.id ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <IC className="w-3.5 h-3.5" /> {tb.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 현재 연주 중인 코드 & 마디 상태 바 (항상 표시) */}
      <div className="rounded-2xl bg-[#151A26] border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/40 font-mono text-[18px] font-black text-amber-300">
            {activeChord.label}
          </div>
          <div className="min-w-0">
            <div className="text-[13px] font-black truncate">{songTitle}</div>
            <div className="text-[11px] font-mono text-slate-400">
              BAR {currentBarIdx + 1} / {bars.length} · BEAT {currentBeat + 1}/4 · {activeBar.section}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {WORSHIP_PRESET_SONGS.map((sg) => (
            <button
              key={sg.id}
              type="button"
              onClick={() => {
                setSongTitle(sg.title);
                setBpm?.(sg.bpm);
                setBars(sg.bars.map((b, i) => ({ id: `${sg.id}_${i}`, ...b, melody: [] })));
                setCurrentBarIdx(0);
                toast(`[${sg.title}] 풀밴드 편곡 로드됨`);
              }}
              className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold whitespace-nowrap cursor-pointer"
            >
              {sg.title}
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: 음반급 7-Track 멀티트랙 DAW + 악보 자동연주 타임라인
      ===================================================================== */}
      {subTab === 'daw' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
          {/* 좌측/중앙 8칸: 멀티트랙 믹서 & 마디 코드 타임라인 */}
          <div className="xl:col-span-8 rounded-2xl bg-[#11151E] border border-white/10 p-3.5 space-y-3 overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-black flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-400" /> 7-Track 예배 풀밴드 믹서 (Bitwig · 발라드 음반 구성)
              </div>
              <span className="text-[11px] text-slate-400 font-mono">M: 음소거 · S: 솔로</span>
            </div>

            <div className="space-y-1.5">
              {tracks.map((tr) => {
                const eff = effectiveVol(tr.id);
                return (
                  <div key={tr.id} className="grid grid-cols-12 items-center gap-2 p-2 rounded-xl bg-white/[0.04] border border-white/[0.07]">
                    <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-7 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                      <div className="min-w-0">
                        <div className="text-[12px] font-extrabold truncate">{tr.name}</div>
                        <div className="text-[9.5px] font-mono text-slate-400">{tr.short} · {Math.round(tr.vol * 100)}%</div>
                      </div>
                    </div>
                    <div className="col-span-3 sm:col-span-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, mute: !x.mute } : x)))}
                        className={`w-7 h-7 rounded-lg text-[10.5px] font-black cursor-pointer ${tr.mute ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-300'}`}
                      >
                        M
                      </button>
                      <button
                        type="button"
                        onClick={() => setTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, solo: !x.solo } : x)))}
                        className={`w-7 h-7 rounded-lg text-[10.5px] font-black cursor-pointer ${tr.solo ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'}`}
                      >
                        S
                      </button>
                    </div>
                    <div className="col-span-5 sm:col-span-3 flex items-center gap-2">
                      {eff === 0 ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={tr.vol}
                        onChange={(e) => setTracks((prev) => prev.map((x) => (x.id === tr.id ? { ...x, vol: Number(e.target.value) } : x)))}
                        className="w-full accent-amber-400"
                      />
                    </div>
                    {/* 실시간 트랙 리전 시각화 바 */}
                    <div className="hidden sm:flex col-span-4 h-6 rounded-lg bg-black/40 overflow-hidden items-center px-1 gap-0.5">
                      {bars.slice(0, 16).map((b, bi) => {
                        const isCur = bi === currentBarIdx;
                        return (
                          <div
                            key={b.id || bi}
                            onClick={() => setCurrentBarIdx(bi)}
                            className="flex-1 h-4 rounded-sm cursor-pointer transition-all"
                            style={{
                              backgroundColor: eff > 0 ? tr.color : '#334155',
                              opacity: isCur ? 1 : eff > 0 ? 0.35 : 0.15
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 마디별 코드 진행 그리드 (클릭 시 즉시 점프 & 수정 가능) */}
            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-black text-amber-300">마디별 코드 진행 ({bars.length}마디 · 클릭해 즉시 점프/편집)</span>
                <button
                  type="button"
                  onClick={() => setBars((p) => [...p, { id: `b_${Date.now()}`, chord: 'C', section: 'Chorus', melody: [] }])}
                  className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> 마디 추가
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                {bars.map((b, idx) => {
                  const isCur = idx === currentBarIdx;
                  const parsed = parseChordSymbol(b.chord, keyOffset);
                  return (
                    <div
                      key={b.id || idx}
                      onClick={() => setCurrentBarIdx(idx)}
                      className={`p-2 rounded-xl border cursor-pointer transition-all ${
                        isCur ? 'bg-amber-500/25 border-amber-400 ring-1 ring-amber-400' : 'bg-white/[0.04] border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                        <span>{idx + 1}</span>
                        <span>{b.section.slice(0, 3)}</span>
                      </div>
                      <input
                        type="text"
                        value={b.chord}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setBars((prev) => prev.map((x, i) => (i === idx ? { ...x, chord: e.target.value } : x)))}
                        className="w-full bg-transparent font-mono text-[13px] font-black text-white outline-none mt-0.5"
                      />
                      {keyOffset !== 0 && <div className="text-[9.5px] font-mono text-sky-300">→ {parsed.label}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 우측 4칸: 악보 이미지 뷰어 & 찬양 코드표 빠른 자동 편곡 */}
          <div className="xl:col-span-4 rounded-2xl bg-[#11151E] border border-white/10 p-3.5 flex flex-col gap-3">
            <div className="text-[13px] font-black flex items-center gap-1.5">
              <FileMusic className="w-4 h-4 text-sky-400" /> 악보 뷰어 · 코드표 즉시 자동 편곡
            </div>
            {uploadedScoreImg ? (
              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-white max-h-[240px]">
                <img src={uploadedScoreImg} alt="업로드된 악보" className="w-full h-full object-contain max-h-[240px]" />
                <button
                  type="button"
                  onClick={() => setUploadedScoreImg('')}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => scoreFileRef.current?.click()}
                className="h-32 rounded-xl border border-dashed border-white/20 hover:border-sky-400/60 bg-white/[0.02] flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-sky-300 cursor-pointer transition-colors"
              >
                <Upload className="w-5 h-5" />
                <span className="text-[12px] font-bold">악보 이미지 또는 MusicXML 업로드</span>
                <span className="text-[10.5px] opacity-75">업로드 즉시 7트랙 풀밴드 편곡 연동</span>
              </button>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 block">찬양 코드표 텍스트 붙여넣기 → 1초 자동 반주</label>
              <textarea
                rows={3}
                value={chordPasteText}
                onChange={(e) => setChordPasteText(e.target.value)}
                placeholder="예: C G/B Am7 Em7 | F C/E Dm7 G7"
                className="w-full p-2.5 rounded-xl bg-black/40 border border-white/15 font-mono text-[12px] text-white outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => {
                  const parsed = parseChordSheetText(chordPasteText);
                  if (!parsed) return toast('유효한 코드(C, G/B, Am7 등)를 입력해 주세요.');
                  setBars(parsed);
                  setCurrentBarIdx(0);
                  toast(`코드표 ${parsed.length}마디 풀밴드 편곡 완료! 재생 버튼을 누르세요.`);
                }}
                className="w-full h-9 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[12px] cursor-pointer"
              >
                코드표로 7트랙 자동 반주 생성
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: 가로/세로 자동 확장 61건반 프로페셔널 피아노 + 코드 연결
      ===================================================================== */}
      {subTab === 'piano' && (
        <div className="flex-1 min-h-0 rounded-2xl bg-[#11151E] border border-white/10 p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-black text-amber-300">
                프로 그랜드 피아노 ({isLandscape && pianoWideMode ? '61건반 5옥타브 확장' : '2옥타브 콤팩트'})
              </span>
              <button
                type="button"
                onClick={() => setPianoWideMode((v) => !v)}
                className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {pianoWideMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{pianoWideMode ? '2옥타브' : '5옥타브 풀확장'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSustainOn((v) => !v)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-black cursor-pointer ${
                  sustainOn ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                서스테인 페달 {sustainOn ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <button type="button" onClick={() => setPianoOctaveShift((o) => Math.max(-2, o - 1))} className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
              <span className="px-2">OCT {pianoOctaveShift >= 0 ? `+${pianoOctaveShift}` : pianoOctaveShift}</span>
              <button type="button" onClick={() => setPianoOctaveShift((o) => Math.min(2, o + 1))} className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>

          {/* 원터치 피아노 코드 패드 (왼손+오른손 풀 보이싱 즉시 연주) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {diatonicPads.map((cp) => (
              <button
                key={cp.label}
                type="button"
                onPointerDown={() => {
                  cp.pianoNotes.forEach((m) => triggerPianoKey(m));
                }}
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 font-mono text-[12.5px] font-black shrink-0 cursor-pointer transition-colors"
              >
                {cp.label}
              </button>
            ))}
          </div>

          {/* 61건반 확장 피아노 키보드 (가로 모드 풀 폭 지원) */}
          <div className="flex-1 min-h-[210px] overflow-x-auto rounded-xl bg-[#090B10] p-2 border border-white/10">
            <div className="relative h-full min-h-[190px] flex" style={{ minWidth: `${whiteKeys.length * (isLandscape && pianoWideMode ? 32 : 46)}px` }}>
              {whiteKeys.map((wk) => {
                const isChordNote = activeChord.pianoNotes.some((m) => m % 12 === wk.pc);
                const isPressed = activeMidiKeys.has(wk.midi);
                return (
                  <button
                    key={wk.midi}
                    type="button"
                    onPointerDown={() => triggerPianoKey(wk.midi)}
                    className={`flex-1 h-full border border-slate-300 rounded-b-lg relative flex flex-col justify-end items-center pb-2 cursor-pointer transition-colors ${
                      isPressed
                        ? 'bg-amber-300'
                        : isChordNote
                        ? 'bg-sky-50 hover:bg-amber-100'
                        : 'bg-white hover:bg-slate-100'
                    }`}
                  >
                    {isChordNote && <span className="w-2 h-2 rounded-full bg-sky-500 mb-1" />}
                    <span className="text-[9.5px] font-mono font-bold text-slate-600">{wk.name}</span>
                  </button>
                );
              })}

              {/* 검은 건반 오버레이 */}
              {pianoKeys.map((k) => {
                if (!k.isBlack) return null;
                const prevWhiteIdx = whiteKeys.findIndex((w) => w.midi === k.midi - 1);
                if (prevWhiteIdx < 0) return null;
                const leftPct = ((prevWhiteIdx + 0.68) / whiteKeys.length) * 100;
                const widthPct = (0.64 / whiteKeys.length) * 100;
                const isPressed = activeMidiKeys.has(k.midi);
                return (
                  <button
                    key={k.midi}
                    type="button"
                    onPointerDown={(e) => { e.stopPropagation(); triggerPianoKey(k.midi); }}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    className={`absolute top-0 h-[60%] rounded-b-md z-10 border border-black shadow-lg cursor-pointer transition-colors ${
                      isPressed ? 'bg-amber-400' : 'bg-gradient-to-b from-slate-800 to-black hover:from-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: 리얼 기타 크레센도 · 6줄 프렛보드 · 피아노식 코드 연결 덱
      ===================================================================== */}
      {subTab === 'guitar' && (
        <div className="flex-1 min-h-0 rounded-2xl bg-[#11151E] border border-white/10 p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[14px] font-black text-amber-300">리얼 6줄 기타 크레센도 · 코드 연결 덱</div>
              <div className="text-[11px] text-slate-400">피아노처럼 코드 패드를 누르면 6줄 전체 스트럼·아르페지오·크레센도 스웰이 자연스럽게 연결됩니다.</div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'down', label: '다운 스트럼' },
                { id: 'worship16', label: '16비트 워십' },
                { id: 'arp', label: '아르페지오' },
                { id: 'swell', label: '크레센도 스웰' }
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setGuitarStyle(st.id)}
                  className={`h-8 px-3 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${
                    guitarStyle === st.id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D 다크 우드 6줄 프렛보드 시각화 (IMG_5101 스타일) */}
          <div className="rounded-2xl bg-gradient-to-b from-[#2A1D15] via-[#1E140E] to-[#140D09] border border-amber-500/25 p-4 relative overflow-hidden">
            <div className="grid grid-cols-6 gap-0 border-l-4 border-amber-200/80">
              {[1, 2, 3, 4, 5, 6].map((fret) => (
                <div key={fret} className="border-r border-amber-200/25 py-1 text-center font-mono text-[10px] text-amber-200/50">
                  {fret}F
                </div>
              ))}
            </div>
            <div className="space-y-3 py-3 relative">
              {['E4', 'B3', 'G3', 'D3', 'A2', 'E2'].map((sName, revIdx) => {
                const sIdx = 5 - revIdx;
                const fretVal = activeChord.guitarFrets[sIdx];
                return (
                  <div key={sName} className="relative flex items-center h-4">
                    <span className="w-7 font-mono text-[10px] text-amber-200/60 shrink-0">{sName}</span>
                    <div
                      className="flex-1 rounded-full relative"
                      style={{
                        height: `${1.5 + revIdx * 0.45}px`,
                        background: fretVal >= 0
                          ? 'linear-gradient(90deg, #FDE68A, #F59E0B, #FEF3C7)'
                          : 'rgba(255,255,255,0.16)'
                      }}
                    >
                      {fretVal > 0 && (
                        <span
                          style={{ left: `${((fretVal - 0.5) / 6) * 100}%` }}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-mono text-[11px] font-black flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.85)]"
                        >
                          {fretVal}
                        </span>
                      )}
                      {fretVal === 0 && (
                        <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border border-amber-300 text-amber-300 font-mono text-[9px] flex items-center justify-center">
                          O
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 피아노식 다이아토닉 코드 연결 패드 + 즉석 크레센도 스트럼 */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {diatonicPads.map((cp) => (
              <button
                key={cp.label}
                type="button"
                onPointerDown={() => triggerGuitarChordPad(cp, guitarStyle === 'arp' ? 'arp' : guitarStyle === 'swell' ? 'swell' : 'down')}
                className="h-14 rounded-2xl bg-white/[0.06] hover:bg-amber-400/20 border border-white/15 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all active:scale-95"
              >
                <span className="font-mono text-[16px] font-black text-white">{cp.label}</span>
                <span className="text-[10px] text-amber-300/80 font-bold">6줄 {guitarStyle === 'swell' ? '크레센도' : guitarStyle === 'arp' ? '아르페지오' : '스트럼'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
