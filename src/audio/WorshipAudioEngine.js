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
      { id: 'basic', label: '기본 피아노 (스탠다드)', bankKey: 'piano_grand' },
      { id: 'grand', label: 'Salamander 그랜드', bankKey: 'piano_grand' },
      { id: 'felt', label: '웜 펠트 피아노', bankKey: 'piano_grand' },
      { id: 'rhodes', label: '빈티지 로즈 EP', bankKey: 'piano_rhodes' },
      { id: 'pipe_organ', label: '본당 파이프 오르간', bankKey: 'organ_pipe' },
      { id: 'hammond', label: '해먼드 B3 오르간', bankKey: 'organ_hammond' }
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
      { id: 'crunch', label: '워십 앰비언트 드라이브', bankKey: 'electric_crunch' }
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
      { id: 'strings', label: '오케스트라 스트링', bankKey: 'strings_ensemble' },
      { id: 'choir', label: '대예배 성가대 콰이어', bankKey: 'choir_aahs' },
      { id: 'pluck', label: '앰비언트 벨 패드', bankKey: 'synth_warm' }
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
  strings_ensemble: {
    label: 'MusyngKite 오케스트라 스트링 앙상블',
    type: 'melodic',
    notes: [48, 52, 55, 60, 64, 67, 72, 76, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/string_ensemble_1-mp3/${nm}.mp3` };
    })
  },
  choir_aahs: {
    label: 'MusyngKite 대예배 성가대 콰이어',
    type: 'melodic',
    notes: [48, 52, 55, 60, 64, 67, 72, 76].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/choir_aahs-mp3/${nm}.mp3` };
    })
  },
  organ_pipe: {
    label: 'MusyngKite 성전 파이프 오르간',
    type: 'melodic',
    notes: [36, 43, 48, 55, 60, 67, 72, 79].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/church_organ-mp3/${nm}.mp3` };
    })
  },
  organ_hammond: {
    label: 'MusyngKite 가스펠 해먼드 오르간',
    type: 'melodic',
    notes: [48, 52, 55, 60, 64, 67, 72, 76].map((m) => {
      const nm = midiToFlatName(m);
      return { midi: m, file: `${nm}.mp3`, cdn: `${MUSYNG_CDN}/drawbar_organ-mp3/${nm}.mp3` };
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

// =====================================================================
// 정통 모던 워십 보이싱 엔진 (Hillsong · Bethel · 마커스 · 어노인팅 스타일)
// - 성부 진행(Close Voice Leading) + 1도/5도 공통 페달톤 유지 -> 뽕짝/노래방 코드 점프 0%!
// - 모든 코드가 가장 따뜻한 피아노 중음역(C4~B4) 안에서 물 흐르듯 연결됨
// =====================================================================
export const CHORD_LIBRARY = {
  I:     { label: 'I (add9)',   suffix: '',     rhFromKey: [0, 2, 4, 7],   lhFifth: [0, 7],  bass: 0 },
  ii:    { label: 'ii (m7)',    suffix: 'm7',   rhFromKey: [0, 2, 5, 9],   lhFifth: [2, 9],  bass: 2 },
  iii:   { label: 'iii (m7)',   suffix: 'm7',   rhFromKey: [-1, 2, 4, 7],  lhFifth: [4, 11], bass: 4 },
  IV:    { label: 'IV (add2)',  suffix: '2',    rhFromKey: [0, 5, 7, 9],   lhFifth: [5, 12], bass: 5 },
  V:     { label: 'V (add9)',   suffix: '',     rhFromKey: [-1, 2, 7, 9],  lhFifth: [7, 14], bass: 7 },
  vi:    { label: 'vi (m7)',    suffix: 'm7',   rhFromKey: [0, 4, 7, 9],   lhFifth: [9, 16], bass: 9 },
  'I/3': { label: 'I/3',        suffix: '/3',   rhFromKey: [0, 2, 7, 12],  lhFifth: [4, 12], bass: 4 },
  'IV/5':{ label: 'V sus4',     suffix: 'sus4', rhFromKey: [0, 2, 5, 7],   lhFifth: [7, 14], bass: 7 },
  bVII:  { label: 'bVII',       suffix: '',     rhFromKey: [-2, 2, 5, 7],  lhFifth: [10, 17], bass: 10 }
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

// 12키 어디로 이조해도 가장 따뜻하고 풍성한 워십 음역(F3~E4 기준)으로 자동 보정
export function getChordMidiNotes(degree, keyOffset = 0, baseOctave = 4) {
  const ch = CHORD_LIBRARY[degree] || CHORD_LIBRARY.I;
  const k = ((keyOffset % 12) + 12) % 12;
  const rhAnchor = (k >= 5 ? 12 * baseOctave : 12 * (baseOctave + 1)) + k; // F3(53) ~ E4(64)
  const rawBass = (k + ch.bass) % 12;
  // 베이스는 깊고 단단한 E1(28)~Eb2(39) 일관된 저음역으로 고정 (옥타브 점프 0%)
  const deepBass = rawBass >= 4 ? 28 + (rawBass - 4) : 36 + rawBass;

  const notes = ch.rhFromKey.map((iv) => rhAnchor + iv);
  const lhNotes = ch.lhFifth.map((iv) => {
    const m = rhAnchor - 12 + iv;
    return m < 45 ? m + 12 : m > 60 ? m - 12 : m;
  });

  // 앰비언트 일렉기타 / 쉬머 패드용 하이 1-5-9 페달음
  const pedalTonic = rhAnchor + 12;
  const pedalFifth = rhAnchor + 7;
  const pedalNinth = rhAnchor + 14;

  return {
    bassMidi: deepBass,
    notes,
    lhNotes,
    pedalNotes: [pedalFifth, pedalTonic, pedalNinth]
  };
}

export function createDefaultTracksConfig() {
  return {
    piano: {
      enabled: true, solo: false, volume: 0.82, pan: -0.08,
      reverbSend: 0.42, delaySend: 0.06,
      eqLow: 1, eqMid: -1, eqHigh: 0,
      variant: 'grand', pattern: 'arp',
      attack: 0.01, decay: 0.55, sustain: 0.48, release: 1.75,
      cutoff: 5200, resonance: 0.8, drive: 0
    },
    drums: {
      enabled: true, solo: false, volume: 0.72, pan: 0,
      reverbSend: 0.32, delaySend: 0.0,
      eqLow: 2, eqMid: -1, eqHigh: 0,
      variant: 'worship', pattern: 'seq',
      attack: 0.003, decay: 0.24, sustain: 0.12, release: 0.3,
      cutoff: 8800, resonance: 0.9, drive: 4
    },
    bass: {
      enabled: true, solo: false, volume: 0.78, pan: 0,
      reverbSend: 0.04, delaySend: 0.0,
      eqLow: 3, eqMid: -2, eqHigh: -4,
      variant: 'finger', pattern: 'whole',
      attack: 0.016, decay: 0.4, sustain: 0.72, release: 0.55,
      cutoff: 780, resonance: 1.2, drive: 6
    },
    acoustic: {
      enabled: true, solo: false, volume: 0.56, pan: 0.28,
      reverbSend: 0.34, delaySend: 0.08,
      eqLow: -3, eqMid: 0, eqHigh: 1,
      variant: 'steel', pattern: 'strum',
      attack: 0.005, decay: 0.35, sustain: 0.48, release: 1.35,
      cutoff: 4800, resonance: 0.9, drive: 0
    },
    electric: {
      enabled: true, solo: false, volume: 0.58, pan: -0.28,
      reverbSend: 0.62, delaySend: 0.62,
      eqLow: -3, eqMid: 1, eqHigh: -1,
      variant: 'swell', pattern: 'swell',
      attack: 0.26, decay: 0.65, sustain: 0.75, release: 2.0,
      cutoff: 2900, resonance: 1.0, drive: 12
    },
    synth: {
      enabled: true, solo: false, volume: 0.6, pan: 0.02,
      reverbSend: 0.68, delaySend: 0.16,
      eqLow: 1, eqMid: -3, eqHigh: 0,
      variant: 'pad', pattern: 'whole',
      attack: 0.55, decay: 0.9, sustain: 0.82, release: 1.35,
      cutoff: 1250, resonance: 0.9, drive: 0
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

// =====================================================================
// 정통 교회 워십 프리셋 6종 (Bethel · Hillsong · Elevation · 마커스 · 어노인팅 스타일)
// - 디스코/뽕짝 오픈하이햇(2,6,10,14) · 클랩 겹침 · 1-5 트로트 베이스 전면 배제!
// =====================================================================
// =====================================================================
// 스마트 어레인저 밴드 조합(6종) · 라이브 예배 섹션 스냅샷(6종) · 원핑거 코드 매핑
// =====================================================================
export const BAND_COMBO_PRESETS = [
  {
    id: 'piano_solo',
    label: '피아노 솔로',
    short: 'SOLO',
    desc: 'Salamander C5 그랜드 단독 반주 (고요한 묵상 · 기도)',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'grand', volume: 0.88, reverbSend: 0.44 },
      drums: { ...tracks.drums, enabled: false },
      bass: { ...tracks.bass, enabled: false },
      acoustic: { ...tracks.acoustic, enabled: false },
      electric: { ...tracks.electric, enabled: false },
      synth: { ...tracks.synth, enabled: false }
    })
  },
  {
    id: 'piano_pad',
    label: '피아노 + 성전 패드',
    short: 'PIANO+PAD',
    desc: '펠트 피아노 + 힐송 쉬머 패드 (기도회 · 말씀 전 묵상)',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'felt', volume: 0.84, reverbSend: 0.52 },
      drums: { ...tracks.drums, enabled: false },
      bass: { ...tracks.bass, enabled: true, variant: 'sub', volume: 0.62, cutoff: 520 },
      acoustic: { ...tracks.acoustic, enabled: false },
      electric: { ...tracks.electric, enabled: true, variant: 'swell', volume: 0.52, delaySend: 0.64, reverbSend: 0.66 },
      synth: { ...tracks.synth, enabled: true, variant: 'shimmer', volume: 0.68, reverbSend: 0.72, cutoff: 1220 }
    })
  },
  {
    id: 'acoustic_duo',
    label: '어쿠스틱 통기타 밴드',
    short: 'ACOUSTIC',
    desc: '피아노 + 스틸 통기타 스트럼 + 핑거 베이스 (봉헌 · 소그룹)',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'grand', volume: 0.78, reverbSend: 0.34 },
      drums: { ...tracks.drums, enabled: false },
      bass: { ...tracks.bass, enabled: true, variant: 'finger', volume: 0.72, cutoff: 780 },
      acoustic: { ...tracks.acoustic, enabled: true, variant: 'steel', volume: 0.74, pattern: 'strum', cutoff: 5000 },
      electric: { ...tracks.electric, enabled: false },
      synth: { ...tracks.synth, enabled: true, variant: 'pad', volume: 0.42, cutoff: 1120 }
    })
  },
  {
    id: 'modern_band',
    label: '모던 워십 풀밴드',
    short: 'FULL BAND',
    desc: '그랜드 + 드럼 + 베이스 + 통기타 + 스웰 일렉 + 쉬머 (주일 찬양)',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'grand', volume: 0.82, reverbSend: 0.42 },
      drums: { ...tracks.drums, enabled: true, variant: 'worship', volume: 0.74, reverbSend: 0.34 },
      bass: { ...tracks.bass, enabled: true, variant: 'finger', volume: 0.8, cutoff: 760 },
      acoustic: { ...tracks.acoustic, enabled: true, variant: 'steel', volume: 0.58, pattern: 'strum' },
      electric: { ...tracks.electric, enabled: true, variant: 'swell', volume: 0.6, delaySend: 0.64, reverbSend: 0.62 },
      synth: { ...tracks.synth, enabled: true, variant: 'shimmer', volume: 0.62, cutoff: 1320 }
    })
  },
  {
    id: 'grand_orchestra',
    label: '대예배 오케스트라',
    short: 'ORCHESTRA',
    desc: '그랜드 피아노 + 현악 스트링 앙상블 + 성가대 콰이어 (주일 대예배)',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'grand', volume: 0.84, reverbSend: 0.56, cutoff: 5800 },
      drums: { ...tracks.drums, enabled: false },
      bass: { ...tracks.bass, enabled: true, variant: 'sub', volume: 0.74, cutoff: 560 },
      acoustic: { ...tracks.acoustic, enabled: false },
      electric: { ...tracks.electric, enabled: false },
      synth: { ...tracks.synth, enabled: true, variant: 'strings', volume: 0.78, reverbSend: 0.74, cutoff: 4200 }
    })
  },
  {
    id: 'gospel_revival',
    label: '성령집회 풀드라이브',
    short: 'REVIVAL',
    desc: '해먼드 B3 오르간 + 드라이브 일렉 + 플로어탐 + 픽 베이스',
    apply: (tracks) => ({
      ...tracks,
      piano: { ...tracks.piano, enabled: true, variant: 'hammond', volume: 0.78, reverbSend: 0.44, cutoff: 4800 },
      drums: { ...tracks.drums, enabled: true, variant: 'worship', volume: 0.82, reverbSend: 0.38 },
      bass: { ...tracks.bass, enabled: true, variant: 'pick', volume: 0.84, cutoff: 820, drive: 10 },
      acoustic: { ...tracks.acoustic, enabled: true, variant: 'steel', volume: 0.48 },
      electric: { ...tracks.electric, enabled: true, variant: 'crunch', volume: 0.7, delaySend: 0.62, drive: 20 },
      synth: { ...tracks.synth, enabled: true, variant: 'choir', volume: 0.64, reverbSend: 0.7 }
    })
  }
];

export const WORSHIP_SECTIONS = [
  {
    id: 'intro',
    label: 'INTRO',
    ko: '인트로',
    cueText: '인트로, 둘, 셋, 넷',
    energy: 0.45,
    padCutoff: 960,
    enableDrums: false,
    enableBass: true,
    enableAcoustic: false,
    enableElectric: true
  },
  {
    id: 'verse',
    label: 'VERSE',
    ko: '1절',
    cueText: '절, 둘, 셋, 넷',
    energy: 0.6,
    padCutoff: 1120,
    enableDrums: false,
    enableBass: true,
    enableAcoustic: true,
    enableElectric: false
  },
  {
    id: 'pre',
    label: 'PRE',
    ko: '프리코러스',
    cueText: '프리코러스, 둘, 셋, 넷',
    energy: 0.76,
    padCutoff: 1380,
    enableDrums: true,
    enableBass: true,
    enableAcoustic: true,
    enableElectric: true
  },
  {
    id: 'chorus',
    label: 'CHORUS',
    ko: '후렴',
    cueText: '코러스, 둘, 셋, 넷',
    energy: 0.96,
    padCutoff: 1850,
    enableDrums: true,
    enableBass: true,
    enableAcoustic: true,
    enableElectric: true
  },
  {
    id: 'bridge',
    label: 'BRIDGE',
    ko: '브릿지',
    cueText: '브릿지, 둘, 셋, 넷',
    energy: 1.0,
    padCutoff: 2150,
    enableDrums: true,
    enableBass: true,
    enableAcoustic: true,
    enableElectric: true
  },
  {
    id: 'outro',
    label: 'OUTRO',
    ko: '기도·마무리',
    cueText: '다운, 둘, 셋, 넷',
    energy: 0.35,
    padCutoff: 840,
    enableDrums: false,
    enableBass: false,
    enableAcoustic: false,
    enableElectric: true
  }
];

// 건반 1개(MIDI) -> 현재 Key의 워십 다이어토닉 코드(I, ii, iii, IV, V, vi, V/7) 자동 매핑
export function mapMidiToDiatonicDegree(midi, keyOffset = 0, playInC = true) {
  const semi = playInC
    ? ((midi % 12) + 12) % 12
    : (((midi - keyOffset) % 12) + 12) % 12;
  const map = {
    0: 'I',
    1: 'I',
    2: 'ii',
    3: 'iii',
    4: 'I/3',
    5: 'IV',
    6: 'IV',
    7: 'V',
    8: 'vi',
    9: 'vi',
    10: 'V/7',
    11: 'V/7'
  };
  return map[semi] || 'I';
}

// =====================================================================
// 대예배 실전 워십 프리셋 8종 (주일 대예배 · 성가대/오케스트라 · 파이프 오르간 · 성령집회 · 기도회 · 성찬 · 봉헌 · 다음세대)
// =====================================================================
export const STUDIO_PRESETS = [
  {
    id: 'grand_sunday_main',
    label: '주일 대예배 · 경배와 찬양',
    category: '대예배',
    target: 'worship_live',
    desc: 'Salamander 그랜드 + 마커스·어노인팅 스타일 공간감 풀밴드 워십',
    bpm: 72,
    keyOffset: 7, // Key G
    progression: ['I', 'V', 'vi', 'IV'],
    vjScene: 'cathedral_rays',
    vjPalette: 'tungsten',
    drumGrid: {
      kick: makeSteps([0, 10]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.82, variant: 'grand', pattern: 'arp', reverbSend: 0.44, cutoff: 5600 },
      drums: { enabled: true, volume: 0.72, variant: 'worship', reverbSend: 0.34, cutoff: 8200 },
      bass: { enabled: true, volume: 0.78, variant: 'finger', pattern: 'whole', cutoff: 760 },
      acoustic: { enabled: true, volume: 0.56, variant: 'steel', pattern: 'strum', cutoff: 4600 },
      electric: { enabled: true, volume: 0.58, variant: 'swell', pattern: 'swell', delaySend: 0.64, reverbSend: 0.64, cutoff: 2700, drive: 12 },
      synth: { enabled: true, volume: 0.62, variant: 'shimmer', pattern: 'whole', cutoff: 1280, reverbSend: 0.68 }
    }
  },
  {
    id: 'grand_orchestra_choir',
    label: '대예배 · 성가대 & 오케스트라',
    category: '대예배',
    target: 'worship_live',
    desc: '콘서트 그랜드 + 현악 스트링 앙상블 + 장엄한 대예배 편성',
    bpm: 68,
    keyOffset: 5, // Key F
    progression: ['I', 'I/3', 'IV', 'V'],
    vjScene: 'stained_prism',
    vjPalette: 'ivory_dawn',
    drumGrid: createEmptyDrumGrid(),
    tracksOverride: {
      piano: { enabled: true, volume: 0.84, variant: 'grand', pattern: 'whole', reverbSend: 0.56, cutoff: 5800 },
      drums: { enabled: false, volume: 0.4, variant: 'worship' },
      bass: { enabled: true, volume: 0.74, variant: 'sub', pattern: 'whole', cutoff: 540 },
      acoustic: { enabled: false, volume: 0.4, variant: 'nylon', pattern: 'arp' },
      electric: { enabled: false, volume: 0.4, variant: 'swell', pattern: 'swell' },
      synth: { enabled: true, volume: 0.78, variant: 'strings', pattern: 'whole', cutoff: 4200, reverbSend: 0.74 }
    }
  },
  {
    id: 'grand_pipe_organ',
    label: '본당 파이프 오르간 · 입례송',
    category: '대예배',
    target: 'worship_live',
    desc: '성전 파이프 오르간 + 대예배 성가대 콰이어 + 장엄한 예배 시작',
    bpm: 64,
    keyOffset: 3, // Key Eb
    progression: ['I', 'IV', 'I/3', 'V'],
    vjScene: 'cathedral_rays',
    vjPalette: 'royal_cobalt',
    drumGrid: createEmptyDrumGrid(),
    tracksOverride: {
      piano: { enabled: true, volume: 0.8, variant: 'pipe_organ', pattern: 'whole', reverbSend: 0.64, cutoff: 4800 },
      drums: { enabled: false, volume: 0.3, variant: 'worship' },
      bass: { enabled: true, volume: 0.76, variant: 'sub', pattern: 'whole', cutoff: 480 },
      acoustic: { enabled: false, volume: 0.3, variant: 'nylon', pattern: 'arp' },
      electric: { enabled: false, volume: 0.3, variant: 'swell', pattern: 'swell' },
      synth: { enabled: true, volume: 0.74, variant: 'choir', pattern: 'whole', cutoff: 3800, reverbSend: 0.78 }
    }
  },
  {
    id: 'friday_revival_anthem',
    label: '금요 성령집회 · 모던 앤섬',
    category: '찬양집회',
    target: 'worship_live',
    desc: '하프타임 플로어탐 + 점8분 딜레이 일렉 + 해먼드·쉬머 (Elevation/제이어스)',
    bpm: 116,
    keyOffset: 4, // Key E
    progression: ['vi', 'IV', 'I', 'V'],
    vjScene: 'halo_horizon',
    vjPalette: 'royal_cobalt',
    drumGrid: {
      kick: makeSteps([0, 6, 8]),
      snare: makeSteps([8]),
      hihatClosed: makeSteps([0, 4, 8, 12]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.74, variant: 'grand', pattern: 'pulse', reverbSend: 0.46, cutoff: 5200 },
      drums: { enabled: true, volume: 0.78, variant: 'worship', reverbSend: 0.38, cutoff: 8400 },
      bass: { enabled: true, volume: 0.82, variant: 'finger', pattern: 'pulse', cutoff: 740, drive: 10 },
      acoustic: { enabled: true, volume: 0.46, variant: 'steel', pattern: 'strum', cutoff: 4400 },
      electric: { enabled: true, volume: 0.68, variant: 'crunch', pattern: 'arp', delaySend: 0.66, reverbSend: 0.58, cutoff: 2800, drive: 18 },
      synth: { enabled: true, volume: 0.64, variant: 'shimmer', pattern: 'whole', cutoff: 1420, reverbSend: 0.66 }
    }
  },
  {
    id: 'prayer_deep',
    label: '기도회 · 딥 앰비언트 스웰',
    category: '기도·묵상',
    target: 'worship_live',
    desc: '웜 펠트 피아노 + 힐송 쉬머 패드 + 앰비언트 볼륨스웰 기타 (Bethel 스타일)',
    bpm: 64,
    keyOffset: 2, // Key D
    progression: ['IV', 'I', 'V', 'vi'],
    vjScene: 'silk_aurora',
    vjPalette: 'tungsten',
    drumGrid: createEmptyDrumGrid(),
    tracksOverride: {
      piano: { enabled: true, volume: 0.84, variant: 'felt', pattern: 'arp', reverbSend: 0.56, cutoff: 2600 },
      drums: { enabled: false, volume: 0.4, variant: 'worship' },
      bass: { enabled: true, volume: 0.66, variant: 'sub', pattern: 'whole', cutoff: 500 },
      acoustic: { enabled: false, volume: 0.38, variant: 'nylon', pattern: 'arp' },
      electric: { enabled: true, volume: 0.6, variant: 'swell', pattern: 'swell', delaySend: 0.66, reverbSend: 0.7, cutoff: 2400 },
      synth: { enabled: true, volume: 0.68, variant: 'shimmer', pattern: 'whole', cutoff: 1180, reverbSend: 0.74 }
    }
  },
  {
    id: 'communion_strings',
    label: '성찬 · 묵상 현악 앙상블',
    category: '기도·묵상',
    target: 'worship_live',
    desc: '부드러운 펠트 피아노 + 현악 오케스트라 + 나일론 핑거피킹',
    bpm: 60,
    keyOffset: 0, // Key C
    progression: ['I', 'vi', 'IV', 'V'],
    vjScene: 'water_caustics',
    vjPalette: 'sage_olive',
    drumGrid: createEmptyDrumGrid(),
    tracksOverride: {
      piano: { enabled: true, volume: 0.8, variant: 'felt', pattern: 'arp', reverbSend: 0.56, cutoff: 2800 },
      drums: { enabled: false, volume: 0.3, variant: 'lofi' },
      bass: { enabled: true, volume: 0.6, variant: 'sub', pattern: 'whole', cutoff: 480 },
      acoustic: { enabled: true, volume: 0.56, variant: 'nylon', pattern: 'arp', reverbSend: 0.5, cutoff: 3800 },
      electric: { enabled: false, volume: 0.3, variant: 'swell', pattern: 'swell' },
      synth: { enabled: true, volume: 0.72, variant: 'strings', pattern: 'whole', cutoff: 3600, reverbSend: 0.72 }
    }
  },
  {
    id: 'offering_acoustic',
    label: '봉헌 · 따뜻한 어쿠스틱 EP',
    category: '봉헌·초청',
    target: 'invite',
    desc: '빈티지 로즈 EP + 스틸 통기타 + 따뜻한 성전 리듬',
    bpm: 76,
    keyOffset: 9, // Key A
    progression: ['IV', 'I/3', 'ii', 'I'],
    vjScene: 'amber_bokeh',
    vjPalette: 'cedar_rose',
    drumGrid: {
      kick: makeSteps([0, 10]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 4, 8, 12]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([]),
      crash: makeSteps([])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.84, variant: 'rhodes', pattern: 'arp', reverbSend: 0.46, cutoff: 3600 },
      drums: { enabled: true, volume: 0.46, variant: 'lofi', cutoff: 4200, reverbSend: 0.28 },
      bass: { enabled: true, volume: 0.72, variant: 'finger', pattern: 'whole', cutoff: 660 },
      acoustic: { enabled: true, volume: 0.66, variant: 'nylon', pattern: 'arp', cutoff: 4200 },
      electric: { enabled: true, volume: 0.4, variant: 'swell', pattern: 'swell', delaySend: 0.54, reverbSend: 0.58 },
      synth: { enabled: true, volume: 0.54, variant: 'pad', pattern: 'whole', cutoff: 1120 }
    }
  },
  {
    id: 'hana_kids',
    label: '유치부 · 다음세대 밝은 찬양',
    category: '다음세대',
    target: 'curriculum',
    desc: '화사한 그랜드 피아노 + 스틸 통기타 스트럼 + 경쾌한 어쿠스틱 그루브',
    bpm: 98,
    keyOffset: 5, // Key F
    progression: ['I', 'IV', 'vi', 'V'],
    vjScene: 'celestial_nebula',
    vjPalette: 'ivory_dawn',
    drumGrid: {
      kick: makeSteps([0, 10]),
      snare: makeSteps([4, 12]),
      hihatClosed: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      hihatOpen: makeSteps([]),
      clap: makeSteps([]),
      tomHigh: makeSteps([]),
      tomLow: makeSteps([]),
      crash: makeSteps([0])
    },
    tracksOverride: {
      piano: { enabled: true, volume: 0.8, variant: 'grand', pattern: 'bounce', reverbSend: 0.3, cutoff: 6200 },
      drums: { enabled: true, volume: 0.64, variant: 'tight', reverbSend: 0.22, cutoff: 7800 },
      bass: { enabled: true, volume: 0.72, variant: 'finger', pattern: 'bounce', cutoff: 820 },
      acoustic: { enabled: true, volume: 0.72, variant: 'bright', pattern: 'strum', cutoff: 5200 },
      electric: { enabled: true, volume: 0.42, variant: 'clean', pattern: 'arp', delaySend: 0.48, reverbSend: 0.45, cutoff: 3200 },
      synth: { enabled: true, volume: 0.44, variant: 'pad', pattern: 'whole', cutoff: 1400 }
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

    // 프로 연주 코어: 64동시발음 + Graceful Voice Stealing + 실시간 건반(noteOn/noteOff) + 서스테인 페달
    this.activeVoiceCount = 0;
    this.maxPolyphony = 64;
    this.voicePool = [];
    this.liveHeldVoices = new Map();
    this.sustainPedalDown = true;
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
    const isBasic = instId === 'piano' && cfg.variant === 'basic';
    const isFelt = instId === 'piano' && cfg.variant === 'felt';
    const isSwell = instId === 'electric' && cfg.variant === 'swell';
    const cut = isBasic
      ? Math.max(6800, cfg.cutoff || 7400)
      : isFelt
      ? Math.min(2800, cfg.cutoff || 2800)
      : instId === 'bass'
      ? Math.min(920, cfg.cutoff || 760)
      : instId === 'acoustic'
      ? Math.max(4200, cfg.cutoff || 5400)
      : instId === 'electric'
      ? Math.min(3400, cfg.cutoff || 2800)
      : cfg.cutoff || 9000;
    filter.frequency.setValueAtTime(Math.max(250, cut), t);
    filter.Q.value = isBasic ? 0.72 : (cfg.resonance ?? 1.0);

    const env = ctx.createGain();
    const atk = isBasic ? 0.003 : isSwell ? Math.min(0.42, Math.max(0.18, cfg.attack ?? 0.28)) : Math.max(0.004, cfg.attack ?? 0.008);
    const rel = Math.max(0.15, Math.min(2.4, isBasic ? Math.min(1.1, cfg.release ?? 0.85) : (cfg.release ?? 1.1)));
    const boost = instId === 'piano' ? (isBasic ? 0.74 : 0.66) : instId === 'bass' ? 0.86 : instId === 'acoustic' ? 0.74 : instId === 'electric' ? 0.88 : 0.6;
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

  _stealOldestVoiceIfNeeded(now) {
    while (this.voicePool.length >= this.maxPolyphony) {
      const oldest = this.voicePool.shift();
      if (oldest && typeof oldest.quickFade === 'function') {
        oldest.quickFade(now, 0.025);
      }
    }
  }

  // 진짜 피아노 실시간 터치 엔진 (Note-On): 다중 화음 · 글리산도 · 벨로시티 밝기 · 서스테인 완벽 지원
  _normalizeInstrumentMidi(instId, midi) {
    let m = Number(midi) || 60;
    if (instId === 'bass') {
      while (m > 50) m -= 12; // 4현 일렉 베이스 실제 음역대(E1=28 ~ D3=50) 강제 유지
      while (m < 28) m += 12;
    } else if (instId === 'acoustic' || instId === 'electric') {
      while (m < 40) m += 12;
      while (m > 84) m -= 12;
    }
    return m;
  }

  noteOn(instId, midi, velocity = 0.84, bypassMute = true) {
    midi = this._normalizeInstrumentMidi(instId, midi);
    const g = this.ensureContext();
    const { ctx, channels, decodedBanks, liveMonitorBus } = g;
    const ch = channels[instId];
    if (!ch) return;

    const cfg = this.tracksConfig[instId] || {};
    const anySolo = Object.values(this.tracksConfig || {}).some((x) => x?.solo);
    const channelMuted = !cfg.enabled || (anySolo && !cfg.solo);
    const destNode = bypassMute && channelMuted && liveMonitorBus ? liveMonitorBus : ch.input;
    const now = ctx.currentTime;
    const vel = Math.max(0.18, Math.min(1.15, Number(velocity) || 0.82));
    const voiceKey = `${instId}:${midi}`;

    // 동일 건반 빠른 연타 시 클릭 없이 기존 보이스만 22ms 크로스페이드
    const existing = this.liveHeldVoices.get(voiceKey);
    if (existing) {
      existing.quickFade(now, 0.022);
      this.liveHeldVoices.delete(voiceKey);
    }

    this._stealOldestVoiceIfNeeded(now);

    const meta = INSTRUMENT_META.find((m) => m.id === instId);
    const vObj = meta?.variants?.find((v) => v.id === cfg.variant) || meta?.variants?.[0];
    const allowSample =
      !(instId === 'bass' && cfg.variant === 'sub') &&
      !(instId === 'synth' && !['strings', 'choir'].includes(cfg.variant));
    const sampleObj = allowSample && vObj?.bankKey ? this._findNearestSample(decodedBanks, vObj.bankKey, midi) : null;

    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const isBasicPiano = instId === 'piano' && cfg.variant === 'basic';
    const isFelt = instId === 'piano' && cfg.variant === 'felt';
    const isOrgan = instId === 'piano' && ['pipe_organ', 'hammond'].includes(cfg.variant);
    const isSwell = instId === 'electric' && cfg.variant === 'swell';
    const isPad = instId === 'synth';

    const baseCut = isBasicPiano
      ? Math.max(7200, cfg.cutoff || 7600)
      : isFelt
      ? Math.min(2800, cfg.cutoff || 2800)
      : cfg.cutoff || (isPad ? 1800 : 9000);
    const velCut = Math.min(15000, Math.max(360, baseCut * (0.62 + vel * 0.56)));
    filter.frequency.setValueAtTime(velCut, now);
    filter.Q.value = isBasicPiano ? 0.72 : (cfg.resonance ?? 1.0);

    const atk = isBasicPiano
      ? 0.0035
      : isPad
      ? Math.min(0.45, Math.max(0.06, cfg.attack ?? 0.28))
      : isSwell
      ? Math.min(0.32, Math.max(0.08, cfg.attack ?? 0.16))
      : Math.max(0.004, Math.min(0.08, cfg.attack ?? 0.008));

    const boost =
      instId === 'piano'
        ? (isBasicPiano ? 0.78 : isOrgan ? 0.58 : 0.7)
        : instId === 'bass'
        ? 0.88
        : instId === 'acoustic'
        ? 0.78
        : instId === 'electric'
        ? 0.84
        : 0.58;
    const peak = Math.max(0.04, boost * vel);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + atk);

    // 실제 악기 물리 거동: 피아노·기타는 누르고 있어도 자연 감쇠, 오르간·패드는 끝까지 지속
    const maxVoiceLifeSec = isOrgan || isPad ? 11.0 : 6.8;
    if (isOrgan || isPad) {
      env.gain.setTargetAtTime(peak * Math.max(0.45, cfg.sustain ?? 0.78), now + atk + 0.04, 0.22);
    } else if (instId === 'bass') {
      env.gain.exponentialRampToValueAtTime(Math.max(0.002, peak * 0.22), now + 4.2);
    } else {
      const decayTime = isBasicPiano ? 5.6 : 6.2;
      env.gain.exponentialRampToValueAtTime(Math.max(0.0012, peak * 0.12), now + decayTime);
    }

    const sources = [];
    if (sampleObj) {
      const src = ctx.createBufferSource();
      src.buffer = sampleObj.buffer;
      src.playbackRate.setValueAtTime(Math.pow(2, (midi - sampleObj.midi) / 12), now);
      if ((cfg.drive || 0) > 6) {
        const pre = ctx.createGain();
        pre.gain.value = 1 + cfg.drive / 28;
        const shaper = ctx.createWaveShaper();
        shaper.curve = makeTubeSaturationCurve(cfg.drive);
        shaper.oversample = '2x';
        src.connect(pre);
        pre.connect(shaper);
        shaper.connect(filter);
      } else {
        src.connect(filter);
      }
      sources.push(src);
    } else {
      // 샘플 로딩 전/오프라인/워십패드용 고품질 멀티하모닉 DSP (클릭·끊김 0%)
      const freq = midiToFreq(midi);
      const partials =
        instId === 'piano' && isOrgan
          ? [
              { mul: 0.5, det: 0, type: 'sine', g: 0.32 },
              { mul: 1, det: -1.5, type: 'triangle', g: 0.48 },
              { mul: 2, det: 1.5, type: 'sine', g: 0.26 },
              { mul: 3, det: 0, type: 'sine', g: 0.14 }
            ]
          : instId === 'piano'
          ? [
              { mul: 1, det: -1.4, type: 'triangle', g: 0.56 },
              { mul: 1, det: 1.4, type: 'sine', g: 0.44 },
              { mul: 2, det: 0.5, type: 'sine', g: isBasicPiano ? 0.24 : 0.16 },
              { mul: 3, det: -0.7, type: 'sine', g: isBasicPiano ? 0.1 : 0.05 },
              { mul: 4, det: 0.9, type: 'sine', g: isBasicPiano ? 0.04 : 0.02 }
            ]
          : instId === 'bass'
          ? [
              { mul: 1, det: 0, type: 'sine', g: 0.72 },
              { mul: 1, det: 1.2, type: 'triangle', g: 0.36 }
            ]
          : instId === 'synth'
          ? [
              { mul: 0.5, det: 0, type: 'sine', g: 0.36 },
              { mul: 1, det: -5.5, type: 'sawtooth', g: 0.24 },
              { mul: 1, det: 5.5, type: 'sawtooth', g: 0.24 },
              { mul: 2, det: 3.0, type: 'sine', g: cfg.variant === 'shimmer' ? 0.22 : 0.08 }
            ]
          : [
              { mul: 1, det: -1.5, type: 'triangle', g: 0.58 },
              { mul: 2, det: 1.2, type: 'sine', g: 0.24 }
            ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = p.type;
        osc.frequency.setValueAtTime(freq * p.mul, now);
        osc.detune.setValueAtTime(p.det, now);
        og.gain.value = p.g;
        osc.connect(og);
        og.connect(filter);
        sources.push(osc);
      });
    }

    if (instId === 'piano') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.42, Math.min(0.42, (midi - 60) / 36));
      filter.connect(env);
      env.connect(panner);
      panner.connect(destNode);
    } else {
      filter.connect(env);
      env.connect(destNode);
    }

    let stopped = false;
    const cleanup = () => {
      if (stopped) return;
      stopped = true;
      this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      const idx = this.voicePool.indexOf(voiceHandle);
      if (idx >= 0) this.voicePool.splice(idx, 1);
      if (this.liveHeldVoices.get(voiceKey) === voiceHandle) {
        this.liveHeldVoices.delete(voiceKey);
      }
    };

    const quickFade = (atTime, fadeSec = 0.18) => {
      if (stopped) return;
      try {
        const tRel = Math.max(ctx.currentTime, atTime);
        env.gain.cancelScheduledValues(tRel);
        env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), tRel);
        env.gain.exponentialRampToValueAtTime(0.0001, tRel + fadeSec);
        sources.forEach((s) => {
          try { s.stop(tRel + fadeSec + 0.03); } catch (_) {}
        });
      } catch (_) {}
      setTimeout(cleanup, Math.round((fadeSec + 0.06) * 1000));
    };

    const voiceHandle = {
      voiceKey,
      instId,
      midi,
      sustained: false,
      releaseSec: isBasicPiano ? 0.36 : isOrgan ? 0.14 : isPad ? 0.95 : Math.max(0.18, Math.min(2.2, cfg.release ?? 0.65)),
      quickFade
    };

    this.activeVoiceCount += 1;
    this.voicePool.push(voiceHandle);
    this.liveHeldVoices.set(voiceKey, voiceHandle);

    if (sources[0]) sources[0].onended = cleanup;
    sources.forEach((s) => {
      s.start(now);
      try { s.stop(now + maxVoiceLifeSec); } catch (_) {}
    });
  }

  // 건반에서 손 뗄 때 (Note-Off): 서스테인 페달 ON이면 여운 유지, OFF면 자연 댐퍼 감쇠
  noteOff(instId, midi) {
    if (!this.ctx) return;
    const voiceKey = `${instId}:${midi}`;
    const v = this.liveHeldVoices.get(voiceKey);
    if (!v) return;
    if (this.sustainPedalDown) {
      v.sustained = true;
      return;
    }
    this.liveHeldVoices.delete(voiceKey);
    v.quickFade(this.ctx.currentTime, Math.min(0.48, Math.max(0.15, v.releaseSec * 0.48)));
  }

  // 서스테인(댐퍼) 페달 제어 (토글 & 순간 홀드 페달 & 하드웨어 MIDI CC64 공통)
  setSustainPedal(isDown) {
    this.sustainPedalDown = Boolean(isDown);
    if (!this.sustainPedalDown && this.ctx) {
      const now = this.ctx.currentTime;
      for (const [key, v] of Array.from(this.liveHeldVoices.entries())) {
        if (v.sustained) {
          this.liveHeldVoices.delete(key);
          v.quickFade(now, 0.24);
        }
      }
    }
  }

  releaseAllLiveVoices(fadeSec = 0.14) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [key, v] of Array.from(this.liveHeldVoices.entries())) {
      this.liveHeldVoices.delete(key);
      v.quickFade(now, fadeSec);
    }
  }

  triggerInstrumentNote(instId, midi, time = null, duration = 0.85, velocity = 0.8, graphOverride = null, bypassMute = false, trackGroup = null) {
    midi = this._normalizeInstrumentMidi(instId, midi);
    // Graceful Voice Guard: 64보이스 도달 시 새 음을 버리지 않고 가장 오래된 라이브 보이스부터 양보
    if (!graphOverride && this.activeVoiceCount >= this.maxPolyphony) {
      if (this.voicePool.length > 0 && this.ctx) {
        this._stealOldestVoiceIfNeeded(this.ctx.currentTime);
      } else if (this.activeVoiceCount >= this.maxPolyphony + 12) {
        return;
      }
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

    // 워십 패드('synth') 기본 모드는 아날로그/쉬머 크로스페이드 엔진 사용; 단 'strings' · 'choir'는 실제 오케스트라/성가대 샘플 우선!
    if (instId === 'synth' && !['strings', 'choir'].includes(cfg.variant)) {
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

    if (instId === 'piano') {
      if (cfg.variant === 'pipe_organ' || cfg.variant === 'hammond') {
        this._playOrganDsp(ctx, destNode, midi, t, duration, velocity, cfg);
      } else {
        this._playPianoDsp(ctx, destNode, noiseBuffer, midi, t, duration, velocity, cfg);
      }
    } else if (instId === 'synth') {
      this._playWarmWorshipPad(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride), trackGroup);
    } else if (instId === 'bass') this._playBassDsp(ctx, destNode, midi, t, duration, velocity, cfg);
    else if (instId === 'acoustic') this._playAcousticDsp(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride));
    else if (instId === 'electric') this._playElectricDsp(ctx, destNode, midi, t, duration, velocity, cfg, Boolean(graphOverride));
  }

  triggerGuitarStrum(instId, midiList, time = null, duration = 1.4, velocity = 0.78, direction = 'down', graphOverride = null, bypassMute = false, trackGroup = null) {
    const g = graphOverride || this.ensureContext();
    const baseT = time !== null ? time : g.ctx.currentTime;
    if (!Array.isArray(midiList) || midiList.length === 0) return;
    // 베이스는 화음 스트럼(통기타화) 금지 -> 가장 낮은 근음 1음만 묵직한 모노포닉 베이스로 연주!
    if (instId === 'bass') {
      const lowest = Math.min(...midiList);
      this.triggerInstrumentNote('bass', lowest, baseT, Math.max(0.9, duration), Math.min(1.0, velocity * 1.08), g, bypassMute, trackGroup);
      return;
    }
    const ordered = direction === 'up' ? [...midiList].reverse() : [...midiList];
    const gap = instId === 'acoustic' ? 0.023 : 0.015;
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
          { type: 'sine', mul: 1, det: -3, g: 0.48 },
          { type: 'triangle', mul: 1, det: 3, g: 0.28 },
          { type: 'sine', mul: 2, det: 0, g: 0.22 }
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
    (cfg.variant === 'basic'
      ? [
          { mul: 1, det: -1.3, type: 'triangle', g: 0.56 },
          { mul: 1, det: 1.3, type: 'sine', g: 0.44 },
          { mul: 2, det: 0.4, type: 'sine', g: 0.22 },
          { mul: 3, det: -0.6, type: 'sine', g: 0.08 }
        ]
      : [{ mul: 1, det: -1.6, type: 'triangle', g: 0.6 }, { mul: 1, det: 1.6, type: 'sine', g: 0.5 }]
    ).forEach((p) => {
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

  _playOrganDsp(ctx, dest, midi, t, duration, velocity, cfg) {
    const freq = midiToFreq(midi);
    const isPipe = cfg.variant === 'pipe_organ';
    const harmonics = isPipe
      ? [
          { mul: 0.5, g: 0.32, type: 'sine' },
          { mul: 1, g: 0.44, type: 'triangle' },
          { mul: 2, g: 0.28, type: 'sine' },
          { mul: 3, g: 0.14, type: 'sine' },
          { mul: 4, g: 0.1, type: 'sine' }
        ]
      : [
          { mul: 0.5, g: 0.36, type: 'sine' },
          { mul: 1, g: 0.46, type: 'sine' },
          { mul: 1.5, g: 0.24, type: 'sine' },
          { mul: 2, g: 0.28, type: 'sine' },
          { mul: 3, g: 0.16, type: 'sine' }
        ];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(6200, cfg.cutoff || (isPipe ? 4200 : 3800));
    const gain = ctx.createGain();
    const amp = 0.24 * velocity;
    const atk = isPipe ? 0.055 : 0.012;
    const rel = isPipe ? 0.45 : 0.16;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(amp, t + atk);
    gain.gain.setValueAtTime(amp * 0.92, t + Math.max(atk + 0.05, duration));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration + rel);
    const stopAt = t + duration + rel + 0.04;
    harmonics.forEach((h) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = h.type;
      o.frequency.setValueAtTime(freq * h.mul, t);
      og.gain.value = h.g;
      o.connect(og);
      og.connect(filter);
      o.start(t);
      o.stop(stopAt);
    });
    filter.connect(gain);
    gain.connect(dest);
  }

  // 프로 찬양팀 표준 메트로놈 클릭 (리버브 완전 우회 · 제로 레이턴시)
  playMetronomeClick({ isAccent = false, isSubdivision = false, sound = 'woodblock', volume = 0.65, time = null } = {}) {
    const g = this.ensureContext();
    const { ctx, masterGain } = g;
    const t = time !== null ? Math.max(ctx.currentTime, time) : ctx.currentTime;
    const vol = Math.max(0.05, Math.min(1, volume)) * (isAccent ? 1.0 : isSubdivision ? 0.42 : 0.72);

    const out = ctx.createGain();
    out.gain.setValueAtTime(vol, t);
    out.connect(masterGain || ctx.destination);

    if (sound === 'digital') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isAccent ? 1760 : isSubdivision ? 880 : 1174.66, t);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.75, t + 0.002);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + 0.065);
      return;
    }

    if (sound === 'rimshot') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isAccent ? 980 : 690, t);
      osc.frequency.exponentialRampToValueAtTime(280, t + 0.025);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.85, t + 0.0015);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      osc.connect(env);
      env.connect(out);
      osc.start(t);
      osc.stop(t + 0.05);
      return;
    }

    // Default: 찬양팀 인이어 표준 우드블록 (Warm Resonant Woodblock)
    const baseFreq = isAccent ? 1280 : isSubdivision ? 760 : 940;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    o1.type = 'sine';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(baseFreq, t);
    o2.frequency.setValueAtTime(baseFreq * 1.48, t);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(baseFreq * 1.1, t);
    bp.Q.value = 3.2;
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.95, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    o1.connect(bp);
    o2.connect(bp);
    bp.connect(env);
    env.connect(out);
    o1.start(t);
    o2.start(t);
    o1.stop(t + 0.06);
    o2.stop(t + 0.06);
  }

  // 튜닝 · 보컬/악기 음 잡기용 정밀 기준음 재생 (Hz 직접 지정)
  playReferenceTone(freqHz = 440, duration = 1.6, toneType = 'pure') {
    const g = this.ensureContext();
    const { ctx, masterGain } = g;
    const t = ctx.currentTime;
    const f = Math.max(30, Math.min(4000, Number(freqHz) || 440));
    const dur = Math.max(0.25, Math.min(5, duration));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = toneType === 'pure' ? 2400 : 4200;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.32, t + 0.02);
    env.gain.setValueAtTime(0.28, t + Math.max(0.05, dur - 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const o1 = ctx.createOscillator();
    o1.type = toneType === 'pure' ? 'sine' : 'triangle';
    o1.frequency.setValueAtTime(f, t);
    o1.connect(filter);

    if (toneType !== 'pure') {
      const o2 = ctx.createOscillator();
      const o2g = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(f * 2, t);
      o2g.gain.value = 0.22;
      o2.connect(o2g);
      o2g.connect(filter);
      o2.start(t);
      o2.stop(t + dur + 0.05);
    }

    filter.connect(env);
    env.connect(masterGain || ctx.destination);
    o1.start(t);
    o1.stop(t + dur + 0.05);
  }

  // 라이브 드럼 필인 (FILL-IN) -> 크래시 심벌 진입
  triggerDrumFill(bpm = 72) {
    const g = this.ensureContext();
    const t0 = g.ctx.currentTime + 0.015;
    const step = 60 / Math.max(48, bpm) / 4; // 16분음표
    const seq = [
      { id: 'snare', at: 0, vel: 0.55 },
      { id: 'snare', at: 1, vel: 0.72 },
      { id: 'tomHigh', at: 2, vel: 0.76 },
      { id: 'tomHigh', at: 3, vel: 0.8 },
      { id: 'tomLow', at: 4, vel: 0.86 },
      { id: 'tomLow', at: 5, vel: 0.92 },
      { id: 'kick', at: 6, vel: 0.95 },
      { id: 'crash', at: 6, vel: 0.85 }
    ];
    seq.forEach((h) => this.triggerDrum(h.id, t0 + h.at * step, h.vel, null, true));
  }

  // 스마트 어레인저: 건반 1개(또는 코드) 누르면 선택된 밴드 조합 전체가 조화롭게 자동 합주!
  triggerSmartArrangerChord({ degree, keyOffset = 0, bpm = 72, tracksConfig, withDrumAccent = false }) {
    const g = this.ensureContext();
    const t0 = g.ctx.currentTime + 0.008;
    const stepDur = 60 / Math.max(48, bpm) / 4;
    this.chokeChordPadVoices(0.16);
    const { bassMidi, notes, lhNotes, pedalNotes } = getChordMidiNotes(degree, keyOffset, 4);

    if (tracksConfig.piano?.enabled) {
      this.triggerInstrumentNote('piano', lhNotes[0], t0, stepDur * 10, 0.76, null, false, 'chordPad');
      notes.forEach((m, i) =>
        this.triggerInstrumentNote('piano', m, t0 + 0.012 + i * 0.018, stepDur * 10, 0.72 - i * 0.03, null, false, 'chordPad')
      );
    }
    if (tracksConfig.bass?.enabled) {
      this.triggerInstrumentNote('bass', bassMidi, t0, stepDur * 10, 0.84, null, false, 'chordPad');
    }
    if (tracksConfig.acoustic?.enabled) {
      this.triggerGuitarStrum('acoustic', [bassMidi + 12, ...notes.slice(0, 3)], t0 + 0.01, stepDur * 9, 0.74, 'down', null, false, 'chordPad');
    }
    if (tracksConfig.electric?.enabled) {
      this.triggerInstrumentNote('electric', pedalNotes[0], t0 + 0.02, stepDur * 11, 0.64, null, false, 'chordPad');
      this.triggerInstrumentNote('electric', pedalNotes[1], t0 + 0.06, stepDur * 11, 0.56, null, false, 'chordPad');
    }
    if (tracksConfig.synth?.enabled) {
      [bassMidi + 12, notes[0], notes[2]].forEach((m) =>
        this.triggerInstrumentNote('synth', m, t0, stepDur * 12, 0.68, null, false, 'chordPad')
      );
    }
    if (withDrumAccent && tracksConfig.drums?.enabled) {
      this.triggerDrum('kick', t0, 0.85, null, false);
      this.triggerDrum('hihatClosed', t0 + stepDur * 2, 0.42, null, false);
      this.triggerDrum('snare', t0 + stepDur * 4, 0.74, null, false);
    }
  }

  // MultiTracks Playback 스타일 인이어 음성 가이드 큐 ("코러스, 둘, 셋, 넷")
  speakGuideCue(text) {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'ko-KR';
      u.rate = 1.18;
      u.pitch = 1.02;
      u.volume = 0.9;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // =====================================================================
  // 16스텝 정통 모던 워십 어레인지먼트 스케줄러 (4마디 호흡 · 휴머니제이션 · 보이스리딩)
  // - 뽕짝 1-5 베이스 / 디스코 오픈하이햇 / 기계적 업다운 아르페지오 완전 배제!
  // =====================================================================
  scheduleStep({ stepInBar, barIdx = 0, totalBars = 4, degree, keyOffset, bpm, drumGrid, tracksConfig, time, graphOverride = null }) {
    const stepDur = 60 / Math.max(40, bpm) / 4;
    const { bassMidi, notes, lhNotes, pedalNotes } = getChordMidiNotes(degree, keyOffset, 4);
    const safeBar = ((barIdx % Math.max(1, totalBars)) + Math.max(1, totalBars)) % Math.max(1, totalBars);
    const isLastBar = safeBar === Math.max(1, totalBars) - 1;

    // 인간적인 미세 타이밍 (기계적 정박 경직감 해소)
    const jitter = (seed) => (((Math.sin((stepInBar + 1) * 12.9898 + (safeBar + 1) * 78.233 + seed * 37.7) * 43758.5453) % 1 + 1) % 1 - 0.5) * 0.011;

    // [1] DRUMS — 공간감 · 다이나믹 강약 · 4마디 호흡(크래시는 1마디 첫 박만, 4마디 끝 소프트 탐 필)
    if (tracksConfig.drums?.enabled) {
      DRUM_LANES.forEach((lane) => {
        const isOn = Boolean(drumGrid?.[lane.id]?.[stepInBar]);
        // 크래시 심벌은 매 마디가 아니라 4마디 프레이즈의 첫 마디(bar 0)에만 자연스럽게 타격!
        if (lane.id === 'crash' && isOn && safeBar !== 0) return;

        if (isOn) {
          let vel = 0.72;
          if (lane.id === 'kick') {
            vel = stepInBar === 0 ? 0.9 : stepInBar === 8 ? 0.8 : 0.68;
          } else if (lane.id === 'snare') {
            vel = stepInBar === 4 || stepInBar === 8 || stepInBar === 12 ? 0.8 : 0.45;
          } else if (lane.id === 'hihatClosed') {
            // 부드러운 워십 8비트 고스트 다이나믹 (절대 시끄러운 메탈릭 해머링 X)
            vel = stepInBar % 4 === 0 ? 0.42 : 0.24;
          } else if (lane.id === 'tomLow') {
            // Elevation/Hillsong 플로어탐 드라이브 파형 (강-약-중-약 호흡)
            vel = stepInBar === 0 ? 0.82 : stepInBar % 4 === 0 ? 0.64 : 0.42;
          } else if (lane.id === 'crash') {
            vel = 0.58;
          }
          this.triggerDrum(lane.id, lane.id === 'kick' || lane.id === 'snare' ? time : time + Math.max(0, jitter(1)), vel, graphOverride);
        }
      });

      // 4마디 마지막 끝(step 14, 15)에 자연스러운 소프트 탐 빌드업 필
      if (isLastBar && (stepInBar === 14 || stepInBar === 15) && (drumGrid?.kick?.[0] || drumGrid?.snare?.[4] || drumGrid?.snare?.[8])) {
        const fillLane = stepInBar === 14 ? 'tomHigh' : 'tomLow';
        if (!drumGrid?.[fillLane]?.[stepInBar]) {
          this.triggerDrum(fillLane, time + 0.004, stepInBar === 14 ? 0.46 : 0.56, graphOverride);
        }
      }
    }

    // [2] PIANO — 실제 교회 반주자 스타일 (왼손 1-5 오픈 페달 + 오른손 클로즈 보이스리딩 & 부드러운 롤링)
    if (tracksConfig.piano?.enabled) {
      const pat = tracksConfig.piano.pattern || 'arp';
      if (pat === 'whole') {
        if (stepInBar === 0) {
          // 왼손 1-5 + 오른손 부드러운 롤링 코드
          this.triggerInstrumentNote('piano', lhNotes[0], time, stepDur * 15, 0.72, graphOverride);
          notes.forEach((m, i) =>
            this.triggerInstrumentNote('piano', m, time + 0.018 + i * 0.022, stepDur * 14.5, 0.62 - i * 0.03, graphOverride)
          );
        } else if (stepInBar === 8) {
          // 3박째 은은한 탑노트 호흡
          this.triggerInstrumentNote('piano', notes[2], time + 0.008, stepDur * 7, 0.4, graphOverride);
        }
      } else if (pat === 'pulse') {
        // 모던 워십 4비트 펄스 (왼손 지속 페달 + 오른손 여린 강약 호흡)
        if (stepInBar === 0) {
          lhNotes.forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.014, stepDur * 15, 0.7, graphOverride));
        }
        if (stepInBar % 4 === 0) {
          const beatVel = stepInBar === 0 ? 0.68 : stepInBar === 8 ? 0.56 : 0.45;
          const chordSlice = stepInBar === 0 ? notes : notes.slice(1);
          chordSlice.forEach((m, i) =>
            this.triggerInstrumentNote('piano', m, time + Math.max(0, jitter(2 + i)) + i * 0.012, stepDur * 4.2, beatVel, graphOverride)
          );
        } else if (stepInBar === 14) {
          // 다음 마디로 자연스럽게 이어주는 여린 픽업 노트
          this.triggerInstrumentNote('piano', notes[notes.length - 1], time + 0.006, stepDur * 2.5, 0.36, graphOverride);
        }
      } else if (pat === 'arp') {
        // 마커스 · 어노인팅 · Bethel 스타일 서정적 발라드 아르페지오 (서스테인 페달 밟은 듯 길게 울림!)
        if (stepInBar === 0) {
          this.triggerInstrumentNote('piano', lhNotes[0], time, stepDur * 15.2, 0.74, graphOverride);
          this.triggerInstrumentNote('piano', notes[0], time + 0.014, stepDur * 10, 0.56, graphOverride);
        } else if (stepInBar === 2) {
          this.triggerInstrumentNote('piano', lhNotes[1], time + 0.005, stepDur * 12, 0.52, graphOverride);
        } else if (stepInBar === 4) {
          this.triggerInstrumentNote('piano', notes[2], time + 0.006, stepDur * 8.5, 0.58, graphOverride);
        } else if (stepInBar === 6) {
          this.triggerInstrumentNote('piano', notes[1], time + 0.005, stepDur * 6.5, 0.44, graphOverride);
        } else if (stepInBar === 8) {
          this.triggerInstrumentNote('piano', notes[3], time + 0.008, stepDur * 7.5, 0.62, graphOverride);
          this.triggerInstrumentNote('piano', notes[0], time + 0.016, stepDur * 7.0, 0.42, graphOverride);
        } else if (stepInBar === 10) {
          this.triggerInstrumentNote('piano', notes[2], time + 0.005, stepDur * 5.5, 0.44, graphOverride);
        } else if (stepInBar === 12) {
          this.triggerInstrumentNote('piano', notes[1], time + 0.006, stepDur * 4.5, 0.48, graphOverride);
        } else if (stepInBar === 14) {
          this.triggerInstrumentNote('piano', notes[2], time + 0.007, stepDur * 3.2, 0.38, graphOverride);
        }
      } else if (pat === 'bounce') {
        // 밝은 어쿠스틱 모던 CCM 컴핑 (16비트 싱코페이션 · 뽕짝 정박 배제)
        if (stepInBar === 0) {
          this.triggerInstrumentNote('piano', lhNotes[0], time, stepDur * 10, 0.72, graphOverride);
          notes.forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.015, stepDur * 5.5, 0.64, graphOverride));
        } else if (stepInBar === 6) {
          notes.slice(1).forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.01, stepDur * 3.8, 0.52, graphOverride));
        } else if (stepInBar === 10) {
          this.triggerInstrumentNote('piano', lhNotes[0], time, stepDur * 5.5, 0.62, graphOverride);
          notes.slice(0, 3).forEach((m, i) => this.triggerInstrumentNote('piano', m, time + i * 0.012, stepDur * 4.2, 0.56, graphOverride));
        } else if (stepInBar === 14) {
          this.triggerInstrumentNote('piano', notes[2], time + 0.006, stepDur * 2.4, 0.42, graphOverride);
        }
      }
    }

    // [3] BASS — 깊고 묵직한 근음(Root) 중심 워십 베이스 (뽕짝 1-5 점프 & 디스코 옥타브 0%!)
    if (tracksConfig.bass?.enabled) {
      const pat = tracksConfig.bass.pattern || 'whole';
      if (pat === 'whole') {
        if (stepInBar === 0) {
          this.triggerInstrumentNote('bass', bassMidi, time, stepDur * 15.2, 0.84, graphOverride);
        }
      } else if (pat === 'pulse') {
        // Hillsong / Elevation 8비트 근음 드라이브 (흔들림 없는 루트 앵커!)
        if (stepInBar % 2 === 0) {
          const vel = stepInBar === 0 ? 0.86 : stepInBar === 8 ? 0.78 : stepInBar % 4 === 0 ? 0.66 : 0.52;
          this.triggerInstrumentNote('bass', bassMidi, time, stepDur * 1.9, vel, graphOverride);
        }
      } else if (pat === 'bounce') {
        // 담백한 어쿠스틱 팝 워십 베이스 (근음 싱코페이션)
        if (stepInBar === 0 || stepInBar === 10) {
          this.triggerInstrumentNote('bass', bassMidi, time, stepDur * (stepInBar === 0 ? 9.2 : 5.2), stepInBar === 0 ? 0.84 : 0.7, graphOverride);
        }
      }
    }

    // [4] ACOUSTIC GUITAR — Taylor/Martin 스타일 따뜻한 오픈 코드 스트럼 & 핑거피킹
    if (tracksConfig.acoustic?.enabled) {
      const pat = tracksConfig.acoustic.pattern || 'strum';
      const gNotes = [bassMidi + 12, notes[0], notes[2], notes[3]];
      if (pat === 'strum') {
        if (stepInBar === 0) {
          this.triggerGuitarStrum('acoustic', gNotes, time, stepDur * 6.0, 0.72, 'down', graphOverride);
        } else if (stepInBar === 6) {
          this.triggerGuitarStrum('acoustic', gNotes.slice(1), time + 0.004, stepDur * 3.8, 0.46, 'down', graphOverride);
        } else if (stepInBar === 10) {
          this.triggerGuitarStrum('acoustic', gNotes.slice(1), time + 0.005, stepDur * 2.6, 0.38, 'up', graphOverride);
        } else if (stepInBar === 12) {
          this.triggerGuitarStrum('acoustic', gNotes, time, stepDur * 3.8, 0.54, 'down', graphOverride);
        } else if (stepInBar === 14) {
          this.triggerGuitarStrum('acoustic', gNotes.slice(2), time + 0.005, stepDur * 2.0, 0.34, 'up', graphOverride);
        }
      } else if (pat === 'arp') {
        // 따뜻한 나일론/어쿠스틱 핑거피킹
        const pickMap = { 0: 0, 2: 1, 4: 2, 6: 3, 8: 2, 10: 1, 12: 2, 14: 3 };
        if (stepInBar in pickMap) {
          const nIdx = pickMap[stepInBar];
          this.triggerInstrumentNote('acoustic', gNotes[nIdx], time + Math.max(0, jitter(5)), stepDur * 4.5, stepInBar === 0 ? 0.64 : 0.48, graphOverride);
        }
      }
    }

    // [5] ELECTRIC GUITAR — Bethel 볼륨 페달 스웰 & Hillsong 점8분 페달톤 앰비언트 리프
    if (tracksConfig.electric?.enabled) {
      const pat = tracksConfig.electric.pattern || 'swell';
      if (pat === 'swell') {
        if (stepInBar === 0) {
          // 5도 + 옥타브 하이 쉬머 스웰 (볼륨 페달로 스르륵 올라오는 워십 일렉!)
          this.triggerInstrumentNote('electric', pedalNotes[0], time, stepDur * 13.5, 0.64, graphOverride);
          this.triggerInstrumentNote('electric', pedalNotes[1], time + 0.04, stepDur * 13.5, 0.56, graphOverride);
        } else if (stepInBar === 8 && safeBar % 2 === 1) {
          this.triggerInstrumentNote('electric', pedalNotes[2], time, stepDur * 7.5, 0.52, graphOverride);
        }
      } else if (pat === 'arp') {
        // 힐송 / U2 스타일 하이 레지스터 점8분 딜레이 모티브 (단 4음만 쳐서 딜레이가 공간을 채우게 함!)
        const motif = [pedalNotes[1], pedalNotes[0], pedalNotes[2], pedalNotes[0]];
        const hitIdx = [0, 3, 6, 10].indexOf(stepInBar);
        if (hitIdx >= 0) {
          this.triggerInstrumentNote(
            'electric',
            motif[hitIdx],
            time + Math.max(0, jitter(6)),
            stepDur * 2.8,
            hitIdx === 0 ? 0.64 : 0.52,
            graphOverride
          );
        }
      }
    }

    // [6] SYNTH PAD — Sunday Keys 스타일 크로스페이드 웜 패드 & 은은한 벨 아르프
    if (tracksConfig.synth?.enabled) {
      const pat = tracksConfig.synth.pattern || 'whole';
      if (pat === 'whole' && stepInBar === 0) {
        if (!graphOverride) this._fadeOutActivePadVoices(this.ctx, time);
        // 1도+5도+옥타브 오픈 워십 패드 (절대 탁하지 않음!)
        [bassMidi + 12, notes[0], notes[2]].forEach((m) =>
          this.triggerInstrumentNote('synth', m, time, stepDur * 15.0, 0.68, graphOverride, false, 'seqPad')
        );
      } else if (pat === 'arp' && (stepInBar === 0 || stepInBar === 6 || stepInBar === 12)) {
        const m = pedalNotes[([0, 6, 12].indexOf(stepInBar)) % pedalNotes.length];
        this.triggerInstrumentNote('synth', m, time, stepDur * 4.5, 0.52, graphOverride);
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
    const tailSec = 3.0;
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
      const barIdx = Math.floor(s / 16) % Math.max(1, progression.length);
      const stepInBar = s % 16;
      this.scheduleStep({
        stepInBar,
        barIdx,
        totalBars: progression.length,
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
