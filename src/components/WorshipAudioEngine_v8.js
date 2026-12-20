// src/components/WorshipAudioEngine.js
// 해성 워십 프로 오디오 엔진 v8.0
// - 6트랙 멀티 악기 물리/신스 엔진: Piano(보이싱·아르페지오), Acoustic Drums, Electric Bass(슬래시 코드 지원), Acoustic Guitar(스트럼), Electric Guitar(앰비언트 딜레이), Warm Worship Pad
// - 코드 이론 파서 (C~B, m, 7, maj7, sus4, add9, dim, aug, 슬래시 베이스 D/F#, 이조 Transpose ±12)
// - 로컬 음원(MP3/WAV/M4A) 실시간 DSP 데크: 3밴드 EQ · 피치/속도 · 보컬 제거(Mid-Side) · 오토 더킹 · FFT 실시간 애널라이저
// - 오프라인 음원 자동 BPM & Key(크로마그램 12음계) 분석기 + 코드 진행 WAV 고음질 렌더링 내보내기

export const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOTE_TO_SEMI = {
  C: 0, 'B#': 0,
  'C#': 1, Db: 1,
  D: 2,
  'D#': 3, Eb: 3,
  E: 4, Fb: 4,
  F: 5, 'E#': 5,
  'F#': 6, Gb: 6,
  G: 7,
  'G#': 8, Ab: 8,
  A: 9,
  'A#': 10, Bb: 10,
  B: 11, Cb: 11
};

export const RHYTHM_STYLES = [
  { id: 'worship_ballad', label: '워십 발라드 (4/4)', defaultBpm: 72, desc: '서정적 피아노 아르페지오 + 따뜻한 패드 + 부드러운 킥' },
  { id: 'hillsong_8beat', label: '모던 워십 8비트', defaultBpm: 84, desc: '힘 있는 8비트 어쿠스틱 스트럼 + 드라이빙 베이스·드럼' },
  { id: 'praise_16beat', label: '찬양 경배 16비트', defaultBpm: 112, desc: '경쾌한 16비트 리듬 + 일렉 리프 + 싱코페이션 드럼' },
  { id: 'kinder_bounce', label: '유치부 율동 팝', defaultBpm: 120, desc: '밝고 통통 튀는 피아노·퍼커션 율동 리듬 (유치부 최적화)' },
  { id: 'acoustic_folk', label: '어쿠스틱 통기타', defaultBpm: 92, desc: '따뜻한 통기타 스트럼 중심의 소그룹·목장 반주' },
  { id: 'ambient_prayer', label: '기도회 앰비언트 패드', defaultBpm: 64, desc: '드럼 없이 잔잔한 패드 + 리버브 피아노 선율 (통성·묵상기도)' }
];

export const TRACK_DEFS = [
  { id: 'piano', label: 'PIANO', kor: '그랜드 피아노', color: '#F59E0B', defaultVol: 0.84, defaultPan: -0.15 },
  { id: 'drums', label: 'DRUMS', kor: '어쿠스틱 드럼', color: '#EF4444', defaultVol: 0.78, defaultPan: 0 },
  { id: 'bass', label: 'BASS', kor: '일렉 베이스', color: '#3B82F6', defaultVol: 0.82, defaultPan: 0 },
  { id: 'acoustic', label: 'ACOUSTIC', kor: '어쿠스틱 기타', color: '#10B981', defaultVol: 0.68, defaultPan: 0.28 },
  { id: 'electric', label: 'ELECTRIC', kor: '일렉 앰비언트', color: '#8B5CF6', defaultVol: 0.56, defaultPan: -0.32 },
  { id: 'synth', label: 'SYNTH PAD', kor: '워십 패드', color: '#EC4899', defaultVol: 0.62, defaultPan: 0 }
];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 코드 문자열 파싱 (예: "D/F#", "Em7", "Gsus4", "Cmaj9", "Bm7b5")
export function parseChordSymbol(rawSymbol, transposeSemitones = 0) {
  const clean = String(rawSymbol || '').trim().replace(/\s+/g, '');
  const m = clean.match(/^([A-G][#b]?)(maj9|maj7|m9|m7b5|m7|m6|m|dim7|dim|aug|sus4|sus2|add9|7sus4|7|6|9|5)?(?:\/([A-G][#b]?))?$/i);
  if (!m) return null;

  const rootRaw = m[1][0].toUpperCase() + (m[1][1] || '');
  const quality = (m[2] || '').toLowerCase();
  const bassRaw = m[3] ? m[3][0].toUpperCase() + (m[3][1] || '') : null;

  const baseRootSemi = NOTE_TO_SEMI[rootRaw];
  if (baseRootSemi === undefined) return null;

  const shift = ((Number(transposeSemitones) || 0) % 12 + 12) % 12;
  const rootSemi = (baseRootSemi + shift) % 12;
  const bassSemi = bassRaw && NOTE_TO_SEMI[bassRaw] !== undefined
    ? (NOTE_TO_SEMI[bassRaw] + shift) % 12
    : rootSemi;

  let intervals = [0, 4, 7];
  if (quality === 'm') intervals = [0, 3, 7];
  else if (quality === '7') intervals = [0, 4, 7, 10];
  else if (quality === 'm7') intervals = [0, 3, 7, 10];
  else if (quality === 'maj7') intervals = [0, 4, 7, 11];
  else if (quality === 'maj9') intervals = [0, 4, 7, 11, 14];
  else if (quality === 'm9') intervals = [0, 3, 7, 10, 14];
  else if (quality === 'add9' || quality === '9') intervals = [0, 4, 7, 14];
  else if (quality === 'sus4') intervals = [0, 5, 7];
  else if (quality === '7sus4') intervals = [0, 5, 7, 10];
  else if (quality === 'sus2') intervals = [0, 2, 7];
  else if (quality === 'dim' || quality === 'dim7') intervals = [0, 3, 6, 9];
  else if (quality === 'm7b5') intervals = [0, 3, 6, 10];
  else if (quality === 'aug') intervals = [0, 4, 8];
  else if (quality === '6') intervals = [0, 4, 7, 9];
  else if (quality === 'm6') intervals = [0, 3, 7, 9];
  else if (quality === '5') intervals = [0, 7, 12];

  const displayName = `${NOTE_NAMES[rootSemi]}${m[2] || ''}${bassRaw ? `/${NOTE_NAMES[bassSemi]}` : ''}`;

  // 피아노 보이싱 (C4=60 중심으로 부드럽게 배치)
  const rootMidi = 60 + rootSemi - (rootSemi > 7 ? 12 : 0);
  const pianoNotes = intervals.map((iv) => rootMidi + iv);
  const bassMidi = 36 + bassSemi + (bassSemi < 4 ? 12 : 0); // E2(40) ~ Eb3(51) 따뜻한 베이스 영역

  return {
    symbol: displayName,
    rootSemi,
    bassSemi,
    quality,
    intervals,
    pianoNotes,
    bassMidi,
    guitarNotes: [bassMidi + 12, ...pianoNotes.map((n) => n - 5)]
  };
}

export function transposeChordText(rawSymbol, semitones = 0) {
  const parsed = parseChordSymbol(rawSymbol, semitones);
  return parsed ? parsed.symbol : rawSymbol;
}

// 텍스트 코드표 / 가사 코드 시트 초고속 파서
// 지원 형식:
// 1) "[G] 여호와께 [D/F#] 감사하라 [Em7] 그는 선하시며 [C] 그 인자하심이"
// 2) "| G | D/F# | Em7 | C |"
// 3) "G  D/F#  Em7  C" (윗줄 코드 + 아랫줄 가사)
export function parseChordSheetText(rawText) {
  const lines = String(rawText || '').replace(/\r/g, '').split('\n');
  const bars = [];
  const chordRegex = /\b([A-G][#b]?(?:maj9|maj7|m9|m7b5|m7|m6|m|dim7|dim|aug|sus4|sus2|add9|7sus4|7|6|9|5)?(?:\/[A-G][#b]?)?)\b/g;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) { i += 1; continue; }

    // 형식 1: [G] 가사 [D/F#] 가사
    if (line.includes('[') && line.includes(']')) {
      const segs = line.split(/(\[[^\]]+\])/).filter(Boolean);
      let pendingChord = null;
      segs.forEach((seg) => {
        if (seg.startsWith('[') && seg.endsWith(']')) {
          const inner = seg.slice(1, -1).trim();
          if (parseChordSymbol(inner)) {
            if (pendingChord) bars.push({ chord: pendingChord, beats: 4, lyric: '' });
            pendingChord = inner;
          }
        } else if (pendingChord) {
          bars.push({ chord: pendingChord, beats: 4, lyric: seg.trim() });
          pendingChord = null;
        }
      });
      if (pendingChord) bars.push({ chord: pendingChord, beats: 4, lyric: '' });
      i += 1;
      continue;
    }

    // 형식 2 & 3: 코드 전용 줄 판별
    const stripped = line.replace(/[|:,·\-–—]/g, ' ').trim();
    const tokens = stripped.split(/\s+/).filter(Boolean);
    const validChords = tokens.filter((tk) => Boolean(parseChordSymbol(tk)));
    if (tokens.length > 0 && validChords.length / tokens.length >= 0.72) {
      // 다음 줄이 가사 줄인지 확인
      const nextLine = (lines[i + 1] || '').trim();
      const nextTokens = nextLine.replace(/[|:,]/g, ' ').split(/\s+/).filter(Boolean);
      const nextValid = nextTokens.filter((tk) => Boolean(parseChordSymbol(tk)));
      const hasLyricNext = nextLine.length > 0 && (nextTokens.length === 0 || nextValid.length / nextTokens.length < 0.5);

      const lyricWords = hasLyricNext ? nextLine.split(/\s+/) : [];
      const chunkSz = validChords.length > 0 ? Math.ceil(lyricWords.length / validChords.length) : 0;

      validChords.forEach((ch, idx) => {
        const lyr = hasLyricNext
          ? lyricWords.slice(idx * chunkSz, (idx + 1) * chunkSz).join(' ')
          : '';
        bars.push({ chord: ch, beats: 4, lyric: lyr });
      });
      i += hasLyricNext ? 2 : 1;
      continue;
    }

    // 일반 줄 안에 코드가 섞인 경우
    const found = [...line.matchAll(chordRegex)].map((m) => m[1]).filter((c) => Boolean(parseChordSymbol(c)));
    if (found.length > 0) {
      found.forEach((ch) => bars.push({ chord: ch, beats: 4, lyric: '' }));
    }
    i += 1;
  }

  return bars.map((b, idx) => ({
    id: `bar_${idx}_${Date.now()}`,
    chord: b.chord,
    beats: b.beats || 4,
    lyric: b.lyric || ''
  }));
}

// =====================================================================
// 음원 파일 자동 BPM & Key(12음계 크로마그램) 오프라인 분석기
// =====================================================================
export async function analyzeAudioBufferBpmAndKey(audioBuffer) {
  const sr = audioBuffer.sampleRate;
  const ch0 = audioBuffer.getChannelData(0);
  const maxSamples = Math.min(ch0.length, sr * 45); // 최대 45초 구간 고속 분석

  // 1) 에너지 엔벨로프(Onset Envelope) 기반 자기상관 BPM 추정
  const hop = Math.max(256, Math.floor(sr / 100)); // ~10ms 프레임 (100Hz)
  const frameCount = Math.floor(maxSamples / hop);
  const energy = new Float32Array(frameCount);
  for (let f = 0; f < frameCount; f++) {
    let sum = 0;
    const base = f * hop;
    for (let k = 0; k < hop; k += 4) {
      const v = ch0[base + k] || 0;
      sum += v * v;
    }
    energy[f] = Math.sqrt(sum / (hop / 4));
  }
  const flux = new Float32Array(frameCount);
  for (let f = 1; f < frameCount; f++) {
    flux[f] = Math.max(0, energy[f] - energy[f - 1]);
  }

  // BPM 범위 60 ~ 155 탐색
  let bestBpm = 80;
  let bestScore = -1;
  const fps = sr / hop;
  for (let bpm = 60; bpm <= 155; bpm++) {
    const lag = Math.round((60 / bpm) * fps);
    if (lag <= 1 || lag >= frameCount - 2) continue;
    let score = 0;
    const limit = frameCount - lag;
    for (let f = 0; f < limit; f++) {
      score += flux[f] * flux[f + lag];
    }
    score /= Math.max(1, limit);
    // 워십 표준 영역(68~132) 미세 가중치
    const weight = bpm >= 68 && bpm <= 132 ? 1.12 : 1.0;
    if (score * weight > bestScore) {
      bestScore = score * weight;
      bestBpm = bpm;
    }
  }

  // 2) Goertzel 12음계 크로마그램 기반 Key(조성) 추정
  const chroma = new Float32Array(12);
  const segLen = 4096;
  const segCount = Math.min(18, Math.floor(maxSamples / segLen));
  const targetMidis = [];
  for (let m = 48; m <= 79; m++) targetMidis.push(m); // C3 ~ G5

  for (let s = 0; s < segCount; s++) {
    const start = Math.floor((s + 0.5) * (maxSamples / Math.max(1, segCount))) - Math.floor(segLen / 2);
    if (start < 0 || start + segLen >= ch0.length) continue;
    for (const midi of targetMidis) {
      const freq = midiToFreq(midi);
      const omega = (2 * Math.PI * freq) / sr;
      const coeff = 2 * Math.cos(omega);
      let q0 = 0, q1 = 0, q2 = 0;
      for (let k = 0; k < segLen; k += 2) {
        q0 = coeff * q1 - q2 + ch0[start + k];
        q2 = q1;
        q1 = q0;
      }
      const mag = q1 * q1 + q2 * q2 - q1 * q2 * coeff;
      chroma[midi % 12] += Math.sqrt(Math.max(0, mag));
    }
  }

  // Krumhansl-Schmuckler 메이저 키 프로필 상관계수 매칭
  const majorProfile = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  let bestKeyIdx = 7; // default G
  let bestKeyScore = -Infinity;
  for (let k = 0; k < 12; k++) {
    let sc = 0;
    for (let i = 0; i < 12; i++) sc += chroma[(k + i) % 12] * majorProfile[i];
    if (sc > bestKeyScore) {
      bestKeyScore = sc;
      bestKeyIdx = k;
    }
  }

  return {
    bpm: bestBpm,
    key: NOTE_NAMES[bestKeyIdx],
    duration: audioBuffer.duration
  };
}

// =====================================================================
// 메인 멀티트랙 워십 오디오 + 로컬 음원 DSP 엔진 클래스
// =====================================================================
class WorshipAudioEngineV8 {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.analyser = null;
    this.freqData = new Uint8Array(64);

    // 6대 밴드 트랙 게인 & 패닝
    this.tracks = {};
    this.trackState = {};
    TRACK_DEFS.forEach((tr) => {
      this.trackState[tr.id] = {
        volume: tr.defaultVol,
        pan: tr.defaultPan,
        mute: false,
        solo: false
      };
    });

    // 무한 서스테인 패드 오실레이터 풀
    this.padVoices = [];
    this.padActive = false;

    // 로컬 음원(MP3/WAV) DSP 데크
    this.deckBuffer = null;
    this.deckSource = null;
    this.deckGain = null;
    this.deckEqLow = null;
    this.deckEqMid = null;
    this.deckEqHigh = null;
    this.deckVocalSplit = null;
    this.deckPlaying = false;
    this.deckOffset = 0;
    this.deckStartTime = 0;
    this.deckRate = 1.0;
    this.deckPitchSemi = 0;
    this.deckVolume = 0.85;
    this.deckVocalCut = false;
    this.deckDucked = false;
    this.deckLoopA = null;
    this.deckLoopB = null;
    this.deckLoopOn = false;

    // 시퀀서 상태
    this.isPlaying = false;
    this.bpm = 72;
    this.clickOn = false;
    this.rhythmStyle = 'worship_ballad';
    this.transpose = 0;
    this.chordBars = [
      { id: 'init_1', chord: 'G', beats: 4, lyric: '여호와께 감사하라' },
      { id: 'init_2', chord: 'D/F#', beats: 4, lyric: '그는 선하시며' },
      { id: 'init_3', chord: 'Em7', beats: 4, lyric: '그 인자하심이' },
      { id: 'init_4', chord: 'Cadd9', beats: 4, lyric: '영원함이로다' }
    ];
    this.currentBarIdx = 0;
    this.currentStep16 = 0; // 0..15 (16분음표 스텝)
    this.nextNoteTime = 0;
    this.schedulerTimer = null;
    this.onStepCallback = null;
    this.lastKickEnergy = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      // 마스터 체인: Compressor -> MasterGain -> Analyser -> Destination
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      // 콘볼루션 리버브 (성전 공간감 알고리즘 임펄스 응답 생성)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createHallImpulse(2.4, 2.6);
      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.28;

      // 워십 앰비언트 스테레오 딜레이
      this.delayNode = this.ctx.createDelay(1.5);
      this.delayNode.delayTime.value = 0.42;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.34;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2600;
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.reverbNode);

      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // 6개 트랙 채널 스트립 생성
      TRACK_DEFS.forEach((tr) => {
        const gain = this.ctx.createGain();
        const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
        gain.gain.value = this.trackState[tr.id].volume;
        if (panner) {
          panner.pan.value = this.trackState[tr.id].pan;
          gain.connect(panner);
          panner.connect(this.compressor);
          if (tr.id !== 'drums' && tr.id !== 'bass') {
            panner.connect(this.reverbNode);
          }
        } else {
          gain.connect(this.compressor);
        }
        this.tracks[tr.id] = { gain, panner };
      });

      // 음원 데크 3밴드 EQ 체인 생성
      this.deckEqLow = this.ctx.createBiquadFilter();
      this.deckEqLow.type = 'lowshelf';
      this.deckEqLow.frequency.value = 180;

      this.deckEqMid = this.ctx.createBiquadFilter();
      this.deckEqMid.type = 'peaking';
      this.deckEqMid.frequency.value = 1200;
      this.deckEqMid.Q.value = 1.0;

      this.deckEqHigh = this.ctx.createBiquadFilter();
      this.deckEqHigh.type = 'highshelf';
      this.deckEqHigh.frequency.value = 6000;

      this.deckGain = this.ctx.createGain();
      this.deckGain.gain.value = this.deckVolume;

      this.deckEqLow.connect(this.deckEqMid);
      this.deckEqMid.connect(this.deckEqHigh);
      this.deckEqHigh.connect(this.deckGain);
      this.deckGain.connect(this.compressor);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createHallImpulse(durationSec = 2.4, decay = 2.5) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const impulse = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return impulse;
  }

  setMasterVolume(val) {
    this.ensureContext();
    this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1.2, Number(val) || 0)), this.ctx.currentTime, 0.02);
  }

  setReverbMix(val) {
    this.ensureContext();
    this.reverbGain.gain.setTargetAtTime(Math.max(0, Math.min(0.85, Number(val) || 0)), this.ctx.currentTime, 0.04);
  }

  updateTrack(trackId, patch) {
    this.trackState[trackId] = { ...this.trackState[trackId], ...patch };
    this._applyTrackGains();
  }

  _applyTrackGains() {
    if (!this.ctx) return;
    const anySolo = Object.values(this.trackState).some((s) => s.solo);
    Object.entries(this.trackState).forEach(([id, st]) => {
      const ch = this.tracks[id];
      if (!ch) return;
      const audible = anySolo ? st.solo && !st.mute : !st.mute;
      ch.gain.gain.setTargetAtTime(audible ? st.volume : 0, this.ctx.currentTime, 0.02);
      if (ch.panner) ch.panner.pan.setTargetAtTime(st.pan || 0, this.ctx.currentTime, 0.02);
    });
  }

  // 실시간 오디오 에너지 (VJ 스테이지 60fps 연동!)
  getLiveAudioMetrics() {
    if (!this.analyser) return { rms: 0, bass: 0, mid: 0, high: 0, kick: 0 };
    this.analyser.getByteFrequencyData(this.freqData);
    let bass = 0, mid = 0, high = 0;
    const n = this.freqData.length;
    for (let i = 0; i < n; i++) {
      const v = this.freqData[i] / 255;
      if (i < 6) bass += v;
      else if (i < 24) mid += v;
      else high += v;
    }
    bass /= 6;
    mid /= 18;
    high /= Math.max(1, n - 24);
    const rms = bass * 0.5 + mid * 0.35 + high * 0.15;
    this.lastKickEnergy *= 0.86;
    return {
      rms: Math.min(1, rms * 1.45),
      bass: Math.min(1, bass * 1.4),
      mid: Math.min(1, mid * 1.4),
      high: Math.min(1, high * 1.6),
      kick: Math.max(this.lastKickEnergy, bass > 0.65 ? bass : 0)
    };
  }

  // =====================================================================
  // 6대 악기 물리/신스 발음 함수 (실시간 + 오프라인 WAV 렌더 공용)
  // =====================================================================
  playPianoNote(midi, time, dur = 1.4, vel = 0.55, ctxOverride = null, destOverride = null) {
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.piano.gain;
    const t = time ?? ctx.currentTime;
    const freq = midiToFreq(midi);

    // 그랜드 피아노 해머 어택 + 2배음 따뜻한 바디
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(7200, freq * 6.5), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.8), t + dur * 0.85);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel * 0.32, t + 0.012);
    env.gain.exponentialRampToValueAtTime(vel * 0.14, t + 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.04);
    osc2.stop(t + dur + 0.04);
  }

  playPianoChord(chordObj, time, dur = 1.6, vel = 0.55, arpeggiate = false, ctxOverride = null, destOverride = null) {
    if (!chordObj) return;
    const ctx = ctxOverride || this.ensureContext();
    const t = time ?? ctx.currentTime;
    const notes = [chordObj.bassMidi + 12, ...chordObj.pianoNotes];
    notes.forEach((m, idx) => {
      const offset = arpeggiate ? idx * 0.032 : idx * 0.008;
      this.playPianoNote(m, t + offset, dur, vel * (idx === 0 ? 0.9 : 0.78), ctxOverride, destOverride);
    });
  }

  playBassNote(midi, time, dur = 0.8, vel = 0.75, ctxOverride = null, destOverride = null) {
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.bass.gain;
    const t = time ?? ctx.currentTime;
    const freq = midiToFreq(midi);

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    sub.frequency.setValueAtTime(freq, t);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(160, t + dur * 0.7);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel * 0.42, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(t);
    sub.start(t);
    osc.stop(t + dur + 0.03);
    sub.stop(t + dur + 0.03);
  }

  playAcousticStrum(chordObj, time, direction = 'down', vel = 0.5, ctxOverride = null, destOverride = null) {
    if (!chordObj) return;
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.acoustic.gain;
    const t = time ?? ctx.currentTime;
    const notes = direction === 'down' ? chordObj.guitarNotes : [...chordObj.guitarNotes].reverse();
    notes.forEach((m, i) => {
      const st = t + i * 0.014;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), st);

      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1400, st);
      f.Q.value = 0.9;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(vel * 0.14, st + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, st + 0.48);

      osc.connect(f);
      f.connect(env);
      env.connect(dest);
      osc.start(st);
      osc.stop(st + 0.5);
    });
  }

  playElectricAmbient(midi, time, dur = 1.2, vel = 0.45, ctxOverride = null, destOverride = null) {
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.electric.gain;
    const t = time ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi + 12), t);

    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(2800, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vel * 0.2, t + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(f);
    f.connect(env);
    env.connect(dest);
    if (!ctxOverride && this.delayNode) env.connect(this.delayNode);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  playPadChord(chordObj, time, dur = 2.6, vel = 0.42, ctxOverride = null, destOverride = null) {
    if (!chordObj) return;
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.synth.gain;
    const t = time ?? ctx.currentTime;
    const notes = [chordObj.bassMidi + 12, ...chordObj.pianoNotes.slice(0, 3)];
    notes.forEach((m) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      osc.detune.value = (Math.random() - 0.5) * 10;

      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(980, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(vel * 0.11, t + Math.min(0.45, dur * 0.25));
      env.gain.setValueAtTime(vel * 0.10, t + Math.max(0.5, dur * 0.72));
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(f);
      f.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.08);
    });
  }

  playDrumHit(kind, time, vel = 0.75, ctxOverride = null, destOverride = null) {
    const ctx = ctxOverride || this.ensureContext();
    const dest = destOverride || this.tracks.drums.gain;
    const t = time ?? ctx.currentTime;

    if (kind === 'kick') {
      if (!ctxOverride) this.lastKickEnergy = 1.0;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.setValueAtTime(142, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      env.gain.setValueAtTime(vel * 0.72, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.28);
    } else if (kind === 'snare') {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.16), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const nEnv = ctx.createGain();
      nEnv.gain.setValueAtTime(vel * 0.36, t);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      noise.connect(hp);
      hp.connect(nEnv);
      nEnv.connect(dest);
      noise.start(t);

      const body = ctx.createOscillator();
      const bEnv = ctx.createGain();
      body.frequency.setValueAtTime(190, t);
      body.frequency.exponentialRampToValueAtTime(110, t + 0.08);
      bEnv.gain.setValueAtTime(vel * 0.32, t);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      body.connect(bEnv);
      bEnv.connect(dest);
      body.start(t);
      body.stop(t + 0.11);
    } else if (kind === 'hat' || kind === 'crash') {
      const dur = kind === 'crash' ? 0.65 : 0.055;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = kind === 'crash' ? 4200 : 6800;
      const env = ctx.createGain();
      env.gain.setValueAtTime(vel * (kind === 'crash' ? 0.24 : 0.15), t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      noise.connect(hp);
      hp.connect(env);
      env.connect(dest);
      noise.start(t);
    } else if (kind === 'click_hi' || kind === 'click_lo') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.setValueAtTime(kind === 'click_hi' ? 1480 : 980, t);
      env.gain.setValueAtTime(0.24, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      osc.connect(env);
      env.connect(this.masterGain || dest);
      osc.start(t);
      osc.stop(t + 0.04);
    }
  }

  // 무한 워십 드론 패드 (기도회/멘트 시 키에 맞춰 부드럽게 깔림)
  toggleInfinitePad(keyName = 'G', forceState = null) {
    const ctx = this.ensureContext();
    const shouldPlay = forceState !== null ? forceState : !this.padActive;
    this.stopInfinitePad();
    if (!shouldPlay) return false;

    const chord = parseChordSymbol(keyName, 0);
    if (!chord) return false;
    const freqs = [midiToFreq(chord.bassMidi), midiToFreq(chord.bassMidi + 12), midiToFreq(chord.bassMidi + 19), midiToFreq(chord.bassMidi + 24)];
    const t = ctx.currentTime;
    this.padVoices = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.detune.value = (idx - 1.5) * 4;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 780;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 1.2);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.tracks.synth.gain);
      osc.start(t);
      return { osc, gain };
    });
    this.padActive = true;
    return true;
  }

  stopInfinitePad() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.padVoices.forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(0.0001, t, 0.25);
        osc.stop(t + 1.0);
      } catch (_) {}
    });
    this.padVoices = [];
    this.padActive = false;
  }

  // =====================================================================
  // 악보 코드 진행 시퀀서 (실제 6대 악기 풀밴드 실시간 스케줄러)
  // =====================================================================
  setSequenceConfig({ bpm, rhythmStyle, transpose, clickOn, chordBars }) {
    if (bpm !== undefined) {
      this.bpm = Math.max(40, Math.min(200, Number(bpm) || 72));
      if (this.delayNode && this.ctx) {
        this.delayNode.delayTime.setTargetAtTime((60 / this.bpm) * 0.75, this.ctx.currentTime, 0.05);
      }
    }
    if (rhythmStyle !== undefined) this.rhythmStyle = rhythmStyle;
    if (transpose !== undefined) this.transpose = Number(transpose) || 0;
    if (clickOn !== undefined) this.clickOn = Boolean(clickOn);
    if (Array.isArray(chordBars) && chordBars.length > 0) this.chordBars = chordBars;
  }

  startBand(startBarIdx = 0, onStep = null) {
    const ctx = this.ensureContext();
    this.stopBand();
    this.isPlaying = true;
    this.currentBarIdx = Math.max(0, Math.min(startBarIdx, Math.max(0, this.chordBars.length - 1)));
    this.currentStep16 = 0;
    this.onStepCallback = onStep;
    this.nextNoteTime = ctx.currentTime + 0.05;

    this.schedulerTimer = setInterval(() => this._scheduleAhead(), 25);
  }

  stopBand() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  jumpToBar(barIdx) {
    if (!this.chordBars.length) return;
    this.currentBarIdx = Math.max(0, Math.min(barIdx, this.chordBars.length - 1));
    this.currentStep16 = 0;
  }

  _scheduleAhead() {
    if (!this.isPlaying || !this.ctx) return;
    const secPer16 = (60 / this.bpm) / 4;
    while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
      this._triggerStep16(this.currentBarIdx, this.currentStep16, this.nextNoteTime, secPer16);
      const bar = this.chordBars[this.currentBarIdx] || this.chordBars[0];
      const maxSteps = Math.max(4, Math.min(16, (Number(bar?.beats) || 4) * 4));
      this.currentStep16 += 1;
      if (this.currentStep16 >= maxSteps) {
        this.currentStep16 = 0;
        this.currentBarIdx = (this.currentBarIdx + 1) % Math.max(1, this.chordBars.length);
      }
      this.nextNoteTime += secPer16;
    }
  }

  _triggerStep16(barIdx, step, time, secPer16, ctxOverride = null, destMap = null) {
    const bar = this.chordBars[barIdx];
    if (!bar) return;
    const chord = parseChordSymbol(bar.chord, this.transpose);
    if (!chord) return;

    const getDest = (id) => (destMap ? destMap[id] : this.tracks[id]?.gain);
    const beatDur = secPer16 * 4;
    const style = this.rhythmStyle;

    // UI 동기화 콜백
    if (!ctxOverride && this.onStepCallback && step % 4 === 0) {
      const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
      const bIdx = barIdx;
      const beatNum = Math.floor(step / 4);
      setTimeout(() => {
        if (this.isPlaying) this.onStepCallback({ barIdx: bIdx, beat: beatNum, chord, bar });
      }, delayMs);
    }

    // 메트로놈 클릭
    if (!ctxOverride && this.clickOn && step % 4 === 0) {
      this.playDrumHit(step === 0 ? 'click_hi' : 'click_lo', time, 0.7);
    }

    // 워십 패드: 매 마디 첫 박
    if (step === 0) {
      this.playPadChord(chord, time, beatDur * (bar.beats || 4) * 1.08, 0.45, ctxOverride, getDest('synth'));
    }

    // 스타일별 6악기 편곡 패턴
    if (style === 'ambient_prayer') {
      if (step === 0) this.playPianoChord(chord, time, beatDur * 3.8, 0.48, true, ctxOverride, getDest('piano'));
      if (step === 8) this.playPianoNote(chord.pianoNotes[2] || chord.pianoNotes[0], time, beatDur * 1.8, 0.36, ctxOverride, getDest('piano'));
      if (step === 12) this.playElectricAmbient(chord.pianoNotes[1] || chord.pianoNotes[0], time, beatDur * 2.0, 0.35, ctxOverride, getDest('electric'));
      return;
    }

    if (style === 'worship_ballad') {
      if (step === 0) {
        this.playPianoChord(chord, time, beatDur * 2.2, 0.62, true, ctxOverride, getDest('piano'));
        this.playBassNote(chord.bassMidi, time, beatDur * 2.0, 0.72, ctxOverride, getDest('bass'));
        this.playAcousticStrum(chord, time, 'down', 0.45, ctxOverride, getDest('acoustic'));
        this.playDrumHit('kick', time, 0.68, ctxOverride, getDest('drums'));
      }
      if (step === 6) this.playPianoNote(chord.pianoNotes[1] || 64, time, beatDur, 0.42, ctxOverride, getDest('piano'));
      if (step === 8) {
        this.playPianoChord(chord, time, beatDur * 1.8, 0.48, false, ctxOverride, getDest('piano'));
        this.playBassNote(chord.bassMidi, time, beatDur * 1.8, 0.58, ctxOverride, getDest('bass'));
        this.playDrumHit('snare', time, 0.45, ctxOverride, getDest('drums'));
      }
      if (step === 10) this.playDrumHit('kick', time, 0.5, ctxOverride, getDest('drums'));
      if (step === 12) this.playElectricAmbient(chord.pianoNotes[chord.pianoNotes.length - 1], time, beatDur * 1.4, 0.42, ctxOverride, getDest('electric'));
      if (step % 4 === 0 || step % 4 === 2) this.playDrumHit('hat', time, 0.25, ctxOverride, getDest('drums'));
      return;
    }

    if (style === 'kinder_bounce') {
      // 유치부 밝은 율동 팝!
      if (step === 0 || step === 8) {
        this.playPianoChord(chord, time, beatDur * 0.9, 0.66, false, ctxOverride, getDest('piano'));
        this.playBassNote(chord.bassMidi, time, beatDur * 0.85, 0.76, ctxOverride, getDest('bass'));
        this.playDrumHit('kick', time, 0.82, ctxOverride, getDest('drums'));
      }
      if (step === 4 || step === 12) {
        this.playPianoNote(chord.pianoNotes[2] + 12, time, beatDur * 0.5, 0.52, ctxOverride, getDest('piano'));
        this.playDrumHit('snare', time, 0.68, ctxOverride, getDest('drums'));
        this.playAcousticStrum(chord, time, 'up', 0.52, ctxOverride, getDest('acoustic'));
      }
      if (step === 6 || step === 14) {
        this.playAcousticStrum(chord, time, 'down', 0.46, ctxOverride, getDest('acoustic'));
        this.playBassNote(chord.bassMidi + 7, time, beatDur * 0.45, 0.58, ctxOverride, getDest('bass'));
      }
      if (step % 2 === 0) this.playDrumHit('hat', time, step % 4 === 2 ? 0.45 : 0.25, ctxOverride, getDest('drums'));
      return;
    }

    // 모던 워십 8비트 / 찬양 16비트 / 어쿠스틱 통기타
    const is16 = style === 'praise_16beat';
    const isFolk = style === 'acoustic_folk';
    if (step === 0 || step === 8 || (is16 && step === 10)) {
      this.playDrumHit('kick', time, isFolk ? 0.52 : 0.82, ctxOverride, getDest('drums'));
    }
    if (step === 4 || step === 12) {
      this.playDrumHit('snare', time, isFolk ? 0.44 : 0.72, ctxOverride, getDest('drums'));
    }
    if (step % 2 === 0) {
      this.playDrumHit('hat', time, step % 4 === 0 ? 0.42 : 0.24, ctxOverride, getDest('drums'));
    }
    if (step === 0 || step === 6 || step === 12) {
      this.playPianoChord(chord, time, beatDur * 1.1, step === 0 ? 0.64 : 0.46, false, ctxOverride, getDest('piano'));
    }
    if (step % 4 === 0 || (is16 && (step === 6 || step === 14))) {
      this.playBassNote(chord.bassMidi, time, beatDur * 0.9, 0.75, ctxOverride, getDest('bass'));
    }
    if (step === 0 || step === 4 || step === 6 || step === 10 || step === 12 || step === 14) {
      this.playAcousticStrum(chord, time, step % 4 === 0 ? 'down' : 'up', isFolk ? 0.72 : 0.52, ctxOverride, getDest('acoustic'));
    }
    if (step === 0 || step === 3 || step === 6 || step === 10) {
      const note = chord.pianoNotes[step % chord.pianoNotes.length];
      this.playElectricAmbient(note, time, beatDur * 0.9, is16 ? 0.5 : 0.36, ctxOverride, getDest('electric'));
    }
  }

  // =====================================================================
  // 로컬 음원(MP3/WAV/M4A) 프로 DSP 데크 (피치/속도 · 3밴드 EQ · 보컬 캔슬 · A-B 루프 · 더킹)
  // =====================================================================
  async loadAudioFile(file) {
    const ctx = this.ensureContext();
    this.stopDeck();
    const arrBuf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrBuf);
    this.deckBuffer = decoded;
    this.deckOffset = 0;
    this.deckLoopA = null;
    this.deckLoopB = null;
    this.deckLoopOn = false;
    const analysis = await analyzeAudioBufferBpmAndKey(decoded);
    return {
      duration: decoded.duration,
      sampleRate: decoded.sampleRate,
      channels: decoded.numberOfChannels,
      bpm: analysis.bpm,
      key: analysis.key,
      peaks: this._extractWaveformPeaks(decoded, 180)
    };
  }

  _extractWaveformPeaks(buffer, bars = 180) {
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / bars));
    const peaks = [];
    for (let i = 0; i < bars; i++) {
      let max = 0;
      const start = i * step;
      for (let j = 0; j < step; j += 8) {
        const v = Math.abs(data[start + j] || 0);
        if (v > max) max = v;
      }
      peaks.push(Number(max.toFixed(3)));
    }
    return peaks;
  }

  _buildVocalCancelBuffer(orig) {
    // Mid-Side 센터 보컬 제거 (L - R 위상 반전 캔슬링 + 저음 보존)
    if (!orig || orig.numberOfChannels < 2) return orig;
    const ctx = this.ensureContext();
    const out = ctx.createBuffer(2, orig.length, orig.sampleRate);
    const L = orig.getChannelData(0);
    const R = orig.getChannelData(1);
    const oL = out.getChannelData(0);
    const oR = out.getChannelData(1);
    for (let i = 0; i < orig.length; i++) {
      const side = (L[i] - R[i]) * 0.85;
      oL[i] = side;
      oR[i] = -side;
    }
    return out;
  }

  playDeck(startSec = null) {
    if (!this.deckBuffer) return false;
    const ctx = this.ensureContext();
    this._stopDeckSourceOnly();

    const pos = startSec !== null ? Math.max(0, Math.min(this.deckBuffer.duration - 0.05, startSec)) : this.deckOffset;
    const src = ctx.createBufferSource();
    src.buffer = this.deckVocalCut ? this._buildVocalCancelBuffer(this.deckBuffer) : this.deckBuffer;
    const pitchMult = Math.pow(2, (Number(this.deckPitchSemi) || 0) / 12);
    src.playbackRate.value = Math.max(0.5, Math.min(1.6, this.deckRate * pitchMult));

    if (this.deckLoopOn && this.deckLoopA !== null && this.deckLoopB !== null && this.deckLoopB > this.deckLoopA + 0.3) {
      src.loop = true;
      src.loopStart = this.deckLoopA;
      src.loopEnd = this.deckLoopB;
    }

    src.connect(this.deckEqLow);
    src.onended = () => {
      if (this.deckSource === src && !src.loop) {
        this.deckPlaying = false;
        this.deckOffset = 0;
      }
    };

    src.start(0, pos);
    this.deckSource = src;
    this.deckOffset = pos;
    this.deckStartTime = ctx.currentTime;
    this.deckPlaying = true;
    return true;
  }

  _stopDeckSourceOnly() {
    if (this.deckSource) {
      try {
        this.deckSource.onended = null;
        this.deckSource.stop();
        this.deckSource.disconnect();
      } catch (_) {}
      this.deckSource = null;
    }
  }

  pauseDeck() {
    if (!this.deckPlaying || !this.ctx) return;
    this.deckOffset = this.getDeckCurrentTime();
    this._stopDeckSourceOnly();
    this.deckPlaying = false;
  }

  stopDeck() {
    this._stopDeckSourceOnly();
    this.deckPlaying = false;
    this.deckOffset = 0;
  }

  getDeckCurrentTime() {
    if (!this.deckBuffer) return 0;
    if (!this.deckPlaying || !this.ctx) return this.deckOffset;
    const pitchMult = Math.pow(2, (Number(this.deckPitchSemi) || 0) / 12);
    const rate = this.deckRate * pitchMult;
    let cur = this.deckOffset + (this.ctx.currentTime - this.deckStartTime) * rate;
    if (this.deckLoopOn && this.deckLoopA !== null && this.deckLoopB !== null && this.deckLoopB > this.deckLoopA + 0.3) {
      const span = this.deckLoopB - this.deckLoopA;
      if (cur >= this.deckLoopB) cur = this.deckLoopA + ((cur - this.deckLoopA) % span);
    }
    return Math.min(this.deckBuffer.duration, Math.max(0, cur));
  }

  setDeckParams({ volume, rate, pitchSemi, eqLow, eqMid, eqHigh, vocalCut, ducked, loopA, loopB, loopOn }) {
    const ctx = this.ensureContext();
    let needRestart = false;
    if (volume !== undefined) this.deckVolume = Number(volume);
    if (ducked !== undefined) this.deckDucked = Boolean(ducked);
    if (this.deckGain) {
      const targetVol = this.deckDucked ? this.deckVolume * 0.22 : this.deckVolume;
      this.deckGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.14);
    }
    if (eqLow !== undefined && this.deckEqLow) this.deckEqLow.gain.setTargetAtTime(Number(eqLow), ctx.currentTime, 0.03);
    if (eqMid !== undefined && this.deckEqMid) this.deckEqMid.gain.setTargetAtTime(Number(eqMid), ctx.currentTime, 0.03);
    if (eqHigh !== undefined && this.deckEqHigh) this.deckEqHigh.gain.setTargetAtTime(Number(eqHigh), ctx.currentTime, 0.03);

    if (rate !== undefined) this.deckRate = Number(rate) || 1.0;
    if (pitchSemi !== undefined) this.deckPitchSemi = Number(pitchSemi) || 0;
    if (this.deckSource && (rate !== undefined || pitchSemi !== undefined)) {
      const mult = Math.pow(2, this.deckPitchSemi / 12);
      this.deckSource.playbackRate.setTargetAtTime(Math.max(0.5, Math.min(1.6, this.deckRate * mult)), ctx.currentTime, 0.03);
    }

    if (vocalCut !== undefined && vocalCut !== this.deckVocalCut) {
      this.deckVocalCut = Boolean(vocalCut);
      needRestart = true;
    }
    if (loopA !== undefined) { this.deckLoopA = loopA; needRestart = true; }
    if (loopB !== undefined) { this.deckLoopB = loopB; needRestart = true; }
    if (loopOn !== undefined) { this.deckLoopOn = Boolean(loopOn); needRestart = true; }

    if (needRestart && this.deckPlaying) {
      const nowPos = this.getDeckCurrentTime();
      this.playDeck(nowPos);
    }
  }

  // =====================================================================
  // 코드 진행 6트랙 풀밴드 오프라인 고음질 WAV 렌더링 & 다운로드
  // =====================================================================
  async renderChordProgressionToWavBlob(loops = 2) {
    const bars = this.chordBars.length ? this.chordBars : [{ chord: 'G', beats: 4 }];
    const secPer16 = (60 / this.bpm) / 4;
    const oneLoopSteps = bars.reduce((s, b) => s + Math.max(4, Math.min(16, (Number(b.beats) || 4) * 4)), 0);
    const totalSec = oneLoopSteps * secPer16 * Math.max(1, loops) + 2.2;
    const sr = 44100;
    const offCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(totalSec * sr), sr);

    const master = offCtx.createGain();
    master.gain.value = 0.85;
    master.connect(offCtx.destination);

    const anySolo = Object.values(this.trackState).some((s) => s.solo);
    const destMap = {};
    TRACK_DEFS.forEach((tr) => {
      const g = offCtx.createGain();
      const st = this.trackState[tr.id];
      const audible = anySolo ? st.solo && !st.mute : !st.mute;
      g.gain.value = audible ? st.volume : 0;
      g.connect(master);
      destMap[tr.id] = g;
    });

    let t = 0.05;
    for (let lp = 0; lp < Math.max(1, loops); lp++) {
      for (let bIdx = 0; bIdx < bars.length; bIdx++) {
        const steps = Math.max(4, Math.min(16, (Number(bars[bIdx].beats) || 4) * 4));
        for (let st = 0; st < steps; st++) {
          this._triggerStep16(bIdx, st, t, secPer16, offCtx, destMap);
          t += secPer16;
        }
      }
    }

    const rendered = await offCtx.startRendering();
    return this._audioBufferToWavBlob(rendered);
  }

  _audioBufferToWavBlob(buffer) {
    const numCh = buffer.numberOfChannels;
    const sr = buffer.sampleRate;
    const len = buffer.length;
    const bytesPerSample = 2;
    const dataSize = len * numCh * bytesPerSample;
    const ab = new ArrayBuffer(44 + dataSize);
    const v = new DataView(ab);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };

    writeStr(0, 'RIFF');
    v.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, numCh, true);
    v.setUint32(24, sr, true);
    v.setUint32(28, sr * numCh * bytesPerSample, true);
    v.setUint16(32, numCh * bytesPerSample, true);
    v.setUint16(34, 16, true);
    writeStr(36, 'data');
    v.setUint32(40, dataSize, true);

    let offset = 44;
    const chData = [];
    for (let c = 0; c < numCh; c++) chData.push(buffer.getChannelData(c));
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < numCh; c++) {
        const s = Math.max(-1, Math.min(1, chData[c][i]));
        v.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }
    return new Blob([ab], { type: 'audio/wav' });
  }
}

export const worshipAudioEngine = new WorshipAudioEngineV8();
export default worshipAudioEngine;
