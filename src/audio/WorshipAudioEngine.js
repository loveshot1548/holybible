// src/audio/WorshipAudioEngine.js
// 해성교회 뮤직 스튜디오 Pro v4.0 — 안정화 하이브리드 멀티샘플 + Sunday Keys 스타일 크로스페이드 드론 패드 + 브라우저 DSP 음원/악보 분석 엔진
// - Voice Guard (최대 동시발음 28보이스 제한 + 스무스 보이스 스틸링) & 2단 마스터 리미터(클리핑·프리징 0%)
// - 크로스페이드 워십 패드 그룹 (코드 변경 시 이전 화음 280ms 자동 페이드아웃 -> 불협화음 잔향 겹침 0%)
// - Sunday Keys 스타일 무한 지속 Tonic Drone Pad (12키 자동 추종 · 1.8초 이퀄파워 크로스페이드 · 컷오프/쉬머 실시간 조절)
// - 마스터 버스 스트립 DSP (글루 컴프레서 + 웜/에어 틸트 EQ + 브릭월 리미터 + 스테레오 L/R 피크 & LUFS 추정 미터)
// - Moises 스타일 음원 DSP 분석 (Novelty 송폼 분할 + 구간별 코드 진행 추정 + Mid-Side 보컬 감쇄 연습 필터)
// - HTML5 Canvas 수평 투영(Horizontal Projection) 기반 A4 악보 오선 단 자동 분할기

export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const INSTRUMENT_META = [
  {
    id: 'piano',
    label: '피아노 · EP',
    short: 'PIANO',
    koShort: '피아노',
    variants: [
      { id: 'grand', label: 'Salamander 그랜드', bankKey: 'piano_grand' },
      { id: 'felt', label: '웜 펠트 피아노', bankKey: 'piano_grand' },
      { id: 'rhodes', label: '빈티지 로즈 EP', bankKey: 'piano_rhodes' }
    ]
  },
  {
    id: 'drums',
    label: '어쿠스틱 드럼',
    short: 'DRUMS',
    koShort: '드럼',
    variants: [
      { id: 'worship', label: '워십 스튜디오 킷', bankKey: 'drums' },
      { id: 'tight', label: '타이트 모던 킷', bankKey: 'drums' },
      { id: 'lofi', label: '빈티지 로파이 킷', bankKey: 'drums' }
    ]
  },
  {
    id: 'bass',
    label: '일렉 베이스',
    short: 'BASS',
    koShort: '베이스',
    variants: [
      { id: 'finger', label: '핑거 재즈 베이스', bankKey: 'bass_finger' },
      { id: 'pick', label: '어택 픽 베이스', bankKey: 'bass_pick' },
      { id: 'sub', label: '딥 아날로그 서브', bankKey: 'bass_finger' }
    ]
  },
  {
    id: 'acoustic',
    label: '어쿠스틱 통기타',
    short: 'ACOUSTIC',
    koShort: '통기타',
    variants: [
      { id: 'steel', label: '스틸 6현 기타', bankKey: 'acoustic_steel' },
      { id: 'nylon', label: '따뜻한 나일론 기타', bankKey: 'acoustic_nylon' },
      { id: 'bright', label: '브라이트 스트럼', bankKey: 'acoustic_steel' }
    ]
  },
  {
    id: 'electric',
    label: '일렉트릭 기타',
    short: 'ELECTRIC',
    koShort: '일렉기타',
    variants: [
      { id: 'swell', label: '워십 스웰 · 딜레이', bankKey: 'electric_clean' },
      { id: 'clean', label: '클린 아르페지오', bankKey: 'electric_clean' },
      { id: 'crunch', label: '튜브 오버드라이브', bankKey: 'electric_crunch' }
    ]
  },
  {
    id: 'synth',
    label: '워십 신스 패드',
    short: 'SYNTH',
    koShort: '워십패드',
    variants: [
      { id: 'pad', label: '웜 아날로그 패드', bankKey: 'synth_warm' },
      { id: 'shimmer', label: '힐송 쉬머 패드', bankKey: 'synth_warm' },
      { id: 'pluck', label: '모던 신스 플럭', bankKey: 'synth_warm' }
    ]
  }
];

export const DRUM_LANES = [
  { id: 'kick', label: 'KICK', koLabel: '킥', key: '1' },
  { id: 'snare', label: 'SNARE', koLabel: '스네어', key: '2' },
  { id: 'hihatClosed', label: 'HH-C', koLabel: '하이햇', key: '3' },
  { id: 'hihatOpen', label: 'HH-O', koLabel: '오픈햇', key: '4' },
  { id: 'clap', label: 'CLAP', koLabel: '클랩', key: '5' },
  { id: 'tomHigh', label: 'TOM-H', koLabel: '하이탐', key: '6' },
  { id: 'tomLow', label: 'TOM-L', koLabel: '로우탐', key: '7' },
  { id: 'crash', label: 'CRASH', koLabel: '크래시', key: '8' }
];

const MUSYNG_CDN = 'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/MusyngKite';
const SALAMANDER_CDN = 'https://tonejs.github.io/audio/salamander';
const TONE_DRUMS_CDN = 'https://tonejs.github.io/audio/drum-samples/acoustic-kit';

export const SAMPLE_BANK_SPECS = {
  piano_grand: {
    label: 'Salamander C5 그랜드 피아노',
    type: 'melodic',
    notes: [
      { midi: 36, file: 'C2.mp3', cdn: `${SALAMANDER_CDN}/C2.mp3` },
      { midi: 42, file: 'Fs2.mp3', cdn: `${SALAMANDER_CDN}/Fs2.mp3` },
      { midi: 48, file: 'C3.mp3', cdn: `${SALAMANDER_CDN}/C3.mp3` },
      { midi: 54, file: 'Fs3.mp3', cdn: `${SALAMANDER_CDN}/Fs3.mp3` },
      { midi: 60, file: 'C4.mp3', cdn: `${SALAMANDER_CDN}/C4.mp3` },
      { midi: 66, file: 'Fs4.mp3', cdn: `${SALAMANDER_CDN}/Fs4.mp3` },
      { midi: 72, file: 'C5.mp3', cdn: `${SALAMANDER_CDN}/C5.mp3` },
      { midi: 78, file: 'Fs5.mp3', cdn: `${SALAMANDER_CDN}/Fs5.mp3` },
      { midi: 84, file: 'C6.mp3', cdn: `${SALAMANDER_CDN}/C6.mp3` }
    ]
  },
  piano_rhodes: {
    label: 'MusyngKite 빈티지 로즈 EP',
    type: 'melodic',
    notes: [48, 52, 55, 60, 64, 67, 72, 76, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/electric_piano_1-mp3/${nm}.mp3` };
    })
  },
  bass_finger: {
    label: 'MusyngKite 핑거 일렉 베이스',
    type: 'melodic',
    notes: [28, 31, 36, 40, 43, 48, 52].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/electric_bass_finger-mp3/${nm}.mp3` };
    })
  },
  bass_pick: {
    label: 'MusyngKite 픽 일렉 베이스',
    type: 'melodic',
    notes: [28, 31, 36, 40, 43, 48, 52].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/electric_bass_pick-mp3/${nm}.mp3` };
    })
  },
  acoustic_steel: {
    label: 'MusyngKite 스틸 어쿠스틱 통기타',
    type: 'melodic',
    notes: [40, 45, 50, 55, 60, 64, 69, 74].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/acoustic_guitar_steel-mp3/${nm}.mp3` };
    })
  },
  acoustic_nylon: {
    label: 'MusyngKite 나일론 통기타',
    type: 'melodic',
    notes: [40, 45, 50, 55, 60, 64, 69, 74].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/acoustic_guitar_nylon-mp3/${nm}.mp3` };
    })
  },
  electric_clean: {
    label: 'MusyngKite 클린 일렉기타',
    type: 'melodic',
    notes: [45, 50, 55, 60, 64, 69, 74, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/electric_guitar_clean-mp3/${nm}.mp3` };
    })
  },
  electric_crunch: {
    label: 'MusyngKite 오버드라이브 일렉기타',
    type: 'melodic',
    notes: [45, 50, 55, 60, 64, 69, 74, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/overdriven_guitar-mp3/${nm}.mp3` };
    })
  },
  synth_warm: {
    label: 'Warm Analog Worship Pad',
    type: 'melodic',
    notes: [48, 55, 60, 67, 72, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/pad_2_warm-mp3/${nm}.mp3` };
    })
  },
  drums: {
    label: '어쿠스틱 스튜디오 드럼 킷',
    type: 'drums',
    kit: {
      kick: { file: 'kick.mp3', cdn: `${TONE_DRUMS_CDN}/kick.mp3` },
      snare: { file: 'snare.mp3', cdn: `${TONE_DRUMS_CDN}/snare.mp3` },
      hihatClosed: { file: 'hihat.mp3', cdn: `${TONE_DRUMS_CDN}/hihat.mp3` },
      tomHigh: { file: 'tom1.mp3', cdn: `${TONE_DRUMS_CDN}/tom1.mp3` },
      tomLow: { file: 'tom3.mp3', cdn: `${TONE_DRUMS_CDN}/tom3.mp3` }
    }
  }
};

export function midiToFlatName(midi) {
  const oct = Math.floor(midi / 12) - 1;
  return `${FLAT_NAMES[((midi % 12) + 12) % 12]}${oct}`;
}

export function parseNoteNameToMidi(filename) {
  const clean = String(filename || '').replace(/\.[^.]+$/, '').replace(/s(\d)$/i, '#$1');
  const m = clean.match(/([A-Ga-g])([#b]?)(-?\d)$/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const acc = m[2];
  const oct = Number(m[3]);
  const noteStr = `${letter}${acc}`;
  let idx = SHARP_NAMES.indexOf(noteStr);
  if (idx < 0) idx = FLAT_NAMES.indexOf(noteStr);
  if (idx < 0) return null;
  return (oct + 1) * 12 + idx;
}

// 모던 워십 클린 보이싱 (근음+5도+9도+3도 오픈 보이싱 -> 탁한 저음 뭉침 0%)
export const CHORD_LIBRARY = {
  I: { label: 'I (add9)', suffix: '', intervals: [0, 4, 7, 14], bass: 0 },
  ii: { label: 'ii (m7)', suffix: 'm7', intervals: [2, 5, 9, 12], bass: 2 },
  iii: { label: 'iii (m7)', suffix: 'm7', intervals: [4, 7, 11, 14], bass: 4 },
  IV: { label: 'IV (Maj7)', suffix: 'M7', intervals: [5, 9, 12, 16], bass: 5 },
  V: { label: 'V (add9)', suffix: '', intervals: [7, 11, 14, 19], bass: 7 },
  vi: { label: 'vi (m7)', suffix: 'm7', intervals: [9, 12, 16, 19], bass: 9 },
  'I/3': { label: 'I/3', suffix: '/3', intervals: [0, 7, 12, 16], bass: 4 },
  'IV/5': { label: 'V sus4', suffix: 'sus4', intervals: [7, 12, 14, 19], bass: 7 },
  bVII: { label: 'bVII', suffix: '', intervals: [10, 14, 17, 22], bass: 10 }
};

export function formatChordName(degree, keyOffset = 0) {
  const ch = CHORD_LIBRARY[degree] || CHORD_LIBRARY.I;
  if (degree === 'I/3') {
    const root = NOTE_NAMES[(keyOffset + 0) % 12];
    const third = NOTE_NAMES[(keyOffset + 4) % 12];
    return `${root}/${third}`;
  }
  const rootSemitone = (keyOffset + (ch.bass % 12) + 12) % 12;
  return `${NOTE_NAMES[rootSemitone]}${ch.suffix}`;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getChordMidiNotes(degree, keyOffset = 0, baseOctave = 4) {
  const ch = CHORD_LIBRARY[degree] || CHORD_LIBRARY.I;
  const rootBase = 12 * (baseOctave + 1) + keyOffset;
  return {
    bassMidi: 12 * 3 + ((keyOffset + ch.bass) % 12),
    notes: ch.intervals.map((iv) => rootBase + iv)
  };
}

export function createDefaultTracksConfig() {
  return {
    piano: {
      enabled: true, solo: false, volume: 0.8, pan: -0.1,
      reverbSend: 0.34, delaySend: 0.08,
      eqLow: 1, eqMid: 0, eqHigh: 1,
      variant: 'grand', pattern: 'arp',
      attack: 0.008, decay: 0.45, sustain: 0.4, release: 1.4,
      cutoff: 7200, resonance: 0.9, drive: 0
    },
    drums: {
      enabled: true, solo: false, volume: 0.76, pan: 0,
      reverbSend: 0.2, delaySend: 0.0,
      eqLow: 2, eqMid: 0, eqHigh: 2,
      variant: 'worship', pattern: 'seq',
      attack: 0.002, decay: 0.2, sustain: 0.1, release: 0.25,
      cutoff: 12000, resonance: 1.0, drive: 6
    },
    bass: {
      enabled: true, solo: false, volume: 0.78, pan: 0,
      reverbSend: 0.04, delaySend: 0.0,
      eqLow: 3, eqMid: -1, eqHigh: -2,
      variant: 'finger', pattern: 'pulse',
      attack: 0.012, decay: 0.35, sustain: 0.65, release: 0.42,
      cutoff: 1200, resonance: 1.8, drive: 10
    },
    acoustic: {
      enabled: true, solo: false, volume: 0.64, pan: 0.26,
      reverbSend: 0.26, delaySend: 0.08,
      eqLow: -2, eqMid: 1, eqHigh: 3,
      variant: 'steel', pattern: 'strum',
      attack: 0.004, decay: 0.3, sustain: 0.45, release: 1.25,
      cutoff: 6800, resonance: 1.0, drive: 0
    },
    electric: {
      enabled: true, solo: false, volume: 0.6, pan: -0.26,
      reverbSend: 0.52, delaySend: 0.58,
      eqLow: -2, eqMid: 2, eqHigh: 1,
      variant: 'swell', pattern: 'swell',
      attack: 0.12, decay: 0.5, sustain: 0.65, release: 1.8,
      cutoff: 4000, resonance: 1.3, drive: 24
    },
    synth: {
      enabled: true, solo: false, volume: 0.58, pan: 0.04,
      reverbSend: 0.62, delaySend: 0.18,
      eqLow: 0, eqMid: -2, eqHigh: 1,
      variant: 'pad', pattern: 'whole',
      attack: 0.45, decay: 0.8, sustain: 0.78, release: 1.1,
      cutoff: 1650, resonance: 1.1, drive: 0
    }
  };
}

export function createEmptyDrumGrid() {
  const g = {};
  DRUM_LANES.forEach((l) => { g[l.id] = Array(16).fill(false); });
  return g;
}

function makeSteps(indices) {
  const arr = Array(16).fill(false);
  indices.forEach((i) => { if (i >= 0 && i < 16) arr[i] = true; });
  return arr;
}

export const STUDIO_PRESETS = [
  {
    id: 'prayer_deep',
    label: '기도회 · 딥 앰비언트',
    target: 'worship_live',
    desc: '웜 펠트 피아노 + 크로스페이드 쉬머 패드 + 점8분 스웰 기타',
    bpm: 68,
    keyOffset: 0,
    progression: ['IV', 'I', 'V', 'vi'],
    vjScene: 'cathedral_dust',
    vjPalette: 'tungsten',
    drumGrid: {
      kick: makeSteps([0, 8]),
      snare: makeSteps([]),
      hihatClosed: makeSteps([]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([0, 6, 12]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.84, variant: 'felt', pattern: 'arp', reverbSend: 0.48, cutoff: 3400 },
      drums: { enabled: false, volume: 0.45, variant: 'worship' },
      bass: { enabled: true, volume: 0.66, variant: 'sub', pattern: 'whole' },
      acoustic: { enabled: false, volume: 0.4, variant: 'nylon', pattern: 'strum' },
      electric: { enabled: true, volume: 0.58, variant: 'swell', pattern: 'swell', delaySend: 0.62, reverbSend: 0.62 },
      synth: { enabled: true, volume: 0.68, variant: 'shimmer', pattern: 'whole', cutoff: 1450, reverbSend: 0.7 }
    }
  },
  {
    id: 'sunday_worship',
    label: '주일 찬양 · 풀밴드 워십',
    target: 'worship_live',
    desc: 'Salamander 그랜드 + 6인조 라이브 풀밴드 어레인지',
    bpm: 74,
    keyOffset: 7,
    progression: ['I', 'V', 'vi', 'IV'],
    vjScene: 'light_leak',
    vjPalette: 'tungsten',
    drumGrid: {
      kick: makeSteps([0, 6, 8, 14]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([14]),
      clap: makeSteps([12]),
      tomHigh: makeSteps([15]),
      tomLow: makeSteps([6]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.8, variant: 'grand', pattern: 'pulse', reverbSend: 0.34, cutoff: 7600 },
      drums: { enabled: true, volume: 0.78, variant: 'worship' },
      bass: { enabled: true, volume: 0.8, variant: 'finger', pattern: 'pulse' },
      acoustic: { enabled: true, volume: 0.66, variant: 'steel', pattern: 'strum' },
      electric: { enabled: true, volume: 0.62, variant: 'swell', pattern: 'arp', delaySend: 0.6, drive: 24 },
      synth: { enabled: true, volume: 0.56, variant: 'pad', pattern: 'whole', cutoff: 1650 }
    }
  },
  {
    id: 'hana_kids',
    label: '하나바이블 · 밝은 율동',
    target: 'curriculum',
    desc: '경쾌한 그랜드 + 스틸 통기타 + 신스 플럭 (유치부 공과)',
    bpm: 112,
    keyOffset: 5,
    progression: ['I', 'IV', 'V', 'I'],
    vjScene: 'amber_bokeh',
    vjPalette: 'terracotta',
    drumGrid: {
      kick: makeSteps([0, 4, 8, 12]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([14]),
      clap: makeSteps([4, 12]),
      tomHigh: makeSteps([14]),
      tomLow: makeSteps([15]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.78, variant: 'grand', pattern: 'bounce', reverbSend: 0.22 },
      drums: { enabled: true, volume: 0.72, variant: 'tight' },
      bass: { enabled: true, volume: 0.74, variant: 'pick', pattern: 'bounce' },
      acoustic: { enabled: true, volume: 0.74, variant: 'bright', pattern: 'strum' },
      electric: { enabled: false, volume: 0.45, variant: 'clean', pattern: 'arp' },
      synth: { enabled: true, volume: 0.6, variant: 'pluck', pattern: 'arp', cutoff: 3800 }
    }
  },
  {
    id: 'invite_lofi',
    label: '초청장 · 따뜻한 Lo-Fi EP',
    target: 'invite',
    desc: '빈티지 로즈 EP + 나일론 통기타 + 담백한 로파이 드럼',
    bpm: 82,
    keyOffset: 2,
    progression: ['IV', 'iii', 'ii', 'I'],
    vjScene: 'amber_bokeh',
    vjPalette: 'sage',
    drumGrid: {
      kick: makeSteps([0, 7, 10]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([]),
      crash: makeSteps([])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.84, variant: 'rhodes', pattern: 'arp', reverbSend: 0.42 },
      drums: { enabled: true, volume: 0.54, variant: 'lofi', cutoff: 5200 },
      bass: { enabled: true, volume: 0.68, variant: 'sub', pattern: 'whole' },
      acoustic: { enabled: true, volume: 0.6, variant: 'nylon', pattern: 'arp' },
      electric: { enabled: false, volume: 0.4, variant: 'clean', pattern: 'arp' },
      synth: { enabled: true, volume: 0.42, variant: 'pad', pattern: 'whole', cutoff: 1200 }
    }
  },
  {
    id: 'youth_synth',
    label: '청년 2030 · 모던 드라이브',
    target: 'worship_live',
    desc: '4비트 드라이브 일렉기타 + 펀치감 있는 모던 워십',
    bpm: 118,
    keyOffset: 4,
    progression: ['vi', 'IV', 'I', 'V'],
    vjScene: 'studio_horizon',
    vjPalette: 'slate',
    drumGrid: {
      kick: makeSteps([0, 4, 8, 12]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([2, 6, 10, 14]),
      clap: makeSteps([4, 12]),
      tomHigh: makeSteps([13]),
      tomLow: makeSteps([15]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.66, variant: 'grand', pattern: 'pulse' },
      drums: { enabled: true, volume: 0.84, variant: 'tight' },
      bass: { enabled: true, volume: 0.84, variant: 'pick', pattern: 'pulse', drive: 20 },
      acoustic: { enabled: false, volume: 0.4, variant: 'steel', pattern: 'strum' },
      electric: { enabled: true, volume: 0.72, variant: 'crunch', pattern: 'arp', delaySend: 0.52, drive: 42 },
      synth: { enabled: true, volume: 0.66, variant: 'pluck', pattern: 'arp', cutoff: 3600, delaySend: 0.34 }
    }
  },
  {
    id: 'dawn_solo',
    label: '새벽예배 · 순수 그랜드 묵상',
    target: 'worship_live',
    desc: '드럼 없이 Salamander C5 그랜드 + 은은한 홀 패드',
    bpm: 64,
    keyOffset: 5,
    progression: ['I', 'I/3', 'IV', 'V'],
    vjScene: 'liquid_ink',
    vjPalette: 'monochrome',
    drumGrid: createEmptyDrumGrid(),
    tracksOverride: {
      piano: { enabled: true, volume: 0.88, variant: 'grand', pattern: 'arp', reverbSend: 0.5 },
      drums: { enabled: false, volume: 0.3, variant: 'worship' },
      bass: { enabled: false, volume: 0.4, variant: 'sub', pattern: 'whole' },
      acoustic: { enabled: true, volume: 0.42, variant: 'nylon', pattern: 'arp', reverbSend: 0.4 },
      electric: { enabled: false, volume: 0.3, variant: 'swell', pattern: 'swell' },
      synth: { enabled: true, volume: 0.52, variant: 'pad', pattern: 'whole', cutoff: 1250, reverbSend: 0.68 }
    }
  }
];

// =====================================================================
// IndexedDB 샘플 영구 캐시
// =====================================================================
const SAMPLE_CACHE_DB = 'haesung_sample_cache_v2';
const SAMPLE_CACHE_STORE = 'audio_raw';

function openSampleCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no idb'));
    const req = indexedDB.open(SAMPLE_CACHE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SAMPLE_CACHE_STORE)) {
        db.createObjectStore(SAMPLE_CACHE_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetSampleBuffer(key) {
  try {
    const db = await openSampleCacheDb();
    const row = await new Promise((resolve) => {
      const tx = db.transaction(SAMPLE_CACHE_STORE, 'readonly');
      const req = tx.objectStore(SAMPLE_CACHE_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return row?.data || null;
  } catch (_) {
    return null;
  }
}

async function idbPutSampleBuffer(key, arrayBuffer) {
  try {
    const db = await openSampleCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(SAMPLE_CACHE_STORE, 'readwrite');
      tx.objectStore(SAMPLE_CACHE_STORE).put({ key, data: arrayBuffer, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (_) {}
}

// =====================================================================
// DSP 유틸 (홀 리버브 IR, 튜브 새추레이션, Karplus-Strong)
// =====================================================================
function createStudioHallImpulse(ctx, duration = 3.1, decay = 2.6, shimmer = 0.32) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const early = i < rate * 0.032 && i % Math.floor(rate * (0.004 + ch * 0.0013)) < 3 ? 1.32 : 1.0;
      const white = Math.random() * 2 - 1;
      lp = lp * (0.74 - shimmer * 0.3) + white * (0.26 + shimmer * 0.3);
      data[i] = lp * env * early * 0.5;
    }
  }
  return impulse;
}

function makeTubeSaturationCurve(amount = 18) {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = Math.max(0.5, amount);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function makeWhiteNoiseBuffer(ctx, duration = 1.2) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function synthesizeKarplusStrongBuffer(ctx, freq, duration = 2.0, brightness = 0.55, damping = 0.996, pickPos = 0.24) {
  const sr = ctx.sampleRate;
  const totalSamples = Math.max(256, Math.floor(sr * duration));
  const period = Math.max(2, Math.round(sr / Math.max(45, freq)));
  const buf = ctx.createBuffer(1, totalSamples, sr);
  const out = buf.getChannelData(0);
  const delayLine = new Float32Array(period);
  let lastR = 0;
  for (let i = 0; i < period; i++) {
    const rnd = Math.random() * 2 - 1;
    lastR = lastR * (1 - brightness * 0.65) + rnd * (brightness * 0.65);
    delayLine[i] = lastR;
  }
  const pickOffset = Math.max(1, Math.floor(period * pickPos));
  for (let i = period - 1; i >= pickOffset; i--) {
    delayLine[i] -= delayLine[i - pickOffset] * 0.45;
  }
  let idx = 0;
  const blend = 0.5 + (1 - brightness) * 0.22;
  for (let i = 0; i < totalSamples; i++) {
    const cur = delayLine[idx];
    const nxt = delayLine[(idx + 1) % period];
    delayLine[idx] = damping * (cur * blend + nxt * (1 - blend));
    const tail = i > totalSamples - sr * 0.08 ? (totalSamples - i) / (sr * 0.08) : 1;
    out[i] = cur * tail * 0.9;
    idx = (idx + 1) % period;
  }
  return buf;
}

// =====================================================================
// 메인 프로 v4.0 오디오 엔진 (Voice Guard + 크로스페이드 워십 패드 + Sunday Keys Tonic Drone Pad + 마스터 버스)
// =====================================================================
export class WorshipAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.masterLow = null;
    this.masterHigh = null;
    this.compressor = null;
    this.limiter = null;
    this.analyser = null;
    this.analyserL = null;
    this.analyserR = null;
    this.reverbConvolver = null;
    this.delayL = null;
    this.delayR = null;
    this.noiseBuffer = null;
    this.liveMonitorBus = null;
    this.channels = {};
    this.ksCache = new Map();

    // 안정성 핵심: 동시발음 보이스 가드 + 패드/코드 크로스페이드 그룹
    this.activeVoiceCount = 0;
    this.maxPolyphony = 28;
    this.activePadVoices = []; // 이전 패드 화음 스무스 크로스페이드 정리용
    this.activeChordPadVoices = []; // 코드 패드 연타 시 이전 화음 스무스 정리용
    this.droneState = { enabled: false, keyOffset: 7, volume: 0.38, brightness: 1300, shimmer: 0.35 };
    this.activeDroneNodes = null;

    this.rawSampleBytes = new Map();
    this.decodedBanks = new Map();
    this.decodedDrums = {};
    this.bankSources = {};
    this.loadingSamples = false;

    this.tracksConfig = createDefaultTracksConfig();
    this.masterConfig = { volume: 0.85, warmth: 0, air: 1, glue: 0.45 };
    this.masterVolume = 0.85;
    this.bpm = 74;
    this.freqData = null;
    this.timeData = null;
    this.timeDataL = null;
    this.timeDataR = null;
    this.channelTimeBufs = {};
  }

  ensureContext(customCtx = null) {
    if (customCtx) {
      return this._buildGraphOnContext(customCtx, true);
    }
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('이 브라우저는 Web Audio API를 지원하지 않습니다.');
      this.ctx = new AC();
      this._buildGraphOnContext(this.ctx, false);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return {
      ctx: this.ctx,
      channels: this.channels,
      noiseBuffer: this.noiseBuffer,
      decodedBanks: this.decodedBanks,
      decodedDrums: this.decodedDrums,
      liveMonitorBus: this.liveMonitorBus
    };
  }

  _buildGraphOnContext(ctx, isOffline = false) {
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.masterVolume;

    // Master Bus Tone (Warmth Low-Shelf + Air High-Shelf)
    const masterLow = ctx.createBiquadFilter();
    masterLow.type = 'lowshelf';
    masterLow.frequency.value = 140;
    masterLow.gain.value = this.masterConfig.warmth || 0;

    const masterHigh = ctx.createBiquadFilter();
    masterHigh.type = 'highshelf';
    masterHigh.frequency.value = 6500;
    masterHigh.gain.value = this.masterConfig.air || 1;

    const tapeSat = ctx.createWaveShaper();
    tapeSat.curve = makeTubeSaturationCurve(4);
    tapeSat.oversample = '2x';

    // Stage 1: SSL-style Glue Bus Compressor
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14 - (this.masterConfig.glue || 0.45) * 8;
    compressor.knee.value = 18;
    compressor.ratio.value = 2.5 + (this.masterConfig.glue || 0.45) * 3;
    compressor.attack.value = 0.01;
    compressor.release.value = 0.16;

    // Stage 2: Brickwall Safety Limiter (브라우저 클리핑·찢어짐 원천 차단)
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2.0;
    limiter.knee.value = 2;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;

    const analyser = !isOffline ? ctx.createAnalyser() : null;
    const analyserL = !isOffline ? ctx.createAnalyser() : null;
    const analyserR = !isOffline ? ctx.createAnalyser() : null;
    if (analyser && analyserL && analyserR) {
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.84;
      analyserL.fftSize = 256;
      analyserR.fftSize = 256;
    }

    tapeSat.connect(masterLow);
    masterLow.connect(masterHigh);
    masterHigh.connect(compressor);
    compressor.connect(limiter);
    limiter.connect(masterGain);

    if (analyser && analyserL && analyserR) {
      const splitter = ctx.createChannelSplitter(2);
      masterGain.connect(analyser);
      masterGain.connect(splitter);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);
      analyser.connect(ctx.destination);
    } else {
      masterGain.connect(ctx.destination);
    }

    // Studio Hall Reverb Send Bus
    const reverbConvolver = ctx.createConvolver();
    reverbConvolver.buffer = createStudioHallImpulse(ctx, 3.1, 2.6, 0.32);
    const reverbHp = ctx.createBiquadFilter();
    reverbHp.type = 'highpass';
    reverbHp.frequency.value = 220; // 저음 잔향 탁함 제거 (핵심!)
    const reverbFilter = ctx.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 6200;
    const reverbMasterGain = ctx.createGain();
    reverbMasterGain.gain.value = 0.62;
    reverbConvolver.connect(reverbHp);
    reverbHp.connect(reverbFilter);
    reverbFilter.connect(reverbMasterGain);
    reverbMasterGain.connect(tapeSat);

    // BPM-Synced Dotted-8th Stereo Ping-Pong Delay Bus
    const dotted8 = Math.max(0.12, Math.min(1.4, (60 / Math.max(40, this.bpm)) * 0.75));
    const delayIn = ctx.createGain();
    const delayL = ctx.createDelay(2.0);
    const delayR = ctx.createDelay(2.0);
    delayL.delayTime.value = dotted8;
    delayR.delayTime.value = dotted8 * 0.5;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 3200;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.36;
    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.64;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.64;
    const delayMasterGain = ctx.createGain();
    delayMasterGain.gain.value = 0.52;

    delayIn.connect(delayL);
    delayL.connect(delayFilter);
    delayFilter.connect(panL);
    panL.connect(delayMasterGain);
    delayFilter.connect(delayR);
    delayR.connect(panR);
    panR.connect(delayMasterGain);
    delayR.connect(delayFeedback);
    delayFeedback.connect(delayL);
    delayMasterGain.connect(tapeSat);

    const noiseBuffer = makeWhiteNoiseBuffer(ctx, 1.4);

    // 6-Track Channel Strips + Independent Real-Time Peak Analyser
    const channels = {};
    const anySolo = Object.values(this.tracksConfig).some((t) => t.solo);
    Object.keys(this.tracksConfig).forEach((id) => {
      const cfg = this.tracksConfig[id];
      const input = ctx.createGain();

      const eqLow = ctx.createBiquadFilter();
      eqLow.type = 'lowshelf'; eqLow.frequency.value = 180; eqLow.gain.value = cfg.eqLow || 0;
      const eqMid = ctx.createBiquadFilter();
      eqMid.type = 'peaking'; eqMid.frequency.value = 1200; eqMid.Q.value = 1.0; eqMid.gain.value = cfg.eqMid || 0;
      const eqHigh = ctx.createBiquadFilter();
      eqHigh.type = 'highshelf'; eqHigh.frequency.value = 4800; eqHigh.gain.value = cfg.eqHigh || 0;

      const panner = ctx.createStereoPanner();
      panner.pan.value = cfg.pan || 0;

      const fader = ctx.createGain();
      const active = cfg.enabled && (!anySolo || cfg.solo);
      fader.gain.value = active ? cfg.volume : 0;

      const chAnalyser = !isOffline ? ctx.createAnalyser() : null;
      if (chAnalyser) {
        chAnalyser.fftSize = 256;
        chAnalyser.smoothingTimeConstant = 0.72;
        this.channelTimeBufs[id] = new Uint8Array(chAnalyser.fftSize);
      }

      const revSend = ctx.createGain();
      revSend.gain.value = cfg.reverbSend ?? 0.2;
      const delSend = ctx.createGain();
      delSend.gain.value = cfg.delaySend ?? 0;

      input.connect(eqLow); eqLow.connect(eqMid); eqMid.connect(eqHigh);
      eqHigh.connect(panner); panner.connect(fader);
      if (chAnalyser) {
        fader.connect(chAnalyser);
        chAnalyser.connect(tapeSat);
      } else {
        fader.connect(tapeSat);
      }
      fader.connect(revSend); revSend.connect(reverbConvolver);
      fader.connect(delSend); delSend.connect(delayIn);

      channels[id] = { input, eqLow, eqMid, eqHigh, panner, fader, revSend, delSend, analyser: chAnalyser };
    });

    const liveMonitorBus = ctx.createGain();
    liveMonitorBus.gain.value = 0.9;
    liveMonitorBus.connect(tapeSat);
    const liveRevSend = ctx.createGain();
    liveRevSend.gain.value = 0.28;
    liveMonitorBus.connect(liveRevSend);
    liveRevSend.connect(reverbConvolver);
    const liveDelSend = ctx.createGain();
    liveDelSend.gain.value = 0.18;
    liveMonitorBus.connect(liveDelSend);
    liveDelSend.connect(delayIn);

    if (!isOffline) {
      this.liveMonitorBus = liveMonitorBus;
      this.masterGain = masterGain;
      this.masterLow = masterLow;
      this.masterHigh = masterHigh;
      this.compressor = compressor;
      this.limiter = limiter;
      this.analyser = analyser;
      this.analyserL = analyserL;
      this.analyserR = analyserR;
      this.reverbConvolver = reverbConvolver;
      this.delayL = delayL;
      this.delayR = delayR;
      this.noiseBuffer = noiseBuffer;
      this.channels = channels;
      if (analyser) {
        this.freqData = new Uint8Array(analyser.frequencyBinCount);
        this.timeData = new Uint8Array(analyser.fftSize);
        this.timeDataL = new Uint8Array(analyserL.fftSize);
        this.timeDataR = new Uint8Array(analyserR.fftSize);
      }
    }

    return { ctx, channels, noiseBuffer, decodedBanks: this.decodedBanks, decodedDrums: this.decodedDrums, liveMonitorBus };
  }

  // =====================================================================
  // Sunday Keys 스타일 무한 지속 Tonic Ambient Drone Pad (1.8초 스무스 크로스페이드)
  // =====================================================================
  setDronePad(patch = {}) {
    const next = { ...this.droneState, ...patch };
    const keyChanged = next.keyOffset !== this.droneState.keyOffset;
    const toggledOn = next.enabled && !this.droneState.enabled;
    const toggledOff = !next.enabled && this.droneState.enabled;
    this.droneState = next;

    if (!this.ctx && !next.enabled) return;
    const { ctx, channels } = this.ensureContext();
    const now = ctx.currentTime;

    const fadeOutCurrent = (fadeSec = 1.4) => {
      if (!this.activeDroneNodes) return;
      const old = this.activeDroneNodes;
      this.activeDroneNodes = null;
      try {
        old.masterGain.gain.cancelScheduledValues(now);
        old.masterGain.gain.setValueAtTime(Math.max(0.0001, old.masterGain.gain.value), now);
        old.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
        setTimeout(() => {
          old.oscs.forEach((o) => { try { o.stop(); o.disconnect(); } catch (_) {} });
          try { old.lfo.stop(); old.masterGain.disconnect(); } catch (_) {}
        }, Math.round((fadeSec + 0.15) * 1000));
      } catch (_) {}
    };

    if (toggledOff) {
      fadeOutCurrent(1.2);
      return;
    }

    if (toggledOn || (next.enabled && (keyChanged || !this.activeDroneNodes))) {
      fadeOutCurrent(1.5);
      const dest = channels.synth?.input || this.liveMonitorBus || this.masterGain;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.05, Math.min(0.65, next.volume * 0.45)), now + 1.6);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(400, Math.min(4200, next.brightness || 1300)), now);
      lp.Q.value = 0.85;

      // 아주 느린 LFO 호흡 (0.14Hz — 살아 숨쉬는 워십 패드 질감)
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      lfo.start(now);

      // Tonic 1-5-8 오픈 5도 드론 (메이저/마이너 모든 코드와 100% 어울림!)
      const rootMidi = 48 + (next.keyOffset % 12); // C3~B3
      const chordPitches = [
        { midi: rootMidi - 12, type: 'sine', gain: 0.34, det: 0 },      // Sub Octave
        { midi: rootMidi, type: 'triangle', gain: 0.28, det: -5 },      // Root L
        { midi: rootMidi, type: 'triangle', gain: 0.28, det: 5 },       // Root R
        { midi: rootMidi + 7, type: 'sine', gain: 0.24, det: -3 },      // Perfect 5th
        { midi: rootMidi + 12, type: 'triangle', gain: 0.2, det: 4 },   // Octave
        { midi: rootMidi + 19, type: 'sine', gain: 0.12 * (next.shimmer ?? 0.35), det: 6 }, // Shimmer 12th
        { midi: rootMidi + 24, type: 'sine', gain: 0.1 * (next.shimmer ?? 0.35), det: -6 }  // Shimmer 2Oct
      ];

      const oscs = [];
      const shimmerGains = [];
      chordPitches.forEach((p, idx) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        const pan = ctx.createStereoPanner();
        o.type = p.type;
        o.frequency.setValueAtTime(midiToFreq(p.midi), now);
        o.detune.setValueAtTime(p.det, now);
        og.gain.value = p.gain;
        pan.pan.value = idx % 2 === 0 ? -0.35 : 0.35;
        o.connect(og);
        og.connect(pan);
        pan.connect(lp);
        o.start(now);
        oscs.push(o);
        if (idx >= 5) shimmerGains.push(og);
      });

      lp.connect(masterGain);
      masterGain.connect(dest);
      this.activeDroneNodes = { oscs, lfo, lp, masterGain, shimmerGains };
    } else if (next.enabled && this.activeDroneNodes) {
      // 실시간 볼륨 · 밝기(Cutoff) · 쉬머 조절
      this.activeDroneNodes.masterGain.gain.setTargetAtTime(Math.max(0.02, Math.min(0.65, next.volume * 0.45)), now, 0.08);
      this.activeDroneNodes.lp.frequency.setTargetAtTime(Math.max(400, Math.min(4200, next.brightness || 1300)), now, 0.08);
      this.activeDroneNodes.shimmerGains.forEach((g, idx) => {
        g.gain.setTargetAtTime((idx === 0 ? 0.14 : 0.11) * (next.shimmer ?? 0.35), now, 0.08);
      });
    }
  }

  // 이전 코드 패드 화음 스무스 정리 (연타 시 탁함·클리핑 방지)
  chokeChordPadVoices(fadeSec = 0.18) {
    if (!this.ctx || !this.activeChordPadVoices.length) return;
    const now = this.ctx.currentTime;
    const old = this.activeChordPadVoices.splice(0);
    old.forEach((g) => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      } catch (_) {}
    });
  }

  // 이전 시퀀서 워십 패드 화음 스무스 크로스페이드 (마디 전환 시 불협화음 0%)
  _fadeOutActivePadVoices(ctx, t) {
    if (!this.activePadVoices.length) return;
    const old = this.activePadVoices.splice(0);
    old.forEach((g) => {
      try {
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      } catch (_) {}
    });
  }

  syncMasterBus(masterCfg) {
    this.masterConfig = { ...this.masterConfig, ...masterCfg };
    this.masterVolume = this.masterConfig.volume;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.2, this.masterConfig.volume)), now, 0.03);
    if (this.masterLow) this.masterLow.gain.setTargetAtTime(this.masterConfig.warmth || 0, now, 0.04);
    if (this.masterHigh) this.masterHigh.gain.setTargetAtTime(this.masterConfig.air || 0, now, 0.04);
    if (this.compressor) {
      const glue = this.masterConfig.glue ?? 0.45;
      this.compressor.threshold.setTargetAtTime(-14 - glue * 8, now, 0.05);
      this.compressor.ratio.setTargetAtTime(2.5 + glue * 3, now, 0.05);
    }
  }

  // =====================================================================
  // 실제 멀티샘플 로더 (1. 로컬 /samples/ -> 2. IndexedDB 캐시 -> 3. 오픈소스 CDN)
  // =====================================================================
  async loadStudioSamplePacks(onProgress) {
    if (this.loadingSamples) return this.getSampleBankSummary();
    this.loadingSamples = true;
    const { ctx } = this.ensureContext();

    let localManifest = null;
    try {
      const mRes = await fetch('/samples/manifest.json', { cache: 'no-cache' });
      if (mRes.ok) localManifest = await mRes.json();
    } catch (_) {}

    const jobs = [];
    Object.entries(SAMPLE_BANK_SPECS).forEach(([bankKey, spec]) => {
      if (spec.type === 'melodic') {
        spec.notes.forEach((n) => {
          const hasLocal = Boolean(localManifest?.banks?.[bankKey]?.includes(n.file));
          jobs.push({
            bankKey,
            type: 'melodic',
            midi: n.midi,
            file: n.file,
            localUrl: hasLocal ? `/samples/${bankKey}/${n.file}` : '',
            cdnUrl: n.cdn,
            cacheKey: `${bankKey}_${n.file}`
          });
        });
      } else if (spec.type === 'drums') {
        Object.entries(spec.kit).forEach(([drumId, dInfo]) => {
          const hasLocal = Boolean(localManifest?.banks?.drums?.includes(dInfo.file));
          jobs.push({
            bankKey: 'drums',
            type: 'drums',
            drumId,
            file: dInfo.file,
            localUrl: hasLocal ? `/samples/drums/${dInfo.file}` : '',
            cdnUrl: dInfo.cdn,
            cacheKey: `drums_${dInfo.file}`
          });
        });
      }
    });

    let done = 0;
    let loadedOk = 0;
    const total = jobs.length;

    const runJob = async (job) => {
      try {
        let rawBytes = null;
        let sourceTag = 'cdn';

        if (job.localUrl) {
          try {
            const r = await fetch(job.localUrl);
            if (r.ok) { rawBytes = await r.arrayBuffer(); sourceTag = 'local'; }
          } catch (_) {}
        }
        if (!rawBytes) {
          const cached = await idbGetSampleBuffer(job.cacheKey);
          if (cached && cached.byteLength > 256) { rawBytes = cached; sourceTag = 'cdn'; }
        }
        if (!rawBytes && job.cdnUrl) {
          const r = await fetch(job.cdnUrl, { mode: 'cors' });
          if (r.ok) {
            rawBytes = await r.arrayBuffer();
            if (rawBytes.byteLength > 256) {
              idbPutSampleBuffer(job.cacheKey, rawBytes.slice(0));
              sourceTag = 'cdn';
            }
          }
        }

        if (rawBytes && rawBytes.byteLength > 256) {
          const decoded = await ctx.decodeAudioData(rawBytes.slice(0));
          if (job.type === 'drums') {
            this.decodedDrums[job.drumId] = decoded;
            const arr = this.rawSampleBytes.get('drums') || [];
            arr.push({ drumId: job.drumId, bytes: rawBytes });
            this.rawSampleBytes.set('drums', arr);
            this.bankSources.drums = sourceTag;
          } else {
            const list = this.decodedBanks.get(job.bankKey) || [];
            const filtered = list.filter((x) => x.midi !== job.midi);
            filtered.push({ midi: job.midi, buffer: decoded });
            filtered.sort((a, b) => a.midi - b.midi);
            this.decodedBanks.set(job.bankKey, filtered);

            const rList = this.rawSampleBytes.get(job.bankKey) || [];
            rList.push({ midi: job.midi, bytes: rawBytes });
            this.rawSampleBytes.set(job.bankKey, rList);
            this.bankSources[job.bankKey] = sourceTag;
          }
          loadedOk += 1;
        }
      } catch (_) {} finally {
        done += 1;
        onProgress?.({ done, total, loadedOk });
      }
    };

    for (let i = 0; i < jobs.length; i += 6) {
      await Promise.all(jobs.slice(i, i + 6).map(runJob));
    }
    this.loadingSamples = false;
    return this.getSampleBankSummary();
  }

  async loadFromLocalDirectoryHandle(dirHandle, onProgress) {
    if (!dirHandle) return { count: 0 };
    const { ctx } = this.ensureContext();
    let count = 0;

    const scanDir = async (handle, folderHint = '') => {
      for await (const [name, entry] of handle.entries()) {
        if (entry.kind === 'directory') {
          await scanDir(entry, name.toLowerCase());
        } else if (/\.(wav|mp3|ogg|flac|m4a)$/i.test(name)) {
          try {
            const file = await entry.getFile();
            const rawBytes = await file.arrayBuffer();
            const decoded = await ctx.decodeAudioData(rawBytes.slice(0));
            const lower = name.toLowerCase();

            let matchedDrum = '';
            if (folderHint.includes('drum') || /kick|bd|snare|sd|hat|hh|clap|tom|crash|cym/.test(lower)) {
              if (/kick|bd/.test(lower)) matchedDrum = 'kick';
              else if (/snare|sd/.test(lower)) matchedDrum = 'snare';
              else if (/open|hho/.test(lower)) matchedDrum = 'hihatOpen';
              else if (/hat|hh/.test(lower)) matchedDrum = 'hihatClosed';
              else if (/clap/.test(lower)) matchedDrum = 'clap';
              else if (/tom.*(1|hi|high)/.test(lower)) matchedDrum = 'tomHigh';
              else if (/tom/.test(lower)) matchedDrum = 'tomLow';
              else if (/crash|cym/.test(lower)) matchedDrum = 'crash';
            }

            if (matchedDrum) {
              this.decodedDrums[matchedDrum] = decoded;
              const arr = (this.rawSampleBytes.get('drums') || []).filter((x) => x.drumId !== matchedDrum);
              arr.push({ drumId: matchedDrum, bytes: rawBytes });
              this.rawSampleBytes.set('drums', arr);
              this.bankSources.drums = 'folder';
              count += 1;
            } else {
              let bankKey = 'piano_grand';
              if (SAMPLE_BANK_SPECS[folderHint]) bankKey = folderHint;
              else if (/rhodes|ep/.test(folderHint)) bankKey = 'piano_rhodes';
              else if (/bass/.test(folderHint)) bankKey = 'bass_finger';
              else if (/nylon/.test(folderHint)) bankKey = 'acoustic_nylon';
              else if (/acoust|guitar/.test(folderHint)) bankKey = 'acoustic_steel';
              else if (/elec|crunch|drive/.test(folderHint)) bankKey = 'electric_clean';
              else if (/synth|pad/.test(folderHint)) bankKey = 'synth_warm';

              const midi = parseNoteNameToMidi(name);
              if (midi !== null) {
                const list = (this.decodedBanks.get(bankKey) || []).filter((x) => x.midi !== midi);
                list.push({ midi, buffer: decoded });
                list.sort((a, b) => a.midi - b.midi);
                this.decodedBanks.set(bankKey, list);

                const rList = (this.rawSampleBytes.get(bankKey) || []).filter((x) => x.midi !== midi);
                rList.push({ midi, bytes: rawBytes });
                this.rawSampleBytes.set(bankKey, rList);
                this.bankSources[bankKey] = 'folder';
                count += 1;
              }
            }
            onProgress?.({ count, lastFile: name });
          } catch (_) {}
        }
      }
    };

    await scanDir(dirHandle, '');
    return { count, summary: this.getSampleBankSummary() };
  }

  getInstrumentSourceBadge(instId, variantId) {
    if (instId === 'synth') return 'ANALOG';
    const meta = INSTRUMENT_META.find((m) => m.id === instId);
    const vObj = meta?.variants?.find((v) => v.id === variantId) || meta?.variants?.[0];
    const bankKey = vObj?.bankKey;
    if (!bankKey) return 'DSP';
    if (bankKey === 'drums') {
      const cnt = Object.keys(this.decodedDrums).length;
      if (cnt === 0) return 'DSP';
      return this.bankSources.drums === 'local' || this.bankSources.drums === 'folder' ? 'HD' : 'CDN';
    }
    const list = this.decodedBanks.get(bankKey);
    if (!list || list.length === 0) return 'DSP';
    const src = this.bankSources[bankKey];
    return src === 'local' || src === 'folder' ? 'HD' : 'CDN';
  }

  getSampleBankSummary() {
    let loadedBuffers = Object.keys(this.decodedDrums).length;
    this.decodedBanks.forEach((arr) => { loadedBuffers += arr.length; });
    const hasLocal = Object.values(this.bankSources).some((s) => s === 'local' || s === 'folder');
    return {
      loadedBuffers,
      ready: loadedBuffers > 0,
      sourceLabel: hasLocal ? 'LOCAL HD' : loadedBuffers > 0 ? 'SAMPLE HD' : 'DSP'
    };
  }

  syncMixerConfig(tracksConfig, masterVolume, bpm) {
    this.tracksConfig = tracksConfig;
    this.masterVolume = masterVolume;
    this.bpm = bpm;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.2, masterVolume)), now, 0.03);
    }
    if (this.delayL && this.delayR) {
      const dotted8 = Math.max(0.12, Math.min(1.4, (60 / Math.max(40, bpm)) * 0.75));
      this.delayL.delayTime.setTargetAtTime(dotted8, now, 0.05);
      this.delayR.delayTime.setTargetAtTime(dotted8 * 0.5, now, 0.05);
    }

    const anySolo = Object.values(tracksConfig).some((t) => t.solo);
    Object.keys(tracksConfig).forEach((id) => {
      const cfg = tracksConfig[id];
      const ch = this.channels[id];
      if (!ch || !cfg) return;
      const active = cfg.enabled && (!anySolo || cfg.solo);
      ch.fader.gain.setTargetAtTime(active ? cfg.volume : 0, now, 0.03);
      ch.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, cfg.pan || 0)), now, 0.04);
      ch.eqLow.gain.setTargetAtTime(cfg.eqLow || 0, now, 0.04);
      ch.eqMid.gain.setTargetAtTime(cfg.eqMid || 0, now, 0.04);
      ch.eqHigh.gain.setTargetAtTime(cfg.eqHigh || 0, now, 0.04);
      ch.revSend.gain.setTargetAtTime(cfg.reverbSend ?? 0.2, now, 0.04);
      ch.delSend.gain.setTargetAtTime(cfg.delaySend ?? 0, now, 0.04);
    });
  }

  getAnalyserData() {
    if (!this.analyser || !this.freqData || !this.timeData) {
      return { freq: null, time: null, bass: 0, mid: 0, treble: 0, rms: 0, rmsL: 0, rmsR: 0, lufs: -60, channelLevels: {} };
    }
    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    const calcRms = (arr) => {
      if (!arr) return 0;
      let acc = 0;
      for (let i = 0; i < arr.length; i += 2) {
        const s = (arr[i] - 128) / 128;
        acc += s * s;
      }
      return Math.min(1, Math.sqrt(acc / (arr.length / 2)) * 2.8);
    };

    if (this.analyserL && this.timeDataL) this.analyserL.getByteTimeDomainData(this.timeDataL);
    if (this.analyserR && this.timeDataR) this.analyserR.getByteTimeDomainData(this.timeDataR);

    const rms = calcRms(this.timeData);
    const rmsL = calcRms(this.timeDataL) || rms;
    const rmsR = calcRms(this.timeDataR) || rms;
    const lufs = rms > 0.002 ? Math.max(-60, Math.min(0, Math.round(20 * Math.log10(rms) - 3))) : -60;

    const f = this.freqData;
    let bSum = 0, mSum = 0, tSum = 0;
    for (let i = 1; i < 10; i++) bSum += f[i];
    for (let i = 10; i < 65; i++) mSum += f[i];
    for (let i = 65; i < 220; i++) tSum += f[i];

    const channelLevels = {};
    Object.entries(this.channels).forEach(([id, ch]) => {
      const buf = this.channelTimeBufs[id];
      if (!ch.analyser || !buf) { channelLevels[id] = 0; return; }
      ch.analyser.getByteTimeDomainData(buf);
      channelLevels[id] = calcRms(buf);
    });

    return {
      freq: this.freqData,
      time: this.timeData,
      bass: bSum / (9 * 255),
      mid: mSum / (55 * 255),
      treble: tSum / (155 * 255),
      rms,
      rmsL,
      rmsR,
      lufs,
      channelLevels
    };
  }

  _findNearestSample(decodedBanks, bankKey, targetMidi) {
    const list = decodedBanks?.get(bankKey);
    if (!list || list.length === 0) return null;
    let best = list[0];
    let bestDist = Math.abs(list[0].midi - targetMidi);
    for (let i = 1; i < list.length; i++) {
      const d = Math.abs(list[i].midi - targetMidi);
      if (d < bestDist) { best = list[i]; bestDist = d; }
    }
    return best;
  }

  _playSampledNote(ctx, dest, sampleObj, targetMidi, t, duration, velocity, cfg, instId, trackGroup = null) {
    const src = ctx.createBufferSource();
    src.buffer = sampleObj.buffer;
    src.playbackRate.setValueAtTime(Math.pow(2, (targetMidi - sampleObj.midi) / 12), t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const isFelt = instId === 'piano' && cfg.variant === 'felt';
    const isSwell = instId === 'electric' && cfg.variant === 'swell';
    const cut = isFelt ? Math.min(2800, cfg.cutoff || 2800) : cfg.cutoff || 9000;
    filter.frequency.setValueAtTime(Math.max(250, cut), t);
    filter.Q.value = cfg.resonance ?? 1.0;

    const env = ctx.createGain();
    const atk = isSwell ? Math.min(0.14, Math.max(0.05, cfg.attack ?? 0.1)) : Math.max(0.003, cfg.attack ?? 0.008);
    const rel = Math.max(0.15, Math.min(2.2, cfg.release ?? 1.1));
    const boost = instId === 'piano' ? 0.66 : instId === 'bass' ? 0.86 : instId === 'acoustic' ? 0.74 : instId === 'electric' ? 0.88 : 0.6;
    const peak = Math.max(0.02, boost * velocity);

    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + atk);
    env.gain.setValueAtTime(peak * Math.max(0.25, cfg.sustain ?? 0.55), t + atk + Math.max(0.05, duration));
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration + rel);

    const stopAt = Math.min(t + sampleObj.buffer.duration / src.playbackRate.value + 0.05, t + duration + rel + 0.06);

    if ((cfg.drive || 0) > 6) {
      const pre = ctx.createGain(); pre.gain.value = 1 + cfg.drive / 28;
      const shaper = ctx.createWaveShaper(); shaper.curve = makeTubeSaturationCurve(cfg.drive); shaper.oversample = '2x';
      src.connect(pre); pre.connect(shaper); shaper.connect(filter);
    } else {
      src.connect(filter);
    }

    if (instId === 'piano') {
      const keyPan = ctx.createStereoPanner();
      keyPan.pan.value = Math.max(-0.4, Math.min(0.4, (targetMidi - 60) / 36));
      filter.connect(env); env.connect(keyPan); keyPan.connect(dest);
    } else {
      filter.connect(env); env.connect(dest);
    }

    if (trackGroup === 'chordPad') this.activeChordPadVoices.push(env);
    this.activeVoiceCount += 1;
    src.onended = () => { this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1); };
    src.start(t);
    src.stop(stopAt);
  }

  triggerInstrumentNote(instId, midi, time = null, duration = 0.85, velocity = 0.8, graphOverride = null, bypassMute = false, trackGroup = null) {
    // Voice Guard: 실시간 연주 시 과부하 원천 차단
    if (!graphOverride && this.activeVoiceCount >= this.maxPolyphony) {
      return;
    }
    const g = graphOverride || this.ensureContext();
    const { ctx, channels, noiseBuffer, decodedBanks, liveMonitorBus } = g;
    const ch = channels[instId];
    if (!ch) return;
    const cfg = this.tracksConfig[instId] || {};
    const anySolo = Object.values(this.tracksConfig || {}).some((x) => x?.solo);
    const channelMuted = !cfg.enabled || (anySolo && !cfg.solo);
    const destNode = bypassMute && channelMuted && liveMonitorBus ? liveMonitorBus : ch.input;
    const t = time !== null ? Math.max(ctx.currentTime, time) : ctx.currentTime;

    // 워십 패드('synth')는 항상 깨끗한 아날로그/쉬머 크로스페이드 신스 엔진 사용 (GM 싸구려 패드 음색 배제!)
    if (instId === 'synth') {
      this._playWarmWorshipPad(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride), trackGroup);
      return;
    }

    const meta = INSTRUMENT_META.find((m) => m.id === instId);
    const vObj = meta?.variants?.find((v) => v.id === cfg.variant) || meta?.variants?.[0];
    const allowSample = !(instId === 'bass' && cfg.variant === 'sub');
    if (allowSample && vObj?.bankKey) {
      const sampleObj = this._findNearestSample(decodedBanks, vObj.bankKey, midi);
      if (sampleObj) {
        this._playSampledNote(ctx, destNode, sampleObj, midi, t, duration, velocity, cfg, instId, trackGroup);
        return;
      }
    }

    if (instId === 'piano') this._playPianoDsp(ctx, destNode, noiseBuffer, midi, t, duration, velocity, cfg);
    else if (instId === 'bass') this._playBassDsp(ctx, destNode, midi, t, duration, velocity, cfg);
    else if (instId === 'acoustic') this._playAcousticDsp(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride));
    else if (instId === 'electric') this._playElectricDsp(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride));
  }

  triggerGuitarStrum(instId, midiList, time = null, duration = 1.4, velocity = 0.78, direction = 'down', graphOverride = null, bypassMute = false, trackGroup = null) {
    const g = graphOverride || this.ensureContext();
    const baseT = time !== null ? time : g.ctx.currentTime;
    const ordered = direction === 'up' ? [...midiList].reverse() : [...midiList];
    const gap = instId === 'acoustic' ? 0.021 : 0.016;
    ordered.forEach((m, idx) => {
      this.triggerInstrumentNote(instId, m, baseT + idx * gap, duration, velocity * (1 - idx * 0.045), g, bypassMute, trackGroup);
    });
  }

  triggerDrum(drumId, time = null, velocity = 0.86, graphOverride = null, bypassMute = false) {
    if (!graphOverride && this.activeVoiceCount >= this.maxPolyphony + 4) return;
    const g = graphOverride || this.ensureContext();
    const { ctx, channels, noiseBuffer, decodedDrums, liveMonitorBus } = g;
    const ch = channels.drums;
    if (!ch) return;
    const cfg = this.tracksConfig.drums || {};
    const anySolo = Object.values(this.tracksConfig || {}).some((x) => x?.solo);
    const channelMuted = !cfg.enabled || (anySolo && !cfg.solo);
    const destNode = bypassMute && channelMuted && liveMonitorBus ? liveMonitorBus : ch.input;
    const t = time !== null ? Math.max(ctx.currentTime, time) : ctx.currentTime;
    const v = Math.max(0.05, Math.min(1.2, velocity));
    const variant = cfg.variant || 'worship';

    const sampleBuf = decodedDrums?.[drumId];
    if (sampleBuf) {
      const src = ctx.createBufferSource();
      src.buffer = sampleBuf;
      src.playbackRate.value = variant === 'tight' ? 1.07 : variant === 'lofi' ? 0.88 : 1.0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = variant === 'lofi' ? Math.min(4800, cfg.cutoff || 4800) : cfg.cutoff || 14000;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.92 * v, t);
      src.connect(filter); filter.connect(gain); gain.connect(destNode);
      this.activeVoiceCount += 1;
      src.onended = () => { this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1); };
      src.start(t);
      return;
    }

    if (drumId === 'kick') {
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(variant === 'tight' ? 160 : 142, t);
      osc.frequency.exponentialRampToValueAtTime(46, t + 0.065);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.32);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.88 * v, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain); gain.connect(destNode);
      osc.start(t); osc.stop(t + 0.37);
    } else if (drumId === 'snare') {
      const body = ctx.createOscillator(); const bodyG = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(192, t); body.frequency.exponentialRampToValueAtTime(108, t + 0.12);
      bodyG.gain.setValueAtTime(0.4 * v, t); bodyG.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      body.connect(bodyG); bodyG.connect(destNode);
      body.start(t); body.stop(t + 0.18);

      const ns = ctx.createBufferSource(); ns.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = variant === 'lofi' ? 1850 : 3200; bp.Q.value = 0.85;
      const nG = ctx.createGain(); nG.gain.setValueAtTime(0.48 * v, t); nG.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      ns.connect(bp); bp.connect(nG); nG.connect(destNode);
      ns.start(t); ns.stop(t + 0.24);
    } else if (drumId === 'hihatClosed' || drumId === 'hihatOpen') {
      const isOpen = drumId === 'hihatOpen';
      const dur = isOpen ? 0.36 : 0.062;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = variant === 'lofi' ? 4600 : 7200;
      const gNode = ctx.createGain(); gNode.gain.setValueAtTime((isOpen ? 0.22 : 0.18) * v, t); gNode.gain.exponentialRampToValueAtTime(0.001, t + dur);
      const ns = ctx.createBufferSource(); ns.buffer = noiseBuffer;
      ns.connect(hp); hp.connect(gNode); gNode.connect(destNode);
      ns.start(t); ns.stop(t + dur + 0.02);
    } else if (drumId === 'clap') {
      [0, 0.011, 0.022].forEach((off, idx) => {
        const ns = ctx.createBufferSource(); ns.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1480; bp.Q.value = 1.6;
        const ng = ctx.createGain(); ng.gain.setValueAtTime((idx === 2 ? 0.42 : 0.24) * v, t + off); ng.gain.exponentialRampToValueAtTime(0.001, t + off + (idx === 2 ? 0.18 : 0.03));
        ns.connect(bp); bp.connect(ng); ng.connect(destNode);
        ns.start(t + off); ns.stop(t + off + 0.2);
      });
    } else if (drumId === 'tomHigh' || drumId === 'tomLow') {
      const isHigh = drumId === 'tomHigh';
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isHigh ? 205 : 124, t); osc.frequency.exponentialRampToValueAtTime(isHigh ? 104 : 62, t + 0.22);
      gain.gain.setValueAtTime(0.55 * v, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.33);
      osc.connect(gain); gain.connect(destNode);
      osc.start(t); osc.stop(t + 0.35);
    } else if (drumId === 'crash') {
      const ns = ctx.createBufferSource(); ns.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 4600;
      const gNode = ctx.createGain(); gNode.gain.setValueAtTime(0.26 * v, t); gNode.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
      ns.connect(hp); hp.connect(gNode); gNode.connect(destNode);
      ns.start(t); ns.stop(t + 1.35);
    }
  }

  // 프리미엄 워십 패드 (부드러운 웜 사인+트라이앵글 듀얼 디튠 + 저역통과 필터 스윕 -> 기괴함 0%!)
  _playWarmWorshipPad(ctx, dest, midi, t, duration, velocity, cfg, isOffline = false, trackGroup = null) {
    const freq = midiToFreq(midi);
    const variant = cfg.variant || 'pad';
    const isPluck = variant === 'pluck';
    const atk = isPluck ? 0.008 : Math.max(0.22, Math.min(0.9, cfg.attack ?? 0.45));
    const rel = isPluck ? 0.38 : Math.max(0.4, Math.min(1.4, cfg.release ?? 0.95));
    const cut = Math.min(isPluck ? 4400 : 2200, Math.max(450, cfg.cutoff ?? (isPluck ? 3200 : 1550)));

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 160; // 베이스와 겹치는 탁한 저역 제거

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    if (isPluck) {
      filter.frequency.setValueAtTime(Math.min(6800, cut * 1.9), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(380, cut * 0.32), t + 0.22);
    } else {
      filter.frequency.setValueAtTime(Math.max(320, cut * 0.45), t);
      filter.frequency.linearRampToValueAtTime(cut, t + atk + Math.min(1.2, duration * 0.4));
      filter.frequency.exponentialRampToValueAtTime(Math.max(300, cut * 0.42), t + duration + rel);
    }
    filter.Q.value = isPluck ? 1.4 : 0.9;

    const gain = ctx.createGain();
    const amp = (isPluck ? 0.16 : 0.115) * velocity;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + atk);
    if (isPluck) {
      gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(duration, 0.3) + rel);
    } else {
      gain.gain.setValueAtTime(amp * Math.max(0.4, cfg.sustain ?? 0.78), t + atk + Math.max(0.05, duration - atk));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + rel);
    }

    const stopAt = t + duration + rel + 0.06;
    const voices = isPluck
      ? [
          { type: 'triangle', mul: 1, det: -5, g: 0.5 },
          { type: 'sawtooth', mul: 1, det: 5, g: 0.22 },
          { type: 'sine', mul: 2, det: 0, g: 0.18 }
        ]
      : [
          { type: 'triangle', mul: 1, det: -6, g: 0.36 },
          { type: 'triangle', mul: 1, det: 6, g: 0.36 },
          { type: 'sine', mul: 1, det: 0, g: 0.35 },
          { type: 'sine', mul: 2, det: 4, g: variant === 'shimmer' ? 0.24 : 0.08 }
        ];

    voices.forEach((vc, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = vc.type;
      o.frequency.setValueAtTime(freq * vc.mul, t);
      o.detune.setValueAtTime(vc.det, t);
      og.gain.value = vc.g;
      o.connect(og);
      og.connect(hp);
      if (idx === 0) {
        this.activeVoiceCount += 1;
        o.onended = () => { this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1); };
      }
      o.start(t);
      o.stop(stopAt);
    });

    hp.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    if (!isOffline) {
      if (trackGroup === 'seqPad') this.activePadVoices.push(gain);
      else if (trackGroup === 'chordPad') this.activeChordPadVoices.push(gain);
    }
  }

  _playPianoDsp(ctx, dest, noiseBuffer, midi, t, duration, velocity, cfg) {
    const freq = midiToFreq(midi);
    const atk = Math.max(0.004, cfg.attack ?? 0.01);
    const rel = Math.max(0.18, cfg.release ?? 1.2);
    const cut = cfg.cutoff ?? 3600;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(10000, cut * (0.7 + velocity * 0.7)), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, cut * 0.34), t + duration + rel * 0.5);
    const voiceGain = ctx.createGain(); const amp = 0.2 * velocity;
    voiceGain.gain.setValueAtTime(0.0001, t); voiceGain.gain.linearRampToValueAtTime(amp, t + atk);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + duration + rel);
    const stopAt = t + duration + rel + 0.04;
    [{ mul: 1, det: -1.6, type: 'triangle', g: 0.6 }, { mul: 1, det: 1.6, type: 'sine', g: 0.5 }].forEach((p) => {
      const o = ctx.createOscillator(); const og = ctx.createGain();
      o.type = p.type; o.frequency.setValueAtTime(freq * p.mul, t); o.detune.setValueAtTime(p.det, t); og.gain.value = p.g;
      o.connect(og); og.connect(filter); o.start(t); o.stop(stopAt);
    });
    filter.connect(voiceGain); voiceGain.connect(dest);
  }

  _playBassDsp(ctx, dest, midi, t, duration, velocity, cfg) {
    const freq = midiToFreq(midi);
    const atk = Math.max(0.005, cfg.attack ?? 0.015);
    const rel = Math.max(0.12, cfg.release ?? 0.38);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3600, (cfg.cutoff ?? 900) * 1.6), t);
    filter.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    const gain = ctx.createGain(); const amp = 0.38 * velocity;
    gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(amp, t + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + rel);
    const stopAt = t + duration + rel + 0.04;
    const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(freq, t);
    const o2 = ctx.createOscillator(); const o2g = ctx.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(freq, t); o2g.gain.value = 0.35;
    o1.connect(filter); o2.connect(o2g); o2g.connect(filter);
    filter.connect(gain); gain.connect(dest);
    o1.start(t); o1.stop(stopAt); o2.start(t); o2.stop(stopAt);
  }

  _playAcousticDsp(ctx, dest, midi, t, duration, velocity, cfg, skipCache = false) {
    const freq = midiToFreq(midi);
    const bufDur = Math.min(2.2, Math.max(0.8, duration + (cfg.release ?? 1.0)));
    const key = `ac_${midi}_${cfg.variant || 'steel'}_${ctx.sampleRate}`;
    let buf = !skipCache ? this.ksCache.get(key) : null;
    if (!buf) {
      buf = synthesizeKarplusStrongBuffer(ctx, freq, bufDur, cfg.variant === 'nylon' ? 0.34 : 0.62, 0.995, 0.22);
      if (!skipCache) { if (this.ksCache.size > 120) this.ksCache.clear(); this.ksCache.set(key, buf); }
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cfg.cutoff ?? 5800;
    const gNode = ctx.createGain(); gNode.gain.setValueAtTime(0.35 * velocity, t); gNode.gain.exponentialRampToValueAtTime(0.0001, t + bufDur);
    src.connect(lp); lp.connect(gNode); gNode.connect(dest);
    src.start(t); src.stop(t + bufDur + 0.03);
  }

  _playElectricDsp(ctx, dest, midi, t, duration, velocity, cfg, skipCache = false) {
    const freq = midiToFreq(midi);
    const bufDur = Math.min(2.6, Math.max(1.1, duration + (cfg.release ?? 1.5)));
    const key = `el_${midi}_${cfg.variant || 'swell'}_${ctx.sampleRate}`;
    let buf = !skipCache ? this.ksCache.get(key) : null;
    if (!buf) {
      buf = synthesizeKarplusStrongBuffer(ctx, freq, bufDur, 0.72, 0.997, 0.16);
      if (!skipCache) { if (this.ksCache.size > 120) this.ksCache.clear(); this.ksCache.set(key, buf); }
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const shaper = ctx.createWaveShaper(); shaper.curve = makeTubeSaturationCurve(cfg.drive ?? 22); shaper.oversample = '2x';
    const cab = ctx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = cfg.cutoff ?? 3800;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(0.24 * velocity, t + (cfg.variant === 'swell' ? 0.1 : 0.008));
    env.gain.exponentialRampToValueAtTime(0.0001, t + bufDur);
    src.connect(shaper); shaper.connect(cab); cab.connect(env); env.connect(dest);
    src.start(t); src.stop(t + bufDur + 0.04);
  }

  // =====================================================================
  // 16스텝 오토 어레인지먼트 스케줄러 (실시간 재생 & WAV 렌더링 공용)
  // =====================================================================
  scheduleStep({ stepInBar, degree, keyOffset, bpm, drumGrid, tracksConfig, time, graphOverride = null }) {
    const stepDur = 60 / Math.max(40, bpm) / 4;
    const { bassMidi, notes } = getChordMidiNotes(degree, keyOffset, 4);

    if (tracksConfig.drums?.enabled) {
      DRUM_LANES.forEach((lane) => {
        if (drumGrid?.[lane.id]?.[stepInBar]) {
          const accent = stepInBar % 4 === 0 ? 0.95 : stepInBar % 2 === 0 ? 0.76 : 0.6;
          this.triggerDrum(lane.id, time, accent, graphOverride);
        }
      });
    }

    if (tracksConfig.piano?.enabled) {
      const pat = tracksConfig.piano.pattern || 'arp';
      if (pat === 'whole' && stepInBar === 0) {
        notes.forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.014, stepDur * 13.5, 0.75, graphOverride));
      } else if (pat === 'pulse' && stepInBar % 4 === 0) {
        notes.forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.01, stepDur * 3.5, stepInBar === 0 ? 0.8 : 0.64, graphOverride));
      } else if (pat === 'bounce' && (stepInBar % 4 === 0 || stepInBar === 6 || stepInBar === 14)) {
        const sub = stepInBar % 4 === 0 ? notes : [notes[1], notes[2]];
        sub.forEach((m) => this.triggerInstrumentNote('piano', m, time, stepDur * 1.8, 0.7, graphOverride));
      } else if (pat === 'arp') {
        const arpSeq = [0, 1, 2, 3, 2, 1, 3, 2];
        if (stepInBar === 0) this.triggerInstrumentNote('piano', notes[0] - 12, time, stepDur * 12, 0.76, graphOverride);
        if (stepInBar % 2 === 0) {
          const nIdx = arpSeq[(stepInBar / 2) % arpSeq.length] % notes.length;
          this.triggerInstrumentNote('piano', notes[nIdx], time, stepDur * 3.0, stepInBar === 0 ? 0.78 : 0.62, graphOverride);
        }
      }
    }

    if (tracksConfig.bass?.enabled) {
      const pat = tracksConfig.bass.pattern || 'pulse';
      if (pat === 'whole' && stepInBar === 0) {
        this.triggerInstrumentNote('bass', bassMidi, time, stepDur * 14.5, 0.84, graphOverride);
      } else if (pat === 'pulse' && (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 12)) {
        const m = stepInBar === 12 ? bassMidi + 7 : bassMidi;
        this.triggerInstrumentNote('bass', m, time, stepDur * 3.0, stepInBar === 0 ? 0.88 : 0.7, graphOverride);
      } else if (pat === 'bounce' && (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 10 || stepInBar === 12)) {
        const m = stepInBar === 10 ? bassMidi + 12 : bassMidi;
        this.triggerInstrumentNote('bass', m, time, stepDur * 1.7, 0.8, graphOverride);
      }
    }

    if (tracksConfig.acoustic?.enabled) {
      const pat = tracksConfig.acoustic.pattern || 'strum';
      const gNotes = [bassMidi + 12, notes[0], notes[1], notes[2]];
      if (pat === 'strum') {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 12) {
          this.triggerGuitarStrum('acoustic', gNotes, time, stepDur * 5.0, stepInBar === 0 ? 0.8 : 0.62, 'down', graphOverride);
        } else if (stepInBar === 10 || stepInBar === 14) {
          this.triggerGuitarStrum('acoustic', gNotes.slice(1), time, stepDur * 2.8, 0.54, 'up', graphOverride);
        }
      } else if (pat === 'arp' && stepInBar % 2 === 0) {
        this.triggerInstrumentNote('acoustic', gNotes[(stepInBar / 2) % gNotes.length], time, stepDur * 3.4, 0.66, graphOverride);
      }
    }

    if (tracksConfig.electric?.enabled) {
      const pat = tracksConfig.electric.pattern || 'swell';
      if (pat === 'swell' && (stepInBar === 0 || stepInBar === 8)) {
        this.triggerInstrumentNote('electric', notes[stepInBar === 0 ? 2 : 3] + 12, time, stepDur * 7.2, 0.72, graphOverride);
      } else if (pat === 'arp' && (stepInBar === 0 || stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 13)) {
        const pickIdx = [2, 1, 3, 2, 0][([0, 3, 6, 10, 13].indexOf(stepInBar)) % 5];
        this.triggerInstrumentNote('electric', notes[pickIdx % notes.length] + 12, time, stepDur * 2.6, 0.68, graphOverride);
      }
    }

    if (tracksConfig.synth?.enabled) {
      const pat = tracksConfig.synth.pattern || 'whole';
      if (pat === 'whole' && stepInBar === 0) {
        if (!graphOverride) this._fadeOutActivePadVoices(this.ctx, time);
        // 깔끔한 오픈 3화음 패드 (근음+5도+옥타브) — 절대 탁하지 않음!
        [bassMidi + 12, notes[0], notes[2]].forEach((m) =>
          this.triggerInstrumentNote('synth', m, time, stepDur * 14.2, 0.68, graphOverride, false, 'seqPad')
        );
      } else if (pat === 'arp' && stepInBar % 2 === 0) {
        const m = notes[(stepInBar / 2) % notes.length] + (stepInBar >= 8 ? 12 : 0);
        this.triggerInstrumentNote('synth', m, time, stepDur * 2.0, 0.64, graphOverride);
      }
    }
  }

  async renderArrangementToWavBlob({ progression, keyOffset, bpm, drumGrid, tracksConfig, loops = 2 }) {
    const prevTracks = this.tracksConfig;
    const prevBpm = this.bpm;
    this.tracksConfig = tracksConfig;
    this.bpm = bpm;

    const sampleRate = 44100;
    const stepDur = 60 / Math.max(40, bpm) / 4;
    const barsTotal = Math.max(1, progression.length * loops);
    const totalSteps = barsTotal * 16;
    const tailSec = 2.6;
    const totalSec = totalSteps * stepDur + tailSec;

    const offlineCtx = new OfflineAudioContext(2, Math.ceil(totalSec * sampleRate), sampleRate);
    const graph = this._buildGraphOnContext(offlineCtx, true);

    const offBanks = new Map();
    const offDrums = {};
    for (const [bankKey, entries] of this.rawSampleBytes.entries()) {
      if (bankKey === 'drums') {
        for (const ent of entries) {
          try { offDrums[ent.drumId] = await offlineCtx.decodeAudioData(ent.bytes.slice(0)); } catch (_) {}
        }
      } else {
        const arr = [];
        for (const ent of entries) {
          try {
            const b = await offlineCtx.decodeAudioData(ent.bytes.slice(0));
            arr.push({ midi: ent.midi, buffer: b });
          } catch (_) {}
        }
        arr.sort((a, b) => a.midi - b.midi);
        if (arr.length > 0) offBanks.set(bankKey, arr);
      }
    }
    graph.decodedBanks = offBanks;
    graph.decodedDrums = offDrums;

    for (let s = 0; s < totalSteps; s++) {
      const barIdx = Math.floor(s / 16) % progression.length;
      const stepInBar = s % 16;
      this.scheduleStep({
        stepInBar,
        degree: progression[barIdx],
        keyOffset,
        bpm,
        drumGrid,
        tracksConfig,
        time: 0.04 + s * stepDur,
        graphOverride: graph
      });
    }

    const rendered = await offlineCtx.startRendering();
    this.tracksConfig = prevTracks;
    this.bpm = prevBpm;
    return audioBufferToWavBlob(rendered);
  }
}

export function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numChannels * 2;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const chData = [];
  for (let c = 0; c < numChannels; c++) chData.push(buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, chData[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

// =====================================================================
// 앱 전역 공유 BGM 라이브러리
// =====================================================================
export const CUSTOM_BGM_LIBRARY_KEY = 'haesung_custom_bgm_library_v1';
const MUSIC_IDB_NAME = 'haesung_music_studio_db_v1';
const MUSIC_IDB_STORE = 'rendered_tracks';

function openMusicIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB 미지원'));
    const req = indexedDB.open(MUSIC_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MUSIC_IDB_STORE)) {
        db.createObjectStore(MUSIC_IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRenderedTrackToLibrary({ id, title, target, bpm, keyLabel, blob }) {
  try {
    const db = await openMusicIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MUSIC_IDB_STORE, 'readwrite');
      tx.objectStore(MUSIC_IDB_STORE).put({ id, title, target, bpm, keyLabel, blob, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();

    const metaList = JSON.parse(localStorage.getItem(CUSTOM_BGM_LIBRARY_KEY) || '[]');
    const nextMeta = [
      { id, title, target, bpm, keyLabel, sizeBytes: blob.size, savedAt: Date.now() },
      ...metaList.filter((x) => x.id !== id)
    ].slice(0, 24);
    localStorage.setItem(CUSTOM_BGM_LIBRARY_KEY, JSON.stringify(nextMeta));
    return true;
  } catch (_) {
    return false;
  }
}

export async function loadRenderedTrackBlob(id) {
  try {
    const db = await openMusicIdb();
    const row = await new Promise((resolve) => {
      const tx = db.transaction(MUSIC_IDB_STORE, 'readonly');
      const req = tx.objectStore(MUSIC_IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return row?.blob || null;
  } catch (_) {
    return null;
  }
}

// =====================================================================
// Pro v4.0 음원 정밀 분석 (Novelty 송폼 분할 + 구간별 코드 진행 추정 + BPM + Key)
// =====================================================================
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function goertzelMagnitude(samples, sampleRate, targetFreq) {
  const N = samples.length;
  const k = Math.round((N * targetFreq) / sampleRate);
  const omega = (2 * Math.PI * k) / N;
  const coeff = 2 * Math.cos(omega);
  let s0 = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < N; i++) {
    s0 = samples[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - coeff * s1 * s2)) / Math.max(1, N);
}

function computeChromaSlice(mono, sampleRate, startSample, winSamples) {
  const chroma = new Float64Array(12);
  const end = Math.min(mono.length, startSample + winSamples);
  if (end - startSample < 512) return chroma;
  const slice = mono.subarray(startSample, end);
  for (let pc = 0; pc < 12; pc++) {
    let sum = 0;
    for (let oct = 3; oct <= 5; oct++) {
      sum += goertzelMagnitude(slice, sampleRate, midiToFreq((oct + 1) * 12 + pc));
    }
    chroma[pc] = sum;
  }
  return chroma;
}

function matchChordFromChroma(chroma) {
  let bestLabel = 'C';
  let bestScore = -1;
  for (let root = 0; root < 12; root++) {
    // Major triad (0, 4, 7)
    const maj = chroma[root] * 1.2 + chroma[(root + 4) % 12] + chroma[(root + 7) % 12];
    if (maj > bestScore) { bestScore = maj; bestLabel = NOTE_NAMES[root]; }
    // Minor triad (0, 3, 7)
    const min = chroma[root] * 1.2 + chroma[(root + 3) % 12] + chroma[(root + 7) % 12];
    if (min > bestScore * 1.02) { bestScore = min; bestLabel = `${NOTE_NAMES[root]}m`; }
  }
  return bestLabel;
}

function estimateKeyFromMono(mono, sampleRate) {
  const chroma = new Float64Array(12);
  const winLen = Math.min(mono.length, Math.floor(sampleRate * 0.42));
  [0.14, 0.36, 0.58, 0.78].forEach((r) => {
    const start = Math.max(0, Math.min(mono.length - winLen, Math.floor(mono.length * r)));
    const c = computeChromaSlice(mono, sampleRate, start, winLen);
    for (let i = 0; i < 12; i++) chroma[i] += c[i];
  });

  let bestScore = -Infinity, bestKeyIdx = 0, bestMode = 'major';
  const corr = (profile, shift) => {
    let dot = 0, n1 = 0, n2 = 0;
    for (let i = 0; i < 12; i++) {
      const a = chroma[(i + shift) % 12], b = profile[i];
      dot += a * b; n1 += a * a; n2 += b * b;
    }
    return dot / (Math.sqrt(n1 * n2) || 1);
  };
  for (let root = 0; root < 12; root++) {
    const maj = corr(MAJOR_PROFILE, root);
    if (maj > bestScore) { bestScore = maj; bestKeyIdx = root; bestMode = 'major'; }
    const min = corr(MINOR_PROFILE, root);
    if (min > bestScore * 1.03) { bestScore = min; bestKeyIdx = root; bestMode = 'minor'; }
  }
  return { keyIndex: bestKeyIdx, keyLabel: bestMode === 'minor' ? `${NOTE_NAMES[bestKeyIdx]}m` : NOTE_NAMES[bestKeyIdx], mode: bestMode };
}

function estimateBpmFromMono(mono, sampleRate) {
  const hop = Math.floor(sampleRate * 0.02);
  const maxFrames = Math.min(3500, Math.floor(mono.length / hop));
  if (maxFrames < 100) return 72;
  const env = new Float32Array(maxFrames);
  let prevE = 0;
  for (let i = 0; i < maxFrames; i++) {
    let sum = 0; const base = i * hop;
    for (let j = 0; j < hop; j += 4) { const s = mono[base + j]; sum += s * s; }
    const e = Math.sqrt(sum / (hop / 4));
    env[i] = Math.max(0, e - prevE);
    prevE = e;
  }
  const minLag = Math.floor((60 / 155) * 50), maxLag = Math.floor((60 / 60) * 50);
  let bestLag = 36, bestVal = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let acc = 0;
    for (let i = 0; i < maxFrames - lag; i++) acc += env[i] * env[i + lag];
    if (acc > bestVal) { bestVal = acc; bestLag = lag; }
  }
  let bpm = Math.round((60 * 50) / bestLag);
  if (bpm > 136 && bpm % 2 === 0) bpm = Math.round(bpm / 2);
  return Math.max(58, Math.min(148, bpm));
}

export async function analyzeAudioFileForConti(file) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error('Web Audio API를 지원하지 않습니다.');
  const ctx = new AC();
  try {
    const raw = await file.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(raw);
    const sr = audioBuf.sampleRate;
    const duration = audioBuf.duration;
    const len = audioBuf.length;

    const mono = new Float32Array(len);
    const ch0 = audioBuf.getChannelData(0);
    if (audioBuf.numberOfChannels > 1) {
      const ch1 = audioBuf.getChannelData(1);
      for (let i = 0; i < len; i++) mono[i] = (ch0[i] + ch1[i]) * 0.5;
    } else {
      mono.set(ch0);
    }

    // 1) 180-바 파형 + 1초 단위 RMS 에너지 곡선
    const wfBars = 180;
    const wfStep = Math.max(1, Math.floor(len / wfBars));
    const waveformPeaks = [];
    for (let b = 0; b < wfBars; b++) {
      let peak = 0;
      const start = b * wfStep, end = Math.min(len, start + wfStep);
      for (let i = start; i < end; i += 8) { const a = Math.abs(mono[i]); if (a > peak) peak = a; }
      waveformPeaks.push(Math.min(1, peak));
    }

    const secLen = Math.max(4, Math.floor(duration));
    const secEnergy = new Float32Array(secLen);
    for (let s = 0; s < secLen; s++) {
      const a = Math.floor(s * sr), b = Math.min(len, Math.floor((s + 1) * sr));
      let acc = 0, cnt = 0;
      for (let i = a; i < b; i += 24) { acc += mono[i] * mono[i]; cnt++; }
      secEnergy[s] = Math.sqrt(acc / Math.max(1, cnt));
    }

    // 2) Novelty Curve 기반 실제 음악 구간 경계 탐색 (에너지 변화량 피크 감지)
    const targetSegs = duration < 80 ? 4 : duration < 190 ? 6 : 8;
    const minGap = Math.max(10, Math.floor(secLen / (targetSegs + 2)));
    const novelty = [];
    const win = Math.max(3, Math.floor(minGap * 0.4));
    for (let s = minGap; s < secLen - minGap; s++) {
      let left = 0, right = 0;
      for (let k = 1; k <= win; k++) { left += secEnergy[s - k] || 0; right += secEnergy[s + k] || 0; }
      novelty.push({ sec: s, score: Math.abs(right - left) / win });
    }
    novelty.sort((a, b) => b.score - a.score);
    const cuts = [0];
    for (const cand of novelty) {
      if (cuts.length >= targetSegs) break;
      if (cuts.every((c) => Math.abs(c - cand.sec) >= minGap)) cuts.push(cand.sec);
    }
    while (cuts.length < targetSegs) {
      cuts.push(Math.round((cuts.length * secLen) / targetSegs));
    }
    cuts.push(Math.round(duration));
    cuts.sort((a, b) => a - b);

    const bpm = estimateBpmFromMono(mono, sr);
    const keyInfo = estimateKeyFromMono(mono, sr);

    // 3) 구간별 평균 에너지 + 4개 대표 코드 진행 자동 추출!
    const segEnergies = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      let sum = 0, c = 0;
      for (let s = cuts[i]; s < Math.min(secLen, cuts[i + 1]); s++) { sum += secEnergy[s]; c++; }
      segEnergies.push(sum / Math.max(1, c));
    }
    const maxE = Math.max(0.001, ...segEnergies);
    const minE = Math.min(...segEnergies);
    const spanE = Math.max(0.001, maxE - minE);

    const chordWin = Math.min(mono.length, Math.floor(sr * 0.35));
    const templates = [
      { code: 'Intro', color: 'slate', title: '도입부 · 분위기 및 템포 형성' },
      { code: 'V1', color: 'sky', title: '건반과 보컬로 잔잔하게 시작' },
      { code: 'V2', color: 'sky', title: '통기타·베이스 합류하며 빌드업' },
      { code: 'C', color: 'amber', title: '첫 후렴 전개 · 드럼 그루브 진입' },
      { code: 'Inst', color: 'teal', title: '간주 · 일렉 딜레이 라인 & 호흡' },
      { code: 'B', color: 'violet', title: '브릿지 · 탐 빌드업 & 클라이맥스 준비' },
      { code: 'C×2', color: 'amber', title: '풀밴드 고조, 하이라이트 반복' },
      { code: 'O', color: 'emerald', title: '건반·기타 여운 남기며 페이드아웃' }
    ];

    const pickTemplate = (idx, total, dyn) => {
      if (idx === total - 1) return templates[7];
      if (idx === 0) return dyn <= 2 ? templates[1] : templates[0];
      if (idx === total - 2 && dyn >= 4) return templates[6];
      if (dyn >= 4) return idx % 2 === 0 ? templates[3] : templates[6];
      if (dyn === 3) return templates[4];
      return templates[2];
    };

    const buildSessionMemo = (dyn, code) => {
      if (code === 'O') return ['건반 · 잔향 롱톤 코드 유지', '드럼 · 심벌 페이드아웃', '일렉 · 볼륨 스웰 여운'];
      if (dyn <= 2) return ['건반 · 메인 피아노 아르페지오', '보컬 · 인도자 솔로 담백하게', '드럼 · 휴지 (패드/베이스만 지지)'];
      if (dyn === 3) return ['통기타 · 8비트 부드러운 스트럼', '드럼 · 림샷/가벼운 킥 패턴', '베이스 · 루트 롱톤으로 안정감'];
      return ['드럼 · 풀 스트로크와 탐 채우기', '일렉 · 점8분 딜레이 & 드라이브 고조', '보컬 · 전체 합창과 애드리브'];
    };

    const sections = segEnergies.map((en, idx) => {
      const startSec = cuts[idx];
      const endSec = Math.max(startSec + 2, cuts[idx + 1]);
      const norm = (en - minE) / spanE;
      const dyn = idx === segEnergies.length - 1 ? Math.min(2, Math.max(1, Math.round(1 + norm * 4))) : Math.max(1, Math.min(5, Math.round(1 + norm * 4)));
      const tpl = pickTemplate(idx, segEnergies.length, dyn);

      // 구간 내 4등분 지점에서 실제 크로마 코드 추출
      const detectedChords = [];
      for (let q = 0; q < 4; q++) {
        const secAt = startSec + ((endSec - startSec) * (q + 0.3)) / 4;
        const samplePos = Math.max(0, Math.min(len - chordWin, Math.floor(secAt * sr)));
        const ch = matchChordFromChroma(computeChromaSlice(mono, sr, samplePos, chordWin));
        detectedChords.push(ch);
      }

      return {
        id: `sec_${Date.now()}_${idx}`,
        code: tpl.code,
        color: tpl.color,
        startSec,
        endSec,
        dynamics: dyn,
        chords: detectedChords,
        title: tpl.title,
        memos: buildSessionMemo(dyn, tpl.code)
      };
    });

    return {
      title: file.name.replace(/\.[^.]+$/, ''),
      duration,
      bpm,
      timeSig: '4/4',
      originalKeyIndex: keyInfo.keyIndex,
      originalKeyLabel: keyInfo.keyLabel,
      summary:
        sections[0]?.dynamics <= 2 && sections.some((s) => s.dynamics >= 4)
          ? '어쿠스틱 피아노 중심의 잔잔한 고백으로 시작해, 중반부 풀밴드 진입 후 후렴을 반복하며 점점 빌드업되는 편곡'
          : '안정된 밴드 그루브와 구간별 강약 대비로 회중 찬양을 이끄는 편곡',
      waveformPeaks,
      sections
    };
  } finally {
    try { await ctx.close(); } catch (_) {}
  }
}

// =====================================================================
// Pro v4.0 악보 자동 단(오선) 분리 엔진 (HTML5 Canvas 수평 잉크 밀도 투영 알고리즘)
// - A4 악보 이미지를 픽셀 스캔해 여백(흰 행)을 찾고 오선 단(System)별 고화질 슬라이드 조각 자동 추출
// =====================================================================
export function sliceSheetMusicImage(dataUrl, sensitivity = 0.015, minBandHeightRatio = 0.075) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const W = img.naturalWidth || img.width;
        const H = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(img, 0, 0, W, H);

        // 1) 수평 투영 프로파일 계산 (좌우 4% 여백 제외, 어두운 픽셀 비율)
        const imgData = ctx.getImageData(0, 0, W, H).data;
        const xStart = Math.floor(W * 0.04);
        const xEnd = Math.floor(W * 0.96);
        const rowWidth = Math.max(1, xEnd - xStart);
        const rowDensity = new Float32Array(H);

        for (let y = 0; y < H; y++) {
          let dark = 0;
          const rowOff = y * W * 4;
          for (let x = xStart; x < xEnd; x += 2) {
            const idx = rowOff + x * 4;
            const lum = imgData[idx] * 0.299 + imgData[idx + 1] * 0.587 + imgData[idx + 2] * 0.114;
            if (lum < 210) dark++;
          }
          rowDensity[y] = (dark * 2) / rowWidth;
        }

        // 2) 비어있지 않은 밴드(오선 + 가사 덩어리) 추출
        const minBandH = Math.max(24, Math.floor(H * minBandHeightRatio));
        const minGapH = Math.max(10, Math.floor(H * 0.016));
        const rawBands = [];
        let inBand = false;
        let bandStart = 0;
        let gapRun = 0;

        for (let y = 0; y < H; y++) {
          const hasInk = rowDensity[y] > sensitivity;
          if (hasInk) {
            if (!inBand) { inBand = true; bandStart = y; }
            gapRun = 0;
          } else if (inBand) {
            gapRun++;
            if (gapRun >= minGapH) {
              const bandEnd = y - gapRun;
              if (bandEnd - bandStart >= minBandH) {
                rawBands.push({ y1: bandStart, y2: bandEnd });
              }
              inBand = false;
              gapRun = 0;
            }
          }
        }
        if (inBand && H - bandStart >= minBandH) {
          rawBands.push({ y1: bandStart, y2: H - 1 });
        }

        // 만약 여백 감지가 부족해 1덩어리 이하로 나오면 균등 4분할 폴백
        const finalBands =
          rawBands.length >= 2
            ? rawBands
            : [0, 1, 2, 3].map((k) => ({
                y1: Math.floor((k * H) / 4),
                y2: Math.floor(((k + 1) * H) / 4)
              }));

        // 3) 각 단을 깔끔한 여백 포함 PNG 데이터URL로 크롭
        const padY = Math.round(H * 0.012);
        const slices = finalBands.map((b, idx) => {
          const sy = Math.max(0, b.y1 - padY);
          const ey = Math.min(H, b.y2 + padY);
          const sh = Math.max(20, ey - sy);
          const sc = document.createElement('canvas');
          sc.width = W;
          sc.height = sh;
          const sctx = sc.getContext('2d');
          sctx.fillStyle = '#FFFFFF';
          sctx.fillRect(0, 0, W, sh);
          sctx.drawImage(canvas, 0, sy, W, sh, 0, 0, W, sh);
          const url = sc.toDataURL('image/jpeg', 0.88);
          sc.width = 0; sc.height = 0;
          return {
            id: `slice_${Date.now()}_${idx}`,
            index: idx + 1,
            sectionCode: idx === 0 ? 'V1' : idx === finalBands.length - 1 ? 'O' : 'C',
            memo: '',
            y1: sy,
            y2: ey,
            imageUrl: url
          };
        });

        canvas.width = 0; canvas.height = 0;
        resolve({ width: W, height: H, slices });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('악보 이미지를 불러올 수 없습니다.'));
    img.src = dataUrl;
  });
}
